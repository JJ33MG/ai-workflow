"""What If 26 (15 Dec): "What if the Earth were squeezed into a black hole? How big would it be?" The Schwarzschild
radius r = 2GM/c^2 with NASA's Earth mass and CODATA G: 8.9 mm (1.8 cm across, a marble). For scale the Sun, 333,000
times heavier, would be 333,000 times bigger: 3 km. Packed that tight: 2 x 10^30 kg per cubic metre, 2 x 10^27 times
water and 5 trillion times a neutron star. Escape speed 11.2 km/s from today's Earth, the speed of light at the edge of
the black hole. The day after: sunlight still 1,361 W/m2, the year still 365 days. The surprise ending: the Moon keeps
its orbit (same mass, same pull), 27.3 days a lap around a marble. Every number computed two ways in
physics_blackhole.py (formula with G x M and with the measured GM, scaled from the Sun's value; a closed form for the
density; the pull on the Moon of a 6,371 km ball by quadrature against the point mass).
Values: NASA Earth, Moon and Sun fact sheets, CODATA 2018 G (NIST), SI c, IAU 2015 B3 (Sun GM, luminosity), IAU 2012
(au), Kopp & Lean 2011 (1,360.8 W/m2), NASA Imagine the Universe / NICER (neutron star ~4 x 10^17 kg/m3, as What If 20).
Honest framing (assumptions): a thought experiment; how it could happen is ignored; a non-rotating black hole (the real
Earth spins ~736x too much for a black hole its mass); the density is a mean over the horizon's volume.
The camera grows (from the Earth shrinking onto a centimetre ruler, to kilometres for the Sun, to the Moon's orbit);
earlier answers stay as small chips under the title; light sky and green; the red ball is the Moon (and the rocket)."""
import math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_blackhole import (GM_E, GM_SUN, R_E, A_MOON, T_MOON_D, RHO_NS, RHO_W, RHO_E, C, r_s, density, v_esc,
                               irradiance, kepler_days, G, M_MOON, AU)
D = "/tmp/claude-0/whatif26"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, OCEAN, LAND, HOLE = (90, 95, 110), (250, 250, 252), (60, 120, 220), (90, 170, 80), (8, 8, 14)
SUNC, GLASS = (255, 200, 60), (120, 200, 230)
VOICE = ("am_michael", 1.15)
GY = 1400

RS = 2 * GM_E / C ** 2                      # 8.870 mm
RS_SUN = 2 * GM_SUN / C ** 2                # 2,953 m
RATIO = GM_SUN / GM_E                       # 332,946
RHO = density()                             # 2.04e30
V0, VH = v_esc(R_E), v_esc(RS)              # 11.19 km/s, c
T_MOON = kepler_days(A_MOON, GM_E + G * M_MOON)
YEAR = kepler_days(AU, GM_SUN + GM_E)
SUN_W = irradiance()
SUP = str.maketrans("0123456789", "⁰¹²³⁴⁵⁶⁷⁸⁹")
def sci(x):
    e = math.floor(math.log10(x)); return f"{x / 10 ** e:.0f}×10{str(e).translate(SUP)}"
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("size", f"{RS * 1e3:.1f} mm", "Earth as a black hole: its radius",
     "Squeeze the whole Earth until not even light gets out. It becomes a black hole just nine millimetres in radius. The size of a marble.",
     (("6,371 km", "Earth now"), (f"{RS * 1e3:.1f} mm", "black hole")), f"r = 2GM/c²: {2 * RS * 100:.1f} cm across", f"Earth: {RS * 1e3:.1f} mm"),
    ("sun", f"{RS_SUN / 1e3:.0f} km", "the Sun as a black hole",
     "For scale: the Sun is three hundred and thirty-three thousand times heavier. As a black hole, it would be three kilometres in radius.",
     ((f"{round(RATIO, -3):,.0f}×", "the mass"), (f"{round(RATIO, -3):,.0f}×", "the size")), f"Sun: {RS_SUN / 1e3:.2f} km · Earth: {RS * 1e3:.2f} mm", f"Sun: {RS_SUN / 1e3:.0f} km"),
    ("dense", f"{sci(RHO)} kg/m³", "packed into that marble",
     "Packed that tight, it is two billion billion billion times denser than water. And five trillion times denser than a neutron star.",
     (("1,000 kg/m³", "water"), (f"{sci(RHO)} kg/m³", "black-hole Earth")), f"{RHO / RHO_NS / 1e12:.0f} trillion × a neutron star (4×10¹⁷)", f"{sci(RHO)} kg/m³"),
    ("escape", f"{VH / 1e3:,.0f} km/s", "escape speed at its edge",
     "To leave Earth today, a rocket needs eleven kilometres a second. At the edge of the black hole: three hundred thousand. The speed of light. So nothing gets out.",
     ((f"{V0 / 1e3:.1f} km/s", "from Earth now"), (f"{VH / 1e3:,.0f} km/s", "from the edge")), f"{round(VH / V0, -2):,.0f}× faster: the speed of light", "escape: light speed"),
    ("day", f"{SUN_W:,.0f} W/m²", "sunlight: the same as today",
     "And the day after? The Sun shines just as bright. The black hole still circles the Sun at thirty kilometres a second, once every three hundred and sixty-five days.",
     ((f"{SUN_W:,.0f} W/m²", "sunlight"), (f"{YEAR:.2f} days", "one year")), "Earth's orbit: unchanged, 29.8 km/s", "year: 365 days"),
    ("moon", f"{T_MOON_D:.1f} days", "the Moon's orbit: unchanged",
     "And the biggest surprise: the Moon. It doesn't fall in. Same mass, same pull. It keeps circling a marble, every twenty-seven days, exactly as before.",
     (("384,400 km", "the Moon's distance"), (f"{T_MOON_D:.1f} days", "one lap")), "gravity counts the mass, not the size", None),
]
HOOK = "What if the Earth were squeezed into a black hole? How big would it be?"
OUTRO = "We ignored how it could happen, and the Earth's spin. Which what if next?"
ASSUME = "thought experiment · non-rotating black hole · how it happens ignored · NASA, CODATA"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def loglerp(a, b, u): return math.exp(lerp(math.log(a), math.log(b), u))
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)
def bg(d):
    for y in range(0, H, 4):
        a = y / H; d.rectangle([0, y, W, y + 4], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
def ground(d, y=GY): d.rectangle([0, y, W, H], fill=GROUND)
def dot(d, x, y, r, col): d.ellipse([x - r, y - r, x + r, y + r], fill=col)
def ball(d, x, y, r, col=BALL):
    dot(d, x, y, r, col)
    if r > 8: d.ellipse([x - r * 0.55, y - r * 0.6, x - r * 0.15, y - r * 0.2], fill=(255, 170, 150))
    d.ellipse([x - r, y - r, x + r, y + r], outline=INK, width=max(1, int(min(3, r / 6))))
def label(d, x, y, txt, col=INK, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)

def earth(d, x, y, r, dark=0.0):
    """The Earth seen from space: ocean and a few continents; dark (0..1) blends it towards black."""
    def mixc(c): return tuple(int(c[i] * (1 - dark) + HOLE[i] * dark) for i in range(3))
    dot(d, x, y, r, mixc(OCEAN))
    if r > 6:
        for (ox, oy, ax, ay) in ((-0.35, -0.3, 0.32, 0.22), (0.25, -0.05, 0.22, 0.38), (-0.2, 0.35, 0.25, 0.18), (0.45, -0.45, 0.15, 0.12)):
            d.ellipse([x + (ox - ax) * r, y + (oy - ay) * r, x + (ox + ax) * r, y + (oy + ay) * r], fill=mixc(LAND))
    d.ellipse([x - r, y - r, x + r, y + r], outline=INK, width=max(1, int(min(3, r / 10))))

def hole(d, x, y, r):
    """The black hole: a black ball with a thin glowing ring (light bent around it)."""
    if r < 1.5: dot(d, x, y, 2, HOLE); return
    rr = r * 1.25
    d.ellipse([x - rr, y - rr, x + rr, y + rr], outline=(255, 190, 120), width=max(1, int(r / 8)))
    dot(d, x, y, r, HOLE)

def dashed_circle(d, x, y, r, col, n=72, w=3):
    for k in range(0, n, 2):
        a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
        d.arc([x - r, y - r, x + r, y + r], math.degrees(a0), math.degrees(a1), fill=col, width=w)

def burj_icon(d, x, ybase, h, col=(150, 160, 185)):
    u = h / 828.0
    tiers = ((70, 0, 150), (55, 150, 330), (40, 330, 500), (26, 500, 600), (14, 600, 660))
    for w_, a, b in tiers: d.rectangle([x - w_ / 2 * u, ybase - b * u, x + w_ / 2 * u, ybase - a * u], fill=col)
    d.polygon([(x - 6 * u, ybase - 660 * u), (x + 6 * u, ybase - 660 * u), (x, ybase - 828 * u)], fill=col)

def person(d, x, yfeet, hp, col=INK):
    hr = hp * 0.12; w = max(2, int(hp / 22))
    hip, neck = (x, yfeet - hp * 0.45), (x, yfeet - hp * 0.78)
    d.line([(x - hp * 0.12, yfeet), hip, (x + hp * 0.12, yfeet)], fill=col, width=w, joint="curve")
    d.line([hip, neck], fill=col, width=w)
    d.line([(neck[0] - hp * 0.18, neck[1] + hp * 0.16), neck, (neck[0] + hp * 0.18, neck[1] + hp * 0.16)], fill=col, width=w)
    dot(d, x, neck[1] - hr * 1.05, hr, col)

def arrow(d, x0, y0, x1, y1, col, w=8):
    d.line([(x0, y0), (x1, y1)], fill=col, width=w)
    a = math.atan2(y1 - y0, x1 - x0); L = 26
    d.polygon([(x1, y1), (x1 - L * math.cos(a - 0.45), y1 - L * math.sin(a - 0.45)), (x1 - L * math.cos(a + 0.45), y1 - L * math.sin(a + 0.45))], fill=col)

def chips(d, k):
    items = [STAGES[j][6] for j in range(k) if STAGES[j][6]][-3:]
    if items: d.text((W / 2, 405), "  ·  ".join(items), font=fit(d, "  ·  ".join(items), "SemiBold", 30, W - 80), fill=GREY, anchor="mm")

def card(d, k):
    (a, la), (b, lb) = STAGES[k][4]
    d.rounded_rectangle([90, 1500, W - 90, 1745], radius=40, fill=(255, 255, 255))
    for x, val, lab, col in ((W / 2 - 215, a, la, INK), (W / 2 + 215, b, lb, BALL)):
        d.text((x, 1560), val, font=fit(d, val, "ExtraBold", 62, 400), fill=col, anchor="mm")
        d.text((x, 1616), lab, font=font("SemiBold", 30), fill=GREY, anchor="mm")
    d.text((W / 2, 1693), STAGES[k][5], font=fit(d, STAGES[k][5], "SemiBold", 42, W - 240), fill=INK, anchor="mm")

def fmt_len(m):
    if m >= 1e3: return f"{m / 1e3:,.0f} km"
    if m >= 1: return f"{m:,.0f} m"
    if m >= 0.01: return f"{m * 100:.1f} cm"
    return f"{m * 1e3:.1f} mm"

def ruler(d, x0, y, s, n=14):
    """A centimetre ruler: s = pixels per cm."""
    d.rectangle([x0 - 10, y, x0 + n * s + 10, y + 70], fill=(250, 230, 150), outline=INK, width=2)
    for c in range(n + 1):
        d.line([(x0 + c * s, y), (x0 + c * s, y + 24)], fill=INK, width=2)
        if c < n: d.text((x0 + c * s, y + 44), f"{c}", font=font("SemiBold", 24), fill=INK, anchor="mm")
        for mm in range(1, 10):
            if c < n: d.line([(x0 + c * s + mm * s / 10, y), (x0 + c * s + mm * s / 10, y + (14 if mm == 5 else 9))], fill=INK, width=1)
    d.text((x0 + n * s - 4, y + 44), "cm", font=font("SemiBold", 24), fill=INK, anchor="mm")

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "size":            # the Earth shrinks while the camera zooms in, until it lies on a centimetre ruler
        u = smooth((el - 0.3) / 3.6)
        R = loglerp(R_E, RS, u)                               # metres, the radius right now
        S = 64.0                                              # final: 64 px per cm
        rpx = loglerp(330, RS * 100 * S, u)                   # pixels for that radius
        cx, cy = 440, lerp(930, GY - 70 - RS * 100 * S, u)
        if u > 0.8:
            ground(d)
            ruler(d, 60, GY - 70, S)
            gm = (cx + 4.0 * S, GY - 70 - 0.8 * S)              # a 16 mm glass marble for comparison
            dot(d, gm[0], gm[1], 0.8 * S, GLASS); d.ellipse([gm[0] - 0.8 * S, gm[1] - 0.8 * S, gm[0] + 0.8 * S, gm[1] + 0.8 * S], outline=INK, width=2)
            d.ellipse([gm[0] - 0.45 * S, gm[1] - 0.5 * S, gm[0] - 0.1 * S, gm[1] - 0.15 * S], fill=(225, 245, 255))
            label(d, gm[0] + 90, gm[1] - 120, "a glass marble, 1.6 cm", GREY, 30, wt="SemiBold")
        if u < 0.97: earth(d, cx, cy, rpx, dark=u)
        else: hole(d, cx, cy, rpx)
        if u < 0.6:
            for j in range(8):                                # squeeze arrows
                a = j * math.pi / 4; r0 = rpx + 150; r1 = rpx + 40
                arrow(d, cx + r0 * math.cos(a), cy + r0 * math.sin(a), cx + r1 * math.cos(a), cy + r1 * math.sin(a), BALL, 7)
        txt = f"radius {fmt_len(R)}"
        d.text((W / 2, 520), txt, font=font("ExtraBold", 64), fill=BALL, anchor="mm")
        if u > 0.95:
            label(d, cx, cy - rpx - 150, "the whole Earth", INK, 38, wt="ExtraBold")
            label(d, cx, cy - rpx - 105, f"{2 * RS * 100:.1f} cm across", INK, 34)
        else:
            scale_m = 200 / (rpx / R)                         # a 200 px scale bar shows the zoom
            d.line([(W - 300, 640), (W - 100, 640)], fill=INK, width=5)
            for xx in (W - 300, W - 100): d.line([(xx, 628), (xx, 652)], fill=INK, width=5)
            label(d, W - 200, 680, f"this wide: {fmt_len(scale_m)}", INK, 28, wt="SemiBold")
        return
    if key == "sun":             # the camera grows from centimetres to kilometres; the Sun's black hole appears
        zoom = smooth((el - 0.3) / 3.0)
        span = loglerp(0.25, 9000.0, zoom)                    # metres of height shown above the ground
        s = 820 / span; base = GY
        ground(d)
        X = lambda dx: 80 + dx * s
        bx, br = X(5000), RS_SUN * s                           # the Sun as a black hole, resting on the ground
        if bx - br < W: hole(d, bx, base - br, br)
        burj_icon(d, X(300), base, 828 * s)
        if 1.75 * s < 900: person(d, X(0.35), base, max(3, 1.75 * s))
        mr = max(4, RS * s)
        hole(d, X(0.1), base - mr, mr)
        if span < 1.0: label(d, X(0.1), base - 2 * mr - 50, "Earth", INK, 34, wt="ExtraBold")
        if span > 30: label(d, 30, base + 44, "Earth's black hole (1.8 cm) is down here", INK, 30, anchor="lm")
        if 828 * s > 60: label(d, max(30, X(300) - 40), base - 828 * s - 30, "Burj Khalifa 828 m", INK, 28, anchor="lm")
        if 150 < br < 330:
            label(d, bx, base - br - br * 1.25 - 40, "the Sun as a black hole", BALL, 36, wt="ExtraBold")
            d.line([(bx, base - br), (bx + br, base - br)], fill=(255, 190, 120), width=4)
            label(d, bx + br / 2, base - br - 30, f"{RS_SUN / 1e3:.2f} km", LIGHT, 32)
        return
    if key == "dense":           # a log-scale ladder of densities
        ground(d)
        hole(d, 140, GY - 60, 28)
        label(d, 140, GY - 140, "1.8 cm", INK, 30)
        items = (("water", RHO_W, GREY), ("Earth today (average)", RHO_E, (60, 130, 60)), ("neutron star", RHO_NS, INK), ("black-hole Earth", RHO, BALL))
        x0, x1, y0 = 120, W - 60, 620
        lo, hi = 2.0, math.log10(RHO) + 0.4
        for j, (lab, p, col) in enumerate(items):
            yy = y0 + j * 160; f = smooth((el - 0.4 - 0.7 * j) / 0.8)
            w_ = (x1 - x0) * (math.log10(p) - lo) / (hi - lo) * f
            d.rounded_rectangle([x0, yy, x1, yy + 50], radius=25, fill=(255, 255, 255), outline=INK, width=2)
            if w_ > 50: d.rounded_rectangle([x0, yy, x0 + w_, yy + 50], radius=25, fill=col)
            d.text((x0, yy - 12), lab, font=font("Bold", 32), fill=INK, anchor="ls")
            e = math.floor(math.log10(p)); mnt = p / 10 ** e
            v = f"{p:,.0f} kg/m³" if p < 1e4 else f"{mnt:.0f}×10{str(e).translate(SUP)} kg/m³"
            d.text((x1, yy - 12), v, font=font("ExtraBold", 32), fill=col, anchor="rs")
        label(d, (x0 + x1) / 2, y0 + 4 * 160 - 10, "each step on the bar: ×10", GREY, 28, wt="SemiBold")
        return
    if key == "escape":          # left: today's Earth and a rocket (red ball) that falls back; right: light bending back
        ground(d)
        ex, ey, er = 270, 1020, 150
        earth(d, ex, ey, er)
        label(d, ex, ey + er + 40, "Earth now", INK, 32)
        u = (el % 3.0) / 3.0                                 # the red ball goes up and falls back, again and again
        hgt = 230 * 4 * u * (1 - u)
        ball(d, ex, ey - er - 14 - hgt, 14)
        label(d, ex, 560, f"needs {V0 / 1e3:.1f} km/s", (40, 110, 40), 36, wt="ExtraBold")
        hx, hy, hr = 800, 1020, 60
        hole(d, hx, hy, hr)
        a2 = smooth((el - 1.6) / 1.5)
        for j in range(8):                                    # light rays go out, stop and fall back in
            ang = j * math.pi / 4 + math.pi / 8
            if a2 <= 0.03: continue
            ph = (el - 1.6) % 2.0 / 2.0 if el > 3.1 else a2 / 2
            L = 130 * math.sin(math.pi * ph)
            r0 = hr * 1.4; r1 = r0 + max(L, 1)
            x0, y0, x1, y1 = hx + r0 * math.cos(ang), hy + r0 * math.sin(ang), hx + r1 * math.cos(ang), hy + r1 * math.sin(ang)
            if L < 30: continue
            if ph < 0.5: arrow(d, x0, y0, x1, y1, (255, 190, 60), 6)
            else: arrow(d, x1, y1, x0, y0, (255, 190, 60), 6)
        label(d, hx, hy + 150, "black-hole Earth", INK, 32)
        label(d, hx, 560, "even light falls back", BALL, 36, wt="ExtraBold")
        n = lerp(V0 / 1e3, VH / 1e3, smooth((el - 2.6) / 1.8))
        d.text((W / 2, 690), f"{n:,.1f} km/s" if n < 100 else f"{n:,.0f} km/s", font=font("ExtraBold", 72), fill=BALL if n > 1000 else INK, anchor="mm")
        return
    if key == "day":             # the Sun, Earth's orbit, the black hole going round where the Earth was (not to scale)
        sx, sy, sr = -40, 1000, 230
        for j in range(14):                                   # sunlight rays
            a = (j - 6.5) * 0.12
            d.line([(sx + sr * math.cos(a), sy + sr * math.sin(a)), (sx + 1150 * math.cos(a), sy + 1150 * math.sin(a))], fill=(255, 235, 150), width=4)
        dot(d, sx, sy, sr, SUNC)
        label(d, 110, sy, "Sun", INK, 40, wt="ExtraBold")
        orb = 700
        d.arc([sx - orb, sy - orb, sx + orb, sy + orb], -45, 45, fill=INK, width=3)
        th = math.radians(-25 + 30 * smooth(el / 7.0))
        bx, by = sx + orb * math.cos(th), sy + orb * math.sin(th)
        dashed_circle(d, sx + orb * math.cos(math.radians(-25)), sy + orb * math.sin(math.radians(-25)), 46, GREY)
        if el > 0.8: label(d, sx + orb * math.cos(math.radians(-25)) + 10, sy + orb * math.sin(math.radians(-25)) - 80, "Earth was here", GREY, 30)
        hole(d, bx, by, 12)
        arrow(d, bx, by, bx - 90 * math.sin(th), by + 90 * math.cos(th), INK, 5)
        label(d, bx + 40, by + 70, "29.8 km/s", INK, 32, anchor="lm")
        label(d, W / 2, 1420, "distances not to scale", GREY, 26, wt="SemiBold")
        return
    if key == "moon":            # the camera grows from the marble to the Moon's orbit; the Moon (red ball) laps it
        cx, cy = W / 2, 1000
        zoom = smooth((el - 0.2) / 2.6)
        span = loglerp(0.06, 9.4e8, zoom)                    # metres across the screen width
        s = 1000 / span
        rb = max(3, RS * s)
        if 4 < R_E * s < 3000: dashed_circle(d, cx, cy, R_E * s, GREY)
        if 30 < R_E * s < 900: label(d, cx, cy - R_E * s - 30, "where the ground was (6,371 km)", GREY, 28)
        if A_MOON * s < 2000:
            d.ellipse([cx - A_MOON * s, cy - A_MOON * s, cx + A_MOON * s, cy + A_MOON * s], outline=INK, width=3)
        lap = smooth((el - 3.0) / 6.0)
        ang = -math.pi / 2 + 2 * math.pi * lap
        mx, my = cx + A_MOON * s * math.cos(ang), cy + A_MOON * s * math.sin(ang)
        if A_MOON * s < 2000: ball(d, mx, my, max(10, 1737.4e3 * s))
        if A_MOON * s < 600 and el > 3.0: label(d, mx, my - 50, "Moon", BALL, 32, wt="ExtraBold")
        hole(d, cx, cy, rb)
        if span < 1: label(d, cx, cy + rb + 60, "the black hole, 1.8 cm", INK, 32)
        if zoom < 0.98:
            d.line([(W - 300, 640), (W - 100, 640)], fill=INK, width=5)
            for xx in (W - 300, W - 100): d.line([(xx, 628), (xx, 652)], fill=INK, width=5)
            label(d, W - 200, 680, f"this wide: {fmt_len(200 / s)}", INK, 28, wt="SemiBold")
        days = T_MOON_D * lap
        d.rounded_rectangle([W / 2 - 230, 470, W / 2 + 230, 560], radius=30, fill=(255, 255, 255))
        d.text((W / 2, 515), f"day {days:.1f}", font=font("ExtraBold", 50), fill=INK, anchor="mm")
        if zoom > 0.98:
            label(d, W / 2, 1440, "to scale: 384,400 km", GREY, 28, wt="SemiBold")
            label(d, cx, cy + 50, "black hole (1.8 cm) in the middle", INK, 28, wt="SemiBold")
        return

def hook_scene(d, el):
    u = smooth(el / 1.8)
    cx, cy = W / 2, 1000; r = lerp(330, 150, u)
    earth(d, cx, cy, r, dark=0.25 * u)
    for j in range(8):
        a = j * math.pi / 4; r0 = r + 170; r1 = r + 40
        arrow(d, cx + r0 * math.cos(a), cy + r0 * math.sin(a), cx + r1 * math.cos(a), cy + r1 * math.sin(a), BALL, 8)
    if el > 1.0: label(d, cx, cy + r + 230, "how big would it be?", INK, 54, wt="ExtraBold")

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    bg(d)
    if kind == "hook":
        hook_scene(d, el)
        for j, part in enumerate(["the Earth", "squeezed into", "a black hole?"]):
            d.text((W / 2, 250 + j * 115), part, font=fit(d, part, "ExtraBold", 100, W - 60), fill=BALL if j == 2 else INK, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k)
        if el > 1.2: card(d, k)
    else:
        cx, cy, orb = W / 2, 1080, 330                        # the Moon still going round a marble
        d.ellipse([cx - orb, cy - orb, cx + orb, cy + orb], outline=INK, width=3)
        a = -math.pi / 2 + el * 0.9
        ball(d, cx + orb * math.cos(a), cy + orb * math.sin(a), 22)
        hole(d, cx, cy, 10)
        for j, part in enumerate([f"Earth: {RS * 1e3:.1f} mm", "the Moon wouldn't notice", "Which what if next?"]):
            d.text((W / 2, 235 + j * 115), part, font=fit(d, part, "ExtraBold", 92 if j == 0 else 66, W - 80), fill=BALL if j == 0 else INK, anchor="mm")
        d.rounded_rectangle([90, 1500, W - 90, 1745], radius=40, fill=(255, 255, 255))
        for j, ln in enumerate(["Assumptions: a thought experiment,", "a non-rotating black hole (real Earth spins too much),",
                                "how it could happen ignored. Every number two ways."]):
            d.text((W / 2, 1550 + j * 52), ln, font=fit(d, ln, "SemiBold", 34, W - 240), fill=INK, anchor="mm")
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
        [os.remove(f"{D}/f/{f}") for f in os.listdir(f"{D}/f")]   # KEEP=1: only draw missing frames
    lines = [("hook", HOOK)] + [(f"s{i}", st[3]) for i, st in enumerate(STAGES)] + [("outro", OUTRO)]
    t = 0.0; plan = []; voice = []; subs = []
    for key, text in lines:
        p = f"{D}/{key}.mp3"
        if not os.path.exists(p): say(text, VOICE[0], p, speed=VOICE[1])
        L = dur(p); start = t
        lead = 0.1 if key == "hook" else 0.4
        voice.append((p, t + lead))
        parts = [x for x in re.split(r"(?<=[.?:!])\s+", text) if x]
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        extra = {"hook": 0.4, "s0": 0.6, "s5": 1.0, "outro": 0.6}.get(key, 0.3)   # time to see the marble, the Moon's lap
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--plan" in sys.argv: print([(round(a, 2), round(b, 2), k, n) for a, b, k, n in plan], round(total, 2)); sys.exit()
    if "--frames" in sys.argv:
        for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(",")): frame((int(x * FPS), plan))
        print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    fxs = []  # (sound, start s, volume, length s): whooshes and thuds only, one per step
    for (s_, e, kind, k) in plan:
        if kind == "hook": fxs.append(("wind", s_ + 0.05, 0.3, 1.4))            # the squeeze
        elif kind == "stage":
            key = STAGES[k][0]
            fxs.append(("hit", s_ + 3.6, 0.3, 1.2) if key == "size" else ("hit", s_ + 0.6, 0.3, 1.2) if key == "dense" else ("wind", s_ + 0.2, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_earth_black_hole.mp4", FPS)
    srt(subs, f"{D}/whatif_earth_black_hole.srt")
    print("total", round(total, 1))
