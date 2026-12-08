"""What If 2 (8 Dec): "What if you dropped a ball ten times higher, every step?" From 1 m to the Moon's distance.
Fall time and impact speed with no air, Earth not spinning, gravity weakening with distance (GM/r^2); computed two ways
in physics_drop.py (closed-form radial free fall and velocity Verlet agree). GM and Earth radius: NASA Earth fact sheet;
Moon distance 384,400 km (NASA, mean); escape speed from the surface sqrt(2GM/R) = 40,270 km/h."""
import math, os, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, "/tmp/claude-0/tts")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from say import say
from physics_drop import exact
D = "/tmp/claude-0/whatif2"; W, H, FPS = 1080, 1920, 30
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
def font(w, s): return ImageFont.truetype(F.format(w), s)
SKY1, SKY2, SPACE, GROUND, INK, BALL = (110, 170, 255), (200, 228, 255), (14, 18, 40), (96, 170, 90), (20, 24, 40), (255, 90, 60)
R = 6.371e6
VOICE = ("am_michael", 1.15)
GROUND_Y, TOP_Y = 1400, 600

# height (m), label, narration, comparison on the card
STAGES = [
    (1, "1 m", "One metre. Half a second. Sixteen kilometres an hour.", "a jump off a chair"),
    (10, "10 m", "Ten metres, a three-storey house. Fifty kilometres an hour.", "a 3-storey house"),
    (100, "100 m", "A hundred metres, Big Ben. A hundred and sixty.", "≈ Big Ben's tower"),
    (1e3, "1 km", "One kilometre. Fourteen seconds. Five hundred kilometres an hour.", "> Burj Khalifa (828 m)"),
    (1e4, "10 km", "Ten kilometres, where airliners fly. It hits faster than sound.", "faster than sound"),
    (1e5, "100 km", "A hundred kilometres, the edge of space. Five thousand kilometres an hour.", "the edge of space"),
    (1e6, "1,000 km", "A thousand, above the Space Station. Eight and a half minutes of falling.", "above the ISS (~400 km)"),
    (1e7, "10,000 km", "Ten thousand. Almost an hour. Thirty-one thousand kilometres an hour.", "almost 1 hour of falling"),
    (1e8, "100,000 km", "A hundred thousand. Nearly seventeen hours. Thirty-nine thousand.", "nearly 17 hours"),
    (3.844e8, "384,400 km", "As far as the Moon. Five days of falling. And it hits at just under forty thousand. Hardly faster than before.", "as far as the Moon"),
]
HOOK = "What if you dropped a ball ten times higher, every time?"
OUTRO = "From any height, it can never hit faster than about forty thousand kilometres an hour: the escape speed. Which what if next?"

def fmt_time(t):
    if t < 60: return f"{t:.1f} s" if t < 10 else f"{t:.0f} s"
    if t < 3600: return f"{t / 60:.1f} min"
    if t < 86400 * 2: return f"{t / 3600:.1f} h"
    return f"{t / 86400:.1f} days"

# landmarks (height in m, label); drawn when they fit
MARKS = [(0.75, "table"), (10, "house"), (96, "Big Ben"), (828, "Burj Khalifa"), (8849, "Everest"), (11000, "airliners"),
         (1e5, "edge of space"), (4e5, "ISS"), (2.02e7, "GPS satellites")]

def scene(d, k, u, zoom):
    h = STAGES[k][0]
    hp = STAGES[max(0, k - 1)][0]
    span = math.exp(math.log(hp * 1.15) * (1 - zoom) + math.log(h * 1.15) * zoom)
    s = (GROUND_Y - TOP_Y) / span  # pixels per metre
    space = span > 8e4
    if space:  # dark sky above the atmosphere, fading in, over the whole frame
        a = min(1, math.log10(span / 8e4) / 1.5)
        for y in range(0, H, 4):
            b = min(1, y / H)
            col = tuple(int((SPACE[c] * a + (SKY1[c] * (1 - b) + SKY2[c] * b) * (1 - a))) for c in range(3))
            d.rectangle([0, y, W, y + 4], fill=col)
    r = R * s
    if r < 4000:  # the Earth as a ball once it fits
        cx, cy = W / 2, GROUND_Y + r
        rr = max(r, 10)
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=GROUND)
    else:
        d.rectangle([0, GROUND_Y, W, H], fill=GROUND)
    def y_of(m): return GROUND_Y - m * s
    for m, lab in MARKS:
        y = y_of(m)
        if GROUND_Y - y < 26 or y < TOP_Y - 20: continue
        d.line([(120, y), (W - 120, y)], fill=(255, 255, 255), width=2)
        d.text((W - 130, y - 8), lab, font=font("Bold", 34), fill=INK if not space else (230, 235, 245), anchor="rb")
    for j in range(k):  # earlier drops, small
        y = y_of(STAGES[j][0])
        if GROUND_Y - y > 6: d.ellipse([200 - 9, y - 9, 200 + 9, y + 9], fill=(255, 170, 150))
    if k == len(STAGES) - 1:  # the Moon at the top
        my = y_of(h); mr = max(24, 1.7374e6 * s)
        d.ellipse([W / 2 - mr, my - 40 - mr, W / 2 + mr, my - 40 + mr], fill=(220, 220, 210))
        d.text((W / 2 + mr + 20, my - 40), "the Moon", font=font("Bold", 36), fill=(230, 235, 245), anchor="lm")
    by = y_of(h) + (GROUND_Y - y_of(h)) * (u * u)  # falls faster and faster
    d.line([(W / 2, y_of(h)), (W / 2, by)], fill=(255, 255, 255), width=4)
    d.ellipse([W / 2 - 18, by - 18, W / 2 + 18, by + 18], fill=BALL, outline=INK, width=3)

def frame(args):
    i, plan = args
    t = i / FPS
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    for y in range(H):
        a = y / H; d.line([(0, y), (W, y)], fill=tuple(int(SKY1[c] * (1 - a) + SKY2[c] * a) for c in range(3)))
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]
    dark = kind == "stage" and STAGES[k][0] >= 1e5
    ink = (235, 240, 250) if dark else INK
    if kind == "hook":
        for j, part in enumerate(["you dropped a ball", "10× higher", "every time?"]):
            d.text((W / 2, 560 + j * 130), part, font=font("ExtraBold", 100), fill=INK if j != 1 else BALL, anchor="mm")
        d.rectangle([0, GROUND_Y, W, H], fill=GROUND)
    elif kind == "stage":
        el = t - seg[0]; zoom = min(1, el / 0.7); zoom = zoom * zoom * (3 - 2 * zoom)
        u = min(1, max(0, el - 0.6) / max(0.8, (seg[1] - seg[0]) * 0.6))
        scene(d, k, u, zoom)
        h, lab, _, cmp_ = STAGES[k]
        d.text((W / 2, 300), lab, font=font("ExtraBold", 120), fill=ink, anchor="mm")
        d.text((W / 2, 410), f"drop {k + 1} · 10× higher", font=font("SemiBold", 44), fill=ink, anchor="mm")
        if u > 0.95:
            t_, v_ = exact(h)
            d.rounded_rectangle([110, 1470, W - 110, 1720], radius=40, fill=(255, 255, 255))
            d.text((W / 2, 1545), f"{fmt_time(t_)} · {v_ * 3.6:,.0f} km/h", font=font("ExtraBold", 74), fill=BALL, anchor="mm")
            d.text((W / 2, 1650), cmp_, font=font("SemiBold", 50), fill=INK, anchor="mm")
    else:
        for j, part in enumerate(["Speed limit:", "40,270 km/h", "the escape speed", "Which what if next?"]):
            d.text((W / 2, 560 + j * 120), part, font=font("ExtraBold", 80 if j != 1 else 110), fill=BALL if j == 1 else INK, anchor="mm")
        d.rectangle([0, GROUND_Y, W, H], fill=GROUND)
    d.text((W / 2, 150), "WHAT IF…", font=font("ExtraBold", 54), fill=ink, anchor="mm")
    far = kind == "stage" and STAGES[k][0] >= 1e7  # the Earth is a small ball: dark space at the bottom too
    d.text((W / 2, 1840), "no air · Earth not spinning · gravity weakens with height", font=font("Medium", 32), fill=(215, 222, 238) if far else (30, 50, 30), anchor="mm")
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
        voice.append((p, t + 0.15)); subs.append((t + 0.15, t + 0.15 + L, text)); t += L + 0.35
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t + 0.5
    with Pool(4) as pool: list(pool.imap_unordered(frame, [(i, plan) for i in range(int(total * FPS))], chunksize=40))
    ins, flt = [], []
    for j, (p, at) in enumerate(voice):
        ins += ["-i", p]; flt.append(f"[{j}:a]adelay={int(at*1000)}|{int(at*1000)}[v{j}]")
    n = len(voice); ws = []
    for (s_, e, kind, k) in plan:
        if kind == "stage":  # a whoosh as the ball falls, a thud as it lands
            for fx, at, vol, ln in (("wind", s_ + 0.6, 0.35, 1.4), ("hit", s_ + 0.6 + max(0.8, (e - s_) * 0.6), 0.5, 0.8)):
                ins += ["-i", f"/home/user/ai-workflow/productions/blackbox/sfx/sfx_{fx}.mp3"]
                flt.append(f"[{n + len(ws)}:a]atrim=0:{ln},afade=t=out:st={ln - 0.3}:d=0.3,volume={vol},adelay={int(at*1000)}|{int(at*1000)}[w{len(ws)}]"); ws.append(1)
    ins += ["-i", f"{D}/music.mp3"]; mi = n + len(ws)
    flt.append(f"[{mi}:a]aloop=loop=-1:size=2e9,atrim=0:{total:.2f},volume=0.12,afade=t=out:st={total-1.5:.2f}:d=1.5[m]")
    flt.append("".join(f"[v{j}]" for j in range(n)) + "".join(f"[w{j}]" for j in range(len(ws))) + f"[m]amix=inputs={n + len(ws) + 1}:normalize=0,atrim=0:{total:.2f},loudnorm=I=-14:TP=-1.5[a]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", ";".join(flt), "-map", "[a]", f"{D}/audio.wav"], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{D}/f/%05d.jpg", "-i", f"{D}/audio.wav", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21", "-preset", "veryfast", "-c:a", "aac", "-b:a", "160k", "-shortest", f"{D}/whatif_drop.mp4"], check=True)
    srt(subs, f"{D}/whatif_drop.srt")
    print("total", round(total, 1))
