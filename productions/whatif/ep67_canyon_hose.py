"""What If 67 (27 Dec): "What if you filled the Grand Canyon with a garden hose?" A tight Short (at most 45 s).
One ordinary hose (11 US gallons, 41.6 litres a minute; Iowa State University Extension) fills an Olympic pool in about six
weeks. The canyon (4.17 trillion m3, US National Park Service) holds 1.7 billion of those pools. A whole life of 73 years
puts 4 cm of water on the river bed; started when the last T. rex died, 66 million years ago, it is a third full today. The
answer: about 190 million years. The twist: give each of the 8.2 billion people a hose and it is full in about 8.5 days.
Not What If 31 (every human in one cube, in the canyon). Every number two ways in physics_canyon_hose.py. The canyon is a
ray-marched height map (canyon_terrain.py) with the real order of rock layers; the water level in every frame is the level
that holds that share of this canyon's volume. The person and the hose are not to scale (said on screen).
Test: hook=vraag; topic=schaal; end=volgende; lengte=<=45 s
Hook (5 candidates, picked the first: the whole question, an everyday thing against an enormous one):
  1 "What if you filled the Grand Canyon with a garden hose?"      <- picked (also the YouTube title)
  2 "What if you had one garden hose and the whole Grand Canyon to fill?"
  3 "How long would a garden hose take to fill the Grand Canyon?"
  4 "What if you turned the Grand Canyon into a swimming pool with one hose?"
  5 "What if everyone on Earth filled the Grand Canyon with a hose?"
Run: python3 canyon_terrain.py /tmp/claude-0/whatif67 (once), then /tmp/claude-0/tts/bin/python ep67_canyon_hose.py
Frames are streamed into ffmpeg, nothing is dumped on disk."""
import json, math, os, random, re, subprocess, sys, urllib.request
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
import mix
from mix import render, with_subscribe, draw_subscribe  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_canyon_hose import check, YEARS, DAYS_ALL, POOL_DAYS, POOLS, LIFE, LIFE_CM, REX_SHARE

check()                                  # both methods agree (asserts)
D = "/tmp/claude-0/whatif67"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
WATER, WATER_D, WATER_HI, HOSE = (70, 150, 230), (40, 105, 200), (170, 215, 250), (30, 130, 70)
VOICE = ("am_michael", 1.15)
GY, TOP, OY = 1290, 480, 520             # ground line, top of the drawing area, first row of the canyon picture
CAMZ, HOR, FOC = 3.3, 60, 1000.0         # the camera of canyon_terrain.py

# key, small label, narration, ((value, label), (value, label)), comparison, chip, second at which the card comes
STAGES = [
    ("pool", "one hose, one Olympic pool", "One hose fills an Olympic pool in about six weeks.",
     (("41.6 L", "a minute (11 gallons)"), ("2,500 m³", "Olympic pool")), "≈ 42 days: about six weeks", "pool: 6 weeks", 1.9),
    ("pools", "Olympic pools fit in the canyon", "But the canyon holds one point seven billion of those pools.",
     (("4.17 trillion m³", "Grand Canyon (NPS)"), ("2,500 m³", "one Olympic pool")), "≈ 1.7 billion pools", "1.7 billion pools", 2.2),
    ("life", "a whole life, hose always on", "Run it for a whole lifetime: four centimeters of water on the canyon floor.",
     (("73 years", "a whole human life"), ("≈ 4 cm", "deep on the river bed")), "river bed: 447 km × 91 m (NPS)", "one life: 4 cm", 2.6),
    ("rex", "since the last T. rex", "Start it when the last T. rex died, sixty-six million years ago. Today it's only a third full.",
     (("66 million", "years of water"), ("≈ 1/3", "full today")), "last T. rex: 66 million years ago (NHM)", "since T. rex: 1/3 full", 4.6),
    ("full", "one hose, never switched off", "Full takes one hundred and ninety million years.",
     (("≈ 190 million", "years, one hose"), ("41.6 L", "a minute, non-stop")), "≈ 2.6 million human lifetimes", "1 hose: 190 million years", 2.5),
    ("all", "8.2 billion people, one hose each", "But give every person on Earth a hose, and it's full in eight and a half days.",
     (("8.2 billion", "hoses at once"), ("≈ 8.5 days", "full to the brim")), "just over a week", None, 4.4),
]
HOOK = "What if you filled the Grand Canyon with a garden hose?"
OUTRO = with_subscribe("Assumptions: no leaks, no evaporation. Really, the desert sun would win. Which what if next?")
ASSUME = "thought experiment · empty canyon, closed like a bathtub · person and hose not to scale"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)
def bg(d):
    for y in range(0, H_PX, 4):
        a = y / H_PX
        d.rectangle([0, y, W, y + 4], fill=tuple(int(SKY1[i] * (1 - a) + SKY2[i] * a) for i in range(3)))
def dot(d, x, y, r, col): d.ellipse([x - r, y - r, x + r, y + r], fill=col)
def label(d, x, y, txt, col, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)
def tag(d, x, y, txt, col=INK, size=30, fill=(255, 255, 255)):
    tw = d.textlength(txt, font=font("Bold", size)); ax = x - tw / 2
    d.rounded_rectangle([ax - 14, y - size * 0.8, ax + tw + 14, y + size * 0.8], radius=12, fill=fill)
    d.text((ax, y), txt, font=font("Bold", size), fill=col, anchor="lm")
def spline(p, n=10):
    o = []
    for i in range(len(p)):
        a, b, c, e = (np.array(p[(i + j) % len(p)], float) for j in (-1, 0, 1, 2))
        for k in range(n):
            t = k / n; o.append(tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3)))
    return o

# ---- the canyon and its water ----
_c = {}
def canyon():
    if _c: return _c
    z = np.load(f"{D}/canyon.npz")
    big = Image.fromarray(z["big"])                                   # RGBA, twice the size
    sky = Image.new("RGB", (W, H_PX)); bg(ImageDraw.Draw(sky))
    small = big.resize((W, H_PX - OY), Image.LANCZOS)
    base = sky.copy(); base.paste(small, (0, OY), small)
    dz = -((np.arange(H_PX - OY) + 0.5 - HOR) / FOC)[:, None]; dx = ((np.arange(W) + 0.5 - W / 2) / FOC)[None, :]
    _c.update(big=big, base=base, t=z["t"], z=z["z"], lv=z["lv"], vol=z["vol"], dz=np.broadcast_to(dz, z["t"].shape), dx=np.broadcast_to(dx, z["t"].shape))
    return _c

def flooded(share, time):
    """The canyon holding `share` of its volume: every ray that meets the water surface before the rock turns to water."""
    c = canyon(); im = c["base"].copy()
    if share <= 0: return im
    L = float(np.interp(share, c["vol"], c["lv"]))
    with np.errstate(divide="ignore", invalid="ignore"): tw = np.where(c["dz"] < -1e-4, (L - CAMZ) / c["dz"], np.inf)
    m = (tw < c["t"]) & np.isfinite(c["t"]) & (c["z"] < L)
    if not m.any(): return im
    a = np.asarray(im).copy(); view = a[OY:]
    t, dep = tw[m], L - c["z"][m]; x = c["dx"][m] * t; y = t
    rip = np.sin(x * 5.1 + y * 3.3 + time * 1.7) + np.sin(-x * 3.7 + y * 6.9 - time * 1.3) + np.sin(x * 11 + y * 13 + time * 2.6) * 0.6
    rip *= np.clip(9 / t, 0.15, 1)
    k = np.clip(dep / 0.9, 0, 1)[:, None]
    col = np.array((88, 190, 214.)) * (1 - k) + np.array((28, 104, 186.)) * k
    col += rip[:, None] * np.array((7, 9, 10.))
    sheen = np.clip((t - 6) / 40, 0, 0.62)[:, None]; col = col * (1 - sheen) + np.array((186, 214, 246.)) * sheen
    al = (1 - np.exp(-dep / 0.05) * 0.75)[:, None]
    foam = (dep < 0.022 + 0.0012 * t)[:, None]; col = np.where(foam, np.array((226, 242, 252.)), col)
    view[m] = np.clip(view[m] * (1 - al) + col * al, 0, 255).astype(np.uint8)
    return Image.fromarray(a)

# ---- people ----
def person(d, x, yb, h, col=INK, side=1, hose=True):
    """The red-headed figure with his arms out to the nozzle; returns the nozzle's place."""
    dot(d, x, yb - h * 0.845, h * 0.13, BALL)
    d.rounded_rectangle([x - h * 0.13, yb - h * 0.72, x + h * 0.13, yb - h * 0.34], radius=max(1, int(h * 0.07)), fill=col)
    for s in (-1, 1): d.rounded_rectangle([x + s * h * 0.065 - h * 0.05, yb - h * 0.38, x + s * h * 0.065 + h * 0.05, yb], radius=max(1, int(h * 0.04)), fill=col)
    nx, ny = x + side * h * 0.42, yb - h * 0.60
    d.line([(x + side * h * 0.06, yb - h * 0.62), (nx - side * h * 0.10, ny + h * 0.02)], fill=col, width=max(2, int(h * 0.085)))
    if hose: d.line([(nx - side * h * 0.14, ny + h * 0.03), (nx + side * h * 0.03, ny - h * 0.01)], fill=(230, 170, 40), width=max(2, int(h * 0.07)))
    return nx, ny
def stream(d, x0, y0, x1, y1, rise, w, time):
    pts = [(lerp(x0, x1, u), lerp(y0, y1, u) - rise * 4 * u * (1 - u)) for u in (k / 24 for k in range(25))]
    d.line(pts, fill=WATER, width=w, joint="curve")
    if w < 5: return
    d.line(pts, fill=WATER_HI, width=max(1, w // 3))
    for j in range(7):                                                  # drops running along the jet
        u = (j / 7 + time * 1.3) % 1; px, py = lerp(x0, x1, u), lerp(y0, y1, u) - rise * 4 * u * (1 - u)
        dot(d, px + math.sin(j * 5) * w * 0.8, py + math.cos(j * 3) * w * 0.8, w * 0.42, LIGHT)
def curve(d, p, col, w):
    pts = spline(p, 14)[14 * 0: 14 * (len(p) - 1) + 1]
    d.line(pts, fill=col, width=w, joint="curve")
    for q in pts[::3]: dot(d, *q, w / 2 - 0.5, col)
PX, PY, PH = 300, 1412, 210                                             # where he stands on the near rim
def hoseman(d, time, s=1.0, ox=0.0, oy=0.0):
    """Him on the rim (s, ox, oy: the hook's zoom). The jet drops behind the rim, into the canyon."""
    q = lambda x, y: (x * s + ox, y * s + oy)
    tx, ty = q(PX, PY); nx, ny = tx + PH * s * 0.42, ty - PH * s * 0.60
    curve(d, [q(-120, 1476), q(40, 1452), q(150, 1484), q(235, 1440), q(330, 1452), (nx - 60 * s, ny + 90 * s), (nx - PH * s * 0.13, ny + 8 * s)], HOSE, max(3, int(11 * s)))
    e = q(590, 1326); stream(d, nx + 6 * s, ny, e[0], e[1], 62 * s, max(3, int(11 * s)), time)
    person(d, tx, ty, PH * s)

def crowd(im, time, part=1.0):
    """People all around the rim, each with a hose: placed on real rim pixels, sized by their distance."""
    c = canyon()
    if "crowd" not in c:
        rnd = random.Random(7); land = np.isfinite(c["t"]) & (c["z"] > -0.12); deep = np.isfinite(c["t"]) & (c["z"] < -0.4); o = []
        ys, xs = np.nonzero(land & (c["t"] > 7.5) & (c["t"] < 42)); r = np.maximum(3, (110 / c["t"][ys, xs]).astype(int)); cand = []
        for sd in (-1, 1):
            q = xs + sd * r; ok = (q >= 0) & (q < W); ok[ok] = deep[ys[ok], q[ok]]; cand += [(int(x), int(y), sd) for x, y in zip(xs[ok], ys[ok])]
        q = ys + r * 2; ok = q < land.shape[0]; ok[ok] = deep[q[ok], xs[ok]]      # and the rims that face us
        cand += [(int(x), int(y), 1 if x < W / 2 else -1) for x, y in zip(xs[ok], ys[ok])]
        rnd.shuffle(cand)
        for x, y, sd in cand:
            ph = 620 / c["t"][y, x]
            if 25 < x < W - 25 and all(abs(x - p[0]) > ph * 0.46 or abs(y - p[1]) > ph * 0.4 for p in o): o.append((x, y, ph, sd))
            if len(o) >= 420: break
        c["crowd"] = sorted(o, key=lambda p: p[1])
        c["shirt"] = [rnd.choice([INK, (40, 90, 170), (120, 60, 140), (30, 120, 90), (200, 120, 30), (150, 40, 60)]) for _ in range(500)]
    d = ImageDraw.Draw(im)
    for j, (x, y, ph, sd) in enumerate(c["crowd"]):
        if (j * 0.618) % 1 > part: continue
        nx, ny = person(d, x, y + OY, ph, c["shirt"][j], sd, ph > 26)
        stream(d, nx, ny, nx + sd * ph * 0.75, ny + ph * 0.55, ph * 0.25, max(1, int(ph * 0.06)), time + j)
    row = [(80 + j * 153, 1404 + (j % 2) * 22, 1 if j < 4 else -1, j) for j in range(7) if (j * 0.618) % 1 <= part]
    for x, yb, sd, j in row:                                            # the front row, on the near rim: jets first, people on top
        nx, ny = x + sd * 158 * 0.42, yb - 158 * 0.60
        stream(d, nx, ny, nx + sd * 40, 1332 - max(0, x - 640) * 0.13, 40, 8, time + j * 0.13)
    for x, yb, sd, j in row: person(d, x, yb, 158, c["shirt"][j + 440], sd)

# ---- a T. rex, side view, facing the canyon ----
def rex():
    if "rex" in _c: return _c["rex"]
    S = 1100; im = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    P = lambda p: [(20 + x * (S - 40), S - 10 - y * (S - 40)) for x, y in p]
    G, G2, BEL = (92, 104, 62), (66, 76, 46), (150, 146, 96)
    leg = [(0.40, 0.42), (0.39, 0.32), (0.45, 0.25), (0.50, 0.17), (0.475, 0.07), (0.44, 0.035), (0.37, 0.02), (0.37, 0.0), (0.53, 0.0), (0.535, 0.06), (0.56, 0.17), (0.545, 0.25), (0.58, 0.32), (0.60, 0.45), (0.50, 0.52)]
    d.polygon(P(spline([(x - 0.10 + 0.02 * (y > 0.3), y + 0.012) for x, y in leg])), fill=G2)
    body = [(0.015, 0.700), (0.03, 0.755), (0.09, 0.790), (0.15, 0.822), (0.22, 0.815), (0.275, 0.765), (0.33, 0.700), (0.42, 0.665), (0.54, 0.640), (0.66, 0.590),
            (0.80, 0.560), (0.99, 0.585), (0.99, 0.572), (0.82, 0.500), (0.68, 0.440), (0.56, 0.380), (0.44, 0.375), (0.34, 0.420), (0.285, 0.500), (0.255, 0.590),
            (0.20, 0.640), (0.13, 0.640), (0.05, 0.650), (0.03, 0.668)]
    d.polygon(P(spline(body)), fill=G)
    d.polygon(P(spline([(0.27, 0.56), (0.30, 0.50), (0.35, 0.435), (0.44, 0.39), (0.44, 0.42), (0.36, 0.47), (0.31, 0.54)])), fill=BEL)
    for j in range(9):                                                   # stripes over the back
        x = 0.36 + j * 0.058; y = float(np.interp(x, [0.33, 0.42, 0.54, 0.66, 0.80, 0.99], [0.70, 0.665, 0.64, 0.59, 0.56, 0.585])) - 0.006
        d.polygon(P([(x - 0.012, y), (x + 0.012, y), (x + 0.012, y - 0.085 + j * 0.006)]), fill=G2)
    d.polygon(P(spline(leg)), fill=G)
    d.line(P([(0.40, 0.32), (0.455, 0.25), (0.505, 0.17)]), fill=G2, width=5)
    d.line(P([(0.285, 0.515), (0.245, 0.475), (0.225, 0.500)]), fill=G2, width=20, joint="curve")     # the tiny arm
    d.polygon(P([(0.03, 0.700), (0.10, 0.692), (0.185, 0.712), (0.17, 0.690), (0.10, 0.668), (0.035, 0.676)]), fill=(110, 40, 40))
    for j in range(7):
        x = 0.04 + j * 0.019; d.polygon(P([(x, 0.700), (x + 0.013, 0.700), (x + 0.0065, 0.681)]), fill=LIGHT)
    ex, ey = P([(0.165, 0.775)])[0]; dot(d, ex, ey, 14, (250, 210, 60)); dot(d, ex, ey, 6, INK)
    _c["rex"] = im; return im

def pool(d, el):
    """An Olympic pool cut open at the front, filling in the six weeks it takes."""
    d.rectangle([0, 830, W, H_PX], fill=GROUND)
    bx0, bx1, by, fx0, fx1, fy, dep = 190, 890, 960, 50, 1030, 1130, 225       # back edge, front edge, depth
    u = smooth(el / 2.0)
    P = lambda x, v, z: (lerp(lerp(bx0, bx1, x), lerp(fx0, fx1, x), v), lerp(by, fy, v) + z * dep * lerp(0.72, 1, v))
    rim = 26
    d.polygon([(bx0 - rim, by - 16), (bx1 + rim, by - 16), (fx1 + rim + 14, fy), (fx0 - rim - 14, fy)], fill=(226, 220, 206))
    d.rectangle([fx0 - rim - 14, fy, fx1 + rim + 14, fy + dep + 26], fill=(186, 178, 164))
    d.polygon([P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1)], fill=(206, 230, 240))
    d.polygon([P(0, 0, 0), P(0, 1, 0), P(0, 1, 1), P(0, 0, 1)], fill=(186, 214, 228)); d.polygon([P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), P(1, 0, 1)], fill=(186, 214, 228))
    d.polygon([P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1)], fill=(222, 240, 246))
    for j in range(1, 8): d.line([P(0.04, j / 8, 1), P(0.96, j / 8, 1)], fill=(120, 160, 190), width=4)
    z = lerp(1, 0.06, u)
    if u > 0.004:
        d.polygon([P(0, 0, z), P(1, 0, z), P(1, 1, z), P(0, 1, z)], fill=(96, 176, 240))
        d.polygon([P(0, 1, z), P(1, 1, z), P(1, 1, 1), P(0, 1, 1)], fill=WATER)
        for j in range(9):
            v = (j * 0.37) % 0.9 + 0.05; x = (j * 0.61 + el * 0.05) % 0.85; d.line([P(x, v, z), P(x + 0.09, v, z)], fill=WATER_HI, width=4)
        d.line([P(0, 1, z), P(1, 1, z)], fill=LIGHT, width=5)
    d.rectangle([fx0, fy, fx1, fy + dep], outline=(150, 142, 130), width=6)
    tag(d, 540, fy + dep / 2 + 26, "50 m × 25 m × 2 m", INK, 44)
    x, yb = 150, 960; hx, hy = x + 190 * 0.42, yb - 190 * 0.60
    curve(d, [(-120, 985), (0, 965), (70, 990), (130, 968), (hx - 34, hy + 80), (hx - 24, hy + 8)], HOSE, 10)
    e = P(0.32, 0.45, z); stream(d, hx + 5, hy, e[0], e[1], 70, 11, el); person(d, x, yb, 190)
    if 0.01 < u: d.ellipse([e[0] - 34, e[1] - 9, e[0] + 34, e[1] + 9], outline=LIGHT, width=4)

def mini_pool(d, x, y, w):
    h = w * 0.5
    d.rounded_rectangle([x - w / 2, y - h / 2, x + w / 2, y + h / 2], radius=max(1, int(w * 0.05)), fill=(226, 240, 250))
    q = w * 0.06; d.rectangle([x - w / 2 + q, y - h / 2 + q, x + w / 2 - q, y + h / 2 - q], fill=WATER)
    if w > 34:
        for j in range(1, 5): yy = y - h / 2 + q + (h - 2 * q) * j / 5; d.line([(x - w / 2 + q, yy), (x + w / 2 - q, yy)], fill=LIGHT, width=max(1, int(w * 0.02)))

def big_label(key, el, L):
    """The headline is a running counter: the number of a step stands there only once it is reached."""
    if key == "pool": return f"day {POOL_DAYS * smooth(el / 2.0):.0f}"
    if key == "pools":
        v = POOLS * smooth(el / 2.3) ** 3
        return "1.7 billion" if v >= 0.985 * POOLS else f"{v:,.0f}"
    if key == "life": return f"{LIFE * smooth(el / 2.6):.0f} years"
    if key == "rex": return f"{66 * rex_u(el):.0f} million years"
    if key == "full": return f"{lerp(66, 190, smooth(el / 2.4)):.0f} million years"
    if key == "all": return f"{DAYS_ALL * all_u(el, L):.1f} days"
def rex_u(el): return smooth((el - 0.9) / 4.0)
def all_u(el, L): return smooth((el - 1.3) / 3.1)

def scene(k, el, L, t):
    key = STAGES[k][0]
    if key == "pool":
        im = Image.new("RGB", (W, H_PX)); d = ImageDraw.Draw(im); bg(d); pool(d, el); return im
    share = {"rex": REX_SHARE * rex_u(el), "full": lerp(REX_SHARE, 1, smooth(el / 2.4)), "all": all_u(el, L)}.get(key, 0)
    im = flooded(share, t); d = ImageDraw.Draw(im)
    if key == "pools":
        for j in range(70):                                              # pools tumbling into the canyon
            u = (el - 0.05 - j * 0.045) / 1.15
            if not 0 < u < 1: continue
            a = j * 2.399; x = lerp(540 + math.cos(a) * 470, 530 + math.cos(a) * 60, u); y = lerp(560 - (j % 5) * 18, 1130 + math.sin(a) * 110, u * u)
            mini_pool(d, x, y, lerp(170, 8, u ** 0.7))
        hoseman(d, t)
    elif key == "life":
        hoseman(d, t)
        v = smooth((el - 0.3) / 0.5)
        if v > 0:                                                        # the canyon floor up close, to scale
            x0, y0, x1, y1 = 470, 640, 1030, 1130; cm = 15.0; fl = y1 - 70
            d.line([(545, 1180), (x0 + 120, y1)], fill=LIGHT, width=6); d.line([(545, 1180), (x1 - 60, y1)], fill=LIGHT, width=6); dot(d, 545, 1180, 12, LIGHT)
            p = Image.new("RGB", (x1 - x0, y1 - y0), (120, 78, 66)); q = ImageDraw.Draw(p)
            src = canyon()["base"].crop((560, 1060, 1000, 1330)).resize(p.size, Image.BICUBIC); p.paste(Image.blend(src, Image.new("RGB", p.size, (226, 214, 200)), 0.62), (0, 0)); q = ImageDraw.Draw(p)
            f = fl - y0; q.rectangle([0, f, p.width, p.height], fill=(96, 68, 62))
            for j in range(16): q.ellipse([j * 37 - 12, f + 14 + (j * 29) % 34, j * 37 + 14, f + 28 + (j * 29) % 34], fill=(128, 94, 82))
            r = 11 * cm; bx = 345; by = f - r
            q.ellipse([bx - r, by - r, bx + r, by + r], fill=BALL); q.pieslice([bx - r, by - r, bx + r, by + r], 245, 292, fill=LIGHT); q.pieslice([bx - r, by - r, bx + r, by + r], 60, 118, fill=LIGHT)
            q.ellipse([bx - 24, by - 24, bx + 24, by + 24], fill=LIGHT)
            wl = LIFE_CM * smooth(el / 2.6) * cm
            if wl > 1:
                box = (0, int(f - wl), p.width, int(f)); reg = p.crop(box); p.paste(Image.blend(reg, Image.new("RGB", reg.size, WATER), 0.72), box[:2])
                q.line([(0, f - wl), (p.width, f - wl)], fill=LIGHT, width=5)
            q.rectangle([40, f - 25 * cm, 104, f], fill=(255, 214, 90), outline=INK, width=3)
            for j in range(0, 26):
                yy = f - j * cm; q.line([(40, yy), (40 + (30 if j % 5 == 0 else 15), yy)], fill=INK, width=3)
                if j % 5 == 0 and 0 < j < 25: q.text((99, yy), str(j), font=font("Bold", 24), fill=INK, anchor="rm")
            q.text((44, f + 34), "cm", font=font("Bold", 30), fill=LIGHT, anchor="lm")
            q.text((345, f + 36), "the river bed, up close", font=font("Bold", 30), fill=LIGHT, anchor="mm")
            mask = Image.new("L", p.size, 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, p.width - 1, p.height - 1], radius=34, fill=int(255 * v))
            im.paste(p, (x0, y0), mask); d.rounded_rectangle([x0, y0, x1, y1], radius=34, outline=LIGHT, width=8)
            if el > 2.2: tag(d, x0 + 345, y0 + 52, "only 4 cm", BALL, 44)
    elif key == "rex":
        fade = 1 - smooth((el - 1.5) / 1.3)
        if fade > 0:
            s = 500; r = rex().resize((s, s), Image.LANCZOS)
            al = np.asarray(r.getchannel("A")).astype(np.float32) * fade; r.putalpha(Image.fromarray(al.astype(np.uint8)))
            im.paste(r, (565, 1412 - s + 4), r); 
            if el > 0.15 and fade > 0.6: tag(d, 830, 1448, "the last T. rex", INK, 34)
        hoseman(d, t)
        if el > 4.6: tag(d, 540, 1130, "a third full", BALL, 52)
    elif key == "full":
        hoseman(d, t)
        if el > 2.4: tag(d, 560, 1000, "full to the brim", BALL, 52)
    elif key == "all":
        crowd(im, t, smooth(el / 1.1))
        if el > 4.4: tag(d, 540, 1000, "full to the brim", BALL, 52)
    return im

def hook_scene(el, t):
    """First him and his hose, then the camera pulls out and the whole canyon is there."""
    s = lerp(1.9, 1.0, smooth((el - 0.35) / 1.7))
    fx, fy = 330, 1330                                                   # stays near the same place on screen while zooming out
    ax, ay = lerp(330, 470, (s - 1) / 0.9), lerp(1330, 1290, (s - 1) / 0.9)
    ox, oy = ax - fx * s, ay - fy * s
    ox = min(0, max(W - W * s, ox))
    c = canyon()
    if s < 1.001: im = c["base"].copy()
    else:
        im = Image.new("RGB", (W, H_PX)); bg(ImageDraw.Draw(im))
        x0, y0 = -ox / s * 2, (-oy / s - OY) * 2; w, h = W / s * 2, H_PX / s * 2     # the part of the 2x picture we see
        p = c["big"].transform((W, H_PX), Image.EXTENT, (x0, y0, x0 + w, y0 + h), Image.BICUBIC, fillcolor=(0, 0, 0, 0))
        im.paste(p, (0, 0), p)
        yb = (H_PX * s + oy)                                              # below the picture: more of the same sand
        if yb < H_PX: ImageDraw.Draw(im).rectangle([0, yb - 2, W, H_PX], fill=(196, 160, 108))
    hoseman(ImageDraw.Draw(im), t, s, ox, oy)
    return im

def chips(d, k):
    items = [s[5] for s in STAGES[:k] if s[5]][-3:]
    if items: d.text((W / 2, 405), "  ·  ".join(items), font=fit(d, "  ·  ".join(items), "SemiBold", 32, W - 80), fill=(60, 68, 88), anchor="mm")

def card(d, k):
    (a, la), (b, lb) = STAGES[k][3]
    d.rounded_rectangle([90, 1500, W - 90, 1745], radius=40, fill=(255, 255, 255))
    for x, val, lab, col in ((W / 2 - 215, a, la, INK), (W / 2 + 215, b, lb, BALL)):
        d.text((x, 1560), val, font=fit(d, val, "ExtraBold", 62, 400), fill=col, anchor="mm")
        d.text((x, 1616), lab, font=fit(d, lab, "SemiBold", 32, 400), fill=GREY, anchor="mm")
    d.text((W / 2, 1693), STAGES[k][4], font=fit(d, STAGES[k][4], "SemiBold", 42, W - 240), fill=INK, anchor="mm")

def picture(i, plan):
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]; L = seg[1] - seg[0]
    if kind == "hook":
        im = hook_scene(el, t); d = ImageDraw.Draw(im)
        sky = Image.new("RGB", (W, H_PX)); bg(ImageDraw.Draw(sky)); mask = Image.new("L", (W, 560), 0); q = ImageDraw.Draw(mask)
        for y in range(560): q.line([(0, y), (W, y)], fill=int(255 * smooth((560 - y) / 60)))
        im.paste(sky.crop((0, 0, W, 560)), (0, 0), mask)
        for j, part in enumerate(["you filled the", "Grand Canyon", "with a garden hose?"]):
            d.text((W / 2, 212 + j * 112), part, font=fit(d, part, "ExtraBold", 106, W - 60), fill=(214, 58, 30) if j == 2 else INK, anchor="mm")
    elif kind == "stage":
        im = scene(k, el, L, t); d = ImageDraw.Draw(im); lab = big_label(STAGES[k][0], el, L)
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][1], font=fit(d, STAGES[k][1], "SemiBold", 46, W - 80), fill=(214, 58, 30), anchor="mm")
        chips(d, k)
        if el > STAGES[k][6]: card(d, k)
    else:
        im = flooded(1, t); crowd(im, t); d = ImageDraw.Draw(im)
        for j, (part, col, sz) in enumerate((("1 hose: 190 million years", INK, 80), ("everyone: 8.5 days", (214, 58, 30), 80), ("Which what if next?", INK, 80))):
            d.text((W / 2, 205 + j * 98), part, font=fit(d, part, "ExtraBold", sz, W - 80), fill=col, anchor="mm")
        d.rounded_rectangle([70, 470, W - 70, 1050], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 522), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("canyon: 4.17 trillion m³, empty, closed (NPS)", "hose: 41.6 L (11 gal) a minute (Iowa State Univ.)",
                               "8.2 billion people (UN 2024)", "no leaks, no evaporation, no rain",
                               "in reality the sun wins: one hose only keeps", "  a 1.2 ha (3-acre) pond wet (USGS, Lake Mead)")):
            txt = a if a.startswith(" ") else "· " + a
            d.text((115, 590 + j * 58), txt, font=fit(d, txt, "SemiBold", 38, W - 230), fill=GREY, anchor="lm")
        draw_subscribe(d, W, 978, font)
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=INK, anchor="mm")
    d.text((W / 2, 1855), ASSUME, font=fit(d, ASSUME, "SemiBold", 30, W - 60), fill=(30, 30, 30), anchor="mm")
    return im
def raw(a): return picture(*a).tobytes()

def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))
def srt(lines_at, path):
    def ts(x):
        ms = int(round(x * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    open(path, "w").write("\n".join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{txt}\n" for i, (a, b, txt) in enumerate(lines_at)))
def music(path):
    if os.path.exists(path): return
    req = urllib.request.Request("https://ai-workflow-production-4c95.up.railway.app/api/stock/music",
                                 data=json.dumps({"tag": "upbeat", "count": 1}).encode(), headers={"Content-Type": "application/json"})
    m = json.load(urllib.request.urlopen(req, timeout=60))
    m = m[0] if isinstance(m, list) else (m.get("tracks") or m.get("items") or [m])[0]
    urllib.request.urlretrieve(m["url"], path)

if __name__ == "__main__":
    os.makedirs(D, exist_ok=True)
    lines = [("hook", HOOK)] + [(f"s{i}", st[2]) for i, st in enumerate(STAGES)] + [("outro", OUTRO)]
    t = 0.0; plan = []; voice = []; subs = []
    for key, text in lines:
        p = f"{D}/{key}.mp3"
        if not os.path.exists(p): say(text.replace("T. rex", "T-rex"), VOICE[0], p, speed=VOICE[1])   # no full stop: he would pause after "T."
        L = dur(p); start = t
        lead = 0.15 if key == "hook" else 0.3
        voice.append((p, t + lead))
        parts = [x for x in re.split(r"(?<=[?:!])\s+|(?<=[^T]\.)\s+", text) if x]
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        extra = {"hook": 0.4, "s2": 0.5, "s3": 0.8, "s4": 1.0, "s5": 1.4}.get(key, 0.4)   # time to see the numbers land
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.4
    print([(round(a, 2), round(b, 2), c, k) for a, b, c, k in plan], round(total, 1))
    if "--plan" in sys.argv: sys.exit()
    if "--frames" in sys.argv:
        for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(",")): picture(int(x * FPS), plan).save(f"{D}/t_{x:05.2f}.jpg", quality=90)
        sys.exit()
    assert 35 <= total <= 45.0, f"this Short must be 35-45 s, it is {total:.1f} s"
    out = f"{D}/whatif_canyon_hose.mp4"
    if not mix.AUDIO_ONLY:
        ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H_PX}", "-r", str(FPS), "-i", "-", "-c:v", "libx264",
                               "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "veryfast", "-threads", "2", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
        with Pool(3) as pool_:
            for j, b in enumerate(pool_.imap(raw, ((i, plan) for i in range(int(total * FPS))), chunksize=2)):
                ff.stdin.write(b)
                if j % 150 == 0: print("frame", j, flush=True)
        ff.stdin.close(); assert ff.wait() == 0
        mix.AUDIO_ONLY = True                                            # the picture is done: only put the sound under it
    # one sound effect per step: whooshes and thuds only (mix.py refuses anything tonal)
    FX = {"pool": ("wind", 0.2), "pools": ("wind", 0.2), "life": ("hit", 2.2), "rex": ("hit", 0.2), "full": ("hit", 2.4), "all": ("wind", 0.6)}
    fxs = [(FX[STAGES[k][0]][0], s_ + FX[STAGES[k][0]][1], 0.3, 1.2) for (s_, e, kind, k) in plan if kind == "stage"]
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, out, FPS)
    srt(subs, f"{D}/whatif_canyon_hose.srt")
    print("total", round(total, 1))
