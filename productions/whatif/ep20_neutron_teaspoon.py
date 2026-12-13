"""What If 20 (13 Dec): "What if a teaspoon of neutron star landed on Earth?" Neutron-star matter, about 4 x 10^17 kg
per cubic metre (NASA), times a 5 mL teaspoon: two billion tonnes. Weighed step by step on a seesaw against cars, the
Empire State Building and all 8.3 billion people (the spoon still wins); as rock it would be a cube taller than the
Burj Khalifa. Then what happens: its own pull (13.6 g one metre away), the pressure under it (150,000 times the
pressure at the centre of the Earth), so it sinks: 19 minutes to the centre, 38 to the other side, and back, again
and again. Every number computed two ways in physics_neutron.py (the fall reuses physics_tunnel.py, What If 4).
Honest framing: we keep the spoonful packed tight; in reality it would blow apart at once in a huge explosion.
The camera grows from a teaspoon (centimetres) to skyscrapers to the whole Earth; earlier answers stay as small chips
under the title. The red ball is the spoonful."""
import math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_neutron import (RHO, SPOON, CAR, ESB, PEOPLE, PERSON, BURJ, ESB_H, P_CORE, G0, mass, cars, esbs, humans,
                             cube, radius, pull, equal_d, pressure)
from physics_tunnel import steps as tunnel_steps, CMB
D = "/tmp/claude-0/whatif20"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, STEEL, ROCKC, DIRT = (90, 95, 110), (250, 250, 252), (170, 178, 195), (150, 140, 130), (130, 95, 70)
CRUST, MANTLE, OUTER, INNER = (150, 110, 80), (215, 120, 60), (245, 175, 60), (255, 225, 120)
VOICE = ("am_michael", 1.15)
GY = 1400

M, NCARS, NESB, NHUM, CUBE, RB = mass(), cars(), esbs(), humans(), cube(), radius()
PULL1, EQD, PRESS = pull(1.0) / G0, equal_d(), pressure()
TS = tunnel_steps(); T_CENTRE, T_SIDE, VMAX = TS["t_through_prem"] / 2, TS["t_through_prem"], TS["v_max_prem"]
XCORE = PRESS / P_CORE
def mmin(t): return f"{t / 60:.0f} min"
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("spoon", f"{M / 1e12:.0f} billion tonnes", "one 5 mL teaspoon of neutron star",
     "A neutron star packs more than our Sun into a ball the size of a city. One teaspoon of it: two billion tonnes.",
     (("4×10¹⁷ kg/m³", "neutron star"), ("5 mL", "one teaspoon")), "the same spoon of water: 5 grams", f"spoon: {M / 1e12:.0f} billion t"),
    ("cars", f"{NCARS / 1e9:.1f} billion cars", f"at {CAR / 1e3:.1f} tonnes each",
     "That is as heavy as one point three billion cars.",
     ((f"{CAR / 1e3:.1f} t", "one car"), (f"{NCARS / 1e9:.1f} billion", "cars")), "all on one teaspoon", f"{NCARS / 1e9:.1f} billion cars"),
    ("esb", f"{round(NESB, -1):,.0f}", "Empire State Buildings",
     "Or six thousand Empire State Buildings.",
     ((f"{ESB / 1e9 * 1e3:,.0f},000 t", "one building"), (f"{round(NESB, -1):,.0f}", "buildings")), "365,000 short tons each (official)", f"{round(NESB, -1):,.0f} Empire States"),
    ("people", f"{NHUM:.1f}×", "all 8.3 billion people",
     "Put every person on Earth on the other side. The spoon still wins. Almost four times over.",
     ((f"{PEOPLE * PERSON / 1e12:.2f} billion t", "all of us"), (f"{M / 1e12:.0f} billion t", "the spoon")), f"8.3 billion people × {PERSON:.0f} kg", f"{NHUM:.1f}× all humans"),
    ("cube", f"{CUBE:.0f} m", "a cube of rock, same weight",
     "Made of rock, it would be a block nine hundred metres tall. Taller than the Burj Khalifa.",
     ((f"{CUBE:.0f} m", "each side"), (f"{BURJ:.0f} m", "Burj Khalifa")), f"granite, 2,700 kg per m³", f"rock cube {CUBE:.0f} m"),
    ("pull", f"{PULL1:.1f} g", "its pull, one metre away",
     "Stand one metre from it, and it pulls you sideways thirteen times harder than the Earth pulls you down.",
     (("1 g", "the whole Earth"), (f"{PULL1:.1f} g", "the spoon, 1 m away")), f"stronger than Earth's pull within {EQD:.1f} m", f"{PULL1:.1f} g at 1 m"),
    ("press", f"{round(XCORE, -4):,.0f}×", "the pressure at Earth's centre",
     "All that weight rests on a spot the size of a coin. A hundred and fifty thousand times the pressure at the centre of the Earth.",
     ((f"{2 * RB * 100:.1f} cm", "a ball this wide"), ("5.6×10¹⁶ Pa", "under it")), "rock gives way at about 2×10⁸ Pa", f"{round(XCORE, -4):,.0f}× Earth's core"),
    ("sink", f"{T_CENTRE / 60:.0f} minutes", "to the centre of the Earth",
     "So it sinks. Through rock, like a stone through air. Nineteen minutes to the centre, at thirty-six thousand kilometres an hour.",
     ((f"{round(VMAX * 3.6, -2):,.0f} km/h", "top speed"), (f"{T_CENTRE / 60:.0f} min", "to the centre")), "the rock slows it by 0.001%", f"centre in {T_CENTRE / 60:.0f} min"),
    ("swing", f"{T_SIDE / 60:.0f} minutes", "to the other side of the Earth",
     "Thirty-eight minutes after landing, it reaches the other side of the planet. Stops. And falls back. Again and again.",
     ((f"{T_SIDE / 60:.0f} min", "to the other side"), (f"{2 * T_SIDE / 60:.0f} min", "there and back")), "a 2 cm ball, swinging through the planet", None),
]
HOOK = "What if a teaspoon of neutron star landed on Earth?"
OUTRO = "We kept it packed tight. In reality, it would blow apart in a giant explosion. Which what if next?"
ASSUME = "4×10¹⁷ kg/m³ (NASA) · stays packed (really: it explodes) · no friction · Earth's spin ignored"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)
def bg(d):
    for y in range(0, H, 4):
        a = y / H; d.rectangle([0, y, W, y + 4], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
def ground(d, y=GY): d.rectangle([0, y, W, H], fill=GROUND)
def dot(d, x, y, r, col): d.ellipse([x - r, y - r, x + r, y + r], fill=col)
def ball(d, x, y, r):
    dot(d, x, y, r, BALL)
    if r > 8: d.ellipse([x - r * 0.55, y - r * 0.6, x - r * 0.15, y - r * 0.2], fill=(255, 170, 150))
    d.ellipse([x - r, y - r, x + r, y + r], outline=INK, width=max(1, int(min(3, r / 6))))
def label(d, x, y, txt, col=INK, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)

def spoon(d, x, y, s, ball_r=None):
    """A teaspoon lying on its side, bowl centred on (x, y); s = pixels per cm (the bowl is ~4 cm long)."""
    d.ellipse([x - 2.1 * s, y - 1.2 * s, x + 2.1 * s, y + 1.2 * s], fill=STEEL, outline=INK, width=3)
    d.polygon([(x + 1.9 * s, y - 0.35 * s), (x + 11 * s, y - 0.2 * s), (x + 11 * s, y + 0.35 * s), (x + 1.9 * s, y + 0.3 * s)], fill=STEEL, outline=INK)
    d.ellipse([x - 1.6 * s, y - 0.8 * s, x + 1.6 * s, y + 0.8 * s], fill=(205, 210, 222))
    if ball_r: ball(d, x, y - ball_r * 0.35, ball_r)

def car_icon(d, x, y, s=1.0):
    d.rounded_rectangle([x - 70 * s, y - 40 * s, x + 70 * s, y - 8 * s], radius=max(1, int(10 * s)), fill=(70, 130, 220))
    d.polygon([(x - 38 * s, y - 40 * s), (x - 22 * s, y - 66 * s), (x + 28 * s, y - 66 * s), (x + 46 * s, y - 40 * s)], fill=(70, 130, 220))
    d.polygon([(x - 28 * s, y - 42 * s), (x - 17 * s, y - 60 * s), (x + 2 * s, y - 60 * s), (x + 2 * s, y - 42 * s)], fill=(200, 228, 255))
    for wx in (x - 40 * s, x + 40 * s): dot(d, wx, y - 8 * s, 16 * s, INK); dot(d, wx, y - 8 * s, 7 * s, (180, 180, 190))

def esb_icon(d, x, ybase, h, col=(120, 128, 150)):
    """The Empire State Building to scale: h = pixels for 443 m (tip). Setbacks roughly as built."""
    u = h / 443.0
    tiers = ((130, 0, 25), (110, 25, 85), (80, 85, 320), (60, 320, 352), (38, 352, 381), (14, 381, 400))
    for w_, a, b in tiers: d.rectangle([x - w_ / 2 * u, ybase - b * u, x + w_ / 2 * u, ybase - a * u], fill=col)
    d.line([(x, ybase - 400 * u), (x, ybase - 443 * u)], fill=col, width=max(1, int(4 * u)))

def burj_icon(d, x, ybase, h, col=(150, 160, 185)):
    u = h / 828.0
    tiers = ((70, 0, 150), (55, 150, 330), (40, 330, 500), (26, 500, 600), (14, 600, 660))
    for w_, a, b in tiers: d.rectangle([x - w_ / 2 * u, ybase - b * u, x + w_ / 2 * u, ybase - a * u], fill=col)
    d.polygon([(x - 6 * u, ybase - 660 * u), (x + 6 * u, ybase - 660 * u), (x, ybase - 828 * u)], fill=col)

def person(d, x, yfeet, hp, col=INK, lean=0.0):
    """Stick person hp pixels tall; lean tilts the body sideways (radians, + = to the right)."""
    hr = hp * 0.12; sx, sy = math.sin(lean), math.cos(lean)
    hip = (x + sx * hp * 0.45, yfeet - sy * hp * 0.45); neck = (x + sx * hp * 0.78, yfeet - sy * hp * 0.78)
    w = max(2, int(hp / 22))
    d.line([(x - hp * 0.12, yfeet), hip, (x + hp * 0.12, yfeet)], fill=col, width=w, joint="curve")
    d.line([hip, neck], fill=col, width=w)
    d.line([(neck[0] - hp * 0.18, neck[1] + hp * 0.16), neck, (neck[0] + hp * 0.18 + sx * hp * 0.2, neck[1] + hp * 0.16 - sx * hp * 0.1)], fill=col, width=w)
    dot(d, neck[0] + sx * hr, neck[1] - sy * hr * 1.05, hr, col)

def arrow(d, x0, y0, x1, y1, col, w=8):
    d.line([(x0, y0), (x1, y1)], fill=col, width=w)
    a = math.atan2(y1 - y0, x1 - x0); L = 26
    d.polygon([(x1, y1), (x1 - L * math.cos(a - 0.45), y1 - L * math.sin(a - 0.45)), (x1 - L * math.cos(a + 0.45), y1 - L * math.sin(a + 0.45))], fill=col)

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

def seesaw(d, el, key):
    """The spoon on the left; cars / buildings / people pile up on the right while a counter runs. Cars and buildings
    level the seesaw when the count is reached; all of humankind does not."""
    ground(d)
    px, py, L = W / 2, 1290, 430
    target = {"cars": NCARS, "esb": NESB, "people": 1 / NHUM}[key]
    u = smooth((el - 0.3) / 2.4)
    frac = u if key != "people" else u * target           # fraction of the spoon's weight on the right
    ang = math.radians(14) * (1 - frac)                     # left end down while the spoon is heavier
    d.polygon([(px - 60, GY), (px + 60, GY), (px, py)], fill=(110, 90, 70))
    lx, ly = px - L * math.cos(ang), py + L * math.sin(ang); rx, ry = px + L * math.cos(ang), py - L * math.sin(ang)
    d.line([(lx, ly), (rx, ry)], fill=(120, 80, 50), width=18)
    nx, ny = -math.sin(ang), -math.cos(ang)                 # up, perpendicular to the plank
    cx, cy = lx + 60 * math.cos(ang) + nx * 30, ly - 60 * math.sin(ang) + ny * 30
    spoon(d, cx + 40, cy + 6, 12)
    ball(d, cx + 40, cy - 6, 16)
    label(d, cx + 60, cy - 70, "the spoon", BALL, 32)
    bx, by = rx - 110 * math.cos(ang) + nx * 10, ry + 110 * math.sin(ang) + ny * 10
    if key == "cars":
        for j in range(3):
            car_icon(d, bx + (j - 1) * 30, by - j * 44, 0.8)
        n = max(1, NCARS * u)
        txt = f"× {n:,.0f}" if n < 1e6 else f"× {n / 1e9:.2f} billion" if n >= 1e8 else f"× {n / 1e6:,.0f} million"
    elif key == "esb":
        esb_icon(d, bx, by, 240)
        n = max(1, NESB * u); txt = f"× {n:,.0f}"
    else:
        for j in range(30):
            r_, c_ = divmod(j, 10)
            person(d, bx - 120 + c_ * 26, by - r_ * 52, 46, INK)
        txt = "all 8.3 billion of us"
    d.text((W - 260, 880), txt, font=fit(d, txt, "ExtraBold", 56, 460), fill=INK, anchor="mm")
    if key == "people" and el > 3.0:
        label(d, 280, 960, "still heavier!", BALL, 46, wt="ExtraBold")

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "spoon":           # close-up: the spoon on a ruler, centimetres
        ground(d)
        s = 64; x0 = 90
        d.rectangle([x0 - 10, GY - 80, x0 + 14 * s + 10, GY - 10], fill=(250, 230, 150), outline=INK, width=2)
        for c in range(15):
            d.line([(x0 + c * s, GY - 80), (x0 + c * s, GY - 56)], fill=INK, width=2)
            d.text((x0 + c * s, GY - 36), f"{c}", font=font("SemiBold", 24), fill=INK, anchor="mm")
        d.text((x0 + 14 * s + 4, GY - 36), "cm", font=font("SemiBold", 24), fill=INK, anchor="lm")
        sx, sy = x0 + 2.6 * s, GY - 175
        spoon(d, sx, sy, s)
        r = RB * 100 * s                                  # the ball to scale (2.1 cm wide)
        drop = smooth((el - 0.2) / 0.8)
        ball(d, sx, lerp(sy - 600, sy - r * 0.4, drop), r)
        if el > 1.0:
            label(d, sx, sy - r - 60, "5 mL, a ball 2.1 cm wide", INK, 34, wt="Bold")
        # counter: tonnes
        n = M / 1e3 * smooth((el - 1.0) / 2.5)
        txt = f"{n / 1e9:.2f} billion t" if n >= 1e8 else f"{n / 1e6:,.0f} million t" if n >= 1e6 else f"{n:,.0f} t"
        d.text((W / 2, 760), txt, font=font("ExtraBold", 84), fill=BALL, anchor="mm")
        d.text((W / 2, 850), "on the scale", font=font("SemiBold", 38), fill=GREY, anchor="mm")
        # the neutron star itself, Manhattan-sized: a small inset
        if el > 0.0:
            d.rounded_rectangle([W - 330, 470, W - 50, 660], radius=24, fill=(14, 18, 40))
            dot(d, W - 190, 545, 38, (190, 205, 255)); dot(d, W - 190, 545, 26, LIGHT)
            label(d, W - 190, 625, "neutron star: 20 km", LIGHT, 24, wt="SemiBold")
        return
    if key in ("cars", "esb", "people"):
        seesaw(d, el, key); return
    if key == "cube":            # the camera grows: from a person to skyscrapers; the cube of rock rises
        zoom = smooth((el - 0.2) / 2.2)
        span = math.exp(lerp(math.log(12.0), math.log(1250.0), zoom))   # metres of height shown above the ground
        s = 820 / span; base = GY
        ground(d)
        X = lambda dx: 60 + dx * s                          # metres to the right of you -> screen x
        xs = {"cube": X(488), "esb": X(1110), "burj": X(1400)}
        cw = CUBE * s; grow = smooth((el - 2.0) / 1.2)       # the cube of rock, side CUBE metres, rises
        if xs["cube"] - cw / 2 < W and grow > 0:
            d.rectangle([xs["cube"] - cw / 2, base - cw * grow, xs["cube"] + cw / 2, base], fill=ROCKC, outline=INK, width=3)
        if xs["esb"] - 70 * s < W: esb_icon(d, xs["esb"], base, ESB_H * s)
        if xs["burj"] - 40 * s < W: burj_icon(d, xs["burj"], base, BURJ * s)
        person(d, 60, base, max(3, 1.75 * s))
        ball(d, X(2.0), base - max(6, RB * s), max(6, RB * s))
        if span < 60: label(d, 60, base - 1.75 * s - 40, "you", INK, 34)
        if span > 300: label(d, 30, base + 44, "you + the spoon (2 cm), far left", INK, 32, anchor="lm")
        ye, yb_ = base - ESB_H * s - 30, base - BURJ * s - 30
        if ESB_H * s > 120 and ye > 520:
            label(d, xs["esb"], ye - 36, "Empire State", INK, 30); label(d, xs["esb"], ye, "443 m", INK, 30)
        if BURJ * s > 120 and yb_ > 520:
            label(d, min(xs["burj"], W - 100), yb_ - 36, "Burj Khalifa", INK, 30); label(d, min(xs["burj"], W - 100), yb_, "828 m", INK, 30)
        if grow > 0.9 and cw > 100:
            label(d, xs["cube"], base - cw - 34, f"rock cube {CUBE:.0f} m", BALL, 36, wt="ExtraBold")
        return
    if key == "pull":            # 100 px per metre: the ball, you 1 m away leaning in; the 3.7 m circle; force arrows
        ground(d)
        s = 100; bx = 640; by = GY - 14
        rr = EQD * s * smooth((el - 2.0) / 1.0)
        if rr > 5:
            d.arc([bx - rr, by - rr, bx + rr, by + rr], 180, 360, fill=BALL, width=4)
            if rr > EQD * s * 0.95:
                label(d, bx + rr - 8, by - 30, f"{EQD:.1f} m", BALL, 30, anchor="rm")
                label(d, bx, by - rr - 70, "inside the red line it pulls", BALL, 32)
                label(d, bx, by - rr - 30, "harder than the whole Earth", BALL, 32)
        ball(d, bx, by, 14)
        px_ = bx - 1.0 * s
        person(d, px_, GY, 1.75 * s, INK, 0.3 * smooth((el - 1.2) / 1.0))
        d.line([(px_, GY + 40), (bx, GY + 40)], fill=INK, width=3)
        for xx in (bx, px_): d.line([(xx, GY + 28), (xx, GY + 52)], fill=INK, width=3)
        label(d, (bx + px_) / 2, GY + 80, "1 m", INK, 32)
        ox, oy = 110, 720                                    # force arrows, 40 px per g
        a1 = smooth((el - 0.4) / 0.6)
        if a1 > 0.05: arrow(d, ox, oy, ox, oy + 40 + 40 * a1, (40, 110, 40), 8)
        label(d, ox + 24, oy + 70, "Earth: 1 g (down)", (40, 110, 40), 30, anchor="lm")
        a2 = smooth((el - 0.9) / 1.0)
        if a2 > 0.05: arrow(d, ox, oy, ox + 40 * PULL1 * a2, oy, BALL, 10)
        label(d, ox, oy - 40, f"the spoon: {PULL1:.1f} g (sideways)", BALL, 32, anchor="lm")
        return
    if key == "press":           # the ball presses into the ground; a log-scale ladder of pressures
        ground(d, GY)
        bx = 200; r = 30
        sink = 10 * smooth((el - 0.5) / 1.0)
        for j in range(6):                                    # cracks
            a = math.radians(200 + j * 28); L = 40 + 30 * (j % 2)
            if el > 0.8: d.line([(bx, GY), (bx + math.cos(a) * L * 1.4, GY - math.sin(a) * L * 0.6)], fill=INK, width=3)
        ball(d, bx, GY - r + sink, r)
        label(d, bx, GY - 2 * r - 30, "2.1 cm", INK, 30)
        items = (("air pressure", 1.013e5, GREY), ("rock gives way", 2e8, GREY), ("Earth's centre", P_CORE, INK), ("under the spoon", PRESS, BALL))
        x0, x1, y0 = 380, W - 60, 620
        lo, hi = 4.0, math.log10(PRESS) + 0.3
        for j, (lab, p, col) in enumerate(items):
            yy = y0 + j * 160; f = smooth((el - 0.6 - 0.5 * j) / 0.8)
            w_ = (x1 - x0) * (math.log10(p) - lo) / (hi - lo) * f
            d.rounded_rectangle([x0, yy, x1, yy + 50], radius=25, fill=(255, 255, 255), outline=INK, width=2)
            if w_ > 50: d.rounded_rectangle([x0, yy, x0 + w_, yy + 50], radius=25, fill=col)
            d.text((x0, yy - 12), lab, font=font("Bold", 32), fill=INK, anchor="ls")
            e = math.floor(math.log10(p)); mnt = p / 10 ** e
            d.text((x1, yy - 12), f"{mnt:.1f}×10{str(e).translate(str.maketrans('0123456789', '⁰¹²³⁴⁵⁶⁷⁸⁹'))} Pa", font=font("ExtraBold", 32), fill=col, anchor="rs")
        label(d, (x0 + x1) / 2, y0 + 4 * 160 - 10, "each step on the bar: ×10", GREY, 28, wt="SemiBold")
        return
    if key in ("sink", "swing"):  # the Earth in cross-section; the camera grows from the ground to the whole planet
        if key == "sink":
            zoom = smooth((el - 0.2) / 1.8)
        else:
            zoom = 1.0
        Rpx_full = 430; cy_full = 1010
        Rpx = math.exp(lerp(math.log(6000), math.log(Rpx_full), zoom))
        cx = W / 2; cy = lerp(GY, cy_full - Rpx_full, zoom) + Rpx     # the surface slides up from the ground line
        for rf, col in ((1.0, GROUND), (0.985, MANTLE), (CMB / 6.371e6, OUTER), (1221.5 / 6371, INNER)):
            r_ = Rpx * rf
            d.ellipse([cx - r_, cy - r_, cx + r_, cy + r_], fill=col)
        if zoom > 0.6:
            label(d, cx + Rpx * 0.62, cy - Rpx * 0.45, "mantle", INK, 28)
            label(d, cx + Rpx * 0.37, cy + Rpx * 0.12, "core", INK, 28)
        # the fall: x(t) along the vertical diameter, from PREM fall times (top -> centre -> bottom -> back)
        if key == "sink":
            tt = T_CENTRE * smooth((el - 1.6) / 3.2) * 1.0
        else:
            tt = T_CENTRE + (2 * T_SIDE - T_CENTRE) * smooth((el - 0.3) / 5.4)
        yb = depth_at(tt)                                    # fraction of R below the top (0..2)
        top = cy - Rpx
        yend = top + Rpx * min(2, max(yb, 0)) if key == "sink" else cy + Rpx
        d.line([(cx, top), (cx, yend)], fill=INK, width=3)
        ball(d, cx, top + Rpx * yb, 16)
        tmin = tt / 60
        d.rounded_rectangle([W / 2 - 230, 470, W / 2 + 230, 560], radius=30, fill=(255, 255, 255))
        d.text((W / 2, 515), f"after {tmin:.0f} min", font=font("ExtraBold", 50), fill=INK, anchor="mm")
        if key == "swing":
            if tt >= T_SIDE * 0.98: label(d, cx + 30, cy + Rpx + 30, "the other side", BALL, 34, anchor="lm")
        return

_TAB = None
def depth_at(t):
    """Fraction of the radius fallen at time t (0 = landing spot, 1 = centre, 2 = other side; then back), from the PREM
    fall (physics_tunnel.t_energy), tabulated once and interpolated."""
    global _TAB
    if _TAB is None:
        from physics_tunnel import t_energy, R as RT
        _TAB = [(0.0, 0.0)] + [(t_energy(RT * f / 30), f / 30) for f in range(1, 31)]
    period = 2 * T_SIDE; t = t % period
    if t > T_SIDE: t = period - t                            # coming back the same way
    if t > T_CENTRE: return 2 - depth_at(T_SIDE - t)
    for (t0, f0), (t1, f1) in zip(_TAB, _TAB[1:]):
        if t <= t1: return f0 + (f1 - f0) * (t - t0) / max(1e-9, t1 - t0)
    return 1.0

def hook_scene(d, el):
    ground(d)
    s = 40
    drop_ = smooth(el / 1.6)
    y = lerp(700, GY - 60, drop_)
    spoon(d, 380, y, s, ball_r=34)
    if drop_ < 0.98:
        for j in range(3): d.line([(330 + j * 50, y - 90 - j * 10), (330 + j * 50, y - 170 - j * 10)], fill=(255, 255, 255), width=4)
    else:
        for j in range(7):
            a = math.radians(180 + j * 30); d.line([(380 + math.cos(a) * 140, GY - 10 + math.sin(a) * 50), (380 + math.cos(a) * 200, GY - 10 + math.sin(a) * 80)], fill=INK, width=4)

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    bg(d)
    if kind == "hook":
        hook_scene(d, el)
        for j, part in enumerate(["a teaspoon of", "neutron star", "landed on Earth?"]):
            d.text((W / 2, 250 + j * 115), part, font=fit(d, part, "ExtraBold", 100, W - 60), fill=BALL if j == 1 else INK, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k)
        if el > 1.2: card(d, k)
    else:
        hook_scene(d, 5)
        cx, cy, r = W / 2, 990, 250                         # the spoonful still swinging through the Earth
        for rf, col in ((1.0, GROUND), (0.985, MANTLE), (CMB / 6.371e6, OUTER), (1221.5 / 6371, INNER)):
            d.ellipse([cx - r * rf, cy - r * rf, cx + r * rf, cy + r * rf], fill=col)
        d.line([(cx, cy - r), (cx, cy + r)], fill=INK, width=3)
        ball(d, cx, cy - r + r * depth_at(el * 600), 12)
        for j, part in enumerate(["2 billion tonnes", "through the Earth in 38 min", "Which what if next?"]):
            d.text((W / 2, 235 + j * 115), part, font=fit(d, part, "ExtraBold", 92 if j == 0 else 66, W - 80), fill=BALL if j == 0 else INK, anchor="mm")
        d.text((W / 2, 640), "Really it would explode: we kept it packed.", font=fit(d, "Really it would explode: we kept it packed.", "SemiBold", 40, W - 100), fill=GREY, anchor="mm")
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
    if not os.environ.get("KEEP") and not AUDIO_ONLY: [os.remove(f"{D}/f/{f}") for f in os.listdir(f"{D}/f")]  # KEEP=1: only draw missing frames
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
        extra = {"hook": 0.6, "s4": 0.6, "s8": 0.8}.get(key, 0.3)     # time to see the spoon land, the cube rise, the swing
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--plan" in sys.argv: print([(round(a, 2), round(b, 2), k, n) for a, b, k, n in plan], round(total, 2)); sys.exit()
    if "--frames" in sys.argv:
        for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(",")): frame((int(x * FPS), plan))
        print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    fxs = []  # (sound, start s, volume, length s): whooshes and thuds only, one per step
    for (s_, e, kind, k) in plan:
        if kind == "hook": fxs.append(("hit", s_ + 1.5, 0.35, 1.2))            # the spoon lands
        elif kind == "stage":
            key = STAGES[k][0]
            fxs.append(("hit", s_ + 0.9, 0.3, 1.2) if key in ("spoon", "press") else ("wind", s_ + 0.2, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_neutron.mp4", FPS)
    srt(subs, f"{D}/whatif_neutron.srt")
    print("total", round(total, 1))
