"""Voice of proof 3, swappable: run.sh mincemeat_voice.py kokoro | sal | orion | ... -> vo_<voice>.wav + tl_<voice>.json, and copies them to
vo.wav + timeline.json, which picture and sound follow. kokoro = productions/voicekit.py (free, the voice Jarne picked by ear on 29 Dec). The others are xAI voices through the
session's proxy (no key here, $15 per 1M characters): one read of the whole script, so the intonation runs on from line to line, then
the lines are found with speech-to-text word times and set back with the pauses of the script."""
import sys, os, json, re, subprocess, shutil, difflib, urllib.request
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from mincemeat_script import LINES, TAGGED
D = "/tmp/claude-0/mincemeat/"; SR = 48000; words = lambda s: re.sub(r"[^a-z0-9 ]", "", s.lower().replace("é", "e").replace("-", " ")).split()
def kokoro():
    from voicekit import narrate
    return narrate([dict(key=k, text=t, mood=m, pause=p, **o) for k, t, m, p, o in LINES], D + "vo_kokoro.wav", lead=.1)
def xai(v, speed=1.0):
    raw = D + f"raw_{v}.wav"; text = " ".join(TAGGED[k] for k, *_ in LINES)
    if not os.path.exists(raw):
        spent = sum(int(x) for x in open(D + "chars.log").read().split()) if os.path.exists(D + "chars.log") else 0; assert (spent + len(text)) * 15e-6 < .09, "budget"
        q = urllib.request.Request("https://api.x.ai/v1/tts", json.dumps(dict(text=text, voice_id=v, language="en", speed=speed, output_format=dict(codec="wav", sample_rate=SR))).encode(), {"content-type": "application/json", "user-agent": "curl/8"})
        open(raw, "wb").write(urllib.request.urlopen(q, timeout=180).read()); open(D + "chars.log", "a").write(f"{len(text)}\n")
    if not os.path.exists(raw + ".json"): open(raw + ".json", "w").write(subprocess.run(["curl", "-sS", "-m", "120", "https://api.x.ai/v1/stt", "-F", "language=en", "-F", "file=@" + raw], capture_output=True, text=True, check=True).stdout)
    j = json.load(open(raw + ".json")); H = [(w, x["start"], x["end"]) for x in j["words"] for w in words(x["text"])]; ref = [(w, i) for i, l in enumerate(LINES) for w in words(l[1])]
    sm = difflib.SequenceMatcher(None, [w for w, _ in ref], [h[0] for h in H], False); [print("differs:", ref[o[1]:o[2]], H[o[3]:o[4]]) for o in sm.get_opcodes() if o[0] != "equal"]
    S = {}
    for a, b, n in sm.get_matching_blocks():
        for q in range(n): S.setdefault(ref[a + q][1], []).append((H[b + q][1], H[b + q][2]))
    x, sr = sf.read(raw); x = x if x.ndim == 1 else x.mean(1); x = np.interp(np.arange(int(len(x) * SR / sr)) / SR, np.arange(len(x)) / sr, x); h = 240; e = np.sqrt(np.convolve(x ** 2, np.ones(h * 2) / (h * 2), "same"))[::h]; th = np.percentile(e, 97) * 10 ** (-38 / 20); cut = [0]
    for i in range(1, len(LINES)):  # cut in the quietest 20 ms between the last word of a line and the first of the next
        a, b = S[i - 1][-1][1] - .06, S[i][0][0] + .06; A, B = int(a * SR / h), max(int(a * SR / h) + 2, int(b * SR / h)); cut.append((A + int(np.argmin(np.convolve(e[A:B], np.ones(3), "same")))) * h)
    cut.append(len(x)); t = .1; out = []; L = []; pad = int(.03 * SR)
    for i, (k, txt, m, p, o) in enumerate(LINES):
        s = x[cut[i]:cut[i + 1]]; on = np.where(e[cut[i] // h:cut[i + 1] // h] > th)[0]; a, b = max(0, on[0] * h - pad), min(len(s), (on[-1] + 1) * h + pad * 2); s = s[a:b].copy(); f = int(.012 * SR); s[:f] *= np.linspace(0, 1, f); s[-f:] *= np.linspace(1, 0, f)
        L.append(dict(key=k, text=txt, start=round(t, 3), end=round(t + len(s) / SR, 3))); out.append((int(t * SR), s)); t += len(s) / SR + p
    y = np.zeros(int(t * SR)); 
    for a, s in out: y[a:a + len(s)] += s[:len(y) - a]
    sf.write(D + f"vo_{v}.wav", y / max(1, np.abs(y).max() / .98), SR); return dict(total=round(t, 3), lines=L)
if __name__ == "__main__":
    v = sys.argv[1] if len(sys.argv) > 1 else "kokoro"; r = kokoro() if v == "kokoro" else xai(v, float(sys.argv[2]) if len(sys.argv) > 2 else 1.)
    json.dump(r, open(D + f"tl_{v}.json", "w"), indent=1); shutil.copy(D + f"vo_{v}.wav", D + "vo.wav"); shutil.copy(D + f"tl_{v}.json", D + "timeline.json")
    for x in r["lines"]: print(f"{x['start']:6.2f}-{x['end']:6.2f} {x['key']} {x['text']}")
    print("total", r["total"])
