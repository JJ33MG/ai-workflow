"""What If 6 (9 Dec): "What if a raindrop were as big as a car?" A real 2 mm drop falls at 23 km/h and the biggest real
ones (~6 mm, shaped like a burger bun) at 33 km/h (Gunn & Kinzer 1949, checked with the Atlas 1973 fit). Then pretend the
drop holds together as a round ball of water falling from a cloud 2 km up: 20 cm (the record hailstone, NOAA) 247 km/h,
1 m 500 km/h, 4 m (a car) 33.5 t at 646 km/h, the energy of 129 kg of TNT. Speeds two ways in physics_rain.py (closed
form for quadratic drag and RK4 with ISA air agree within 1%). It cannot hold: past the 6 mm limit by ~440,000x (Bond
number; Weber number ~260,000x), so it bursts into the water of 8 billion ordinary 2 mm drops ((4000/2)^3 exactly).
The drops side by side on the ground with something familiar to scale (a ruler, a football, a person, a car); the camera
grows each step and the earlier drops stay on the left, small."""
import math, os, random, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from physics_rain import gk, mass, hit_rk4, hit_closed, bond, weber
D = "/tmp/claude-0/whatif6"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
def font(w, s): return ImageFont.truetype(F.format(w), s)
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
LIGHT, WATER, WATER2 = (235, 240, 250), (70, 140, 230), (150, 195, 250)
VOICE = ("am_michael", 1.15)
GY = 1330  # the ground

SIZES = [0.002, 0.006, 0.203, 1.0, 4.0]
SPEED = [gk(2.0), gk(5.8)] + [hit_rk4(x)[0] for x in SIZES[2:]]
assert all(abs(hit_rk4(x)[0] / hit_closed(x) - 1) < 0.02 for x in SIZES[2:])  # the two methods agree
E4 = 0.5 * mass(4.0) * SPEED[4] ** 2
N_DROPS = mass(4.0) / mass(0.002)
LIMIT = bond(4.0) / bond(0.006)
def kmh(v): return f"{v * 3.6:,.0f} km/h"

# big label, sub line, narration, (value, label) x2, comparison, camera span (m across the screen)
STAGES = [
    (kmh(SPEED[0]), "a normal raindrop: 2 mm", "A normal raindrop is two millimetres wide. It falls at twenty-three kilometres an hour, as fast as a bike.",
     ((f"{SPEED[0]:.1f} m/s", "fall speed"), ("2 mm", "wide")), "as fast as a bike", 0.012),
    (kmh(SPEED[1]), "the biggest real ones: 6 mm", "The biggest real ones are six millimetres, shaped like a burger bun. Thirty-three kilometres an hour. Any bigger, and they break apart.",
     ((f"{SPEED[1]:.1f} m/s", "fall speed"), ("6 mm", "the limit")), "a burger bun, not a tear", 0.03),
    (kmh(SPEED[2]), "pretend: 20 cm", "Now pretend it holds together. Twenty centimetres, the size of the record hailstone. Over four kilos of water, hitting at two hundred and fifty kilometres an hour.",
     ((f"{mass(SIZES[2]):.1f} kg", "of water"), (kmh(SPEED[2]), "when it hits")), "= the record hailstone (20 cm)", 0.8),
    (kmh(SPEED[3]), "1 m: half a tonne", "One metre: half a tonne. Five hundred kilometres an hour. Five times wider, but only twice as fast.",
     ((f"{mass(1.0):,.0f} kg", "of water"), (kmh(SPEED[3]), "when it hits")), "5× wider, only 2× faster", 4.0),
    (kmh(SPEED[4]), "4 m: as big as a car", "Four metres, as big as a car: thirty-three tonnes of water. From a cloud two kilometres up, it hits at six hundred and fifty kilometres an hour. The energy of a hundred and thirty kilos of TNT.",
     ((f"{mass(4.0) / 1e3:.1f} t", "of water"), (f"{E4 / 4.184e6:.0f} kg", "of TNT, in energy")), "a loaded lorry at 650 km/h", 11.0),
    ("8 billion", "it bursts", "But it can't hold together: it is hundreds of thousands of times past the six-millimetre limit. It bursts into eight billion ordinary raindrops. One for every person on Earth.",
     (("8,000,000,000", "2 mm raindrops"), ("1", "per person on Earth")), "surface tension can't hold it", 11.0),
]
HOOK = "What if a raindrop were as big as a car?"
OUTRO = "Assumptions: a round ball of water, calm air, a cloud two kilometres up. Which what if next?"
ASSUME = "round ball of water · calm air · falls from a cloud 2 km up · sea-level air"
LAB = ["2 mm", "6 mm", "20 cm", "1 m", "4 m"]

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp_log(a, b, u): return math.exp(math.log(a) * (1 - u) + math.log(b) * u)

def background(d):
    for y in range(0, H, 4):
        b = y / H; d.rectangle([0, y, W, y + 4], fill=tuple(int(SKY1[c] * (1 - b) + SKY2[c] * b) for c in range(3)))
    d.rectangle([0, GY, W, H], fill=GROUND)

def drop(d, x, bottom, Dm, s, bun=False):
    r = max(2.5, Dm * s / 2)
    if bun:  # flattened on the bottom, like a burger bun
        d.ellipse([x - r * 1.1, bottom - r * 1.6, x + r * 1.1, bottom], fill=WATER)
        d.rectangle([x - r * 1.05, bottom - r * 0.35, x + r * 1.05, bottom], fill=WATER)
        d.ellipse([x - r * 0.6, bottom - r * 1.4, x - r * 0.1, bottom - r * 1.05], fill=WATER2)
        return r
    d.ellipse([x - r, bottom - 2 * r, x + r, bottom], fill=WATER)
    if r > 8: d.ellipse([x - r * 0.55, bottom - r * 1.65, x - r * 0.15, bottom - r * 1.3], fill=WATER2)
    return r

def person(d, x, y, h):
    w = max(3, int(h * 0.04)); hd = h * 0.12
    d.line([(x - h * 0.12, y), (x, y - h * 0.45), (x + h * 0.12, y)], fill=INK, width=w)
    d.line([(x, y - h * 0.45), (x, y - h * 0.78)], fill=INK, width=w)
    d.line([(x - h * 0.16, y - h * 0.58), (x, y - h * 0.72), (x + h * 0.16, y - h * 0.58)], fill=INK, width=w)
    d.ellipse([x - hd, y - h * 0.78 - 2 * hd, x + hd, y - h * 0.78], fill=INK)

def car(d, x, s):
    L = 4.2 * s; y = GY; wr = 0.32 * s
    d.rounded_rectangle([x, y - 1.05 * s, x + L, y - 0.3 * s], radius=0.25 * s, fill=(70, 80, 115))
    d.polygon([(x + 0.95 * s, y - 1.05 * s), (x + 1.45 * s, y - 1.48 * s), (x + 3.0 * s, y - 1.48 * s), (x + 3.45 * s, y - 1.05 * s)], fill=(70, 80, 115))
    d.polygon([(x + 1.15 * s, y - 1.08 * s), (x + 1.55 * s, y - 1.4 * s), (x + 2.2 * s, y - 1.4 * s), (x + 2.2 * s, y - 1.08 * s)], fill=(190, 215, 240))
    d.polygon([(x + 2.3 * s, y - 1.08 * s), (x + 2.3 * s, y - 1.4 * s), (x + 2.95 * s, y - 1.4 * s), (x + 3.25 * s, y - 1.08 * s)], fill=(190, 215, 240))
    for wx in (x + 0.85 * s, x + 3.35 * s): d.ellipse([wx - wr, y - 2 * wr, wx + wr, y], fill=INK)

def football(d, x, s):
    r = 0.11 * s; cx, cy = x + r, GY - r
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(250, 250, 250), outline=INK, width=3)
    d.regular_polygon((cx, cy, r * 0.35), 5, fill=INK)

def ruler(d, s):
    for L, lab in ((0.001, "1 mm"), (0.005, "5 mm"), (0.01, "1 cm"), (0.1, "10 cm"), (1.0, "1 m"), (10.0, "10 m")):
        if 150 < L * s < 700: break
    x0 = 90; y = GY + 70
    d.line([(x0, y), (x0 + L * s, y)], fill=INK, width=4)
    for x in (x0, x0 + L * s): d.line([(x, y - 14), (x, y + 14)], fill=INK, width=4)
    d.text((x0 + L * s + 18, y), lab, font=font("Bold", 34), fill=INK, anchor="lm")

_rnd = random.Random(11); PARTS = []
while len(PARTS) < 260:
    p, q = _rnd.uniform(-1, 1), _rnd.uniform(-1, 1)
    if p * p + q * q <= 1: PARTS.append((p, q, _rnd.uniform(0.5, 1.6), _rnd.uniform(0.6, 1.2)))

def scene(d, k, span, el, burst=0.0):
    s = W / span; xc = 360; bottom = GY - 70
    # the reference to scale, right of the drop
    r = SIZES[k] * s / 2; xr = xc + r + 50
    if k >= 4: car(d, xr, s); d.text((xr + 2.1 * s, GY + 40), "a car, 4.2 m", font=font("Bold", 34), fill=INK, anchor="mm")
    elif k == 3: person(d, xr + 80, GY, 1.75 * s); d.text((xr + 80, GY + 40), "you, 1.75 m", font=font("Bold", 34), fill=INK, anchor="mm")
    elif k == 2: football(d, xr, s); d.text((xr + 0.11 * s, GY + 40), "a football, 22 cm", font=font("Bold", 34), fill=INK, anchor="mm")
    else: ruler(d, s)
    if k == 3 and span > 2: football(d, xr + 220, s)
    # the earlier drops, small, to the left
    x = xc - r - 40
    for j in range(k - 1, -1, -1):
        rj = max(3, SIZES[j] * s / 2); x -= rj
        if x < 30: break
        drop(d, x, bottom, SIZES[j], s, bun=(j == 1))
        if rj >= 15:
            d.text((x, bottom + 30), LAB[j], font=font("Bold", 28), fill=INK, anchor="mm")
        x -= rj + 34
    if burst <= 0:
        # speed streaks above the drop
        for j in range(5):
            sx = xc - r * 0.6 + j * r * 0.3; L = min(320, 40 + 60 * math.log10(1 + SPEED[k]) * 2)
            d.line([(sx, bottom - 2 * r - 20 - L), (sx, bottom - 2 * r - 20)], fill=(255, 255, 255), width=3)
        drop(d, xc, bottom, SIZES[k], s, bun=(k == 1))
        d.text((xc, bottom + 30), LAB[k], font=font("ExtraBold", 34), fill=INK, anchor="mm")
    else:  # bursting into small drops that spread and fall
        cy = bottom - r
        for (p, q, sp, z) in PARTS:
            x = xc + p * r * (1 + 2.2 * burst * sp); y = cy + q * r * (1 + 1.2 * burst * sp) + 260 * burst * burst * z
            fs = max(2.5, r * 0.09 * z * (1 - 0.7 * burst))
            if y < GY - 2: d.ellipse([x - fs, y - fs, x + fs, y + fs], fill=WATER)

def chips(d, k):
    labs = [STAGES[j][0] for j in range(min(k, 5))]
    if not labs: return
    f = font("Bold", 26); x = W / 2 - sum(d.textlength(l, font=f) + 44 for l in labs) / 2; y = 1465
    for l in labs:
        w = d.textlength(l, font=f) + 30
        d.rounded_rectangle([x, y - 20, x + w, y + 20], radius=20, fill=(255, 255, 255))
        d.text((x + w / 2, y), l, font=f, fill=INK, anchor="mm"); x += w + 14

def card(d, k):
    (v1, l1), (v2, l2) = STAGES[k][3]
    d.rounded_rectangle([90, 1515, W - 90, 1760], radius=40, fill=(255, 255, 255))
    for x, val, lab in ((W / 2 - 205, v1, l1), (W / 2 + 225, v2, l2)):
        d.text((x, 1572), val, font=font("ExtraBold", 60 if len(val) < 10 else 48), fill=BALL, anchor="mm")
        d.text((x, 1628), lab, font=font("SemiBold", 30), fill=(90, 95, 110), anchor="mm")
    d.text((W / 2, 1705), STAGES[k][4], font=font("SemiBold", 42), fill=INK, anchor="mm")

def frame(args):
    i, plan = args
    t = i / FPS
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im); background(d)
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    if kind == "hook":
        s = W / 11.0; car(d, 560, s); drop(d, 330, GY - 70, 4.0, s)
        d.text((330, GY + 40), "?", font=font("ExtraBold", 50), fill=INK, anchor="mm")
        for j, part in enumerate(["a raindrop", "were as big", "as a car?"]):
            d.text((W / 2, 300 + j * 125), part, font=font("ExtraBold", 104), fill=INK if j != 1 else BALL, anchor="mm")
    elif kind == "stage":
        span = STAGES[k][5] if k == 0 else lerp_log(STAGES[k - 1][5], STAGES[k][5], smooth(el / 0.9))
        scene(d, min(k, 4), span, el, burst=smooth((el - 1.0) / 4.0) if k == 5 else 0)
        lab, sub = STAGES[k][0], STAGES[k][1]
        d.text((W / 2, 235), lab, font=font("ExtraBold", 112), fill=INK, anchor="mm")
        d.text((W / 2, 335), sub, font=font("SemiBold", 46), fill=INK, anchor="mm")
        chips(d, k)
        if el > 1.3: card(d, k)
    else:
        scene(d, 4, 11.0, 0, burst=1.0)
        for j, part in enumerate(["1 car-sized drop =", "8 billion", "raindrops", "Which what if next?"]):
            d.text((W / 2, 330 + j * 125), part, font=font("ExtraBold", 72 if j != 1 else 120), fill=BALL if j == 1 else INK, anchor="mm")
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=INK, anchor="mm")
    d.text((W / 2, 1855), ASSUME, font=font("Medium", 28), fill=(20, 40, 20), anchor="mm")
    im.save(f"{D}/f/{i:05d}.jpg", quality=90)

def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))

def srt(lines_at, path):
    def ts(x):
        ms = int(round(x * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    open(path, "w").write("\n".join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{txt}\n" for i, (a, b, txt) in enumerate(lines_at)))

if __name__ == "__main__":
    os.makedirs(f"{D}/f", exist_ok=True); [os.remove(f"{D}/f/{f}") for f in os.listdir(f"{D}/f")]
    lines = [("hook", HOOK)] + [(f"s{i}", st[2]) for i, st in enumerate(STAGES)] + [("outro", OUTRO)]
    t = 0.0; plan = []; voice = []; subs = []
    for key, text in lines:
        p = f"{D}/{key}.mp3"
        if not os.path.exists(p): say(text, VOICE[0], p, speed=VOICE[1])
        L = dur(p); start = t
        lead = 0.15 if key == "hook" else 0.5
        voice.append((p, t + lead))
        parts = [x for x in re.split(r"(?<=[.?:])\s+", text) if x]
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        t += L + lead + 0.35
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan); sys.exit()
    with Pool(4) as pool: list(pool.imap_unordered(frame, [(i, plan) for i in range(int(total * FPS))], chunksize=40))
    ins, flt = [], []
    for j, (p, at) in enumerate(voice):
        ins += ["-i", p]; flt.append(f"[{j}:a]adelay={int(at*1000)}|{int(at*1000)}[v{j}]")
    n = len(voice); ws = []
    SFX = "/home/user/ai-workflow/productions/blackbox/sfx/sfx_{}.mp3"
    EXTRA = {0: [], 1: [], 2: [("hit", 1.0, 0.3, 0.8)], 3: [("hit", 1.0, 0.4, 0.9)], 4: [("hit", 1.0, 0.55, 1.2)], 5: [("hit", 1.0, 0.5, 2.0)]}
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        for name, at, vol, ln in [("wind", 0.1, 0.12 + 0.05 * k, 1.4)] + EXTRA[k] + [("chime", 1.3, 0.3, 1.4)]:
            ins += ["-i", SFX.format(name)]; at += s_
            flt.append(f"[{n + len(ws)}:a]atrim=0:{ln},afade=t=out:st={ln - 0.3}:d=0.3,volume={vol},adelay={int(at*1000)}|{int(at*1000)}[w{len(ws)}]"); ws.append(1)
    ins += ["-i", f"{D}/music.mp3"]; mi = n + len(ws)
    flt.append(f"[{mi}:a]aloop=loop=-1:size=2e9,atrim=0:{total:.2f},volume=0.12,afade=t=out:st={total-1.5:.2f}:d=1.5[m]")
    flt.append("".join(f"[v{j}]" for j in range(n)) + "".join(f"[w{j}]" for j in range(len(ws))) + f"[m]amix=inputs={n + len(ws) + 1}:normalize=0,atrim=0:{total:.2f},loudnorm=I=-14:TP=-1.5[a]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", ";".join(flt), "-map", "[a]", f"{D}/audio.wav"], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{D}/f/%05d.jpg", "-i", f"{D}/audio.wav", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-shortest", f"{D}/whatif_raindrop.mp4"], check=True)
    srt(subs, f"{D}/whatif_raindrop.srt")
    print("total", round(total, 1))
