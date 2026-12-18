"""What If 34 (18 Dec): "What if the Sun were the size of a marble?" The Sun is 1,391,400 km across (NASA, 2 x 695,700 km);
as a 1.5 cm marble everything shrinks 92.8 billion times (1 mm = 92,760 km). The Earth becomes a 0.14 mm grain of fine sand
1.6 m away (about your height); Jupiter a 1.5 mm pinhead 8.4 m away (two parked cars); Neptune, the last planet, a 0.53 mm
speck 49 m away (goal line to nearly the halfway line); Voyager 1, one light-day from Earth since 18 Nov 2026 (NASA), 279 m
(2.7 football pitches). Twist: the nearest star, Proxima Centauri (4.2465 light-years, ESO), is a 2.3 mm crumb 433 km away:
stood on end, higher than the Space Station flies (~400 km, NASA), with nothing in between.
Every number computed two ways in physics_marble.py. The camera grows (a ruler, a person, two cars, a football pitch, three
pitches, then straight up past Everest and the ISS); earlier answers stay as small chips under the title; light sky, green
ground, the red marble is the ball."""
import math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_marble import mm1, SUN_D, AU, A_JUP, A_NEP, LIGHT_DAY, LY, PROX_LY, PROX_R, R_EARTH, R_JUP, R_NEP, ISS, PITCH, CAR

D = "/tmp/claude-0/whatif34"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, SPACE_C, OCEAN, LAND = (90, 95, 110), (250, 250, 252), (22, 30, 72), (60, 130, 220), (96, 170, 90)
SUNC, SUNG, ROCK, SNOW, PITCH_C = (255, 196, 60), (255, 230, 140), (130, 120, 110), (245, 248, 252), (118, 190, 104)
JUPC, NEPC, PROXC = (214, 170, 120), (70, 110, 230), (200, 60, 40)
VOICE = ("am_michael", 1.15)
TOP = 480                                    # the top of the drawing area (the title sits above it)
GY = 1330                                    # the ground line in the side views

M_EARTH, M_JUP, M_NEP, M_VOY = mm1(AU) / 1000, mm1(A_JUP) / 1000, mm1(A_NEP) / 1000, mm1(LIGHT_DAY) / 1000   # metres
M_PROX = mm1(PROX_LY * LY) / 1e6                                                                             # km
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("sun", "1.5 cm", "the Sun, shrunk to a marble",
     "Shrink the Sun to a marble, one and a half centimetres. Everything shrinks ninety-three billion times.",
     (("1,391,400 km", "the Sun (NASA)"), ("1.5 cm", "a marble")), "1 mm of marble = 92,760 km", "Sun 1.5 cm"),
    ("earth", f"{M_EARTH:.1f} m", "the Earth: a grain of sand",
     "The Earth becomes a grain of sand, one metre sixty from the marble. About your height.",
     ((f"{mm1(2 * R_EARTH):.2f} mm", "Earth (fine sand)"), (f"{M_EARTH:.1f} m", "from the Sun")), "about as far as you are tall", f"Earth {M_EARTH:.1f} m"),
    ("jupiter", f"{M_JUP:.1f} m", "Jupiter: a pinhead",
     "Jupiter, the biggest planet, is a pinhead. Eight metres away: two parked cars.",
     ((f"{mm1(2 * R_JUP):.1f} mm", "Jupiter"), (f"{M_JUP:.1f} m", "from the Sun")), "two cars, nose to tail", f"Jupiter {M_JUP:.1f} m"),
    ("neptune", f"{M_NEP:.0f} m", "Neptune, the last planet",
     "Neptune, the last planet: a speck, half a millimetre, half a football pitch away.",
     ((f"{mm1(2 * R_NEP):.2f} mm", "Neptune"), (f"{M_NEP:.0f} m", "from the Sun")), "goal line to halfway line: 52.5 m", f"Neptune {M_NEP:.0f} m"),
    ("voyager", f"{M_VOY:.0f} m", "Voyager 1, our farthest probe",
     "Our farthest spacecraft, Voyager 1, after forty-nine years of flying: two hundred eighty metres.",
     (("1 light-day", "from Earth (NASA, Nov 2026)"), (f"{M_VOY:.0f} m", "in the model")), f"{M_VOY / PITCH:.1f} football pitches", f"Voyager {M_VOY:.0f} m"),
    ("proxima", f"{M_PROX:.0f} km", "the nearest star",
     "And the nearest star? A two-millimetre crumb, four hundred thirty-three kilometres away. "
     "Higher than the Space Station flies. In between: nothing.",
     ((f"{PROX_LY} ly", "Proxima Centauri (ESO)"), (f"{mm1(2 * PROX_R * SUN_D / 2):.1f} mm", "a red dwarf crumb")), "the Space Station: ~400 km up (NASA)", None),
]
HOOK = "What if the Sun were the size of a marble?"
OUTRO = "Assumptions: a one-and-a-half-centimetre marble, average distances, planets in a row. Which what if next?"
ASSUME = "scale model · Sun = 1.5 cm marble · 1 : 93 billion · mean sizes and distances"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)
def mix_col(a, b, u): u = min(1, max(0, u)); return tuple(int(a[c] * (1 - u) + b[c] * u) for c in range(3))

def bg(d):
    for y in range(0, H_PX, 4):
        d.rectangle([0, y, W, y + 4], fill=mix_col(SKY1, SKY2, y / H_PX))
def space_bg(d, y0=TOP - 30, y1=1480, dark=1.0):
    for y in range(y0, y1, 4):
        sky = mix_col(SKY1, SKY2, y / H_PX)
        d.rectangle([0, y, W, y + 4], fill=mix_col(sky, mix_col(SPACE_C, (50, 64, 120), (y - y0) / (y1 - y0)), dark))
    if dark > 0.5:
        for j in range(46): dot(d, (j * 397 + 31) % W, y0 + 20 + (j * 241) % (y1 - y0 - 40), 2, mix_col(SPACE_C, (230, 235, 255), dark))
def dot(d, x, y, r, col): d.ellipse([x - r, y - r, x + r, y + r], fill=col)
def label(d, x, y, txt, col, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)
def tag(d, x, y, txt, col=INK, size=30, anchor="mm"):
    tw = d.textlength(txt, font=font("Bold", size))
    ax = {"mm": x - tw / 2, "lm": x, "rm": x - tw}[anchor]
    ax = min(max(ax, 24), W - 24 - tw)                         # never off-screen
    d.rounded_rectangle([ax - 12, y - size * 0.75, ax + tw + 12, y + size * 0.75], radius=12, fill=(255, 255, 255))
    d.text((ax, y), txt, font=font("Bold", size), fill=col, anchor="lm")
def dashed(d, x0, y0, x1, y1, col, width=4, dash=18):
    L = math.hypot(x1 - x0, y1 - y0); n = max(1, int(L / (dash * 1.8)))
    for j in range(n):
        a, b = j / n, min(1, (j + 0.55) / n)
        d.line([(lerp(x0, x1, a), lerp(y0, y1, a)), (lerp(x0, x1, b), lerp(y0, y1, b))], fill=col, width=width)

# ---------- drawings ----------
def marble(d, x, y, r):
    """The Sun as a red marble (the What If ball): a soft glow, the ball and a highlight."""
    if r > 6: dot(d, x, y, r * 1.18, mix_col(BALL, SUNG, 0.6))
    dot(d, x, y, max(2, r), BALL)
    if r > 5: dot(d, x - r * 0.35, y - r * 0.35, r * 0.28, (255, 200, 185))
def sun_disk(d, x, y, r, u):
    """The real Sun turning into the marble: u = 0 the yellow Sun with its glow, u = 1 the red marble."""
    dot(d, x, y, r * 1.12, mix_col(SUNG, mix_col(BALL, SUNG, 0.6), u))
    dot(d, x, y, r, mix_col(SUNC, BALL, u))
    if r > 5: dot(d, x - r * 0.35, y - r * 0.35, r * 0.28 * u, (255, 200, 185))
def grain(d, x, y, col, ring=18, lab=None, side="up", size=26):
    """A planet far too small to see: a tiny dot with a ring round it so the eye finds it."""
    dot(d, x, y, 3, col)
    d.ellipse([x - ring, y - ring, x + ring, y + ring], outline=col, width=3)
    if lab: tag(d, x, y - ring - 30 if side == "up" else y + ring + 30, lab, INK, size)
def person(d, x, y, h, col=INK):
    """A standing figure, feet at (x, y), h pixels tall."""
    hr = h * 0.11; wd = max(3, int(h * 0.06))
    dot(d, x, y - h + hr, hr, col)
    nk, hip = y - h + 2 * hr, y - h * 0.42
    d.line([(x, nk), (x, hip)], fill=col, width=wd)
    d.line([(x, hip), (x - h * 0.12, y)], fill=col, width=wd); d.line([(x, hip), (x + h * 0.12, y)], fill=col, width=wd)
    sh = nk + h * 0.06
    d.line([(x, sh), (x - h * 0.15, sh + h * 0.28)], fill=col, width=wd); d.line([(x, sh), (x + h * 0.15, sh + h * 0.28)], fill=col, width=wd)
def car(d, x0, x1, y, col):
    """A car seen from the side, from x0 to x1 (4.5 m), wheels on y."""
    L = x1 - x0; h = L * 0.33
    d.rounded_rectangle([x0, y - h * 0.78, x1, y - h * 0.22], radius=max(2, int(L * 0.06)), fill=col)
    d.polygon([(x0 + L * 0.22, y - h * 0.76), (x0 + L * 0.34, y - h * 1.12), (x0 + L * 0.70, y - h * 1.12), (x0 + L * 0.84, y - h * 0.76)], fill=col)
    if L > 40:
        d.polygon([(x0 + L * 0.27, y - h * 0.78), (x0 + L * 0.37, y - h * 1.04), (x0 + L * 0.51, y - h * 1.04), (x0 + L * 0.51, y - h * 0.78)], fill=(205, 225, 245))
        d.polygon([(x0 + L * 0.55, y - h * 0.78), (x0 + L * 0.55, y - h * 1.04), (x0 + L * 0.67, y - h * 1.04), (x0 + L * 0.79, y - h * 0.78)], fill=(205, 225, 245))
    for wx in (x0 + L * 0.2, x0 + L * 0.8):
        dot(d, wx, y - h * 0.2, h * 0.2, (40, 42, 50))
        if L > 40: dot(d, wx, y - h * 0.2, h * 0.09, (180, 182, 190))
def goal(d, x, y, kk):
    """A football goal from the side: 2.44 m high, the net sloping back."""
    h = 2.44 * kk
    if h < 3: return
    d.line([(x, y), (x, y - h)], fill=LIGHT, width=max(2, int(0.12 * kk)))
    d.line([(x, y - h), (x - 1.5 * kk, y - h * 0.7)], fill=(225, 228, 235), width=max(1, int(0.06 * kk)))
    d.line([(x - 1.5 * kk, y - h * 0.7), (x - 2.0 * kk, y)], fill=(225, 228, 235), width=max(1, int(0.06 * kk)))
def probe(d, x, y, s=1.0):
    """Voyager: a white dish, a boom and the magnetometer arm."""
    d.line([(x - 40 * s, y + 6 * s), (x + 46 * s, y - 2 * s)], fill=(200, 200, 210), width=max(2, int(3 * s)))
    d.chord([x - 22 * s, y - 26 * s, x + 22 * s, y + 18 * s], 200, 340, fill=LIGHT)
    d.ellipse([x - 22 * s, y - 14 * s, x + 22 * s, y - 2 * s], fill=(235, 236, 240), outline=(160, 165, 180))
    d.rectangle([x - 8 * s, y - 2 * s, x + 8 * s, y + 10 * s], fill=(170, 150, 90))
def mountain(d, x, ybase, h):
    hw = max(10, h * 1.6)
    d.polygon([(x - hw, ybase), (x, ybase - h), (x + hw, ybase)], fill=ROCK)
    if h > 24: d.polygon([(x - hw * 0.25, ybase - h * 0.75), (x, ybase - h), (x + hw * 0.25, ybase - h * 0.75)], fill=SNOW)
def jet(d, x, y, s=1.0):
    d.polygon([(x - 40 * s, y - 4 * s), (x + 36 * s, y - 5 * s), (x + 46 * s, y), (x + 36 * s, y + 5 * s), (x - 40 * s, y + 4 * s)], fill=LIGHT)
    d.polygon([(x - 2 * s, y), (x + 12 * s, y), (x - 14 * s, y + 18 * s), (x - 22 * s, y + 18 * s)], fill=(210, 215, 225))
    d.polygon([(x - 40 * s, y - 2 * s), (x - 32 * s, y - 2 * s), (x - 44 * s, y - 18 * s), (x - 48 * s, y - 18 * s)], fill=LIGHT)
def station(d, x, y, s=1.0):
    d.line([(x - 50 * s, y), (x + 50 * s, y)], fill=(220, 222, 230), width=max(2, int(5 * s)))
    for sx in (-44, -28, 28, 44):
        d.rectangle([x + (sx - 6) * s, y - 26 * s, x + (sx + 6) * s, y - 4 * s], fill=(70, 90, 160))
        d.rectangle([x + (sx - 6) * s, y + 4 * s, x + (sx + 6) * s, y + 26 * s], fill=(70, 90, 160))
    d.rectangle([x - 10 * s, y - 9 * s, x + 10 * s, y + 9 * s], fill=(235, 236, 240))
def ruler(d, x0, y, kk, cm=6):
    """A ruler under the marble: cm marks, kk px per cm."""
    d.rounded_rectangle([x0 - 20, y, x0 + cm * kk + 20, y + 90], radius=10, fill=(250, 232, 170), outline=(150, 120, 60), width=3)
    for j in range(cm * 10 + 1):
        x = x0 + j * kk / 10; L = 40 if j % 10 == 0 else 26 if j % 5 == 0 else 14
        d.line([(x, y), (x, y + L)], fill=INK, width=3 if j % 10 == 0 else 2)
        if j % 10 == 0: label(d, x, y + 64, str(j // 10), INK, 26)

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

def fmt_m(v):
    if v < 1: return f"{v * 100:.0f} cm"
    if v < 10: return f"{v:.1f} m"
    return f"{v:,.0f} m"

def ground_view(d, span, items_el, show):
    """The side view along the ground: the marble at the left, distances to scale along x (span metres across the screen).
    `show` lists which things are drawn; everything shrinks as the camera grows, so earlier steps stay small."""
    X0 = 120; kk = 860 / span                                   # px per metre
    def X(m): return X0 + m * kk
    d.rectangle([0, GY, W, 1480], fill=GROUND)
    if "pitches" in show:                                       # football pitches, end to end, from the marble's goal line
        for j in range(4):
            a, b = X(j * PITCH), X((j + 1) * PITCH)
            if a > W + 40: break
            d.rectangle([a, GY, b, GY + 26], fill=PITCH_C if j % 2 == 0 else (106, 178, 94))
            d.line([(X(j * PITCH + PITCH / 2), GY), (X(j * PITCH + PITCH / 2), GY + 26)], fill=LIGHT, width=2)
            goal(d, a, GY, kk);
            if "voyager" in show and b - a > 120 and b < W - 10: label(d, (a + b) / 2, GY + 64, f"pitch {j + 1}", LIGHT, 26, wt="SemiBold")
    elif "pitch" in show:
        a, b = X(0), X(PITCH)
        d.rectangle([a, GY, b, GY + 26], fill=PITCH_C)
        d.line([(X(PITCH / 2), GY - 4), (X(PITCH / 2), GY + 26)], fill=LIGHT, width=4)
        goal(d, a, GY, kk); goal(d, b, GY, kk)
        if X(PITCH / 2) < W - 40: tag(d, X(PITCH / 2), GY + 52, "halfway line · 52.5 m", INK, 24)
    if "cars" in show and span > 7.5:
        for j, col in ((0, (90, 140, 210)), (1, (240, 200, 70))):
            car(d, X(0.3 + j * (CAR + 0.2)), X(0.3 + j * (CAR + 0.2) + CAR), GY, col)
    if "person" in show:
        h = 1.75 * kk
        if h < 860: person(d, X(M_EARTH) + max(30, 0.6 * kk), GY, h, mix_col(INK, GREY, 0.2))
    # the marble (to scale until it is smaller than a few pixels)
    r = max(5, 0.0075 * kk)
    marble(d, X0, GY - r, r)
    ys = GY - 90
    things = [("earth", M_EARTH, OCEAN, "Earth"), ("jupiter", M_JUP, JUPC, "Jupiter"), ("neptune", M_NEP, NEPC, "Neptune")]
    last = -999
    for key, m, col, nm in things:
        if key not in show: continue
        x = X(m)
        if x > W + 30: continue
        grain(d, x, ys, col, 14 if x - X0 < 60 else 18)
        if x - last > 170 and x - X0 > 150:
            tag(d, x, ys - 58, f"{nm} · {fmt_m(m)}", INK, 28); last = x
    if "voyager" in show:
        x = X(M_VOY)
        if x < W + 60:
            probe(d, x, ys - 40, 1.2); tag(d, x, ys - 110, f"Voyager 1 · {M_VOY:.0f} m", INK, 28)
    if "neptune" in show and 160 < X(M_NEP) - X0 and X(M_NEP) < W - 20:                 # every planet fits inside this bracket
        yb = 1000; xn = min(X(M_NEP), W + 200)
        d.line([(X0, yb), (xn, yb)], fill=INK, width=4); d.line([(X0, yb - 16), (X0, yb + 16)], fill=INK, width=4)
        if xn < W: d.line([(xn, yb - 16), (xn, yb + 16)], fill=INK, width=4)
        tag(d, (X0 + min(xn, W - 40)) / 2, yb - 46, "all 8 planets fit in here", INK, 30)
    tag(d, W / 2, 1452, f"screen width: {fmt_m(span)}", INK, 30)
    return kk

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "sun":         # the real Sun shrinks into a 1.5 cm marble on a ruler
        u = smooth((el - 1.0) / 3.4)
        r = lerp(330, 101, u)                                   # at the end: 8 cm across the screen, the marble 202 px wide
        cx, cy = 540, lerp(900, 980, u)
        sun_disk(d, cx, cy, r, u)
        if u < 0.5:
            dashed(d, cx - r, cy + r + 50, cx + r, cy + r + 50, INK, 4)
            tag(d, cx, cy + r + 100, "1,391,400 km", INK, 40)
            if el > 0.3: tag(d, cx, cy - r - 70, "the real Sun", INK, 32)
        else:
            ruler(d, cx - 101 - 202, cy + 130, 202 / 1.5)
            d.line([(cx - 101, cy + 108), (cx + 101, cy + 108)], fill=BALL, width=6)
            tag(d, cx + 240, cy - 40, "1.5 cm", BALL, 44)
            tag(d, cx, TOP + 70, "÷ 92,760,000,000", INK, 40)
        return
    if key in ("earth", "jupiter", "neptune", "voyager"):
        spans = {"earth": (0.16, 2.4), "jupiter": (2.4, 11.0), "neptune": (11.0, 62.0), "voyager": (62.0, 330.0)}[key]
        span = math.exp(lerp(math.log(spans[0]), math.log(spans[1]), smooth((el - 0.3) / 4.8)))
        show = {"earth": {"earth", "person"}, "jupiter": {"earth", "jupiter", "cars", "person"},
                "neptune": {"earth", "jupiter", "neptune", "pitch", "cars"},
                "voyager": {"earth", "jupiter", "neptune", "voyager", "pitches"}}[key]
        kk = ground_view(d, span, el, show)
        if key == "earth" and el > 2.0:                         # a magnifier: the grain next to the marble
            mx, my = 400, 800
            d.ellipse([mx - 150, my - 150, mx + 150, my + 150], fill=(255, 255, 255), outline=INK, width=6)
            d.line([(mx + 106, my + 106), (mx + 190, my + 190)], fill=INK, width=18)
            marble(d, mx - 30, my + 10, 100)                     # 15 mm = 200 px here: 1 mm = 13.3 px
            dot(d, mx + 105, my + 60, max(2, 0.137 * 13.3), OCEAN)
            d.ellipse([mx + 93, my + 48, mx + 117, my + 72], outline=OCEAN, width=3)
            label(d, mx, my - 112, "magnified", GREY, 24, wt="SemiBold")
            tag(d, mx, my + 190, "Earth: 0.14 mm", INK, 28)
        if key == "earth": tag(d, 300, TOP + 70, "marble = the Sun", BALL, 28)
        if key == "jupiter" and el > 2.0:                       # the pinhead next to the marble, magnified
            mx, my = 800, 680
            d.ellipse([mx - 140, my - 140, mx + 140, my + 140], fill=(255, 255, 255), outline=INK, width=6)
            d.line([(mx + 99, my + 99), (mx + 180, my + 180)], fill=INK, width=18)
            marble(d, mx - 30, my + 10, 90)                      # 15 mm = 180 px: 1 mm = 12 px
            dot(d, mx + 95, my + 50, 1.507 * 12 / 2, JUPC)
            label(d, mx, my - 104, "magnified", GREY, 24, wt="SemiBold")
            tag(d, mx, my + 180, "Jupiter: 1.5 mm", INK, 28)
        return
    if key == "proxima":     # straight up from the marble: the camera grows past Everest and the ISS to 433 km
        u = smooth((el - 0.3) / 6.2)
        top_km = math.exp(lerp(math.log(1.0), math.log(M_PROX * 1.12), u))
        space_bg(d, dark=smooth((top_km - 20) / 70) * 0.95)
        kk = 840 / top_km; yg = 1400
        def Y(a): return yg - a * kk
        d.rectangle([0, yg, W, 1480], fill=GROUND)
        cx = 540
        marble(d, cx, yg - 14, 14)
        tag(d, cx - 40, yg - 44, "the marble (not to scale)", INK, 24, "rm")
        EV = 8.849
        if EV * kk < 800: mountain(d, 840, yg, EV * kk)
        if 50 < EV * kk < 800: tag(d, 840, max(TOP + 40, Y(EV) - 40), "Everest · 8.8 km", INK, 28)
        if 11 * kk > 120 and Y(11) > TOP + 30:
            jet(d, 250, Y(11), 0.8); tag(d, 250, Y(11) - 46, "airliners · 11 km", INK, 26)
        if Y(100) > TOP + 10 and 100 * kk > 60:
            dashed(d, 0, Y(100), W, Y(100), LIGHT, 3)
            tag(d, 200, Y(100) - 36, "space · 100 km", INK, 26)
        if Y(ISS) > TOP + 10:
            station(d, 800, Y(ISS), 0.8); tag(d, 800, Y(ISS) + 56, "Space Station · ~400 km", INK, 26)
        yp = Y(M_PROX)
        dashed(d, cx, yg - 30, cx, max(TOP, yp + 16), BALL, 4)
        if yp > TOP + 20:
            dot(d, cx, yp, 16, mix_col(PROXC, SUNG, 0.5)); dot(d, cx, yp, 10, PROXC)
            tag(d, cx - 30, yp, f"Proxima · {M_PROX:.0f} km", PROXC, 32, "rm")
        tag(d, W / 2, 1440, f"height: {top_km:,.0f} km" if top_km >= 10 else f"height: {top_km:,.1f} km", INK, 32)
        if el > 6.8: tag(d, cx, (yg + Y(ISS)) / 2 + 60, "in between: nothing", BALL, 40)
        return

def hook_scene(d, el):
    d.rectangle([0, 1400, W, H_PX], fill=GROUND)
    u = smooth((el - 0.6) / 2.4)
    r = lerp(300, 40, u)
    sun_disk(d, 540, lerp(900, 1400 - 40, u), r, u)

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H_PX)); d = ImageDraw.Draw(im)
    bg(d)
    if kind == "hook":
        hook_scene(d, el)
        sky = Image.new("RGB", (W, TOP - 22)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))
        for j, part in enumerate(["the Sun", "as a", "MARBLE?"]):
            d.text((W / 2, 230 + j * 105), part, font=fit(d, part, "ExtraBold", 96 if j < 2 else 120, W - 70), fill=BALL if j == 2 else INK, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        sky = Image.new("RGB", (W, TOP - 22)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))   # drawings never cover the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2: card(d, k)
    else:
        d.rectangle([0, 1400, W, H_PX], fill=GROUND); marble(d, 300, 1370, 30)
        dashed(d, 300, 1320, 820, 1180, PROXC, 4); dot(d, 820, 1170, 9, PROXC)
        label(d, 820, 1130, "433 km", INK, 34)
        for j, part in enumerate(["the Sun: a marble", "the nearest star: 433 km", "Which what if next?"]):
            d.text((W / 2, 250 + j * 112), part, font=fit(d, part, "ExtraBold", 92 if j == 0 else 74, W - 80), fill=BALL if j == 0 else INK, anchor="mm")
        d.rounded_rectangle([90, 560, W - 90, 1075], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 615), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("a scale model: the Sun as a 1.5 cm marble",
                               "1 : 92.8 billion (Sun 1,391,400 km, NASA)",
                               "mean sizes and mean distances (NASA)",
                               "planets drawn in a row; really spread round",
                               "Proxima 4.2465 light-years (ESO); ISS ~400 km")):
            d.text((140, 690 + j * 75), "· " + a, font=fit(d, "· " + a, "SemiBold", 38, W - 300), fill=GREY, anchor="lm")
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
        extra = {"hook": 0.9, "s0": 0.5, "s4": 0.4, "s5": 0.9}.get(key, 0.35)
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
    FX = {"sun": ("wind", 0.6), "earth": ("hit", 0.6), "jupiter": ("hit", 0.6), "neptune": ("wind", 0.4), "voyager": ("wind", 0.4), "proxima": ("hit", 0.6)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_sun_marble.mp4", FPS)
    srt(subs, f"{D}/whatif_sun_marble.srt")
    print("total", round(total, 1))
