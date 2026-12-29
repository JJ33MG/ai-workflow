"""Sound of proof 1, all made here (noise, plucked strings by Karplus-Strong, no samples, no licences): foley on every action,
a sneaky plucked tune that stops for the jokes, voice on top. -14 LUFS, true peak <= -1.5 dBTP.   run.sh sound.py"""
import sys, subprocess, math
import numpy as np, soundfile as sf
from numpy.fft import rfft, irfft
sys.path.insert(0, "/home/user/ai-workflow/productions/whatif")
import mix as M, film as F
D = F.D; SR = 48000; N = int(F.TOTAL * SR); R = np.random.default_rng(7); FX = np.zeros((N, 2)); MU = np.zeros((N, 2)); s, e = F.s, F.e
S = {f.__name__: t for t, f in F.CUT}; E = {F.CUT[i][1].__name__: F.ENDS[i] for i in range(len(F.CUT))}
def noise(d, lo, hi, sl=0.):
    n = max(64, int(d * SR)); X = rfft(R.normal(size=n)); f = np.fft.rfftfreq(n, 1 / SR); x = irfft(X / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4) * np.maximum(f, 20) ** sl, n); return x / (np.abs(x).max() + 1e-9)
def env(n, a, r): t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / r)
def wob(n, f, lo=.5): k = max(4, int(n / SR * f) + 3); return lo + (1 - lo) * np.interp(np.arange(n) / n * (k - 1), np.arange(k), R.random(k))
def put(x, at, vol, pan=0., bus=None):
    B = FX if bus is None else bus; i = int(at * SR)
    if i < 0: x = x[-i:]; i = 0
    x = x[:max(0, N - i)]; B[i:i + len(x), 0] += x * vol * min(1, 1 - pan); B[i:i + len(x), 1] += x * vol * min(1, 1 + pan)
def bed(k, lo, hi, vol, f=1.2, sl=-.4, low=.45, fade=.12, a=None, b=None):
    a = S[k] if a is None else a; b = E[k] if b is None else b; x = noise(b - a + 2 * fade, lo, hi, sl); n = len(x); put(x * np.minimum(1, np.minimum(np.arange(n), np.arange(n)[::-1]) / (fade * SR)) * wob(n, f, low), a - fade, vol)
def hit(at, vol, lo, hi, r, a=.002, pan=0., d=None): x = noise(d or r * 6 + .05, lo, hi); put(x * env(len(x), a, r), at, vol, pan)
def thud(at, vol=1., hi=110, r=.2): hit(at, vol, 32, hi, r)
def whoosh(at, d=.5, vol=.35, hi=1800, lo=160): x = noise(d, lo, hi, -.4); n = len(x); put(x * np.sin(np.pi * (np.arange(n) / n) ** 1.6) ** 2, at, vol)
def tone(d, f0, f1, a=.005, r=.1, h=(1, .4, .2)):
    n = int(d * SR); u = np.arange(n) / n; ph = 2 * np.pi * np.cumsum(f0 * (f1 / f0) ** u) / SR; return sum(w * np.sin((i + 1) * ph) for i, w in enumerate(h)) * env(n, a, r)
def hooves(a, b, vol=.3, step=.17):
    t = a; i = 0
    while t < b - .05: hit(t, vol * (1, .6, .8, .55)[i % 4], 180, 900 + 300 * (i % 2), .022, pan=.15 * (-1) ** i); hit(t, vol * .5, 60, 200, .04); t += step * (1, .8, 1.15, 1.05)[i % 4]; i += 1
def creak(at, vol=.1, d=.35):
    n = int(d * SR); f = 38 + 30 * np.sin(np.linspace(0, 3, n)); p = np.cumsum(f) / SR; x = (np.diff(np.floor(p), prepend=0) > 0) * 1.; g = noise(.02, 700, 2400) * env(int(.02 * SR), .001, .006); put(np.convolve(x, g)[:n] * np.sin(np.linspace(0, np.pi, n)), at, vol)
def buzz(a, b, vol=.06, f=205, pan=0.):
    n = int((b - a) * SR); t = np.arange(n) / SR; q = f * (1 + .09 * np.sin(2 * np.pi * 1.7 * t + f) + .05 * np.sin(2 * np.pi * 4.3 * t)); p = np.cumsum(q) / SR; x = ((p % 1) * 2 - 1); X = rfft(x); fr = np.fft.rfftfreq(n, 1 / SR); x = irfft(X / (1 + (350 / np.maximum(fr, 1)) ** 2) / (1 + (fr / 2600) ** 4), n); g = np.minimum(1, np.minimum(np.arange(n), np.arange(n)[::-1]) / (.08 * SR)); put(x * g * wob(n, 5, .1) / np.abs(x).max(), a, vol, pan)
def bubbles(a, b, vol=.15, rate=9, f=(180, 520)):
    t = a
    while t < b: f0 = R.uniform(*f); put(tone(.07, f0, f0 * 1.9, .004, .022, (1, .15)), t, vol * R.uniform(.4, 1), R.uniform(-.4, .4)); t += R.exponential(1 / rate)
def wet(at, vol=.6, k=1.): hit(at, vol, 700 * k, 5200 * k, .035); hit(at, vol * .9, 90, 420, .06); hit(at + .03, vol * .35, 1500, 7000, .07)
# ---- foley, shot by shot
bed("a", 90, 900, .22, .7); hooves(0, E["a"], .34); [creak(t, .16) for t in (.3, 1.2, 2.1, 2.9)]; buzz(.0, E["a"], .055, 210, -.3); buzz(.6, 2.6, .05, 236, .4)
whoosh(S["b"] + .02, .55, .55, 3200, 300); buzz(S["b"] + .45, S["b"] + 1.3, .13, 224, .3); buzz(S["b"] + 1.62, S["b"] + 2.0, .06, 224); hooves(S["b"], E["b"], .10); creak(S["b"] + .9, .12)
bed("a_gag", 90, 900, .20); hooves(S["a_gag"], E["a_gag"], .26); buzz(S["a_gag"], E["a_gag"], .09, 214); put(tone(.28, 190, 120, .02, .12, (1, .7, .5, .4, .3)) * wob(int(.28 * SR), 40, .2), S["a_gag"] + .9, .13)
c0 = S["c"]; dc = E["c"] - c0; sw = c0 + 1.42 * dc / 3; whoosh(sw - .3, .45, .5); thud(sw + .02, .9, 170, .1)
for i in range(16): hit(sw + .03 + .045 * i + .02 * R.random(), .42 * .9 ** i, 700, 2600, .014, pan=R.uniform(-.6, .6))
bed("c", 120, 700, .12, 6)
m0 = S["m_mirror"]; hit(m0 + .02, .5, 1200, 7000, .16, .06); [hit(m0 + .35 + i * .11 + .02 * R.random(), .22, 1300, 3800, .008, pan=.5) for i in range(20)]; thud(m0 + .02, .9, 90, .5); bed("m_mirror", 60, 300, .25, .5)
bed("ships", 200, 2600, .30, .6, b=E["wait"]); [creak(S["ships"] + t, .15, .5) for t in (.4, 1.6)]; whoosh(S["ships"] + .1, 1.4, .22, 900)
for i in range(3): x = noise(.62, 200, 2200, -.2); n = len(x); put(x * np.sin(np.pi * np.arange(n) / n) ** 2, S["wait"] + i * .63, .16)
for k, t in enumerate((1.35, 2.18, 2.75)): x = tone(.26, 1500, 900, .03, .1, (1, .5, .3)) * (.6 + .4 * np.sin(np.arange(int(.26 * SR)) / SR * 2 * np.pi * 27)); put(x, S["wait"] + t, .085, -.3)
whoosh(S["wait"] + 1.3, .4, .22, 2600, 500)
bed("brew", 300, 2600, .16, 9, b=E["pills"]); bubbles(S["brew"], E["pills"], .16, 11); x = noise(1.3, 900, 6000); n = len(x); put(x * np.sin(np.pi * np.arange(n) / n) * wob(n, 25, .4), S["brew"] + .2, .14)
for i in range(9): put(tone(.12, 1900 + 260 * (i % 4), 1880 + 260 * (i % 4), .001, .018, (1, .5, .4)), S["pills"] + .35 + .09 * i + .05 * R.random(), .10, R.uniform(-.5, .5))
g0 = S["swallow"]; whoosh(g0 + .15, .5, .2); put(tone(.12, 2100, 2050, .001, .02, (1, .5)), g0 + .85, .14); put(tone(.2, 330, 105, .01, .07, (1, .3)), g0 + 1.25, .8); put(tone(.12, 160, 300, .01, .04, (1, .2)), g0 + 1.42, .4)
g1 = s("g2") + .5; bubbles(g1, E["swallow"], .34, 17, (90, 260)); put(tone(.9, 62, 96, .1, .35, (1, .7, .5, .3)) * wob(int(.9 * SR), 22, .1), g1 + .1, .34)
h0 = S["dies"]; hd = E["dies"] - h0; bed("dies", 90, 800, .20, .6); hooves(h0, h0 + hd * .8, .13); creak(h0 + .5, .13); creak(h0 + 1.7, .11); whoosh(h0 + .3, .5, .14, 1200); whoosh(h0 + 1.0, .5, .10, 1200); hit(h0 + hd * .52, .45, 300, 2600, .02); thud(h0 + hd * .72, .85, 130, .16); buzz(h0 + hd * .78, E["dies"], .10, 222, .2)
p0 = S["peek"]; pd = E["peek"] - p0; whoosh(p0, .3, .4, 3000, 400); hit(p0 + .3, .20, 900, 5200, .11, .05); cl0 = p0 + (pd - .25) * .79; whoosh(cl0, .45, .75, 3400, 300); thud(cl0 + .42, .7, 180, .08); hooves(p0, p0 + .3, .05)
j0 = S["dinner"]; jd = E["dinner"] - j0; put(tone(.2, 1250, 1230, .001, .03, (1, .6, .4)), j0 + jd * .22, .14); whoosh(j0 + jd * .38, .3, .3); whoosh(j0 + jd * .60, .35, .4, 3000, 300); [hit(j0 + jd * .72 + .13 * i, .2, 500, 2200, .02) for i in range(3)]
bed("stink", 80, 700, .20); [buzz(S["stink"], E["stink"], .075, f, p) for f, p in ((201, -.5), (219, .5), (243, 0))]; bubbles(S["stink"], E["stink"], .10, 7, (70, 160))
k0 = S["cart"]; kd = E["cart"] - k0; [wet(k0 + .1 + .062 * i + .03 * R.random(), .34 * R.uniform(.6, 1), R.uniform(.7, 1.3)) for i in range(int(kd * .6 / .062))]; whoosh(k0, 1.1, .3, 3000, 400); thud(k0 + .3, .5, 200, .1); bed("cart", 90, 800, .14); buzz(k0, E["cart"], .05, 230, .5)
l0 = S["ask"]; ld = E["ask"] - l0; bed("ask", 90, 500, .12); buzz(l0, E["ask"], .05, 208, .6); hit(l0 + .35, .10, 500, 2500, .10, .06); x = noise(.75, 2600, 7600); n = len(x); put(x * np.sin(np.pi * np.arange(n) / n) ** 1.2, e("l1") - .15, .22, .2); put(tone(.18, 300, 110, .01, .06, (1, .3)), l0 + ld * .8, .45)
n0 = S["night"]; bed("night", 80, 900, .22, .8); hooves(n0, E["night"], .28); [creak(n0 + t, .13) for t in (.4, 1.3, 2.0)]
y0 = S["clay"]; T1 = y0 + F.clay.hit; bed("clay", 40, 220, .35, .4); hit(T1 - .75, .10, 1500, 5000, .012); whoosh(T1 - .3, .3, .45, 2600, 300); wet(T1, 1.25, .8); thud(T1, .9, 150, .12); [hit(T1 + .10 + i * .09, .16 * .7 ** i, 1200, 4200, .012) for i in range(4)]
q0 = S["dessert"]; bed("dessert", 100, 600, .08); hit(q0 + .95, .5, 900, 4200, .03); hit(q0 + .99, .4, 200, 900, .05); [hit(q0 + 1.3 + .37 * i, .15, 300, 1700, .04) for i in range(4)]
# ---- music: plucked strings, 100 bpm, minor pentatonic, sneaking; it stops dead for the punch lines
def pluck(f, d=.9, br=.5, damp=.994):
    n = int(d * SR); p = int(SR / f); b = R.uniform(-1, 1, p); b = br * b + (1 - br) * np.convolve(np.r_[b, b], np.ones(8) / 8, "same")[:p]; o = np.empty(n + p + 1); o[:p] = b - b.mean(); o[p] = o[0]
    for i in range(p, n, p - 1): k = min(p - 1, n + p - i); o[i:i + k] = damp * .5 * (o[i - p:i - p + k] + o[i - p + 1:i - p + 1 + k])
    x = o[:n]; return x * np.minimum(1, np.arange(n)[::-1] / 2000) / (np.abs(x).max() + 1e-9)
def drum(at, vol, f=58): put(tone(.7, f * 1.7, f, .002, .16, (1, .25)) + .25 * noise(.7, 60, 500) * env(int(.7 * SR), .002, .05), at, vol, bus=MU)
hz = lambda m: 440 * 2 ** ((m - 69) / 12); bt = .3
BASS = [45, None, 52, None, 45, None, 50, 52, 43, None, 50, None, 45, 48, 50, 52]; TUNE = [None, 69, None, 72, 74, None, 72, None, None, 67, None, 69, 72, 69, None, 67, None, 76, None, 74, 72, None, 69, None, None, 67, 69, None, 64, None, None, None]
silent = [(e("a2") - .05, s("a3") + .1), (S["c"] - .12, S["c"]), (e("d1") - .75, S["ships"]), (s("e3") - .2, e("e3") + .05), (S["swallow"] + 1.15, S["dies"]), (S["dies"] + (E["dies"] - S["dies"]) * .55, S["peek"]), (cl0 + .3, S["dinner"]), (e("l1") - .4, S["night"]), (e("m2") - .75, S["dessert"])]
step = 0; t = .02
while t < F.TOTAL - .9:
    if not any(a <= t < b for a, b in silent):
        hot = S["c"] <= t < S["m_mirror"] or S["stink"] <= t < S["ask"] or S["ships"] <= t < S["wait"]; b_ = BASS[step % 16]; m = TUNE[step % 32]
        if b_: put(pluck(hz(b_), .55, .35, .985), t, .62, -.12, MU)
        if m and (hot or step % 32 < 16 or step % 3): put(pluck(hz(m), .8, .7), t + .004 * R.random(), .36, .25, MU)
        if step % 4 == 0 or (hot and step % 4 == 3): drum(t, .55 if step % 8 == 0 else .32)
        if step % 2 and hot: put(noise(.05, 3000, 9000) * env(int(.05 * SR), .001, .012), t, .12, .3, MU)
    step += 1; t += bt
for a in (S["c"], S["m_mirror"], S["dies"], S["night"]): drum(a + .01, 1., 46)
put(pluck(hz(45), 1.6, .5, .996), q0 + .1, .5, 0, MU); [put(pluck(hz(m), .9, .7), F.TOTAL - .62 + .09 * i, .4, 0, MU) for i, m in enumerate((69, 72, 76))]; drum(F.TOTAL - .35, .9)
ir = noise(1.1, 250, 4200) * env(int(1.1 * SR), .003, .22); ir[0] = 0
def room(x, w): n = len(x) + len(ir); X = np.stack([irfft(rfft(x[:, c], n) * rfft(np.roll(ir, 211 * c), n), n)[:len(x)] for c in (0, 1)], 1); return x + X * w / (np.sqrt((ir ** 2).sum()) + 1e-9)
FX = room(FX, .16); MU = room(MU, .30)
sf.write(D + "fx.wav", np.clip(FX * .4, -1, 1), SR); sf.write(D + "mu.wav", np.clip(MU * .4, -1, 1), SR)
vo, sr = sf.read(D + "vo/vo.wav"); assert sr == SR; vo = np.pad(vo, (0, max(0, N - len(vo))))[:N]
ev = np.sqrt(np.convolve(vo ** 2, np.ones(4800) / 4800, "same")); k = np.hanning(9600); duck = np.convolve(1 - np.clip(ev / .04, 0, 1), k / k.sum(), "same")[:, None]
db = lambda f, g: 10 ** ((g - M.loudness(f)[0]) / 20); gf, gm = db(D + "fx.wav", -23.5), db(D + "mu.wav", -26)
mx = vo[:, None] * np.ones((1, 2)) + FX * .4 * gf * (.42 + .58 * duck) + MU * .4 * gm * (.55 + .45 * duck); fo = int(.35 * SR); mx[-fo:] *= np.linspace(1, 0, fo)[:, None] ** .7
sf.write(D + "pre.wav", mx, SR, subtype="FLOAT"); g = -14.2 - M.loudness(D + "pre.wav")[0]
for _ in range(3):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", D + "pre.wav", "-af", f"volume={g:.2f}dB,aresample=192000,alimiter=limit={10 ** (-2 / 20):.4f}:attack=2:release=70:level=0,aresample=48000", D + "mix.wav"], check=True); l = M.loudness(D + "mix.wav"); g += -14.2 - l[0]
print("mix", l, "fx/mu gains", round(gf, 2), round(gm, 2))
