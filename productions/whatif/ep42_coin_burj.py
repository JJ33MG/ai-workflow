"""What If 42 (20 Dec): "What if you dropped a coin from the top of the Burj Khalifa?" The tower is 828 m (CTBUH): two
and a half Eiffel Towers (330 m). With no air a US quarter (5.67 g, US Mint) would fall 13.0 s and hit at 127 m/s = 459
km/h (g from NIST): faster than any Formula 1 car (372.5 km/h). That is 46 J: a 1 kg bag of sugar dropped on your head
from 4.7 m. But a coin is flat and light; it tumbles, and the air (1.225 kg/m3, ISO 2533) pushes back: drag like a flat
disk (Cd 1.17, Hoerner) caps it at 13.0 m/s = 47 km/h, Usain Bolt's top speed (44.7 km/h), reached after only 20 m;
pennies measured at 11-22 m/s (Bloomfield, UVA). The fall takes 65 s instead of 13. The twist: it lands with 0.48 J, 97
times less, like the bag of sugar from 5 cm. It stings, it does not kill: myth busted.
Every number two ways in physics_coin.py (closed form | RK4 integration). Not the coin from the Space Station (ep14):
that one never falls at all; this one falls and the air wins.
The camera: the tower to scale next to the Eiffel Tower, the fall without air beside an F1 bar, the sugar bag over you,
the speed against the distance fallen (with and without air), two towers racing the clock, then the bag from 5 cm.
Earlier answers stay as small chips under the title; light sky and green; the red ball is you.
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep42_coin_burj.py"""
import math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_coin import H, G, RHO, CD, COINS, COIN, MEASURED_MS, EIFFEL, F1_KMH, BOLT_MS, method1, method2, sugar_h

D = "/tmp/claude-0/whatif42"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
GLASS, GLASS_L, IRON, COIN_C, COIN_D, SUGAR = (120, 140, 170), (175, 192, 215), (120, 84, 60), (200, 204, 212), (130, 134, 145), (246, 240, 226)
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area

M1, M2 = method1(), method2()
V_VAC, T_VAC, VT, T_AIR, X95 = M1["v_vac"], M1["t_vac"], M1["v_t"], M1["t_air"], M1["x95"]
E_VAC, E_AIR = M1["e_vac"], M1["e_air"]
KMH_VAC, KMH_AIR = V_VAC * 3.6, VT * 3.6
MASS_G, DIAM_MM = COINS[COIN][0] * 1000, COINS[COIN][1] * 1000
FAST = VT * MEASURED_MS[1] / MEASURED_MS[0]; E_FAST = 0.5 * COINS[COIN][0] * FAST ** 2
assert abs(M2["v_air"] / VT - 1) < 0.005 and abs(M2["t_air"] / T_AIR - 1) < 0.005 and abs(M2["e_vac"] / E_VAC - 1) < 0.005

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("height", f"{H:.0f} m", "the Burj Khalifa",
     "The Burj Khalifa is eight hundred and twenty-eight metres tall. Two and a half Eiffel Towers, stacked.",
     ((f"{H:.0f} m", "Burj Khalifa (CTBUH)"), (f"{EIFFEL:.0f} m", "Eiffel Tower")), f"{H / EIFFEL:.1f} Eiffel Towers on top of each other", f"{H:.0f} m"),
    ("vacuum", f"{KMH_VAC:.0f} km/h", "with no air at all",
     "With no air, the coin falls for thirteen seconds and hits at four hundred and fifty-nine kilometres an hour. Faster than any Formula One car.",
     ((f"{T_VAC:.1f} s", "falling"), (f"{V_VAC:.0f} m/s", "at the bottom")), f"fastest Formula 1 car: {F1_KMH:.1f} km/h", f"no air: {KMH_VAC:.0f} km/h"),
    ("energy", f"{E_VAC:.0f} J", "of energy on impact",
     "That is forty-six joules. Like a one-kilo bag of sugar dropped on your head from almost five metres.",
     ((f"{MASS_G:.2f} g", f"at {KMH_VAC:.0f} km/h"), (f"1 kg", f"from {sugar_h(E_VAC):.1f} m")), "the same energy: 46 joules", f"{E_VAC:.0f} J"),
    ("air", f"{KMH_AIR:.0f} km/h", "top speed with air",
     "But there is air. A coin is flat and light, so it tumbles, and the air pushes back. After just twenty metres it stops speeding up. Usain Bolt speed.",
     ((f"{VT:.1f} m/s", "top speed"), (f"{X95:.0f} m", "to get there")), f"Usain Bolt at full sprint: {BOLT_MS * 3.6:.1f} km/h", f"with air: {KMH_AIR:.0f} km/h"),
    ("time", f"{T_AIR:.0f} s", "to reach the ground",
     "So instead of thirteen seconds, the fall takes more than a minute.",
     ((f"{T_VAC:.0f} s", "no air"), (f"{T_AIR:.0f} s", "with air")), f"{T_AIR / T_VAC:.0f}× longer: more than a minute", f"{T_AIR:.0f} s down"),
    ("twist", f"{E_AIR:.2f} J", f"{E_VAC / E_AIR:.0f}× less",
     "And it lands with half a joule. Like that bag of sugar from five centimetres. It would sting. It would not kill. Myth busted.",
     ((f"{E_AIR:.2f} J", "with air"), (f"{E_VAC:.0f} J", "without air")), "a sting, not a killer", None),
]
HOOK = "What if you dropped a coin from the top of the Burj Khalifa? Could it kill someone down below?"
OUTRO = "Assumptions: a US quarter, still air, and no wind. Which what if next?"
ASSUME = f"thought experiment · a US quarter, {MASS_G:.2f} g · still air {RHO} kg/m³ · no wind · from {H:.0f} m"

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

# the Burj Khalifa: setbacks narrowing to the spire (fraction of the height, half width as a fraction of the height)
BURJ = [(0.00, 0.060), (0.18, 0.060), (0.18, 0.048), (0.36, 0.048), (0.36, 0.037), (0.52, 0.037), (0.52, 0.027),
        (0.66, 0.027), (0.66, 0.017), (0.76, 0.013), (0.76, 0.0065), (1.00, 0.0012)]
def burj(d, x, yb, h):
    left = [(x - hw * h, yb - f * h) for f, hw in BURJ]
    right = [(x + hw * h, yb - f * h) for f, hw in reversed(BURJ)]
    d.polygon(left + right, fill=GLASS)
    d.polygon([(x - 0.004 * h, yb), (x - 0.004 * h, yb - 0.80 * h), (x, yb - 0.99 * h), (x + 0.012 * h, yb - 0.70 * h), (x + 0.012 * h, yb)], fill=GLASS_L)

def skyc(y):
    a = min(1, max(0, y / H_PX)); return tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3))

def eiffel(d, x, yb, h, arch=None):
    """The Eiffel Tower: two curved legs, two platforms, the mast; the arch is cut out in the sky's colour."""
    pts_l, pts_r = [], []
    for j in range(21):
        f = j / 20 * 0.86; hw = 0.21 * h * (1 - f / 0.86) ** 2.1 + 0.012 * h
        pts_l.append((x - hw, yb - f * h)); pts_r.append((x + hw, yb - f * h))
    d.polygon(pts_l + list(reversed(pts_r)), fill=IRON)
    d.pieslice([x - 0.10 * h, yb - 0.17 * h, x + 0.10 * h, yb + 0.17 * h], 180, 360, fill=arch if arch is not None else skyc(yb - 0.08 * h))   # the arch
    for f in (0.19, 0.38):
        hw = 0.21 * h * (1 - f / 0.86) ** 2.1 + 0.03 * h
        d.rectangle([x - hw, yb - f * h - max(2, 0.012 * h), x + hw, yb - f * h], fill=IRON)
    d.line([(x, yb - 0.86 * h), (x, yb - h)], fill=IRON, width=max(2, int(0.012 * h)))

def coin(d, x, y, r, ang=0.0):
    """A quarter seen from the side as it tumbles: an ellipse whose width follows the angle."""
    k = abs(math.cos(ang)); rw = max(r * 0.18, r * k)
    d.ellipse([x - rw - 2, y - r - 2, x + rw + 2, y + r + 2], fill=COIN_D)
    d.ellipse([x - rw, y - r, x + rw, y + r], fill=COIN_C)
    if k > 0.5: d.ellipse([x - rw * 0.62, y - r * 0.62, x + rw * 0.62, y + r * 0.62], outline=COIN_D, width=max(1, int(r * 0.08)))

def sugar(d, x, y, s=1.0, col=SUGAR, outline=INK, text=True):
    """A 1 kg bag of sugar, bottom centre at (x, y)."""
    w, h = 70 * s, 100 * s
    d.rounded_rectangle([x - w / 2, y - h, x + w / 2, y], radius=int(8 * s), fill=col, outline=outline, width=max(2, int(3 * s)))
    d.polygon([(x - w / 2, y - h), (x - w / 2 + 10 * s, y - h - 14 * s), (x + w / 2 - 10 * s, y - h - 14 * s), (x + w / 2, y - h)], fill=col, outline=outline)
    if text and s > 0.6:
        label(d, x, y - h * 0.62, "SUGAR", BLUE, int(15 * s), "mm", "ExtraBold")
        label(d, x, y - h * 0.32, "1 kg", INK, int(20 * s), "mm", "ExtraBold")

def z_air(t):
    """Height of the coin with air after t seconds (closed form for quadratic drag)."""
    return max(0.0, H - VT * VT / G * math.log(math.cosh(G * t / VT)))
def z_vac(t): return max(0.0, H - 0.5 * G * t * t)

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "height":
        ground(d)
        ppm = (GY - 560) / 850.0
        u = smooth((el - 0.2) / 2.2)
        burj(d, 330, GY + (1 - u) * H * ppm, H * ppm)
        ground(d)                                           # it rises out of the ground
        ue = smooth((el - 1.2) / 1.6)
        for j in range(3):                                  # 2.5 Eiffel Towers, stacked
            if j * EIFFEL > H: break
            hh = min(EIFFEL, H - j * EIFFEL) if j < 2 else EIFFEL
            if ue <= j / 3: break
            if j < 2: eiffel(d, 760, GY - j * EIFFEL * ppm, EIFFEL * ppm)
            else:
                # the half tower on top, cut at 828 m
                im_h = int(EIFFEL * ppm) + 4
                tmp = Image.new("RGBA", (300, im_h), (0, 0, 0, 0)); td = ImageDraw.Draw(tmp)
                eiffel(td, 150, im_h - 2, EIFFEL * ppm, arch=skyc(GY - 2 * EIFFEL * ppm))
                cut = int((EIFFEL - (H - 2 * EIFFEL)) * ppm)
                d._image.paste(tmp.crop((0, cut, 300, im_h)), (610, int(GY - H * ppm) - 2), tmp.crop((0, cut, 300, im_h)))
        for j, (mm, nm) in enumerate(((EIFFEL, "330 m"), (2 * EIFFEL, "660 m"))):
            if ue > (j + 1) / 3: tag(d, 940, GY - mm * ppm, nm, GREY, 26, "mm")
        if u > 0.95:
            yt = GY - H * ppm
            dashed(d, (360, yt), (1000, yt), BALL, 3)
            tag(d, 520, yt + 34, f"{H:.0f} m", BALL, 32, "mm")
            coin(d, 330, yt - 12, 9, el * 2)
        tag(d, 150, GY - 40, "you: 1.7 m", INK, 24, "mm")
        dot(d, 220, GY - 3, 4, BALL)
    elif key == "vacuum":
        ground(d)
        ppm = (GY - 560) / 850.0
        bx = 220
        burj(d, bx, GY, H * ppm)
        ts = T_VAC * smooth((el - 0.3) / 3.4)
        z = z_vac(ts); v = G * ts
        cy = GY - z * ppm
        coin(d, bx + 70, max(cy, GY - H * ppm) - 10, 12, el * 9)
        dashed(d, (bx + 70, GY - H * ppm), (bx + 70, cy - 24), GREY, 2)
        tag(d, bx + 70, GY - H * ppm - 40, f"t = {ts:4.1f} s", INK, 30, "mm")
        # speed bars: the coin against the fastest F1 car
        x0, ppk = 420, 560 / 500.0
        for yy, val, nm, col in ((760, v * 3.6, "the coin", BALL), (920, F1_KMH, "Formula 1 record", INK)):
            label(d, x0, yy - 50, nm, col, 30, "lm", "SemiBold")
            d.rounded_rectangle([x0, yy - 22, x0 + 560, yy + 22], radius=10, fill=(215, 222, 235))
            d.rounded_rectangle([x0, yy - 22, x0 + max(22, val * ppk), yy + 22], radius=10, fill=col)
            tag(d, min(x0 + val * ppk + 10, 1060 - 150), yy + 60, f"{val:.0f} km/h", col, 30, "lm")
        if ts >= T_VAC - 0.01: tag(d, 700, 1120, "no air: nothing slows it down", GREY, 28, "mm")
    elif key == "energy":
        ground(d)
        ppm = 100.0
        x = 420; s = 1.7 * ppm / 176
        person(d, x, GY, s)
        head_top = GY - 176 * s
        hb = sugar_h(E_VAC) * ppm
        u = smooth((el - 1.6) / 1.2)
        by = head_top - hb + u * (hb - 4)                    # the bag starts 4.7 m above your head, then falls
        sugar(d, x, by, 1.2)
        if u < 0.05:
            d.line([(x + 110, head_top), (x + 110, head_top - hb)], fill=INK, width=3)
            for yy in (head_top, head_top - hb): d.line([(x + 98, yy), (x + 122, yy)], fill=INK, width=3)
            tag(d, x + 130, head_top - hb / 2, f"{sugar_h(E_VAC):.1f} m", INK, 34, "lm")
        else:
            dashed(d, (x, head_top - hb), (x, by - 140), GREY, 3)
        if u > 0.95:
            tag(d, x + 160, head_top - 30, f"{E_VAC:.0f} J", BALL, 40, "lm")
        # the coin with the same energy, on the left
        coin(d, 160, 760, 30, 0.2)
        label(d, 160, 830, "the coin,", INK, 28, "mm", "SemiBold"); label(d, 160, 866, f"{KMH_VAC:.0f} km/h", BALL, 28, "mm")
        label(d, 160, 940, "=", INK, 60, "mm", "ExtraBold")
    elif key == "air":
        ground(d)
        x0, x1, y0, y1 = 190, 1000, 560, 1180                 # chart: distance fallen 0..828 m, speed 0..140 m/s
        X = lambda m: x0 + (x1 - x0) * m / H
        Y = lambda v: y1 - (y1 - y0) * v / 140
        d.rounded_rectangle([x0 - 130, y0 - 50, x1 + 40, y1 + 110], radius=30, fill=(255, 255, 255))
        d.line([(x0, y1), (x1, y1)], fill=INK, width=3); d.line([(x0, y1), (x0, y0)], fill=INK, width=3)
        for m in (0, 200, 400, 600, 828):
            d.line([(X(m), y1), (X(m), y1 + 10)], fill=INK, width=3); label(d, X(m), y1 + 32, str(m), INK, 24, "mm", "SemiBold")
        label(d, (x0 + x1) / 2, y1 + 75, "metres fallen", INK, 28, "mm", "SemiBold")
        for v in (0, 40, 80, 120):
            d.line([(x0 - 10, Y(v)), (x0, Y(v))], fill=INK, width=3); label(d, x0 - 18, Y(v), f"{v} m/s", INK, 22, "rm", "SemiBold")
        xc = H * smooth((el - 0.3) / 3.6)
        ptsv = [(X(m), Y(math.sqrt(2 * G * m))) for m in [i * 2.0 for i in range(int(xc / 2) + 1)]]
        for a, b in zip(ptsv[::3], ptsv[3::3]): d.line([a, b], fill=GREY, width=4)
        if xc > 250: tag(d, X(470), Y(math.sqrt(2 * G * 470)) - 50, "no air", GREY, 28, "mm")
        pts = [(X(m), Y(VT * math.sqrt(1 - math.exp(-2 * G * m / VT ** 2)))) for m in [i * 0.5 for i in range(int(xc / 0.5) + 1)]]
        if len(pts) > 1: d.line(pts, fill=BALL, width=7)
        if xc > 40:
            d.line([(X(X95), Y(VT) - 12), (X(X95) + 26, Y(24))], fill=BALL, width=3)
            tag(d, X(X95) + 34, Y(24), f"top speed after {X95:.0f} m", BALL, 28, "lm")
        if xc > 600: tag(d, X(700), Y(VT) + 40, f"with air: {VT:.0f} m/s", BALL, 28, "mm")
        # a tumbling coin, top left of the chart
        coin(d, X(140), Y(118), 28, el * 5)
        label(d, X(140) + 50, Y(118), "tumbles", INK, 26, "lm", "SemiBold")
    elif key == "time":
        ground(d)
        ppm = (GY - 600) / 850.0
        ts = 70 * smooth((el - 0.2) / 3.4)
        for bx, zf, nm, col, tl in ((280, z_vac, "no air", GREY, T_VAC), (760, z_air, "with air", BALL, T_AIR)):
            burj(d, bx, GY, H * ppm)
            z = zf(ts)
            coin(d, bx + 60, GY - z * ppm - 12, 11, el * (9 if zf is z_vac else 4))
            tag(d, bx, GY + 50, nm, col, 32, "mm")
            if ts >= tl: tag(d, bx + 60, GY - 120, f"landed: {tl:.0f} s", col, 30, "mm")
        tag(d, W / 2, 560, f"clock: {ts:4.0f} s", INK, 36, "mm")
    elif key == "twist":
        ground(d)
        ppm = 100.0
        x = 420; s = 1.7 * ppm / 176
        person(d, x, GY, s)
        head_top = GY - 176 * s
        hb = sugar_h(E_VAC) * ppm
        sugar(d, x, head_top - hb, 1.2, col=(225, 230, 240), outline=GREY, text=False)          # the ghost: 4.7 m
        tag(d, x + 90, head_top - hb - 60, f"{E_VAC:.0f} J: from {sugar_h(E_VAC):.1f} m", GREY, 28, "lm")
        u = smooth((el - 0.4) / 1.0)
        gap = sugar_h(E_AIR) * ppm
        sugar(d, x, head_top - gap - (1 - u) * 200, 1.2)
        if u > 0.95: tag(d, x + 90, head_top - 80, f"{E_AIR:.2f} J: from {sugar_h(E_AIR) * 100:.0f} cm", BALL, 30, "lm")
        if el > 6.9:
            # the stamp (on "Myth busted")
            st = Image.new("RGBA", (620, 170), (0, 0, 0, 0)); sd = ImageDraw.Draw(st)
            sd.rounded_rectangle([6, 6, 614, 164], radius=24, outline=BALL + (255,), width=10)
            sd.text((310, 88), "MYTH BUSTED", font=font("ExtraBold", 78), fill=BALL + (255,), anchor="mm")
            sc = 0.8 + 0.2 * smooth((el - 6.9) / 0.3)
            st = st.resize((int(620 * sc), int(170 * sc))).rotate(8, expand=True, resample=Image.BICUBIC)
            d._image.paste(st, (int(W / 2 - st.width / 2), int(820 - st.height / 2)), st)

def hook_scene(d, el):
    ground(d)
    h = GY - 640
    burj(d, 540, GY, h)
    yt = GY - h
    if el < 2.2: coin(d, 548, yt - 14, 12, el * 3)
    else:
        u = (el - 2.2) / 3.0
        coin(d, 570, yt - 14 + min(1, u) * 250, 12, el * 8)
    person(d, 760, GY, 0.55)
    tag(d, 760, GY - 130, "you?", INK, 26, "mm")

def outro_scene(d, el):
    ground(d)
    burj(d, 900, GY, 360)
    person(d, 700, GY, 1.2)
    coin(d, 700, GY - 176 * 1.2 - 30 - 6 * abs(math.sin(el * 3)), 14, el * 4)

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
        for j, part in enumerate(["a coin from", "the Burj Khalifa?"]):
            d.text((W / 2, 260 + j * 130), part, font=fit(d, part, "ExtraBold", 120, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, 520), "could it kill someone below?", font=font("SemiBold", 46), fill=GREY, anchor="mm")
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
        for j, part in enumerate([f"from {H:.0f} m:", "a sting", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 76, W - 80), fill=BALL if j == 1 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 960], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate((f"a US quarter: {MASS_G:.2f} g, {DIAM_MM:.2f} mm (US Mint)",
                               f"still air {RHO} kg/m³ (ISO 2533), no wind",
                               f"tumbling: drag of a flat disk, Cd {CD} (Hoerner)",
                               f"measured: coins fall at {MEASURED_MS[0]:.0f}–{MEASURED_MS[1]:.0f} m/s (Bloomfield, UVA)",
                               f"even twice as fast: {FAST:.0f} m/s, under {math.ceil(E_FAST):.0f} J",
                               f"g {G} m/s² (NIST) · height {H:.0f} m (CTBUH)")):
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
        extra = {"s1": 0.6, "s3": 0.6, "s4": 0.8, "s5": 1.0}.get(key, 0.4)   # time to see the numbers land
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
    FX = {"height": ("wind", 0.4), "vacuum": ("wind", 0.4), "energy": ("hit", 2.9), "air": ("wind", 0.4),
          "time": ("wind", 0.4), "twist": ("hit", 6.9)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_coin_burj.mp4", FPS)
    srt(subs, f"{D}/whatif_coin_burj.srt")
    print("total", round(total, 1))
