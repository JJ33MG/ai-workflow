"""What If 58 (24 Dec): "The world eats a Great Pyramid of rice every day and a half." -- the test without "What if" in
the hook (like ep53). All the rice the world eats in ONE day, piled up.
USDA (Nov 2026) counts 538.2 million tonnes of milled rice eaten in 2026/27, FAO (Dec 2026) 558.6 million: 1.5 million
tonnes a day, about 180 g for every person alive (178 g with USDA and the UN population). Poured loose, milled rice
weighs about 812 kg per cubic metre (0.777-0.847 t/m3, Bhattacharya et al. 1972): one day is 1.8 million m3. As a cube:
122 m on each side, taller than the Statue of Liberty (93 m). On a football pitch (105 x 68 m) with walls: 254 m deep,
most of the way up the Eiffel Tower (330 m). The Great Pyramid (2.59 million m3) is 70% full after one day; a whole
pyramid every 34 hours (31 h with FAO). The twist: one year is a cube 872 m tall, taller than the Burj Khalifa (828 m),
256 Great Pyramids. Every number two ways in physics_rice_day.py (USDA, 0.812 t/m3, UN population, pyramid in metres |
FAO, 0.769 t/m3, US Census population, pyramid in feet); the claims hold over the whole density range 0.75-0.85.
The camera grows: a bowl for one person, one cubic metre next to a person, the day's cube next to the Statue of Liberty,
the pitch next to the Eiffel Tower, the Great Pyramid filling up, then the year's cube next to the Burj Khalifa.
Earlier answers stay as small chips under the title; light sky and green; the red ball marks the top of the rice.
Header "ONE DAY OF RICE" instead of "WHAT IF…" (the claim hook).
Test: hook=zonder-what-if; topic=schaal; end=volgende
Hook (5 candidates, picked the first: a flat claim, an everyday food against the most famous huge thing, needs the end):
  1 "The world eats a Great Pyramid of rice every day and a half."   <- picked (also the YouTube title)
  2 "One day of the world's rice, piled up, is taller than the Statue of Liberty."
  3 "All the rice eaten today would fill a football pitch 250 metres deep."
  4 "Pile up one day of the world's rice. It's bigger than you think."
  5 "A year of the world's rice makes a cube taller than the Burj Khalifa."
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep58_rice_one_day.py"""
import json, math, os, random, re, subprocess, sys, urllib.request
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY, with_subscribe, draw_subscribe  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_rice_day import (check, pyr_fill_height, LIBERTY, EIFFEL, BURJ, PITCH_L, PITCH_W, PYR_BASE_M, PYR_H_M,
                              CONS_USDA, CONS_FAO, RHO_1, POP_UN)

M1, M2 = check()                         # both methods agree (asserts)
DAY_T, PP_G, V_DAY, CUBE, PITCH_D = M1["day_t"], M1["per_person_g"], M1["v_day"], M1["cube_day"], M1["pitch_m"]
SHARE, HOURS, CUBE_Y, PYR_Y, PYR_V = M1["pyr_share"], M1["pyr_hours"], M1["cube_year"], M1["pyr_year"], M1["pyr"]
FILL_H = pyr_fill_height(SHARE)

D = "/tmp/claude-0/whatif58"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT = (90, 95, 110), (250, 250, 252)
RICE, RICE_D, SAND, SAND_D = (246, 241, 226), (214, 205, 182), (226, 196, 130), (190, 160, 100)
LIB, EIF, BURJC, EARTHC, LAND = (110, 175, 155), (120, 90, 70), (120, 135, 160), (60, 130, 230), (90, 170, 95)
VOICE = ("am_michael", 1.15)
GY, TOP = 1400, 480                     # ground line and the top of the drawing area
HUP = GY - TOP - 80                     # usable height in px above the ground

def mt(x): return f"{x / 1e6:.0f} million t"
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip, scene height (m)
STAGES = [
    ("year", f"{CONS_USDA / 1e6:.0f} million t", "of rice eaten every year",
     "Every year, the world eats about five hundred and forty million tonnes of rice.",
     ((f"{CONS_USDA / 1e6:.0f} Mt", "USDA, 2026/27"), (f"{CONS_FAO / 1e6:.0f} Mt", "FAO, 2026/27")), "milled rice, ready to cook", f"year: {CONS_USDA / 1e6:.0f} Mt"),
    ("day", f"{DAY_T / 1e6:.1f} million t", "every single day",
     "That's one and a half million tonnes every day. About a hundred and eighty grams for every person alive.",
     ((f"{DAY_T / 1e6:.2f} Mt", "per day"), (f"{PP_G:.0f} g", "per person")), f"for each of {POP_UN / 1e9:.1f} billion people", f"day: {DAY_T / 1e6:.1f} Mt"),
    ("m3", f"{V_DAY / 1e6:.1f} million m³", "one day, poured loose",
     "Poured loose, one cubic metre of rice weighs about eight hundred kilos. So one day is one point eight million cubic metres.",
     ((f"{RHO_1 * 1000:.0f} kg", "per cubic metre"), (f"{V_DAY / 1e6:.1f} M m³", "one day")), "one cubic metre, next to a person", f"{V_DAY / 1e6:.1f} M m³"),
    ("cube", f"{CUBE:.0f} m", "one day of rice as a cube",
     "Stack it as a cube: a hundred and twenty metres on every side. Taller than the Statue of Liberty.",
     ((f"{CUBE:.0f} m", "the rice cube"), (f"{LIBERTY:.0f} m", "Statue of Liberty")), f"{CUBE - LIBERTY:.0f} m above her torch", f"cube {CUBE:.0f} m"),
    ("pitch", f"{PITCH_D:.0f} m deep", "on one football pitch",
     "Or pour it on a football pitch, with walls around it. It stands two hundred and fifty metres deep.",
     ((f"{PITCH_L:.0f}×{PITCH_W:.0f} m", "the pitch"), (f"{PITCH_D:.0f} m", "deep")), f"most of the way up the Eiffel Tower ({EIFFEL:.0f} m)", f"pitch: {PITCH_D:.0f} m deep"),
    ("pyramid", f"{SHARE * 100:.0f}%", "of the Great Pyramid, every day",
     "The Great Pyramid holds two point six million cubic metres. One day of rice fills seventy percent of it. A whole pyramid every day and a half.",
     ((f"{PYR_V / 1e6:.1f} M m³", "Great Pyramid"), (f"{HOURS:.0f} h", "per pyramid")), "a Great Pyramid every day and a half", f"pyramid {SHARE * 100:.0f}%"),
    ("year_cube", f"{CUBE_Y:.0f} m", "one YEAR of rice as a cube",
     "And one whole year? A cube of rice eight hundred and seventy metres tall. Taller than the Burj Khalifa.",
     ((f"{CUBE_Y:.0f} m", "a year's cube"), (f"{BURJ:.0f} m", "Burj Khalifa")), f"{PYR_Y:.0f} Great Pyramids of rice a year", None),
]
SCALE_M = {"cube": 150, "pitch": 360, "year_cube": 960}
HOOK = "The world eats a Great Pyramid of rice every day and a half. Let's pile it up."
OUTRO = with_subscribe("Assumptions: milled rice, poured loose, eaten evenly all year. Which what if next?")
ASSUME = f"USDA Nov 2026 · FAO Dec 2026 · milled rice, poured loose ({RHO_1:.3f} t/m³) · eaten evenly all year"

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
def label(d, x, y, txt, col, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)
def tag(d, x, y, txt, col=INK, size=30, anchor="mm", fill=(255, 255, 255), maxw=None):
    f = fit(d, txt, "Bold", size, maxw) if maxw else font("Bold", size); size = f.size
    tw = d.textlength(txt, font=f)
    ax = {"mm": x - tw / 2, "lm": x, "rm": x - tw}[anchor]
    d.rounded_rectangle([ax - 12, y - size * 0.75, ax + tw + 12, y + size * 0.75], radius=12, fill=fill)
    d.text((ax, y), txt, font=f, fill=col, anchor="lm")

# one rice texture for the whole film: cream with little grains, pasted through a mask
_TEX = None
def tex():
    global _TEX
    if _TEX is None:
        _TEX = Image.new("RGB", (W, H_PX), RICE); td = ImageDraw.Draw(_TEX); rnd = random.Random(58)
        for _ in range(26000):
            x, y = rnd.uniform(0, W), rnd.uniform(0, H_PX); a = rnd.uniform(0, math.pi); L = rnd.uniform(5, 9)
            c = RICE_D if rnd.random() < 0.6 else (255, 253, 246)
            td.line([(x - L / 2 * math.cos(a), y - L / 2 * math.sin(a)), (x + L / 2 * math.cos(a), y + L / 2 * math.sin(a))], fill=c, width=3)
    return _TEX
def rice_poly(im, pts, outline=True):
    if len(pts) < 3: return
    m = Image.new("L", (W, H_PX), 0); ImageDraw.Draw(m).polygon(pts, fill=255); im.paste(tex(), (0, 0), m)
    if outline: ImageDraw.Draw(im).line(pts + [pts[0]], fill=RICE_D, width=3)
def rice_rect(im, x0, y0, x1, y1):
    if y1 - y0 < 1 or x1 - x0 < 1: return
    rice_poly(im, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)])

def person(d, x, yb, h):
    """A standing person, feet at yb, h px tall, with the red ball as head."""
    hr = h * 0.12
    d.rectangle([x - h * 0.09, yb - h * 0.47, x - h * 0.02, yb], fill=INK)
    d.rectangle([x + h * 0.02, yb - h * 0.47, x + h * 0.09, yb], fill=INK)
    d.rounded_rectangle([x - h * 0.13, yb - h * 0.78, x + h * 0.13, yb - h * 0.44], radius=int(max(1, h * 0.05)), fill=(40, 110, 230))
    dot(d, x, yb - h + hr, hr, BALL)

def liberty(d, x, yb, s):
    """Statue of Liberty, 93 m from the ground to the torch, s px per metre: pedestal (47 m) and the statue."""
    p = lambda dx, dy: (x + dx * s, yb - dy * s)
    d.polygon([p(-16, 0), p(16, 0), p(10, 14), p(-10, 14)], fill=(150, 150, 140))           # star fort / base
    d.polygon([p(-8, 14), p(8, 14), p(6, 47), p(-6, 47)], fill=(175, 170, 155))             # pedestal
    d.polygon([p(-5, 47), p(5, 47), p(3, 72), p(-3.5, 72)], fill=LIB)                       # robe
    dot(d, *p(0, 75.5), 3.2 * s, LIB)                                                        # head
    d.polygon([p(2, 70), p(4.5, 70), p(6, 88), p(4, 88)], fill=LIB)                          # raised arm
    d.polygon([p(3.5, 88), p(6.5, 88), p(6, 93), p(4, 93)], fill=(240, 190, 60))             # torch flame
    for a in range(-2, 3): d.line([p(0, 78), p(a * 1.6, 81)], fill=LIB, width=max(1, int(s * 0.8)))

def eiffel(d, x, yb, s):
    p = lambda dx, dy: (x + dx * s, yb - dy * s)
    d.polygon([p(-62, 0), p(-40, 0), p(-6, 276), p(6, 276), p(40, 0), p(62, 0), p(20, 116), p(-20, 116)], fill=EIF)
    d.chord([*p(-36, 58), *p(36, -20)], 180, 360, fill=SKY2)                                 # the arch under the first floor
    d.rectangle([*p(-30, 60), *p(30, 52)], fill=EIF)
    d.rectangle([*p(-17, 120), *p(17, 114)], fill=EIF)
    d.polygon([p(-4, 276), p(4, 276), p(1.2, 330), p(-1.2, 330)], fill=EIF)

def burj(d, x, yb, s):
    p = lambda dx, dy: (x + dx * s, yb - dy * s)
    steps = [(0, 34), (150, 28), (300, 21), (450, 15), (585, 9), (640, 5), (700, 2.5)]
    for (h0, w), (h1, _) in zip(steps, steps[1:] + [(828, 0)]):
        d.rectangle([*p(-w, h1), *p(w, h0)], fill=BURJC)
    d.polygon([p(-2.5, 700), p(2.5, 700), p(0.3, 828), p(-0.3, 828)], fill=BURJC)

def pyramid(d, x, yb, s, col=SAND):
    d.polygon([(x - PYR_BASE_M / 2 * s, yb), (x + PYR_BASE_M / 2 * s, yb), (x, yb - PYR_H_M * s)], fill=col)

def bowl(d, im, x, y, r, heap=1.0):
    """A bowl seen from the side with a heap of (uncooked) rice on top."""
    hh = r * 0.55 * heap
    rice_poly(im, [(x - r * 0.95, y)] + [(x + r * 0.95 * math.cos(math.pi * (1 - j / 24)), y - hh * math.sin(math.pi * j / 24)) for j in range(25)])
    d.chord([x - r, y - r * 0.9, x + r, y + r * 0.9], 0, 180, fill=(70, 120, 200))
    d.rectangle([x - r * 0.3, y + r * 0.86, x + r * 0.3, y + r * 0.98], fill=(50, 95, 170))

def scale_for(k, el):
    """px per metre; the camera pulls back from the previous stage's view during the first second."""
    key = STAGES[k][0]
    s1 = HUP / SCALE_M[key]
    prev = {"cube": HUP / 4, "pitch": HUP / SCALE_M["cube"], "year_cube": HUP / 220}.get(key, s1)
    return math.exp(lerp(math.log(prev), math.log(s1), smooth(el / 1.1)))

def scene(im, d, k, el):
    key = STAGES[k][0]
    if key == "year":
        ex, ey, er = W / 2, 930, 230
        dot(d, ex, ey, er + 8, (150, 195, 255)); dot(d, ex, ey, er, EARTHC)
        d.ellipse([ex - er * 0.6, ey - er * 0.7, ex + er * 0.05, ey + er * 0.05], fill=LAND)
        d.ellipse([ex + er * 0.1, ey - er * 0.1, ex + er * 0.65, ey + er * 0.6], fill=LAND)
        rnd = random.Random(1); u = smooth((el - 0.2) / 2.5)
        for j in range(240):                                    # grains flowing round the Earth
            a = rnd.uniform(0, 2 * math.pi) + el * 0.6; rr = er + 30 + rnd.uniform(0, 160) * u
            gx, gy = ex + rr * math.cos(a), ey + rr * math.sin(a) * 0.95
            if j / 240 < u: d.line([(gx - 4, gy - 2), (gx + 4, gy + 2)], fill=(255, 252, 240), width=5)
        ground(d, GY + 60)
    elif key == "day":
        ground(d)
        bowl(d, im, W / 2, 1050, 230, smooth((el - 0.2) / 1.2))
        tag(d, W / 2, 760, f"{PP_G:.0f} g of rice", INK, 40, "mm")
        n = int(40 * smooth((el - 1.0) / 2.5))
        for j in range(n):                                       # a crowd: one bowl each
            person(d, 80 + (j % 20) * 48, GY - 10 + (j // 20) * 0, 60) if j < 20 else person(d, 104 + (j % 20) * 48, GY + 80, 60)
        if el > 2.0: tag(d, W / 2, GY - 120, f"× {POP_UN / 1e9:.1f} billion people", BALL, 36, "mm")
    elif key == "m3":
        ground(d)
        s = 360                                                  # px per metre: 1 m cube next to a person
        x0 = 330; u = smooth((el - 0.2) / 1.5)
        rice_rect(im, x0, GY - s * u, x0 + s, GY)
        d.rectangle([x0, GY - s, x0 + s, GY], outline=GREY, width=3)
        person(d, x0 + s + 160, GY, 1.75 * s)
        tag(d, x0 + s / 2, GY - s - 50, "1 m × 1 m × 1 m", INK, 34, "mm")
        if u > 0.9: tag(d, x0 + s / 2, GY - s / 2, f"≈ {RHO_1 * 1000:.0f} kg", INK, 40, "mm")
        tag(d, x0 + s + 160, GY - 1.75 * s - 50, "1.75 m", INK, 28, "mm")
        if el > 2.6: tag(d, W / 2, 620, f"× {V_DAY / 1e6:.1f} million", BALL, 54, "mm")
    elif key == "cube":
        s = scale_for(k, el); ground(d)
        liberty(d, 925, GY, s); u = smooth((el - 0.8) / 2.0)
        x0 = 60; side = CUBE * s
        rice_rect(im, x0, GY - side * u, x0 + side, GY)
        if u > 0: dot(d, x0 + side / 2, GY - side * u, 12, BALL)
        person(d, x0 + side + 25, GY, max(4, 1.75 * s))
        if el > 1.4: tag(d, 925, GY - LIBERTY * s - 50, f"Liberty {LIBERTY:.0f} m", INK, 28, "mm")
        if u > 0.95: tag(d, x0 + side / 2, GY - side - 45, f"{CUBE:.0f} m", INK, 34, "mm")
    elif key == "pitch":
        s = scale_for(k, el); ground(d)
        eiffel(d, 800, GY, s)
        x0 = 110; pw = PITCH_L * s; u = smooth((el - 0.8) / 2.2)
        d.rectangle([x0 - 6, GY - 6, x0 + pw + 6, GY + 4], fill=(70, 150, 70))
        rice_rect(im, x0, GY - PITCH_D * s * u, x0 + pw, GY)
        d.line([(x0, GY), (x0, GY - PITCH_D * s - 6)], fill=(170, 200, 230), width=3)       # the glass walls
        d.line([(x0 + pw, GY), (x0 + pw, GY - PITCH_D * s - 6)], fill=(170, 200, 230), width=3)
        if u > 0: dot(d, x0 + pw / 2, GY - PITCH_D * s * u, 10, BALL)
        tag(d, x0 + pw / 2, GY + 40, f"pitch {PITCH_L:.0f} m", INK, 26, "mm")
        if el > 1.4: tag(d, 800, GY - EIFFEL * s - 40, f"Eiffel Tower {EIFFEL:.0f} m", INK, 28, "mm")
        if u > 0.95: tag(d, x0 + pw + 30, GY - PITCH_D * s, f"{PITCH_D:.0f} m", INK, 34, "lm")
    elif key == "pyramid":
        ground(d); s = (W - 160) / PYR_BASE_M; x = W / 2
        pyramid(d, x, GY, s, SAND_D)
        H = PYR_H_M * s; half = PYR_BASE_M / 2 * s
        u = smooth((el - 2.6) / 2.0); full = smooth((el - 6.4) / 1.6)
        hf = lerp(FILL_H * u, 1.0, full)
        if hf > 0:
            yt = GY - H * hf; wt = half * (1 - hf)
            rice_poly(im, [(x - half, GY), (x + half, GY), (x + wt, yt), (x - wt, yt)] if hf < 0.999 else [(x - half, GY), (x + half, GY), (x, GY - H)])
            dot(d, x, yt, 12, BALL)
        d.line([(x - half, GY), (x, GY - H), (x + half, GY)], fill=(150, 120, 70), width=4)
        person(d, x + half + 30, GY, max(4, 1.75 * s))
        if el > 0.8: tag(d, x, GY - H - 45, f"Great Pyramid · {PYR_V / 1e6:.1f} million m³", INK, 30, "mm")
        if u > 0.9 and full < 0.1: tag(d, x, GY - H * FILL_H - 50, f"1 day: {SHARE * 100:.0f}% full", INK, 34, "mm")
        if full > 0.9: tag(d, x, GY - H * 0.45, f"full after {HOURS:.0f} hours", BALL, 40, "mm")
    elif key == "year_cube":
        s = scale_for(k, el); ground(d)
        burj(d, 990, GY, s); eiffel(d, 868, GY, s)
        x0 = 40; u = smooth((el - 1.0) / 2.6)
        side = CUBE_Y * s
        rice_rect(im, x0, GY - side * u, x0 + side, GY)
        d.rectangle([x0, GY - CUBE * s, x0 + CUBE * s, GY], outline=BALL, width=4)        # one day, for scale
        if u > 0: dot(d, x0 + side / 2, GY - side * u, 12, BALL)
        if el > 1.2:
            tag(d, 900, GY - BURJ * s - 40, f"Burj Khalifa {BURJ:.0f} m", INK, 28, "mm", maxw=340)
            tag(d, x0 + CUBE * s + 20, GY - CUBE * s - 30, "1 day", BALL, 26, "lm")
        if u > 0.95: tag(d, x0 + side / 2, GY - side - 40, f"1 year: {CUBE_Y:.0f} m", BALL, 34, "mm")

def hook_scene(im, d, el):
    ground(d); s = (W - 200) / PYR_BASE_M; x = W / 2
    pyramid(d, x, GY, s, SAND_D); H = PYR_H_M * s; half = PYR_BASE_M / 2 * s
    hf = smooth((el - 0.2) / 2.6)
    if hf > 0:
        yt = GY - H * hf; wt = half * (1 - hf)
        rice_poly(im, [(x - half, GY), (x + half, GY), (x + wt, yt), (x - wt, yt)])
        dot(d, x, yt, 12, BALL)
    d.line([(x - half, GY), (x, GY - H), (x + half, GY)], fill=(150, 120, 70), width=4)
    if el > 1.2: tag(d, x, GY - H - 60, "rice, every 1½ days", BALL, 40, "mm")

def outro_scene(im, d, el):
    ground(d); s = 330 / BURJ
    burj(d, 940, GY, s); pyramid(d, 740, GY, s)
    rice_rect(im, 90, GY - CUBE_Y * s, 90 + CUBE_Y * s, GY); dot(d, 90 + CUBE_Y * s / 2, GY - CUBE_Y * s, 10, BALL)
    rice_rect(im, 520, GY - CUBE * s, 520 + CUBE * s, GY)
    label(d, 90 + CUBE_Y * s / 2, GY + 40, "1 year", INK, 28, "mm"); label(d, 520 + CUBE * s / 2, GY + 40, "1 day", INK, 28, "mm")

def chips(d, kk):
    items = [STAGES[j][6] for j in range(kk) if STAGES[j][6]][-3:]
    if items: d.text((W / 2, 410), "  ·  ".join(items), font=fit(d, "  ·  ".join(items), "SemiBold", 30, W - 80), fill=GREY, anchor="mm")

def card(d, kk):
    (a, la), (b, lb) = STAGES[kk][4]
    d.rounded_rectangle([90, 1525, W - 90, 1770], radius=40, fill=(255, 255, 255))
    for x, val, lab, col in ((W / 2 - 215, a, la, INK), (W / 2 + 215, b, lb, BALL)):
        d.text((x, 1585), val, font=fit(d, val, "ExtraBold", 60, 400), fill=col, anchor="mm")
        d.text((x, 1641), lab, font=fit(d, lab, "SemiBold", 30, 400), fill=GREY, anchor="mm")
    d.text((W / 2, 1718), STAGES[kk][5], font=fit(d, STAGES[kk][5], "SemiBold", 40, W - 240), fill=INK, anchor="mm")

def header(d, txt="ONE DAY OF RICE"):
    d.text((W / 2, 110), txt, font=font("ExtraBold", 54), fill=INK, anchor="mm")

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, kk = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H_PX)); d = ImageDraw.Draw(im)
    bg(d)
    if kind == "hook":
        hook_scene(im, d, el)
        sky = Image.new("RGB", (W, TOP - 8)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))
        for j, part in enumerate(["A Great Pyramid", "of rice, eaten every", "day and a half."]):
            d.text((W / 2, 215 + j * 100), part, font=fit(d, part, "ExtraBold", 96, W - 70), fill=BALL if j == 0 else INK, anchor="mm")
        header(d)
    elif kind == "stage":
        scene(im, d, kk, el)
        sky = Image.new("RGB", (W, TOP - 8)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[kk][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 108, W - 60), fill=BALL if kk == len(STAGES) - 1 else INK, anchor="mm")
        d.text((W / 2, 335), STAGES[kk][2], font=fit(d, STAGES[kk][2], "SemiBold", 46, W - 80), fill=(200, 40, 25), anchor="mm")
        chips(d, kk)
        if el > 1.2: card(d, kk)
        header(d)
    else:
        for j, part in enumerate([f"1 day: a {CUBE:.0f} m cube", f"1 year: {CUBE_Y:.0f} m, over the Burj", "Which what if next?"]):
            d.text((W / 2, 225 + j * 100), part, font=fit(d, part, "ExtraBold", 80 if j < 2 else 76, W - 80), fill=(INK, BALL, INK)[j], anchor="mm")
        d.rounded_rectangle([90, 500, W - 90, 1000], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 555), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate((f"eaten: {CONS_USDA / 1e6:.1f} Mt (USDA) · {CONS_FAO / 1e6:.1f} Mt (FAO)",
                               f"milled rice, poured loose: {RHO_1 * 1000:.0f} kg per m³",
                               "eaten evenly over the whole year",
                               f"Great Pyramid as built: {PYR_V / 1e6:.2f} million m³",
                               "every number worked out two ways")):
            d.text((140, 625 + j * 56), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
        draw_subscribe(d, W, 940, font)
        outro_scene(im, d, el)
        header(d)
    d.text((W / 2, 1860), ASSUME, font=fit(d, ASSUME, "Medium", 28, W - 60), fill=(30, 40, 30), anchor="mm")
    im.save(f"{D}/f/{i:05d}.jpg", quality=90)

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
    os.makedirs(f"{D}/f", exist_ok=True)
    if not os.environ.get("KEEP") and not AUDIO_ONLY and "--frames" not in sys.argv and "--plan" not in sys.argv:
        [os.remove(f"{D}/f/{f}") for f in os.listdir(f"{D}/f")]
    lines = [("hook", HOOK)] + [(f"s{i}", st[3]) for i, st in enumerate(STAGES)] + [("outro", OUTRO)]
    t = 0.0; plan = []; voice = []; subs = []
    for key, text in lines:
        p = f"{D}/{key}.mp3"
        if not os.path.exists(p): say(text, VOICE[0], p, speed=VOICE[1])
        L = dur(p); start = t
        lead = 0.15 if key == "hook" else 0.35
        voice.append((p, t + lead))
        parts = [x for x in re.split(r"(?<=[.?:!])\s+", text) if x]
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        extra = {"s3": 0.5, "s4": 0.5, "s5": 0.8, "s6": 1.0}.get(key, 0.3)
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--plan" in sys.argv: print([(round(a, 2), round(b, 2), c, k_) for a, b, c, k_ in plan], round(total, 1)); sys.exit()
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    # one sound effect per step: whooshes and thuds only (mix.py refuses anything tonal)
    FX = {"year": ("wind", 0.4), "day": ("wind", 0.4), "m3": ("wind", 0.4), "cube": ("wind", 0.6), "pitch": ("wind", 0.6),
          "pyramid": ("wind", 2.6), "year_cube": ("hit", 3.4)}
    fxs = []
    for (s_, e, kind, kk) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[kk][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_rice_one_day.mp4", FPS)
    srt(subs, f"{D}/whatif_rice_one_day.srt")
    print("total", round(total, 1))
