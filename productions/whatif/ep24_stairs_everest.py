"""What If 24 (14 Dec): "What if you climbed stairs from sea level to the top of Mount Everest?" 8,849 m (the China-Nepal
survey of 2020: 8,848.86 m) in 17.5 cm steps: 50,565 steps, 2,950 floors of 3 m, 10.7 Burj Khalifas; at one step a second
14 hours non-stop (Naismith's 600 m an hour: 14.7 h); the air thins to half at base camp height and a third at the top
(U.S. Standard Atmosphere 1976 barometric formula: 31.4 kPa; measured on the summit: 253 Torr = 33.7 kPa); and the surprise:
lifting 75 kg that high is only 1,556 kcal (15 bananas), but muscles are ~25% efficient, so the body burns ~6,200 kcal
(59 bananas, 3 days of food). Every number computed two ways in physics_stairs.py.
Values: Xinhua / Nepal Survey Department (8 Dec 2020), US IBC 2021 and UK Approved Document K (risers), CTBUH (floor
heights, Burj Khalifa 828 m), Naismith's rule, Boning et al. 2017 Dtsch Z Sportmed (net efficiency ~25% for stair
climbing), ACSM stepping equation (1.8 mL O2 per kg per m), U.S. Standard Atmosphere 1976 (NOAA/NASA/USAF), West et al.
1983 and 1999 J Appl Physiol (summit pressure), USDA FoodData Central (banana 105 kcal), FDA 2,000 kcal Daily Value.
The camera grows (a person, a house, the Burj Khalifa, Everest; one step to 50,565); earlier answers stay as small chips
under the title; light sky and green, the red ball is the climber."""
import math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_stairs import (H, RISER, FLOOR, BURJ, MASS, EFF, BANANA, DAY, P0, NAISMITH, MEASURED_TORR, TORR, steps, floors,
                            burjs, hours, hours_naismith, work_kcal, burn_kcal, burn_acsm_kcal, pressure, share)
D = "/tmp/claude-0/whatif24"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, ROCK, ROCK2, SNOW, SEA = (90, 95, 110), (250, 250, 252), (120, 112, 120), (95, 88, 98), (244, 247, 252), (40, 110, 200)
GLASS, BANANAC, HEATC, WALL, ROOF = (150, 175, 205), (255, 214, 60), (255, 150, 70), (236, 226, 205), (190, 80, 60)
VOICE = ("am_michael", 1.15)
GY, TOP = 1400, 480                         # ground line and the top of the drawing area

N_STEPS, N_FLOORS, N_BURJ, T_H = steps(), floors(), burjs(), hours()
WORK, BURN = work_kcal(), burn_kcal()
BAN_LIFT, BAN_BURN = round(WORK / BANANA), round(BURN / BANANA)
P_TOP, SHARE_TOP, P_MEAS = pressure() / 1000, share(), MEASURED_TORR * TORR / 1000
BASECAMP = 5364                              # Everest South Base Camp, m
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("height", "8,849 metres", "Mount Everest, sea level to the top",
     "Everest is eight thousand, eight hundred and forty-nine metres high. Measured in 2020.",
     (("8,848.86 m", "China–Nepal survey 2020"), ("828 m", "Burj Khalifa")), "the highest point on Earth", "8,849 m"),
    ("steps", f"{N_STEPS:,.0f} steps", "of 17.5 cm each",
     "One stair step is about seventeen and a half centimetres. So you need fifty thousand, five hundred and sixty-five steps.",
     (("17.5 cm", "one step"), ("8,849 m ÷ 0.175 m", "= steps")), "with 17–18 cm steps: 49,160–52,052", f"{N_STEPS:,.0f} steps"),
    ("floors", f"{N_FLOORS:,.0f} floors", f"almost {round(N_BURJ)} Burj Khalifas",
     "That's two thousand, nine hundred and fifty floors. Almost eleven Burj Khalifas, stacked.",
     (("3 m", "one floor = 17 steps"), (f"{N_BURJ:.1f} ×", "Burj Khalifa, 828 m")), "the tallest building on Earth, again and again", f"{N_FLOORS:,.0f} floors"),
    ("time", f"{int(T_H)} hours", "non-stop, one step every second",
     "At one step every second, without a single break, the climb takes fourteen hours.",
     (("1 step / s", "630 m an hour"), (f"{hours_naismith():.1f} h", "mountain rule: 600 m/h")), "no rest, no sleep, no lift", f"{int(T_H)} hours"),
    ("air", "⅓ of the air", "is left at the top",
     "And the air thins out. At base camp height, half of it is gone. At the top, only a third is left. Every breath: a third of the oxygen.",
     (("101 kPa", "at the sea"), (f"{P_TOP:.0f} kPa", f"at the top (measured {P_MEAS:.0f})")), "every breath: a third of the oxygen", "⅓ of the air"),
    ("energy", f"{round(BURN, -2):,.0f} kcal", "burned by your body on the way up",
     "The surprise: lifting seventy-five kilos that high takes just over fifteen hundred calories. Fifteen bananas. "
     "But your muscles turn three quarters of it into heat. You burn about sixty bananas: three days of food.",
     ((f"{WORK:,.0f} kcal", "m·g·h, 75 kg"), ("× 4", "muscles ~25% efficient")), f"{BAN_BURN} bananas · {BURN / DAY:.0f} days of food", None),
]
HOOK = "What if you took the stairs from the sea, all the way to the top of Mount Everest?"
OUTRO = "Assumptions: seventy-five kilos, no breaks, and muscles twenty-five percent efficient. Which what if next?"
ASSUME = "thought experiment · 75 kg · 17.5 cm steps · 1 step a second · muscles 25% efficient"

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

# ---------- landmarks, heights always to scale ----------
PROFILE = [(-1.25, 0), (-0.95, 0.28), (-0.78, 0.24), (-0.55, 0.55), (-0.40, 0.50), (-0.18, 0.80), (0, 1.0), (0.12, 0.86),
           (0.28, 0.84), (0.45, 0.62), (0.62, 0.66), (0.95, 0.30), (1.25, 0)]
def clip_above(pts, ylim):
    """Keeps the part of a polygon above screen height ylim (y < ylim): the snow cap."""
    out = []
    for (x1, y1), (x2, y2) in zip(pts, pts[1:] + pts[:1]):
        in1, in2 = y1 <= ylim, y2 <= ylim
        if in1: out.append((x1, y1))
        if in1 != in2: u = (ylim - y1) / (y2 - y1); out.append((x1 + (x2 - x1) * u, ylim))
    return out
def mountain(d, cx, base, hpx, half=None):
    """Everest, its height hpx to scale; half = its half-width (default half its height)."""
    half = hpx * 0.5 if half is None else half
    pts = [(cx + x * half, base - y * hpx) for x, y in PROFILE]
    d.polygon(pts, fill=ROCK)
    d.polygon([(cx, base - hpx), (cx + 0.12 * half, base - 0.86 * hpx), (cx + 0.45 * half, base - 0.62 * hpx), (cx + 0.2 * half, base)], fill=ROCK2)
    cap = clip_above(pts, base - 0.72 * hpx)
    if len(cap) > 2: d.polygon(cap, fill=SNOW)
    return base - hpx
def burj(d, x, base, hpx, maxw=999, wk=1.0):
    """Burj Khalifa: stepped tower and spire, height to scale (828 m = hpx); wk widens it (never the height)."""
    lv = [(0, 0.13), (0.22, 0.105), (0.40, 0.08), (0.55, 0.058), (0.68, 0.036), (0.78, 0.02), (0.88, 0.009), (1.0, 0.003)]
    for (y0, w0), (y1, _) in zip(lv, lv[1:]):
        w = min(w0 * hpx * wk, maxw)
        d.rectangle([x - w, base - y1 * hpx, x + w, base - y0 * hpx], fill=GLASS, outline=(60, 80, 120))
    return base - hpx
def house(d, x, base, hpx, maxw=999):
    w = min(0.6 * hpx, maxw)
    d.rectangle([x - w, base - 0.62 * hpx, x + w, base], fill=WALL, outline=INK, width=2)
    d.polygon([(x - w * 1.1, base - 0.62 * hpx), (x, base - hpx), (x + w * 1.1, base - 0.62 * hpx)], fill=ROOF)
    return base - hpx
def person(d, x, y, s=1.0, col=INK):
    dot(d, x, y - 150 * s, 26 * s, col)
    d.line([(x, y - 124 * s), (x, y - 50 * s)], fill=col, width=max(2, int(10 * s)))
    d.line([(x, y - 50 * s), (x - 26 * s, y)], fill=col, width=max(2, int(10 * s))); d.line([(x, y - 50 * s), (x + 26 * s, y)], fill=col, width=max(2, int(10 * s)))
    d.line([(x, y - 110 * s), (x - 34 * s, y - 70 * s)], fill=col, width=max(2, int(9 * s))); d.line([(x, y - 110 * s), (x + 34 * s, y - 70 * s)], fill=col, width=max(2, int(9 * s)))
def banana(d, x, y, s, col):
    d.arc([x - 30 * s, y - 34 * s, x + 30 * s, y + 18 * s], 25, 155, fill=col, width=max(3, int(13 * s)))
    dot(d, x + 27 * s, y + 4 * s, 3 * s, (110, 80, 30))
def stairs(d, x0, y0, x1, y1, n, col=INK, width=5):
    """n steps from (x0, y0) up to (x1, y1); a straight line once a step is smaller than 3 px."""
    if (y0 - y1) / max(n, 1) < 3: d.line([(x0, y0), (x1, y1)], fill=col, width=width); return
    dx, dy = (x1 - x0) / n, (y0 - y1) / n
    pts = [(x0, y0)]
    for i in range(int(n)):
        x, y = x0 + i * dx, y0 - i * dy
        pts += [(x, y - dy), (x + dx, y - dy)]
    d.line(pts, fill=col, width=width, joint="curve")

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

def tag(d, x, y, txt, col=INK, size=30, anchor="mm"):
    tw = d.textlength(txt, font=font("Bold", size))
    ax = {"mm": x - tw / 2, "lm": x, "rm": x - tw}[anchor]
    d.rounded_rectangle([ax - 12, y - size * 0.75, ax + tw + 12, y + size * 0.75], radius=12, fill=(255, 255, 255))
    d.text((ax, y), txt, font=font("Bold", size), fill=col, anchor="lm")

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "height":      # the camera grows: a person, a house, the Burj Khalifa, then all of Everest
        span = math.exp(lerp(math.log(24), math.log(H * 1.12), smooth((el - 0.5) / 4.2)))
        s = (GY - TOP) / span
        ground(d)
        tops = [(820, mountain(d, 800, GY, H * s, half=min(H * s * 0.5, 330)), "Everest  8,849 m"),
                (430, burj(d, 430, GY, BURJ * s, maxw=46), "Burj Khalifa  828 m"),
                (270, house(d, 270, GY, 10 * s, maxw=70), "house  10 m")]
        person(d, 140, GY, min(1.0, 1.75 * s / 176))
        for x, yt, txt in tops:
            if yt > TOP + 20: tag(d, x, max(TOP + 40, yt - 40), txt, BALL if txt.startswith("Everest") else INK, 30)
            else: tag(d, x, TOP + 40, "↑ " + txt.split("  ")[0], GREY, 28)
        ball(d, 140 + 40, GY - 12, 12)
        d.text((W / 2, 1460), f"screen height: {span:,.0f} m", font=font("SemiBold", 34), fill=INK, anchor="mm")
        return
    if key == "steps":       # one step, then the camera grows to all 50,565: the ball climbs to the top
        ground(d)
        n = math.exp(lerp(math.log(6), math.log(N_STEPS), smooth((el - 0.6) / 4.6)))
        x0, y0, x1, y1 = 110, GY, 970, TOP + 60
        stairs(d, x0, y0, x1, y1, n, INK, 6 if n < 200 else 5)
        if n > N_STEPS * 0.05:                         # the Burj Khalifa and Everest marks on the line
            u = BURJ / H; xb, yb = lerp(x0, x1, u), lerp(y0, y1, u)
            d.line([(xb - 26, yb), (xb + 26, yb)], fill=GREY, width=4); label(d, xb + 36, yb, "Burj Khalifa", GREY, 30, "lm")
        if n > N_STEPS * 0.5: mountain(d, x1, y1 + 4, 70); label(d, x1 - 60, y1 - 40, "the top", BALL, 34, "rm")
        cnt = min(N_STEPS, n)
        bx, by = x1 - (x1 - x0) / n * 0.5, y1 - 14
        ball(d, bx, by, 16)
        d.text((80, 600), f"step {cnt:,.0f}", font=font("ExtraBold", 72), fill=INK, anchor="lm")
        d.text((80, 680), f"{cnt * RISER:,.1f} m up" if cnt < 1000 else f"{cnt * RISER:,.0f} m up", font=font("SemiBold", 42), fill=BALL, anchor="lm")
        return
    if key == "floors":      # Everest to scale, Burj Khalifas stacked one by one next to it
        ground(d); s = (GY - TOP - 20) / H
        mountain(d, 790, GY, H * s, half=H * s * 0.4)
        nb = min(N_BURJ, lerp(0, N_BURJ, smooth((el - 0.4) / 4.0)))
        full = int(nb); bx = 150
        for j in range(full): burj(d, bx, GY - j * BURJ * s, BURJ * s, wk=2.2)
        part = nb - full
        if part > 0.02:                               # the last one, still growing
            burj(d, bx, GY - full * BURJ * s, BURJ * s * part, wk=2.2 / max(part, 0.05))
        for j in range(full):
            if j % 2 == 0 or j == full - 1: label(d, bx + 50, GY - (j + 0.5) * BURJ * s, f"{j + 1}", INK, 30, "lm", "ExtraBold")
        if nb >= N_BURJ - 0.01:
            yt = GY - N_BURJ * BURJ * s
            d.line([(bx - 40, yt), (790, yt)], fill=BALL, width=3)
            tag(d, bx + 190, yt + 44, f"{N_BURJ:.1f} × Burj Khalifa", BALL, 36)
        return
    if key == "time":        # the ball climbs the mountain for 14 hours; the clock runs, day turns to night
        p = smooth((el - 0.5) / 4.6)
        hr = 7 + T_H * p                              # start at 7 in the morning
        a = math.pi * min(1, max(0, (hr - 6) / 13))      # the sun crosses the sky from 6:00 to 19:00, then the moon is up
        if hr < 19: dot(d, 230 - 150 * math.cos(a), 760 - 150 * math.sin(a), 30, (255, 205, 70))
        else: dot(d, 150, 640, 26, LIGHT)
        ground(d); s = (GY - TOP - 20) / H
        cx = 620; top = mountain(d, cx, GY, H * s)
        path = [(cx + x * H * s * 0.5, GY - y * H * s) for x, y in PROFILE[:7]]
        d.line(path, fill=INK, width=5, joint="curve")
        segs = [math.dist(a, b) for a, b in zip(path, path[1:])]; L = sum(segs) * p
        for (a, b), sl in zip(zip(path, path[1:]), segs):
            if L <= sl: bx, by = a[0] + (b[0] - a[0]) * L / sl, a[1] + (b[1] - a[1]) * L / sl; break
            L -= sl
        else: bx, by = path[-1]
        ball(d, bx, by - 14, 16)
        hh, mm = int(hr) % 24, int((hr % 1) * 60)
        tag(d, 880, 600, f"{hh:02d}:{mm:02d}", INK, 56)
        el_h = T_H * p
        tag(d, 880, 690, f"+{int(el_h)} h {int((el_h % 1) * 60):02d} min", BALL, 34)
        if p > 0.98: tag(d, cx, top - 40, f"the top at {hh:02d}:{mm:02d}", BALL, 32)
        return
    if key == "air":         # the ball climbs an altitude bar; the box of air beside it thins out to a third
        ground(d)
        p = smooth((el - 0.4) / 5.6); h = H * p
        xb, yb0, yb1 = 190, GY - 20, TOP + 60
        d.rounded_rectangle([xb - 16, yb1 - 10, xb + 16, yb0 + 10], radius=16, fill=(255, 255, 255), outline=INK, width=3)
        Y = lambda m: yb0 - (yb0 - yb1) * m / H
        for m, txt in ((0, "sea  0 m"), (BASECAMP, "base camp  5,364 m"), (H, "top  8,849 m")):
            d.line([(xb + 20, Y(m)), (xb + 40, Y(m))], fill=INK, width=3); label(d, xb + 50, Y(m), txt, INK, 28, "lm", "SemiBold")
        d.rounded_rectangle([xb - 8, Y(h), xb + 8, yb0 + 4], radius=8, fill=BALL); ball(d, xb, Y(h), 22)
        # the box of air: 100 dots at sea level, share(h) of them left
        bx0, by0, bx1, by1 = 560, 640, 1010, 1200
        d.rounded_rectangle([bx0, by0, bx1, by1], radius=30, fill=(235, 244, 255), outline=INK, width=3)
        keep = round(100 * share(h))
        for j in range(100):
            r_, c_ = divmod(j * 37 % 100, 10)            # scattered order, so the dots thin out evenly
            x = bx0 + 45 + c_ * 40 + (r_ % 2) * 18; y = by0 + 45 + r_ * 52
            if j < keep: dot(d, x, y, 10, (70, 140, 230) if j % 5 else BALL)
            else: d.ellipse([x - 9, y - 9, x + 9, y + 9], outline=(200, 210, 225), width=2)
        label(d, (bx0 + bx1) / 2, by0 - 40, "the air in one breath", INK, 32)
        label(d, (bx0 + bx1) / 2, by1 + 50, f"{pressure(h) / 1000:.0f} kPa · {share(h) * 100:.0f}%", BALL if p > 0.98 else INK, 46, "mm", "ExtraBold")
        label(d, (bx0 + bx1) / 2, by1 + 105, "red = oxygen", GREY, 28, "mm", "SemiBold")
        return
    if key == "energy":      # 15 bananas to lift you, then the rest the muscles lose as heat: 59
        ground(d)
        # timed to the voice: "fifteen bananas" at ~6.5 s, "turn three quarters into heat" ~7.6 s, "you burn" ~11 s
        n = lerp(BAN_LIFT, BAN_BURN, smooth((el - 7.6) / 3.6)) if el > 7.6 else lerp(0, BAN_LIFT, smooth((el - 1.5) / 5.0))
        cols, x0, y0, dx, dy = 8, 175, 640, 104, 88
        for j in range(int(round(n))):
            r_, c_ = divmod(j, cols)
            banana(d, x0 + c_ * dx, y0 + r_ * dy, 1.15, BANANAC if j < BAN_LIFT else HEATC)
        if el > 2.5: tag(d, W / 2, 560, f"{BAN_LIFT} bananas lift you up: {WORK:,.0f} kcal", INK, 34)
        if n > BAN_LIFT + 2:
            tag(d, W / 2, y0 + 8 * dy - 10, f"+{BAN_BURN - BAN_LIFT} lost as heat  =  {BAN_BURN} bananas", BALL, 34)
        return

def hook_scene(d, el):
    ground(d); d.rectangle([0, GY - 6, 300, H_PX], fill=SEA)
    for j in range(4): d.arc([20 + j * 70, GY - 20, 90 + j * 70, GY + 14], 200, 340, fill=(200, 230, 255), width=4)
    top = mountain(d, 830, GY, 760, half=330)
    stairs(d, 250, GY - 6, 830, top + 6, 14, INK, 6)
    p = (el * 0.12) % 1; n = 14
    k = int(p * n); bx = 250 + (830 - 250) / n * (k + 0.5); by = GY - 6 - (GY - 6 - top - 6) / n * (k + 1)
    ball(d, bx, by - 14, 16)
    label(d, 150, GY + 60, "sea level", LIGHT, 34)

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H_PX)); d = ImageDraw.Draw(im)
    bg(d)
    if kind == "hook":
        hook_scene(d, el)
        for j, part in enumerate(["stairs from the sea", "to the top of", "Mount Everest?"]):
            d.text((W / 2, 250 + j * 112), part, font=fit(d, part, "ExtraBold", 96, W - 70), fill=BALL if j == 2 else INK, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        sky = Image.new("RGB", (W, TOP - 22)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))   # landmarks never cover the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2: card(d, k)
    else:
        ground(d); mountain(d, 760, GY, 330, half=200); person(d, 260, GY - 10, 1.0)
        for j, part in enumerate([f"{N_STEPS:,.0f} steps", f"{int(T_H)} hours · ⅓ of the air", "Which what if next?"]):
            d.text((W / 2, 250 + j * 112), part, font=fit(d, part, "ExtraBold", 92 if j == 0 else 76, W - 80), fill=BALL if j == 0 else INK, anchor="mm")
        d.rounded_rectangle([90, 560, W - 90, 1075], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 615), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("a 75 kg climber, no breaks", "steps of 17.5 cm, floors of 3 m", "one step a second",
                               "muscles about 25% efficient", "standard atmosphere (NOAA)")):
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
        extra = {"s0": 0.9, "s1": 0.6, "s2": 0.6, "s5": 0.8}.get(key, 0.35)   # time to see the zoom, the stack, the bananas
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    # one sound effect per step: whooshes and thuds only (mix.py refuses anything tonal)
    FX = {"height": ("wind", 0.4), "steps": ("wind", 0.5), "floors": ("hit", 4.2), "time": ("wind", 0.4), "air": ("wind", 0.3), "energy": ("hit", 3.3)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_stairs_everest.mp4", FPS)
    srt(subs, f"{D}/whatif_stairs_everest.srt")
    print("total", round(total, 1))
