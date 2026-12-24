"""What If 56 (24 Dec): "What if gravity switched off for five seconds?" A tight Short (at most 45 s).
On the equator the Earth carries you east at 465 m/s (WGS 84 radius 6,378,137 m, one turn per 86,164.0989 s, IERS;
omega x R gives the same): 1.36x the speed of sound. Gravity off: you go on in a straight line, 2.3 km in 5 s. The twist:
the ground turns with you, so after 5 s you are only 42 cm up (geometry sqrt(R^2 + d^2) - R | 1/2 omega^2 R t^2).
The air above you falls upward: its own pressure, no longer balanced by its weight, pushes it up at g (9.80665 | the
US Standard Atmosphere 1976 pressure gradient at 5 km, 9.79 m/s^2): 123 m in 5 s, higher than the Statue of Liberty
(93 m, NPS), still rising at 49 m/s (an ideal-fluid estimate for air 2-8 km up). The Moon (384,400 km, 1.022 km/s,
NASA) flies 5.1 km straight on and leaves its curved path by 3.4 cm (v^2/r | G(M+m)/r^2). Then gravity is back: you
drop the 42 cm and land at 2.9 m/s, like stepping off a chair.
Every number two ways in physics_gravity_off.py. Light sky and green ground (space for the Moon); earlier answers stay
as small chips under the title; the red ball is your party balloon.
Test: hook=vraag; topic=verdwijnt; end=volgende; length=<=45 s
Hook (5 candidates, picked the first: the whole question in one short breath, everyday you against the whole planet):
  1 "What if gravity switched off for five seconds?"   <- picked (also the YouTube title)
  2 "Gravity switches off. You have five seconds."
  3 "What happens in five seconds without gravity?"
  4 "Turn off gravity for five seconds: where do you end up?"
  5 "What if the Earth let go of you for five seconds?"
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep56_gravity_off.py"""
import json, math, os, random, re, subprocess, sys, urllib.request
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY, with_subscribe, draw_subscribe  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_gravity_off import check, T as TSIM, LIBERTY, MOON_R, MOON_V, G_EQ

M1, M2 = check()                         # both methods agree (asserts)
V, DIST, MACH, RISE, AIR, AIR_V = M1["v"], M1["dist"], M1["mach"], M1["rise"], M1["air"], M1["air_v"]
MOON_D, MOON_OFF, LAND = M1["moon_d"], M1["moon_off"], M1["land"]

D = "/tmp/claude-0/whatif56"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
SPACE1, SPACE2 = (8, 10, 28), (26, 32, 64)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
EARTHC, LAND_C, MOONC, CLOUD, LIBC, WOOD = (60, 120, 220), (90, 170, 90), (205, 205, 212), (255, 255, 255), (110, 175, 150), (170, 110, 60)
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("spin", f"{V:.0f} m/s", "the Earth spins you east",
     "At the equator, Earth spins you at four hundred sixty-five metres per second. Gravity off: you fly straight on, "
     "two point three kilometres.",
     ((f"{V:.0f} m/s", "at the equator"), (f"{DIST / 1000:.1f} km", "in 5 seconds")),
     f"{MACH:.1f}× the speed of sound", f"you: {DIST / 1000:.1f} km"),
    ("rise", f"{RISE * 100:.0f} cm", "that's how high you get",
     "But the ground turns with you. After five seconds, you're just forty-two centimetres up.",
     ((f"{DIST / 1000:.1f} km", "sideways"), (f"{RISE * 100:.0f} cm", "up")),
     "the ground curves away only a little", f"up: {RISE * 100:.0f} cm"),
    ("air", f"+{AIR:.0f} m", "the sky falls upward",
     "The air above you falls upward, as fast as things normally fall. A hundred and twenty-three metres.",
     ((f"{AIR:.0f} m", "in 5 seconds"), (f"{AIR_V:.0f} m/s", "and still rising")),
     f"higher than the Statue of Liberty ({LIBERTY:.0f} m)", f"air: +{AIR:.0f} m"),
    ("moon", f"{MOON_OFF * 100:.1f} cm", "the Moon leaves its path",
     "The Moon flies straight on for five kilometres. It leaves its path by just three point four centimetres.",
     ((f"{MOON_D / 1000:.1f} km", "Moon in 5 s"), (f"{MOON_OFF * 100:.1f} cm", "off its path")),
     f"and it orbits {MOON_R / 1000:,.0f} km away", f"Moon: {MOON_OFF * 100:.1f} cm"),
    ("back", f"{LAND:.1f} m/s", "gravity's back: you land",
     "Then gravity's back. You drop those forty-two centimetres, like stepping off a chair.",
     ((f"{RISE * 100:.0f} cm", "the drop"), (f"{LAND:.1f} m/s", "landing speed")),
     "like stepping off a chair", None),
]
HOOK = "What if gravity switched off for five seconds?"
OUTRO = with_subscribe("Assumptions: gravity off everywhere, Earth holds together. Which what if next?")
ASSUME = "thought experiment · gravity off 5 s everywhere · Earth holds together · on the equator · ≈ = estimate"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def mixc(c1, c2, u): return tuple(int(c1[i] * (1 - u) + c2[i] * u) for i in range(3))
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)

random.seed(56)
STARS = [(random.uniform(20, W - 20), random.uniform(20, H_PX - 20), random.choice((1.5, 2, 2.5, 3))) for _ in range(150)]

def bg(d, dark):
    for y in range(0, H_PX, 4):
        a = y / H_PX
        d.rectangle([0, y, W, y + 4], fill=mixc(mixc(SKY1, SKY2, a), mixc(SPACE1, SPACE2, a), dark))
    if dark > 0.5:
        for x, y, r in STARS: dot(d, x, y, r, (235, 240, 255))
def ground(d, y=GY): d.rectangle([0, y, W, H_PX], fill=GROUND)
def dot(d, x, y, r, col): d.ellipse([x - r, y - r, x + r, y + r], fill=col)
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

def arrow(d, p0, p1, col, width=8, head=26):
    (x0, y0), (x1, y1) = p0, p1
    d.line([p0, p1], fill=col, width=width)
    a = math.atan2(y1 - y0, x1 - x0)
    d.polygon([(x1 + head * 0.4 * math.cos(a), y1 + head * 0.4 * math.sin(a)),
               (x1 - head * math.cos(a - 0.45), y1 - head * math.sin(a - 0.45)),
               (x1 - head * math.cos(a + 0.45), y1 - head * math.sin(a + 0.45))], fill=col)

def person(d, x, yb, h, col=INK, balloon=None):
    """A simple standing figure, feet at (x, yb), height h px; balloon = (dx, dy, r) for the red party balloon."""
    hr = h * 0.11; w = max(3, int(h * 0.07))
    dot(d, x, yb - h + hr, hr, col)
    d.line([(x, yb - h + 2 * hr), (x, yb - h * 0.45)], fill=col, width=w)
    d.line([(x, yb - h * 0.45), (x - h * 0.14, yb)], fill=col, width=w); d.line([(x, yb - h * 0.45), (x + h * 0.14, yb)], fill=col, width=w)
    d.line([(x, yb - h * 0.72), (x - h * 0.18, yb - h * 0.5)], fill=col, width=w)
    hx, hy = x + h * 0.2, yb - h * 0.82
    d.line([(x, yb - h * 0.72), (hx, hy)], fill=col, width=w)
    if balloon:
        bx, by, r = hx + balloon[0], hy + balloon[1], balloon[2]
        d.line([(hx, hy), (bx, by + r)], fill=GREY, width=2)
        d.ellipse([bx - r * 0.85, by - r, bx + r * 0.85, by + r], fill=BALL)
        d.ellipse([bx - r * 0.45, by - r * 0.7, bx - r * 0.1, by - r * 0.3], fill=(255, 160, 135))

def cloud(d, cx, cy, s, col=CLOUD):
    for dx, dy, r in ((0, 0, 60), (60, 10, 48), (-55, 12, 44), (25, -30, 46)):
        dot(d, cx + dx * s, cy + dy * s, r * s, col)

def clock(d, x, y, s):
    """Seconds since gravity switched off, top right of the drawing."""
    tag(d, x, y, f"t = {s:.1f} s", INK, 34, "mm")

def sim_t(el, L, t0=0.4, t1=1.2):
    return TSIM * smooth((el - t0) / max(1.0, L - t0 - t1))

def chair(d, x, ppm):
    seat = 0.45 * ppm; w = 0.42 * ppm
    d.rectangle([x - w / 2, GY - seat - 12, x + w / 2, GY - seat], fill=WOOD)
    d.rectangle([x + w / 2 - 12, GY - seat - 0.45 * ppm, x + w / 2, GY - seat], fill=WOOD)
    for lx in (x - w / 2 + 4, x + w / 2 - 14): d.rectangle([lx, GY - seat, lx + 10, GY], fill=WOOD)

def ruler(d, x, ppm, top_cm=60):
    d.rectangle([x, GY - top_cm / 100 * ppm - 10, x + 80, GY], fill=(250, 226, 120), outline=INK, width=3)
    for c in range(0, top_cm + 1, 5):
        y = GY - c / 100 * ppm; ln = 36 if c % 10 == 0 else 20
        d.line([(x, y), (x + ln, y)], fill=INK, width=3)
        if c % 10 == 0 and 0 < c: label(d, x + 58, y, str(c), INK, 24, "mm", "Bold")
    label(d, x + 40, GY - top_cm / 100 * ppm - 38, "cm", INK, 26, "mm", "Bold")

def scene(d, k, el, L):
    key = STAGES[k][0]
    if key == "spin":
        cx, cy, r = 360, 1010, 270
        dot(d, cx, cy, r, EARTHC)
        for dx, dy, rr in ((-80, -60, 90), (60, 70, 70), (-20, 150, 60), (120, -120, 50)):
            dot(d, cx + dx, cy + dy, rr, LAND_C)
        d.arc([cx - r - 40, cy - r - 40, cx + r + 40, cy + r + 40], 200, 250, fill=LIGHT, width=6)   # spin direction
        a = math.radians(250); ax_, ay_ = cx + (r + 40) * math.cos(a), cy + (r + 40) * math.sin(a)
        arrow(d, (ax_ - 14, ay_ + 6), (ax_ + 8, ay_ - 4), LIGHT, 6, 26)
        y0 = cy - r                                       # you, on top of the globe (the equator seen from the side)
        s = sim_t(el, L)
        x = cx + (W - 120 - cx) * s / TSIM
        dashed(d, (cx, y0), (W - 60, y0), INK, 3)
        person(d, x, y0, 90, INK, (8, -46, 20))
        if s > 0.05: arrow(d, (x + 30, y0 - 120), (x + 150 if x < W - 220 else W - 40, y0 - 120), BALL, 8, 26)
        tag(d, min(x, W - 230) + 60, y0 + 50, f"{V * s / 1000:.1f} km", INK, 30, "mm")
        clock(d, W - 150, TOP + 50, s)
        tag(d, cx, cy + r + 60 if cy + r + 60 < 1440 else 1440, "not to scale", GREY, 24, "mm")
        if el > 1.0: tag(d, 800, 1150, f"{V:.0f} m/s, straight on", BALL, 30, "mm")
    elif key == "rise":
        ground(d)
        ppm = 360
        ruler(d, 140, ppm)
        s = sim_t(el, L, 0.3, 0.8)
        h = s ** 2 / TSIM ** 2 * RISE                    # 1/2 a t^2
        px = 620; yb = GY - h * ppm
        dashed(d, (260, yb), (px - 40, yb), BALL, 5, 20)
        person(d, px, yb, 1.75 * ppm, INK, None)
        dot(d, px + 0.2 * 1.75 * ppm + 10, GY - 0.82 * 1.75 * ppm - h * ppm - 40, 26, BALL)
        d.line([(px + 0.2 * 1.75 * ppm, GY - 0.82 * 1.75 * ppm - h * ppm), (px + 0.2 * 1.75 * ppm + 10, GY - 0.82 * 1.75 * ppm - h * ppm - 14)], fill=GREY, width=2)
        if h > 0.01: tag(d, 920, yb - 0, f"{h * 100:.0f} cm", BALL, 34, "mm")
        clock(d, W - 150, TOP + 50, s)
        tag(d, W / 2, GY + 70, f"→ {V * s / 1000:.1f} km east: the ground came along", INK, 28, "mm")
    elif key == "air":
        ground(d)
        ax, mmax = 120, 150
        ppm = (GY - TOP - 70) / mmax
        def ym(m): return GY - m * ppm
        d.line([(ax, GY), (ax, ym(mmax))], fill=INK, width=3)
        for m in range(0, mmax + 1, 25):
            d.line([(ax - 12, ym(m)), (ax, ym(m))], fill=INK, width=3)
            label(d, ax - 18, ym(m), f"{m}", INK, 24, "rm", "SemiBold")
        label(d, ax + 10, ym(mmax) - 30, "metres risen", INK, 26, "lm", "SemiBold")
        # Statue of Liberty to scale (ground to torch 93 m): pedestal 47 m, statue 46 m
        lx = 300
        d.polygon([(lx - 50, GY), (lx - 38, ym(47)), (lx + 38, ym(47)), (lx + 50, GY)], fill=(150, 140, 130))
        d.polygon([(lx - 26, ym(47)), (lx - 16, ym(80)), (lx + 16, ym(80)), (lx + 26, ym(47))], fill=LIBC)
        dot(d, lx, ym(84), 12, LIBC)
        d.line([(lx + 12, ym(80)), (lx + 24, ym(LIBERTY - 3))], fill=LIBC, width=10)
        dot(d, lx + 25, ym(LIBERTY - 1.5), 9, (255, 170, 60))
        tag(d, lx, ym(LIBERTY) - 40, f"Statue of Liberty {LIBERTY:.0f} m", INK, 26, "mm")
        s = sim_t(el, L, 0.3, 1.0)
        h = 0.5 * AIR * 2 / TSIM ** 2 * s ** 2
        base = ym(h)
        for j, (cx, dy, sc) in enumerate(((560, 40, 0.9), (760, 10, 1.1), (950, 50, 0.8))):
            cloud(d, cx, base - dy - 40 * sc, sc)
        dashed(d, (460, base), (W - 30, base), BALL, 5, 20)
        dashed(d, (460, GY - 4), (W - 30, GY - 4), LIGHT, 3, 16)
        if h > 3: tag(d, 760, base + 40, f"air: +{h:.0f} m", BALL, 32, "mm")
        clock(d, W - 150, TOP + 50, s)
        tag(d, 760, GY + 60, "the sky 2–8 km up, rising", INK, 26, "mm")
    elif key == "moon":
        ex, ey, R = 150, 1430, 820
        dot(d, ex, ey, 46, EARTHC); dot(d, ex - 10, ey - 8, 18, LAND_C)
        label(d, ex + 80, ey + 10, "Earth", LIGHT, 28, "lm", "Bold")
        d.arc([ex - R, ey - R, ex + R, ey + R], 270, 350, fill=(160, 170, 200), width=4)
        a = math.radians(-62); mx, my = ex + R * math.cos(a), ey + R * math.sin(a)
        tx, ty = -math.sin(a), math.cos(a)                # clockwise tangent: right and down
        dashed(d, (mx, my), (mx + 520 * tx, my + 520 * ty), BALL, 4, 18)
        dot(d, mx, my, 44, MOONC); dot(d, mx - 12, my - 10, 9, (175, 175, 185)); dot(d, mx + 14, my + 12, 6, (175, 175, 185))
        label(d, mx - 60, my - 60, "Moon", LIGHT, 28, "rm", "Bold")
        tag(d, 520, 560, f"{MOON_R / 1000:,.0f} km · not to scale", GREY, 24, "mm")
        # zoom box: the curved path and the straight one, 3.4 cm apart after 5 s
        bx0, by0, bx1, by1 = 560, 930, 1030, 1330
        d.rounded_rectangle([bx0, by0, bx1, by1], radius=24, fill=(245, 246, 250), outline=LIGHT, width=3)
        label(d, (bx0 + bx1) / 2, by0 + 34, "zoom: after 5 seconds", INK, 28, "mm", "Bold")
        s = sim_t(el, L, 0.3, 1.0)
        ppc = 60.0
        off = MOON_OFF * 100 * (s / TSIM) ** 2
        yl = by0 + 120
        d.line([(bx0 + 30, yl), (bx1 - 120, yl)], fill=BALL, width=6)
        label(d, bx0 + 34, yl - 26, "straight on", BALL, 24, "lm", "SemiBold")
        d.line([(bx0 + 30, yl + off * ppc), (bx1 - 120, yl + off * ppc)], fill=(120, 130, 160), width=6)
        label(d, bx0 + 34, yl + off * ppc + 28, "its orbit", (90, 100, 130), 24, "lm", "SemiBold")
        rx = bx1 - 90
        d.rectangle([rx, yl - 10, rx + 60, yl + 4 * ppc + 10], fill=(250, 226, 120), outline=INK, width=2)
        for c in range(0, 41):
            y = yl + c / 10 * ppc; ln = 28 if c % 10 == 0 else 16 if c % 5 == 0 else 9
            d.line([(rx, y), (rx + ln, y)], fill=INK, width=2)
            if c % 10 == 0: label(d, rx + 46, y, str(c // 10), INK, 20, "mm", "Bold")
        if off > 0.3: tag(d, bx0 + 200, yl + off * ppc / 2, f"{off:.1f} cm", INK, 30, "mm")
        clock(d, W - 150, TOP + 50, s)
    elif key == "back":
        ground(d)
        ppm = 360
        chair(d, 260, ppm)
        ruler(d, 420, ppm)
        px = 740
        vu = RISE * 2 / TSIM                              # upward drift at the moment gravity returns
        tf = (vu + LAND) / G_EQ                           # real fall time, shown 3x slowed after 0.8 s
        u = max(0.0, (el - 0.8) / 3.0)
        h = max(0.0, RISE + vu * u - 0.5 * G_EQ * u * u)
        yb = GY - h * ppm
        person(d, px, yb, 1.75 * ppm, INK, None)
        if el < 0.8 + 3 * tf + 0.2:
            arrow(d, (930, TOP + 120), (930, TOP + 300), BALL, 10, 34)
            tag(d, 930, TOP + 70, "g is back", BALL, 30, "mm")
        if h <= 0:
            for j in range(6):
                dot(d, px - 90 + 36 * j, GY - 8 - 6 * (j % 2), 10, (200, 200, 190))
            tag(d, 930, 900, f"lands at {LAND:.1f} m/s", INK, 30, "mm")
        tag(d, 260, GY - 0.45 * ppm - 0.45 * ppm - 40, "chair seat 45 cm", INK, 24, "mm")

def hook_scene(d, el):
    ground(d)
    cloud(d, 230, 760, 1.0); cloud(d, 860, 640, 0.8)
    person(d, 480, GY, 220, INK, (20, -110, 46))
    arrow(d, (820, 840), (820, 1100), INK, 12, 40)
    label(d, 820, 800, "gravity", INK, 34, "mm", "Bold")
    u = smooth((el - 0.8) / 0.6)
    if u > 0:
        r = 70 * u
        d.line([(820 - r, 970 - r), (820 + r, 970 + r)], fill=BALL, width=14)
        d.line([(820 - r, 970 + r), (820 + r, 970 - r)], fill=BALL, width=14)

def outro_scene(d, el):
    ground(d)
    person(d, 300, GY + 120, 150, INK, (10, -70, 30))
    chair(d, 760, 200)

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
    kind, k = seg[2], seg[3]; el = t - seg[0]; L = seg[1] - seg[0]
    dark = 1.0 if kind == "stage" and STAGES[k][0] == "moon" else 0.0
    fg = INK if dark < 0.5 else LIGHT
    sub = (70, 80, 100) if dark < 0.5 else (170, 178, 200)
    im = Image.new("RGB", (W, H_PX)); d = ImageDraw.Draw(im)
    bg(d, dark)
    if kind == "hook":
        hook_scene(d, el)
        for j, part in enumerate(["gravity off", "for 5 seconds?"]):
            d.text((W / 2, 260 + j * 130), part, font=fit(d, part, "ExtraBold", 120, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, 520), "Earth, Moon, Sun: no pull at all", font=fit(d, "Earth, Moon, Sun: no pull at all", "SemiBold", 46, W - 80), fill=GREY, anchor="mm")
    elif kind == "stage":
        scene(d, k, el, L)
        sky = Image.new("RGB", (W, TOP - 8)); sd = ImageDraw.Draw(sky); bg(sd, dark); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=fg, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, sub)
        if el > 1.2: card(d, k)
    else:
        outro_scene(d, el)
        for j, part in enumerate([f"you: {DIST / 1000:.1f} km, {RISE * 100:.0f} cm up", f"Moon: {MOON_OFF * 100:.1f} cm off", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 84 if j < 2 else 76, W - 80), fill=BALL if j == 1 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 1060], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("Earth 6,378.137 km, 1 turn per 86,164 s (WGS 84, IERS)",
                               "air: pressure push = g (US Standard Atmosphere 1976)",
                               "air estimate: ideal fluid, the sky 2–8 km up",
                               f"Moon {MOON_R / 1000:,.0f} km, {MOON_V / 1000:.3f} km/s (NASA)",
                               f"Statue of Liberty {LIBERTY:.0f} m (NPS) · g {G_EQ:.2f} m/s² (WGS 84)",
                               "gravity off 5 s everywhere, Earth holds together")):
            d.text((140, 590 + j * 56), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
        draw_subscribe(d, W, 1000, font)
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=fg, anchor="mm")
    d.text((W / 2, 1855), ASSUME, font=fit(d, ASSUME, "Medium", 28, W - 60), fill=(30, 40, 30) if dark < 0.5 and not (kind == "stage" and STAGES[k][0] == "spin") else (LIGHT if dark >= 0.5 else INK), anchor="mm")
    im.save(f"{D}/f/{i:05d}.jpg", quality=90)

def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))

def srt(lines_at, path):
    def ts(x):
        ms = int(round(x * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    open(path, "w").write("\n".join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{txt}\n" for i, (a, b, txt) in enumerate(lines_at)))

def music(path):
    if os.path.exists(path): return
    req = urllib.request.Request("https://ai-workflow-production-4c95.up.railway.app/api/stock/music",
                                 data=json.dumps({"tag": "ambient", "count": 1}).encode(), headers={"Content-Type": "application/json"})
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
        extra = {"s1": 0.4, "s4": 0.55}.get(key, 0.3)   # time to see the numbers land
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
    FX = {"spin": ("wind", 0.4), "rise": ("wind", 0.3), "air": ("wind", 0.3), "moon": ("wind", 0.3), "back": ("hit", 0.8 + 3 * 0.31)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_gravity_off.mp4", FPS)
    srt(subs, f"{D}/whatif_gravity_off.srt")
    print("total", round(total, 1))
