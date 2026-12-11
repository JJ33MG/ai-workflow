"""What If 15 (11 Dec): "What if you kept every breath you take in a lifetime?" A resting adult, 15 breaths a minute,
half a litre each, for 73 years (WHO global life expectancy 2023: 73.3). One breath, a day, a life, all that air in
Olympic pools, as one red balloon next to the Statue of Liberty and the Hindenburg, the oxygen the body really keeps,
and the weight of it all. Every number computed two ways in physics_breath.py.
Values: StatPearls (NCBI Bookshelf) for 12-20 breaths a minute and ~500 mL a breath, WHO Global Health Observatory,
World Aquatics pool size, Hindenburg gas capacity (7,062,000 cubic feet), NPS Statue of Liberty height, ideal-gas air
density at 20 C, Boeing 747-400 maximum take-off weight. The camera grows: one breath, a day, a life, a giant balloon
to scale; earlier answers stay as small chips under the title."""
import math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from physics_breath import (RATE, TIDAL_L, YEARS, YEAR_D, POOL_M3, BALLOON_L, HINDENBURG_M3, LIBERTY_M, O2_IN, O2_OUT,
                            BODY_KG, B747_KG, per_day, breaths, m3, pools, sphere_d, o2_m3, air_t, own_weight_days)
D = "/tmp/claude-0/whatif15"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, WATER, O2C, COPPER, LIGHT = (90, 95, 110), (70, 160, 230), (60, 120, 230), (95, 165, 140), (250, 250, 252)
VOICE = ("am_michael", 1.15)
GY, TOPY = 1400, 520                 # ground line and top of the scene

PD, BR, M3, PO, DIA, O2, AT, OWD = per_day(), breaths(), m3(), pools(), sphere_d(), o2_m3(), air_t(), own_weight_days()
HIND = M3 / HINDENBURG_M3
BALLOONS_DAY = 800                   # 761 (0.5 ft3 balloons) .. 946 (11-inch spheres): "about 800"
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("breath", "0.5 L", "in one breath",
     "One breath is about half a litre. Blown into a balloon: a ball ten centimetres wide.",
     ((f"{RATE:.0f}", "breaths a minute"), ("0.5 L", "per breath")), "a red ball 10 cm wide", "0.5 L a breath"),
    ("day", f"{PD:,.0f}", "breaths every day",
     "Fifteen breaths a minute is twenty-one thousand breaths a day. About eight hundred party balloons. Every day.",
     ((f"{PD:,.0f}", "breaths a day"), (f"{PD * TIDAL_L:,.0f} L", "of air")), f"≈ {BALLOONS_DAY} party balloons a day", f"{PD:,.0f} a day"),
    ("life", f"{BR / 1e6:.0f} million", f"breaths in {YEARS:.0f} years",
     "In seventy-three years, a typical life: five hundred and seventy-six million breaths.",
     ((f"{YEARS:.0f} yr", "a typical life"), (f"{BR / 1e6:.0f} M", "breaths")), f"counting 1 a second: {BR / YEAR_D / 86400:.0f} years", f"{BR / 1e6:.0f} M breaths"),
    ("pools", f"{M3 / 1000:.0f} million L", "of air, all kept",
     "All that air: two hundred and eighty-eight million litres. A hundred and fifteen Olympic pools.",
     (("2,500 m³", "one Olympic pool"), (f"{PO:.0f}", "pools")), f"≈ {round(M3, -3):,.0f} m³ of air", f"{PO:.0f} pools"),
    ("giant", f"{DIA:.0f} m", "wide, as one balloon",
     "As one balloon, it's eighty-two metres wide. Almost as tall as the Statue of Liberty. It would fill the Hindenburg almost one and a half times.",
     ((f"{LIBERTY_M:.0f} m", "Statue of Liberty"), (f"{HIND:.2f}×", "the Hindenburg")), "drawn to scale", f"{DIA:.0f} m balloon"),
    ("oxygen", "5%", "of it stays in you",
     "But you keep very little. Air goes in with twenty-one percent oxygen, and comes out with sixteen. That five percent is about six pools of pure oxygen.",
     (("21%", "oxygen in"), ("16%", "oxygen out")), f"≈ {round(O2, -3):,.0f} m³ of oxygen: {O2 / POOL_M3:.1f} pools", "5% oxygen kept"),
    ("weight", f"{OWD:.0f} days", "to breathe your own weight",
     "And air has weight. You breathe your own body weight in air every five days. In a lifetime: three hundred and fifty tonnes. Almost a fully loaded jumbo jet.",
     ((f"{AT:.0f} t", "of air in a life"), (f"{B747_KG / 1000:.0f} t", "a loaded 747")), f"≈ {round(AT * 1000 / BODY_KG, -3):,.0f}× your weight", None),
]
HOOK = "What if you kept every breath you take in a lifetime?"
OUTRO = "A resting adult, half a litre a breath, seventy-three years. Which what if next?"
ASSUME = "resting adult · 15 breaths/min · 0.5 L each · 73 years (WHO) · air at 20 °C"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)

def bg(d):
    for y in range(0, H, 4):
        a = y / H; d.rectangle([0, y, W, y + 4], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
    return INK

def person(d, x, yfeet, hp, col=INK, head=(255, 200, 160), arm_up=False):
    w = max(3, hp / 26); hr = hp * 0.1; neck = yfeet - hp + 2 * hr; hip = yfeet - hp * 0.47
    d.line([(x, neck), (x, hip)], fill=col, width=int(w * 1.3))
    d.line([(x, hip), (x - hp * 0.08, yfeet)], fill=col, width=int(w)); d.line([(x, hip), (x + hp * 0.08, yfeet)], fill=col, width=int(w))
    sh = neck + hp * 0.06
    d.line([(x, sh), (x - hp * 0.12, sh + hp * 0.26)], fill=col, width=int(w))
    if arm_up: d.line([(x, sh), (x + hp * 0.2, sh - hp * 0.02)], fill=col, width=int(w))
    else: d.line([(x, sh), (x + hp * 0.12, sh + hp * 0.26)], fill=col, width=int(w))
    d.ellipse([x - hr, neck - 2 * hr, x + hr, neck], fill=head, outline=col, width=max(1, int(w / 2)))
    return neck - hr                    # mouth height

def balloon(d, cx, cy, r, col=BALL, string=True, shine=True):
    """A red balloon centred at (cx, cy), radius r, slightly taller than wide, with a knot and a string."""
    d.ellipse([cx - r, cy - r * 1.1, cx + r, cy + r * 1.05], fill=col)
    if shine and r > 8: d.ellipse([cx - r * 0.55, cy - r * 0.75, cx - r * 0.2, cy - r * 0.3], fill=(255, 170, 150))
    k = max(2, r * 0.12)
    d.polygon([(cx, cy + r * 1.02), (cx - k, cy + r * 1.05 + k), (cx + k, cy + r * 1.05 + k)], fill=col)
    if string: d.line([(cx, cy + r * 1.05 + k), (cx + r * 0.1, cy + r * 1.05 + k + r * 1.2)], fill=GREY, width=max(1, int(r / 30)))

def pool(d, x, y, w, h):
    d.rectangle([x, y, x + w, y + h], fill=WATER, outline=(240, 245, 250), width=max(1, int(w / 40)))
    for j in range(1, 8): d.line([(x + 2, y + h * j / 8), (x + w - 2, y + h * j / 8)], fill=(150, 205, 245), width=1)

def liberty(d, x, yb, s):
    """Statue of Liberty, simplified, s = px per metre, base at yb (93 m to the torch)."""
    stone = (200, 190, 170)
    d.polygon([(x - 33 * s, yb), (x + 33 * s, yb), (x + 22 * s, yb - 20 * s), (x - 22 * s, yb - 20 * s)], fill=stone)  # star fort
    d.rectangle([x - 13 * s, yb - 47 * s, x + 13 * s, yb - 20 * s], fill=stone)                                    # pedestal
    d.polygon([(x - 9 * s, yb - 47 * s), (x + 9 * s, yb - 47 * s), (x + 4 * s, yb - 80 * s), (x - 5 * s, yb - 80 * s)], fill=COPPER)
    d.ellipse([x - 3.5 * s, yb - 86 * s, x + 3.5 * s, yb - 79 * s], fill=COPPER)
    d.line([(x + 3 * s, yb - 76 * s), (x + 6 * s, yb - 90 * s)], fill=COPPER, width=max(2, int(2.5 * s)))
    d.ellipse([x + 4.5 * s, yb - 93 * s, x + 7.5 * s, yb - 89 * s], fill=(255, 200, 60))

def zeppelin(d, x0, yc, s, frac, label):
    L, Dm = 245 * s, 41.2 * s
    d.ellipse([x0, yc - Dm / 2, x0 + L, yc + Dm / 2], fill=(235, 235, 240), outline=INK, width=3)
    if frac > 0:                          # fill it with red air from the nose
        m = Image.new("L", (int(L) + 2, int(Dm) + 2), 0); md = ImageDraw.Draw(m)
        md.ellipse([1, 1, L, Dm], fill=255); md.rectangle([L * frac, 0, L + 2, Dm + 2], fill=0)
        d._image.paste(Image.new("RGB", m.size, BALL), (int(x0), int(yc - Dm / 2)), m)
        d.ellipse([x0, yc - Dm / 2, x0 + L, yc + Dm / 2], outline=INK, width=3)
    d.polygon([(x0 + L * 0.02, yc), (x0 - 10 * s, yc - Dm * 0.6), (x0 + L * 0.1, yc)], fill=GREY)
    d.text((x0 + L / 2, yc), label, font=font("Bold", 34), fill=INK, anchor="mm")

def chips(d, k):
    items = [STAGES[j][6] for j in range(k) if STAGES[j][6]][-3:]
    if items: d.text((W / 2, 405), "  ·  ".join(items), font=fit(d, "  ·  ".join(items), "SemiBold", 30, W - 80), fill=GREY, anchor="mm")

def card(d, k):
    (a, la), (b, lb) = STAGES[k][4]
    d.rounded_rectangle([90, 1500, W - 90, 1745], radius=40, fill=(255, 255, 255))
    for x, val, lab, col in ((W / 2 - 215, a, la, INK), (W / 2 + 215, b, lb, BALL)):
        d.text((x, 1560), val, font=fit(d, val, "ExtraBold", 62, 400), fill=col, anchor="mm")
        d.text((x, 1616), lab, font=font("SemiBold", 30), fill=GREY, anchor="mm")
    d.text((W / 2, 1693), STAGES[k][5], font=fit(d, STAGES[k][5], "SemiBold", 42, W - 240), fill=INK, anchor="mm")

def ground(d): d.rectangle([0, GY, W, H], fill=GROUND)

def scene(d, k, el):
    key = STAGES[k][0]
    u = smooth((el - 0.5) / 2.5)
    if key == "breath":      # close-up, to scale: 30 px per cm
        ground(d); s = 30
        x0, y0 = 90, 1330
        d.rectangle([x0, y0, x0 + 30 * s, y0 + 50], fill=(250, 230, 150), outline=INK, width=2)
        for c in range(31):
            d.line([(x0 + c * s, y0), (x0 + c * s, y0 + (24 if c % 5 == 0 else 12))], fill=INK, width=2)
            if c % 10 == 0: d.text((x0 + c * s, y0 + 38), f"{c} cm", font=font("SemiBold", 22), fill=INK, anchor="mm")
        # breaths: the ball grows a little with every breath (every 4 s), full size after the first second or two
        g = smooth((el - 0.3) / 1.6); r = 9.8 / 2 * s * (0.25 + 0.75 * g) * (1 + 0.04 * math.sin(el * math.pi / 2))
        cx, cy = x0 + 15 * s, y0 - 30 - r * 1.05
        balloon(d, cx, cy, r, string=False)
        if g > 0.95:
            yy = cy + r * 1.35
            d.line([(cx - r, yy), (cx + r, yy)], fill=INK, width=4)
            for xx in (cx - r, cx + r): d.line([(xx, yy - 14), (xx, yy + 14)], fill=INK, width=4)
            d.text((cx + r + 30, cy), "10 cm", font=font("ExtraBold", 54), fill=INK, anchor="lm")
            d.text((cx - r - 30, cy), "0.5 L", font=font("ExtraBold", 54), fill=BALL, anchor="rm")
        d.text((W / 2, 700), "one breath every 4 seconds", font=font("SemiBold", 40), fill=INK, anchor="mm")
        return
    if key == "day":         # a field of party balloons filling up
        ground(d)
        cols, rows = 40, 20; n = int(BALLOONS_DAY * u)
        for j in range(n):
            r_, c_ = divmod(j, cols); x = 50 + c_ * 24.5; y = GY - 40 - r_ * 38
            balloon(d, x, y, 10, string=False, shine=False)
            d.line([(x, y + 12), (x, y + 30)], fill=GREY, width=1)
        d.text((W / 2, TOPY + 30), f"{n} balloons", font=font("ExtraBold", 56), fill=INK, anchor="mm")
        return
    if key == "life":        # a life line, a person growing, the counter running
        ground(d)
        x0, x1, y = 80, W - 80, 640; s = (x1 - x0) / YEARS
        d.rounded_rectangle([x0, y, x1, y + 50], radius=25, fill=(255, 255, 255), outline=INK, width=3)
        if u > 0: d.rounded_rectangle([x0, y, x0 + max(50, YEARS * u * s), y + 50], radius=25, fill=BALL)
        for a in (0, 20, 40, 60, 73):
            d.line([(x0 + a * s, y + 55), (x0 + a * s, y + 75)], fill=INK, width=3)
            d.text((x0 + a * s, y + 105), str(a), font=font("Bold", 34), fill=BALL if a == 73 else INK, anchor="mm")
        d.text((W / 2, y - 45), "your age", font=font("SemiBold", 36), fill=INK, anchor="mm")
        age = YEARS * u
        d.text((W / 2, 920), f"{BR * u / 1e6:,.0f} million", font=font("ExtraBold", 84), fill=INK, anchor="mm")
        d.text((W / 2, 1000), f"breaths by age {age:.0f}", font=font("SemiBold", 38), fill=GREY, anchor="mm")
        hp = 110 + 220 * min(1, age / 18); mouth = person(d, 380, GY, hp)
        pr = 14 + 10 * abs(math.sin(el * math.pi / 2)); balloon(d, 380 + hp * 0.25, mouth - pr * 1.6, pr, string=False)
        return
    if key == "pools":       # 115 Olympic pools seen from above
        ground(d)
        n = int(math.ceil(PO * u)); cols = 10; pw, ph = 88, 44
        for j in range(min(n, int(math.ceil(PO)))):
            r_, c_ = divmod(j, cols); x = 55 + c_ * 98; y = 540 + r_ * 62
            frac = min(1, PO - j)
            pool(d, x, y, pw * frac, ph)
        d.text((W / 2, 1365), f"{min(n, PO):.0f} pools of air" if n < PO else f"{PO:.0f} pools of air", font=font("ExtraBold", 50), fill=INK, anchor="mm")
        return
    if key == "giant":       # to scale: camera grows from a person to the Hindenburg
        zoom = 3.6 + (8 - 3.6) * (1 - smooth((el - 0.3) / 3.0)); s = zoom
        ground(d)
        xb = 700 + (1 - smooth((el - 0.3) / 3.0)) * 200; xl = 230
        g = smooth((el - 0.6) / 2.2); r = DIA / 2 * s * g
        if r > 1: balloon(d, xb, GY - r * 1.05 - 2, r, string=False)
        liberty(d, xl, GY, s)
        person(d, xl + 45 * s, GY, 1.75 * s)
        d.text((xl, GY - 96 * s - 10), "Statue of Liberty", font=font("Bold", 32), fill=INK, anchor="mb")
        if r > 40:
            d.text((xb, GY - 2 * r * 1.05 - 20), f"{DIA * g:.0f} m", font=font("ExtraBold", 50), fill=BALL, anchor="mb")
        hz = smooth((el - 3.6) / 1.2)
        if hz > 0:                        # two Hindenburgs: one full, the next 44% full
            ff = smooth((el - 4.6) / 2.4) * HIND
            zeppelin(d, (W - 245 * 3.6) / 2 + 20, 600, 3.6, min(1, ff), "Hindenburg")
            zeppelin(d, (W - 245 * 3.6) / 2 + 20, 770, 3.6, max(0, ff - 1), f"× {max(1.0, ff):.2f}")
        d.text((W / 2, 1450), f"to scale · person 1.75 m", font=font("SemiBold", 30), fill=INK, anchor="mm")
        return
    if key == "oxygen":      # air in and air out as bars, the difference in red; then the pools of oxygen
        ground(d)
        bh = 500; y1 = 560
        for j, (lab, o2, co2) in enumerate((("air in", O2_IN, 0.0004), ("air out", O2_OUT, 0.04))):
            x = 100 + j * 400; ww = 200
            d.rectangle([x, y1, x + ww, y1 + bh], fill=(225, 228, 235), outline=INK, width=3)
            yo = y1 + bh - o2 * bh
            d.rectangle([x + 3, yo, x + ww - 3, y1 + bh - 3], fill=O2C)
            if co2 > 0.01: d.rectangle([x + 3, yo - co2 * bh, x + ww - 3, yo], fill=(150, 150, 150))
            d.text((x + ww / 2, y1 + bh / 2 - 60), "nitrogen", font=font("SemiBold", 30), fill=GREY, anchor="mm")
            d.text((x + ww / 2, yo + o2 * bh / 2), f"O₂ {o2 * 100:.0f}%", font=font("ExtraBold", 38), fill=LIGHT, anchor="mm")
            d.text((x + ww / 2, y1 + bh + 40), lab, font=font("Bold", 38), fill=INK, anchor="mm")
        # the 5% kept: a red bracket at the right of the "in" bar
        if u > 0.3:
            ya, yb_ = y1 + bh - O2_IN * bh, y1 + bh - O2_OUT * bh
            d.rectangle([100 + 200 + 8, ya, 100 + 200 + 40, yb_], fill=BALL)
            d.text((355, (ya + yb_) / 2 - 40), "kept", font=font("ExtraBold", 40), fill=BALL, anchor="lm")
            d.text((355, (ya + yb_) / 2 + 10), "5%", font=font("ExtraBold", 40), fill=BALL, anchor="lm")
        # pools of pure oxygen on the right
        po = O2 / POOL_M3; n = smooth((el - 2.5) / 2.0) * po
        for j in range(int(math.ceil(n))):
            frac = min(1, n - j); x, y = 790, 560 + j * 80
            d.rectangle([x, y, x + 180 * frac, y + 60], fill=O2C, outline=(240, 245, 250), width=3)
        if n > 0: d.text((880, 560 + 6 * 80 + 10), f"{n:.1f} pools", font=font("ExtraBold", 40), fill=INK, anchor="mt")
        if n > 0: d.text((880, 530), "pure O₂", font=font("Bold", 34), fill=O2C, anchor="mb")
        return
    if key == "weight":      # a seesaw: you on one side, the air of each day stacking up on the other
        ground(d)
        days = min(OWD, 6 * smooth((el - 0.6) / 3.0)); kg = days * PD * TIDAL_L / 1000 * 1.204
        tilt = max(-1, min(1, (kg - BODY_KG) / BODY_KG * 3)) * 0.18
        cx, cy, L = W / 2, 1180, 420
        d.polygon([(cx, cy), (cx - 70, GY), (cx + 70, GY)], fill=GREY)
        ax, ay = cx - L * math.cos(tilt), cy + L * math.sin(tilt); bx, by = cx + L * math.cos(tilt), cy - L * math.sin(tilt)
        d.line([(ax, ay), (bx, by)], fill=INK, width=14)
        person(d, ax + 40, ay - 8, 260)
        d.text((ax + 40, ay - 300), f"you: {BODY_KG:.0f} kg", font=font("Bold", 38), fill=INK, anchor="mb")
        full = int(days); part = days - full
        for j in range(full + (1 if part > 0.05 else 0)):
            hgt = 46 * (1 if j < full else part)
            x0 = bx - 160; y0 = by - 8 - j * 50 - hgt
            d.rounded_rectangle([x0, y0, x0 + 160, y0 + hgt], radius=8, fill=(255, 255, 255), outline=BALL, width=4)
            if j < full: d.text((x0 + 80, y0 + 23), f"day {j + 1}", font=font("Bold", 28), fill=BALL, anchor="mm")
        d.text((bx - 80, by - 8 - 6 * 50 - 30), f"air: {kg:.0f} kg", font=font("Bold", 38), fill=BALL, anchor="mb")
        d.text((W / 2, 1460), f"{PD * TIDAL_L / 1000 * 1.204:.0f} kg of air every day", font=font("SemiBold", 34), fill=INK, anchor="mm")
        return

def hook_scene(d, el, big=False):
    ground(d)
    px = 230; mouth = person(d, px, GY, 420, arm_up=True)
    g = smooth(el / 2.0) if not big else 1
    r = 50 + (190 if not big else 160) * g + 5 * math.sin(el * 3)
    kx, ky = px + 60, mouth + 10                    # the knot at the lips; the balloon leans up and to the right
    cx, cy = kx + r * 0.75, ky - r * 1.0
    d.line([(px + 20, mouth + 10), (kx, ky)], fill=BALL, width=8)
    balloon(d, cx, cy, r, string=False)

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    txt = bg(d)
    if kind == "hook":
        hook_scene(d, el)
        for j, part in enumerate(["you kept every breath", "you take in a lifetime?"]):
            d.text((W / 2, 250 + j * 110), part, font=fit(d, part, "ExtraBold", 96, W - 60), fill=INK if j == 0 else BALL, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=txt, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=font("SemiBold", 46), fill=BALL, anchor="mm")
        chips(d, k)
        if el > 1.2: card(d, k)
    else:
        hook_scene(d, el + 5, big=True)
        for j, part in enumerate([f"{BR / 1e6:.0f} million breaths", f"{round(M3, -3):,.0f} m³ of air", "Which what if next?"]):
            d.text((W / 2, 235 + j * 115), part, font=font("ExtraBold", 76 if j != 1 else 92), fill=BALL if j == 1 else txt, anchor="mm")
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=txt, anchor="mm")
    d.text((W / 2, 1855), ASSUME, font=fit(d, ASSUME, "Medium", 28, W - 60), fill=(30, 40, 30), anchor="mm")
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
        parts = [x for x in re.split(r"(?<=[.?:])\s+", text) if x]
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        extra = 1.0 if key == "s4" else 0.35   # time to watch the Hindenburg fill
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
        fx = [("wind", s_ + 0.3, 0.3, 1.2), ("chime", s_ + 1.2, 0.35, 1.4)]  # a breath of wind as the scene changes, a chime for the numbers
        if STAGES[k][0] == "giant": fx.append(("chime", s_ + 4.6 + 2.4, 0.4, 1.6))   # the Hindenburg is full
        if STAGES[k][0] == "weight": fx.append(("hit", s_ + 0.6 + 3.0 * OWD / 6, 0.3, 1.5))  # the seesaw tips
        for name, at, vol, ln in fx:
            ins += ["-i", SFX.format(name)]
            flt.append(f"[{n + len(ws)}:a]atrim=0:{ln},afade=t=out:st={ln - 0.3}:d=0.3,volume={vol},adelay={int(at*1000)}|{int(at*1000)}[w{len(ws)}]"); ws.append(1)
    ins += ["-i", f"{D}/music.mp3"]; mi = n + len(ws)
    flt.append(f"[{mi}:a]aloop=loop=-1:size=2e9,atrim=0:{total:.2f},volume=0.12,afade=t=out:st={total-1.5:.2f}:d=1.5[m]")
    flt.append("".join(f"[v{j}]" for j in range(n)) + "".join(f"[w{j}]" for j in range(len(ws))) + f"[m]amix=inputs={n + len(ws) + 1}:normalize=0,atrim=0:{total:.2f},loudnorm=I=-14:TP=-1.5[a]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", ";".join(flt), "-map", "[a]", f"{D}/audio.wav"], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{D}/f/%05d.jpg", "-i", f"{D}/audio.wav", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-shortest", f"{D}/whatif_breath.mp4"], check=True)
    srt(subs, f"{D}/whatif_breath.srt")
    print("total", round(total, 1))
