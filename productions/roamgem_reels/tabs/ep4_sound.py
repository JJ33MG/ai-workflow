"""Episode 4, the Amalfi Coast: a tarantella in A minor, 6/8 at 138, on plucks and tremolo mandolin; Tom's scenes have an idling engine and no band."""
from band import *
b = 60 / 138; e = b / 3; CH = [(45, [57, 60, 64]), (45, [57, 60, 64]), (40, [56, 59, 64]), (45, [57, 60, 64]), (50, [57, 62, 65]), (45, [57, 60, 64]), (40, [56, 59, 62]), (45, [57, 60, 64])]
MEL = [[76, 77, 76, 74, 72, 71], [72, 74, 72, 71, 69, None], [71, 72, 74, 76, 74, 71], [72, None, 69, 69, None, None], [77, 79, 77, 76, 74, 72], [76, 77, 76, 74, 72, 69], [71, 74, 76, 80, 76, 74], [81, None, 76, 69, None, None]]
quiet += [(at('h2') - .1, at('n1') - .13), (at('t2') - .1, at('g1') - .13), (at('d2') + .1, at('e1') - .1), (at('e1') + 2.2, at('z1') - .18)]
for i in range(int(TOT / b)):
    t = i * b; bar, s = divmod(i, 2); root, ch = CH[bar % 8]
    if not on(t): continue
    put(mus, pluck(hz(root + (7 if s else 0)), .5, .35, i), t, .95); put(mus, kick(), t, .28)
    for q in (1, 2): put(mus, sum(pluck(hz(m), .22, .55, k) for k, m in enumerate(ch)), t + q * e, .24, -.3); put(mus, shaker(), t + q * e, .16, .35)
    for q in range(3):
        m = MEL[bar % 8][s * 3 + q]
        if m and on(t + q * e): put(mus, pluck(hz(m), .34, .85, m), t + q * e, .62 if V == 'a' else .8, .2)
    if s == 0 and bar % 2 == 1 and on(t + b): put(mus, mando(hz(ch[2] + 12), b * 1.6), t, .22, .35)
put(mus, sum(pluck(hz(m), .6, .7, m) for m in (45, 57, 64, 69, 73, 76)), TOT - .62, .5)
def engine(a, z, g): n = int((z - a) * SR); q = np.arange(n) / SR; x = sum(np.sin(2 * np.pi * f * q + .8 * np.sin(2 * np.pi * 12.5 * q)) * w for f, w in ((50, 1), (75, .7), (100, .5), (163, .3))) * (.75 + .25 * np.sign(np.sin(2 * np.pi * 12.5 * q))); x += noise(z - a + .01, 100, 900)[:n] * .3; k = int(.08 * SR); x[:k] *= np.linspace(0, 1, k); x[-k:] *= np.linspace(1, 0, k); put(fx, x, a, g)
engine(0, at('r1') - .12, .10); [put(fx, tick(1500 if i % 2 else 1900), .2 + i * .125, .45) for i in range(16)]; put(fx, ding(880), 2.25, .2); put(fx, honk(.13, 440), at('h2') + 1.05, .16, .6); put(fx, honk(.3, 440), at('h2') + 1.24, .16, .6)
r = at('r1'); engine(r - .1, at('n1') - .14, .07); put(fx, whoosh(.6), r - .05, .6); put(fx, honk(.42, 233), r + 1.36, .5); put(fx, noise(.5, 2500, 9000) * env(int(.5 * SR), .01, .12)[:len(noise(.5, 2500, 9000))], r + 1.0, .25)
put(fx, whoosh(.35), at('n1') - .1, .35); [put(fx, tick(1500 + 150 * i), at('n1') + .45 + i * .28, .5) for i in range(3)]
for k in ('p1', 'p2', 'd1'): put(fx, short(ding(784)), at(k) - .02, .22); put(fx, pop(600), at(k) + .15, .3)
bed(300, 1500, at('p1') - .1, at('t1') - .14, .03); bed(250, 1300, at('d1') - .1, at('d2') - .14, .045); bed(250, 1300, at('g1') - .1, at('d1') - .14, .035)
put(fx, whoosh(.35), at('t1') - .1, .3); put(fx, pop(330), at('t1') + .42, .45)
s = at('t2'); engine(s - .02, s + .86, .14); put(fx, whoosh(.4), s, .3); put(fx, shutter(), s + .84, 1.0); put(fx, thud(), s + 1.28, .8); put(fx, trombone()[:int(.9 * SR)] * .9, s + 1.3, .14)
g = at('g1') + (end('g1') - at('g1')) * .72; put(fx, pop(560), at('g1') + .8, .35); [put(fx, ding(1318 * 2 ** (i / 12)), g + .12 + i * .07, .10) for i in range(5)]
put(fx, short(ding(1568), .3), at('d1') + 1.4, .16)
d = at('d2'); engine(d - .1, at('d3') + .2, .10); [put(fx, thud(), d + .33 + i * .449, .3) for i in range(5)]; put(fx, honk(.1, 523), d + .4, .25); put(fx, honk(.14, 523), d + .56, .25); x = at('d3'); put(fx, whoosh(.4), x - .1, .6); put(fx, thud(), x + .12, .6); [put(fx, tick(4100) * .5, x + .75 + i * .09, .18) for i in range(3)]
put(fx, thud(), at('e1') + 1.08, .5); ending(); finish()
