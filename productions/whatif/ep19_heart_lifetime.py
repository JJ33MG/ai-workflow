"""What If 19 (13 Dec): "What if you kept all the blood your heart pumps in a lifetime?" A resting heart, 70 mL a beat,
70 beats a minute, for 73 years (WHO global life expectancy 2023: 73.3). One beat in a soda can, a minute (all your
blood, once around), a day in bathtubs, a year as an Olympic pool, a life as a queue of tanker trucks two marathons
long, all of it as one cube next to the Leaning Tower of Pisa; and the twist: it was the same 4.9 litres all along,
sent around 38 million times. Every number computed two ways in physics_heart.py.
Values: StatPearls (NCBI Bookshelf) for stroke volume 60-100 mL, cardiac output ~5-6 L/min and blood volume ~70 mL/kg,
American Heart Association (resting heart rate 60-100), WHO Global Health Observatory, World Aquatics pool size, a 36,000 L
road tanker and the EU 16.5 m length limit, World Athletics (marathon), the Leaning Tower of Pisa (55.86-56.67 m).
The camera grows: a can, a person, bathtubs, a pool, a road full of trucks, a tower; earlier answers stay as small chips
under the title."""
import math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_heart import (SV_L, HR, YEARS, BLOOD_L, BATH_L, POOL_M3, TANKER_L, TRUCK_M, MARATHON_KM, PISA_M, CAN_L,
                           per_min, per_day, per_year, beats, litres, m3, pools, baths_day, tankers, queue_km, cube_m, laps)
D = "/tmp/claude-0/whatif19"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, WATER, LIGHT, BLOOD, STONE = (90, 95, 110), (70, 160, 230), (250, 250, 252), (200, 30, 50), (236, 230, 214)
VOICE = ("am_michael", 1.15)
GY, TOPY = 1400, 520                 # ground line and top of the scene

PM, PD, PY, BT, LI, M3, PO, BD, TK, QK, CB, LP = (per_min(), per_day(), per_year(), beats(), litres(), m3(), pools(),
                                                  baths_day(), tankers(), queue_km(), cube_m(), laps())
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("beat", f"{SV_L * 1000:.0f} mL", "every heartbeat",
     "Every heartbeat pushes out about seventy millilitres. A fifth of a soda can.",
     ((f"{SV_L * 1000:.0f} mL", "one beat"), (f"{SV_L / CAN_L:.0%}", "of a soda can")), "a soda can holds 330 mL", "70 mL a beat"),
    ("minute", f"{PM:.1f} L", "every minute",
     "Seventy beats a minute: almost five litres. That's all the blood in your body. Every single minute.",
     ((f"{HR:.0f}", "beats a minute"), (f"{BLOOD_L:.1f} L", "all your blood")), "all your blood goes round once a minute", f"{PM:.1f} L a minute"),
    ("day", f"{PD:,.0f} L", "every day",
     "In one day: seven thousand litres. Forty-seven full bathtubs.",
     ((f"{HR * 1440:,.0f}", "beats a day"), (f"{BD:.0f}", "bathtubs")), f"one bathtub ≈ {BATH_L:.0f} L", f"{BD:.0f} baths a day"),
    ("year", f"{PY / 1e6:.1f} million L", "every year",
     "In a year: two point six million litres. A full Olympic swimming pool. Every year.",
     ((f"{PY / 1000:,.0f} m³", "in a year"), (f"{POOL_M3:,.0f} m³", "Olympic pool")), "50 × 25 × 2 m, filled in 354 days", "1 pool a year"),
    ("life", f"{LI / 1e6:.0f} million L", f"in {YEARS:.0f} years",
     "In seventy-three years: a hundred and eighty-eight million litres. Five thousand tanker trucks, bumper to bumper. Eighty-six kilometres: two marathons.",
     ((f"{BT / 1e9:.1f} billion", "heartbeats"), (f"{TK:,.0f}", "tanker trucks")), f"{QK:.0f} km of trucks = {QK / MARATHON_KM:.0f} marathons", f"{LI / 1e6:.0f} M litres"),
    ("cube", f"{CB:.0f} m", "as one cube of blood",
     "Pour it all into one cube: fifty-seven metres on every side. As tall as the Leaning Tower of Pisa.",
     ((f"{CB:.0f} m", "each side"), ("56 m", "Tower of Pisa")), "drawn to scale", f"{CB:.0f} m cube"),
    ("twist", f"{BLOOD_L:.1f} L", "is all you ever had",
     "But here's the twist. You only ever had five litres. Your heart just sent the same blood around, thirty-eight million times.",
     ((f"{BLOOD_L:.1f} L", "your blood"), (f"{LP / 1e6:.0f} million", "trips around")), "the same blood, again and again", None),
]
HOOK = "What if you kept all the blood your heart pumps in a lifetime?"
OUTRO = "A resting heart, seventy millilitres a beat, seventy beats a minute, seventy-three years. Which what if next?"
ASSUME = "resting adult · 70 mL a beat · 70 beats/min · 73 years (WHO) · 4.9 L of blood"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)

def bg(d):
    for y in range(0, H, 4):
        a = y / H; d.rectangle([0, y, W, y + 4], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
    return INK

def ground(d): d.rectangle([0, GY, W, H], fill=GROUND)

def heart(d, cx, cy, s, col=BALL):
    """A heart shape about 2s wide, centred at (cx, cy)."""
    r = s * 0.52
    d.ellipse([cx - s, cy - s * 0.75, cx - s + 2 * r, cy - s * 0.75 + 2 * r], fill=col)
    d.ellipse([cx + s - 2 * r, cy - s * 0.75, cx + s, cy - s * 0.75 + 2 * r], fill=col)
    d.polygon([(cx - s * 0.97, cy - s * 0.1), (cx + s * 0.97, cy - s * 0.1), (cx, cy + s * 0.95)], fill=col)
    if s > 14: d.ellipse([cx - s * 0.72, cy - s * 0.55, cx - s * 0.42, cy - s * 0.25], fill=(255, 170, 150))

def beat(t, bpm=HR):
    """1 + a short swell on every beat."""
    ph = (t * bpm / 60) % 1
    return 1 + 0.14 * math.exp(-((ph - 0.08) / 0.06) ** 2) + 0.07 * math.exp(-((ph - 0.25) / 0.05) ** 2)

def person(d, x, yfeet, hp, col=INK, head=(255, 200, 160)):
    w = max(2, hp / 26); hr = hp * 0.1; neck = yfeet - hp + 2 * hr; hip = yfeet - hp * 0.47
    d.line([(x, neck), (x, hip)], fill=col, width=int(w * 1.3))
    d.line([(x, hip), (x - hp * 0.08, yfeet)], fill=col, width=int(w)); d.line([(x, hip), (x + hp * 0.08, yfeet)], fill=col, width=int(w))
    sh = neck + hp * 0.06
    d.line([(x, sh), (x - hp * 0.12, sh + hp * 0.26)], fill=col, width=int(w))
    d.line([(x, sh), (x + hp * 0.12, sh + hp * 0.26)], fill=col, width=int(w))
    d.ellipse([x - hr, neck - 2 * hr, x + hr, neck], fill=head, outline=col, width=max(1, int(w / 2)))
    return neck + hp * 0.11              # chest height (where the heart goes)

def jug(d, x, yb, w, h, frac, label=None):
    """A see-through bottle with blood up to frac, bottom at yb."""
    d.rounded_rectangle([x, yb - h, x + w, yb], radius=int(w * 0.18), fill=(235, 242, 250), outline=INK, width=4)
    d.rectangle([x + w * 0.3, yb - h - h * 0.12, x + w * 0.7, yb - h + 4], fill=(235, 242, 250), outline=INK, width=4)
    if frac > 0:
        top = yb - 4 - (h - 8) * min(1, frac)
        d.rounded_rectangle([x + 4, top, x + w - 4, yb - 4], radius=int(w * 0.14), fill=BLOOD)
    if label: d.text((x + w / 2, yb - h - h * 0.12 - 14), label, font=font("ExtraBold", 44), fill=BLOOD, anchor="mb")

def bathtub(d, x, y, w, frac):
    """Side view of a bathtub, w wide, top-left (x, y); blood up to frac."""
    h = w * 0.42
    m = Image.new("L", (int(w) + 2, int(h) + 2), 0); md = ImageDraw.Draw(m)   # square top, round bottom
    md.rounded_rectangle([0, 0, w, h], radius=int(h * 0.5), fill=255); md.rectangle([0, 0, w, h * 0.5], fill=255)
    d._image.paste(Image.new("RGB", m.size, INK), (int(x), int(y)), m)
    m2 = Image.new("L", m.size, 0); m2d = ImageDraw.Draw(m2)
    m2d.rounded_rectangle([4, 0, w - 4, h - 4], radius=int(h * 0.46), fill=255); m2d.rectangle([4, 0, w - 4, h * 0.5], fill=255)
    d._image.paste(Image.new("RGB", m.size, (250, 250, 252)), (int(x), int(y)), m2)
    if frac > 0:
        m2d.rectangle([0, 0, w + 2, 2 + (h - 6) * (1 - frac)], fill=0)
        d._image.paste(Image.new("RGB", m.size, BLOOD), (int(x), int(y)), m2)
    d.rounded_rectangle([x - 6, y - 7, x + w + 6, y + 3], radius=4, fill=INK)            # rim
    d.line([(x + 14, y - 6), (x + 14, y - 24), (x + 32, y - 24), (x + 32, y - 16)], fill=GREY, width=5)  # tap
    for fx in (x + w * 0.18, x + w * 0.82): d.ellipse([fx - 7, y + h - 6, fx + 7, y + h + 10], fill=INK)

def truck(d, x, yb, s, detail=True):
    """A road tanker 16.5 m long, s px per metre, wheels on yb, facing right."""
    L = TRUCK_M * s
    if not detail or s < 3:
        d.rectangle([x, yb - 3.6 * s, x + L - 2.5 * s, yb - 0.6 * s], fill=(205, 210, 220))
        d.rectangle([x + L - 2.4 * s, yb - 3.6 * s, x + L, yb - 0.6 * s], fill=BALL)
        return
    d.rectangle([x + 0.5 * s, yb - 1.3 * s, x + L - 0.3 * s, yb - 0.8 * s], fill=INK)          # chassis
    d.rounded_rectangle([x + 0.3 * s, yb - 3.9 * s, x + 13.2 * s, yb - 1.2 * s], radius=int(1.3 * s), fill=(215, 220, 228), outline=INK, width=max(2, int(s / 12)))
    d.rectangle([x + 0.3 * s, yb - 2.75 * s, x + 13.2 * s, yb - 2.35 * s], fill=BLOOD)            # red band on the tank
    d.rounded_rectangle([x + 13.7 * s, yb - 3.7 * s, x + L, yb - 1.0 * s], radius=int(0.4 * s), fill=BALL, outline=INK, width=max(2, int(s / 12)))
    d.rectangle([x + 14.9 * s, yb - 3.3 * s, x + L - 0.3 * s, yb - 2.3 * s], fill=(190, 225, 250))  # window
    for wx in (1.6, 2.9, 4.2, 11.4, 14.6, 15.6):
        d.ellipse([x + wx * s - 0.5 * s, yb - 1.0 * s, x + wx * s + 0.5 * s, yb], fill=INK)

def pisa(d, cx, yb, s):
    """Leaning Tower of Pisa, 56 m tall, 15.5 m wide, leaning 4 degrees to the right; s px per metre."""
    a = math.radians(4); ca, sa = math.cos(a), math.sin(a)
    def P(u, v): return (cx + u * s * ca + v * s * sa, yb - v * s * ca + u * s * sa)  # u across, v up
    for k in range(8):
        v0, v1 = (k * 6.8, k * 6.8 + 6.8) if k < 7 else (47.6, PISA_M)
        r = 7.75 if k < 7 else 6.0
        d.polygon([P(-r, v0), P(r, v0), P(r, v1), P(-r, v1)], fill=STONE, outline=(150, 140, 120))
        n = 3 if k < 7 else 2
        for j in range(n):                   # arches
            u0 = -r + (2 * r) * (j + 0.25) / n; u1 = -r + (2 * r) * (j + 0.75) / n
            d.polygon([P(u0, v0 + 1.2), P(u1, v0 + 1.2), P(u1, v1 - 2.0), P(u0, v1 - 2.0)], fill=(180, 170, 150))
        d.line([P(-r - 0.6, v1), P(r + 0.6, v1)], fill=(150, 140, 120), width=max(2, int(s / 5)))

def scene(d, k, el):
    key = STAGES[k][0]
    u = smooth((el - 0.5) / 2.5)
    if key == "beat":        # the heart beats once; a soda can (to scale, 5 px per mm) fills to a fifth
        ground(d); s = 5.6
        cw, ch = 66 * s, 122 * s; cx0 = 560; cy1 = GY - 14
        d.rounded_rectangle([cx0, cy1 - ch, cx0 + cw, cy1], radius=40, fill=(235, 242, 250), outline=INK, width=5)
        d.ellipse([cx0 + 20, cy1 - ch - 22, cx0 + cw - 20, cy1 - ch + 22], fill=(200, 205, 215), outline=INK, width=4)
        f = smooth((el - 0.8) / 0.8) * SV_L / CAN_L
        if f > 0:
            top = cy1 - 6 - (ch - 12) * f
            d.rounded_rectangle([cx0 + 6, top, cx0 + cw - 6, cy1 - 6], radius=34, fill=BLOOD)
        if f > 0.2:
            d.line([(cx0 - 20, top), (cx0 + cw + 20, top)], fill=INK, width=4)
            d.text((cx0 + cw / 2, top - 22), "70 mL", font=font("ExtraBold", 58), fill=BLOOD, anchor="mb")
        d.text((cx0 + cw / 2, cy1 - ch - 40), "soda can · 330 mL", font=font("Bold", 38), fill=INK, anchor="mb")
        hs = 150 * beat(el + 0.5)
        heart(d, 270, 1000, hs)
        if f > 0:                            # a red arc from the heart into the can
            for j in range(14):
                t0 = j / 13; x = lerp(320, cx0 + cw / 2, t0); y = lerp(1040, cy1 - ch + 60, t0) - math.sin(t0 * math.pi) * 180
                if t0 <= smooth((el - 0.6) / 0.6): d.ellipse([x - 9, y - 9, x + 9, y + 9], fill=BLOOD)
        d.text((270, 1210), "1 beat", font=font("ExtraBold", 50), fill=INK, anchor="mm")
        return
    if key == "minute":      # a person with a lap of blood going round; a jug fills beat by beat
        ground(d)
        hp = 720; px = 320; chest = person(d, px, GY, hp)
        heart(d, px + 8, chest + 18, 34 * beat(el))
        # the loop: down the body and back up, dots moving round once a minute (sped up)
        for j in range(18):
            ph = (j / 18 + el * 0.35) % 1; a = ph * 2 * math.pi
            x = px - 150 * math.sin(a); y = (chest + GY - 60) / 2 - (GY - 60 - chest) / 2 * math.cos(a)
            d.ellipse([x - 9, y - 9, x + 9, y + 9], fill=BLOOD)
        n = int(min(HR, HR * smooth((el - 0.4) / 3.0)))
        jug(d, 640, GY - 10, 300, 560, n / HR, f"{n * SV_L:.1f} L")
        d.text((790, GY - 300), f"{n}", font=font("ExtraBold", 90), fill=LIGHT, anchor="mm") if n > 30 else None
        d.text((790, GY - 230), "beats", font=font("Bold", 40), fill=LIGHT, anchor="mm") if n > 30 else None
        d.text((px, 560), "you · 4.9 L of blood", font=font("Bold", 38), fill=INK, anchor="mm")
        return
    if key == "day":         # 47 bathtubs filling, one after another
        ground(d)
        n = BD * smooth((el - 0.3) / 3.2); cols = 6
        for j in range(48):
            r_, c_ = divmod(j, cols); x = 45 + c_ * 168; y = 600 + r_ * 98
            frac = max(0, min(1, n - j)) if j < math.ceil(BD) else 0
            if j < round(BD): bathtub(d, x, y, 150, frac)
        d.text((W / 2, 1460), f"{min(BD, n):.0f} bathtubs of {BATH_L:.0f} L", font=font("ExtraBold", 46), fill=INK, anchor="mm")
        return
    if key == "year":        # an Olympic pool from above, to scale (18 px per m), filling month by month
        ground(d)
        s = 17; x0, y0 = 80, 660; pw, ph = 50 * s, 25 * s
        d.rectangle([x0 - 14, y0 - 14, x0 + pw + 14, y0 + ph + 14], fill=(225, 225, 230))
        d.rectangle([x0, y0, x0 + pw, y0 + ph], fill=WATER)
        g = smooth((el - 0.4) / 3.4); fr = min(1, g * PY / 1000 / POOL_M3)
        if fr > 0: d.rectangle([x0, y0, x0 + pw * fr, y0 + ph], fill=BLOOD)
        for j in range(1, 10): d.line([(x0, y0 + ph * j / 10), (x0 + pw, y0 + ph * j / 10)], fill=(240, 240, 245), width=2)
        d.text((x0 + pw / 2, y0 - 30), "50 m", font=font("Bold", 36), fill=INK, anchor="mb")
        d.text((x0 + pw + 22, y0 + ph / 2), "25 m", font=font("Bold", 30), fill=INK, anchor="lm")
        months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
        mi = min(11, int(g * 12))
        d.text((W / 2, 1180), f"{months[mi]} · {g * PY / 1e6:.1f} million L", font=font("ExtraBold", 54), fill=INK, anchor="mm")
        if g > 0.97: d.text((W / 2, 1260), "full · 354 days", font=font("Bold", 40), fill=BLOOD, anchor="mm")
        return
    if key == "life":        # camera grows: one tanker truck, then all 5,226 bumper to bumper, row after row
        ground(d)
        z = smooth((el - 0.8) / 4.2); s = math.exp(lerp(math.log(52), math.log(0.95), z))
        L = TRUCK_M * s; per_row = max(1, int(980 / L)); rh = max(6 * s, 8.5)
        yc = lerp(1150, 560 + rh, smooth(z * 3))
        n_tot = int(round(TK)); drawn = 0
        for j in range(n_tot):
            r_, c_ = divmod(j, per_row); yb = yc + r_ * rh
            if yb > GY - 10: break
            x = 50 + c_ * L if z > 0.05 else (W - L) / 2
            if x > W: continue
            truck(d, x, yb, s, detail=s >= 3); drawn += 1
            if z <= 0.05: break
        shown = drawn if drawn < n_tot else n_tot
        d.text((W / 2, 1460), f"{shown:,} tanker truck{'s' if shown != 1 else ''} · 36,000 L each", font=font("ExtraBold", 42), fill=INK, anchor="mm")
        if z > 0.6: d.text((W / 2, 530), f"1 row = {per_row * TRUCK_M / 1000:.2f} km · total {QK:.0f} km", font=font("Bold", 30), fill=INK, anchor="mb")
        return
    if key == "cube":        # to scale: the camera grows from a person to the cube and the tower
        z = smooth((el - 0.3) / 3.0); s = lerp(40, 10.5, z)
        ground(d)
        g = smooth((el - 0.8) / 2.4); side = CB * s * g
        x0 = 60
        if side > 1:
            dep = side * 0.12
            d.polygon([(x0, GY - side), (x0 + dep, GY - side - dep), (x0 + side + dep, GY - side - dep), (x0 + side, GY - side)], fill=(235, 80, 90))
            d.polygon([(x0 + side, GY), (x0 + side, GY - side), (x0 + side + dep, GY - side - dep), (x0 + side + dep, GY - dep)], fill=(140, 20, 35))
            d.rectangle([x0, GY - side, x0 + side, GY], fill=BLOOD)
            if side > 120: d.text((x0 + side / 2, GY - side / 2), f"{CB * g:.0f} m", font=font("ExtraBold", 80), fill=LIGHT, anchor="mm")
        px = 784 + (1 - z) * 140
        tx = 905 + (1 - z) * 240
        pisa(d, tx, GY, s)
        person(d, px, GY, 1.75 * s)
        if z > 0.9:
            d.text((min(tx + 30, W - 150), GY - 56.7 * s - 16), "Tower of Pisa", font=font("Bold", 32), fill=INK, anchor="mb")
            d.text((px, GY - 1.75 * s - 46), "you", font=font("Bold", 30), fill=INK, anchor="mb")
            d.line([(px, GY - 1.75 * s - 40), (px, GY - 1.75 * s - 6)], fill=INK, width=3)
        d.text((W / 2, 1460), "to scale · person 1.75 m", font=font("SemiBold", 32), fill=INK, anchor="mm")
        return
    if key == "twist":       # the cube is gone: one jug of blood going round a loop, the lap counter running
        ground(d)
        cx, cy, R = W / 2, 960, 340
        d.ellipse([cx - R, cy - R, cx + R, cy + R], outline=(200, 60, 70), width=22)
        heart(d, cx, cy - R, 70 * beat(el))
        for j in range(10):
            a = (j / 10 + el * 0.45) * 2 * math.pi
            x, y = cx + R * math.sin(a), cy - R * math.cos(a)
            if abs(math.sin(a)) > 0.12 or math.cos(a) < 0: d.ellipse([x - 16, y - 16, x + 16, y + 16], fill=BLOOD)
        jug(d, cx - 70, cy - 20, 140, 220, 1.0, None)
        d.text((cx, cy + 50), "4.9 L", font=font("ExtraBold", 50), fill=BLOOD, anchor="mt")
        c = LP * smooth((el - 2.2) / 3.0) ** 2
        d.text((cx, cy + 140), f"{c / 1e6:,.1f} million trips" if c >= 1e5 else f"{c:,.0f} trips", font=font("ExtraBold", 56), fill=INK, anchor="mt")
        return

def hook_scene(d, el, big=False):
    ground(d)
    px = 230; chest = person(d, px, GY, 420)
    heart(d, px + 6, chest + 12, 26 * beat(el))
    g = smooth(el / 2.2) if not big else 1
    r = 40 + (240 if not big else 200) * g
    cx, cy = 690, GY - r - 4
    n = 12                                   # a stream of drops from the heart into the growing red ball
    for j in range(n):
        t0 = ((j / n) + el * 0.8) % 1
        x = lerp(px + 30, cx - r * 0.6, t0); y = lerp(chest, cy - r * 0.5, t0) - math.sin(t0 * math.pi) * 120
        d.ellipse([x - 8, y - 8, x + 8, y + 8], fill=BLOOD)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=BALL)
    d.ellipse([cx - r * 0.55, cy - r * 0.6, cx - r * 0.2, cy - r * 0.25], fill=(255, 170, 150))

def chips(d, k):
    items = [STAGES[j][6] for j in range(k) if STAGES[j][6]][-3:]
    if items: d.text((W / 2, 405), "  ·  ".join(items), font=fit(d, "  ·  ".join(items), "SemiBold", 30, W - 80), fill=GREY, anchor="mm")

def card(d, k):
    (a, la), (b, lb) = STAGES[k][4]
    d.rounded_rectangle([90, 1500, W - 90, 1745], radius=40, fill=(255, 255, 255))
    for x, val, lab, col in ((W / 2 - 215, a, la, INK), (W / 2 + 215, b, lb, BALL)):
        d.text((x, 1560), val, font=fit(d, val, "ExtraBold", 62, 400), fill=col, anchor="mm")
        d.text((x, 1616), lab, font=font("SemiBold", 30), fill=GREY, anchor="mm")
    d.text((W / 2, 1693), STAGES[k][5], font=fit(d, STAGES[k][5], "SemiBold", 42, W - 240), fill=INK, anchor="mm")

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    txt = bg(d)
    if kind == "hook":
        hook_scene(d, el)
        for j, part in enumerate(["you kept all the blood", "your heart pumps in a lifetime?"]):
            d.text((W / 2, 250 + j * 110), part, font=fit(d, part, "ExtraBold", 96, W - 60), fill=INK if j == 0 else BALL, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=txt, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=font("SemiBold", 46), fill=BALL, anchor="mm")
        chips(d, k)
        if el > 1.2: card(d, k)
    else:
        hook_scene(d, el + 5, big=True)
        for j, part in enumerate([f"{LI / 1e6:.0f} million litres", "the same 4.9 L", "Which what if next?"]):
            d.text((W / 2, 235 + j * 115), part, font=fit(d, part, "ExtraBold", 92 if j == 0 else 76, W - 60), fill=BALL if j == 0 else txt, anchor="mm")
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=txt, anchor="mm")
    d.text((W / 2, 1855), ASSUME, font=fit(d, ASSUME, "Medium", 28, W - 60), fill=(30, 40, 30), anchor="mm")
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
        extra = {"s3": 0.5, "s4": 0.8, "s5": 0.6, "s6": 0.9}.get(key, 0.35)   # time to watch the pool, the trucks, the tower, the counter
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    fxs = []  # (sound, start s, volume, length s): whooshes and thuds only, one per step
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        key = STAGES[k][0]
        if key == "cube": fxs.append(("hit", s_ + 0.8 + 2.4, 0.3, 1.2))   # the cube lands at full size
        else: fxs.append(("wind", s_ + 0.2, 0.3, 1.2))                  # a whoosh as the scene changes
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_heart.mp4", FPS)
    srt(subs, f"{D}/whatif_heart.srt")
    print("total", round(total, 1))
