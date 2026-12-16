"""What If 28 (16 Dec): "What if you tried to drink the whole ocean?" The ocean holds 1.335 billion km3 (NOAA; USGS
1.338 billion) = 1.3 x 10^21 litres. At 2 litres a day you drink 730 L a year and 58,440 L in 80 years; one Olympic pool
(2.5 million L) alone takes 3,422 years. The ocean is 534 trillion pools; gathered into one ball it is 1,366 km wide.
Alone: 1.8 quintillion years, 132 million times the age of the universe. All 8.2 billion people: 16.4 billion L a day,
6,560 pools a day, still 223 million years: start when the first dinosaurs walked. The twist: the ocean would not notice;
it drops 0.017 mm a year (a hair every 4 years) and rivers pour a whole year of everyone's drinking back in 79 minutes.
And seawater makes you thirstier (NOAA). Every number computed two ways in physics_ocean.py.
The camera grows: you and your bottle, a pool to scale, the Earth with its ocean pulled into a ball, a log ladder of time
up past the universe, a timeline back to the dinosaurs, a magnifier on the sea level. Earlier answers stay as small chips
under the title; light sky and green; the red ball is the bottle cap and the marker that runs."""
import math, os, random, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_ocean import (OCEAN_KM3, L_DAY, LIFE_Y, PEOPLE, UNIVERSE_Y, DINO_MY, HAIR_MM, RIVERS_KM3_Y, EARTH_D_KM, MOON_D_KM,
                           year_l, life_l, pool_l, pool_years, ocean_pools, ball_d_km, alone_years, universes, all_day_l,
                           all_day_pools, all_years, all_year_km3, drop_mm_year, river_minutes)
D = "/tmp/claude-0/whatif28"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, SPACE = (90, 95, 110), (250, 250, 252), (14, 18, 40)
SEA, SEA2, POOLC, TILE, SAND, DRY = (40, 110, 200), (25, 80, 165), (90, 190, 235), (225, 238, 245), (232, 212, 160), (175, 145, 105)
EARTHC, LAND, MOONC, HAIRC, BOTTLE = (60, 120, 220), (90, 170, 90), (200, 200, 210), (95, 70, 50), (170, 215, 245)
VOICE = ("am_michael", 1.15)
GY = 1400                                # ground line
WY0, WY1 = 470, 1470                     # the dark space window

YEAR_L, LIFE_L, POOL_YRS, POOLS, BALL_KM = year_l(), life_l(), pool_years(), ocean_pools(), ball_d_km()
ALONE, UNIV, ALL_DAY, ALL_POOLS, ALL_YRS, DROP, RIVER_MIN = (alone_years(), universes(), all_day_l(), all_day_pools(),
                                                            all_years(), drop_mm_year(), river_minutes())
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("you", "2 litres", "a day, every day",
     "You drink about two litres a day. In eighty years: fifty-eight thousand litres.",
     (("2 L", "a day"), (f"{round(LIFE_L, -1):,.0f} L", f"in {LIFE_Y} years")), f"{YEAR_L:.0f} litres every year", "2 L a day"),
    ("pool", f"{round(POOL_YRS, -2):,.0f} years", "for one Olympic pool",
     "One Olympic pool: two and a half million litres. Alone, that takes you three thousand four hundred years.",
     (("2.5 million L", "one Olympic pool"), (f"{POOL_YRS:,.0f} years", "to drink it alone")), f"your whole life: 1/{pool_l() / LIFE_L:.0f} of a pool",
     "3,400 y a pool"),
    ("ocean", f"{POOLS / 1e12:.0f} trillion", "Olympic pools in the ocean",
     "The ocean: one point three billion cubic kilometres. Five hundred and thirty-four trillion pools, "
     "or one ball thirteen hundred kilometres wide.",
     (("1.335 billion km³", "the ocean (NOAA)"), (f"{POOLS / 1e12:.0f} trillion", "Olympic pools")), f"as one ball: {BALL_KM:,.0f} km wide",
     "534 trillion pools"),
    ("alone", "1.8 quintillion", "years, drinking it alone",
     "Alone? One point eight quintillion years. A hundred and thirty million times the age of the universe.",
     (("13.8 billion y", "age of the universe"), (f"{UNIV / 1e6:.0f} million ×", "that, for you")), "1,800,000,000,000,000,000 years",
     "1.8 quintillion y"),
    ("all", f"{ALL_YRS / 1e6:.0f} million years", "if all 8.2 billion of us drink",
     "So everyone helps: eight point two billion people. Still two hundred and twenty-three million years. "
     "We'd have had to start with the first dinosaurs.",
     (("16.4 billion L", "every day"), (f"{ALL_POOLS:,.0f}", "pools a day")), "start: when the first dinosaurs walked", "223 million y"),
    ("twist", "it wouldn't notice", "the ocean, after a year of all of us",
     "The twist: the ocean wouldn't even notice. It drops less than a hair a year, and rivers pour it back in seventy-nine minutes.",
     ((f"{DROP:.3f} mm", "lower in a year"), (f"{RIVER_MIN:.0f} min", "for rivers to refill it")), f"rivers: {RIVERS_KM3_Y:,.0f} km³ every year",
     "back in 79 min"),
    ("salt", "thirstier", "with every sip",
     "And don't try: your kidneys can't make pee as salty as the sea. Every sip makes you thirstier.",
     (("3.5%", "salt in sea water"), ("more out", "than you drank")), "your kidneys can't pee that salty", None),
]
HOOK = "What if you tried to drink the whole ocean?"
OUTRO = "Assumptions: two litres a day each, NOAA's ocean, and nothing flowing back. Which what if next?"
ASSUME = "thought experiment · 2 L a day each · ocean 1.335 billion km³ (NOAA) · 8.2 billion people · nothing flows back"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def loglerp(a, b, u): return math.exp(lerp(math.log(a), math.log(b), u))
def mixc(c1, c2, u): return tuple(int(lerp(c1[i], c2[i], u)) for i in range(3))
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
def person(d, x, y, s=1.0, col=INK):
    w = lambda k: max(1, int(k * s))
    dot(d, x, y - 150 * s, 26 * s, col)
    d.line([(x, y - 124 * s), (x, y - 50 * s)], fill=col, width=w(10))
    d.line([(x, y - 50 * s), (x - 26 * s, y)], fill=col, width=w(10)); d.line([(x, y - 50 * s), (x + 26 * s, y)], fill=col, width=w(10))
    d.line([(x, y - 110 * s), (x - 34 * s, y - 70 * s)], fill=col, width=w(9)); d.line([(x, y - 110 * s), (x + 34 * s, y - 70 * s)], fill=col, width=w(9))
def bottle(d, x, yb, h, fill=BOTTLE, cap=True):
    """A plastic bottle, bottom centre at (x, yb), h px tall, with a red cap."""
    bw = h * 0.32; nh = h * 0.16
    d.rounded_rectangle([x - bw / 2, yb - h + nh, x + bw / 2, yb], radius=max(2, int(bw * 0.25)), fill=fill, outline=(60, 110, 160), width=max(1, int(h / 40)))
    d.polygon([(x - bw / 2, yb - h + nh + 2), (x - bw * 0.18, yb - h + 4), (x + bw * 0.18, yb - h + 4), (x + bw / 2, yb - h + nh + 2)], fill=fill)
    if cap: d.rectangle([x - bw * 0.2, yb - h - h * 0.05, x + bw * 0.2, yb - h + 5], fill=BALL)
def earth(d, x, y, r, col=EARTHC):
    dot(d, x, y, r, col)
    for dx, dy, rr in ((-0.35, -0.2, 0.33), (0.3, 0.25, 0.28), (0.1, -0.45, 0.18)): dot(d, x + dx * r, y + dy * r, rr * r, LAND if col == EARTHC else mixc(LAND, (140, 120, 90), 0.6))
def waves(d, x0, x1, y, col, amp=8, per=60, ph=0.0, width=5):
    pts = [(x, y + amp * math.sin((x / per) * 2 * math.pi + ph)) for x in range(int(x0), int(x1) + 1, 6)]
    d.line(pts, fill=col, width=width, joint="curve")
def tag(d, x, y, txt, col=INK, size=30, anchor="mm", fill=(255, 255, 255)):
    tw = d.textlength(txt, font=font("Bold", size))
    ax = {"mm": x - tw / 2, "lm": x, "rm": x - tw}[anchor]
    d.rounded_rectangle([ax - 12, y - size * 0.75, ax + tw + 12, y + size * 0.75], radius=12, fill=fill)
    d.text((ax, y), txt, font=font("Bold", size), fill=col, anchor="lm")
def counter(d, txt, sub, y=1395):
    tag(d, W / 2, y, txt, BALL, 50); label(d, W / 2, y + 52, sub, LIGHT, 28, "mm", "SemiBold")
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

def years_txt(y):
    for v, w in ((1e18, "quintillion"), (1e15, "quadrillion"), (1e12, "trillion"), (1e9, "billion"), (1e6, "million")):
        if y >= v: return f"{y / v:.1f} {w} years"
    return f"{y:,.0f} years"

def dino(d, x, y, s, col=(70, 90, 60)):
    """A long-necked dinosaur silhouette, feet at y, about 220*s px long."""
    d.ellipse([x - 60 * s, y - 90 * s, x + 60 * s, y - 30 * s], fill=col)                       # body
    d.line([(x + 40 * s, y - 70 * s), (x + 85 * s, y - 150 * s), (x + 100 * s, y - 165 * s)], fill=col, width=int(16 * s), joint="curve")
    d.ellipse([x + 92 * s, y - 178 * s, x + 122 * s, y - 158 * s], fill=col)                    # head
    d.polygon([(x - 50 * s, y - 75 * s), (x - 130 * s, y - 40 * s), (x - 50 * s, y - 45 * s)], fill=col)   # tail
    for lx in (-35, -15, 20, 40): d.rectangle([x + lx * s - 6 * s, y - 45 * s, x + lx * s + 6 * s, y], fill=col)

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "you":         # you, your 2 L bottle to scale, and a grid of bottles: 1 bottle = 1 year (730 L)
        ground(d); s = 300                                      # px per metre
        person(d, 180, GY, 1.75 * s / 176)
        tag(d, 180, GY - 1.75 * s - 44, "you  1.75 m", INK, 30)
        bottle(d, 330, GY, 0.33 * s)
        tag(d, 330, GY - 0.33 * s - 40, "2 L", BALL, 32)
        n = int(LIFE_Y * smooth((el - 1.0) / 4.2))
        x0, y0, dx, dy = 520, 620, 52, 88
        tag(d, 770, 545, "1 bottle = 1 year (730 L)", INK, 30)
        for j in range(n):
            r_, c_ = divmod(j, 10); bottle(d, x0 + c_ * dx, y0 + 70 + r_ * dy, 66)
        litres = n * YEAR_L if n < LIFE_Y else LIFE_L
        counter(d, f"{litres:,.0f} L", f"after {n} years" if n else "a big bottle a day")
        return
    if key == "pool":        # an Olympic pool seen from above, 50 m x 25 m to scale; what you drink empties it from the left
        ground(d)
        x0, x1, y0, y1 = 90, 930, 660, 1080
        d.rectangle([x0 - 14, y0 - 14, x1 + 14, y1 + 14], fill=(240, 240, 235))
        d.rectangle([x0, y0, x1, y1], fill=POOLC)
        p = smooth((el - 1.5) / 4.0); yrs = POOL_YRS * p; xe = x0 + (x1 - x0) * p
        if p > 0: d.rectangle([x0, y0, xe, y1], fill=TILE)
        for j in range(1, 8):
            yy = y0 + (y1 - y0) * j / 8
            for xx in range(x0 + 10, x1 - 10, 24): d.line([(xx, yy), (xx + 12, yy)], fill=(255, 255, 255), width=3)
        xl = x0 + (x1 - x0) * LIFE_L / pool_l()
        d.rectangle([x0, y0, xl, y1], fill=BALL)
        label(d, (x0 + x1) / 2, y0 - 50, "50 m", INK, 30); label(d, x1 + 26, (y0 + y1) / 2, "25 m", INK, 28, "lm")
        tag(d, x0 + 10, y1 + 60, "your whole life: this thin red strip", BALL, 30, "lm")
        if p > 0: ball(d, xe, (y0 + y1) / 2, 14)
        counter(d, f"{yrs:,.0f} years" if p > 0 else "2,500,000 L", "drinking one pool alone" if p > 0 else "one Olympic pool")
        return
    space(d)
    if key == "ocean":       # the Earth's ocean pulled into one ball, Earth, ball and Moon to scale; the Earth dries out
        sc = 270 / (EARTH_D_KM / 2)
        p = smooth((el - 3.6) / 3.0)
        earth(d, 300, 930, 270, mixc(EARTHC, DRY, p))
        rb = BALL_KM / 2 * sc * p
        if rb > 1: dot(d, 720, 930, rb, SEA); d.ellipse([720 - rb * 0.5, 930 - rb * 0.6, 720 - rb * 0.1, 930 - rb * 0.2], fill=(120, 180, 240))
        dot(d, 920, 930, MOON_D_KM / 2 * sc, MOONC)
        label(d, W / 2, 530, "Earth, ocean and Moon: sizes to scale", (190, 195, 215), 28, "mm", "SemiBold")
        label(d, 300, 1240, "Earth", LIGHT, 30); label(d, 920, 1040, "Moon", LIGHT, 30)
        if p > 0.3: label(d, 720, 1000, "all the ocean", (140, 200, 255), 30); label(d, 720, 1040, f"{BALL_KM:,.0f} km", (140, 200, 255), 28, "mm", "SemiBold")
        n = loglerp(1, POOLS, smooth((el - 0.3) / 3.0))
        counter(d, f"{n / 1e12:,.0f} trillion pools" if n > 1e12 else f"{n:,.0f} pools", "in the ocean")
        return
    if key == "alone":       # a ladder of time, each tick 1,000x longer; the red ball climbs past the universe
        ax_, yb, yt = 330, 1330, 600
        lo, hi = 1, 19
        Y = lambda yr: yb - (yb - yt) * (math.log10(yr) - lo) / (hi - lo)
        d.line([(ax_, yb + 10), (ax_, yt - 10)], fill=(120, 130, 170), width=6)
        for e, name in ((1, "10"), (3, "1,000"), (6, "1 million"), (9, "1 billion"), (12, "1 trillion"), (15, "1 quadrillion"), (18, "1 quintillion")):
            y = Y(10 ** e); d.line([(ax_ - 16, y), (ax_ + 16, y)], fill=(160, 170, 210), width=4)
            label(d, ax_ - 30, y, name, (190, 195, 215), 26, "rm", "SemiBold")
        label(d, ax_ - 30, yt - 70, "years", (190, 195, 215), 26, "lm", "SemiBold")
        e = lerp(lo, math.log10(ALONE), smooth((el - 0.4) / 4.6)); yr = 10 ** e
        for v, name, col in ((LIFE_Y, f"your life: {LIFE_Y} years", LIGHT), (POOL_YRS, "one pool: 3,400 years", (140, 200, 255)),
                             (DINO_MY * 1e6, "first dinosaurs: 230 million", (170, 220, 150)), (UNIVERSE_Y, "the universe: 13.8 billion", (255, 220, 120))):
            y = Y(v); d.line([(ax_, y), (ax_ + 50, y)], fill=col, width=3); label(d, ax_ + 62, y, name, col, 30, "lm", "SemiBold")
        y = Y(yr); ball(d, ax_, y, 17)
        if e > 16: label(d, ax_ + 62, Y(ALONE), f"the ocean, alone: × {UNIV / 1e6:.0f} million universes", BALL, 30, "lm")
        counter(d, years_txt(yr), "drinking 2 L a day, alone")
        return

def scene_sky(d, k, el):
    key = STAGES[k][0]
    if key == "all":         # everyone drinks; a timeline back in time: the ball runs back 223 million years, to the dinosaurs
        ground(d)
        X = lambda ma: 960 - ma / 250 * 840
        y = 760
        d.line([(X(250), y), (X(0), y)], fill=INK, width=5)
        for ma in (0, 50, 100, 150, 200, 250):
            d.line([(X(ma), y - 12), (X(ma), y + 12)], fill=INK, width=4)
            label(d, X(ma), y + 40, "now" if ma == 0 else f"{ma}", INK, 26, "mm", "SemiBold")
        label(d, X(125), y + 82, "million years ago", GREY, 26, "mm", "SemiBold")
        dino(d, X(DINO_MY), y - 20, 1.0)
        tag(d, X(DINO_MY) + 20, 560, "first dinosaurs", (60, 90, 50), 30)
        ma = ALL_YRS / 1e6 * smooth((el - 3.8) / 4.0)
        d.line([(X(ma), y), (X(0), y)], fill=BALL, width=9); ball(d, X(ma), y, 17)
        # the crowd: 8.2 billion people, a few hundred drawn
        rnd = random.Random(3)
        for row in range(5):
            for j in range(34):
                px = 50 + j * 29 + (row % 2) * 14 + rnd.randrange(-4, 5); py = 1060 + row * 70
                person(d, px, py, 0.32, mixc(INK, (80, 90, 120), row / 5))
        tag(d, W / 2, 985, "8.2 billion people, 2 L each", INK, 30)
        counter(d, f"{ma:.0f} million years" if el > 3.8 else f"{all_day_l() / 1e9:.1f} billion L a day", "for all of us" if el > 3.8 else "all of us together")
        return
    if key == "twist":       # the sea from the side, a river pouring in, and a magnifier on the sea level
        ground(d)
        land = [(0, 1000), (260, 1010), (470, 1080), (560, GY), (0, GY)]
        d.polygon(land, fill=(120, 185, 105))
        d.rectangle([470, 1090, W, GY], fill=SEA2)
        d.polygon([(470, 1080), (W, 1080), (W, 1110), (560, 1110)], fill=SEA)
        waves(d, 470, W, 1082, (150, 205, 250), 5, 70, el * 3, 4)
        # river: a blue band down the land with moving dashes
        rv = [(0, 990), (260, 1000), (470, 1072)]
        d.line(rv, fill=(70, 150, 230), width=22, joint="curve")
        for j in range(8):
            u = ((el * 0.5 + j / 8) % 1)
            seg = 0 if u < 0.55 else 1; uu = u / 0.55 if seg == 0 else (u - 0.55) / 0.45
            a, b = rv[seg], rv[seg + 1]; x, y = lerp(a[0], b[0], uu), lerp(a[1], b[1], uu)
            d.line([(x - 10, y - 1), (x + 10, y + 1)], fill=(200, 230, 255), width=4)
        tag(d, 180, 950, "rivers", (40, 100, 190), 28)
        # magnifier: the sea level, 1,500x enlarged
        cx, cy, r = 700, 720, 200
        d.line([(cx + 40, cy + r - 10), (820, 1080)], fill=(60, 70, 90), width=5)
        d.ellipse([cx - r - 10, cy - r - 10, cx + r + 10, cy + r + 10], fill=(60, 70, 90))
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(225, 240, 255))
        mag = 1500; sl = cy - 10
        p = smooth((el - 2.2) / 2.0)
        drop = DROP * mag * p                                         # px
        d.chord([cx - r, cy - r, cx + r, cy + r], 0, 180, fill=SEA)   # the water below the centre line
        d.rectangle([cx - r + 40, sl, cx + r - 40, cy], fill=SEA)
        if drop > 0: d.rectangle([cx - r + 30, sl, cx + 40, sl + drop], fill=BALL)
        hr = HAIR_MM * mag / 2
        dot(d, cx + 20, sl - hr - 4, hr, HAIRC)
        label(d, cx + 20, sl - 2 * hr - 30, f"a hair: {HAIR_MM} mm", INK, 26)
        label(d, cx - 120, sl - 30, "sea level", INK, 26)
        if p > 0.3: label(d, cx - 75, sl + drop + 34, f"1 year: {DROP:.3f} mm", LIGHT, 26)
        label(d, cx, cy + r - 40, "× 1,500", LIGHT, 24, "mm", "SemiBold")
        mins = RIVER_MIN * smooth((el - 5.2) / 2.6)
        if el > 5.2: counter(d, f"{mins:.0f} min", "rivers pour a year of drinking back")
        elif p > 0: counter(d, f"−{DROP * p:.3f} mm", "the sea level, after one year")
        else: counter(d, f"{all_year_km3():.1f} km³", "all of us drinking for a year")
        return
    if key == "salt":        # you drink a glass of sea water; to flush its salt your kidneys lose more water than that
        ground(d)
        person(d, 190, GY, 2.4)
        gx, gy = 290, GY - 270                                        # a glass in his hand
        d.polygon([(gx - 26, gy - 70), (gx + 26, gy - 70), (gx + 20, gy + 10), (gx - 20, gy + 10)], fill=(220, 235, 250), outline=(90, 110, 140))
        d.polygon([(gx - 23, gy - 45), (gx + 23, gy - 45), (gx + 20, gy + 8), (gx - 20, gy + 8)], fill=SEA)
        rnd = random.Random(7)
        for j in range(10):                                           # salt grains falling
            x = 230 + rnd.randrange(0, 120); y = 520 + ((el * 120 + rnd.randrange(0, 560)) % 560)
            d.rectangle([x - 5, y - 5, x + 5, y + 5], fill=(255, 255, 255), outline=(200, 205, 215))
        p1, p2 = smooth((el - 0.6) / 1.6), smooth((el - 3.6) / 2.0)
        bx, bw_ = 470, 520
        tag(d, bx, 760, "water in: 1 glass of sea water", INK, 30, "lm")
        d.rounded_rectangle([bx, 800, bx + max(30, bw_ * 0.6 * p1), 870], radius=14, fill=SEA)
        tag(d, bx, 960, "water out: to flush its salt", INK, 30, "lm")
        if p2 > 0: d.rounded_rectangle([bx, 1000, bx + max(30, bw_ * 0.95 * p2), 1070], radius=14, fill=BALL)
        if p2 > 0.8: tag(d, bx + 260, 1160, "more out than in", BALL, 40)
        label(d, bx + 260, 1250, "(drawing, not to scale)", GREY, 24, "mm", "SemiBold")
        counter(d, "3.5% salt", "sea water: saltier than your kidneys can pee")
        return

def hook_scene(d, el):
    ground(d)
    d.polygon([(520, GY), (600, GY - 30), (W, GY - 30), (W, 1800), (520, 1800)], fill=SAND)
    d.rectangle([620, GY - 10, W, 1780], fill=SEA)
    waves(d, 620, W, GY - 12, (150, 205, 250), 7, 80, el * 3, 5)
    person(d, 300, GY, 1.6)
    u = smooth(el / 2.0)                                     # a very long straw, from his mouth into the sea
    mouth = (300 + 20, GY - 150 * 1.6 + 10)
    end = (lerp(380, 860, u), lerp(GY - 220, GY + 160, u))
    d.line([mouth, (lerp(320, 700, u), GY - 300), end], fill=(255, 255, 255), width=12, joint="curve")
    d.line([mouth, (lerp(320, 700, u), GY - 300), end], fill=BALL, width=4, joint="curve")
    bottle(d, 180, GY, 110)

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H_PX)); d = ImageDraw.Draw(im)
    bg(d)
    if kind == "hook":
        hook_scene(d, el)
        for j, part in enumerate(["drink the", "whole ocean:", "how long?"]):
            d.text((W / 2, 250 + j * 112), part, font=fit(d, part, "ExtraBold", 96, W - 70), fill=BALL if j == 2 else INK, anchor="mm")
    elif kind == "stage":
        if STAGES[k][0] in ("all", "twist", "salt"): scene_sky(d, k, el)
        else: scene(d, k, el)
        sky = Image.new("RGB", (W, WY0 - 8)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2: card(d, k)
    else:
        ground(d); person(d, 200, GY, 1.3); bottle(d, 300, GY, 90)
        for j, part in enumerate([f"{ALL_YRS / 1e6:.0f} million years", "and the sea wouldn't notice", "Which what if next?"]):
            d.text((W / 2, 250 + j * 112), part, font=fit(d, part, "ExtraBold", 92 if j == 0 else 76, W - 80), fill=BALL if j == 0 else INK, anchor="mm")
        d.rounded_rectangle([90, 560, W - 90, 1000], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 615), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("2 litres a day each, 8.2 billion people", "ocean: 1.335 billion km³ (NOAA)",
                               "Olympic pool: 2.5 million litres", "no rain or rivers refill it (until the twist)",
                               "the salt ignored (until the end)")):
            d.text((140, 690 + j * 66), "· " + a, font=fit(d, "· " + a, "SemiBold", 36, W - 300), fill=GREY, anchor="lm")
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
        extra = {"s0": 0.6, "s1": 0.7, "s2": 0.8, "s3": 0.8, "s4": 0.7, "s5": 0.8, "s6": 0.7}.get(key, 0.35)   # time to see the counters land
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    # one sound effect per step: whooshes and thuds only (mix.py refuses anything tonal)
    FX = {"you": ("hit", 1.0), "pool": ("wind", 1.5), "ocean": ("wind", 3.6), "alone": ("wind", 0.4), "all": ("hit", 3.8),
          "twist": ("wind", 5.2), "salt": ("hit", 3.6)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_drink_ocean.mp4", FPS)
    srt(subs, f"{D}/whatif_drink_ocean.srt")
    print("total", round(total, 1))
