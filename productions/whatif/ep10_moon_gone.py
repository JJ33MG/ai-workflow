"""What If 10 (10 Dec): "What if the Moon disappeared?" Nothing else changes. The tides shrink to the Sun's part only
(the Sun's tidal pull is 0.46 of the Moon's: in the open ocean a 79 cm spring tide becomes 25 cm, a third, and every
tide is the same size); nights lose their moonlight (full Moon about 0.27 lux, a candle 1.9 m away; starlight about
0.001 lux, a candle 32 m away); Earth's axis wobbles three times slower (one turn every 81,000 years instead of
26,000), and over millions of years the tilt, now 22.1-24.5 deg, could swing much wider (how far is still debated:
stated without numbers); the day stops growing 2.3 ms per century (only the Sun's tide is left, 0.2-0.4 ms); and no
more total solar eclipses (the Sun 400x wider and 389x farther). Every number computed two ways in physics_moongone.py.
Values: NASA Earth, Moon and Sun fact sheets; IERS 2010; IAU 2006 precession; Stephenson et al. 2016 (2.3 ms/cy);
Williams & Boggs 2016 (3.83 cm/yr); de Winter et al. 2020 (372 days a year, 70 million years ago).
One scene per step in the middle, the number card under it; the Moon's ghost (a dashed circle) stays where it was."""
import math, os, random, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from physics_moongone import (G_M, G_S, D_M, D_S, tide_exact, sun_moon_ratio, full_moon_lux, candle_m, prec_arcsec_yr,
                              period_yr, lod_sun_only, lod_sun_only2, day_then_h, ratios)
D = "/tmp/claude-0/whatif10"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
def font(w, s): return ImageFont.truetype(F.format(w), s)
SPACE, NIGHT1, NIGHT2, INK, BALL = (14, 18, 40), (10, 14, 34), (34, 44, 82), (20, 24, 40), (255, 90, 60)
LIGHT, MOON, MOOND, SUN, SEA, SEA2, GROUND, GREY = (235, 240, 250), (226, 226, 214), (180, 180, 168), (255, 205, 60), (40, 90, 170), (70, 130, 210), (96, 170, 90), (150, 160, 190)
VOICE = ("am_michael", 1.15)
TOP, BOT = 420, 1490                     # the scene lives between these lines; the card under it

RATIO = sun_moon_ratio(); T_M, T_S = tide_exact(G_M, D_M), tide_exact(G_S, D_S)
SPRING, NOMOON = (T_M + T_S) * 100, T_S * 100
LUX = full_moon_lux(); P1, P0 = period_yr(prec_arcsec_yr(True)), period_yr(prec_arcsec_yr(False))
LOD_LO, LOD_HI = lod_sun_only2() * 1e3, lod_sun_only() * 1e3
DINO = day_then_h(70); WIDER, FARTHER = ratios()

# key, big label, small label, narration, card value, card comparison
STAGES = [
    ("pull", f"{RATIO * 100:.0f}%", "the Sun's pull on the oceans",
     "The tides shrink first. The Sun pulls on the oceans too, but only forty-six percent as hard.",
     f"{RATIO:.2f}×", "the Sun's tidal pull vs the Moon's"),
    ("tide", "⅓ of the tide", "the biggest tides, gone",
     "So the biggest tides drop to a third: from seventy-nine centimetres to twenty-five, in the open ocean. Less than a ruler.",
     f"{SPRING:.0f} → {NOMOON:.0f} cm", "open-ocean spring tide · a ruler is 30 cm"),
    ("night", "dark nights", "no more moonlight",
     "Nights go dark. Full moonlight is like a candle two metres away. Starlight: that candle, thirty metres away.",
     f"{LUX:.2f} → 0.001 lux", f"a candle {candle_m(LUX):.0f} m away → {candle_m(0.001):.0f} m away"),
    ("wobble", f"{P0 / 1000:,.0f},000 years", "one wobble of Earth's axis",
     "Earth's axis wobbles like a spinning top. Without the Moon, one wobble takes eighty-one thousand years, not twenty-six.",
     f"{P1 / 1000:,.0f},000 → {P0 / 1000:,.0f},000 yr", "3× slower: only the Sun pulls"),
    ("tilt", "22.1° – 24.5°", "Earth's tilt, held by the Moon",
     "Over millions of years, the tilt and the seasons could swing far beyond today's twenty-two to twenty-four and a half degrees. How far is debated.",
     "much wider?", "over millions of years · still debated"),
    ("day", "+2.3 ms", "longer days, every century",
     "The Moon brakes Earth's spin: days grow two point three milliseconds a century. Dinosaurs had twenty-three and a half hour days. Without the Moon, that braking nearly stops.",
     f"2.3 → {LOD_LO:.1f}–{LOD_HI:.1f} ms", "per century: only the Sun's tide brakes"),
    ("eclipse", "no eclipses", "the total solar eclipse, gone",
     "And no more total solar eclipses. Ever. The Sun is four hundred times wider than the Moon, and nearly four hundred times farther. A perfect fit, gone.",
     f"{WIDER:.0f}× wider", f"and {FARTHER:.0f}× farther away"),
]
HOOK = "What if the Moon disappeared?"
OUTRO = "Which what if next?"
ASSUME = "nothing else changes · open-ocean tides · full Moon outside the air"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
def mix(c1, c2, u): return tuple(int(lerp(a, b, u)) for a, b in zip(c1, c2))

def stars(seed, n, y0, y1):
    rnd = random.Random(seed); return [(rnd.randrange(W), rnd.randrange(y0, y1), rnd.choice((1, 1, 2, 2, 3)), rnd.randrange(110, 230)) for _ in range(n)]
STARS = stars(10, 220, 0, H)
CRATERS = [(-0.35, -0.2, 0.22), (0.25, 0.3, 0.16), (0.3, -0.35, 0.12), (-0.1, 0.45, 0.1), (-0.45, 0.25, 0.09)]

def bg(d, y0=0, y1=H):
    for y in range(y0, y1, 4):
        a = y / H; d.rectangle([0, y, W, y + 4], fill=mix(NIGHT1, NIGHT2, a * 0.8))
    for x, y, s_, c in STARS:
        if y0 <= y < y1: d.ellipse([x - s_ / 2, y - s_ / 2, x + s_ / 2, y + s_ / 2], fill=(c, c, min(255, c + 20)))

def moon(d, x, y, r, alpha=1.0, ghost=False):
    """The Moon; alpha 0..1 fades it into the sky; ghost: a dashed circle where it was."""
    if ghost or alpha <= 0.02:
        n = max(16, int(r / 4))
        for j in range(n):
            if j % 2 == 0: d.arc([x - r, y - r, x + r, y + r], 360 * j / n, 360 * (j + 1) / n, fill=(120, 130, 165), width=3)
        return
    bgc = mix(NIGHT1, NIGHT2, y / H * 0.8)
    d.ellipse([x - r, y - r, x + r, y + r], fill=mix(bgc, MOON, alpha))
    for cx, cy, cr in CRATERS:
        d.ellipse([x + cx * r - cr * r, y + cy * r - cr * r, x + cx * r + cr * r, y + cy * r + cr * r], fill=mix(bgc, MOOND, alpha))

def vanish_ring(d, x, y, r, u):
    """A ring that spreads out as the Moon vanishes (u 0..1)."""
    if 0 < u < 1:
        rr = r * (1 + 1.2 * u); c = mix(NIGHT2, MOON, 1 - u)
        d.ellipse([x - rr, y - rr, x + rr, y + rr], outline=c, width=4)

def label(d, xy, txt, size=32, fill=LIGHT, anchor="mm", w="SemiBold"):
    d.text(xy, txt, font=font(w, size), fill=fill, anchor=anchor)

# ---------- scenes (all inside TOP..BOT)
def sc_hook(d, el):
    bg(d, 0, 1330)
    gone = smooth((el - 1.0) / 0.5)
    mx, my, mr = 760, 640, 105
    moon(d, mx, my, mr, 1 - gone); vanish_ring(d, mx, my, mr, (el - 1.0) / 0.8)
    d.rectangle([0, 1330, W, H], fill=(16, 30, 64))
    for j in range(14):  # moonlight on the water
        y = 1350 + j * 26; w_ = (60 + j * 9) * (1 - gone)
        if w_ > 2: d.rectangle([mx - w_ / 2, y, mx + w_ / 2, y + 6], fill=mix((16, 30, 64), MOON, 0.7 * (1 - gone)))
    for j in range(10):
        y = 1345 + j * 55; d.line([(0, y), (W, y)], fill=(24, 42, 84), width=2)

def earth_bulge(d, cx, cy, r, bulge, sun_side):
    """Earth with its ocean bulge (exaggerated) along the line to the Moon/Sun."""
    a, b = r + bulge, r - bulge * 0.35
    d.ellipse([cx - a, cy - b, cx + a, cy + b], fill=SEA2)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=GROUND, outline=INK, width=3)
    for (ox, oy, rr) in ((-0.3, -0.3, 0.35), (0.35, 0.25, 0.3)):
        d.ellipse([cx + ox * r - rr * r, cy + oy * r - rr * r, cx + ox * r + rr * r, cy + oy * r + rr * r], fill=SEA)

def sc_pull(d, el, seglen):
    bg(d, TOP, BOT)
    gone = smooth((el - 2.0) / 1.0)
    cx, cy, r = 540, 820, 150
    bulge = 70 * (1 + RATIO) * (1 - gone) + 70 * RATIO * gone
    earth_bulge(d, cx, cy, r, bulge, True)
    label(d, (cx, cy + r + 50), "ocean bulge (drawn 10,000× taller)", 28, GREY)
    moon(d, 130, cy, 52, 1 - gone); vanish_ring(d, 130, cy, 52, (el - 2.0) / 0.8)
    if gone > 0.5: moon(d, 130, cy, 52, ghost=True)
    label(d, (130, cy + 90), "Moon", 32)
    d.pieslice([W - 70, cy - 70, W + 70, cy + 70], 90, 270, fill=SUN)
    label(d, (W - 90, cy + 100), "Sun →", 32, SUN, "rm")
    # bars: tidal pull
    y0 = 1230; full = 600
    for j, (nm, val, col, fade) in enumerate((("Moon", 1.0, MOON, gone), ("Sun", RATIO, SUN, 0))):
        y = y0 + j * 110; w_ = full * val * smooth((el - 0.6) / 1.0)
        label(d, (250, y + 30), nm, 36, LIGHT, "rm")
        d.rounded_rectangle([280, y, 280 + full, y + 60], radius=14, outline=(70, 80, 120), width=2)
        if w_ > 30: d.rounded_rectangle([280, y, 280 + w_, y + 60], radius=14, fill=mix(col, NIGHT2, fade * 0.85))
        txt = "gone" if (j == 0 and gone > 0.5) else f"{val * 100:.0f}%"
        label(d, (280 + full + 20, y + 30), txt, 34, BALL if txt == "gone" else LIGHT, "lm", "Bold")

def sc_tide(d, el, seglen):
    bg(d, TOP, BOT)
    PX = 4.4                                  # pixels per cm
    mid = 1000; gx = 420; sea_bot = 1290
    shrink = smooth((el - 1.0) / 2.5)
    amp = lerp(SPRING / 2, NOMOON / 2, shrink)
    lvl = mid - amp * math.sin(el * 2.2) * PX
    # a slice of open ocean, the water rising and falling
    surf = [(x, lvl + 5 * math.sin(x / 45 + el * 3)) for x in range(60, W - 59, 20)]
    d.polygon(surf + [(W - 60, sea_bot), (60, sea_bot)], fill=SEA)
    d.line(surf, fill=SEA2, width=6)
    # tide gauge
    d.rectangle([gx - 12, 740, gx + 12, sea_bot], fill=(245, 245, 240), outline=INK, width=2)
    for cm in range(-40, 50, 10):
        y = mid - cm * PX; d.line([(gx - 12, y), (gx + 12 if cm % 20 else gx + 24, y)], fill=INK, width=3)
        if cm % 20 == 0: label(d, (gx - 26, y), f"{cm:+d}".replace("+0", "0").replace("-", "−"), 26, LIGHT, "rm", "Bold")
    label(d, (gx, 712), "cm", 28, GREY)
    # today's spring tide (dashed) and the tide with no Moon
    for val, col, txt in ((SPRING / 2, (190, 200, 235), f"today's spring tide: {SPRING:.0f} cm"), (NOMOON / 2, BALL, f"no Moon: {NOMOON:.0f} cm")):
        if col == BALL and shrink < 0.6: continue
        for s_ in (1, -1):
            y = mid - s_ * val * PX
            for x in range(gx + 40, W - 80, 28): d.line([(x, y), (x + 16, y)], fill=col, width=4)
        bb = d.textbbox((gx + 50, mid - val * PX - 24), txt, font=font("Bold", 30), anchor="lm")
        d.rounded_rectangle([bb[0] - 10, bb[1] - 6, bb[2] + 10, bb[3] + 6], radius=10, fill=NIGHT1)
        label(d, (gx + 50, mid - val * PX - 24), txt, 30, col, "lm", "Bold")
    # a ruler for scale
    rx = 190; d.rectangle([rx - 18, mid - 15 * PX, rx + 18, mid + 15 * PX], fill=(240, 205, 90), outline=INK, width=2)
    for cm in range(-15, 16, 5): d.line([(rx - 18, mid - cm * PX), (rx, mid - cm * PX)], fill=INK, width=2)
    label(d, (rx, mid - 15 * PX - 30), "ruler 30 cm", 28, LIGHT)
    label(d, (W / 2, 1340), "high and low water, open ocean", 32, LIGHT, "mm", "Bold")

def house_scene(d, x0, x1, light, moonon):
    """Landscape lit by `light` (0 dark .. 1 moonlit) between x0 and x1."""
    hz = 1300
    sky_t, sky_b = mix((4, 6, 14), (40, 56, 100), light), mix((8, 10, 22), (70, 90, 140), light)
    for y in range(TOP, hz, 4): d.rectangle([x0, y, x1, y + 4], fill=mix(sky_t, sky_b, (y - TOP) / (hz - TOP)))
    for x, y, s_, c in STARS:
        if x0 < x < x1 and TOP < y < hz - 20:
            c2 = int(c * (1.1 - light * 0.6)); d.ellipse([x - s_ / 2, y - s_ / 2, x + s_ / 2, y + s_ / 2], fill=(c2, c2, min(255, c2 + 20)))
    if moonon: moon(d, (x0 + x1) / 2 + 120, 560, 62)
    d.rectangle([x0, hz, x1, BOT], fill=mix((6, 10, 8), (50, 90, 60), light))
    cx = (x0 + x1) / 2; hc = mix((10, 10, 14), (170, 165, 150), light)
    d.rectangle([cx - 30, hz - 110, cx + 110, hz], fill=hc)
    d.polygon([(cx - 46, hz - 110), (cx + 40, hz - 180), (cx + 126, hz - 110)], fill=mix((12, 8, 8), (150, 70, 60), light))
    d.rectangle([cx + 10, hz - 75, cx + 40, hz - 45], fill=(255, 210, 120))
    tx = cx - 150; d.rectangle([tx - 8, hz - 80, tx + 8, hz], fill=mix((5, 5, 5), (70, 55, 40), light))
    d.ellipse([tx - 55, hz - 200, tx + 55, hz - 70], fill=mix((4, 8, 5), (50, 100, 60), light))
    px = cx - 70; pc = mix((14, 14, 20), (200, 205, 220), light)
    d.ellipse([px - 10, hz - 72, px + 10, hz - 52], fill=pc); d.line([(px, hz - 52), (px, hz - 20)], fill=pc, width=6)
    d.line([(px, hz - 20), (px - 9, hz)], fill=pc, width=5); d.line([(px, hz - 20), (px + 9, hz)], fill=pc, width=5)

def candle(d, x, y, s=1.0):
    d.rectangle([x - 8 * s, y - 40 * s, x + 8 * s, y], fill=(245, 240, 225))
    d.ellipse([x - 7 * s, y - 66 * s, x + 7 * s, y - 40 * s], fill=(255, 200, 80))

def sc_night(d, el, seglen):
    split = smooth((el - 0.3) / 1.0)
    xs = int(lerp(W, W / 2, split))
    house_scene(d, 0, xs, 1.0, True)
    if xs < W - 2: house_scene(d, xs, W, 0.0, False); d.line([(xs, TOP), (xs, BOT)], fill=LIGHT, width=3)
    if split > 0.6:
        label(d, (W / 4, 460), "full Moon", 38, LIGHT, "mm", "Bold"); label(d, (3 * W / 4, 460), "no Moon", 38, LIGHT, "mm", "Bold")
        label(d, (W / 4, 1340), f"{LUX:.2f} lux", 40, LIGHT, "mm", "ExtraBold"); label(d, (3 * W / 4, 1340), "0.001 lux", 40, LIGHT, "mm", "ExtraBold")
    if el > 3.0:  # the candle comparison under each half
        candle(d, W / 4 - 120, 1440, 0.9); label(d, (W / 4 + 10, 1420), f"{candle_m(LUX):.0f} m", 32, LIGHT, "lm", "Bold")
        candle(d, 3 * W / 4 - 120, 1440, 0.9); label(d, (3 * W / 4 + 10, 1420), f"{candle_m(0.001):.0f} m", 32, LIGHT, "lm", "Bold")

def earth_axis(d, cx, cy, r, tilt_deg, az, cone=True, wedge=None):
    """Earth with its spin axis tilted by tilt_deg, the axis tip going round (az, radians): seen a little from the side."""
    t = math.radians(tilt_deg); L = r * 1.75
    tipx = cx + L * math.sin(t) * math.sin(az); tipy = cy - L * math.cos(t) + L * math.sin(t) * math.cos(az) * 0.25
    if cone:
        rx = L * math.sin(t); ry = rx * 0.25; ey = cy - L * math.cos(t)
        d.ellipse([cx - rx, ey - ry, cx + rx, ey + ry], outline=(150, 165, 210), width=3)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=SEA, outline=INK, width=3)
    for (ox, oy, rr) in ((-0.25, -0.2, 0.38), (0.35, 0.3, 0.28), (0.1, -0.55, 0.2)):
        d.ellipse([cx + ox * r - rr * r, cy + oy * r - rr * r, cx + ox * r + rr * r, cy + oy * r + rr * r], fill=GROUND)
    bx, by = 2 * cx - tipx, 2 * cy - tipy
    d.line([(bx, by), (tipx, tipy)], fill=BALL, width=6)
    d.ellipse([tipx - 10, tipy - 10, tipx + 10, tipy + 10], fill=BALL)

def sc_wobble(d, el, seglen):
    bg(d, TOP, BOT)
    slow = smooth((el - 2.5) / 1.0)
    # angle: one turn = P1 or P0 "years"; the clock runs 30,000 years a second
    yrs_per_s = 30000.0
    az = 0.0; tt = 0.0; dt = 1 / FPS
    while tt < el: az += 2 * math.pi * yrs_per_s * dt / lerp(P1, P0, smooth((tt - 2.5) / 1.0)); tt += dt
    cx, cy, r = 540, 1000, 170
    earth_axis(d, cx, cy, r, 23.44, az)
    moon(d, 150, 600, 50, 1 - slow); vanish_ring(d, 150, 600, 50, (el - 2.5) / 0.8)
    if slow > 0.5: moon(d, 150, 600, 50, ghost=True)
    label(d, (150, 680), "Moon", 30)
    d.pieslice([W - 60, 600 - 60, W + 60, 600 + 60], 90, 270, fill=SUN); label(d, (W - 80, 690), "Sun", 30, SUN, "rm")
    per = lerp(P1, P0, slow)
    label(d, (cx, 1300), f"one wobble: {per / 1000:,.0f},000 years", 42, LIGHT, "mm", "Bold")
    label(d, (cx, 1360), "shown 30,000 years a second", 28, GREY)

def sc_tilt(d, el, seglen):
    bg(d, TOP, BOT)
    cx, cy, r = 540, 1010, 170; L = r * 1.75
    wide = smooth((el - 3.0) / 1.5)
    def ray(deg, ln): a = math.radians(deg); return (cx + ln * math.sin(a), cy - ln * math.cos(a))
    if wide > 0:  # the much wider range, no numbers: shaded and fuzzy
        for j in range(30):
            a0 = lerp(23.3, 23.3 - 40 * wide, j / 30); a1 = lerp(23.3, 23.3 + 40 * wide, j / 30)
            d.pieslice([cx - L - 40, cy - L - 40, cx + L + 40, cy + L + 40], -90 + a0 - 0.6, -90 + a0 + 0.6, fill=mix(NIGHT2, (90, 70, 130), 0.5 + 0.5 * (1 - j / 30)))
            d.pieslice([cx - L - 40, cy - L - 40, cx + L + 40, cy + L + 40], -90 + a1 - 0.6, -90 + a1 + 0.6, fill=mix(NIGHT2, (90, 70, 130), 0.5 + 0.5 * (1 - j / 30)))
        if wide > 0.4: label(d, ray(23.3 + 40 * wide + 6, L + 30), "?", 64, (200, 180, 240), "mm", "ExtraBold")
        if wide > 0.4: label(d, ray(23.3 - 40 * wide - 6, L + 30), "?", 64, (200, 180, 240), "mm", "ExtraBold")
    d.pieslice([cx - L - 40, cy - L - 40, cx + L + 40, cy + L + 40], -90 + 22.1, -90 + 24.5, fill=(90, 200, 120))
    for x in range(0, 9):
        y0 = cy - L - 40 + x * 40; d.line([(cx, y0), (cx, y0 + 20)], fill=GREY, width=3)
    swing = 23.3 + 1.2 * math.sin(el * 1.6) if wide < 0.3 else 23.3 + 26 * wide * math.sin(el * 1.1)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=SEA, outline=INK, width=3)
    for (ox, oy, rr) in ((-0.25, -0.2, 0.38), (0.35, 0.3, 0.28), (0.1, -0.55, 0.2)):
        d.ellipse([cx + ox * r - rr * r, cy + oy * r - rr * r, cx + ox * r + rr * r, cy + oy * r + rr * r], fill=GROUND)
    tip = ray(swing, L); bot = ray(swing + 180, L)
    d.line([bot, tip], fill=BALL, width=6); d.ellipse([tip[0] - 10, tip[1] - 10, tip[0] + 10, tip[1] + 10], fill=BALL)
    label(d, (cx + 170, 540), "today: 22.1°–24.5°", 34, (120, 220, 150), "lm", "Bold") if wide < 0.5 else None
    if wide >= 0.5: label(d, (cx, 470), "without the Moon: much wider", 36, (200, 180, 240), "mm", "Bold")
    label(d, (cx, 1330), "over millions of years · how far: still debated", 30, GREY)

DINO_PTS = [(0, 0), (30, -30), (90, -40), (150, -35), (190, -60), (210, -110), (225, -120), (240, -112), (232, -100),
            (215, -95), (205, -55), (200, -20), (185, 0), (175, 40), (160, 40), (160, 5), (80, 5), (75, 40), (60, 40),
            (60, 0), (20, 10), (-60, 20), (-80, 15)]
def sc_day(d, el, seglen):
    bg(d, TOP, BOT)
    def bar(y, hours, nm, col, u):
        full = 840; x0 = 120; w_ = full * hours / 24 * smooth(u)
        d.rounded_rectangle([x0, y, x0 + full, y + 70], radius=16, outline=(70, 80, 120), width=2)
        if w_ > 30: d.rounded_rectangle([x0, y, x0 + w_, y + 70], radius=16, fill=col)
        for h_ in range(0, 25, 6): d.line([(x0 + full * h_ / 24, y + 70), (x0 + full * h_ / 24, y + 84)], fill=GREY, width=2)
        label(d, (x0, y - 32), nm, 34, LIGHT, "lm", "Bold")
        hh = int(hours); mm = int(round((hours - hh) * 60))
        if u > 0.9: label(d, (x0 + full, y - 32), f"{hh} h {mm:02d} min" if mm else f"{hh} h", 34, col, "rm", "Bold")
    bar(920, 24.0, "a day today", SEA2, (el - 0.3) / 1.0)
    bar(1100, DINO, "70 million years ago", (120, 200, 120), (el - 3.0) / 1.0)
    if el > 3.3:
        s = 1.25; ox, oy = 620, 1425
        d.polygon([(ox + x * s, oy + y * s * 0.9 - 20) for x, y in DINO_PTS], fill=(120, 200, 120))
    # a slowing spinning Earth with the Moon's tidal "brake"
    cx, cy, r = 540, 630, 110
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=SEA, outline=INK, width=3)
    rot = el * 1.5
    for k in range(3):
        a = rot + k * 2.1; d.ellipse([cx + 0.55 * r * math.cos(a) - 30, cy + 0.3 * r * math.sin(a) - 30, cx + 0.55 * r * math.cos(a) + 30, cy + 0.3 * r * math.sin(a) + 30], fill=GROUND)
    d.arc([cx - r - 30, cy - r - 30, cx + r + 30, cy + r + 30], 200, 320, fill=LIGHT, width=5)
    a = math.radians(320); hx, hy = cx + (r + 30) * math.cos(a), cy + (r + 30) * math.sin(a)
    d.polygon([(hx + 14, hy + 4), (hx - 12, hy - 14), (hx - 4, hy + 18)], fill=LIGHT)
    gone = smooth((el - seglen + 3.0) / 0.8)
    moon(d, 220, 630, 48, 1 - gone); vanish_ring(d, 220, 630, 48, (el - seglen + 3.0) / 0.8)
    if gone > 0.5: moon(d, 220, 630, 48, ghost=True)
    label(d, (cx, 800), "the Moon's tides brake the spin" if gone < 0.5 else "the brake almost stops", 32, GREY)

def sc_eclipse(d, el, seglen):
    bg(d, TOP, BOT)
    cx, cy, R_ = 540, 860, 190
    for j in range(10, 0, -1):  # corona
        rr = R_ + j * 9; d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=mix(NIGHT2, (255, 240, 200), 0.09 * (11 - j)))
    d.ellipse([cx - R_, cy - R_, cx + R_, cy + R_], fill=SUN)
    cover = smooth((el - 0.5) / 2.0); gone = smooth((el - seglen + 3.2) / 0.6)
    mxp = lerp(cx - 2.4 * R_, cx, cover); mr = R_ * 0.985
    if gone < 1:
        bgc = mix(NIGHT1, NIGHT2, cy / H * 0.8)
        d.ellipse([mxp - mr, cy - mr, mxp + mr, cy + mr], fill=mix(SUN, (8, 10, 22), 1 - gone))
    vanish_ring(d, mxp, cy, mr, (el - seglen + 3.2) / 0.8)
    if gone > 0.5: moon(d, mxp, cy, mr, ghost=True)
    label(d, (cx, cy + R_ + 130), "total solar eclipse" if gone < 0.5 else "never again", 40, LIGHT if gone < 0.5 else BALL, "mm", "Bold")
    # to-scale ratio strip: Moon and Sun sizes and distances
    if el > 2.5:
        label(d, (cx, 1300), f"Sun: {WIDER:.0f}× wider · {FARTHER:.0f}× farther", 36, SUN, "mm", "Bold")
        label(d, (cx, 1360), "same size in our sky: 0.53° and 0.52°", 30, GREY)

def sc_outro(d):
    bg(d, 0, H)
    moon(d, 760, 640, 105, ghost=True)

def card(d, val, cmp_):
    d.rounded_rectangle([90, 1520, W - 90, 1760], radius=40, fill=(255, 255, 255))
    fs = 92 if len(val) < 14 else 76
    d.text((W / 2, 1600), val, font=font("ExtraBold", fs), fill=BALL, anchor="mm")
    d.text((W / 2, 1700), cmp_, font=font("SemiBold", 40 if len(cmp_) < 36 else 34), fill=INK, anchor="mm")

SCENES = {"pull": sc_pull, "tide": sc_tide, "night": sc_night, "wobble": sc_wobble, "tilt": sc_tilt, "day": sc_day, "eclipse": sc_eclipse}

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]; seglen = seg[1] - seg[0]
    im = Image.new("RGB", (W, H), NIGHT1); d = ImageDraw.Draw(im)
    if kind == "hook":
        sc_hook(d, el)
        for j, part in enumerate(["the Moon", "disappeared?"]):
            d.text((W / 2, 250 + j * 125), part, font=font("ExtraBold", 110), fill=LIGHT if j == 0 else BALL, anchor="mm")
    elif kind == "stage":
        bg(d, 0, TOP); bg(d, BOT, H)
        SCENES[STAGES[k][0]](d, el, seglen)
        d.text((W / 2, 235), STAGES[k][1], font=font("ExtraBold", 112 if len(STAGES[k][1]) < 13 else 96), fill=LIGHT, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=font("SemiBold", 46), fill=BALL, anchor="mm")
        if el > 1.3: card(d, STAGES[k][4], STAGES[k][5])
    else:
        sc_outro(d)
        d.text((W / 2, 250), "No Moon:", font=font("ExtraBold", 112), fill=LIGHT, anchor="mm")
        for j, part in enumerate([f"tides ⅓ · nights {LUX / 0.001:.0f}× darker", "a slower wobble · no eclipses"]):
            d.text((W / 2, 1000 + j * 80), part, font=font("Bold", 46), fill=LIGHT, anchor="mm")
        d.rounded_rectangle([90, 1520, W - 90, 1760], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 1640), "Which what if next?", font=font("ExtraBold", 70), fill=BALL, anchor="mm")
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=LIGHT, anchor="mm")
    d.text((W / 2, 1862), ASSUME, font=font("Medium", 28), fill=GREY, anchor="mm")
    im.save(f"{D}/f/{i:05d}.jpg", quality=90)

def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))

def srt(lines_at, path):
    def ts(x):
        ms = int(round(x * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    open(path, "w").write("\n".join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{txt}\n" for i, (a, b, txt) in enumerate(lines_at)))

if __name__ == "__main__":
    os.makedirs(f"{D}/f", exist_ok=True)
    if not os.environ.get("KEEP"): [os.remove(f"{D}/f/{f}") for f in os.listdir(f"{D}/f")]  # KEEP=1: only draw missing frames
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
        t += L + lead + (0.9 if key in ("hook", f"s{len(STAGES) - 1}") else 0.3)  # a beat to watch the Moon vanish
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan, total); sys.exit()
    todo = [(i, plan) for i in range(int(total * FPS)) if not os.path.exists(f"{D}/f/{i:05d}.jpg")]
    with Pool(4) as pool: list(pool.imap_unordered(frame, todo, chunksize=8))
    ins, flt = [], []
    for j, (p, at) in enumerate(voice):
        ins += ["-i", p]; flt.append(f"[{j}:a]adelay={int(at*1000)}|{int(at*1000)}[v{j}]")
    n = len(voice); ws = []
    SFX = "/home/user/ai-workflow/productions/blackbox/sfx/sfx_{}.mp3"
    fx = [("hit", 1.0, 0.45, 2.0)]                                              # the Moon vanishes in the hook
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        fx += [("wind", s_ + 0.1, 0.3, 1.3), ("chime", s_ + 1.3, 0.35, 1.4)]  # a whoosh for the new scene, a chime for the number
        key = STAGES[k][0]
        if key in ("pull", "wobble"): fx.append(("hit", s_ + (2.0 if key == "pull" else 2.5), 0.3, 1.5))  # the Moon goes
        if key == "day": fx.append(("hit", e - 3.0, 0.3, 1.5))
        if key == "eclipse": fx.append(("hit", e - 3.2, 0.5, 2.5))
        if key == "tide": fx.append(("wind", s_ + 2.0, 0.2, 3.0))              # surf
    for name, at, vol, ln in fx:
        ins += ["-i", SFX.format(name)]
        flt.append(f"[{n + len(ws)}:a]atrim=0:{ln},afade=t=out:st={ln - 0.3}:d=0.3,volume={vol},adelay={int(at*1000)}|{int(at*1000)}[w{len(ws)}]"); ws.append(1)
    ins += ["-i", f"{D}/music.mp3"]; mi = n + len(ws)
    flt.append(f"[{mi}:a]aloop=loop=-1:size=2e9,atrim=0:{total:.2f},volume=0.12,afade=t=out:st={total-1.5:.2f}:d=1.5[m]")
    flt.append("".join(f"[v{j}]" for j in range(n)) + "".join(f"[w{j}]" for j in range(len(ws))) + f"[m]amix=inputs={n + len(ws) + 1}:normalize=0,atrim=0:{total:.2f},loudnorm=I=-14:TP=-1.5[a]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", ";".join(flt), "-map", "[a]", f"{D}/audio.wav"], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{D}/f/%05d.jpg", "-i", f"{D}/audio.wav", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-shortest", f"{D}/whatif_moongone.mp4"], check=True)
    srt(subs, f"{D}/whatif_moongone.srt")
    print("total", round(total, 1))
