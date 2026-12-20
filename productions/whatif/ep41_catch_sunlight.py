"""What If 41 (20 Dec): "What if we caught all the sunlight that hits Earth?" Above the air every square metre facing the
Sun gets 1,361 W (SORCE/TIM, Kopp & Lean 2011): 13.6 old 100 W bulbs. Earth shows the Sun a disc of pi R^2 = 127.5
million km2 (R 6,371 km, NASA): 1.74 x 10^17 W, 174,000 TW. You eat 2,000 kcal a day: 97 W, one bulb. Humanity used 592
EJ in 2024 (Energy Institute Statistical Review 2025): 18.8 TW, 2,300 W per person (8.16 billion, UN), 24x what we eat.
Sunlight is 9,250x all of it: a year of humanity's energy arrives in 57 minutes. The twist: you don't need it all.
Panels of 20% in a sunny desert (4.5 kWh/kWp a day, World Bank/Solargis "excellent") would need 500,000 km2: a square
707 km on a side, the size of Spain (505,990 km2, INE), 5% of the Sahara (9.2 million km2, Britannica).
Every number two ways in physics_sunlight.py (formulas | brute force: a sphere in 0.1-degree cells, minute steps).
The camera grows: a 1 m panel with bulbs, the Earth's disc in the sunlight, you with one bulb, each of us with 24 bulbs,
9,251 dots with one red one, a clock to 57 minutes, then an equal-area (sinusoidal) map of Europe and North Africa with
the square in the Sahara next to Spain; earlier answers stay as small chips under the title; light sky; the red ball is
you (and us). Map: Natural Earth 1:110m admin 0 countries (public domain) copied to D/ne110.geojson.
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep41_catch_sunlight.py"""
import json, math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_sunlight import (S, R, E_YEAR_EJ, PEOPLE, KCAL_DAY, YIELD_DAY, KWP_M2, SPAIN_KM2, SAHARA_KM2, method1, method2)

D = "/tmp/claude-0/whatif41"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
SUN, SUN_L, PANEL, SEA, SAND, LAND = (255, 196, 40), (255, 232, 140), (40, 70, 150), (150, 200, 245), (236, 206, 140), (176, 205, 140)
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area

M1, M2 = method1(), method2()
SUN_W, HUM_W, RATIO, MINUTES = M1["sun_w"], M1["human_w"], M1["ratio"], M1["minutes"]
FOOD_W, PP_W, PP_X = M1["food_w"], M1["per_person_w"], M1["person_food_x"]
AREA, SIDE, DISC = M1["area_km2"], M1["side_km"], M1["disc_km2"]
TW = SUN_W / 1e12

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("m2", f"{S:,.0f} W", "on every m² facing the Sun",
     "Above the air, each square metre facing the Sun gets thirteen hundred and sixty-one watts. Fourteen light bulbs.",
     ((f"{S:,.0f} W", "per m², above the air"), (f"{S / 100:.1f}", "old 100 W bulbs")), "1 m² of sunlight ≈ 14 bright bulbs", f"{S:,.0f} W per m²"),
    ("disc", f"{round(TW, -3):,.0f} TW", "hitting the whole Earth",
     "Earth catches a disc of sunlight of a hundred and twenty-seven million square kilometres: a hundred and seventy-four thousand terawatts.",
     ((f"{DISC / 1e6:.1f} M km²", "Earth's disc: π R²"), (f"{SUN_W / 1e17:.2f}×10¹⁷ W", "all of the sunlight")), f"R = {R / 1e3:,.0f} km (NASA) · nonstop, day and night", f"{round(TW, -3):,.0f} TW"),
    ("food", f"{FOOD_W:.0f} W", "what you run on",
     "Now you. Two thousand calories a day is about ninety-seven watts. You run on one light bulb.",
     ((f"{KCAL_DAY:,.0f} kcal", "a day (food label)"), (f"{FOOD_W:.0f} W", "day and night")), "you ≈ one 100 W light bulb", f"you: {FOOD_W:.0f} W"),
    ("human", f"{HUM_W / 1e12:.1f} TW", "all of humanity's energy",
     "All of humanity, cars, planes, factories, homes, uses about nineteen terawatts. Twenty-four times what we eat.",
     ((f"{E_YEAR_EJ:.0f} EJ", "a year (Energy Institute)"), (f"{round(PP_W, -2):,.0f} W", "per person")), f"each of us: {PP_X:.0f} bulbs, not one", f"us: {HUM_W / 1e12:.1f} TW"),
    ("ratio", f"{round(RATIO, -1):,.0f}×", "more sunlight than we use",
     "So the Sun gives Earth over nine thousand times what we use. All of us: one red dot.",
     ((f"{round(TW, -2):,.0f} TW", "sunlight"), (f"{HUM_W / 1e12:.1f} TW", "humanity")), f"{round(RATIO):,} dots: 1 red = everything we use", f"{round(RATIO, -1):,.0f}×"),
    ("hour", f"{MINUTES:.0f} min", "of sunlight = a year of ours",
     "Less than one hour of sunlight brings a whole year of humanity's energy. Fifty-seven minutes.",
     ((f"{MINUTES:.0f} min", "of sunlight on Earth"), ("1 year", "of all our energy")), "less than one hour", f"a year in {MINUTES:.0f} min"),
    ("twist", f"{SIDE:,.0f} km", "a square of solar panels",
     "The twist: we don't need all of it. Solar panels on a Sahara square seven hundred kilometres wide would match everything we use. The size of Spain.",
     ((f"{round(AREA, -4):,.0f} km²", "of 20% panels, sunny desert"), ("≈ Spain", f"{SPAIN_KM2:,.0f} km²")), f"only {M1['sahara_share']:.0%} of the Sahara", None),
]
HOOK = "What if we caught all the sunlight that hits Earth? Every ray."
OUTRO = "Assumptions: sunlight above the air, today's energy use, twenty percent panels in a sunny desert. Which what if next?"
ASSUME = f"thought experiment · {S:,.0f} W/m² above the air · {E_YEAR_EJ:.0f} EJ a year (2024) · 20% panels, {YIELD_DAY} kWh/kWp a day"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)

def bg(d):
    for y in range(0, H_PX, 4):
        a = y / H_PX; d.rectangle([0, y, W, y + 4], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
def ground(d, y=GY): d.rectangle([0, y, W, H_PX], fill=GROUND)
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

def person(d, x, y, s=1.0, col=INK, head=BALL):
    """A stick figure standing on y, 176*s px tall; the red ball (you) is the head."""
    w = lambda k: max(1, int(k * s))
    if head: ball(d, x, y - 150 * s, 26 * s)
    else: dot(d, x, y - 150 * s, 26 * s, col)
    d.line([(x, y - 124 * s), (x, y - 50 * s)], fill=col, width=w(10))
    d.line([(x, y - 50 * s), (x - 26 * s, y)], fill=col, width=w(10)); d.line([(x, y - 50 * s), (x + 26 * s, y)], fill=col, width=w(10))
    d.line([(x, y - 110 * s), (x - 38 * s, y - 70 * s)], fill=col, width=w(9)); d.line([(x, y - 110 * s), (x + 38 * s, y - 70 * s)], fill=col, width=w(9))

def bulb(d, x, y, s=1.0, lit=1.0):
    """A light bulb, glass centred on (x, y); `lit` 0..1 fills the glass from the bottom (a part of a bulb)."""
    r = 22 * s
    d.ellipse([x - r, y - r, x + r, y + r], fill=(235, 238, 245), outline=GREY, width=max(1, int(2 * s)))
    if lit >= 0.999: d.ellipse([x - r, y - r, x + r, y + r], fill=SUN, outline=(220, 150, 20), width=max(1, int(2 * s)))
    elif lit > 0.01:
        a = math.degrees(math.asin(max(-1.0, min(1.0, 1 - 2 * lit))))   # the fill line: everything below it is lit
        d.chord([x - r, y - r, x + r, y + r], a, 180 - a, fill=SUN)
    d.rectangle([x - 10 * s, y + r - 2, x + 10 * s, y + r + 14 * s], fill=GREY)
    for k in (5, 10): d.line([(x - 10 * s, y + r - 2 + k * s), (x + 10 * s, y + r - 2 + k * s)], fill=(200, 200, 205), width=max(1, int(2 * s)))

def sun(d, x, y, r, el=0.0):
    for k in range(12):
        a = k * math.pi / 6 + el * 0.3
        d.line([(x + math.cos(a) * r * 1.15, y + math.sin(a) * r * 1.15), (x + math.cos(a) * r * 1.5, y + math.sin(a) * r * 1.5)], fill=SUN, width=max(3, int(r / 10)))
    dot(d, x, y, r * 1.05, SUN_L); dot(d, x, y, r, SUN)

def earth(d, x, y, r):
    dot(d, x, y, r, (60, 130, 220))
    for (bx, by, br) in ((-0.35, -0.25, 0.32), (0.25, 0.1, 0.38), (-0.1, 0.45, 0.22), (0.45, -0.45, 0.18)):
        d.ellipse([x + (bx - br) * r, y + (by - br * 0.8) * r, x + (bx + br) * r, y + (by + br * 0.8) * r], fill=(90, 170, 90))

def dashed(d, p0, p1, col, width=3, dash=16):
    (x0, y0), (x1, y1) = p0, p1
    L = math.hypot(x1 - x0, y1 - y0); n = max(1, int(L / dash))
    for i in range(0, n, 2):
        a, b = i / n, min(1, (i + 1) / n)
        d.line([(lerp(x0, x1, a), lerp(y0, y1, a)), (lerp(x0, x1, b), lerp(y0, y1, b))], fill=col, width=width)

# the map for the twist: sinusoidal (equal-area) projection, so the square and Spain compare honestly
LON0, MAP_BOX = 12.0, (40, 520, 1040, 1390)       # central meridian; pixel box (x0, y0, x1, y1)
LAT_TOP, LAT_BOT, X_LEFT, X_RIGHT = 50.0, 10.0, -21.0, 25.0
def proj(lon, lat):
    x0, y0, x1, y1 = MAP_BOX
    sx = (lon - LON0) * math.cos(math.radians(lat))
    return (x0 + (sx - X_LEFT) / (X_RIGHT - X_LEFT) * (x1 - x0), y0 + (LAT_TOP - lat) / (LAT_TOP - LAT_BOT) * (y1 - y0))
_map = {}
def base_map():
    if "im" in _map: return _map["im"]
    x0, y0, x1, y1 = MAP_BOX
    im = Image.new("RGB", (W, H_PX), SEA); d = ImageDraw.Draw(im)
    feats = json.load(open(f"{D}/ne110.geojson"))["features"]
    for f in feats:
        g = f["geometry"]; name = f["properties"]["NAME"]
        polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
        col = (255, 205, 190) if name == "Spain" else SAND if name in ("Algeria", "Libya", "Niger", "Mali", "Mauritania", "Egypt", "Chad",
                                                                       "W. Sahara", "Sudan", "Tunisia", "Morocco") else LAND
        for poly in polys:
            ring = [proj(lo, la) for lo, la in poly[0]]
            if len(ring) > 2: d.polygon(ring, fill=col, outline=(120, 120, 110))
    # Spain once more on top with a red outline
    for f in feats:
        if f["properties"]["NAME"] != "Spain": continue
        g = f["geometry"]; polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
        for poly in polys: d.line([proj(lo, la) for lo, la in poly[0]], fill=BALL, width=4, joint="curve")
    mask = Image.new("L", (W, H_PX), 0); ImageDraw.Draw(mask).rounded_rectangle(MAP_BOX, radius=30, fill=255)
    _map["im"], _map["mask"] = im, mask
    return im

def scene(d, k, el, im):
    key = STAGES[k][0]
    if key == "m2":
        sun(d, 285, 610, 70, el)
        u = smooth((el - 0.2) / 1.5)
        px0, py0, side = 120, 800, 330                       # the 1 m x 1 m panel, the Sun straight above it
        for j in range(7):                                   # rays from the Sun down onto the panel
            xx = px0 + 25 + j * (side - 50) / 6
            dashed(d, (xx, 700), (xx, lerp(700, py0 - 6, u)), SUN, 4, 18)
        d.rectangle([px0, py0, px0 + side, py0 + side], fill=PANEL, outline=INK, width=4)
        for g in range(1, 4):
            d.line([(px0 + g * side / 4, py0), (px0 + g * side / 4, py0 + side)], fill=(120, 150, 210), width=2)
            d.line([(px0, py0 + g * side / 4), (px0 + side, py0 + g * side / 4)], fill=(120, 150, 210), width=2)
        tag(d, px0 + side / 2, py0 + side + 40, "1 m × 1 m", INK, 30, "mm")
        n = S / 100
        shown = n * smooth((el - 1.0) / 2.6)
        for j in range(14):
            bx, by = 560 + (j % 5) * 92, 840 + (j // 5) * 120
            if j < shown: bulb(d, bx, by, 1.4, min(1.0, shown - j))
        if shown > n - 0.05: tag(d, 744, 1250, f"{n:.1f} bulbs of 100 W", BALL, 32, "mm")
    elif key == "disc":
        ex, ey, r = 600, 930, 250
        u = smooth((el - 0.2) / 2.0)
        sun(d, 140, 590, 55, el)
        for j in range(-6, 7):                               # parallel rays from the left; they stop at the Earth
            yy = ey + j * r / 6.2
            xe = ex - math.sqrt(max(0, r * r - (yy - ey) ** 2))
            dashed(d, (40, yy), (lerp(40, xe, u), yy), SUN, 4, 18)
        d.polygon([(ex, ey - r), (W, ey - r), (W, ey + r), (ex, ey + r)], fill=(150, 175, 215))   # the shadow
        earth(d, ex, ey, r)
        d.pieslice([ex - r, ey - r, ex + r, ey + r], -90, 90, fill=(20, 50, 110))                 # the night side
        if el > 1.6:
            d.ellipse([ex - r * 0.18, ey - r, ex + r * 0.18, ey + r], outline=SUN, width=6)       # the disc seen edge-on
            tag(d, ex, ey + r + 50, f"the disc: π × {R / 1e3:,.0f}² km²", INK, 30, "mm")
        if el > 2.6: tag(d, ex, ey - r - 45, f"{SUN_W:.3g} W".replace("e+17", "×10¹⁷"), BALL, 34, "mm")
    elif key == "food":
        ground(d)
        person(d, 330, GY, 2.6)
        tag(d, 330, GY + 60, "you", INK, 30, "mm")
        u = smooth((el - 0.5) / 1.5)
        bulb(d, 760, 840, 3.2, u)
        if u > 0.95: tag(d, 760, 1050, f"{FOOD_W:.0f} W ≈ 100 W bulb", BALL, 32, "mm")
        # 2,000 kcal as a plate of 4 meals
        for j in range(4):
            if el > 0.3 + j * 0.3:
                dot(d, 620 + j * 95, 1210, 36, LIGHT); dot(d, 620 + j * 95, 1210, 22, (230, 160, 90))
        label(d, 760, 1268, f"{KCAL_DAY:,.0f} kcal a day", INK, 26, "mm", "SemiBold")
    elif key == "human":
        ground(d)
        person(d, 190, GY, 2.2)
        tag(d, 190, GY + 60, "each of us", INK, 30, "mm")
        n = PP_X
        shown = n * smooth((el - 0.4) / 3.0)
        for j in range(24):
            bx, by = 410 + (j % 6) * 105, 640 + (j // 6) * 140
            if j < shown: bulb(d, bx, by, 1.5, min(1.0, shown - j))
        if shown > n - 0.05:
            tag(d, 672, 1210, f"{round(PP_W, -2):,.0f} W = {n:.0f} bulbs", BALL, 32, "mm")
        label(d, W / 2, 545, f"× {PEOPLE / 1e9:.2f} billion people = {HUM_W / 1e12:.1f} TW", INK, 32, "mm", "SemiBold")
    elif key == "ratio":
        n = round(RATIO)                                     # all sunlight as 9,251 dots; 1 of them (red) is all we use
        cols = 97; rows = math.ceil(n / cols)
        sp = 9.4; x0 = (W - (cols - 1) * sp) / 2; y0 = 560
        m = int(n * smooth((el - 0.2) / 2.4))
        for i in range(1, m):
            x, y = x0 + (i % cols) * sp, y0 + (i // cols) * sp
            d.rectangle([x - 3.3, y - 3.3, x + 3.3, y + 3.3], fill=SUN)
        ball(d, x0, y0, 9)
        if el > 0.8:
            d.line([(x0 + 4, y0 + 8), (x0 + 60, y0 + 70)], fill=BALL, width=4)
            tag(d, x0 + 90, y0 + 95, "us", BALL, 34, "mm")
        if m >= n - 1: tag(d, W / 2 + 60, y0 - 34, f"all sunlight: {n:,} dots · 1 is red", INK, 28, "mm")
    elif key == "hour":
        cx, cy, r = 360, 900, 260
        u = smooth((el - 0.2) / 2.8)
        mins = MINUTES * u
        dot(d, cx, cy, r + 14, INK); dot(d, cx, cy, r, LIGHT)
        if mins > 0.2: d.pieslice([cx - r, cy - r, cx + r, cy + r], -90, -90 + 6 * mins, fill=SUN)
        for m_ in range(60):
            a = math.radians(-90 + 6 * m_); ln = 28 if m_ % 5 == 0 else 12
            d.line([(cx + math.cos(a) * (r - ln), cy + math.sin(a) * (r - ln)), (cx + math.cos(a) * (r - 4), cy + math.sin(a) * (r - 4))], fill=INK, width=4 if m_ % 5 == 0 else 2)
        a = math.radians(-90 + 6 * mins)
        d.line([(cx, cy), (cx + math.cos(a) * (r - 30), cy + math.sin(a) * (r - 30))], fill=BALL, width=8); dot(d, cx, cy, 12, BALL)
        tag(d, cx, cy + r + 55, f"{mins:.0f} min of sunlight", INK, 32, "mm")
        # a year of humanity's energy: a tall bar filling up
        bx, by0, by1 = 840, 640, 1170
        d.rounded_rectangle([bx - 60, by0, bx + 60, by1], radius=16, fill=(220, 224, 232), outline=INK, width=3)
        if u > 0.01: d.rounded_rectangle([bx - 56, by1 - (by1 - by0 - 4) * u, bx + 56, by1 - 4], radius=14, fill=BALL)
        label(d, bx, by0 - 70, "a year of", INK, 28, "mm", "SemiBold"); label(d, bx, by0 - 36, "humanity", INK, 28, "mm", "SemiBold")
        if u > 0.97: tag(d, bx, by1 + 55, "full", BALL, 30, "mm")
    elif key == "twist":
        base = base_map()
        im.paste(base, (0, 0), _map["mask"])
        x0, y0, x1, y1 = MAP_BOX
        d.rounded_rectangle(MAP_BOX, radius=30, outline=INK, width=3)
        u = smooth((el - 0.6) / 2.2)
        half = SIDE / 2 / 111.195 * u                        # degrees of latitude (and of sinusoidal x) for half the side
        if u > 0.01:
            cxp, cyp = proj(LON0, 25.0)
            ppd = (x1 - x0) / (X_RIGHT - X_LEFT)             # px per degree, the same in x and y on this map
            d.rectangle([cxp - half * ppd, cyp - half * ppd, cxp + half * ppd, cyp + half * ppd], fill=PANEL, outline=INK, width=3)
            if u > 0.95:
                tag(d, cxp, cyp + half * ppd + 36, f"{SIDE:,.0f} × {SIDE:,.0f} km of panels", INK, 30, "mm")
        sx, sy = proj(-3.5, 40.2)
        tag(d, sx + 10, sy - 6, "Spain", BALL, 30, "mm")
        tx, ty = proj(9, 32.5)
        if el > 0.5: label(d, tx + 60, ty, "SAHARA", (150, 110, 50), 34, "mm", "ExtraBold")
        label(d, (x0 + x1) / 2, y1 + 30, "equal-area map · Natural Earth", GREY, 22, "mm", "SemiBold")

def hook_scene(d, el):
    ex, ey, r = 700, 1010, 230
    sun(d, 200, 720, 110, el)
    u = smooth((el - 0.1) / 2.0)
    for j in range(-5, 6):
        yy = ey + j * r / 5.2
        xe = ex - math.sqrt(max(0, r * r - (yy - ey) ** 2))
        dashed(d, (320, lerp(720, yy, 0.6)), (lerp(320, xe, u), lerp(lerp(720, yy, 0.6), yy, u)), SUN, 4, 18)
    earth(d, ex, ey, r)
    d.pieslice([ex - r, ey - r, ex + r, ey + r], -90, 90, fill=(20, 50, 110))

def outro_scene(d, el):
    ground(d)
    sun(d, 880, 1060, 70, el)
    person(d, 230, GY, 1.4)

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
        for j, part in enumerate(["caught all", "the sunlight?"]):
            d.text((W / 2, 300 + j * 130), part, font=fit(d, part, "ExtraBold", 130, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, 1400), "every ray that hits Earth", font=font("SemiBold", 46), fill=INK, anchor="mm")
    elif kind == "stage":
        scene(d, k, el, im)
        sky = Image.new("RGB", (W, TOP - 8)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2: card(d, k)
    else:
        outro_scene(d, el)
        for j, part in enumerate(["a year of energy:", f"{MINUTES:.0f} minutes", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 76, W - 80), fill=BALL if j == 1 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 900], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate((f"sunlight above the air: {S:,.0f} W/m² (NASA SORCE)",
                               f"Earth's radius {R / 1e3:,.0f} km (NASA): disc π R²",
                               f"all energy: {E_YEAR_EJ:.0f} EJ in 2024 (Energy Institute)",
                               f"you: {KCAL_DAY:,.0f} kcal a day · {PEOPLE / 1e9:.2f} bn people (UN)",
                               f"20% panels, {YIELD_DAY} kWh/kWp a day (World Bank)")):
            d.text((140, 597 + j * 62), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=INK, anchor="mm")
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
        extra = {"s1": 0.6, "s4": 0.6, "s5": 0.6, "s6": 1.0}.get(key, 0.35)   # time to see the numbers land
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
    FX = {"m2": ("wind", 0.4), "disc": ("wind", 0.4), "food": ("hit", 1.6), "human": ("wind", 0.4),
          "ratio": ("hit", 2.6), "hour": ("wind", 0.4), "twist": ("hit", 2.8)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_catch_sunlight.mp4", FPS)
    srt(subs, f"{D}/whatif_catch_sunlight.srt")
    print("total", round(total, 1))
