"""Drawings only SAS 751 needs (5 Dec): an MD-81 with its engines at the tail, the wing with clear ice on top,
ice going from the wing into the engines, and the aircraft broken in three in a field. Illustrations, not to scale."""
import math
from bbkit import *

ICE = (170, 215, 235)
SNOW = (210, 218, 228)

def md81_side(d, cx, cy, s=1.0, col=LINE, pieces=0.0):
    """An MD-80 in side view: long thin body, T-tail, two engines on the rear fuselage. pieces (0..1) breaks it in three."""
    def p(x, y, off=0): return Q(cx + (x + off) * s, cy + y * s)
    gap = 60 * pieces
    nose = [(140, -30), (360, -30), (420, -14), (440, 4), (420, 22), (360, 30), (140, 30)]
    mid = [(-160, -30), (140, -30), (140, 30), (-160, 30)]
    tail = [(-460, -30), (-160, -30), (-160, 30), (-420, 30), (-470, 6)]
    whole = [(-460, -30), (360, -30), (420, -14), (440, 4), (420, 22), (360, 30), (-420, 30), (-470, 6)]
    for poly, off in (((nose, gap), (mid, 0), (tail, -gap)) if pieces > 0 else ((whole, 0),)):
        d.polygon([p(x, y, off) for x, y in poly], fill=BG); d.line([p(x, y, off) for x, y in poly + [poly[0]]], fill=col, width=int(3 * S))
    d.line([p(-400, -30, -gap), p(-430, -190, -gap), p(-380, -190, -gap), p(-330, -30, -gap)], fill=col, width=int(3 * S))  # fin
    d.line([p(-470, -190, -gap), p(-330, -190, -gap)], fill=col, width=int(4 * S))  # T-tail
    d.rounded_rectangle([p(-330, -62, -gap), p(-200, -30, -gap)], radius=int(14 * s * S), outline=col, width=int(3 * S))  # rear engine
    d.line([p(-20, 10), p(-60, 60), p(80, 60), p(120, 10)], fill=col, width=int(3 * S))  # wing
    for x in range(-120, 340, 34):
        off = gap if x >= 140 else 0
        d.ellipse([p(x, -16, off), p(x + 12, -4, off)], outline=col, width=int(2 * S))

def md81_card(tag, label, pieces=0.0):
    def draw(d, t):
        grid(d); stamp(d, tag)
        md81_side(d, 960 + 12 * math.sin(t * 0.6), 520, s=1.5, pieces=pieces)
        d.text(Q(960, 860), label, font=font("SemiBold", 40), fill=LINE, anchor="mm")
    return draw

def wing_ice(tag, show_ice=True, label="clear ice: hard to see, hard to feel"):
    """A wing cross-section with a sheet of clear ice on the upper surface and slush/frost underneath."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        top = [(260 + i * 70, 560 - 160 * math.sin(math.pi * min(1, (i / 20) ** 0.6))) for i in range(21)]
        bot = [(1660 - i * 70, 600 + 30 * math.sin(math.pi * i / 20)) for i in range(21)]
        d.polygon([Q(*q) for q in top + bot], fill=(30, 36, 50), outline=LINE)
        if show_ice:
            k = ease(t / 2.5)
            n = int(len(top) * k)
            if n > 1:
                d.line([Q(x, y - 14) for x, y in top[:n]], fill=ICE, width=int(10 * S))
            d.text(Q(960, 300), label, font=font("Bold", 34, mono=True), fill=ICE, anchor="mm")
        d.text(Q(960, 760), "wing, seen from the side (illustration)", font=font("Medium", 28), fill=DIM, anchor="mm")
    return draw

def ice_into_engines(tag):
    """Pieces of ice leave the wing root and fly back into the engines on the tail."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        md81_side(d, 1000, 540, s=1.6)
        for i in range(12):
            u = ((t * 0.5 + i / 12) % 1.0)
            x = 1000 + 1.6 * (40 - 340 * u); y = 540 + 1.6 * (10 - 60 * u) + 10 * math.sin(i * 2.1)
            d.polygon([Q(x, y - 9), Q(x + 10, y), Q(x, y + 9), Q(x - 10, y)], fill=ICE)
    return draw

def surge_bars(tag, rows):
    """Engine pressure ratio per engine, flickering as the engines surge: rows = (name, colour)."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        for i, (name, col) in enumerate(rows):
            y = 380 + i * 260
            v = 0.75 + 0.25 * math.sin(t * (9 + i * 3)) * (1 if t > 0.8 else 0)
            v = max(0.05, v - max(0.0, t - 4.0) * 0.25)
            d.text(Q(220, y - 70), name, font=font("Bold", 40, mono=True), fill=LINE)
            d.rectangle([Q(220, y), Q(1500, y + 80)], outline=DIM, width=int(3 * S))
            d.rectangle([Q(220, y), Q(220 + 1280 * v, y + 80)], fill=col)
            if t > 0.8 and int(t * 4) % 2 == 0:
                d.text(Q(1560, y + 40), "SURGE", font=font("Bold", 40, mono=True), fill=RED, anchor="lm")
    return draw

def field(tag, pieces=1.0, trees=True):
    """The snowy field at Gottröra: the fuselage in three pieces, trees behind it."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.rectangle([Q(0, 700), Q(W, H)], fill=(52, 58, 70))
        for i in range(90):
            x = (i * 151) % W; y = 710 + (i * 37) % 360
            d.ellipse([Q(x - 3, y - 2), Q(x + 3, y + 2)], fill=SNOW)
        if trees:
            for i in range(11):
                x = 100 + i * 170; h = 160 + (i * 53) % 90
                d.polygon([Q(x, 700 - h), Q(x - 50, 700), Q(x + 50, 700)], fill=(26, 52, 42))
        md81_side(d, 960, 700, s=1.3, pieces=ease(t / 2.0) * pieces)
    return draw


# ---------- added for episode 10 (7 Dec): the cold tanks, the hand check, ATR on the throttles, the glide,
# coming out of the cloud, the trees and the field in profile, and the exits. Illustrations, not to scale.
FOREST = (26, 52, 42)

def _arrow(d, a, b, col, w=4):
    d.line([Q(*a), Q(*b)], fill=col, width=int(w * S))
    ang = math.atan2(b[1] - a[1], b[0] - a[0])
    p1 = (b[0] - 22 * math.cos(ang - 0.45), b[1] - 22 * math.sin(ang - 0.45))
    p2 = (b[0] - 22 * math.cos(ang + 0.45), b[1] - 22 * math.sin(ang + 0.45))
    d.polygon([Q(*b), Q(*p1), Q(*p2)], fill=col)

def _dashed(d, pts, col, w=3, on=18, off=12):
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        L = math.hypot(x1 - x0, y1 - y0); n = max(1, int(L / (on + off)))
        for i in range(n):
            a = i * (on + off) / L; b = min(1.0, (i * (on + off) + on) / L)
            d.line([Q(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a), Q(x0 + (x1 - x0) * b, y0 + (y1 - y0) * b)], fill=col, width=int(w * S))

def md81_top(d, col=LINE, tank=0.0, ice=0.0, gaps=0.0):
    """The MD-81 seen from above, nose to the right. tank: cold inner wing tanks (0..1). ice: ice on top (0..1).
    gaps: the fuselage pulled apart at the two breaks (pixels)."""
    y0, y1 = 470, 610
    for sgn in (-1, 1):  # wings: left wing up, right wing down
        yr = y0 if sgn < 0 else y1; yt = 130 if sgn < 0 else 950
        d.polygon([Q(1180, yr), Q(930, yr), Q(780, yt), Q(880, yt)], fill=BG, outline=col)
        if tank > 0:
            yi = 330 if sgn < 0 else 750
            d.polygon([Q(1175, yr), Q(940, yr), Q(870, yi), Q(1080, yi)], fill=fade((60, 110, 160), tank))
        if ice > 0:
            for i in range(int(40 * ice)):
                x = 960 + (i * 37) % 190; y = (yr + sgn * (20 + (i * 53) % 130))
                d.ellipse([Q(x - 6, y - 4), Q(x + 6, y + 4)], fill=ICE)
        d.polygon([Q(430, yr), Q(370, yr), Q(300, 390 if sgn < 0 else 690), Q(340, 390 if sgn < 0 else 690)], fill=BG, outline=col)
    g = gaps
    parts = [(260, 740 - g), (760, 1280), (1300 + g, 1600 + g)]
    if g <= 0: parts = [(260, 1600)]
    for i, (xa, xb) in enumerate(parts):
        d.rectangle([Q(xa, y0), Q(xb, y1)], fill=BG, outline=col, width=int(3 * S))
    d.polygon([Q(1600 + g, y0), Q(1700 + g, 520), Q(1720 + g, 540), Q(1700 + g, 560), Q(1600 + g, y1)], fill=BG, outline=col)
    for sgn in (-1, 1):  # engines on the rear fuselage, intakes facing the nose
        ya = y0 - 70 if sgn < 0 else y1 + 10; yb = ya + 60
        d.rounded_rectangle([Q(470 - g, ya), Q(640 - g, yb)], radius=int(20 * S), fill=BG, outline=col, width=int(3 * S))
        d.line([Q(640 - g, ya + 6), Q(640 - g, yb - 6)], fill=AMBER, width=int(5 * S))

def cold_tanks(tag):
    """Why the MD-80: cold fuel in the inner wing tanks, ice on top, engines right behind."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        md81_top(d, tank=ease(t / 1.5), ice=ease((t - 2.0) / 1.5))
        d.text(Q(1220, 200), "inner wing tanks: chilled fuel", font=font("Bold", 30, mono=True), fill=(120, 170, 220))
        d.text(Q(1220, 245), "after 1 h 40 min at −53 to −62 °C", font=font("Medium", 30), fill=DIM)
        if t > 2.0: d.text(Q(1220, 880), "clear ice forms on top", font=font("Bold", 30, mono=True), fill=ICE)
        if t > 3.5:
            for sgn in (-1, 1):
                _arrow(d, (950, 540 + sgn * 120), (660, 540 + sgn * 100), ICE, 4)
            d.text(Q(560, 260), "the engines sit just behind,", font=font("SemiBold", 30), fill=LINE, anchor="mm")
            d.text(Q(560, 300), "about 0.8 m above the wing", font=font("SemiBold", 30), fill=LINE, anchor="mm")
    return draw

def hand_check(tag):
    """The mechanic on a ladder feels the front of the wing: slush, no ice. The ice further back is out of reach."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        top = [(260 + i * 70, 560 - 160 * math.sin(math.pi * min(1, (i / 20) ** 0.6))) for i in range(21)]
        bot = [(1660 - i * 70, 600 + 30 * math.sin(math.pi * i / 20)) for i in range(21)]
        d.polygon([Q(*q) for q in top + bot], fill=(30, 36, 50), outline=LINE)
        d.rectangle([Q(0, 940), Q(W, H)], fill=(40, 44, 54))
        for x in (170, 230):  # the ladder
            d.line([Q(x, 940), Q(x + 90, 600)], fill=DIM, width=int(5 * S))
        for k in range(1, 8):
            y = 940 - k * 44; x = 170 + 90 * (940 - y) / 340
            d.line([Q(x, y), Q(x + 60, y)], fill=DIM, width=int(4 * S))
        a = ease(t / 1.2)
        d.ellipse([Q(300, 400), Q(520, 560)], outline=fade(GREEN, a), width=int(4 * S))
        d.text(Q(410, 340), "felt by hand: slush, no ice", font=font("Bold", 30, mono=True), fill=fade(GREEN, a), anchor="mm")
        if t > 2.0:
            k = ease((t - 2.0) / 1.5); n = 7 + int(13 * k)
            d.line([Q(x, y - 12) for x, y in top[7:n + 1]], fill=ICE, width=int(10 * S))
            d.text(Q(1150, 300), "clear ice further back: out of reach", font=font("Bold", 30, mono=True), fill=ICE, anchor="mm")
        d.text(Q(960, 1000), "left wing, seen from the side (illustration)", font=font("Medium", 28), fill=DIM, anchor="mm")
    return draw

def throttles(tag):
    """Two throttle levers. ATR pushes both forward; the captain pulls the right one back a little; it creeps forward again."""
    CL = 60.0
    def pla(t):
        up = 7 * ease((t - 1.0) / 2.0)
        left = CL + up + 8 * ease((t - 4.8) / 2.5)
        if t < 3.4: right = CL + up
        elif t < 4.4: right = CL + 7 - 10 * ease((t - 3.4) / 0.8)
        else: right = CL - 3 + 8 * ease((t - 4.8) / 2.5)
        return left, right
    def draw(d, t):
        grid(d); stamp(d, tag)
        left, right = pla(t)
        phase = ("Levers held at take-off thrust (CLAMP)" if t < 1.0 else "ATR switches on: both levers move forward" if t < 3.4
                 else "The captain pulls the right lever back" if t < 4.6 else "He lets go: forward again, both engines")
        d.text(Q(W / 2, 180), phase, font=font("Bold", 40), fill=PAPER, anchor="mm")
        for cx, v, name in ((760, left, "LEFT ENGINE"), (1160, right, "RIGHT ENGINE")):
            px, py = cx, 900
            d.arc([Q(px - 520, py - 520), Q(px + 520, py + 520)], 225, 315, fill=DIM, width=int(3 * S))
            ca = math.radians(-90 - 45 + 90 * CL / 100)
            _dashed(d, [(px, py), (px + 560 * math.cos(ca), py + 560 * math.sin(ca))], DIM, 2)
            ang = math.radians(-90 - 45 + 90 * v / 100)
            tip = (px + 480 * math.cos(ang), py + 480 * math.sin(ang))
            d.line([Q(px, py), Q(*tip)], fill=LINE, width=int(14 * S))
            d.ellipse([Q(tip[0] - 34, tip[1] - 34), Q(tip[0] + 34, tip[1] + 34)], fill=AMBER if v >= CL else GREEN)
            delta = v - CL
            d.text(Q(px, 960), name, font=font("Bold", 28, mono=True), fill=DIM, anchor="mm")
            d.text(Q(px, 1010), f"{delta:+.0f}% vs CLAMP", font=font("Bold", 30, mono=True), fill=AMBER if delta > 0.5 else LINE, anchor="mm")
        d.text(Q(1560, 420), "dashed: CLAMP", font=font("Medium", 28), fill=DIM)
        d.text(Q(1560, 460), "forward = more power", font=font("Medium", 28), fill=DIM)
    return draw

def glide_map(tag, progress_s=7.0):
    """Schematic, not to scale: runway 08 at Arlanda, the climb past Lunda church where engine parts fell,
    the gentle left turn to the north, control's offer of a right turn back, the field at Gottröra."""
    path = [(470, 830), (600, 790), (740, 730), (850, 650), (920, 560), (960, 460), (990, 360), (1040, 280), (1110, 210)]
    marks = [(1, "first surge · 25 s", AMBER), (2, "both engines out · 78 s", RED), (6, "out of the cloud", LINE), (8, "the field · Gottröra", GREEN)]
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.line([Q(330, 860), Q(470, 830)], fill=PAPER, width=int(10 * S))
        d.text(Q(330, 900), "ARLANDA · runway 08", font=font("Bold", 28, mono=True), fill=PAPER)
        d.text(Q(700, 765), "×", font=font("Bold", 34, mono=True), fill=DIM, anchor="mm")
        d.text(Q(760, 850), "Lunda church: about 500", font=font("Medium", 26), fill=DIM)
        d.text(Q(760, 885), "engine parts found here", font=font("Medium", 26), fill=DIM)
        u = ease(t / progress_s); n = len(path) - 1; cur = path[0]
        for i in range(n):
            k = max(0.0, min(1.0, u * n - i))
            if k <= 0: break
            a, b = path[i], path[i + 1]; cur = (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)
            d.line([Q(*a), Q(*cur)], fill=AMBER if i < 2 else RED, width=int(5 * S))
        for idx, label, col in marks:
            if u * n >= idx:
                x, y = path[idx]
                d.ellipse([Q(x - 10, y - 10), Q(x + 10, y + 10)], fill=col)
                d.text(Q(x + 24, y - 16), label, font=font("SemiBold", 30), fill=col)
        if u * n > 4.2:
            _dashed(d, [(920, 560), (780, 600), (640, 660), (560, 760)], DIM, 3)
            d.text(Q(300, 560), "control: turn right,", font=font("Medium", 26), fill=DIM)
            d.text(Q(300, 595), "back to runway 01", font=font("Medium", 26), fill=DIM)
        d.line([Q(1720, 300), Q(1720, 180)], fill=LINE, width=int(4 * S))
        d.polygon([Q(1720, 160), Q(1705, 195), Q(1735, 195)], fill=LINE)
        d.text(Q(1720, 330), "N", font=font("Bold", 30, mono=True), fill=LINE, anchor="mm")
        d.text(Q(1860, 1020), "schematic, not to scale", font=font("Medium", 26), fill=DIM, anchor="rm")
    return draw

def cloud_break(tag):
    """Breaking out of the cloud low over snow, forest and fields: a field ahead, houses, a bigger field far right."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.rectangle([Q(0, 130), Q(W, 400)], fill=(44, 48, 58))
        d.polygon([Q(0, 400), Q(W, 400), Q(W, H), Q(0, H)], fill=(58, 64, 76))
        for i in range(9):  # forest strips
            y = 410 + i * 24 + (i * i) * 6
            x = (i * 263) % 1500
            d.polygon([Q(x, y), Q(x + 300 + i * 30, y), Q(x + 280 + i * 30, y + 14 + i * 3), Q(x - 20, y + 14 + i * 3)], fill=FOREST)
        d.polygon([Q(1560, 420), Q(1920, 420), Q(1920, 480), Q(1500, 480)], fill=(200, 206, 214))
        d.polygon([Q(780, 560), Q(1140, 560), Q(1300, 960), Q(620, 960)], fill=(200, 206, 214), outline=GREEN, width=int(4 * S))
        for k in range(4):  # houses
            x = 1300 + k * 50; y = 500 + (k % 2) * 20
            d.rectangle([Q(x, y), Q(x + 34, y + 24)], fill=(120, 96, 80))
            d.polygon([Q(x - 4, y), Q(x + 17, y - 16), Q(x + 38, y)], fill=(90, 60, 50))
        if t > 2.2:
            d.text(Q(960, 520), "a field, more or less ahead", font=font("Bold", 30, mono=True), fill=GREEN, anchor="mm")
            d.text(Q(1360, 470), "houses", font=font("Medium", 26), fill=LINE, anchor="mm")
            d.text(Q(1700, 520), "a large field far right:", font=font("Medium", 26), fill=DIM, anchor="mm")
            d.text(Q(1700, 555), "out of reach", font=font("Medium", 26), fill=DIM, anchor="mm")
        open_ = ease(t / 2.2)
        for i in range(14):  # the cloud parting
            side = -1 if i % 2 == 0 else 1
            x = 960 + side * (60 + (i * 97) % 700) + side * 1300 * open_
            y = 160 + (i * 71) % 860
            r = 260 + (i * 53) % 160
            d.ellipse([Q(x - r, y - r * 0.6), Q(x + r, y + r * 0.6)], fill=(96, 100, 112))
    return draw

def tree_profile(tag, show_s=6.0):
    """Side view: a rock plateau with tall conifers, the slope down to the field, the aircraft through the trees,
    the right wing torn away, tail first onto the slope, then the slide of about 110 m."""
    X = lambda m: 160 + m * 5.2
    def ground(m):
        if m < 60: return 35.0
        if m < 120: return 35 - 8 * (m - 60) / 60
        return 27.0
    Y = lambda h: 880 - (h - 20) * 14
    def draw(d, t):
        grid(d); stamp(d, tag)
        pts = [(X(m), Y(ground(m))) for m in range(0, 321, 5)]
        d.polygon([Q(*p) for p in pts] + [Q(X(320), H), Q(X(0), H)], fill=(52, 58, 70))
        d.line([Q(*p) for p in pts], fill=SNOW, width=int(3 * S))
        u = ease(t / (show_s * 0.55)); v = ease((t - show_s * 0.55) / (show_s * 0.4))
        for i in range(13):
            m = 4 + i * 9.5; h = 14 + (i % 3)
            gx, gy = X(m), Y(ground(m))
            broken = u * 125 > m
            th = h * 14 * (0.45 if broken else 1.0)
            d.polygon([Q(gx, gy - th), Q(gx - 24, gy), Q(gx + 24, gy)], fill=FOREST, outline=(50, 90, 70) if not broken else AMBER)
        if u < 1.0:
            m = -40 + 150 * u; h = ground(max(0, m)) + 30 * (1 - u) + 3
            cx = X(m)
        else:
            m = 110 + 110 * v; cx = X(m); h = ground(m) + 3
        cy = Y(h)
        md81_side(d, cx - 80, cy - 20, s=0.32)
        if 0.25 < u < 1.0 or (u >= 1.0 and v < 0.3):
            k = min(1.0, (u - 0.25) / 0.6) if u < 1.0 else 1.0
            wx = X(30 + 40 * k); wy = Y(ground(30 + 40 * k) + 12 * (1 - k))
            d.polygon([Q(wx - 40, wy), Q(wx + 30, wy - 12), Q(wx + 36, wy + 4), Q(wx - 30, wy + 14)], fill=RED)
        d.text(Q(X(62), 230), "conifers 14-16 m tall · trees broken over about 125 m", font=font("Bold", 28, mono=True), fill=LINE, anchor="mm")
        if u > 0.4: d.text(Q(X(45), 980), "most of the right wing torn off", font=font("SemiBold", 30), fill=RED, anchor="mm")
        if v > 0:
            if v < 0.25: d.text(Q(X(112), Y(ground(112)) + 70), "tail first, on the slope", font=font("SemiBold", 28), fill=AMBER, anchor="mm")
            d.line([Q(X(110), Y(27) + 40), Q(X(110 + 110 * v), Y(27) + 40)], fill=AMBER, width=int(4 * S))
            if v > 0.95:
                d.text(Q(X(165), Y(27) + 90), "slid about 110 m · stopped", font=font("Bold", 30, mono=True), fill=AMBER, anchor="mm")
        d.text(Q(1860, 1040), "heights exaggerated · illustration", font=font("Medium", 24), fill=DIM, anchor="rm")
    return draw

EXITS = [  # (x, y, label, state, text x, text y, anchor)
    (1560, 470, "fwd entrance door", "slide", 1560, 400, "mm"),
    (1560, 610, "fwd service door", "slide", 1560, 690, "mm"),
    (1010, 470, "window", "used", 1010, 400, "mm"),
    (900, 470, "window", "used", 870, 440, "rm"),
    (1010, 610, "window", "used", 1010, 690, "mm"),
    (900, 610, "window", "no", 850, 690, "mm"),
    (380, 470, "rear service door", "no", 380, 400, "mm"),
    (260, 540, "tailcone exit", "no", 230, 650, "lm"),
]

def exits_top(tag, show=8, note="", breaks=False):
    """The MD-81 from above in three pieces, with its eight emergency exits coloured by what happened to them."""
    col = {"used": GREEN, "slide": AMBER, "no": RED, "unknown": DIM}
    def draw(d, t):
        grid(d); stamp(d, tag)
        md81_top(d, gaps=24 * ease(t / 1.2) if breaks else 24)
        for i, (x, y, label, state, tx, ty, anc) in enumerate(EXITS[:show]):
            if t < 0.3 * i: continue
            d.rectangle([Q(x - 26, y - 12), Q(x + 26, y + 12)], fill=col[state])
        if breaks and t > 1.5:
            for x in (750, 1290):
                for sgn in (-1, 1):
                    _arrow(d, (x, 540), (x, 540 + sgn * 230), GREEN, 5)
            d.text(Q(1200, 860), "breaks: used by about half of those who got out unaided", font=font("Bold", 28, mono=True), fill=GREEN, anchor="mm")
        if note: d.text(Q(W / 2, 1030), note, font=font("SemiBold", 30), fill=LINE, anchor="mm")
        d.text(Q(1790, 540), "nose", font=font("Bold", 26, mono=True), fill=DIM, anchor="lm")
    return draw
