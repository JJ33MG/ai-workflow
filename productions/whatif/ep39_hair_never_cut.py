"""What If 39 (19 Dec): "What if you never cut your hair?" Scalp hair grows about 1 cm a month, 12 cm a year (Wolfram 2003,
J Am Acad Dermatol). Never cut for a 73.3-year life (UN) that would be 8.8 m: 5 times a 1.70 m person. But it never gets
there: each hair grows only 2 to 8 years (anagen, Cleveland Clinic J Med 2009), then rests and falls out, and a new one
starts. So the longest a normal hair gets is 8 x 12 cm = 96 cm, about a metre; typically 4 years, 48 cm (record: 5.627 m,
Guinness 2004). But you have about 100,000 hairs, 90% growing at any time: together 30 m a day (a 28 m FIBA basketball
court), 11 km a year (higher than Everest, 8,849 m), about 800 km in a life (792 | 810 km, the two methods): twice the
height of the Space Station (400 km, NASA). The twist: 97% of it falls out by itself, 50 to 100 hairs a day (Wolfram; the
model sheds 63); only 26 km, 3%, is ever on your head at once. Your hair already cuts itself.
Every number two ways in physics_hair.py (continuum | follicle by follicle, day by day).
The camera grows: a ruler, you with 8.8 m of hair along the ground, the hair cycle as a sawtooth, you at full size with
the real maximum, a basketball court, Everest, the Space Station, then the 800 km bar with the 3% that stays; earlier
answers stay as small chips under the title; light sky and green; the red ball is you."""
import math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_hair import (RATE_CM_YEAR, HAIRS, ANAGEN_SHARE, ANAGEN_TYP, ANAGEN_MAX, CATAGEN_Y, TELOGEN_Y, LIFE, HEIGHT,
                          COURT, EVEREST, ISS, RECORD, RULER, method1, method2)

D = "/tmp/claude-0/whatif39"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
HAIR, HAIR_L, ROCK, SNOW, WOOD = (112, 66, 34), (170, 120, 80), (120, 110, 105), (245, 248, 252), (214, 160, 96)
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area

M1, M2 = method1(), method2()
NAIVE, MAXL, TYPL = M1["naive_m"], M1["max_m"], M1["typ_m"]
DAY_M, YEAR_KM, LIFE_KM = M1["all_day_m"], M1["all_year_km"], M1["all_life_km"]
LIFE_KM2 = M2["all_life_km"]
ON_HEAD, SHARE, SHED = M1["on_head_km"], M1["on_head_share"], M1["shed_day"]

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("rate", "1 cm", "a month",
     "Scalp hair grows about one centimetre a month. Twelve centimetres a year.",
     (("12 cm", "a year"), (f"{RATE_CM_YEAR * 10 / 365.25:.2f} mm", "a day")), f"a {RULER:.0f} cm ruler: {RULER / RATE_CM_YEAR:.1f} years", "12 cm a year"),
    ("naive", f"{NAIVE:.1f} m", f"never cut, {LIFE} years",
     "So in seventy-three years, never cut, it should be almost nine metres. Five times your height.",
     ((f"{LIFE} y × 12 cm", "a whole life (UN)"), (f"{NAIVE:.1f} m", "of hair")), f"{NAIVE / HEIGHT:.0f}× a {HEIGHT:.2f} m person", f"never cut: {NAIVE:.1f} m?"),
    ("cycle", "2–8 years", "then each hair falls out",
     "But it never gets there. Each hair grows for two to eight years, then falls out and starts over.",
     (("2–8 years", "growing (anagen)"), ("3 months", "resting, then it falls")), "then a new hair grows from the same root", None),
    ("max", "≈ 1 m", "the longest it gets",
     "So the longest it can get is about one metre. For most people, half that.",
     ((f"{MAXL * 100:.0f} cm", "8 years × 12 cm"), (f"{TYPL * 100:.0f} cm", "typical: 4 years")), f"record: {RECORD:.2f} m (Guinness, 2004)", "longest: ≈ 1 m"),
    ("day", f"{DAY_M:.0f} m", "a day, all hairs together",
     "But you have about a hundred thousand hairs. Together they grow thirty metres a day. A basketball court.",
     (("100,000", "hairs, 90% growing"), (f"{DAY_M:.0f} m", "a day")), f"a basketball court: {COURT:.0f} m (FIBA)", f"{DAY_M:.0f} m a day"),
    ("year", f"{YEAR_KM:.0f} km", "a year",
     "Eleven kilometres a year. Higher than Mount Everest.",
     ((f"{YEAR_KM:.1f} km", "a year"), (f"{EVEREST / 1000:.2f} km", "Mount Everest")), f"{YEAR_KM * 1000 / EVEREST:.1f}× Everest, every year", f"{YEAR_KM:.0f} km a year"),
    ("life", "≈ 800 km", "in a whole life",
     "In a lifetime: about eight hundred kilometres. Twice as high as the Space Station.",
     ((f"{LIFE_KM:.0f}–{LIFE_KM2:.0f} km", f"{LIFE} years (2 methods)"), (f"{ISS:.0f} km", "Space Station (NASA)")), "2× the height of the Space Station", "≈ 800 km a life"),
    ("twist", f"{1 - SHARE:.0%}", "falls out by itself",
     "And almost all of it falls out, fifty to a hundred hairs a day. Only three percent is ever on your head. Your hair already cuts itself.",
     (("50–100", "hairs fall out a day"), (f"{ON_HEAD:.0f} km", "on your head at once")), "only 3% of ≈ 800 km is ever on your head", None),
]
HOOK = "What if you never cut your hair? Not once, your whole life."
OUTRO = "Assumptions: one centimetre a month, a hundred thousand hairs, and a seventy-three-year life. Which what if next?"
ASSUME = f"thought experiment · 1 cm a month · {HAIRS:,} hairs · each grows 2–8 years · life {LIFE} years"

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
def ball(d, x, y, r):
    dot(d, x, y, r, BALL)
    if r > 8: d.ellipse([x - r * 0.55, y - r * 0.6, x - r * 0.15, y - r * 0.2], fill=(255, 170, 150))
def label(d, x, y, txt, col, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)
def tag(d, x, y, txt, col=INK, size=30, anchor="mm", fill=(255, 255, 255)):
    tw = d.textlength(txt, font=font("Bold", size))
    ax = {"mm": x - tw / 2, "lm": x, "rm": x - tw}[anchor]
    d.rounded_rectangle([ax - 12, y - size * 0.75, ax + tw + 12, y + size * 0.75], radius=12, fill=fill)
    d.text((ax, y), txt, font=font("Bold", size), fill=col, anchor="lm")

def hair(d, x, y, s, length_px, trail=1, ground_y=None):
    """Hair from the back of the head (the figure stands on y, 176*s px tall): a cap over the head, then strands hanging
    down; longer than the drop to the ground, the rest lies along the ground in direction `trail`."""
    hx, hy, r = x - 10 * s, y - 150 * s, 26 * s
    gy = ground_y if ground_y is not None else y
    d.pieslice([x - r - 5 * s, hy - r - 6 * s, x + r + 3 * s, hy + r - 4 * s], 180, 360, fill=HAIR)
    if length_px <= 0: return
    w = max(2, int(4 * s))
    for j, off in enumerate((-16, -9, -2)):
        sx = hx + off * s; sy = hy - 6 * s
        drop = gy - 3 - sy
        if length_px <= drop:
            d.line([(sx, sy), (sx - 2 * s, sy + length_px)], fill=HAIR if j != 1 else HAIR_L, width=w)
        else:
            d.line([(sx, sy), (sx, gy - 3 - j * 2)], fill=HAIR if j != 1 else HAIR_L, width=w)
            d.line([(sx, gy - 3 - j * 2), (sx + trail * (length_px - drop), gy - 3 - j * 2)], fill=HAIR if j != 1 else HAIR_L, width=w)

def person(d, x, y, s=1.0, col=INK, head=BALL, hair_px=None, trail=1):
    """A stick figure standing on y, 176*s px tall; the red ball (you) is the head; hair_px draws hair behind it."""
    w = lambda k: max(1, int(k * s))
    if hair_px is not None: hair(d, x, y, s, hair_px, trail)
    if head: ball(d, x, y - 150 * s, 26 * s)
    else: dot(d, x, y - 150 * s, 26 * s, col)
    d.line([(x, y - 124 * s), (x, y - 50 * s)], fill=col, width=w(10))
    d.line([(x, y - 50 * s), (x - 26 * s, y)], fill=col, width=w(10)); d.line([(x, y - 50 * s), (x + 26 * s, y)], fill=col, width=w(10))
    d.line([(x, y - 110 * s), (x - 38 * s, y - 70 * s)], fill=col, width=w(9)); d.line([(x, y - 110 * s), (x + 38 * s, y - 70 * s)], fill=col, width=w(9))

def station(d, x, y, s=1.0):
    """The Space Station from afar: a truss with four solar wings and a module."""
    d.line([(x - 50 * s, y), (x + 50 * s, y)], fill=(220, 222, 230), width=max(2, int(5 * s)))
    for sx in (-44, -28, 28, 44):
        d.rectangle([x + (sx - 6) * s, y - 26 * s, x + (sx + 6) * s, y - 4 * s], fill=(70, 90, 160))
        d.rectangle([x + (sx - 6) * s, y + 4 * s, x + (sx + 6) * s, y + 26 * s], fill=(70, 90, 160))
    d.rectangle([x - 10 * s, y - 9 * s, x + 10 * s, y + 9 * s], fill=(235, 236, 240))

def mountain(d, x0, x1, ybase, h):
    """Everest as a simple peak with snow, base x0..x1, height h px."""
    xm = (x0 + x1) / 2
    d.polygon([(x0, ybase), (xm - (x1 - x0) * 0.06, ybase - h), (xm + (x1 - x0) * 0.04, ybase - h * 0.97), (x1, ybase)], fill=ROCK)
    k = 0.25
    d.polygon([(xm - (x1 - x0) * 0.06 - (x1 - x0) * 0.5 * k * 0.9, ybase - h * (1 - k)), (xm - (x1 - x0) * 0.06, ybase - h),
               (xm + (x1 - x0) * 0.04, ybase - h * 0.97), (xm + (x1 - x0) * 0.04 + (x1 - x0) * 0.5 * k * 0.9, ybase - h * (1 - k) + 6)], fill=SNOW)

def dashed(d, p0, p1, col, width=3, dash=16):
    (x0, y0), (x1, y1) = p0, p1
    L = math.hypot(x1 - x0, y1 - y0); n = max(1, int(L / dash))
    for i in range(0, n, 2):
        a, b = i / n, min(1, (i + 1) / n)
        d.line([(lerp(x0, x1, a), lerp(y0, y1, a)), (lerp(x0, x1, b), lerp(y0, y1, b))], fill=col, width=width)

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "rate":
        ground(d)
        px = 640 / RULER                                   # px per cm: the 30 cm ruler from y 620 to 1260
        y0, rx = 620, 560
        d.rectangle([rx, y0, rx + 90, y0 + RULER * px], fill=(250, 226, 140), outline=INK, width=3)
        for c in range(0, int(RULER) + 1):
            yy = y0 + c * px; ln = 40 if c % 5 == 0 else 20
            d.line([(rx, yy), (rx + ln, yy)], fill=INK, width=3 if c % 5 == 0 else 2)
            if c % 5 == 0 and c: label(d, rx + 70, yy, f"{c}", INK, 24, "mm", "SemiBold")
        label(d, rx + 45, y0 - 30, "cm", INK, 26, "mm", "SemiBold")
        months = 12 * smooth((el - 0.3) / 3.4)
        L = months * 1.0 * px
        hx, hy, r = 440, y0 - 40, 70                       # your head (the red ball), hair down the ruler
        d.pieslice([hx - r - 10, hy - r - 12, hx + r + 6, hy + r - 8], 180, 360, fill=HAIR)
        for j, off in enumerate((-56, -40, -24)):
            d.line([(hx + off + 100, y0), (hx + off + 100, y0 + L)], fill=HAIR if j != 1 else HAIR_L, width=8)
        d.line([(hx + 44, hy + 30), (hx + 76, y0)], fill=HAIR, width=8)
        ball(d, hx, hy, r)
        d.text((hx - 10, hy + 92), "you", font=font("Bold", 30), fill=INK, anchor="mm")
        m = int(round(months))
        if el > 0.4:
            tag(d, rx + 150, y0 + L, f"month {max(1, m)}: {months:.0f} cm" if m < 12 else "1 year: 12 cm", BALL, 32, "lm")
        tag(d, rx + 150, y0 + RULER * px - 6, f"30 cm: {RULER / RATE_CM_YEAR:.1f} years", GREY, 28, "lm")
    elif key == "naive":
        ground(d)
        ppm = 95.0                                         # px per metre
        s = HEIGHT * ppm / 176
        x = 130
        u = smooth((el - 0.3) / 3.2)
        Lpx = NAIVE * ppm * u
        person(d, x, GY, s, hair_px=Lpx, trail=1)
        # height bracket
        d.line([(x - 70, GY), (x - 70, GY - HEIGHT * ppm)], fill=INK, width=3)
        for yy in (GY, GY - HEIGHT * ppm): d.line([(x - 80, yy), (x - 60, yy)], fill=INK, width=3)
        label(d, x - 75, GY - HEIGHT * ppm - 30, f"{HEIGHT:.2f} m", INK, 28, "mm")
        # five times your height, along the ground
        hx0 = x - 10 * s - 16 * s                          # where the first strand comes down
        y5 = GY + 70; xs = hx0
        for j in range(5):
            col = INK if j % 2 == 0 else GREY
            d.rectangle([xs + j * HEIGHT * ppm, y5 - 10, xs + (j + 1) * HEIGHT * ppm, y5 + 10], fill=col)
            person(d, xs + (j + 0.5) * HEIGHT * ppm, y5 - 22, 0.32, col=LIGHT, head=None)
        label(d, xs + 2.5 * HEIGHT * ppm, y5 + 55, f"5 × your height = {5 * HEIGHT:.1f} m", INK, 32, "mm")
        if u > 0.95:
            # the hair lies from hx0 to the right; its total includes the drop from the head
            end = hx0 + Lpx - (GY - 3 - (GY - 150 * s - 6 * s))
            tag(d, min(end, W - 160), GY - 90, f"{NAIVE:.1f} m of hair", BALL, 36, "mm")
            d.line([(end, GY - 60), (end, GY - 10)], fill=BALL, width=4)
    elif key == "cycle":
        x0, x1, y0, y1 = 150, 1000, 560, 1180              # chart: years 0..20 across, length 0..2.4 m up
        T, Lm = 20.0, 2.4
        X = lambda t: x0 + (x1 - x0) * t / T
        Y = lambda m: y1 - (y1 - y0) * m / Lm
        d.rounded_rectangle([x0 - 120, y0 - 50, x1 + 40, y1 + 110], radius=30, fill=(255, 255, 255))
        d.line([(x0, y1), (x1, y1)], fill=INK, width=3); d.line([(x0, y1), (x0, y0)], fill=INK, width=3)
        for t in range(0, 21, 4):
            d.line([(X(t), y1), (X(t), y1 + 10)], fill=INK, width=3); label(d, X(t), y1 + 32, str(t), INK, 26, "mm", "SemiBold")
        label(d, (x0 + x1) / 2, y1 + 75, "years", INK, 28, "mm", "SemiBold")
        for m in (0.5, 1.0, 1.5, 2.0):
            d.line([(x0 - 10, Y(m)), (x0, Y(m))], fill=INK, width=3); label(d, x0 - 18, Y(m), f"{m:g} m", INK, 24, "rm", "SemiBold")
        tc = T * smooth((el - 0.2) / 4.2)                   # the time cursor
        dashed(d, (X(0), Y(0)), (X(tc), Y(min(Lm, tc * RATE_CM_YEAR / 100))), GREY, 4)
        if tc > 12: tag(d, X(13.5), Y(13.5 * RATE_CM_YEAR / 100) - 60, "if it never fell out", GREY, 28, "mm")
        cyc = ANAGEN_TYP + CATAGEN_Y + TELOGEN_Y
        pts = []
        t = 0.0
        while t <= tc:
            ph = t % cyc
            pts.append((X(t), Y(min(ph, ANAGEN_TYP) * RATE_CM_YEAR / 100)))
            t += 0.02
        for a, b in zip(pts, pts[1:]):
            if b[1] - a[1] > 20: continue                    # the drop when the hair falls out: no line, an arrow below
            d.line([a, b], fill=BALL, width=6)
        n = 0
        while (n + 1) * cyc <= tc:
            xx = X((n + 1) * cyc)
            d.line([(xx, Y(TYPL) + 8), (xx, y1 - 14)], fill=HAIR, width=3)
            d.polygon([(xx - 9, y1 - 24), (xx + 9, y1 - 24), (xx, y1 - 8)], fill=HAIR)
            n += 1
        if n >= 1: tag(d, X(cyc), Y(TYPL) - 45, "falls out", HAIR, 28, "mm")
        if tc > 1.5: tag(d, X(3.4), Y(1.3), f"grows ≈ {ANAGEN_TYP:.0f} years", BALL, 28, "mm")
    elif key == "max":
        ground(d)
        ppm = 420.0                                        # px per metre: you at full size
        s = HEIGHT * ppm / 176
        x = 470
        u = smooth((el - 0.3) / 2.6)
        person(d, x, GY, s, hair_px=TYPL * ppm * u, trail=-1)
        top = GY - 150 * s - 6 * s                          # where the strands start
        xm = x - 10 * s - 16 * s - 50
        if u > 0.5:
            dashed(d, (xm, top), (xm, top + MAXL * ppm), BALL, 5)
        for val, lab, col, yy in ((TYPL, f"typical: {TYPL * 100:.0f} cm (4 years)", HAIR, top + TYPL * ppm),
                                  (MAXL, f"longest: {MAXL * 100:.0f} cm (8 years)", BALL, top + MAXL * ppm)):
            if u > 0.95 or (val == TYPL and u > 0.6):
                d.line([(xm - 30, yy), (x + 130, yy)], fill=col, width=4)
                tag(d, x + 140, yy, lab, col, 30, "lm")
        d.line([(x + 120, GY), (x + 120, GY - HEIGHT * ppm)], fill=INK, width=3)
        label(d, x + 140, GY - HEIGHT * ppm + 20, f"you: {HEIGHT:.2f} m", INK, 28, "lm")
    elif key == "day":
        ground(d)
        ppm = 30.0                                          # px per metre, the court from above
        cx0, cy0 = 120, 600
        cw, ch = COURT * ppm, 15 * ppm
        d.rectangle([cx0, cy0, cx0 + cw, cy0 + ch], fill=WOOD, outline=LIGHT, width=4)
        d.line([(cx0 + cw / 2, cy0), (cx0 + cw / 2, cy0 + ch)], fill=LIGHT, width=4)
        d.ellipse([cx0 + cw / 2 - 54, cy0 + ch / 2 - 54, cx0 + cw / 2 + 54, cy0 + ch / 2 + 54], outline=LIGHT, width=4)
        for sx, dirn in ((cx0, 1), (cx0 + cw, -1)):
            d.arc([sx - 6.75 * ppm, cy0 + ch / 2 - 6.75 * ppm, sx + 6.75 * ppm, cy0 + ch / 2 + 6.75 * ppm], -90 if dirn > 0 else 90, 90 if dirn > 0 else 270, fill=LIGHT, width=4)
            d.rectangle([min(sx, sx + dirn * 5.8 * ppm), cy0 + ch / 2 - 2.45 * ppm, max(sx, sx + dirn * 5.8 * ppm), cy0 + ch / 2 + 2.45 * ppm], outline=LIGHT, width=4)
        label(d, cx0 + cw / 2, cy0 - 36, f"basketball court: {COURT:.0f} m (FIBA)", INK, 30, "mm", "SemiBold")
        u = smooth((el - 0.3) / 3.0)
        yl = cy0 + ch + 60
        d.line([(cx0, yl), (cx0 + DAY_M * ppm * u, yl)], fill=HAIR, width=10)
        dot(d, cx0, yl, 9, HAIR)
        if u > 0.95: tag(d, cx0 + DAY_M * ppm - 10, yl + 52, f"{DAY_M:.1f} m: all your hairs, one day", BALL, 30, "rm")
        # 100,000 hairs: a little grid of dots, every dot 1,000 hairs
        gx, gy = 140, 1198
        for i in range(100):
            if i / 100 > smooth((el - 0.1) / 1.5): break
            dot(d, gx + (i % 25) * 32, gy + (i // 25) * 32, 9, HAIR if i < 90 else GREY)
        label(d, gx + 24 * 32 / 2, gy + 4 * 32 + 14, "each dot: 1,000 hairs · 90 of 100 growing", INK, 26, "mm", "SemiBold")
    elif key == "year":
        ground(d)
        y0, y1 = 560, GY                                    # 0..12 km
        ppk = (y1 - y0) / 12.0
        for km in range(0, 13, 2):
            yy = y1 - km * ppk
            d.line([(70, yy), (90, yy)], fill=INK, width=3); label(d, 100, yy, f"{km} km", INK, 24, "lm", "SemiBold")
        mountain(d, 230, 690, GY, EVEREST / 1000 * ppk)
        tag(d, 460, GY - EVEREST / 1000 * ppk - 40, f"Everest {EVEREST / 1000:.2f} km", INK, 30, "mm")
        u = smooth((el - 0.3) / 2.8)
        bx = 830
        d.rectangle([bx - 14, GY - YEAR_KM * ppk * u, bx + 14, GY], fill=HAIR)
        if u > 0.95:
            tag(d, bx, GY - YEAR_KM * ppk - 40, f"{YEAR_KM:.1f} km: one year", BALL, 30, "mm")
        # the earlier step: one day (30 m) is a sliver
        d.rectangle([bx + 70, GY - max(3, DAY_M / 1000 * ppk), bx + 90, GY], fill=HAIR)
        tag(d, bx + 80, GY - 60, "1 day", GREY, 24, "mm")
    elif key == "life":
        # the Earth's curve at the bottom, heights 0..900 km
        y1 = GY; ppk = (y1 - 560) / 900.0
        R = 2400
        d.ellipse([W / 2 - R, y1, W / 2 + R, y1 + 2 * R], fill=GROUND)
        u = smooth((el - 0.3) / 3.0)
        for km in range(0, 901, 200):
            yy = y1 - km * ppk
            d.line([(60, yy), (80, yy)], fill=INK, width=3); label(d, 90, yy, f"{km} km", INK, 24, "lm", "SemiBold")
        yi = y1 - ISS * ppk
        dashed(d, (230, yi), (1000, yi), GREY, 3)
        station(d, 380, yi, 0.9)
        tag(d, 380, yi + 60, f"Space Station · {ISS:.0f} km", INK, 28, "mm")
        bx = 800
        d.rectangle([bx - 16, y1 - LIFE_KM * ppk * u, bx + 16, y1], fill=HAIR)
        if u > 0.95: tag(d, bx, y1 - LIFE_KM * ppk - 40, "≈ 800 km: a lifetime", BALL, 30, "mm")
        # Everest and one year: slivers now
        mountain(d, 520, 600, y1, max(4, EVEREST / 1000 * ppk))
        tag(d, 560, y1 - 50, "Everest", GREY, 24, "mm")
        d.rectangle([bx + 60, y1 - max(3, YEAR_KM * ppk), bx + 78, y1], fill=HAIR)
        tag(d, bx + 69, y1 - 50, "1 year", GREY, 24, "mm")
    elif key == "twist":
        ground(d)
        x0, x1, y = 80, 1000, 640
        u = smooth((el - 0.3) / 2.5)
        d.rounded_rectangle([x0, y - 34, x1, y + 34], radius=14, fill=(205, 205, 212))
        d.rounded_rectangle([x0, y - 34, x0 + (x1 - x0) * (1 - (1 - SHARE) * u), y + 34], radius=14, fill=BALL)
        label(d, x0, y - 66, "all the hair you ever grow: ≈ 800 km", INK, 30, "lm", "SemiBold")
        if u > 0.95:
            xs = x0 + (x1 - x0) * SHARE
            d.line([(xs, y + 34), (xs, y + 80)], fill=BALL, width=4)
            tag(d, x0 + 4, y + 110, f"on your head: {ON_HEAD:.0f} km ({SHARE:.0%})", BALL, 30, "lm")
            tag(d, x1, y + 180, f"fell out: {1 - SHARE:.0%}", GREY, 30, "rm")
        # you, with hairs falling now and then
        s = 2.4; x = 300
        person(d, x, GY, s, hair_px=TYPL * 300, trail=-1)
        for j in range(7):
            ph = (el * 0.55 + j / 7) % 1.0
            fx = x - 60 - j * 14 + math.sin(el * 2 + j) * 18
            fy = GY - 330 + ph * 320
            ang = math.sin(el * 3 + j) * 0.6
            d.line([(fx, fy), (fx + 34 * math.cos(ang + 1.2), fy + 34 * math.sin(ang + 1.2))], fill=HAIR, width=4)
        pile = int(40 * smooth(el / 6))
        for j in range(pile):
            ax = x + 140 + (j * 37) % 260; ay = GY - 4 - (j % 3) * 3
            d.line([(ax, ay), (ax + 40, ay - 6 + (j % 5) * 3)], fill=HAIR, width=4)
        if el > 2.0: tag(d, x + 270, GY - 70, f"≈ {SHED:.0f} a day", HAIR, 30, "mm")

def hook_scene(d, el):
    ground(d)
    s = 2.3; x = 330
    L = 1000 * smooth((el - 0.2) / 2.8)
    person(d, x, GY, s, hair_px=40 + L, trail=1)

def outro_scene(d, el):
    ground(d)
    person(d, 300, GY, 1.6, hair_px=MAXL * 230, trail=1)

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
        for j, part in enumerate(["never cut", "your hair?"]):
            d.text((W / 2, 300 + j * 130), part, font=fit(d, part, "ExtraBold", 130, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, 560), "not once, your whole life", font=font("SemiBold", 46), fill=GREY, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        sky = Image.new("RGB", (W, TOP - 8)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2: card(d, k)
    else:
        outro_scene(d, el)
        for j, part in enumerate(["never cut:", "≈ 1 metre", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 76, W - 80), fill=BALL if j == 1 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 900], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("1 cm of growth a month (Wolfram 2003, J Am Acad Dermatol)",
                               f"about {HAIRS:,} scalp hairs (Cleveland Clinic J Med 2009)",
                               "each hair grows 2–8 years (typically 4), then falls out",
                               f"{ANAGEN_SHARE:.0%} of hairs growing at any time",
                               f"a life: {LIFE} years (UN, 2024) · you: {HEIGHT:.2f} m")):
            d.text((140, 597 + j * 62), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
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
        extra = {"s1": 0.5, "s2": 0.6, "s6": 0.6, "s7": 0.9}.get(key, 0.35)   # time to see the numbers land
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
    FX = {"rate": ("wind", 0.4), "naive": ("wind", 0.4), "cycle": ("hit", 1.6), "max": ("wind", 0.4),
          "day": ("wind", 0.4), "year": ("hit", 1.6), "life": ("hit", 1.6), "twist": ("hit", 3.0)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_hair_never_cut.mp4", FPS)
    srt(subs, f"{D}/whatif_hair_never_cut.srt")
    print("total", round(total, 1))
