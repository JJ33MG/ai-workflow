"""Concept proof Shorts (22 Dec, v2): the shared kit for the three small proof videos of the new channel concepts.

Why small (Jarne, 22 Dec, rejecting the Terra Run pilot: "in het vervolg, in plaats van direct een ganse video van 7 minuten te
maken, stuur mij eerst een kleine proefvideo"): every concept gets one 30-60 s Short, side by side, before anything long is built.
Research and the choice of concepts: docs/youtube-concepts-dec-2026-v2.md.

A proof is a list of beats (key, spoken line). The kit speaks each line (Kokoro, free, Apache 2.0), lays the beats end to end,
calls the episode's draw(key, u, tl, t) for every frame (u = 0..1 through the beat, tl = seconds into the beat, t = global),
adds word-chunk captions at the bottom, mixes the sound with the What If mix (voice on top, Mixkit music ducked under it,
-14 LUFS, true peak <= -1.5 dBTP, no tonal effects: productions/whatif/mix.py) and writes the .mp4, the .srt and a contact sheet.
The first spoken word starts at 0.15 s (rule "Hook first": the hook line is the very first thing heard and seen).
Run every proof with /tmp/claude-0/tts/bin/python (PIL, numpy, kokoro_onnx).
"""
import json, math, os, shutil, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
PROD = os.path.dirname(HERE)
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.join(PROD, "tts"))
sys.path.insert(0, os.path.join(PROD, "whatif"))
from say import say  # noqa: E402
import mix as wmix  # noqa: E402

W, H, FPS = 1080, 1920, 30
OUT = os.path.join(HERE, "out")
INTER = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
MONO = "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-{}.ttf"
# Mixkit Stock Music Free License; the same files the RoamGem story reels fetched from assets.mixkit.co/music/<id>/<id>.mp3
MUSIC_CACHE = "/tmp/claude-0/story/music/{}.mp3"
LEAD = 0.15
_fc = {}


def font(weight, size, mono=False):
    k = (weight, size, mono)
    if k not in _fc: _fc[k] = ImageFont.truetype((MONO if mono else INTER).format(weight), size)
    return _fc[k]


def ease(x):
    x = min(1.0, max(0.0, x)); return x * x * (3 - 2 * x)


def ramp(t, a, b):
    """0 before a, 1 after b, eased in between."""
    return ease((t - a) / max(1e-6, b - a))


def lerp(a, b, u): return a + (b - a) * u


def mixc(c1, c2, u): return tuple(int(round(lerp(x, y, u))) for x, y in zip(c1, c2))


def duration(path):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                                capture_output=True, text=True, check=True).stdout)


def speak(beats, voice, speed, work, phon=None):
    """Each beat's line to work/vo/<key>.mp3 (cached by text); returns {key: seconds}."""
    os.makedirs(f"{work}/vo", exist_ok=True)
    out = {}
    for b in beats:
        k, text = b["key"], b["say"]
        p, tag = f"{work}/vo/{k}.mp3", f"{work}/vo/{k}.txt"
        spoken = (phon or {}).get(k, text)
        if not (os.path.exists(p) and os.path.exists(tag) and open(tag).read() == f"{voice}|{speed}|{spoken}"):
            say(spoken, voice, p, speed=speed)
            open(tag, "w").write(f"{voice}|{speed}|{spoken}")
        out[k] = duration(p)
    return out


def timeline(beats, durs):
    """Beats end to end: each starts when the previous line ends plus its pause; returns beats with t0, t1, v (voice start)."""
    t, res = 0.0, []
    for i, b in enumerate(beats):
        v = (LEAD if i == 0 else t)
        t1 = v + durs[b["key"]] + b.get("pause", 0.35)
        res.append({**b, "t0": 0.0 if i == 0 else t, "v": v, "t1": t1, "dur": durs[b["key"]]})
        t = t1
    res[-1]["t1"] += b.get("tail", 0.0)
    return res


def chunks(text, n=4):
    w = text.split(); return [" ".join(w[i:i + n]) for i in range(0, len(w), n)]


def caption_at(tl, t):
    """The caption chunk showing at time t: each line's chunks timed by their share of the line's letters."""
    for b in tl:
        if b["v"] <= t < b["v"] + b["dur"] + 0.15 and not b.get("nocap"):
            cs = chunks(b.get("cap", b["say"]))
            tot = sum(len(c) + 2 for c in cs); acc = 0.0
            for c in cs:
                d = (len(c) + 2) / tot * b["dur"]
                if t < b["v"] + acc + d or c is cs[-1]: return c
                acc += d
    return None


def draw_caption(img, text, y=1560, size=64, hi=(255, 214, 10)):
    """Big two-colour caption with a dark outline (readable on any picture); the last word in the highlight colour."""
    if not text: return
    d = ImageDraw.Draw(img); f = font("ExtraBold", size)
    words = text.split()
    while d.textlength(text, font=f) > W - 140 and size > 40: size -= 4; f = font("ExtraBold", size)
    x = W / 2 - d.textlength(text, font=f) / 2
    for i, w in enumerate(words):
        col = hi if i == len(words) - 1 else (255, 255, 255)
        d.text((x, y), w, font=f, fill=col, anchor="lm", stroke_width=8, stroke_fill=(10, 10, 14))
        x += d.textlength(w + " ", font=f)


def srt(tl, path):
    def ts(x):
        h, r = divmod(x, 3600); m, s = divmod(r, 60)
        return f"{int(h):02}:{int(m):02}:{int(s):02},{int(round((s - int(s)) * 1000)):03}"
    with open(path, "w") as fh:
        for i, b in enumerate(tl, 1):
            fh.write(f"{i}\n{ts(b['v'])} --> {ts(b['v'] + b['dur'])}\n{b['say']}\n\n")


_JOB = {}


def _frame(i):
    t = i / FPS; tl = _JOB["tl"]
    b = next((x for x in tl if t < x["t1"]), tl[-1])
    img = _JOB["draw"](b["key"], min(1.0, (t - b["t0"]) / max(1e-6, b["t1"] - b["t0"])), t - b["t0"], t)
    if _JOB["captions"]: draw_caption(img, caption_at(tl, t))
    img.convert("RGB").save(f"{_JOB['D']}/f/{i:05d}.jpg", quality=92)


def contact_sheet(mp4, out_png, every=3.0, cols=5):
    """Frames every `every` seconds tiled into one picture (what Claude looks at before anything is shown to Jarne)."""
    total = duration(mp4); n = int(total // every) + 1; rows = math.ceil(n / cols)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", mp4, "-vf",
                    f"fps=1/{every},scale=270:-1,tile={cols}x{rows}:padding=6:color=white", "-frames:v", "1", out_png], check=True)
    return out_png


def build(name, beats, draw, voice, speed=1.0, music="963", phon=None, captions=True, procs=4):
    """Speaks, renders, mixes and checks one proof Short; returns its facts (paths, length, loudness)."""
    D = os.path.join(OUT, name); os.makedirs(D, exist_ok=True)
    durs = speak(beats, voice, speed, D, phon)
    tl = timeline(beats, durs); total = tl[-1]["t1"]
    shutil.rmtree(f"{D}/f", ignore_errors=True); os.makedirs(f"{D}/f")
    _JOB.update(tl=tl, draw=draw, D=D, captions=captions)
    with Pool(procs) as p: p.map(_frame, range(int(math.ceil(total * FPS))), chunksize=8)
    mp4 = os.path.join(OUT, f"{name}.mp4")
    m = wmix.render(D, [(f"{D}/vo/{b['key']}.mp3", b["v"]) for b in tl], [], MUSIC_CACHE.format(music), total, mp4)
    srt(tl, os.path.join(OUT, f"{name}.srt"))
    sheet = contact_sheet(mp4, os.path.join(OUT, f"{name}_sheet.png"))
    shutil.rmtree(f"{D}/f", ignore_errors=True)
    facts = {"file": mp4, "sheet": sheet, "seconds": round(total, 2), "lufs": m["file_lufs"], "true_peak": m["file_tp"],
             "voice": voice, "music": f"Mixkit {music}", "timeline": [{k: b[k] for k in ("key", "v", "dur", "say")} for b in tl]}
    json.dump(facts, open(os.path.join(OUT, f"{name}.json"), "w"), indent=1)
    print(json.dumps({k: facts[k] for k in ("file", "seconds", "lufs", "true_peak")}))
    return facts
