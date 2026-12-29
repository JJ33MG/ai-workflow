"""Episode 3, Neuschwanstein: a quick Bavarian march, oompah in F, 2/4 at 126; stops dead at the toilets."""
from band import *
b = 60 / 126; CH = [(41, 48, [60, 65, 69]), (41, 48, [60, 65, 69]), (48, 43, [60, 64, 70]), (41, 48, [60, 65, 69]), (46, 41, [62, 65, 70]), (41, 48, [60, 65, 69]), (43, 48, [60, 64, 70]), (41, 36, [60, 65, 69])]
MEL = [[72, 77, 81, 77], [72, 77, 81, None], [82, 79, 76, 79], [81, 77, 72, None], [74, 77, 82, 77], [81, 84, 81, 77], [79, 76, 72, 76], [77, 72, 77, None]]
quiet += [(at('h2') + .8, at('r1') - .1), (at('r2') - .12, at('n1') - .12), (at('g1') - .12, at('w1') - .12), (at('w1') + .9, at('s1') - .12), (at('s2') - .1, at('e1') - .12), (at('e1') + 2.2, at('z1') - .18)]
for i in range(int(TOT / b)):
    t = i * b; bar, s = divmod(i, 2); r1, r2, ch = CH[bar % 8]
    if not on(t): continue
    put(mus, tuba(hz(r2 if s else r1), .32), t, .62); put(mus, kick(), t, .3)
    put(mus, sum(reed(hz(m), .13) for m in ch), t + b / 2, .16, -.3); put(mus, snap(), t + b / 2, .10, .3)
    for q in range(2):
        m = MEL[bar % 8][s * 2 + q]
        if m and on(t + q * b / 2): put(mus, reed(hz(m), b * .42), t + q * b / 2, .26 if V == 'a' else .36, .2)
a = at('g1') - .1                                                     # the forest: slow harp-like plucks and falling water
for i in range(int((at('w1') - .2 - a) / .3)): put(mus, pluck(hz([53, 60, 65, 69, 72, 77, 72, 69][i % 8]), .9, .4, i), a + i * .3, .5, (-1) ** i * .3)
put(mus, sum(tuba(hz(m), .5) for m in (41, 48)) + sum(reed(hz(m), .5) for m in (60, 65, 69)), TOT - .6, .3)
h = at('h2'); put(fx, noise(2, 200, 900) * np.linspace(1, 0, 2 * SR), 0, .05); put(fx, honk(.5, 349), .02, .12); [put(fx, pop(330 + 40 * i), h + .1 + i * .07, .3) for i in range(5)]; put(fx, trombone(), h + 1.0, .30)
r = at('r2'); bed(300, 1400, at('r1') - .1, at('n1') - .2, .035); put(fx, whoosh(.42), r - .12, .7); put(fx, thud(), r + .3, .45); put(fx, ding(523), r + .78, .3)
put(fx, whoosh(.35), at('n1') - .1, .35); put(fx, ding(784), at('n1') + .95, .22); put(fx, pop(560), at('n2') - .02, .4); put(fx, tick(), at('n2') + .72, .7)
put(fx, whoosh(.35), at('o1') - .1, .3); [put(fx, thud(), at('o1') + .1 + i * .17, .35) for i in range(2)]; put(fx, pop(620), at('o1') + .8, .35)
g = at('g1'); bed(500, 6000, g - .1, at('w1') - .14, .075); put(fx, pop(560), g + 1.75, .4); put(fx, pop(640), at('g2'), .35); [put(fx, ding(1318 * 2 ** (i / 12)), at('g2') + .12 + i * .07, .10) for i in range(5)]
w = at('w1'); bed(1200, 7000, w - .1, w + .9, .05); x = noise(1.45, 300, 3500); put(fx, x * np.minimum(1, np.arange(len(x)) / 4000) * np.minimum(1, (len(x) - np.arange(len(x))) / 3000), w + .95, .30); put(fx, tick(900), w + .92, .6)
put(fx, whoosh(.35), at('s1') - .1, .35); [put(fx, tick(1500 + 150 * i), at('s1') + .55 + i * .3, .5) for i in range(3)]
s = at('s2'); bed(150, 700, s - .1, at('e1') - .14, .06); [put(fx, tick(4100) * .5, s + .1 + i * .09, .18) for i in range(3)]; [put(fx, tick(4100) * .5, s + 1.3 + i * .09, .18) for i in range(3)]; put(fx, thud(), s + 1.12, .45)
put(fx, thud(), at('e1') + 1.08, .5); ending(); finish()
