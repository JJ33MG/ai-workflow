"""What If 57 (24 Dec): "What if you lined up every cell in your body?" About 37 trillion cells (Bianconi et al. 2013),
a typical one 10 um across: 372,000 km in one line, 9.3 times around the Earth (40,075 km), 97% of the way to the Moon
(384,400 km): it stops 12,400 km short, about one Earth across (12,742 km). Most cells are red blood cells: 25 trillion
(Sender, Fuchs & Milo 2016) at 7.5 um = 187,500 km, halfway to the Moon. They live about 120 days, so the body builds
2.4 million a second: 18 metres of new line a second, 65 km/h, as fast as a car; in 246 days (about 8 months) the new
red cells alone would reach the Moon. Every number two ways in physics_cells_line.py.
Test arm: hook=vraag; topic=lichaam; end=keuze (the outro asks "Cells or blood vessels: which line is longer?", What If
55 was the blood vessels, instead of "Which what if next?"; then the subscribe nudge as usual).
Hook (5 candidates; picked 1: the question itself, an everyday body against the Moon, only the end answers it):
  1 "What if you lined up every cell in your body?"   <- picked (also the YouTube title)
  2 "Thirty-seven trillion cells, end to end: how far do they reach?"
  3 "Your cells in one line: would they reach the Moon?"
  4 "Take every cell out of your body and line them up. Where does it end?"
  5 "You are a line 372,000 kilometres long. Here's how."
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep57_cells_line.py"""
import json, math, os, random, re, subprocess, sys, urllib.request
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY, with_subscribe, draw_subscribe  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_cells_line import (CELLS, CELL_UM, RBC, RBC_UM, LIFE_D, EARTH_KM, EARTH_D_KM, MOON_KM, L_ALL, L_RBC, N_EARTH,
                                F_MOON, SHORT, COUNT_YEARS, RBC_PER_S, GROW_MS, GROW_KMH, KM_PER_DAY, MOON_DAYS, check)

D = "/tmp/claude-0/whatif57"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, SPACE = (90, 95, 110), (250, 250, 252), (14, 18, 40)
EARTHC, LAND, MOONC, RBC_C, CELLC, CELLN, ROAD = (60, 120, 220), (90, 170, 90), (200, 200, 210), (215, 45, 55), (250, 200, 120), (190, 120, 60), (70, 72, 80)
VOICE = ("am_michael", 1.15)
GY, TOP = 1400, 480
WY0, WY1 = 470, 1470
check()

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("count", "37 trillion", "cells in your body",
     "Your body has about thirty-seven trillion cells. Counting one a second would take over a million years.",
     (("37.2 trillion", "cells (Bianconi 2013)"), (f"{COUNT_YEARS / 1e6:.1f} million yrs", "to count, 1 a second")), "counting nonstop, day and night", "37 trillion cells"),
    ("size", f"{CELL_UM:.0f} µm", "a typical cell",
     "A typical cell is a hundredth of a millimetre. A hundred side by side make one millimetre.",
     ((f"{CELL_UM:.0f} µm", "a typical cell"), ("100", "in one millimetre")), "0.01 mm each", "10 µm each"),
    ("line", f"{L_ALL:,.0f} km", "all of them in one line",
     "Now line them all up: three hundred and seventy-two thousand kilometres. Nine times around the Earth.",
     (("37.2 trillion × 10 µm", "the line"), (f"{N_EARTH:.1f} ×", "around the Earth")), "around the equator", f"{L_ALL:,.0f} km"),
    ("moon", f"{F_MOON:.0%}", "of the way to the Moon",
     "Almost to the Moon. You'd stop about one Earth short.",
     (("384,400 km", "to the Moon"), (f"{SHORT:,.0f} km", "short: one Earth")), f"Earth is {EARTH_D_KM:,.0f} km across", f"{F_MOON:.0%} to the Moon"),
    ("rbc", "25 trillion", "are red blood cells",
     "Most of those cells are red blood cells. Twenty-five trillion, smaller ones. On their own, they reach halfway to the Moon.",
     ((f"{RBC_UM} µm", "a red blood cell"), (f"{L_RBC:,.0f} km", "halfway to the Moon")), f"{L_RBC / MOON_KM:.0%} of the way", "red cells: halfway"),
    ("make", "2.4 million", "new red blood cells a second",
     "They only live about four months. So you build two point four million new ones every second. That's eighteen metres of new line a second, as fast as a car.",
     ((f"{LIFE_D} days", "a red cell's life"), (f"{GROW_KMH:.0f} km/h", "the new line grows")), f"{GROW_MS:.0f} metres every second", f"{GROW_KMH:.0f} km/h"),
    ("answer", "8 months", "a brand-new line to the Moon",
     "Keep that up for eight months, and your new red blood cells alone would reach the Moon.",
     ((f"{KM_PER_DAY:,.0f} km", "of new line a day"), (f"{MOON_DAYS:.0f} days", "to reach the Moon")), "made inside you, while you sleep", None),
]
HOOK = "What if you lined up every cell in your body?"
OUTRO = with_subscribe("Assumptions: an adult, cells about ten micrometres, touching in one line. Cells or blood vessels: which line is longer? Tell me.")
ASSUME = "thought experiment · adult · 37.2 trillion cells, ~10 µm each, in one line"
def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)

STARS = [(random.Random(i).randrange(50, W - 50), random.Random(i + 1).randrange(WY0 + 20, WY1 - 20), random.Random(i + 2).choice((2, 3, 4)),
          random.Random(i + 3).randrange(110, 220)) for i in range(160)]
def bg(d):
    for y in range(0, H_PX, 4):
        a = y / H_PX; d.rectangle([0, y, W, y + 4], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
def space(d):
    d.rounded_rectangle([30, WY0, W - 30, WY1], radius=40, fill=SPACE)
    for x, y, s_, c in STARS: d.ellipse([x - s_ / 2, y - s_ / 2, x + s_ / 2, y + s_ / 2], fill=(c, c, min(255, c + 20)))
def ground(d, y=GY): d.rectangle([0, y, W, H_PX], fill=GROUND)
def dot(d, x, y, r, col): d.ellipse([x - r, y - r, x + r, y + r], fill=col)
def ball(d, x, y, r):
    dot(d, x, y, r, BALL)
    if r > 8: d.ellipse([x - r * 0.55, y - r * 0.6, x - r * 0.15, y - r * 0.2], fill=(255, 170, 150))
def label(d, x, y, txt, col, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)
def glow(d, x, y, r, col):
    for k in range(4, 0, -1):
        c = tuple(int(col[j] * (0.2 + 0.15 * (4 - k)) + SPACE[j] * (0.8 - 0.15 * (4 - k))) for j in range(3)) if k > 1 else col
        dot(d, x, y, r * (1 + 0.35 * (k - 1)), c)
def earth(d, x, y, r):
    dot(d, x, y, r, EARTHC)
    if r > 20:
        for dx, dy, rr in ((-0.35, -0.2, 0.33), (0.3, 0.25, 0.28), (0.1, -0.45, 0.18)): dot(d, x + dx * r, y + dy * r, rr * r, LAND)
def person(d, x, y, s=1.0, col=INK, belly=0.0):
    w = lambda k: max(2, int(k * s))
    dot(d, x, y - 150 * s, 26 * s, col)
    if belly > 0: d.ellipse([x - belly * s, y - 125 * s, x + belly * s, y - 45 * s], fill=col)
    d.line([(x, y - 124 * s), (x, y - 50 * s)], fill=col, width=w(10))
    d.line([(x, y - 50 * s), (x - 26 * s - belly * 0.3 * s, y)], fill=col, width=w(10 + belly * 0.3))
    d.line([(x, y - 50 * s), (x + 26 * s + belly * 0.3 * s, y)], fill=col, width=w(10 + belly * 0.3))
    d.line([(x - belly * 0.6 * s, y - 110 * s), (x - 34 * s - belly * s, y - 70 * s)], fill=col, width=w(9 + belly * 0.2))
    d.line([(x + belly * 0.6 * s, y - 110 * s), (x + 34 * s + belly * s, y - 70 * s)], fill=col, width=w(9 + belly * 0.2))
def thread(d, x0, y0, x1, y1, amp=8, waves=10, col=BALL, width=5):
    L = math.dist((x0, y0), (x1, y1))
    if L < 2: return
    ux, uy = (x1 - x0) / L, (y1 - y0) / L; n = max(8, int(L / 6)); pts = []
    for j in range(n + 1):
        u = j / n; off = amp * math.sin(u * waves * 2 * math.pi)
        pts.append((x0 + ux * L * u - uy * off, y0 + uy * L * u + ux * off))
    d.line(pts, fill=col, width=width, joint="curve")
def tag(d, x, y, txt, col=INK, size=30, anchor="mm", fill=(255, 255, 255)):
    tw = d.textlength(txt, font=font("Bold", size))
    ax = {"mm": x - tw / 2, "lm": x, "rm": x - tw}[anchor]
    d.rounded_rectangle([ax - 12, y - size * 0.75, ax + tw + 12, y + size * 0.75], radius=12, fill=fill)
    d.text((ax, y), txt, font=font("Bold", size), fill=col, anchor="lm")
def counter(d, txt, sub, y=1395, subcol=LIGHT):
    tag(d, W / 2, y, txt, BALL, 50); label(d, W / 2, y + 52, sub, subcol, 28, "mm", "SemiBold")

def cell(d, x, y, r, col=CELLC, nuc=CELLN):
    dot(d, x, y, r, col)
    if r > 5: dot(d, x + r * 0.15, y - r * 0.1, r * 0.38, nuc)
def rbcd(d, x, y, r):
    dot(d, x, y, r, RBC_C)
    if r > 5: dot(d, x, y, r * 0.45, (235, 95, 100))
def car(d, x, y, s=1.0):
    d.rounded_rectangle([x - 110 * s, y - 70 * s, x + 110 * s, y - 20 * s], radius=int(14 * s), fill=(40, 110, 200))
    d.rounded_rectangle([x - 60 * s, y - 115 * s, x + 50 * s, y - 66 * s], radius=int(14 * s), fill=(40, 110, 200))
    d.rectangle([x - 48 * s, y - 106 * s, x + 38 * s, y - 72 * s], fill=(200, 230, 255))
    for wx in (-65, 65): dot(d, x + wx * s, y - 18 * s, 22 * s, INK); dot(d, x + wx * s, y - 18 * s, 9 * s, (180, 180, 190))

def earth_moon(d, frac, col, el, lab):
    y = 900; xe, xm = 110, 970; s = (xm - xe) / MOON_KM
    glow(d, xe, y, max(6371 * s, 6), EARTHC); dot(d, xm, y, max(1737 * s, 4), MOONC)
    label(d, xe + 10, y + 50, "Earth", LIGHT, 30); label(d, xm - 10, y + 50, "Moon", LIGHT, 30)
    label(d, (xe + xm) / 2, y - 140, "384,400 km  (sizes and distance to scale)", (190, 195, 215), 28, "mm", "SemiBold")
    p = smooth((el - 0.2) / 1.8); x1 = xe + (xm - xe) * frac * p
    d.line([(xe, y), (x1, y)], fill=col, width=6); ball(d, x1, y, 12)
    if p > 0.95: tag(d, min(x1, 860), y - 62, lab, col, 32)
    return xe, xm, y, x1, p

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "count":       # a person counting; the years tick up
        ground(d)
        person(d, 200, GY, 1.5)
        rnd = random.Random(7)
        n = int(260 * smooth(el / 3.5))
        for j in range(n):
            x = 380 + rnd.random() * 620; y = 560 + rnd.random() * 700; cell(d, x, y, 9 + rnd.random() * 5)
        yrs = COUNT_YEARS * smooth((el - 0.8) / 3.0)
        counter(d, f"{yrs:,.0f} years", "counting one cell a second", y=1300, subcol=INK)
        return
    if key == "size":        # a 1 mm ruler, 100 cells across it; a magnified cell beside a 10 µm bar
        ground(d)
        x0, x1, y = 90, 990, 1180; ppmm = x1 - x0
        d.rectangle([x0, y - 6, x1, y + 6], fill=INK)
        for xx in (x0, x1): d.line([(xx, y - 30), (xx, y + 30)], fill=INK, width=5)
        label(d, (x0 + x1) / 2, y + 60, "1 millimetre (drawn 900× bigger)", INK, 30, "mm", "SemiBold")
        n = int(100 * smooth((el - 0.2) / 2.5)); r = ppmm / 200
        for j in range(n): cell(d, x0 + r + j * 2 * r, y - 30, r - 0.5)
        if n: tag(d, x0 + min(n, 100) * 2 * r, y - 75, f"{n}", BALL, 30)
        cx, cy, R = W / 2, 780, 170
        cell(d, cx, cy, R); tag(d, cx, cy + R + 45, "one cell, magnified", INK, 30)
        d.line([(cx - R, cy - R - 30), (cx + R, cy - R - 30)], fill=INK, width=4)
        label(d, cx, cy - R - 62, "10 µm", INK, 32)
        return
    space(d)
    if key == "line":        # the line wraps the Earth 9.3 times
        cx, cy, R = W / 2, 930, 200
        earth(d, cx, cy, R)
        n = N_EARTH * smooth((el - 0.2) / 3.0)
        for j in range(int(n)):
            rr = R + 16 + j * 16; d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=BALL, width=6)
        part = n - int(n); rr = R + 16 + int(n) * 16
        if part > 0.01: d.arc([cx - rr, cy - rr, cx + rr, cy + rr], -90, -90 + 360 * part, fill=BALL, width=6)
        counter(d, f"× {n:.1f}", "times around the Earth")
        return
    if key == "moon":        # Earth-Moon to scale, the line stops one Earth short
        xe, xm, y, x1, p = earth_moon(d, F_MOON, BALL, el, f"{L_ALL:,.0f} km")
        if p > 0.95:
            d.line([(x1, y + 90), (xm, y + 90)], fill=LIGHT, width=4)
            for xx in (x1, xm): d.line([(xx, y + 75), (xx, y + 105)], fill=LIGHT, width=4)
            label(d, 790, y + 145, f"{SHORT:,.0f} km short", LIGHT, 32)
            label(d, 790, y + 188, f"≈ one Earth across ({EARTH_D_KM:,.0f} km)", (190, 195, 215), 28, "mm", "SemiBold")
        counter(d, f"{F_MOON * p:.0%}", "of the way to the Moon")
        return
    if key == "rbc":         # the red cells alone: halfway
        xe, xm, y, x1, p = earth_moon(d, L_RBC / MOON_KM, RBC_C, el, f"{L_RBC:,.0f} km")
        d.line([(xe + (xm - xe) * 0.5, y + 70), (xe + (xm - xe) * 0.5, y + 110)], fill=(150, 155, 180), width=3)
        label(d, xe + (xm - xe) * 0.5, y + 145, "halfway", (190, 195, 215), 30)
        for j, (x, r) in enumerate(((250, 60), (420, 48), (820, 60), (660, 44))): rbcd(d, x, 590 + (j % 2) * 30, r)
        tag(d, W / 2, 1180, f"each red blood cell: {RBC_UM} µm", RBC_C, 30)
        counter(d, f"{L_RBC / MOON_KM * p:.0%}", "red blood cells alone")
        return

def scene_ground(d, k, el):
    key = STAGES[k][0]
    if key == "make":        # a road: the new line grows at 65 km/h next to a car
        ground(d, 1150)
        d.rectangle([0, 1000, W, 1150], fill=ROAD)
        for x in range(-40, W, 160): d.rectangle([x + (-(el * 400) % 160), 1070, x + (-(el * 400) % 160) + 80, 1080], fill=(240, 240, 240))
        car(d, 640, 1050, 1.0)
        d.line([(0, 940), (500, 940)], fill=RBC_C, width=10); ball(d, 505, 940, 14)
        for x in range(30, 480, 40): rbcd(d, x - (el * 300) % 40, 940, 13)
        tag(d, 260, 880, f"new red cells: {GROW_MS:.0f} m a second", RBC_C, 30)
        rate = RBC_PER_S * min(1, el / 1.5)
        label(d, W / 2, 610, f"{rate / 1e6:.1f} million a second", INK, 64, "mm", "ExtraBold")
        label(d, W / 2, 685, f"each red cell lives about {LIFE_D} days", GREY, 34, "mm", "SemiBold")
        counter(d, f"{GROW_KMH:.0f} km/h", "as fast as a car", y=1290, subcol=INK)
        return
    if key == "answer":      # the new line, day by day, to the Moon in 246 days
        space(d)
        y = 900; xe, xm = 110, 970; s = (xm - xe) / MOON_KM
        glow(d, xe, y, max(6371 * s, 6), EARTHC); dot(d, xm, y, max(1737 * s, 4), MOONC)
        label(d, xe + 10, y + 50, "Earth", LIGHT, 30); label(d, xm - 10, y + 50, "Moon", LIGHT, 30)
        p = smooth((el - 0.2) / 3.0); days = MOON_DAYS * p; x1 = xe + (xm - xe) * p
        d.line([(xe, y), (x1, y)], fill=RBC_C, width=8); ball(d, x1, y, 12)
        months = days / (365.25 / 12)
        counter(d, f"day {days:.0f}", f"{months:.1f} months of new red cells", y=1300)
        return

def hook_scene(d, el):
    ground(d)
    person(d, 180, GY, 1.6)
    u = smooth(el / 2.5); n = int(6 + 60 * u)
    for j in range(n):
        x = 230 + j * 15; y = GY - 160 - j * 9
        if x > W + 20 or y < 520: break
        cell(d, x, y, 8)
    ball(d, min(230 + n * 15, W - 20), max(GY - 160 - n * 9, 520), 16)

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
        for j, part in enumerate(["every cell in you,", "in one line:", "how far?"]):
            d.text((W / 2, 250 + j * 112), part, font=fit(d, part, "ExtraBold", 96, W - 70), fill=BALL if j == 2 else INK, anchor="mm")
    elif kind == "stage":
        if STAGES[k][0] in ("make", "answer"): scene_ground(d, k, el)
        else: scene(d, k, el)
        sky = Image.new("RGB", (W, WY0 - 8)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2: card(d, k)
    else:
        ground(d); person(d, 200, GY, 1.3)
        for j in range(36): cell(d, 240 + j * 22, GY - 160 - j * 4, 9)
        for j, part in enumerate([f"{L_ALL:,.0f} km", "cells or blood vessels:", "which line is longer?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j == 0 else 76, W - 80), fill=BALL if j == 0 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 1100], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("37.2 trillion cells (Bianconi 2013)",
                               "newer count 30 trillion (Sender 2016): 300,000 km",
                               "every cell about 10 µm, touching, in one line",
                               "red cells: 25 trillion, 7.5 µm, live 120 days",
                               "bacteria not counted",
                               "every number worked out two ways")):
            d.text((140, 590 + j * 56), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
        draw_subscribe(d, W, 1010, font)
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=INK, anchor="mm")
    d.text((W / 2, 1855), ASSUME, font=fit(d, ASSUME, "Medium", 28, W - 60), fill=(30, 40, 30), anchor="mm")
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
        extra = {"s0": 0.5, "s2": 0.8, "s3": 0.8, "s4": 0.6, "s5": 0.6, "s6": 0.8}.get(key, 0.4)   # time to see the numbers land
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
    FX = {"count": ("wind", 0.4), "size": ("wind", 0.4), "line": ("wind", 0.3), "moon": ("wind", 0.3),
          "rbc": ("hit", 0.5), "make": ("wind", 0.4), "answer": ("hit", 3.0)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_cells_line.mp4", FPS)
    srt(subs, f"{D}/whatif_cells_line.srt")
    print("total", round(total, 1))
