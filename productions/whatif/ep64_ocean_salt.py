"""What If 64 (25 Dec): "What if the oceans vanished and left only their salt?" 1.335 billion km3 of water (NOAA) go,
the salt stays: 35 g in every kilogram of seawater (NOAA), about 4.8e19 kg, almost 6 billion kg for every person
(8.2 billion, UN). As one block of rock salt (2,165 kg/m3, CRC): a cube about 280 km on a side, 32 Everests tall. Left
where it falls: a crust 61 m thick on the dry sea floor (361 million km2), a 20-storey building. The answer, at the end:
shovelled onto the land (149 million km2) it buries every continent about 150 m deep (148 m; USGS: "more than 500
feet"), the Statue of Liberty torch and all, although salt was under 2% of an ocean 3.7 km deep.
Not What If 28 (drinking the ocean), 44 (all water in one ball) or 17 (the ice melts): here the water goes and the
salt is what we measure. Every number two ways in physics_ocean_salt.py (from the volume | from the mean depth).
Light sky; the sea drains to a sand floor; earlier answers stay as chips under the title; the red ball is a beach ball.
Test arm: hook=vraag; topic=verdwijnt; end=volgende (60-70 s; first sentence and title are the question).
Hook (5 candidates, picked the first: the whole question in one breath, the everyday thing (salt) against the ocean):
  1 "What if the oceans vanished and left only their salt?"      <- picked (also the YouTube title)
  2 "What if all the ocean's water vanished, but the salt stayed?"
  3 "What if you took the water out of the sea and kept the salt?"
  4 "What if the sea dried up overnight: how much salt is left?"
  5 "What if only the ocean's salt was left behind?"
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep64_ocean_salt.py"""
import json, math, os, random, re, subprocess, sys, urllib.request
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY, with_subscribe, draw_subscribe  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_ocean_salt import (OCEAN_VOL, OCEAN_AREA, LAND_AREA, OCEAN_DEPTH, SALINITY, SALT_KG, SALT_M3, FLOOR_M, LAND_M,
                                CUBE_KM, PER_PERSON, EVEREST, LIBERTY, STOREY, BURJ, ISS_KM, USGS_M, check)

D = "/tmp/claude-0/whatif64"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT = (90, 95, 110), (250, 250, 252)
WATER, WATER_D, SAND, SAND_D, SALT, SALT_S = (70, 140, 220), (40, 100, 190), (214, 190, 140), (186, 160, 112), (252, 252, 255), (214, 222, 236)
STEEL, ROCK, SNOW, COPPER = (120, 130, 150), (130, 125, 135), (245, 248, 252), (95, 165, 150)
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area

check()                                  # both methods agree (asserts)
VOL_BKM3 = OCEAN_VOL / 1e18              # billion km3
SALT_E19 = SALT_KG / 1e19
PP_B = PER_PERSON / 1e9
CUBE = round(CUBE_KM, -1)                # 280 km
EV_X = CUBE_KM * 1000 / EVEREST
STOREYS = round(FLOOR_M / STOREY)

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("water", f"{VOL_BKM3:.3f} billion km³", "of water: gone",
     "One point three billion cubic kilometres of water, gone. On average, the sea was three point seven kilometres deep. "
     "Almost four and a half Burj Khalifas.",
     ((f"{OCEAN_DEPTH:,.0f} m", "mean depth of the sea"), (f"{OCEAN_DEPTH / BURJ:.1f}×", f"Burj Khalifa ({BURJ:.0f} m)")),
     f"the sea covered {OCEAN_AREA / 1e12:.0f} million km²", f"water: {VOL_BKM3:.3f} billion km³"),
    ("salt", f"{SALT_E19:.1f} × 10¹⁹ kg", "of salt stays behind",
     "But the salt stays. Every kilogram of seawater held thirty-five grams of it. Together: forty-eight million trillion kilograms. "
     "Almost six billion kilograms for every person on Earth.",
     ((f"{SALINITY * 1000:.0f} g", "salt per kg of seawater"), (f"{PP_B:.1f} billion kg", "for every person")),
     f"{SALINITY * 100:.1f}% of seawater's weight is salt", f"salt: {SALT_E19:.1f} × 10¹⁹ kg"),
    ("cube", f"{CUBE:.0f} km", "one cube of rock salt",
     "Press it into one block of rock salt. Each side: two hundred and eighty kilometres. About thirty-two Mount Everests tall.",
     ((f"{CUBE:.0f} km", "each side"), (f"{EV_X:.0f}×", "Mount Everest")),
     f"{SALT_M3 / 1e15:.0f} million km³ of solid salt", f"cube: {CUBE:.0f} km"),
    ("floor", f"{FLOOR_M:.0f} m", "of salt on the dry sea floor",
     "Left where it fell, it covers the dry sea floor in a white crust, sixty-one metres thick. As tall as a twenty-storey building.",
     ((f"{FLOOR_M:.0f} m", "salt crust"), (f"{STOREYS} storeys", f"at about {STOREY:.0f} m each")),
     "white from coast to coast", f"sea floor: {FLOOR_M:.0f} m"),
    ("land", "≈150 m", "of salt on every continent",
     "Now the twist. Salt was under two percent of that deep sea. Yet shovel it onto the land, and every continent lies under "
     "about a hundred and fifty metres of salt. Deep enough to bury the Statue of Liberty, torch and all.",
     ((f"{LAND_M:.0f} m", "on all the land"), (f"{LIBERTY:.0f} m", "Statue of Liberty")),
     f"USGS: “more than 500 feet” ({USGS_M:.0f} m)", None),
]
HOOK = "What if the oceans vanished and left only their salt?"
OUTRO = with_subscribe("Assumptions: solid rock salt, spread perfectly evenly. Which what if next?")
ASSUME = "thought experiment · all dissolved salt as solid rock salt, spread evenly · ≈ = estimate"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def mixc(c1, c2, u): return tuple(int(c1[i] * (1 - u) + c2[i] * u) for i in range(3))
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)

def bg(d):
    for y in range(0, H_PX, 4): d.rectangle([0, y, W, y + 4], fill=mixc(SKY1, SKY2, y / H_PX))
def ground(d, col=GROUND, y=GY): d.rectangle([0, y, W, H_PX], fill=col)
def dot(d, x, y, r, col): d.ellipse([x - r, y - r, x + r, y + r], fill=col)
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

def ball(d, x, y, r):
    """The red ball: a beach ball."""
    dot(d, x, y, r, BALL)
    d.pieslice([x - r, y - r, x + r, y + r], 250, 290, fill=LIGHT); d.pieslice([x - r, y - r, x + r, y + r], 70, 110, fill=LIGHT)
    dot(d, x, y, r * 0.16, LIGHT)

def waves(d, y, el, col=LIGHT):
    for x in range(-40, W + 40, 120):
        xx = x + 30 * math.sin(el * 1.5 + x * 0.01)
        d.arc([xx, y - 10, xx + 70, y + 14], 200, 340, fill=col, width=4)

def person(d, x, yb, h, col=INK):
    hr = h * 0.11; w = max(3, int(h * 0.07))
    dot(d, x, yb - h + hr, hr, col)
    d.line([(x, yb - h + 2 * hr), (x, yb - h * 0.45)], fill=col, width=w)
    d.line([(x, yb - h * 0.45), (x - h * 0.14, yb)], fill=col, width=w); d.line([(x, yb - h * 0.45), (x + h * 0.14, yb)], fill=col, width=w)
    d.line([(x - h * 0.2, yb - h * 0.55), (x, yb - h * 0.72), (x + h * 0.2, yb - h * 0.55)], fill=col, width=w)

def burj(d, x, yb, h, col=STEEL):
    """A stepped spire, base at yb, height h px."""
    for a, b, hw in ((0, 0.35, 0.11), (0.35, 0.6, 0.075), (0.6, 0.82, 0.04), (0.82, 1.0, 0.012)):
        d.rectangle([x - h * hw, yb - h * b, x + h * hw, yb - h * a], fill=col)

def tower(d, x, yb, w, h, floors, col=STEEL):
    d.rectangle([x - w / 2, yb - h, x + w / 2, yb], fill=col)
    fh = h / floors
    for f in range(floors):
        y = yb - (f + 0.5) * fh
        for j in range(4):
            wx = x - w / 2 + w * (j + 0.5) / 4
            d.rectangle([wx - w * 0.07, y - fh * 0.25, wx + w * 0.07, y + fh * 0.25], fill=(215, 228, 245))

def liberty(d, x, yb, h, col=COPPER):
    """Statue of Liberty silhouette: pedestal (about half) and the figure with the raised torch; h = ground to torch."""
    p = h * 0.5
    d.polygon([(x - h * 0.16, yb), (x + h * 0.16, yb), (x + h * 0.1, yb - p), (x - h * 0.1, yb - p)], fill=(170, 160, 150))
    d.polygon([(x - h * 0.085, yb - p), (x + h * 0.085, yb - p), (x + h * 0.045, yb - h * 0.83), (x - h * 0.045, yb - h * 0.83)], fill=col)
    dot(d, x, yb - h * 0.86, h * 0.04, col)
    for a in range(-60, 61, 30):
        r = math.radians(a - 90)
        d.line([(x, yb - h * 0.87), (x + h * 0.075 * math.cos(r), yb - h * 0.87 + h * 0.075 * math.sin(r))], fill=col, width=3)
    d.line([(x + h * 0.03, yb - h * 0.8), (x + h * 0.1, yb - h * 0.97)], fill=col, width=max(4, int(h * 0.03)))
    dot(d, x + h * 0.1, yb - h * 0.985, h * 0.022, (255, 200, 60))

def scene(im, d, k, el, L):
    key = STAGES[k][0]
    if key == "water":
        y0 = 600; ppm = (GY - y0) / OCEAN_DEPTH
        u = smooth((el - 1.0) / (L * 0.55))
        surf = lerp(y0, GY, u)
        if u < 0.999:
            d.rectangle([0, surf, W, GY], fill=WATER)
            d.rectangle([0, max(surf, y0 + 330), W, GY], fill=WATER_D)
            waves(d, surf + 14, el)
        ground(d, SAND)
        d.polygon([(0, y0 - 6), (120, y0 - 6), (210, GY), (0, GY)], fill=SAND_D); d.rectangle([0, y0 - 22, 120, y0 - 6], fill=GROUND)
        bx = 800; bh = BURJ * ppm
        n = OCEAN_DEPTH / BURJ
        for j in range(int(n) + 1):
            part = min(1, n - j)
            if part >= 1: burj(d, bx, GY - j * bh, bh, STEEL if j % 2 == 0 else (150, 160, 180))
            else:
                d.rectangle([bx - bh * 0.11, GY - (j + part) * bh, bx + bh * 0.11, GY - j * bh], fill=STEEL)
        tag(d, bx, y0 - 46, f"{n:.1f} × Burj Khalifa", INK, 28, "mm")
        ax = 420
        d.line([(ax, y0), (ax, GY)], fill=INK, width=4)
        for yy, s in ((y0, 1), (GY, -1)): d.polygon([(ax, yy), (ax - 12, yy + 22 * s), (ax + 12, yy + 22 * s)], fill=INK)
        tag(d, ax, (y0 + GY) / 2, f"{OCEAN_DEPTH:,.0f} m", INK, 34, "mm")
        dashed(d, (120, y0), (W, y0), LIGHT if u < 0.2 else GREY, 3)
        tag(d, 250, y0 - 46, "sea level", INK, 26, "mm")
        ball(d, 620, surf - 26, 30)
    elif key == "salt":
        ground(d, SAND)
        # a 1 kg block of seawater -> its 35 g of salt
        gx, gw, gh = 250, 260, 300; gb = 1010
        d.rectangle([gx - gw / 2, gb - gh, gx + gw / 2, gb], outline=INK, width=5)
        u = smooth((el - 0.8) / 1.6)
        lvl = gh * 0.86 * (1 - u)
        if lvl > 4: d.rectangle([gx - gw / 2 + 5, gb - lvl, gx + gw / 2 - 5, gb - 4], fill=WATER)
        sh = gh * 0.86 * SALINITY                              # 3.5% of the height (by weight)
        d.rectangle([gx - gw / 2 + 5, gb - 4 - max(4, sh), gx + gw / 2 - 5, gb - 4], fill=SALT)
        tag(d, gx, gb - gh - 40, "1 kg of seawater", INK, 28, "mm")
        if u > 0.6: tag(d, gx, gb + 44, "35 g of salt left", BALL, 28, "mm")
        # the bar: 3.5% by weight
        bx0, bx1, by = 90, 990, 1180
        d.rounded_rectangle([bx0, by - 26, bx1, by + 26], radius=12, fill=WATER)
        d.rounded_rectangle([bx0, by - 26, bx0 + (bx1 - bx0) * SALINITY, by + 26], radius=6, fill=SALT)
        label(d, bx0 + 60, by, "salt 3.5%", LIGHT, 28, "lm"); label(d, bx1 - 20, by, "water 96.5%", LIGHT, 28, "rm")
        # per person: a mountain of salt behind one person
        v = smooth((el - L * 0.6) / 1.2)
        if v > 0:
            mx, mb = 740, 1090; mh = 400 * v
            d.polygon([(mx - mh * 0.75, mb), (mx, mb - mh), (mx + mh * 0.75, mb)], fill=SALT)
            d.polygon([(mx, mb - mh), (mx + mh * 0.75, mb), (mx + mh * 0.2, mb)], fill=SALT_S)
            person(d, mx - 250, mb, 70, INK)
            if v > 0.9: tag(d, mx, mb - mh - 44, f"{PP_B:.1f} billion kg each", INK, 30, "mm")
    elif key == "cube":
        ground(d)
        ppk = 1.72; u = smooth((el - 0.4) / 2.2)
        s = CUBE_KM * ppk * u; cx = 440
        if s > 4:
            o = s * 0.16
            d.polygon([(cx - s / 2, GY - s), (cx - s / 2 + o, GY - s - o), (cx + s / 2 + o, GY - s - o), (cx + s / 2, GY - s)], fill=(236, 240, 250))
            d.polygon([(cx + s / 2, GY - s), (cx + s / 2 + o, GY - s - o), (cx + s / 2 + o, GY - o), (cx + s / 2, GY)], fill=SALT_S)
            d.rectangle([cx - s / 2, GY - s, cx + s / 2, GY], fill=SALT)
        if u > 0.97:
            label(d, cx, GY - s / 2, f"{CUBE:.0f} km", INK, 76, "mm", "ExtraBold")
            label(d, cx, GY - s / 2 + 70, "of salt", GREY, 36, "mm", "SemiBold")
        yi = GY - ISS_KM * ppk
        dashed(d, (40, yi), (W - 40, yi), GREY, 3)
        tag(d, 770, yi - 38, f"space station: ≈{ISS_KM:.0f} km up", INK, 26, "mm")
        ex, eh = 900, EVEREST / 1000 * ppk
        d.polygon([(ex - 26, GY), (ex, GY - eh), (ex + 26, GY)], fill=ROCK)
        tag(d, ex, GY - eh - 44, "Everest 8.85 km", INK, 26, "mm")
        d.line([(ex, GY - eh - 20), (ex, GY - eh - 4)], fill=INK, width=3)
    elif key == "floor":
        ground(d, SAND)
        ppm = 5.0; u = smooth((el - 0.5) / 2.2)
        h = FLOOR_M * ppm * u
        d.polygon([(0, 700), (60, 700), (130, GY), (0, GY)], fill=SAND_D)
        tower(d, 830, GY, 170, STOREYS * STOREY * ppm, STOREYS)
        tag(d, 830, GY - STOREYS * STOREY * ppm - 44, f"{STOREYS} storeys: {STOREYS * STOREY:.0f} m", INK, 28, "mm")
        if h > 2:
            d.rectangle([0, GY - h, 690, GY], fill=SALT)
            d.polygon([(690, GY - h), (720, GY), (690, GY)], fill=SALT_S)
            for j in range(1, 6): d.line([(0, GY - h * j / 6), (690, GY - h * j / 6)], fill=(236, 240, 248), width=2)
            ball(d, 200, GY - h - 28, 28)
        if u > 0.9:
            ax = 560
            d.line([(ax, GY - h), (ax, GY)], fill=INK, width=4)
            for yy, s in ((GY - h, 1), (GY, -1)): d.polygon([(ax, yy), (ax - 12, yy + 22 * s), (ax + 12, yy + 22 * s)], fill=INK)
            label(d, 330, GY - h / 2, f"{FLOOR_M:.0f} m of salt", INK, 54, "mm", "ExtraBold")
        tag(d, 345, GY + 46, "the dry sea floor", INK, 26, "mm")
    elif key == "land":
        ground(d)
        ppm = 4.4; u = smooth((el - 3.0) / (L * 0.45))
        lx, tx = 300, 790
        liberty(d, lx, GY, LIBERTY * ppm)
        tower(d, tx, GY, 190, USGS_M * ppm, 40)
        h = LAND_M * ppm * u
        if h > 2:
            y = int(GY - h)
            reg = im.crop((0, y, W, GY)); im.paste(Image.blend(reg, Image.new("RGB", reg.size, SALT), 0.7), (0, y))
            d.line([(0, y), (W, y)], fill=LIGHT, width=6)
            ball(d, 540, y - 28, 28)
            tag(d, 540, y + 50, f"salt: {LAND_M * u:.0f} m", INK, 36, "mm")
        tag(d, lx, GY - LIBERTY * ppm - 50, f"Statue of Liberty {LIBERTY:.0f} m", INK, 26, "mm") if u < 0.55 else tag(d, lx, GY - 200, f"Statue of Liberty {LIBERTY:.0f} m: buried", INK, 26, "mm")
        tag(d, tx, GY - USGS_M * ppm - 44, "40-storey office (USGS)", INK, 26, "mm")

def hook_scene(d, el):
    y0 = 900
    u = smooth((el - 1.2) / 1.6)
    surf = lerp(y0, GY, u)
    if u < 0.999:
        d.rectangle([0, surf, W, GY], fill=WATER); waves(d, surf + 14, el)
    ground(d, SAND)
    h = 60 * u
    if h > 1: d.rectangle([0, GY - h, W, GY], fill=SALT)
    ball(d, 540, min(surf, GY - h) - 46, 50)
    dot(d, 880, 700, 64, (255, 220, 90))

def outro_scene(d, el):
    ground(d, SAND); d.rectangle([0, GY - 60, W, GY], fill=SALT)
    ball(d, 540, GY - 106, 46)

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
    kind, k = seg[2], seg[3]; el = t - seg[0]; L = seg[1] - seg[0]
    im = Image.new("RGB", (W, H_PX)); d = ImageDraw.Draw(im)
    bg(d)
    if kind == "hook":
        hook_scene(d, el)
        for j, part in enumerate(["the oceans vanish", "and leave their salt?"]):
            d.text((W / 2, 260 + j * 130), part, font=fit(d, part, "ExtraBold", 120, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, 520), "all the water gone, every grain stays", font=font("SemiBold", 46), fill=GREY, anchor="mm")
    elif kind == "stage":
        scene(im, d, k, el, L)
        sky = Image.new("RGB", (W, TOP - 8)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, (70, 80, 100))
        if el > 1.2: card(d, k)
    else:
        outro_scene(d, el)
        for j, part in enumerate([f"sea floor: {FLOOR_M:.0f} m of salt", "on the land: ≈150 m", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 76, W - 80), fill=BALL if j == 1 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 1060], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate((f"ocean {VOL_BKM3:.3f} billion km³, mean depth {OCEAN_DEPTH:,.0f} m (NOAA)",
                               "salinity 35 g per kg of seawater (NOAA)",
                               "all of it as solid rock salt, 2,165 kg/m³ (CRC)",
                               f"sea {OCEAN_AREA / 1e12:.0f}, land {LAND_AREA / 1e12:.0f} million km² (NASA)",
                               f"{PEOPLE_B} billion people (UN 2024)",
                               "spread perfectly evenly: an estimate")):
            d.text((140, 590 + j * 56), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
        draw_subscribe(d, W, 1000, font)
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=INK, anchor="mm")
    d.text((W / 2, 1855), ASSUME, font=fit(d, ASSUME, "Medium", 28, W - 60), fill=(30, 40, 30), anchor="mm")
    im.save(f"{D}/f/{i:05d}.jpg", quality=90)
PEOPLE_B = "8.2"

def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))

def srt(lines_at, path):
    def ts(x):
        ms = int(round(x * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    open(path, "w").write("\n".join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{txt}\n" for i, (a, b, txt) in enumerate(lines_at)))

def music(path):
    if os.path.exists(path): return
    req = urllib.request.Request("https://ai-workflow-production-4c95.up.railway.app/api/stock/music",
                                 data=json.dumps({"tag": "ambient", "count": 1}).encode(), headers={"Content-Type": "application/json"})
    m = json.load(urllib.request.urlopen(req, timeout=60))
    m = m[0] if isinstance(m, list) else (m.get("tracks") or m.get("items") or [m])[0]
    urllib.request.urlretrieve(m["url"], path)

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
        extra = {"s1": 0.7, "s2": 0.7, "s3": 0.7, "s4": 1.0}.get(key, 0.5)   # time to see the numbers land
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
    FX = {"water": ("wind", 0.4), "salt": ("wind", 0.4), "cube": ("hit", 0.5), "floor": ("wind", 0.4), "land": ("hit", 0.5)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_ocean_salt.mp4", FPS)
    srt(subs, f"{D}/whatif_ocean_salt.srt")
    print("total", round(total, 1))
