"""Kokoro voice for a proof: python voice.py bolivia|turkmenistan (run with the /tmp/claude-0/tts venv)."""
import sys, os, json, numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import scripts as S
from kokoro_onnx import Kokoro
name = sys.argv[1]; L = getattr(S, name.upper()); out = f"/tmp/claude-0/bb_long/{name}/vo"; os.makedirs(out, exist_ok=True)
k = Kokoro("/tmp/claude-0/tts/models/kokoro-v1.0.onnx", "/tmp/claude-0/tts/models/voices-v1.0.bin")
t = 0.12; tl = []
for key, text, pause in L:
    p, m = f"{out}/{key}.wav", f"{out}/{key}.txt"; sig = f"{S.VOICE}|{S.SPEED}|{text}"
    if not (os.path.exists(m) and open(m).read() == sig):
        s, sr = k.create(text, voice=S.VOICE, speed=S.SPEED, lang=S.LANG)
        a = np.abs(s); on = np.where(a > 0.006)[0]; s = s[max(0, on[0] - int(.02 * sr)):on[-1] + int(.09 * sr)]
        n = int(.02 * sr); s[-n:] *= np.linspace(1, 0, n); sf.write(p, s, sr); open(m, "w").write(sig)
    d = sf.info(p).duration; tl.append(dict(key=key, text=text, start=round(t, 3), end=round(t + d, 3), file=p)); t += d + pause
json.dump(dict(total=round(t, 3), lines=tl), open(f"/tmp/claude-0/bb_long/{name}/timeline.json", "w"), indent=1)
for x in tl: print(f"{x['start']:6.2f}-{x['end']:6.2f} {x['key']} {x['text']}")
print("total", t)
