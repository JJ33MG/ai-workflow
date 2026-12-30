#!/usr/bin/env python3
"""Sound made by us with numpy, no samples: a low bed, wind or water, soft hits; mixed under the voice. python sound.py crater|farnsworth <voice.wav> <total s> <out.wav>"""
import sys, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfiltfilt, fftconvolve, resample_poly
KIND, VO, TOT, OUT = sys.argv[1], sys.argv[2], float(sys.argv[3]), sys.argv[4]; SR = 48000; n = int(TOT * SR); t = np.arange(n) / SR; r = np.random.default_rng(3)
def band(x, lo, hi, o=2): return sosfiltfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def low(x, f, o=2): return sosfiltfilt(butter(o, f, fs=SR, output='sos'), x)
def env(pts): p = np.array(pts); return np.interp(t, p[:, 0], p[:, 1])
def slow(a, b, f=.25, s=0): q = np.random.default_rng(s); k = np.arange(0, TOT + 8, 1 / f); return a + (b - a) * np.interp(t, k, q.random(len(k)))
def st(f, w=.004): return np.stack([np.sin(2 * np.pi * f * (1 - w) * t + 1), np.sin(2 * np.pi * f * (1 + w) * t)])
def pad(notes, gate, bright=.35):
    s = np.zeros((2, n))
    for f in notes:
        for k, a in enumerate((1, .5, .28, .14, .07)): s += st(f * (k + 1), .0016 + .0006 * k) * a * bright**(k * .55) / len(notes) * (1 + .25 * np.sin(2 * np.pi * (.07 + .03 * k) * t + f))
    return s * gate
ir = r.normal(0, 1, (2, int(2.6 * SR))) * np.exp(-np.arange(int(2.6 * SR)) / SR * 2.6); ir = np.stack([low(c, 4200) for c in ir]); ir /= np.sqrt((ir**2).sum(1, keepdims=True))
def rev(x, m=.35): return x * (1 - m) + m * np.stack([fftconvolve(x[i], ir[i])[:n] for i in (0, 1)])
def hit(at, f0=62, d=1.1, a=1.): u = np.maximum(t - at, 0); g = (t >= at) * np.exp(-u / (d / 3)) * np.minimum(u / .006, 1); return a * np.sin(2 * np.pi * (f0 * u + 26 * .09 * (1 - np.exp(-u / .09)))) * g * np.ones((2, 1))
def swell(at, l=1.2, a=.3, lo=300, hi=5000): x = np.stack([band(r.normal(0, 1, n), lo, hi) for _ in (0, 1)]); u = (t - (at - l)) / l; return x * a * np.where((u > 0) & (u < 1), np.clip(u, 0, 1)**2.6, 0) * 1. + x * a * np.where(t >= at, np.exp(-(t - at) / .12), 0)
seg = lambda pts: env(pts)
if KIND == 'crater':
    C = [((55, 82.4, 110, 164.8), 0, 11.0), ((43.65, 87.3, 130.8, 174.6), 10.6, 17.6), ((55, 82.4, 130.8, 220), 17.2, 25)]
    wind = np.stack([band(r.normal(0, 1, n), 160, 900) for _ in (0, 1)]) * slow(.35, 1, .5, 4) * .10 + np.stack([band(r.normal(0, 1, n), 700, 2600) for _ in (0, 1)]) * slow(.1, 1, .7, 5) * .03
    fx = hit(.02, 55, 1.6, .55) + hit(5.05, 60, 1.2, .28) + hit(6.75, 48, 1.8, .5) + swell(6.7, 1.6, .09) + swell(11.85, 1.0, .5, 200, 7000) + hit(11.85, 38, 3.4, 1.15) + hit(19.55, 55, 1.5, .4)
    rum = np.stack([low(r.normal(0, 1, n), 90) for _ in (0, 1)]) * np.where(t > 11.85, np.exp(-(t - 11.85) / 1.1), 0) * 1.6; bed = wind + rum
else:
    C = [((49, 73.4, 146.8, 174.6), 0, 6.9), ((46.2, 92.5, 138.6, 174.6), 6.5, 14.0), ((49, 73.4, 116.5, 174.6), 13.6, 19.4), ((58.3, 87.3, 146.8, 220), 19.0, 24)]
    w = np.stack([band(r.normal(0, 1, n), 250, 1500) for _ in (0, 1)]); lap = np.stack([slow(.05, 1, 2.2, 7) * slow(.4, 1, .6, 8), slow(.05, 1, 2.0, 9) * slow(.4, 1, .5, 10)])**1.6; deep = np.stack([low(r.normal(0, 1, n), 260) for _ in (0, 1)])
    g = env([(0, .8), (2.3, .8), (2.6, .12), (6.5, .12), (7.6, 1), (9.6, .8), (11.5, 1.3), (13.6, .9), (16.8, .7), (17.3, .12), (24, .08)]); bed = w * lap * g * .15 + deep * g * .35
    d = np.zeros((2, n))                                                # single drops
    for a in np.r_[r.uniform(0, 2.4, 7), r.uniform(6.8, 16.8, 26)]: u = np.maximum(t - a, 0); f = r.uniform(700, 1500); p = r.uniform(.2, .8); q = np.sin(2 * np.pi * (f * u + 1800 * u * u)) * np.exp(-u * 55) * (t >= a) * np.minimum(u / .001, 1) * r.uniform(.015, .05); d += np.stack([q * p, q * (1 - p)])
    fx = hit(.02, 52, 1.6, .5) + rev(d, .5) + swell(6.6, 1., .06) + hit(6.65, 46, 1.6, .4) + swell(9.85, .9, .07) + hit(9.8, 41, 2.4, .7) + hit(13.95, 46, 1.6, .4) + swell(17.0, .7, .16) + hit(19.35, 55, 1.6, .5)
mus = sum(pad(ns, np.clip((t - a) / 1.1 + (.6 if a == 0 else 0), 0, 1) * np.clip((b - t) / 1., 0, 1)) for ns, a, b in C); mus = np.stack([low(c, 1500) for c in mus])
sr, v = wavfile.read(VO); v = v / (np.iinfo(v.dtype).max if v.dtype.kind == 'i' else 1.); v = v if v.ndim == 1 else v.mean(1); v = resample_poly(v, SR, sr) if sr != SR else v; vo = np.zeros(n); vo[:min(n, len(v))] = v[:n]
e = np.sqrt(low(vo**2, 5).clip(0)); duck = 1 - .5 * np.clip(e / .05, 0, 1); duck = low(duck, 4)
x = rev(mus * .085 + fx * .30, .3) * duck + bed * (.6 + .4 * duck); x *= np.clip((TOT - t) / .7, 0, 1); y = x * .95 + vo * 1.0; y = y / max(1, np.abs(y).max() / .97); wavfile.write(OUT, SR, (y.T * 32767).astype('i2'))
e2 = np.abs(vo) > .02; print('voice/bed dB', round(20 * np.log10(np.sqrt((vo[e2]**2).mean()) / np.sqrt((x[:, e2]**2).mean()) / .95), 1), 'peak', np.abs(y).max())
