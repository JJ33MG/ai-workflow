"""Shared first half of the sound scripts of acts 2-4 (executed by them after `import actN as Q`): foley helpers and the moods of the score."""
import sys, os, types, math, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, soundfile as sf
PL, TOT = Q.plan(); OUT = sys.argv[1]
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "sound.py")).read(); a, b = src.split("# ---- foley"); mu = b.split("# ---- music")[1]
fake = types.ModuleType("film"); fake.D = Q.O_; fake.TOTAL = TOT; fake.CUT = []; fake.ENDS = []; fake.s = fake.e = None; sys.modules["film"] = fake
G = {}; exec(a.replace("R = np.random.default_rng(7)", "R = np.random.default_rng(11)"), G); exec(mu[mu.index("def pluck"):mu.index("hz = ")], G); globals().update({k: G[k] for k in "noise env wob put hit thud whoosh tone hooves creak buzz bubbles wet pluck drum M FX MU R N SR".split()})
G["S"].update({k: t for k, t, *_ in PL}); G["E"].update({k: t + d for k, t, d, *_ in PL}); S, E = G["S"], G["E"]; D = {k: d for k, t, d, *_ in PL}; bed = G["bed"]; at = lambda k, u: S[k] + u * D[k]
def boing(t, v=.3): put(tone(.35, 190, 420, .004, .12, (1, .5, .25)) * wob(int(.35 * SR), 18, .4), t, v)
def ding(t, v=.16, f=1900): put(tone(.30, f, f * .995, .001, .07, (1, .5, .35)), t, v)
def pop(t, v=.35, p=0.): put(tone(.09, 260, 720, .002, .03, (1, .3)), t, v, p)
def tick(t, v=.2, p=0.): hit(t, v, 1500, 4200, .010, pan=p)
def murmur(a_, b_, v):                                                      # a crowd: many short vowel-like noises
    t = a_
    while t < b_: hit(t, v * R.uniform(.3, 1), 240, R.uniform(700, 1500), R.uniform(.04, .1), .03, R.uniform(-.7, .7)); t += R.exponential(.05)
def swish(t, v=.3): whoosh(t, .35, v, 3200, 400)
def gull(t, v=.08, p=0.): [put(tone(.24, 1500 - 60 * j, 1050 - 40 * j, .03, .10, (1, .5, .3, .15)), t + .27 * j, v * (1 - .22 * j), p) for j in range(3)]
def gong(t, v=.4): put(tone(2.2, 98, 96, .01, .8, (1, .7, .55, .4, .3, .2)) * wob(int(2.2 * SR), 9, .7), t, v)
sea = lambda a_, b_, v: (lambda x: put(x * (.6 + .4 * np.sin(np.arange(len(x)) / SR * 1.9)), a_, v))(noise(b_ - a_, 180, 1500))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
SNEAK = ([45, 0, 52, 0, 45, 0, 50, 52, 43, 0, 50, 0, 45, 48, 50, 52], [0, 69, 0, 72, 74, 0, 72, 0, 0, 67, 0, 69, 72, 69, 0, 67, 0, 76, 0, 74, 72, 0, 69, 0, 0, 67, 69, 0, 64, 0, 0, 0], .30)
LAB = ([50, 0, 0, 57, 0, 0, 48, 0, 0, 55, 0, 0], [74, 0, 77, 0, 81, 0, 72, 0, 76, 0, 79, 0, 74, 0, 81, 0, 77, 0, 0, 0, 76, 0, 72, 0], .24)
GERM = ([48, 55, 52, 55, 53, 57, 55, 59], [72, 0, 76, 79, 0, 76, 77, 0, 81, 0, 79, 0, 76, 74, 72, 0], .20)
SHOW = ([45, 45, 0, 45, 48, 0, 50, 0, 45, 45, 0, 45, 52, 50, 48, 0], [69, 0, 0, 72, 0, 0, 74, 0, 76, 0, 74, 72, 0, 0, 69, 0], .25)
GRAVE = ([45, 0, 0, 0, 52, 0, 0, 0, 44, 0, 0, 0, 52, 0, 0, 0], [0, 0, 0, 0, 0, 0, 69, 0, 0, 0, 0, 0, 0, 0, 68, 0], .30)
SEA = ([50, 0, 57, 0, 50, 0, 57, 0, 48, 0, 55, 0, 45, 0, 52, 0], [0, 74, 0, 77, 0, 76, 74, 0, 0, 72, 0, 76, 0, 74, 0, 0, 0, 74, 0, 79, 0, 77, 76, 0, 74, 0, 72, 0, 74, 0, 0, 0], .27)
LAB = (LAB[0], LAB[1], .24)
