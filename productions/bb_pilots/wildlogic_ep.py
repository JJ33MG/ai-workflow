"""Wild Logic episode maker (Black Box channel, 23 Dec 2026; Jarne: "begin maar met zo video's te uploaden op de blackbox;
we geven het 3 weken"). One animal "why" Short from ONE episode file (episodes/wlNN_slug.json): the look and the clear-
explanation structure of wild_logic_v2.py (the approved proof), but every word, picture and diagram comes from data.

  python3 wildlogic_ep.py episodes/wl02_x.json check     # rules only (script, facts, sources, kit text); no cost
  python3 wildlogic_ep.py episodes/wl02_x.json images    # fetch reused stills, make the new ones (Grok, one at a time)
  python3 wildlogic_ep.py episodes/wl02_x.json timing    # voice + timing only (is it 45-60 s, <= 2.6 words/s?)
  python3 wildlogic_ep.py episodes/wl02_x.json render    # the Short: out/wild_logic_NN_slug.mp4 + sheet + .srt
  python3 wildlogic_ep.py episodes/wl02_x.json publish   # upload to the Brain library + upload kit (never to YouTube)
  python3 wildlogic_ep.py episodes/wl02_x.json republish # a remake replaces the not-yet-online library row (and its slot)
  python3 wildlogic_ep.py episodes/wl02_x.json all       # check, images, render, publish

Structure every episode must have (CLAUDE.md "Clear explanation", "Hook first"; checked by check()):
  hook line first (<= 3.5 s spoken) -> the question -> the story in plain steps -> a definition card for every term ->
  numbered step diagram (one step per sentence) -> one everyday analogy -> a number graphic where a number matters ->
  the why (cause -> effect chain) -> recap over the full step diagram -> "What animal should I explain next?".
Shots: ["img", still, {move, focus, flash, shake}] or ["dia", diagram, arg]; a line's shots share its time.
Diagram types: compare, definition, steps (arg = step 1..N, or "recap"), chat, bars (arg = bars shown), chain.
Narrator (Jarne, 24 Dec: "een stem die past bij het dier, dat het zogezegd het dier is dat uitlegt ... met bepaalde
accenten, te zien waar ze vandaan komen"): with `narrator` {voice, pitch, speed, accentNote} the animal tells its own
story in the first person, in a Kokoro voice whose accent fits where it lives (table in WILD_LOGIC.md); check() wants
first-person lines and the end line END_LINE_FIRST; render() checks every voice line is intelligible (local Whisper
when a model is on disk, else speech-rate and gap checks) and refuses garbled lines.
See WILD_LOGIC.md for the file format and the rules."""
import json, math, os, re, subprocess, sys, time
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import kit as K  # noqa: E402
from kit import W, H, FPS, font, ease, INTER, FRAUNCES, GOLD, WHITE, INK  # noqa: E402

B = os.environ.get("BRAIN_URL", "https://ai-workflow-production-4c95.up.railway.app")
IMG = os.path.join(HERE, "work", "img")
STILLS = os.path.join(HERE, "stills.json")      # every still ever made: name -> {url, prompt}; reused across episodes
KITS = os.path.join(HERE, "..", "youtube_kits.json")
GAP = 0.16
MAX_NEW_IMAGES = 12
MIN_S, MAX_S = 45.0, 60.0                         # 24 Dec: a calmer, simpler Short may be 45 s (aim 45-55)
# Clear before funny (Jarne, 24 Dec, on the crow remake: "als hij praat, klinkt het onduidelijk"): character comes from the
# wording, never from pitch. Narrator episodes (except `legacy` ones made before this rule) keep these limits:
MAX_PITCH, MAX_SPEED, MAX_WORDS, MAX_WPS = 1.03, 1.0, 10, 2.6
UPLOAD_MAX_BYTES = 44 * 1024 * 1024             # POST /api/videos/upload takes 46 MB
RED, GREEN, GREY = (235, 80, 70), (120, 210, 130), (170, 175, 180)
COLORS = {"gold": GOLD, "red": RED, "green": GREEN, "grey": GREY, "white": WHITE}
BLACKF, BOLDF = INTER.format("Black"), INTER.format("Bold")
END_LINE = "What animal should I explain next?"
END_LINE_FIRST = "Which animal should talk next?"   # the animal itself speaks (narrator episodes)
# Kokoro voices by accent (lang stays en-us: English words, the voice gives the accent). Jarne's samples 24 Dec.
VOICES = {"american": ["am_puck", "am_fenrir", "am_michael", "am_adam", "am_echo", "am_eric", "am_liam", "am_onyx", "af_heart", "af_bella", "af_nicole", "af_sarah", "af_sky", "af_river", "af_jessica", "af_kore", "af_nova", "af_alloy", "af_aoede"],
          "british": ["bm_lewis", "bm_george", "bm_daniel", "bm_fable", "bf_emma", "bf_alice", "bf_isabella", "bf_lily"],
          "spanish": ["em_alex", "ef_dora"], "french": ["ff_siwis"], "italian": ["im_nicola", "if_sara"],
          "brazilian": ["pm_alex", "pf_dora"], "hindi": ["hm_omega", "hm_psi", "hf_alpha", "hf_beta"],
          "japanese": ["jm_kumo", "jf_alpha", "jf_gongitsune", "jf_nezumi", "jf_tebukuro"],
          "chinese": ["zm_yunjian", "zm_yunxi", "zm_yunxia", "zm_yunyang", "zf_xiaobei", "zf_xiaoni", "zf_xiaoxiao", "zf_xiaoyi"]}
ALL_VOICES = {v for vs in VOICES.values() for v in vs}
FIRST_PERSON = re.compile(r"\b(I|I'm|I've|I'd|I'll|me|my|mine|myself|we|we're|we've|us|our|ours|ourselves)\b", re.I)
MIN_FIRST_PERSON = 0.4   # share of the lines (step lines not counted) that speak as the animal
STYLE = ("Painted storybook illustration, rich gouache and oil brushwork, visible paper texture, warm cinematic rim light, "
         "deep shadows, muted teal and amber palette, vertical 9:16 composition, absolutely no text, no letters, no logos, "
         "no watermark. ")


# ---------- the episode file ----------
def load(path):
    ep = json.load(open(path))
    nar = ep.get("narrator")
    if nar:  # the animal narrates itself: its voice decides voice/speed/pitch
        ep["voice"] = nar["voice"]; ep["speed"] = nar.get("speed", 1.0); ep["pitch"] = nar.get("pitch", 1.0)
    ep.setdefault("voice", "am_fenrir"); ep.setdefault("speed", 1.0); ep.setdefault("pitch", 1.0); ep.setdefault("music", 871)
    ep["endLine"] = END_LINE_FIRST if nar else END_LINE
    ep["name"] = f"wild_logic_{int(ep['n']):02d}_{ep['slug']}"
    return ep


def col(c): return COLORS.get(c, GOLD) if isinstance(c, str) else tuple(c)


def library_title(ep, seconds):
    s = int(round(seconds))  # 59.7 s is "1:00", never "0:60"
    return f"Wild Logic {int(ep['n'])}: {ep['title']} ({s // 60}:{s % 60:02d})"


def description(ep):
    srcs = []
    for f in ep["facts"]:
        for s in f["sources"]:
            if s not in srcs: srcs.append(s)
    tags = " ".join("#" + h.lstrip("#") for h in ep["hashtags"])
    return (f"{ep['description'].strip()}\n\nSources: {'; '.join(srcs)}.\n\n"
            f"Wild Logic, episode {int(ep['n'])}. {ep['endLine']} Subscribe for a new animal every day.\n\n{tags}")


# ---------- rules (no cost) ----------
PLACEHOLDER = re.compile(r"(\bTODO\b|\bTBD\b|lorem ipsum|\bplaceholder\b|\bXXX\b|\{\{|\}\}|\[(?:insert|link|title|url|name)[^\]]*\])", re.I)
REVEALS = re.compile(r"\b(survived|survivors?)\b", re.I)  # videoCheck's Black Box rule; keep the kit clear of it
HASHTAG = re.compile(r"(?<![\w&#])#\w+")


def check(ep, stills=None):
    """Returns a list of problems (empty = fine). Same text rules as src/lib/videoCheck.ts textRules, plus the format."""
    p = []
    stills = stills if stills is not None else (json.load(open(STILLS)) if os.path.exists(STILLS) else {})
    for k in ("n", "slug", "title", "ytTitle", "description", "hashtags", "tags", "hooks", "facts", "lines", "diagrams", "icons", "backdrop"):
        if k not in ep: p.append(f"missing field: {k}")
    if p: return p
    if len(ep["hooks"]) < 5: p.append("write 5 hook candidates (Hook first); the first is the one used")
    if not ep["hooks"][0].strip().startswith(ep["lines"][0]["say"].strip()):
        p.append("hooks[0] (the picked hook) must start with line 1: the hook opens the Short")
    if ep["lines"][-1]["say"].strip() != ep["endLine"]: p.append(f'the last line must be "{ep["endLine"]}"')
    nar = ep.get("narrator")
    if nar:
        if nar.get("voice") not in ALL_VOICES: p.append(f"narrator voice {nar.get('voice')} is not a Kokoro voice of the table (VOICES)")
        if not 0.85 <= float(nar.get("pitch", 1.0)) <= 1.2: p.append("narrator pitch must be 0.85-1.2 (higher or lower garbles words)")
        if not 0.85 <= float(nar.get("speed", 1.0)) <= 1.15: p.append("narrator speed must be 0.85-1.15")
        if not ep.get("legacy"):  # Clear before funny (24 Dec)
            if float(nar.get("pitch", 1.0)) > MAX_PITCH: p.append(f"narrator pitch {nar.get('pitch')}: no pitch shift above {MAX_PITCH} (clarity before character)")
            if float(nar.get("speed", 1.0)) > MAX_SPEED: p.append(f"narrator speed {nar.get('speed')}: at most {MAX_SPEED} (clarity before character)")
            for ln in ep["lines"]:
                if len(ln["say"].split()) > MAX_WORDS: p.append(f"at most {MAX_WORDS} words per sentence: \"{ln['say']}\" has {len(ln['say'].split())}")
        if not str(nar.get("accentNote", "")).strip(): p.append("narrator.accentNote: say which accent and why it fits where the animal lives")
        body = [ln for ln in ep["lines"][:-1] if not re.match(r"^(One|Two|Three|Four|Five)\.", ln["say"])]
        fp = sum(1 for ln in body if FIRST_PERSON.search(ln["say"]))
        if body and fp / len(body) < MIN_FIRST_PERSON:
            p.append(f"first person: only {fp} of {len(body)} lines speak as the animal (I/me/my/we/us/our); at least {int(MIN_FIRST_PERSON * 100)}%")
        if not FIRST_PERSON.search(" ".join(ln["say"] for ln in ep["lines"][:3])): p.append("the animal must speak as itself in the first 3 lines")
    if not ep["ytTitle"].endswith(" #shorts"): p.append('ytTitle must end with " #shorts"')
    if len(ep["ytTitle"]) > 100: p.append("ytTitle longer than 100 characters")
    if len(ep["hashtags"]) != 3: p.append("exactly 3 hashtags")
    if HASHTAG.search(ep["description"]): p.append("no # in the description body (the 3 hashtags are added at the end)")
    d = description(ep)
    if len(HASHTAG.findall(d)) != 3: p.append(f"the description has {len(HASHTAG.findall(d))} hashtags; the rule is exactly 3")
    allt = "\n".join([ep["ytTitle"], d, ep["tags"]] + [ln["say"] + " " + ln["cap"] for ln in ep["lines"]])
    if PLACEHOLDER.search(allt): p.append(f"placeholder text: {PLACEHOLDER.search(allt).group(0)}")
    if REVEALS.search(ep["ytTitle"] + "\n" + d): p.append(f'avoid "{REVEALS.search(ep["ytTitle"] + d).group(0)}" in the kit (videoCheck Black Box rule)')
    if len(d) > 4900: p.append("description over 4,900 characters")
    for i, f in enumerate(ep["facts"]):
        if len(set(f.get("sources", []))) < 2: p.append(f"fact {i + 1} needs 2 different sources: {f.get('text', '')[:60]}")
    types = {v["type"] for v in ep["diagrams"].values()}
    for need in ("steps", "definition"):
        if need not in types: p.append(f"needs a {need} diagram (Clear explanation)")
    if not ep.get("analogy"): p.append("needs one everyday analogy (field analogy, and a line that says it)")
    if not ({"chain"} & types): p.append("needs a chain diagram for the why (cause -> effect)")
    shots = [s for ln in ep["lines"] for s in ln["shots"]]
    if not any(s[0] == "dia" and ep["diagrams"].get(s[1], {}).get("type") == "steps" and s[2] == "recap" for s in shots):
        p.append('the key point must come back once at the end: a ["dia", <steps>, "recap"] shot near the end')
    for s in shots:
        if s[0] == "img" and s[1] not in ep.get("images", {}) and s[1] not in stills: p.append(f"still {s[1]} is neither new (images) nor in stills.json")
        if s[0] == "dia" and s[1] not in ep["diagrams"]: p.append(f"unknown diagram {s[1]}")
    for k, v in ep["icons"].items():
        if v[0] not in ep.get("images", {}) and v[0] not in stills: p.append(f"icon {k}: still {v[0]} unknown")
    new = [n for n in ep.get("images", {}) if n not in stills]
    if len(new) > MAX_NEW_IMAGES: p.append(f"{len(new)} new images; at most {MAX_NEW_IMAGES} per Short (reuse stills)")
    for ln in ep["lines"]:
        if len(ln["say"].split()) > 18: p.append(f"one idea per sentence: shorten \"{ln['say'][:50]}...\"")
        if ln["cap"].replace("*", "").count(" ") + 1 > 18: p.append(f"caption too long: {ln['cap'][:50]}")
    return p


# ---------- stills ----------
def _call(method, path, body=None, timeout=240):
    cmd = ["curl", "-s", "-m", str(timeout), "-X", method, B + path]
    if body is not None: cmd += ["-H", "content-type: application/json", "-d", json.dumps(body)]
    out = subprocess.run(cmd, capture_output=True, text=True).stdout
    try: return json.loads(out)
    except Exception: return {"error": out[:300]}


def local(name):
    if not os.path.isdir(IMG): return None
    return next((os.path.join(IMG, f) for f in os.listdir(IMG) if f.rsplit(".", 1)[0] == name), None)


def images(ep):
    """Reused stills are downloaded from stills.json; new ones (ep.images not in stills.json) are made one at a time
    through the Brain (Grok Imagine, ~2 US cents each, daily cap $2.50 shared), recorded in stills.json at once."""
    os.makedirs(IMG, exist_ok=True)
    stills = json.load(open(STILLS)) if os.path.exists(STILLS) else {}
    need = {s[1] for ln in ep["lines"] for s in ln["shots"] if s[0] == "img"} | {v[0] for v in ep["icons"].values()} | {ep["backdrop"]}
    need |= {d["bg"] for d in ep["diagrams"].values() if d.get("bg")}
    made = 0
    for name in sorted(need):
        if local(name): continue
        if name in stills:
            subprocess.run(["curl", "-s", "-f", "-m", "120", "-o", os.path.join(IMG, f"{name}.jpg"), stills[name]["url"]], check=True)
            continue
        prompt = ep.get("images", {}).get(name)
        if not prompt: raise SystemExit(f"no prompt for new still {name}")
        if made >= MAX_NEW_IMAGES: raise SystemExit(f"more than {MAX_NEW_IMAGES} new images: reuse stills")
        sp = _call("GET", "/api/imagine/spend")
        if sp.get("spentTodayCents", 999) + 2 > sp.get("capCents", 0):
            raise SystemExit(f"Imagine daily cap reached ({sp}); make this episode tomorrow or reuse stills")
        j = _call("POST", "/api/imagine/image", {"prompt": STYLE + prompt, "n": 1, "aspectRatio": "9:16", "agentId": "marketing",
                                                 "businessId": "black-box-files", "note": f"Wild Logic {ep['n']} {name}"})
        if "urls" not in j: raise SystemExit(f"{name}: {j}")
        u = j["urls"][0]
        subprocess.run(["curl", "-s", "-f", "-m", "120", "-o", os.path.join(IMG, f"{name}.{u.rsplit('.', 1)[-1]}"), u], check=True)
        stills[name] = {"url": u, "prompt": prompt, "episode": int(ep["n"]), "cents": j.get("costCents")}
        json.dump(stills, open(STILLS, "w"), indent=1, ensure_ascii=False)  # recorded one by one: a stop halfway loses nothing
        made += 1
        print(f"  new still {name} ({j.get('costCents')} c)", flush=True)
    return made


def music(ep):
    p = os.path.join(HERE, "work", "music", f"m{int(ep['music'])}.mp3")
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p), exist_ok=True)  # Mixkit Stock Music Free License
        subprocess.run(["curl", "-s", "-f", "-m", "120", "-o", p, f"https://assets.mixkit.co/music/{int(ep['music'])}/{int(ep['music'])}.mp3"], check=True)
    return p


# ---------- voice and timing ----------
def voice(ep, work):
    os.makedirs(f"{work}/vo", exist_ok=True); todo = []
    for i, ln in enumerate(ep["lines"]):
        p = f"{work}/vo/{i:02d}.mp3"; key = f"{ep['voice']}|{ep['speed']}|{ep['pitch']}|{ln['say']}"
        if not (os.path.exists(p) and os.path.exists(p + ".txt") and open(p + ".txt").read() == key): todo.append((i, ln["say"], p))
    if todo:
        code = ("import sys,json; sys.path.insert(0,'/tmp/claude-0/tts'); from say import say\n"
                f"for i,t,p in json.loads(sys.argv[1]): say(t, {ep['voice']!r}, p, speed={ep['speed']}, pitch={ep['pitch']}, lang='en-us')")
        subprocess.run([K.TTS_PY, "-c", code, json.dumps(todo)], check=True)
        for i, t, p in todo: open(p + ".txt", "w").write(f"{ep['voice']}|{ep['speed']}|{ep['pitch']}|{t}")
    out = []
    for i in range(len(ep["lines"])):
        p = f"{work}/vo/{i:02d}.mp3"; q = f"{work}/vo/{i:02d}_t.wav"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", p, "-af",
                        "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,apad=pad_dur=0.05",
                        q], check=True)
        d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", q], capture_output=True, text=True).stdout)
        out.append((q, d))
    return out


WORD = re.compile(r"[a-z0-9']+")
NUMWORDS = {"0": "zero", "1": "one", "2": "two", "3": "three", "4": "four", "5": "five", "6": "six", "7": "seven", "8": "eight", "9": "nine"}


def _words(s): return [NUMWORDS.get(w, w) for w in WORD.findall(s.lower().replace("-", " "))]


def _syllables(s):
    n = 0
    for w in _words(s):
        g = len(re.findall(r"[aeiouy]+", w))
        if w.endswith("e") and g > 1 and not w.endswith("le"): g -= 1
        n += max(1, g)
    return n


def _whisper():
    """A local Whisper model if one is on disk (WHISPER_MODEL = a faster-whisper model folder); never downloads."""
    path = os.environ.get("WHISPER_MODEL")
    if not path or not os.path.isdir(path): return None
    try:
        from faster_whisper import WhisperModel
        return WhisperModel(path, device="cpu", compute_type="int8", local_files_only=True)
    except Exception as e:  # noqa: BLE001
        print(f"  (whisper not usable: {e})"); return None


def intelligible(ep, vo):
    """Every voice line must be understandable (Jarne's voices are pitched: a wrong voice/pitch garbles words).
    With a local Whisper model: the line is transcribed back and must keep >= 80% of its words. Without one (no model
    download here), a proxy per line: speaking rate 3.0-7.0 syllables/s (normal speech is about 4-6; garbled Kokoro
    rushes or stretches), no gap
    inside the line longer than 0.75 s (dropped words), and speech present for most of the clip. Returns problems."""
    p = []; model = _whisper(); rep = []
    for ln, (q, d) in zip(ep["lines"], vo):
        words = _words(ln["say"]); rate = _syllables(ln["say"]) / max(0.1, d)
        sil = subprocess.run(["ffmpeg", "-v", "info", "-i", q, "-af", "silencedetect=noise=-40dB:d=0.75", "-f", "null", "-"],
                             capture_output=True, text=True).stderr
        gaps = [float(x) for x in re.findall(r"silence_duration: ([\d.]+)", sil)]
        row = {"say": ln["say"], "s": round(d, 2), "syl_per_s": round(rate, 2), "gaps": gaps}
        if model:
            segs, _ = model.transcribe(q, language="en", beam_size=1)
            heard = _words(" ".join(s.text for s in segs)); hs = set(heard)
            keep = sum(1 for w in words if w in hs) / max(1, len(words))
            row.update(heard=" ".join(heard), keep=round(keep, 2))
            if keep < 0.8: p.append(f"unclear: \"{ln['say']}\" was heard as \"{' '.join(heard)}\" ({keep:.0%} of the words)")
        if not 3.0 <= rate <= 7.0: p.append(f"speaking rate {rate:.1f} syllables/s for \"{ln['say'][:50]}\" (3.0-7.0): garbled or stretched")
        if gaps: p.append(f"a {max(gaps):.2f} s gap inside \"{ln['say'][:50]}\": a word may be dropped")
        rep.append(row)
    return p, rep, ("whisper" if model else "proxy (no local Whisper model: rate + gaps)")


def timeline(ep, vo):
    t = 0.05; lines = []; shots = []
    for ln, (p, d) in zip(ep["lines"], vo):  # `pause` per line: a short breath after a step (default GAP)
        lines.append({"start": t, "end": t + d, "say": ln["say"], "cap": ln["cap"], "file": p, "tag": ln.get("tag")})
        n = len(ln["shots"])
        for k, s in enumerate(ln["shots"]):
            shots.append({"kind": s[0], "what": s[1], "arg": s[2] if len(s) > 2 else None, "start": t + d * k / n})
        t += d + float(ln.get("pause", GAP))
    total = t + 1.0
    for i, s in enumerate(shots): s["end"] = shots[i + 1]["start"] if i + 1 < len(shots) else total
    shots[0]["start"] = 0.0
    return lines, shots, total


# ---------- graphics (all text ours, phone-sized: labels >= 50 px) ----------
class Art:
    def __init__(self, ep):
        self.ep = ep; self.cache = {}

    def crop(self, key, size):
        name, box = self.ep["icons"][key][0], (self.ep["icons"][key][1] if len(self.ep["icons"][key]) > 1 else None)
        k = (key, size)
        if k not in self.cache:
            im = Image.open(local(name)).convert("RGB")
            if not box:  # no box given: the centre square, a bit above the middle (where the subject usually is)
                s = min(im.width, im.height) * 0.6; cx, cy = im.width / 2, im.height * 0.45
                box = (cx - s / 2, cy - s / 2, cx + s / 2, cy + s / 2)
            im = im.crop(tuple(box)).resize((size, size), Image.LANCZOS)
            m = Image.new("L", (size, size), 0); ImageDraw.Draw(m).ellipse([0, 0, size - 1, size - 1], fill=255)
            self.cache[k] = (im, m)
        return self.cache[k]

    def icon(self, fr, key, cx, cy, size, ring=GOLD, width=8):
        im, m = self.crop(key, size)
        fr.paste(im, (int(cx - size / 2), int(cy - size / 2)), m)
        ImageDraw.Draw(fr).ellipse([cx - size / 2 - width / 2, cy - size / 2 - width / 2, cx + size / 2 + width / 2, cy + size / 2 + width / 2], outline=ring, width=width)

    def backdrop(self):
        if "bg" not in self.cache:
            im = K.base(self.ep["backdrop"]).resize((W, H)).filter(ImageFilter.GaussianBlur(18))
            self.cache["bg"] = Image.blend(im, Image.new("RGB", (W, H), (8, 12, 14)), 0.72)
        return self.cache["bg"].copy()


def text(d, xy, s, size, fill=WHITE, f=BLACKF, anchor="mm", sw=0):
    d.text(xy, s, font=font(f, size), fill=fill, anchor=anchor, stroke_width=sw, stroke_fill=INK)


def fit(d, s, size, maxw, f=BLACKF):
    while d.textlength(s, font=font(f, size)) > maxw and size > 30: size -= 2
    return size


def header(d, s, y=250, color=GOLD):
    text(d, (W / 2, y), s, fit(d, s, 74, W - 120), color)


def pop(age, dur=0.28): return ease(min(1.0, max(0.0, age / dur)))


def two_lines(label):
    w = label.split(); h = len(w) // 2 + (len(w) % 2)
    return " ".join(w[:h]), " ".join(w[h:])


def dia_compare(art, spec, age, arg):
    """Two (or three) things side by side: icon, big label, small reason ("this face = danger, that one = ignored")."""
    fr = art.backdrop(); d = ImageDraw.Draw(fr)
    header(d, spec["header"])
    items = spec["items"]; gap = 480 if len(items) <= 2 else 330
    for k, it in enumerate(items):
        a = pop(age - 0.15 - k * 0.45)
        if a <= 0: continue
        cy = 560 + k * gap; sz = int((300 if len(items) <= 2 else 230) * (0.8 + 0.2 * a))
        art.icon(fr, it["icon"], 300, cy, sz, ring=col(it.get("color", "gold")), width=12)
        text(d, (530, cy - 50), it["label"], fit(d, it["label"], 92, W - 580), col(it.get("color", "gold")), anchor="lm")
        text(d, (532, cy + 50), it["sub"], fit(d, it["sub"], 54, W - 580, BOLDF), WHITE, f=BOLDF, anchor="lm")
    return fr


def dia_definition(art, spec, age, arg):
    """A term explained: TERM / what it means: / 2-3 short rows / arrow / what it is for."""
    fr = K.camera({"img": spec.get("bg", art.ep["backdrop"]), "fx": {"move": "in"}}, min(1, age / 4), 0)
    fr = Image.blend(fr, Image.new("RGB", (W, H), (8, 10, 12)), 0.55); d = ImageDraw.Draw(fr, "RGBA")
    a = pop(age)
    d.rounded_rectangle([70, 230, W - 70, 1210], radius=40, fill=(16, 20, 24, int(225 * a)), outline=GOLD + (int(255 * a),), width=5)
    if a <= 0.05: return fr
    text(d, (W / 2, 340), spec["term"], fit(d, spec["term"], 120, W - 220, FRAUNCES), GOLD, f=FRAUNCES)
    text(d, (W / 2, 445), "what it means:", 52, GREY, f=BOLDF)
    for k, s in enumerate(spec["rows"][:3]):
        b = pop(age - 0.5 - 0.6 * k)
        if b > 0: text(d, (W / 2, 570 + k * 120), s, int(fit(d, s, 84, W - 220) * (0.85 + 0.15 * b)), WHITE)
    b = pop(age - 0.5 - 0.6 * len(spec["rows"][:3]) - 0.1)
    if b > 0 and spec.get("result"):
        text(d, (W / 2, 925), "↓", 90, GOLD, f=BOLDF)
        text(d, (W / 2, 1070), spec["result"], fit(d, spec["result"], 66, W - 220), GREEN)
    return fr


def dia_steps(art, spec, age, k):
    """k = 1..N: steps up to k, k highlighted (the new one slides in); k = "recap": the full chain + the banner."""
    fr = art.backdrop(); d = ImageDraw.Draw(fr, "RGBA")
    steps = spec["steps"]; n = len(steps); recap = k == "recap"
    header(d, spec["recapHeader"] if recap else spec["header"], 230)
    step = min(232, 930 / n); y0 = 390; box = min(105, step / 2 - 11); ic = int(min(170, box * 1.62))
    for i, st in enumerate(steps, 1):
        if not recap and i > k: break
        new = (i == k) and not recap
        a = pop(age - 0.12 * (i - 1)) if recap else (pop(age - 0.05) if new else 1.0)
        if a <= 0: continue
        cy = y0 + (i - 1) * step; on = new or recap; x_off = int((1 - a) * 120)
        d.rounded_rectangle([60 + x_off, cy - box, W - 60 + x_off, cy + box], radius=34,
                            fill=(40, 34, 18, 235) if on else (16, 20, 24, 215), outline=(GOLD if on else (80, 86, 92)) + (255,), width=5 if on else 3)
        d.ellipse([90 + x_off, cy - 42, 174 + x_off, cy + 42], fill=GOLD if on else (80, 86, 92))
        text(d, (132 + x_off, cy + 2), str(i), 58, INK)
        art.icon(fr, st["icon"], 290 + x_off, cy, ic, ring=GOLD if on else (80, 86, 92), width=5)
        d = ImageDraw.Draw(fr, "RGBA")
        l1, l2 = two_lines(st["label"]); colr = WHITE if on else (190, 195, 200)
        sz = min(fit(d, l1, 54, W - 520), fit(d, l2, 54, W - 520)) if l2 else fit(d, l1, 54, W - 520)
        if l2: text(d, (400 + x_off, cy - 34), l1, sz, colr, anchor="lm"); text(d, (400 + x_off, cy + 34), l2, sz, colr, anchor="lm")
        else: text(d, (400 + x_off, cy), l1, sz, colr, anchor="lm")
        if i < n and (recap or i < k): text(d, (W / 2, cy + step / 2 + 2), "▼", 40, GOLD, f=BOLDF)
    if recap and spec.get("banner"):
        b = pop(age - 0.8); y = y0 + (n - 1) * step + box + 120
        if b > 0:
            d.rounded_rectangle([110, y - 60, W - 110, y + 60], radius=30, fill=(150, 36, 30, int(240 * b)))
            text(d, (W / 2, y), spec["banner"], fit(d, spec["banner"], 66, W - 280), WHITE + (int(255 * b),))
    return fr


def dia_chat(art, spec, age, arg):
    """The everyday analogy as a phone chat: messages pop in one by one."""
    fr = art.backdrop(); d = ImageDraw.Draw(fr, "RGBA")
    header(d, spec["header"], 220)
    px0, py0, px1, py1 = 170, 320, W - 170, 1300
    d.rounded_rectangle([px0, py0, px1, py1], radius=60, fill=(22, 24, 28, 255), outline=(90, 95, 100, 255), width=6)
    d.rounded_rectangle([px0 + 6, py0 + 6, px1 - 6, py0 + 130], radius=54, fill=(34, 60, 52, 255))
    text(d, (W / 2, py0 + 68), spec["title"], fit(d, spec["title"], 50, px1 - px0 - 80, BOLDF), WHITE, f=BOLDF)
    y = py0 + 170
    for j, m in enumerate(spec["messages"][:4]):
        a = pop(age - (0.2 + 0.85 * j), 0.22)
        if a <= 0: break
        s = m["text"]; side = m.get("side", "left" if j % 2 == 0 else "right"); pic = m.get("icon")
        sz = fit(d, s, 46, px1 - px0 - 150, BOLDF); tw = d.textlength(s, font=font(BOLDF, sz))
        h = 90 + (230 if pic else 0)
        x0 = px0 + 40 if side == "left" else px1 - 40 - tw - 60
        x1 = x0 + max(tw + 60, 300 if pic else 0)
        yy = y + (1 - a) * 40
        d.rounded_rectangle([x0, yy, x1, yy + h], radius=28, fill=(48, 52, 58, int(255 * a)) if side == "left" else (40, 110, 80, int(255 * a)))
        if pic: art.icon(fr, pic, x0 + 150, yy + 125, 200, ring=col(m.get("ring", "red")), width=6); d = ImageDraw.Draw(fr, "RGBA")
        text(d, (x0 + 30, yy + h - 45), s, sz, WHITE, f=BOLDF, anchor="lm")
        y += h + 30
    return fr


def dia_bars(art, spec, age, k):
    """A number that matters, as bars: k = how many bars are shown (the newest grows and is gold)."""
    fr = art.backdrop(); d = ImageDraw.Draw(fr, "RGBA")
    header(d, spec["header"], 230)
    bars = spec["bars"]; n = len(bars); k = n if k in (None, "all") else int(k)
    base_y, top_y = 1200, 430
    d.line([(110, base_y), (W - 110, base_y)], fill=(200, 200, 200), width=5)
    span = (W - 220) / n; bw = min(120, span / 2 - 30)
    for i, bar in enumerate(bars):
        cx = 110 + span * (i + 0.5); lab = bar["label"]; ls = fit(d, lab, 54, span - 20, BOLDF)
        if i + 1 > k: text(d, (cx, base_y + 70), lab, ls, (110, 115, 120), f=BOLDF); continue
        grow = ease(min(1, max(0, (age - 0.1) / 0.9))) if i + 1 == k else 1.0
        h = (base_y - top_y) * max(0.02, min(1.0, bar["value"])) * grow
        d.rounded_rectangle([cx - bw, base_y - h, cx + bw, base_y], radius=18, fill=GOLD if i + 1 == k else (150, 125, 75))
        if grow > 0.6:
            text(d, (cx, base_y - h - 120), bar["big"], fit(d, bar["big"], 90, span - 10, FRAUNCES), WHITE, f=FRAUNCES)
            if bar.get("small"): text(d, (cx, base_y - h - 45), bar["small"], 50, GREY, f=BOLDF)
        text(d, (cx, base_y + 70), lab, ls, WHITE, f=BOLDF)
    return fr


def dia_chain(art, spec, age, arg):
    """Cause -> effect, top to bottom: 3 (max 4) boxes with arrows ("remembers danger -> stays away -> survives")."""
    fr = art.backdrop(); d = ImageDraw.Draw(fr, "RGBA")
    header(d, spec["header"], 230)
    boxes = spec["boxes"][:4]; step = 330 if len(boxes) <= 3 else 250; hb = 110 if len(boxes) <= 3 else 90
    for i, bx in enumerate(boxes):
        a1, a2, c = bx[0], (bx[1] if len(bx) > 1 else ""), col(bx[2] if len(bx) > 2 else "white")
        a = pop(age - 0.1 - i * 0.55)
        if a <= 0: continue
        cy = 450 + i * step
        d.rounded_rectangle([170, cy - hb, W - 170, cy + hb], radius=34, fill=(16, 20, 24, int(235 * a)), outline=c + (int(255 * a),), width=6)
        if a2: text(d, (W / 2, cy - 38), a1, fit(d, a1, 78, W - 400), c); text(d, (W / 2, cy + 48), a2, fit(d, a2, 60, W - 400, BOLDF), WHITE, f=BOLDF)
        else: text(d, (W / 2, cy), a1, fit(d, a1, 92, W - 400), c)
        if i < len(boxes) - 1: text(d, (W / 2, cy + step / 2), "▼", 56, GOLD, f=BOLDF)
    return fr


DIA = {"compare": dia_compare, "definition": dia_definition, "steps": dia_steps, "chat": dia_chat, "bars": dia_bars, "chain": dia_chain}


def frame_of(art, shot, t, idx):
    age = t - shot["start"]
    if shot["kind"] == "img":
        u = age / max(0.1, shot["end"] - shot["start"] + K.XF)
        fx = shot["arg"] or {}
        return K.effects(K.camera({"img": shot["what"], "fx": fx}, u, idx), fx, t, u)
    spec = art.ep["diagrams"][shot["what"]]
    fr = DIA[spec["type"]](art, spec, age, shot["arg"])
    z = 1.0 + 0.025 * min(1, age / 3)  # slow breathing push so a graphic is never frozen
    if z > 1.001:
        cw, ch = W / z, H / z; fr = fr.transform((W, H), Image.EXTENT, ((W - cw) / 2, (H - ch) / 2, (W + cw) / 2, (H + ch) / 2), Image.BICUBIC)
    return fr


def caption(fr, lines, t):
    """The whole sentence for exactly its voice clip, wrapped (max 3 rows), words between * in gold."""
    cur = [ln for ln in lines if ln["start"] - 0.03 <= t <= ln["end"] + 0.12]
    if not cur: return fr
    ln = cur[-1]; d = ImageDraw.Draw(fr, "RGBA"); toks = []; gold = False
    for w in ln["cap"].split():
        if w.startswith("*"): gold = True
        toks.append((w.replace("*", ""), gold))
        if w.endswith("*") or w.rstrip(".,?!:").endswith("*"): gold = False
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


def subscribe(fr, t, start, total):
    """The subscribe line on screen during the last line ("What animal should I explain next?") and the tail."""
    a = pop(t - start - 0.2, 0.3)
    if a <= 0: return fr
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    s = "SUBSCRIBE: A NEW ANIMAL EVERY DAY"; f = font(BLACKF, fit(d, s, 50, W - 260)); tw = d.textlength(s, font=f)
    y = 1240 + (1 - a) * 30
    d.rounded_rectangle([W / 2 - tw / 2 - 40, y - 48, W / 2 + tw / 2 + 40, y + 48], radius=48, fill=(200, 40, 40, int(235 * a)))
    d.text((W / 2, y), s, font=f, fill=(255, 255, 255, int(255 * a)), anchor="mm")
    fr = fr.convert("RGBA"); fr.alpha_composite(ov); return fr.convert("RGB")


def probe_loudness(path):
    out = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    i = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", out)[-1]); tp = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", out)[-1])
    return i, tp


def render(ep, timing_only=False):
    name = ep["name"]; work = os.path.join(HERE, "work", name); os.makedirs(f"{work}/f", exist_ok=True)
    out = os.path.join(HERE, "out", f"{name}.mp4"); os.makedirs(os.path.dirname(out), exist_ok=True)
    vo = voice(ep, work)
    clear, clear_rows, clear_how = intelligible(ep, vo)
    print(f"voice check ({clear_how}): " + ("ok" if not clear else "; ".join(clear)), flush=True)
    lines, shots, total = timeline(ep, vo)
    print(f"{name}: {total:.1f} s, {len(shots)} shots, hook ends at {lines[0]['end']:.1f} s, longest shot {max(s['end'] - s['start'] for s in shots):.1f} s", flush=True)
    problems = list(clear)
    if not (MIN_S <= total <= MAX_S): problems.append(f"{total:.1f} s; a Wild Logic Short is {MIN_S:.0f}-{MAX_S:.0f} s (cut or add a line)")
    words = sum(len(_words(ln["say"])) for ln in ep["lines"]); wps = words / total
    print(f"pace: {words} words in {total:.1f} s = {wps:.2f} words/s", flush=True)
    if ep.get("narrator") and not ep.get("legacy") and wps > MAX_WPS: problems.append(f"{wps:.2f} words/s; at most {MAX_WPS} (slower: cut words or add pauses)")
    if lines[0]["end"] > 3.5: problems.append(f"the hook takes {lines[0]['end']:.1f} s; it must land within 3.5 s (shorter first line)")
    if timing_only or problems:
        for ln in lines: print(f"  {ln['start']:5.1f}-{ln['end']:5.1f} {ln['say']}")
        if problems: raise SystemExit("; ".join(problems))
        return None
    art = Art(ep); spec = {"series": "Wild Logic"}
    subprocess.run(f"rm -f {work}/f/*.jpg", shell=True)
    nf = int(round(total * FPS))
    for i in range(nf):
        t = i / FPS
        si = max(k for k, s in enumerate(shots) if s["start"] <= t + 1e-6)
        fr = frame_of(art, shots[si], t, si)
        if si > 0 and t - shots[si]["start"] < K.XF:
            fr = Image.blend(frame_of(art, shots[si - 1], t, si - 1), fr, ease((t - shots[si]["start"]) / K.XF))
        fr = K.grade(fr, t)
        for ln in lines:
            if ln["tag"]: fr = K.tag(fr, ln["tag"], t - ln["start"] - 0.15, ln["end"] - ln["start"] + 0.6)
        fr = K.title_card(fr, spec, t)
        fr = subscribe(fr, t, lines[-1]["start"], total)
        fr = caption(fr, lines, t)
        fr.save(f"{work}/f/{i:05d}.jpg", quality=90)
        if i % 300 == 0: print(f"  frame {i}/{nf}", flush=True)
    voice_in = [(ln["file"], ln["start"]) for ln in lines]
    fx = [("wind", max(0, s["start"] - 0.25), 0.6, 1.0) for s in shots[1:] if s["kind"] == "img"]
    fx += [("hit", ln["start"] + 0.1, 1.0, 0.8) for ln in lines if ln["tag"]]
    m = K.M.render(work, voice_in, fx, music(ep), total, out)  # raises when loudness is off (-14 LUFS, TP <= -1.5)
    # the grain on flat graphics bloats crf 21; re-encode the picture (sound copied) until it fits the upload limit
    for crf in (24, 26, 28):
        tmp = out + ".small.mp4"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", out, "-c:v", "libx264", "-crf", str(crf), "-preset", "slow", "-pix_fmt", "yuv420p",
                        "-c:a", "copy", "-movflags", "+faststart", tmp], check=True)
        if os.path.getsize(tmp) <= UPLOAD_MAX_BYTES: os.replace(tmp, out); break
        os.remove(tmp)
    else: raise SystemExit("still over 44 MB at crf 28")
    lufs, tp = probe_loudness(out)
    wh = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", out], capture_output=True, text=True).stdout.strip()
    if wh != "1080,1920" or tp > -1.0 or not (-15.0 <= lufs <= -13.0): raise SystemExit(f"tech check failed: {wh}, {lufs} LUFS, {tp} dBTP")
    srt = os.path.join(HERE, "captions", f"{name}.srt"); os.makedirs(os.path.dirname(srt), exist_ok=True)
    ts = lambda x: f"{int(x // 3600):02d}:{int(x % 3600 // 60):02d}:{int(x % 60):02d},{int(x * 1000 % 1000):03d}"
    with open(srt, "w") as f:
        for k, ln in enumerate(lines, 1): f.write(f"{k}\n{ts(ln['start'])} --> {ts(ln['end'])}\n{ln['cap'].replace('*', '')}\n\n")
    info = {"total": round(total, 2), "lufs": lufs, "tp": tp, "bytes": os.path.getsize(out), "voice": ep["voice"], "speed": ep["speed"], "pitch": ep["pitch"],
            "narrator": ep.get("narrator"), "voiceCheck": {"how": clear_how, "lines": clear_rows}, "mix": m,
            "lines": [{k: v for k, v in ln.items() if k != "file"} for ln in lines]}
    json.dump(info, open(os.path.join(work, "timeline.json"), "w"), indent=1)
    sheet = os.path.join(HERE, "out", f"{name}_sheet.jpg"); n = int(total // 2.5) + 1
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", out, "-vf", f"fps=1/2.5,scale=216:384,tile=6x{math.ceil(n / 6)}", "-frames:v", "1", sheet], check=True)
    print(json.dumps({"out": out, "sheet": sheet, "srt": srt, "total": round(total, 2), "lufs": lufs, "tp": tp, "MB": round(info["bytes"] / 2**20, 1)}))
    return info


# ---------- publish: the Brain library + upload kit (the autopost and videoCheck decide about YouTube) ----------
def note(ep, info):
    script = " ".join(ln["say"] for ln in ep["lines"])
    facts = "\n".join(f"- {f['text']} ({'; '.join(f['sources'])})" for f in ep["facts"])
    hooks = " ".join(f"({i + 1}) {h}" for i, h in enumerate(ep["hooks"][1:], 1))
    return (f"Wild Logic {ep['n']} (Black Box channel). Made with productions/bb_pilots/wildlogic_ep.py from episodes/{ep['name'][11:]}.json; "
            f"voice Kokoro {ep['voice']} speed {ep['speed']} pitch {ep['pitch']}"
            + (f" (the animal narrates itself in the first person; accent: {ep['narrator']['accentNote']})" if ep.get("narrator") else "")
            + f", {info['total']:.1f} s, 1080x1920, {info['lufs']} LUFS, true peak {info['tp']} dBTP, "
            f"captions per sentence (productions/bb_pilots/captions/{ep['name']}.srt).\n\n"
            f"HOOK LOG (Hook first): picked \"{ep['hooks'][0]}\" Candidates: {hooks} YouTube title: \"{ep['ytTitle']}\"\n\n"
            f"SCRIPT (spoken): {script}\n\nFACTS (two sources each, checked {ep.get('checked', 'see episode file')}):\n{facts}\n"
            f"Analogy (ours): {ep['analogy']}")


def republish(ep):
    """A remade episode (e.g. the first-person narrator version, 24 Dec) takes the old one's place: the old library row is
    taken out through DELETE /api/videos/library ("uit de bibliotheek gehaald": its planned YouTube moment, waiting jobs and
    open approvals go with it, later videos move forward), then the new file is published as a fresh row, which the
    autopost checks again (:50 every hour) and plans in the channel's next free slot. Refused once the old one is online."""
    match = f"Wild Logic {int(ep['n'])}:"
    lib = _call("GET", "/api/videos/library")
    if not isinstance(lib, list): raise SystemExit(f"library: {lib}")
    for v in [v for v in lib if v["title"].startswith(match) and not v["title"][len(match):][:1].isdigit()]:
        if v.get("postedUrl"): raise SystemExit(f"{v['title']} is already online ({v['postedUrl']}); a remake would be a new episode")
        print("dropped:", v["title"], v["videoUrl"], _call("DELETE", "/api/videos/library", {"videoUrl": v["videoUrl"]}))
    publish(ep)


def publish(ep):
    info = json.load(open(os.path.join(HERE, "work", ep["name"], "timeline.json")))
    out = os.path.join(HERE, "out", f"{ep['name']}.mp4")
    title = library_title(ep, info["total"]); match = f"Wild Logic {int(ep['n'])}:"
    lib = _call("GET", "/api/videos/library")
    if not isinstance(lib, list): raise SystemExit(f"library: {lib}")
    have = next((v for v in lib if v["title"].startswith(match) and not v["title"][len(match):][:1].isdigit()), None)
    if have: print(f"already in the library: {have['title']} ({have['videoUrl']})")
    else:
        up = json.loads(subprocess.run(["curl", "-s", "-m", "600", "-X", "POST", "-H", "Content-Type: video/mp4", "--data-binary", f"@{out}", B + "/api/videos/upload"],
                                       capture_output=True, text=True).stdout)
        if "url" not in up: raise SystemExit(f"upload: {up}")
        r = _call("POST", "/api/videos/library", {"business": "black-box-files", "title": title, "videoUrl": up["url"], "note": note(ep, info)})
        print("library:", title, up["url"], r)
    kits = json.load(open(KITS))
    kit = {"match": match, "ytTitle": ep["ytTitle"], "ytDescription": description(ep), "ytTags": ep["tags"], "captions": f"bb_pilots/captions/{ep['name']}.srt"}
    kits = [k for k in kits if k["match"] != match] + [kit]
    json.dump(kits, open(KITS, "w"), indent=1, ensure_ascii=False)
    subprocess.run([sys.executable, os.path.join(HERE, "..", "youtube_kits.py")], check=True)


def main():
    if len(sys.argv) < 3: raise SystemExit(__doc__)
    ep = load(sys.argv[1]); step = sys.argv[2]
    if step in ("check", "all"):
        p = check(ep)
        if p: raise SystemExit("check failed:\n- " + "\n- ".join(p))
        print("check ok")
    if step in ("images", "all"): print(f"images ok ({images(ep)} new)")
    if step == "timing": render(ep, timing_only=True)
    if step in ("render", "all"):
        if not all(local(n) for n in {s[1] for ln in ep["lines"] for s in ln["shots"] if s[0] == "img"}): images(ep)
        render(ep)
    if step in ("publish", "all"): publish(ep)
    if step == "republish": republish(ep)


if __name__ == "__main__":
    main()
