"""Foley of the second to fourth act: feet, metal, animals, weather, cards (executed after snd_head.py)."""
def feet(a_, b_, v=.2, st=.28, hi=1400): [hit(a_ + st * i, v, 160, hi, .028, pan=(-.15, .15)[i % 2]) for i in range(max(0, int((b_ - a_) / st)))]
def tramp(a_, b_, v=.2, st=.52): [(hit(a_ + st * i, v, 90, 900, .06), hit(a_ + st * i + .03, v * .6, 200, 1600, .05, pan=-.5), hit(a_ + st * i + .05, v * .6, 200, 1600, .05, pan=.5)) for i in range(max(0, int((b_ - a_) / st)))]
def clank(t, v=.2): put(tone(.5, 1240, 1230, .001, .14, (1, .7, .6, .4, .3)), t, v); hit(t, v, 1800, 7000, .02)
def neigh(t, v=.3): x = tone(.8, 900, 480, .03, .5, (1, .6, .5, .4, .2)); put(x * wob(len(x), 17, .5), t, v)
def grunt(t, v=.3, f=120, d=.35, p=0.): x = tone(d, f, f * .8, .03, d * .5, (1, .8, .6, .5, .3)); put(x * wob(len(x), 23, .2), t, v, p)
def river(k, v=.14): bed(k, 250, 3000, v, 3)
def rains(k, v=.2): bed(k, 900, 7000, v, 14); bed(k, 60, 300, v, 1.5)
def thunder(t, v=.8): x = noise(1.8, 35, 260); put(x * env(len(x), .02, .6) * wob(len(x), 9, .5), t, v)
def scratch(t, d=.4, v=.16): x = noise(d, 1500, 5600); put(x * wob(len(x), 17, .15), t, v)
def cork(t, v=.4): put(tone(.10, 420, 1100, .001, .03, (1, .4)), t, v); hit(t, v * .5, 900, 4000, .02)
def quack(t, v=.16, p=0.): [put(tone(.12, 520, 400, .01, .06, (1, .9, .8, .7, .5, .4)), t + .17 * i, v * (1, .7)[i], p) for i in range(2)]
def snore(t, v=.2): x = noise(1.0, 70, 500); put(x * wob(len(x), 21, .3) * np.sin(np.pi * np.arange(len(x)) / len(x)), t, v)
def arrow(t, v=.4, p=0.): whoosh(t - .24, .24, v * .6, 5200, 1200); hit(t, v, 260, 2600, .035, pan=p); put(tone(.22, 74, 70, .002, .08, (1, .7, .5)) * wob(int(.22 * SR), 38, .2), t, v * .6, p)
def card(t, v=.35): swish(t - .2, v); thud(t + .05, .5, 180, .06)
def bark(t, v=.2, p=0., f=520): [(put(tone(.11, f * 1.3, f * .8, .004, .05, (1, .8, .7, .5, .3)), t + .2 * i, v, p), hit(t + .2 * i, v * .4, 500, 2600, .03, pan=p)) for i in range(2)]
def ticktock(a_, b_, v=.2, st=.5): [hit(a_ + st * i, v, (1300, 900)[i % 2], (5200, 3600)[i % 2], .010) for i in range(max(0, int((b_ - a_) / st)))]
def bell(t, v=.2, f=392): put(tone(2.6, f, f * .998, .002, .9, (1, .6, .5, .35, .25)), t, v)
def goat_(t, v=.2): x = tone(.7, 420, 360, .03, .4, (1, .9, .8, .6, .5, .3)); put(x * wob(len(x), 12, .7), t, v)
def coins(t, n=8, v=.1): [ding(t + .055 * i, v, 1700 + 240 * (i * 5 % 7)) for i in range(n)]
def hammer(t, v=.4): clank(t, v * .7); hit(t, v, 900, 6000, .03); thud(t, .4, 200, .05)
def shuffle(a_, b_, v=.14): [hit(t, v * R.uniform(.5, 1), 200, 1500, .035, pan=R.uniform(-.7, .7)) for t in np.arange(a_, b_, .07)]
def fall(t, v=1.): thud(t, v, 110, .25); hit(t, v * .5, 120, 1400, .08); [hit(t + .12 + .09 * i, .14 * .7 ** i, 300, 2200, .03) for i in range(4)]
def paper(t, d=.35, v=.14): x = noise(d, 1800, 7500); put(x * wob(len(x), 26, .3) * env(len(x), .02, d * .5), t, v)
def crackle(a_, b_, v=.16): (lambda x: put(x, a_, v * .5))(noise(b_ - a_, 120, 1500)); [hit(t, v * R.uniform(.3, 1), 700, 5000, .012, pan=R.uniform(-.6, .6)) for t in np.cumsum(R.exponential(.07, int((b_ - a_) / .07))) + a_ if t < b_ - .05]
def cheer(a_, b_, v=.2): murmur(a_, b_, v); [put(tone(.35, R.uniform(300, 520), R.uniform(480, 700), .05, .2, (1, .7, .5, .3)), a_ + R.uniform(0, max(.1, b_ - a_ - .4)), v * .35, R.uniform(-.7, .7)) for _ in range(12)]
