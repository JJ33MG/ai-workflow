"""What If 60 (24 Dec): "What if every heartbeat were one step?" A tight Short (at most 45 s).
Every beat is one walking step of 0.75 m. The heart beats about 100,000 times a day (American Heart Association; a
resting rate of 60-100 a minute is normal, NHLBI): 75 km a day, almost two marathons (42.195 km). A year: 27,400 km,
two thirds of the way around the Earth (40,075 km). At about 14 years old your heart has walked to the Moon
(384,400 km, NASA). A 70-year life: 2.56 billion beats (AHA: "more than 2.5 billion"), 1.9 million km, 48 times around
the Earth. The twist: that is five trips to the Moon, and you never stood up.
Not What If 19 (all the blood the heart pumps in a lifetime, litres): this one counts the beats as steps.
Every number two ways in physics_heartbeat_steps.py (AHA 100,000 a day | 70 a minute counted minute by minute; they
agree within 0.8%). The camera grows: a road with two marathon flags, an arc round the Earth, the walk to the Moon,
48 laps round the Earth, five trips to the Moon side by side, then you on a chair. Earlier answers stay as small chips
under the title; light sky and green; the red ball is the heart (and the walker it carries).
Test: hook=vraag; topic=lichaam; end=keuze; length=<=45 s
Ends with a choice for the viewer ("Heartbeats or breaths: which walk is longer?"), not answered on screen.
Hook (5 candidates, picked the first: shortest, an everyday body thing against a scale that needs the end):
  1 "What if every heartbeat were one step?"   <- picked (also the YouTube title)
  2 "Your heart beats 100,000 times a day. What if every beat was a step?"
  3 "How far would your heart walk in a lifetime?"
  4 "Turn every heartbeat into a step: where do you end up?"
  5 "Your heart never stops. What if it could walk?"
Run with the Kokoro venv: /tmp/claude-0/tts/bin/python ep60_heartbeat_steps.py"""
import json, math, os, re, subprocess, sys, urllib.request
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY, with_subscribe, draw_subscribe  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_heartbeat_steps import check, BEATS_DAY, RATE, LIFE_Y, STEP_M, EQUATOR_KM, MOON_KM, MARATHON_KM

M1, M2 = check()                         # both methods agree (asserts)
DAY, YEAR, YPCT, MYEARS = M1["day_km"], M1["year_km"], M1["year_pct"], M1["moon_years"]
BEATS, LIFE, EARTHS, MOONS = M1["beats"], M1["life_km"], M1["earths"], M1["moons"]

D = "/tmp/claude-0/whatif60"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
SPACE1, SPACE2, EARTHC, MOONC, ROAD, PATHC = (16, 22, 48), (40, 60, 110), (60, 130, 230), (205, 205, 210), (70, 72, 80), (255, 120, 80)
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area
YEAR_R = round(YEAR, -2)                 # 27,400 km

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("day", f"{DAY:.0f} km", "walked every single day",
     "A hundred thousand beats a day: seventy-five kilometres. Almost two marathons, every day.",
     ((f"{BEATS_DAY:,}", "beats a day"), (f"{DAY:.0f} km", "of steps")), f"almost 2 marathons ({MARATHON_KM} km each)", f"day: {DAY:.0f} km"),
    ("year", f"{YEAR_R:,.0f} km", "walked in one year",
     "One year: twenty-seven thousand kilometres. Two thirds of the way around the Earth.",
     ((f"{YEAR_R:,.0f} km", "a year"), (f"{EQUATOR_KM:,.0f} km", "around the Earth")), f"{YPCT:.0f}% of the way round", f"year: {YEAR_R / 1000:.1f}k km"),
    ("moon", f"age {MYEARS:.0f}", "your heart reaches the Moon",
     "Around your fourteenth birthday, your heart has walked to the Moon.",
     ((f"{MOON_KM:,.0f} km", "to the Moon"), (f"{MYEARS:.0f} years", "of heartbeats")), "a teenager's heart has done it", f"Moon: age {MYEARS:.0f}"),
    ("life", f"{LIFE / 1e6:.1f} million km", f"in a {LIFE_Y:.0f}-year life",
     "Seventy years, two and a half billion beats: one point nine million kilometres. Forty-eight times around the Earth.",
     ((f"{BEATS / 1e9:.2f} billion", "heartbeats"), (f"{EARTHS:.0f}×", "around the Earth")), "more than 2.5 billion beats (AHA)", f"life: {EARTHS:.0f}× Earth"),
    ("twist", f"{MOONS:.0f}×", "to the Moon",
     "That is five trips to the Moon. And you never stood up.",
     ((f"{LIFE / 1e6:.1f} M km", "walked"), (f"{MOON_KM:,.0f} km", "to the Moon")), "and you never stood up", None),
]
HOOK = "What if every heartbeat were one step?"
OUTRO = with_subscribe("Assumptions: seventy-five centimetre steps, a resting heart. Heartbeats or breaths: which walk is longer? Tell me.")
ASSUME = f"thought experiment · 1 beat = 1 step of {STEP_M} m · {BEATS_DAY:,} beats a day (AHA) · {LIFE_Y:.0f}-year life"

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

def heart(d, x, y, s, col=BALL):
    """A heart shape of width ~2s centred at (x, y)."""
    r = s * 0.52
    dot(d, x - r * 0.95, y - r * 0.3, r, col); dot(d, x + r * 0.95, y - r * 0.3, r, col)
    d.polygon([(x - s * 0.99, y - r * 0.05), (x + s * 0.99, y - r * 0.05), (x, y + s * 1.05)], fill=col)

def beat(t, bpm=72):
    """0..1 pulse, one beat every 60/bpm s."""
    ph = (t * bpm / 60) % 1.0
    return max(0.0, 1 - ph / 0.25) if ph < 0.25 else 0.0

def walker(d, x, yb, h, t, col=BLUE):
    """A walking person (feet at yb, height h) with the red heart on the chest; legs swing with the beat."""
    sw = math.sin(t * 2 * math.pi * 72 / 60 / 2) * h * 0.12
    w = max(2, int(h * 0.07))
    d.line([(x, yb - h * 0.47), (x - sw, yb)], fill=INK, width=w)
    d.line([(x, yb - h * 0.47), (x + sw, yb)], fill=INK, width=w)
    d.rounded_rectangle([x - h * 0.12, yb - h * 0.8, x + h * 0.12, yb - h * 0.44], radius=int(h * 0.05), fill=col)
    d.line([(x - h * 0.1, yb - h * 0.74), (x + sw * 0.8, yb - h * 0.5)], fill=col, width=w)
    d.line([(x + h * 0.1, yb - h * 0.74), (x - sw * 0.8, yb - h * 0.5)], fill=col, width=w)
    dot(d, x, yb - h * 0.9, h * 0.1, (240, 200, 165))
    heart(d, x + h * 0.02, yb - h * 0.66, h * 0.06 * (1 + 0.35 * beat(t)))

def sitter(d, x, yb, h, t):
    """You, sitting on a chair, the heart beating on your chest."""
    d.rectangle([x - h * 0.05, yb - h * 0.45, x + h * 0.4, yb - h * 0.4], fill=(150, 100, 60))           # seat
    d.rectangle([x + h * 0.33, yb - h * 0.95, x + h * 0.4, yb], fill=(150, 100, 60))                     # back
    d.rectangle([x - h * 0.05, yb - h * 0.42, x, yb], fill=(150, 100, 60))
    w = max(2, int(h * 0.07))
    d.line([(x + h * 0.25, yb - h * 0.47), (x - h * 0.08, yb - h * 0.47)], fill=INK, width=w)            # thighs
    d.line([(x - h * 0.08, yb - h * 0.47), (x - h * 0.08, yb)], fill=INK, width=w)                       # shins
    d.rounded_rectangle([x + h * 0.12, yb - h * 0.85, x + h * 0.32, yb - h * 0.45], radius=int(h * 0.05), fill=BLUE)
    dot(d, x + h * 0.22, yb - h * 0.95, h * 0.1, (240, 200, 165))
    heart(d, x + h * 0.2, yb - h * 0.7, h * 0.06 * (1 + 0.35 * beat(t)))

def moon(d, x, y, r):
    dot(d, x, y, r, MOONC)
    for dx, dy, rr in ((-0.3, -0.2, 0.18), (0.25, 0.1, 0.13), (-0.05, 0.35, 0.1), (0.35, -0.35, 0.08)):
        dot(d, x + dx * r, y + dy * r, rr * r, (175, 175, 182))

def earth(d, x, y, r):
    dot(d, x, y, r, EARTHC)
    d.ellipse([x - r * 0.5, y - r * 0.6, x + r * 0.1, y + r * 0.1], fill=(90, 170, 95))
    d.ellipse([x + r * 0.15, y + r * 0.05, x + r * 0.6, y + r * 0.55], fill=(90, 170, 95))

def arc_path(d, cx, cy, r, frac, w=12):
    """The walked distance as an arc round a circle, from the top, clockwise; returns the tip."""
    if frac <= 0: return cx, cy - r
    d.arc([cx - r, cy - r, cx + r, cy + r], -90, -90 + 360 * min(frac, 1), fill=PATHC, width=w)
    a = math.radians(-90 + 360 * min(frac, 1))
    return cx + r * math.cos(a), cy + r * math.sin(a)

def scene(d, k, el, t):
    key = STAGES[k][0]
    if key == "day":
        ground(d)
        x0, x1, ry = 80, 1000, GY + 60                        # road 0..90 km
        d.rectangle([0, ry - 22, W, ry + 22], fill=ROAD)
        for x in range(0, W, 60): d.line([(x, ry), (x + 30, ry)], fill=(235, 235, 240), width=4)
        kpx = (x1 - x0) / 90
        for j, km in enumerate((MARATHON_KM, 2 * MARATHON_KM)):
            fx = x0 + km * kpx
            d.line([(fx, ry - 22), (fx, GY - 260)], fill=INK, width=5)
            d.polygon([(fx, GY - 260), (fx + 70, GY - 235), (fx, GY - 210)], fill=(240, 170, 40))
            tag(d, fx, GY - 300, f"marathon {j + 1}", INK, 26, "mm")
        u = smooth((el - 0.2) / 3.0)
        wx = x0 + DAY * kpx * u
        d.rectangle([x0, ry - 6, wx, ry + 6], fill=PATHC)
        walker(d, wx, ry - 10, 170, t)
        tag(d, wx, ry - 230, f"{DAY * u:.0f} km", BALL, 34, "mm")
    elif key == "year":
        stars(d)
        cx, cy, r = 540, 960, 300
        earth(d, cx, cy, r - 30)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(120, 140, 200), width=3)
        u = smooth((el - 0.2) / 3.0)
        tx, ty = arc_path(d, cx, cy, r, YPCT / 100 * u)
        heart(d, tx, ty, 18 * (1 + 0.3 * beat(t)))
        tag(d, cx, cy - r - 60, f"equator {EQUATOR_KM:,.0f} km", INK, 28, "mm")
        tag(d, cx, cy + r + 70, f"{YEAR_R * u:,.0f} km", BALL, 34, "mm")
    elif key == "moon":
        stars(d)
        ex, ey, er = 540, 1400, 60
        mx, my, mr = 540, 620, 40
        earth(d, ex, ey, er); moon(d, mx, my, mr)
        tag(d, mx + 230, my, f"Moon · {MOON_KM:,.0f} km", INK, 28, "mm")
        for y in range(int(my + mr + 10), int(ey - er), 24): d.line([(ex, y), (ex, y + 10)], fill=(150, 160, 190), width=3)
        u = smooth((el - 0.2) / 2.8)
        hy = ey - er - (ey - er - my - mr) * u
        d.rectangle([ex - 5, hy, ex + 5, ey - er], fill=PATHC)
        heart(d, ex, hy, 18 * (1 + 0.3 * beat(t)))
        tag(d, ex - 230, max(hy, 700), f"age {MYEARS * u:.0f}", BALL, 40, "mm")
    elif key == "life":
        stars(d)
        cx, cy, r = 540, 960, 260
        earth(d, cx, cy, r - 40)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=PATHC, width=6)
        u = smooth((el - 0.2) / 4.0)
        laps = EARTHS * u
        tx, ty = arc_path(d, cx, cy, r + 20, laps % 1, 10)
        heart(d, tx, ty, 20 * (1 + 0.3 * beat(t)))
        tag(d, cx, cy + r + 90, f"{laps:.0f} × around the Earth", BALL, 38, "mm")
        tag(d, cx, cy - r - 70, f"{LIFE * u / 1e6:.2f} million km", INK, 32, "mm")
    elif key == "twist":
        stars(d)
        x0, x1 = 150, 900
        y0, dy = 640, 115
        for j in range(5):
            y = y0 + j * dy
            earth(d, x0, y, 26); moon(d, x1, y, 16)
            u = smooth((el - 0.1 - j * 0.35) / 0.5)
            if u > 0:
                d.rectangle([x0 + 30, y - 5, x0 + 30 + (x1 - x0 - 50) * u, y + 5], fill=PATHC)
                heart(d, x0 + 30 + (x1 - x0 - 50) * u, y, 14)
            if u >= 1: label(d, x1 + 70, y, f"{j + 1}", LIGHT, 34, "mm", "ExtraBold")
        if el > 2.0:
            sitter(d, 460, 1430, 230, t)
            label(d, 760, 1330, "never stood up", LIGHT, 40, "mm", "ExtraBold")

def hook_scene(d, el, t):
    ground(d)
    heart(d, W / 2, 820, 150 * (1 + 0.25 * beat(t)))
    n = min(8, int(el * 72 / 60) + 1)                         # one footprint per beat
    for j in range(n):
        x = 150 + j * 110; y = GY + 120 + (25 if j % 2 else -25)
        d.ellipse([x - 22, y - 13, x + 22, y + 13], fill=(60, 110, 55))
    if el > 1.2:
        a = smooth((el - 1.2) / 0.5)
        label(d, W / 2, 1150, "1 beat = 1 step", BALL, int(30 + 30 * a), "mm", "ExtraBold")

def outro_scene(d, el, t):
    ground(d)
    sitter(d, 160, GY + 200, 220, t)
    moon(d, 880, GY + 110, 55)
    label(d, 880, GY + 220, f"× {MOONS:.0f}", INK, 40, "mm", "ExtraBold")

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

SPACE = {"day": 0.0, "year": 1.0, "moon": 1.0, "life": 1.0, "twist": 1.0}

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
        hook_scene(d, el, t)
        for j, part in enumerate(["every heartbeat", "one step?"]):
            d.text((W / 2, 250 + j * 125), part, font=fit(d, part, "ExtraBold", 112, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, 500), "how far would you walk?", font=font("SemiBold", 46), fill=GREY, anchor="mm")
    elif kind == "stage":
        scene(d, k, el, t)
        sky = Image.new("RGB", (W, TOP - 8)); bg(ImageDraw.Draw(sky), sp); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=ink, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY if sp < 0.3 else (215, 222, 240))
        if el > 1.0: card(d, k)
    else:
        outro_scene(d, el, t)
        for j, part in enumerate([f"your heart: {MOONS:.0f}× to the Moon", "heartbeats or breaths:", "which walk is longer?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j == 0 else 80, W - 80), fill=BALL if j > 0 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 1060], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate((f"1 heartbeat = 1 walking step of {STEP_M} m",
                               f"{BEATS_DAY:,} beats a day (AHA); 60-100 a minute at rest",
                               f"a {LIFE_Y:.0f}-year life: {BEATS / 1e9:.2f} billion beats",
                               f"equator {EQUATOR_KM:,.0f} km (WGS84)",
                               f"Moon {MOON_KM:,.0f} km (NASA)",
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
        extra = {"hook": 0.5, "s2": 0.4, "s3": 0.5, "s4": 0.9}.get(key, 0.3)   # time to see the numbers land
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
    FX = {"day": ("wind", 0.3), "year": ("wind", 0.3), "moon": ("wind", 0.3), "life": ("wind", 0.3), "twist": ("hit", 2.0)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_heartbeat_steps.mp4", FPS)
    srt(subs, f"{D}/whatif_heartbeat_steps.srt")
    print("total", round(total, 1))
