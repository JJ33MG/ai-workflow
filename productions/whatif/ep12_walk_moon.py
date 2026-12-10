"""What If 12 (10 Dec): "What if you could walk to the Moon?" A straight road, 384,400 km (the Moon's average distance,
NASA), walked at 5 km/h. Non-stop and 8 hours a day, the steps, the shoes, the extra food, laps of the equator, and
then the car, Apollo 11 and light. Every number computed two ways in physics_walk.py.
Values: NASA Moon fact sheet (384,400 km), WGS84 equator, SI speed of light, ACSM walking equation and the 2024 Adult
Compendium of Physical Activities (code 17190, 3.8 MET) for the energy, AAPSM/APMA 300-500 miles per pair of shoes,
NASA Apollo 11 timeline. The camera grows: one step, a pile of shoes, a life, the whole Earth, the Earth and the Moon
to scale; earlier answers stay as small chips under the title."""
import math, os, random, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from physics_walk import (D_KM, EQUATOR_KM, nonstop_years, daily_years, steps, around_equator, kcal, pairs, car_days,
                          light_s, KCAL_NET, YEAR_D)
D = "/tmp/claude-0/whatif12"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
def font(w, s): return ImageFont.truetype(F.format(w), s)
SKY1, SKY2, SPACE, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (14, 18, 40), (96, 170, 90), (20, 24, 40), (255, 90, 60)
LIGHT, GREY, MOON, ROAD, BEAM = (235, 240, 250), (90, 95, 110), (200, 200, 195), (70, 74, 84), (255, 230, 120)
VOICE = ("am_michael", 1.15)
GY, TOPY = 1400, 520                 # ground line and top of the scene

NY, DY, ST, EQ, KC, PR, CD, LS = (nonstop_years(), daily_years(), steps(), around_equator(), kcal(), pairs(), car_days(), light_s())
FOOD_Y = kcal() / 2000 / YEAR_D
# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip, space?
STAGES = [
    ("dist", "384,400 km", "to the Moon, on average",
     "It's three hundred and eighty-four thousand kilometres away. Thirty Earths would fit in the gap.",
     (("384,400 km", "Earth to Moon"), ("30", "Earths in a row")), "the gap, drawn to scale", "384,400 km", True),
    ("nonstop", f"{NY:.1f} years", "at 5 km/h, never stopping",
     "At walking pace, with no sleep and no breaks: eight point eight years. A baby born the day you leave would be almost nine.",
     (("5 km/h", "walking pace"), (f"{NY:.1f} yr", "non-stop")), "a newborn would be almost 9", f"{NY:.1f} yr non-stop", False),
    ("daily", f"{DY:.0f} years", "walking 8 hours a day",
     "Eight hours a day, like a job? Twenty-six years. Leave at twenty, arrive at forty-six.",
     (("40 km", "every day"), (f"{DY:.0f} yr", "to arrive")), "leave at 20, arrive at 46", f"{DY:.0f} yr at 8 h a day", False),
    ("steps", f"{int(ST / 1e6)} million", "steps of 75 cm",
     "That's five hundred and twelve million steps. At ten thousand a day: a hundred and forty years.",
     (("0.75 m", "one step"), (f"{int(ST / 1e6)} M", "steps")), f"10,000 a day → {ST / 1e4 / YEAR_D:.0f} years", f"{int(ST / 1e6)} M steps", False),
    ("shoes", f"{PR:.0f} pairs", "of shoes, 800 km each",
     "A pair of shoes lasts about eight hundred kilometres. You'd wear out four hundred and eighty pairs.",
     (("800 km", "per pair"), (f"{PR:.0f}", "pairs")), "a new pair every 20 days", f"{PR:.0f} pairs", False),
    ("food", f"{KC / 1e6:.0f} million", "extra kcal, for a 70 kg walker",
     "Your legs burn about fourteen million extra calories. Almost twenty years of food.",
     (("≈ 0.5", "kcal per kg per km"), (f"{KC / 1e6:.0f} M", "extra kcal")), f"≈ {FOOD_Y:.0f} years of 2,000 kcal days", f"{KC / 1e6:.0f} M kcal", False),
    ("equator", f"{EQ:.1f}×", "around the Earth's equator",
     "The same walk would take you around the equator nine point six times.",
     (("40,075 km", "the equator"), (f"{EQ:.1f}×", "around")), "9 laps, and a bit more", f"{EQ:.1f}× the equator", True),
    ("car", f"{CD:.0f} days", "by car at 100 km/h, non-stop",
     "By car, at a hundred kilometres an hour? A hundred and sixty days. Apollo eleven took three.",
     ((f"{NY:.1f} yr", "on foot"), (f"{CD:.0f} days", "by car")), "Apollo 11: about 3 days", f"{CD:.0f} days by car", True),
    ("light", f"{LS:.2f} s", "for light",
     "And light? One point two eight seconds. You always see the Moon as it was, a second ago.",
     ((f"{NY:.1f} yr", "on foot"), (f"{LS:.2f} s", "light")), "the Moon you see is 1.3 s old", None, True),
]
HOOK = "What if you could walk to the Moon?"
OUTRO = "A straight road, the average distance, and no trouble with gravity or air. Which what if next?"
ASSUME = "straight road · no gravity or air problems · average distance · 70 kg walker"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
STARS = [(random.Random(i).randrange(W), random.Random(i + 500).randrange(0, H), random.Random(i + 77).choice((1, 2, 2, 3)), random.Random(i + 9).randrange(120, 230)) for i in range(200)]

def bg(d, space):
    if space:
        d.rectangle([0, 0, W, H], fill=SPACE)
        for x, y, s_, c in STARS: d.ellipse([x - s_ / 2, y - s_ / 2, x + s_ / 2, y + s_ / 2], fill=(c, c, min(255, c + 20)))
        return LIGHT
    for y in range(0, H, 4):
        a = y / H; d.rectangle([0, y, W, y + 4], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
    return INK

def walker(d, x, yfeet, hp, ph, col=INK, head=BALL):
    """A stick walker; ph is the stride phase in radians (legs and arms swing)."""
    w = max(3, hp / 26); hr = hp * 0.1; neck = yfeet - hp + 2 * hr; hip = yfeet - hp * 0.47
    sw = math.sin(ph) * hp * 0.14; lift = abs(math.cos(ph)) * hp * 0.02
    d.line([(x, neck), (x, hip)], fill=col, width=int(w * 1.3))
    d.line([(x, hip), (x + sw, yfeet - lift)], fill=col, width=int(w)); d.line([(x, hip), (x - sw, yfeet)], fill=col, width=int(w))
    sh = neck + hp * 0.06
    d.line([(x, sh), (x - sw * 0.8, sh + hp * 0.26)], fill=col, width=int(w)); d.line([(x, sh), (x + sw * 0.8, sh + hp * 0.26)], fill=col, width=int(w))
    d.ellipse([x - hr, neck - 2 * hr, x + hr, neck], fill=head, outline=col, width=max(1, int(w / 2)))

def earth(d, cx, cy, r):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(60, 120, 210), outline=(150, 190, 255), width=max(1, int(r / 40)))
    for (ox, oy, sr) in ((-0.3, -0.35, 0.28), (0.25, 0.1, 0.33), (-0.2, 0.45, 0.18)):
        d.ellipse([cx + ox * r - sr * r, cy + oy * r - sr * r * 0.7, cx + ox * r + sr * r, cy + oy * r + sr * r * 0.7], fill=GROUND)

def moon(d, cx, cy, r):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=MOON)
    for (ox, oy, sr) in ((-0.35, -0.2, 0.2), (0.3, 0.25, 0.16), (0.1, -0.45, 0.1), (-0.15, 0.45, 0.12)):
        d.ellipse([cx + ox * r - sr * r, cy + oy * r - sr * r, cx + ox * r + sr * r, cy + oy * r + sr * r], fill=(165, 165, 160))

# Earth and Moon to scale: centre to centre 384,400 km over SPAN pixels, Earth at the bottom
EY, MY = 1390, 560; SPAN = EY - MY; KPX = SPAN / D_KM
def to_scale(d, txt, labels=True):
    re_, rm = 6371 * KPX, 1737.4 * KPX
    d.line([(W / 2, EY), (W / 2, MY)], fill=(80, 86, 110), width=2)
    earth(d, W / 2, EY, re_); moon(d, W / 2, MY, rm)
    if labels:
        d.ellipse([W / 2 - 22, MY - 22, W / 2 + 22, MY + 22], outline=(170, 175, 190), width=2)
        d.text((W / 2 + 40, MY), "Moon", font=font("Bold", 38), fill=txt, anchor="lm")
        d.text((W / 2 + 40, EY), "Earth", font=font("Bold", 38), fill=txt, anchor="lm")
    return re_

def road_scene(d, txt, el):
    """Hook and outro: a road from the curve of the Earth up to a (not to scale) Moon."""
    moon(d, W / 2, 760, 170)
    d.ellipse([-700, 1380, W + 700, 3400], fill=GROUND)
    d.polygon([(W / 2 - 230, 1560), (W / 2 + 230, 1560), (W / 2 + 6, 930), (W / 2 - 6, 930)], fill=ROAD)
    for j in range(14):  # dashes moving up the road, smaller far away
        u = ((j + el * 1.2) % 14) / 14; y = 1560 - 630 * (1 - (1 - u) ** 1.6); ww = 6 * (1 - u) + 1
        d.line([(W / 2, y), (W / 2, y - 28 * (1 - u) - 3)], fill=(245, 240, 200), width=max(1, int(ww)))
    walker(d, W / 2 - 60, 1540, 120, el * 7)

def chips(d, k, txt):
    items = [STAGES[j][6] for j in range(k) if STAGES[j][6]][-3:]
    if items: d.text((W / 2, 405), "  ·  ".join(items), font=font("SemiBold", 28), fill=GREY if txt == INK else (170, 180, 210), anchor="mm")

def card(d, k):
    (a, la), (b, lb) = STAGES[k][4]
    d.rounded_rectangle([90, 1500, W - 90, 1745], radius=40, fill=(255, 255, 255))
    for x, val, lab, col in ((W / 2 - 215, a, la, INK), (W / 2 + 215, b, lb, BALL)):
        d.text((x, 1560), val, font=font("ExtraBold", 62), fill=col, anchor="mm")
        d.text((x, 1616), lab, font=font("SemiBold", 30), fill=GREY, anchor="mm")
    d.text((W / 2, 1693), STAGES[k][5], font=font("SemiBold", 42), fill=INK, anchor="mm")

def shoe(d, x, y, s, col):
    d.rounded_rectangle([x, y + s * 0.35, x + s * 1.6, y + s * 0.8], radius=int(s * 0.2), fill=col)
    d.rounded_rectangle([x, y, x + s * 0.7, y + s * 0.6], radius=int(s * 0.2), fill=col)
    d.line([(x, y + s * 0.8), (x + s * 1.6, y + s * 0.8)], fill=LIGHT, width=max(1, int(s / 8)))

def scene(d, k, el, txt):
    key = STAGES[k][0]
    u = smooth((el - 0.5) / 2.5)
    if key == "dist":
        re_ = to_scale(d, txt)
        n = int(30 * u + 0.999) if u > 0 else 0
        for j in range(min(n, 30)):
            y = EY - j * 2 * re_
            if y - re_ < MY - 4: break
            earth(d, W / 2, y, re_)
        d.text((W / 2 - 50, (EY + MY) / 2), f"{min(n, 30)} Earths", font=font("ExtraBold", 54), fill=BALL, anchor="rm")
        return
    if key in ("nonstop", "daily"):
        d.rectangle([0, GY, W, H], fill=GROUND); d.rectangle([0, GY - 6, W, GY + 70], fill=ROAD)
        for j in range(8):
            x = (j * 160 - el * 220) % (W + 160) - 80; d.line([(x, GY + 32), (x + 70, GY + 32)], fill=(245, 240, 200), width=6)
        walker(d, 300, GY + 10, 330, el * 6.5)
        if key == "nonstop":   # nine year-blocks filling up
            for j in range(9):
                x0 = 75 + j * 105; fill = min(1, max(0, NY * u - j))
                d.rounded_rectangle([x0, 640, x0 + 90, 760], radius=14, outline=INK, width=3, fill=(255, 255, 255))
                if fill > 0: d.rounded_rectangle([x0, 640, x0 + 90 * fill, 760], radius=14, fill=BALL)
                d.text((x0 + 45, 790), f"yr {j + 1}", font=font("SemiBold", 28), fill=INK, anchor="mm")
            d.text((W / 2, 880), f"{NY * u:.1f} years", font=font("ExtraBold", 72), fill=INK, anchor="mm")
            # a baby growing up as you walk
            age = NY * u; hp = 60 + 110 * min(1, age / 9)
            walker(d, 820, GY + 10, hp, 0, col=(60, 70, 110), head=(255, 200, 160))
            d.text((820, GY - hp - 30), f"age {age:.1f}", font=font("Bold", 34), fill=INK, anchor="mb")
        else:                  # a life line from 0 to 80, the walk from 20 to 46
            x0, x1, y = 80, W - 80, 700; s = (x1 - x0) / 80
            d.rounded_rectangle([x0, y, x1, y + 50], radius=25, fill=(255, 255, 255), outline=INK, width=3)
            d.rounded_rectangle([x0 + 20 * s, y, x0 + (20 + DY * u) * s, y + 50], radius=25, fill=BALL)
            for a in (0, 20, 46, 80):
                d.line([(x0 + a * s, y + 55), (x0 + a * s, y + 75)], fill=INK, width=3)
                d.text((x0 + a * s, y + 105), str(a), font=font("Bold", 36), fill=BALL if a in (20, 46) else INK, anchor="mm")
            d.text((W / 2, y - 50), "your age", font=font("SemiBold", 36), fill=INK, anchor="mm")
            d.text((W / 2, 900), f"{20 + DY * u:.0f} years old", font=font("ExtraBold", 72), fill=INK, anchor="mm")
            sx = 900; sy = 1120 - 200 * math.sin(math.pi * ((el * 0.6) % 1))  # a sun rising and setting: days going by
            d.ellipse([sx - 50, sy - 50, sx + 50, sy + 50], fill=(255, 210, 80))
        return
    if key == "steps":       # close-up: footprints going up the road
        d.rectangle([0, TOPY, W, GY + 60], fill=ROAD)
        n = int(el * 2.2)
        for j in range(min(n, 9)):
            x = W / 2 + (-70 if j % 2 == 0 else 70); y = GY - 40 - j * 95
            d.ellipse([x - 32, y - 55, x + 32, y + 30], fill=(235, 235, 225))
            for t in range(5): d.ellipse([x - 30 + t * 13, y - 82, x - 18 + t * 13, y - 66], fill=(235, 235, 225))
        if n >= 3:  # one stride measured
            y0, y1 = GY - 40, GY - 40 - 2 * 95
            d.line([(170, y0), (170, y1)], fill=BALL, width=5)
            for yy in (y0, y1): d.line([(150, yy), (190, yy)], fill=BALL, width=5)
            d.text((200, (y0 + y1) / 2), "2 steps\n1.5 m", font=font("Bold", 36), fill=BALL, anchor="lm")
        d.text((W - 60, TOPY + 70), f"{int(ST * u / 1e6):,} million", font=font("ExtraBold", 60), fill=LIGHT, anchor="rm")
        return
    if key == "shoes":
        d.rectangle([0, GY, W, H], fill=GROUND)
        n = int(PR * u); cols = 24; s = 22
        for j in range(n):
            r_, c_ = divmod(j, cols); x = 40 + c_ * 42; y = GY - 40 - r_ * 33
            shoe(d, x, y, s, BALL if j == n - 1 else (60, 66, 90))
        d.text((W / 2, TOPY + 40), f"{n} pairs", font=font("ExtraBold", 60), fill=INK, anchor="mm")
        return
    if key == "food":
        d.rectangle([0, GY, W, H], fill=GROUND)
        walker(d, 170, GY, 380, 0)
        d.text((170, GY - 420), "70 kg", font=font("Bold", 38), fill=INK, anchor="mm")
        n = int(round(FOOD_Y)); shown = int(n * u + 0.999) if u > 0 else 0
        for j in range(min(shown, n)):
            r_, c_ = divmod(j, 4); x = 430 + c_ * 150; y = 660 + r_ * 145
            d.ellipse([x - 58, y - 58, x + 58, y + 58], fill=(255, 255, 255), outline=INK, width=3)
            d.ellipse([x - 38, y - 38, x + 38, y + 38], outline=(200, 200, 205), width=3)
            d.ellipse([x - 22, y - 18, x + 14, y + 12], fill=BALL); d.ellipse([x - 4, y - 4, x + 26, y + 22], fill=GROUND)
        d.text((655, 610 - 25), "1 plate = 1 year of food", font=font("SemiBold", 32), fill=INK, anchor="mm")
        return
    if key == "equator":
        cx, cy, r = W / 2, 960, 300
        earth(d, cx, cy, r)
        laps = EQ * u; full = int(laps)
        for j in range(full):
            rr = r + 14 + j * 9; d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=BALL, width=5)
        rr = r + 14 + full * 9; ang = 360 * (laps - full)
        if ang > 1: d.arc([cx - rr, cy - rr, cx + rr, cy + rr], -90, -90 + ang, fill=BALL, width=5)
        px, py = cx + rr * math.cos(math.radians(-90 + ang)), cy + rr * math.sin(math.radians(-90 + ang))
        d.ellipse([px - 12, py - 12, px + 12, py + 12], fill=LIGHT)
        d.text((cx, cy), f"lap {laps:.1f}", font=font("ExtraBold", 72), fill=LIGHT, anchor="mm")
        return
    if key == "car":           # time bars: walking, car, Apollo 11 (log scale would hide it; linear in days, two panels)
        rows = [("on foot", NY * YEAR_D, f"{NY:.1f} years", INK), ("by car", CD, f"{CD:.0f} days", BALL), ("Apollo 11", 3.16, "3 days", BEAM)]
        x0, x1 = 80, W - 80; s = (x1 - x0) / rows[0][1]
        for j, (lab, days, txt2, col) in enumerate(rows):
            y = 640 + j * 230; uu = smooth((el - 0.4 - j * 0.9) / 1.0)
            d.text((x0, y), lab, font=font("Bold", 44), fill=txt, anchor="ls")
            ww = max(10, days * s) * uu
            if uu > 0: d.rounded_rectangle([x0, y + 20, x0 + ww, y + 90], radius=16, fill=col if col != INK else LIGHT)
            if uu >= 1: d.text((x0 + ww + 20 if ww < 600 else x1, y + 55), txt2, font=font("ExtraBold", 48), fill=txt if ww < 600 else INK, anchor="lm" if ww < 600 else "rm")
        d.text((W / 2, 1360), "bars to scale, in days", font=font("SemiBold", 30), fill=(170, 180, 210), anchor="mm")
        return
    if key == "light":
        to_scale(d, txt)
        t = max(0, el - 0.8) % (LS + 1.2); p = min(1, t / LS)
        if el > 0.8:
            y = EY - p * SPAN
            d.line([(W / 2, EY), (W / 2, y)], fill=BEAM, width=8)
            d.ellipse([W / 2 - 16, y - 16, W / 2 + 16, y + 16], fill=(255, 250, 220))
            d.text((W / 2 - 50, (EY + MY) / 2), f"{min(t, LS):.2f} s", font=font("ExtraBold", 72), fill=BEAM, anchor="rm")
        return

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    if kind == "hook":
        txt = bg(d, True); road_scene(d, txt, el)
        for j, part in enumerate(["you could walk", "to the Moon?"]):
            d.text((W / 2, 260 + j * 120), part, font=font("ExtraBold", 104), fill=LIGHT if j != 1 else BALL, anchor="mm")
    elif kind == "stage":
        txt = bg(d, STAGES[k][7]); scene(d, k, el, txt)
        d.text((W / 2, 235), STAGES[k][1], font=font("ExtraBold", 112), fill=txt, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=font("SemiBold", 46), fill=BALL, anchor="mm")
        chips(d, k, txt)
        if el > 1.2: card(d, k)
    else:
        txt = bg(d, True); road_scene(d, txt, el)
        for j, part in enumerate([f"On foot: {NY:.1f} years", f"Light: {LS:.2f} s", "Which what if next?"]):
            d.text((W / 2, 235 + j * 115), part, font=font("ExtraBold", 80 if j != 1 else 100), fill=BALL if j == 1 else txt, anchor="mm")
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=txt, anchor="mm")
    bgc = im.getpixel((W // 2, 1855)); lum = 0.3 * bgc[0] + 0.59 * bgc[1] + 0.11 * bgc[2]
    d.text((W / 2, 1855), ASSUME, font=font("Medium", 28), fill=(30, 40, 30) if lum > 120 else (225, 228, 235), anchor="mm")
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
        t += L + lead + (0.9 if key == f"s{len(STAGES) - 1}" else 0.35)  # time to watch the light arrive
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
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        fx = [("wind", s_ + 0.3, 0.3, 1.2), ("chime", s_ + 1.2, 0.35, 1.4)]  # a whoosh as the scene changes, a chime for the numbers
        if STAGES[k][0] == "shoes": fx.append(("hit", s_ + 2.8, 0.3, 1.5))     # the pile of shoes lands
        if STAGES[k][0] == "light": fx.append(("chime", s_ + 0.8 + LS, 0.45, 1.6))  # the light reaches the Moon
        for name, at, vol, ln in fx:
            ins += ["-i", SFX.format(name)]
            flt.append(f"[{n + len(ws)}:a]atrim=0:{ln},afade=t=out:st={ln - 0.3}:d=0.3,volume={vol},adelay={int(at*1000)}|{int(at*1000)}[w{len(ws)}]"); ws.append(1)
    ins += ["-i", f"{D}/music.mp3"]; mi = n + len(ws)
    flt.append(f"[{mi}:a]aloop=loop=-1:size=2e9,atrim=0:{total:.2f},volume=0.12,afade=t=out:st={total-1.5:.2f}:d=1.5[m]")
    flt.append("".join(f"[v{j}]" for j in range(n)) + "".join(f"[w{j}]" for j in range(len(ws))) + f"[m]amix=inputs={n + len(ws) + 1}:normalize=0,atrim=0:{total:.2f},loudnorm=I=-14:TP=-1.5[a]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", ";".join(flt), "-map", "[a]", f"{D}/audio.wav"], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{D}/f/%05d.jpg", "-i", f"{D}/audio.wav", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-shortest", f"{D}/whatif_walk.mp4"], check=True)
    srt(subs, f"{D}/whatif_walk.srt")
    print("total", round(total, 1))
