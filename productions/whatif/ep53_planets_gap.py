"""What If 53 (23 Dec): "Every planet fits between Earth and the Moon." -- the test without "What if" in the hook.
The claim, checked with NASA fact-sheet mean diameters: Mercury + Venus + Mars 23,762 km, Jupiter 139,822 km, Saturn
116,464 km, Uranus 50,724 km, Neptune 49,244 km: 380,016 km. The Moon is 384,400 km away centre to centre (30 Earths):
it fits, 4,384 km left, and even Pluto (2,376 km) squeezes in. The twist: centre to centre counts Earth and the Moon
themselves (6,371 + 1,737 = 8,108 km). Surface to surface the gap is 376,292 km: the planets are 3,724 km short. The
orbit is an oval: at perigee (363,300 km) the gap is 355,192 km, 24,824 km short, half of Neptune sticks out; at
apogee (405,500 km) 397,392 km, 17,376 km to spare. Surface to surface they only fit with the Moon beyond 388,124 km.
(With the fact sheet's EQUATORIAL diameters the seven add up to 387,941 km: not even centre to centre.)
Every number two ways in physics_planets_gap.py (volumetric mean radii | rebuilt from equatorial + polar radii;
perigee/apogee listed | from a(1 -/+ e)). To scale: a dark column with Earth at the bottom and the Moon at the top,
the planets stacked beside the measuring line; then the start and finish lines move to the surfaces, then the Moon
moves to perigee and apogee. Header "TRUE OR FALSE?" instead of "WHAT IF…" (the claim hook).
Test: hook=zonder-what-if; topic=schaal; end=volgende
Hook (5 candidates, picked the first: shortest, a flat claim people want to doubt):
  1 "Every planet fits between Earth and the Moon."   <- picked (also the YouTube title)
  2 "All the planets fit in the gap to the Moon. Really?"
  3 "You could line up every planet between us and the Moon."
  4 "Jupiter, Saturn, all of them: between Earth and the Moon."
  5 "The Moon is farther than you think: every planet fits in between."
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep53_planets_gap.py"""
import json, math, os, re, subprocess, sys, urllib.request
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY, with_subscribe, draw_subscribe
from physics_planets_gap import N, A, PERI, APO, EARTH, MOON, check

check()
D = "/tmp/claude-0/whatif53"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, SPACE, LINE, OK = (90, 95, 110), (18, 24, 48), (235, 240, 255), (40, 170, 90)
COL = {"Mercury": (170, 165, 160), "Venus": (235, 205, 130), "Mars": (220, 100, 60), "Jupiter": (214, 170, 120),
       "Saturn": (230, 205, 140), "Uranus": (140, 220, 230), "Neptune": (70, 120, 240), "Pluto": (215, 190, 165)}
EARTHC, MOONC = (60, 130, 230), (200, 200, 205)
VOICE = ("am_michael", 1.15)
TOP = 480
YE = 1440; PX = 900 / A                 # Earth's centre on screen, pixels per km (to scale)
XE, XS = 190, 400                       # Earth/Moon column, planet stack column
PX0, PX1 = 80, 580                      # the dark space panel
ORDER = ["Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"]
DIAM = {n: N[n.lower()] for n in ORDER}
R_E, R_M = EARTH[0], MOON[0]

def k(x): return f"{x:,.0f} km"
STAGES = [
    ("gap", k(A), "Earth → Moon, centre to centre",
     "The Moon is three hundred and eighty-four thousand kilometres away, centre to centre. Thirty Earths in a row.",
     ((k(A), "the gap"), (f"{N['earths']:.0f}", "Earths in a row")), "NASA mean distance", "gap 384,400", []),
    ("small", k(N["small"]), "Mercury + Venus + Mars",
     "Start small. Mercury, Venus and Mars together: under twenty-four thousand kilometres.",
     ((k(N["small"]), "3 small planets"), (k(A - N["small"]), "still free")), "barely a dent", "3 small: 23,762", ["Mercury", "Venus", "Mars"]),
    ("jupiter", k(N["jupiter"]), "Jupiter alone",
     "Jupiter alone: almost a hundred and forty thousand. More than a third of the gap.",
     ((k(N["jupiter"]), "Jupiter"), (f"{N['jupiter'] / A * 100:.0f}%", "of the gap")), "11 Earths across", "Jupiter: 139,822", ["Jupiter"]),
    ("saturn", k(N["saturn"]), "Saturn (rings not counted)",
     "Saturn: another hundred and sixteen thousand.",
     ((k(N["saturn"]), "Saturn"), (k(A - N["small"] - N["jupiter"] - N["saturn"]), "still free")), "the gap is filling up", "Saturn: 116,464", ["Saturn"]),
    ("fits", k(N["total"]), "all seven: it fits!",
     "Uranus and Neptune. Three hundred and eighty thousand. It fits, with four thousand to spare. Even Pluto squeezes in.",
     ((k(N["total"]), "all 7 planets"), (k(N["left_centre"]), "left over")), f"Pluto: {N['pluto']:,.0f} km, it squeezes in", None, ["Uranus", "Neptune"]),
    ("twist", k(N["short_mean"]) + " short", "measured surface to surface",
     "But wait. That was centre to centre. Earth and the Moon fill eight thousand kilometres themselves. Surface to surface, the planets are thirty-seven hundred kilometres short.",
     ((k(N["surf_mean"]), "surface to surface"), (k(N["total"]), "the planets")), f"Earth + Moon radii: {R_E + R_M:,.0f} km", None, []),
    ("orbit", "only far away", "the Moon's orbit is an oval",
     "And the Moon's orbit is an oval. At its closest, half of Neptune sticks out. They only all fit when the Moon is far away.",
     ((k(N["short_peri"]), "short, closest"), (k(N["left_apo"]), "spare, farthest")), "perigee 363,300 km · apogee 405,500 km", None, []),
]
HOOK = "Every planet fits between Earth and the Moon. Let's check."
OUTRO = with_subscribe("Assumptions: mean diameters from NASA, planets in a straight line. Which what if next?")
ASSUME = "NASA fact sheets · mean diameters · Moon 384,400 km centre to centre · planets touching in a line"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)
def bg(d):
    for y in range(0, H_PX, 4):
        a = y / H_PX; d.rectangle([0, y, W, y + 4], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
def dot(d, x, y, r, col): d.ellipse([x - r, y - r, x + r, y + r], fill=col)
def label(d, x, y, txt, col, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)
def tag(d, x, y, txt, col=INK, size=30, anchor="mm", fill=(255, 255, 255), maxw=None):
    f = fit(d, txt, "Bold", size, maxw) if maxw else font("Bold", size); size = f.size
    tw = d.textlength(txt, font=f)
    ax = {"mm": x - tw / 2, "lm": x, "rm": x - tw}[anchor]
    d.rounded_rectangle([ax - 12, y - size * 0.75, ax + tw + 12, y + size * 0.75], radius=12, fill=fill)
    d.text((ax, y), txt, font=f, fill=col, anchor="lm")
def dashed(d, p0, p1, col, width=3, dash=14):
    (x0, y0), (x1, y1) = p0, p1
    L = math.hypot(x1 - x0, y1 - y0); n = max(1, int(L / dash))
    for i in range(0, n, 2):
        a, b = i / n, min(1, (i + 1) / n)
        d.line([(lerp(x0, x1, a), lerp(y0, y1, a)), (lerp(x0, x1, b), lerp(y0, y1, b))], fill=col, width=width)

def planet(d, name, x, yc, r):
    dot(d, x, yc, r, COL[name])
    if name in ("Jupiter", "Saturn") and r > 30:
        for b in (-0.45, -0.15, 0.2, 0.5):
            hw = r * math.sqrt(max(0, 1 - b * b)) * 0.97
            d.line([(x - hw, yc + b * r), (x + hw, yc + b * r)], fill=tuple(max(0, c - 40) for c in COL[name]), width=max(2, int(r * 0.06)))
    if name == "Jupiter" and r > 30: d.ellipse([x + r * 0.2, yc + r * 0.25, x + r * 0.45, yc + r * 0.38], fill=(200, 110, 80))

def panel(d):
    d.rounded_rectangle([PX0, TOP + 4, PX1, YE + 40], radius=30, fill=SPACE)
    for j in range(40):  # a few fixed stars
        sx = PX0 + 20 + (j * 137) % (PX1 - PX0 - 40); sy = TOP + 30 + (j * 251) % (YE - TOP - 60)
        dot(d, sx, sy, 1.5, (150, 160, 200))

def state(kk, el):
    """Which planets are placed (with their drop-in progress), where the start and finish lines are, the Moon's
    distance (km, centre to centre) and whether the lines sit at the surfaces."""
    placed = []
    for j in range(kk + 1):
        for i, n in enumerate(STAGES[j][7]):
            u = 1.0 if j < kk else smooth((el - 0.3 - 0.6 * i) / 0.8)
            placed.append((n, u))
    moon_km, surf_u = A, 0.0
    if kk >= 5: surf_u = 1.0 if kk > 5 else smooth((el - 3.0) / 1.2)
    if kk == 6:
        u1 = smooth((el - 1.5) / 1.4); u2 = smooth((el - 5.2) / 1.5)
        moon_km = lerp(lerp(A, PERI, u1), APO, u2)
    return placed, moon_km, surf_u

def scene(d, kk, el):
    panel(d)
    placed, moon_km, su = state(kk, el)
    ym = YE - moon_km * PX
    re_px, rm_px = R_E * PX, R_M * PX
    dot(d, XE, YE, re_px + 3, (120, 170, 255)); dot(d, XE, YE, re_px, EARTHC)
    dot(d, XE, ym, max(4, rm_px), MOONC)
    label(d, XE, YE + 28, "Earth", LINE, 26, "mm")
    label(d, XE + 14, ym - 22, "Moon", LINE, 26, "lm")
    y_start = YE - su * re_px; y_fin = ym + su * rm_px
    # the measuring line between the two bodies
    dashed(d, (XE, y_start - 14), (XE, y_fin + 8), (130, 140, 180), 2)
    for yy, col in ((y_start, OK), (y_fin, BALL)):
        d.line([(XE - 40, yy), (PX1 - 10, yy)], fill=col, width=3)
    # the stack, from the start line up
    y = y_start; tops = {}
    for n, u in placed:
        dpx = DIAM[n] * PX; yc_final = y - dpx / 2
        yc = lerp(TOP - 60, yc_final, u) if u < 1 else yc_final
        if u > 0: planet(d, n, XS, yc, dpx / 2)
        tops[n] = (yc_final, dpx / 2, u); y -= dpx
    top = y
    if kk == 4 and el > 4.0:   # Pluto in the space that is left
        pr = N["pluto"] * PX / 2; planet(d, "Pluto", XS, top - pr, max(3, pr))
    # overshoot or room, once the lines move to the surfaces
    if kk >= 5 and su > 0.5:
        if top < y_fin: d.rectangle([XS - 130, top, XS + 130, y_fin], fill=BALL)
        else: d.rectangle([XS - 130, y_fin, XS + 130, top], fill=OK)
    return tops, top, y_fin, y_start, ym

def labels(d, kk, el, tops, top, y_fin, y_start, ym):
    """Right side: the names and sizes next to the stack (small planets grouped)."""
    lx = 610
    def lab(y, t1, t2, col):
        d.line([(XS + 60, y), (lx - 10, y)], fill=GREY, width=2)
        tag(d, lx, y - 22, t1, col, 30, "lm", maxw=W - lx - 30); tag(d, lx, y + 22, t2, INK, 26, "lm", maxw=W - lx - 30)
    quiet = kk >= 5 or (kk == 4 and el > 4.0)   # the zoom bubble needs the right side
    if "Mars" in tops and tops["Mars"][2] > 0.95 and not quiet:
        lab(YE - 90 if kk >= 1 else YE, "Mercury, Venus, Mars", k(N["small"]), COL["Mars"])
    for n in ("Jupiter", "Saturn"):
        if n in tops and tops[n][2] > 0.95 and not quiet: lab(tops[n][0], n, k(DIAM[n]), (150, 100, 50) if n == "Jupiter" else (160, 130, 50))
    if kk == 4 and "Neptune" in tops and tops["Neptune"][2] > 0.95:
        lab(tops["Uranus"][0] + 10, "Uranus", k(DIAM["Uranus"]), (40, 150, 170))
    if "Neptune" in tops and tops["Neptune"][2] > 0.95 and kk == 4:
        lab(tops["Neptune"][0] + 6, "Neptune", k(DIAM["Neptune"]), COL["Neptune"])
    if kk == 0:
        u = smooth((el - 0.5) / 1.5)
        for j in range(30):   # thirty Earths in a row, drawn up the line
            if j / 30 < u: dot(d, XS, YE - (j + 0.5) * 2 * R_E * PX, R_E * PX - 1, EARTHC)
        if el > 1.0: tag(d, 610, (YE + ym) / 2, "30 Earths", EARTHC, 34, "lm")
        tag(d, 610, ym, k(A), INK, 34, "lm")
    if kk == 4 and el > 4.0: tag(d, 610, top - 40, "Pluto fits too", COL["Pluto"], 30, "lm", fill=SPACE)
    if kk >= 5:
        if kk == 5 and el > 5.5: tag(d, 610, y_fin + 70, f"{N['short_mean']:,.0f} km short", BALL, 34, "lm")
        if kk == 6:
            if 3.0 < el < 5.2: tag(d, 610, (top + y_fin) / 2 + 60, f"closest: {N['short_peri']:,.0f} km short", BALL, 30, "lm", maxw=440)
            if el > 6.8: tag(d, 610, (top + y_fin) / 2, f"farthest: {N['left_apo']:,.0f} km spare", OK, 30, "lm", maxw=440)
    if kk == 4 and el > 2.6: tag(d, 610, y_fin - 40, f"{k(N['left_centre'])} left", OK, 30, "lm")

def zoom(im, d, cx_src, cy_src, mag=6, cx=860, cy=620, r=130, txt=""):
    """A magnifying bubble showing the top of the stack against the Moon line."""
    s = r / mag
    crop = im.crop((int(cx_src - s), int(cy_src - s), int(cx_src + s), int(cy_src + s))).resize((2 * r, 2 * r), Image.NEAREST)
    mask = Image.new("L", (2 * r, 2 * r), 0); ImageDraw.Draw(mask).ellipse([0, 0, 2 * r, 2 * r], fill=255)
    d.line([(cx_src + 10, cy_src), (cx - r, cy)], fill=GREY, width=3)
    dot(d, cx, cy, r + 6, (255, 255, 255)); im.paste(crop, (cx - r, cy - r), mask)
    if txt: tag(d, cx, cy + r + 36, txt, INK, 26, "mm")

def hook_scene(im, d, el):
    panel(d)
    dot(d, XE, YE, R_E * PX + 3, (120, 170, 255)); dot(d, XE, YE, R_E * PX, EARTHC)
    dot(d, XE, YE - 900, 4, MOONC)
    label(d, XE, YE + 28, "Earth", LINE, 26, "mm"); label(d, XE + 14, YE - 922, "Moon", LINE, 26, "lm")
    u = smooth((el - 0.05) / 1.3); y = YE
    for i, n in enumerate(ORDER):
        dpx = DIAM[n] * PX; v = smooth((u * 8 - i))
        if v > 0: planet(d, n, XS, lerp(TOP - 80, y - dpx / 2, v), dpx / 2)
        y -= dpx
    if el > 1.4: label(d, 820, 980, "?", INK, int(40 + 120 * smooth((el - 1.4) / 0.6)), "mm", "ExtraBold")

def outro_scene(d, el):
    """The line-up once more, sideways and to scale: Earth on the left, the Moon on the right (mean distance)."""
    px = 860 / A; x0 = 110; yc = 1530
    d.rounded_rectangle([40, yc - 240, W - 40, yc + 220], radius=30, fill=SPACE)
    xm = x0 + A * px
    dot(d, x0, yc, R_E * px, EARTHC); dot(d, xm, yc, max(4, R_M * px), MOONC)
    x = x0 + R_E * px
    for n in ORDER:
        dp = DIAM[n] * px; planet(d, n, x + dp / 2, yc, dp / 2); x += dp
    if x > xm - R_M * px: d.rectangle([xm - R_M * px, yc - 150, x, yc + 150], fill=BALL)
    label(d, x0, yc + 190, "Earth", LINE, 26, "mm"); label(d, xm - 20, yc + 190, "Moon", LINE, 26, "mm")
    label(d, W / 2, yc - 205, f"surface to surface: {N['short_mean']:,.0f} km short", LINE, 30, "mm", "SemiBold")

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

def header(d, txt="TRUE OR FALSE?"):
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
        for j, part in enumerate(["Every planet fits", "between Earth", "and the Moon."]):
            d.text((W / 2, 215 + j * 100), part, font=fit(d, part, "ExtraBold", 96, W - 70), fill=BALL if j == 0 else INK, anchor="mm")
        header(d)
    elif kind == "stage":
        tops, top, y_fin, y_start, ym = scene(d, kk, el)
        labels(d, kk, el, tops, top, y_fin, y_start, ym)
        if kk == 5 and el > 5.5: zoom(im, d, XS, y_fin, 6, cy=950, txt="Neptune hits the Moon line")
        if kk == 4 and el > 4.0: zoom(im, d, XS, (top + y_fin) / 2, 5, cy=1080, txt="room for Pluto")
        sky = Image.new("RGB", (W, TOP - 8)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))
        lab = STAGES[kk][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 108, W - 60), fill=BALL if kk >= 5 else INK, anchor="mm")
        d.text((W / 2, 335), STAGES[kk][2], font=fit(d, STAGES[kk][2], "SemiBold", 46, W - 80), fill=(200, 40, 25) if kk < 5 else INK, anchor="mm")
        chips(d, kk)
        if el > 1.2: card(d, kk)
        header(d)
    else:
        for j, part in enumerate(["Centre to centre: true", "Surface to surface: false", "Which what if next?"]):
            d.text((W / 2, 225 + j * 100), part, font=fit(d, part, "ExtraBold", 80 if j < 2 else 76, W - 80), fill=(OK, BALL, INK)[j], anchor="mm")
        d.rounded_rectangle([90, 520, W - 90, 1240], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 580), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("mean diameters, NASA fact sheets (gas giants at 1 bar)",
                               f"7 planets in a line: {N['total']:,.0f} km",
                               f"Moon: {A:,.0f} km centre to centre (NASA)",
                               f"surface to surface: {N['surf_mean']:,.0f} km",
                               f"perigee {PERI:,.0f} km · apogee {APO:,.0f} km",
                               "Saturn's rings not counted",
                               "every number worked out two ways")):
            d.text((140, 650 + j * 58), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
        draw_subscribe(d, W, 1150, font)
        outro_scene(d, el)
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
        lead = 0.15 if key == "hook" else 0.4
        voice.append((p, t + lead))
        parts = [x for x in re.split(r"(?<=[.?:!])\s+", text) if x]
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        extra = {"s4": 0.8, "s5": 0.8, "s6": 1.2}.get(key, 0.4)
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--plan" in sys.argv: print([(round(a, 2), round(b, 2), c, k_) for a, b, c, k_ in plan], round(total, 1)); sys.exit()
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    FX = {"gap": ("wind", 0.4), "small": ("wind", 0.4), "jupiter": ("wind", 0.4), "saturn": ("wind", 0.4),
          "fits": ("wind", 0.4), "twist": ("hit", 3.6), "orbit": ("wind", 0.8)}
    fxs = []
    for (s_, e, kind, kk) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[kk][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_planets_gap.mp4", FPS)
    srt(subs, f"{D}/whatif_planets_gap.srt")
    print("total", round(total, 1))
