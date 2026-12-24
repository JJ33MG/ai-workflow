"""What If 59 (24 Dec): "What if the Moon stopped moving and fell to Earth?" The Moon is 384,400 km away (NASA) and only
stays up because it races sideways. Stop it dead and Earth's pull takes it straight in. Day one: it falls only 10,284 km,
but is already doing 865 km/h, about a jet airliner's cruise. Halfway after 3.95 days, with the tidal pull 8 times
today's (1/d^3); the second half takes only 20.9 hours. At 18,364 km (the fluid Roche limit, 2.44 R_E (rho_E/rho_M)^(1/3))
Earth's tides start tearing the Moon apart, 22 minutes before impact. The surfaces touch 4.82 days (115.6 h) after it
stopped, at 9.87 km/s: London to Paris (344 km) in 35 s. Pieces falling all the way to the ground hit at 11.1 km/s,
almost Earth's escape speed (11.186 km/s, NASA). The twist: the crash releases 3.5 x 10^30 J, about 1,000 times the energy
needed to boil every ocean on Earth (3.5-3.6 x 10^27 J).
Not What If 3 (Moon twice as close, on circular orbits) or What If 10 (Moon gone): this time the Moon stops and falls.
Every number two ways in physics_moon_stops.py (Kepler's squashed-flat orbit in closed form | RK4 integration).
The camera grows: the Moon stops in the sky above you; then Earth and Moon with distances to scale (sizes x3) and a day
counter; then zoomed in on the Roche limit; then the Moon to scale over Earth's horizon for the impact; then 1,000 little
oceans. Earlier answers stay as small chips under the title; the red ring marks the Moon.
Test: hook=vraag; topic=verdwijnt; end=volgende; subscribe=zonder (no subscribe line or card: ends on "Which what if next?")
Hook (5 candidates, picked 1: the whole question in one breath, an everyday sight against the whole planet):
  1 "What if the Moon stopped moving and fell to Earth?"   <- picked (also the YouTube title)
  2 "Stop the Moon dead. How long until it hits us?"
  3 "What if the Moon fell out of the sky?"
  4 "Freeze the Moon in its orbit. What happens next?"
  5 "The Moon stops moving. How many days do we have?"
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep59_moon_stops.py"""
import json, math, os, random, re, subprocess, sys, urllib.request
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top); this test arm: no subscribe nudge
from physics_moon_stops import (R0, R_E, R_M, TOUCH, M1, T_TOTAL_D, T_HALF_D, ROCHE_KM, H_ROCHE_TO_TOUCH, H_HALF_TO_TOUCH,
                                DAY1_KM, V_DAY1_KMH, V_TOUCH, V_GROUND, LP_S, E_TOUCH, BOIL_X, TIDE_HALF, check)

D = "/tmp/claude-0/whatif59"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
SPACE1, SPACE2 = (4, 6, 16), (22, 26, 48)
GREY, LIGHT, MOONC, SEA = (90, 95, 110), (250, 250, 252), (205, 205, 200), (60, 120, 210)
HOT, HOT2 = (255, 150, 60), (255, 220, 120)
VOICE = ("am_michael", 1.15)
TOP = 480

check()
R0K, REK, RMK = R0 / 1e3, R_E / 1e3, R_M / 1e3
MIN_LEFT = H_ROCHE_TO_TOUCH * 60
E_EXP = int(math.floor(math.log10(E_TOUCH))); E_MANT = E_TOUCH / 10 ** E_EXP
SUP = str.maketrans("0123456789", "⁰¹²³⁴⁵⁶⁷⁸⁹")

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("day1", f"−{DAY1_KM:,.0f} km", "fallen on day one",
     "It's three hundred eighty-four thousand kilometres away. On day one, it falls only ten thousand. "
     "But it's already as fast as a jet airliner.",
     ((f"{R0K:,.0f} km", "start: Moon's distance"), (f"{V_DAY1_KMH:,.0f} km/h", "speed after 1 day")),
     "a jet airliner cruises at ≈ 830–900 km/h", f"day 1: −{round(DAY1_KM, -2):,.0f} km"),
    ("half", f"day {T_HALF_D:.1f}", "halfway down",
     "After almost four days, it's halfway. The tides pull eight times harder. And the second half takes just twenty-one hours.",
     ((f"{TIDE_HALF:.0f}×", "tidal pull"), (f"{H_HALF_TO_TOUCH:.0f} h", "for the 2nd half")),
     "half the way in 4 days, the rest in under 1", f"halfway: day {T_HALF_D:.1f}"),
    ("roche", f"{round(ROCHE_KM, -2):,.0f} km", "Earth's tides tear it apart",
     "Eighteen thousand kilometres out, Earth's tides start tearing the Moon apart. The Roche limit. Twenty-two minutes left.",
     ((f"{round(ROCHE_KM, -2):,.0f} km", "Roche limit"), (f"{MIN_LEFT:.0f} min", "until impact")),
     "near side pulled harder than far side", f"Roche: {round(ROCHE_KM, -2):,.0f} km"),
    ("hit", f"{V_TOUCH / 1000:.1f} km/s", f"impact, day {T_TOTAL_D:.1f}",
     "Four point eight days after it stopped, it hits. Almost ten kilometres per second. London to Paris in thirty-five seconds.",
     ((f"{T_TOTAL_D:.1f} days", "stop → impact"), (f"{LP_S:.0f} s", "London → Paris")),
     f"pieces reach the ground at {V_GROUND / 1000:.1f} km/s", f"hit: {V_TOUCH / 1000:.1f} km/s"),
    ("boil", f"×{round(BOIL_X, -2):,.0f}", "every ocean, boiled",
     "The twist: the crash releases about a thousand times the energy it takes to boil every ocean on Earth.",
     ((f"{E_MANT:.1f}×10{str(E_EXP).translate(SUP)} J", "impact energy"), (f"≈{round(BOIL_X, -2):,.0f}×", "boil all oceans")),
     "each drop: all of Earth's oceans", None),
]
HOOK = "What if the Moon stopped moving and fell to Earth?"
OUTRO = "Assumptions: the Moon stops dead and falls straight in, the Sun left out. Which what if next?"
ASSUME = "thought experiment · Moon stops dead at 384,400 km · straight fall · Sun left out · ≈ = rounded"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def mixc(c1, c2, u): return tuple(int(c1[i] * (1 - u) + c2[i] * u) for i in range(3))
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)

random.seed(59)
STARS = [(random.uniform(20, W - 20), random.uniform(20, H_PX - 40), random.choice((1.5, 2, 2.5, 3))) for _ in range(150)]
CRATERS = ((-0.35, -0.2, 0.2), (0.3, 0.25, 0.16), (0.1, -0.45, 0.1), (-0.15, 0.45, 0.12), (0.45, -0.15, 0.08))
SHARDS = [(random.uniform(0, 2 * math.pi), random.uniform(0.15, 1.0), random.uniform(0.12, 0.3)) for _ in range(30)]

def bg(d, dark):
    for y in range(0, H_PX, 4):
        a = y / H_PX
        d.rectangle([0, y, W, y + 4], fill=mixc(mixc(SKY1, SKY2, a), mixc(SPACE1, SPACE2, a), dark))
    if dark > 0.25:
        u = smooth((dark - 0.25) / 0.6)
        for x, y, r in STARS:
            dot(d, x, y, r, mixc(mixc(SKY1, SKY2, y / H_PX), (240, 242, 255), u))
def dot(d, x, y, r, col): d.ellipse([x - r, y - r, x + r, y + r], fill=col)
def label(d, x, y, txt, col, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)
def tag(d, x, y, txt, col=INK, size=30, anchor="mm", fill=(255, 255, 255)):
    tw = d.textlength(txt, font=font("Bold", size))
    ax = {"mm": x - tw / 2, "lm": x, "rm": x - tw}[anchor]
    d.rounded_rectangle([ax - 12, y - size * 0.75, ax + tw + 12, y + size * 0.75], radius=12, fill=fill)
    d.text((ax, y), txt, font=font("Bold", size), fill=col, anchor="lm")
def dashed(d, p0, p1, col, width=3, dash=16):
    (x0, y0), (x1, y1) = p0, p1
    L = math.hypot(x1 - x0, y1 - y0); n = max(1, int(L / dash))
    for i in range(0, n, 2):
        a, b = i / n, min(1, (i + 1) / n)
        d.line([(lerp(x0, x1, a), lerp(y0, y1, a)), (lerp(x0, x1, b), lerp(y0, y1, b))], fill=col, width=width)

def earth(d, cx, cy, r, hot=0.0):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=mixc(SEA, (190, 60, 40), hot), outline=mixc((150, 190, 255), HOT, hot), width=max(1, int(r / 40)))
    for (ox, oy, sr) in ((-0.3, -0.35, 0.28), (0.25, 0.1, 0.33), (-0.2, 0.45, 0.18)):
        d.ellipse([cx + ox * r - sr * r, cy + oy * r - sr * r * 0.7, cx + ox * r + sr * r, cy + oy * r + sr * r * 0.7], fill=mixc(GROUND, (255, 150, 50), hot))

def moon(d, cx, cy, r, stretch=1.0, crack=0.0, ring=True):
    rx, ry = r / math.sqrt(stretch), r * stretch
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=MOONC)
    for (ox, oy, sr) in CRATERS:
        d.ellipse([cx + ox * rx - sr * r, cy + oy * ry - sr * r, cx + ox * rx + sr * r, cy + oy * ry + sr * r], fill=(165, 165, 160))
    if crack > 0:
        rnd = random.Random(3)
        for j in range(int(3 + 7 * crack)):
            a = rnd.uniform(0, 2 * math.pi); x0, y0 = cx + 0.1 * rx * math.cos(a), cy + 0.1 * ry * math.sin(a)
            pts = [(x0, y0)]
            for s in range(4):
                a += rnd.uniform(-0.5, 0.5); L = (0.25 + 0.2 * s) * crack
                pts.append((cx + L * rx * math.cos(a) * 1.2, cy + L * ry * math.sin(a) * 1.2))
            d.line(pts, fill=(70, 70, 75), width=max(2, int(r / 30)))
    if ring:
        rr = max(rx, ry) + max(10, r * 0.25)
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=BALL, width=max(4, int(r / 25)))

def rubble(d, cx, cy, r, spread, stretch):
    """The Moon broken up: pieces spreading along the Earth-Moon line."""
    for (a, rr, s) in SHARDS:
        x = cx + math.cos(a) * rr * r * (1 + 0.3 * spread) / math.sqrt(stretch)
        y = cy + math.sin(a) * rr * r * stretch * (1 + spread)
        dot(d, x, y, s * r * 0.55, MOONC)
        dot(d, x - s * r * 0.12, y - s * r * 0.12, s * r * 0.2, (175, 175, 170))

def axis(d, x, ytop, ybot, kmmax, ticks, unit_div, unit="km"):
    d.line([(x, ybot), (x, ytop)], fill=(150, 156, 180), width=3)
    for km in ticks:
        y = ybot - (km / kmmax) * (ybot - ytop)
        d.line([(x - 12, y), (x, y)], fill=(150, 156, 180), width=3)
        label(d, x - 20, y, f"{km // unit_div:,}", (170, 178, 200), 26, "rm", "SemiBold")
    label(d, x, ytop - 26, unit, (170, 178, 200), 24, "mm", "SemiBold")

def scene(d, k, el, L):
    key = STAGES[k][0]
    if key in ("day1", "half"):
        # distances to scale (centre to centre), sizes x3
        ye, ytop = 1400, 560; ppk = (ye - ytop) / R0K
        def yk(km): return ye - km * ppk
        axis(d, 130, ytop, ye, R0K, (0, 100_000, 200_000, 300_000), 1000, "×1000 km")
        cx = 560
        d.line([(cx, ye), (cx, ytop)], fill=(70, 76, 100), width=2)
        earth(d, cx, ye, 3 * REK * ppk)
        if key == "day1":
            u = smooth((el - 1.0) / max(1, L - 2.0))
            dist = R0K - DAY1_KM * u; day = u
            if el < 1.2: tag(d, cx - 120, ytop - 10, "STOP", BALL, 34, "mm")
        else:
            u = smooth((el - 0.4) / max(1, L * 0.55))
            dist = lerp(R0K - DAY1_KM, R0K / 2, u); day = lerp(1.0, T_HALF_D, u)
            dashed(d, (cx - 220, yk(R0K / 2)), (cx + 260, yk(R0K / 2)), LIGHT, 3)
            if u > 0.98: tag(d, cx + 250, yk(R0K / 2) - 50, "halfway", INK, 30, "mm")
            if el > L * 0.6:
                tag(d, cx + 220, (yk(R0K / 2) + ye) / 2, f"{H_HALF_TO_TOUCH:.0f} h to go", BALL, 30, "mm")
        dashed(d, (cx - 40, ytop), (cx + 40, ytop), (130, 136, 160), 2, 8)
        moon(d, cx, yk(dist), 3 * RMK * ppk)
        tag(d, cx + 240, yk(dist), f"{dist:,.0f} km", INK, 30, "mm")
        tag(d, cx + 200, ye, "Earth", INK, 28, "mm")
        label(d, W - 60, ytop - 26, "sizes ×3", (170, 178, 200), 24, "rm", "SemiBold")
        # day counter
        d.rounded_rectangle([700, 1240, 1000, 1360], radius=24, fill=(255, 255, 255))
        label(d, 850, 1300, f"day {day:.1f}", INK, 54, "mm", "ExtraBold")
    elif key == "roche":
        ye, ytop, kmmax = 1460, 560, 45_000
        ppk = (ye - ytop) / kmmax
        def yk(km): return ye - km * ppk
        axis(d, 110, ytop, ye, kmmax, (10_000, 20_000, 30_000, 40_000), 1000, "×1000 km")
        cx = 560
        earth(d, cx, ye, REK * ppk)
        yr = yk(ROCHE_KM)
        dashed(d, (190, yr), (W - 40, yr), BALL, 5, 20)
        tag(d, 880, yr + 44, "Roche limit", BALL, 30, "mm")
        u = smooth((el - 0.3) / max(1, L * 0.6))
        dist = lerp(42_000, ROCHE_KM - 1500, u)
        inside = max(0.0, (ROCHE_KM - dist) / 1500)
        moon(d, cx, yk(dist), RMK * ppk, 1 + 0.18 * inside, inside)
        tag(d, cx - 230, yk(dist), f"{dist:,.0f} km", INK, 30, "mm")
        if el > L * 0.65:
            d.rounded_rectangle([700, 1180, 1000, 1300], radius=24, fill=(255, 255, 255))
            label(d, 850, 1240, f"{MIN_LEFT:.0f} min left", BALL, 46, "mm", "ExtraBold")
    elif key == "hit":
        yc, ppk = 1720, 0.0814
        re_ = REK * ppk; rm = RMK * ppk
        T_HIT = 2.2
        u = smooth(el / T_HIT)
        dist = lerp(14_200, TOUCH / 1e3, u)
        my = yc - dist * ppk
        flash = smooth((el - T_HIT) / 0.4) * (1 - smooth((el - T_HIT - 1.2) / 2.0)) if el > T_HIT else 0
        earth(d, W / 2, yc, re_, smooth((el - T_HIT - 0.2) / 1.2))
        if el < T_HIT + 0.3:
            rubble(d, W / 2, my, rm, 0.15 + 0.25 * u, 1.15 + 0.15 * u)
            d.ellipse([W / 2 - rm * 1.35, my - rm * 1.55, W / 2 + rm * 1.35, my + rm * 1.55], outline=BALL, width=6)
            tag(d, W / 2 + 300, my, f"{dist:,.0f} km", INK, 30, "mm")
        if flash > 0:
            fy = yc - re_
            for j, (rr, col) in enumerate(((210, HOT), (140, HOT2), (70, (255, 255, 235)))):
                rr *= 0.4 + 0.6 * flash
                d.ellipse([W / 2 - rr * 1.5, fy - rr, W / 2 + rr * 1.5, fy + rr * 0.5], fill=mixc(HOT, col, flash))
        if el > T_HIT + 0.6:
            tag(d, W / 2, 1000, f"{V_TOUCH / 1000:.1f} km/s", BALL, 40, "mm")
    elif key == "boil":
        earth(d, W / 2, 1720, 520, 1.0)
        n = int(round(BOIL_X, -2)); cols, rows = 40, 25
        shown = int(n * smooth((el - 0.3) / max(1, L * 0.6)))
        x0, y0, cw = 110, 640, 21.5
        for i in range(shown):
            c, r = i % cols, i // cols
            x, y = x0 + c * cw, y0 + r * cw
            d.polygon([(x, y - 9), (x - 7, y + 2), (x + 7, y + 2)], fill=(90, 160, 240))
            dot(d, x, y + 2, 7, (90, 160, 240))
        tag(d, W / 2, 600 - 10, f"{shown:,} × all Earth's oceans", INK, 30, "mm")

def hook_scene(d, el):
    d.rectangle([0, 1290, W, H_PX], fill=GROUND)
    # you, looking up at the Moon, which stops
    x, yb, h = 300, 1290, 220
    hr = h * 0.11; w = int(h * 0.07)
    dot(d, x, yb - h + hr, hr, INK)
    d.line([(x, yb - h + 2 * hr), (x, yb - h * 0.45)], fill=INK, width=w)
    d.line([(x, yb - h * 0.45), (x - h * 0.14, yb)], fill=INK, width=w); d.line([(x, yb - h * 0.45), (x + h * 0.14, yb)], fill=INK, width=w)
    d.line([(x, yb - h * 0.72), (x + h * 0.25, yb - h * 1.0)], fill=INK, width=w)
    d.line([(x, yb - h * 0.72), (x - h * 0.18, yb - h * 0.5)], fill=INK, width=w)
    u = smooth(el / 1.3)
    mx, my = lerp(980, 720, u), lerp(900, 800, u) + 60 * smooth((el - 2.0) / 1.5)
    moon(d, mx, my, 90)
    if el > 1.3: tag(d, mx, my - 160, "STOP", BALL, 40, "mm")
    if el > 2.0:
        for j in range(3):
            ay = my + 140 + j * 45
            d.polygon([(mx - 18, ay), (mx + 18, ay), (mx, ay + 22)], fill=BALL)

def outro_scene(d, el):
    earth(d, W / 2, 1720, 520, 1.0)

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
    kind, k = seg[2], seg[3]; el = t - seg[0]; L = seg[1] - seg[0]
    dark = 0.0 if kind == "hook" else smooth(el / 0.8) if (kind == "stage" and k == 0) else 1.0
    fg = INK if dark < 0.5 else LIGHT
    sub = (70, 80, 100) if dark < 0.5 else (170, 178, 200)
    im = Image.new("RGB", (W, H_PX)); d = ImageDraw.Draw(im)
    bg(d, dark)
    if kind == "hook":
        hook_scene(d, el)
        for j, part in enumerate(["the Moon stops", "and falls?"]):
            d.text((W / 2, 260 + j * 130), part, font=fit(d, part, "ExtraBold", 120, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, 520), "straight down, onto Earth", font=font("SemiBold", 46), fill=GREY, anchor="mm")
    elif kind == "stage":
        scene(d, k, el, L)
        sky = Image.new("RGB", (W, TOP - 8)); bg(ImageDraw.Draw(sky), dark); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=fg, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, sub)
        if el > 1.2: card(d, k)
    else:
        outro_scene(d, el)
        for j, part in enumerate([f"{T_TOTAL_D:.1f} days to fall", f"hits at {V_TOUCH / 1000:.1f} km/s", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 76, W - 80), fill=BALL if j == 1 else LIGHT, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 1000], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("Moon stops dead at 384,400 km (NASA), falls straight",
                               "Earth and Moon only: the Sun left out",
                               "GM, radii, densities: NASA fact sheets",
                               "Roche limit: Moon held only by its own gravity",
                               "oceans 1.33 billion km³ (NOAA, USGS), from 15 °C",
                               "every number two ways: Kepler + step by step")):
            d.text((140, 590 + j * 62), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=fg, anchor="mm")
    d.text((W / 2, 1855), ASSUME, font=fit(d, ASSUME, "Medium", 28, W - 60), fill=(30, 40, 30) if dark < 0.5 else (200, 205, 220), anchor="mm")
    im.save(f"{D}/f/{i:05d}.jpg", quality=90)

def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))

def srt(lines_at, path):
    def ts(x):
        ms = int(round(x * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    open(path, "w").write("\n".join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{txt}\n" for i, (a, b, txt) in enumerate(lines_at)))

def music(path):
    if os.path.exists(path): return
    req = urllib.request.Request("https://ai-workflow-production-4c95.up.railway.app/api/stock/music",
                                 data=json.dumps({"tag": "ambient", "count": 1}).encode(), headers={"Content-Type": "application/json"})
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
        extra = {"hook": 1.0, "s3": 0.8, "s4": 1.0}.get(key, 0.5)   # time to see the numbers land
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--plan" in sys.argv: print([(round(a, 2), round(b, 2), c, k) for a, b, c, k in plan], round(total, 1)); sys.exit()
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    # one sound effect per step: whooshes and thuds only (mix.py refuses anything tonal); the thud lands on the impact
    FX = {"day1": ("wind", 0.4), "half": ("wind", 0.4), "roche": ("wind", 0.4), "hit": ("hit", 2.2), "boil": ("wind", 0.4)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3 if name == "wind" else 0.5, 1.2))
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_moon_stops.mp4", FPS)
    srt(subs, f"{D}/whatif_moon_stops.srt")
    print("total", round(total, 1))
