"""What If 27 (15 Dec): "What if you stretched out all the DNA in your body in one line?" One cell: 6.4 billion base pairs
x 0.34 nm = 2.18 m (Alberts: "approximately 2 meters", in a nucleus about 6 um wide). Of ~30 trillion cells (Sender, Fuchs &
Milo 2016) almost 90% are red blood cells and platelets with no nucleus and no DNA; ~3 trillion carry it. So 6.5 billion km:
163,000 times around the Earth, 17,000 times to the Moon, almost 22 round trips to the Sun, from the Sun out past Pluto
(39.5 au), and light needs 6 hours to run along it. Every number computed two ways in physics_dna.py.
The camera grows: a person and his 2.2 m thread, a grid of cells, the Earth wrapped, the Earth-Moon line to scale, rows of
trips to the Sun, the solar system to scale, a light pulse with a clock. Earlier answers stay as small chips under the
title; light sky and green, the red ball is the end of the thread; space scenes sit in a dark window under the sky."""
import math, os, random, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_dna import (BP_CELL, RISE_NM, CELLS_ALL, CELLS_DNA, EARTH_KM, MOON_KM, AU_KM, PLUTO_AU, PLUTO_KM, C_KMS, NUCLEUS_UM,
                         PERSON_M, per_cell_m, total_km, earths, moons, au, sun_round, light_s, light_h)
D = "/tmp/claude-0/whatif27"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, SPACE, STRAND2 = (90, 95, 110), (250, 250, 252), (14, 18, 40), (120, 70, 200)
EARTHC, LAND, MOONC, SUNC, NUC, RBC, CELLC = (60, 120, 220), (90, 170, 90), (200, 200, 210), (255, 205, 70), (120, 70, 200), (215, 60, 70), (255, 228, 205)
VOICE = ("am_michael", 1.15)
GY, TOP = 1400, 480                     # ground line and the top of the drawing area
WY0, WY1 = 470, 1470                    # the dark space window

CELL_M, TOT_KM, N_EARTH, N_MOON, N_AU, N_SUN, L_S, L_H = per_cell_m(), total_km(), earths(), moons(), au(), sun_round(), light_s(), light_h()
TOT_BKM = TOT_KM / 1e9
PLANETS = [("Mercury", 0.387), ("Venus", 0.723), ("Earth", 1.0), ("Mars", 1.524), ("Jupiter", 5.203), ("Saturn", 9.537),
           ("Uranus", 19.19), ("Neptune", 30.07), ("Pluto", PLUTO_AU)]
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("cell", f"{CELL_M:.1f} metres", "of DNA in every single cell",
     "Every cell holds six point four billion DNA letters. Stretched out: two point two metres. Packed in a nucleus too small to see.",
     (("6.4 billion", "letters (base pairs)"), ("× 0.34 nm", "each")), f"in a nucleus {NUCLEUS_UM:.0f} µm wide", f"{CELL_M:.1f} m a cell"),
    ("cells", "3 trillion cells", "carry it",
     "You have about thirty trillion cells. But most are red blood cells: no nucleus, no DNA. About three trillion cells carry it.",
     (("30 trillion", "all your cells"), ("3 trillion", "with a nucleus")), "red blood cells: no nucleus, no DNA", "3 trillion cells"),
    ("earth", f"{TOT_BKM:.1f} billion km", "of DNA, end to end",
     "Three trillion times two point two metres: six and a half billion kilometres. That wraps around the Earth a hundred and sixty-three thousand times.",
     (("40,075 km", "once around"), (f"{round(N_EARTH, -3):,.0f} ×", "around the Earth")), "3 trillion × 2.2 m", f"{TOT_BKM:.1f} billion km"),
    ("moon", f"{round(N_MOON, -3):,.0f} ×", "to the Moon",
     "Or to the Moon. Seventeen thousand times.",
     (("384,400 km", "to the Moon"), (f"{N_MOON / 2:,.0f}", "round trips")), "light needs 1.3 s for one trip", f"{round(N_MOON, -3):,.0f} × the Moon"),
    ("sun", f"{N_SUN:.1f} round trips", "to the Sun and back",
     "To the Sun, a hundred and fifty million kilometres away? Almost twenty-two round trips.",
     (("150 million km", "1 au, to the Sun"), (f"{N_AU:.1f} au", "your DNA")), "almost 22 times there and back", f"{round(N_SUN)} × Sun and back"),
    ("pluto", "past Pluto", "laid out straight from the Sun",
     "Laid out straight from the Sun, it runs right past Pluto.",
     (("5.9 billion km", "Pluto (average)"), (f"{TOT_BKM:.1f} billion km", "your DNA")), "the solar system, distances to scale", "past Pluto"),
    ("light", f"{L_H:.0f} hours", "for light to run along it",
     "And light, the fastest thing there is, needs six hours to run along it. All of it, from inside you.",
     (("8 min 19 s", "light: Sun → Earth"), (f"{int(L_H)} h {int(L_S % 3600 / 60):02d} min", "the whole line")), "light: 300,000 km every second", None),
]
HOOK = "What if you pulled all the DNA out of your body, and laid it in one line?"
OUTRO = "Assumptions: three trillion cells with a nucleus, two point two metres of DNA each, pulled perfectly straight. Which what if next?"
ASSUME = "thought experiment · 6.4 billion base pairs × 0.34 nm a cell · 3 trillion cells with a nucleus"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def loglerp(a, b, u): return math.exp(lerp(math.log(a), math.log(b), u))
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
def person(d, x, y, s=1.0, col=INK):
    w = lambda k: max(2, int(k * s))
    dot(d, x, y - 150 * s, 26 * s, col)
    d.line([(x, y - 124 * s), (x, y - 50 * s)], fill=col, width=w(10))
    d.line([(x, y - 50 * s), (x - 26 * s, y)], fill=col, width=w(10)); d.line([(x, y - 50 * s), (x + 26 * s, y)], fill=col, width=w(10))
    d.line([(x, y - 110 * s), (x - 34 * s, y - 70 * s)], fill=col, width=w(9)); d.line([(x, y - 110 * s), (x + 34 * s, y - 70 * s)], fill=col, width=w(9))
def helix(d, x, y0, y1, amp=26, period=90, phase=0.0, width=7):
    """A vertical double helix from y0 (bottom) up to y1: two strands and the rungs between them."""
    if y0 - y1 < 2: return
    n = max(2, int((y0 - y1) / 4)); pts1, pts2 = [], []
    for j in range(n + 1):
        y = y0 - (y0 - y1) * j / n; a = (y0 - y) / period * 2 * math.pi + phase
        pts1.append((x + amp * math.sin(a), y)); pts2.append((x - amp * math.sin(a), y))
        if j % 4 == 0: d.line([pts1[-1], pts2[-1]], fill=(255, 200, 190), width=3)
    d.line(pts2, fill=STRAND2, width=width, joint="curve"); d.line(pts1, fill=BALL, width=width, joint="curve")
def thread(d, x0, y0, x1, y1, amp=8, waves=10, col=BALL, width=5):
    """A wavy DNA thread from (x0, y0) to (x1, y1)."""
    L = math.dist((x0, y0), (x1, y1))
    if L < 2: return
    ux, uy = (x1 - x0) / L, (y1 - y0) / L; n = max(8, int(L / 6)); pts = []
    for j in range(n + 1):
        u = j / n; off = amp * math.sin(u * waves * 2 * math.pi)
        pts.append((x0 + ux * L * u - uy * off, y0 + uy * L * u + ux * off))
    d.line(pts, fill=col, width=width, joint="curve")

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

def tag(d, x, y, txt, col=INK, size=30, anchor="mm", fill=(255, 255, 255)):
    tw = d.textlength(txt, font=font("Bold", size))
    ax = {"mm": x - tw / 2, "lm": x, "rm": x - tw}[anchor]
    d.rounded_rectangle([ax - 12, y - size * 0.75, ax + tw + 12, y + size * 0.75], radius=12, fill=fill)
    d.text((ax, y), txt, font=font("Bold", size), fill=col, anchor="lm")

def counter(d, txt, sub, y=1395):
    tag(d, W / 2, y, txt, BALL, 50); label(d, W / 2, y + 52, sub, LIGHT, 28, "mm", "SemiBold")

# ---------- the solar system strip, distances to scale (Sun at the left) ----------
SX0, SX1 = 80, 1000
def ax(a, amax=45.5): return SX0 + (SX1 - SX0) * a / amax
def system(d, y, show_names=True):
    glow(d, SX0, y, 20, SUNC); label(d, SX0, y + 52, "Sun", SUNC, 28)
    for j, (name, a) in enumerate(PLANETS):
        x = ax(a); r = 9 if name == "Pluto" else 7 if a > 4 else 4
        d.arc([SX0 - (x - SX0), y - (x - SX0), x, y + (x - SX0)], -12, 12, fill=(70, 80, 120), width=2)   # a sliver of its orbit
        dot(d, x, y, r, (230, 230, 240) if name != "Pluto" else (215, 180, 150))
        if show_names and a > 4:
            yy = y - 46 if j % 2 else y + 50
            label(d, x, yy, name, LIGHT if name != "Pluto" else (255, 200, 170), 26 if name != "Pluto" else 32, "mm", "SemiBold")

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "cell":        # a person and next to him his DNA of one cell, unwound to scale; the nucleus it lives in
        ground(d); s = 330                                  # px per metre
        person(d, 230, GY, PERSON_M * s / 176)
        tag(d, 230, GY - PERSON_M * s - 40, "you  1.75 m", INK, 30)
        L = CELL_M * smooth((el - 0.4) / 3.6)
        for m in (1, 2):
            yy = GY - m * s; d.line([(420, yy), (470, yy)], fill=GREY, width=3); label(d, 410, yy, f"{m} m", GREY, 30, "rm")
        helix(d, 560, GY, GY - L * s, phase=el * 1.5)
        ball(d, 560, GY - L * s - 6, 16)
        tag(d, 560, GY - L * s - 52, f"{L:.2f} m", BALL, 38)
        # the nucleus: everything above, folded into 6 um
        cx, cy, r = 850, 780, 165
        dot(d, cx, cy, r, CELLC); d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(200, 150, 120), width=4)
        dot(d, cx, cy, 70, (205, 190, 240))
        rnd = random.Random(5); pts = [(cx, cy)]
        for _ in range(int(40 + 140 * smooth(el / 4))):
            a = rnd.random() * 2 * math.pi; rr = 55 * math.sqrt(rnd.random()); pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
        d.line(pts, fill=STRAND2, width=2, joint="curve")
        label(d, cx, cy + r + 40, "one cell", INK, 32); label(d, cx, cy + r + 80, f"nucleus ≈ {NUCLEUS_UM:.0f} µm", GREY, 28, "mm", "SemiBold")
        label(d, cx, cy - r - 36, "(drawing, not to scale)", GREY, 24, "mm", "SemiBold")
        return
    if key == "cells":       # 100 cells for 30 trillion: 90 lose their nucleus (red blood cells, platelets), 10 keep it
        ground(d)
        p = smooth((el - 2.6) / 2.4)
        cols, x0, y0, dx, dy = 10, 135, 590, 90, 78
        for j in range(100):
            r_, c_ = divmod(j, cols); x, y = x0 + c_ * dx, y0 + r_ * dy
            keep = (j * 37) % 100 < 10                     # scattered: every 10th cell keeps its nucleus
            if keep:
                dot(d, x, y, 33, CELLC); d.ellipse([x - 33, y - 33, x + 33, y + 33], outline=(200, 150, 120), width=3)
                dot(d, x, y, 14 + 4 * p, NUC)
            else:
                rc = tuple(int(lerp(CELLC[i], RBC[i], p)) for i in range(3))
                dot(d, x, y, 31, rc); dot(d, x, y, 12, tuple(int(lerp(NUC[i], (175, 40, 55)[i], p)) for i in range(3)))
        if el > 1.0: tag(d, W / 2, 530, "1 dot = 300 billion cells", INK, 30)
        if p > 0.5:
            tag(d, 300, 1395 - 40, "90: no nucleus, no DNA", RBC, 32)
            tag(d, 790, 1395 - 40, "10: with DNA", NUC, 32)
        return
    space(d)
    if key == "earth":       # the thread wraps the Earth; the counter runs to 163,000
        cx, cy, R = W / 2, 930, 210
        earth(d, cx, cy, R)
        p = smooth((el - 4.6) / 4.0)
        n = loglerp(1, N_EARTH, p) if el > 4.6 else 0
        loops = min(28, n)
        for j in range(int(loops)):
            rr = R + 10 + j * 4.2; d.ellipse([cx - rr, cy - rr * 0.98, cx + rr, cy + rr * 0.98], outline=BALL, width=3)
        part = loops - int(loops); rr = R + 10 + int(loops) * 4.2
        if part > 0.01 and loops < 28: d.arc([cx - rr, cy - rr * 0.98, cx + rr, cy + rr * 0.98], -90, -90 + 360 * part, fill=BALL, width=3)
        if el > 4.6: counter(d, f"× {n:,.0f}", "times around the Earth")
        else: counter(d, f"{TOT_BKM * smooth(el / 4.0):.1f} billion km", "of DNA in one line")
        return
    if key == "moon":        # Earth and Moon, distance AND sizes to scale; the ball runs to and fro, 17,000 times
        y = 900; xe, xm = 120, 960; s = (xm - xe) / MOON_KM
        re_, rm = 6371 * s, 1737 * s
        glow(d, xe, y, max(re_, 6), EARTHC); dot(d, xm, y, max(rm, 3), MOONC)
        label(d, xe, y + 50, "Earth", LIGHT, 30); label(d, xm, y + 50, "Moon", LIGHT, 30)
        label(d, (xe + xm) / 2, y - 120, "384,400 km  (sizes and distance to scale)", (190, 195, 215), 28, "mm", "SemiBold")
        p = smooth((el - 0.3) / 3.0); n = loglerp(1, N_MOON, p)
        rows = min(18, int(n))
        for j in range(rows): d.line([(xe, y + 110 + j * 12), (xm, y + 110 + j * 12)], fill=BALL, width=4)
        ph = (el * 0.9) % 2; u = ph if ph < 1 else 2 - ph
        ball(d, lerp(xe, xm, u), y, 13)
        counter(d, f"× {n:,.0f}", "to the Moon")
        return
    if key == "sun":         # rows of trips to the Sun and back: almost 22
        xs, xe = 120, 960; y0 = 580
        glow(d, xs, 560, 24, SUNC); label(d, xs + 50, 560, "Sun", SUNC, 30, "lm")
        earth(d, xe, 560, 12); label(d, xe - 30, 560, "Earth", LIGHT, 30, "rm")
        n = N_SUN * smooth((el - 0.4) / 4.4)
        for j in range(int(math.ceil(n))):
            frac = min(1, n - j); yy = y0 + 40 + j * 30
            if frac >= 0.5: d.line([(xe, yy), (xs, yy)], fill=BALL, width=5); d.line([(xs, yy + 14), (lerp(xs, xe, (frac - 0.5) * 2), yy + 14)], fill=(255, 160, 140), width=5)
            else: d.line([(xe, yy), (lerp(xe, xs, frac * 2), yy)], fill=BALL, width=5)
            if j % 5 == 4 and frac >= 1: label(d, xe + 30, yy + 7, f"{j + 1}", LIGHT, 24, "lm")
        counter(d, f"{n:.1f} round trips", "Earth → Sun → Earth, 1 au each way")
        return
    if key == "pluto":       # the solar system to scale; the red line grows from the Sun to 43.6 au, past Pluto
        y = 960; system(d, y)
        a = N_AU * smooth((el - 0.5) / 3.2)
        thread(d, SX0, y - 90, ax(a), y - 90, amp=5, waves=a * 1.5 + 1)
        ball(d, ax(a), y - 90, 13)
        d.line([(ax(PLUTO_AU), y - 140), (ax(PLUTO_AU), y + 120)], fill=(215, 180, 150), width=2)
        tag(d, min(ax(a), 900), y - 150, f"{a:.1f} au", BALL, 34)
        counter(d, f"{a * AU_KM / 1e9:.1f} billion km", "Pluto: 5.9 billion km")
        return
    if key == "light":       # a light pulse runs along the line; the clock shows how long
        y = 900; system(d, y, show_names=False)
        for name, a in (("Jupiter", 5.203), ("Neptune", 30.07), ("Pluto", PLUTO_AU)):
            label(d, ax(a), y + 46, name, LIGHT, 24, "mm", "SemiBold")
        thread(d, SX0, y - 80, ax(N_AU), y - 80, amp=5, waves=66)
        p = smooth((el - 0.4) / 4.2); t = L_S * p; a = t * C_KMS / AU_KM
        glow(d, ax(a), y - 80, 11, (255, 250, 200))
        hh, mm = int(t // 3600), int(t % 3600 // 60)
        counter(d, f"{hh} h {mm:02d} min", "light, from the Sun along your DNA", 1300)
        passed = [(n_, a_) for n_, a_ in (("Earth", 1.0), ("Jupiter", 5.203), ("Neptune", 30.07), ("Pluto", PLUTO_AU)) if a >= a_]
        for j, (n_, a_) in enumerate(passed):
            ts = a_ * AU_KM / C_KMS
            txt = f"{n_}: {int(ts // 60)} min {int(ts % 60):02d} s" if ts < 3600 else f"{n_}: {int(ts // 3600)} h {int(ts % 3600 // 60):02d} min"
            label(d, 130, 1010 + j * 54, txt, (255, 220, 120), 32, "lm", "SemiBold")
        return

def hook_scene(d, el):
    ground(d)
    person(d, 180, GY, 1.6)
    u = smooth(el / 2.5)                                 # the thread leaves him, runs over the ground and up into the sky
    pts = [(205, GY - 190), (520, GY - 60), (760, GY - 260), (900, 700), (1100, 520)]
    segs = list(zip(pts, pts[1:])); total = sum(math.dist(a, b) for a, b in segs); L = total * (0.15 + 0.85 * u)
    for a, b in segs:
        sl = math.dist(a, b)
        if L <= 0: break
        f = min(1, L / sl); e = (lerp(a[0], b[0], f), lerp(a[1], b[1], f)); thread(d, a[0], a[1], e[0], e[1], amp=9, waves=sl / 60)
        L -= sl; end = e
    ball(d, end[0], end[1], 16)

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H_PX)); d = ImageDraw.Draw(im)
    bg(d)
    if kind == "hook":
        hook_scene(d, el)
        for j, part in enumerate(["all the DNA in you,", "in one line:", "how far?"]):
            d.text((W / 2, 250 + j * 112), part, font=fit(d, part, "ExtraBold", 96, W - 70), fill=BALL if j == 2 else INK, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        sky = Image.new("RGB", (W, WY0 - 8)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2: card(d, k)
    else:
        ground(d); person(d, 200, GY, 1.3); thread(d, 230, GY - 160, 1100, 1050, amp=9, waves=14)
        for j, part in enumerate([f"{TOT_BKM:.1f} billion km", f"past Pluto · {L_H:.0f} light-hours", "Which what if next?"]):
            d.text((W / 2, 250 + j * 112), part, font=fit(d, part, "ExtraBold", 92 if j == 0 else 76, W - 80), fill=BALL if j == 0 else INK, anchor="mm")
        d.rounded_rectangle([90, 560, W - 90, 1000], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 615), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("6.4 billion base pairs a cell, 0.34 nm each", "3 trillion cells with a nucleus (of ~30 trillion)",
                               "red blood cells and platelets: no DNA", "pulled perfectly straight, end to end", "Pluto: its average distance, 39.5 au")):
            d.text((140, 690 + j * 66), "· " + a, font=fit(d, "· " + a, "SemiBold", 36, W - 300), fill=GREY, anchor="lm")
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
    if not os.environ.get("KEEP") and not AUDIO_ONLY and "--frames" not in sys.argv:
        [os.remove(f"{D}/f/{f}") for f in os.listdir(f"{D}/f")]  # KEEP=1: only draw missing frames
    lines = [("hook", HOOK)] + [(f"s{i}", st[3]) for i, st in enumerate(STAGES)] + [("outro", OUTRO)]
    t = 0.0; plan = []; voice = []; subs = []
    for key, text in lines:
        p = f"{D}/{key}.mp3"
        if not os.path.exists(p): say(text, VOICE[0], p, speed=VOICE[1])
        L = dur(p); start = t
        lead = 0.15 if key == "hook" else 0.5
        voice.append((p, t + lead))
        parts = [x for x in re.split(r"(?<=[.?:!])\s+", text) if x]
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        extra = {"s0": 0.6, "s1": 0.6, "s2": 0.6, "s3": 0.9, "s4": 0.6, "s5": 1.0, "s6": 0.9}.get(key, 0.35)   # time to see the counters land
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    # one sound effect per step: whooshes and thuds only (mix.py refuses anything tonal)
    FX = {"cell": ("wind", 0.4), "cells": ("hit", 2.8), "earth": ("wind", 3.2), "moon": ("wind", 0.3), "sun": ("wind", 0.4),
          "pluto": ("wind", 0.5), "light": ("hit", 4.6)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_dna_line.mp4", FPS)
    srt(subs, f"{D}/whatif_dna_line.srt")
    print("total", round(total, 1))
