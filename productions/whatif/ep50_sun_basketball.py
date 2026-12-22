"""What If 50 (22 Dec): "What if the Sun were the size of a basketball -- where would the nearest star be?" An NBA ball is
23.85 cm across (29.5 in round); the Sun is 1,391,400 km (NASA): everything shrinks 5.8 billion times (1 mm = 5,834 km).
Put the ball under one basket in Madison Square Garden, New York. Earth is a 2.2 mm grain 25.6 m away: almost the whole
NBA court (28.65 m). Jupiter is a 24.0 mm coin, a US quarter (24.26 mm), 133 m away: 4.7 courts. Neptune, the last
planet, is 8.4 mm across and 774 m away: 64 m past the Empire State Building (710 m from the Garden). The whole Solar
System is a short walk in Midtown. The twist: the nearest star, Proxima Centauri (4.2465 ly, ESO), is a 3.7 cm ball,
smaller than a ping-pong ball, 6,887 km away: the Colosseum in Rome (6,887 km from the Garden), across the Atlantic,
8,898 times farther than Neptune, with no other star in between.
Not What If 34 (the Sun as a 1.5 cm marble, Proxima 433 km straight up) and not What If 18 (flying there): a bigger
ball in one real city, and the shock is that the next star is on another continent.
Every number two ways in physics_sun_basketball.py (NBA ball + NASA radius | FIBA ball + the Sun's angular size, Gaia
parallax, haversine | Vincenty). The camera grows: one court, five courts, Midtown with the Empire State Building, then
the curve of the Earth from New York to Rome. Earlier answers stay as small chips under the title; light sky and green;
the red ball is the Sun.
Hook (5 candidates, picked the first: short, an everyday thing against the biggest scale, a question that needs the end):
  1 "What if the Sun were a basketball? Where would the nearest star be?"   <- picked (also the YouTube title)
  2 "Shrink the Sun to a basketball. Now find the next star."
  3 "The Sun is a basketball in New York. Guess where the next star is."
  4 "If the Sun were a basketball, Earth would be a grain of sand. And the nearest star?"
  5 "A basketball Sun in Madison Square Garden: how far to the next star?"
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep50_sun_basketball.py"""
import json, math, os, re, subprocess, sys, urllib.request
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY, with_subscribe, draw_subscribe  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_sun_basketball import (BALL_D, SCALE, KM_PER_MM, M_EARTH_D, M_EARTH, M_JUP_D, M_JUP, M_NEP_D, M_NEP, M_PROX_D,
                                    M_PROX, D_ESB, D_ROME, RATIO, COURT, QUARTER, PINGPONG, PROX_LY, check)

D = "/tmp/claude-0/whatif50"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
WOOD, WOOD_D, SEAM, EARTHC, JUPC, NEPC, PROXC = (222, 178, 120), (196, 150, 96), (90, 30, 20), (60, 130, 230), (214, 170, 120), (90, 140, 240), (200, 60, 50)
BLDG, BLDG_D, SEA, LAND = (150, 160, 180), (110, 120, 140), (70, 140, 210), (110, 175, 95)
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area

check()                                  # both methods agree (asserts)

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("sun", f"{BALL_D / 10:.1f} cm", "the Sun, shrunk to a basketball",
     "Shrink the Sun to a basketball, under one basket in Madison Square Garden. Everything is now almost six billion times smaller.",
     ((f"{BALL_D / 10:.1f} cm", "NBA ball"), (f"1 : {SCALE / 1e9:.1f} bn", "the scale")), f"1 mm on the model = {KM_PER_MM:,.0f} km", f"Sun: {BALL_D / 10:.0f} cm"),
    ("earth", f"{M_EARTH:.1f} m", "the Earth: a 2 mm grain",
     "The Earth: a grain of two millimetres, twenty-six metres away. Almost the whole court.",
     ((f"{M_EARTH_D:.1f} mm", "the Earth"), (f"{M_EARTH:.1f} m", "from the ball")), f"an NBA court is {COURT} m long", f"Earth: {M_EARTH:.0f} m"),
    ("jupiter", f"{M_JUP:.0f} m", "Jupiter: a coin",
     "Jupiter, the biggest planet, is the size of a quarter, a hundred and thirty-three metres away. Almost five courts.",
     ((f"{M_JUP_D:.1f} mm", "Jupiter"), (f"{QUARTER} mm", "a US quarter")), f"{M_JUP / COURT:.1f} basketball courts away", f"Jupiter: {M_JUP:.0f} m"),
    ("neptune", f"{M_NEP:.0f} m", "Neptune, the last planet",
     "Neptune, the last planet: seven hundred and seventy-four metres. Just past the Empire State Building. The whole Solar System: a short walk.",
     ((f"{D_ESB:.0f} m", "to the Empire State"), (f"{M_NEP:.0f} m", "to Neptune")), f"Neptune itself: {M_NEP_D:.1f} mm across", f"Neptune: {M_NEP:.0f} m"),
    ("proxima", f"{M_PROX:,.0f} km", "the nearest star",
     "And the nearest star? Proxima Centauri: a ball smaller than a ping-pong ball, almost six thousand nine hundred kilometres away. In Rome. At the Colosseum.",
     ((f"{M_PROX:,.0f} km", "Proxima, shrunk"), (f"{D_ROME:,.0f} km", "New York → Colosseum")), f"Proxima {M_PROX_D / 10:.1f} cm · ping-pong ball {PINGPONG / 10:.0f} cm", f"Proxima: Rome"),
    ("twist", f"{RATIO:,.0f}×", "farther than Neptune",
     "And in between: no other star. Nine thousand times farther than Neptune. Our Solar System is a walk in New York. The next star is across the ocean.",
     ((f"{M_NEP / 1000:.2f} km", "all the planets"), (f"{M_PROX:,.0f} km", "the next star")), "the Atlantic, and no other star", None),
]
HOOK = "What if the Sun were a basketball? Where would the nearest star be?"
OUTRO = with_subscribe("Assumptions: average distances, and the planets lined up. Which what if next?")
ASSUME = f"thought experiment · NBA ball {BALL_D / 10:.1f} cm · mean distances (NASA, IAU) · Proxima {PROX_LY} ly (ESO) · lined up"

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

def bball(d, x, y, r, spin=0.0):
    """The Sun as a basketball: the red ball with its seams."""
    if r < 5: dot(d, x, y, max(2, r), BALL); return
    dot(d, x, y, r, BALL)
    d.ellipse([x - r * 0.55, y - r * 0.62, x - r * 0.18, y - r * 0.25], fill=(255, 160, 135))
    w = max(1, int(r * 0.07))
    d.line([(x - r, y), (x + r, y)], fill=SEAM, width=w)
    ox = r * 0.35 * math.sin(spin)
    d.line([(x + ox, y - r), (x + ox, y + r)], fill=SEAM, width=w)
    d.arc([x - r * 1.55, y - r, x - r * 0.45, y + r], -60, 60, fill=SEAM, width=w)
    d.arc([x + r * 0.45, y - r, x + r * 1.55, y + r], 120, 240, fill=SEAM, width=w)
    d.ellipse([x - r, y - r, x + r, y + r], outline=SEAM, width=w)

def court(d, x0, yc, L, lines=True):
    """An NBA court from above, length L px (28.65 m x 15.24 m), left end at x0, centred on yc."""
    s = L / 28.65; hw = 15.24 / 2 * s
    d.rectangle([x0, yc - hw, x0 + L, yc + hw], fill=WOOD, outline=(255, 255, 255), width=max(1, int(s * 0.12)))
    if not lines or L < 120: return
    lw = max(1, int(s * 0.08)); wcol = (255, 255, 255)
    d.line([(x0 + L / 2, yc - hw), (x0 + L / 2, yc + hw)], fill=wcol, width=lw)
    r = 1.83 * s; d.ellipse([x0 + L / 2 - r, yc - r, x0 + L / 2 + r, yc + r], outline=wcol, width=lw)
    for end, sg in ((x0, 1), (x0 + L, -1)):
        kx = end + sg * 5.79 * s; kw = 2.44 * s
        d.rectangle([min(end, kx), yc - kw, max(end, kx), yc + kw], fill=WOOD_D, outline=wcol, width=lw)
        rr = 7.24 * s; hx = end + sg * 1.6 * s
        a0, a1 = (-78, 78) if sg == 1 else (102, 258)
        d.arc([hx - rr, yc - rr, hx + rr, yc + rr], a0, a1, fill=wcol, width=lw)
        d.line([(end, yc - 6.7 * s), (end + sg * 4.3 * s, yc - 6.7 * s)], fill=wcol, width=lw)
        d.line([(end, yc + 6.7 * s), (end + sg * 4.3 * s, yc + 6.7 * s)], fill=wcol, width=lw)
        d.ellipse([hx - 0.23 * s, yc - 0.23 * s, hx + 0.23 * s, yc + 0.23 * s], outline=BALL, width=max(1, lw))

def callout(d, x, y, cx, cy, r, draw_fn, txt, col=INK):
    """A magnifying bubble at (cx, cy) radius r pointing to (x, y)."""
    d.line([(x, y), (cx, cy + (r if cy < y else -r))], fill=GREY, width=3)
    dot(d, cx, cy, r + 6, GREY); dot(d, cx, cy, r, (255, 255, 255))
    draw_fn(d, cx, cy, r)
    tag(d, cx, cy + r + 40 if cy > y else cy - r - 40, txt, col, 28, "mm")

def empire(d, x, yb, ppm):
    """The Empire State Building from the side: setbacks to the roof (381 m), mast to the tip (443 m)."""
    parts = [(0, 6, 0.5 * 130), (6, 25, 0.5 * 58), (25, 320, 0.5 * 40), (320, 361, 0.5 * 25), (361, 381, 0.5 * 12)]
    for a, b, hw in parts: d.rectangle([x - hw * ppm, yb - b * ppm, x + hw * ppm, yb - a * ppm], fill=BLDG_D)
    d.line([(x, yb - 381 * ppm), (x, yb - 443 * ppm)], fill=BLDG_D, width=max(2, int(3 * ppm)))

def garden(d, x, yb, ppm):
    """Madison Square Garden: a round drum (about 130 m across, 46 m tall)."""
    hw, h = 65 * ppm, 46 * ppm
    d.rounded_rectangle([x - hw, yb - h, x + hw, yb], radius=int(h * 0.3), fill=(190, 195, 205))
    for j in range(1, 6): d.line([(x - hw + j * hw / 3, yb - h), (x - hw + j * hw / 3, yb)], fill=(165, 170, 182), width=2)

SKYLINE = [(-40, 34, 120), (190, 40, 150), (260, 30, 95), (330, 50, 210), (420, 36, 140), (480, 44, 260), (550, 30, 120),
           (610, 40, 180)]

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "sun":
        ground(d)
        L = 900; x0 = 90; yc = 900
        court(d, x0, yc, L)
        s = L / 28.65
        r = max(6, BALL_D / 1000 / 2 * s)
        u = smooth((el - 0.3) / 1.4)
        R = lerp(220, r, u)                                  # the Sun shrinks to the ball
        bx = lerp(W / 2, x0 + 1.6 * s, u); by = lerp(800, yc, u)
        if u < 0.98:
            dot(d, bx, by, R * 1.25, (255, 225, 120)); dot(d, bx, by, R, (255, 196, 60))
        bball(d, bx, by, max(R * 0.55, r) if u < 0.98 else r, el * 2)
        if u > 0.95:
            callout(d, x0 + 1.6 * s, yc, 300, 640, 110, lambda dd, cx, cy, rr: bball(dd, cx, cy, rr * 0.75, el * 2), "the Sun: 23.9 cm", BALL)
            tag(d, x0 + L / 2, yc + 15.24 / 2 * s + 50, f"NBA court: {COURT} m", INK, 30, "mm")
    elif key == "earth":
        ground(d)
        L = 900; x0 = 90; yc = 900; s = L / 28.65
        court(d, x0, yc, L)
        sx = x0 + 1.6 * s
        bball(d, sx, yc, 6)
        u = smooth((el - 0.4) / 1.8)
        ex = sx + M_EARTH * s * u
        dashed(d, (sx, yc + 60), (ex, yc + 60), INK, 3)
        dot(d, ex, yc, 4, EARTHC)
        tag(d, (sx + ex) / 2, yc + 100, f"{M_EARTH * u:.1f} m", INK, 32, "mm")
        if u > 0.95:
            callout(d, ex, yc, 760, 640, 110, lambda dd, cx, cy, rr: (dot(dd, cx, cy, rr * M_EARTH_D / 24, EARTHC),
                    dd.line([(cx - rr * 0.8, cy + rr * 0.55), (cx + rr * 0.8, cy + rr * 0.55)], fill=INK, width=3),
                    dd.text((cx, cy + rr * 0.75), "1 cm", font=font("Bold", 22), fill=INK, anchor="mm")), "Earth: 2.2 mm", EARTHC)
            callout(d, sx, yc, 260, 640, 80, lambda dd, cx, cy, rr: bball(dd, cx, cy, rr * 0.8, el), "the Sun", BALL)
    elif key == "jupiter":
        ground(d)
        L = 186; x0 = 70; yc = 900; s = L / 28.65
        for j in range(5): court(d, x0 + j * L, yc, L, lines=False)
        for j in range(5):
            c = x0 + j * L; d.line([(c + L / 2, yc - 15.24 / 2 * s), (c + L / 2, yc + 15.24 / 2 * s)], fill=(255, 255, 255), width=2)
        sx = x0 + 1.6 * s
        bball(d, sx, yc, 5); dot(d, sx + M_EARTH * s, yc, 3, EARTHC)
        u = smooth((el - 0.4) / 2.0)
        jx = sx + M_JUP * s * u
        dashed(d, (sx, yc + 80), (jx, yc + 80), INK, 3)
        tag(d, max(200, (sx + jx) / 2), yc + 120, f"{M_JUP * u:.0f} m", INK, 32, "mm")
        dot(d, jx, yc, 5, JUPC)
        for j in range(5): label(d, x0 + j * L + L / 2, yc - 15.24 / 2 * s - 26, str(j + 1), GREY, 26, "mm")
        if u > 0.95:
            def jup(dd, cx, cy, rr):
                dot(dd, cx, cy, rr * 0.78, (210, 212, 220)); dd.ellipse([cx - rr * 0.78, cy - rr * 0.78, cx + rr * 0.78, cy + rr * 0.78], outline=GREY, width=3)
                dot(dd, cx, cy, rr * 0.77 * M_JUP_D / QUARTER, JUPC)
                for b in (-0.3, 0.05, 0.35): dd.line([(cx - rr * 0.7, cy + b * rr), (cx + rr * 0.7, cy + b * rr)], fill=(170, 120, 80), width=6)
            callout(d, jx, yc, 760, 640, 110, jup, "Jupiter ≈ a quarter", INK)
            label(d, 300, 640, "courts in a row", GREY, 30, "mm", "SemiBold")
    elif key == "neptune":
        ground(d)
        x0 = 100; ppm = 0.94 * 1.125
        for dx, hw, h in SKYLINE:
            d.rectangle([x0 + dx * ppm * 1.1 - hw, GY - h * ppm, x0 + dx * ppm * 1.1 + hw, GY], fill=BLDG)
        garden(d, x0, GY, ppm)
        ex = x0 + D_ESB * ppm
        empire(d, ex, GY, ppm)
        bball(d, x0, GY - 46 * ppm - 14, 10)
        u = smooth((el - 0.4) / 2.2)
        nx = x0 + M_NEP * ppm * u
        dot(d, nx, GY - 40, 11, (255, 255, 255)); dot(d, nx, GY - 40, 7, NEPC)
        dashed(d, (x0, GY + 60), (nx, GY + 60), (255, 255, 255), 4)
        tag(d, max(220, (x0 + nx) / 2), GY + 110, f"{M_NEP * u:.0f} m", INK, 34, "mm")
        tag(d, ex, GY - 443 * ppm - 40, "Empire State", INK, 28, "mm")
        tag(d, x0 + 10, GY - 150, "the Garden", INK, 26, "mm")
        if u > 0.95:
            tag(d, nx - 20, GY - 90, "Neptune", NEPC, 28, "mm")
            tag(d, (x0 + nx) / 2, 620, "every planet fits in here", BALL, 34, "mm")
    elif key == "proxima":
        # the curve of the Earth from New York to Rome: 62 degrees of arc
        ang = D_ROME / 40_030 * 2 * math.pi
        R = 440 / math.sin(ang / 2); cx, cy = W / 2, 1180 + R * math.cos(ang / 2) - 0
        top = cy - R
        d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=SEA)
        def pt(a, rr=R): return (cx + rr * math.sin(a), cy - rr * math.cos(a))
        for a0, a1 in ((-ang / 2 - 0.25, -ang / 2 + 0.11), (ang / 2 - 0.09, ang / 2 + 0.25)):   # America, Europe
            pts = [pt(a0 + (a1 - a0) * i / 30) for i in range(31)] + [pt(a1 + (a0 - a1) * i / 30, R - 260) for i in range(31)]
            d.polygon(pts, fill=LAND)
        d.rectangle([0, 1380, W, H_PX], fill=SEA)
        label(d, W / 2, top + 70, "the Atlantic", (230, 240, 255), 38, "mm", "SemiBold")
        ny, rome = pt(-ang / 2 + 0.03), pt(ang / 2 - 0.03)
        u = smooth((el - 0.4) / 2.6)
        arc = [pt(-ang / 2 + 0.03 + (ang - 0.06) * i / 60, R + 40 + 120 * math.sin(math.pi * i / 60)) for i in range(int(60 * u) + 1)]
        for a, b in zip(arc[::2], arc[1::2]): d.line([a, b], fill=INK, width=4)
        bball(d, ny[0], ny[1] - 14, 12, el)
        tag(d, ny[0] + 10, ny[1] + 60, "New York", INK, 30, "mm")
        tag(d, ny[0] + 40, ny[1] - 70, "Sun + all planets", BALL, 26, "mm")
        if u > 0.97:
            dot(d, rome[0], rome[1] - 10, 8, PROXC)
            tag(d, rome[0] - 20, rome[1] + 60, "Rome", INK, 30, "mm")
            tag(d, rome[0] - 60, rome[1] - 70, "Proxima: 3.7 cm", PROXC, 26, "mm")
            mx, my = arc[len(arc) // 2]
            tag(d, mx, my - 50, f"{M_PROX:,.0f} km", INK, 36, "mm")
    elif key == "twist":
        ground(d)
        x0, wbar = 110, 860
        for yy, val, nm, col in ((700, M_NEP / 1000, "Sun → Neptune: every planet", NEPC), (900, M_PROX, "Sun → nearest star", BALL)):
            label(d, x0, yy - 52, nm, col, 32, "lm", "SemiBold")
            d.rounded_rectangle([x0, yy - 24, x0 + wbar, yy + 24], radius=10, fill=(215, 222, 235))
            w = wbar * val / M_PROX * (smooth((el - 0.4) / 2.0) if col == BALL else 1)
            d.rounded_rectangle([x0, yy - 24, x0 + max(3, w), yy + 24], radius=10, fill=col)
        tag(d, x0 + 160, 760, f"{M_NEP / 1000:.2f} km: too thin to see", NEPC, 28, "lm")
        if el > 2.4: tag(d, x0 + wbar - 10, 960, f"{M_PROX:,.0f} km", BALL, 32, "rm")
        if el > 3.0:
            label(d, W / 2, 1130, f"{RATIO:,.0f}× farther", INK, 64, "mm", "ExtraBold")
            label(d, W / 2, 1210, "and not one star in between", GREY, 36, "mm", "SemiBold")

def hook_scene(d, el):
    ground(d)
    L = 900; x0 = 90; yc = 1000; s = L / 28.65
    court(d, x0, yc, L)
    bball(d, 300, 760, 120, el * 2)
    u = smooth((el - 1.0) / 1.0)
    if u > 0:
        sx, sy = 860, 680
        pts = [(sx + 40 * u * math.cos(math.pi / 2 + j * math.pi / 5) * (1 if j % 2 == 0 else 0.45),
                sy - 40 * u * math.sin(math.pi / 2 + j * math.pi / 5) * (1 if j % 2 == 0 else 0.45)) for j in range(10)]
        d.polygon(pts, fill=(255, 210, 70))
        label(d, sx, sy + 80, "?", INK, int(20 + 60 * u), "mm", "ExtraBold")

def outro_scene(d, el):
    ground(d)
    bball(d, 300, GY - 90, 90, el * 2)
    dot(d, 820, GY - 60, 16, PROXC)
    label(d, 300, GY + 60, "New York", INK, 32, "mm", "Bold"); label(d, 820, GY + 60, "Rome", INK, 32, "mm", "Bold")
    dashed(d, (410, GY - 70), (790, GY - 62), GREY, 3)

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
        for j, part in enumerate(["the Sun as", "a basketball?"]):
            d.text((W / 2, 260 + j * 130), part, font=fit(d, part, "ExtraBold", 120, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, 520), "where is the nearest star?", font=font("SemiBold", 46), fill=GREY, anchor="mm")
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
        for j, part in enumerate(["Sun: a basketball", "next star: Rome", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 76, W - 80), fill=BALL if j == 1 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 1060], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate((f"NBA ball 29.5 in round: {BALL_D / 10:.2f} cm (FIBA 74.9–78 cm)",
                               "Sun 1,391,400 km (NASA): 1 : 5.8 billion",
                               "mean orbits (NASA, IAU), planets lined up",
                               f"Proxima {PROX_LY} light-years (ESO, Gaia)",
                               f"New York (the Garden) → Colosseum: {D_ROME:,.0f} km",
                               "every number worked out two ways")):
            d.text((140, 590 + j * 56), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
        draw_subscribe(d, W, 1000, font)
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
        extra = {"s3": 0.6, "s4": 0.8, "s5": 0.8}.get(key, 0.4)   # time to see the numbers land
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
    FX = {"sun": ("wind", 0.4), "earth": ("wind", 0.4), "jupiter": ("wind", 0.4), "neptune": ("wind", 0.4),
          "proxima": ("wind", 0.4), "twist": ("hit", 3.0)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_sun_basketball.mp4", FPS)
    srt(subs, f"{D}/whatif_sun_basketball.srt")
    print("total", round(total, 1))
