"""What If 49 (22 Dec): "What if a single grain of sand hit Earth at 99% of the speed of light?" A quartz grain half a
millimetre across (Wentworth medium/coarse boundary, USGS; quartz 2.65 g/cm3) weighs 0.17 mg: 5,766 grains make a
gram. At 99% of c (NIST) it flies 296,795 km/s, 7.4 times around the Earth (NASA) each second. Einstein's (gamma-1)mc^2
with gamma 7.09 gives 94.9 GJ, 12.4 times Newton's 1/2 mv^2 (7.6 GJ). That is 22.7 t of TNT (NIST SP 811), 164,000
car crashes at 100 km/h, or 95 s of a 1,000 MW reactor (EIA). The twist: Hiroshima (15 kt, LA-8819) was 661 times more;
to match it the grain needs 99.999997% of c. And it never lands: the air in its path weighs 11,700 times the grain
(USSA 1976); like a cosmic ray (NASA APOD) it bursts into a shower of particles high in the sky. No crater.
Every number two ways in physics_sand.py (closed form | work integral, bisection, USSA layer integration).
The camera: the grain growing under a ruler, a lap around the Earth, Newton against Einstein, TNT crates and a reactor
clock, 661 Hiroshima squares against one grain, then the grain bursting in the air. Earlier answers stay as small chips
under the title; light sky and green; the red ball is the grain.
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep49_sand_light_speed.py"""
import json, math, os, re, subprocess, sys, urllib.request
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY, with_subscribe, draw_subscribe
from physics_sand import (method1, method2, D_MM, RHO_Q, BETA, C, CAR_KG, CAR_KMH, HIRO_KT, REACTOR_W, EARTH_CIRC_KM)

D = "/tmp/claude-0/whatif49"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
SEA, LAND, CRATE, CRATE_D, TOWER, PALE = (60, 120, 210), (90, 165, 90), (196, 60, 45), (140, 40, 30), (205, 208, 215), (215, 222, 235)
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area

M1, M2 = method1(), method2()
for _k in ("ke", "tnt_t", "reactor_s", "cars", "hiro_ratio", "one_minus_beta_hiro", "air_ratio"):
    assert abs(M2[_k] / M1[_k] - 1) < 1e-3, _k
KE_GJ, NEWTON_GJ, GAMMA = M1["ke"] / 1e9, M1["newton"] / 1e9, M1["gamma"]
TNT, CARS, REACT_S, HIRO_X = M1["tnt_t"], M1["cars"], M1["reactor_s"], M1["hiro_ratio"]
PCT_HIRO = f"{100 * (1 - M1['one_minus_beta_hiro']):.6f}%"          # 99.999997%
MG, PER_G, V_KMS, LAPS = M1["mass_mg"], M1["grains_per_g"], M1["v_kms"], M1["laps_per_s"]
COLUMN_T, AIR_X = M1["column"] / 1000, M1["air_ratio"]

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("grain", f"{MG:.2f} mg", "one grain of sand",
     "A quartz grain half a millimetre across weighs under a fifth of a milligram. Almost six thousand make one gram.",
     ((f"{D_MM} mm", "across (Wentworth, USGS)"), (f"{MG:.2f} mg", "quartz, 2.65 g/cm³")), f"{PER_G:,.0f} grains = 1 gram", f"{MG:.2f} mg"),
    ("speed", f"{V_KMS:,.0f} km/s", "99% of the speed of light",
     "At ninety-nine percent of light speed, it would circle the Earth seven times in one second.",
     ((f"{C / 1000:,.0f} km/s", "light"), (f"{V_KMS:,.0f} km/s", "the grain")), f"{LAPS:.1f} times around the Earth, every second", f"{LAPS:.1f} laps/s"),
    ("energy", f"{KE_GJ:.0f} GJ", "of energy: 95 billion joules",
     "Einstein's formula gives it ninety-five billion joules. Twelve times more than Newton's formula says.",
     ((f"{NEWTON_GJ:.1f} GJ", "Newton: ½mv²"), (f"{KE_GJ:.0f} GJ", "Einstein: (γ−1)mc²")), f"γ = {GAMMA:.2f}: relativity makes it {M1['ratio_newton']:.0f}× bigger", f"{KE_GJ:.0f} GJ"),
    ("tnt", f"{TNT:.0f} t of TNT", "in one grain of sand",
     "That's twenty-three tons of TNT. A big nuclear reactor needs a minute and a half to make that much.",
     ((f"{round(CARS, -3):,.0f}", f"car crashes at {CAR_KMH:.0f} km/h"), (f"{REACT_S:.0f} s", f"of a {REACTOR_W / 1e6:,.0f} MW reactor")),
     f"= {TNT:.1f} tons of TNT going off at once", f"{TNT:.0f} t TNT"),
    ("hiro", f"{HIRO_X:.0f}× more", "Hiroshima, 15 kilotons",
     "But Hiroshima was six hundred and sixty times bigger. To match it, the grain needs ninety-nine point nine nine nine nine nine seven percent of light speed.",
     ((f"{TNT:.0f} t", "the grain at 99%"), (f"{HIRO_KT:.0f},000 t", "Hiroshima (LA-8819)")), f"to match it: {PCT_HIRO} of light speed", "not a city"),
    ("air", "no crater", "it never reaches the ground",
     "And it never reaches the ground. The air in its path weighs ten thousand times more. Like a cosmic ray, it bursts high in the sky, into a shower of particles.",
     ((f"{COLUMN_T:.1f} t", "of air above every m²"), (f"{round(AIR_X, -2):,.0f}×", "the grain's mass, in its path")), "like a cosmic ray: a shower, not a crater", None),
]
HOOK = "One grain of sand, at ninety-nine percent of the speed of light. Could it wipe out a city?"
OUTRO = with_subscribe("Assumptions: a quartz sphere half a millimetre wide, coming straight down. Which what if next?")
ASSUME = f"thought experiment · a quartz sphere {D_MM} mm, {RHO_Q / 1000:.2f} g/cm³ · {BETA:.0%} of light speed · straight down"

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

def streak(d, x0, y0, x1, y1, r):
    """The grain with a fading trail from (x0, y0) to (x1, y1)."""
    n = 14
    for j in range(n):
        u = j / n
        dot(d, lerp(x0, x1, u), lerp(y0, y1, u), max(2, r * (0.25 + 0.6 * u)), tuple(int(lerp(c1, c2, u)) for c1, c2 in zip((235, 240, 250), (255, 150, 120))))
    ball(d, x1, y1, r)

def earth(d, cx, cy, r):
    dot(d, cx, cy, r, SEA)
    for (a, b, s) in ((0.6, -0.3, 0.42), (-0.35, 0.25, 0.35), (0.1, 0.55, 0.25), (-0.5, -0.45, 0.22)):
        d.ellipse([cx + a * r - s * r, cy + b * r - s * r * 0.7, cx + a * r + s * r, cy + b * r + s * r * 0.7], fill=LAND)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(30, 70, 150), width=4)

def city(d, x0, x1, y, s=1.0):
    hs = [60, 110, 80, 150, 70, 120, 95, 170, 65, 105, 85]
    x = x0; j = 0
    while x < x1:
        h = hs[j % len(hs)] * s; w = 46 * s
        d.rectangle([x, y - h, x + w, y], fill=(120, 130, 150))
        for wy in range(int(y - h + 10 * s), int(y - 12 * s), max(6, int(22 * s))):
            d.rectangle([x + 9 * s, wy, x + 17 * s, wy + 8 * s], fill=(235, 225, 160)); d.rectangle([x + 28 * s, wy, x + 36 * s, wy + 8 * s], fill=(235, 225, 160))
        x += w + 8 * s; j += 1

def crate(d, x, y, s):
    d.rectangle([x, y - s, x + s, y], fill=CRATE, outline=CRATE_D, width=3)
    d.line([(x + 4, y - s + 4), (x + s - 4, y - 4)], fill=CRATE_D, width=3); d.line([(x + s - 4, y - s + 4), (x + 4, y - 4)], fill=CRATE_D, width=3)
    tw = d.textlength("1 t TNT", font=font("ExtraBold", int(s * 0.2)))
    d.rectangle([x + s / 2 - tw / 2 - 4, y - s / 2 - s * 0.13, x + s / 2 + tw / 2 + 4, y - s / 2 + s * 0.13], fill=(250, 240, 220))
    label(d, x + s / 2, y - s / 2, "1 t TNT", CRATE_D, int(s * 0.2), "mm", "ExtraBold")

def reactor(d, x, yb, h):
    """A cooling tower: hyperbolic sides, a steam cloud."""
    l, r = [], []
    for j in range(21):
        f = j / 20; hw = h * (0.36 - 0.16 * math.sin(math.pi * f * 0.85))
        l.append((x - hw, yb - f * h)); r.append((x + hw, yb - f * h))
    d.polygon(l + list(reversed(r)), fill=TOWER, outline=(150, 155, 165))
    for (a, b, s) in ((-0.1, -1.12, 0.22), (0.12, -1.2, 0.26), (0.0, -1.32, 0.2)):
        dot(d, x + a * h, yb + b * h, s * h, (245, 246, 250))

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "grain":
        ground(d)
        ppmm = lerp(30, 600, smooth((el - 0.3) / 2.6))          # px per mm: the camera zooms in
        cx, cy = 540, 860
        # ruler
        x0 = cx - ppmm * D_MM / 2
        d.rounded_rectangle([60, 1010, 1020, 1120], radius=10, fill=(245, 225, 150), outline=(170, 140, 60), width=3)
        step = 0.1 if ppmm > 120 else 1.0
        mm = 0.0
        while x0 + mm * ppmm < 1010:
            xx = x0 + mm * ppmm
            if xx > 70:
                big = abs(mm - round(mm)) < 1e-6
                d.line([(xx, 1010), (xx, 1010 + (50 if big else 24))], fill=INK, width=3 if big else 2)
                if big and xx < 960: label(d, xx, 1085, f"{mm:.0f} mm", INK, 26, "mm", "SemiBold")
            mm += step
        r = ppmm * D_MM / 2
        ball(d, cx, cy, max(3, r))
        d.line([(cx - r, cy + r + 30), (cx + r, cy + r + 30)], fill=BALL, width=4)
        if r > 60: tag(d, cx, cy + r + 62, f"{D_MM} mm", BALL, 30, "mm")
        label(d, 540, 1200, "a quartz sphere: the red ball is the grain", GREY, 30, "mm", "SemiBold")
    elif key == "speed":
        ground(d)
        cx, cy, R = 540, 860, 300
        earth(d, cx, cy, R)
        ts = smooth((el - 0.3) / 4.2) * 1.0                      # simulated time: 0 -> 1 s
        ang = 2 * math.pi * LAPS * ts - math.pi / 2
        ro = R + 40
        d.ellipse([cx - ro, cy - ro, cx + ro, cy + ro], outline=(255, 200, 185), width=3)
        tr = [(cx + ro * math.cos(ang - j * 0.06), cy + ro * math.sin(ang - j * 0.06)) for j in range(30)]
        for j, p in enumerate(tr[1:]): dot(d, p[0], p[1], max(2, 9 - j * 0.3), (255, 160, 140))
        ball(d, cx + ro * math.cos(ang), cy + ro * math.sin(ang), 14)
        tag(d, cx, cy - 30, f"t = {ts:.2f} s", INK, 36, "mm")
        tag(d, cx, cy + 34, f"lap {LAPS * ts:.1f}", BALL, 36, "mm")
        label(d, cx, 1240, f"Earth: {EARTH_CIRC_KM:,.0f} km around (NASA)", INK, 30, "mm", "SemiBold")
    elif key == "energy":
        ground(d)
        hmax = 640
        u = smooth((el - 0.3) / 2.6)
        for x, val, nm, col in ((330, NEWTON_GJ, "Newton", GREY), (750, KE_GJ, "Einstein", BALL)):
            h = hmax * val / KE_GJ * u
            d.rounded_rectangle([x - 110, GY - max(h, 8), x + 110, GY], radius=14, fill=col)
            tag(d, x, GY + 50, nm, col, 36, "mm")
            tag(d, x, GY - max(h, 8) - 40, f"{val * u:.1f} GJ", col, 34, "mm")
        if u > 0.95:
            tag(d, 540, 640, f"× {M1['ratio_newton']:.1f}", INK, 44, "mm")
    elif key == "tnt":
        ground(d)
        s = 112; n = math.ceil(TNT)                               # 23 crates of 1 t
        shown = int(n * smooth((el - 0.2) / 2.8) + 0.999)
        for j in range(min(shown, n)):
            row, col = divmod(j, 5)
            crate(d, 70 + col * (s + 6), GY - row * (s + 6), s)
        # the reactor clock
        reactor(d, 880, GY, 330)
        u = smooth((el - 2.6) / 2.6)
        tag(d, 880, GY - 170, f"{REACT_S * u:.0f} s", INK, 40, "mm")
        label(d, 880, GY + 45, "1,000 MW reactor", INK, 28, "mm", "SemiBold")
        label(d, 360, GY + 45, f"{TNT:.1f} t of TNT", CRATE_D, 30, "mm", "ExtraBold")
    elif key == "hiro":
        ground(d)
        cols, sq, gap = 29, 28, 4
        x0, y0 = (W - cols * (sq + gap) + gap) / 2, 540
        total = int(round(HIRO_X))
        shown = int(total * smooth((el - 0.5) / 3.5))
        for j in range(total):
            r_, c_ = divmod(j, cols)
            x, y = x0 + c_ * (sq + gap), y0 + r_ * (sq + gap)
            if j == 0: d.rectangle([x, y, x + sq, y + sq], fill=BALL)
            elif j < shown: d.rectangle([x, y, x + sq, y + sq], fill=(70, 75, 90))
            else: d.rectangle([x, y, x + sq, y + sq], outline=(200, 206, 218), width=1)
        tag(d, x0 + sq / 2 + 160, y0 - 26, "← the grain", BALL, 28, "mm")
        if el > 4.2:
            d.rounded_rectangle([150, 975, 930, 1150], radius=30, fill=(255, 255, 255))
            label(d, 540, 1035, f"needs {PCT_HIRO}", BALL, 58, "mm", "ExtraBold")
            label(d, 540, 1105, "of light speed", INK, 36, "mm", "SemiBold")
    elif key == "air":
        ground(d)
        y_top, y_gnd = TOP + 20, GY
        for y in range(int(y_top), int(y_gnd), 4):                # thin air up high, dense near the ground
            a = (y - y_top) / (y_gnd - y_top)
            d.rectangle([0, y, W, y + 4], fill=tuple(int(lerp(c1, c2, a)) for c1, c2 in zip((40, 50, 100), SKY2)))
        ground(d)
        city(d, 40, 1040, GY, 0.9)
        label(d, 980, y_top + 30, "space", LIGHT, 28, "rm", "SemiBold")
        label(d, 980, GY - 190, "the ground", INK, 28, "rm", "SemiBold")
        yb = 700                                                  # the burst: high up
        u = smooth((el - 0.2) / 1.2)
        gx = 540
        if u < 1: streak(d, gx + 200 * (1 - u) + 60, y_top - 10, gx + 200 * (1 - u), lerp(y_top - 10, yb, u), 12)
        else:
            v = smooth((el - 1.4) / 2.5)
            for j in range(-9, 10):                                # the shower: lines fanning out downward
                ang = j * 0.075
                L = 520 * v * (1 - abs(j) * 0.03)
                x2, y2 = gx + math.sin(ang) * L, yb + math.cos(ang) * L
                d.line([(gx, yb), (x2, y2)], fill=(255, 220, 120) if j % 2 else (255, 160, 120), width=3)
            dot(d, gx, yb, 30 * (1 - 0.6 * v) + 8, (255, 240, 190)); dot(d, gx, yb, 14, (255, 255, 255))
            if el > 2.6: tag(d, gx + 60, yb - 70, "a shower of particles", BALL, 32, "lm")
        tag(d, 200, 1140, f"{COLUMN_T:.1f} t of air per m²", INK, 28, "mm")

def hook_scene(d, el):
    ground(d)
    earth(d, 540, GY + 900, 1000)                                  # the curve of the Earth
    ground(d, GY + 40)
    city(d, 120, 960, GY + 40, 1.0)
    u = min(1, el / 4.5)
    streak(d, 1000 - 500 * u + 120, 560 + 600 * u - 160, 1000 - 500 * u, 560 + 600 * u, 12)

def outro_scene(d, el):
    ground(d)
    city(d, 60, 1020, GY, 0.8)
    streak(d, 900, 1060, 780, 1180 - 8 * abs(math.sin(el * 3)), 10)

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
        for j, part in enumerate(["one grain of sand", "at 99% light speed"]):
            d.text((W / 2, 260 + j * 130), part, font=fit(d, part, "ExtraBold", 120, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, 520), "could it wipe out a city?", font=font("SemiBold", 46), fill=GREY, anchor="mm")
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
        for j, part in enumerate([f"{TNT:.0f} t of TNT:", "not a city-killer", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 76, W - 80), fill=BALL if j == 1 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 960], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate((f"a quartz sphere {D_MM} mm (Wentworth/USGS), {RHO_Q / 1000:.2f} g/cm³",
                               f"{BETA:.0%} of c = {C:,.0f} m/s (NIST), straight down",
                               "kinetic energy (γ−1)mc², worked out two ways",
                               f"1 t TNT = 4.184 GJ (NIST) · Hiroshima {HIRO_KT:.0f} kt (LANL)",
                               f"car {CAR_KG:,.0f} kg at {CAR_KMH:.0f} km/h · reactor 1,000 MW (EIA)",
                               "air: US Standard Atmosphere · showers: NASA")):
            d.text((140, 597 + j * 60), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
        draw_subscribe(d, W, 1040, font)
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
    with urllib.request.urlopen(req, timeout=300) as r: m = json.load(r)[0]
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
        extra = {"s1": 0.6, "s3": 0.6, "s4": 0.8, "s5": 0.8}.get(key, 0.4)   # time to see the numbers land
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
    FX = {"grain": ("wind", 0.4), "speed": ("wind", 0.4), "energy": ("wind", 0.4), "tnt": ("hit", 1.0),
          "hiro": ("hit", 4.2), "air": ("hit", 1.4)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_sand_light_speed.mp4", FPS)
    srt(subs, f"{D}/whatif_sand_light_speed.srt")
    print("total", round(total, 1))
