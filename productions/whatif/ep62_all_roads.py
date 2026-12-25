"""What If 62 (25 Dec): "What if every road on Earth was one straight road?" The CIA World Factbook counts 64,285,009 km
of roads (2013 estimate, paved and unpaved, by country). In one line: 1,604 times around the equator (40,075 km), 167
times the distance to the Moon (384,400 km), 43% of the way to the Sun (149.6 million km), past Venus at its closest
(38 million km). On foot at 5 km/h without stopping: 1,467 years (a start around the year 560). By car at 100 km/h
without stopping: 73.3 years, the average human lifetime (UN 2024: 73.3 years): a whole life at the wheel and never the
same metre twice. Every number two ways in physics_all_roads.py.
Test arm: hook=vraag; topic=schaal; end=keuze (the outro asks "Drive it or walk it: which would you pick?" instead of
"Which what if next?"; then the subscribe nudge as usual). The answer (73 years, a lifetime) only comes at the end.
Hook (5 candidates; picked 1: the question itself, an everyday thing against a huge scale):
  1 "What if every road on Earth was one straight road?"   <- picked (also the YouTube title)
  2 "Every road on Earth, joined into one: where does it end?"
  3 "Sixty-four million kilometres of road. In one line."
  4 "One road, made of every road on Earth: could you ever finish it?"
  5 "You could drive your whole life and never reach the end of this road."
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep62_all_roads.py"""
import json, math, os, random, re, subprocess, sys, urllib.request
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY, with_subscribe, draw_subscribe  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_all_roads import (ROAD_KM, EARTH_KM, MOON_KM, SUN_KM, VENUS_MIN, N_EARTH, N_MOON, F_SUN, DRIVE_YEARS,
                               WALK_YEARS, LIFE_YEARS, KM_PER_DRIVE_YEAR, DRIVE_KMH, WALK_KMH, check)

D = "/tmp/claude-0/whatif62"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, SPACE = (90, 95, 110), (250, 250, 252), (14, 18, 40)
EARTHC, LAND, MOONC, ROAD, DASH, SUNC, VENUSC = (60, 120, 220), (90, 170, 90), (200, 200, 210), (70, 72, 80), (240, 240, 240), (255, 200, 60), (235, 200, 150)
VOICE = ("am_michael", 1.15)
GY, TOP = 1400, 480
WY0, WY1 = 470, 1470
check()
START_YEAR = round((2026 - WALK_YEARS) / 10) * 10      # 559 -> "around the year 560"

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("total", "64 million km", "every road on Earth, added up",
     "Add them all up, highways to dirt tracks: sixty-four million kilometres of road.",
     ((f"{ROAD_KM:,}", "km of road (CIA, 2013)"), ("1", "straight road")), "paved and unpaved, every country", "64 million km"),
    ("earth", f"× {N_EARTH:,.0f}", "around the equator",
     "Around the equator, that's one thousand six hundred laps.",
     ((f"{EARTH_KM:,} km", "one lap of the Earth"), (f"{N_EARTH:,.0f} laps", "the road")), "around the whole planet", f"{N_EARTH:,.0f} × Earth"),
    ("moon", f"× {N_MOON:.0f}", "the distance to the Moon",
     "Aimed at the Moon, it gets there a hundred and sixty-seven times.",
     ((f"{MOON_KM:,} km", "to the Moon"), (f"{N_MOON:.0f} times", "the road")), "there, and there again", f"{N_MOON:.0f} × Moon"),
    ("sun", f"{F_SUN:.0%}", "of the way to the Sun",
     "Aimed at the Sun, it passes Venus at its closest, and ends forty-three percent of the way there.",
     (("149.6 million km", "to the Sun"), (f"{F_SUN:.0%}", "the road gets this far")), "past Venus at its closest: 38 million km", f"{F_SUN:.0%} to the Sun"),
    ("walk", f"{WALK_YEARS:,.0f} years", "on foot, without stopping",
     f"Walk it without ever stopping, and you need about one thousand four hundred and seventy years. You should have left around the year five sixty.",
     ((f"{WALK_KMH} km/h", "walking, day and night"), (f"{WALK_YEARS:,.0f} years", "to the end")), f"a start around the year {START_YEAR}", f"walk {WALK_YEARS:,.0f} yrs"),
    ("drive", f"{DRIVE_YEARS:.0f} years", "by car, without stopping",
     "Drive it at a hundred kilometres an hour, day and night: seventy-three years.",
     ((f"{DRIVE_KMH} km/h", "day and night"), (f"{DRIVE_YEARS:.1f} years", "to the end")), f"{KM_PER_DRIVE_YEAR:,.0f} km every year", f"drive {DRIVE_YEARS:.0f} yrs"),
    ("life", "one lifetime", "that is how long people live",
     "That is almost exactly how long the average person lives. A whole life at the wheel, and you'd never see the same metre twice.",
     ((f"{DRIVE_YEARS:.1f} years", "the drive"), (f"{LIFE_YEARS} years", "average life (UN, 2024)")), "never the same metre twice", None),
]
HOOK = "What if every road on Earth was one straight road?"
OUTRO = with_subscribe("Assumptions: every road counted by country, laid end to end, no stops. Drive it or walk it: which would you pick? Tell me.")
ASSUME = "thought experiment · 64,285,009 km of roads (CIA World Factbook, 2013) in one line"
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


def car(d, x, y, s=1.0):
    d.rounded_rectangle([x - 110 * s, y - 70 * s, x + 110 * s, y - 20 * s], radius=int(14 * s), fill=(40, 110, 200))
    d.rounded_rectangle([x - 60 * s, y - 115 * s, x + 50 * s, y - 66 * s], radius=int(14 * s), fill=(40, 110, 200))
    d.rectangle([x - 48 * s, y - 106 * s, x + 38 * s, y - 72 * s], fill=(200, 230, 255))
    for wx in (-65, 65): dot(d, x + wx * s, y - 18 * s, 22 * s, INK); dot(d, x + wx * s, y - 18 * s, 9 * s, (180, 180, 190))
def piece(d, x, y, ang, L=120, w=30):
    """One short piece of road, centred on (x, y), turned by ang."""
    ux, uy = math.cos(ang), math.sin(ang)
    d.line([(x - ux * L / 2, y - uy * L / 2), (x + ux * L / 2, y + uy * L / 2)], fill=ROAD, width=w)
    d.line([(x - ux * L / 6, y - uy * L / 6), (x + ux * L / 6, y + uy * L / 6)], fill=DASH, width=4)
def road(d, y0, y1, el, speed):
    d.rectangle([0, y0, W, y1], fill=ROAD); ym = (y0 + y1) / 2; off = -(el * speed) % 160
    for x in range(-160, W + 160, 160): d.rectangle([x + off, ym - 5, x + off + 80, ym + 5], fill=DASH)
def walker(d, x, y, el, s=1.0):
    sw = math.sin(el * 7) * 24 * s
    dot(d, x, y - 150 * s, 26 * s, INK)
    d.line([(x, y - 124 * s), (x, y - 50 * s)], fill=INK, width=int(10 * s))
    d.line([(x, y - 50 * s), (x - sw, y)], fill=INK, width=int(10 * s)); d.line([(x, y - 50 * s), (x + sw, y)], fill=INK, width=int(10 * s))
    d.line([(x, y - 112 * s), (x + sw * 0.9, y - 66 * s)], fill=INK, width=int(9 * s)); d.line([(x, y - 112 * s), (x - sw * 0.9, y - 66 * s)], fill=INK, width=int(9 * s))
def bar(d, x0, x1, y, frac, col, lab, h=46):
    d.rounded_rectangle([x0, y - h / 2, x1, y + h / 2], radius=h // 2, fill=(255, 255, 255))
    if frac > 0.03: d.rounded_rectangle([x0, y - h / 2, x0 + (x1 - x0) * frac, y + h / 2], radius=h // 2, fill=col)
    label(d, x0, y - h / 2 - 30, lab, INK, 32, "lm")

PIECES = [(random.Random(100 + j).randrange(110, W - 110), random.Random(200 + j).randrange(600, 1240), random.Random(300 + j).random() * math.pi) for j in range(27)]
def scene(d, k, el):
    key = STAGES[k][0]
    if key == "total":       # loose pieces of road turn and join into one straight road
        ground(d, WY0)   # seen from above: one green map
        u = smooth((el - 0.3) / 2.6)
        for j, (x, y, a) in enumerate(PIECES):
            piece(d, lerp(x, -480 + j * 78, u), lerp(y, 1000, u), a * (1 - u), L=lerp(120, 82, u))
        km = ROAD_KM * smooth((el - 0.3) / 3.0)
        counter(d, f"{km:,.0f} km", "all the world's roads, end to end", y=1300, subcol=INK)
        return
    if key in ("walk", "drive", "life"):
        ground(d, 1150); road(d, 1000, 1150, el, {"walk": 90, "drive": 900, "life": 900}[key])
        if key == "walk":    # a walker, and a timeline from the year 560 to today
            walker(d, 420, 1080, el, 1.25)
            p = smooth((el - 0.3) / 4.5); yrs = WALK_YEARS * p
            x0, x1, y = 130, 950, 720
            d.line([(x0, y), (x1, y)], fill=INK, width=8)
            for xx in (x0, x1): d.line([(xx, y - 26), (xx, y + 26)], fill=INK, width=6)
            label(d, x0, y + 62, f"year {START_YEAR}", INK, 34); label(d, x1, y + 62, "today", INK, 34)
            ball(d, lerp(x0, x1, p), y, 20)
            label(d, W / 2, 610, f"{WALK_KMH} km/h, day and night", GREY, 38, "mm", "SemiBold")
            counter(d, f"{yrs:,.0f} years", "of walking, never stopping", y=1290, subcol=INK)
        elif key == "drive": # the car, and the driver's age counting up
            car(d, 470, 1075, 1.15)
            p = smooth((el - 0.3) / 3.6); age = DRIVE_YEARS * p
            label(d, W / 2, 640, f"age {age:.0f}", INK, 120, "mm", "ExtraBold")
            label(d, W / 2, 745, "start at birth, never stop", GREY, 38, "mm", "SemiBold")
            counter(d, f"{DRIVE_KMH} km/h", "day and night, no fuel stops", y=1290, subcol=INK)
        else:                # the drive and an average life: two bars of the same length
            car(d, 470, 1075, 1.15)
            p = smooth((el - 0.2) / 2.2)
            bar(d, 120, 960, 640, p, BALL, f"the drive: {DRIVE_YEARS:.1f} years")
            bar(d, 120, 960, 800, p * LIFE_YEARS / DRIVE_YEARS, EARTHC, f"an average life: {LIFE_YEARS} years")
            label(d, W / 2, 905, "average life expectancy at birth, world, 2024", GREY, 28, "mm", "SemiBold")
            counter(d, "never the same metre twice", f"{ROAD_KM:,} km, driven once", y=1290, subcol=INK)
        return
    space(d)
    if key == "earth":       # ring after ring around the Earth
        cx, cy, R = W / 2, 930, 190
        earth(d, cx, cy, R)
        n = N_EARTH * smooth((el - 0.2) / 2.6); per = 200
        for j in range(int(n // per) + 1):
            rr = R + 16 + j * 16; part = min(1, (n - j * per) / per)
            if part >= 1: d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=BALL, width=7)
            elif part > 0.01: d.arc([cx - rr, cy - rr, cx + rr, cy + rr], -90, -90 + 360 * part, fill=BALL, width=7)
        label(d, cx, 560, "each ring drawn = 200 laps", (190, 195, 215), 30, "mm", "SemiBold")
        counter(d, f"× {n:,.0f}", "times around the Earth")
        return
    if key == "moon":        # Earth-Moon to scale: the road goes there again and again
        y = 900; xe, xm = 110, 970; s = (xm - xe) / MOON_KM
        glow(d, xe, y, max(6371 * s, 6), EARTHC); dot(d, xm, y, max(1737 * s, 4), MOONC)
        label(d, xe + 10, y + 50, "Earth", LIGHT, 30); label(d, xm - 30, y + 50, "Moon", LIGHT, 30)
        label(d, (xe + xm) / 2, y - 140, "384,400 km  (sizes and distance to scale)", (190, 195, 215), 28, "mm", "SemiBold")
        n = N_MOON * smooth((el - 0.2) / 2.8)
        ph = (el * 1.6) % 2; f = ph if ph < 1 else 2 - ph
        if n >= N_MOON - 0.5: f = 1
        d.line([(xe, y), (xm, y)] if n >= 1 else [(xe, y), (lerp(xe, xm, f), y)], fill=BALL, width=6)
        ball(d, lerp(xe, xm, f), y, 12)
        counter(d, f"× {n:.0f}", "times the way to the Moon")
        return
    if key == "sun":         # Earth to Sun, distances to scale: past Venus, 43% of the way
        y = 900; xe, xm = 110, 950
        glow(d, xm, y, 46, SUNC); glow(d, xe, y, 9, EARTHC)
        label(d, xe + 10, y + 52, "Earth", LIGHT, 30); label(d, xm, y + 110, "Sun", LIGHT, 30)
        label(d, (xe + xm) / 2, y - 250, "149.6 million km  (distances to scale, sizes not)", (190, 195, 215), 28, "mm", "SemiBold")
        xv = lerp(xe, xm, VENUS_MIN / SUN_KM)
        dot(d, xv, y - 34, 9, VENUSC); d.line([(xv, y - 22), (xv, y + 22)], fill=VENUSC, width=3)
        label(d, xv + 20, y - 120, "Venus at its closest", VENUSC, 30); label(d, xv + 20, y - 82, "38 million km", VENUSC, 28, "mm", "SemiBold")
        p = smooth((el - 0.2) / 3.0); x1 = lerp(xe, lerp(xe, xm, F_SUN), p)
        d.line([(xe, y), (x1, y)], fill=BALL, width=8); ball(d, x1, y, 13)
        if p > 0.95: tag(d, x1 + 40, y + 130, "the road ends here: 64 million km", BALL, 30)
        counter(d, f"{F_SUN * p:.0%}", "of the way to the Sun")
        return

def hook_scene(d, el):       # a road running to the horizon, the red ball rolling away on it
    ground(d, 900)
    vx, vy = W / 2, 900
    d.polygon([(vx - 6, vy), (vx + 6, vy), (W / 2 + 330, H_PX), (W / 2 - 330, H_PX)], fill=ROAD)
    for j in range(9):
        a = ((j + el * 1.2) % 9) / 9; b = a + 0.035
        ya, yb = vy + (H_PX - vy) * a ** 2.2, vy + (H_PX - vy) * min(1, b) ** 2.2
        wa, wb = 2 + 10 * a ** 2.2, 2 + 10 * b ** 2.2
        d.polygon([(vx - wa, ya), (vx + wa, ya), (vx + wb, yb), (vx - wb, yb)], fill=DASH)
    u = smooth(el / 3.0); a = 1 - 0.8 * u
    ball(d, vx + 150 * a ** 2.2, vy + (1500 - vy) * a ** 2.2, 12 + 50 * a ** 2.2)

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
        for j, part in enumerate(["every road on Earth,", "one straight road:", "how far?"]):
            d.text((W / 2, 250 + j * 112), part, font=fit(d, part, "ExtraBold", 96, W - 70), fill=BALL if j == 2 else INK, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        sky = Image.new("RGB", (W, WY0 - 8)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2: card(d, k)
    else:
        ground(d, 1330); road(d, 1180, 1330, el, 500)
        car(d, 720, 1255, 1.0); walker(d, 300, 1262, el, 1.0)
        for j, part in enumerate([f"{ROAD_KM:,} km", "drive it or walk it:", "which would you pick?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j == 0 else 76, W - 80), fill=BALL if j == 0 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 1050], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate((f"{ROAD_KM:,} km of roads (CIA World Factbook, 2013)",
                               "paved and unpaved, counted by country",
                               "laid end to end in one straight line",
                               "100 km/h or 5 km/h, never stopping",
                               "every number worked out two ways")):
            d.text((140, 590 + j * 56), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
        draw_subscribe(d, W, 950, font)
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=INK, anchor="mm")
    if kind == "hook": d.rectangle([0, 1822, W, 1888], fill=GROUND)   # keeps the small line readable over the road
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
        extra = {"s0": 1.6, "s1": 1.4, "s2": 1.4, "s3": 1.2, "s4": 0.6, "s5": 1.6, "s6": 0.9}.get(key, 0.4)   # time to see the numbers land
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
    FX = {"total": ("wind", 0.4), "earth": ("wind", 0.3), "moon": ("wind", 0.3), "sun": ("wind", 0.3),
          "walk": ("wind", 0.4), "drive": ("wind", 0.3), "life": ("hit", 0.4)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_all_roads.mp4", FPS)
    srt(subs, f"{D}/whatif_all_roads.srt")
    print("total", round(total, 1))
