"""What If 69 (29 Dec): "What if all the empty space in your body disappeared?" An atom as long as a football field has a nucleus of 1.7 mm,
a grain of sand. Squeezed to nuclear density you are 8 micrometres wide, a red blood cell, and still weigh 70 kg. Everyone on Earth:
1.7 cm3, less than a sugar cube. The Earth: 370 m. The Sun: 25 km. The twist: the last one is real, a neutron star. Every number two
ways in physics_empty_space.py.
Test arm: hook=vraag; topic=verdwijnt; end=volgende.
Hook (5 candidates; picked 1: the question itself, about the viewer's own body; also the YouTube title):
  1 "What if all the empty space in your body disappeared?"   <- picked
  2 "What if you were squeezed until no empty space was left?"
  3 "How small would you be without the empty space inside you?"
  4 "You are 99.9999999999996 percent empty."
  5 "All of humanity fits in a sugar cube."
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep69_empty_space.py"""
import json, math, os, random, re, subprocess, sys, urllib.request
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY, with_subscribe, draw_subscribe  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_empty_space import YOU_UM, ALL_CM3, ALL_SIDE_CM, EARTH_M, SUN_KM, GRAIN_MM, CORE_X, ESB, check

D = "/tmp/claude-0/whatif69"; W, H_PX, FPS = 1080, 1920, 30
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
STONE, REDC, SAND = (150, 154, 168), (205, 50, 55), (226, 190, 120)

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("atom", "a grain of sand", "the core of an atom as big as a football field",
     "You are made of atoms. Make one as long as a football field, and its core is a grain of sand. The rest is almost empty.",
     (("91 m", "the atom, blown up"), (f"{GRAIN_MM:.1f} mm", "its core")), "the core holds 99.9% of the weight", "atom = almost empty"),
    ("you", "8 micrometres", "that is all of you",
     "Take that space away, and you are as small as one of your own blood cells.",
     (("70 kg", "of you"), ("0.008 mm", "wide")), "one red blood cell is just as wide", "you = a blood cell"),
    ("floor", "still 70 kg", "on one tiny point",
     "But you still weigh seventy kilos. So you drop straight through the floor.",
     (("70 kg", "the same as before"), ("30+ times", "the pressure in Earth's core")), "no floor can hold that", "still 70 kg"),
    ("all", f"{ALL_CM3:.1f} cm³", "every person on Earth",
     "Now everyone on Earth. All eight billion of us together: smaller than a sugar cube.",
     (("8.2 billion", "people"), ("390 million t", "still the same weight")), f"a cube {ALL_SIDE_CM:.1f} cm wide", "everyone = a sugar cube"),
    ("earth", "370 metres", "the whole Earth",
     "The whole Earth? A ball three hundred and seventy metres wide. The Empire State Building is taller.",
     (("12,742 km", "wide today"), ("370 m", "without the space")), "mountains, oceans and all", "Earth = 370 m"),
    ("sun", "25 kilometres", "the whole Sun",
     "And the Sun? Twenty-five kilometres. It would sit on top of one city.",
     (("1.39 million km", "wide today"), ("25 km", "without the space")), "a little wider than Manhattan is long", "Sun = 25 km"),
    ("real", "this one is real", "a neutron star",
     "And that last one really happens. When a giant star dies, its heart is crushed just like this. We call it a neutron star.",
     (("about 20 km", "wide (NASA)"), ("more than a Sun", "in weight")), "a dead star the size of a city", None),
]
HOOK = "What if all the empty space in your body disappeared?"
OUTRO = with_subscribe("Assumptions: only the cores are left, packed side by side. Which what if next?")
ASSUME = "thought experiment · everything packed as tight as the core of an atom"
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


def lens(im, x, y, r, draw, bgc=(255, 236, 232)):
    """A magnifying glass: draw(q, r) paints its inside."""
    s_ = Image.new("RGB", (2 * r, 2 * r), bgc); q = ImageDraw.Draw(s_); draw(q, r)
    m = Image.new("L", (2 * r, 2 * r), 0); ImageDraw.Draw(m).ellipse([0, 0, 2 * r - 1, 2 * r - 1], fill=255)
    im.paste(s_, (int(x - r), int(y - r)), m); ImageDraw.Draw(im).ellipse([x - r, y - r, x + r, y + r], outline=INK, width=10)
def cell(d, x, y, r):
    dot(d, x, y, r, REDC); dot(d, x, y, r * 0.86, (222, 80, 80)); dot(d, x, y, r * 0.42, (190, 40, 48))
def cube(d, x, y, a, top, left, right):
    """An upright cube, bottom corner at (x, y), edge a."""
    c, s_ = a * 0.866, a * 0.5
    d.polygon([(x, y), (x - c, y - s_), (x - c, y - s_ - a), (x, y - a)], fill=left)
    d.polygon([(x, y), (x + c, y - s_), (x + c, y - s_ - a), (x, y - a)], fill=right)
    d.polygon([(x, y - a), (x - c, y - s_ - a), (x, y - 2 * s_ - a), (x + c, y - s_ - a)], fill=top)
def empire(d, x, y, h, col=(150, 145, 140)):
    """The Empire State Building up to the roof (381 m)."""
    dk = tuple(int(c * 0.8) for c in col)
    for w_, a, b in ((0.34, 0, 0.07), (0.25, 0.07, 0.24), (0.19, 0.24, 0.84), (0.14, 0.84, 0.93), (0.09, 0.93, 1.0)):
        d.rectangle([x - w_ * h / 2, y - b * h, x + w_ * h / 2, y - a * h], fill=col)
        for j in range(1, 6): d.line([(x - w_ * h / 2 + w_ * h * j / 6, y - b * h + 6), (x - w_ * h / 2 + w_ * h * j / 6, y - a * h)], fill=dk, width=4)
def sunball(d, x, y, r):
    for k in range(5, 0, -1): dot(d, x, y, r * (1 + 0.05 * k), tuple(int(SPACE[j] + (SUNC[j] - SPACE[j]) * (0.42 - 0.075 * k)) for j in range(3)))
    dot(d, x, y, r, SUNC); dot(d, x - r * 0.12, y - r * 0.12, r * 0.8, (255, 214, 96))

def scene(im, d, k, el):
    key = STAGES[k][0]
    if key == "atom":        # one atom exactly as wide as a football field is long, seen from above
        d.rectangle([0, WY0, W, WY1], fill=(88, 158, 84)); y = 970; x0, x1 = 90, 990; h = (x1 - x0) * 53.33 / 100
        d.rectangle([x0, y - h / 2, x1, y + h / 2], fill=(74, 142, 74), outline=LIGHT, width=6)
        for j in range(1, 10):
            xx = x0 + (x1 - x0) * j / 10; d.line([(xx, y - h / 2), (xx, y + h / 2)], fill=(200, 225, 200), width=3)
        p = smooth(el / 1.6); R = 450 * p
        if R > 5:
            lay = Image.new("L", (W, H_PX), 0); q = ImageDraw.Draw(lay)
            for j in range(6): q.ellipse([540 - R * (1 - j * 0.14), y - R * (1 - j * 0.14), 540 + R * (1 - j * 0.14), y + R * (1 - j * 0.14)], fill=46 + j * 14)
            im.paste(Image.new("RGB", (W, H_PX), (130, 190, 255)), (0, 0), lay)
            d.ellipse([540 - R, y - R, 540 + R, y + R], outline=LIGHT, width=7)
            for j in range(6):
                a = el * 1.5 + j * 1.05; rr = R * (0.5 + 0.42 * ((j * 7) % 5) / 5); dot(d, 540 + rr * math.cos(a), y + rr * math.sin(a), 11, (40, 80, 200))
        if el > 1.7: tag(d, 540, y - 330, "one atom", INK, 40)
        if el > 3.2:
            def grain(q, r): q.polygon([(r - 62, r + 20), (r - 40, r - 46), (r + 18, r - 60), (r + 64, r - 12), (r + 44, r + 48), (r - 22, r + 60)], fill=SAND); q.polygon([(r - 40, r - 46), (r + 18, r - 60), (r + 2, r - 8)], fill=(244, 216, 156))
            d.line([(540, y), (740, y + 190)], fill=INK, width=6); lens(im, 740, y + 190, 130, grain, (74, 142, 74))
            tag(d, 390, y + 190, "its core: 1.7 mm", BALL, 40)
        dot(d, 540, y, 5, BALL)
        return
    if key == "you":         # to scale: a red blood cell 7.8 um and you, 8.4 um
        ground(d, 1420); R = 440
        def inside(q, r):
            for j, (cx, cy) in enumerate(((0.26, 0.30), (1.58, 0.42), (0.34, 1.60), (1.66, 1.62), (0.98, 0.02), (0.96, 1.96))): cell(q, r * cx + 8 * math.sin(el + j), r * cy + 8 * math.cos(el * 0.8 + j), 128)
            cell(q, r * 0.62, r * 1.0, 128)
            u = smooth((el - 0.4) / 1.2); rr = lerp(330, 128 * YOU_UM / 7.82, u)
            dot(q, r * 1.36, r * 1.0, rr, BALL); q.ellipse([r * 1.36 - rr * 0.55, r - rr * 0.6, r * 1.36 - rr * 0.15, r - rr * 0.2], fill=(255, 170, 150))
        lens(im, W / 2, 945, R, inside)
        if el > 1.5: tag(d, W / 2 + 0.36 * R, 945, "you", INK, 46); tag(d, W / 2 - 0.38 * R, 945, "blood cell", INK, 36)
        return
    if key == "floor":       # the speck goes straight through the floor and on into the ground
        d.rectangle([0, 1000, W, WY1], fill=(150, 112, 78)); d.rectangle([0, 1150, W, WY1], fill=(122, 90, 64)); d.rectangle([0, 1310, W, WY1], fill=(98, 72, 54))
        d.rectangle([0, 960, W, 1004], fill=(206, 170, 120))
        for xx in range(0, W, 135): d.line([(xx, 960), (xx, 1004)], fill=(170, 135, 90), width=4)
        x = 640; u = max(0, el - 1.9); y = min(1460, lerp(620, 940, smooth(el / 1.7)) if el < 1.9 else 940 + 620 * u * u)
        if y > 960: d.rectangle([x - 9, 958, x + 9, y], fill=(40, 26, 20))
        person(d, 270, 960, 2.0); label(d, 270, 575, "you, before", GREY, 34)
        ball(d, x, y, 17)
        if el < 2.0: tag(d, x + 150, y, "you, now", BALL, 38)
        else:
            tag(d, 760, 740, "through the floor", BALL, 44)
            for j in range(7): a = j * 0.45 + 0.2; rr = 40 + 90 * min(1, (el - 2.0) * 2); dot(d, x + rr * math.cos(-a), 955 + rr * math.sin(-a), 8, (170, 135, 90))
        return
    if key == "all":         # to scale: a 1.5 cm sugar cube beside everyone, 1.2 cm
        d.rectangle([0, 1230, W, H_PX], fill=(196, 150, 108)); d.rectangle([0, 1230, W, 1246], fill=(160, 118, 80)); a = 230
        cube(d, 290, 1370, a, (255, 255, 255), (226, 228, 236), (240, 241, 246)); label(d, 290, 860, "a sugar cube", INK, 40)
        p = smooth(el / 3.0); b = a * ALL_SIDE_CM / 1.5 * max(0.05, p) ** (1 / 3)
        for j in range(46):
            r_ = random.Random(j); u = (el * 0.62 - r_.random() * 1.5)
            if 0 < u < 1: person(d, lerp(r_.randrange(420, 1060), 780, u), lerp(690, 1300, u * u), 0.55 * (1 - u) + 0.04, (60, 66, 90))
        cube(d, 780, 1370, b, (255, 140, 112), (214, 66, 42), BALL)
        if el > 2.4: label(d, 780, 925, "everyone on Earth", INK, 40)
        return
    if key == "earth":       # to scale: the roof at 381 m = 800 px
        ground(d, 1420); s_ = 800 / ESB; r = EARTH_M / 2 * s_
        empire(d, 170, 1420, 800)
        u = smooth((el - 0.1) / 1.7); rr = lerp(1500, r, u); earth(d, 655, 1420 - rr, rr)
        if u >= 1:
            y = 1420 - 2 * r; tag(d, 655, 1420 - r, "Earth: 370 m", BALL, 50)
            for xx in range(60, 1040, 40): d.line([(xx, 620), (xx + 20, 620)], fill=INK, width=4)
            tag(d, 170, 1330, "381 m", INK, 36)
        return
    if key == "sun":         # to scale: 25.5 km beside Manhattan, 21.6 km long
        space(d); px = 640 / SUN_KM; r = 320; u = smooth((el - 0.1) / 1.8); rr = lerp(1300, r, u)
        if u < 1:
            s_ = Image.new("RGB", (W - 60, WY1 - WY0), SPACE); q = ImageDraw.Draw(s_); sunball(q, W / 2 - 30, 880 - WY0, rr)
            m = Image.new("L", s_.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, s_.size[0] - 1, s_.size[1] - 1], radius=40, fill=255); im.paste(s_, (30, WY0), m)
        else:
            sunball(d, W / 2, 880, r); tag(d, W / 2, 880, "the Sun: 25 km", BALL, 50)
            L = 21.6 * px; x0 = W / 2 - L / 2; y = 1330
            pts = [(0, 0), (0.04, -24), (0.2, -44), (0.45, -48), (0.62, -40), (0.7, -26), (0.88, -20), (1, -8), (0.98, 14), (0.7, 20), (0.5, 40), (0.2, 34), (0.06, 26)]
            d.polygon([(x0 + a * L, y + b) for a, b in pts], fill=(120, 170, 120)); label(d, W / 2, y + 78, "Manhattan, 21.6 km long", LIGHT, 36)
        return
    space(d); x, y = W / 2, 960   # a giant star, the flash, the neutron star with its two beams
    if el < 2.6:
        sunball(d, x, y, 300 + 10 * math.sin(el * 3)); dot(d, x, y, 312 + 10 * math.sin(el * 3), (226, 92, 60)); dot(d, x - 30, y - 30, 240, (240, 122, 80)); tag(d, x, 1395, "a giant star", INK, 40)
    else:
        u = min(1, (el - 2.6) / 2.2)
        for j in range(3):
            R = u * (430 - j * 60)
            if R > 10: d.ellipse([x - R, y - R, x + R, y + R], outline=tuple(int(lerp(c, SPACE[i_], u * 0.75)) for i_, c in enumerate((255, 150 + j * 30, 110))), width=int(26 - 16 * u))
        a = el * 2.2
        for sg in (1, -1):
            ux, uy = sg * math.cos(a), sg * math.sin(a) * 0.9; L = 400
            d.polygon([(x, y), (x + ux * L - uy * 46, y + uy * L + ux * 46), (x + ux * L + uy * 46, y + uy * L - ux * 46)], fill=(120, 160, 240))
        for k_ in (3, 2, 1): dot(d, x, y, 46 * (1 + 0.3 * k_), (60 - k_ * 8, 90 - k_ * 14, 170 - k_ * 24))
        dot(d, x, y, 46, (225, 238, 255)); tag(d, x, 1395, "a neutron star", BALL, 46)

def hook_scene(im, d, el):   # you shrink away inside your own outline
    ground(d, 1700); s_ = 5.6; person(d, W / 2, 1700, s_, (178, 200, 226))
    u = smooth((el - 0.5) / 2.2); q = lerp(s_, 0.12, u); person(d, W / 2, lerp(1700, 1290, u), q)
    if u > 0.75: ball(d, W / 2, 1282, 15)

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
        for j, part in enumerate(["all the empty", "space in your body", "disappeared?"]):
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
        person(d, 300, 1560, 2.4); dot(d, 760, 1540, 11, BALL); d.ellipse([700, 1480, 820, 1600], outline=INK, width=7); d.line([(802, 1584), (862, 1644)], fill=INK, width=12)
        tag(d, 300, 1640, "you", INK, 44); tag(d, 700, 1400, "also you", BALL, 44)
        for j, part in enumerate(["70 kg of you", "in one blood cell"]):
            d.text((W / 2, 225 + j * 115), part, font=fit(d, part, "ExtraBold", 96, W - 80), fill=BALL if j else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 1050], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("packed as tight as the core of an atom",
                               "in real atoms, electrons fill that 'empty' space",
                               "nothing pushes back or blows apart",
                               "a person of 70 kg; everyone: 390 million tonnes",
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
        extra = {"s0": 0.6, "s1": 0.9, "s2": 0.9, "s3": 0.8, "s4": 0.6, "s5": 0.8, "s6": 0.8}.get(key, 0.4)   # time to see the numbers land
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
    FX = {"atom": ("wind", 0.2), "you": ("wind", 0.4), "floor": ("hit", 1.9), "all": ("hit", 2.6), "earth": ("hit", 1.6), "sun": ("wind", 0.3), "real": ("hit", 2.6)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_empty_space.mp4", FPS)
    srt(subs, f"{D}/whatif_empty_space.srt")
    print("total", round(total, 1))
