"""What If 35 (18 Dec): "What if you climbed Olympus Mons on Mars?" Olympus Mons is 21.9 km high (ESA, from NASA's MOLA):
2.5 Everests (8,849 m). Its base is over 600 km across (NASA JPL): a 600 km circle is 283,000 km2, NASA measured more than
320,000 km2, so about Italy (301,340 km2, CIA). So the slope is gentle: on average 4.2 degrees, 1 m up for every 14 m, less
steep than the steepest wheelchair ramp allowed (1:12 = 4.8 degrees, ADA). Mars pulls with 38%: lifting yourself 21.9 km there
is the same work as 8.3 km on Earth, 94% of Everest from the sea. From the edge to the top is 301 km (7 marathons): at a
hiking pace (Naismith's rule with the climb scaled to Mars, and Tobler's hiking function) about 75 hours, 9 days of 8 hours.
The twist: you would never see the top. With your eyes 1.8 m up, the horizon on Mars is 3.5 km away (Earth 4.8 km); looking
up the even slope your skyline is the slope itself 3.5 km ahead, and the summit, 300 km off, lies 13 km below your line of
sight, hidden behind the curve. Every number two ways in physics_olympus.py. The camera grows: Everest, then Olympus Mons
(heights to scale), its true flat shape, Italy under it, the slopes at their true angles, the Earth climb with the same
effort, the 300 km walk, and the line of sight over the curve. Earlier answers stay as small chips under the title; light
sky and green; the red ball is you."""
import math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_olympus import (G_E, G_M, R_M, H_OM, BASE, RUN, EVEREST, ITALY, AREA_NASA, AREA_CIRCLE, ITALY_LL, italy_km, SLOPE,
                             SLOPE_LEN, RAMP_DEG, ONE_IN, EQ_EARTH, HOURS, MARATHONS, MARATHON, DAY_H, HOR_M, HOR_E, EYE, SKY_S,
                             BELOW, flank, RATIO_EV)
D = "/tmp/claude-0/whatif35"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
MSKY1, MSKY2, MGROUND, MDARK, MSLOPE = (222, 170, 128), (246, 214, 180), (184, 92, 52), (120, 52, 28), (205, 118, 70)
ESKY1, ESKY2 = (130, 185, 255), (214, 236, 255)
ROCK, SNOW, SEA = (140, 130, 125), (250, 250, 255), (120, 175, 230)
VOICE = ("am_michael", 1.15)
WY0, WY1 = 470, 1470                    # the drawing window under the title
PL, PR = (30, 532), (548, W - 30)       # the two side-by-side windows: Earth | Mars
PGY = 1400                              # their ground line

DAYS = HOURS / DAY_H
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("height", f"{H_OM / 1e3:.1f} km high", f"{RATIO_EV:.1f} Mount Everests",
     "It's twenty-two kilometres high. Two and a half Mount Everests, stacked.",
     ((f"{EVEREST:,.0f} m", "Mount Everest"), (f"{H_OM / 1e3:.1f} km", "Olympus Mons (ESA)")), f"{RATIO_EV:.1f}× Everest above the sea", "21.9 km high"),
    ("base", f"{BASE / 1e3:.0f} km wide", "a base as big as Italy",
     "And six hundred kilometres wide. Its base would cover a country the size of Italy.",
     ((f"{AREA_NASA:,.0f} km²", "Olympus Mons (NASA)"), (f"{ITALY:,.0f} km²", "Italy")), f"a 600 km circle: {round(AREA_CIRCLE, -3):,.0f} km² · about Italy", "600 km wide"),
    ("slope", f"{SLOPE:.0f}° slope", "on average, edge to top",
     "So the slope is gentle: about four degrees. Less steep than a wheelchair ramp.",
     ((f"{SLOPE:.1f}°", "Olympus Mons, average"), (f"{RAMP_DEG:.1f}°", "steepest wheelchair ramp")), f"1 m up for every {ONE_IN:.0f} m", "slope: 4°"),
    ("effort", f"{EQ_EARTH / 1e3:.1f} km", "the same effort on Earth",
     "Mars pulls with thirty-eight percent, so it feels like eight kilometres on Earth. Almost Everest from the beach.",
     ((f"{H_OM / 1e3:.1f} km", "climb on Mars"), (f"{EQ_EARTH / 1e3:.1f} km", "same effort on Earth")), f"gravity {G_M / G_E:.0%} · Everest from the sea: 8.8 km", "feels like 8.3 km"),
    ("walk", f"{HOURS:.0f} hours", "of walking, uphill",
     "From the edge, three hundred kilometres uphill. At hiking pace, seventy-five hours: nine days of walking.",
     ((f"{SLOPE_LEN / 1e3:.0f} km", "the walk, edge to top"), (f"{HOURS:.0f} h", "at hiking pace")), f"{MARATHONS:.0f} marathons · over {int(DAYS)} days of {DAY_H:.0f} hours", "75 h walk"),
    ("hidden", f"{HOR_M / 1e3:.1f} km", "your horizon on Mars",
     "But you'd never see the top. The horizon is just three and a half kilometres away. The summit hides behind the curve.",
     ((f"{HOR_M / 1e3:.1f} km", "horizon on Mars"), (f"{HOR_E / 1e3:.1f} km", "horizon on Earth")), f"the summit: {BELOW / 1e3:.0f} km below your line of sight", None),
]
HOOK = "What if you climbed Olympus Mons on Mars?"
OUTRO = "Assumptions: an even slope, the cliffs at the edge left out, eight hours of hiking a day. Which what if next?"
ASSUME = "thought experiment · even slope, edge cliffs left out · eyes 1.8 m up · hiking 8 h a day · NASA/ESA sizes"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)
def grad(d, x0, y0, x1, y1, c1, c2):
    for y in range(int(y0), int(y1), 4):
        a = (y - y0) / max(1, y1 - y0); d.rectangle([x0, y, x1, y + 4], fill=tuple(int(c1[c] * (1 - a) + c2[c] * a) for c in range(3)))
def bg(d): grad(d, 0, 0, W, H_PX, SKY1, SKY2)
def ground(d, y=1290): d.rectangle([0, y, W, H_PX], fill=GROUND)
def dot(d, x, y, r, col): d.ellipse([x - r, y - r, x + r, y + r], fill=col)
def ball(d, x, y, r):
    dot(d, x, y, r, BALL)
    if r > 8: d.ellipse([x - r * 0.55, y - r * 0.6, x - r * 0.15, y - r * 0.2], fill=(255, 170, 150))
def tag(d, x, y, txt, col=INK, size=30, anchor="mm", fill=(255, 255, 255)):
    tw = d.textlength(txt, font=font("Bold", size))
    ax = {"mm": x - tw / 2, "lm": x, "rm": x - tw}[anchor]
    d.rounded_rectangle([ax - 12, y - size * 0.75, ax + tw + 12, y + size * 0.75], radius=12, fill=fill)
    d.text((ax, y), txt, font=font("Bold", size), fill=col, anchor="lm")
def arrow(d, x0, y0, x1, y1, col, width=10, head=26):
    d.line([(x0, y0), (x1, y1)], fill=col, width=width)
    a = math.atan2(y1 - y0, x1 - x0)
    d.polygon([(x1, y1), (x1 - head * math.cos(a - 0.45), y1 - head * math.sin(a - 0.45)), (x1 - head * math.cos(a + 0.45), y1 - head * math.sin(a + 0.45))], fill=col)
def walker(d, x, y, s=1.0, col=INK, ph=0.0, tilt=0.0):
    """A hiker on (x, y): stick body leaning `tilt` rad uphill, legs swinging with phase ph; the red ball is the head (you)."""
    w = lambda k: max(2, int(k * s))
    sw = math.sin(ph) * 22 * s
    hx, hy = x + math.sin(tilt) * 50 * s, y - 50 * s
    d.line([(x - sw, y), (hx, hy)], fill=col, width=w(9)); d.line([(x + sw, y), (hx, hy)], fill=col, width=w(9))
    nx, ny = hx + math.sin(tilt) * 74 * s, hy - 74 * s
    d.line([(hx, hy), (nx, ny)], fill=col, width=w(10))
    d.line([(nx - 4 * s, ny + 14 * s), (nx - 30 * s - sw * 0.6, ny + 50 * s)], fill=col, width=w(8))
    d.line([(nx + 4 * s, ny + 14 * s), (nx + 30 * s + sw * 0.6, ny + 50 * s)], fill=col, width=w(8))
    d.rounded_rectangle([nx - 26 * s, ny + 6 * s, nx - 6 * s, ny + 50 * s], radius=int(6 * s), fill=GREY)   # the backpack
    ball(d, nx + 4 * s, ny - 20 * s, 18 * s)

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

def windows(d, title=True):
    for (x0, x1), s1, s2, gc, name in ((PL, ESKY1, ESKY2, GROUND, "EARTH"), (PR, MSKY1, MSKY2, MGROUND, "MARS")):
        grad(d, x0, WY0, x1, PGY, s1, s2)
        d.rectangle([x0, PGY, x1, WY1], fill=gc)
        if title: tag(d, (x0 + x1) / 2, WY0 + 50, name, INK if name == "EARTH" else MDARK, 34)
def one_window(d, c1, c2): grad(d, 30, WY0, W - 30, WY1, c1, c2)
def mid(side): x0, x1 = (PL, PR)[side]; return (x0 + x1) / 2

def everest(d, xc, ybase, h, col=ROCK, outline=None, wfac=0.75):
    d.polygon([(xc - h * wfac, ybase), (xc, ybase - h), (xc + h * wfac, ybase)], fill=col, outline=outline)
    d.polygon([(xc - h * wfac * 0.2, ybase - h * 0.8), (xc, ybase - h), (xc + h * wfac * 0.2, ybase - h * 0.8)], fill=SNOW)
def shield(d, xc, ybase, half_w, h, col=MSLOPE, outline=MDARK):
    """Olympus Mons from the side: an even slope from the edge to a flat top with a dip (the caldera)."""
    cw = half_w * 0.08
    pts = [(xc - half_w, ybase), (xc - cw, ybase - h), (xc - cw * 0.5, ybase - h * 0.96), (xc + cw * 0.5, ybase - h * 0.96),
           (xc + cw, ybase - h), (xc + half_w, ybase)]
    d.polygon(pts, fill=col, outline=outline)

def km_axis(d, x, top_km, y_top, y_bot, step, col=INK):
    for km in range(0, int(top_km) + 1, step):
        y = y_bot - (y_bot - y_top) * km / top_km
        if y < y_top - 2: continue
        d.line([(x, y), (x + 18, y)], fill=col, width=3)
        d.text((x + 26, y), f"{km} km", font=font("SemiBold", 24), fill=col, anchor="lm")

def italy_px(cx, cy, s):
    """Italy's outline (km, equal-area) scaled s px/km, centred so Rome's latitude band sits at (cx, cy)."""
    return [[(cx + x * s, cy - y * s) for x, y in (italy_km(lo, la) for lo, la in poly)] for poly in ITALY_LL]

def scene(d, k, el, im):
    key = STAGES[k][0]
    if key == "height":                                    # the camera grows: Everest first, then Olympus Mons, heights to scale
        one_window(d, MSKY1, MSKY2)
        yb = 1400; d.rectangle([30, yb, W - 30, WY1], fill=MGROUND)
        top = lerp(10.0, 25.0, smooth((el - 1.4) / 1.6)); pxk = (yb - 600) / top
        km_axis(d, 44, top, 600, yb, 5 if top > 12 else 2)
        he = EVEREST / 1000 * pxk
        everest(d, 330, yb, he, wfac=0.38)
        tag(d, 330, yb - he - 34, f"Everest {EVEREST:,.0f} m", INK, 26)
        u = smooth((el - 2.6) / 1.4)
        if u > 0:
            hm = H_OM / 1000 * pxk * u
            shield(d, 720, yb, 300, hm)
            ball(d, 720, yb - hm - 12, 14)
            if u > 0.98:
                tag(d, 720, yb - hm - 56, f"Olympus Mons {H_OM / 1e3:.1f} km", MDARK, 30)
                for j in range(3):                         # Everests stacked, dashed, to scale
                    y0 = yb - j * he; y1 = max(yb - (j + 1) * he, yb - H_OM / 1000 * pxk)
                    for yy in range(int(y1), int(y0), 18): d.line([(470, yy), (470, yy + 9)], fill=INK, width=4)
                    d.line([(456, y1), (484, y1)], fill=INK, width=4)
                tag(d, 470, yb - H_OM / 1000 * pxk - 40 + 0, "2.5×", INK, 28)
        d.text((W - 50, yb + 36), "heights to scale", font=font("SemiBold", 24), fill=LIGHT, anchor="rm")
        return
    if key == "base":
        if el < 2.6:                                       # the true shape: 27 times wider than high
            one_window(d, MSKY1, MSKY2)
            yb = 1100; s = (W - 160) / 650.0               # px per km, both ways
            d.rectangle([30, yb, W - 30, WY1], fill=MGROUND)
            u = smooth(el / 1.2)
            exag = lerp(10.0, 1.0, u)                       # the camera settles on the true shape
            shield(d, W / 2, yb, 300 * s, H_OM / 1000 * s * exag)
            everest(d, 150, yb, EVEREST / 1000 * s * exag, wfac=0.55)
            y = yb + 60
            arrow(d, W / 2 - 300 * s + 30, y, W / 2 + 300 * s, y, INK, 4, 18); arrow(d, W / 2 + 300 * s - 30, y, W / 2 - 300 * s, y, INK, 4, 18)
            tag(d, W / 2, y + 50, "600 km", INK, 34)
            ball(d, W / 2, yb - H_OM / 1000 * s * exag - 10, 8)
            tag(d, W / 2, 640, "its true shape:" if u > 0.95 else f"heights ×{exag:.0f}", INK, 32)
            if u > 0.95: tag(d, W / 2, 700, f"{BASE / H_OM:.0f}× wider than high", MDARK, 32)
            tag(d, 150, yb - 60, "Everest", INK, 24)
            return
        one_window(d, (170, 205, 235), (205, 225, 240))     # the map: Italy under Olympus Mons, same scale
        s = 0.80; cx, cy = W / 2 - 10, 985
        for poly in italy_px(cx, cy, s): d.polygon(poly, fill=GROUND, outline=(60, 120, 60))
        u = smooth((el - 3.0) / 1.0)
        if u > 0:
            r = 300 * s * u; ox, oy = cx + 40, cy - 70
            img = Image.new("RGBA", (W, H_PX), (0, 0, 0, 0)); di = ImageDraw.Draw(img)
            di.ellipse([ox - r, oy - r, ox + r, oy + r], fill=(205, 100, 55, 165), outline=(120, 52, 28, 255), width=5)
            im.paste(img, (0, 0), img)
            if u > 0.98:
                ball(d, ox, oy, 12)
                tag(d, ox, oy - 60, "Olympus Mons", MDARK, 30)
        d.line([(80, 1420), (80 + 300 * s, 1420)], fill=INK, width=5)
        for x in (80, 80 + 300 * s): d.line([(x, 1408), (x, 1432)], fill=INK, width=5)
        d.text((80 + 150 * s, 1388), "300 km", font=font("Bold", 26), fill=INK, anchor="mm")
        tag(d, W - 160, 600, "Italy", (40, 100, 40), 32)
        return
    if key == "slope":                                     # the true angles: a wheelchair ramp, then Olympus Mons
        one_window(d, MSKY1, MSKY2)
        u = smooth((el - 0.3) / 1.4); L = 880; x0 = 100
        for deg, col, lab, y0, fill in ((RAMP_DEG, (60, 70, 100), f"steepest wheelchair ramp: {RAMP_DEG:.1f}°", 900, (200, 200, 210)),
                                        (SLOPE, MDARK, f"Olympus Mons: {SLOPE:.1f}°", 1380, MSLOPE)):
            a = math.radians(deg); xe, ye = x0 + L * u, y0 - L * u * math.tan(a)
            d.polygon([(x0, y0), (xe, ye), (xe, y0)], fill=fill)
            d.line([(x0, y0), (xe, ye)], fill=col, width=7); d.line([(x0, y0), (x0 + L, y0)], fill=INK, width=3)
            if u > 0.95:
                d.arc([x0 - 300, y0 - 300, x0 + 300, y0 + 300], -deg, 0, fill=INK, width=3)
                tag(d, x0, y0 - 190, lab, col, 32, "lm")
        p = smooth((el - 1.6) / 3.0)                       # you walk up the Olympus Mons line
        a = math.radians(SLOPE); xw = x0 + 120 + p * 600; yw = 1380 - (xw - x0) * math.tan(a)
        walker(d, xw, yw, 0.8, INK, ph=el * 7, tilt=0.12)
        tag(d, W / 2, 560, "angles to scale", INK, 28)
        return
    if key == "effort":                                    # the same work: 21.9 km on Mars = 8.3 km on Earth (one scale)
        windows(d)
        yt, yb = WY0 + 150, PGY; pxk = (yb - yt) / 23.0
        u = smooth((el - 0.4) / 2.0)
        for side, hk, gcol, g in ((0, EQ_EARTH / 1000, BLUE, G_E), (1, H_OM / 1000, MDARK, G_M)):
            x = mid(side) + 20
            if side == 0:
                everest(d, x + 40, yb, EVEREST / 1000 * pxk, wfac=0.45)
            else:
                shield(d, x + 40, yb, 230, H_OM / 1000 * pxk)
            hh = hk * pxk * u
            d.rounded_rectangle([x - 160, yb - hh, x - 120, yb], radius=10, fill=BALL)
            ball(d, x - 140, yb - hh - 16, 14)
            if u > 0.98:
                tag(d, x - 140, yb - hh - 60, f"{hk:.1f} km", BALL if side else INK, 30)
            L = g * 9
            arrow(d, x + 140 if side else x + 160, WY0 + 120, x + 140 if side else x + 160, WY0 + 120 + L, gcol, 10, 24)
            tag(d, (x + 140 if side else x + 160) - 4, WY0 + 120 + L + 34, f"g {g:.2f}", gcol, 24)
        if u > 0.98: tag(d, mid(0) + 60, yb - EVEREST / 1000 * pxk - 34, "Everest", INK, 22)
        return
    if key == "walk":                                      # the 300 km walk, 7 marathons, 9 days
        one_window(d, MSKY1, MSKY2)
        x0, x1, y = 80, W - 80, 1160
        d.rectangle([30, y + 40, W - 30, WY1], fill=MGROUND)
        p = smooth((el - 0.5) / 4.6)
        d.rounded_rectangle([x0, y, x1, y + 40], radius=20, fill=(240, 220, 200))
        d.rounded_rectangle([x0, y, x0 + max(40, (x1 - x0) * p), y + 40], radius=20, fill=BALL)
        per = (x1 - x0) * MARATHON / (SLOPE_LEN / 1000)
        for j in range(1, int(MARATHONS) + 1):
            xm = x0 + j * per
            d.line([(xm, y - 14), (xm, y + 54)], fill=INK, width=4)
            d.text((xm, y + 84), f"{j}", font=font("Bold", 30), fill=INK, anchor="mm")
        d.text((x0, y + 136), "marathons (42 km each)", font=font("SemiBold", 28), fill=INK, anchor="lm")
        d.text((x0, y - 34), "edge", font=font("SemiBold", 28), fill=INK, anchor="lm")
        d.text((x1, y - 34), "summit", font=font("SemiBold", 28), fill=INK, anchor="rm")
        walker(d, x0 + max(40, (x1 - x0) * p), y - 6 - 70, 0.75, INK, ph=el * 8, tilt=0.1)
        hours = HOURS * p; day = min(int(hours // DAY_H) + 1, math.ceil(HOURS / DAY_H))
        for j in range(math.ceil(HOURS / DAY_H)):          # a sun per day of walking
            xs = 130 + j * 90; full = hours >= (j + 1) * DAY_H
            if j < day: dot(d, xs, 720, 30 if full else 22, (255, 200, 60) if full else (255, 230, 150))
        tag(d, W / 2, 820, f"{hours:.0f} h walked · {SLOPE_LEN / 1e3 * p:.0f} km · {hours / DAY_H:.1f} days", INK, 34)
        return
    if key == "hidden":
        if el < 2.8:                                       # what you see from the edge: a gentle slope to a skyline, nothing more
            one_window(d, MSKY1, MSKY2)
            ysky = 1020                                    # the skyline 4.1 degrees above eye level (60 degree view: 17.5 px per degree)
            yeye = ysky + 4.1 * 17.5
            d.polygon([(30, ysky), (W - 30, ysky), (W - 30, WY1), (30, WY1)], fill=MSLOPE)
            for j in range(1, 8):
                yy = ysky + (WY1 - ysky) * (j / 8) ** 2
                d.line([(30, yy), (W - 30, yy)], fill=(190, 104, 60), width=2)
            for xx in range(40, W - 40, 30): d.line([(xx, yeye), (xx + 14, yeye)], fill=LIGHT, width=3)
            d.text((W - 50, yeye + 24), "eye level", font=font("SemiBold", 24), fill=LIGHT, anchor="rm")
            tag(d, W / 2, ysky - 60, f"the skyline: the slope itself, {HOR_M / 1e3:.1f} km ahead", MDARK, 30)
            if el > 1.2: tag(d, W / 2, 700, "the summit? 300 km behind it", INK, 34)
            return
        one_window(d, MSKY1, MSKY2)                        # the camera grows: your line of sight over 300 km
        x0, x1 = 110, W - 90; yl = 640
        sx = (x1 - x0) / (RUN / 1000); sy = 52.0           # px per km along, px per km below the line (heights x15)
        ca, sa = math.cos(math.radians(4.12)), math.sin(math.radians(4.12))
        ex, ey = 0.0, R_M + EYE
        pts = []
        u = smooth((el - 3.0) / 1.6)
        for j in range(0, 201):
            s = RUN * j / 200 * max(0.02, u)
            fx, fy = flank(s)
            dx, dy = fx - ex, fy - ey
            along = dx * ca + dy * sa; below = dx * sa - dy * ca   # in the frame of your line of sight
            pts.append((x0 + along / 1000 * sx, yl + below / 1000 * sy))
        d.polygon(pts + [(pts[-1][0], WY1), (x0, WY1)], fill=MSLOPE)
        d.line(pts, fill=MDARK, width=5)
        for xx in range(x0, x1, 30): d.line([(xx, yl), (xx + 16, yl)], fill=INK, width=4)
        tag(d, x0 + 330, yl - 46, "your line of sight", INK, 28)
        ball(d, x0, yl - 4, 12)
        tag(d, x0 + 40, yl + 64, f"skyline {HOR_M / 1e3:.1f} km", MDARK, 24, "lm")
        if u > 0.98:
            px, py = pts[-1]
            d.line([(px, py), (px, py - 60)], fill=INK, width=4); d.polygon([(px, py - 60), (px - 40, py - 48), (px, py - 36)], fill=BALL)
            arrow(d, px - 70, yl + 10, px - 70, py - 10, BALL, 5, 20)
            tag(d, px - 90, (yl + py) / 2, f"summit: {BELOW / 1e3:.0f} km below", BALL, 30, "rm")
        d.text((W - 50, WY1 - 34), f"heights ×{sy / sx:.0f}", font=font("SemiBold", 26), fill=INK, anchor="rm")
        return

def hook_scene(d, el):
    one_window(d, MSKY1, MSKY2)
    yb = 1400; d.rectangle([30, yb, W - 30, WY1], fill=MGROUND)
    shield(d, W / 2 + 60, yb, 560, 520)
    walker(d, 200 + el * 30, yb - 2, 0.9, INK, ph=el * 7, tilt=0.12)
    dot(d, W - 150, 620, 26, (255, 236, 200))

_bk = {}
def back():
    if "b" not in _bk: _bk["b"] = Image.new("RGB", (W, H_PX)); bg(ImageDraw.Draw(_bk["b"]))
    return _bk["b"]
def outside(two):
    key = "m2" if two else "m1"
    if key not in _bk:
        m = Image.new("L", (W, H_PX), 255); dm = ImageDraw.Draw(m)
        for x0, x1 in ((PL, PR) if two else ((30, W - 30),)): dm.rounded_rectangle([x0, WY0, x1, WY1], radius=40, fill=0)
        _bk[key] = m
    return _bk[key]

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H_PX)); d = ImageDraw.Draw(im)
    bg(d)
    if kind == "hook":
        hook_scene(d, el)
        im.paste(back(), (0, 0), outside(False))
        for j, part in enumerate(["climbing", "Olympus Mons", "on Mars?"]):
            d.text((W / 2, 205 + j * 92), part, font=fit(d, part, "ExtraBold", 92, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
    elif kind == "stage":
        scene(d, k, el, im)
        d = ImageDraw.Draw(im)
        im.paste(back(), (0, 0), outside(STAGES[k][0] == "effort"))   # nothing spills out of the windows
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2: card(d, k)
    else:
        ground(d, 1400)
        d.polygon([(60, 1400), (W - 60, 1400), (W - 60, 1370), (60, 1330)], fill=MSLOPE)
        walker(d, W / 2, 1352, 1.6, INK, ph=0.6, tilt=0.1)
        for j, part in enumerate(["the biggest volcano,", "and you'd never see it", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 88 if j < 2 else 76, W - 80), fill=BALL if j == 1 else INK, anchor="mm")
        d.rounded_rectangle([90, 450, W - 90, 870], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 505), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("21.9 km high (ESA), over 600 km wide (NASA)", "an even slope; the edge cliffs (up to 6 km) left out",
                               "hiking: Naismith's and Tobler's rules, 8 h a day", "effort: the same you and gear on both planets",
                               "your eyes 1.8 m up; Mars a smooth sphere")):
            d.text((140, 575 + j * 62), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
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
        extra = {"hook": 0.6, "s0": 1.4, "s1": 1.0, "s2": 0.8, "s3": 0.8, "s4": 1.0, "s5": 1.6}.get(key, 0.35)   # time to see the numbers land
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    # one sound effect per step: whooshes and thuds only (mix.py refuses anything tonal)
    FX = {"height": ("hit", 2.8), "base": ("wind", 2.5), "slope": ("wind", 0.4), "effort": ("hit", 0.6), "walk": ("wind", 0.6), "hidden": ("wind", 2.9)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, os.environ.get("MUSIC", f"{D}/m127.mp3"), total, f"{D}/whatif_olympus_mons.mp4", FPS)
    srt(subs, f"{D}/whatif_olympus_mons.srt")
    print("total", round(total, 1))
