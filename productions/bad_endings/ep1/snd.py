"""Sound of the episode-1 test: voice passages joined, foley per line, a plucked score that changes with the scene. All made here.
  run.sh snd.py out.wav      (helpers come from the approved proof's sound.py)"""
import sys, os, types, math, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, soundfile as sf
import qin as Q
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
# ---- music: four moods, silence before the punch lines
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
SNEAK = ([45, 0, 52, 0, 45, 0, 50, 52, 43, 0, 50, 0, 45, 48, 50, 52], [0, 69, 0, 72, 74, 0, 72, 0, 0, 67, 0, 69, 72, 69, 0, 67, 0, 76, 0, 74, 72, 0, 69, 0, 0, 67, 69, 0, 64, 0, 0, 0], .30)
LAB = ([50, 0, 0, 57, 0, 0, 48, 0, 0, 55, 0, 0], [74, 0, 77, 0, 81, 0, 72, 0, 76, 0, 79, 0, 74, 0, 81, 0, 77, 0, 0, 0, 76, 0, 72, 0], .24)
GERM = ([48, 55, 52, 55, 53, 57, 55, 59], [72, 0, 76, 79, 0, 76, 77, 0, 81, 0, 79, 0, 76, 74, 72, 0], .20)
SHOW = ([45, 45, 0, 45, 48, 0, 50, 0, 45, 45, 0, 45, 52, 50, 48, 0], [69, 0, 0, 72, 0, 0, 74, 0, 76, 0, 74, 72, 0, 0, 69, 0], .25)
SEC = [(0, S["Q044"], LAB), (S["Q044"], S["Q049"], SNEAK), (S["Q050"], S["Q068"], SNEAK), (S["Q068"], S["Q072"], SNEAK), (S["Q072"], S["Q075"], GERM), (S["Q075"], S["Q101"], SNEAK), (S["Q101"], TOT - .5, SHOW)]
hush = [(at("Q036", .30), at("Q036", .55)), (at("Q038", .40), at("Q038", .62)), (at("Q041", .48), S["Q042"]), (at("Q043", .3), S["Q044"]), (at("Q047", .48), S["Q048"]), (S["Q048"], S["Q050"] + .5), (at("Q053", .5), S["Q054"]), (at("Q056", .52), S["Q068"]), (at("Q069", .2), S["Q070"]), (at("Q074", .3), S["Q075"]), (at("Q076", .4), at("Q076", .75)), (at("Q079", .62), S["Q080"]), (at("Q102", .02), at("Q102", .45)), (at("Q103", .02), at("Q103", .45)), (at("Q105", .45), TOT)]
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
for k in ("Q044", "Q050", "Q075", "Q101"): drum(S[k] + .01, 1., 46)
for i in range(5): drum(S["Q049"] + .4 + i * .62, .55 - .09 * i, 50)             # a heart that slows down
[put(pluck(hz(m), .9, .7), TOT - .62 + .09 * i, .4, 0, MU) for i, m in enumerate((69, 72, 76))]; drum(TOT - .35, .9)
ir = noise(1.1, 250, 4200) * env(int(1.1 * SR), .003, .22); ir[0] = 0
def room(x, w): n = len(x) + len(ir); X = np.stack([np.fft.irfft(np.fft.rfft(x[:, c], n) * np.fft.rfft(np.roll(ir, 211 * c), n), n)[:len(x)] for c in (0, 1)], 1); return x + X * w / (np.sqrt((ir ** 2).sum()) + 1e-9)
FX = room(FX, .16); MU = room(MU, .30); T_ = Q.O_ + "tmp_"
sf.write(T_ + "fx.wav", np.clip(FX * .4, -1, 1), SR); sf.write(T_ + "mu.wav", np.clip(MU * .4, -1, 1), SR)
v, sr = sf.read(Q.O_ + "vo/vo_Q.wav"); assert sr == SR; v = v if v.ndim == 1 else v.mean(1); vo = np.zeros(N)
seg_ = []
for k, t, d, s0, _ in PL:
    if seg_ and abs(seg_[-1][2] - s0) < .002: seg_[-1][2] = s0 + d
    else: seg_.append([t, s0, s0 + d])
for t, s0, s1 in seg_:
    x = v[max(0, int(s0 * SR)):int(s1 * SR)].copy(); f = int(.02 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f); i = int(t * SR); x = x[:N - i]; vo[i:i + len(x)] += x
ev = np.sqrt(np.convolve(vo ** 2, np.ones(4800) / 4800, "same")); k = np.hanning(9600); duck = np.convolve(1 - np.clip(ev / .04, 0, 1), k / k.sum(), "same")[:, None]
db = lambda f, g: 10 ** ((g - M.loudness(f)[0]) / 20); gf, gm = db(T_ + "fx.wav", -23.5), db(T_ + "mu.wav", -26)
mx = vo[:, None] * np.ones((1, 2)) + FX * .4 * gf * (.42 + .58 * duck) + MU * .4 * gm * (.55 + .45 * duck); fo = int(.35 * SR); mx[-fo:] *= np.linspace(1, 0, fo)[:, None] ** .7
sf.write(T_ + "pre.wav", mx, SR, subtype="FLOAT"); g = -14.2 - M.loudness(T_ + "pre.wav")[0]
for _ in range(3):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", T_ + "pre.wav", "-af", f"volume={g:.2f}dB,aresample=192000,alimiter=limit={10 ** (-2 / 20):.4f}:attack=2:release=70:level=0,aresample=48000", OUT], check=True); l = M.loudness(OUT); g += -14.2 - l[0]
[os.remove(T_ + x) for x in ("fx.wav", "mu.wav", "pre.wav")]; print("mix", l, round(TOT, 2), "s", seg_)
