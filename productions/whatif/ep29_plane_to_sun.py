"""What If 29 (16 Dec): "What if you flew a passenger jet to the Sun?" The Sun is 1 au away, 149,597,870.7 km (IAU 2012),
3,733 times around the Earth. At a jet's cruise of 900 km/h, non-stop: 166,220 hours = 6,926 days = 19 years (18.96);
light does it in 8 min 19 s. A baby born at take-off lands at 19; there and back is 38 years, more than a generation.
Three meals a day: 20,777 in-flight meals ("chicken or pasta?"). A jumbo jet (747-400: 216,840 L for 13,450 km) burns
about 4 litres a second: 2.4 billion litres, about 960 Olympic pools, 11,000 full tanks. Twist: you would miss. The Earth
carries you sideways at 107,000 km/h, 119 times the jet, so you swing round the Sun; NASA: reaching the Sun takes 55 times
the energy of reaching Mars.
Every number computed two ways in physics_sun_flight.py. The camera grows (Earth, Moon, Sun to scale); earlier answers stay
as small chips under the title; light sky, green ground, the red jet is the ball."""
import math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_sun_flight import (AU, JET, C, EARTH_C, FUEL_L, RANGE_KM, R_SUN, hours, days, years, meals, fuel_l, tanks, pools,
                                v_earth_kmh)
D = "/tmp/claude-0/whatif29"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, SPACE, OCEAN, LAND = (90, 95, 110), (250, 250, 252), (22, 30, 72), (60, 130, 220), (96, 170, 90)
SUN, SUN2, MOON, PANEL, POOL = (255, 200, 60), (255, 236, 150), (200, 200, 210), (28, 34, 58), (80, 170, 235)
VOICE = ("am_michael", 1.15)
GY, TOP = 1400, 480                         # ground line and the top of the drawing area

YRS, DAYS, HRS, MEALS = years(), days(), hours(), meals()
LIGHT_S = AU / C                            # 499 s
FUEL = fuel_l(); POOLS = pools(); TANKS = tanks(); VE = v_earth_kmh()
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("far", "150 million km", "from the Earth to the Sun",
     "The Sun is a hundred and fifty million kilometres away: three thousand seven hundred times around the Earth.",
     (("149.6 million km", "Earth → Sun (1 au, IAU)"), (f"× {AU / EARTH_C:,.0f}", "around the Earth")), "Earth, Moon and Sun to scale", "150 million km"),
    ("time", "19 years", "non-stop at 900 km/h",
     "A jet cruises at nine hundred kilometres an hour. Non-stop, the flight takes nineteen years. "
     "Sunlight does it in eight minutes nineteen.",
     ((f"{HRS:,.0f} h", "non-stop flying"), ("19 years", "at 900 km/h")), "sunlight: 8 min 19 s", "19 years"),
    ("kid", "a whole childhood", "born at take-off, 19 at landing",
     "A baby born at take-off would land as a nineteen-year-old. There and back: thirty-eight years. More than a generation.",
     (("19 years", "one way"), ("38 years", "there and back")), "a generation: about 25–30 years", "a childhood"),
    ("meals", "21,000 meals", "three a day, for 6,926 days",
     "Three meals a day: about twenty-one thousand in-flight meals. That's twenty-one thousand times: chicken or pasta?",
     ((f"{DAYS:,.0f} days", "in the air"), (f"{MEALS:,.0f}", "in-flight meals")), "1 tray = 100 meals", "21,000 meals"),
    ("fuel", "2.4 billion litres", "of jet fuel, all the way",
     "A jumbo jet burns four litres of fuel every second. To the Sun: two point four billion litres. Nine hundred and sixty Olympic pools.",
     (("4 L every second", "a jumbo jet (747)"), (f"≈ {round(POOLS, -1):,.0f}", "Olympic pools")), f"{TANKS:,.0f} full tanks of 216,840 L", "2.4 billion L"),
    ("miss", "You'd miss.", "the Earth throws you sideways",
     "The twist: you'd miss. The Earth flings you sideways at a hundred and seven thousand kilometres an hour. "
     "Aim at the Sun, and you just swing round it. NASA: reaching the Sun takes fifty-five times the energy of reaching Mars.",
     (("107,000 km/h", "Earth round the Sun (NASA)"), (f"× {VE / JET:.0f}", "your jet at 900 km/h")), "NASA: 55× the energy of going to Mars", None),
]
HOOK = "What if you flew a passenger jet to the Sun? How long would it take?"
OUTRO = "Assumptions: a jet that flies in space, non-stop. Which what if next?"
ASSUME = "thought experiment · a jet that flies in space · steady 900 km/h · refuelled in the air"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)
def mix_col(a, b, u): u = min(1, max(0, u)); return tuple(int(a[c] * (1 - u) + b[c] * u) for c in range(3))

def bg(d):
    for y in range(0, H_PX, 4):
        d.rectangle([0, y, W, y + 4], fill=mix_col(SKY1, SKY2, y / H_PX))
def space_bg(d, y0=TOP - 30, y1=1480, dark=1.0):
    for y in range(y0, y1, 4):
        sky = mix_col(SKY1, SKY2, y / H_PX)
        d.rectangle([0, y, W, y + 4], fill=mix_col(sky, mix_col(SPACE, (50, 64, 120), (y - y0) / (y1 - y0)), dark))
    if dark > 0.5:
        for j in range(46): dot(d, (j * 397 + 31) % W, y0 + 20 + (j * 241) % (y1 - y0 - 40), 2, mix_col(SPACE, (230, 235, 255), dark))
def ground(d, y=GY): d.rectangle([0, y, W, H_PX], fill=GROUND)
def dot(d, x, y, r, col): d.ellipse([x - r, y - r, x + r, y + r], fill=col)
def label(d, x, y, txt, col, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)
def tag(d, x, y, txt, col=INK, size=30, anchor="mm"):
    tw = d.textlength(txt, font=font("Bold", size))
    ax = {"mm": x - tw / 2, "lm": x, "rm": x - tw}[anchor]
    d.rounded_rectangle([ax - 12, y - size * 0.75, ax + tw + 12, y + size * 0.75], radius=12, fill=(255, 255, 255))
    d.text((ax, y), txt, font=font("Bold", size), fill=col, anchor="lm")
def dashed(d, x0, y0, x1, y1, col, width=4, dash=18):
    L = math.hypot(x1 - x0, y1 - y0); n = max(1, int(L / (dash * 1.8)))
    for j in range(n):
        a, b = j / n, min(1, (j + 0.55) / n)
        d.line([(lerp(x0, x1, a), lerp(y0, y1, a)), (lerp(x0, x1, b), lerp(y0, y1, b))], fill=col, width=width)

# ---------- drawings ----------
def rot(pts, x, y, s, ang):
    c, sn = math.cos(ang), math.sin(ang)
    return [(x + (px * c - py * sn) * s, y + (px * sn + py * c) * s) for px, py in pts]
def jet(d, x, y, s=1.0, ang=0.0, col=BALL):
    """The red passenger jet (the What If ball), side view, nose to the right; ang in radians (negative = climbing)."""
    body = [(-118, -8), (-60, -16), (80, -16), (104, -12), (122, -2), (124, 6), (110, 14), (-70, 16), (-112, 6)]
    tail = [(-118, -8), (-96, -12), (-108, -58), (-124, -58)]
    wing = [(-14, 6), (22, 6), (-30, 46), (-48, 46)]
    stab = [(-108, 0), (-90, 0), (-112, 18), (-124, 18)]
    d.polygon(rot(wing, x, y, s, ang), fill=(200, 60, 45))
    d.polygon(rot(body, x, y, s, ang), fill=col)
    d.polygon(rot(tail, x, y, s, ang), fill=col)
    d.polygon(rot(stab, x, y, s, ang), fill=(200, 60, 45))
    eng = rot([(-8, 28), (26, 28), (26, 40), (-8, 40)], x, y, s, ang); d.polygon(eng, fill=(170, 45, 35))
    for wx in range(-80, 86, 16):
        (cx, cy), = rot([(wx, -4)], x, y, s, ang); dot(d, cx, cy, max(1.5, 3.2 * s), (255, 236, 228))
    d.polygon(rot([(98, -10), (112, -8), (118, -2), (100, -2)], x, y, s, ang), fill=(60, 70, 100))
def jet_top(d, x, y, s=1.0, ang=0.0, col=BALL):
    """Seen from above, nose along ang."""
    d.polygon(rot([(-40, -5), (36, -5), (46, 0), (36, 5), (-40, 5)], x, y, s, ang), fill=col)
    d.polygon(rot([(-4, 0), (10, 0), (-14, -34), (-22, -34)], x, y, s, ang), fill=col)
    d.polygon(rot([(-4, 0), (10, 0), (-14, 34), (-22, 34)], x, y, s, ang), fill=col)
    d.polygon(rot([(-40, 0), (-32, 0), (-42, -14), (-46, -14)], x, y, s, ang), fill=col)
    d.polygon(rot([(-40, 0), (-32, 0), (-42, 14), (-46, 14)], x, y, s, ang), fill=col)
def sun(d, x, y, r, rays=True, t=0.0):
    if rays and r > 20:
        for j in range(16):
            a = j * math.pi / 8 + t * 0.3
            d.line([(x + math.cos(a) * r * 1.15, y + math.sin(a) * r * 1.15), (x + math.cos(a) * r * 1.42, y + math.sin(a) * r * 1.42)], fill=SUN, width=max(3, int(r * 0.07)))
    dot(d, x, y, r * 1.06, SUN2); dot(d, x, y, r, SUN)
def earth(d, x, y, r):
    dot(d, x, y, r, OCEAN)
    if r > 12:
        for ex, ey, rx, ry in ((-0.42, -0.30, 0.34, 0.24), (-0.15, 0.18, 0.24, 0.38), (0.38, -0.18, 0.30, 0.20), (0.45, 0.38, 0.2, 0.16)):
            d.ellipse([x + (ex - rx) * r, y + (ey - ry) * r, x + (ex + rx) * r, y + (ey + ry) * r], fill=LAND)
def person(d, x, y, h, col=INK):
    """A figure standing on y, h pixels tall; the head is bigger for small children."""
    hr = h * (0.15 if h < 120 else 0.11); wd = max(4, int(h * 0.06))
    dot(d, x, y - h + hr, hr, col)
    neck, hip = y - h + 2 * hr, y - h * 0.42
    d.line([(x, neck), (x, hip)], fill=col, width=wd)
    d.line([(x, hip), (x - h * 0.13, y)], fill=col, width=wd); d.line([(x, hip), (x + h * 0.13, y)], fill=col, width=wd)
    d.line([(x, neck + h * 0.06), (x - h * 0.17, neck + h * 0.28)], fill=col, width=wd)
    d.line([(x, neck + h * 0.06), (x + h * 0.17, neck + h * 0.28)], fill=col, width=wd)
def baby(d, x, y, s=1.0):
    d.rounded_rectangle([x - 40 * s, y - 34 * s, x + 30 * s, y], radius=16 * s, fill=(255, 225, 200), outline=INK, width=3)
    dot(d, x + 34 * s, y - 24 * s, 20 * s, INK)
def tray(d, x, y, w, h):
    d.rounded_rectangle([x, y, x + w, y + h], radius=8, fill=(235, 238, 244), outline=(150, 156, 170), width=2)
    dot(d, x + w * 0.32, y + h * 0.5, h * 0.3, (255, 200, 120))     # the pasta
    dot(d, x + w * 0.70, y + h * 0.36, h * 0.18, BALL)              # a tomato
    d.rounded_rectangle([x + w * 0.56, y + h * 0.62, x + w * 0.88, y + h * 0.84], radius=3, fill=(120, 80, 60))   # the brownie
def pool(d, x, y, w, h):
    d.rectangle([x, y, x + w, y + h], fill=POOL, outline=LIGHT, width=2)
    for j in range(1, 4): d.line([(x + 3, y + h * j / 4), (x + w - 3, y + h * j / 4)], fill=(200, 235, 255), width=1)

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

def fmt_km(v):
    return f"{v:,.0f} km" if v < 1e6 else f"{v / 1e6:,.1f} million km"

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "far":         # the camera grows: the Earth fills the screen, then the Moon, then the Sun, all to scale
        span = math.exp(lerp(math.log(40_000), math.log(AU * 1.07), smooth((el - 0.4) / 6.0)))
        dark = smooth((math.log(span) - math.log(40_000)) / 2.5)
        space_bg(d, dark=0.25 + 0.75 * dark)
        x0, yc = 120, 980; s = 860 / span
        rs = max(6, 6371 * s)
        if 384_400 * s > 30:                                  # the Moon's orbit and the Moon
            mx = x0 + 384_400 * s
            if mx < W + 400: d.ellipse([x0 - 384_400 * s, yc - 384_400 * s, x0 + 384_400 * s, yc + 384_400 * s], outline=(150, 160, 200), width=2)
            if mx < W - 40: dot(d, mx, yc, max(4, 1737 * s), MOON); tag(d, mx, yc + 60, "Moon · 384,400 km", INK, 28)
        xs = x0 + AU * s
        if xs < W + 200:                                      # the Sun, to scale (with a glow so it shows)
            rr = R_SUN * s
            for g in range(5, 0, -1): dot(d, xs, yc, rr + g * 7, mix_col(SPACE, SUN, 0.18 * (6 - g)))
            dot(d, xs, yc, max(5, rr), SUN)
            dashed(d, x0 + rs + 10, yc, xs - 34, yc, BALL, 4)
            tag(d, min(xs, W - 150), yc - 90, "Sun (to scale)", INK, 30)
        earth(d, x0, yc, rs)
        tag(d, x0 + (rs + 150 if rs < 200 else 0), yc - (0 if rs < 200 else rs + 50), "Earth", INK, 30)
        jet(d, max(x0 + rs + 120, 330), yc - (rs + 70 if rs > 60 else 120), 0.75)
        label(d, max(x0 + rs + 120, 330), yc - (rs + 70 if rs > 60 else 120) - 62, "jet: not to scale", LIGHT, 24, wt="SemiBold")
        tag(d, W / 2, 1440, f"screen width: {fmt_km(span)}", INK, 32)
        return
    if key == "time":        # the seat-back flight map: 19 years to go
        ground(d)
        d.rounded_rectangle([70, 540, W - 70, 1250], radius=36, fill=(12, 14, 22))
        d.rounded_rectangle([90, 560, W - 90, 1230], radius=26, fill=PANEL)
        label(d, 130, 610, "FLIGHT INFO", (150, 170, 230), 30, "lm", "ExtraBold")
        label(d, W - 130, 610, "EARTH → SUN", (150, 170, 230), 30, "rm", "ExtraBold")
        p = smooth((el - 0.6) / 7.5)
        ex, sx, my = 190, 890, 790
        d.arc([ex, my - 170, sx, my + 170], 180, 360, fill=(120, 130, 170), width=4)
        ang = math.pi + math.pi * p
        px, py = (ex + sx) / 2 + (sx - ex) / 2 * math.cos(ang), my + 170 * math.sin(ang)
        d.arc([ex, my - 170, sx, my + 170], 180, max(180.01, math.degrees(ang)), fill=BALL, width=8)
        earth(d, ex, my, 34); sun(d, sx, my, 44, t=el)
        jet_top(d, px, py, 0.9, ang + math.pi / 2)
        yrs = YRS * p; dist = AU * (1 - p)
        rows = (("distance to go", f"{dist:,.0f} km"), ("ground speed", "900 km/h"),
                ("time flown", f"{int(yrs)} y {int((yrs % 1) * 12)} mo"), ("time to go", f"{int(YRS - yrs)} y {int(((YRS - yrs) % 1) * 12)} mo"))
        for j, (a, b) in enumerate(rows):
            label(d, 130, 900 + j * 78, a, (170, 180, 210), 34, "lm", "SemiBold")
            label(d, W - 130, 900 + j * 78, b, BALL if j == 3 else LIGHT, 40, "rm", "ExtraBold")
        u = smooth((el - 6.3) / 0.8)
        if u > 0:                                             # sunlight against the jet
            d.rounded_rectangle([90, 1290, 90 + 900 * u, 1330], radius=12, fill=SUN); label(d, 110, 1310, "sunlight: 8 min 19 s", INK, 28, "lm")
            d.rounded_rectangle([90, 1345, 90 + 900 * p, 1385], radius=12, fill=BALL); label(d, 110, 1365, "jet: 19 years", LIGHT, 28, "lm")
        return
    if key == "kid":         # a timeline of 38 years: the baby grows up on the way out, a generation passes on the way back
        ground(d)
        x0, x1, y = 110, 970, 1120; sc = (x1 - x0) / 38
        d.line([(x0, y), (x1, y)], fill=INK, width=6)
        for yr in (0, 10, 19, 30, 38):
            d.line([(x0 + yr * sc, y - 12), (x0 + yr * sc, y + 12)], fill=INK, width=4)
            label(d, x0 + yr * sc, y + 42, f"{yr} y", INK, 30)
        p = smooth((el - 0.5) / 4.0); q = smooth((el - 4.6) / 2.6)
        d.line([(x0, y), (x0 + 19 * sc * p, y)], fill=BALL, width=10)
        if q > 0: d.line([(x0 + 19 * sc, y), (x0 + (19 + 19 * q) * sc, y)], fill=(255, 150, 120), width=10)
        jx = x0 + 19 * sc * p if q <= 0 else x0 + (19 + 19 * q) * sc
        jet(d, jx, y - 80, 0.55)
        sun(d, x0 + 19 * sc, 640, 52, t=el)
        tag(d, x0 + 19 * sc, 730, "the Sun", INK, 28)
        ages = ((0, "baby"), (5, None), (10, None), (15, None), (19, "19!"))
        for yr, txt in ages:
            if 19 * p + 0.01 < yr: continue
            xx = x0 + yr * sc
            if yr == 0: baby(d, xx + 10, 1350, 0.9)
            else: person(d, xx, 1392, lerp(60, 145, yr / 19))
        if p > 0.98: tag(d, x0 + 19 * sc, 870, "lands aged 19", BALL, 34)
        if q > 0.98:
            d.line([(x0, 980), (x0 + 27.5 * sc, 980)], fill=INK, width=4)
            for xx in (x0, x0 + 27.5 * sc): d.line([(xx, 965), (xx, 995)], fill=INK, width=4)
            tag(d, x0 + 13.75 * sc, 980, "1 generation ≈ 25–30 y", INK, 28)
            tag(d, x0 + 38 * sc - 60, 870, "home: 38 y", INK, 34)
        return
    if key == "meals":       # the trays fill up, 1 tray = 100 meals
        ground(d)
        n_all = int(round(MEALS / 100)); cols = 13; tw, th, gx, gy = 66, 32, 12, 8
        rows_ = math.ceil(n_all / cols); x0 = (W - cols * (tw + gx) + gx) / 2; y0 = 540
        p = smooth((el - 0.4) / 4.5); n = int(n_all * p)
        for j in range(n):
            r, c = divmod(j, cols); tray(d, x0 + c * (tw + gx), y0 + r * (th + gy), tw, th)
        tag(d, W / 2, y0 + rows_ * (th + gy) + 30, f"{int(MEALS * p):,} meals", INK, 42)
        if el > 4.3:                                          # the question, 21,000 times
            bx, by = 620, 1328
            d.rounded_rectangle([bx - 330, by - 70, bx + 330, by + 70], radius=40, fill=(255, 255, 255), outline=INK, width=4)
            d.polygon([(bx - 330, by + 10), (bx - 330, by + 50), (bx - 400, by + 40)], fill=(255, 255, 255))
            d.line([(bx - 332, by + 10), (bx - 400, by + 40), (bx - 332, by + 50)], fill=INK, width=4)
            label(d, bx, by, "chicken or pasta?", INK, 54, wt="ExtraBold")
            tag(d, bx + 250, by - 95, "× 20,777", BALL, 40)
            person(d, 150, 1392, 150)
        return
    if key == "fuel":        # Olympic pools of jet fuel, 1 pool icon = 10 pools
        ground(d)
        n_all = int(round(POOLS / 10)); cols = 12; pw, ph, gx, gy = 62, 34, 10, 10
        x0 = (W - cols * (pw + gx) + gx) / 2; y0 = 560
        p = smooth((el - 3.0) / 4.5); n = int(n_all * p)
        for j in range(n):
            r, c = divmod(j, cols); pool(d, x0 + c * (pw + gx), y0 + r * (ph + gy), pw, ph)
        rows_ = math.ceil(n_all / cols)
        if p > 0: tag(d, W / 2, y0 + rows_ * (ph + gy) + 28, f"{int(POOLS * p):,} Olympic pools · 1 box = 10 pools", INK, 30)
        jet(d, 330, 1250, 1.4)
        # the fuel gauge: empties every 1.2 s and is filled again; the counter of full tanks runs
        ph_ = (el % 1.2) / 1.2; gx0 = 620
        d.rounded_rectangle([gx0, 1150, gx0 + 360, 1200], radius=14, fill=(255, 255, 255), outline=INK, width=3)
        d.rounded_rectangle([gx0 + 4, 1154, gx0 + 4 + 352 * (1 - ph_), 1196], radius=12, fill=(255, 190, 60))
        label(d, gx0 + 180, 1120, "FUEL", INK, 28, wt="ExtraBold")
        tf = smooth((el - 0.3) / 9.0)
        tag(d, gx0 + 180, 1260, f"full tanks: {int(TANKS * tf):,}", BALL, 34)
        tag(d, 330, 1340, "4 litres a second", INK, 30)
        return
    if key == "miss":        # top view: the Earth goes round the Sun at 107,000 km/h; the jet aims at the Sun and swings round
        space_bg(d)
        cx, cy, R = W / 2, 1000, 380
        d.ellipse([cx - R, cy - R, cx + R, cy + R], outline=(140, 150, 200), width=3)
        sun(d, cx, cy, 80, t=el)
        a0 = math.pi * 0.85; a = a0 + el * 0.16
        ex, ey = cx + R * math.cos(a), cy + R * math.sin(a)
        earth(d, ex, ey, 26)
        p = smooth((el - 2.0) / 9.0)                          # the jet: leaves the Earth aiming at the Sun, drifts round
        if p > 0:
            pts = []
            for j in range(41):
                u = p * j / 40; aa = a0 + 2.0 * u; rr = R - 70 * math.sin(math.pi * min(1, u * 1.2)) * 1.0
                pts.append((cx + rr * math.cos(aa), cy + rr * math.sin(aa)))
            for j in range(0, 40, 2): d.line([pts[j], pts[j + 1]], fill=BALL, width=5)
            (jx, jy), (kx, ky) = pts[-1], pts[-2]
            jet_top(d, jx, jy, 0.8, math.atan2(cy - jy, cx - jx))
            if p > 0.6: tag(d, jx + (90 if jx < cx else -90), jy + 60, "nose at the Sun…", INK, 28)
        tx, ty = -math.sin(a), math.cos(a)
        sx0, sy0 = ex, ey
        u = smooth((el - 0.6) / 1.2)                           # the arrows: sideways speed against the jet's
        if u > 0 and p < 0.3:
            ax, ay = sx0 + tx * 300 * u, sy0 + ty * 300 * u
            d.line([(sx0, sy0), (ax, ay)], fill=LIGHT, width=10)
            d.polygon([(ax + tx * 26, ay + ty * 26), (ax - ty * 18, ay + tx * 18), (ax + ty * 18, ay - tx * 18)], fill=LIGHT)
            tag(d, ax + 30, ay - 30, "107,000 km/h sideways", INK, 30, "lm")
            d.line([(sx0, sy0), (sx0 + (cx - sx0) * 0.08, sy0 + (cy - sy0) * 0.08)], fill=BALL, width=10)
            tag(d, sx0 + 40, sy0 + 70, "jet: 900 km/h", BALL, 30, "lm")
        if p > 0.95: tag(d, cx, cy + 150, "…and you swing round it", BALL, 34)
        tag(d, cx, 540, "seen from above · not to scale", GREY, 26)
        return

def hook_scene(d, el):
    ground(d)
    sun(d, 830, 690, 130, t=el)
    jx = 180 + el * 95; jy = 1180 - el * 80
    jet(d, jx, jy, 1.5, -0.28)
    for j in range(6): dot(d, jx - 200 - j * 34, jy + 60 + j * 10, 6 + j, (235, 240, 250))

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H_PX)); d = ImageDraw.Draw(im)
    bg(d)
    if kind == "hook":
        hook_scene(d, el)
        sky = Image.new("RGB", (W, TOP - 22)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))
        for j, part in enumerate(["a passenger jet,", "flown to the", "SUN?"]):
            d.text((W / 2, 230 + j * 105), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 120, W - 70), fill=BALL if j == 2 else INK, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        sky = Image.new("RGB", (W, TOP - 22)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))   # drawings never cover the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2: card(d, k)
    else:
        ground(d); sun(d, 860, 1220, 90, t=el); jet(d, 330, 1260, 1.2, -0.12)
        for j, part in enumerate(["19 years to the Sun", "21,000 meals", "Which what if next?"]):
            d.text((W / 2, 250 + j * 112), part, font=fit(d, part, "ExtraBold", 92 if j == 0 else 78, W - 80), fill=BALL if j == 0 else INK, anchor="mm")
        d.rounded_rectangle([90, 560, W - 90, 1075], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 615), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("a thought experiment: a jet that flies in space", "a steady 900 km/h, never stopping",
                               "refuelled in the air, 3 meals a day", "1 au: 149.6 million km (IAU)",
                               "the Earth's own speed ignored, until the twist")):
            d.text((140, 690 + j * 75), "· " + a, font=fit(d, "· " + a, "SemiBold", 38, W - 300), fill=GREY, anchor="lm")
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
        extra = {"s0": 0.45, "s1": 0.4, "s3": 0.4, "s4": 0.35}.get(key, 0.3)
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    # one sound effect per step: whooshes and thuds only (mix.py refuses anything tonal)
    FX = {"far": ("wind", 0.4), "time": ("wind", 0.5), "kid": ("hit", 0.6), "meals": ("hit", 4.3), "fuel": ("wind", 0.4), "miss": ("hit", 0.6)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_plane_to_sun.mp4", FPS)
    srt(subs, f"{D}/whatif_plane_to_sun.srt")
    print("total", round(total, 1))
