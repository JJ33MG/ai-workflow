"""What If 68 (28 Dec): "What if you stacked toy bricks all the way to the Moon?" One brick is 9.6 mm high. As tall as you: 182
bricks. The Eiffel Tower: 34,375. At about 3.6 km (375,000 bricks) the bottom brick gives way: an engineering lab measured 4,240 N, 432 kg
(Open University for BBC News, 2012). With bricks that never break: 10.4 million to the edge of space, 40 billion to the Moon. One a second,
day and night: 1,269 years. The twist: shared between 8.2 billion people it is five bricks each. Every number two ways in
physics_brick_moon.py.
Test arm: hook=vraag; topic=schaal; end=keuze (the outro asks "would you give your five, or keep them?").
Hook (5 candidates; picked 1: the question itself, an everyday toy against an enormous distance; also the YouTube title):
  1 "What if you stacked toy bricks all the way to the Moon?"   <- picked
  2 "How many toy bricks does it take to reach the Moon?"
  3 "This toy brick is one step on the way to the Moon."
  4 "Forty billion toy bricks. One tower."
  5 "You own a piece of a tower to the Moon."
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep68_brick_moon.py"""
import json, math, os, random, re, subprocess, sys, urllib.request
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY, with_subscribe, draw_subscribe  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_brick_moon import (N_PERSON, N_EIFFEL, N_CRUSH, CRUSH_KM, LOAD_KG, N_SPACE, N_MOON, YEARS, EACH, MOON_KM, check)

D = "/tmp/claude-0/whatif68"; W, H_PX, FPS = 1080, 1920, 30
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
START_YEAR = round((2026 - YEARS) / 10) * 10      # 757 -> "around the year 760"
BRICKS = [(222, 60, 50), (250, 190, 40), (40, 120, 215), (60, 165, 85)]

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("person", f"{N_PERSON:.0f} bricks", "as tall as you",
     "One brick is about a centimetre high. A hundred and eighty-two of them, and the tower is as tall as you.",
     (("9.6 mm", "one brick"), ("1.75 m", "the tower")), "you, in toy bricks", f"{N_PERSON:.0f} = you"),
    ("eiffel", "34,000 bricks", "as tall as the Eiffel Tower",
     "Thirty-four thousand, and it stands next to the Eiffel Tower.",
     ((f"{N_EIFFEL:,.0f}", "bricks"), ("330 m", "the tower")), "still only one brick wide", "34,000 = Eiffel Tower"),
    ("crush", f"{CRUSH_KM:.1f} km", "the bottom brick gives way",
     "At three point six kilometres, the bottom brick gives way. Engineers squeezed real ones in a lab: each held four hundred and thirty-two kilos.",
     (("375,000", "bricks on top"), (f"{LOAD_KG:.0f} kg", "is what one can carry")), "measured by the Open University", "3.6 km = crushed"),
    ("space", "10 million", "bricks to the edge of space",
     "So say ours never break. Ten million bricks, and you reach the edge of space.",
     ((f"{N_SPACE / 1e6:.1f} million", "bricks"), ("100 km", "the edge of space")), "11 times as high as Mount Everest", "10 million = space"),
    ("moon", "40 billion", "bricks to the Moon",
     "The Moon? Forty billion bricks.",
     ((f"{MOON_KM:,.0f} km", "to the Moon"), (f"{N_MOON / 1e9:.0f} billion", "bricks")), "one single stack", "40 billion = Moon"),
    ("time", f"{YEARS:,.0f} years", "at one brick a second",
     f"Stack one every second, day and night, and it takes almost one thousand three hundred years. You should have started around the year seven sixty.",
     (("1 per second", "never stopping"), (f"{YEARS:,.0f} years", "to the Moon")), f"a start around the year {START_YEAR}", f"{YEARS:,.0f} years"),
    ("five", "5 bricks", "from every person on Earth",
     "But share the work. If everyone on Earth brings just five bricks, the tower reaches the Moon.",
     (("8.2 billion", "people (UN, 2024)"), ("5 each", "= 41 billion bricks")), "one small handful per person", None),
]
HOOK = "What if you stacked toy bricks all the way to the Moon?"
OUTRO = with_subscribe("Assumptions: one straight stack, bricks that never break. Would you give your five, or keep them? Tell me.")
ASSUME = "thought experiment · standard 2×2 toy bricks, 9.6 mm high, stacked in one straight line"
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


def brick(d, x, y, w, col, squash=1.0, alpha=None):
    """One 2x2 toy brick from the side, bottom edge centred on (x, y); real proportions 15.8 x 9.6 mm."""
    h = w * 9.6 / 15.8 * squash; ww = w * (1 + (1 - squash) * 0.5); st = w * 0.108 * squash
    dark = tuple(int(c * 0.72) for c in col)
    for sx in (-0.253, 0.253): d.rectangle([x + sx * ww - w * 0.152, y - h - st, x + sx * ww + w * 0.152, y - h], fill=dark)
    d.rectangle([x - ww / 2, y - h, x + ww / 2, y], fill=col)
    d.rectangle([x - ww / 2, y - max(2, h * 0.1), x + ww / 2, y], fill=dark)
    return h
def tower(d, x, y0, y1, w=14, step=26):
    """The tower far away: a thin line in the brick colours, from the ground y0 up to y1."""
    y = y0; j = 0
    while y > y1:
        yy = max(y1, y - step); d.rectangle([x - w / 2, yy, x + w / 2, y], fill=BRICKS[j % 4]); y = yy; j += 1
def lens(im, x, y, r, el, speed=1.0, bgc=(235, 243, 255)):
    """A magnifying glass on the tower: the single bricks going by."""
    s_ = Image.new("RGB", (2 * r, 2 * r), bgc); q = ImageDraw.Draw(s_); w = r * 0.95; h = w * 9.6 / 15.8
    off = (el * speed * h) % (4 * h)
    for j in range(-5, 10): brick(q, r, 2 * r - j * h + off, w, BRICKS[j % 4])
    m = Image.new("L", (2 * r, 2 * r), 0); ImageDraw.Draw(m).ellipse([0, 0, 2 * r - 1, 2 * r - 1], fill=255)
    im.paste(s_, (int(x - r), int(y - r)), m)
    ImageDraw.Draw(im).ellipse([x - r, y - r, x + r, y + r], outline=INK, width=10)
def eiffel(d, x, y, h, col=(120, 95, 75)):
    pts = [(0.19, 0), (0.115, 0.17), (0.07, 0.35), (0.032, 0.62), (0.014, 0.84), (0.004, 0.92), (0.004, 1.0)]
    d.polygon([(x - a * h, y - b * h) for a, b in pts] + [(x + a * h, y - b * h) for a, b in reversed(pts)], fill=col)
    d.pieslice([x - 0.105 * h, y - 0.115 * h, x + 0.105 * h, y + 0.115 * h], 180, 360, fill=tuple(int(SKY1[c] * 0.3 + SKY2[c] * 0.7) for c in range(3)))
    d.polygon([(x - 0.045 * h, y - 0.185 * h), (x + 0.045 * h, y - 0.185 * h), (x + 0.022 * h, y - 0.335 * h), (x - 0.022 * h, y - 0.335 * h)], fill=(165, 205, 255))
    for a, b in ((0.125, 0.17), (0.08, 0.35), (0.026, 0.84)): d.rectangle([x - a * h, y - b * h - 7, x + a * h, y - b * h + 7], fill=tuple(int(c * 0.8) for c in col))

def scene(im, d, k, el):
    key = STAGES[k][0]
    if key == "person":      # bricks click on top of each other in the glass; the tower grows to 1.75 m next to a person
        ground(d, GY); px = 700; p = smooth((el - 0.3) / 3.4)
        person(d, 330, GY, px / 176)
        tower(d, 560, GY, GY - px * p, 10, 16)
        d.line([(200, GY - px), (640, GY - px)], fill=GREY, width=4)
        label(d, 640, GY - px - 32, "1.75 m", GREY, 34, "rm")
        r = 185; cx, cy = 830, 960
        d.line([(566, cy), (cx - r, cy)], fill=INK, width=5)
        lens(im, cx, cy, r, el * (1 - 0.0), 1.4)
        tag(d, cx, cy + r + 50, "one brick: 9.6 mm", INK, 32)
        tag(d, cx, cy - r - 50, f"{N_PERSON * p:.0f} bricks", BALL, 44)
        return
    if key == "eiffel":      # to scale: 330 m = 780 px
        ground(d, GY); px = 780; p = smooth((el - 0.3) / 2.4)
        eiffel(d, 350, GY, px)
        tower(d, 620, GY, GY - px * p, 12)
        d.line([(340, GY - px), (640, GY - px)], fill=GREY, width=4); label(d, 660, GY - px, "330 m", GREY, 38, "lm")
        lens(im, 850, 1010, 150, el, 2.2); d.line([(627, 1010), (700, 1010)], fill=INK, width=5)
        tag(d, 850, 1010 + 200, f"{N_EIFFEL * p:,.0f}", BALL, 46)
        return
    if key == "crush":       # the bottom brick, seen up close, flattens under the load
        ground(d, 1330)
        p = smooth((el - 0.8) / 3.6); sq = 1 - 0.55 * smooth((el - 3.4) / 1.2)
        w = 380; x, y0 = 400, 1330
        h = brick(d, x, y0, w, BRICKS[0], sq); y = y0 - h
        for j in range(1, 6):
            if y < 480: break
            y -= brick(d, x, y, w, BRICKS[j % 4])
        # wide stages keep the bricks inside the picture: the sky strip is pasted over the top afterwards
        d.line([(x + 330, y0 - h * 0.5), (x + 250, y0 - h * 0.5)], fill=INK, width=8)
        d.polygon([(x + 225, y0 - h * 0.5), (x + 258, y0 - h * 0.5 - 20), (x + 258, y0 - h * 0.5 + 20)], fill=INK)
        label(d, x + 345, y0 - h * 0.5, "bottom brick", INK, 38, "lm")
        tag(d, 840, 800, f"{CRUSH_KM * p:.1f} km", BALL, 62); label(d, 840, 870, "of bricks on top", INK, 34)
        tag(d, 840, 980, f"{LOAD_KG * p:.0f} kg", INK, 54)
        if sq < 0.6: tag(d, 840, 1100, "it gives way", BALL, 46)
        return
    if key == "space":       # to scale: 100 km = 780 px, from the ground into the dark
        y0, yT = 1420, 560; km = (y0 - 640) / 100
        for y in range(WY0, y0, 4):
            u = (y - WY0) / (y0 - WY0); u = u ** 1.6
            d.rectangle([30, y, W - 30, y + 4], fill=tuple(int(SPACE[c] * (1 - u) + SKY1[c] * u) for c in range(3)))
        for x_, y_, s_, c in STARS:
            if y_ < 850: d.ellipse([x_ - s_ / 2, y_ - s_ / 2, x_ + s_ / 2, y_ + s_ / 2], fill=(c, c, 255))
        d.rectangle([30, y0, W - 30, WY1], fill=GROUND)
        e = 8.849 * km; d.polygon([(620, y0), (740, y0 - e), (860, y0)], fill=(105, 110, 125)); d.polygon([(718, y0 - e * 0.82), (740, y0 - e), (762, y0 - e * 0.82)], fill=LIGHT)
        label(d, 740, y0 - e - 30, "Mount Everest, 8.8 km", LIGHT, 32)
        for xx in range(60, W - 60, 44): d.line([(xx, y0 - 100 * km), (xx + 24, y0 - 100 * km)], fill=(255, 220, 120), width=5)
        label(d, 1000, y0 - 100 * km - 34, "edge of space, 100 km", (255, 220, 120), 36, "rm")
        p = smooth((el - 0.8) / 3.2); tower(d, 330, y0, y0 - 100 * km * p, 14)
        ball(d, 330, y0 - 100 * km * p - 16, 16)
        tag(d, 740, 1000, f"{N_SPACE / 1e6 * p:.1f} million", BALL, 54); label(d, 740, 1062, "bricks", LIGHT, 32)
        return
    if key == "moon":
        space(d); y = 900; xe, xm = 110, 970; s = (xm - xe) / MOON_KM
        p = smooth((el - 0.2) / 2.3)
        x = xe; j = 0; xend = lerp(xe, xm, p)
        while x < xend: d.rectangle([x, y - 5, min(xend, x + 26), y + 5], fill=BRICKS[j % 4]); x += 26; j += 1
        glow(d, xe, y, max(6371 * s, 6), EARTHC); dot(d, xm, y, max(1737 * s, 4), MOONC); ball(d, min(xend, xm - 26), y, 13)
        label(d, xe + 10, y + 56, "Earth", LIGHT, 34); label(d, xm - 30, y + 56, "Moon", LIGHT, 34)
        label(d, (xe + xm) / 2, y - 140, "384,400 km  (sizes and distance to scale)", (190, 195, 215), 32, "mm", "SemiBold")
        counter(d, f"{N_MOON / 1e9 * p:.0f} billion", "bricks", y=1250)
        return
    if key == "time":        # one brick a second lands on the stack; the timeline runs from the year 760 to today
        ground(d, GY); x = 270; w = 230; h = w * 9.6 / 15.8; n = int(el); fr_ = el - n
        base = GY; vis = 3
        for j in range(vis): brick(d, x, base - j * h, w, BRICKS[(n + j) % 4])
        fall = min(1, fr_ / 0.45); brick(d, x, lerp(700, base - vis * h, fall * fall), w, BRICKS[(n + vis) % 4])
        label(d, x, 545, "1 brick a second", INK, 38)
        p = smooth((el - 0.3) / 5.0); x0, x1, y = 480, 1000, 900
        d.line([(x0, y), (x1, y)], fill=INK, width=8)
        for xx in (x0, x1): d.line([(xx, y - 24), (xx, y + 24)], fill=INK, width=6)
        label(d, x0 + 10, y + 62, f"year {START_YEAR}", INK, 36); label(d, x1 - 20, y + 62, "today", INK, 36)
        ball(d, lerp(x0, x1, p), y, 20)
        tag(d, 740, 730, f"{YEARS * p:,.0f} years", BALL, 60)
        return
    # five: a crowd, everyone holding up five bricks; five big ones in front
    ground(d, 1000)
    rows = ((1010, 0.42, 15), (1085, 0.52, 12), (1175, 0.64, 10), (1285, 0.80, 8))
    for r_, (y, s_, n) in enumerate(rows):
        for j in range(n):
            x = 70 + (j + 0.5 * (r_ % 2) + 0.25) * (W - 140) / n
            if el * 9 < (j + r_ * 2) * 0.6: continue
            person(d, x, y, s_, (60 + r_ * -10, 66 - r_ * 10, 90 - r_ * 8))
            for b in range(5): brick(d, x + 34 * s_, y - 74 * s_ - b * 17 * s_, 28 * s_, BRICKS[b % 4])
    w = 170; h = w * 9.6 / 15.8
    for b in range(5):
        u = smooth((el - 0.3 - b * 0.35) / 0.4)
        if u > 0: brick(d, W / 2 - 2 * 195 + b * 195, lerp(560, 740, u), w, BRICKS[b % 4])
    if el > 2.6: tag(d, W / 2, 830, "5 bricks each × 8.2 billion people", BALL, 44)

def hook_scene(im, d, el):   # looking up along the tower, the Moon at the top
    ground(d, 1700)
    dot(d, W / 2 + 250, 740, 130, (225, 228, 238)); [dot(d, W / 2 + 250 + a, 740 + b, r, (200, 204, 216)) for a, b, r in ((-45, -30, 26), (40, 20, 34), (-20, 55, 18), (55, -50, 14))]
    w0 = 330; y = 1700.0; j = 0; n = 3 + el * 9
    bx = lambda yy: W / 2 + 60 + (1700 - yy) / (1700 - 740) * 180
    while j < n and y > 745:
        q = max(0.03, (y - 700) / 1000) ; w = w0 * q; brick(d, bx(y), y, w, BRICKS[j % 4]); y -= w * 9.6 / 15.8; j += 1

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
        hook_scene(im, d, el)
        for j, part in enumerate(["toy bricks,", "all the way", "to the Moon?"]):
            d.text((W / 2, 250 + j * 112), part, font=fit(d, part, "ExtraBold", 96, W - 70), fill=BALL if j == 2 else INK, anchor="mm")
    elif kind == "stage":
        scene(im, d, k, el)
        sky = Image.new("RGB", (W, WY0 - 8)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2: card(d, k)
    else:
        ground(d, 1330)
        person(d, 250, 1430, 1.7); person(d, 830, 1430, 1.7)
        for b in range(5): brick(d, 390, 1430 - b * 58, 95, BRICKS[b % 4])       # gives his five
        for b in range(5): brick(d, 830 + (b - 2) * 74, 1496, 68, BRICKS[b % 4])
        tag(d, 320, 1560, "give", BALL, 52); tag(d, 830, 1560, "keep", INK, 52)
        for j, part in enumerate(["5 bricks each", "give your five,", "or keep them?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j == 0 else 76, W - 80), fill=BALL if j == 0 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 1050], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("standard 2×2 toy bricks, 9.6 mm high each",
                               "one straight stack to the Moon (384,400 km)",
                               "above 3.6 km: bricks that never break",
                               "one brick a second, never stopping",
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
        extra = {"s0": 0.7, "s1": 0.9, "s2": 0.7, "s3": 0.9, "s4": 1.6, "s5": 0.5, "s6": 1.3}.get(key, 0.4)   # time to see the numbers land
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
    FX = {"person": ("hit", 0.4), "eiffel": ("wind", 0.3), "crush": ("hit", 3.6), "space": ("wind", 0.9), "moon": ("wind", 0.3),
          "time": ("hit", 0.5), "five": ("hit", 0.4)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_brick_moon.mp4", FPS)
    srt(subs, f"{D}/whatif_brick_moon.srt")
    print("total", round(total, 1))
