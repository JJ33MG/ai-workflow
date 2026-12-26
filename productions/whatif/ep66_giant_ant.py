"""What If 66 (26 Dec): "What if every ant on Earth merged into one giant ant?" A tight Short (at most 45 s).
About 20 quadrillion ants (Schultheiss et al. 2022, PNAS), 2.4 million for every human. Their 12 megatonnes of dry carbon
are about 80 million tonnes of living ant (the paper's own 70% water and 50% carbon), a fifth of all humans. Then one real
ant, a red wood ant of 8 mm and 10 mg, is scaled up: twice as long is eight times as heavy, so all that weight makes it
only ~200,000 times longer. The answer at the end: about 1.6 km (a mile) long, its back about half a kilometre up, taller
than the Empire State Building (443 m to the tip). And on real ant legs it would collapse: the load on every bit of leg grows
200,000 times, while an ant's neck fails at about 5,000 times its body weight.
Not What If 16 (you shrink to the size of an ant) or 31 (every human in one cube). Every number two ways in
physics_ant_giant.py. The ant is drawn from side-view photos of wood ants (parts in proportion); the last scene is to scale.
Test: hook=vraag; topic=schaal; end=volgende; length=<=45 s
Hook (5 candidates, all the question; picked the first: the shortest full question, a tiny everyday thing against the whole
Earth, and nothing of the answer in it):
  1 "What if every ant on Earth merged into one giant ant?"   <- picked (also the YouTube title)
  2 "What if all the ants in the world became one ant?"
  3 "What if twenty quadrillion ants turned into a single ant?"
  4 "What if every ant alive joined into one body?"
  5 "How big would one ant be if it were made of every ant on Earth?"
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep66_giant_ant.py"""
import json, math, os, re, subprocess, sys, urllib.request
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY, with_subscribe, draw_subscribe  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_ant_giant import check, HUMANS_MT, EMPIRE_ROOF, EMPIRE_TIP, ANT_MM, HEIGHT_SHARE

M1, M2 = check()                         # both methods agree (asserts)
MT, LEN, HGT, LONGER = M1["alive_mt"], M1["length_m"], M1["height_m"], M1["longer"]

D = "/tmp/claude-0/whatif66"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
RUST, RUST_HI, DARK, DARK_HI, FAR = (158, 72, 34), (196, 104, 56), (46, 38, 40), (92, 80, 84), (104, 52, 32)
STONE, STONE_LO, GLASS = (214, 206, 194), (176, 166, 152), (112, 128, 150)
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("count", "20 quadrillion", "ants on Earth, about",
     "There are about twenty quadrillion ants on Earth. Over two million for every human.",
     (("20,000,000,000,000,000", "ants"), ("2.4 million", "ants per human")), "Schultheiss et al. 2022, PNAS", "20 quadrillion ants"),
    ("weight", "80 million tonnes", "all of them, alive",
     "Together they weigh about eighty million tonnes. That's a fifth of all humans.",
     (("80 million t", "all ants"), ("390 million t", "all humans")), "about 1/5 of humanity's weight", "80 million t"),
    ("one", "8 mm · 10 mg", "one real wood ant",
     "Now take one real ant. Eight millimeters long, ten milligrams.",
     (("≈ 8 mm", "long"), ("≈ 10 mg", "alive")), "Formica polyctena, a red wood ant", "1 ant = 8 mm"),
    ("scale", "≈ 200,000×", "longer, that is all",
     "Twice as long means eight times heavier. So all that weight makes it only two hundred thousand times longer.",
     (("≈ 8 quadrillion ×", "heavier"), ("≈ 200,000 ×", "longer")), "length grows with the cube root of weight", "200,000× longer"),
    ("giant", "≈ 500 m tall", "≈ 1.6 km long: a mile",
     "The giant ant is about a mile long. And half a kilometer tall: taller than the Empire State Building.",
     (("≈ 500 m", "the giant ant's back"), (f"{EMPIRE_TIP:.0f} m", "Empire State, to the tip")), "1.6 km from jaws to tail", None),
]
HOOK = "What if every ant on Earth merged into one giant ant?"
OUTRO = with_subscribe("On real ant legs, it would collapse. Assumptions: same shape, just bigger. Which what if next?")
ASSUME = "thought experiment · 12 Mt of ant carbon (PNAS 2022) ≈ 80 Mt alive · same shape"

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

# ---- the ant: drawn once, large, from side-view photos of wood ants (gaster 0.30, thorax 0.38, head 0.27 of the length) ----
SL, SX0, SW, SH = 2000, 160, 2560, 1040            # body length in px, left margin, canvas; ground at the canvas bottom
def _pt(x, y): return (SX0 + x * SL, SH - 6 - y * SL)
def _blob(d, cx, cy, a, b, ang, col, hi=None):
    """A tilted ellipse (centre, full length a, full height b, angle up in degrees), with a soft light on top."""
    def pts(s, dx=0, dy=0):
        r = math.radians(ang); o = []
        for k in range(72):
            t = k * math.pi / 36; u, v = a / 2 * s * math.cos(t) + dx, b / 2 * s * math.sin(t) + dy
            o.append(_pt(cx + u * math.cos(r) - v * math.sin(r), cy + u * math.sin(r) + v * math.cos(r)))
        return o
    d.polygon(pts(1), fill=col)
    if hi:
        for k in range(12):                          # a gentle gradient towards the light
            s = 0.86 - k * 0.065; m = (k + 1) / 12
            d.polygon(pts(s, 0, b * 0.028 * k * 0.62), fill=tuple(int(col[c] + (hi[c] - col[c]) * m) for c in range(3)))
def _limb(d, pts, widths, col):
    for edge, c in ((5, tuple(int(v * 0.5) for v in col)), (0, col)):      # a thin dark outline, so a leg stands out on the body
        for (p, q), (w0, w1) in zip(zip(pts, pts[1:]), widths):
            for k in range(121):
                u = k / 120; x, y = _pt(lerp(p[0], q[0], u), lerp(p[1], q[1], u)); r = lerp(w0, w1, u) * SL / 2 + edge
                d.ellipse([x - r, y - r, x + r, y + r], fill=c)
def make_ant(path, flat=False):
    im = Image.new("RGBA", (SW, SH), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    dy = -0.13 if flat else 0.0                      # collapsed: the body on the ground, the legs splayed
    fem, tib = (0.040, 0.026), (0.022, 0.014)
    if flat:
        legs = [((0.63, 0.08), (0.80, 0.17), (1.02, 0.01)), ((0.54, 0.08), (0.60, 0.21), (0.80, 0.01)), ((0.46, 0.08), (0.24, 0.20), (0.01, 0.01))]
        far = [((0.62, 0.09), (0.74, 0.20), (0.92, 0.02)), ((0.54, 0.09), (0.44, 0.22), (0.34, 0.02)), ((0.45, 0.09), (0.30, 0.22), (0.08, 0.02))]
    else:
        legs = [((0.64, 0.20), (0.80, 0.315), (0.90, 0.012)), ((0.55, 0.19), (0.57, 0.335), (0.50, 0.012)), ((0.46, 0.19), (0.27, 0.365), (0.10, 0.012))]
        far = [((0.62, 0.21), (0.74, 0.31), (0.77, 0.03)), ((0.55, 0.20), (0.62, 0.32), (0.63, 0.03)), ((0.45, 0.20), (0.33, 0.35), (0.25, 0.03))]
    for a, k, f in far: _limb(d, [a, k, f, (f[0] + (0.05 if f[0] > 0.5 else -0.05), f[1] - 0.012)], [fem, tib, (0.012, 0.009)], FAR)
    hx, hy = 0.862, 0.245 + dy
    _limb(d, [(hx + 0.03, hy + 0.055), (hx + 0.09, hy + 0.165), (hx + 0.19, hy + 0.12), (hx + 0.245, hy + 0.02)], [(0.013, 0.015), (0.014, 0.016), (0.016, 0.012)], FAR)
    _blob(d, 0.150, 0.225 + dy, 0.30, 0.20, 6, DARK, DARK_HI)                       # gaster, with its plates
    for gx in (0.085, 0.150, 0.215):
        h = 0.098 * math.sqrt(max(0, 1 - ((gx - 0.15) / 0.15) ** 2)); c0 = 0.225 + dy + (gx - 0.15) * 0.105
        d.line([_pt(gx - 0.018 * (1 - ((t - 5) / 5) ** 2), c0 + h * (t - 5) / 5) for t in range(11)], fill=(30, 24, 26), width=7)
    _blob(d, 0.325, 0.212 + dy, 0.075, 0.040, 0, RUST)                              # the waist and its upright scale
    _blob(d, 0.328, 0.245 + dy, 0.034, 0.088, 0, RUST, RUST_HI)
    _blob(d, 0.445, 0.240 + dy, 0.20, 0.118, -8, RUST, RUST_HI)                     # thorax: back, middle, front hump
    _blob(d, 0.545, 0.255 + dy, 0.17, 0.108, 6, RUST, RUST_HI)
    _blob(d, 0.625, 0.262 + dy, 0.20, 0.140, 0, RUST, RUST_HI)
    _blob(d, 0.735, 0.255 + dy, 0.07, 0.050, 0, FAR)                                # neck
    for a, _, _ in legs: _blob(d, a[0], a[1] + 0.006, 0.062, 0.088, 14, RUST, RUST_HI)     # coxae
    _limb(d, [(hx + 0.095, hy - 0.085), (hx + 0.132, hy - 0.118)], [(0.034, 0.010)], DARK)  # jaws
    _blob(d, hx, hy, 0.235, 0.155, -34, RUST, RUST_HI)                              # head and eye
    ex, ey = _pt(hx + 0.012, hy + 0.030); d.ellipse([ex - 30, ey - 40, ex + 30, ey + 40], fill=(18, 14, 16)); d.ellipse([ex - 14, ey - 28, ex + 2, ey - 10], fill=(150, 150, 160))
    for a, k, f in legs: _limb(d, [a, k, f, (f[0] + (0.055 if f[0] > 0.7 else -0.055), f[1] - 0.004)], [fem, tib, (0.013, 0.009)], RUST)
    _limb(d, [(hx + 0.05, hy + 0.035), (hx + 0.12, hy + 0.150), (hx + 0.215, hy + 0.085), (hx + 0.255, hy - 0.02)], [(0.014, 0.016), (0.015, 0.018), (0.018, 0.013)], RUST)   # elbowed antenna
    im.save(path)
_sp, _spc = {}, {}
def ant(im, x, yg, L, flat=False):
    """The ant facing right: x = its tail end, yg = the ground, L = body length in px (tail to jaws)."""
    L = max(4, int(round(L)))
    if flat not in _sp: _sp[flat] = Image.open(f"{D}/ant{'_flat' if flat else ''}.png").convert("RGBA")
    s = L / SL
    if (flat, L) not in _spc:
        if len(_spc) > 40: _spc.clear()
        _spc[(flat, L)] = _sp[flat].resize((max(1, int(SW * s)), max(1, int(SH * s))), Image.LANCZOS)
    p = _spc[(flat, L)]
    im.paste(p, (int(x - SX0 * s), int(yg - p.height + 6 * s)), p)

def person(d, x, yb, h, col=INK, head=BALL):
    d.rounded_rectangle([x - h * 0.14, yb - h * 0.72, x + h * 0.14, yb], radius=max(1, int(h * 0.1)), fill=col)
    dot(d, x, yb - h * 0.86, h * 0.16, head)

def empire(d, cx, yb, ppm):
    """The Empire State Building to scale: 381 m to the roof, 443 m to the tip; about 129 m x 57 m at the street."""
    def R(w, a, b, col): d.rectangle([cx - w / 2 * ppm, yb - b * ppm, cx + w / 2 * ppm, yb - a * ppm], fill=col)
    for w, a, b in ((129, 0, 25), (96, 25, 85), (76, 85, 115), (57, 115, 320), (44, 320, 345), (14, 345, 372), (9, 372, 381)):
        R(w, a, b, STONE)
        R(w * 0.06, a, b, GLASS)
        for s in (-1, 1): d.rectangle([cx + (s * w * 0.27 - w * 0.03) * ppm, yb - b * ppm, cx + (s * w * 0.27 + w * 0.03) * ppm, yb - a * ppm], fill=GLASS)
        d.rectangle([cx + w * 0.40 * ppm, yb - b * ppm, cx + w / 2 * ppm, yb - a * ppm], fill=STONE_LO)
    d.line([(cx, yb - 381 * ppm), (cx, yb - 443 * ppm)], fill=GREY, width=max(3, int(3 * ppm)))

def vdim(d, x, y0, y1, col=INK):
    d.line([(x, y0), (x, y1)], fill=col, width=4)
    for y in (y0, y1): d.line([(x - 13, y), (x + 13, y)], fill=col, width=4)
def hdim(d, x0, x1, y, col=INK):
    d.line([(x0, y), (x1, y)], fill=col, width=4)
    for x in (x0, x1): d.line([(x, y - 13), (x, y + 13)], fill=col, width=4)

def scene(im, d, k, el, t):
    key = STAGES[k][0]
    if key == "count":
        ground(d, 1010)
        n = int(66 * smooth((el - 0.1) / 2.6) + 0.5)
        for j in range(n):                                       # a crowd of marching ants that fills the ground
            r, c = divmod(j, 6)
            ant(im, -60 + c * 190 + (r % 2) * 95 + (el * 34) % 60, 1050 + r * 42, 118)
        d.rounded_rectangle([130, 545, W - 130, 905], radius=36, fill=LIGHT)
        if el < 2.9:                                              # first all of them, then your share
            v = f"{20e15 * smooth(0.12 + el / 2.6):,.0f}"
            d.text((540, 700), v, font=font("ExtraBold", 54), fill=INK, anchor="mm")
            label(d, 540, 790, "ants", BALL, 44, "mm")
        else:
            person(d, 290, 875, 240)
            label(d, 290, 598, "you", INK, 34, "mm")
            d.text((640, 690), f"{2.4 * smooth((el - 2.8) / 0.9):.1f} million", font=font("ExtraBold", 88), fill=BALL, anchor="mm")
            label(d, 640, 780, "ants for every human", INK, 38, "mm")
    elif key == "weight":
        ground(d)
        u = smooth((el - 0.2) / 1.4); v = smooth((el - 1.6) / 1.1); px = 640 / HUMANS_MT   # both bars to scale
        h = MT * px * u
        d.rectangle([130, GY - h, 450, GY], fill=RUST)
        ant(im, 160, GY - h, 250)
        if u > 0.9: label(d, 290, GY - h / 2, "80 million t", LIGHT, 44, "mm", "ExtraBold")
        tag(d, 290, GY + 50, "all ants", INK, 36, "mm")
        if v > 0:
            hh = HUMANS_MT * px * v
            d.rectangle([630, GY - hh, 950, GY], fill=BLUE)
            for q in range(1, 5):
                if q * MT < HUMANS_MT * v: d.line([(630, GY - q * MT * px), (950, GY - q * MT * px)], fill=(150, 190, 250), width=4)
            for q in range(4): person(d, 690 + q * 66, GY - hh, 90)
            if v > 0.9: label(d, 790, GY - 2.5 * MT * px, "390 million t", LIGHT, 44, "mm", "ExtraBold")
            tag(d, 790, GY + 50, "all humans", INK, 36, "mm")
    elif key == "one":
        d.rounded_rectangle([60, 520, W - 60, 1420], radius=40, fill=(246, 243, 236))
        L = 660; mm = L / ANT_MM; x0 = 130
        ant(im, x0, 1110, L * smooth(0.55 + el / 1.6))
        d.rectangle([x0 - 40, 1180, x0 + 10 * mm + 20, 1300], fill=(255, 214, 90), outline=INK, width=3)   # a ruler in mm
        for q in range(0, 21):
            xx = x0 + q * mm / 2; d.line([(xx, 1180), (xx, 1180 + (46 if q % 2 == 0 else 26))], fill=INK, width=3)
            if q % 2 == 0: label(d, xx, 1258, str(q // 2), INK, 32, "mm")
        label(d, x0 + 5 * mm, 1345, "millimetres", GREY, 32, "mm")
        if el > 1.2: hdim(d, x0, x0 + L, 760); tag(d, x0 + L / 2, 710, "about 8 mm", BALL, 44, "mm", (246, 243, 236))
    elif key == "scale":
        ground(d)
        ant(im, 90, GY, 230); hdim(d, 90, 320, GY + 40); label(d, 205, GY + 78, "1× long", INK, 34, "mm")
        label(d, 205, GY - 170, "1× heavy", INK, 38, "mm", "ExtraBold")
        u = smooth((el - 0.3) / 0.8); L2 = lerp(230, 460, u)
        ant(im, 500, GY, L2); hdim(d, 500, 500 + L2, GY + 40); label(d, 500 + L2 / 2, GY + 78, "2× long", INK, 34, "mm")
        if u >= 1:
            label(d, 730, GY - 290, "8× heavy", BALL, 44, "mm", "ExtraBold")
            for j in range(min(8, int((el - 1.1) / 0.13) + 1)):  # the same weight as eight of the small ones
                ant(im, 520 + (j % 4) * 112, GY - 335 - (j // 4) * 62, 92)
        if el > 3.4:
            a = smooth((el - 3.4) / 2.2)
            d.rounded_rectangle([60, 530, W - 60, 790], radius=36, fill=LIGHT)
            label(d, 100, 600, "heavier", GREY, 36, "lm"); label(d, W - 100, 600, f"{8e15 * a ** 3:,.0f}×", INK, 48, "rm", "ExtraBold")
            label(d, 100, 710, "longer", GREY, 36, "lm"); label(d, W - 100, 710, f"{2e5 * a:,.0f}×", BALL, 72, "rm", "ExtraBold")
    elif key == "giant":
        ground(d)
        z = smooth((el - 0.5) / 2.0)                              # the camera grows: from the building to the whole ant
        ppm = math.exp(lerp(math.log(1.30), math.log(0.53), z)); L = LEN * ppm
        xt = lerp(-250, 80, z); bx = xt + 0.375 * L
        ant(im, xt, GY, L)
        empire(d, bx, GY, ppm)
        if z >= 1:
            back = GY - HGT * ppm; bk = xt + 0.625 * L
            hdim(d, xt, xt + L, GY + 45); tag(d, xt + L / 2, GY + 95, "about 1.6 km = 1 mile", INK, 38, "mm")
            tip = GY - EMPIRE_TIP * ppm
            d.line([(bx, tip), (bx, back - 100)], fill=INK, width=3)
            tag(d, bx, back - 120, f"Empire State {EMPIRE_TIP:.0f} m", INK, 34, "mm")
            if el > 3.0:
                d.line([(bk, back), (40, back)], fill=BALL, width=4)
                vdim(d, 40, back, GY, BALL)
                tag(d, 30, back - 42, "≈ 500 m", BALL, 40, "lm")

def hook_scene(im, d, el, t):
    ground(d)
    u = smooth(el / 2.2)
    ant(im, 130, GY + 60, 760 * lerp(0.55, 1.0, u))
    for j in range(42):                                          # ants from every side run into the big one
        a = j * 2.399; r = lerp(900, 0, min(1, max(0, (u * 1.25 - (j % 7) * 0.035))))
        x, y = 480 + math.cos(a) * r, GY + 40 - abs(math.sin(a)) * r * 0.12 + (j % 5) * 60 * (r / 900)
        if r > 230: ant(im, x - 40, y + 60, 84)
    label(d, 930, 850, "?", BALL, 230, "mm", "ExtraBold")

def outro_scene(im, d, el, t):
    ground(d)
    ppm = 0.46
    ant(im, 50, GY + 250, LEN * ppm, flat=True)
    empire(d, 985, GY + 250, ppm)
    label(d, 440, GY + 300, "on real ant legs: it collapses", LIGHT, 40, "mm", "ExtraBold")
    label(d, 440, GY + 352, "load on every bit of leg: about 200,000× more", LIGHT, 32, "mm")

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
        hook_scene(im, d, el, t)
        for j, part in enumerate(["every ant", "on Earth", "in one giant ant?"]):
            d.text((W / 2, 230 + j * 118), part, font=fit(d, part, "ExtraBold", 108, W - 70), fill=BALL if j == 2 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, 590), "how tall is it?", font=font("SemiBold", 46), fill=GREY, anchor="mm")
    elif kind == "stage":
        scene(im, d, k, el, t)
        sky = Image.new("RGB", (W, TOP - 8)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.0: card(d, k)
    else:
        outro_scene(im, d, el, t)
        for j, part in enumerate(["≈ 500 m tall, a mile long", "Which what if next?"]):
            d.text((W / 2, 215 + j * 110), part, font=fit(d, part, "ExtraBold", 92, W - 80), fill=BALL if j > 0 else INK, anchor="mm")
        d.rounded_rectangle([90, 420, W - 90, 1010], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 475), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("20 quadrillion ants, 12 Mt of dry carbon (PNAS 2022)",
                               "alive: 70% water, half of the dry weight is carbon",
                               "one real wood ant: about 8 mm, 10.3 mg",
                               "same shape and tissue, only bigger",
                               "height of its back: a third of its length (our estimate)",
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
    if not os.path.exists(f"{D}/ant.png") or "--redraw" in sys.argv: make_ant(f"{D}/ant.png"); make_ant(f"{D}/ant_flat.png", True)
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
        extra = {"hook": 0.4, "s0": 0.3, "s2": 0.3, "s3": 0.4, "s4": 1.0}.get(key, 0.3)   # time to see the numbers land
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
    FX = {"count": ("wind", 0.2), "weight": ("hit", 1.2), "one": ("wind", 0.2), "scale": ("hit", 0.9), "giant": ("wind", 0.5)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_giant_ant.mp4", FPS)
    srt(subs, f"{D}/whatif_giant_ant.srt")
    print("total", round(total, 1))
