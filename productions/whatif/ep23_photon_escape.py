"""What If 23 (14 Dec): "What if you followed one ray of light out of the Sun's core?" The light flies about a millimetre,
hits a particle and bounces off in a random direction, again and again: a random walk. Random steps only get you sqrt(N)
steps away (a drunk needs ~100 steps to get 10 steps from the start), so getting 487,000 km out (the top of the radiative
zone, 70% of the radius) in 1 mm steps takes (R/l)^2 = 2.4 x 10^23 bounces, a zigzag of 25,000 light years (almost to the
centre of the galaxy, 26,700 ly; straight out would be 1.6 s), so about 25,000 years: ~5x all written history. Honest:
the step grows from 0.1 mm deep inside to 3 mm near the top, so careful estimates run from 10,000 to 170,000 years (NASA;
with NASA's shells, 60,000). Then boiling gas carries the energy to the surface and it reaches Earth in 8 min 19 s. The
sunlight on your face started its walk before the pyramids, before writing, when mammoths still walked the Earth.
Every number computed two ways in physics_photon.py (formula and Monte Carlo walk; constant step and NASA's shells).
Values: IAU 2015 B3 / NASA Sun fact sheet (695,700 km), NASA/Marshall "The Solar Interior" (core 25%, radiative zone to
70%, 15 million C), NASA Sun-Earth Day 2007 "Ancient Sunlight" (free path 0.01-0.3 cm; 10,000-170,000 years; 100 random
steps -> 10 m), NASA Sun facts (about 170,000 years), Mitalas & Sills 1992, GRAVITY Collaboration 2019 (8.178 kpc),
ESA Gaia (Proxima 4.2465 ly), IAU 2012 au, Britannica (Great Pyramid c. 2560 BC, cuneiform c. 3200 BC), Vartanyan et al.
1993 (last mammoths, Wrangel Island, ~4,000 years ago).
The camera grows (a millimetre of bounces to the whole Sun; the zigzag from the Sun to the galaxy's centre; the timeline
back to the start of the walk); earlier answers stay as small chips under the title; space background for the steps inside
the Sun and out to the galaxy, light sky and green for the steps on Earth."""
import math, os, random, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_photon import (R, R_SUN, AU, LY, C, GC_LY, ELL, ELL_IN, ELL_OUT, RANGE, PYRAMID, WRITING, MAMMOTH,
                            steps, path_m, walk_years, straight_s, light_s, shells_years)
D = "/tmp/claude-0/whatif23"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, SPACE, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (14, 18, 40), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, SUNC, EARTHC, DIM = (90, 95, 110), (250, 250, 252), (255, 205, 70), (70, 140, 230), (150, 160, 185)
CORE, RAD, CONV, SAND = (255, 244, 190), (255, 208, 90), (245, 150, 50), (222, 190, 120)
VOICE = ("am_michael", 1.15)
GY = 1400

N, PATH_LY, YRS, YRS_SH = steps(), path_m() / LY, walk_years(), shells_years()
LS = light_s(); PROXIMA_LY = 4.2465
LS_TXT = f"{int(LS // 60)} min {LS % 60:.0f} s"
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip, space?
STAGES = [
    ("bounce", "1 mm", "then it hits a particle",
     "It flies about a millimetre, hits a particle, and bounces off in a random direction. Again and again.",
     ((f"{ELL_IN * 1e3:.1f} – {ELL_OUT * 1e3:.0f} mm", "the step (NASA)"), ("15 million °C", "the core")),
     "a new random direction, every time", "1 mm, bounce", True),
    ("drunk", "100 steps", "to get 10 steps away",
     "Like a drunk in a room: to get ten steps away takes about a hundred random steps. A hundred away? Ten thousand.",
     (("10 away", "≈ 100 steps"), ("100 away", "≈ 10,000 steps")), "distance × distance", "10 away = 100 steps", False),
    ("steps", "2.4 × 10²³", "bounces to get out",
     "Our ray must get four hundred and eighty-seven thousand kilometres out: two hundred and forty billion trillion bounces.",
     ((f"{R / 1e6:,.0f},000 km", "centre → top of the zone"), ("70%", "of the Sun's radius")),
     "(487,000 km ÷ 1 mm)²", "2.4 × 10²³ bounces", True),
    ("path", f"{round(PATH_LY, -3):,.0f} light years", "of zigzag",
     "That zigzag is twenty-five thousand light years long. Almost to the centre of our galaxy.",
     ((f"{straight_s():.1f} s", "straight out"), (f"{round(GC_LY, -2):,.0f} ly", "the galaxy's centre")),
     "almost to the centre of the galaxy", f"{round(PATH_LY, -3):,.0f} ly of zigzag", True),
    ("time", f"≈ {round(YRS, -3):,.0f} years", "inside the Sun",
     "So the trip takes about twenty-five thousand years. Five times all of written history.",
     ((f"{round(PYRAMID, -2):,.0f} years", "the pyramids"), (f"{round(WRITING, -2):,.0f} years", "writing")),
     "about 5× all of written history", f"≈ {round(YRS, -3):,.0f} years", False),
    ("honest", "10,000 – 170,000", "years: it depends on the step",
     "Honestly, the step changes: a tenth of a millimetre deep inside, three near the top. So estimates run from ten to a hundred and seventy thousand years.",
     (("10,000 y", "the low estimate"), ("170,000 y", "NASA's estimate")), f"layer by layer (0.1 → 3 mm): {round(YRS_SH, -3):,.0f} y",
     "10,000 – 170,000 y", False),
    ("escape", LS_TXT, "surface → your face",
     "Then boiling gas carries it up, and it flies free. Eight minutes and nineteen seconds later: your face.",
     ((LS_TXT, "at the speed of light"), ("150 million km", "Sun → Earth")), "the last 30%: boiling gas", None, True),
    ("ending", "before the pyramids", "before writing, too",
     "So the sunlight on your face today started its walk before the pyramids, before writing. When mammoths still walked the Earth.",
     ((f"{RANGE[0]:,}+ years", "on its way"), (f"{MAMMOTH:,} years", "since the last mammoth")), "mammoths still walked the Earth", None, False),
]
HOOK = "What if you could follow one ray of light out of the Sun's core?"
OUTRO = "Really, the energy walks: absorbed and sent out again. Which what if next?"
ASSUME = "energy, not one photon · from the centre · 1 mm steps (really 0.1–3 mm)"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def lerp_log(a, b, u): return math.exp(lerp(math.log(a), math.log(b), u))
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)
STARS = [(random.Random(i).randrange(W), random.Random(i + 500).randrange(0, H), random.Random(i + 77).choice((1, 2, 2, 3)),
          random.Random(i + 9).randrange(120, 230)) for i in range(220)]

def bg(d, space):
    if space:
        d.rectangle([0, 0, W, H], fill=SPACE)
        for x, y, s_, c in STARS: d.ellipse([x - s_ / 2, y - s_ / 2, x + s_ / 2, y + s_ / 2], fill=(c, c, min(255, c + 20)))
        return LIGHT
    for y in range(0, H, 4):
        a = y / H; d.rectangle([0, y, W, y + 4], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
    return INK

def ground(d, y=GY): d.rectangle([0, y, W, H], fill=GROUND)
def dot(d, x, y, r, col): d.ellipse([x - r, y - r, x + r, y + r], fill=col)
def glow(d, x, y, r, col, base=SPACE):
    for k in range(4, 0, -1):
        c = tuple(int(col[j] * (0.2 + 0.15 * (4 - k)) + base[j] * (0.8 - 0.15 * (4 - k))) for j in range(3)) if k > 1 else col
        dot(d, x, y, r * (1 + 0.35 * (k - 1)), c)
def ball(d, x, y, r):
    dot(d, x, y, r, BALL)
    if r > 8: d.ellipse([x - r * 0.55, y - r * 0.6, x - r * 0.15, y - r * 0.2], fill=(255, 170, 150))
def label(d, x, y, txt, col, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)

def sun(d, x, y, r, el, base=SPACE):
    glow(d, x, y, r, SUNC, base)
    for k in range(12):
        a = k * math.pi / 6 + el * 0.3
        d.line([(x + math.cos(a) * r * 1.15, y + math.sin(a) * r * 1.15), (x + math.cos(a) * r * 1.4, y + math.sin(a) * r * 1.4)], fill=SUNC, width=max(2, int(r / 14)))

def cutaway(d, x, y, r, labels=False, col=LIGHT):
    """The Sun cut open, to scale: core (inner 25%), radiative zone (to 70%), convection zone (the outer 30%)."""
    for f, c in ((1.0, CONV), (0.70, RAD), (0.25, CORE)):
        rr = r * f
        if rr > 6000: d.rectangle([0, 0, W, H], fill=c); continue
        dot(d, x, y, rr, c)
    if labels and r > 150:
        label(d, x, y - r * 0.12, "core", INK, 30)
        label(d, x, y - r * 0.48, "radiative zone", INK, 32)
        label(d, x, y - r * 0.86, "convection zone", INK, 30)

def person(d, x, y, s=1.0, col=INK):
    dot(d, x, y - 150 * s, 26 * s, col)
    d.line([(x, y - 124 * s), (x, y - 50 * s)], fill=col, width=int(10 * s))
    d.line([(x, y - 50 * s), (x - 26 * s, y)], fill=col, width=int(10 * s)); d.line([(x, y - 50 * s), (x + 26 * s, y)], fill=col, width=int(10 * s))
    d.line([(x, y - 110 * s), (x - 34 * s, y - 70 * s)], fill=col, width=int(9 * s)); d.line([(x, y - 110 * s), (x + 34 * s, y - 70 * s)], fill=col, width=int(9 * s))

def pyramid(d, x, y, s=1.0):
    d.polygon([(x - 150 * s, y), (x, y - 140 * s), (x + 150 * s, y)], fill=SAND, outline=(170, 140, 80))
    d.polygon([(x, y - 140 * s), (x + 150 * s, y), (x + 40 * s, y)], fill=(196, 162, 96))

def tablet(d, x, y, s=1.0):
    d.rounded_rectangle([x - 34 * s, y - 46 * s, x + 34 * s, y + 46 * s], radius=int(10 * s), fill=(196, 160, 120), outline=(130, 100, 70), width=2)
    for j in range(5): d.line([(x - 22 * s, y - 30 * s + j * 15 * s), (x + 22 * s, y - 30 * s + j * 15 * s)], fill=(120, 90, 60), width=3)

def mammoth(d, x, y, s=1.0, col=(120, 80, 55)):
    d.ellipse([x - 120 * s, y - 170 * s, x + 90 * s, y - 40 * s], fill=col)                    # body
    d.ellipse([x + 50 * s, y - 200 * s, x + 150 * s, y - 100 * s], fill=col)                   # head
    for lx in (-95, -45, 20, 60): d.rounded_rectangle([x + lx * s, y - 70 * s, x + (lx + 30) * s, y], radius=int(10 * s), fill=col)
    d.line([(x + 140 * s, y - 130 * s), (x + 160 * s, y - 60 * s), (x + 150 * s, y - 20 * s)], fill=col, width=int(22 * s), joint="curve")  # trunk
    d.arc([x + 70 * s, y - 140 * s, x + 200 * s, y - 40 * s], 30, 150, fill=(245, 240, 225), width=int(10 * s))      # tusk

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

def walk2d(seed, n, step, box=None, start=(0.0, 0.0)):
    rng = random.Random(seed); pts = [start]
    while len(pts) <= n:
        a = rng.uniform(0, 2 * math.pi); x, y = pts[-1][0] + math.cos(a) * step, pts[-1][1] + math.sin(a) * step
        if box and not (box[0] < x < box[2] and box[1] < y < box[3]): continue
        pts.append((x, y))
    return pts

# the bounce: 1 mm steps, zoomed in so 1 mm = 150 px
BOUNCE = walk2d(7, 40, 150, (110, 520, W - 110, 1330), (W / 2, 930))
DUST = [(random.Random(i).uniform(60, W - 60), random.Random(i + 900).uniform(500, 1360)) for i in range(70)]
# the drunk: the first seed whose walk leaves the 10-step circle after 90-115 steps
def _drunk():
    for s_ in range(1000):
        p = walk2d(s_, 400, 1.0)
        n = next((i for i, (x, y) in enumerate(p) if math.hypot(x, y) >= 10), None)
        if n and 97 <= n <= 103: return p[:n + 1]
DRUNK = _drunk()
SCRIBBLE = walk2d(11, 600, 1.0)            # 1 mm steps at the very centre of the Sun (in mm)

def fmt_len(m):
    if m < 1: return f"{m * 100:.0f} cm" if m >= 0.01 else f"{m * 1000:.0f} mm"
    if m < 1000: return f"{m:.0f} m"
    if m < 1e6: return f"{m / 1000:,.0f} km"
    return f"{m / 1e9:.1f} million km".replace(".0 ", " ") if m >= 1e9 else f"{m / 1000:,.0f} km"

def fmt_dist(m):
    ly = m / LY
    if ly >= 1: return f"{ly:,.0f} light years" if ly >= 10 else f"{ly:.1f} light years"
    if m >= 1e12: return f"{m / AU:,.0f} × Sun–Earth"
    return f"{m / 1e9:,.1f} million km" if m < 1e11 else f"{m / 1e9:,.0f} million km"

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "bounce":        # zoomed in: the red ball flies 1 mm, hits a particle, turns
        for x, y in DUST: dot(d, x, y, 7, (120, 110, 90))
        u = el / 0.42; n = int(u); f = u - n
        n = min(n, len(BOUNCE) - 2)
        for j in range(1, n + 1):
            dot(d, *BOUNCE[j], 11, SUNC)
            a = max(0.15, 1 - (n - j) / 12)
            c = tuple(int(BALL[i] * a + SPACE[i] * (1 - a)) for i in range(3))
            d.line([BOUNCE[j - 1], BOUNCE[j]], fill=c, width=5)
        (x0, y0), (x1, y1) = BOUNCE[n], BOUNCE[n + 1]
        bx, by = lerp(x0, x1, f), lerp(y0, y1, f)
        d.line([(x0, y0), (bx, by)], fill=BALL, width=5)
        ball(d, bx, by, 22)
        d.line([(W / 2 - 75, 1420), (W / 2 + 75, 1420)], fill=LIGHT, width=5)
        for xx in (W / 2 - 75, W / 2 + 75): d.line([(xx, 1405), (xx, 1435)], fill=LIGHT, width=5)
        label(d, W / 2, 1465, "1 mm", LIGHT, 36)
        return
    if key == "drunk":         # a room seen from above: random 1-metre steps, the 10-step circle
        ground(d, 470)
        cx, cy, st = W / 2, 930, 38
        for gx in range(int(cx - 11 * st), int(cx + 11 * st) + 1, st): d.line([(gx, cy - 11 * st), (gx, cy + 11 * st)], fill=(120, 185, 112), width=2)
        for gy in range(int(cy - 11 * st), int(cy + 11 * st) + 1, st): d.line([(cx - 11 * st, gy), (cx + 11 * st, gy)], fill=(120, 185, 112), width=2)
        n = min(len(DRUNK) - 1, int(max(0, el - 0.3) * 22))
        out = n == len(DRUNK) - 1
        d.ellipse([cx - 10 * st, cy - 10 * st, cx + 10 * st, cy + 10 * st], outline=BALL if out else LIGHT, width=6)
        pts = [(cx + x * st, cy + y * st) for x, y in DRUNK[:n + 1]]
        if len(pts) > 1: d.line(pts, fill=INK, width=4, joint="curve")
        dot(d, cx, cy, 9, LIGHT)
        ball(d, *pts[-1], 18)
        label(d, cx + 10 * st * 0.71 + 10, cy - 10 * st * 0.71 - 10, "10 steps", LIGHT, 34, "lb")
        d.rounded_rectangle([cx - 190, 1355, cx + 190, 1445], radius=30, fill=(255, 255, 255))
        label(d, cx, 1400, f"steps: {n}", BALL if out else INK, 50, "mm", "ExtraBold")
        return
    if key == "steps":         # the camera grows from a millimetre of bounces to the whole Sun cut open (inside a window)
        WY0, WY1 = 470, 1370
        sub = Image.new("RGB", (W - 80, WY1 - WY0), SPACE); sd = ImageDraw.Draw(sub)
        cx, cy = (W - 80) / 2, 470
        span = lerp_log(0.06, 2.25 * R_SUN, smooth((el - 1.4) / 4.6))
        s = (W - 160) / span
        cutaway(sd, cx, cy, R_SUN * s, labels=True)
        if 0.001 * s > 1.0:
            pts = [(cx + x * 1e-3 * s, cy + y * 1e-3 * s) for x, y in SCRIBBLE]
            sd.line(pts, fill=BALL, width=max(2, min(5, int(0.001 * s / 6))), joint="curve")
        ball(sd, cx, cy, 14)
        if 0.25 * R_SUN * s > 600: label(sd, cx, sub.size[1] - 60, "still inside the core", INK, 38)
        if el > 6.0:
            ye = cy + 40; xe = cx + R * s
            sd.line([(cx, ye), (xe, ye)], fill=INK, width=5)
            for xx in (cx, xe): sd.line([(xx, ye - 16), (xx, ye + 16)], fill=INK, width=5)
            label(sd, (cx + xe) / 2, ye + 40, "487,000 km", INK, 40, "mm", "ExtraBold")
        mask = Image.new("L", sub.size, 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, sub.size[0] - 1, sub.size[1] - 1], radius=40, fill=255)
        d._image.paste(sub, (40, WY0), mask)
        d.rounded_rectangle([40, WY0, W - 40, WY1], radius=40, outline=(60, 66, 96), width=3)
        d.text((W / 2, 1430), f"screen width: {fmt_len(span * (W - 80) / (W - 160))}", font=font("ExtraBold", 44), fill=LIGHT, anchor="mm")
        return
    if key == "path":          # the zigzag laid in a line: the camera grows from the Sun to the galaxy's centre
        x0, y = 120, 960
        L = lerp_log(1.2e9, path_m(), smooth((el - 0.3) / 5.0))
        span = max(1.4e9, L / 0.82)
        s = (W - 220) / span
        xg = x0 + GC_LY * LY * s
        if xg < W + 400:
            for j in range(5, 0, -1): dot(d, xg, y, 40 * j * min(1, (W + 400 - xg) / 400), (40 + 25 * (5 - j), 38 + 22 * (5 - j), 70 + 22 * (5 - j)))
            label(d, min(xg, W - 120), y + 230, "centre of", LIGHT, 32); label(d, min(xg, W - 120), y + 270, "the Milky Way", LIGHT, 32)
        d.line([(x0, y), (x0 + L * s, y)], fill=BALL, width=8)
        ball(d, x0 + L * s, y, 18)
        glow(d, x0, y, max(10, R_SUN * s), SUNC); label(d, x0, y - 70, "Sun", SUNC, 34)
        for name, dist in (("Earth", AU), ("Neptune", 30.07 * AU), ("nearest star", PROXIMA_LY * LY)):
            x = x0 + dist * s
            if 70 < x - x0 and x < W - 40:
                d.line([(x, y - 30), (x, y + 30)], fill=LIGHT, width=4)
                label(d, x, y - 60 if name != "Neptune" else y + 66, name, EARTHC if name == "Earth" else LIGHT, 32)
        d.text((W / 2, 1250), "zigzag so far:", font=font("SemiBold", 34), fill=DIM, anchor="mm")
        d.text((W / 2, 1310), fmt_dist(L), font=font("ExtraBold", 56), fill=LIGHT, anchor="mm")
        return
    if key == "time":          # a timeline in years ago; the camera grows back to the start of the walk
        ground(d)
        x1, y = W - 140, 1180
        span = lerp_log(6000, YRS * 1.12, smooth((el - 0.8) / 2.8))
        s = (x1 - 90) / span
        d.line([(0, y), (x1, y)], fill=INK, width=5)
        step_ = 1000 if span < 9000 else 5000
        for v in range(0, int(span) + 1, step_):
            x = x1 - v * s; d.line([(x, y - 14), (x, y + 14)], fill=INK, width=3)
            if v and (v % 5000 == 0 or span < 9000): label(d, x, y + 44, f"{v:,}", GREY, 28, "mm", "SemiBold")
        label(d, 60, y + 92, "years ago", GREY, 30, "lm", "SemiBold")
        person(d, x1, y - 20, 0.75); label(d, x1, y + 44, "today", INK, 30)
        xp = x1 - PYRAMID * s; pyramid(d, xp, y - 14, 0.7 if s > 0.05 else 0.45); label(d, xp, y - 150 if s > 0.05 else y - 105, "pyramids", INK, 30)
        xw = x1 - WRITING * s; tablet(d, xw, y - 230 if s > 0.05 else y - 190, 0.8); label(d, xw, y - 300 if s > 0.05 else y - 250, "writing", INK, 30)
        xs = x1 - YRS * s
        if xs > 30:
            sun(d, xs, 760, 50, el, SKY1); label(d, xs, 680, "walk starts", INK, 32)
            u = smooth((el - 3.4) / 2.2)
            d.line([(xs, y - 40), (lerp(xs, x1, u), y - 40)], fill=BALL, width=8); ball(d, lerp(xs, x1, u), y - 40, 20)
        return
    if key == "honest":        # the same walk, other steps: bars to scale, NASA's range shaded
        x0, x1 = 90, W - 90; y0 = 620; top = 180_000
        X = lambda v: x0 + (x1 - x0) * v / top
        d.rectangle([X(RANGE[0]), y0 - 70, X(RANGE[1]), y0 + 5 * 150 - 60], fill=(255, 225, 215))
        label(d, (X(RANGE[0]) + X(RANGE[1])) / 2, y0 + 5 * 150 - 30, "the published range", BALL, 30)
        rows = [("3 mm steps", 3e-3), ("1 mm steps", ELL), ("0.1 → 3 mm, layer by layer", None), ("0.15 mm steps", 0.15e-3)]
        n = min(len(rows), int(smooth((el - 0.3) / 6.0) * len(rows) + 0.999))
        for j, (name, l) in enumerate(rows[:n]):
            v = walk_years(l=l) if l else YRS_SH; yy = y0 + j * 150
            d.rounded_rectangle([x0, yy, x1, yy + 40], radius=20, fill=(255, 255, 255))
            d.rounded_rectangle([x0, yy, max(x0 + 40, X(v)), yy + 40], radius=20, fill=BALL if l is None else INK)
            label(d, x0, yy - 12, name, INK, 32, "ls", "Bold")
            label(d, x1, yy - 12, f"{round(v, -3):,.0f} years", BALL if l is None else INK, 32, "rs", "ExtraBold")
        return
    if key == "escape":        # up through the boiling zone, out, and across to Earth
        cx, cy, r = 40, 960, 560
        cutaway(d, cx, cy, r)
        for j in range(7):     # boiling cells in the convection zone
            a = -0.9 + j * 0.3; rr = r * 0.85
            bx_, by_ = cx + math.cos(a) * rr, cy + math.sin(a) * rr
            d.arc([bx_ - 50, by_ - 50, bx_ + 50, by_ + 50], (el * 90 + j * 50) % 360, (el * 90 + j * 50 + 250) % 360, fill=(200, 105, 30), width=6)
        u = smooth((el - 0.3) / 2.0)
        rb = lerp(0.70, 1.0, u) * r
        xe = W - 90
        if el < 2.4: ball(d, cx + rb * 0.94, cy - rb * 0.33, 20)
        else:
            v = smooth((el - 2.4) / 2.6)
            sx, sy = cx + r * 0.94, cy - r * 0.33
            bx, by = lerp(sx, xe, v), lerp(sy, cy - 250, v)
            d.line([(sx, sy), (bx, by)], fill=(255, 240, 160), width=6); ball(d, bx, by, 18)
            t = LS * v
            label(d, W / 2 + 150, 1330, f"{int(t // 60)} min {t % 60:02.0f} s", LIGHT, 64, "mm", "ExtraBold")
        dot(d, xe, cy - 250, 26, EARTHC); label(d, xe, cy - 190, "Earth", EARTHC, 34)
        label(d, W / 2 + 150, 1400, "(distance not to scale)", DIM, 28, "mm", "SemiBold")
        return
    if key == "ending":        # you in the sunshine; behind you, older things than the light
        ground(d)
        sun(d, 150, 560, 80, el, SKY1)
        u = smooth((el - 0.2) / 2.2)
        for j in range(3):
            d.line([(150, 560), (lerp(150, 880, u), lerp(560 + j * 20, GY - 170, u))], fill=(255, 236, 150), width=4)
        mammoth(d, 260, GY + 10, 1.0)
        pyramid(d, 560, GY + 10, 1.2)
        person(d, 880, GY - 10, 1.1)
        ball(d, lerp(150, 865, u), lerp(560, GY - 175, u), 18)
        return

def hook_scene(d, el):
    ground(d)
    person(d, 820, GY - 10, 1.2)
    cutaway(d, 400, 960, 300)
    j = walk2d(3, 60, 9)
    n = min(len(j) - 1, int(el * 14))
    d.line([(400 + x, 960 + y) for x, y in j[:n + 1]] if n else [(400, 960), (401, 960)], fill=BALL, width=3)
    ball(d, 400 + j[n][0], 960 + j[n][1], 16)

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    space = kind == "stage" and STAGES[k][7]
    txt = bg(d, space)
    if kind == "hook":
        hook_scene(d, el)
        for j, part in enumerate(["follow one ray", "of light out of", "the Sun's core?"]):
            d.text((W / 2, 250 + j * 112), part, font=fit(d, part, "ExtraBold", 100, W - 70), fill=BALL if j == 2 else INK, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=txt, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, DIM if space else GREY)
        if el > 1.2: card(d, k)
    else:
        ground(d); person(d, 860, GY - 10, 1.0); sun(d, 180, 1180, 60, el + 5, SKY1)
        for j, part in enumerate([f"{RANGE[0]:,} – {RANGE[1]:,} years", f"then {LS_TXT}", "Which what if next?"]):
            d.text((W / 2, 250 + j * 112), part, font=fit(d, part, "ExtraBold", 92 if j == 0 else 76, W - 80), fill=BALL if j == 0 else txt, anchor="mm")
        d.rounded_rectangle([90, 560, W - 90, 1075], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 615), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("the energy walks, not one photon", "start at the very centre", "1 mm steps (really 0.1–3 mm)",
                               "radiative zone to 70% of the radius", "then convection: fast")):
            d.text((140, 690 + j * 75), "· " + a, font=fit(d, "· " + a, "SemiBold", 38, W - 300), fill=GREY, anchor="lm")
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=txt, anchor="mm")
    d.text((W / 2, 1855), ASSUME, font=fit(d, ASSUME, "Medium", 28, W - 60), fill=DIM if space else (30, 40, 30), anchor="mm")
    im.save(f"{D}/f/{i:05d}.jpg", quality=90)

def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))

def srt(lines_at, path):
    def ts(x):
        ms = int(round(x * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    open(path, "w").write("\n".join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{txt}\n" for i, (a, b, txt) in enumerate(lines_at)))

if __name__ == "__main__":
    os.makedirs(f"{D}/f", exist_ok=True)
    if not os.environ.get("KEEP") and not AUDIO_ONLY and "--frames" not in sys.argv: [os.remove(f"{D}/f/{f}") for f in os.listdir(f"{D}/f")]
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
        extra = {"s1": 0.5, "s2": 0.6, "s3": 0.6, "s4": 0.8, "s6": 0.5}.get(key, 0.25)  # time to see the circle, the Sun, the timeline
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    # one sound effect per step: whooshes and thuds only (mix.py refuses anything tonal)
    FX = {"bounce": ("hit", 0.45), "drunk": ("wind", 0.3), "steps": ("wind", 0.3), "path": ("wind", 0.4), "time": ("wind", 1.6),
          "honest": ("hit", 0.4), "escape": ("wind", 2.4), "ending": ("hit", 2.2)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_photon_escape.mp4", FPS)
    srt(subs, f"{D}/whatif_photon_escape.srt")
    print("total", round(total, 1))
