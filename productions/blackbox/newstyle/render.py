"""Hudson sample Short in the new style: AI stills animated locally (push/pan, 2.5D parallax from a heuristic depth,
water shimmer, mist, grain, vignette), three short AI video shots, 2-4 word captions, the What If mix rules."""
import json, os, subprocess, sys, math, random
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

D = os.environ.get("NEWSTYLE_DIR", "/tmp/claude-0/blackbox/newstyle_hudson")  # work dir: img/, vid/, tts/, frames/, lines.json, music.mp3
W, H, FPS = 1080, 1920, 30
FONT = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"
sys.path.insert(0, "/home/user/ai-workflow/productions/whatif")

def ff(*a): subprocess.run(["ffmpeg", "-y", "-v", "error", *a], check=True)
def dur(p): return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p], capture_output=True, text=True).stdout)

# --- shots: (name, kind, spec). kind "img" or "vid".
SPEC = {
    "s01_ny":        dict(z=(1.00, 1.08), c=((0.5, 0.55), (0.5, 0.52)), par=("grad", 14)),
    "s02_takeoff":   dict(z=(1.12, 1.16), c=((0.42, 0.52), (0.55, 0.48)), par=("grad", 12)),
    "s03_climb":     dict(z=(1.02, 1.12), c=((0.55, 0.45), (0.58, 0.42)), par=("blob", 16, (0.58, 0.32))),
    "s04_cabin":     dict(z=(1.00, 1.10), c=((0.5, 0.5), (0.5, 0.48)), par=("radial", 18, (0.52, 0.42))),
    "s05_cockpit":   dict(z=(1.00, 1.08), c=((0.5, 0.45), (0.5, 0.40)), par=("radial", 14, (0.5, 0.35))),
    "s06_captain":   dict(z=(1.05, 1.15), c=((0.62, 0.40), (0.64, 0.36)), par=("blob", 14, (0.7, 0.35))),
    "s07_geese_pov": dict(z=(1.30, 1.42), c=((0.5, 0.36), (0.5, 0.33)), par=None),
    "v1":            dict(clip="vid/v1.mp4", start=0.0, z=(1.0, 1.04)),
    "s09_engine":    dict(z=(1.05, 1.16), c=((0.45, 0.62), (0.40, 0.66)), par=("blob", 14, (0.25, 0.78))),
    "s10_rollback":  dict(z=(1.15, 1.18), c=((0.42, 0.47), (0.55, 0.45)), par=("grad", 12)),
    "s11_manhattan": dict(z=(1.00, 1.12), c=((0.5, 0.62), (0.5, 0.70)), par=("grad", 16)),
    "s12_glide":     dict(z=(1.15, 1.18), c=((0.40, 0.52), (0.58, 0.52)), par=("grad", 10), water=0.60),
    "s13_sidestick": dict(z=(1.05, 1.15), c=((0.55, 0.42), (0.55, 0.36)), par=("blob", 12, (0.55, 0.35))),
    "s14_atc":       dict(z=(1.00, 1.10), c=((0.45, 0.45), (0.40, 0.42)), par=("blob", 12, (0.75, 0.40))),
    "s15_brace":     dict(z=(1.00, 1.08), c=((0.5, 0.5), (0.5, 0.47)), par=("radial", 16, (0.5, 0.25))),
    "v2":            dict(clip="vid/v2.mp4", start=0.7, z=(1.0, 1.03)),
    "s17_floating_e": dict(z=(1.00, 1.08), c=((0.45, 0.55), (0.42, 0.56)), par=("grad", 10), water=0.38),
    "s18_cutaway":   dict(z=(1.05, 1.15), c=((0.55, 0.50), (0.60, 0.48)), par=("blob", 14, (0.55, 0.45)), water=0.72),
    "s19_door_e":    dict(z=(1.02, 1.12), c=((0.45, 0.58), (0.42, 0.60)), par=("grad", 10), water=0.62),
    "s20_wings_e":   dict(z=(1.15, 1.03), c=((0.5, 0.5), (0.5, 0.5)), par=("grad", 12), water=0.62),
    "v3":            dict(clip="vid/v3.mp4", start=0.3, z=(1.0, 1.05)),
    "s23_end_e":     dict(z=(1.00, 1.10), c=((0.5, 0.52), (0.5, 0.55)), par=("grad", 10), water=0.58),
}
# which shots go under each narration line, with relative lengths
PLAN = [
    ("l01", [("s01_ny", 1), ("s02_takeoff", 1)], 0.35),
    ("l02", [("s03_climb", 1), ("s04_cabin", 1), ("s05_cockpit", 1)], 0.35),
    ("l03", [("s06_captain", 1.1), ("s07_geese_pov", 1)], 0.2),
    ("l04", [("v1", 1)], 1.2),
    ("l05", [("s09_engine", 1), ("s10_rollback", 1)], 0.35),
    ("l06", [("s11_manhattan", 1), ("s12_glide", 1)], 0.35),
    ("l07", [("s13_sidestick", 1), ("s14_atc", 1)], 0.35),
    ("l08", [("s15_brace", 1)], 0.35),
    ("l09", [("v2", 1.5), ("s17_floating_e", 1)], 0.45),
    ("l10", [("s18_cutaway", 1)], 0.35),
    ("l11", [("s19_door_e", 1), ("s20_wings_e", 1)], 0.35),
    ("l12", [("v3", 1)], 0.4),
    ("l13", [("s23_end_e", 1)], 0.5),
]
END_CARD = 2.0
LEAD = 0.15

def trimmed_voice():
    os.makedirs(f"{D}/tts/trim", exist_ok=True)
    out = {}
    for k, _ in json.load(open(f"{D}/lines.json")):
        p = f"{D}/tts/trim/{k}.wav"
        ff("-i", f"{D}/tts/{k}.mp3", "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,"
           "afade=t=in:d=0.01,aresample=48000", p)
        out[k] = (p, dur(p))
    return out

def chunks(text, n=3):
    """2-4 words per caption, never across a sentence end (a one-word sentence such as "Birds." stays alone)."""
    import re
    out = []
    for sent in re.findall(r"[^.?:,]+[.?:,]?", text):
        words = sent.split()
        if not words: continue
        g = [words[i:i + n] for i in range(0, len(words), n)]
        if len(g) > 1 and len(g[-1]) == 1: tail = g.pop(); g[-1] += tail
        out += [" ".join(x) for x in g]
    return out

def timeline():
    voice = trimmed_voice(); texts = dict(json.load(open(f"{D}/lines.json")))
    t = LEAD; shots, caps, vo = [], [], []
    for key, sh, gap in PLAN:
        p, d = voice[key]; vo.append((p, t, key))
        span = d + gap
        tot = sum(w for _, w in sh); s = t
        for name, w in sh:
            ln = span * w / tot; shots.append((name, s, s + ln)); s += ln
        gs = chunks(texts[key]); cl = sum(len(g) + 4 for g in gs); s = t
        for g in gs:
            ln = d * (len(g) + 4) / cl; caps.append((s, s + ln + (0.08 if g != gs[-1] else 0.25), g)); s += ln
        t += span
    shots[-1] = (shots[-1][0], shots[-1][1], t)
    shots[0] = (shots[0][0], 0.0, shots[0][2])
    total = t + END_CARD
    return shots, caps, vo, t, total

# ---------- drawing
_cache = {}
def src(name):
    if name not in _cache:
        _cache.clear()
        im = Image.open(f"{D}/img/{name}.jpg").convert("RGB")
        im = im.resize((int(W * 1.2), int(H * 1.2)), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
        _cache[name] = np.asarray(im).astype(np.float32)
    return _cache[name]

YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)
NX, NY = XX / W, YY / H

def depth(par):
    kind = par[0]
    if kind == "grad": return np.clip((NY - 0.35) / 0.65, 0, 1) ** 1.3
    cx, cy = par[2]
    r = np.sqrt(((NX - cx) * 0.56) ** 2 + (NY - cy) ** 2)
    if kind == "blob": return np.clip(1 - r / 0.35, 0, 1) ** 1.5 * 0.9 + np.clip((NY - 0.5) / 0.5, 0, 1) * 0.3
    return np.clip(r / 0.6, 0, 1)  # radial: centre far, edges near

def bilinear(img, u, v):
    h, w = img.shape[:2]
    u = np.clip(u, 0, w - 1.001); v = np.clip(v, 0, h - 1.001)
    x0 = u.astype(np.int32); y0 = v.astype(np.int32); fx = (u - x0)[..., None]; fy = (v - y0)[..., None]
    a = img[y0, x0]; b = img[y0, x0 + 1]; c = img[y0 + 1, x0]; d = img[y0 + 1, x0 + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy

def ease(x): return x * x * (3 - 2 * x)

def still_frame(name, k, t_abs):
    sp = SPEC[name]; im = src(name); sh, sw = im.shape[:2]
    e = ease(k)
    z = sp["z"][0] + (sp["z"][1] - sp["z"][0]) * e
    cx = sp["c"][0][0] + (sp["c"][1][0] - sp["c"][0][0]) * e; cy = sp["c"][0][1] + (sp["c"][1][1] - sp["c"][0][1]) * e
    vw, vh = sw / z / 1.0, sh / z / 1.0
    vw, vh = vw / 1.2 * 1.2, vh  # window in source pixels (source is 1.2x output, so z=1 shows 1/1.2 crop... see below)
    # z=1 should show the whole picture: window = full source
    sc = (sw / z) / W
    cxp = min(max(cx * sw, sc * W / 2), sw - sc * W / 2); cyp = min(max(cy * sh, sc * H / 2), sh - sc * H / 2)
    u = cxp + (XX - W / 2) * sc; v = cyp + (YY - H / 2) * sc
    if sp.get("par"):
        dmap = DEPTHS.setdefault(name, depth(sp["par"]))
        amp = sp["par"][1] * 1.2 * (e - 0.5)
        u = u - dmap * amp * sc * 1.0
        v = v - dmap * amp * 0.25 * sc
    if sp.get("water"):
        m = np.clip((NY - sp["water"]) / 0.05, 0, 1)
        u = u + m * 1.6 * np.sin(YY / 9.0 + t_abs * 2.2) * (0.5 + NY)
        v = v + m * 0.8 * np.sin(XX / 37.0 - t_abs * 1.3)
    return bilinear(im, u, v)

DEPTHS = {}
_vid = {}
def vid_frame(name, k_time):
    sp = SPEC[name]
    d = f"{D}/vid/{name}_f"
    if not os.path.isdir(d):
        os.makedirs(d, exist_ok=True)
        ff("-i", f"{D}/{sp['clip']}", "-vf", f"fps={FPS},scale={W}:{H}:flags=lanczos,unsharp=5:5:0.6", "-q:v", "2", f"{d}/%04d.jpg")
    n = len(os.listdir(d))
    i = min(n, max(1, int((sp["start"] + k_time) * FPS) + 1))
    im = np.asarray(Image.open(f"{d}/{i:04d}.jpg").convert("RGB")).astype(np.float32)
    return im

def zoom_center(arr, z):
    if abs(z - 1) < 1e-3: return arr
    sc = 1 / z
    u = W / 2 + (XX - W / 2) * sc; v = H / 2 + (YY - H / 2) * sc
    return bilinear(arr, u, v)

VIG = None
def vignette():
    global VIG
    if VIG is None:
        r = np.sqrt(((NX - 0.5) / 0.75) ** 2 + ((NY - 0.5) / 0.85) ** 2)
        VIG = (1 - 0.38 * np.clip(r, 0, 1) ** 2.2)[..., None].astype(np.float32)
    return VIG

MIST = {}
def mist(seed):
    if seed not in MIST:
        rng = np.random.default_rng(seed)
        small = Image.fromarray((rng.random((24, 14)) * 255).astype(np.uint8)).resize((W * 2, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(40))
        MIST[seed] = np.asarray(small).astype(np.float32) / 255.0
    return MIST[seed]

def font(w, s): return ImageFont.truetype(FONT.format(w), s)

def caption_layer(text):
    f = font("SemiBold", 50)
    img = Image.new("RGBA", (W, 200), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    sh = Image.new("RGBA", (W, 200), (0, 0, 0, 0)); ds = ImageDraw.Draw(sh)
    ds.text((W / 2 + 2, 102), text, font=f, fill=(0, 0, 0, 210), anchor="mm")
    sh = sh.filter(ImageFilter.GaussianBlur(7))
    d.text((W / 2, 100), text, font=f, fill=(255, 255, 255, 255), anchor="mm")
    return Image.alpha_composite(sh, img)

def tag_layer():
    f = ImageFont.truetype(MONO, 32)
    img = Image.new("RGBA", (W, 140), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    text = "AI RECONSTRUCTION"
    bb = d.textbbox((0, 0), text, font=f)
    d.rounded_rectangle((48, 70, 48 + bb[2] + 36, 70 + bb[3] + 22), radius=10, fill=(0, 0, 0, 120))
    d.text((66, 81), text, font=f, fill=(255, 255, 255, 230))
    return img

def end_card(base, k):
    im = Image.fromarray(np.clip(base * (1 - 0.6 * min(1, k * 3)), 0, 255).astype(np.uint8)).convert("RGBA")
    a = int(255 * min(1, k * 4))
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    d.text((W / 2, 880), "Full story on our channel", font=font("ExtraBold", 66), fill=(244, 240, 232, a), anchor="mm")
    d.text((W / 2, 980), "THE BLACK BOX FILES", font=ImageFont.truetype(MONO, 36), fill=(255, 178, 36, a), anchor="mm")
    return Image.alpha_composite(im, ov).convert("RGB")

G = {}
def frame(i):
    shots, caps, speech_end, total = G["shots"], G["caps"], G["speech_end"], G["total"]
    t = i / FPS
    out = f"{D}/frames/{i:05d}.jpg"
    if os.path.exists(out): return
    cur = next((s for s in shots if s[1] <= t < s[2]), shots[-1])
    name, a, b = cur
    tt = min(t, speech_end)
    def render(nm, a_, b_):
        if nm.startswith("v"):
            sp = SPEC[nm]; k = (tt - a_) / max(1e-3, b_ - a_)
            return zoom_center(vid_frame(nm, tt - a_), sp["z"][0] + (sp["z"][1] - sp["z"][0]) * k)
        return still_frame(nm, min(1, max(0, (tt - a_) / (b_ - a_))), t)
    arr = render(name, a, b)
    # a short dissolve (4 frames) from the previous shot
    idx = shots.index(cur)
    if idx > 0 and t - a < 4 / FPS:
        p = shots[idx - 1]; w_ = (t - a) / (4 / FPS)
        arr = arr * w_ + render(p[0], p[1], p[2]) * (1 - w_)
    # mist on exterior shots, grain, vignette, slight cool grade
    if not name.startswith("v") and name not in ("s04_cabin", "s05_cockpit", "s06_captain", "s13_sidestick", "s14_atc", "s15_brace"):
        m = mist(hash(name) % 1000); off = int((t * 18) % W)
        arr = arr * (1 - 0.07) + 0.07 * 235 * m[:, off:off + W, None]
    arr = arr * vignette()
    rng = np.random.default_rng(i)
    g = rng.normal(0, 6.5, (H // 2, W // 2)).astype(np.float32)
    g = np.repeat(np.repeat(g, 2, 0), 2, 1)[..., None]
    arr = arr + g
    arr = arr * np.array([0.97, 1.0, 1.04], dtype=np.float32)
    arr = np.clip(arr, 0, 255)
    if t >= speech_end:
        im = end_card(arr, (t - speech_end) / END_CARD)
    else:
        im = Image.fromarray(arr.astype(np.uint8)).convert("RGBA")
        for (s, e, txt) in caps:
            if s <= t < e:
                im.alpha_composite(G["caplayers"][txt], (0, 1080)); break
        if t < 2.0:
            tag = G["tag"]
            if t > 1.6:
                tag = tag.copy(); tag.putalpha(tag.getchannel("A").point(lambda x: int(x * (2.0 - t) / 0.4)))
            im.alpha_composite(tag, (0, 0))
        im = im.convert("RGB")
    im.save(out, quality=92)

def init(g):
    G.update(g)
    G["caplayers"] = {txt: caption_layer(txt) for _, _, txt in g["caps"]}
    G["tag"] = tag_layer()

if __name__ == "__main__":
    shots, caps, vo, speech_end, total = timeline()
    print(f"total {total:.2f} s, speech end {speech_end:.2f}, shots {len(shots)}")
    json.dump({"shots": shots, "caps": caps, "vo": [(p, t) for p, t, _ in vo], "speech_end": speech_end, "total": total}, open(f"{D}/timeline.json", "w"), indent=1)
    for nm in SPEC:
        if nm.startswith("v"): vid_frame(nm, 0)
    os.makedirs(f"{D}/frames", exist_ok=True)
    if "--fresh" in sys.argv: [os.remove(f"{D}/frames/{f}") for f in os.listdir(f"{D}/frames")]
    n = int(total * FPS)
    only = [int(x) for x in sys.argv[sys.argv.index("--only") + 1].split(",")] if "--only" in sys.argv else None
    g = {"shots": shots, "caps": caps, "speech_end": speech_end, "total": total}
    with Pool(4, initializer=init, initargs=(g,)) as pool:
        list(pool.imap(frame, only if only else range(n), chunksize=30))
    if only: sys.exit()
    # sound: What If mix rules (voice -16, music low and ducked, only whoosh/thud, master -14 LUFS / -1.5 dBTP)
    import mix as M
    st = {s[0]: s[1] for s in shots}
    fx = [("wind", st["s02_takeoff"], 0.5, 3.0), ("hit", st["v1"] + 0.05, 0.9, 1.5), ("wind", st["s11_manhattan"], 0.6, 4.5),
          ("hit", st["v2"] + 2.4, 0.8, 1.5), ("wind", st["s17_floating_e"], 0.35, 3.0), ("hit", speech_end, 0.6, 1.5)]
    res = M.mix([(p, t) for p, t, _ in vo], fx, f"{D}/music.mp3", total, f"{D}/audio.wav", f"{D}/mixwork")
    print("mix", res)
    out = sys.argv[1] if len(sys.argv) > 1 and sys.argv[1].endswith(".mp4") else f"{D}/hudson_new_style_short.mp4"
    ff("-framerate", str(FPS), "-i", f"{D}/frames/%05d.jpg", "-i", f"{D}/audio.wav", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20",
       "-preset", "medium", "-profile:v", "high", *M.AAC, "-t", f"{total:.3f}", "-movflags", "+faststart", out)
    print("file", out, M.loudness(out))
    # captions file
    def ts(x): return f"{int(x // 3600):02d}:{int(x % 3600 // 60):02d}:{int(x % 60):02d},{int(round((x % 1) * 1000)) % 1000:03d}"
    texts = dict(json.load(open(f"{D}/lines.json")))
    with open(out.replace(".mp4", ".srt"), "w") as f:
        for j, (p, t, k) in enumerate(vo, 1): f.write(f"{j}\n{ts(t)} --> {ts(t + dur(p) + 0.1)}\n{texts[k]}\n\n")
