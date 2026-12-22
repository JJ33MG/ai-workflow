"""Shared production steps for Terra Run episodes: voice (Kokoro), shot timeline, parallel frame rendering into video,
sound mix (productions/whatif/mix.py rules: voice on top, music ducked, -14 LUFS, true peak <= -1.5 dBTP), captions,
contact sheets."""
import json, math, os, subprocess, sys
from multiprocessing import Pool

import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
PROD = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(PROD, "whatif"))
TTS_PY = "/tmp/claude-0/tts/bin/python"
KOKORO = ("/tmp/claude-0/tts/models/kokoro-v1.0.onnx", "/tmp/claude-0/tts/models/voices-v1.0.bin")
VOICE, VOICE_SPEED, VOICE_LANG = "bm_george", 0.95, "en-gb"
FPS = 30

# ---- numbers in words (the voice reads words; the screen shows digits from the same value) ----------------------------
_ONES = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
_TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def words(n):
    n = int(n)
    if n < 20: return _ONES[n]
    if n < 100: return _TENS[n // 10] + ("-" + _ONES[n % 10] if n % 10 else "")
    if n < 1000: return _ONES[n // 100] + " hundred" + (" and " + words(n % 100) if n % 100 else "")
    for div, name in ((10 ** 9, "billion"), (10 ** 6, "million"), (1000, "thousand")):
        if n >= div:
            rest = n % div
            return words(n // div) + " " + name + ((" and " if rest < 100 else ", ") + words(rest) if rest else "")
    return str(n)


def year_words(y):
    return words(y)


# ---- voice -----------------------------------------------------------------------------------------------------------
def voice_lines(lines, outdir):
    """lines: [(key, text)]. Writes outdir/<key>.wav with Kokoro (free, Apache 2.0); returns {key: seconds}."""
    os.makedirs(outdir, exist_ok=True)
    todo = [(k, t) for k, t in lines if not _fresh(outdir, k, t)]
    if todo:
        job = os.path.join(outdir, "_job.json"); json.dump(todo, open(job, "w"))
        code = f"""
import json, soundfile as sf
from kokoro_onnx import Kokoro
k = Kokoro({KOKORO[0]!r}, {KOKORO[1]!r})
for key, text in json.load(open({job!r})):
    s, sr = k.create(text, voice={VOICE!r}, speed={VOICE_SPEED}, lang={VOICE_LANG!r})
    sf.write({outdir!r} + '/' + key + '.wav', s, sr)
    open({outdir!r} + '/' + key + '.txt', 'w').write(text)
"""
        subprocess.run([TTS_PY, "-c", code], check=True)
    out = {}
    for k, _ in lines:
        r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f"{outdir}/{k}.wav"], capture_output=True, text=True)
        out[k] = float(r.stdout.strip())
    return out


def _fresh(outdir, k, t):
    p = f"{outdir}/{k}.txt"
    return os.path.exists(f"{outdir}/{k}.wav") and os.path.exists(p) and open(p).read() == t


# ---- timeline -------------------------------------------------------------------------------------------------------
def timeline(shots, durs, lead=0.35, gap=0.55):
    """Each shot: dict with 'key' (its voice line; None = silent) and optional 'hold' (extra seconds).
    Returns shots with start/dur filled in, voice placements [(key, start)], total seconds."""
    t = 0.0; voice = []
    for s in shots:
        vd = durs.get(s.get("key"), 0.0) if s.get("key") else 0.0
        s["start"] = t
        ld = s.get("pre", lead)
        s["dur"] = max(s.get("min", 0.0), ld + vd + gap + s.get("hold", 0.0))
        if s.get("key"): voice.append((s["key"], t + ld)); s["voice_start"] = t + ld; s["voice_dur"] = vd
        t += s["dur"]
    return shots, voice, t


def shot_at(shots, t):
    for s in shots:
        if s["start"] <= t < s["start"] + s["dur"]: return s, (t - s["start"]) / s["dur"]
    return shots[-1], 1.0


# ---- rendering ------------------------------------------------------------------------------------------------------
def _render_range(args):
    draw_mod, draw_fn, n0, n1, size, seg = args
    import importlib
    mod = importlib.import_module(draw_mod)
    draw = getattr(mod, draw_fn)
    W, H = size
    p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                          "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-tune", "film", "-pix_fmt", "yuv420p", "-g", str(FPS * 2), seg], stdin=subprocess.PIPE)
    for n in range(n0, n1):
        img = draw(n / FPS)
        p.stdin.write(img.convert("RGB").tobytes())
    p.stdin.close(); p.wait()
    return seg


def render_video(draw_mod, draw_fn, total, size, out_mp4, workers=4, chunk_s=20):
    nfr = int(math.ceil(total * FPS))
    d = out_mp4 + ".segs"; os.makedirs(d, exist_ok=True)
    jobs = []; step = chunk_s * FPS
    for k, n0 in enumerate(range(0, nfr, step)):
        jobs.append((draw_mod, draw_fn, n0, min(nfr, n0 + step), size, f"{d}/seg{k:04d}.mp4"))
    with Pool(workers) as pool: segs = pool.map(_render_range, jobs)
    lst = f"{d}/list.txt"; open(lst, "w").write("".join(f"file '{s}'\n" for s in segs))
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", out_mp4], check=True)
    subprocess.run(["rm", "-rf", d])
    return out_mp4


def mix_and_mux(video_mp4, voice, voice_dir, music, total, out_mp4, work):
    """Sound by the What If mix rules, then muxed under the video (video copied)."""
    import mix as wmix
    wav = f"{work}/audio.wav"
    m = wmix.mix([(f"{voice_dir}/{k}.wav", at) for k, at in voice], [], music, total, wav, f"{work}/mixwork")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", video_mp4, "-i", wav, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
                    *wmix.AAC, "-t", f"{total:.3f}", "-movflags", "+faststart", out_mp4], check=True)
    lufs, tp = wmix.loudness(out_mp4)
    m["file_lufs"], m["file_tp"] = round(lufs, 1), round(tp, 1)
    return m


def music_bed(tracks, out_wav, xfade=4.0):
    """Royalty-free tracks (Mixkit) joined with a crossfade into one bed."""
    if len(tracks) == 1:
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", tracks[0], out_wav], check=True); return out_wav
    ins = sum((["-i", t] for t in tracks), [])
    flt = ""; prev = "[0:a]"
    for k in range(1, len(tracks)):
        o = f"[x{k}]"; flt += f"{prev}[{k}:a]acrossfade=d={xfade}:c1=tri:c2=tri{o};"; prev = o
    subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", flt.rstrip(";"), "-map", prev, out_wav], check=True)
    return out_wav


def srt(shots, texts, path):
    """Captions (one cue per voice line, split into chunks of ~12 words timed by length)."""
    def ts(x):
        h, r = divmod(x, 3600); m, s = divmod(r, 60)
        return f"{int(h):02}:{int(m):02}:{int(s):02},{int(round((s - int(s)) * 1000)):03}"
    cues = []
    for s in shots:
        k = s.get("key")
        if not k: continue
        wds = texts[k].split(); n = max(1, math.ceil(len(wds) / 12))
        per = s["voice_dur"] / n; size = math.ceil(len(wds) / n)
        for c in range(n):
            a = s["voice_start"] + c * per; b = a + per
            cues.append((a, b, " ".join(wds[c * size:(c + 1) * size])))
    open(path, "w").write("".join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{t}\n\n" for i, (a, b, t) in enumerate(cues)))


def contact_sheet(video, out_png, every=None, cols=6, width=320):
    """Frames every `every` seconds on one sheet with their time stamps."""
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video], capture_output=True, text=True).stdout)
    every = every or max(1.0, dur / 36)
    times = list(np.arange(0.5, dur, every))
    tiles = []
    tmp = out_png + ".f.jpg"
    for t in times:
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{t:.2f}", "-i", video, "-frames:v", "1", "-q:v", "3", tmp], check=True)
        im = Image.open(tmp).convert("RGB"); h = int(width * im.height / im.width)
        im = im.resize((width, h)); ImageDraw.Draw(im).text((6, 4), f"{int(t // 60)}:{t % 60:04.1f}", fill=(255, 255, 0))
        tiles.append(im)
    os.remove(tmp)
    rows = math.ceil(len(tiles) / cols); th = tiles[0].height
    sheet = Image.new("RGB", (cols * width, rows * th), (0, 0, 0))
    for k, im in enumerate(tiles): sheet.paste(im, ((k % cols) * width, (k // cols) * th))
    sheet.save(out_png)
    return out_png
