"""What If 36 (18 Dec): "What if you counted to one billion out loud?" Big numbers take longer to say: every number's English
words, syllable by syllable (CMU Pronouncing Dictionary), at 6.19 syllables a second (English read aloud, Pellegrino,
Coupe & Marsico 2011), no breaks. To 100: 283 syllables, 46 s, shorter than this Short. To 1,000: 15 min. To a million:
13.2 million syllables, 24.7 days non-stop. Big numbers are long: 777,777,777 is 31 syllables, 5 s for one number; the
average below a billion is 20.8. To a billion: 20,796,000,003 syllables, 106.5 years non-stop (1,000x the numbers of a
million, 1,576x the time). With 8 hours of sleep a night: 160 years, older than anyone has ever lived (122, Guinness). As
a full-time job (OPM 2,087 h a year): 447 years, start in 1579 to finish in 2026. The twist: a whole life (73.3 years,
UN), never sleeping, reaches only 696 million, and the number you never get to say, "one billion", is three syllables.
Every number two ways in physics_count.py (every number said one by one | the group formula).
The camera grows: time bars to scale from seconds to centuries, earlier answers shrinking to slivers; you (the red ball)
count in a speech bubble at the bottom; earlier answers stay as small chips under the title."""
import math, os, random, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from mix import render, AUDIO_ONLY  # the shared sound mix (12 Dec: no beeps, voice on top)
from physics_count import (RATE, LIFE, WORK_H_YEAR, SLEEP_H, YEAR_S, N, words, syl, total_formula, secs)

D = "/tmp/claude-0/whatif36"; W, H_PX, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
SKY1, SKY2, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60)
GREY, LIGHT, BLUE = (90, 95, 110), (250, 250, 252), (40, 110, 230)
BAR_BG, BAR_REF = (255, 255, 255), (120, 130, 150)
VOICE = ("am_michael", 1.15)
GY, TOP = 1290, 480                     # ground line and the top of the drawing area
DAY, YEAR = 86400.0, YEAR_S

# the numbers (all from physics_count.py; the tests there check them two ways)
T100, T1K, T1M, T1B = (total_formula(10 ** k) for k in (2, 3, 6, 9))
S100, S1K, S1M, S1B = (secs(x) for x in (T100, T1K, T1M, T1B))
SLEEPY = S1B / ((24 - SLEEP_H) / 24)              # counting 16 h a day
JOB_Y = S1B / 3600 / WORK_H_YEAR                  # full-time job, years
START = round(2026 - JOB_Y)
LIFE_REACH = 696_375_677                          # physics_count.py: a 73.3-year life non-stop, one by one (group formula 696,364,524)
OLDEST = 122.45                                   # Jeanne Calment, 122 years 164 days (Guinness World Records)
AVG = (T1B - 3) / (N - 1)
SHORT = 60.0                                      # "this Short": about a minute
HALF = 45 * 60                                    # a football half (IFAB Laws of the Game)
def yrs(s): return s / YEAR

# key, big label, small label, narration, ((value, label), (value, label)), comparison, chip
STAGES = [
    ("hundred", f"{S100:.0f} s", "to one hundred",
     "Counting to one hundred takes forty-six seconds. Shorter than this video.",
     ((f"{T100}", "syllables"), (f"{S100:.0f} s", f"at {RATE} a second")), "shorter than this Short", f"100: {S100:.0f} s"),
    ("thousand", f"{S1K / 60:.0f} min", "to one thousand",
     "To a thousand: fifteen minutes. A third of a football half.",
     ((f"{T1K:,}", "syllables"), (f"{S1K / 60:.0f} min", "1 → 1,000")), "a football half: 45 min", f"1,000: {S1K / 60:.0f} min"),
    ("million", f"{S1M / DAY:.0f} days", "to one million",
     "To a million: twenty-five days. No sleep, no breaks.",
     ((f"{T1M / 1e6:.1f} million", "syllables"), (f"{S1M / DAY:.1f} days", "1 → 1 million")), "almost a month without sleep", f"1 million: {S1M / DAY:.0f} days"),
    ("long", f"{syl(777_777_777)} syllables", "for one single number",
     "But big numbers are long. Seven hundred seventy-seven million, seven hundred seventy-seven thousand, seven hundred seventy-seven. Five seconds!",
     (("3", "“one million”"), (f"{syl(777_777_777)}", "777,777,777")), f"average below a billion: {AVG:.1f} syllables", None),
    ("billion", f"{yrs(S1B):.0f} years", "to one billion, non-stop",
     "So counting to a billion, never stopping, takes a hundred and six years.",
     ((f"{T1B / 1e9:.1f} billion", "syllables"), (f"{yrs(S1B):.1f} years", "non-stop")), f"1,000× the numbers, {T1B / T1M:,.0f}× the time", f"1 billion: {yrs(S1B):.0f} years"),
    ("sleep", f"{yrs(SLEEPY):.0f} years", "sleeping 8 hours a night",
     "Sleep eight hours a night, and it's a hundred and sixty years. Nobody has ever lived that long.",
     ((f"{24 - SLEEP_H:.0f} h", "of counting a day"), (f"{yrs(SLEEPY):.0f} years", "to one billion")), f"oldest person ever: {OLDEST:.0f} years", f"with sleep: {yrs(SLEEPY):.0f} years"),
    ("job", f"{JOB_Y:.0f} years", "as a full-time job",
     "Make it your full-time job: four hundred forty-seven years. You'd have to start in fifteen seventy-nine.",
     ((f"{WORK_H_YEAR:,.0f} h", "a work year (OPM)"), (f"{JOB_Y:.0f} years", "full time")), f"start in {START}, finish in 2026", f"as a job: {JOB_Y:.0f} years"),
    ("life", f"{LIFE_REACH / 1e6:.0f} million", "a whole life of counting",
     "Count your whole life, never sleeping, and you only reach six hundred ninety-six million. And the number you never get to say is the shortest of all: one billion.",
     ((f"{LIFE_REACH / 1e6:.0f} million", f"a {LIFE:.0f}-year life, non-stop"), ("3", "syllables: “one billion”")), f"you get {LIFE_REACH / N:.0%} of the way", None),
]
HOOK = "What if you counted to one billion out loud?"
OUTRO = "Assumptions: American English, six point one nine syllables a second, and no breaks between numbers. Which what if next?"
ASSUME = f"thought experiment · American English, no “and” · {RATE} syllables/s · no breaks between numbers"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp(a, b, u): return a + (b - a) * u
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
def person(d, x, y, s=1.0, col=INK, head=None, talk=0.0):
    """A stick figure standing on y, 176*s px tall; head=BALL draws the red ball (you) as the head; talk opens a mouth."""
    w = lambda k: max(1, int(k * s))
    if head: ball(d, x, y - 150 * s, 26 * s)
    else: dot(d, x, y - 150 * s, 26 * s, col)
    if talk > 0: d.ellipse([x + 8 * s, y - 146 * s, x + 20 * s, y - (146 - 10 * talk) * s], fill=INK)
    d.line([(x, y - 124 * s), (x, y - 50 * s)], fill=col, width=w(10))
    d.line([(x, y - 50 * s), (x - 26 * s, y)], fill=col, width=w(10)); d.line([(x, y - 50 * s), (x + 26 * s, y)], fill=col, width=w(10))
    d.line([(x, y - 110 * s), (x - 38 * s, y - 70 * s)], fill=col, width=w(9)); d.line([(x, y - 110 * s), (x + 38 * s, y - 70 * s)], fill=col, width=w(9))

def wrap(d, txt, wt, size, maxw):
    lines, cur = [], ""
    for w_ in txt.split():
        t = (cur + " " + w_).strip()
        if d.textlength(t, font=font(wt, size)) <= maxw: cur = t
        else: lines.append(cur); cur = w_
    return lines + ([cur] if cur else [])

def counting(d, n, el, x=170, y=GY, s=1.35):
    """You, counting: the red-ball figure on the ground and a speech bubble with the number in words and digits."""
    ground(d)
    person(d, x, y, s, head=BALL, talk=abs(math.sin(el * 9)))
    bx0, bx1, by1 = 300, W - 50, y - 40
    txt = words(n)
    size = 38
    while True:
        lines = wrap(d, txt, "Bold", size, bx1 - bx0 - 50)
        if len(lines) <= 4 or size <= 26: break
        size -= 2
    h = 70 + len(lines) * size * 1.25
    by0 = by1 - h
    d.rounded_rectangle([bx0, by0, bx1, by1], radius=30, fill=(255, 255, 255), outline=INK, width=3)
    d.polygon([(bx0 + 4, by1 - 60), (bx0 + 4, by1 - 25), (bx0 - 60, by1 - 10)], fill=(255, 255, 255))
    d.line([(bx0, by1 - 60), (bx0 - 60, by1 - 10), (bx0, by1 - 25)], fill=INK, width=3)
    d.text((bx0 + 25, by0 + 30), f"{n:,}", font=font("ExtraBold", 30), fill=BALL, anchor="lm")
    d.text((bx1 - 25, by0 + 30), f"{syl(n)} syllables", font=font("SemiBold", 26), fill=GREY, anchor="rm")
    for j, ln in enumerate(lines): d.text((bx0 + 25, by0 + 62 + j * size * 1.25), ln, font=font("Bold", size), fill=INK, anchor="lt")
    return by0

def nice_time(s):
    if s < 120: return f"{s:.0f} s"
    if s < 2 * 3600: return f"{s / 60:.0f} min"
    if s < 3 * DAY: return f"{s / 3600:.0f} h"
    if s < 2 * YEAR: return f"{s / DAY:.1f} days" if s < 100 * DAY else f"{s / DAY:.0f} days"
    return f"{s / YEAR:.1f} years" if s < 200 * YEAR else f"{s / YEAR:.0f} years"

def bars(d, items, vmax, unit, step, el, y0=560, gap=120, x0=80, x1=1000):
    """Horizontal bars to scale (value in seconds): (label, value, colour, shown text). The newest grows in."""
    L = x1 - x0
    for j, (lab, v, col, txt) in enumerate(items):
        y = y0 + j * gap
        u = smooth((el - 0.3 - 0.5 * j) / 1.4) if j == len(items) - 1 else 1.0
        w = max(3, L * min(1, v / vmax) * u)
        d.text((x0, y - 32), lab, font=fit(d, lab, "SemiBold", 32, L), fill=INK, anchor="lm")
        d.rounded_rectangle([x0, y, x1, y + 46], radius=12, fill=None, outline=(170, 185, 210), width=2)
        d.rounded_rectangle([x0, y, x0 + w, y + 46], radius=12, fill=col)
        if u > 0.95:
            t = txt or nice_time(v)
            tw = d.textlength(t, font=font("ExtraBold", 32))
            if x0 + w + 16 + tw < x1 - 4: d.text((x0 + w + 16, y + 23), t, font=font("ExtraBold", 32), fill=col if col != BAR_REF else INK, anchor="lm")
            else: d.text((x0 + w - 16, y + 23), t, font=font("ExtraBold", 32), fill=(255, 255, 255), anchor="rm")
    ya = y0 + len(items) * gap - 20                    # the scale underneath
    d.line([(x0, ya), (x1, ya)], fill=INK, width=3)
    k = 0
    while k * step <= vmax * 1.0001:
        xx = x0 + L * k * step / vmax
        d.line([(xx, ya - 8), (xx, ya + 8)], fill=INK, width=3)
        if k % max(1, round(vmax / step / 5)) == 0: d.text((xx, ya + 28), f"{k * step / unit[0]:g}{unit[1]}", font=font("SemiBold", 24), fill=INK, anchor="mm")
        k += 1

def scene(d, k, el):
    key = STAGES[k][0]
    if key == "hundred":
        n = min(100, max(1, int(100 * smooth(el / 4.0))))
        counting(d, n, el)
        bars(d, [("this Short", SHORT, BAR_REF, "≈ 1 min"), ("counting 1 → 100", S100, BALL, None)], 60, (1, " s"), 10, el)
    elif key == "thousand":
        counting(d, max(101, int(1000 * smooth(el / 3.6))), el)
        bars(d, [("1 → 100", S100, BAR_REF, None), ("a football half", HALF, BAR_REF, "45 min"), ("1 → 1,000", S1K, BALL, None)],
             HALF, (60, " min"), 300, el, y0=550, gap=112)
    elif key == "million":
        counting(d, max(1001, int(1e6 * smooth(el / 3.6))), el)
        bars(d, [("1 → 1,000", S1K, BAR_REF, None), ("a month", 30 * DAY, BAR_REF, "30 days"), ("1 → 1 million", S1M, BALL, None)],
             30 * DAY, (DAY, " d"), 5 * DAY, el, y0=550, gap=112)
    elif key == "long":
        counting(d, 777_777_777, el)
        rows = [("“seven”", syl(7)), ("“one million”", syl(10 ** 6)), ("an average number below a billion", AVG), ("777,777,777", syl(777_777_777))]
        for j, (lab, n) in enumerate(rows):
            y = 545 + j * 92
            u = smooth((el - 0.2 - 0.5 * j) / 1.0)
            d.text((80, y), lab, font=fit(d, lab, "SemiBold", 30, 700), fill=INK, anchor="lm")
            d.text((1000, y), f"{n:.1f}" if n != int(n) else f"{n:.0f}", font=font("ExtraBold", 32), fill=BALL if j == 3 else INK, anchor="rm")
            shown = n * u
            for b in range(math.ceil(n)):
                if b >= shown: break
                r = 12; x = 92 + b * 29
                frac = min(1, n - b)
                if frac < 1: d.pieslice([x - r, y + 42 - r, x + r, y + 42 + r], 90, 90 + 360 * frac, fill=BALL if j == 3 else BLUE)
                else: dot(d, x, y + 42, r, BALL if j == 3 else BLUE)
    elif key == "billion":
        counting(d, max(10 ** 6, int(1e9 * smooth(el / 3.8))), el)
        bars(d, [("1 → 1 million", S1M, BAR_REF, None), ("a human life (UN)", LIFE * YEAR, BAR_REF, f"{LIFE} years"),
                 ("1 → 1 billion, non-stop", S1B, BALL, None)], 120 * YEAR, (YEAR, " y"), 20 * YEAR, el, y0=550, gap=112)
    elif key == "sleep":
        counting(d, min(N, int(1e9 * smooth(el / 4.5))) or 1, el)
        bars(d, [("non-stop", S1B, BAR_REF, None), ("oldest person ever", OLDEST * YEAR, BAR_REF, f"{OLDEST:.0f} years"),
                 ("with 8 hours of sleep a night", SLEEPY, BALL, None)], 160 * YEAR, (YEAR, " y"), 20 * YEAR, el, y0=550, gap=112)
    elif key == "job":
        counting(d, max(1, int(1e9 * smooth(el / 4.5))), el)
        x0, x1, y = 80, 1000, 800
        X = lambda yr: x0 + (yr - START) / (2026 - START) * (x1 - x0)
        u = smooth((el - 0.3) / 3.0)
        d.rounded_rectangle([x0, y - 22, x1, y + 22], radius=12, fill=(255, 255, 255), outline=(170, 185, 210), width=2)
        d.rounded_rectangle([x0, y - 22, max(x0 + 6, x0 + (x1 - x0) * u), y + 22], radius=12, fill=BALL)
        for j, (yr, name) in enumerate(((1620, "Mayflower"), (1776, "USA founded"), (1903, "first flight"), (1969, "Moon landing"))):
            xx = X(yr); up = j % 2 == 0
            d.line([(xx, y - 22), (xx, y - 58)], fill=INK, width=3) if up else d.line([(xx, y + 22), (xx, y + 58)], fill=INK, width=3)
            ty = y - 100 if up else y + 100
            tag(d, xx, ty - 18, name, INK, 26, "mm"); label(d, xx, ty + 20, str(yr), GREY, 26, "mm", "SemiBold")
        tag(d, x0 + 70, y - 190, f"start {START}", BALL, 36, "mm")
        tag(d, x1 - 80, y - 190, "done 2026", BALL, 36, "mm")
        label(d, (x0 + x1) / 2, 545, f"40 hours a week · {WORK_H_YEAR:,.0f} hours a year", INK, 32, "mm", "SemiBold")
    elif key == "life":
        x0, x1, y = 80, 1000, 720
        u = smooth((el - 0.3) / 3.0)
        n = max(1, int(LIFE_REACH * u))
        counting(d, n, el)
        f = LIFE_REACH / N
        d.rounded_rectangle([x0, y - 30, x1, y + 30], radius=14, fill=(255, 255, 255), outline=(170, 185, 210), width=2)
        d.rounded_rectangle([x0, y - 30, x0 + max(6, (x1 - x0) * f * u), y + 30], radius=14, fill=BALL)
        label(d, x0, y + 60, "0", INK, 30, "lm"); label(d, x1, y + 60, "1,000,000,000", INK, 30, "rm")
        if u > 0.95:
            xx = x0 + (x1 - x0) * f
            d.line([(xx, y + 30), (xx, y + 80)], fill=BALL, width=4)
            tag(d, xx, y + 110, f"{LIFE_REACH / 1e6:.0f} million: your whole life", BALL, 32, "mm")
            label(d, (x0 + x1) / 2, y + 170, f"{LIFE:.0f} years, never sleeping", INK, 30, "mm", "SemiBold")
        if el > 4.5:
            tag(d, x1 - 10, y - 100, "never reached: “one billion”", INK, 32, "rm")
            d.line([(x1 - 6, y - 76), (x1 - 6, y - 34)], fill=INK, width=4)

def hook_scene(d, el):
    n = max(1, int(10 ** (9 * smooth(el / 2.6))))
    counting(d, min(n, N), el)

def outro_scene(d, el):
    counting(d, N, el)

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

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H_PX)); d = ImageDraw.Draw(im)
    bg(d)
    if kind == "hook":
        hook_scene(d, el)
        for j, part in enumerate(["count to", "one billion", "out loud?"]):
            d.text((W / 2, 300 + j * 130), part, font=fit(d, part, "ExtraBold", 120, W - 70), fill=BALL if j == 1 else INK, anchor="mm")
        if el > 0.6: d.text((W / 2, 760), "how long would it take?", font=font("SemiBold", 46), fill=GREY, anchor="mm")
    elif kind == "stage":
        scene(d, k, el)
        sky = Image.new("RGB", (W, TOP - 8)); bg(ImageDraw.Draw(sky)); im.paste(sky, (0, 0))   # the drawing never covers the title
        lab = STAGES[k][1]
        d.text((W / 2, 235), lab, font=fit(d, lab, "ExtraBold", 112, W - 60), fill=INK, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=fit(d, STAGES[k][2], "SemiBold", 46, W - 80), fill=BALL, anchor="mm")
        chips(d, k, GREY)
        if el > 1.2: card(d, k)
    else:
        outro_scene(d, el)
        for j, part in enumerate(["one billion:", f"{yrs(S1B):.0f} years", "Which what if next?"]):
            d.text((W / 2, 205 + j * 100), part, font=fit(d, part, "ExtraBold", 92 if j < 2 else 76, W - 80), fill=BALL if j == 1 else INK, anchor="mm")
        d.rounded_rectangle([90, 470, W - 90, 900], radius=40, fill=(255, 255, 255))
        d.text((W / 2, 525), "assumptions", font=font("ExtraBold", 44), fill=INK, anchor="mm")
        for j, a in enumerate(("every number in full, American English, no “and”",
                               "syllables from the CMU Pronouncing Dictionary",
                               f"{RATE} syllables a second (Pellegrino et al. 2011)",
                               "no breaks between numbers: every time is a minimum",
                               f"a life: {LIFE} years (UN, 2024)")):
            d.text((140, 597 + j * 62), "· " + a, font=fit(d, "· " + a, "SemiBold", 34, W - 280), fill=GREY, anchor="lm")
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
        extra = {"s3": 0.5, "s4": 0.6, "s7": 0.8}.get(key, 0.35)   # time to see the numbers land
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
    FX = {"hundred": ("wind", 0.4), "thousand": ("wind", 0.4), "million": ("hit", 1.6), "long": ("wind", 0.4),
          "billion": ("hit", 1.6), "sleep": ("wind", 0.4), "job": ("wind", 0.4), "life": ("hit", 3.2)}
    fxs = []
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        name, at = FX[STAGES[k][0]]
        fxs.append((name, s_ + at, 0.3, 1.2))
    render(D, voice, fxs, f"{D}/music.mp3", total, f"{D}/whatif_count_billion.mp4", FPS)
    srt(subs, f"{D}/whatif_count_billion.srt")
    print("total", round(total, 1))
