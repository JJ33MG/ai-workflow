"""Episode 2, Mont-Saint-Michel: a small French waltz in D minor/F, 3/4 at 168; it goes under water when Tom does."""
from band import *
b = 60 / 168; CH = [(38, [62, 65, 69]), (43, [62, 67, 70]), (45, [61, 64, 69]), (38, [62, 65, 69]), (46, [62, 65, 70]), (41, [60, 65, 69]), (45, [61, 64, 67]), (38, [62, 65, 69])]
MEL = [(74, 2), (77, 1), (79, 2), (77, 1), (76, 1), (73, 1), (76, 1), (74, 3), (77, 2), (82, 1), (81, 2), (77, 1), (76, 1), (79, 1), (73, 1), (74, 3)]
quiet += [(at('h2') - .1, at('n1') - .1), (at('r2') - .12, at('d1') - .16), (at('d3') - .16, at('e1') - .1), (at('e1') + 2.2, at('z1') - .18)]
for i in range(int(TOT / b)):
    t = i * b; bar, s = divmod(i, 3); root, ch = CH[bar % 8]
    if not on(t): continue
    if s == 0: put(mus, pluck(hz(root), .6, .3), t, .95); put(mus, kick(), t, .3)
    else: put(mus, sum(pluck(hz(m), .3, .5, k) for k, m in enumerate(ch)), t, .26, -.25); put(mus, shaker(), t, .12, .3)
t = 0; i = 0
while t < TOT - .3:
    m, d = MEL[i % 16]
    if on(t) and t > 1.6 * 0: put(mus, reed(hz(m), d * b * .92), t, .34 if V == 'a' else .42, .2)
    t += d * b; i += 1
put(mus, sum(pluck(hz(m), .58, .6, k) for k, m in enumerate((38, 62, 65, 69, 74))), TOT - .62, .5)
h = at('h2'); [put(fx, pop(330 + 26 * i), .04 + i * .08, .2, (-1) ** i * .4) for i in range(6)]
put(fx, whoosh(.6), h - .3, .5); put(fx, splash(1.4), h + .1, .6); put(fx, honk(.09, 740), h + 1.35, .3, .4); put(fx, honk(.12, 640), h + 1.5, .3, .4); bed(250, 1600, h - .1, at('n1') - .12, .10)
put(fx, pop(640), at('n1') + .3, .35); bed(200, 900, at('n1') - .1, at('p1') - .1, .03); put(fx, whoosh(.35), at('p1') - .1, .4); [put(fx, tick(), at('p1') + a, .5) for a in (.35, 1.05, 1.9)]
put(fx, whoosh(.6), at('g1') - .1, .4); put(fx, pop(560), at('g2') - .02, .4); [put(fx, ding(1318 * 2 ** (i / 12)), at('g2') + .12 + i * .07, .10) for i in range(5)]
r, q = at('r1'), at('r2'); [put(fx, tick(700 + 60 * i), r + .2 + i * .52, .5) for i in range(4)]; put(fx, noise(.35, 900, 2800) * env(int(.35 * SR), .03, .1), q - .1, .25); put(fx, thud(), q + .1, .4); put(fx, honk(.16), q + .62, .22, .5)
put(fx, whoosh(.35), at('d1') - .1, .3); put(fx, pop(560), at('d1') + .95, .3); bed(250, 1500, at('d1'), at('e1') - .14, .055); put(fx, whoosh(1.2), at('d2') + .9, .25)
put(fx, whoosh(.3), at('t1') - .2, .3); put(fx, pop(660), at('t1'), .4); put(fx, splash(.7), at('d3') - .1, .4); put(fx, squawk(), at('d3') + .45, .30, .4); [put(fx, bubble(260 + 60 * i), at('d3') + .2 + i * .13, .25, -.3) for i in range(3)]
put(fx, thud(), at('e1') + 1.08, .5); [put(fx, bubble(420 + 70 * i), at('e1') + 1.2 + i * .12, .22) for i in range(3)]; ending(); finish()
