"""What If 47 (22 Dec): "What if the Earth were a basketball?" Shrink Earth (mean radius 6,371 km, NASA) to a size 7
basketball (29.5 in = 749.3 mm round, NBA; FIBA 749-780 mm): 23.9 cm across, so 1,000 km becomes 1.9 cm.
Mount Everest (8,848.86 m) is a bump of 0.17 mm; the Challenger Deep (10,935 m, NOAA) a dent of 0.20 mm: about two
sheets of paper each. Half of all the air lies below 5.5 km: 0.10 mm, one sheet of paper; 99% below 31 km: 0.58 mm,
thinner than a credit card (0.76 mm, ISO/IEC 7810) (U.S. Standard Atmosphere 1976). Space (Kármán line, 100 km, FAI)
starts 1.87 mm up, thinner than a one-euro coin (2.33 mm, ECB). The ISS (about 400 km, NASA) orbits 7.5 mm up: three
euro coins. The Moon (3,474.8 km across, 384,400 km away, NASA) is a 6.5 cm tennis ball (ITF: 6.54-6.86 cm) 7.2 m
away: farther than a three-point shot (6.75 m, FIBA). The twist: almost everyone who ever lived stayed inside that
sheet of paper; only 28 people ever crossed the 7.2 m (24 on Apollo, 4 on Artemis II, NASA).
Every number two ways in physics_basketball.py (radius scale + closed-form atmosphere | volume scale + RK4 hydrostatic
integration).
The camera: the Earth turns into the basketball, then a magnifier zooms into its skin (Everest and the trench beside
paper sheets, the air beside paper and a credit card, the edge of space beside a euro coin, the ISS beside three
coins), then the real distance to the tennis-ball Moon past a three-point line. Earlier answers stay as small chips
under the title; light sky and green; the red ball is you.
Hook candidates (Jarne, 21 Dec: 5, pick the strongest; it is the first line and the title):
  1. "What if the Earth were a basketball? Half its air would be thinner than a sheet of paper."   <- picked
  2. "Shrink the Earth to a basketball, and the Moon is a tennis ball a three-pointer away."
  3. "On a basketball-sized Earth, space starts two millimetres up."
  4. "What if the Earth were the size of a basketball?"
  5. "Shrink the Earth to a basketball: Mount Everest is thinner than two sheets of paper."
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep47_earth_basketball.py"""
import math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageChops, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY, with_subscribe, draw_subscribe  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_basketball import (method1, method2, EARTH_R, MOON_R, EVEREST, TRENCH, KARMAN, ISS, TENNIS, THREE_PT,
                                CARD, EURO, PAPER, MOON_PEOPLE, BALL_CIRC, FIBA_RANGE)

D = "/tmp/claude-0/whatif47"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
ORANGE, ORANGE_D, SEAM = (236, 120, 40), (200, 92, 24), (40, 22, 12)
OCEAN, LAND, ROCK, AIR = (40, 100, 200), (80, 160, 80), (150, 120, 95), (120, 175, 255)
PAPER_C, CARD_C, GOLD, GOLD_D, TENNIS_C = (252, 252, 246), (60, 70, 150), (214, 176, 70), (170, 132, 40), (206, 226, 60)
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area

M1, M2 = method1(), method2()
for k in M1: assert abs(M1[k] / M2[k] - 1) < 0.005, k
S = M1
BALL_CM = S["ball_d_cm"]; KM1000 = S["per_1000km_mm"] / 10
EV, TR, HALF, P99, KAR, ISSM = S["everest_mm"], S["trench_mm"], S["half_mm"], S["p99_mm"], S["karman_mm"], S["iss_mm"]
MOON_CM, MOON_M = S["moon_d_cm"], S["moon_dist_m"]
PAPER_MM, CARD_MM, EURO_MM = PAPER * 1e3, CARD * 1e3, EURO * 1e3

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("scale", f"{BALL_CM:.0f} cm", "the whole Earth",
     "Earth's twelve thousand seven hundred kilometres shrink to twenty-four centimetres.",
     ((f"{2 * EARTH_R / 1e3:,.0f} km", "Earth, across (NASA)"), (f"{BALL_CM:.1f} cm", "basketball, size 7")), f"1,000 km becomes {KM1000:.1f} cm", f"Earth: {BALL_CM:.0f} cm"),
    ("rock", f"{EV:.2f} mm", "Mount Everest",
     "Mount Everest: a bump of point one seven millimetres. The deepest ocean: a dent of point two.",
     ((f"{EV:.2f} mm", "Everest, 8,849 m"), (f"{TR:.2f} mm", "deepest ocean, 10,935 m")), "each about 2 sheets of paper", f"Everest: {EV:.2f} mm"),
    ("air", f"{HALF:.1f} mm", "half of all the air",
     "Half of all the air: the bottom tenth of a millimetre. One sheet of paper. Ninety-nine percent: thinner than a credit card.",
     ((f"{HALF:.2f} mm", f"half the air: {S['half_km']:.1f} km"), (f"{P99:.2f} mm", f"99% of it: {S['p99_km']:.0f} km")), f"a credit card: {CARD_MM:.2f} mm (ISO)", f"half the air: {HALF:.1f} mm"),
    ("space", f"{KAR:.1f} mm", "where space begins",
     "Space begins just one point nine millimetres up. Thinner than a one-euro coin.",
     ((f"{KARMAN / 1e3:.0f} km", "Kármán line (FAI)"), (f"{KAR:.2f} mm", "on the ball")), f"a 1 euro coin: {EURO_MM:.2f} mm thick (ECB)", f"space: {KAR:.1f} mm"),
    ("iss", f"{ISSM:.1f} mm", "the Space Station",
     "The Space Station orbits seven and a half millimetres up. Three euro coins.",
     ((f"{ISS / 1e3:.0f} km", "ISS orbit (NASA)"), (f"{ISSM:.1f} mm", "on the ball")), f"3 euro coins stacked: {3 * EURO_MM:.1f} mm", f"ISS: {ISSM:.1f} mm"),
    ("moon", f"{MOON_M:.1f} m", "to the Moon",
     "The Moon is a tennis ball, seven metres away. Farther than a three-point shot.",
     ((f"{MOON_CM:.1f} cm", "the Moon: a tennis ball"), (f"{MOON_M:.1f} m", "away")), f"the three-point line: {THREE_PT} m (FIBA)", f"Moon: {MOON_M:.1f} m"),
    ("twist", f"{MOON_PEOPLE}", "people ever went that far",
     "Almost everyone who ever lived stayed inside that sheet of paper. Only twenty-eight people ever crossed the seven metres.",
     ((f"{PAPER_MM:.1f} mm", "where we live"), (f"{MOON_PEOPLE}", "went to the Moon")), "24 on Apollo + 4 on Artemis II (NASA)", None),
]
HOOK = "What if the Earth were a basketball? Half its air would be thinner than a sheet of paper."
OUTRO = with_subscribe("Assumptions: a size seven ball, and Earth's average radius. Which what if next?")
ASSUME = f"thought experiment · size 7 ball, {BALL_CIRC * 1000:.0f} mm round · Earth's mean radius {EARTH_R / 1e3:,.0f} km · all to scale"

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

def basketball(d, x, y, r, rot=0.0):
    """A basketball: orange with its black seams (one turning meridian, the equator, two side curves), clipped to the ball."""
    n = int(2 * r + 8)
    tmp = Image.new("RGBA", (n, n), (0, 0, 0, 0)); _ball_draw(ImageDraw.Draw(tmp), n / 2, n / 2, r, rot)
    mask = Image.new("L", (n, n), 0); ImageDraw.Draw(mask).ellipse([n / 2 - r - 1, n / 2 - r - 1, n / 2 + r + 1, n / 2 + r + 1], fill=255)
    tmp.putalpha(ImageChops.multiply(tmp.split()[3], mask))
    d._image.paste(tmp, (int(round(x - n / 2)), int(round(y - n / 2))), tmp)

def _ball_draw(d, x, y, r, rot):
    d.ellipse([x - r, y - r, x + r, y + r], fill=ORANGE, outline=SEAM, width=max(2, int(r * 0.03)))
    d.ellipse([x - r * 0.92, y - r * 0.92, x - r * 0.25, y - r * 0.25], fill=(246, 150, 80))         # a soft highlight
    w = max(2, int(r * 0.035))
    d.line([(x - r, y), (x + r, y)], fill=SEAM, width=w)
    k = math.sin(rot); rw = abs(k) * r
    if rw > 2: d.arc([x - rw, y - r, x + rw, y + r], 90 if k > 0 else 270, 270 if k > 0 else 90, fill=SEAM, width=w)
    else: d.line([(x, y - r), (x, y + r)], fill=SEAM, width=w)
    for sgn in (-1, 1):
        cx = x + sgn * r * 1.15
        d.arc([cx - r * 0.75, y - r * 0.92, cx + r * 0.75, y + r * 0.92], 90 if sgn > 0 else 270, 270 if sgn > 0 else 90, fill=SEAM, width=w)

BLOBS = [(-0.35, -0.3, 0.32, 0.22), (0.25, -0.15, 0.22, 0.34), (-0.1, 0.35, 0.28, 0.18), (0.45, 0.4, 0.14, 0.12)]
def earth(d, x, y, r, shift=0.0):
    d.ellipse([x - r * 1.03, y - r * 1.03, x + r * 1.03, y + r * 1.03], fill=AIR)
    d.ellipse([x - r, y - r, x + r, y + r], fill=OCEAN)
    for bx, by, rx, ry in BLOBS:
        cx = x + ((bx + shift + 1) % 2 - 1) * r; cy = y + by * r
        if abs(cx - x) < r * 0.8: d.ellipse([cx - rx * r, cy - ry * r, cx + rx * r, cy + ry * r], fill=LAND)

def tennis(d, x, y, r):
    d.ellipse([x - r, y - r, x + r, y + r], fill=TENNIS_C, outline=(150, 170, 30), width=max(1, int(r * 0.05)))
    if r > 10:
        d.arc([x - r * 1.6, y - r * 0.8, x - r * 0.2, y + r * 0.8], 300, 60, fill=(250, 250, 240), width=max(2, int(r * 0.08)))
        d.arc([x + r * 0.2, y - r * 0.8, x + r * 1.6, y + r * 0.8], 120, 240, fill=(250, 250, 240), width=max(2, int(r * 0.08)))

def lens(d, x, y, r, col=INK):
    """A small magnifier icon: we are looking very closely at the ball's skin."""
    d.ellipse([x - r, y - r, x + r, y + r], outline=col, width=6); d.line([(x + r * 0.7, y + r * 0.7), (x + r * 1.6, y + r * 1.6)], fill=col, width=10)

def ruler(d, x, y0, y1, ppmm, step, col=INK, unit="mm", right=True):
    """A vertical millimetre ruler from y0 (0) up to y1."""
    d.line([(x, y0), (x, y1)], fill=col, width=3)
    v = 0.0
    while y0 - v * ppmm >= y1 - 1:
        yy = y0 - v * ppmm
        d.line([(x - 10, yy), (x + 10, yy)], fill=col, width=3)
        label(d, x + (18 if right else -18), yy, f"{v:g} {unit}", col, 24, "lm" if right else "rm", "SemiBold")
        v = round(v + step, 6)

def skin_panel(d, top=560, bot=1450):
    d.rounded_rectangle([40, top, W - 40, bot], radius=30, fill=(236, 244, 255))
    lens(d, 100, top + 50, 24)
    label(d, 150, top + 50, "the ball's skin, magnified", GREY, 28, "lm", "SemiBold")

def air_band(d, x0, x1, y_surf, px_per_km, top):
    """The air drawn by density: strong at the bottom, fading with height (pressure from the Standard Atmosphere)."""
    from physics_basketball import p_closed, P0
    for yy in range(int(y_surf), int(top), -3):
        z = (y_surf - yy) / px_per_km * 1000
        a = p_closed(min(z, 80000)) / P0
        c = tuple(int(lerp((236, 244, 255)[j], AIR[j], a)) for j in range(3))
        d.rectangle([x0, yy - 3, x1, yy], fill=c)

def paper_stack(d, x, y_base, ppmm, n, w=120, txt=None):
    for j in range(n):
        yb = y_base - j * PAPER_MM * ppmm
        d.rectangle([x, yb - PAPER_MM * ppmm + 2, x + w, yb], fill=PAPER_C, outline=GREY, width=2)
    if txt: label(d, x + w / 2, y_base + 34, txt, GREY, 24, "mm", "SemiBold")

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "scale":
        ground(d)
        u = smooth((el - 0.3) / 1.8)
        r = lerp(330, 150, u)
        cx, cy = 540, lerp(900, GY - 150, u)
        if u < 1: earth(d, cx, cy, r, el * 0.15)
        if u > 0.4:
            # cross-fade into the ball
            tmp = Image.new("RGBA", (int(2 * r + 8), int(2 * r + 8)), (0, 0, 0, 0)); td = ImageDraw.Draw(tmp)
            basketball(td, r + 4, r + 4, r, 0.6 + el * 0.4)
            a = smooth((u - 0.4) / 0.6)
            alpha = tmp.split()[3].point(lambda p: int(p * a)); tmp.putalpha(alpha)
            d._image.paste(tmp, (int(cx - r - 4), int(cy - r - 4)), tmp)
        if u >= 1:
            d.line([(cx - 150, cy - 225), (cx + 150, cy - 225)], fill=INK, width=3)
            for xx in (cx - 150, cx + 150): d.line([(xx, cy - 237), (xx, cy - 213)], fill=INK, width=3)
            tag(d, cx, cy - 265, f"{BALL_CM:.1f} cm", INK, 32, "mm")
            # 1,000 km along the equator: an arc of 1000/6371 rad
            ang = 1000e3 / EARTH_R
            d.arc([cx - 168, cy - 168, cx + 168, cy + 168], -90 - math.degrees(ang) / 2, -90 + math.degrees(ang) / 2, fill=BALL, width=22)
            tag(d, cx, cy + 210, f"1,000 km = {KM1000:.1f} cm (red)", BALL, 30, "mm")
        else:
            tag(d, cx, cy + r + 50, f"Earth: {2 * EARTH_R / 1e3:,.0f} km across", INK, 32, "mm")
    elif key == "rock":
        skin_panel(d)
        ppmm = 1500.0                                         # 0.1 mm = 150 px
        ys = 1060
        d.rectangle([60, ys, W - 60, 1430], fill=ORANGE)       # the ball's surface (sea level), seen edge-on
        u = smooth((el - 0.2) / 1.4)
        # Everest: a mountain profile, its peak EV mm up
        hx, hw = 345, 160
        hp = EV * ppmm * u
        d.polygon([(hx - hw, ys), (hx - 40, ys - hp * 0.7), (hx, ys - hp), (hx + 50, ys - hp * 0.6), (hx + hw, ys)], fill=ROCK)
        if u > 0.9: tag(d, hx, ys - hp - 40, f"Everest {EV:.2f} mm", INK, 28, "mm")
        # the trench: a dent TR mm down, filled with ocean
        v = smooth((el - 1.4) / 1.4)
        tx, tw = 840, 150
        tp = TR * ppmm * v
        d.rectangle([tx - tw - 40, ys, tx + tw + 40, ys + 22], fill=OCEAN)
        d.polygon([(tx - tw, ys), (tx - 30, ys + tp), (tx + 20, ys + tp * 0.95), (tx + tw, ys)], fill=OCEAN)
        if v > 0.9: tag(d, tx, ys + tp + 42, f"deepest ocean {TR:.2f} mm", BLUE, 28, "mm")
        # two sheets of paper, to scale, beside Everest
        w_ = smooth((el - 2.4) / 0.8)
        if w_ > 0: paper_stack(d, 525, ys, ppmm, 2, 100)
        if w_ > 0.9: label(d, 575, ys - 2 * PAPER_MM * ppmm - 30, "2 sheets of paper", GREY, 26, "mm", "SemiBold")
        ruler(d, 100, ys, ys - 0.25 * ppmm, ppmm, 0.05)
    elif key == "air":
        skin_panel(d)
        ppmm = 900.0                                          # 0.1 mm = 90 px
        ys = 1380
        u = smooth((el - 0.2) / 2.0)
        top = ys - u * 0.68 * ppmm
        px_km = ppmm * S["scale"] * 1e6                       # px per km of real height
        air_band(d, 200, 700, ys, px_km, top)
        d.rectangle([60, ys, W - 60, 1440], fill=ORANGE)
        ball(d, 260, ys - 14, 12)                             # you, at the bottom of it all
        yh, y99 = ys - HALF * ppmm, ys - P99 * ppmm
        if u > 0.2:
            dashed(d, (200, yh), (700, yh), INK, 3); tag(d, 450, yh - 30, f"half the air: {HALF:.2f} mm", INK, 26, "mm")
        if u > 0.9:
            dashed(d, (200, y99), (700, y99), BALL, 3); tag(d, 450, y99 - 30, f"99% of the air: {P99:.2f} mm", BALL, 26, "mm")
        w_ = smooth((el - 2.6) / 0.8)
        if w_ > 0:
            paper_stack(d, 740, ys, ppmm, 1, 110)
            label(d, 795, ys - PAPER_MM * ppmm - 28, "1 sheet", GREY, 24, "mm", "SemiBold")
        if w_ > 0.5:
            d.rectangle([880, ys - CARD_MM * ppmm, 990, ys], fill=CARD_C)
            label(d, 935, ys - CARD_MM * ppmm - 28, "credit card", CARD_C, 24, "mm", "SemiBold")
        ruler(d, 120, ys, ys - 0.7 * ppmm, ppmm, 0.1)
    elif key == "space":
        skin_panel(d)
        ppmm = 320.0                                          # 1 mm = 320 px
        ys = 1390
        u = smooth((el - 0.2) / 1.6)
        px_km = ppmm * S["scale"] * 1e6
        air_band(d, 200, 700, ys, px_km, ys - min(KAR, 2.2) * ppmm * u)
        d.rectangle([60, ys, W - 60, 1440], fill=ORANGE)
        yk = ys - KAR * ppmm
        if u > 0.9:
            dashed(d, (200, yk), (700, yk), INK, 4); tag(d, 450, yk - 34, f"space begins: {KAR:.2f} mm", INK, 28, "mm")
            label(d, 450, yk + 40, "below: all the weather, every plane", GREY, 24, "mm", "SemiBold")
        w_ = smooth((el - 2.0) / 0.8)
        if w_ > 0:
            # a one-euro coin standing on its face: 2.33 mm thick, to scale
            ch = EURO_MM * ppmm
            d.rectangle([790, ys - ch, 950, ys], fill=GOLD, outline=GOLD_D, width=4)
            d.rectangle([790, ys - ch * 0.5 - 6, 950, ys - ch * 0.5 + 6], fill=GOLD_D)
            label(d, 870, ys - ch - 30, "a 1 euro coin", GOLD_D, 26, "mm", "Bold")
            label(d, 870, ys - ch / 2 + 40, f"{EURO_MM:.2f} mm", INK, 26, "mm", "Bold")
        ruler(d, 120, ys, ys - 2.4 * ppmm, ppmm, 0.5)
    elif key == "iss":
        skin_panel(d)
        ppmm = 95.0                                           # 1 mm = 95 px
        ys = 1400
        px_km = ppmm * S["scale"] * 1e6
        air_band(d, 200, 700, ys, px_km, ys - KAR * ppmm)
        d.rectangle([60, ys, W - 60, 1440], fill=ORANGE)
        dashed(d, (200, ys - KAR * ppmm), (700, ys - KAR * ppmm), INK, 3)
        label(d, 450, ys - KAR * ppmm - 22, "space", INK, 24, "mm", "SemiBold")
        yi = ys - ISSM * ppmm
        u = smooth((el - 0.3) / 1.2)
        dashed(d, (200, yi), (700, yi), BALL, 3)
        xi = 200 + ((el * 160) % 500)
        d.rectangle([xi - 30, yi - 6, xi + 30, yi + 6], fill=INK); d.rectangle([xi - 6, yi - 22, xi + 6, yi + 22], fill=INK)
        d.rectangle([xi - 46, yi - 22, xi - 32, yi + 22], fill=BLUE); d.rectangle([xi + 32, yi - 22, xi + 46, yi + 22], fill=BLUE)
        if u > 0.5: tag(d, 450, yi + 56, f"the ISS: {ISSM:.1f} mm up", BALL, 28, "mm")
        w_ = smooth((el - 2.0) / 1.2)
        for j in range(3):
            if w_ > j / 3:
                ch = EURO_MM * ppmm
                d.rectangle([790, ys - (j + 1) * ch, 950, ys - j * ch], fill=GOLD, outline=GOLD_D, width=3)
        if w_ > 0.95: label(d, 870, ys - 3 * EURO_MM * ppmm - 30, "3 euro coins", GOLD_D, 26, "mm", "Bold")
        ruler(d, 120, ys, ys - 7 * ppmm, ppmm, 1)
    elif key == "moon":
        ground(d)
        ppm = 125.0                                           # metres along the floor: the true distance
        x0 = 100; yb = GY
        d.rectangle([40, yb - 4, W - 30, yb + 4], fill=(200, 140, 90))   # a court floor line
        u = smooth((el - 0.3) / 2.0)
        basketball(d, x0, yb - BALL_CM / 100 * ppm / 2 - 4, BALL_CM / 100 * ppm / 2, 0.5)
        # three-point line, 6.75 m out
        x3 = x0 + THREE_PT * ppm
        d.line([(x3, yb - 120), (x3, yb + 40)], fill=(255, 255, 255), width=6)
        label(d, x3 - 10, yb + 70, f"3-pt line {THREE_PT} m", INK, 24, "rm", "Bold")
        xm = x0 + MOON_M * ppm * u
        dashed(d, (x0 + 20, yb - 60), (xm, yb - 60), GREY, 3)
        tennis(d, xm, yb - MOON_CM / 100 * ppm / 2 - 60, MOON_CM / 100 * ppm / 2)
        if u > 0.95:
            tag(d, x0 + MOON_M * ppm / 2, yb - 110, f"{MOON_M:.1f} m", BALL, 36, "mm")
            label(d, xm, yb - 100, "Moon", INK, 26, "mm", "Bold")
        label(d, x0 + 10, yb + 70, "Earth", INK, 24, "lm", "Bold")
        # the two balls large, at their true size ratio
        R1 = 210; R2 = R1 * MOON_CM / BALL_CM
        basketball(d, 330, 750, R1, 0.5 + el * 0.2)
        label(d, 330, 750 + R1 + 40, "Earth", INK, 30, "mm", "Bold")
        if el > 0.8:
            tennis(d, 780, 860, R2)
            label(d, 780, 860 + R2 + 40, f"Moon: {MOON_CM:.1f} cm", INK, 30, "mm", "Bold")
        person(d, 250, GY, 1.7 * ppm / 176)                   # you, at the same scale as the floor
    elif key == "twist":
        ground(d)
        cx, cy, r = 300, 900, 210
        basketball(d, cx, cy, r, 0.5)
        # the film we live in, drawn thick so you can see it at all (0.1 mm is 0.08% of the ball's radius)
        d.ellipse([cx - r - 10, cy - r - 10, cx + r + 10, cy + r + 10], outline=AIR, width=8)
        tag(d, cx, cy - r - 60, f"everyone: inside {PAPER_MM:.1f} mm", INK, 28, "mm")
        mx, my, mr = 930, 700, 30
        tennis(d, mx, my, mr)
        label(d, mx, my + 60, "Moon", INK, 28, "mm", "Bold")
        # 28 people travelling the arc, one by one
        n = int(MOON_PEOPLE * smooth((el - 2.0) / 3.0))
        for j in range(n):
            a = (j + 1) / (MOON_PEOPLE + 1)
            px = lerp(cx + r * 0.7, mx - 40, a); py = lerp(cy - r * 0.7, my, a) - math.sin(a * math.pi) * 180
            dot(d, px, py, 8, BALL)
        if n >= MOON_PEOPLE: tag(d, 760, 1180, f"{MOON_PEOPLE} people, ever", BALL, 36, "mm")

def hook_scene(d, el):
    ground(d)
    u = smooth((el - 1.2) / 1.5)
    cx, cy, r = 540, 920, 230
    earth(d, cx, cy, r, el * 0.1)
    if u > 0:
        tmp = Image.new("RGBA", (2 * r + 8, 2 * r + 8), (0, 0, 0, 0)); td = ImageDraw.Draw(tmp)
        basketball(td, r + 4, r + 4, r, 0.6)
        tmp.putalpha(tmp.split()[3].point(lambda p: int(p * u)))
        d._image.paste(tmp, (cx - r - 4, cy - r - 4), tmp)
    person(d, 860, GY, 0.8)

def outro_scene(d, el):
    ground(d)
    person(d, 640, GY, 0.9)
    basketball(d, 760, GY - 40 - 10 * abs(math.sin(el * 3)), 40, el * 2)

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
        for j, part in enumerate(["the Earth", "as a basketball?"]):
            d.text((W / 2, 260 + j * 130), part, font=fit(d, part, "ExtraBold", 120, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
        if el > 1.6: d.text((W / 2, 560), "half its air: thinner than paper", font=fit(d, "half its air: thinner than paper", "SemiBold", 46, W - 80), fill=GREY, anchor="mm")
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
        for j, part in enumerate(["Earth as a basketball:", "air thinner than paper", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 84 if j < 2 else 76, W - 80), fill=BALL if j == 1 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 960], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate((f"size 7 ball: {BALL_CIRC * 1000:.1f} mm round (NBA; FIBA {FIBA_RANGE[0] * 1000:.0f}–{FIBA_RANGE[1] * 1000:.0f} mm)",
                               f"Earth: mean radius {EARTH_R / 1e3:,.0f} km (NASA)",
                               f"air: U.S. Standard Atmosphere 1976 (= ISO 2533)",
                               f"space: Kármán line {KARMAN / 1e3:.0f} km (FAI) · ISS ~{ISS / 1e3:.0f} km (NASA)",
                               f"Moon: {2 * MOON_R / 1e3:,.0f} km across, 384,400 km away (NASA)",
                               f"paper ~0.1 mm · card 0.76 mm (ISO) · €1 coin 2.33 mm (ECB)")):
            d.text((140, 597 + j * 60), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
        draw_subscribe(d, W, 1050, font)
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
        extra = {"hook": 0.6, "s1": 0.8, "s2": 0.8, "s3": 0.6, "s4": 0.8, "s5": 0.8, "s6": 1.2}.get(key, 0.4)   # time to see the numbers land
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
    FX = {"scale": ("wind", 0.3), "rock": ("hit", 0.4), "air": ("wind", 0.3), "space": ("wind", 0.3),
          "iss": ("wind", 0.3), "moon": ("wind", 0.3), "twist": ("hit", 2.0)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_earth_basketball.mp4", FPS)
    srt(subs, f"{D}/whatif_earth_basketball.srt")
    print("total", round(total, 1))
