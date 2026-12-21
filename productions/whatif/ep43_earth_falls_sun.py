"""What If 43 (21 Dec): "What if Earth suddenly stopped moving around the Sun?" Earth now races sideways at 29.78 km/s
(NASA). Stop that and only the Sun's pull is left: at 1 AU (149,597,870,700 m, IAU 2012) it is GM/r^2 = 5.93 mm/s2 (GM
from the NASA Sun fact sheet), 1,654 times weaker than the 9.80665 m/s2 at your feet (NIST); on day one we fall only
22,134 km, under two Earths wide (12,742 km). But the pull never lets go. Stop on New Year's Day and we cross Venus's
orbit (108.210 million km, NASA) on day 41.2, 11 February, at 26.1 km/s, in 1.9x the sunlight (2,601.3 vs 1,361.0 W/m2,
NASA); Mercury's orbit (57.909 million km) on day 57.0, 26 February, at 53.0 km/s, 6.7x the sunlight (9,082.7 W/m2). We
hit the Sun's surface (695,700 km) after 64.56 days, 6 March, at 616.2 km/s (NASA escape speed 617.6 km/s; a bit less
because we start at 1 AU, not infinity), 2.22 million km/h: across the whole Earth in 20.7 s. Kepler's shortcut: the
fall is half of a squashed-flat orbit, one year / (4 sqrt 2) = 64.57 days to the centre.
The twist: the crash releases 1.13 x 10^36 J, as much as the Sun shines out in 93.9 years (382.8 x 10^24 W, NASA). And yet
the Sun is 332,900 times heavier than Earth (NASA).
Every number two ways in physics_fall_sun.py (closed form + Kepler | RK4 integration; NASA irradiance vs inverse square).
The camera: Earth on its orbit stops; a line from the Sun to Earth with Venus's and Mercury's orbits to scale (distances
to scale, sizes not) and a day counter with the date; then the Sun and Earth to scale for the impact; then 94 little suns,
one per year of sunshine. Earlier answers stay as small chips under the title; light sky and green; the red dot is you.
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep43_earth_falls_sun.py"""
import datetime, math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_fall_sun import (AU, GM, R_SUN, R_EARTH, V_ORBIT, G_EARTH, MASS_RATIO, L_SUN, A_VENUS, A_MERCURY, YEAR_S, DAY,
                              V_ESC_NASA, method1, method2)

D = "/tmp/claude-0/whatif43"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
SUN, SUN_D, SUN_GLOW, SEA, LAND = (255, 200, 60), (250, 150, 40), (255, 235, 160), (50, 110, 220), (80, 170, 90)
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area

M1, M2 = method1(), method2()
for k in ("t_venus_d", "t_mercury_d", "t_hit_d", "v_hit", "e_hit", "day1_km", "irr_venus", "irr_mercury", "t_centre_d"):
    assert abs(M1[k] / M2[k] - 1) < 1e-3, k
T_VEN, T_MER, T_HIT, T_CEN = M1["t_venus_d"], M1["t_mercury_d"], M1["t_hit_d"], M1["t_centre_d"]
V_HIT, E_HIT, DAY1, G_SUN = M1["v_hit"], M1["e_hit"], M1["day1_km"], M1["g_sun"]
I_VEN, I_MER, V_VEN, V_MER = M1["irr_venus"], M1["irr_mercury"], M1["v_venus"], M1["v_mercury"]
WEAKER = G_EARTH / G_SUN
YEARS = E_HIT / L_SUN / YEAR_S
CROSS_S = 2 * R_EARTH / V_HIT
START = datetime.datetime(2027, 1, 1)
def date(dd): return (START + datetime.timedelta(days=dd)).strftime("%b %-d")
D_VEN, D_MER, D_HIT = date(T_VEN), date(T_MER), date(T_HIT)
assert (D_VEN, D_MER, D_HIT) == ("Feb 11", "Feb 26", "Mar 6"), (D_VEN, D_MER, D_HIT)

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("pull", f"{WEAKER:,.0f}× weaker", "the Sun's pull out here",
     "Earth races sideways at almost thirty kilometres a second. Stop that, and only the Sun's pull is left: "
     "sixteen hundred times weaker than the gravity at your feet. On day one, we fall just twenty-two thousand kilometres.",
     ((f"{G_SUN * 1000:.2f} mm/s²", "the Sun's pull"), (f"{G_EARTH:.2f} m/s²", "at your feet")),
     f"day 1: we fall {DAY1:,.0f} km, under 2 Earths", f"day 1: {DAY1:,.0f} km"),
    ("venus", f"day {T_VEN:.0f}", "we cross Venus's orbit",
     "But the pull never lets go. Stop on New Year's Day, and on February eleventh we cross the orbit of Venus. The sunlight is almost twice as strong.",
     ((D_VEN, "if we stop on Jan 1"), (f"{I_VEN:.1f}×", "the sunlight")), f"already falling at {V_VEN / 1e3:.1f} km/s", f"Venus: day {T_VEN:.0f}"),
    ("mercury", f"day {T_MER:.0f}", "we pass Mercury's orbit",
     "February twenty-sixth: Mercury's orbit. Almost seven times the sunlight, and we are falling at fifty-three kilometres a second.",
     ((D_MER, "Mercury's orbit"), (f"{I_MER:.1f}×", "the sunlight")), f"falling at {V_MER / 1e3:.1f} km/s, and faster", f"Mercury: day {T_MER:.0f}"),
    ("hit", f"{T_HIT:.1f} days", "until we hit the Sun",
     "March sixth, sixty-four and a half days after the stop: we hit the Sun at six hundred and sixteen kilometres a second. "
     "Across the whole Earth in twenty-one seconds.",
     ((f"{V_HIT / 1e3:.1f} km/s", "at impact"), (f"{CROSS_S:.0f} s", "across all of Earth")),
     f"{V_HIT * 3.6 / 1e6:.2f} million km/h", f"hit: {D_HIT}"),
    ("twist", f"{YEARS:.0f} years", "of sunshine in one crash",
     "The twist: that crash releases as much energy as the Sun shines out in ninety-four years. "
     "And yet the Sun is almost three hundred and thirty-three thousand times heavier than Earth.",
     ((f"{E_HIT:.2e} J".replace("e+36", "×10³⁶"), "the crash"), (f"{MASS_RATIO:,}×", "Sun vs Earth, mass")),
     f"the Sun outweighs Earth {MASS_RATIO:,} to 1", None),
]
HOOK = "What if Earth suddenly stopped moving around the Sun? How long until we hit it?"
OUTRO = "Assumptions: Earth stops dead, no Moon, only the Sun pulls. Which what if next?"
ASSUME = "thought experiment · Earth stops dead at 1 AU · Moon left out · only the Sun's pull · no drag"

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

def person(d, x, y, s=1.0, col=INK, head=BALL):
    """A stick figure standing on y, 176*s px tall; the red ball (you) is the head."""
    w = lambda k: max(1, int(k * s))
    ball(d, x, y - 150 * s, 26 * s)
    d.line([(x, y - 124 * s), (x, y - 50 * s)], fill=col, width=w(10))
    d.line([(x, y - 50 * s), (x - 26 * s, y)], fill=col, width=w(10)); d.line([(x, y - 50 * s), (x + 26 * s, y)], fill=col, width=w(10))
    d.line([(x, y - 110 * s), (x - 38 * s, y - 70 * s)], fill=col, width=w(9)); d.line([(x, y - 110 * s), (x + 38 * s, y - 70 * s)], fill=col, width=w(9))

def sun(d, x, y, r, glow=True):
    if glow:
        for k, a in ((1.6, 0.25), (1.3, 0.5)):
            col = tuple(int(SUN_GLOW[c] * a + 255 * (1 - a) * 0 + SKY2[c] * (1 - a)) for c in range(3))
            dot(d, x, y, r * k, col)
    dot(d, x, y, r, SUN_D); dot(d, x, y, r * 0.86, SUN)

def earth(d, x, y, r, you=True):
    dot(d, x, y, r, SEA)
    if r >= 6:
        d.ellipse([x - r * 0.6, y - r * 0.5, x + r * 0.1, y + r * 0.3], fill=LAND)
        d.ellipse([x + r * 0.15, y + r * 0.05, x + r * 0.6, y + r * 0.6], fill=LAND)
    if you and r >= 10: dot(d, x - r * 0.25, y - r * 0.15, max(3, r * 0.22), BALL)

def dashed_arc(d, cx, cy, rr, col, width=3, a0=-60, a1=60, dash=2.0):
    a = a0
    while a < a1:
        d.arc([cx - rr, cy - rr, cx + rr, cy + rr], a, min(a + dash, a1), fill=col, width=width)
        a += dash * 2

def arrow(d, p0, p1, col, width=6, head=18):
    (x0, y0), (x1, y1) = p0, p1
    d.line([p0, p1], fill=col, width=width)
    ang = math.atan2(y1 - y0, x1 - x0)
    d.polygon([(x1, y1), (x1 - head * math.cos(ang - 0.45), y1 - head * math.sin(ang - 0.45)),
               (x1 - head * math.cos(ang + 0.45), y1 - head * math.sin(ang + 0.45))], fill=col)

# the fall diagram: the Sun on the left, 1 AU to the right; distances to scale, sizes not
SX, CY, PPAU = 120, 900, 840
def r_of_t(td):
    """Distance from the Sun (m) after td days of falling from rest at 1 AU (cycloid parameter, inverted by bisection)."""
    k = math.sqrt(AU ** 3 / (2 * GM)) / DAY
    lo, hi = 0.0, math.pi / 2
    for _ in range(60):
        eta = (lo + hi) / 2
        if k * (eta + math.sin(eta) * math.cos(eta)) < td: lo = eta
        else: hi = eta
    return AU * math.cos(lo) ** 2

def diagram(d, td, show=("venus", "mercury"), trail=True):
    for nm, a, col in (("Earth's orbit", AU, GREY), ("Venus", A_VENUS, (200, 140, 60)), ("Mercury", A_MERCURY, (130, 120, 120))):
        if nm != "Earth's orbit" and nm.lower() not in show: continue
        rr = a / AU * PPAU
        lim = math.degrees(math.asin(min(1, 360 / rr)))
        dashed_arc(d, SX, CY, rr, col, 4, -lim, lim)
        tag(d, SX + rr - 10, CY + 330, nm if nm.startswith("Earth") else f"{nm}'s orbit", col, 26, "mm")
    sun(d, SX, CY, 46)
    r = r_of_t(td); ex = SX + r / AU * PPAU
    if trail and ex < SX + PPAU - 20:
        for j in range(0, int(SX + PPAU - ex), 22): dot(d, ex + 20 + j, CY, 3, (255, 255, 255))
    earth(d, ex, CY, 18)
    return ex

def day_tag(d, td, col=INK):
    tag(d, 250, 560, f"day {td:4.1f}  ·  {date(td)}", col, 34, "mm")

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "pull":
        ground(d)
        diagram(d, 0.0, show=(), trail=False)
        ex = SX + PPAU
        u = smooth((el - 0.3) / 1.0)
        # the sideways speed, crossed out
        arrow(d, (ex, CY - 40), (ex, CY - 40 - 220 * u + 1), GREY, 6)
        if u > 0.9: tag(d, ex - 60, CY - 150, f"sideways {V_ORBIT / 1e3:.2f} km/s", GREY, 28, "rm")
        if el > 2.2:
            d.line([(ex - 40, CY - 230), (ex + 40, CY - 110)], fill=BALL, width=8); d.line([(ex - 40, CY - 110), (ex + 40, CY - 230)], fill=BALL, width=8)
            tag(d, ex - 60, CY - 250, "stopped", BALL, 32, "rm")
        if el > 4.0:
            uu = smooth((el - 4.0) / 1.0)
            arrow(d, (ex - 30, CY), (ex - 30 - 160 * uu - 1, CY), BALL, 6)
            if uu > 0.9: tag(d, ex - 120, CY + 60, "the Sun's pull", BALL, 28, "mm")
        if el > 7.5:
            # day one, zoomed: 22,134 km next to Earth's width, 12,742 km
            de = 2 * R_EARTH / 1e3; ppk = 170 / de
            d.rounded_rectangle([50, 1015, 760, 1262], radius=28, fill=(255, 255, 255))
            earth(d, 165, 1138, de * ppk / 2)
            x0 = 280
            for yy, km, txt, col in ((1085, de, f"Earth: {de:,.0f} km", GREY), (1190, DAY1, f"day 1: {DAY1:,.0f} km", BALL)):
                d.rounded_rectangle([x0, yy - 12, x0 + km * ppk, yy + 12], radius=8, fill=col)
                label(d, x0, yy + 42, txt, col, 28, "lm")
    elif key in ("venus", "mercury"):
        ground(d)
        t0, t1 = (0.0, T_VEN) if key == "venus" else (T_VEN, T_MER)
        td = lerp(t0, t1, smooth((el - 0.3) / 3.6))
        diagram(d, td)
        day_tag(d, td, BALL if td >= t1 - 1e-6 else INK)
        # the sunlight meter: how many times the sunlight of home
        r = r_of_t(td); ratio = (AU / r) ** 2
        x0, y0, w = 640, 556, 360
        d.rounded_rectangle([x0 - 20, y0 - 40, x0 + w + 20, y0 + 60], radius=20, fill=(255, 255, 255))
        label(d, x0, y0 - 12, "sunlight", GREY, 26, "lm", "SemiBold")
        label(d, x0 + w, y0 - 12, f"{ratio:.1f}×", SUN_D, 30, "rm", "ExtraBold")
        d.rounded_rectangle([x0, y0 + 16, x0 + w, y0 + 40], radius=10, fill=(230, 232, 238))
        d.rounded_rectangle([x0, y0 + 16, x0 + max(24, w * min(1, ratio / 7)), y0 + 40], radius=10, fill=SUN)
    elif key == "hit":
        ground(d)
        if el < 3.4:
            td = lerp(T_MER, T_HIT, smooth((el - 0.2) / 3.0))
            diagram(d, td)
            day_tag(d, td)
        else:
            # zoom: the Sun and Earth to scale
            rs = 370; re_ = rs / (R_SUN / R_EARTH)
            cx = -rs + 330
            sun(d, cx, CY, rs, glow=False)
            u = smooth((el - 3.6) / 2.4)
            ex = lerp(1020, cx + rs + re_, u)
            if u < 1:
                for j in range(1, 12): dot(d, ex + j * 14, CY, max(1, re_ * (1 - j / 12)), (255, 255, 255))
                earth(d, ex, CY, re_, you=False)
                d.ellipse([ex - 18, CY - 18, ex + 18, CY + 18], outline=BALL, width=3)
                tag(d, min(ex, 880), CY - 70, "Earth, to scale", INK, 28, "mm")
            else:
                f = smooth((el - 6.0) / 0.8)
                for rr, a in ((140, 0.4), (90, 0.7), (50, 1.0)):
                    rr2 = rr * (0.4 + 0.6 * f)
                    dot(d, cx + rs, CY, rr2, tuple(int(255 * a + SUN[c] * (1 - a)) for c in range(3)))
            tag(d, 330, 1220, "the Sun, to scale", SUN_D, 30, "mm")
            day_tag(d, T_HIT if u >= 1 else lerp(T_MER, T_HIT, 1.0), BALL)
    elif key == "twist":
        ground(d)
        n = round(YEARS); cols, cell = 10, 66
        x0, y0 = W / 2 - cols * cell / 2 + cell / 2, 560
        shown = int(n * smooth((el - 0.3) / 3.2))
        for j in range(shown):
            sun(d, x0 + (j % cols) * cell, y0 + (j // cols) * cell, 22, glow=False)
        if shown >= n: tag(d, W / 2, y0 + 10 * cell + 6, f"{n} suns: 1 = a whole year of sunshine", INK, 30, "mm")

def hook_scene(d, el):
    ground(d)
    cx, cy, rr = 540, 890, 320
    sun(d, cx, cy, 60)
    dashed_arc(d, cx, cy, rr, GREY, 3, 0, 360, 3)
    ang = -20 - 60 * min(el, 1.8)
    ex, ey = cx + rr * math.cos(math.radians(ang)), cy + rr * math.sin(math.radians(ang))
    earth(d, ex, ey, 24)
    if el < 1.8:
        a2 = math.radians(ang - 90)
        arrow(d, (ex, ey), (ex + 120 * math.cos(a2), ey + 120 * math.sin(a2)), GREY, 5)
    else:
        tag(d, ex + 20, ey - 60, "STOP", BALL, 44, "mm")
        if el > 2.6: arrow(d, (ex - 30 * math.cos(math.radians(ang)), ey - 30 * math.sin(math.radians(ang))),
                           (ex - 150 * math.cos(math.radians(ang)), ey - 150 * math.sin(math.radians(ang))), BALL, 6)

def outro_scene(d, el):
    ground(d)
    sun(d, 880, 1090, 70)
    person(d, 300, GY, 1.1)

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
        sky = Image.new("RGB", (W, TOP + 60)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))
        for j, part in enumerate(["Earth stops", "orbiting the Sun?"]):
            d.text((W / 2, 260 + j * 130), part, font=fit(d, part, "ExtraBold", 120, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, 510), "how long until we hit it?", font=font("SemiBold", 46), fill=GREY, anchor="mm")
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
        for j, part in enumerate(["Earth stops:", f"{T_HIT:.1f} days to the Sun", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 76, W - 80), fill=BALL if j == 1 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 960], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("Earth stops dead at 1 AU (IAU), Moon left out",
                               "only the Sun's pull: GM, radius from NASA",
                               f"shortcut: 1 year ÷ 4√2 = {T_CEN:.2f} days (Kepler)",
                               f"impact {V_HIT / 1e3:.1f} km/s (NASA escape speed {V_ESC_NASA / 1e3:.1f})",
                               "sunlight: NASA, 1,361 / 2,601 / 9,083 W/m²",
                               "Earth treated as a point, no drag in the Sun's corona")):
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
        extra = {"s1": 0.6, "s2": 0.6, "s3": 1.0, "s4": 1.0}.get(key, 0.4)   # time to see the numbers land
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
    FX = {"pull": ("wind", 4.0), "venus": ("wind", 0.4), "mercury": ("wind", 0.4), "hit": ("hit", 6.0), "twist": ("hit", 0.3)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_earth_falls_sun.mp4", FPS)
    srt(subs, f"{D}/whatif_earth_falls_sun.srt")
    print("total", round(total, 1))
