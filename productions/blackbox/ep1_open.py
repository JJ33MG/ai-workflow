"""The Black Box Files, episode 1 'The Gimli Glider': the cold open (about 75 s), to test look, voice and pace (30 Nov).
Facts: Final Report of the Board of Inquiry (Lockwood, April 1985) and its summaries."""
import json, math, os, subprocess, urllib.request
from PIL import Image, ImageDraw, ImageFont

W, H, S, FPS = 1920, 1080, 2, 30
DIR = "/tmp/claude-0/blackbox/e1"; os.makedirs(DIR + "/f", exist_ok=True)
BG, PAPER, LINE, AMBER, RED, DIM, BLUE = (14, 18, 28), (226, 222, 210), (205, 214, 228), (255, 176, 46), (232, 72, 60), (90, 100, 120), (70, 120, 190)
FONT = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"
_f = {}
def font(w, s, mono=False):
    k = (w, s, mono)
    if k not in _f: _f[k] = ImageFont.truetype(MONO if mono else FONT.format(w), int(s * S))
    return _f[k]
def Q(x, y): return (x * S, y * S)
def ease(x): x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)
HDR = {"xi-api-key": "proxy-injected", "content-type": "application/json"}
NARRATOR = "onwK4e9ZLuTAKqWW03F9"  # Daniel: steady British broadcaster

def say(key, txt):
    path = f"{DIR}/{key}.mp3"
    if not os.path.exists(path):
        body = json.dumps({"text": txt, "model_id": "eleven_multilingual_v2", "voice_settings": {"stability": 0.55, "similarity_boost": 0.8, "style": 0.25, "use_speaker_boost": True}}).encode()
        req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{NARRATOR}?output_format=mp3_44100_128", data=body, headers=HDR)
        with urllib.request.urlopen(req, timeout=90) as r: open(path, "wb").write(r.read())
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]))

def sfx(key, prompt, seconds):
    path = f"{DIR}/sfx_{key}.mp3"
    if not os.path.exists(path):
        body = json.dumps({"text": prompt, "duration_seconds": seconds, "prompt_influence": 0.6}).encode()
        req = urllib.request.Request("https://api.elevenlabs.io/v1/sound-generation", data=body, headers=HDR)
        with urllib.request.urlopen(req, timeout=120) as r: open(path, "wb").write(r.read())
    return path

LINES = [
    ("n1", "July the twenty-third, nineteen eighty-three. Forty-one thousand feet above northern Ontario."),
    ("n2", "Air Canada Flight 143. A brand-new Boeing 767, with sixty-one passengers and eight crew, on its way to Edmonton."),
    ("n3", "Then a warning tone fills the cockpit. Low fuel pressure. Left engine."),
    ("n4", "Then the right. And then, a silence no airline pilot ever wants to hear. Both engines have stopped."),
    ("n5", "According to the flight computer, there was plenty of fuel on board. The flight computer was wrong."),
    ("n6", "Because somewhere between Montreal and this cockpit, one small number had slipped through. One point seven seven."),
    ("n7", "Pounds had become kilograms. And Flight 143 had taken off with less than half the fuel it needed."),
    ("n8", "What happened next is one of the most remarkable landings in aviation history. On an old air force runway that, that very evening, was full of families watching a car race."),
    ("n9", "This is the story of the Gimli Glider."),
]

# ---------- drawing ----------
def grid(d):
    d.rectangle([Q(0, 0), Q(W, H)], fill=BG)
    for x in range(0, W, 80): d.line([Q(x, 0), Q(x, H)], fill=(22, 28, 42), width=S)
    for y in range(0, H, 80): d.line([Q(0, y), Q(W, y)], fill=(22, 28, 42), width=S)

def stamp(d, txt, x=60, y=50):
    d.text(Q(x, y), txt, font=font("Bold", 22, mono=True), fill=DIM)

def plane_side(d, cx, cy, s=1.0, col=LINE, fill=None):
    """A 767 in side view as a technical line drawing."""
    p = lambda x, y: Q(cx + x * s, cy + y * s)
    body = [(-420, 0), (-380, -38), (300, -42), (390, -30), (430, -8), (420, 14), (360, 30), (-360, 30), (-410, 18)]
    d.polygon([p(*q) for q in body], fill=fill or BG, outline=col)
    d.line([p(*q) for q in body + [body[0]]], fill=col, width=int(3 * S))
    d.polygon([p(-360, -38), p(-300, -38), p(-420, -170), p(-450, -170)], outline=col, fill=fill or BG)
    d.line([p(-360, -38), p(-450, -170), p(-420, -170), p(-300, -38)], fill=col, width=int(3 * S))
    d.polygon([p(-40, 10), p(120, 10), p(20, 70), p(-60, 70)], outline=col, fill=fill or BG)
    d.line([p(-40, 10), p(-60, 70), p(20, 70), p(120, 10)], fill=col, width=int(3 * S))
    d.rounded_rectangle([p(0, 34), p(110, 62)], radius=int(12 * s * S), outline=col, width=int(3 * S))  # engine
    for x in range(-300, 300, 36): d.ellipse([p(x, -24), p(x + 12, -12)], outline=col, width=int(2 * S))
    d.polygon([p(360, -30), p(400, -24), p(395, -12), p(360, -14)], outline=col)

def map_canada(d, t, glide=0.0, show_gimli=False):
    grid(d)
    # a simple map: Hudson Bay, the lakes, the route Montreal - Ottawa - (Edmonton)
    d.polygon([Q(1010, 120), Q(1240, 90), Q(1330, 230), Q(1250, 420), Q(1090, 430), Q(980, 300)], outline=(60, 80, 110), fill=(20, 30, 48))
    d.text(Q(1120, 260), "Hudson Bay", font=font("Medium", 22), fill=DIM)
    d.polygon([Q(1150, 640), Q(1300, 610), Q(1360, 680), Q(1220, 720)], outline=(60, 80, 110), fill=(20, 30, 48))
    d.text(Q(1170, 740), "Lake Superior", font=font("Medium", 20), fill=DIM)
    d.polygon([Q(780, 470), Q(830, 450), Q(850, 560), Q(800, 590)], outline=(60, 80, 110), fill=(20, 30, 48))
    d.text(Q(700, 610), "Lake Winnipeg", font=font("Medium", 20), fill=DIM)
    pts = {"Montreal": (1700, 760), "Ottawa": (1610, 790), "Red Lake": (1000, 560), "Winnipeg": (800, 680), "Gimli": (812, 600), "Edmonton": (330, 470)}
    for name, (x, y) in pts.items():
        if name == "Gimli" and not show_gimli: continue
        r = 7
        d.ellipse([Q(x - r, y - r), Q(x + r, y + r)], fill=AMBER if name == "Gimli" else LINE)
        d.text(Q(x + 14, y - 30), name, font=font("SemiBold", 24), fill=AMBER if name == "Gimli" else LINE)
    # dashed planned route Ottawa -> Edmonton
    a, b = pts["Ottawa"], pts["Edmonton"]
    for i in range(0, 40, 2):
        u0, u1 = i / 40, (i + 1) / 40
        d.line([Q(a[0] + (b[0] - a[0]) * u0, a[1] + (b[1] - a[1]) * u0), Q(a[0] + (b[0] - a[0]) * u1, a[1] + (b[1] - a[1]) * u1)], fill=DIM, width=int(3 * S))
    d.line([Q(*pts["Montreal"]), Q(*pts["Ottawa"])], fill=LINE, width=int(3 * S))
    # the flight so far, up to Red Lake, then the glide to Gimli
    u = min(1.0, t / 6.0)
    rl = pts["Red Lake"]
    cur = (a[0] + (rl[0] - a[0]) * u, a[1] + (rl[1] - a[1]) * u)
    d.line([Q(*a), Q(*cur)], fill=AMBER, width=int(4 * S))
    if glide > 0:
        g = pts["Gimli"]; v = ease(glide)
        cur = (rl[0] + (g[0] - rl[0]) * v, rl[1] + (g[1] - rl[1]) * v)
        d.line([Q(*rl), Q(*cur)], fill=RED, width=int(4 * S))
    d.polygon([Q(cur[0] - 12, cur[1] - 6), Q(cur[0] + 14, cur[1]), Q(cur[0] - 12, cur[1] + 6)], fill=AMBER)

def cockpit(d, t, left_off, right_off, chime=False):
    grid(d); stamp(d, "EICAS · ENGINE INDICATION")
    for i, (name, off_at) in enumerate((("L ENG", left_off), ("R ENG", right_off))):
        cx = 620 + i * 680; cy = 520
        n = 1.0 if t < off_at else max(0.0, 1.0 - (t - off_at) / 2.5)
        d.arc([Q(cx - 200, cy - 200), Q(cx + 200, cy + 200)], 150, 390, fill=DIM, width=int(10 * S))
        d.arc([Q(cx - 200, cy - 200), Q(cx + 200, cy + 200)], 150, 150 + 240 * n * 0.92, fill=LINE if n > 0.2 else RED, width=int(10 * S))
        d.text(Q(cx, cy), f"{int(92 * n)}%", font=font("Bold", 64, mono=True), fill=LINE if n > 0.2 else RED, anchor="mm")
        d.text(Q(cx, cy + 120), name + " N1", font=font("Bold", 28, mono=True), fill=DIM, anchor="mm")
        if t >= off_at and int(t * 3) % 2 == 0:
            d.text(Q(cx, cy - 280), f"{name[0]} FUEL PRESS", font=font("Bold", 40, mono=True), fill=AMBER, anchor="mm")

def fuel_compare(d, t):
    grid(d); stamp(d, "FUEL ON BOARD · DEPARTING OTTAWA (APPROX.)")
    a = ease(t / 0.8)
    rows = (("What the crew believed", 22300, LINE), ("What was actually in the tanks", 10100, RED))
    for i, (label, kg, col) in enumerate(rows):
        y = 380 + i * 260
        d.text(Q(220, y - 70), label, font=font("SemiBold", 40), fill=col)
        d.rectangle([Q(220, y), Q(220 + 1300, y + 90)], outline=DIM, width=int(3 * S))
        d.rectangle([Q(220, y), Q(220 + 1300 * (kg / 22300) * (a if i == 0 else ease((t - 0.9) / 0.9)), y + 90)], fill=col)
        d.text(Q(1560, y + 45), f"{kg:,} kg", font=font("Bold", 44, mono=True), fill=col, anchor="lm")

def number(d, t, show_units=False):
    grid(d); stamp(d, "CONVERSION FACTOR USED IN MONTREAL AND OTTAWA")
    a = ease(t / 0.8)
    d.text(Q(W / 2, 470), "1.77", font=font("ExtraBold", int(120 + 160 * a)), fill=AMBER, anchor="mm")
    if show_units:
        d.text(Q(W / 2 - 330, 760), "1 litre = 1.77 lb", font=font("Bold", 48, mono=True), fill=LINE, anchor="mm")
        d.text(Q(W / 2 + 330, 760), "1 litre ≈ 0.80 kg", font=font("Bold", 48, mono=True), fill=LINE, anchor="mm")
        d.text(Q(W / 2, 880), "the 767 counted its fuel in kilograms", font=font("Medium", 38), fill=DIM, anchor="mm")

def runway(d, t):
    grid(d); stamp(d, "GIMLI · FORMER RCAF STATION · 23 JULY 1983, EVENING")
    # runway in perspective with cars and people
    d.polygon([Q(820, 300), Q(1100, 300), Q(1500, 1080), Q(420, 1080)], fill=(40, 44, 52), outline=LINE)
    for i in range(12):
        y0 = 320 + i * 62; y1 = y0 + 26
        d.line([Q(W / 2 - 10, y0), Q(W / 2 - 10, y1)], fill=PAPER, width=int(4 * S))
    for x, y in ((760, 820), (900, 900), (1120, 760), (1180, 960), (700, 980), (1000, 700)):
        d.rounded_rectangle([Q(x, y), Q(x + 70, y + 30)], radius=int(8 * S), fill=(200, 80, 70), outline=LINE)
    for x, y in ((600, 700), (620, 715), (1320, 690), (1340, 700), (1360, 720), (560, 860)):
        d.ellipse([Q(x - 7, y - 26), Q(x + 7, y - 12)], fill=PAPER); d.line([Q(x, y - 12), Q(x, y + 14)], fill=PAPER, width=int(3 * S))
    # the plane coming in, silent
    k = ease(t / 6.0)
    plane_side(d, 300 + 600 * k, 160 + 80 * k, s=0.35 + 0.15 * k)

def title(d, t):
    d.rectangle([Q(0, 0), Q(W, H)], fill=BG)
    a = ease(t / 1.0)
    d.text(Q(W / 2, 430), "THE BLACK BOX FILES", font=font("Bold", 34, mono=True), fill=tuple(int(c * a) for c in DIM), anchor="mm")
    d.text(Q(W / 2, 540), "The Gimli Glider", font=font("ExtraBold", 110), fill=tuple(int(c * a) for c in PAPER), anchor="mm")
    d.text(Q(W / 2, 650), "Air Canada Flight 143 · 1983", font=font("Medium", 36), fill=tuple(int(c * a) for c in AMBER), anchor="mm")

def plane_cruise(d, t):
    grid(d); stamp(d, "C-GAUN · BOEING 767-233 · FL410")
    plane_side(d, 960 + 20 * math.sin(t * 0.6), 520 + 6 * math.sin(t * 1.3), s=1.6)
    d.text(Q(960, 860), "61 passengers · 8 crew", font=font("SemiBold", 40), fill=LINE, anchor="mm")

def date_card(d, t):
    grid(d)
    txt = "23 JULY 1983"[: int(t * 9)]
    d.text(Q(W / 2, 470), txt, font=font("Bold", 90, mono=True), fill=PAPER, anchor="mm")
    if t > 1.6: d.text(Q(W / 2, 600), "41,000 ft · northern Ontario", font=font("Medium", 44), fill=DIM, anchor="mm")

SHOTS = [
    (["n1"], 0.6, date_card),
    (["n2"], 0.5, plane_cruise),
    (["n3"], 0.4, lambda d, t: cockpit(d, t, 1.0, 99)),
    (["n4"], 1.6, lambda d, t: cockpit(d, t, -5, 0.8)),
    (["n5"], 0.6, fuel_compare),
    (["n6"], 0.8, lambda d, t: number(d, t)),
    (["n7"], 0.8, lambda d, t: number(d, t, show_units=True)),
    (["n8"], 0.8, lambda d, t: runway(d, t) if t > 3.2 else map_canada(d, 9, glide=t / 3.2, show_gimli=True)),
    (["n9"], 2.0, title),
]

def build():
    durs = {k: say(k, txt) for k, txt in LINES}
    fx = {"drone": sfx("drone", "low dark cinematic ambient drone, subtle, documentary tension bed", 22),
          "cabin": sfx("cabin", "airliner cabin ambience at cruise altitude, steady jet engine hum", 10),
          "chime": sfx("chime", "airliner cockpit caution chime, two tones", 1.5),
          "spool": sfx("spool", "jet engine spooling down and stopping, then silence", 5),
          "wind": sfx("wind", "wind rushing past a gliding airliner, no engines", 8),
          "hit": sfx("hit", "deep cinematic impact boom for a title card", 3)}
    t0 = 0.0; plan = []; audio = []
    for lines, extra, draw in SHOTS:
        cur = t0 + 0.25
        for k in lines: audio.append((f"{DIR}/{k}.mp3", cur, 1.0)); cur += durs[k] + 0.2
        plan.append((t0, cur + extra, draw)); t0 = cur + extra
    total = t0; st = [p[0] for p in plan]
    audio += [(fx["drone"], 0.0, 0.35), (fx["drone"], 22.0, 0.35), (fx["drone"], 44.0, 0.35), (fx["cabin"], st[1], 0.3),
              (fx["chime"], st[2] + 1.0, 0.6), (fx["chime"], st[3] + 0.8, 0.6), (fx["spool"], st[3] + 0.8, 0.6), (fx["wind"], st[7], 0.4), (fx["hit"], st[8], 0.7)]
    for i in range(int(total * FPS)):
        tt = i / FPS
        for start, end, draw in plan:
            if start <= tt < end: break
        im = Image.new("RGB", (W * S, H * S), BG); d = ImageDraw.Draw(im)
        draw(d, tt - start)
        im.resize((W, H), Image.BILINEAR).save(f"{DIR}/f/{i:05d}.jpg", quality=88)
    inputs, filt = [], []
    for j, (src, at, vol) in enumerate(audio):
        inputs += ["-i", src]; filt.append(f"[{j}:a]adelay={int(at*1000)}|{int(at*1000)},volume={vol}[a{j}]")
    filt.append("".join(f"[a{j}]" for j in range(len(audio))) + f"amix=inputs={len(audio)}:normalize=0,apad,atrim=0:{total:.2f}[mix]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", ";".join(filt), "-map", "[mix]", f"{DIR}/audio.wav"], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{DIR}/f/%05d.jpg", "-i", f"{DIR}/audio.wav", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20",
                    "-c:a", "aac", "-b:a", "192k", "-shortest", f"{DIR}/blackbox_gimli_open.mp4"], check=True)
    print("total", round(total, 1))

if __name__ == "__main__":
    build()
