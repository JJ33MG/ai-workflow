"""Episode 6, Plitvice Lakes: pizzicato in G major, 4/4 at 112, with a small wooden mallet on top; a run down the scale and thirty-one clacks when the row of tabs falls."""
from band import *
b = 60 / 112; e = b / 2; CH = [(43, [59, 62, 67]), (40, [59, 64, 67]), (48, [60, 64, 67]), (50, [57, 62, 66]), (43, [59, 62, 67]), (47, [59, 62, 66]), (48, [60, 64, 69]), (50, [60, 62, 66])]
MEL = [[79, None, 83, 79, 86, None, 83, None], [79, None, 76, 79, 83, None, None, 81], [79, 76, None, 79, 84, None, 83, None], [81, None, 78, 81, 74, None, None, None], [79, None, 83, 79, 86, None, 91, None], [90, None, 86, 83, 86, None, None, 83], [84, None, 81, 84, 88, None, 86, None], [84, 81, None, 78, 81, None, None, None]]
def mallet(f): n = int(.3 * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * f * t) + .22 * np.sin(2 * np.pi * f * 3.9 * t) * np.exp(-t / .02)) * env(n, .002, .075)
def clack(f): x = noise(.05, 900, 5200); return np.r_[x * env(len(x), .0008, .009), np.zeros(int(.05 * SR))] + .8 * np.r_[mallet(f)[:int(.1 * SR) - 1], np.zeros(len(x) + int(.05 * SR) - int(.1 * SR) + 1)]
quiet += [(at('h2') - .05, at('r1') - .13), (at('r2') - .15, at('n1') - .13), (at('t2') - .1, at('g1') - .13), (at('e1') + 2.2, at('z1') - .18)]
for i in range(int(TOT / b)):
    t = i * b; bar, s = divmod(i, 4); root, ch = CH[bar % 8]
    if not on(t): continue
    if s in (0, 2): put(mus, pluck(hz(root + (7 if s else 0)), .4, .3, i), t, .95); put(mus, kick(), t, .26)
    else: put(mus, sum(pluck(hz(m), .16, .5, k) for k, m in enumerate(ch)), t, .3, -.3)
    if on(t + e): put(mus, sum(pluck(hz(m), .14, .45, k) for k, m in enumerate(ch)), t + e, .16, -.3); put(mus, shaker(), t + e, .16, .35)
    for q in (0, 1):
        m = MEL[bar % 8][s * 2 + q]
        if m and on(t + q * e): put(mus, mallet(hz(m)), t + q * e, .20 if V == 'a' else .27, .2); put(mus, pluck(hz(m - 12), .2, .7, m), t + q * e, .32, .1)
put(mus, sum(pluck(hz(m), .6, .7, m) for m in (43, 55, 62, 67, 71, 79)), TOT - .62, .5)
bed(300, 1800, 0, at('r1') - .14, .035); bed(250, 1200, at('r1') - .1, at('n1') - .14, .045); bed(300, 1800, at('n1') - .1, at('t2') - .1, .03)
t0 = at('h2') + .12; put(fx, pop(480), .35, .3); put(fx, clack(420), 1.35, .5); put(fx, whoosh(.3), t0 - .15, .3)
for i in range(31): put(fx, clack(hz(86 - i)), t0 + .2 + i * .058, .30, -.4 + i * .02)
put(fx, thud(), t0 + 31 * .058 + .25, .8)
r, q = at('r1'), at('r2'); put(fx, whoosh(.35), r - .1, .35); put(fx, thud(), r + .35, .4); put(fx, noise(.16, 1200, 6000) * env(int(.16 * SR), .01, .05)[:len(noise(.16, 1200, 6000))], q - .1, .45); put(fx, thud(), q + .02, .45); put(fx, squawk(), q + .5, .24, .5); put(fx, squawk(), q + .86, .18, .5)
n = at('n2') + .42; put(fx, pop(560), at('n1') + .3, .35); put(fx, tick(1500), n, .9); put(fx, pop(640), n + .04, .45); put(fx, short(ding(784), .3), n + .12, .2)
p = at('p1') - .12; put(fx, whoosh(.6), p, .3); put(fx, pop(560), p + .15, .3); put(fx, pop(640), p + .6, .3); put(fx, bubble(260), p + 1.5, .35, .5); put(fx, bubble(320), p + 1.7, .3, .5)
p = at('p2') - .12; [put(fx, clack(hz(67 + 2 * i)), p + 1.02 + i * .13, .5) for i in range(3)]; put(fx, clack(hz(79)), p + 1.38, .6)
c = at('c1') - .12; put(fx, pop(520), c + .15, .3); put(fx, whoosh(.3), c + 1.03, .35); put(fx, short(ding(988), .3), c + 1.32, .2); put(fx, pop(660), c + 1.36, .3)
s = at('t1') - .12; [put(fx, clack(hz(60 + 3 * i)), s + .3 + i * .42, .6) for i in range(4)]
g = at('t2') - at('t1') + .12 + .95 + s; [put(fx, tick(1200), g - .85 + i * .16, .25) for i in range(5)]; [put(fx, clack(hz(70 - 3 * i)), g + .2 + i * .1, .6) for i in range(4)]
d = at('g1') - .12; put(fx, whoosh(.5), d, .35); put(fx, pop(560), d + .35, .35); [put(fx, short(ding(1318 * 2 ** (i / 12)), .3), d + 1.85 + i * .07, .11) for i in range(5)]
put(fx, thud(), at('e1') + 1.08, .5); ending(); finish()
