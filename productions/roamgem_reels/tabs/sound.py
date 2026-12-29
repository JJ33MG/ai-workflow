"""Our own music, effects and mix for the "31 tabs" Shorts: everything is synthesised here, so there is no licence to clear.
  python3 sound.py <work> a|b <silent.mp4> <out.mp4>     a = voice + music, b = music and effects carry it"""
import json, os, subprocess, sys
import numpy as np
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')))
from master import master, loudness
W, V, SRC, OUT = sys.argv[1:5]; SR = 48000; R = np.random.default_rng(31)
tl = json.load(open(f'{W}/vo/tl.json')); T = {l['key']: l for l in tl['lines']}; N = int(tl['total'] * SR); at = lambda k: T[k]['start']
mus, fx = np.zeros((N, 2)), np.zeros((N, 2))

def put(bus, x, t, g=1, pan=0):
    i = int(t * SR); j = max(0, -i); i = max(0, i); x = x[j:][:max(0, N - i)]
    bus[i:i + len(x), 0] += x * g * np.sqrt((1 - pan) / 2) * 1.41; bus[i:i + len(x), 1] += x * g * np.sqrt((1 + pan) / 2) * 1.41
def pluck(f, d=.5, bright=.5, seed=0):
    n, p = int(d * SR), int(SR / f); r = np.random.default_rng(int(f * 10) + seed); b = r.uniform(-1, 1, p); k = 1 + int((1 - bright) * 14)
    b = np.convolve(np.r_[b, b], np.ones(k) / k, 'same')[:p]; out = np.zeros(n); m = 0
    while m < n: s = b[:min(p, n - m)]; out[m:m + len(s)] = s; b = .985 * .5 * (b + np.roll(b, 1)); m += p
    return out * np.exp(-np.arange(n) / SR * 5.5) * np.minimum(1, (n - np.arange(n)) / 900)
def noise(d, lo, hi):
    n = int(d * SR); X = np.fft.rfft(R.normal(size=n)); f = np.fft.rfftfreq(n, 1 / SR); X[(f < lo) | (f > hi)] = 0; x = np.fft.irfft(X, n); return x / (np.abs(x).max() + 1e-9)
env = lambda n, a, d: np.minimum(1, np.arange(n) / SR / a) * np.exp(-np.arange(n) / SR / d)
def snap(): x = noise(.09, 1400, 7000); return x * env(len(x), .001, .016)
def shaker(): x = noise(.07, 5500, 14000); return x * env(len(x), .012, .018)
def kick(): n = int(.22 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * (52 * t + 60 * .03 * (1 - np.exp(-t / .03)))) * env(n, .002, .07)
def pop(f=520): n = int(.09 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * (f * t + f * 5 * t * t)) * env(n, .002, .022)
def whoosh(d=.4, up=True):
    n = int(d * SR); x = noise(d, 300, 6000); e = np.sin(np.pi * np.linspace(0, 1, n)) ** 2; a, b = noise(d, 250, 1200), noise(d, 1500, 7000); m = np.linspace(0, 1, n) if up else np.linspace(1, 0, n); return (a * (1 - m) + b * m) * e
def thud(): x = noise(.25, 60, 900); return x * env(len(x), .001, .05) + .9 * np.r_[kick(), np.zeros(len(x) - int(.22 * SR))]
def ding(f=1320): n = int(.45 * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * f * t) + .45 * np.sin(2 * np.pi * f * 2.76 * t)) * env(n, .001, .09)
def moo(): n = int(.62 * SR); t = np.arange(n) / SR; f = 150 + 45 * np.sin(np.pi * t / .62) + 4 * np.sin(2 * np.pi * 7 * t); ph = 2 * np.pi * np.cumsum(f) / SR; return sum(np.sin(k * ph + k) * w for k, w in ((1, .5), (2, 1), (3, .8), (4, .6), (5, .35), (6, .2), (8, .12))) / 3 * np.sin(np.pi * t / .62) ** .6 * (1 + .25 * R.normal(size=n))
def trombone():                                                      # the sad "wah": two short falling notes
    o = []
    for f0, d in ((233, .2), (185, .34)): n = int(d * SR); t = np.arange(n) / SR; ph = 2 * np.pi * np.cumsum(f0 * (1 - .10 * t / d + .015 * np.sin(2 * np.pi * 6 * t))) / SR; o += [sum(np.sin(k * ph) / k for k in range(1, 9)) * np.minimum(1, t / .02) * np.minimum(1, (d - t) / .05) * .5]
    return np.concatenate(o)

# ---- music: a light plucked walk in F at 116 bpm; it stops where the jokes are ----
BPM = 116; b = 60 / BPM; hz = lambda m: 440 * 2 ** ((m - 69) / 12)
CH = [(41, [65, 69, 72]), (38, [65, 69, 74]), (46, [65, 70, 74]), (36, [64, 67, 72])]
MEL = [77, None, 81, 79, None, 77, 74, None, 72, 74, None, 77, None, 74, 72, None, 74, None, 77, 81, None, 82, 81, None, 79, None, 76, 72, None, 74, 76, None]
gaps = [(at('n1') - .2, at('n1') + .75), (T['g1']['start'] - .15, T['g1']['start'] + .15), (T['g3']['end'] - .55, T['s1']['start'] - .12), (T['s3']['start'] - .22, T['c1']['start'] - .14), (at('c2') + .9, at('d1') - .14), (at('e1') + 2.76, at('z1') - .18)]
on = lambda t: not any(a <= t < z for a, z in gaps); calm = lambda t: at('e1') - .1 < t < at('e1') + 2.8
for i in range(int(tl['total'] / (b / 2)) - 1):
    t = i * b / 2; bar, s = divmod(i, 8); root, ch = CH[bar % 4]
    if not on(t): continue
    j = R.uniform(-.004, .004); full = t > at('n1') and not calm(t)
    if s in (0, 3, 4, 6) and not calm(t): put(mus, pluck(hz(root + (7 if s == 6 else 0)), .5, .25), t + j, .85)
    if s % 2 == 1 or calm(t): put(mus, sum(pluck(hz(m), .34, .55, k) for k, m in enumerate(ch)) if not calm(t) else pluck(hz(ch[i % 3] + 12), .55, .4), t + j, .27 if not calm(t) else .5, -.25)
    if full and MEL[i % 32]: put(mus, pluck(hz(MEL[i % 32]), .42, .75, 5), t + j, .5, .22)
    if full: put(mus, shaker(), t + j, .10 if s % 2 else .16, .35); s in (2, 6) and put(mus, snap(), t, .36, -.1); s in (0, 4) and put(mus, kick(), t, .55)
put(mus, sum(pluck(hz(m), .58, .6, k) for k, m in enumerate((41, 65, 69, 72, 77))), tl['total'] - .62, .5)

# ---- effects, on the picture's own moments ----
for i in range(26): t0 = -.75 + i * .115 - max(0, i - 12) * .012; t0 > -.1 and put(fx, pop(330 + 22 * i), max(0, t0) + .06, .22, (-1) ** i * .4)
for i in range(4): put(fx, thud(), 1.9 + i * .22 + .1, .32)
put(fx, whoosh(.5), at('n1') + .02, .6); put(fx, pop(700), at('n1') + .75, .35)
p = at('p1') - .1
for d in (.4, .85, 1.25): put(fx, snap(), p + d, .5)
tap = at('p2') - .32; put(fx, pop(620), tap, .5); [put(fx, whoosh(.22), tap + .16 + i * .22, .35, (-.4, .4, -.4)[i]) for i in range(3)]
for k, q in (('r1', -.3), ('r2', .3)): put(fx, pop(420), at(k) + .02, .45, q)
put(fx, noise(.3, 700, 2600) * env(int(.3 * SR), .02, .09), at('r2') + .85, .28)
put(fx, whoosh(.7), at('g1') - .2, .4); put(fx, ding(1174), at('g1') + .2, .22); [put(fx, ding(1318 * 2 ** (i / 12)), at('g2') + .22 + i * .07, .10) for i in range(5)]
put(fx, moo(), at('g3') + 1.2, .5, .2)
[put(fx, pop(500 + 90 * i), at('s1') + .7 + i * .28, .4) for i in range(3)]
put(fx, thud(), at('s3') + .06, 1.0)
c = at('c1') - .14; [put(fx, snap() + .5 * np.r_[pop(560 + 50 * i)[:len(snap())]], c + d + .05, .42) for i, d in enumerate((.35, .62, .89, 1.2, 1.75))]; put(fx, ding(1568), c + 2.05, .22)
put(fx, thud(), at('c2') + 1.0, .9); put(fx, trombone(), at('c2') + 1.1, .34)
put(fx, whoosh(.35), at('d1') - .1, .35); put(fx, pop(640), at('d1') + .4, .35); put(fx, pop(560), at('d2') + .1, .4); [put(fx, snap(), at('d2') + 1.1 + i * .3, .3) for i in range(4)]
put(fx, thud(), at('e1') + 1.42, .55); q = at('e1') + 2.78; put(fx, ding(880), q, .4); put(fx, ding(660), q + .11, .4)
put(fx, whoosh(.4), at('z1') - .15, .5); put(fx, thud(), at('z1') + .62, .4); put(fx, pop(720), at('z1') + 1.8, .4)
# water under the lake shots (soft, moving noise)
wat = noise(tl['total'], 250, 1500)[:N] * (.6 + .4 * np.sin(np.arange(N) / SR * 2.2)); t = np.arange(N) / SR; g = np.zeros(N)
g[(t > at('d1') - .14) & (t < tl['total'])] = .055; g = np.convolve(g, np.ones(9600) / 9600, 'same'); fx += (wat * g)[:, None]
rms = lambda x: np.sqrt((x[np.abs(x) > .01] ** 2).mean()) + 1e-9; mus /= np.abs(mus).max(); vo = np.zeros(N)
if V == 'a':
    raw = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{W}/vo/vo_f.wav', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32); vo[:min(N, len(raw))] = raw[:N]; vo *= .13 / rms(vo)
    talk = np.zeros(N); [talk.__setitem__(slice(int((l['start'] - .08) * SR), int((l['end'] + .08) * SR)), 1) for l in tl['lines']]; talk = np.convolve(talk, np.ones(7200) / 7200, 'same')
    mix = vo[:, None] + mus * (.30 - .13 * talk)[:, None] + fx * (.42 - .14 * talk)[:, None]
else: mix = mus * .62 + fx * .62
mix[-2400:] *= np.linspace(1, 0, 2400)[:, None]; mix *= .8 / np.abs(mix).max()
tmp = f'{W}/mix_{V}.wav'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_s16le', tmp], input=mix.astype(np.float32).tobytes(), check=True)
if SRC != '-':
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC, '-i', tmp, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', OUT], check=True); print(master(OUT), loudness(OUT))
