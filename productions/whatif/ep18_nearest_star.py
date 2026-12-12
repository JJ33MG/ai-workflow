"""What If 18 (12 Dec): "What if you flew to the nearest star?" Proxima Centauri, 4.24 light-years away: forty trillion
kilometres, by car, by airliner, at Voyager 1's speed and at Parker Solar Probe's record speed; then the Sun shrunk to a
grain of sand on Dam Square in Amsterdam, and light itself: the light arriving tonight left Proxima in 2022, and a
"hello" sent now is answered in 2035. Every number computed two ways in physics_star.py.
Values: NASA/ESO (4.24 ly), IAU (light-year, au), NASA JPL (Voyager 1 ~17 km/s), NASA (Parker 191.2 km/s), NASA Sun
fact sheet, ICS chart (66 Ma), Smithsonian (300,000 years of Homo sapiens). The camera grows from the Sun to Proxima;
earlier answers stay as small chips under the title; space background for the space steps."""
import math, os, random, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from physics_star import (D_LY, AU, CAR, PLANE, VOYAGER, PARKER, DINO, SAPIENS, GEN, DAM, TOWNS, WRITING_BC, NOW,
                          d_km, laps, car, plane, voyager, parker, generations, model_earth_cm, model_proxima_km,
                          light_left, reply, haversine)
D = "/tmp/claude-0/whatif18"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, SPACE, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (14, 18, 40), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, SUNC, SEA, EARTHC, DIM = (90, 95, 110), (250, 250, 252), (255, 205, 70), (70, 140, 210), (70, 140, 230), (150, 160, 185)
VOICE = ("am_michael", 1.15)
GY, TOPY = 1400, 520

KM, CAR_Y, PLANE_Y, VOY_Y, PAR_Y, GENS = d_km(), car(), plane(), voyager(), parker(), generations()
LAPS, ECM, PKM = laps(), model_earth_cm(), model_proxima_km()
LEFT_BC = -(NOW - PAR_Y)                     # 4621 BC
ALK = haversine(DAM, TOWNS["Alkmaar"])
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip, space?
STAGES = [
    ("dist", f"{KM / 1e12:.0f} trillion km", "to Proxima Centauri",
     "Proxima Centauri, the nearest star: four point two four light-years. Forty trillion kilometres.",
     ((f"{D_LY:.2f}", "light-years"), (f"{LAPS / 1e9:.0f} billion", "laps of the Earth")), f"{round(KM, -12):,.0f} km", f"{KM / 1e12:.0f} trillion km", True),
    ("car", f"{CAR_Y / 1e6:.0f} million years", f"by car, {CAR:.0f} km/h, nonstop",
     "By car, at a hundred, nonstop: forty-six million years. More than two thirds of the time since the dinosaurs.",
     ((f"{CAR:.0f} km/h", "never stopping"), (f"{CAR_Y / 1e6:.0f} M yr", "on the road")), f"the dinosaurs died out {DINO / 1e6:.0f} million years ago", f"car: {CAR_Y / 1e6:.0f} M yr", False),
    ("plane", f"{PLANE_Y / 1e6:.1f} million years", f"by airliner, {PLANE:.0f} km/h",
     "By airliner: five million years. Seventeen times all of human history.",
     ((f"{PLANE:.0f} km/h", "cruising"), (f"{PLANE_Y / SAPIENS:.0f}×", "all of humankind")), f"Homo sapiens: about {SAPIENS:,} years", f"plane: {PLANE_Y / 1e6:.1f} M yr", False),
    ("voyager", f"{round(VOY_Y, -3):,.0f} years", f"at Voyager 1's {VOYAGER:.0f} km/s",
     "Voyager one, seventeen kilometres a second: seventy-five thousand years. Three thousand generations on board.",
     ((f"{VOYAGER:.0f} km/s", "Voyager 1"), (f"≈ {round(GENS, -2):,.0f}", "generations")), f"{GEN} years a generation", f"Voyager: {round(VOY_Y, -3):,.0f} yr", True),
    ("parker", f"{round(PAR_Y, -1):,.0f} years", f"at Parker's record {PARKER:.0f} km/s",
     "Parker Solar Probe, the fastest thing ever built: six and a half thousand years. Longer than all of written history.",
     ((f"{PARKER:.0f} km/s", "fastest ever built"), (f"{round(LEFT_BC, -1):.0f} BC", "leave then, arrive now")), f"writing is about {WRITING_BC + 2026:,} years old", f"Parker: {round(PAR_Y, -1):,.0f} yr", True),
    ("model", f"{PKM:.0f} km", "if the Sun were a grain of sand",
     "Shrink the Sun to a grain of sand in Amsterdam. Earth is eleven centimetres away. Proxima: twenty-nine kilometres.",
     (("1 mm", "the Sun"), (f"{ECM:.0f} cm", "to the Earth")), f"Amsterdam to Alkmaar: {ALK:.0f} km", f"sand model: {PKM:.0f} km", False),
    ("light", f"{D_LY:.2f} years", "at the speed of light",
     "Even light takes four and a quarter years. The light reaching us tonight left Proxima in 2022. Say hello now: the answer comes in 2035.",
     (("Sep 2022", "tonight's light left"), (f"{reply():.0f}", "the answer arrives")), "light: 300,000 km every second", None, True),
]
HOOK = "What if you flew to the nearest star?"
OUTRO = "Nonstop, straight line, today's speeds. Which what if next?"
ASSUME = "Proxima 4.24 light-years (NASA, ESO) · nonstop · straight line · constant speed · Dec 2026"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)
STARS = [(random.Random(i).randrange(W), random.Random(i + 500).randrange(0, H), random.Random(i + 77).choice((1, 2, 2, 3)),
          random.Random(i + 9).randrange(120, 230)) for i in range(220)]

def bg(d, space):
    if space:
        d.rectangle([0, 0, W, H], fill=SPACE)
        for x, y, s_, c in STARS: d.ellipse([x - s_ / 2, y - s_ / 2, x + s_ / 2, y + s_ / 2], fill=(c, c, min(255, c + 20)))
        return LIGHT
    for y in range(0, H, 4):
        a = y / H; d.rectangle([0, y, W, y + 4], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
    return INK

def ground(d): d.rectangle([0, GY, W, H], fill=GROUND)
def dot(d, x, y, r, col): d.ellipse([x - r, y - r, x + r, y + r], fill=col)
def glow(d, x, y, r, col):
    for k in range(4, 0, -1):
        c = tuple(int(col[j] * 0.25 + SPACE[j] * 0.75) for j in range(3)) if k > 1 else col
        dot(d, x, y, r * (1 + 0.5 * (k - 1)) if k > 1 else r, c)

def ball(d, x, y, r):
    dot(d, x, y, r, BALL)
    if r > 8: d.ellipse([x - r * 0.55, y - r * 0.6, x - r * 0.15, y - r * 0.2], fill=(255, 170, 150))

def tick_label(d, x, y, txt, col, size=30, anchor="mm"): d.text((x, y), txt, font=font("Bold", size), fill=col, anchor=anchor)

def car_icon(d, x, y, s=1.0):
    d.rounded_rectangle([x - 70 * s, y - 40 * s, x + 70 * s, y - 8 * s], radius=int(10 * s), fill=BALL)
    d.polygon([(x - 38 * s, y - 40 * s), (x - 22 * s, y - 66 * s), (x + 28 * s, y - 66 * s), (x + 46 * s, y - 40 * s)], fill=BALL)
    d.polygon([(x - 28 * s, y - 42 * s), (x - 17 * s, y - 60 * s), (x + 2 * s, y - 60 * s), (x + 2 * s, y - 42 * s)], fill=(200, 228, 255))
    d.polygon([(x + 8 * s, y - 42 * s), (x + 8 * s, y - 60 * s), (x + 25 * s, y - 60 * s), (x + 37 * s, y - 42 * s)], fill=(200, 228, 255))
    for wx in (x - 40 * s, x + 40 * s): dot(d, wx, y - 8 * s, 16 * s, INK); dot(d, wx, y - 8 * s, 7 * s, (180, 180, 190))

def plane_icon(d, x, y, s=1.0):
    d.rounded_rectangle([x - 120 * s, y - 14 * s, x + 120 * s, y + 14 * s], radius=int(14 * s), fill=LIGHT, outline=INK, width=3)
    d.polygon([(x - 10 * s, y), (x - 60 * s, y + 75 * s), (x - 30 * s, y + 75 * s), (x + 40 * s, y)], fill=(215, 220, 232), outline=INK)
    d.polygon([(x - 10 * s, y), (x - 50 * s, y - 55 * s), (x - 28 * s, y - 55 * s), (x + 30 * s, y)], fill=(215, 220, 232), outline=INK)
    d.polygon([(x - 105 * s, y - 10 * s), (x - 128 * s, y - 52 * s), (x - 110 * s, y - 52 * s), (x - 85 * s, y - 10 * s)], fill=BALL)
    for k in range(7): dot(d, x - 60 * s + k * 22 * s, y - 3 * s, 4 * s, GREY)
    d.polygon([(x + 120 * s, y), (x + 104 * s, y - 13 * s), (x + 104 * s, y + 13 * s)], fill=INK)

def voyager_icon(d, x, y, s=1.0):
    d.line([(x, y), (x - 70 * s, y + 30 * s)], fill=DIM, width=3); d.line([(x, y), (x + 60 * s, y - 40 * s)], fill=DIM, width=3)
    d.rectangle([x - 12 * s, y - 2 * s, x + 12 * s, y + 18 * s], fill=(200, 170, 90))
    d.ellipse([x - 32 * s, y - 34 * s, x + 32 * s, y + 2 * s], fill=LIGHT, outline=DIM, width=2)
    dot(d, x + 60 * s, y - 40 * s, 5 * s, DIM)

def parker_icon(d, x, y, s=1.0):
    d.rectangle([x - 40 * s, y - 30 * s, x - 30 * s, y + 30 * s], fill=LIGHT)                       # heat shield
    d.polygon([(x - 28 * s, y - 14 * s), (x + 30 * s, y - 10 * s), (x + 30 * s, y + 10 * s), (x - 28 * s, y + 14 * s)], fill=(200, 170, 90))
    d.line([(x + 30 * s, y), (x + 52 * s, y)], fill=DIM, width=3)
    d.rectangle([x - 6 * s, y - 34 * s, x + 6 * s, y - 14 * s], fill=EARTHC); d.rectangle([x - 6 * s, y + 14 * s, x + 6 * s, y + 34 * s], fill=EARTHC)

def person_mini(d, x, y, col):          # 14 px wide cell, a head and a body
    dot(d, x, y - 4, 3, col); d.line([(x, y - 1), (x, y + 6)], fill=col, width=3)

def chips(d, k, col):
    items = [STAGES[j][6] for j in range(k) if STAGES[j][6]][-3:]
    if items: d.text((W / 2, 405), "  ·  ".join(items), font=fit(d, "  ·  ".join(items), "SemiBold", 30, W - 80), fill=col, anchor="mm")

def card(d, k):
    (a, la), (b, lb) = STAGES[k][4]
    d.rounded_rectangle([90, 1500, W - 90, 1745], radius=40, fill=(255, 255, 255))
    for x, val, lab, col in ((W / 2 - 215, a, la, INK), (W / 2 + 215, b, lb, BALL)):
        d.text((x, 1560), val, font=fit(d, val, "ExtraBold", 62, 400), fill=col, anchor="mm")
        d.text((x, 1616), lab, font=font("SemiBold", 30), fill=GREY, anchor="mm")
    d.text((W / 2, 1693), STAGES[k][5], font=fit(d, STAGES[k][5], "SemiBold", 42, W - 240), fill=INK, anchor="mm")

def fmt_km(x):
    for v, n in ((1e12, "trillion km"), (1e9, "billion km"), (1e6, "million km")):
        if x >= v: return f"{x / v:,.0f} {n}" if x / v >= 10 else f"{x / v:.1f} {n}"
    return f"{x:,.0f} km"

def timeline(d, y, items, maxv, x0=90, x1=W - 90, unit="million years", scale=1e6):
    """Bars to scale: items = (label, value, colour, fraction shown)."""
    for j, (lab, val, col, fr) in enumerate(items):
        yy = y + j * 150
        d.rounded_rectangle([x0, yy, x1, yy + 56], radius=28, fill=(255, 255, 255), outline=INK, width=3)
        w = (x1 - x0) * val / maxv * fr
        if w > 1: d.rounded_rectangle([x0, yy, x0 + max(w, 56 if val / maxv > 0.06 else w), yy + 56], radius=28 if w > 56 else int(w / 2), fill=col)
        d.text((x0, yy - 14), lab, font=font("Bold", 34), fill=INK, anchor="ls")
        v = val * fr / scale
        d.text((x1, yy - 14), f"{v:,.1f} {unit}" if scale > 1 and v < 10 else f"{v:,.0f} {unit}", font=font("ExtraBold", 34), fill=col if col != INK else INK, anchor="rs")

def scene(d, k, el):
    key = STAGES[k][0]
    u = smooth((el - 0.5) / 3.0)
    if key == "dist":        # the camera grows: from the inner Solar System to Proxima, on a straight line
        y = 1000; x0, x1 = 110, W - 110
        span = math.exp(lerp(math.log(3.2 * AU), math.log(KM * 1.08), smooth((el - 0.4) / 4.2)))
        s = (x1 - x0) / span
        glow(d, x0, y, 16, SUNC); tick_label(d, x0, y + 60, "Sun", SUNC, 32)
        for name, dist, col, r in (("Earth", AU, EARTHC, 8), ("Neptune", 30.07 * AU, (120, 170, 255), 9)):
            x = x0 + dist * s
            if x - x0 > 40 and x < W - 90:
                dot(d, x, y, r, col); tick_label(d, x, y - 50, name, col, 32)
        xp = x0 + KM * s
        if xp < W + 30:
            glow(d, xp, y, 20, BALL); tick_label(d, xp, y + 60, "Proxima", BALL, 32)
            if xp < x1 + 5:
                d.line([(x0, y + 120), (xp, y + 120)], fill=LIGHT, width=3)
                for xx in (x0, xp): d.line([(xx, y + 105), (xx, y + 135)], fill=LIGHT, width=3)
                d.text(((x0 + xp) / 2, y + 170), f"{D_LY} light-years", font=font("ExtraBold", 44), fill=LIGHT, anchor="mm")
        else:
            d.text((x1, y), "→", font=font("ExtraBold", 60), fill=BALL, anchor="mm")
        # scale bar: how much the screen width is
        d.text((W / 2, 640), "screen width:", font=font("SemiBold", 34), fill=DIM, anchor="mm")
        d.text((W / 2, 700), fmt_km(span * W / (x1 - x0)), font=font("ExtraBold", 56), fill=LIGHT, anchor="mm")
        if el > 2.5:
            n = min(LAPS, LAPS * smooth((el - 2.5) / 2.5))
            d.text((W / 2, 1330), f"{n / 1e6:,.0f} million laps of the Earth" if n < 1e9 * 0.995 else "1 billion laps of the Earth",
                   font=font("Bold", 40), fill=EARTHC, anchor="mm")
        return
    if key == "car":         # the car drives; years on the road against the time since the dinosaurs, to scale
        ground(d); d.rectangle([0, GY + 30, W, GY + 90], fill=(70, 75, 85))
        for xx in range(-int(el * 300) % 120 - 120, W, 120): d.rectangle([xx, GY + 57, xx + 60, GY + 63], fill=LIGHT)
        car_icon(d, 330, GY + 70, 1.4)
        timeline(d, 620, (("the car trip", CAR_Y, BALL, u), ("since the dinosaurs", DINO, INK, smooth((el - 1.5) / 1.5))), DINO)
        d.text((W / 2, 1000), "non-stop, no fuel stops, no sleep", font=font("SemiBold", 34), fill=INK, anchor="mm")
        # a little T. rex skull marker at the end of the dinosaur bar is overkill: a label is enough
        return
    if key == "plane":       # the airliner flies; the trip against all of human history
        ground(d)
        plane_icon(d, 300 + 60 * math.sin(el * 0.8), 1150, 1.3)
        timeline(d, 620, (("the flight", PLANE_Y, BALL, u), ("humans so far", SAPIENS, INK, smooth((el - 1.5) / 1.0))),
                 PLANE_Y)
        d.text((W / 2, 1000), "Homo sapiens: a sliver", font=font("SemiBold", 34), fill=INK, anchor="mm")
        return
    if key == "voyager":     # 3,000 generations fill up, a probe drifting above
        voyager_icon(d, 140 + 40 * el, 520, 1.0)
        cols, cw = 60, 15; x0, y0 = (W - cols * cw) / 2 + cw / 2, 610
        n = int(round(GENS) * smooth((el - 0.6) / 4.0))
        for j in range(n):
            r_, c_ = divmod(j, cols)
            person_mini(d, x0 + c_ * cw, y0 + r_ * 15, BALL if j == n - 1 else (LIGHT if r_ % 2 == 0 else DIM))
        d.text((W / 2, 1400), f"generation {n:,}", font=font("ExtraBold", 54), fill=LIGHT, anchor="mm")
        d.text((W / 2, 1455), "each dot: one generation", font=font("SemiBold", 30), fill=DIM, anchor="mm")
        return
    if key == "parker":      # a history line: leave in 4621 BC, arrive today
        y = 980; x0, x1 = 90, W - 90; a, b = -LEFT_BC, 2026.95
        X = lambda yr: x0 + (yr - a) / (b - a) * (x1 - x0)
        d.line([(x0, y), (x1, y)], fill=DIM, width=6)
        marks = ((-WRITING_BC, "first writing", "3200 BC", -1), (-2560, "Great Pyramid", "2560 BC", 1), (0, "year 1", "", -1),
                 (2026, "today", "2026", 1))
        for yr, lab, sub, side in marks:
            x = X(yr); d.line([(x, y - 18), (x, y + 18)], fill=LIGHT, width=4)
            ty = y - 110 if side < 0 else y + 60
            d.text((x, ty), lab, font=font("Bold", 32), fill=LIGHT, anchor="mm")
            if sub: d.text((x, ty + 38), sub, font=font("SemiBold", 28), fill=DIM, anchor="mm")
        d.text((x0, y + 160), f"leave in {round(LEFT_BC, -1):.0f} BC", font=font("Bold", 34), fill=BALL, anchor="lm")
        d.text((x1, y + 160), "arrive now", font=font("Bold", 34), fill=BALL, anchor="rm")
        px = lerp(x0, x1, u)
        d.line([(x0, y), (px, y)], fill=BALL, width=8)
        parker_icon(d, px, y - 220 + 0 * el, 1.1); d.line([(px, y - 180), (px, y - 20)], fill=BALL, width=2)
        yr = lerp(a, b, u)
        d.text((W / 2, 640), f"{-yr:.0f} BC" if yr < 0 else f"AD {min(2026, max(1, int(yr)))}", font=font("ExtraBold", 64), fill=LIGHT, anchor="mm")
        return
    if key == "model":       # close-up on a ruler, then the map of Amsterdam with a 29 km ring
        if el < 3.2:
            d.rectangle([0, GY, W, H], fill=GROUND)
            s = 80; x0, y0 = 80, 1150                    # 80 px per cm
            d.rectangle([x0 - 10, y0, x0 + 11.9 * s, y0 + 60], fill=(250, 230, 150), outline=INK, width=2)
            for c in range(12):
                d.line([(x0 + c * s, y0), (x0 + c * s, y0 + 26)], fill=INK, width=2)
                d.text((x0 + c * s, y0 + 44), f"{c}", font=font("SemiBold", 24), fill=INK, anchor="mm")
            d.text((x0 + 11.9 * s - 6, y0 + 44), "cm", font=font("SemiBold", 24), fill=INK, anchor="rm")
            sx, ex, yy = x0, x0 + ECM * s, y0 - 60
            dot(d, sx, yy, 0.05 * s, SUNC)                # 1 mm grain = 8 px wide
            d.ellipse([sx - 4, yy - 4, sx + 4, yy + 4], fill=SUNC, outline=INK)
            if el > 1.0:
                dot(d, ex, yy, 3, EARTHC)                 # 9 micrometres would be 0.07 px: drawn big enough to see
                d.line([(sx + 10, yy - 50), (ex - 10, yy - 50)], fill=INK, width=3)
                for xx in (sx, ex): d.line([(xx, yy - 65), (xx, yy - 35)], fill=INK, width=3)
                d.text(((sx + ex) / 2, yy - 90), f"{ECM:.0f} cm", font=font("ExtraBold", 54), fill=INK, anchor="mm")
            d.text((sx, yy + 30 - 200), "Sun: a 1 mm\ngrain of sand", font=font("Bold", 34), fill=INK, anchor="la")
            if el > 1.0: d.text((ex, yy - 260), "Earth:\na speck", font=font("Bold", 34), fill=EARTHC, anchor="ma")
            d.text((W / 2, 640), "on Dam Square, Amsterdam", font=font("SemiBold", 40), fill=INK, anchor="mm")
            return
        e2 = el - 3.2
        top, bot = 450, H; cx, cy = W / 2, 990; s = 14.0          # px per km
        P = lambda ll: (cx + math.radians(ll[1] - DAM[1]) * math.cos(math.radians(DAM[0])) * 6371.0088 * s,
                        cy - math.radians(ll[0] - DAM[0]) * 6371.0088 * s)
        d.rectangle([0, top, W, bot], fill=GROUND)
        coast = [(51.95, 4.08), (52.10, 4.27), (52.25, 4.43), (52.37, 4.525), (52.47, 4.58), (52.58, 4.62), (52.70, 4.64), (52.85, 4.68)]
        pts = [(x, min(bot, max(top, y))) for x, y in (P(c) for c in coast)]
        d.polygon([(0, top)] + [p for p in pts[::-1]] + [(0, bot)], fill=SEA)
        d.rectangle([0, top - 2, W, top], fill=INK)
        d.text((95, 720), "North\nSea", font=font("Bold", 34), fill=LIGHT, anchor="mm", align="center")
        for name, ll in TOWNS.items():
            x, y = P(ll)
            if top < y < bot:
                dot(d, x, y, 7, INK)
                if name == "Zandvoort": d.text((x, y + 14), name, font=font("Bold", 28), fill=INK, anchor="mt")
                else: d.text((x, y - 14), name, font=font("Bold", 28), fill=INK, anchor="mb")
        R = PKM * s * smooth(e2 / 1.6)
        d.ellipse([cx - R, cy - R, cx + R, cy + R], outline=BALL, width=6)
        dot(d, cx, cy, 8, SUNC); d.ellipse([cx - 8, cy - 8, cx + 8, cy + 8], outline=INK, width=2)
        d.text((cx, cy + 22), "Sun", font=font("Bold", 30), fill=INK, anchor="mt")
        if e2 > 1.6:
            ax, ay = P(TOWNS["Alkmaar"]); bear = math.atan2(ay - cy, ax - cx)
            px, py = cx + PKM * s * math.cos(bear), cy + PKM * s * math.sin(bear)
            dot(d, px, py, 10, BALL)
            d.rounded_rectangle([px + 22, py + 34, px + 202, py + 86], radius=14, fill=(255, 255, 255))
            d.text((px + 112, py + 60), "Proxima", font=font("ExtraBold", 36), fill=BALL, anchor="mm")
            d.text((W - 40, 490), f"{PKM:.0f} km ≈ a 6-hour walk", font=font("Bold", 36), fill=INK, anchor="rm")
        return
    if key == "light":       # a pulse of light comes from Proxima to Earth: Sep 2022 to Dec 2026; then hello and back
        ex, ey, px, py = 200, 1300, 880, 620
        glow(d, px, py, 26, BALL); tick_label(d, px, py - 60, "Proxima", BALL, 34)
        dot(d, ex, ey, 22, EARTHC); tick_label(d, ex, ey + 55, "Earth", EARTHC, 34)
        d.line([(ex, ey), (px, py)], fill=(60, 66, 96), width=3)
        p1 = smooth((el - 0.3) / 4.2)
        yr = light_left() + D_LY * p1
        if el < 5.2:
            qx, qy = lerp(px, ex, p1), lerp(py, ey, p1)
            d.line([(px, py), (qx, qy)], fill=(255, 240, 160), width=6); glow(d, qx, qy, 10, (255, 240, 160))
            lab = "light leaves Proxima" if p1 < 0.15 else "tonight it arrives" if p1 > 0.97 else "on its way"
        else:
            p2 = smooth((el - 5.4) / 5.0); yr = NOW + 2 * D_LY * p2
            f = 2 * p2 if p2 < 0.5 else 2 - 2 * p2
            qx, qy = lerp(ex, px, f), lerp(ey, py, f)
            glow(d, qx, qy, 10, LIGHT)
            lab = "hello…" if p2 < 0.5 else "…and the answer" if p2 < 0.99 else "the answer arrives"
        months = ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")
        d.text((W / 2, 860), f"{months[min(11, int((yr % 1) * 12))]} {int(yr)}", font=font("ExtraBold", 90), fill=LIGHT, anchor="mm")
        d.text((W / 2, 950), lab, font=font("SemiBold", 40), fill=(255, 240, 160), anchor="mm")
        return

def hook_scene(d, el, big=False):
    ground(d)
    bx, by = 260, GY - 60
    ball(d, bx, by, 60)
    sx, sy = 860, 640
    tw = 1 + 0.25 * math.sin(el * 6)
    for k in range(4): d.line([(sx - 26 * tw, sy), (sx + 26 * tw, sy)], fill=(255, 255, 255), width=4); d.line([(sx, sy - 26 * tw), (sx, sy + 26 * tw)], fill=(255, 255, 255), width=4)
    dot(d, sx, sy, 12, BALL)
    d.text((sx, sy + 50), "Proxima Centauri", font=font("Bold", 34), fill=INK, anchor="mt")
    g = 1 if big else smooth(el / 2.0)
    n = 26
    for j in range(int(n * g)):              # a dashed arc from the ball to the star
        t0 = j / n
        x = lerp(bx + 40, sx - 20, t0); y = lerp(by - 70, sy + 20, t0) - math.sin(t0 * math.pi) * 260
        dot(d, x, y, 6, INK)

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    space = kind == "stage" and STAGES[k][7]
    txt = bg(d, space)
    if kind == "hook":
        hook_scene(d, el)
        for j, part in enumerate(["you flew to", "the nearest star?"]):
            d.text((W / 2, 250 + j * 115), part, font=fit(d, part, "ExtraBold", 100, W - 60), fill=INK if j == 0 else BALL, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=txt, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, DIM if space else GREY)
        if el > 1.2: card(d, k)
    else:
        hook_scene(d, el + 5, big=True)
        for j, part in enumerate(["40 trillion km", f"Voyager: {round(VOY_Y, -3):,.0f} years", "Which what if next?"]):
            d.text((W / 2, 235 + j * 115), part, font=font("ExtraBold", 92 if j == 0 else 72), fill=BALL if j == 0 else txt, anchor="mm")
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=txt, anchor="mm")
    d.text((W / 2, 1855), ASSUME, font=fit(d, ASSUME, "Medium", 28, W - 60), fill=DIM if space else (30, 40, 30), anchor="mm")
    im.save(f"{D}/f/{i:05d}.jpg", quality=90)

def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))

def srt(lines_at, path):
    def ts(x):
        ms = int(round(x * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    open(path, "w").write("\n".join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{txt}\n" for i, (a, b, txt) in enumerate(lines_at)))

if __name__ == "__main__":
    os.makedirs(f"{D}/f", exist_ok=True)
    if not os.environ.get("KEEP"): [os.remove(f"{D}/f/{f}") for f in os.listdir(f"{D}/f")]  # KEEP=1: only draw missing frames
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
        extra = {"s0": 0.6, "s5": 0.6, "s6": 0.9}.get(key, 0.35)    # time to watch the zoom, the ring, the answer arrive
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    ins, flt = [], []
    for j, (p, at) in enumerate(voice):
        ins += ["-i", p]; flt.append(f"[{j}:a]adelay={int(at*1000)}|{int(at*1000)}[v{j}]")
    n = len(voice); ws = []
    SFX = "/home/user/ai-workflow/productions/blackbox/sfx/sfx_{}.mp3"
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        fx = [("wind", s_ + 0.2, 0.3, 1.2), ("chime", s_ + 1.2, 0.35, 1.4)]   # a whoosh as the scene changes, a chime for the numbers
        key = STAGES[k][0]
        if key == "dist": fx.append(("drone", s_ + 0.4, 0.25, 4.0))          # the camera pulls out into space
        if key == "model": fx.append(("hit", s_ + 3.2 + 1.6, 0.3, 1.2))      # the ring reaches Proxima
        if key == "light": fx += [("chime", s_ + 4.5, 0.4, 1.6), ("chime", s_ + 10.4, 0.4, 1.6)]   # tonight's light arrives; the answer
        for name, at, vol, ln in fx:
            ins += ["-i", SFX.format(name)]
            flt.append(f"[{n + len(ws)}:a]atrim=0:{ln},afade=t=out:st={ln - 0.3}:d=0.3,volume={vol},adelay={int(at*1000)}|{int(at*1000)}[w{len(ws)}]"); ws.append(1)
    ins += ["-i", f"{D}/music.mp3"]; mi = n + len(ws)
    flt.append(f"[{mi}:a]aloop=loop=-1:size=2e9,atrim=0:{total:.2f},volume=0.12,afade=t=out:st={total-1.5:.2f}:d=1.5[m]")
    flt.append("".join(f"[v{j}]" for j in range(n)) + "".join(f"[w{j}]" for j in range(len(ws))) + f"[m]amix=inputs={n + len(ws) + 1}:normalize=0,atrim=0:{total:.2f},loudnorm=I=-14:TP=-1.5[a]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", ";".join(flt), "-map", "[a]", f"{D}/audio.wav"], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{D}/f/%05d.jpg", "-i", f"{D}/audio.wav", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-shortest", f"{D}/whatif_star.mp4"], check=True)
    srt(subs, f"{D}/whatif_star.srt")
    print("total", round(total, 1))
