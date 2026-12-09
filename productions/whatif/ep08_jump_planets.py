"""What If 8 (9 Dec): "What if you jumped as high as you can, on every planet and moon?" The same take-off speed as a
0.5 m jump on Earth (3.13 m/s), on Jupiter's cloud tops, Earth, Mars, the Moon, Pluto, Mars's little moon Deimos and the
asteroid Bennu (escape speed 20 cm/s: you never come back). Heights and hang times computed two ways in
physics_jump.py (uniform gravity, and energy with Newton's inverse-square gravity / closed-form fall time / a
step-by-step simulation). Values: NASA planetary fact sheets (GM, equatorial radius); Deimos GM from JPL (Jacobson
2010), mean radius 6.2 km (NASA); Bennu GM 4.892 m3/s2 (Scheeres et al. 2019), mean radius 245 m (Lauretta et al.
2019).
The ground and the camera to scale: the camera grows each step, landmarks (a stair step, a chair, a ten-year-old, a
basketball hoop, a house, the Burj Khalifa) to scale next to you, earlier jumps as small marks on the left."""
import math, os, random, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from physics_jump import BODIES, V0, g, height, hang_closed, vesc
D = "/tmp/claude-0/whatif8"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
def font(w, s): return ImageFont.truetype(F.format(w), s)
SKY1, SKY2, SPACE, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (14, 18, 40), (96, 170, 90), (20, 24, 40), (255, 90, 60)
LIGHT = (235, 240, 250)
VOICE = ("am_michael", 1.15)
GROUND_Y, TOP_Y, FX = 1400, 470, 300     # ground line, top of the view, where you stand

# body, title, gravity line, (sky top, sky bottom) or None for black space, ground colour, comparison, narration
STAGES = [
    ("Jupiter", "Jupiter", "2.5× Earth's gravity", ((235, 200, 150), (250, 232, 200)), (196, 150, 105), "barely a stair step",
     "Jupiter, if you could stand on its clouds. Two and a half times Earth's gravity. Twenty centimetres. Barely a stair step."),
    ("Earth", "Earth", "your best jump", (SKY1, SKY2), GROUND, "≈ a chair seat",
     "Earth. Your best jump: fifty centimetres, about a chair seat. You leave the ground at eleven kilometres an hour."),
    ("Mars", "Mars", "38% of Earth's gravity", ((215, 160, 120), (245, 215, 185)), (190, 100, 62), "≈ a 10-year-old (1.4 m)",
     "Mars. One point three metres, almost as tall as a ten-year-old."),
    ("Moon", "the Moon", "1/6 of Earth's gravity", None, (175, 175, 170), "a basketball hoop (3.05 m)",
     "The Moon. Three metres: up to a basketball hoop. Almost four seconds in the air."),
    ("Pluto", "Pluto", "1/16 of Earth's gravity", None, (226, 205, 175), "over a 2-storey house",
     "Pluto. Eight metres, over a two-storey house. Ten seconds up and down."),
    ("Deimos", "Deimos", "Mars's tiny moon, 12 km wide", None, (128, 116, 104), "> 3 × the Burj Khalifa (828 m)",
     "Deimos, a tiny moon of Mars, twelve kilometres wide. About three kilometres high. Over an hour in the air."),
    ("Bennu", "Bennu", "an asteroid half a km wide", None, (82, 76, 72), "you never come back",
     "Bennu, an asteroid half a kilometre wide. To escape it, twenty centimetres a second is enough. Your jump is fifteen times faster. You never come back."),
]
HOOK = "What if you jumped as high as you can, on every planet and moon?"
OUTRO = "Same take-off speed everywhere, and no air. Jupiter has no ground at all. Which what if next?"
ASSUME = "same take-off speed (3.1 m/s) · no air · round worlds · no spin"
HT = {b: height(b) for b in BODIES}; HANG = {b: hang_closed(b) for b in BODIES}

def fmt_h(h):
    if h == math.inf: return "∞"
    return f"{h * 100:.0f} cm" if h < 1 else f"{h:.1f} m" if h < 10 else f"{h:.0f} m" if h < 1000 else f"about {h / 1000:.0f} km"
def fmt_t(t):
    if t == math.inf: return "forever"
    return f"{t:.2f} s" if t < 1 else f"{t:.1f} s" if t < 10 else f"{t:.0f} s" if t < 60 else f"over 1 hour" if t > 3600 else f"{t / 60:.0f} min"

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp_log(a, b, u): return math.exp(math.log(a) * (1 - u) + math.log(b) * u)
def span_of(k):
    b = STAGES[k][0]
    return 1300.0 if b == "Bennu" else max(2.3, HT[b] * 1.45)

STARS = [(random.Random(i).randrange(W), random.Random(i + 500).randrange(0, H), random.Random(i + 77).choice((1, 2, 2, 3)), random.Random(i + 9).randrange(120, 230)) for i in range(230)]
def sky(d, k):
    sk = STAGES[k][3] if k >= 0 else (SKY1, SKY2)
    if sk is None:
        d.rectangle([0, 0, W, H], fill=SPACE)
        for x, y, s_, c in STARS: d.ellipse([x - s_ / 2, y - s_ / 2, x + s_ / 2, y + s_ / 2], fill=(c, c, min(255, c + 20)))
    else:
        for y in range(0, H, 4):
            a = y / H; d.rectangle([0, y, W, y + 4], fill=tuple(int(sk[0][c] * (1 - a) + sk[1][c] * a) for c in range(3)))
    return LIGHT if sk is None else INK

def person(d, x, yfeet, hpx, col=INK, head=BALL, tag=None):
    """A figure hpx tall standing with its feet at yfeet (at least 44 px, so you can always find yourself)."""
    hp = max(44, hpx); w = max(3, hp / 26)
    hr = hp * 0.1; neck = yfeet - hp + 2 * hr; hip = yfeet - hp * 0.47
    d.line([(x, neck), (x, hip)], fill=col, width=int(w * 1.3))
    d.line([(x, hip), (x - hp * 0.09, yfeet)], fill=col, width=int(w)); d.line([(x, hip), (x + hp * 0.09, yfeet)], fill=col, width=int(w))
    d.line([(x - hp * 0.16, neck + hp * 0.04), (x, neck + hp * 0.12), (x + hp * 0.16, neck + hp * 0.04)], fill=col, width=int(w), joint="curve")
    d.ellipse([x - hr, neck - 2 * hr, x + hr, neck], fill=head, outline=col, width=max(1, int(w / 2)))
    if tag and hpx < 30: d.text((x + 30, neck - hr), "you", font=font("Bold", 32), fill=tag, anchor="lm")

def landmarks(d, s, txt):
    """Familiar things next to you, to scale; drawn when they are big enough to see and small enough to fit."""
    def lab(x, y, t): d.text((x, y), t, font=font("Bold", 32), fill=txt, anchor="mm")
    def fits(hm): return 14 < hm * s < 960
    G = GROUND_Y
    if fits(0.18) and 0.18 * s > 30:  # a stair step
        x = 430; d.rectangle([x, G - 0.18 * s, x + 0.30 * s, G], fill=(205, 190, 170), outline=INK, width=2); lab(x + 0.15 * s, G - 0.18 * s - 26, "stair step")
    if fits(0.45) and 0.45 * s > 40:  # a chair, seat 45 cm
        x = 800; sw = 0.42 * s
        d.line([(x, G), (x, G - 0.45 * s)], fill=(120, 80, 50), width=6); d.line([(x + sw, G), (x + sw, G - 0.9 * s)], fill=(120, 80, 50), width=6)
        d.rectangle([x - 4, G - 0.47 * s, x + sw + 4, G - 0.43 * s], fill=(150, 100, 60))
        lab(x + sw / 2, G - 0.9 * s - 28, "chair")
    house = fits(8) and 8 * s > 60
    if fits(1.4) and 1.4 * s > 60 and 1.4 * s < 900 and not house:  # a ten-year-old
        person(d, 620, G, 1.4 * s, col=(90, 95, 120), head=(150, 160, 190)); lab(620, G - 1.4 * s - 28, "10-year-old")
    if fits(3.05) and 3.05 * s > 60 and not house:  # a basketball hoop
        x = 1000; d.line([(x, G), (x, G - 3.35 * s)], fill=(90, 90, 100), width=max(3, int(0.1 * s)))
        d.rectangle([x - 0.9 * s, G - 3.95 * s, x + 0.0 * s, G - 2.9 * s], outline=txt, width=3)
        d.line([(x - 0.9 * s, G - 3.05 * s), (x - 1.35 * s, G - 3.05 * s)], fill=BALL, width=max(3, int(0.05 * s)))
        lab(x - 0.45 * s, G - 3.95 * s - 26, "basketball hoop")
    if fits(8) and 8 * s > 60:  # a two-storey house, 8 m to the roof top
        x = 600; hw = 5 * s
        d.rectangle([x, G - 5.5 * s, x + hw, G], fill=(235, 225, 210), outline=INK, width=2)
        d.polygon([(x - 0.5 * s, G - 5.5 * s), (x + hw / 2, G - 8 * s), (x + hw + 0.5 * s, G - 5.5 * s)], fill=BALL)
        lab(x + hw / 2, G - 8 * s - 28, "2-storey house")
    if fits(828) and 828 * s > 80:  # the Burj Khalifa
        x = 760
        d.polygon([(x - 0.03 * 828 * s, G), (x - 0.012 * 828 * s, G - 0.7 * 828 * s), (x, G - 828 * s), (x + 0.012 * 828 * s, G - 0.7 * 828 * s), (x + 0.03 * 828 * s, G)], fill=(190, 200, 215))
        lab(x, G - 828 * s - 28, "Burj Khalifa 828 m")

def scene(d, k, el, seglen, txt):
    b = STAGES[k][0]
    span = span_of(k) if k == 0 else lerp_log(span_of(k - 1), span_of(k), smooth(el / 0.9))
    G0 = 1100 if b == "Bennu" else GROUND_Y
    s = (G0 - TOP_Y) / span
    R = BODIES[b][1]; rp = R * s
    gcol = STAGES[k][4]
    if rp < 5000:
        cy = G0 + rp; d.ellipse([FX - rp, cy - rp, FX + rp, cy + rp], fill=gcol)
        if b == "Bennu":
            rnd = random.Random(4)
            for _ in range(40):  # boulders
                a = rnd.uniform(0, 2 * math.pi); rr = rnd.uniform(0, rp * 0.9); bs = rnd.uniform(3, 9)
                bx, by = FX + rr * math.cos(a), cy + rr * math.sin(a); d.ellipse([bx - bs, by - bs, bx + bs, by + bs], fill=(110, 102, 96))
    else:
        d.rectangle([0, GROUND_Y, W, H], fill=gcol)
    if b != "Bennu": landmarks(d, s, txt)
    # earlier jumps, small, on the left
    last = G0 + 99
    for j in range(k):
        hj = HT[STAGES[j][0]]; y = G0 - hj * s
        if y > TOP_Y - 20 and last - y > 34 and G0 - y > 10:
            d.line([(30, y), (200, y)], fill=BALL, width=3)
            d.text((34, y - 6), f"{STAGES[j][0]} {fmt_h(hj)}", font=font("SemiBold", 28), fill=txt, anchor="ls"); last = y
    # you, jumping: real time when it is short, sped up otherwise (said on screen)
    hang, h = HANG[b], HT[b]
    if b == "Bennu":
        u = max(0, el - 0.9); y = G0 - V0 * 30 * u * s  # shown 30x faster
        if y > -60:
            d.line([(FX, G0), (FX, y)], fill=BALL, width=3)
            person(d, FX, y, 1.75 * s, col=LIGHT, tag=txt)
        elif el < 90:
            d.text((FX, TOP_Y + 20), "↑ you, leaving at 11 km/h", font=font("Bold", 34), fill=BALL, anchor="lm")
        note = "shown 30× faster"
    else:
        show = min(hang, 4.0); fast = hang / show
        cyc = show + 0.7; u = max(0, el - 0.6) % cyc / show
        y = GROUND_Y - (4 * h * u * (1 - u) * s if u <= 1 else 0)
        person(d, FX, y, 1.75 * s, col=INK if txt == INK else LIGHT, tag=txt)
        if u <= 1 and y < GROUND_Y - 8: d.line([(FX - 40, GROUND_Y), (FX + 40, GROUND_Y)], fill=INK, width=3)
        note = "real speed" if fast < 1.05 else f"shown {fast:,.1f}× faster".replace(".0×", "×") if fast < 10 else f"shown {fast:,.0f}× faster"
    if el < 90: d.text((W - 40, 405), note, font=font("SemiBold", 30), fill=txt, anchor="rm")

def card(d, k):
    b = STAGES[k][0]
    d.rounded_rectangle([90, 1500, W - 90, 1745], radius=40, fill=(255, 255, 255))
    if b == "Bennu":
        pairs = ((W / 2 - 215, "20 cm/s", "escape speed"), (W / 2 + 215, "3.1 m/s", "your jump"))
    else:
        pairs = ((W / 2 - 215, fmt_h(HT[b]), "jump height"), (W / 2 + 215, fmt_t(HANG[b]), "in the air"))
    for x, val, lab in pairs:
        d.text((x, 1560), val, font=font("ExtraBold", 66 if len(val) < 9 else 54), fill=BALL, anchor="mm")
        d.text((x, 1616), lab, font=font("SemiBold", 30), fill=(90, 95, 110), anchor="mm")
    d.text((W / 2, 1693), STAGES[k][5], font=font("SemiBold", 44), fill=INK, anchor="mm")

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]; seglen = seg[1] - seg[0]
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    if kind == "hook":
        txt = sky(d, 1); d.rectangle([0, GROUND_Y, W, H], fill=GROUND)
        person(d, FX, GROUND_Y - 0.5 * 290 * (1 if int(el * 1.6) % 2 else 0), 1.75 * 290)
        for j, part in enumerate(["you jumped", "as high as you can", "on every world?"]):
            d.text((W / 2, 240 + j * 110), part, font=font("ExtraBold", 92), fill=INK if j != 1 else BALL, anchor="mm")
    elif kind == "stage":
        txt = sky(d, k); scene(d, k, el, seglen, txt)
        d.text((W / 2, 235), STAGES[k][1], font=font("ExtraBold", 112), fill=txt, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=font("SemiBold", 46), fill=BALL, anchor="mm")
        if el > 1.2: card(d, k)
    else:
        txt = sky(d, len(STAGES) - 1); scene(d, len(STAGES) - 1, 99, 99, txt)
        for j, part in enumerate(["Same jump:", "20 cm → forever", "Which what if next?"]):
            d.text((W / 2, 235 + j * 110), part, font=font("ExtraBold", 80 if j != 1 else 96), fill=BALL if j == 1 else txt, anchor="mm")
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=txt, anchor="mm")
    bg = im.getpixel((W // 2, 1855)); lum = 0.3 * bg[0] + 0.59 * bg[1] + 0.11 * bg[2]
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
    lines = [("hook", HOOK)] + [(f"s{i}", st[6]) for i, st in enumerate(STAGES)] + [("outro", OUTRO)]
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
        t += L + lead + (1.2 if key == f"s{len(STAGES) - 1}" else 0.35)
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
        fx = [("wind", s_ + 0.55, 0.3, 1.2), ("chime", s_ + 1.2, 0.35, 1.4)]  # a whoosh for the jump, a chime for the numbers
        if STAGES[k][0] == "Bennu": fx.append(("wind", s_ + 1.0, 0.45, 5.0))  # off into space
        for name, at, vol, ln in fx:
            ins += ["-i", SFX.format(name)]
            flt.append(f"[{n + len(ws)}:a]atrim=0:{ln},afade=t=out:st={ln - 0.3}:d=0.3,volume={vol},adelay={int(at*1000)}|{int(at*1000)}[w{len(ws)}]"); ws.append(1)
    ins += ["-i", f"{D}/music.mp3"]; mi = n + len(ws)
    flt.append(f"[{mi}:a]aloop=loop=-1:size=2e9,atrim=0:{total:.2f},volume=0.12,afade=t=out:st={total-1.5:.2f}:d=1.5[m]")
    flt.append("".join(f"[v{j}]" for j in range(n)) + "".join(f"[w{j}]" for j in range(len(ws))) + f"[m]amix=inputs={n + len(ws) + 1}:normalize=0,atrim=0:{total:.2f},loudnorm=I=-14:TP=-1.5[a]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", ";".join(flt), "-map", "[a]", f"{D}/audio.wav"], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{D}/f/%05d.jpg", "-i", f"{D}/audio.wav", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-shortest", f"{D}/whatif_jump.mp4"], check=True)
    srt(subs, f"{D}/whatif_jump.srt")
    print("total", round(total, 1))
