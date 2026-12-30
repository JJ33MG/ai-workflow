"""How far the voice stands above music and effects, line by line.   run.sh bal3.py act3 act3.wav"""
import sys, importlib, numpy as np, soundfile as sf
act = importlib.import_module(sys.argv[1]); PL, T = act.plan(); m, sr = sf.read(sys.argv[2]); m = m.mean(1); vs = {}; vo = np.zeros(len(m) + 9600)
for k, t, d, f, s0, *_ in PL:
    if f not in vs: x = sf.read(f"vo/vo_{f}.wav")[0]; vs[f] = x if x.ndim == 1 else x.mean(1)
    x = vs[f][int(s0 * sr):int((s0 + d) * sr)]; i = int(t * sr); vo[i:i + len(x)] = x
vo = vo[:len(m)]; q = slice(50 * sr, 60 * sr); lag = max(range(-600, 600), key=lambda l: abs(m[q] @ np.roll(vo, l)[q])); vo = np.roll(vo, lag); o = []
for k, t, d, *_ in PL:
    a, b = int(t * sr), int((t + d) * sr); v, x = vo[a:b], m[a:b]; on = np.convolve(np.abs(v), np.ones(2400) / 2400, "same") > .012; g = (v[on] @ x[on]) / (v[on] @ v[on]); r = x[on] - g * v[on]; o.append((round(10 * np.log10((g * g * (v[on] @ v[on])) / (r @ r + 1e-12)), 1), k))
o.sort(); print("lag", lag, "lowest", o[:12], "median", np.median([x[0] for x in o]))
