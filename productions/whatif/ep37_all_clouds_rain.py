"""What If 37 (19 Dec): "What if all the water in the sky fell at once?" The sky holds 12,900 km3 of water right now (NASA
Earth Observatory; Trenberth et al. 2007: 12,700), about one Lake Superior (12,100 km3), 12.9 trillion tonnes, as one cube
23 km a side (2.6 Everests tall). Spread over the whole Earth (510 million km2) it is 2.5 cm deep: about the width of a US
quarter (24.3 mm). Falling in one minute, that is 81% of the heaviest minute of rain ever measured (31.2 mm, Unionville,
Maryland, 1956, WMO), but everywhere at once. If it all ran into the sea, the oceans rise 3.6 cm: about 8 years of today's
sea-level rise (4.4 mm a year, NASA). The twist: the sky would not stay empty. The sea breathes it back up in about nine and
a half days; 495,000 km3 a year pass through the sky, so it rains out and refills nearly 40 times a year (NASA).
Every number computed two ways in physics_sky.py.
The camera grows: the sky's water as a cube next to Mount Everest, a ruler and a coin in the puddle, two rain gauges against
the record minute, a tide post with eight years of rise stacked, a calendar that refills the sky. Earlier answers stay as small
chips under the title; light sky and green; the red ball is the big raindrop and the marker that moves."""
import math, os, random, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_sky import (SKY_KM3, CYCLED_KM3_Y, REC_1MIN_MM, REC_24H_MM, QUARTER_MM, EVEREST_KM, SLR_MM_Y, earth_km2,
                         superior_km3, depth_mm, cube_km, tonnes, sea_mm, sea_years, refill_days, times_year)
D = "/tmp/claude-0/whatif37"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT = (90, 95, 110), (250, 250, 252)
SEA, SEA2, WATER, ROCK, SNOW, CLOUD, DARKC = (40, 110, 200), (25, 80, 165), (70, 150, 230), (125, 115, 110), (245, 248, 252), (250, 252, 255), (120, 130, 150)
COIN, COIN2, QUAY, POST, HOUSE, ROOF = (196, 200, 208), (150, 155, 165), (175, 175, 180), (235, 225, 200), (240, 228, 205), (190, 80, 60)
VOICE = ("am_michael", 1.15)
GY = 1400                                # ground line

DEPTH, CUBE, SEA_MM, SEA_Y, REFILL, TIMES = depth_mm(), cube_km(), sea_mm(), sea_years(), refill_days(), times_year()
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("sky", "12,900 km³", "of water in the sky, right now",
     "Right now the sky holds about thirteen thousand cubic kilometres of water. A whole Lake Superior, floating over us.",
     (("12,900 km³", "in the sky (NASA)"), (f"{round(superior_km3(), -2):,.0f} km³", "Lake Superior")), f"as one cube: {CUBE:.0f} km on each side",
     "1 Lake Superior"),
    ("fall", "2.5 cm", "deep, all over the Earth",
     "Let it all fall, spread over the whole planet. How deep? Just two and a half centimetres. About the width of a coin.",
     (("÷ 510 million km²", "Earth's surface"), (f"{DEPTH / 10:.1f} cm", "everywhere")), f"a US quarter: {QUARTER_MM / 10:.1f} cm across",
     "2.5 cm deep"),
    ("minute", "1 minute", "if it all came down at once",
     "Dropped in one minute, every place on Earth gets almost the heaviest minute of rain ever measured.",
     ((f"{DEPTH:.0f} mm", "everywhere, in 1 minute"), (f"{REC_1MIN_MM} mm", "record minute (WMO)")), f"wettest day ever: {REC_24H_MM:,.0f} mm (Réunion)",
     "≈ the record minute"),
    ("sea", f"+{SEA_MM / 10:.1f} cm", "higher seas, if it all runs off",
     "Then it runs into the sea. The oceans rise just three and a half centimetres. About eight years of today's sea-level rise.",
     ((f"{SEA_MM:.0f} mm", "sea level up"), (f"{SLR_MM_Y} mm", "rise a year now (NASA)")), f"= {SEA_Y:.0f} years of sea-level rise",
     f"+{SEA_MM / 10:.1f} cm sea"),
    ("twist", f"{REFILL:.1f} days", "and the sky is full again",
     "The twist: it wouldn't stay gone. The sea breathes it back up in nine and a half days. That happens nearly forty times a year.",
     ((f"{CYCLED_KM3_Y:,.0f} km³", "through the sky a year"), (f"{TIMES:.0f} ×", "a brand-new sky a year")), "the water over your head is only days old",
     None),
]
HOOK = "What if all the water in the sky fell at once?"
OUTRO = "Assumptions: NASA's sky water, spread evenly, and all of it running into the sea. Which what if next?"
ASSUME = "thought experiment · sky water 12,900 km³ (NASA) · spread evenly over Earth · all runs into the sea"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def loglerp(a, b, u): return math.exp(lerp(math.log(a), math.log(b), u))
def mixc(c1, c2, u): return tuple(int(lerp(c1[i], c2[i], u)) for i in range(3))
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
def drop(d, x, y, r, col=BALL):
    """A raindrop, round bottom at (x, y + r)."""
    d.polygon([(x, y - 1.9 * r), (x - r * 0.92, y - r * 0.35), (x + r * 0.92, y - r * 0.35)], fill=col); dot(d, x, y, r, col)
    if col == BALL and r > 8: d.ellipse([x - r * 0.55, y - r * 0.5, x - r * 0.15, y - r * 0.1], fill=(255, 170, 150))
def label(d, x, y, txt, col, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)
def person(d, x, y, s=1.0, col=INK):
    w = lambda k: max(1, int(k * s))
    dot(d, x, y - 150 * s, 26 * s, col)
    d.line([(x, y - 124 * s), (x, y - 50 * s)], fill=col, width=w(10))
    d.line([(x, y - 50 * s), (x - 26 * s, y)], fill=col, width=w(10)); d.line([(x, y - 50 * s), (x + 26 * s, y)], fill=col, width=w(10))
    d.line([(x, y - 110 * s), (x - 34 * s, y - 70 * s)], fill=col, width=w(9)); d.line([(x, y - 110 * s), (x + 34 * s, y - 70 * s)], fill=col, width=w(9))
def cloud(d, x, y, s=1.0, col=CLOUD):
    for dx, dy, r in ((-60, 10, 42), (-15, -18, 55), (40, -5, 48), (80, 14, 36), (10, 20, 45)): dot(d, x + dx * s, y + dy * s, r * s, col)
    d.rectangle([x - 60 * s, y + 10 * s, x + 80 * s, y + 50 * s], fill=col)
def waves(d, x0, x1, y, col, amp=8, per=60, ph=0.0, width=5):
    pts = [(x, y + amp * math.sin((x / per) * 2 * math.pi + ph)) for x in range(int(x0), int(x1) + 1, 6)]
    d.line(pts, fill=col, width=width, joint="curve")
def rain(d, x0, x1, y0, y1, el, n=40, seed=5, col=(70, 120, 200), speed=900):
    rnd = random.Random(seed)
    for j in range(n):
        x = rnd.uniform(x0, x1); ph = rnd.uniform(0, y1 - y0)
        y = y0 + (ph + el * speed) % (y1 - y0)
        d.line([(x, y), (x - 6, y + 34)], fill=col, width=4)
def tag(d, x, y, txt, col=INK, size=30, anchor="mm", fill=(255, 255, 255)):
    tw = d.textlength(txt, font=font("Bold", size))
    ax = {"mm": x - tw / 2, "lm": x, "rm": x - tw}[anchor]
    d.rounded_rectangle([ax - 12, y - size * 0.75, ax + tw + 12, y + size * 0.75], radius=12, fill=fill)
    d.text((ax, y), txt, font=font("Bold", size), fill=col, anchor="lm")
def counter(d, txt, sub, y=1395):
    tag(d, W / 2, y, txt, BALL, 50); label(d, W / 2, y + 52, sub, LIGHT, 28, "mm", "SemiBold")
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

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "sky":         # all the sky's water as one cube next to Mount Everest, heights to scale; it fills like a tank
        ground(d); px = 26.0                                   # px per km
        ax_ = 60
        d.line([(ax_, GY), (ax_, GY - 25 * px)], fill=INK, width=4)
        for km in (0, 5, 10, 15, 20, 25):
            y = GY - km * px; d.line([(ax_, y), (ax_ + 16, y)], fill=INK, width=4)
            label(d, ax_ + 24, y, f"{km} km", INK, 24, "lm", "SemiBold")
        ev = EVEREST_KM * px                                   # Everest, to scale in height
        d.polygon([(130, GY), (285, GY - ev), (440, GY)], fill=ROCK)
        d.polygon([(285, GY - ev), (250, GY - ev + 70), (270, GY - ev + 55), (300, GY - ev + 75), (318, GY - ev + 62)], fill=SNOW)
        tag(d, 285, GY - ev - 44, "Everest 8.8 km", INK, 28)
        side = CUBE * px; x0, x1 = 1040 - side, 1040
        p = smooth((el - 0.3) / 4.2)
        top = GY - side * p
        if p > 0: d.rectangle([x0, top, x1, GY], fill=WATER)
        if p > 0: waves(d, x0, x1, top, (170, 215, 255), 5, 70, el * 3, 4)
        for (a, b) in (((x0, GY - side), (x1, GY - side)), ((x0, GY - side), (x0, GY)), ((x1, GY - side), (x1, GY))):
            for j in range(0, int(math.dist(a, b)), 28):     # dashed outline of the full cube
                u0, u1 = j / math.dist(a, b), min(1, (j + 15) / math.dist(a, b))
                d.line([(lerp(a[0], b[0], u0), lerp(a[1], b[1], u0)), (lerp(a[0], b[0], u1), lerp(a[1], b[1], u1))], fill=INK, width=4)
        tag(d, (x0 + x1) / 2, GY - side - 44, f"the sky's water: a cube {CUBE:.0f} km high", INK, 28)
        cloud(d, 560, GY - 2.0 * px - 30, 0.7); cloud(d, 330, GY - 3.0 * px - 30, 0.55)
        if p > 0.05: ball(d, (x0 + x1) / 2, top, 16)
        counter(d, f"{SKY_KM3 * p:,.0f} km³", "of water in the air above us")
        return
    if key == "fall":        # zoomed in at the ground: a ruler, a coin standing up, and the water rising to 2.5 cm
        ground(d); base, px = 1300, 12.0                       # px per mm
        d.rectangle([0, base, W, GY], fill=(150, 120, 90))
        rx = 120
        d.rectangle([rx - 40, base - 52 * px, rx + 40, base], fill=(250, 230, 120), outline=INK, width=3)
        for mm in range(0, 51, 5):
            y = base - mm * px; d.line([(rx - 40, y), (rx + (0 if mm % 10 else 10), y)], fill=INK, width=3 if mm % 10 else 4)
            if mm % 10 == 0: label(d, rx + 18, y - 16, f"{mm // 10}", INK, 24, "lm", "SemiBold")
        label(d, rx, base - 52 * px - 30, "cm", INK, 26)
        cr = QUARTER_MM * px / 2; cx = 470                     # a US quarter standing on its edge
        dot(d, cx, base - cr, cr, COIN); d.ellipse([cx - cr * 0.82, base - cr - cr * 0.82, cx + cr * 0.82, base - cr + cr * 0.82], outline=COIN2, width=6)
        label(d, cx, base - cr, "25¢", COIN2, 70, "mm", "ExtraBold")
        tag(d, cx, base - 2 * cr - 110, f"US quarter {QUARTER_MM / 10:.1f} cm", INK, 28)
        p = smooth((el - 2.0) / 4.0); lvl = DEPTH * px * p
        rain(d, 200, W - 20, 520, base - max(lvl, 0), el, 26, 3, (70, 120, 200), 1100)
        if lvl > 0:
            d.rectangle([rx + 40, base - lvl, W, base], fill=WATER)
            waves(d, rx + 40, W, base - lvl, (170, 215, 255), 4, 60, el * 3, 4)
        # the coin stays in front, tinted blue once the water covers it
        u = min(1, lvl / (2 * cr)) * 0.45
        dot(d, cx, base - cr, cr, mixc(COIN, WATER, u)); d.ellipse([cx - cr * 0.82, base - cr - cr * 0.82, cx + cr * 0.82, base - cr + cr * 0.82], outline=mixc(COIN2, SEA2, u), width=6)
        label(d, cx, base - cr, "25¢", mixc(COIN2, SEA2, u), 70, "mm", "ExtraBold")
        person(d, 900, base, 0.55); label(d, 900, base - 150 * 0.55 - 50, "you (not to scale)", LIGHT if lvl > 120 else GREY, 24, "mm", "SemiBold")
        if p > 0.05: ball(d, 760, base - lvl, 14)
        counter(d, f"{DEPTH / 10 * p:.1f} cm", "deep, everywhere on Earth")
        return
    if key == "minute":      # two rain gauges, filling for one minute: the whole sky everywhere vs the record minute
        ground(d); base, px = 1300, 16.0                       # px per mm
        d.rectangle([60, base, W - 60, base + 30], fill=(150, 120, 90))
        rain(d, 40, W - 40, 470, base, el, 34, 9, (90, 130, 200), 1300)
        t = 60 * smooth((el - 0.8) / 5.0)                      # seconds of the minute
        for gx, mm, top1, top2, col in ((300, DEPTH, "the whole sky,", "everywhere", WATER), (780, REC_1MIN_MM, "world record,", "Maryland 1956", BALL)):
            gw = 190; h = 35 * px
            d.rectangle([gx - gw / 2, base - h, gx + gw / 2, base], fill=(235, 245, 255), outline=INK, width=4)
            lvl = mm * px * t / 60
            if lvl > 3: d.rectangle([gx - gw / 2 + 4, base - lvl, gx + gw / 2 - 4, base - 2], fill=col)
            for m_ in range(0, 36, 5):
                y = base - m_ * px; d.line([(gx - gw / 2, y), (gx - gw / 2 + 24, y)], fill=INK, width=3)
                label(d, gx - gw / 2 - 10, y, f"{m_}", INK, 22, "rm", "SemiBold")
            tag(d, gx, base - h - 90, top1, INK, 28); tag(d, gx, base - h - 40, top2, INK, 28)
            if t > 0: label(d, gx, base - lvl - 26, f"{mm * t / 60:.1f} mm", INK, 30)
        label(d, 540, base - 35 * px - 145, "mm of rain", GREY, 26, "mm", "SemiBold")
        counter(d, f"{t:.0f} s", "of the one minute")
        return
    if key == "sea":         # a quay with a tide post; the sea rises 3.6 cm; beside it, years of today's rise stacked
        ground(d); s0, px = 1290, 13.0                         # px per mm; s0 = today's sea level
        d.rectangle([0, 640, 330, GY], fill=QUAY)
        for yy in range(680, GY, 60): d.line([(0, yy), (330, yy)], fill=(150, 150, 158), width=3)
        person(d, 170, 640, 0.8)
        d.rectangle([330, s0, W, GY], fill=SEA2)
        p = smooth((el - 1.6) / 3.6); lvl = SEA_MM * px * p
        d.rectangle([330, s0 - lvl, W, s0], fill=SEA)
        waves(d, 330, W, s0 - lvl, (150, 205, 250), 4, 70, el * 3, 4)
        pxp = 430                                              # the tide post
        d.rectangle([pxp - 22, 690, pxp + 22, GY], fill=POST, outline=INK, width=3)
        for mm in range(0, 41, 5):
            y = s0 - mm * px; d.line([(pxp - 22, y), (pxp + (22 if mm % 10 == 0 else 6), y)], fill=INK, width=3)
            if mm % 10 == 0: label(d, pxp + 34, y, f"{mm // 10} cm", INK, 24, "lm", "SemiBold")
        label(d, pxp, 660, "zoomed in", GREY, 24, "mm", "SemiBold")
        n = int(SEA_Y * smooth((el - 3.8) / 3.0) + 1e-6)       # today's yearly rise, stacked year by year
        bx = 760
        for j in range(n):
            y1_, y0_ = s0 - j * SLR_MM_Y * px, s0 - (j + 1) * SLR_MM_Y * px
            d.rectangle([bx, y0_ + 2, bx + 200, y1_ - 2], fill=(255, 255, 255), outline=SEA2, width=2)
            label(d, bx + 100, (y0_ + y1_) / 2, f"year {j + 1}", INK, 24, "mm", "SemiBold")
        if n: tag(d, bx + 100, s0 - n * SLR_MM_Y * px - 40, f"{SLR_MM_Y} mm a year now", INK, 26)
        if p > 0.05: ball(d, 560, s0 - lvl, 14)
        counter(d, f"+{SEA_MM / 10 * p:.1f} cm" if n == 0 else f"{n} years", "sea level" if n == 0 else "of today's sea-level rise")
        return
    if key == "twist":       # the sea breathes the water back up: the sky's tank refills in 9.5 days, 38 times a year
        ground(d)
        d.rectangle([0, 1130, W, GY], fill=SEA)
        waves(d, 0, W, 1130, (150, 205, 250), 6, 80, el * 3, 5)
        dot(d, 975, 1080, 40, (255, 210, 80))
        rnd = random.Random(11)
        for j in range(9):                                     # vapour rising from the sea
            x = 80 + j * 105 + rnd.randrange(-20, 20); y = 1110 - ((el * 70 + j * 37) % 120)
            d.line([(x + 10 * math.sin(y / 18 + q), y - q * 4) for q in range(6)], fill=(235, 245, 255), width=4)
        days = 9.5 * smooth((el - 0.4) / 4.2)
        label(d, 90, 510, "water in the sky", INK, 30, "lm")
        d.rounded_rectangle([90, 550, 990, 620], radius=20, fill=(255, 255, 255), outline=INK, width=3)
        if days > 0.3: d.rounded_rectangle([94, 554, 94 + 892 * min(1, days / REFILL), 616], radius=18, fill=WATER)
        label(d, 990, 510, f"{min(100, 100 * days / REFILL):.0f}%", INK, 30, "rm")
        for j in range(10):                                    # a calendar: 10 days, filled as they pass
            x = 95 + j * 92
            f_ = min(1, max(0, days - j))
            d.rounded_rectangle([x, 680, x + 78, 770], radius=12, fill=(255, 255, 255), outline=INK, width=3)
            if f_ > 0.06: d.rounded_rectangle([x + 3, 770 - 87 * f_, x + 75, 767], radius=10, fill=(170, 215, 255))
            label(d, x + 39, 725, f"{j + 1}", INK, 30)
        label(d, 540, 805, "days", GREY, 26, "mm", "SemiBold")
        if days > 0: ball(d, 94 + 892 * min(1, days / REFILL), 585, 16)
        c = int(TIMES * smooth((el - 5.0) / 2.6) + 1e-6)       # a year: one cloud for every time the sky rains out
        for j in range(c):
            r_, c_ = divmod(j, 19)
            cloud(d, 90 + c_ * 49, 880 + r_ * 66, 0.26)
        if c: label(d, 540, 1010, "one year: a cloud for every new sky", INK, 28, "mm", "SemiBold")
        counter(d, f"{TIMES:.0f} times a year" if c >= int(TIMES) else (f"{c} skies" if c else f"{days:.1f} days"),
                "the sky rains out and refills" if c else "to fill the sky again")
        return

def hook_scene(d, el):
    ground(d)
    for hx in (140, 330, 820):                                 # a small town under a dark sky
        d.rectangle([hx - 70, GY - 120, hx + 70, GY], fill=HOUSE); d.polygon([(hx - 85, GY - 120), (hx, GY - 200), (hx + 85, GY - 120)], fill=ROOF)
        d.rectangle([hx - 20, GY - 70, hx + 20, GY], fill=(120, 85, 60))
    person(d, 560, GY, 1.4)
    for cx, cy, s in ((200, 600, 1.4), (520, 560, 1.7), (860, 610, 1.4)): cloud(d, cx, cy, s, DARKC)
    rain(d, 40, W - 40, 700, GY, el, 50, 2, (70, 110, 180), 1200)
    y = lerp(640, GY - 290, smooth(el / 2.2))                  # the big red drop heading for you
    drop(d, 560, y, 34)

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H_PX)); d = ImageDraw.Draw(im)
    bg(d)
    if kind == "hook":
        hook_scene(d, el)
        sky = Image.new("RGB", (W, 440)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))
        for j, part in enumerate(["all the sky's water", "at once:", "how deep?"]):
            d.text((W / 2, 220 + j * 100), part, font=fit(d, part, "ExtraBold", 92, W - 70), fill=BALL if j == 2 else INK, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        sky = Image.new("RGB", (W, 462)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2: card(d, k)
    else:
        ground(d); person(d, 200, GY, 1.3); cloud(d, 820, 1220, 1.0)
        d.rectangle([60, GY - 4, 420, GY + 8], fill=WATER)
        for j, part in enumerate([f"{DEPTH / 10:.1f} cm", f"and back in {REFILL:.1f} days", "Which what if next?"]):
            d.text((W / 2, 220 + j * 108), part, font=fit(d, part, "ExtraBold", 96 if j == 0 else 76, W - 80), fill=BALL if j == 0 else INK, anchor="mm")
        d.rounded_rectangle([90, 520, W - 90, 960], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 575), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("water in the sky: 12,900 km³ (NASA)", "spread evenly over the whole Earth",
                               "falling all at once, in one minute", "all of it running into the sea",
                               f"sea-level rise today: {SLR_MM_Y} mm a year (NASA)")):
            d.text((140, 650 + j * 64), "· " + a, font=fit(d, "· " + a, "SemiBold", 36, W - 280), fill=GREY, anchor="lm")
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
        extra = {"s0": 0.6, "s1": 0.6, "s2": 0.8, "s3": 0.6, "s4": 0.9}.get(key, 0.35)   # time to see the numbers land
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
    FX = {"sky": ("wind", 0.3), "fall": ("wind", 2.0), "minute": ("hit", 5.8), "sea": ("wind", 1.6), "twist": ("hit", 5.0)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_all_clouds_rain.mp4", FPS)
    srt(subs, f"{D}/whatif_all_clouds_rain.srt")
    print("total", round(total, 1))
