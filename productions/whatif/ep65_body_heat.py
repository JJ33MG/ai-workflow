"""What If 65 (25 Dec): "What if your body heat could power a light bulb?" (60-70 s).
A resting adult turns about 2,000 kcal of food a day into heat: 2,000 x 4,184 J / 86,400 s = 97 W, about 100 W
(check: ASHRAE 55's 1 met = 58.2 W/m2 x 1.8 m2 = 105 W). Ten 10 W LED bulbs. In a day 2.3 kWh: a 15 Wh phone about
150 times. All 8.2 billion of us (UN): about 800 GW, more than a fifth of the world's average electricity (about
3,600 GW, from Ember's Global Electricity Review 2026). The twist: the Sun's 3.828e26 W over its 1.9884e30 kg (NASA) is
0.00019 W per kilogram; you make 1.4 W per kilogram: about 7,000 times more heat per kilo than the Sun. The Sun burns
very slowly, it is just enormous (332,900 Earths).
Not What If 41 (catching all the sunlight) or 22 (one lightning bolt for your home).
Every number two ways in physics_body_heat.py. The camera grows: you and a bulb, ten bulbs, 150 phone batteries, the
Earth against the world's electricity, the Sun, then one kilogram of each side by side. Earlier answers stay as small
chips under the title; light sky and green; the red ball is your heat.
Test: hook=vraag; topic=lichaam; end=volgende
Hook (5 candidates, picked the first: an everyday thing, your own body, against a scale only the end answers):
  1 "What if your body heat could power a light bulb?"   <- picked (also the YouTube title)
  2 "What if your body were a power plant?"
  3 "What if you could charge your phone with your own body heat?"
  4 "What if your body heat ran your home?"
  5 "What if you make more heat than the Sun?"   (gives the twist away)
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep65_body_heat.py"""
import json, math, os, re, subprocess, sys, urllib.request
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY, with_subscribe, draw_subscribe  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_body_heat import check, world_gw, FOOD_KCAL, KCAL_J, LED_W, PHONE_WH, PEOPLE, MASS_KG, SUN_W, SUN_KG, EARTH_KG

M1, M2 = check()                         # both methods agree (asserts)
WATTS, KWH, PHONES, WORLD, SHARE = M1["watts"], M1["day_kwh"], M1["phones"], M1["world_gw"], M1["world_share"]
WKG, SUNWKG, RATIO = M1["w_kg"], M1["sun_w_kg"], M1["ratio"]
WORLD_EL = world_gw()[0]                 # the world's average electricity, GW
MJ = FOOD_KCAL * KCAL_J / 1e6
PHONES_R, WORLD_R, RATIO_R, WORLD_EL_R = 150, 800, 7000, round(WORLD_EL, -2)   # the round numbers said and shown
EARTHS = SUN_KG / EARTH_KG

D = "/tmp/claude-0/whatif65"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
SPACE1, SPACE2, EARTHC, SUNC, LIT, OFF = (16, 22, 48), (40, 60, 110), (60, 130, 230), (255, 200, 60), (255, 225, 90), (170, 176, 190)
SKIN, GREEN = (240, 200, 165), (70, 190, 100)
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("food", f"{FOOD_KCAL:,.0f} kcal", "of food a day becomes heat",
     "You eat about two thousand calories a day. Your body burns that food. Sitting still, almost all of it leaves you as heat.",
     ((f"{FOOD_KCAL:,.0f} kcal", "of food a day"), (f"{MJ:.1f} MJ", "of heat a day")), "at rest, almost all of it becomes heat", None),
    ("watts", "≈ 100 W", "of heat, day and night",
     "That is about a hundred watts, day and night. Enough to keep ten LED light bulbs glowing.",
     ((f"{WATTS:.0f} W", "your body heat"), (f"10 × {LED_W:.0f} W", "LED bulbs")), f"{FOOD_KCAL:,.0f} kcal × {KCAL_J:,.0f} J ÷ 86,400 s", "100 W = 10 bulbs"),
    ("day", f"{KWH:.1f} kWh", "of body heat in one day",
     "In one day: two point three kilowatt hours. Enough to charge your phone a hundred and fifty times.",
     ((f"{KWH:.1f} kWh", "a day"), (f"≈ {PHONES_R}×", "phone charges")), f"one phone battery ≈ {PHONE_WH:.0f} Wh", f"day: {PHONES_R} phone charges"),
    ("world", f"{WORLD_R} GW", f"from {PEOPLE / 1e9:.1f} billion bodies",
     "All eight billion of us together: eight hundred gigawatts. More than a fifth of all the electricity the world uses.",
     ((f"{PEOPLE / 1e9:.1f} billion", "people"), (f"≈ {WORLD_R} GW", "of body heat")), f"≈ {SHARE * 100:.0f}% of the world's electricity", f"world: {WORLD_R} GW"),
    ("sun", "you vs the Sun", "kilo for kilo",
     "Now the twist. The Sun is the most powerful thing around. But take one kilogram of the Sun, and one kilogram of you.",
     (("3.8 × 10²⁶ W", "the Sun's power"), ("2 × 10³⁰ kg", "the Sun's mass")), "kilo for kilo: who makes more heat?", None),
    ("twist", f"× {RATIO_R:,}", "more heat per kilo than the Sun",
     "The kilogram of you gives off thousands of times more heat. Why? The Sun burns its fuel very slowly. That is why it can shine for billions of years. It only looks so bright because it is enormous: over three hundred thousand Earths heavy.",
     ((f"{WKG:.1f} W", "per kg of you"), (f"{SUNWKG:.5f} W", "per kg of Sun")), f"you: about {RATIO_R:,}× more heat per kilogram", None),
]
HOOK = "What if your body heat could power a light bulb?"
OUTRO = with_subscribe("Assumptions: a resting adult, and every bit of heat caught. Which what if next?")
ASSUME = f"thought experiment · resting adult, {FOOD_KCAL:,.0f} kcal a day, {MASS_KG:.0f} kg · all heat caught"
TTS = {"LED": "L E D"}                   # how the voice is asked to say it; captions keep the written form

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def mixc(a, b, u): return tuple(int(lerp(a[i], b[i], u)) for i in range(3))
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)

def bg(d, space=0.0):
    for y in range(0, H_PX, 4):
        a = y / H_PX
        c = tuple(int(SKY1[i] * (1 - a) + SKY2[i] * a) for i in range(3))
        if space > 0:
            s = tuple(int(SPACE1[i] * (1 - a) + SPACE2[i] * a) for i in range(3))
            c = tuple(int(lerp(c[i], s[i], space)) for i in range(3))
        d.rectangle([0, y, W, y + 4], fill=c)
def ground(d, y=GY): d.rectangle([0, y, W, H_PX], fill=GROUND)
def dot(d, x, y, r, col): d.ellipse([x - r, y - r, x + r, y + r], fill=col)
def label(d, x, y, txt, col, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)
def tag(d, x, y, txt, col=INK, size=30, anchor="mm", fill=(255, 255, 255)):
    tw = d.textlength(txt, font=font("Bold", size))
    ax = {"mm": x - tw / 2, "lm": x, "rm": x - tw}[anchor]
    d.rounded_rectangle([ax - 12, y - size * 0.75, ax + tw + 12, y + size * 0.75], radius=12, fill=fill)
    d.text((ax, y), txt, font=font("Bold", size), fill=col, anchor="lm")

STARS = [((i * 397) % W, 500 + (i * 263) % 980, 1 + i % 3) for i in range(70)]
def stars(d, a=1.0):
    for x, y, r in STARS: dot(d, x, y, r * a, (235, 240, 255))

def glow(d, x, y, r, col, base, reach=1.7, steps=7):
    """A soft halo round (x, y): rings from the background colour to `col`."""
    for s in range(steps, 0, -1):
        dot(d, x, y, r * (1 + (reach - 1) * s / steps), mixc(col, base, (s / steps) ** 0.6))

def pulse(t, hz=1.1): return 0.5 + 0.5 * math.sin(t * 2 * math.pi * hz)

def heat(d, x, y0, h, t, n=3, spread=46, col=BALL, w=7):
    """Heat rising: n wavy lines from y0 up to y0 - h, drifting upwards."""
    for j in range(n):
        xx = x + (j - (n - 1) / 2) * spread
        pts = [(xx + math.sin(yy / 34 + t * 5 + j * 1.7) * 13, y0 - yy) for yy in range(0, int(h), 10)]
        if len(pts) > 1: d.line(pts, fill=col, width=w, joint="curve")

def person(d, x, yb, h, t, ball=True):
    """You, standing (feet at yb, height h), with the red ball of heat on the chest."""
    w = max(3, int(h * 0.07))
    d.line([(x - h * 0.06, yb - h * 0.47), (x - h * 0.09, yb)], fill=INK, width=w)
    d.line([(x + h * 0.06, yb - h * 0.47), (x + h * 0.09, yb)], fill=INK, width=w)
    d.rounded_rectangle([x - h * 0.13, yb - h * 0.82, x + h * 0.13, yb - h * 0.44], radius=int(h * 0.05), fill=BLUE)
    d.line([(x - h * 0.13, yb - h * 0.78), (x - h * 0.2, yb - h * 0.5)], fill=BLUE, width=w)
    d.line([(x + h * 0.13, yb - h * 0.78), (x + h * 0.2, yb - h * 0.5)], fill=BLUE, width=w)
    dot(d, x, yb - h * 0.91, h * 0.09, SKIN)
    if ball: dot(d, x, yb - h * 0.66, h * 0.055 * (1 + 0.25 * pulse(t)), BALL)

def bulb(d, x, y, r, on, base):
    """A light bulb: glass of radius r centred at (x, y), the socket under it. on = 0..1."""
    if on > 0: glow(d, x, y, r, mixc(base, LIT, 0.75 * on), base, 1.6)
    dot(d, x, y, r, mixc(OFF, LIT, on))
    d.polygon([(x - r * 0.55, y + r * 0.75), (x + r * 0.55, y + r * 0.75), (x + r * 0.4, y + r * 1.15), (x - r * 0.4, y + r * 1.15)], fill=mixc(OFF, LIT, on))
    d.rounded_rectangle([x - r * 0.42, y + r * 1.1, x + r * 0.42, y + r * 1.6], radius=max(2, int(r * 0.1)), fill=(95, 100, 112))
    if on > 0.5: dot(d, x - r * 0.3, y - r * 0.3, r * 0.22, (255, 250, 215))

def battery(d, x, y, w, h, full):
    """A small phone battery, centre (x, y); full = green."""
    d.rounded_rectangle([x - w / 2, y - h / 2, x + w / 2, y + h / 2], radius=6, fill=GREEN if full else (228, 232, 240), outline=INK, width=3)
    d.rectangle([x + w / 2, y - h * 0.2, x + w / 2 + 5, y + h * 0.2], fill=INK)

def earth(d, x, y, r):
    dot(d, x, y, r, EARTHC)
    d.ellipse([x - r * 0.5, y - r * 0.6, x + r * 0.1, y + r * 0.1], fill=(90, 170, 95))
    d.ellipse([x + r * 0.15, y + r * 0.05, x + r * 0.6, y + r * 0.55], fill=(90, 170, 95))

SP_MID = (30, 44, 84)                    # the space gradient around the middle of the frame, for halos
SKY_MID = (160, 202, 255)
CITY = [(math.cos(i * 2.399) * math.sqrt((i + 0.5) / 46), math.sin(i * 2.399) * math.sqrt((i + 0.5) / 46)) for i in range(46)]

def scene(d, k, el, t):
    key = STAGES[k][0]
    if key == "food":
        ground(d)
        px, pyb, ph = 330, GY + 160, 560
        u = smooth((el - 0.3) / 4.0)
        heat(d, px, pyb - ph * 1.03, 60 + 130 * u, t)
        person(d, px, pyb, ph, t)
        # the plate: food going in as small red balls
        fx, fy = 800, GY + 40
        d.ellipse([fx - 130, fy - 26, fx + 130, fy + 26], fill=(245, 245, 248), outline=GREY, width=4)
        d.pieslice([fx - 85, fy - 95, fx + 85, fy + 55], 180, 360, fill=(235, 170, 70))
        tag(d, fx, fy + 80, f"{FOOD_KCAL:,.0f} kcal in", INK, 32, "mm")
        tx, ty = px + 10, pyb - ph * 0.6
        for j in range(6):
            ph_ = (el * 0.55 + j / 6) % 1.0
            bx = lerp(fx - 60, tx, ph_); by = lerp(fy - 80, ty, ph_) - math.sin(ph_ * math.pi) * 150
            dot(d, bx, by, 13, BALL)
        tag(d, px + 20, pyb - ph * 1.03 - 230, f"heat out: {MJ * u:.1f} MJ", BALL, 36, "mm")
    elif key == "watts":
        ground(d)
        px, pyb, ph = 540, GY + 170, 400
        heat(d, px, pyb - ph * 1.04, 70, t, 3, 40)
        person(d, px, pyb, ph, t)
        n = min(10, int(max(0, el - 0.4) / 0.33))
        for j in range(10):
            bx = 150 + (j % 5) * 195; by = 610 + (j // 5) * 190
            bulb(d, bx, by, 52, 1.0 if j < n else 0.0, SKY_MID)
            if j < n: d.line([(bx, by + 86), (px + (bx - px) * 0.12, pyb - ph * 0.72)], fill=(255, 150, 110), width=3)
        person(d, px, pyb, ph, t)
        tag(d, px + 250, pyb - 210, f"{n} × {LED_W:.0f} W", BALL, 40, "mm")
    elif key == "day":
        ground(d)
        u = smooth((el - 0.3) / 4.2)
        n = int(round(PHONES_R * u))
        for j in range(PHONES_R):
            bx = 106 + (j % 15) * 62; by = 545 + (j // 15) * 58
            battery(d, bx, by, 44, 30, j < n)
        px, pyb, ph = 250, GY + 190, 300
        heat(d, px, pyb - ph * 1.04, 55, t, 3, 32, w=6)
        person(d, px, pyb, ph, t)
        tag(d, 660, GY - 120, f"{n} phone charges", BALL, 42, "mm")
        tag(d, 660, GY - 50, f"{KWH * u:.1f} kWh in 24 hours", INK, 30, "mm")
    elif key == "world":
        stars(d)
        cx, cy, r = 540, 800, 215
        glow(d, cx, cy, r, mixc(SP_MID, BALL, 0.35 + 0.15 * pulse(t, 0.7)), SP_MID, 1.25)
        earth(d, cx, cy, r)
        for j, (ux, uy) in enumerate(CITY):
            dot(d, cx + ux * r * 0.93, cy + uy * r * 0.93, 5 + 3 * pulse(t + j * 0.37, 0.9), BALL)
        x0, x1 = 110, 970
        u = smooth((el - 0.8) / 2.6)
        label(d, x0, 1128, f"the world's electricity ≈ {WORLD_EL_R:,.0f} GW", LIGHT, 32, "lm")
        d.rounded_rectangle([x0, 1156, x1, 1212], radius=14, fill=(120, 170, 250))
        label(d, x0, 1270, f"body heat of {PEOPLE / 1e9:.1f} billion people", LIGHT, 32, "lm")
        d.rounded_rectangle([x0, 1298, x1, 1354], radius=14, fill=(52, 66, 110))
        bw = (x1 - x0) * SHARE * u
        if bw > 30: d.rounded_rectangle([x0, 1298, x0 + bw, 1354], radius=14, fill=BALL)
        label(d, x0 + bw + 24, 1326, f"{WORLD * u:.0f} GW", LIGHT, 36, "lm", "ExtraBold")
    elif key == "sun":
        stars(d)
        sx, sy, sr = 800, 760, 300
        glow(d, sx, sy, sr, (255, 170, 60), SP_MID, 1.3)
        dot(d, sx, sy, sr, SUNC)
        label(d, sx - 40, sy - 20, "the Sun", INK, 54, "mm", "ExtraBold")
        person(d, 200, 1130, 240, t)
        label(d, 200, 1170, "you", LIGHT, 40, "mm", "ExtraBold")
        a = smooth((el - 3.6) / 0.6)
        if a > 0:
            yk = 1330
            d.line([(sx - 120, sy + sr - 30), (720, yk - 70)], fill=(255, 215, 120), width=5)
            d.line([(250, 1150), (360, yk - 70)], fill=(255, 150, 110), width=5)
            d.rounded_rectangle([720 - 60 * a, yk - 60 * a, 720 + 60 * a, yk + 60 * a], radius=12, fill=SUNC)
            dot(d, 360, yk, 60 * a, BALL)
            if a >= 1:
                label(d, 720, yk, "1 kg", INK, 36, "mm", "ExtraBold"); label(d, 360, yk, "1 kg", LIGHT, 36, "mm", "ExtraBold")
                label(d, 540, yk, "vs", LIGHT, 44, "mm", "ExtraBold")
    elif key == "twist":
        for x, y, r in STARS:                                  # no star behind the two key numbers
            if not 900 < y < 1060: dot(d, x, y, r, (235, 240, 255))
        yx, sx, yk = 300, 780, 760
        a = smooth((el - 0.2) / 1.2)
        glow(d, yx, yk, 95, mixc(SP_MID, BALL, 0.8 * a), SP_MID, 1.0 + 0.9 * a + 0.12 * pulse(t))
        heat(d, yx, yk - 120, 30 + 110 * a, t, 3, 54, (255, 150, 110))
        dot(d, yx, yk, 95, BALL); label(d, yx, yk, "1 kg", LIGHT, 44, "mm", "ExtraBold")
        d.rounded_rectangle([sx - 90, yk - 90, sx + 90, yk + 90], radius=16, fill=mixc(SUNC, (150, 120, 50), 0.35))
        label(d, sx, yk, "1 kg", INK, 44, "mm", "ExtraBold")
        label(d, yx, yk + 190, "of you", LIGHT, 40, "mm", "ExtraBold"); label(d, sx, yk + 190, "of the Sun", LIGHT, 40, "mm", "ExtraBold")
        label(d, yx, yk + 250, f"{WKG:.1f} W", BALL, 54, "mm", "ExtraBold"); label(d, sx, yk + 250, f"{SUNWKG:.5f} W", SUNC, 54, "mm", "ExtraBold")
        if el > 1.6:
            b = smooth((el - 1.6) / 0.5)
            label(d, 600, yk - 185, f"× {RATIO_R:,}", LIGHT, int(50 + 40 * b), "mm", "ExtraBold")
        if el > 4.6:
            c = smooth((el - 4.6) / 0.6)
            y2 = 1300
            glow(d, 220, y2, 80, (255, 170, 60), SP_MID, 1.0 + 0.3 * c); dot(d, 220, y2, 80, SUNC)
            label(d, 430, y2 - 26, "the Sun burns its fuel very slowly", LIGHT, 34, "lm", "ExtraBold")
            if el > 10.0:
                dot(d, 372, y2, 4, EARTHC)
                d.line([(372, y2 - 14), (372, y2 - 60)], fill=LIGHT, width=3)
                label(d, 372, y2 - 82, "Earth", LIGHT, 28, "mm")
                label(d, 430, y2 + 28, f"it is enormous: {round(EARTHS, -2):,.0f} Earths of mass", (215, 222, 240), 32, "lm", "SemiBold")

def hook_scene(d, el, t):
    ground(d)
    px, pyb, ph = 320, GY + 190, 620
    heat(d, px, pyb - ph * 1.03, 150, t)
    person(d, px, pyb, ph, t)
    on = 0.0 if el < 0.9 else (0.5 + 0.5 * math.sin(el * 30)) * 0.6 if el < 1.5 else 1.0
    bulb(d, 800, 900, 115, on, SKY_MID)
    d.line([(px + ph * 0.2, pyb - ph * 0.5), (760, 1085)], fill=(95, 100, 112), width=6)
    label(d, 800, 1180, "?", BALL, 110, "mm", "ExtraBold")

def outro_scene(d, el, t):
    ground(d)
    person(d, 170, GY + 400, 300, t)
    heat(d, 170, GY + 400 - 312, 50, t, 3, 30, w=6)
    bulb(d, 400, GY + 220, 60, 1.0, GROUND)
    glow(d, 860, GY + 250, 70, (255, 170, 60), GROUND, 1.25); dot(d, 860, GY + 250, 70, SUNC)
    label(d, 640, GY + 250, f"× {RATIO_R:,}", INK, 50, "mm", "ExtraBold")
    label(d, 640, GY + 310, "per kilogram", INK, 30, "mm", "SemiBold")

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

SPACE = {"food": 0.0, "watts": 0.0, "day": 0.0, "world": 1.0, "sun": 1.0, "twist": 1.0}

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H_PX)); d = ImageDraw.Draw(im)
    sp = SPACE[STAGES[k][0]] if kind == "stage" else 0.0
    bg(d, sp)
    ink = INK if sp < 0.5 else LIGHT
    if kind == "hook":
        hook_scene(d, el, t)
        for j, part in enumerate(["your body heat", "a light bulb?"]):
            d.text((W / 2, 250 + j * 125), part, font=fit(d, part, "ExtraBold", 112, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, 500), "could you power it?", font=font("SemiBold", 46), fill=GREY, anchor="mm")
    elif kind == "stage":
        scene(d, k, el, t)
        sky = Image.new("RGB", (W, TOP - 8)); bg(ImageDraw.Draw(sky), sp); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=ink, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY if sp < 0.3 else (215, 222, 240))
        if el > 1.0: card(d, k)
    else:
        outro_scene(d, el, t)
        for j, part in enumerate([f"you: {RATIO_R:,}× the Sun, per kilo", "which what if next?"]):
            d.text((W / 2, 215 + j * 110), part, font=fit(d, part, "ExtraBold", 92 if j == 0 else 84, W - 80), fill=BALL if j > 0 else INK, anchor="mm")
        d.rounded_rectangle([90, 420, W - 90, 1060], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 475), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate((f"a resting adult of {MASS_KG:.0f} kg: {FOOD_KCAL:,.0f} kcal a day = {WATTS:.0f} W of heat",
                               "every bit of heat caught and turned into electricity",
                               "(real devices catch only a tiny part)",
                               f"LED bulb {LED_W:.0f} W · phone battery {PHONE_WH:.0f} Wh",
                               f"{PEOPLE / 1e9:.1f} billion people (UN) · world electricity ≈ {WORLD_EL_R:,.0f} GW",
                               "the Sun: 3.828 × 10²⁶ W, 1.9884 × 10³⁰ kg (NASA)",
                               "every number worked out two ways")):
            d.text((140, 540 + j * 56), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
        draw_subscribe(d, W, 985, font)
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=ink, anchor="mm")
    d.text((W / 2, 1855), ASSUME, font=fit(d, ASSUME, "Medium", 28, W - 60), fill=(30, 40, 30) if kind != "stage" or sp < 0.5 else (200, 210, 230), anchor="mm")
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
        spoken = text
        for a, b in TTS.items(): spoken = spoken.replace(a, b)
        if not os.path.exists(p): say(spoken, VOICE[0], p, speed=VOICE[1])
        L = dur(p); start = t
        lead = 0.15 if key == "hook" else 0.3
        voice.append((p, t + lead))
        parts = [x for x in re.split(r"(?<=[.?:!])\s+", text) if x]
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        extra = {"hook": 0.5, "s1": 0.5, "s2": 0.5, "s3": 0.6, "s4": 0.6, "s5": 1.0}.get(key, 0.4)   # time to see the numbers land
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.4
    if "--plan" in sys.argv: print([(round(a, 2), round(b, 2), c, k) for a, b, c, k in plan], round(total, 1)); sys.exit()
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    assert 60 <= total <= 70, f"this Short must be 60-70 s (test arm), it is {total:.1f} s"
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    # one sound effect per step: whooshes and thuds only (mix.py refuses anything tonal)
    FX = {"food": ("wind", 0.3), "watts": ("wind", 0.3), "day": ("wind", 0.3), "world": ("wind", 0.3), "sun": ("wind", 0.3), "twist": ("hit", 1.6)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_body_heat.mp4", FPS)
    srt(subs, f"{D}/whatif_body_heat.srt")
    print("total", round(total, 1))
