"""Episode 8, Loch Ness: a jig in 6/8 (dotted beat 112) in D on a small reed with a hand drum; whenever Florida comes on screen the same tune moves to a lazy plucked ukulele with shakers."""
from band import *
q = 60 / 112 / 3; BAR = 6 * q; FL = [(at('h2'), at('n1') - .12), (at('t1') - .12, at('g1') - .12)]
fl = lambda t: any(a <= t < z for a, z in FL)
CH = [(50, [57, 62, 66]), (50, [57, 62, 66]), (55, [59, 62, 67]), (45, [57, 61, 64]), (50, [57, 62, 66]), (47, [59, 62, 66]), (43, [59, 62, 67]), (45, [57, 61, 64])]
MEL = [[74, 78, 81, 78, 74, 78], [81, None, 78, 81, 83, 81], [79, 78, 76, 79, None, 83], [81, 79, 76, 73, 76, 69], [74, 78, 81, 86, None, 81], [83, 81, 78, 74, 78, 81], [79, 83, 79, 78, 76, 74], [76, 73, 76, 74, None, None]]
def drum(lo=1): x = noise(.12, 90, 700); return x * env(len(x), .001, .03) * .7 + np.r_[kick(), np.zeros(0)][:len(x)] * lo
quiet += [(at('h2') - .12, at('r1') - .12), (at('r2') + .55, at('n1') - .13), (at('p2') + .95, at('t1') - .13), (at('t2') - .12, at('g1') - .13), (at('e1') + 2.2, at('z1') - .18)]
for i in range(int(TOT / BAR) + 1):
    t0 = i * BAR; root, ch = CH[i % 8]
    for s in range(6):
        t = t0 + s * q; m = MEL[i % 8][s]
        if t > TOT - .7 or not on(t): continue
        if fl(t):
            if s in (0, 2, 3, 5): put(mus, sum(pluck(hz(n + 12), .22, .4, k) for k, n in enumerate(ch)), t, .34 if s in (0, 3) else .2, -.2)
            if s in (0, 3): put(mus, pluck(hz(root), .4, .3, s), t, .8)
            put(mus, shaker(), t, .24 if s in (2, 5) else .1, .4)
            if m and s in (0, 2, 3, 5): put(mus, pluck(hz(m), .3, .5, m), t, .5, .2)
        else:
            if s in (0, 3): put(mus, tuba(hz(root), .24), t, .30); put(mus, drum(), t, .6); put(mus, sum(reed(hz(n), .30) for n in ch), t, .10, -.3)
            else: put(mus, drum(.2), t, .24)
            if m: put(mus, reed(hz(m), q * (1.7 if s < 5 and MEL[i % 8][s + 1] is None else .92), 7), t, .26 if V == 'a' else .34, .2); put(mus, pluck(hz(m), .2, .7, m), t, .25, .2)
put(mus, sum(pluck(hz(m), .6, .7, m) for m in (50, 57, 62, 66, 69, 74)), TOT - .62, .5)
bed(200, 900, 0, at('h2') - .05, .06); bed(1800, 5200, at('h2') + .1, at('r1') - .14, .03); bed(700, 2600, at('r2') - .1, at('n1') - .14, .03); bed(1500, 6000, at('n1') - .1, at('n2') - .14, .045); bed(250, 1300, at('n2') - .1, at('t1') - .14, .035); bed(700, 2600, at('t1') - .1, at('g1') - .14, .03); bed(300, 1500, at('g1') - .1, at('e1') - .14, .035)
h = at('h2'); put(fx, whoosh(.8), h - .25, .6); put(fx, squawk(), h + .5, .16, -.5); put(fx, trombone(), h + .62, .16)
r = at('r1') - .12; put(fx, pop(480), r + .05, .35); put(fx, whoosh(.6), r + .3, .3); put(fx, pop(620), r + .88, .45); put(fx, short(ding(784), .3), r + .95, .2)
r = at('r2') - .12; put(fx, splash(.7), r - .05, .3); [put(fx, bubble(f), r + d, .35, .4) for f, d in ((210, .5), (250, .66), (300, .8), (240, 1.1))]; put(fx, tuba(hz(38), .3), r + 1.1, .40); put(fx, tuba(hz(39), .3), r + 1.42, .40); put(fx, tuba(hz(38), .3), r + 1.74, .40)
n = at('n2') - .12; [(put(fx, pop(520 + 70 * i), n + .1 + i * .42, .35), put(fx, tick(1500), n + .5 + i * .42, .4)) for i in range(3)]
p = at('p1') - .12; put(fx, whoosh(.5), p, .35); put(fx, pop(560), p + .25, .35); put(fx, short(ding(988), .3), p + .85, .18)
p = at('p2') - .12; put(fx, splash(.6), p + 1.1, .5, -.5); [put(fx, bubble(f), p + d, .4, -.5) for f, d in ((190, 1.2), (230, 1.35), (170, 2.1), (150, 2.25))]
s = at('t1') - .12; put(fx, splash(.6), s, .3); u = at('t2') - .12; put(fx, shutter(), u + .67, 1.1); put(fx, tuba(hz(38), .3), u + .9, .5); put(fx, snap(), u + 1.12, .9, .4); put(fx, thud(), u + 1.13, .5, .4)
g = at('g1') - .12; put(fx, whoosh(.9), g, .4); put(fx, pop(560), g + .8, .35); [put(fx, short(ding(1174 * 2 ** (i / 12)), .3), at('g2') + .05 + i * .07, .10) for i in range(5)]
put(fx, thud(), at('e1') + 1.08, .5); ending(); finish()
