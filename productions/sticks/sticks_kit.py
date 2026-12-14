"""The Sticks: shared pieces for every episode (1 Dec). Look: style.py (Jarne: "perfect"). Six-year-old Finn narrates,
free voices cast by Jarne, no music, small sound effects only. Run with /tmp/claude-0/tts/bin/python.
An episode = LINES (key, who, text) + SHOTS (keys, extra seconds, draw(d, t), zoom(t) or None) + cues(starts)."""
import math, os, subprocess, sys
from multiprocessing import Pool
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, "..", "tts"))
from style import *  # noqa: F401,F403
sys.path.insert(0, os.path.join(HERE, ".."))
from master import master  # noqa: E402  (13 Dec: final loudness master for the video check)
from PIL import Image, ImageDraw

FPS = 30
VOICES = {"N": ("am_puck", 1.05, 1.38), "FINN": ("am_puck", 1.05, 1.38), "ROB": ("am_michael", 1.0, 0.94), "LENA": ("bf_emma", 1.0, 1.0), "MIA": ("af_heart", 1.05, 1.15)}
SFX = os.path.join(HERE, "sfx")

def sfx(name): return os.path.join(SFX, f"sfx_{name}.mp3")
def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))
def say(dirpath, key, who, txt):
    from say import say as kokoro
    path = f"{dirpath}/{key}.mp3"
    if not os.path.exists(path):
        v, sp, pitch = VOICES[who]
        kokoro(txt, v, path, speed=sp, pitch=pitch)
    return dur(path)

def say_natural(dirpath, key, who, chunks):
    """Jarne, 7 Dec: Finn must sound like a real child talking. A line in chunks: (text, speed factor, pause after in s).
    Each chunk is spoken on its own (so the speed and the stress change within a line) and joined with real pauses."""
    from say import say as kokoro
    path = f"{dirpath}/{key}.mp3"
    if os.path.exists(path): return dur(path)
    v, sp, pitch = VOICES[who]
    parts = []
    for i, (text, f, pause) in enumerate(chunks):
        cp = f"{dirpath}/{key}_c{i}.mp3"
        kokoro(text, v, cp, speed=sp * f, pitch=pitch)
        parts.append(cp)
        if pause > 0:
            sil = f"{dirpath}/{key}_p{i}.mp3"
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", f"anullsrc=r=24000:cl=mono", "-t", str(pause), "-b:a", "160k", sil], check=True)
            parts.append(sil)
    lst = f"{dirpath}/{key}_list.txt"
    open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst, "-ar", "24000", "-ac", "1", "-b:a", "160k", path], check=True)
    return dur(path)

def ease(x): x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)
def walk(t, speed=7.0, amp=22): s = math.sin(t * speed); return {"lh": amp * s, "rh": -amp * s, "ls": 20 * s, "rs": -20 * s}
def shoe(d, x, y, col=(60, 60, 200)):
    d.rounded_rectangle([Q(x - 26, y - 16), Q(x + 26, y)], radius=int(8 * S), fill=col, outline=INK, width=int(4 * S))

def zoom(im, cx, cy, z):
    if z <= 1.001: return im
    w, h = W * S / z, H * S / z
    x0 = max(0, min(W * S - w, cx * S - w / 2)); y0 = max(0, min(H * S - h, cy * S - h / 2))
    return im.crop((int(x0), int(y0), int(x0 + w), int(y0 + h))).resize((W * S, H * S), Image.BICUBIC)

def title_card(num, name):
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, H)], fill=C["wall"])
        a = ease(t / 0.6)
        d.text(Q(W / 2, 820), "The Sticks", font=font("ExtraBold", 120), fill=INK, anchor="mm")
        for i, col in enumerate(("rob", "lena", "mia", "finn")):
            r = 26 * a
            d.ellipse([Q(390 + i * 100 - r, 960 - r), Q(390 + i * 100 + r, 960 + r)], fill=C[col], outline=INK, width=int(4 * S))
        d.text(Q(W / 2, 1090), f"Episode {num} · {name}", font=font("Medium", 46), fill=INK, anchor="mm")
    return draw

_P = None
def _frame(i):
    plan, subs, out = _P
    tt = i / FPS
    for start, end, draw, zm in plan:
        if start <= tt < end: break
    im, d = canvas(); lt = tt - start
    draw(d, lt)
    if zm: cx, cy, z = zm(lt); im = zoom(im, cx, cy, z); d = ImageDraw.Draw(im)
    for a, b, txt in subs:
        if a <= tt < b: caption(d, txt); break
    im.resize((W, H), Image.BILINEAR).save(f"{out}/{i:05d}.jpg", quality=88)

def build(dirpath, lines, shots, cues, out_mp4, natural=None):
    """natural (14 Dec, season 2): {key: chunks} spoken with say_natural (Finn like a real child); the chunks must say
    exactly the line's text, so the captions stay the spoken words. Opening A/B test (LEARNINGS, The Sticks, 14 Dec):
    when the first shot has lines (no title card), its first caption is on screen from 0 s and there is no sting."""
    global _P
    os.makedirs(dirpath + "/f", exist_ok=True)
    for f in os.listdir(dirpath + "/f"): os.remove(f"{dirpath}/f/{f}")
    who_of = {k: who for k, who, _ in lines}
    for k, chunks in (natural or {}).items():
        line = next(txt for kk, _, txt in lines if kk == k)
        assert " ".join(c[0] for c in chunks) == line, f"{k}: chunks do not say the line"
        say_natural(dirpath, k, who_of[k], chunks)
    durs = {k: say(dirpath, k, who, txt) for k, who, txt in lines}
    text = {k: txt for k, _, txt in lines}
    card = not shots[0][0]
    t0 = 0.0; plan = []; audio = []; subs = []
    for keys, extra, draw, zm in shots:
        start = t0; cur = t0 + (0.2 if keys else 0)
        for k in keys:
            shown = 0.0 if (not card and start == 0 and not subs) else cur
            audio.append((f"{dirpath}/{k}.mp3", cur, 1.0)); subs.append((shown, cur + durs[k] + 0.1, text[k])); cur += durs[k] + 0.15
        end = (cur if keys else t0) + extra
        plan.append((start, end, draw, zm)); t0 = end
    total = t0
    # Captions for YouTube (2 Dec: AI search reads them), the same lines as the on-screen subtitles.
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
    from captions import write_srt
    write_srt(subs, out_mp4.replace(".mp4", ".srt"))
    if os.environ.get("CAPTIONS_ONLY"):
        print(f"captions -> {out_mp4.replace('.mp4', '.srt')}"); return
    audio += ([(sfx("sting"), 0.1, 0.7)] if card else []) + cues([p[0] for p in plan])
    _P = (plan, subs, dirpath + "/f")
    with Pool(4) as pool: list(pool.imap_unordered(_frame, range(int(total * FPS)), chunksize=30))
    inputs, filters = [], []
    for j, (src, at, vol) in enumerate(audio):
        inputs += ["-i", src]; filters.append(f"[{j}:a]adelay={int(at*1000)}|{int(at*1000)},volume={vol}[a{j}]")
    filters.append("".join(f"[a{j}]" for j in range(len(audio))) + f"amix=inputs={len(audio)}:normalize=0,apad,atrim=0:{total:.2f}[mix]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", ";".join(filters), "-map", "[mix]", f"{dirpath}/audio.wav"], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{dirpath}/f/%05d.jpg", "-i", f"{dirpath}/audio.wav",
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-shortest", out_mp4], check=True)
    # 13 Dec: the raw mix sat near -19 LUFS (S1E12 also peaked at -0.3 dBTP) and failed the video check; master it (video copied).
    m = master(out_mp4)
    print(f"{total:.1f} s -> {out_mp4} ({m['lufs']} LUFS, {m['tp']} dBTP)")
