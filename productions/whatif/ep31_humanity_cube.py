"""What If 31 (17 Dec): "What if every human on Earth stood packed into one giant cube?" Squeeze out every gap: an average
adult (62 kg, Walpole et al. 2012) as dense as water is 62 litres, a cube 40 cm wide, the size of a carry-on bag (IATA
56x45x25 cm, 63 L). A million people: a cube 40 m wide, 25 Olympic pools. A billion: 1,000x the people but only 10x wider,
396 m, as tall as the Empire State Building (381 m roof). All 8.2 billion (UN WPP 2024): 0.51 km^3, a cube 798 m on every
side, almost the Burj Khalifa (828 m), as wide as Central Park (805 m). The twist: the Grand Canyon (4.17 trillion m^3,
NPS) could hold 8,200 of these cubes. Every number two ways in physics_cube.py.
The camera grows: you next to a carry-on bag, the million-cube over an Olympic pool, the billion-cube next to the Empire
State Building, everyone next to the Burj Khalifa, the cube from above in Central Park, then 8,200 cubes filling the Grand
Canyon. Earlier answers stay as small chips under the title; light sky and green; the red ball is you."""
import math, os, random, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_cube import (PEOPLE, MASS, CARRY, POOL_M3, ESB_ROOF, ESB_TIP, BURJ, PARK_L, PARK_W, CANYON_M3,
                          vol, side, pools, canyon_cubes, park_fit)
D = "/tmp/claude-0/whatif31"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE, WATER = (90, 95, 110), (250, 250, 252), (40, 110, 230), (90, 170, 240)
CUBE_F, CUBE_T, CUBE_S, CUBE_L = (245, 178, 140), (255, 214, 186), (214, 140, 105), (150, 80, 55)   # the cube of people
TOWER, TOWER2 = (120, 130, 150), (95, 105, 125)
CITY, BLOCK, PARK, RIVER = (226, 226, 232), (205, 205, 214), (110, 180, 95), (120, 175, 235)
ROCK, ROCK2, ROCKD = (200, 110, 70), (230, 150, 95), (70, 38, 30)
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area

S_YOU, S_M, S_B, S_ALL = side(), side(1e6), side(1e9), side(PEOPLE)
N_CAN = canyon_cubes()
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("you", f"{S_YOU * 100:.0f} cm", "you, with every gap squeezed out",
     "Start with you. Squeeze out every gap, and you're sixty-two litres: a cube forty centimetres wide. Carry-on size.",
     ((f"{vol() * 1000:.0f} L", "you, packed"), (f"{CARRY[0] * CARRY[1] * CARRY[2] * 1000:.0f} L", "a carry-on bag")), f"a cube {S_YOU * 100:.0f} cm on every side", f"you: {S_YOU * 100:.0f} cm"),
    ("million", f"{S_M:.0f} m", "one million people",
     "A million people: a cube forty metres wide. Enough to fill twenty-five Olympic pools.",
     ((f"{vol(1e6):,.0f} m³", "1 million people"), (f"{pools(1e6):.0f}", "Olympic pools")), f"a cube {S_M:.0f} m on every side", f"1 million: {S_M:.0f} m"),
    ("billion", f"{S_B:.0f} m", "one billion people",
     "A billion people. A thousand times more, but only ten times wider: as tall as the Empire State Building.",
     ((f"{S_B:.0f} m", "1 billion people"), (f"{ESB_ROOF:.0f} m", "Empire State (roof)")), "1,000× the people = only 10× wider", f"1 billion: {S_B:.0f} m"),
    ("all", f"{S_ALL:.0f} m", f"all {PEOPLE / 1e9:.1f} billion of us",
     "And all eight point two billion of us? A cube eight hundred metres tall. Almost the Burj Khalifa.",
     ((f"{vol(PEOPLE) / 1e9:.2f} km³", f"{PEOPLE / 1e9:.1f} billion people"), (f"{BURJ:.0f} m", "Burj Khalifa")), f"a cube {S_ALL:.0f} m on every side", f"all: {S_ALL:.0f} m"),
    ("park", "Central Park", "where the cube would fit",
     "Where would it fit? Central Park in New York is eight hundred metres wide. All of humanity, in one city park.",
     ((f"{S_ALL:.0f} m", "the cube"), (f"{PARK_W:.0f} m", "Central Park, wide")), f"{park_fit():.0f} cubes in a row fill the park", "1 park"),
    ("canyon", f"{round(N_CAN, -2):,.0f} ×", "the Grand Canyon holds us",
     "Now drop it into the Grand Canyon. The canyon could hold eight thousand of these cubes. We'd be a pebble.",
     ((f"{CANYON_M3 / 1e12:.2f} trillion m³", "the Grand Canyon"), (f"{round(N_CAN, -2):,.0f}", "cubes of all of us")), f"all of humanity fills {1 / N_CAN:.3%} of it", None),
]
HOOK = "What if every human on Earth stood packed into one giant cube?"
OUTRO = "Assumptions: everyone counted as an average adult of sixty-two kilos, as dense as water, with no gaps at all. Which what if next?"
ASSUME = f"thought experiment · {PEOPLE / 1e9:.1f} billion people · {MASS:.0f} kg each · as dense as water · no gaps"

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
def arrow(d, x0, y0, x1, y1, col, width=6, head=20):
    d.line([(x0, y0), (x1, y1)], fill=col, width=width)
    a = math.atan2(y1 - y0, x1 - x0)
    d.polygon([(x1, y1), (x1 - head * math.cos(a - 0.45), y1 - head * math.sin(a - 0.45)), (x1 - head * math.cos(a + 0.45), y1 - head * math.sin(a + 0.45))], fill=col)
def tag(d, x, y, txt, col=INK, size=30, anchor="mm", fill=(255, 255, 255)):
    tw = d.textlength(txt, font=font("Bold", size))
    ax = {"mm": x - tw / 2, "lm": x, "rm": x - tw}[anchor]
    d.rounded_rectangle([ax - 12, y - size * 0.75, ax + tw + 12, y + size * 0.75], radius=12, fill=fill)
    d.text((ax, y), txt, font=font("Bold", size), fill=col, anchor="lm")
def person(d, x, y, s=1.0, col=INK, head=None):
    """A stick figure standing on y, 176*s px tall; head=BALL draws the red ball (you) as the head."""
    w = lambda k: max(1, int(k * s))
    if head: ball(d, x, y - 150 * s, 26 * s)
    else: dot(d, x, y - 150 * s, 26 * s, col)
    d.line([(x, y - 124 * s), (x, y - 50 * s)], fill=col, width=w(10))
    d.line([(x, y - 50 * s), (x - 26 * s, y)], fill=col, width=w(10)); d.line([(x, y - 50 * s), (x + 26 * s, y)], fill=col, width=w(10))
    d.line([(x, y - 110 * s), (x - 38 * s, y - 70 * s)], fill=col, width=w(9)); d.line([(x, y - 110 * s), (x + 38 * s, y - 70 * s)], fill=col, width=w(9))
DEPTH = 0.28                              # the cube's receding edges (cabinet view), as a share of its side
def cube(d, x, y, s, grow=1.0, dots=True):
    """A cube of people standing on y, its front face from x to x+s px; grow 0..1 fills it from the bottom up."""
    if s < 2: dot(d, x, y - 1, 2, CUBE_L); return
    k = s * DEPTH; h = s * grow
    d.polygon([(x + s, y), (x + s + k, y - k), (x + s + k, y - k - h), (x + s, y - h)], fill=CUBE_S, outline=CUBE_L)
    d.polygon([(x, y - h), (x + k, y - h - k), (x + s + k, y - h - k), (x + s, y - h)], fill=CUBE_T, outline=CUBE_L)
    d.rectangle([x, y - h, x + s, y], fill=CUBE_F, outline=CUBE_L, width=max(1, int(s / 120)))
    if dots and s > 60:                   # a hint of people inside: little heads in rows
        n = 9; st = s / n
        for i in range(n):
            for j in range(n):
                cy = y - (j + 0.5) * st
                if cy < y - h + st * 0.3: continue
                dot(d, x + (i + 0.5) * st, cy, max(1.5, st * 0.16), (228, 150, 115))
def size_mark(d, x, y0, y1, txt, col=INK, side_="r", size=30):
    """A vertical measuring line from y0 to y1 at x, with a label beside it."""
    d.line([(x, y0), (x, y1)], fill=col, width=3)
    for yy in (y0, y1): d.line([(x - 12, yy), (x + 12, yy)], fill=col, width=3)
    if side_ == "r": tag(d, x + 18, (y0 + y1) / 2, txt, col, size, "lm")
    else: tag(d, x - 18, (y0 + y1) / 2, txt, col, size, "rm")
def scale_bar(d, x, y, px_per_m, metres, txt):
    L = metres * px_per_m
    d.line([(x, y), (x + L, y)], fill=INK, width=4)
    for xx in (x, x + L): d.line([(xx, y - 10), (xx, y + 10)], fill=INK, width=4)
    label(d, x + L / 2, y + 30, txt, INK, 26, "mm", "SemiBold")

def suitcase(d, x, y, s):                 # IATA cabin bag, front view: 45 cm wide, 56 cm tall
    w, h = CARRY[1] * s, CARRY[0] * s
    d.rounded_rectangle([x, y - h, x + w, y], radius=int(w * 0.1), fill=(45, 70, 120), outline=INK, width=3)
    for k in (0.3, 0.7): d.line([(x + w * k, y - h + 12), (x + w * k, y - 12)], fill=(70, 100, 160), width=5)
    d.rectangle([x + w * 0.35, y - h - h * 0.2, x + w * 0.65, y - h - h * 0.2 + 10], fill=INK)
    d.line([(x + w * 0.38, y - h - h * 0.2), (x + w * 0.38, y - h)], fill=INK, width=5); d.line([(x + w * 0.62, y - h - h * 0.2), (x + w * 0.62, y - h)], fill=INK, width=5)
def empire(d, cx, y, s):
    """The Empire State Building, side view, to scale: 381 m to the roof, the mast to 443 m."""
    tiers = [(130, 0, 25), (95, 25, 90), (60, 90, 320), (42, 320, 360), (28, 360, ESB_ROOF)]
    for wm, h0, h1 in tiers: d.rectangle([cx - wm * s / 2, y - h1 * s, cx + wm * s / 2, y - h0 * s], fill=TOWER, outline=TOWER2)
    d.rectangle([cx - 5 * s, y - 420 * s, cx + 5 * s, y - ESB_ROOF * s], fill=TOWER2)
    d.line([(cx, y - 420 * s), (cx, y - ESB_TIP * s)], fill=TOWER2, width=max(2, int(2 * s)))
    for wm, h0, h1 in tiers[1:3]:        # windows
        for yy in range(int(h0 * s) + 6, int(h1 * s), 10): d.line([(cx - wm * s / 2 + 5, y - yy), (cx + wm * s / 2 - 5, y - yy)], fill=TOWER2, width=1)
def burj(d, cx, y, s):
    """The Burj Khalifa, side view, to scale: 828 m, stepping in as it rises."""
    steps = [(70, 0), (58, 150), (46, 300), (34, 440), (22, 560), (12, 640)]
    for (wm, h0), nxt in zip(steps, steps[1:] + [(0, 700)]):
        d.rectangle([cx - wm * s / 2, y - nxt[1] * s, cx + wm * s / 2, y - h0 * s], fill=TOWER, outline=TOWER2)
    d.polygon([(cx - 6 * s, y - 700 * s), (cx + 6 * s, y - 700 * s), (cx, y - BURJ * s)], fill=TOWER2)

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

def scene(d, k, el):
    key = STAGES[k][0]
    g = smooth((el - 0.4) / 2.2)                          # the cube fills up from the bottom
    if key == "you":                                      # 400 px per metre: you, the bag, your cube
        s = 400; ground(d)
        person(d, 230, GY, 1.75 * s / 176, head=BALL)
        tag(d, 230, TOP + 40, "you, 1.75 m", INK, 30)
        suitcase(d, 470, GY, s); label(d, 470 + CARRY[1] * s / 2, GY - CARRY[0] * s * 1.2 - 40, "carry-on bag", INK, 28)
        cube(d, 760, GY, S_YOU * s, g)
        if g > 0.98: size_mark(d, 760 - 30, GY, GY - S_YOU * s, f"{S_YOU * 100:.0f} cm", BALL, "l", 30)
        label(d, 760 + S_YOU * s * 0.64, GY - S_YOU * s * (1 + DEPTH) - 50, "you, packed", BALL, 30)
        scale_bar(d, 700, GY + 60, s, 0.5, "50 cm")
        return
    if key == "million":                                  # 10 px per metre: a 40 m cube, an Olympic pool under it
        s = 10; ground(d)
        x0 = 330
        d.rectangle([140, GY + 30, 140 + 50 * s, GY + 30 + 2 * s], fill=WATER, outline=BLUE, width=2)
        label(d, 140 + 25 * s, GY + 85, "Olympic pool, 50 m × 25 m × 2 m", INK, 26, "mm", "SemiBold")
        cube(d, x0, GY, S_M * s, g)
        person(d, 230, GY, 1.75 * s / 176, head=BALL); tag(d, 230, GY - 60, "you", BALL, 26)
        if g > 0.98:
            size_mark(d, x0 + S_M * s * (1 + DEPTH) + 30, GY, GY - S_M * s, f"{S_M:.0f} m", BALL, "r", 32)
            tag(d, x0 + S_M * s / 2, GY - S_M * s * (1 + DEPTH) - 40, f"= {pools(1e6):.0f} Olympic pools", INK, 32)
        return
    if key == "billion":                                  # 1.3 px per metre: next to the Empire State Building
        s = 1.3; ground(d)
        empire(d, 165, GY, s); tag(d, 165, GY - ESB_TIP * s - 40, "Empire State", INK, 28)
        x0 = 300
        cube(d, x0, GY, S_B * s, g)
        if g > 0.98: size_mark(d, x0 + S_B * s * (1 + DEPTH) + 24, GY, GY - S_B * s, f"{S_B:.0f} m", BALL, "l", 30)
        cube(d, 960, GY, S_M * s, 1.0, dots=False); label(d, 985, GY + 34, "1 million", INK, 24, "mm", "SemiBold")
        scale_bar(d, 300, GY + 100, s, 100, "100 m")
        return
    if key == "all":                                      # 0.74 px per metre: next to the Burj Khalifa
        s = 0.74; ground(d)
        burj(d, 120, GY, s)
        x0 = 230
        cube(d, x0, GY, S_ALL * s, g)
        tag(d, 120, GY - BURJ * s - 70, "Burj Khalifa", INK, 26); tag(d, 120, GY - BURJ * s - 28, f"{BURJ:.0f} m", INK, 26)
        if g > 0.98: size_mark(d, x0 + S_ALL * s * (1 + DEPTH) + 20, GY, GY - S_ALL * s, f"{S_ALL:.0f} m", BALL, "l", 30)
        if el > 2.8:                                      # the billion-cube, drawn into it as an outline
            b = S_B * s; bx = x0 + 30; u = smooth((el - 2.8) / 0.6)
            d.rectangle([bx, GY - b * u, bx + b, GY], outline=INK, width=4)
            if el > 3.4: tag(d, bx + b / 2, GY - b / 2, "1 billion", INK, 26)
        scale_bar(d, 700, GY + 100, s, 200, "200 m")
        return
    if key == "park":                                     # Central Park from above, to scale (simplified map)
        y0, y1 = TOP + 10, 1470
        d.rounded_rectangle([30, y0, W - 30, y1], radius=40, fill=CITY)
        s = (y1 - y0 - 70) / PARK_L                       # px per metre, the park's length fits the window
        pw, ph = PARK_W * s, PARK_L * s; px, py = W / 2 - pw / 2, y0 + 35
        for gx in range(60, W - 60, 34):
            for gy in range(int(y0) + 30, int(y1) - 20, 22):
                if not (px - 10 < gx + 26 and gx < px + pw + 10): d.rectangle([gx, gy, gx + 26, gy + 14], fill=BLOCK)
        d.rectangle([30, y0 + 40, 52, y1 - 40], fill=RIVER); d.rectangle([W - 52, y0 + 40, W - 30, y1 - 40], fill=RIVER)
        d.rectangle([px, py, px + pw, py + ph], fill=PARK, outline=(70, 130, 60), width=3)
        d.ellipse([px + pw * 0.25, py + ph * 0.45, px + pw * 0.75, py + ph * 0.58], fill=WATER)   # the reservoir
        c = S_ALL * s
        n = park_fit(); u = smooth((el - 3.4) / 1.8)
        for j in range(1, int(n)):                        # ghosts: how many fit along the park
            if u * (n - 1) >= j - 0.5:
                yy = py + ph - c * (j + 1)
                d.rectangle([px + (pw - c) / 2, yy, px + (pw + c) / 2, yy + c], outline=CUBE_L, width=3)
        cy = py + ph - c
        d.rectangle([px + (pw - c) / 2, cy, px + (pw + c) / 2, cy + c], fill=CUBE_T, outline=CUBE_L, width=3)
        tag(d, px + pw + 24, cy + c / 2, f"all of us: {S_ALL:.0f} m", BALL, 30, "lm")
        tag(d, px - 24, py + ph * 0.3, f"{PARK_L / 1000:.1f} km long", INK, 28, "rm")
        d.line([(px, py - 14), (px + pw, py - 14)], fill=INK, width=3)
        tag(d, px + pw / 2, py + 26, f"{PARK_W:.0f} m wide", INK, 26)
        label(d, W / 2, y1 - 24, "Central Park, New York · seen from above · to scale", INK, 24, "mm", "SemiBold")
        return
    if key == "canyon":                                   # the canyon's volume as a grid of humanity cubes
        y0, y1 = TOP + 10, 1470
        d.rounded_rectangle([30, y0, W - 30, y1], radius=40, fill=ROCKD)
        cols = 100; n = int(round(N_CAN)); rows = math.ceil(n / cols)
        gx0, gy0 = 70, y0 + 120; cw = (W - 140) / cols; chh = min(cw, (y1 - 90 - gy0) / rows)
        shown = int(n * smooth((el - 1.0) / 3.2))
        for i in range(shown):
            r, c = divmod(i, cols); x = gx0 + c * cw; y = gy0 + r * chh
            d.rectangle([x, y, x + cw - 2, y + chh - 2], fill=ROCK2 if (r + c) % 2 else ROCK)
        d.rectangle([gx0 - 1, gy0 - 1, gx0 + cw, gy0 + chh], fill=BALL)    # one cube: all of us
        if el > 0.6: tag(d, gx0 + cw + 14, gy0 - 50, "this one square = all 8.2 billion of us", BALL, 30, "lm")
        d.line([(gx0 + cw / 2, gy0 - 30), (gx0 + cw / 2, gy0 - 4)], fill=BALL, width=3)
        if shown >= n: tag(d, W / 2, y1 - 50, f"about {round(n, -2):,} squares = the Grand Canyon", INK, 32)
        return

def hook_scene(d, el):
    ground(d)
    rnd = random.Random(7)
    for i in range(70):                                   # a crowd walking in
        x = rnd.randrange(60, W - 60); yy = GY + rnd.randrange(-6, 6); sc = rnd.uniform(0.45, 0.6)
        person(d, x + 40 * math.sin(el * 2 + i), yy, sc, col=(60, 66, 90))
    person(d, 540, GY + 10, 0.62, head=BALL)
    s = 500 * smooth(el / 1.4)                            # the cube's outline grows behind them
    if s > 4:
        x = W / 2 - s * (1 + DEPTH) / 2; k = s * DEPTH
        for pts in ([(x, GY - 120), (x + s, GY - 120), (x + s, GY - 120 - s), (x, GY - 120 - s), (x, GY - 120)],
                    [(x, GY - 120 - s), (x + k, GY - 120 - s - k), (x + s + k, GY - 120 - s - k), (x + s, GY - 120 - s)],
                    [(x + s + k, GY - 120 - s - k), (x + s + k, GY - 120 - k), (x + s, GY - 120)]):
            d.line(pts, fill=CUBE_L, width=6)
        label(d, W / 2 - k / 2 + k, GY - 120 - s / 2, "?", CUBE_L, int(max(30, s * 0.4)), "mm", "ExtraBold")

def outro_scene(d):
    ground(d)
    s = 0.4; burj(d, 200, GY, s); cube(d, 300, GY, S_ALL * s, 1.0)
    person(d, 960, GY, 0.6, head=BALL)

_bk = {}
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
        for j, part in enumerate(["every human", "in one cube:", "how big?"]):
            d.text((W / 2, 230 + j * 105), part, font=fit(d, part, "ExtraBold", 100, W - 70), fill=BALL if j == 2 else INK, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        sky = Image.new("RGB", (W, TOP - 8)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2: card(d, k)
    else:
        outro_scene(d)
        for j, part in enumerate(["all of us:", f"a {S_ALL:.0f} m cube", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 76, W - 80), fill=BALL if j == 1 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 830], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate((f"{PEOPLE / 1e9:.1f} billion people (UN, 2024)", f"everyone an average adult, {MASS:.0f} kg",
                               "as dense as water: 62 kg = 62 litres", "packed with no gaps at all")):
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
        extra = {"s0": 0.8, "s1": 0.8, "s2": 0.8, "s3": 1.0, "s4": 1.2, "s5": 1.2}.get(key, 0.35)   # time to see the numbers land
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    # one sound effect per step: whooshes and thuds only (mix.py refuses anything tonal)
    FX = {"you": ("hit", 2.7), "million": ("hit", 2.7), "billion": ("hit", 2.7), "all": ("hit", 2.7), "park": ("wind", 0.4), "canyon": ("wind", 1.0)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, os.environ.get("MUSIC", f"{D}/m749.mp3"), total, f"{D}/whatif_humanity_cube.mp4", FPS)
    srt(subs, f"{D}/whatif_humanity_cube.srt")
    print("total", round(total, 1))
