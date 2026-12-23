"""What If 52 (23 Dec): "What if you fell off a ten-storey roof on every planet?" 30 m, no air, starting from rest.
Earth: 2.47 s, 87 km/h (a car on a country road, 80 km/h). Moon: 6.09 s, 35 km/h (slower than a car in town).
Mars: 4.02 s, 54 km/h (a car in town, 50 km/h). Jupiter's cloud tops: 1.56 s, 139 km/h (faster than the motorway,
130 km/h), and there is no ground: you keep falling. The Sun's surface: 0.47 s, 462 km/h (faster than a Shinkansen
bullet train, 320 km/h). The twist: those 30 m on the Sun hit as hard as falling 838 m on Earth: higher than the
Burj Khalifa (828 m), with no air.
Not What If 8 (the same jump on every world) and not What If 32 (skydiving on Mars): this is about the fall itself,
its speed and the impact, and it ends with a choice for the viewer (test arm "end=keuze").
Every number two ways in physics_fall_planets.py (v = sqrt(2gh) with NASA's listed surface gravity | Newton's
inverse-square gravity from GM and radius, integrated step by step, and energy). The ball falls in REAL time next to
a ten-storey building, so the viewer sees six seconds on the Moon and half a second on the Sun; a speed bar with
everyday speeds (town, country road, motorway, bullet train) fills as it falls; then the camera grows to the Burj.
Earlier answers stay as small chips under the title; light sky; the red ball is you.
Hook (5 candidates, picked the first: short, everyday roof against every planet, a question that needs the end):
  1 "What if you fell off a ten-storey roof on every planet?"   <- picked (also the YouTube title)
  2 "Same roof, five worlds: how fast do you hit the ground?"
  3 "Fall thirty metres on the Moon, then on the Sun. Guess the speed."
  4 "Where is falling off a roof the least deadly?"
  5 "A ten-storey fall on the Sun: how fast?"
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep52_fall_planets.py"""
import json, math, os, re, subprocess, sys, urllib.request
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY, with_subscribe, draw_subscribe  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_fall_planets import (H, G_LISTED, kmh, secs, earth_equiv, BURJ, SHINKANSEN, MOTORWAY, TOWN, COUNTRY, MPH,
                                  check)

D = "/tmp/claude-0/whatif52"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
BLDG, BLDG_D, WIN = (150, 160, 180), (110, 120, 140), (205, 225, 245)
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area
PPM = 22.0                              # px per metre in the building scenes: the 30 m roof sits at y 630
ROOF = GY - H * PPM
BX0, BX1, FX = 150, 390, 455            # building left/right, the falling ball's x
GROUNDS = {"Earth": (96, 170, 90), "Moon": (172, 172, 178), "Mars": (196, 104, 62), "Jupiter": (214, 176, 126),
           "Sun": (255, 168, 40)}
TINT = {"Earth": None, "Moon": (150, 150, 165), "Mars": (235, 170, 140), "Jupiter": (235, 210, 170), "Sun": (255, 210, 120)}

check()                                  # both methods agree (asserts)
V = {n: kmh(n) for n in G_LISTED}; T = {n: secs(n) for n in G_LISTED}
SUN_EQ = earth_equiv("Sun")

# key (planet), big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("Earth", f"{V['Earth']:.0f} km/h", "on Earth",
     "Thirty metres, and no air. On Earth you fall for two and a half seconds and hit at eighty-seven kilometres an hour. A car on a country road.",
     ((f"{T['Earth']:.2f} s", "falling"), (f"{V['Earth']:.0f} km/h", "at the ground")), f"a car on a country road: {COUNTRY:.0f} km/h", f"Earth {V['Earth']:.0f}"),
    ("Moon", f"{V['Moon']:.0f} km/h", "on the Moon",
     "On the Moon you fall for six whole seconds, and land at thirty-five kilometres an hour. Slower than a car in town.",
     ((f"{T['Moon']:.2f} s", "falling"), (f"{V['Moon']:.0f} km/h", "at the ground")), f"slower than a car in town: {TOWN:.0f} km/h", f"Moon {V['Moon']:.0f}"),
    ("Mars", f"{V['Mars']:.0f} km/h", "on Mars",
     "Mars: four seconds, fifty-four kilometres an hour. A car in town.",
     ((f"{T['Mars']:.2f} s", "falling"), (f"{V['Mars']:.0f} km/h", "at the ground")), f"a car in town: {TOWN:.0f} km/h", f"Mars {V['Mars']:.0f}"),
    ("Jupiter", f"{V['Jupiter']:.0f} km/h", "on Jupiter's cloud tops",
     "Jupiter's cloud tops: one and a half seconds, a hundred and thirty-nine kilometres an hour. Faster than the motorway. And there is no ground.",
     ((f"{T['Jupiter']:.2f} s", "falling"), (f"{V['Jupiter']:.0f} km/h", "at the clouds")), f"faster than the motorway: {MOTORWAY:.0f} km/h", f"Jupiter {V['Jupiter']:.0f}"),
    ("Sun", f"{V['Sun']:.0f} km/h", "on the Sun's surface",
     "And the Sun's surface: less than half a second. Four hundred and sixty-two kilometres an hour. Faster than a bullet train.",
     ((f"{T['Sun']:.2f} s", "falling"), (f"{V['Sun']:.0f} km/h", "at the surface")), f"faster than a bullet train: {SHINKANSEN:.0f} km/h", f"Sun {V['Sun']:.0f}"),
    ("twist", f"{SUN_EQ:.0f} m", "the same hit on Earth",
     "The twist: those ten storeys on the Sun hit as hard as falling off the Burj Khalifa on Earth. Eight hundred and thirty-eight metres.",
     ((f"{H:.0f} m", "on the Sun"), (f"{SUN_EQ:.0f} m", "on Earth")), f"higher than the Burj Khalifa: {BURJ:.0f} m", None),
]
HOOK = "What if you fell off a ten-storey roof on every planet?"
OUTRO = with_subscribe("Assumptions: no air, NASA surface gravity. Moon or Jupiter: where would you rather fall? Tell me.")
ASSUME = "thought experiment · 30 m (10 storeys) · no air · from rest · NASA surface gravity · Jupiter & Sun: no solid ground"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def mixc(a, b, u): return tuple(int(lerp(a[c], b[c], u)) for c in range(3))
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)

def bg(d, tint=None):
    for y in range(0, H_PX, 4):
        a = y / H_PX; c = tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3))
        if tint: c = mixc(c, tint, 0.35)
        d.rectangle([0, y, W, y + 4], fill=c)
def ground(d, col=GROUND, y=GY): d.rectangle([0, y, W, H_PX], fill=col)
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

def building(d, x0, x1, yb, ppm, floors=10):
    """A ten-storey block: 3 m a floor, a window row per floor."""
    top = yb - floors * 3 * ppm
    d.rectangle([x0, top, x1, yb], fill=BLDG)
    d.rectangle([x0 - 6, top - 8, x1 + 6, top], fill=BLDG_D)
    if ppm < 6: return
    for f in range(floors):
        fy = yb - (f + 1) * 3 * ppm
        for j in range(4):
            wx = x0 + 18 + j * (x1 - x0 - 36) / 4
            d.rectangle([wx + 4, fy + 0.6 * ppm, wx + (x1 - x0 - 36) / 4 - 6, fy + 2.1 * ppm], fill=WIN)
        label(d, x0 - 26, fy + 1.5 * ppm, str(f + 1), GREY, 22, "mm", "SemiBold")

def planet_ground(d, name):
    col = GROUNDS[name]
    if name == "Jupiter":                # cloud tops: bands, no surface
        for j, yy in enumerate(range(GY, H_PX, 40)):
            d.rectangle([0, yy, W, yy + 40], fill=mixc(col, (170, 120, 80), 0.25 * (j % 3)))
    elif name == "Sun":
        ground(d, col)
        for j in range(18):
            x = (j * 137) % W; y = GY + 30 + (j * 89) % 160
            dot(d, x, y, 18, (255, 200, 80))
    else:
        ground(d, col)
        if name in ("Moon", "Mars"):
            for j in range(7):
                x = 120 + j * 150; y = GY + 40 + (j * 53) % 120
                d.ellipse([x - 40, y - 10, x + 40, y + 10], fill=mixc(col, INK, 0.18))

def fall_pos(name, el, start=0.7):
    """Ball height (m above ground) and speed (km/h) in REAL time after `start` s."""
    g = G_LISTED[name]; t = max(0.0, el - start)
    if t >= T[name]: return 0.0, V[name], True
    return H - 0.5 * g * t * t, g * t * 3.6, False

def speed_bar(d, k, v):
    """A vertical speed bar on the right: everyday speeds as ticks, earlier planets as marks."""
    name = STAGES[k][0]
    vmax = 500 if name == "Sun" else 160
    x0, x1, yb, yt = 760, 820, 1240, 640
    d.rounded_rectangle([x0, yt, x1, yb], radius=14, fill=(225, 230, 240))
    h = (yb - yt) * min(1, v / vmax)
    if h > 2: d.rounded_rectangle([x0, yb - h, x1, yb], radius=14, fill=BALL)
    ticks = [(TOWN, "town"), (COUNTRY, "country road"), (MOTORWAY, "motorway")] if vmax == 160 else \
            [(MOTORWAY, "motorway"), (SHINKANSEN, "bullet train")]
    for val, nm in ticks:
        y = yb - (yb - yt) * val / vmax
        d.line([(x0 - 10, y), (x1 + 10, y)], fill=INK, width=3)
        label(d, x1 + 20, y - 14, f"{val:.0f}", INK, 26, "lm", "ExtraBold")
        label(d, x1 + 20, y + 14, nm, GREY, 22, "lm", "SemiBold")
    for j in range(k):                   # earlier planets as small marks on the left of the bar
        pn = STAGES[j][0]
        if V[pn] > vmax: continue
        y = yb - (yb - yt) * V[pn] / vmax
        d.line([(x0 - 22, y), (x0, y)], fill=GREY, width=3)
        label(d, x0 - 28, y, pn, GREY, 22, "rm", "SemiBold")
    label(d, (x0 + x1) / 2, yt - 30, "km/h", GREY, 26, "mm", "SemiBold")

def impact(d, x, y, age, col):
    if age < 0 or age > 0.8: return
    r = 20 + 90 * age
    for j in range(8):
        a = j * math.pi / 8
        d.line([(x + math.cos(a) * r * 0.5, y - math.sin(a) * r * 0.5), (x + math.cos(a) * r, y - math.sin(a) * r)], fill=col, width=5)

def scene(d, k, el):
    name = STAGES[k][0]
    if name == "twist":
        ppm = (GY - 560) / 880
        d.rectangle([0, GY, W / 2 - 10, H_PX], fill=GROUNDS["Sun"]); d.rectangle([W / 2 - 10, GY, W, H_PX], fill=GROUND)
        # left: the 30 m roof on the Sun, to the same scale
        building(d, 170, 300, GY, ppm)
        tag(d, 235, GY - 30 * ppm - 50, "30 m", INK, 30, "mm")
        label(d, 235, GY + 60, "on the Sun", INK, 34, "mm", "ExtraBold")
        # right: the Burj Khalifa, 828 m
        bx = 760
        for a, b, hw in ((0, 160, 34), (160, 330, 27), (330, 500, 20), (500, 600, 14), (600, 700, 9), (700, 760, 5)):
            d.rectangle([bx - hw, GY - b * ppm, bx + hw, GY - a * ppm], fill=BLDG_D)
        d.line([(bx, GY - 760 * ppm), (bx, GY - BURJ * ppm)], fill=BLDG_D, width=4)
        tag(d, bx - 190, GY - 640 * ppm, f"Burj Khalifa {BURJ:.0f} m", INK, 28, "mm")
        label(d, bx, GY + 60, "on Earth", INK, 34, "mm", "ExtraBold")
        # the same hit: a ball from 838 m on Earth, sped up
        u = smooth((el - 0.6) / 2.4)
        yy = GY - SUN_EQ * ppm * (1 - u * u) - 12
        dashed(d, (bx + 70, GY - SUN_EQ * ppm), (bx + 70, GY), INK, 3)
        dot(d, bx + 70, GY - SUN_EQ * ppm, 6, INK)
        tag(d, bx + 70 - 10, GY - SUN_EQ * ppm - 40, f"{SUN_EQ:.0f} m", BALL, 32, "mm")
        dot(d, bx + 70, yy, 12, BALL)
        dot(d, 320, GY - 12 if el > 1.0 else GY - 30 * ppm - 12, 12, BALL)
        if u >= 1: impact(d, bx + 70, GY - 6, el - 3.0, BALL)
        return
    planet_ground(d, name)
    building(d, BX0, BX1, GY, PPM)
    h, v, landed = fall_pos(name, el)
    y = GY - h * PPM - 16
    if not landed: dashed(d, (FX, ROOF - 10), (FX, y - 24), GREY, 3)
    dot(d, FX, y, 16, BALL)
    tag(d, FX + 10, ROOF - 50, "30 m", INK, 30, "lm")
    t_now = min(T[name], max(0.0, el - 0.7))
    tag(d, FX + 20, GY + 70, f"t = {t_now:.2f} s", INK, 34, "lm")
    if landed: impact(d, FX, GY - 4, el - 0.7 - T[name], INK if name != "Sun" else (255, 255, 255))
    if landed and name == "Jupiter":
        tag(d, FX + 140, GY + 140, "…and you keep falling", BALL, 30, "mm")
    speed_bar(d, k, v)
    label(d, 790, 560, f"{v:.0f}", BALL if landed else INK, 72, "mm", "ExtraBold")

def hook_scene(d, el):
    ground(d)
    building(d, BX0, BX1, GY, PPM)
    bob = 4 * math.sin(el * 4)
    dot(d, FX - 20, ROOF - 18 + bob, 16, BALL)
    u = smooth((el - 0.4) / 1.2)
    for j, n in enumerate(["Moon", "Mars", "Earth", "Jupiter", "Sun"]):
        x = 130 + j * 205; y = 1480; r = {"Moon": 30, "Mars": 36, "Earth": 44, "Jupiter": 62, "Sun": 74}[n] * u
        col = {"Moon": (190, 190, 196), "Mars": (205, 110, 70), "Earth": (60, 130, 230), "Jupiter": (214, 170, 120), "Sun": (255, 190, 50)}[n]
        if r > 1: dot(d, x, y, r, col)
        if u > 0.9: label(d, x, y + 105, n, LIGHT, 30, "mm", "Bold")
    if el > 0.6: label(d, 760, 900, "?", INK, int(60 + 80 * smooth((el - 0.6) / 0.8)), "mm", "ExtraBold")

def outro_scene(d, el):
    d.rectangle([0, GY, W / 2, H_PX], fill=GROUNDS["Moon"]); d.rectangle([W / 2, GY, W, H_PX], fill=GROUNDS["Jupiter"])
    dot(d, 270, GY - 20, 16, BALL); dot(d, 810, GY - 20, 16, BALL)
    label(d, 270, GY + 70, f"Moon: {V['Moon']:.0f} km/h", INK, 36, "mm", "ExtraBold")
    label(d, 810, GY + 70, f"Jupiter: {V['Jupiter']:.0f} km/h", INK, 36, "mm", "ExtraBold")
    label(d, W / 2, GY + 200, "or", INK, 60 + 6 * math.sin(el * 3), "mm", "ExtraBold")

def chips(d, k, col):
    items = [STAGES[j][6] for j in range(k) if STAGES[j][6]][-4:]
    if items:
        txt = "  ·  ".join(items) + "  km/h"
        d.text((W / 2, 405), txt, font=fit(d, txt, "SemiBold", 30, W - 80), fill=col, anchor="mm")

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
    tint = TINT.get(STAGES[k][0]) if kind == "stage" else None
    bg(d, tint)
    if kind == "hook":
        hook_scene(d, el)
        for j, part in enumerate(["fall 10 storeys", "on every planet?"]):
            d.text((W / 2, 260 + j * 130), part, font=fit(d, part, "ExtraBold", 120, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, 520), "how fast do you hit the ground?", font=font("SemiBold", 46), fill=GREY, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        sky = Image.new("RGB", (W, TOP - 8)); bg(ImageDraw.Draw(sky), tint); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2 and (STAGES[k][0] == "twist" or el > 0.7 + T[STAGES[k][0]]): card(d, k)
    else:
        outro_scene(d, el)
        for j, part in enumerate([f"Moon: {T['Moon']:.0f} s of falling", f"Sun: {V['Sun']:.0f} km/h", "where would you fall?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 76, W - 80), fill=BALL if j == 1 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 1060], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("a 30 m roof (10 storeys), falling from rest",
                               "no air: v = √(2gh), t = √(2h/g)",
                               "surface gravity: NASA fact sheets",
                               "Jupiter: the 1-bar cloud tops, no ground",
                               "Sun: its visible surface (274 m/s²)",
                               "every number worked out two ways")):
            d.text((140, 590 + j * 56), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
        draw_subscribe(d, W, 1000, font)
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
        extra = {"s1": 0.6, "s4": 0.6, "s5": 0.8}.get(key, 0.4)   # time to see the numbers land
        if key.startswith("s") and int(key[1:]) < 5:          # the real-time fall must finish with time to read
            extra = max(extra, 0.7 + T[STAGES[int(key[1:])][0]] + 1.6 - (L + lead))
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--plan" in sys.argv: print([(round(a, 2), round(b, 2), c, k) for a, b, c, k in plan], round(total, 1)); sys.exit()
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    # one sound effect per step: the thud at the moment of impact (whooshes and thuds only; mix.py refuses anything tonal)
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        nm = STAGES[k][0]
        at = 3.0 if nm == "twist" else 0.7 + T[nm]
        fxs.append(("wind", s_ + 0.6, 0.25, 1.0))
        fxs.append(("hit", s_ + at, 0.35, 1.2))
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_fall_planets.mp4", FPS)
    srt(subs, f"{D}/whatif_fall_planets.srt")
    print("total", round(total, 1))
