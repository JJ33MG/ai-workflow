"""Sound of the opening and the complete first act: voice passages joined, foley per line, a plucked score that changes with the scene. All made here.
  run.sh snd.py out.wav      (helpers come from the approved proof's sound.py)"""
import sys, os, types, math, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, soundfile as sf
import act as Q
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
for k in ("Q033", "Q034", "Q035", "Q039"): bed(k, 300, 2600, .15, 9); bubbles(S[k], E[k], .13, 10)
bed("Q036", 90, 500, .08); hit(at("Q036", .02), .35, 700, 4200, .03); T = at("Q036", .42) + .3; swish(T - .3, .2); wet(T, .5, .7); ding(T + .5, .12, 2300)
for i in range(10): ding(S["Q034"] + .18 + .10 * i + .04 * R.random(), .10, 1900 + 230 * (i % 4))
ding(at("Q035", .5), .10); whoosh(S["Q037"] + .4, 1.3, .32, 5200, 900); ding(at("Q037", .56), .18, 2600); whoosh(at("Q037", .72), .7, .2, 4000, 700)
for i in range(int(D["Q038"] * .40 / .22)): hit(S["Q038"] + .12 + .227 * i, .30, 300, 2600, .03); hit(S["Q038"] + .16 + .227 * i, .14, 1500, 5200, .012)
T = at("Q038", .43); thud(T, .9, 80, .5); sea = lambda a_, b_, v: (lambda x: put(x * (.6 + .4 * np.sin(np.arange(len(x)) / SR * 1.9)), a_, v))(noise(b_ - a_, 180, 1500)); sea(T, E["Q038"], .16)
def gull(t, v=.08, p=0.): [put(tone(.24, 1500 - 60 * j, 1050 - 40 * j, .03, .10, (1, .5, .3, .15)), t + .27 * j, v * (1 - .22 * j), p) for j in range(3)]
gull(T + .35, .08, -.5); gull(T + 1.5, .06, .5)
x = noise(D["Q039"], 900, 6000); n = len(x); put(x * np.sin(np.pi * np.arange(n) / n) * wob(n, 25, .4), S["Q039"], .13)
T = S["Q040"] + min(2.7, .52 * D["Q040"]); [ding(S["Q040"] + .15 + .13 * i, .05, 1500 + 110 * i) for i in range(int((T - S["Q040"] - .4) / .13))]; swish(T - .1, .25); x = noise(E["Q040"] - T, 120, 900); put(x * wob(len(x), 11, .5), T, .30); [ding(T + .10 + .17 * i, .09, 2100 + 260 * (i % 3)) for i in range(int((E["Q040"] - T - .1) / .17))]
T = at("Q041", .5); buzz(S["Q041"], T + .3, .09, 220); ding(S["Q041"] + .12, .14, 2500); ding(S["Q041"] + .5, .10, 3100); swish(T - .05, .3); thud(T + .12, .9, 90, .4); hit(T + .95, .30, 300, 1500, .03); tick(T + 1.0, .2)
T = S["Q043"] + .30 * D["Q043"]; put(tone(.2, 330, 105, .01, .07, (1, .3)), T + .1, .8); put(tone(.12, 160, 300, .01, .04, (1, .2)), T + .28, .4); bubbles(at("Q043", .6), E["Q043"], .34, 17, (90, 260)); put(tone(.55, 62, 96, .1, .25, (1, .7, .5, .3)) * wob(int(.55 * SR), 22, .1), at("Q043", .62), .34)
for k in ("Q044", "Q045", "Q070", "Q075", "Q078", "Q080", "Q104"): v = .32 if k in ("Q044", "Q045", "Q078") else .18; hooves(S[k], E[k], v); bed(k, 90, 900, .20, .8); [creak(S[k] + t, .13) for t in np.arange(.3, D[k], .9)]
bed("Q046", 90, 800, .16, .6); hooves(S["Q046"], E["Q049"], .09); [whoosh(S["Q046"] + .3 + .8 * i, .5, .13, 1200) for i in range(int(D["Q046"] / .8))]
T = at("Q047", .48); [(swish(T - .08 + .07 * i, .3), hit(T + .10 + .07 * i, .7, 250, 1900, .035, pan=(-.4, .4, 0)[i])) for i in range(3)]
for i, (f0, f1) in enumerate(((1150, 1400), (1400, 1250), (1250, 1560), (1560, 1180), (1000, 1330), (1330, 1150))):
    if .35 * i + .3 < D["Q048"]: x = tone(.30, f0, f1, .05, .2, (1, .05)); n = len(x); put(x * np.sin(np.pi * np.arange(n) / n) + .05 * noise(.30, 1500, 5000)[:n], S["Q048"] + .15 + .35 * i, .10, (-.4, .4)[i % 2])
bed("Q049", 90, 700, .14, .6); creak(S["Q049"] + .6, .12); thud(at("Q049", .74), .85, 130, .16); hit(at("Q049", .6), .4, 300, 2600, .02)
whoosh(S["Q050"], .3, .4, 3000, 400); hit(S["Q050"] + .3, .20, 900, 5200, .11, .05)
[tick(S["Q051"] + .25 + .16 * i, .10, .4 - .05 * i) for i in range(int((D["Q051"] - .3) / .16))]; bed("Q051", 120, 700, .06)
murmur(S["Q052"], E["Q052"], .26); [whoosh(S["Q052"] + .2 + .16 * i, .3, .18, 2600, 300) for i in range(12)]; bed("Q052", 70, 400, .18, 3)
T = at("Q053", .35); whoosh(T, .55, .7, 3400, 300); thud(T + .55, .9, 170, .1); [pop(S["Q054"] + .12 + i * D["Q054"] * .12, .32, -.6 + .3 * i) for i in range(5)]
bed("Q055", 90, 500, .08); put(tone(.2, 1250, 1230, .001, .03, (1, .6, .4)), at("Q055", .25), .14); swish(at("Q055", .45), .25); swish(at("Q055", .72), .35)
T = at("Q056", .5); [hit(S["Q056"] + .10 + .185 * i, .22, 500, 2600, .03) for i in range(int((T - S["Q056"]) / .185))]; wet(T + .2, .35, 1.3); put(tone(.42, 104, 74, .02, .20, (1, .8, .6, .5, .35)) * wob(int(.42 * SR), 27, .2), T + .55, .55)
hit(S["Q068"] + .6, .15, 1500, 6000, .05); creak(S["Q068"] + 1.0, .10); bed("Q068", 90, 500, .08); T = at("Q069", .18); swish(T, .35); boing(T + .1, .25); t_ = at("Q069", .32)
while t_ < E["Q069"] - .5: f0 = R.uniform(170, 260); put(tone(.13, f0, f0 * R.uniform(.8, 1.25), .015, .05, (1, .6, .5, .3, .2)), t_, .16, .3); t_ += R.uniform(.12, .22)
buzz(S["Q069"], E["Q069"], .06, 214, .2)
whoosh(S["Q070"], 1.4, .25, 900); buzz(S["Q070"], E["Q070"], .05, 226, -.4)
bed("Q071", 80, 700, .20); [buzz(S["Q071"], E["Q071"], .075, f, p) for f, p in ((201, -.5), (219, .5), (243, 0))]; bubbles(S["Q071"], E["Q071"], .12, 7, (70, 160))
whoosh(S["Q072"], .8, .4, 2200, 200); wet(S["Q072"] + .8, .5, .7); [boing(S["Q072"] + 1.3 + .42 * i, .13) for i in range(int((D["Q072"] - 1.4) / .42))]; bubbles(S["Q072"], E["Q074"], .10, 5, (90, 260))
[ding(S["Q073"] + .1 + .23 * i, .08, 2500 + 300 * (i % 3)) for i in range(int(D["Q073"] / .23))]; [hit(S["Q073"] + .3 + .17 * i, .2, 400, 2400, .03, pan=R.uniform(-.5, .5)) for i in range(int((D["Q073"] - .4) / .17))]
bubbles(S["Q074"], E["Q074"], .30, 18, (120, 420)); put(tone(.5, 88, 60, .03, .22, (1, .8, .6, .5, .3)) * wob(int(.5 * SR), 34, .15), at("Q074", .30), .5)
buzz(S["Q075"], at("Q075", .5), .08, 218); hit(at("Q075", .5) + .3, .30, 500, 2600, .09, .03); hit(at("Q075", .5) + .55, .22, 500, 2400, .11, .03)
T = at("Q076", .55); ding(T, .22, 1700); wet(T + .02, .7); boing(T + .1, .2)
[wet(S["Q077"] + .1 + .07 * i + .03 * R.random(), .30 * R.uniform(.6, 1), R.uniform(.7, 1.3)) for i in range(int(D["Q077"] * .6 / .07))]; bed("Q077", 90, 800, .14); buzz(S["Q078"], E["Q078"], .06, 210, -.3)
C = at("Q079", .5); sea(S["Q079"], C, .14); whoosh(S["Q079"] + .2, .45, .5, 900, 5200); wet(S["Q079"] + .3, .8, .7); wet(C - .1, .9, .6); swish(C + .02, .25); wet(C + .25, .8, .9); pop(at("Q079", .75), .45); ding(at("Q079", .75) + .05, .12, 2200); buzz(C, E["Q079"], .05, 232, .5); bed("Q081", 90, 500, .12); buzz(S["Q081"], E["Q081"], .05, 208, .6); hit(at("Q081", .55), .10, 500, 2500, .10, .06)
swish(S["Q101"], .4); thud(S["Q101"] + .3, .8, 150, .1); [(swish(S["Q101"] + .42 + .14 * i, .22), tick(S["Q101"] + .68 + .14 * i, .3, .2 + .2 * i)) for i in range(3)]
hooves(S["Q102"], E["Q102"], .10); creak(at("Q103", .6), .10)
for k in ("Q102", "Q103"): T = at(k, .34); [hit(S[k] + .03 * i, .05 + .006 * i, 180, 1500, .015) for i in range(int((T - S[k]) / .03))]; swish(T, .35); thud(T + .33, .9, 160, .12); ding(T + .36, .16, 1500 if k == "Q103" else 2000)
[wet(S["Q104"] + .4 + .5 * i, .10, .6) for i in range(int(D["Q104"] / .5))]; T = at("Q105", .26); swish(T - .35, .35); thud(T + .05, .95, 150, .14); [ding(T + .08 + .06 * i, .12, 1500 + 350 * i) for i in range(3)]; [hit(at("Q105", .45) + .07 * i, .28, 200, 1200, .02) for i in range(int(D["Q105"] * .5 / .07))]
# ---- opening and the parts of act 1 that were not in the test
[(swish(S["O001"] + a - .06, .3), thud(S["O001"] + a + .2, .8, 140, .12), ding(S["O001"] + a + .24, .07, 1500 + 200 * i)) for i, a in enumerate((.10, .42, .74, 1.06))]
hooves(S["O002"], E["O002"], .22); creak(S["O002"] + .6, .1); buzz(S["O002"], E["O002"], .09, 215); wet(S["O002"] + .3, .3, .7)
bubbles(S["O003"], E["O003"], .22, 9, (90, 300)); wet(at("O003", .3), .5, .7); wet(at("O003", .75), .3, .9); murmur(S["O004"], E["O004"], .20); [tick(S["O004"] + .3 + .5 * i, .12) for i in range(4)]
creak(at("O005", .1), .16); put(tone(.5, 96, 70, .03, .2, (1, .8, .6, .4)) * wob(int(.5 * SR), 26, .2), at("O005", .35), .4); thud(at("O005", .62), .8, 130, .15)
[pop(S["O006"] + a, .3, -.5 + .33 * i) for i, a in enumerate((.35, .6, .85, 1.1))]; [ding(S[k] + D[k] * (i + .5) / 4, .08, 1500 + 120 * i) for k in ("O007", "O008") for i in range(4)]
[swish(S["O009"] + .08 + .2 * i, .32) for i in range(3)]; thud(S["O009"] + .85, .5, 160, .1); [tick(S["O010"] + .15 + .07 * i + .22, .26, -.6 + .1 * i) for i in range(12)]
swish(S["O011"], .3); [boing(S["O011"] + .5 + .63 * i, .12) for i in range(3)]; swish(S["O012"], .3); [tick(S["O012"] + .6 + .3 * i, .2) for i in range(int((D["O012"] - .6) / .3))]; swish(S["O013"], .3); bubbles(S["O013"] + .4, E["O013"], .10, 6)
swish(S["O014"] + .3, .3); [(hit(at("O014", .56) + .28 * i, .6, 900, 5200, .03), thud(at("O014", .56) + .28 * i, .6, 200, .07)) for i in range(3)]
x = noise(D["O015"], 50, 260); put(x * wob(len(x), 14, .3) * np.linspace(.2, 1, len(x)), S["O015"], .5); [hit(S["O015"] + .3 + .09 * i, .14, 700, 3000, .015) for i in range(int((D["O015"] - .4) / .09)) if (.3 + .09 * i) % 1.1 < .75]
def gong(t, v=.4): put(tone(2.2, 98, 96, .01, .8, (1, .7, .55, .4, .3, .2)) * wob(int(2.2 * SR), 9, .7), t, v)
gong(S["Q001"] + .1, .24); bed("Q001", 90, 700, .08); hooves(S["Q001"], E["Q001"], .08)
bed("Q002", 80, 500, .08); pop(S["Q002"] + .8, .25); pop(S["Q002"] + 1.3, .3)
hooves(S["Q003"], E["Q004"], .30); murmur(S["Q003"], E["Q003"], .16); [swish(S["Q003"] + .4 + .6 * i, .2) for i in range(4)]; gong(at("Q004", .5), .28)
[ding(S["Q005"] + .4 + .35 * i, .07, 2300 + 200 * i) for i in range(5)]; T = at("Q006", .42); swish(T - .25, .3); thud(T, .95, 120, .2); ding(T + .02, .2, 1100); [tick(T + .1 + .09 * i, .12, .1) for i in range(5)]
[ding(S["Q007"] + .35 + .11 * i, .09, 1500 + 240 * (i % 5), ) for i in range(9)]; ding(at("Q007", .5) - .5, .24, 1300); [swish(at("Q007", .5) + .1 + .12 * i, .22) for i in range(3)]; x = noise(.4, 1800, 6000); put(x * wob(len(x), 20, .1), at("Q007", .5) + .35, .14)
bed("Q008", 200, 3000, .16, 9); [(whoosh(S["Q008"] + a, .45, .3, 2600, 300), hit(S["Q008"] + a + .48, .4, 300, 3200, .07)) for a in (.32, 1.02, 1.55)]
bed("Q009", 90, 500, .06); [whoosh(at("Q009", .52) + .16 + .42 * i - .06, .22, .2, 1600, 250) for i in range(3)]
[tick(S["Q010"] + .5 + .085 * i, .16 + .004 * i, -.6 + .055 * i) for i in range(23)]; gong(at("Q010", .82), .3); [pop(S["Q011"] + .3 + .045 * i, .10, -.5 + .05 * i) for i in range(20)]
bed("Q012", 60, 300, .16, 2); [tick(S["Q012"] + .35 + .09 * i, .14, -.6 if i % 2 else .6) for i in range(14)]; [hit(S["Q012"] + .2 + .45 * i, .2, 200, 1400, .025) for i in range(5)]
x = noise(1.3, 1500, 5200); put(x * wob(len(x), 18, .15), at("Q013", .35), .12); T = at("Q014", .40); put(tone(.8, 3100, 3050, .002, .3, (1, .6, .5, .3)), T + .02, .16); hit(T, .35, 2500, 9000, .06); swish(T - .05, .3)
bed("Q015", 90, 700, .12); hooves(S["Q015"], E["Q015"], .14); creak(S["Q015"] + .5, .12); x = tone(.7, 85, 110, .15, .4, (1, .8, .7, .5, .3)); put(x * wob(len(x), 24, .3), S["Q015"] + .3, .3)
whoosh(S["Q016"] + .1, at("Q016", .36) - S["Q016"] - .1, .5, 1500, 150); T = at("Q016", .36); thud(T, 1., 110, .3); hit(T, .8, 300, 4200, .10); [hit(T + .12 + .09 * i, .35 * .85 ** i, 400, 3000, .03, pan=(-.4, .4)[i % 2]) for i in range(9)]
T = at("Q017", .62); hooves(S["Q017"] + .5, T, .26); creak(T - .1, .14); [tick(at("Q017", a), .12, .3) for a in (.74, .87)]; bed("Q018", 60, 400, .08)
bed("Q019", 60, 300, .12, 2); [put(tone(.3, 62, 50, .005, .1, (1, .4)), S["Q019"] + .3 + .8 * i, .5) for i in range(4)]; gong(at("Q019", .82), .22)
whoosh(S["Q020"], 2., .22, 700, 90); x = noise(D["Q020"] - .6, 1500, 5000); put(x * (np.sin(np.arange(len(x)) / SR * 82) > .3), S["Q020"] + .5, .05); pop(S["Q020"] + .55, .2)
[(lambda x: put(x * wob(len(x), 14, .3), S["Q021"] + a, .22))(noise(.4, 900, 4200)) for a in (.55, 1.08)]; bed("Q022", 90, 500, .06); [ding(S["Q022"] + .6 + .16 * i, .05, 2400 + 300 * (i % 3)) for i in range(4)]
[ding(S["Q023"] + .35 + .12 * i, .08 * .96 ** i, 1700 + 210 * ((i * 3) % 7)) for i in range(16)]
for k in ("Q024", "Q026", "Q028", "Q031", "Q032"): sea(S[k], E[k], .13)
[hit(S["Q024"] + .15 + .278 * i, .16, 200, 1600, .03) for i in range(int(D["Q024"] / .278))]; [ding(S["Q024"] + .1 + .22 * i, .07, 2000 + 250 * (i % 3), ) for i in range(int(D["Q024"] / .22))]
sea(S["Q025"], E["Q025"], .2); [creak(S["Q025"] + .4 + .9 * i, .11) for i in range(3)]; gull(S["Q025"] + .5, .06, .4); buzz(S["Q026"] + .4, E["Q026"], .035, 330); creak(S["Q026"] + .3, .1)
T = S["Q027"] + .45; pop(T, .2); [ding(T + .06 * i, .08, 1800 + 260 * i) for i in range(6)]; T = S["Q028"] + .55; whoosh(T, .5, .5, 1600, 80); wet(T + .1, .9, .5); wet(T + .35, .6, .7); put(tone(.8, 70, 58, .1, .4, (1, .8, .5, .3)), T + .3, .4)
bed("Q029", 90, 500, .06); [whoosh(S["Q029"] + a, .4, .10, 900, 200) for a in (.45, 1.3)]; sea(S["Q030"], E["Q030"], .16)
[(put(tone(.14, 320, 180, .002, .04, (1, .6, .3)), S["Q030"] + .5 + .14 * i, .3), whoosh(S["Q030"] + .52 + .14 * i, .26, .25, 4200, 800), boing(S["Q030"] + .78 + .14 * i, .16)) for i in range(4)]
creak(S["Q031"] + .5, .12); gull(S["Q031"] + 1.2, .05, -.4); swish(S["Q032"] + .35, .16); T = at("Q032", .57); hit(T, .45, 400, 3800, .09); [ding(T + .05 + .06 * i, .08, 2100 + 280 * i) for i in range(5)]; hit(T + .72, .16, 200, 1400, .03)
buzz(S["Q057"], E["Q057"], .05, 208); swish(S["Q057"] + .6, .2); x = noise(.5, 1600, 5600); put(x * wob(len(x), 18, .15), S["Q058"] + .6, .16); bed("Q058", 60, 300, .10, 2)
whoosh(S["Q059"], 2.6, .18, 900, 200); murmur(at("Q060", .1), at("Q060", .5), .10); [(lambda x: put(x * wob(len(x), 16, .3), at("Q060", a), .24))(noise(.24, 900, 4200)) for a in (.45, .56)]
bed("Q061", 300, 3400, .18, 10); whoosh(S["Q061"] + .2, 1.2, .2, 1800, 200); [(lambda x: put(x * wob(len(x), 12, .1), S["Q062"] + .1 + .5 * i, .13))(noise(.4, 1800, 6000)) for i in range(4)]; thud(S["Q062"] + 2.1, .7, 180, .08)
for k in ("Q063", "Q065"): bed(k, 60, 260, .10, 1.5)                                  # the son: no jokes, only low air
bed("Q064", 80, 400, .08); bed("Q066", 60, 400, .10); bed("Q067", 90, 600, .07); hit(S["Q067"] + 1.1, .16, 900, 4200, .03)
murmur(S["Q082"], E["Q082"], .10); hooves(S["Q082"], E["Q082"], .22); creak(S["Q082"] + .6, .1); [drum(S["Q083"] + .3 + .85 * i, 1., 40) for i in range(4)]; whoosh(S["Q083"], 1.6, .2, 900, 100)
bed("Q084", 50, 240, .16, 1.5); gong(S["Q084"] + .2, .25); whoosh(S["Q084"], 2., .2, 700, 80); creak(at("Q085", .3), .12); [tick(at("Q085", a), .16) for a in (.34, .62)]
bed("Q086", 300, 1800, .07, 2); gull(S["Q086"] + .8, .03, .5); bubbles(S["Q087"], E["Q087"], .16, 8, (120, 420)); [ding(S["Q087"] + .3 + .5 * i, .05, 2300 + 180 * (i % 4)) for i in range(7)]
[(creak(S["Q088"] + .5 + .15 * i, .13), hit(S["Q088"] + .95 + .15 * i, .4, 900, 4200, .025)) for i in range(3)]; bed("Q089", 300, 1800, .07, 2); [ding(S["Q089"] + .4 + .5 * i, .10, 2600) for i in range(6)]
[ding(S["Q090"] + .09 * i, .11, 2600 + 45 * i) for i in range(int(D["Q090"] * .42 / .09))]; pop(at("Q090", .46), .35); whoosh(at("Q090", .46), .4, .25, 1400, 200)
buzz(S["Q091"], E["Q091"], .045, 260); creak(S["Q091"] + .6, .13); creak(at("Q091", .55), .13); [tick(S["Q092"] + .3 + .08 * i, .14, -.6 + .055 * i) for i in range(20)]; pop(at("Q093", .3), .2); boing(at("Q093", .62), .10)
[hit(S["Q094"] + .3 + .5 * i, .14, 500, 2400, .03) for i in range(3)]; bed("Q094", 90, 500, .06); put(tone(.35, 420, 300, .05, .15, (1, .4, .3)), at("Q095", .72), .10); bed("Q095", 90, 500, .06)
[put(tone(.13, f, f * .8, .015, .05, (1, .6, .5, .3)), at("Q096", .08) + .17 * i, .18) for i, f in enumerate((330, 310, 340, 300, 320, 290))]; swish(at("Q096", .6), .2)
whoosh(S["Q097"] + .5, .5, .16, 900, 200); [(pop(S["Q098"] + a, .28, p), swish(S["Q098"] + a, .1)) for a, p in ((.15, -.6), (.55, .3), (.95, -.1), (1.3, .6))]
bed("Q099", 50, 220, .22, 2); x = tone(1.6, 60, 88, .5, .8, (1, .8, .6, .4)); put(x * wob(len(x), 9, .5), S["Q099"] + .4, .24)
[(hit(S["Q100"] + .62 + .10 * i, .34, 300, 2200, .03, pan=(-.4, .4)[i % 2])) for i in range(12)]; thud(S["Q100"] + 1.95, .8, 120, .2); whoosh(at("Q100", .72), .8, .3, 1200, 150)
x = noise(D["Q106"] * .42, 60, 380); put(x * wob(len(x), 13, .3), at("Q106", .30), .5); thud(at("Q106", .72), .9, 130, .15); T = at("Q106", .72); [thud(T + .22 + .16 * i, .4 * .6 ** i, 170, .06) for i in range(3)]; ding(T + .3, .2, 1300); bed("Q106", 300, 1500, .08, 2)
# ---- music: four moods, silence before the punch lines
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
SNEAK = ([45, 0, 52, 0, 45, 0, 50, 52, 43, 0, 50, 0, 45, 48, 50, 52], [0, 69, 0, 72, 74, 0, 72, 0, 0, 67, 0, 69, 72, 69, 0, 67, 0, 76, 0, 74, 72, 0, 69, 0, 0, 67, 69, 0, 64, 0, 0, 0], .30)
LAB = ([50, 0, 0, 57, 0, 0, 48, 0, 0, 55, 0, 0], [74, 0, 77, 0, 81, 0, 72, 0, 76, 0, 79, 0, 74, 0, 81, 0, 77, 0, 0, 0, 76, 0, 72, 0], .24)
GERM = ([48, 55, 52, 55, 53, 57, 55, 59], [72, 0, 76, 79, 0, 76, 77, 0, 81, 0, 79, 0, 76, 74, 72, 0], .20)
SHOW = ([45, 45, 0, 45, 48, 0, 50, 0, 45, 45, 0, 45, 52, 50, 48, 0], [69, 0, 0, 72, 0, 0, 74, 0, 76, 0, 74, 72, 0, 0, 69, 0], .25)
GRAVE = ([45, 0, 0, 0, 52, 0, 0, 0, 44, 0, 0, 0, 52, 0, 0, 0], [0, 0, 0, 0, 0, 0, 69, 0, 0, 0, 0, 0, 0, 0, 68, 0], .30)
SEA = ([50, 0, 57, 0, 50, 0, 57, 0, 48, 0, 55, 0, 45, 0, 52, 0], [0, 74, 0, 77, 0, 76, 74, 0, 0, 72, 0, 76, 0, 74, 0, 0, 0, 74, 0, 79, 0, 77, 76, 0, 74, 0, 72, 0, 74, 0, 0, 0], .27)
LAB = (LAB[0], LAB[1], .24)
SEC = [(0, S["O015"], SHOW), (S["Q001"], S["Q012"], SNEAK), (S["Q012"], S["Q019"], SNEAK), (S["Q020"], S["Q022"], GRAVE), (S["Q022"], S["Q033"], SEA), (S["Q033"], S["Q044"], LAB), (S["Q044"], S["Q049"], SNEAK), (S["Q050"], S["Q063"], SNEAK), (S["Q063"], S["Q066"], GRAVE), (S["Q066"], S["Q072"], SNEAK), (S["Q072"], S["Q075"], GERM), (S["Q075"], S["Q082"], SNEAK), (S["Q084"], S["Q086"], GRAVE), (S["Q086"], S["Q092"], LAB), (S["Q092"], S["Q101"], SNEAK), (S["Q101"], TOT - .5, SHOW)]
hush = [(S["O007"], at("O007", .9)), (at("O014", .5), S["O015"]), (at("Q006", .30), at("Q006", .55)), (S["Q011"], S["Q012"]), (at("Q014", .3), S["Q015"]), (at("Q016", .3), S["Q017"]), (at("Q017", .72), S["Q018"]), (at("Q021", .5), S["Q022"]), (at("Q026", .3), S["Q027"]), (at("Q029", .3), S["Q030"]), (at("Q032", .4), S["Q033"]), (at("Q066", .55), S["Q067"]), (at("Q085", .3), S["Q086"]), (at("Q090", .4), S["Q091"]), (at("Q095", .4), S["Q096"]), (at("Q097", .3), S["Q099"]), (at("Q100", .1), S["Q101"]), (at("Q036", .30), at("Q036", .55)), (at("Q038", .40), at("Q038", .62)), (at("Q041", .48), S["Q042"]), (at("Q043", .3), S["Q044"]), (at("Q047", .48), S["Q048"]), (S["Q048"], S["Q050"] + .5), (at("Q053", .5), S["Q054"]), (at("Q056", .52), S["Q068"]), (at("Q069", .2), S["Q070"]), (at("Q074", .3), S["Q075"]), (at("Q076", .4), at("Q076", .75)), (at("Q079", .62), S["Q080"]), (at("Q102", .02), at("Q102", .45)), (at("Q103", .02), at("Q103", .45)), (at("Q105", .45), TOT)]
for a_, b_, (BA, TU, bt) in SEC:
    t = a_ + .02; i = 0
    while t < b_ - .1:
        if not any(p <= t < q for p, q in hush):
            m, l = BA[i % len(BA)], TU[i % len(TU)]
            if m: put(pluck(hz(m), .55, .35, .985), t, .62, -.12, MU)
            if l and (BA is not SNEAK[0] or i % 64 < 48): put(pluck(hz(l), .8, .7), t + .004 * R.random(), .34, .25, MU)
            if i % (4 if bt > .22 else 8) == 0: drum(t, .5 if i % 8 == 0 else .3)
            if i % 2 and bt <= .25: put(noise(.05, 3000, 9000) * env(int(.05 * SR), .001, .012), t, .10, .3, MU)
        t += bt; i += 1
for k in ("Q001", "Q012", "Q020", "Q044", "Q050", "Q075", "Q084", "Q092", "Q101"): drum(S[k] + .01, 1., 46)
for i in range(5): drum(S["Q049"] + .4 + i * .62, .55 - .09 * i, 50)             # a heart that slows down
[put(pluck(hz(m), .9, .7), TOT - .62 + .09 * i, .4, 0, MU) for i, m in enumerate((69, 72, 76))]; drum(TOT - .35, .9)
ir = noise(1.1, 250, 4200) * env(int(1.1 * SR), .003, .22); ir[0] = 0
def room(x, w): n = len(x) + len(ir); X = np.stack([np.fft.irfft(np.fft.rfft(x[:, c], n) * np.fft.rfft(np.roll(ir, 211 * c), n), n)[:len(x)] for c in (0, 1)], 1); return x + X * w / (np.sqrt((ir ** 2).sum()) + 1e-9)
FX = room(FX, .16); MU = room(MU, .30); T_ = Q.O_ + "tmp_"
sf.write(T_ + "fx.wav", np.clip(FX * .4, -1, 1), SR); sf.write(T_ + "mu.wav", np.clip(MU * .4, -1, 1), SR)
vs = {}; vo = np.zeros(N)
for c in "OQ": v, sr = sf.read(Q.O_ + f"vo/vo_{c}.wav"); assert sr == SR; vs[c] = v if v.ndim == 1 else v.mean(1)
seg_ = []
for k, t, d, _, s0, *_ in PL:
    if seg_ and seg_[-1][3] == k[0] and abs(seg_[-1][2] - s0) < .002: seg_[-1][2] = s0 + d
    else: seg_.append([t, s0, s0 + d, k[0]])
for t, s0, s1, c in seg_:
    v = vs[c]; x = v[max(0, int(s0 * SR)):int(s1 * SR)].copy(); f = int(.02 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f); i = int(t * SR); x = x[:N - i]; vo[i:i + len(x)] += x
ev = np.sqrt(np.convolve(vo ** 2, np.ones(4800) / 4800, "same")); k = np.hanning(9600); duck = np.convolve(1 - np.clip(ev / .04, 0, 1), k / k.sum(), "same")[:, None]
db = lambda f, g: 10 ** ((g - M.loudness(f)[0]) / 20); gf, gm = db(T_ + "fx.wav", -23.5), db(T_ + "mu.wav", -26)
mx = vo[:, None] * np.ones((1, 2)) + FX * .4 * gf * (.42 + .58 * duck) + MU * .4 * gm * (.55 + .45 * duck); fo = int(.35 * SR); mx[-fo:] *= np.linspace(1, 0, fo)[:, None] ** .7
sf.write(T_ + "pre.wav", mx, SR, subtype="FLOAT"); g = -14.2 - M.loudness(T_ + "pre.wav")[0]
for _ in range(3):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", T_ + "pre.wav", "-af", f"volume={g:.2f}dB,aresample=192000,alimiter=limit={10 ** (-2 / 20):.4f}:attack=2:release=70:level=0,aresample=48000", OUT], check=True); l = M.loudness(OUT); g += -14.2 - l[0]
[os.remove(T_ + x) for x in ("fx.wav", "mu.wav", "pre.wav")]; print("mix", l, round(TOT, 2), "s", seg_)
