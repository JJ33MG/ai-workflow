"""What If 9 (9 Dec): "What if the Earth were twice as wide?" Same rock (same mean density), so 8 times the mass and
twice the surface gravity. Side by side, today and the double Earth: your weight on a scale, a jump, a 50 km/h throw,
the horizon, and the rocket you would need to reach orbit. Every number computed two ways in physics_double.py.
Values: NASA Earth fact sheet (GM, mean radius, density), CODATA 2018 G and g0 (NIST), RS-25 vacuum Isp 452 s (NASA).
Left half today's Earth, right half the double Earth; the camera grows each step (metres, tens of metres, kilometres,
the whole planet); earlier answers stay as small chips under the title."""
import math, os, random, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from physics_double import g1, jump, throw, horizon, v_orbit, mass_ratio, V_JUMP
D = "/tmp/claude-0/whatif9"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
def font(w, s): return ImageFont.truetype(F.format(w), s)
SKY1, SKY2, SPACE, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (14, 18, 40), (96, 170, 90), (20, 24, 40), (255, 90, 60)
LIGHT, GREY = (235, 240, 250), (90, 95, 110)
VOICE = ("am_michael", 1.15)
GY, TOPY = 1400, 520                 # ground line and top of the scene
HALF = W // 2

MR1, MR2 = mass_ratio(v_orbit(1)), mass_ratio(v_orbit(2))
# key, big label, small label, narration, (today, double), comparison, chip
STAGES = [
    ("gravity", "2× gravity", "same rock, twice as wide",
     "Same rock, twice as wide. That's eight times the mass, and gravity twice as strong.",
     (f"{g1(1):.1f} m/s²", f"{g1(2):.1f} m/s²"), "8× the mass, same density", "gravity 2×"),
    ("weight", "140 kg", "on the bathroom scale",
     "You'd weigh double. Seventy kilos on the scale becomes a hundred and forty. Like carrying another person, all day.",
     ("70 kg", "140 kg"), "like carrying a second person", "70 → 140 kg"),
    ("jump", f"{jump(2) * 100:.0f} cm", "your best jump",
     "Your best jump: twenty-five centimetres. A third of a second in the air.",
     (f"{jump(1) * 100:.0f} cm", f"{jump(2) * 100:.0f} cm"), f"{2 * V_JUMP / g1(2):.2f} s in the air", "jump 25 cm"),
    ("throw", f"{throw(2):.0f} m", "a ball thrown at 50 km/h",
     "A ball thrown at fifty kilometres an hour lands after ten metres, not twenty.",
     (f"{throw(1):.0f} m", f"{throw(2):.0f} m"), "half as far", "throw 10 m"),
    ("horizon", f"{horizon(2) / 1e3:.1f} km", "the horizon, from eye height",
     "The horizon? Six point six kilometres away, instead of four point seven. Twice the planet, only forty percent farther.",
     (f"{horizon(1) / 1e3:.1f} km", f"{horizon(2) / 1e3:.1f} km"), "only 1.4× farther", "horizon 6.6 km"),
    ("rocket", f"{v_orbit(2) / 1e3:.1f} km/s", "the speed to reach orbit",
     "And space? Orbit needs sixteen kilometres a second. Even a perfect rocket would need seven times as much fuel. We might never have left the ground.",
     (f"{MR1 - 1:.0f} kg", f"{MR2 - 1:.0f} kg"), "fuel per kg of rocket, perfect launch", None),
]
HOOK = "What if the Earth were twice as wide?"
OUTRO = "Same rock, same density, same air and day. Which what if next?"
ASSUME = "same density · no air drag · perfect rocket (H₂/O₂, 452 s) · eyes 1.7 m up"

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

def person(d, x, yfeet, hp, col=INK, head=BALL):
    w = max(3, hp / 26); hr = hp * 0.1; neck = yfeet - hp + 2 * hr; hip = yfeet - hp * 0.47
    d.line([(x, neck), (x, hip)], fill=col, width=int(w * 1.3))
    d.line([(x, hip), (x - hp * 0.09, yfeet)], fill=col, width=int(w)); d.line([(x, hip), (x + hp * 0.09, yfeet)], fill=col, width=int(w))
    d.line([(x - hp * 0.16, neck + hp * 0.04), (x, neck + hp * 0.12), (x + hp * 0.16, neck + hp * 0.04)], fill=col, width=int(w), joint="curve")
    d.ellipse([x - hr, neck - 2 * hr, x + hr, neck], fill=head, outline=col, width=max(1, int(w / 2)))

def halves(d, txt, ground=True):
    if ground: d.rectangle([0, GY, W, H], fill=GROUND)
    d.line([(HALF, TOPY - 40), (HALF, GY)], fill=GREY, width=3)
    d.text((HALF / 2, TOPY - 10), "EARTH", font=font("ExtraBold", 40), fill=txt, anchor="mm")
    d.text((HALF * 1.5, TOPY - 10), "2× AS WIDE", font=font("ExtraBold", 40), fill=BALL, anchor="mm")

def planets(d, txt, el, arrows):
    """The two planets to scale (radius 1 : 2)."""
    r1, r2 = 150, 300; c1, c2 = (190, 1000), (720, 1000)
    for (cx, cy), r in ((c1, r1), (c2, r2)):
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=GROUND, outline=(60, 120, 60), width=3)
        for (ox, oy, sr) in ((-0.3, -0.35, 0.28), (0.25, 0.1, 0.33), (-0.2, 0.45, 0.18)):
            d.ellipse([cx + ox * r - sr * r, cy + oy * r - sr * r * 0.7, cx + ox * r + sr * r, cy + oy * r + sr * r * 0.7], fill=(70, 140, 70))
    d.text((c1[0], c1[1] + r1 + 40), "Earth", font=font("Bold", 38), fill=txt, anchor="mm")
    d.text((c2[0], c2[1] + r2 + 40), "2× as wide", font=font("Bold", 38), fill=BALL, anchor="mm")
    if arrows:  # gravity at the surface, arrow length to scale
        u = smooth((el - 0.6) / 0.8)
        for (cx, cy), r, gg in ((c1, r1, 1), (c2, r2, 2)):
            L = 90 * gg * u; x = cx; y0 = cy - r - 20 - 200
            if L > 8:
                d.line([(x, y0), (x, y0 + L)], fill=BALL, width=10)
                d.polygon([(x - 18, y0 + L - 4), (x + 18, y0 + L - 4), (x, y0 + L + 22)], fill=BALL)

def scale(d, x, y, kg, txt):
    d.rounded_rectangle([x - 120, y - 26, x + 120, y], radius=8, fill=(245, 245, 245), outline=INK, width=3)
    d.rounded_rectangle([x - 90, y + 14, x + 90, y + 74], radius=10, fill=(40, 50, 60))  # the readout, shown big below
    d.text((x, y + 44), f"{kg} kg", font=font("ExtraBold", 44), fill=(120, 255, 160), anchor="mm")

def scene(d, k, el, txt, im):
    key = STAGES[k][0]
    if key == "gravity":
        planets(d, txt, el, True); return
    if key == "weight":
        halves(d, txt); s = (GY - TOPY - 60) / 2.4
        for x, kg, two in ((HALF / 2, 70, False), (HALF * 1.5, int(70 * min(2, 1 + smooth((el - 0.8) / 1.2))), True)):
            if two and el > 0.8:  # a second person on your back, fading in
                person(d, x + 30, GY - 26 - 0.55 * s, 1.35 * s, col=(150, 155, 175), head=(200, 205, 220))
            person(d, x, GY - 26, 1.75 * s)
            scale(d, x, GY, kg, txt)
        return
    if key == "jump":
        halves(d, txt); s = (GY - TOPY - 60) / 2.5
        for x, hj in ((HALF / 2, jump(1)), (HALF * 1.5, jump(2))):
            hang = 4 * hj / V_JUMP  # = 2 v0 / g, since g = v0^2 / 2h
            cyc = hang + 0.6; u = max(0, el - 0.6) % cyc / hang
            y = GY - (4 * hj * u * (1 - u) * s if u <= 1 else 0)
            d.line([(x - 150, GY - hj * s), (x + 150, GY - hj * s)], fill=BALL, width=4)
            d.text((x + 150, GY - hj * s - 10), f"{hj * 100:.0f} cm", font=font("Bold", 34), fill=BALL, anchor="rs")
            person(d, x - 95, y, 1.75 * s)
        return
    if key == "throw":
        halves(d, txt); s = (HALF - 80) / 21.0
        for x0, rng, gg in ((40, throw(1), g1(1)), (HALF + 40, throw(2), g1(2))):
            v = 50 / 3.6; T = 2 * v / math.sqrt(2) / gg; u = min(1, max(0, el - 0.6) / 1.4)
            pts = []
            for j in range(61):
                tt = T * u * j / 60; pts.append((x0 + v / math.sqrt(2) * tt * s, GY - 30 - (v / math.sqrt(2) * tt - gg * tt * tt / 2) * s))
            if len(pts) > 1: d.line(pts, fill=(255, 255, 255), width=5)
            bx, by = pts[-1]; d.ellipse([bx - 9, by - 9, bx + 9, by + 9], fill=BALL, outline=INK, width=2)
            person(d, x0, GY, 1.75 * s)
            if u >= 1:
                d.line([(x0, GY + 24), (x0 + rng * s, GY + 24)], fill=INK, width=4)
                for xx in (x0, x0 + rng * s): d.line([(xx, GY + 12), (xx, GY + 36)], fill=INK, width=4)
                d.text((x0 + rng * s / 2, GY + 62), f"{rng:.0f} m", font=font("Bold", 36), fill=INK, anchor="mm")
        return
    if key == "horizon":
        halves(d, txt, ground=False)
        for k2, x0, dist in ((1, 0, horizon(1)), (2, HALF, horizon(2))):
            # each planet in its own half; radius 1 : 2, eye height drawn big, so the horizon ratio stays sqrt(2)
            hv = Image.new("RGBA", (HALF - 4, H - TOPY - 20), (0, 0, 0, 0)); hd = ImageDraw.Draw(hv)
            r = 190 * k2; cx = HALF / 2 - 70; cy = 330 + r; hgt = 70
            hd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=GROUND)
            ang = math.acos(r / (r + hgt)) * smooth((el - 0.5) / 1.0)
            hx, hy = cx + r * math.sin(ang), cy - r * math.cos(ang)
            person(hd, cx, cy - r, hgt)
            if ang > 0.01:
                hd.line([(cx + 4, cy - r - hgt + 8), (hx, hy)], fill=BALL, width=4)
                hd.ellipse([hx - 9, hy - 9, hx + 9, hy + 9], fill=BALL)
                if (el - 0.5) / 1.0 >= 1: hd.text((min(hx, HALF - 90), hy - 50), f"{dist / 1e3:.1f} km", font=font("Bold", 40), fill=BALL, anchor="mb")
            im.paste(hv, (int(x0 + 2), TOPY), hv)
        d.text((HALF, 1462), "eye height exaggerated · planets to scale, 1 : 2", font=font("SemiBold", 28), fill=INK, anchor="mm")
        return
    if key == "rocket":
        halves(d, txt, ground=False)
        unit = (GY - TOPY - 110) / MR2
        for cx, mr in ((HALF / 2, MR1), (HALF * 1.5, MR2)):
            hgt = mr * unit * smooth((el - 0.4) / 1.3) if mr == MR2 else mr * unit
            hgt = max(hgt, MR1 * unit); w = 90; top = GY - hgt
            d.rectangle([cx - w / 2, top + unit, cx + w / 2, GY], fill=BALL, outline=INK, width=3)       # fuel
            d.rectangle([cx - w / 2, top, cx + w / 2, top + unit], fill=(245, 245, 245), outline=INK, width=3)  # 1 kg of rocket + payload
            d.polygon([(cx - w / 2, top), (cx, top - 60), (cx + w / 2, top)], fill=(245, 245, 245), outline=INK)
            d.polygon([(cx - w / 2, GY), (cx - w / 2 - 30, GY + 40), (cx - w / 2, GY - 50)], fill=INK)
            d.polygon([(cx + w / 2, GY), (cx + w / 2 + 30, GY + 40), (cx + w / 2, GY - 50)], fill=INK)
            d.text((cx + w / 2 + 20, top + unit / 2), "1 kg rocket", font=font("SemiBold", 28), fill=txt, anchor="lm")
            d.text((cx + w / 2 + 20, (top + unit + GY) / 2), "fuel", font=font("Bold", 34), fill=BALL, anchor="lm")
        return

def chips(d, k, txt):
    items = [STAGES[j][6] for j in range(k) if STAGES[j][6]]
    if not items: return
    x = W / 2; text = "  ·  ".join(items)
    d.text((x, 405), text, font=font("SemiBold", 28), fill=GREY if txt == INK else (170, 180, 210), anchor="mm")

def card(d, k):
    a, b = STAGES[k][4]
    d.rounded_rectangle([90, 1500, W - 90, 1745], radius=40, fill=(255, 255, 255))
    for x, val, lab, col in ((W / 2 - 215, a, "Earth", INK), (W / 2 + 215, b, "2× as wide", BALL)):
        d.text((x, 1560), val, font=font("ExtraBold", 66), fill=col, anchor="mm")
        d.text((x, 1616), lab, font=font("SemiBold", 30), fill=GREY, anchor="mm")
    d.text((W / 2, 1693), STAGES[k][5], font=font("SemiBold", 44), fill=INK, anchor="mm")

def frame(args):
    i, plan = args
    t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    if kind == "hook":
        txt = bg(d, True); planets(d, txt, 0, False)
        for j, part in enumerate(["the Earth were", "twice as wide?"]):
            d.text((W / 2, 260 + j * 120), part, font=font("ExtraBold", 104), fill=LIGHT if j != 1 else BALL, anchor="mm")
    elif kind == "stage":
        key = STAGES[k][0]
        txt = bg(d, key in ("gravity", "rocket")); scene(d, k, el, txt, im)
        d.text((W / 2, 235), STAGES[k][1], font=font("ExtraBold", 112), fill=txt, anchor="mm")
        d.text((W / 2, 335), STAGES[k][2], font=font("SemiBold", 46), fill=BALL, anchor="mm")
        chips(d, k, txt)
        if el > 1.2: card(d, k)
    else:
        txt = bg(d, True); planets(d, txt, 99, False)
        for j, part in enumerate(["Twice the planet:", "7× the fuel", "Which what if next?"]):
            d.text((W / 2, 235 + j * 115), part, font=font("ExtraBold", 80 if j != 1 else 104), fill=BALL if j == 1 else txt, anchor="mm")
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
        t += L + lead + 0.35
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
        if STAGES[k][0] == "rocket": fx.append(("hit", s_ + 0.6, 0.4, 2.0))
        for name, at, vol, ln in fx:
            ins += ["-i", SFX.format(name)]
            flt.append(f"[{n + len(ws)}:a]atrim=0:{ln},afade=t=out:st={ln - 0.3}:d=0.3,volume={vol},adelay={int(at*1000)}|{int(at*1000)}[w{len(ws)}]"); ws.append(1)
    ins += ["-i", f"{D}/music.mp3"]; mi = n + len(ws)
    flt.append(f"[{mi}:a]aloop=loop=-1:size=2e9,atrim=0:{total:.2f},volume=0.12,afade=t=out:st={total-1.5:.2f}:d=1.5[m]")
    flt.append("".join(f"[v{j}]" for j in range(n)) + "".join(f"[w{j}]" for j in range(len(ws))) + f"[m]amix=inputs={n + len(ws) + 1}:normalize=0,atrim=0:{total:.2f},loudnorm=I=-14:TP=-1.5[a]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", ";".join(flt), "-map", "[a]", f"{D}/audio.wav"], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{D}/f/%05d.jpg", "-i", f"{D}/audio.wav", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-shortest", f"{D}/whatif_double.mp4"], check=True)
    srt(subs, f"{D}/whatif_double.srt")
    print("total", round(total, 1))
