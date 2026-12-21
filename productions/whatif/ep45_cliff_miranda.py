"""What If 45 (21 Dec): "What if you jumped off the tallest cliff in the Solar System?" Verona Rupes on Uranus's moon
Miranda is estimated at 20 km deep (NASA APOD, 27 Nov 2016): 2.3 Mount Everests (8,848.86 m) stacked. Miranda is tiny
(0.66 x 10^20 kg, radius 235.7 km, NASA fact sheet): gravity 0.079 m/s2, 0.81% of Earth's; a 70 kg person weighs like
0.57 kg on Earth, a half-litre bottle of water. The fall takes 12.7 minutes (the same 20 km on Earth without air: 64 s)
and you hit at 54 m/s = 195 km/h, almost four times a car in town (50 km/h, WHO). The twist: that is a skydiver's
freefall speed on Earth (120 mph = 193 km/h, USPA), but Miranda has no air, so a parachute does nothing. NASA's tip:
airbags. Gravity is 15% weaker at the top of the cliff; the inverse-square law is used throughout.
Every number two ways in physics_cliff_miranda.py (closed-form radial fall | RK4 integration).
The camera: the cliff to scale beside stacked Everests, you on a scale on Earth and on Miranda, two cliffs racing a clock
(Earth without air against Miranda), the speed bars against a car in town, then the skydiver with a parachute against
you with a useless one. Earlier answers stay as small chips under the title; light sky and green; the red ball is you.
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep45_cliff_miranda.py"""
import math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_cliff_miranda import (H, H_LOW, R, M, G0, EVEREST, CAR_KMH, SKYDIVER_KMH, SKYDIVER_MPH, PERSON_KG, GM,
                                   method1, method2, earth, g_at)

D = "/tmp/claude-0/whatif45"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
ICE, ICE_L, ICE_D, ROCK, SNOW, WATER = (150, 158, 176), (196, 203, 218), (112, 118, 136), (128, 112, 100), (245, 247, 252), (90, 160, 235)
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area

M1, M2 = method1(), method2()
assert abs(M2["v"] / M1["v"] - 1) < 1e-3 and abs(M2["t"] / M1["t"] - 1) < 1e-3
G_MIR, V, T = M1["g"], M1["v"], M1["t"]
KMH, T_MIN = V * 3.6, T / 60
E = earth(); T_EARTH, KMH_EARTH = E["t"], E["v"] * 3.6
WEIGH = PERSON_KG * G_MIR / G0
LOW = method1(H_LOW)
G_TOP = M1["g_top"] / G_MIR

# trajectory on Miranda (inverse-square, RK4 in 0.5 s steps) for the drawings: height above the foot after t seconds
_TR = []
def _build():
    r, v, t, dt = R + H, 0.0, 0.0, 0.5
    f = lambda r_, v_: (-v_, GM / (r_ * r_))
    while r > R:
        _TR.append((t, r - R))
        k1 = f(r, v); k2 = f(r + dt / 2 * k1[0], v + dt / 2 * k1[1]); k3 = f(r + dt / 2 * k2[0], v + dt / 2 * k2[1]); k4 = f(r + dt * k3[0], v + dt * k3[1])
        r += dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); v += dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); t += dt
    _TR.append((T, 0.0))
_build()
def z_mir(t):
    if t >= T: return 0.0
    i = min(len(_TR) - 2, int(t / 0.5)); (t0, z0), (t1, z1) = _TR[i], _TR[i + 1]
    return z0 + (z1 - z0) * (t - t0) / max(1e-9, t1 - t0)
def z_earth(t): return max(0.0, H - 0.5 * G0 * t * t)

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("height", f"{H / 1000:.0f} km", "Verona Rupes, on Miranda",
     "It's Verona Rupes, on Uranus's moon Miranda. NASA puts it at twenty kilometres. More than two Mount Everests, stacked.",
     ((f"{H / 1000:.0f} km", "the cliff (NASA)"), (f"{EVEREST:,.0f} m", "Mount Everest")), f"{H / EVEREST:.1f} Mount Everests on top of each other", f"{H / 1000:.0f} km"),
    ("gravity", f"{G_MIR / G0:.1%}", "of Earth's gravity",
     "But Miranda is tiny. Its gravity is less than one percent of Earth's. You would weigh as much as a bottle of water.",
     ((f"{G_MIR:.3f} m/s²", "Miranda"), (f"{G0:.2f} m/s²", "Earth")), f"{PERSON_KG:.0f} kg of you weighs like {WEIGH:.2f} kg", f"gravity {G_MIR / G0:.1%}"),
    ("time", f"{T_MIN:.1f} min", "falling to the bottom",
     "So you fall slowly. Almost thirteen minutes to reach the bottom. The same drop on Earth, without air, takes about a minute.",
     ((f"{T_EARTH:.0f} s", "Earth, no air"), (f"{T_MIN:.1f} min", "Miranda")), f"{T / T_EARTH:.0f}× longer than on Earth", f"{T_MIN:.1f} min"),
    ("speed", f"{KMH:.0f} km/h", "when you hit the bottom",
     "But you speed up the whole way down. You hit the bottom at a hundred and ninety-five kilometres an hour. Nearly four times a car in town.",
     ((f"{V:.0f} m/s", "at the bottom"), (f"{KMH_EARTH:,.0f} km/h", "Earth, no air")), f"a car in town: {CAR_KMH:.0f} km/h ({KMH / CAR_KMH:.1f}×)", f"{KMH:.0f} km/h"),
    ("twist", "skydiver speed", "but no parachute can help",
     "That's exactly how fast a skydiver falls on Earth. But a skydiver opens a parachute. Miranda has no air, so a parachute does nothing. NASA's tip: airbags.",
     ((f"{KMH:.0f} km/h", "you, on Miranda"), (f"{SKYDIVER_KMH:.0f} km/h", "skydiver (USPA)")), "no air on Miranda: nothing to brake you", None),
]
HOOK = "What if you jumped off the tallest cliff in the Solar System?"
OUTRO = "Assumptions: a twenty kilometre cliff, a straight drop, and no air. Which what if next?"
ASSUME = f"thought experiment · cliff {H / 1000:.0f} km (NASA APOD) · a straight drop from rest · no air · foot at Miranda's mean radius"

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

def dashed(d, p0, p1, col, width=3, dash=16):
    (x0, y0), (x1, y1) = p0, p1
    L = math.hypot(x1 - x0, y1 - y0); n = max(1, int(L / dash))
    for i in range(0, n, 2):
        a, b = i / n, min(1, (i + 1) / n)
        d.line([(lerp(x0, x1, a), lerp(y0, y1, a)), (lerp(x0, x1, b), lerp(y0, y1, b))], fill=col, width=width)

def person(d, x, y, s=1.0, col=INK, head=BALL):
    """A stick figure standing on y, 176*s px tall; the red ball (you) is the head."""
    w = lambda k: max(1, int(k * s))
    if head: ball(d, x, y - 150 * s, 26 * s)
    else: dot(d, x, y - 150 * s, 26 * s, col)
    d.line([(x, y - 124 * s), (x, y - 50 * s)], fill=col, width=w(10))
    d.line([(x, y - 50 * s), (x - 26 * s, y)], fill=col, width=w(10)); d.line([(x, y - 50 * s), (x + 26 * s, y)], fill=col, width=w(10))
    d.line([(x, y - 110 * s), (x - 38 * s, y - 70 * s)], fill=col, width=w(9)); d.line([(x, y - 110 * s), (x + 38 * s, y - 70 * s)], fill=col, width=w(9))

def faller(d, x, y, s=1.0, col=INK, ang=0.0):
    """You in the air: spread-eagle, the red ball as the head, centre at (x, y)."""
    w = lambda k: max(1, int(k * s))
    ca, sa = math.cos(ang), math.sin(ang)
    P = lambda dx, dy: (x + (dx * ca - dy * sa) * s, y + (dx * sa + dy * ca) * s)
    d.line([P(0, -40), P(0, 30)], fill=col, width=w(10))
    for ax_, ay_ in ((-48, -62), (48, -62)): d.line([P(0, -28), P(ax_, ay_)], fill=col, width=w(9))
    for lx, ly in ((-34, 80), (34, 80)): d.line([P(0, 30), P(lx, ly)], fill=col, width=w(10))
    hx, hy = P(0, -66); ball(d, hx, hy, 24 * s)

def cliff(d, xe, yb, h, x_left=-20, col=ICE):
    """Verona Rupes in profile: a plateau on the left, the steep wall falling from the edge xe, the floor at yb."""
    top = yb - h; slope = 0.10 * h
    d.polygon([(x_left, yb + 2), (x_left, top), (xe, top), (xe + slope, yb + 2)], fill=col)
    for j in range(1, 6):                                   # grooves on the wall (Voyager's slickensides)
        f = j / 6
        d.line([(xe + slope * 0.08 + slope * f * 0.8, top + h * 0.05), (xe + slope * f * 0.8 + slope * 0.15, yb - h * 0.04)],
               fill=ICE_D, width=max(1, int(h / 260)))
    d.line([(x_left, top), (xe, top)], fill=ICE_L, width=max(2, int(h / 120)))

def everest(d, x, yb, h, cut=None):
    """Mount Everest as a peak h px tall, base at yb; snow on the top third."""
    hw = 0.95 * h
    d.polygon([(x - hw, yb), (x - 0.12 * hw, yb - h), (x + hw, yb)], fill=ROCK)
    d.polygon([(x - 0.12 * hw - 0.88 * hw * 0.33, yb - h * 0.67), (x - 0.12 * hw, yb - h), (x - 0.12 * hw + 1.12 * hw * 0.33, yb - h * 0.67),
               (x + 0.05 * hw, yb - h * 0.72), (x - 0.25 * hw, yb - h * 0.69)], fill=SNOW)

def skyc(y):
    a = min(1, max(0, y / H_PX)); return tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3))

def scale_box(d, x, y, txt, col):
    """A bathroom scale under the feet at (x, y) with a reading."""
    d.rounded_rectangle([x - 80, y, x + 80, y + 34], radius=10, fill=(235, 238, 245), outline=INK, width=3)
    tag(d, x, y + 80, txt, col, 36, "mm")

def bottle(d, x, yb, s=1.0):
    """A half-litre bottle of water, bottom centre (x, yb)."""
    w, h = 40 * s, 120 * s
    d.rounded_rectangle([x - w / 2, yb - h, x + w / 2, yb], radius=int(10 * s), fill=(225, 238, 252), outline=INK, width=3)
    d.rectangle([x - w / 2 + 4, yb - h * 0.75, x + w / 2 - 4, yb - 4], fill=WATER)
    d.rectangle([x - w * 0.22, yb - h - 18 * s, x + w * 0.22, yb - h], fill=BLUE)

def chute(d, x, y, s=1.0, col=BALL, lines_to=None):
    """A parachute canopy centred at (x, y), lines down to lines_to."""
    d.pieslice([x - 120 * s, y - 60 * s, x + 120 * s, y + 60 * s], 180, 360, fill=col)
    if lines_to:
        for dx in (-118, -60, 60, 118): d.line([(x + dx * s, y), lines_to], fill=INK, width=2)

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "height":
        ground(d)
        ppm = (GY - 560) / 21000.0
        u = smooth((el - 0.2) / 2.2)
        cliff(d, 360, GY + (1 - u) * H * ppm, H * ppm)
        ground(d)                                           # it rises out of the ground
        ue = smooth((el - 1.4) / 1.8)
        n_full = int(H // EVEREST); rest = H - n_full * EVEREST
        for j in range(n_full + 1):
            if ue <= j / (n_full + 1): break
            if j < n_full: everest(d, 810, GY - j * EVEREST * ppm, EVEREST * ppm)
            else:
                tag(d, 810, GY - n_full * EVEREST * ppm - 40, f"+ {rest / EVEREST:.2f} more", ROCK, 28, "mm")
        for j in range(n_full):
            if ue > (j + 1) / (n_full + 1): tag(d, 1000, GY - (j + 1) * EVEREST * ppm + 4, f"{(j + 1) * EVEREST / 1000:.1f} km", GREY, 26, "mm")
        if u > 0.95:
            yt = GY - H * ppm
            dashed(d, (360, yt), (1060, yt), BALL, 3)
            tag(d, 200, yt + 44, f"{H / 1000:.0f} km", BALL, 32, "mm")
            ball(d, 345, yt - 14, 12)
        tag(d, 830, GY + 50, "Mount Everest", ROCK, 28, "mm")
        tag(d, 200, GY + 50, "the cliff", GREY, 28, "mm")
    elif key == "gravity":
        ground(d)
        s = 1.25
        for x, txt, col, nm in ((290, f"{PERSON_KG:.0f} kg", INK, "on Earth"), (790, f"{WEIGH:.2f} kg", BALL, "on Miranda")):
            yy = GY - 120
            person(d, x, yy, s)
            scale_box(d, x, yy, txt if el > (0.8 if x < 500 else 2.0) else "…", col)
            tag(d, x, 560, nm, col, 34, "mm")
        if el > 3.0:
            bottle(d, 960, GY - 40, 1.0)
            label(d, 960, GY + 10, "0.5 L", INK, 26, "mm")
        # Miranda's surface pull as an arrow, long on Earth, tiny on Miranda
        for x, ln in ((290, 200), (790, max(4, 200 * G_MIR / G0))):
            d.line([(x - 120, 700), (x - 120, 700 + ln)], fill=BLUE, width=8)
            d.polygon([(x - 134, 700 + ln), (x - 106, 700 + ln), (x - 120, 718 + ln)], fill=BLUE)
        label(d, 170, 670, "pull", BLUE, 26, "mm")
    elif key == "time":
        ground(d)
        ppm = (GY - 640) / 21000.0
        ts = 800 * smooth((el - 0.3) / 4.6)
        for xe, zf, nm, col, tl in ((200, z_earth, "Earth, no air", GREY, T_EARTH), (690, z_mir, "Miranda", BALL, T)):
            cliff(d, xe, GY, H * ppm, x_left=xe - 190)
            z = zf(ts)
            dashed(d, (xe + 0.10 * H * ppm + 22, GY - H * ppm), (xe + 0.10 * H * ppm + 22, GY - z * ppm - 30), GREY, 2)
            ball(d, xe + 0.10 * H * ppm + 22, GY - z * ppm - 14, 13)
            tag(d, xe + 20, GY + 50, nm, col, 32, "mm")
            if ts >= tl: tag(d, xe + 60, GY - 110, f"landed: {tl:.0f} s" if tl < 100 else f"landed: {tl / 60:.1f} min", col, 30, "mm")
        mm, ss = divmod(int(ts), 60)
        tag(d, W / 2, 560, f"clock: {mm:2d}:{ss:02d}", INK, 40, "mm")
    elif key == "speed":
        ground(d)
        ppm = (GY - 640) / 21000.0
        cliff(d, 170, GY, H * ppm, x_left=-20)
        ts = T * smooth((el - 0.3) / 3.2)
        z = z_mir(ts); v = math.sqrt(max(0.0, 2 * GM * (1 / (R + z) - 1 / (R + H)))) * 3.6
        ball(d, 215, GY - z * ppm - 14, 12)
        x0, ppk = 380, 600 / 220.0
        for yy, val, nm, col in ((720, v, "you, falling", BALL), (900, CAR_KMH, "a car in town", INK)):
            label(d, x0, yy - 52, nm, col, 32, "lm", "SemiBold")
            d.rounded_rectangle([x0, yy - 24, x0 + 600, yy + 24], radius=10, fill=(215, 222, 235))
            d.rounded_rectangle([x0, yy - 24, x0 + max(24, val * ppk), yy + 24], radius=10, fill=col)
            tag(d, min(x0 + val * ppk + 10, 1060 - 160), yy + 62, f"{val:.0f} km/h", col, 32, "lm")
        if el > 3.4: tag(d, 700, 1100, f"Earth, no air: {KMH_EARTH:,.0f} km/h", GREY, 30, "mm")
    elif key == "twist":
        ground(d)
        # left: a skydiver on Earth under a parachute; right: you on Miranda, the chute hangs limp
        u = smooth((el - 0.3) / 1.2)
        faller(d, 270, 980, 1.2)
        tag(d, 270, 1140, f"{SKYDIVER_KMH:.0f} km/h", INK, 34, "mm")
        tag(d, 270, 620, "Earth", INK, 34, "mm")
        if el > 3.6:
            uc = smooth((el - 3.6) / 0.8)
            chute(d, 270, 880 - 150 * uc, 0.4 + 0.6 * uc, BLUE, lines_to=(270, 925))
        faller(d, 790, 980, 1.2, ang=0.15 * math.sin(el * 2))
        tag(d, 790, 1140, f"{KMH:.0f} km/h", BALL, 34, "mm")
        tag(d, 790, 620, "Miranda", BALL, 34, "mm")
        if el > 6.0:
            # the canopy on Miranda: no air to fill it, it trails as a limp strip
            d.line([(790, 925), (780, 800), (800, 750), (785, 700)], fill=BLUE, width=14)
            uc = smooth((el - 6.4) / 0.4)
            if uc > 0:
                d.line([(705, 690), (875, 860)], fill=BALL, width=int(14 * uc) + 1); d.line([(875, 690), (705, 860)], fill=BALL, width=int(14 * uc) + 1)
                tag(d, 790, 1210, "no air", BALL, 30, "mm")
        if el > 9.4:
            tag(d, W / 2, 1380, "NASA's tip: airbags", INK, 38, "mm")
        ground(d, 1440)

def hook_scene(d, el):
    ground(d)
    h = GY - 680
    cliff(d, 520, GY, h)
    yt = GY - h
    if el < 1.8: ball(d, 500 - 40 * smooth(1 - el / 1.8), yt - 18, 18)
    else:
        u = (el - 1.8) / 4.0
        ball(d, 500 + min(1, u) * 70, yt - 18 + min(1, u) ** 2 * 300, 18)
    tag(d, 820, GY - 160, "Verona Rupes", GREY, 30, "mm")
    tag(d, 820, GY - 105, "moon Miranda", GREY, 26, "mm")

def outro_scene(d, el):
    ground(d)
    cliff(d, 820, GY, 230, x_left=640)
    person(d, 420, GY, 1.2)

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
        for j, part in enumerate(["the tallest cliff", "in the Solar System?"]):
            d.text((W / 2, 260 + j * 130), part, font=fit(d, part, "ExtraBold", 120, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, 520), "what if you jumped off?", font=font("SemiBold", 46), fill=GREY, anchor="mm")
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
        for j, part in enumerate([f"{H / 1000:.0f} km down:", "skydiver speed", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 76, W - 80), fill=BALL if j == 1 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 1020], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate((f"cliff {H / 1000:.0f} km (NASA APOD); Voyager caption: maybe {H_LOW / 1000:.0f} km",
                               f"  → then {LOW['t'] / 60:.0f} min and {LOW['v'] * 3.6:.0f} km/h",
                               f"Miranda {M / 1e20:.2f}×10²⁰ kg, radius {R / 1000:.1f} km (NASA)",
                               f"gravity {1 - G_TOP:.0%} weaker at the top: included",
                               "a straight drop from rest, no air (Miranda has none)",
                               f"skydiver {SKYDIVER_MPH:.0f} mph (USPA) · town {CAR_KMH:.0f} km/h (WHO)",
                               f"G, g (NIST CODATA) · Everest {EVEREST:,.2f} m")):
            d.text((140, 597 + j * 60), "· " + a if not a.startswith("  ") else a, font=fit(d, a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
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
        extra = {"hook": 0.8, "s2": 0.8, "s3": 0.6, "s4": 1.0}.get(key, 0.4)   # time to see the numbers land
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
    FX = {"height": ("wind", 0.4), "gravity": ("hit", 2.0), "time": ("wind", 0.4), "speed": ("wind", 0.4), "twist": ("hit", 6.4)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_cliff_miranda.mp4", FPS)
    srt(subs, f"{D}/whatif_cliff_miranda.srt")
    print("total", round(total, 1))
