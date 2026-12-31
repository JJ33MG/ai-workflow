"""Act 4: William the Conqueror, then the verdict.   run.sh act4.py still W001 ... | film out.mp4 act4.wav | ready"""
import os, sys, json, math, functools
import standin
from act3 import *
import act as A
NW = 6
# ================================================================ the map of the Channel, the same paper as the map of act 2
GL = dict(LO=(-.12, 51.5), HA=(.55, 50.9), RO=(1.1, 49.44), CA=(-.36, 49.18), MA=(1.72, 48.99), PA=(2.35, 48.86), YO=(-1.08, 53.96), SE=(.1, 49.47), S2=(-.12, 49.42)); GX = lambda lo, la: ((lo + 9.5) * 66., (55.4 - la) * 102.)
@functools.lru_cache(None)
def gmap(only=False):
    """The Channel at twice the size; `only`: Great Britain alone, for lifting it off the map."""
    H, W = 1440, 2560; r = np.random.default_rng(4); lnd = np.zeros((H, W), np.uint8)
    for q in LD:
        P_ = [np.array(GX(*p)) * 2 for p in q]; gb = min(p[0] for p in q) > -9 and max(p[0] for p in q) < 3 and max(p[1] for p in q) > 55
        if only and not gb: continue
        cv2.fillPoly(lnd, [np.int32(P_)], 255, cv2.LINE_AA)
    lnd = cv2.GaussianBlur(lnd, (0, 0), 1.2); n = lambda s, k: cv2.resize(r.normal(0, 1, (s, s * 2)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)[..., None] * k; e = cv2.morphologyEx(lnd, cv2.MORPH_GRADIENT, np.ones((7, 7), np.uint8))[..., None] / 255.; w = lnd[..., None] / 255.
    land = (np.zeros((H, W, 3), np.float32) + (np.float32([120, 196, 214]) if only else np.float32([150, 200, 232]))) * (1 + n(9, .06) + n(40, .05) + n(300, .025))
    if only: o = (land * (1 - e) + np.float32([18, 12, 20]) * e).clip(0, 255).astype(np.uint8); return np.ascontiguousarray(np.dstack([o[..., ::-1], lnd]))
    sea = (np.zeros((H, W, 3), np.float32) + np.float32([158, 142, 96])) * (1 + n(8, .05) + n(60, .04)); d = cv2.distanceTransform((lnd < 128).astype(np.uint8), cv2.DIST_L2, 5)[..., None]
    for k in (1, 2, 3): sea = sea * (1 - .22 * np.exp(-((d - 24 * k) / 3.) ** 2))
    sh = cv2.GaussianBlur(cv2.warpAffine(lnd, np.float32([[1, 0, 12], [0, 1, 16]]), (W, H)), (0, 0), 9)[..., None] / 255.; sea = sea * (1 - .35 * sh); o = sea * (1 - w) + land * w; o = o * (1 - e) + np.float32([18, 12, 20]) * e; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); v = np.maximum(np.abs(X / W - .5), np.abs(Y / H - .5)) * 2; return (o * (1 - .38 * np.clip((v - .72) / .28, 0, 1) ** 1.5)[..., None]).clip(0, 255).astype(np.uint8)
def gv(z, lo, la): x, y = GX(lo, la); hw, hh = 640 / z, 360 / z; return z, F.cl(x, hw, 1280 - hw), F.cl(y, hh, 720 - hh)
def gdraw(C): z, cx, cy = C; k = .75 * z; return cv2.warpAffine(gmap(), np.float32([[k, 0, 960 - 2 * k * cx], [0, k, 540 - 2 * k * cy]]), (1920, 1080), flags=cv2.INTER_LINEAR)
def gp(C, lo, la): z, cx, cy = C; x, y = GX(lo, la); return 960 + 1.5 * z * (x - cx), 540 + 1.5 * z * (y - cy)
def gpin(r, C, k, txt, u=1., size=54, col=(84, 20, 48)):
    if u <= 0: return r
    x, y = gp(C, *GL[k]); s = pin_(txt, size, col); v = back(u); return over(r, turn(s, 0, max(.05, v)) if v < .99 else s, x, y - s.shape[0] / 2 * v - 260 * (1 - min(1, u)) + 4)
def gline(r, C, ks, u, col=(38, 34, 196)):
    Q = np.array([gp(C, *(GL[k] if isinstance(k, str) else k)) for k in ks]); s = np.r_[0, np.cumsum(np.hypot(*np.diff(Q, axis=0).T))]; e = s[-1] * F.cl(u, 0, 1); at_ = lambda v: (int(np.interp(v, s, Q[:, 0])), int(np.interp(v, s, Q[:, 1]))); r = r.copy()
    for w, c in ((20, (14, 8, 20)), (12, col)):
        for i in range(int(e / 34) + 1): cv2.line(r, at_(i * 34), at_(min(e, i * 34 + 20)), c, w, cv2.LINE_AA) if min(e, i * 34 + 20) > i * 34 else None
    return r, at_(e)
# ================================================================ sets and people
def wroom(t, k=.92, dark=0.): im = (I("W-ROOM") * (k - dark)).clip(0, 255).astype(np.uint8); return light(im, 420, 200, 300, (150, 210, 255), .12)
def nave(t, k=1.): return (light(I("P-NAVE"), 640, 440, 130, (90, 190, 255), .18 + .05 * osc(t, 2.1)) * k).clip(0, 255).astype(np.uint8)
def square(t, k=1.): return (I("P-CHURCH") * k).astype(np.uint8)
def face(im, e, x, y, h, r=0., f=0, a=1.): s = sp("W-FACE", e); return spr(im, s if not f else np.ascontiguousarray(s[:, ::-1]), x, y, h / s.shape[0], r, a)
def cof(im, x, y, k=1., t=0.): im = shadow(im, x, y + 95 * k, 230 * k, 18 * k, .6); s = sp("W-PROPS", 1); return spr(im, s, x, y, 420 * k / s.shape[1])
FOLK = (("TOWN1", 0), ("TOWN1", 1), ("TOWN1", 2), ("TOWN1", 3), ("TOWN2", 0), ("TOWN2", 1), ("TOWN2", 2), ("TOWN2", 3), ("TOWN1", 4))
def folk(im, t, L, h=400, y=712, f=2., on=False, r=2., k=None):
    for i, (j, x, *m) in enumerate(L): n, q = FOLK[j]; s = scaled(n, q, h, bool(m and m[0])); s = tint_(s, k) if k else s; im = hop(im, s, x, y, t + .23 * i, f, r) if on else stand(im, s, x, y, r * osc(t, .7, i))
    return im
def monks(im, t, L, h=400, y=712, r=2., on=False):
    for i, (j, x, *m) in enumerate(L): s = scaled("CLERGY", j, h, bool(m and m[0])); im = hop(im, s, x, y, t + .31 * i, 2., 2) if on else stand(im, s, x, y, r * osc(t, .6, i))
    return im
@functools.lru_cache(None)
def stamp_(n): p = Pad(760, 320, 2); p.shape([(12, 12), (748, 12), (748, 308), (12, 308)], (248, 238, 214), 6, (6, 7), .88, 1.02, .04); p.line([(34, 34), (726, 34), (726, 286), (34, 286), (34, 34)], 12, (178, 30, 44)); p.text(300, 166, "PROBLEM", 150, (178, 30, 44)); p.shape(ell(620, 160, 92, 92), (178, 30, 44), 6, (7, 8)); p.text(620, 166, str(n), 150, CREAM, ink=5); return p.out()
def stamp(r, t, n, t0, x=960, y=860, k=1.):
    """Problem number n: it falls on the picture like a rubber stamp."""
    if t < t0: return r
    u = seg(t, t0, t0 + .13); s = shake(t, t0 + .13, 16); return over(r, turn(stamp_(n), -5, (1.9 - .9 * u) * k), x + s[0], y + s[1], min(1, 2.5 * u))
@functools.lru_cache(None)
def bill(): p = Pad(300, 370, 2); p.shape([(16, 12), (286, 18), (280, 356), (10, 350)], (246, 238, 214), 6, (7, 8), .85, 1.03); p.text(148, 66, "BILL", 90, (150, 36, 44)); [p.line([(44, 130 + 34 * i), (250, 132 + 34 * i)], 5, (120, 90, 90)) for i in range(4)]; p.text(148, 302, "ONE GRAVE", 58, (54, 28, 44)); return p.out()
@functools.lru_cache(None)
def flame(j): s = 1 if j % 2 else -1; p = Pad(120, 190, 2); p.shape(bez([(60 + 8 * s, 8), (92, 70), (104, 124), (60, 180), (16, 124), (34, 78)], 7), (240, 120, 40), 6, (7, 8), .7, 1.25); p.flat(bez([(60 + 4 * s, 70), (80, 112), (76, 146), (60, 166), (42, 146), (42, 116)], 7), (255, 214, 110)); return p.out()
def smokes(im, t, x, y, n=6, col=(120, 116, 130), h=260, w=40, k=1., a=.6):
    for i in range(n): u = (t * .35 + i / n) % 1; im = spr(im, blob(48, col[::-1]), x + w * math.sin(i * 2.3 + t) + 40 * u, y - h * u, k * (.5 + 1.6 * u), 0, a * (1 - u))
    return im
def firecity(t, k=1.): im = I("P-FIRE"); im = fires(im, t, [(330, 90, 40, 70), (470, 250, 34, 60), (770, 240, 34, 60), (980, 110, 44, 70), (180, 150, 40, 60)], 1.7); return (sparks(im, t, 640, 400, 26, 500, 380) * k).clip(0, 255).astype(np.uint8)
def snow(im, t, n=90):
    g = np.random.default_rng(8); o = im.copy()
    for i in range(n): z = g.uniform(.4, 1.3); cv2.circle(o, (int((g.uniform(0, 1280) + 26 * t * z + 14 * math.sin(t * z + i)) % 1280), int((g.uniform(0, 720) + 70 * t * z) % 720)), int(1 + 2.4 * z), (246, 244, 240), -1, cv2.LINE_AA)
    return cv2.addWeighted(o, .8, im, .2, 0)
# ================================================================ who he was
def W001(t, d): im = I("W-HERO"); return name_(cam(im, 1.04 + .10 * ease(t / d), 640 + 14 * osc(t, .3), 350 + 9 * osc(t, .45)), t, "WILLIAM", "The Conqueror", d - .3)
def W002(t, d):
    C = gv(1.02 + .05 * t / d, -1.5, 51.6); r = gdraw(C); T = d * .52; r, e = gline(r, C, ((1.55, 50.2), (1.1, 50.45), "HA"), ease(seg(t, .15, T))); r = gpin(r, C, "HA", "1066", seg(t, T - .1, T + .15), 60, (150, 36, 44)) if t < T + .5 else r
    if t < T + .1: s = scaled("W-PROPS", 0, 120); r = over(r, turn(s, 5 * osc(t, 1.4), .9), e[0], e[1] - 60); r = over(r, turn(sp("W-FACE", 0), 5 * osc(t, 1.4), .62), e[0], e[1] - 140)
    u = ease(seg(t, T + .5, d * .95))
    if u > 0:
        g = gmap(True); q = r.astype(np.float32); m = cv2.warpAffine(g, np.float32([[.75 * C[0], 0, 960 - 1.5 * C[0] * C[1]], [0, .75 * C[0], 540 - 1.5 * C[0] * C[2]]]), (1920, 1080)); a0 = m[..., 3:] / 255.; q = q * (1 - a0) + np.float32([84, 70, 40]) * a0; r = q.clip(0, 255).astype(np.uint8); k = 1 + .10 * u; M_ = np.float32([[k, 0, 960 * (1 - k)], [0, k, 540 * (1 - k) - 120 * u]]); m2 = cv2.warpAffine(m, M_, (1920, 1080)); sh = cv2.GaussianBlur(cv2.warpAffine(m[..., 3], np.float32([[1, 0, 30 * u], [0, 1, 40 * u]]), (1920, 1080)), (0, 0), 14)[..., None] / 255. * .5; r = (r * (1 - sh)).astype(np.uint8); r = over_(r, m2); r = over(r, turn(sp("HANDS1", 6), 8, 1.3), 1190, 250 - 120 * u)
    return r
def over_(r, s): a = s[..., 3:].astype(np.float32) / 255; return (r * (1 - a) + s[..., 2::-1] * a).astype(np.uint8)
def W003(t, d):
    im = I("P-STREET"); x = go(t, d, 980, 640, 0, .7); L = ((5, 180), (4, 330, True), (6, 1130), (1, 1260))
    im = folk(im, t, [(5, 150), (0, 290)], 390); im = folk(im, t, [(1, 1190, True)], 390); im = walk(im, "W-BODY", 3, 470, x, 716, t, 1.5, mir=True, hip=.72, lean=.5); r = cam(im, 1.05, 640, 380); r = say(r, t, "THE BASTARD!", 330, 330, .3, size=70); return say(r, t, "PSST...", 1640, 350, d * .5, size=60, flip=True)
def W004(t, d):
    im = I("P-STREET"); im = folk(im, t, [(5, 150), (0, 290)], 390, r=5); im = folk(im, t, [(1, 1190, True)], 390, r=5); im = stand(im, scaled("W-BODY", 0, 500), 700, 716, 1.2 * osc(t, .6)); q = 14 * math.sin(t * 11); im = spr(im, sp("HANDS1", 7), 390, 320, .62, q); im = spr(im, np.ascontiguousarray(sp("HANDS1", 7)[:, ::-1]), 1030, 320, .62, -q); r = cam(im, 1.05, 640, 380); return say(r, t, "GOOD MORNING, SIR!", 420, 300, .25, size=70)
# ================================================================ Christmas Day 1066
def crowncome(im, t, d, x, y0, y1, w): u = ease(seg(t, .1, d * .8)); return spr(im, sp("PROP-CART", 5), x, y0 + (y1 - y0) * u, w / sp("PROP-CART", 5).shape[1], 2 * osc(t, .8))
@functools.lru_cache(None)
def bare(h):
    """William before the crown: the same drawing with his own round bowl haircut on top."""
    s = sp("W-BODY", 0).copy(); H, W = s.shape[:2]; cut_ = int(.128 * H); s[:cut_] = 0; o = np.zeros_like(s); c = (int(.5 * W), int(.150 * H)); cv2.ellipse(o, c, (int(.188 * W), int(.105 * H)), 0, 180, 360, (30, 16, 26, 255), -1, cv2.LINE_AA); cv2.ellipse(o, c, (int(.188 * W) - 4, int(.105 * H) - 4), 0, 180, 360, (92, 52, 34, 255), -1, cv2.LINE_AA)
    for i in range(-3, 4): cv2.ellipse(o, (c[0] + int(i * .045 * W), c[1]), (6, int(.075 * H)), i * 5, 200, 330, (58, 32, 26, 255), 2, cv2.LINE_AA)
    a = s[..., 3:] / 255.; s = np.dstack([(s[..., :3] * a + o[..., :3] * (1 - a)).astype(np.uint8), np.maximum(s[..., 3], o[..., 3])]); k = h / H; return cv2.resize(np.ascontiguousarray(s), None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC)
def W005(t, d): im = nave(t, .9); im = light(im, 640, 330, 330, (90, 200, 255), .3); im = stand(im, scaled("CLERGY", 2, 460), 900, 712, 1 * osc(t, .5)); im = stand(im, bare(500), 640, 716, .0); im = crowncome(im, t, d, 640, 20, 243, 132); return label(cam(im, 1.05 + .12 * ease(t / d), 660, 330), t, "CHRISTMAS DAY, 1066", y=965, t0=.3, size=96)
def W006(t, d):
    im = nave(t); im = stand(im, scaled("W-BODY", 0, 330), 640, 560, .8 * osc(t, .6)); a = abs(math.sin(t * 7)); im = folk(im, t, [(0, 110), (5, 290), (6, 980), (4, 1180)], 430, 760 - 26 * a, r=5)
    for i, x in enumerate((200, 390, 890, 1080)): s = sp("HANDS1", (5, 7)[i % 2]); im = spr(im, s, x, 500 - 40 * abs(math.sin(t * 7 + i)), .55, 10 * math.sin(t * 8 + i))
    r = cam(im, 1.05, 640, 370); return say(r, t, "HURRAY!", 860, 380, .2, size=96)
def W007(t, d):
    im = square(t, .62); im = light(im, 625, 480, 150, (90, 200, 255), .4 + .1 * math.sin(t * 9)); q = seg(t, d * .5, d * .6) * math.sin(t * 30) * 2; im = stand(im, scaled("SOL1", 0, 440), 330, 712, q + 1 * osc(t, .7)); im = stand(im, scaled("SOL1", 1, 420, True), 930, 712, -q + 1 * osc(t, .8)); r = cam(im, 1.05, 640, 380); r = say(r, t, "HURRAY!", 940, 560, .15, d * .45, 60); return say(r, t, "RIOT?!", 620, 330, d * .5, size=96)
def torchman(im, i, h, x, y, t):
    """A Norman guard who runs with fire on his long pole."""
    s = scaled("SOL1", i, h); w = s.shape[1]; j = abs(math.sin(t * 3.4 * math.pi)) * 14; im = hop(im, s, x, y, t, 3.4, 5); fx, fy = x - w * .46, y - h - 6 - j * .4; im = light(im, fx, fy, 150, (70, 160, 255), .5); return spr(im, flame(int(t * 9 + i) % 2), fx, fy, .62, 4 * math.sin(t * 9))
def W008(t, d): im = firecity(t, .55 + .5 * ease(seg(t, .1, .7))); im = torchman(im, 0, 420, go(t, d, -160, 940), 712, t); im = torchman(im, 1, 400, go(t, d, -520, 560), 700, t + .2); return cam(im, 1.04, 640, 370)
def trot3(im, s, x, y, t): return hop(im, s, x, y, t, 3.4, 5)
def W009(t, d): im = nave(t, .62); im = light(im, 640, 60, 420, (60, 130, 255), .35 + .08 * math.sin(t * 9)); im = smokes(im, t, 260, 420, 6, h=360); im = smokes(im, t + 1, 1040, 420, 6, h=360); im = stand(im, scaled("W-BODY", 1, 560), 640 + 3 * math.sin(t * 40), 716, .6 * math.sin(t * 33)); im = spr(im, sp("PROP-CART", 5), 640 + 5 * math.sin(t * 40), 168, .55, 4 * math.sin(t * 36)) if 0 else im; return label(cam(im, 1.06 + .1 * t / d, 640, 360), t, "MERRY CHRISTMAS", y=965, t0=.15, size=112)
def W010(t, d): im = np.zeros((720, 1280, 3), np.uint8) + np.uint8([30, 14, 26]); im = light(im, 640, 340, 420, (70, 170, 255), .5 + .06 * osc(t, 3)); u = ease(seg(t, d * .1, d * .45)); s = flame(int(t * 8) % 2); im = spr(im, candle(True), 640, 420, 1.9, 0, u) if u > 0 else im; im = spr(im, s, 640, 330 - 70 * u, 2.3 * (1 - .80 * u), 3 * math.sin(t * 11), 1 - u); r = cam(im, 1.0, 640, 360); return pinned3(label(r, t, "REMEMBER THIS", y=960, t0=d * .5, size=96), t, d * .48)
def pinned3(r, t, T): u = back(seg(t, T, T + .25)); return over(r, turn(pin3(), 0, 1.5 * max(.05, u)), 960, 190 - 260 * (1 - min(1, u))) if u > 0 else r
def W011(t, d):
    im = (I("P-FIELD") * np.float32([.70, .62, .66])).astype(np.uint8)
    for i, x in enumerate((210, 480, 830, 1090)): im = light(im, x, 262, 70, (60, 130, 255), .5 + .12 * math.sin(t * 7 + i)); im = smokes(im, t + i, x, 262, 6, (84, 78, 92), 240, 22, .8, .7)
    x = go(t, d, 1420, 760, 0, 1.); im = stand(im, scaled("W-RIDE", 0, 390, True), x, 700, 1.5 * math.sin(t * 6)); return label(cam(im, 1.04 + .04 * t / d, 640, 380), t, "THE NORTH OF ENGLAND", y=965, t0=.4, size=88)
def W012(t, d): im = (I("P-FIELD") * np.float32([.86, .74, .72])).astype(np.uint8); g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)[..., None].astype(np.float32); s = np.clip((F.YY - 262) / 60, 0, 1)[..., None]; im = (im * (1 - .72 * s) + (g * .7 + 110) * .72 * s).clip(0, 255).astype(np.uint8); im = spr(im, hut(), 830, 330, 1.); im = snow(im, t); return (cam(im, 1.05 + .06 * t / d, 660, 360) * (1 - .25 * ease(t / d))).astype(np.uint8)
@functools.lru_cache(None)
def hut(): p = Pad(330, 210, 2); p.shape([(50, 90), (280, 90), (280, 196), (50, 196)], (84, 62, 64), 6, (8, 10)); p.shape([(20, 100), (90, 24), (150, 30), (180, 62), (214, 28), (250, 34), (312, 100)], (52, 36, 46), 6, (8, 10)); p.flat([(140, 120), (190, 120), (190, 196), (140, 196)], (26, 14, 26)); p.line([(166, 60), (200, 100)], 7, (26, 14, 26)); return p.out()
# ================================================================ the great list
def W013(t, d):
    im = soft("W-ROOM", 5, .85); im = light(im, 640, 400, 420, (90, 190, 255), .28)
    for i in range(3): u = seg(t, .1 + .25 * i, .5 + .25 * i); s = sp("W-PROPS", 2); im = spr(im, s, 270 + 24 * (i % 2), 636 - 150 * i - 700 * (1 - u * u), 300 / s.shape[1], 3 * (i - 1)) if u > 0 else im
    im = stand(im, scaled("W-BODY", 4, 540), 780, 716, 1.6 * osc(t, 1.3)); im = puffs(im, t - .5, 270, 700, 9, 22, 100, (170, 180, 204)) if t > .5 else im; return cam(im, 1.05, 620, 390)
def tick_(im, x, y, u, k=1.): return P.draw(im, (int(x - 70 * k), int(y - 60 * k), int(x + 70 * k), int(y + 60 * k)), lambda dd, q: [dd.line(q([(x - 40 * k, y), (x - 10 * k, y + 32 * k), (x - 10 * k + 58 * k * min(1, u * 1.5), y + 32 * k - 72 * k * min(1, u * 1.5))]), fill=c, width=int(w * k * dd.S), joint="curve") for c, w in ((INK, 22), ((120, 220, 110), 12))], 2) if u > .1 else im
def W014(t, d):
    im = I("P-STREET"); x = go(t, d, -120, 860); im = folk(im, t, [(3, 1030), (2, 1180)], 380); im = walk(im, "EXPED", 2, 400, x, 712, t, 1.6, hip=.60) if 0 else im; im = hop(im, scaled("SERV", 3, 420, True), x - 130, 712, t, 2.3, 3); im = hop(im, scaled("SERV", 3, 420, True), x - 380, 712, t + .3, 2.3, 3)
    for i, (a, b) in enumerate(((330, 380), (560, 330), (860, 380))): im = tick_(im, a, b, seg(t, d * (.25 + .2 * i), d * (.25 + .2 * i) + .3))
    return label(cam(im, 1.05, 640, 380), t, "HOW MUCH IS IT?", y=150, t0=.3, size=88)
def W015(t, d):
    a, b = d * .30, d * .60
    if t < a: im = I("P-FIELD"); im = spr(im, sp("PROP-SKULL", 7), 640, 480, 1.9, -4 + 2 * osc(t, 1)); return cam(tick_(im, 940, 300, seg(t, a * .4, a * .8), 1.6), 1.05, 640, 380)
    if t < b: im = I("P-FIELD"); im = mill(im, 640, 420, t); return cam(tick_(im, 900, 300, seg(t, a + (b - a) * .4, a + (b - a) * .8), 1.6), 1.05, 640, 380)
    im = I("P-FIELD"); im = light(im, 640, 460, 360, (90, 190, 255), .25); s = norim("PROP-HORSE2", 1, 330); k = 1 + .05 * seg(t, b, b + .5); im = stand(im, s, 640, 690, 0, 1, k - .0) if 0 else stand(im, s, 640, 690, 1.5 * osc(t, 1.2), 1 / k); u = back(seg(t, b + .4, b + .65)); im = spr(im, tag3("No. 4,816", 66, (150, 36, 44)), 660, 330, max(.05, u), 4 * osc(t, 1)) if 0 else spr(im, tag3("PIG", 90, (150, 36, 44)), 660, 330, max(.05, u), 4 * osc(t, 1)) if u > 0 else im; return tick_f(cam(im, 1.05, 640, 380), t, b)
def tick_f(r, t, b): return r
def mill(im, x, y, t):
    """A water mill (England had no windmills yet)."""
    im = spr(im, hut2(), x + 70, y + 40, 1.25); wx, wy, R = x - 90, y + 70, 105; a0 = t * 60
    def f(dd, q):
        for i in range(8): a = math.radians(a0 + 45 * i); c, s_ = math.cos(a), math.sin(a); dd.line(q([(wx, wy), (wx + R * c, wy + R * s_)]), fill=INK, width=int(15 * dd.S)); dd.line(q([(wx, wy), (wx + R * c, wy + R * s_)]), fill=(150, 98, 56), width=int(8 * dd.S)); Q = [(wx + (R - 8) * c - 26 * s_, wy + (R - 8) * s_ + 26 * c), (wx + (R - 8) * c + 26 * s_, wy + (R - 8) * s_ - 26 * c), (wx + (R + 20) * c + 26 * s_, wy + (R + 20) * s_ - 26 * c), (wx + (R + 20) * c - 26 * s_, wy + (R + 20) * s_ + 26 * c)]; dd.polygon(q(Q), fill=(176, 118, 68)); dd.line(q(Q + Q[:1]), fill=INK, width=int(5 * dd.S), joint="curve")
        for r_ in (R - 14, 48): dd.line(q([(wx + r_ * math.cos(a), wy + r_ * math.sin(a)) for a in np.linspace(0, 6.3, 40)]), fill=INK, width=int(17 * dd.S), joint="curve"); dd.line(q([(wx + r_ * math.cos(a), wy + r_ * math.sin(a)) for a in np.linspace(0, 6.3, 40)]), fill=(150, 98, 56), width=int(9 * dd.S), joint="curve")
        dd.polygon(q(ell(wx, wy, 15, 15)), fill=(90, 60, 50), outline=INK); W_ = [(x - 330, wy + 74)] + [(x - 330 + 22 * i, wy + 74 + 6 * math.sin(i * .9 + t * 6)) for i in range(31)] + [(x + 330, wy + 128), (x - 330, wy + 128)]; dd.polygon(q(W_), fill=(74, 140, 170)); dd.line(q(W_[1:32]), fill=INK, width=int(6 * dd.S), joint="curve"); [dd.line(q([(x - 300 + 90 * i + 40 * ((t * 2) % 2), wy + 100), (x - 260 + 90 * i + 40 * ((t * 2) % 2), wy + 98)]), fill=(200, 232, 240), width=int(5 * dd.S)) for i in range(6)]
    return P.draw(im, (x - 350, y - 80, x + 350, y + 210), f, 2)
@functools.lru_cache(None)
def hut2(): p = Pad(230, 260, 2); p.shape([(26, 100), (204, 100), (204, 246), (26, 246)], (150, 100, 66), 6, (8, 10)); p.shape([(6, 112), (115, 20), (224, 112)], (112, 40, 48), 6, (8, 8)); p.flat([(92, 170), (138, 170), (138, 244), (92, 244)], (46, 24, 34)); return p.out()
@functools.lru_cache(None)
def norim(n, i, h, mir=False, px=9):
    """An animal without the white sticker rim round it."""
    s = sp(n, i).copy(); s[..., 3] = cv2.GaussianBlur(cv2.erode(s[..., 3], cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (px, px))), (0, 0), .7); k = h / s.shape[0]; s = cv2.resize(s, None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC); return np.ascontiguousarray(s[:, ::-1]) if mir else s
def W016(t, d):
    im = I("P-FIELD"); u = ease(seg(t, d * .30, d * .9)); im = (im * (1 - .45 * ease(seg(t, d * .3, d)))).astype(np.uint8)
    def f(dd, q): Q = [(500, 470), (780, 456), (850, 590), (450, 606)]; dd.line(q(Q + Q[:1]), fill=INK, width=int(15 * dd.S), joint="curve"); dd.line(q(Q + Q[:1]), fill=(240, 210, 110), width=int(7 * dd.S), joint="curve")
    im = light(im, 645, 530, 210, (110, 240, 200), .30); im = P.draw(im, (420, 430, 880, 630), f, 2); y = 700 - 620 * u
    if u > .01: im = P.draw(im, (380, 0, 900, 720), lambda dd, q: dd.polygon(q([(470, 720), (470, y + 230), (520, y + 230), (520, y + 60), (556, y), (592, y + 60), (592, y + 170), (645, y + 110), (698, y + 170), (698, y + 60), (734, y), (770, y + 60), (770, y + 230), (820, y + 230), (820, 720)]), fill=(24, 10, 28, 140)), 2)
    q = back(seg(t, d * .55, d * .7)); r = cam(im, 1.04 + .10 * ease(t / d), 645, 420); return label(over(r, turn(sparkle("?"), 7 * osc(t, 1.1), 1.7 * max(.05, q)), 1420, 480) if q > 0 else r, t, "ONE FIELD IN FRANCE", y=150, t0=.3, size=88)
# ================================================================ the joke and the horse
def W017(t, d): im = wroom(t); im = shadow(im, 640, 690, 200, 18, .5); s = 1 + .012 * osc(t, .8); im = stand(im, scaled("W-BODY", 0, 520), go(t, d, 420, 640, 0, .8), 716, 1.6 * math.sin(t * 5) * (t < d * .8), 1 / s, 0) if 0 else walk(im, "W-BODY", 3, 540, go(t, d, 200, 640), 716, t, 1.0, hip=.72, lean=1.4); sh = 5 * math.exp(-((t * 2.0) % 1) * 9) * math.sin(t * 90); return label(cam(im, 1.05, 640, 380 + sh), t, "20 YEARS LATER", y=150, t0=.3, size=96)
def W018(t, d):
    a = d * .48
    if t < a: im = soft("P-NAVE", 5, .6); im = light(im, 640, 380, 380, (90, 190, 255), .35); s = sp("W-PEOPLE", 1); im = spr(im, s, 640, 420, 520 / s.shape[0], .6 * osc(t, 3)); return label(cam(im, 1.04 + .05 * t / a, 640, 390), t, "A MONK WRITES", y=965, t0=.15, size=92)
    im = (I("P-THRONE1") * .0 + soft("P-CASTLE", 5, .8)).astype(np.uint8); im = light(im, 640, 340, 380, (90, 190, 255), .3); s = sp("W-PEOPLE", 0); im = spr(im, s, 640, 420 + 6 * math.sin(t * 22), 560 / s.shape[0], 2 * math.sin(t * 11)); return label(cam(im, 1.05, 640, 380), t, "KING OF FRANCE", y=965, t0=a + .1, size=92)
def W019(t, d):
    im = soft("W-ROOM", 5, .8); u = ease(seg(t, d * .45, d * .9)); s = sp("W-PEOPLE", 0); im = spr(im, s, 250, 470 + 5 * math.sin(t * 22), 430 / s.shape[0], 2 * math.sin(t * 11)); f = sp("W-FACE", 4 if t > d * .45 else 0); k = 560 / f.shape[0]; g = f.copy().astype(np.float32); m = (np.clip((np.arange(f.shape[0])[:, None] - f.shape[0] * (1 - 1.15 * u)) / 18, 0, 1) * ((f[..., 0] > 150) & (f[..., 0].astype(int) > f[..., 2].astype(int) + 24) & (f[..., 1] > 80)))[..., None]; g[..., :3] = g[..., :3] * (1 - .55 * m) + np.float32([214, 40, 36]) * .55 * m; im = spr(im, g.clip(0, 255).astype(np.uint8), 850 + 4 * math.sin(t * 50) * u, 400, k, 1.2 * osc(t, .7)); r = cam(im, 1.04 + .07 * u, 700, 380); return say(r, t, "IS IT A BOY|OR A GIRL?", 520, 460, .25, size=74)
def W020(t, d):
    im = I("P-CITY") if 0 else I("P-CASTLE"); x = go(t, d, 240, 900); 
    for i in range(6): im = hop(im, tint_(scaled("SOL1", (0, 3, 0, 1)[i % 4], 300), .9), x - 330 - 120 * i, 690, t + i * .17, 2.4, 3)
    im = stand(im, scaled("W-RIDE", 0, 430), x, 706, 1.6 * math.sin(t * 6)); im = spr(im, sparkle("?"), x + 180, 260, .8, 6 * osc(t, 1.2)) if 0 else im; return cam(im, 1.05, 640, 390)
def W021(t, d): im = firecity(t); im = light(im, 640, 420, 420, (70, 150, 255), .22); x = go(t, d, 200, 760); im = stand(im, scaled("W-RIDE", 1, 460), x, 712 - 12 * abs(math.sin(t * 7)), 3 * math.sin(t * 7)); return label(cam(im, 1.05, 640, 390), t, "MANTES, 1087", y=965, t0=.3, size=96)
def ditch(im, x, w=190): return P.draw(im, (int(x - w), 560, int(x + w), 719), lambda dd, q: (dd.polygon(q([(x - w * .8, 600), (x + w * .8, 592), (x + w * .55, 720), (x - w * .55, 720)]), fill=(26, 12, 24)), dd.line(q([(x - w * .55, 720), (x - w * .8, 600), (x - w * .3, 606), (x + w * .2, 594), (x + w * .8, 592), (x + w * .55, 720)]), fill=INK, width=int(9 * dd.S), joint="curve")), 2)
def W022(t, d): im = firecity(t, .85); im = ditch(im, 880); T = d * .52; x = go(t, d, -260, 420, 0, .52); im = stand(im, scaled("W-RIDE", 1, 440) if t < T else scaled("W-RIDE", 0, 440), x, 706 - 14 * abs(math.sin(t * 8)) * (t < T), 3 * math.sin(t * 8) * (t < T)); r = cam(im, 1.05, 660, 390); return over(r, turn(sparkle("!" if t < d * .75 else "?"), 6 * osc(t, 1.5), 1.6 * back(seg(t, T + .15, T + .4))), 980, 240) if t > T + .16 else r
def saddle(im, x, y, w, t, a=1.): s = sp("PROP-SKULL", 2); return spr(im, s, x, y, w / s.shape[1], 1.4 * osc(t, .6), a)
def W023(t, d):
    im = chart().copy(); im = shadow(im, 640, 600, 300, 24, .3); im = saddle(im, 640, 390, 700, t); u = back(seg(t, d * .42, d * .56)); im = light(im, KNOB[0], KNOB[1], 90, (80, 150, 255), .45 * (.6 + .4 * math.sin(t * 9))) if u > 0 else im; r = cam(im, 1.03 + .10 * ease(t / d), 640 + (KNOB[0] - 640) * .3 * ease(t / d), 370)
    if u > 0: z = 1.03 + .10 * ease(t / d); cx = 640 + (KNOB[0] - 640) * .3 * ease(t / d); X, Y = 960 + 1.5 * z * (KNOB[0] - cx), 540 + 1.5 * z * (KNOB[1] - 370); r = over(r, turn(finger(), 180, 1.05), X, Y - 210 - 12 * osc(t, 2)); 
    return label(r, t, "HARD KNOB", x=960 + 480, y=250, t0=d * .5, size=96)
KNOB = (420, 230)
def W024(t, d):
    im = firecity(t, .8); T = d * .34; im = ditch(im, 960); s = shake(t, T, 24); im = stand(im, scaled("W-RIDE", 1, 480) if t < T else scaled("W-RIDE", 2, 500), go(t, d, -100, 560, 0, .34) if t < T else 580, 706 - 14 * abs(math.sin(t * 8)) * (t < T), 3 * math.sin(t * 8) * (t < T) + 9 * math.exp(-max(0, t - T) * 4) * (t > T)); im = splash_sparks(im, t - T, 700, 330, 26) if t > T else im
    if t > T + .2:
        for i in range(5): a = t * 3 + i * 1.257; im = spr(im, star(), 690 + 130 * math.cos(a), 170 + 34 * math.sin(a), .5, 60 * t)
    return cam(im, 1.06 + .10 * ease(seg(t, T, T + .3)), 650 + s[0], 370 + s[1])
@functools.lru_cache(None)
def star(): p = Pad(110, 110, 2); p.shape([(55 + (46 if i % 2 == 0 else 20) * math.sin(i * math.pi / 5), 55 - (46 if i % 2 == 0 else 20) * math.cos(i * math.pi / 5)) for i in range(10)], (252, 210, 80), 6, (5, 6), .75, 1.2); return p.out()
@functools.lru_cache(None)
def podium(): p = Pad(520, 200, 2); p.shape([(30, 30), (490, 30), (490, 190), (30, 190)], (150, 36, 48), 7, (10, 12), .62, 1.3, .06); p.text(260, 116, "1", 150, GOLD, ink=6); return p.out()
def W025(t, d): im = np.zeros((720, 1280, 3), np.uint8) + np.uint8([54, 26, 74]); im = light(im, 640, 300, 460, (120, 200, 255), .5); im = spr(im, podium(), 640, 610, 1.); u = back(seg(t, .1, .45)); im = saddle(im, 640, 390 - 460 * (1 - u), 330, t); im = confetti(im, t, 60); im = face(im, 4, 150, 600 + 260 * (1 - ease(seg(t, d * .35, d * .55))), 340, 2 * osc(t, .7)); return label(cam(im, 1.03 + .05 * t / d, 640, 370), t, "SADDLE 1 - KING 0", y=130, t0=d * .5, size=96)
# ================================================================ Rouen
def sick(im, t, i, x=560, y=706, h=360, b=1.5): s = scaled("W-BED", i, h); im = shadow(im, x, y, s.shape[1] * .45, 18, .55); return stand(im, s, x, y, 0, 1 + .007 * osc(t, .5), 0) if i < 2 else stand(im, s, x, y, 0, 1, 0)
def W026(t, d):
    C = gv(1.9, .9, 49.6); a = d * .42
    if t < a: r = gdraw(C); r, e = gline(r, C, ("MA", "RO"), ease(seg(t, .1, a * .85))); r = gpin(r, C, "MA", "MANTES", 1, 50); return gpin(r, C, "RO", "ROUEN", seg(t, a * .5, a * .8), 64, (150, 36, 44))
    im = wroom(t); im = sick(im, t, 0, 600); im = stand(im, scaled("SERV", 1, 400), go(t - a, d - a, -120, 190, 0, .5), 712, 2 * osc(t, 1.)); return cam(im, 1.05 + .05 * ease((t - a) / (d - a)), 620, 390)
def W027(t, d): k = 5 * min(.999, t / d); u = k % 1; im = wroom(t, .95 - .30 * math.sin(math.pi * u)); im = sick(im, t, 0, 600); r = cam(im, 1.05, 620, 390); return label(r, t, "FOR WEEKS", x=420, y=200, t0=.2, size=104)
RICH = ((1, (0., 1.)), (0, (.0, .595)), (2, (.0, .50)))
@functools.lru_cache(None)
def rich(i, h, mir=True): j, p = RICH[i]; s = part_("COURT2", j, p); k = h / s.shape[0]; s = cv2.resize(s, None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC); return np.ascontiguousarray(s[:, ::-1]) if mir else s
def richmen(im, t, y=712, off=0., k=1.):
    for i, x in enumerate((920, 1060, 1205)): im = stand(im, rich(i, 410), x + off, y, 1.4 * osc(t, .9, i))
    return im
def W028(t, d):
    im = wroom(t); im = sick(im, t, 0, 470); u = ease(seg(t, 0, d * .35)); im = richmen(im, t, off=420 * (1 - u)); q = sp("HANDS1", 1)
    for i in range(3): im = spr(im, sp("HANDS1", 6), 930 + 130 * i, 610 - 14 * (math.sin(t * 9 + i) > .3), .34, -90 + 10 * (math.sin(t * 9 + i) > .3)) if 0 else im
    r = cam(im, 1.05, 660, 390); return over(r, turn(hourglass(), 180 * ease((t * .6) % 1 if t * .6 % 1 < .25 else 1) if 0 else 4 * osc(t, 1), 1.0), 960, 330)
@functools.lru_cache(None)
def hourglass(): p = Pad(200, 280, 2); p.shape([(30, 14), (170, 14), (170, 44), (30, 44)], (150, 96, 50), 5); p.shape([(30, 236), (170, 236), (170, 266), (30, 266)], (150, 96, 50), 5); p.shape(bez([(48, 46), (152, 46), (148, 100), (108, 140), (148, 180), (152, 234), (48, 234), (52, 180), (92, 140), (52, 100)], 6), (214, 230, 228), 5, (6, 8)); p.flat([(66, 98), (134, 98), (102, 136), (98, 136)], (232, 180, 90)); p.flat([(100, 190), (140, 232), (60, 232)], (232, 180, 90)); p.line([(100, 136), (100, 200)], 3, (232, 180, 90)); return p.out()
def three(t, d, on=(1, 1, 1), hi=None):
    """What he leaves: Normandy (flag), England (crown), silver (chest)."""
    im = np.zeros((720, 1280, 3), np.uint8) + np.uint8([50, 24, 66]); im = light(im, 640, 340, 620, (90, 170, 240), .34)
    for i, (n, j, w, tx) in enumerate((("W-PROPS", 5, 150, "NORMANDY"), ("PROP-CART", 5, 230, "ENGLAND"), ("PROP-CART", 1, 250, "SILVER"))):
        u = back(seg(t, .1 + .28 * i, .4 + .28 * i)); x = 250 + 390 * i; s = sp(n, j); im = shadow(im, x, 520, 130, 16, .5); im = spr(im, s, x, 380 - 500 * (1 - u), w / s.shape[1] * (1.08 if hi == i else 1), 2 * osc(t, .7, i)); im = spr(im, tag3(tx, 58, (84, 20, 48)), x, 610, 1., 0, min(1, max(0, u)))
    return im
def W029(t, d): im = three(t, d); r = cam(im, 1.02 + .03 * t / d, 640, 370); return r
def W030(t, d): im = wroom(t); im = sick(im, t, 0, 420, h=330); u = back(seg(t, .15, .45)); im = stand(im, stool(), 1000, 706, 0); s = sp("W-PROPS", 5); im = spr(im, s, 1000, 420 - 500 * (1 - u), 300 / s.shape[0], 3 * osc(t, .9)); r = cam(im, 1.05, 680, 390); return label(r, t, "ELDEST SON: NOT HERE", y=965, t0=d * .35, size=88)
@functools.lru_cache(None)
def stool(): p = Pad(230, 190, 2); [p.shape([(x, 60), (x + 26, 60), (x + 18, 182), (x + 6, 182)], (120, 76, 44), 5) for x in (30, 172)]; p.shape([(12, 26), (218, 26), (218, 66), (12, 66)], (156, 102, 58), 6, (7, 8)); return p.out()
def W031(t, d): im = wroom(t); im = sick(im, t, 0, 420, h=330); T = d * .42; x = 700 if t < T else 700 + 560 * ease(seg(t, T, d * .95)); im = stand(im, scaled("W-SONS", 1, 450), x, 712, 2 * osc(t, 1.)) if t < T else hop(im, scaled("W-SONS", 0, 450), x, 712, t, 3.2, 4); im = puffs(im, t - T, 700, 700, 10, 20, 110, (170, 180, 204)) if t > T else im; return label(cam(im, 1.05, 680, 390), t, "SECOND SON: ALREADY GONE", y=965, t0=d * .45, size=88)
def W032(t, d): im = wroom(t); im = sick(im, t, 0, 420, h=330); x = go(t, d, 1400, 900, 0, .35); im = hop(im, scaled("W-SONS", 2, 460), x, 712, t, 2.3, 3, t < d * .35); r = cam(im, 1.05 + .06 * ease(seg(t, d * .4, d)), 720, 390); return label(r, t, "HENRY: NO LAND", y=965, t0=d * .5, size=92)
def W033(t, d): im = wroom(t); im = sick(im, t, 0, 380, h=320); T = d * .28; u = seg(t, T, T + .28); y = 690 - 760 * (1 - u * u); s = shake(t, T + .28, 18); im = stand(im, scaled("W-SONS", 3 if u >= 1 else 2, 460), 960 + (14 * math.sin(t * 9) if u >= 1 else 0), 712 - (12 * abs(math.sin(t * 9)) if u >= 1 else 0), 3 * math.sin(t * 9) * (u >= 1)); im = stand(im, scaled("PROP-CART", 1, 220), 760, y, 0) if u > 0 else im; im = puffs(im, t - T - .28, 760, 690, 10, 22, 120, (170, 180, 204)) if u >= 1 else im; r = cam(im, 1.05, 700 + s[0], 390 + s[1]); return label(r, t, "5000 POUNDS OF SILVER", y=150, t0=T + .3, size=92)
def scales(im, t, x, y, u):
    """An old pair of scales: the chest at the left, weights at the right; u 0..1 = settling."""
    a = math.radians(14 * (1 - u) * math.cos(t * 5) - 2 * u * 0); L = 210; e = [(x - L * math.cos(a), y - L * math.sin(a)), (x + L * math.cos(a), y + L * math.sin(a))]
    def f(dd, q):
        w = lambda Q, k, c: (dd.line(q(Q), fill=INK, width=int((k + 8) * dd.S), joint="curve"), dd.line(q(Q), fill=c, width=int(k * dd.S), joint="curve")); g = (206, 156, 62); w([(x, y - 20), (x, y + 300)], 14, g); w([(x - 80, y + 304), (x + 80, y + 304)], 16, g); w(e, 12, g)
        for X, Y in e: w([(X, Y), (X - 76, Y + 170)], 3, (230, 220, 200)); w([(X, Y), (X + 76, Y + 170)], 3, (230, 220, 200)); dd.polygon(q([(X - 96, Y + 170), (X + 96, Y + 170), (X + 56, Y + 200), (X - 56, Y + 200)]), fill=g); dd.line(q([(X - 96, Y + 170), (X + 96, Y + 170), (X + 56, Y + 200), (X - 56, Y + 200), (X - 96, Y + 170)]), fill=INK, width=int(6 * dd.S), joint="curve")
        X, Y = e[1]; [(dd.rectangle([*q([(X - 60 + 46 * i, Y + 118 - 14 * i)])[0], *q([(X - 24 + 46 * i, Y + 168)])[0]], fill=(128, 130, 144), outline=INK, width=int(5 * dd.S))) for i in range(3)]
    im = P.draw(im, (int(x - 330), int(y - 90), int(x + 330), int(y + 330)), f, 2); c = sp("PROP-CART", 1); return spr(im, c, e[0][0], e[0][1] + 118, 150 / c.shape[1])
def W034(t, d): im = wroom(t); im = sick(im, t, 0, 260, h=290); im = scales(im, t, 640, 330, ease(seg(t, .2, d * .75))); im = stand(im, scaled("W-SONS", 4, 450, True), 1040, 712, 1.2 * osc(t, 1.)); im = spr(im, sparkle("?"), 330, 330, .8 * back(seg(t, d * .55, d * .7)), 5 * osc(t, 1)) if t > d * .56 else im; return cam(im, 1.05, 660, 390)
def W035(t, d): T = d * .62; im = wroom(t, .78 - .3 * ease(seg(t, T, T + .4))); im = sick(im, t if t < T else T, 0 if t < d * .35 else 1, 560); on = t < T; im = light(im, 1040, 420, 230, (90, 190, 255), .4) if on else im; im = stand(im, stool(), 1040, 706, 0, .0 + 1, 0); im = spr(im, candle(on), 1040, 440, .9); im = smokes(im, t, 1040, 350, 4, (190, 190, 196), 200, 10, .4, .6) if not on else im; return label(cam(im, 1.05 + .08 * ease(t / d), 660, 390), t, "9 SEPTEMBER 1087", y=150, t0=.4, size=92)
def W036(t, d): im = wroom(t, .8); im = sick(im, 0, 1, 380, h=330); im = richmen(im, t, off=-60); q = t > d * .55; r = cam(im, 1.06, 700, 380); [None for _ in ()]; r = over(r, turn(sparkle("?"), 6 * osc(t, 1.2), 1.4 * back(seg(t, .3, .55))), 1190, 200) if .31 < t < d * .55 else r; return over(r, turn(finger(), 90, 1.0), 1680 + 30 * osc(t, 2), 330) if q else r
def W037(t, d):
    a = d * .40
    if t < a: im = wroom(t, .8); im = sick(im, 0, 1, 380, h=330); im = richmen(im, t * 3, off=1000 * ease(t / a)); im = puffs(im, t - .1, 1000, 690, 14, 26, 190, (170, 180, 204)); return cam(im, 1.05, 700, 380)
    im = I("P-CASTLE"); t0 = t - a
    for i in range(3): x = 160 + 330 * i + 560 * t0; im = stand(im, scaled("PROP-HORSE1", 1, 240), x, 700 - 12 * abs(math.sin(t * 9 + i)), 3 * math.sin(t * 9 + i)); s = rich(i, 260, False); s = s[:int(s.shape[0] * .62)]; im = spr(im, s, x - 6, 700 - 245 - 12 * abs(math.sin(t * 9 + i)), 1., 5 * math.sin(t * 9 + i))
    return cam(im, 1.05, 640, 390)
@functools.lru_cache(None)
def gate(): p = Pad(300, 380, 2); [p.shape([(16 + 54 * i, 12), (62 + 54 * i, 12), (62 + 54 * i, 368), (16 + 54 * i, 368)], ((132, 84, 48), (150, 98, 56))[i % 2], 5, (6, 8)) for i in range(5)]; [p.shape([(10, y), (292, y), (292, y + 30), (10, y + 30)], (120, 124, 138), 5, (4, 6)) for y in (70, 280)]; return p.out()
def W038(t, d):
    im = I("P-CASTLE"); T = d * .5; u = seg(t, T, T + .16); s = shake(t, T + .16, 14); g = gate(); k = .30; r = cam(im, 2.2, 640, 235)
    x, y = 960, 540 + 1.5 * 2.2 * (188 - 235); q = rich(1, 300); v = ease(seg(t, .1, T)); r = over(r, turn(q, 4 * math.sin(t * 12), .9 - .55 * v), 420 + 540 * v, 760 - 330 * v) if t < T else r
    if u > 0: r = over(r, turn(g, 0, .74), x + s[0], 340 - 330 * (1 - u) + s[1])
    return label(r, t, "CLOSED", x=960, y=850, t0=T + .3, size=130)
# ================================================================ robbed
def W039(t, d):
    im = wroom(t, .85); im = sick(im, 0, 1, 460); im = stand(im, scaled("SERV", 1, 420, True), 900, 712, 1.2 * osc(t, .8)); im = stand(im, scaled("SERV", 2 if t > d * .75 else 0, 420), 1110, 712, 1.2 * osc(t, .7, 1)) if 0 else stand(im, scaled("SERV", 0, 420, True), 1110, 712, 1.2 * osc(t, .7, 1)); q = back(seg(t, d * .5, d * .65)); c = sp("PROP-CART", 5); im = stand(im, scaled("PROP-CART", 1, 170), 700, 712, 0); im = light(im, 700, 620, 150, (110, 220, 255), .5 * q) if q > 0 else im; r = cam(im, 1.05, 680, 390); return over(r, turn(sparkle("!"), 5 * osc(t, 1.4), 1.3 * q), 1500, 200) if q > .05 else r
def carry(im, s, x, y, t, o, ow, oy, mir=False): im = hop(im, scaled("SERV", s, 410, mir), x, y, t, 2.8, 4); q = o; return spr(im, q, x + (40 if not mir else -40), y - oy - 10 * step(t, 2.8), ow / q.shape[1], 5 * math.sin(t * 9))
def W040(t, d): im = wroom(t, .85); im = sick(im, 0, 1, 420, h=330); x = go(t, d, 520, 1480); im = carry(im, 1, x, 712, t, sword(), 330, 230); x2 = go(t, d, 160, 1120); im = carry(im, 1, x2, 712, t + .2, np.ascontiguousarray(sp("SOL1", 0)[:1, :1]) if 0 else sword(), 300, 210); r = cam(im, 1.05, 680, 390); return ticks3(r, t, d, ("WEAPONS",), (.15,))
def ticks3(r, t, d, L, T, x=420, y=170):
    for i, (s, a) in enumerate(zip(L, T)): u = back(seg(t, a, a + .25)); r = over(r, turn(tag3(s, 78, (150, 36, 44)), -3, max(.05, u)), x, y + 130 * i) if u > 0 else r
    return r
@functools.lru_cache(None)
def linen(c=(240, 236, 224)): p = Pad(300, 200, 2); p.shape(bez([(20, 60), (90, 18), (200, 24), (282, 70), (270, 150), (190, 186), (80, 180), (24, 130)], 8), c, 6, (9, 11), .75, 1.05, .04); [p.line(bez([(60 + 60 * i, 50), (76 + 60 * i, 100), (58 + 60 * i, 160)], 6, False), 4, tuple(int(v * .62) for v in c)) for i in range(4)]; return p.out()
def W041(t, d): im = wroom(t, .85); a = d * .5; im = sick(im, 0, 1 if t < a else 2, 420, h=330); im = carry(im, 1, go(t, d, 640, 1720), 712, t, linen((58, 122, 78)), 230, 250); im = carry(im, 1, 420 + 950 * (t - a) / (d - a), 712, t + .2, linen(), 300, 250) if t > a else im; r = cam(im, 1.05, 680, 390); return ticks3(r, t, d, ("WEAPONS", "CLOTHES", "SHEETS"), (-1, .15, a + .1))
def W042(t, d): im = wroom(t, .8); im = sick(im, t, 2, 560); u = seg(t, 0, d * .3); im = carry(im, 0, 900 + 560 * u, 712, t, linen((150, 60, 60)), 10, 250) if u < 1 else im; im = spr(im, tag3("TOO HEAVY", 74, (84, 20, 48)), 640, 330, max(.05, back(seg(t, d * .5, d * .62))), -4) if t > d * .5 else im; return cam(im, 1.05 + .10 * ease(t / d), 640, 420)
def W043(t, d): im = wroom(t, .55); im = sick(im, t, 2, 560); return label(stamp(cam(im, 1.10, 640, 420), t, 1, .25, 960, 420, 1.15), t, "NOBODY STAYED", y=960, t0=d * .55, size=104)
@functools.lru_cache(None)
def mouse(): p = Pad(150, 90, 3); p.line(bez([(20, 66), (6, 40), (22, 18)], 8, False), 5, (150, 110, 120)); p.shape(bez([(22, 72), (30, 40), (70, 28), (110, 40), (140, 62), (120, 76), (60, 80)], 8), (138, 128, 140), 4, (4, 5)); p.shape(ell(98, 32, 14, 15), (176, 150, 160), 4, (3, 3)); p.flat(ell(118, 52, 4, 5), (20, 10, 18)); return p.out()
def W044(t, d): im = wroom(t, .72); im = sick(im, t, 2, 700, h=300); im = light(im, 420, 190, 260, (170, 220, 255), .3); u = seg(t, .3, d); x = 60 + 560 * (u if (u * 4) % 1 > 0 else u); im = spr(im, mouse(), x, 690 - 5 * abs(math.sin(t * 16)), .75, 2 * math.sin(t * 16)); return cam(im, 1.30 - .28 * ease(t / d), 660, 420)
def W045(t, d): im = wroom(t, .85); im = sick(im, t, 2, 380, h=320); x = go(t, d, 1400, 960, 0, .5); im = light(im, x, 400, 260, (110, 200, 255), .3); im = hop(im, scaled("W-PEOPLE", 2, 480), x, 712, t, 2., 2, t < d * .5); return label(cam(im, 1.05 + .06 * ease(t / d), 720, 390), t, "ONE POOR KNIGHT", y=150, t0=d * .5, size=92)
def coin(): return _coin()
@functools.lru_cache(None)
def _coin(): p = Pad(60, 60, 2); p.shape(ell(30, 30, 23, 23), (240, 200, 90), 5, (5, 6), .7, 1.2); p.line([(30, 18), (30, 42)], 4, (150, 100, 40)); return p.out()
def W046(t, d):
    im = soft("W-ROOM", 5, .8); im = light(im, 560, 380, 380, (90, 190, 255), .3); im = stand(im, scaled("W-PEOPLE", 3, 560), 560, 716, 1.4 * osc(t, .9))
    for i in range(3): v = t - .5 - .5 * i; im = spr(im, coin(), 700 + 20 * i, min(676, 420 + 700 * v * v), 1., 300 * v) if v > 0 else im
    s = sp("W-PROPS", 0); im = spr(im, s, go(t, d, 1500, 1030, .3, .7), 640, 420 / s.shape[1], 2 * osc(t, .8)); return cam(im, 1.05, 660, 390)
def seine(t): im = I("B-WATER"); return light(im, 300, 250, 220, (110, 200, 255), .15 + .04 * osc(t, 1))
def W047(t, d):
    a = d * .52
    if t < a: C = gv(1.9, .6, 49.6); r = gdraw(C); r, e = gline(r, C, ("RO", (.75, 49.38), (.5, 49.47), "SE", "S2", (-.27, 49.28), "CA"), ease(seg(t, .1, a * .95)), (186, 110, 40)); r = gpin(r, C, "RO", "ROUEN", 1, 54); r = gpin(r, C, "CA", "CAEN", seg(t, a * .55, a * .8), 64, (150, 36, 44)); return over(r, turn(sp("W-PROPS", 0), 4 * osc(t, 1.4), 150 / sp("W-PROPS", 0).shape[1]), e[0], e[1] - 24)
    im = seine(t); x = 1000 - 260 * (t - a); return cam(rowing(im, x, 400, t), 1.12, 640, 360)
def rowing(im, x, y, t, k=1.): b = 3 * osc(t, 1.); y += 5 * osc(t, .8); s = sp("W-PROPS", 1); im = spr(im, s, x + 70 * k, y - 60 * k, 300 * k / s.shape[1], b); s = np.ascontiguousarray(sp("W-PEOPLE", 4)[:, ::-1]); im = spr(im, s, x - 130 * k, y - 80 * k, 210 * k / s.shape[0], b + 5 * math.sin(t * 5)); s = sp("W-PROPS", 0); im = spr(im, s, x, y, 520 * k / s.shape[1], b); return P.draw(im, (int(x - 330 * k), int(y + 10 * k), int(x + 330 * k), int(y + 110 * k)), lambda dd, q: [dd.line(q([(x - 280 * k + 8 * math.sin(t * 3 + i) + 60 * i, y + (52 + 9 * i) * k), (x - 60 * k + 60 * i, y + (50 + 9 * i) * k)]), fill=(190, 230, 190, 180), width=int(5 * dd.S)) for i in range(4)], 2)
# ================================================================ Caen
def bearers(im, t, x, y=700, k=1.): im = cof(im, x, y - 150 - 5 * abs(math.sin(t * 5)), 1.); im = hop(im, scaled("CLERGY", 1, 330), x - 300, y, t, 2., 2); return hop(im, scaled("W-PEOPLE", 2, 340), x + 300, y, t + .25, 2., 2)
def W048(t, d): im = square(t, .92); x = go(t, d, 1560, 760); im = monks(im, t, [(0, 130), (3, 330), (2, 530)], 390); im = bearers(im, t, x); im = spr(im, candle(True), 220, 640, .6); im = spr(im, candle(True), 510, 640, .6); return label(cam(im, 1.05, 640, 390), t, "CAEN", y=150, t0=.3, size=110)
def W049(t, d):
    T = d * .52; k = ease(seg(t, T, T + .5)); im = square(t, .86); im = monks(im, t, [(0, 170), (3, 360), (2, 560)], 390, r=1); im = cof(im, 850, 560, .9)
    for i, (x, y) in enumerate(((1215, 96), (1000, 226), (1085, 222))): u = back(seg(t, T + .18 * i, T + .18 * i + .3)); im = spr(im, flame(int(t * 8 + i) % 2), x, y, .8 * max(.05, u), 3 * math.sin(t * 9 + i)) if u > 0 else im
    im = light(im, 1130, 180, 330, (60, 130, 255), .5 * k); im = smokes(im, t, 1130, 140, 6, h=200) if k > 0 else im; r = cam(im, 1.05, 700, 380); return over(r, turn(sparkle("!"), 6 * osc(t, 1.5), 1.4 * back(seg(t, T + .3, T + .5))), 760, 250) if t > T + .31 else r
def W050(t, d):
    r = tb(t); a = cam(W009s(t), 1., 640, 360)[60:960, 226:1693]; r = over(r, turn(framed(a), -3, .95), 480, 440); r = label(r, t, "1066", x=480, y=830, t0=.1, size=104); b = cam(firecity(t), 1., 640, 360)[60:960, 226:1693]; u = back(seg(t, .15, .45)); r = over(r, turn(framed(b), 3, .95), 1440 + 900 * (1 - u), 440); r = label(r, t, "AGAIN", x=1440, y=830, t0=.4, size=104)
    v = back(seg(t, d * .4, d * .55)); f = sp("W-FACE", 4); return over(r, turn(f, 3 * osc(t, 1), 1.15), 960, 900 + 420 * (1 - v)) if v > 0 else r
@functools.lru_cache(8)
def _w9(q): return W009s_(q / 8)
def W009s(t): return _w9(int(t * 8) % 8).copy()
def W009s_(t): im = nave(t, .62); im = light(im, 640, 60, 420, (60, 130, 255), .35); return stand(im, scaled("W-BODY", 1, 560), 640, 716, 0)
def W051(t, d):
    im = firecity(t); b = sp("PROP-CART", 4)
    for i, (j, h) in enumerate(((4, 390), (0, 380), (1, 370), (8, 380), (5, 370))): n, q = FOLK[j]; x = -100 - 210 * i + 760 * t / 1.6; im = hop(im, scaled(n, q, h, j == 4), x, 712, t + .2 * i, 3.4, 5); im = spr(im, b, x + 90, 520 - 16 * step(t + .2 * i, 3.4), .5, 8 * math.sin(t * 9 + i))
    return cam(im, 1.05, 640, 390)
def W052(t, d): im = square(t, .7); im = light(im, 1200, 200, 330, (60, 130, 255), .3 + .06 * math.sin(t * 8)); im = cof(im, 640, 560, 1.); im = monks(im, t, [(1, 310)], 380); return label(stamp(cam(im, 1.05, 640, 390), t, 2, .25, 1050, 300, 1.05), t, "NOBODY AT THE FUNERAL", y=960, t0=d * .5, size=96)
# ================================================================ the church and the bill
def W053(t, d): im = nave(t); x = 640; k = 1.; u = ease(t / d); im = cof(im, 640, 640 - 90 * u, 1.35 - .45 * u); im = monks(im, t, [(1, 330 + 60 * u), (0, 960 - 60 * u)], 400, 712 - 40 * u, on=t < d * .8); return cam(im, 1.10 - .05 * u, 640, 380)
def guests(im, t, r=1.5): im = folk(im, t, [(5, 90), (0, 230), (3, 360)], 350, 716, r=r); return folk(im, t, [(2, 940, True), (1, 1070, True), (7, 1200, True)], 350, 716, r=r)
def service(t, r=1.5): im = nave(t); im = stand(im, scaled("CLERGY", 2, 320), 640, 500, 1.2 * osc(t, .6)); im = cof(im, 640, 560, .8); return im
def W054(t, d): im = service(t); im = guests(im, t); r = cam(im, 1.06 + .05 * t / d, 640, 390); return say(r, t, "FORGIVE HIM.", 1030, 270, .3, size=78)
def claimer(im, t, x=350, h=430, mir=True, r=0.): return stand(im, scaled("TOWN2", 0, h, mir), x, 716, r + 1.4 * osc(t, 1.1))
def W055(t, d): im = service(t); im = folk(im, t, [(5, 90), (3, 210)], 350); im = folk(im, t, [(2, 940, True), (1, 1070, True), (7, 1200, True)], 350); T = d * .55; u = back(seg(t, T, T + .22)); im = claimer(im, t, 380, 430, True) if u >= 1 else stand(im, scaled("TOWN2", 0, 430, True), 380, 716 + 220 * (1 - max(0, u)), 0) if u > 0 else im; s = shake(t, T + .15, 12); r = cam(im, 1.06, 620 + s[0], 390 + s[1]); return say(r, t, "NO!", 640, 330, T + .1, size=150)
def W056(t, d): im = service(t); im = claimer(im, t, 380); im = folk(im, t, [(2, 940, True), (1, 1070, True), (7, 1200, True)], 350); r = cam(im, 1.08, 620, 390); r = say(r, t, "MY FATHER'S LAND!", 660, 330, .3, size=84); return over(r, turn(finger(), 180, 1.05), 960 + 70, 860 + 22 * osc(t, 2.4)) if t > d * .5 else r
def W057(t, d): im = nave(t); im = cof(im, 850, 560, 1.25); im = claimer(im, t, 330, 520); u = ease(seg(t, d * .2, d * .6)); r = cam(im, 1.08 + .10 * ease(t / d), 660, 400); return say(r, t, "THIEF!", 700, 300, d * .3, size=130)
def W058(t, d): im = square(t); im = light(im, 625, 480, 120, (90, 200, 255), .4); x = go(t, d, -160, 480, 0, .55); im = stand(im, norim("PROP-HORSE2", 1, 330), x, 700, 3 * math.sin(t * 9) * (t < d * .55)); im = spr(im, tag3("PIG", 70, (150, 36, 44)), x, 340, 1, 5 * osc(t, 1.2)); im = tick_(im, x + 130, 345, 1., .8); return cam(im, 1.05, 560, 390)
def W059(t, d): im = nave(t, .85); im = cof(im, 640, 590, 1.7); T = d * .45; u = seg(t, T, T + .16); s = shake(t, T + .16, 14); r = cam(im, 1.05, 640 + s[0], 400 + s[1]); return over(r, turn(bill(), -8 + 20 * (1 - u), (1.6 - .5 * u)), 960, 620 - 700 * (1 - u)) if u > 0 else r
def W060(t, d): im = nave(t); im = claimer(im, t, 1060, 420, False); im = monks(im, t, [(3, 300), (0, 520, True)], 420, r=2); im = spr(im, bill(), 410, 420 + 4 * osc(t, 1.4), .55, 4 * osc(t, 1)); r = cam(im, 1.07, 660, 400); return over(r, turn(check_(), 0, 1.2 * max(.05, back(seg(t, d * .55, d * .7)))), 960, 300) if t > d * .55 else r
@functools.lru_cache(None)
def check_(): p = Pad(300, 260, 2); p.line([(40, 140), (110, 210), (260, 40)], 46, INK); p.line([(40, 140), (110, 210), (260, 40)], 28, (96, 200, 110)); return p.out()
def W061(t, d):
    im = nave(t, .9); im = monks(im, t, [(0, 300), (1, 480)], 420); im = claimer(im, t, 930, 430, False)
    for i in range(6): u = seg(t, d * .35 + .12 * i, d * .35 + .12 * i + .45); im = spr(im, coin(), 570 + 230 * u, 470 - 170 * math.sin(math.pi * u), .8, 500 * u) if 0 < u < 1 else im
    return label(cam(im, 1.07, 640, 400), t, "FUNERAL ON HOLD", y=150, t0=.25, size=96)
def W062(t, d): im = nave(t, .9); im = stand(im, scaled("W-SONS", 5, 500), 700, 716, 1.2 * osc(t, .5)); im = stand(im, scaled("PROP-CART", 1, 210), 430, 712, 0); im = claimer(im, t, 1090, 420, False); im = light(im, 430, 600, 150, (110, 220, 255), .35); [None]; return cam(im, 1.05 + .06 * t / d, 660, 400)
def W063(t, d): im = nave(t, .6); im = cof(im, 640, 600, 1.4); r = cam(im, 1.08, 640, 400); r = over(r, turn(bill(), -8, 1.0), 960, 680); return label(stamp(r, t, 3, .25, 960, 300, 1.05), t, "A DEAD MAN WITH A DEBT", y=975, t0=d * .5, size=92)
# ================================================================ the hole
def W064(t, d): return cam(tomb1(t * .5, d), 1.02 + .10 * ease(t / d), 640, 370)
def W065(t, d): return label(cam(tomb1(t + d * .2, d), 1.5, 640 - 60 * ease(seg(t, d * .5, d)), 400 - 60 * ease(seg(t, d * .5, d))), t, "KING IN HOLE", x=1440, y=930, t0=.25, size=88)
@functools.lru_cache(None)
def trough():
    """The open stone coffin, front view."""
    p = Pad(520, 260, 2); p.shape([(62, 30), (458, 30), (504, 92), (16, 92)], (176, 184, 194), 6, (6, 8)); p.shape([(92, 44), (428, 44), (460, 82), (60, 82)], (34, 24, 40), 5); p.shape([(16, 90), (504, 90), (478, 244), (42, 244)], (142, 152, 164), 6, (9, 12), .74, 1.14)
    for x in (150, 260, 370): p.shape([(x - 34, 122), (x + 34, 122), (x + 32, 212), (x - 32, 212)], (124, 134, 148), 4, (5, 6), .8, 1.1); p.line([(x, 136), (x, 198)], 6, (92, 100, 116)); p.line([(x - 15, 158), (x + 15, 158)], 6, (92, 100, 116))
    return p.out()
@functools.lru_cache(None)
def lump():
    """The king under his sheet, without the bier."""
    s = sp("W-PROPS", 1).copy(); H, W = s.shape[:2]; n = int(.735 * H); g = (s[..., :3].astype(int).max(2) - s[..., :3].astype(int).min(2) < 62) & (s[..., :3].min(2) > 120); m = np.zeros((H, W), np.uint8); m[:int(.60 * H)] = 255; k, J, st, _ = cv2.connectedComponentsWithStats(g.astype(np.uint8)); j = 1 + int(np.argmax(st[1:, 4])); q = cv2.dilate((J == j).astype(np.uint8), np.ones((9, 9), np.uint8)) * 255; m = np.maximum(m, q); m[n + 14:] = 0; s[..., 3] = np.minimum(s[..., 3], cv2.GaussianBlur(m, (0, 0), .8)); return np.ascontiguousarray(s[:n + 16])
def W066(t, d):
    im = chart().copy(); s = trough(); im = spr(im, s, 640, 590, 460 / s.shape[1]); y = 240 + 110 * ease(seg(t, .2, d * .42)) + 14 * math.sin(t * 16) * (d * .42 < t < d * .62); q = lump(); im = spr(im, q, 640, y, 740 / q.shape[1])
    def f(dd, q_):
        for x0, x1, yy, c in ((270, 1010, 92, (178, 36, 48)), (424, 856, 700, (60, 110, 70))):
            u = ease(seg(t, d * .35, d * .6)); m = (x0 + x1) / 2; a, b = m + (x0 - m) * u, m + (x1 - m) * u; dd.line(q_([(a, yy), (b, yy)]), fill=c, width=int(9 * dd.S)); [dd.line(q_([(e, yy - 18), (e, yy + 18)]), fill=c, width=int(9 * dd.S)) for e in (a, b)]
    im = P.draw(im, (230, 60, 1050, 720), f, 2); return label(cam(im, 1.0 + .03 * t / d, 640, 370), t, "TOO SMALL", x=1590, y=560, t0=d * .6, size=110)
def W067(t, d): im = tomb1(t, d); r = cam(im, 1.22, 700, 330); r = flies(r, t, 5, (300, 200, 1500, 520), .5); return label(r, t, "WARM", x=1500, y=930, t0=d * .4, size=110)
def balloon(im, t, u, wob__=1.):
    """The happy germs in the round green balloon; u 0..1 = how full."""
    R = 90 + 170 * u; x, y = 640, 370; w = wob__ * (6 * u * math.sin(t * 19)); Q = [(x + (R + w * math.sin(3 * a + t * 5)) * math.cos(a), y + (R * .94 + w * math.cos(2 * a - t * 4)) * math.sin(a)) for a in np.linspace(0, 6.283, 60)[:-1]]
    im = P.draw(im, (int(x - R - 20), int(y - R - 20), int(x + R + 20), int(y + R + 60)), lambda dd, q: (dd.polygon(q([(x - 16, y + R * .92), (x + 16, y + R * .92), (x + 24, y + R + 32), (x - 24, y + R + 32)]), fill=(120, 164, 84), outline=INK), dd.polygon(q(Q), fill=(160, 204, 116)), dd.line(q(Q + Q[:1]), fill=INK, width=int(8 * dd.S), joint="curve"), dd.line(q([(x + (R - 26) * math.cos(a), y + (R - 26) * .94 * math.sin(a)) for a in np.linspace(3.5, 4.4, 12)]), fill=(224, 244, 190), width=int(12 * dd.S), joint="curve")), 2)
    return im
def W068(t, d):
    im = chart().copy(); im = balloon(im, t, .72)
    for i in range(7): g = germ(i % 3, 1, 0) if 0 else germ(i % 3); a = i * .9 + t * .5; im = spr(im, g, 640 + 125 * math.cos(a) * (.35 + .65 * ((i * .4) % 1)), 370 + 110 * math.sin(a) * (.35 + .65 * ((i * .7) % 1)), .68, 8 * math.sin(t * 5 + i))
    return cam(im, 1.05 + .08 * t / d, 640, 370)
def W069(t, d):
    u = .55 + .45 * ease(seg(t, .1, d * .9)); im = chart().copy(); im = balloon(im, t, u, 1 + u)
    for i in range(7): a = i * .9 + t * .5; im = spr(im, germ(i % 3), 640 + 140 * u * math.cos(a) * (.35 + .65 * ((i * .4) % 1)), 370 + 120 * u * math.sin(a) * (.35 + .65 * ((i * .7) % 1)), .68, 8 * math.sin(t * 5 + i))
    s = 4 * u * math.sin(t * 34); r = cam(im, 1.05, 640 + s, 370); r = label(r, t, "GAS", x=330, y=330, t0=d * .30, size=130); return label(r, t, "MORE GAS", x=1620, y=900, t0=d * .62, size=130)
def push(im, t, k):
    q = k * 5 * math.sin(t * 26); s = trough(); im = shadow(im, 640, 700, 300, 20, .6); im = spr(im, s, 640, 606, 450 / s.shape[1]); w = lump(); im = spr(im, w, 640, 408 + 14 * k * abs(math.sin(t * 6)), 620 / w.shape[1], q * .25)
    im = stand(im, scaled("CLERGY", 1, 400), 255 + 24 * k * abs(math.sin(t * 6)) + q, 712, 9 * k); im = stand(im, scaled("CLERGY", 1, 400, True), 1025 - 24 * k * abs(math.sin(t * 6)) - q, 712, -9 * k); s = scaled("CLERGY", 0, 330) if 0 else scaled("W-PEOPLE", 2, 300); return im
def W070(t, d): im = nave(t, .85); im = push(im, t, .8); return label(cam(im, 1.05 + .05 * t / d, 640, 420), t, "PUSH", y=150, t0=.3, size=120)
def W071(t, d): im = nave(t, .75 - .2 * t / d); im = push(im, t, 1.2 + t / d); q = 3 + 5 * t / d; im = light(im, 640, 460, 330, (90, 200, 180), .3 * t / d); return label(cam(im, 1.12 + .25 * ease(t / d), 640 + q * math.sin(t * 43), 440 + q * math.cos(t * 37)), t, "HARDER", y=150, t0=.2, size=130)
@functools.lru_cache(None)
def bird(j): p = Pad(110, 70, 2); w = (14, 50)[j]; p.line(bez([(8, w), (32, 32 - (w < 30) * 8), (55, 40), (78, 32 - (w < 30) * 8), (102, w)], 6, False), 11, INK); return p.out()
def W072(t, d):
    im = square(t); T = .28; s = shake(t, T, 30); v = t - T
    if v > 0:
        for i, (x, y) in enumerate(((490, 170), (770, 170), (490, 290), (770, 290), (625, 480), (625, 330))):
            for j in range(3): u = F.cl(v * .75 - .10 * j, 0, 1); im = spr(im, blob(48, (110, 196, 150)), x + (x - 625) * .7 * u + 20 * math.sin(j * 3 + i), y - 90 * u - 30 * j, .4 + 2.2 * u, 0, .75 * (1 - u)) if u > 0 else im
        for i in range(12): a = 3.4 + 2.6 * i / 11; w = 190 + 40 * (i % 4); im = spr(im, bird(int(t * 9 + i) % 2), 625 + math.cos(a) * w * v * 1.5, 150 + math.sin(a) * w * v * .9, .5)
    r = cam(im, 1.08, 640 + s[0], 340 + s[1])
    if 0 < v < 1.3: r = over(r, turn(tag3("BOOM", 220, (60, 120, 70)), -7, 1.6 - .6 * seg(v, 0, .12)), 960, 760, min(1, 4 * (1.3 - v)))
    return r
def W073(t, d):
    im = square(t); u = ease(seg(t, 0, .25)); im = P.draw(im, (560, 390, 690, 550), lambda dd, q: dd.polygon(q([(590, 540), (590, 470), (625, 440), (660, 470), (660, 540)]), fill=(255, 220, 140)), 2)
    for i in (3, 1, 4, 0, 2, 5): v = F.cl((t / d - .05 * (i % 3)) / .9, 0, 1) ** 1.5; h = int(80 + 560 * v); im = hop(im, scaled("W-FLEE", i, h // 8 * 8), 625 + (i * 2. - 5) * (12 + 105 * v), 545 + 230 * v, t + i * .2, 3.2, 5)
    im = smokes(im, t, 625, 480, 6, (110, 190, 140), 220, 60, 1., .5); return cam(im, 1.05, 640, 380)
def W074(t, d):
    im = nave(t); b = ease(seg(t, d * .45, d * .9)); im = monks(im, t * 1.6, [(3, 230)], 420, r=6); im = monks(im, t * 1.6 + .4, [(3, 430)], 400, r=6)
    for i in range(12): u = (t * .35 + i / 12) % 1; im = spr(im, blob(48, (246, 246, 244)), 380 + (320 - 330 * b) * u + 30 * math.sin(i * 2), 500 - 250 * u + 50 * math.sin(i * 1.7), .8 + 1.9 * u, 0, .75 * (1 - u)); im = spr(im, blob(48, (110, 196, 130)), 1240 - (330 + 640 * b) * u + 20 * math.sin(i * 3), 480 - 180 * u + 60 * math.sin(i * 2.7), .9 + 2.4 * u, 0, .85 * (1 - u))
    return label(cam(im, 1.05, 640, 400), t, "MORE INCENSE", y=150, t0=d * .5, size=96)
def fishcart(im, x, y, t, h=330):
    """The cart of the first act, full of fish."""
    f = sp("PROP-CART", 2)
    for i, (dx, dy, r) in enumerate(((-70, 250, -18), (70, 256, 14), (0, 292, -6), (-20, 238, 8))): im = spr(im, f, x + dx, y - dy + 4 * osc(t, 3, i), 230 / f.shape[1], r + 4 * osc(t, 2.4, i))
    return cart(im, x, y, t, h)
def W075(t, d): im = nave(t); im = smokes(im, t, 900, 520, 8, (110, 190, 140), 300, 200, 1.3, .4); x = go(t, d, -260, 760); im = fishcart(im, x, 700, t); q = sp("Q-FACE", 0); im = spr(im, q, 1070, 480 + 14 * bump(t, d * .55, .12) + 14 * bump(t, d * .75, .12) + 420 * (1 - ease(seg(t, d * .2, d * .4))), 420 / q.shape[0]); return cam(im, 1.05, 640, 400)
def W076(t, d): im = nave(t, .6); im = smokes(im, t, 640, 640, 12, (110, 196, 140), 420, 420, 1.8, .6); return label(stamp(cam(im, 1.05, 640, 390), t, 4, .25, 960, 420, 1.2), t, "YOU KNOW WHY", y=960, t0=d * .55, size=104)
def W077(t, d): im = square(t); T = d * .72; im = smokes(im, t, 625, 470, 5, (110, 190, 140), 200, 40, .8, .5); u = seg(t, .1, T); im = hop(im, scaled("CLERGY", 2, 380), 700 + 760 * u, 712, t, 4.5, 6); im = hop(im, scaled("CLERGY", 0, 370), 560 + 760 * u, 712, t + .1, 4.5, 6); im = hop(im, scaled("CLERGY", 1, 370), 410 + 760 * u, 712, t + .2, 4.5, 6); r = cam(im, 1.05, 640, 390); return say(r, t, "AMEN. BYE!", 1130, 330, .25, T, 80)
# ================================================================ the tomb, later
@functools.lru_cache(None)
def tomb_():
    """The empty grave without the painted slab: the clean right half also at the left."""
    im = I("P-TOMBFLOOR").copy(); q = im[:, 645:1280][:, ::-1]; o = im.copy(); o[:, 10:645] = q; o[:, :10] = q[:, :1]; return o
def night(t, k=.75, l=1.): im = fires(tomb_(), t, [(846, 262, 12, 22), (904, 326, 12, 24), (444, 262, 12, 22), (386, 326, 12, 24)], 1.1); return (im * k).astype(np.uint8)
@functools.lru_cache(None)
def bone(up=False): s = np.array(Image.fromarray(sp("PROP-SKULL", 1)).rotate(BONE + (90 if not up else 0), expand=True, resample=Image.BICUBIC)); a = np.argwhere(s[..., 3] > 20); return np.ascontiguousarray(s[a[:, 0].min():a[:, 0].max() + 1, a[:, 1].min():a[:, 1].max() + 1])
BONE = 17
@functools.lru_cache(None)
def flat_():
    """The painted slab, lying on the floor instead of standing."""
    s = sp("W-PROPS", 4); H, W = s.shape[:2]; w, h = 520, 250; M = cv2.getPerspectiveTransform(np.float32([(0, 0), (W, 0), (W, H), (0, H)]), np.float32([(66, 8), (w - 66, 8), (w - 6, h - 30), (6, h - 30)])); o = cv2.warpPerspective(s, M, (w, h), flags=cv2.INTER_AREA); e = np.zeros_like(o); e[22:] = o[:-22]; e[..., :3] = (e[..., :3] * .42).astype(np.uint8); a = o[..., 3:] / 255.; return np.ascontiguousarray(np.dstack([(o[..., :3] * a + e[..., :3] * (1 - a)).astype(np.uint8), np.maximum(o[..., 3], e[..., 3])]))
def slab(im, x, y, k=1., r=0.): s = flat_(); return spr(im, s, x, y, 420 * k / s.shape[1], r)
def W078(t, d): im = night(t, .62); im = light(im, 250, 300, 300, (60, 160, 240), .35 * ease(seg(t, d * .4, d))); u = seg(t, d * .35, d); im = stand(im, tint_(scaled("CLERGY", 1, 330), .28), -90 + 230 * u, 640, 1.5 * math.sin(t * 6)) if u > 0 else im; return label(cam(im, 1.05 + .12 * ease(t / d), 640, 420), t, "NOT OVER", y=150, t0=d * .5, size=96)
def W079(t, d): im = night(t, .85); im = light(im, 640, 460, 260, (80, 190, 255), .35); im = stand(im, scaled("CLERGY", 1, 400), 230, 712, 5 * abs(math.sin(t * 3))); u = ease(seg(t, .3, d * .85)); im = slab(im, 640 + 250 * u, 480 + 40 * u, .9, 8 * u); im = stand(im, scaled("CLERGY", 0, 380), 1090, 712, 1.4 * osc(t, .7)); return label(cam(im, 1.05, 650, 400), t, "1522", y=150, t0=.3, size=130)
def peek(im, t, up=1.):
    """Three faces that look down into the grave, seen from inside it."""
    return im
@functools.lru_cache(None)
def shape_(): s = sp("W-FACE", 1).copy(); s[..., :3] = (s[..., :3] * np.float32([.20, .16, .26])).astype(np.uint8); return s
def W080(t, d): im = night(t, .7); im = light(im, 640, 470, 240, (80, 190, 255), .5 + .05 * osc(t, 2)); s = shape_(); u = ease(seg(t, .15, d * .6)); q = spr(im, s, 640, 560 - 40 * u, 230 / s.shape[0]); m = pmask([(550, 380), (736, 380), (736, 508), (556, 508)], blur=3)[..., None] / 255.; im = (im * (1 - m) + q * m).astype(np.uint8); j = 12 * abs(math.sin(t * 7)) * (t > d * .55); im = slab(im, 900, 548, .8, 8); im = stand(im, scaled("CLERGY", 1, 400), 260, 712 - j, 2); im = stand(im, scaled("CLERGY", 2, 400), 1050, 712 - j, 1); r = cam(im, 1.10 + .16 * ease(t / d), 645, 440); return over(r, turn(sparkle("!"), 5 * osc(t, 1.4), 1.3 * back(seg(t, d * .55, d * .7))), 960, 180) if t > d * .56 else r
def W081(t, d): T = d * .50; im = night(t, .85); u = ease(seg(t, T, T + .3)); im = light(im, 640, 460, 230, (80, 190, 255), .4 * (1 - u)); im = slab(im, 890 - 245 * u, 520 - 70 * u, .95, 8 * (1 - u)); a = 14 * (1 - u); im = stand(im, scaled("CLERGY", 1, 400), 280, 712, a); im = stand(im, scaled("CLERGY", 2, 400), 1060, 712, -a * .6); s = shake(t, T + .28, 14); r = cam(im, 1.06, 650 + s[0], 410 + s[1]); return label(r, t, "OPEN" if t < T else "SHUT", y=150, t0=.1 if t < T else T + .28, size=130)
def W082(t, d):
    im = night(t, .6); im = slab(im, 645, 450, .95); im = light(im, 640, 200, 420, (60, 130, 255), .35 + .1 * math.sin(t * 8))
    for i, x in enumerate((180, 400, 900, 1110)): n, j = (("SOL4", 0), ("TOWN1", 4), ("TOWN2", 0), ("SOL4", 0))[i]; im = hop(im, tint_(scaled(n, j, 400, i > 1 and n == "SOL4"), .32), x + (-1, -1, 1, 1)[i] * 420 * (1 - ease(seg(t, .05, .6))), 712, t + i * .2, 3., 4)
    h = max(0, t - .7); a = 60 * abs(math.cos(h * 7)); im = spr(im, tint_(sp("PROP-SKULL", 6), .5), 640 + 50, 300 + (0 if a < 20 else -60), 1.3, 30 + a); n = min(4, int(h / .45)); im = crack(im, n); s = shake((h % .45), 0, 9 if h > 0 else 0); return label(cam(im, 1.06, 645 + s[0], 410 + s[1]), t, "1562", y=150, t0=.2, size=130)
def crack(im, n):
    if n <= 0: return im
    g = np.random.default_rng(6)
    def f(dd, q):
        for i in range(n * 2): a = i * 2.4; p = [(645, 450)]; [p.append((p[-1][0] + 34 * math.cos(a) + g.uniform(-16, 16), p[-1][1] + 13 * math.sin(a) + g.uniform(-8, 8))) for _ in range(5)]; dd.line(q(p), fill=(16, 8, 18), width=int(6 * dd.S), joint="curve")
    return P.draw(im, (420, 360, 870, 540), f, 2)
def W083(t, d):
    im = night(t, .55); im = light(im, 640, 420, 300, (80, 170, 240), .4)
    for i in range(9): v = (t - .08 * i) / d; a = 3.3 + 2.8 * i / 8; im = spr(im, sp("PROP-SKULL", 1), 645 + math.cos(a) * 760 * v, 440 + math.sin(a) * 620 * v + 40 * math.sin(t * 9 + i) * v, .30 + .5 * v, 20 * math.sin(t * 14 + i) + 40 * i) if v > 0 else im
    return cam(im, 1.05, 640, 380)
def cushion(im, y=560): return P.draw(im, (270, y - 90, 1010, y + 140), lambda dd, q: (dd.polygon(q(bez([(310, y + 20), (340, y - 46), (640, y - 70), (940, y - 46), (970, y + 20), (930, y + 104), (640, y + 126), (350, y + 104)], 8)), fill=(126, 28, 52)), dd.line(q(bez([(310, y + 20), (340, y - 46), (640, y - 70), (940, y - 46), (970, y + 20), (930, y + 104), (640, y + 126), (350, y + 104), (310, y + 20)], 8)), fill=INK, width=int(7 * dd.S))), 2)
def W084(t, d): im = soft("P-TOMBFLOOR", 8, .5); im = light(im, 640, 400, 380, (90, 200, 255), .5); im = cushion(im); b = bone(); im = spr(im, b, 640, 480 - 260 * (1 - ease(seg(t, .1, .8))), 560 / b.shape[1], 2 * osc(t, .5)); r = cam(im, 1.02 + .12 * ease(t / d), 640, 420); return label(r, t, "ONE THIGH BONE", y=150, t0=d * .5, size=104)
def drawer(im, u, x=640, y=430):
    """A cabinet of small drawers; the middle one slides out towards us (u 0..1) with the bone in it."""
    for i in range(-2, 3):
        for j in range(-1, 2):
            if (i, j) != (0, 0): im = P.draw(im, *box_(x + 330 * i, y - 10 + 210 * j, 310, 190))
    k = 1 + .34 * u; w, h = 310 * k, 190 * k; Y = y + 90 * u
    if u > .04:
        im = P.draw(im, (int(x - w / 2 - 20), int(Y - h / 2 - 150 * u - 20), int(x + w / 2 + 20), int(Y - h / 2 + 30)), lambda dd, q: (dd.polygon(q([(x - 150, y - 85), (x + 150, y - 85), (x + w / 2, Y - h / 2 + 6), (x - w / 2, Y - h / 2 + 6)]), fill=(46, 26, 34)), dd.line(q([(x - w / 2, Y - h / 2 + 6), (x - 150, y - 85), (x + 150, y - 85), (x + w / 2, Y - h / 2 + 6)]), fill=INK, width=int(7 * dd.S), joint="curve")), 2); b = bone(); im = spr(im, b, x, Y - h / 2 - 6 - 22 * u, 290 * k * .92 / b.shape[1], 0, min(1, u * 5))
    return P.draw(im, *box_(x, Y, w, h, True))
def box_(x, y, w, h, hot=False):
    def f(dd, q):
        Q = [(x - w / 2, y - h / 2), (x + w / 2, y - h / 2), (x + w / 2, y + h / 2), (x - w / 2, y + h / 2)]; dd.polygon(q(Q), fill=(168, 108, 58) if hot else (122, 76, 46)); dd.line(q(Q + Q[:1]), fill=INK, width=int(8 * dd.S), joint="curve"); Z = [(x - w / 2 + 22, y - h / 2 + 22), (x + w / 2 - 22, y - h / 2 + 22), (x + w / 2 - 22, y + h / 2 - 22), (x - w / 2 + 22, y + h / 2 - 22)]; dd.line(q(Z + Z[:1]), fill=(92, 54, 34), width=int(5 * dd.S), joint="curve"); dd.polygon(q(ell(x, y + 34, 17, 17)), fill=(226, 178, 80), outline=INK)
        if hot: dd.polygon(q([(x - 66, y - 44), (x + 66, y - 44), (x + 66, y + 4), (x - 66, y + 4)]), fill=(244, 232, 202), outline=INK)
    return (int(x - w / 2 - 12), int(y - h / 2 - 12), int(x + w / 2 + 12), int(y + h / 2 + 12)), f, 2
def cab(t, u, z=1.05): im = np.zeros((720, 1280, 3), np.uint8) + np.uint8([34, 40, 66]); im = drawer(im, u); im = light(im, 640, 420, 420, (90, 180, 240), .22); return im
def plate(r, z, u, cx=640, cy=400): k = 1 + .34 * u; Y = 430 + 90 * u; s = tag3("WILLIAM", 50, (92, 54, 34)); return over(r, turn(s, 0, .72 * k * z), 960 + 1.5 * z * (640 - cx), 540 + 1.5 * z * (Y - 20 * k - cy))
def W085(t, d): T = d * .62; u = 1 - ease(seg(t, T, T + .22)); s = shake(t, T + .2, 9); r = cam(cab(t, u), 1.05, 640 + s[0], 400 + s[1]); return plate(r, 1.05, u)
def W086(t, d): im = night(t, .95); im = slab(im, 645, 450, .95); im = light(im, 640, 420, 360, (150, 220, 255), .28); im = stand(im, scaled("SCI", 0, 430), go(t, d, -140, 300, 0, .35), 712, 1.6 * osc(t, .9)); im = stand(im, scaled("SCI", 2, 330), 980, 712, 1.4 * osc(t, 1.1)); im = stand(im, scaled("SCI", 3, 420), go(t, d, 1420, 1160, .1, .45), 700, 1. * osc(t, .7)); return label(cam(im, 1.05, 645, 400), t, "2027", y=150, t0=.4, size=140)
def W087(t, d): im = soft("P-TOMBFLOOR", 8, .55); im = light(im, 640, 420, 400, (90, 200, 255), .5); im = shadow(im, 640, 690, 110, 16, .5); q = bone(True); T = d * .72; a = 90 * (1 - ease(seg(t, .15, .7))) + (12 * math.sin(t * 5.4) if .7 < t < T else 0) + 80 * ease(seg(t, T, T + .3)); h = 440; k = h / q.shape[0]; ar = math.radians(a); im = spr(im, q, 640 + math.sin(ar) * h / 2, 694 - math.cos(ar) * h / 2 - 30 * abs(math.sin(ar)), k, -a); r = cam(im, 1.05, 640, 400); return label(r, t, "HALF A LEG", y=150, t0=d * .45, size=104)
# ================================================================ his cards
def W088(t, d): u = back(seg(t, 0, .4)); r = light(table(t), 520, 540, 620, (90, 180, 255), .36); r = over(r, turn(lc("W"), 5 * (1 - u) + 2.2 + .8 * osc(t, .5), 1.52), 520, 560 - 700 * (1 - u)); return deal(r, t)
def W089(t, d): return one(t, d, "silly", 5, W019(1. + t * .7, 3.4)[60:960, 226:1693], 1)
def W090(t, d): return one(t, d, "slow", 8, W027(t * .95 + .1, 2.6)[60:960, 226:1693], 0)
def W091(t, d): r = light(table(t), 960, 540, 760, (90, 180, 255), .28); T = d * .42; r = row(r, t, [("C", 520, 480, .95, 14), ("W", 1400, 480, .95, 13 if t > T else None)]); r = over(r, turn(sp("PROP-CART", 5), -8 + 4 * osc(t, 1.), .95), 520, 150 - 260 * (1 - back(seg(t, d * .6, d * .72)))) if t > d * .6 else r; return label(r, t, "14 - 13", y=960, t0=T + .2, size=130)
# ================================================================ the verdict
SEAT = dict(C=(320, 1), W=(750, 2), Q=(1170, 3), B=(1590, 4))
def wallrow(r, t, order, tots, y=470, z=.72, sh=0., up=None):
    """The four portraits in a row, best first; `tots` = their points."""
    S_ = dict(Q=ruler_card, B=lambda: lcard("B"), C=lambda: lc("C"), W=lambda: lc("W"))
    for i, k in enumerate(order): x = 320 + 425 * i; g = sh * math.sin(t * 40 + i); r = over(r, turn(S_[k](), .8 * osc(t, .4, i) + g, z), x, y + (up or {}).get(k, 0)); r = over(r, turn(tot(tots[k]), 3 * osc(t, .5, i), .50), x + 130, y + 235 + (up or {}).get(k, 0)) if tots.get(k) else r
    return r
T0 = dict(C=14, W=13, Q=11, B=8)
def swap(r, t, u, a, b, tots, y=470, z=.72):
    """The row moves from order a to order b (u 0..1); whoever climbs goes over the others."""
    S_ = dict(Q=ruler_card, B=lambda: lcard("B"), C=lambda: lc("C"), W=lambda: lc("W")); e = ease(u); L = sorted(a, key=lambda k: b.index(k) - a.index(k), reverse=True)
    for k in L: i, j = a.index(k), b.index(k); h = 110 * math.sin(math.pi * e) * (1 if j < i else -.35 if j > i else 0); x = 320 + 425 * (i + (j - i) * e); r = over(r, turn(S_[k](), .8 * osc(t, .4, i) - 6 * math.sin(math.pi * e) * (j < i), z * (1 + .12 * math.sin(math.pi * e) * (j < i))), x, y - h); r = over(r, turn(tot(tots[k]), 3 * osc(t, .5, i), .50), x + 130, y + 235 - h) if tots.get(k) else r
    return r
def F001(t, d): r = tb(t); T = [.10 + .42 * i for i in range(4)]; r = wallrow(r, t, "CWQB", {k: T0[k] for k, a in zip("CWQB", T) if t > a + .3}); return r
def F002(t, d): im = soft("P-BEDROOM", 5, .8); im = light(im, 640, 340, 420, (90, 190, 255), .34); q = sp("C-FACE", 0 if t < d * .5 else 4); im = spr(im, q, 560, 410, 520 / q.shape[0], 1.6 * osc(t, .8)); im = spr(im, sp("HANDS1", 7), 960, 450 + 300 * (1 - back(seg(t, .15, .45))), .95, 13 * math.sin(t * 9)); im = spr(im, sp("PROP-CART", 5), 560, 120, .8, 3 * osc(t, 1)); return cam(im, 1.05, 660, 390)
def fourback(r, t, sh=1., open_=(), y=560, z=.62, k0=0):
    for i in range(4): g = sh * 5 * math.sin(t * 52 + i * 2) * (1 if (t + i * .27) % 1.1 < .7 else .2); x = 320 + 425 * i; r = over(r, turn(big("back"), -2 + g * .5, z), x + g, y); r = over(r, turn(nail(), 3 + g, 1.4), x + g, y - 225)
    return r
def F003(t, d): return label(fourback(light(tb(t), 960, 560, 520, (60, 90, 255), .16 + .1 * math.sin(t * 7)), t), t, "AFTER", y=130, t0=.2, size=130)
def F004(t, d): r = tb(t); u = ease(seg(t, .2, d * .7)); return wallrow(r, t, "QBCW", {}, 500, .72 + .10 * u)
def halves(a, b): r = np.concatenate([a[:, 480:1440], b[:, 480:1440]], 1); cv2.rectangle(r, (952, 0), (968, 1080), (14, 8, 20), -1); return r
def pop_(r, x, u): return cv2.warpAffine(r, np.float32([[1, 0, x], [0, 1, 0]]), (1920, 1080))
def F005(t, d):
    T = d * .5; L = cv2.GaussianBlur(cam(I("P-THRONE1"), 1., 640, 360), (0, 0), 7); L = (L * .75).astype(np.uint8); q = sp("Q-FACE", 2 if t > d * .25 else 0); L = over(L, turn(hourglass(), 180 * ease(seg(t, .3, .8)), 1.5), 960, 330); L = over(L, turn(q, 2 * osc(t, 1), 620 / q.shape[0]), 960, 800)
    R_ = cam(I("B-WATER"), 1., 640, 360); q = sp("B-FACE", 4); R_ = over(R_, turn(q, 2 * osc(t, 1), 700 / q.shape[0]), 960, 600); R_ = over(R_, turn(sp("HANDS1", 6), -90 + 14 * (math.sin(t * 14) > .2), .9), 1230, 940); r = halves(L, R_); r = label(r, t, "TIME", x=480, y=130, t0=.2, size=104); return label((r * np.where(np.arange(1920)[None, :, None] < 960, 1., .3 if t < T else 1.)).astype(np.uint8), t, "WAITING", x=1440, y=130, t0=T, size=104)
def F006(t, d):
    T = d * .5; L = cam(bed(t, d), 1.02, 640, 380); im = wroom(t, .7); im = sick(im, 0, 2, 620, h=340); R_ = cam(im, 1.05, 700, 420); r = halves(L, R_); r = label(r, t, "TOO MUCH HELP", x=480, y=970, t0=.2, size=88); return label((r * np.where(np.arange(1920)[None, :, None] < 960, 1., .3 if t < T else 1.)).astype(np.uint8), t, "NO HELP", x=1440, y=970, t0=T, size=88)
def F007(t, d):
    r = tb(t); r = wallrow(r, t, "CWQB", {}, 430, .66); u = seg(t, d * .35, d * .55); x0 = 320 + 425 * 1; v = seg(t, d * .65, d * .85)
    def x_(r, x, k): r = r.copy(); [cv2.line(r, (x - 60, 760), (int(x - 60 + 120 * k), int(760 + 120 * k)), c, w, cv2.LINE_AA) for c, w in (((14, 8, 20), 30), ((40, 40, 210), 17))]; k > .5 and [cv2.line(r, (x + 60, 760), (int(x + 60 - 240 * (k - .5)), int(760 + 240 * (k - .5))), c, w, cv2.LINE_AA) for c, w in (((14, 8, 20), 30), ((40, 40, 210), 17))]; return r
    r = x_(r, 320, u) if u > 0 else r; r = over(r, turn(check_(), 0, .7 * back(v)), 1595, 820) if v > 0 else r; X = 320 + 1275 * ease(seg(t, d * .52, d * .68)); r = over(r, turn(sp("HANDS1", 2), 5 * math.sin(t * 12) * (0 < u < 1 or 0 < v < 1), 1.0), X + 150, 960); return label(r, t, "LAST CHANCE TO SWITCH", y=110, t0=.2, size=92)
def nailpop(t, d, who_, what=None, w=1.):
    """The nail jumps out of his third card; `what` slides out with it."""
    S_ = dict(Q=ruler_card, B=lambda: lcard("B"), C=lambda: lc("C"), W=lambda: lc("W")); r = light(tb(t), 960, 540, 500, (90, 180, 255), .2); T = d * .5; r = over(r, turn(S_[who_](), -2 + osc(t, .5), 1.05), 520, 540); g = 6 * math.sin(t * 55) * seg(t, .1, T) * (t < T); r = over(r, turn(big("back"), 2 + g * .5, .88), 1330 + g, 560); v = t - T
    if v < 0: return over(r, turn(nail(), 3 + g, 2.), 1330 + g, 230)
    if what: j, k = what; r = over(r, turn(sp(j, k) if isinstance(j, str) else j, 8 * osc(t, 1.4), w), 1330 + 330 * ease(seg(v, 0, .3)), 860)
    return over(r, turn(nail(), 3 + 700 * v, 2.), 1330 + 260 * v, 230 - 900 * v + 1700 * v * v)
def F008(t, d): return label(nailpop(t, d, "C"), t, "CHARLES", x=520, y=985, t0=.15, size=96)
def F009(t, d): return C082(t + .5, d + .5)
def after(t, d, who_, n, total, bg): r = one(t, d, "after", n, bg, 1); return over(r, turn(tot(total), -4 + 2 * osc(t, .7), .62 * back(seg(t, d * .62, d * .62 + .25))), 960, 890) if t > d * .63 else r
def F010(t, d): return after(t, d, "C", 1, 15, C082(1.5, 3.)[60:960, 226:1693])
def F011(t, d): return label(nailpop(t, d, "B", ("PROP-CART", 6), 1.1), t, "BARBAROSSA", x=520, y=985, t0=.15, size=96)
def F012(t, d):
    k = min(3, int(4 * t / d)); u = 4 * t / d - k; s = back(F.cl(u * 4, 0, 1))
    r = light(tb(t), 960, 540, 620, (90, 180, 255), .3); L = [("VINEGAR", lambda: over(r, turn(sp("PROP-CART", 6), 4 * osc(t, 1.4), 2.1 * s), 960, 500)), ("A BAG", lambda: over(r, turn(sp("PROP-CART", 3), 4 * osc(t, 1.4), 2.1 * s), 960, 480)), ("THREE CITIES", lambda: cities(t, u)), ("AN EMPTY SHELF", lambda: cam(I("B-SHELF"), 1.05 + .06 * u, 640, 360))]; return label(L[k][1](), u, L[k][0], y=930, t0=.02, size=110)
def cities(t, u): C = mc(3.0, 35.6, 34.9); r = mapv(C); r = pin(r, C, "T", "TARSUS", F.cl(u * 3, 0, 1), 60); r = pin(r, C, "AN", "ANTIOCH", F.cl(u * 3 - .5, 0, 1), 60); return pin(r, C, "TY", "TYRE", F.cl(u * 3 - 1, 0, 1), 60)
def rise(t, d, a, b, before, after_, n, T, kind="after"):
    """A big card falls, the points go up, the row changes its order."""
    r = tb(t); v = seg(t, T, T + .5); r = swap(r, t, v, a, b, before if t < T else after_, 430, .66); u = seg(t, .05, .2); return over(r, turn(big("after", n), -5 + 14 * (1 - u), .38 * (2.2 - 1.2 * u)), 960, 915, min(1, 3 * u))
def F013(t, d): r = rise(t, d, "CWQB", "BCWQ", dict(C=15, W=13, Q=11, B=8), dict(C=15, W=13, Q=11, B=17), 9, d * .5); return r
def F014(t, d): return label(nailpop(t, d, "Q", ("PROP-CART", 2), 1.3), t, "QIN SHI HUANG", x=520, y=985, t0=.15, size=96)
def F015(t, d): return A.Q055(t, d)
def F016(t, d): return rise(t, d, "BCWQ", "QBCW", dict(C=15, W=13, Q=11, B=17), dict(C=15, W=13, Q=19, B=17), 8, d * .5)
def F017(t, d): im = soft("P-THRONE1", 4, .85); im = light(im, 640, 330, 420, (90, 200, 255), .4); q = sp("Q-FACE", 3); im = spr(im, q, 640, 400, 560 / q.shape[0], 2 * osc(t, 1.2)); im = confetti(im, t, 40); a = 18 * abs(math.sin(t * 11)); s = sp("HANDS1", 1); im = spr(im, s, 1080 + a, 520, .6, 80); im = spr(im, np.ascontiguousarray(s[:, ::-1]), 1130 - a + 60, 520, .6, -80) if 0 else im; r = cam(im, 1.05, 640, 380); return label(over(r, turn(tot(19), 3 * osc(t, 1), .8), 330, 620), t, "FIRST AGAIN", y=975, t0=.3, size=104)
def F018(t, d): k = ease(seg(t, .15, .7)); r = (tb(t) * (1 - .82 * k)).astype(np.uint8); r = light(r, 960, 520, 420, (70, 150, 255), .5 * k + .06 * math.sin(t * 9)); g = 5 * math.sin(t * 55) * (t % 1. < .6); r = over(r, turn(big("back"), g * .5, .95 + .1 * t / d), 960 + g, 540); r = over(r, turn(nail(), 3 + g, 2.), 960 + g, 200); f = sp("W-FACE", 5); return over(r, turn(f, 2 * osc(t, 1), .95), 330, 820 + 420 * (1 - ease(seg(t, d * .45, d * .7)))) if t > d * .45 else r
def F019(t, d): im = wroom(t, .75); im = sick(im, t, 2, 560); return stamp(cam(im, 1.08 + .05 * t / d, 640, 420), t, 1, d * .45, 960, 300, .85)
def F020(t, d): a = d * .5; return stamp(cam(firecity(t), 1.05, 640, 380), t, 2, .25, 960, 420, .95) if t < a else stamp(W063(9., 20.) * 0 + billshot(t), t, 3, a + .25, 960, 300, .95)
def billshot(t): im = nave(t, .75); im = cof(im, 640, 600, 1.4); return over(cam(im, 1.08, 640, 400), turn(bill(), -8, 1.0), 960, 700)
def F021(t, d): a = d * .5; return stamp(cam(tomb1(t, d), 1.12, 600, 380), t, 4, .25, 1180, 850, .95) if t < a else stamp(cam(crack(slab(night(t, .7), 645, 450, .95), 4), 1.12, 645, 420), t, 5, a + .3, 960, 300, .95)
def F022(t, d): u = ease(seg(t, d * .30, d * .80)); r = cam(cab(t, u), 1.05 + .25 * u, 640, 400); r = plate(r, 1.05 + .25 * u, u); return (r * (.62 + .38 * u)).astype(np.uint8)
def F023(t, d):
    r = tb(t); T = .16; u = seg(t, 0, T); s = shake(t, T, 34); r = light(r, 960, 540, 700, (80, 200, 255), .55 * math.exp(-max(0, t - T) * 2) + .15)
    if t > T:
        for i in range(16): a = i * math.pi / 8; v = t - T; c = (960 + int(math.cos(a) * (520 + 400 * v)), 540 + int(math.sin(a) * (520 + 400 * v))); e = (960 + int(math.cos(a) * (640 + 620 * v)), 540 + int(math.sin(a) * (640 + 620 * v))); cv2.line(r, c, e, (110, 220, 255), 14, cv2.LINE_AA) if v < .5 else None
    return over(r, turn(big("after", 10), -3 + 2 * osc(t, .9), 1.25 * (2.6 - 1.6 * u)), 960 + s[0], 540 + s[1], min(1, 3 * u))
def F024(t, d):
    r = light(tb(t), 960, 480, 700, (80, 200, 255), .35); T = d * .55; L = [("Q", 250, 700, .5, 19), ("B", 1670, 700, .5, 17)]; r = row(r, t, L); u = back(seg(t, .05, .5)); br = t > T; k = 1.10 * (1 + .10 * seg(t, T - .4, T)); s = shake(t, T, 18); y = 470 + 900 * (1 - u)
    c = lc("W")
    if not br: r = over(r, turn(c, 1.5 * osc(t, .8), k), 960, y)
    else:
        v = t - T; im = sp("W-FACE", 3)
        for a, (sx, sy) in zip((-30, 30, 200, 160), ((-1, -1), (1, -1), (-1, 1), (1, 1))): h, w = c.shape[:2]; q = c.copy(); m = np.zeros((h, w), np.uint8); m[(0 if sy < 0 else h // 2):(h // 2 if sy < 0 else h), (0 if sx < 0 else w // 2):(w // 2 if sx < 0 else w)] = 1; m[int(h * .1):int(h * .9), int(w * .12):int(w * .88)] = 0; q[m == 0] = 0; r = over(r, turn(q, sx * 60 * v, k), 960 + sx * 420 * v, 470 + sy * 260 * v + 900 * v * v) if v < 1.2 else r
        r = over(r, turn(im, 2 * osc(t, 1.2), (1.9 + .15 * back(F.cl(v * 3, 0, 1)))), 960 + s[0], 470 + s[1])
    q = cv2.resize(r, (1280, 720), interpolation=cv2.INTER_AREA); r = over_(r, conf_(t)); return over(r, turn(tot(23), 3 * osc(t, .8), .85 * back(seg(t, .3, .55))), 1330, 860) if t > .31 else r
def conf_(t, n=90):
    g = np.random.default_rng(5); o = np.zeros((1080, 1920, 4), np.uint8); C_ = ((240, 170, 60), (210, 60, 70), (70, 130, 190), (120, 190, 120), (240, 230, 230))
    for i in range(n): x = (g.uniform(0, 1920) + 45 * math.sin(t * g.uniform(1, 3) + i)) % 1920; y = (g.uniform(-1080, 1080) + t * g.uniform(180, 330)) % 1140 - 30; a = t * g.uniform(3, 8) + i; cv2.fillPoly(o, [np.int32(cv2.boxPoints(((x, y), (20, 11 * abs(math.sin(a)) + 2), math.degrees(a) * .5)))], (*C_[i % 5], 255), cv2.LINE_AA)
    return o
@functools.lru_cache(None)
def cup(): p = Pad(420, 420, 2); [p.line(bez([(x0, 90), (x1, 110), (x1 + (12 if x0 < 200 else -12), 180), (x0 + (40 if x0 < 200 else -40), 210)], 8, False), 22, (214, 156, 56)) for x0, x1 in ((90, 26), (330, 394))]; p.shape(bez([(84, 40), (336, 40), (320, 160), (260, 240), (232, 260), (188, 260), (160, 240), (100, 160)], 6), (240, 188, 76), 7, (10, 12), .65, 1.25); p.shape([(192, 250), (228, 250), (234, 320), (186, 320)], (214, 156, 56), 6); p.shape([(120, 318), (300, 318), (320, 400), (100, 400)], (112, 56, 50), 7, (8, 10)); p.text(210, 138, "1", 140, (112, 36, 50), ink=4); return p.out()
def F025(t, d):
    im = soft("P-CASTLE", 9, .35); im = (im * np.float32([1., .8, .95])).astype(np.uint8); im = light(im, 640, 380, 420, (90, 190, 255), .4); h = 150
    im = P.draw(im, (300, 200, 980, 640), lambda dd, q: [dd.polygon(q([(350, y), (930, y), (930, y + 26), (350, y + 26)]), fill=(140, 88, 50), outline=INK) for y in (250, 590)] + [dd.polygon(q([(x, 250), (x + 26, 250), (x + 26, 616), (x, 616)]), fill=(120, 72, 44), outline=INK) for x in (350, 904)], 2); n = int(t / .8); u = (t / .8) % 1; b = 70 * abs(math.sin(math.pi * u)); c = cup(); im = spr(im, sp("HANDS1", 5), 1120, 560, .8, 5 * osc(t, 1)) if 0 else im; s = shake(u, .5, 8); im = spr(im, c, 640, 440 + b - 74 + 60, 460 / c.shape[1] * 1.0, 9 * math.sin(t * 8)); return cam(im, 1.05, 640 + s[0], 400 + s[1])
def F026(t, d):
    r = tb(t); K = (("silly", 7), ("slow", 8), ("after", 10), ("silly", 8), ("slow", 6), ("after", 9)); T = d * .35
    for i, (k, n) in enumerate(K): u = ease(seg(t, T + .10 * i, T + .10 * i + .35)); x = 260 + 280 * i; r = over(r, turn(big(k, n), 82 * u + osc(t, .8, i), .44), x + 60 * u, 520 + 230 * u)
    return label(r, t, "ONLY MY SCORE", y=140, t0=.15, size=104)
def F027(t, d): im = clock(I("C-CLOCK"), t, 7, 12); im = light(im, 900, 120, 500, (110, 210, 255), .4 * ease(t / d)); q = sp("C-FACE", 5); im = spr(im, q, 1090, 520 + 400 * (1 - ease(seg(t, .2, .7))), 400 / q.shape[0], 1.5 * osc(t, .6)); return cam(im, 1.05, 690, 380)
def F028(t, d): im = soft("P-ROADS", 2, .9); x = go(t, d, -260, 1000); im = flies(cam(I("P-ROADS"), 1.4, 700, 420), t, 1, (900, 300, 1000, 400), .2) if 0 else I("P-ROADS"); im = fishcart(im, x - 330, 690, t); im = walk(im, "SOL2", 2, 440, x + 60, 712, t, 1.6, hip=.60) if 0 else hop(im, scaled("SOL2", 2, 440), x + 60, 712, t, 2., 3); return cam(im, 1.38, 660, 440)
def F029(t, d):
    r = tb(t); r = wallrow(r, t, "QBCW", {}, 440, .68)
    for i in range(4): x = 320 + 425 * i; u = back(seg(t, .3 + .12 * i, .55 + .12 * i)); r = over(r, turn(boxq(), 0, max(.05, u)), x, 800) if u > 0 else r
    r = over(r, turn(sp("HANDS1", 2), 6 * osc(t, 1.4), 1.0), go(t, d, 2200, 1100, .3, .6), 960); return label(r, t, "WHOSE ENDING WAS WORSE?", y=110, t0=.15, size=100)
@functools.lru_cache(None)
def boxq(): p = Pad(150, 150, 2); p.shape([(12, 12), (138, 12), (138, 138), (12, 138)], (246, 236, 208), 8, (6, 7), .85, 1.03); return p.out()
def F030(t, d): im = stage(t, (0, 0, 0, 0), sw=.4); x = point(t, (1092, 791, 489, 188), seg(t, .1, d * .8)); im = light(im, x, 280, 170, (90, 190, 255), .2); return over(cam(spr(im, finger(), x, 560 + 10 * osc(t, 2.1), 1.05), 1.03, 640, 360), turn(sparkle("?"), 8 * osc(t, 1), 1.1), 960, 930)
def F031(t, d): im = stage(t, [4 if t > d * .55 and i == 3 else 0 for i in range(4)], sw=.4); u = ease(seg(t, d * .2, d * .6)); return cam(im, 1.05 + .85 * u, 640 + 420 * u, 340 - 40 * u)
# ---- teaser: the second Alexander stays under a cloth (he is no medieval king: he died in 1920), so the picture gives no wrong period away
def fill_(im, polys, n=5):
    """The smooth stage light carried on through the areas in polys (figures gone, no edges left)."""
    m = np.zeros(im.shape[:2], np.uint8); [cv2.fillPoly(m, [np.int32(p)], 255) for p in polys]; o = im.astype(np.float32); pyr = [(o, m)]
    for _ in range(6): x, k = pyr[-1]; h, w = k.shape; pyr.append((cv2.resize(x, (w // 2, h // 2), interpolation=cv2.INTER_AREA), (cv2.resize(k, (w // 2, h // 2), interpolation=cv2.INTER_AREA) > 0).astype(np.uint8) * 255))
    x, k = pyr[-1]; x = cv2.inpaint(x.clip(0, 255).astype(np.uint8), k, 3, cv2.INPAINT_TELEA).astype(np.float32)
    for y, k in pyr[-2::-1]:
        x = np.where(k[..., None] > 0, cv2.resize(x, k.shape[::-1], interpolation=cv2.INTER_LINEAR), y)
        for _ in range(60): x = np.where(k[..., None] > 0, cv2.blur(x, (3, 3)), y)
    return x
APE = [(908, 640), (926, 480), (1075, 480), (1078, 640), (1090, 672), (908, 672)]; KING2 = [(712, 690), (712, 430), (745, 240), (758, 88), (892, 88), (906, 240), (930, 430), (920, 690)]; KING1 = [(285, 690), (285, 380), (380, 60), (530, 60), (610, 300), (612, 690)]
@functools.lru_cache(None)
def stage2(both):
    """The stage at double size: with the first Alexander (both=1) or empty (0); the king in the robe and the small monkey are always gone."""
    P_ = [KING2 + [], APE] + ([] if both else [KING1]); im = fill_(I("T-ALEX"), P_); return cv2.resize(im, (2560, 1440), interpolation=cv2.INTER_LANCZOS4).clip(0, 255)
def up_(s, k):
    """A small drawn sprite made bigger with clean lines."""
    a = s.astype(np.float32); a[..., :3] *= a[..., 3:] / 255; h, w = a.shape[:2]; a = cv2.resize(a, (w * k, h * k), interpolation=cv2.INTER_CUBIC).clip(0, 255); al = a[..., 3]; c = np.where(al[..., None] > 1, a[..., :3] / np.maximum(al[..., None] / 255, .004), 0).clip(0, 255).astype(np.uint8)
    for _ in range(3): c = cv2.bilateralFilter(c, 9, 38, 5)
    c = c.astype(np.float32); c = (c + 1.1 * (c - cv2.GaussianBlur(c, (0, 0), k * .9))).clip(0, 255); al = (np.clip((al - 96) / 64, 0, 1) * 255); return np.ascontiguousarray(np.dstack([c, al]).astype(np.uint8))
@functools.lru_cache(None)
def ape():
    im = I("T-ALEX"); bg = fill_(im, [APE]); x0, y0, x1, y1 = 912, 490, 1074, 668; d = np.abs(im.astype(np.float32) - bg).max(2)[y0:y1, x0:x1]; q = im[y0:y1, x0:x1].astype(np.float32); sh = (q[..., 2] > 52) & (q[..., 2] < 150) & (q[..., 2] < 2.25 * q[..., 0]) & (q[..., 1] < .82 * q[..., 2]) & (np.arange(y0, y1)[:, None] > 636); sh = cv2.morphologyEx(sh.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); m = ((d > 34) & (sh == 0)).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8)); n, L, st, _ = cv2.connectedComponentsWithStats(m); m = (L == 1 + int(np.argmax(st[1:, 4]))).astype(np.uint8) * 255
    cs, hi = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); [cv2.drawContours(m, [c], -1, 255, -1) for c, h in zip(cs, hi[0]) if h[3] >= 0 and cv2.contourArea(c) < 260 and c[:, 0, 0].mean() < 100]
    return up_(np.dstack([im[y0:y1, x0:x1, ::-1], cv2.GaussianBlur(m, (0, 0), .6)]), 4)
@functools.lru_cache(None)
def cloth():
    """Somebody tall under a big velvet cloth."""
    p = Pad(300, 620, 3); R = bez([(150, 14), (196, 20), (214, 66), (218, 112), (252, 150), (268, 300), (276, 460), (290, 596)], 10, False); L = [(300 - x, y) for x, y in R]
    hem = bez([(290, 596), (262, 612), (236, 594), (206, 610), (176, 596), (150, 612), (118, 596), (92, 610), (64, 594), (38, 612), (10, 596)], 8, False); p.shape(list(R) + list(hem) + list(L)[::-1], (128, 26, 52), 8, (12, 6), .70, 1.10)
    for q, w in (([(94, 128), (70, 260), (62, 420), (64, 588)], 6), ([(206, 128), (230, 260), (236, 420), (236, 588)], 6), ([(112, 330), (104, 440), (118, 590)], 5), ([(188, 330), (196, 440), (176, 590)], 5), ([(150, 440), (146, 520), (150, 604)], 4), ([(118, 40), (100, 72), (96, 108)], 4), ([(182, 40), (200, 72), (204, 108)], 4)): p.line(bez(q, 8, False), w, (78, 12, 36))
    for q in ([(82, 170), (58, 300), (46, 580)], [(246, 180), (254, 320), (262, 580)], [(130, 26), (150, 22), (172, 28)]): p.line(bez(q, 8, False), 5, (176, 58, 78))
    return p.out()
@functools.lru_cache(None)
def qmark(): p = Pad(250, 380, 3); p.text(125, 190, "?", 390, (250, 214, 90), BB, ink=8); return p.out()
def lay_(im, s, x, foot, h, k=1.):
    """Sprite s (RGBA) on a float picture, h high, standing at (x, foot), its colours times k."""
    q = h / s.shape[0]; s = cv2.resize(s, (round(s.shape[1] * q), round(h)), interpolation=cv2.INTER_AREA if q < 1 else cv2.INTER_CUBIC); H, W = s.shape[:2]; X, Y = round(x - W / 2), round(foot - H); a = s[..., 3:].astype(np.float32) / 255; r = im[Y:Y + H, X:X + W]; im[Y:Y + H, X:X + W] = r * (1 - a) + s[..., 2::-1].astype(np.float32) * k * a; return im
YY2, XX2 = np.mgrid[0:1440, 0:2560].astype(np.float32)
@functools.lru_cache(None)
def spot(x, w0=90, w1=330, foot=1330):
    """Light of a lamp above x: a soft cone and a pool on the floor (0 to 1)."""
    half = w0 + (w1 - w0) * YY2 / foot; c = 1 / (1 + np.exp(np.clip((np.abs(XX2 - x) - half) / 16, -60, 60))) * (YY2 < foot) * .55; e = ((XX2 - x) / (w1 + 40)) ** 2 + ((YY2 - foot) / 90) ** 2; g = 1 / (1 + np.exp(np.clip((e - 1) * 7, -60, 60))); return np.maximum(cv2.GaussianBlur(c.astype(np.float32), (0, 0), 6), g.astype(np.float32))[..., None]
def shot2(im, z, cx, cy): k = .75 * z; return cv2.warpAffine(im, np.float32([[k, 0, 960 - 2 * cx * k], [0, k, 540 - 2 * cy * k]]), (1920, 1080), flags=cv2.INTER_AREA if k < .5 else cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).clip(0, 255).astype(np.uint8)
def duo(l, kc, kq, u=0.):
    """First Alexander with light l, the covered one with light kc."""
    m = 1 / (1 + np.exp((XX2 - 1270) / 70.))[..., None]; im = stage2(1) * (m * l + (1 - m) * kc * .8); im = lay_(im, cloth(), 1640, 1350, 1190, kc); return lay_(im, qmark(), 1640, 1085, 560 + 20 * u, kq)
def F032(t, d): u = seg(t, .1, .6); r = shot2(duo(.22 + .1 * u, .30 + .16 * u, .55 + .4 * u, osc(t, .8)), 1.03 + .04 * t / d, 640, 360); return label(r, t, "NEXT TIME: 2 ALEXANDERS", y=960, t0=.3, size=100)
def F033(t, d): u = ease(seg(t, .1, .5)); im = duo(.32 + .75 * u, .30, .62); g = np.exp(-(((XX2 - 840) / 720) ** 2 + ((YY2 - 660) / 720) ** 2))[..., None]; im = im + g * np.float32([20, 46, 60]) * u; return shot2(im, 1.05 + .10 * ease(t / d), 640 - 90 * ease(t / d) + 0, 360)
def F034(t, d):
    u = ease(seg(t, .1, .4)); v = ease(seg(t, d * .3, d * .55)); im = stage2(0) * .20; L = spot(1880); im = im * (1 - .25 * L * u) + L * u * np.float32([92, 158, 190]) * .66; im = lay_(im, cloth(), 1350, 1335, 1080, .36); im = lay_(im, qmark(), 1350, 1085, 510, .72)
    e = ((XX2 - 1880) / 235) ** 2 + ((YY2 - 1288) / 30) ** 2; im = im * (1 - .5 * np.clip(1.3 - e, 0, 1)[..., None]); hop_ = 26 * abs(math.sin(math.pi * min(1, max(0, (t - .45) / .32)))) if .45 < t < .77 else 0; im = lay_(im, ape(), 1880, 1334 - hop_, 620, .25 + .80 * u)
    r = shot2(im, 1.04 + .16 * v, 800 + 40 * v, 372 + 34 * v); return (r * (1 - ease(seg(t, d - .5, d)))).astype(np.uint8)
NEED = "W-ROOM W-HERO W-BODY W-RIDE W-BED W-SONS W-PEOPLE W-PROPS W-FLEE T-ALEX COURT3 SOL4 C-CLOCK C-BROTHER".split()
KEYS = None
FILES_ = "WF"
def fr(k, t, d): return globals()[k](t, d)
def plan():
    """[(key, film start, duration, voice file, voice in, text)]"""
    o = []; t = 0.
    for f in FILES_:
        J = json.load(open(O_ + f"vo/vo_{f}.json"))["lines"]
        for i, x in enumerate(J): s0 = max(0, x["start"] - .12); nx = J[i + 1]["start"] - .12 if i + 1 < len(J) else x["end"] + .55; o.append((x["key"], t, nx - s0, f, s0, x["text"])); t += nx - s0
    return o, t
if __name__ == "__main__":
    if sys.argv[1] == "ready": [[fr(k, u * d, d) for u in (.1, .5, .9)] for k, _, d, *_ in plan()[0]]; print("still a stand-in:", sorted(standin.MISSING) or "nothing")
    elif sys.argv[1] == "film" and any(not os.path.exists(f"{I_}{n}.jpg") for n in NEED): sys.exit("pictures missing: " + " ".join(n for n in NEED if not os.path.exists(f"{I_}{n}.jpg")))
    else: A.main(sys.modules["__main__"])
