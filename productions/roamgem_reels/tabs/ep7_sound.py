"""Episode 7, Dubrovnik: two mandolins and a plucked bass in A minor turning to C major, counted 3 + 3 + 2 at 168 eighths a bar pair; a rubber stamp for a drum at the border."""
from band import *
e = 60 / 236; BAR = 8 * e; G7 = [0, 3, 6]
CH = [(45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (43, [55, 59, 62]), (45, [57, 60, 64]), (50, [57, 62, 65]), (52, [56, 59, 64]), (45, [57, 60, 64])]
MEL = [[(0, 76, 3), (3, 74, 3), (6, 72, 2)], [(0, 72, 3), (3, 69, 3), (6, 72, 2)], [(0, 79, 3), (3, 76, 3), (6, 72, 2)], [(0, 74, 6), (6, 71, 2)], [(0, 72, 3), (3, 76, 3), (6, 81, 2)], [(0, 81, 3), (3, 77, 3), (6, 74, 2)], [(0, 76, 3), (3, 74, 3), (6, 71, 2)], [(0, 69, 8)]]
def stamp(): x = noise(.07, 200, 2600); return (np.r_[x * env(len(x), .0008, .014), np.zeros(int(.2 * SR))][:int(.25 * SR)] + thud()[:int(.25 * SR)] * .9) * (1 if V == 'a' else .5)
quiet += [(at('h2') - .1, at('r1') - .13), (at('r2') - .12, at('n1') - .13), (at('t1') - .13, at('p2') - .13), (at('t3') - .25, at('e1') - .12), (at('e1') + 2.2, at('z1') - .18)]
for i in range(int(TOT / BAR) + 1):
    t0 = i * BAR; root, ch = CH[i % 8]
    for s in range(8):
        t = t0 + s * e
        if t > TOT - .7 or not on(t): continue
        if s in G7: put(mus, pluck(hz(root + (0 if s != 3 else 7)), .45, .35, s), t, .95); put(mus, sum(pluck(hz(m), .3, .6, k) for k, m in enumerate(ch)), t, .30, -.35)
        else: put(mus, sum(pluck(hz(m), .1, .5, k) for k, m in enumerate(ch)), t, .15, -.35)
        put(mus, shaker(), t, .20 if s in G7 else .08, .4)
        if s == 0: put(mus, kick(), t, .4)
    for s, m, n in MEL[i % 8]:
        t = t0 + s * e
        if on(t) and t < TOT - .7: x = mando(hz(m), min(n * e, .55), 13); put(mus, x * np.minimum(1, (len(x) - np.arange(len(x))) / 2400), t, .30 if V == 'a' else .40, .25); put(mus, pluck(hz(m - 12), .3, .7, m), t, .22, .1)
put(mus, sum(pluck(hz(m), .6, .7, m) for m in (45, 57, 60, 64, 69, 76)), TOT - .62, .5)
bed(250, 1300, 0, at('r2') - .14, .035); bed(150, 700, at('r2') - .1, at('n1') - .14, .035); bed(300, 1700, at('n1') - .1, at('t1') - .14, .045); bed(150, 600, at('t1') - .1, at('p2') - .14, .035); bed(300, 1600, at('p2') - .1, at('e1') - .14, .03)
put(fx, whoosh(.7), 1.45, .5); put(fx, stamp(), at('h2') + .02, 1.0)
put(fx, whoosh(.4), at('r1') - .2, .4); [put(fx, tick(700), at('r1') + .1 + i * .26, .25) for i in range(7)]
r = at('r2'); put(fx, honk(.14, 330), r + .1, .22); put(fx, whoosh(.25), r + 1.7, .4); put(fx, pop(560), r + 1.78, .4); put(fx, stamp(), r + 1.72 + .62, 1.35)
n = at('n1') - .12; put(fx, whoosh(.8), n, .5); [put(fx, whoosh(.22), n + .55 + i * .5, .16, .6 - .5 * i) for i in range(4)]; put(fx, pop(560), at('n2') - .05, .35); put(fx, short(ding(784), .3), at('n2') + .85, .2); put(fx, pop(660), at('n2') + 1.08, .35)
p = at('p1') - .12; put(fx, pop(560), p + .25, .35); put(fx, short(ding(988), .3), p + .8, .18)
q = at('t1') - .12; [put(fx, stamp(), q + h, g) for h, g in ((.35, .45), (.8, .5), (1.25, .55), (1.62, .9 if V == "b" else .55))]
d = at('p2') - .12; put(fx, whoosh(.4), d - .05, .4); put(fx, pop(560), d + .18, .3); [put(fx, tick(500), d + .1 + i * .45, .3) for i in range(4)]; put(fx, squawk(), d + 1.0, .14, .5); put(fx, whoosh(.9), d + 1.5, .4); put(fx, pop(640), d + 1.75, .3)
g = at('g1') - .12; put(fx, whoosh(.5), g, .35); put(fx, pop(560), g + .3, .35); [put(fx, short(ding(1174 * 2 ** (i / 12)), .3), g + 1.75 + i * .07, .11) for i in range(5)]
put(fx, whoosh(.45, False), at('t3') - .28, .7); [put(fx, honk(.2, f), at('t3') + h, .16, pn) for f, h, pn in ((330, .95, -.5), (294, 1.12, .5))]
put(fx, thud(), at('e1') + 1.08, .5); ending(); finish()
