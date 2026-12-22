"""What If 48 (22 Dec): "What if you drove across the Milky Way at highway speed?" 120 km/h, non-stop, a straight road.
The Moon (384,400 km, NASA) is 133 days away: more than four months. The Sun (1 au, IAU) 142 years: two lifetimes (73.3
y, UN). Voyager 1, which reached one light-day from Earth on 18 Nov 2026 (NASA): 24,600 years, five times the age of the
Great Pyramid. Proxima Centauri (4.2465 ly, Gaia DR3): 38 million years, 127 times the age of humanity (300,000 y). The
centre of the Galaxy (8.178 kpc, GRAVITY 2019): 240 billion years, 17 times the age of the universe (13.787 billion y,
Planck 2018). Across the disk (100,000 ly, NASA): 900 billion years, 65 universes back to back. The twist: you are
already on a galactic road trip: the Sun carries you around the centre at 236 km/s (Reid et al. 2019) = 850,000 km/h,
7,080 times the car; even so, one lap takes 213 million years.
Every number two ways in physics_galaxy.py (kilometres | light travel time). Not ep18 (flying to the nearest star) and
not ep25 (driving straight up to space): this one is the whole galaxy by car.
Hook candidates (21 Dec rule: five, pick the strongest; it is the first spoken line and the title):
  1. "What if you drove across the Milky Way at highway speed?"            <- picked: everyday car against the galaxy
  2. "Driving across our galaxy takes longer than the universe has existed." (gives the ending away)
  3. "How long would it take to drive to the centre of the galaxy?"
  4. "Set the cruise control to 120 and aim at the stars."                  (vague)
  5. "Your car could reach the Moon in four months. The galaxy is another story."
The camera: a road with your car (the red ball drives), a distance ladder whose scale grows a thousandfold per stop, the
destination in the sky, the comparison as icons (days, lives, pyramids, human histories, universes), then the Sun's lap.
Earlier answers stay as small chips under the title; light sky and green; the red ball is you.
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep48_drive_milky_way.py"""
import math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY, with_subscribe, draw_subscribe
from physics_galaxy import (method1, method2, comparisons, STOPS, V_KMH, MOON_KM, AU_KM, LIGHT_DAY_KM, PROXIMA_MAS, R0_KPC,
                            DISK_LY, THETA0, LIFE, PYRAMID_BC, YEAR_NOW, SAPIENS, UNIVERSE, LY_KM)

D = "/tmp/claude-0/whatif48"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
ROAD, MOONC, MOOND, SUNC, SUND, STARC, SAND, CARC = (60, 64, 76), (214, 214, 220), (170, 170, 180), (255, 205, 60), (255, 160, 40), (255, 120, 90), (222, 190, 120), (40, 110, 230)
GAL1, GAL2 = (70, 60, 140), (245, 235, 200)
VOICE = ("am_michael", 1.15)
GY, TOP = 1250, 480                      # ground line and the top of the drawing area

M1, M2 = method1(), method2()
Y = M1["years"]
for k in STOPS: assert abs(M2["years"][k] / Y[k] - 1) < 1e-3
assert abs(M2["lap_years"] / M1["lap_years"] - 1) < 1e-3 and abs(M2["sun_x_car"] / M1["sun_x_car"] - 1) < 1e-3
CMP = comparisons(Y)
DAYS = M1["days_moon"]
KM = M1["km"]
PROX_LY = KM["proxima"] / LY_KM; CEN_LY = KM["centre"] / LY_KM
LAP = M1["lap_years"]; SUN_KMH = M1["sun_kmh"]; SUN_X = M1["sun_x_car"]
PYR_AGE = YEAR_NOW + PYRAMID_BC

def big(y):
    """Years as the video says them."""
    if y >= 1e9: return f"{y / 1e9:.0f} billion years"
    if y >= 1e6: return f"{y / 1e6:.0f} million years"
    return f"{y:,.0f} years"

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("moon", f"{DAYS:.0f} days", "to the Moon",
     "First stop, the Moon. A hundred and thirty-three days of driving. More than four months.",
     ((f"{MOON_KM:,.0f} km", "to the Moon (NASA)"), (f"{DAYS:.0f} days", "at 120 km/h")), "more than four months, non-stop", f"Moon: {DAYS:.0f} days"),
    ("sun", f"{Y['sun']:.0f} years", "to the Sun",
     "The Sun: a hundred and forty-two years. Two whole lifetimes behind the wheel.",
     ((f"{AU_KM / 1e6:.1f} million km", "to the Sun (IAU)"), (f"{Y['sun']:.0f} years", "at 120 km/h")), f"{CMP['lifetimes']:.1f} lifetimes of {LIFE} years", f"Sun: {Y['sun']:.0f} y"),
    ("voyager", f"{round(Y['voyager'], -2):,.0f} years", "to Voyager 1",
     "Voyager 1 just reached one light-day away. To drive there: almost twenty-five thousand years. Five times the age of the pyramids.",
     ((f"{LIGHT_DAY_KM / 1e9:.1f} billion km", "one light-day (NASA)"), (f"{round(Y['voyager'], -2):,.0f} y", "at 120 km/h")), f"{CMP['pyramids']:.1f}× the age of the Great Pyramid", f"Voyager: {Y['voyager'] / 1000:.1f}k y"),
    ("proxima", f"{Y['proxima'] / 1e6:.0f} million", "years to the nearest star",
     "The nearest star: thirty-eight million years. A hundred and twenty-seven times as long as humans have existed.",
     ((f"{PROX_LY:.2f} light-years", "Proxima (Gaia)"), (f"{Y['proxima'] / 1e6:.0f} million y", "at 120 km/h")), f"{CMP['humanity']:.0f}× all of human history", f"star: {Y['proxima'] / 1e6:.0f}M y"),
    ("centre", f"{Y['centre'] / 1e9:.0f} billion", "years to the centre of the galaxy",
     "The centre of the galaxy: two hundred and forty billion years. Seventeen times the age of the universe.",
     ((f"{CEN_LY:,.0f} ly", "to the centre (GRAVITY)"), (f"{Y['centre'] / 1e9:.0f} billion y", "at 120 km/h")), f"{CMP['universe_centre']:.0f}× the age of the universe", f"centre: {Y['centre'] / 1e9:.0f}B y"),
    ("disk", f"{round(Y['disk'] / 1e9, -1):.0f} billion", "years across the Milky Way",
     "And across the whole Milky Way: nine hundred billion years. Sixty-five universes, back to back.",
     ((f"{DISK_LY:,.0f} ly", "across the disk (NASA)"), (f"{CMP['universe_disk']:.0f}×", "the age of the universe")), f"{CMP['universe_disk']:.0f} universes back to back", None),
    ("twist", f"{SUN_KMH / 1000:.0f},000 km/h", "you are already on the road",
     "The twist: you're already on a galactic road trip. The Sun carries you around the galaxy at eight hundred and fifty thousand kilometres an hour. Even so, one lap takes two hundred and thirteen million years.",
     ((f"{THETA0:.0f} km/s", "the Sun's speed"), (f"{LAP / 1e6:.0f} million y", "one lap")), f"{SUN_X:,.0f}× faster than your car", None),
]
HOOK = "What if you drove across the Milky Way at highway speed? A hundred and twenty, non-stop."
OUTRO = with_subscribe("Assumptions: a straight road, no stops, and the stars standing still. Which what if next?")
ASSUME = f"thought experiment · {V_KMH:.0f} km/h non-stop · straight line · targets standing still · Julian years"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)

def bg(d):
    for y in range(0, H_PX, 4):
        a = y / H_PX; d.rectangle([0, y, W, y + 4], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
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

def ground_road(d, el, y=GY, speed=420):
    """Green ground with a road; the dashes scroll so the car drives."""
    d.rectangle([0, y, W, H_PX], fill=GROUND)
    d.rectangle([0, y + 30, W, y + 150], fill=ROAD)
    off = (el * speed) % 120
    for x in range(-120, W + 120, 120): d.rectangle([x - off, y + 86, x - off + 60, y + 94], fill=(240, 240, 240))

def car(d, x, y, s=1.0, el=0.0):
    """A small car on the road, its bottom at y; the red ball (you) drives."""
    w = lambda k: k * s
    d.rounded_rectangle([x - w(110), y - w(70), x + w(110), y - w(20)], radius=int(w(18)), fill=CARC)
    d.polygon([(x - w(60), y - w(70)), (x - w(35), y - w(112)), (x + w(45), y - w(112)), (x + w(75), y - w(70))], fill=CARC)
    d.polygon([(x - w(48), y - w(72)), (x - w(28), y - w(104)), (x + w(4), y - w(104)), (x + w(4), y - w(72))], fill=(205, 225, 250))
    d.polygon([(x + w(12), y - w(72)), (x + w(12), y - w(104)), (x + w(41), y - w(104)), (x + w(64), y - w(72))], fill=(205, 225, 250))
    ball(d, x - w(14), y - w(86), w(15))
    for wx in (x - w(62), x + w(62)):
        dot(d, wx, y - w(18), w(24), INK); dot(d, wx, y - w(18), w(10), (180, 180, 190))
    dot(d, x + w(104), y - w(50), w(7), (255, 240, 170))

def moon(d, x, y, r):
    dot(d, x, y, r, MOONC)
    for fx, fy, fr in ((-0.35, -0.2, 0.22), (0.3, 0.25, 0.16), (0.1, -0.45, 0.12), (-0.1, 0.45, 0.1)):
        dot(d, x + fx * r, y + fy * r, fr * r, MOOND)

def sun(d, x, y, r, el=0.0):
    for j in range(16):
        a = j / 16 * 2 * math.pi + el * 0.3
        d.line([(x + math.cos(a) * r * 1.12, y + math.sin(a) * r * 1.12), (x + math.cos(a) * r * 1.38, y + math.sin(a) * r * 1.38)], fill=SUND, width=max(3, int(r * 0.07)))
    dot(d, x, y, r, SUNC)

def voyager(d, x, y, s=1.0):
    """Voyager 1: the white dish, the bus and the long boom."""
    d.line([(x - 150 * s, y + 40 * s), (x + 170 * s, y - 30 * s)], fill=GREY, width=max(2, int(5 * s)))
    d.line([(x, y), (x - 40 * s, y + 140 * s)], fill=GREY, width=max(2, int(5 * s)))
    d.rectangle([x - 26 * s, y - 4 * s, x + 26 * s, y + 34 * s], fill=(200, 170, 90))
    d.chord([x - 90 * s, y - 70 * s, x + 90 * s, y + 20 * s], 180, 360, fill=LIGHT, outline=GREY, width=max(2, int(4 * s)))
    d.ellipse([x - 90 * s, y - 40 * s, x + 90 * s, y - 10 * s], fill=(235, 235, 240), outline=GREY, width=max(2, int(3 * s)))
    dot(d, x - 40 * s, y + 140 * s, 12 * s, GREY)

def star(d, x, y, r):
    for k in range(4):
        a = k * math.pi / 4
        d.polygon([(x + math.cos(a) * r * 2.2, y + math.sin(a) * r * 2.2), (x + math.cos(a + math.pi / 2) * r * 0.25, y + math.sin(a + math.pi / 2) * r * 0.25),
                   (x - math.cos(a) * r * 2.2, y - math.sin(a) * r * 2.2), (x - math.cos(a + math.pi / 2) * r * 0.25, y - math.sin(a + math.pi / 2) * r * 0.25)], fill=(255, 190, 170))
    dot(d, x, y, r, STARC)

_GAL = {}
def galaxy_img(R):
    """A face-on spiral (two arms, a bright bulge) drawn once per radius as an RGBA image."""
    if R in _GAL: return _GAL[R]
    S = 4; im = Image.new("RGBA", (2 * R * S, 2 * R * S), (0, 0, 0, 0)); g = ImageDraw.Draw(im)
    c = R * S
    g.ellipse([c - R * S, c - R * S, c + R * S, c + R * S], fill=GAL1 + (235,))
    for arm in range(2):
        for j in range(260):
            t = j / 260; a = arm * math.pi + t * 2.2 * math.pi
            rr = (0.12 + 0.86 * t) * R * S
            w = (0.075 - 0.045 * t) * R * S
            px, py = c + math.cos(a) * rr, c + math.sin(a) * rr
            g.ellipse([px - w, py - w, px + w, py + w], fill=(180, 170, 230, 255))
    for j in range(200):
        t = (j * 0.618) % 1; a = j * 2.39996
        rr = (0.15 + 0.8 * t) * R * S; px, py = c + math.cos(a) * rr, c + math.sin(a) * rr
        g.ellipse([px - 4 * S, py - 4 * S, px + 4 * S, py + 4 * S], fill=(255, 255, 255, 220))
    for k, a in ((0.30, 160), (0.20, 220), (0.12, 255)):
        g.ellipse([c - k * R * S, c - k * R * S, c + k * R * S, c + k * R * S], fill=GAL2 + (a,))
    im = im.resize((2 * R, 2 * R), Image.LANCZOS); _GAL[R] = im
    return im

def galaxy(d, x, y, R):
    im = galaxy_img(R); d._image.paste(im, (int(x - R), int(y - R)), im)

SUN_POS = 0.53                          # the Sun at 26,700 of 50,000 ly from the centre

def ladder(d, k, el):
    """The distance ladder: log10 of the distance in km from 10^5 to 10^18; each stop a dot, the car on the current one."""
    x0, x1, y = 110, 970, 560
    X = lambda km: x0 + (x1 - x0) * (math.log10(km) - 5) / 13
    d.rounded_rectangle([60, y - 52, W - 60, y + 66], radius=26, fill=(255, 255, 255))
    d.line([(x0, y), (x1, y)], fill=GREY, width=4)
    for e in range(5, 19):
        d.line([(X(10 ** e), y - 8), (X(10 ** e), y + 8)], fill=GREY, width=2)
    label(d, x0, y + 36, "100,000 km", GREY, 20, "lm", "SemiBold"); label(d, x1, y + 36, "10¹⁸ km", GREY, 20, "rm", "SemiBold")
    label(d, (x0 + x1) / 2, y + 36, "how far: each tick 10× farther", GREY, 20, "mm", "SemiBold")
    last = min(k, len(STOPS) - 1)
    for j in range(last + 1): dot(d, X(KM[STOPS[j]]), y, 9 if j < last else 13, BALL if j == last else INK)
    if k < len(STOPS):
        a = KM[STOPS[k - 1]] if k > 0 else 1e5; b = KM[STOPS[k]]
        u = smooth((el - 0.2) / 1.6)
        xc = X(10 ** lerp(math.log10(a), math.log10(b), u))
        car(d, xc, y - 14, 0.28)

def icons(d, n, draw_one, x0, y0, cols, dx, dy, el, t0=1.0, dur=2.2):
    """n icons (a fraction for the last one) in a grid, appearing one after the other."""
    shown = n * smooth((el - t0) / dur)
    for j in range(int(math.ceil(n))):
        if j >= shown: break
        frac = min(1.0, n - j)
        draw_one(d, x0 + (j % cols) * dx, y0 + (j // cols) * dy, frac)

def person_icon(d, x, y, frac, s=1.0):
    col = INK
    dot(d, x, y - 150 * s, 26 * s, BALL)
    d.line([(x, y - 124 * s), (x, y - 50 * s)], fill=col, width=int(10 * s))
    d.line([(x, y - 50 * s), (x - 26 * s, y)], fill=col, width=int(10 * s)); d.line([(x, y - 50 * s), (x + 26 * s, y)], fill=col, width=int(10 * s))
    d.line([(x, y - 110 * s), (x - 38 * s, y - 70 * s)], fill=col, width=int(9 * s)); d.line([(x, y - 110 * s), (x + 38 * s, y - 70 * s)], fill=col, width=int(9 * s))

def pyramid_icon(d, x, y, frac, s=1.0):
    """A pyramid; a fraction of one is filled from the left, the rest only outlined."""
    w, h = 70 * s, 60 * s
    tri = [(x - w, y), (x, y - h), (x + w, y)]
    if frac >= 0.999: d.polygon(tri, fill=SAND, outline=(170, 140, 80)); return
    m = Image.new("L", (int(2 * w) + 2, int(h) + 2), 0); md = ImageDraw.Draw(m)
    md.polygon([(px - (x - w), py - (y - h)) for px, py in tri], fill=255)
    md.rectangle([int(2 * w * frac), 0, m.width, m.height], fill=0)
    d._image.paste(Image.new("RGB", m.size, SAND), (int(x - w), int(y - h)), m)
    d.polygon(tri, outline=(170, 140, 80))

def scene(d, k, el):
    key = STAGES[k][0]
    ground_road(d, el)
    car(d, 230, GY + 118, 0.9, el)
    if key != "twist": ladder(d, k, el)
    if key == "moon":
        moon(d, 820, 760, 95)
        tag(d, 820, 890, f"{MOON_KM:,.0f} km", INK, 30)
        # a calendar: one square per day of driving
        x0, y0 = 90, 680
        label(d, x0, y0 - 40, "one square = one day", GREY, 26, "lm", "SemiBold")
        n = int(round(DAYS * smooth((el - 0.6) / 2.6)))
        cols = 14; sz = 24
        for j in range(int(round(DAYS))):
            xx, yy = x0 + (j % cols) * (sz + 5), y0 + (j // cols) * (sz + 5)
            d.rounded_rectangle([xx, yy, xx + sz, yy + sz], radius=5, fill=BALL if j < n else (225, 230, 240))
        if n >= int(round(DAYS)) - 1: tag(d, x0 + 7 * (sz + 5), y0 + 10 * (sz + 5) + 34, f"{DAYS:.0f} days", BALL, 32)
    elif key == "sun":
        sun(d, 820, 790, 110, el)
        tag(d, 820, 960, f"{AU_KM / 1e6:.1f} million km", INK, 28)
        label(d, 110, 700, f"one life: {LIFE} years", GREY, 28, "lm", "SemiBold")
        def one(d_, x, y, frac):
            person_icon(d_, x, y, frac, 0.95)
            if frac < 0.999:
                tag(d_, x, y + 30, f"{frac * 100:.0f}%", GREY, 24)
        icons(d, CMP["lifetimes"], one, 200, 1060, 2, 230, 0, el, 0.8, 1.6)
        if el > 2.6: tag(d, 315, 1150, f"{Y['sun']:.0f} years", BALL, 34)
    elif key == "voyager":
        voyager(d, 800, 760, 1.0)
        tag(d, 800, 960, "one light-day away", INK, 28)
        label(d, 90, 690, f"the Great Pyramid: ~{PYR_AGE:,} years", GREY, 26, "lm", "SemiBold")
        icons(d, CMP["pyramids"], lambda d_, x, y, f: pyramid_icon(d_, x, y, f, 0.95), 150, 830, 3, 155, 120, el, 0.8, 2.2)
        if el > 3.0: tag(d, 305, 1010, f"{CMP['pyramids']:.1f} pyramid ages", BALL, 32)
    elif key == "proxima":
        star(d, 850, 760, 45)
        tag(d, 850, 900, f"{PROX_LY:.2f} light-years", INK, 28)
        label(d, 80, 680, "one dot = all of human history", GREY, 26, "lm", "SemiBold")
        label(d, 80, 714, f"({SAPIENS:,} years)", GREY, 24, "lm", "SemiBold")
        icons(d, CMP["humanity"], lambda d_, x, y, f: dot(d_, x, y, 9 * max(f, 0.4), BALL), 100, 770, 16, 34, 34, el, 0.6, 2.6)
        if el > 3.3: tag(d, 360, 1100, f"{CMP['humanity']:.0f} dots", BALL, 32)
    elif key in ("centre", "disk"):
        R = 215; gx, gy = 770, 870
        galaxy(d, gx, gy, R)
        sx, sy = gx + R * SUN_POS * math.cos(2.3), gy + R * SUN_POS * math.sin(2.3)
        if key == "centre":
            u = smooth((el - 0.3) / 1.8)
            d.line([(sx, sy), (lerp(sx, gx, u), lerp(sy, gy, u))], fill=BALL, width=6)
            tag(d, gx, gy + R + 40, f"{CEN_LY:,.0f} light-years", INK, 28)
        else:
            u = smooth((el - 0.3) / 1.8)
            d.line([(gx - R, gy), (lerp(gx - R, gx + R, u), gy)], fill=BALL, width=6)
            tag(d, gx, gy + R + 40, f"{DISK_LY:,.0f} light-years", INK, 28)
        dot(d, sx, sy, 10, BALL); tag(d, sx - 60, sy - 40, "you", BALL, 26)
        n = CMP["universe_centre"] if key == "centre" else CMP["universe_disk"]
        label(d, 70, 690, "one circle =", GREY, 26, "lm", "SemiBold")
        label(d, 70, 724, "the age of the universe", GREY, 26, "lm", "SemiBold")
        cols, dx = (3, 62) if key == "centre" else (6, 34)
        rr = 24 if key == "centre" else 13
        icons(d, n, lambda d_, x, y, f: (d_.ellipse([x - rr, y - rr, x + rr, y + rr], outline=INK, width=3),
                                         d_.pieslice([x - rr, y - rr, x + rr, y + rr], -90, -90 + 360 * f, fill=BLUE)), 100, 790, cols, dx, dx, el, 1.0, 2.4)
        if el > 3.6: tag(d, 170 if key == "centre" else 185, 790 + math.ceil(n / cols) * dx + 10, f"{n:.0f}×", BALL, 36)
    elif key == "twist":
        R = 330; gx, gy = W / 2, 860
        galaxy(d, gx, gy, R)
        rs = R * SUN_POS
        d.ellipse([gx - rs, gy - rs, gx + rs, gy + rs], outline=BALL, width=4)
        a = 2.3 - el * 0.35
        sx, sy = gx + rs * math.cos(a), gy + rs * math.sin(a)
        for j in range(1, 9):                                           # an arrowhead trail along the orbit
            aa = a + j * 0.05; dot(d, gx + rs * math.cos(aa), gy + rs * math.sin(aa), 7 - j * 0.6, BALL)
        sun(d, sx, sy, 16, el)
        tag(d, sx - 120, sy + 60, "the Sun + you", BALL, 26)
        if el > 5.5: tag(d, gx, gy - R - 20, f"one lap: {LAP / 1e6:.0f} million years", INK, 32)

def hook_scene(d, el):
    ground_road(d, el)
    galaxy(d, W / 2, 900, 260)
    car(d, 230 + 40 * smooth(el / 3), GY + 118, 0.9, el)
    tag(d, W / 2, 1200, "120 km/h", BALL, 34)

def outro_scene(d, el):
    ground_road(d, el)
    car(d, 540, GY + 118, 0.9, el)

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
        for j, part in enumerate(["you drove across", "the Milky Way?"]):
            d.text((W / 2, 260 + j * 130), part, font=fit(d, part, "ExtraBold", 120, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, 520), "at highway speed, non-stop", font=font("SemiBold", 46), fill=GREY, anchor="mm")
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
        for j, part in enumerate(["across the galaxy:", f"{round(Y['disk'] / 1e9, -1):.0f} billion years", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 76, W - 80), fill=BALL if j == 1 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 960], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate((f"{V_KMH:.0f} km/h, non-stop, in a straight line",
                               "the targets stand still (they all move)",
                               f"Moon {MOON_KM:,.0f} km (NASA) · Sun 1 au (IAU)",
                               f"Voyager 1: one light-day, 18 Nov 2026 (NASA)",
                               f"Proxima {PROX_LY:.4f} ly (Gaia DR3) · centre {R0_KPC} kpc (GRAVITY)",
                               f"disk ~{DISK_LY:,.0f} ly (NASA) · universe {UNIVERSE / 1e9} bn y (Planck)")):
            d.text((140, 597 + j * 60), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
        draw_subscribe(d, W, 1060, font)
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
        lead = 0.15 if key == "hook" else 0.3
        voice.append((p, t + lead))
        parts = [x for x in re.split(r"(?<=[.?:!])\s+", text) if x]
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        extra = {"s0": 0.6, "s5": 0.6, "s6": 0.8}.get(key, 0.3)   # time to see the numbers land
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
    FX = {"moon": ("wind", 0.3), "sun": ("wind", 0.3), "voyager": ("wind", 0.3), "proxima": ("wind", 0.3),
          "centre": ("wind", 0.3), "disk": ("hit", 3.6), "twist": ("wind", 0.3)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_drive_milky_way.mp4", FPS)
    srt(subs, f"{D}/whatif_drive_milky_way.srt")
    print("total", round(total, 1))
