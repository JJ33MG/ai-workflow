"""Second act: Barbarossa and the verdict of the first duel.  One function per spoken line, on the paid pictures of 30 Dec and the library.
  run.sh act2.py still B001 ...  |  sheet  |  film a b out.mp4  |  leak"""
import act as A
from act import *
from qin import table, one, replay, snail, ruler_card
LD = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "land.json")))      # coast lines: Natural Earth 1:50m, public domain
# ================================================================ rigs
@functools.lru_cache(400)
def legs(n, i, h, q, mir, hip, part):
    s = part_(n, i, part) if part else sp(n, i); k = h / s.shape[0]; s = cv2.resize(s, None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC); H_, W_ = s.shape[:2]; y0 = int(H_ * hip); row = s[y0, :, 3] > 90; cx = float(np.flatnonzero(row).mean()) if row.any() else W_ / 2
    k = .22 + .78 * abs(math.cos(math.pi * q / 12)); Y, X = np.mgrid[0:H_, 0:W_].astype(np.float32); u = np.clip((Y - y0) / (H_ - y0), 0, 1) ** .8; kk = 1 - (1 - k) * u; s = cv2.remap(s, cx + (X - cx) / kk, Y, cv2.INTER_LINEAR, borderValue=(0, 0, 0, 0)); return np.ascontiguousarray(s[:, ::-1]) if mir else s
@functools.lru_cache(None)
def part_(n, i, p): s = sp(n, i); a, b = p; W_ = s.shape[1]; q = s[:, int(a * W_):int(b * W_)].copy(); al = q[..., 3] > 40; ys, xs = np.where(al); return q[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
def walk(im, n, i, h, x, y, t, f=1.9, mir=False, hip=.62, part=None, lean=0., sh=.4, a=1.):
    """A side view walks: the legs close and open round the hip, the body rises when they pass."""
    q = int(round(t * f * 12)) % 12; k = abs(math.cos(math.pi * q / 12)); return stand(im, legs(n, i, h, q, mir, hip, part), x, y - (1 - k) * h * .022, lean + 1.1 * math.sin(t * f * math.pi), 1, sh, a)
@functools.lru_cache(400)
def gait_(n, i, h, q, mir, y0, A_):
    s = sp(n, i); k = h / s.shape[0]; s = cv2.resize(s, None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC); H_, W_ = s.shape[:2]; Y, X = np.mgrid[0:H_, 0:W_].astype(np.float32); u = np.clip((Y / H_ - y0) / (1 - y0), 0, 1) ** 1.3; ph = 6.2832 * q / 16
    s = cv2.remap(s, X - A_ * W_ * u * np.sin(ph + X / W_ * 9.), Y + A_ * .5 * W_ * u * np.clip(np.cos(ph + X / W_ * 9.), 0, 1), cv2.INTER_LINEAR, borderValue=(0, 0, 0, 0)); return np.ascontiguousarray(s[:, ::-1]) if mir else s
def trot(im, n, i, h, x, y, t, f=1.6, mir=False, y0=.66, A_=.055, sh=.42, lean=0., a=1.):
    q = int(round(t * f * 16)) % 16; b = abs(math.sin(math.pi * t * f * 2)); return stand(im, gait_(n, i, h, q, mir, y0, A_), x, y - b * h * .02, lean + 1.4 * math.sin(t * f * 6.283), 1, sh, a)
BAG, ROPE = (0., .56), (.60, 1.)
WALKERS = ((("SOL2", 0), BAG), (("SOL2", 0), ROPE), (("SOL1", 0), None), (("SOL1", 2), None), (("SOL1", 1), None), (("SOL1", 3), None)); HT = (1., .88, 1.08, .92, .94, .80)
def column(im, t, y, h, v=60, gap=110, seed=0, x0=-120, x1=1400, mir=False, f=1.9, stop=None):
    """Soldiers march past without end: side views walk, front views tramp."""
    n = int((x1 - x0) / gap) + 2; off = (t if stop is None else min(t, stop)) * v; first = math.floor(off / gap)
    for j in range(n):
        k = j - first; x = x0 + j * gap + off - first * gap; x = 1280 - x if mir else x; (nm, i), p = WALKERS[(k * 5 + seed) % 6]; hh = int(h * HT[(k * 5 + seed) % 6]); tt = (t if stop is None or t < stop else 0.) + k * .37
        if nm == "SOL2": im = walk(im, nm, i, hh, x, y + 3 * (k % 2), tt, f, mir, part=p)
        else: im = stand(im, scaled(nm, i, hh), x, y - hh * .03 * abs(math.sin(tt * f * 3.1416)), 2.2 * math.sin(tt * f * 3.1416))
    return im
def flow(im, m, t, vx=60., vy=0., L=70.):
    """Painted water runs: two copies slide on, each fades out before it jumps back."""
    o = 0.
    for ph in (0., .5): u = (t * math.hypot(vx, vy) / L + ph) % 1.; g = math.hypot(vx, vy); dx, dy = vx / g * L * (u - .5), vy / g * L * (u - .5); o = o + cv2.warpAffine(im, np.float32([[1, 0, dx], [0, 1, dy]]), (1280, 720), borderMode=cv2.BORDER_REFLECT).astype(np.float32) * (1 - abs(2 * u - 1))
    w = m[..., None] / 255.; return (im * (1 - w) + o * w).clip(0, 255).astype(np.uint8)
@functools.lru_cache(None)
def wmask(): return pmask([(232, 276), (1280, 280), (1280, 478), (1140, 532), (850, 512), (380, 488), (262, 445), (232, 400)], blur=9)
def water(t, v=34, k=1.):
    im = flow(I("B-WATER"), wmask(), t, v, 0, 60); return im if k == 1 else (im * k).astype(np.uint8)
def rings(im, x, y, t, n=3, r=60, col=(232, 246, 226)):
    def f(dd, q):
        for j in range(n): u = (t * .7 + j / n) % 1; dd.line(q(ell(x, y, 10 + r * u, (10 + r * u) * .24)), fill=(*col, int(200 * (1 - u))), width=int(3 * dd.S), joint="curve")
    return P.draw(im, (max(0, x - r - 16), max(0, y - r * .3 - 10), min(1280, x + r + 16), min(720, y + r * .3 + 10)), f, 2)
def splash(im, t, x, y, n=16, r=210, seed=4):
    if t < .05 or t > .9: return im
    g = np.random.default_rng(seed); im = im.copy(); u = t / .9
    for i in range(n):
        a = math.radians(g.uniform(200, 340)); v = g.uniform(.4, 1) * r * 2.1; X = x + math.cos(a) * v * t; Y = y + math.sin(a) * v * t + 520 * t * t
        if Y < y + 8: s = turn(drop(), math.degrees(math.atan2(-(math.sin(a) * v + 1040 * t), math.cos(a) * v)) + 90, g.uniform(.5, 1.2) * (1 - .4 * u)); im = over(im, s, X, Y)
    return rings(im, x, y + 4, t, 3, r * .7)
@functools.lru_cache(None)
def drop(c=(150, 214, 214)): p = Pad(40, 56, 3); p.shape(bez([(20, 5), (31, 27), (31, 42), (20, 50), (9, 42), (9, 27)], 8), c, 3, (4, 4), .75, 1.25); p.flat(ell(15, 33, 3, 6, 15), (250, 255, 250)); return p.out()
@functools.lru_cache(None)
def duck_(h, mir): s = sp("B-SWIM", 3); s = s[:int(s.shape[0] * .80)].copy(); a = np.linspace(1, 0, 14)[:, None]; s[-14:, :, 3] = (s[-14:, :, 3] * a).astype(np.uint8); k = h / s.shape[0]; s = cv2.resize(s, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); return np.ascontiguousarray(s[:, ::-1]) if mir else s
def duck(im, x, y, h, t, mir=False): im = rings(im, x, y, t, 2, h * .8); s = duck_(h, mir); return spr(im, s, x, y - h * .46 + 2 * osc(t, .9), 1, 2.5 * osc(t, .7))
def crown(im, x, y, w, t, sink=.35, r=None):
    s = cv2.resize(sp("PROP-CART", 5), None, fx=w / sp("PROP-CART", 5).shape[1], fy=w / sp("PROP-CART", 5).shape[1], interpolation=cv2.INTER_AREA); h = s.shape[0]; im = rings(im, x, y, t, 3, w * .8); q = turn(s, 9 * osc(t, .55) if r is None else r); c = int(q.shape[0] * (1 - sink)); q = q[:c].copy(); q[-6:, :, 3] = (q[-6:, :, 3] * np.linspace(1, .2, 6)[:, None]).astype(np.uint8); return over(im.copy(), q, x, y - c / 2 + 3 * osc(t, .8))
def face_(t, d, px=0., py=0., b=0., lid=0.):
    """The big portrait with living eyes and a beard that breathes."""
    im = warp(I("B-CLOSE"), [(640, 520, 190, 130, 3 * osc(t, .5), 3 * osc(t, .37)), (410, 380, 60, 100, 4 * osc(t, .6), 0), (850, 380, 60, 100, 4 * osc(t, .6, 1), 0)]); return eyes(im, [(581, 281, 25, 17), (691, 281, 25, 17)], (150, 186, 238), px, py, max(b, lid), iris=(172, 130, 70), pr=.62, lw=3)
@functools.lru_cache(None)
def beard_(): return lay("B-CLOSE", [(498, 402), (530, 384), (560, 372), (640, 362), (720, 372), (750, 384), (782, 402), (802, 430), (812, 470), (790, 560), (720, 628), (640, 648), (560, 628), (490, 560), (468, 470), (478, 430)], 5)
def suns(im, t, x, y, r=74, rays=True):
    im = light(im, x, y, r * 5, (110, 220, 255), .45)
    def f(dd, q):
        for i in range(14):
            a = i * 6.283 / 14 + t * .5; R = r * (1.55 + .12 * math.sin(t * 6 + i * 2)); dd.polygon(q([(x + r * 1.12 * math.cos(a - .12), y + r * 1.12 * math.sin(a - .12)), (x + R * math.cos(a), y + R * math.sin(a)), (x + r * 1.12 * math.cos(a + .12), y + r * 1.12 * math.sin(a + .12))]), fill=(255, 206, 84), outline=INK)
        dd.polygon(q(ell(x, y, r, r)), fill=(255, 224, 110)); dd.line(q(ell(x, y, r, r)), fill=INK, width=int(5 * dd.S), joint="curve"); dd.polygon(q(ell(x - r * .3, y - r * .3, r * .3, r * .2, -35)), fill=(255, 246, 196))
    R = r * 1.75; return P.draw(im, (max(0, x - R), max(0, y - R), min(1280, x + R), min(720, y + R)), f, 2)
def rain(im, t, n=150, seed=2):
    g = np.random.default_rng(seed); o = im.copy(); X = g.uniform(-80, 1330, n); V = g.uniform(900, 1300, n); Y = (g.uniform(0, 800, n) + t * V) % 800 - 40
    for x, y, v in zip(X, Y, V): cv2.line(o, (int(x - y * .16), int(y)), (int(x - y * .16 - 5), int(y + v * .03)), (214, 200, 206), 1 + (v > 1150), cv2.LINE_AA)
    return cv2.addWeighted(o, .62, im, .38, 0)
def bubble_(w, h, flip=False):
    p = Pad(w + 30, h + 60, 2); x0, y0, x1, y1 = 12, 12, w + 12, h + 12; r = 34; Q = []
    for cx, cy, a in ((x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)): Q += [(cx + r * math.cos(math.radians(a + b)), cy + r * math.sin(math.radians(a + b))) for b in range(0, 91, 15)]
    p.shape(Q, (250, 240, 214), 6, (6, 8), .88, 1.03, .03); s = -1 if flip else 1; m = (x0 + x1) / 2; T = [(m - 20, y1 - 5), (m + 24, y1 - 5), (m + 34 * s, y1 + 40)]; p.flat(T, (250, 240, 214)); p.line([T[0], T[2], T[1]], 5); p.flat([(m - 17, y1 - 9), (m + 21, y1 - 9), (m + 18, y1 - 1), (m - 14, y1 - 1)], (244, 232, 204)); return p.out()
bubble = functools.lru_cache(None)(bubble_)
# ================================================================ the map: real coasts, real places
LL = dict(R=(12.1, 49.0), V=(16.4, 48.2), B=(20.5, 44.8), S=(23.3, 42.7), AD=(26.6, 41.7), G=(26.7, 40.4), PH=(28.5, 38.35), I=(32.5, 37.9), SA=(33.95, 36.55), T=(34.9, 36.95), AN=(36.2, 36.25), TY=(35.25, 33.3), J=(35.25, 31.8)); MX = lambda lo, la: ((lo + 2) * 24.6, (53.4 - la) * 31.)
@functools.lru_cache(None)
def map3():
    r = np.random.default_rng(3); H3, W3 = 2160, 3840; sea = np.zeros((H3, W3, 3), np.float32) + np.float32([158, 142, 96]); lnd = np.zeros((H3, W3), np.uint8)
    for q in LD: cv2.fillPoly(lnd, [np.int32([(np.array(MX(*p)) * 3) for p in q])], 255, cv2.LINE_AA)
    lnd = cv2.GaussianBlur(lnd, (0, 0), 1.2); n = lambda s, k: cv2.resize(r.normal(0, 1, (s, s * 2)).astype(np.float32), (W3, H3), interpolation=cv2.INTER_CUBIC)[..., None] * k
    land = (np.zeros((H3, W3, 3), np.float32) + np.float32([150, 200, 232])) * (1 + n(9, .06) + n(40, .05) + n(300, .025)); sea = sea * (1 + n(8, .05) + n(60, .04)); d = cv2.distanceTransform((lnd < 128).astype(np.uint8), cv2.DIST_L2, 5)[..., None]
    for k in (1, 2, 3): sea = sea * (1 - .22 * np.exp(-((d - 26 * k) / 3.) ** 2)); sea = sea + 0
    sh = cv2.GaussianBlur(cv2.warpAffine(lnd, np.float32([[1, 0, 12], [0, 1, 16]]), (W3, H3)), (0, 0), 9)[..., None] / 255.; sea = sea * (1 - .35 * sh); w = lnd[..., None] / 255.; o = sea * (1 - w) + land * w; e = cv2.morphologyEx(lnd, cv2.MORPH_GRADIENT, np.ones((7, 7), np.uint8))[..., None] / 255.; o = o * (1 - e) + np.float32([18, 12, 20]) * e
    o = o.clip(0, 255).astype(np.uint8)
    p = Pad(150, 110, 3); p.shape([(8, 100), (70, 10), (140, 100)], (170, 138, 96), 5, (12, 0), .68, 1.1); p.flat([(52, 38), (70, 12), (90, 40), (78, 50), (66, 40), (58, 48)], (250, 244, 226)); m = p.out()
    for lo, la, k in ((9.5, 46.6, 1.1), (11.2, 47., 1.3), (13., 46.9, 1.1), (24., 46.6, .9), (25.2, 45.7, 1.), (23.5, 42.1, .8), (30.2, 37.3, .8), (31.6, 36.9, .8), (33.1, 37.05, .8), (35.4, 38., 1.), (37.3, 38.2, 1.1), (39.5, 38.8, 1.1), (43., 42.6, 1.3), (45., 42.3, 1.2)): x, y = MX(lo, la); o = over(o, turn(m, 0, 1.15 * k), x * 3, y * 3)
    Y, X = np.mgrid[0:H3, 0:W3].astype(np.float32); v = np.maximum(np.abs(X / W3 - .5), np.abs(Y / H3 - .5)) * 2; return (o * (1 - .38 * np.clip((v - .72) / .28, 0, 1) ** 1.5)[..., None]).astype(np.uint8)
def mc(z, lo, la): x, y = MX(lo, la); hw, hh = 640 / z, 360 / z; return z, F.cl(x, hw, 1280 - hw), F.cl(y, hh, 720 - hh)
def mapv(C): z, cx, cy = C; k = .5 * z; return cv2.warpAffine(map3(), np.float32([[k, 0, 960 - 3 * k * cx], [0, k, 540 - 3 * k * cy]]), (1920, 1080), flags=cv2.INTER_AREA if k < .8 else cv2.INTER_LINEAR)
def pr(C, lo, la): z, cx, cy = C; x, y = MX(lo, la); return 960 + 1.5 * z * (x - cx), 540 + 1.5 * z * (y - cy)
def mix(a, b, u): return tuple(p + (q - p) * u for p, q in zip(a, b))
@functools.lru_cache(None)
def way(ks):
    q = [np.array(MX(*LL[k])) for k in ks]; o = []
    for i in range(len(q) - 1):
        a, b, c, e = q[max(0, i - 1)], q[i], q[i + 1], q[min(len(q) - 1, i + 2)]
        for u in np.linspace(0, 1, 26)[:-1]: o.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - e) * u * u + (3 * b - a - 3 * c + e) * u ** 3))
    return np.array(o + [q[-1]])
def route(r, C, ks, u, col=(38, 34, 196), w=12, dash=True):
    z, cx, cy = C; Q = way(ks); Q = np.column_stack([960 + 1.5 * z * (Q[:, 0] - cx), 540 + 1.5 * z * (Q[:, 1] - cy)]); s = np.r_[0, np.cumsum(np.hypot(*np.diff(Q, axis=0).T))]; e = s[-1] * F.cl(u, 0, 1); at = lambda v: (np.interp(v, s, Q[:, 0]), np.interp(v, s, Q[:, 1])); r = r.copy()
    L = 34.
    for i in range(int(e / L) + 1):
        a, b = i * L, min(e, i * L + (20 if dash else L))
        if b > a: p, q = at(a), at(b); cv2.line(r, tuple(map(int, p)), tuple(map(int, q)), (14, 8, 20), w + 8, cv2.LINE_AA)
    for i in range(int(e / L) + 1):
        a, b = i * L, min(e, i * L + (20 if dash else L))
        if b > a: p, q = at(a), at(b); cv2.line(r, tuple(map(int, p)), tuple(map(int, q)), col, w, cv2.LINE_AA)
    return r, at(e)
@functools.lru_cache(None)
def pin_(txt, size, col):
    f = ImageFont.truetype(BB, size); w = int(f.getlength(txt)) + 46; p = Pad(w + 16, size + 120, 2); m = (w + 16) / 2; p.shape([(m - 7, size + 30), (m + 7, size + 30), (m + 2, size + 114), (m - 2, size + 114)], (190, 196, 206), 3, (2, 2)); p.shape([(8, 8), (w + 8, 8), (w + 8, size + 32), (8, size + 32)], col, 5, (4, 6), .75, 1.2, .04); p.text(m, 21 + size / 2, txt, size, CREAM); return p.out()
def pin(r, C, k, txt, u=1., size=54, col=(84, 20, 48), dx=0): 
    if u <= 0: return r
    x, y = pr(C, *LL[k]); s = pin_(txt, size, col); v = back(u); return over(r, turn(s, 0, max(.05, v)) if v < .99 else s, x + dx, y - s.shape[0] / 2 * v - 260 * (1 - min(1, u)) + 4)
def hand(r, x, y, k=1.5, rot_=-52): s = turn(sp("HANDS1", 0), rot_, k); a = np.argwhere(s[..., 3] > 120); c = a[a[:, 0].argmin()] if rot_ < -45 else a[a[:, 1].argmin()]; return over(r, s, x - c[1] + s.shape[1] / 2, y - c[0] + s.shape[0] / 2)
# ================================================================ objects
@functools.lru_cache(None)
def jar(cr=False):
    s = turn(sp("PROP-SKULL", 5), 0, 2.2); h, w = s.shape[:2]; p = Pad(w, h, 2)
    for x, y, a, k in ((.36, .62, 82, 1.), (.52, .66, 96, 1.08), (.68, .62, 80, .98)):
        X, Y = x * w, y * h; p.shape(ell(X, Y, 78 * k, 25 * k, a), (112, 150, 52), 4, (6, 6), .6, 1.3, .08); [p.flat(ell(X + dx, Y + dy, 4, 4), (64, 92, 34)) for dx, dy in ((-6, -44), (7, -18), (-7, 8), (6, 34), (-4, 56))]
    if cr: X, Y = .52 * w, .66 * h - 92; p.shape([(X - 26, Y + 18), (X - 32, Y - 14), (X - 14, Y + 2), (X, Y - 24), (X + 14, Y + 2), (X + 32, Y - 14), (X + 26, Y + 18)], (238, 182, 60), 4, (3, 4)); [p.line([(X - 16 + 26 * j, Y + 40), (X - 8 + 26 * j, Y + 43)], 4) for j in range(2)]
    q = p.out(); return over_rgba(s, q, .92)
def over_rgba(s, q, k=1.): a = q[..., 3:] / 255. * k; o = s.copy(); o[..., :3] = s[..., :3] * (1 - a) + q[..., :3] * a; o[..., 3] = np.maximum(s[..., 3], (q[..., 3] * k).astype(np.uint8)); return o
@functools.lru_cache(None)
def vbar():
    s = turn(sp("PROP-CART", 6), 0, 2.6); h, w = s.shape[:2]; p = Pad(w, h, 2); p.shape([(w * .12, h * .40), (w * .88, h * .40), (w * .88, h * .62), (w * .12, h * .62)], (246, 230, 196), 5, (4, 5), .85, 1.03, .05); p.text(w / 2, h * .515, "VINEGAR", int(w * .215), (92, 22, 52)); return over_rgba(s, p.out())
@functools.lru_cache(None)
def sword():
    p = Pad(620, 110, 2); p.shape([(150, 38), (560, 40), (608, 55), (560, 70), (150, 72)], (190, 198, 210), 5, (2, 10), .62, 1.3); p.line([(160, 55), (540, 55)], 4, (120, 128, 146)); p.shape([(132, 12), (152, 12), (152, 98), (132, 98)], (222, 168, 62), 5, (4, 6)); p.shape([(40, 42), (134, 42), (134, 68), (40, 68)], (112, 60, 40), 5, (2, 6)); p.shape(ell(30, 55, 22, 22), (222, 168, 62), 5, (5, 6)); return p.out()
def balance(r, x, y, a, L_=None, R_=None, k=1.):
    """A pair of scales on the finished frame; a = tilt in degrees (left side down for a > 0); L_, R_ = (sprite, lift)."""
    g = math.radians(a); W_ = 420 * k; r = r.copy(); ln = lambda p, q, w, c: (cv2.line(r, tuple(map(int, p)), tuple(map(int, q)), (14, 8, 20), int(w + 9), cv2.LINE_AA), cv2.line(r, tuple(map(int, p)), tuple(map(int, q)), c, int(w), cv2.LINE_AA)); ln((x, y), (x, y + 560 * k), 22 * k, (50, 120, 190)); r = over(r, foot(), x, y + 575 * k); top = {}
    for s in (-1, 1): e = (x + s * W_ * math.cos(g), y - s * W_ * math.sin(g)); top[s] = e
    for s, it in ((-1, L_), (1, R_)):
        e = top[s]; py = e[1] + 300 * k
        for dx in (-1, 1): cv2.line(r, tuple(map(int, e)), (int(e[0] + dx * 190 * k), int(py)), (14, 8, 20), 7, cv2.LINE_AA)
        if it: q, lift = it; r = over(r, q, e[0], py - q.shape[0] / 2 + 26 - lift)
        r = over(r, pan_(), e[0], py + 30)
    ln(top[-1], top[1], 24 * k, (70, 160, 226)); cv2.circle(r, (int(x), int(y)), 30, (14, 8, 20), -1, cv2.LINE_AA); cv2.circle(r, (int(x), int(y)), 20, (70, 170, 230), -1, cv2.LINE_AA); return r
@functools.lru_cache(None)
def pan_(): p = Pad(420, 110, 2); p.shape(bez([(12, 18), (408, 18), (350, 74), (210, 98), (70, 74)], 8), (216, 156, 60), 6, (8, 12), .58, 1.3); p.shape(ell(210, 20, 198, 12), (150, 96, 40), 5, (2, 3)); return p.out()
@functools.lru_cache(None)
def foot(): p = Pad(360, 80, 2); p.shape([(20, 70), (60, 30), (140, 12), (220, 12), (300, 30), (340, 70)], (190, 120, 50), 6, (8, 8)); return p.out()
@functools.lru_cache(None)
def icecube():
    p = Pad(420, 400, 2); p.shape([(40, 120), (230, 60), (390, 120), (390, 300), (210, 380), (40, 310)], (170, 214, 234), 7, (10, 12), .85, 1.1); p.shape([(40, 120), (230, 60), (390, 120), (208, 184)], (214, 238, 248), 6, (4, 4), .95, 1.05); p.line([(208, 184), (210, 376)], 6); p.line([(80, 170), (80, 260)], 9, (244, 252, 255)); p.line([(108, 184), (108, 226)], 7, (244, 252, 255)); p.line([(250, 210), (330, 180)], 7, (232, 246, 252)); return p.out()
@functools.lru_cache(None)
def loco():
    p = Pad(620, 400, 2); p.shape([(70, 180), (430, 180), (430, 290), (70, 290)], (58, 96, 84), 7, (10, 12)); p.shape([(400, 90), (560, 90), (560, 290), (400, 290)], (150, 44, 48), 7, (10, 12)); p.shape([(380, 70), (580, 70), (580, 96), (380, 96)], (60, 40, 52), 6); p.shape([(436, 124), (524, 124), (524, 190), (436, 190)], (250, 222, 140), 6, (4, 4)); p.shape([(100, 180), (112, 90), (160, 90), (172, 180)], (60, 40, 52), 6); p.shape([(92, 72), (180, 72), (172, 100), (100, 100)], (222, 168, 62), 6); p.shape(ell(280, 176, 40, 30), (222, 168, 62), 6); p.shape(ell(70, 236, 18, 56), (222, 168, 62), 6)
    for x, R in ((130, 52), (250, 52), (470, 70)): p.shape(ell(x, 350 - R + 20, R, R), (166, 60, 50), 7, (6, 7)); p.shape(ell(x, 350 - R + 20, R * .4, R * .4), (222, 168, 62), 5); [p.line([(x, 370 - R), (x + R * .9 * math.cos(b), 370 - R + R * .9 * math.sin(b))], 5) for b in np.arange(0, 6.28, .785)]
    p.shape([(20, 300), (70, 270), (70, 360), (10, 360)], (90, 90, 106), 6); return p.out()
@functools.lru_cache(None)
def cross_(): p = Pad(460, 460, 2); [p.shape(rot([(40, 200), (420, 200), (420, 260), (40, 260)], a, (230, 230)), (206, 36, 46), 7, (4, 6), .8, 1.15) for a in (45, -45)]; return p.out()
@functools.lru_cache(None)
def door():
    p = Pad(420, 640, 2); Q = [(20, 630), (20, 210)] + [(210 + 190 * math.cos(a), 210 - 190 * math.sin(a)) for a in np.linspace(math.pi, 0, 24)] + [(400, 630)]; p.shape(Q, (112, 66, 42), 10, (12, 10), .6, 1.3, .14)
    for x in (96, 172, 248, 324): p.line([(x, 60 if x in (172, 248) else 100), (x, 626)], 5, (62, 34, 26))
    for y in (250, 520): p.shape([(20, y), (330, y), (352, y + 17), (330, y + 34), (20, y + 34)], (70, 66, 80), 5, (4, 6), .6, 1.5)
    p.shape(ell(350, 392, 22, 22), (222, 168, 62), 5); p.shape(ell(350, 392, 11, 11), (60, 34, 30), 3); return p.out()
@functools.lru_cache(None)
def sign(txt, w=330, h=170): p = Pad(w + 30, h + 130, 2); m = w / 2 + 15; p.line([(50, 130), (m, 24), (w - 20, 130)], 6, (150, 110, 66)); p.shape([(15, 126), (w + 15, 126), (w + 15, 126 + h), (15, 126 + h)], (214, 164, 98), 7, (8, 9), .7, 1.2, .1); [p.text(m, 126 + h * (i + .5) / len(txt) + 3, x, 74, (92, 22, 52)) for i, x in enumerate(txt)]; return p.out()
@functools.lru_cache(None)
def book(u):
    k = math.cos(math.pi * min(1, u) / 2); p = Pad(560, 330, 2); w = 250
    p.shape([(280 - 10, 20), (280 + w, 30), (280 + w, 306), (280 - 10, 300)], (140, 44, 48), 6, (6, 8)); p.shape([(280, 34), (280 + w - 18, 40), (280 + w - 18, 292), (280, 286)], (248, 236, 206), 5, (4, 5), .85, 1.02); [p.line([(306, 80 + 36 * j), (500 - 40 * (j % 2), 82 + 36 * j)], 4, (120, 92, 80)) for j in range(6)]
    x = 280 - w * k if u < 1 else 280 + w * math.sin(min(1, u - 1) * math.pi / 2); c = (248, 236, 206) if u < 1 else (150, 48, 52)
    if abs(x - 280) > 6: p.shape([(280, 20), (x, 14), (x, 312), (280, 300)], (140, 44, 48), 6, (6, 8)); p.shape([(280, 34), (x + (18 if x < 280 else -18), 30), (x + (18 if x < 280 else -18), 296), (280, 286)], c, 5, (4, 5), .85, 1.05)
    if u >= 1.6: p.text((280 + x) / 2, 120, "MY", 60, GOLD); p.text((280 + x) / 2, 184, "RECIPES", 60, GOLD)
    return p.out()
@functools.lru_cache(None)
def bier():
    """The covered body on a simple bier: a sheet, nothing else."""
    p = Pad(760, 260, 2); [p.shape([(x, 150), (x + 26, 150), (x + 22, 250), (x + 4, 250)], (104, 64, 42), 5) for x in (70, 660)]; p.shape([(30, 140), (730, 140), (730, 172), (30, 172)], (128, 80, 50), 6, (3, 8)); p.shape(bez([(44, 150), (60, 88), (130, 46), (190, 66), (330, 62), (520, 84), (630, 66), (690, 70), (716, 150)], 8), (232, 220, 200), 6, (8, 12), .78, 1.05, .04)
    for a, b in (((150, 80), (170, 146)), ((300, 72), (310, 146)), ((470, 84), (462, 148)), ((610, 76), (590, 146))): p.line([a, b], 4, (170, 150, 140))
    p.shape([(326, 52), (404, 54), (410, 166), (322, 166)], (150, 36, 52), 5, (4, 6)); return p.out()
@functools.lru_cache(None)
def lcard(n):
    """His portrait in the heavy frame, like the card of the first ruler."""
    img_, x0, x1, y0, y1, nm = {"B": ("B-CLOSE", 405, 875, 16, 616, "BARBAROSSA")}[n]; p = Pad(520, 640, 2); p.shape([(10, 10), (510, 10), (510, 630), (10, 630)], (176, 122, 48), 6, (8, 10), .6, 1.35, .12); p.shape([(38, 38), (482, 38), (482, 602), (38, 602)], (120, 74, 30), 4, (5, 6)); o = p.out(); im = cv2.resize(I(img_)[y0:y1, x0:x1], (424, 541), interpolation=cv2.INTER_AREA); o[48:589, 48:472, :3] = im[..., ::-1]; o[48:589, 48:472, 3] = 255; cv2.rectangle(o, (48, 48), (471, 588), (*INK, 255), 4)
    p2 = Pad(520, 110, 2); p2.shape([(60, 14), (460, 14), (446, 52), (460, 92), (60, 92), (74, 52)], (84, 20, 48), 5, (3, 5), .7, 1.3, .05, GOLD); p2.text(260, 55, nm, 58, CREAM); q = p2.out(); a = q[..., 3:] / 255.; o[530:640] = np.dstack([o[530:640, :, :3] * (1 - a) + q[..., :3] * a, np.maximum(o[530:640, :, 3:], q[..., 3:])]).astype(np.uint8); return o
@functools.lru_cache(None)
def tot(n): p = Pad(560, 560, 2); p.shape([(280 + (262 if i % 2 else 214) * math.cos(i * math.pi / 16), 280 + (262 if i % 2 else 214) * math.sin(i * math.pi / 16)) for i in range(32)], (214, 150, 58), 7, (10, 12), .6, 1.35, .1); p.shape(ell(280, 280, 196, 196), (92, 22, 52), 6, (8, 10), .7, 1.25, .06); p.text(280, 256, str(n), 270, CREAM, ink=6); p.text(280, 398, "POINTS", 76, GOLD, ink=3); return p.out()
# ================================================================ Barbarossa 1: who he was
def road(im, t=0, z=1.36, cx=640): return cam(im, z, cx, 402)
def hero(t):
    im = sway(I("B-HERO"), (800, 235, 210, 100), 9, t, .55, 150, .5); im = sway(im, (590, 95, 130, 60), 7, t + .4, .9, 120, .4); return warp(im, [(440, 200, 70, 80, 3 * osc(t, .6), 3 * osc(t, .9)), (820, 490, 70, 90, 8 * osc(t, .7), 4 * osc(t, .9)), (640, 175, 60, 60, 1.5 * osc(t, .5), 0)])
def B001(t, d): return name_(cam(hero(t), 1.62 - .58 * ease(t / d), 640 + 20 * t / d, 210 + 130 * ease(t / d)), t, "BARBAROSSA", "Frederick I, Emperor", d - .3)
def B002(t, d): u = ease(seg(t, .25, d * .8)); return label(cam(face_(t, d, 0, 0, bl(t, 1.5)), 2.5 - 1.15 * u, 640, 510 - 140 * u), t, "BARBA ROSSA = RED BEARD", y=975, t0=d * .42)
def B003(t, d):
    k = 1 + 1.25 * ease(seg(t, .15, d * .85)) + .03 * osc(t, 4); im = face_(t, d, 0, .8 * ease(seg(t, .3, .6)), bl(t, 1.2)); return cam(put(im, beard_(), mat((640, 368), 1.5 * osc(t, 1.1), k * .96 + .04, k)), 1.12, 640, 380)
@functools.lru_cache(12)
def grey(k):
    s = sp("B-BODY", 1).copy(); q = s[..., :3].astype(np.float32); m = ((q[..., 0] > 150) & (q[..., 0] - q[..., 2] > 90) & (q[..., 1] < 150) & (np.arange(s.shape[0])[:, None] > s.shape[0] * .10) & (np.arange(s.shape[0])[:, None] < s.shape[0] * .46))[..., None]; l = q.mean(2, keepdims=True); s[..., :3] = np.where(m, q * (1 - k / 14) + (l * .75 + 78) * k / 14, q).clip(0, 255); f = 610 / s.shape[0]; return cv2.resize(s, None, fx=f, fy=f, interpolation=cv2.INTER_CUBIC)
def B004(t, d):
    im = fires(I("P-THRONE2"), t, [(178, 275, 16, 34), (497, 275, 16, 34), (783, 275, 16, 34), (1105, 275, 16, 34)], 1.3); y = 1 + int(34 * ease(seg(t, .3, d * .82)))
    for j in range(5):                                                       # people of the court come and go, he stays
        a = .1 + .5 * j; u = seg(t, a, a + 1.15)
        if 0 < u < 1: m = j % 2; x = -140 + 1560 * u; x = 1280 - x if m else x; im = stand(im, who(("noble", "stern", "prince", "bishop", "lady")[j], (470, 500, 480, 500, 480)[j], bool(m)), x, 610 + 12 * (j % 2), 3 * osc(t, 3, j), 1 - .02 * step(t, 3))
    im = stand(im, grey(int(7 * ease(seg(t, .5, d * .9)))), 640, 708, .8 * osc(t, .8), 1 + .006 * osc(t, 1.2)); return label(cam(im, 1.08 + .10 * t / d, 640, 390), t, f"YEAR {y}", y=960, t0=.1, size=110)
@functools.lru_cache(None)
def nofloor(n, i):
    s = sp(n, i).copy(); h = s.shape[0]
    if n == "PROP-HORSE1": s = s[:int(h * (.955 if i == 4 else .975))]; return s
    q = s[..., :3].astype(int); g = (q.min(2) > 120) & (q.max(2) - q.min(2) < 34) & (np.arange(h)[:, None] > h * .93); g = cv2.dilate(g.astype(np.uint8), np.ones((3, 3))) > 0; s[g] = 0; return s
def nf(n, i, h, mir=False): return nf_(n, i, int(h), mir)
@functools.lru_cache(200)
def nf_(n, i, h, mir): s = nofloor(n, i); k = h / s.shape[0]; s = cv2.resize(s, None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC); return np.ascontiguousarray(s[:, ::-1]) if mir else s
PEOPLE = dict(noble=("COURT2", 0, (0, .60)), lady=("COURT2", 0, (.60, 1.)), bishop=("COURT2", 1, None), prince=("COURT2", 2, (0, .505)), stern=("COURT2", 2, (.505, 1.)))
@functools.lru_cache(200)
def who(w, h, mir=False): n, i, q = PEOPLE[w]; s = part_(n, i, q) if q else sp(n, i); k = h / s.shape[0]; s = cv2.resize(s, None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC); return np.ascontiguousarray(s[:, ::-1]) if mir else s
def B005(t, d):
    im = I("P-CASTLE"); g = .5 + .5 * osc(t, 1.15); u = ease(seg(t, d * .55, d * .8)); im = stand(im, nf("PROP-HORSE1", 0, 440, True), 690, 672, -1.2 * g, 1 - .02 * g)
    if u < .75: im = spr(im, turn(nofloor("B-BODY", 3), 0, .82), 610 + 60 * u + 5 * g, 320 - 24 * g - 96 * u, 1, 62 * (1 - u) - 6 * g)
    else: im = stand(I("P-CASTLE"), gait_("B-RIDE", 0, 590, 0, False, .66, .055), 690, 676, 1.2 * osc(t, 1.2)); im = puffs(im, t - d * .75, 690, 640, 7, 20, 90, (150, 180, 200))
    im = stand(im, scaled("SERV", 2, 300), 500 - 20 * u, 690, 7 + 4 * g, 1 - .05 * g); im = stand(im, scaled("TOWN1", 4, 330), 400 - 10 * u, 700, 9 + 5 * g, 1 - .05 * (1 - g))
    im = warp(im, [(790, 300, 60, 70, 0, 7 * bump(t, .9, .2) + 6 * bump(t, 2, .2))]); return label(cam(im, 1.22 - .12 * ease(t / d), 620, 470), t, "AGE 66", y=975, t0=.35, size=110)
W1 = ("R", "V", "B", "S", "AD", "G", "PH", "I", "SA")
def B006(t, d): C = mc(1.0 + .05 * t / d, 20, 40.4); r = mapv(C); u = ease(seg(t, .15, d * .86)); r, e = route(r, C, W1 + ("T", "AN", "TY", "J"), u); r = pin(r, C, "R", "GERMANY", seg(t, 0, .25)); r = pin(r, C, "J", "JERUSALEM", seg(t, d * .66, d * .8), 64, (150, 36, 44)); return hand(r, e[0] + 6, e[1] + 8, 1.5, -58 + 4 * osc(t, 1.3))
def B007(t, d):
    x = 1500 - 860 * ease(seg(t, -.4, d * 1.15)); im = I("P-FIELD"); im = column(im, t, 560, 170, 70, 120, 2, mir=True); im = spr(im, sp("B-YOUNG", 1), x, 505 - 9 * step(t, 2.1), 2.0, 2.2 * osc(t, 1.05)); im = spr(im, grass_(), 640, 700, 1.); return label(cam(im, 1.12, 640, 390), t, "1147", x=470, y=170, t0=.25, size=120)
@functools.lru_cache(None)
def grass_():
    p = Pad(1400, 150, 2); r = np.random.default_rng(8)
    for i in range(260): x = r.uniform(0, 1400); h = r.uniform(50, 130); b = r.uniform(-24, 24); p.flat([(x - 7, 150), (x + b, 150 - h), (x + 7, 150)], [(44, 74, 34), (64, 104, 44), (36, 58, 34)][i % 3])
    return p.out()
def flood(t, k=1.):
    im = I("B-FLOOD"); im = sway(im, (420, 560, 420, 170), 7, t, .8, 130, .9); im = sway(im, (520, 400, 170, 60), 4, t, .9, 90, .6); b = lambda p, f=.6: 7 * osc(t, f, p)
    return rain(warp(im, [(180, 520, 150, 90, 12 * osc(t, .35), b(0)), (420, 400, 90, 60, 8 * osc(t, .4, 1), b(2)), (630, 420, 90, 70, 10 * osc(t, .33, 2), b(1)), (430, 640, 110, 70, 14 * osc(t, .37, 3), b(3)), (500, 330, 60, 40, 5 * osc(t, .4), b(4) * .6), (1000, 230, 160, 120, 2.5 * osc(t, 1.7), 0)]), t)
def B008(t, d): im = flood(t); f = max(0, 1 - abs(t - .55) / .09) + .7 * max(0, 1 - abs(t - .8) / .08); im = np.clip(im + f * 70, 0, 255).astype(np.uint8) if f > 0 else im; s = 3 * math.sin(t * 40) * math.exp(-t * 2); return cam(im, 1.30 - .24 * ease(t / d), 470 + 80 * ease(t / d) + s, 440 - 50 * ease(t / d))
def B009(t, d): u = back(seg(t, .3, .7)); im = flood(t + 3); im = spr(im, sp("B-YOUNG", 3), 850, 800 - 260 * u + 3 * osc(t, .8), 1.42, 2 * osc(t, .6)); im = eyes(im, [(827, 484 + 3 * osc(t, .8) + 260 * (1 - u), 14, 14), (879, 484 + 3 * osc(t, .8) + 260 * (1 - u), 14, 14)], (146, 178, 236), -.95, .5, bl(t, 1.1, 1.9), pr=.5) if u >= .999 and 0 else im; return cam(im, 1.38, 830, 450)
def B010(t, d):
    im = tintall(water(t, 26), (.92, .74, .92), .45); im = (im * .82).astype(np.uint8); o = ease(seg(t, d * .52, d * .66)); X = [(560, 388, 46, 26), (726, 388, 46, 26)]
    if o > .02:
        for x, y, rx, ry in X: im = shadow(im, x, y, 62, 34, .55 * o)
        im = eyes(im, [(x, y, rx, max(2, ry * o)) for x, y, rx, ry in X], (74, 112, 52), .5 * osc(t, .5), .3, bl(t, d * .84), iris=(60, 150, 60), pr=.5, lw=4)
        im = P.draw(im, (500, 318, 790, 372), lambda dd, q: [dd.line(q(L_), fill=INK, width=int(7 * dd.S), joint="curve") for L_ in ([(512, 336), (560, 344), (606, 362)], [(774, 336), (726, 344), (680, 362)])], 2) if o > .9 else im
    return cam(im, 1.05 + .32 * ease(t / d), 640, 390)
@functools.lru_cache(None)
def ship_():
    c = lay("P-HARBOUR", [(985, 0), (1050, 0), (1230, 110), (1236, 250), (1222, 300), (1236, 322), (1215, 440), (1120, 452), (900, 440), (872, 370), (858, 318), (900, 312), (980, 320), (900, 200)], 0, soft=1.)
    return c
def B011(t, d):
    im = I("P-HARBOUR"); b = 4 * osc(t, .5); 
    for j, (w, x, h) in enumerate((("noble", 1000, 118), ("prince", 1120, 112))):
        q = who(w, h * 2)[:int(h * 1.05)]; im = spr(im, q, x, 318 - q.shape[0] / 2 + b + 6, 1, 3 * osc(t, 1.1, j)); im = spr(im, sp("PROP-CART", 5), x + (0, -1)[j], 318 - q.shape[0] + b + (12, 12)[j], (.20, .15)[j], 3 * osc(t, 1.1, j)); im = spr(im, cup_(), x + (44, -36)[j], 285 + b - 9 * max(0, osc(t, .9, j)), .62, -8 * osc(t, .9, j))
    im = put(im, hull_(), mat((1050, 360), .8 * osc(t, .5), dy=b)); return cam(sway(im, (500, 325, 300, 26), 5, t, .7, 60, .3), 1.95 - .25 * ease(t / d), 1010, 270)
@functools.lru_cache(None)
def hull_(): return lay("P-HARBOUR", [(866, 312), (900, 318), (960, 322), (1100, 322), (1180, 316), (1226, 306), (1222, 340), (1200, 440), (900, 440), (874, 372)], 3)
@functools.lru_cache(None)
def cup_(): p = Pad(70, 80, 3); p.shape([(12, 10), (58, 10), (50, 44), (40, 50), (40, 62), (52, 72), (18, 72), (30, 62), (30, 50), (20, 44)], (226, 172, 66), 4, (5, 5)); p.shape(ell(35, 11, 23, 6), (130, 26, 48), 3, (1, 2)); return p.out()
def B012(t, d): im = column(I("P-ROADS"), t, 560, 210, 78, 128, 1, f=1.9); x = -60 + 760 * seg(t, 0, d * .92) ** .9; im = walk(im, "B-BODY", 0, 500, 200 + x * .72, 655, t, 1.55, lean=-4); return road(im, t)
def B013(t, d):
    im = I("P-FIELD")
    for y, h, v, g, s in ((482, 58, 20, 34, 0), (505, 84, 30, 48, 3), (538, 122, 44, 68, 1), (590, 176, 62, 96, 4), (690, 280, 92, 150, 2)): im = column(im, t + 5, y, h, v, g, s, f=1.9)
    return label(cam(im, 1.35 - .3 * ease(t / d), 640, 420), t, "ABOUT 15,000 MEN", y=190, t0=.3)
def toll(t, d, u, up=0.):
    im = column(I("P-STREET"), t, 610, 230, 0, 150, 1, x0=-260, x1=230) if u >= 1 else I("P-STREET"); im = stand(im, scaled("TOWN1", 2, 400), 905, 690, 1.5 * osc(t, .8)); im = spr(im, sp("PROP-CART", 4), 790, 490 - 10 * up + 5 * osc(t, 1.2), .95, 6 * osc(t, 1.1)); return im
def B014(t, d): u = ease(seg(t, 0, d * .5)); im = toll(t, d, 0); x = -260 + 640 * u; im = trot(im, "B-RIDE", 0, 560, x, 700, t, 1.5) if u < 1 else stand(im, gait_("B-RIDE", 0, 560, 0, False, .66, .055), x, 700); return label(cam(im, 1.06 + .1 * ease(seg(t, d * .5, d)), 640, 420), t, "TOLL: PLEASE PAY", y=965, t0=d * .5)
def B015(t, d):
    im = fires(I("P-FIRE"), t, [(250, 150, 110, 110), (1000, 170, 120, 120), (640, 210, 90, 70)], 1.5); im = sparks(im, t, 640, 520, 26, 520, 480); T = d * .42; s = scaled("TOWN1", 2, 400); im = stand(im, tint_(s, .62), 905, 690, 1.2 * osc(t, .7)); im = spr(im, tint_(turn(sp("PROP-CART", 4), 0, .95), .62), 790, 500 + 2 * osc(t, 1), 1, 0); im = spr(im, smoke1(), 790, 430 - 20 * ((t * .8) % 1), .8 + .4 * ((t * .8) % 1), 0, 1 - (t * .8) % 1); x = 380 - 900 * ease(seg(t, .2, d * .75)); im = trot(im, "B-RIDE", 0, 560, x, 700, t, 1.7, mir=True); return cam(im, 1.05 + .5 * ease(seg(t, T, d)), 640 + 170 * ease(seg(t, T, d)), 420 + 20 * ease(seg(t, T, d)))
def tint_(s, k): s = s.copy(); s[..., :3] = (s[..., :3] * np.float32([k * 1.12, k * .94, k * .9])).clip(0, 255); return s
@functools.lru_cache(None)
def smoke1(): return np.dstack([blob(48, (150, 150, 158))[..., :3], (blob(48, (150, 150, 158))[..., 3] * .6).astype(np.uint8)])
POT, BOOT = (0., .51), (.53, 1.)
def B016(t, d):
    im = (I("P-ROADS") * .82).astype(np.uint8); u = ease(seg(t, 0, .7)); s = part_("SOL3", 1, POT); k = 430 / s.shape[0]; im = stand(im, turn(s, 0, k), 500 - 420 * (1 - u), 640, 2.5 * osc(t, 1.7) * (1 - .6 * u)); b = part_("SOL3", 1, BOOT); im = stand(im, turn(b, 0, 300 / b.shape[0]), 830, 648, 2 * osc(t, .9), 1 - .02 * bump(t, 1.4, .2)); c = .5 + .5 * osc(t, .8); im = spr(im, bubble(170, 130, True), 965, 300, back(seg(t, d * .42, d * .55))) if t > d * .42 else im; im = spr(im, boot_(), 965, 282 - 4 * c, .8 * back(seg(t, d * .45, d * .6))) if t > d * .45 else im; return road(im, t, 1.36)
@functools.lru_cache(None)
def boot_(): p = Pad(150, 130, 3); p.shape(bez([(40, 10), (84, 12), (82, 66), (130, 84), (134, 106), (40, 108), (44, 60)], 6), (128, 80, 48), 5, (7, 8)); p.line([(36, 110), (136, 110)], 7); [p.line([(20 + 24 * i, 22), (26 + 24 * i, 6)], 3, (120, 90, 80)) for i in ()]; return p.out()
def B017(t, d):
    im = I("P-FIELD"); im = column(im, t, 520, 150, 34, 115, 0, f=1.4); T = d * .46; x = -160 + 500 * seg(t, 0, T) + 1500 * seg(t, T, d) ** 1.25; f = 1.2 if t < T else 3.2; b = part_("SOL3", 1, POT); im = stand(im, turn(b, 0, 380 / b.shape[0]), 330 + 60 * t, 640, 2.5 * osc(t, 1.4)); im = trot(im, "PROP-HORSE1", 1, 400, x + 330, 690, t, f, A_=.05 if t < T else .09); im = spr(im, sparkle("!"), x + 540, 270, back(seg(t, T - .1, T + .15)) * 1.1, 8) if t > T - .1 and x < 900 else im
    for j in (1, 2): xx = x - 230 * j - 60; im = trot(im, "PROP-HORSE1", 1, 330, xx + 330, 640 - 30 * j, t + .2 * j, f, A_=.09) if t > T * .9 else im
    im = puffs(im, (t * 1.9) % .9, x + 180, 670, 6, 14, 60, (150, 180, 200)) if t > T else im; return cam(im, 1.08, 640, 400)
@functools.lru_cache(None)
def sparkle(c): p = Pad(90, 130, 3); p.text(45, 66, c, 130, (250, 214, 90), BB, ink=5); return p.out()
def arrows(im, t, T, R_, seed=5, col=None):
    """Arrows come down from the left and stay where they land."""
    s = sp("PROP-SKULL", 4); q = turn(np.ascontiguousarray(s[:, ::-1]), 0, .62)
    for a, (x, y) in zip(T, R_):
        u = seg(t, a - .22, a)
        if u > 0: im = spr(im, q, x - 520 * (1 - u), y - 600 * (1 - u), 1, 0 if u < 1 else 5 * math.exp(-(t - a) * 9) * math.sin((t - a) * 70))
    return im
def B018(t, d): im = (I("P-FIELD") * np.float32([.86, .74, .90])).astype(np.uint8); G_ = [(200, 600), (330, 690), (980, 610), (1110, 680), (880, 700), (420, 560), (1040, 520)]; im = arrows(im, t, [.2, .5, .75, 1.05, 1.3, 1.55, 1.8], G_); k = sum(math.exp(-(t - a) * 12) * (t > a) for a in (.35, .62, .9, 1.2, 1.5, 1.85)); im = stand(im, scaled("SOL3", 2, 520), 640, 700 + 3 * k, 1.5 * osc(t, 7) * min(1, k), 1 - .035 * min(1, k)); im = arrows(im, t, (.35, .62, .9, 1.2, 1.5, 1.85), [(600, 215), (700, 245), (640, 160), (560, 290), (735, 190), (660, 300)]); return cam(im, 1.12 + .1 * t / d, 640, 440)
def B019(t, d):
    im = I("P-FIELD"); im = stand(im, nf("B-BODY", 3, 560), 350, 706, .5 * osc(t, .6)); u = ease(seg(t, 0, .9)); s = turn(sp("SALADIN", 4), 0, 1.42); im = stand(im, s, 1420 - 480 * u, 745, 3 * osc(t, 2) * (1 - u) + 4 * ease(seg(t, 1.2, 1.5)), 1 - .02 * step(t, 3) * (1 - u), .0); im = sway(im, (1420 - 480 * u - 60, 370, 60, 40), 5, t, 1.2, 70, .5); im = spr(im, bubble(210, 120, True), 690, 300, .95 * back(seg(t, 1.1, 1.4))) if t > 1.1 else im; im = spr(im, turn(sp("PROP-CART", 1), 0, .60), 690, 286, back(seg(t, 1.2, 1.5))) if t > 1.2 else im; return cam(im, 1.10, 640, 420)
@functools.lru_cache(None)
def gold():
    s = turn(sp("PROP-CART", 1), 0, 1.9); return s
def scene_sc(t): r = cam((cv2.GaussianBlur(tent_(), (0, 0), 8) * .62).astype(np.uint8), 1.1); return light(r, 960, 460, 720, (90, 190, 255), .3)
def B020(t, d):
    r = scene_sc(t); T = d * .34; u = seg(t, T - .25, T); a = 13 * back(seg(t, T, T + .4)) + 1.2 * osc(t, .8); r = balance(r, 960, 330, a, (gold(), 620 * (1 - u ** 2)) if u > 0 else None, None, .92); r = r if t < T else r
    return label(r, t, "300 POUNDS OF GOLD", y=985, t0=d * .42)
def B021(t, d):
    r = scene_sc(t + 3); T = d * .42; u = seg(t, T - .3, T); a = 13 - 27 * back(seg(t, T, T + .35)) + 1.2 * osc(t, .8); fl = 620 * seg(t, T + .02, T + .5) ** .8 if t > T else 0; r = balance(r, 960, 330, a, (turn(gold(), 40 * min(1, fl / 400)), fl * 1.6) if fl < 610 else None, (turn(sword(), 4), 700 * (1 - u ** 2)) if u > 0 else None, .92); return label(r, t, "IRON", x=1400, y=985, t0=T, size=110)
def B022(t, d):
    T = .55; b = seg(t, .12, .3); im = face_(t, d, -.5 if t < T else 0, .8 * (t > .3) * (t < T + .5), bl(t, .3)); k = math.exp(-max(0, t - .3) * 8) * math.sin((t - .3) * 40) if t > .3 else 0; q = turn(np.ascontiguousarray(sp("PROP-SKULL", 4)[:, ::-1]), 0, 1.35); T2 = d * .52; w = seg(t, T2, T2 + .4)
    if b > 0: im = spr(im, q, 520 - 620 * (1 - b) + 700 * w, 455 - 480 * (1 - b) - 420 * w + 500 * w * w, 1, 5 * k - 420 * w)
    h = back(seg(t, T2 - .3, T2)); im = spr(im, sp("HANDS1", 6), 380 + 90 * math.exp(-((t - T2) / .08) ** 2), 900 - 380 * h + 420 * seg(t, T2 + .4, T2 + .8), 1.9, 10) if h > 0 else im; return cam(im, 1.12 + .06 * t / d, 640, 370)
def B023(t, d):
    im = I("P-CITY"); im = fires(im, t, [(290, 345, 26, 34), (815, 350, 26, 34), (1035, 350, 34, 40)], 1.6); u = ease(seg(t, .3, d * .75)); fx, fy = 726, 250 - 128 * u
    def f(dd, q): dd.line(q([(fx, 60), (fx, 330)]), fill=INK, width=int(9 * dd.S)); dd.line(q([(fx, 62), (fx, 330)]), fill=(150, 104, 62), width=int(4 * dd.S)); W_ = [(fx + 3 + i * 9, fy + 6 * math.sin(t * 7 - i * .55) * i / 14) for i in range(15)]; Q = W_ + [(x, y + 74) for x, y in W_[::-1]]; dd.polygon(q(Q), fill=(196, 40, 48)); dd.line(q(Q + Q[:1]), fill=INK, width=int(5 * dd.S), joint="curve")
    im = P.draw(im, (fx - 12, 40, fx + 150, 340), f, 2); im = column(im, t + 2, 700, 230, 62, 140, 1); return label(cam(im, 1.75 - .68 * ease(t / d), 700, 240 + 130 * ease(t / d)), t, "ICONIUM, 1190", y=965, t0=d * .5)
def B024(t, d):
    L = cam(I("P-CITY"), 2.5, 620, 280); u = ease(seg(t, 0, d)); s = sp("B-SON", 0); L = over(L, turn(s, 3 * osc(t, 3), 4.1), 560, 800 - 330 * u - 16 * step(t, 2.6)); im = trot(I("P-FIELD"), "B-RIDE", 2, 600, 1330 - 430 * u, 720, t, 2.4, A_=.08); im = puffs(im, (t * 2.2) % .9, 1200 - 430 * u, 690, 6, 16, 70, (120, 170, 160)); R = cam(im, 1.12, 700, 430); X, Y = np.meshgrid(np.arange(1920), np.arange(1080)); e = X - (1010 - (Y - 540) * .16); m = np.clip(e + .5, 0, 1)[..., None]; r = (L * (1 - m) + R * m).astype(np.uint8); r[np.abs(e) < 11] = (14, 8, 20); r[np.abs(e) < 6] = (72, 170, 226); r = label(r, t, "HIS SON", x=430, y=975, t0=.2, size=84); return label(r, t, "HIM", x=1500, y=975, t0=d * .5, size=84)
@functools.lru_cache(None)
def tent_():
    im = I("P-TENT").copy(); m = np.zeros((720, 1280), np.uint8); cv2.fillPoly(m, [np.int32([(812, 206), (904, 206), (914, 278), (886, 284), (888, 322), (828, 322), (830, 284), (802, 278)])], 255); im = cv2.inpaint(im, m, 5, cv2.INPAINT_TELEA); p = Pad(80, 120, 3); p.shape([(28, 30), (52, 30), (52, 96), (28, 96)], (238, 222, 180), 4, (4, 4)); p.shape(bez([(12, 92), (68, 92), (60, 110), (20, 110)], 6), (190, 130, 56), 4, (4, 4)); p.line([(40, 30), (40, 18)], 3); return over(im, p.out(), 858, 266)
def tent(t, k=.86): im = (fires(tent_(), t, [(858, 218, 10, 20)], .8) * k).astype(np.uint8); return light(im, 858, 260, 210, (100, 200, 255), .28 + .03 * math.sin(t * 9))
def sal(im, i, t, x, y=760, h=560, r=0.): return stand(im, scaled("SALADIN", i, h), x, y, r + .8 * osc(t, .7), 1 + .006 * osc(t, 1.1), 0)
def B025(t, d): T = d * .52; j = 1 if t > T else 0; g = 2.2 * math.sin(t * 50) * (t > T); im = sal(tent(t), j, t, 640 + g, 750, 580); im = puffs(im, -1, 0, 0) ; return name_(cam(im, 1.05 + .28 * ease(seg(t, .2, d)), 640, 380), t, "SALADIN", "Sultan of Egypt and Syria", d - .3)
def token(i, h=150): return scaled("SOL1", i, h)
def B026(t, d):
    C = mc(2.25, 35.5, 34.2); r = mapv(C); a, b = pr(C, *LL["J"]), pr(C, 36.8, 36.6); u = ease(seg(t, .45, d * .85)); r = pin(r, C, "J", "JERUSALEM", 1., 56)
    for j in range(9): x, y = 90 * (j % 3) - 40, 74 * (j // 3); m = j in (0, 1, 3, 4, 6, 7); v = u if m else 0; X, Y = a[0] + 160 + x, a[1] - 30 + y; X, Y = X + (b[0] - a[0] + 10) * v, Y + (b[1] - a[1] - 20) * v; s = token((j * 3) % 4, 150); r = shadow_r(r, X, Y); r = over(r, turn(s, 5 * math.sin(t * 9 + j) * (0 < v < 1)), X, Y - 75 - 10 * abs(math.sin(t * 9 + j)) * (0 < v < 1))
    s = turn(sp("SALADIN", 2), 0, 2.5); return over(r, s, 330, 830 + 6 * osc(t, .8))
def shadow_r(r, x, y): r = r.copy(); o = r.copy(); cv2.ellipse(o, (int(x), int(y)), (46, 13), 0, 0, 360, (20, 14, 24), -1, cv2.LINE_AA); return cv2.addWeighted(o, .5, r, .5, 0)
@functools.lru_cache(None)
def front_():
    s = sp("B-BODY", 1); s = s[:int(s.shape[0] * .60)].copy(); h, w = s.shape[:2]; Y, X = np.mgrid[0:h, 0:w]; s[(Y > h * .55) & (np.abs(X - w / 2) > w * (.5 - .34 * (np.clip(Y - h * .55, 0, h) / (h * .45)) ** 1.4))] = 0; return s
def B027(t, d):
    im = I("P-FIELD"); k = .50 + .30 * ease(t / d); q = step(t, 1.5)
    for j in range(6): s_ = 1 if j % 2 else -1; T = .35 + .28 * (j // 2); u = ease(seg(t, T, T + .4)); x = 640 + s_ * (130 + 95 * (j // 2) + 330 * u); im = stand(im, scaled(*(("SOL1", 0), ("SOL1", 1), ("SOL2", 1), ("SOL1", 3), ("SOL1", 2), ("SOL2", 2))[j], 230 + 34 * (2 - j // 2), s_ < 0), x, 545 + 26 * (j // 2) - 70 * math.sin(math.pi * u), 24 * s_ * math.sin(math.pi * u))
    h = 600 * k; y = 570 + 130 * ease(t / d); im = stand(im, nf("PROP-HORSE1", 5, int(h / 6) * 6), 640, y - 6 * q, 1.4 * osc(t, .75), 1, .5); f = front_(); kk = h * .70 / f.shape[0]; im = spr(im, f, 640 + 3 * osc(t, .75), y - h * .99 - 6 * q, kk, 2 * osc(t, .75)); im = spr(im, sp("PROP-HORSE1", 5)[:int(sp("PROP-HORSE1", 5).shape[0] * .62)], 640, y - 6 * q - h * .69, h / sp("PROP-HORSE1", 5).shape[0], 1.4 * osc(t, .75)); return cam(im, 1.02, 640, 400)
# ================================================================ the river
def B028(t, d): im = water(t, 18); u = ease(t / d); im = duck(im, 400 + 60 * t, 420, 62, t, True); x = 760 + 250 * seg(t, 0, d * .5); im = walk(im, "B-BODY", 0, 300, x, 610, t, 1.7) if t < d * .5 else stand(im, nf("B-BODY", 1, 300), x, 610, .5 * osc(t, .6), 1, .5); return cam(im, 1.06 + .10 * u, 640, 380)
def B029(t, d):
    im = face_(t, d, 0, -.9 if t < 1.6 else .2, bl(t, 1.0, 2.0), .22); im = (im * np.float32([.86, .97, 1.08])).clip(0, 255).astype(np.uint8); im = suns(im, t, 1010, 150, 84)
    for i, (x, a) in enumerate(((514, .1), (762, .5), (638, .8), (752, 1.2), (526, 1.5))):
        u = ((t + a) * .62) % 1; im = spr(im, drop(), x + 4 * math.sin(u * 9), 205 + 190 * u ** 1.6, .75, 0, min(1, 5 * u) * min(1, 6 * (1 - u)))
    y, x = F.YY, F.XX; im = cv2.remap(im, (x + 2.6 * np.sin(y / 17 + t * 7) * np.clip((420 - y) / 200, 0, 1) * (np.abs(x - 640) > 270)).astype(np.float32), y, cv2.INTER_LINEAR); return label(cam(im, 1.12 + .08 * t / d, 690, 330), t, "10 JUNE 1190", y=965, t0=.3, size=104)
def narrow(t, sq=0.):
    im = sway(I("P-RIVER1"), (440, 430, 190, 150), 5, t, 1.2, 60, .8); Q = [(800, 236, 50), (776, 282, 60), (846, 318, 74), (905, 350, 88), (952, 386, 104), (985, 430, 122), (978, 482, 144), (1015, 540, 168)]
    for j, (x, y, h) in enumerate(Q): (nm, i), p = WALKERS[(j * 5 + 2) % 6]; w = sq * 3 * math.sin(t * 11 + j * 1.7); im = stand(im, legs(nm, i, h, 2, True, .62, p) if nm == "SOL2" else scaled(nm, i, h), x + w, y - 3 * abs(math.sin(t * 5 + j)) * sq, 5 * sq * math.sin(t * 8 + j * 2.1), 1, .4)
    return im
def B030(t, d): u = ease(t / d); return cam(narrow(t, 1), 1.42 + .66 * u, 720 + 190 * u, 290 + 70 * u)
def B031(t, d):
    im = narrow(t, .8); im = cv2.GaussianBlur(im, (0, 0), 1.2); s = nf("B-BODY", 3, 470); f = max(0, math.sin(t * 13)); im = stand(im, s, 830, 588, .5 * osc(t, .7)); im = im if f < .5 else warp(im, [(885, 570, 38, 26, 0, -9)]); lk = -.9 if t % 1.5 < .8 else .9; return cam(im, 1.62, 860, 350)
def B032(t, d):
    im = (cv2.GaussianBlur(tent_(), (0, 0), 3) * .8).astype(np.uint8); X = (300, 640, 980); S_ = (("SOL3", 4, 440), ("TOWN2", 0, 430), ("TOWN1", 4, 450)); IC = ((sp("B-SWIM", 0), .60), (sp("B-SWIM", 2), .52), (sp("B-RIDE", 1), .55))
    for j, x in enumerate(X):
        n, i, h = S_[j]; b = abs(math.sin(t * (7 + j) + j * 2)); im = stand(im, scaled(n, i, h, j == 2), x, 715, 2.4 * math.sin(t * 5 + j * 2), 1 + .012 * b, .3); u = back(seg(t, .25 + .45 * j, .55 + .45 * j))
        if u > 0: im = spr(im, bubble(270, 170, j == 2), x + (30, 10, -30)[j], 175, .92 * u, 1.5 * math.sin(t * 4 + j)); im = spr(im, IC[j][0], x + (30, 10, -30)[j], 152, IC[j][1] * u, 1.5 * math.sin(t * 4 + j))
    return cam(im, 1.03, 640, 365)
def sepia(r, t, n):
    r = tintall(r, (.70, .93, 1.12), .50); X, Y = np.meshgrid(np.linspace(-1, 1, 1920), np.linspace(-1, 1, 1080)); v = np.clip(1.25 - .55 * np.maximum(np.abs(X), np.abs(Y)) ** 5, 0, 1)[..., None]; r = (r * v).astype(np.uint8); return label(r, t, f"VERSION {n}", x=400, y=140, t0=.05, size=88)
def v1(t, d):
    im = water(t, 30); T = d * .5; dip = 16 * back(seg(t, T - .2, T)) - 26 * back(seg(t, T + .22, T + .4)); s = turn(sp("B-SWIM", 0), 0, 1.28); im = spr(im, s, 690, 375 + dip * .6, 1, -dip * .35); im = spr(im, rock_(), 780, 560, 1.); return rings(splash(im, t - T, 535, 470, 7, 70), 535, 474, t, 3, 70) if t > T else im
@functools.lru_cache(None)
def rock_(): p = Pad(560, 220, 2); p.shape(bez([(16, 200), (60, 110), (150, 62), (280, 40), (420, 58), (520, 130), (548, 206), (280, 216)], 8), (98, 72, 84), 7, (16, 18), .5, 1.4, .16); p.line([(170, 90), (210, 130), (200, 170)], 4); p.line([(400, 80), (380, 130)], 4); return p.out()
def B033(t, d): return sepia(cam(v1(t, d), 1.30 + .1 * t / d, 640, 390), t, 1)
def v2(t, d): im = water(t, 44); x = 1080 - 640 * t / d; s = turn(sp("B-SWIM", 2), 0, 1.02); im = rings(im, x + 90, 416, t, 4, 150); im = spr(im, s, x, 318 + 9 * osc(t, 1.4), 1, 5 * osc(t, 1.4)); return rings(im, x - 100, 420, t, 3, 60)
def B034(t, d): return sepia(cam(v2(t, d), 1.22, 760 - 240 * t / d, 385), t, 2)
@functools.lru_cache(None)
def rider_():
    s = sp("B-RIDE", 1); h, w = s.shape[:2]; m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [np.int32([(.28 * w, 0), (.95 * w, 0), (.95 * w, .52 * h), (.70 * w, .545 * h), (.60 * w, .60 * h), (.555 * w, .80 * h), (.45 * w, .82 * h), (.44 * w, .52 * h), (.38 * w, .33 * h)])], 255); q = s.copy(); q[..., 3] = np.minimum(q[..., 3], m); return q
def v3(t, d):
    im = water(t, 40); T = d * .38; k = t - T; x = 1190 - 330 * ease(seg(t, 0, T))
    if k < 0: return trot(im, "B-RIDE", 0, 420, x, 610, t, 2.2, mir=True)
    im = stand(im, turn(nf("PROP-HORSE1", 4, 400, True), 0, 1), 900 + 60 * min(1, k), 620, 14 - 14 * ease(seg(k, .3, .8)) + 5 * osc(k, 3)); u = k / .75
    if u < 1: im = spr(im, rider_(), 800 - 430 * u, 330 - 330 * u + 440 * u * u, 1.05, 60 + 170 * u)
    im = splash(im, k - .75, 372, 440, 26, 330); im = crown(im, 400 + 40 * k, 452, 74, t) if k > 1.2 else im; return rings(im, 372, 446, t, 4, 170) if k > .8 else im
def B035(t, d): return sepia(cam(v3(t, d), 1.10, 640, 390), t, 3)
def B036(t, d):
    r = cam(water(t, 24, .55), 1.1); u = ease(seg(t, d * .35, d * .78)); f = [cv2.resize(sepia(cam(g(dd * .8, dd), 1.2, 640, 390), 9, i + 1), (560, 315), interpolation=cv2.INTER_AREA) for i, (g, dd) in enumerate(((v1, 2.9), (v2, 2.9), (v3, 2.9)))] if u < 1 else []
    for i, q in enumerate(f): q = cv2.copyMakeBorder(q, 9, 9, 9, 9, cv2.BORDER_CONSTANT, value=(60, 140, 196)); s = np.dstack([q[..., ::-1], np.full(q.shape[:2], 255, np.uint8)]); v = back(seg(t, .05 + .1 * i, .35 + .1 * i)); r = over(r, turn(s, (-3, 0, 3)[i] * (1 - u), 1 - .5 * u), 960 + 620 * (i - 1) * (1 - u), 470 - 900 * (1 - v) + 130 * u, 1 - seg(t, d * .70, d * .78))
    if t > d * .72: im = splash(np.zeros((720, 1280, 3), np.uint8), -1, 0, 0); r = r.copy(); [cv2.ellipse(r, (960, 620), (int(70 + 420 * ((t - d * .72) * .9 + j / 4)), int(18 + 100 * ((t - d * .72) * .9 + j / 4))), 0, 0, 360, (226, 246, 232), 5, cv2.LINE_AA) for j in range(4) if (t - d * .72) * .9 + j / 4 < 1.1]
    return r
def B037(t, d): im = water(t, 40); im = crown(im, 560 + 120 * t, 430, 150, t); im = duck(im, 880, 440, 120, t); return cam(im, 1.5, 720, 400)
def B038(t, d):
    u = ease(seg(t, d * .3, d * .8)); a = cam(flood(t), 1.25, 420, 480); b = cam(crown(water(t, 60), 800, 440, 90, t), 1.2, 700, 400); X, Y = np.meshgrid(np.arange(1920, dtype=np.float32), np.arange(1080, dtype=np.float32)); e = X - (-200 + 2400 * u + 60 * np.sin(Y / 70 + t * 5) ); m = np.clip(-e / 3 + .5, 0, 1)[..., None]; r = b * m + a * (1 - m)
    for k, (w, c) in enumerate(((80, (240, 250, 244)), (40, (150, 196, 130)))): g = np.exp(-((e + 20 + 34 * k) / w) ** 2)[..., None] * (0 < u < 1); r = r * (1 - g) + np.float32(c) * g
    return label(label(r.astype(np.uint8), t, "1147", x=420, y=170, t0=.1, size=120), t, "1190", x=1500, y=170, t0=d * .62, size=120)
def B039(t, d):
    im = water(t, 34); im = crown(im, 470 + 90 * t, 390, 84, t)
    for j, (n, i, x, h, m) in enumerate((("SOL3", 3, 150, 340, True), ("SOL2", 1, 330, 330, False), ("SOL3", 0, 1130, 270, False), ("SOL3", 3, 930, 350, False))): im = stand(im, scaled(n, i, h, m), x, 690 + 6 * (j % 2), 2 * math.sin(t * .9 + j), 1 - .012 * (1 + osc(t, .5, j)), .5)
    return cam(im, 1.05 + .06 * t / d, 640, 420)
def B040(t, d):
    im = sal(tent(t), 3, t, 720, 760, 570); im = spr(im, boxf(0), 330, 600, 1.)
    for j in range(3): T = .3 + .55 * j; u = seg(t, T, T + .45); x, y = 560 - 230 * u, 560 - 60 * u - 330 * math.sin(math.pi * u); im = stand(im, scaled("SOL1", (0, 1, 3)[j], 130), 470 + 60 * j, 690, 0) if u <= 0 else spr(im, scaled("SOL1", (0, 1, 3)[j], 130), x, y, 1, 300 * u) if u < 1 else im
    im = spr(im, boxf(1), 330, 600, 1.); u = seg(t, d * .30, d); x = -90 + 1500 * u; f = np.ascontiguousarray(sp("PROP-CART", 2)[:, ::-1]); im = warp(im, []) if 0 else im; f = cv2.resize(f, None, fx=.95 + .05 * math.sin(t * 16), fy=1); im = spr(im, f, x, 190 + 24 * osc(t, .9), 1.05, 7 * osc(t, 2.4)); return cam(im, 1.04, 640, 380)
@functools.lru_cache(None)
def boxf(fr_):
    p = Pad(300, 230, 2)
    if fr_ == 0: p.shape([(24, 60), (276, 60), (276, 110), (24, 110)], (70, 38, 30), 6, (3, 3))
    else: p.shape([(14, 84), (286, 84), (276, 216), (24, 216)], (158, 100, 56), 7, (9, 10), .65, 1.25, .1); p.shape([(8, 72), (292, 72), (292, 98), (8, 98)], (192, 130, 72), 6, (4, 6))
    return p.out()

# ================================================================ a bag of father
def B041(t, d):
    im = (I("P-ROADS") * np.float32([.92, .78, .82])).astype(np.uint8); im = stand(im, scaled("SOL3", 0, 330), 620, 650, 1.2 * osc(t, .5), 1 - .018 * abs(math.sin(t * 4)), .5); im = walk(im, "SOL2", 1, 330, 900 + 60 * t, 660, t, 1.1); x = 330 + 40 * t; im = walk(im, "SOL2", 1, 290, x, 610, t + .4, 1.1)
    for x0, y0 in ((660, 500), (930 + 60 * t, 400)): u = (t * 1.1 + x0 * .0031) % 1; im = spr(im, drop(), x0, y0 + 90 * u * u, .6, 0, min(1, 5 * u) * (1 - u))
    return road(im, t, 1.36 + .06 * t / d)
def B042(t, d):
    im = I("P-HARBOUR"); u = t / d; dx, dy = 190 * ease(u), -10 * ease(u); b = 4 * osc(t, .5)
    for j in range(9):
        x = 200 + 100 * j + 95 * t; up = seg(x, 760, 900); y = 640 - 170 * up; h = int(210 - 90 * up)
        if x < 905: (n, i), p = WALKERS[(j * 3 + 1) % 6]; im = (walk(im, n, i, h, x, y, t + j * .3, 1.9, part=p) if n == "SOL2" else stand(im, scaled(n, i, h), x, y - 4 * abs(math.sin(t * 6 + j)), 2 * math.sin(t * 6 + j)))
    return label(cam(im, 1.14, 690, 390), t, "HOME", x=1560, y=170, t0=.3, size=100)
def boy(im, i, h, x, y, t, r=0., mir=False, sh=.45): return stand(im, scaled("B-SON", i, h, mir), x, y, r + 1. * osc(t, .7), 1 + .006 * osc(t, 1.2), sh)
def B043(t, d):
    im = fires(I("P-CITY"), t, [(290, 345, 26, 34), (1035, 350, 34, 40)], 1.6); T = d * .4; u = seg(t, T - .35, T)
    for j, x in enumerate((170, 330, 950, 1110)): im = stand(im, scaled("SOL1", j, 330, x > 640), x, 700, 6 * (t > T) * math.sin(min(1, (t - T) * 3) * 3.14))
    if u < 1: im = boy(im, 5, 480, 640, 706, t); im = spr(im, sp("PROP-CART", 5), 640, 250 - 420 * (1 - u ** 2), .75, 8 * (1 - u)) if u > 0 else im
    else: im = boy(im, 1, 500, 640, 706, t, 3 * math.exp(-(t - T) * 5) * math.sin((t - T) * 30))
    return name_(cam(im, 1.06, 640, 390), t, "FREDERICK", "His son. Yes, also Frederick.", d - .3)
def B044(t, d):
    im = tent(t, .74); im = spr(im, bier(), 830, 560, .92); im = boy(im, 2, 400, 350, 712, t, 2 + 2 * ease(seg(t, .3, .9))); return cam(im, 1.05 + .10 * ease(t / d), 620, 430)
def B045(t, d):
    C = mc(1.9 + .3 * ease(t / d), 34.6, 34.6); r = mapv(C); u = ease(seg(t, .1, d * .8)); r, e = route(r, C, ("SA", "T", "AN", "TY", "J"), u); r = pin(r, C, "J", "JERUSALEM", 1., 58, (150, 36, 44)); return over(r, turn(crown_s(), 7 * osc(t, 1.4), 1.), e[0], e[1] - 46 - 10 * abs(math.sin(t * 7)))
@functools.lru_cache(None)
def crown_s(): return turn(sp("PROP-CART", 5), 0, .55)
def B046(t, d):
    im = (soft("P-ROADS", 2, .9)); im = boy(im, 5, 470, 560, 650, t, 3 * ease(seg(t, d * .4, d * .6))); T = d * .50; q = back(seg(t, T, T + .3)); im = spr(im, bubble(250, 180), 850, 300, .95 * q) if q > 0 else im; im = spr(im, sp("PROP-CART", 6), 850, 282, .62 * q, 2 * math.sin(t * 9)) if q > 0 else im; im = spr(im, sparkle("?"), 850, 282, .8 * q, 5 * osc(t, 1)) if q > 0 else im; return road(im, t, 1.36 + .12 * ease(t / d))
def B047(t, d):
    im = I("P-ROADS"); im = suns(im, t, 420, 235, 62); im = spr(im, snail(), 560 + 34 * t, 540, 1.1, 2 * osc(t, 1.2)); y, x = F.YY, F.XX; im = cv2.remap(im, (x + 3 * np.sin(y / 13 + t * 8) * np.exp(-((y - 330) / 70) ** 2)).astype(np.float32), y, cv2.INTER_LINEAR); r = road(im, t, 1.40); return label(flies(r, t, 3, (900, 560, 560, 200), .5), t, "JUNE. IN THE SUN.", x=1330, y=180, t0=.2, size=96)
def B048(t, d):
    im = fires(I("P-KITCHEN"), t, [(632, 330, 60, 90)], 1.); im = boy(im, 5, 520, 420, 712, t, 2 * osc(t, 1)); im = stand(im, scaled("TOWN1", 0, 540, True), 860, 712, 2 * osc(t, 1, 1), 1); [None for _ in ()]
    for x, y, a in ((430, 118, .2), (850, 100, .5)): k = back(seg(t, a, a + .25)); im = spr(im, sparkle("?"), x, y + 4 * osc(t, 1, a), k, 8 * osc(t, .8, a)) if k > 0 else im
    return cam(im, 1.05 + .06 * t / d, 640, 390)
def B049(t, d):
    r = cam(soft("P-ROADS", 9, .62), 1.5, 640, 420); r = light(r, 960, 500, 760, (90, 190, 255), .25)
    for s, x, a, tt in ((icecube(), 560, .05, .62), (loco(), 1350, d * .5, d * .5 + .55)):
        k = back(seg(t, a, a + .3)); r = over(r, turn(s, 2.5 * osc(t, .8, x), 1.25 * k), x, 500) if k > .03 else r; q = seg(t, tt, tt + .16); r = over(r, turn(cross_(), 0, 1.7 - .55 * q), x, 500, min(1, q * 2)) if q > 0 else r
    return r
def B050(t, d): C = mc(2.4 - .9 * ease(seg(t, .1, d * .8)), 34.6, 35.2 - .6 * ease(t / d)); r = mapv(C); u = ease(seg(t, .3, d * .85)); r, e = route(r, C, ("SA", "T", "AN", "TY", "J"), u); r = pin(r, C, "SA", "HERE", 1., 58); return pin(r, C, "J", "JERUSALEM", seg(t, d * .6, d * .75), 58, (150, 36, 44))
def camp(k=.92): return (cv2.resize(I("B-CLOSE")[:, :400], (640, 720)) * k).astype(np.uint8)
@functools.lru_cache(None)
def camp_():
    c = I("P-ROADS"); return cv2.GaussianBlur(cv2.warpAffine(c, np.float32([[1.5, 0, -320], [0, 1.5, -240]]), (1280, 720)), (0, 0), 1.2)
def B051(t, d):
    im = camp_(); T = d * .3; u = seg(t, T - .28, T); k = math.exp(-max(0, t - T) * 9) * (t >= T); im = stand(im, turn(vbar(), 0, 1.06), 640, 700 - 640 * (1 - u ** 2), 0, 1 - .16 * k); im = puffs(im, t - T, 640, 690, 12, 24, 130, (150, 170, 196)); im = stand(im, scaled("SOL2", 2, 440), 250, 706, 4 * ease(seg(t, T, T + .3)) * -1); im = stand(im, scaled("SOL2", 2, 440, True), 1030, 706, 4 * ease(seg(t, T, T + .3))); s = shake(t, T, 10); return cam(im, 1.06, 640 + s[0], 385 + s[1])
def shelf(t):
    im = soft("P-KITCHEN", 4, .72); im = light(im, 640, 340, 420, (90, 190, 255), .22); return P.draw(im, (0, 560, 1280, 640), lambda dd, q: (dd.polygon(q([(-20, 574), (1300, 574), (1300, 622), (-20, 622)]), fill=(126, 80, 50)), dd.line(q([(-20, 574), (1300, 574)]), fill=INK, width=int(6 * dd.S)), dd.line(q([(-20, 622), (1300, 622)]), fill=INK, width=int(6 * dd.S)), dd.line(q([(-20, 598), (1300, 598)]), fill=(98, 60, 42), width=int(3 * dd.S))), 2)
def B052(t, d):
    im = shelf(t)
    for j, x in enumerate((230, 505, 780, 1055)): u = back(seg(t, .1 + .28 * j, .42 + .28 * j)); im = spr(im, jar(), x, 452 - 560 * (1 - min(1, u)), .72, 2 * math.exp(-max(0, t - .42 - .28 * j) * 4) * math.sin(t * 20)) if u > 0 else im
    return cam(im, 1.04 + .05 * t / d, 640, 390)
def yard(im_=None): return light(cam(P.draw(np.zeros((720, 1280, 3), np.uint8) + np.uint8([70, 60, 128]), (0, 0, 1280, 720), lambda dd, q: [dd.polygon(q(ell(x, y, a, b, r)), fill=c) for x, y, a, b, r, c in ((200, 160, 240, 120, 20, (146, 72, 74)), (1050, 130, 260, 130, -15, (140, 66, 76)), (640, 660, 560, 160, 0, (150, 80, 72)), (120, 560, 160, 120, 0, (118, 54, 66)), (1180, 560, 170, 130, 0, (120, 56, 66)))], 1), 1.0), 960, 480, 700, (120, 170, 235), .3)
@functools.lru_cache(None)
def yard_(): return cv2.GaussianBlur(yard(), (0, 0), 5)
def B053(t, d):
    r = yard_().copy()
    for j in (0, 1, 2, 4, 5, 6): x = 250 + 240 * j; u = back(seg(t, .05 + .09 * j, .35 + .09 * j)); m = int(t * 5 + j) % 2; r = over(r, turn(germ(j, m), 5 * osc(t, 1.3, j), (1.45, 1.75)[j % 2] * max(.05, u)), x, (430, 700)[j % 2] + 14 * osc(t, 1.1, j))
    b = sp("PROP-SKULL", 1); return over(r, turn(b, 20 + 3 * osc(t, 2), 1.9), 960, 950)
def B054(t, d):
    r = yard_().copy(); T = d * .30; k = seg(t, T, d * .95)
    for j in range(6): x = 420 + 250 * j + 1500 * ease(max(0, k - .05 * (5 - j))) * (t > T); r = over(r, turn(germ(j, 1 if t > T else 0), 12 * math.sin(t * 16 + j) * (t > T), 1.5), x, (400, 700)[j % 2] - 34 * abs(math.sin(t * 11 + j)) * (t > T))
    if t > T - .1:
        X = -420 + 1900 * ease(seg(t, T - .1, d * .95)); q = r.copy(); Y = np.arange(0, 1090, 30); W_ = X + 300 + 46 * np.sin(Y / 95 + t * 9); cv2.fillPoly(q, [np.int32([(-10, -10)] + [(w, y) for w, y in zip(W_, Y)] + [(-10, 1090)])], (92, 176, 206)); r = cv2.addWeighted(q, .72, r, .28, 0); pts = np.int32([(w, y) for w, y in zip(W_, Y)]); cv2.polylines(r, [pts], False, (14, 8, 20), 16, cv2.LINE_AA); cv2.polylines(r, [pts - (13, 0)], False, (226, 246, 250), 10, cv2.LINE_AA)
    return label(r, t, "VINEGAR = SOUR", y=985, t0=.1, size=100)
def B055(t, d): im = shelf(t); T = d * .5; q = back(seg(t, T, T + .3)); j = jar(t > T); im = spr(im, j, 640, 372, 1.02 + .05 * math.sin(math.pi * seg(t, T, T + .3)), 1.5 * osc(t, .9)); im = sparks(im, t, 640, 250, 10, 300, 200) if 0 else im; return label(cam(im, 1.05 + .08 * ease(t / d), 640, 380), t, "WORKS", x=1500, y=420, t0=.35, size=104)
def B056(t, d):
    T = d * .52; k = min(1, max(0, t - .3)); sh = 3.2 * math.sin(t * 46) * k; im = camp_(); im = spr(im, stink_(), 640 + 20 * osc(t, .7), 200 - 20 * osc(t, .5), 1.2, 6 * osc(t, .6), .55 * k); im = stand(im, turn(vbar(), 0, 1.06), 640 + sh, 700, sh * .5); a = 1 if t > T else 0; m = 60 * ease(seg(t, T, T + .35)); im = stand(im, scaled("SOL2", 2, 440), 270 - m, 706, -5 * a); im = stand(im, scaled("SOL2", 2, 440, True), 1010 + m, 706, 5 * a)
    r = cam(im, 1.06, 640, 385); r = flies(r, t, 6, (960, 260, 760, 300), .5); return label(r, t, "IN A PICKLE", y=965, t0=T + .5, size=110)
@functools.lru_cache(None)
def stink_():
    p = Pad(420, 420, 2); [p.line(bez([(x, 400), (x - 40, 300), (x + 40, 200), (x - 20, 90), (x + 20, 20)], 10, False) if 0 else [(x + 26 * math.sin(y / 40.), y) for y in range(30, 400, 12)], 16, (150, 190, 70)) for x in (90, 210, 330)]; s = p.out(); s[..., 3] = cv2.GaussianBlur(s[..., 3], (0, 0), 5); return s
@functools.lru_cache(None)
def cart_(h): c = scaled("PROP-CART", 0, h, True).copy(); q = c[..., :3].astype(int); c[(q.min(2) > 205) & (q.max(2) - q.min(2) < 26)] = 0; return c
def cart(im, x, y, t, h=250, load=None):
    c = cart_(h); im = spr(im, load[0], x + load[1], y - h * .60 - load[0].shape[0] * load[2] / 2 + 20 + 3 * osc(t, 3), load[2], 1.5 * osc(t, 3)) if load else im; return stand(im, c, x, y, 1.2 * osc(t, 3))
def B057(t, d):
    im = I("P-CHURCH"); x = -160 + 560 * ease(seg(t, 0, d * .7)); m = t < d * .7; im = walk(im, "SOL2", 0, 360, x + 330, 690, t if m else 0, 1.8, part=ROPE); im = cart(im, x, 696, t if m else 0, 230, (vbar(), 20, .50)); return label(cam(im, 1.05, 640, 385), t, "ANTIOCH", y=170, t0=.3, size=110)
def B058(t, d):
    im = soft("P-CHURCH", 3, .55); im = (im * np.float32([1.05, .92, .95])).clip(0, 255).astype(np.uint8); im = spr(im, door(), 640, 400, 1.02)
    for j in range(5): u = (t * .5 + j / 5) % 1; im = spr(im, blob(48, (206, 206, 214)), 640 + (j - 2) * 62 + 30 * math.sin(t + j), 120 - 90 * u, .5 + 1.1 * u, 0, .55 * (1 - u))
    b = back(seg(t, .45, .8)); im = spr(im, sign(("DO NOT", "ENTER"), 300, 176), 640, 330 - 300 * (1 - b), .95, 3 * math.exp(-max(0, t - .8) * 2.5) * math.sin(t * 9)) if b > 0 else im; im = boy(im, 5, 420, 250, 712, t); im = spr(im, bone_(0), 0, 0, .01) if 0 else im; return cam(im, 1.06 + .05 * t / d, 620, 390)
def bone_(i): return sp("PROP-SKULL", 1)
def B059(t, d):
    im = fires(I("P-KITCHEN"), t, [(632, 330, 60, 90)], 1.); im = stand(im, scaled("TOWN1", 0, 560), 330, 716, 1.2 * osc(t, .8)); u = 2 * ease(seg(t, d * .30, d * .52)); im = spr(im, book(round(u * 12) / 12), 820, 470, 1.05, 2 * math.exp(-max(0, t - d * .52) * 6) * math.sin(t * 40) * (t > d * .52)); im = puffs(im, t - d * .52, 900, 400, 9, 14, 70, (190, 200, 214)); return cam(im, 1.05 + .08 * t / d, 640, 400)
def B060(t, d):
    im = (I("P-NAVE") * 1.12).clip(0, 255).astype(np.uint8); u = ease(seg(t, .1, d * .7)); im = shadow(im, 640, 522 + 38 * u, 230, 15, .75); im = spr(im, bier(), 640, 470 + 40 * u, .62 - .06 * u); im = stand(im, who("bishop", 420), 300, 700, 2 * osc(t, .5)); im = boy(im, 2, 300, 960, 700, t, 2, True); return cam(im, 1.05 + .06 * t / d, 640, 400)
def three(t, u, z=2.5, lab=True):
    C = mc(z, 35.9, 35.3); r = mapv(C)
    for k, nm, q in (("TY", "TYRE", u[2]), ("AN", "ANTIOCH", u[0]), ("T", "TARSUS", u[1])):
        if q > 0:
            x, y = pr(C, *LL[k]); v = max(.05, back(q)); X, Y = x + OFF[k][0], y + OFF[k][1]; r = r.copy(); [cv2.line(r, (int(x), int(y)), (int(x + (X - x) * v), int(y + (Y - y) * v)), c, w, cv2.LINE_AA) for c, w in (((14, 8, 20), 13), ((206, 196, 190), 6))]; cv2.circle(r, (int(x), int(y)), 11, (14, 8, 20), -1, cv2.LINE_AA); cv2.circle(r, (int(x), int(y)), 7, (60, 60, 220), -1, cv2.LINE_AA); r = over(r, turn(tag(nm), 0, v), X, Y)
    return r, C
OFF = dict(TY=(230, 20), AN=(270, 10), T=(-250, -60))
@functools.lru_cache(None)
def tag(nm): return pin_(nm, 66, (84, 20, 48))[:102]
def B061(t, d): r, C = three(t, (1, seg(t, .35, .6), 0), 2.5 + .5 * ease(t / d)); x, y = pr(C, *LL["T"]); r = over(r, turn(heart(), 0, 1.0 + .10 * abs(math.sin(t * 6))), x + OFF['T'][0], y + OFF['T'][1] - 135) if t > .7 else r; return r
@functools.lru_cache(None)
def heart():
    p = Pad(190, 180, 2); Q = [(95 + 5.0 * 16 * math.sin(a) ** 3, 82 - 5.0 * (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a))) for a in np.linspace(0, 6.283, 50)[:-1]]; p.shape(Q, (206, 36, 60), 6, (8, 9)); p.flat(ell(58, 54, 15, 10, -35), (250, 170, 180)); return p.out()
def sack(im, x, y, k, t, cr=1.): im = shadow(im, x, y + 92 * k, 90 * k, 16 * k, .5); im = spr(im, sp("PROP-CART", 3), x, y, k, 1.5 * osc(t, .9)); return spr(im, sp("PROP-CART", 5), x + 4 * k, y - 112 * k - 300 * (1 - cr), .52 * k, 5 * osc(t, .9)) if cr > 0 else im
def B062(t, d): im = I("P-CHURCH"); u = back(seg(t, .25, .55)); im = sack(im, 640, 470, 1.9, t, u) if u > 0 else sack(im, 640, 470, 1.9, t, 0); return cam(im, 1.12 + .06 * t / d, 640, 420)
def B063(t, d):
    r, C = three(t, (1, 1, seg(t, 0, .2)), 2.35)
    for j, (k, a) in enumerate((("AN", .25), ("T", .6), ("TY", .95))):
        u = back(seg(t, a, a + .25)); x, y = pr(C, *LL[k]); r = over(r, turn(crown_s(), 5 * osc(t, 1, j), max(.05, u)), x + OFF[k][0], y + OFF[k][1] - 96) if u > 0 else r
    return label(r, t, "NOW IN 3 PLACES", x=640, y=950, t0=d * .45, size=104)
def B064(t, d): im = column(I("P-ROADS"), t, 545, 170, 60, 130, 3); x = 330 + 480 * t / d; im = walk(im, "B-SON", 3, 440, x, 655, t, 1.7, lean=3); im = spr(im, sp("PROP-CART", 5), x - 6, 655 - 440 * .93 - 8 * abs(math.sin(t * 5.3)), .42, 8 * osc(t, 1.7)); return road(im, t)
@functools.lru_cache(None)
def bed4(): s = scaled("B-SON", 4, 400).copy(); s = s[:int(s.shape[0] * .90)]; h = s.shape[0]; q = s[..., :3].astype(int); g = (q.min(2) > 140) & (q[..., 0] <= q[..., 2] + 8) & (np.arange(h)[:, None] > h * .87); s[cv2.dilate(g.astype(np.uint8), np.ones((3, 3))) > 0] = 0; return s
def B065(t, d): im = tent(t, .66); im = (im * np.float32([1.1, .98, .88])).clip(0, 255).astype(np.uint8); s = bed4(); im = stand(im, s, 640, 690, 0, 1 - .010 * (1 + osc(t, .6)), .5); im = stand(im, scaled("SOL3", 3, 430), 190, 712, 1.5 * osc(t, .5)); return cam(im, 1.04 + .10 * ease(t / d), 600, 430)
def B066(t, d):
    C = mc(3.0 + .8 * ease(t / d), 35.4, 33.4); r = mapv(C); u = ease(seg(t, .1, d * .55)); r, e = route(r, C, ("AN", "TY"), u); r = pin(r, C, "TY", "TYRE", seg(t, d * .45, d * .58), 60); r = pin(r, C, "J", "JERUSALEM", 1., 60, (150, 36, 44)); g = 7 * math.sin(t * 30) * (t > d * .6) * math.exp(-(t - d * .6) * 5); return over(r, turn(sp("PROP-CART", 3), 4 * osc(t, 1.4) + g, .62), e[0] - 90, e[1] - 60 - 8 * abs(math.sin(t * 7)) * (u < 1))
def B067(t, d):
    im = I("B-SHELF"); im = light(im, 640, 300, 330, (90, 180, 240), .5); u = ease(seg(t, 0, .7)); y = 326 - 90 * (1 - u); im = shadow(im, 640, 408, 74, 12, .7); im = spr(im, sp("PROP-CART", 3), 640, y, .80, 2 * osc(t, .4)); im = dust(im, t); w = ease(seg(t, .7, d * .8)); im = stand(im, scaled("B-SON", 3, 1), 0, 0) if 0 else im; return label(cam(im, 1.75 - .5 * w, 640, 330 + 20 * w), t, "TYRE", y=965, t0=.3, size=110)
def dust(im, t, n=26, seed=4):
    g = np.random.default_rng(seed); o = im.copy()
    for i in range(n): x = (g.uniform(0, 1280) + 14 * t * g.uniform(-1, 1)) % 1280; y = (g.uniform(0, 720) + 12 * t) % 720; cv2.circle(o, (int(x), int(y)), 2, (150, 190, 214), -1, cv2.LINE_AA)
    return cv2.addWeighted(o, .6, im, .4, 0)
def B068(t, d):
    im = (I("P-CITY")[:, ::-1] * np.float32([.8, .82, 1.0])).astype(np.uint8); T = d * .5; u = seg(t, T, d); s = 5 * math.sin(t * 50) * (t > T - .4) * (1 - .6 * u)
    if u > 0:                                                              # the big tower leans and sinks behind the wall
        im = fall(im, u, s)
        for j in range(9): im = puffs(im, (t - T - .07 * j) if t - T - .07 * j < .9 else .9 * ((t * 1.1 + j * .3) % 1), 180 + 115 * j, 330 - 10 * (j % 3), 7, 24, 120, (96, 128, 176), a=.85, seed=j)
    if u > 0: b = cv2.GaussianBlur(im, (0, 0), 90, sigmaY=4); w = np.clip((190 * ease(u) - F.YY) / 40, 0, 1)[..., None]; im = (im * (1 - w) + b * w).astype(np.uint8)
    im = fires(im, t, [(990, 345, 40, 60), (760, 300, 50, 80), (465, 350, 40, 60), (245, 350, 50, 70)], 1.8); im = sparks(im, t, 640, 400, 26, 600, 380); return label(cam(im, 1.18 + .06 * t / d, 640 + s, 320 + s * .5), t, "1291", y=950, t0=.25, size=120)
@functools.lru_cache(None)
def cityparts():
    m = pmask([(262, 330), (262, 90), (330, 0), (440, 60), (440, 200), (640, 200), (720, 96), (840, 96), (1000, 40), (1060, 180), (1240, 160), (1240, 330)], blur=2); return m
def fall(im, u, s):
    k = ease(u); y, x = F.YY, F.XX; low = 330.; src = np.where(y < low, low - (low - y) / max(.30, 1 - .62 * k), y).astype(np.float32); m = ((x > 200) & (x < 1250)).astype(np.float32); m = cv2.GaussianBlur(m, (0, 0), 30); w = m * np.clip((330 - y) / 40, 0, 1); my = (y * (1 - w) + src * w).astype(np.float32); mx = (x + 26 * k * np.sin(x / 60.) * w).astype(np.float32); return cv2.remap(im, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
def B069(t, d):
    im = I("P-HARBOUR"); 
    for j, (i, h) in enumerate(((0, 430), (2, 400), (3, 410), (1, 390))): x = -130 - 190 * j + 420 * t; x = min(x, 960 - 205 * j); m = x < 960 - 205 * j; im = stand(im, legs("EXPED", i, h, int(t * 24 + j * 5) % 12 if m else 0, False, .66, None), x, 690 + 6 * (j % 2), 2.2 * math.sin(t * 7 + j) * m)
    return label(cam(im, 1.10, 640, 400), t, "THE 1870s", y=165, t0=.3, size=120)
def B070(t, d):
    im = I("B-SHELF"); a, b = d * .33, d * .62
    if t < a:
        k = max(0, math.sin(t * 9)); im = stand(im, scaled("EXPED", 3, 470), 560, 700, 7 * k, 1 - .02 * k); im = spr(im, mound_(), 420, 660, 1.); [None for _ in ()]
        for j in range(3): u = (t * 1.45 + j / 3) % 1; im = spr(im, blob(12, (60, 84, 120)), 440 - 190 * u, 610 - 330 * u + 380 * u * u, 1 - .3 * u)
        return cam(im, 1.12, 560, 420)
    if t < b: s = seg(t, a, a + .4); im = stand(im, scaled("EXPED", 1, 470), 940, 704, 3 * osc(t, 1.4)); q = turn(sp("PROP-SKULL", 7), -45, 2.2); im = spr(im, q, 560 + 20 * osc(t, 1.2), 392 - 200 * (1 - s), 1.0); return cam(im, 1.14, 700, 410)
    u = ease(seg(t, b, d)); im = walk(im, "EXPED", 4, 600, 330 + 560 * u, 712, t, 1.9, hip=.80, lean=3 * osc(t, 2)); g = np.random.default_rng(2)
    for j in range(5): v = (t * .7 + j / 5) % 1; im = spr(im, paper_(), 300 + 560 * u - 60 - 90 * v + 40 * math.sin(6 * v + j), 180 + 470 * v, .8, 200 * v + 70 * j)
    return cam(im, 1.05, 640, 380)
@functools.lru_cache(None)
def mound_(): p = Pad(340, 130, 2); p.shape(bez([(10, 122), (60, 60), (150, 16), (250, 50), (330, 122)], 8), (112, 78, 58), 6, (10, 12), .6, 1.3, .2); return p.out()
@functools.lru_cache(None)
def paper_(): p = Pad(74, 90, 2); p.shape([(8, 8), (64, 12), (62, 82), (6, 78)], (244, 232, 202), 4, (3, 4)); [p.line([(18, 26 + 13 * i), (52, 28 + 13 * i)], 2.4, (130, 104, 90)) for i in range(4)]; return p.out()
def B071(t, d):
    im = (I("B-SHELF") * .72).astype(np.uint8); x = 640 + 200 * (1 - ease(seg(t, .1, .9))); im = light(im, x, 300, 260, (110, 200, 255), .52); im = spr(im, moth(int(t * 16) % 2), 690 + 60 * math.sin(t * 3.1), 300 + 34 * math.sin(t * 4.7), .8, 20 * math.sin(t * 3)); im = stand(im, scaled("EXPED", 0, 470), 300, 712, 2 * osc(t, .7)); im = stand(im, scaled("EXPED", 1, 440), 1010, 712, 2 * osc(t, .7, 1)); return cam(im, 1.10 + .30 * ease(seg(t, d * .3, d)), 650, 370)
@functools.lru_cache(None)
def moth(o): p = Pad(110, 90, 2); [p.shape([(55, 46), (55 + s * (44 if o else 22), 16), (55 + s * (48 if o else 26), 46), (55 + s * 26, 62)], (206, 186, 150), 4, (3, 4)) for s in (-1, 1)]; p.shape(ell(55, 48, 7, 20), (120, 92, 76), 4); return p.out()
def mount(t):
    im = I("P-MOUNTAIN"); im = warp(im, [(470, 170, 130, 60, 14 * osc(t, .18), 0), (820, 210, 170, 50, -16 * osc(t, .16), 0)])
    for j in range(4): a = t * .7 + j * 1.6; x, y = 640 + (250 + 40 * j) * math.cos(a), 170 + 60 * math.sin(a) + 14 * j; s = sp("PROP-HORSE2", 5); im = spr(im, raven(int(t * 7 + j) % 2), x, y, .55 + .1 * (math.sin(a) > 0), 8 * math.sin(a), 1)
    return im
@functools.lru_cache(None)
def raven(o): p = Pad(130, 90, 2); p.flat(bez([(20, 52), (52, 40), (96, 44), (120, 54), (92, 60), (50, 62)], 6), (22, 14, 26)); [p.flat(bez([(56, 46), (56 + s * 6 - 16, 10 if o else 76), (56 - 34 + 40 * (s > 0), 4 if o else 84), (84, 48)], 6), (22, 14, 26)) for s in (-1, 1)]; return p.out()
def B072(t, d): return cam(mount(t), 1.04 + .10 * ease(t / d), 640, 340)
def B073(t, d): u = ease(seg(t, .1, d * .55)); r = cam(mount(t + 2.7), 1.14 + 5.5 * u * u, 645, 330 + 80 * u); k = seg(t, d * .46, d * .58); return r if k <= 0 else (r * (1 - k) + cam(sleep(t), 1.7 - .55 * ease(seg(t, d * .46, d)), 640, 300) * k).astype(np.uint8)
def sleep(t, g=0.):
    im = fires(I("B-SLEEP"), t, [(190, 84, 24, 60), (1084, 84, 24, 60)], 1.4); b = osc(t, .32); im = warp(im, [(640, 240, 180, 130, 0, 5 * b), (640, 470, 220, 90, 0, 4 * b), (300, 660, 160, 60, 10 * osc(t, .4) - 40 * g, 4 * osc(t, .5)), (980, 660, 160, 60, -10 * osc(t, .4) + 40 * g, 4 * osc(t, .5, 1))])
    for j in range(3): u = (t * .42 + j / 3) % 1; im = spr(im, zed(), 730 + 90 * u + 14 * math.sin(6 * u), 170 - 130 * u, .5 + .6 * u, -12, min(1, 4 * u) * (1 - u))
    return im
@functools.lru_cache(None)
def zed(): p = Pad(90, 100, 2); p.text(45, 52, "Z", 92, (240, 230, 250), BB, ink=5); return p.out()
def B074(t, d): return cam(sleep(t + 3, ease(t / d)), 1.35 - .30 * ease(t / d), 640, 250 + 170 * ease(t / d))
def B075(t, d):
    im = sleep(t + 6, 1.); T = d * .55; n = 1 + int(799 * ease(seg(t, .1, d * .34))); x = 1120 - 210 * ease(seg(t, d * .30, d * .46)); c = math.sin(t * 14) if d * .46 < t < T + .5 else 0; dr = ease(seg(t, T + .6, T + 1.1)); im = stand(im, scaled("TOWN1", 0, 330, True), x + 110, 712, 4 * dr); im = spr(im, sciss(1 if c > 0 else 0), x - 60, 560 + 90 * dr, .8, 30 * dr); im = warp(im, []) if 0 else im
    for j in range(4): u = (t * 1.3 + j / 4) % 1; im = spr(im, tuft(), x - 110 + 40 * j - 60 * u, 560 + 130 * u, .7, 200 * u, 1 - u) if d * .46 < t < T + .5 else im
    r = cam(im, 1.10 + .12 * ease(seg(t, d * .3, d * .5)), 640 + 90 * ease(seg(t, d * .3, d * .5)), 400); return label(r, t, f"{n} YEARS", x=360, y=150, t0=.05, t1=d * .62, size=110)
@functools.lru_cache(None)
def sciss(o):
    p = Pad(200, 160, 2); a = 20 if o else 5
    for s in (-1, 1): q = rot([(16, 80), (118, 72), (118, 88)], s * a, (110, 80)); p.shape(q, (196, 204, 216), 4, (2, 3)); e = rot([(158, 80 - s * 20)], s * a * .6, (110, 80))[0]; p.shape(ell(e[0], e[1], 26, 19), (176, 42, 50), 4, (4, 4)); p.shape(ell(e[0], e[1], 13, 8), (40, 22, 40), 3)
    p.shape(ell(110, 80, 7, 7), (222, 168, 62), 3); return p.out()
@functools.lru_cache(None)
def tuft(): p = Pad(70, 50, 2); p.shape(bez([(6, 26), (30, 8), (62, 14), (44, 26), (60, 42), (28, 40)], 6), (232, 92, 24), 4, (3, 4)); return p.out()
# ================================================================ his cards and the first duel
def B076(t, d): u = back(seg(t, 0, .4)); r = light(table(t), 520, 540, 620, (90, 180, 255), .36); r = over(r, turn(lcard("B"), 5 * (1 - u) + .8 * osc(t, .5), 1.52), 520, 560 - 700 * (1 - u)); return deal(r, t)
def deal(r, t):
    for i, x in enumerate((1090, 1380, 1670)): v = ease(seg(t, .35 + .16 * i, .62 + .16 * i)); r = over(r, turn(score("back"), (1 - v) * 40 + (-3, 1, 3)[i], .95), x + 700 * (1 - v), 520) if v > 0 else r
    return r
def B077(t, d): return one(t, d, "silly", 7, cam(barrel(1.2 + t, 5.), 1.0, 640, 360)[60:960, 226:1693], 1)
def B078(t, d): return one(t, d, "slow", 1, cam(v3(1.1 + t * .8, 2.9), 1.0, 640, 360)[60:960, 226:1693], 0)
def B079(t, d):
    im = I("P-RIVER1"); im = flow(im, rmask(), t, -150, 60, 80); im = spr(im, snail(), 930 + 20 * t, 430, .85, 2 * osc(t, 1.2)); x = 760 - 560 * t / d; im = crown(im, x, 455 + 20 * math.sin(t * 5), 92, t); return cam(im, 1.5, 720, 300)
@functools.lru_cache(None)
def rmask(): return pmask([(300, 290), (520, 330), (640, 420), (690, 480), (560, 545), (300, 545), (0, 545), (0, 480), (240, 460), (330, 400), (240, 330)], blur=14)
def duel(t, u8=1., u11=1., g=0.):
    r = light(table(t), 960, 540, 760, (90, 180, 255), .26); r = over(r, turn(ruler_card(), -1.5 + .5 * osc(t, .4), .92), 330, 440); return over(r, turn(lcard("B"), 1.5 + .5 * osc(t, .4, 1), .92), 1590, 440)
def totals(r, t, a=1., b=1.):
    r = over(r, turn(tot(11), -4 + osc(t, .5), .62 * max(.05, a)), 700, 640) if a > 0 else r; return over(r, turn(tot(8), 4 + osc(t, .5, 1), .62 * max(.05, b)), 1220, 640) if b > 0 else r
def V001(t, d): r = duel(t); r = totals(r, t, back(seg(t, d * .52, d * .52 + .3)), back(seg(t, .25, .55))); b = back(seg(t, .15, .45)); r = over(r, turn(vbar(), 2 * osc(t, 1), .55 * max(.05, b)), 1590, 910); f = back(seg(t, d * .46, d * .46 + .3)); return over(r, turn(sp("PROP-CART", 2), 4 * osc(t, 1.2), 1.25 * max(.05, f)), 330, 910) if f > 0 else r
def V002(t, d):
    r = cam(I("P-HARBOUR"), 1.35, 420, 470); u = ease(seg(t, 0, d * .8)); q = turn(np.ascontiguousarray(sp("PROP-CART", 2)[:, ::-1]), 0, 2.0); x = 300 + 1150 * u; b = turn(vbar(), 0, .62); xb = 200 + 620 * u; r = over(r, turn(b, -14 * (t * 9 % 6.28) * 4), xb, 800); return over(r, turn(q, 9 * osc(t, 3)), x, 760 - 70 * abs(math.sin(t * 8)))
def V003(t, d):
    r = light(table(t), 960, 540, 700, (90, 180, 255), .3); g = 5 * math.sin(t * 55) * seg(t, .5, 1.); r = over(r, turn(lcard("B"), 1, .95), 420, 500); r = over(r, turn(big("back"), 2 + g, .92 + .08 * ease(t / d)), 1290 + g, 520); r = over(r, turn(nail(), 4 + g, 2.), 1290 + g, 170)
    for j in range(3): u = (t * .9 + j / 3) % 1; r = over(r, turn(drop((198, 150, 60)), 0, 1.3), 1150 + 130 * j, 905 + 190 * u * u, min(1, 6 * u) * (1 - u * .5))
    return r
def V004(t, d):
    im = water(t, 24); s = 3 * osc(t, .8) + 9 * math.sin(t * 11) * (.4 + .6 * bump(t, d * .7, .2)); fx, fy = 640, 330
    im = P.draw(im, (560, 0, 720, 250), lambda dd, q: (dd.line(q([(640, -10), (640 + s * .3, 150)]), fill=(240, 236, 226), width=int(3 * dd.S)), dd.line(q([(640 + s * .3, 150), (642 + s * .3, 196), (628, 214), (612, 200), (616, 188)]), fill=INK, width=int(13 * dd.S), joint="curve"), dd.line(q([(640 + s * .3, 150), (642 + s * .3, 196), (628, 214), (612, 200), (616, 188)]), fill=(196, 204, 216), width=int(6 * dd.S), joint="curve")), 2)
    q = np.array(Image.fromarray(sp("PROP-CART", 2)).rotate(-62, expand=True, resample=Image.BICUBIC)); im = spr(im, q, 734 + s * .6, 315, 1.35, s); im = splash(im, (t * 1.1) % 1.1, 640, 470, 6, 90); return cam(im, 1.12, 640, 340)
def V005(t, d):
    r = duel(t); x = 760 if t < d * .28 else 1160; u = ease(seg(t, d * .52, d * .62)); r = totals(r, t) if u <= 0 else r
    if u <= 0: r = label(r, t, "WHOSE ENDING WAS WORSE?", y=130, t0=.1, size=100); return over(r, turn(finger(), 0, 1.3), 960 + 420 * math.sin(t * 4.2), 960 + 10 * osc(t, 2))
    r = over(r, turn(slate(), -1.5, 1. * u), 960, 700); q = sp("HANDS1", 2); w = seg(t, d * .62, d * .96); xx = 960 + (-280 if w < .5 else 60) + 220 * ((w * 2) % 1); return over(r, turn(q, -8 + 6 * math.sin(t * 22), 1.7), xx + 150, 700 + 175)
@functools.lru_cache(None)
def slate():
    p = Pad(860, 380, 2); p.shape([(12, 12), (848, 12), (848, 368), (12, 368)], (244, 232, 202), 7, (8, 9), .9, 1.03, .05)
    for x, n in ((70, "QIN"), (450, "BARBAROSSA")): p.shape([(x, 130), (x + 76, 130), (x + 76, 206), (x, 206)], (255, 250, 236), 7); p.text(x + 95 + (60 if n == "QIN" else 130), 172, n, 60, (92, 22, 52))
    p.text(430, 70, "WORST SO FAR", 64, (150, 36, 44)); return p.out()
def V006(t, d):
    im = I("P-BEDROOM"); im = (im * .80).astype(np.uint8)
    for j, (n, i) in enumerate((("DOC1", 0), ("DOC1", 1), ("DOC1", 2), ("DOC1", 3), ("DOC2", 0), ("DOC2", 1), ("DOC2", 2))):
        u = ease(seg(t, .1 + .22 * j, .7 + .22 * j)); s = -1 if j % 2 else 1; x = 640 + s * (90 + 78 * j) * 1. + s * 700 * (1 - u); q = tint_(scaled(n, i, 470), .24 + .6 * ease(seg(t, d * .62, d * .85))); im = stand(im, q, x, 712 - 10 * abs(math.sin(t * 9 + j)) * (u < 1), 2 * osc(t, .8, j)) if u > 0 else im
    return cam(im, 1.04 + .06 * t / d, 640, 390)
def V007(t, d): r = V006.__wrapped__(9., 2.7) if hasattr(V006, "__wrapped__") else V006(2.6, 2.7); r = cv2.GaussianBlur(r, (0, 0), 5); r = (r * .7).astype(np.uint8); u = back(seg(t, .05, .35)); q = sp("DOC1", 3); q = q[:int(q.shape[0] * .75)]; return over(r, turn(q, 2 * osc(t, 1.4), 1000 / q.shape[0]), 960, 640 + 700 * (1 - min(1, u)) - 20 * math.sin(math.pi * seg(t, .3, .6)))
KEYS = None
def fr(k, t, d): return globals()[k](t, d)
def plan():
    """[(key, film start, duration, voice file, voice in, text)]"""
    o = []; t = 0.
    for f in "BV":
        J = json.load(open(O_ + f"vo/vo_{f}.json"))["lines"]
        for i, x in enumerate(J): s0 = max(0, x["start"] - .12); nx = J[i + 1]["start"] - .12 if i + 1 < len(J) else x["end"] + .55; o.append((x["key"], t, nx - s0, f, s0, x["text"])); t += nx - s0
    return o, t
if __name__ == "__main__": A.main(sys.modules["__main__"])
