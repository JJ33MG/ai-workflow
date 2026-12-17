"""What If 32 (17 Dec): "What if you went skydiving on Mars?" A normal skydive (you plus gear 90 kg, belly-down, out at
4,000 m, parachute open at 1,000 m) done side by side on Earth and on Mars. Mars pulls with only 38% (90 kg feels like
34 kg), but its air is 77 times thinner (Earth's air 31 km up, three and a half Everests), so the top speed is 5.4 times
Earth's: 1,043 km/h against 193, faster than sound on Mars (864 km/h). From 4 km you pass 1 km at 510 km/h (Earth 205),
still speeding up. To land at the same 5 m/s the round parachute needs 29 times the area: 53 m wide instead of 10 m,
2.5 x NASA's 21.5 m Perseverance parachute, wider than the Statue of Liberty is tall. The twist: if it does not open you hit
Mars at 576 km/h, three times Earth's 195: less than half the gravity, three times the impact. Every number two ways in
physics_mars.py. The camera grows: two windows (Earth | Mars), the air column to 35 km with Everests to scale, the speed
bars, the jump to scale with the Eiffel Tower, the parachutes to scale with the Statue of Liberty. Earlier answers stay as
small chips under the title; light sky and green; the red ball is you."""
import math, os, random, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_mars import (G_E, G_M, RHO_E, RHO_M, MASS, EXIT, OPEN, VT_E, VT_M, A_E, A_M, diam, NASA_CHUTE, LIBERTY, EVEREST,
                          SOUND_M, H_EQ, JUMP_E, JUMP_M, SPLAT_E, SPLAT_M, track, rho_earth, rho_mars)
D = "/tmp/claude-0/whatif32"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
MSKY1, MSKY2, MGROUND, MDARK = (222, 170, 128), (246, 214, 180), (184, 92, 52), (120, 52, 28)
ESKY1, ESKY2 = (130, 185, 255), (214, 236, 255)
CANOPY, LIB = (255, 196, 70), (110, 180, 160)
VOICE = ("am_michael", 1.15)
WY0, WY1 = 470, 1470                    # the drawing window under the title
PL, PR = (30, 532), (548, W - 30)       # the two side-by-side windows: Earth | Mars
PGY = 1400                              # their ground line

KMH = 3.6
FEEL = MASS * G_M / G_E; THIN = RHO_E / RHO_M
D_E, D_M = diam(A_E), diam(A_M)
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("gravity", f"{G_M / G_E:.0%} gravity", "Mars pulls you less",
     "Mars pulls with only thirty-eight percent of Earth's gravity. You and your gear, ninety kilos, feel like thirty-four.",
     ((f"{G_E:.2f} m/s²", "gravity, Earth"), (f"{G_M:.2f} m/s²", "gravity, Mars")), f"{MASS:.0f} kg feels like {FEEL:.0f} kg", "gravity: 38%"),
    ("air", f"{THIN:.0f}× thinner", "the air on Mars",
     "But its air is seventy-seven times thinner. Like Earth's air thirty-one kilometres up: three and a half Everests high.",
     ((f"{RHO_E:.3f} kg/m³", "air, Earth"), (f"{RHO_M:.3f} kg/m³", "air, Mars")), f"like Earth's air {H_EQ / 1e3:.0f} km up", "air: 77× thinner"),
    ("top", f"{VT_M * KMH:,.0f} km/h", "your top speed on Mars",
     "Almost nothing slows you down. Top speed on Earth: one-ninety. On Mars: over a thousand kilometres an hour, faster than sound there.",
     ((f"{VT_E * KMH:.0f} km/h", "top speed, Earth"), (f"{VT_M * KMH:,.0f} km/h", "top speed, Mars")), f"{VT_M / VT_E:.1f}× faster · sound on Mars: {SOUND_M * KMH:.0f} km/h", "top: 1,043 km/h"),
    ("jump", f"{JUMP_M[1] * KMH:.0f} km/h", "at 1 km, still speeding up",
     "Jump from four kilometres. At one kilometre, Earth-you does two hundred. Mars-you: five hundred and ten, and still speeding up.",
     ((f"{JUMP_E[1] * KMH:.0f} km/h", "Earth, at 1 km"), (f"{JUMP_M[1] * KMH:.0f} km/h", "Mars, at 1 km")), f"there after {JUMP_E[0]:.0f} s on Earth, {JUMP_M[0]:.0f} s on Mars", "at 1 km: 510 km/h"),
    ("chute", f"{D_M:.0f} m wide", "the parachute you need",
     "To land as softly, your parachute needs twenty-nine times the area. Fifty-three metres wide: wider than the Statue of Liberty is tall.",
     ((f"{D_E:.0f} m", "parachute, Earth"), (f"{D_M:.0f} m", "parachute, Mars")), f"{A_M / A_E:.0f}× the area · {D_M / NASA_CHUTE:.1f}× NASA's {NASA_CHUTE} m", "chute: 53 m"),
    ("splat", f"{SPLAT_M[1] / SPLAT_E[1]:.0f}× harder", "if it doesn't open",
     "And if it doesn't open? On Earth you hit at one-ninety-five. On Mars: five hundred and seventy-six. Less than half the gravity, three times the crash.",
     ((f"{SPLAT_E[1] * KMH:.0f} km/h", "Earth, no parachute"), (f"{SPLAT_M[1] * KMH:.0f} km/h", "Mars, no parachute")), f"{G_M / G_E:.0%} of the gravity, {SPLAT_M[1] / SPLAT_E[1]:.0f}× the impact speed", None),
]
HOOK = "What if you went skydiving on Mars?"
OUTRO = "Assumptions: ninety kilos with gear, belly-down, a round parachute, out at four kilometres. Which what if next?"
ASSUME = "thought experiment · you + gear 90 kg · belly-down · round parachute · out at 4 km · average Mars air"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)
def grad(d, x0, y0, x1, y1, c1, c2):
    for y in range(int(y0), int(y1), 4):
        a = (y - y0) / max(1, y1 - y0); d.rectangle([x0, y, x1, y + 4], fill=tuple(int(c1[c] * (1 - a) + c2[c] * a) for c in range(3)))
def bg(d): grad(d, 0, 0, W, H_PX, SKY1, SKY2)
def ground(d, y=1290): d.rectangle([0, y, W, H_PX], fill=GROUND)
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
def arrow(d, x0, y0, x1, y1, col, width=10, head=26):
    d.line([(x0, y0), (x1, y1)], fill=col, width=width)
    a = math.atan2(y1 - y0, x1 - x0)
    d.polygon([(x1, y1), (x1 - head * math.cos(a - 0.45), y1 - head * math.sin(a - 0.45)), (x1 - head * math.cos(a + 0.45), y1 - head * math.sin(a + 0.45))], fill=col)
def person(d, x, y, s=1.0, col=INK):
    w = lambda k: max(2, int(k * s))
    dot(d, x, y - 150 * s, 26 * s, col)
    d.line([(x, y - 124 * s), (x, y - 50 * s)], fill=col, width=w(10))
    d.line([(x, y - 50 * s), (x - 26 * s, y)], fill=col, width=w(10)); d.line([(x, y - 50 * s), (x + 26 * s, y)], fill=col, width=w(10))
    d.line([(x, y - 110 * s), (x - 38 * s, y - 70 * s)], fill=col, width=w(9)); d.line([(x, y - 110 * s), (x + 38 * s, y - 70 * s)], fill=col, width=w(9))
def flyer(d, x, y, s=1.0, col=INK, wind=0.0):
    """A skydiver belly-down, seen from the side, arms and legs spread; the red ball is the head (you). wind: speed lines."""
    w = lambda k: max(2, int(k * s))
    d.line([(x - 60 * s, y), (x + 40 * s, y)], fill=col, width=w(12))                          # body
    d.line([(x + 40 * s, y), (x + 70 * s, y - 32 * s)], fill=col, width=w(8)); d.line([(x + 20 * s, y), (x + 50 * s, y - 40 * s)], fill=col, width=w(8))  # arms
    d.line([(x - 60 * s, y), (x - 100 * s, y - 30 * s)], fill=col, width=w(9)); d.line([(x - 45 * s, y), (x - 80 * s, y - 38 * s)], fill=col, width=w(9))  # legs
    ball(d, x + 62 * s, y + 4 * s, 16 * s)
    for j in range(int(wind)):
        xx = x - 60 * s + j * 34 * s
        d.line([(xx, y + 34 * s), (xx, y + (60 + 24 * (j % 2)) * s)], fill=(255, 255, 255), width=w(4))

def chips(d, k, col):
    items = [STAGES[j][6] for j in range(k) if STAGES[j][6]][-4:]
    if items: d.text((W / 2, 405), "  ·  ".join(items), font=fit(d, "  ·  ".join(items), "SemiBold", 30, W - 80), fill=col, anchor="mm")
def card(d, k):
    (a, la), (b, lb) = STAGES[k][4]
    d.rounded_rectangle([90, 1500, W - 90, 1745], radius=40, fill=(255, 255, 255))
    for x, val, lab, col in ((W / 2 - 215, a, la, INK), (W / 2 + 215, b, lb, BALL)):
        d.text((x, 1560), val, font=fit(d, val, "ExtraBold", 62, 400), fill=col, anchor="mm")
        d.text((x, 1616), lab, font=fit(d, lab, "SemiBold", 30, 400), fill=GREY, anchor="mm")
    d.text((W / 2, 1693), STAGES[k][5], font=fit(d, STAGES[k][5], "SemiBold", 42, W - 240), fill=INK, anchor="mm")

# ---------- the two windows, Earth | Mars ----------
def windows(d, title=True):
    for (x0, x1), s1, s2, gc, name in ((PL, ESKY1, ESKY2, GROUND, "EARTH"), (PR, MSKY1, MSKY2, MGROUND, "MARS")):
        grad(d, x0, WY0, x1, PGY, s1, s2)
        d.rectangle([x0, PGY, x1, WY1], fill=gc)
        if title: tag(d, (x0 + x1) / 2, WY0 + 50, name, INK if name == "EARTH" else MDARK, 34)
def one_window(d, c1, c2):
    grad(d, 30, WY0, W - 30, WY1, c1, c2)
def mid(side): x0, x1 = (PL, PR)[side]; return (x0 + x1) / 2

def scale_box(d, x, kg, y=PGY):
    d.rounded_rectangle([x - 70, y - 20, x + 70, y + 4], radius=8, fill=(235, 238, 245), outline=GREY, width=3)
    tag(d, x, y + 36, f"{kg:.0f} kg", INK, 30, fill=(30, 36, 50))
    d.text((x, y + 36), f"{kg:.0f} kg", font=font("Bold", 30), fill=(140, 255, 160), anchor="mm")

DOTS = [(random.Random(i).random(), random.Random(i + 7).random()) for i in range(462)]
def air_dots(d, side, n, u):
    x0, x1 = (PL, PR)[side]
    for j, (a, b) in enumerate(DOTS[:n]):
        x = x0 + 25 + a * (x1 - x0 - 50); y = WY0 + 110 + ((b + u * 0.03 * (1 + j % 3)) % 1) * (PGY - WY0 - 140)
        dot(d, x, y, 7, (255, 255, 255))

def eiffel(d, x, y, h, col=(120, 110, 100)):
    """The Eiffel Tower, a simple silhouette h px tall standing on (x, y)."""
    w = h * 0.38
    d.polygon([(x - w / 2, y), (x - w * 0.08, y - h * 0.62), (x, y - h), (x + w * 0.08, y - h * 0.62), (x + w / 2, y), (x + w * 0.3, y),
               (x, y - h * 0.28), (x - w * 0.3, y)], fill=col)
    d.line([(x - w * 0.3, y - h * 0.3), (x + w * 0.3, y - h * 0.3)], fill=col, width=max(2, int(h / 40)))
def liberty(d, x, y, h, col=LIB):
    """The Statue of Liberty (statue only, base to torch), a simple silhouette h px tall standing on (x, y)."""
    s = h / 46.0
    d.polygon([(x - 6 * s, y), (x - 4.5 * s, y - 24 * s), (x - 3.5 * s, y - 32 * s), (x + 3.5 * s, y - 32 * s), (x + 4.5 * s, y - 24 * s), (x + 6 * s, y)], fill=col)
    dot(d, x, y - 35 * s, 3 * s, col)                                                           # head
    for a in range(-60, 61, 30):                                                                # the crown's rays
        r = math.radians(a - 90); d.line([(x, y - 36 * s), (x + 5 * s * math.cos(r), y - 36 * s + 5 * s * math.sin(r))], fill=col, width=max(2, int(s)))
    d.line([(x + 3 * s, y - 31 * s), (x + 5 * s, y - 42 * s)], fill=col, width=max(3, int(2 * s)))  # the raised arm
    d.polygon([(x + 3.6 * s, y - 42 * s), (x + 6.4 * s, y - 42 * s), (x + 5 * s, y - 46 * s)], fill=(255, 190, 60))  # the torch flame
def everest(d, xc, ybase, h, col, outline=None):
    d.polygon([(xc - h * 0.75, ybase), (xc, ybase - h), (xc + h * 0.75, ybase)], fill=col, outline=outline)
    d.polygon([(xc - h * 0.16, ybase - h * 0.78), (xc, ybase - h), (xc + h * 0.16, ybase - h * 0.78)], fill=(250, 250, 255))
def dome(d, xc, ytop, width, col, outline=None, lines_to=None, wd=3):
    """A round parachute seen from the side: a half-ellipse `width` wide, its top at ytop; lines down to lines_to=(x, y)."""
    h = width * 0.32
    d.chord([xc - width / 2, ytop, xc + width / 2, ytop + 2 * h], 180, 360, fill=col, outline=outline, width=wd)
    if lines_to:
        for k in range(5):
            xr = xc - width / 2 + k * width / 4
            d.line([(xr, ytop + h), lines_to], fill=(70, 70, 80), width=2)
    return ytop + h

def km_axis(d, side, top_km, y_top, y_bot, step):
    x0, x1 = (PL, PR)[side]
    for km in range(0, int(top_km) + 1, step):
        y = y_bot - (y_bot - y_top) * km / top_km
        d.line([(x0 + 8, y), (x0 + 26, y)], fill=INK, width=3)
        d.text((x0 + 34, y), f"{km} km", font=font("SemiBold", 24), fill=INK, anchor="lm")

def fall_scene(d, el, h1, tracks, t_span, open_line):
    """Both falls on one clock (sped up); the height to scale, the Eiffel Tower for size."""
    windows(d)
    yt, yb = WY0 + 140, PGY                                   # 4 km at yt, the ground at yb
    pxm = (yb - yt) / EXIT
    for side in (0, 1):
        km_axis(d, side, 4, yt, yb, 1)
        eiffel(d, mid(side) + 150, yb, 330 * pxm)
        d.text((mid(side) + 150, yb - 330 * pxm - 20), "Eiffel Tower", font=font("SemiBold", 22), fill=INK, anchor="mm")
        x0, x1 = (PL, PR)[side]
        if open_line:
            y1 = yb - OPEN * pxm
            for xx in range(int(x0) + 100, int(x1) - 10, 26): d.line([(xx, y1), (xx + 14, y1)], fill=INK, width=3)
            d.text((x1 - 16, y1 - 22), "open at 1 km", font=font("Bold", 24), fill=INK, anchor="rm")
        tr = tracks[side]
        tsim = max(0.0, (el - 0.8)) * t_span / 5.6
        j = min(len(tr) - 1, int(tsim / 0.05))
        t, h, v = tr[j]
        y = yb - h * pxm
        flyer(d, mid(side) - 20, y, 0.62, INK, wind=min(5, v / 40))
        done = j == len(tr) - 1
        if done and h1 == 0:                                   # the impact: a dust burst
            for k in range(9):
                a = math.pi * (k + 0.5) / 9; r = 50 + 10 * (k % 3)
                dot(d, mid(side) + r * math.cos(a) * 1.4, yb - r * math.sin(a) * 0.7, 16, (200, 170, 130) if side else (150, 130, 100))
        ty = min(y + 70, yb - 60) if not done else yb - 160
        tag(d, mid(side) - 20, ty, f"{v * KMH:.0f} km/h", BALL if side else INK, 34)
        d.text((mid(side) - 20, ty + 44), f"after {t:.0f} s", font=font("SemiBold", 26), fill=INK, anchor="mm")

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "gravity":
        windows(d)
        for side, g, kg_to in ((0, G_E, MASS), (1, G_M, FEEL)):
            x = mid(side) - 40
            kg = lerp(MASS, kg_to, smooth((el - 0.8) / 2.2))
            scale_box(d, x, kg)
            person(d, x, PGY - 20, 1.6)
            ball(d, x, PGY - 20 - 240, 13)
            u = smooth((el - 0.3) / 1.2)
            L = g * 36 * u
            if L > 30: arrow(d, x + 150, PGY - 420, x + 150, PGY - 420 + L, BLUE if side == 0 else MDARK, 12, 28)
            tag(d, x + 150, PGY - 460, f"{g:.2f} m/s²", BLUE if side == 0 else MDARK, 28)
        return
    if key == "air":
        if el < 3.2:                                          # the air: 77 times fewer molecules in the same box
            windows(d)
            air_dots(d, 0, 462, el); air_dots(d, 1, round(462 / THIN), el)
            tag(d, mid(0), PGY - 60, "1.225 kg/m³", INK, 30); tag(d, mid(1), PGY - 60, f"{RHO_M:.3f} kg/m³", MDARK, 30)
            return
        one_window(d, (16, 22, 52), ESKY2)                    # the camera grows: Earth's air up to 35 km, Everests to scale
        yb, yt = 1420, 560; top = 35.0; pxk = (yb - yt) / top
        d.rectangle([30, yb, W - 30, WY1], fill=GROUND)
        for km in range(0, 36, 5):
            y = yb - km * pxk; d.line([(40, y), (62, y)], fill=LIGHT if km > 15 else INK, width=3)
            d.text((70, y), f"{km} km", font=font("SemiBold", 26), fill=LIGHT if km > 15 else INK, anchor="lm")
        n = smooth((el - 3.4) / 2.0) * (H_EQ / (EVEREST))
        he = EVEREST / 1000 * pxk
        for j in range(4):
            if n <= j: break
            frac = min(1.0, n - j)
            base = yb - j * he
            img = Image.new("RGBA", (W, H_PX), (0, 0, 0, 0)); di = ImageDraw.Draw(img)
            everest(di, 380, base, he, (150, 140, 135, 255) if j == 0 else (150, 140, 135, 200), outline=(90, 80, 80, 255))
            clip = Image.new("L", (W, H_PX), 0); ImageDraw.Draw(clip).rectangle([0, base - he * frac, W, base], fill=255)
            d._image.paste(img, (0, 0), Image.composite(img.getchannel("A"), Image.new("L", (W, H_PX), 0), clip))
        tag(d, 380, yb - 40, f"Everest {EVEREST:,.0f} m", INK, 26)
        if el > 5.0:
            y = yb - H_EQ / 1000 * pxk
            for xx in range(60, W - 60, 30): d.line([(xx, y), (xx + 16, y)], fill=BALL, width=4)
            ball(d, 760, y, 16)
            tag(d, 760, y - 52, f"{H_EQ / 1e3:.0f} km: air as thin as on Mars", BALL, 30)
            tag(d, 760, y + 50, f"= {H_EQ / EVEREST:.1f} Everests up", INK, 28)
        return
    if key == "top":                                          # the top speeds as bars, to scale
        one_window(d, ESKY1, ESKY2)
        x0, xmax = 90, W - 120; vmax = 1100.0; s = (xmax - x0) / vmax
        u = smooth((el - 0.6) / 2.6)
        for j, (v, name, col, y) in enumerate(((VT_E * KMH, "Earth", INK, 760), (VT_M * KMH, "Mars", BALL, 1060))):
            vv = v * min(1.0, u * (1.0 if j else 5.0))
            d.rounded_rectangle([x0, y - 34, x0 + max(10, vv * s), y + 34], radius=16, fill=col if j else (60, 70, 100))
            flyer(d, x0 + max(10, vv * s) + 30, y - 110, 0.55, INK, wind=min(5, vv / 200))
            tag(d, x0, y + 80, f"{name}: {vv:,.0f} km/h", col, 34, "lm")
        xs = x0 + SOUND_M * KMH * s
        if u > 0.75:
            for yy in range(620, 1220, 28): d.line([(xs, yy), (xs, yy + 14)], fill=MDARK, width=4)
            tag(d, xs, 1250, f"sound on Mars: {SOUND_M * KMH:.0f} km/h", MDARK, 28)
        for v in (0, 250, 500, 750, 1000):
            d.line([(x0 + v * s, 1330), (x0 + v * s, 1348)], fill=INK, width=3)
            d.text((x0 + v * s, 1372), f"{v:,}", font=font("SemiBold", 24), fill=INK, anchor="mm")
        d.text((W / 2, 1420), "km/h", font=font("SemiBold", 26), fill=INK, anchor="mm")
        return
    if key == "jump":
        fall_scene(d, el, OPEN, (TR_E, TR_M), JUMP_E[0], True)
        return
    if key == "chute":                                        # the camera grows: the parachutes to scale with the Statue of Liberty
        one_window(d, ESKY1, ESKY2)
        yb = 1420; pxm = 14.0
        d.rectangle([30, yb, W - 30, WY1], fill=GROUND)
        u = smooth((el - 0.5) / 1.5); u2 = smooth((el - 2.6) / 1.6)
        xc = 640; ytop = 560
        liberty(d, 140, yb, LIBERTY * pxm)
        tag(d, 56, yb + 25, f"Statue of Liberty {LIBERTY:.0f} m", INK, 24, "lm")
        hang = (xc, 1300)
        if u2 > 0:                                            # Mars: 53 m
            wm = D_M * pxm * u2
            dome(d, xc, ytop, wm, BALL, lines_to=hang if u2 > 0.98 else None)
        if u > 0:
            dome(d, xc, ytop + (8 if u2 else 0), NASA_CHUTE * pxm * u, None, outline=MDARK, wd=4)   # NASA's Perseverance parachute, outline
            dome(d, xc, ytop + (8 if u2 else 0), D_E * pxm, CANOPY, outline=INK, lines_to=hang if not u2 else None)
        ball(d, hang[0], hang[1] + 10, 10); person(d, hang[0], hang[1] + 110, 0.55)
        tag(d, xc, ytop + D_E * pxm * 0.32 + 40, f"Earth {D_E:.0f} m", INK, 26)
        if u > 0.9: tag(d, xc + NASA_CHUTE * pxm / 2 + 30, ytop + 110, f"NASA's {NASA_CHUTE} m", MDARK, 26, "lm")
        if u2 > 0.98:
            y = ytop + D_M * pxm * 0.32 + 70
            arrow(d, xc - D_M * pxm / 2 + 30, y, xc + D_M * pxm / 2 - 10, y, INK, 4, 18); arrow(d, xc + D_M * pxm / 2 - 30, y, xc - D_M * pxm / 2 + 10, y, INK, 4, 18)
            tag(d, xc + 120, y + 48, f"Mars: {D_M:.0f} m", BALL, 34)
        return
    if key == "splat":
        fall_scene(d, el, 0.0, (TS_E, TS_M), SPLAT_E[0], False)
        return

def hook_scene(d, el):
    windows(d)
    for side in (0, 1):
        y = WY0 + 260 + (el * (60 if side == 0 else 140)) % 700
        flyer(d, mid(side), y, 0.75, INK, wind=4 if side else 2)

_bk = {}
def back():
    if "b" not in _bk: _bk["b"] = Image.new("RGB", (W, H_PX)); bg(ImageDraw.Draw(_bk["b"]))
    return _bk["b"]
def outside(two):
    key = "m2" if two else "m1"
    if key not in _bk:
        m = Image.new("L", (W, H_PX), 255); dm = ImageDraw.Draw(m)
        for x0, x1 in ((PL, PR) if two else ((30, W - 30),)): dm.rounded_rectangle([x0, WY0, x1, WY1], radius=40, fill=0)
        _bk[key] = m
    return _bk[key]
def two_windows(kind, k, el):
    if kind == "hook": return True
    key = STAGES[k][0]
    return key in ("gravity", "jump", "splat") or (key == "air" and el < 3.2)

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H_PX)); d = ImageDraw.Draw(im)
    bg(d)
    if kind == "hook":
        hook_scene(d, el)
        im.paste(back(), (0, 0), outside(True))
        for j, part in enumerate(["skydiving", "on Mars:", "what happens?"]):
            d.text((W / 2, 205 + j * 92), part, font=fit(d, part, "ExtraBold", 92, W - 70), fill=BALL if j == 2 else INK, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        im.paste(back(), (0, 0), outside(two_windows(kind, k, el)))   # nothing spills out of the windows
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2: card(d, k)
    else:
        ground(d, 1400); person(d, W / 2, 1400, 1.8); ball(d, W / 2, 1400 - 270, 15)
        dome(d, W / 2, 900, 520, BALL, lines_to=(W / 2, 1400 - 200))
        for j, part in enumerate(["less than half the gravity,", "3× the crash", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 76, W - 80), fill=BALL if j == 1 else INK, anchor="mm")
        d.rounded_rectangle([90, 450, W - 90, 870], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 505), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("you + suit and rig: 90 kg, falling belly-down", "a round parachute, landing at 18 km/h",
                               "out at 4,000 m, parachute open at 1,000 m", "average Mars air (NASA): 6.4 mbar, 0.016 kg/m³",
                               "Earth: the standard atmosphere, sea level")):
            d.text((140, 575 + j * 62), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=INK, anchor="mm")
    d.text((W / 2, 1855), ASSUME, font=fit(d, ASSUME, "Medium", 28, W - 60), fill=(30, 40, 30), anchor="mm")
    im.save(f"{D}/f/{i:05d}.jpg", quality=90)

TR_E, TR_M = track(G_E, rho_earth), track(G_M, rho_mars)
TS_E, TS_M = track(G_E, rho_earth, h1=0.0), track(G_M, rho_mars, h1=0.0)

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
        extra = {"hook": 0.6, "s0": 0.6, "s1": 1.2, "s2": 0.8, "s3": 1.0, "s4": 1.0, "s5": 1.2}.get(key, 0.35)   # time to see the numbers land
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    # one sound effect per step: whooshes and thuds only (mix.py refuses anything tonal)
    FX = {"gravity": ("hit", 1.0), "air": ("wind", 0.4), "top": ("wind", 0.8), "jump": ("wind", 0.8), "chute": ("wind", 2.6), "splat": ("hit", 0.8 + SPLAT_M[0] / SPLAT_E[0] * 5.6)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, os.environ.get("MUSIC", f"{D}/m749.mp3"), total, f"{D}/whatif_skydive_mars.mp4", FPS)
    srt(subs, f"{D}/whatif_skydive_mars.srt")
    print("total", round(total, 1))
