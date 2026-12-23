"""Wild Logic proof v2 (23 Dec 2026): "Why crows never forget your face", rebuilt for a MUCH clearer explanation after
Jarne on v1 ("het is wel oké, vooral de tweede video, maar de uitleg is nog altijd redelijk slecht uitgelegd; het moet
heel duidelijk worden uitgelegd"; CLAUDE.md rule "Clear explanation").

What changed vs v1 (wild_logic.py):
- one idea per sentence, every sentence its own voice clip, so a caption is on screen exactly while its sentence plays
  (no Whisper here: the model host is blocked, so caption timing comes from the real TTS clip lengths, not word guesses);
- the mechanism is drawn by us (PIL): "this face = danger, other mask = ignored", a definition card for "mobbing",
  a 4-step chain (net -> crows scream -> young copy parents -> whole flock knows), a neighbourhood group-chat analogy,
  a bar chart (1 in 3 after 15 months -> 2 in 3 after ~3 years) and a cause -> effect "why it helps" card;
- the key point is repeated once at the end over the full 4-step chain;
- a deeper male narrator (Kokoro am_fenrir at 1.0: 58 s; am_michael ran 66 s, over the 60 s cap), a new picture or graphic every 2-3 s;
- no new AI images: the v1 stills (work/img/wl*.jpg) plus our own graphics ($0).

Facts: the same, sourced list as wild_logic.py's docstring (Marzluff, University of Washington, 2006; 7 crows caught in
a caveman mask; a neutral mask ignored; ~30% scolding after 1.25 years, ~66% after almost 3 years (Marzluff et al. 2010,
Animal Behaviour); social learning from parents and flock (Marzluff & Pecoraro 2012, Proc. R. Soc. B; most scolding
birds were never caught); scolding faded after about 17 years (Sept 2023 walk)). Nothing new is claimed.
  python3 wild_logic_v2.py
"""
import json, math, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import kit as K  # noqa: E402
from kit import W, H, FPS, font, ease, INTER, FRAUNCES, GOLD, WHITE, INK  # noqa: E402

NAME = "wild_logic_v2"
VOICE, SPEED = os.environ.get("WL_VOICE", "am_fenrir"), float(os.environ.get("WL_SPEED", "1.0"))
GAP = 0.16
RED, GREEN, GREY, PANEL = (235, 80, 70), (120, 210, 130), (170, 175, 180), (16, 20, 24)
BLACKF, BOLDF = INTER.format("Black"), INTER.format("Bold")

# ---------- script: one sentence per clip; cap = what the caption shows (words between * are gold) ----------
# shots: ("img", name, fx) or ("dia", fn, arg); a line's shots split its time evenly
LINES = [
    dict(say="Scientists caught seven crows while wearing this mask.", cap="Scientists caught *7 crows* while wearing this mask.",
         shots=[("img", "wl01_mask", {"move": "in", "focus": (0.45, 0.5)})], tag="7 CROWS"),
    dict(say="Years later, crows that were never caught still screamed at it.", cap="Years later, crows that were *never caught* still screamed at it.",
         shots=[("img", "wl07_mob", {"move": "in", "flash": 1, "shake": 0.8})]),
    dict(say="How can a bird know a face it never met?", cap="How can a bird know a face it *never met?*",
         shots=[("img", "wl02_eye", {"move": "in", "focus": (0.5, 0.35)})]),
    dict(say="Seattle, two thousand six. Researchers wore a caveman mask.", cap="Seattle, 2006. Researchers wore a *caveman mask.*",
         shots=[("img", "wl03_campus", {"move": "right"}), ("img", "wl01_mask", {"move": "out"})]),
    dict(say="They netted seven crows, put a ring on each leg, and let them go.", cap="They netted 7 crows, put a ring on each leg, and *let them go.*",
         shots=[("img", "wl04_net", {"move": "in", "flash": 1, "shake": 0.5}), ("img", "wl05_band", {"move": "out"})]),
    dict(say="The crows saw that face.", cap="The crows *saw that face.*",
         shots=[("img", "wl02_eye", {"move": "out"})]),
    dict(say="Another mask? The crows ignored it.", cap="Another mask? The crows *ignored it.*",
         shots=[("img", "wl06_neutral", {"move": "up"}), ("dia", "faces", None)]),
    dict(say="Then the caveman came back, and the crows mobbed him.", cap="Then the caveman came back, and the crows *mobbed* him.",
         shots=[("img", "wl01_mask", {"move": "in"}), ("img", "wl07_mob", {"move": "in", "flash": 1, "shake": 1.0})]),
    dict(say="Mobbing means many crows diving and screaming together, to chase a danger away.",
         cap="*Mobbing* = many crows diving and screaming together, to chase a danger away.",
         shots=[("dia", "mobbing", None)]),
    dict(say="One. The masked man catches seven crows.", cap="1. The masked man catches 7 crows.", shots=[("dia", "steps", 1)]),
    dict(say="Two. Crows that saw it scream at him.", cap="2. Crows that saw it *scream at him.*", shots=[("dia", "steps", 2)]),
    dict(say="Three. Young crows watch their parents, and copy them.", cap="3. Young crows watch their parents, and *copy them.*", shots=[("dia", "steps", 3)]),
    dict(say="Four. Soon the whole flock knows that face.", cap="4. Soon the *whole flock* knows that face.", shots=[("dia", "steps", 4)]),
    dict(say="It's like a neighbourhood group chat, warning everyone about one stranger.",
         cap="Like a neighbourhood *group chat*, warning everyone about one stranger.",
         shots=[("dia", "chat", None)]),
    dict(say="After fifteen months, one in three crows screamed at the mask.", cap="After 15 months: *1 in 3* crows screamed at the mask.",
         shots=[("dia", "bars", 1)]),
    dict(say="After about three years, two in three.", cap="After about 3 years: *2 in 3.*", shots=[("dia", "bars", 2)]),
    dict(say="Why? A crow that remembers danger stays away, and survives.", cap="Why? A crow that *remembers danger* stays away, and *survives.*",
         shots=[("img", "wl08_chick", {"move": "in"}), ("dia", "why", None)]),
    dict(say="The grudge lasted seventeen years.", cap="The grudge lasted *17 years.*",
         shots=[("img", "wl10_late", {"move": "in"})], tag="17 YEARS"),
    dict(say="So remember: crows warn each other about dangerous people, and never forget a face.",
         cap="So remember: crows *warn each other* about dangerous people, and *never forget a face.*",
         shots=[("dia", "steps", 5), ("img", "wl09_wires", {"move": "down"})]),
    dict(say="What animal should I explain next?", cap="What animal should I explain *next?*",
         shots=[("img", "wl01_mask", {"move": "out"})]),
]


# ---------- voice: one clip per line, cached by text ----------
def voice(work):
    os.makedirs(f"{work}/vo", exist_ok=True); todo = []
    for i, ln in enumerate(LINES):
        p = f"{work}/vo/{i:02d}.mp3"; key = f"{VOICE}|{SPEED}|{ln['say']}"
        if not (os.path.exists(p) and os.path.exists(p + ".txt") and open(p + ".txt").read() == key): todo.append((i, ln["say"], p))
    if todo:
        code = ("import sys,json; sys.path.insert(0,'/tmp/claude-0/tts'); from say import say\n"
                f"for i,t,p in json.loads(sys.argv[1]): say(t, {VOICE!r}, p, speed={SPEED})")
        subprocess.run([K.TTS_PY, "-c", code, json.dumps(todo)], check=True)
        for i, t, p in todo: open(p + ".txt", "w").write(f"{VOICE}|{SPEED}|{t}")
    out = []
    for i in range(len(LINES)):
        p = f"{work}/vo/{i:02d}.mp3"; q = f"{work}/vo/{i:02d}_t.wav"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", p, "-af",
                        "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,apad=pad_dur=0.05",
                        q], check=True)
        d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", q], capture_output=True, text=True).stdout)
        out.append((q, d))
    return out


def timeline(vo):
    t = 0.05; lines = []; shots = []
    for ln, (p, d) in zip(LINES, vo):
        lines.append({"start": t, "end": t + d, "say": ln["say"], "cap": ln["cap"], "file": p, "tag": ln.get("tag")})
        n = len(ln["shots"])
        for k, s in enumerate(ln["shots"]):
            shots.append({"kind": s[0], "what": s[1], "arg": s[2], "start": t + d * k / n})
        t += d + GAP
    total = t + 1.0
    for i, s in enumerate(shots): s["end"] = shots[i + 1]["start"] if i + 1 < len(shots) else total
    shots[0]["start"] = 0.0
    return lines, shots, total


# ---------- graphics (all text ours, sized for a phone: labels >= 54 px) ----------
_cache = {}


def crop(name, box, size):
    k = (name, box, size)
    if k not in _cache:
        im = Image.open(os.path.join(HERE, "work", "img", f"{name}.jpg")).convert("RGB").crop(box).resize((size, size), Image.LANCZOS)
        m = Image.new("L", (size, size), 0); ImageDraw.Draw(m).ellipse([0, 0, size - 1, size - 1], fill=255)
        _cache[k] = (im, m)
    return _cache[k]


ICON = {"mask": ("wl01_mask", (230, 530, 440, 740)), "neutral": ("wl06_neutral", (275, 335, 435, 495)),
        "net": ("wl04_net", (100, 250, 620, 770)), "mob": ("wl07_mob", (80, 500, 640, 1060)),
        "chick": ("wl08_chick", (60, 450, 700, 1090)), "flock": ("wl09_wires", (60, 300, 700, 940))}


def icon(fr, key, cx, cy, size, ring=GOLD, width=8):
    im, m = crop(*ICON[key], size)
    fr.paste(im, (int(cx - size / 2), int(cy - size / 2)), m)
    ImageDraw.Draw(fr).ellipse([cx - size / 2 - width / 2, cy - size / 2 - width / 2, cx + size / 2 + width / 2, cy + size / 2 + width / 2], outline=ring, width=width)


def backdrop():
    if "bg" not in _cache:
        im = K.base("wl09_wires").resize((W, H)).filter(ImageFilter.GaussianBlur(18))
        _cache["bg"] = Image.blend(im, Image.new("RGB", (W, H), (8, 12, 14)), 0.72)
    return _cache["bg"].copy()


def text(d, xy, s, size, fill=WHITE, f=BLACKF, anchor="mm", sw=0):
    d.text(xy, s, font=font(f, size), fill=fill, anchor=anchor, stroke_width=sw, stroke_fill=INK)


def fit(d, s, size, maxw, f=BLACKF):
    while d.textlength(s, font=font(f, size)) > maxw and size > 30: size -= 2
    return size


def header(d, s, y=250, color=GOLD):
    sz = fit(d, s, 74, W - 120); text(d, (W / 2, y), s, sz, color)


def pop(age, dur=0.28): return ease(min(1.0, max(0.0, age / dur)))


def dia_faces(age, arg):
    fr = backdrop(); d = ImageDraw.Draw(fr)
    header(d, "THE CROWS' RULE")
    for k, (key, label, col, sub) in enumerate([("mask", "DANGER", RED, "this face hurt us"), ("neutral", "IGNORED", GREY, "no harm done")]):
        a = pop(age - 0.15 - k * 0.45)
        if a <= 0: continue
        cy = 560 + k * 480; sz = int(300 * (0.8 + 0.2 * a))
        icon(fr, key, 300, cy, sz, ring=col, width=12)
        text(d, (530, cy - 50), label, 92, col, anchor="lm")
        text(d, (532, cy + 50), sub, 54, WHITE, f=BOLDF, anchor="lm")
    return fr


def dia_mobbing(age, arg):
    fr = K.camera({"img": "wl07_mob", "fx": {"move": "in"}}, min(1, age / 4), 0)
    fr = Image.blend(fr, Image.new("RGB", (W, H), (8, 10, 12)), 0.55); d = ImageDraw.Draw(fr, "RGBA")
    a = pop(age)
    d.rounded_rectangle([70, 230, W - 70, 1210], radius=40, fill=(16, 20, 24, int(225 * a)), outline=GOLD + (int(255 * a),), width=5)
    if a <= 0.05: return fr
    text(d, (W / 2, 340), "MOBBING", 120, GOLD, f=FRAUNCES)
    text(d, (W / 2, 445), "what it means:", 52, GREY, f=BOLDF)
    rows = [("many crows", 0.5), ("dive + scream", 1.1), ("together", 1.7)]
    for k, (s, t0) in enumerate(rows):
        b = pop(age - t0)
        if b > 0: text(d, (W / 2, 570 + k * 120), s, int(84 * (0.85 + 0.15 * b)), WHITE)
    b = pop(age - 2.4)
    if b > 0:
        text(d, (W / 2, 925), "↓", 90, GOLD, f=BOLDF)
        text(d, (W / 2, 1070), "to chase a danger away", fit(d, "to chase a danger away", 66, W - 220), GREEN)
    return fr


STEPS = [("net", "Masked man catches 7 crows"), ("mob", "Crows that saw it scream at him"),
         ("chick", "Young crows copy their parents"), ("flock", "The whole flock knows the face")]


def dia_steps(age, k):
    """k = 1..4: steps up to k shown, k highlighted (the new one pops in); k = 5: the full chain as the recap."""
    fr = backdrop(); d = ImageDraw.Draw(fr, "RGBA")
    header(d, "HOW THE WARNING SPREADS" if k < 5 else "CROWS WARN EACH OTHER", 230)
    y0, step = 390, 232
    for i, (ic, label) in enumerate(STEPS, 1):
        if i > k and k < 5: break
        new = (i == k) if k < 5 else False
        a = pop(age - (0.0 if not new else 0.05)) if new else 1.0
        if k == 5: a = pop(age - 0.12 * (i - 1))
        if a <= 0: continue
        cy = y0 + (i - 1) * step
        on = new or k == 5
        x_off = int((1 - a) * 120)
        d.rounded_rectangle([60 + x_off, cy - 105, W - 60 + x_off, cy + 105], radius=34,
                            fill=(40, 34, 18, 235) if on else (16, 20, 24, 215), outline=(GOLD if on else (80, 86, 92)) + (255,), width=5 if on else 3)
        d.ellipse([90 + x_off, cy - 42, 174 + x_off, cy + 42], fill=GOLD if on else (80, 86, 92))
        text(d, (132 + x_off, cy + 2), str(i), 58, INK)
        icon(fr, ic, 290 + x_off, cy, 170, ring=GOLD if on else (80, 86, 92), width=5)
        d = ImageDraw.Draw(fr, "RGBA")
        words = label.split(); l1 = " ".join(words[:len(words) // 2 + (len(words) % 2)]); l2 = " ".join(words[len(words) // 2 + (len(words) % 2):])
        col = WHITE if on else (190, 195, 200)
        text(d, (400 + x_off, cy - 34), l1, 54, col, anchor="lm"); text(d, (400 + x_off, cy + 34), l2, 54, col, anchor="lm")
        if i < 4 and (i < k or k == 5):
            text(d, (W / 2, cy + step / 2 + 2), "▼", 40, GOLD, f=BOLDF)
    if k == 5:
        b = pop(age - 0.8)
        if b > 0:
            d.rounded_rectangle([110, 1225, W - 110, 1345], radius=30, fill=(150, 36, 30, int(240 * b)))
            text(d, (W / 2, 1285), "NEVER FORGET A FACE", fit(d, "NEVER FORGET A FACE", 66, W - 280), WHITE + (int(255 * b),))
    return fr


def dia_chat(age, arg):
    fr = backdrop(); d = ImageDraw.Draw(fr, "RGBA")
    header(d, "LIKE A GROUP CHAT", 220)
    px0, py0, px1, py1 = 170, 320, W - 170, 1300
    d.rounded_rectangle([px0, py0, px1, py1], radius=60, fill=(22, 24, 28, 255), outline=(90, 95, 100, 255), width=6)
    d.rounded_rectangle([px0 + 6, py0 + 6, px1 - 6, py0 + 130], radius=54, fill=(34, 60, 52, 255))
    text(d, (W / 2, py0 + 68), "Neighbourhood", 50, WHITE, f=BOLDF)
    msgs = [(0.2, "left", "Watch out for this guy!", True), (1.2, "right", "Got it. Staying away.", False),
            (1.9, "left", "Never met him. But noted!", False)]
    y = py0 + 170
    for t0, side, s, pic in msgs:
        a = pop(age - t0, 0.22)
        if a <= 0: break
        sz = fit(d, s, 46, px1 - px0 - 150, BOLDF); tw = d.textlength(s, font=font(BOLDF, sz))
        h = 90 + (230 if pic else 0)
        x0 = px0 + 40 if side == "left" else px1 - 40 - tw - 60
        x1 = x0 + max(tw + 60, 300 if pic else 0)
        yy = y + (1 - a) * 40
        d.rounded_rectangle([x0, yy, x1, yy + h], radius=28, fill=(48, 52, 58, int(255 * a)) if side == "left" else (40, 110, 80, int(255 * a)))
        if pic:
            icon(fr, "mask", x0 + 150, yy + 125, 200, ring=RED, width=6); d = ImageDraw.Draw(fr, "RGBA")
        text(d, (x0 + 30, yy + h - 45), s, sz, WHITE, f=BOLDF, anchor="lm")
        y += h + 30
    return fr


def dia_bars(age, k):
    fr = backdrop(); d = ImageDraw.Draw(fr, "RGBA")
    header(d, "CROWS SCREAMING AT THE MASK", 230)
    base_y, top_y = 1200, 430
    bars = [("15 months", 0.30, "1 in 3"), ("about 3 years", 0.66, "2 in 3")]
    d.line([(110, base_y), (W - 110, base_y)], fill=(200, 200, 200), width=5)
    for i, (lab, v, big) in enumerate(bars):
        cx = 330 + i * 420
        if i + 1 > k:
            text(d, (cx, base_y + 70), lab, 54, (110, 115, 120), f=BOLDF); continue
        grow = ease(min(1, max(0, (age - 0.1) / 0.9))) if i + 1 == k else 1.0
        h = (base_y - top_y) * v * grow
        d.rounded_rectangle([cx - 120, base_y - h, cx + 120, base_y], radius=18, fill=GOLD if i + 1 == k else (150, 125, 75))
        if grow > 0.6:
            text(d, (cx, base_y - h - 120), big, 90, WHITE, f=FRAUNCES)
            text(d, (cx, base_y - h - 45), f"(~{int(v * 100)}%)", 50, GREY, f=BOLDF)
        text(d, (cx, base_y + 70), lab, 54, WHITE, f=BOLDF)
    return fr


def dia_why(age, arg):
    fr = backdrop(); d = ImageDraw.Draw(fr, "RGBA")
    header(d, "WHY IT HELPS THE CROW", 230)
    boxes = [("Remembers", "the danger", GOLD), ("Stays", "away", WHITE), ("Survives", "", GREEN)]
    for i, (a1, a2, col) in enumerate(boxes):
        a = pop(age - 0.1 - i * 0.55)
        if a <= 0: continue
        cy = 450 + i * 330
        d.rounded_rectangle([170, cy - 110, W - 170, cy + 110], radius=34, fill=(16, 20, 24, int(235 * a)), outline=col + (int(255 * a),), width=6)
        if a2: text(d, (W / 2, cy - 38), a1, 78, col); text(d, (W / 2, cy + 48), a2, 60, WHITE, f=BOLDF)
        else: text(d, (W / 2, cy), a1, 92, col)
        if i < 2: text(d, (W / 2, cy + 165), "▼", 56, GOLD, f=BOLDF)
    return fr


DIA = {"faces": dia_faces, "mobbing": dia_mobbing, "steps": dia_steps, "chat": dia_chat, "bars": dia_bars, "why": dia_why}


def frame_of(shot, t, idx):
    age = t - shot["start"]
    if shot["kind"] == "img":
        u = age / max(0.1, shot["end"] - shot["start"] + K.XF)
        sh = {"img": shot["what"], "fx": shot["arg"]}
        return K.effects(K.camera(sh, u, idx), shot["arg"], t, u)
    fr = DIA[shot["what"]](age, shot["arg"])
    z = 1.0 + 0.025 * min(1, age / 3)  # slow breathing push so graphics are never frozen
    if z > 1.001:
        cw, ch = W / z, H / z; fr = fr.transform((W, H), Image.EXTENT, ((W - cw) / 2, (H - ch) / 2, (W + cw) / 2, (H + ch) / 2), Image.BICUBIC)
    return fr


# ---------- captions: whole sentence for exactly its clip, wrapped, big ----------
def caption(fr, lines, t):
    cur = [ln for ln in lines if ln["start"] - 0.03 <= t <= ln["end"] + 0.12]
    if not cur: return fr
    ln = cur[-1]; d = ImageDraw.Draw(fr, "RGBA")
    toks = []  # (word, gold)
    gold = False
    for w in ln["cap"].split():
        g0 = w.startswith("*"); g1 = w.endswith("*") or w.rstrip(".,?!:").endswith("*")
        if g0: gold = True
        toks.append((w.replace("*", ""), gold))
        if g1: gold = False
    size = 70
    while True:
        f = font(BLACKF, size); rows = [[]]; wd = 0
        for w, g in toks:
            ww = d.textlength(w.upper() + " ", font=f)
            if wd + ww > W - 130 and rows[-1]: rows.append([]); wd = 0
            rows[-1].append((w, g, ww)); wd += ww
        if len(rows) <= 3 or size <= 52: break
        size -= 4
    lh = size * 1.22; y0 = 1560 - lh * (len(rows) - 1) / 2
    a = min(1.0, (t - ln["start"] + 0.03) / 0.08)
    for r, row in enumerate(rows):
        x = W / 2 - sum(x[2] for x in row) / 2 + d.textlength(" ", font=f) / 2
        for w, g, ww in row:
            d.text((x, y0 + r * lh), w.upper(), font=f, fill=(GOLD if g else WHITE) + (int(255 * a),), anchor="lm", stroke_width=9, stroke_fill=INK)
            x += ww
    return fr


def render():
    work = os.path.join(HERE, "work", NAME); os.makedirs(f"{work}/f", exist_ok=True)
    out = os.path.join(HERE, "out", f"{NAME}.mp4")
    vo = voice(work)
    lines, shots, total = timeline(vo)
    print(f"{NAME}: {total:.1f} s, {len(shots)} shots, longest shot {max(s['end'] - s['start'] for s in shots):.1f} s", flush=True)
    if os.environ.get("TIMING_ONLY"):
        for ln in lines: print(f"  {ln['start']:5.1f}-{ln['end']:5.1f} {ln['say']}")
        return
    subprocess.run(f"rm -f {work}/f/*.jpg", shell=True)
    spec = {"series": "Wild Logic"}
    nf = int(round(total * FPS))
    for i in range(nf):
        t = i / FPS
        si = max(k for k, s in enumerate(shots) if s["start"] <= t + 1e-6)
        fr = frame_of(shots[si], t, si)
        if si > 0 and t - shots[si]["start"] < K.XF:
            fr = Image.blend(frame_of(shots[si - 1], t, si - 1), fr, ease((t - shots[si]["start"]) / K.XF))
        fr = K.grade(fr, t)
        for ln in lines:
            if ln["tag"]: fr = K.tag(fr, ln["tag"], t - ln["start"] - 0.15, ln["end"] - ln["start"] + 0.6)
        fr = K.title_card(fr, spec, t)
        fr = caption(fr, lines, t)
        fr.save(f"{work}/f/{i:05d}.jpg", quality=90)
        if i % 300 == 0: print(f"  frame {i}/{nf}", flush=True)
    voice_in = [(ln["file"], ln["start"]) for ln in lines]
    fx = [("wind", max(0, s["start"] - 0.25), 0.6, 1.0) for s in shots[1:] if s["kind"] == "img"]
    fx += [("hit", ln["start"] + 0.1, 1.0, 0.8) for ln in lines if ln["tag"]]
    m = K.M.render(work, voice_in, fx, os.path.join(HERE, "work", "music", "m871.mp3"), total, out)
    # the grain on flat graphics bloats crf 21 (~160 MB); re-encode the picture once, sound copied untouched
    tmp = out + ".small.mp4"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", out, "-c:v", "libx264", "-crf", "24", "-preset", "medium", "-pix_fmt", "yuv420p",
                    "-c:a", "copy", "-movflags", "+faststart", tmp], check=True)
    os.replace(tmp, out)
    with open(os.path.join(work, f"{NAME}.srt"), "w") as f:
        ts = lambda x: f"{int(x // 3600):02d}:{int(x % 3600 // 60):02d}:{int(x % 60):02d},{int(x * 1000 % 1000):03d}"
        for k, ln in enumerate(lines, 1): f.write(f"{k}\n{ts(ln['start'])} --> {ts(ln['end'])}\n{ln['cap'].replace('*', '')}\n\n")
    json.dump({"total": total, "voice": VOICE, "speed": SPEED, "mix": m,
               "lines": [{k: v for k, v in ln.items() if k != "file"} for ln in lines]}, open(os.path.join(work, "timeline.json"), "w"), indent=1)
    sheet = os.path.join(HERE, "out", f"{NAME}_sheet.jpg")
    n = int(total // 2.5) + 1; cols = 6
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", out, "-vf", f"fps=1/2.5,scale=216:384,tile={cols}x{math.ceil(n / cols)}", "-frames:v", "1", sheet], check=True)
    print(json.dumps({"out": out, "total": round(total, 2), "mix": m}))


if __name__ == "__main__":
    render()
