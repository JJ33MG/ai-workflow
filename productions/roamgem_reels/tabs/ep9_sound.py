"""Episode 9, Zermatt: a brass oompah in B flat, 2/4 at 118, whose off-beats are the wheels of a mountain train; a horn-like reed carries the tune. The sign, the falling car and the dark garage play without a band."""
from band import *
b = 60 / 118; CH = [(46, [58, 62, 65]), (46, [58, 62, 65]), (53, [57, 60, 63]), (53, [57, 60, 63]), (53, [57, 60, 63]), (53, [57, 60, 63]), (46, [58, 62, 65]), (46, [58, 62, 65]), (51, [58, 63, 67]), (51, [58, 63, 67]), (46, [58, 62, 65]), (55, [58, 62, 67]), (48, [55, 58, 63]), (53, [57, 60, 63]), (46, [58, 62, 65]), (53, [57, 60, 63])]
MEL = [[70, 74, 77, None], [77, 74, 70, 74], [75, 72, 69, None], [72, 75, 77, 75], [72, 75, 79, None], [77, 75, 72, 69], [74, 77, 74, 70], [70, None, 65, None], [75, 79, 82, None], [82, 79, 75, 79], [77, 74, 70, None], [74, 79, 77, 74], [75, 72, 75, 79], [77, 75, 72, 69], [70, 74, 70, None], [65, None, 69, None]]
quiet += [(at('h2') - .1, at('r1') - .13), (at('r3') - .05, at('n1') - .13), (at('b2') - .1, at('e1') - .13), (at('e1') + 2.2, at('z1') - .18)]
def clack(): x = noise(.05, 700, 3800); return x * env(len(x), .001, .010)
for i in range(int(TOT / (2 * b)) + 1):
    t0 = i * 2 * b; root, ch = CH[i % 16]
    for s in range(4):
        t = t0 + s * b / 2; m = MEL[i % 16][s]
        if t > TOT - .7 or not on(t): continue
        if s % 2 == 0: put(mus, tuba(hz(root - (5 if s == 2 else 0)), .26), t, .42); put(mus, kick(), t, .35)
        else: put(mus, sum(reed(hz(n), .13) for n in ch), t, .15, -.3); put(mus, snap(), t, .14)
        put(mus, clack(), t, .20, .4); put(mus, clack(), t + .085, .13, .4)
        if m: d = b * (1.0 if s < 3 and MEL[i % 16][s + 1] is None else .46); put(mus, reed(hz(m), d, 5), t, .30 if V == 'a' else .38, .15); put(mus, tuba(hz(m), d), t, .14, .15)
put(mus, sum(reed(hz(m), .5) for m in (46, 58, 62, 65, 70)), TOT - .6, .3)
def engine(a, z, g, f0=70): n = int((z - a) * SR); q = np.arange(n) / SR; x = sum(np.sin(2 * np.pi * f * q + .8 * np.sin(2 * np.pi * 13 * q)) * w for f, w in ((f0, 1), (f0 * 1.5, .7), (f0 * 2, .5))) + noise(z - a + .01, 90, 900)[:n] * .4; k = int(.08 * SR); x[:k] *= np.linspace(0, 1, k); x[-k:] *= np.linspace(1, 0, k); put(fx, x, a, g)
def skid(d=.34): x = noise(d, 1400, 3600); n = len(x); return x * np.sin(np.pi * np.linspace(0, 1, n)) ** .7
h = at('h2'); engine(0, h - .05, .09); put(fx, skid(), h - .1, .5); put(fx, whoosh(.3), h - .2, .4, .4); put(fx, thud(), h + .1, .9, .4); [put(fx, tuba(98 * 2 ** (-i / 12), .16), h + .3 + i * .13, .16 * (1 - i * .16)) for i in range(4)]
r = at('r1') - .12; engine(r, r + .95, .06); put(fx, pop(520), r + .58, .35); put(fx, pop(640), r + 1.22, .35); put(fx, tick(1500), r + 1.95, .6)
r = at('r2') - .12; r3 = at('r3'); put(fx, whoosh(.5), r, .5); put(fx, whoosh(.5), r + .5, .35); put(fx, thud(), r + 1.1, .5); put(fx, honk(.3, 330), r3 + .0, .24); put(fx, whoosh(.9), r3 + .2, .55, .5); put(fx, thud(), r3 + .78, 1.2); put(fx, snap(), r3 + .8, .8); [put(fx, tuba(f, .15), r3 + .98 + i * .15, .14) for i, f in enumerate((92, 82))]
n = at('n1') - .12; put(fx, whoosh(.35), n + .1, .35); put(fx, pop(560), n + .24, .3); m = at('n2'); put(fx, tick(1700), m + .05, .6); put(fx, tick(1900), m + 1.1, .6); put(fx, short(ding(784), .3), m + 1.3, .2)
d = at('d1') - .12; x = at('d2') - .12; bed(500, 5200, d, x, .09); put(fx, pop(600), d + .8, .35); [put(fx, pop(500 + 80 * i), x + .15 + i * .28, .35) for i in range(3)]; [put(fx, tick(1700 + 150 * i), x + 1.12 + i * .15, .5) for i in range(3)]
t = at('t1') - .12; bed(120, 700, t, at('b1') - .14, .07); put(fx, honk(.18, 440), t + 1.3, .16); put(fx, honk(.18, 440), t + 1.58, .16)
bed(300, 1500, at('b1') - .1, at('b2') - .13, .03)
s = at('b2') - .1; bed(90, 260, s, at('e1') - .14, .03); put(fx, thud(), s + .02, .4); put(fx, tick(1100), s + 1.55, 1.1); put(fx, thud(), s + 1.56, .35); [put(fx, tick(2600), s + 1.95 + i * .2, .18) for i in range(2)]
put(fx, thud(), at('e1') + 1.08, .5); ending(); finish()
