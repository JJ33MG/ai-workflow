"""What If 17 (12 Dec): "What if all the ice on Earth melted?" All land ice: Antarctica (about 27 million km3, Bedmap2),
Greenland (2.99 million km3, BedMachine v3) and the glaciers (158,000 km3, Farinotti et al. 2019). As cubes to scale,
melted and spread over the 361 million km2 of ocean (NOAA) with the ice/seawater density ratio: 75 m; then the
published sea-level equivalents used by IPCC AR6 (57.9 + 7.42 + 0.32 = 65.6 m), lower because much of Antarctica's
ice rests on rock below sea level. 66 m against a 20-storey building and the Statue of Liberty (NPS heights), four
cities by elevation, the time at today's rate (NASA 4.4 mm a year: about 15,000 years, not a forecast), and the twist:
under 2% of the ocean's average depth (NOAA 3,682 m). Every number computed two ways in physics_ice.py.
The camera grows from ice cubes to a coast, a skyline and the whole ocean; earlier answers stay as chips."""
import math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from physics_ice import (V_ANT, V_GRL, V_GLA, SLE_ANT, SLE_GRL, SLE_GLA, RHO_ICE, RHO_SEA, OCEAN_KM2, OCEAN_DEPTH,
                         RATE_MM, LIB_PED, LIB_TORCH, CITIES, PYRAMID_BC, v_total, cube_km, naive_m, sle_m, years,
                         depth_share, over_city)
D = "/tmp/claude-0/whatif17"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, WATER, ICE, ICE2, ICE3, ROCK = (90, 95, 110), (40, 120, 210), (232, 244, 255), (190, 220, 245), (120, 160, 205), (140, 110, 85)
LIGHT, STONE, COPPER = (250, 250, 252), (200, 190, 170), (95, 165, 140)
VOICE = ("am_michael", 1.15)
GY, TOPY = 1400, 520                 # ground line and top of the scene

NAIVE, SLE, YRS, SHARE = naive_m(), sle_m(), years(), depth_share()
PYR = 2026 + PYRAMID_BC - 1
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("ice", f"{cube_km(V_ANT):.0f} km", "a cube of Antarctic ice",
     "Antarctica holds twenty-seven million cubic kilometres of ice: a cube three hundred kilometres wide. Greenland adds three million.",
     (("27 M km³", "Antarctica"), ("3 M km³", "Greenland")), f"all other glaciers: {V_GLA / 1e6:.2f} M km³", f"{cube_km(V_ANT):.0f} km ice cube"),
    ("spread", f"{NAIVE:.0f} m", "spread over every ocean",
     "Melt it and spread it over every ocean. Ice shrinks by a tenth as it melts. That's seventy-five metres.",
     (("361 M km²", "of ocean (NOAA)"), (f"× {RHO_ICE / RHO_SEA:.2f}", "ice → seawater")), f"{v_total() / 1e6:.1f} M km³ × {RHO_ICE / RHO_SEA:.2f} ÷ 361 M km²", f"{NAIVE:.0f} m by volume"),
    ("rock", f"{SLE:.0f} m", "the real answer",
     "But much of Antarctica's ice sits on rock below sea level, already pushing water aside. Take that out: sixty-six metres.",
     ((f"{SLE_ANT} m", "Antarctica"), (f"{SLE_GRL} m", "Greenland")), f"+ glaciers {SLE_GLA} m · IPCC AR6", f"{SLE:.0f} m"),
    ("scale", f"{SLE:.0f} m", "higher than 20 floors",
     "Sixty-six metres. Over a twenty-storey building. The Statue of Liberty: water up to her waist.",
     (("60 m", "20 floors"), (f"{LIB_TORCH:.0f} m", "Statue of Liberty")), f"only her top {LIB_TORCH - SLE:.0f} m stay dry", "20 floors under"),
    ("cities", f"{over_city(-2):.0f} m", "of water over Amsterdam",
     "Amsterdam: under sixty-eight metres of water. London: fifty-five. Even Berlin: thirty-two.",
     ((f"{over_city(11):.0f} m", "over London"), (f"{over_city(34):.0f} m", "over Berlin")), "city elevations: Wikipedia", f"Amsterdam {over_city(-2):.0f} m deep"),
    ("time", f"{round(YRS, -3):,.0f} yr", "at today's rate",
     "How long? At today's rate, four point four millimetres a year: about fifteen thousand years. Three times the age of the pyramids.",
     ((f"{RATE_MM} mm", "a year (NASA)"), (f"{SLE:.0f} m", "to go")), "today's rate, not a forecast", f"{round(YRS, -3):,.0f} years"),
    ("ocean", f"{SHARE * 100:.1f}%", "of the ocean's depth",
     "The surprise: the ocean barely notices. It's three thousand seven hundred metres deep. All that ice adds under two percent.",
     ((f"{OCEAN_DEPTH:,.0f} m", "average depth"), (f"+{SLE:.0f} m", "all the ice")), "drawn to scale", None),
]
HOOK = "What if all the ice on Earth melted?"
OUTRO = "Land ice only, today's rate. Which what if next?"
ASSUME = "land ice only · global average, ocean area fixed · 3 m a floor · today's rate 4.4 mm/yr (NASA), no forecast"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)

def bg(d):
    for y in range(0, H, 4):
        a = y / H; d.rectangle([0, y, W, y + 4], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
    return INK

def ground(d): d.rectangle([0, GY, W, H], fill=GROUND)

def water(im, y0, y1, x0=0, x1=W, a=0.55):
    """Semi-transparent water from y0 down to y1, so whatever it covers still shows through."""
    y0, y1, x0, x1 = int(max(0, y0)), int(min(H, y1)), int(max(0, x0)), int(min(W, x1))
    if y1 <= y0 or x1 <= x0: return
    box = (x0, y0, x1, y1); reg = im.crop(box)
    im.paste(Image.blend(reg, Image.new("RGB", reg.size, WATER), a), box)
    ImageDraw.Draw(im).line([(x0, y0), (x1, y0)], fill=(200, 230, 255), width=4)

def buoy(d, x, y, r=22):
    d.ellipse([x - r, y - r * 1.4, x + r, y + r * 0.6], fill=BALL)
    d.ellipse([x - r * 0.55, y - r * 1.1, x - r * 0.15, y - r * 0.7], fill=(255, 170, 150))

def cube(d, x, ybot, s, label=None, sub=None):
    if s < 1: return
    d.rectangle([x, ybot - s, x + s, ybot], fill=ICE, outline=ICE3, width=max(1, min(int(s / 2), max(2, int(s / 60)))))
    if s < 12: return
    d.rectangle([x + 2, ybot - s + 2, x + s - 2, ybot - s + max(4, s * 0.08)], fill=(255, 255, 255))
    d.polygon([(x + s * 0.12, ybot - s * 0.85), (x + s * 0.3, ybot - s * 0.85), (x + s * 0.12, ybot - s * 0.6)], fill=(255, 255, 255))

def person(d, x, yfeet, hp, col=INK, head=(255, 200, 160)):
    w = max(3, hp / 26); hr = hp * 0.1; neck = yfeet - hp + 2 * hr; hip = yfeet - hp * 0.47
    d.line([(x, neck), (x, hip)], fill=col, width=int(w * 1.3))
    d.line([(x, hip), (x - hp * 0.08, yfeet)], fill=col, width=int(w)); d.line([(x, hip), (x + hp * 0.08, yfeet)], fill=col, width=int(w))
    sh = neck + hp * 0.06
    d.line([(x, sh), (x - hp * 0.12, sh + hp * 0.26)], fill=col, width=int(w)); d.line([(x, sh), (x + hp * 0.12, sh + hp * 0.26)], fill=col, width=int(w))
    d.ellipse([x - hr, neck - 2 * hr, x + hr, neck], fill=head, outline=col, width=max(1, int(w / 2)))

def liberty(d, x, yb, s):
    """Statue of Liberty, simplified, s = px per metre, base at yb: pedestal top 47 m, top of head 81 m, torch 93 m (NPS)."""
    d.polygon([(x - 20 * s, yb), (x + 20 * s, yb), (x + 15 * s, yb - 20 * s), (x - 15 * s, yb - 20 * s)], fill=STONE)  # star fort
    d.rectangle([x - 10 * s, yb - LIB_PED * s, x + 10 * s, yb - 20 * s], fill=STONE)                                # pedestal
    d.rectangle([x - 11.5 * s, yb - LIB_PED * s, x + 11.5 * s, yb - (LIB_PED - 2) * s], fill=(180, 170, 150))
    d.polygon([(x - 7 * s, yb - LIB_PED * s), (x + 7 * s, yb - LIB_PED * s), (x + 4 * s, yb - 75 * s), (x - 4.5 * s, yb - 75 * s)], fill=COPPER)
    d.ellipse([x - 3.2 * s, yb - 81 * s, x + 3.2 * s, yb - 74.5 * s], fill=COPPER)
    for j in range(-3, 4):                                                                                       # crown rays
        a = math.pi / 2 + j * 0.32
        d.line([(x, yb - 79 * s), (x + 5 * s * math.cos(a), yb - 79 * s - 5 * s * math.sin(a))], fill=COPPER, width=max(2, int(s * 0.8)))
    d.line([(x + 3 * s, yb - 72 * s), (x + 6.5 * s, yb - 90 * s)], fill=COPPER, width=max(3, int(2.5 * s)))
    d.ellipse([x + 4.5 * s, yb - LIB_TORCH * s, x + 8.5 * s, yb - 88.5 * s], fill=(255, 200, 60))

def building(d, x, yb, w, floors, fh):
    d.rectangle([x, yb - floors * fh, x + w, yb], fill=(150, 160, 180), outline=INK, width=3)
    for f in range(floors):
        y = yb - (f + 1) * fh
        for c in range(4):
            wx = x + 14 + c * (w - 28) / 4
            d.rectangle([wx + 4, y + fh * 0.25, wx + (w - 28) / 4 - 4, y + fh * 0.8], fill=(225, 235, 250))

def house(d, x, yb, w, h, col=(230, 200, 160)):
    d.rectangle([x, yb - h, x + w, yb], fill=col, outline=INK, width=2)
    d.polygon([(x - 4, yb - h), (x + w + 4, yb - h), (x + w / 2, yb - h - w * 0.45)], fill=(190, 80, 60), outline=INK)
    d.rectangle([x + w * 0.35, yb - h * 0.5, x + w * 0.65, yb], fill=(110, 80, 60))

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

def ruler(d, x, y0, pxm, top_m, step=10, right=True):
    d.line([(x, y0), (x, y0 - top_m * pxm)], fill=INK, width=4)
    for m in range(0, int(top_m) + 1, step):
        y = y0 - m * pxm; L = 22
        d.line([(x, y), (x + (L if right else -L), y)], fill=INK, width=3)
        d.text((x + (32 if right else -32), y), f"{m} m", font=font("Bold", 28), fill=INK, anchor="lm" if right else "rm")

def scene(im, d, k, el):
    key = STAGES[k][0]
    u = smooth((el - 0.5) / 2.5)
    if key == "ice":         # three cubes to scale, 1.9 px per km, rising out of the ground one after the other
        ground(d); s = 1.9
        for j, (name, v, x) in enumerate((("Antarctica", V_ANT, 40), ("Greenland", V_GRL, 640), ("glaciers", V_GLA, 940))):
            g = smooth((el - 0.3 - j * 1.6) / 1.0)
            if g <= 0: continue
            e = cube_km(v) * s
            cube(d, x, GY, e * g)
            if g > 0.9:
                d.text((x + e / 2, GY - e - 70), name, font=font("Bold", 38), fill=INK, anchor="mm")
                d.text((x + e / 2, GY - e - 28), f"{cube_km(v):.0f} km", font=font("ExtraBold", 38), fill=BALL, anchor="mm")
        d.text((W / 2, 1455), "cubes to scale: one side, in km", font=font("SemiBold", 30), fill=INK, anchor="mm")
        return
    if key == "spread":      # a coast: the sea rises against a cliff with a ruler, small cubes melt away above
        pxm = 9.0; xc = 720
        ground(d)
        d.rectangle([0, GY, xc, 1470], fill=WATER)                    # today's sea
        d.rectangle([xc, GY - 90 * pxm, W, GY], fill=(120, 160, 95))   # the cliff
        d.rectangle([xc, GY - 90 * pxm, W, GY - 90 * pxm + 14], fill=GROUND)
        ruler(d, xc + 30, GY, pxm, 80)
        lvl = NAIVE * u; yw = GY - lvl * pxm
        g = 1 - u                                                    # the cubes shrink as the water rises
        for x, e in ((110, 150), (330, 72), (480, 27)):
            if g > 0.02: cube(d, x + e * (1 - g) / 2, 690, e * g)
        water(im, yw, GY + 2, 0, xc, a=0.75)
        d.line([(0, GY), (xc, GY)], fill=LIGHT, width=3)
        d.text((30, GY + 36), "sea level today", font=font("SemiBold", 28), fill=LIGHT, anchor="lm")
        buoy(d, 520, yw)
        if lvl > 3: d.text((560, yw - 30), f"{lvl:.0f} m", font=font("ExtraBold", 50), fill=BALL, anchor="lm")
        return
    if key == "rock":        # Antarctica in cross-section: the ice below sea level already displaces water
        ground(d); sea = 1010
        d.rectangle([0, sea, W, GY], fill=WATER)
        pts = [(110 + 870 * i / 60, sea - 360 * math.sqrt(max(0, 1 - ((i / 60) * 2 - 1) ** 2)) ** 0.9) for i in range(61)]
        d.polygon(pts + [(980, GY), (110, GY)], fill=ICE)
        dark = smooth((el - 1.2) / 1.2)
        if dark > 0:                                 # the part below sea level, darker
            m = Image.new("L", (W, H), 0); ImageDraw.Draw(m).polygon(pts + [(980, GY), (110, GY)], fill=int(255 * dark))
            ImageDraw.Draw(m).rectangle([0, 0, W, sea], fill=0)
            im.paste(Image.new("RGB", (W, H), ICE3), (0, 0), m); d = ImageDraw.Draw(im)
        rock = [(40, GY), (40, 1170), (140, 1110), (230, 1090), (320, 1180), (420, 1230), (520, 1150), (600, 1000), (690, 960),
                (780, 985), (860, 1070), (950, 1150), (1040, 1210), (1040, GY)]
        d.polygon(rock, fill=ROCK)
        d.line([(0, sea), (W, sea)], fill=LIGHT, width=4)
        d.text((W - 30, sea - 24), "sea level", font=font("Bold", 30), fill=INK, anchor="rm")
        d.text((545, 820), "ice", font=font("ExtraBold", 52), fill=ICE3, anchor="mm")
        if dark > 0.5:
            d.text((300, 1090), "below sea level:", font=font("Bold", 32), fill=INK, anchor="mm")
            d.text((300, 1130), "already in the sea", font=font("Bold", 32), fill=INK, anchor="mm")
        d.text((545, 1340), "bedrock", font=font("Bold", 34), fill=LIGHT, anchor="mm")
        d.text((W / 2, 1455), "Antarctica, cross-section (not to scale)", font=font("SemiBold", 30), fill=INK, anchor="mm")
        if el > 2.6:
            a = smooth((el - 2.6) / 0.8)
            d.text((W / 2, 600), f"{NAIVE:.0f} m  →  {SLE:.0f} m", font=font("ExtraBold", 64), fill=tuple(int(INK[c] * a + SKY2[c] * (1 - a)) for c in range(3)), anchor="mm")
        return
    if key == "scale":       # to scale, 8 px per metre: a 20-storey building, the Statue of Liberty, a person; the sea rises
        pxm = 8.0; ground(d)
        liberty(d, 270, GY, pxm)
        building(d, 560, GY, 200, 20, 3 * pxm)
        person(d, 880, GY, 1.75 * pxm * 3)
        d.text((270, GY - LIB_TORCH * pxm - 20), "Statue of Liberty", font=font("Bold", 32), fill=INK, anchor="mb")
        d.text((660, GY - 60 * pxm - 20), "20 floors", font=font("Bold", 32), fill=INK, anchor="mb")
        lvl = SLE * smooth((el - 0.4) / 3.0); yw = GY - lvl * pxm
        water(im, yw, GY, a=0.5)
        buoy(d, 960, yw)
        if lvl > 3: d.text((1000, yw - 40), f"{lvl:.0f} m", font=font("ExtraBold", 46), fill=BALL, anchor="rb")
        d.text((W / 2, 1455), "to scale · person 1.75 m, drawn 3× larger", font=font("SemiBold", 30), fill=INK, anchor="mm")
        return
    if key == "cities":      # four cities by elevation, the sea at 66 m over them all
        ground(d); y = lambda e: 1390 - (e + 5) * 9.5
        lvl = SLE * smooth((el - 0.3) / 3.0)
        for j, (c, e) in enumerate(CITIES):
            cx = 150 + j * 260; x0, x1 = cx - 115, cx + 115
            d.rectangle([x0, y(e), x1, GY], fill=(120, 160, 95))
            d.rectangle([x0, y(e), x1, y(e) + 10], fill=GROUND)
            for q, (dx, ww, hh) in enumerate(((-100, 40, 60), (-52, 34, 95), (-10, 46, 70), (44, 30, 120), (80, 32, 55))):
                house(d, cx + dx, y(e), ww, hh) if q % 2 == 0 else d.rectangle([cx + dx, y(e) - hh, cx + dx + ww, y(e)], fill=(160, 165, 185), outline=INK, width=2)
            name = "Paris (Seine)" if c == "Paris" else c
            d.text((cx, 580), name, font=fit(d, name, "Bold", 40, 240), fill=INK, anchor="mm")
            d.text((cx, 625), f"at {e:.0f} m".replace("-", "−"), font=font("SemiBold", 30), fill=GREY, anchor="mm")
            if lvl > e + 1:
                d.text((cx, 670), f"{lvl - e:.0f} m deep", font=font("ExtraBold", 38), fill=BALL, anchor="mm")
        yw = y(lvl); water(im, yw, GY, a=0.55)
        buoy(d, 1052, yw, 18)
        d.text((W / 2, 1455), "elevations above sea level · water at 66 m", font=font("SemiBold", 30), fill=INK, anchor="mm")
        return
    if key == "time":        # a timeline to 15,000 years with the pyramids on it, and a gauge filling slowly
        ground(d)
        x0, x1, yl = 80, 735, 980; s = (x1 - x0) / 15000
        f = smooth((el - 0.4) / 4.0); yr = YRS * f
        d.rounded_rectangle([x0, yl, x1, yl + 44], radius=22, fill=(255, 255, 255), outline=INK, width=3)
        d.rounded_rectangle([x0, yl, x0 + max(44, yr * s), yl + 44], radius=22, fill=BALL)
        for t in (0, 5000, 10000, 15000):
            d.line([(x0 + t * s, yl + 50), (x0 + t * s, yl + 70)], fill=INK, width=3)
            d.text((x0 + t * s, yl + 100), f"{t:,}", font=font("Bold", 30), fill=INK, anchor="mm")
        d.text((x0 + (x1 - x0) / 2, yl + 150), "years from now", font=font("SemiBold", 32), fill=GREY, anchor="mm")
        if el > 3.0:                                  # the pyramids' age as a bracket
            px = x0 + PYR * s; yy = yl - 40
            d.line([(x0, yy), (px, yy)], fill=INK, width=4)
            for xx in (x0, px): d.line([(xx, yy - 14), (xx, yy + 14)], fill=INK, width=4)
            d.polygon([(x0 + PYR * s / 2 - 45, yy - 20), (x0 + PYR * s / 2 + 45, yy - 20), (x0 + PYR * s / 2, yy - 80)], fill=(220, 190, 120), outline=INK)
            d.text((x0 + PYR * s / 2, yy - 150), "the pyramids'", font=font("Bold", 30), fill=INK, anchor="mm")
            d.text((x0 + PYR * s / 2, yy - 112), f"age: {round(PYR, -2):,} yr", font=font("Bold", 30), fill=INK, anchor="mm")
        d.text((x0 + (x1 - x0) / 2, 700), f"{yr:,.0f} years", font=font("ExtraBold", 70), fill=INK, anchor="mm")
        pxm = 11.0; gx = 880                          # gauge
        d.rectangle([gx, GY - 70 * pxm, gx + 90, GY], fill=(235, 240, 248), outline=INK, width=3)
        water(im, GY - SLE * f * pxm, GY - 2, gx + 3, gx + 87, a=0.8)
        for m in range(0, 71, 10):
            d.line([(gx - 18, GY - m * pxm), (gx, GY - m * pxm)], fill=INK, width=3)
            d.text((gx - 26, GY - m * pxm), f"{m}", font=font("Bold", 26), fill=INK, anchor="rm")
        d.text((gx + 45, GY - 70 * pxm - 26), "metres", font=font("Bold", 28), fill=INK, anchor="mm")
        return
    if key == "ocean":       # the whole ocean, to scale: 3,682 m deep, the meltwater a thin red line on top
        ground(d); top, bot = 640, 1380; pxm = (bot - top) / OCEAN_DEPTH
        d.rectangle([300, top, 760, bot], fill=WATER, outline=INK, width=3)
        for j in range(1, 8): d.line([(304, top + (bot - top) * j / 8), (756, top + (bot - top) * j / 8)], fill=(70, 145, 225), width=2)
        a = smooth((el - 1.0) / 1.5); hh = SLE * pxm
        if a > 0:
            d.rectangle([300, top - hh * a, 760, top], fill=BALL)
            d.line([(770, top - hh / 2), (830, top - hh / 2)], fill=BALL, width=4)
            d.text((840, top - hh / 2), f"+{SLE:.0f} m", font=font("ExtraBold", 44), fill=BALL, anchor="lm")
            d.text((840, top + 40), "all the ice", font=font("Bold", 30), fill=BALL, anchor="lm")
        d.line([(270, top), (270, bot)], fill=INK, width=4)
        for xx in (top, bot): d.line([(256, xx), (284, xx)], fill=INK, width=4)
        d.text((240, (top + bot) / 2 - 24), f"{OCEAN_DEPTH:,.0f} m", font=font("ExtraBold", 44), fill=INK, anchor="rm")
        d.text((240, (top + bot) / 2 + 24), "average", font=font("Bold", 30), fill=GREY, anchor="rm")
        d.text((530, bot - 40), "sea floor", font=font("Bold", 32), fill=LIGHT, anchor="mm")
        d.text((W / 2, 1455), "to scale", font=font("SemiBold", 30), fill=INK, anchor="mm")
        return

def hook_scene(im, d, el, final=False):
    """A giant ice block melts; the sea creeps up a row of houses with a red buoy riding on it."""
    ground(d)
    for j, x in enumerate((560, 680, 800, 920)): house(d, x, GY, 90, 110 + 30 * (j % 2))
    g = 1.0 if final else smooth(el / 3.0)
    e = 470 * (1 - 0.6 * g) if not final else 0
    if e > 5: cube(d, 60 + (470 - e) / 2, GY, e)
    lvl = 40 + 150 * g if not final else 260
    water(im, GY - lvl, GY, a=0.55)
    buoy(d, 990 if not final else 760, GY - lvl)

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    txt = bg(d)
    if kind == "hook":
        hook_scene(im, d, el); d = ImageDraw.Draw(im)
        for j, part in enumerate(["all the ice on Earth", "melted?"]):
            d.text((W / 2, 250 + j * 120), part, font=fit(d, part, "ExtraBold", 100, W - 60), fill=INK if j == 0 else BALL, anchor="mm")
    elif kind == "stage":
        scene(im, d, k, el); d = ImageDraw.Draw(im)
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=txt, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=font("SemiBold", 46), fill=BALL, anchor="mm")
        chips(d, k)
        if el > 1.2: card(d, k)
    else:
        hook_scene(im, d, el, final=True); d = ImageDraw.Draw(im)
        for j, part in enumerate([f"+{SLE:.0f} metres", f"≈ {round(YRS, -3):,.0f} years at today's rate", "Which what if next?"]):
            d.text((W / 2, 235 + j * 115), part, font=fit(d, part, "ExtraBold", 92 if j == 0 else 64, W - 80), fill=BALL if j == 0 else txt, anchor="mm")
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
    if not os.environ.get("KEEP") and "--frames" not in sys.argv: [os.remove(f"{D}/f/{f}") for f in os.listdir(f"{D}/f")]
    lines = [("hook", HOOK)] + [(f"s{i}", st[3]) for i, st in enumerate(STAGES)] + [("outro", OUTRO)]
    t = 0.0; plan = []; voice = []; subs = []
    for key, text in lines:
        p = f"{D}/{key}.mp3"
        if not os.path.exists(p): say(text, VOICE[0], p, speed=VOICE[1])
        L = dur(p); start = t
        lead = 0.15 if key == "hook" else 0.5
        voice.append((p, t + lead))
        parts = [x for x in re.split(r"(?<=[.?:])\s+", text) if x]
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        t += L + lead + 0.35
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    ins, flt = [], []
    for j, (p, at) in enumerate(voice):
        ins += ["-i", p]; flt.append(f"[{j}:a]adelay={int(at*1000)}|{int(at*1000)}[v{j}]")
    n = len(voice); ws = []
    SFX = "/home/user/ai-workflow/productions/blackbox/sfx/sfx_{}.mp3"
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        fx = [("wind", s_ + 0.3, 0.3, 1.2), ("chime", s_ + 1.2, 0.35, 1.4)]   # a gust as the scene changes, a chime for the numbers
        key = STAGES[k][0]
        if key == "rock": fx.append(("hit", s_ + 2.6, 0.3, 1.5))               # 75 m -> 66 m
        if key in ("scale", "cities"): fx.append(("drone", s_ + 0.4, 0.25, 3.0))  # the sea rising
        if key == "ocean": fx.append(("chime", s_ + 1.0, 0.4, 1.6))            # the thin red line appears
        for name, at, vol, ln in fx:
            ins += ["-i", SFX.format(name)]
            flt.append(f"[{n + len(ws)}:a]atrim=0:{ln},afade=t=out:st={ln - 0.3}:d=0.3,volume={vol},adelay={int(at*1000)}|{int(at*1000)}[w{len(ws)}]"); ws.append(1)
    ins += ["-i", f"{D}/music.mp3"]; mi = n + len(ws)
    flt.append(f"[{mi}:a]aloop=loop=-1:size=2e9,atrim=0:{total:.2f},volume=0.12,afade=t=out:st={total-1.5:.2f}:d=1.5[m]")
    flt.append("".join(f"[v{j}]" for j in range(n)) + "".join(f"[w{j}]" for j in range(len(ws))) + f"[m]amix=inputs={n + len(ws) + 1}:normalize=0,atrim=0:{total:.2f},loudnorm=I=-14:TP=-1.5[a]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", ";".join(flt), "-map", "[a]", f"{D}/audio.wav"], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{D}/f/%05d.jpg", "-i", f"{D}/audio.wav", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-shortest", f"{D}/whatif_ice.mp4"], check=True)
    srt(subs, f"{D}/whatif_ice.srt")
    print("total", round(total, 1))
