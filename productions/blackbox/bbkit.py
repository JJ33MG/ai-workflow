"""The Black Box Files: reusable building blocks (1 Dec).

Look agreed with Jarne on 30 Nov ("perfect"): a dark file style, technical line drawings, a calm British narrator,
tension sound instead of music. An episode is a list of LINES (key, text) and SHOTS (line keys, extra seconds, draw);
render() makes the 16:9 long video, render_short() a vertical Short from a chosen stretch of shots.
Voice: Kokoro (free, Apache 2.0), voice bm_george. Run with /tmp/claude-0/tts/bin/python (PIL, numpy, kokoro-onnx).
"""
import math, os, subprocess, sys, textwrap
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "tts"))
sys.path.insert(0, os.path.join(HERE, ".."))
from master import master  # noqa: E402  (13 Dec: final loudness master for the video check)
W, H, S, FPS = 1920, 1080, 2, 30
BG, PAPER, LINE, AMBER, RED, DIM, GREEN = (14, 18, 28), (226, 222, 210), (205, 214, 228), (255, 176, 46), (232, 72, 60), (90, 100, 120), (90, 200, 140)
WATER, LAND = (20, 30, 48), (60, 80, 110)
FONT = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"
SFX = os.path.join(HERE, "sfx")
NARRATOR = ("bm_george", 0.92)
_f = {}

def font(w, s, mono=False):
    k = (w, s, mono)
    if k not in _f: _f[k] = ImageFont.truetype(MONO if mono else FONT.format(w), int(s * S))
    return _f[k]
def Q(x, y): return (x * S, y * S)
def ease(x): x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)
def fade(col, a): return tuple(int(c * a + BG[i] * (1 - a)) for i, c in enumerate(col))

# ---------- sound ----------
def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))
def narrate(dirpath, key, text):
    from say import say
    path = f"{dirpath}/{key}.mp3"
    if not os.path.exists(path): say(text, NARRATOR[0], path, speed=NARRATOR[1])
    return dur(path)
def sfx(name): return os.path.join(SFX, f"sfx_{name}.mp3")

# ---------- building blocks (all take d and the shot's own time t) ----------
def grid(d):
    d.rectangle([Q(0, 0), Q(W, H)], fill=BG)
    for x in range(0, W, 80): d.line([Q(x, 0), Q(x, H)], fill=(22, 28, 42), width=S)
    for y in range(0, H, 80): d.line([Q(0, y), Q(W, y)], fill=(22, 28, 42), width=S)

def stamp(d, txt): d.text(Q(60, 50), txt, font=font("Bold", 22, mono=True), fill=DIM)

def plane_side(d, cx, cy, s=1.0, col=LINE, engines=2, nose_down=0.0):
    """An airliner in side view as a line drawing, nose to the right. nose_down tilts it (degrees)."""
    a = math.radians(nose_down)
    def p(x, y):
        x, y = x * s, y * s
        return Q(cx + x * math.cos(a) - y * math.sin(a), cy + x * math.sin(a) + y * math.cos(a))
    body = [(-420, 0), (-380, -38), (300, -42), (390, -30), (430, -8), (420, 14), (360, 30), (-360, 30), (-410, 18)]
    d.polygon([p(*q) for q in body], fill=BG); d.line([p(*q) for q in body + [body[0]]], fill=col, width=int(3 * S))
    d.line([p(-360, -38), p(-450, -170), p(-420, -170), p(-300, -38)], fill=col, width=int(3 * S))
    d.line([p(-40, 10), p(-60, 70), p(20, 70), p(120, 10)], fill=col, width=int(3 * S))
    for i in range(engines if engines <= 2 else 2):
        ex = 0 - i * 140
        d.rounded_rectangle([p(ex, 34), p(ex + 110, 62)] if a == 0 else [p(ex, 34), p(ex + 110, 62)], radius=int(12 * s * S), outline=col, width=int(3 * S))
    for x in range(-300, 300, 36): d.ellipse([p(x, -24), p(x + 12, -12)], outline=col, width=int(2 * S))
    d.line([p(360, -30), p(400, -24), p(395, -12), p(360, -14), p(360, -30)], fill=col, width=int(2 * S))

def date_card(top, sub=None):
    def draw(d, t):
        grid(d)
        d.text(Q(W / 2, 470), top[: max(0, int(t * 9))], font=font("Bold", 90, mono=True), fill=PAPER, anchor="mm")
        if sub and t > 1.6: d.text(Q(W / 2, 600), sub, font=font("Medium", 44), fill=DIM, anchor="mm")
    return draw

def plane_card(tag, label, engines=2):
    def draw(d, t):
        grid(d); stamp(d, tag)
        plane_side(d, 960 + 20 * math.sin(t * 0.6), 520 + 6 * math.sin(t * 1.3), s=1.6, engines=engines)
        d.text(Q(960, 860), label, font=font("SemiBold", 40), fill=LINE, anchor="mm")
    return draw

def gauges(tag, names, off_at, warn=None, value=92, floor=0.0):
    """Engine N1 dials; each stops at its off_at second (None = keeps running). warn: text per dial when it stops.
    floor: the share of the value a dial falls to (0 = stopped; above 0 for an engine that rolls back but keeps running)."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        n_ = len(names); gap = 1600 / n_
        r = min(200, gap * 0.38)
        for i, name in enumerate(names):
            cx = 160 + gap * (i + 0.5); cy = 540
            off = off_at[i]
            n = 1.0 if off is None or t < off else max(floor, 1.0 - (t - off) / 2.5)
            d.arc([Q(cx - r, cy - r), Q(cx + r, cy + r)], 150, 390, fill=DIM, width=int(10 * S))
            d.arc([Q(cx - r, cy - r), Q(cx + r, cy + r)], 150, 150 + 240 * n * 0.92, fill=LINE if n > 0.2 else RED, width=int(10 * S))
            d.text(Q(cx, cy), f"{int(value * n)}%", font=font("Bold", int(64 * r / 200), mono=True), fill=LINE if n > 0.2 else RED, anchor="mm")
            d.text(Q(cx, cy + r * 0.6), name, font=font("Bold", int(28 * max(0.7, r / 200)), mono=True), fill=DIM, anchor="mm")
            if off is not None and t >= off and int(t * 3) % 2 == 0 and warn:
                d.text(Q(cx, cy - r - 60), warn[i], font=font("Bold", int(36 * max(0.6, r / 200)), mono=True), fill=AMBER, anchor="mm")
    return draw

def bars(tag, rows, unit="kg", fmt="{:,}"):
    """rows: (label, value, colour); the longest value fills the bar."""
    top = max(v for _, v, _ in rows)
    def draw(d, t):
        grid(d); stamp(d, tag)
        for i, (label, v, col) in enumerate(rows):
            y = 330 + i * 230
            a = ease((t - i * 0.8) / 0.9)
            d.text(Q(220, y - 70), label, font=font("SemiBold", 40), fill=col)
            d.rectangle([Q(220, y), Q(1520, y + 90)], outline=DIM, width=int(3 * S))
            if a > 0: d.rectangle([Q(220, y), Q(220 + 1300 * v / top * a, y + 90)], fill=col)
            d.text(Q(1560, y + 45), f"{fmt.format(v)} {unit}", font=font("Bold", 44, mono=True), fill=col, anchor="lm")
    return draw

def big_number(tag, number, lines=(), col=AMBER):
    def draw(d, t):
        grid(d); stamp(d, tag)
        a = ease(t / 0.8)
        size = int(120 + 160 * a)
        while size > 40 and d.textlength(number, font=font("ExtraBold", size)) > 1720 * S: size -= 8  # never wider than the frame
        d.text(Q(W / 2, 430), number, font=font("ExtraBold", size), fill=col, anchor="mm")
        for i, l in enumerate(lines):
            if t > 0.6 + i * 0.7: d.text(Q(W / 2, 720 + i * 80), l, font=font("Bold", 44, mono=True) if i == 0 else font("Medium", 38), fill=LINE if i == 0 else DIM, anchor="mm")
    return draw

def card(tag, heading, lines=(), col=PAPER):
    """A heading and a few short points, appearing one by one."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.text(Q(180, 260), heading, font=font("ExtraBold", 72), fill=col)
        for i, l in enumerate(lines):
            if t > 0.8 + i * 1.1:
                y = 420 + i * 110
                d.ellipse([Q(190, y + 18), Q(214, y + 42)], fill=AMBER)
                for j, part in enumerate(textwrap.wrap(l, 58)): d.text(Q(250, y + j * 52), part, font=font("Medium", 42), fill=LINE)
    return draw

def quote(tag, text, who):
    def draw(d, t):
        grid(d); stamp(d, tag)
        shown = text[: int(len(text) * min(1.0, t / max(1.5, len(text) / 22)))]
        for i, part in enumerate(textwrap.wrap(shown, 40)):
            d.text(Q(W / 2, 400 + i * 86), part, font=font("Bold", 62, mono=True), fill=PAPER, anchor="mm")
        if t > 1.5: d.text(Q(W / 2, 820), who, font=font("Medium", 36), fill=AMBER, anchor="mm")
    return draw

def timeline(tag, events, upto=None):
    """events: (time label, text); they light up one by one, or up to `upto`."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        n = len(events); x0, x1 = 200, 1720
        d.line([Q(x0, 540), Q(x1, 540)], fill=DIM, width=int(4 * S))
        lit = min(n, int(t / 1.2) + 1) if upto is None else upto
        for i, (when, what) in enumerate(events):
            x = x0 + (x1 - x0) * (i / max(1, n - 1))
            on = i < lit
            d.ellipse([Q(x - 14, 526), Q(x + 14, 554)], fill=AMBER if on else DIM)
            d.text(Q(x, 480), when, font=font("Bold", 30, mono=True), fill=AMBER if on else DIM, anchor="mm")
            if on:
                for j, part in enumerate(textwrap.wrap(what, 16)): d.text(Q(x, 600 + j * 40), part, font=font("Medium", 30), fill=LINE, anchor="mm")
    return draw

def altitude(tag, points, marks=(), unit="ft"):
    """A glide profile: points = (minutes, feet). It draws itself over the shot; marks = (minutes, label)."""
    tmax = max(p[0] for p in points); amax = max(p[1] for p in points)
    X = lambda m: 220 + 1480 * m / tmax
    Y = lambda a: 880 - 640 * a / amax
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.line([Q(220, 880), Q(1700, 880)], fill=DIM, width=int(3 * S)); d.line([Q(220, 880), Q(220, 220)], fill=DIM, width=int(3 * S))
        for a in range(0, int(amax) + 1, 10000):
            d.text(Q(200, Y(a)), f"{a:,}", font=font("Bold", 24, mono=True), fill=DIM, anchor="rm")
        u = ease(t / 5.0)
        shown = [p for p in points if p[0] <= tmax * u]
        if len(shown) >= 2: d.line([Q(X(m), Y(a)) for m, a in shown], fill=AMBER, width=int(5 * S))
        for m, label in marks:
            if m <= tmax * u:
                a = next((p[1] for p in points if p[0] >= m), 0)
                d.ellipse([Q(X(m) - 9, Y(a) - 9), Q(X(m) + 9, Y(a) + 9)], fill=RED)
                d.text(Q(X(m) + 16, Y(a) - 30), label, font=font("SemiBold", 28), fill=LINE)
        d.text(Q(960, 950), "minutes", font=font("Medium", 26), fill=DIM, anchor="mm")
    return draw

def route_map(tag, places, route, glide=None, land=(), water=(), labels=(), progress_s=6.0, glide_s=4.0):
    """places: name -> (x, y). route: names flown (amber). glide: (from, to) drawn red after the route."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        for poly in water: d.polygon([Q(*p) for p in poly], outline=LAND, fill=WATER)
        for poly in land: d.polygon([Q(*p) for p in poly], outline=LAND, fill=(26, 34, 50))
        for (x, y), txt in labels: d.text(Q(x, y), txt, font=font("Medium", 22), fill=DIM)
        for name, (x, y) in places.items():
            hot = glide and name == glide[1]
            d.ellipse([Q(x - 7, y - 7), Q(x + 7, y + 7)], fill=AMBER if hot else LINE)
            d.text(Q(x + 14, y - 30), name, font=font("SemiBold", 24), fill=AMBER if hot else LINE)
        pts = [places[n] for n in route]
        u = ease(t / progress_s); total = len(pts) - 1
        cur = pts[0]
        for i in range(total):
            a, b = pts[i], pts[i + 1]
            k = max(0.0, min(1.0, u * total - i))
            if k <= 0: break
            cur = (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)
            d.line([Q(*a), Q(*cur)], fill=AMBER, width=int(4 * S))
        if glide and t > progress_s:
            a, b = places[glide[0]], places[glide[1]]; v = ease((t - progress_s) / glide_s)
            cur = (a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v)
            d.line([Q(*a), Q(*cur)], fill=RED, width=int(4 * S))
        d.polygon([Q(cur[0] - 12, cur[1] - 6), Q(cur[0] + 14, cur[1]), Q(cur[0] - 12, cur[1] + 6)], fill=AMBER)
    return draw

def title(series, name, sub):
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, H)], fill=BG); a = ease(t / 1.0)
        d.text(Q(W / 2, 430), series, font=font("Bold", 34, mono=True), fill=fade(DIM, a), anchor="mm")
        d.text(Q(W / 2, 540), name, font=font("ExtraBold", 110), fill=fade(PAPER, a), anchor="mm")
        d.text(Q(W / 2, 650), sub, font=font("Medium", 36), fill=fade(AMBER, a), anchor="mm")
    return draw

def chapter(num, name):
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, H)], fill=BG); a = ease(t / 0.6)
        d.text(Q(W / 2, 480), f"CHAPTER {num}", font=font("Bold", 30, mono=True), fill=fade(AMBER, a), anchor="mm")
        d.text(Q(W / 2, 560), name, font=font("ExtraBold", 80), fill=fade(PAPER, a), anchor="mm")
    draw.chapter = name  # read by CHAPTERS_ONLY to write the YouTube chapters
    return draw

def split(t_switch, first, second):
    """One shot that changes picture halfway (for a long narration line)."""
    return lambda d, t: first(d, t) if t < t_switch else second(d, t - t_switch)

def sources(lines):
    def draw(d, t):
        grid(d); stamp(d, "SOURCES")
        for i, l in enumerate(lines):
            for j, part in enumerate(textwrap.wrap(l, 80)): d.text(Q(180, 260 + i * 120 + j * 44), part, font=font("Medium", 32), fill=LINE)
    return draw

# ---------- rendering ----------
def write_srt(subs, path):
    """The narration as YouTube captions (2 Dec: AI search reads them)."""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
    from captions import write_srt as w
    w(subs, path)

def plan_timeline(dirpath, lines, shots, gap=0.25, pause=0.2):
    durs = {k: narrate(dirpath, k, txt) for k, txt in lines}
    t0 = 0.0; plan = []; voice = []
    for keys, extra, draw in shots:
        cur = t0 + gap
        for k in keys: voice.append((f"{dirpath}/{k}.mp3", cur, 1.0)); cur += durs[k] + pause
        end = (cur if keys else t0) + extra
        plan.append((t0, end, draw)); t0 = end
    return plan, voice, t0

_PLAN = None
def _frame(args):
    i, out, size = args
    tt = i / FPS
    for start, end, draw in _PLAN:
        if start <= tt < end: break
    im = Image.new("RGB", (W * S, H * S), BG); d = ImageDraw.Draw(im)
    draw(d, tt - start)
    im = im.resize((W, H), Image.BILINEAR)
    if size == "short": im = _vertical(im, tt)
    im.save(f"{out}/{i:06d}.jpg", quality=88)
    return i

_SHORT = {}
def _vertical(im, tt):
    """Places the 16:9 picture in a 9:16 frame with the title above and the spoken line below."""
    v = Image.new("RGB", (1080, 1920), BG); d = ImageDraw.Draw(v)
    v.paste(im.resize((1080, 608), Image.BICUBIC), (0, 640))
    f1 = ImageFont.truetype(MONO, 34); f2 = ImageFont.truetype(FONT.format("ExtraBold"), 74); f3 = ImageFont.truetype(FONT.format("Bold"), 56)
    d.text((540, 330), "THE BLACK BOX FILES", font=f1, fill=DIM, anchor="mm")
    for j, part in enumerate(textwrap.wrap(_SHORT.get("title", ""), 20)): d.text((540, 430 + j * 86), part, font=f2, fill=PAPER, anchor="mm")
    for (start, end, txt) in _SHORT.get("subs", []):
        if start <= tt < end:
            for j, part in enumerate(textwrap.wrap(txt, 28)): d.text((540, 1340 + j * 70), part, font=f3, fill=PAPER, anchor="mm", stroke_width=4, stroke_fill=BG)
            break
    return v

def mix(audio, total, out_wav):
    inputs, filt = [], []
    for j, (src, at, vol) in enumerate(audio):
        inputs += ["-i", src]; filt.append(f"[{j}:a]adelay={int(at*1000)}|{int(at*1000)},volume={vol}[a{j}]")
    filt.append("".join(f"[a{j}]" for j in range(len(audio))) + f"amix=inputs={len(audio)}:normalize=0,apad,atrim=0:{total:.2f}[mix]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", ";".join(filt), "-map", "[mix]", out_wav], check=True)

def drone_bed(total, vol=0.3):
    """The tension sound under the whole film, looped."""
    out, t = [], 0.0
    while t < total: out.append((sfx("drone"), t, vol)); t += 21.5
    return out

def encode(frames_dir, wav, out_mp4):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{frames_dir}/%06d.jpg", "-i", wav, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21",
                    "-preset", "veryfast", "-c:a", "aac", "-b:a", "192k", "-shortest", out_mp4], check=True)
    # 13 Dec: the raw mix sat at -19 to -20 LUFS with peaks up to +0.5 dBTP and failed the video check; master it (video copied).
    # A long film (10+ min) keeps 128k AAC so it stays under the 45 MB upload limit.
    return master(out_mp4, bitrate="192k" if os.path.basename(out_mp4).count("_short") else "128k")

def short_suffix(n):
    """First Short: _short; the second (3 Dec: two Shorts per video): _short2, and so on."""
    return "_short" if n == 0 else f"_short{n + 1}"

def render(dirpath, lines, shots, cues, out_mp4, short=None):
    """cues(starts, total) -> list of (sfx path, at, volume). short = (title, first shot, last shot) for the vertical Short,
    or a list of those for several Shorts (written as _short.mp4, _short2.mp4, ...)."""
    global _PLAN
    os.makedirs(dirpath, exist_ok=True)
    plan, voice, total = plan_timeline(dirpath, lines, shots)
    starts = [p[0] for p in plan]
    texts = dict(lines)
    shorts = [] if not short else ([short] if isinstance(short, (tuple, dict)) else list(short))
    write_srt([(at, at + dur(src) + 0.1, texts[os.path.basename(src)[:-4]]) for src, at, _ in voice], out_mp4.replace(".mp4", ".srt"))
    for n, sh in enumerate(shorts):
        if isinstance(sh, dict): continue  # its captions are written by _render_short, with the intro and the question
        _, a, b = sh
        off, send = plan[a][0], plan[b][1]
        write_srt([(at - off, at - off + dur(src) + 0.1, texts[os.path.basename(src)[:-4]]) for src, at, _ in voice if off <= at < send],
                  out_mp4.replace(".mp4", f"{short_suffix(n)}.srt"))
    if os.environ.get("CHAPTERS_ONLY"):  # YouTube chapters (7 Dec): 0:00 first, then the start of every chapter card
        marks = [(a, getattr(dr, "chapter")) for a, _, dr in plan if hasattr(dr, "chapter")]
        if not marks or marks[0][0] > 0.5: marks.insert(0, (0.0, "Intro"))
        else: marks[0] = (0.0, marks[0][1])
        print("\n".join(f"{int(a // 60)}:{int(a % 60):02d} {n}" for a, n in marks)); return
    if os.environ.get("CAPTIONS_ONLY"):
        print(f"captions -> {out_mp4.replace('.mp4', '.srt')}"); return
    if not os.environ.get("SHORTS_ONLY"):
        audio = voice + drone_bed(total) + cues(starts, total)
        frames = f"{dirpath}/f"; os.makedirs(frames, exist_ok=True)
        for f in os.listdir(frames): os.remove(os.path.join(frames, f))
        _PLAN = plan
        with Pool(4) as pool: list(pool.imap_unordered(_frame, [(i, frames, "long") for i in range(int(total * FPS))], chunksize=60))
        mix(audio, total, f"{dirpath}/audio.wav"); encode(frames, f"{dirpath}/audio.wav", out_mp4)
        print(f"long: {total/60:.1f} min -> {out_mp4}")
    pick = [int(x) for x in os.environ.get("SHORT_PICK", "").split(",") if x]  # e.g. SHORT_PICK=2: only the second Short
    for n, sh in enumerate(shorts):
        if pick and n + 1 not in pick: continue
        _render_short(dirpath, plan, voice, total, texts, cues, starts, out_mp4, sh, short_suffix(n))

def shot_of(shots, key):
    """The index of the shot in which line `key` is spoken (to pick a Short's range by its lines)."""
    return next(i for i, (keys, _, _) in enumerate(shots) if key in keys)

def _teaser_card(text):
    """The question a Short ends on (7 Dec): big, centred, before 'Full story on our channel'."""
    def draw(d, t):
        grid(d)
        for j, part in enumerate(textwrap.wrap(text, 30)):
            d.text(Q(W / 2, 420 + j * 100), part, font=font("ExtraBold", 72), fill=PAPER, anchor="mm")
    return draw

def _render_short(dirpath, plan, voice, total, texts, cues, starts, out_mp4, short, suffix):
    """short = (title, first shot, last shot), or (Jarne, 7 Dec: Shorts must first sketch the situation and end on a
    question, without giving the ending away) a dict: title, a, b (shot range), intro (lines said first, over the
    episode's opening picture), outro (the question it ends on)."""
    global _PLAN
    if True:  # kept indented as before the split into several Shorts
        spec = short if isinstance(short, dict) else {"title": short[0], "a": short[1], "b": short[2]}
        stitle, a, b = spec["title"], spec["a"], spec["b"]
        sub_plan = plan[a:b + 1]; off = sub_plan[0][0]
        subs, svoice = [], []
        # the set-up: new lines over the episode's first picture
        lead = 0.0; intro_plan = []
        for j, line in enumerate(spec.get("intro", [])):
            key = f"s{suffix}_i{j}"; d_ = narrate(dirpath, key, line)
            svoice.append((f"{dirpath}/{key}.mp3", lead + 0.25, 1.0)); subs.append((lead + 0.25, lead + 0.25 + d_ + 0.1, line))
            lead += 0.25 + d_ + 0.2
        if lead: intro_plan = [(0.0, lead + 0.3, plan[0][2])]; lead += 0.3
        _PLAN = intro_plan + [(s - off + lead, e - off + lead, dr) for s, e, dr in sub_plan]
        stotal = _PLAN[-1][1]; seg_end = off + stotal - lead  # where the clipped part ends on the long timeline
        for src, at, vol in voice:
            if off <= at < seg_end:
                k = os.path.basename(src)[:-4]
                subs.append((at - off + lead, at - off + lead + dur(src) + 0.1, texts[k])); svoice.append((src, at - off + lead, vol))
        if spec.get("outro"):
            key = f"s{suffix}_o"; d_ = narrate(dirpath, key, spec["outro"])
            svoice.append((f"{dirpath}/{key}.mp3", stotal + 0.3, 1.0)); subs.append((stotal + 0.3, stotal + 0.4 + d_, spec["outro"]))
            _PLAN.append((stotal, stotal + d_ + 0.9, _teaser_card(spec["outro"]))); stotal += d_ + 0.9
        off -= lead  # sound cues keep their place in the shifted timeline
        _SHORT.clear(); _SHORT.update({"title": stitle, "subs": subs})
        # The Short ends on the tension, then a card: "Full story on our channel".
        end_card = 2.5
        _PLAN.append((stotal, stotal + end_card, lambda d, t: (grid(d), d.text(Q(W / 2, 500), "Full story on our channel", font=font("ExtraBold", 80), fill=PAPER, anchor="mm"),
                                                                d.text(Q(W / 2, 620), "THE BLACK BOX FILES", font=font("Bold", 36, mono=True), fill=AMBER, anchor="mm"))))
        stotal += end_card
        sframes = f"{dirpath}/fs"; os.makedirs(sframes, exist_ok=True)
        for f in os.listdir(sframes): os.remove(os.path.join(sframes, f))
        with Pool(4) as pool: list(pool.imap_unordered(_frame, [(i, sframes, "short") for i in range(int(stotal * FPS))], chunksize=60))
        scues = [c for c in cues(starts, total) if off + lead <= c[1] < seg_end]
        mix(svoice + drone_bed(stotal) + [(s, at - off, v) for s, at, v in scues] + [(sfx("hit"), stotal - end_card, 0.6)], stotal, f"{dirpath}/audio_s.wav")
        out_s = out_mp4.replace(".mp4", f"{suffix}.mp4"); encode(sframes, f"{dirpath}/audio_s.wav", out_s)
        write_srt(sorted(subs), out_s.replace(".mp4", ".srt"))
        print(f"short: {stotal:.0f} s -> {out_s}")
