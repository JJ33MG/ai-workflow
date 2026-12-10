"""Drawings only Japan Airlines 516 needs (9 Dec): the A350 and the Coast Guard Dash 8 side by side and from above, the
pilots' view down runway 34R at night (the Dash 8's three white tail lights in the row of runway lights), Haneda's
runway C and taxiway C5 from above (the Dash 8 entering, the A350 landing, its slide off the runway), the radio call
as said and as remembered, the tower's silent warning screen, the three clocks running side by side, the damaged nose,
the eight doors (three used), the steep rear slide, the map of Japan with the earthquake. Illustrations, not to scale;
every number is from the JTSB interim report of 25 December 2024 (research/jal_516.md)."""
import math
from bbkit import *
from scenes_sas751 import _arrow, _dashed
from scenes_ba2276 import _flames, _smoke

NIGHT, DARK_GROUND = (6, 9, 18), (10, 13, 20)
ASPHALT, GRASS = (34, 38, 46), (24, 34, 30)
WHITE_LT, GREEN_LT, RED_LT = (255, 250, 230), (110, 230, 150), (255, 70, 60)
HUD = (110, 240, 150)
SMOKE_IN = (120, 120, 126)
YELLOW = (240, 210, 40)

def _rot(x, y, a):
    """Rotate (x, y) by a radians, nose up for positive a (screen y points down)."""
    return x * math.cos(a) + y * math.sin(a), -x * math.sin(a) + y * math.cos(a)

def _glow_dot(d, x, y, r, col):
    """A light seen at night: a soft halo and a bright core."""
    for k, f in ((3.0, 0.18), (2.0, 0.35), (1.0, 1.0)):
        d.ellipse([Q(x - r * k, y - r * k), Q(x + r * k, y + r * k)], fill=fade(col, f))

# ---------- the two aircraft from the side (main wheels on the ground at gx, gy; nose to the right) ----------
def a350_side(d, gx, gy, s=1.0, col=PAPER, pitch=0.0, lights=False, fill=BG):
    a = math.radians(pitch)
    P = lambda x, y: Q(gx + _rot(x, y, a)[0] * s, gy + _rot(x, y, a)[1] * s)
    if lights:  # landing lights: a pale beam ahead of the nose gear
        d.polygon([P(370, -40), P(1100, -160), P(1100, 60)], fill=(44, 44, 36))
    body = [(-505, -118), (-470, -132), (-300, -137), (300, -137), (380, -130), (425, -115), (445, -95), (438, -75), (410, -60),
            (300, -53), (-300, -53), (-430, -75), (-490, -100)]
    fin = [(-300, -137), (-430, -305), (-490, -305), (-478, -122)]
    d.polygon([P(*p) for p in fin], fill=fill); d.line([P(*p) for p in fin], fill=col, width=int(3 * S))
    d.polygon([P(-430, -112), P(-530, -122), P(-530, -110), P(-440, -102)], fill=fill, outline=col)
    d.polygon([P(*p) for p in body], fill=fill); d.line([P(*p) for p in body + [body[0]]], fill=col, width=int(3 * S))
    d.polygon([P(-170, -58), P(100, -68), P(110, -60), P(-150, -52)], fill=fill, outline=col)  # wing root
    d.line([P(60, -64), P(100, -62)], fill=col, width=int(3 * S))  # pylon
    nac = [(40, -60), (60, -66), (205, -64), (210, -40), (205, -16), (60, -14), (40, -20)]
    d.polygon([P(*p) for p in nac], fill=fill); d.line([P(*p) for p in nac + [nac[0]]], fill=col, width=int(3 * S))
    for x in range(-380, 340, 26): d.ellipse([P(x, -116), P(x + 9, -107)], outline=col)
    d.polygon([P(396, -122), P(428, -110), P(432, -100), P(400, -104)], fill=(30, 34, 44), outline=col)  # cockpit windows
    for wx in (-18, 18):  # main gear
        d.line([P(0, -53), P(wx, -14)], fill=col, width=int(4 * S))
        c = _rot(wx, -14, a); d.ellipse([Q(gx + c[0] * s - 14 * s, gy + c[1] * s - 14 * s), Q(gx + c[0] * s + 14 * s, gy + c[1] * s + 14 * s)], outline=col, width=int(3 * S))
    d.line([P(360, -55), P(360, -22)], fill=col, width=int(4 * S))  # nose gear
    c = _rot(360, -12, a); d.ellipse([Q(gx + c[0] * s - 11 * s, gy + c[1] * s - 11 * s), Q(gx + c[0] * s + 11 * s, gy + c[1] * s + 11 * s)], outline=col, width=int(3 * S))

def a350_nose_tip(gx, gy, s=1.0, pitch=0.0):
    x, y = _rot(445, -100, math.radians(pitch)); return gx + x * s, gy + y * s

DASH_LIGHTS = [(-228, -146), (-236, -64), (-236, -54)]  # upper tail light (top of the fin), lower tail light, white strobe

def dash8_side(d, gx, gy, s=1.0, col=LINE, fill=BG, lights=True, t=0.0):
    """The Coast Guard DHC-8-315 from the side, high wing, T-tail, nose to the right."""
    P = lambda x, y: Q(gx + x * s, gy + y * s)
    fin = [(-150, -64), (-212, -142), (-242, -142), (-230, -70)]
    d.polygon([P(*p) for p in fin], fill=fill); d.line([P(*p) for p in fin + [fin[0]]], fill=col, width=int(3 * S))
    d.polygon([P(-196, -138), P(-264, -138), P(-264, -146), P(-200, -146)], fill=fill, outline=col)
    body = [(-236, -70), (-200, -66), (-120, -64), (90, -64), (118, -58), (132, -44), (126, -30), (100, -26), (-120, -26), (-200, -46), (-236, -60)]
    d.polygon([P(*p) for p in body], fill=fill); d.line([P(*p) for p in body + [body[0]]], fill=col, width=int(3 * S))
    for x in range(-150, 90, 22): d.rectangle([P(x, -54), P(x + 9, -46)], outline=col)
    d.polygon([P(98, -58), P(118, -56), P(122, -48), P(104, -50)], fill=(30, 34, 44), outline=col)
    d.polygon([P(-46, -64), P(34, -64), P(30, -72), P(-40, -72)], fill=fill, outline=col)  # high wing
    d.rounded_rectangle([P(-40, -62), P(66, -36)], radius=int(10 * s * S), fill=fill, outline=col, width=int(3 * S))  # nacelle
    d.line([P(70, -94), P(70, -6)], fill=col, width=int(3 * S))  # propeller
    d.line([P(0, -36), P(0, -12)], fill=col, width=int(4 * S)); d.ellipse([P(-10, -20), P(10, 0)], outline=col, width=int(3 * S))
    d.line([P(106, -26), P(106, -12)], fill=col, width=int(3 * S)); d.ellipse([P(98, -16), P(114, 0)], outline=col, width=int(3 * S))
    d.text(P(-60, -110), "JAPAN COAST GUARD", font=font("Bold", max(10, int(14 * s)), mono=True), fill=DIM, anchor="mm") if s >= 0.9 else None
    if lights:
        strobe = (t % 1.2) < 0.12
        for i, (x, y) in enumerate(DASH_LIGHTS):
            if i == 2 and not strobe: continue
            _glow_dot(d, gx + x * s, gy + y * s, 4 + 2 * (i == 2), WHITE_LT)

# ---------- from above (nose to the right; ang in degrees, 0 = nose right, positive turns the nose down the screen) ----------
def plane_top(d, x, y, s, ang=0.0, col=PAPER, kind="a350", fill=BG):
    a = math.radians(ang)
    P = lambda px, py: Q(x + (px * math.cos(a) - py * math.sin(a)) * s, y + (px * math.sin(a) + py * math.cos(a)) * s)
    if kind == "a350":
        for sg in (-1, 1):
            d.polygon([P(60, 18 * sg), P(-80, 18 * sg), P(-200, 290 * sg), P(-150, 290 * sg)], fill=fill, outline=col)
            d.polygon([P(-330, 14 * sg), P(-380, 14 * sg), P(-430, 120 * sg), P(-400, 120 * sg)], fill=fill, outline=col)
            d.polygon([P(10, 100 * sg - 22), P(130, 100 * sg - 22), P(130, 100 * sg + 22), P(10, 100 * sg + 22)], fill=fill, outline=col)
        body = [(-440, 0), (-400, -18), (330, -26), (390, -18), (420, 0), (390, 18), (330, 26), (-400, 18)]
    else:  # Dash 8: straight high wing, two propellers, T-tail
        for sg in (-1, 1):
            d.polygon([P(30, 12 * sg), P(-20, 12 * sg), P(-26, 200 * sg), P(18, 200 * sg)], fill=fill, outline=col)
            d.polygon([P(36, 70 * sg - 12), P(-60, 70 * sg - 12), P(-60, 70 * sg + 12), P(36, 70 * sg + 12)], fill=fill, outline=col)
            d.line([P(40, 70 * sg - 34), P(40, 70 * sg + 34)], fill=col, width=int(3 * S))
            d.polygon([P(-170, 6 * sg), P(-196, 6 * sg), P(-200, 62 * sg), P(-184, 62 * sg)], fill=fill, outline=col)
        body = [(-200, 0), (-180, -12), (110, -16), (140, -8), (148, 0), (140, 8), (110, 16), (-180, 12)]
    d.polygon([P(*p) for p in body], fill=fill)
    d.line([P(*p) for p in body + [body[0]]], fill=col, width=int(3 * S))

# ---------- the cold open and the approach: the pilots' view down runway 34R ----------
DASH_R = 560  # the Dash 8 stood about 560 m from the south-east end of runway C (2.1.2.1)
AIM_R = DASH_R - 150  # the A350's touchdown aiming point, about 150 m before it (2.18.2 a)

def approach(tag, d0, d1, dur, reveal=False, hud=False, labels=False, callouts=(), note=""):
    """Night, no moon. d0 -> d1: distance (m) from the A350's cockpit to the Dash 8 over the shot. The runway lights
    are drawn in perspective; the Dash 8 shows only three white tail lights (2.18.1) that sit in the row of centre line
    lights; reveal: lit by the landing lights in the last 160 m. callouts: (second, text) shown big at the bottom."""
    f, hy = 2000, 330
    def draw(d, t):
        dist = d0 + (d1 - d0) * min(1.0, t / dur)
        eye = DASH_R - dist
        h = 7.0 + max(0.0, AIM_R - eye) * math.tan(math.radians(3.0))
        d.rectangle([Q(0, 0), Q(W, hy)], fill=NIGHT); d.rectangle([Q(0, hy), Q(W, H)], fill=DARK_GROUND)
        for i in range(70):  # Tokyo on the horizon
            x = (i * 151) % W; yy = hy - 2 - (i * 7) % 9
            d.ellipse([Q(x - 2, yy - 2), Q(x + 2, yy + 2)], fill=(200, 150, 70) if i % 3 else (220, 210, 190))
        def pr(x, r, y=0.0):
            z = r - eye
            if z < 4: return None
            return (960 + f * x / z, hy + f * (h - y) / z, z)
        def dot(x, r, col, y=0.0, base=0.22):
            p = pr(x, r, y)
            if p and -50 < p[0] < W + 50 and p[1] < H + 40:
                _glow_dot(d, p[0], p[1], min(9.0, max(1.6, base * f / p[2])), col)
        a, b = pr(-30, max(eye + 5, 0)), pr(30, max(eye + 5, 0)); c, e = pr(-30, 3360), pr(30, 3360)
        if a and b: d.polygon([Q(a[0], min(a[1], 4000)), Q(c[0], c[1]), Q(e[0], e[1]), Q(b[0], min(b[1], 4000))], fill=(18, 20, 26))
        for r in range(-900, 0, 30): dot(0, r, WHITE_LT)  # approach lights
        for r in (-300, -600):
            for x in range(-15, 16, 3): dot(x, r, WHITE_LT)
        for x in range(-30, 31, 3): dot(x, 0, GREEN_LT)  # threshold
        for r in range(0, 3360, 60): dot(-30, r, WHITE_LT); dot(30, r, WHITE_LT)
        for r in range(15, 3360, 15): dot(0, r, WHITE_LT if r < 2460 else RED_LT)
        for r in range(150, 900, 60):  # touchdown zone lights
            for sg in (-1, 1):
                for k in range(3): dot(sg * (10 + 1.5 * k), r, WHITE_LT, base=0.15)
        for i in range(4): dot(-45 - 9 * i, AIM_R, RED_LT if i < 2 else WHITE_LT, y=1.0, base=0.3)  # PAPI
        lp = [pr(0, DASH_R + dx, y) for dx, y in ((0, 7.4), (0, 2.4), (0, 2.8))]
        dist_now = dist
        if reveal and dist_now < 160:
            k = 1 - dist_now / 160
            sc = f / max(dist_now, 4)
            cx, gy = 960, hy + f * h / max(dist_now, 4)
            g = fade((170, 168, 160), min(1.0, 0.25 + k))
            d.rectangle([Q(cx - 13.7 * sc, gy - 3.7 * sc), Q(cx + 13.7 * sc, gy - 3.2 * sc)], fill=g)  # high wing
            for sg in (-1, 1):
                d.ellipse([Q(cx + sg * 4.0 * sc - 0.6 * sc, gy - 3.4 * sc), Q(cx + sg * 4.0 * sc + 0.6 * sc, gy - 2.2 * sc)], fill=g)
                d.line([Q(cx + sg * 4.0 * sc, gy - 2.2 * sc), Q(cx + sg * 4.0 * sc, gy)], fill=g, width=max(2, int(0.3 * sc * S)))
            d.ellipse([Q(cx - 1.35 * sc, gy - 3.3 * sc), Q(cx + 1.35 * sc, gy - 0.6 * sc)], fill=g)
            d.polygon([Q(cx - 0.3 * sc, gy - 3.2 * sc), Q(cx + 0.3 * sc, gy - 3.2 * sc), Q(cx + 0.15 * sc, gy - 7.3 * sc), Q(cx - 0.15 * sc, gy - 7.3 * sc)], fill=g)
            d.rectangle([Q(cx - 4.0 * sc, gy - 7.4 * sc), Q(cx + 4.0 * sc, gy - 7.0 * sc)], fill=g)
        strobe = (t % 1.0) < 0.1
        for i, p in enumerate(lp):
            if p and (i < 2 or strobe): _glow_dot(d, p[0], p[1], min(9.0, max(2.0, 0.22 * f / p[2])) * (1.6 if i == 2 else 1.0), WHITE_LT)
        if hud:  # the head-up display: horizon line and flight path vector on the aiming point
            d.line([Q(560, hy), Q(860, hy)], fill=HUD, width=int(2 * S)); d.line([Q(1060, hy), Q(1360, hy)], fill=HUD, width=int(2 * S))
            ap = pr(0, AIM_R)
            if ap:
                x, y = ap[0], ap[1]
                d.ellipse([Q(x - 16, y - 16), Q(x + 16, y + 16)], outline=HUD, width=int(3 * S))
                d.line([Q(x - 46, y), Q(x - 16, y)], fill=HUD, width=int(3 * S)); d.line([Q(x + 16, y), Q(x + 46, y)], fill=HUD, width=int(3 * S))
                d.line([Q(x, y - 16), Q(x, y - 34)], fill=HUD, width=int(3 * S))
            d.text(Q(1700, 180), "HUD", font=font("Bold", 30, mono=True), fill=HUD, anchor="mm")
        if labels and lp[0]:
            p = lp[0]
            _arrow(d, (p[0] - 300, 150), (p[0] - 12, p[1] - 10), AMBER, 4)
            d.text(Q(p[0] - 310, 130), "the Dash 8: three white tail lights", font=font("Bold", 38), fill=AMBER, anchor="rm")
            q = pr(0, DASH_R - 200)
            if q:
                _arrow(d, (q[0] - 420, q[1] + 170), (q[0] - 20, q[1] + 6), LINE, 4)
                d.text(Q(q[0] - 430, q[1] + 200), "runway centre line lights", font=font("Bold", 38), fill=LINE, anchor="rm" if q[0] - 430 > 700 else "lm")
        shown = [c for c in callouts if t >= c[0]]
        if shown: d.text(Q(960, 960), shown[-1][1], font=font("ExtraBold", 110), fill=AMBER, anchor="mm", stroke_width=6, stroke_fill=NIGHT)
        if note: d.text(Q(960, 1010), note, font=font("SemiBold", 36), fill=PAPER, anchor="mm", stroke_width=6, stroke_fill=NIGHT)
        stamp(d, tag)
    return draw

def rear_lights(tag):
    """The Dash 8 seen from behind at night: what the A350 could see. Silhouette faint, three white lights labelled."""
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, H)], fill=NIGHT); stamp(d, tag)
        cx, gy, sc = 760, 820, 58
        g = (34, 36, 44)
        d.rectangle([Q(cx - 13.7 * sc, gy - 3.7 * sc), Q(cx + 13.7 * sc, gy - 3.2 * sc)], fill=g)
        for sg in (-1, 1):
            d.ellipse([Q(cx + sg * 4.0 * sc - 0.6 * sc, gy - 3.4 * sc), Q(cx + sg * 4.0 * sc + 0.6 * sc, gy - 2.2 * sc)], fill=g)
            d.line([Q(cx + sg * 4.0 * sc, gy - 2.2 * sc), Q(cx + sg * 4.0 * sc, gy)], fill=g, width=int(6 * S))
        d.ellipse([Q(cx - 1.35 * sc, gy - 3.3 * sc), Q(cx + 1.35 * sc, gy - 0.6 * sc)], fill=g)
        d.polygon([Q(cx - 0.3 * sc, gy - 3.2 * sc), Q(cx + 0.3 * sc, gy - 3.2 * sc), Q(cx + 0.15 * sc, gy - 7.3 * sc), Q(cx - 0.15 * sc, gy - 7.3 * sc)], fill=g)
        d.rectangle([Q(cx - 4.0 * sc, gy - 7.4 * sc), Q(cx + 4.0 * sc, gy - 7.0 * sc)], fill=g)
        for x in range(-20, 21):  # runway centre line lights receding below it
            pass
        for i in range(6): _glow_dot(d, cx, gy + 40 + i * 34, 7 - i * 0.6, WHITE_LT)
        strobe = (t % 1.0) < 0.15
        pts = [((cx, gy - 7.4 * sc), "upper tail light", 0.6), ((cx, gy - 1.0 * sc), "lower tail light", 1.4), ((cx + 26, gy - 1.3 * sc), "anti-collision strobe (white)", 2.2)]
        for i, ((x, y), lab, at) in enumerate(pts):
            if i < 2 or strobe: _glow_dot(d, x, y, 9, WHITE_LT)
            if t > at:
                ly = 300 + i * 150
                _arrow(d, (1240, ly), (x + 30, y), AMBER, 3)
                d.text(Q(1260, ly), lab, font=font("Bold", 40), fill=AMBER, anchor="lm")
        if t > 3.0:
            d.text(Q(1260, 780), "white, like the runway lights", font=font("SemiBold", 38), fill=LINE, anchor="lm")
            d.text(Q(1260, 836), "JTSB test: same type, night, no moon", font=font("Medium", 32), fill=DIM, anchor="lm")
    return draw

# ---------- Haneda, runway C from above (landing direction to the right; not to scale across) ----------
_VIEW = [-250, 1350]  # the stretch of runway drawn (m from the south-east end); the slide shows all of it
RX = lambda r: 150 + 1620 * (r - _VIEW[0]) / (_VIEW[1] - _VIEW[0])
RY, TY = 650, 420  # runway centre line and taxiway C (on screen)

def _airport_base(d, t, stopbars=False):
    d.rectangle([Q(0, 0), Q(W, H)], fill=(14, 20, 22))
    d.rectangle([Q(0, RY + 70), Q(W, H)], fill=GRASS)
    d.rectangle([Q(0, TY + 40), Q(W, RY - 70)], fill=GRASS)
    d.rectangle([Q(RX(0), RY - 45), Q(RX(3360), RY + 45)], fill=ASPHALT)
    _dashed(d, [(RX(0), RY), (RX(3360), RY)], (150, 150, 140), 3, 34, 26)
    for x in range(-15, 16, 6): d.ellipse([Q(RX(0) - 4, RY + x * 2.4 - 4), Q(RX(0) + 4, RY + x * 2.4 + 4)], fill=GREEN_LT)
    d.rectangle([Q(RX(-300), TY - 16), Q(RX(3400), TY + 16)], fill=ASPHALT)
    for name, r in (("C1", 0), ("C5", DASH_R)):
        x = RX(r)
        d.rectangle([Q(x - 16, TY), Q(x + 16, RY - 45)], fill=ASPHALT)
        d.text(Q(x - 26, TY + 60), name, font=font("Bold", 30, mono=True), fill=YELLOW, anchor="rm")
        _dashed(d, [(x - 22, RY - 92), (x + 22, RY - 92)], YELLOW, 4, 8, 6)
        if stopbars:
            for k in range(5): d.ellipse([Q(x - 18 + k * 9, RY - 82), Q(x - 12 + k * 9, RY - 76)], fill=(110, 50, 50))
    rl = RX(min(3360, _VIEW[1]) - 520)
    d.text(Q(rl, RY + 18), "RUNWAY 34R (C) · 3,360 m", font=font("Bold", 30, mono=True), fill=(120, 124, 130), anchor="mm")
    d.text(Q(RX(_VIEW[1]) - 300, TY - 50), "TAXIWAY C", font=font("Bold", 28, mono=True), fill=DIM, anchor="mm")
    d.text(Q(1880, 1050), "east, toward the sea ↓ · not to scale", font=font("Medium", 26), fill=DIM, anchor="rm")
    d.rectangle([Q(1520, 160), Q(1560, 260)], outline=LINE, width=int(3 * S)); d.polygon([Q(1505, 160), Q(1575, 160), Q(1560, 130), Q(1520, 130)], outline=LINE)
    d.text(Q(1600, 210), "control tower", font=font("SemiBold", 28), fill=LINE, anchor="lm")
    d.text(Q(RX(0) - 30, RY + 100), "landing direction →", font=font("SemiBold", 28), fill=DIM, anchor="lm")

def _dash_path(u):
    """The Dash 8: along taxiway C to C5 (0-0.45), to the holding line (0.45-0.6), onto the runway and lined up (0.6-1)."""
    x5 = RX(DASH_R)
    if u < 0.45: k = u / 0.45; return (RX(1300) + (x5 - RX(1300)) * k, TY, 180)
    if u < 0.6: k = (u - 0.45) / 0.15; return (x5, TY + (RY - 112 - TY) * k, 180 - 90 * min(1, k * 3))
    k = (u - 0.6) / 0.4
    if k < 0.6: kk = k / 0.6; return (x5, RY - 112 + 112 * kk, 90 - 90 * max(0, kk - 0.5) * 2)
    return (x5, RY, 0)

def airport(tag, mode="taxi", run_s=6.0, note=""):
    """mode: 'taxi' (to the holding point C5), 'enter' (across the line, lined up, stop bars out of service), 'land' (the
    A350 lands onto it), 'slide' (the A350's 1,400 m run, then about 300 m through the grass to the stop)."""
    def draw(d, t):
        _VIEW[:] = [-150, 3420] if mode == "slide" else [-250, 1350]
        big = mode != "slide"
        sd, sa = (0.3, 0.26) if big else (0.12, 0.14)
        _airport_base(d, t, stopbars=mode == "enter")
        u = min(1.0, t / run_s)
        if big:  # departures queueing toward C1, ahead of the Dash 8
            for r in (200, 390): plane_top(d, RX(r), TY, 0.2, 180, col=DIM)
        if mode == "taxi": p = _dash_path(0.6 * u)
        elif mode == "enter": p = _dash_path(0.6 + 0.4 * u)
        else: p = (RX(DASH_R), RY, 0)
        jal_r = None
        if mode == "taxi": jal_r = -2400 + 600 * u
        elif mode == "enter": jal_r = -1500 + 500 * u
        elif mode == "land": jal_r = -900 + (DASH_R + 900) * ease(u)
        hit = mode == "land" and u >= 1.0
        if mode != "slide" and not hit:
            plane_top(d, p[0], p[1], sd, p[2], col=AMBER, kind="dash8")
            if p[1] == TY: d.text(Q(p[0], p[1] - 80), "JA722A · Dash 8", font=font("Bold", 32), fill=AMBER, anchor="mm")
            else: d.text(Q(p[0] - 90, p[1] - 40), "JA722A", font=font("Bold", 32), fill=AMBER, anchor="rm")
        if jal_r is not None and not hit:
            jx = RX(jal_r)
            if jx > -150: plane_top(d, jx, RY, sa, 0, col=PAPER)
            d.text(Q(max(150, jx), RY + 150), "JAL 516" + (" · on final approach" if jx < 150 else ""), font=font("Bold", 32), fill=PAPER, anchor="lm" if jx < 150 else "mm")
        if mode == "taxi" and u > 0.75:
            d.text(Q(RX(DASH_R) + 60, RY - 92), "holding point C5: stop here", font=font("SemiBold", 32), fill=YELLOW, anchor="lm")
        if mode == "enter":
            d.text(Q(RX(DASH_R) + 60, RY - 92), "stop bar lights: out of service (construction)", font=font("SemiBold", 32), fill=(230, 120, 110), anchor="lm")
            if u > 0.3: d.text(Q(RX(DASH_R) + 60, RY - 150), "17:46:13 · across the holding line", font=font("Bold", 34), fill=AMBER, anchor="lm")
            if u > 0.95: d.text(Q(RX(DASH_R) + 60, RY + 110), "17:46:46 · lined up, about 560 m from the runway end", font=font("Bold", 34), fill=AMBER, anchor="lm")
        if hit:
            k = t - run_s
            if k < 0.5: d.ellipse([Q(RX(DASH_R) - 300 * (k + 0.1), RY - 300 * (k + 0.1)), Q(RX(DASH_R) + 300 * (k + 0.1), RY + 300 * (k + 0.1))], outline=(255, 214, 90), width=int(10 * S))
            _flames(d, RX(DASH_R), RY, 90, t, min(1.0, k * 2))
            plane_top(d, RX(DASH_R + 250 * min(1, k)), RY, sa, 0, col=PAPER)
            d.text(Q(RX(DASH_R), RY + 150), "17:47:27 · 120 knots", font=font("Bold", 40), fill=RED, anchor="mm")
        if mode == "slide":
            _flames(d, RX(DASH_R + 40), RY, 60, t, 0.9)
            r_off, r_end = 2118, 2298
            k = ease(u)
            path = [(RX(DASH_R + (r_off - DASH_R) * j / 20), RY) for j in range(21)]
            path += [(RX(r_off + (r_end - r_off) * j / 10), RY + 120 * (j / 10) ** 1.5) for j in range(1, 11)]
            n = max(2, int(len(path) * k))
            d.line([Q(*q) for q in path[:n]], fill=RED, width=int(5 * S))
            x, y = path[n - 1]
            plane_top(d, x, y, sa, 0 if n <= 21 else 18, col=PAPER)
            _flames(d, x - 30, y, 26, t, 0.7)
            d.text(Q(RX(DASH_R), RY + 110), "collision", font=font("Bold", 32), fill=RED, anchor="mm")
            if k > 0.5: d.text(Q(RX((DASH_R + r_off) / 2), RY - 100), "about 1,400 m on the runway · brakes and steering gone", font=font("Bold", 34), fill=PAPER, anchor="mm")
            if k > 0.97:
                d.text(Q(RX(r_end), RY + 240), "17:48:14 · stopped in the grass", font=font("Bold", 36), fill=AMBER, anchor="mm")
                d.text(Q(RX(r_end), RY + 292), "after about 300 m off the runway", font=font("Medium", 32), fill=LINE, anchor="mm")
        if note: d.text(Q(60, 1040), note, font=font("SemiBold", 32), fill=PAPER, anchor="lm")
        stamp(d, tag)
    return draw

# ---------- the radio call ----------
def radio(tag):
    """What the tower said (recorded) and what the captain later remembered (his statement)."""
    said = "JA722A, Tokyo Tower, good evening. Number one, taxi to holding point C5."
    heard = "Runway 34R, line up and wait, you are number one."
    def draw(d, t):
        grid(d); stamp(d, tag)
        for i, (head, sub, txt, col, at) in enumerate((("SAID", "ATC recording · 17:45:14", said, LINE, 0.3), ("REMEMBERED", "the Dash 8 captain, to the investigators", heard, AMBER, 3.2))):
            if t < at: continue
            x0 = 120 + i * 860
            d.rounded_rectangle([Q(x0, 220), Q(x0 + 800, 900)], radius=int(20 * S), outline=col, width=int(4 * S), fill=(16, 20, 30))
            d.text(Q(x0 + 50, 290), head, font=font("ExtraBold", 64), fill=col, anchor="lm")
            d.text(Q(x0 + 50, 360), sub, font=font("Medium", 30), fill=DIM, anchor="lm")
            k = min(1.0, (t - at) / 1.8)
            shown = txt[: int(len(txt) * k)]
            for j, part in enumerate(textwrap.wrap(shown, 21)):
                d.text(Q(x0 + 50, 460 + j * 78), part, font=font("Bold", 52, mono=True), fill=PAPER, anchor="lm")
            for b in range(28):  # a small voice wave
                hgt = 8 + 26 * abs(math.sin(b * 1.7 + t * 6)) * (1 if k < 1 else 0.2)
                d.line([Q(x0 + 50 + b * 24, 830 - hgt), Q(x0 + 50 + b * 24, 830 + hgt)], fill=fade(col, 0.6), width=int(4 * S))
        if t > 5.5: d.text(Q(960, 980), "no other instruction to the Dash 8 was recorded", font=font("SemiBold", 38), fill=PAPER, anchor="mm")
    return draw

# ---------- the tower's screen ----------
def taps(tag, run_s=8.0):
    """The airport surface display in the tower: runway C turns yellow from 17:46:20 to 17:47:28. No sound."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.rounded_rectangle([Q(160, 170), Q(1340, 900)], radius=int(18 * S), fill=(4, 8, 14), outline=DIM, width=int(6 * S))
        sec = min(68, 68 * t / run_s)
        warn = t > 0.6
        rc = YELLOW if warn and int(t * 2.5) % 2 == 0 else (YELLOW if warn else (60, 70, 80))
        d.rectangle([Q(240, 520), Q(1260, 580)], fill=fade(rc, 0.9) if warn else (40, 48, 58))
        d.rectangle([Q(240, 380), Q(1260, 396)], fill=(40, 48, 58))
        d.rectangle([Q(420, 396), Q(436, 520)], fill=(40, 48, 58))
        d.text(Q(250, 610), "RWY 34R", font=font("Bold", 26, mono=True), fill=(110, 120, 130), anchor="lm")
        for (x, y, lab, up) in ((428, 550, "JA722A", True), (250 + 170 * min(1, t / run_s), 550, "JAL516", False)):
            col = YELLOW if warn else HUD
            d.polygon([Q(x - 10, y - 10), Q(x + 10, y - 10), Q(x + 10, y + 10), Q(x - 10, y + 10)], fill=col)
            d.line([Q(x, y), Q(x + 40, y - 90 if up else y + 90)], fill=col, width=int(2 * S))
            d.text(Q(x + 46, y - 100 if up else y + 120), lab, font=font("Bold", 30, mono=True), fill=col, anchor="ls")
        d.text(Q(750, 820), "AIRPORT SURFACE DISPLAY (ILLUSTRATION)", font=font("Bold", 26, mono=True), fill=DIM, anchor="mm")
        sx, sy = 1560, 360  # a speaker with a cross: no sound
        d.polygon([Q(sx - 60, sy - 30), Q(sx - 20, sy - 30), Q(sx + 30, sy - 75), Q(sx + 30, sy + 75), Q(sx - 20, sy + 30), Q(sx - 60, sy + 30)], outline=LINE, fill=(16, 20, 30))
        d.line([Q(sx + 60, sy - 50), Q(sx + 150, sy + 50)], fill=RED, width=int(8 * S)); d.line([Q(sx + 150, sy - 50), Q(sx + 60, sy + 50)], fill=RED, width=int(8 * S))
        d.text(Q(1600, 500), "no sound", font=font("ExtraBold", 54), fill=RED, anchor="mm")
        d.text(Q(1600, 640), f"{int(sec)} s", font=font("ExtraBold", 110), fill=YELLOW, anchor="mm")
        d.text(Q(1600, 730), "of warning", font=font("SemiBold", 36), fill=LINE, anchor="mm")
        d.text(Q(1600, 790), "17:46:20 to 17:47:28", font=font("Bold", 28, mono=True), fill=DIM, anchor="mm")
    return draw

# ---------- three clocks side by side ----------
T0, T1 = 17 * 3600 + 44 * 60 + 50, 17 * 3600 + 47 * 60 + 30
def _ts(h, m, s): return h * 3600 + m * 60 + s
LANES = [("JAL 516 · A350", PAPER, [(_ts(17, 44, 56), "cleared to land"), (_ts(17, 45, 40), "hand-flown from 1,140 ft"),
                                    (_ts(17, 46, 37), "500 ft"), (_ts(17, 47, 26), "touchdown")]),
         ("TOWER", LINE, [(_ts(17, 45, 14), "\"taxi to holding point C5\""), (_ts(17, 46, 11), "radar asks for closer arrivals"),
                          (_ts(17, 46, 20), "silent warning on"), (_ts(17, 47, 12), "\"what's happening with JAL?\"")]),
         ("JA722A · DASH 8", AMBER, [(_ts(17, 45, 25), "before take-off checklist"), (_ts(17, 46, 13), "across the holding line"),
                                     (_ts(17, 46, 47), "stopped on the runway"), (_ts(17, 47, 3), "cockpit silent")])]

def lanes(tag, run_s=10.0, upto=None):
    x0, x1 = 360, 1820
    X = lambda s: x0 + (x1 - x0) * (s - T0) / (T1 - T0)
    def draw(d, t):
        grid(d); stamp(d, tag)
        now = T0 + (T1 - T0) * min(1.0, t / run_s) if upto is None else upto
        for i, (name, col, ev) in enumerate(LANES):
            y = 290 + i * 260
            d.text(Q(80, y), name, font=font("Bold", 30, mono=True), fill=col, anchor="lm")
            d.line([Q(x0, y), Q(x1, y)], fill=DIM, width=int(3 * S))
            for j, (s_, txt) in enumerate(ev):
                if s_ > now: continue
                x = X(s_)
                d.ellipse([Q(x - 12, y - 12), Q(x + 12, y + 12)], fill=col)
                ty = y - 44 if j % 2 == 0 else y + 44
                for k, part in enumerate(textwrap.wrap(txt, 17)):
                    d.text(Q(x, ty + (k - (len(textwrap.wrap(txt, 17)) - 1 if j % 2 == 0 else 0)) * 36), part, font=font("SemiBold", 30), fill=col, anchor="mm")
        xn = X(now)
        d.line([Q(xn, 190), Q(xn, 860)], fill=RED, width=int(3 * S))
        h, r = divmod(int(now), 3600); m, s_ = divmod(r, 60)
        d.text(Q(xn, 920), f"{h}:{m:02d}:{s_:02d}", font=font("Bold", 40, mono=True), fill=RED, anchor="mm")
    return draw

# ---------- the collision, side view ----------
def collision(tag, imp=6.0, after=True):
    """The Dash 8 standing on the runway; the A350, main wheels just down, nose 3.5° up, rolls in from the left; its
    nose meets the T-tail, its engines the wings; then fire. Shown with restraint."""
    gy = 790; dx, ds = 1320, 1.15
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, H)], fill=NIGHT); stamp(d, tag)
        d.rectangle([Q(0, gy), Q(W, H)], fill=(18, 20, 26))
        for x in range(0, W, 90): _glow_dot(d, x + 20, gy + 26, 3, WHITE_LT)
        tip_target = dx + (-242) * ds  # the T-tail
        tip0 = a350_nose_tip(0, gy, 1.0, 3.5)[0]
        gx_imp = tip_target - tip0
        k = t / imp
        gx = gx_imp - 1500 * (1 - k) if k < 1 else gx_imp + 520 * min(1.0, (t - imp) / 1.6)
        if k < 1:
            dash8_side(d, dx, gy, ds, col=AMBER, t=t)
        else:
            u = t - imp
            if u < 0.6: d.ellipse([Q(dx - 120 - 600 * u, gy - 120 - 600 * u), Q(dx - 120 + 600 * u, gy - 120 + 600 * u)], outline=(255, 214, 90), width=int(12 * S))
            _flames(d, dx - 80, gy - 70, 160, t, min(1.0, u * 2))
            _smoke(d, dx - 80, gy - 160, t, min(1.0, u), -60, -120, n=12, size=70)
        a350_side(d, gx, gy, 1.0, col=PAPER, pitch=3.5, lights=k < 1, fill=NIGHT)
        if k >= 1:
            _flames(d, gx + 60, gy - 30, 70, t + 0.4, 0.8)
        if 0.25 < k < 1:
            d.text(Q(120, 170), "JAL 516 · 120 knots · nose 3.5° up · nose wheel in the air", font=font("Bold", 36), fill=PAPER, anchor="lm")
            d.text(Q(dx, gy + 120), "JA722A · stopped on the runway", font=font("Bold", 34), fill=AMBER, anchor="mm")
        if k >= 1: d.text(Q(960, 170), "17:47:27", font=font("ExtraBold", 90), fill=RED, anchor="mm")
    return draw

# ---------- the damaged nose ----------
def nose(tag):
    """The A350's nose cut open: cockpit and cabin floor held; under it, the avionics bay with the brake and rudder
    pedal sensors and the wiring junctions, damaged (2.14.4.2)."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        ox, oy = 300, 300
        outline = [(0, 120), (300, 60), (700, 40), (980, 70), (1180, 160), (1300, 320), (1280, 430), (1150, 520), (900, 580), (0, 600)]
        d.line([Q(ox + x, oy + y) for x, y in outline], fill=PAPER, width=int(4 * S))
        d.line([Q(ox, oy + 330), Q(ox + 1160, oy + 330)], fill=PAPER, width=int(5 * S))  # cockpit and cabin floor
        d.text(Q(ox + 420, oy + 200), "COCKPIT", font=font("Bold", 34, mono=True), fill=LINE, anchor="mm")
        d.text(Q(ox + 80, oy + 200), "CABIN →", font=font("Bold", 30, mono=True), fill=DIM, anchor="lm")
        d.polygon([Q(ox + 900, oy + 90), Q(ox + 1080, oy + 150), Q(ox + 1100, oy + 220), Q(ox + 900, oy + 190)], fill=(30, 34, 44), outline=LINE)
        d.line([Q(ox + 1120, oy + 160), Q(ox + 1120, oy + 540)], fill=DIM, width=int(4 * S))
        d.text(Q(ox + 1140, oy + 120), "forward bulkhead", font=font("Medium", 26), fill=DIM, anchor="lm")
        d.text(Q(ox + 480, oy + 372), "AVIONICS BAY", font=font("Bold", 34, mono=True), fill=AMBER, anchor="mm")
        items = [(ox + 800, oy + 400, "brake pedal sensors"), (ox + 980, oy + 470, "rudder pedal sensor"), (ox + 600, oy + 470, "wiring junctions"), (ox + 300, oy + 440, "power distribution")]
        for i, (x, y, lab) in enumerate(items):
            if t < 0.8 + i * 0.8: continue
            d.rectangle([Q(x - 22, y - 16), Q(x + 22, y + 16)], fill=RED)
            d.text(Q(x, y + 50), lab, font=font("SemiBold", 28), fill=PAPER, anchor="mm")
        if t > 0.5:
            k = ease((t - 0.5) / 1.5)
            x = ox + 1500 - 260 * k
            d.polygon([Q(x, oy + 240), Q(x + 200, oy + 220), Q(x + 200, oy + 300), Q(x, oy + 290)], fill=AMBER)
            d.text(Q(x + 100, oy + 190), "the Dash 8's rudder", font=font("SemiBold", 28), fill=AMBER, anchor="mm")
        if t > 4.2: d.text(Q(960, 1000), "cockpit and cabin: no major damage · the systems under the floor: badly hit", font=font("Bold", 36), fill=PAPER, anchor="mm")
    return draw

# ---------- getting out ----------
A_DOORS = {"1": 330, "2": 150, "3": -150, "4": -360}

def doors(tag, at=None, smoke=0.0, flow=True, engine=True, note=""):
    """The A350 from above with its eight doors: fire outside L2, R2, L3, R3, R4 (sparks at R4); L1 and R1 open first,
    L4 later. Smoke rises from the floor near door 3 and spreads. at: second (of the shot) each door changes."""
    cx, cy, s = 960, 470, 1.55
    base = {"2L": 0.4, "2R": 0.7, "3L": 1.0, "3R": 1.3, "4R": 1.6, "1L": 99, "1R": 99, "4L": 99}
    def draw(d, t):
        grid(d); stamp(d, tag)
        when = dict(base); when.update(at or {})
        for sg in (-1, 1):  # wings, engines, tail
            d.polygon([Q(cx + 60 * s, cy + 18 * s * sg), Q(cx - 80 * s, cy + 18 * s * sg), Q(cx - 200 * s, cy + 250 * sg), Q(cx - 150 * s, cy + 250 * sg)], fill=BG, outline=PAPER)
            d.rounded_rectangle([Q(cx + 10 * s, cy + 100 * sg - 22), Q(cx + 120 * s, cy + 100 * sg + 22)], radius=int(10 * S), fill=BG, outline=PAPER, width=int(3 * S))
            d.polygon([Q(cx - 330 * s, cy + 14 * s * sg), Q(cx - 380 * s, cy + 14 * s * sg), Q(cx - 420 * s, cy + 110 * sg), Q(cx - 400 * s, cy + 110 * sg)], fill=BG, outline=PAPER)
        for sg, ex in ((-1, cx + 40 * s), (1, cx + 40 * s)):
            _flames(d, ex, cy + 100 * sg, 46, t + sg, 0.8)
        body = [(-440, 0), (-400, -26), (330, -30), (390, -22), (430, 0), (390, 22), (330, 30), (-400, 26)]
        d.polygon([Q(cx + x * s, cy + y * s) for x, y in body], fill=(22, 26, 34))
        d.line([Q(cx + x * s, cy + y * s) for x, y in body + [body[0]]], fill=PAPER, width=int(3 * S))
        if smoke > 0:  # smoke from the floor near door 3, spreading forward and aft
            k = min(1.0, smoke * (0.4 + t / 8))
            for i in range(16):
                x = cx + max(-370, min(300, -150 + (i - 8) * 22 * k * 2.0)) * s; r = 18 + 10 * k
                d.ellipse([Q(x - r, cy - 22), Q(x + r, cy + 22)], fill=fade(SMOKE_IN, 0.45 + 0.4 * k))
        for name, pos in A_DOORS.items():
            for side in "LR":
                key = name + side
                x = cx + pos * s; y = cy + (-30 if side == "L" else 30) * s
                fire = key in ("2L", "2R", "3L", "3R", "4R")
                if fire and t > when[key]:
                    col = RED
                    _flames(d, x, y + (-60 if side == "L" else 60), 30, t + pos, 0.8)
                elif not fire and t > when[key]:
                    col = GREEN
                else:
                    col = DIM
                d.rectangle([Q(x - 18, y - 10), Q(x + 18, y + 10)], fill=col)
                d.text(Q(x, y + (-112 if side == "L" else 112)), key[::-1], font=font("Bold", 30, mono=True), fill=col, anchor="mm")
                if col == GREEN and flow:
                    sg = -1 if side == "L" else 1
                    for i in range(6):
                        u = ((t * 0.9 + i / 6) % 1.0)
                        d.ellipse([Q(x - 8 + 60 * u * (1 if name == "1" else -1), y + sg * (24 + 150 * u) - 8), Q(x + 8 + 60 * u * (1 if name == "1" else -1), y + sg * (24 + 150 * u) + 8)], fill=GREEN)
        if engine:  # the right engine kept running: sparks from its exhaust, toward the rear
            ex, ey = cx + 10 * s, cy + 100 * 1
            for i in range(9):
                u = ((t * 1.3 + i / 9) % 1.0)
                d.ellipse([Q(ex - 30 - 380 * u - 4, ey + 30 * math.sin(i * 1.7) - 4), Q(ex - 30 - 380 * u + 4, ey + 30 * math.sin(i * 1.7) + 4)], fill=(255, 200, 90))
            d.text(Q(cx - 140, cy + 280), "right engine still running · sparks", font=font("SemiBold", 30), fill=(255, 200, 90), anchor="mm")
        d.text(Q(1870, cy), "nose →", font=font("Bold", 28, mono=True), fill=PAPER, anchor="rm")
        rows = [(RED, "fire outside: not used", min(when["2L"], when["2R"])), (GREEN, "opened", min(when["1L"], when["1R"], when["4L"]))]
        for i, (col, txt, at_) in enumerate(rows):
            if t < at_: continue
            y = 930 + i * 52
            d.rectangle([Q(160, y - 12), Q(190, y + 12)], fill=col); d.text(Q(210, y), txt, font=font("SemiBold", 32), fill=LINE, anchor="lm")
        if note: d.text(Q(1860, 1000), note, font=font("SemiBold", 34), fill=PAPER, anchor="rm")
    return draw

def slide(tag):
    """Door L4: the aircraft tilted forward on its broken nose gear, so the rear door was high and its slide steep."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        gy = 900
        d.line([Q(100, gy), Q(1820, gy)], fill=DIM, width=int(4 * S))
        for (h, ang, col, lab, at) in ((5.15, 34.0, DIM, "normal: 5.15 m · about 34°", 0.3), (6.82, 48.0, RED, "that night: 6.82 m · about 48°", 1.8)):
            if t < at: continue
            k = ease((t - at) / 1.0)
            px = 1300; top = gy - h * 100
            dxs = h * 100 / math.tan(math.radians(ang))
            d.line([Q(px, gy), Q(px, top)], fill=col, width=int(3 * S))
            d.line([Q(px, top), Q(px - dxs * k, top + h * 100 * k)], fill=col, width=int(8 * S))
            d.rectangle([Q(px, top - 40), Q(px + 30, top)], fill=col)
            if k >= 1: d.text(Q(px - dxs - 40, gy - 40 - (60 if col == RED else 0)), lab, font=font("Bold", 36), fill=col, anchor="rm")
        if t > 2.4:
            d.line([Q(1330, 900 - 682), Q(1820, 900 - 682 + 120)], fill=PAPER, width=int(4 * S))
            d.text(Q(1600, 160), "the cabin floor, tilted forward", font=font("Medium", 30), fill=LINE, anchor="mm")
        if t > 3.4: d.text(Q(960, 1010), "\"Sit down and slide.\"", font=font("ExtraBold", 54), fill=PAPER, anchor="mm")
    return draw

def evac_clock(tag, events, upto, run_s=8.0):
    """Minutes since the A350 stopped (17:48:14); events tick on."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        sec = min(upto, upto * t / run_s)
        cx, cy, r = 470, 560, 300
        d.ellipse([Q(cx - r, cy - r), Q(cx + r, cy + r)], outline=DIM, width=int(8 * S))
        d.arc([Q(cx - r, cy - r), Q(cx + r, cy + r)], -90, -90 + 360 * sec / 600, fill=AMBER, width=int(14 * S))
        d.text(Q(cx, cy - 10), f"{int(sec) // 60}:{int(sec) % 60:02d}", font=font("ExtraBold", 130), fill=PAPER, anchor="mm")
        d.text(Q(cx, cy + 110), "since the stop", font=font("Medium", 30), fill=DIM, anchor="mm")
        y = 230
        for s_, clock, txt, col in events:
            if sec < s_: continue
            d.text(Q(880, y), clock, font=font("Bold", 32, mono=True), fill=AMBER)
            for j, part in enumerate(textwrap.wrap(txt, 36)): d.text(Q(1060, y + j * 44), part, font=font("SemiBold", 34), fill=col)
            y += 44 * max(1, len(textwrap.wrap(txt, 36))) + 40
    return draw

# ---------- map ----------
def _ll(lat, lon): return (960 + (lon - 139.0) * 70, 80 + (44.5 - lat) * 89)
HONSHU = [(41.52, 140.91), (41.40, 141.46), (40.55, 141.53), (39.64, 141.98), (38.90, 141.65), (38.30, 141.53), (38.25, 141.0), (37.75, 141.0), (36.95, 140.95),
          (36.35, 140.6), (35.74, 140.86), (35.15, 140.35), (34.90, 139.85), (35.30, 139.80), (35.60, 140.05), (35.65, 139.85), (35.45, 139.65), (35.14, 139.67),
          (35.30, 139.40), (35.10, 139.10), (34.60, 138.85), (35.05, 138.85), (34.75, 138.30), (34.60, 138.20), (34.70, 137.60), (34.58, 137.0), (35.05, 136.85),
          (34.70, 136.55), (34.30, 136.85), (33.45, 135.77), (33.95, 135.10), (34.25, 135.15), (34.65, 135.40), (34.70, 135.10), (34.75, 134.40), (34.55, 133.90),
          (34.35, 133.20), (34.30, 132.45), (33.95, 131.80), (33.95, 130.90), (34.40, 131.40), (34.90, 132.10), (35.45, 132.65), (35.55, 133.30), (35.55, 134.20),
          (35.65, 134.90), (35.78, 135.22), (35.50, 135.50), (35.65, 136.05), (36.20, 136.10), (36.40, 136.35), (36.60, 136.60), (37.00, 136.70), (37.40, 136.85),
          (37.52, 137.35), (37.25, 137.15), (37.05, 136.98), (36.85, 136.98), (36.76, 137.22), (36.95, 137.60), (37.05, 137.85), (37.40, 138.55), (37.95, 139.05),
          (38.40, 139.45), (38.90, 139.80), (39.70, 140.05), (39.95, 139.70), (40.10, 139.95), (40.65, 139.93), (41.10, 140.25), (41.25, 140.35), (40.85, 140.75),
          (41.27, 141.20)]
HOKKAIDO = [(41.43, 140.10), (41.77, 140.73), (41.80, 141.17), (42.10, 140.58), (42.52, 140.37), (42.32, 140.97), (42.63, 141.60), (42.17, 142.77), (41.93, 143.24),
            (42.30, 143.35), (42.98, 144.37), (43.33, 145.58), (43.60, 145.25), (44.35, 145.33), (44.02, 144.27), (44.35, 143.35), (45.00, 142.50), (45.52, 141.94),
            (45.40, 141.67), (44.90, 141.75), (43.90, 141.63), (43.20, 141.00), (43.20, 140.40), (42.80, 140.25), (42.30, 139.85), (41.87, 140.12)]
SHIKOKU = [(34.30, 133.65), (34.35, 134.20), (34.20, 134.60), (33.85, 134.75), (33.25, 134.20), (32.75, 132.95), (33.35, 132.45), (33.90, 132.70), (34.05, 133.00)]
PLACES = {"New Chitose (Sapporo)": (42.775, 141.692), "Tokyo Haneda": (35.553, 139.780), "Niigata": (37.956, 139.120), "Komatsu": (36.394, 136.407)}
NOTO = (37.50, 137.27)

def japan(tag, jal=True, quake=False, coast=False, run_s=5.0):
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, H)], fill=(16, 26, 44)); stamp(d, tag)
        for poly in (HONSHU, HOKKAIDO, SHIKOKU):
            d.polygon([Q(*_ll(*p)) for p in poly], fill=(34, 44, 60), outline=(70, 90, 120))
        for name, (la, lo) in PLACES.items():
            x, y = _ll(la, lo)
            show = (name in ("New Chitose (Sapporo)", "Tokyo Haneda") and jal) or (name in ("Niigata", "Komatsu", "Tokyo Haneda") and (coast or quake))
            if not show: continue
            d.ellipse([Q(x - 9, y - 9), Q(x + 9, y + 9)], fill=PAPER)
            d.text(Q(x + 18, y + (30 if name == "Komatsu" else 0)), name, font=font("Bold", 34), fill=PAPER, anchor="lm")
        if quake:
            x, y = _ll(*NOTO)
            for i in range(3):
                r = 30 + ((t * 60 + i * 50) % 150)
                d.ellipse([Q(x - r, y - r), Q(x + r, y + r)], outline=fade(RED, 1 - (r - 30) / 150), width=int(4 * S))
            d.ellipse([Q(x - 12, y - 12), Q(x + 12, y + 12)], fill=RED)
            d.text(Q(x - 30, y - 60), "Noto Peninsula", font=font("Bold", 36), fill=RED, anchor="rm")
            d.text(Q(x - 30, y - 15), "earthquake · 1 Jan, 16:10", font=font("SemiBold", 30), fill=RED, anchor="rm")
        if jal:
            a, b = _ll(*PLACES["New Chitose (Sapporo)"]), _ll(*PLACES["Tokyo Haneda"])
            k = ease(t / run_s)
            cur = (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)
            d.line([Q(*a), Q(*cur)], fill=AMBER, width=int(5 * S))
            d.text(Q(1480, 520), "JAL 516", font=font("ExtraBold", 54), fill=AMBER, anchor="mm")
            d.text(Q(1480, 580), "off at 16:27", font=font("SemiBold", 34), fill=LINE, anchor="mm")
        if coast:
            a, b = _ll(*PLACES["Tokyo Haneda"]), _ll(*PLACES["Niigata"])
            _dashed(d, [a, b], AMBER, 4)
            d.text(Q(1480, 820), "JA722A, planned:", font=font("SemiBold", 34), fill=AMBER, anchor="mm")
            d.text(Q(1480, 870), "relief supplies to Niigata", font=font("SemiBold", 34), fill=AMBER, anchor="mm")
        d.text(Q(1880, 1050), "map: illustration", font=font("Medium", 24), fill=DIM, anchor="rm")
    return draw

def two_planes(tag, label_a="Airbus A350-900 · JAL 516", label_b="DHC-8-315 · JA722A"):
    """Both aircraft side by side at the same scale."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        a350_side(d, 700, 640, 0.95, col=PAPER)
        d.text(Q(700, 720), label_a, font=font("Bold", 38), fill=PAPER, anchor="mm")
        if t > 1.2:
            dash8_side(d, 1530, 640, 0.95, col=AMBER, lights=False)
            d.text(Q(1530, 720), label_b, font=font("Bold", 38), fill=AMBER, anchor="mm")
        if t > 2.2: d.text(Q(960, 900), "67 m long · 379 on board                      26 m long · 6 on board", font=font("SemiBold", 34), fill=LINE, anchor="mm")
    return draw

def memorial(tag, lines=("Five crew members of the Japan Coast Guard", "lost their lives on 2 January 2024.", "They were flying relief supplies for the victims of the earthquake.")):
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, H)], fill=BG); stamp(d, tag)
        a = ease(t / 1.5)
        dash8_side(d, 1046, 400, 1.3, col=fade(DIM, a), lights=False)
        for i, l in enumerate(lines):
            d.text(Q(960, 560 + i * 80), l, font=font("SemiBold" if i < 2 else "Medium", 46 if i < 2 else 36), fill=fade(PAPER if i < 2 else LINE, a), anchor="mm")
    return draw
