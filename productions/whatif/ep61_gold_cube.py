"""What If 61 (25 Dec): "What if all the gold ever mined were melted into one cube?" A tight Short (at most 45 s).
All the gold above ground: 224,200 tonnes (World Gold Council, end-Q3 2026), two thirds of it mined since 1950.
Gold is dense: 19.32 g/cm3 (CRC Handbook; NIST), so one litre weighs 19.3 kg, as much as 19 litres of water.
All of it is 11,600 m3: fewer than five Olympic pools (4.6 x 2,500 m3). As one cube: 22.6 m on every side (the WGC's
own "around 22.6 metres"), about a seven-storey building, shorter than a tennis court is long (23.77 m, ITF).
The twist: stand it under the Eiffel Tower (330 m) and all the gold in history does not even reach the first floor (57 m).
Not What If 31 (every human in one cube, 798 m): this cube is tiny, that is the surprise.
Every number two ways in physics_gold_cube.py (mass / density and a cube root | troy ounces of 1.61 cm3, counted in
pools, edge by bisection; they agree). The camera grows: a heap of bars, a balance (1 litre of gold against 19 of
water), pools seen from above, the cube beside a building and a tennis court, then the whole Eiffel Tower. Earlier
answers stay as small chips under the title; light sky and green; the red ball is you, for scale.
Test: hook=vraag; topic=schaal; end=volgende
Length arm: <=45 s
Hook (5 candidates, picked the first: the question itself, short, an everyday thing (gold) against all of history;
the answer only comes at the end):
  1 "What if all the gold ever mined were melted into one cube?"   <- picked (also the YouTube title)
  2 "What if you stacked all the gold in the world on a tennis court?"
  3 "What if every gold ring, bar and coin on Earth became one block?"
  4 "What if all the gold in history had to fit under the Eiffel Tower?"
  5 "What if you could see all the world's gold in one place?"
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep61_gold_cube.py"""
import json, math, os, re, subprocess, sys, urllib.request
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY, with_subscribe, draw_subscribe  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_gold_cube import check, GOLD_T, RHO_G_CM3, POOL_M3, COURT_L, STOREY_M, EIFFEL_H, EIFFEL_F1, EIFFEL_BASE

M1, M2 = check()                         # both methods agree (asserts)
VOL, EDGE, POOLS, LITRE_KG, STOREYS = M1["vol_m3"], M1["edge_m"], M1["pools"], M1["litre_kg"], M1["storeys"]
VOL_R = round(VOL, -2)                   # 11,600 m3
N_WATER = round(LITRE_KG)                # 19 cartons of water balance one litre of gold
FLOORS = int(STOREYS)                    # 7

D = "/tmp/claude-0/whatif61"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
GOLD, GOLD_HI, GOLD_LO, GOLD_TXT = (245, 190, 40), (255, 226, 120), (196, 140, 20), (150, 100, 0)
WATER, DECK, IRON, COURT_C, WALL = (70, 150, 235), (226, 230, 236), (96, 82, 74), (60, 120, 200), (232, 222, 208)
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("mass", f"{GOLD_T:,.0f} t", "all the gold ever mined",
     "Humans have mined two hundred twenty-four thousand tonnes of gold. Two thirds of it since nineteen fifty.",
     ((f"{GOLD_T:,.0f} t", "above ground today"), ("2/3", "mined since 1950")), "World Gold Council, end-Q3 2026", f"{GOLD_T / 1000:.0f}k tonnes"),
    ("litre", f"{LITRE_KG:.1f} kg", "one litre of gold",
     "But gold is dense. One litre weighs nineteen kilos: as much as nineteen cartons of water.",
     ((f"{LITRE_KG:.1f} kg", "1 litre of gold"), ("1 kg", "1 litre of water")), f"gold is {LITRE_KG:.1f}× denser than water", f"1 L = {LITRE_KG:.1f} kg"),
    ("pools", f"{POOLS:.1f} pools", "that is all of it",
     "So all of it, every ring, coin and bar, fills fewer than five Olympic pools.",
     ((f"{VOL_R:,.0f} m³", "all the gold"), (f"{POOL_M3:,} m³", "one Olympic pool")), f"{POOLS:.1f} Olympic pools (50 × 25 × 2 m)", f"{POOLS:.1f} pools"),
    ("cube", f"{EDGE:.1f} m", "the cube, on every side",
     "As one cube: twenty-two point six metres. Shorter than a tennis court is long.",
     ((f"{EDGE:.1f} m", "the gold cube"), (f"{COURT_L} m", "a tennis court")), f"about a {FLOORS}-storey building", f"cube: {EDGE:.1f} m"),
    ("eiffel", "under the first floor", "all the gold in history",
     "Under the Eiffel Tower, all the gold in history doesn't even reach the first floor.",
     ((f"{EDGE:.1f} m", "all the gold"), (f"{EIFFEL_F1:.0f} m", "Eiffel, 1st floor")), f"the tower is {EIFFEL_H:.0f} m tall", None),
]
HOOK = "What if all the gold ever mined were melted into one cube?"
OUTRO = with_subscribe("Assumptions: pure solid gold, no gaps. Which what if next?")
ASSUME = f"thought experiment · {GOLD_T:,.0f} t of gold (WGC) · pure, solid, {RHO_G_CM3} g/cm³ · no gaps"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)

def bg(d):
    for y in range(0, H_PX, 4):
        a = y / H_PX
        d.rectangle([0, y, W, y + 4], fill=tuple(int(SKY1[i] * (1 - a) + SKY2[i] * a) for i in range(3)))
def ground(d, y=GY): d.rectangle([0, y, W, H_PX], fill=GROUND)
def dot(d, x, y, r, col): d.ellipse([x - r, y - r, x + r, y + r], fill=col)
def label(d, x, y, txt, col, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)
def tag(d, x, y, txt, col=INK, size=30, anchor="mm", fill=(255, 255, 255)):
    tw = d.textlength(txt, font=font("Bold", size))
    ax = {"mm": x - tw / 2, "lm": x, "rm": x - tw}[anchor]
    d.rounded_rectangle([ax - 12, y - size * 0.75, ax + tw + 12, y + size * 0.75], radius=12, fill=fill)
    d.text((ax, y), txt, font=font("Bold", size), fill=col, anchor="lm")

def cube(d, x, yb, s, dep=0.28):
    """A gold cube: front face of side s, bottom-left corner at (x, yb), with a top and a right side in perspective."""
    if s < 2: return
    k = s * dep
    d.polygon([(x, yb - s), (x + k, yb - s - k), (x + s + k, yb - s - k), (x + s, yb - s)], fill=GOLD_HI)
    d.polygon([(x + s, yb - s), (x + s + k, yb - s - k), (x + s + k, yb - k), (x + s, yb)], fill=GOLD_LO)
    d.rectangle([x, yb - s, x + s, yb], fill=GOLD)
    if s > 60: d.polygon([(x + s * 0.12, yb - s * 0.9), (x + s * 0.3, yb - s * 0.9), (x + s * 0.16, yb - s * 0.55), (x + s * 0.12, yb - s * 0.55)], fill=GOLD_HI)

def bar(d, x, yb, w, h):
    """A gold bar seen from the side (a trapezium), bottom-centre at (x, yb)."""
    d.polygon([(x - w / 2, yb), (x + w / 2, yb), (x + w * 0.38, yb - h), (x - w * 0.38, yb - h)], fill=GOLD, outline=GOLD_LO)
    d.line([(x - w * 0.3, yb - h + 5), (x + w * 0.3, yb - h + 5)], fill=GOLD_HI, width=4)

def person(d, x, yb, h):
    """You, for scale: a body with the red ball as the head."""
    d.rounded_rectangle([x - h * 0.14, yb - h * 0.72, x + h * 0.14, yb], radius=max(1, int(h * 0.1)), fill=INK)
    dot(d, x, yb - h * 0.86, h * 0.16, BALL)

def carton(d, x, yb, w, h, col, txt=None):
    d.rectangle([x - w / 2, yb - h, x + w / 2, yb], fill=col, outline=INK, width=2)
    if txt: label(d, x, yb - h / 2, txt, INK if col == GOLD else LIGHT, int(w * 0.42), "mm", "ExtraBold")

def building(d, x, yb, ppm, floors=FLOORS):
    w, h = 12 * ppm, floors * STOREY_M * ppm
    d.rectangle([x, yb - h, x + w, yb], fill=WALL, outline=GREY, width=3)
    for f in range(floors):
        fy = yb - (f + 0.5) * STOREY_M * ppm
        for c in range(3):
            cx = x + w * (0.2 + 0.3 * c)
            d.rectangle([cx - w * 0.08, fy - STOREY_M * ppm * 0.25, cx + w * 0.08, fy + STOREY_M * ppm * 0.25], fill=(120, 160, 205))

def eiffel(d, cx, yb, ppm):
    """The Eiffel Tower to scale: 330 m tall, 125 m base, decks at 57, 116 and 276 m."""
    def P(xm, ym): return (cx + xm * ppm, yb - ym * ppm)
    for s in (-1, 1):
        d.polygon([P(s * 62.5, 0), P(s * 38, 0), P(s * 30, 26), P(s * 15, 50), P(s * 15, 57), P(s * 33, 57)], fill=IRON)      # leg to the 1st floor
        d.polygon([P(s * 32, 60), P(s * 15, 60), P(s * 7, 116), P(s * 18, 116)], fill=IRON)                                 # 1st to 2nd floor
    d.polygon([P(-32, 50), P(32, 50), P(33, 60), P(-33, 60)], fill=IRON)                                                    # 1st-floor deck
    d.polygon([P(-19, 112), P(19, 112), P(18, 120), P(-18, 120)], fill=IRON)                                                # 2nd-floor deck
    d.polygon([P(-15, 120), P(15, 120), P(4, 276), P(-4, 276)], fill=IRON)                                                  # the spire
    d.polygon([P(-6, 276), P(6, 276), P(5, 284), P(-5, 284)], fill=IRON)
    d.polygon([P(-3, 284), P(3, 284), P(0.6, 330), P(-0.6, 330)], fill=IRON)
    if ppm > 1.2:
        w = max(2, int(ppm * 0.9))
        for a, b in ((0, 26), (26, 50)):                                                                                    # a hint of the lattice
            for s in (-1, 1): d.line([P(s * (62.5 - a * 0.52), a), P(s * (38 - (a / 26) * 8 if a < 26 else 30), b)], fill=(140, 124, 114), width=w)

def scene(d, k, el, t):
    key = STAGES[k][0]
    if key == "mass":
        ground(d)
        u = smooth((el - 0.2) / 2.6)
        rows = 7; n_all = rows * (rows + 1) // 2; n = int(n_all * u + 0.5); c = 0
        for r in range(rows):                                    # a heap of bars, bottom row first
            for j in range(rows - r):
                if c < n: bar(d, 540 + (j - (rows - r - 1) / 2) * 112, GY + 40 - r * 56, 104, 52)
                c += 1
        tag(d, 540, 800, f"{GOLD_T * u:,.0f} tonnes", GOLD_TXT, 44, "mm")
        if el > 2.9:                                              # the bar under it: one third before 1950, two thirds since
            a = smooth((el - 2.9) / 0.6); x0, x1, y = 120, 960, GY + 130
            d.rounded_rectangle([x0, y - 26, x1, y + 26], radius=12, fill=(255, 255, 255))
            xs = x0 + (x1 - x0) / 3
            d.rounded_rectangle([xs, y - 26, xs + (x1 - xs) * a, y + 26], radius=12, fill=GOLD)
            label(d, (x0 + xs) / 2, y, "before 1950", GREY, 26, "mm")
            if a > 0.6: label(d, (xs + x1) / 2, y, "since 1950: two thirds", INK, 28, "mm")
    elif key == "litre":
        ground(d)
        px, py = 540, GY - 40                                    # the balance: 1 litre of gold against 19 litres of water
        u = smooth((el - 0.5) / 2.2); n = int(N_WATER * u + 0.5)
        ang = math.radians(lerp(-13, 0, n / N_WATER)); L = 320
        lx, ly = px - L * math.cos(ang), py + L * math.sin(ang)
        rx, ry = px + L * math.cos(ang), py - L * math.sin(ang)
        d.polygon([(px - 60, GY), (px + 60, GY), (px, py)], fill=GREY)
        d.line([(lx, ly), (rx, ry)], fill=INK, width=14)
        carton(d, lx, ly - 8, 120, 170, GOLD, "1 L")
        tag(d, lx, ly - 215, "gold", GOLD_TXT, 34, "mm")
        for j in range(n):                                       # the cartons of water arrive one by one
            col_, row = j % 5, j // 5
            carton(d, rx - 124 + col_ * 62, ry - 8 - row * 88, 58, 84, WATER)
        if n: tag(d, rx, ry - 8 - 4 * 88 - 40, f"{n} L of water", BLUE, 32, "mm")
    elif key == "pools":
        d.rounded_rectangle([70, 520, W - 70, 1400], radius=30, fill=DECK)
        u = smooth((el - 0.2) / 2.4); filled = POOLS * u
        pw, ph = 400, 200
        for j in range(5):                                       # five pools from above; the gold fills 4.6 of them
            x = 115 + (j % 2) * 450 if j < 4 else 340
            y = 560 + (j // 2) * 250
            d.rectangle([x, y, x + pw, y + ph], fill=WATER, outline=(255, 255, 255), width=6)
            for ln in range(1, 8): d.line([(x + 6, y + ln * ph / 8), (x + pw - 6, y + ln * ph / 8)], fill=(150, 200, 250), width=2)
            f = min(1, max(0, filled - j))
            if f > 0: d.rectangle([x + 6, y + 6, x + 6 + (pw - 12) * f, y + ph - 6], fill=GOLD)
            if j == 0: label(d, x + pw / 2, y + ph + 22, "50 m × 25 m, 2 m deep", GREY, 24, "mm")
        tag(d, 540, 1345, f"{filled:.1f} pools of gold", GOLD_TXT, 38, "mm")
    elif key == "cube":
        ground(d)
        ppm = 15.0; s = EDGE * ppm; x0 = 470
        u = smooth((el - 0.3) / 1.0)
        cx0, cy = 60, GY + 78                                    # the tennis court, seen from the side, on the ground in front
        d.rectangle([cx0, cy - 14, cx0 + COURT_L * ppm, cy + 14], fill=COURT_C, outline=(255, 255, 255), width=3)
        d.line([(cx0 + COURT_L * ppm / 2, cy - 30), (cx0 + COURT_L * ppm / 2, cy + 14)], fill=(255, 255, 255), width=4)
        label(d, cx0 + COURT_L * ppm / 2, cy + 44, f"tennis court: {COURT_L} m long", INK, 28, "mm")
        building(d, 90, GY, ppm)
        tag(d, 90 + 6 * ppm, GY - FLOORS * STOREY_M * ppm - 40, f"{FLOORS} storeys", INK, 28, "mm")
        person(d, 380, GY, 1.75 * ppm * 1.6)                     # drawn 1.6x so the red ball stays visible
        cube(d, x0, GY, s * u)
        if u >= 1:
            d.line([(x0, GY - s - 110), (x0 + s, GY - s - 110)], fill=INK, width=4)
            for xx in (x0, x0 + s): d.line([(xx, GY - s - 124), (xx, GY - s - 96)], fill=INK, width=4)
            tag(d, x0 + s / 2, GY - s - 150, f"{EDGE:.1f} m", GOLD_TXT, 40, "mm")
            if el > 2.6:                                          # the cube's edge laid on the court: shorter
                a = smooth((el - 2.6) / 0.6)
                d.rectangle([cx0, cy - 8, cx0 + EDGE * ppm * a, cy + 8], fill=GOLD)
    elif key == "eiffel":
        ground(d)
        z = smooth((el - 0.1) / 1.6)
        ppm = math.exp(lerp(math.log(15.0), math.log(2.4), z))   # the camera grows: from the cube to the whole tower
        eiffel(d, 540, GY, ppm)
        s = EDGE * ppm
        cube(d, 540 - s / 2, GY, s)
        if z >= 1:
            fy = GY - EIFFEL_F1 * ppm
            d.line([(540 + 34 * ppm, fy), (790, fy)], fill=INK, width=3)
            tag(d, 800, fy, f"1st floor: {EIFFEL_F1:.0f} m", INK, 28, "lm")
            d.line([(540 + s / 2 + 14, GY - s / 2), (690, GY - s / 2)], fill=INK, width=3)
            tag(d, 700, GY - s / 2, f"all the gold: {EDGE:.1f} m", GOLD_TXT, 28, "lm")
            tag(d, 250, GY - 300 * ppm, f"Eiffel Tower {EIFFEL_H:.0f} m", INK, 28, "mm")
            person(d, 300, GY, 40)
            label(d, 300, GY + 30, "you (not to scale)", INK, 22, "mm")

def hook_scene(d, el, t):
    ground(d)
    u = smooth(el / 1.0)
    for j in range(5): bar(d, 150 + j * 70 + 300 * u * (j / 4), GY + 150 - (j % 2) * 20, 110 * (1 - u * 0.6), 52 * (1 - u * 0.6))
    s = 330
    d.rectangle([540 - s / 2, GY - 60 - s, 540 + s / 2, GY - 60], outline=GOLD_LO, width=8)
    cube(d, 540 - s * u / 2, GY - 60, s * u, 0.2)
    label(d, 540, GY - 60 - s / 2, "?", INK, 200, "mm", "ExtraBold")

def outro_scene(d, el, t):
    ground(d)
    cube(d, 110, GY + 260, 150)
    label(d, 185, GY + 300, f"{EDGE:.1f} m", INK, 36, "mm", "ExtraBold")
    eiffel(d, 860, GY + 320, 0.95)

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
        hook_scene(d, el, t)
        for j, part in enumerate(["all the gold", "ever mined", "in one cube?"]):
            d.text((W / 2, 230 + j * 118), part, font=fit(d, part, "ExtraBold", 108, W - 70), fill=BALL if j == 2 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, 590), "how big is it?", font=font("SemiBold", 46), fill=GREY, anchor="mm")
    elif kind == "stage":
        scene(d, k, el, t)
        sky = Image.new("RGB", (W, TOP - 8)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.0: card(d, k)
    else:
        outro_scene(d, el, t)
        for j, part in enumerate([f"all the gold: a {EDGE:.1f} m cube", "Which what if next?"]):
            d.text((W / 2, 215 + j * 110), part, font=fit(d, part, "ExtraBold", 92, W - 80), fill=BALL if j > 0 else INK, anchor="mm")
        d.rounded_rectangle([90, 420, W - 90, 1010], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 475), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate((f"{GOLD_T:,.0f} t above ground (World Gold Council, Q3 2026)",
                               f"pure, solid gold: {RHO_G_CM3} g/cm³ (CRC; NIST)",
                               "one solid block, no gaps",
                               f"Olympic pool {POOL_M3:,} m³ · tennis court {COURT_L} m (ITF)",
                               f"Eiffel Tower {EIFFEL_H:.0f} m, first floor {EIFFEL_F1:.0f} m",
                               "every number worked out two ways")):
            d.text((140, 540 + j * 56), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
        draw_subscribe(d, W, 940, font)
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
        lead = 0.15 if key == "hook" else 0.3
        voice.append((p, t + lead))
        parts = [x for x in re.split(r"(?<=[.?:!])\s+", text) if x]
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        extra = {"hook": 0.5, "s0": 0.4, "s3": 0.6, "s4": 0.9}.get(key, 0.3)   # time to see the numbers land
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.4
    if "--plan" in sys.argv: print([(round(a, 2), round(b, 2), c, k) for a, b, c, k in plan], round(total, 1)); sys.exit()
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    assert 35 <= total <= 45.5, f"this Short must be 35-45 s, it is {total:.1f} s"
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    # one sound effect per step: whooshes and thuds only (mix.py refuses anything tonal)
    FX = {"mass": ("hit", 0.3), "litre": ("hit", 0.5), "pools": ("wind", 0.3), "cube": ("hit", 0.9), "eiffel": ("wind", 0.2)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_gold_cube.mp4", FPS)
    srt(subs, f"{D}/whatif_gold_cube.srt")
    print("total", round(total, 1))
