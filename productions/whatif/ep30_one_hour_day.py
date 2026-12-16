"""What If 30 (16 Dec): "What if a day on Earth lasted only one hour?" Not the stop of What If 5 (Earth stops for one
second: wind, spin energy, leap second): here the Earth keeps turning, faster and faster, and we read a bathroom scale at
the equator. The spin pulls you outward with omega^2 R; it grows with the SQUARE of the spin. A 70 kg person today reads
0.24 kg less (0.35%); a 6-hour day: 3.9 kg less; a 2-hour day: half (jump 50 cm -> 99 cm); at 84 min 29 s the ground
moves at orbit speed (28,459 km/h, the ISS ~28,000 km/h) and you float; at one hour the ground runs 40,075 km/h, the
spin pulls 19.4 m/s^2 against 9.8 of gravity, so you fall UP at 9.6 m/s^2 (0.98 g), and the ground moves at 99.5% of
escape speed: let go and you fly out to 739,000 km, 1.9 x the Moon's distance. Every number two ways in physics_hour.py.
The camera grows: a person on a scale under a racing Sun, the globe with the ISS orbit to scale, the arrows of gravity and
spin, then the Moon's orbit to scale with your flight. Earlier answers stay as small chips under the title; light sky and
green; the red ball is you."""
import math, os, random, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_hour import R, GM, T_SID, MOON_A, MASS, JUMP, ISS_ALT, V_ESC, v, pull, g, t_float, scale, jump, apo
D = "/tmp/claude-0/whatif30"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, SPACE, SUNC = (90, 95, 110), (250, 250, 252), (14, 18, 40), (255, 205, 70)
EARTHC, LAND, MOONC, ISSC, BLUE = (60, 120, 220), (90, 170, 90), (200, 200, 210), (190, 230, 255), (40, 110, 230)
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area
WY0, WY1 = 470, 1470                    # the dark space window

TF = t_float(); G0 = g(); H1 = 3600.0
KG = {k: scale(T) for k, T in (("today", T_SID), ("6h", 6 * H1), ("2h", 2 * H1), ("float", TF), ("1h", H1))}
NET_UP = pull(H1) - G0; APO_KM = apo(H1) / 1e3
def kmh(T): return v(T) * 3.6
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("today", f"{kmh(T_SID):,.0f} km/h", "the ground at the equator, today",
     "Today, the ground at the equator moves at sixteen hundred and seventy-four kilometres an hour. That spin makes you a tiny bit lighter: two hundred and forty grams. A glass of water.",
     ((f"{v(T_SID):.0f} m/s", "ground speed"), (f"−{round((MASS - KG['today']) * 1000, -1):.0f} g", "on a 70 kg person")), "the spin pulls you outward, just a little", "24 h: −240 g"),
    ("6h", "6-hour day", f"{MASS - KG['6h']:.1f} kg lighter",
     "Make the day six hours. The spin is four times faster, but you feel it sixteen times more: almost four kilos lighter.",
     ((f"{kmh(6 * H1):,.0f} km/h", "ground speed"), (f"{KG['6h']:.1f} kg", "on the scale")), "4× faster spin = 16× the pull", "6 h: −3.9 kg"),
    ("2h", "2-hour day", "you weigh half",
     "A two-hour day: twenty thousand kilometres an hour. Now you weigh half. Your jump goes twice as high.",
     ((f"{kmh(2 * H1):,.0f} km/h", "ground speed"), (f"{KG['2h']:.1f} kg", "on the scale")), f"your jump: {JUMP * 100:.0f} cm → {jump(2 * H1) * 100:.0f} cm", "2 h: half"),
    ("float", f"{TF // 60:.0f} minutes", "you weigh nothing",
     "At eighty-four minutes, the ground moves as fast as the Space Station. You weigh nothing. You float, standing at the equator.",
     ((f"{kmh(TF):,.0f} km/h", "the ground"), ("≈ 28,000 km/h", "the Space Station")), f"a day of {TF // 60:.0f} min {TF % 60:.0f} s: you're in orbit", "84 min: float"),
    ("1h", "1-hour day", "you fall UP",
     "And at one hour? Forty thousand kilometres an hour. The spin pulls twice as hard as gravity. You fall up, as hard as you fall down today.",
     ((f"{G0:.1f} m/s²", "gravity pulls in"), (f"{pull(H1):.1f} m/s²", "spin pulls out")), f"net: {NET_UP:.1f} m/s² UP ({NET_UP / G0:.2f} g)", "1 h: fall up"),
    ("fly", f"{round(APO_KM, -3):,.0f} km", "where the spin throws you",
     "Let go, and the spin flings you out into space, almost twice as far as the Moon. And the ground under you? It flies apart too.",
     ((f"{v(H1):,.0f} m/s", "the ground"), (f"{V_ESC:,.0f} m/s", "escape speed")), f"the ground moves at {v(H1) / V_ESC:.1%} of escape speed", None),
]
HOOK = "What if a day on Earth lasted only one hour?"
OUTRO = "Assumptions: a round Earth that stays in one piece, which it really would not, no air, and you on the equator. Which what if next?"
ASSUME = "thought experiment · round, rigid Earth · no air · you on the equator · 70 kg"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)

STARS = [(random.Random(i).randrange(50, W - 50), random.Random(i + 1).randrange(WY0 + 20, WY1 - 20), random.Random(i + 2).choice((2, 3, 4)),
          random.Random(i + 3).randrange(110, 220)) for i in range(160)]
def bg(d):
    for y in range(0, H_PX, 4):
        a = y / H_PX; d.rectangle([0, y, W, y + 4], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
def space(d):
    d.rounded_rectangle([30, WY0, W - 30, WY1], radius=40, fill=SPACE)
    for x, y, s_, c in STARS: d.ellipse([x - s_ / 2, y - s_ / 2, x + s_ / 2, y + s_ / 2], fill=(c, c, min(255, c + 20)))
def ground(d, y=GY): d.rectangle([0, y, W, H_PX], fill=GROUND)
def dot(d, x, y, r, col): d.ellipse([x - r, y - r, x + r, y + r], fill=col)
def ball(d, x, y, r):
    dot(d, x, y, r, BALL)
    if r > 8: d.ellipse([x - r * 0.55, y - r * 0.6, x - r * 0.15, y - r * 0.2], fill=(255, 170, 150))
def label(d, x, y, txt, col, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)
def glow(d, x, y, r, col, back=SPACE):
    for k in range(4, 0, -1):
        c = tuple(int(col[j] * (0.2 + 0.15 * (4 - k)) + back[j] * (0.8 - 0.15 * (4 - k))) for j in range(3)) if k > 1 else col
        dot(d, x, y, r * (1 + 0.35 * (k - 1)), c)
LANDS = [(-0.3, 0.2, 0.33), (0.9, -0.35, 0.3), (2.2, 0.3, 0.36), (3.4, -0.1, 0.28), (4.5, 0.45, 0.24), (5.4, -0.4, 0.22)]
def earth(d, x, y, r, rot=0.0):
    """A globe seen from the side, its land turning with `rot` (radians), so you can see it spin."""
    dot(d, x, y, r, EARTHC)
    for lon, lat, rr in LANDS:
        a = lon + rot; c = math.cos(a)
        if c <= 0.05: continue
        px = x + r * math.sin(a) * math.cos(lat); py = y - r * math.sin(lat); w = rr * r * max(0.25, c); h = rr * r * 0.8
        d.ellipse([px - w, py - h, px + w, py + h], fill=LAND)
    d.arc([x - r, y - r, x + r, y + r], 0, 360, fill=(40, 90, 180), width=max(1, int(r / 40)))
def pole(d, x, y, r, rot=0.0):
    """The Earth seen from above the North Pole: its rim is the equator; the land turns with `rot` (radians)."""
    dot(d, x, y, r, EARTHC)
    for lon, lat, rr in LANDS:
        a = lon + rot; rad = r * (0.55 + 0.3 * math.sin(lon * 1.7))
        dot(d, x + rad * math.cos(a), y + rad * math.sin(a), rr * r * 0.6, LAND)
    dot(d, x, y, r * 0.16, (235, 242, 250))                # the polar ice
    d.ellipse([x - r, y - r, x + r, y + r], outline=(255, 255, 255), width=3)
def person(d, x, y, s=1.0, col=INK, arms_up=False):
    w = lambda k: max(2, int(k * s))
    dot(d, x, y - 150 * s, 26 * s, col)
    d.line([(x, y - 124 * s), (x, y - 50 * s)], fill=col, width=w(10))
    d.line([(x, y - 50 * s), (x - 26 * s, y)], fill=col, width=w(10)); d.line([(x, y - 50 * s), (x + 26 * s, y)], fill=col, width=w(10))
    ay, ax_ = (-165, 62) if arms_up else (-70, 38)          # arms up and wide when you lift off
    d.line([(x, y - 110 * s), (x - ax_ * s, y + ay * s)], fill=col, width=w(9)); d.line([(x, y - 110 * s), (x + ax_ * s, y + ay * s)], fill=col, width=w(9))
def arrow(d, x0, y0, x1, y1, col, width=10, head=26):
    d.line([(x0, y0), (x1, y1)], fill=col, width=width)
    a = math.atan2(y1 - y0, x1 - x0)
    d.polygon([(x1, y1), (x1 - head * math.cos(a - 0.45), y1 - head * math.sin(a - 0.45)), (x1 - head * math.cos(a + 0.45), y1 - head * math.sin(a + 0.45))], fill=col)
def tag(d, x, y, txt, col=INK, size=30, anchor="mm", fill=(255, 255, 255)):
    tw = d.textlength(txt, font=font("Bold", size))
    ax = {"mm": x - tw / 2, "lm": x, "rm": x - tw}[anchor]
    d.rounded_rectangle([ax - 12, y - size * 0.75, ax + tw + 12, y + size * 0.75], radius=12, fill=fill)
    d.text((ax, y), txt, font=font("Bold", size), fill=col, anchor="lm")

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

# ---------- the ground view: you on a bathroom scale at the equator, the Sun racing over, a small globe and a day clock ----------
PX_M = 200                               # px per metre on the ground: you are 1.75 m = 350 px
PX0 = 560                                # where you stand
def day_clock(d, x, y, txt, rot):
    earth(d, x, y, 62, rot)
    arrow(d, x - 30, y - 92, x + 34, y - 92, INK, 5, 16)
    tag(d, x, y + 100, txt, INK, 30)
def sun_in_sky(d, ang):
    """The Sun on its arc over the ground; ang 0 = rising on the left, pi = setting on the right."""
    ang %= 2 * math.pi
    if ang > math.pi: return                             # night: below the ground
    cx, cy, rx, ry = 660, GY, 300, 600
    x, y = cx - rx * math.cos(ang), cy - ry * math.sin(ang)
    glow(d, x, y, 44, SUNC, SKY2)
def scale_box(d, x, kg, col=INK):
    d.rounded_rectangle([x - 95, GY - 26, x + 95, GY + 4], radius=10, fill=(235, 238, 245), outline=GREY, width=3)
    d.rounded_rectangle([x - 150, GY + 34, x + 150, GY + 104], radius=16, fill=(30, 36, 50))
    txt = f"{kg:.2f} kg" if kg < 10 else f"{kg:.1f} kg"
    d.text((x, GY + 69), txt, font=fit(d, txt, "ExtraBold", 50, 280), fill=(140, 255, 160) if kg > 0.005 else BALL, anchor="mm")

def ground_view(d, k, el, kg_from, kg_to, day_txt, sun_speed, lift=0.0, show_jump=False):
    ground(d)
    sun_in_sky(d, 0.9 + el * sun_speed)
    day_clock(d, 170, 640, day_txt, el * sun_speed)
    kg = lerp(kg_from, kg_to, smooth((el - 0.6) / 2.6))
    scale_box(d, PX0, kg)
    y = GY - 26 - lift
    if show_jump:
        for h_, txt, col, xx in ((JUMP, f"today: {JUMP * 100:.0f} cm", GREY, 830), (jump(2 * H1), f"now: {jump(2 * H1) * 100:.0f} cm", BALL, 830)):
            yy = GY - 26 - h_ * PX_M
            d.line([(PX0 + 80, yy), (xx + 120, yy)], fill=col, width=4)
            tag(d, xx + 30, yy - 30, txt, col, 30)
    person(d, PX0, y, 2.0, arms_up=lift > 5)
    ball(d, PX0, y - 300, 15)                            # the red ball: you (your head)
    tag(d, PX0 - 200, y - 330, "you, 70 kg", INK, 28)
def speed_tag(d, txt, sub, y=GY - 130):
    tag(d, 205, y, txt, BALL, 38); label(d, 205, y + 48, sub, INK, 26, "mm", "SemiBold")

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "today":
        ground_view(d, k, el, MASS, KG["today"], "1 day = 24 h", 0.02)
        speed_tag(d, f"{kmh(T_SID):,.0f} km/h", "the ground, at the equator")
        if el > 3.0: tag(d, PX0 + 250, GY - 180, f"−{round((MASS - KG['today']) * 1000, -1):.0f} g", BALL, 40)
        return
    if key == "6h":
        ground_view(d, k, el, KG["today"], KG["6h"], "1 day = 6 h", 0.35)
        speed_tag(d, f"{kmh(6 * H1):,.0f} km/h", "the ground, at the equator")
        return
    if key == "2h":
        jump_t = (el - 3.2) % 2.4 if el > 3.2 else -1
        lift = 0 if jump_t < 0 or jump_t > 1.4 else jump(2 * H1) * PX_M * math.sin(math.pi * jump_t / 1.4)
        ground_view(d, k, el, KG["6h"], KG["2h"], "1 day = 2 h", 1.0, lift=lift, show_jump=el > 3.0)
        speed_tag(d, f"{kmh(2 * H1):,.0f} km/h", "the ground, at the equator")
        return
    if key == "float":
        if el < 3.0:                                      # on the ground: the scale drops to 0 and you lift off
            lift = 120 * smooth((el - 1.4) / 1.6) + 6 * math.sin(el * 3)
            ground_view(d, k, el, KG["2h"], 0.0, "1 day = 84 min", 1.5, lift=lift)
            speed_tag(d, f"{kmh(TF):,.0f} km/h", "the ground = orbit speed")
            return
        space(d)                                          # the camera grows: the globe and the ISS orbit, to scale
        cx, cy, Rp = W / 2, 930, 300
        rot = (el - 3.0) * 0.9
        pole(d, cx, cy, Rp, rot)
        ri = Rp * (R + ISS_ALT) / R
        d.ellipse([cx - ri, cy - ri, cx + ri, cy + ri], outline=ISSC, width=3)
        a = rot * 0.93 - 0.6                              # the ISS (a bit slower: higher up)
        ix, iy = cx + ri * math.cos(a), cy + ri * math.sin(a)
        d.rectangle([ix - 14, iy - 4, ix + 14, iy + 4], fill=ISSC); d.rectangle([ix - 3, iy - 10, ix + 3, iy + 10], fill=ISSC)
        b = rot                                           # you, floating on the equator, going round with the ground
        ball(d, cx + (Rp + 8) * math.cos(b), cy + (Rp + 8) * math.sin(b), 14)
        tag(d, cx, cy - ri - 50, "ISS orbit, 420 km up (to scale)", INK, 28)
        label(d, cx, cy + ri + 40, "seen from above the North Pole · red ball = you", LIGHT, 26, "mm", "SemiBold")
        tag(d, cx, 1390, f"{kmh(TF):,.0f} km/h  =  orbit speed", BALL, 40)
        return
    if key == "1h":                                       # the arrows at you: gravity in, the spin out, twice as long
        space(d)
        cx, cy, Rp = W / 2, 1420, 460
        pole(d, cx, cy, Rp, -el * 1.6)
        bx, by = cx, cy - Rp - 16
        rise = 0 if el < 3.6 else min(150, 0.5 * NET_UP * (el - 3.6) ** 2 * 9)    # fall up (sped-up look, not to scale)
        u = smooth((el - 1.0) / 1.5)
        s = 12                                            # px per m/s^2: both arrows to the same scale
        if u > 0:
            arrow(d, bx - 70, by - 10, bx - 70, by - 10 + G0 * s * u, (200, 230, 255), 12, 30)
            arrow(d, bx + 70, by - 10, bx + 70, by - 10 - pull(H1) * s * u, BALL, 12, 30)
            tag(d, bx - 100, by + 60, f"gravity {G0:.1f} m/s²", BLUE, 30, "rm")
            tag(d, bx + 100, by - pull(H1) * s * u + 20, f"spin {pull(H1):.1f} m/s²", BALL, 30, "lm")
        ball(d, bx, by - rise, 16)
        if el > 3.6: tag(d, bx - 100, by - rise - 40, "you: falling UP", BALL, 34, "rm")
        tag(d, cx, 560, f"{kmh(H1):,.0f} km/h at the equator", INK, 36)
        label(d, cx, 620, "seen from above the North Pole", LIGHT, 26, "mm", "SemiBold")
        return
    if key == "fly":                                      # the Moon's orbit to scale; your flight out to 739,000 km
        space(d)
        span = MOON_A + APO_KM * 1e3; s = (W - 200) / span
        ex, ey = 100 + MOON_A * s, 900
        rm = MOON_A * s
        d.ellipse([ex - rm, ey - rm, ex + rm, ey + rm], outline=(110, 120, 160), width=3)
        ma = 2.3 + el * 0.05; dot(d, ex + rm * math.cos(ma), ey - rm * math.sin(ma), 9, MOONC)
        label(d, ex + rm * math.cos(ma) + 20, ey - rm * math.sin(ma) - 30, "Moon", LIGHT, 28, "lm")
        label(d, ex, ey + rm + 40, "the Moon's orbit, 384,400 km (to scale)", (190, 195, 215), 26, "mm", "SemiBold")
        glow(d, ex, ey, max(R * s, 7), EARTHC); label(d, ex - 40, ey + 34, "Earth", LIGHT, 26)
        ra = APO_KM * 1e3; a_ = (R + ra) / 2; c_ = a_ - R; b_ = math.sqrt(R * ra)
        p = smooth((el - 0.5) / 4.5)
        pts = []
        for j in range(121):
            E = math.pi * p * j / 120                     # eccentric anomaly: 0 at the Earth, pi at the far point
            pts.append((ex + (c_ - a_ * math.cos(E)) * s, ey - b_ * math.sin(E) * s))
        if len(pts) > 1: d.line(pts, fill=BALL, width=5)
        ball(d, *pts[-1], 14)
        x_far = ex + (c_ + a_) * s
        if p > 0.95:
            d.line([(x_far, ey - 60), (x_far, ey + 60)], fill=BALL, width=3)
            tag(d, x_far - 20, ey + 110, f"{round(APO_KM, -3):,.0f} km", BALL, 34, "rm")
        tag(d, W / 2, 1390, f"{APO_KM / (MOON_A / 1e3):.1f} × as far as the Moon", BALL, 40)
        return

def hook_scene(d, el):
    ground(d)
    sun_in_sky(d, 0.3 + el * 2.2)                         # the Sun races over: a day of one hour
    person(d, PX0, GY, 2.0)
    ball(d, PX0, GY - 300, 15)
    day_clock(d, 170, 640, "1 day = 1 h", el * 2.2)

_bk = {}
def back():
    if "b" not in _bk: _bk["b"] = Image.new("RGB", (W, H_PX)); bg(ImageDraw.Draw(_bk["b"]))
    return _bk["b"]
def outside():
    if "m" not in _bk:
        _bk["m"] = Image.new("L", (W, H_PX), 255); ImageDraw.Draw(_bk["m"]).rounded_rectangle([30, WY0, W - 30, WY1], radius=40, fill=0)
    return _bk["m"]

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H_PX)); d = ImageDraw.Draw(im)
    bg(d)
    if kind == "hook":
        hook_scene(d, el)
        sky = Image.new("RGB", (W, TOP - 10)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))
        for j, part in enumerate(["a day on Earth", "of only 1 hour:", "what happens?"]):
            d.text((W / 2, 230 + j * 105), part, font=fit(d, part, "ExtraBold", 96, W - 70), fill=BALL if j == 2 else INK, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        if STAGES[k][0] in ("1h", "fly") or (STAGES[k][0] == "float" and el >= 3.0):   # nothing spills out of the space window
            im.paste(back(), (0, 0), outside())
        sky = Image.new("RGB", (W, WY0 - 8)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2: card(d, k)
    else:
        ground(d); person(d, PX0, GY - 60, 2.0, arms_up=True); ball(d, PX0, GY - 360, 15)
        scale_box(d, PX0, 0.0)
        for j, part in enumerate(["1-hour day:", "you fall UP", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 76, W - 80), fill=BALL if j == 1 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 830], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("a round Earth, equator radius 6,378 km", "it stays in one piece (it really would not)",
                               "no air; the Moon's pull on your flight ignored", "you on the equator, 70 kg; today: 1 turn in 23 h 56 min")):
            d.text((140, 597 + j * 64), "· " + a, font=fit(d, "· " + a, "SemiBold", 36, W - 280), fill=GREY, anchor="lm")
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
        extra = {"s0": 0.6, "s1": 0.6, "s2": 1.0, "s3": 1.0, "s4": 1.0, "s5": 1.2}.get(key, 0.35)   # time to see the numbers land
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    # one sound effect per step: whooshes and thuds only (mix.py refuses anything tonal)
    FX = {"today": ("wind", 0.4), "6h": ("wind", 0.4), "2h": ("hit", 3.3), "float": ("wind", 2.9), "1h": ("hit", 3.6), "fly": ("wind", 0.5)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, os.environ.get("MUSIC", f"{D}/m565.mp3"), total, f"{D}/whatif_one_hour_day.mp4", FPS)
    srt(subs, f"{D}/whatif_one_hour_day.srt")
    print("total", round(total, 1))
