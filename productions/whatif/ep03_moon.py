"""What If 3 (9 Dec): "What if the Moon came twice as close, again and again?" From 384,400 km down to 12,012 km.
Per step: the month (Kepler), the ocean tide (equilibrium tide, exact tidal potential), the Moon's size in the sky and
when it rises; at 12,012 km it is inside the Roche limit (18,400 km) and breaks into a ring. Every number computed two
ways in physics_moon.py. Values: NASA Earth and Moon fact sheets, G from CODATA 2018 (NIST). GPS orbit 26,560 km
(GPS.gov), geostationary 42,164 km (computed from the sidereal day).
Top half: the orbit to scale in dark space, the camera zooming in each step. Bottom half: the daytime sky with the Moon
to scale in degrees (earlier sizes as thin rings), a 10-degree ruler (a fist at arm's length) that shrinks as the
camera zooms out."""
import math, os, random, re, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from physics_moon import D0, R, RM, month, tide_exact, size_deg, moonrise_h, roche
D = "/tmp/claude-0/whatif3"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
def font(w, s): return ImageFont.truetype(F.format(w), s)
SKY1, SKY2, SPACE, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (14, 18, 40), (96, 170, 90), (20, 24, 40), (255, 90, 60)
LIGHT, RING, MOON, MARE = (235, 240, 250), (90, 110, 160), (226, 226, 214), (190, 190, 180)
VOICE = ("am_michael", 1.15)
SPLIT, HORIZON = 1010, 1790          # space above SPLIT, sky down to HORIZON, then the ground
CX, CY, RMAX = 540, 690, 290         # the orbit map
SX, SY, SKYPX = 540, 1250, 300       # the Moon in the sky: centre and target diameter in px
GPS, GEO = 2.656e7, 4.2164e7

def fmt_month(d):
    T = month(d) / 3600
    return f"{T / 24:.1f} days" if T >= 48 else f"{T:.0f} hours" if T >= 20 else f"{T:.1f} hours"
def fmt_tide(d):
    h = tide_exact(d)
    return f"{h:.1f} m" if h < 10 else f"{h:.0f} m" if h < 100 else f"{round(h, -2):.0f} m" if h < 1000 else f"{h / 1000:.1f} km"

# label, multiplier line, narration, comparison on the card
STAGES = [
    ("384,400 km", "the Moon today", "Today it is three hundred and eighty-four thousand kilometres away. A month lasts twenty-seven days, and the tide is about half a metre.", "size: a pea at arm's length"),
    ("192,200 km", "2× closer", "Twice as close. A month of under ten days. Tides of four metres, as high as a double-decker bus.", "tide ≈ a double-decker bus"),
    ("96,100 km", "4× closer", "Four times closer. As wide as your thumb at arm's length. Tides of thirty-six metres, a twelve-storey building.", "tide ≈ a 12-storey building"),
    ("48,050 km", "8× closer", "Eight times closer. Three-hundred-metre tides, almost the Eiffel Tower. And it rises only once every six days.", "tide ≈ the Eiffel Tower (330 m)"),
    ("24,025 km", "16× closer", "Sixteen times closer, nearer than the GPS satellites. It circles Earth in ten hours, faster than Earth turns. So the Moon now rises in the west.", "faster than Earth turns: rises in the WEST"),
    ("12,012 km", "32× closer", "One more step, and Earth's pull tears the Moon apart. It becomes a ring around the Earth, like Saturn's.", "inside it, the Moon is torn into a ring"),
]
DIST = [D0 / 2 ** k for k in range(len(STAGES))]
HOOK = "What if the Moon came twice as close, again and again?"
OUTRO = "Assumptions: no Sun, a circular orbit, simple ocean tides. Which what if next?"
ASSUME = "no Sun · circular orbit · simple equilibrium tides · Moon held by its own gravity"
ROCHE_KM = round(roche()[0] / 1e5) * 100  # 18,365 km -> 18,400

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def lerp_log(a, b, u): return math.exp(math.log(a) * (1 - u) + math.log(b) * u)

def background():
    im = Image.new("RGB", (W, H), SPACE); d = ImageDraw.Draw(im); rnd = random.Random(3)
    for _ in range(140):
        x, y, s = rnd.randrange(W), rnd.randrange(SPLIT - 10), rnd.choice((1, 1, 2, 2, 3))
        c = rnd.randrange(120, 230); d.ellipse([x - s / 2, y - s / 2, x + s / 2, y + s / 2], fill=(c, c, min(255, c + 20)))
    for y in range(SPLIT, HORIZON):
        a = (y - SPLIT) / (HORIZON - SPLIT); d.line([(0, y), (W, y)], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
    d.rectangle([0, HORIZON, W, H], fill=GROUND)
    return im
BG = background()

def frags(n=70):
    rnd = random.Random(7); out = []
    while len(out) < n:  # pieces start inside the Moon's disc
        p, q = rnd.uniform(-1, 1), rnd.uniform(-1, 1)
        if p * p + q * q <= 0.8: out.append((p, q, rnd.uniform(0.4, 1)))
    return out
FR = frags()

def orbit_map(d, k, el, breakup):
    """Top half: Earth, landmark orbits and the Moon (the red ball) to scale; the camera ends with the previous orbit at the edge."""
    span_to = DIST[k - 1] if k > 0 else D0 * 1.15
    span_from = DIST[k - 2] if k > 1 else D0 * 1.15
    span = lerp_log(span_from, span_to, smooth(el / 0.9))
    s = RMAX / span
    dist = lerp_log(DIST[max(0, k - 1)], DIST[k], smooth((el - 0.2) / 1.1))
    for rr, lab, ang in ((GEO, "geostationary", 150), (GPS, "GPS satellites", 208)):
        r = rr * s
        if r > RMAX + 15: continue
        d.ellipse([CX - r, CY - r, CX + r, CY + r], outline=RING, width=2)
        if r > 95:
            a = math.radians(ang); up = ang < 180
            d.text((CX + r * math.cos(a) - 8, CY - r * math.sin(a) + (-8 if up else 8)), lab, font=font("SemiBold", 30), fill=(160, 175, 215), anchor="rb" if up else "rt")
    for j in range(k):  # earlier orbits, thin, where they still fit
        r = DIST[j] * s
        if r <= RMAX + 15: d.ellipse([CX - r, CY - r, CX + r, CY + r], outline=(120, 70, 70), width=2)
    re = max(5, R * s)
    d.ellipse([CX - re, CY - re, CX + re, CY + re], fill=GROUND)
    if re > 60: d.text((CX, CY), "Earth", font=font("Bold", 36), fill=INK, anchor="mm")
    else: d.text((CX, CY + re + 28), "Earth", font=font("Bold", 32), fill=LIGHT, anchor="mm")
    r = dist * s; d.ellipse([CX - r, CY - r, CX + r, CY + r], outline=(200, 120, 110), width=2)
    a0 = math.radians(25); mr = max(13, RM * s)
    if breakup > 0:  # pieces spread round the orbit
        for (p, q, z) in FR:
            a = a0 + p * math.pi * breakup; rr = r + q * (mr + 6) * (0.4 + breakup)
            fs = max(2.5, mr * 0.28 * z * (1 - 0.5 * breakup))
            x, y = CX + rr * math.cos(a), CY - rr * math.sin(a)
            d.ellipse([x - fs, y - fs, x + fs, y + fs], fill=BALL if z > 0.7 else (230, 160, 150))
    else:
        x, y = CX + r * math.cos(a0), CY - r * math.sin(a0)
        d.ellipse([x - mr, y - mr, x + mr, y + mr], fill=BALL, outline=INK, width=3)
        d.text((x + mr + 14, y), "Moon", font=font("Bold", 34), fill=LIGHT, anchor="lm")

def sky_moon(d, k, el, breakup):
    """Bottom half: the Moon overhead, to scale in degrees; the camera zooms out once the Moon gets too big."""
    deg = lambda j: size_deg(DIST[j])
    scale_of = lambda j: min(60, SKYPX / deg(j))
    sc = scale_of(k) if k == 0 else scale_of(k - 1) + (scale_of(k) - scale_of(k - 1)) * smooth(el / 1.2)
    size = deg(k) if k == 0 else lerp_log(deg(k - 1), deg(k), smooth((el - 0.2) / 1.1))
    r = size * sc / 2
    if breakup > 0:  # a band of pieces stretching across the sky
        for (p, q, z) in FR:
            x = SX + p * (r * (1 - breakup) + breakup * 760); y = SY + q * r * (1 - 0.6 * breakup) + 0.00035 * (x - SX) ** 2 * breakup
            fs = max(3, r * 0.22 * z * (1 - 0.6 * breakup))
            if -20 < x < W + 20 and y < HORIZON - 160: d.ellipse([x - fs, y - fs, x + fs, y + fs], fill=MOON if z < 0.8 else MARE)
    else:
        d.ellipse([SX - r, SY - r, SX + r, SY + r], fill=MOON)
        for (mx, my, mr_) in ((-0.3, -0.25, 0.22), (0.15, -0.1, 0.18), (0.05, 0.35, 0.14), (-0.35, 0.2, 0.1)):
            if r > 12: d.ellipse([SX + mx * r - mr_ * r, SY + my * r - mr_ * r, SX + mx * r + mr_ * r, SY + my * r + mr_ * r], fill=MARE)
    for j in range(k):  # earlier sizes as thin rings, on top
        rj = deg(j) * sc / 2
        if rj > 3 and not breakup: d.ellipse([SX - rj, SY - rj, SX + rj, SY + rj], outline=(110, 120, 150), width=2)
    # the ruler: 10 degrees, about a fist at arm's length
    L = 10 * sc; y = 1452
    d.line([(SX - L / 2, y), (SX + L / 2, y)], fill=INK, width=3)
    for x in (SX - L / 2, SX + L / 2): d.line([(x, y - 12), (x, y + 12)], fill=INK, width=3)
    d.text((SX, y + 34), "10° ≈ your fist at arm's length", font=font("SemiBold", 32), fill=INK, anchor="mm")

def card(d, k):
    dk = DIST[k]
    d.rounded_rectangle([90, 1515, W - 90, 1760], radius=40, fill=(255, 255, 255))
    if k == len(STAGES) - 1:
        d.text((W / 2, 1590), f"Roche limit: {ROCHE_KM:,} km", font=font("ExtraBold", 64), fill=BALL, anchor="mm")
    else:
        for x, val, lab in ((W / 2 - 215, fmt_month(dk), "one orbit (a month)"), (W / 2 + 215, fmt_tide(dk), "ocean tide")):
            d.text((x, 1572), val, font=font("ExtraBold", 66), fill=BALL, anchor="mm")
            d.text((x, 1628), lab, font=font("SemiBold", 30), fill=(90, 95, 110), anchor="mm")
    d.text((W / 2, 1705), STAGES[k][3], font=font("SemiBold", 44), fill=INK, anchor="mm")

def frame(args):
    i, plan = args
    t = i / FPS
    im = BG.copy(); d = ImageDraw.Draw(im)
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    last = len(STAGES) - 1
    if kind == "hook":
        for j, part in enumerate(["the Moon came", "2× closer", "again and again?"]):
            d.text((W / 2, 420 + j * 140), part, font=font("ExtraBold", 100), fill=LIGHT if j != 1 else BALL, anchor="mm")
        sky_moon(d, 0, 0, 0)
    elif kind == "stage":
        brk = smooth((el - 1.6) / max(1, seg[1] - seg[0] - 2.2)) if k == last else 0
        orbit_map(d, k, el, brk); sky_moon(d, k, el, brk)
        lab, mult = STAGES[k][0], STAGES[k][1]
        d.text((W / 2, 235), lab, font=font("ExtraBold", 112), fill=LIGHT, anchor="mm")
        d.text((W / 2, 335), mult, font=font("SemiBold", 46), fill=BALL if k else LIGHT, anchor="mm")
        if el > 1.3: card(d, k)
    else:
        for j, part in enumerate(["Closer than", f"{ROCHE_KM:,} km", "and the Moon breaks", "Which what if next?"]):
            d.text((W / 2, 330 + j * 130), part, font=font("ExtraBold", 76 if j != 1 else 110), fill=BALL if j == 1 else LIGHT, anchor="mm")
        sky_moon(d, last, 99, 1)
    d.text((W / 2, 110), "WHAT IF…", font=font("ExtraBold", 54), fill=LIGHT, anchor="mm")
    d.text((W / 2, 1855), ASSUME, font=font("Medium", 28), fill=(30, 50, 30), anchor="mm")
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
        lead = 0.15 if key == "hook" else 0.5  # a beat for the zoom before the voice
        voice.append((p, t + lead))
        parts = [x for x in re.split(r"(?<=[.?])\s+", text) if x]  # one caption per sentence
        c0 = t + lead; n_ch = sum(len(x) for x in parts)
        for x in parts: subs.append((c0, c0 + L * len(x) / n_ch, x)); c0 += L * len(x) / n_ch
        t += L + lead + (1.6 if key == f"s{len(STAGES) - 1}" else 0.35)  # time to watch the Moon break up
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
        fx = [("wind", s_ + 0.1, 0.3, 1.3), ("chime", s_ + 1.3, 0.35, 1.4)]  # a whoosh as the Moon moves in, a chime for the numbers
        if k == len(STAGES) - 1: fx.append(("hit", s_ + 1.6, 0.55, 2.5))      # the break-up
        for name, at, vol, ln in fx:
            ins += ["-i", SFX.format(name)]
            flt.append(f"[{n + len(ws)}:a]atrim=0:{ln},afade=t=out:st={ln - 0.3}:d=0.3,volume={vol},adelay={int(at*1000)}|{int(at*1000)}[w{len(ws)}]"); ws.append(1)
    ins += ["-i", f"{D}/music.mp3"]; mi = n + len(ws)
    flt.append(f"[{mi}:a]aloop=loop=-1:size=2e9,atrim=0:{total:.2f},volume=0.12,afade=t=out:st={total-1.5:.2f}:d=1.5[m]")
    flt.append("".join(f"[v{j}]" for j in range(n)) + "".join(f"[w{j}]" for j in range(len(ws))) + f"[m]amix=inputs={n + len(ws) + 1}:normalize=0,atrim=0:{total:.2f},loudnorm=I=-14:TP=-1.5[a]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", ";".join(flt), "-map", "[a]", f"{D}/audio.wav"], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{D}/f/%05d.jpg", "-i", f"{D}/audio.wav", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-shortest", f"{D}/whatif_moon.mp4"], check=True)
    srt(subs, f"{D}/whatif_moon.srt")
    print("total", round(total, 1))
