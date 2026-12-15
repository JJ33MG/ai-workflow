"""What If 25 (15 Dec): "What if you could drive your car straight up: how long until you reach space?" The boundary said both
ways: 100 km (the Karman line of the FAI) and 80 km (50 miles: US Air Force, NASA, FAA astronaut wings). At motorway speed,
120 km/h, you pass Everest (8,849 m) after 4 min 25 s, airliners (~11 km) after 5 min 30 s, the 50-mile line after 40 min
and 100 km after 50 min: two average EU commutes (Eurostat 2019: 25 min). Walking (5 km/h) 20 h, cycling (20 km/h) 5 h; the
ISS (~400 km, NASA) 3 h 20 min by car. Twist: space is closer to Prague than Dresden is (117.5 km), to London than
Birmingham (163 km), to New York than Philadelphia (130 km). Ending: getting up is not the hard part; at 100 km gravity is
still 97%, so you fall back; staying up takes ~28,000 km/h sideways (NASA; 7.7 km/s), 230 times the car.
Every number computed two ways in physics_drive.py. The camera grows (a house, Everest, airliners, 80 and 100 km); earlier
answers stay as small chips under the title; light sky that darkens towards space, green ground, the red car is the ball."""
import math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_drive import (KARMAN, US_LINE, EVEREST, CRUISE, ISS_LO, CAR, WALK, BIKE, COMMUTE, G0, R_E, minutes, hours, dist, v_orbit)
D = "/tmp/claude-0/whatif25"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, ROCK, ROCK2, SNOW, SPACE = (90, 95, 110), (250, 250, 252), (120, 112, 120), (95, 88, 98), (244, 247, 252), (22, 30, 72)
WALL, ROOF, ROAD, OCEAN, LAND = (236, 226, 205), (190, 80, 60), (70, 74, 86), (60, 130, 220), (96, 170, 90)
VOICE = ("am_michael", 1.15)
GY, TOP = 1400, 480                         # ground line and the top of the drawing area

T_EV, T_CR, T_US, T_K = minutes(EVEREST), minutes(CRUISE), minutes(US_LINE), minutes(KARMAN)
T_ISS = minutes(ISS_LO)
D_PD, D_LB, D_NP = dist("Prague", "Dresden"), dist("London", "Birmingham"), dist("New York", "Philadelphia")
V_ORB = v_orbit(ISS_LO) * 3.6                 # km/h, circular orbit at 400 km (27,621)
G100 = (R_E / (R_E + KARMAN * 1e3)) ** 2      # gravity at 100 km as a share of the surface value (0.97)
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("line", "100 km", "where space begins (FAI)",
     "Where does space begin? Officially, at one hundred kilometres. "
     "NASA and the U.S. Air Force already count fifty miles: eighty kilometres.",
     (("100 km", "Kármán line · FAI"), ("80 km", "50 miles · NASA, USAF")), "two lines, both honest", "space: 80–100 km"),
    ("climb", "120 km/h", "straight up, motorway speed",
     "At motorway speed, a hundred and twenty kilometres an hour, you pass Mount Everest in four and a half minutes. "
     "The airliners in five and a half.",
     (("4 min 25 s", "Everest, 8,849 m"), ("5 min 30 s", "airliners, ~11 km")), "and you are just getting started", "Everest: 4½ min"),
    ("arrive", "50 minutes", "to the Kármán line at 120 km/h",
     "After forty minutes, you cross fifty miles. After fifty minutes: one hundred kilometres. Space. That's two average commutes.",
     (("40 min", "80 km · 50 miles"), ("50 min", "100 km")), f"= 2 average commutes (EU: {COMMUTE:.0f} min each)", "space: 50 min"),
    ("speeds", "20 hours", "on foot, to 100 km",
     "Walking: twenty hours. On a bike: five. And the Space Station, four hundred kilometres up? "
     "Three hours twenty, by car.",
     (("5 h", "by bike, 20 km/h"), ("3 h 20 min", "car to the ISS, ~400 km")), "a short road trip to the Space Station", "walk: 20 h"),
    ("closer", "Space is closer", "than the next big city",
     "Here's the twist. Space is closer to Prague than Dresden is. Closer to London than Birmingham. "
     "And closer to New York than Philadelphia.",
     ((f"{D_PD:.0f} km", "Prague → Dresden"), ("100 km", "Prague → space")), "straight lines, city centre to city centre", "closer than Dresden"),
    ("orbit", "28,000 km/h", "sideways: that is what orbit takes",
     "So why is space so hard? Up there, gravity is still ninety-seven percent. Stop, and you fall right back. "
     "Staying up takes about twenty-eight thousand kilometres an hour, sideways. Two hundred and thirty times your car.",
     (("7.7 km/s", "orbit speed · NASA"), (f"× {V_ORB / CAR:.0f}", "your car at 120 km/h")), "getting up is easy, staying up is speed", None),
]
HOOK = "What if your car could drive straight up? How long until you reach space?"
OUTRO = "Assumptions: a constant speed, and no air. Which what if next?"
ASSUME = "thought experiment · constant speed · no air, no slowing by gravity · straight up"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)
def mix_col(a, b, u): return tuple(int(a[c] * (1 - u) + b[c] * u) for c in range(3))

def bg(d):
    for y in range(0, H_PX, 4):
        d.rectangle([0, y, W, y + 4], fill=mix_col(SKY1, SKY2, y / H_PX))
def bg_alt(d, s, ybase=GY):
    """The sky darkens towards space: s = pixels per km above the ground line."""
    for y in range(0, ybase, 4):
        alt = (ybase - y) / s
        d.rectangle([0, y, W, y + 4], fill=mix_col(mix_col(SKY1, SKY2, y / H_PX), SPACE, 0.85 * smooth((alt - 25) / 80)))
def ground(d, y=GY): d.rectangle([0, y, W, H_PX], fill=GROUND)
def dot(d, x, y, r, col): d.ellipse([x - r, y - r, x + r, y + r], fill=col)
def label(d, x, y, txt, col, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)
def tag(d, x, y, txt, col=INK, size=30, anchor="mm"):
    tw = d.textlength(txt, font=font("Bold", size))
    ax = {"mm": x - tw / 2, "lm": x, "rm": x - tw}[anchor]
    d.rounded_rectangle([ax - 12, y - size * 0.75, ax + tw + 12, y + size * 0.75], radius=12, fill=(255, 255, 255))
    d.text((ax, y), txt, font=font("Bold", size), fill=col, anchor="lm")

# ---------- drawings ----------
def car(d, x, y, s=1.0, up=True):
    """The red car (the What If ball), nose up when up=True; (x, y) is its centre."""
    if up:
        w, h = 30 * s, 52 * s
        for wy in (-h * 0.55, h * 0.45):
            for wx in (-w - 5 * s, w - 3 * s): d.rounded_rectangle([x + wx, y + wy, x + wx + 8 * s, y + wy + 22 * s], radius=3 * s, fill=INK)
        d.rounded_rectangle([x - w, y - h, x + w, y + h], radius=14 * s, fill=BALL)
        d.rounded_rectangle([x - w * 0.7, y - h * 0.62, x + w * 0.7, y - h * 0.2], radius=6 * s, fill=(255, 200, 190))
        d.rounded_rectangle([x - w * 0.7, y + h * 0.35, x + w * 0.7, y + h * 0.65], radius=6 * s, fill=(255, 170, 150))
        for lx in (-w * 0.6, w * 0.6): dot(d, x + lx, y - h * 0.9, 4 * s, (255, 240, 170))
    else:
        w, h = 60 * s, 18 * s
        d.rounded_rectangle([x - w, y - h, x + w, y + h], radius=10 * s, fill=BALL)
        d.polygon([(x - w * 0.5, y - h), (x - w * 0.25, y - h * 2.3), (x + w * 0.35, y - h * 2.3), (x + w * 0.6, y - h)], fill=BALL)
        d.polygon([(x - w * 0.38, y - h), (x - w * 0.2, y - h * 2.0), (x + w * 0.3, y - h * 2.0), (x + w * 0.45, y - h)], fill=(255, 200, 190))
        for wx in (-w * 0.6, w * 0.6): dot(d, x + wx, y + h, 13 * s, INK)
def plane(d, x, y, s=1.0, col=GREY):
    d.rounded_rectangle([x - 60 * s, y - 7 * s, x + 60 * s, y + 7 * s], radius=7 * s, fill=col)
    d.polygon([(x - 10 * s, y), (x + 18 * s, y), (x - 22 * s, y + 38 * s), (x - 36 * s, y + 38 * s)], fill=col)
    d.polygon([(x - 10 * s, y), (x + 18 * s, y), (x - 22 * s, y - 38 * s), (x - 36 * s, y - 38 * s)], fill=col)
    d.polygon([(x - 60 * s, y), (x - 44 * s, y), (x - 58 * s, y - 22 * s), (x - 66 * s, y - 22 * s)], fill=col)
PROFILE = [(-1.25, 0), (-0.95, 0.28), (-0.78, 0.24), (-0.55, 0.55), (-0.40, 0.50), (-0.18, 0.80), (0, 1.0), (0.12, 0.86),
           (0.28, 0.84), (0.45, 0.62), (0.62, 0.66), (0.95, 0.30), (1.25, 0)]
def mountain(d, cx, base, hpx, half=None):
    half = hpx * 0.5 if half is None else half
    pts = [(cx + x * half, base - y * hpx) for x, y in PROFILE]
    d.polygon(pts, fill=ROCK)
    d.polygon([(cx, base - hpx), (cx + 0.12 * half, base - 0.86 * hpx), (cx + 0.45 * half, base - 0.62 * hpx), (cx + 0.2 * half, base)], fill=ROCK2)
    if hpx > 30: d.polygon([(cx - 0.18 * half, base - 0.8 * hpx), (cx, base - hpx), (cx + 0.12 * half, base - 0.86 * hpx), (cx + 0.2 * half, base - 0.75 * hpx)], fill=SNOW)
    return base - hpx
def house(d, x, base, hpx, maxw=999):
    w = min(0.6 * hpx, maxw)
    d.rectangle([x - w, base - 0.62 * hpx, x + w, base], fill=WALL, outline=INK, width=2)
    d.polygon([(x - w * 1.1, base - 0.62 * hpx), (x, base - hpx), (x + w * 1.1, base - 0.62 * hpx)], fill=ROOF)
def dashed(d, x0, x1, y, col, width=4, dash=22):
    x = x0
    while x < x1: d.line([(x, y), (min(x + dash, x1), y)], fill=col, width=width); x += dash * 1.8
def road(d, x, y_top, y_bot=GY):
    d.rectangle([x - 34, y_top, x + 34, y_bot], fill=ROAD)
    for y in range(int(y_bot) - 30, int(y_top), -70): d.rectangle([x - 3, y - 30, x + 3, y], fill=(240, 240, 240))
def walker(d, x, y, s=1.0, col=INK):
    dot(d, x, y - 150 * s, 26 * s, col); wd = max(2, int(10 * s))
    d.line([(x, y - 124 * s), (x, y - 50 * s)], fill=col, width=wd)
    d.line([(x, y - 50 * s), (x - 26 * s, y)], fill=col, width=wd); d.line([(x, y - 50 * s), (x + 26 * s, y)], fill=col, width=wd)
    d.line([(x, y - 110 * s), (x - 34 * s, y - 70 * s)], fill=col, width=wd); d.line([(x, y - 110 * s), (x + 34 * s, y - 70 * s)], fill=col, width=wd)
def bike(d, x, y, s=1.0, col=INK):
    wd = max(2, int(6 * s))
    for wx in (-40, 40): d.ellipse([x + (wx - 26) * s, y - 52 * s, x + (wx + 26) * s, y], outline=col, width=wd)
    d.line([(x - 40 * s, y - 26 * s), (x - 5 * s, y - 60 * s), (x + 40 * s, y - 26 * s), (x, y - 26 * s), (x - 40 * s, y - 26 * s)], fill=col, width=wd)
    dot(d, x - 5 * s, y - 100 * s, 16 * s, col); d.line([(x - 5 * s, y - 85 * s), (x - 5 * s, y - 60 * s)], fill=col, width=wd)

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

def altitude_scene(d, span_km, car_km, clock_min=None, lines=True):
    """A side view to scale: span_km fills the drawing area; landmarks, the two lines of space and the car on its road."""
    s = (GY - TOP) / span_km
    bg_alt(d, s); ground(d)
    Y = lambda km: GY - km * s
    if 10 / 1000 * s > 2: house(d, 200, GY, 10 / 1000 * s, maxw=80)
    if EVEREST * s < (GY - TOP) * 1.25: mountain(d, 760, GY, EVEREST * s, half=min(EVEREST * s * 0.55, 300))
    if Y(EVEREST) > TOP + 30: tag(d, 760, max(TOP + 40, Y(EVEREST) - 40), "Everest  8,849 m", INK, 28 if span_km > 40 else 30)
    else: tag(d, 800, TOP + 40, "↑ Everest 8,849 m", GREY, 28)
    if Y(CRUISE) <= TOP + 30: tag(d, 800, TOP + 100, "↑ airliners ~11 km", GREY, 28)
    if lines and Y(US_LINE) <= TOP + 10: tag(d, 800, TOP + 160, "↑ space 80–100 km", BALL, 28)
    if Y(CRUISE) > TOP + 30:
        plane(d, 930 if span_km < 40 else 960, Y(CRUISE), 0.8 if span_km < 40 else 0.5)
        if span_km < 40: tag(d, W - 30, Y(CRUISE) + 60, "airliners  ~11 km", GREY, 28, "rm")
    if lines:
        for km, txt, col in ((US_LINE, "80 km · 50 miles (NASA, USAF)", LIGHT), (KARMAN, "100 km · Kármán line (FAI)", (255, 225, 120))):
            if TOP + 10 < Y(km) < GY:
                dashed(d, 40, W - 40, Y(km), col, 5); tag(d, W - 60, Y(km) + (34 if car_km >= km or car_km == 0 else -34), txt, BALL if km == KARMAN else INK, 28, "rm")
    road(d, 420, max(TOP, Y(min(span_km, car_km + span_km))))
    cy = max(TOP + 40, Y(car_km) - 30)
    car(d, 420, cy, 0.9)
    if clock_min is not None:
        m = int(clock_min); sec = int(round((clock_min - m) * 60)) % 60
        tag(d, 560, cy, f"{m:d}:{sec:02d} min · {car_km:,.1f} km" if car_km < 20 else f"{m:d}:{sec:02d} min · {car_km:,.0f} km", INK, 34, "lm")

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "line":        # the camera grows: a house, Everest, airliners, then the 80 and 100 km lines
        span = math.exp(lerp(math.log(0.03), math.log(KARMAN * 1.12), smooth((el - 0.5) / 5.0)))
        altitude_scene(d, span, 0.0, None)
        d.text((W / 2, 1460), f"screen height: {span * 1000:,.0f} m" if span < 1 else f"screen height: {span:,.1f} km" if span < 10 else f"screen height: {span:,.0f} km", font=font("SemiBold", 34), fill=INK, anchor="mm")
        return
    if key == "climb":       # the car climbs at 120 km/h: Everest at 4:25, the airliners at 5:30
        p = smooth((el - 0.6) / 7.5); t_min = lerp(0, T_CR * 1.04, p)
        altitude_scene(d, 13.5, CAR * t_min / 60, t_min, lines=False)
        return
    if key == "arrive":      # the camera keeps growing with the car: 50 miles at 40 min, 100 km at 50 min
        p = smooth((el - 0.4) / 6.0); t_min = lerp(T_CR, T_K, p)
        km = CAR * t_min / 60; span = max(13.5, min(KARMAN * 1.18, km * 1.35))
        altitude_scene(d, span, km, t_min)
        if p > 0.98: tag(d, 200, TOP + 70, "SPACE!", BALL, 44)
        return
    if key == "speeds":      # a race to 100 km: the car arrives in 50 min, the bike has 17%, the walker 4%
        ground(d); s = (GY - TOP - 130) / KARMAN
        y100 = GY - KARMAN * s
        dashed(d, 60, W - 60, y100, (255, 225, 120), 5); tag(d, 60, y100 - 34, "100 km", BALL, 30, "lm")
        tt = lerp(0, 20 * 60, smooth((el - 0.5) / 7.0))    # minutes, compressed: the walker needs 20 h
        lanes = ((230, WALK, "walk", "20 h"), (540, BIKE, "bike", "5 h"), (850, CAR, "car", "50 min"))
        for x, v, name, tot in lanes:
            km = min(KARMAN, v * tt / 60); y = GY - km * s
            d.rectangle([x - 30, y100, x + 30, GY], fill=(235, 244, 255))
            d.rectangle([x - 30, y, x + 30, GY], fill=(255, 190, 175) if name == "car" else (180, 205, 240))
            if name == "walk": walker(d, x, y - 4, 0.45)
            elif name == "bike": bike(d, x, y - 4, 0.6)
            else: car(d, x, y - 26, 0.6)
            label(d, x, GY + 40, name, LIGHT, 34)
            if km >= KARMAN - 0.01: tag(d, x, y100 + 100, tot, BALL if name == "car" else INK, 34)
        h = int(tt // 60); m = int(tt % 60)
        tag(d, W / 2, TOP + 35, f"clock: {h} h {m:02d} min", INK, 34)
        return
    if key == "closer":      # Prague: 100 km up to space against 117.5 km to Dresden, both to scale; then two more cities
        ground(d)
        p = smooth((el - 0.5) / 2.0); q = smooth((el - 3.0) / 2.0)
        s = 800 / D_LB                                     # px per km, the longest distance fits
        x0, y0 = 120, 1070
        d.line([(x0, y0), (x0, y0 - KARMAN * s * p)], fill=BALL, width=12)
        if p > 0.9: tag(d, x0 + 40, y0 - KARMAN * s + 20, "space  100 km ↑", BALL, 36, "lm")
        if q > 0: d.line([(x0, y0), (x0 + D_PD * s * q, y0)], fill=INK, width=12)
        dot(d, x0, y0, 18, INK); label(d, x0 - 20, y0 + 50, "Prague", INK, 36, "lm")
        if q > 0.95:
            dot(d, x0 + D_PD * s, y0, 18, INK); label(d, x0 + D_PD * s + 20, y0 + 50, f"Dresden  {D_PD:.1f} km", INK, 36, "rm")
        car(d, x0, y0 - KARMAN * s * p - 50, 0.6)
        for j, (a, b, dd) in enumerate((("London", "Birmingham", D_LB), ("New York", "Philadelphia", D_NP))):
            yy = 1195 + j * 105; u = smooth((el - 5.0 - j * 1.6) / 1.4)
            if u <= 0: continue
            d.rounded_rectangle([x0, yy, x0 + KARMAN * s * u, yy + 22], radius=8, fill=BALL)
            d.rounded_rectangle([x0, yy + 32, x0 + dd * s * u, yy + 54], radius=8, fill=INK)
            if u > 0.95: label(d, x0, yy - 22, f"{a}: space 100 km · {b} {dd:.0f} km", INK, 30, "lm", "SemiBold")
        return
    if key == "orbit":       # Earth to scale: 100 km is a thin skin; the car goes up and falls back, the station goes round
        for y in range(TOP - 30, H_PX, 4): d.rectangle([0, y, W, y + 4], fill=mix_col(SPACE, (60, 80, 140), (y - TOP) / (H_PX - TOP)))
        for j in range(40): dot(d, (j * 397) % W, TOP + (j * 241) % (1480 - TOP), 2, (230, 235, 255))   # stars
        cx, cy, R = W / 2, 1090, 360
        s = R / (R_E / 1000)
        d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=OCEAN)
        for (ex, ey, rx, ry) in ((-150, -120, 120, 90), (-60, 40, 90, 140), (140, -60, 110, 70), (170, 140, 80, 60), (-200, 170, 70, 50)):
            d.ellipse([cx + ex - rx, cy + ey - ry, cx + ex + rx, cy + ey + ry], fill=LAND)
        ro = R + ISS_LO * s
        d.ellipse([cx - ro, cy - ro, cx + ro, cy + ro], outline=(230, 235, 255), width=3)
        rk = R + KARMAN * s
        d.ellipse([cx - rk, cy - rk, cx + rk, cy + rk], outline=(255, 225, 120), width=3)
        ang = -math.pi / 2 + 0.6 + el * 0.55                 # the station circles
        dot(d, cx + ro * math.cos(ang), cy + ro * math.sin(ang), 13, LIGHT)
        # the car: straight up to 100 km and back down (a hop, height x3 so it shows), every 3 s
        ph = (el % 3.0) / 3.0; hgt = KARMAN * s * 4 * ph * (1 - ph)
        car(d, cx, cy - R - 20 - hgt * 3, 0.5)
        tag(d, cx + 200, cy - ro - 40, f"station ~{ISS_LO:.0f} km", INK, 30)
        tag(d, cx - 220, cy - ro - 40, "Earth to scale", GREY, 28)
        tag(d, cx, 1470, f"gravity at 100 km: {G100 * 100:.0f}%", BALL, 34)
        u = smooth((el - 7.0) / 2.5)                         # speed bars: the car against orbit
        if u > 0:
            d.rounded_rectangle([90, 505, 90 + 900 * u, 545], radius=12, fill=LIGHT)
            if u > 0.5: label(d, 110, 525, "orbit ~28,000 km/h", INK, 30, "lm")
            d.rounded_rectangle([90, 565, 90 + max(6, 900 * CAR / 28000), 605], radius=4, fill=BALL); label(d, 115, 585, "car 120 km/h", LIGHT, 30, "lm")
        return

def hook_scene(d, el):
    ground(d)
    road(d, 540, TOP + 80)
    y = GY - 40 - (el * 160) % 700
    car(d, 540, y, 1.3)
    house(d, 220, GY, 150, 90); house(d, 880, GY, 120, 75)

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
        for j, part in enumerate(["your car, straight up:", "how long until", "SPACE?"]):
            d.text((W / 2, 230 + j * 105), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 110, W - 70), fill=BALL if j == 2 else INK, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        sky = Image.new("RGB", (W, TOP - 22)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))   # drawings never cover the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2: card(d, k)
    else:
        ground(d); road(d, 860, 1100); car(d, 860, 1180, 1.0)
        for j, part in enumerate(["50 minutes to space", "28,000 km/h to stay", "Which what if next?"]):
            d.text((W / 2, 250 + j * 112), part, font=fit(d, part, "ExtraBold", 92 if j == 0 else 78, W - 80), fill=BALL if j == 0 else INK, anchor="mm")
        d.rounded_rectangle([90, 560, W - 90, 1075], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 615), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("a thought experiment: straight up", "a constant 120 km/h (walk 5, bike 20)",
                               "no air, gravity does not slow the car", "space at 100 km (FAI) or 80 km (US)",
                               "straight-line city distances")):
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
        parts = [x for x in re.split(r"(?<=[.?:!])(?<!U\.S\.)\s+", text) if x]
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        extra = {"s0": 0.45, "s2": 0.45, "s3": 0.4, "s4": 0.35}.get(key, 0.3)
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    # one sound effect per step: whooshes and thuds only (mix.py refuses anything tonal)
    FX = {"line": ("wind", 0.4), "climb": ("wind", 0.6), "arrive": ("hit", 5.6), "speeds": ("wind", 0.4), "closer": ("hit", 0.6), "orbit": ("wind", 0.4)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_drive_to_space.mp4", FPS)
    srt(subs, f"{D}/whatif_drive_to_space.srt")
    print("total", round(total, 1))
