"""What If 7 (9 Dec): "What if the Sun disappeared, right now?" The last sunlight still arrives for 8 min 19 s (and
gravity, which also travels at the speed of light, keeps Earth circling for those minutes); then Earth flies off in a
straight line at 29.8 km/s, and the land cools: 13 C after a day, 3 C after a week, -21 C after a month, -92 C after a
year; in the end only Earth's own inner heat is left, about -237 C, and the air itself freezes. Every number computed
two ways in physics_sun.py (light time two ways, speed two ways, the cooling as a finite-difference ground model and as
a Duhamel half-space integral). Values: NASA Earth and Sun fact sheets, IAU 2012 au, NIST (c, sigma), Davies & Davies
2010 (47 TW), ESA Gaia (Proxima 4.2465 ly), WMO (-89.2 C, Vostok).
Top half: the solar system seen from above, to scale, the camera following Earth's trip (earlier stops stay as small
marks). Bottom half: a landscape that goes dark and freezes, with a thermometer keeping the earlier readings."""
import math, os, random, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from physics_sun import AU, light_time, speed, cool_fd, final_T, PROXIMA_LY, LY
D = "/tmp/claude-0/whatif7"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
def font(w, s): return ImageFont.truetype(F.format(w), s)
SKY1, SKY2, SPACE, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (14, 18, 40), (96, 170, 90), (20, 24, 40), (255, 90, 60)
NIGHT1, NIGHT2, FROST, LIGHT, RING, SUN = (12, 16, 38), (34, 42, 78), (226, 236, 246), (235, 240, 250), (90, 110, 160), (255, 205, 60)
VOICE = ("am_michael", 1.15)
SPLIT, HORIZON = 1010, 1480          # space above SPLIT, landscape sky down to HORIZON, then the ground
MCX, MCY = 540, 700                  # centre of the map view on screen
LT, V = light_time(), speed()
DAY = 86400.0
COOL = cool_fd([1, 7, 30, 365])
TC = {k: v - 273.15 for k, v in COOL.items()}; T_END = final_T() - 273.15

# (key, big label, small label, narration, card value, card comparison, temperature after the stage or None)
STAGES = [
    ("light", "8 min 19 s", "the last light is on its way",
     "At first, nothing happens. The last sunlight is still on its way, for eight minutes and nineteen seconds.",
     "8 min 19 s", "150 million km at the speed of light", None),
    ("gravity", "8 min 19 s", "gravity is that slow too",
     "Gravity travels at the speed of light too. So for those eight minutes, Earth keeps circling. Around nothing.",
     "still circling", "Earth orbits an empty spot", None),
    ("fly", "29.8 km/s", "then: a straight line",
     "Then it goes dark, and Earth flies off in a straight line, at twenty-nine point eight kilometres a second. Paris to New York in about three minutes.",
     "107,000 km/h", "Paris → New York in 3 min 16 s", None),
    ("day", "Day 1", "2.6 million km away",
     "After one day, two point six million kilometres. The Moon comes with us. Inland, still thirteen degrees: the ground holds its heat.",
     f"{TC[1]:.0f} °C", "the Moon comes along", TC[1]),
    ("month", "1 month", "77 million km away",
     "After a week, three degrees. After a month, minus twenty-one. Colder than your freezer.",
     f"{TC[30]:.0f} °C".replace("-", "−"), "colder than a freezer (−18 °C)", TC[30]),
    ("year", "1 year", "940 million km away",
     "After a year, minus ninety-two. Colder than the coldest air ever measured on Earth. And we've passed Jupiter's orbit.",
     f"{TC[365]:.0f} °C".replace("-", "−"), "record cold: −89.2 °C (Vostok)", TC[365]),
    ("end", "43,000 years", "as far as the nearest star",
     "In forty-three thousand years, we'd be as far as the nearest star. And the ground ends near minus two hundred and thirty-seven. So cold, the air itself freezes, and falls as snow.",
     f"{T_END:.0f} °C".replace("-", "−"), "the air itself freezes", T_END),
]
HOOK = "What if the Sun disappeared, right now?"
OUTRO = "Assumptions: inland, today's greenhouse effect, heat from the ground. Which what if next?"
ASSUME = "inland · greenhouse as today · heat from the ground · no oceans"
KI = {s[0]: i for i, s in enumerate(STAGES)}

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def lerp_log(a, b, u): return math.exp(math.log(a) * (1 - u) + math.log(b) * u)

# camera per stage: (centre x, centre y in metres, world width across 1000 px); Sun at the origin, Earth starts at (AU, 0)
# and flies towards +y (up on screen)
CAM_A = (0.0, 0.0, 3.1 * AU)
CAMS = {"hook": CAM_A, "light": CAM_A, "gravity": CAM_A, "fly": CAM_A,
        "day": (AU, 1.3e9, 6.2e9), "month": (0.55 * AU, 0.3 * AU, 3.1 * AU), "year": (0.0, 3.0 * AU, 15.5 * AU),
        "end": (0.0, 1.9 * PROXIMA_LY * LY / 4.2465, 12.5 * LY)}
# Earth's time since the light ran out (s) at the end of each stage
TE = {"hook": 0, "light": 0, "gravity": 0, "fly": 0.3 * DAY, "day": DAY, "month": 30 * DAY, "year": 365.25 * DAY,
      "end": PROXIMA_LY * LY / V}
ORDER = ["hook", "light", "gravity", "fly", "day", "month", "year", "end"]

def stars(seed, n, y0, y1):
    rnd = random.Random(seed); return [(rnd.randrange(W), rnd.randrange(y0, y1), rnd.choice((1, 1, 2, 2, 3)), rnd.randrange(120, 230)) for _ in range(n)]
MAPSTARS = stars(3, 150, 0, SPLIT); SKYSTARS = stars(5, 70, SPLIT, HORIZON - 30)
FLAKES = [(random.Random(i).uniform(0, W), random.Random(i + 999).uniform(0, 1), random.Random(i + 7).uniform(2, 5)) for i in range(120)]

def cam_at(k_name, el, seglen):
    """Camera eases from the previous stage's camera to this one (log for the width)."""
    i = ORDER.index(k_name); prev = CAMS[ORDER[max(0, i - 1)]]; cur = CAMS[k_name]
    u = smooth(el / 1.4); span = lerp_log(prev[2], cur[2], u)
    w = (span - prev[2]) / (cur[2] - prev[2]) if cur[2] != prev[2] else u  # centre follows the zoom, so Earth stays in view
    return lerp(prev[0], cur[0], w), lerp(prev[1], cur[1], w), span

def earth_t(k_name, el, seglen):
    i = ORDER.index(k_name); a = TE[ORDER[max(0, i - 1)]]; b = TE[k_name]
    u = smooth((el - 0.3) / max(1.0, seglen * 0.75))
    return lerp_log(max(a, 60.0), b, u) if b > 0 and a > 0 else lerp(a, b, u)

def tau_at(k_name, el, seglen):
    """Time since the Sun vanished, during the first two stages (the light front)."""
    if k_name == "hook": return 0.0
    if k_name == "light": return 0.48 * LT * smooth(el / max(1, seglen - 0.2))
    if k_name == "gravity": return lerp(0.48 * LT, LT, smooth(el / max(1, seglen - 0.3)))
    return 1e9

def space_map(k_name, el, seglen):
    im = Image.new("RGBA", (W, SPLIT), SPACE + (255,)); d = ImageDraw.Draw(im)
    for x, y, s_, c in MAPSTARS: d.ellipse([x - s_ / 2, y - s_ / 2, x + s_ / 2, y + s_ / 2], fill=(c, c, min(255, c + 20)))
    cx, cy, span = cam_at(k_name, el, seglen); s = 1000 / span
    def P(x, y): return MCX + (x - cx) * s, MCY - (y - cy) * s
    tau = tau_at(k_name, el, seglen)
    sx, sy = P(0, 0)
    if k_name == "hook" and el < 1.6:  # the Sun, still there
        d.ellipse([sx - 34, sy - 34, sx + 34, sy + 34], fill=SUN)
    elif tau < 2 * LT:  # sunlight still travelling outwards: glow outside a dark sphere of radius c*tau
        glow = Image.new("RGBA", (W, SPLIT), (255, 205, 60, 34)); gd = ImageDraw.Draw(glow)
        r = 299_792_458.0 * tau * s
        gd.ellipse([sx - r, sy - r, sx + r, sy + r], fill=(0, 0, 0, 0))
        im.alpha_composite(glow); d = ImageDraw.Draw(im)
        if r > 4: d.ellipse([sx - r, sy - r, sx + r, sy + r], outline=SUN, width=3)
        if 130 < r < 280:
            d.text((sx - r * 0.72 - 10, sy + r * 0.72 + 10), "the last sunlight", font=font("SemiBold", 30), fill=SUN, anchor="rt")
    # the planets' orbits for scale
    for rr, lab, ang in ((AU, "Earth's orbit", 128), (1.524 * AU, "Mars", 215), (5.204 * AU, "Jupiter's orbit", 200)):
        r = rr * s
        if 25 < r < 2600:
            d.ellipse([sx - r, sy - r, sx + r, sy + r], outline=RING, width=2)
            a = math.radians(ang); tx, ty = sx + r * math.cos(a), sy - r * math.sin(a)
            if r > 120 and 380 < ty < SPLIT - 30 and 0 < tx < W: d.text((tx, ty + 6), lab, font=font("SemiBold", 28), fill=(160, 175, 215), anchor="mt")
    if not (k_name == "hook" and el < 1.6):
        d.ellipse([sx - 34, sy - 34, sx + 34, sy + 34], outline=(200, 170, 90), width=2)
        if span < 5 * AU: d.text((sx, sy + 46), "the Sun was here", font=font("SemiBold", 28), fill=(220, 200, 140), anchor="mt")
        elif span < 30 * AU: d.text((sx - 44, sy), "Sun was here", font=font("SemiBold", 26), fill=(220, 200, 140), anchor="rm")
        else:
            d.ellipse([sx - 5, sy - 5, sx + 5, sy + 5], fill=(220, 200, 140)); d.text((sx - 14, sy), "the solar system", font=font("SemiBold", 28), fill=(220, 200, 140), anchor="rm")
    # Earth: on its orbit until the light and gravity run out, then a straight line
    te = earth_t(k_name, el, seglen) if ORDER.index(k_name) >= ORDER.index("fly") else 0.0
    w0 = 2 * math.pi / (365.256 * DAY)
    if ORDER.index(k_name) < ORDER.index("fly"):
        a = w0 * min(tau, LT) * 600  # shown 600x faster so the circling is visible
        ex, ey = AU * math.cos(a), AU * math.sin(a)
    else:
        ex, ey = AU, V * te
        x0, y0 = P(AU, 0); x1, y1 = P(ex, ey)
        d.line([(x0, y0), (x1, y1)], fill=BALL, width=4)
        # dashed straight line ahead
        if k_name == "fly":
            for j in range(12):
                p0, p1 = P(AU, ey + j * 0.08 * AU), P(AU, ey + (j + 0.5) * 0.08 * AU)
                d.line([p0, p1], fill=(220, 120, 110), width=3)
        for nm, tm in (("day 1", DAY), ("1 week", 7 * DAY), ("1 month", 30 * DAY), ("1 year", 365.25 * DAY)):  # earlier stops, small
            if te >= tm * 0.999 and k_name not in ("day",):
                mx, my = P(AU, V * tm)
                if 0 < my < SPLIT and abs(my - y1) > 40 and abs(my - y0) > 30 and (nm != "1 week" or k_name == "month"):
                    d.ellipse([mx - 6, my - 6, mx + 6, my + 6], fill=(220, 120, 110))
                    if span < 40 * AU: d.text((mx + 14, my), nm, font=font("SemiBold", 28), fill=(220, 160, 150), anchor="lm")
    x, y = P(ex, ey)
    if k_name == "end" and PROXIMA_LY * LY * s < 3000:  # the nearest star's distance, as an arc (once it fits)
        r = PROXIMA_LY * LY * s
        d.arc([sx - r, sy - r, sx + r, sy + r], 40, 140, fill=(255, 230, 160), width=2)
        px, py = sx + r * math.cos(math.radians(118)), sy - r * math.sin(math.radians(118))
        d.ellipse([px - 7, py - 7, px + 7, py + 7], fill=(255, 230, 160))
        d.text((px - 16, py + 4), "Proxima Centauri", font=font("SemiBold", 28), fill=(255, 230, 160), anchor="rt")
        d.text((sx + r * math.cos(math.radians(62)) + 12, sy - r * math.sin(math.radians(62)) + 10), "4.2 light years", font=font("SemiBold", 28), fill=(255, 230, 160), anchor="lt")
    # Moon's orbit around Earth, when the camera is close enough
    rm = 3.844e8 * s
    if rm > 14:
        d.ellipse([x - rm, y - rm, x + rm, y + rm], outline=(150, 150, 170), width=2)
        ma = math.radians(140 + te / 86400 * 13.2)
        mx, my = x + rm * math.cos(ma), y - rm * math.sin(ma)
        d.ellipse([mx - 9, my - 9, mx + 9, my + 9], fill=(226, 226, 214))
        d.text((mx - 14, my), "Moon", font=font("SemiBold", 30), fill=LIGHT, anchor="rm")
    re_ = max(14, 6.371e6 * s)
    d.ellipse([x - re_, y - re_, x + re_, y + re_], fill=GROUND, outline=INK, width=2)
    d.text((x + re_ + 12, y), "Earth", font=font("Bold", 34), fill=LIGHT, anchor="lm")
    if k_name in ("light", "gravity"):  # the clock since the Sun vanished
        m_, s_ = divmod(int(min(tau, LT)), 60)
        d.text((W / 2, 975), f"+{m_}:{s_:02d} after the Sun vanished", font=font("SemiBold", 38), fill=LIGHT, anchor="mm")
    return im.convert("RGB")

def landscape(d, dark, temp, snow_t, show_sun):
    """Bottom half: sky going from day to night, ground freezing; a thermometer with the earlier readings."""
    for y in range(SPLIT, HORIZON, 2):
        a = (y - SPLIT) / (HORIZON - SPLIT)
        day = [SKY1[c] * (1 - a) + SKY2[c] * a for c in range(3)]; ngt = [NIGHT1[c] * (1 - a) + NIGHT2[c] * a for c in range(3)]
        d.rectangle([0, y, W, y + 2], fill=tuple(int(day[c] * (1 - dark) + ngt[c] * dark) for c in range(3)))
    if dark > 0.5:
        for x, y, s_, c in SKYSTARS:
            if x < 820: c2 = int(c * (dark - 0.5) * 2); d.ellipse([x - s_ / 2, y - s_ / 2, x + s_ / 2, y + s_ / 2], fill=(c2, c2, min(255, c2 + 20)))
    if show_sun > 0:
        r = 62; col = tuple(int(lerp(NIGHT2[c], SUN[c], show_sun)) for c in range(3))
        d.ellipse([300 - r, 1170 - r, 300 + r, 1170 + r], fill=col)
    frost = smooth((10 - (temp if temp is not None else 15)) / 35)
    gcol = tuple(int(GROUND[c] * (1 - frost) + FROST[c] * frost) for c in range(3))
    gcol = tuple(int(c * (1 - 0.45 * dark)) for c in gcol)
    d.rectangle([0, HORIZON, W, H], fill=gcol)
    # a tree, a house and a person on the horizon, for scale
    tk = (60, 45, 35) if dark < 0.5 else (30, 30, 40)
    d.rectangle([128, HORIZON - 70, 142, HORIZON], fill=tk)
    leaf = tuple(int(lerp(c1, c2, frost)) for c1, c2 in zip((60, 130, 60), (215, 228, 240)))
    leaf = tuple(int(c * (1 - 0.4 * dark)) for c in leaf)
    d.ellipse([90, HORIZON - 170, 180, HORIZON - 60], fill=leaf)
    hx = 520; d.rectangle([hx, HORIZON - 90, hx + 120, HORIZON], fill=(235, 225, 210) if dark < 0.5 else (70, 72, 90))
    d.polygon([(hx - 14, HORIZON - 90), (hx + 60, HORIZON - 150), (hx + 134, HORIZON - 90)], fill=BALL if dark < 0.5 else (120, 60, 60))
    win = (255, 220, 120) if dark > 0.5 else (120, 160, 200)
    d.rectangle([hx + 20, HORIZON - 65, hx + 48, HORIZON - 37], fill=win); d.rectangle([hx + 72, HORIZON - 65, hx + 100, HORIZON - 37], fill=win)
    px = 380; pc = INK if dark < 0.5 else (150, 160, 190)
    d.ellipse([px - 10, HORIZON - 72, px + 10, HORIZON - 52], fill=pc); d.line([(px, HORIZON - 52), (px, HORIZON - 20)], fill=pc, width=6)
    d.line([(px, HORIZON - 20), (px - 9, HORIZON)], fill=pc, width=5); d.line([(px, HORIZON - 20), (px + 9, HORIZON)], fill=pc, width=5)
    d.line([(px - 14, HORIZON - 44), (px + 14, HORIZON - 44)], fill=pc, width=5)
    if snow_t > 0:
        for (fx, fy, fs) in FLAKES:
            y = SPLIT + ((fy * (HORIZON - SPLIT) + snow_t * 60 * fs) % (HORIZON - SPLIT + 400))
            if y < HORIZON + 380: d.ellipse([fx - fs, y - fs, fx + fs, y + fs], fill=(245, 248, 255))
    thermometer(d, temp)

TMIN, TMAX = -250.0, 25.0
TY0, TY1, TX = 1120, 1405, 935
def ty(t): return TY1 - (t - TMIN) / (TMAX - TMIN) * (TY1 - TY0)
READINGS = [("day 1", TC[1]), ("1 week", TC[7]), ("1 month", TC[30]), ("1 year", TC[365])]
def thermometer(d, temp):
    d.rounded_rectangle([TX - 205, TY0 - 85, TX + 125, TY1 + 80], radius=26, fill=(250, 250, 252))
    d.rounded_rectangle([TX - 20, TY0 - 20, TX + 20, TY1 + 10], radius=20, fill=(250, 250, 252), outline=INK, width=3)
    d.ellipse([TX - 36, TY1 - 6, TX + 36, TY1 + 66], fill=BALL, outline=INK, width=3)
    t = 15.0 if temp is None else temp
    d.rectangle([TX - 9, ty(t), TX + 9, TY1 + 20], fill=BALL)
    for v in (0, -100, -200):
        d.line([(TX + 22, ty(v)), (TX + 36, ty(v))], fill=INK, width=3)
        d.text((TX + 42, ty(v)), f"{v}°".replace("-", "−"), font=font("SemiBold", 26), fill=INK, anchor="lm")
    d.text((TX - 40, TY0 - 50), f"{t:.0f} °C".replace("-", "−"), font=font("ExtraBold", 40), fill=INK, anchor="mm")
    shown = [(nm, v) for nm, v in READINGS if t <= v + 0.5]  # earlier readings, small
    last_y = -99
    for nm, v in shown:
        y = max(ty(v), last_y + 28); last_y = y
        d.line([(TX - 34, ty(v)), (TX - 22, ty(v))], fill=BALL, width=3)
        d.text((TX - 40, y), f"{nm}: {v:.0f}°".replace("-", "−"), font=font("SemiBold", 24), fill=(90, 95, 110), anchor="rm")

def card(d, k):
    _, _, _, _, val, cmp_, _ = STAGES[k]
    d.rounded_rectangle([90, 1520, W - 90, 1760], radius=40, fill=(255, 255, 255))
    d.text((W / 2, 1600), val, font=font("ExtraBold", 92), fill=BALL, anchor="mm")
    d.text((W / 2, 1700), cmp_, font=font("SemiBold", 42), fill=INK, anchor="mm")

def temp_at(k, el, seglen):
    """Temperature shown: eases from the previous stage's reading to this stage's during the stage."""
    prev = 15.0
    for j in range(k):
        if STAGES[j][6] is not None: prev = STAGES[j][6]
    cur = STAGES[k][6]
    return prev if cur is None else lerp(prev, cur, smooth((el - 0.6) / max(1, seglen * 0.6)))

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]; seglen = seg[1] - seg[0]
    name = "hook" if kind == "hook" else "end" if kind == "outro" else STAGES[k][0]
    if kind == "outro": el, seglen = 99, 99
    im = Image.new("RGB", (W, H)); im.paste(space_map(name, el, seglen), (0, 0)); d = ImageDraw.Draw(im)
    if kind == "hook":
        landscape(d, 0, 15, 0, 1 - smooth((el - 1.4) / 0.4))
        for j, part in enumerate(["the Sun", "disappeared,", "right now?"]):
            d.text((W / 2, 235 + j * 120), part, font=font("ExtraBold", 104), fill=LIGHT if j != 1 else BALL, anchor="mm")
    elif kind == "stage":
        key = STAGES[k][0]
        dark = 0.0 if key == "light" else smooth((el - seglen + 1.0) / 0.8) if key == "gravity" else 1.0
        sun = 1.0 if key in ("light", "gravity") and dark < 0.5 else 0.0
        tk = temp_at(k, el, seglen)
        landscape(d, dark, tk, el if key == "end" and tk < -200 else 0, sun)  # snow only once the air can freeze
        d.text((W / 2, 235), STAGES[k][1], font=font("ExtraBold", 112), fill=LIGHT, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=font("SemiBold", 46), fill=BALL, anchor="mm")
        if el > 1.3: card(d, k)
    else:
        landscape(d, 1.0, T_END, t, 0)
        d.rounded_rectangle([90, 1505, W - 90, 1775], radius=40, fill=(255, 255, 255))
        for y, part, sz, col in ((1560, "only Earth's own heat left", 42, INK), (1640, f"{T_END:.0f} °C".replace("-", "−"), 90, BALL), (1725, "Which what if next?", 50, INK)):
            d.text((W / 2, y), part, font=font("ExtraBold", sz), fill=col, anchor="mm")
        d.text((W / 2, 235), "The air", font=font("ExtraBold", 112), fill=LIGHT, anchor="mm")
        d.text((W / 2, 335), "freezes and falls as snow", font=font("SemiBold", 46), fill=BALL, anchor="mm")
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=LIGHT, anchor="mm")
    d.text((W / 2, 1862), ASSUME, font=font("Medium", 28), fill=(30, 50, 30), anchor="mm")
    im.save(f"{D}/f/{i:05d}.jpg", quality=90)

def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))

def srt(lines_at, path):
    def ts(x):
        ms = int(round(x * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    open(path, "w").write("\n".join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{txt}\n" for i, (a, b, txt) in enumerate(lines_at)))

if __name__ == "__main__":
    os.makedirs(f"{D}/f", exist_ok=True)
    if not os.environ.get("KEEP"): [os.remove(f"{D}/f/{f}") for f in os.listdir(f"{D}/f")]  # KEEP=1: only draw missing frames
    lines = [("hook", HOOK)] + [(f"s{i}", st[3]) for i, st in enumerate(STAGES)] + [("outro", OUTRO)]
    t = 0.0; plan = []; voice = []; subs = []
    for key, text in lines:
        p = f"{D}/{key}.mp3"
        if not os.path.exists(p): say(text, VOICE[0], p, speed=VOICE[1])
        L = dur(p); start = t
        lead = 0.15 if key == "hook" else 0.5
        voice.append((p, t + lead))
        parts = [x for x in re.split(r"(?<=[.?:])\s+", text) if x]
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        t += L + lead + (1.0 if key == "s1" else 0.35)  # a beat for the darkness
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    with Pool(4) as pool: list(pool.imap_unordered(frame, todo, chunksize=8))
    ins, flt = [], []
    for j, (p, at) in enumerate(voice):
        ins += ["-i", p]; flt.append(f"[{j}:a]adelay={int(at*1000)}|{int(at*1000)}[v{j}]")
    n = len(voice); ws = []
    SFX = "/home/user/ai-workflow/productions/blackbox/sfx/sfx_{}.mp3"
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        fx = [("wind", s_ + 0.1, 0.3, 1.3), ("chime", s_ + 1.3, 0.35, 1.4)]  # a whoosh as the camera moves, a chime for the number
        if STAGES[k][0] == "gravity": fx.append(("hit", e - 1.0, 0.5, 2.5))   # the lights go out
        if STAGES[k][0] == "end": fx.append(("wind", s_ + 2.0, 0.45, 6.0))    # the cold wind with the snow
        for name, at, vol, ln in fx:
            ins += ["-i", SFX.format(name)]
            flt.append(f"[{n + len(ws)}:a]atrim=0:{ln},afade=t=out:st={ln - 0.3}:d=0.3,volume={vol},adelay={int(at*1000)}|{int(at*1000)}[w{len(ws)}]"); ws.append(1)
    ins += ["-i", f"{D}/music.mp3"]; mi = n + len(ws)
    flt.append(f"[{mi}:a]aloop=loop=-1:size=2e9,atrim=0:{total:.2f},volume=0.12,afade=t=out:st={total-1.5:.2f}:d=1.5[m]")
    flt.append("".join(f"[v{j}]" for j in range(n)) + "".join(f"[w{j}]" for j in range(len(ws))) + f"[m]amix=inputs={n + len(ws) + 1}:normalize=0,atrim=0:{total:.2f},loudnorm=I=-14:TP=-1.5[a]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", ";".join(flt), "-map", "[a]", f"{D}/audio.wav"], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{D}/f/%05d.jpg", "-i", f"{D}/audio.wav", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-shortest", f"{D}/whatif_sun.mp4"], check=True)
    srt(subs, f"{D}/whatif_sun.srt")
    print("total", round(total, 1))
