"""Qin act complete + opening: new shots on the paid pictures of 30 Dec, next to the approved shots of qin.py.  One function per spoken line.
  run.sh act.py still Q001 ...  |  sheet  |  film a b out.mp4  |  leak"""
import sys, os, math, functools, json, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import qin as Z
from qin import *
from sheet import items, I_
pmask = P.pmask
def I(n): return F.img(f"{I_}{n}.jpg")
def lay(n, poly, band=7, **k): return cut(f"{I_}{n}.jpg", tuple(map(tuple, poly)), band, **k)
def sp(n, i): return items(n)[i]
@functools.lru_cache(None)
def flip_(n, i): return np.ascontiguousarray(sp(n, i)[:, ::-1])
@functools.lru_cache(400)
def scaled(n, i, h, mir=False):
    s = flip_(n, i) if mir else sp(n, i); k = h / s.shape[0]; return cv2.resize(s, None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC)
def stand(im, s, x, y, r=0., sq=1., sh=.45, a=1.):
    """Sprite with its feet at (x, y): leans round the feet, squashes to the floor."""
    if sh: im = shadow(im, x, y - 3, s.shape[1] * .42, max(5, s.shape[1] * .07), sh * a)
    h, w = s.shape[:2]
    if abs(sq - 1) > .004: s = cv2.resize(s, (max(2, int(w * (2 - sq))), max(2, int(h * sq))), interpolation=cv2.INTER_LINEAR); h, w = s.shape[:2]
    q = turn(s, -r) if abs(r) > .05 else s; g = math.radians(r); return over(im.copy(), q, x + math.sin(g) * h / 2, y - math.cos(g) * h / 2, a)
def step(t, f=2.2): return abs(math.sin(t * f * math.pi))
def eyes(im, L, skin, px=0., py=0., b=0., iris=(34, 44, 62), pr=.42, lw=2.2):
    for x, y, rx, ry in L: im = eye(im, x, y, rx, ry, px, py, pr, b, skin=skin, iris=iris, lw=lw)
    return im
def bl(t, *at): return max([bump(t, a, .055) for a in at] + [0.])
def talk(im, x, y, w, h, skin, v, sad=0., teeth=True): im = P.skin(im, [ell(x, y, w * .62, h * .62)], skin); return mouth(im, x, y, w * .9, 2 + h * v, sad=sad, teeth=teeth and v > .25)
def fires(im, t, B, f=1.7):
    for i, (x, y, rx, ry) in enumerate(B): im = sway(im, (x, y, rx, ry), 7, t + i * .37, f, 60, .5)
    k = .05 + .035 * math.sin(t * 11) + .02 * math.sin(t * 17.3); return light(im, B[0][0], B[0][1], B[0][3] * 3, (60, 150, 255), k)
def puffs(im, t, x, y, n=9, r0=20, r1=95, col=(170, 196, 214), T=.9, a=.75, seed=3):
    if t < 0 or t > T: return im
    r = np.random.default_rng(seed); u = t / T; o = im.copy()
    for i in range(n): g = r.uniform(0, 6.28); v = r.uniform(.3, 1) * r1 * 1.25 * (1 - (1 - u) ** 2); R = r0 + r.uniform(.5, 1) * (r1 - r0) * u; o = over(o, blob(int(R / 4) * 4 + 4, col), x + math.cos(g) * v, y + math.sin(g) * v * .6 - 26 * u)
    return cv2.addWeighted(o, min(1, a * 1.2) * (1 - u) ** .8, im, 1 - min(1, a * 1.2) * (1 - u) ** .8, 0)
@functools.lru_cache(200)
def blob(R, col): y, x = np.mgrid[-R:R + 1, -R:R + 1].astype(np.float32) / R; d = np.hypot(x, y); a = np.clip((1 - d) * 7, 0, 1); s = np.clip(1.06 - .30 * np.clip((x + y) * .7 + .15, 0, 1), 0, 1.1); return np.dstack([(np.float32(col[::-1])[None, None] * s[..., None]).clip(0, 255), a * 255]).astype(np.uint8)
def sparks(im, t, x, y, n=16, w=130, h=420, seed=2):
    r = np.random.default_rng(seed); o = im.copy()
    for i in range(n): u = (t * r.uniform(.35, .8) + r.random()) % 1; X = x + r.uniform(-w, w) * (.4 + u) + 14 * math.sin(t * 5 + i); cv2.circle(o, (int(X), int(y - h * u)), 1 + int(3 * (1 - u)), (70, 170 + int(60 * (1 - u)), 255), -1, cv2.LINE_AA)
    return o
def soft(n, s=9, k=.8): return _soft(n, s, k)
@functools.lru_cache(None)
def _soft(n, s, k): im = I(n) if isinstance(n, str) and "/" not in n and os.path.exists(f"{I_}{n}.jpg") else F.img(n); return (cv2.GaussianBlur(im, (0, 0), s) * k).astype(np.uint8)
def shake(t, t0, a=14): k = t - t0; return (a * math.exp(-k * 7) * math.sin(k * 80), a * .8 * math.exp(-k * 7) * math.cos(k * 67)) if k > 0 else (0, 0)
SK_Q = (124, 170, 226)
# ================================================================ opening
FX4 = (188, 489, 791, 1092); FA = ("Q-FACE", "B-FACE", "C-FACE", "W-FACE")
@functools.lru_cache(None)
def wall_():
    """The hall without its four frames: every frame is replaced by the wall next to it."""
    im = I("L-STAGE1").copy(); m = pmask(*[[(x - 126, 108), (x + 124, 108), (x + 124, 462), (x - 126, 462)] for x in FX4]); return P.fill(im, m, 1.5, 5)
@functools.lru_cache(None)
def frame4(i, e):
    c = I("L-STAGE1")[114:452, FX4[i] - 122:FX4[i] + 122].copy(); s = sp(FA[i], e); k = 1.2 * min((190 if i == 0 else 178) / s.shape[1], 262 / s.shape[0]); s = cv2.resize(s, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); q = light(c, 122, 150, 120, (80, 150, 230), .16)
    q = over(q.copy(), s, 122, 318 - s.shape[0] / 2); m = np.zeros(c.shape[:2], np.float32); cv2.rectangle(m, (31, 34), (211, 300), 1, -1)
    if i == 0: pass
    m = cv2.GaussianBlur(m, (0, 0), .8)[..., None]; q = (c * (1 - m) + q * m).astype(np.uint8); return np.dstack([q[..., ::-1], np.full(q.shape[:2], 255, np.uint8)])
def stage(t, ex, drop=None, sw=0.):
    im = wall_(); im = fires(im, t, [(338, 282, 12, 24), (640, 282, 12, 24), (942, 282, 12, 24)], 1.1)
    for i, x in enumerate(FX4):
        u = 1. if drop is None else back(seg(t, drop[i], drop[i] + .34))
        if u <= 0: continue
        r = sw * math.sin(t * 3 + i) + (0 if drop is None else 5 * math.exp(-max(0, t - drop[i] - .2) * 5) * math.sin((t - drop[i]) * 22)); im = shadow(im, x + 8, 292, 130, 170, .3); im = spr(im, frame4(i, ex[i]), x, 283 - 520 * (1 - u), 1, r)
    return im
def O001(t, d): T = [.10, .42, .74, 1.06]; z = 1.0 + .06 * ease(t / d); s = sum(shake(t, a + .2, 6)[1] for a in T); return cam(stage(t, (1, 1, 1, 1), T), z, 640, 330 + s)
def O002(t, d): return flies(cam(vf("a", t * 2.6 / d), 1.02 + .10 * ease(t / d), 700, 380), t, 8, (120, 260, 1400, 330), .33)
def barrel(t, d):
    im = I("B-BARREL1"); w = 6 * osc(t, .9); im = warp(im, [(640, 470, 110, 130, 7 * osc(t, .8), 0), (300, 230, 150, 160, -8 * ease(seg(t, .1, .5)), 3 * osc(t, 2.6)), (985, 230, 150, 160, 8 * ease(seg(t, .1, .5)), 3 * osc(t, 2.6, 1))])
    c = lay("B-BARREL1", [(500, 148), (524, 160), (566, 150), (598, 172), (634, 116), (680, 170), (708, 150), (740, 178), (778, 150), (742, 290), (690, 288), (650, 280), (600, 284), (532, 290)], 5); im = put(im, c, mat((640, 290), 3.2 * osc(t, .9), dy=-5 * abs(osc(t, .9))))
    for x, y0, p in ((642, 632, 0.), (492, 515, .35), (781, 556, .6), (733, 556, .15)):
        u = (t / 1.0 + p) % 1.; im = P.draw(im, (x - 10, y0 - 10, x + 10, 719), lambda dd, q, u=u: dd.polygon(q(ell(x, y0 + (708 - y0) * u ** 2, 4.6, 8 + 5 * u)), fill=(74, 26, 20), outline=INK)) if u < .98 else im
    return im
def O003(t, d): return cam(barrel(t, d), 1.32 - .27 * ease(t / d), 640, 300 + 40 * ease(t / d))
DOCS = [(90, 175, 0), (212, 185, 1), (45, 255, 2), (205, 255, 3), (335, 270, 4), (115, 340, 5), (260, 400, 6), (930, 265, 7), (1075, 215, 8), (1190, 150, 9), (1215, 255, 10), (985, 330, 11), (1045, 430, 12), (1165, 350, 13)]
def bed(t, d):
    im = warp(I("C-BED1"), [(x, y, 52, 62, (1 if x < 640 else -1) * (3 + 5 * osc(t, 1.7 + .13 * i, i)), 5 * osc(t, 2.4 + .11 * i, i * 1.7)) for x, y, i in DOCS] + [(410, 330, 46, 60, 8 * osc(t, 1.4), 6 * osc(t, 1.9)), (860, 330, 46, 60, -8 * osc(t, 1.5, 1), 6 * osc(t, 1.7, 1)), (430, 210, 45, 45, 9 * osc(t, 1.2, 2), 5), (832, 210, 45, 45, -9 * osc(t, 1.1), 5), (640, 400, 120, 200, 0, 2 * osc(t, .6))])
    look = (-.8 if t % 1.4 < .7 else .8) * ease(seg(t, .25, .4)); return eyes(im, [(613, 218, 15, 13), (664, 218, 15, 13)], (150, 190, 236), look, 0, bl(t, .95, 1.9), iris=(30, 44, 70), pr=.46)
def O004(t, d): return cam(bed(t, d), 2.7 - 1.68 * ease(seg(t, .25, d * .72)), 640, 245 + 115 * ease(seg(t, .25, d * .72)))
def tomb1(t, d):
    im = warp(I("W-TOMB1"), [(785, 310, 60, 75, 2, 4 * osc(t, 1.3)), (925, 200, 60, 60, 4 * osc(t, 1.1), 3 * osc(t, .9)), (1070, 215, 60, 60, -4 * osc(t, 1.0), 3 * osc(t, 1.2)), (700, 485, 90, 30, 0, 9 * bump(t, .9, .25) + 9 * bump(t, 1.7, .25)), (360, 330, 190, 90, 0, 0)])
    im = fires(im, t, [(114, 230, 14, 32), (622, 215, 14, 32), (1200, 225, 14, 32)], 1.1); lk = (-.9, -.2) if t < d * .45 else (-.5, 1.) if t < d * .75 else (0, 0)
    return eyes(im, [(766, 305, 11, 11), (795, 305, 11, 11)], (120, 150, 214), *lk, bl(t, d * .45, d * .75), pr=.4, lw=2)
def O005(t, d): u = ease(seg(t, d * .30, d * .62)); return cam(tomb1(t, d), 1.75 - .25 * u - .45 * ease(seg(t, d * .7, d)), 400 + 300 * u - 60 * ease(seg(t, d * .7, d)), 230 + 260 * u - 100 * ease(seg(t, d * .7, d)))
def O006(t, d): T = [.35, .60, .85, 1.10]; return cam(stage(t, [4 if t > a else 1 for a in T], sw=.5), 1.05 + .07 * ease(t / d), 640, 320)
@functools.lru_cache(None)
def finger(): return np.array(Image.fromarray(sp("HANDS1", 0)).rotate(-90, expand=True))
def point(t, xs, u):
    k = min(len(xs) - 1.001, u * (len(xs) - 1)); i = int(k); return xs[i] + (xs[i + 1] - xs[i]) * ease((k - i) / .55 if k - i < .55 else 1)
def O007(t, d):
    im = stage(t, (0, 0, 0, 0), sw=.4); x = point(t, FX4, seg(t, .2, d * .95)); im = light(im, x, 280, 170, (90, 190, 255), .2); return cam(spr(im, finger(), x, 560 + 10 * osc(t, 2.1), 1.05), 1.03, 640, 360)
def O008(t, d):
    im = stage(t, (0, 0, 0, 0), sw=.4); x = point(t, (1092, 1092, 489, 188, 791), seg(t, 0, d * .92)); im = light(im, x, 280, 170, (90, 190, 255), .2); return cam(spr(im, finger(), x, 560 + 14 * osc(t, 3), 1.05, 9 * osc(t, 1.4)), 1.10, 640, 380)
def tb(t): return light(table(t), 960, 540, 760, (90, 180, 255), .28)
def O009(t, d):
    r = tb(t)
    for i in range(3): u = back(seg(t, .08 + .2 * i, .42 + .2 * i)); r = over(r, turn(big("back"), (-7, 2, 8)[i] + 160 * (1 - u), .80), 960 + 520 * (i - 1) + (-1500, 0, 1500)[i] * (1 - u), 540 - (0, 1000, 0)[i] * (1 - u) + 8 * osc(t, .7, i)) if u > 0 else r
    return r
def O010(t, d):
    r = cam(stage(t, (0, 0, 0, 0)), 1.0, 640, 360)
    for i in range(12):
        a = .15 + .07 * i; u = seg(t, a, a + .24)
        if u > 0: j, k = i // 3, i % 3; r = over(r, turn(score(("silly", "slow", "back")[k]), (-9, 1, 10)[k] + 60 * (1 - u), .42 + .5 * (1 - u)), FX4[j] * 1.5 + 86 * (k - 1), 790 + (6, 0, 8)[k] - 300 * (1 - u) ** 1.5, min(1, u * 3))
    return r
def rule(t, d, kind, side):
    r = tb(t); u = ease(seg(t, .12, .5)); r = over(r, turn(flip(big("back"), big(kind), u), 2 * osc(t, .5) + 2, .98 + .1 * math.sin(math.pi * u)), 960 - 420 * side, 540 - 40 * math.sin(math.pi * u)); return r
@functools.lru_cache(None)
def dial(kind):
    p = Pad(620, 420, 2); p.shape(ell(310, 330, 270, 270, a0=180, a1=360) + [(580, 372), (40, 372)], (246, 230, 198), 6, (8, 10), .8, 1.03, .05)
    for i in range(11): a = math.pi * (1 - i / 10); p.line([(310 + 215 * math.cos(a), 330 - 215 * math.sin(a)), (310 + 246 * math.cos(a), 330 - 246 * math.sin(a))], 7 if i % 5 == 0 else 4, (92, 22, 52)); i % 5 or kind == "m" or p.text(310 + 176 * math.cos(a), 330 - 176 * math.sin(a), str(i), 64, (92, 22, 52))
    if kind == "m": p.line([(310 + 200 * math.cos(a), 330 - 200 * math.sin(a)) for a in np.linspace(1.0, .06, 20)], 24, (196, 34, 44)); p.text(136, 318, "LOW", 50, (92, 22, 52)); p.text(452, 318, "HIGH", 50, (196, 34, 44))
    return p.out()
def needle(r, x, y, v, k=1.):
    a = math.pi * (1 - v / 10); c = (x, y + 120 * k); e = (c[0] + 210 * k * math.cos(a), c[1] - 210 * k * math.sin(a)); r = r.copy(); cv2.line(r, tuple(map(int, c)), tuple(map(int, e)), (14, 8, 20), int(22 * k), cv2.LINE_AA); cv2.line(r, tuple(map(int, c)), tuple(map(int, e)), (48, 36, 190), int(12 * k), cv2.LINE_AA); cv2.circle(r, tuple(map(int, c)), int(26 * k), (14, 8, 20), -1, cv2.LINE_AA); cv2.circle(r, tuple(map(int, c)), int(17 * k), (70, 170, 230), -1, cv2.LINE_AA); return r
def ruled(t, d, kind, side, f):
    r = rule(t, d, kind, side); u = back(seg(t, .25, .6)); x = 960 + 400 * side; r = over(r, turn(dial(kind), 0, 1.12 * max(.05, u)), x, 470) if u > 0 else r; return needle(r, x, 470, f(t), 1.12) if u > .95 else r
def O011(t, d): return ruled(t, d, "silly", 1, lambda t: 5 + 5 * math.sin(t * 5))
def O012(t, d): return ruled(t, d, "slow", -1, lambda t: 10 * ease(seg(t, .6, d)) ** 1.5)
def O013(t, d): return ruled(t, d, "after", 1, lambda t: 5 + 1.2 * math.sin(t * 13) + 3.6 * math.sin(t * 2.1))
def _r(v, a): a = math.radians(a); return v[0] * math.cos(a) + v[1] * math.sin(a), -v[0] * math.sin(a) + v[1] * math.cos(a)
@functools.lru_cache(None)
def hamm(): return np.ascontiguousarray(sp("PROP-SKULL", 6)[:, ::-1])
def O014(t, d):
    r = tb(t); u = ease(seg(t, .3, .8)); T = d * .56; hit = sum(math.exp(-max(0, t - T - .28 * i) * 16) * (t > T + .28 * i) for i in range(3)); r = over(r, turn(flip(big("after"), big("back"), u), -2 + 2 * hit, .82), 960, 690 + 14 * hit)
    if t > T - .5:
        k = min(3, int(max(0, t - T) / .28) + (t > T)); ny = 345 + 14 * k - 42; r = over(r, turn(nail(), 3, 2.1), 960, ny - (0 if k else 500 * (1 - ease(seg(t, T - .5, T - .2))))); h = t - T; a = 48 * (1 - max([math.exp(-((h - .28 * i) / .075) ** 2) for i in range(3)])); top = ny - 66
        if t < T + 1.0: f, g = _r((-186, -138), 70), _r((170, 220), 70); w = 500 * ease(seg(t, T + .72, T + 1.0)); px, py = 960 - f[0] + g[0], top - f[1] + g[1]; c = _r((170, 220), 70 - a); r = over(r, turn(hamm(), 70 - a, 2.4), px - c[0] + w, py - c[1] - w)
    return r
def O015(t, d): g = 10 * math.sin(t * 62) * (seg(t, .25, .5)) * (1 if (t % 1.1) < .75 else .2); z = 1.0 + .22 * ease(t / d); r = light(tb(t), 960, 540, 420, (60, 90, 255), .20 + .12 * math.sin(t * 7)); r = over(r, turn(big("back"), -2 + g * .6, z), 960 + g, 560); return over(r, turn(nail(), 3 + g, 2.1 * z), 960 + g, 560 - 350 * z)
# ================================================================ Qin 1: who he was
def name_(r, t, big, small, t1): u = ease(seg(t, .15, .5)) * (1 - ease(seg(t, t1, t1 + .3))); c = F.card(big, small); return over(r, c, -c.shape[1] / 2 + u * c.shape[1], 905) if u > 0 else r
def Q001(t, d): return name_(N.c(min(t * .5, 1.3), .5), t, "QIN SHI HUANG", "First Emperor of China", d - .3)
@functools.lru_cache(None)
def boy_():
    im = I("q_boy"); sh = [lay("q_boy", p, 5) for p in ([(530, 540), (560, 528), (588, 545), (596, 585), (580, 600), (545, 585)], [(690, 585), (700, 545), (725, 528), (752, 540), (746, 575), (712, 598)])]
    cr = lay("q_boy", [(497, 188), (590, 134), (690, 136), (780, 184), (765, 194), (770, 205), (690, 205), (680, 182), (640, 172), (600, 180), (590, 208), (505, 205)], 5); return im, sh, cr
def Q002(t, d):
    im, sh, cr = boy_(); im = im.copy(); im = fires(im, t, [(150, 320, 42, 55), (1130, 320, 42, 55)]); im = P.draw(im, (520, 520, 760, 605), lambda dd, q: [dd.polygon(q(ell(x, 566, 34, 34)), fill=(58, 34, 14)) for x in (562, 720)])
    im = P.draw(im, (540, 500, 740, 566), lambda dd, q: [dd.polygon(q([(x - 24, 520), (x + 24, 520), (x + 20, 552), (x - 20, 552)]), fill=(120, 24, 30)) for x in (566, 718)])
    for L_, x, s in zip(sh, (566, 716), (0, math.pi)): im = put(im, L_, mat((x, 500), 15 * math.sin(t * 5.2 + s)))
    im = eyes(im, [(614, 230, 13, 12), (658, 230, 13, 12)], SK_Q, .7 * osc(t, .45), -.9 * ease(seg(t, .9, 1.1)), bl(t, .55, 1.6), pr=.5); s = 15 * back(seg(t, .75, .95)) + 17 * back(seg(t, 1.25, 1.45)); im = put(im, cr, mat((640, 190), 2.5 * osc(t, .7) + 4 * seg(t, .75, .95), dy=s)); return cam(im, 1.02 + .62 * ease(seg(t, .3, d)), 640, 360 - 90 * ease(seg(t, .3, d)))
def Q003(t, d): return N.c(.80 + t * (3.3 - .8) / d, .5)
def Q004(t, d):
    r = N.c(3.3 + t, .5); X, Y = np.meshgrid(np.arange(1920), np.arange(1080)); h = cv2.cvtColor(r, cv2.COLOR_BGR2HSV); g = np.clip((np.hypot((X - 950), (Y - 930) * 2.3) / 1000 - 0) * -1 + 1.15 * ease(seg(t, .15, d * .55)), 0, .12) / .12 * (Y > 800) * np.clip((Y - 800) / 30, 0, 1); m = np.exp(-(((X - 960) / 640.) ** 4 + ((Y - 935) / 130.) ** 4))
    g = cv2.GaussianBlur((g * m).astype(np.float32), (0, 0), 3)[..., None]; l = r.astype(np.float32).mean(2, keepdims=True); r = (r * (1 - g * .85) + np.clip(l * np.float32([.42, .40, 1.45]), 0, 255) * g * .85).astype(np.uint8); return label(r, t, "ONE CHINA, 221 BC", y=960, t0=d * .5)
@functools.lru_cache(None)
def crown_():
    im = I("q_crown"); em = lay("q_crown", [(612, 252), (636, 236), (664, 252), (690, 285), (700, 330), (694, 370), (760, 400), (830, 470), (836, 719), (438, 719), (445, 600), (470, 460), (580, 392), (578, 330), (590, 290)], 7)
    M = pmask([(300, 0), (975, 0), (972, 30), (940, 130), (925, 180), (860, 208), (760, 222), (640, 226), (500, 220), (400, 205), (340, 165), (333, 70)]); a = cv2.GaussianBlur(M, (0, 0), 1.); c = np.dstack([im * (a[..., None] / 255.), a]).astype(np.float32)
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); q = im.astype(np.int32); gold = ((q[..., 2] - q[..., 0] > 95) & (q[..., 2] > 150) | (im.max(2) < 52)) & (F.YY > 205) & (F.YY < 298) & (((F.XX > 335) & (F.XX < 545)) | ((F.XX > 735) & (F.XX < 932))); beads_ = cv2.GaussianBlur(gold.astype(np.uint8) * 255, (0, 0), .7); b = np.dstack([im * (beads_[..., None] / 255.), beads_]).astype(np.float32)
    bg = P.fill(im, np.maximum(M, pmask([(335, 150), (935, 150), (935, 300), (335, 300)])), 2, 9); return bg, c, b, em
def tips(im, M):
    """The points of the crown: the painting ends at the band, so they are drawn on and move with it."""
    f = lambda x, y: tuple((M @ np.array([x, y, 1.]))[:2]); Q = []; n = 9
    for i in range(n): x0, x1 = 306 + 668 * i / n, 306 + 668 * (i + 1) / n; m = (x0 + x1) / 2; yb = 26; Q += [f(x0, yb + 6), f(x0, yb - 34), f(m, yb - 118 - 34 * math.sin(math.pi * (i + .5) / n))]
    Q += [f(974, yb - 34), f(974, yb + 14), f(640, 60), f(306, yb + 14)]; ys = [q[1] for q in Q]; b = (180, max(0, min(ys) - 30), 1100, max(ys) + 20)
    if b[3] <= 12: return im
    def dr(dd, q):
        dd.polygon(q(Q), fill=(222, 160, 58)); dd.line(q(Q + Q[:1]), fill=INK, width=6 * dd.S, joint="curve")
        for i in range(n): m = 306 + 668 * (i + .5) / n; a = f(m, 26 - 118 - 34 * math.sin(math.pi * (i + .5) / n)); dd.polygon(q(ell(a[0], a[1], 9, 9)), fill=(186, 40, 52), outline=INK); c_ = f(m, 0); dd.polygon(q(ell(c_[0], c_[1], 8, 12)), fill=(92, 56, 120), outline=INK)
    return P.draw(im, b, dr, 2)
def Q005(t, d):
    bg, c, b, em = crown_(); dy = 14 * osc(t, .8) - 12; im = put(bg, c, mat((640, 200), 1.4 * osc(t, .9), dy=dy)); im = put(im, b, mat((640, 60), 1.4 * osc(t, .9) + 2.5 * osc(t, 1.6), dy=dy)); im = put(im, em); im = warp(im, [(280, 180, 60, 60, 0, dy * .8), (985, 180, 60, 60, 0, dy * .8), (640, 320, 90, 80, 0, -5 * ease(seg(t, .4, .7)))]); im = warp(im, [(345, 150, 40, 60, 0, dy * .7), (930, 150, 40, 60, 0, dy * .7)])
    im = eyes(im, [(618, 318, 13, 11), (656, 318, 13, 11)], SK_Q, 0, -1, bl(t, .5), pr=.42); return cam(im, 1.0 + .10 * ease(t / d), 640, 330)
def Q006(t, d):
    bg, c, b, em = crown_(); T = d * .42; u = seg(t, T - .22, T) ** 2; k = max(0, t - T); q = math.exp(-k * 7) * math.cos(k * 24) if k > 0 else 0; dy = 178 * u - 10 * q * (k > 0); lean = 5 * ease(seg(t, T + .55, T + .95)) + 1.2 * osc(t, 1.4) * (k > .9); S = mat((640, 640), lean, 1, 1 - .055 * u * (1 - .4 * q)); im = bg; M = chain(S, mat((640, 200), 0, .62, dy=dy + 40 * u)); im = tips(im, M); im = put(im, c, M); im = put(im, b, chain(S, mat((640, 60), 3 * osc(t, 2), .62, dy=dy + 40 * u + 20))); im = put(im, em, S)
    band = c.copy(); band[96:] = 0; hd = np.exp(-((F.XX - 640) / 130.) ** 6)[..., None] * 0
    im = put(im, band, M); A = [tuple(S @ np.array([x, y, 1.])) for x, y in ((618, 318), (656, 318))]; im = eyes(im, [(x, y, 13, 11) for x, y in A], SK_Q, 0, -.9, 0, pr=.40) if u < .5 else im; s = shake(t, T, 12); im = puffs(im, t - T, 640, 300, 8, 10, 50, (120, 190, 235)); return cam(im, 1.55 + .72 * u, 640 + s[0], 350 + 8 * u + s[1])
@functools.lru_cache(None)
def papers():
    o = []; r = np.random.default_rng(5)
    for i in range(4):
        p = Pad(230, 300, 2); p.shape([(14, 12), (214, 18), (208, 284), (18, 280)], (244, 226, 188), 5, (6, 8), .84, 1.04, .06); c = ((180, 40, 40), (40, 80, 150), (50, 120, 60), (30, 16, 24))[i]
        for a in range(3):
            for b in range(2):
                x, y = 72 + 84 * b, 66 + 84 * a
                if i == 0: p.line([(x - 22, y - 20), (x + 22, y - 20), (x, y + 24), (x - 22, y - 20)], 6, c)
                elif i == 1: p.line([(x + r_ * math.cos(w), y + r_ * math.sin(w)) for r_, w in ((24 - 1.1 * j, j * .55) for j in range(20))], 6, c)
                elif i == 2: [p.line([(x - 20, y - 20 + 18 * j), (x, y - 8 + 18 * j), (x + 20, y - 20 + 18 * j)], 6, c) for j in range(3)]
                else: p.line([(x - 24, y - 16), (x + 24, y - 16)], 7, c); p.line([(x, y - 28), (x, y + 26)], 7, c); p.line([(x - 20, y + 24), (x, y - 14), (x + 20, y + 24)], 7, c)
        o.append(p.out())
    return o
@functools.lru_cache(None)
def coin_():
    """The coin with an open hole in the middle."""
    s = sp("q_prop", 2).copy(); h, w = s.shape[:2]; m = ((s[..., :3].min(2) > 150) * (np.hypot(*np.meshgrid(np.arange(w) - w / 2, np.arange(h) - h / 2)) < w * .2)).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)); s[..., 3] = (s[..., 3] * (1 - cv2.GaussianBlur(m.astype(np.float32), (0, 0), .7))).astype(np.uint8); return s
def Q007(t, d):
    T = d * .5; im = (soft("q_dagger", 7, .62)).copy(); r = cam(im, 1.1); r = light(r, 960, 540, 600, (90, 190, 255), .3)
    if t < T:
        u = ease(seg(t, .35, T - .55)); k = seg(t, T - .6, T - .5); q = [(0, -640, -230), (1, 620, -260), (0, 600, 270), (1, -610, 250), (0, 0, -380), (1, 0, 390)]
        if k < 1: 
            for j, (i, x, y) in enumerate(q): a = 1 - u; r = over(r, turn(sp("q_prop", i), j * 60 + 260 * u * (1 if j % 2 else -1), 1.55 - .8 * u), 960 + x * a, 540 + y * a)
        if k > 0: z = back(seg(t, T - .6, T - .25)); r = light(r, 960, 540, 520, (140, 220, 255), .9 * math.exp(-max(0, t - T + .55) * 5)); r = over(r, turn(coin_(), 0, max(.05, 3.0 * z)), 960, 540)
        return label(r, t, "ONE MONEY", y=990, t0=T - .5, t1=T - .1)
    k = t - T; ps = papers(); u = ease(seg(k, .25, .55))
    for i in range(3): w = abs(math.cos(math.pi * u)); s = turn(ps[i] if u < .5 else ps[3], 0, 2.0); s = cv2.resize(s, (max(3, int(s.shape[1] * w)), s.shape[0])); r = over(r, turn(s, (-5, 2, 6)[i]), 960 + 540 * (i - 1), 500 + 10 * osc(t, .8, i))
    return label(r, k, "ONE WAY OF WRITING", y=990, t0=.5)
def tube(): return _tube()
@functools.lru_cache(None)
def _tube(): p = Pad(150, 46, 3); p.shape([(16, 6), (140, 6), (140, 40), (16, 40)], (190, 148, 92), 4, (3, 6)); p.shape(ell(16, 23, 10, 17), (120, 82, 50), 4, (2, 3)); [p.line([(x, 8), (x, 38)], 3) for x in (60, 100)]; return p.out()
def Q008(t, d):
    im = warp(I("q_books"), [(320, 230, 90, 110, 2.5 * math.sin(t * 40), 0), (340, 440, 120, 90, 1.5 * math.sin(t * 37), 0), (940, 330, 100, 120, -8 * bump(t, .3, .16), 0), (1090, 360, 110, 120, -9 * bump(t, 1.0, .16), 0)]); im = fires(im, t, [(660, 330, 140, 210), (560, 470, 70, 90), (770, 470, 70, 90)], 1.9)
    for t0, x0 in ((.32, 880), (1.02, 1010), (1.55, 880)):
        u = seg(t, t0, t0 + .5)
        if 0 < u < 1: im = spr(im, tube(), x0 - (x0 - 670) * u, 360 - 420 * u * (1 - u) + 40 * u, 1, -400 * u)
        im = sparks(im, t, 660, 460, 14, 120, 300, int(t0 * 9)) if 0 < t - t0 - .45 < .5 else im
    im = sparks(im, t, 660, 420, 22); im = eyes(im, [(303, 213, 17, 14), (350, 211, 14, 13)], (150, 186, 226), .8, .2 + .3 * osc(t, 3), bl(t, 1.25), pr=.34); return cam(im, 1.04 + .55 * ease(seg(t, d * .35, d)), 640 - 270 * ease(seg(t, d * .35, d)), 360 - 60 * ease(seg(t, d * .35, d)))
@functools.lru_cache(None)
def emp(): s = items_cast()[0]; return s
@functools.lru_cache(None)
def items_cast():
    im = F.img("cast"); B = [[(118, 88), (215, 56), (300, 56), (378, 95), (376, 138), (310, 145), (300, 200), (350, 225), (422, 350), (412, 480), (385, 540), (386, 672), (120, 676), (125, 590), (85, 440), (85, 350), (130, 250), (210, 190), (200, 145), (125, 140)]]; o = []
    for p in B: L_ = cut("cast", tuple(p), 9); a = L_[..., 3]; ys, xs = np.where(a > 20); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1; q = L_[y0:y1, x0:x1]; c = np.where(q[..., 3:] > 1, q[..., :3] / np.maximum(q[..., 3:] / 255, 1e-3), 0).clip(0, 255); o.append(np.dstack([c[..., ::-1], q[..., 3]]).astype(np.uint8))
    return o
@functools.lru_cache(200)
def empk(h, mir=False): s = emp(); s = s[:, ::-1] if mir else s; return cv2.resize(np.ascontiguousarray(s), None, fx=h / s.shape[0], fy=h / s.shape[0], interpolation=cv2.INTER_AREA)
def throne(t): return fires(I("P-THRONE1"), t, [(228, 330, 55, 70), (1078, 330, 55, 70)])
def Q009(t, d):
    im = throne(t); T = d * .52; im = stand(im, empk(330, 1 if (t % 1.0) > .5 and t < T else 0), 645, 520); nod = lambda k: sum(bump(t, T + .16 + .42 * j + k, .11) for j in range(3))
    for i, (j, x) in enumerate(((0, 175), (3, 365), (1, 505), (4, 790), (5, 935), (2, 1105))): n = nod(.012 * i); im = stand(im, scaled("COURT1", j, (400, 380, 390, 350, 380, 270)[i]), x, 700, 0, 1 - .10 * n)
    return cam(im, 1.5 - .47 * ease(seg(t, d * .3, d * .5)), 640, 330 + 50 * ease(seg(t, d * .3, d * .5)))
def ROW(): return [(640 + s * (105 + 92 * i) * (.90 ** i), 640 - 190 * (1 - .84 ** (i + 1)), 400 * .86 ** (i + 1)) for i in range(11) for s in (-1, 1)]
def emperors(im, t, n, fall=None, a=1.):
    L_ = [(640, 672, 420)] + ROW(); L_ = list(enumerate(L_))[:n]
    for i, (x, y, h) in reversed(L_):
        ap = a if not callable(a) else a(i)
        if ap <= .02: continue
        r = 0 if fall is None else fall(i); im = stand(im, empk(int(h), i % 2 == 1), x, y, r, 1 + .012 * osc(t, 1.2, i), .4, ap)
    return im
def Q010(t, d):
    n = 1 + int(22 * ease(seg(t, .5, d * .8))); im = emperors(throne(t), t, n); return label(cam(im, 1.38 - .36 * ease(seg(t, .4, d * .85)), 640, 400), t, "10,000 GENERATIONS", y=985, t0=d * .5)
def Q011(t, d): im = emperors(throne(t), t, 23, a=lambda i: 1. if i < 3 else 1 - ease(seg(t, .25 + .045 * (22 - i), .55 + .045 * (22 - i)))); return label(cam(im, 1.02 + .14 * ease(t / d), 640, 410), t, "REMEMBER: 10,000", y=985, t0=.0)
EY = [(150, 330, 13), (262, 300, 9), (330, 400, 10), (430, 330, 7), (505, 345, 5), (1130, 320, 13), (1010, 390, 11), (930, 300, 9), (850, 350, 7), (775, 345, 5), (90, 470, 12), (1190, 480, 12), (395, 250, 7), (895, 420, 8)]
def Q012(t, d):
    im = I("P-CORRIDOR"); h = 250 + 110 * t / d; im = light(im, 640, 420, 260, (90, 190, 255), .20 + .02 * osc(t, 5)); im = stand(im, empk(int(h // 6 * 6), (t % .9) > .45), 640, 560 + 60 * t / d, 2 * osc(t, 1.1), 1, .6)
    for i, (x, y, r) in enumerate(EY):
        o = seg(t, .35 + .09 * i, .43 + .09 * i) * (1 - bl(t, 1.5 + .13 * (i % 5)))
        if o > .05: im = P.draw(im, (x - 3 * r, y - 2 * r, x + 3 * r, y + 2 * r), lambda dd, q: [(dd.polygon(q(ell(x + s * r * 1.15, y, r, r * .72 * o)), fill=(250, 232, 120)), dd.polygon(q(ell(x + s * r * 1.15 + (r * .45 if x < 640 else -r * .45), y, r * .34, r * .55 * o)), fill=(30, 8, 20))) for s in (-1, 1)])
    return cam(im, 1.02 + .08 * t / d, 640, 370)
def dag(t, d, u=0., look=0., big_=0.):
    im = warp(I("q_dagger"), [(355, 300, 100, 110, 2.2 * math.sin(t * 31), 2 * osc(t, 1.3)), (900, 210, 170, 130, -8 * big_, 3 * osc(t, .7)), (930, 590, 100, 60, 10 * u, 0)])
    for i, (x, y) in enumerate(((318, 330), (398, 265), (352, 262), (427, 335))): k = (t * .9 + i * .27) % 1; im = P.draw(im, (x - 8, y - 10, x + 8, y + 100), lambda dd, q: dd.polygon(q(ell(x, y + 70 * k * k, 3.6, 6)), fill=(206, 232, 246), outline=INK))
    return im
def Q013(t, d): u = ease(seg(t, d * .35, d * .9)); return cam(eyes(dag(t, d), [(363, 304, 12, 8), (408, 316, 10, 8)], (140, 178, 220), .9, -.8 if d * .3 < t < d * .5 else .6, .2 + .8 * bl(t, .5, 1.5), pr=.5, lw=1.8), 1.7 - .55 * u, 380 + 230 * u, 330 + 60 * u)
def Q014(t, d):
    T = d * .40; u = back(seg(t, T, T + .3)); im = dag(t, d, u, 0, u)
    if t > T: g = sp("q_prop", 6); im = spr(im, g, 905 - 250 * u, 575 - 20 * math.sin(math.pi * min(1, u)), .95, 90 + 6 * math.exp(-(t - T) * 3) * math.sin(t * 30)); q = bump(t, T + .5, .16); im = light(im, 600, 560, 90, (230, 250, 255), .9 * q)
    im = eyes(im, [(866, 206, 15, 9 + 8 * u), (910, 196, 15, 9 + 8 * u)], SK_Q, -.7, .8, bl(t, T - .3), pr=.42 - .1 * u, lw=2.4); z = ease(seg(t, T + .1, T + .5)); return cam(im, 1.25 + .18 * z, 720 + 60 * z, 420 - 10 * z)
@functools.lru_cache(None)
def giant_():
    im = I("q_giant").copy(); m = pmask([(660, 95), (850, 0), (870, 20), (680, 105)]); im = P.fill(im, m, 1.5, 9); L_ = cut(im, tuple([(155, 0), (585, 0), (582, 60), (560, 150), (518, 185), (480, 160), (420, 152), (300, 132), (262, 120), (250, 60), (175, 58), (155, 30)]), 0)
    car = cut(im, tuple([(742, 330), (760, 318), (800, 320), (850, 316), (868, 280), (850, 258), (935, 228), (985, 212), (1110, 232), (1116, 250), (1100, 262), (1104, 366), (1140, 400), (1140, 500), (1105, 515), (940, 522), (850, 495), (775, 470), (745, 385)]), 7); return im, L_, car
def Q015(t, d):
    im, w, car = giant_(); im = put(im, car, mat((1000, 510), .5 * osc(t, 3), 1 + .05 * t / d, dx=-14 * t / d, dy=2.4 * osc(t, 3.3) + 3 * t / d)); u = 1.6 * math.sin(t * 34) * ease(seg(t, .3, .8)); im = warp(im, [(380, 70, 260, 130, u, -10 * ease(seg(t, .2, .6)) + abs(u)), (400, 270, 100, 90, 0, 3 * osc(t, 2))])
    im = eyes(im, [(396, 266, 15, 9), (450, 263, 13, 9)], (96, 146, 212), .95, .1, bl(t, .8, 2.3), pr=.5); return cam(im, 1.45 - .42 * ease(seg(t, .2, d * .65)), 430 + 200 * ease(seg(t, .2, d * .65)), 280 + 80 * ease(seg(t, .2, d * .65)))
def Q016(t, d):
    T = d * .36
    if t < T:
        im, w, car = giant_(); u = seg(t, .12, T); im = put(im, car); im = warp(im, [(380, 70, 260, 150, 26 * ease(u), 24 * ease(u))]) if u < .2 else im
        x, y = 640 * u ** .9, -60 * math.sin(math.pi * u) + 250 * u ** 2; hide = P.fill(im, w[..., 3], 1.5, 5) if u > .2 else im; return cam(put(hide, w, mat((370, 80), 250 * u, 1 - .45 * u, dx=x, dy=y)) if u > .2 else hide, 1.03, 640, 360)
    k = t - T; im = I("q_smash"); s = shake(t, T, 26); g = math.exp(-k * 3); im = warp(im, [(800, 300, 280, 260, 6 * osc(k, 3) * g, -26 * g * abs(osc(k, 2.2))), (1070, 250, 60, 60, 9 * osc(t, 1.2), 5), (250, 240, 90, 110, 3 * math.sin(t * 33) * g, -14 * g)])
    r = np.random.default_rng(4)
    for i in range(11): a, v = r.uniform(-2.8, -.35), r.uniform(300, 760); x, y = 740 + v * math.cos(a) * k, 420 + v * math.sin(a) * k + 700 * k * k; im = spr(im, plank(i % 3), x, y, 1, 300 * k * (1 if i % 2 else -1) + 40 * i) if y < 760 else im
    im = puffs(im, k, 720, 480, 15, 40, 210, (150, 184, 206), 1.3, .9); im = eyes(im, [(248, 246, 16, 15), (287, 246, 13, 14)], (150, 190, 232), 1, .2, bl(t, T + .9), pr=.32); r_ = cam(im, 1.05 + .08 * ease(k), 640 + s[0], 360 + s[1]); f = math.exp(-k * 14); return (r_ * (1 - f) + np.float32([210, 240, 255]) * f).astype(np.uint8)
@functools.lru_cache(None)
def plank(i): p = Pad(130, 40, 2); p.shape([(6, 14), (30, 4), (118, 10), (126, 22), (112, 32), (20, 34)], ((40, 34, 44), (120, 78, 44), (58, 42, 50))[i], 4, (4, 6)); return p.out()
@functools.lru_cache(None)
def coach2():
    s = sp("q_carts", 0); a = s.copy(); w = a.shape[1]; h = a.shape[0]; X = np.arange(w)[None]; a[..., 3] = np.where(X < w * .515, a[..., 3], 0); ys, xs = np.where(a[..., 3] > 40); return np.ascontiguousarray(a[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
def Q017(t, d):
    im = warp(I("q_smash"), [(250, 240, 90, 110, 2 * osc(t, 1.4), 2 * osc(t, 2))]); car = giant_()[2]; u = ease(seg(t, .55, d * .62)); X = 1750 - 830 * u; im = shadow(im, X, 690, 250, 16, .5); im = put(im, car, mat((940, 515), .8 * osc(t, 3) * (1 - u) + 1.5 * bump(t, d * .64, .12), 1.32, dx=X - 940, dy=172 + 3 * osc(t, 4) * (1 - u)))
    q = ease(seg(t, d * .70, d * .78)); wx, wy = X + 1.32 * (1033 - 940), 687 + 1.32 * (301 - 515)
    if q > 0: im = eyes(im, [(wx - 17, wy, 13, 13 * q), (wx + 17, wy, 13, 13 * q)], (24, 14, 18), -.8 if t < d * .88 else .4, .2, bl(t, d * .87), pr=.44)
    im = eyes(im, [(248, 246, 16, 15), (287, 246, 13, 14)], (150, 190, 232), .9, .2, bl(t, .5, d * .7), pr=.32); return label(cam(im, 1.03 + .1 * ease(seg(t, d * .5, d)), 640 + 60 * ease(seg(t, d * .5, d)), 380), t, "THE SPARE", x=560, y=985, t0=d * .5)
def Q018(t, d):
    v = ease(seg(t, .3, .55)); im = warp(I("q_window"), [(675, 350, 120, 160, 5 * osc(t, .8), 3 * osc(t, 1.6)), (735, 285, 40, 22, 0, -9 * ease(seg(t, .9, 1.1))), (715, 385, 50, 22, 5 * v, -4 * v)]); im = eyes(im, [(656, 312, 17, 9), (716, 312, 16, 9)], SK_Q, -.55 + .65 * v, .1, max(.12, bl(t, .3, 1.35)), pr=.55); return cam(im, 1.12 + .42 * ease(t / d), 660 + 20 * ease(t / d), 340 + 3 * osc(t, 3.1), rot=.35 * osc(t, 1.7))
# ================================================================ Qin 2: death, the magician, the fish
def Q019(t, d): return N.m_mirror(t, d)
@functools.lru_cache(None)
def seat1(): return lay("P-THRONE1", [(535, 210), (520, 165), (560, 140), (600, 150), (640, 118), (690, 150), (740, 160), (760, 200), (750, 330), (745, 430), (740, 510), (620, 515), (530, 510), (540, 430)], 7)
@functools.lru_cache(None)
def bones(): 
    s = sp("PROP-SKULL", 0); return s
def Q020(t, d):
    im = (throne(t) * .82).astype(np.uint8); X = 1380 - 1500 * seg(t, 0, d * .72); e = turn(emp(), 0, .9).copy(); e[..., :3] = (10, 4, 14); im = over(im, e, X, 330 + 6 * osc(t, 2.2), .6)
    s = sp("PROP-SKULL", 0); im = over(im, turn(s, 0, .55), X, 330 - e.shape[0] * .36, .0); u = back(seg(t, .5, .8)) - .8 * bump(t, d * .56, .22); hd = turn(sp("Q-FACE", 2), 0, .95); im = spr(im, hd, 645 + 2 * math.sin(t * 43), 290 - 165 * u, 1); im = put(im, seat1()); return cam(im, 1.15 + .35 * ease(seg(t, .3, d)), 645, 270 - 40 * ease(seg(t, .3, d)))
@functools.lru_cache(None)
def brush():
    p = Pad(70, 330, 2); p.shape([(26, 8), (44, 8), (42, 230), (28, 230)], (176, 128, 70), 4, (4, 5)); p.shape(bez([(24, 228), (46, 228), (52, 268), (35, 322), (18, 268)], 8), (26, 16, 28), 3, (4, 5)); return p.out()
@functools.lru_cache(None)
def todo():
    d = np.maximum(np.abs(F.XX - 640) / 640, np.abs(F.YY - 360) / 360); n = cv2.resize(np.random.default_rng(8).normal(0, 1, (30, 54)).astype(np.float32), (1280, 720), interpolation=cv2.INTER_CUBIC); b = (np.float32([150, 196, 226]) * ((1 - .3 * np.clip((d - .6) / .4, 0, 1)) * (1 + .03 * n))[..., None]).clip(0, 255).astype(np.uint8); p = Pad(1280, 720, 2); 
    for i, s in enumerate(("CONQUER EVERYBODY", "BURN THE BOOKS", "DIE")): y = 190 + 175 * i; p.shape([(170, y - 40), (250, y - 40), (250, y + 40), (170, y + 40)], (240, 222, 184), 6, (4, 5), .9, 1.05); p.text(310, y + 4, s, 128, (40, 18, 28), anchor="lm")
    for y in (190, 365): p.line([(182, y), (206, y + 28), (262, y - 48)], 16, (60, 130, 60))
    return over(b.copy(), p.out(), 640, 360)
def Q021(t, d):
    u = ease(seg(t, .55, 1.0)); u2 = ease(seg(t, 1.1, 1.4)); im = todo().copy()
    def ln(v, dy): return [(290 + 150 * w, 540 + dy + 7 * math.sin(w * 9)) for w in np.linspace(0, v, 24)]
    if u > .02: im = P.draw(im, (270, 480, 540, 600), lambda dd, q: dd.line(q(ln(u, 8)), fill=(178, 30, 40), width=15 * dd.S, joint="curve"), 2)
    if u2 > .02: im = P.draw(im, (270, 480, 540, 600), lambda dd, q: dd.line(q(ln(u2, -14)), fill=(178, 30, 40), width=15 * dd.S, joint="curve"), 2)
    x = 290 + 150 * (u if u2 <= 0 else u2) - 60 * (0 < u2 < .1); y = 540 - (0 if .02 < u else 0); lift = 160 * (1 - ease(seg(t, .3, .55))) + 260 * ease(seg(t, 1.45, 1.8)); im = spr(im, brush(), x + 62 + lift, y - 145 - lift, 1, -22); return cam(im, 1.0 + .5 * ease(seg(t, .2, 1.0)) - .2 * ease(seg(t, 1.4, d)), 640 - 170 * ease(seg(t, .2, 1.)), 360 + 110 * ease(seg(t, .2, 1.)))
@functools.lru_cache(None)
def magic_():
    im = I("q_magic"); m = lay("q_magic", [(68, 460), (130, 420), (200, 380), (330, 350), (250, 350), (335, 330), (320, 265), (245, 310), (238, 270), (300, 175), (375, 172), (405, 260), (430, 300), (442, 370), (420, 410), (470, 405), (498, 372), (550, 390), (520, 420), (470, 425), (440, 545), (380, 520), (330, 590), (360, 630), (320, 650), (240, 665), (150, 640), (165, 540), (130, 530), (132, 450), (80, 470)], 6); return P.hfill(im, m[..., 3], 41, 40), m
def court_m(t, bow, ex=0.):
    bg, m = magic_(); im = warp(bg, [(990, 200, 110, 110, -10 * ex, 4 * osc(t, .8) + 0), (930, 420, 60, 50, 2 * osc(t, 1.4), 0)]); im = shadow(im, 230, 655, 120, 14, .5); im = put(im, m, mat((240, 650), bow, 1, 1 + .01 * osc(t, 1.1))); return im
def Q022(t, d): b = 13 * ease(seg(t, .5, .9)) * (1 - ease(seg(t, 1.5, 1.9))) + 9 * bump(t, 2.5, .25); im = court_m(t, b - 9); im = eyes(im, [(963, 177, 10, 10), (990, 175, 10, 10)], (150, 184, 230), -1, .2, bl(t, .7, 2.1), pr=.42, lw=2); return cam(im, 1.35 - .30 * ease(seg(t, .2, d * .7)), 420 + 220 * ease(seg(t, .2, d * .7)), 380)
@functools.lru_cache(None)
def isles():
    im = F.img("e_ships").copy(); m = np.zeros((720, 1280), np.uint8); [cv2.line(m, a, b, 255, 9) for a, b in (((985, 262), (1096, 440)), ((985, 300), (1075, 445)), ((1000, 260), (1100, 432)))]; im = P.telea(im, m); i = cv2.resize(im[205:412, 1003:1280], (831, 621), interpolation=cv2.INTER_CUBIC); h, w = i.shape[:2]; Y, X = np.mgrid[0:h, 0:w]; a = np.clip((1 - ((X - w / 2) / (w * .49)) ** 2 - ((Y - h / 2) / (h * .49)) ** 2) * 3.5, 0, 1); return np.dstack([i[..., ::-1], (a * 255).astype(np.uint8)])
def Q023(t, d):
    im = court_m(t, 2 * osc(t, 1) - 14); u = ease(seg(t, .35, 1.0)); 
    if u > 0:
        im = light(im, 660, 230, 300, (120, 200, 255), .5 * u); im = spr(im, isles(), 665, 235 + 8 * osc(t, .6), .15 + .43 * u + .01 * osc(t, 1.1), 1.5 * osc(t, .5), min(1, u * 1.4))
        for i in range(12): a = t * 1.6 + i * .52; im = spr(im, star(), 665 + 240 * math.cos(a) * u, 235 + 155 * math.sin(a) * u, .5 + .5 * abs(osc(t, 1.4, i)), t * 90 + i * 40)
    im = eyes(im, [(963, 177, 10, 11), (990, 175, 10, 11)], (150, 184, 230), -1, -.2, bl(t, 1.9), pr=.5, lw=2); return cam(im, 1.05 + .15 * ease(t / d), 660, 320)
@functools.lru_cache(None)
def star(): p = Pad(44, 44, 3); p.shape([(22 + (18 if i % 2 == 0 else 7) * math.sin(i * math.pi / 4), 22 - (18 if i % 2 == 0 else 7) * math.cos(i * math.pi / 4)) for i in range(8)], (255, 224, 120), 2.5, (2, 3)); return p.out()
def pier_(t): im = I("P-HARBOUR"); return warp(sway(im, (400, 290, 500, 30), 5, t, .7, 60, .6), [(1020, 250, 230, 230, 5 * osc(t, .35), 3 * osc(t, .5))])
def Q024(t, d):
    im = pier_(t)
    for i in range(6): x = -120 + 330 * (t - .42 * i) * 1.25 if False else 1350 - 420 * (t + .6 - .55 * i); im = stand(im, scaled("SERV", 0, 300, True), x, 610 + 10 * (i % 2), 4 * osc(t, 1.9, i), 1 - .03 * step(t, 3.6), .4) if -100 < x < 1350 else im
    im = stand(im, scaled("q_mag", 2, 430), 245, 690, 2 * osc(t, 1.4)); u = (t * 1.7) % 1
    for j in range(3): v = (t * 1.5 + j / 3) % 1; im = spr(im, coin(), 138 + 62 * (v if j % 2 else 1 - v), 470 - 55 * 4 * v * (1 - v), .8, 360 * v)
    return label(cam(im, 1.05, 640 - 60 * ease(t / d), 400), t, "SHIPS + CREW + MONEY", y=985, t0=.7)
@functools.lru_cache(None)
def coin(): return cv2.resize(sp("q_prop", 2), (34, 34), interpolation=cv2.INTER_AREA)
def Q025(t, d): return N.ships(t, d)
@functools.lru_cache(None)
def boat_():
    im = I("P-HARBOUR"); m = lay("P-HARBOUR", [(830, 255), (920, 170), (1010, 60), (1010, 0), (1138, 0), (1122, 100), (1130, 230), (1165, 285), (1230, 290), (1210, 380), (1165, 420), (1100, 430), (930, 400), (880, 340), (878, 295)], 7); g = P.hfill(im, m[..., 3], 21, 60); k_ = np.zeros((720, 1280), np.uint8); [cv2.ellipse(k_, c_, r_, 0, 0, 360, 255, -1) for c_, r_ in (((862, 303), (28, 38)), ((984, 301), (28, 38)), ((832, 255), (8, 8)), ((951, 255), (8, 8)))]; [cv2.line(k_, a_, b_, 255, 9) for a_, b_ in (((780, 396), (872, 346)), ((958, 380), (992, 345)), ((992, 345), (1024, 372)), ((1070, 396), (1090, 432)))]; return P.telea(g, k_), m
def boat(t, x, y, k, a=1.):
    bg, m = boat_(); im = sway(bg, (400, 290, 500, 30), 5, t, .7, 60, .6); M = mat((1040, 400), 1.6 * osc(t, .4), k, dx=x - 1040, dy=y - 400); im = put(im, m, M, a); f_ = lambda *p: [tuple((M @ np.array([a_, b_, 1.]))[:2]) for a_, b_ in p]; top = f_((1070, 0))[0]
    if top[1] > 4:
        S_ = f_((1009, 3), (1139, 3), (1118, -88), (1040, -70)); M_ = f_((1070, 3), (1070, -128)); P_ = f_((1070, -126), (1016, -112), (1070, -96)); col = tuple(int(c) for c in np.median(I("P-HARBOUR")[2:14, 1030:1120], axis=(0, 1))[::-1]); im = P.draw(im, (max(0, top[0] - 200 * k), max(0, top[1] - 140 * k), min(1280, top[0] + 160 * k), top[1] + 12), lambda dd, q: (dd.polygon(q(S_), fill=col), dd.line(q([S_[1], S_[2], S_[3], S_[0]]), fill=INK, width=max(1, int(4 * k * dd.S))), dd.line(q(M_), fill=(60, 34, 30), width=max(1, int(7 * k * dd.S))), dd.polygon(q(P_), fill=(178, 40, 48), outline=INK)), 2)
    f = I("P-HARBOUR"); q = np.clip((F.YY - (318 + np.clip((F.XX - 300) / 980, 0, 1) * 130 + (F.XX > 780) * 0)) / 3, 0, 1)[..., None] * (F.YY > 330)[..., None]; w = pmask([(0, 320), (200, 310), (400, 296), (430, 310), (760, 310), (785, 385), (900, 398), (1280, 455), (1280, 720), (0, 720)], blur=1)[..., None] / 255.; return (im * (1 - w) + f * w).astype(np.uint8)
@functools.lru_cache(None)
def moth(k): p = Pad(60, 44); [p.shape(ell(30 + s * 13, 20 - k * 6, 13, 9 + 5 * k, s * -30), (222, 206, 170), 2.5, (2, 3)) for s in (-1, 1)]; p.shape(ell(30, 24, 4, 11), (120, 90, 70), 2, (1, 2)); return p.out()
def Q026(t, d):
    im = boat(t, 1040, 400, 1); im = stand(im, scaled("q_mag", 3, 470), 430, 700, 1.5 * osc(t, 1.2)); u = seg(t, .4, d); im = spr(im, moth(int(t * 14) % 2), 560 + 150 * u + 26 * osc(t, 1.6), 500 - 330 * u + 22 * osc(t, 2.3), 1, 15 * osc(t, 2)) if t > .4 else im
    return label(cam(im, 1.10 + .12 * ease(t / d), 560, 420), t, "NO ISLANDS", x=1330, y=940, t0=.5)
def soft_throne(k=.75): return soft("P-THRONE1", 7, k)
def Q027(t, d):
    u = back(seg(t, .45, .7)); im = light(soft_throne(), 560, 300, 420, (90, 180, 255), .25); im = stand(im, scaled("q_mag", 0, 900), 640, 1090, 2 * osc(t, .9), 1 + .02 * u, 0); x, y = 525, 480 - 16 * u
    if t > .4: im = light(im, x, y, 120, (120, 220, 255), .7 * u * (.75 + .25 * osc(t, 1.7)))
    for i in range(9):
        a = i * .7 + t * .8; q = seg(t, .45 + .03 * i, .8 + .03 * i); im = spr(im, star(), x + (60 + 44 * (i % 3)) * q * math.cos(a), y + (52 + 38 * (i % 3)) * q * math.sin(a), .55 + .5 * abs(osc(t, 1.2, i)), t * 80 + 40 * i) if q > 0 else im
    return cam(im, 1.08 + .1 * ease(t / d), 600, 380)
@functools.lru_cache(None)
def bulb_(): p = Pad(170, 170, 2); p.shape(bez([(20, 110), (40, 84), (120, 84), (150, 96), (120, 128), (50, 130)], 10), (200, 148, 64), 5, (6, 8)); p.shape(bez([(146, 94), (166, 80), (160, 104)], 6), (200, 148, 64), 4); p.shape(bez([(152, 80), (138, 58), (152, 22), (164, 58)], 8), (255, 210, 90), 4, (3, 4)); return p.out()
@functools.lru_cache(None)
def fish2_():
    im = I("q_archers"); m = lay("q_archers", [(790, 265), (830, 250), (832, 170), (880, 145), (960, 143), (1040, 150), (1170, 143), (1150, 200), (1170, 280), (1190, 320), (1242, 330), (1210, 380), (1190, 400), (1195, 455), (1100, 470), (960, 440), (900, 400), (885, 450), (870, 420), (890, 375), (800, 292)], 7); ys, xs = np.where(m[..., 3] > 20); q = m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; c = np.where(q[..., 3:] > 1, q[..., :3] / np.maximum(q[..., 3:] / 255, 1e-3), 0).clip(0, 255); return np.dstack([c[..., ::-1], q[..., 3]]).astype(np.uint8), m
def Q028(t, d):
    f = fish2_()[0][:, ::-1].copy(); f[..., :3] = (f[..., :3] * np.float32([.62, .50, .66])).astype(np.uint8); u = back(seg(t, .55, 1.05)); im = pier_(t)
    if u > 0:
        q = spr(im, f, 235, 520 - 345 * u + 7 * osc(t, 1.1), .95, 3 * osc(t, .8)); q = eyes(q, [(235 + .95 * 45, 520 - 345 * u + 7 * osc(t, 1.1) - 70, 20, 21)], (120, 100, 110), .9, .4, bl(t, 1.9), iris=(30, 50, 110), pr=.32, lw=4) if False else q
        w = pmask([(0, 326), (200, 316), (400, 302), (430, 316), (760, 316), (785, 385), (900, 398), (1280, 455), (1280, 720), (0, 720)], blur=1.2)[..., None] / 255.; im = (q * (1 - w) + im * w).astype(np.uint8)
    w = .75 + .33 * back(seg(t, .3, .65)); s = scaled("q_mag", 1, 500); s = cv2.resize(s, (int(s.shape[1] * w), s.shape[0])); im = stand(im, s, 700, 700, 1.5 * osc(t, 2)); return cam(im, 1.28 - .2 * ease(seg(t, .3, .9)), 600 - 60 * ease(seg(t, .3, .9)), 370)
def Q029(t, d):
    im = light(soft_throne(), 640, 330, 420, (90, 180, 255), .25); n = sum(math.sin(math.pi * seg(t, a, a + .75)) for a in (.35, 1.2)); s = turn(sp("Q-FACE", 0 if t < .3 or t > 1.9 else 1), 0, 2.5); h, w = s.shape[:2]; s = cv2.resize(s, (int(w * (1 + .02 * n)), int(h * (1 - .05 * n)))); return cam(spr(im, s, 640, 400 + 46 * n), 1.03, 640, 380)
def Q030(t, d):
    f, m = fish2_(); im = warp(I("q_archers"), [(1000, 290, 260, 220, 6 * osc(t, .8), 10 * osc(t, .7) - 14 * bump(t, 1.25, .15)), (400, 300, 200, 200, -5 * bump(t, .55, .08), 0)] ); im = sway(im, (1000, 560, 280, 90), 5, t, .8, 70, .6)
    for i, (x0, y0, x1, y1, r) in enumerate(((770, 275, 1060, 250, 0), (620, 232, 1090, 300, 5), (430, 185, 1010, 180, 3), (290, 165, 1130, 330, 8))):
        u = seg(t, .5 + .14 * i, .78 + .14 * i); X = x0 + (x1 - x0) * u; Y = y0 + (y1 - y0) * u - 60 * math.sin(math.pi * u)
        if u > 0:
            if u >= 1: v = t - .78 - .14 * i; X -= 260 * v; Y += -200 * v + 700 * v * v; r = 300 * v
            im = P.draw(im, (max(0, X - 80), max(0, Y - 80), min(1280, X + 80), min(720, Y + 80)), lambda dd, q: (dd.line(q(rot([(X - 60, Y), (X + 40, Y)], r, (X, Y))), fill=(110, 70, 40), width=5 * dd.S), dd.polygon(q(rot([(X + 36, Y - 8), (X + 64, Y), (X + 36, Y + 8)], r, (X, Y))), fill=(190, 198, 210), outline=INK)), 2) if 0 < X < 1280 and 0 < Y < 720 else im
    hit = t > .8; im = eyes(im, [(968, 200, 23, 25)], (190, 196, 190), -.9 if not hit else -.2, 0 if not hit else -1 + 2 * seg(t, 1.6, 1.9), (.35 if hit else 0) + bl(t, .8), iris=(30, 50, 110), pr=.3, lw=4); return cam(im, 1.03 + .30 * ease(seg(t, .9, d)), 640 + 230 * ease(seg(t, .9, d)), 350 - 40 * ease(seg(t, .9, d)))
def Q031(t, d):
    u = ease(seg(t, .5, d)); k = .95 * (1 - u) ** 1.6 + .035; x, y = 1000 - 640 * u, 402 - 130 * u; im = boat(t, x, y, k)
    if k > .10: s = scaled("q_mag", 4, max(8, int(200 * k) // 2 * 2)); b = y - 88 * k; q = im.copy(); q = over(q, turn(s, 7 * osc(t, 1.8)), x - 30 * k, b - s.shape[0] * .32); w = pmask([(x - 170 * k, b), (x + 190 * k, b - 12 * k), (x + 190 * k, b + 120 * k), (x - 170 * k, b + 120 * k)], blur=.8)[..., None] / 255.; im = (q * (1 - w) + im * w).astype(np.uint8)
    im = stand(im, empk(330, True), 300, 716, 1.5 * osc(t, .7)); return cam(im, 1.04 + .25 * u, 640 - 160 * u, 360 - 20 * u)
@functools.lru_cache(None)
def hat_():
    s = sp("q_mag", 4); H_, W_ = s.shape[:2]; h = int(H_ * .27); q = s[:h].copy(); Y, X = np.mgrid[0:h, 0:W_] / 1.; Y /= H_; X /= W_; keep = (X > .36) & (Y < .188 + .05 * (X - .5)) | (X > .80); q[..., 3] = np.where(keep, q[..., 3], 0); ys, xs = np.where(q[..., 3] > 40); return np.ascontiguousarray(q[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
def Q032(t, d):
    T = d * .57; im = sway(boat_()[0], (400, 290, 500, 30), 5, t, .7, 60, .6)
    if t < T: b = math.sin(math.pi * seg(t, .3, 1.0)); im = stand(im, scaled("q_mag", 4 if b < .15 else 1, 470), 560, 700, 12 * b, 1 - .10 * b)
    else:
        k = t - T; y = min(690, 330 + 900 * max(0, k - .12) ** 2); s = turn(hat_(), 0, 470 / sp("q_mag", 4).shape[0]); land = max(0, k - .75); im = shadow(im, 560, 696, 60, 10, .4 * seg(k, .4, .7)); im = spr(im, s, 560, y - s.shape[0] / 2 + 6, 1, 14 * math.sin(k * 7) * math.exp(-land * 6)); im = puffs(im, k, 560, 470, 16, 40, 170, (214, 196, 190), 1.15, .95, 8); im = light(im, 560, 470, 260, (220, 240, 255), .9 * math.exp(-k * 9))
    return cam(im, 1.22, 575, 430)
# ================================================================ Qin 3: the letter
def letter(): return sp("q_prop", 3)
def Q057(t, d): u = ease(seg(t, .5, d * .75)); im = F.img("b_inside"); im = warp(im, [(800, 690, 150, 60, 0, 6 * bump(t, .6, .2))]); im = spr(im, letter(), 775 - 95 * u, 700 - 62 * u, .55 + .3 * u, 20 - 30 * u); s = N.sleeve if False else None; im = light(im, 680, 640, 130, (120, 200, 255), .35 * u * (.8 + .2 * osc(t, 1.5))); return cam(im, 1.05 + .27 * ease(seg(t, .4, d * .85)), 640 + 20 * u, 330 + 120 * u)
def Q058(t, d):
    im = soft("b_inside", 10, .55); im = light(im, 640, 400, 380, (90, 190, 255), .3); g = ease(seg(t, .1, .55)); up = ease(seg(t, .65, 1.2)); im = spr(im, letter(), 640, 480 - 90 * up + 5 * osc(t, 1), 2.0 + .25 * up, -4 * up); im = spr(im, sp("HANDS1", 4), 800 + 500 * (1 - g), 245 - 260 * (1 - g) - 90 * up, 1.55, 0); return label(cam(im, 1.02 + .08 * up, 640, 370), t, "HIS LAST ORDER", y=950, t0=d * .5)
def Q059(t, d):
    im = I("q_wall"); im = warp(im, [(130, 450, 110, 110, 15 * osc(t, .7), 10 * osc(t, .9)), (230, 560, 90, 110, 9 * osc(t, .7, .8), 6 * osc(t, .8, 1)), (430, 160, 120, 110, 3 * osc(t, .4), 2 * osc(t, .5))]); im = sway(im, (900, 560, 380, 130), 7, t, .16, 200, .3); im = eyes(im, [(461, 164, 12, 8), (498, 164, 10, 8)], (124, 172, 228), .6, 0, max(.12, bl(t, 1.1)), pr=.55, lw=2); return label(cam(im, 1.45 - .4 * ease(t / d), 500 + 140 * ease(t / d), 250 + 100 * ease(t / d)), t, "THE ELDEST SON", x=1330, y=930, t0=.6)
@functools.lru_cache(None)
def sonface():
    c = I("q_wall")[50:260, 375:585]; c = cv2.resize(c, (300, 300), interpolation=cv2.INTER_CUBIC); y, x = np.mgrid[-150:150, -150:150]; a = np.clip((128 - np.hypot(x, y)) * .8, 0, 1) * 255; p = Pad(300, 300, 2); p.shape(ell(150, 150, 140, 140), (226, 170, 70), 6, (6, 8)); o = p.out(); f = a[..., None] / 255.; o[..., :3] = (o[..., :3] * (1 - f) + c[..., ::-1] * f).astype(np.uint8); return o
def Q060(t, d):
    im = light(soft("b_inside", 9, .62), 640, 420, 420, (80, 170, 255), .22); s = 9 * math.sin(t * 5.2) * ease(seg(t, .2, .5)); u = back(seg(t, .15, .45)); im = spr(im, sonface(), 640, 235, .95 * max(.03, u), 1.5 * osc(t, .8))
    a, b = ease(seg(t, d * .45, d * .52)), ease(seg(t, d * .56, d * .63))
    if a > 0: im = P.draw(im, (490, 90, 790, 380), lambda dd, q: [dd.line(q([(x0, y0), (x0 + (x1 - x0) * v, y0 + (y1 - y0) * v)]), fill=c_, width=int(w_ * dd.S)) for c_, w_ in ((INK, 30), ((196, 34, 44), 20)) for x0, y0, x1, y1, v in ((545, 140, 735, 330, a), (735, 140, 545, 330, b)) if v > 0], 2)
    im = actor(im, "blue", 330, 960, 1.35, 0, s, 0, (math.sin(t * 5.2), -.3), bl(t, 1.3)); return cam(actor(im, "purple", 970, 940, 1.45, 0, -s, 0, (-math.sin(t * 5.2), -.3), bl(t, .9, 2.1)), 1.04, 650, 370)
@functools.lru_cache(None)
def burnmap():
    r = np.random.default_rng(6); n = cv2.resize(r.normal(0, 1, (18, 26)).astype(np.float32), (1280, 720), interpolation=cv2.INTER_CUBIC) + .5 * cv2.resize(r.normal(0, 1, (60, 90)).astype(np.float32), (1280, 720), interpolation=cv2.INTER_CUBIC); return np.hypot(F.XX - 775, (F.YY - 400) * 1.0) + 26 * n
def Q061(t, d):
    im = I("q_burn"); im = fires(im, t, [(686, 510, 28, 80), (790, 350, 30, 60)], 2.); im = sway(im, (820, 180, 90, 120), 10, t, .5, 90, .5); B = burnmap(); R = 60 + 330 * ease(seg(t, .15, d * 1.05)); pap = pmask([(860, 262), (1060, 264), (1030, 330), (1005, 430), (1000, 500), (960, 575), (900, 660), (850, 660), (600, 610), (590, 555), (640, 580), (720, 575), (770, 470), (770, 420), (820, 300)], blur=1) / 255.; hand = pmask([(890, 480), (920, 455), (1010, 500), (1040, 440), (1280, 520), (1280, 719), (1050, 690), (960, 640), (940, 610), (985, 560), (900, 515)], blur=1) / 255.; can = pmask([(640, 440), (720, 440), (728, 719), (640, 719)], blur=2) / 255.; p = np.clip(pap - hand - can, 0, 1)
    g = np.clip((R - B) / 7, 0, 1) * p; e = np.exp(-((B - R - 6) / 13) ** 2) * p; im = im * (1 - g[..., None]) + np.float32([10, 8, 12]) * g[..., None]; im = im * (1 - .8 * e[..., None]) + np.float32([40, 150, 255]) * e[..., None] * (.9 + .1 * math.sin(t * 20)); im = im.clip(0, 255).astype(np.uint8); im = sparks(im, t, 850, 330, 12, 90, 300); im = eyes(im, [(471, 272, 25, 15), (577, 263, 22, 14)], (110, 160, 232), .9, .3, bl(t, .8, 1.6) or .1, pr=.6, lw=2.6); return cam(im, 1.05 + .22 * ease(t / d), 640 + 60 * ease(t / d), 360)
def Q062(t, d):
    w = seg(t, .1, 2.2); x = 34 * math.sin(t * 9) * (t < 2.1); im = warp(I("q_forge"), [(560, 545, 100, 80, x * .8, 5 * math.sin(t * 17) * (t < 2.1)), (655, 270, 130, 130, 0, 3 * osc(t, 1.1)), (655, 385, 30, 26, 6 * osc(t, 1.9), 2), (340, 190, 80, 120, 3 * math.sin(t * 27), 0), (1000, 560, 110, 90, -70 * ease(seg(t, 1.7, 2.1)), -26 * math.sin(math.pi * seg(t, 1.7, 2.3)) + 26 * ease(seg(t, 1.9, 2.3)))])
    c = seg(t, 0, 2.0); pl = pmask([(600, 575), (820, 575), (820, 650), (600, 650)], blur=6)[..., None] / 255. * (1 - np.clip((c * 260 + 590 - F.XX + (F.YY - 575) * .6) / 14, 0, 1))[..., None]; im = (im * (1 - pl) + np.float32([160, 212, 236]) * pl * .98).astype(np.uint8) if False else im
    im = eyes(im, [(321, 180, 14, 14), (367, 180, 14, 14)], (150, 178, 214), .9 if t % 1.2 < .6 else -.9, 0, bl(t, .6, 1.8), pr=.32, lw=2); im = fires(im, t, [(947, 245, 20, 45)], 1.4); z = ease(seg(t, 1.5, 2.0)); return cam(im, 1.28 - .08 * z, 540 + 300 * z, 350 + 80 * z)
def Q063(t, d):
    s = ease(seg(t, d * .45, d * .9)); im = I("q_read"); im = fires(im, t, [(285, 530, 60, 90)], 1.6); im = warp(im, [(640, 200, 130, 130, 0, 7 * s), (640, 545, 140, 110, 1.2 * math.sin(t * 38) * s, 0), (635, 165, 60, 20, 0, -6 * s)]); k = min(1, t / (d * .45)); px = -.8 + 1.6 * ((k * 3) % 1); im = eyes(im, [(608, 199, 18, 15), (669, 199, 18, 15)], (124, 176, 232), px if k < 1 else 0, .9 if k < 1 else .1, bl(t, d * .47, d * .8), pr=.34, lw=3)
    sh = np.clip(1.25 * s - (720 - F.YY) / 720 * 0 - np.clip((F.YY / 720 - 1.2 * s) * 4, 0, 1), 0, 1) * .5; im = (im * (1 - sh[..., None])).astype(np.uint8); return cam(im, 1.12 + .30 * ease(t / d), 640, 350 - 50 * ease(t / d))
def Q064(t, d):
    v = abs(osc(t, 3.1)) * (t < d - .35); j = 10 * max(0, math.sin(t * 9.5)); im = warp(I("q_general"), [(620, 445, 90, 60, -j, 0), (840, 200, 130, 150, -4 * v, 4 * v), (825, 330, 60, 60, 0, 7 * v), (395, 200, 110, 120, -7 * ease(seg(t, .4, .7)), 2 * osc(t, .7)), (520, 510, 100, 160, -.5 * j, 0)]); im = P.skin(im, [ell(826, 268, 27, 15)], (128, 130, 130)) if False else im; im = mouth(im, 826 - 3 * v, 269, 44, 10 + 24 * v, lw=3)
    im = eyes(im, [(394, 201, 14, 9), (448, 200, 12, 9)], (120, 168, 226), .9 if t < d * .5 else .3, .1 if t < d * .5 else 1, bl(t, d * .5), pr=.5, lw=2.2); im = eyes(im, [(787, 200, 13, 9), (846, 197, 16, 10)], (128, 160, 208), -.95, .1, bl(t, 1.6), pr=.45, lw=2.4); return label(cam(im, 1.08 + .12 * ease(t / d), 600, 330), t, "ASK YOUR FATHER FIRST!", y=985, t0=d * .42)
def Q065(t, d): im = warp(I("q_armour"), [(950, 480, 60, 160, 7 * osc(t, .33), 0), (680, 500, 45, 130, 6 * osc(t, .33, .5), 0), (330, 480, 90, 170, 7 * osc(t, .25), 0), (590, 450, 60, 180, -6 * osc(t, .25, .6), 0), (780, 690, 90, 40, 0, -10 * max(0, osc(t, .3)))]); im = sway(im, (460, 340, 110, 50), 6, t, .12, 160, .3); return tintall(cam(im, 1.02 + .20 * ease(t / d), 640 + 80 * ease(t / d), 350 - 30 * ease(t / d)), (1.18, .98, .86), .25)
def Q066(t, d): im = F.img("b_inside"); im = light(im, 660, 260, 200, (150, 210, 255), .10 + .05 * osc(t, .6)); r = cam(im, 1.05 + 1.0 * ease(t / d), 660, 330 - 80 * ease(t / d), rot=-1.5 * ease(t / d)); return label(r, t, "STILL GIVING ORDERS", y=960, t0=d * .62)
def Q067(t, d):
    im = warp(I("q_huhai"), [(362, 380, 50, 75, 12 * osc(t, 1.5), 8 * osc(t, 1.5, .8)), (490, 575, 45, 60, 6 * osc(t, 1.1), 3), (640, 300, 55, 60, 14 * bump(t, .9, .2), -16 * bump(t, .9, .2)), (770, 215, 130, 110, 0, 3 * osc(t, 1.2)), (750, 275, 60, 26, 0, 4 * osc(t, 3) * seg(t, 1.1, 1.3))]); im = fires(im, t, [(40, 330, 45, 70), (1235, 330, 45, 70)]); im = eyes(im, [(720, 211, 16, 8), (775, 222, 15, 8)], (128, 180, 238), -.8 + 1.5 * ease(seg(t, 1.3, 1.6)), 0, max(.3, bl(t, .6, 1.3)), pr=.6, lw=2.2); return label(cam(im, 1.05 + .15 * ease(t / d), 640, 340), t, "THE YOUNGEST SON", y=985, t0=.7)
# ================================================================ Qin 4: capital, tomb, the horse
@functools.lru_cache(None)
def gate_():
    im = I("q_gate"); m = lay("q_gate", [(580, 436), (700, 434), (706, 465), (728, 470), (712, 520), (718, 560), (716, 612), (700, 610), (690, 588), (590, 588), (582, 614), (566, 610), (566, 520), (552, 475), (578, 465)], 6); return P.hfill(im, m[..., 3], 17, 60), m
BAN = [(445, 243, 48, 128), (548, 158, 22, 42), (733, 158, 22, 42), (841, 243, 48, 128), (217, 315, 18, 55), (1066, 313, 18, 55)]
def gate(t, car=1., k=1., dy=0., black=0):
    bg, m = gate_(); mv = [(x, y + h * .5, w * 1.4, h * .9, 7 * osc(t, .5, x), 0) for x, y, w, h in BAN] + [(x, y, 70, 45, 0, 7 * max(0, osc(t, .8, x))) for x, y in ((90, 635), (215, 600), (1150, 630), (1040, 600))]; im = bg
    if car > 0: im = put(im, m, mat((640, 520), .6 * osc(t, 2.4), k, dy=dy + 2 * osc(t, 4)), car)
    im = warp(im, mv)
    if black:
        h = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); red = ((h[..., 0] < 9) | (h[..., 0] > 170)) & (h[..., 1] > 150) & (h[..., 2] > 70); M = np.zeros((720, 1280), np.float32)
        for i, (x, y, w, hh) in enumerate(BAN): v = seg(black, .3 * (i % 4) * .7, .3 * (i % 4) * .7 + .3); M = np.maximum(M, ((np.abs(F.XX - x) < w + 22) & (np.abs(F.YY - y) < hh + 12) & (F.YY < y - hh - 10 + (2 * hh + 24) * v)).astype(np.float32))
        g = cv2.GaussianBlur((red * M).astype(np.float32), (0, 0), 1.)[..., None]; im = (im * (1 - g) + im.mean(2, keepdims=True) * np.float32([.62, .5, .55]) * g).astype(np.uint8)
    return im
def Q082(t, d): u = ease(t / d); return cam(gate(t, 1., 1.35 - .5 * u, 70 - 62 * u), 1.0 + .16 * u, 640, 380 - 10 * u)
def Q083(t, d):
    b = [.15, .85, 1.55, 2.25]; p = sum(bump(t, x + .04, .07) for x in b); im = gate(t, 0, black=max(.01, 1.6 * seg(t, .1, 1.9))); im = tintall(im, (1.12, .96, .92), .45 * seg(t, .2, 2.)); im = shadow(im, 640, 690, 170, 18, .5); im = spr(im, drum_(), 640, 590 + 4 * p, 1.0 + .06 * p); return label(cam(im, 1.10 + .10 * ease(t / d) + .012 * p, 640, 400), t, "OFFICIALLY DEAD", y=200, t0=d * .55)
@functools.lru_cache(None)
def drum_():
    p = Pad(330, 260, 2); p.shape([(40, 40), (290, 40), (320, 130), (290, 235), (40, 235), (10, 130)], (150, 34, 38), 6, (9, 12), .6, 1.3); p.shape(ell(165, 50, 126, 40), (238, 214, 168), 6, (6, 8), .82, 1.05); [p.shape(ell(30 + 27 * i, 92 + 26 * math.sin(math.pi * i / 10), 6, 6), (240, 196, 84), 2.5, (2, 2)) for i in range(11)]; return p.out()
CS = (120, 128, 142)
def clay(t, d, look=None, op=0.):
    im = F.img("m_clay"); x = -200 + 1700 * seg(t, 0, d); im = (im * .62).astype(np.uint8); im = light(im, x, 360, 230, (90, 170, 250), .30); im = light(im, 810, 190, 170, (90, 180, 255), .12)
    if look is not None: im = light((F.img("m_clay") * .85).astype(np.uint8), 735, 380, 260, (110, 190, 255), .18); im = eyes(im, [(698, 378, 24, 3 + 12 * op), (775, 376, 22, 3 + 12 * op)], CS, look[0], look[1], max(0, 1 - op) * .9 + bl(t, d * .72), iris=(60, 70, 84), pr=.4, lw=3.4)
    return im
def Q084(t, d): return cam(clay(t, d), 1.55 - .5 * ease(t / d), 420 + 220 * ease(t / d), 420 - 50 * ease(t / d))
def Q085(t, d): op = back(seg(t, d * .28, d * .4)); return cam(clay(t, d, (.9 if t < d * .82 else 0, -.8 if t < d * .82 else 0) if t > d * .5 else (0, 0), op), 1.5 + .25 * ease(t / d), 740, 310)
def Q086(t, d): im = I("q_hill"); im = sway(im, (640, 330, 380, 110), 2.4, t, .5, 40, .3); x = 60 * t / d; im = warp(im, [(1080, 230, 200, 60, 18 * t / d, 0), (170, 270, 160, 40, 14 * t / d, 0), (700, 570, 60, 40, 3 * osc(t, 1.1), 0)]); return label(cam(im, 1.28 - .24 * ease(t / d), 640, 460 - 90 * ease(t / d)), t, "STILL CLOSED", y=960, t0=d * .5)
def tomb_(t, w=0.):
    im = I("q_tomb"); m = ((im[..., 0] > 120) & (im[..., 0].astype(int) > im[..., 2].astype(int) + 4) & (F.YY > 440) & (np.abs(F.XX - 640) < 360)).astype(np.uint8); m = cv2.GaussianBlur(cv2.morphologyEx(m * 255, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)), (0, 0), 2)[..., None] / 255.
    f = cv2.remap(im, (F.XX + 5 * np.sin(F.YY / 9 + t * 5)).astype(np.float32), (F.YY + 4 * np.sin(F.XX / 13 - t * 6)).astype(np.float32), cv2.INTER_LINEAR); g = (np.sin(F.XX / 21 + F.YY / 11 - t * 6) > .82)[..., None] * m * 80; im = (im * (1 - m) + f * m + g).clip(0, 255).astype(np.uint8); k = .5 + .5 * np.sin(F.XX / 50 + t * 2.4 + F.YY / 40); s = ((im[..., 2] > 170) & (F.YY < 340) & (np.abs(F.XX - 640) < 400))[..., None]; return (im + s * (k[..., None] - .5) * 70).clip(0, 255).astype(np.uint8)
def Q087(t, d): u = ease(t / d); z = ease(seg(t, d * .4, d * .85)); return label(cam(tomb_(t), 1.0 + .55 * z, 640, 360 + 150 * z), t, "RIVERS OF MERCURY", y=960, t0=d * .5)
def Q088(t, d):
    T = d * .36; u = back(seg(t, T, T + .35)); im = tomb_(t); im = warp(im, [(260, 430, 140, 80, 10 * u, 6 * osc(t, 5) * (1 - u)), (1010, 430, 140, 80, -10 * u, 6 * osc(t, 5) * (1 - u))])
    im = cv2.GaussianBlur(im, (0, 0), .1 + 3 * min(1, max(0, u)))
    for i, (x, y, k) in enumerate(((330, 470, 1.), (960, 470, 1.), (640, 545, 1.35))): v = back(seg(t, T + .08 * i, T + .4 + .08 * i)); im = spr(im, bowfront(), x, y + 330 * (1 - v), k * .82, 2.5 * osc(t, 1.3, i)) if v > 0 else im
    return cam(im, 1.05 + .12 * ease(t / d), 640, 400)
@functools.lru_cache(None)
def bowfront():
    p = Pad(420, 220, 2); p.line([(26, 78), (210, 150), (394, 78)], 4, (240, 226, 200)); p.shape(bez([(14, 84), (60, 40), (140, 52), (210, 60), (280, 52), (360, 40), (406, 84), (380, 78), (300, 84), (210, 92), (120, 84), (40, 78)], 8), (124, 128, 142), 6, (5, 7), .6, 1.35); p.shape([(182, 60), (238, 60), (250, 212), (170, 212)], (150, 96, 54), 6, (8, 8)); p.shape([(210, 34), (232, 84), (210, 100), (188, 84)], (206, 214, 226), 5, (5, 5)); p.flat(ell(210, 78, 7, 7), INK); return p.out()
def Q089(t, d):
    im = I("q_hill"); k = .5 + .5 * math.sin(t * 9); im = stand(im, scaled("SCI", 0, 470), 420, 700, 2 * osc(t, .8)); im = stand(im, scaled("SCI", 2, 300), 900, 705, 1.5 * osc(t, 1.6)); im = P.draw(im, (560, 440, 760, 700), lambda dd, q: [dd.line(q(ell(595, 548, 26 + 24 * j + 20 * ((t * 1.6) % 1), 20 + 18 * j + 14 * ((t * 1.6) % 1), 0, 14, 10, 90)), fill=(250, 214, 90, 230), width=4 * dd.S) for j in range(3)], 2); return cam(im, 1.05 + .25 * ease(t / d), 600, 430)
def Q090(t, d):
    T = d * .34
    if t < T: r = light(cam(soft("q_hill", 8, .7), 1.1), 960, 540, 700, (90, 200, 255), .25); r = over(r, turn(dial("m"), 0, 2.0), 960, 480); return label(needle(r, 960, 480, min(7.7, 1 + 9 * ease(seg(t, .15, T - .1))) + .25 * math.sin(t * 70), 2.0), t, "MERCURY", y=960, t0=.0)
    k = t - T; u = 1 - math.exp(-k * 3); im = I("q_hill"); im = stand(im, scaled("SCI", 1, 470), 640 - 250 * u, 690 - 120 * math.sin(math.pi * min(1, k / .55)), -5 + 4 * osc(t, 2.5), 1, .35); im = spr(im, sp("SCI", 3), 960 + 10 * osc(t, 1.4), 515, .9, 2 * osc(t, 1.6)); return cam(im, 1.12, 640, 420)
@functools.lru_cache(None)
def fly_(k): p = Pad(70, 56); [p.shape(ell(35 + s * 15 * (1 - .3 * k), 22, 15 * (1 - .3 * k), 14, s * -20), (246, 150, 60), 3, (3, 4)) for s in (-1, 1)]; [p.shape(ell(35 + s * 11 * (1 - .3 * k), 40, 10 * (1 - .3 * k), 9), (250, 196, 84), 3, (2, 3)) for s in (-1, 1)]; p.line([(35, 14), (35, 46)], 5); return p.out()
def Q091(t, d):
    u = t / d; x, y = 960 - 640 * u + 40 * osc(t, .9), 300 - 60 * math.sin(3 * u) + 34 * osc(t, 1.3); im = cv2.GaussianBlur(tomb_(t), (0, 0), 1.6); a = math.degrees(math.atan2(x - 640, 600 - y)); im = spr(im, bowfront(), 640, 585, 1.25, -a * .8); im = spr(im, fly_(abs(osc(t, 6)) > .5), x, y, 1.1, 14 * osc(t, 1.7)); return cam(im, 1.12, 640, 400)
def Q092(t, d): im = emperors(throne(t), t, 23, a=lambda i: ease(seg(t, .1 + .05 * i, .4 + .05 * i))); return label(cam(im, 1.25 - .22 * ease(t / d), 640, 400), t, "10,000 GENERATIONS?", y=985, t0=d * .55)
def hall_(t, k=.78): im = soft("P-THRONE1", 5, k); return light(im, 640, 340, 430, (90, 180, 255), .22 + .02 * osc(t, 3))
def Q093(t, d): u = math.sin(math.pi * seg(t, .5, 1.9)); i = 0 if .5 < t < 1.9 else 3; s = scaled("q_huh", i, 640); s = cv2.resize(s, (s.shape[1], int(640 * (1 + .06 * u)))); im = stand(hall_(t), s, 640, 735, -4 * u + 1.5 * osc(t, .7), 1, 0); return label(cam(im, 1.05 + .08 * t / d, 640, 370), t, "THE NEW EMPEROR", y=985, t0=.3)
@functools.lru_cache(None)
def deer_():
    im = I("q_deer").copy()
    im = P.skin(im, [ell(278, 341, 20, 9)], (128, 180, 236)); im = P.skin(im, [ell(907, 282, 17, 12)], (128, 180, 236)); return im
def Q094(t, d):
    u = ease(seg(t, 0, d * .5)); im = warp(deer_(), [(660, 300, 110, 140, 0, 5 * osc(t, .9)), (255, 270, 90, 100, 3 * osc(t, .8), 3 * osc(t, 1.7)), (430, 370, 60, 50, 7 * osc(t, 1.2), -10 * ease(seg(t, .8, 1.1))), (915, 230, 90, 100, -7 * ease(seg(t, 1.2, 1.6)), 0)]); im = eyes(im, [(649, 349, 13, 11)], (70, 110, 170), -.9 if d * .55 < t < d * .8 else .7, 0, bl(t, .9, d * .55), pr=.62, lw=2.6); return cam(im, 1.5 - .47 * u, 420 + 220 * u, 390 - 30 * u)
def Q095(t, d):
    T = d * .48; tl = ease(seg(t, T, T + .25)); im = warp(I("q_deer2"), [(450, 290, 80, 70, -6, 12 * bump(t, .5, .1) + 14 * tl), (830, 290, 80, 70, 6, 12 * bump(t, .75, .1) + 14 * tl), (650, 480, 70, 40, 5 * osc(t, 1.6) * (1 - tl), 0), (590, 325, 45, 16, 0, -13 * tl), (640, 380, 170, 230, -9 * tl, 6 * tl)]); im = eyes(im, [(558, 366, 24, 18), (717, 362, 24, 18)], (60, 104, 168), (0 if t < T else 0), 0, bl(t, .9, T, T + .2) + .28 * tl, iris=(24, 44, 82), pr=.8, lw=4); return label(cam(im, 1.05 + .45 * ease(seg(t, T, d)), 640, 330), t, "\"WHAT A LOVELY HORSE\"", y=985, t0=.3)
@functools.lru_cache(None)
def deer2():
    """The deer of the animal sheet without the white rim that the sheet left round legs and antlers."""
    s = sp("PROP-HORSE2", 0).copy(); al = s[..., 3] > 30; wh = (s[..., :3].min(2) > 178) & al; h = s.shape[0]; n, lb, st, _ = cv2.connectedComponentsWithStats(wh.astype(np.uint8), connectivity=4); ed = cv2.dilate((~al).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0; kill = np.zeros_like(al)
    for i in range(1, n):
        m = lb == i
        if (m & ed).any() or (st[i, 1] + st[i, 3] < h * .36 and st[i, 4] > 5): kill |= m
    kill = cv2.dilate(kill.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0; kill &= s[..., :3].min(2) > 110; a = np.where(kill, 0, s[..., 3]).astype(np.uint8); s[..., 3] = cv2.GaussianBlur(a, (0, 0), .6); return np.ascontiguousarray(turn(s, 0, 2.6)[:, ::-1])
@functools.lru_cache(None)
def deer3():
    """The deer of the approved picture itself, cut out, so that it is the same animal in all three shots."""
    im = deer_()[150:700, 420:740]; m = np.full(im.shape[:2], cv2.GC_BGD, np.uint8); o = lambda q: np.int32([(x - 420, y - 150) for x, y in q])
    cv2.fillPoly(m, [o([(560, 310), (630, 300), (690, 280), (712, 300), (724, 370), (690, 410), (672, 520), (645, 560), (656, 676), (612, 676), (612, 688), (578, 688), (572, 560), (520, 560), (552, 660), (516, 664), (486, 570), (474, 672), (440, 670), (438, 500), (428, 490), (452, 420), (600, 410), (612, 366), (566, 330)])], cv2.GC_PR_FGD); cv2.fillPoly(m, [o([(470, 170), (720, 160), (720, 300), (640, 322), (600, 320), (470, 270)])], cv2.GC_PR_FGD)
    for q in ([(480, 440), (610, 430), (650, 420), (650, 510), (500, 510)], [(620, 340), (680, 330), (700, 380), (640, 390)], [(456, 540), (468, 540), (462, 640), (456, 640)], [(588, 560), (602, 560), (600, 660), (592, 660)], [(626, 560), (634, 560), (636, 650), (630, 650)]): cv2.fillPoly(m, [o(q)], cv2.GC_FGD)
    for q in ([(496, 206), (508, 250), (560, 292), (622, 304)], [(537, 198), (530, 250), (560, 290)], [(610, 262), (624, 306)], [(628, 180), (640, 220), (664, 250), (662, 300)], [(680, 176), (676, 220), (664, 250)], [(700, 248), (690, 280), (664, 300)], [(484, 258), (520, 264)], [(626, 208), (650, 232)]): cv2.polylines(m, [o(q)], False, cv2.GC_FGD, 4)
    cv2.grabCut(im, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK); a = np.where((m == 1) | (m == 3), 255, 0).astype(np.uint8); q = np.zeros_like(a); cv2.fillPoly(q, [o([(470, 165), (720, 165), (720, 300), (672, 318), (600, 330), (470, 275)])], 255); f = im.astype(int); tan = ((f[..., 1] > f[..., 0] * .92) & (f[..., 1] > 52) & (q > 0)).astype(np.uint8) * 255; tan = cv2.morphologyEx(tan, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8)); a[q > 0] = 0; a |= cv2.dilate(tan, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (6, 6))); n, J, st, _ = cv2.connectedComponentsWithStats(a, connectivity=8); a[J != 1 + int(np.argmax(st[1:, 4]))] = 0; a = cv2.GaussianBlur(a, (0, 0), .8); return turn(np.dstack([im[..., ::-1], a]), 0, 1.36)
def Q096(t, d):
    h = abs(osc(t, 2.7)); im = hall_(t); im = spr(im, deer3(), 268, 440 + 3 * osc(t, .9), 1, 1.5 * osc(t, .7)); im = P.draw(im, (190, 30, 570, 300), lambda dd, q: dd.line(q(ell(378, 160, 165, 98, 0, 50, -90, -90 + 360 * ease(seg(t, d * .5, d * .8)))), fill=(250, 210, 70), width=9 * dd.S, joint="curve"), 2) if t > d * .5 else im
    return cam(stand(im, scaled("q_huh", 1, 610), 860, 735 + 8 * h, 2 * osc(t, 2.7), 1 - .02 * h, 0), 1.04, 640, 370)
CEY = {0: (.45, .555, .128, .030), 1: (.405, .585, .172, .056), 2: (.40, .585, .205, .055), 3: (.433, .56, .158, .037), 4: (.42, .582, .172, .051), 5: (.42, .552, .162, .042)}
@functools.lru_cache(None)
def court(j, py, b):
    """A courtier (twice the sheet's size) whose eyes can look down."""
    s = cv2.resize(sp("COURT1", j), None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC); h, w = s.shape[:2]; k = int(h * .42); im = np.ascontiguousarray(s[:k, :, 2::-1]); x0, x1, y, r = CEY[j]; r *= w; sk = tuple(int(c) for c in np.median(im[int(h * (y + .035)):int(h * (y + .05)), int(w * .47):int(w * .53)].reshape(-1, 3), axis=0))
    big_ = np.zeros((720, 1280, 3), np.uint8); big_[:k, :w] = im[:720]; big_ = eyes(big_, [(w * x0, h * y, r, r), (w * x1, h * y, r, r)], sk, 0, py, b, pr=.36, lw=3); s = s.copy(); s[:k, :, :3] = big_[:k, :w, ::-1]; return s
def row(im, t, bow, y=1010, k=2.0, up=None):
    for i, (j, x) in enumerate(((0, 160), (3, 390), (1, 560), (4, 735), (5, 920), (2, 1130))): b = bow(i); s = court(j, round(-.1 + 1.05 * min(1, max(0, b)), 1), round(.42 * min(1, max(0, b)), 1)); k_ = (760, 720, 740, 660, 720, 560)[i] / s.shape[0]; im = stand(im, cv2.resize(s, None, fx=k_, fy=k_, interpolation=cv2.INTER_AREA), x, y - 40, 0, 1 - .07 * b, 0)
    return im
def hush_lids(im, t, u):
    return im
def Q097(t, d):
    im = hall_(t, .7); im = row(im, t, lambda i: ease(seg(t, .25 + .11 * i, .5 + .11 * i))); sh = ease(seg(t, .3, 1.2)) * np.clip((1 - F.YY / 260), 0, 1) * 0; r = cam(im, 1.05 + .08 * ease(t / d), 640, 330); return over(r, turn(arrow_(), 0, 1.0 + .06 * osc(t, 2)), 960, 180 + 40 * ease(seg(t, .5, 1.2)), .0)
@functools.lru_cache(None)
def arrow_(): p = Pad(60, 60); return p.out()
@functools.lru_cache(None)
def palm(): return sp("HANDS1", 7)
@functools.lru_cache(None)
def said(): p = Pad(250, 130, 2); p.shape(bez([(18, 50), (30, 14), (125, 8), (222, 14), (236, 52), (218, 92), (125, 98), (110, 98), (92, 124), (88, 98), (34, 92)], 6), (250, 240, 214), 5, (5, 7), .86, 1.03, .03); p.text(126, 55, "HORSE", 62, (92, 22, 52)); return p.out()
def Q098(t, d):
    im = row(hall_(t, .7), t, lambda i: 1.); r = cam(im, 1.13, 640, 330)
    for j, (x, a) in enumerate(((300, .15), (1330, .55), (830, .95), (1640, 1.3))): u = back(seg(t, a, a + .25)); r = over(over(r, turn(palm(), 10 * osc(t, 1.4, j), 1.0), x + 105, 1120 - 270 * u), turn(said(), 3 * osc(t, 1, j), max(.05, 1.3 * u)), x + 20, 300 + 50 * (j % 2)) if u > 0 else r
    return r
@functools.lru_cache(None)
def shadow_():
    im = I("q_shadow"); m = pmask([(262, 222), (400, 220), (470, 240), (470, 130), (520, 50), (600, 55), (670, 150), (700, 200), (860, 278), (900, 278), (956, 290), (956, 410), (840, 408), (720, 345), (800, 572), (532, 578), (560, 460), (530, 370), (440, 418), (370, 350), (276, 345)]) > 0; dk = (im.max(2) < 34) & m; n_, lb, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(dk.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))); a = (lb == 1 + np.argmax(st[1:, 4])).astype(np.uint8) * 255; a = np.maximum(a, pmask([(556, 440), (736, 440), (792, 570), (538, 574)]))
    h = cv2.dilate(np.maximum(a, m.astype(np.uint8) * 255 * (F.XX > 535) * (F.YY > 440)).astype(np.uint8), np.ones((19, 19), np.uint8)); h[575:] = 0; bg = im.copy()
    s = cv2.inpaint(cv2.resize(im[:520, 215:850], (128, 104), interpolation=cv2.INTER_AREA), (cv2.resize(h[:520, 215:850], (128, 104), interpolation=cv2.INTER_AREA) > 0).astype(np.uint8), 9, cv2.INPAINT_NS); s = cv2.resize(cv2.GaussianBlur(s, (0, 0), 4), (635, 520), interpolation=cv2.INTER_CUBIC); s = cv2.copyMakeBorder(s, 0, 200, 215, 430, cv2.BORDER_REPLICATE); q = cv2.GaussianBlur(h, (0, 0), 2.)[..., None] / 255.; wall = (F.XX < 845)[..., None]; bg = np.where(wall, bg * (1 - q) + s * q, bg)
    lo = P.hfill(im, h, 17, 40); y = (F.YY > 528)[..., None]; bg = np.where(wall & y, lo, bg); y0, y1, x0 = 262, 440, 838; k = 190; src = im[y0 - 150:y0 - 150 + 100, x0:968].astype(np.float64)
    for yy in range(y0, y1): u = (yy - y0) / (y1 - y0); w = np.clip(h[yy, x0:968] / 255., 0, 1)[:, None]; bg[yy, x0:968] = bg[yy, x0:968] * (1 - w) + w * (im[y0 - 6 - (yy - y0) % 8, x0:968].astype(np.float64) * (1 - u) + im[y1 + (yy - y0) % 8, x0:968] * u)
    return bg.clip(0, 255).astype(np.uint8), cv2.GaussianBlur(a, (0, 0), 1.).astype(np.float32)
def Q099(t, d):
    bg, a = shadow_(); u = ease(seg(t, .1, d * .7)); k = .62 + .43 * u; M = mat((620, 572), 1.5 * osc(t, .7), k); q = cv2.warpAffine(a, M.astype(np.float32), (1280, 720)); fl = .9 + .06 * math.sin(t * 13); g = (q / 255 * fl)[..., None] * (F.YY < 576)[..., None]; w = pmask([(318, 415), (415, 415), (440, 660), (312, 660)], blur=2)[..., None] / 255.; im = (bg * (1 - g * (1 - w)) + 6 * g * (1 - w)).astype(np.uint8)
    im = warp(im, [(1025, 555, 120, 90, 2.6 * math.sin(t * 46) * u, 0), (375, 480, 50, 60, 0, 2 * osc(t, 1.4))]); im = light(im, 532, 628, 120, (90, 190, 255), .2 + .06 * math.sin(t * 13)); return cam(im, 1.5 - .47 * ease(seg(t, .1, d * .6)), 420 + 220 * ease(seg(t, .1, d * .6)), 500 - 140 * ease(seg(t, .1, d * .6)))
def Q100(t, d):
    def fall(i): o = (i + 1) // 2 if i else 0; T = .55 + .10 * (11 - o); k = t - T; return 0 if k < 0 else (84 * min(1, (k / .34) ** 2)) * (1 if i % 2 == 0 else -1)
    im = emperors(throne(t), t, 23, fall, a=lambda i: 1 - ease(seg(t, d * .72, d * .82))); im = puffs(im, t - d * .72, 640, 620, 14, 40, 190, (150, 170, 190), .9, .8); return label(cam(im, 1.02 + .22 * ease(seg(t, d * .6, d)), 640, 390 - 60 * ease(seg(t, d * .6, d))), t, "3 YEARS LATER", y=985, t0=.05)
def Q106(t, d):
    u = seg(t, d * .30, d * .72); e = 1 - (1 - u) ** 2; im = I("P-FIELD"); x = 1420 - 780 * e; s = turn(sp("PROP-CART", 6), 0, 2.6)
    if u < 1: im = shadow(im, x, 640, 150, 18, .5); im = spr(im, s, x, 500, 1, 90 + 540 * e * 0 + 720 * e) if u > 0 else im; im = stand(im, scaled("PROP-CART", 2, 90), 380, 640, 6 * osc(t, 2)) if t < d * .34 else im
    else: k = t - d * .72; im = stand(im, s, 640, 660, 10 * math.exp(-k * 5) * math.cos(k * 20)); c = back(seg(k, .12, .35)); im = spr(im, sp("PROP-CART", 5), 640, 212 - 260 * (1 - c), 1.25, 3 * osc(t, 1.2)) if c > 0 else im
    return label(cam(im, 1.08, 640, 420), t, "NEXT: VINEGAR", y=975, t0=d * .74)
KEYS = [f"O{i:03d}" for i in range(1, 16)] + [f"Q{i:03d}" for i in range(1, 107)]
def fr(k, t, d): return (globals().get(k) or getattr(Z, k))(t, d)
def plan():
    """[(key, film start, duration, voice file, voice in, text)]: opening and the whole Qin act, breathing room as in the narration."""
    o = []; t = 0.
    for f in "OQ":
        J = json.load(open(O_ + f"vo/vo_{f}.json"))["lines"]
        for i, x in enumerate(J): s0 = max(0, x["start"] - .12); nx = J[i + 1]["start"] - .12 if i + 1 < len(J) else x["end"] + .55; o.append((x["key"], t, nx - s0, f, s0, x["text"])); t += nx - s0
    return o, t
def main(M_):
    fr = M_.fr; PL, TOT = M_.plan(); m = sys.argv[1]
    if m == "still":
        o = []
        for k, _, d, *_ in PL:
            if k in sys.argv[2:]: o.append(np.hstack([cv2.resize(fr(k, x * d, d), (640, 360), interpolation=cv2.INTER_AREA) for x in (.10, .5, .92)])); cv2.putText(o[-1], k, (6, 350), 0, .7, (0, 255, 255), 2)
        cv2.imwrite(O_ + "s.jpg", np.vstack(o), [1, 84])
    elif m == "sheet":
        a = sys.argv[2:]; o = []
        for k, _, d, *_ in PL:
            if a and k[0] not in a: continue
            im = cv2.resize(fr(k, .72 * d, d), (384, 216), interpolation=cv2.INTER_AREA); cv2.putText(im, k, (5, 210), 0, .45, (0, 255, 255), 1); o.append(im)
        while len(o) % 6: o.append(o[0] * 0)
        cv2.imwrite(O_ + "sheet.jpg", np.vstack([np.hstack(o[i:i + 6]) for i in range(0, len(o), 6)]), [1, 86])
    elif m == "leak":
        for k, _, d, *_ in PL:
            if len(sys.argv) > 2 and k not in sys.argv[2:]: continue
            a = fr(k, .3 * d, d).copy(); fr(k, .9 * d, d); b = fr(k, .3 * d, d); s = np.abs(a.astype(int) - b).max(); print(k, "LEAK" if s > 3 else "ok", s, flush=True) if s > 3 else None
        print("leak check done")
    elif m == "film":
        n = round(TOT * 30); a, b = int(sys.argv[2]), min(n, int(sys.argv[3])); v, g = F.look()
        p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", "30", "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "22", "-maxrate", "7M", "-bufsize", "14M", "-threads", "2", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", sys.argv[4]], stdin=subprocess.PIPE)
        for i in range(a, b):
            t = i / 30; k, t0, d, *_ = [q for q in PL if q[1] <= t + 1e-6][-1]; im = fr(k, t - t0, d); p.stdin.write(np.clip(im.astype(np.float32) * v + g[i // 2 % 5] * .55, 0, 255).astype(np.uint8).tobytes()); i % 150 or print(i, n, flush=True)
        p.stdin.close(); print("done", p.wait(), b - a)
if __name__ == "__main__": main(sys.modules["__main__"])
