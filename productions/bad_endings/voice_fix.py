"""Puts the corrected reading of 'Qin Shi Huang' (tchin shuh hwong, was read as 'aitch-wahng') in the same slot of the finished voice track."""
import sys; sys.path.insert(0, "/home/user/ai-workflow/productions")
import json, shutil, numpy as np, soundfile as sf, cv2, voicekit as V
D, O = "/tmp/claude-0/be/vo/", "/tmp/claude-0/be2/vo/"; x, sr = sf.read(D + "vo.wav"); L = {l["key"]: l for l in json.load(open(D + "vo.json"))["lines"]}["c1"]; a, b = int(L["start"] * sr), int(L["end"] * sr); old = x[a:b]
best = None
for d in (0, .02, .05, .08, .11, -.04, -.08):
    for y in V.takes_of("Chin Shir Huang crushed every rival kingdom.", mood="build", takes=1, cache=O + "c", speed=V.MOODS["build"][0] + d):
        y = np.interp(np.arange(0, len(y), V.SR / sr), np.arange(len(y)), y) if V.SR != sr else y; k = abs(len(y) - len(old)); print(d, len(y) / sr, len(old) / sr)
        if best is None or k < best[0]: best = (k, y)
y = best[1]; r = lambda q: np.sqrt((q[np.abs(q) > .01] ** 2).mean()); y = np.clip(y * r(old) / r(y), -.83, .83); nx = int(L["end"] * sr) + int(.2 * sr); assert len(y) < nx - a
x[a:nx] = 0; x[a:a + len(y)] = y; sf.write(O + "vo.wav", x, sr); shutil.copy(D + "vo.json", O + "vo.json"); print("slot", len(old) / sr, "new", len(y) / sr)
