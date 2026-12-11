"""What If 13 (11 Dec): "What if every person on Earth jumped at the same time?" 8.3 billion people (UN WPP 2024, 2026),
62 kg each (Walpole et al. 2012), a 40 cm jump, all squeezed into Luxembourg so the pushes don't cancel. How fast and
how far the Earth moves (momentum and a fixed centre of mass), the energy of all the landings against an earthquake
magnitude (USGS energy-magnitude relation; equal energy, not a real quake), and the way home through an airport as busy
as Atlanta (ACI World 2025). Every number computed two ways in physics_jump_all.py. The camera shrinks from a crowd to a
hydrogen atom and grows back to a queue for the airport; earlier answers stay as small chips under the title."""
import math, os, random, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from physics_jump_all import (N, MASS, H_JUMP, people_mass, takeoff, airtime, earth_speed, earth_shift, energy, magnitude,
                              lux_density, airport_years, NAIL, H_ATOM, PROTON, LUX_KM2, ATL_PAX, TNT_T, M_EARTH, G)
D = "/tmp/claude-0/whatif13"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
def font(w, s): return ImageFont.truetype(F.format(w), s)
SKY1, SKY2, SPACE, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (14, 18, 40), (96, 170, 90), (20, 24, 40), (255, 90, 60)
LIGHT, GREY, BEAM, OCEAN = (235, 240, 250), (90, 95, 110), (255, 230, 120), (60, 120, 210)
VOICE = ("am_michael", 1.15)
GY, TOPY = 1400, 520                 # ground line and top of the scene

MT = people_mass() / 1e9; V = takeoff(); AT = airtime(); VE = earth_speed(); SH = earth_shift(); E = energy()
MAG = magnitude(); DEN = lux_density(); YRS = airport_years(); RATIO = H_ATOM / SH; NAILX = NAIL / VE
EACH = math.sqrt(LUX_KM2 * 1e6 / N) * 100   # cm, side of each person's square
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip, space?
STAGES = [
    ("people", f"{N / 1e9:.1f} billion", "people, 62 kg each",
     f"There are eight point three billion of us. At sixty-two kilos each, that's five hundred and fifteen million tonnes of people.",
     ((f"{N / 1e9:.1f} bn", "people"), (f"{MT:.0f} Mt", "all of us")), f"Earth is {M_EARTH / people_mass() / 1e12:.0f} trillion times heavier", f"{MT:.0f} Mt of people", False),
    ("place", "Luxembourg", f"everyone in one place",
     "Spread over the globe, the jumps push every which way and mostly cancel. So everyone squeezes into Luxembourg: three people per square metre.",
     ((f"{LUX_KM2:,.0f} km²", "Luxembourg"), (f"{DEN:.1f}", "people per m²")), f"each gets a square {EACH:.0f} cm wide", "all in Luxembourg", False),
    ("jump", f"{H_JUMP * 100:.0f} cm", f"jump, take-off at {V * 3.6:.0f} km/h",
     "Three, two, one, jump! Forty centimetres high. You're in the air for just over half a second.",
     ((f"{V:.1f} m/s", "take-off"), (f"{AT:.2f} s", "in the air")), f"{V * 3.6:.0f} km/h: a jogging pace, straight up", f"{H_JUMP * 100:.0f} cm jump", False),
    ("speed", f"{NAILX:,.0f}×", "slower than your fingernails grow",
     "The Earth gets pushed the other way. It moves five and a half thousand times slower than your fingernails grow.",
     (("1.3 nm/s", "a fingernail grows"), (f"{VE * 1e9:.5f} nm/s", "the Earth")), "for half a second, then it comes back", f"{NAILX:,.0f}× slower than a nail", False),
    ("shift", f"1/{RATIO:,.0f}", "of a hydrogen atom",
     "And how far? One three-thousandth of a hydrogen atom. About twenty protons, side by side.",
     (("0.1 nm", "hydrogen atom"), (f"{SH * 1e9:.6f} nm", "the Earth moves")), f"≈ {SH / PROTON:.0f} protons side by side", f"1/{RATIO:,.0f} of an atom", True),
    ("energy", f"magnitude {MAG:.0f}", "the energy of all the landings",
     "Then everyone lands. Two trillion joules: as much as a magnitude five earthquake. But knees and soil soak up almost all of it: a thud, not a quake.",
     ((f"{E / 1e12:.1f} TJ", "all landings"), (f"M {MAG:.1f}", "same energy")), f"≈ {E / TNT_T:,.0f} tonnes of TNT, spread wide", f"≈ magnitude {MAG:.0f}", False),
    ("home", f"{YRS:.0f} years", "to fly everyone home",
     "Now everyone wants to go home. Through an airport as busy as Atlanta, the world's busiest: seventy-eight years. For a jump of half a second.",
     ((f"{AT:.2f} s", "the jump"), (f"{YRS:.0f} yr", "the queue")), f"Atlanta: {ATL_PAX / 1e6:.0f} million passengers a year", None, False),
]
HOOK = "What if every person on Earth jumped at the same time?"
OUTRO = "Sixty-two kilos each, forty centimetres, all at once. Which what if next?"
ASSUME = "everyone 62 kg · 40 cm jump · all in one place · same instant · 8.3 bn (UN 2026)"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
STARS = [(random.Random(i).randrange(W), random.Random(i + 500).randrange(0, H), random.Random(i + 77).choice((1, 2, 2, 3)), random.Random(i + 9).randrange(120, 230)) for i in range(200)]

def bg(d, space):
    if space:
        d.rectangle([0, 0, W, H], fill=SPACE)
        for x, y, s_, c in STARS: d.ellipse([x - s_ / 2, y - s_ / 2, x + s_ / 2, y + s_ / 2], fill=(c, c, min(255, c + 20)))
        return LIGHT
    for y in range(0, H, 4):
        a = y / H; d.rectangle([0, y, W, y + 4], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
    return INK

def person(d, x, yfeet, hp, air=0.0, col=INK, head=BALL):
    """A stick person; air (0..1) lifts the arms up and straightens the legs for a jump."""
    w = max(2, hp / 26); hr = hp * 0.1; neck = yfeet - hp + 2 * hr; hip = yfeet - hp * 0.47
    sp = hp * (0.12 - 0.06 * air)
    d.line([(x, neck), (x, hip)], fill=col, width=int(w * 1.3))
    d.line([(x, hip), (x - sp, yfeet)], fill=col, width=int(w)); d.line([(x, hip), (x + sp, yfeet)], fill=col, width=int(w))
    sh = neck + hp * 0.06; ay = sh + hp * 0.26 * (1 - 2 * air); ax = hp * (0.12 + 0.06 * air)
    d.line([(x, sh), (x - ax, ay)], fill=col, width=int(w)); d.line([(x, sh), (x + ax, ay)], fill=col, width=int(w))
    d.ellipse([x - hr, neck - 2 * hr, x + hr, neck], fill=head, outline=col, width=max(1, int(w / 2)))

def hop(t):
    """Height (m) of a 40 cm jump t seconds after take-off, looping every 1.6 s (0.57 s in the air)."""
    t = t % 1.6
    return max(0.0, V * t - G * t * t / 2) if t < AT else 0.0

def earth(d, cx, cy, r):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=OCEAN, outline=(150, 190, 255), width=max(1, int(r / 40)))
    for (ox, oy, sr) in ((-0.3, -0.35, 0.28), (0.25, 0.1, 0.33), (-0.2, 0.45, 0.18)):
        d.ellipse([cx + ox * r - sr * r, cy + oy * r - sr * r * 0.7, cx + ox * r + sr * r, cy + oy * r + sr * r * 0.7], fill=GROUND)

def arrow(d, x0, y0, x1, y1, col, w=6):
    d.line([(x0, y0), (x1, y1)], fill=col, width=w); a = math.atan2(y1 - y0, x1 - x0)
    d.polygon([(x1, y1), (x1 - 22 * math.cos(a - 0.45), y1 - 22 * math.sin(a - 0.45)), (x1 - 22 * math.cos(a + 0.45), y1 - 22 * math.sin(a + 0.45))], fill=col)

def crowd_scene(d, el, n=11, hp=150, y=1560):
    d.ellipse([-700, 1380, W + 700, 3400], fill=GROUND)
    for j in range(n):
        x = 60 + j * (W - 120) / (n - 1); ph = (j % 3) * 0.08
        h = hop(el - ph); person(d, x, y - h * 400 - (j % 2) * 30, hp, air=min(1, h / 0.1))

def chips(d, k, txt):
    items = [STAGES[j][6] for j in range(k) if STAGES[j][6]][-3:]
    if items: d.text((W / 2, 405), "  ·  ".join(items), font=font("SemiBold", 28), fill=GREY if txt == INK else (170, 180, 210), anchor="mm")

def card(d, k):
    (a, la), (b, lb) = STAGES[k][4]
    d.rounded_rectangle([90, 1500, W - 90, 1745], radius=40, fill=(255, 255, 255))
    for x, val, lab, col in ((W / 2 - 215, a, la, INK), (W / 2 + 215, b, lb, BALL)):
        d.text((x, 1560), val, font=font("ExtraBold", 54 if len(val) > 9 else 62), fill=col, anchor="mm")
        d.text((x, 1616), lab, font=font("SemiBold", 30), fill=GREY, anchor="mm")
    d.text((W / 2, 1693), STAGES[k][5], font=font("SemiBold", 40), fill=INK, anchor="mm")

def scene(d, k, el, txt):
    key = STAGES[k][0]
    u = smooth((el - 0.5) / 2.5)
    if key == "people":        # a 10 x 10 grid: one figure = 83 million people; the Earth outweighs them
        shown = int(100 * u + 0.999) if u > 0 else 0
        for j in range(shown):
            r_, c_ = divmod(j, 10); person(d, 135 + c_ * 90, 620 + r_ * 72 + 60, 58)
        d.text((W / 2, 1385), f"1 figure = {N / 100 / 1e6:.0f} million people", font=font("SemiBold", 36), fill=INK, anchor="mm")
        if el > 1.2: d.text((W / 2, 1440), f"× {MASS:.0f} kg = {MT:.0f} million tonnes", font=font("Bold", 38), fill=BALL, anchor="mm")
        return
    if key == "place":         # the globe: up points every way; then a 2 x 2 m patch of Luxembourg, seen from above
        cx, cy, r = W / 2, 700, 135
        earth(d, cx, cy, r)
        for j in range(12):
            a = j * math.pi / 6; arrow(d, cx + r * math.cos(a), cy + r * math.sin(a), cx + (r + 62) * math.cos(a), cy + (r + 62) * math.sin(a), BALL, 5)
        d.text((cx, cy + r + 95), "pushes in every direction: they cancel", font=font("SemiBold", 34), fill=INK, anchor="mm")
        if el > 2.0:
            s = 2.0 * 230 / 2   # px per m: a 2 m square, 460 px
            x0, y0 = W / 2 - s, 990
            d.rectangle([x0, y0, x0 + 2 * s, y0 + 2 * s * 0.85], fill=(225, 220, 205), outline=INK, width=3)
            rnd = random.Random(13); m = round(DEN * 4 * 0.85)   # people on 2 m x 1.7 m
            cols = 4; rows = math.ceil(m / cols)
            for j in range(min(m, int((el - 2.0) * 10) + 1)):
                r_, c_ = divmod(j, cols); px = x0 + (c_ + 0.5 + rnd.uniform(-0.15, 0.15)) * 2 * s / cols
                py = y0 + (r_ + 0.5 + rnd.uniform(-0.15, 0.15)) * 2 * s * 0.85 / rows
                d.ellipse([px - 44, py - 30, px + 44, py + 30], fill=(60, 70, 110)); d.ellipse([px - 22, py - 22, px + 22, py + 22], fill=BALL)
            d.text((W / 2, y0 + 2 * s * 0.85 + 30), "2 m", font=font("Bold", 34), fill=INK, anchor="mm")
            d.text((x0 - 18, y0 + s * 0.85), f"{m} people", font=font("Bold", 34), fill=INK, anchor="rm")
        return
    if key == "jump":          # to scale: 1.7 m tall person = 340 px, the 40 cm jump = 80 px
        d.rectangle([0, GY, W, H], fill=GROUND)
        PX = 340 / 1.7
        hgt = hop(el - 1.7) if el > 1.7 else 0.0
        for j, x in enumerate((140, 340, 540, 740)):
            person(d, x, GY - hgt * PX, 340, air=min(1, hgt / 0.1))
        xr = 960; d.line([(xr, GY), (xr, GY - H_JUMP * PX)], fill=BALL, width=6)
        for yy in (GY, GY - H_JUMP * PX): d.line([(xr - 22, yy), (xr + 22, yy)], fill=BALL, width=6)
        d.text((xr, GY - H_JUMP * PX - 40), "40 cm", font=font("Bold", 38), fill=BALL, anchor="mm")
        if el > 1.7:
            t = (el - 1.7) % 1.6
            d.text((W / 2, 700), f"{min(t, AT):.2f} s in the air", font=font("ExtraBold", 66), fill=INK, anchor="mm")
            if t < AT: arrow(d, 40, 1040, 40, 900, BALL, 8)
        d.text((W / 2, 790), "people to scale", font=font("SemiBold", 32), fill=GREY, anchor="mm")
        return
    if key == "speed":         # a fingernail growing, and the Earth's speed as a bar on the same scale
        fx, fy = W / 2, 980
        d.rounded_rectangle([fx - 150, fy - 120, fx + 150, fy + 440], radius=150, fill=(245, 200, 170), outline=INK, width=4)
        grow = 30 * u
        d.rounded_rectangle([fx - 100, fy - 90 - grow, fx + 100, fy + 150], radius=90, fill=(255, 225, 215), outline=INK, width=4)
        d.line([(fx - 95, fy - 70 - grow), (fx + 95, fy - 70 - grow)], fill=(255, 255, 255), width=10)
        y = 620; x0, x1 = 100, W - 100
        d.text((x0, y - 20), "fingernail grows", font=font("Bold", 36), fill=INK, anchor="ls")
        d.rounded_rectangle([x0, y, x0 + (x1 - x0) * u, y + 40], radius=12, fill=INK)
        y = 760
        d.text((x0, y - 20), "the Earth moves", font=font("Bold", 36), fill=BALL, anchor="ls")
        ww = (x1 - x0) / NAILX
        d.rectangle([x0, y, x0 + max(1, ww), y + 40], fill=BALL)
        arrow(d, x0 + 160, y + 20, x0 + 20, y + 20, BALL, 5)
        d.text((x0 + 180, y + 20), f"this thin: 1/{NAILX:,.0f} of the bar", font=font("SemiBold", 32), fill=INK, anchor="lm")
        return
    if key == "shift":         # a hydrogen atom, then a zoom onto the Earth's whole shift with 20 protons along it
        cx, cy, r = W / 2, 720, 170
        for j in range(6, 0, -1):
            c = int(40 + 25 * j); d.ellipse([cx - r * j / 6, cy - r * j / 6, cx + r * j / 6, cy + r * j / 6], fill=(c, c + 20, min(255, c + 90)))
        d.ellipse([cx - 4, cy - 4, cx + 4, cy + 4], fill=BALL)
        d.text((cx + r + 20, cy - 60), "hydrogen", font=font("Bold", 36), fill=txt, anchor="lm")
        d.text((cx + r + 20, cy - 15), "atom", font=font("Bold", 36), fill=txt, anchor="lm")
        d.text((cx + r + 20, cy + 30), "0.1 nm", font=font("SemiBold", 32), fill=(170, 180, 210), anchor="lm")
        if el > 1.2:
            uu = smooth((el - 1.2) / 1.2)
            by0, by1 = 1040, 1300
            d.line([(cx - 3, cy + 3), (90, by0)], fill=(170, 175, 190), width=2); d.line([(cx + 3, cy + 3), (W - 90, by0)], fill=(170, 175, 190), width=2)
            d.rectangle([90, by0, W - 90, by1], outline=(170, 175, 190), width=3)
            L = (W - 260) * uu; xs = 130
            d.line([(xs, 1170), (xs + L, 1170)], fill=BEAM, width=6)
            pr = (W - 260) / (SH / PROTON) / 2
            for j in range(int(SH / PROTON * uu)):
                px = xs + pr + j * 2 * pr; d.ellipse([px - pr + 2, 1170 - pr + 2, px + pr - 2, 1170 + pr - 2], fill=BALL)
            d.text((W / 2, 1250), f"zoomed in {(W - 260) * RATIO / (2 * r):,.0f}×: the Earth's whole move", font=font("SemiBold", 32), fill=LIGHT, anchor="mm")
            d.text((W / 2, 1090), f"{SH / PROTON:.0f} protons", font=font("Bold", 36), fill=BALL, anchor="mm")
        return
    if key == "energy":        # everyone lands; a seismograph draws the thud
        d.rectangle([0, GY, W, H], fill=GROUND)
        land = 1.4
        for j in range(14):
            x = 50 + j * 75; tt = el - land + AT
            h = max(0.0, V * tt - G * tt * tt / 2) if 0 < tt < AT else 0.0
            if el < land - AT: h = 0
            person(d, x, GY - h * 250, 120, air=min(1, h / 0.1))
        x0, x1, ym = 80, W - 80, 880
        d.rounded_rectangle([60, 640, W - 60, 1120], radius=24, fill=(255, 255, 255), outline=INK, width=3)
        d.text((90, 680), "seismograph", font=font("Bold", 32), fill=GREY, anchor="lm")
        tnow = el; pts = []
        for i in range(300):
            ts = tnow - 3.0 + i / 100; x = x0 + (x1 - x0) * i / 300
            a = 0.0
            if ts > land: a = 170 * math.exp(-(ts - land) * 1.6) * math.sin((ts - land) * 38)
            a += 3 * math.sin(ts * 51) * math.sin(ts * 7)
            pts.append((x, ym - a))
        d.line(pts, fill=BALL, width=4)
        if el > land + 0.2: d.text((W / 2, 1070), f"{E / 1e12:.1f} trillion joules", font=font("ExtraBold", 46), fill=INK, anchor="mm")
        return
    if key == "home":          # a queue to the airport; one plane after another; the years tick up
        d.rectangle([0, GY, W, H], fill=GROUND)
        d.rectangle([700, GY - 220, 1040, GY], fill=(230, 232, 238), outline=INK, width=4)
        d.rectangle([700, GY - 250, 1040, GY - 220], fill=INK)
        d.text((870, GY - 235), "AIRPORT", font=font("Bold", 26), fill=LIGHT, anchor="mm")
        d.rectangle([930, GY - 360, 980, GY - 250], fill=(230, 232, 238), outline=INK, width=4)
        for j in range(26):     # the queue, shuffling forward
            sh = (el * 40) % 26
            x = 660 - ((j * 26 - sh) % 660); row = 0
            person(d, x, GY - 4, 70, col=(40, 46, 70), head=BALL if j % 5 == 0 else (255, 200, 160))
        t = (el * 0.7) % 1.0     # a plane taking off over and over
        px, py = 760 + t * 500, 720 - t * 260
        d.polygon([(px - 70, py + 8), (px + 70, py - 8), (px + 80, py), (px - 60, py + 18)], fill=LIGHT, outline=INK)
        d.polygon([(px - 10, py + 4), (px + 20, py), (px - 20, py + 50)], fill=INK)
        yr = YRS * u
        d.text((360, 760), f"{yr:.0f} years", font=font("ExtraBold", 76), fill=INK, anchor="mm")
        d.text((360, 840), f"at {ATL_PAX / 365 / 1000:.0f},000 people a day", font=font("SemiBold", 34), fill=GREY, anchor="mm")
        # a life bar: the queue takes longer than most lives (world life expectancy ~73)
        x0, x1, y = 80, W - 80, 960; s = (x1 - x0) / 80
        d.rounded_rectangle([x0, y, x1, y + 36], radius=18, fill=(255, 255, 255), outline=INK, width=3)
        d.rounded_rectangle([x0, y, x0 + max(36, yr * s), y + 36], radius=18, fill=BALL)
        for a in (0, 20, 40, 60, 80):
            d.text((x0 + a * s, y + 70), str(a), font=font("Bold", 30), fill=INK, anchor="mm")
        d.text((W / 2, y + 115), "years", font=font("SemiBold", 30), fill=GREY, anchor="mm")
        return

def frame(i, plan):
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    if kind == "hook":
        txt = bg(d, False); earth(d, W / 2, 880, 260)
        for j in range(16):     # tiny people standing on the globe, all jumping "up"
            a = -math.pi / 2 + (j - 7.5) * 0.19; h = hop(el - 0.1 - (j % 4) * 0.02) * 60
            px, py = W / 2 + (262 + h) * math.cos(a), 880 + (262 + h) * math.sin(a)
            d.ellipse([px - 9, py - 9, px + 9, py + 9], fill=BALL, outline=INK, width=2)
        crowd_scene(d, el)
        for j, part in enumerate(["every person on Earth", "jumped at once?"]):
            d.text((W / 2, 260 + j * 120), part, font=font("ExtraBold", 84 if j == 0 else 104), fill=INK if j != 1 else BALL, anchor="mm")
    elif kind == "stage":
        txt = bg(d, STAGES[k][7]); scene(d, k, el, txt)
        d.text((W / 2, 235), STAGES[k][1], font=font("ExtraBold", 112), fill=txt, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=font("SemiBold", 46), fill=BALL, anchor="mm")
        chips(d, k, txt)
        if el > 1.2: card(d, k)
    else:
        txt = bg(d, False); earth(d, W / 2, 900, 230); crowd_scene(d, el)
        for j, part in enumerate([f"Earth moved: 1/{RATIO:,.0f} of an atom", f"Going home: {YRS:.0f} years", "Which what if next?"]):
            d.text((W / 2, 260 + j * 130), part, font=font("ExtraBold", 64 if j == 0 else 84), fill=BALL if j == 1 else txt, anchor="mm")
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=txt, anchor="mm")
    bgc = im.getpixel((W // 2, 1855)); lum = 0.3 * bgc[0] + 0.59 * bgc[1] + 0.11 * bgc[2]
    d.text((W / 2, 1855), ASSUME, font=font("Medium", 27), fill=(30, 40, 30) if lum > 120 else (225, 228, 235), anchor="mm")
    return im

def save(args):
    i, plan = args; frame(i, plan).save(f"{D}/f/{i:05d}.jpg", quality=90)

def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))

def srt(lines_at, path):
    def ts(x):
        ms = int(round(x * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    open(path, "w").write("\n".join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{txt}\n" for i, (a, b, txt) in enumerate(lines_at)))

if __name__ == "__main__":
    os.makedirs(f"{D}/f", exist_ok=True)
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
        t += L + lead + 0.35
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--sheet" in sys.argv:   # contact sheet: 2 frames per segment
        ts_ = [s_ + f * (e - s_) for (s_, e, _, _) in plan for f in (0.35, 0.92)]
        ims = [frame(int(x * FPS), plan).resize((270, 480)) for x in ts_]
        cols = 8; sheet = Image.new("RGB", (cols * 270, math.ceil(len(ims) / cols) * 480), "white")
        for j, im in enumerate(ims): sheet.paste(im, ((j % cols) * 270, (j // cols) * 480))
        sheet.save(f"{D}/sheet.jpg", quality=85); print(plan, total); sys.exit()
    if "--frames" in sys.argv:
        for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(",")): frame(int(x * FPS), plan).save(f"{D}/check_{x:.1f}.jpg", quality=88)
        print(plan, total); sys.exit()
    [os.remove(f"{D}/f/{f}") for f in os.listdir(f"{D}/f")]
    with Pool(4) as pool: list(pool.imap_unordered(save, [(i, plan) for i in range(int(total * FPS))], chunksize=8))
    ins, flt = [], []
    for j, (p, at) in enumerate(voice):
        ins += ["-i", p]; flt.append(f"[{j}:a]adelay={int(at*1000)}|{int(at*1000)}[v{j}]")
    n = len(voice); ws = []
    SFX = "/home/user/ai-workflow/productions/blackbox/sfx/sfx_{}.mp3"
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        fx = [("wind", s_ + 0.3, 0.3, 1.2), ("chime", s_ + 1.2, 0.35, 1.4)]   # a whoosh as the scene changes, a chime for the numbers
        if STAGES[k][0] == "jump": fx.append(("hit", s_ + 1.7 + AT, 0.35, 1.2))      # the first landing
        if STAGES[k][0] == "energy": fx.append(("hit", s_ + 1.4, 0.5, 1.6))        # the thud
        if STAGES[k][0] == "home": fx.append(("spool", s_ + 0.8, 0.25, 2.5))        # a jet taking off
        for name, at, vol, ln in fx:
            ins += ["-i", SFX.format(name)]
            flt.append(f"[{n + len(ws)}:a]atrim=0:{ln},afade=t=out:st={ln - 0.3}:d=0.3,volume={vol},adelay={int(at*1000)}|{int(at*1000)}[w{len(ws)}]"); ws.append(1)
    ins += ["-i", f"{D}/music.mp3"]; mi = n + len(ws)
    flt.append(f"[{mi}:a]aloop=loop=-1:size=2e9,atrim=0:{total:.2f},volume=0.12,afade=t=out:st={total-1.5:.2f}:d=1.5[m]")
    flt.append("".join(f"[v{j}]" for j in range(n)) + "".join(f"[w{j}]" for j in range(len(ws))) + f"[m]amix=inputs={n + len(ws) + 1}:normalize=0,atrim=0:{total:.2f},loudnorm=I=-14:TP=-1.5[a]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", ";".join(flt), "-map", "[a]", f"{D}/audio.wav"], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{D}/f/%05d.jpg", "-i", f"{D}/audio.wav", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-shortest", f"{D}/whatif_jump_all.mp4"], check=True)
    srt(subs, f"{D}/whatif_jump_all.srt")
    [os.remove(f"{D}/f/{f}") for f in os.listdir(f"{D}/f")]   # frames are big; the mp4 is what we keep
    print("total", round(total, 1))
