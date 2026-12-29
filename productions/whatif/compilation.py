"""What If weekly compilation (Jarne, 21 Dec 2026): ONE long 16:9 video a week with every What If Short of that week,
because long videos count for YouTube watch hours (YPP: 4,000 h) and pay far more per view than Shorts.

Usage (run with the Kokoro venv, it speaks the intro and the end card):
  /tmp/claude-0/tts/bin/python compilation.py --week 2026-12-14 [--best 18] [--by posted|saved] [--upload]
  /tmp/claude-0/tts/bin/python compilation.py --episodes 22,23,24,25 [--best 23] [--upload]
  /tmp/claude-0/tts/bin/python compilation.py --last-days 7 [--upload]
--week takes any day of the ISO week (Mon-Sun, Prague time) and picks the library's "whatif" Shorts that went on YouTube
in it (--by saved: saved in it). Only Shorts already on YouTube are ever used (21 Dec: never spoil a Short before its own
upload); a week with fewer than --min (8) takes every Short on YouTube so far. --best is the episode whose question leads the title card, the thumbnail and the
YouTube title; without it the Short with the most YouTube views wins (Brain /api/youtube/stats), else the first one.
--upload puts the result in the Brain: the mp4 (POST /api/videos/upload), the library entry, the thumbnail, the kit in
productions/youtube_kits.json, then youtube_kits.py. It never posts anywhere: the Brain's autopost does that after its check.

Picture: 1920x1080, 30 fps; each Short centred at full height on the What If look (light sky + green ground), its
question on the left as the chapter title, the next question on the right; a title card first and a subscribe end card;
0.5 s crossfades. Sound: every Short brought to -14 LUFS, then one master to -14 LUFS / true peak <= -1.5 dBTP (the
video check wants -18..-11 LUFS and <= -1 dBTP; mix.py's rules, no tones). Chapters "0:00 Intro" + one per question
(YouTube: first at 0:00, at least 3, each >= 10 s). Captions: each Short's .srt shifted to its place.
The Brain takes at most 45 MB per upload (Telegram's limit): crf 23 first, a two-pass encode to fit if it is bigger.
The pure parts (picking a week, srt shifting, chapter times, the note) are tested in test_compilation.py.
"""
import json, math, os, re, subprocess, sys, urllib.request
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

HERE = os.path.dirname(os.path.abspath(__file__))
PROD = os.path.dirname(HERE)
B = "https://ai-workflow-production-4c95.up.railway.app"
TZ = ZoneInfo("Europe/Prague")
W, H, FPS, FADE = 1920, 1080, 30, 0.5
SW = 608                                   # a 1080x1920 Short at full height: 607.5 px wide, rounded to even
MAX_BYTES = 44 * 1024 * 1024               # the Brain refuses uploads above 45 MB
NOTE_MAX = 8000
HASHTAGS = "#whatif #science #physics"
EP_RE = re.compile(r"^What If (\d+):")
MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()

# ---------------------------------------------------------------- pure parts (tested) ----------------------------------

def episode_no(title):
    m = EP_RE.match(title or "")
    return int(m.group(1)) if m else None


def _local_day(iso):
    return datetime.fromisoformat(iso.replace("Z", "+00:00")).astimezone(TZ).date()


def week_of(day):
    """Monday and Sunday of the ISO week that holds `day`."""
    mon = day - timedelta(days=day.weekday())
    return mon, mon + timedelta(days=6)


def is_posted(entry, live=()):
    """A Short is on YouTube when the library says so (postedUrl / postedAt) or the channel stats list it (`live`:
    episode numbers matched by title)."""
    return bool(entry.get("postedUrl") or entry.get("postedAt")) or episode_no(entry.get("title")) in set(live)


def pick_episodes(entries, start, end, by="posted", live=()):
    """The What If Shorts (business "whatif", title "What If N: ...") whose date falls in start..end (Prague days, both
    included; start None = from the beginning), sorted by episode number; one entry per episode. Only Shorts already on
    YouTube, ever (21 Dec: a compilation must never show a Short before its own upload). by="posted": the day it went
    online (postedAt; the default, so a week's compilation holds that week's uploads); by="saved": the day it came into
    the library (createdAt, else savedAt)."""
    out = {}
    for e in entries:
        n = episode_no(e.get("title"))
        if e.get("business") != "whatif" or n is None or not is_posted(e, live): continue
        stamp = e.get("postedAt") if by == "posted" else (e.get("createdAt") or e.get("savedAt"))
        if not stamp or (start is not None and _local_day(stamp) < start) or _local_day(stamp) > end: continue
        if n not in out or (e.get("savedAt") or "") > (out[n].get("savedAt") or ""): out[n] = e
    return [out[n] for n in sorted(out)]


def srt_ts(x):
    ms = max(0, int(round(x * 1000)))
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def _secs(t):
    h, m, s = t.strip().replace(".", ",").split(":"); s, ms = s.split(",")
    return int(h) * 3600 + int(m) * 60 + int(s) + int(ms) / 1000


def parse_srt(text):
    """[(start s, end s, text)] from .srt text (BOM, CRLF and multi-line cues allowed)."""
    cues = []
    for block in re.split(r"\r?\n\s*\r?\n", text.replace("\ufeff", "").strip()):
        lines = [l for l in block.splitlines() if l.strip()]
        k = next((i for i, l in enumerate(lines) if "-->" in l), None)
        if k is None: continue
        a, b = lines[k].split("-->")
        cues.append((_secs(a), _secs(b.split()[0]), " ".join(l.strip() for l in lines[k + 1:])))
    return cues


def shift_cues(cues, offset, until=None):
    """Cues moved by `offset` seconds; with `until`, cut off at that time (a cue that starts after it is dropped)."""
    out = []
    for a, b, t in cues:
        a, b = a + offset, b + offset
        if until is not None:
            if a >= until: continue
            b = min(b, until)
        if b > a: out.append((a, b, t))
    return out


def format_srt(cues):
    return "\n".join(f"{i + 1}\n{srt_ts(a)} --> {srt_ts(b)}\n{t}\n" for i, (a, b, t) in enumerate(cues))


def segment_starts(durations, fade=FADE):
    """Where each segment starts in the final video when every join is a crossfade of `fade` s (the xfade offsets),
    and the total length."""
    starts, t = [], 0.0
    for i, d in enumerate(durations):
        starts.append(t if i == 0 else t - fade)
        t = starts[-1] + d
    return starts, t


def clock(sec):
    s = int(sec)
    return f"{s // 3600}:{s // 60 % 60:02d}:{s % 60:02d}" if s >= 3600 else f"{s // 60}:{s % 60:02d}"


def chapters(marks, total, min_len=10):
    """YouTube chapter lines from [(start s, title)]: the first at 0:00, each at least `min_len` s (a chapter that is
    too short is dropped and its time goes to the one before), at least 3, else [] (YouTube shows none).
    Start times are rounded up to the whole second so a chapter never begins before its Short."""
    marks = sorted(((0.0 if i == 0 else math.ceil(s), t) for i, (s, t) in enumerate(marks)), key=lambda m: m[0])
    if not marks: return []
    marks[0] = (0.0, marks[0][1])
    kept = []
    for i, (s, t) in enumerate(marks):
        if kept and (s - kept[-1][0] < min_len): continue          # the one before would be too short: drop this mark
        kept.append((s, t))
    while len(kept) > 1 and total - kept[-1][0] < min_len: kept.pop()
    return [f"{clock(s)} {t}" for s, t in kept] if len(kept) >= 3 else []


def question_of(yt_title):
    """The question from a Short's YouTube title ("What if ...? How long ...? #shorts")."""
    return re.sub(r"\s*#shorts\s*$", "", yt_title or "", flags=re.I).strip()


def lead_question(q):
    """Only the first question: "What if X? How big would it be?" -> "What if X?"."""
    m = re.match(r"^(.*?\?)", q)
    return m.group(1) if m else q


def answer_of(cues, max_chars=260):
    """The spoken answer at the end of a Short: up to the last three caption lines before "Assumptions" (or before the
    closing "Which what if next?"), joined; these words are in the Short itself."""
    texts = [t for _, _, t in cues]
    end = next((i for i, t in enumerate(texts) if t.lower().startswith("assumptions")), None)
    if end is None: end = next((i for i, t in enumerate(texts) if "what if next" in t.lower()), len(texts))
    out = ""
    for t in reversed(texts[max(0, end - 3):end]):
        if len(out) + len(t) + 1 > max_chars and out: break
        out = (t + " " + out).strip()
    return out


def sources_of(kit_description, note=""):
    """The "Sources: ..." sentence of a Short's YouTube description (the early episodes say "Values: ..."), else the
    SOURCES block of its library note."""
    for word in ("Sources?", "Values"):
        found = re.findall(word + r":\s*(.+?)(?:\n|$)", kit_description or "")
        if found: return found[-1].strip()
    found = re.findall(r"Values:\s*(.+?)(?:\n|$)", note or "")
    if found: return found[-1].strip()
    m = re.search(r"SOURCES[:\s]*\n?(.+?)(?:\n\n|$)", note or "", flags=re.S)
    return re.sub(r"\s*\n-?\s*", "; ", m.group(1)).strip("; -") if m else ""


def source_names(sources):
    """Short source names ("NASA Earth fact sheet", "NIST") from a sources sentence, without the numbers in brackets."""
    names = []
    for part in re.split(r"[;,]\s*", re.sub(r"\s*\([^()]*\)", "", sources)):
        n = part.strip(" .")
        if n.startswith("and "): n = n[4:]
        # a name, not a value ("g 9.80665", "~8.2 billion", "water 1000 kg/m^3")
        if len(n) < 3 or not n[0].isupper() or re.search(r"\d\.\d|[\^~=/]| \d{1,2}$", n): continue
        if n not in names: names.append(n)
    return names


def build_note(header, items, limit=NOTE_MAX):
    """The library note: a header, then per question its chapter time, the question, the spoken answer and its
    sources. Sources are shortened (whole items, from the end) until the note fits `limit` characters."""
    def render(cap):
        parts = [header]
        for it in items:
            src = it["sources"]
            if cap is not None and len(src) > cap:
                cut = src[:cap]; cut = cut[:cut.rfind(";")] if ";" in cut else cut
                src = cut.rstrip("; ") + "; ..."
            parts.append(f"{it['at']} What If {it['ep']}: {it['question']}\nAnswer (spoken): {it['answer']}\nSources: {src}")
        return "\n\n".join(parts)
    for cap in (None, 600, 400, 300, 220, 160, 110, 70, 0):
        txt = render(cap)
        if len(txt) <= limit: return txt
    return txt[:limit]


def week_label(start, end):
    if start.month == end.month: return f"{start.day}-{end.day} {MONTHS[end.month - 1]} {end.year}"
    return f"{start.day} {MONTHS[start.month - 1]} - {end.day} {MONTHS[end.month - 1]} {end.year}"


def number_words(n):
    w = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
    tens = "twenty thirty forty fifty sixty seventy eighty ninety".split()
    if n < 20: return w[n]
    return tens[n // 10 - 2] + ("" if n % 10 == 0 else "-" + w[n % 10])

# ---------------------------------------------------------------- the Brain ----------------------------------------------

def call(path, data=None, ctype="application/json"):
    req = urllib.request.Request(B + path, data=data, headers={"Content-Type": ctype} if data is not None else {},
                                 method="POST" if data is not None else "GET")
    with urllib.request.urlopen(req, timeout=600) as r: return json.load(r)


def live_episodes(kits, stats):
    """Episode numbers whose Short is on the What If channel, by matching each kit's question to the channel's titles."""
    titles = {question_of(v.get("title", "")).lower() for ch in stats.get("channels", []) if ch.get("business") == "whatif"
              for v in ch.get("list", [])}
    out = set()
    for k in kits:
        n = episode_no(k.get("match", "") + " x")
        if n is not None and question_of(k.get("ytTitle", "")).lower() in titles: out.add(n)
    return out


def views_by_ep(eps):
    """YouTube views per episode; -1 when it is not on YouTube or the numbers cannot be read."""
    try:
        stats = call("/api/youtube/stats")
    except Exception:
        return {e["ep"]: -1 for e in eps}
    views = {}
    for ch in stats.get("channels", []):
        if ch.get("business") != "whatif": continue
        for v in ch.get("list", []): views[question_of(v.get("title", "")).lower()] = v.get("views", 0)
    return {e["ep"]: views.get(e["question"].lower(), -1) for e in eps}


def best_by_views(eps):
    """The episode whose Short has the most YouTube views, or None when none of them is on YouTube yet."""
    score, ep = max((v, k) for k, v in views_by_ep(eps).items())
    return ep if score >= 0 else None


def fit_minutes(eps, durs, views, best, limit, cards=25.0):
    """Drop the Shorts with the fewest views (never the best one) until they and the two cards fit in `limit` seconds."""
    kept, dropped = list(eps), []
    while len(kept) > 2 and sum(durs[e["ep"]] for e in kept) + cards > limit:
        worst = min((e for e in kept if e["ep"] != best), key=lambda e: (views.get(e["ep"], -1), -durs[e["ep"]]))
        kept.remove(worst); dropped.append(worst["ep"])
    return kept, dropped

# ---------------------------------------------------------------- media ----------------------------------------------------

def ff(*args):
    subprocess.run(["ffmpeg", "-y", "-v", "error", *args], check=True)


def duration(p):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))


SKY1, SKY2, GROUND, INK, BALL, GREY, LIGHT = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60), (70, 78, 96), (250, 250, 252)
GY = 960
FONT = "/usr/share/fonts/opentype/inter/Inter-{}.otf"


def _font(wt, size):
    from PIL import ImageFont
    return ImageFont.truetype(FONT.format(wt), size)


def wrap(d, text, wt, size, maxw, max_lines, min_size=26):
    """Words wrapped into at most `max_lines` lines of width `maxw`, shrinking the font until it fits."""
    while True:
        f = _font(wt, size); lines, cur = [], ""
        for word in text.split():
            t = (cur + " " + word).strip()
            if d.textlength(t, font=f) <= maxw or not cur: cur = t
            else: lines.append(cur); cur = word
        if cur: lines.append(cur)
        if (len(lines) <= max_lines and all(d.textlength(l, font=f) <= maxw for l in lines)) or size <= min_size: return f, lines
        size -= 2


def backdrop(w=W, h=H, gy=GY):
    from PIL import Image, ImageDraw
    im = Image.new("RGB", (w, h)); d = ImageDraw.Draw(im)
    for y in range(0, h, 2):
        a = y / h; d.rectangle([0, y, w, y + 2], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
    d.rectangle([0, gy, w, h], fill=GROUND)
    return im, d


def text_block(d, x, y, lines, f, fill, gap=1.18, anchor="la"):
    for j, l in enumerate(lines): d.text((x, y + j * f.size * gap), l, font=f, fill=fill, anchor=anchor)
    return y + len(lines) * f.size * gap


def subscribe_pill(d, cx, cy, text="SUBSCRIBE", size=34):
    f = _font("ExtraBold", size); tw = d.textlength(text, font=f)
    d.rounded_rectangle([cx - tw / 2 - 34, cy - size, cx + tw / 2 + 34, cy + size], radius=size, fill=(230, 33, 23))
    d.text((cx, cy), text, font=f, fill=LIGHT, anchor="mm")


def chapter_bg(path, i, n, ep, question, next_q):
    """The still behind one Short: its question on the left, the next one on the right, room for the Short in the middle."""
    im, d = backdrop()
    x0 = (W - SW) // 2
    d.rectangle([x0 - 10, 0, x0 + SW + 10, H], fill=(60, 90, 140))          # a thin frame around the Short
    L, R = 70, x0 + SW + 60; PW = x0 - 60 - L
    d.text((L, 70), "WHAT IF…", font=_font("ExtraBold", 50), fill=INK)
    d.text((L, 140), f"QUESTION {i} OF {n}", font=_font("Bold", 28), fill=GREY)
    f, lines = wrap(d, question, "ExtraBold", 64, PW, 7)
    text_block(d, L, 215, lines, f, INK)
    d.text((L, GY + 60), f"What If, episode {ep}", font=_font("SemiBold", 30), fill=LIGHT, anchor="lm")
    if next_q:
        d.text((R, 140), "UP NEXT", font=_font("Bold", 28), fill=GREY)
        f, lines = wrap(d, next_q, "Bold", 40, W - 70 - R, 6)
        text_block(d, R, 190, lines, f, (40, 50, 80))
    f, lines = wrap(d, "A new what if every day", "SemiBold", 32, W - 70 - R, 2)
    text_block(d, R, 760, lines, f, INK)
    subscribe_pill(d, R + (W - 70 - R) / 2, 880)
    im.save(path)


def card(path, kind, best_q, n, label, questions=()):
    im, d = backdrop()
    if kind == "intro":
        d.text((W / 2, 150), "WHAT IF…", font=_font("ExtraBold", 96), fill=INK, anchor="mm")
        f, lines = wrap(d, best_q, "ExtraBold", 92, 1500, 3)
        y = text_block(d, W / 2, 270, lines, f, INK, anchor="ma")
        d.text((W / 2, y + 60), f"+ {n - 1} more questions, answered with real numbers", font=_font("SemiBold", 44), fill=(40, 50, 80), anchor="ma")
        d.ellipse([W / 2 - 36, GY - 72, W / 2 + 36, GY], fill=BALL)
        d.text((W / 2, GY + 60), f"The week of {label}", font=_font("SemiBold", 36), fill=LIGHT, anchor="mm")
    else:
        d.text((W / 2, 170), "Which what if next?", font=_font("ExtraBold", 100), fill=INK, anchor="mm")
        d.text((W / 2, 290), "Tell us in the comments.", font=_font("SemiBold", 50), fill=(40, 50, 80), anchor="mm")
        subscribe_pill(d, W / 2, 470, "SUBSCRIBE", 60)
        d.text((W / 2, 590), "for a new what if every day", font=_font("Bold", 52), fill=INK, anchor="mm")
        d.text((W / 2, 700), f"This week: {n} questions", font=_font("SemiBold", 36), fill=GREY, anchor="mm")
        d.ellipse([W / 2 - 36, GY - 72, W / 2 + 36, GY], fill=BALL)
    im.save(path)


def thumbnail(path, frame_png, best_q, n):
    """1280x720: the striking frame on the right, the week's best question big on the left."""
    from PIL import Image
    im, d = backdrop(1280, 720, 640)
    fr = Image.open(frame_png).convert("RGB")
    crop = fr.crop((0, 140, 1080, 1640))                                  # below the "WHAT IF…" label, above the assumptions line
    crop = crop.resize((int(crop.width * 720 / crop.height), 720), Image.LANCZOS)
    x = 1280 - crop.width
    d.rectangle([x - 8, 0, 1280, 720], fill=(255, 255, 255))
    im.paste(crop, (x, 0))
    d.text((40, 40), "WHAT IF", font=_font("Black", 84), fill=(230, 33, 23))
    body = re.sub(r"^what if\s+", "", best_q, flags=re.I).upper()
    f, lines = wrap(d, body, "Black", 82, x - 70, 5, 40)
    y = text_block(d, 40, 150, lines, f, INK, gap=1.08)
    f = _font("ExtraBold", 40); t = f"+ {n - 1} MORE"
    tw = d.textlength(t, font=f)
    d.rounded_rectangle([40, 600, 40 + tw + 44, 680], radius=18, fill=BALL)
    d.text((62, 640), t, font=f, fill=LIGHT, anchor="lm")
    im.save(path, quality=90)


def striking_frame(mp4, out_png, work):
    """The frame of a Short with the most colour and detail (sampled once a second, the first and last 3 s left out)."""
    import numpy as np
    from PIL import Image
    tdir = f"{work}/thumbscan"; os.makedirs(tdir, exist_ok=True)
    ff("-i", mp4, "-vf", "fps=1,scale=270:480", f"{tdir}/%04d.png")
    files = sorted(os.listdir(tdir))[3:-3] or sorted(os.listdir(tdir))
    def score(f):
        a = np.asarray(Image.open(f"{tdir}/{f}").convert("RGB")).astype(float)
        rg, yb = a[..., 0] - a[..., 1], 0.5 * (a[..., 0] + a[..., 1]) - a[..., 2]
        colour = np.hypot(rg.std(), yb.std()) + 0.3 * np.hypot(rg.mean(), yb.mean())
        g = a.mean(axis=2); edges = np.abs(np.diff(g, axis=0)).mean() + np.abs(np.diff(g, axis=1)).mean()
        return colour + 4 * edges
    best = max(files, key=score)
    t = int(best.split(".")[0]) - 0.5
    ff("-ss", f"{t:.2f}", "-i", mp4, "-frames:v", "1", out_png)
    return t


def master(in_wav, out_wav, limit_db=None):
    """mix.py's master: static gain to -14 LUFS, a 4x oversampled limiter, corrected until it lands."""
    sys.path.insert(0, HERE)
    from mix import loudness, MASTER_LUFS, MASTER_TP, LIMIT_DB
    LIMIT_DB = LIMIT_DB if limit_db is None else limit_db
    g = MASTER_LUFS - loudness(in_wav)[0]
    for _ in range(5):
        ff("-i", in_wav, "-af", f"volume={g:.2f}dB,aresample=192000,alimiter=limit={10 ** (LIMIT_DB / 20):.4f}:attack=2:release=60:level=0,"
           "aresample=48000", "-c:a", "pcm_s16le", out_wav)
        i, tp = loudness(out_wav)
        if abs(i - MASTER_LUFS) <= 0.2 and tp <= MASTER_TP: break
        g += MASTER_LUFS - i
        if tp > MASTER_TP: g -= 0.1
    return round(i, 1), round(tp, 1)


def speak_card(work, key, text, length_min):
    """Voice + music for a card, mixed by mix.py (voice on top, music ducked, -14 LUFS); returns (wav, seconds)."""
    sys.path.insert(0, "/tmp/claude-0/tts"); sys.path.insert(0, HERE)
    from say import say
    from mix import mix
    mp3 = f"{work}/{key}.mp3"
    if not os.path.exists(mp3): say(text, "am_michael", mp3, speed=1.15)
    music = f"{work}/music.mp3"
    if not os.path.exists(music):
        m = call("/api/stock/music", json.dumps({"tag": "upbeat", "count": 1}).encode())[0]
        urllib.request.urlretrieve(m["url"], music)
    total = round(max(length_min, duration(mp3) + 1.4) * FPS) / FPS
    wav = f"{work}/{key}.wav"
    mix([(mp3, 0.5)], [], music, total, wav, f"{work}/mix_{key}")
    return wav, total


def build(eps, best, label, work, out_mp4):
    """Renders the compilation; returns its facts (duration, chapters, cues, loudness, size). KEEP=1 reuses the
    segments, the mastered sound and the crossfaded picture already in `work` (a re-encode only)."""
    os.makedirs(work, exist_ok=True)
    keep = lambda p: bool(os.environ.get("KEEP")) and os.path.exists(p)
    n = len(eps)
    bq = lead_question(next(e for e in eps if e["ep"] == best)["question"])
    segs = []                                                    # (video mp4 without sound, wav, seconds, chapter title)
    intro_txt = (f"{bq} This week: {number_words(n)} what ifs, and every number is worked out twice. "
                 "Stay to the end, and tell us which what if comes next.")
    wav, d = speak_card(work, "intro", intro_txt, 10.5)
    card(f"{work}/intro.png", "intro", bq, n, label)
    ff("-loop", "1", "-framerate", str(FPS), "-i", f"{work}/intro.png", "-t", f"{d:.4f}", "-vf", "format=yuv420p",
       "-c:v", "libx264", "-crf", "14", "-preset", "veryfast", "-an", f"{work}/seg00.mp4")
    segs.append((f"{work}/seg00.mp4", wav, d, "Intro"))
    sys.path.insert(0, HERE)
    from mix import loudness
    for i, e in enumerate(eps, 1):
        src = e["file"]
        d = math.floor(duration(src) * FPS) / FPS
        nxt = lead_question(eps[i]["question"]) if i < n else "Which what if next?"
        chapter_bg(f"{work}/bg{i:02d}.png", i, n, e["ep"], e["question"], nxt)
        if not keep(f"{work}/seg{i:02d}.mp4"): ff("-loop", "1", "-framerate", str(FPS), "-i", f"{work}/bg{i:02d}.png", "-i", src, "-filter_complex",
           f"[1:v]fps={FPS},scale={SW}:{H}:flags=lanczos,setsar=1[s];[0:v][s]overlay={(W - SW) // 2}:0,format=yuv420p[v]",
           "-map", "[v]", "-t", f"{d:.4f}", "-c:v", "libx264", "-crf", "14", "-preset", "veryfast", "-an", f"{work}/seg{i:02d}.mp4")
        gain = -14.0 - loudness(src)[0]
        if not keep(f"{work}/seg{i:02d}.wav"): ff("-i", src, "-vn", "-af", f"aresample=48000,aformat=sample_fmts=s16:channel_layouts=stereo,volume={gain:.2f}dB,apad,atrim=0:{d:.4f}",
           f"{work}/seg{i:02d}.wav")
        segs.append((f"{work}/seg{i:02d}.mp4", f"{work}/seg{i:02d}.wav", d, lead_question(e["question"])))
    outro_txt = "Subscribe for a new what if every day. Which what if next? Tell us in the comments."
    wav, d = speak_card(work, "outro", outro_txt, 8.0)
    card(f"{work}/outro.png", "outro", bq, n, label)
    ff("-loop", "1", "-framerate", str(FPS), "-i", f"{work}/outro.png", "-t", f"{d:.4f}", "-vf", "format=yuv420p",
       "-c:v", "libx264", "-crf", "14", "-preset", "veryfast", "-an", f"{work}/seg99.mp4")
    segs.append((f"{work}/seg99.mp4", wav, d, None))

    starts, total = segment_starts([s[2] for s in segs])
    # sound: crossfaded chain, then one master
    ins, fa, prev = [], [], "0:a"
    for j, s in enumerate(segs): ins += ["-i", s[1]]
    for j in range(1, len(segs)):
        fa.append(f"[{prev}][{j}:a]acrossfade=d={FADE}:c1=tri:c2=tri[a{j}]"); prev = f"a{j}"
    if not keep(f"{work}/bus.wav"):
        ff(*ins, "-filter_complex", ";".join(fa), "-map", f"[{prev}]", "-c:a", "pcm_s16le", f"{work}/bus.wav")
    # master, then AAC: the encode adds overshoot (21 Dec: -2.0 dBTP in the wav, -1.28 at 128k, -0.39 at 96k), so the
    # limiter goes lower until the AAC file itself has true peak <= -1.3 dBTP (the check allows -1.0).
    audio_k = 128
    for limit in (() if keep(f"{work}/sound.m4a") and keep(out_mp4) else (-2.0, -2.5, -3.0, -3.5, -4.0)):
        master(f"{work}/bus.wav", f"{work}/master.wav", limit)
        ff("-i", f"{work}/master.wav", "-c:a", "aac", "-b:a", f"{audio_k}k", "-aac_pns", "0", "-aac_tns", "0", "-ar", "48000", f"{work}/sound.m4a")
        a_lufs, a_tp = loudness(f"{work}/sound.m4a")
        if a_tp <= -1.3: break
    # picture: crossfaded chain
    ins, fv, prev = [], [], "0:v"
    for s in segs: ins += ["-i", s[0]]
    for j in range(1, len(segs)):
        fv.append(f"[{prev}][{j}:v]xfade=transition=fade:duration={FADE}:offset={starts[j]:.4f}[v{j}]"); prev = f"v{j}"
    if not keep(f"{work}/picture.mp4"):
        ff(*ins, "-filter_complex", ";".join(fv), "-map", f"[{prev}]", "-c:v", "libx264", "-crf", "12", "-preset", "veryfast",
           "-pix_fmt", "yuv420p", f"{work}/picture.mp4")
    # The Brain takes 45 MB at most. crf 23 when that fits (about 220 kbps for these flat drawings at 1080p); a long week
    # (20 min and more) gets a two-pass encode at the bitrate that fits next to the 128 kbps sound.
    aac = ["-c:a", "copy"]
    common = ["-preset", "medium", "-pix_fmt", "yuv420p", "-r", str(FPS), "-g", str(FPS * 4)]
    kbps = int(MAX_BYTES * 8 * 0.93 / total / 1000) - audio_k      # two-pass overshoots by about 4%
    if keep(out_mp4): pass
    elif kbps >= 260:
        ff("-i", f"{work}/picture.mp4", "-i", f"{work}/sound.m4a", "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-crf", "23",
           *common, *aac, "-shortest", "-movflags", "+faststart", out_mp4)
    if not keep(out_mp4) and (kbps < 260 or os.path.getsize(out_mp4) > MAX_BYTES):
        for p in (1, 2):
            ff("-i", f"{work}/picture.mp4", "-i", f"{work}/sound.m4a", "-map", "0:v", "-map", "1:a", "-c:v", "libx264",
               "-b:v", f"{kbps}k", "-maxrate", f"{kbps * 3}k", "-bufsize", f"{kbps * 6}k", "-pass", str(p), "-passlogfile", f"{work}/x264",
               *common, *aac, "-shortest", "-movflags", "+faststart", *(["-f", "mp4", "/dev/null"] if p == 1 else [out_mp4]))
    sys.path.insert(0, HERE)
    from mix import loudness as ld
    fl, ftp = ld(out_mp4)
    return {"segments": segs, "starts": starts, "total": duration(out_mp4), "lufs": round(fl, 1), "tp": round(ftp, 1),
            "bytes": os.path.getsize(out_mp4), "best_q": bq, "intro_txt": intro_txt, "outro_txt": outro_txt}


def contact_sheet(mp4, out_png, every=60):
    ff("-i", mp4, "-vf", f"fps=1/{every},scale=480:270,tile=5x5", "-frames:v", "1", out_png)

# ---------------------------------------------------------------- main ---------------------------------------------------

def main(argv):
    import argparse
    ap = argparse.ArgumentParser(description="One long 16:9 What If compilation from a week's Shorts.")
    g = ap.add_mutually_exclusive_group(required=True)
    g.add_argument("--week", help="any day of the ISO week, YYYY-MM-DD (Prague time)")
    g.add_argument("--episodes", help="comma-separated episode numbers")
    g.add_argument("--last-days", type=int)
    ap.add_argument("--by", choices=["posted", "saved"], default="posted",
                    help="which date counts: the day it went on YouTube (default) or the day it was saved; unposted Shorts are always left out")
    ap.add_argument("--best", type=int)
    ap.add_argument("--min", type=int, default=8, help="fewer Shorts than this in the week -> every Short on YouTube so far")
    ap.add_argument("--max-minutes", type=float, default=14.5, help="29 Dec: YouTube refused the 19:36 one (channel not phone-verified, limit 15 min); 0 = no limit")
    ap.add_argument("--work", default=None)
    ap.add_argument("--upload", action="store_true")
    a = ap.parse_args(argv)

    lib = call("/api/videos/library")
    kit_list = json.load(open(os.path.join(PROD, "youtube_kits.json")))
    kits = {k["match"]: k for k in kit_list}
    try: live = live_episodes(kit_list, call("/api/youtube/stats"))
    except Exception: live = set()
    today = datetime.now(TZ).date()
    if a.episodes:
        want = {int(x) for x in a.episodes.split(",")}
        chosen = pick_episodes(lib, None, today, a.by, live)
        skipped = sorted(want - {episode_no(e["title"]) for e in chosen})
        chosen = [e for e in chosen if episode_no(e["title"]) in want]
        if skipped: print(f"left out (not on YouTube yet): {skipped}", flush=True)
        days = [_local_day(e.get("postedAt") or e["savedAt"]) for e in chosen] or [today]
        start, end = min(days), max(days)
    else:
        start, end = week_of(date.fromisoformat(a.week)) if a.week else (today - timedelta(days=a.last_days - 1), today)
        chosen = pick_episodes(lib, start, end, a.by, live)
        if len(chosen) < a.min:                 # a thin week: every Short on YouTube so far, up to that week's end
            chosen = pick_episodes(lib, None, end, a.by, live)
            days = [_local_day(e.get("postedAt") or e["savedAt"]) for e in chosen] or [end]
            start = min(days)
    if len(chosen) < 2: raise SystemExit(f"only {len(chosen)} What If Shorts on YouTube for {start}..{end}")
    label = week_label(start, end)
    work = a.work or f"/tmp/claude-0/whatif_comp_{start.isoformat()}"
    os.makedirs(f"{work}/src", exist_ok=True)
    eps = []
    for e in chosen:
        n = episode_no(e["title"]); kit = kits.get(f"What If {n}:", {})
        f = f"{work}/src/ep{n:02d}.mp4"
        if not os.path.exists(f): urllib.request.urlretrieve(e["videoUrl"], f)
        cap = os.path.join(PROD, kit["captions"]) if kit.get("captions") else None
        cues = parse_srt(open(cap).read()) if cap and os.path.exists(cap) else []
        q = question_of(kit.get("ytTitle")) or re.sub(r"^What If \d+:\s*|\s*\(\d+:\d+\)$", "", e["title"])
        eps.append({"ep": n, "file": f, "question": q, "cues": cues, "answer": answer_of(cues),
                    "sources": sources_of(kit.get("ytDescription", ""), e.get("note", "")), "title": e["title"],
                    "tags": kit.get("ytTags", "")})
    best = a.best or best_by_views(eps) or eps[0]["ep"]
    if a.max_minutes:
        eps, dropped = fit_minutes(eps, {e["ep"]: duration(e["file"]) for e in eps}, views_by_ep(eps), best, a.max_minutes * 60)
        if dropped: print(f"left out to stay under {a.max_minutes} min (fewest views): {dropped}", flush=True)
    print(f"{len(eps)} Shorts ({label}): {[e['ep'] for e in eps]}, best {best}", flush=True)

    out = f"{work}/whatif_compilation_{start.isoformat()}.mp4"
    r = build(eps, best, label, work, out)
    total, starts = r["total"], r["starts"]
    marks = [(starts[0], "Intro")] + [(starts[i], lead_question(e["question"])) for i, e in enumerate(eps, 1)]
    chap = chapters(marks, total)
    # captions: the intro and end card lines, every Short's own captions at its place
    cues = [(0.5, starts[1], r["intro_txt"])]
    for i, e in enumerate(eps, 1):
        cues += shift_cues(e["cues"], starts[i], until=starts[i + 1] if i + 1 < len(starts) else total)
    cues.append((starts[-1] + 0.5, total, r["outro_txt"]))
    srt_path = os.path.join(HERE, "captions", f"whatif_compilation_{start.isoformat()}.srt")
    open(srt_path, "w").write(format_srt(cues))
    contact_sheet(out, f"{work}/contact.png", every=max(10, int(total / 25)))
    frame_t = striking_frame(next(e for e in eps if e["ep"] == best)["file"], f"{work}/frame.png", work)
    thumbnail(f"{work}/thumb.jpg", f"{work}/frame.png", r["best_q"], len(eps))
    mmss = clock(total)
    title = f"What If compilation {label}: {len(eps)} questions ({mmss})"
    header = (f"{title}. One long 16:9 video (1920x1080) with every What If Short put on YouTube {label}: What If "
              f"{', '.join(str(e['ep']) for e in eps)}, unchanged, one after another, each at full height on the sky-and-grass "
              f"background with its question on the side; a title card and a subscribe end card. Made by "
              f"productions/whatif/compilation.py. Every number below is spoken in its Short (captions); the full "
              f"calculation of each is in that Short's own library note.")
    items = [{"at": clock(starts[i]), "ep": e["ep"], "question": e["question"], "answer": e["answer"], "sources": e["sources"]}
             for i, e in enumerate(eps, 1)]
    note = build_note(header, items)
    names = []                      # only sources the note itself carries (the video check compares the two)
    for e in eps:
        for nm in source_names(e["sources"]):
            if nm not in names and nm in note: names.append(nm)
    src_line = "; ".join(names)
    if len(src_line) > 1500: src_line = src_line[:src_line.rfind(";", 0, 1500)] + "; and more (each Short's description)"
    bq_rest = re.sub(r"^what if\s+", "", r["best_q"], flags=re.I).rstrip("?")
    yt_title = f"What If… {bq_rest}? And {len(eps) - 1} more answers"
    if len(yt_title) > 100: yt_title = f"What If… {bq_rest}?"[:100]
    desc = (f"{len(eps)} what ifs in one go, from the week of {label}: {r['best_q']} And {len(eps) - 1} more questions, "
            f"each answered with real numbers, step by step.\n\n" + "\n".join(chap) +
            "\n\nEvery number is worked out two ways from official sources. Thought experiments; assumptions are on screen "
            f"in each answer. Sources: {src_line}.\n\nSubscribe for a new what if every day. Which what if next?\n\n{HASHTAGS}")
    topics = []                     # each Short's own first topic tag
    for e in eps:
        t = next((x.strip() for x in e["tags"].split(",") if x.strip() and x.strip() not in ("what if", "science", "physics", "space")), "")
        if t and t not in topics: topics.append(t)
    tags = "what if, what if compilation, science, physics, space, thought experiment"
    for t in topics:
        if len(tags) + len(t) + 2 > 480: break
        tags += ", " + t
    facts = {"file": out, "duration": round(total, 2), "mmss": mmss, "lufs": r["lufs"], "tp": r["tp"], "bytes": r["bytes"],
             "title": title, "chapters": chap, "srt": srt_path, "thumb": f"{work}/thumb.jpg", "thumb_frame_s": frame_t,
             "contact": f"{work}/contact.png", "episodes": [e["ep"] for e in eps], "best": best, "note_chars": len(note)}
    json.dump({"facts": facts, "note": note, "ytTitle": yt_title, "ytDescription": desc, "ytTags": tags[:480]},
              open(f"{work}/result.json", "w"), indent=1, ensure_ascii=False)
    print(json.dumps(facts, indent=1), flush=True)
    if r["bytes"] > MAX_BYTES or not (-18 <= r["lufs"] <= -11) or r["tp"] > -1.0: raise SystemExit("file too big or loudness off")
    if a.upload: upload(work)


def upload(work):
    res = json.load(open(f"{work}/result.json")); f = res["facts"]
    video = call("/api/videos/upload", open(f["file"], "rb").read(), "video/mp4")["url"]
    call("/api/videos/library", json.dumps({"title": f["title"], "business": "whatif", "videoUrl": video, "note": res["note"]}).encode())
    thumb = call("/api/videos/thumb", open(f["thumb"], "rb").read(), "image/jpeg")["url"]
    path = os.path.join(PROD, "youtube_kits.json")
    match = f["title"].split(":")[0] + ":"
    kit = {"match": match, "ytTitle": res["ytTitle"], "ytDescription": res["ytDescription"], "ytTags": res["ytTags"],
           "captions": os.path.relpath(f["srt"], PROD), "thumbUrl": thumb}
    kits = [k for k in json.load(open(path)) if k["match"] != match] + [kit]
    with open(path, "w") as fh: fh.write(json.dumps(kits, indent=1, ensure_ascii=False) + "\n")
    subprocess.run([sys.executable, "youtube_kits.py"], cwd=PROD, check=True)
    print(json.dumps({"videoUrl": video, "thumbUrl": thumb, "match": match}), flush=True)


if __name__ == "__main__":
    if sys.argv[1:2] == ["--upload-only"]: upload(sys.argv[2])
    else: main(sys.argv[1:])
