"""What If 38 (19 Dec): "What if you walked all the way around the Earth?" The equator, 40,075 km (WGS84, NASA Earth fact
sheet), walked at 5 km/h (a normal pace, Bohannon & Andrews 2011), as if a road went all the way round, oceans too.
950 marathons; non-stop 334 days; 8 hours a day 1,002 days = 2.7 years; 53 million steps of 75 cm (10,000 a day: 14.6
years); 50 pairs of shoes at 500 miles a pair (AAPSM/APMA 300-500 miles); only 21% of the equator is land (8,572 km,
Natural Earth); David Kunst, the first verified walk around the world (Guinness), 23,250 km in 4.3 years. The twist:
your head walks 2*pi*1.7 m = 10.7 m farther than your feet, on any planet, even a basketball.
Every number two ways in physics_equator.py.
The Earth is seen from above the North Pole (LEARNINGS 16 Dec: equator scenes need that view), drawn from Natural Earth
1:50m land in a polar azimuthal projection (`python3 ep38_walk_equator.py --map` with shapely; ne_50m_land.geojson from
github.com/nvkelso/natural-earth-vector). You are the red ball; earlier answers stay as small chips under the title.
Run the episode with the Kokoro venv: /tmp/claude-0/tts/bin/python ep38_walk_equator.py"""
import json, math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_equator import (EQ_KM, V_KMH, HOURS_A_DAY, STEP_M, SHOE_KM, MARATHON_KM, KUNST_KM, HEAD_M, YEAR_D, LAND_SEGMENTS,
                             marathons, hours, nonstop_days, daily_days, daily_years, steps, pairs, land_km, head_extra, kunst_years)

D = "/tmp/claude-0/whatif38"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, BLUE, OCEAN, LANDC, ROAD = (90, 95, 110), (40, 110, 230), (52, 110, 200), (88, 168, 84), (70, 74, 84)
BAR_REF = (120, 130, 150)
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480
MAP = f"{D}/earth_north.png"

LAND_FRAC = land_km() / EQ_KM
STAGES = [
    ("dist", f"{EQ_KM:,.0f} km", "around the equator",
     "The equator is forty thousand and seventy-five kilometres. That's nine hundred and fifty marathons.",
     ((f"{EQ_KM:,.0f} km", "the equator"), (f"{marathons():.0f}", "marathons")), "a marathon is 42.195 km", f"{EQ_KM:,.0f} km"),
    ("nonstop", f"{nonstop_days():.0f} days", "at 5 km/h, never stopping",
     "At five kilometres an hour, never stopping, you'd need three hundred and thirty-four days.",
     ((f"{hours():,.0f} h", "of walking"), (f"{nonstop_days():.0f} days", "non-stop")), "leave 1 January, arrive 30 November", f"{nonstop_days():.0f} days non-stop"),
    ("daily", f"{daily_years():.1f} years", "walking 8 hours a day",
     "Walk eight hours a day, like a job: a thousand days. Almost three years.",
     ((f"{V_KMH * HOURS_A_DAY:.0f} km", "every day"), (f"{daily_days():,.0f}", "walking days")), "every single day, no day off", f"{daily_years():.1f} years at 8 h a day"),
    ("steps", f"{steps() / 1e6:.0f} million", f"steps of {STEP_M * 100:.0f} cm",
     "That's fifty-three million steps. At ten thousand a day, fifteen years.",
     ((f"{STEP_M * 100:.0f} cm", "one step"), (f"{steps() / 1e6:.0f} M", "steps")), f"10,000 a day → {steps() / 1e4 / YEAR_D:.1f} years", f"{steps() / 1e6:.0f} M steps"),
    ("shoes", f"{pairs():.0f} pairs", "of shoes, 500 miles (805 km) each",
     "A pair of shoes lasts about eight hundred kilometres. You'd wear out fifty pairs.",
     ((f"{SHOE_KM:.0f} km", "per pair (500 mi)"), (f"{pairs():.0f}", "pairs")), f"a new pair every {SHOE_KM / (V_KMH * HOURS_A_DAY):.0f} walking days", f"{pairs():.0f} pairs"),
    ("land", f"{LAND_FRAC:.0%}", "of the equator is land",
     "And only a fifth of the way is land. The rest is ocean.",
     ((f"{land_km():,.0f} km", "land"), (f"{EQ_KM - land_km():,.0f} km", "water")), "3 continents and a few islands", f"{LAND_FRAC:.0%} land"),
    ("kunst", f"{kunst_years():.1f} years", "the first verified walk around the world",
     "The first verified walk around the world, by David Kunst, was twenty-three thousand kilometres. It took over four years.",
     ((f"{KUNST_KM:,.0f} km", "Kunst, 1970-1974"), (f"{EQ_KM:,.0f} km", "the equator")), "Guinness World Records", None),
    ("head", f"+{head_extra():.1f} m", "your head walks farther than your feet",
     "But here's the weird part: your head walks almost eleven metres farther than your feet. On any planet. Even a basketball.",
     ((f"2π × {HEAD_M:.1f} m", "head height"), (f"{head_extra():.1f} m", "farther")), "Earth, Jupiter or a basketball: the same", None),
]
HOOK = "What if you walked all the way around the Earth?"
OUTRO = "Assumptions: a road all the way round, five kilometres an hour, eight hours a day. Which what if next?"
ASSUME = "thought experiment · a road all the way round, oceans too · 5 km/h · 8 h a day · 75 cm steps"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)
def bg(d):
    for y in range(0, H_PX, 4):
        a = y / H_PX; d.rectangle([0, y, W, y + 4], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
def ground(d, y=GY): d.rectangle([0, y, W, H_PX], fill=GROUND)
def dot(d, x, y, r, col): d.ellipse([x - r, y - r, x + r, y + r], fill=col)
def ball(d, x, y, r):
    dot(d, x, y, r, BALL)
    if r > 8: d.ellipse([x - r * 0.55, y - r * 0.6, x - r * 0.15, y - r * 0.2], fill=(255, 170, 150))
def label(d, x, y, txt, col, size=32, anchor="mm", wt="Bold"): d.text((x, y), txt, font=font(wt, size), fill=col, anchor=anchor)
def tag(d, x, y, txt, col=INK, size=30, anchor="mm", fill=(255, 255, 255)):
    tw = d.textlength(txt, font=font("Bold", size))
    ax = {"mm": x - tw / 2, "lm": x, "rm": x - tw}[anchor]
    d.rounded_rectangle([ax - 12, y - size * 0.75, ax + tw + 12, y + size * 0.75], radius=12, fill=fill)
    d.text((ax, y), txt, font=font("Bold", size), fill=col, anchor="lm")

def walker(d, x, yfeet, hp, ph, col=INK):
    """A stick walker hp px tall with the red ball (you) as its head; ph is the stride phase."""
    w = max(3, hp / 26); hr = hp * 0.11; neck = yfeet - hp + 2 * hr; hip = yfeet - hp * 0.47
    sw = math.sin(ph) * hp * 0.14; lift = abs(math.cos(ph)) * hp * 0.02
    d.line([(x, neck), (x, hip)], fill=col, width=int(w * 1.3))
    d.line([(x, hip), (x + sw, yfeet - lift)], fill=col, width=int(w)); d.line([(x, hip), (x - sw, yfeet)], fill=col, width=int(w))
    sh = neck + hp * 0.06
    d.line([(x, sh), (x - sw * 0.8, sh + hp * 0.26)], fill=col, width=int(w)); d.line([(x, sh), (x + sw * 0.8, sh + hp * 0.26)], fill=col, width=int(w))
    ball(d, x, neck - hr, hr)

# ---- the Earth from above the North Pole (polar azimuthal equidistant: radius = colatitude, the equator is the rim)
def make_map(size=1400):
    from shapely.geometry import shape, box
    feats = json.load(open(f"{D}/ne/ne_50m_land.geojson"))["features"]
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0)); d = ImageDraw.Draw(im); c = size / 2; R = size / 2 - 2
    d.ellipse([c - R, c - R, c + R, c + R], fill=OCEAN + (255,))
    north = box(-180, 0, 180, 90)
    def P(lon, lat):
        rho = (90 - lat) / 90 * R; th = math.radians(lon - 90)
        return (c + rho * math.cos(th), c - rho * math.sin(th))
    for f in feats:
        g = shape(f["geometry"]).intersection(north)
        for poly in getattr(g, "geoms", [g]):
            if poly.is_empty or poly.geom_type != "Polygon": continue
            d.polygon([P(x, y) for x, y in poly.exterior.coords], fill=LANDC + (255,))
            for hole in poly.interiors: d.polygon([P(x, y) for x, y in hole.coords], fill=OCEAN + (255,))
    for lat in (30, 60):   # two faint latitude circles
        rr = (90 - lat) / 90 * R; d.ellipse([c - rr, c - rr, c + rr, c + rr], outline=(255, 255, 255, 70), width=2)
    im.save(MAP)

_maps = {}
def earth(im, cx, cy, r):
    if r not in _maps: _maps[r] = Image.open(MAP).resize((2 * r, 2 * r), Image.LANCZOS)
    im.paste(_maps[r], (int(cx - r), int(cy - r)), _maps[r])
def rim_xy(cx, cy, r, lon):
    th = math.radians(lon - 90); return cx + r * math.cos(th), cy - r * math.sin(th)
def arc_lon(d, cx, cy, r, lon0, lon1, col, width):
    """An arc along the rim from lon0 eastward to lon1 (counter-clockwise on screen)."""
    n = max(2, int(abs(lon1 - lon0) / 1.5) + 2)
    pts = [rim_xy(cx, cy, r, lon0 + (lon1 - lon0) * j / (n - 1)) for j in range(n)]
    d.line(pts, fill=col, width=width, joint="curve")

def globe_walk(im, d, cx, cy, r, frac, start_lon=-78.5, trail=True, ring=8):
    """Earth with the equator ring; you walked `frac` of the way round from Quito (lon -78.5), eastward."""
    earth(im, cx, cy, r)
    rr = r + ring + 4
    d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=(255, 255, 255), width=ring)
    if trail and frac > 0.002: arc_lon(d, cx, cy, rr, start_lon, start_lon + 360 * min(1, frac), BALL, ring + 2)
    x, y = rim_xy(cx, cy, rr, start_lon + 360 * min(1, frac)); ball(d, x, y, 22)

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

def shoe(d, x, y, s, col):
    d.rounded_rectangle([x, y + s * 0.35, x + s * 1.6, y + s * 0.8], radius=int(s * 0.2), fill=col)
    d.rounded_rectangle([x, y, x + s * 0.7, y + s * 0.6], radius=int(s * 0.2), fill=col)
    d.line([(x, y + s * 0.8), (x + s * 1.6, y + s * 0.8)], fill=(235, 240, 250), width=max(1, int(s / 8)))

def road(d, el, y=GY):
    ground(d, y); d.rectangle([0, y - 6, W, y + 70], fill=ROAD)
    for j in range(8):
        x = (j * 160 - el * 220) % (W + 160) - 80; d.line([(x, y + 32), (x + 70, y + 32)], fill=(245, 240, 200), width=6)

def scene(im, d, k, el):
    key = STAGES[k][0]
    u = smooth((el - 0.4) / 3.0)
    if key == "dist":
        globe_walk(im, d, W / 2, 900, 330, u)
        label(d, W / 2, 900, f"{EQ_KM * u:,.0f} km", (255, 255, 255), 64, "mm", "ExtraBold")
        tag(d, 170, 545, "North Pole in the middle", INK, 28, "lm")
    elif key == "nonstop":
        road(d, el); walker(d, 230, GY + 10, 260, el * 6.5)
        days = nonstop_days() * u; mon = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
        names = "JFMAMJJASOND"; x0, y0, cw, ch = 95, 560, 150, 150
        acc = 0
        for j in range(12):
            r_, c_ = divmod(j, 6); x, y = x0 + c_ * cw, y0 + r_ * (ch + 20)
            fill = min(1, max(0, (days - acc) / mon[j])); acc += mon[j]
            d.rounded_rectangle([x, y, x + cw - 14, y + ch], radius=16, fill=(255, 255, 255), outline=INK, width=3)
            if fill > 0: d.rounded_rectangle([x, y + ch * (1 - fill), x + cw - 14, y + ch], radius=16, fill=BALL)
            label(d, x + (cw - 14) / 2, y + ch / 2, names[j], INK if fill < 0.5 else (255, 255, 255), 54, "mm", "ExtraBold")
        label(d, W / 2, 935, f"day {days:.0f}", INK, 64, "mm", "ExtraBold")
    elif key == "daily":
        road(d, el)
        walker(d, 230, GY + 10, 260, el * 6.5)
        cx, cy, r = 250, 730, 150          # a day: 8 hours of 24 walking
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 255, 255), outline=INK, width=4)
        d.pieslice([cx - r, cy - r, cx + r, cy + r], -90, -90 + 360 * 8 / 24 * smooth(el / 1.2), fill=BALL)
        label(d, cx, cy + r + 40, "8 of 24 hours", INK, 32)
        x0, y0 = 470, 600; yrs = daily_years() * u
        for j in range(3):
            y = y0 + j * 95; fill = min(1, max(0, yrs - j))
            d.rounded_rectangle([x0, y, x0 + 480, y + 70], radius=16, fill=(255, 255, 255), outline=INK, width=3)
            if fill > 0: d.rounded_rectangle([x0, y, x0 + 480 * fill, y + 70], radius=16, fill=BALL)
            label(d, x0 + 20, y + 35, f"year {j + 1}", INK if fill < 0.15 else (255, 255, 255), 32, "lm")
        label(d, x0 + 240, y0 + 320, f"{yrs:.1f} years", INK, 60, "mm", "ExtraBold")
    elif key == "steps":
        d.rectangle([0, TOP, W, GY + 60], fill=ROAD); ground(d, GY + 60)
        n = int(el * 2.4)
        for j in range(min(n, 8)):
            x = W / 2 + (-70 if j % 2 == 0 else 70); y = GY - 30 - j * 92
            d.ellipse([x - 30, y - 52, x + 30, y + 28], fill=(235, 235, 225))
            for t in range(5): d.ellipse([x - 28 + t * 12, y - 78, x - 17 + t * 12, y - 63], fill=(235, 235, 225))
        if n >= 2:
            y0, y1 = GY - 30, GY - 30 - 92
            d.line([(200, y0), (200, y1)], fill=BALL, width=5)
            for yy in (y0, y1): d.line([(180, yy), (220, yy)], fill=BALL, width=5)
            label(d, 235, (y0 + y1) / 2, "75 cm", BALL, 40, "lm")
        label(d, W - 60, TOP + 80, f"{steps() * u / 1e6:.0f} million", (245, 245, 250), 60, "rm", "ExtraBold")
    elif key == "shoes":
        ground(d)
        n = int(round(pairs()) * u + 0.5) if u > 0 else 0; cols = 10; s = 40
        for j in range(n):
            r_, c_ = divmod(j, cols); x = 55 + c_ * 84; y = GY - 60 - r_ * 62
            shoe(d, x, y, s, BALL if j == n - 1 else (60, 66, 90))
        label(d, W / 2, 620, f"{n} pairs", INK, 72, "mm", "ExtraBold")
        walker(d, 990, GY, 150, 0)
    elif key == "land":
        cx, cy, r = W / 2, 900, 330; rr = r + 12
        earth(im, cx, cy, r)
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=(40, 90, 200), width=14)
        sweep = 360 * u                              # land along the rim, revealed eastward from lon -180
        for a, b in LAND_SEGMENTS:
            if -180 + sweep > a: arc_lon(d, cx, cy, rr, a, min(b, -180 + sweep), (30, 150, 40), 16)
        x, y = rim_xy(cx, cy, rr, -180 + sweep); ball(d, x, y, 20)
        label(d, cx, cy, f"{LAND_FRAC * min(1, u * 1.02):.0%}", (255, 255, 255), 90, "mm", "ExtraBold") if u > 0.1 else None
        if u > 0.6:
            for lon, name in ((-65, "South America"), (26, "Africa"), (110, "Indonesia")):
                x, y = rim_xy(cx, cy, rr + 70, lon)
                tag(d, min(max(x, 190), W - 190), y, name, (30, 120, 40), 30, "mm")
    elif key == "kunst":
        ground(d)
        rows = [("David Kunst, 1970-1974", KUNST_KM, BAR_REF, f"{KUNST_KM:,.0f} km"), ("the equator", EQ_KM, BALL, f"{EQ_KM:,.0f} km")]
        x0, x1 = 80, 1000
        for j, (lab, v, col, txt) in enumerate(rows):
            y = 600 + j * 170; uu = smooth((el - 0.3 - 0.8 * j) / 1.3)
            label(d, x0, y - 34, lab, INK, 36, "lm", "SemiBold")
            d.rounded_rectangle([x0, y, x1, y + 70], radius=14, outline=(170, 185, 210), width=2)
            w = max(4, (x1 - x0) * v / EQ_KM * uu)
            d.rounded_rectangle([x0, y, x0 + w, y + 70], radius=14, fill=col)
            if uu > 0.95: label(d, x0 + w - 18, y + 35, txt, (255, 255, 255), 36, "rm", "ExtraBold")
        if el > 2.4:
            label(d, x0, 980, f"Kunst: {kunst_years():.1f} years, 4 continents", INK, 34, "lm", "SemiBold")
            label(d, x0, 1035, f"you, 8 h a day: {daily_years():.1f} years", BALL, 34, "lm", "SemiBold")
        walker(d, 900, GY, 150, el * 6)
    elif key == "head":
        # a slice of a big planet: feet circle and head circle, the gap 1.7 m drawn huge
        cx, cy, R = W / 2, 2350, 1150; hgt = 150
        d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=GROUND)
        d.ellipse([cx - R - hgt, cy - R - hgt, cx + R + hgt, cy + R + hgt], outline=BALL, width=6)
        d.ellipse([cx - R + 2, cy - R + 2, cx + R - 2, cy + R - 2], outline=INK, width=5)
        walker(d, cx, cy - R, hgt + 22, 0)
        label(d, cx + 220, cy - R - hgt - 40, "head: 2π(R + 1.7 m)", BALL, 34, "lm")
        label(d, cx + 220, cy - R + 115, "feet: 2πR", INK, 34, "lm")
        if el > 2.6:   # the same 10.7 m on a basketball
            bx, by, br = 230, 700, 85
            d.ellipse([bx - br, by - br, bx + br, by + br], fill=(235, 120, 40), outline=INK, width=4)
            d.line([(bx - br, by), (bx + br, by)], fill=INK, width=3); d.line([(bx, by - br), (bx, by + br)], fill=INK, width=3)
            walker(d, bx, by - br, 60, 0)
            label(d, bx + 120, by - 20, "on a basketball:", INK, 34, "lm", "SemiBold")
            label(d, bx + 120, by + 28, f"still +{head_extra():.1f} m", BALL, 40, "lm", "ExtraBold")

def hook_scene(im, d, el):
    globe_walk(im, d, W / 2, 1080, 360, smooth(el / 3.2))

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H_PX)); d = ImageDraw.Draw(im)
    bg(d)
    if kind == "hook":
        hook_scene(im, d, el)
        for j, part in enumerate(["you walked", "around the Earth?"]):
            d.text((W / 2, 300 + j * 130), part, font=fit(d, part, "ExtraBold", 112, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, 560), "how long, how many steps, how many shoes?", font=fit(d, "how long, how many steps, how many shoes?", "SemiBold", 44, W - 80), fill=GREY, anchor="mm")
    elif kind == "stage":
        scene(im, d, k, el)
        sky = Image.new("RGB", (W, TOP - 8)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2: card(d, k)
    else:
        globe_walk(im, d, W / 2, 1270, 250, 1.0)
        for j, part in enumerate(["around the Earth:", f"{daily_years():.1f} years", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 76, W - 80), fill=BALL if j == 1 else INK, anchor="mm")
        d.rounded_rectangle([90, 450, W - 90, 920], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 505), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("a road along the equator, over the oceans too",
                               "5 km/h, a normal pace (Bohannon & Andrews 2011)",
                               "8 hours a day, every day · steps of 75 cm",
                               "shoes last 500 miles (AAPSM: 300-500)",
                               f"equator {EQ_KM:,.0f} km (WGS84) · head 1.7 m up")):
            d.text((140, 577 + j * 62), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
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
    if "--map" in sys.argv: make_map(); print("map", MAP); sys.exit()
    from say import say
    if not os.environ.get("KEEP") and not AUDIO_ONLY and "--frames" not in sys.argv and "--plan" not in sys.argv:
        [os.remove(f"{D}/f/{f}") for f in os.listdir(f"{D}/f")]  # KEEP=1: only draw missing frames
    lines = [("hook", HOOK)] + [(f"s{i}", st[3]) for i, st in enumerate(STAGES)] + [("outro", OUTRO)]
    t = 0.0; plan = []; voice = []; subs = []
    for key, text in lines:
        p = f"{D}/{key}.mp3"
        if not os.path.exists(p): say(text, VOICE[0], p, speed=VOICE[1])
        L = dur(p); start = t
        lead = 0.15 if key == "hook" else 0.4
        voice.append((p, t + lead))
        parts = [x for x in re.split(r"(?<=[.?:!])\s+", text) if x]
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        extra = {"hook": 0.5, "s5": 0.6, "s7": 0.9}.get(key, 0.35)   # time to see the numbers land
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--plan" in sys.argv: print([(round(a, 2), round(b, 2), c, k) for a, b, c, k in plan], round(total, 1)); sys.exit()
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    if not AUDIO_ONLY:
        with Pool(4) as pool_: list(pool_.imap_unordered(frame, todo, chunksize=8))
    # one sound effect per step: whooshes and thuds only (mix.py refuses anything tonal)
    FX = {"dist": ("wind", 0.4), "nonstop": ("wind", 0.4), "daily": ("wind", 0.4), "steps": ("wind", 0.4),
          "shoes": ("hit", 3.0), "land": ("wind", 0.4), "kunst": ("wind", 0.4), "head": ("hit", 2.8)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_walk_equator.mp4", FPS)
    srt(subs, f"{D}/whatif_walk_equator.srt")
    print("total", round(total, 1))
