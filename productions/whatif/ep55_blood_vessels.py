"""What If 55 (23 Dec): "What if you laid all your blood vessels in one line?" The famous answer, 100,000 km, is August
Krogh's from 1922 (Poole et al. 2020): New York to Los Angeles 25 times (3,944 km), 2.5 times around the Earth (40,075 km),
26% of the way to the Moon. The twist: Krogh used 2,000 capillaries per mm2 of muscle (measured in humans: 245-418, 5-8
times fewer) and a 143 kg man with 50 kg of muscle. Counted again with modern numbers, two ways (muscle 21-33 kg x
245-418 /mm2 plus the lungs' 5,900 km | the 350 ml of systemic capillary blood divided by a 6.8-8 um opening, plus the
lungs): 11,000 to 19,000 km. New York to Tokyo (10,871 km) up to almost halfway around the world (20,038 km). Like Krogh,
capillaries only. Every number two ways in physics_blood_vessels.py.
The camera grows: a capillary with a red blood cell folding through it, rows of New York-Los Angeles, the Earth wrapped,
Earth-Moon to scale, Krogh's muscle against measured muscle, the bars counted again, the great circle from New York.
Earlier answers stay as small chips under the title; light sky and green; the red ball is the end of the line.
Hook (5 candidates; picked 1: the test arm wants a question, it is the plain everyday-vs-enormous form that works):
  1 "What if you laid all your blood vessels in one line?"   <- picked (also the YouTube title)
  2 "Your blood vessels, end to end: how far do they reach?"
  3 "Everyone says your blood vessels circle the Earth twice. Do they?"
  4 "Pull out every blood vessel and lay it down: where does it end?"
  5 "100,000 km of blood vessels inside you? Let's check."
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep55_blood_vessels.py"""
import json, math, os, random, re, subprocess, sys, urllib.request
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY, with_subscribe, draw_subscribe  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_blood_vessels import (KROGH_KM, KROGH_DENS, KROGH_MUSCLE, KROGH_BODY, SM_MEN, DENS_LO, DENS_HI, RBC_UM, LUNG_D,
                                   EARTH_KM, MOON_KM, D_LA, D_TOKYO, HALF_EARTH, LO, HI, method1, method2, check)

D = "/tmp/claude-0/whatif55"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, SPACE = (90, 95, 110), (250, 250, 252), (14, 18, 40)
EARTHC, LAND, MOONC, RBC, RBC_D, WALL, PLASMA = (60, 120, 220), (90, 170, 90), (200, 200, 210), (215, 45, 55), (160, 25, 40), (240, 160, 150), (255, 236, 205)
VOICE = ("am_michael", 1.15)
GY, TOP = 1400, 480                     # ground line and the top of the drawing area
WY0, WY1 = 470, 1470                    # the dark space window

M1, M2 = check()                         # both methods agree (asserts)
N_LA = KROGH_KM / D_LA; N_EARTH = KROGH_KM / EARTH_KM; F_MOON = KROGH_KM / MOON_KM
MEN_KG = 87.1                            # Janssen 2000: average weight of the men measured (33.0 kg of muscle)

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("cap", f"{LUNG_D:.1f} µm", "most of the line: capillaries",
     "Most of that line is capillaries: about seven thousandths of a millimetre wide. A red blood cell is wider. It folds to squeeze through.",
     ((f"{LUNG_D:.1f} µm", "a capillary (lungs)"), (f"{RBC_UM} µm", "a red blood cell")), "single file, folded", "capillaries: 7 µm"),
    ("famous", f"{KROGH_KM:,} km", "the famous answer",
     "The famous answer: a hundred thousand kilometres. New York to Los Angeles, twenty-five times.",
     ((f"{D_LA:,.0f} km", "New York → LA"), (f"{N_LA:.0f} ×", "coast to coast")), "the number in every trivia book", "famous: 100,000 km"),
    ("earth", f"{N_EARTH:.1f} ×", "around the Earth",
     "Two and a half times around the Earth.",
     (("40,075 km", "once around"), (f"{KROGH_KM:,} km", "the line")), "around the equator", f"{N_EARTH:.1f}× the Earth"),
    ("moon", f"{F_MOON:.0%}", "of the way to the Moon",
     "A quarter of the way to the Moon.",
     (("384,400 km", "to the Moon"), (f"{KROGH_KM:,} km", "the line")), "Earth and Moon to scale", f"{F_MOON:.0%} to the Moon"),
    ("krogh", "1922", "that number is 100 years old",
     "But that number is a hundred years old. August Krogh used five to eight times too many capillaries, for a man of a hundred and forty-three kilos.",
     ((f"{KROGH_DENS:,} /mm²", "Krogh's muscle"), (f"{DENS_LO}–{DENS_HI}", "measured /mm²")), f"his man: {KROGH_BODY} kg, {KROGH_MUSCLE:.0f} kg of muscle", "Krogh, 1922"),
    ("redo", f"{LO / 1000:.0f}–{HI / 1000:.0f} thousand km", "counted again, two ways",
     "Count again with today's measurements, muscle plus lungs, or divide the blood inside them by their width. Both land at eleven to nineteen thousand kilometres.",
     ((f"{M1[0] / 1000:.1f}–{M1[1] / 1000:.1f}k", "count: muscle + lungs"), (f"{M2[0] / 1000:.1f}–{M2[1] / 1000:.1f}k", "blood ÷ width")),
     f"{KROGH_KM / HI:.0f} to {KROGH_KM / LO:.0f} times less than 100,000 km", f"real: {LO / 1000:.0f}–{HI / 1000:.0f}k km"),
    ("answer", "New York → Tokyo", "up to almost half the world",
     "New York to Tokyo, up to almost halfway around the world. Not the Moon. But still, all of it inside you.",
     ((f"{D_TOKYO:,.0f} km", "New York → Tokyo"), (f"{HALF_EARTH:,.0f} km", "half the Earth")), "not the Moon, but all inside you", None),
]
HOOK = "What if you laid all your blood vessels in one line?"
OUTRO = with_subscribe("Assumptions: an adult, capillaries only, like Krogh, laid straight. Which what if next?")
ASSUME = "thought experiment · capillaries only, like Krogh 1922 · adult · two methods"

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

def rbc(d, x, y, rw, rh, fold=0.0):
    """A red blood cell seen from the side of the tube: a disc rw x rh, the pale middle (biconcave); fold squeezes it."""
    d.ellipse([x - rw, y - rh, x + rw, y + rh], fill=RBC)
    d.ellipse([x - rw * 0.55, y - rh * (0.45 - 0.2 * fold), x + rw * 0.55, y + rh * (0.45 - 0.2 * fold)], fill=RBC_D if fold > 0.5 else (235, 90, 95))

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "cap":         # a capillary to scale against a red blood cell (30 px per µm); cells fold and slide through
        ground(d)
        ppu = 30; yc = 1000; gap = LUNG_D * ppu / 2
        d.rectangle([0, yc - gap - 34, W, yc + gap + 34], fill=WALL)
        d.rectangle([0, yc - gap, W, yc + gap], fill=PLASMA)
        for j in range(4):
            x = (-200 + j * 380 + el * 170) % (W + 400) - 200
            rbc(d, x, yc, 70, gap - 6, fold=1.0)
        r = RBC_UM * ppu / 2
        rbc(d, 270, 640, r, r)
        tag(d, 270, 640 + r + 40, f"red blood cell: {RBC_UM} µm", RBC, 30)
        d.line([(160, yc + gap + 80), (160 + 10 * ppu, yc + gap + 80)], fill=INK, width=5)
        for xx in (160, 160 + 10 * ppu): d.line([(xx, yc + gap + 66), (xx, yc + gap + 94)], fill=INK, width=4)
        label(d, 160 + 5 * ppu, yc + gap + 124, "10 µm", INK, 30)
        tag(d, 760, 690, "magnified drawing", GREY, 28)
        tag(d, 760, 750, f"capillary: {LUNG_D:.1f} µm", INK, 30)
        d.line([(760, 776), (760, yc - gap - 34)], fill=GREY, width=3)
        return
    if key == "famous":      # rows of New York -> Los Angeles, 25.4 of them
        ground(d)
        xs, xe = 150, 930; y0 = 600
        label(d, xe, y0 - 50, "New York", INK, 30, "mm"); label(d, xs, y0 - 50, "Los Angeles", INK, 30, "mm")
        n = N_LA * smooth((el - 0.3) / 3.6)
        for j in range(int(math.ceil(n))):
            frac = min(1, n - j); yy = y0 + j * 28
            d.line([(xe, yy), (lerp(xe, xs, frac), yy)], fill=BALL, width=8)
            if j % 5 == 4 and frac >= 1: label(d, xe + 40, yy, f"{j + 1}", INK, 24, "lm")
        tag(d, W / 2, 1345, f"{n * D_LA:,.0f} km", BALL, 44)
        return
    space(d)
    if key == "earth":       # the line wraps the Earth: 2.5 times
        cx, cy, R = W / 2, 930, 260
        earth(d, cx, cy, R)
        n = N_EARTH * smooth((el - 0.2) / 2.2)
        for j in range(int(n)):
            rr = R + 16 + j * 14; d.ellipse([cx - rr, cy - rr * 0.98, cx + rr, cy + rr * 0.98], outline=BALL, width=6)
        part = n - int(n); rr = R + 16 + int(n) * 14
        if part > 0.01: d.arc([cx - rr, cy - rr * 0.98, cx + rr, cy + rr * 0.98], -90, -90 + 360 * part, fill=BALL, width=6)
        counter(d, f"× {n:.1f}", "times around the Earth")
        return
    if key == "moon":        # Earth and Moon, distance and sizes to scale; the line reaches 26%
        y = 900; xe, xm = 110, 970; s = (xm - xe) / MOON_KM
        glow(d, xe, y, max(6371 * s, 6), EARTHC); dot(d, xm, y, max(1737 * s, 4), MOONC)
        label(d, xe + 10, y + 50, "Earth", LIGHT, 30); label(d, xm - 10, y + 50, "Moon", LIGHT, 30)
        label(d, (xe + xm) / 2, y - 130, "384,400 km  (sizes and distance to scale)", (190, 195, 215), 28, "mm", "SemiBold")
        p = smooth((el - 0.2) / 1.6); x1 = xe + (xm - xe) * F_MOON * p
        d.line([(xe, y), (x1, y)], fill=BALL, width=6); ball(d, x1, y, 12)
        if p > 0.95: tag(d, x1, y - 60, f"{KROGH_KM:,} km", BALL, 32)
        dashed = [(xe + (xm - xe) * 0.25, y + 100), (xe + (xm - xe) * 0.25, y + 140)]
        d.line(dashed, fill=(150, 155, 180), width=3); label(d, xe + (xm - xe) * 0.25, y + 175, "¼", (190, 195, 215), 34)
        counter(d, f"{F_MOON * p:.0%}", "of the way to the Moon")
        return

def scene_ground(d, k, el):
    key = STAGES[k][0]
    if key == "krogh":       # 0.1 mm² of muscle: Krogh's 200 capillaries against the measured 25-42; his man against an average one
        ground(d)
        sq = 360
        for x0, n, title, col in ((80, KROGH_DENS // 10, f"Krogh: {KROGH_DENS:,} per mm²", INK), (640, DENS_HI // 10, f"measured: {DENS_LO}–{DENS_HI}", BALL)):
            d.rectangle([x0, 560, x0 + sq, 560 + sq], fill=(250, 220, 215), outline=(200, 150, 140), width=4)
            rnd = random.Random(x0)
            shown = int(n * smooth((el - 0.3) / 1.6))
            for j in range(shown): dot(d, x0 + 12 + rnd.random() * (sq - 24), 572 + rnd.random() * (sq - 24), 6, RBC)
            tag(d, x0 + sq / 2, 530, title, col, 30)
            label(d, x0 + sq / 2, 560 + sq + 34, f"{n} dots = 0.1 mm²", GREY, 26, "mm", "SemiBold")
        if el > 2.0:
            person(d, 260, GY, 1.25, INK, belly=48); person(d, 820, GY, 1.15, INK)
            tag(d, 260, GY - 245, f"{KROGH_BODY} kg · {KROGH_MUSCLE:.0f} kg muscle", INK, 28)
            tag(d, 820, GY - 230, f"{MEN_KG:.0f} kg · {SM_MEN:.0f} kg muscle", INK, 28)
        return
    if key == "redo":        # bars on one axis: Krogh's 100,000 against the two modern ranges
        ground(d)
        x0, x1 = 110, 970; sx = lambda km: x0 + (x1 - x0) * km / KROGH_KM
        p = smooth((el - 0.3) / 2.0)
        d.rectangle([sx(LO), 560, sx(HI), 1150], fill=(255, 215, 205))
        rows = ((640, "Krogh 1922", 0, KROGH_KM * min(1, 0.2 + p), INK),
                (820, "count: muscle + lungs", M1[0], M1[0] + (M1[1] - M1[0]) * p, BALL),
                (1000, "blood ÷ width", M2[0], M2[0] + (M2[1] - M2[0]) * p, BALL))
        for yy, nm, a, b, col in rows:
            label(d, x0, yy - 50, nm, col, 32, "lm", "SemiBold")
            d.rounded_rectangle([x0, yy - 20, x1, yy + 20], radius=8, fill=(225, 230, 240))
            d.rounded_rectangle([sx(a), yy - 20, max(sx(a) + 6, sx(b)), yy + 20], radius=8, fill=col)
        for km in (0, 25_000, 50_000, 75_000, 100_000):
            d.line([(sx(km), 1160), (sx(km), 1180)], fill=INK, width=3); label(d, sx(km), 1210, f"{km // 1000}k", INK, 28)
        label(d, W / 2, 1265, "km", GREY, 26, "mm", "SemiBold")
        if el > 2.6: tag(d, (sx(LO) + sx(HI)) / 2 + 150, 1330, f"{LO:,.0f} – {HI:,.0f} km", BALL, 40)
        return
    if key == "answer":      # the great circle through New York: the line runs to Tokyo, then to 95% of halfway
        space(d)
        cx, cy, R = W / 2, 960, 330
        earth(d, cx, cy, R - 30)
        d.ellipse([cx - R, cy - R, cx + R, cy + R], outline=(90, 100, 140), width=3)
        def pt(km): a = km / EARTH_KM * 2 * math.pi; return cx + R * math.sin(a), cy - R * math.cos(a)
        p = smooth((el - 0.2) / 2.6); km = lerp(0, HI, p)
        if km > 1: d.arc([cx - R, cy - R, cx + R, cy + R], -90, -90 + 360 * km / EARTH_KM, fill=BALL, width=10)
        bx, by = pt(km); ball(d, bx, by, 14)
        nx, ny = pt(0); dot(d, nx, ny, 9, LIGHT); tag(d, nx, ny - 45, "New York", INK, 28)
        hx, hy = pt(HALF_EARTH); dot(d, hx, hy, 7, (150, 155, 180)); label(d, hx, hy + 40, "halfway round", (190, 195, 215), 28, "mm", "SemiBold")
        if km >= D_TOKYO:
            tx, ty = pt(D_TOKYO); dot(d, tx, ty, 9, LIGHT); tag(d, tx + 95, ty, "Tokyo", INK, 28)
        counter(d, f"{km:,.0f} km", f"from New York (Tokyo: {D_TOKYO:,.0f} km)")
        return

def hook_scene(d, el):
    ground(d)
    person(d, 180, GY, 1.6)
    u = smooth(el / 2.5)
    pts = [(205, GY - 190), (520, GY - 60), (760, GY - 260), (900, 700), (1100, 520)]
    segs = list(zip(pts, pts[1:])); total = sum(math.dist(a, b) for a, b in segs); L = total * (0.15 + 0.85 * u); end = pts[0]
    for a, b in segs:
        sl = math.dist(a, b)
        if L <= 0: break
        f = min(1, L / sl); e = (lerp(a[0], b[0], f), lerp(a[1], b[1], f)); thread(d, a[0], a[1], e[0], e[1], amp=9, waves=sl / 60)
        L -= sl; end = e
    ball(d, end[0], end[1], 16)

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
        for j, part in enumerate(["all your blood vessels,", "in one line:", "how far?"]):
            d.text((W / 2, 250 + j * 112), part, font=fit(d, part, "ExtraBold", 96, W - 70), fill=BALL if j == 2 else INK, anchor="mm")
    elif kind == "stage":
        if STAGES[k][0] in ("krogh", "redo", "answer"): scene_ground(d, k, el)
        else: scene(d, k, el)
        sky = Image.new("RGB", (W, WY0 - 8)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2: card(d, k)
    else:
        ground(d); person(d, 200, GY, 1.3); thread(d, 230, GY - 160, 1100, 1180, amp=9, waves=14)
        for j, part in enumerate([f"{LO / 1000:.0f}–{HI / 1000:.0f} thousand km", "not 100,000", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 76, W - 80), fill=BALL if j == 0 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 1100], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("capillaries only, like Krogh (1922)",
                               f"muscle 21–33 kg (MRI, Janssen 2000), {DENS_LO}–{DENS_HI} /mm²",
                               "lungs: 126 m², 213 ml (Gehr 1978): 5,900 km",
                               "350 ml systemic, 6.8–8 µm wide (Guyton & Hall)",
                               "100,000 km = Krogh: 2,000 /mm², 50 kg muscle",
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
        extra = {"s1": 0.6, "s2": 0.8, "s3": 0.8, "s5": 0.8, "s6": 0.6}.get(key, 0.4)   # time to see the numbers land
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
    FX = {"cap": ("wind", 0.4), "famous": ("wind", 0.4), "earth": ("wind", 0.3), "moon": ("wind", 0.3),
          "krogh": ("hit", 0.5), "redo": ("wind", 0.4), "answer": ("hit", 2.8)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_blood_vessels.mp4", FPS)
    srt(subs, f"{D}/whatif_blood_vessels.srt")
    print("total", round(total, 1))
