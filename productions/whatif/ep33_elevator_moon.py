"""What If 33 (17 Dec): "What if you took an elevator to the Moon?" The Moon is 384,400 km away (NASA mean distance,
centre to centre); from the ground to its surface the cable is 376,292 km. The world's fastest elevator (Hitachi, Guangzhou
CTF Finance Centre, GUINNESS WORLD RECORDS) rides at 1,260 m/min = 75.6 km/h = 21 m/s. Non-stop: Everest's top after 7 min,
space (100 km, Karman line) after 1 h 19 min, the Space Station (~400 km, NASA) after 5 h 17 min, where a 70 kg rider still
weighs 62 kg; GPS satellites (20,200 km, GPS.gov) after 11 days (4.0 kg on the scale); the Moon after 207 days, the same
3-minute song 99,500 times (Apollo 11 landed after 4 days). Twist: you arrive upside down. At 346,000 km from Earth's centre,
90% of the ride (day 187), the Earth's pull and the Moon's cancel and you float; after that the Moon pulls harder and the
ceiling becomes the floor (on the Moon 70 kg weighs 11.6 kg).
Every number computed two ways in physics_elevator.py. The camera grows (a tower, Everest, space, the ISS, GPS orbits, the
Earth and the Moon to scale); earlier answers stay as small chips under the title; light sky, green ground, the red cabin is
the ball."""
import math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_elevator import (D as D_MOON, R_E, R_M, RIDE, EVEREST, SPACE, ISS, GPS, GEO, V_KMH, t_h, weight, balance_b,
                              SONG_MIN)
D = "/tmp/claude-0/whatif33"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, SPACE_C, OCEAN, LAND = (90, 95, 110), (250, 250, 252), (22, 30, 72), (60, 130, 220), (96, 170, 90)
MOON, PANEL, GLASS, ROCK, SNOW = (200, 200, 210), (28, 34, 58), (150, 185, 215), (130, 120, 110), (245, 248, 252)
VOICE = ("am_michael", 1.15)
TOP = 480                                    # the top of the drawing area (the title sits above it)

DAYS = t_h(RIDE) / 24                         # 207.4
BAL = balance_b(); BAL_ALT = BAL - R_E; BAL_DAY = t_h(BAL_ALT) / 24
SONGS = t_h(RIDE) * 60 / SONG_MIN
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("far", "384,400 km", "from the Earth to the Moon",
     "The Moon is three hundred eighty-four thousand kilometres away. The fastest elevator on Earth does seventy-five kilometres an hour.",
     (("384,400 km", "Earth → Moon (NASA)"), ("75.6 km/h", "fastest lift (Hitachi)")), "21 m/s: 95 floors in 42 seconds", "75.6 km/h"),
    ("space", "1 h 19 min", "to space, 100 km up",
     "Seven minutes in, you pass the top of Everest. After an hour and nineteen minutes, you're in space.",
     (("7 min", "past Everest, 8,849 m"), ("1 h 19 min", "space (Kármán line)")), "shorter than a football match", "space: 1 h 19"),
    ("iss", "5 h 17 min", "the Space Station, 400 km up",
     "After five hours, you pass the Space Station. Astronauts float there, but you still weigh almost ninety percent.",
     (("400 km", "ISS orbit (NASA)"), (f"{weight(ISS):.0f} kg", "a 70 kg rider")), "astronauts float because they fall round the Earth", "ISS: 5 h 17"),
    ("gps", "11 days", "GPS satellites, 20,200 km up",
     "Eleven days in, you reach the GPS satellites. On a bathroom scale, your seventy kilos now weigh four.",
     (("20,200 km", "GPS orbit (GPS.gov)"), (f"{weight(GPS):.1f} kg", "a 70 kg rider")), "geostationary, 35,786 km: day 20", "GPS: 11 days"),
    ("time", "207 days", "to the Moon, non-stop",
     "The whole ride: two hundred and seven days. Seven months in a lift, with the same three-minute song, a hundred thousand times.",
     ((f"{t_h(RIDE):,.0f} hours", "in the lift"), (f"× {round(SONGS, -2):,.0f}", "a 3-minute song")), "Apollo 11 landed after 4 days (NASA)", "207 days"),
    ("flip", "Upside down.", "you'd arrive on the ceiling",
     "The twist: you'd arrive upside down. Ninety percent of the way, the Earth's pull and the Moon's cancel, and you float. "
     "Then the Moon wins: the ceiling becomes the floor.",
     ((f"{round(BAL, -3):,.0f} km", "pulls cancel (from Earth's centre)"), (f"day {BAL_DAY:.0f}", "you float")), "on the Moon, 70 kg weighs 11.6 kg", None),
]
HOOK = "What if you took an elevator to the Moon? The fastest one on Earth."
OUTRO = "Assumptions: a cable that holds, and a lift that never stops. Which what if next?"
ASSUME = "thought experiment · a cable that holds · 75.6 km/h non-stop · Earth and Moon held still"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)
def mix_col(a, b, u): u = min(1, max(0, u)); return tuple(int(a[c] * (1 - u) + b[c] * u) for c in range(3))

def bg(d):
    for y in range(0, H_PX, 4):
        d.rectangle([0, y, W, y + 4], fill=mix_col(SKY1, SKY2, y / H_PX))
def space_bg(d, y0=TOP - 30, y1=1480, dark=1.0):
    for y in range(y0, y1, 4):
        sky = mix_col(SKY1, SKY2, y / H_PX)
        d.rectangle([0, y, W, y + 4], fill=mix_col(sky, mix_col(SPACE_C, (50, 64, 120), (y - y0) / (y1 - y0)), dark))
    if dark > 0.5:
        for j in range(46): dot(d, (j * 397 + 31) % W, y0 + 20 + (j * 241) % (y1 - y0 - 40), 2, mix_col(SPACE_C, (230, 235, 255), dark))
def dot(d, x, y, r, col): d.ellipse([x - r, y - r, x + r, y + r], fill=col)
def label(d, x, y, txt, col, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)
def tag(d, x, y, txt, col=INK, size=30, anchor="mm"):
    tw = d.textlength(txt, font=font("Bold", size))
    ax = {"mm": x - tw / 2, "lm": x, "rm": x - tw}[anchor]
    ax = min(max(ax, 24), W - 24 - tw)                         # never off-screen
    d.rounded_rectangle([ax - 12, y - size * 0.75, ax + tw + 12, y + size * 0.75], radius=12, fill=(255, 255, 255))
    d.text((ax, y), txt, font=font("Bold", size), fill=col, anchor="lm")
def dashed(d, x0, y0, x1, y1, col, width=4, dash=18):
    L = math.hypot(x1 - x0, y1 - y0); n = max(1, int(L / (dash * 1.8)))
    for j in range(n):
        a, b = j / n, min(1, (j + 0.55) / n)
        d.line([(lerp(x0, x1, a), lerp(y0, y1, a)), (lerp(x0, x1, b), lerp(y0, y1, b))], fill=col, width=width)

# ---------- drawings ----------
def cabin(d, x, y, s=1.0, cable=True):
    """The red elevator cabin (the What If ball), centred on (x, y): a box with a window and the door split."""
    w, h = 64 * s, 84 * s
    if cable: d.line([(x, y - h / 2 - 2000), (x, y - h / 2)], fill=(60, 64, 80), width=max(2, int(4 * s)))   # the cable above it
    d.rounded_rectangle([x - w / 2, y - h / 2, x + w / 2, y + h / 2], radius=max(3, int(10 * s)), fill=BALL)
    d.rounded_rectangle([x - w * 0.36, y - h * 0.36, x + w * 0.36, y - h * 0.02], radius=max(2, int(6 * s)), fill=(255, 225, 215))
    d.line([(x, y + h * 0.04), (x, y + h * 0.46)], fill=(190, 50, 35), width=max(1, int(3 * s)))
def tower(d, x, ybase, h, w):
    d.rectangle([x - w / 2, ybase - h, x + w / 2, ybase], fill=GLASS)
    if w > 14:
        for yy in range(int(ybase - h + 8), int(ybase), 14): d.line([(x - w / 2 + 3, yy), (x + w / 2 - 3, yy)], fill=(120, 160, 195), width=2)
    d.polygon([(x - w / 2, ybase - h), (x + w / 2, ybase - h), (x, ybase - h - w * 0.6)], fill=(120, 160, 195))
def mountain(d, x, ybase, h):
    hw = max(10, h * 1.6)
    d.polygon([(x - hw, ybase), (x, ybase - h), (x + hw, ybase)], fill=ROCK)
    if h > 24: d.polygon([(x - hw * 0.25, ybase - h * 0.75), (x, ybase - h), (x + hw * 0.25, ybase - h * 0.75)], fill=SNOW)
def jet(d, x, y, s=1.0):
    d.polygon([(x - 40 * s, y - 4 * s), (x + 36 * s, y - 5 * s), (x + 46 * s, y), (x + 36 * s, y + 5 * s), (x - 40 * s, y + 4 * s)], fill=LIGHT)
    d.polygon([(x - 2 * s, y), (x + 12 * s, y), (x - 14 * s, y + 18 * s), (x - 22 * s, y + 18 * s)], fill=(210, 215, 225))
    d.polygon([(x - 40 * s, y - 2 * s), (x - 32 * s, y - 2 * s), (x - 44 * s, y - 18 * s), (x - 48 * s, y - 18 * s)], fill=LIGHT)
def station(d, x, y, s=1.0):
    """The ISS from afar: a truss with four solar wings and a module."""
    d.line([(x - 50 * s, y), (x + 50 * s, y)], fill=(220, 222, 230), width=max(2, int(5 * s)))
    for sx in (-44, -28, 28, 44):
        d.rectangle([x + (sx - 6) * s, y - 26 * s, x + (sx + 6) * s, y - 4 * s], fill=(70, 90, 160))
        d.rectangle([x + (sx - 6) * s, y + 4 * s, x + (sx + 6) * s, y + 26 * s], fill=(70, 90, 160))
    d.rectangle([x - 10 * s, y - 9 * s, x + 10 * s, y + 9 * s], fill=(235, 236, 240))
def sat(d, x, y, s=1.0):
    d.rectangle([x - 5 * s, y - 5 * s, x + 5 * s, y + 5 * s], fill=(235, 236, 240))
    d.rectangle([x - 17 * s, y - 3 * s, x - 7 * s, y + 3 * s], fill=(90, 120, 200)); d.rectangle([x + 7 * s, y - 3 * s, x + 17 * s, y + 3 * s], fill=(90, 120, 200))
def earth(d, x, y, r):
    dot(d, x, y, r, OCEAN)
    if r > 12:
        for ex, ey, rx, ry in ((-0.42, -0.30, 0.34, 0.24), (-0.15, 0.18, 0.24, 0.38), (0.38, -0.18, 0.30, 0.20), (0.45, 0.38, 0.2, 0.16)):
            d.ellipse([x + (ex - rx) * r, y + (ey - ry) * r, x + (ex + rx) * r, y + (ey + ry) * r], fill=LAND)
def moon(d, x, y, r):
    dot(d, x, y, r, MOON)
    if r > 20:
        for cx, cy, cr in ((-0.3, -0.2, 0.2), (0.25, 0.1, 0.14), (-0.05, 0.4, 0.1), (0.35, -0.4, 0.09)):
            dot(d, x + cx * r, y + cy * r, cr * r, (170, 170, 182))
def rot(pts, x, y, ang):
    c, sn = math.cos(ang), math.sin(ang)
    return [(x + px * c - py * sn, y + px * sn + py * c) for px, py in pts]
def person(d, x, y, h, ang=0.0, col=INK):
    """A figure whose feet are at (x, y), h pixels tall; ang turns it round its middle (pi = upside down)."""
    hr = h * 0.11; wd = max(4, int(h * 0.06)); my = -h / 2
    pts = {"head": (0, -h + hr), "neck": (0, -h + 2 * hr), "hip": (0, -h * 0.42), "fl": (-h * 0.13, 0), "fr": (h * 0.13, 0),
           "sh": (0, -h + 2 * hr + h * 0.06), "hl": (-h * 0.17, -h + 2 * hr + h * 0.28), "hr": (h * 0.17, -h + 2 * hr + h * 0.28)}
    cx, cy = x, y + my                                          # turn round the middle of the body
    P = {k: rot([(px, py - my)], cx, cy, ang)[0] for k, (px, py) in pts.items()}
    dot(d, *P["head"], hr, col)
    for a, b in (("neck", "hip"), ("hip", "fl"), ("hip", "fr"), ("sh", "hl"), ("sh", "hr")):
        d.line([P[a], P[b]], fill=col, width=wd)
def bscale(d, x, y, kg, w=230):
    """A bathroom scale seen from the front, with its reading."""
    d.rounded_rectangle([x - w / 2, y - 60, x + w / 2, y + 60], radius=24, fill=(245, 246, 250), outline=INK, width=4)
    d.rounded_rectangle([x - w * 0.36, y - 34, x + w * 0.36, y + 28], radius=10, fill=PANEL)
    txt = f"{kg:.1f} kg"; d.text((x, y - 3), txt, font=fit(d, txt, "ExtraBold", 44, w * 0.66), fill=(120, 255, 160), anchor="mm")
def arrow(d, x, y0, y1, col, width=12):
    d.line([(x, y0), (x, y1)], fill=col, width=width)
    sgn = 1 if y1 > y0 else -1
    d.polygon([(x, y1 + sgn * 22), (x - 18, y1 - sgn * 6), (x + 18, y1 - sgn * 6)], fill=col)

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

def fmt_km(v):
    if v < 10: return f"{v:,.1f} km"
    return f"{v:,.0f} km"
def fmt_t(h):
    if h < 1: return f"{h * 60:.0f} min"
    if h < 48: return f"{int(h)} h {int(h * 60 % 60):02d} min"
    return f"day {h / 24:.0f}"

def earth_arc(d, cx, cy, r, ytop_clip=TOP - 30):
    """The Earth as a huge circle, drawn only where it is on screen (a polygon of its upper edge)."""
    pts = []
    for x in range(-40, W + 41, 12):
        dx = x - cx
        y = cy - math.sqrt(max(0.0, r * r - dx * dx)) if abs(dx) < r else 1480
        pts.append((x, max(ytop_clip, min(1480, y))))
    d.polygon(pts + [(W + 40, 1480), (-40, 1480)], fill=LAND)
    d.line(pts, fill=(150, 200, 255), width=5)                  # the thin blue air

def vert_line(d, x, yE, yM, frac, label_on=True):
    """Earth (bottom) and Moon (top) to scale on one vertical line; the cabin at `frac` of the ride (0 ground, 1 Moon)."""
    k = (yE - yM) / D_MOON
    re_, rm = R_E * k, R_M * k
    dashed(d, x, yE - re_, x, yM + rm, (150, 160, 200), 3, 14)
    earth(d, x, yE, max(8, re_)); moon(d, x, yM, max(6, rm))
    if label_on:
        tag(d, x + 30, yE + 40, "Earth", INK, 26, "lm"); tag(d, x + 30, yM - 30, "Moon", INK, 26, "lm")
    alt = RIDE * frac
    y = yE - (R_E + alt) * k
    d.line([(x, yE - re_), (x, y)], fill=BALL, width=6)
    cabin(d, x, y, 0.32)
    return k

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "far":         # the camera grows: from a skyscraper to the Earth and the Moon, to scale, on one vertical line
        span = math.exp(lerp(math.log(1.4), math.log(D_MOON * 1.12), smooth((el - 0.6) / 6.0)))
        dark = smooth((math.log(span) - math.log(60)) / 2.5)
        space_bg(d, dark=dark)
        kk = 900 / span                                         # px per km
        yg = lerp(1400, 1360 - R_E * kk, smooth((math.log(span) - math.log(30_000)) / 1.2))   # the ground, then the Earth's top
        cx = 540; cy = yg + R_E * kk
        if R_E * kk > 3000:
            d.rectangle([0, yg, W, 1480], fill=GROUND)
        else:
            earth(d, cx, cy, max(10, R_E * kk))
        ym = cy - D_MOON * kk
        if ym > TOP - 200:                                      # the Moon, to scale
            moon(d, cx, ym, max(6, R_M * kk)); tag(d, cx + 40, ym, "Moon · 384,400 km", INK, 30, "lm")
            dashed(d, cx, yg - 10, cx, ym + max(6, R_M * kk) + 6, BALL, 4)
        th = 0.53 * kk
        if th > 2:
            tower(d, cx - 90, yg, th, max(6, 0.06 * kk))
            if th > 60: tag(d, cx - 90, yg - th - 60, "a 530 m tower", INK, 28)
        if R_E * kk < 3000: tag(d, cx + 60, cy + 30, "Earth", INK, 30, "lm")
        cabin(d, cx, max(TOP + 60, yg - 70), 0.8 if span < 50 else 0.45)
        if span > 50: label(d, cx - 90, max(TOP + 60, yg - 70), "lift: not to scale", LIGHT, 24, "rm", "SemiBold")
        tag(d, W / 2, 1440, f"screen height: {fmt_km(span)}", INK, 32)
        return
    if key == "space":       # straight up, the camera grows with the cabin: the tower, Everest, airliners, the Karman line
        u = smooth((el - 0.3) / 5.6)
        alt = math.exp(lerp(math.log(0.9), math.log(SPACE * 1.02), u))
        span = max(1.6, alt * 1.45)
        space_bg(d, dark=smooth((alt - 20) / 70) * 0.95)
        kk = 860 / span; yg = 1400
        def Y(a): return yg - a * kk
        d.rectangle([0, yg, W, 1480], fill=GROUND)
        th = 0.53 * kk
        if th > 3: tower(d, 300, yg, th, max(5, 0.06 * kk))
        if th > 60: tag(d, 300, Y(0.53) - 50, "530 m", INK, 26)
        if EVEREST * kk < 760: mountain(d, 790, yg, EVEREST * kk)
        if 60 < EVEREST * kk < 760: tag(d, 790, max(TOP + 40, Y(EVEREST) - 40), "Everest · 8,849 m · 7 min", INK, 28)
        if Y(11) > TOP + 20 and 11 * kk > 150:
            jet(d, 820, Y(11), 0.8); tag(d, 820, Y(11) - 46, "airliners · 11 km", INK, 26)
        if Y(SPACE) > TOP + 10:
            dashed(d, 0, Y(SPACE), W, Y(SPACE), LIGHT, 4)
            tag(d, 270, Y(SPACE) - 40, "space · 100 km (Kármán line)", INK, 28)
        cabin(d, 540, Y(alt) - 42 * 0.9 if Y(alt) - 42 > TOP + 40 else TOP + 40, 0.9)
        tag(d, 540, 1440, f"{fmt_km(alt)} up · {fmt_t(t_h(alt))}", BALL, 34)
        return
    if key == "iss":         # the Earth's curve, the Space Station at 400 km (to scale), a bathroom scale
        space_bg(d)
        kk = 860 / 560; cx, ytop = 540, 1360; cy = ytop + R_E * kk
        r_iss = (R_E + ISS) * kk
        for j in range(0, 120):                                 # the station's orbit (dashed arc)
            a0 = -math.pi / 2 + (j - 60) * 0.0012
            if j % 2 == 0: continue
            d.arc([cx - r_iss, cy - r_iss, cx + r_iss, cy + r_iss], math.degrees(a0), math.degrees(a0 + 0.0012), fill=(170, 180, 220), width=3)
        earth_arc(d, cx, cy, R_E * kk)
        a = -math.pi / 2 - 0.037 + el * 0.0022                  # the ISS moves along its orbit (28,000 km/h, from far away)
        sx, sy = cx + r_iss * math.cos(a), cy + r_iss * math.sin(a)
        station(d, sx, sy, 0.9); tag(d, sx, sy - 60, "ISS · 400 km", INK, 28)
        u = smooth((el - 0.3) / 4.2); alt = lerp(SPACE, ISS, u)
        y = ytop - alt * kk
        cabin(d, cx, y, 0.75)
        tag(d, cx + 60, y + 10, f"{fmt_km(alt)} · {fmt_t(t_h(alt))}", BALL, 30, "lm")
        dashed(d, 0, ytop - SPACE * kk, W, ytop - SPACE * kk, (200, 210, 240), 3)
        label(d, 40, ytop - SPACE * kk - 22, "space · 100 km", LIGHT, 24, "lm", "SemiBold")
        bscale(d, 860, 625, weight(alt))
        label(d, 860, 535, "you, 70 kg on Earth", LIGHT, 26, wt="SemiBold")
        if el > 5.0:
            person(d, sx, sy + 200, 110, ang=0.4 + 0.25 * math.sin(el * 1.3), col=LIGHT); tag(d, sx, sy + 240, "astronauts: falling", INK, 26)
        return
    if key == "gps":         # the whole Earth, to scale, with the GPS and geostationary orbits
        space_bg(d)
        cx, cy = 470, 980; kk = 350 / (R_E + GEO)
        rg, rgeo, re_ = (R_E + GPS) * kk, (R_E + GEO) * kk, R_E * kk
        d.ellipse([cx - rgeo, cy - rgeo, cx + rgeo, cy + rgeo], outline=(120, 130, 180), width=2)
        d.ellipse([cx - rg, cy - rg, cx + rg, cy + rg], outline=(190, 200, 240), width=3)
        for j in range(6):                                      # GPS satellites on the ring
            a = j * math.pi / 3 + el * 0.12 + 0.3
            sat(d, cx + rg * math.cos(a), cy + rg * math.sin(a), 1.0)
        earth(d, cx, cy, re_)
        d.ellipse([cx - re_ - 4, cy - re_ - 4, cx + re_ + 4, cy + re_ + 4], outline=(200, 205, 230), width=1)   # the ISS, 400 km
        u = smooth((el - 0.3) / 4.5); alt = math.exp(lerp(math.log(ISS), math.log(GPS), u))
        y = cy - (R_E + alt) * kk
        d.line([(cx, cy - re_), (cx, y)], fill=BALL, width=5)
        cabin(d, cx, y - 16, 0.42)
        tag(d, cx + 40, y - 16, f"{fmt_km(alt)} · {fmt_t(t_h(alt))}", BALL, 28, "lm")
        tag(d, cx - rg * 0.71 - 10, cy + rg * 0.71 + 40, "GPS · 20,200 km", INK, 28)
        tag(d, cx, cy + rgeo + 36, "geostationary · 35,786 km", INK, 26)
        tag(d, cx - re_ - 70, cy, "Earth", INK, 26)
        bscale(d, 900, 1310, weight(alt), 200)
        label(d, 900, 1225, "70 kg on Earth", LIGHT, 24, wt="SemiBold")
        tag(d, W / 2, 545, "Earth and orbits to scale", GREY, 26)
        return
    if key == "time":        # the Earth and the Moon to scale; the lift's display counts the days and the songs
        space_bg(d)
        p = lerp(GPS / RIDE, 1, smooth((el - 0.4) / 7.0))
        vert_line(d, 200, 1390, 560, p)
        x0, x1, y0, y1 = 400, 1010, 590, 1330
        d.rounded_rectangle([x0, y0, x1, y1], radius=36, fill=(12, 14, 22))
        d.rounded_rectangle([x0 + 18, y0 + 18, x1 - 18, y1 - 18], radius=26, fill=PANEL)
        label(d, (x0 + x1) / 2, y0 + 70, "▲ GOING UP", (150, 170, 230), 34, wt="ExtraBold")
        hrs = t_h(RIDE * p)
        label(d, (x0 + x1) / 2, y0 + 150, "DAY", (170, 180, 210), 36, wt="SemiBold")
        label(d, (x0 + x1) / 2, y0 + 260, f"{hrs / 24:.0f}", BALL, 150, wt="ExtraBold")
        label(d, (x0 + x1) / 2, y0 + 400, f"{RIDE * p:,.0f} km", LIGHT, 56, wt="ExtraBold")
        label(d, (x0 + x1) / 2, y0 + 450, "on the way up", (170, 180, 210), 30, wt="SemiBold")
        songs = hrs * 60 / SONG_MIN
        nx, ny = x0 + 110, y0 + 590                             # a music note, drawn
        dot(d, nx, ny + 30, 20, LIGHT); d.line([(nx + 18, ny + 30), (nx + 18, ny - 40)], fill=LIGHT, width=6)
        d.line([(nx + 18, ny - 40), (nx + 50, ny - 24)], fill=LIGHT, width=6)
        label(d, x0 + 170, y0 + 590, f"same song × {songs:,.0f}", LIGHT, 44, "lm", "ExtraBold")
        label(d, x0 + 170, y0 + 650, "3 minutes, on repeat", (170, 180, 210), 28, "lm", "SemiBold")
        return
    if key == "flip":        # the pulls cancel at 346,000 km; inside the cabin you float, then stand on the ceiling
        space_bg(d)
        f_bal = BAL_ALT / RIDE
        if el < 2.8: p = lerp(0.80, f_bal, smooth(el / 2.8))
        elif el < 7.2: p = f_bal
        else: p = lerp(f_bal, 1.0, smooth((el - 7.2) / 3.0))
        kk = vert_line(d, 150, 1390, 560, p, label_on=False)
        tag(d, 150, 1450, "Earth", INK, 26); tag(d, 150, 505, "Moon", INK, 26)
        yb = 1390 - BAL * kk
        d.line([(120, yb), (180, yb)], fill=LIGHT, width=4)
        tag(d, 200, yb + 46, "pulls cancel", INK, 26, "lm")
        x0, x1, y0, y1 = 360, 1010, 560, 1340                  # the cabin, from inside
        d.rounded_rectangle([x0, y0, x1, y1], radius=24, fill=(255, 236, 228), outline=BALL, width=14)
        d.rectangle([x0 + 7, y1 - 40, x1 - 7, y1 - 7], fill=(205, 120, 100))       # the floor
        d.rectangle([x0 + 7, y0 + 7, x1 - 7, y0 + 30], fill=(235, 200, 190))       # the ceiling
        label(d, (x0 + x1) / 2, y1 - 22, "floor", LIGHT, 24, wt="SemiBold"); label(d, (x0 + x1) / 2, y0 + 19, "ceiling", INK, 20, wt="SemiBold")
        px, ph = 760, 330
        m0, m1 = y1 - 40 - ph / 2, y0 + 30 + ph / 2              # the body's middle: standing on the floor / on the ceiling
        v = smooth((el - 2.8) / 4.8)
        person(d, px, lerp(m0, m1, v) + ph / 2, ph, math.pi * v)
        if el < 2.8: le, lm = 170, 60
        elif el < 7.6:
            w_ = smooth((el - 2.8) / 1.2); le, lm = lerp(170, 110, w_), lerp(60, 110, w_)
            if el > 3.4: tag(d, (x0 + x1) / 2 + 40, y1 - 90, "you float", BALL, 34)
        else:
            le, lm = 40, 220
            tag(d, (x0 + x1) / 2 + 40, y1 - 90, "the ceiling is the floor", BALL, 32)
        ax = 470; mid = (y0 + y1) / 2 + 40
        arrow(d, ax, mid, mid + le, (60, 130, 220)); label(d, ax + 30, mid + le - 10, "Earth", (40, 90, 170), 24, "lm")
        arrow(d, ax + 60, mid - 20, mid - 20 - lm, GREY); label(d, ax + 90, mid - 20 - lm + 10, "Moon", GREY, 24, "lm")
        label(d, (x0 + x1) / 2, y1 + 30, "pull arrows not to scale", LIGHT, 22, wt="SemiBold")
        return

def hook_scene(d, el):
    d.rectangle([0, 1400, W, H_PX], fill=GROUND)
    moon(d, 800, 640, 110)
    tower(d, 300, 1400, 560, 110)
    d.line([(392, 830), (392, 1400)], fill=(60, 64, 80), width=4)                 # the lift shaft on the tower's side
    y = 1400 - 50 - smooth(el / 3.2) * 520
    dashed(d, 392, 830, 800 - 105, 660, BALL, 4)
    cabin(d, 392, y, 1.0, cable=False)

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H_PX)); d = ImageDraw.Draw(im)
    bg(d)
    if kind == "hook":
        hook_scene(d, el)
        sky = Image.new("RGB", (W, TOP - 22)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))
        for j, part in enumerate(["an elevator", "to the", "MOON?"]):
            d.text((W / 2, 230 + j * 105), part, font=fit(d, part, "ExtraBold", 96 if j < 2 else 120, W - 70), fill=BALL if j == 2 else INK, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        sky = Image.new("RGB", (W, TOP - 22)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))   # drawings never cover the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2: card(d, k)
    else:
        d.rectangle([0, 1400, W, H_PX], fill=GROUND); moon(d, 830, 1210, 100)
        tower(d, 260, 1400, 260, 70); dashed(d, 300, 1150, 730, 1200, BALL, 4); cabin(d, 300, 1100, 0.9, cable=False)
        for j, part in enumerate(["207 days to the Moon", "and you land upside down", "Which what if next?"]):
            d.text((W / 2, 250 + j * 112), part, font=fit(d, part, "ExtraBold", 92 if j == 0 else 74, W - 80), fill=BALL if j == 0 else INK, anchor="mm")
        d.rounded_rectangle([90, 560, W - 90, 1075], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 615), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("a thought experiment: a cable that reaches the Moon",
                               "the fastest lift, 75.6 km/h (Hitachi), never stopping",
                               "Earth and Moon held still (no spin, no orbit)",
                               "Moon 384,400 km (NASA); ride 376,300 km to its surface",
                               "weight: what a bathroom scale reads, 70 kg rider")):
            d.text((140, 690 + j * 75), "· " + a, font=fit(d, "· " + a, "SemiBold", 38, W - 300), fill=GREY, anchor="lm")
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
    if not os.environ.get("KEEP") and not AUDIO_ONLY and "--frames" not in sys.argv:
        [os.remove(f"{D}/f/{f}") for f in os.listdir(f"{D}/f")]  # KEEP=1: only draw missing frames
    lines = [("hook", HOOK)] + [(f"s{i}", st[3]) for i, st in enumerate(STAGES)] + [("outro", OUTRO)]
    t = 0.0; plan = []; voice = []; subs = []
    for key, text in lines:
        p = f"{D}/{key}.mp3"
        if not os.path.exists(p): say(text, VOICE[0], p, speed=VOICE[1])
        L = dur(p); start = t
        lead = 0.15 if key == "hook" else 0.5
        voice.append((p, t + lead))
        parts = [x for x in re.split(r"(?<=[.?:!])\s+", text) if x]
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        extra = {"s0": 0.45, "s4": 0.4, "s5": 0.6}.get(key, 0.3)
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
    FX = {"far": ("wind", 0.4), "space": ("wind", 0.4), "iss": ("hit", 0.6), "gps": ("wind", 0.5), "time": ("hit", 0.6), "flip": ("hit", 0.6)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_elevator_moon.mp4", FPS)
    srt(subs, f"{D}/whatif_elevator_moon.srt")
    print("total", round(total, 1))
