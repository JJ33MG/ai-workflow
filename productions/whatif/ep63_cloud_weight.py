"""What If 63 (25 Dec): "One fluffy white cloud weighs as much as a hundred elephants." -- the test without "What if"
in the hook (like ep53 and ep58). How much one ordinary fair-weather cloud weighs, and why it does not fall.
A typical cumulus is about 1 km x 1 km x 1 km (taller than the Burj Khalifa, 828 m): 1 billion cubic metres. Each cubic
metre holds about 0.5 g of liquid water (LeMone, NCAR; USGS Water Science School), a tenth of a teaspoon. Times a
billion: 500,000 kg = 500 tonnes (1.1 million pounds, USGS): 100 elephants of 5 t, or more than a fully loaded Boeing
747-8 (448 t). Why it floats: a droplet is 0.02 mm across (radius 10 micrometres; 50 side by side make 1 mm) and sinks
at 1.2 cm/s (Stokes' law; Stull gives the same), so sinking one kilometre would take 23 hours and the gentlest rising
air holds it up. The twist: the air in that same cubic kilometre (1.007 kg/m3 at 2 km, ISA) weighs 1 billion kg, a
million tonnes: 2,000 times more than the cloud's water. Every number two ways in physics_cloud_weight.py.
The camera: the cloud set down next to the Burj Khalifa, one cubic metre next to a person, the count to 500 tonnes,
a balance with 100 elephants and a jumbo jet, 50 droplets along one millimetre, droplets sinking in rising air, then
two bars (water against air). Earlier answers stay as small chips under the title; light sky and green; the red ball
marks the answer. The "WHAT IF…" header stays on screen; only the spoken hook and the title drop the words.
(Episode 37 was all the water in the sky falling at once: none of its numbers or its angle are used here.)
Test: hook=zonder-what-if; topic=schaal; end=volgende
Hook (5 candidates, picked the first: a flat claim, a soft everyday thing against the heaviest animal, and it begs
the question "then why doesn't it fall?"):
  1 "One fluffy white cloud weighs as much as a hundred elephants."   <- picked (also the YouTube title)
  2 "How heavy is one small white cloud?"
  3 "That fluffy cloud is heavier than a fully loaded jumbo jet."
  4 "Five hundred tonnes of water are floating above your head."
  5 "Why doesn't a five-hundred-tonne cloud fall on you?"
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep63_cloud_weight.py"""
import json, math, os, random, re, subprocess, sys, urllib.request
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY, with_subscribe, draw_subscribe  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_cloud_weight import check, SIDE_M, LWC_G, ELEPHANT, BURJ, R_DROP, USGS_LB

M1, M2 = check()                         # both methods agree (asserts)
WATER_T, VOL, N_ELE, JET_T = M1["water_kg"] / 1000, M1["vol"], M1["elephants"], M1["b747_kg"] / 1000
V_CM, FALL_H, AIR_T, RATIO, RHO_AIR = M1["v"] * 100, M1["fall_h"], M1["air_kg"] / 1000, M1["ratio"], M1["rho_air"]
DROP_MM = 2 * R_DROP * 1000              # droplet width in mm
PER_MM = round(1 / DROP_MM)              # droplets side by side in one millimetre

D = "/tmp/claude-0/whatif63"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT = (90, 95, 110), (250, 250, 252)
CLOUD, SHADE, BURJC, ELE, ELE_D, JETC, AIRC, DROPC = (252, 253, 255), (214, 224, 240), (120, 135, 160), (132, 136, 150), (104, 108, 122), (236, 238, 244), (150, 195, 255), (70, 150, 230)
VOICE = ("am_michael", 1.15)
GY, TOP = 1400, 480                     # ground line and the top of the drawing area
HUP = GY - TOP - 80                     # usable height in px above the ground

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("size", "1 km × 1 km × 1 km", "one fair-weather cloud",
     "Set one cloud down. It's about one kilometre wide, deep and tall. Taller than the Burj Khalifa.",
     (("1 km", "each side"), (f"{BURJ:.0f} m", "Burj Khalifa")), "1 billion cubic metres of cloud", "1 km³"),
    ("m3", f"{LWC_G} gram", "of water in each cubic metre",
     "Each cubic metre of cloud holds just half a gram of water. A tenth of a teaspoon. The rest is air.",
     ((f"{LWC_G} g", "water per m³"), ("1/10", "of a teaspoon")), "the rest is air", f"{LWC_G} g per m³"),
    ("mass", f"{WATER_T:.0f} tonnes", "of water in one cloud",
     "But there are a billion cubic metres. Together: five hundred tonnes of water.",
     (("1 billion", "cubic metres"), (f"{WATER_T * 1000:,.0f} kg", "of water")), f"{USGS_LB / 1e6:.1f} million pounds", f"{WATER_T:.0f} t"),
    ("compare", f"{N_ELE:.0f} elephants", "or more than a full jumbo jet",
     "That's a hundred elephants, at five tonnes each. More than a fully loaded jumbo jet.",
     ((f"{N_ELE:.0f}", f"elephants, {ELEPHANT / 1000:.0f} t each"), (f"{JET_T:.0f} t", "full Boeing 747-8")), "the cloud outweighs a full jumbo jet", f"{N_ELE:.0f} elephants"),
    ("tiny", f"{DROP_MM:.2f} mm", "one cloud droplet",
     "So why does it float? Its water is spread into droplets so tiny that fifty of them fit in one millimetre.",
     ((f"{DROP_MM:.2f} mm", "one droplet"), (f"{PER_MM}", "in one millimetre")), "far too small to see one", f"droplet {DROP_MM:.2f} mm"),
    ("sink", "1 cm per second", "how fast a droplet sinks",
     "Each one sinks at just one centimetre a second. Falling one kilometre would take almost a day. The gentlest rising air holds it up.",
     ((f"{V_CM:.1f} cm/s", "sinking speed"), (f"{FALL_H:.0f} h", "to sink 1 km")), "the gentlest rising air holds it up", "sinks 1 cm/s"),
    ("twist", f"{round(AIR_T, -5):,.0f} tonnes", "the AIR in that same cubic kilometre",
     "And the twist: the air in that same cubic kilometre weighs a million tonnes. Two thousand times more than the cloud's water. The cloud is heavy. The empty sky is heavier.",
     ((f"{WATER_T:.0f} t", "the water"), (f"{round(AIR_T, -5):,.0f} t", "the air")), f"the air is {round(RATIO, -2):,.0f} times heavier", None),
]
HOOK = "One fluffy white cloud weighs as much as a hundred elephants. So why doesn't it fall?"
OUTRO = with_subscribe("Assumptions: a one kilometre cloud, half a gram of water per cubic metre. Which what if next?")
ASSUME = f"cumulus 1 km³ · {LWC_G} g water per m³ (LeMone, NCAR; USGS) · droplet radius 10 µm · air at 2 km: {RHO_AIR:.3f} kg/m³ (ISA)"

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
def label(d, x, y, txt, col, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)
def tag(d, x, y, txt, col=INK, size=30, anchor="mm", fill=(255, 255, 255), maxw=None):
    f = fit(d, txt, "Bold", size, maxw) if maxw else font("Bold", size); size = f.size
    tw = d.textlength(txt, font=f)
    ax = {"mm": x - tw / 2, "lm": x, "rm": x - tw}[anchor]
    d.rounded_rectangle([ax - 12, y - size * 0.75, ax + tw + 12, y + size * 0.75], radius=12, fill=fill)
    d.text((ax, y), txt, font=f, fill=col, anchor="lm")

def person(d, x, yb, h):
    """A standing person, feet at yb, h px tall, with the red ball as head."""
    hr = h * 0.12
    d.rectangle([x - h * 0.09, yb - h * 0.47, x - h * 0.02, yb], fill=INK)
    d.rectangle([x + h * 0.02, yb - h * 0.47, x + h * 0.09, yb], fill=INK)
    d.rounded_rectangle([x - h * 0.13, yb - h * 0.78, x + h * 0.13, yb - h * 0.44], radius=int(max(1, h * 0.05)), fill=(40, 110, 230))
    dot(d, x, yb - h + hr, hr, BALL)

PUFFS = [(0.17, 0.66, 0.17), (0.36, 0.42, 0.25), (0.60, 0.36, 0.28), (0.82, 0.62, 0.18), (0.48, 0.66, 0.22), (0.70, 0.68, 0.2)]
def cloud(d, x0, y0, w, h, col=CLOUD, shade=SHADE):
    """A flat-bottomed fair-weather cloud that fills the box x0, y0, w, h."""
    if w < 4 or h < 4: return
    for c, dy in ((shade, h * 0.035), (col, 0)):
        d.rounded_rectangle([x0, y0 + h * 0.62 + dy, x0 + w, y0 + h], radius=int(h * 0.18), fill=c)
        for px, py, pr in PUFFS:
            r = pr * min(w, h * 1.25)
            cx, cy = x0 + px * w, y0 + py * h + dy
            cx = min(max(cx, x0 + r), x0 + w - r); cy = max(cy, y0 + r)
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=c)

def elephant(d, x, yb, h, col=ELE):
    """An elephant facing right, feet at yb, h px tall, centred on x."""
    d.ellipse([x - h * 0.62, yb - h * 0.95, x + h * 0.38, yb - h * 0.28], fill=col)                     # body
    for lx in (-0.5, -0.28, 0.02, 0.22): d.rectangle([x + lx * h, yb - h * 0.45, x + (lx + 0.14) * h, yb], fill=col)
    d.ellipse([x + h * 0.2, yb - h * 1.0, x + h * 0.7, yb - h * 0.5], fill=col)                         # head
    d.ellipse([x + h * 0.12, yb - h * 0.92, x + h * 0.4, yb - h * 0.52], fill=ELE_D)                    # ear
    d.line([(x + h * 0.62, yb - h * 0.72), (x + h * 0.7, yb - h * 0.3), (x + h * 0.66, yb - h * 0.08)], fill=col, width=max(2, int(h * 0.1)), joint="curve")

def jet(d, x, y, L, col=JETC):
    """A jumbo jet from the side, nose to the right: x is the tail end, y the fuselage centre line, L the length."""
    hh = L * 0.055
    d.polygon([(x + L * 0.02, y - hh * 0.4), (x - L * 0.01, y - L * 0.2), (x + L * 0.08, y - L * 0.2), (x + L * 0.2, y - hh)], fill=(40, 110, 230))  # tail fin
    d.rounded_rectangle([x, y - hh, x + L, y + hh], radius=int(hh), fill=col, outline=GREY, width=2)
    d.ellipse([x + L * 0.66, y - hh * 1.75, x + L * 0.97, y + hh * 0.3], fill=col, outline=GREY, width=2)    # the hump
    d.rectangle([x + L * 0.6, y - hh * 0.8, x + L * 0.95, y + hh * 0.7], fill=col)
    d.polygon([(x + L * 0.56, y), (x + L * 0.3, y + L * 0.13), (x + L * 0.22, y + L * 0.13), (x + L * 0.38, y)], fill=GREY)                           # wing
    for ex in (0.36, 0.46): d.ellipse([x + L * ex, y + hh * 0.9, x + L * (ex + 0.07), y + hh * 2.0], fill=(70, 75, 90))
    for wx in range(8): d.rectangle([x + L * (0.2 + wx * 0.06), y - hh * 0.35, x + L * (0.225 + wx * 0.06), y - hh * 0.05], fill=(60, 120, 200))

def burj(d, x, yb, s):
    p = lambda dx, dy: (x + dx * s, yb - dy * s)
    steps = [(0, 34), (150, 28), (300, 21), (450, 15), (585, 9), (640, 5), (700, 2.5)]
    for (h0, w), (h1, _) in zip(steps, steps[1:] + [(828, 0)]):
        d.rectangle([*p(-w, h1), *p(w, h0)], fill=BURJC)
    d.polygon([p(-2.5, 700), p(2.5, 700), p(0.3, 828), p(-0.3, 828)], fill=BURJC)

def dashed_box(d, x0, y0, x1, y1, col=GREY, width=3, dash=22):
    for a, b, horiz in ((x0, x1, True), (y0, y1, False)):
        t = a
        while t < b:
            e = min(t + dash, b)
            if horiz: d.line([(t, y0), (e, y0)], fill=col, width=width); d.line([(t, y1), (e, y1)], fill=col, width=width)
            else: d.line([(x0, t), (x0, e)], fill=col, width=width); d.line([(x1, t), (x1, e)], fill=col, width=width)
            t += dash * 2

S_KM = HUP / 1150                        # px per metre when the whole cloud is in view
BOX_X0 = 70
def cloud_box(d, u=1.0, grid=False):
    """The 1 km cloud standing on the ground in its dashed 1 km box; u grows it."""
    side = SIDE_M * S_KM
    dashed_box(d, BOX_X0, GY - side, BOX_X0 + side, GY)
    if grid:
        for j in range(1, 10):
            d.line([(BOX_X0 + side * j / 10, GY - side), (BOX_X0 + side * j / 10, GY)], fill=(190, 205, 230), width=1)
            d.line([(BOX_X0, GY - side * j / 10), (BOX_X0 + side, GY - side * j / 10)], fill=(190, 205, 230), width=1)
    w = side * (0.25 + 0.75 * u); h = side * (0.25 + 0.75 * u)
    cloud(d, BOX_X0 + (side - w) / 2 + 6, GY - h + 6, w - 12, h - 12)
    return side

def scene(im, d, k, el):
    key = STAGES[k][0]
    if key == "size":
        ground(d); u = smooth((el - 0.2) / 1.6)
        burj(d, 945, GY, S_KM)
        side = cloud_box(d, u)
        person(d, BOX_X0 + side + 30, GY, 8)
        if el > 1.0: tag(d, BOX_X0 + side / 2, GY - side - 45, "1 km wide · 1 km deep · 1 km tall", INK, 32, "mm")
        if el > 2.6: tag(d, 925, GY - BURJ * S_KM - 40, f"Burj Khalifa {BURJ:.0f} m", INK, 28, "mm", maxw=270)
    elif key == "m3":
        ground(d)
        s = 360; x0 = 300; u = smooth((el - 0.2) / 1.5)             # px per metre: a 1 m cube next to a person
        d.rectangle([x0, GY - s, x0 + s, GY], fill=(226, 238, 252), outline=GREY, width=3)
        rnd = random.Random(63)
        for j in range(int(170 * u)):                                # the mist: droplets, far bigger than in real life
            dot(d, x0 + rnd.uniform(8, s - 8), GY - rnd.uniform(8, s - 8), 3, (255, 255, 255))
        person(d, x0 + s + 170, GY, 1.75 * s)
        tag(d, x0 + s / 2, GY - s - 50, "1 m × 1 m × 1 m of cloud", INK, 34, "mm")
        tag(d, x0 + s + 170, GY - 1.75 * s - 50, "1.75 m", INK, 28, "mm")
        if u > 0.9: tag(d, x0 + s / 2, GY - s / 2, f"{LWC_G} g of water", INK, 40, "mm")
        if el > 3.0:
            tag(d, 330, 610, "= 1/10 of a teaspoon", BALL, 46, "mm")
            dx, dy = 610, 600                                        # one water drop
            d.polygon([(dx, dy - 42), (dx - 22, dy + 2), (dx + 22, dy + 2)], fill=DROPC); dot(d, dx, dy + 6, 23, DROPC)
    elif key == "mass":
        ground(d); burj(d, 945, GY, S_KM)
        side = cloud_box(d, 1.0, grid=True)
        tag(d, BOX_X0 + side / 2, GY - side - 45, "1,000 × 1,000 × 1,000 = 1 billion m³", INK, 32, "mm")
        u = smooth((el - 1.6) / 2.6); val = WATER_T * 1000 * u
        if el > 1.6:
            tag(d, BOX_X0 + side / 2, GY - side * 0.42, f"{val:,.0f} kg" if u < 1 else f"{WATER_T:.0f} tonnes of water", BALL if u >= 1 else INK, 54, "mm")
            dot(d, BOX_X0 + side / 2, GY - side * 0.42 - 70, 14, BALL)
    elif key == "compare":
        ground(d)
        n = int(round(N_ELE * smooth((el - 0.5) / 2.4)))
        px_, py_, arm = W / 2, 640, 340
        ang = math.radians(lerp(13, 0, n / N_ELE))                  # the cloud side hangs low until all 100 stand on the other pan
        lx, ly = px_ - arm * math.cos(ang), py_ + arm * math.sin(ang)
        rx, ry = px_ + arm * math.cos(ang), py_ - arm * math.sin(ang)
        d.polygon([(px_ - 16, py_), (px_ + 16, py_), (px_ + 44, GY), (px_ - 44, GY)], fill=(110, 115, 130))
        d.line([(lx, ly), (rx, ry)], fill=INK, width=12); dot(d, px_, py_, 18, INK)
        for ex, ey in ((lx, ly), (rx, ry)):
            pan = ey + 400
            d.line([(ex, ey), (ex - 190, pan)], fill=GREY, width=3); d.line([(ex, ey), (ex + 190, pan)], fill=GREY, width=3)
            d.rounded_rectangle([ex - 200, pan, ex + 200, pan + 16], radius=8, fill=INK)
        cloud(d, lx - 180, ly + 400 - 250, 360, 250)
        for j in range(n):                                           # 10 rows of 10 elephants
            elephant(d, rx - 162 + (j % 10) * 37, ry + 400 - (j // 10) * 31, 28, ELE if (j // 10) % 2 == 0 else (120, 124, 140))
        tag(d, lx, ly + 400 + 56, f"cloud: {WATER_T:.0f} t", INK, 30, "mm")
        if n: tag(d, rx, ry + 400 + 56, f"{n} elephants", BALL if n == N_ELE else INK, 30, "mm")
        if el > 3.4:
            jet(d, 60, GY - 70, 400)
            tag(d, 812, GY - 70, f"full 747-8: {JET_T:.0f} t", INK, 30, "mm")
    elif key == "tiny":
        ground(d, GY + 60)
        cloud(d, 330, 520, 420, 250)
        x0, x1, y = 90, 990, 1090                                    # one millimetre = 900 px
        d.line([(480, 770), (x0, y - 120)], fill=GREY, width=3); d.line([(600, 770), (x1, y - 120)], fill=GREY, width=3)
        d.rounded_rectangle([x0 - 30, y - 120, x1 + 30, y + 150], radius=30, fill=(235, 244, 255), outline=GREY, width=3)
        n = int(PER_MM * smooth((el - 2.6) / 2.4)); r = (x1 - x0) / PER_MM / 2
        for j in range(max(1, n)):
            cx = x0 + r + j * 2 * r
            d.ellipse([cx - r, y - 40 - r, cx + r, y - 40 + r], fill=(255, 255, 255), outline=DROPC, width=2)
        if n >= PER_MM: dot(d, x1 - r, y - 40, r * 0.55, BALL)
        d.line([(x0, y + 30), (x1, y + 30)], fill=INK, width=4)
        for j in range(11): d.line([(x0 + j * 90, y + 30), (x0 + j * 90, y + (60 if j % 5 == 0 else 46))], fill=INK, width=4)
        label(d, x0, y + 95, "0", INK, 30); label(d, x1, y + 95, "1 mm", INK, 30, "rm"); label(d, (x0 + x1) / 2, y + 95, "0.5", INK, 30)
        tag(d, W / 2, 920, "zoomed in on the cloud", INK, 30, "mm")
        if n >= PER_MM: tag(d, W / 2, 1290, f"{PER_MM} droplets side by side = 1 mm", BALL, 36, "mm")
    elif key == "sink":
        ground(d, GY + 60)
        cx, cy, R = W / 2, 930, 330
        d.ellipse([cx - R - 8, cy - R - 8, cx + R + 8, cy + R + 8], fill=INK); d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=(232, 243, 255))
        rnd = random.Random(7)
        for j in range(9):                                           # rising air: soft arrows going up, faster than the drops sink
            ax = cx - 260 + j * 65; ay = cy + R - ((el * 70 + rnd.uniform(0, 600)) % 620)
            if (ax - cx) ** 2 + (ay - cy) ** 2 < (R - 50) ** 2:
                d.line([(ax, ay + 40), (ax, ay - 20)], fill=(150, 195, 240), width=6)
                d.polygon([(ax - 14, ay - 16), (ax + 14, ay - 16), (ax, ay - 42)], fill=(150, 195, 240))
        for j in range(14):                                          # droplets: sinking slowly
            dx = cx + rnd.uniform(-240, 240); dy = cy - 300 + ((rnd.uniform(0, 560) + el * 9) % 560)
            if (dx - cx) ** 2 + (dy - cy) ** 2 < (R - 40) ** 2:
                d.ellipse([dx - 22, dy - 22, dx + 22, dy + 22], fill=(255, 255, 255), outline=DROPC, width=3)
        fy = cy - 60 + el * 9
        d.ellipse([cx - 30, fy - 30, cx + 30, fy + 30], fill=BALL)
        d.line([(cx, fy + 40), (cx, fy + 84)], fill=BALL, width=6); d.polygon([(cx - 14, fy + 80), (cx + 14, fy + 80), (cx, fy + 106)], fill=BALL)
        if el > 0.8: tag(d, cx + 200, fy, f"{V_CM:.1f} cm/s", BALL, 34, "mm")
        if el > 6.2: tag(d, cx, cy + R + 62, "rising air holds the droplets up", INK, 34, "mm")
        if el > 2.8: tag(d, cx, cy - R - 60, f"1 km down: {FALL_H:.0f} hours", INK, 36, "mm")
    elif key == "twist":
        ground(d)
        u = smooth((el - 1.8) / 2.6); full = 760
        xa, xw, bw = 720, 300, 250
        d.rectangle([xa - bw / 2, GY - full * u, xa + bw / 2, GY], fill=AIRC, outline=(90, 140, 220), width=4)
        d.rectangle([xw - bw / 2, GY - max(3, full / RATIO), xw + bw / 2, GY], fill=CLOUD)
        cloud(d, xw - 110, GY - 330, 220, 150); dot(d, xw, GY - 60, 14, BALL)
        d.line([(xw, GY - 46), (xw, GY - 8)], fill=BALL, width=5)
        tag(d, xw, GY - 380, f"water: {WATER_T:.0f} t", INK, 34, "mm")
        tag(d, xw, GY + 50, "a bar too thin to see", INK, 26, "mm")
        if u > 0.5: tag(d, xa, GY - full * u / 2, f"air: {round(AIR_T, -5):,.0f} t", INK, 34, "mm")
        if u > 0.98: tag(d, xa, GY - full - 50, f"{round(RATIO, -2):,.0f} × heavier", BALL, 42, "mm")
        tag(d, xa, GY + 50, "same cubic kilometre", INK, 26, "mm")

def hook_scene(im, d, el):
    ground(d)
    cloud(d, 240, 560 + 8 * math.sin(el * 1.5), 600, 330)
    n = int(100 * smooth((el - 0.4) / 2.2))
    for j in range(n): elephant(d, 62 + (j % 20) * 50, GY - 8 - (j // 20) * 44, 40, ELE if (j // 20) % 2 == 0 else (120, 124, 140))
    if el > 1.2: tag(d, W / 2, 960, "= 100 elephants", BALL, 46, "mm")

def outro_scene(im, d, el):
    ground(d)
    cloud(d, 110, 1090, 330, 200); tag(d, 275, 1345, f"{WATER_T:.0f} t", INK, 30, "mm")
    label(d, 540, 1200, "=", INK, 70)
    for j in range(3): elephant(d, 700 + j * 120, GY - 30, 110)
    tag(d, 830, 1245, "× 100", BALL, 34, "mm")

def chips(d, kk):
    items = [STAGES[j][6] for j in range(kk) if STAGES[j][6]][-3:]
    if items: d.text((W / 2, 410), "  ·  ".join(items), font=fit(d, "  ·  ".join(items), "SemiBold", 30, W - 80), fill=GREY, anchor="mm")

def card(d, kk):
    (a, la), (b, lb) = STAGES[kk][4]
    d.rounded_rectangle([90, 1525, W - 90, 1770], radius=40, fill=(255, 255, 255))
    for x, val, lab, col in ((W / 2 - 215, a, la, INK), (W / 2 + 215, b, lb, BALL)):
        d.text((x, 1585), val, font=fit(d, val, "ExtraBold", 60, 400), fill=col, anchor="mm")
        d.text((x, 1641), lab, font=fit(d, lab, "SemiBold", 30, 400), fill=GREY, anchor="mm")
    d.text((W / 2, 1718), STAGES[kk][5], font=fit(d, STAGES[kk][5], "SemiBold", 40, W - 240), fill=INK, anchor="mm")

def header(d, txt="WHAT IF…"):
    d.text((W / 2, 110), txt, font=font("ExtraBold", 54), fill=INK, anchor="mm")

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, kk = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H_PX)); d = ImageDraw.Draw(im)
    bg(d)
    if kind == "hook":
        hook_scene(im, d, el)
        sky = Image.new("RGB", (W, TOP - 8)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))
        for j, part in enumerate(["One fluffy cloud", "weighs as much as", "100 elephants."]):
            d.text((W / 2, 215 + j * 100), part, font=fit(d, part, "ExtraBold", 96, W - 70), fill=BALL if j == 2 else INK, anchor="mm")
        header(d)
    elif kind == "stage":
        scene(im, d, kk, el)
        sky = Image.new("RGB", (W, TOP - 8)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[kk][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 108, W - 60), fill=BALL if kk == len(STAGES) - 1 else INK, anchor="mm")
        d.text((W / 2, 335), STAGES[kk][2], font=fit(d, STAGES[kk][2], "SemiBold", 46, W - 80), fill=(200, 40, 25), anchor="mm")
        chips(d, kk)
        if el > 1.2: card(d, kk)
        header(d)
    else:
        for j, part in enumerate([f"1 cloud: {WATER_T:.0f} t of water", f"its air: {round(AIR_T, -5):,.0f} t", "Which what if next?"]):
            d.text((W / 2, 225 + j * 100), part, font=fit(d, part, "ExtraBold", 80 if j < 2 else 76, W - 80), fill=(INK, BALL, INK)[j], anchor="mm")
        d.rounded_rectangle([90, 500, W - 90, 1000], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 555), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("a fair-weather cloud: 1 km × 1 km × 1 km",
                               f"{LWC_G} g of liquid water per cubic metre",
                               f"droplets {DROP_MM:.2f} mm wide, in still air",
                               f"air at 2 km up: {RHO_AIR:.2f} kg per cubic metre",
                               "every number worked out two ways")):
            d.text((140, 625 + j * 56), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
        draw_subscribe(d, W, 940, font)
        outro_scene(im, d, el)
        header(d)
    d.text((W / 2, 1860), ASSUME, font=fit(d, ASSUME, "Medium", 28, W - 60), fill=(30, 40, 30), anchor="mm")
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
        [os.remove(f"{D}/f/{f}") for f in os.listdir(f"{D}/f")]
    lines = [("hook", HOOK)] + [(f"s{i}", st[3]) for i, st in enumerate(STAGES)] + [("outro", OUTRO)]
    t = 0.0; plan = []; voice = []; subs = []
    for key, text in lines:
        p = f"{D}/{key}.mp3"
        if not os.path.exists(p): say(text, VOICE[0], p, speed=VOICE[1])
        L = dur(p); start = t
        lead = 0.15 if key == "hook" else 0.35
        voice.append((p, t + lead))
        parts = [x for x in re.split(r"(?<=[.?:!])\s+", text) if x]
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        extra = {"s3": 0.6, "s5": 0.5, "s6": 1.0}.get(key, 0.3)
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--plan" in sys.argv: print([(round(a, 2), round(b, 2), c, k_) for a, b, c, k_ in plan], round(total, 1)); sys.exit()
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    # one sound effect per step: whooshes and thuds only (mix.py refuses anything tonal)
    FX = {"size": ("wind", 0.3), "m3": ("wind", 0.3), "mass": ("hit", 4.2), "compare": ("wind", 0.5), "tiny": ("wind", 0.4),
          "sink": ("wind", 0.4), "twist": ("hit", 4.4)}
    fxs = []
    for (s_, e, kind, kk) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[kk][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_cloud_weight.mp4", FPS)
    srt(subs, f"{D}/whatif_cloud_weight.srt")
    print("total", round(total, 1))
