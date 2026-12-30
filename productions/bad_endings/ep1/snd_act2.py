"""Sound of the second act (Barbarossa and the first duel).   run.sh snd_act2.py out.wav"""
import os; H_ = os.path.dirname(os.path.abspath(__file__)) + "/"
import act2 as Q
exec(open(H_ + "snd_head.py").read())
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
# ---- who he is
gong(S["B001"] + .1, .22); murmur(S["B001"], E["B001"], .06); swish(at("B002", .4), .25); x = tone(D["B003"] * .7, 150, 420, .1, 1., (1, .4, .2)); put(x * wob(len(x), 9, .3), S["B003"] + .2, .16); boing(at("B003", .84), .2)
[tick(S["B004"] + .3 + .1 * i, .13, -.4 + .03 * i) for i in range(28)]; feet(S["B004"] + .1, E["B004"], .10, .19); murmur(S["B004"], E["B004"], .07)
[grunt(S["B005"] + .25 + .5 * i, .24, 130 + 12 * i) for i in range(4)]; creak(S["B005"] + .6, .12); neigh(at("B005", .30), .14); thud(at("B005", .75), .8, 150, .12); hooves(at("B005", .82), E["B005"], .22)
scratch(S["B006"] + .3, D["B006"] * .8, .14); pop(at("B006", .72), .3); pop(S["B006"] + .1, .2); tramp(S["B007"], E["B007"], .16); hooves(S["B007"], E["B007"], .16); bed("B007", 200, 1600, .06)
for k in ("B008", "B009"): rains(k)
thunder(S["B008"] + .5, .9); thunder(S["B009"] + 1.4, .4); bubbles(S["B009"] + .3, E["B009"], .3, 12, (100, 320)); wet(S["B009"] + .35, .7, .7); [creak(S["B008"] + .8 + .8 * i, .10) for i in range(3)]
bubbles(S["B010"], E["B010"], .20, 6, (80, 260)); river("B010", .08); put(tone(1.2, 62, 54, .2, .6, (1, .7, .4)), at("B010", .54), .22); sea(S["B011"], E["B011"], .16); creak(S["B011"] + .7, .11); [ding(at("B011", u), .10, 2300 + 200 * i) for i, u in enumerate((.35, .6, .85))]; gull(S["B011"] + .4, .05, .5)
for k in ("B012", "B013"): tramp(S[k], E[k], .28); bed(k, 100, 700, .10)
feet(S["B012"], E["B012"], .16, .32)
# ---- the march
hooves(S["B014"], at("B014", .5), .22); ding(at("B014", .52), .16, 1300); murmur(at("B014", .5), E["B014"], .08); bed("B015", 200, 3400, .24, 11); [hit(S["B015"] + .1 + .13 * i + .05 * R.random(), .22, 900, 6000, .012, pan=R.uniform(-.6, .6)) for i in range(30)]; hooves(S["B015"] + .2, at("B015", .75), .18); ding(at("B015", .82), .10, 900)
bubbles(S["B016"], E["B016"], .10, 5, (160, 420)); feet(S["B016"], S["B016"] + .7, .2); [hit(S["B016"] + 1.4 + .35 * i, .16, 300, 1700, .05) for i in range(4)]; pop(at("B016", .47), .3)
T = at("B017", .46); hooves(S["B017"], T, .16); ding(T, .2, 2700); neigh(T + .05, .24); hooves(T, E["B017"], .38, .11); whoosh(T + .1, .9, .3, 2400, 300)
[arrow(S["B018"] + a, .22, R.uniform(-.7, .7)) for a in (.2, .5, .75, 1.05, 1.3, 1.55, 1.8)]; [arrow(S["B018"] + a, .5) for a in (.35, .62, .9, 1.2, 1.5, 1.85)]
feet(S["B019"], S["B019"] + .9, .22, .17); bed("B019", 90, 600, .07); pop(S["B019"] + 1.15, .28); ding(S["B019"] + 1.3, .12, 2300)
T = at("B020", .34); swish(T - .3, .25); thud(T, .85, 150, .12); [ding(T + .04 + .06 * i, .11, 1700 + 260 * (i % 4)) for i in range(8)]; creak(T + .2, .14); T = at("B021", .42); swish(T - .3, .35); clank(T, .3); thud(T, .6, 130, .1); [ding(T + .15 + .07 * i, .07, 2500 - 160 * i) for i in range(8)]; creak(T + .15, .12)
arrow(S["B022"] + .30, .7); T = at("B022", .52); pop(T, .45); swish(T + .02, .35); tick(T + .5, .2)
bed("B023", 200, 2600, .16, 9); tramp(S["B023"], E["B023"], .14); murmur(S["B023"], E["B023"], .16); [whoosh(S["B023"] + .5 + .4 * i, .3, .16, 1500, 200) for i in range(5)]; feet(S["B024"], E["B024"], .2, .19); hooves(S["B024"], E["B024"], .26, .13); murmur(S["B024"], E["B024"], .12)
T = at("B025", .52); bed("B025", 60, 300, .10, 2); [tick(T + .1 + .09 * i, .18) for i in range(14)]; grunt(T, .18, 180); [hit(S["B026"] + .45 + .16 * i, .2, 300, 1800, .025, pan=R.uniform(-.3, .3)) for i in range(int(D["B026"] * .6 / .16))]; pop(S["B026"] + .1, .25)
hooves(S["B027"], E["B027"], .22); bed("B027", 90, 700, .10); [boing(S["B027"] + .35 + .28 * i, .12) for i in range(3)]; murmur(S["B027"], E["B027"], .10)
# ---- the river
for k in ("B028", "B030", "B031", "B033", "B034", "B035", "B037", "B039", "B078", "B079"): river(k)
feet(S["B028"], at("B028", .5), .15, .29); quack(at("B028", .6), .14, -.4); buzz(S["B029"], E["B029"], .04, 3900); put(tone(D["B029"], 3300, 3320, .3, 3., (1,)) * wob(int(D["B029"] * SR), 21, .3), S["B029"], .03); [pop(S["B029"] + .5 + .55 * i, .10) for i in range(5)]
tramp(S["B030"], E["B030"], .10); murmur(S["B030"], E["B030"], .10); [clank(S["B030"] + .7 + .9 * i, .06) for i in range(3)]; [hit(S["B031"] + .1 + .48 * i, .28, 200, 1500, .02) for i in range(6)]; bed("B032", 60, 300, .08)
for j, f in enumerate((210, 160, 120)): t = S["B032"] + .25 + .45 * j; pop(t, .25, (-.5, 0, .5)[j]); [grunt(t + .15 + .24 * i, .13, f * R.uniform(.85, 1.2), .17, (-.5, 0, .5)[j]) for i in range(int((E["B032"] - t - .3) / .24))]
T = at("B033", .5); swish(T - .2, .2); wet(T, .6, .9); put(tone(.2, 320, 560, .01, .08, (1, .5, .4)), T + .22, .25); [wet(S["B034"] + .2 + .62 * i, .4, .8) for i in range(5)]
T = at("B035", .38); hooves(S["B035"], T, .28, .13); neigh(T, .3); swish(T + .15, .3); wet(T + .75, 1.1, .5); thud(T + .75, .9, 160, .2); wet(T + .95, .6, .8); bubbles(T + 1., E["B035"], .2, 9, (110, 380))
[card(S["B036"] + .2 + .1 * i, .25) for i in range(3)]; whoosh(at("B036", .35), 1.2, .2, 1400, 200); wet(at("B036", .74), .5, .7); quack(at("B037", .55), .16, .4); [wet(S["B037"] + .3 + .9 * i, .16, 1.2) for i in range(2)]
rains("B038", .13); thunder(S["B038"] + .3, .3); whoosh(at("B038", .28), 1.7, .5, 1800, 150); sea(at("B038", .4), E["B038"], .2); bed("B039", 60, 400, .06)
[(thud(S["B040"] + .75 + .55 * j, .5, 240, .06), boing(S["B040"] + .3 + .55 * j, .12)) for j in range(3)]; bubbles(at("B040", .3), E["B040"], .12, 7, (300, 700)); swish(at("B040", .35), .2)
bed("B041", 200, 1400, .05); feet(S["B041"], E["B041"], .12, .46); sea(S["B042"], E["B042"], .15); tramp(S["B042"], E["B042"], .12, .4); gull(S["B042"] + 1.2, .05, .4); creak(S["B042"] + .8, .1)
# ---- a bag of father
T = at("B043", .4); swish(T - .3, .3); clank(T, .22); thud(T, .6, 170, .08); bed("B043", 200, 2600, .08, 9); bed("B044", 60, 300, .10, 1.5); scratch(S["B045"] + .3, D["B045"] * .7, .10); [pop(S["B045"] + .4 + .4 * i, .16) for i in range(5)]
pop(at("B046", .5), .3); scratch(at("B046", .15), .4, .10); T = S["B047"]; buzz(T, E["B047"], .06, 215); put(tone(D["B047"], 3500, 3520, .3, 3., (1,)) * wob(int(D["B047"] * SR), 23, .3), T, .04); wet(T + .5, .12, .6); wet(T + 1.4, .12, .6)
bed("B048", 200, 2600, .10, 9); pop(S["B048"] + .2, .28, -.3); pop(S["B048"] + .5, .28, .3); T = S["B049"]; ding(T + .1, .12, 2600); hit(T + .64, .5, 400, 3000, .05); [hit(at("B049", .5) + .05 + .1 * i, .16, 200, 1600, .04) for i in range(4)]; put(tone(.35, 880, 870, .02, .2, (1, .6, .4)), at("B049", .5) + .05, .14); hit(at("B049", .5) + .57, .5, 400, 3000, .05)
scratch(S["B050"] + .5, D["B050"] * .6, .12); pop(at("B050", .65), .3); T = at("B051", .3); whoosh(T - .4, .4, .4, 2000, 200); thud(T, 1.1, 130, .25); hit(T, .5, 200, 1800, .06); bubbles(T + .2, E["B051"], .22, 9, (100, 300))
[(thud(S["B052"] + .32 + .28 * i, .4, 260, .05), ding(S["B052"] + .32 + .28 * i, .13, 2100 + 220 * i)) for i in range(4)]
[grunt(S["B053"] + .1 + .19 * i, .12, R.uniform(230, 360), .13, R.uniform(-.6, .6)) for i in range(16)]; [pop(S["B053"] + .1 + .09 * i, .14) for i in range(6)]; T = at("B054", .3); whoosh(T - .1, 2.2, .5, 2600, 200); wet(T + .1, .7, .6); [put(tone(.16, 700 + 60 * i, 1200, .01, .06, (1, .5)), T + .2 + .2 * i, .11, R.uniform(-.5, .5)) for i in range(8)]; bubbles(T, E["B054"], .2, 14, (160, 500))
cork(at("B055", .5), .4); ding(at("B055", .5) + .1, .16, 2400); bubbles(S["B055"], E["B055"], .10, 5); x = noise(D["B056"], 60, 300); put(x * wob(len(x), 11, .4) * np.linspace(.3, 1, len(x)), S["B056"], .5); buzz(S["B056"], E["B056"], .05, 219); bubbles(S["B056"], E["B056"], .22, 10, (80, 260)); [creak(S["B056"] + .6 + .7 * i, .12) for i in range(5)]; T = at("B056", .52); feet(T, T + .4, .3, .11)
T = at("B057", .7); feet(S["B057"], T, .16, .27); [creak(S["B057"] + .2 + .5 * i, .13) for i in range(5)]; [hit(S["B057"] + .15 * i, .10, 120, 900, .03) for i in range(int(D["B057"] * .7 / .15))]; gong(S["B057"] + .5, .18); T = S["B058"] + .8; swish(T - .3, .3); hit(T, .5, 250, 2400, .05); [creak(T + .3 + .5 * i, .06) for i in range(3)]; bubbles(S["B058"], E["B058"], .10, 5, (90, 240))
bed("B059", 200, 2600, .08, 9); swish(at("B059", .3), .35); thud(at("B059", .52), .8, 220, .1); bed("B060", 50, 220, .12, 1.5); gong(S["B060"] + .3, .16)
pop(S["B061"] + .4, .25); [put(tone(.25, 66, 52, .005, .08, (1, .4)), S["B061"] + .75 + .5 * i, .5) for i in range(5)]; T = S["B062"] + .4; swish(T - .25, .25); thud(T + .02, .5, 240, .06); ding(T + .05, .14, 1900); [ding(S["B063"] + a + .1, .13, 1700 + 300 * i) for i, a in enumerate((.25, .6, .95))]; pop(S["B063"], .2)
tramp(S["B064"], E["B064"], .13); feet(S["B064"], E["B064"], .18, .29); creak(S["B064"] + .8, .08); bed("B065", 60, 300, .09, 1.5); [snore(S["B065"] + .3 + 1.5 * i, .10) for i in range(2)]; [pop(S["B066"] + .3 + .3 * i, .12) for i in range(5)]; pop(at("B066", .46), .28)
thud(S["B067"] + .7, .6, 180, .1); bed("B067", 70, 300, .10, 1.5); bed("B068", 200, 3000, .18, 10); T = at("B068", .5); x = noise(E["B068"] - T + .4, 32, 420); put(x * wob(len(x), 13, .4) * env(len(x), .25, 1.4), T - .4, .9); [hit(T + .12 * i, .4 * .93 ** i, 200, 2400, .06, pan=R.uniform(-.7, .7)) for i in range(16)]; thud(T + .5, 1., 120, .3)
sea(S["B069"], E["B069"], .12); feet(S["B069"], E["B069"], .22, .17, 2200); gull(S["B069"] + 1., .05, -.4); [(scratch(S["B070"] + .2 + .7 * i, .22, .25), thud(S["B070"] + .45 + .7 * i, .25, 300, .05)) for i in range(2)]; tick(at("B070", .36), .3); tick(at("B070", .5), .3); feet(at("B070", .62), E["B070"], .2, .19); [hit(at("B070", .66) + .18 * i, .12, 1500, 6000, .05) for i in range(6)]
bed("B071", 60, 260, .09, 1.5); buzz(S["B071"], E["B071"], .035, 62); tick(at("B071", .8), .10); bed("B072", 150, 1100, .16, .5); [put(tone(.22, 430, 330, .02, .1, (1, .9, .8, .6, .5)), S["B072"] + a, .13, p) for a, p in ((.4, -.5), (.7, -.4), (1.8, .5), (2.05, .5))]; whoosh(S["B073"] + .1, 1.9, .4, 1400, 120)
[snore(t, .30) for t in (at("B073", .55), S["B074"] + .2, S["B074"] + 1.8, S["B075"] + .3, S["B075"] + 4.3)]; creak(S["B074"] + 1., .06); [tick(S["B075"] + .55 + .055 * i, .12) for i in range(26)]; [clank(at("B075", .46) + .21 * i, .10) for i in range(5)]; put(tone(.5, 420, 250, .05, .3, (1, .5, .3)), at("B075", .55) + .7, .14)
# ---- cards, tail and the duel
card(S["B076"] + .25); [card(S["B076"] + .6 + .16 * i, .2) for i in range(3)]; [boing(S["B077"] + .6 + .4 * i, .10) for i in range(4)]
for k in ("B077", "B078"): T = at(k, .34); [hit(S[k] + .03 * i, .05 + .006 * i, 180, 1500, .015) for i in range(int((T - S[k]) / .03))]; swish(T, .35); thud(T + .33, .9, 160, .12); ding(T + .36, .16, 2000 if k == "B077" else 1100)
wet(S["B079"] + .3, .3, .9); bubbles(S["B079"], E["B079"], .10, 5, (100, 300)); wet(S["B079"] + 1.2, .10, .6)
drum(S["V001"] + .1, .8, 46); cork(S["V001"] + .3, .3); wet(at("V001", .47), .45, 1.1); [thud(t, .6, 170, .08) for t in (S["V001"] + .45, at("V001", .6))]; sea(S["V002"], E["V002"], .12); [wet(S["V002"] + .1 + .39 * i, .35, .9) for i in range(6)]; x = noise(D["V002"], 60, 600); put(x * wob(len(x), 6, .3), S["V002"], .28)
hit(S["V003"] + .25, .4, 900, 4200, .03); [pop(S["V003"] + .5 + .36 * i, .09) for i in range(7)]; x = tone(D["V003"] - .5, 92, 128, .3, 2., (1, .8, .6, .4)); put(x * wob(len(x), 27, .3), S["V003"] + .4, .22); river("V004", .10); [creak(S["V004"] + .4 + .9 * i, .10) for i in range(4)]; [wet(S["V004"] + .9 * i, .18, 1.2) for i in range(4)]
[tick(S["V005"] + .2 + .37 * i, .16) for i in range(5)]; swish(at("V005", .52), .3); thud(at("V005", .6), .5, 200, .07); scratch(at("V005", .63), .5, .2); scratch(at("V005", .80), .55, .2)
[feet(S["V006"] + .1 + .22 * j, S["V006"] + .7 + .22 * j, .16, .15) for j in range(7)]; bed("V006", 50, 220, .14, 1.5); [clank(at("V006", .7) + .2 * i, .09) for i in range(3)]; whoosh(S["V007"], .35, .5, 3000, 300); thud(S["V007"] + .3, .9, 150, .12); wet(S["V007"] + .55, .3, .9)
# ---- score
SEC = [(0, S["B008"], SHOW), (S["B010"], S["B011"], GRAVE), (S["B011"], S["B014"], SHOW), (S["B014"], S["B023"], SNEAK), (S["B023"], S["B028"], SHOW), (S["B032"], S["B036"], LAB), (S["B037"], S["B038"], GRAVE), (S["B040"], S["B041"], SNEAK), (S["B043"], S["B044"], SNEAK), (S["B045"], S["B053"], SNEAK), (S["B053"], S["B055"], GERM), (S["B055"], S["B060"], SNEAK), (S["B061"], S["B065"], SEA), (S["B066"], S["B068"], SEA), (S["B069"], S["B072"], LAB), (S["B072"], S["B074"], GRAVE), (S["B075"], S["B076"], SNEAK), (S["B076"], S["B079"], SHOW), (S["V001"], S["V006"], SHOW), (S["V006"], TOT - .5, SNEAK)]
hush = [(at("B003", .6), S["B004"]), (at("B005", .62), S["B006"]), (at("B015", .6), S["B016"]), (at("B021", .36), S["B022"]), (at("B022", .1), S["B023"]), (at("B025", .45), S["B026"]), (at("B033", .4), S["B034"]), (at("B040", .7), S["B041"]), (at("B046", .4), S["B047"]), (S["B049"], S["B050"]), (at("B051", .2), at("B051", .7)), (at("B056", .45), S["B057"]), (at("B058", .2), S["B059"]), (at("B063", .7), S["B064"]), (S["B071"], S["B072"]), (at("B075", .45), S["B076"]), (at("B077", .02), at("B077", .45)), (at("B078", .02), S["B079"]), (at("V003", .1), S["V004"]), (at("V005", .5), S["V006"]), (at("V007", .1), TOT)]
DRUMS = ("B001", "B014", "B023", "B032", "B045", "B061", "B069", "V001")
exec(open(H_ + "snd_tail.py").read())
