"""Bumble & the Gem Team, pilot (60-90 s, 16:9): "The Mountain in the Water".

A real RoamGem trip: https://roamgem.com/trips/cmxig7imo002sa4agvsmeqnlz (Munich -> Salzburg -> Hallstatt, 217 km), with its
day-2 hidden gem Vorderer Gosausee (Gosauseen, 4825 Gosau, Austria; 4.9 from 2,220 Google reviews in the trip data). The
route line on the map is the trip's own routed road (planner.route, an encoded polyline); the dotted detour to the lake is
drawn by hand. The task: find the Dachstein mirrored in the lake.

Run with the Kokoro venv:  /tmp/claude-0/tts/bin/python productions/roamgem_kids/pilot.py
Work folder /tmp/claude-0/kids_pilot; output /tmp/claude-0/kids_pilot/gemteam_pilot.mp4 (+ .srt).
"""
import json, math, os, subprocess, sys, urllib.request
from multiprocessing import Pool
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from gemkit import *  # noqa: F401,F403
from PIL import Image, ImageDraw

D = "/tmp/claude-0/kids_pilot"
FPS = 30
TRIP = "cmxig7imo002sa4agvsmeqnlz"
MUSIC_ID = "897"   # Mixkit, tag "children", via /api/stock/music (Mixkit Stock Music Free License)

# voice, speed, pitch (pitch > 1 makes a child's voice, duration kept)
VOICES = {"N": ("bf_emma", 0.95, 1.0), "MILA": ("af_heart", 1.0, 1.12), "BO": ("am_puck", 1.05, 1.28),
          "KIKI": ("af_bella", 1.0, 1.16), "PIM": ("af_sky", 0.95, 1.3), "BUMBLE": ("am_santa", 1.0, 1.0)}
KID_OF = {"MILA": "mila", "BO": "bo", "KIKI": "kiki", "PIM": "pim"}

# Every shot: lines (key, who, caption[, spoken]), seconds before the first line, pauses after given lines, seconds after.
SHOTS = [
    dict(scene="intro", pre=0.9, post=0.4, lines=[
        ("a1", "BUMBLE", "Toot-toot! Good morning!"),
        ("a2", "N", "It's Bumble the camper van... and the Gem Team!"),
        ("a3", "MILA", "I'm Mila! I read the map."),
        ("a4", "BO", "I'm Bo! I explore everything!"),
        ("a5", "KIKI", "I'm Kiki! I take the pictures."),
        ("a6", "PIM", "And I'm Pim! I ask questions. Lots of questions!")]),
    dict(scene="mission", pre=0.2, post=0.5, lines=[
        ("b1", "MILA", "Today's mission: drive from Munich to Hallstatt, in Austria, and find a hidden gem!"),
        ("b2", "PIM", "What's a hidden gem?"),
        ("b3", "KIKI", "A super special place, that not many people know about."),
        ("b4", "BO", "Will you come with us? Great! Gem Team, ready?"),
        ("b5", "ALL", "Map out, eyes open... let's find a gem!")]),
    dict(scene="drive", pre=0.4, post=0.6, lines=[
        ("c1", "N", "Bumble drives from Munich, past Salzburg, all the way into the mountains."),
        ("c2", "BUMBLE", "Up the hills I go! Toot-toot!"),
        ("c3", "PIM", "Are we there yet?"),
        ("c4", "MILA", "Almost! Our gem is a lake, close to Hallstatt.")]),
    dict(scene="arrive", pre=1.0, post=0.3, lines=[
        ("d1", "KIKI", "Wow! Look at that!"),
        ("d2", "MILA", "This is our hidden gem: the lake called Gosausee.", "This is our hidden gem: the lake called Go-zow-zay."),
        ("d3", "BO", "And that big mountain, with ice and snow on top, is the Dachstein!")]),
    dict(scene="task", pre=0.3, post=0.6, pauses={"e2": 4.2}, lines=[
        ("e1", "N", "Here is our gem task! On calm days, the water is as still as a mirror."),
        ("e2", "PIM", "Can you help us? Can you find the mountain... in the water?"),
        ("e3", "BO", "Yes! There it is! The mountain is upside down, in the water!"),
        ("e4", "KIKI", "You found it! Smile... click!")]),
    dict(scene="found", pre=0.2, post=0.5, lines=[
        ("f1", "ALL", "Gem found!"),
        ("f2", "BUMBLE", "Toot-toot! Mission accomplished!")]),
    dict(scene="end", pre=0.3, post=3.6, lines=[
        ("g1", "N", "Thank you for helping, gem seeker! See you on our next road trip!")]),
]


def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))


def voice_file(key, who, spoken):
    path = f"{D}/v_{key}.mp3"
    if os.path.exists(path): return path
    sys.path.insert(0, "/tmp/claude-0/tts")
    from say import say
    if who == "ALL":   # the four kids together, a few ms apart so it sounds like a group
        parts = []
        for j, k in enumerate(("MILA", "BO", "KIKI", "PIM")):
            v, sp, pitch = VOICES[k]; pp = f"{D}/v_{key}_{k}.mp3"
            say(spoken, v, pp, speed=sp, pitch=pitch); parts.append((pp, [0, 40, 70, 25][j]))
        ins = sum((["-i", p] for p, _ in parts), [])
        flt = ";".join(f"[{j}:a]adelay={ms}|{ms}[a{j}]" for j, (_, ms) in enumerate(parts))
        flt += ";" + "".join(f"[a{j}]" for j in range(4)) + "amix=inputs=4:normalize=0,volume=0.5[o]"
        subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", flt, "-map", "[o]", "-b:a", "160k", path], check=True)
    else:
        v, sp, pitch = VOICES[who]
        say(spoken, v, path, speed=sp, pitch=pitch)
    return path


def envelope(path):
    """Mouth opening per video frame (0..1) from the loudness of the line."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "s16le", "-ac", "1", "-ar", "24000", "-"], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768
    n = 24000 // FPS; m = len(a) // n
    rms = np.sqrt((a[:m * n].reshape(m, n) ** 2).mean(axis=1) + 1e-12)
    ref = np.percentile(rms, 90) or 1
    e = np.clip(rms / ref, 0, 1.2)
    e = np.convolve(e, [0.25, 0.5, 0.25], mode="same")
    return np.where(e > 0.18, e, 0) ** 0.8


def timeline():
    """Times of every shot and line, the voice list for the mix, captions, and the talk level of each speaker per frame."""
    t = 0.0; shots = []; voice = []; subs = []; env = {}
    for sh in SHOTS:
        start = t; t += sh["pre"]; at = {}
        for ln in sh["lines"]:
            key, who, cap = ln[:3]; spoken = ln[3] if len(ln) > 3 else cap
            p = voice_file(key, who, spoken); L = dur(p)
            voice.append((p, t)); subs.append((t, t + L + 0.1, cap)); at[key] = (t, t + L, who)
            env.setdefault(who, []).append((t, envelope(p)))
            t += L + 0.32 + sh.get("pauses", {}).get(key, 0)
        t += sh["post"]
        shots.append(dict(sh, start=start, end=t, at=at))
    return shots, voice, subs, env, t


# ------------------------------------------------------------------------------------------------- per-frame drawing
_BG = {}
def bg(name):
    if name not in _BG: _BG[name] = {"meadow": meadow, "lake": lake}[name]()
    return _BG[name]

_ROUTE = None
def route():
    global _ROUTE
    if _ROUTE is None:
        trip = json.load(open(f"{D}/trip.json"))
        _ROUTE = decode_polyline(trip["planner"]["route"])
    return _ROUTE


def talk_of(env, who, g):
    lv = 0.0
    for start, e in env.get(who, []) + env.get("ALL", []) * (who in KID_OF.values() or who in KID_OF):
        i = int((g - start) * FPS)
        if 0 <= i < len(e): lv = max(lv, float(e[i]))
    return lv


def blink_at(g, ph): return ((g * 0.31 + ph * 0.17) % 3.7) < 0.11


def speaking(sh, g):
    for key, (a, b, who) in sh["at"].items():
        if a <= g < b + 0.05: return key, who, g - a
    return None, None, 0


def zoom(im, cx, cy, z):
    if z <= 1.001: return im
    w, h = W * S / z, H * S / z
    x0 = max(0, min(W * S - w, cx * S - w / 2)); y0 = max(0, min(H * S - h, cy * S - h / 2))
    return im.crop((int(x0), int(y0), int(x0 + w), int(y0 + h))).resize((W * S, H * S), Image.BICUBIC)


MEADOW_POS = {"mila": 250, "bo": 470, "kiki": 690, "pim": 890}
LAKE_POS = {"bo": 130, "mila": 300, "kiki": 470, "pim": 630}


def frame(g, shots, env, total):
    sh = next(s for s in shots if s["start"] <= g < s["end"]) if g < shots[-1]["end"] else shots[-1]
    lt = g - sh["start"]; scene = sh["scene"]
    key, who_now, kt = speaking(sh, g)
    T = {k: talk_of(env, K, g) for K, k in KID_OF.items()}
    tb = talk_of(env, "BUMBLE", g)
    hud = []   # drawn after the camera move, so they never leave the frame
    if scene in ("intro", "mission"):
        im = bg("meadow").copy(); d = ImageDraw.Draw(im)
        if scene == "intro":
            vx = -700 + (1130 + 700) * ease(lt / 2.6)
            moving = lt < 2.6
        else:
            vx, moving = 1130, False
        bumble(d, vx, 940, t=g, talk=tb, moving=moving, blink=blink_at(g, 9))
        intro_at = {KID_OF[w]: a for k, (a, b, w) in sh["at"].items() if w in KID_OF} if scene == "intro" else {}
        for k, x in MEADOW_POS.items():
            if scene == "intro":
                if k not in intro_at or g < intro_at[k] - 0.35: continue
                p = (g - (intro_at[k] - 0.35)) / 0.5
                hop = 120 * math.sin(math.pi * min(1, p)) if p < 1 else 0
                arm = "wave" if T[k] > 0 or (0 < g - intro_at[k] < 1.6) else "rest"
            else:
                hop = 0; arm = "rest"
                if k == "mila": arm = "hold"
                if key == "b5" or (key is None and lt > sh["at"]["b5"][0] - sh["start"]):
                    arm = "up"; hop = abs(math.sin((g - sh["at"]["b5"][0]) * 5)) * 40
            look = 0.6 if scene == "mission" and k != "mila" and key == "b1" else (0.3 if k in ("mila", "bo") else -0.3)
            kid(d, k, x, 980, t=g, talk=T[k], look=look, arm=arm, blink=blink_at(g, MEADOW_POS[k]), hop=hop)
            if scene == "intro" and k in intro_at and g >= intro_at[k]:
                kk = KIDS[k]
                top = {"mila": 560, "bo": 540, "kiki": 590, "pim": 640}[k]
                hud.append(("label", x, top - 30, kk["name"], kk["talent"] if k != "pim" else "the youngest"))
        if scene == "intro" and "a2" in sh["at"]:
            a2 = sh["at"]["a2"][0]
            if g >= a2: hud.append(("title", ease((g - a2) / 0.5), g < sh["at"]["a3"][0] - 0.1))
        if scene == "mission":
            hud.append(("mission", ease(lt / 0.5)))
        cam = (W / 2, H / 2, 1.0)
    elif scene in ("drive", "end"):
        im = Image.new("RGB", (W * S, H * S), (250, 236, 210)); d = ImageDraw.Draw(im)
        mv = MapView((60, 40, 1860, 1040))
        if scene == "drive":
            prog = min(1.0, max(0.0, (lt - 0.3) / (sh["end"] - sh["start"] - 1.2)))
            draw_map(d, mv, route(), progress=prog, t=g)
            # Bumble driving in a little window in the corner
            rrect(d, 80, 700, 640, 1020, 30, (190, 226, 246), w=6)
            d.rectangle(q(86, 930, 634, 1014), fill=(126, 198, 108))
            d.rectangle(q(86, 960, 634, 990), fill=(150, 150, 160))
            for i in range(5):
                xx = 86 + ((i * 130 - g * 260) % 560)
                if xx < 600: d.rectangle(q(xx, 972, xx + 40, 978), fill=(255, 255, 255))
            for i in range(3):
                xx = 86 + ((i * 220 - g * 90) % 600) - 20
                if 100 < xx < 600: tree(d, xx, 930, 0.6)
            bumble(d, 260, 1000, t=g, talk=tb, moving=True, blink=blink_at(g, 9), u=0.55)
            if key == "c3" or key == "c4":
                kid(d, "pim" if key == "c3" else "mila", 520, 1012, t=g, talk=T["pim" if key == "c3" else "mila"], scale=0.55, look=-0.5)
        else:
            draw_map(d, mv, route(), progress=1.0, t=g, gem_found=True)
            if lt > 0.6:
                a = ease((lt - 0.6) / 0.6)
                hud.append(("end", a))
        cam = (W / 2, H / 2, 1.0)
    else:   # arrive, task, found: at the lake
        im = bg("lake").copy(); d = ImageDraw.Draw(im)
        bumble(d, 1570, 1072, t=g, talk=tb, moving=False, blink=blink_at(g, 9), u=0.62)
        px, py = peak_reflection_xy()
        task_found = scene == "found" or (scene == "task" and "e3" in sh["at"] and g >= sh["at"]["e3"][0])
        if task_found:
            pulse = 1 + 0.08 * math.sin(g * 7)
            for j in range(3):
                d.ellipse(q(px - 150 * pulse - j * 3, py - 120 * pulse - j * 3, px + 150 * pulse + j * 3, py + 80 * pulse + j * 3), outline=(255, 214, 64), width=lw(1, 5))
            for j in range(5):
                a = g * 1.6 + j * 1.256
                sparkle(d, px + math.cos(a) * 190, py - 20 + math.sin(a) * 120, 16 + 6 * math.sin(g * 5 + j))
        pause_on = scene == "task" and "e2" in sh["at"] and sh["at"]["e2"][1] < g < sh["at"]["e3"][0]
        for k, x in LAKE_POS.items():
            arm = "rest"; look = 1.0; hop = 0
            if pause_on and k == "pim": arm = "brow"
            if scene == "task" and key == "e3" and k == "bo": arm = "point"
            if scene == "task" and key == "e4" and k == "kiki": arm = "hold"
            if scene == "found":
                arm = "up"; hop = abs(math.sin((g - sh["start"]) * 5)) * 40 if lt < 2.4 else 0
            if scene == "arrive" and lt < 1.0: hop = 70 * math.sin(math.pi * lt)
            if k == "mila" and arm == "rest" and scene != "found": arm = "hold"
            kid(d, k, x, 1040, t=g, talk=T[k], look=look if T[k] < 0.05 else 0.4, arm=arm, blink=blink_at(g, x), scale=0.86, hop=hop)
        if scene == "arrive" and "d2" in sh["at"] and g >= sh["at"]["d2"][0]:
            hud.append(("place", ease((g - sh["at"]["d2"][0]) / 0.5)))
        if pause_on:
            hud.append(("timer", (g - sh["at"]["e2"][1]) / (sh["at"]["e3"][0] - sh["at"]["e2"][1])))
        if scene == "task" and key == "e4" and kt > sh["at"]["e4"][1] - sh["at"]["e4"][0] - 0.45:
            hud.append(("flash", 1 - (kt - (sh["at"]["e4"][1] - sh["at"]["e4"][0] - 0.45)) / 0.6))
        if scene == "task" and "e4" in sh["at"] and g > sh["at"]["e4"][1]:
            hud.append(("flash", 1 - (g - sh["at"]["e4"][1] + 0.15) / 0.6))
        if scene == "found":
            hud.append(("found", ease(lt / 0.4)))
        # camera: wide on arrival, slowly in towards the lake during the pause, back out to celebrate
        if scene == "task":
            e2 = sh["at"]["e2"][1] - sh["start"]; e3 = sh["at"]["e3"][0] - sh["start"]
            if lt < e2: z = 1.0 + 0.12 * ease(lt / e2)
            elif lt < e3 + 1.5: z = 1.12 + 0.06 * ease((lt - e2) / (e3 - e2))
            else: z = 1.18 - 0.18 * ease((lt - e3 - 1.5) / 1.5)
            cam = (W / 2, H / 2, 1.0)   # no zoom: the whole team and Bumble stay in frame
        else:
            cam = (W / 2, H / 2, 1.0)
    im = zoom(im, *cam); d = ImageDraw.Draw(im)
    for h in hud: draw_hud(im, d, h, g)
    return im.resize((W, H), Image.LANCZOS)


def draw_hud(im, d, h, g):
    kind = h[0]
    if kind == "label":
        _, x, y, name, sub = h; label(d, x, y, name, 34, sub=sub)
    elif kind == "title":
        _, a, big = h
        y = 150 if big else 80
        sz = 62 if big else 40
        w = 900 if big else 620
        rrect(d, W / 2 - w / 2 * a, y - sz * 0.9, W / 2 + w / 2 * a, y + sz * 0.9, sz * 0.9, (255, 250, 235), w=6)
        if a > 0.6:
            text(d, W / 2 + sz * 0.55, y + 2, "Bumble & the Gem Team", sz, OUT)
            gem_icon(d, W / 2 - w / 2 + sz * 0.95, y, sz * 0.42)
    elif kind == "mission":
        a = h[1]; x0, y0, x1, y1 = 900, 50, 1880, 520
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        bx0, by0 = cx - (cx - x0) * a, cy - (cy - y0) * a; bx1, by1 = cx + (x1 - cx) * a, cy + (y1 - cy) * a
        rrect(d, bx0 - 14, by0 - 14, bx1 + 14, by1 + 14, 46, (246, 130, 60), w=6)
        if a > 0.95:
            mv = MapView((x0 + 10, y0 + 70, x1 - 10, y1 - 10))
            draw_map(d, mv, route(), progress=1.0, t=g, van=False)
            rrect(d, cx - 230, y0 - 4, cx + 230, y0 + 58, 30, (255, 250, 235), w=5)
            text(d, cx, y0 + 27, "TODAY'S MISSION", 36, (175, 80, 255))
    elif kind == "place":
        a = h[1]
        rrect(d, 40, 40 - 120 * (1 - a), 640, 150 - 120 * (1 - a), 34, (255, 250, 235), w=5)
        text(d, 340, 80 - 120 * (1 - a), "Vorderer Gosausee", 40, OUT)
        text(d, 340, 124 - 120 * (1 - a), "Gosau, Austria  ·  the Dachstein behind it", 22, (130, 96, 120), "SemiBold")
    elif kind == "timer":
        p = h[1]
        rrect(d, W / 2 - 240, 40, W / 2 + 240, 150, 50, (255, 250, 235), w=5)
        text(d, W / 2, 72, "Can you find it?", 34, OUT)
        for j in range(3):
            fill = (175, 80, 255) if p > (j + 1) / 3.4 else (226, 214, 236)
            gem_icon(d, W / 2 - 70 + j * 70, 118, 18, fill)
    elif kind == "flash":
        a = max(0.0, min(1.0, h[1]))
        if a > 0:
            im.paste(Image.blend(im, Image.new("RGB", im.size, (255, 255, 255)), 0.6 * a))
    elif kind == "found":
        a = h[1]
        s = 0.4 + 0.6 * a
        rrect(d, W / 2 - 330 * s, 70, W / 2 + 330 * s, 70 + 150 * s, 60 * s, (255, 236, 140), w=7)
        if a > 0.5:
            gem_icon(d, W / 2 - 268, 70 + 75 * s, 40, (175, 80, 255))
            text(d, W / 2 + 40, 70 + 75 * s, "GEM FOUND!", 76, (120, 50, 170))
            for j in range(6):
                ang = g * 2 + j * 1.047
                sparkle(d, W / 2 + math.cos(ang) * 420, 145 + math.sin(ang) * 110, 18)
    elif kind == "end":
        a = h[1]
        y = 1000 + 100 * (1 - a)
        rrect(d, W / 2 - 470, y - 60, W / 2 + 470, y + 22, 30, (255, 250, 235), w=4)
        text(d, W / 2, y - 37, "For parents: Munich - Salzburg - Hallstatt, with the Gosausee gem", 22, (130, 96, 120), "SemiBold")
        text(d, W / 2, y - 6, "Drive this route yourself: roamgem.com", 28, (120, 50, 170), "Bold")
        rrect(d, W / 2 - 370, 60, W / 2 + 370, 160, 50, (255, 250, 235), w=6)
        gem_icon(d, W / 2 - 310, 110, 26)
        text(d, W / 2 + 24, 112, "Bumble & the Gem Team", 48, OUT)


_P = None
def _render(i):
    shots, env, total = _P
    frame(i / FPS, shots, env, total).save(f"{D}/f/{i:05d}.jpg", quality=90)


def music_file():
    p = f"{D}/m{MUSIC_ID}.mp3"
    if not os.path.exists(p):
        req = urllib.request.Request("https://ai-workflow-production-4c95.up.railway.app/api/stock/music",
                                     data=json.dumps({"tag": "children", "count": 3}).encode(), headers={"Content-Type": "application/json"})
        tr = next(x for x in json.load(urllib.request.urlopen(req, timeout=60)) if x["id"] == MUSIC_ID)
        urllib.request.urlretrieve(tr["url"], p)
    return p


def fetch_trip():
    p = f"{D}/trip.json"
    if not os.path.exists(p):
        req = urllib.request.Request(f"https://roamgem.com/api/trips/{TRIP}", headers={"x-rg-internal": "1"})
        open(p, "wb").write(urllib.request.urlopen(req, timeout=60).read())


def main():
    global _P
    os.makedirs(f"{D}/f", exist_ok=True)
    fetch_trip()
    shots, voice, subs, env, total = timeline()
    print(f"total {total:.1f} s")
    if "--still" in sys.argv:
        for g in map(float, sys.argv[sys.argv.index("--still") + 1].split(",")):
            frame(g, shots, env, total).save(f"{D}/still_{g:05.1f}.png")
        return
    for f in os.listdir(f"{D}/f"): os.remove(f"{D}/f/{f}")
    _P = (shots, env, total)
    with Pool(4) as pool: list(pool.imap_unordered(_render, range(int(total * FPS)), chunksize=20))
    sys.path.insert(0, os.path.join(HERE, "..", "whatif"))
    import mix as M
    M.MUSIC_LUFS = -22.0   # a kids' show: the music a little more present than in What If, still well under the voices
    out = f"{D}/gemteam_pilot.mp4"
    m = M.mix(voice, [], music_file(), total, f"{D}/audio.wav", f"{D}/mixwork")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{D}/f/%05d.jpg", "-i", f"{D}/audio.wav", "-c:v", "libx264",
                    "-pix_fmt", "yuv420p", "-crf", "19", "-preset", "medium", *M.AAC, "-shortest", "-movflags", "+faststart", out], check=True)
    def ts(x):
        ms = int(round(x * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    open(out.replace(".mp4", ".srt"), "w").write("\n".join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{c}\n" for i, (a, b, c) in enumerate(subs)))
    print(json.dumps(m), out)


if __name__ == "__main__":
    main()
