"""Episode 5, the Dolomites by campervan: a slow western in E minor, 4/4 at 92, on twangy plucks with a whistled tune; the beam, the tyres and the reversing van play without a band."""
from band import *
b = 60 / 92; e = b / 2; CH = [(40, [52, 55, 59]), (40, [52, 55, 59]), (36, [52, 55, 60]), (38, [50, 54, 57]), (40, [52, 55, 59]), (43, [55, 59, 62]), (36, [52, 55, 60]), (35, [51, 54, 59])]
MEL = [[(0, 71, 1.5), (1.5, 76, .5), (2, 74, 2)], [(0, 71, 1), (1, 67, 1), (2, 64, 2)], [(0, 72, 1.5), (1.5, 76, .5), (2, 79, 2)], [(0, 78, 1), (1, 74, 1), (2, 69, 2)], [(0, 71, 1.5), (1.5, 76, .5), (2, 79, 2)], [(0, 74, 1), (1, 71, 1), (2, 67, 2)], [(0, 72, 1), (1, 71, 1), (2, 67, 2)], [(0, 66, 1), (1, 63, 1), (2, 71, 2)]]
quiet += [(at('h2') - .05, at('n1') - .13), (at('t1') - .1, at('k1') - .13), (at('b2') - .1, at('e1') - .13), (at('e1') + 2.2, at('z1') - .18)]
def whistle(f, d):                                                      # an airy whistle that bends up into the note, short enough to never beep
    n = int(d * SR); t = np.arange(n) / SR; q = f * (1 - .05 * np.exp(-t / .04)) * (1 + .009 * np.sin(2 * np.pi * 5.6 * t) * np.minimum(1, t / .2)); x = np.sin(2 * np.pi * np.cumsum(q) / SR) + .12 * np.sin(4 * np.pi * np.cumsum(q) / SR)
    return (x * (.85 + .15 * np.sin(2 * np.pi * 5.6 * t)) + .10 * noise(d + .01, f * .8, f * 2)[:n]) * np.minimum(1, t / .035) * np.exp(-t / .5) * np.minimum(1, (d - t) / .06)
for i in range(int(TOT / b)):
    t = i * b; bar, s = divmod(i, 4); root, ch = CH[bar % 8]
    if not on(t): continue
    if s in (0, 2): put(mus, pluck(hz(root + (7 if s else 0)), .7, .4, i), t, .9); put(mus, kick(), t, .3)
    else: put(mus, sum(pluck(hz(m + 12), .3, .75, k) for k, m in enumerate(ch)), t, .3, -.3); put(mus, snap(), t, .18)
    for q, g in ((0, .16), (.5, .10), (.75, .12)): put(mus, shaker(), t + q * b, g, .35)       # a trot
    if on(t + e): put(mus, pluck(hz(ch[s % 3] + 12), .35, .9, s), t + e, .34, .25)
    for w, m, d in MEL[bar % 8]:
        if int(w) == s and on(t + (w - s) * b): put(mus, whistle(hz(m + 12), min(.55, d * b * .8)), t + (w - s) * b, .20 if V == 'a' else .30, .1)
put(mus, sum(pluck(hz(m), .6, .75, m) for m in (40, 52, 59, 64, 67, 71)), TOT - .62, .5)
def engine(a, z, g, f0=44): n = int((z - a) * SR); q = np.arange(n) / SR; x = sum(np.sin(2 * np.pi * f * q + .8 * np.sin(2 * np.pi * 11 * q)) * w for f, w in ((f0, 1), (f0 * 1.5, .7), (f0 * 2, .5), (f0 * 3.3, .3))) * (.75 + .25 * np.sign(np.sin(2 * np.pi * 11 * q))); x += noise(z - a + .01, 90, 800)[:n] * .3; k = int(.08 * SR); x[:k] *= np.linspace(0, 1, k); x[-k:] *= np.linspace(1, 0, k); put(fx, x, a, g)
def hiss(a, z, g): x = noise(z - a, 2500, 9500); k = np.linspace(0, 1, len(x)); put(fx, x * np.minimum(1, k * 12) * (1 - k) ** .7, a, g)
h = at('h2') + .46; engine(0, h, .10); put(fx, pop(500), .05, .3); put(fx, whoosh(.3), h - .5, .5); put(fx, thud(), h - .02, 1.1); put(fx, snap(), h, .8); [put(fx, tuba(82 * 2 ** (-i / 12), .16), h + .12 + i * .13, .16 * (1 - i * .16)) for i in range(5)]
r, r2 = at('r1'), at('r2'); hiss(r + .35, r2 + .15, .30); put(fx, pop(330), r + .3, .3); put(fx, short(ding(523), .3), r2 + .05, .2); put(fx, pop(700), r2 + .32, .45); put(fx, whistle(1950, .16), r2 + .75, .28, -.5); put(fx, whistle(1950, .2), r2 + 1.0, .28, -.5)
n = at('n1') - .12; put(fx, whoosh(.35), n, .35); put(fx, tick(1500), n + 1.62, .9); put(fx, pop(620), n + 1.66, .4); put(fx, short(ding(784), .35), n + 2.2, .2)
n = at('n2') - .12; [put(fx, thud(), n + .2 + i * .3, .45) for i in range(3)]; [put(fx, tick(1900 + 200 * i), n + 1.5 + i * .16, .5) for i in range(3)]
d = at('d1') - .12; put(fx, whoosh(.8), d, .35); bed(400, 1800, d, at('d2') - .12, .035); put(fx, pop(600), d + .55, .35); d = at('d2') - .12; engine(d, at('t1') - .1, .06); put(fx, pop(600), d + .3, .35)
t = at('t1') - .1; engine(t, at('k1') - .14, .11, 62); [put(fx, short(ding(988), .12), t + .3 + i * .42, .16, .3) for i in range(5)]; put(fx, whistle(1950, .16), t + .95, .28, -.5); put(fx, whistle(1850, .18), t + 1.3, .28, .5)
k = at('k1') - .12; put(fx, whoosh(.3), k, .3); put(fx, thud(), k + .2, .4); put(fx, pop(640), k + 1.4, .35)
bed(200, 900, at('b1') - .1, at('b2') - .14, .03); s = at('b2') - .1
def snore(a, g): x = noise(.55, 90, 520); q = np.arange(len(x)) / SR; put(fx, x * (.55 + .45 * np.sign(np.sin(2 * np.pi * 27 * q))) * np.sin(np.pi * q / .55) ** 1.5, a, g)
snore(s + .12, .3); snore(s + 1.4, .45)
put(fx, thud(), at('e1') + 1.08, .5); ending(); finish()
