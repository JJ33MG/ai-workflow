"""What If 21 (13 Dec): "What if sound could travel through space: how loud would the Sun be?" The Sun's 3.8e26 W, of
which about 1 part in 10,000 leaves its surface as sound (acoustic flux ~6,400 W/m2, Sunrise/IMaX, Bello Gonzalez et al.
2010); spread over the 1 au sphere that is 0.14 W/m2 at Earth = 111 dB: louder than a concert, everywhere the Sun shines;
safe for about a minute a day (NIOSH); and at the speed of sound the roar needs 13.8 years to get here (today's noise left
the Sun in Feb 2013, sunlight takes 8 min 19 s). A thought experiment: space filled with air, nothing lost on the way,
the Sun's very low hum (5-10 mHz) made audible. Every number computed two ways in physics_hear_sun.py.
Values: IAU 2015 B3 / NASA Sun fact sheet (3.828e26 W, 695,700 km), IAU 2012 (au), NASA (1361 W/m2), Bello Gonzalez et al.
2010 ApJ 723 L134, American Academy of Audiology noise chart (2023), NIOSH 1998 (85 dBA 8 h, 3 dB exchange rate).
The camera grows (one red dot to 10,000; the Sun to the Earth; the dB meter up to a jet); earlier answers stay as small
chips under the title; space background for the space steps, light sky and green for the steps on Earth."""
import math, os, random, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_hear_sun import (L_SUN, AU, R_SUN, F_AC, C_AIR, CHART, surface_flux, fraction, sound_power, sphere_ratio,
                              intensity, db, niosh_s, sound_years, light_s, left, NOW)
D = "/tmp/claude-0/whatif21"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, SPACE, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (14, 18, 40), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, SUNC, EARTHC, DIM = (90, 95, 110), (250, 250, 252), (255, 205, 70), (70, 140, 230), (150, 160, 185)
VOICE = ("am_michael", 1.15)
GY = 1400

I, DB, PW, SHARE = intensity(), db(intensity()), sound_power(), fraction()
SAFE = niosh_s(DB); YEARS = sound_years(); LEFT = left(); LS = light_s()
MONTHS = ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")
LEFT_TXT = f"{MONTHS[int((LEFT % 1) * 12)]} {int(LEFT)}"
BULBS = L_SUN / 100
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip, space?
STAGES = [
    ("power", "383 trillion trillion W", "the Sun's power, every second",
     "The Sun puts out three hundred and eighty-three trillion trillion watts. Four trillion trillion light bulbs.",
     (("3.8 × 10²⁶ W", "NASA"), (f"{BULBS / 1e24:.0f} × 10²⁴", "100-watt bulbs")), "four trillion trillion light bulbs", "Sun: 3.8×10²⁶ W", True),
    ("share", f"{PW / 1e21:.0f} billion trillion W", "of it is sound: 1 in 10,000",
     "Most of it is light. But its boiling surface also roars: one part in ten thousand is sound.",
     ((f"{F_AC:,.0f} W/m²", "sound at the surface"), (f"{surface_flux() / 1e6:.0f} million W/m²", "light at the surface")),
     "measured by the Sunrise telescope (2010)", f"sound: {PW / 1e21:.0f}×10²¹ W", True),
    ("spread", f"{I:.2f} W per m²", "after 150 million km",
     "That roar spreads out over a hundred and fifty million kilometres. Here, a seventh of a watt per square metre.",
     (("150 million km", "Sun → Earth"), (f"{sphere_ratio() / 1e6:.0f} million ×", "Earth's surface")), "a seventh of a watt per square metre", f"{I:.2f} W/m²", True),
    ("db", f"{DB:.0f} decibels", "everywhere the Sun shines",
     "That is a hundred and eleven decibels. A conversation: sixty. A lawnmower: ninety. A concert: a hundred and ten. The Sun beats the concert, everywhere.",
     (("60 dB", "a conversation"), ("90 dB", "a lawnmower")), "louder than a concert (110 dB)", f"{DB:.0f} dB", False),
    ("safe", "about 1 minute", f"a day is safe at {DB:.0f} dB",
     "Hearing experts say that is safe for about one minute a day. Then your ears have had enough.",
     (("85 dB", "safe for 8 hours"), ("+3 dB", "half the time")), f"26 dB more: about {round(2 ** ((DB - 85) / 3), -1):.0f}× less time", "safe: 1 min a day", False),
    ("time", f"{YEARS:.1f} years", "for the roar to reach us",
     "The surprise: sound is slow. The roar needs almost fourteen years to get here. Today's noise left the Sun in 2013. Sunlight: eight minutes.",
     ((f"{C_AIR:.0f} m/s", "speed of sound"), (f"{int(LS // 60)} min {LS % 60:.0f} s", "for sunlight")), f"today's roar left the Sun in {LEFT_TXT}", None, True),
]
HOOK = "What if sound could travel through space? How loud would the Sun be?"
OUTRO = "A thought experiment: space filled with air, and the Sun's hum made audible. Which what if next?"
ASSUME = "thought experiment · space filled with air · sound ≈ 1/10,000 of the Sun's power"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)
STARS = [(random.Random(i).randrange(W), random.Random(i + 500).randrange(0, H), random.Random(i + 77).choice((1, 2, 2, 3)),
          random.Random(i + 9).randrange(120, 230)) for i in range(220)]

def bg(d, space):
    if space:
        d.rectangle([0, 0, W, H], fill=SPACE)
        for x, y, s_, c in STARS: d.ellipse([x - s_ / 2, y - s_ / 2, x + s_ / 2, y + s_ / 2], fill=(c, c, min(255, c + 20)))
        return LIGHT
    for y in range(0, H, 4):
        a = y / H; d.rectangle([0, y, W, y + 4], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
    return INK

def ground(d): d.rectangle([0, GY, W, H], fill=GROUND)
def dot(d, x, y, r, col): d.ellipse([x - r, y - r, x + r, y + r], fill=col)
def glow(d, x, y, r, col, base=SPACE):
    for k in range(4, 0, -1):
        c = tuple(int(col[j] * (0.2 + 0.15 * (4 - k)) + base[j] * (0.8 - 0.15 * (4 - k))) for j in range(3)) if k > 1 else col
        dot(d, x, y, r * (1 + 0.35 * (k - 1)), c)
def ball(d, x, y, r):
    dot(d, x, y, r, BALL)
    if r > 8: d.ellipse([x - r * 0.55, y - r * 0.6, x - r * 0.15, y - r * 0.2], fill=(255, 170, 150))
def label(d, x, y, txt, col, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)

def sound_arcs(d, x, y, r0, n, el, col, a0=0, a1=360, width=4, gap=46):
    """Rings of sound moving outward from (x, y)."""
    for j in range(n):
        r = r0 + ((el * 60 + j * gap) % (n * gap))
        d.arc([x - r, y - r, x + r, y + r], a0, a1, fill=col, width=width)

def sun(d, x, y, r, el, base=SPACE):
    glow(d, x, y, r, SUNC, base)
    for k in range(12):
        a = k * math.pi / 6 + el * 0.3
        d.line([(x + math.cos(a) * r * 1.15, y + math.sin(a) * r * 1.15), (x + math.cos(a) * r * 1.4, y + math.sin(a) * r * 1.4)], fill=SUNC, width=max(2, int(r / 14)))

def person(d, x, y, s=1.0, col=INK, ear=True):
    dot(d, x, y - 150 * s, 26 * s, col)
    d.line([(x, y - 124 * s), (x, y - 50 * s)], fill=col, width=int(10 * s))
    d.line([(x, y - 50 * s), (x - 26 * s, y)], fill=col, width=int(10 * s)); d.line([(x, y - 50 * s), (x + 26 * s, y)], fill=col, width=int(10 * s))
    d.line([(x, y - 110 * s), (x - 34 * s, y - 70 * s)], fill=col, width=int(9 * s))
    if ear: d.line([(x, y - 110 * s), (x + 30 * s, y - 128 * s), (x + 24 * s, y - 152 * s)], fill=col, width=int(9 * s), joint="curve")

def bulb(d, x, y, s=1.0):
    glow(d, x, y, 26 * s, (255, 236, 150))
    d.rectangle([x - 12 * s, y + 22 * s, x + 12 * s, y + 42 * s], fill=DIM)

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

def fmt_km(x):
    if x >= 1e6: return f"{x / 1e6:,.0f} million km" if x >= 1e7 else f"{x / 1e6:.1f} million km"
    return f"{x:,.0f} km"

# the icons on the decibel meter
def icon_talk(d, x, y):
    for dx, c in ((-22, INK), (22, GREY)): dot(d, x + dx, y, 14, c)
    d.rounded_rectangle([x - 4, y - 46, x + 40, y - 22], radius=10, outline=INK, width=3)
def icon_mower(d, x, y):
    d.rounded_rectangle([x - 34, y - 18, x + 24, y + 6], radius=6, fill=BALL)
    for wx in (x - 22, x + 14): dot(d, wx, y + 8, 9, INK)
    d.line([(x - 30, y - 16), (x - 54, y - 44)], fill=INK, width=4); d.line([(x - 62, y - 44), (x - 46, y - 44)], fill=INK, width=5)
def icon_concert(d, x, y):
    for dx in (-22, 22):
        d.rectangle([x + dx - 16, y - 22, x + dx + 16, y + 18], fill=INK)
        dot(d, x + dx, y - 10, 7, GREY); dot(d, x + dx, y + 7, 9, GREY)
def icon_jet(d, x, y):
    d.rounded_rectangle([x - 46, y - 7, x + 46, y + 7], radius=7, fill=LIGHT, outline=INK, width=2)
    d.polygon([(x - 4, y), (x - 24, y + 14), (x - 12, y + 14), (x + 16, y)], fill=(215, 220, 232), outline=INK)
    d.polygon([(x - 40, y - 5), (x - 50, y - 20), (x - 42, y - 20), (x - 30, y - 5)], fill=BALL)
ICONS = (icon_talk, icon_mower, icon_concert, icon_jet)

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "power":       # the Sun, and the bulbs it would take
        sun(d, W / 2, 900, 200 + 8 * math.sin(el * 2), el)
        n = int(min(12, 12 * smooth((el - 1.4) / 2.0)))
        for j in range(n): bulb(d, 150 + j * 71, 1290, 0.85)
        if n: d.text((W / 2, 1385), "× 4 000 000 000 000 000 000 000 000", font=fit(d, "× 4 000 000 000 000 000 000 000 000", "ExtraBold", 44, W - 100), fill=LIGHT, anchor="mm")
        return
    if key == "share":       # one red dot, then the camera grows: 1 of 10,000
        N, jr, ir = 100, 63, 41
        c = math.exp(lerp(math.log(150), math.log(7), smooth((el - 0.6) / 3.2)))
        fx, fy = W / 2 - 350 + jr * 7 + 3.5, 960 - 350 + ir * 7 + 3.5
        u = smooth((el - 0.6) / 3.2); px, py = lerp(W / 2, fx, u), lerp(960, fy, u)
        rad = max(1.2, c * 0.36)
        j0, j1 = max(0, int(jr - (px - 40) / c) - 1), min(N - 1, int(jr + (W - 40 - px) / c) + 1)
        i0, i1 = max(0, int(ir - (py - 470) / c) - 1), min(N - 1, int(ir + (1460 - py) / c) + 1)
        for i_ in range(i0, i1 + 1):
            y = py + (i_ - ir) * c
            if not 470 < y < 1460: continue
            for j_ in range(j0, j1 + 1):
                x = px + (j_ - jr) * c
                if 40 < x < W - 40 and (i_, j_) != (ir, jr): dot(d, x, y, rad, SUNC)
        ball(d, px, py, max(5, rad * 1.1))
        if c < 40: d.ellipse([px - 22, py - 22, px + 22, py + 22], outline=BALL, width=4)
        if el > 3.6: d.text((W / 2, 1400), "10,000 dots · 1 red one = sound", font=font("Bold", 38), fill=LIGHT, anchor="mm")
        return
    if key == "spread":      # the camera grows from the Sun to the Earth; rings of sound spread out
        y = 960; x0, x1 = 130, W - 130
        span = math.exp(lerp(math.log(14 * R_SUN), math.log(AU * 1.08), smooth((el - 0.4) / 4.0)))
        s = (x1 - x0) / span; rs = max(6, R_SUN * s)
        rmax = AU * 1.25 * s
        for j in range(5):    # rings travelling out, kept between the title block and the distance bar
            r = rs + ((el * 0.18 + j / 5) % 1) * rmax
            a = math.degrees(math.asin(min(1, 120 / max(r, 1))))
            d.arc([x0 - r, y - r, x0 + r, y + r], -a, a, fill=(255, 140, 110), width=3)
        glow(d, x0, y, rs, SUNC); label(d, x0, y + rs + 40 if rs < 300 else y + 60, "Sun", SUNC, 34)
        xe = x0 + AU * s
        if xe < W - 60:
            dot(d, xe, y, 9, EARTHC); label(d, xe, y - 46, "Earth", EARTHC, 34)
            d.line([(x0, y + 150), (xe, y + 150)], fill=LIGHT, width=3)
            for xx in (x0, xe): d.line([(xx, y + 135), (xx, y + 165)], fill=LIGHT, width=3)
            d.text(((x0 + xe) / 2, y + 200), "150 million km", font=font("ExtraBold", 44), fill=LIGHT, anchor="mm")
        else:
            d.text((W - 60, y), "→ Earth", font=font("ExtraBold", 40), fill=EARTHC, anchor="rm")
        d.text((W / 2, 1290), "screen width:", font=font("SemiBold", 32), fill=DIM, anchor="mm")
        d.text((W / 2, 1345), fmt_km(span * W / (x1 - x0) / 1000), font=font("ExtraBold", 52), fill=LIGHT, anchor="mm")
        return
    if key == "db":          # the decibel meter, its top growing; the red ball climbs to 111
        ground(d); person(d, 900, GY - 10, 1.0)
        lv = lerp(0, DB, smooth((el - 0.4) / 6.5))
        top = 70 if lv < 55 else lerp(70, 130, smooth((lv - 55) / 40))
        yb, yt, xm = 1330, 560, 260
        Y = lambda v: yb - (yb - yt) * v / top
        d.rounded_rectangle([xm - 24, yt - 20, xm + 24, yb + 20], radius=24, fill=(255, 255, 255), outline=INK, width=3)
        d.rounded_rectangle([xm - 14, Y(lv), xm + 14, yb + 10], radius=14, fill=BALL)
        for v in range(0, int(top) + 1, 10):
            yy = Y(v)
            if yy < yt - 1: continue
            d.line([(xm - 40, yy), (xm - 26, yy)], fill=INK, width=3); label(d, xm - 52, yy, f"{v}", INK, 28, "rm", "SemiBold")
        label(d, xm - 52, yt - 60, "dB", INK, 30, "rm")
        for (name, v), ic in zip(CHART, ICONS):
            if v > top: continue
            yy = Y(v); seen = lv >= v - 1
            col = INK if seen else GREY
            d.line([(xm + 26, yy), (xm + 70, yy)], fill=col, width=3)
            ic(d, xm + 120, yy)
            label(d, xm + 180, yy, f"{name}  {v}", col, 34, "lm", "Bold" if seen else "SemiBold")
        yy = Y(lv); ball(d, xm, yy, 30)
        if lv > DB - 0.5:
            d.rounded_rectangle([680, yy - 30, 1030, yy + 30], radius=18, fill=BALL)
            label(d, 855, yy, f"the Sun  {DB:.0f} dB", LIGHT, 36, "mm", "ExtraBold")
        sun(d, 960, 500, 42, el, SKY1)
        sound_arcs(d, 960, 500, 66, 3, el, (255, 255, 255), 150, 210, 4, 28)
        return
    if key == "safe":        # NIOSH: every 3 dB more halves the safe time, to scale
        rows = [(85 + 3 * j, 8 * 3600 / 2 ** j) for j in range(9)] + [(DB, SAFE)]
        x0, x1, y0 = 90, W - 90, 520
        n = min(len(rows), int(1 + smooth((el - 0.3) / 4.5) * (len(rows) - 1) + 0.999))
        for j, (lv, sec) in enumerate(rows[:n]):
            yy = y0 + j * 84; last = j == len(rows) - 1
            w = max(5, (x1 - x0) * sec / (8 * 3600))
            d.rounded_rectangle([x0, yy, x1, yy + 34], radius=17, fill=(255, 255, 255))
            d.rounded_rectangle([x0, yy, x0 + w, yy + 34], radius=min(17, int(w / 2)), fill=BALL if last else INK)
            t = f"{sec / 3600:g} hours" if sec >= 3600 else f"{sec / 60:g} min" if sec >= 120 else f"{sec:.0f} s"
            if j and not last and sec >= 120: t = f"{sec / 3600:.0f} h" if sec >= 3600 else f"{sec / 60:.1f} min".replace(".0 ", " ")
            if last: t = "about 1 min"
            label(d, x0, yy - 8, f"{lv:.0f} dB" if not last else f"the Sun {lv:.0f} dB", BALL if last else INK, 30, "ls", "Bold")
            label(d, x1, yy - 8, t, BALL if last else INK, 30, "rs", "ExtraBold")
        return
    if key == "time":        # light zips across; the red ball of sound crawls for 13.8 years
        sx, ex, y = 150, W - 130, 1000
        sun(d, sx, y, 60, el); label(d, sx, y + 110, "Sun", SUNC, 34)
        dot(d, ex, y, 22, EARTHC); label(d, ex, y + 60, "Earth", EARTHC, 34)
        d.line([(sx + 80, y), (ex - 30, y)], fill=(60, 66, 96), width=3)
        lp = smooth((el - 0.6) / 0.5)
        if 0.6 < el < 1.6:
            qx = lerp(sx + 80, ex - 30, lp); d.line([(sx + 80, y - 4), (qx, y - 4)], fill=(255, 240, 160), width=6)
        if el > 1.1: label(d, ex - 10, y - 140, f"light: {int(LS // 60)} min {LS % 60:.0f} s", (255, 240, 160), 34, "rm")
        p = smooth((el - 1.4) / 9.0)
        bx = lerp(sx + 80, ex - 30, p)
        d.line([(sx + 80, y + 4), (bx, y + 4)], fill=BALL, width=6); ball(d, bx, y, 20)
        yr = LEFT + YEARS * p
        d.text((W / 2, 700), f"{MONTHS[min(11, int((yr % 1) * 12))]} {int(yr)}", font=font("ExtraBold", 96), fill=LIGHT, anchor="mm")
        d.text((W / 2, 800), "the roar leaves the Sun" if p < 0.04 else "the roar arrives: today" if p > 0.985 else "the roar on its way",
               font=font("SemiBold", 40), fill=(255, 160, 140), anchor="mm")
        d.text((W / 2, 1250), f"sound is {round(299792458 / C_AIR, -3):,.0f}× slower than light", font=font("Bold", 36), fill=DIM, anchor="mm")
        return

def hook_scene(d, el):
    ground(d)
    person(d, 300, GY - 10, 1.4)
    sun(d, 820, 760, 120, el, SKY1)
    sound_arcs(d, 820, 760, 150, 5, el, (255, 255, 255), 110, 190, 5, 50)
    ball(d, 470 + 18 * math.sin(el * 3), GY - 40, 34)

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    space = kind == "stage" and STAGES[k][7]
    txt = bg(d, space)
    if kind == "hook":
        hook_scene(d, el)
        for j, part in enumerate(["sound could travel", "through space?", "How loud is the Sun?"]):
            d.text((W / 2, 250 + j * 112), part, font=fit(d, part, "ExtraBold", 96, W - 70), fill=BALL if j == 2 else INK, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=txt, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, DIM if space else GREY)
        if el > 1.2: card(d, k)
    else:
        ground(d); person(d, 860, GY - 10, 1.0); sun(d, 180, 1150, 60, el + 5, SKY1)
        for j, part in enumerate([f"{DB:.0f} dB, everywhere", f"{YEARS:.0f} years on its way", "Which what if next?"]):
            d.text((W / 2, 250 + j * 112), part, font=fit(d, part, "ExtraBold", 92 if j == 0 else 76, W - 80), fill=BALL if j == 0 else txt, anchor="mm")
        d.rounded_rectangle([90, 560, W - 90, 1000], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 615), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("space filled with air", "nothing lost on the way", "the Sun's real hum is far too low to hear",
                               "sound ≈ 1/10,000 of the Sun's power")):
            d.text((140, 690 + j * 75), "· " + a, font=fit(d, "· " + a, "SemiBold", 38, W - 300), fill=GREY, anchor="lm")
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=txt, anchor="mm")
    d.text((W / 2, 1855), ASSUME, font=fit(d, ASSUME, "Medium", 28, W - 60), fill=DIM if space else (30, 40, 30), anchor="mm")
    im.save(f"{D}/f/{i:05d}.jpg", quality=90)

def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))

def srt(lines_at, path):
    def ts(x):
        ms = int(round(x * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    open(path, "w").write("\n".join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{txt}\n" for i, (a, b, txt) in enumerate(lines_at)))

if __name__ == "__main__":
    os.makedirs(f"{D}/f", exist_ok=True)
    if not os.environ.get("KEEP") and not AUDIO_ONLY: [os.remove(f"{D}/f/{f}") for f in os.listdir(f"{D}/f")]  # KEEP=1: only draw missing frames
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
        extra = {"s1": 0.5, "s3": 0.5, "s5": 0.9}.get(key, 0.35)    # time to see the grid, the meter, the roar arrive
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    # one sound effect per step: whooshes and thuds only (mix.py refuses anything tonal)
    FX = {"power": ("wind", 0.2), "share": ("hit", 3.8), "spread": ("wind", 0.4), "db": ("hit", 6.9), "safe": ("wind", 0.2), "time": ("wind", 1.4)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_hear_sun.mp4", FPS)
    srt(subs, f"{D}/whatif_hear_sun.srt")
    print("total", round(total, 1))
