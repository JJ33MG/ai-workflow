"""What If test Short (Jarne, 7 Dec): "What if your throw got twice as fast every second?" Numbers computed with a
round Earth, inverse-square gravity, no air, thrown at 45 degrees (physics.py / verified with velocity Verlet)."""
import math, os, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
from say import say
D = "/tmp/claude-0/whatif"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
def font(w, s): return ImageFont.truetype(F.format(w), s)
SKY1, SKY2, GROUND, INK, BALL, ACC = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60), (255, 200, 40)
GM, R = 3.986004418e14, 6371e3
VOICE = ("am_michael", 1.15)

# speed km/h, distance text, line (narration), on-screen comparison
STAGES = [
    (50, "20 m", "Fifty kilometres an hour. A normal throw. Twenty metres.", "a normal throw"),
    (100, "79 m", "A hundred. Seventy-nine metres. Almost a whole football pitch.", "≈ a football pitch"),
    (200, "315 m", "Two hundred. Three hundred and fifteen metres. As far as the Eiffel Tower is tall.", "= Eiffel Tower height"),
    (400, "1.3 km", "Four hundred. One point three kilometres.", "1.3 km in one throw"),
    (800, "5 km", "Eight hundred. Five kilometres, and it flies more than a kilometre high.", "1.3 km high"),
    (1600, "20 km", "Sixteen hundred. Twenty kilometres. At the top, it is higher than Mont Blanc.", "5 km high > Mont Blanc"),
    (3200, "81 km", "Thirty-two hundred. Eighty-one kilometres, twenty kilometres up. Higher than any airliner flies.", "20 km high > airliners"),
    (6400, "330 km", "Sixty-four hundred. About London to Paris. And at the top, eighty-four kilometres. Almost space.", "≈ London → Paris"),
    (12800, "1,427 km", "Twelve thousand eight hundred. London to Rome. It climbs almost as high as the Space Station.", "378 km high ≈ the ISS"),
    (25600, "7,596 km", "Twenty-five thousand six hundred. Seven and a half thousand kilometres. Forty-one minutes in the air.", "41 minutes in the air"),
    (51200, "∞", "Fifty-one thousand. It never comes back. Above forty thousand kilometres an hour, it escapes the Earth.", "escapes Earth"),
]
HOOK = "What if your throw got twice as fast, every second?"
OUTRO = "No air, and a perfect throw. In real life, the air would stop it far sooner. Which what if next?"

def path(kmh, n=240):
    """Trajectory points (x along ground in m, height in m) on a round Earth, as polar (angle, r)."""
    v = kmh / 3.6; x, y = 0.0, R; vx, vy = v * math.cos(math.pi / 4), v * math.sin(math.pi / 4)
    pts = [(0.0, R)]; dt = max(0.002, (v / 9.81) / 4000)
    def acc(x, y): r = math.hypot(x, y); a = -GM / r ** 3; return a * x, a * y
    ax, ay = acc(x, y); t = 0
    while t < 6000:
        x += vx * dt + .5 * ax * dt * dt; y += vy * dt + .5 * ay * dt * dt
        nx, ny = acc(x, y); vx += .5 * (ax + nx) * dt; vy += .5 * (ay + ny) * dt; ax, ay = nx, ny; t += dt
        pts.append((math.atan2(x, y), math.hypot(x, y)))
        if math.hypot(x, y) < R: break
    step = max(1, len(pts) // n)
    return pts[::step] + [pts[-1]]

PATHS = {}
def span_of(k):
    kmh = STAGES[k][0]
    if kmh > 40270: return 2.2e7
    pts = PATHS[kmh]; ang = max(p[0] for p in pts); top = max(p[1] for p in pts) - R
    return max(R * ang * 1.15, top * 2.6, 30)

# landmarks to scale (metres): what you see next to the throw
def landmarks(d, xy, s, k):
    kmh = STAGES[k][0]
    def lab(x, y, t): d.text((x, y), t, font=font("Bold", 34), fill=INK, anchor="mm")
    if kmh > 40270: return
    if kmh <= 800:  # football pitch (105 m) and the Eiffel Tower (330 m)
        x0, y0 = xy(0, R); px = 105 * s
        if px > 30: d.rectangle([x0 + 10 * s, y0 - 6, x0 + 115 * s, y0], fill=(240, 240, 240)); lab(x0 + 62 * s, y0 + 40, "pitch 105 m")
        tx = x0 + 300 * s; th = 330 * s
        if th > 40 and tx < W - 60:
            d.polygon([(tx - 40 * s, y0), (tx, y0 - th), (tx + 40 * s, y0)], outline=INK, width=4); lab(tx, y0 - th - 30, "Eiffel Tower")
    elif kmh <= 1600 and kmh > 800:  # Mont Blanc, 4,806 m
        x0, y0 = xy(0, R); mx = x0 + 0.62 * span_of(k) * s; mh = 4806 * s
        if mh > 20: d.polygon([(mx - mh * 1.6, y0), (mx, y0 - mh), (mx + mh * 1.6, y0)], fill=(140, 150, 170)); lab(mx, y0 - mh - 30, "Mont Blanc")
    elif kmh <= 3200:  # airliners cruise at about 11 km
        x0, y0 = xy(0, R); yy = y0 - 11000 * s
        d.line([(60, yy), (W - 60, yy)], fill=(255, 255, 255), width=3); lab(W - 260, yy - 28, "airliners ~11 km")
    else:  # edge of space (100 km) and the Space Station (~400 km)
        for h_, t_ in ((100e3, "edge of space 100 km"), (400e3, "Space Station ~400 km")):
            if kmh < 6400 and h_ > 1e5: continue
            r_ = (R + h_) * s; cx, cy = xy(0, 0)  # centre of the Earth on screen
            lx = 620; ly = cy - math.sqrt(max(0, r_ * r_ - (lx - cx) ** 2))
            if r_ - R * s > 8 and ly > 600:  # only when it fits below the speed
                d.arc([cx - r_, cy - r_, cx + r_, cy + r_], 200, 340, fill=(255, 255, 255), width=3)
                lab(lx, ly - 26, t_)

def scene(d, k, u, zoom):
    """Stage k, throw progress u (0..1); zoom eases from the last stage's view to this one."""
    kmh = STAGES[k][0]; escape = kmh > 40270
    span = span_of(k) if zoom >= 1 else math.exp(math.log(span_of(max(0, k - 1))) * (1 - zoom) + math.log(span_of(k)) * zoom)
    s = 860 / span
    curved = span > 2e5
    gx0, gy0 = (110, 1350) if not escape else (540, 1250)
    if curved:
        cx, cy, rr = gx0, gy0 + R * s, R * s
        if escape: cx, cy = 540, 1250 + R * s
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=GROUND)
    else:
        d.rectangle([0, gy0, W, H], fill=GROUND)
    def xy(a, r):
        if curved: return (gx0 + math.sin(a) * r * s, gy0 + R * s - math.cos(a) * r * s)
        return (gx0 + a * R * s, gy0 - (r - R) * s)
    landmarks(d, xy, s, k)
    for j in range(k):  # the earlier throws, now small
        q = PATHS.get(STAGES[j][0])
        if q: d.line([xy(*p) for p in q], fill=(255, 255, 255, 120), width=3)
    if escape:
        n = int(u * 80); x, y = gx0, gy0
        pts = [(x + i * 13 * math.cos(math.radians(50)), y - i * 13 * math.sin(math.radians(50)) - (i / 80) ** 2 * 200) for i in range(n + 1)]
        if len(pts) > 1: d.line(pts, fill=(255, 255, 255), width=6)
        bx, by = pts[-1]
    else:
        pts = PATHS[kmh]; n = max(2, int(len(pts) * u)); line = [xy(*p) for p in pts[:n]]
        d.line(line, fill=(255, 255, 255), width=7); bx, by = line[-1]
    d.ellipse([bx - 16, by - 16, bx + 16, by + 16], fill=BALL, outline=INK, width=3)
    if not escape and span < 2e4:
        d.line([(gx0 - 20, gy0), (gx0 - 20, gy0 - 60)], fill=INK, width=8)
        d.ellipse([gx0 - 36, gy0 - 96, gx0 - 4, gy0 - 64], fill=INK)

def frame(args):
    i, plan = args
    t = i / FPS
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    for y in range(H):
        a = y / H; d.line([(0, y), (W, y)], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]
    d.text((W / 2, 150), "WHAT IF…", font=font("ExtraBold", 54), fill=INK, anchor="mm")
    if kind == "hook":
        for j, part in enumerate(["your throw got", "twice as fast", "every second?"]):
            d.text((W / 2, 520 + j * 130), part, font=font("ExtraBold", 110), fill=INK if j != 1 else BALL, anchor="mm")
        d.rectangle([0, 1350, W, H], fill=GROUND)
    elif kind == "stage":
        el = t - seg[0]; zoom = min(1, el / 0.7); zoom = zoom * zoom * (3 - 2 * zoom)
        u = min(1, max(0, el - 0.5) / max(0.8, (seg[1] - seg[0]) * 0.7))
        scene(d, k, u, zoom)
        kmh, dist, _, cmp_ = STAGES[k]
        d.text((W / 2, 330), f"{kmh:,} km/h".replace(",", " "), font=font("ExtraBold", 120), fill=INK, anchor="mm")
        d.text((W / 2, 440), f"second {k + 1}", font=font("SemiBold", 44), fill=(60, 70, 100), anchor="mm")
        if u > 0.85:
            d.rounded_rectangle([140, 1480, W - 140, 1700], radius=40, fill=(255, 255, 255))
            d.text((W / 2, 1550), dist, font=font("ExtraBold", 96), fill=BALL, anchor="mm")
            d.text((W / 2, 1650), cmp_, font=font("SemiBold", 48), fill=INK, anchor="mm")
    else:
        for j, part in enumerate(["No air. Perfect throw.", "Real life: much shorter.", "Which what if next?"]):
            d.text((W / 2, 640 + j * 120), part, font=font("ExtraBold", 72), fill=INK, anchor="mm")
        d.rectangle([0, 1350, W, H], fill=GROUND)
    d.text((W / 2, 1830), "round Earth · no air · 45° throw", font=font("Medium", 34), fill=(30, 50, 30), anchor="mm")
    im.save(f"{D}/f/{i:05d}.jpg", quality=90)

def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))

if __name__ == "__main__":
    for f_ in os.listdir(D):
        if f_.endswith(".mp3") and f_ != "music.mp3": os.remove(f"{D}/{f_}")  # new speed: speak again
    os.makedirs(f"{D}/f", exist_ok=True); [os.remove(f"{D}/f/{f}") for f in os.listdir(f"{D}/f")]
    for st in STAGES:
        if st[0] < 40270: PATHS[st[0]] = path(st[0])
    lines = [("hook", HOOK)] + [(f"s{i}", st[2]) for i, st in enumerate(STAGES)] + [("outro", OUTRO)]
    t = 0.0; plan = []; voice = []
    for key, text in lines:
        p = f"{D}/{key}.mp3"
        if not os.path.exists(p): say(text, VOICE[0], p, speed=VOICE[1])
        L = dur(p); start = t
        voice.append((p, t + 0.15)); t += L + 0.35
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    with Pool(4) as pool: list(pool.imap_unordered(frame, [(i, plan) for i in range(int(total * FPS))], chunksize=40))
    # audio: voice, a whoosh on every throw, music low underneath
    ins, flt = [], []
    for j, (p, at) in enumerate(voice):
        ins += ["-i", p]; flt.append(f"[{j}:a]adelay={int(at*1000)}|{int(at*1000)}[v{j}]")
    n = len(voice); ws = []
    for j, (s, e, kind, k) in enumerate(plan):
        if kind == "stage":
            ins += ["-i", "/home/user/ai-workflow/productions/blackbox/sfx/sfx_wind.mp3"]
            flt.append(f"[{n + len(ws)}:a]atrim=0:1.2,afade=t=out:st=0.8:d=0.4,volume=0.35,adelay={int(s*1000)}|{int(s*1000)}[w{len(ws)}]"); ws.append(1)
    ins += ["-i", f"{D}/music.mp3"]; mi = n + len(ws)
    flt.append(f"[{mi}:a]aloop=loop=-1:size=2e9,atrim=0:{total:.2f},volume=0.12,afade=t=out:st={total-1.5:.2f}:d=1.5[m]")
    flt.append("".join(f"[v{j}]" for j in range(n)) + "".join(f"[w{j}]" for j in range(len(ws))) + f"[m]amix=inputs={n + len(ws) + 1}:normalize=0,atrim=0:{total:.2f},loudnorm=I=-14:TP=-1.5[a]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", ";".join(flt), "-map", "[a]", f"{D}/audio.wav"], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{D}/f/%05d.jpg", "-i", f"{D}/audio.wav", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-shortest", f"{D}/whatif_throw.mp4"], check=True)
    print("total", round(total, 1))
