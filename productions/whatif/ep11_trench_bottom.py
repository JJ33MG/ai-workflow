"""What If 11 (10 Dec): "What if you stood at the bottom of the Mariana Trench?" Challenger Deep, 10,935 m down
(NOAA, Greenaway et al. 2021): Everest upside down fits with 2 km of water to spare; the Trieste took 4 h 47 min to
sink there (1960), slower than walking; sunlight is gone below about 1 km; the water is 2.5 C; the pressure is
1,127 bar (EOS-80 integration, the Saunders formula and NOAA's own pressure logger agree within 2 bar): a small car on
every fingernail, 15 elephants on your hand. The end: life lives there, snailfish down to 8,336 m and amphipods on the
very floor. Every number computed two ways in physics_trench.py.
One cross-section of the trench, depths to scale, the water lit the way real sunlight fades; the camera stays on it
and each step adds a layer (Everest, the Trieste, the last sunlight, the cold, the pressure, the animals). Earlier
answers stay as small chips under the title."""
import math, os, random, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from physics_trench import (DEPTH, EVEREST, TRIESTE, FISH_FILMED, FISH_MARIANA, AMPHIPOD, pressure1, kg_per_cm2, temp,
                            P_ATM)
D = "/tmp/claude-0/whatif11"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
def font(w, s): return ImageFont.truetype(F.format(w), s)
TOPBG, SURF, INK, BALL, LIGHT, GREY = (8, 22, 48), (40, 130, 200), (20, 24, 40), (255, 90, 60), (235, 240, 250), (90, 95, 110)
ROCK, ROCK2, SNOW, SUN, COLD = (70, 60, 54), (120, 108, 96), (240, 244, 250), (255, 205, 60), (110, 200, 255)
VOICE = ("am_michael", 1.15)
TOP, BOT = 520, 1440                 # sea surface and 11 km on screen
SC = (BOT - TOP) / 11000.0           # pixels per metre (depths to scale)
def Y(z): return TOP + z * SC

P_SEA, _ = pressure1(); P_ABS = P_SEA + P_ATM
KG = kg_per_cm2(P_ABS); ELEPHANTS = KG * 80 / 6000
T_MIN = TRIESTE[1] / 60
STAGES = [
    ("depth", f"{DEPTH:,.0f} m", "straight down, Challenger Deep",
     "Ten thousand, nine hundred and thirty-five metres down. Turn Mount Everest upside down and drop it in: there'd still be two kilometres of water above its peak.",
     (f"{DEPTH:,.0f} m", f"{EVEREST:,.0f} m"), ("the trench", "Everest"), "Everest fits, 2 km to spare", "10,935 m"),
    ("descent", f"{int(T_MIN // 60)} h {int(T_MIN % 60)} min", "just to sink to the bottom",
     "Just getting there takes hours. In 1960, the Trieste sank for four hours and forty-seven minutes. Slower than walking.",
     (f"{TRIESTE[0] / TRIESTE[1] * 3.6:.1f} km/h", "5 km/h"), ("sinking", "walking"), "Vescovo, 2019: about 4 hours", "4 h 47 min down"),
    ("dark", "1,000 m", "where the last sunlight ends",
     "Sunlight gives up after about one kilometre. The other ten kilometres are pitch black.",
     ("1 km", "10 km"), ("some light", "pitch black"), "91% of the way in total darkness", "dark below 1 km"),
    ("cold", "2.5 °C", "the water at the bottom",
     "At the bottom the water is two and a half degrees. Colder than your fridge.",
     ("29 °C", "2.5 °C"), ("at the surface", "at the bottom"), "colder than your fridge (4 °C)", "2.5 °C"),
    ("pressure", f"{P_ABS:,.0f} bar", f"{P_ABS / P_ATM:,.0f}× the air pressure up here",
     "And the pressure: eleven hundred times the air up here. On your little fingernail, the weight of a small car. On your hand, fifteen elephants.",
     (f"{KG:,.0f} kg", f"{ELEPHANTS:.0f}"), ("on 1 cm², a fingernail", "6 t elephants on a hand"), "the weight of the water above you", f"{P_ABS:,.0f} bar"),
    ("life", "alive", "and yet, something lives here",
     "And yet, it's alive. Snailfish swim down to eight point three kilometres. And right at the bottom, under all that weight, shrimp-like amphipods crawl over the mud.",
     (f"{FISH_FILMED:,.0f} m", f"{AMPHIPOD:,.0f} m"), ("deepest fish filmed", "amphipods, 5 cm"), "life, all the way down", None),
]
HOOK = "What if you stood at the bottom of the Mariana Trench?"
OUTRO = "Crushing, freezing, pitch black. And alive. Which what if next?"
ASSUME = "depths to scale, widths not · seawater squeezed by its own weight"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)

# the trench floor profile (x on screen, depth in m), west to east; narrow V like the real trench
FLOOR = [(0, 5900), (140, 6100), (330, 7000), (470, 8600), (560, 10200), (600, 10935), (660, 10935), (700, 10200),
         (800, 8300), (930, 6600), (W, 6200)]
BX = 630  # the deepest point
WATER = []
for y in range(TOP, H, 2):  # water colour by depth: sunlight fades to nothing by about 1 km
    z = (y - TOP) / SC; a = math.exp(-z / 450.0)
    WATER.append((y, tuple(int(4 + (SURF[c] - 4) * a) if c != 2 else int(10 + (SURF[c] - 10) * a) for c in range(3))))
RNG = random.Random(11)
SNOWFLAKES = [(RNG.randrange(W), RNG.randrange(TOP, BOT), RNG.choice((1, 2, 2, 3)), RNG.random()) for _ in range(140)]  # marine snow

def section(d, t, dark_line=False):
    d.rectangle([0, 0, W, TOP], fill=TOPBG)
    for y, c in WATER: d.rectangle([0, y, W, y + 2], fill=c)
    for x, y0, s_, ph in SNOWFLAKES:  # marine snow drifting down, visible only in the dark
        y = TOP + 120 + ((y0 - TOP + t * 14 * (0.5 + ph)) % (BOT - TOP - 120))
        if y < Y(1200): continue
        g = 70 + int(60 * ph); d.ellipse([x - s_, y - s_, x + s_, y + s_], fill=(g, g, g + 10))
    pts = [(x, Y(z)) for x, z in FLOOR] + [(W, H), (0, H)]
    d.polygon(pts, fill=ROCK); d.line([(x, Y(z)) for x, z in FLOOR], fill=ROCK2, width=4)
    d.line([(0, TOP), (W, TOP)], fill=(200, 230, 255), width=4)
    for km in range(0, 12, 2):  # depth ruler on the left
        y = Y(km * 1000); d.line([(0, y), (26, y)], fill=(170, 185, 210), width=3)
        if km: d.text((34, y), f"{km} km", font=font("SemiBold", 28), fill=(170, 185, 210), anchor="lm")

def you(d, t, x=BX, z=DEPTH, label=True):
    """You, a red dot on the floor (a person would be far too small to see at this scale)."""
    y = Y(z) - 12; r = 12 + 3 * math.sin(t * 5)
    d.ellipse([x - r - 10, y - r - 10, x + r + 10, y + r + 10], outline=BALL, width=3)
    d.ellipse([x - r, y - r, x + r, y + r], fill=BALL)
    if label: d.text((x + 34, y - 4), "you", font=font("ExtraBold", 40), fill=BALL, anchor="lm")

def everest(d, u):
    """Everest upside down, hanging from the surface, to scale (8,849 m), sliding in."""
    off = (1 - smooth(u)) * -(EVEREST * SC + 40)
    tip = (BX, Y(EVEREST) + off); half = 230
    base_y = TOP + off
    d.polygon([(BX - half, base_y), (BX + half, base_y), tip], fill=(150, 150, 160), outline=(220, 220, 230))
    sn = 0.22  # snow at the summit (now at the bottom)
    d.polygon([(BX - half * sn, tip[1] - EVEREST * SC * sn), (BX + half * sn, tip[1] - EVEREST * SC * sn), tip], fill=SNOW)
    return tip[1]

def bathyscaphe(d, x, y, s=1.0):
    d.rounded_rectangle([x - 70 * s, y - 34 * s, x + 70 * s, y + 4 * s], radius=int(20 * s), fill=(240, 220, 90), outline=INK, width=3)
    d.rectangle([x - 8 * s, y - 50 * s, x + 8 * s, y - 34 * s], fill=(240, 220, 90), outline=INK, width=2)
    d.ellipse([x - 18 * s, y, x + 18 * s, y + 36 * s], fill=(235, 240, 250), outline=INK, width=3)  # the crew sphere
    d.ellipse([x - 6 * s, y + 12 * s, x + 6 * s, y + 24 * s], fill=(40, 80, 140))

def fish(d, x, y, s=1.0, col=(245, 200, 210)):
    d.ellipse([x - 40 * s, y - 16 * s, x + 30 * s, y + 16 * s], fill=col)
    d.polygon([(x + 22 * s, y), (x + 56 * s, y - 18 * s), (x + 56 * s, y + 18 * s)], fill=col)
    d.ellipse([x - 30 * s, y - 7 * s, x - 20 * s, y + 3 * s], fill=INK)

def amphipod(d, x, y, s=1.0, col=(240, 236, 225)):
    for j in range(5): d.ellipse([x - 26 * s + j * 10 * s, y - 10 * s - (2 - abs(j - 2)) * 3 * s, x - 10 * s + j * 10 * s, y + 6 * s], fill=col)
    for j in range(4): d.line([(x - 18 * s + j * 10 * s, y + 4 * s), (x - 22 * s + j * 10 * s, y + 14 * s)], fill=col, width=2)
    d.line([(x - 26 * s, y - 4 * s), (x - 40 * s, y - 16 * s)], fill=col, width=2)

def car(d, x, y, s=1.0, col=BALL):
    d.rounded_rectangle([x - 90 * s, y - 50 * s, x + 90 * s, y - 14 * s], radius=int(12 * s), fill=col, outline=INK, width=3)
    d.polygon([(x - 50 * s, y - 50 * s), (x - 30 * s, y - 82 * s), (x + 34 * s, y - 82 * s), (x + 56 * s, y - 50 * s)], fill=col, outline=INK)
    d.polygon([(x - 38 * s, y - 52 * s), (x - 24 * s, y - 74 * s), (x - 2 * s, y - 74 * s), (x - 2 * s, y - 52 * s)], fill=(200, 225, 245))
    d.polygon([(x + 6 * s, y - 52 * s), (x + 6 * s, y - 74 * s), (x + 30 * s, y - 74 * s), (x + 44 * s, y - 52 * s)], fill=(200, 225, 245))
    for wx in (-52, 52): d.ellipse([x + (wx - 20) * s, y - 34 * s, x + (wx + 20) * s, y + 6 * s], fill=INK)

def elephant(d, x, y, s=1.0, col=(170, 175, 190)):
    d.ellipse([x - 40 * s, y - 50 * s, x + 30 * s, y], fill=col)
    for lx in (-30, -12, 6, 20): d.rectangle([x + lx * s, y - 12 * s, x + (lx + 9) * s, y + 14 * s], fill=col)
    d.ellipse([x + 16 * s, y - 62 * s, x + 50 * s, y - 28 * s], fill=col)
    d.line([(x + 46 * s, y - 40 * s), (x + 56 * s, y - 14 * s), (x + 50 * s, y + 4 * s)], fill=col, width=int(8 * s))
    d.ellipse([x + 10 * s, y - 56 * s, x + 30 * s, y - 30 * s], fill=(140, 145, 160))

def scene(d, k, el, t):
    key = STAGES[k][0]
    if key == "pressure":
        d.rectangle([0, 0, W, H], fill=(6, 10, 22))
        for x, y0, s_, ph in SNOWFLAKES:
            g = 50 + int(50 * ph); d.ellipse([x - s_, y0 - s_, x + s_, y0 + s_], fill=(g, g, g + 10))
        # left: a fingertip, and a car pressing on its nail
        fx, fy = 270, 1330
        d.rounded_rectangle([fx - 95, fy - 210, fx + 95, fy + 170], radius=95, fill=(232, 190, 160), outline=INK, width=3)
        d.rounded_rectangle([fx - 55, fy - 170, fx + 55, fy - 60], radius=30, fill=(250, 222, 210), outline=(190, 140, 120), width=3)
        u = smooth((el - 0.8) / 0.8); cy = fy - 175 - (1 - u) * 500
        if el > 0.8: car(d, fx, cy, 1.15)
        d.text((fx, fy + 225), "1 cm² ≈ a little fingernail", font=font("SemiBold", 30), fill=LIGHT, anchor="mm")
        # right: a hand (palm 8 x 10 cm) with elephants stacked on it
        hx, hy = 790, 1360
        d.rounded_rectangle([hx - 150, hy - 70, hx + 150, hy + 110], radius=40, fill=(232, 190, 160), outline=INK, width=3)
        for j in range(4): d.rounded_rectangle([hx - 150 + j * 78, hy - 150, hx - 150 + j * 78 + 62, hy - 40], radius=28, fill=(232, 190, 160), outline=INK, width=3)
        d.rounded_rectangle([hx + 130, hy - 10, hx + 210, hy + 50], radius=28, fill=(232, 190, 160), outline=INK, width=3)
        n = int(min(round(ELEPHANTS), max(0, (el - 2.6) * 6)))
        for j in range(n):
            row, col = divmod(j, 4)
            elephant(d, hx - 150 + 40 + col * 78 + (row % 2) * 18, hy - 165 - row * 62, 0.95)
        if n: d.text((hx, hy + 165), f"{n} elephants (6 t each)", font=font("SemiBold", 30), fill=LIGHT, anchor="mm")
        return
    if key == "cold":
        section(d, t)
        # the temperature at every depth, as a line: x = temperature 0..30 C
        x0, x1 = 160, 1000
        def tx(c): return x0 + (x1 - x0) * c / 30
        for c in (0, 10, 20, 30):
            d.line([(tx(c), TOP + 6), (tx(c), BOT)], fill=(60, 70, 95), width=2)
            d.text((tx(c), TOP - 24), f"{c} °C", font=font("SemiBold", 28), fill=(170, 185, 210), anchor="mm")
        d.line([(tx(4), TOP + 6), (tx(4), BOT)], fill=COLD, width=3)
        d.text((tx(4) + 10, Y(3000)), "your fridge, 4 °C", font=font("SemiBold", 30), fill=COLD, anchor="lm")
        u = smooth((el - 0.3) / 1.8); zmax = DEPTH * u
        pts = [(tx(temp(z)), Y(z)) for z in [zmax * j / 200 for j in range(201)]]
        if len(pts) > 1: d.line(pts, fill=BALL, width=7)
        bx, by = pts[-1]; d.ellipse([bx - 12, by - 12, bx + 12, by + 12], fill=BALL)
        d.text((bx + 22, by), f"{temp(zmax):.1f} °C", font=font("ExtraBold", 42), fill=BALL, anchor="lm")
        return
    section(d, t)
    if key == "depth":
        tip = everest(d, (el - 1.6) / 1.4)
        you(d, t)
        if el > 3.2:
            y1, y2 = tip + 6, Y(DEPTH) - 30
            d.line([(BX + 260, y1), (BX + 260, y2)], fill=LIGHT, width=4)
            for yy in (y1, y2): d.line([(BX + 245, yy), (BX + 275, yy)], fill=LIGHT, width=4)
            d.text((BX + 280, (y1 + y2) / 2), "2 km\nof water", font=font("Bold", 34), fill=LIGHT, anchor="lm")
            d.text((BX + 175, Y(1500)), "Everest,\nupside down", font=font("Bold", 36), fill=LIGHT, anchor="lm")
        return
    if key == "descent":
        u = min(1, max(0, el - 0.4) / 4.4); z = DEPTH * u
        d.line([(BX, TOP), (BX, Y(z))], fill=(240, 220, 90), width=2)
        bathyscaphe(d, BX, Y(z) - 40, 0.9)
        mins = T_MIN * u
        d.text((BX - 120, Y(z) - 40), f"{int(mins // 60)}:{int(mins % 60):02d}", font=font("ExtraBold", 48), fill=LIGHT, anchor="rm")
        d.text((BX + 90, Y(z) - 40), f"{z:,.0f} m", font=font("Bold", 38), fill=(240, 220, 90), anchor="lm")
        d.text((BX + 90, TOP + 40), "Trieste, 1960", font=font("Bold", 34), fill=LIGHT, anchor="lm")
        return
    if key == "dark":
        u = smooth((el - 0.3) / 1.2)
        d.ellipse([820, 300 + 160, 900, 380 + 160], fill=SUN)
        for j in range(5):  # rays that die out by 1 km
            x = 300 + j * 140
            d.line([(x, TOP), (x - 60, TOP + (Y(1000) - TOP) * u)], fill=(150, 200, 235), width=3)
        y = Y(1000)
        if u > 0.5:
            d.line([(0, y), (W, y)], fill=SUN, width=4)
            d.text((W - 30, y + 30), "last sunlight, 1 km", font=font("Bold", 36), fill=SUN, anchor="rt")
        if el > 2.2:
            d.text((W / 2 - 160, Y(5500)), "10 km of\npitch black", font=font("ExtraBold", 54), fill=(200, 205, 220), anchor="mm")
        you(d, t)
        return
    if key == "life":
        u = smooth((el - 0.5) / 1.2)
        yf = Y(FISH_FILMED)
        d.line([(0, yf), (W, yf)], fill=(245, 200, 210), width=3)
        d.text((610, Y(6250)), "deepest fish ever filmed\n8,336 m", font=font("Bold", 34), fill=(245, 200, 210), anchor="mm", align="center")
        for j, (dx, dz, sc) in enumerate(((560, -150, 1.2), (720, -450, 1.0), (590, -800, 0.9))):
            x = dx + 30 * math.sin(t * 1.3 + j) - (1 - u) * 400
            fish(d, x, Y(FISH_FILMED + dz), sc)
        if el > 3.0:
            ya = Y(DEPTH) - 10
            for j, dx in enumerate((-50, -20, 10, 40)):
                amphipod(d, BX + dx * 1.3 + 4 * math.sin(t * 3 + j), ya - (j % 2) * 10, 1.2)
            d.text((BX - 120, ya - 52), "amphipods", font=font("ExtraBold", 40), fill=(240, 236, 225), anchor="rm")
            d.text((BX - 120, ya - 12), "at the very bottom", font=font("SemiBold", 30), fill=(240, 236, 225), anchor="rm")
            you(d, t, label=False)
        return

def chips(d, k):
    items = [STAGES[j][7] for j in range(k) if STAGES[j][7]]
    if not items: return
    d.text((W / 2, 405), "  ·  ".join(items), font=font("SemiBold", 28), fill=(170, 180, 210), anchor="mm")

def card(d, k):
    a, b = STAGES[k][4]; la, lb = STAGES[k][5]
    d.rounded_rectangle([90, 1500, W - 90, 1745], radius=40, fill=(255, 255, 255))
    for x, val, lab, col in ((W / 2 - 215, a, la, INK), (W / 2 + 215, b, lb, BALL)):
        d.text((x, 1560), val, font=font("ExtraBold", 66), fill=col, anchor="mm")
        d.text((x, 1616), lab, font=font("SemiBold", 30), fill=GREY, anchor="mm")
    d.text((W / 2, 1693), STAGES[k][6], font=font("SemiBold", 44), fill=INK, anchor="mm")

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    if kind == "hook":
        section(d, t); you(d, t)
        for j, part in enumerate(["you stood at the bottom", "of the Mariana Trench?"]):
            d.text((W / 2, 250 + j * 115), part, font=font("ExtraBold", 82), fill=LIGHT if j != 1 else BALL, anchor="mm")
    elif kind == "stage":
        scene(d, k, el, t)
        d.text((W / 2, 235), STAGES[k][1], font=font("ExtraBold", 112), fill=LIGHT, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=font("SemiBold", 46), fill=BALL, anchor="mm")
        chips(d, k)
        if el > 1.2: card(d, k)
    else:
        section(d, t); everest(d, 1); you(d, t)
        fish(d, 560, Y(FISH_FILMED - 300), 1.0)
        for j, dx in enumerate((-40, 0, 40)): amphipod(d, BX + dx, Y(DEPTH) - 14 - (j % 2) * 8, 0.7)
        for j, part in enumerate(["Crushing, freezing, dark.", "And alive.", "Which what if next?"]):
            d.text((W / 2, 235 + j * 115), part, font=font("ExtraBold", 76 if j != 1 else 104), fill=BALL if j == 1 else LIGHT, anchor="mm")
        d.text((W / 2, 1580), f"{DEPTH:,.0f} m · {P_ABS:,.0f} bar · 2.5 °C · no light", font=font("Bold", 44), fill=LIGHT, anchor="mm")
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=LIGHT, anchor="mm")
    d.text((W / 2, 1855), ASSUME, font=font("Medium", 28), fill=(225, 228, 235), anchor="mm")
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
        t += L + lead + 0.35
        if key == "s1": t = max(t, start + 5.6)  # let the Trieste reach the bottom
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
    EXTRA = {"descent": ("drone", 0.6, 0.35, 4.5), "dark": ("drone", 0.4, 0.3, 2.5), "pressure": ("hit", 1.5, 0.45, 2.0),
             "life": ("chime", 3.0, 0.3, 1.4), "depth": ("hit", 2.9, 0.3, 1.5), "cold": ("wind", 0.8, 0.25, 2.0)}
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        fx = [("wind", s_ + 0.3, 0.3, 1.2), ("chime", s_ + 1.2, 0.35, 1.4)]  # a whoosh as the scene changes, a chime for the numbers
        name, at, vol, ln = EXTRA[STAGES[k][0]]; fx.append((name, s_ + at, vol, ln))  # and one sound of its own per step
        for name, at, vol, ln in fx:
            ins += ["-i", SFX.format(name)]
            flt.append(f"[{n + len(ws)}:a]atrim=0:{ln},afade=t=out:st={ln - 0.3}:d=0.3,volume={vol},adelay={int(at*1000)}|{int(at*1000)}[w{len(ws)}]"); ws.append(1)
    ins += ["-i", f"{D}/music.mp3"]; mi = n + len(ws)
    flt.append(f"[{mi}:a]aloop=loop=-1:size=2e9,atrim=0:{total:.2f},volume=0.14,afade=t=out:st={total-1.5:.2f}:d=1.5[m]")
    flt.append("".join(f"[v{j}]" for j in range(n)) + "".join(f"[w{j}]" for j in range(len(ws))) + f"[m]amix=inputs={n + len(ws) + 1}:normalize=0,atrim=0:{total:.2f},loudnorm=I=-14:TP=-1.5[a]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", ";".join(flt), "-map", "[a]", f"{D}/audio.wav"], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{D}/f/%05d.jpg", "-i", f"{D}/audio.wav", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-shortest", f"{D}/whatif_trench.mp4"], check=True)
    srt(subs, f"{D}/whatif_trench.srt")
    print("total", round(total, 1))
