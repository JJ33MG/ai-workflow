"""What If 14 (11 Dec): "What if you dropped a coin from the International Space Station?" The surprise: it does not
fall away. Gravity 420 km up is still 88% of the ground's, but the station and the coin fly sideways at 7.66 km/s, so
both fall around the Earth together and the coin floats beside you. Thrown backward gently it overtakes you a lap
later; to really bring it down you must throw it backward at about 93 m/s, and then it melts in the air like a
shooting star. Every number computed two ways in physics_iss.py.
Values: NASA Earth fact sheet (GM, radius), NASA ISS facts (about 400-420 km up, 7.66 km/s, about 93 min a lap), ECB
(1 euro coin 7.50 g), CRC Handbook (copper melting), MLB (fastest pitch 105.8 mph). The camera grows: from Everest to the
station, the first second of the fall, the whole Earth; earlier answers stay as small chips under the title."""
import math, os, random, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from physics_iss import (H, R, r0, GM, g_alt, v_circ, period, laps_day, fall_1s, curve_1s, drift, deorbit_dv, fall_time,
                         v_perigee, ke, COIN_KG, MELT_CU, BULLET, PLANE_KMH, PITCH, PERIGEE_H, hav)
D = "/tmp/claude-0/whatif14"; W, H_, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
def font(w, s): return ImageFont.truetype(F.format(w), s)
SKY1, SKY2, SPACE, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (14, 18, 40), (96, 170, 90), (20, 24, 40), (255, 90, 60)
LIGHT, GREY, SEA, PANEL, AIR, FIRE = (235, 240, 250), (90, 95, 110), (60, 120, 210), (70, 110, 190), (140, 200, 255), (255, 200, 80)
VOICE = ("am_michael", 1.15)
GY, TOPY = 1400, 520                 # ground line and top of the scene

GA, V, T = g_alt(), v_circ(), period()
DLOW, DAHEAD, _ = drift(1.0)
DV, TF, VP = deorbit_dv(), fall_time(), v_perigee()
KEP = ke(VP); MELTX = KEP / (COIN_KG * MELT_CU); CAR = math.sqrt(2 * KEP / 1000) * 3.6
AMS = hav(52.3676, 4.9041, 48.8566, 2.3522)
KMH = V * 3.6
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip, space?
STAGES = [
    ("height", f"{H / 1e3:.0f} km", "above the ground",
     "It flies four hundred and twenty kilometres up. Amsterdam to Paris, straight up.",
     ((f"{H / 1e3:.0f} km", "up"), (f"{AMS:.0f} km", "Amsterdam → Paris")), "Amsterdam to Paris, straight up", f"{H / 1e3:.0f} km up", False),
    ("gravity", f"{GA / 9.80665 * 100:.0f}%", "of the gravity on the ground",
     "And gravity up there is still eighty-eight percent. So why does the coin float?",
     (("9.81 m/s²", "on the ground"), (f"{GA:.2f} m/s²", "at 420 km")), f"70 kg weighs {70 * GA / 9.80665:.0f} kg up there", f"{GA / 9.80665 * 100:.0f}% gravity", True),
    ("speed", f"{round(KMH, -2):,.0f} km/h", "sideways, 7.66 km every second",
     "Because you're flying sideways at twenty-seven thousand kilometres an hour. Eight times a rifle bullet.",
     ((f"{V / BULLET:.0f}×", "a rifle bullet"), (f"{KMH / PLANE_KMH:.0f}×", "an airliner")), f"Amsterdam → Paris in {AMS * 1e3 / V:.0f} s", f"{round(KMH, -2):,.0f} km/h", True),
    ("fall", f"{fall_1s():.1f} m", "fallen in the first second",
     "In one second, the coin falls four metres. But it flies almost eight kilometres, and the Earth curves away four metres too.",
     ((f"{fall_1s():.1f} m", "coin falls"), (f"{curve_1s():.1f} m", "ground curves away")), "it falls, and misses the ground", f"falls {fall_1s():.1f} m a second", True),
    ("float", "it floats", "you fall just as fast",
     "It keeps falling, and keeps missing the Earth. So do you. So it floats right next to you.",
     (("you", "falling"), ("the coin", "falling")), "both falling around the Earth", "it floats", True),
    ("lap", f"{T / 60:.0f} min", "for one lap of the Earth",
     "One lap takes ninety-three minutes. Fifteen and a half laps a day.",
     ((f"{T / 60:.1f} min", "one lap"), (f"{laps_day():.1f}", "laps a day")), "about 16 sunrises every day", f"{T / 60:.0f} min a lap", True),
    ("throw", f"{DAHEAD:.0f} km ahead", "after throwing it back at 1 m/s",
     "Throw it back gently: it dips lower, cuts inside, and one lap later it's seventeen kilometres ahead of you.",
     (("1 m/s", "thrown backward"), (f"{DLOW:.1f} km", "lower")), "thrown back, it overtakes you", f"{DAHEAD:.0f} km ahead", True),
    ("deorbit", f"{DV * 3.6:.0f} km/h", "backward, to make it really fall",
     "To really make it fall, throw it back at three hundred and thirty-five kilometres an hour.",
     ((f"{DV:.0f} m/s", "backward"), (f"{DV / PITCH:.0f}×", "fastest pitch ever")), f"{TF / 60:.0f} min later it hits the air", f"{DV * 3.6:.0f} km/h back", True),
    ("burn", f"{MELTX:.0f}×", "the heat that melts the coin",
     "It hits the air at twenty-eight thousand kilometres an hour, with fifty times the energy that melts it. A shooting star.",
     ((f"{KEP / 1e3:.0f} kJ", "in a 7.5 g coin"), (f"{VP * 3.6:,.0f}", "km/h into the air")), f"= a car at {CAR:.0f} km/h", None, True),
]
HOOK = "What if you dropped a coin from the Space Station?"
OUTRO = "No air above a hundred kilometres. Which what if next?"
ASSUME = "circular orbit 420 km · no air above 100 km · €1 coin, 7.5 g · Earth's spin ignored"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
STARS = [(random.Random(i).randrange(W), random.Random(i + 500).randrange(0, H_), random.Random(i + 77).choice((1, 2, 2, 3)), random.Random(i + 9).randrange(120, 230)) for i in range(200)]

def fit(text, weight, size, maxw):
    while size > 20 and font(weight, size).getlength(text) > maxw: size -= 2
    return font(weight, size)

def bg(d, space):
    if space:
        d.rectangle([0, 0, W, H_], fill=SPACE)
        for x, y, s_, c in STARS: d.ellipse([x - s_ / 2, y - s_ / 2, x + s_ / 2, y + s_ / 2], fill=(c, c, min(255, c + 20)))
        return LIGHT
    for y in range(0, H_, 4):
        a = y / H_; d.rectangle([0, y, W, y + 4], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
    return INK

def coin(d, x, y, r):
    d.ellipse([x - r, y - r, x + r, y + r], fill=BALL, outline=(150, 40, 30), width=max(1, int(r / 6)))
    if r > 10: d.ellipse([x - r * 0.6, y - r * 0.6, x + r * 0.6, y + r * 0.6], outline=(255, 170, 150), width=max(1, int(r / 10)))

def station(d, x, y, s, col=LIGHT):
    """A simple ISS: a long truss, eight solar wings, modules across the middle. s = half the truss length."""
    d.rectangle([x - s, y - s * 0.03, x + s, y + s * 0.03], fill=col)
    for f in (-0.85, -0.55, 0.55, 0.85):
        for side in (-1, 1):
            x0 = x + f * s - s * 0.12; y0 = y + side * s * 0.06; y1 = y + side * s * 0.62
            d.rectangle([x0, min(y0, y1), x0 + s * 0.24, max(y0, y1)], fill=PANEL, outline=col, width=max(1, int(s / 90)))
            for k in range(1, 4):
                yy = y0 + (y1 - y0) * k / 4; d.line([(x0, yy), (x0 + s * 0.24, yy)], fill=(120, 160, 230), width=max(1, int(s / 150)))
    d.rounded_rectangle([x - s * 0.07, y - s * 0.42, x + s * 0.07, y + s * 0.42], radius=int(s * 0.05), fill=col)
    d.rounded_rectangle([x - s * 0.25, y - s * 0.06, x + s * 0.25, y + s * 0.06], radius=int(s * 0.05), fill=(210, 215, 225))

def figure(d, x, yfeet, hp, col=LIGHT, head=(255, 255, 255), arm=0.0):
    """A stick astronaut; arm lifts the right arm (0 down, 1 straight out)."""
    w = max(3, hp / 22); hr = hp * 0.11; neck = yfeet - hp + 2 * hr; hip = yfeet - hp * 0.47; sh = neck + hp * 0.06
    d.line([(x, neck), (x, hip)], fill=col, width=int(w * 1.3))
    d.line([(x, hip), (x - hp * 0.1, yfeet)], fill=col, width=int(w)); d.line([(x, hip), (x + hp * 0.1, yfeet)], fill=col, width=int(w))
    d.line([(x, sh), (x - hp * 0.12, sh + hp * 0.26)], fill=col, width=int(w))
    ax = x + hp * 0.26 * math.sin(math.pi / 2 * (0.25 + 0.75 * arm)); ay = sh + hp * 0.26 * math.cos(math.pi / 2 * (0.25 + 0.75 * arm))
    d.line([(x, sh), (ax, ay)], fill=col, width=int(w))
    d.ellipse([x - hr, neck - 2 * hr, x + hr, neck], fill=head, outline=col, width=max(1, int(w / 2)))
    d.rectangle([x - hr * 0.6, neck - hr * 1.5, x + hr * 0.6, neck - hr * 0.7], fill=(60, 80, 130))  # visor
    return ax, ay

def earth(d, cx, cy, r, land=True):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=SEA, outline=(150, 190, 255), width=max(1, int(r / 60)))
    if land:
        for (ox, oy, sr) in ((-0.3, -0.35, 0.28), (0.25, 0.1, 0.33), (-0.2, 0.45, 0.18)):
            d.ellipse([cx + ox * r - sr * r, cy + oy * r - sr * r * 0.7, cx + ox * r + sr * r, cy + oy * r + sr * r * 0.7], fill=GROUND)

def horizon(d, top=1440, r=2600):
    """The curve of the Earth seen from orbit, with a thin glow of air."""
    cx, cy = W / 2, top + r
    d.ellipse([cx - r - 14, cy - r - 14, cx + r + 14, cy + r + 14], fill=(70, 110, 170))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=SEA)
    for (ox, sr) in ((-0.12, 0.09), (0.1, 0.07)):
        d.ellipse([cx + ox * r - sr * r, top + 30, cx + ox * r + sr * r, top + 30 + sr * r * 0.5], fill=GROUND)

def plane(d, x, y, s, col):
    d.polygon([(x - s, y), (x + s, y - s * 0.12), (x + s, y + s * 0.12)], fill=col)
    d.polygon([(x, y), (x - s * 0.3, y - s * 0.7), (x - s * 0.1, y)], fill=col); d.polygon([(x, y), (x - s * 0.3, y + s * 0.7), (x - s * 0.1, y)], fill=col)
    d.polygon([(x + s * 0.75, y), (x + s, y - s * 0.4), (x + s, y)], fill=col)

def chips(d, k, txt):
    items = [STAGES[j][6] for j in range(k) if STAGES[j][6]][-3:]
    if items: d.text((W / 2, 405), "  ·  ".join(items), font=font("SemiBold", 28), fill=GREY if txt == INK else (170, 180, 210), anchor="mm")

def card(d, k):
    (a, la), (b, lb) = STAGES[k][4]
    d.rounded_rectangle([90, 1500, W - 90, 1745], radius=40, fill=(255, 255, 255))
    for x, val, lab, col in ((W / 2 - 215, a, la, INK), (W / 2 + 215, b, lb, BALL)):
        d.text((x, 1560), val, font=fit(val, "ExtraBold", 62, 400), fill=col, anchor="mm")
        d.text((x, 1616), lab, font=fit(lab, "SemiBold", 30, 400), fill=GREY, anchor="mm")
    d.text((W / 2, 1693), STAGES[k][5], font=fit(STAGES[k][5], "SemiBold", 42, W - 240), fill=INK, anchor="mm")

def scene(d, k, el, txt):
    key = STAGES[k][0]
    u = smooth((el - 0.5) / 2.5)
    if key == "height":          # the camera grows from Everest to the station
        hmax = 12 * (470 / 12) ** u; top = TOPY + 40; span = GY - top
        def yh(h): return GY - h / hmax * span
        y100 = yh(100)
        if y100 > top - 200:     # above 100 km the sky turns black (space)
            for y in range(int(top - 120), int(min(GY, y100)), 4):
                a = min(1, max(0, (y100 - y) / 140)); base = tuple(int(SKY1[c] * (1 - y / H_) + SKY2[c] * y / H_) for c in range(3))
                d.rectangle([0, y, W, y + 4], fill=tuple(int(base[c] * (1 - a) + SPACE[c] * a) for c in range(3)))
            if top - 120 < y100: d.rectangle([0, 0, W, top - 120], fill=SPACE)
        d.rectangle([0, GY, W, H_], fill=GROUND)
        hm = 8.849 / hmax * span                     # Everest, drawn to scale both ways
        d.polygon([(560 - hm * 1.4, GY), (560, GY - hm), (560 + hm * 1.4, GY)], fill=(120, 120, 130))
        if hm > 18: d.polygon([(560 - hm * 0.3, GY - hm * 0.78), (560, GY - hm), (560 + hm * 0.3, GY - hm * 0.78)], fill=(250, 250, 255))
        d.text((560 + max(hm * 1.4, 20) + 14, GY - max(hm, 20) * 0.5), "Everest 8.8 km", font=font("Bold", 34), fill=INK, anchor="lm")
        yp = yh(11)
        if yp > top and hmax < 120: plane(d, 430, yp, 34, INK); d.text((480, yp - 30), "airliner 11 km", font=font("Bold", 34), fill=INK, anchor="lm")
        if y100 > top:
            for x in range(170, W, 40): d.line([(x, y100), (x + 20, y100)], fill=LIGHT, width=3)
            d.text((W - 40, y100 - 14), "space starts, 100 km", font=font("Bold", 32), fill=LIGHT, anchor="rs")
        yi = yh(420)
        if yi > top - 60:
            station(d, 600, yi, 90); d.text((600, yi + 80), "Space Station", font=font("Bold", 36), fill=LIGHT, anchor="mt")
            coin(d, 720, yi + 20, 10)
        # height axis on the left
        d.line([(100, GY), (100, top)], fill=LIGHT if hmax > 150 else INK, width=4)
        step = 2 if hmax < 20 else 5 if hmax < 50 else 20 if hmax < 120 else 100
        hh = 0
        while hh <= hmax:
            y = yh(hh); c = LIGHT if y < y100 + 60 else INK
            d.line([(100, y), (120, y)], fill=c, width=3); d.text((90, y), f"{hh:.0f}", font=font("SemiBold", 28), fill=c, anchor="rm"); hh += step
        d.text((60, top - 50), "km", font=font("Bold", 30), fill=LIGHT if hmax > 150 else INK, anchor="mm")
        return
    if key == "gravity":         # the pull on the ground and at the station, arrows to scale
        horizon(d, 1380)
        for x, lab, g, yb in ((300, "on the ground", 9.80665, 1240), (780, "at 420 km", GA, 1060)):
            figure(d, x, yb, 170)
            if x == 780: station(d, x, yb - 260, 110)
            gg = g * u; L = gg * 34
            d.line([(x + 80, yb - 170), (x + 80, yb - 170 + L)], fill=BALL, width=12)
            if L > 20: d.polygon([(x + 60, yb - 170 + L), (x + 100, yb - 170 + L), (x + 80, yb - 170 + L + 30)], fill=BALL)
            d.text((x, yb + 40), lab, font=font("Bold", 38), fill=LIGHT, anchor="mt")
        d.text((W / 2, 610), f"{GA / 9.80665 * 100 * u:.0f}%", font=font("ExtraBold", 80), fill=BALL, anchor="mm")
        return
    if key == "speed":           # bars to scale: airliner, rifle bullet, the station
        rows = [("airliner", PLANE_KMH, f"{PLANE_KMH:.0f} km/h", (170, 180, 210)), ("rifle bullet", BULLET * 3.6, f"{BULLET * 3.6:,.0f} km/h", (255, 210, 80)),
                ("Space Station", KMH, f"{round(KMH, -2):,.0f} km/h", BALL)]
        x0, x1 = 80, W - 80; s = (x1 - x0) / KMH
        for j, (lab, kmh, t2, col) in enumerate(rows):
            y = 600 + j * 230; uu = smooth((el - 0.3 - j * 0.8) / 1.0)
            d.text((x0, y), lab, font=font("Bold", 44), fill=txt, anchor="ls")
            ww = max(10, kmh * s) * uu
            if uu > 0: d.rounded_rectangle([x0, y + 20, x0 + ww, y + 90], radius=16, fill=col)
            if uu >= 1: d.text((x0 + ww + 20 if ww < 600 else x1 - 20, y + 55), t2, font=font("ExtraBold", 46), fill=txt if ww < 600 else INK, anchor="lm" if ww < 600 else "rm")
            if j == 2 and uu > 0: station(d, x0 + ww - 10, y - 60, 40)
        d.text((W / 2, 1330), "bars to scale", font=font("SemiBold", 30), fill=(170, 180, 210), anchor="mm")
        return
    if key == "fall":            # the first second: falls 4.3 m, the ground curves away 4.3 m
        xa, xb, ya, drop, gap = 150, 930, 640, 330, 300
        p = min(1, max(0, (el - 0.6) / 3.0))
        def yc(x): return ya + drop * ((x - xa) / (xb - xa)) ** 2
        pts = [(x, yc(x) + gap) for x in range(xa - 160, W + 20, 10)]
        d.polygon(pts + [(W + 20, H_), (xa - 160, H_)], fill=GROUND)
        d.line(pts, fill=(60, 130, 60), width=6)
        for x in range(xa, xb, 36): d.line([(x, ya), (x + 18, ya)], fill=(170, 180, 210), width=3)
        d.text((xb, ya - 22), "straight on, without gravity", font=font("SemiBold", 30), fill=(170, 180, 210), anchor="rs")
        xn = xa + (xb - xa) * p
        d.line([(x, yc(x)) for x in range(xa, int(xn) + 1, 6)] + [(xn, yc(xn))], fill=BALL, width=6)
        station(d, xa, ya, 70)
        coin(d, xn, yc(xn), 18)
        if p > 0.05:
            d.line([(xb + 40, ya), (xb + 40, ya + drop * p * p)], fill=BALL, width=5)
            d.text((xb + 20, ya + drop * p * p + 30), f"{fall_1s() * p * p:.1f} m", font=font("ExtraBold", 44), fill=BALL, anchor="rt")
        d.line([(xa, 1360), (xb, 1360)], fill=LIGHT, width=4); d.polygon([(xb, 1346), (xb + 26, 1360), (xb, 1374)], fill=LIGHT)
        d.text(((xa + xb) / 2, 1392), f"{V / 1e3 * p:.2f} km sideways in {p:.1f} s", font=font("Bold", 40), fill=INK, anchor="mt")
        d.text((40, 745), "heights stretched", font=font("SemiBold", 28), fill=(170, 180, 210), anchor="lt")
        if p >= 1: d.text((xb - 90, yc(xb) + gap - 30), f"ground: −{curve_1s():.1f} m", font=font("ExtraBold", 40), fill=INK, anchor="rs")
        return
    if key == "float":           # both on the same circle around the Earth; close-up: the coin beside you
        cx, cy, r = W / 2, 1150, 230; ro = r * r0 / R
        earth(d, cx, cy, r)
        d.ellipse([cx - ro, cy - ro, cx + ro, cy + ro], outline=(110, 120, 160), width=2)
        a = -math.pi / 2 + el * 0.9
        px, py = cx + ro * math.cos(a), cy + ro * math.sin(a)
        d.ellipse([px - 10, py - 10, px + 10, py + 10], fill=LIGHT); coin(d, px + 16 * math.cos(a + 1.3), py + 16 * math.sin(a + 1.3), 7)
        d.rounded_rectangle([170, 470, W - 170, 860], radius=30, outline=(120, 130, 170), width=3, fill=(24, 30, 58))
        d.line([(px, py), (W / 2, 860)], fill=(120, 130, 170), width=2)
        bob = 10 * math.sin(el * 2.2)
        hx, hy = figure(d, 450, 790 + bob, 260, arm=0.55)
        coin(d, hx + 70, hy - 20 - bob * 1.6, 26)
        d.text((hx + 110, hy - 70 - bob * 1.6), "coin", font=font("Bold", 34), fill=BALL, anchor="lm")
        d.text((330, 520), "you", font=font("Bold", 34), fill=LIGHT, anchor="mm")
        return
    if key == "lap":
        cx, cy, r = W / 2, 960, 320; ro = r * r0 / R
        earth(d, cx, cy, r)
        d.ellipse([cx - ro, cy - ro, cx + ro, cy + ro], outline=(110, 120, 160), width=3)
        laps = laps_day() * u; a = -math.pi / 2 + 2 * math.pi * laps
        px, py = cx + ro * math.cos(a), cy + ro * math.sin(a)
        coin(d, px, py, 14)
        d.text((cx, cy - 30), f"{laps:.1f}", font=font("ExtraBold", 110), fill=LIGHT, anchor="mm")
        d.text((cx, cy + 60), f"laps in {24 * u:.0f} h", font=font("Bold", 44), fill=LIGHT, anchor="mm")
        d.text((cx, cy + ro + 40), "orbit drawn to scale", font=font("SemiBold", 30), fill=(170, 180, 210), anchor="mm")
        return
    if key == "throw":           # station and coin over one lap; the coin's orbit dips lower and comes round sooner
        cx, cy, r, ro, dip = W / 2, 990, 250, 400, 46
        earth(d, cx, cy, r)
        d.ellipse([cx - ro, cy - ro, cx + ro, cy + ro], outline=(200, 205, 220), width=3)
        def rc(th): return ro - dip * (1 - math.cos(th)) / 2
        d.line([(cx + rc(t_) * math.sin(t_), cy - rc(t_) * math.cos(t_)) for t_ in [i / 120 * 2 * math.pi for i in range(121)]], fill=BALL, width=3)
        p = min(1, max(0, (el - 0.6) / 3.4)); ths = 2 * math.pi * p; thc = ths * 1.075
        sx, sy = cx + ro * math.sin(ths), cy - ro * math.cos(ths)
        station(d, sx, sy, 34)
        coin(d, cx + rc(thc) * math.sin(thc), cy - rc(thc) * math.cos(thc), 14)
        if p >= 1:
            d.arc([cx - ro - 30, cy - ro - 30, cx + ro + 30, cy + ro + 30], -90, -90 + math.degrees(thc - ths), fill=BALL, width=8)
            d.text((cx + 60, cy - ro - 70), f"{DAHEAD:.0f} km ahead", font=font("ExtraBold", 46), fill=BALL, anchor="lm")
        d.text((cx - ro - 10, cy + ro + 30), f"lower by {DLOW:.1f} km", font=font("Bold", 34), fill=BALL, anchor="lt")
        d.text((cx + ro + 10, cy + ro + 30), "drawn stretched", font=font("SemiBold", 28), fill=(170, 180, 210), anchor="rt")
        d.text((cx, cy), "one lap", font=font("ExtraBold", 50), fill=LIGHT, anchor="mm")
        return
    if key == "deorbit":         # half an ellipse, to scale, down to 100 km on the far side
        cx, cy, r = W / 2, 980, 330; ro = r * r0 / R; rp = r * (R + PERIGEE_H) / R
        d.ellipse([cx - rp - 2, cy - rp - 2, cx + rp + 2, cy + rp + 2], fill=AIR)
        earth(d, cx, cy, r)
        d.ellipse([cx - ro, cy - ro, cx + ro, cy + ro], outline=(110, 120, 160), width=2)
        a = (ro + rp) / 2; e = (ro - rp) / (ro + rp)
        def rr(th): return a * (1 - e * e) / (1 - e * math.cos(th))      # th = 0 at the top (apogee)
        p = min(1, max(0, (el - 0.6) / 3.2)); th = math.pi * p
        pts = [(cx + rr(t_) * math.sin(t_), cy - rr(t_) * math.cos(t_)) for t_ in [i / 80 * th for i in range(81)]]
        if p > 0: d.line(pts, fill=BALL, width=6)
        station(d, cx, cy - ro, 40)
        x, y = pts[-1]; coin(d, x, y, 14)
        d.text((cx, cy - 20), f"{TF / 60 * p:.0f} min", font=font("ExtraBold", 90), fill=LIGHT, anchor="mm")
        d.text((cx, cy + 60), "falling", font=font("Bold", 40), fill=LIGHT, anchor="mm")
        d.text((cx, cy + ro + 40), "air: thin blue ring, 100 km, to scale", font=font("SemiBold", 30), fill=AIR, anchor="mm")
        if p >= 1:
            d.ellipse([x - 40, y - 40, x + 40, y + 40], outline=FIRE, width=6)
        return
    if key == "burn":            # 50 coins' worth of melting heat, and a shooting star
        n = int(round(MELTX)); shown = int(n * u + 0.999) if u > 0 else 0
        for j in range(min(shown, n)):
            rw, cl = divmod(j, 10); coin(d, 135 + cl * 90, 560 + rw * 80, 28)
        d.text((W / 2, 980), f"enough heat to melt {min(shown, n)} coins", font=font("Bold", 42), fill=LIGHT, anchor="mm")
        d.rectangle([0, 1310, W, H_], fill=(40, 70, 50))
        p = min(1, max(0, (el - 1.0) / 2.5)); x = 1000 - 760 * p; y = 1060 + 180 * p
        for j in range(30):
            tt = j / 30; xx, yy = x + 300 * tt, y - 72 * tt; rr_ = 16 * (1 - tt) + 2
            c = tuple(int(FIRE[c_] * (1 - tt) + SPACE[c_] * tt) for c_ in range(3))
            d.ellipse([xx - rr_, yy - rr_, xx + rr_, yy + rr_], fill=c)
        d.ellipse([x - 12, y - 12, x + 12, y + 12], fill=(255, 250, 220))
        return

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H_)); d = ImageDraw.Draw(im)
    if kind in ("hook", "outro"):
        txt = bg(d, True); horizon(d, 1380)
        station(d, W / 2, 880, 260)
        hx, hy = figure(d, 410, 1230, 200, arm=0.6)
        drift_ = min(1, el / 3) * 6 if kind == "hook" else 0
        coin(d, hx + 40, hy + 30 + drift_, 22)
        if kind == "hook":
            for j, (part, col) in enumerate((("you dropped a coin", LIGHT), ("from the Space Station?", BALL))):
                d.text((W / 2, 260 + j * 120), part, font=fit(part, "ExtraBold", 104, W - 80), fill=col, anchor="mm")
        else:
            for j, part in enumerate(["Dropped: it flies with you", f"To fall: {DV * 3.6:.0f} km/h back", "Which what if next?"]):
                d.text((W / 2, 235 + j * 115), part, font=fit(part, "ExtraBold", 80 if j != 1 else 90, W - 80), fill=BALL if j == 1 else txt, anchor="mm")
    else:
        txt = bg(d, STAGES[k][7]); scene(d, k, el, txt)
        c_ = im.getpixel((W // 2, 160)); txt = INK if 0.3 * c_[0] + 0.59 * c_[1] + 0.11 * c_[2] > 120 else LIGHT  # the sky turns to space
        d.text((W / 2, 235), STAGES[k][1], font=fit(STAGES[k][1], "ExtraBold", 112, W - 80), fill=txt, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, txt)
        if el > 1.2: card(d, k)
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=txt, anchor="mm")
    bgc = im.getpixel((W // 2, 1855)); lum = 0.3 * bgc[0] + 0.59 * bgc[1] + 0.11 * bgc[2]
    d.text((W / 2, 1855), ASSUME, font=fit(ASSUME, "Medium", 28, W - 60), fill=(30, 40, 30) if lum > 120 else (225, 228, 235), anchor="mm")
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
    t = 0.0; plan = []; voice = []; subs = []
    for key, text in lines:
        p = f"{D}/{key}.mp3"
        if not os.path.exists(p): say(text, VOICE[0], p, speed=VOICE[1])
        L = dur(p); start = t
        lead = 0.15 if key == "hook" else 0.45
        voice.append((p, t + lead))
        parts = [x for x in re.split(r"(?<=[.?:])\s+", text) if x]
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        key_k = STAGES[int(key[1:])][0] if key.startswith("s") else key
        extra = 1.0 if key_k in ("fall", "throw", "deorbit") else 0.3   # time to watch the drawing finish
        t += max(L + lead + extra, 4.4 if key.startswith("s") else 0)
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    if "--plan" in sys.argv: print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    with Pool(4) as pool: list(pool.imap_unordered(frame, todo, chunksize=8))
    ins, flt = [], []
    for j, (p, at) in enumerate(voice):
        ins += ["-i", p]; flt.append(f"[{j}:a]adelay={int(at*1000)}|{int(at*1000)}[v{j}]")
    n = len(voice); ws = []
    SFX = "/home/user/ai-workflow/productions/blackbox/sfx/sfx_{}.mp3"
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        fx = [("wind", s_ + 0.3, 0.3, 1.2), ("chime", s_ + 1.2, 0.35, 1.4)]  # a whoosh as the scene changes, a chime for the numbers
        key = STAGES[k][0]
        if key == "fall": fx.append(("chime", s_ + 3.6, 0.45, 1.6))          # 4.3 m = 4.3 m
        if key == "throw": fx.append(("chime", s_ + 4.0, 0.45, 1.6))         # the coin comes round ahead
        if key == "deorbit": fx.append(("hit", s_ + 3.8, 0.35, 1.5))         # it reaches the air
        if key == "burn": fx.append(("wind", s_ + 1.0, 0.5, 2.5))            # the shooting star
        for name, at, vol, ln in fx:
            ins += ["-i", SFX.format(name)]
            flt.append(f"[{n + len(ws)}:a]atrim=0:{ln},afade=t=out:st={ln - 0.3}:d=0.3,volume={vol},adelay={int(at*1000)}|{int(at*1000)}[w{len(ws)}]"); ws.append(1)
    ins += ["-i", f"{D}/music.mp3"]; mi = n + len(ws)
    flt.append(f"[{mi}:a]aloop=loop=-1:size=2e9,atrim=0:{total:.2f},volume=0.12,afade=t=out:st={total-1.5:.2f}:d=1.5[m]")
    flt.append("".join(f"[v{j}]" for j in range(n)) + "".join(f"[w{j}]" for j in range(len(ws))) + f"[m]amix=inputs={n + len(ws) + 1}:normalize=0,atrim=0:{total:.2f},loudnorm=I=-14:TP=-1.5[a]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", ";".join(flt), "-map", "[a]", f"{D}/audio.wav"], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{D}/f/%05d.jpg", "-i", f"{D}/audio.wav", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-shortest", f"{D}/whatif_iss_coin.mp4"], check=True)
    srt(subs, f"{D}/whatif_iss_coin.srt")
    print("total", round(total, 1))
