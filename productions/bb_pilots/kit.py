"""Shared kit for the Black Box theme pilots (23 Dec 2026): painted stills (Grok Imagine, gen.py) animated locally into a
vertical Short: slow push-ins and pans, crossfades, light effects per shot (rotating rays, rain, shimmer, vapour, shake),
big number tags, word-by-word captions, the Kokoro narrator and the What If sound mix (-14 LUFS, TP <= -1.5 dBTP).

An episode script calls render(spec): spec = {name, voice, speed, music, lines: [{text, shots: [(img, fx)], tag}], ...}.
A line's shots split its time evenly; the hook line starts at 0.05 s, so frame 0 already moves with the hook on screen.
No AI video, no AI-rendered text: every letter on screen is ours."""
import json, math, os, random, re, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "whatif"))
import mix as M  # noqa: E402  (the What If mix: voice on top, ducked music, only wind/hit effects)

W, H, FPS = 1080, 1920, 30
TTS_PY = "/tmp/claude-0/tts/bin/python"
GAP = 0.22         # pause between narration lines
XF = 0.35          # crossfade between shots
INTER = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
FRAUNCES = os.path.join(HERE, "fonts", "Fraunces-600.ttf")
GOLD, WHITE, INK = (255, 205, 110), (255, 255, 255), (12, 12, 14)
_f = {}


def font(path, size):
    k = (path, size)
    if k not in _f: _f[k] = ImageFont.truetype(path, size)
    return _f[k]


def ease(t): return 0.5 - 0.5 * math.cos(math.pi * max(0.0, min(1.0, t)))


# ---------- voice ----------
def voice_lines(spec, work):
    """One mp3 per line through Kokoro; returns [(path, duration)]."""
    os.makedirs(f"{work}/vo", exist_ok=True)
    todo = []
    for i, ln in enumerate(spec["lines"]):
        p = f"{work}/vo/{i:02d}.mp3"; meta = p + ".txt"
        if not (os.path.exists(p) and open(meta).read() == f"{spec['voice']}|{spec['speed']}|{ln['text']}"): todo.append((i, ln["text"], p))
    if todo:
        code = ("import sys,json; sys.path.insert(0,'/tmp/claude-0/tts'); from say import say\n"
                f"for i,t,p in json.loads(sys.argv[1]): say(t, {spec['voice']!r}, p, speed={spec['speed']})")
        subprocess.run([TTS_PY, "-c", code, json.dumps(todo)], check=True)
        for i, t, p in todo: open(p + ".txt", "w").write(f"{spec['voice']}|{spec['speed']}|{t}")
    out = []
    for i in range(len(spec["lines"])):
        p = f"{work}/vo/{i:02d}.mp3"
        # trim Kokoro's leading/trailing silence so lines follow each other tightly
        q = f"{work}/vo/{i:02d}_t.wav"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", p, "-af",
                        "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,apad=pad_dur=0.04",
                        q], check=True)
        d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", q], capture_output=True, text=True).stdout)
        out.append((q, d))
    return out


# ---------- timeline ----------
def timeline(spec, vo):
    t = 0.05; lines = []; shots = []; words = []
    for ln, (p, d) in zip(spec["lines"], vo):
        start, end = t, t + d
        lines.append({"start": start, "end": end, "text": ln["text"], "file": p, "tag": ln.get("tag")})
        n = len(ln["shots"])
        for k, (img, fx) in enumerate(ln["shots"]):
            shots.append({"img": img, "fx": fx, "start": start + d * k / n if k else start, "line": len(lines) - 1})
        # word timing by syllable-ish weight (letters + pause after punctuation)
        toks = ln["text"].split()
        wts = [len(re.sub(r"[^\w]", "", w)) + 2 + (3 if re.search(r"[.,?!…]$", w) else 0) for w in toks]
        tot = sum(wts); acc = start
        for w, x in zip(toks, wts):
            dd = d * x / tot; words.append({"w": w, "s": acc, "e": acc + dd, "line": len(lines) - 1}); acc += dd
        t = end + GAP
    total = t + spec.get("tail", 1.2)
    for i, s in enumerate(shots):
        s["end"] = shots[i + 1]["start"] if i + 1 < len(shots) else total
    shots[0]["start"] = 0.0
    return lines, shots, words, total


# ---------- images and effects ----------
_img = {}


def base(name, scale=1.18):
    if name not in _img:
        p = next(os.path.join(HERE, "work", "img", f) for f in os.listdir(os.path.join(HERE, "work", "img")) if f.startswith(name + "."))
        im = Image.open(p).convert("RGB")
        r = max(W * scale / im.width, H * scale / im.height)
        _img[name] = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
    return _img[name]


def camera(shot, u, idx):
    """Ken Burns crop: alternating push-in / pull-out with a slow drift; returns a W x H frame."""
    im = base(shot["img"]); iw, ih = im.size
    move = shot["fx"].get("move", ["in", "out", "up", "down", "left", "right"][idx % 6]) if isinstance(shot["fx"], dict) else "in"
    e = ease(u) * 0.85 + u * 0.15
    z0, z1 = {"in": (1.0, 1.13), "out": (1.13, 1.0)}.get(move, (1.12, 1.12))
    z = z0 + (z1 - z0) * e
    # crop size in base-image pixels: the base covers the frame 1.18x, so z=1 shows the whole covering area
    cw, ch = min(W * 1.18 / z, iw), min(H * 1.18 / z, ih)
    cx, cy = iw / 2, ih / 2
    span_x, span_y = (iw - cw) / 2, (ih - ch) / 2
    if move == "up": cy += span_y * (0.8 - 1.6 * e)
    elif move == "down": cy += span_y * (-0.8 + 1.6 * e)
    elif move == "left": cx += span_x * (0.8 - 1.6 * e)
    elif move == "right": cx += span_x * (-0.8 + 1.6 * e)
    fx = shot["fx"] if isinstance(shot["fx"], dict) else {}
    if fx.get("focus"): cx += (fx["focus"][0] - 0.5) * iw * 0.3 * e; cy += (fx["focus"][1] - 0.5) * ih * 0.3 * e
    if fx.get("shake"):
        cx += math.sin(u * 97) * 9 * fx["shake"]; cy += math.cos(u * 83) * 7 * fx["shake"]
    cx = min(max(cx, cw / 2), iw - cw / 2); cy = min(max(cy, ch / 2), ih - ch / 2)
    return im.transform((W, H), Image.EXTENT, (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2), Image.BICUBIC)


_rng = random.Random(7)
_rain = [(_rng.random(), _rng.random(), 0.6 + _rng.random()) for _ in range(260)]
_mist = None


def effects(fr, fx, t, u):
    if not isinstance(fx, dict): return fr
    if fx.get("rays"):  # rotating lighthouse rays from a point (additive glow)
        cx, cy = fx["rays"]; ov = Image.new("L", (W // 4, H // 4), 0); d = ImageDraw.Draw(ov)
        for k in range(3):
            a = t * 1.3 + k * 2.094
            for s in (0.05, 0.11):
                pts = [(cx * W / 4, cy * H / 4)]
                for sg in (-s, s): pts.append((cx * W / 4 + math.cos(a + sg) * 900, cy * H / 4 + math.sin(a + sg) * 900 * 0.35))
                d.polygon(pts, fill=38 if s > 0.06 else 50)
        ov = ov.filter(ImageFilter.GaussianBlur(10)).resize((W, H), Image.BILINEAR)
        glow = Image.new("RGB", (W, H), (255, 214, 150))
        fr = Image.composite(Image.blend(fr, glow, 0.55), fr, ov)
    if fx.get("rain"):
        d = ImageDraw.Draw(fr, "RGBA")
        for x, y, sp in _rain:
            yy = (y + t * 1.6 * sp) % 1.0 * H; xx = (x * W - t * 260 * sp) % W
            d.line([(xx, yy), (xx - 10 * sp, yy + 46 * sp)], fill=(210, 225, 235, 70), width=2)
    if fx.get("vapour"):
        global _mist
        if _mist is None:
            n = np.random.default_rng(3).random((H // 16, W // 16)).astype(np.float32)
            _mist = Image.fromarray((n * 255).astype(np.uint8)).resize((W, H * 2), Image.BICUBIC).filter(ImageFilter.GaussianBlur(40))
        off = int(t * 60) % H
        m = _mist.crop((0, H - off, W, 2 * H - off)).point(lambda v: max(0, v - 110) * 1.4)
        fr = Image.composite(Image.new("RGB", (W, H), (150, 200, 140)), fr, m)
    if fx.get("shimmer"):  # moving specular band (liquid metal)
        a = np.asarray(fr).astype(np.float32)
        yy = np.linspace(0, 1, H)[:, None]; xx = np.linspace(0, 1, W)[None, :]
        band = np.exp(-((xx * 0.7 + yy * 0.5 - (u * 1.4 - 0.2)) ** 2) / 0.004) * 0.35
        lum = a.mean(axis=2, keepdims=True) / 255
        a = a + band[..., None] * 255 * lum
        fr = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    if fx.get("flash"):  # quick white flash at the start of the shot (net, mob)
        k = max(0.0, 1 - u * 6)
        if k > 0: fr = Image.blend(fr, Image.new("RGB", (W, H), (255, 250, 240)), 0.45 * k)
    return fr


# ---------- grade (vignette + grain) ----------
_vig = None


def grade(fr, t):
    global _vig
    if _vig is None:
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        r = np.sqrt(((xx - W / 2) / (W * 0.62)) ** 2 + ((yy - H * 0.48) / (H * 0.62)) ** 2)
        _vig = np.clip(1 - 0.55 * np.clip(r - 0.55, 0, 1) ** 1.4, 0.35, 1)[..., None]
    a = np.asarray(fr).astype(np.float32) * _vig
    g = np.random.default_rng(int(t * FPS)).normal(0, 4.0, (H // 2, W // 2)).astype(np.float32)
    a += np.repeat(np.repeat(g, 2, 0), 2, 1)[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


# ---------- text ----------
def stroke_text(d, xy, s, f, fill, sw=8, anchor="mm"):
    d.text(xy, s, font=f, fill=fill, anchor=anchor, stroke_width=sw, stroke_fill=INK)


def captions(fr, words, t, lines):
    """Word-by-word captions: a window of up to 3 words of the current line, the spoken word gold, big Inter Black."""
    cur = [w for w in words if w["s"] - 0.02 <= t < w["e"] + 0.25]
    if not cur: return fr
    wi = words.index(cur[-1] if cur[-1]["s"] <= t else cur[0])
    li = words[wi]["line"]; same = [k for k, w in enumerate(words) if w["line"] == li]
    pos = same.index(wi); chunk = pos // 3; grp = same[chunk * 3: chunk * 3 + 3]
    if t > lines[li]["end"] + 0.18: return fr
    d = ImageDraw.Draw(fr); f = font(INTER.format("Black"), 92)
    toks = [words[k]["w"].upper() for k in grp]
    widths = [d.textlength(x + " ", font=f) for x in toks]
    while sum(widths) > W - 120:
        f = font(INTER.format("Black"), f.size - 6); widths = [d.textlength(x + " ", font=f) for x in toks]
    x = W / 2 - sum(widths) / 2 + d.textlength(" ", font=f) / 2; y = 1430
    for k, tok, wd in zip(grp, toks, widths):
        on = words[k]["s"] <= t
        pop = 1.0
        stroke_text(d, (x, y), tok, f, GOLD if (on and (k == wi)) else WHITE, sw=9, anchor="lm")
        x += wd
    return fr


def tag(fr, text, age, life):
    """Big number tag in the upper third: pops in (scale), holds, fades."""
    if age < 0 or age > life: return fr
    k = ease(min(1, age / 0.25)); fade = min(1, (life - age) / 0.3)
    f = font(FRAUNCES, int(126 * (0.7 + 0.3 * k)))
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    tw = d.textlength(text, font=f)
    while tw > W - 110: f = font(FRAUNCES, f.size - 6); tw = d.textlength(text, font=f)
    y = 430
    d.rounded_rectangle([W / 2 - tw / 2 - 40, y - f.size * 0.72, W / 2 + tw / 2 + 40, y + f.size * 0.62], radius=26, fill=(14, 16, 20, 190))
    d.text((W / 2, y), text, font=f, fill=GOLD, anchor="mm")
    a = ov.split()[3].point(lambda v: int(v * fade)); ov.putalpha(a)
    fr = fr.convert("RGBA"); fr.alpha_composite(ov); return fr.convert("RGB")


def title_card(fr, spec, t):
    """Series label top-left for the first 3 s (small; never an intro card before the hook)."""
    if t > 3.2: return fr
    a = min(1, t / 0.3) * min(1, (3.2 - t) / 0.4)
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    f = font(INTER.format("ExtraBold"), 40); s = spec["series"].upper()
    tw = d.textlength(s, font=f)
    d.rounded_rectangle([60, 120, 60 + tw + 48, 190], radius=35, fill=(14, 16, 20, int(170 * a)))
    d.text((84, 155), s, font=f, fill=(255, 205, 110, int(255 * a)), anchor="lm")
    fr = fr.convert("RGBA"); fr.alpha_composite(ov); return fr.convert("RGB")


# ---------- render ----------
def render(spec):
    name = spec["name"]; work = os.path.join(HERE, "work", name); os.makedirs(f"{work}/f", exist_ok=True)
    out = os.path.join(HERE, "out", f"{name}_proof.mp4"); os.makedirs(os.path.dirname(out), exist_ok=True)
    vo = voice_lines(spec, work)
    lines, shots, words, total = timeline(spec, vo)
    print(f"{name}: {total:.1f} s, {len(shots)} shots", flush=True)
    subprocess.run(f"rm -f {work}/f/*.jpg", shell=True)
    nf = int(round(total * FPS))
    for i in range(nf):
        t = i / FPS
        si = max(k for k, s in enumerate(shots) if s["start"] <= t + 1e-6)
        s = shots[si]; u = (t - s["start"]) / max(0.1, s["end"] - s["start"] + XF)
        fr = effects(camera(s, u, si), s["fx"], t, u)
        if si > 0 and t - s["start"] < XF:  # crossfade from the previous shot
            p = shots[si - 1]; up = (t - p["start"]) / max(0.1, p["end"] - p["start"] + XF)
            fr = Image.blend(effects(camera(p, up, si - 1), p["fx"], t, up), fr, ease((t - s["start"]) / XF))
        fr = grade(fr, t)
        for ln in lines:
            if ln["tag"]: fr = tag(fr, ln["tag"], t - ln["start"] - 0.15, ln["end"] - ln["start"] + 0.6)
        fr = title_card(fr, spec, t)
        fr = captions(fr, words, t, lines)
        fr.save(f"{work}/f/{i:05d}.jpg", quality=90)
        if i % 300 == 0: print(f"  frame {i}/{nf}", flush=True)
    voice = [(ln["file"], ln["start"]) for ln in lines]
    fx = [("wind", max(0, s["start"] - 0.25), 0.8, 1.2) for s in shots[1:]]
    fx += [("hit", ln["start"] + 0.1, 1.0, 0.8) for ln in lines if ln["tag"]]
    m = M.render(work, voice, fx, spec["music"], total, out)
    # captions file (exact spoken text per line) and the timeline, for the upload kit
    with open(os.path.join(work, f"{name}.srt"), "w") as f:
        for k, ln in enumerate(lines, 1):
            ts = lambda x: f"{int(x // 3600):02d}:{int(x % 3600 // 60):02d}:{int(x % 60):02d},{int(x * 1000 % 1000):03d}"
            f.write(f"{k}\n{ts(ln['start'])} --> {ts(ln['end'])}\n{ln['text']}\n\n")
    json.dump({"total": total, "mix": m, "lines": [{k: v for k, v in ln.items() if k != "file"} for ln in lines]},
              open(os.path.join(work, "timeline.json"), "w"), indent=1)
    sheet(out, os.path.join(HERE, "out", f"{name}_sheet.jpg"), total)
    return out, total, m


def sheet(mp4, jpg, total):
    n = 15; step = total / n
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", mp4, "-vf", f"fps=1/{step:.3f},scale=216:384,tile=5x3", "-frames:v", "1", jpg], check=True)
