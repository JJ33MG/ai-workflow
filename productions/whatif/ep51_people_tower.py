"""What If 51 (23 Dec): "What if every person on Earth stood on each other's heads?" A tight Short (at most 45 s).
Each person stands on the head below and adds a full standing height: 1.654 m, the mean of men (171.3 cm) and women
(159.5 cm) born in 1996 (NCD-RisC, eLife 2016). Everest (8,848.86 m) takes 5,350 people. The space station (~400 km,
NASA) takes 241,838: one small city. Geostationary satellites (35,786 km): 21.6 million. The Moon (384,400 km, NASA)
takes 232 million people: not even 3% of us. All 8.3 billion (UN WPP 2024, mid-2026) make a tower of 13.7 million km:
36 times the distance to the Moon. The twist: it still reaches not even a tenth of the way to the Sun (9.2% of 1 au).
Every number two ways in physics_people_tower.py (UN population, mean stature, division | US Census population clock
8.09 billion, men and women stacked alternately pair by pair: 13.4 million km, 35 Moons, 8.9%).
The camera grows: a stack of people by Everest, the tower through the sky to the space station, past the satellites to
the Moon, 36 Moons in a row, then the long road to the Sun. Earlier answers stay as small chips under the title; light
sky and green; the red ball is the head of the person on top.
Test: hook=vraag; topic=schaal; end=volgende; length=<=45 s
Hook (5 candidates, picked the first: the question itself, everyday bodies against space, needs the end):
  1 "What if every person on Earth stood on each other's heads?"   <- picked (also the YouTube title)
  2 "Stack all 8 billion people head to head. How high do we go?"
  3 "Everyone on Earth, one tower of people. Do we reach the Moon?"
  4 "Eight billion people standing on each other's heads: where does the top one end up?"
  5 "How many people stacked up does it take to touch the Moon?"
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep51_people_tower.py"""
import json, math, os, re, subprocess, sys, urllib.request
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY, with_subscribe, draw_subscribe  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_people_tower import check, MEN_CM, WOMEN_CM, EVEREST_M, ISS_KM, GEO_KM, MOON_KM, AU_KM

M1, M2 = check()                         # both methods agree (asserts)
PER, N_EV, N_ISS, N_GEO, N_MOON = M1["per_person_m"], M1["everest"], M1["iss"], M1["geo"], M1["moon"]
TOWER, MOONS, SUN_PCT, SHARE, POP = M1["tower_km"], M1["moons"], M1["sun_pct"], M1["moon_share_pct"], M1["pop"]

D = "/tmp/claude-0/whatif51"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
SPACE1, SPACE2, ROCK, SNOW, EARTHC, MOONC, SUNC, TOWERC = (16, 22, 48), (40, 60, 110), (120, 125, 140), (245, 248, 252), (60, 130, 230), (205, 205, 210), (255, 196, 60), (255, 120, 80)
SHIRTS = [(40, 110, 230), (240, 170, 40), (60, 170, 110), (170, 80, 200), (230, 70, 90), (30, 160, 190)]
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("everest", f"{N_EV:,}", "people to the top of Everest",
     "Everest: just five thousand three hundred people. One village.",
     ((f"{EVEREST_M:,.0f} m", "Everest"), (f"{PER:.2f} m", "per person")), "one village", f"Everest: {N_EV:,}"),
    ("iss", f"{round(N_ISS, -3):,.0f}", "people to the space station",
     "The space station: a quarter of a million. One small city.",
     ((f"{ISS_KM:.0f} km", "space station"), (f"{round(N_ISS, -3) / 1000:.0f} k", "people")), "one small city", f"ISS: {round(N_ISS, -3) / 1000:.0f}k"),
    ("moon", f"{N_MOON / 1e6:.0f} million", "people to the Moon",
     "Past the satellites at twenty-two million, the Moon: two hundred thirty-two million. Not even three percent of us.",
     ((f"{N_GEO / 1e6:.1f} M", "to the satellites"), (f"{N_MOON / 1e6:.0f} M", "to the Moon")), f"only {SHARE:.1f}% of all people", f"Moon: {N_MOON / 1e6:.0f}M"),
    ("all", f"{TOWER / 1e6:.1f} million km", f"all {POP / 1e9:.1f} billion of us",
     "All eight point three billion of us: almost fourteen million kilometres. Thirty-six times to the Moon.",
     ((f"{TOWER / 1e6:.1f} M km", "the tower"), (f"{MOONS:.0f}×", "the Moon's distance")), f"Moon: {MOON_KM:,.0f} km away", f"{MOONS:.0f} Moons"),
    ("sun", f"{SUN_PCT:.0f}%", "of the way to the Sun",
     "And the Sun? All of humanity gets not even a tenth of the way.",
     ((f"{TOWER / 1e6:.1f} M km", "the tower"), (f"{AU_KM / 1e6:.1f} M km", "to the Sun")), "humanity, stacked: still far short", None),
]
HOOK = "What if every person on Earth stood on each other's heads?"
OUTRO = with_subscribe("Assumptions: everyone at adult height, nobody squashed. Which what if next?")
ASSUME = f"thought experiment · {PER:.3f} m per person (NCD-RisC) · {POP / 1e9:.1f} bn people (UN 2024) · Moon, Sun mean distances"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)

def bg(d, space=0.0):
    for y in range(0, H_PX, 4):
        a = y / H_PX
        c = tuple(int(SKY1[i] * (1 - a) + SKY2[i] * a) for i in range(3))
        if space > 0:
            s = tuple(int(SPACE1[i] * (1 - a) + SPACE2[i] * a) for i in range(3))
            c = tuple(int(lerp(c[i], s[i], space)) for i in range(3))
        d.rectangle([0, y, W, y + 4], fill=c)
def ground(d, y=GY): d.rectangle([0, y, W, H_PX], fill=GROUND)
def dot(d, x, y, r, col): d.ellipse([x - r, y - r, x + r, y + r], fill=col)
def label(d, x, y, txt, col, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)
def tag(d, x, y, txt, col=INK, size=30, anchor="mm", fill=(255, 255, 255)):
    tw = d.textlength(txt, font=font("Bold", size))
    ax = {"mm": x - tw / 2, "lm": x, "rm": x - tw}[anchor]
    d.rounded_rectangle([ax - 12, y - size * 0.75, ax + tw + 12, y + size * 0.75], radius=12, fill=fill)
    d.text((ax, y), txt, font=font("Bold", size), fill=col, anchor="lm")

STARS = [((i * 397) % W, 500 + (i * 263) % 980, 1 + i % 3) for i in range(70)]
def stars(d, a=1.0):
    for x, y, r in STARS: dot(d, x, y, r * a, (235, 240, 255))

def person(d, x, yb, h, j, top=False):
    """One standing person, feet at yb, height h px. The person on top has the red ball as a head."""
    hr = h * 0.12; col = SHIRTS[j % len(SHIRTS)]
    d.rectangle([x - h * 0.09, yb - h * 0.47, x - h * 0.02, yb], fill=INK)              # legs
    d.rectangle([x + h * 0.02, yb - h * 0.47, x + h * 0.09, yb], fill=INK)
    d.rounded_rectangle([x - h * 0.13, yb - h * 0.78, x + h * 0.13, yb - h * 0.44], radius=int(h * 0.05), fill=col)
    d.line([(x - h * 0.13, yb - h * 0.74), (x - h * 0.2, yb - h * 0.5)], fill=col, width=max(2, int(h * 0.05)))
    d.line([(x + h * 0.13, yb - h * 0.74), (x + h * 0.2, yb - h * 0.5)], fill=col, width=max(2, int(h * 0.05)))
    dot(d, x, yb - h + hr, hr, BALL if top else (240, 200, 165))

def stack(d, x, yb, h, n, wob=0.0):
    """n people stacked head to head, each h px tall; returns the y of the top head."""
    for j in range(n):
        person(d, x + wob * math.sin(j * 0.9) * h * 0.06, yb - j * h, h, j, top=(j == n - 1))
    return yb - n * h

def tower(d, x, y0, y1, w=6):
    """The tower when the people are too small to draw: a striped column with the red head on top."""
    if y0 - y1 < 2: return
    d.rectangle([x - w / 2, y1, x + w / 2, y0], fill=TOWERC)
    for y in range(int(y1), int(y0), 14): d.line([(x - w / 2, y), (x + w / 2, y)], fill=(200, 70, 50), width=2)
    dot(d, x, y1, w * 0.9 + 3, BALL)

def mountain(d, x, yb, h, w):
    d.polygon([(x - w / 2, yb), (x, yb - h), (x + w / 2, yb)], fill=ROCK)
    d.polygon([(x - w * 0.12, yb - h * 0.76), (x, yb - h), (x + w * 0.12, yb - h * 0.76), (x + w * 0.04, yb - h * 0.7),
               (x - w * 0.03, yb - h * 0.74)], fill=SNOW)

def iss_icon(d, x, y, s=1.0):
    d.rectangle([x - 70 * s, y - 6 * s, x + 70 * s, y + 6 * s], fill=(200, 205, 215))
    for dx in (-60, -32, 32, 60):
        d.rectangle([x + dx * s - 11 * s, y - 34 * s, x + dx * s + 11 * s, y + 34 * s], fill=(60, 90, 170), outline=(220, 225, 235))
    d.rectangle([x - 14 * s, y - 12 * s, x + 14 * s, y + 12 * s], fill=(235, 238, 245))

def moon(d, x, y, r):
    dot(d, x, y, r, MOONC)
    for dx, dy, rr in ((-0.3, -0.2, 0.18), (0.25, 0.1, 0.13), (-0.05, 0.35, 0.1), (0.35, -0.35, 0.08)):
        dot(d, x + dx * r, y + dy * r, rr * r, (175, 175, 182))

def earth(d, x, y, r):
    dot(d, x, y, r, EARTHC)
    d.ellipse([x - r * 0.5, y - r * 0.6, x + r * 0.1, y + r * 0.1], fill=(90, 170, 95))
    d.ellipse([x + r * 0.15, y + r * 0.05, x + r * 0.6, y + r * 0.55], fill=(90, 170, 95))

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "everest":
        ground(d)
        mh = 720; mx = 640
        mountain(d, mx, GY, mh, 760)
        u = smooth((el - 0.2) / 2.2)
        top = GY - mh * u
        n_show = 12                           # the stack starts with real people, then becomes the tower
        ph = 60
        if u < 0.08: stack(d, 230, GY, ph, max(1, int(n_show * u / 0.08)))
        else:
            stack(d, 230, GY, ph, 3)
            tower(d, 230, GY - 3 * ph, top, 14)
        tag(d, 230, max(top - 50, 540), f"{int(N_EV * u):,} people", INK, 32, "mm")
        if u > 0.95: tag(d, mx + 150, GY - mh + 20, f"Everest {EVEREST_M:,.0f} m", INK, 30, "mm")
    elif key == "iss":
        ground(d, 1400)
        # 400 km tall view: Everest is a bump of 8.8 km
        ppk = 800 / ISS_KM
        d.polygon([(560, 1400), (600, 1400 - EVEREST_M / 1000 * ppk), (640, 1400)], fill=ROCK)
        tag(d, 720, 1400 - 70, "Everest", INK, 26, "mm")
        u = smooth((el - 0.2) / 2.2)
        top = 1400 - ISS_KM * ppk * u
        tower(d, 300, 1400, top, 10)
        iss_icon(d, 680, 1400 - ISS_KM * ppk, 1.3)
        tag(d, 680, 1400 - ISS_KM * ppk + 80, f"space station · {ISS_KM:.0f} km", INK, 28, "mm")
        tag(d, 300, max(top - 50, 540), f"{int(N_ISS * u):,}", INK, 32, "mm")
    elif key == "moon":
        stars(d)
        ex, ey, er = 300, 1400, 60
        earth(d, ex, ey, er)
        mx, my, mr = 300, 600, 30
        u = smooth((el - 0.2) / 2.6)
        y_geo = ey - er - (ey - er - my) * GEO_KM / MOON_KM
        d.ellipse([ex - (ey - y_geo), y_geo, ex + (ey - y_geo), ey + (ey - y_geo)], outline=(120, 140, 200), width=2)
        dot(d, ex, y_geo, 8, (255, 220, 120))
        tag(d, ex + 240, y_geo, f"satellites · {N_GEO / 1e6:.1f} M people", INK, 26, "mm")
        moon(d, mx, my, mr)
        tag(d, mx + 200, my, f"Moon · {MOON_KM:,.0f} km", INK, 28, "mm")
        top = ey - er - (ey - er - my - mr) * u
        tower(d, ex, ey - er, top, 6)
        if u > 0.95:
            # how much of humanity that is: a bar of 100 people, under 3 coloured
            x0, y0 = 600, 700
            label(d, 800, y0 - 70, "of every 100 people:", (230, 235, 250), 28, "mm", "SemiBold")
            for j in range(100):
                cx, cy = x0 + (j % 10) * 40, y0 + (j // 10) * 40
                dot(d, cx, cy, 13, BALL if j < 3 else (150, 160, 190))
            label(d, 800, y0 + 430, f"only {SHARE:.1f} reach the Moon", BALL, 32, "mm", "ExtraBold")
    elif key == "all":
        stars(d)
        u = smooth((el - 0.2) / 3.0)
        # vertical: 36 Moon distances from the bottom (Earth) to the top
        ey, ytop = 1440, 560
        ppk = (ey - ytop) / TOWER
        earth(d, 200, ey + 10, 18)
        for j in range(1, int(MOONS) + 1):
            y = ey - j * MOON_KM * ppk
            d.line([(170, y), (230, y)], fill=(150, 160, 190), width=2)
            if j <= int(MOONS * u + 0.5): moon(d, 280, y, 8)
        top = ey - TOWER * ppk * u
        tower(d, 200, ey, top, 8)
        tag(d, 560, max(top, 600), f"{MOONS * u:.0f} × to the Moon", INK, 40, "mm")
        if u > 0.95: tag(d, 640, 1300, f"{POP / 1e9:.1f} billion people", BALL, 34, "mm")
    elif key == "sun":
        stars(d)
        u = smooth((el - 0.2) / 2.0)
        x0, x1, y = 90, 860, 960
        earth(d, x0, y, 20)
        dot(d, x1 + 180, y, 260, (255, 225, 120)); dot(d, x1 + 180, y, 230, SUNC)
        for x in range(x0 + 30, x1 - 60, 22): d.line([(x, y), (x + 10, y)], fill=(200, 210, 235), width=3)
        tw = (x1 - 60 - x0) * SUN_PCT / 100 * u
        d.rectangle([x0 + 22, y - 6, x0 + 22 + tw, y + 6], fill=TOWERC); dot(d, x0 + 22 + tw, y, 9, BALL)
        tag(d, x0 + 70, y - 70, "humanity", BALL, 30, "lm")
        tag(d, 560, y + 90, f"{AU_KM / 1e6:.1f} million km to the Sun", INK, 30, "mm")
        if el > 2.0:
            label(d, W / 2, 1230, "not even 1/10", (255, 255, 255), 70, "mm", "ExtraBold")

def hook_scene(d, el):
    ground(d)
    n = min(6, 1 + int(el * 3))
    stack(d, W / 2, GY, 120, n)
    if el > 1.5:
        a = smooth((el - 1.5) / 0.6)
        label(d, W / 2 + 230, 600, "× 8 billion", BALL, int(30 + 30 * a), "mm", "ExtraBold")

def outro_scene(d, el):
    ground(d)
    stack(d, 200, GY, 46, 4)
    moon(d, 870, GY - 120, 50)
    label(d, 870, GY + 60, f"× {MOONS:.0f}", INK, 40, "mm", "ExtraBold")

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

SPACE = {"everest": 0.0, "iss": 0.45, "moon": 1.0, "all": 1.0, "sun": 1.0}

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H_PX)); d = ImageDraw.Draw(im)
    sp = SPACE[STAGES[k][0]] if kind == "stage" else 0.0
    bg(d, sp)
    ink = INK if sp < 0.5 else LIGHT
    if kind == "hook":
        hook_scene(d, el)
        for j, part in enumerate(["everyone on Earth,", "head on head?"]):
            d.text((W / 2, 250 + j * 125), part, font=fit(d, part, "ExtraBold", 112, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, 500), "how high does the tower go?", font=font("SemiBold", 46), fill=GREY, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        sky = Image.new("RGB", (W, TOP - 8)); bg(ImageDraw.Draw(sky), sp); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=ink, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY if sp < 0.3 else (215, 222, 240))
        if el > 1.0: card(d, k)
    else:
        outro_scene(d, el)
        for j, part in enumerate([f"all of us: {MOONS:.0f} Moons", "Sun: not even 1/10", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 76, W - 80), fill=BALL if j == 1 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 1060], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate((f"feet on the head below: {PER:.3f} m each",
                               f"men {MEN_CM} cm, women {WOMEN_CM} cm (NCD-RisC 2016)",
                               "everyone at adult height, nobody squashed",
                               f"{POP / 1e9:.2f} bn people (UN WPP 2024, mid-2026)",
                               f"Moon {MOON_KM:,.0f} km (NASA) · Sun 1 au (IAU)",
                               "every number worked out two ways")):
            d.text((140, 590 + j * 56), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
        draw_subscribe(d, W, 1000, font)
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=ink, anchor="mm")
    d.text((W / 2, 1855), ASSUME, font=fit(d, ASSUME, "Medium", 28, W - 60), fill=(30, 40, 30) if kind != "stage" or sp < 0.5 else (200, 210, 230), anchor="mm")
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
        lead = 0.15 if key == "hook" else 0.3
        voice.append((p, t + lead))
        parts = [x for x in re.split(r"(?<=[.?:!])\s+", text) if x]
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        extra = {"s2": 0.5, "s3": 0.5, "s4": 0.8}.get(key, 0.3)   # time to see the numbers land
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
    FX = {"everest": ("wind", 0.3), "iss": ("wind", 0.3), "moon": ("wind", 0.3), "all": ("wind", 0.3), "sun": ("hit", 2.0)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_people_tower.mp4", FPS)
    srt(subs, f"{D}/whatif_people_tower.srt")
    print("total", round(total, 1))
