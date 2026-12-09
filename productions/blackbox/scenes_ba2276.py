"""Drawings only British Airways 2276 needs (9 Dec): the 777 on runway 7L at Las Vegas, the take-off roll that stops at
77 knots, the GE90 engine and its stage 8 disk, the crack in the disk web that grew one line per flight, the fuel that
ran onto the runway, the fire seen from above, a cabin window going 'crazed', the clock in the cockpit from the stop to
the evacuation, the eight doors (two used), the right engine that kept running, and the fire trucks.
Illustrations, not to scale; every number is from the NTSB final report DCA15FA185 (research/ba_2276.md)."""
import math
from bbkit import *
from scenes_sas751 import _arrow, _dashed

ASPHALT, GRASS, SKY, DESERT = (40, 44, 52), (34, 44, 40), (30, 40, 62), (92, 74, 56)
SMOKE = (58, 58, 64)
FIRE1, FIRE2, FIRE3 = (232, 72, 40), (255, 140, 40), (255, 214, 90)
FUEL = (150, 120, 40)

# ---------- the aircraft from above ----------
DOORS = {"1": 330, "2": 120, "3": -190, "4": -360}  # x offsets of the four door pairs (nose to the right)

def b777_top(d, cx, cy, s=1.0, col=LINE, fill=BG):
    """A Boeing 777-200 from above, nose to the right: left wing up, right wing down."""
    P = lambda x, y: Q(cx + x * s, cy + y * s)
    for sg in (-1, 1):
        d.polygon([P(70, 34 * sg), P(-130, 34 * sg), P(-240, 390 * sg), P(-170, 390 * sg)], fill=fill, outline=col)
        d.polygon([P(-340, 30 * sg), P(-420, 30 * sg), P(-480, 170 * sg), P(-440, 170 * sg)], fill=fill, outline=col)
    body = [(-470, 0), (-430, -26), (-380, -34), (400, -34), (440, -24), (468, 0), (440, 24), (400, 34), (-380, 34), (-430, 26)]
    d.polygon([P(*p) for p in body], fill=fill, outline=col)
    d.line([P(*p) for p in body + [body[0]]], fill=col, width=int(3 * S))
    for sg in (-1, 1):
        d.rounded_rectangle([P(-10, 135 * sg - 28), P(150, 135 * sg + 28)], radius=int(14 * s * S), fill=fill, outline=col, width=int(3 * S))
    d.line([P(-430, 0), P(-520, 0)], fill=col, width=int(3 * S))  # fin seen from above
    d.polygon([P(430, -12), P(452, 0), P(430, 12)], outline=col)  # cockpit windows

def door_xy(cx, cy, s, name):
    """Screen position of a door, e.g. '2L' (left = upper edge of the fuselage)."""
    return (cx + DOORS[name[0]] * s, cy + (-34 if name[1] == "L" else 34) * s)

def _flames(d, x, y, r, t, k=1.0):
    """A flickering fire seen from above or the side: layered tongues, red outside, yellow inside."""
    if k <= 0: return
    for layer, col in ((1.0, FIRE1), (0.7, FIRE2), (0.4, FIRE3)):
        for i in range(9):
            a = i * 2 * math.pi / 9 + 0.3 * math.sin(t * 7 + i)
            rr = r * k * layer * (0.75 + 0.25 * math.sin(t * 9 + i * 1.7))
            d.polygon([Q(x + math.cos(a - 0.35) * rr * 0.4, y + math.sin(a - 0.35) * rr * 0.4), Q(x + math.cos(a) * rr, y + math.sin(a) * rr),
                       Q(x + math.cos(a + 0.35) * rr * 0.4, y + math.sin(a + 0.35) * rr * 0.4)], fill=col)
        d.ellipse([Q(x - r * k * layer * 0.45, y - r * k * layer * 0.45), Q(x + r * k * layer * 0.45, y + r * k * layer * 0.45)], fill=col)

def _smoke(d, x, y, t, k, vx, vy, n=14, size=70):
    """Black smoke drifting from (x, y) along (vx, vy) px/s; older puffs are bigger and lighter."""
    if k <= 0: return
    for i in range(n):
        age = ((t * 0.6 + i / n) % 1.0) * 4.0
        px, py = x + vx * age + 18 * math.sin(i * 2.1 + t), y + vy * age + 14 * math.cos(i * 1.3 + t)
        r = size * (0.4 + 0.35 * age) * k
        shade = int(30 + 9 * age)
        d.ellipse([Q(px - r, py - r * 0.8), Q(px + r, py + r * 0.8)], fill=(shade, shade, shade + 4))

def _runway_band(d, y0, y1, dash_off=0.0):
    d.rectangle([Q(0, y0 - 80), Q(W, y1 + 80)], fill=GRASS)
    d.rectangle([Q(0, y0), Q(W, y1)], fill=ASPHALT)
    for x in range(-200, W + 200, 160):
        xx = x - (dash_off % 160)
        d.rectangle([Q(xx, (y0 + y1) / 2 - 4), Q(xx + 90, (y0 + y1) / 2 + 4)], fill=(150, 150, 140))
    for y in (y0 + 10, y1 - 10): d.line([Q(0, y), Q(W, y)], fill=(170, 170, 160), width=int(2 * S))

def fire_top(tag, puddle=1.0, fire=1.0, smoke=1.0, right_running=False, crazed=False, counter=False, note="", grow_s=0.0):
    """The 777 stopped on runway 7L, seen from above: fuel on the runway under the left wing, the fire, smoke drifting
    over the fuselage. counter: the 27.9 seconds and 97 gallons before the fuel was cut off. grow_s: puddle and fire grow."""
    cx, cy, s = 900, 560, 1.15
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, H)], fill=GRASS)
        _runway_band(d, cy - 190, cy + 190)
        stamp(d, tag)
        g = ease(t / grow_s) if grow_s else 1.0
        ex, ey = cx + 70 * s, cy - 135 * s  # left engine
        if puddle > 0:
            pr = (70 + 170 * puddle * g)
            d.ellipse([Q(ex - pr * 1.3, ey - pr * 0.55 + 40), Q(ex + pr * 0.9, ey + pr * 0.55 + 60)], fill=FUEL if fire * g < 0.3 else (120, 60, 30))
        b777_top(d, cx, cy, s, col=PAPER)
        if crazed:  # thirteen windows from door 2L to about mid-wing
            for i in range(13):
                x = cx + (100 - i * 17) * s; y = cy - 29 * s
                d.ellipse([Q(x - 5, y - 5), Q(x + 5, y + 5)], fill=AMBER if int(t * 4 + i) % 3 else RED)
        if fire > 0:
            _flames(d, ex - 20, ey + 30, 120, t, fire * g)
            _flames(d, ex - 140, ey + 70, 80, t + 1.3, fire * g * puddle)
            _flames(d, cx + 10 * s, cy - 50 * s, 60, t + 0.7, fire * g * puddle)
        _smoke(d, ex - 40, ey, t, smoke * g, -120, 140, size=60)  # over the fuselage, to the right side
        if right_running:
            rx, ry = cx - 10 * s, cy + 135 * s
            for i in range(6):
                u = ((t * 1.5 + i / 6) % 1.0)
                d.line([Q(rx - 30 - 420 * u, ry - 18 + i * 7), Q(rx - 90 - 420 * u, ry - 18 + i * 7)], fill=fade(ICE_BLUE, 1 - u), width=int(4 * S))
            d.text(Q(rx - 300, ry + 90), "right engine still running", font=font("Bold", 32), fill=ICE_BLUE, anchor="mm")
        d.text(Q(ex + 40, 120), "LEFT ENGINE", font=font("Bold", 30, mono=True), fill=FIRE2, anchor="mm")
        d.text(Q(1860, cy + 230), "nose →", font=font("Bold", 28, mono=True), fill=PAPER, anchor="rm")
        if counter:
            k = min(1.0, t / 6.0)
            d.rounded_rectangle([Q(1380, 760), Q(1880, 1040)], radius=int(16 * S), fill=(10, 12, 18), outline=DIM, width=int(3 * S))
            d.text(Q(1630, 820), "FUEL ON THE RUNWAY", font=font("Bold", 26, mono=True), fill=DIM, anchor="mm")
            d.text(Q(1630, 900), f"{27.9 * k:4.1f} s", font=font("ExtraBold", 64), fill=PAPER, anchor="mm")
            d.text(Q(1630, 985), f"≈ {int(97 * k)} gallons", font=font("Bold", 44), fill=AMBER, anchor="mm")
        if note: d.text(Q(60, 1040), note, font=font("SemiBold", 32), fill=PAPER, anchor="lm")
    return draw

ICE_BLUE = (150, 200, 255)

# ---------- the take-off ----------
def side_roll(tag, bang_at=3.5, stop=False):
    """Ground level: the 777 rolls to the right against the desert; at bang_at a flash, then smoke and fire from the
    left engine (on the far side) rising over the fuselage."""
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, H)], fill=SKY)
        d.polygon([Q(0, 640), Q(220, 520), Q(430, 600), Q(640, 480), Q(900, 590), Q(1150, 500), Q(1400, 600), Q(1650, 470), Q(W, 580), Q(W, 700), Q(0, 700)], fill=(64, 54, 60))
        d.rectangle([Q(0, 700), Q(W, H)], fill=DESERT)
        d.rectangle([Q(0, 760), Q(W, 860)], fill=ASPHALT)
        speed = 0 if stop else (min(t, bang_at) * 260 + max(0, t - bang_at) * 260 * max(0, 1 - (t - bang_at) / 4))
        for x in range(-300, W + 300, 220):
            xx = x - (speed % 220)
            d.rectangle([Q(xx, 806), Q(xx + 120, 814)], fill=(160, 160, 150))
        cx, cy = 980, 650
        hit = t - bang_at
        if hit > 0:
            k = min(1.0, hit / 1.5)
            _smoke(d, cx + 80, cy - 20, t, k, -260, -90, n=16, size=80)
            _flames(d, cx + 40, cy + 70, 110, t, k)
        plane_side(d, cx, cy, s=1.15, col=PAPER)
        for wx in (-40, 260):  # main gear and nose gear
            d.line([Q(cx + wx * 1.15, cy + 34), Q(cx + wx * 1.15, cy + 110)], fill=PAPER, width=int(4 * S))
            d.ellipse([Q(cx + wx * 1.15 - 22, cy + 100), Q(cx + wx * 1.15 + 22, cy + 144)], outline=PAPER, width=int(4 * S))
        if 0 < hit < 0.5:
            d.ellipse([Q(cx + 40 - 260 * (hit + 0.2), cy + 70 - 260 * (hit + 0.2)), Q(cx + 40 + 260 * (hit + 0.2), cy + 70 + 260 * (hit + 0.2))], outline=FIRE3, width=int(10 * S))
        stamp(d, tag)
        if hit > 0.3: d.text(Q(960, 960), "left engine (far side): uncontained failure", font=font("Bold", 38), fill=FIRE2, anchor="mm")
    return draw

RW_FT = 6000  # the part of runway 7L drawn (it is 14,512 ft long)
def runway_roll(tag, run_s=9.0):
    """Runway 7L from above, first 6,000 ft: take-off from taxiway A8 (2,662 ft in), the failure 1,030 ft later at
    77 knots, the stop 897 ft after that; debris found around the 3,000-ft mark."""
    X = lambda ft: 120 + 1680 * ft / RW_FT
    a8, fail, stop = 2662, 2662 + 1030, 2662 + 1030 + 897
    def pos(u):  # u 0..1 over run_s: speed up to the failure (55 %), then brake to the stop
        if u < 0.55: return a8 + (fail - a8) * (u / 0.55) ** 2
        v = (u - 0.55) / 0.45; return fail + (stop - fail) * (1 - (1 - v) ** 2)
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.rectangle([Q(X(0), 470), Q(X(RW_FT), 610)], fill=ASPHALT)
        _dashed(d, [(X(0), 540), (X(RW_FT), 540)], (150, 150, 140), 3, 40, 30)
        d.text(Q(X(RW_FT) + 10, 540), "→", font=font("Bold", 40), fill=DIM, anchor="lm")
        d.text(Q(X(0), 440), "RUNWAY 7L · 14,512 FT (FIRST 6,000 FT SHOWN)", font=font("Bold", 26, mono=True), fill=DIM, anchor="ls")
        d.rectangle([Q(X(a8) - 30, 610), Q(X(a8) + 30, 760)], fill=ASPHALT)
        d.text(Q(X(a8), 800), "taxiway A8: take-off starts", font=font("SemiBold", 30), fill=LINE, anchor="mm")
        d.text(Q(X(a8), 845), "11,850 ft of runway ahead", font=font("Medium", 28), fill=DIM, anchor="mm")
        for f in (1000, 3000, 4000, 5000):
            d.text(Q(X(f), 640), f"{f:,}", font=font("Bold", 22, mono=True), fill=DIM, anchor="mm")
        u = min(1.0, t / run_s); p = pos(u)
        if p >= fail:
            d.line([Q(X(fail), 395), Q(X(fail), 610)], fill=RED, width=int(4 * S))
            d.text(Q(X(fail), 360), "1,030 ft: bang · 77 kt", font=font("Bold", 34), fill=RED, anchor="mm")
            for i in range(9):  # debris, most around the 3,000-ft mark
                fx = 2850 + (i * 53) % 300; fy = 480 + (i * 37) % 120
                d.ellipse([Q(X(fx) - 5, fy - 5), Q(X(fx) + 5, fy + 5)], fill=AMBER)
        if u >= 1:
            d.line([Q(X(stop), 470), Q(X(stop), 700)], fill=AMBER, width=int(4 * S))
            d.text(Q(X(stop), 735), "stopped 897 ft later", font=font("Bold", 34), fill=AMBER, anchor="lm")
            d.text(Q(X(2950), 905), "debris: mostly around the 3,000-ft mark", font=font("Medium", 28), fill=AMBER, anchor="mm")
        b777_top(d, X(p) - 75, 540, 0.16, col=PAPER)
    return draw

def speed_graph(tag, show_s=6.0):
    """Ground speed over time: up to 77 knots, then the rejected take-off. V1 (149 kt) far above."""
    x0, x1, yb, yt = 260, 1700, 860, 220
    X = lambda s: x0 + (x1 - x0) * s / 26; Y = lambda kt: yb - (yb - yt) * kt / 160
    def kt(s):
        if s < 12: return 77 * (s / 12) ** 1.15
        return max(0.0, 77 * (1 - (s - 12) / 13))
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.line([Q(x0, yb), Q(x1, yb)], fill=DIM, width=int(3 * S)); d.line([Q(x0, yb), Q(x0, yt)], fill=DIM, width=int(3 * S))
        for k in (0, 40, 80, 120, 160): d.text(Q(x0 - 20, Y(k)), f"{k}", font=font("Bold", 26, mono=True), fill=DIM, anchor="rm")
        d.text(Q(x0 - 20, yt - 50), "knots", font=font("Medium", 26), fill=DIM, anchor="rm")
        for sec, lab in ((0, "16:12:42"), (12, "16:12:54"), (25, "16:13:07")):
            d.text(Q(X(sec), yb + 40), lab, font=font("Bold", 24, mono=True), fill=DIM, anchor="mm")
        _dashed(d, [(x0, Y(149)), (x1, Y(149))], GREEN, 3)
        d.text(Q(x1, Y(149) - 30), "V1 = 149 kt: the last moment to decide to stop", font=font("Bold", 30), fill=GREEN, anchor="rm")
        _dashed(d, [(x0, Y(80)), (x1, Y(80))], DIM, 2)
        d.text(Q(x1, Y(80) - 26), "80 kt", font=font("Bold", 24, mono=True), fill=DIM, anchor="rm")
        u = min(1.0, t / show_s) * 25
        pts = [(X(s / 4), Y(kt(s / 4))) for s in range(0, int(u * 4) + 1)]
        if len(pts) > 1: d.line([Q(*p) for p in pts], fill=AMBER, width=int(6 * S))
        if u > 9.5:
            d.ellipse([Q(X(9.5) - 12, Y(kt(9.5)) - 12), Q(X(9.5) + 12, Y(kt(9.5)) + 12)], fill=RED)
            d.text(Q(X(9.5) - 20, Y(kt(9.5)) - 50), "bang", font=font("Bold", 32), fill=RED, anchor="rm")
        if u > 12.5: d.text(Q(X(12), Y(77) - 50), "77 kt: the fastest it got", font=font("Bold", 32), fill=AMBER, anchor="mm")
        if u >= 25: d.text(Q(X(25), Y(0) - 40), "stopped", font=font("Bold", 30), fill=LINE, anchor="mm")
    return draw

# ---------- the engine ----------
def engine_section(tag, burst=False, fuel=False, label=""):
    """A GE90 cut open, air from the left: fan, 3-stage booster, 10-stage high-pressure compressor (stage 8 marked),
    combustor, turbines. burst: stage 8 flies apart; fuel: the main fuel line pulls off the pump and fuel pours out."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        cy = 520
        d.line([Q(200, cy - 300), Q(1600, cy - 230)], fill=DIM, width=int(4 * S)); d.line([Q(200, cy + 300), Q(1600, cy + 230)], fill=DIM, width=int(4 * S))
        d.rectangle([Q(330, cy - 285), Q(350, cy + 285)], fill=LINE)  # fan
        d.text(Q(340, cy - 330), "FAN", font=font("Bold", 28, mono=True), fill=LINE, anchor="mm")
        d.polygon([Q(430, cy - 150), Q(1560, cy - 110), Q(1560, cy + 110), Q(430, cy + 150)], outline=LINE)
        for i in range(3): d.rectangle([Q(470 + i * 40, cy - 140), Q(482 + i * 40, cy + 140)], fill=DIM)
        for i in range(10):
            x = 640 + i * 46; h = 135 - i * 6
            hot = i == 7
            k = ease((t - 1.0) / 0.6) if (burst and hot) else 0
            if hot and k > 0:
                for sg in (-1,):
                    for j in range(4):
                        dx = (j - 1.5) * 30 * k; dy = sg * (30 + (200 if sg < 0 else 90) * k + j * 12 * k)
                        d.polygon([Q(x + dx - 10, cy + sg * h * 0.5 + dy), Q(x + dx + 12, cy + sg * h * 0.5 + dy - 8), Q(x + dx + 6, cy + sg * h * 0.5 + dy + 14)], fill=RED)
            else:
                d.rectangle([Q(x, cy - h), Q(x + 14, cy + h)], fill=RED if hot else LINE)
        d.text(Q(850, cy - 215), "HIGH-PRESSURE COMPRESSOR · 10 STAGES", font=font("Bold", 26, mono=True), fill=LINE, anchor="mm")
        d.text(Q(640 + 7 * 46 + 7, cy + 185), "stage 8", font=font("Bold", 32), fill=RED, anchor="mm")
        d.polygon([Q(1120, cy - 90), Q(1240, cy - 80), Q(1240, cy + 80), Q(1120, cy + 90)], fill=(90, 40, 30), outline=AMBER)
        d.text(Q(1180, cy - 145), "COMBUSTOR", font=font("Bold", 24, mono=True), fill=AMBER, anchor="mm")
        for i in range(8): d.rectangle([Q(1270 + i * 36, cy - 100 + i * 2), Q(1282 + i * 36, cy + 100 - i * 2)], fill=DIM)
        d.text(Q(1400, cy + 165), "TURBINES", font=font("Bold", 24, mono=True), fill=DIM, anchor="mm")
        d.line([Q(90, cy), Q(270, cy)], fill=LINE, width=int(4 * S)); d.polygon([Q(270, cy - 14), Q(300, cy), Q(270, cy + 14)], fill=LINE)
        d.text(Q(90, cy - 40), "air", font=font("Medium", 28), fill=DIM)
        if fuel:  # the main fuel pump under the engine and its feed line from the wing
            px, py = 1000, 890
            d.rounded_rectangle([Q(px - 80, py - 40), Q(px + 80, py + 40)], radius=int(10 * S), outline=AMBER, width=int(4 * S))
            d.text(Q(px, py), "FUEL PUMP", font=font("Bold", 24, mono=True), fill=AMBER, anchor="mm")
            off = ease((t - 1.6) / 0.6) * 90
            d.line([Q(px - 80 - off, py), Q(560 - off * 0.3, py), Q(560 - off * 0.3, 1060)], fill=AMBER, width=int(8 * S))
            d.text(Q(500, 1040), "from the wing", font=font("Medium", 24), fill=DIM, anchor="rm")
            if off > 10:
                end = px - 80 - off
                for i in range(6):
                    u = ((t * 1.2 + i / 6) % 1.0)
                    d.ellipse([Q(end - 8 + 6 * i % 18, py + 20 + u * 160), Q(end + 8 + 6 * i % 18, py + 36 + u * 160)], fill=FUEL)
                d.text(Q(end - 120, py - 70), "line pulled off the pump", font=font("Bold", 30), fill=RED, anchor="mm")
        if label: d.text(Q(1860, 1040), label, font=font("SemiBold", 30), fill=LINE, anchor="rm")
    return draw

def disk(tag, crack=0.0, marks=True):
    """The stage 8 disk face on: blade slots around the rim, a thin web, the hub. The crack in the web, on its aft face
    near the rim, grows; on the right: how long it was at each shop visit."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        cx, cy = 600, 560
        for r, w, col in ((360, 30, LINE), (300, 4, DIM), (130, 26, LINE)):
            d.ellipse([Q(cx - r, cy - r), Q(cx + r, cy + r)], outline=col, width=int(w * S / 2))
        for i in range(60):
            a = i * 2 * math.pi / 60
            d.line([Q(cx + math.cos(a) * 345, cy + math.sin(a) * 345), Q(cx + math.cos(a) * 395, cy + math.sin(a) * 395)], fill=DIM, width=int(4 * S))
        d.text(Q(cx, cy - 215), "WEB", font=font("Bold", 30, mono=True), fill=AMBER, anchor="mm")
        d.text(Q(cx, cy), "HUB", font=font("Bold", 28, mono=True), fill=DIM, anchor="mm")
        d.text(Q(cx, cy + 445), "blade slots around the rim", font=font("Medium", 28), fill=DIM, anchor="mm")
        k = crack if crack else ease(t / 6.0)
        if k > 0:  # the crack: along the circumference, just inside the rim
            a0 = -math.pi / 2; span = 0.05 + 0.5 * k
            pts = [(cx + math.cos(a0 + f * span - span / 2) * 330, cy + math.sin(a0 + f * span - span / 2) * 330) for f in [i / 20 for i in range(21)]]
            d.line([Q(*p) for p in pts], fill=RED, width=int(7 * S))
        if marks:
            rows = [(0.0, "0.03 in", "the smallest crack an inspection can find", DIM), (0.25, "Sept 2008 · ≈ 0.05 in", "disk taken apart and inspected · web not checked", AMBER),
                    (0.6, "June 2014 · ≈ 0.19 in", "compressor not taken apart", AMBER), (0.95, "8 Sept 2015", "the disk breaks", RED)]
            for i, (at, head, sub, col) in enumerate(rows):
                if k >= at:
                    y = 250 + i * 180
                    d.text(Q(1080, y), head, font=font("Bold", 40), fill=col)
                    d.text(Q(1080, y + 56), sub, font=font("Medium", 30), fill=LINE)
    return draw

def striations(tag, n=5400):
    """The crack surface under the electron microscope: one line per flight, about 5,400 of them."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        x0, x1, y0, y1 = 240, 1680, 260, 760
        d.rectangle([Q(x0, y0), Q(x1, y1)], fill=(36, 34, 40), outline=DIM, width=int(3 * S))
        k = ease(t / 6.0)
        shown = int(140 * k)
        for i in range(shown):
            x = x0 + 20 + (x1 - x0 - 40) * (i / 140) ** 0.8
            d.arc([Q(x - 700, y0 + 10), Q(x, y1 - 10)], -40, 40, fill=(150, 140, 160) if i % 2 else (110, 104, 120), width=int(2 * S))
        d.text(Q(x0, y0 - 40), "AFT FACE OF THE WEB →  FORWARD FACE", font=font("Bold", 26, mono=True), fill=DIM, anchor="ls")
        d.text(Q(960, 870), f"flight {int(n * k):,}", font=font("ExtraBold", 80), fill=AMBER, anchor="mm")
        d.text(Q(960, 960), "one line on the crack for every take-off (illustration)", font=font("SemiBold", 32), fill=LINE, anchor="mm")
    return draw

# ---------- inside ----------
def window(tag, craze_at=1.5):
    """A cabin window: black smoke with an orange glow outside, and the glass going 'crazed' (fine cracks)."""
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, H)], fill=(52, 54, 60))
        for x in range(0, W, 120): d.line([Q(x, 0), Q(x, H)], fill=(58, 60, 66), width=S)
        stamp(d, tag)
        cx, cy, rx, ry = 960, 520, 270, 360
        d.ellipse([Q(cx - rx - 40, cy - ry - 40), Q(cx + rx + 40, cy + ry + 40)], fill=(200, 200, 196))
        d.ellipse([Q(cx - rx, cy - ry), Q(cx + rx, cy + ry)], fill=(30, 18, 14))
        glow = 0.6 + 0.4 * math.sin(t * 5)
        d.ellipse([Q(cx - 200, cy + 60), Q(cx + 200, cy + 380)], fill=fade((255, 120, 30), glow))
        for i in range(10):
            age = (t * 0.4 + i / 10) % 1.0
            px = cx - 180 + (i * 71) % 360; py = cy + 260 - age * 600; r = 60 + age * 90
            if abs(px - cx) / rx + abs(py - cy) / ry < 1.3:
                d.ellipse([Q(px - r, py - r * 0.8), Q(px + r, py + r * 0.8)], fill=(22 + int(age * 20), 20 + int(age * 18), 22 + int(age * 18)))
        k = ease((t - craze_at) / 3.0) if t > craze_at else 0
        for i in range(int(40 * k)):  # crazing: a network of fine cracks
            a = i * 2.39; r0 = (i * 37) % 200
            x = cx + math.cos(a) * r0 * 0.9; y = cy + math.sin(a) * r0 * 1.2
            d.line([Q(x, y), Q(x + math.cos(a + 1) * 70, y + math.sin(a + 1) * 70), Q(x + math.cos(a + 0.4) * 120, y + math.sin(a + 0.4) * 120)], fill=(220, 220, 210), width=int(2 * S))
        d.ellipse([Q(cx - rx - 40, cy - ry - 40), Q(cx + rx + 40, cy + ry + 40)], outline=(120, 120, 120), width=int(6 * S))
        if k > 0.3: d.text(Q(960, 1010), "black smoke, an orange glow, the glass \"crazed\"", font=font("Bold", 38), fill=PAPER, anchor="mm", stroke_width=6, stroke_fill=(30, 30, 34))
    return draw

def cabin_stand(tag, pa="\"Please remain in your seats and await further instructions.\""):
    """The cabin from the side: smoke and orange light at the left windows, some passengers standing, the PA."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.rounded_rectangle([Q(120, 300), Q(1800, 860)], radius=int(200 * S), outline=LINE, width=int(4 * S))
        d.line([Q(160, 780), Q(1760, 780)], fill=DIM, width=int(3 * S))
        for i in range(11):
            x = 240 + i * 140
            glow = 0.5 + 0.5 * math.sin(t * 4 + i)
            d.rounded_rectangle([Q(x - 26, 400), Q(x + 26, 470)], radius=int(20 * S), fill=fade((255, 120, 30), glow * (1 if 3 <= i <= 7 else 0.15)))
            d.rectangle([Q(x - 32, 650), Q(x + 32, 780)], outline=DIM, width=int(3 * S))
            stand = (i % 4 == 1) and t > 1.0 + i * 0.25
            y = 520 if stand else 630
            col = AMBER if stand else LINE
            d.ellipse([Q(x - 22, y - 70), Q(x + 22, y - 26)], outline=col, width=int(4 * S))
            d.line([Q(x, y - 26), Q(x, y + (140 if stand else 50))], fill=col, width=int(4 * S))
        d.text(Q(960, 360), "left side windows: smoke and flames outside", font=font("SemiBold", 30), fill=FIRE2, anchor="mm")
        if t > 0.8:
            for j, part in enumerate(textwrap.wrap(pa, 52)):
                d.text(Q(960, 930 + j * 56), part, font=font("Bold", 42), fill=PAPER, anchor="mm")
    return draw

def stopwatch(tag, events, upto=76, run_s=8.0):
    """A clock from the moment the aircraft stopped: (seconds, text) events tick on as it reaches them."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        sec = min(upto, upto * t / run_s)
        cx, cy, r = 470, 560, 300
        d.ellipse([Q(cx - r, cy - r), Q(cx + r, cy + r)], outline=DIM, width=int(8 * S))
        d.arc([Q(cx - r, cy - r), Q(cx + r, cy + r)], -90, -90 + 360 * (sec % 60) / 60 + (360 if sec >= 60 else 0) * 0, fill=AMBER, width=int(14 * S))
        if sec >= 60: d.arc([Q(cx - r + 26, cy - r + 26), Q(cx + r - 26, cy + r - 26)], -90, 270, fill=RED, width=int(8 * S))
        d.text(Q(cx, cy - 10), f"{int(sec) // 60}:{int(sec) % 60:02d}", font=font("ExtraBold", 130), fill=PAPER, anchor="mm")
        d.text(Q(cx, cy + 110), "since the stop", font=font("Medium", 30), fill=DIM, anchor="mm")
        y = 230
        for s_, txt in events:
            if sec >= s_:
                col = RED if s_ == events[-1][0] else LINE
                d.text(Q(880, y), f"+{s_ // 60}:{s_ % 60:02d}", font=font("Bold", 32, mono=True), fill=AMBER)
                for j, part in enumerate(textwrap.wrap(txt, 40)):
                    d.text(Q(1040, y + j * 44), part, font=font("SemiBold", 34), fill=col)
                y += 44 * max(1, len(textwrap.wrap(txt, 40))) + 34
    return draw

# ---------- getting out ----------
DOOR_STATE = [  # door, colour, the second (of the shot) it appears
    ("2L", RED, 0.5), ("2R", RED, 0.9), ("3L", RED, 1.3), ("1L", AMBER, 1.9), ("3R", AMBER, 2.5), ("4R", AMBER, 2.9), ("1R", GREEN, 3.6), ("4L", GREEN, 4.0)]
LEGEND = [(GREEN, "used: 1R and 4L", 3.6), (AMBER, "1L: five out, then flames on the runway · 3R, 4R: slides blown out of position", 1.9),
          (RED, "2L and 3L: fire · 2R: smoke", 0.5)]

def exits(tag, flow=True, blast=False, note="", at=None):
    """The 777 from above with its eight doors coloured by what happened at each; passengers stream out of 1R and 4L."""
    cx, cy, s = 980, 470, 1.0
    def draw(d, t):
        grid(d); stamp(d, tag)
        b777_top(d, cx, cy, s, col=PAPER)
        _flames(d, cx + 70 * s, cy - 135 * s, 70, t, 0.8)
        when = {n: (at or {}).get(n, a) for n, _, a in DOOR_STATE}
        for name, col, _ in DOOR_STATE:
            if t < when[name]: continue
            x, y = door_xy(cx, cy, s, name)
            up = name[1] == "L"
            d.rectangle([Q(x - 20, y - 12), Q(x + 20, y + 12)], fill=col)
            lx = x + (46 if name == "4L" else -46 if name == "1R" else 0)
            d.text(Q(lx, y - 40 if up else y + 42), name, font=font("Bold", 30, mono=True), fill=col, anchor="mm")
        if flow and t > max(when["1R"], when["4L"]) + 0.2:
            for name in ("1R", "4L"):
                x, y = door_xy(cx, cy, s, name); sg = -1 if name[1] == "L" else 1
                for i in range(7):
                    u = ((t * 0.9 + i / 7) % 1.0)
                    px = x + sg * (22 + 170 * u) * (1 if name == "1R" else 1); py = y + sg * (30 + 150 * u)
                    d.ellipse([Q(px - 9, py - 9), Q(px + 9, py + 9)], fill=GREEN)
        if blast:
            rx, ry = cx - 10 * s, cy + 135 * s
            for i in range(7):
                u = ((t * 1.4 + i / 7) % 1.0)
                d.line([Q(rx - 40 - 360 * u, ry - 20 + i * 7), Q(rx - 100 - 360 * u, ry - 20 + i * 7)], fill=fade(ICE_BLUE, 1 - u), width=int(4 * S))
            d.text(Q(rx - 260, ry + 70), "right engine running", font=font("Bold", 30), fill=ICE_BLUE, anchor="mm")
        firsts = {GREEN: min(when["1R"], when["4L"]), AMBER: when["1L"], RED: min(when["2L"], when["2R"], when["3L"])}
        for i, (col, txt, _) in enumerate(LEGEND):
            if t < firsts[col]: continue
            y = 900 + i * 50
            d.rectangle([Q(160, y - 12), Q(190, y + 12)], fill=col)
            d.text(Q(210, y), txt, font=font("SemiBold", 32), fill=LINE, anchor="lm")
        if note: d.text(Q(1860, 120), note, font=font("SemiBold", 32), fill=PAPER, anchor="rm")
    return draw

def trucks(tag, run_s=7.0):
    """The airport fire station 0.4 mile away; three trucks reach the aircraft, the times since the fire services call."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.rectangle([Q(100, 330), Q(1820, 430)], fill=ASPHALT)
        d.text(Q(110, 300), "RUNWAY 7L", font=font("Bold", 26, mono=True), fill=DIM, anchor="ls")
        ax, ay = 1200, 380
        b777_top(d, ax, ay, 0.28, col=PAPER)
        _flames(d, ax + 20, ay - 38, 34, t, 0.9)
        fx, fy = 560, 820
        d.rectangle([Q(fx - 70, fy - 50), Q(fx + 70, fy + 50)], outline=RED, width=int(4 * S))
        d.text(Q(fx, fy + 90), "fire station · about 0.4 mile (600 m)", font=font("SemiBold", 30), fill=LINE, anchor="mm")
        rows = [("1:59", "first truck: foam on the left engine"), ("+34 s", "second truck"), ("+47 s", "third truck")]
        for i, (when, what) in enumerate(rows):
            k = ease((t - i * 1.2) / (run_s * 0.5))
            tx = fx + (ax - 120 + i * 90 - fx) * k; ty = fy + (ay + 120 - fy) * k
            d.rounded_rectangle([Q(tx - 30, ty - 16), Q(tx + 30, ty + 16)], radius=int(6 * S), fill=RED)
            if k > 0.95:
                d.text(Q(1060, 620 + i * 70), when, font=font("Bold", 34, mono=True), fill=AMBER, anchor="rm")
                d.text(Q(1090, 620 + i * 70), what, font=font("SemiBold", 34), fill=LINE, anchor="lm")
    return draw

def checklist(tag):
    """The engine fire checklist: written for a fire in the air; nothing about the other engine on the ground."""
    items = [("A/T ARM switch (affected side)", "OFF", LINE), ("Thrust lever (affected side)", "IDLE", LINE), ("FUEL CONTROL switch", "CUTOFF", LINE),
             ("Engine fire switch", "PULL", LINE), ("If FIRE ENG stays: rotate", "1st bottle", LINE), ("After 30 s if still shown: rotate", "2nd bottle", LINE),
             ("+ six more steps", "in flight only", DIM)]
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.rounded_rectangle([Q(220, 180), Q(1180, 960)], radius=int(16 * S), fill=(232, 226, 206))
        d.text(Q(260, 240), "ENGINE FIRE · MEMORY ITEMS", font=font("Bold", 34, mono=True), fill=(40, 40, 40))
        for i, (a, b, col) in enumerate(items):
            if t < 0.4 + i * 0.45: continue
            y = 330 + i * 86
            c = (40, 40, 40) if col != DIM else (130, 120, 110)
            d.text(Q(260, y), a, font=font("SemiBold", 32), fill=c)
            d.text(Q(1140, y), b, font=font("Bold", 30, mono=True), fill=c, anchor="ra")
        if t > 4.0:
            d.text(Q(1260, 420), "Not on it:", font=font("ExtraBold", 54), fill=RED)
            for j, part in enumerate(["shut down the other", "engine, on the ground", "", "Same list in the air", "and on the ground"]):
                d.text(Q(1260, 510 + j * 56), part, font=font("SemiBold", 38), fill=LINE if j < 2 else AMBER)
    return draw
