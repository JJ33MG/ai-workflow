"""Tom & Nina: our own instruments, effects and mix (everything synthesised here, no licence to clear). Used by epN_sound.py:
    from band import *            # python3 epN_sound.py <work> a|b <silent.mp4|-> <out.mp4|->     a = voice, b = no voice
    put(mus, pluck(hz(65)), t)    # music bus (goes under the voice)      put(fx, ding(), at('g2'))   # effects bus
    finish()                      # mixes, masters to -14 LUFS, writes the film
Give every episode its own metre, tempo and key; leave the music out where a joke lands (quiet())."""
import json, os, subprocess, sys
import numpy as np
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')))
from master import master, loudness
W, V, SRC, OUT = sys.argv[1:5]; SR = 48000; R = np.random.default_rng(31)
tl = json.load(open(f'{W}/vo/tl.json')); T = {l['key']: l for l in tl['lines']}; TOT = tl['total']; N = int(TOT * SR)
at = lambda k: T[k]['start']; end = lambda k: T[k]['end']; hz = lambda m: 440 * 2 ** ((m - 69) / 12)
mus, fx = np.zeros((N, 2)), np.zeros((N, 2)); quiet = []                # quiet: list of (from, to) without music
on = lambda t: not any(a <= t < z for a, z in quiet)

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

def reed(f, d, trem=5.5):                                                # a small accordion: two reeds just out of tune
    n = int(d * SR); t = np.arange(n) / SR; s = sum(np.sin(2 * np.pi * f * k * t * q + k) / k ** 1.25 for k in range(1, 9) for q in (1, 1.006)); return s * .3 * (1 + .12 * np.sin(2 * np.pi * trem * t)) * np.minimum(1, t / .025) * np.minimum(1, (d - t) / .05)
def tuba(f, d=.3): n = int(d * SR); t = np.arange(n) / SR; return sum(np.sin(2 * np.pi * f * k * t) * w for k, w in ((1, 1), (2, .55), (3, .3), (4, .12))) * np.minimum(1, t / .015) * np.exp(-t / (d * .5)) * np.minimum(1, (d - t) / .03)
def mando(f, d, rate=15):                                                # tremolo mandolin: fast repeated plucks
    o = np.zeros(int(d * SR) + SR); k = 0
    while k / rate < d: p = pluck(f, .22, .8, k % 5); i = int(k / rate * SR); o[i:i + len(p)] += p * (.75 + .25 * (k % 2)); k += 1
    return o[:int((d + .1) * SR)]
def bubble(f=300): n = int(.11 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * (f * t + f * 9 * t * t)) * np.sin(np.pi * t / .11) ** 2
def splash(d=.9): x = noise(d, 500, 6500); return x * env(len(x), .04, d * .28)
def squawk(): n = int(.3 * SR); t = np.arange(n) / SR; f = 900 + 500 * np.sin(np.pi * t / .3) ** 2; p = 2 * np.pi * np.cumsum(f) / SR; return (np.sin(p) + .6 * np.sin(2 * p) + .4 * np.sin(3 * p)) * np.sin(np.pi * t / .3) * (.7 + .3 * np.sin(2 * np.pi * 38 * t))
def tick(f=2100): n = int(.03 * SR); return np.sin(2 * np.pi * f * np.arange(n) / SR) * env(n, .001, .006)
def honk(d=.24, f=392): n = int(d * SR); t = np.arange(n) / SR; return sum(np.sign(np.sin(2 * np.pi * q * t)) * .3 + np.sin(2 * np.pi * q * t) for q in (f, f * 1.26)) * .4 * np.minimum(1, t / .012) * np.minimum(1, (d - t) / .03)
def shutter(): return np.r_[snap(), np.zeros(int(.03 * SR)), snap() * .7]
def bed(lo, hi, a, b, g):                                                # soft moving noise under a place (water, wind, a crowd)
    x = noise(TOT + .01, lo, hi)[:N] * (.6 + .4 * np.sin(np.arange(N) / SR * 2.2)); t = np.arange(N) / SR; k = np.zeros(N); k[(t > a) & (t < b)] = g; put(fx, x * np.convolve(k, np.ones(9600) / 9600, 'same'), 0)
def short(x, d=.4): n = int(d * SR); x = x[:n]; return x * np.linspace(1, 0, len(x))   # a ding longer than .6 s counts as a beep in our check
def ending():                                                           # the running joke and the end card sound the same in every episode
    p = at('e1') + 2.32; put(fx, ding(880), p, .4); put(fx, short(ding(660)), p + .11, .4); put(fx, whoosh(.4), at('z1') - .15, .5); put(fx, thud(), at('z1') + .47, .4); put(fx, pop(720), at('z1') + 1.5, .4)
def finish():
    global mus, fx
    rms = lambda x: np.sqrt((x[np.abs(x) > .01] ** 2).mean()) + 1e-9; mus = mus / np.abs(mus).max(); vo = np.zeros(N)
    if V == 'a':
        raw = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{W}/vo/vo_f.wav', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32); vo[:min(N, len(raw))] = raw[:N]; vo *= .13 / rms(vo)
        talk = np.zeros(N); [talk.__setitem__(slice(int((l['start'] - .08) * SR), int((l['end'] + .08) * SR)), 1) for l in tl['lines']]; talk = np.convolve(talk, np.ones(7200) / 7200, 'same')
        bedm = mus * (.30 - .15 * talk)[:, None] + fx * (.42 - .16 * talk)[:, None]; mix = vo[:, None] + bedm
        for l in tl['lines']: a, z = int(l['start'] * SR), int(l['end'] * SR); r = lambda x: 20 * np.log10(np.sqrt((x[a:z] ** 2).mean()) + 1e-9); print(l['key'], 'voice above bed %.1f dB' % (r(vo) - r(bedm.mean(1))))
    else: mix = mus * .62 + fx * .62
    mix[-2400:] *= np.linspace(1, 0, 2400)[:, None]; mix *= .8 / np.abs(mix).max(); tmp = f'{W}/mix_{V}.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_s16le', tmp], input=mix.astype(np.float32).tobytes(), check=True)
    if SRC != '-': subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', SRC, '-i', tmp, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', OUT], check=True); print(master(OUT), loudness(OUT))
