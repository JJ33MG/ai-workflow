"""One line of the narration again, in the same voice, mood and length, laid into the finished section wav (nothing else moves).  revoice.py SECTION KEY MOOD "new text" """
import sys, json, os, numpy as np, soundfile as sf; sys.path.insert(0, "/home/user/ai-workflow/productions")
import voicekit as V, voice1 as S1
k, key, mood, text = sys.argv[1:5]; wav, js = f"vo/vo_{k}.wav", f"vo/vo_{k}.json"
J = json.load(open(js)); l = next(x for x in J["lines"] if x["key"] == key); x, sr = sf.read(wav, dtype="float32"); a, b = round(l["start"] * sr), round(l["end"] * sr); T = b - a; old = x[a:b]
r = lambda y: float(np.sqrt((y[np.abs(y) > .01] ** 2).mean())); best = []
for sp in np.arange(.90, 1.061, .01):
    for y in V.takes_of(S1.spoken(text), mood=mood, takes=1, cache="/dev/shm/bevo", speed=float(sp)): best.append((abs(len(y) * sr // V.SR - T), round(float(sp), 2), y)); 
best.sort(key=lambda z: z[0]); print([(round(d / sr, 3), s) for d, s, _ in best[:5]], "old", T / sr, "rms", r(old), "sr", sr)
def up2(y): n = len(y); Y = np.fft.rfft(y, n); Z = np.zeros(n + 1, complex); Z[:len(Y)] = Y; return np.fft.irfft(Z, 2 * n) * 2
def lim(y, top):
    """Peak limiter: gain falls 2 ms before a peak and comes back in about 60 ms."""
    g = np.minimum(1, top / np.maximum(np.abs(y), 1e-6)); m = int(.006 * sr); g = np.lib.stride_tricks.sliding_window_view(np.pad(g, m, mode="edge"), 2 * m + 1).min(1); w = np.hanning(m); g = np.convolve(np.pad(g, m // 2, mode="edge"), w / w.sum(), "same")[m // 2:][:len(y)]; return np.clip(y * g, -top, top).astype(np.float32)
y = up2(best[0][2]).astype(np.float32); y *= r(old) / r(y)
for _ in range(4): q = lim(y, float(np.abs(old).max())); y *= r(old) / r(q)
y = lim(y, float(np.abs(old).max())); pk = np.abs(y).max(); print("peak", pk, "old peak", np.abs(old).max())
nxt = round(next((z["start"] for z in J["lines"] if z["start"] > l["start"]), len(x) / sr) * sr); x[a:nxt] = 0; n = min(len(y), nxt - a - 2000); x[a:a + n] = y[:n]
os.path.exists(wav + ".old") or os.replace(wav, wav + ".old"); os.path.exists(js + ".old") or open(js + ".old", "w").write(json.dumps(J))
i = sf.info(wav + ".old"); print("rms new", r(y));  sf.write(wav, x, sr, subtype=i.subtype); l["text"] = text; json.dump(J, open(js, "w")); print("written", len(x) / sr, "line", n / sr); os.path.exists("/dev/shm/bevo") and [os.remove("/dev/shm/bevo/" + f) for f in os.listdir("/dev/shm/bevo")]
