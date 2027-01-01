"""Episode 10, the Stelvio in April: a slow waltz (3/4 at 126) in A minor on plucks with small sleigh bells for the snow; on Nina's side the same waltz turns to G major on a tremolo mandolin. The avalanche, the scraper and the snowman play without a band."""
from band import *
b = 60 / 126; NI = [(at('n1') - .12, at('t1') - .1), (at('b1') - .12, at('b2') - .1), (at('e1') - .12, TOT)]
ni = lambda t: any(a <= t < z for a, z in NI)
CM = [(45, [57, 60, 64]), (45, [57, 60, 64]), (50, [57, 62, 65]), (45, [57, 60, 64]), (41, [57, 60, 65]), (43, [55, 59, 62]), (40, [56, 59, 64]), (40, [56, 59, 64])]
CG = [(43, [55, 59, 62]), (47, [55, 59, 62]), (48, [55, 60, 64]), (43, [55, 59, 62]), (45, [57, 60, 64]), (50, [57, 60, 66]), (43, [55, 59, 62]), (50, [57, 60, 66])]
MM = [[(0, 76, 2), (2, 72, 1)], [(0, 69, 2), (2, 71, 1)], [(0, 74, 1), (1, 77, 1), (2, 74, 1)], [(0, 72, 2), (2, 69, 1)], [(0, 77, 2), (2, 72, 1)], [(0, 74, 2), (2, 71, 1)], [(0, 68, 1), (1, 71, 1), (2, 74, 1)], [(0, 71, 2)]]
MG = [[(0, 74, 2), (2, 71, 1)], [(0, 79, 2), (2, 74, 1)], [(0, 76, 1), (1, 79, 1), (2, 84, 1)], [(0, 83, 2), (2, 79, 1)], [(0, 81, 2), (2, 76, 1)], [(0, 78, 1), (1, 76, 1), (2, 74, 1)], [(0, 74, 2), (2, 71, 1)], [(0, 72, 2)]]
quiet += [(at('h2') - .12, at('r1') - .12), (at('r2') + .3, at('n1') - .13), (at('t1') - .1, at('b1') - .13), (at('b2') - .1, at('e1') - .13), (at('e1') + 2.2, at('z1') - .18)]
def bells(): x = noise(.16, 6000, 13500); return x * env(len(x), .002, .035)
for i in range(int(TOT / (3 * b)) + 1):
    for s in range(3):
        t = (i * 3 + s) * b; N2 = ni(t); root, ch = (CG if N2 else CM)[i % 8]
        if t > TOT - .7 or not on(t): continue
        if s == 0: put(mus, pluck(hz(root), .7, .35, i), t, .95); put(mus, kick(), t, .3)
        else: put(mus, sum(pluck(hz(n), .3, .6, k) for k, n in enumerate(ch)), t, .30, -.3)
        if N2: put(mus, shaker(), t, .12 if s else .2, .4)
        else: put(mus, bells(), t, .18, .4); put(mus, bells(), t + b / 2, .10, .4)
        for w, m, d in (MG if N2 else MM)[i % 8]:
            if w != s: continue
            if N2: put(mus, mando(hz(m), d * b * .92, 13), t, .34 if V == 'a' else .46, .2)
            else: put(mus, pluck(hz(m + 12), .5, .85, m), t, .42, .2); put(mus, reed(hz(m), d * b * .8, 5), t, .10, .2)
put(mus, sum(pluck(hz(m), .6, .7, m) for m in (43, 55, 59, 62, 67, 71)), TOT - .62, .5)
bed(250, 1100, 0, at('n1') - .14, .035); bed(250, 1100, at('t1') - .1, at('b1') - .14, .03); bed(250, 1100, at('b2') - .1, at('e1') - .14, .04)
h = at('h2') - .08; x = noise(.75, 70, 1500); put(fx, x * np.sin(np.pi * np.linspace(0, 1, len(x)) ** .6) ** 1.2, h - .12, .8); put(fx, thud(), h + .28, 1.3); put(fx, thud(), h + .4, .6); put(fx, snap(), h + .55, .8); put(fx, trombone(), h + .85, .16)
r = at('r1') - .12; put(fx, pop(480), r + .12, .35); put(fx, whoosh(.6), r + .2, .25); put(fx, tick(1500), r + 1.15, .9); put(fx, pop(700), r + 1.17, .4)
def scrape(d=.12): x = noise(d, 1800, 6500); return x * np.sin(np.pi * np.linspace(0, 1, len(x)))
r = at('r2') - .12; [put(fx, scrape(), r + .1 + i * .2, .34 if i < 5 else .16, .2) for i in range(11)]; put(fx, whoosh(.9, False), r + .95, .35); put(fx, pop(330), r + 1.8, .45)
n = at('n1') - .12; put(fx, whoosh(.4), n, .4); put(fx, pop(560), n + .35, .3); m = at('n2'); put(fx, whoosh(.3), m - .1, .35); put(fx, thud(), m + .3, .4); put(fx, tick(1600), m + .72, .6)
n = at('n3') - .12; put(fx, pop(300), n + .08, .35); put(fx, whoosh(1.2), n + .3, .22); put(fx, pop(600), n + 1.05, .35); put(fx, pop(520), n + 1.2, .35); put(fx, short(ding(784), .3), n + 1.65, .2)
d = at('d1') - .12; bed(500, 2400, d, at('d2') - .14, .035); put(fx, whoosh(.9), d, .35); put(fx, pop(600), d + 1.05, .35); d = at('d2') - .12; bed(300, 1900, d, at('t1') - .12, .06); put(fx, honk(.34, 233), d + .05, .14); put(fx, pop(560), d + .4, .35)
t = at('t1') - .1; x = noise(.45, 90, 1600); put(fx, x * env(len(x), .02, .13), t + .22, .9); put(fx, pop(420), t + .42, .5); put(fx, tick(1500), t + .62, .8); put(fx, pop(700), t + .64, .4)
bed(300, 1700, at('b1') - .1, at('b2') - .13, .04); put(fx, tick(2500), at('b1') + .9, .35); put(fx, tick(2700), at('b1') + 1.3, .35)
s = at('b2') - .1; [put(fx, tick(1900 + 90 * (i % 2)), s + .15 + i * .085, .30, -.4) for i in range(15)]; put(fx, tuba(98, .2), s + 1.55, .22); put(fx, tuba(92, .3), s + 1.78, .22)
put(fx, thud(), at('e1') + 1.08, .5); ending(); finish()
