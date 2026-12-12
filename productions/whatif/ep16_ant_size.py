"""What If 16 (12 Dec): "What if you shrank to the size of an ant?" A 1.75 m, 70 kg person shrunk 350 times to 5 mm,
same body, same air. The square-cube law step by step: your weight (a grain of rice), your strength (four elephants),
a raindrop, the heat you lose (sugar a day), steps across a room, a fall off the Burj Khalifa (harmless), and the
catch: your voice goes ultrasonic, only a cat could hear you. Every number computed two ways in physics_ant.py.
The camera grows: millimetres (ruler), a room, the Burj Khalifa; then a frequency scale for the twist. Earlier answers
stay as small chips under the title."""
import math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from physics_ant import (K, MASS, STEP, ROOM, BURJ, EIFFEL, CHAIR, F0_MALE, HUMAN_MAX, DOG_MAX, CAT_MAX, ELEPHANT_KG, G,
                         tiny_mass, rice_per_grain, lift_kg, lift_rice, lift_full_equiv, v_big, v_tiny, chair_h,
                         fall_time, drop_mass, sugar_mg_day, sugar_crystals, steps, walk_v, cadence, voice)
from physics_rain import gk
D = "/tmp/claude-0/whatif16"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, WATER, RICE, FLOOR, LIGHT = (90, 95, 110), (70, 160, 230), (248, 244, 228), (214, 180, 130), (250, 250, 252)
VOICE = ("am_michael", 1.15)
GY, TOPY = 1400, 520                 # ground line and top of the scene

def mmss(t): t = round(t); return f"{t // 60} min {t % 60:02d} s" if t >= 60 else f"{t} s"
TM, VB, VT = tiny_mass(), v_big(), v_tiny()
T_TINY, T_BIG = fall_time(BURJ, VT), fall_time(BURJ, VB)
DROP2 = drop_mass(0.002) / TM; DROP5 = drop_mass(0.005) / TM
SUGAR_X = sugar_mg_day() / (TM * 1e6); NST = steps(); VOX = voice()
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("size", "5 mm", "tall: 350 times smaller",
     "Shrink three hundred and fifty times: five millimetres tall. Fifteen of you weigh as much as one grain of rice.",
     (("1.6 mg", "your weight"), ("25 mg", "one grain of rice")), f"{rice_per_grain():.0f} of you = 1 grain of rice", "5 mm · 1.6 mg"),
    ("strength", f"{K:.0f}×", "stronger, for your size",
     "Muscle shrinks with area, weight with volume. So you could lift twenty-three grains of rice. Like normal you lifting four elephants.",
     ((f"{lift_kg() * 1e3:.2f} g", "you can lift"), (f"{lift_rice():.0f}", "grains of rice")),
     f"full size: {lift_full_equiv() / 1e3:.1f} t ≈ {lift_full_equiv() / ELEPHANT_KG:.0f} elephants", f"{K:.0f}× stronger"),
    ("rain", f"{DROP2:.1f}×", "your weight, in one raindrop",
     "One raindrop weighs two and a half times you. For normal you: a hundred and eighty kilo ball of water.",
     (("2 mm", "an ordinary drop"), (f"{gk(2) * 3.6:.0f} km/h", "when it hits")), f"full size: a {DROP2 * MASS:.0f} kg ball of water", f"a raindrop: {DROP2:.1f}× you"),
    ("heat", f"{SUGAR_X:.1f}×", "your weight in sugar, every day",
     "You'd lose heat fast. To stay warm, you'd eat two and a half times your weight in sugar. Every day.",
     (("0.7%", "full size: food a day"), (f"{SUGAR_X * 100:.0f}%", "you now")), f"≈ {sugar_crystals():.0f} sugar crystals a day", f"{SUGAR_X:.1f}× your weight a day"),
    ("walk", f"{round(NST, -1):,.0f}", "steps to cross a 5 m room",
     "A five metre room? Two thousand four hundred steps, at thirty-six steps a second.",
     ((f"{ROOM / STEP:.0f}", "steps, full size"), (f"{round(NST, -1):,.0f}", "steps now")),
     f"like {ROOM * K / 1000:.2f} km full size · {cadence():.0f} steps a second", f"{round(NST, -1):,.0f} steps"),
    ("fall", f"{VT * 3.6:.1f} km/h", "your top speed, falling",
     "But falls can't hurt you. Air brakes you at ten kilometres an hour. Jump off the Burj Khalifa, and you land like hopping off a chair.",
     ((f"{VB * 3.6:.0f} km/h", "full size"), (f"{VT * 3.6:.1f} km/h", "you now")),
     f"{BURJ:.0f} m in {mmss(T_TINY)} · lands like a {chair_h() * 100:.0f} cm hop", f"falls at {VT * 3.6:.1f} km/h"),
    ("voice", f"{VOX:,.0f} Hz", "your voice, 350 times higher",
     "The catch? Your voice goes three hundred and fifty times higher: forty-two thousand hertz. No human could hear you scream. Your cat could.",
     ((f"{F0_MALE:.0f} Hz", "a normal voice"), (f"{VOX / 1e3:.0f} kHz", "tiny you")),
     f"human ears stop at {HUMAN_MAX / 1e3:.0f} kHz · cats hear to {CAT_MAX / 1e3:.0f} kHz", None),
]
HOOK = "What if you shrank to the size of an ant?"
OUTRO = "Same body, same air. Which what if next?"
ASSUME = "1.75 m, 70 kg shrunk 350× · same body, same air (1.204 kg/m³) · Cd 1.0 · lifts own weight · 2,000 kcal/day"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)

def bg(d):
    for y in range(0, H, 4):
        a = y / H; d.rectangle([0, y, W, y + 4], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
    return INK

def person(d, x, yfeet, hp, col=INK, head=(255, 200, 160), arm_up=False, arms_up=False):
    w = max(2, hp / 26); hr = hp * 0.1; neck = yfeet - hp + 2 * hr; hip = yfeet - hp * 0.47
    d.line([(x, neck), (x, hip)], fill=col, width=int(w * 1.3))
    d.line([(x, hip), (x - hp * 0.08, yfeet)], fill=col, width=int(w)); d.line([(x, hip), (x + hp * 0.08, yfeet)], fill=col, width=int(w))
    sh = neck + hp * 0.06
    if arms_up:
        d.line([(x, sh), (x - hp * 0.14, sh - hp * 0.2)], fill=col, width=int(w)); d.line([(x, sh), (x + hp * 0.14, sh - hp * 0.2)], fill=col, width=int(w))
    else:
        d.line([(x, sh), (x - hp * 0.12, sh + hp * 0.26)], fill=col, width=int(w))
        if arm_up: d.line([(x, sh), (x + hp * 0.2, sh - hp * 0.02)], fill=col, width=int(w))
        else: d.line([(x, sh), (x + hp * 0.12, sh + hp * 0.26)], fill=col, width=int(w))
    d.ellipse([x - hr, neck - 2 * hr, x + hr, neck], fill=head, outline=col, width=max(1, int(w / 2)))
    return neck - 2 * hr                 # top of the head

def ant(d, x, yfeet, L, col=(60, 35, 30)):
    """An ant facing right, body length L px (head to tail), standing on yfeet, x = its tail end."""
    h = L * 0.16; cy = yfeet - L * 0.22
    d.ellipse([x, cy - h * 1.1, x + L * 0.42, cy + h * 1.1], fill=col)                       # gaster
    d.ellipse([x + L * 0.40, cy - h * 0.9, x + L * 0.47, cy + h * 0.2], fill=col)          # waist node
    d.ellipse([x + L * 0.46, cy - h * 0.8, x + L * 0.76, cy + h * 0.5], fill=col)          # thorax
    d.ellipse([x + L * 0.76, cy - h * 1.3, x + L, cy + h * 0.2], fill=col)                 # head
    lw = max(2, int(L / 70))
    for j, bx in enumerate((0.52, 0.61, 0.70)):                                           # six legs (three seen per side)
        kx = x + L * bx; ky = cy - h * 0.2
        for s in (-1, 1):
            mx = kx + s * L * 0.08; my = cy - h * 1.2
            d.line([(kx, ky), (mx, my), (mx + s * L * 0.06, yfeet)], fill=col, width=lw)
    d.line([(x + L * 0.93, cy - h * 1.1), (x + L * 1.02, cy - h * 3.0), (x + L * 1.12, cy - h * 2.4)], fill=col, width=lw)

def rice(d, cx, cy, s, ang=0):
    """A grain of rice ~7 x 2 mm, s px per mm."""
    a, b = 3.5 * s, 1.0 * s
    pts = [(cx + a * math.cos(t) * math.cos(ang) - b * math.sin(t) * math.sin(ang),
            cy + a * math.cos(t) * math.sin(ang) + b * math.sin(t) * math.cos(ang)) for t in [i * math.pi / 24 for i in range(48)]]
    d.polygon(pts, fill=RICE, outline=(190, 180, 150))

def drop(d, cx, cy, r, col=WATER):
    """A falling raindrop (round, slightly flattened), radius r px."""
    d.ellipse([cx - r, cy - r * 0.92, cx + r, cy + r * 0.92], fill=col)
    if r > 10: d.ellipse([cx - r * 0.5, cy - r * 0.6, cx - r * 0.15, cy - r * 0.25], fill=(190, 225, 250))

def ruler(d, x0, y0, s, n_mm, step_lab=5):
    d.rectangle([x0, y0, x0 + n_mm * s, y0 + 50], fill=(250, 230, 150), outline=INK, width=2)
    for c in range(n_mm + 1):
        d.line([(x0 + c * s, y0), (x0 + c * s, y0 + (24 if c % 5 == 0 else 12))], fill=INK, width=2)
        if c % step_lab == 0: d.text((x0 + c * s, y0 + 38), f"{c} mm", font=font("SemiBold", 22), fill=INK, anchor="mm")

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

def burj(d, x, yb, s):
    """Burj Khalifa, simplified stepped tower, 828 m, s px per m."""
    col = (170, 185, 200)
    for top, half in ((0, 26), (150, 21), (300, 16), (450, 11), (585, 6)):
        d.rectangle([x - half * s * 1.4, yb - 600 * s if top == 450 else yb - (top + 150) * s, x + half * s * 1.4, yb - top * s], fill=col)
    d.polygon([(x - 4 * s, yb - 585 * s), (x + 4 * s, yb - 585 * s), (x, yb - 828 * s)], fill=col)
    d.line([(x, yb - 828 * s), (x, yb - 700 * s)], fill=col, width=3)

def eiffel(d, x, yb, s):
    col = (120, 100, 80); w = max(2, int(s * 4))
    d.line([(x - 62 * s, yb), (x - 4 * s, yb - 276 * s), (x, yb - 330 * s)], fill=col, width=w)
    d.line([(x + 62 * s, yb), (x + 4 * s, yb - 276 * s), (x, yb - 330 * s)], fill=col, width=w)
    for hh, half in ((57, 45), (116, 24), (276, 5)):
        d.line([(x - half * s, yb - hh * s), (x + half * s, yb - hh * s)], fill=col, width=w)

def fall_y(t, v):                                                       # distance fallen after t s (from rest)
    x = G * t / v; return v * v / G * (x + math.log((1 + math.exp(-2 * x)) / 2))   # = ln cosh x, stable


def scene(d, k, el):
    key = STAGES[k][0]
    u = smooth((el - 0.5) / 2.5)
    if key == "size":        # close-up, to scale: 60 px per mm
        ground(d); s = 60
        ruler(d, 90, 1330, s, 15)
        top = person(d, 240, 1325, 5 * s)
        d.text((240, top - 20), "you", font=font("ExtraBold", 44), fill=BALL, anchor="mb")
        g = smooth((el - 1.0) / 1.0)
        if g > 0:
            ant(d, 330, 1325, 4 * s * g)
            if g > 0.9: d.text((330 + 2 * s, 1325 - 4 * s * 0.6), "ant", font=font("ExtraBold", 44), fill=INK, anchor="mb")
        r = smooth((el - 2.2) / 1.0)
        if r > 0:
            rice(d, 850, 1325 - 1.0 * s * r - 2, s * r)
            if r > 0.9: d.text((850, 1325 - 2 * s - 30), "a grain of rice", font=font("Bold", 36), fill=INK, anchor="mb")
        # height marker for you
        d.line([(150, 1325), (150, 1325 - 5 * s)], fill=INK, width=4)
        for yy in (1325, 1325 - 5 * s): d.line([(136, yy), (164, yy)], fill=INK, width=4)
        d.text((135, 1325 - 2.5 * s), "5 mm", font=font("ExtraBold", 34), fill=INK, anchor="rm")
        return
    if key == "strength":    # 30 px per mm: you hold up 23 grains of rice
        ground(d); s = 30
        ruler(d, 90, 1330, s, 30, step_lab=10)
        x = W / 2; yf = 1325
        top = person(d, x, yf, 5 * s, arms_up=True)
        ty = yf - 5 * s * 1.08
        d.rounded_rectangle([x - 230, ty - 10, x + 230, ty], radius=4, fill=(150, 110, 70))
        n = int(round(lift_rice() * u)); rows = (5, 5, 5, 4, 4)
        j = 0
        for r_, cnt in enumerate(rows):
            for c_ in range(cnt):
                if j >= n: break
                cx = x + (c_ - (cnt - 1) / 2) * 3.6 * s * 1.25; cy = ty - 10 - s * 1.0 - r_ * 2.05 * s
                rice(d, cx, cy, s); j += 1
        d.text((x, ty - 10 - 5 * 2.05 * s - 30), f"{n} grains of rice", font=font("ExtraBold", 52), fill=INK, anchor="mb")
        d.text((x, ty - 10 - 5 * 2.05 * s - 100), f"{lift_kg() * 1e3 * n / lift_rice():.2f} g", font=font("ExtraBold", 44), fill=BALL, anchor="mb")
        # the square-cube law, small, on the left: area ×1/350², volume ×1/350³
        d.text((90, 640), "muscle ~ area", font=font("Bold", 36), fill=INK, anchor="lm")
        d.text((90, 690), "weight ~ volume", font=font("Bold", 36), fill=INK, anchor="lm")
        return
    if key == "rain":        # 60 px per mm: drops fall past you, one lands
        ground(d); s = 60
        ruler(d, 90, 1330, s, 15)
        top = person(d, 230, 1325, 5 * s)
        d.text((230, top - 20), "you", font=font("ExtraBold", 44), fill=BALL, anchor="mb")
        # 2 mm drops streaking down (speed lines), the last one hits next to you
        for j, (xx, ph) in enumerate(((420, 0.0), (540, 0.45), (660, 0.8))):
            tt = (el * 0.9 + ph) % 1.4
            cy = 560 + tt / 1.4 * (1325 - 560 - 60)
            d.line([(xx, cy - 160), (xx, cy - 60)], fill=(150, 200, 240), width=6)
            drop(d, xx, cy, 1.0 * s)
        big = smooth((el - 3.0) / 1.0)
        if big > 0:
            r = 2.5 * s * big; cx, cy = 905, 760
            drop(d, cx, cy, r)
            if big > 0.9:
                d.text((cx, cy + r + 50), "a big drop: 5 mm", font=font("Bold", 34), fill=INK, anchor="mm")
                d.text((cx, cy + r + 95), f"{DROP5:.0f}× you", font=font("ExtraBold", 40), fill=BALL, anchor="mm")
        if el < 3.0: d.text((540, 1240), "2 mm drops", font=font("Bold", 34), fill=INK, anchor="mm")
        return
    if key == "heat":        # 60 px per mm: heat leaves you; a day of sugar piles up next to you
        ground(d); s = 60
        ruler(d, 90, 1330, s, 15)
        top = person(d, 250, 1325, 5 * s)
        d.text((250, top - 20), "you", font=font("ExtraBold", 44), fill=BALL, anchor="mb")
        for j in range(6):                                  # heat waves rising off you
            ph = (el * 0.8 + j / 6) % 1
            yy = 1250 - ph * 520; xx = 250 + (j - 2.5) * 48
            pts = [(xx + 10 * math.sin((yy + q) / 18), yy + q) for q in range(0, 80, 8)]
            d.line(pts, fill=(255, 150, 90), width=5)
        n = int(round(sugar_crystals() * smooth((el - 1.5) / 2.5))); cs = 0.5 * s
        rows = (7, 6, 4, 3, 1)
        j = 0
        for r_, cnt in enumerate(rows):
            for c_ in range(cnt):
                if j >= n: break
                cx = 720 + (c_ - (cnt - 1) / 2) * cs * 1.05; cy = 1325 - cs / 2 - r_ * cs * 0.95
                d.rectangle([cx - cs / 2, cy - cs / 2, cx + cs / 2, cy + cs / 2], fill=(252, 252, 255), outline=(170, 175, 190), width=2)
                j += 1
        if n: d.text((720, 1325 - 5 * cs - 40), f"{n} sugar crystals", font=font("ExtraBold", 44), fill=INK, anchor="mb")
        if n: d.text((720, 1325 - 5 * cs - 100), "a day", font=font("Bold", 38), fill=BALL, anchor="mb")
        d.text((W / 2, 640), "per gram: 350× more skin", font=font("Bold", 42), fill=INK, anchor="mm")
        return
    if key == "walk":        # a 5 m room from above, 180 px per m; full-size steps vs your path
        ground(d)
        s = 180; x0 = (W - ROOM * s) / 2; y0, y1 = 600, 1330
        d.rectangle([x0, y0, x0 + ROOM * s, y1], fill=FLOOR, outline=INK, width=6)
        for j in range(1, 12): d.line([(x0, y0 + j * (y1 - y0) / 12), (x0 + ROOM * s, y0 + j * (y1 - y0) / 12)], fill=(195, 160, 112), width=2)
        d.rectangle([x0 + 40, y0 + 30, x0 + 40 + 2.0 * s, y0 + 30 + 0.9 * s], fill=(130, 140, 170), outline=INK, width=3)   # sofa
        d.text((x0 + 40 + s, y0 + 30 + 0.45 * s), "sofa", font=font("Bold", 30), fill=LIGHT, anchor="mm")
        d.text((W / 2, y0 - 40), "5 m room, seen from above", font=font("Bold", 36), fill=INK, anchor="mm")
        # full-size you: 7 steps along the upper lane
        ya = y0 + 0.40 * (y1 - y0)
        for j in range(int(ROOM / STEP) + 1):
            xx = x0 + 30 + j * STEP * s
            if xx > x0 + ROOM * s - 20: break
            d.ellipse([xx - 14, ya - 8 + (12 if j % 2 else -12), xx + 14, ya + 8 + (12 if j % 2 else -12)], fill=INK)
        d.text((x0 + 20, ya - 50), f"full size: {ROOM / STEP:.0f} steps", font=font("Bold", 34), fill=INK, anchor="lm")
        # tiny you: a red line with a counter
        yb = y0 + 0.75 * (y1 - y0); g = smooth((el - 0.8) / 4.0)
        d.line([(x0 + 10, yb), (x0 + 10 + (ROOM * s - 20) * g, yb)], fill=BALL, width=6)
        d.ellipse([x0 + 10 + (ROOM * s - 20) * g - 10, yb - 10, x0 + 10 + (ROOM * s - 20) * g + 10, yb + 10], fill=BALL)
        d.text((x0 + 20, yb - 50), f"you: {NST * g:,.0f} steps", font=font("ExtraBold", 40), fill=BALL, anchor="lm")
        d.text((x0 + 20, yb + 50), f"{ROOM / walk_v() * g:.0f} s at {cadence():.0f} steps a second", font=font("SemiBold", 30), fill=INK, anchor="lm")
        return
    if key == "fall":        # to scale: Burj Khalifa and Eiffel Tower, 0.95 px per m; both of you jump
        ground(d); s = 0.95
        xb = 500; burj(d, xb, GY, s); eiffel(d, 190, GY, s)
        d.text((190, GY - 330 * s - 20), f"Eiffel Tower {EIFFEL:.0f} m", font=font("Bold", 30), fill=INK, anchor="mb")
        d.text((xb - 20, GY - BURJ * s + 30), f"Burj Khalifa {BURJ:.0f} m", font=font("Bold", 30), fill=INK, anchor="rm")
        p = smooth((el - 0.8) / 5.2); tsim = T_TINY * p ** 2
        for lab, v, xx, rr in (("full size", VB, xb + 90, 14), ("you", VT, xb + 180, 10)):
            y = min(BURJ, fall_y(tsim, v)); landed = y >= BURJ
            ty = min(fall_time(BURJ, v), tsim)
            yy = GY - (BURJ - y) * s - rr
            d.ellipse([xx - rr, yy - rr, xx + rr, yy + rr], fill=BALL if lab == "you" else INK)
            sp = v * math.tanh(G * ty / v) * 3.6
            txt = f"{lab}: {sp:.0f} km/h" if lab != "you" else f"{lab}: {sp:.1f} km/h"
            if landed and lab != "you": txt = f"full size: {v * 3.6:.0f} km/h"
            ly = GY - 110 if (landed and lab != "you") else max(700 if lab != "you" else 760, min(yy, GY - 50 if lab == "you" else GY - 160))
            d.text((720, ly), txt, font=font("Bold", 32), fill=BALL if lab == "you" else INK, anchor="lm")
        d.text((W - 60, 600), f"t = {mmss(tsim)}", font=font("ExtraBold", 48), fill=INK, anchor="rm")
        if tsim >= T_TINY - 0.5: d.text((W - 60, 660), "you land: a chair hop", font=font("Bold", 34), fill=BALL, anchor="rm")
        d.text((W / 2, 1450), "to scale", font=font("SemiBold", 30), fill=INK, anchor="mm")
        return
    if key == "voice":       # a log frequency axis: who hears what; your voice slides up
        ground(d)
        f0, f1 = 10.0, 300e3; x0, x1 = 90, W - 90
        X = lambda f: x0 + (math.log10(f) - math.log10(f0)) / (math.log10(f1) - math.log10(f0)) * (x1 - x0)
        y = 700
        for j, (lab, lo, hi, col) in enumerate((("human", 20, HUMAN_MAX, INK), ("dog", 67, DOG_MAX, (120, 90, 60)), ("cat", 48, CAT_MAX, (230, 140, 40)))):
            yy = y + j * 110
            d.rounded_rectangle([X(lo), yy, X(hi), yy + 60], radius=30, fill=col)
            d.text((X(lo) + 24, yy + 30), f"{lab} hears", font=font("Bold", 32), fill=LIGHT, anchor="lm")
        ya = y + 3 * 110 + 20
        d.line([(x0, ya), (x1, ya)], fill=INK, width=4)
        for f, lab in ((100, "100 Hz"), (1e3, "1 kHz"), (10e3, "10 kHz"), (100e3, "100 kHz")):
            d.line([(X(f), ya - 12), (X(f), ya + 12)], fill=INK, width=4)
            d.text((X(f), ya + 40), lab, font=font("SemiBold", 28), fill=INK, anchor="mm")
        g = smooth((el - 1.0) / 2.5); fv = F0_MALE * K ** g; xv = X(fv)
        d.line([(xv, y - 60), (xv, ya)], fill=BALL, width=8)
        d.text((xv, y - 75), f"your voice {fv / 1e3:.1f} kHz" if fv >= 1e3 else f"your voice {fv:.0f} Hz",
               font=font("ExtraBold", 40), fill=BALL, anchor="mb" if 250 < xv < W - 250 else ("lb" if xv <= 250 else "rb"))
        if g > 0.98: d.text((W / 2, ya + 130), "too high for every human ear", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        return

def hook_scene(d, el, small=1.0):
    ground(d)
    g = smooth((el - 0.3) / 1.6) if small == 1.0 else 1
    hp = 420 * (1 - g) + 30 * g
    person(d, 330, GY, hp)
    ant(d, 600, GY, 40 + 0 * g)
    if g > 0.9:
        d.text((330, GY - hp - 30), "you", font=font("ExtraBold", 40), fill=BALL, anchor="mb")
        d.text((620, GY - 60), "ant", font=font("ExtraBold", 40), fill=INK, anchor="mb")

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    txt = bg(d)
    if kind == "hook":
        hook_scene(d, el)
        for j, part in enumerate(["you shrank to", "the size of an ant?"]):
            d.text((W / 2, 250 + j * 110), part, font=fit(d, part, "ExtraBold", 96, W - 60), fill=INK if j == 0 else BALL, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=txt, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=font("SemiBold", 46), fill=BALL, anchor="mm")
        chips(d, k)
        if el > 1.2: card(d, k)
    else:
        scene(d, 0, 5.0)
        for j, part in enumerate(["5 mm tall", f"falls at {VT * 3.6:.1f} km/h", "Which what if next?"]):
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
    t = 0.0; plan = []; voice_ = []; subs = []
    for key, text in lines:
        p = f"{D}/{key}.mp3"
        if not os.path.exists(p): say(text, VOICE[0], p, speed=VOICE[1])
        L = dur(p); start = t
        lead = 0.15 if key == "hook" else 0.5
        voice_.append((p, t + lead))
        parts = [x for x in re.split(r"(?<=[.?:])\s+", text) if x]
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        extra = 0.8 if key in ("s5", "hook") else 0.35   # time to watch the fall land
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    ins, flt = [], []
    for j, (p, at) in enumerate(voice_):
        ins += ["-i", p]; flt.append(f"[{j}:a]adelay={int(at*1000)}|{int(at*1000)}[v{j}]")
    n = len(voice_); ws = []
    SFX = "/home/user/ai-workflow/productions/blackbox/sfx/sfx_{}.mp3"
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        fx = [("wind", s_ + 0.3, 0.25, 1.0), ("chime", s_ + 1.2, 0.35, 1.4)]   # a whoosh as the scene changes, a chime for the numbers
        key = STAGES[k][0]
        if key == "rain": fx.append(("hit", s_ + 3.0, 0.25, 1.0))             # the big drop appears
        if key == "fall": fx += [("wind", s_ + 1.0, 0.35, 4.5), ("hit", s_ + 0.8 + 5.2, 0.2, 1.0)]   # the long fall, a soft landing
        if key == "voice": fx.append(("chime", s_ + 3.5, 0.4, 1.6))           # out of human hearing
        for name, at, vol, ln in fx:
            ins += ["-i", SFX.format(name)]
            flt.append(f"[{n + len(ws)}:a]atrim=0:{ln},afade=t=out:st={ln - 0.3}:d=0.3,volume={vol},adelay={int(at*1000)}|{int(at*1000)}[w{len(ws)}]"); ws.append(1)
    ins += ["-i", f"{D}/music.mp3"]; mi = n + len(ws)
    flt.append(f"[{mi}:a]aloop=loop=-1:size=2e9,atrim=0:{total:.2f},volume=0.12,afade=t=out:st={total-1.5:.2f}:d=1.5[m]")
    flt.append("".join(f"[v{j}]" for j in range(n)) + "".join(f"[w{j}]" for j in range(len(ws))) + f"[m]amix=inputs={n + len(ws) + 1}:normalize=0,atrim=0:{total:.2f},loudnorm=I=-14:TP=-1.5[a]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", ";".join(flt), "-map", "[a]", f"{D}/audio.wav"], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{D}/f/%05d.jpg", "-i", f"{D}/audio.wav", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-shortest", f"{D}/whatif_ant.mp4"], check=True)
    srt(subs, f"{D}/whatif_ant.srt")
    print("total", round(total, 1))
