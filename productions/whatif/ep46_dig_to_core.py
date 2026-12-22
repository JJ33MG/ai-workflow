"""What If 46 (22 Dec): "What if you dug to the centre of the Earth with a shovel?" The centre is 6,371 km down (NASA):
720 Mount Everests (8,848.86 m). A worker digs 5.0 m3 of soft soil a day (ILO productivity norm, Steidl 1998); in a shaft
1 m across (our assumption) that is 6.4 m deeper every day. You would pass the deepest hole ever, the Kola Superdeep
Borehole (12,262 m, EarthDate / UT Austin), after 5.3 years; the Soviet drill needed 19 (1970-1989). But down there
the rock is 180 C instead of the expected 100 C, oven heat, and it creeps back into the hole. Keep digging through the
crust (40 km, 17 y), the mantle (to 2,890 km, 1,243 y) and the liquid outer core (to 5,150 km, 2,215 y, USGS layers):
1.0 million days, 2,740 years: you would have started around 700 BC. The twist: at the centre it is about 6,000 C
(iron melting at 6,230 +/- 500 K, Anzellini 2013), as hot as the Sun's surface (5,500 C, NASA), the pressure is 3.6
million atmospheres (PREM), and you weigh nothing. In solid rock (ILO 0.8 m3/day): 17,000 years.
Every number two ways in physics_dig.py (closed form | day-by-day digging in 1 cm slices).
Hook candidates (Jarne, 21 Dec: write 5, pick the strongest; it is also the title):
  1. "What if you dug to the centre of the Earth with a shovel?"   <- picked: an everyday tool against the whole planet
  2. "One shovel. Six thousand kilometres of rock."
  3. "How long to shovel your way to the centre of the Earth?"
  4. "There's a hole to the centre of the Earth in your garden. You just have to dig it."
  5. "Grab a shovel: the centre of the Earth is 6,371 km below your feet."
The camera: the Earth cut open with its layers to scale, a close-up of your shaft after one day, your hole racing the
Kola drill, the heat at 12 km against an oven, the hole growing to the centre with a year clock, then the centre.
Earlier answers stay as small chips under the title; light sky and green; the red ball is you.
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep46_dig_to_core.py"""
import math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY, with_subscribe, draw_subscribe
from physics_dig import (R_KM, LAYERS, RATE_SOFT, RATE_ROCK, HOLE_D, KOLA_M, KOLA_START, KOLA_END, KOLA_C, KOLA_EXPECT_C,
                         EVEREST, SUN_C, P_CENTRE, ATM, NOW, method1, method2, core_c)

D = "/tmp/claude-0/whatif46"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
SOIL, SOIL_D, CRUST, MANTLE, OUTER, INNER = (196, 150, 104), (150, 108, 72), (120, 90, 70), (236, 128, 60), (250, 186, 60), (255, 236, 160)
STEEL, WOOD = (150, 156, 170), (150, 100, 60)
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area

M1, M2 = method1(), method2()
for k in ("m_per_day", "days", "years", "kola_years", "crust_years", "mantle_years", "outer core_years"):
    assert abs(M2[k] / M1[k] - 1) < 1e-3, k
R1 = method1(RATE_ROCK)
MPD, DAYS, YEARS, KOLA_Y = M1["m_per_day"], M1["days"], M1["years"], M1["kola_years"]
LAYER_Y = {nm: M1[f"{nm}_years"] for nm, _, _ in LAYERS}
EVERESTS = R_KM * 1000 / EVEREST
CORE_C = core_c(); P_MATM = P_CENTRE / ATM / 1e6
START = NOW - YEARS                     # about -714: "around 700 BC"
KOLA_YRS = KOLA_END - KOLA_START

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("depth", f"{R_KM:,.0f} km", "straight down to the centre",
     "The centre is six thousand three hundred and seventy-one kilometres down. Seven hundred and twenty Everests.",
     ((f"{R_KM:,.0f} km", "Earth's radius (NASA)"), (f"{EVEREST:,.0f} m", "Mount Everest")), f"{EVERESTS:.0f} Everests, stacked", f"{R_KM:,.0f} km"),
    ("rate", f"{MPD:.1f} m", "deeper every day",
     "A worker in soft soil digs five cubic metres a day. In a one-metre hole, that's six metres deeper, every day.",
     ((f"{RATE_SOFT:.0f} m³", "a worker-day (ILO)"), (f"{MPD:.1f} m", "deeper a day")), "a shaft 1 m across, soft soil", f"{MPD:.1f} m a day"),
    ("kola", f"{KOLA_Y:.1f} years", "to pass the deepest hole ever",
     "In five years you'd pass the deepest hole ever: Kola, twelve kilometres. The Soviet drill needed nineteen years.",
     ((f"{KOLA_M:,.0f} m", f"Kola, {KOLA_START}–{KOLA_END}"), (f"{KOLA_Y:.1f} y", "you, with a shovel")), f"only {KOLA_M / (R_KM * 1000):.2%} of the way down", f"Kola in {KOLA_Y:.1f} y"),
    ("heat", f"{KOLA_C:.0f} °C", "rock at the bottom of Kola",
     "But down there the rock is a hundred and eighty degrees. Oven hot. And it creeps back into the hole.",
     ((f"{KOLA_EXPECT_C:.0f} °C", "expected"), (f"{KOLA_C:.0f} °C", "measured, 1989")), "as hot as an oven baking a cake", f"{KOLA_C:.0f} °C"),
    ("time", f"{YEARS:,.0f} years", "to reach the centre",
     "Keep digging through the mantle and the liquid metal core: a million days. Two thousand seven hundred and forty years.",
     ((f"{DAYS / 1e6:.1f} million", "days of digging"), (f"{YEARS:,.0f} y", "non-stop")), "to finish today, start around 700 BC", f"{YEARS:,.0f} years"),
    ("twist", f"≈ {round(CORE_C, -3):,.0f} °C", "at the centre",
     "And the centre? About six thousand degrees, as hot as the surface of the Sun. And you'd weigh nothing at all.",
     ((f"≈ {round(CORE_C, -3):,.0f} °C", "Earth's centre"), (f"{SUN_C:,.0f} °C", "Sun's surface (NASA)")), f"{P_MATM:.1f} million atmospheres · you weigh 0 kg", None),
]
HOOK = "What if you dug to the centre of the Earth with a shovel?"
OUTRO = with_subscribe("Assumptions: soft soil all the way, and someone hauls the dirt away. In solid rock: seventeen thousand years. Which what if next?")
ASSUME = f"thought experiment · soft soil {RATE_SOFT:.0f} m³ a day (ILO) · a 1 m shaft · dig every day · dirt hauled away for you"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def mix_c(a, b, u): return tuple(int(lerp(a[c], b[c], u)) for c in range(3))
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)

def bg(d):
    for y in range(0, H_PX, 4):
        a = y / H_PX; d.rectangle([0, y, W, y + 4], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
def ground(d, y=GY): d.rectangle([0, y, W, H_PX], fill=GROUND)
def underground(d, y):
    """Grass on top, soil below, from y to the bottom of the frame."""
    d.rectangle([0, y + 18, W, H_PX], fill=SOIL); d.rectangle([0, y, W, y + 18], fill=GROUND)
def dot(d, x, y, r, col): d.ellipse([x - r, y - r, x + r, y + r], fill=col)
def ball(d, x, y, r):
    dot(d, x, y, r, BALL)
    if r > 8: d.ellipse([x - r * 0.55, y - r * 0.6, x - r * 0.15, y - r * 0.2], fill=(255, 170, 150))
def label(d, x, y, txt, col, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)
def tag(d, x, y, txt, col=INK, size=30, anchor="mm", fill=(255, 255, 255)):
    tw = d.textlength(txt, font=font("Bold", size))
    ax = {"mm": x - tw / 2, "lm": x, "rm": x - tw}[anchor]
    d.rounded_rectangle([ax - 12, y - size * 0.75, ax + tw + 12, y + size * 0.75], radius=12, fill=fill)
    d.text((ax, y), txt, font=font("Bold", size), fill=col, anchor="lm")

def dashed(d, p0, p1, col, width=3, dash=16):
    (x0, y0), (x1, y1) = p0, p1
    L = math.hypot(x1 - x0, y1 - y0); n = max(1, int(L / dash))
    for i in range(0, n, 2):
        a, b = i / n, min(1, (i + 1) / n)
        d.line([(lerp(x0, x1, a), lerp(y0, y1, a)), (lerp(x0, x1, b), lerp(y0, y1, b))], fill=col, width=width)

def person(d, x, y, s=1.0, col=INK, head=BALL, dig=None):
    """A stick figure standing on y, 176*s px tall; the red ball (you) is the head. dig = phase: holds a shovel."""
    w = lambda k: max(1, int(k * s))
    if head: ball(d, x, y - 150 * s, 26 * s)
    else: dot(d, x, y - 150 * s, 26 * s, col)
    d.line([(x, y - 124 * s), (x, y - 50 * s)], fill=col, width=w(10))
    d.line([(x, y - 50 * s), (x - 26 * s, y)], fill=col, width=w(10)); d.line([(x, y - 50 * s), (x + 26 * s, y)], fill=col, width=w(10))
    if dig is None:
        d.line([(x, y - 110 * s), (x - 38 * s, y - 70 * s)], fill=col, width=w(9)); d.line([(x, y - 110 * s), (x + 38 * s, y - 70 * s)], fill=col, width=w(9))
        return
    u = 0.5 + 0.5 * math.sin(dig)                          # the shovel goes up and down
    hx, hy = x + 46 * s, y - 92 * s + 26 * s * u             # the hands
    d.line([(x, y - 110 * s), (hx, hy)], fill=col, width=w(9)); d.line([(x, y - 104 * s), (hx - 6 * s, hy + 12 * s)], fill=col, width=w(9))
    bx, by = hx + 30 * s, y - 4 * s + 20 * s * (u - 1)       # the blade
    d.line([(hx - 20 * s, hy - 26 * s), (bx, by)], fill=WOOD, width=w(8))
    d.polygon([(bx - 14 * s, by - 6 * s), (bx + 16 * s, by - 2 * s), (bx + 10 * s, by + 24 * s), (bx - 16 * s, by + 18 * s)], fill=STEEL)

def earth_cut(d, cx, cy, r):
    """The Earth cut in half, layers to scale (the 40 km crust is drawn a few pixels thicker so it shows)."""
    dot(d, cx, cy, r, CRUST)
    for (nm, top, bot), col in zip(LAYERS[1:], (MANTLE, OUTER, INNER)):
        rr = r * (1 - top / R_KM); dot(d, cx, cy, rr, col)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(70, 140, 90), width=4)

def depth_y(cy, r, km): return cy - r + r * km / R_KM

def oven(d, x, y, s=1.0, glow=1.0):
    """A kitchen oven, top-left corner at (x, y), 240*s wide."""
    w, h = 240 * s, 220 * s
    d.rounded_rectangle([x, y, x + w, y + h], radius=int(14 * s), fill=(235, 238, 244), outline=INK, width=4)
    d.rectangle([x + 14 * s, y + 14 * s, x + w - 14 * s, y + 46 * s], fill=(205, 210, 220))
    for j in range(4): dot(d, x + (40 + j * 50) * s, y + 30 * s, 8 * s, INK)
    d.rounded_rectangle([x + 24 * s, y + 64 * s, x + w - 24 * s, y + h - 20 * s], radius=int(10 * s), fill=mix_c((60, 50, 50), (255, 140, 60), glow), outline=INK, width=3)
    d.rounded_rectangle([x + 60 * s, y + 120 * s, x + w - 60 * s, y + h - 40 * s], radius=int(8 * s), fill=(150, 90, 50))   # the cake

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "depth":
        ground(d)
        cx, cy, r = 400, 900, 370
        u = smooth((el - 0.2) / 1.4)
        earth_cut(d, cx, cy, r * (0.4 + 0.6 * u))
        if u > 0.95:
            ball(d, cx, cy - r - 12, 12)
            dashed(d, (cx, cy - r), (cx, cy), BALL, 5)
            for j, (txt, km) in enumerate((("crust: 40 km", 40), ("mantle", 2890), ("outer core", 5150), ("centre: 6,371 km", R_KM))):
                if el > 1.8 + 0.4 * j:
                    y = depth_y(cy, r, km) + (22 if j == 3 else 0)
                    d.line([(cx + 6, y), (790, y)], fill=INK, width=2)
                    tag(d, 800, y, txt, BALL if j == 3 else INK, 27, "lm")
            if el > 3.6: tag(d, W / 2, 1340, f"= {EVERESTS:.0f} Mount Everests on top of each other", INK, 32, "mm")
    elif key == "rate":
        gy, ppm = 640, 100.0                                      # 1 m = 100 px
        underground(d, gy)
        x0 = 480
        dep = MPD * smooth((el - 0.6) / 4.0)                       # one day of digging
        d.rectangle([x0, gy, x0 + HOLE_D * ppm, gy + 18 + dep * ppm], fill=SOIL_D)
        person(d, x0 + 34, gy + 18 + dep * ppm, 0.95, dig=el * 6)
        # the dirt pile on the surface, 5 m3 at the end of the day
        ph = 110 * min(1, dep / MPD)
        d.polygon([(700, gy + 2), (760 + ph * 1.4, gy + 2), (730 + ph * 0.7, gy - ph)], fill=SOIL_D)
        if dep > MPD * 0.3: tag(d, 860, gy - 150, f"{RATE_SOFT * dep / MPD:.1f} m³ dug", SOIL_D, 28, "mm")
        # a ruler on the left
        for m in range(0, 7):
            y = gy + 18 + m * ppm
            d.line([(400, y), (440, y)], fill=INK, width=3); label(d, 390, y, f"{m} m", INK, 26, "rm", "SemiBold")
        d.line([(440, gy + 18), (440, gy + 18 + 6.4 * ppm)], fill=INK, width=3)
        tag(d, x0 + 50, gy - 40, "1 m", INK, 26, "mm")
        tag(d, 820, gy + 18 + dep * ppm, f"day 1: {dep:.1f} m", BALL, 32, "lm")
    elif key == "kola":
        gy = 640; ppm = (1270 - gy) / 13000.0
        underground(d, gy)
        clock = KOLA_YRS * smooth((el - 0.3) / 4.2)
        for x, nm, dep, col, done in ((330, "you", min(KOLA_M, clock * 365.25 * MPD), BALL, clock >= KOLA_Y),
                                      (750, "Kola drill", KOLA_M * clock / KOLA_YRS, GREY, clock >= KOLA_YRS - 0.01)):
            d.rectangle([x - 8, gy + 18, x + 8, gy + 18 + dep * ppm], fill=col)
            if nm == "you": ball(d, x, gy - 14, 14)
            else:
                d.polygon([(x - 40, gy), (x + 40, gy), (x + 8, gy - 110), (x - 8, gy - 110)], outline=INK, fill=None, width=4)   # the derrick
                d.line([(x - 30, gy - 30), (x + 30, gy - 70)], fill=INK, width=3); d.line([(x + 30, gy - 30), (x - 30, gy - 70)], fill=INK, width=3)
            tag(d, x, gy - 150, nm, col, 30, "mm")
            if done: tag(d, x, gy + 18 + dep * ppm + 40, f"{KOLA_Y:.1f} years" if nm == "you" else f"{KOLA_YRS} years", col, 30, "mm")
        yk = gy + 18 + KOLA_M * ppm
        dashed(d, (120, yk), (960, yk), INK, 3)
        tag(d, 540, yk - 34, f"{KOLA_M:,.0f} m", INK, 28, "mm")
        for km in (0, 4, 8, 12):
            y = gy + 18 + km * 1000 * ppm
            label(d, 60, y, f"{km} km", INK, 24, "lm", "SemiBold")
        tag(d, W / 2, gy - 60 if clock < 0.5 else gy - 60, f"year {clock:4.1f}", INK, 32, "mm")
    elif key == "heat":
        gy = 640; ppm = (1270 - gy) / 13000.0
        d.rectangle([0, gy, W, gy + 18], fill=GROUND)
        u = smooth((el - 0.2) / 2.0)
        for y in range(gy + 18, H_PX, 6):                          # warmer with depth: 10 C at the top, 180 C at Kola
            f = min(1.0, (y - gy - 18) / (KOLA_M * ppm))
            d.rectangle([0, y, W, y + 6], fill=mix_c(SOIL, (230, 80, 40), f * u))
        x = 330; yk = gy + 18 + KOLA_M * ppm
        d.rectangle([x - 8, gy + 18, x + 8, yk], fill=SOIL_D)
        ball(d, x, gy - 14, 14)
        tag(d, x, yk - 70, f"{KOLA_EXPECT_C:.0f} °C expected", GREY, 28, "mm")
        if el > 1.6: tag(d, x, yk + 2, f"{KOLA_C:.0f} °C measured", BALL, 32, "mm")
        if el > 2.4:
            oven(d, 640, 820, 1.4, glow=smooth((el - 2.4) / 1.0))
            tag(d, 808, 790, f"oven: {KOLA_C:.0f} °C", BALL, 30, "mm")
        if el > 4.2:                                              # the rock creeps back in
            v = smooth((el - 4.2) / 1.5)
            d.polygon([(x - 8, yk - 140 * v), (x - 8 + 12 * v, yk - 70 * v), (x - 8, yk)], fill=(230, 80, 40))
            d.polygon([(x + 8, yk - 120 * v), (x + 8 - 12 * v, yk - 60 * v), (x + 8, yk)], fill=(230, 80, 40))
    elif key == "time":
        ground(d)
        cx, cy, r = 400, 900, 370
        earth_cut(d, cx, cy, r)
        yrs = YEARS * smooth((el - 0.4) / 4.6)
        km = R_KM * yrs / YEARS
        ball(d, cx, cy - r - 12, 12)
        d.line([(cx, cy - r), (cx, depth_y(cy, r, km))], fill=BALL, width=8)
        for j, ((nm, _, bot), txt) in enumerate(zip(LAYERS, ("crust", "mantle", "outer core", "centre"))):
            if yrs >= LAYER_Y[nm] - 0.5:
                y = depth_y(cy, r, bot) + (22 if j == 3 else 0)
                d.line([(cx + 6, y), (790, y)], fill=INK, width=2)
                tag(d, 800, y, f"{txt}: {LAYER_Y[nm]:,.0f} y", BALL if j == 3 else INK, 27, "lm")
        tag(d, W / 2, 1350, f"year {yrs:,.0f}", INK, 40, "mm")
    elif key == "twist":
        ground(d)
        cx, cy = 540, 880
        for j, (rr, col) in enumerate(((390, MANTLE), (300, OUTER), (210, INNER))):
            dot(d, cx, cy, rr * (0.6 + 0.4 * smooth((el - 0.1 * j) / 1.0)), col)
        bob = 18 * math.sin(el * 2.2)
        ball(d, cx, cy - 20 + bob, 46)
        tag(d, cx, cy + 90 + bob, "you, weightless", INK, 30, "mm")
        if el > 1.8:
            # thermometer bars: the centre against the Sun's surface
            x0, ppk = 150, 640 / 6500.0
            for yy, val, nm, col in ((1360, CORE_C, f"centre ≈ {round(CORE_C, -3):,.0f} °C", BALL), (1430, SUN_C, f"Sun's surface {SUN_C:,.0f} °C", (230, 150, 30))):
                v = val * smooth((el - 1.8) / 1.2)
                d.rounded_rectangle([x0, yy - 20, x0 + 640, yy + 20], radius=10, fill=(235, 238, 244))
                d.rounded_rectangle([x0, yy - 20, x0 + max(20, v * ppk), yy + 20], radius=10, fill=col)
                tag(d, x0 + 10, yy, nm, INK, 24, "lm")

def hook_scene(d, el):
    gy = 1000
    underground(d, gy)
    person(d, 470, gy, 1.2, dig=el * 6)
    u = smooth((el - 0.8) / 2.5)
    dashed(d, (520, gy + 30), (520, gy + 30 + 420 * u), BALL, 6)
    if u > 0.2:
        d.polygon([(500, gy + 30 + 420 * u), (540, gy + 30 + 420 * u), (520, gy + 66 + 420 * u)], fill=BALL)
    if u > 0.9: tag(d, 520, gy + 520, f"{R_KM:,.0f} km down", BALL, 40, "mm")

def outro_scene(d, el):
    ground(d)
    earth_cut(d, 870, GY + 140, 300)
    person(d, 360, GY, 1.2, dig=el * 5)

def chips(d, k, col):
    items = [STAGES[j][6] for j in range(k) if STAGES[j][6]][-3:]
    if items: d.text((W / 2, 405), "  ·  ".join(items), font=fit(d, "  ·  ".join(items), "SemiBold", 30, W - 80), fill=col, anchor="mm")

def card(d, k):
    (a, la), (b, lb) = STAGES[k][4]
    d.rounded_rectangle([90, 1500, W - 90, 1745], radius=40, fill=(255, 255, 255))
    for x, val, lab, col in ((W / 2 - 215, a, la, INK), (W / 2 + 215, b, lb, BALL)):
        d.text((x, 1560), val, font=fit(d, val, "ExtraBold", 62, 400), fill=col, anchor="mm")
        d.text((x, 1616), lab, font=fit(d, lab, "SemiBold", 30, 400), fill=GREY, anchor="mm")
    d.text((W / 2, 1693), STAGES[k][5], font=fit(d, STAGES[k][5], "SemiBold", 42, W - 240), fill=INK, anchor="mm")

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H_PX)); d = ImageDraw.Draw(im)
    bg(d)
    if kind == "hook":
        hook_scene(d, el)
        for j, part in enumerate(["dig to the centre", "of the Earth?"]):
            d.text((W / 2, 280 + j * 130), part, font=fit(d, part, "ExtraBold", 120, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, 545), "with a shovel", font=font("SemiBold", 50), fill=GREY, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        sky = Image.new("RGB", (W, TOP - 8)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2: card(d, k)
    else:
        outro_scene(d, el)
        for j, part in enumerate(["with a shovel:", f"{YEARS:,.0f} years", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 76, W - 80), fill=BALL if j == 1 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 960], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate((f"soft soil all the way: {RATE_SOFT:.1f} m³ a worker-day (ILO)",
                               f"a round shaft {HOLE_D:.0f} m across, dig every day",
                               "someone else hauls the dirt away",
                               f"in rock ({RATE_ROCK} m³ a day, ILO): {round(R1['years'], -3):,.0f} years",
                               f"Earth {R_KM:,.0f} km (NASA) · layers (USGS)",
                               f"Kola {KOLA_M:,.0f} m, {KOLA_C:.0f} °C (EarthDate, UT Austin)")):
            d.text((140, 597 + j * 60), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
        draw_subscribe(d, W, 1012, font)
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=INK, anchor="mm")
    d.rounded_rectangle([20, 1828, W - 20, 1882], radius=16, fill=(235, 240, 230))
    d.text((W / 2, 1855), ASSUME, font=fit(d, ASSUME, "Medium", 28, W - 60), fill=(30, 40, 30), anchor="mm")
    im.save(f"{D}/f/{i:05d}.jpg", quality=90)

def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))

def srt(lines_at, path):
    def ts(x):
        ms = int(round(x * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    open(path, "w").write("\n".join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{txt}\n" for i, (a, b, txt) in enumerate(lines_at)))

if __name__ == "__main__":
    os.makedirs(f"{D}/f", exist_ok=True)
    if not os.environ.get("KEEP") and not AUDIO_ONLY and "--frames" not in sys.argv and "--plan" not in sys.argv:
        [os.remove(f"{D}/f/{f}") for f in os.listdir(f"{D}/f")]  # KEEP=1: only draw missing frames
    lines = [("hook", HOOK)] + [(f"s{i}", st[3]) for i, st in enumerate(STAGES)] + [("outro", OUTRO)]
    t = 0.0; plan = []; voice = []; subs = []
    for key, text in lines:
        p = f"{D}/{key}.mp3"
        if not os.path.exists(p): say(text, VOICE[0], p, speed=VOICE[1])
        L = dur(p); start = t
        lead = 0.15 if key == "hook" else 0.4
        voice.append((p, t + lead))
        parts = [x for x in re.split(r"(?<=[.?:!])\s+", text) if x]
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        extra = {"hook": 0.8, "s1": 0.6, "s2": 0.6, "s4": 0.8, "s5": 1.0}.get(key, 0.4)   # time to see the numbers land
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--plan" in sys.argv: print([(round(a, 2), round(b, 2), c, k) for a, b, c, k in plan], round(total, 1)); sys.exit()
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    # one sound effect per step: whooshes and thuds only (mix.py refuses anything tonal)
    FX = {"depth": ("wind", 0.4), "rate": ("hit", 0.8), "kola": ("wind", 0.4), "heat": ("hit", 1.6),
          "time": ("wind", 0.4), "twist": ("hit", 0.3)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_dig_to_core.mp4", FPS)
    srt(subs, f"{D}/whatif_dig_to_core.srt")
    print("total", round(total, 1))
