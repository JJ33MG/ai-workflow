"""What If 40 (20 Dec): "What if you shouted across the Atlantic?" New York City Hall to Lisbon, 5,422 km on the great
circle (5,435 km on the WGS84 ellipsoid). Sound in air at 20 degC: 343 m/s, so 4 h 23 min (an airliner at Mach 0.85,
903 km/h, needs 6 h: the shout would arrive first). But a shout is 82 dB at 1 m (ANSI S3.5-1997) and loses 6 dB every
time the distance doubles: 13 km out it is under the threshold of hearing; and the air absorbs 5 dB per km at 1 kHz
(ISO 9613-1 / 9613-2, 20 degC, 70 %): the real reach is 2.7 km, 0.05 % of the way. To be heard in Lisbon it would need
27,000 dB at 1 m; the loudest undistorted sound air can carry is 194 dB. The twist: one sound did nearly cross an ocean:
Krakatoa, 1883, heard on Rodrigues, 4,780 km away (Royal Society, Symons 1888): 88 % of New York to Lisbon.
Every number two ways in physics_shout.py.
A map of the North Atlantic (Natural Earth 1:50m land, equirectangular, 1 deg of latitude = 1/cos 40 deg of longitude)
with the great circle; a race between the sound and a 787; a decibel chart over distance (log scale) where the shout
dies; a decibel ladder whose camera grows from 200 to 30,000 dB; the distances to scale at the end. Earlier answers stay
as small chips under the title; light sky; the red ball is you (and your shout).
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep40_shout_atlantic.py (it downloads nothing; the land file goes
in /tmp/claude-0/whatif40/ne/ne_50m_land.geojson, from github.com/nvkelso/natural-earth-vector)."""
import json, math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_shout import (NYC, LISBON, SHOUT_DB, T_C, RH, JET_MACH, level, method1, method2)

D = "/tmp/claude-0/whatif40"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
OCEAN, LANDC, LAVA, ROCK = (60, 120, 205), (98, 172, 92), (255, 140, 40), (110, 96, 90)
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area

M1, M2 = method1(), method2()
DIST, DIST2, C, HOURS, JET_H, JET_KMH = M1["dist_km"], M2["dist_km"], M1["c"], M1["hours"], M1["jet_hours"], M1["jet_kmh"]
ALPHA, ALPHA63 = M1["alpha"], M1["alpha63"]
SILENT, REACH, SHARE = M1["heard_spread_km"], M1["heard_km"], M1["heard_share"]
NEED, NEED_NOAIR, MAXDB = M1["need_db"], M1["need_db_no_air"], M1["max_db"]
KRAK, KRAK_SHARE = M1["krak_km"], M1["krak_share"]
def hm(h): return f"{int(h)} h {round(h % 1 * 60):02d} min"

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("dist", f"{DIST:,.0f} km", "New York → Lisbon",
     "That's five thousand four hundred kilometres. A hundred and twenty-eight marathons.",
     ((f"{DIST:,.0f} km", "on a sphere"), (f"{DIST2:,.0f} km", "on the WGS84 Earth")), f"{DIST / 42.195:.0f} marathons of 42.195 km", f"{DIST:,.0f} km"),
    ("speed", hm(HOURS), "at the speed of sound",
     "Sound does three hundred and forty-three metres a second. Four hours twenty to get there.",
     ((f"{C:.0f} m/s", f"sound at {T_C:.0f} °C"), (f"{C * 3.6:,.0f} km/h", "= Mach 1")), f"{DIST:,.0f} km ÷ {C:.0f} m/s = {hm(HOURS)}", hm(HOURS)),
    ("jet", "faster than a jet", f"a 787 needs {hm(JET_H)}",
     "Faster than a jet! A Boeing seven eight seven needs six hours.",
     ((hm(HOURS), "your shout"), (hm(JET_H), f"787 at Mach {JET_MACH}")), f"the jet flies {JET_KMH:.0f} km/h up at 11 km", "beats a jet"),
    ("loud", f"{SHOUT_DB:.0f} dB", "a shout, 1 m away",
     "But a shout is only eighty-two decibels. Thirteen kilometres out, nobody can hear it.",
     ((f"{SHOUT_DB:.1f} dB", "shout at 1 m (ANSI)"), ("−6 dB", "each time the distance doubles")), f"silent after {SILENT:.0f} km: 0 dB", f"silent at {SILENT:.0f} km"),
    ("air", f"{REACH:.1f} km", "how far it really carries",
     "And the air swallows five decibels every kilometre. Real reach: under three kilometres.",
     ((f"{ALPHA:.1f} dB/km", "air at 1 kHz (ISO 9613)"), (f"{SHARE * 100:.2f} %", "of the way")), f"{REACH:.1f} km of {DIST:,.0f} km", f"real reach {REACH:.1f} km"),
    ("need", f"{NEED:,.0f} dB", "to be heard in Lisbon",
     "To reach Lisbon you'd need twenty-seven thousand decibels. Air can't carry more than one ninety-four.",
     ((f"{NEED_NOAIR:.0f} dB", "even with no air loss"), (f"{MAXDB:.0f} dB", "loudest sound air can carry")), f"1 atm of pressure swing: {MAXDB:.0f} dB, the limit", None),
    ("twist", f"{KRAK:,.0f} km", "Krakatoa, 1883, was heard",
     "Only one sound ever came close. Krakatoa, eighteen eighty-three: heard four thousand eight hundred kilometres away. Almost the whole Atlantic.",
     ((f"{KRAK:,.0f} km", "to Rodrigues island"), (f"{KRAK_SHARE:.0%}", "of New York → Lisbon")), f"deep booms: the air eats {ALPHA / ALPHA63:.0f}× less of them", None),
]
HOOK = "What if you shouted across the Atlantic? New York to Lisbon."
OUTRO = "Assumptions: still air at twenty degrees, and a shout of eighty-two decibels. Which what if next?"
ASSUME = f"thought experiment · still air, {T_C:.0f} °C, {RH:.0f} % humidity · shout {SHOUT_DB:.0f} dB at 1 m · 1 kHz"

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

def person(d, x, y, s=1.0, col=INK):
    """A stick figure standing on y, 176*s px tall, the red ball (you) as its head, hands cupped at the mouth."""
    w = lambda k: max(1, int(k * s))
    ball(d, x, y - 150 * s, 26 * s)
    d.line([(x, y - 124 * s), (x, y - 50 * s)], fill=col, width=w(10))
    d.line([(x, y - 50 * s), (x - 26 * s, y)], fill=col, width=w(10)); d.line([(x, y - 50 * s), (x + 26 * s, y)], fill=col, width=w(10))
    d.line([(x, y - 110 * s), (x + 30 * s, y - 128 * s)], fill=col, width=w(9)); d.line([(x + 30 * s, y - 128 * s), (x + 34 * s, y - 150 * s)], fill=col, width=w(9))
    d.line([(x, y - 110 * s), (x - 34 * s, y - 72 * s)], fill=col, width=w(9))

def waves(d, x, y, el, n=4, r0=40, r1=260, col=BALL, width=6, spread=40):
    """Sound arcs going right from (x, y), moving outward and fading."""
    for j in range(n):
        ph = (el * 0.8 + j / n) % 1.0
        r = r0 + (r1 - r0) * ph
        a = int(255 * (1 - ph))
        c = tuple(int(col[k] * a / 255 + 255 * (1 - a / 255)) for k in range(3))
        d.arc([x - r, y - r, x + r, y + r], -spread, spread, fill=c, width=width)

# ---- the North Atlantic map: lon -82..2, lat 22..62, x 40..1040, y MY..MY+620
LON0, LON1, LAT0, LAT1 = -82.0, 2.0, 22.0, 62.0
MX, MY, MW = 40, 540, 1000
SX = MW / (LON1 - LON0); SY = SX / math.cos(math.radians(40)); MH = int((LAT1 - LAT0) * SY)
MAP = f"{D}/atlantic.png"
def P(lat, lon): return (MX + (lon - LON0) * SX, MY + (LAT1 - lat) * SY)

def make_map():
    feats = json.load(open(f"{D}/ne/ne_50m_land.geojson"))["features"]
    im = Image.new("RGBA", (MW, MH), OCEAN + (255,)); d = ImageDraw.Draw(im)
    def Q(lon, lat): return ((lon - LON0) * SX, (LAT1 - lat) * SY)
    for f in feats:
        g = f["geometry"]
        polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
        for poly in polys:
            ext = poly[0]
            if max(p[0] for p in ext) < LON0 - 5 or min(p[0] for p in ext) > LON1 + 5: continue
            if max(p[1] for p in ext) < LAT0 - 5 or min(p[1] for p in ext) > LAT1 + 5: continue
            d.polygon([Q(x, y) for x, y in ext], fill=LANDC + (255,))
            for hole in poly[1:]: d.polygon([Q(x, y) for x, y in hole], fill=OCEAN + (255,))
    mask = Image.new("L", (MW, MH), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, MW - 1, MH - 1], radius=36, fill=255)
    im.putalpha(mask)
    im.save(MAP)

_map = []
def draw_map(im):
    if not _map: _map.append(Image.open(MAP))
    im.paste(_map[0], (MX, MY), _map[0])

def gc_points(p, q, n=200):
    """Points on the great circle from p to q (lat, lon), by slerp of unit vectors."""
    def v(lat, lon):
        la, lo = math.radians(lat), math.radians(lon); return (math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la))
    a, b = v(*p), v(*q)
    om = math.acos(sum(x * y for x, y in zip(a, b)))
    out = []
    for i in range(n + 1):
        t = i / n; k0, k1 = math.sin((1 - t) * om) / math.sin(om), math.sin(t * om) / math.sin(om)
        x, y, z = (k0 * a[j] + k1 * b[j] for j in range(3))
        out.append((math.degrees(math.atan2(z, math.hypot(x, y))), math.degrees(math.atan2(y, x))))
    return out
PATH = [P(*ll) for ll in gc_points(NYC, LISBON)]
def along(u):
    u = min(1, max(0, u)); i = u * (len(PATH) - 1); j = min(int(i), len(PATH) - 2); f = i - j
    return lerp(PATH[j][0], PATH[j + 1][0], f), lerp(PATH[j][1], PATH[j + 1][1], f)

def plane(d, x, y, s=1.0, col=(255, 255, 255)):
    """A small airliner seen from above, nose to the right."""
    d.polygon([(x - 34 * s, y - 5 * s), (x + 26 * s, y - 5 * s), (x + 36 * s, y), (x + 26 * s, y + 5 * s), (x - 34 * s, y + 5 * s)], fill=col)
    d.polygon([(x - 4 * s, y - 4 * s), (x - 18 * s, y - 34 * s), (x - 8 * s, y - 34 * s), (x + 12 * s, y - 4 * s)], fill=col)
    d.polygon([(x - 4 * s, y + 4 * s), (x - 18 * s, y + 34 * s), (x - 8 * s, y + 34 * s), (x + 12 * s, y + 4 * s)], fill=col)
    d.polygon([(x - 34 * s, y - 4 * s), (x - 40 * s, y - 16 * s), (x - 32 * s, y - 16 * s), (x - 24 * s, y - 4 * s)], fill=col)
    d.polygon([(x - 34 * s, y + 4 * s), (x - 40 * s, y + 16 * s), (x - 32 * s, y + 16 * s), (x - 24 * s, y + 4 * s)], fill=col)

def cities(d, path_u=1.0, dashed_rest=True):
    nx, ny = P(*NYC); lx, ly = P(*LISBON)
    if dashed_rest:
        for i in range(0, len(PATH) - 1, 6): d.line([PATH[i], PATH[min(i + 3, len(PATH) - 1)]], fill=(255, 255, 255), width=4)
    k = int(path_u * (len(PATH) - 1))
    if k > 0: d.line(PATH[:k + 1], fill=BALL, width=7)
    dot(d, nx, ny, 12, INK); dot(d, lx, ly, 12, INK)
    tag(d, nx + 10, ny + 52, "New York", INK, 30, "lm")
    tag(d, lx - 10, ly + 52, "Lisbon", INK, 30, "rm")

def map_scene(im, d, el, key):
    draw_map(im)
    nx, ny = P(*NYC)
    if key == "hook":
        cities(d, 0)
        waves(d, nx, ny, el, n=4, r0=30, r1=230, width=7)
        ball(d, nx, ny, 20)
    elif key == "dist":
        u = smooth((el - 0.2) / 2.6)
        cities(d, u)
        if u > 0.95:
            x, y = along(0.5); tag(d, x, y - 60, f"{DIST:,.0f} km", BALL, 36, "mm")
        ball(d, nx, ny, 20)
    elif key in ("speed", "jet"):
        cities(d, 1.0 if key == "jet" else 0.0)
        if key == "speed":
            u = smooth((el - 0.3) / 3.6)
            x, y = along(u)
            cities(d, u, dashed_rest=False)
            waves(d, x, y, el, n=3, r0=20, r1=90, width=5)
            ball(d, x, y, 18)
            tag(d, W / 2, MY + MH + 70, f"{hm(HOURS * u)} after the shout", INK, 40, "mm")
        else:
            th = JET_H * smooth((el - 0.3) / 3.4)                 # the clock runs to the jet's arrival
            us, uj = min(1, th / HOURS), min(1, th / JET_H)
            xs, ys = along(us); xj, yj = along(uj)
            plane(d, xj, yj - 42, 1.0)
            ball(d, xs, ys, 18)
            tag(d, W / 2, MY + MH + 70, f"clock: {hm(th)}", INK, 40, "mm")
            if us >= 1: tag(d, W / 2, MY + MH + 150, f"your shout lands: {hm(HOURS)}", BALL, 34, "mm")
            if uj >= 1: tag(d, W / 2, MY + MH + 220, f"the 787 lands: {hm(JET_H)}", INK, 34, "mm")

# ---- the decibel chart: x log10(distance) from 1 m to 10,000 km, y 0..90 dB
CX0, CX1, CY0, CY1 = 150, 1000, 600, 1160
def cx(r_m): return CX0 + (CX1 - CX0) * math.log10(max(r_m, 1)) / 7
def cy(db): return CY1 - (CY1 - CY0) * db / 90
def chart(d, el, key):
    d.rounded_rectangle([40, CY0 - 70, W - 40, CY1 + 170], radius=30, fill=(255, 255, 255))
    d.line([(CX0, CY1), (CX1, CY1)], fill=INK, width=3); d.line([(CX0, CY1), (CX0, CY0)], fill=INK, width=3)
    for e, lab in ((0, "1 m"), (1, "10 m"), (2, "100 m"), (3, "1 km"), (4, "10 km"), (5, "100 km"), (6, "1,000 km"), (7, "")):
        x = CX0 + (CX1 - CX0) * e / 7
        d.line([(x, CY1), (x, CY1 + 10)], fill=INK, width=3)
        label(d, x if e < 7 else x - 20, CY1 + 32, lab, INK, 22, "mm", "SemiBold")
    label(d, (CX0 + CX1) / 2, CY1 + 72, "distance from you", INK, 26, "mm", "SemiBold")
    for db in (0, 20, 40, 60, 80):
        d.line([(CX0 - 10, cy(db)), (CX0, cy(db))], fill=INK, width=3); label(d, CX0 - 16, cy(db), f"{db}", INK, 24, "rm", "SemiBold")
    label(d, CX0 - 16, CY0 - 36, "dB", INK, 24, "rm", "SemiBold")
    # Lisbon at the right
    xl = cx(DIST * 1000)
    dashed(d, (xl, CY0), (xl, CY1), BLUE, 3)
    tag(d, xl, CY1 + 120, f"Lisbon {DIST:,.0f} km", BLUE, 26, "rm" if xl > W - 200 else "mm")
    d.line([(xl, CY1 + 96), (xl, CY1 + 10)], fill=BLUE, width=2)
    u = smooth((el - 0.3) / 2.6)
    # spreading only: a straight line on the log axis down to 0 dB
    rmax = SILENT * 1000
    pts = []
    for i in range(0, 141):
        r = 10 ** (math.log10(rmax) * i / 140)
        if math.log10(r) > math.log10(rmax) * (u if key == "loud" else 1): break
        pts.append((cx(r), cy(level(r, 0.0))))
    if len(pts) > 1: d.line(pts, fill=INK if key == "loud" else GREY, width=6)
    if key == "loud":
        dot(d, cx(1), cy(SHOUT_DB), 14, BALL); tag(d, cx(1) + 24, cy(SHOUT_DB) - 4, f"you: {SHOUT_DB:.0f} dB", BALL, 28, "lm")
        if u > 0.95:
            dot(d, cx(rmax), cy(0), 12, INK); tag(d, cx(rmax), cy(0) - 52, f"{SILENT:.0f} km: silent", INK, 28, "mm")
            tag(d, cx(1000), cy(level(1000, 0)) - 50, f"1 km: {level(1000, 0):.0f} dB", GREY, 26, "lm")
    else:
        tag(d, cx(rmax) + 10, cy(0) - 30, f"{SILENT:.0f} km", GREY, 24, "lm")
        v = smooth((el - 0.3) / 2.4)
        R = REACH * 1000; pts = []
        for i in range(0, 161):
            r = 10 ** (math.log10(R) * i / 160)
            if math.log10(r) > math.log10(R) * v: break
            pts.append((cx(r), cy(max(0, level(r, ALPHA)))))
        if len(pts) > 1: d.line(pts, fill=BALL, width=7)
        dot(d, cx(1), cy(SHOUT_DB), 14, BALL)
        if v > 0.95:
            dot(d, cx(R), cy(0), 12, BALL); tag(d, cx(R) - 10, cy(0) - 52, f"{REACH:.1f} km", BALL, 30, "rm")
            # the gap to Lisbon
            d.line([(cx(R) + 16, cy(0) - 8), (xl - 8, cy(0) - 8)], fill=BLUE, width=4)
            tag(d, (cx(R) + xl) / 2 + 10, cy(0) - 110, "nothing", BLUE, 26, "mm")
    if el > 0.6: label(d, CX0 + 20, CY0 - 30, "0 dB = the quietest sound you can hear", GREY, 24, "lm", "SemiBold")

# ---- the decibel ladder, the camera grows from 0..220 dB to 0..30,000 dB
def ladder(d, el):
    y0, y1 = 620, GY - 20                    # top and bottom of the scale
    z = smooth((el - 2.2) / 2.2)
    top = math.exp(lerp(math.log(220), math.log(30000), z))
    Y = lambda db: y1 - (y1 - y0) * db / top
    ground(d)
    d.line([(150, y1), (150, y0)], fill=INK, width=3)
    step = next(s for s in (20, 50, 100, 200, 500, 1000, 2000, 5000, 10000) if top / s <= 8)
    v = 0
    while v <= top:
        d.line([(140, Y(v)), (150, Y(v))], fill=INK, width=3); label(d, 130, Y(v), f"{v:,}", INK, 24, "rm", "SemiBold"); v += step
    label(d, 130, y0 - 40, "dB", INK, 26, "rm", "SemiBold")
    bars = ((SHOUT_DB, "shout", INK, 260), (NEED_NOAIR, "Lisbon,\nno air", GREY, 480), (NEED, "Lisbon,\nwith air", BALL, 760))
    for val, lab, col, x in bars:
        if val == NEED: val = val * smooth((el - 1.0) / 3.4)
        hpx = max(3, y1 - Y(min(val, top * 1.2)))
        d.rectangle([x - 60, y1 - hpx, x + 60, y1], fill=col)
        for j, ln in enumerate(lab.split("\n")): label(d, x, y1 + 40 + j * 34, ln, INK, 28, "mm", "SemiBold")
        yy = max(y0 - 10, y1 - hpx)
        if not (col == BALL and val < 300): tag(d, x, yy - 36, f"{val:,.0f} dB", col, 30, "mm")
    yM = Y(MAXDB)
    dashed(d, (160, yM), (W - 40, yM), BALL, 5)
    if z < 0.3: tag(d, 470, yM - 34, f"{MAXDB:.0f} dB: the loudest air allows", BALL, 26, "mm")
    else: tag(d, 470, y1 - 100, f"{MAXDB:.0f} dB: the loudest air allows", BALL, 26, "mm")

def twist_scene(d, el):
    ground(d)
    x0, x1 = 90, 990
    s = (x1 - x0) / DIST
    rows = ((DIST, f"New York → Lisbon: {DIST:,.0f} km", BLUE, 700), (KRAK, f"Krakatoa → Rodrigues: {KRAK:,.0f} km", LAVA, 900),
            (REACH, f"your shout: {REACH:.1f} km", BALL, 1100))
    for j, (km, lab, col, y) in enumerate(rows):
        u = smooth((el - 0.3 - j * 0.8) / 1.6)
        if u <= 0: continue
        d.rounded_rectangle([x0, y - 26, x0 + max(8, km * s * u), y + 26], radius=12, fill=col)
        label(d, x0, y - 62, lab, INK, 32, "lm", "Bold")
    # the volcano on the ground, booming
    vx = 860
    d.polygon([(vx - 150, GY), (vx - 34, GY - 120), (vx + 34, GY - 120), (vx + 150, GY)], fill=ROCK)
    d.polygon([(vx - 34, GY - 120), (vx + 34, GY - 120), (vx + 16, GY - 104), (vx - 16, GY - 104)], fill=LAVA)
    for j in range(3):
        ph = (el * 0.6 + j / 3) % 1.0; r = 40 + 120 * ph
        a = 1 - ph; c = tuple(int(LAVA[k] * a + 255 * (1 - a)) for k in range(3))
        d.arc([vx - r, GY - 130 - r, vx + r, GY - 130 + r], 200, 340, fill=c, width=6)
    person(d, 200, GY, 0.9)

def hook_scene(im, d, el): map_scene(im, d, el, "hook")

def outro_scene(d, el):
    ground(d)
    person(d, 260, GY, 1.6)
    waves(d, 330, GY - 240, el, n=4, r0=40, r1=320, width=8)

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
        hook_scene(im, d, el)
        for j, part in enumerate(["shout across", "the Atlantic?"]):
            d.text((W / 2, 230 + j * 130), part, font=fit(d, part, "ExtraBold", 124, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, MY + MH + 80), "from New York, all the way to Lisbon", font=font("SemiBold", 44), fill=GREY, anchor="mm")
    elif kind == "stage":
        key = STAGES[k][0]
        if key in ("dist", "speed", "jet"): map_scene(im, d, el, key)
        elif key in ("loud", "air"): chart(d, el, key)
        elif key == "need": ladder(d, el)
        else: twist_scene(d, el)
        sky = Image.new("RGB", (W, TOP - 8)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2: card(d, k)
    else:
        outro_scene(d, el)
        for j, part in enumerate(["a shout carries", f"{REACH:.1f} km", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 76, W - 80), fill=BALL if j == 1 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 900], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate((f"still air, {T_C:.0f} °C, {RH:.0f} % humidity, sea level, no wind",
                               f"a shout: {SHOUT_DB} dB at 1 m (ANSI S3.5-1997)",
                               f"air absorption at 1 kHz: {ALPHA:.1f} dB/km (ISO 9613-1)",
                               f"sound: {C:.0f} m/s · a 787 at Mach {JET_MACH} (Boeing)",
                               "Krakatoa heard on Rodrigues (Royal Society, 1888)")):
            d.text((140, 597 + j * 62), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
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
    if not os.path.exists(MAP): make_map()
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
        extra = {"s2": 0.9, "s4": 0.6, "s5": 0.9, "s6": 1.0}.get(key, 0.35)   # time to see the numbers land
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
    FX = {"dist": ("wind", 0.4), "speed": ("wind", 0.4), "jet": ("wind", 0.4), "loud": ("hit", 1.6),
          "air": ("wind", 0.4), "need": ("hit", 1.6), "twist": ("hit", 0.6)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_shout_atlantic.mp4", FPS)
    srt(subs, f"{D}/whatif_shout_atlantic.srt")
    print("total", round(total, 1))
