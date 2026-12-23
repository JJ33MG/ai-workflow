"""What If 54 (23 Dec): "What if all the air on Earth disappeared?" 5.15 quadrillion tonnes of air (Trenberth & Smith
2005: 5.1480e18 kg; 985.5 hPa x Earth's area / g gives 5.13e18 kg) are gone: 10.3 t above every square metre at sea level,
as heavy as 10.3 m of water. The sky turns black at noon (blue sky is sunlight scattered by air) and the Sun hits about
36% harder (1,361 W/m2 above the air, IAU; about 1,000 W/m2 on the ground, ASTM G173); sound has nothing to travel
through. Water boils at body temperature: its vapour pressure at 37 C is 6.3 kPa (IAPWS | NIST Antoine), the Armstrong
limit, 19.2 km up in the US Standard Atmosphere (2.2x Everest), now on the ground. About 10 s of useful consciousness
(NASA SP-3006: 9-11 s in vacuum; FAA AC 61-107B: 9-12 s at 50,000 ft). The twist: Earth builds a new sky out of its
oceans: at 15 C they boil until their steam presses 1.7 kPa, about 24 cm of ocean (1/15,000), and that steam air is 59
times thinner than today's: far too thin to breathe.
Not What If 7 (Sun gone) or 10 (Moon gone): this time the thing that disappears is the one around us.
Every number two ways in physics_air_gone.py. The sky itself goes from blue to black as the air leaves; light sky and
green ground before that; earlier answers stay as small chips under the title; the red ball is a party balloon.
Hook (5 candidates, picked the first: short, concrete, the whole question in one breath; test arm hook=vraag):
  1 "What if all the air on Earth disappeared?"      <- picked (also the YouTube title)
  2 "Every bit of air on Earth vanishes. You have ten seconds."
  3 "Delete Earth's air. What happens first?"
  4 "The sky goes black and water boils. What if the air vanished?"
  5 "What if the air vanished right now?"
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep54_air_gone.py"""
import json, math, os, random, re, subprocess, sys, urllib.request
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY, with_subscribe, draw_subscribe  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_air_gone import (MASS_T, COLUMN_T, TSI, GROUND_SUN_ASTM, BRIGHTER, P_BODY, ARM1, EVEREST, P_SEA, D1, F1,
                              THINNER, check)

D = "/tmp/claude-0/whatif54"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
SPACE1, SPACE2 = (4, 6, 16), (22, 26, 48)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
WATER, WATER_D, STEAM, ROCK, SNOW = (70, 140, 220), (40, 100, 190), (225, 232, 245), (130, 125, 135), (245, 248, 252)
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area

check()                                  # both methods agree (asserts)
QUAD = MASS_T / 1e15
ARM_KM = ARM1 / 1000

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("mass", f"{QUAD:.2f} quadrillion t", "of air: gone",
     "Five quadrillion tonnes of air, gone. That's ten tonnes above every square metre. As heavy as ten metres of water.",
     ((f"{COLUMN_T:.1f} t", "air above each m²"), (f"{COLUMN_T:.1f} m", "of water: same weight")),
     "10 m of water presses as hard as all the air", f"air: {QUAD:.2f} quadrillion t"),
    ("sky", "a black sky", f"the Sun hits {BRIGHTER * 100:.0f}% harder",
     "First, the sky turns black, even at noon. Blue sky is just sunlight bouncing off air. The Sun hits about a third harder. "
     "And silence. Sound has nothing left to travel through.",
     ((f"{GROUND_SUN_ASTM:,.0f} W/m²", "sunlight now"), (f"{TSI:,.0f} W/m²", "with no air")),
     "no air, no sound: total silence", "sky: black"),
    ("boil", "37 °C", "water boils at body heat",
     "Then water boils at body temperature. Below six point three kilopascals, water boils at thirty-seven degrees. "
     "Pilots call it the Armstrong limit: nineteen kilometres up, twice as high as Everest. Now it's on the ground.",
     ((f"{P_BODY / 1000:.1f} kPa", "water boils at 37 °C"), ("0 kPa", "with no air")),
     f"Armstrong limit: {ARM_KM:.1f} km, {ARM1 / EVEREST:.1f}× Everest", "water boils at 37 °C"),
    ("awake", "≈10 s", "of useful consciousness",
     "Without a space suit, you'd have about ten seconds of useful consciousness.",
     (("9–11 s", "NASA, in vacuum"), ("9–12 s", "FAA, 50,000 ft")),
     "why astronauts wear pressure suits", "≈10 s awake"),
    ("ocean", f"≈{D1 * 100:.0f} cm", "of ocean boils away",
     "But Earth fights back. The oceans boil, and their steam builds a new sky. After about twenty-four centimetres, they stop. "
     "One fifteen-thousandth of the ocean. The new air: sixty times thinner. Far too thin to breathe.",
     ((f"1/{round(1 / F1, -3):,.0f}", "of the ocean"), (f"{THINNER:.0f}×", "thinner new air")),
     "less than a 30 cm school ruler", None),
]
HOOK = "What if all the air on Earth disappeared?"
OUTRO = with_subscribe("Assumptions: all the air gone at once, oceans at fifteen degrees, no ice. Which what if next?")
ASSUME = "thought experiment · all air removed at once · oceans at 15 °C (NASA mean), no ice · ≈ = estimate"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def mixc(c1, c2, u): return tuple(int(c1[i] * (1 - u) + c2[i] * u) for i in range(3))
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)

random.seed(54)
STARS = [(random.uniform(20, W - 20), random.uniform(20, GY - 40), random.choice((1.5, 2, 2.5, 3))) for _ in range(140)]
AIRDOTS = [(random.uniform(0, W), random.uniform(TOP, GY - 10), random.uniform(0, 6.3)) for _ in range(60)]

def bg(d, dark):
    for y in range(0, H_PX, 4):
        a = y / H_PX
        c = mixc(mixc(SKY1, SKY2, a), mixc(SPACE1, SPACE2, a), dark)
        d.rectangle([0, y, W, y + 4], fill=c)
    if dark > 0.25:
        u = smooth((dark - 0.25) / 0.6)
        for x, y, r in STARS:
            dot(d, x, y, r, mixc(mixc(SKY1, SKY2, y / H_PX), (255, 255, 255), u * 0.95) if dark < 1 else (240, 242, 255))
def ground(d, y=GY): d.rectangle([0, y, W, H_PX], fill=GROUND)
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

def person(d, x, yb, h, col=INK, balloon=None):
    """A simple standing figure, feet at (x, yb), height h px; balloon = (dx, dy, r) for the red party balloon."""
    hr = h * 0.11; w = max(3, int(h * 0.07))
    dot(d, x, yb - h + hr, hr, col)
    d.line([(x, yb - h + 2 * hr), (x, yb - h * 0.45)], fill=col, width=w)
    d.line([(x, yb - h * 0.45), (x - h * 0.14, yb)], fill=col, width=w); d.line([(x, yb - h * 0.45), (x + h * 0.14, yb)], fill=col, width=w)
    d.line([(x, yb - h * 0.72), (x - h * 0.18, yb - h * 0.5)], fill=col, width=w)
    hx, hy = x + h * 0.2, yb - h * 0.82
    d.line([(x, yb - h * 0.72), (hx, hy)], fill=col, width=w)
    if balloon:
        bx, by, r = hx + balloon[0], hy + balloon[1], balloon[2]
        d.line([(hx, hy), (bx, by + r)], fill=GREY, width=2)
        d.ellipse([bx - r * 0.85, by - r, bx + r * 0.85, by + r], fill=BALL)
        d.ellipse([bx - r * 0.45, by - r * 0.7, bx - r * 0.1, by - r * 0.3], fill=(255, 160, 135))

def airdots(d, el, alpha=1.0, col=(255, 255, 255)):
    for x, y, ph in AIRDOTS:
        xx = (x + 25 * el + 18 * math.sin(el * 1.3 + ph)) % W
        dot(d, xx, y + 8 * math.sin(el * 2 + ph), 4, mixc(SKY2, col, alpha))

def sun(d, x, y, dark):
    glow = int(lerp(70, 18, dark))
    dot(d, x, y, 60 + glow, mixc((255, 236, 150), mixc(SPACE2, (60, 60, 70), 0.3), dark))
    dot(d, x, y, 60, mixc((255, 205, 60), (255, 255, 250), dark))

def scene(d, k, el, L):
    key = STAGES[k][0]
    if key == "mass":
        ground(d)
        airdots(d, el)
        ppm = 64; u = smooth((el - 0.5) / 2.0)
        ax0, wx0 = 200, 640
        # 1 m x 1 m of air going all the way up
        d.rectangle([ax0, TOP + 20, ax0 + ppm, GY], fill=(235, 244, 255), outline=(255, 255, 255), width=3)
        for j in range(8): d.line([(ax0, TOP + 20 + j * 100), (ax0 + ppm, TOP + 20 + j * 100)], fill=(200, 215, 240), width=2)
        tag(d, ax0 + ppm / 2, TOP + 60, "↑ to space", INK, 26, "mm")
        tag(d, ax0 + ppm / 2, GY + 45, "1 m²", INK, 26, "mm")
        tag(d, ax0 + ppm + 20, 900, f"{COLUMN_T:.1f} t of air", INK, 30, "lm")
        # the same weight in water: a 10.3 m tank, filling
        top = GY - COLUMN_T * ppm
        d.rectangle([wx0, top, wx0 + ppm, GY], outline=INK, width=4)
        if u > 0.01: d.rectangle([wx0 + 4, GY - COLUMN_T * ppm * u, wx0 + ppm - 4, GY - 2], fill=WATER)
        tag(d, wx0 + ppm + 20, top + 30, f"{COLUMN_T:.1f} m of water", WATER_D, 30, "lm")
        if u > 0.9: label(d, 500, 860, "=", INK, 110, "mm", "ExtraBold")
        person(d, 520, GY, 1.75 * ppm, INK, (10, -60, 24))
        label(d, 470, GY + 45, "you: 1.75 m", INK, 26, "mm", "SemiBold")
    elif key == "sky":
        ground(d)
        dark = smooth((el - 0.3) / 2.5)
        airdots(d, el, 1 - dark, (255, 255, 255)) if dark < 0.95 else None
        sun(d, 790, 640, dark)
        person(d, 300, GY, 112, mixc(INK, LIGHT, dark), (10, -60, 24))
        if el > 1.2:
            tag(d, 790, 760, "white Sun, black sky", INK, 28, "mm")
        if el > L * 0.62:
            sx, sy = 300, 1000; v = smooth((el - L * 0.62) / 0.6)
            d.polygon([(sx - 60, sy - 30), (sx - 25, sy - 30), (sx + 15, sy - 65), (sx + 15, sy + 65), (sx - 25, sy + 30), (sx - 60, sy + 30)], fill=LIGHT)
            r = 40 * v
            d.line([(sx + 50, sy - r), (sx + 50 + 2 * r, sy + r)], fill=BALL, width=10)
            d.line([(sx + 50, sy + r), (sx + 50 + 2 * r, sy - r)], fill=BALL, width=10)
            tag(d, sx + 230, sy, "sound: nothing to carry it", INK, 28, "lm") if v > 0.9 else None
    elif key == "boil":
        ground(d)
        ax, kmmax = 120, 22.0
        ppk = (GY - TOP - 40) / kmmax
        def yk(km): return GY - km * ppk
        d.line([(ax, GY), (ax, yk(kmmax))], fill=LIGHT, width=3)
        for km in range(0, 21, 5):
            d.line([(ax - 12, yk(km)), (ax, yk(km))], fill=LIGHT, width=3)
            label(d, ax - 20, yk(km), f"{km}", LIGHT, 26, "rm", "SemiBold")
        label(d, ax, yk(kmmax) - 10, "km", LIGHT, 26, "mm", "SemiBold")
        # Everest to scale
        ev = EVEREST / 1000
        d.polygon([(230, GY), (430, yk(ev)), (640, GY)], fill=ROCK)
        d.polygon([(385, yk(ev * 0.82)), (430, yk(ev)), (480, yk(ev * 0.8)), (440, yk(ev * 0.86))], fill=SNOW)
        tag(d, 430, yk(ev) - 36, f"Everest {EVEREST / 1000:.2f} km", INK, 26, "mm")
        u1 = smooth((el - 0.5) / 2.5)                         # the line rises to the Armstrong limit
        u2 = smooth((el - L * 0.78) / 1.0)                    # ...and drops to the ground
        lk = ARM_KM * u1 * (1 - u2)
        y = yk(lk)
        dashed(d, (ax, y), (W - 40, y), BALL, 6, 22)
        if u1 > 0.3 and u2 < 0.05:
            tag(d, 690, y - 40, f"Armstrong limit: {lk:.1f} km", BALL, 30, "mm")
            if u1 > 0.97: tag(d, 690, y + 40, f"air at {P_BODY / 1000:.1f} kPa", INK, 26, "mm")
        # a glass of water at 37 C that boils once the line is on the ground
        gx, gw, gh = 880, 110, 150
        d.rectangle([gx - gw / 2, GY - gh, gx + gw / 2, GY], outline=LIGHT, width=4)
        d.rectangle([gx - gw / 2 + 4, GY - gh * 0.75, gx + gw / 2 - 4, GY - 3], fill=WATER)
        tag(d, gx, GY - gh - 40, "37 °C", INK, 28, "mm")
        if u2 > 0.5:
            rnd = random.Random(int(el * 30))
            for _ in range(14):
                bx = gx + rnd.uniform(-gw / 2 + 12, gw / 2 - 12); by = GY - rnd.uniform(10, gh * 0.72)
                d.ellipse([bx - 6, by - 6, bx + 6, by + 6], outline=LIGHT, width=2)
            for j in range(3):
                ph = (el * 1.5 + j / 3) % 1
                sx = gx - 30 + 30 * j; sy = GY - gh * 0.8 - ph * 120
                d.arc([sx - 12, sy - 20, sx + 12, sy + 20], 90, 270, fill=STEAM, width=4)
            tag(d, 760, GY - 260, "boiling at 37 °C", BALL, 30, "mm")
    elif key == "awake":
        ground(d)
        cx, cy, r = 540, 880, 270
        dot(d, cx, cy, r + 26, LIGHT); dot(d, cx, cy, r + 10, INK); dot(d, cx, cy, r, LIGHT)
        d.rounded_rectangle([cx - 40, cy - r - 70, cx + 40, cy - r - 24], radius=10, fill=LIGHT)
        full = 15.0
        def ang(s): return -90 + 360 * s / full
        d.pieslice([cx - r + 18, cy - r + 18, cx + r - 18, cy + r - 18], ang(9), ang(12), fill=(255, 200, 190))
        for s in range(16):
            a = math.radians(ang(s)); inner = r - (40 if s % 5 == 0 else 22)
            d.line([(cx + inner * math.cos(a), cy + inner * math.sin(a)), (cx + (r - 8) * math.cos(a), cy + (r - 8) * math.sin(a))], fill=INK, width=6 if s % 5 == 0 else 3)
            if s % 5 == 0: label(d, cx + (r - 75) * math.cos(a), cy + (r - 75) * math.sin(a), str(s), INK, 34, "mm", "Bold")
        sec = 10 * smooth((el - 0.3) / max(1.0, L - 1.6))
        a = math.radians(ang(sec))
        d.line([(cx, cy), (cx + (r - 30) * math.cos(a), cy + (r - 30) * math.sin(a))], fill=BALL, width=10)
        dot(d, cx, cy, 16, BALL)
        label(d, cx, cy + 110, f"{sec:.1f} s", INK, 64, "mm", "ExtraBold")
        tag(d, cx + 250, cy - 300, "9–12 s", BALL, 28, "mm")
    elif key == "ocean":
        s0, ppc = 860, 15.0                                   # sea surface (px), px per cm on the ruler
        u = smooth((el - 1.0) / (L * 0.5))
        drop = D1 * 100 * u
        surf = s0 + drop * ppc
        d.rectangle([0, surf, W, H_PX], fill=WATER)
        d.rectangle([0, surf + 220, W, H_PX], fill=WATER_D)
        # ruler, 30 cm
        rx = 880
        d.rectangle([rx, s0 - 10, rx + 90, s0 + 30 * ppc + 10], fill=(250, 226, 120), outline=INK, width=3)
        for c in range(31):
            ln = 40 if c % 10 == 0 else 26 if c % 5 == 0 else 14
            d.line([(rx, s0 + c * ppc), (rx + ln, s0 + c * ppc)], fill=INK, width=3 if c % 5 == 0 else 2)
            if c % 10 == 0: label(d, rx + 62, s0 + c * ppc, str(c), INK, 26, "mm", "Bold")
        label(d, rx + 45, s0 - 40, "cm", LIGHT, 28, "mm", "Bold")
        dashed(d, (40, s0), (rx - 10, s0), LIGHT, 3)
        tag(d, 200, s0 - 40, "sea level before", INK, 26, "mm")
        if u > 0.05:
            tag(d, 400, surf + 50, f"−{drop:.0f} cm", INK, 34, "mm")
        # steam: rising wisps that collect into a thin new sky
        rnd = random.Random(7)
        if el > 0.6 and u < 0.999:
            for j in range(26):
                x = rnd.uniform(40, rx - 40); ph = (el * 0.7 + rnd.random()) % 1
                y = surf - 20 - ph * (surf - 620)
                d.arc([x - 14, y - 24, x + 14, y + 24], 90, 270, fill=mixc(SPACE2, STEAM, 1 - ph * 0.6), width=4)
        haze = smooth((el - 1.5) / (L * 0.5))
        if haze > 0:
            for j in range(10):
                d.rectangle([0, 560 + j * 8, W, 568 + j * 8], fill=mixc(SPACE2, STEAM, haze * 0.22 * (1 - abs(j - 4.5) / 5)))
            if el > L * 0.62: tag(d, W / 2, 520, f"new steam air: {P_SEA / 1000:.1f} kPa, {THINNER:.0f}× thinner", INK, 28, "mm")
        rb = random.Random(int(el * 20))
        for _ in range(18 if u < 0.999 else 0):
            bx = rb.uniform(40, rx - 40); by = surf + rb.uniform(15, 400)
            d.ellipse([bx - 7, by - 7, bx + 7, by + 7], outline=LIGHT, width=2)

def hook_scene(d, el):
    ground(d)
    airdots(d, el)
    for cx, cy, s in ((230, 760, 1.0), (820, 680, 0.8)):
        for dx, dy, r in ((0, 0, 60), (60, 10, 48), (-55, 12, 44), (25, -30, 46)):
            dot(d, cx + dx * s, cy + dy * s, r * s, (255, 255, 255))
    person(d, 540, GY, 220, INK, (20, -110, 46))
    u = smooth((el - 1.0) / 1.0)
    if u > 0: label(d, 760, 1020, "?", INK, int(20 + 80 * u), "mm", "ExtraBold")

def outro_scene(d, el):
    ground(d); d.rectangle([560, GY, W, H_PX], fill=WATER)
    person(d, 300, GY, 130, LIGHT, None)
    dot(d, 820, 1180, 50, (255, 255, 250))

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

def darkness(kind, k, el, L):
    if kind == "hook": return 0.0
    if kind == "stage":
        if k == 0: return 0.0
        if k == 1: return smooth((el - 0.3) / 2.5)
    return 1.0

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]; L = seg[1] - seg[0]
    dark = darkness(kind, k, el, L)
    fg = INK if dark < 0.5 else LIGHT
    sub = (70, 80, 100) if dark < 0.5 else (170, 178, 200)
    im = Image.new("RGB", (W, H_PX)); d = ImageDraw.Draw(im)
    bg(d, dark)
    if kind == "hook":
        hook_scene(d, el)
        for j, part in enumerate(["all the air", "disappears?"]):
            d.text((W / 2, 260 + j * 130), part, font=fit(d, part, "ExtraBold", 120, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, 520), "every last molecule, at once", font=font("SemiBold", 46), fill=GREY, anchor="mm")
    elif kind == "stage":
        scene(d, k, el, L)
        sky = Image.new("RGB", (W, TOP - 8)); bg(ImageDraw.Draw(sky), dark); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=fg, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, sub)
        if el > 1.2: card(d, k)
    else:
        outro_scene(d, el)
        for j, part in enumerate(["air gone: black sky", f"oceans: −{D1 * 100:.0f} cm", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 76, W - 80), fill=BALL if j == 1 else LIGHT, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 1060], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("air 5.148 × 10¹⁸ kg (Trenberth & Smith 2005)",
                               "sea level 101,325 Pa (ISO 2533) · Everest 8,848.86 m",
                               f"sunlight {TSI:,.0f} (IAU) vs {GROUND_SUN_ASTM:,.0f} W/m² (ASTM G173)",
                               "water vapour pressure: IAPWS and NIST",
                               "awake: NASA SP-3006, FAA AC 61-107B",
                               "oceans at 15 °C, no ice: an estimate")):
            d.text((140, 590 + j * 56), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
        draw_subscribe(d, W, 1000, font)
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=fg, anchor="mm")
    d.text((W / 2, 1855), ASSUME, font=fit(d, ASSUME, "Medium", 28, W - 60), fill=(30, 40, 30) if kind != "stage" or STAGES[k][0] != "ocean" else LIGHT, anchor="mm")
    im.save(f"{D}/f/{i:05d}.jpg", quality=90)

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
        extra = {"s2": 0.6, "s3": 0.6, "s4": 0.9}.get(key, 0.4)   # time to see the numbers land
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
    FX = {"mass": ("wind", 0.4), "sky": ("wind", 0.4), "boil": ("wind", 0.4), "awake": ("hit", 0.5), "ocean": ("wind", 0.4)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_air_gone.mp4", FPS)
    srt(subs, f"{D}/whatif_air_gone.srt")
    print("total", round(total, 1))
