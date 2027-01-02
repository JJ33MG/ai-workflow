"""Episode 11, the duck at Krka: a light calypso (4/4 at 108) in C on marimba-like plucks and a hand drum; the tab and the chase run on bass and shaker only. The duck squeaks. Water everywhere: falls near Krka, slow waves at Split."""
from band import *
b = 60 / 108
CH = [(48, [60, 64, 67]), (48, [60, 64, 67]), (53, [60, 65, 69]), (55, [59, 62, 67])]
ME = [[(0, 76, .5), (.5, 79, .5), (1.5, 76, .5), (2, 72, 1)], [(.5, 74, .5), (1, 76, .5), (2, 79, 1), (3, 76, .5)], [(0, 81, .5), (.5, 77, .5), (1.5, 81, .5), (2, 84, 1)], [(.5, 83, .5), (1, 79, .5), (2, 74, 1), (3, 71, .5)]]
quiet += [(at('h2') - .12, at('r1') - .12), (at('r2') + .9, at('n1') - .13), (at('b2') - .1, at('e1') - .13), (at('e1') + 2.2, at('z1') - .18)]
thin = [(at('r1') - .12, at('r2')), (at('t1') - .1, at('b1') - .12)]
def squeak(f=900, d=.16): n = int(d * SR); k = np.linspace(0, 1, n); return np.sin(2 * np.pi * np.cumsum(f * (1 + .5 * np.sin(np.pi * k))) / SR) * np.sin(np.pi * k) ** .5
for i in range(int(TOT / (4 * b)) + 1):
    root, ch = CH[i % 4]
    for s in range(8):
        t = (i * 4 + s / 2) * b
        if t > TOT - .7 or not on(t): continue
        sm = any(a <= t < z for a, z in thin)
        if s in (0, 3, 6): put(mus, pluck(hz(root - 12 + (7 if s == 6 else 0)), .6, .4, i + s), t, .95); put(mus, kick(), t, .3 if s else .42)
        put(mus, shaker(), t, .22 if s % 2 else .12, .4)
        if not sm and s in (1, 4, 7): put(mus, sum(pluck(hz(n), .22, .6, k) for k, n in enumerate(ch)), t, .30, -.35)
        if not sm:
            for w, m, d in ME[i % 4]:
                if w * 2 == s: put(mus, pluck(hz(m), .32, .9, m), t, .62 if V == 'a' else .8, .2); put(mus, pluck(hz(m + 12), .16, .9, m + 1), t, .16, .2)
put(mus, sum(pluck(hz(m), .6, .7, m) for m in (48, 55, 60, 64, 67, 72)), TOT - .62, .5)
for a, z in ((0, at('r1') - .14), (at('r2') - .1, at('s1') - .14)): bed(700, 5200, a, z, .05)
bed(250, 1600, at('d1') - .1, at('t1') - .12, .045); bed(600, 3600, at('t1') - .1, at('b1') - .14, .06); bed(200, 1300, at('b1') - .1, at('e1') - .14, .05)
put(fx, squeak(), .25, .3); put(fx, squeak(1050), .75, .25)
h = at('h2') - .1; put(fx, whoosh(.3), h, .4); put(fx, thud(), h + .26, 1.3); put(fx, snap(), h + .3, .6); put(fx, squeak(700, .5), h + .62, .3)
r = at('r1') - .12; put(fx, whoosh(.35), r, .35); put(fx, thud(), r + 1.42, .9); put(fx, tick(1400), r + 1.44, .5)
r = at('r2') - .12; put(fx, squeak(980), r + .3, .3); put(fx, squeak(1150), r + 1.5, .3); put(fx, trombone(), r + 1.2, .1)
n = at('n1') - .12; put(fx, whoosh(.4), n, .4); put(fx, pop(560), n + .35, .3); m = at('n2'); put(fx, whoosh(.3), m - .1, .35); put(fx, tick(1600), m + .95, .6)
n = at('n3') - .12; [put(fx, squeak(820 + 90 * i, .12), n + .25 + .25 * i + .22, .2, -.5 + .25 * i) for i in range(5)]; put(fx, pop(600), n + 1.5, .4)
s = at('s1') - .12; [put(fx, pop(430 + 90 * i), s + .2 + i * .3, .4) for i in range(3)]; put(fx, short(ding(784), .3), s + 1.1, .2)
d = at('d1') - .12; put(fx, whoosh(.5), d, .35); put(fx, pop(600), d + 1.05, .35); put(fx, tick(1600), d + 1.6, .6)
t = at('t1') - .1; [put(fx, squeak(900 + 60 * (i % 2), .11), t + .2 + i * .42, .2, .4) for i in range(5)]; put(fx, whoosh(.7), t + .5, .25)
s = at('b2') - .1; put(fx, squeak(760, .22), s + .25, .4, .4); put(fx, squeak(1000, .2), s + .9, .3, .4)
put(fx, thud(), at('e1') + 1.08, .5); ending(); finish()
