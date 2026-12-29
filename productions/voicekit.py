"""Expressive narration for long videos, free and local: Kokoro (Apache-2.0) + a wider pitch contour (Praat PSOLA).

    from voicekit import narrate
    r = narrate([
        dict(text="A fisherman finds a dead man.", mood="tense", pause=.5),
        dict(text="There was just one small problem.", mood="dry", pause=.9),
    ], "/tmp/x/vo.wav")                     # -> dict(total, lines=[dict(text, start, end, ...)]), also vo.json

A line: text (or `say` for the spoken spelling), mood (MOODS), pause = silence after it (s), and optional overrides
speed, level (semitones), widen (pitch movement x), gain (dB), shape (SHAPES), key.
Why it works this way (measured 29 Dec on the old bm_george reading): its pitch range was already wide, but every
sentence had the SAME tune (contours of different phrases correlated .72), the same level (.6 dB apart) and the same
pause. So a line gets a mood and a shape of its own, and of several takes we keep the one least like the lines before it.
Write phrases of 3 or more words: a lone word ("Inside:") was misheard by a speech recogniser.
Limits: level +-2 st, widen 1-1.6, no point further than 8 st out, speed .84-1.06 (slower for weight, never rushed). Needs numpy, soundfile, kokoro-onnx, praat-parselmouth,
ffmpeg. Praat is GPL: fine to run ourselves; do not ship it inside a product. The audio is ours.
"""
import hashlib, json, os, re, subprocess, sys
import numpy as np, soundfile as sf

MODEL = os.environ.get("KOKORO_DIR", "/tmp/claude-0/tts/models")
VOICE = {"bm_daniel": .6, "bm_george": .4}         # a name, or a blend {name: weight}
LANG = "en-gb"
SR = 24000
#            speed  level  widen  gain  shape
MOODS = {
    "plain":  (1.02,   0,   1.10,   0,   None),
    "hush":   (.93,  -1.5, 1.00,  -3,   "level"),  # leaning in: a secret, a dark detail
    "tense":  (.98,   .3,  1.15,   0,   "late"),   # something is about to happen; weight on the last word
    "build":  (1.05,  1.5, 1.20,  1.5,  "climb"),  # rising; leaves the thought open
    "punch":  (.92,   .8,  1.25,  2.5,  "drop"),   # the reveal: high start, hard landing
    "dry":    (.95,  -.8,  1.00,  -1.5, "level"),  # deadpan joke: almost flat on purpose; put the pause BEFORE it
    "ask":    (1.0,   1,   1.20,   .5,  "climb"),
}
# A slow curve over the whole phrase, in semitones at 0, 1/3, 2/3 and the end: added to the voice's own melody.
SHAPES = {"climb": (-2, -.5, 1, 2.5), "drop": (1.5, 1.5, .5, -3), "late": (-1.5, -1, 2.5, -1), "level": (-.5, 0, 0, -.5)}
KEEP_FALL = .35         # how much of the voice's own sentence tune stays when a shape is given
_k = None


def _kokoro():
    global _k
    if _k is None:
        import onnxruntime as ort
        from kokoro_onnx import Kokoro
        o = ort.SessionOptions(); o.intra_op_num_threads = 2; o.inter_op_num_threads = 1
        s = ort.InferenceSession(f"{MODEL}/kokoro-v1.0.onnx", o, providers=["CPUExecutionProvider"])
        _k = Kokoro.from_session(s, f"{MODEL}/voices-v1.0.bin")
    return _k


def _style(voice):
    if isinstance(voice, str): return voice
    w = sum(voice.values())
    return sum(_kokoro().get_voice_style(n) * np.float32(v / w) for n, v in voice.items())


def _trim(x, sr):
    on = np.where(np.abs(x) > .006)[0]
    if not len(on): raise ValueError("silent take")
    x = x[max(0, on[0] - int(.02 * sr)):on[-1] + int(.09 * sr)].copy(); n = int(.02 * sr)
    x[:n // 4] *= np.linspace(0, 1, n // 4); x[-n:] *= np.linspace(1, 0, n)
    return x


def _f0(x, sr):
    import parselmouth
    f = parselmouth.Sound(x, sr).to_pitch_ac(time_step=.01, pitch_floor=65, pitch_ceiling=350, voicing_threshold=.5,
                                             octave_jump_cost=.6).selected_array["frequency"]
    return f[f > 0]


def contour(x, sr):
    """(tune: 20 points in semitones around the mean, spread 10-90%, count of sudden jumps)."""
    f = _f0(x, sr)
    if len(f) < 12: return np.zeros(20), 0., 0
    s = 12 * np.log2(f); c = np.interp(np.linspace(.05, .95, 20), np.linspace(0, 1, len(s)), np.convolve(np.pad(s, 2, mode="edge"), np.ones(5) / 5, "valid"))
    return c - c.mean(), float(np.percentile(s, 90) - np.percentile(s, 10)), int((np.abs(np.diff(s)) > 9).sum())


def reshape(x, sr, level=0., widen=1.1, shape=None):
    """Scale log-F0 around the phrase mean, move it by `level` and add the slow curve `shape`. Returns new audio."""
    import parselmouth
    from parselmouth.praat import call
    snd = parselmouth.Sound(x.astype(np.float64), sr)
    man = call(snd, "To Manipulation", .01, 65, 350); tier = call(man, "Extract pitch tier")
    n = call(tier, "Get number of points")
    if n < 4: return x
    t = np.array([call(tier, "Get time from index", i + 1) for i in range(n)])
    s = 12 * np.log2(np.array([call(tier, "Get value at index", i + 1) for i in range(n)]))
    med = np.median(s); keep = np.abs(s - med) < 10           # drop tracker errors (creak, octave slips)
    t, s = t[keep], s[keep]; mean = s.mean()
    s = np.convolve(np.pad(s, 1, mode="edge"), [.25, .5, .25], "valid")   # no frame-to-frame jitter
    new = widen * (s - mean)
    if shape:                                                 # the voice's own slow fall gives way to the shape; accents stay
        u = (t - t[0]) / max(t[-1] - t[0], .01); slow = np.polyval(np.polyfit(u, s - mean, 2), u) if len(u) > 12 else 0
        new = widen * (s - mean - slow) + KEEP_FALL * slow + np.interp(u, (0, 1 / 3, 2 / 3, 1), SHAPES[shape])
    hz = np.clip(2 ** ((mean + level + 8 * np.tanh(new / 8)) / 12), 68, 330)   # soft ceiling at +-8 st
    call(tier, "Remove points between", 0, snd.duration)
    for a, b in zip(t, hz): call(tier, "Add point", float(a), float(b))
    call([man, tier], "Replace pitch tier")
    return call(man, "Get resynthesis (overlap-add)").values[0].astype(np.float32)[:len(x)]


def takes_of(text, voice=None, lang=None, mood="plain", takes=3, cache=None, **over):
    """`takes` readings of one line, each shaped by its mood, at the mood's level."""
    voice = VOICE if voice is None else voice; lang = lang or LANG
    p = dict(zip(("speed", "level", "widen", "gain", "shape"), MOODS[mood])); p.update({k: v for k, v in over.items() if k in p})
    p["level"] = float(np.clip(p["level"], -2, 2)); p["widen"] = float(np.clip(p["widen"], 1, 1.6)); out = []
    for d in (0, -.04, .03, -.07, .05)[:takes]:
        sp = round(float(np.clip(p["speed"] + d, .84, 1.06)), 3)
        sig = hashlib.sha1(json.dumps([text, voice, lang, sp], sort_keys=True).encode()).hexdigest()[:16]
        f = os.path.join(cache, sig + ".wav") if cache else None
        if f and os.path.exists(f): x, sr = sf.read(f, dtype="float32")
        else:
            x, sr = _kokoro().create(text, voice=_style(voice), speed=sp, lang=lang); x = _trim(x, sr)
            if f: os.makedirs(cache, exist_ok=True); sf.write(f, x, sr, subtype="FLOAT")
        y = reshape(x, sr, p["level"], p["widen"], p["shape"]); r = np.sqrt((y[np.abs(y) > .01] ** 2).mean())
        out.append((y * (.09 / r) * 10 ** (p["gain"] / 20)).astype(np.float32))
    return out


def pick(ys, before, sr=SR):
    """The take least like the tunes of the last lines, with some credit for movement; sudden jumps lose."""
    best = None
    for y in ys:
        c, spread, j = contour(y, sr)
        sim = np.mean([np.corrcoef(c, b)[0, 1] for b in before]) if before and c.std() > 0 else 0
        score = -3 * sim + min(spread, 9) / 6 - 4 * j
        if best is None or score > best[0]: best = (score, y, c)
    return best[1], best[2]


def _lufs(p):
    e = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", p, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", e)[-1])


def master(src, dst, lufs=-16., tp=-1.5):
    """One fixed gain plus a peak limiter, so the mood dynamics survive; repeated until the limited file is on target."""
    g = lufs - _lufs(src); c = ["-c:a", "libmp3lame", "-b:a", "192k"] if dst.endswith(".mp3") else ["-c:a", "pcm_s16le"]
    for _ in range(4):
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-af",
                        f"volume={g:.2f}dB,aresample=192000,alimiter=limit={10 ** (tp / 20):.4f}:attack=2:release=60:level=0,aresample=48000", "-ac", "1", *c, dst], check=True)
        d = lufs - _lufs(dst)
        if abs(d) <= .15: break
        g += d


def narrate(lines, out, voice=None, lang=None, takes=3, lead=.12, cache=None, final=True):
    """Lines -> one wav (or mp3) at -16 LUFS, plus <out>.json with the timings of every line."""
    cache = cache or os.path.join(os.path.dirname(os.path.abspath(out)), "vo_cache")
    t = lead; before = []; parts = [np.zeros(int(lead * SR), np.float32)]; tl = []
    for i, l in enumerate(lines):
        o = {k: l[k] for k in ("speed", "level", "widen", "gain", "shape") if k in l}
        y, c = pick(takes_of(l.get("say", l["text"]), voice, lang, l.get("mood", "plain"), l.get("takes", takes), cache, **o), before[-4:])
        if c.std() > 0: before.append(c)
        n = int(l.get("pause", .3) * SR)
        tl.append(dict(key=l.get("key", f"l{i + 1}"), text=l["text"], start=round(t, 3), end=round(t + len(y) / SR, 3)))
        parts += [y, np.zeros(n, np.float32)]; t += (len(y) + n) / SR
    x = np.concatenate(parts); raw = out + ".raw.wav" if final else out
    sf.write(raw, x, SR, subtype="FLOAT")
    if final: master(raw, out); os.remove(raw)
    r = dict(total=round(len(x) / SR, 3), lines=tl)
    json.dump(r, open(os.path.splitext(out)[0] + ".json", "w"), indent=1)
    return r


if __name__ == "__main__":                                    # python voicekit.py lines.json out.wav
    print(json.dumps(narrate(json.load(open(sys.argv[1])), sys.argv[2]), indent=1))
