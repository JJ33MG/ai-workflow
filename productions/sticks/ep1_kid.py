"""The Sticks S1E1 'Five Minutes Late'. Narrated by grown-up Finn; no music, only small sound effects (30 Nov)."""
import json, math, os, subprocess, sys, urllib.request
sys.path.insert(0, "/tmp/claude-0/sticks")
from style import *
from PIL import Image, ImageDraw

DIR = "/tmp/claude-0/sticks/e1d"; os.makedirs(DIR + "/f", exist_ok=True)
FPS = 30
VOICE = {"N": "bIHbv24MWmeRgasZH58o", "ROB": "CwhRBWXzGAHq8TQ4Fs17", "LENA": "XrExE9yKIg1WjnnlVkGX", "MIA": "FGY2WhTYpPnrIDTdsKH5"}
HDR = {"xi-api-key": "proxy-injected", "content-type": "application/json"}

sys.path.insert(0, "/tmp/claude-0/tts")
from say import say as kokoro_say
# Free voices (Kokoro). Finn is a young voice set higher, so he sounds six.
KVOICE = {"N": ("am_puck", 1.05, 1.38), "ROB": ("am_michael", 1.0, 0.94), "LENA": ("bf_emma", 1.0, 1.0), "MIA": ("af_heart", 1.05, 1.15)}  # cast by Jarne, 30 Nov
def say(key, who, txt, stability=0.45, style=0.3):
    path = f"{DIR}/{key}.mp3"
    if not os.path.exists(path):
        v, sp, pitch = KVOICE[who]
        kokoro_say(txt, v, path, speed=sp, pitch=pitch)
    return dur(path)

def sfx(key, prompt, seconds):
    path = f"{DIR}/sfx_{key}.mp3"
    if not os.path.exists(path):
        body = json.dumps({"text": prompt, "duration_seconds": seconds, "prompt_influence": 0.5}).encode()
        req = urllib.request.Request("https://api.elevenlabs.io/v1/sound-generation", data=body, headers=HDR)
        with urllib.request.urlopen(req, timeout=120) as r: open(path, "wb").write(r.read())
    return path

def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))

# ---------- the script ----------
LINES = [
    ("n1", "N", "Every family has one person who makes everyone late. My family has four."),
    ("n2", "N", "The rule is, we leave at eight. Eight o'clock. That's when the big hand is on the twelve."),
    ("r1", "ROB", "We're late because somebody moved my keys!"),
    ("m1", "MIA", "We're late because Finn can't find his shoe."),
    ("n3", "N", "I said it was Biscuit's fault. Because Biscuit was sleeping on my shoe. And Biscuit is really heavy."),
    ("n4", "N", "Nobody ever says it's mum's fault. Mum is always ready first. She even makes all our lunchboxes. And then she just waits at the door."),
    ("l1", "LENA", "Car. Now!"),
    ("r2", "ROB", "Eight o'clock. On the dot."),
    ("l2", "LENA", "Rob. It's Saturday."),
    ("n5", "N", "Nobody said anything. Then dad started laughing. Then everybody. So we didn't go to school. We went for pancakes. I still had one shoe."),
    ("n6", "N", "Mum could leave at eight every day, all by herself. But she never does. I asked her why. She said, we don't leave without each other."),
]

def ease(x): x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)
def walk(t, speed=7.0, amp=22): s = math.sin(t * speed); return {"lh": amp * s, "rh": -amp * s, "ls": 20 * s, "rs": -20 * s}

def clock(d, txt, red=False):
    d.rounded_rectangle([Q(420, 150), Q(660, 250)], radius=int(16 * S), fill=C["white"], outline=INK, width=int(6 * S))
    d.text(Q(540, 200), txt, font=font("ExtraBold", 64), fill=C["red"] if red else INK, anchor="mm")

def shoe(d, x, y, col=(60, 60, 200)):
    d.rounded_rectangle([Q(x - 26, y - 16), Q(x + 26, y)], radius=int(8 * S), fill=col, outline=INK, width=int(4 * S))

def keys(d, hand):
    kx, ky = hand
    d.ellipse([Q(kx - 14, ky - 30), Q(kx + 14, ky - 2)], outline=(200, 150, 40), width=int(6 * S))
    d.rectangle([Q(kx - 4, ky - 4), Q(kx + 4, ky + 26)], fill=(200, 150, 40))

def zoom(im, cx, cy, z):
    """Crop around (cx, cy) in frame units and scale back to the full frame: a camera push."""
    if z <= 1.001: return im
    w, h = W * S / z, H * S / z
    x0 = max(0, min(W * S - w, cx * S - w / 2)); y0 = max(0, min(H * S - h, cy * S - h / 2))
    return im.crop((int(x0), int(y0), int(x0 + w), int(y0 + h))).resize((W * S, H * S), Image.BICUBIC)

def title_card(d, t):
    d.rectangle([Q(0, 0), Q(W, H)], fill=C["wall"])
    a = ease(t / 0.6)
    d.text(Q(W / 2, 820), "The Sticks", font=font("ExtraBold", 120), fill=INK, anchor="mm")
    for i, col in enumerate(("rob", "lena", "mia", "finn")):
        r = 26 * a
        d.ellipse([Q(390 + i * 100 - r, 960 - r), Q(390 + i * 100 + r, 960 + r)], fill=C[col], outline=INK, width=int(4 * S))
    d.text(Q(W / 2, 1090), "Episode 1 · Five Minutes Late", font=font("Medium", 46), fill=INK, anchor="mm")

def lunchboxes(d, hand):
    x, y = hand
    for i, col in enumerate(("rob", "mia", "finn", "lena")):
        d.rounded_rectangle([Q(x - 30, y - 18 - i * 24), Q(x + 30, y + 4 - i * 24)], radius=int(6 * S), fill=C[col], outline=INK, width=int(3 * S))

def hall_family(d, t, clock_txt, red=False, focus=None, running=False):
    hallway(d); clock(d, clock_txt, red)
    sp = 700 * ease(t / 1.6) if running else 0
    rp = walk(t, 9) if running else {"ls": 150, "le": 20, "rs": 50, "re": 40}
    r = person(d, (230 + sp * 0.75, 1290), "rob", mood="worried" if not running else "surprised", pose=rp)
    if not running: keys(d, r["l"])
    lp = walk(t + 1, 9) if running else {"ls": 30, "le": 70, "rs": -10, "re": -10}
    lx = 520 + sp * 0.5 if running else 720
    le = person(d, (lx, 1290), "lena", mood="neutral" if focus == "lena" else "annoyed", pose=lp, flip=1 if running else -1)
    if not running:
        lunchboxes(d, le["l"])
        d.polygon([Q(lx - 30, 1150), Q(lx + 30, 1150), Q(lx + 40, 1300), Q(lx - 40, 1300)], fill=(70, 120, 90), outline=INK)  # her coat
    mp = walk(t + 2, 9) if running else {"ls": 160, "le": 10, "rs": -160, "re": -10}
    person(d, (380 + sp * 0.4, 1300) if not running else (660 + sp * 0.4, 1300), "mia", mood="neutral" if not running else "surprised", scale=0.9, pose=mp)
    hop = abs(math.sin(t * 8)) * 30 if focus == "finn" or running else 0
    person(d, (470 + sp * 0.7, 1350 - hop), "finn", mood="worried", scale=0.62, pose={"lh": 35, "lk": -60, "ls": 60, "le": 30} if not running else walk(t + 3, 10, 30))
    if not running:
        dog(d, 880, 1420, flip=-1, sleep=True); shoe(d, 930, 1420)

def car_scene(d, t, mood="happy", laugh=False, phone=False):
    # street: sky, houses, road
    d.rectangle([Q(0, 0), Q(W, 1100)], fill=C["sky"])
    for i, (x, col) in enumerate(((60, (236, 196, 160)), (420, (214, 186, 220)), (780, (190, 220, 200)))):
        d.rectangle([Q(x, 620), Q(x + 300, 1100)], fill=col, outline=INK, width=int(5 * S))
        d.polygon([Q(x - 20, 630), Q(x + 150, 470), Q(x + 320, 630)], fill=(170, 90, 80), outline=INK)
        d.rounded_rectangle([Q(x + 40, 720), Q(x + 120, 800)], radius=int(6 * S), fill=C["white"], outline=INK, width=int(4 * S))
    d.rectangle([Q(0, 1100), Q(W, H)], fill=(120, 124, 130))
    for x in range(-60, W, 240): d.rectangle([Q(x, 1460), Q(x + 140, 1476)], fill=(240, 240, 240))
    # birds
    for i in range(3):
        bx = (200 + i * 260 + t * 60) % (W + 100) - 50; by = 260 + 40 * math.sin(t * 2 + i)
        d.arc([Q(bx - 18, by - 8), Q(bx, by + 8)], 200, 340, fill=INK, width=int(4 * S)); d.arc([Q(bx, by - 8), Q(bx + 18, by + 8)], 200, 340, fill=INK, width=int(4 * S))
    # the car (side view) with the family's heads in the windows
    cx, cy = 540, 1280
    d.rounded_rectangle([Q(cx - 420, cy - 120), Q(cx + 420, cy + 80)], radius=int(60 * S), fill=(230, 80, 70), outline=INK, width=int(7 * S))
    d.rounded_rectangle([Q(cx - 300, cy - 300), Q(cx + 260, cy - 110)], radius=int(70 * S), fill=(230, 80, 70), outline=INK, width=int(7 * S))
    d.rounded_rectangle([Q(cx - 270, cy - 270), Q(cx - 30, cy - 120)], radius=int(40 * S), fill=C["sky"], outline=INK, width=int(5 * S))
    d.rounded_rectangle([Q(cx, cy - 270), Q(cx + 230, cy - 120)], radius=int(40 * S), fill=C["sky"], outline=INK, width=int(5 * S))
    for wx in (cx - 250, cx + 250):
        d.ellipse([Q(wx - 80, cy + 10), Q(wx + 80, cy + 170)], fill=INK); d.ellipse([Q(wx - 36, cy + 54), Q(wx + 36, cy + 126)], fill=(200, 200, 200))
    bob = (lambda i: 6 * math.sin(t * 14 + i)) if laugh else (lambda i: 0)
    m = "happy" if laugh else mood
    heads = [("rob", cx + 150, cy - 175, m), ("lena", cx + 60, cy - 170, "happy" if laugh else ("neutral" if not phone else "surprised")),
             ("mia", cx - 210, cy - 170, m), ("finn", cx - 100, cy - 160, m)]
    for i, (who, hx, hy, mm) in enumerate(heads):
        r = 30 if who != "finn" else 26
        hy += bob(i)
        d.ellipse([Q(hx - r, hy - r), Q(hx + r, hy + r)], fill=SKIN, outline=INK, width=int(5 * S))
        if who == "rob": d.chord([Q(hx - r - 2, hy - r - 4), Q(hx + r + 2, hy + r * 0.2)], 180, 360, fill=C["rob"], outline=INK, width=int(4 * S))
        if who == "lena": d.ellipse([Q(hx - 12, hy - r - 20), Q(hx + 12, hy - r + 4)], fill=INK)
        if who == "mia": d.chord([Q(hx - r - 3, hy - r - 4), Q(hx + r + 3, hy + r * 0.2)], 180, 360, fill=INK)
        if who == "finn":
            for kk in (-9, 0, 9): ln(d, (hx + kk, hy - r + 2), (hx + kk + 4, hy - r - 14), w=4)
        face(d, (hx, hy), r, mm, flip=1)
    if laugh and t > 2.5:
        k = min(1.0, (t - 2.5) / 0.8); dx = cx - 380 + 120 * k; dy = cy - 60 - 120 * math.sin(math.pi * k)
        d.ellipse([Q(dx - 30, dy - 26), Q(dx + 30, dy + 26)], fill=C["dog"], outline=INK, width=int(5 * S))
        for side in (-1, 1): d.ellipse([Q(dx + side * 26 - 10, dy - 22), Q(dx + side * 26 + 10, dy + 20)], fill=C["dog2"], outline=INK, width=int(3 * S))
    if phone: d.rounded_rectangle([Q(cx + 92, cy - 200), Q(cx + 112, cy - 160)], radius=int(4 * S), fill=INK)

def pancakes(d, t):
    d.rectangle([Q(0, 0), Q(W, 1300)], fill=(250, 224, 196))
    for x in range(0, W, 120): d.rectangle([Q(x, 0), Q(x + 60, 1300)], fill=(246, 214, 182))
    d.rectangle([Q(0, 1300), Q(W, H)], fill=(178, 120, 86))
    d.rounded_rectangle([Q(330, 220), Q(750, 380)], radius=int(20 * S), fill=C["white"], outline=INK, width=int(6 * S))
    d.text(Q(540, 300), "PANCAKES", font=font("ExtraBold", 66), fill=C["red"], anchor="mm")
    bob = lambda i: 5 * math.sin(t * 9 + i)
    person(d, (190, 1240 + bob(0)), "rob", mood="happy", pose={"ls": 150, "le": 20, "rs": -20, "re": -60})
    person(d, (400, 1240 + bob(1)), "lena", mood="happy", pose={"ls": 40, "le": 60, "rs": -40, "re": -60})
    person(d, (640, 1265 + bob(2)), "mia", mood="happy", scale=0.9, pose={"ls": 40, "le": 60, "rs": -40, "re": -60})
    person(d, (860, 1320 + bob(3)), "finn", mood="happy", scale=0.62, pose={"ls": 150, "le": 10, "rs": -150, "re": -10})
    # the table hides the legs; one shoe on Finn's side, one bare foot sticking out below
    d.rounded_rectangle([Q(60, 1190), Q(1020, 1250)], radius=int(12 * S), fill=C["wood"], outline=INK, width=int(7 * S))
    d.rectangle([Q(110, 1250), Q(140, 1460)], fill=C["wood"], outline=INK); d.rectangle([Q(940, 1250), Q(970, 1460)], fill=C["wood"], outline=INK)
    for i, x in enumerate((295, 520, 750)):  # between the people, low on the table
        h_ = 3 + i % 2
        for k in range(h_): d.ellipse([Q(x - 50, 1170 - k * 14), Q(x + 50, 1190 - k * 14)], fill=(236, 186, 110), outline=INK, width=int(3 * S))
        d.ellipse([Q(x - 15, 1162 - h_ * 14), Q(x + 15, 1176 - h_ * 14)], fill=(250, 240, 180), outline=INK, width=int(2 * S))
    shoe(d, 830, 1470); d.ellipse([Q(880, 1452), Q(926, 1474)], fill=SKIN, outline=INK, width=int(4 * S))
    dog(d, 520, 1520, flip=1)

# ---------- the shots: (lines, extra seconds, draw(d, t), zoom(t) -> (cx, cy, z)) ----------
SHOTS = [
    ([], 2.0, lambda d, t: title_card(d, t), None),
    (["n1"], 0.5, lambda d, t: hall_family(d, t, "7:50"), lambda t: (540, 1000, 1.0 + 0.03 * t)),
    (["n2"], 0.4, lambda d, t: hall_family(d, t, "7:52"), lambda t: (540, 1000, 1.15)),
    (["r1"], 0.5, lambda d, t: hall_family(d, t, "7:54"), lambda t: (240, 1150, 1.9)),
    (["m1"], 0.5, lambda d, t: hall_family(d, t, "7:55"), lambda t: (400, 1150, 1.9)),
    (["n3"], 0.4, lambda d, t: hall_family(d, t, "7:57", focus="finn"), lambda t: (700, 1300, 1.6)),
    (["n4"], 0.5, lambda d, t: hall_family(d, t, "7:58", focus="lena"), lambda t: (720, 1150, 1.9)),
    (["l1"], 1.0, lambda d, t: hall_family(d, t, "7:59", red=True, running=True), None),
    (["r2"], 0.8, lambda d, t: car_scene(d, t, mood="happy"), lambda t: (540, 1150, 1.5)),
    (["l2"], 1.6, lambda d, t: car_scene(d, t, mood="surprised", phone=True), lambda t: (540, 1120, 1.8)),
    (["n5"], 0.6, lambda d, t: car_scene(d, t, laugh=True) if t < 3.2 else pancakes(d, t), None),
    (["n6"], 1.6, lambda d, t: pancakes(d, t + 5), lambda t: (540, 1100, 1.0 + 0.02 * t)),
]
SUBS = {k: txt for k, _, txt in LINES}

def build():
    durs = {k: say(k, who, txt) for k, who, txt in LINES}
    fx = {
        "tick": sfx("tick", "a wall clock ticking loudly in a quiet hallway", 4),
        "keys": sfx("keys", "a bunch of house keys jingling", 1.5),
        "snore": sfx("snore", "an old dog snoring softly", 4),
        "run": sfx("run", "a family running in socks and shoes on a wooden floor, a door opening", 2.5),
        "doors": sfx("doors", "four car doors slamming one after another", 2),
        "birds": sfx("birds", "quiet suburban saturday morning, birds singing, no traffic", 8),
        "laugh": sfx("laugh", "a family laughing together warmly inside a car", 4),
        "sting": sfx("sting", "short playful cartoon xylophone sting, two notes", 1.2),
    }
    # timeline
    t0 = 0.0; plan = []; audio = []
    for lines, extra, draw, zm in SHOTS:
        start = t0; cur = t0 + (0.2 if lines else 0)
        for k in lines:
            audio.append((f"{DIR}/{k}.mp3", cur, 1.0)); cur += durs[k] + 0.15
        end = (cur if lines else t0) + extra
        plan.append((start, end, lines, draw, zm)); t0 = end
    total = t0
    starts = [p[0] for p in plan]
    audio += [(fx["sting"], 0.1, 0.7), (fx["tick"], starts[1], 0.35), (fx["keys"], starts[3] + 0.4, 0.6), (fx["snore"], starts[5], 0.5),
              (fx["run"], starts[7] + 0.4, 0.7), (fx["doors"], starts[8], 0.7), (fx["birds"], starts[9], 0.35), (fx["laugh"], starts[10] + 1.0, 0.45)]
    # frames
    n = int(total * FPS)
    for i in range(n):
        tt = i / FPS
        for start, end, lines, draw, zm in plan:
            if start <= tt < end: break
        im, d = canvas(); lt = tt - start
        draw(d, lt)
        if zm: cx, cy, z = zm(lt); im = zoom(im, cx, cy, z); d = ImageDraw.Draw(im)
        # subtitle: the line being spoken
        for src, at, _ in audio:
            k = os.path.basename(src)[:-4]
            if k in SUBS and at <= tt < at + durs[k] + 0.1:
                caption(d, SUBS[k]); break
        im.resize((W, H), Image.BILINEAR).save(f"{DIR}/f/{i:05d}.jpg", quality=88)
    # audio mix
    inputs, filters = [], []
    for j, (src, at, vol) in enumerate(audio):
        inputs += ["-i", src]
        filters.append(f"[{j}:a]adelay={int(at*1000)}|{int(at*1000)},volume={vol}[a{j}]")
    filters.append("".join(f"[a{j}]" for j in range(len(audio))) + f"amix=inputs={len(audio)}:normalize=0,apad,atrim=0:{total:.2f}[mix]")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", ";".join(filters), "-map", "[mix]", f"{DIR}/audio.wav"], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{DIR}/f/%05d.jpg", "-i", f"{DIR}/audio.wav",
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-c:a", "aac", "-b:a", "160k", "-shortest", f"{DIR}/the_sticks_s1e1_v4.mp4"], check=True)
    print("total", round(total, 1), "s")

if __name__ == "__main__":
    build()
