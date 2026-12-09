"""What If 4 (9 Dec): "What if you jumped into a tunnel straight through the Earth?" No air, no friction, no heat, Earth
not spinning. The fall through the real Earth (density from PREM: 38 min 11 s one way, top speed 35,708 km/h at the
centre, gravity 9% stronger at the core than on top) and the textbook uniform Earth (42 min 10 s); a straight tunnel
London-Paris also takes 42 minutes. Every number computed two ways in physics_tunnel.py (energy integral and velocity
Verlet agree; PREM mass and moment of inertia match NASA). Values: NASA Earth fact sheet, CODATA 2018 G (NIST), PREM
(Dziewonski & Anderson 1981), Kola Superdeep Borehole 12,262 m, ISS ~400 km up at ~28,000 km/h (NASA).
The Earth cut open, the tunnel down the middle; the camera starts at the surface (Everest and the Kola hole to scale)
and grows with each step until the whole Earth fits; earlier steps stay as small ticks on the tunnel."""
import math, os, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from physics_tunnel import R, CMB, g_prem, v_prem, t_energy, chord_time, haversine, LONDON, PARIS, G0
D = "/tmp/claude-0/whatif4"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
def font(w, s): return ImageFont.truetype(F.format(w), s)
SKY1, SKY2, SPACE, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (14, 18, 40), (96, 170, 90), (20, 24, 40), (255, 90, 60)
LIGHT = (235, 240, 250)
VOICE = ("am_michael", 1.15)
Y0, YS = 430, 1060  # the scene: from y=430, 1060 px tall
CX = 540
# layers: outer radius (m), colour, name
LAYERS = [(R, (150, 118, 88), "crust"), (6.3466e6, (214, 140, 92), "upper mantle"), (5.701e6, (192, 112, 78), "lower mantle"),
          (CMB, (244, 184, 76), "outer core"), (1.2215e6, (255, 226, 146), "inner core")]

# the fall (PREM): a table of depth every 0.05 s from velocity Verlet; the step times from the energy integral
def _table(dt=0.05):
    x, v, t, out = R, 0.0, 0.0, [0.0]
    a = -g_prem(x)
    while v <= 0 or t < 10:
        x += v * dt + 0.5 * a * dt * dt; na = -math.copysign(g_prem(x), x); v += 0.5 * (a + na) * dt; a = na; t += dt
        out.append(min(2 * R, R - x))
    return dt, out
_DT, _TAB = _table()
def depth_at(T):
    i = T / _DT
    if i >= len(_TAB) - 1: return 2 * R
    j = int(i); f = i - j
    return _TAB[j] * (1 - f) + _TAB[j + 1] * f
T_CENTRE = t_energy(R); T_THROUGH = 2 * T_CENTRE; T_CMB = t_energy(R - CMB)
TIMES = [60.0, 300.0, T_CMB, T_CENTRE, T_THROUGH]
DEPTHS = [depth_at(T) for T in TIMES[:2]] + [R - CMB, R, 2 * R]
assert abs(depth_at(T_CENTRE) - R) < 2e3 and abs(depth_at(T_CMB) - (R - CMB)) < 2e3  # Verlet table agrees with the energy integral
SPEEDS = [v_prem(abs(R - x)) for x in DEPTHS[:4]] + [0.0]
T_UNI = math.pi * math.sqrt(R / G0)
LP = chord_time(haversine(LONDON, PARIS))[0]
CHORDS = [(haversine(LONDON, PARIS), "London → Paris"), (5000e3, None), (10000e3, None)]
CHORD_T = [LP] + [chord_time(c)[0] for c, _ in CHORDS[1:]]

def kmh(v): return f"{v * 3.6:,.0f} km/h"
def mins(t):
    m = t / 60
    return f"{m:.0f} min" if abs(m - round(m)) < 0.05 else f"{m:.1f} min"

# big label, sub line, narration, (value, label) x2, comparison
STAGES = [
    ("1 min", f"{DEPTHS[0] / 1e3:.0f} km down", "You jump. After one minute, you're eighteen kilometres down, deeper than the deepest hole ever dug, and falling at over two thousand kilometres an hour.",
     ((f"{DEPTHS[0] / 1e3:.1f} km", "deep"), (kmh(SPEEDS[0]), "speed")), "deeper than the deepest hole (12.3 km)"),
    ("5 min", f"{DEPTHS[1] / 1e3:.0f} km down", "Five minutes: four hundred and forty kilometres down. Deeper than the Space Station is high.",
     ((f"{DEPTHS[1] / 1e3:.0f} km", "deep"), (kmh(SPEEDS[1]), "speed")), "deeper than the Space Station is high"),
    (mins(T_CMB), "2,891 km down: the core", "Almost thirteen minutes: the core. And gravity got stronger, not weaker. Nine percent stronger, because the core is so heavy.",
     ((f"{g_prem(CMB):.1f} m/s²", "gravity"), (kmh(SPEEDS[2]), "speed")), f"gravity {round((g_prem(CMB) / g_prem(R) - 1) * 100)}% STRONGER than on top"),
    (mins(T_CENTRE), "6,371 km: the centre", "Nineteen minutes: the centre. Top speed, thirty-five thousand seven hundred kilometres an hour. Faster than the Space Station.",
     ((kmh(SPEEDS[3]), "top speed"), ("0", "gravity")), "faster than the Space Station (28,000)"),
    (f"{int(T_THROUGH // 60)} min {round(T_THROUGH % 60)} s", "12,742 km: the other side", "Thirty-eight minutes after you jumped, you float up on the other side, and stop. Grab the edge, or you fall all the way back.",
     ((f"{int(T_THROUGH // 60)} min {round(T_THROUGH % 60)} s", "one way"), ("0 km/h", "at the top")), "grab the edge, or fall back forever"),
    (f"{LP / 60:.0f} min", "London → Paris, 344 km", "And the strangest part: a straight tunnel from London to Paris takes forty-two minutes too. Short or long, every straight tunnel takes thirty-eight to forty-two minutes.",
     ((f"{LP / 60:.0f} min", "London → Paris"), (f"{T_THROUGH / 60:.0f} min", "through the middle")), "any straight tunnel: 38 to 42 minutes"),
]
HOOK = "What if you jumped into a tunnel straight through the Earth?"
OUTRO = "Assumptions: no air, no friction, no heat, and the Earth not spinning. Which what if next?"
ASSUME = "no air · no friction · no heat · Earth not spinning · real density (PREM)"
WHOLE = (2 * R / 0.94, 0.03)
FAR = (2 * R / 0.6, 0.55)  # the Earth small, low on the screen, under the text
CAMS = {"hook": FAR, 0: (36e3, 0.35), 1: (560e3, 0.12), 2: (3.5e6, 0.06), 3: WHOLE, 4: WHOLE, 5: WHOLE, "outro": FAR}

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp_log(a, b, u): return math.exp(math.log(a) * (1 - u) + math.log(b) * u)
def cam_at(a, b, u): return lerp_log(a[0], b[0], u), a[1] * (1 - u) + b[1] * u

def fill_circle(d, cx, cy, r, col):
    if r < 4000: d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col); return
    top, bot = [], []
    for x in range(-20, W + 21, 6):
        dx = x - cx
        if abs(dx) >= r: continue
        h = math.sqrt(r * r - dx * dx)
        top.append((x, max(-50, cy - h))); bot.append((x, min(H + 50, cy + h)))
    if len(top) > 1: d.polygon(top + bot[::-1], fill=col)

def scene(im, d, cam, ball_depth, k, show_chords=0.0):
    span, frac = cam; s = YS / span
    def y_of(depth): return Y0 + (depth + frac * span) * s
    # background: light sky, darkening to space as the camera grows
    a = min(1, max(0, math.log10(span / 1e6)))
    for y in range(0, H, 4):
        b = y / H; sky = [SKY1[c] * (1 - b) + SKY2[c] * b for c in range(3)]
        d.rectangle([0, y, W, y + 4], fill=tuple(int(SPACE[c] * a + sky[c] * (1 - a)) for c in range(3)))
    cy = y_of(R)
    if span < 2e5:  # Everest to scale, next to the tunnel
        ys = y_of(0); hh = 8849 * s; mx = 830
        d.polygon([(mx - hh * 1.3, ys), (mx, ys - hh), (mx + hh * 1.3, ys)], fill=(150, 160, 180))
        d.polygon([(mx - hh * 0.25, ys - hh * 0.8), (mx, ys - hh), (mx + hh * 0.25, ys - hh * 0.8)], fill=(250, 250, 255))
        if hh > 40: d.text((mx, ys - hh - 30), "Everest 8.8 km", font=font("Bold", 34), fill=INK, anchor="mm")
    for r_, col, _ in LAYERS: fill_circle(d, CX, cy, r_ * s, col)
    rs = R * s  # grass on the surface
    if rs < 4000: d.ellipse([CX - rs, cy - rs, CX + rs, cy + rs], outline=GROUND, width=6)
    if rs >= 4000:
        pts = [(x, cy - math.sqrt(rs * rs - (x - CX) ** 2)) for x in range(-20, W + 21, 6) if abs(x - CX) < rs]
        d.line(pts, fill=GROUND, width=10)
    # layer names on the right, where the band is thick enough
    for j, (r_, col, name) in enumerate(LAYERS):
        r_in = LAYERS[j + 1][0] if j + 1 < len(LAYERS) else 0
        if (r_ - r_in) * s < 60 or span > 1.6e7 or show_chords > 0: continue
        rm = (r_ + r_in) / 2 * s; xo = 150
        if name == "inner core": ly, xo = cy + 60, 14
        elif rm < xo + 10: continue
        else: ly = cy - math.sqrt(rm * rm - xo * xo)
        if Y0 - 20 < ly < Y0 + YS - 10:
            d.text((CX + xo, ly), name, font=font("Bold", 32), fill=INK, anchor="lm")
    # the Kola hole and the Space Station's height, to scale
    if span < 2e5:
        yk = y_of(12262)
        d.line([(330, y_of(0)), (330, yk)], fill=INK, width=4)
        if yk - y_of(0) > 40:
            d.text((310, yk - 10), "deepest hole", font=font("Bold", 32), fill=LIGHT, anchor="rb")
            d.text((310, yk + 26), "12.3 km", font=font("Bold", 32), fill=LIGHT, anchor="rb")
    if 1.5e5 < span < 1.2e6:
        yi = y_of(400e3)
        for x in range(40, 500, 28): d.line([(x, yi), (x + 14, yi)], fill=LIGHT, width=3)
        d.text((50, yi + 12), "as deep as the ISS is high", font=font("Bold", 30), fill=LIGHT, anchor="lt")
    # the tunnel
    y1, y2 = max(-10, y_of(0)), min(H + 10, y_of(2 * R))
    d.rectangle([CX - 9, y1, CX + 9, y2], fill=(40, 34, 40))
    # chords (last step): other straight tunnels and their times
    if show_chords > 0:
        rr = R * s
        a0 = math.radians(75)  # all start at one point; London-Paris is the tiny one at the top
        for j, (dist, lab) in enumerate(CHORDS):
            if show_chords < 0.25 * (j + 1): continue
            th = dist / R
            p1 = (CX + rr * math.cos(a0), cy - rr * math.sin(a0)); p2 = (CX + rr * math.cos(a0 - th), cy - rr * math.sin(a0 - th))
            d.line([p1, p2], fill=(40, 34, 40), width=12); d.line([p1, p2], fill=BALL, width=5)
            if j == 0:
                d.text((p2[0] + 10, p2[1] - 44), f"{lab}: {CHORD_T[0] / 60:.0f} min", font=font("Bold", 32), fill=LIGHT, anchor="mm")
            else:  # just below the far end, clear of the other chord
                d.text((p2[0] - 50, p2[1] + 42), f"{CHORD_T[j] / 60:.1f} min", font=font("Bold", 34), fill=INK, anchor="mm",
                       stroke_width=3, stroke_fill=LIGHT)
    # earlier steps: small ticks with their times
    last_y = -999
    for j in range(min(k, len(TIMES))):
        y = y_of(DEPTHS[j])
        if not (Y0 - 10 < y < Y0 + YS) or abs(y - last_y) < 44 or abs(y - y_of(0)) < 30 or abs(y - y_of(2 * R)) < 30: continue
        last_y = y
        d.line([(CX - 22, y), (CX + 22, y)], fill=LIGHT, width=4)
        d.text((CX - 30, y), STAGES[j][0], font=font("Bold", 32), fill=INK, anchor="rm", stroke_width=3, stroke_fill=LIGHT)
    if ball_depth is not None:
        y = y_of(ball_depth)
        d.ellipse([CX - 17, y - 17, CX + 17, y + 17], fill=BALL, outline=LIGHT, width=4)

def card(d, k):
    (v1, l1), (v2, l2) = STAGES[k][3]
    d.rounded_rectangle([90, 1515, W - 90, 1760], radius=40, fill=(255, 255, 255))
    for x, val, lab in ((W / 2 - 215, v1, l1), (W / 2 + 215, v2, l2)):
        d.text((x, 1572), val, font=font("ExtraBold", 60), fill=BALL, anchor="mm")
        d.text((x, 1628), lab, font=font("SemiBold", 30), fill=(90, 95, 110), anchor="mm")
    d.text((W / 2, 1705), STAGES[k][4], font=font("SemiBold", 42), fill=INK, anchor="mm")

def frame(args):
    i, plan = args
    t = i / FPS
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    if kind == "hook":
        scene(im, d, FAR, 0, 0)
        for j, part in enumerate(["you jumped into", "a tunnel through", "the Earth?"]):
            d.text((W / 2, 330 + j * 125), part, font=font("ExtraBold", 92), fill=LIGHT if j != 1 else BALL, anchor="mm")
        ink = LIGHT
    elif kind == "stage":
        prev = CAMS["hook"] if k == 0 else CAMS[k - 1]
        cam = cam_at(prev, CAMS[k], smooth(el / 0.9))
        u = smooth((el - 0.3) / 2.2)
        T0 = 0.0 if k == 0 else TIMES[k - 1]
        if k < 5:
            bd = depth_at(T0 + (TIMES[k] - T0) * u)
        else: bd = 2 * R
        scene(im, d, cam, bd, k, show_chords=(el - 0.8) / 3 if k == 5 else 0)
        ink = LIGHT if cam[0] > 3e6 else INK
        lab, sub = STAGES[k][0], STAGES[k][1]
        d.text((W / 2, 235), lab, font=font("ExtraBold", 112), fill=ink, anchor="mm")
        d.text((W / 2, 335), sub, font=font("SemiBold", 46), fill=BALL if k == 5 else ink, anchor="mm")
        if el > 1.3: card(d, k)
    else:
        cam = cam_at(WHOLE, FAR, smooth(el / 0.9))
        scene(im, d, cam, 2 * R, 6, show_chords=0)
        for j, part in enumerate(["Through the Earth:", f"{T_THROUGH / 60:.0f} minutes", "Which what if next?"]):
            d.text((W / 2, 300 + j * 140), part, font=font("ExtraBold", 80 if j != 1 else 120), fill=BALL if j == 1 else LIGHT, anchor="mm")
        ink = LIGHT
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=ink, anchor="mm")
    d.rectangle([0, 1800, W, H], fill=GROUND)
    d.text((W / 2, 1855), ASSUME, font=font("Medium", 28), fill=(20, 40, 20), anchor="mm")
    im.save(f"{D}/f/{i:05d}.jpg", quality=90)

def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))

def srt(lines_at, path):
    def ts(x):
        ms = int(round(x * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    open(path, "w").write("\n".join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{txt}\n" for i, (a, b, txt) in enumerate(lines_at)))

if __name__ == "__main__":
    os.makedirs(f"{D}/f", exist_ok=True); [os.remove(f"{D}/f/{f}") for f in os.listdir(f"{D}/f")]
    lines = [("hook", HOOK)] + [(f"s{i}", st[2]) for i, st in enumerate(STAGES)] + [("outro", OUTRO)]
    t = 0.0; plan = []; voice = []; subs = []
    for key, text in lines:
        p = f"{D}/{key}.mp3"
        if not os.path.exists(p): say(text, VOICE[0], p, speed=VOICE[1])
        L = dur(p); start = t
        lead = 0.15 if key == "hook" else 0.5
        voice.append((p, t + lead))
        parts = [x for x in re.split(r"(?<=[.?])\s+", text) if x]
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        t += L + lead + (1.0 if key == "s5" else 0.35)
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    if "--frames" in sys.argv: [frame((int(x * FPS), plan)) for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(","))]; print(plan); sys.exit()
    with Pool(4) as pool: list(pool.imap_unordered(frame, [(i, plan) for i in range(int(total * FPS))], chunksize=40))
    ins, flt = [], []
    for j, (p, at) in enumerate(voice):
        ins += ["-i", p]; flt.append(f"[{j}:a]adelay={int(at*1000)}|{int(at*1000)}[v{j}]")
    n = len(voice); ws = []
    SFX = "/home/user/ai-workflow/productions/blackbox/sfx/sfx_{}.mp3"
    for (s_, e, kind, k) in plan:
        if kind != "stage": continue
        fx = [("wind", s_ + 0.2, 0.3, 1.6), ("chime", s_ + 1.3, 0.35, 1.4)]  # a whoosh as you fall, a chime for the numbers
        if k == 2: fx.append(("drone", s_ + 0.4, 0.3, 2.5))  # the heavy core
        if k == 4: fx.append(("hit", s_ + 2.4, 0.4, 1.0))    # you stop at the top
        for name, at, vol, ln in fx:
            ins += ["-i", SFX.format(name)]
            flt.append(f"[{n + len(ws)}:a]atrim=0:{ln},afade=t=out:st={ln - 0.3}:d=0.3,volume={vol},adelay={int(at*1000)}|{int(at*1000)}[w{len(ws)}]"); ws.append(1)
    ins += ["-i", f"{D}/music.mp3"]; mi = n + len(ws)
    flt.append(f"[{mi}:a]aloop=loop=-1:size=2e9,atrim=0:{total:.2f},volume=0.12,afade=t=out:st={total-1.5:.2f}:d=1.5[m]")
    flt.append("".join(f"[v{j}]" for j in range(n)) + "".join(f"[w{j}]" for j in range(len(ws))) + f"[m]amix=inputs={n + len(ws) + 1}:normalize=0,atrim=0:{total:.2f},loudnorm=I=-14:TP=-1.5[a]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", ";".join(flt), "-map", "[a]", f"{D}/audio.wav"], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{D}/f/%05d.jpg", "-i", f"{D}/audio.wav", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-shortest", f"{D}/whatif_tunnel.mp4"], check=True)
    srt(subs, f"{D}/whatif_tunnel.srt")
    print("total", round(total, 1))
