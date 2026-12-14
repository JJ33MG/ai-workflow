"""What If 22 (14 Dec): "What if you could catch one lightning bolt: how long would it power your home?" One typical flash
carries about a billion joules (NWS: "The average flash could light an incandescent 100-watt light bulb for more than
3 months"; 1/2 Q V with NOAA's 300 million volts and Berger's 7.5 C gives 1.1 billion J) = 278 kWh: 18,000 phone charges
(about 49 years of one a day), 3,000 kettles, 1,543 km in an electric car (farther than London to Rome), and an average
US home (EIA 2022: 10,791 kWh a year, 29.5 kWh a day) for 9.4 days. The surprise: about 44 flashes strike Earth every
second (NASA OTD, Christian et al. 2003); all of them, caught perfectly, are 44 GW: power for only about 36 million homes.
A thought experiment: nothing can catch a flash, it is over in a split second and most of it becomes heat, light and
thunder. Every number computed two ways in physics_lightning.py.
The camera grows (one red phone to 18,000; one red kettle to 3,000; London to past Rome; a day calendar; the whole Earth);
earlier answers stay as small chips under the title; light sky and green for the steps on Earth, space for the last."""
import math, os, random, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_lightning import (E_FLASH, FLASH_RATE, LONDON, PARIS, ROME, kwh, bulb_days, phone_wh, phones, kettles,
                               kettle_j, ev_km, home_day, home_days, homes_all, world_w, haversine, per_year, half_qv, KWH)
D = "/tmp/claude-0/whatif22"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, SPACE, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (14, 18, 40), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BOLT, EARTHC, DIM, CLOUD = (90, 95, 110), (250, 250, 252), (255, 236, 120), (70, 140, 230), (150, 160, 185), (95, 104, 128)
VOICE = ("am_michael", 1.15)
GY = 1400

KWH1 = kwh(); PH = phones(); KT = kettles(); KM = ev_km(); DAYS = home_days(); HOMES = homes_all()
LR, LP = haversine(LONDON, ROME), haversine(LONDON, PARIS)
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip, space?
STAGES = [
    ("flash", "1 billion joules", "in one lightning flash",
     "A typical lightning flash carries about one billion joules. The weather service says: enough for a hundred-watt bulb, for more than three months.",
     (("10⁹ J", "one flash"), (f"{bulb_days() / 30.44:.1f} months", "a 100-watt bulb")), "NWS: \"more than 3 months\"", "1 billion J", False),
    ("kwh", f"{KWH1:.0f} kWh", "on your electricity bill",
     "On your electricity bill, that is two hundred and seventy-eight kilowatt hours.",
     (("1 kWh", "3.6 million J"), (f"{KWH1:.0f} kWh", "one flash")), "1 billion ÷ 3.6 million", f"{KWH1:.0f} kWh", False),
    ("phone", f"{round(PH, -3):,.0f} phone charges", f"one a day: about {PH / 365.25:.0f} years",
     "Enough to charge a phone eighteen thousand times. One charge a day: about forty-nine years.",
     ((f"{phone_wh():.1f} Wh", "one phone battery"), (f"{PH / 365.25:.0f} years", "one charge a day")), "4,000 mAh × 3.85 V", f"{round(PH, -3) / 1000:.0f},000 phones", False),
    ("kettle", f"{round(KT, -2):,.0f} kettles", "1 litre each, cold to boiling",
     "Or boil three thousand kettles of water.",
     (("1 litre", "20 → 100 °C"), (f"{kettle_j() / KWH:.3f} kWh", "per kettle")), "every joule into the water", f"{round(KT, -2):,.0f} kettles", False),
    ("ev", f"{KM:,.0f} km", "in an electric car",
     "Or drive an electric car fifteen hundred kilometres. Farther than London to Rome.",
     (("18 kWh", "per 100 km"), (f"{LR:,.0f} km", "London → Rome")), "as the crow flies", f"{KM:,.0f} km", False),
    ("home", f"{DAYS:.1f} days", "for an average home",
     "And your home? An average home uses about thirty kilowatt hours a day. So one bolt: about nine days.",
     ((f"{home_day():.1f} kWh", "a home, per day"), (f"{DAYS:.1f} days", "one flash")), "US EIA: 10,791 kWh a year (2022)", f"{DAYS:.1f} days", False),
    ("world", "44 flashes a second", "on the whole Earth",
     "The surprise: Earth gets about forty-four flashes every second. Catch every single one, and it would still power only about thirty-six million homes.",
     ((f"{world_w() / 1e9:.0f} GW", "all lightning"), (f"{HOMES / 1e6:.0f} million", "homes")), f"{per_year() / 1e9:.1f} billion flashes a year", None, True),
]
HOOK = "What if you could catch one lightning bolt? How long would it power your home?"
OUTRO = "A thought experiment: you can't really catch lightning. It's over in a split second, and most of it turns into heat, light and thunder. Which what if next?"
ASSUME = "thought experiment · 1 flash ≈ 1 billion J · every joule caught · average US home"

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
def glow(d, x, y, r, col, base):
    for k in range(4, 0, -1):
        c = tuple(int(col[j] * (0.2 + 0.15 * (4 - k)) + base[j] * (0.8 - 0.15 * (4 - k))) for j in range(3)) if k > 1 else col
        dot(d, x, y, r * (1 + 0.35 * (k - 1)), c)
def ball(d, x, y, r):
    dot(d, x, y, r, BALL)
    if r > 8: d.ellipse([x - r * 0.55, y - r * 0.6, x - r * 0.15, y - r * 0.2], fill=(255, 170, 150))
def label(d, x, y, txt, col, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)

def cloud(d, x, y, s=1.0, col=CLOUD):
    for dx, dy, r in ((-150, 10, 70), (-70, -30, 95), (40, -45, 110), (140, 0, 80), (0, 30, 90), (-110, 40, 60), (110, 40, 60)):
        dot(d, x + dx * s, y + dy * s, r * s, col)

def bolt_pts(x0, y0, x1, y1, seed, n=9):
    r = random.Random(seed); pts = [(x0, y0)]
    for k in range(1, n):
        u = k / n; pts.append((lerp(x0, x1, u) + r.uniform(-55, 55), lerp(y0, y1, u)))
    pts.append((x1, y1)); return pts

def bolt(d, x0, y0, x1, y1, seed, w=12, base=SKY2):
    pts = bolt_pts(x0, y0, x1, y1, seed)
    d.line(pts, fill=tuple(int((BOLT[j] + base[j]) / 2) for j in range(3)), width=w * 3, joint="curve")
    d.line(pts, fill=BOLT, width=w, joint="curve"); d.line(pts, fill=(255, 255, 245), width=max(2, w // 3), joint="curve")

def person(d, x, y, s=1.0, col=INK):
    dot(d, x, y - 150 * s, 26 * s, col)
    d.line([(x, y - 124 * s), (x, y - 50 * s)], fill=col, width=int(10 * s))
    d.line([(x, y - 50 * s), (x - 26 * s, y)], fill=col, width=int(10 * s)); d.line([(x, y - 50 * s), (x + 26 * s, y)], fill=col, width=int(10 * s))
    d.line([(x, y - 110 * s), (x + 40 * s, y - 150 * s)], fill=col, width=int(9 * s)); d.line([(x, y - 110 * s), (x - 40 * s, y - 150 * s)], fill=col, width=int(9 * s))

def house(d, x, y, s=1.0, lit=1.0):
    wall, roof = (245, 240, 230), (150, 70, 60)
    d.rectangle([x - 110 * s, y - 150 * s, x + 110 * s, y], fill=wall, outline=INK, width=max(2, int(4 * s)))
    d.polygon([(x - 135 * s, y - 145 * s), (x, y - 260 * s), (x + 135 * s, y - 145 * s)], fill=roof, outline=INK)
    win = tuple(int(lerp(80, BOLT[j], lit)) for j in range(3))
    for wx in (-60, 60): d.rectangle([x + (wx - 28) * s, y - 120 * s, x + (wx + 28) * s, y - 70 * s], fill=win, outline=INK, width=max(1, int(3 * s)))
    d.rectangle([x - 22 * s, y - 70 * s, x + 22 * s, y], fill=(120, 80, 60), outline=INK, width=max(1, int(3 * s)))

def bulb(d, x, y, s, on):
    if on: glow(d, x, y, 30 * s, (255, 240, 150), SKY2)
    else: dot(d, x, y, 30 * s, (230, 232, 238))
    d.rectangle([x - 14 * s, y + 26 * s, x + 14 * s, y + 50 * s], fill=DIM, outline=INK)

def phone_icon(d, x, y, s, red):
    if s < 12 and not red:     # tiny: whole pixels, so the zoomed-out grid stays even
        X, Y = round(x), round(y); d.rectangle([X - 1, Y - 2, X + 1, Y + 2], fill=INK); return
    d.rounded_rectangle([x - 0.25 * s, y - 0.44 * s, x + 0.25 * s, y + 0.44 * s], radius=max(1, int(0.07 * s)), fill=BALL if red else INK)
    if s > 30:
        d.rounded_rectangle([x - 0.2 * s, y - 0.36 * s, x + 0.2 * s, y + 0.33 * s], radius=max(2, int(0.04 * s)), fill=(255, 200, 190) if red else (170, 200, 240))
        d.rectangle([x - 0.06 * s, y - 0.12 * s, x + 0.06 * s, y + 0.12 * s], fill=BALL if red else INK)   # a battery sign
        d.rectangle([x - 0.03 * s, y - 0.16 * s, x + 0.03 * s, y - 0.12 * s], fill=BALL if red else INK)

def kettle_icon(d, x, y, s, red):
    col = BALL if red else (225, 228, 236)
    if s < 14: dot(d, x, y, s * 0.42, col if red else INK); return
    d.rounded_rectangle([x - 0.38 * s, y - 0.3 * s, x + 0.38 * s, y + 0.4 * s], radius=max(2, int(0.15 * s)), fill=col, outline=INK, width=max(1, int(s / 40)))
    d.polygon([(x + 0.34 * s, y - 0.05 * s), (x + 0.62 * s, y - 0.3 * s), (x + 0.36 * s, y + 0.15 * s)], fill=col, outline=INK)
    d.arc([x - 0.6 * s, y - 0.3 * s, x - 0.18 * s, y + 0.25 * s], 90, 270, fill=INK, width=max(2, int(s / 25)))
    d.rectangle([x - 0.15 * s, y - 0.4 * s, x + 0.15 * s, y - 0.3 * s], fill=INK)
    if s > 60:
        for k in range(3):
            sx = x - 0.15 * s + k * 0.15 * s
            d.arc([sx - 0.08 * s, y - 0.75 * s, sx + 0.08 * s, y - 0.48 * s], 270, 90, fill=(255, 255, 255), width=max(2, int(s / 40)))

def zoom_grid(d, el, cols, count, item, top=480, bottom=1450, t0=0.6, t1=3.6):
    """One red item, then the camera grows until all `count` items fit the screen (cols wide)."""
    rows = math.ceil(count / cols)
    c_end = (W - 140) / cols; c0 = 330
    u = smooth((el - t0) / (t1 - t0))
    c = math.exp(lerp(math.log(c0), math.log(c_end), u))
    jr, ir = cols // 2, rows // 2
    cx = (bottom + top) / 2
    fx, fy = W / 2 - (cols - 1) * c_end / 2 + jr * c_end, cx - (rows - 1) * c_end / 2 + ir * c_end
    px, py = lerp(W / 2, fx, u), lerp(cx, fy, u)
    j0, j1 = max(0, int(jr - (px - 40) / c) - 1), min(cols - 1, int(jr + (W - 40 - px) / c) + 1)
    i0, i1 = max(0, int(ir - (py - top) / c) - 1), min(rows - 1, int(ir + (bottom - py) / c) + 1)
    for i_ in range(i0, i1 + 1):
        y = py + (i_ - ir) * c
        if not top - c / 2 < y < bottom + c / 2: continue
        for j_ in range(j0, j1 + 1):
            if i_ * cols + j_ >= count or (i_, j_) == (ir, jr): continue
            x = px + (j_ - jr) * c
            if 30 < x < W - 30: item(d, x, y, c * 0.92, False)
    item(d, px, py, max(c * 0.92, 18), True)
    if c < 60: d.ellipse([px - 26, py - 26, px + 26, py + 26], outline=BALL, width=4)
    return u

def chips(d, k, col):
    items = [STAGES[j][6] for j in range(k) if STAGES[j][6]][-4:]
    if items: d.text((W / 2, 405), "  ·  ".join(items), font=fit(d, "  ·  ".join(items), "SemiBold", 30, W - 80), fill=col, anchor="mm")

def card(d, k):
    (a, la), (b, lb) = STAGES[k][4]
    d.rounded_rectangle([90, 1500, W - 90, 1745], radius=40, fill=(255, 255, 255))
    for x, val, lab, col in ((W / 2 - 215, a, la, INK), (W / 2 + 215, b, lb, BALL)):
        d.text((x, 1560), val, font=fit(d, val, "ExtraBold", 62, 400), fill=col, anchor="mm")
        d.text((x, 1616), lab, font=fit(d, lab, "SemiBold", 30, 400), fill=GREY, anchor="mm")
    d.text((W / 2, 1693), STAGES[k][5], font=fit(d, STAGES[k][5], "SemiBold", 42, W - 240), fill=INK, anchor="mm")

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "flash":       # the bolt strikes; a 100-watt bulb burns while the days count up to 116
        ground(d); cloud(d, 330, 560, 1.0)
        if el < 0.9 or int(el * 7) % 9 == 0: bolt(d, 330, 620, 380, GY, 3, 14)
        ball(d, 380, GY - 26, 26)
        on = el > 1.0
        bulb(d, 800, 760, 2.4, on)
        days = bulb_days() * smooth((el - 1.0) / 5.0)
        d.text((800, 1010), f"day {days:.0f}", font=font("ExtraBold", 84), fill=INK, anchor="mm")
        d.text((800, 1090), f"≈ {days / 30.44:.1f} months", font=font("SemiBold", 40), fill=GREY, anchor="mm")
        bx0, bx1 = 610, 990     # month bar: 4 months, to scale
        for m in range(5):
            xx = bx0 + (bx1 - bx0) * m / 4; d.line([(xx, 1180), (xx, 1210)], fill=INK, width=3); label(d, xx, 1240, f"{m}", INK, 28, "mm", "SemiBold")
        d.rounded_rectangle([bx0, 1150, bx1, 1176], radius=13, fill=(255, 255, 255))
        d.rounded_rectangle([bx0, 1150, bx0 + max(26, (bx1 - bx0) * days / 30.44 / 4), 1176], radius=13, fill=BALL)
        label(d, (bx0 + bx1) / 2, 1290, "months", GREY, 28, "mm", "SemiBold")
        return
    if key == "kwh":         # the caught flash fills a battery; the meter counts kilowatt hours
        ground(d); house(d, 830, GY, 1.0, 0.3)
        bx, by0, by1 = 330, 560, 1330
        lv = KWH1 * smooth((el - 0.3) / 3.2)
        d.rounded_rectangle([bx - 130, by0, bx + 130, by1], radius=30, fill=(255, 255, 255), outline=INK, width=6)
        d.rounded_rectangle([bx - 50, by0 - 40, bx + 50, by0], radius=10, fill=INK)
        top = by1 - 16 - (by1 - by0 - 32) * lv / KWH1
        if lv > 1: d.rounded_rectangle([bx - 112, top, bx + 112, by1 - 16], radius=20, fill=BALL)
        d.text((bx, (by0 + by1) / 2), f"{lv:.0f}", font=font("ExtraBold", 96), fill=INK, anchor="mm")
        d.text((bx, (by0 + by1) / 2 + 80), "kWh", font=font("Bold", 44), fill=INK, anchor="mm")
        d.line([(bx + 130, 1000), (720, 1000), (720, GY - 150)], fill=INK, width=6)
        d.rounded_rectangle([630, 820, 1030, 960], radius=24, fill=INK)   # the meter on the house
        d.text((830, 890), f"{lv:06.1f} kWh", font=font("ExtraBold", 54), fill=(140, 255, 170), anchor="mm")
        return
    if key == "phone":
        zoom_grid(d, el, 135, round(PH), phone_icon)
        if el > 3.8: d.text((W / 2, 1462), f"{round(PH):,} phones · 1 red one = yours", font=font("Bold", 36), fill=INK, anchor="mm")
        return
    if key == "kettle":
        zoom_grid(d, el, 55, round(KT), kettle_icon, t1=3.2)
        if el > 3.4: d.text((W / 2, 1462), f"{round(KT):,} kettles of 1 litre", font=font("Bold", 36), fill=INK, anchor="mm")
        return
    if key == "ev":          # the camera grows from 120 km to 1,750 km; the red car drives past Paris and Rome
        ground(d); y = 1080; x0, x1 = 100, W - 70
        p = KM * smooth((el - 0.3) / 4.4)
        span = max(math.exp(lerp(math.log(120), math.log(1750), smooth((el - 0.3) / 3.6))), p * 1.12 + 60)  # the camera keeps the car in view
        s = (x1 - x0) / span; cx = x0 + p * s
        d.rounded_rectangle([x0 - 20, y - 22, W + 40, y + 22], radius=22, fill=(70, 74, 84))
        for km in range(0, int(span) + 200, 100 if span < 800 else 250):
            xx = x0 + km * s
            if xx > W - 30: break
            d.line([(xx, y + 30), (xx, y + 50)], fill=INK, width=3); label(d, xx, y + 80, f"{km:,}", INK, 26, "mm", "SemiBold")
        label(d, W - 60, y + 125, "km from London", GREY, 28, "rm", "SemiBold")
        for name, km, col in (("London", 0, INK), ("Paris", LP, INK), ("Rome", LR, INK)):
            xx = x0 + km * s
            if xx > W - 50: continue
            d.line([(xx, y - 22), (xx, y - 150)], fill=col, width=4); dot(d, xx, y - 150, 12, col)
            label(d, xx, y - 200, name, col, 40, "mm", "ExtraBold"); label(d, xx, y - 245, f"{km:,.0f} km", GREY, 28, "mm", "SemiBold")
        d.line([(x0, y), (min(cx, W + 10), y)], fill=BALL, width=8)
        if cx < W + 40:
            d.rounded_rectangle([cx - 46, y - 52, cx + 46, y - 18], radius=14, fill=BALL, outline=INK, width=3)
            d.rounded_rectangle([cx - 26, y - 74, cx + 20, y - 48], radius=10, fill=BALL, outline=INK, width=3)
            for wx in (cx - 26, cx + 26): dot(d, wx, y - 14, 11, INK)
        d.text((W / 2, 1300), f"{p:,.0f} km", font=font("ExtraBold", 72), fill=INK, anchor="mm")
        return
    if key == "home":        # the house runs on the bolt: a calendar of 14 days fills to 9.4, the battery empties
        ground(d); house(d, 790, GY, 1.25, 1.0 if smooth((el - 0.6) / 5.0) < 0.999 else 0.0)
        u = smooth((el - 0.6) / 5.0); dd = DAYS * u
        x0, y0, cw = 90, 540, 120
        for j in range(14):
            cx, cy = x0 + (j % 7) * cw + cw / 2 + 25, y0 + (j // 7) * 150
            d.rounded_rectangle([cx - 52, cy - 60, cx + 52, cy + 60], radius=14, fill=(255, 255, 255), outline=INK, width=3)
            f_ = min(1, max(0, dd - j))
            if f_ > 0: d.rounded_rectangle([cx - 52, cy + 60 - 120 * f_, cx + 52, cy + 60], radius=14, fill=BALL)
            label(d, cx, cy, f"{j + 1}", INK if f_ < 0.6 else LIGHT, 44, "mm", "ExtraBold")
        label(d, x0 + 25, y0 + 260, "day", GREY, 32, "lm", "SemiBold")
        left = KWH1 * (1 - u)
        d.rounded_rectangle([130, 1000, 470, 1080], radius=20, fill=(255, 255, 255), outline=INK, width=4)
        if left > 0.5: d.rounded_rectangle([140, 1010, 140 + 320 * left / KWH1, 1070], radius=14, fill=BALL)
        label(d, 300, 1130, f"{left:.0f} kWh left", INK, 40, "mm", "ExtraBold")
        label(d, 300, 1185, f"{home_day():.1f} kWh a day", GREY, 30, "mm", "SemiBold")
        return
    if key == "world":       # Earth from space, 44 flashes a second; then all of them as homes
        ex, ey, er = W / 2, 860, 320
        glow(d, ex, ey, er, EARTHC, SPACE)
        r = random.Random(int(el * FPS))
        for blob in ((-120, -90, 120, 70), (80, 60, 150, 110), (-60, 170, 90, 60), (150, -160, 80, 60)):
            bx, by, rw, rh = blob; d.ellipse([ex + bx - rw, ey + by - rh, ex + bx + rw, ey + by + rh], fill=(96, 170, 90))
        for _ in range(int(FLASH_RATE / FPS * 3) + 1):     # each flash stays lit for 3 frames: 44 a second
            a = r.uniform(0, 2 * math.pi); rr = er * math.sqrt(r.uniform(0, 0.85))
            fx, fy = ex + math.cos(a) * rr, ey + math.sin(a) * rr
            glow(d, fx, fy, 9, BOLT, EARTHC)
            d.line(bolt_pts(fx, fy - 26, fx + 4, fy + 22, r.randrange(999), 3), fill=(255, 255, 240), width=4)
        n = int(FLASH_RATE * el)
        d.text((W / 2, 1330), f"{n:,} flashes since this step began", font=font("Bold", 38), fill=LIGHT, anchor="mm")
        if el > 5.2:
            u = smooth((el - 5.2) / 1.2)
            d.rounded_rectangle([110, 1220, W - 110, 1290], radius=24, fill=tuple(int(lerp(SPACE[j], 255, u)) for j in range(3)))
            d.text((W / 2, 1255), f"all caught: {world_w() / 1e9:.0f} GW = {HOMES / 1e6:.0f} million homes", font=fit(d, "all caught: 44 GW = 36 million homes", "ExtraBold", 40, W - 260), fill=BALL, anchor="mm")
        return

def hook_scene(d, el):
    ground(d)
    cloud(d, 640, 720, 1.0)
    if int(el * 8) % 6 != 5: bolt(d, 640, 780, 600, GY - 300, 11, 14)
    person(d, 300, GY - 10, 1.3)
    # the caught bolt: a red ball in a glass jar
    d.rounded_rectangle([470, GY - 330, 650, GY - 120], radius=30, outline=INK, width=6, fill=(230, 240, 255))
    d.rectangle([490, GY - 352, 630, GY - 330], fill=INK)
    ball(d, 560, GY - 225 + 10 * math.sin(el * 5), 48)
    house(d, 880, GY, 0.95, 0.5 + 0.5 * math.sin(el * 4) ** 2)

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
        for j, part in enumerate(["you could catch", "one lightning bolt?", "How long would it", "power your home?"]):
            d.text((W / 2, 220 + j * 92), part, font=fit(d, part, "ExtraBold", 86, W - 70), fill=BALL if j >= 2 else INK, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=txt, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, DIM if space else GREY)
        if el > 1.2: card(d, k)
    else:
        ground(d); house(d, 860, GY, 0.8, 0.2); cloud(d, 260, 1180, 0.6)
        for j, part in enumerate([f"one bolt: {DAYS:.0f} days", "44 bolts every second", "Which what if next?"]):
            d.text((W / 2, 250 + j * 112), part, font=fit(d, part, "ExtraBold", 92 if j == 0 else 76, W - 80), fill=BALL if j == 0 else txt, anchor="mm")
        d.rounded_rectangle([90, 560, W - 90, 1080], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 615), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("1 flash ≈ 1 billion J (NWS: 100-W bulb > 3 months)", "every joule caught and stored, nothing lost",
                               "an average US home (EIA 2022)", "really: most becomes heat, light and thunder",
                               "big flashes: up to 5 billion J (about 47 days)")):
            d.text((130, 690 + j * 75), "· " + a, font=fit(d, "· " + a, "SemiBold", 36, W - 260), fill=GREY, anchor="lm")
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
        extra = {"s0": 0.6, "s2": 0.6, "s3": 1.4, "s4": 0.6, "s5": 0.6, "s6": 0.8}.get(key, 0.35)    # time to see the grids, the drive, the calendar
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    # one sound effect per step: whooshes and thuds only (mix.py refuses anything tonal)
    FX = {"flash": ("hit", 0.15), "kwh": ("wind", 0.3), "phone": ("wind", 0.6), "kettle": ("wind", 0.6), "ev": ("wind", 0.3),
          "home": ("hit", 0.6), "world": ("wind", 0.2)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_lightning.mp4", FPS)
    srt(subs, f"{D}/whatif_lightning.srt")
    print("total", round(total, 1))
