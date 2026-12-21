"""What If 44 (21 Dec): "What if all the water on Earth were gathered into one ball?" Every ocean, glacier, lake, river
and cloud: 1,386 million km3 (USGS Water Science School; Shiklomanov in Gleick 1993), 96.5% of it in the oceans. As one
ball it is 1,383 km across (USGS rounds to "about 1,385 km"): longer than Texas from top to bottom (801 miles = 1,289 km,
Texas Almanac). Next to Earth (12,742 km, NASA) it is a marble: 9.2x narrower, 0.13% of Earth's volume. Set on the
ground, its top stands 3.5x higher than the Space Station (about 400 km, NASA). The Moon (3,474.8 km, NASA) is 2.5x
wider; almost 16 water balls make one Moon. Fresh water is only 2.5% (35.0 million km3): a ball of 406 km, just up to the
Space Station. The twist: most of that is ice or underground; the lakes and rivers we use every day hold 93,100 km3 (1/150
of one percent of all water): a ball 56 km across, about 6 Everests (8,849 m).
Every number two ways in physics_water_ball.py (closed form | the ball sliced into thin discs plus bisection; fresh water
added up from its parts | from USGS's own percentages).
The camera grows: drops flying into one ball, the ball next to Texas, a marble beside Earth, the ball standing on Earth's
curve above the Space Station's orbit, the Moon with 16 balls, the fresh-water ball touching the orbit, then down to 56 km
next to six stacked Everests. Earlier answers stay as small chips under the title; light sky and green; the red ball is
you (in the hook and the outro).
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep44_water_ball.py"""
import math, os, random, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_water_ball import (ALL_KM3, EARTH_R, MOON_R, ISS_KM, EVEREST_KM, TEXAS_MI, check)

D = "/tmp/claude-0/whatif44"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
WATER, WATER_D, WATER_L, MOON_C, MOON_D, SAND, ROCK, SNOW = ((40, 120, 235), (20, 80, 180), (140, 200, 255), (196, 196, 202),
                                                             (160, 160, 168), (236, 206, 140), (120, 110, 105), (248, 250, 255))
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area

M1, M2 = check()                         # both methods, asserted to agree
DIAM, D_FRESH, D_LR = M1["d"], M1["d_fresh"], M1["d_lr"]
EARTH_X, EARTH_SHARE, MOON_X, MOON_N = M1["earth_x"], M1["earth_share"], M1["moon_x"], 1 / M1["moon_share"]
ISS_X, TEXAS_KM, FRESH, FRESH_SHARE = M1["iss_x"], M1["texas_km"], M1["fresh"], M1["fresh_share"]
LR, LR_FRAC, EVEREST_N, OCEAN_SHARE = M1["lr"], 1 / M1["lr_share"] / 100, M1["everest_x"], M1["ocean_share"]

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("volume", f"{ALL_KM3 / 1e6:,.0f} M km³", "all the water on Earth",
     "Every ocean, glacier, lake, river and cloud. One thousand three hundred and eighty-six million cubic kilometres of water.",
     ((f"{ALL_KM3 / 1e6:,.0f} M km³", "all water (USGS)"), (f"{OCEAN_SHARE:.1%}", "in the oceans")), "oceans, ice, rivers, clouds… even you", f"{ALL_KM3 / 1e6:,.0f} M km³"),
    ("diam", f"{DIAM:,.0f} km", "across, as one ball",
     "Pulled into one ball, it would be thirteen hundred and eighty-three kilometres across. Longer than Texas, top to bottom.",
     ((f"{DIAM:,.0f} km", "the water ball"), (f"{TEXAS_KM:,.0f} km", "Texas, north to south")), "longer than Texas from top to bottom", f"{DIAM:,.0f} km wide"),
    ("earth", f"{EARTH_X:.0f}× smaller", "than Earth, across",
     "But next to Earth, it's a marble. Nine times narrower. Just zero point one three percent of Earth's volume.",
     ((f"{2 * EARTH_R:,.0f} km", "Earth (NASA)"), (f"{EARTH_SHARE:.2%}", "of Earth's volume")), "a blue marble next to Earth", f"{EARTH_SHARE:.2%} of Earth"),
    ("iss", f"{ISS_X:.1f}×", "higher than the Space Station",
     "Set it down on the ground, and its top would stand three and a half times higher than the Space Station.",
     ((f"{DIAM:,.0f} km", "top of the ball"), (f"{ISS_KM:.0f} km", "Space Station (NASA)")), "astronauts would look up at it", f"{ISS_X:.1f}× the ISS"),
    ("moon", f"1/{MOON_N:.0f}", "of the Moon",
     "Even the Moon is two and a half times wider. It takes almost sixteen water balls to make one Moon.",
     ((f"{2 * MOON_R:,.0f} km", "the Moon (NASA)"), (f"{MOON_X:.1f}×", "wider than the ball")), f"≈ {MOON_N:.0f} water balls = 1 Moon", f"1/{MOON_N:.0f} Moon"),
    ("fresh", f"{D_FRESH:.0f} km", "all the fresh water",
     "But almost all of it is salty. The fresh water, two and a half percent, makes a ball four hundred and six kilometres across. Just up to the Space Station.",
     ((f"{FRESH / 1e6:.1f} M km³", f"fresh: {FRESH_SHARE:.1%}"), (f"{D_FRESH:.0f} km", "as one ball")), "mostly ice and groundwater", f"fresh: {D_FRESH:.0f} km"),
    ("twist", f"{D_LR:.0f} km", "lakes and rivers",
     "And most of that is ice, or underground. The lakes and rivers we use every day? A ball just fifty-six kilometres across. Six Everests.",
     ((f"{round(LR, -2):,.0f} km³", "fresh lakes + rivers"), (f"1/{round(LR_FRAC, -1):.0f}", "of 1% of all water")), f"≈ {EVEREST_N:.0f} Everests stacked ({EVEREST_KM * 1000:,.0f} m)", None),
]
HOOK = "What if all the water on Earth were pulled into one ball?"
OUTRO = "Assumptions: the USGS estimate, every drop packed into one perfect ball. Which what if next?"
ASSUME = f"thought experiment · USGS: {ALL_KM3 / 1e6:,.0f} million km³ of water · one perfect ball · fresh = {FRESH_SHARE:.1%}"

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

def person(d, x, y, s=1.0, col=INK, head=BALL):
    """A stick figure standing on y, 176*s px tall; the red ball (you) is the head."""
    w = lambda k: max(1, int(k * s))
    if head: ball(d, x, y - 150 * s, 26 * s)
    else: dot(d, x, y - 150 * s, 26 * s, col)
    d.line([(x, y - 124 * s), (x, y - 50 * s)], fill=col, width=w(10))
    d.line([(x, y - 50 * s), (x - 26 * s, y)], fill=col, width=w(10)); d.line([(x, y - 50 * s), (x + 26 * s, y)], fill=col, width=w(10))
    d.line([(x, y - 110 * s), (x - 38 * s, y - 70 * s)], fill=col, width=w(9)); d.line([(x, y - 110 * s), (x + 38 * s, y - 70 * s)], fill=col, width=w(9))

def wball(d, x, y, r, ghost=False):
    """The water ball: a blue sphere with a darker rim and a highlight; `ghost` draws it pale (the earlier, bigger ball)."""
    if ghost:
        d.ellipse([x - r, y - r, x + r, y + r], fill=(185, 210, 240), outline=(140, 170, 215), width=4); return
    dot(d, x, y, r, WATER_D); dot(d, x - r * 0.04, y - r * 0.04, r * 0.93, WATER)
    if r > 6: d.ellipse([x - r * 0.6, y - r * 0.65, x - r * 0.15, y - r * 0.25], fill=WATER_L)

def earth(d, x, y, r):
    dot(d, x, y, r, (60, 130, 220))
    for (bx, by, br) in ((-0.35, -0.25, 0.32), (0.25, 0.1, 0.38), (-0.1, 0.45, 0.22), (0.45, -0.45, 0.18)):
        d.ellipse([x + (bx - br) * r, y + (by - br * 0.8) * r, x + (bx + br) * r, y + (by + br * 0.8) * r], fill=(90, 170, 90))

def moon(d, x, y, r):
    dot(d, x, y, r, MOON_C)
    for (bx, by, br) in ((-0.4, -0.3, 0.16), (0.2, -0.45, 0.1), (0.35, 0.2, 0.2), (-0.15, 0.4, 0.13), (-0.05, -0.05, 0.08)):
        dot(d, x + bx * r, y + by * r, br * r, MOON_D)

def iss(d, x, y, s=1.0):
    """The Space Station: a truss with four solar wings and the modules in the middle."""
    d.line([(x - 34 * s, y), (x + 34 * s, y)], fill=INK, width=max(2, int(4 * s)))
    for sx in (-30, -18, 18, 30):
        d.rectangle([x + sx * s - 5 * s, y - 16 * s, x + sx * s + 5 * s, y + 16 * s], fill=(60, 80, 150), outline=INK)
    d.rectangle([x - 8 * s, y - 6 * s, x + 8 * s, y + 6 * s], fill=LIGHT, outline=INK)

def everest(d, x, yb, h):
    """One Everest: a rock triangle with a snow cap; base twice as wide as it is high (to keep it readable)."""
    d.polygon([(x - h * 0.9, yb), (x + h * 0.9, yb), (x + h * 0.05, yb - h)], fill=ROCK, outline=INK)
    d.polygon([(x - h * 0.26, yb - h * 0.68), (x + h * 0.32, yb - h * 0.68), (x + h * 0.05, yb - h)], fill=SNOW)

# the drops that fly into one ball (fixed seed: the same in every frame)
_rng = random.Random(44)
DROPS = [(_rng.uniform(40, W - 40), _rng.uniform(TOP + 20, 1440), _rng.random(), _rng.random()) for _ in range(160)]

def surf_y(x, cx, cy, R):
    """The top of a big circle (Earth's curve) at screen x."""
    return cy - math.sqrt(max(0.0, R * R - (x - cx) ** 2))

def curve_scene(d, el, fresh):
    """Earth's curve at 0.5 px/km, the all-water ball on it, the Space Station's orbit; `fresh` adds the 406 km ball."""
    ppk = 0.5; R = EARTH_R * ppk; cx, cy = 540, 1380 + R
    dot(d, cx, cy, R + 40 * ppk, (175, 205, 245))                          # a thin air layer (drawn 40 km thick)
    earth_col = (60, 130, 220)
    dot(d, cx, cy, R, earth_col)
    d.chord([cx - R, cy - R, cx + R, cy + R], 180, 360, fill=(90, 170, 90))
    d.pieslice([cx - R, cy - R, cx + R, cy + R], 0, 180, fill=earth_col)
    ro = R + ISS_KM * ppk
    pts = [(cx + ro * math.sin(a), cy - ro * math.cos(a)) for a in [i * 0.002 - 0.2 for i in range(201)]]
    for a_, b_ in zip(pts[::2], pts[1::2]): d.line([a_, b_], fill=INK, width=3)
    rb = DIAM * ppk / 2
    bx = 400 if fresh else 540
    if fresh:
        wball(d, bx, surf_y(bx, cx, cy, R) - rb + 6, rb, ghost=True)
        tag(d, bx, surf_y(bx, cx, cy, R) - rb, f"all water: {DIAM:,.0f} km", GREY, 28, "mm")
        u = smooth((el - 0.4) / 1.6)
        rf = D_FRESH * ppk / 2 * u
        fx = 870
        if rf > 1: wball(d, fx, surf_y(fx, cx, cy, R) - rf + 2, rf)
        if u > 0.95:
            tag(d, fx, surf_y(fx, cx, cy, R) - 2 * rf - 60, f"fresh: {D_FRESH:.0f} km", BLUE, 30, "mm")
        ix = 1015
        iss(d, ix, surf_y(ix, cx, cy, ro), 0.9)
        tag(d, ix, surf_y(ix, cx, cy, ro) - 45, "ISS", INK, 24, "mm")
    else:
        u = smooth((el - 0.2) / 1.4)
        top = surf_y(bx, cx, cy, R) - 2 * rb
        yc = lerp(top - 900, surf_y(bx, cx, cy, R) - rb + 6, u)            # the ball comes down onto the ground
        wball(d, bx, yc, rb)
        ix = 935 + 50 * math.sin(el * 0.6)
        iss(d, ix, surf_y(ix, cx, cy, ro), 1.0)
        if u > 0.95:
            tag(d, 930, surf_y(930, cx, cy, ro) - 60, f"Space Station: {ISS_KM:.0f} km", INK, 26, "mm")
            ytop = surf_y(bx, cx, cy, R) - 2 * rb + 6
            dashed(d, (bx + 10, ytop), (1040, ytop), BALL, 3)
            tag(d, 930, ytop + 36, f"{DIAM:,.0f} km up", BALL, 30, "mm")

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "volume":
        cx, cy, R = 540, 960, 270
        u = smooth((el - 0.6) / 3.2)
        for j, (x0, y0, a, b) in enumerate(DROPS):
            rr = R * math.sqrt(a) * 0.92; ang = b * 2 * math.pi
            tx, ty = cx + rr * math.cos(ang), cy + rr * math.sin(ang)
            uj = smooth((u * 1.4 - (j % 7) * 0.05))
            x, y = lerp(x0, tx, uj), lerp(y0, ty, uj)
            dot(d, x, y, 13, WATER_D); dot(d, x - 2, y - 2, 10, WATER)
        if u > 0.75:
            v = smooth((u - 0.75) / 0.25)
            wball(d, cx, cy, R * v)
        for j, (nm, x, y) in enumerate((("oceans", 210, 600), ("glaciers", 860, 640), ("lakes", 160, 1240),
                                        ("rivers", 900, 1260), ("clouds", 540, 560), ("groundwater", 540, 1370))):
            if u < 0.6: tag(d, x, y, nm, INK, 30, "mm")
    elif key == "diam":
        ground(d)
        ppk = 0.5; rb = DIAM * ppk / 2
        u = smooth((el - 0.2) / 1.6)
        bx = 370
        wball(d, bx, GY - rb * u, rb * u)
        if u > 0.95:
            d.line([(bx - rb, GY - rb), (bx + rb, GY - rb)], fill=LIGHT, width=4)
            tag(d, bx, GY - rb + 44, f"{DIAM:,.0f} km", INK, 34, "mm")
        ut = smooth((el - 1.8) / 1.4)
        th = TEXAS_KM * ppk * ut
        tx = 895
        if th > 2:
            d.rectangle([tx - 45, GY - th, tx + 45, GY], fill=SAND, outline=INK, width=3)
            for j, ch in enumerate("TEXAS"):
                if GY - th + 60 + j * 52 < GY - 20: label(d, tx, GY - th + 60 + j * 52, ch, INK, 38, "mm", "ExtraBold")
        if ut > 0.95:
            tag(d, tx, GY - th - 40, f"{TEXAS_KM:,.0f} km", INK, 30, "mm")
            dashed(d, (bx, GY - 2 * rb), (tx - 50, GY - 2 * rb), BALL, 3)
            tag(d, tx, GY + 50, f"{TEXAS_MI} miles", GREY, 26, "mm")
    elif key == "earth":
        u = smooth((el - 0.2) / 1.8)
        ey = lerp(2500, 1020, u)
        er = 420
        earth(d, 470, ey, er)
        rb = er / EARTH_X
        r_now = lerp(240, rb, u)
        bx, by = lerp(540, 940, u), lerp(900, 610, u)
        wball(d, bx, by, r_now)
        if u > 0.95:
            tag(d, 470, ey, f"Earth: {2 * EARTH_R:,.0f} km", INK, 32, "mm")
            tag(d, bx - rb - 14, by, "all the water", BLUE, 28, "rm")
    elif key == "iss":
        curve_scene(d, el, False)
    elif key == "moon":
        ppk = 300 / (MOON_R)                             # Moon radius 300 px
        mr, rb = 300, DIAM * ppk / 2
        u = smooth((el - 0.2) / 1.4)
        moon(d, 360, 860, mr * u)
        wball(d, 860, 860, rb)
        if u > 0.95:
            tag(d, 360, 860 + mr + 40, f"Moon: {2 * MOON_R:,.0f} km", INK, 30, "mm")
            tag(d, 860, 860 + rb + 40, f"{DIAM:,.0f} km", BLUE, 30, "mm")
        n = 16; shown = n * smooth((el - 1.8) / 2.4)
        for j in range(n):
            if j < shown: wball(d, 90 + j * 60, 1340, 22)
        if shown > n - 0.1: tag(d, 540, 1410, f"≈ {MOON_N:.0f} balls of water = 1 Moon", INK, 30, "mm")
    elif key == "fresh":
        curve_scene(d, el, True)
    elif key == "twist":
        ground(d)
        ppk = 600 / D_LR                                   # 56 km -> 600 px
        u = smooth((el - 0.3) / 1.5)
        rb = D_LR * ppk / 2
        wball(d, 330, GY - rb * u, rb * u)
        if u > 0.95: tag(d, 330, GY - rb, f"{D_LR:.0f} km", INK, 36, "mm")
        eh = EVEREST_KM * ppk
        ne = 6 * smooth((el - 1.6) / 2.4)
        for j in range(6):
            if j < ne: everest(d, 830, GY - j * eh, eh)
        if ne > 5.9:
            tag(d, 830, GY - 6 * eh - 40, f"6 × Everest = {6 * EVEREST_KM:.0f} km", INK, 28, "mm")
            dashed(d, (330, GY - 2 * rb), (680, GY - 2 * rb), BALL, 3)

def hook_scene(d, el):
    ground(d)
    u = smooth((el - 0.3) / 2.6)
    for j, (x0, y0, a, b) in enumerate(DROPS[:90]):
        rr = 170 * math.sqrt(a) * 0.9; ang = b * 2 * math.pi
        x, y = lerp(x0, 540 + rr * math.cos(ang), u), lerp(min(y0, GY - 20), 900 + rr * math.sin(ang), u)
        dot(d, x, y, 11, WATER)
    if u > 0.8: wball(d, 540, 900, 170 * smooth((u - 0.8) / 0.2))
    person(d, 880, GY, 0.8)
    tag(d, 880, GY - 175, "you", INK, 26, "mm")

def outro_scene(d, el):
    ground(d)
    wball(d, 330, GY - 150 - 8 * abs(math.sin(el * 2)), 150)
    person(d, 760, GY, 1.2)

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
        for j, part in enumerate(["all Earth's water", "in one ball?"]):
            d.text((W / 2, 260 + j * 130), part, font=fit(d, part, "ExtraBold", 120, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, 520), "every ocean, every river, every cloud", font=fit(d, "every ocean, every river, every cloud", "SemiBold", 46, W - 80), fill=GREY, anchor="mm")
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
        for j, part in enumerate(["all Earth's water:", f"a {DIAM:,.0f} km ball", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 76, W - 80), fill=BALL if j == 1 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 960], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate((f"water: USGS, {ALL_KM3 / 1e6:,.0f} million km³ (Shiklomanov)",
                               "every drop packed into one perfect ball",
                               "d = (6V/π)^⅓, checked by slicing the ball",
                               f"Earth {2 * EARTH_R:,.0f} km, Moon {2 * MOON_R:,.0f} km (NASA)",
                               f"ISS about {ISS_KM:.0f} km (NASA) · Texas {TEXAS_MI} mi (Texas Almanac)",
                               f"fresh {FRESH_SHARE:.1%} · lakes + rivers {round(LR, -2):,.0f} km³ (USGS)")):
            d.text((140, 597 + j * 60), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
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
        extra = {"hook": 0.6, "s0": 0.6, "s4": 0.8, "s5": 0.6, "s6": 1.2}.get(key, 0.4)   # time to see the numbers land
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
    FX = {"volume": ("wind", 0.6), "diam": ("hit", 1.8), "earth": ("wind", 0.3), "iss": ("hit", 1.6),
          "moon": ("wind", 0.3), "fresh": ("wind", 0.4), "twist": ("hit", 1.8)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_water_ball.mp4", FPS)
    srt(subs, f"{D}/whatif_water_ball.srt")
    print("total", round(total, 1))
