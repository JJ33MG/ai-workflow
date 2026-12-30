"""Sound of proof 3: voice on top, Mixkit 871 (C minor, builds by itself) ducked under it, and effects made here
from filtered noise (water, paper, typewriter, stamp, tanks, low hits). No chimes, drones or sines. run.sh mincemeat_sound.py"""
import json, subprocess, sys, os
import numpy as np, soundfile as sf
from numpy.fft import rfft, irfft
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "whatif"))
import mix as M
D = "/tmp/claude-0/mincemeat/"; SR = 48000; R = np.random.default_rng(12)
import mincemeat as V, mincemeat_scenes as S
T = V.TOTAL; N = int(T * SR); FX = np.zeros((N, 2)); shots = {f.__name__: t for t, f in V.SHOTS}; ends = {V.SHOTS[i][1].__name__: (V.SHOTS[i + 1][0] if i + 1 < len(V.SHOTS) else T) for i in range(len(V.SHOTS))}
def noise(d, lo, hi, slope=0.):
    n = max(64, int(d * SR)); X = rfft(R.normal(size=n)); f = np.fft.rfftfreq(n, 1 / SR); g = 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4) * np.maximum(f, 20) ** slope; x = irfft(X * g, n); return x / (np.abs(x).max() + 1e-9)
def env(n, a, r): t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / r)
def wob(n, f, lo=.5): k = max(4, int(n / SR * f) + 3); return lo + (1 - lo) * np.interp(np.arange(n) / n * (k - 1), np.arange(k), R.random(k))
def put(x, at, vol, pan=0.):
    i = int(at * SR); 
    if i < 0: x = x[-i:]; i = 0
    x = x[:max(0, N - i)]; FX[i:i + len(x), 0] += x * vol * min(1, 1 - pan); FX[i:i + len(x), 1] += x * vol * min(1, 1 + pan)
def bed(name, lo, hi, vol, f=1.2, slope=-.5, low=.45, fade=.25, end=None):
    a, b = shots[name], ends[end or name]; x = noise(b - a + 2 * fade, lo, hi, slope); n = len(x); g = np.minimum(1, np.minimum(np.arange(n), np.arange(n)[::-1]) / (fade * SR)); put(x * g * wob(n, f, low), a - fade, vol)
def thud(at, vol=1., hi=110, r=.22): x = noise(1.0, 32, hi); put(x * env(len(x), .004, r), at, vol)
def click(at, vol=.3, lo=1400, hi=5200, r=.012, pan=0.): x = noise(.12, lo, hi); put(x * env(len(x), .001, r), at, vol, pan)
def paper(at, vol=.3, d=.35):
    x = noise(d, 1100, 6500); n = len(x); g = np.sin(np.pi * np.arange(n) / n) * wob(n, 34, .1) ** 2; put(x * g, at, vol)
def whoosh(at, d=.7, vol=.4, hi=1500): x = noise(d, 160, hi, -.4); n = len(x); u = np.arange(n) / n; put(x * np.sin(np.pi * u ** 1.6) ** 2, at, vol)
def splash(at, vol=.5): x = noise(1.4, 350, 4200, -.3); put(x * env(len(x), .05, .32) * wob(len(x), 26, .4), at, vol)
bed("s_under", 60, 420, .55, .8, end="s_under2"); put(noise(.9, 60, 700, -.3) * env(int(.9 * SR), .02, .3), 0, .7)
bed("s_boat", 250, 2600, .20, 1.1, end="s_find"); bed("s_case", 220, 2800, .22, 1.6); [splash(shots["s_boat"] + x, .10) for x in (.25, )]; splash(shots["s_find"] + .7, .12)
for i in range(5): click(shots["s_case"] + .15 + i * .42 + .1 * R.random(), .10, 2600, 7000, .02, .2)
for i in range(2): click(shots["s_open"] + .12 + i * .09, .34, 1200, 4200, .016)
[paper(shots["s_open"] + .5 + i * .24, .22) for i in range(3)]; whoosh(shots["s_card"], .5, .25); thud(shots["s_card"] + .42, .35, 300, .05)
g = shots["s_never"] + 1.15; whoosh(g, 1.5, .28, 2600); thud(shots["s_never"] + 1.75, 1.)
a = shots["s_office"]; t = a + .05
while t < ends["s_office"] - .05: click(t, .26 + .1 * R.random(), 1100, 4600, .012, -.25); thud(t, .10, 420, .02); t += .085 + .07 * R.random() + (.16 if R.random() < .12 else 0)
whoosh(shots["s_map1"] + .7, 1.1, .34); [thud(shots["s_map2"] + .42 + i * .16, .42, 200, .07) for i in range(5)]
bed("s_landing", 90, 1900, .34, 1.5); [thud(shots["s_landing"] + x, .55, 140, .3) for x in (.35, 1.0, 1.75, 2.45)]
for x in (.45, .95, 1.45): click(shots["s_uniform"] + x, .13, 1500, 4800, .02)
paper(shots["s_uniform"] + .2, .16, .9); p = shots["s_pocket"]; pd = ends["s_pocket"] - p
for x in (.30, pd * .56): thud(p + x + .28, .45, 320, .05); paper(p + x + .12, .20)
paper(shots["s_bank"] + .1, .24); [click(shots["s_bank"] + .4 + i * .075, .13, 1200, 4600, .01) for i in range(26)]
s = shots["s_stamp"] + S.STAMP[0]; thud(s, 1.35, 260, .12); click(s, .5, 500, 2600, .03); whoosh(s - .4, .42, .2)
whoosh(shots["s_greece"] + .2, 1.1, .36); paper(shots["s_lash"] + .05, .14, .4); click(shots["s_lash"] + 1.4, .10, 2500, 8000, .012); paper(shots["s_fold"] + .4, .34, 1.1)
bed("s_surface", 70, 2300, .52, 1.6, end="s_surface"); splash(shots["s_surface"] + .35, .5); splash(shots["s_surface"] + .9, .3); thud(shots["s_surface"] + .15, .7, 90, .6); bed("s_deck", 200, 1500, .22, .9); bed("s_drift", 180, 2100, .26, .9)
whoosh(shots["s_back"] - .05, .55, .3); paper(shots["s_back"] + .3, .22); thud(shots["s_back"] + .5, .25, 320, .05); paper(shots["s_gone"] + .02, .34, .8)
s = shots["s_gone"] + S.GONE[0]; thud(s, 1.7, 95, .75); thud(s, .7, 400, .10); x = noise(1.3, 200, 5000, -.2); n = len(x); put(x * (np.arange(n) / n) ** 4, s - 1.3, .20)
bed("s_tankmap", 38, 260, .75, 7, end="s_column"); bed("s_column", 60, 900, .42, 11); s = shots["s_sicily"]; whoosh(s - .1, .6, .4); thud(s + .5, 1.5, 100, .6); bed("s_ramp", 90, 2200, .40, 1.6); thud(shots["s_ramp"] + .62, .8, 180, .15); splash(shots["s_ramp"] + .68, .4)
bed("s_grave", 160, 750, .30, .5)
sf.write(D + "fx.wav", np.clip(FX * .5, -1, 1), SR)
# music: its own build, with room for the joke and a breath before the turn
subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", "/home/user/ai-workflow/productions/bb_pilots/work/music/m871.mp3", "-t", f"{T}", "-af", "aresample=48000,aformat=channel_layouts=stereo,highpass=f=40,lowpass=f=7000,apad", "-t", f"{T}", D + "mu.wav"], check=True)
mu, _ = sf.read(D + "mu.wav"); mu = np.pad(mu, ((0, max(0, N - len(mu))), (0, 0)))[:N]; K = V.K; st, go = shots["s_stamp"] + S.STAMP[0], shots["s_gone"] + S.GONE[0]
pts = [(0, -1), (6, 3), (K["e5"]["end"] - .2, 2), (K["e5"]["end"] + .15, -17), (st + .5, -16), (shots["s_greece"], 2), (K["h2"]["end"] - .2, 0), (K["h2"]["end"] + .2, -20), (go - .04, -24), (go, 2), (shots["s_grave"] - .3, 0), (shots["s_grave"] + .3, -8), (T - 1.8, -6), (T, -60)]
mu *= 10 ** (np.interp(np.arange(N) / SR, *zip(*pts)) / 20)[:, None]; sf.write(D + "mu2.wav", mu, SR)
vo, sr = sf.read(D + "vo.wav"); vo = np.interp(np.arange(N) / SR, np.arange(len(vo)) / sr, vo) if sr != SR else np.pad(vo, (0, max(0, N - len(vo))))[:N]; e = np.sqrt(np.convolve(vo ** 2, np.ones(4800) / 4800, "same")); duck = 1 - .5 * np.clip(e / .04, 0, 1); duck = np.convolve(duck, np.hanning(9600) / np.hanning(9600).sum(), "same"); sf.write(D + "vo2.wav", np.stack([vo, vo], 1), SR)
db = lambda f, tgt: 10 ** ((tgt - M.loudness(f)[0]) / 20); gm, gf = db(D + "mu2.wav", -27.5), db(D + "fx.wav", -25.5); fx, _ = sf.read(D + "fx.wav"); mx = np.stack([vo, vo], 1) * db(D + "vo2.wav", -16) + mu * gm * duck[:, None] + fx * gf * (.45 + .55 * duck[:, None]); sf.write(D + "pre.wav", mx, SR, subtype="FLOAT")
for w, x in (("mu3", mu * gm * duck[:, None]), ("fx3", fx * gf * (.45 + .55 * duck[:, None]))): sf.write(D + w + ".wav", x, SR); print(w, M.loudness(D + w + ".wav"))
g = -14 - M.loudness(D + "pre.wav")[0]
for _ in range(3):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", D + "pre.wav", "-af", f"volume={g:.2f}dB,aresample=192000,alimiter=limit={10 ** (-2.2 / 20):.4f}:attack=3:release=80:level=0,aresample=48000", D + "audio.wav"], check=True); l = M.loudness(D + "audio.wav"); g += -14 - l[0]
print("final", l)
