"""Third act: Charles the Second.  One function per spoken line; pictures that are not there yet are played by stand-ins (standin.py).
  run.sh act3.py still C001 ...  |  sheet  |  film a b out.mp4  |  leak  |  ready"""
import standin
import act as A
from act import *
from act2 import *
SK_C = (150, 190, 236)
DR = (("DOC1", 0), ("DOC1", 1), ("DOC1", 2), ("DOC1", 3), ("DOC2", 0), ("DOC2", 1), ("DOC2", 2), ("DOC2", 3))
# ================================================================ helpers
_bez = A.bez
def bez(Q, n=8, closed=True):
    """Smooth line through the points; closed=False for an open stroke."""
    if closed: return _bez(Q, n)
    q = [np.array(p, float) for p in Q]; o = []
    for i in range(len(q) - 1): a, b, c, e = q[max(0, i - 1)], q[i], q[i + 1], q[min(len(q) - 1, i + 2)]; o += [tuple(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - e) * u * u + (3 * b - a - 3 * c + e) * u ** 3)) for u in np.linspace(0, 1, n + 1)[:-1]]
    return o + [tuple(q[-1])]
def hop(im, s, x, y, t, f=2.6, r=3., on=True, up=.03): return stand(im, s, x, y - s.shape[0] * up * step(t, f) * on, r * math.sin(t * f * math.pi) * on)
def go(t, d, a, b, u0=0., u1=1.): return a + (b - a) * F.cl((t / d - u0) / (u1 - u0), 0, 1)
@functools.lru_cache(None)
def say_(lines, size, flip):
    f = ImageFont.truetype(BB, size); w = int(max(f.getlength(x) for x in lines)) + 70; h = int(len(lines) * size * 1.12) + 44; s = bubble_(w, h, flip).copy(); k = 2; p = Pad(s.shape[1], s.shape[0], 2); [p.text(w / 2 + 12, 12 + 24 + size * (.52 + 1.12 * i), x, size, (70, 18, 40)) for i, x in enumerate(lines)]; return over_rgba(s, p.out())
def say(r, t, txt, x, y, t0, t1=99, size=64, flip=False):
    """Speech bubble on the finished frame; (x, y) is the point of its tail."""
    u = back(seg(t, t0, t0 + .22)) * (1 - ease(seg(t, t1, t1 + .15)))
    if u <= .03: return r
    s = say_(tuple(txt.split("|")), size, flip); tx = (s.shape[1] / 2 + (-34 if flip else 34)); return over(r, turn(s, 0, u) if u < .99 else s, x - (tx - s.shape[1] / 2) * u, y - s.shape[0] / 2 * u)
def confetti(im, t, n=70, seed=5, k=1.):
    g = np.random.default_rng(seed); o = im.copy(); C_ = ((60, 170, 240), (70, 60, 210), (190, 130, 70), (120, 190, 120), (230, 230, 240))
    for i in range(n): x = (g.uniform(0, 1280) + 30 * math.sin(t * g.uniform(1, 3) + i)) % 1280; y = (g.uniform(-720, 720) + t * g.uniform(120, 220)) % 760 - 20; a = t * g.uniform(3, 8) + i; w, h = 9 * k, 5 * k * abs(math.sin(a)) + 1; cv2.fillPoly(o, [np.int32(cv2.boxPoints(((x, y), (w, h), math.degrees(a) * .5)))], C_[i % 5], cv2.LINE_AA)
    return o
def leaves(im, t, n=12, seed=8):
    g = np.random.default_rng(seed)
    for i in range(n): u = (t * g.uniform(.12, .22) + g.random()) % 1; x = g.uniform(100, 1240) + 60 * math.sin(t * 1.4 + i); im = spr(im, leaf(i % 2), x, -20 + 760 * u, .5, 40 * math.sin(t * 2 + i))
    return im
@functools.lru_cache(None)
def leaf(j): p = Pad(60, 40, 2); p.shape(bez([(6, 20), (20, 6), (42, 8), (54, 20), (40, 34), (18, 32)], 5), ((150, 140, 60), (196, 120, 50))[j], 3, (3, 3)); p.line([(4, 20), (50, 20)], 2); return p.out()
@functools.lru_cache(None)
def poster():
    p = Pad(330, 420, 2); p.shape([(14, 16), (312, 10), (318, 404), (10, 410)], (238, 220, 176), 5, (6, 8), .85, 1.03, .06); p.text(165, 62, "WANTED", 72, (130, 26, 38)); p.text(165, 366, "£1000", 74, (130, 26, 38)); q = p.out(); s = sp("C-YOUNG", 5); k = min(230 / s.shape[1], 225 / s.shape[0]); s = cv2.resize(s, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); h, w = s.shape[:2]; y, x = 212 - h // 2, 165 - w // 2; o = q.copy(); o[y:y + h, x:x + w] = over_rgba(q[y:y + h, x:x + w], s); return o
@functools.lru_cache(None)
def shoe(): p = Pad(110, 110, 3); Q = [(55 + 42 * math.cos(a), 52 + 42 * math.sin(a)) for a in np.linspace(math.radians(130), math.radians(410), 30)]; R = [(55 + 25 * math.cos(a), 52 + 27 * math.sin(a)) for a in np.linspace(math.radians(410), math.radians(130), 30)]; p.shape(Q + R, (150, 156, 172), 4, (4, 4)); [p.flat(ell(55 + 34 * math.cos(a), 52 + 34 * math.sin(a), 3, 3), INK) for a in np.linspace(math.radians(150), math.radians(390), 7)]; return p.out()
@functools.lru_cache(None)
def tag3(txt, size, col): return pin_(txt, size, col)[:size + 36]
def treat(r, t, n):
    """The counter of what they did to him: the number drops in on a wax-red plate, top left."""
    u = back(seg(t, .12, .38)); return over(r, turn(treat_(n), -4 + 14 * (1 - u), max(.05, u)), 330, 160) if u > .03 else r
@functools.lru_cache(None)
def treat_(n): p = Pad(560, 230, 2); p.shape([(14, 18), (546, 10), (550, 214), (10, 220)], (246, 230, 198), 7, (8, 9), .85, 1.03, .05); p.text(198, 84, "TREATMENT", 74, (92, 22, 52)); p.text(198, 158, "NUMBER", 60, (150, 100, 60)); p.shape(ell(454, 114, 78, 78), (178, 36, 48), 6, (7, 8)); p.text(454, 118, str(n), 120, CREAM, ink=4); return p.out()
@functools.lru_cache(None)
def lc(n):
    """Portrait cards of the second pair."""
    p = Pad(520, 640, 2); p.shape([(10, 10), (510, 10), (510, 630), (10, 630)], (176, 122, 48), 6, (8, 10), .6, 1.35, .12); p.shape([(38, 38), (482, 38), (482, 602), (38, 602)], (120, 74, 30), 4, (5, 6)); o = p.out()
    if n == "C": q = cv2.resize(I("C-BED1")[44:479, 470:811], (424, 541), interpolation=cv2.INTER_CUBIC)
    else:
        q = np.zeros((541, 424, 3), np.uint8) + np.uint8([52, 26, 58]); q = light(q, 212, 230, 260, (90, 180, 255), .45); s = sp("W-FACE", 0); k = 500 / s.shape[1]; s = cv2.resize(s, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC); q = over(q, s, 212, 541 - s.shape[0] / 2 + 10)
    o[48:589, 48:472, :3] = q[..., ::-1]; o[48:589, 48:472, 3] = 255; cv2.rectangle(o, (48, 48), (471, 588), (*INK, 255), 4); p2 = Pad(520, 110, 2); p2.shape([(60, 14), (460, 14), (446, 52), (460, 92), (60, 92), (74, 52)], (84, 20, 48), 5, (3, 5), .7, 1.3, .05, GOLD); p2.text(260, 55, dict(C="CHARLES II", W="WILLIAM")[n], 58, CREAM); q = p2.out(); a = q[..., 3:] / 255.; o[530:640] = np.dstack([o[530:640, :, :3] * (1 - a) + q[..., :3] * a, np.maximum(o[530:640, :, 3:], q[..., 3:])]).astype(np.uint8); return o
def dog(im, x, y, h, t, mir=False, sit=False): return stand(im, scaled("COURT3", 5, h, mir), x, y, 2 * osc(t, 1.3)) if sit else trot(im, "COURT3", 6, h, x, y, t, 2.3, mir)
def child(im, x, y, h, t, k): n, i = (("TOWN1", 3), ("TOWN2", 2))[k % 2]; return hop(im, scaled(n, i, h, k % 3 == 0), x, y, t + k * .3, 2.4)
def front(im, n, y0, soft_=3):
    """The lower part of a set (a table, a sill) again on top, so that a figure can stand behind it."""
    a = np.clip((F.YY - y0) / soft_, 0, 1)[..., None]; return (im * (1 - a) + I(n) * a).astype(np.uint8)
# ================================================================ the hunted young man
def C001(t, d):
    im = I("C-HERO"); im = warp(im, [(640, 330, 260, 260, 4 * osc(t, .5), -5 * abs(osc(t, 1.)))]); im = confetti(im, t); im = dog(im, go(t, d, -160, 1500), 706, 130, t); im = dog(im, go(t, d, -420, 1240), 716, 110, t + .3); return name_(cam(im, 1.02 + .08 * ease(t / d), 640, 350), t, "CHARLES THE SECOND", "King of England", d - .3)
def C002(t, d):
    im = I("C-OAK"); im = leaves(im, t, 8); x = go(t, d, -120, 1420, 0, .72); im = walk(im, "C-YOUNG", 0, 330, x, 690, t, 3.2, lean=7); x2 = go(t, d, -420, 900, .12, 1); im = walk(im, "SOL4", 0, 360, x2, 694, t, 2.7, lean=5); im = walk(im, "SOL4", 0, 350, x2 - 230, 706, t + .4, 2.7, lean=5); im = light(im, x2 + 80, 420, 220, (60, 150, 255), .3); return label(cam(im, 1.12, 640, 400), t, "1651", x=1650, y=150, t0=.3, size=120)
def C003(t, d):
    im = I("P-NAVE"); T = d * .62; u = ease(seg(t, 0, T)); s = sp("PROP-CART", 5); x = 640 + 210 * math.sin(u * 5.2) * (1 - .6 * u); y = 440 + 130 * u - 26 * abs(math.sin(u * 14)) * (1 - u); k = (.30 + .80 * u) * 230 / s.shape[1]; r = 900 * (1 - u) + 14 * math.exp(-max(0, t - T) * 4) * math.sin(t * 22) * (t > T); im = shadow(im, x, 440 + 130 * u + 74 * k, 150 * k + 20, 22 * k, .6); im = light(im, x, y, 200, (80, 190, 255), .25); im = spr(im, s, x, y, k, r); return label(cam(im, 1.10 + .10 * ease(t / d), 640, 400), t, "HIS FATHER'S CROWN", y=170, t0=.25, size=88)
def C004(t, d):
    im = I("P-STREET"); T = d * .40; u = seg(t, T, T + .5); x = go(t, d, -120, 420, 0, .4); im = stand(im, scaled("PROP-CART", 6, 200), 640 + 190 * ease(u) * 1., 676 + 6 * u, 88 * ease(u)); im = trot(im, "PROP-HORSE2", 1, 120, 660 + 700 * seg(t, T + .1, d), 700, t, 3.) if t > T + .05 else im; im = walk(im, "SOL4", 1, 380, x, 690, t if t < T else T, 1.9); im = walk(im, "SOL4", 0, 390, go(t, d, 1420, 940), 706, t, 1.9, mir=True); im = stand(im, scaled("SOL4", 3, 330), 190, 660, 1.5 * osc(t, .9)); im = light(im, go(t, d, 1420, 940) - 70, 380, 200, (60, 150, 255), .3); return cam(im, 1.06, 640, 400)
def C005(t, d):
    im = soft("P-STREET", 5, .7); im = light(im, 640, 340, 420, (90, 190, 255), .25); u = back(seg(t, .08, .34)); im = spr(im, poster(), 430, 330, 1.35 * (1 + .8 * (1 - min(1, u))), -3 + 1.5 * osc(t, .6)); T = d * .45; v = seg(t, T - .25, T); im = stand(im, scaled("PROP-CART", 1, 270), 910, 660 - 620 * (1 - v * v), 0, 1 - .12 * math.exp(-max(0, t - T) * 9) * (t >= T)) if v > 0 else im; im = puffs(im, t - T, 910, 650, 10, 20, 90, (150, 170, 196)); im = spr(im, tag3("1000 POUNDS", 54, (150, 36, 44)), 910, 380, back(seg(t, T + .1, T + .4)), 2 * osc(t, .8)) if t > T + .1 else im; s = shake(t, T, 7); return cam(im, 1.05 + .05 * t / d, 640 + s[0], 370 + s[1])
OAK_Y = 372                                                                     # top edge of the long branch
def oak(t, wide=0.):
    im = I("C-OAK"); im = leaves(im, t, 6); s = scaled("C-YOUNG", 1, 150); return stand(im, s, 760, OAK_Y + 8, 1.2 * osc(t, .7), 1 + .01 * osc(t, 1.4), 0)
def C006(t, d): im = oak(t); g = np.float32([1, .92, .84]) + np.float32([.12, -.02, -.10]) * math.sin(math.pi * t / d); im = (im * g).clip(0, 255).astype(np.uint8); q = 200 + 880 * t / d; im = light(im, q, 230 - 120 * math.sin(math.pi * t / d), 260, (90, 200, 255), .38); return label(cam(im, 1.40 - .25 * ease(t / d), 740, 340), t, "ALL DAY", x=400, y=170, t0=.4, size=110)
def C007(t, d):
    im = oak(t); im = walk(im, "SOL4", 0, 300, go(t, d, -150, 1130), 690, t, 1.8); im = walk(im, "SOL4", 1, 280, go(t, d, -480, 790), 704, t + .3, 1.8); im = walk(im, "SOL4", 1, 290, go(t, d, 1420, 300), 712, t + .5, 1.9, mir=True); return cam(im, 1.02 + .06 * t / d, 700, 370)
@functools.lru_cache(None)
def acorn(): p = Pad(50, 64, 3); p.shape(ell(25, 40, 15, 20), (188, 132, 62), 4, (4, 4)); p.shape([(6, 32), (12, 16), (25, 10), (38, 16), (44, 32), (25, 36)], (110, 78, 48), 4, (4, 4)); p.line([(25, 10), (28, 2)], 4); return p.out()
def C008(t, d):
    im = oak(t); T = d * .34; im = hop(im, scaled("SOL4", 2, 300), 760, 700, 0, on=False); im = walk(im, "SOL4", 1, 280, go(t, d, 420, -300, 0, .5), 704, t, 1.8, mir=True); u = seg(t, T - .35, T); y = 390 + u * u * 20
    if 0 < u < 1: im = spr(im, acorn(), 760, 390 + 30 * u * u, .9, 200 * u)
    elif t >= T: v = t - T; im = spr(im, acorn(), 760 + 210 * v, 408 - 230 * v + 620 * v * v, .9, 600 * v) if v < 1.1 else im
    r = cam(im, 1.12, 760, 400); q = back(seg(t, T + .3, T + .6)); return label(r, t, "HIS HIGHNESS", x=960, y=150, t0=d * .55, size=104) if q > 0 else r
@functools.lru_cache(None)
def planks():
    im = np.zeros((720, 1280, 3), np.float32) + np.float32([44, 62, 98]); g = np.random.default_rng(3); n = cv2.resize(g.normal(0, 1, (36, 1280 // 90)).astype(np.float32), (1280, 720), interpolation=cv2.INTER_CUBIC); im *= (1 + .10 * n)[..., None]; n = cv2.resize(g.normal(0, 1, (240, 20)).astype(np.float32), (1280, 720), interpolation=cv2.INTER_CUBIC); im *= (1 + .05 * n)[..., None]
    for j in range(8): im[90 * j:90 * (j + 1)] *= g.uniform(.86, 1.12)
    im = im.clip(0, 255).astype(np.uint8)
    for j in range(9): cv2.line(im, (0, 90 * j), (1280, 90 * j), (16, 10, 20), 5, cv2.LINE_AA)
    for j in range(8): x = int(g.uniform(150, 1130)); cv2.line(im, (x, 90 * j), (x, 90 * j + 90), (16, 10, 20), 4, cv2.LINE_AA); [cv2.circle(im, (x + s, 90 * j + q), 4, (20, 16, 24), -1, cv2.LINE_AA) for s in (-14, 14) for q in (22, 68)]
    return light(im, 640, 360, 520, (90, 180, 255), .18)
def hole(t, u, inside):
    """A floor seen from above: two boards swing up, somebody looks out of the dark."""
    im = planks().copy(); x0, x1, y0, y1 = 400, 880, 180, 540; bx = np.zeros((360, 480, 3), np.uint8) + np.uint8([20, 10, 22]); bx = light(bx, 240, 190, 170, (90, 170, 255), .30 * u); bx = inside(bx); im[y0:y1, x0:x1] = bx; cv2.rectangle(im, (x0, y0), (x1, y1), (12, 8, 16), 8); h = max(8, int(360 * abs(math.cos(math.radians(112 * u))))); lid = cv2.resize(planks()[y0:y1, x0:x1], (480, h), interpolation=cv2.INTER_AREA); lid = (lid * (1 - .35 * u)).astype(np.uint8)
    yy = y0 if u < .8 else y0 - h
    if u < .8: im[y0:y0 + h, x0:x1] = lid; cv2.rectangle(im, (x0, y0), (x1, y0 + h), (12, 8, 16), 7)
    else: im[max(0, yy):y0, x0:x1] = lid[max(0, -yy):]; cv2.rectangle(im, (x0, yy), (x1, y0), (12, 8, 16), 7)
    return im
def C009(t, d):
    u = ease(seg(t, .25, d * .42)); s = sp("C-YOUNG", 5); s = cv2.resize(s, None, fx=270 / s.shape[0], fy=270 / s.shape[0], interpolation=cv2.INTER_AREA); up = ease(seg(t, d * .3, d * .6)); im = hole(t, u, lambda b: over(b, turn(s, 3 * osc(t, .8)), 240, 215 + 160 * (1 - up))); im = stand(im, scaled("C-PRIEST", 1, 470, True), 1040, 700, 2 * osc(t, .5)); return cam(im, 1.08 + .10 * ease(t / d), 700, 380)
def C010(t, d):
    T = d * .52; tt = min(t, T); im = soft("P-NAVE", 8, .5); im = light(im, 640, 330, 330, (90, 180, 255), .45); im = stand(im, scaled("C-PRIEST", 0, 560), 640, 735, 1.4 * osc(tt, .8), 1, 0); r = cam(im, 1.05 + .06 * tt / d, 640, 370)
    if t > T: r = tintall(r, (.74, .95, 1.12), .55); r = cv2.addWeighted(r, 1 - .7 * math.exp(-(t - T) * 9), np.full_like(r, 255), .7 * math.exp(-(t - T) * 9), 0); cv2.rectangle(r, (30, 30), (1890, 1050), (226, 238, 246), 34)
    return label(r, t, "REMEMBER HIM", y=940, t0=T + .1, size=110)
def horse(im, x, y, h, t, on=True, mir=False):
    """The brown horse without its painted floor; it walks through a running wave in the legs."""
    s = nf("PROP-HORSE1", 0, h, not mir)
    if not on: return stand(im, s, x, y, 1 * osc(t, .6))
    return stand(im, hgait(h, not mir, int(round(t * 24)) % 16), x, y - h * .02 * abs(math.sin(math.pi * t * 3)), 1.2 * math.sin(t * 9.4))
@functools.lru_cache(100)
def hgait(h, mir, q):
    s = nf("PROP-HORSE1", 0, h, mir); H_, W_ = s.shape[:2]; Y, X = np.mgrid[0:H_, 0:W_].astype(np.float32); u = np.clip((Y / H_ - .66) / .34, 0, 1) ** 1.3; ph = 6.2832 * q / 16 * (1 if mir else -1); return cv2.remap(s, X - .055 * W_ * u * np.sin(ph + X / W_ * 9.), Y + .028 * W_ * u * np.clip(np.cos(ph + X / W_ * 9.), 0, 1), cv2.INTER_LINEAR, borderValue=(0, 0, 0, 0))
def C011(t, d): im = (I("P-ROADS")); x = go(t, d, 40, 800); im = horse(im, x - 260, 650, 330, t); im = walk(im, "C-YOUNG", 2, 370, x, 668, t, 1.8); return label(road(im, t, 1.38), t, "SERVANT", x=1430, y=180, t0=.6, size=104)
def C012(t, d):
    im = I("P-ROADS"); T = d * .46; x = go(min(t, T), d, 60, 660); im = horse(im, x, 640, 420, t, t < T) if t < T else stand(im, nf("PROP-HORSE1", 0, 420, True), x, 640, 5 * ease(seg(t, T, T + .3))); v = t - T
    if v > 0: b = min(v, .75); im = spr(im, shoe(), x - 60 - 300 * b, 600 - 420 * b + 560 * b * b + 2, .95, 700 * b); im = P.draw(im, (0, 0, 2, 2), lambda dd, q: None) if 0 else im
    im = spr(im, sparkle("!"), x + 150, 210, back(seg(t, T + .1, T + .35)), 5 * osc(t, 1.2)) if v > .1 else im; return cam(im, 1.12, 620, 420)
ANV = (640, 470)
def smithy(t): im = fires(I("C-SMITHY"), t, [(190, 400, 90, 70)], 1.4); return sparks(im, t, 200, 420, 10, 70, 300)
def smith(im, t, x=520, y=706, h=510, T=None): k = 0 if T is None else math.exp(-max(0, t - T) * 7) * (t > T); return stand(im, scaled("TOWN1", 4, h), x, y + 8 * k, 1.4 * osc(t, .7) + 5 * k)
def C013(t, d): im = smithy(t); im = smith(im, t); x = go(t, d, 1420, 900, 0, .7); w = t < d * .7; im = horse(im, x + 290, 690, 400, t, w, True); im = walk(im, "C-YOUNG", 2, 440, x, 706, t if w else 0, 1.8, mir=True); return cam(im, 1.04, 660, 380)
def C014(t, d):
    im = smithy(t); im = spr(im, poster(), 900, 212, .62, -2 + osc(t, .5)); im = smith(im, t, 390); j = 4 if t > d * .40 else 5; im = stand(im, scaled("C-YOUNG", 4, 400), 820, 735, 2 * osc(t, 1.2), 1, 0); r = cam(im, 1.10 + .05 * t / d, 700, 390); return say(r, t, "ANY NEWS OF|CHARLES STUART?", 1010, 400, .25, size=70, flip=True)
def C015(t, d):
    im = smithy(t); T = d * .62; im = spr(im, poster(), 900, 212, .62, -2 + osc(t, .5)); im = smith(im, t, 500, T=T); im = stand(im, scaled("C-YOUNG", 4, 380), 930, 735, 2 * osc(t, 1.2) - 5 * math.exp(-max(0, t - T) * 5) * (t > T), 1, 0); h = sp("PROP-SKULL", 6); a = -70 + 78 * (seg(t, T - .16, T) ** 2) if t < T else 8 - 40 * ease(seg(t, T + .15, T + .5)); im = spr(im, h, 640 + 40 * math.sin(math.radians(a)), 430 - 40 * math.cos(math.radians(a)), 1.1, a); im = splash_sparks(im, t - T, 660, 470); r = cam(im, 1.08, 660, 380); return say(r, t, "NOT CAUGHT YET.", 720, 250, .2, size=74)
def splash_sparks(im, t, x, y, n=22):
    if t < 0 or t > .6: return im
    g = np.random.default_rng(3); im = light(im, x, y, 200, (80, 200, 255), .5 * (1 - t / .6)).copy()
    for i in range(n): a = g.uniform(3.3, 6.1); v = g.uniform(200, 620); p = (x + math.cos(a) * v * t, y + math.sin(a) * v * t + 500 * t * t); cv2.line(im, (int(p[0]), int(p[1])), (int(p[0] - math.cos(a) * 14), int(p[1] - math.sin(a) * 14)), (90, 220, 255), 3, cv2.LINE_AA)
    return im
def C016(t, d):
    im = smithy(t); T = d * .60; k = math.exp(-max(0, t - T) * 7) * (t > T); im = smith(im, t, 330); im = stand(im, scaled("C-YOUNG", 3, 440), 820, 740 + 10 * k, 2 * osc(t, 1.4) + 4 * k, 1 - .05 * k, 0); s = shake(t, T, 11); r = cam(im, 1.12, 700 + s[0], 400 + s[1]); return say(r, t, "HE DESERVES|TO BE HANGED!", 1080, 400, .35, size=78, flip=True)
def C017(t, d):
    im = smithy(t); im = smith(im, t, 420); im = spr(im, poster(), 900, 212, .66, -2 + osc(t, .5)); x = 800; im = stand(im, scaled("C-YOUNG", 2, 420, True), x, 712, 2 * osc(t, 1.)); T = d * .42; z = ease(seg(t, T, d * .8)); r = cam(im, 1.06 + .75 * z, 640 + 265 * z, 390 - 90 * z); return say(r, t, "YOU ARE AN|HONEST MAN.", 740, 260, .2, T, 74)
def curtain(im, u):
    """Two red halves that open."""
    if u >= 1: return im
    c = curt(); w = 640 - int(660 * u); im = im.copy()
    if w <= 4: return im
    q = cv2.resize(c, (w, 720), interpolation=cv2.INTER_AREA); im[:, :w] = q; im[:, 1280 - w:] = q[:, ::-1]; cv2.line(im, (w, 0), (w, 720), (14, 8, 20), 7); cv2.line(im, (1280 - w, 0), (1280 - w, 720), (14, 8, 20), 7); return im
@functools.lru_cache(None)
def curt():
    X = np.arange(640, dtype=np.float32); s = .62 + .38 * np.sin(X / 640 * 6.283 * 7 + .6 * np.sin(X / 90)); c = np.float32([38, 26, 150])[None, None] * s[None, :, None] * np.linspace(1.05, .75, 720, dtype=np.float32)[:, None, None]; c = np.repeat(c, 1, 0).copy(); c[640:668] = np.float32([60, 170, 226]) * (.7 + .3 * s[None, :, None]); return c.clip(0, 255).astype(np.uint8)
def C018(t, d): im = warp(I("C-HERO"), [(640, 330, 260, 260, 4 * osc(t, .8), -6 * abs(osc(t, 1.2)))]); im = confetti(im, t + 1, 110, 9, 1.3); im = curtain(im, ease(seg(t, .15, d * .45))); return label(cam(im, 1.04 + .06 * t / d, 640, 350), t, "1660: KING", y=950, t0=d * .4, size=110)
def C019(t, d): im = I("P-GARDEN"); im = hop(im, scaled("COURT3", 1, 400), go(t, d, 1420, 960, 0, .6), 690, t, 2.2, 5); im = hop(im, scaled("COURT3", 2, 390), go(t, d, -180, 300, 0, .6), 690, t + .3, 2.2, 5); im = hop(im, scaled("C-BODY", 1, 470), 640, 700, t, 2.2, 7, up=.05); im = dog(im, go(t, d, -100, 1500), 714, 110, t); return cam(confetti(im, t, 40), 1.06, 640, 380)
def C020(t, d):
    im = I("P-GARDEN"); n = 12
    for j in range(n): x = 1360 + 84 * j - 1950 * t / d; im = child(im, x, 640 + 22 * (j % 2), 190 + 26 * (j * 5 % 4), t, j) if -80 < x < 1360 else im
    im = stand(im, scaled("COURT3", 0, 470), 300, 735, 2 * osc(t, 1.1)); c = sum(1360 + 84 * j - 1950 * t / d < 640 for j in range(n)); r = cam(im, 1.06, 640, 390); r = over(r, turn(tot12(min(12, c)), -4, .62), 1560, 230); return r
@functools.lru_cache(None)
def tot12(n): p = Pad(420, 420, 2); p.shape(ell(210, 210, 190, 190), (92, 22, 52), 9, (10, 12), .7, 1.25, .06, GOLD); p.text(210, 218, str(n), 220, CREAM, ink=6); return p.out()
# ================================================================ the laboratory
LAB_Y = 478                                                                     # front edge of the table top in the set
def lab(t, k=1.): im = I("C-LAB"); im = fires(im, t, [(220, 440, 60, 60)], 1.5); return bub(im, t) if k else im
def bub(im, t):
    g = np.random.default_rng(6); im = im.copy()
    for i in range(12): u = (t * g.uniform(.5, 1.) + g.random()) % 1; x = g.uniform(420, 900) + 6 * math.sin(t * 5 + i); cv2.circle(im, (int(x), int(470 - 120 * u)), int(3 + 4 * (1 - u)), (150, 230, 190), 2, cv2.LINE_AA)
    return im
def C021(t, d): im = lab(t); u = back(seg(t, .15, .6)); im = stand(im, scaled("C-BODY", 3, 560), 640, 800 + 420 * (1 - u), 1.6 * osc(t, 1.3), 1, 0); im = front(im, "C-LAB", LAB_Y); im = light(im, 640, 420, 330, (120, 240, 170), .22 + .05 * osc(t, 1.7)); return cam(im, 1.06 + .07 * t / d, 640, 370)
def C022(t, d):
    T = d * .48
    if t < T: im = lab(t); im = stand(im, scaled("C-BODY", 2, 540), go(t, T, 300, 430), 790, 3 * osc(t, .6), 1, 0); im = front(im, "C-LAB", LAB_Y); return cam(im, 1.08 + .5 * ease(seg(t, T * .5, T)), 700, 330)
    im = np.zeros((720, 1280, 3), np.uint8) + np.uint8([26, 12, 20]); im = P.draw(im, (330, 50, 950, 670), lambda dd, q: (dd.polygon(q(ell(640, 360, 300, 300)), fill=(196, 140, 60), outline=INK), dd.polygon(q(ell(640, 360, 262, 262)), fill=(238, 196, 156), outline=INK)), 2); v = t - T; im = eye(im, 640, 360, 190, 130, .7 * math.sin(v * 3.4), .3 * osc(v, .8), .55, bump(v, .5, .09) + bump(v, 1.15, .09), skin=(150, 190, 236), iris=(30, 60, 96), lw=8)
    m = P.pmask(ell(640, 360, 262, 262)); o = np.where(m[..., None] > 128, im, (I("C-LAB") * .22).astype(np.uint8)) if 0 else im; return cam(o, 1.0 + .12 * ease(seg(t, T, d)), 640, 360)
def C023(t, d):
    im = (I("P-BEDROOM") * .72).astype(np.uint8); im = light(im, 180, 400, 170, (110, 240, 170), .55 + .10 * osc(t, 1.3)); x = go(t, d, 900, 300); im = walk(im, "C-NIGHT", 0, 420, x, 690, t, 1.5, mir=True); im = dog(im, x + 260, 704, 110, t * .8, True); im = light(im, x - 60, 440, 200, (80, 190, 255), .32); return label(cam(im, 1.08, 620, 400), t, "TO THE LAB", x=380, y=180, t0=.4, size=92)
@functools.lru_cache(None)
def cloth(): p = Pad(420, 260, 2); p.shape(bez([(20, 240), (40, 120), (110, 40), (210, 20), (310, 40), (380, 120), (400, 240), (330, 216), (260, 244), (190, 218), (110, 246)], 8), (150, 40, 60), 6, (10, 12), .62, 1.25); [p.line(bez([(a, 60), (a + b, 140), (a + 2 * b, 226)], 8, False), 4, (96, 22, 44)) for a, b in ((130, -20), (210, 2), (290, 22))]; return p.out()
@functools.lru_cache(None)
def quick(w, h):
    """A puddle of quicksilver."""
    p = Pad(w, h, 2); a, b = w / 2 - 12, h / 2 - 12; p.shape([(w / 2 + (a + 7 * math.sin(5 * q)) * math.cos(q), h / 2 + (b + 4 * math.sin(3 * q + 1)) * math.sin(q)) for q in np.linspace(0, 6.283, 60)[:-1]], (188, 196, 210), 6, (10, 12), .55, 1.3, .02); p.flat(ell(w * .36, h * .34, w * .13, h * .09, -14), (250, 252, 255)); p.flat(ell(w * .60, h * .62, w * .05, h * .05), (240, 244, 252)); return p.out()
def dish(im, t, u=1.):
    im = shadow(im, 640, 610, 280, 26, .6); im = P.draw(im, (360, 440, 920, 640), lambda dd, q: (dd.polygon(q(bez([(372, 508), (400, 590), (520, 630), (760, 630), (880, 590), (908, 508)], 8)), fill=(150, 96, 58)), dd.line(q(bez([(372, 508), (400, 590), (520, 630), (760, 630), (880, 590), (908, 508)], 8)), fill=INK, width=int(7 * dd.S)), dd.polygon(q(ell(640, 508, 270, 52)), fill=(92, 54, 44), outline=INK), dd.line(q(ell(640, 508, 270, 52)), fill=INK, width=int(6 * dd.S))), 2); return spr(im, quick(470, 86), 640, 508 + 2 * osc(t, 1.1), 1, 1.2 * osc(t, .7))
@functools.lru_cache(None)
def glove():
    """The glove alone: the red cloth is drawn by us."""
    q = sp("C-HANDS", 0); h, w = q.shape[:2]; m = np.zeros((h, w), np.uint8); cv2.fillPoly(m, [np.int32([(x * w, y * h) for x, y in ((0, .26), (.15, .08), (.5, -.02), (.68, .04), (.70, .20), (.655, .29), (.56, .36), (.48, .50), (.36, .70), (.27, .84), (0, .74))])], 255); q = q.copy(); q[..., 3] = np.minimum(q[..., 3], cv2.GaussianBlur(m, (0, 0), 1)); return q
def C024(t, d): im = soft("C-LAB", 6, .62); im = light(im, 640, 460, 380, (110, 210, 240), .3); im = dish(im, t); u = ease(seg(t, d * .35, d * .8)); im = spr(im, cloth(), 640 + 60 * u, 470 - 250 * u, 1.55, 10 * u); h = glove(); im = spr(im, h, 690 + 60 * u, 310 - 250 * u, 330 / h.shape[1], 6 * u); im = light(im, 640, 500, 260, (255, 250, 240), .35 * u); return cam(im, 1.05 + .10 * ease(t / d), 640, 420)
def C025(t, d):
    im = soft("C-LAB", 6, .62); im = light(im, 640, 460, 380, (255, 240, 230), .3); T = d * .40; u = back(seg(t, T, T + .3)); q = sp("Q-FACE", 3)
    im = P.draw(im, (380, 60, 900, 560), lambda dd, w: (dd.polygon(w(ell(640, 300, 190 * min(1.05, u), 190 * min(1.05, u))), fill=(206, 214, 226), outline=INK), dd.line(w(ell(640, 300, 190 * min(1.05, u), 190 * min(1.05, u))), fill=INK, width=int(6 * dd.S))), 2) if u > .05 else im; im = spr(im, q, 640, 300, 300 / q.shape[0] * u, 7 * osc(t, 1.3)) if u > .05 else im; im = dish(im, t)
    for i in range(7): v = (t * .9 + i * .29) % 1; im = spr(im, quick(70, 66), 480 + 54 * i, 500 - 120 * v, .3 + .5 * (1 - v), 0, min(1, 3 * (1 - v)))
    return label(cam(im, 1.05, 640, 380), t, "MERCURY AGAIN", y=960, t0=.12, size=112)
@functools.lru_cache(None)
def kidney(c=(176, 62, 66)): p = Pad(150, 210, 3); p.shape(bez([(96, 14), (136, 50), (140, 110), (120, 176), (78, 196), (44, 170), (52, 128), (76, 106), (52, 78), (52, 34)], 8), c, 6, (8, 9), .62, 1.3); p.line(bez([(66, 104), (30, 108), (10, 140)], 8, False), 9, (120, 40, 50)); return p.out()
def C026(t, d):
    im = lab(t); im = stand(im, scaled("C-BODY", 3, 560), 560, 800, 1.4 * osc(t, .8), 1, 0); im = front(im, "C-LAB", LAB_Y)
    for i in range(9): u = (t * .35 + i / 9) % 1; im = spr(im, blob(48, (196, 214, 200)), 560 + (i % 3 - 1) * 90 + 60 * math.sin(t + i), 470 - 420 * u, .8 + 1.5 * u, 0, .42 * (1 - u))
    r = cam(im, 1.05, 640, 370); k = back(seg(t, d * .20, d * .32)); r = over(over(r, turn(kidney(), 4 * osc(t, 1.), 1.5 * max(.05, k)), 1380, 420), turn(np.ascontiguousarray(kidney()[:, ::-1]), -4 * osc(t, 1.), 1.5 * max(.05, k)), 1660, 420) if k > .05 else r; q = back(seg(t, d * .5, d * .6)); r = over(r, turn(sparkle("?"), 6 * osc(t, 1.), 2.6 * q), 1520, 400) if q > .05 else r; return label(r, t, "NOT PROVEN", x=1500, y=760, t0=d * .62, size=104)
def C027(t, d):
    im = lab(t, 0); im = (cv2.GaussianBlur(im, (0, 0), 3) * .7).astype(np.uint8); im = light(im, 640, 420, 480, (90, 190, 255), .25); u = ease(seg(t, d * .22, d * .75)); im = shadow(im, 300 + 640 * u, 560, 170, 22, .5); im = spr(im, sp("PROP-CART", 3), 300 + 640 * u, 420 - 40 * math.sin(math.pi * u), 1.9, 5 * osc(t, 1.4)); im = spr(im, paper_(), 960 - 640 * u, 470 - 120 * math.sin(math.pi * u), 1.5, 10 * osc(t, 1.)); return label(cam(im, 1.04, 640, 390), t, "ONE RECIPE", y=940, t0=d * .6, size=100)
def skull(im, x, y, k, t, px=0., py=0., r=0., b=0.):
    s = sp("PROP-SKULL", 0); im = spr(im, s, x, y, k, r); return im
def C028(t, d):
    im = soft("C-LAB", 5, .66); im = light(im, 640, 420, 420, (90, 190, 255), .3); im = shadow(im, 860, 600, 190, 22, .5); im = skull(im, 900, 440 + 5 * abs(math.sin(t * 9)), 2.0, t, r=3 * math.sin(t * 17)); h = sp("C-HANDS", 2); im = spr(im, h, 430 + 10 * math.sin(t * 7), 430 + 6 * abs(math.cos(t * 7)), 470 / h.shape[1], 3 * math.sin(t * 7)); im = puffs(im, (t % .75), 430, 330, 7, 10, 60, (226, 232, 236), .75, .6); return label(cam(im, 1.05 + .06 * t / d, 640, 390), t, "HUMAN SKULL", y=930, t0=.3, size=112)
@functools.lru_cache(None)
def pin3(): p = Pad(90, 210, 3); p.shape([(41, 60), (49, 60), (46, 202), (44, 202)], (196, 202, 214), 3, (2, 2)); p.shape(ell(45, 40, 32, 32), (206, 36, 52), 5, (7, 8)); p.flat(ell(34, 28, 9, 6, -30), (255, 214, 214)); return p.out()
def pinned(im, t, T, k=2.6, y=400):
    v = seg(t, T - .22, T); hit = math.exp(-max(0, t - T) * 8) * (t > T); im = shadow(im, 640, y + 200, 230, 26, .6); im = skull(im, 640, y + 10 * hit, k, t, r=4 * hit * math.sin(t * 40)); return spr(im, pin3(), 640 + 6, y - 175 - 480 * (1 - v), 1.0, 8 + 10 * hit * math.sin(t * 45)) if v > 0 else im
def C029(t, d): im = soft("C-LAB", 8, .5); im = light(im, 640, 380, 400, (90, 190, 255), .4); T = d * .42; im = pinned(im, t, T); s = shake(t, T, 7); return label(cam(im, 1.02 + .10 * ease(t / d), 640 + s[0], 370 + s[1]), t, "REMEMBER THIS TOO", y=960, t0=T + .3, size=96)
# ================================================================ the Monday
def room(t, k=.86): return (fires(I("P-BEDROOM"), t, [(62, 212, 8, 16), (292, 230, 8, 16), (836, 230, 8, 16), (1200, 220, 8, 16)], 1.) * k).astype(np.uint8)
def dawn(im, k): return light(im, 1060, 250, 380, (170, 210, 255), k)
def C030(t, d): im = dawn(room(t, .72), .25 + .35 * ease(t / d)); im = dog(im, 520, 690, 150, 0 if t < d * .5 else t, sit=True); im = dog(im, 800, 700, 135, t, True, True); return label(cam(im, 1.02 + .10 * ease(t / d), 660, 370), t, "MONDAY, 2 FEBRUARY 1685", y=150, t0=.3, size=92)
def scrib(im, t, x, y, n=5):
    """Words that make no sense: tangled lines that leave his mouth."""
    def f(dd, q):
        for j in range(n):
            u = (t * .5 + j / n) % 1; X, Y = x + 40 + 330 * u, y - 60 * u + 26 * math.sin(j * 2.1); g = np.random.default_rng(j); k = (.4 + .7 * u); P_ = [(X + k * 46 * math.cos(a * g.uniform(1, 2.4) + j) * (.5 + .5 * math.sin(a * 1.7)), Y + k * 34 * math.sin(a * g.uniform(1.5, 3))) for a in np.linspace(0, 9, 60)]
            for c, w in ((INK, 9), ((250, 236, 190), 4)): dd.line(q(P_), fill=(*c, int(255 * min(1, 5 * u, 4 * (1 - u)))), width=int(w * dd.S), joint="curve")
    return P.draw(im, (max(0, x - 60), max(0, y - 220), min(1280, x + 480), min(720, y + 180)), f, 2)
def C031(t, d): im = dawn(room(t), .35); u = ease(seg(t, .0, d * .25)); im = stand(im, scaled("C-NIGHT", 1, 540), 640 - 130 * (1 - u), 716, 2.5 * osc(t, .8), 1 - .012 * abs(osc(t, 2.4))); im = dog(im, 330, 706, 140, t, sit=True); im = scrib(im, t, 690, 290); r = cam(im, 1.10, 680, 380); return over(r, turn(sparkle("?"), 8 * osc(t, 1.), 1.5 * back(seg(t, d * .5, d * .62))), 1560, 480) if t > d * .5 else r
def C032(t, d):
    im = dawn(room(t), .35); T = d * .30; u = seg(t, T, T + .42); hit = T + .42
    if u <= 0: im = stand(im, scaled("C-NIGHT", 1, 540), 640, 716, 5 * math.sin(t * 7))
    else: im = stand(im, scaled("C-NIGHT", 2, 540), 660, 716 + 170 * u * u, 24 * u * u, 1, 0) if u < 1 else im; im = puffs(im, t - hit, 700, 690, 12, 24, 130, (170, 180, 204))
    im = front(im, "P-BEDROOM", 719) if 0 else im; s = shake(t, hit, 15); im = dog(im, 330, 706, 140, t, sit=True); r = cam(im, 1.10, 660 + s[0], 380 + s[1]); return over(r, turn(tag3("THUD", 90, (150, 36, 44)), -8, 1.0), 1010, 700) if hit + .05 < t < hit + .8 else r
def C033(t, d): im = dawn(room(t), .3); u = ease(seg(t, 0, d * .42)); x = -140 + 700 * u; im = hop(im, scaled("DOC1", 0, 520), x, 712, t, 2.4, 3, u < 1); q = back(seg(t, d * .5, d * .62)); im = spr(im, sparkle("!"), x + 10, 130, q, 5 * osc(t, 1.4)) if q > 0 else im; im = dog(im, 960, 704, 140, t, True, True); return cam(im, 1.08 + .10 * ease(seg(t, d * .4, d)), 600, 380)
def drops(im, t, x, y0, y1, c=(120, 28, 44), n=3, f=1.):
    for i in range(n): u = (t * f + i / n) % 1; im = spr(im, drop(c), x, y0 + (y1 - y0) * u * u, .8, 0, min(1, 8 * (1 - u))) 
    return im
def C034(t, d):
    im = dawn(room(t, .8), .25); im = stand(im, scaled("C-NIGHT", 3, 440), 520, 706, 1.2 * osc(t, .7)); x = go(t, d, 1420, 905, 0, .3); im = hop(im, scaled("DOC1", 1, 500, True), x, 712, t, 2.4, 3, t < d * .3); b = sp("PROP-CART", 4); im = shadow(im, 720, 672, 80, 12, .5); im = drops(im, t, 720, 470, 630) if t > d * .4 else im; im = spr(im, b, 720, 650, 170 / b.shape[1]); return treat(cam(im, 1.10, 660, 390), t, 1)
# ---------------------------------------------------------------- the drawing of the body
@functools.lru_cache(None)
def bodyshape():
    S = 2; m = Image.new("L", (1280 * S, 720 * S)); d = ImageDraw.Draw(m); q = lambda Q: [(x * S, y * S) for x, y in Q]; d.polygon(q(ell(640, 132, 76, 88)), fill=255); d.rectangle([608 * S, 200 * S, 672 * S, 260 * S], fill=255)
    d.polygon(q(bez([(610, 238), (560, 250), (520, 270), (500, 330), (520, 420), (524, 520), (560, 560), (720, 560), (756, 520), (760, 420), (780, 330), (760, 270), (720, 250), (670, 238)], 8)), fill=255)
    for s in (-1, 1): L_ = q([(640 + s * 112, 288), (640 + s * 190, 380), (640 + s * 226, 480)]); d.line(L_, fill=255, width=54 * S, joint="curve"); [d.ellipse([x - 27 * S, y - 27 * S, x + 27 * S, y + 27 * S], fill=255) for x, y in L_]; d.rectangle([(640 + s * 62 - 42) * S, 540 * S, (640 + s * 62 + 42) * S, 700 * S], fill=255); d.ellipse([(640 + s * 78 - 56) * S, 668 * S, (640 + s * 78 + 56) * S, 712 * S], fill=255)
    m = np.array(m.resize((1280, 720), Image.LANCZOS)); e = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))); return m.astype(np.float32) / 255., e.astype(np.float32) / 255.
@functools.lru_cache(None)
def chart():
    r = np.random.default_rng(2); n = cv2.resize(r.normal(0, 1, (18, 32)).astype(np.float32), (1280, 720), interpolation=cv2.INTER_CUBIC); im = (np.float32([176, 212, 236])[None, None] * (1 + .03 * n)[..., None]).clip(0, 255).astype(np.uint8); Y, X = F.YY, F.XX; v = np.maximum(np.abs(X / 1280 - .5), np.abs(Y / 720 - .5)) * 2; im = (im * (1 - .30 * np.clip((v - .70) / .30, 0, 1) ** 1.6)[..., None]).astype(np.uint8); cv2.rectangle(im, (26, 26), (1254, 694), (60, 110, 160), 5, cv2.LINE_AA); return im
def body(t, level, col=(92, 176, 190), mood=0, look=(0., 0.), pale=0., kid=None, dirt=0., wob_=6., lay_=True):
    """The man of glass: filled up to `level` (y); mood 0 calm 1 surprised 2 weak."""
    m, e = bodyshape(); im = chart().astype(np.float32); sk = np.float32([200, 226, 244]) * (1 - .10 * pale) + np.float32([10, 4, -14]) * pale; e3, m3 = e[..., None], m[..., None]; im = im * (1 - e3) + np.float32([20, 10, 18]) * e3; f = np.zeros((720, 1280, 3), np.float32) + sk
    ys = level + wob_ * np.sin(F.XX / 34 + t * 5) + wob_ * .5 * np.sin(F.XX / 17 - t * 7); a = np.clip((F.YY - ys) / 2, 0, 1)[..., None]; c = np.float32(col); g = c * (1 + .10 * np.sin(F.YY / 26 + np.sin(F.XX / 40 + t) * 1.5)[..., None]); f = f * (1 - a) + g * a; b = np.exp(-((F.YY - ys - 4) / 4) ** 2)[..., None]; f = f + (255 - f) * b * .6
    im = (im * (1 - m3) + f * m3).clip(0, 255).astype(np.uint8); g_ = np.random.default_rng(1)
    if level < 650:
        for i in range(16): u = (t * g_.uniform(.15, .4) + g_.random()) % 1; x, y = 640 + g_.uniform(-100, 100), 690 - (690 - level) * u; cv2.circle(im, (int(x), int(y)), int(3 + 5 * g_.random()), (240, 250, 250), 2, cv2.LINE_AA) if m[int(y), int(x)] > .9 else None
    if dirt > 0:
        for i in range(int(22 * dirt)): x, y = 640 + 108 * math.sin(i * 2.4) * (.3 + .7 * ((i * .37) % 1)) + 5 * math.sin(t * 2 + i), 520 - 230 * ((i * .618) % 1) + 5 * math.sin(t * 1.6 + 2 * i); im = spr(im, cloudlet(i % 3), x, y, .62)
    if kid is not None: s, r = kid; im = spr(im, kidneyc(r), 590, 420, s, 3 * osc(t, 1.)); im = spr(im, kidneyc(r, True), 690, 420, s, -3 * osc(t, 1.))
    for i in range(18): a = math.radians(158 + 224 * i / 17); im = spr(im, curl(), 640 + 86 * math.cos(a), 128 + 92 * math.sin(a), .62, 40 * i)
    bk = bl(t, .7, 2.0) if mood != 2 else .45; im = eyes(im, [(612, 122, 15, 14 if mood != 1 else 19), (668, 122, 15, 14 if mood != 1 else 19)], tuple(int(x) for x in sk), *look, bk, pr=.5)
    def f_(dd, q):
        w = int(6 * dd.S)
        if mood == 1: dd.polygon(q(ell(640, 176, 13, 15)), fill=(96, 34, 44), outline=INK)
        else: dd.line(q(bez([(616, 176), (640, 188 if mood == 0 else 164), (664, 176)], 8, False)), fill=INK, width=w, joint="curve")
        dd.line(q([(640, 132), (650, 154), (636, 156)]), fill=INK, width=int(4 * dd.S), joint="curve")
    return P.draw(im, (570, 90, 710, 215), f_, 2)
@functools.lru_cache(None)
def curl(): p = Pad(80, 80, 2); p.shape(ell(40, 40, 32, 32), (96, 62, 52), 5, (6, 7), .62, 1.35); p.line([(40 + (22 - i) * math.cos(i * .5), 40 + (22 - i) * math.sin(i * .5)) for i in range(18)], 3, (46, 26, 30)); return p.out()
@functools.lru_cache(None)
def cloudlet(j): p = Pad(70, 56, 3); c = ((112, 106, 122), (96, 88, 106), (128, 118, 128))[j]; p.shape([(35 + (24 + 5 * math.cos(5 * a)) * math.cos(a), 28 + (17 + 4 * math.cos(5 * a)) * math.sin(a)) for a in np.linspace(0, 6.283, 40)[:-1]], c, 3, (4, 4), .7, 1.2); p.flat(ell(27, 25, 3, 4), (250, 246, 240)); p.flat(ell(42, 25, 3, 4), (250, 246, 240)); return p.out()
@functools.lru_cache(None)
def kidneyc(r, mir=False): s = kidney(((184, 62, 66), (150, 96, 92), (232, 90, 70))[r]); return np.ascontiguousarray(s[:, ::-1]) if mir else s
@functools.lru_cache(None)
def tap_():
    p = Pad(230, 170, 2); p.shape([(10, 64), (120, 64), (120, 100), (10, 100)], (214, 164, 66), 6, (4, 8)); p.shape([(110, 58), (176, 58), (200, 84), (200, 136), (160, 136), (160, 104), (110, 104)], (214, 164, 66), 6, (6, 8)); p.shape([(124, 30), (144, 30), (144, 62), (124, 62)], (190, 136, 50), 5); return p.out()
@functools.lru_cache(None)
def tapknob(): p = Pad(120, 50, 2); p.shape([(10, 14), (110, 14), (110, 36), (10, 36)], (178, 36, 48), 5, (4, 5)); return p.out()
def tap(im, t, open_, col=(190, 176, 92)):
    """On his side: a tap; what comes out falls into a bucket."""
    X, Y = 846, 470
    if open_ > .05: w = 15 * open_; im = P.draw(im, (X + 40, Y + 40, X + 130, 676), lambda dd, q: (dd.polygon(q([(X + 85 - w + 2 * math.sin(t * 20 + i), y) for i, y in enumerate(range(Y + 46, 668, 22))] + [(X + 85 + w + 2 * math.sin(t * 17 + i), y) for i, y in enumerate(range(660, Y + 44, -22))]), fill=col, outline=INK)), 2)
    im = spr(im, tap_(), X, Y, 1.); im = spr(im, tapknob(), X + 19, Y - 58, abs(math.cos(open_ * 1.2)) * .3 + .7, 70 * open_); b = sp("PROP-CART", 4); return spr(im, b, X + 88, 660, 180 / b.shape[1])
def C035(t, d): l = 690 - 300 * ease(seg(t, .3, d * .75)); im = body(t, l, look=(.7 * osc(t, .4), .6)); return label(cam(im, 1.0 + .05 * t / d, 640, 365), t, "BAD FLUIDS", x=1530, y=250, t0=d * .35, size=104)
def C036(t, d): l = 390 - 240 * ease(seg(t, .15, d * .8)); im = body(t, l, mood=1 if t > d * .45 else 0, look=(0, .9)); return label(cam(im, 1.05 + .08 * t / d, 640, 340), t, "TOO MUCH", x=1500, y=300, t0=.2, size=104)
def C037(t, d): T = d * .30; o = ease(seg(t, T, T + .3)); l = 150 + 470 * ease(seg(t, T + .1, d * .95)); im = body(t, l, mood=1 if t < T + .5 else 2, look=(.9, .8), pale=seg(t, T, d)); im = tap(im, t, o); im = spr(im, sp("HANDS1", 4), 860 + 260 * ease(seg(t, T + .4, T + .8)), 372, .9, -20 + 40 * o); return label(cam(im, 1.04, 680, 365), t, "LET IT OUT", x=420, y=250, t0=T, size=104)
def C057(t, d): u = back(seg(t, d * .32, d * .45)); r_ = 2 if (t * 3) % 1 < .5 else 0; im = body(t, 235, mood=0, look=(0, .8), kid=(max(.05, u) * .62, r_)); im = light(im, 640, 420, 150, (80, 170, 255), .4 * u); return label(cam(im, 1.0 + .35 * ease(seg(t, d * .3, d)), 640, 360 + 40 * ease(seg(t, d * .3, d))), t, "KIDNEYS", x=1560, y=300, t0=d * .5, size=104)
def arrow_in(im, t, x0, y0, x1, y1, s, n=4, f=.7):
    for i in range(n): u = (t * f + i / n) % 1; im = spr(im, s, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, .9, 0, min(1, 6 * u, 6 * (1 - u)))
    return im
def C058(t, d): im = body(t, 235, look=(-.8, .6), kid=(.62, 0)); im = arrow_in(im, t, 230, 300, 560, 410, drop((96, 170, 230)), 5); im = arrow_in(im, t, 720, 430, 1060, 560, cloudlet(0), 5); r = cam(im, 1.22, 640, 390); r = label(r, t, "WATER IN", x=370, y=300, t0=.2, size=84); return label(r, t, "DIRT OUT", x=1560, y=900, t0=d * .4, size=84)
def C059(t, d): im = body(t, 235, mood=2, look=(0, .8), kid=(.62, 1), dirt=ease(seg(t, .15, d * .9)), col=(112, 160, 168)); return cam(im, 1.22 + .10 * t / d, 640, 380)
def C060(t, d): l = 235 + 330 * ease(seg(t, .3, d * .95)); im = body(t, l, mood=2, look=(.9, .6), pale=seg(t, 0, d), kid=(.62 - .10 * seg(t, .5, d), 1), dirt=1., col=(112, 160, 168)); im = tap(im, t, 1.); im = hop(im, scaled("DOC1", 2, 400, True), 1090, 706, t, 2.2, 3); return cam(im, 1.10, 690, 390)
# ================================================================ the bed
KING = dict(ok=True, face=(643, 285, 100, 130), eyes=[(610, 256, 18, 15), (678, 256, 18, 15)], y=250, head=[(643, 142), (598, 149), (566, 188), (559, 248), (543, 248), (539, 275), (556, 318), (575, 326), (590, 362), (610, 386), (643, 393), (676, 386), (696, 362), (712, 326), (730, 318), (739, 275), (736, 248), (719, 248), (714, 188), (688, 149)])                     # tuned to the picture when it is there
def bedset(t, bald=False, pale=0., look=(0., 0.), b=0., green=0., thin=0.):
    n = "C-BEDS" if bald else "C-BEDW"; im = warp(I(n), [(640, 470, 170, 120, 0, 2.5 * osc(t, .45)), (KING["face"][0], KING["face"][1], 110, 120, 1.5 * osc(t, .4), 1.2 * osc(t, .6))]); im = eyes(im, KING["eyes"], SK_C, *look, b, pr=.48) if KING.get("ok") else im
    if pale or green: x, y, rx, ry = KING["face"]; g = np.exp(-(((F.XX - x) / rx) ** 2 + ((F.YY - y) / ry) ** 2) * 1.3)[..., None] * max(pale, green); l = im.astype(np.float32).mean(2, keepdims=True); c = np.float32([1.10, 1.06, .98]) if not green else np.float32([.80, 1.16, .92]); im = (im * (1 - .6 * g) + (l * c + 10) * .6 * g).clip(0, 255).astype(np.uint8)
    if thin:                                                                      # only the king gets thin; the picture beside him opens up without folding
        x = F.XX - 640; K = 1 + 1.15 * thin * np.clip((F.YY - 110) / 60, 0, 1); a_ = np.abs(x); w_, W_ = 92., 420.; s_ = np.where(a_ < w_, a_ * K, np.where(a_ < W_, w_ * K + (a_ - w_) * (W_ - w_ * K) / (W_ - w_), a_)); im = cv2.remap(im, (640 + np.sign(x) * s_).astype(np.float32), F.YY, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    return im
def doc(im, j, x, t, h=520, y=760, on=False, mir=False, r=2.): n, i = DR[j]; return hop(im, scaled(n, i, h, mir), x, y, t + j * .37, 2.4, 3) if on else stand(im, scaled(n, i, h, mir), x, y, r * osc(t, .7, j), 1, 0)
def enter(t, a, x0, x1, dt=.6): u = seg(t, a, a + dt); return x0 + (x1 - x0) * ease(u), 0 < u < 1
def C038(t, d):
    b = 1 - ease(seg(t, .25, .5)); im = bedset(t, look=(.5 * osc(t, .8), 0), b=b); h = t > .6
    for j, x in ((0, 190), (4, 330), (6, 960), (7, 1110)): im = doc(im, j, x, t, 500, 770 - 26 * abs(math.sin(t * 8 + j)) * h, r=5)
    im = confetti(im, t, 40) if h else im; return cam(im, 1.05, 640, 370)
def C039(t, d):
    im = bedset(t, look=(-.7, 0), b=bl(t, 1.2)); u = back(seg(t, d * .22, d * .36)) * (1 - ease(seg(t, d * .66, d * .78))); s = sp("HANDS1", 7); im = spr(im, s, 1010, 330 + 330 * (1 - u), 1.0, 3 * osc(t, 2.)) if u > .03 else im; v = ease(seg(t, d * .5, d * .66)); im = spr(im, sp("HANDS1", 4), 1010, 180 - 300 * (1 - v) + 330 * ease(seg(t, d * .66, d * .78)), .9, 30) if v > 0 else im
    for j, x in ((0, 190), (4, 330), (6, 960), (7, 1120)): im = doc(im, j, x, t, 500, 770, r=1)
    r = cam(im, 1.08, 680, 380); return label(r, t, "JUST A QUESTION", x=960, y=960, t0=d * .30, t1=d * .8, size=84)
def money(t, d, x): im = soft("P-BEDROOM", 6, .7); im = light(im, 640, 400, 420, (90, 190, 255), .25); im = stand(im, scaled("DOC1", 0, 560), 400, 716, 2 * osc(t, .8)); im = spr(im, sp("HANDS1", 1), 620, 520, .9, 3 * osc(t, 1.1)); im = stand(im, scaled("PROP-CART", 1, 230), x, 640, 2 * math.sin(t * 20) * (0 if abs(x - 900) < 2 else 1)); return spr(im, tag3("1000 POUNDS", 48, (150, 36, 44)), x, 370, 1, 2 * osc(t, .8))
def C040(t, d): return cam(money(t, d, 900 + 620 * (1 - ease(seg(t, .1, d * .6)))), 1.05 + .05 * t / d, 650, 400)
def C041(t, d): im = money(t, d, 900 + 760 * ease(seg(t, .1, d * .45))); im = spr(im, moth(int(t * 16) % 2), 640 + 60 * math.sin(t * 3.1), 400 + 34 * math.sin(t * 4.7), .8, 20 * math.sin(t * 3)) if t > d * .45 else im; return cam(im, 1.10, 620, 400)
def C042(t, d):
    im = I("P-GARDEN")
    for j in (4, 2, 6, 0, 7, 3, 1, 5): im = doc(im, j, 1360 + 170 * ((j * 3) % 8) - 760 * t, t, 380 + 14 * (j % 3), 690 + 6 * (j % 4), True, True)
    return cam(im, 1.08, 640, 400)
@functools.lru_cache(None)
def candle(on): p = Pad(90, 190, 2); p.shape([(28, 80), (62, 80), (62, 180), (28, 180)], (240, 228, 200), 5, (6, 6), .8, 1.03); p.line([(45, 80), (45, 64)], 4); on and (p.shape(bez([(45, 6), (62, 38), (58, 60), (45, 68), (32, 60), (28, 38)], 6), (250, 176, 60), 4, (4, 4), .8, 1.2), p.flat(ell(45, 48, 8, 14), (255, 240, 170))); return p.out()
def C043(t, d):
    im = soft("P-BEDROOM", 3, .72)
    for i, j in enumerate((4, 1, 6, 0, 7)):
        x = 180 + 230 * i; T = .15 + .30 * i; im = doc(im, j, x, t, 440, 716); y = 716 - 440 * scaled(*DR[j], 440).shape[0] / 440 - 70
        if t > T: q = back(seg(t, T, T + .25)); im = light(im, x, y, 130, (90, 200, 255), .45); im = spr(im, candle(True), x, y + 5 * osc(t, 1.2, i), .8 * q)
    return cam(im, 1.05, 640, 380)
def C044(t, d): im = bedset(t, pale=ease(seg(t, .2, d)), look=(.9, .7), b=bl(t, 1.1)); x, m = enter(t, 0, 1400, 1040, .5); im = doc(im, 1, x, t, 540, 770, m, True); b = sp("PROP-CART", 4); im = drops(im, t, 860, 420, 560, n=3) if t > .6 else im; im = spr(im, b, 860, 600, 210 / b.shape[1]); return treat(cam(im, 1.06, 680, 390), t, 2)
def C045(t, d): im = bedset(t, look=(-.9, .7), green=ease(seg(t, d * .3, d * .8)), b=bl(t, .9)); x, m = enter(t, 0, -160, 270, .5); im = doc(im, 0, x, t, 560, 770, m); b = sp("PROP-CART", 6); im = stand(im, scaled("PROP-CART", 6, 250), 990, 716, 3 * math.sin(t * 9) * (t > .5)); return treat(cam(im, 1.06, 620, 390), t, 3)
def C046(t, d): im = bedset(t, look=(.95, .2), b=bl(t, 1.5)); x, m = enter(t, 0, 1420, 1030, .5); im = doc(im, 3, x, t, 560, 765, m); q = back(seg(t, d * .55, d * .7)); im = spr(im, sparkle("!"), 760, 120, q, 6 * osc(t, 2)) if q > 0 else im; return treat(cam(im, 1.06 + .08 * ease(t / d), 700, 380), t, 4)
def C047(t, d): im = bedset(t, pale=.8, thin=back(seg(t, d * .30, d * .55)), look=(0, 0), b=bl(t, d * .75)); return label(cam(im, 1.08 + .06 * t / d, 640, 370), t, "EMPTY", y=960, t0=d * .5, size=116)
def C048(t, d):
    T = d * .52; im = bedset(t, bald=t > T, look=(0, -.9), pale=.6, b=bl(t, .4)); u = seg(t, .1, d * .85); im = spr(im, razor(), 470 + 330 * u, 150 + 26 * math.sin(t * 16), 1.1, -20 + 12 * math.sin(t * 16)); g = np.random.default_rng(4)
    for i in range(16): a = .25 + .06 * i; v = t - a; im = spr(im, tuft(), 480 + 330 * a / d + g.uniform(-60, 60), 190 + 420 * v * v + 40 * v, g.uniform(.5, 1.), 300 * v + 40 * i) if 0 < v < 1.2 else im
    return treat(cam(im, 1.10, 640, 350), t, 5)
@functools.lru_cache(None)
def razor(): p = Pad(320, 130, 2); p.shape([(120, 30), (306, 22), (312, 62), (120, 66)], (200, 208, 220), 5, (2, 9), .7, 1.2); p.shape(bez([(12, 116), (40, 70), (100, 40), (134, 36), (136, 62), (90, 78), (40, 122)], 6), (92, 50, 40), 5, (4, 6)); return p.out()
@functools.lru_cache(None)
def tuft(): p = Pad(70, 60, 2); [p.line(bez([(10 + 9 * i, 50), (24 + 8 * i, 20), (40 + 4 * i, 30), (30 + 5 * i, 44)], 8, False), 5, (24, 16, 26)) for i in range(4)]; return p.out()
def C049(t, d):
    s = 3 * math.sin(t * 50) * seg(t, .3, .6); im = bedset(t, True, look=(0, -.8), b=.6 * (math.sin(t * 9) > .4)); x, m = enter(t, 0, 1420, 1040, .5); im = doc(im, 7, x, t, 560, 765, m, False)
    for i in range(10): u = (t * .8 + i / 10) % 1; im = spr(im, blob(48, (226, 230, 234)), KING["face"][0] + (i % 3 - 1) * 46 + 20 * math.sin(t * 3 + i), KING["y"] - 110 - 190 * u, .35 + .8 * u, 0, .75 * (1 - u))
    return treat(cam(im, 1.10, 680 + s, 380), t, 6)
@functools.lru_cache(None)
def goat(h, mir=False):
    """The goat without the white sticker rim round it."""
    s = sp("PROP-HORSE2", 2).copy(); s[..., 3] = cv2.GaussianBlur(cv2.erode(s[..., 3], cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (GP, GP))), (0, 0), .7); k = h / s.shape[0]; s = cv2.resize(s, None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC); return np.ascontiguousarray(s[:, ::-1]) if mir else s
GP = 9
def C050(t, d): im = soft("P-BEDROOM", 5, .72); im = light(im, 420, 380, 300, (90, 190, 255), .3); x = go(t, d, 1420, 940, 0, .45); im = stand(im, goat(330, True), x, 690 - 9 * abs(math.sin(t * 9)), 3 * math.sin(t * 9)) if t < d * .45 else stand(im, goat(330, True), x, 690, 3 * math.sin(t * 9) * math.exp(-(t - d * .45) * 2)); h = sp("C-HANDS", 6); im = spr(im, h, 400, 470 + 300 * (1 - back(seg(t, .15, .5))), 380 / h.shape[1], 2 * osc(t, .9)); return treat(cam(im, 1.04, 640, 390), t, 7)
@functools.lru_cache(None)
def tophat(): p = Pad(260, 220, 2); p.shape([(66, 14), (194, 14), (186, 168), (74, 168)], (52, 38, 58), 6, (9, 8), .62, 1.5); p.shape([(70, 126), (190, 126), (187, 160), (73, 160)], (150, 36, 48), 5); p.shape(ell(130, 180, 118, 24), (52, 38, 58), 6, (6, 7), .62, 1.5); return p.out()
def C051(t, d):
    im = soft("P-BEDROOM", 5, .72); im = light(im, 640, 380, 380, (90, 190, 255), .32); g = 3 * osc(t, .7); s = goat(480); im = stand(im, s, 640, 706, g); u = seg(t, .25, .55); hx = GOAT[0]; im = spr(im, tophat(), 640 + hx + g * 6, 706 - 480 * GOAT[1] - 420 * (1 - u * u), .62, -6 + g + 12 * math.exp(-max(0, t - .55) * 5) * math.sin(t * 25)) if u > 0 else im; im = eye(im, 0, 0, 1, 1) if 0 else im
    return label(cam(im, 1.08 + .05 * t / d, 640, 380), t, "NOT A DOCTOR", y=960, t0=d * .5, size=108)
GOAT = (-118, .98)
def C052(t, d):
    im = bedset(t, True, look=(-.9 if t < d * .5 else .9, 0), pale=.5, b=bl(t, d * .45, d * .8))
    for i, (j, x) in enumerate(((0, 250), (6, 1040), (4, 120), (7, 1160), (2, 370), (5, 930))): X, m = enter(t, d * .32 + .16 * i, -200 if x < 640 else 1480, x, .45); im = doc(im, j, X, t, 520 - 20 * (i // 2), 775, m)
    return cam(im, 1.05, 640, 370)
def C053(t, d): im = soft("P-BEDROOM", 7, .55); im = light(im, 640, 380, 330, (90, 200, 255), .5); im = P.draw(im, (300, 480, 980, 690), lambda dd, q: (dd.polygon(q(bez([(330, 590), (360, 530), (640, 510), (920, 530), (950, 590), (920, 660), (640, 680), (360, 660)], 8)), fill=(126, 28, 52)), dd.line(q(bez([(330, 590), (360, 530), (640, 510), (920, 530), (950, 590), (920, 660), (640, 680), (360, 660), (330, 590)], 8)), fill=INK, width=int(6 * dd.S))), 2); s = sp("DOC1", 1) if 0 else flask(); im = spr(im, s, 640, 420 - 200 * (1 - ease(seg(t, .1, .8))), 1.15, 2 * osc(t, .6)); return cam(im, 1.05 + .22 * ease(t / d), 640, 400)
@functools.lru_cache(None)
def flask(): p = Pad(190, 250, 2); p.shape([(76, 40), (114, 40), (114, 96), (156, 150), (160, 210), (140, 236), (50, 236), (30, 210), (34, 150), (76, 96)], (186, 216, 206), 6, (9, 10), .7, 1.2, .02); p.shape([(40, 168), (150, 168), (152, 208), (136, 228), (54, 228), (38, 208)], (176, 96, 54), 4, (8, 8), .7, 1.2); p.shape([(72, 14), (118, 14), (114, 44), (76, 44)], (150, 100, 60), 5); p.flat(ell(60, 176, 7, 22, 8), (250, 252, 246)); return p.out()
def C054(t, d): im = soft("P-BEDROOM", 7, .5); im = light(im, 420, 380, 330, (90, 190, 255), .4); u = back(seg(t, .1, .45)); q = sp("C-FACE", 2 if t < d * .5 else 1); im = spr(im, sp("PROP-SKULL", 0), 420, 400 + 500 * (1 - u), 2.2, 2 * osc(t, .8)); im = spr(im, pin3(), 426, 262 + 500 * (1 - u), .9, 6 + 2 * osc(t, .8)); im = spr(im, q, 930, 400, 440 / q.shape[0], 2 * osc(t, .7)); return label(cam(im, 1.04 + .05 * t / d, 650, 380), t, "HIS OWN RECIPE", y=970, t0=d * .45, size=100)
def C055(t, d):
    im = soft("P-BEDROOM", 7, .5); im = light(im, 560, 380, 330, (90, 200, 255), .4); h = sp("C-HANDS", 1); im = spr(im, h, 520, 210 + 5 * osc(t, 3), 360 / h.shape[1], 3 * osc(t, 2)); im = drops(im, t, 520, 330, 600, (196, 120, 70), 4, 1.6); b = sp("PROP-CART", 4); im = spr(im, b, 520, 630, 260 / b.shape[1]); n = int(1 + 39 * ease(seg(t, .15, d * .85))); r = cam(im, 1.03, 640, 380); r = over(r, turn(tot12(n), 3 * osc(t, 1.), 1.05), 1380, 480); return label(r, t, "DROPS", x=1380, y=770, t0=.2, size=100)
WINB = (1000, 20, 1130, 300)                                                       # the window of the bedroom
def C056(t, d):
    k = 4 * min(.999, t / (d * .94)); n = int(k); u = k - n; im = room(t, .80); day = u < .55; v = u / .55 if day else (u - .55) / .45; x, y = 1012 + 72 * v, 180 - 90 * math.sin(math.pi * v); s = blob(48, (110, 214, 255) if day else (240, 230, 226)); m = winmask(); q = spr(im, s, x, y, .42); im = np.where(m, q, im); im = light(im, 1050, 260, 420, (120, 210, 255) if day else (255, 180, 120), .5 if day else .18); im = im if day else (im * np.float32([.78, .62, .58])).astype(np.uint8); g = headbed(im, t, 2); r = cam(g, 1.06, 660, 370); return over(r, turn(tag3(f"DAY {n + 1}", 110, (84, 20, 48)), 5 * math.exp(-u * 9)), 420, 250)
@functools.lru_cache(None)
def winmask(): return (P.pmask([(1000, 70), (1040, 26), (1080, 26), (1096, 60), (1096, 300), (1000, 300)]) > 128)[..., None]
def headbed(im, t, e=1):
    """The sick king small in the big bed of the empty room."""
    s = bald() if BALD() else sp("C-FACE", e); im = spr(im, s, 640, 318, 92 / s.shape[0], 2 * osc(t, .4)); return im
def BALD(): return os.path.exists(f"{I_}C-BEDS.jpg") and "head" in KING
@functools.lru_cache(None)
def bald(): c = lay("C-BEDS", KING["head"], 5); a = c[..., 3]; ys, xs = np.where(a > 20); q = c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; o = np.where(q[..., 3:] > 1, q[..., :3] / np.maximum(q[..., 3:] / 255, 1e-3), 0).clip(0, 255); return np.ascontiguousarray(np.dstack([o[..., ::-1], q[..., 3]]).astype(np.uint8))
def C061(t, d):
    im = soft("P-BEDROOM", 4, .7); im = light(im, 640, 380, 400, (90, 190, 255), .28); u = ease(seg(t, .05, .6)); a = 380 - 300 * (1 - u); b = 900 + 300 * (1 - u); im = hop(im, scaled("DOC2", 0, 560), a, 712, t, 2.4, 3, u < 1); s = scaled("DOC2", 2, 520); im = hop(im, s, b, 712, t + .2, 2.4, 3, u < 1); im = spr(im, sp("PROP-SKULL", 0), b - 4, 712 - 520 + 92, 1.0, 3 * osc(t, 1.2)); im = spr(im, tophat(), b - 2, 712 - 520 - 36, .72, -4 + 3 * osc(t, 1.2)); q = 14 * math.sin(t * 13) * (t > .7); im = spr(im, sp("HANDS1", 1), 700, 440 + q, .72, 6) if t > .55 else im; im = spr(im, np.ascontiguousarray(sp("HANDS1", 1)[:, ::-1]), 575, 440 + q, .72, -6) if t > .55 else im
    return label(cam(im, 1.05, 640, 380), t, "THANKS, COLLEAGUE", y=965, t0=d * .45, size=96)
# ================================================================ the goodbye
def court(im, t, n=6, x0=110, k=.8, sad=True):
    for i, (nm, j) in enumerate((("COURT3", 3), ("COURT3", 4), ("COURT3", 0), ("COURT3", 1), ("DOC1", 0), ("DOC2", 2))[:n]): x = (x0 + 120 * i) if i < 3 else 1280 - x0 - 120 * (i - 3); q = tint_(scaled(nm, j, 400), k); im = stand(im, q, x, 712, 1.2 * osc(t, .4, i))
    return im
def C062(t, d): im = room(t, .62 - .10 * t / d); im = headbed(im, t); im = court(im, t); im = dog(im, 500, 700, 120, 0, sit=True); im = dog(im, 780, 700, 115, 0, True, True); return label(cam(im, 1.03 + .10 * ease(t / d), 640, 370), t, "THURSDAY EVENING", y=965, t0=.4, size=96)
def C063(t, d):
    im = room(t, .6); im = headbed(im, t); w = t > d * .28
    for i, (n, j) in enumerate((("COURT3", 3), ("COURT3", 4), ("COURT3", 1), ("DOC1", 0), ("DOC2", 0), ("DOC2", 2))): x = 1010 - 130 * i - 900 * max(0, t - d * .28 - .05 * (5 - i)); im = hop(im, tint_(scaled(n, j, 390, True), .8), x, 706, t + i * .3, 2.4, 3, w)
    im = stand(im, scaled("C-JAMES", 0, 520), 1080, 716, 2 * bump(t, .3, .2)); return cam(im, 1.05, 660, 380)
def oldpriest(im, x, t, h=430, on=True, y=704): im = walk(im, "C-PRIEST", 2, h, x, y, t, 1.3, mir=True, hip=.70) if on else stand(im, scaled("C-PRIEST", 2, h, True), x, y, .8 * osc(t, .5)); return light(im, x + 90, y - 170, 190, (80, 190, 255), .45)
def C064(t, d): im = room(t, .42); im = headbed(im, t); k = ease(seg(t, .2, .8)); im = light(im, 180, 420, 170, (120, 200, 255), .5 * k); u = seg(t, .5, d); im = oldpriest(im, 130 + 270 * u, t, on=True); return cam(im, 1.10 + .14 * ease(t / d), 480, 400)
def C065(t, d):
    r = light(table(t), 960, 540, 760, (90, 180, 255), .22); T = d * .30
    def pic(i, tint): im = soft("P-NAVE", 9, .5); im = light(im, 640, 330, 330, (90, 180, 255), .45); s = scaled("C-PRIEST", i, 620); im = stand(im, s, 640, 760, 1.2 * osc(t, .6, i), 1, 0); r_ = cam(im, 1., 640, 360)[60:960, 226:1693]; return tintall(r_, (.74, .95, 1.12), .5) if tint else r_
    u = back(seg(t, 0, .35)); r = over(r, turn(framed(pic(0, True)), -2, .92), 500 - 900 * (1 - u), 480); v = back(seg(t, T, T + .35)); r = over(r, turn(framed(pic(3, False)), 2, .92), 1430 + 900 * (1 - v), 480) if v > 0 else r
    r = label(r, t, "1651", x=500, y=860, t0=.35, size=104); return label(r, t, "33 YEARS LATER", x=1430, y=860, t0=T + .35, size=88)
def framed(im): f = A.Z.frame_().copy(); q = cv2.resize(im, (880, 540), interpolation=cv2.INTER_AREA)[..., ::-1]; f[36:576, 36:916, :3] = q; f[36:576, 36:916, 3] = 255; cv2.rectangle(f, (36, 36), (915, 575), (*INK, 255), 5); return f
def C066(t, d): h = sp("C-HANDS", 4); u = ease(seg(t, .2, d * .85)); im = hole(t, 1, lambda b: b); im = spr(im, h, 640, 470 - 170 * u, 430 / max(h.shape[:2]), 4 * math.sin(t * 6) * (1 - u)); return tintall(cam(im, 1.14, 640, 340), (.74, .95, 1.12), .45)
def C067(t, d): im = cv2.GaussianBlur(bedset(t, True), (0, 0), 9); im = (im * .62).astype(np.uint8); im = light(im, 640, 420, 330, (90, 190, 255), .45 + .04 * osc(t, .8)); h = sp("C-HANDS", 3); u = ease(seg(t, 0, .7)); im = spr(im, h, 640, 430 + 60 * (1 - u) + 3 * osc(t, .5), 560 / h.shape[1], 1.2 * osc(t, .4)); return cam(im, 1.02 + .10 * ease(t / d), 640, 400)
def C068(t, d): im = bedset(t, True, look=(.3 * osc(t, .4), 0), b=bl(t, .8, 1.9)); im = court(im, t, 6, 60, .55); return cam(im, 1.15 + .25 * ease(t / d), 640, 330)
def C069(t, d):
    im = bedset(t, True, look=(-.6 if t < d * .5 else .6, 0), b=bl(t, 1.6))
    for i, (n, j, x) in enumerate((("COURT3", 3, 200), ("COURT3", 0, 330), ("COURT3", 4, 960), ("DOC2", 2, 1110))): im = stand(im, scaled(n, j, 640 if n == "DOC2" else 440), x + 9 * math.sin(t * 10 + i) * (t > d * .55), 950 if n == "DOC2" else 745, 3 * math.sin(t * 10 + i) * (t > d * .55), 1, 0)
    r = cam(im, 1.05, 640, 380); return say(r, t, "SORRY THIS IS|TAKING SO LONG.", 1010, 300, .25, d * .62, 66, True) if t < d * .75 else say(r, t, "NO, NO!", 520, 330, d * .72, size=80)
@functools.lru_cache(None)
def roll_(L): p = Pad(150, L, 1); p.shape([(10, 4), (140, 4), (140, L - 6), (10, L - 6)], (244, 232, 202), 5, (5, 5), .85, 1.03); [p.line([(28, 30 + 26 * i), (60 + 60 * ((i * 7) % 3) / 2, 30 + 26 * i)], 5, (120, 80, 90)) for i in range(int((L - 40) / 26))]; [p.flat(ell(124, 30 + 26 * i, 6, 6), (206, 36, 60)) for i in range(int((L - 40) / 26))]; return p.out()
def C070(t, d):
    im = room(t, .74); im = headbed(im, t); u = ease(seg(t, d * .28, d * .95)); im = stand(im, scaled("C-JAMES", 1, 530), 430, 712, 1.6 * osc(t, .8)); im = P.draw(im, (560, 600, 1280, 716), lambda dd, q: (dd.polygon(q([(590, 640), (590 + 690 * u, 640 + 10 * u), (590 + 700 * u, 694), (580, 690)]), fill=(244, 232, 202)), dd.line(q([(590, 640), (590 + 690 * u, 640 + 10 * u), (590 + 700 * u, 694), (580, 690), (590, 640)]), fill=INK, width=int(5 * dd.S)), [dd.line(q([(x, 652), (x - 4, 682)]), fill=(120, 80, 90), width=int(4 * dd.S)) for x in range(610, int(590 + 690 * u) - 20, 22)]), 2) if u > .03 else im
    im = spr(im, coil(), 590 + 696 * u, 662, .8, 700 * u) if u > .01 else im; return cam(im, 1.05, 680, 400)
@functools.lru_cache(None)
def coil(): p = Pad(110, 110, 2); p.shape(ell(55, 55, 46, 46), (240, 226, 192), 5, (6, 7), .75, 1.05); p.line([(55 + (40 - 1.3 * i) * math.cos(i * .5), 55 + (40 - 1.3 * i) * math.sin(i * .5)) for i in range(28)], 3, (120, 90, 80)); return p.out()
def C071(t, d): im = room(t, .55); im = light(im, 420, 380, 260, (100, 190, 255), .4); u = ease(seg(t, 0, d * .4)); im = stand(im, scaled("C-BROTHER", 3, 500), 200 + 260 * u, 712, 1.4 * osc(t, .5)); im = headbed(im, t); return label(cam(im, 1.10 + .10 * ease(t / d), 520, 400), t, "NELL GWYN, ACTRESS", x=1000, y=965, t0=d * .35, size=88)
@functools.lru_cache(None)
def paid(): p = Pad(420, 170, 2); p.line([(14, 14), (406, 14), (406, 156), (14, 156), (14, 14)], 12, (178, 30, 44)); p.text(210, 88, "PAID", 130, (178, 30, 44)); return p.out()
def C072(t, d):
    im = soft("P-BEDROOM", 3, .8); im = light(im, 640, 400, 460, (90, 190, 255), .28); T = d * .42; x = go(t, d, -120, 330, 0, .35); im = hop(im, scaled("C-JAMES", 2, 520), x, 712, t, 2., 2, t < d * .35); im = stand(im, scaled("C-BROTHER", 4 if t > T else 3, 500), 900, 712, (4 if t > T else 1) * osc(t, 1.6)); r = cam(im, 1.05, 640, 390); q = seg(t, T, T + .16); return over(r, turn(paid(), -12, 1.8 - .8 * q), 1000, 250, min(1, 2 * q)) if q > 0 else r
def C073(t, d): u = ease(seg(t, d * .25, d * .85)); im = (I("C-SUN") * (.30 + .70 * u)).astype(np.uint8); im = light(im, 957, 218, 420, (110, 210, 255), .35 * u); im = curtain2(im, u); im = hop(im, scaled("SERV", 2, 420) if 0 else scaled("COURT3", 3, 430), 1230 + 160 * u, 712, t, 2., 2, 0 < u < 1); return cam(im, 1.04, 640, 360)
def curtain2(im, u): c = curt(); w = int(300 * (1 - u)); im = im.copy(); w > 4 and im.__setitem__((slice(0, 720), slice(800 - 0, 800 + w)), cv2.resize(c, (w, 720), interpolation=cv2.INTER_AREA)); w > 4 and im.__setitem__((slice(0, 720), slice(1280 - w, 1280)), cv2.resize(c, (w, 720), interpolation=cv2.INTER_AREA)[:, ::-1]); return im
def C074(t, d): im = light(I("C-SUN"), 957, 218, 460, (110, 210, 255), .28 + .10 * ease(t / d)); im = motes(im, t); return cam(im, 1.12 + .30 * ease(t / d), 640 - 130 * ease(t / d), 360 - 20 * ease(t / d))
def motes(im, t, n=30):
    g = np.random.default_rng(5); o = im.copy()
    for i in range(n): x = (g.uniform(0, 1280) + 16 * t * g.uniform(-1, 1)) % 1280; y = (g.uniform(0, 720) - 10 * t) % 720; cv2.circle(o, (int(x), int(y)), 2 + i % 2, (190, 236, 255), -1, cv2.LINE_AA)
    return cv2.addWeighted(o, .55, im, .45, 0)
CLK = (638, 321, 122)                                                              # centre and radius of the empty dial, tuned to the picture
def clock(im, t, hour, minute, tick_=True):
    x, y, R = CLK; mm = minute + (int(t * 1) if tick_ else 0) / 60.
    def f(dd, q):
        for i in range(12): a = i * math.pi / 6; r0 = R * (.80 if i % 3 else .74); dd.line(q([(x + r0 * math.sin(a), y - r0 * math.cos(a)), (x + R * .92 * math.sin(a), y - R * .92 * math.cos(a))]), fill=INK, width=int((9 if i % 3 == 0 else 5) * dd.S))
        for a, L, w in (((hour + mm / 60) * math.pi / 6, .48, 15), (mm * math.pi / 30, .72, 9)): dd.line(q([(x - 16 * math.sin(a), y + 16 * math.cos(a)), (x + R * L * math.sin(a), y - R * L * math.cos(a))]), fill=INK, width=int(w * dd.S))
        if tick_: s = int(t * 2) * math.pi / 30 + 3.4; dd.line(q([(x - 22 * math.sin(s), y + 22 * math.cos(s)), (x + R * .84 * math.sin(s), y - R * .84 * math.cos(s))]), fill=(178, 36, 48), width=int(4 * dd.S))
        dd.polygon(q(ell(x, y, 13, 13)), fill=(200, 150, 60), outline=INK)
    return P.draw(im, (int(x - R), int(y - R), int(x + R), int(y + R)), f, 2)
def C075(t, d): im = clock(I("C-CLOCK"), t, 7, 12); h = sp("C-HANDS", 5); u = back(seg(t, .15, .5)); im = spr(im, h, CLK[0] + 152 + 420 * (1 - u), CLK[1] + 68, 300 / h.shape[1], 16 * math.sin(max(0, t - .55) * 8) * (t > .55)); return cam(im, 1.04 + .06 * t / d, 660, 360)
def C076(t, d): im = clock(I("C-CLOCK"), t, 11, 45, True); im = light(im, 640, 330, 380, (120, 210, 255), .12); T = d * .55; k = ease(seg(t, T, d)); return (cam(im, 1.02 + .22 * ease(t / d), 640, 340) * (1 - .45 * k)).astype(np.uint8)
# ================================================================ cards
def C077(t, d): u = back(seg(t, 0, .4)); r = light(table(t), 520, 540, 620, (90, 180, 255), .36); r = over(r, turn(lc("C"), 5 * (1 - u) + 2.2 + .8 * osc(t, .5), 1.52), 520, 560 - 700 * (1 - u)); return deal(r, t)
def C078(t, d): return one(t, d, "silly", 8, C051(.8 + t, 99.)[60:960, 226:1693], 1)
@functools.lru_cache(None)
def spoon2(): p = Pad(230, 420, 2); p.shape([(102, 180), (128, 180), (134, 408), (96, 408)], (196, 204, 216), 5, (4, 6), .7, 1.2); p.shape(ell(115, 104, 88, 96), (196, 204, 216), 6, (10, 11), .62, 1.25); p.shape(ell(115, 100, 66, 74), (232, 236, 242), 4, (6, 7), .8, 1.05); p.text(115, 104, "2", 130, (178, 36, 48), ink=4); return p.out()
def C079(t, d):
    r = light(table(t), 960, 540, 760, (90, 180, 255), .28); T = d * .20
    for i in range(4): u = back(seg(t, T + .28 * i, T + .28 * i + .28)); r = over(r, turn(spoon2(), (-6, -2, 2, 6)[i] + 3 * osc(t, .9, i), 1.05), 420 + 360 * i, 560 + 760 * (1 - min(1.05, u))) if u > 0 else r
    r = over(r, turn(big("silly", 8), -4, .60 * (1 - .25 * ease(seg(t, 0, .4)))), 960, 210) if 0 else r; r = label(r, t, "4 x 2 = 8", y=930, t0=d * .55, size=120)
    for i, j in enumerate((4, 6)): s = sp(*DR[j]); u = ease(seg(t, .1, .6)); n = 1 + 0; r = over(r, turn(s, 4 * math.sin(t * 7) * (t > d * .5), 640 / s.shape[0]), (130, 1790)[i] + (-500, 500)[i] * (1 - u), 760)
    return r
def C080(t, d): return one(t, d, "slow", 6, C056(t * .95 + .1, 2.4)[60:960, 226:1693], 0)
def row(r, t, L):
    """The portraits with their totals: L = (kind, x, y, size, total or None)."""
    S_ = dict(Q=ruler_card, B=lambda: lcard("B"), C=lambda: lc("C"), W=lambda: lc("W"))
    for i, (k, x, y, z, n) in enumerate(L): r = over(r, turn(S_[k](), .8 * osc(t, .4, i), z), x, y); r = over(r, turn(tot(n), 3 * osc(t, .5, i), .50 * z / .7), x + 190 * z / .7, y + 235 * z / .7) if n else r
    return r
def C081(t, d):
    r = light(table(t), 960, 540, 760, (90, 180, 255), .26); T = d * .40; u = back(seg(t, T, T + .5)); L = [("B", 1500, 640 + 40 * 0, .62, 8), ("Q", 960 + 0, 520 + 90 * u, .70, 11), ("C", 420, 640 - 150 * u, .70 + .14 * u, 14 if t > .3 else None)]; r = row(r, t, L); r = confetti(r, t, 0) if 0 else r
    if u > 0: v = t - T; q = sp("PROP-CART", 2); r = over(r, turn(q, 200 * v, 1.0), 1130 + 120 * v, 330 - 300 * v + 1500 * v * v) if v < 1 else r; r = over(r, turn(sp("PROP-CART", 5), -10 + 3 * osc(t, 1), .9), 420, 190 - 300 * (1 - min(1, u)))
    return r
def C082(t, d):
    im = (I("P-NAVE") * 1.05).clip(0, 255).astype(np.uint8); u = t / d; im = spr(shadow(im, 640, 560, 210, 15, .6), bier(), 640, 500, .56); 
    for i, (n, j) in enumerate((("COURT3", 3), ("COURT3", 4), ("COURT3", 0))): im = stand(im, scaled(n, j, 330), 190 + 120 * i + 40 * u, 700, 1. * osc(t, .4, i))
    for i, (n, j) in enumerate((("DOC1", 0), ("COURT3", 1), ("C-JAMES", 0))): im = stand(im, scaled(n, j, 330, True), 1090 - 120 * i - 40 * u, 700, 1. * osc(t, .4, i))
    im = spr(im, candle(True), 470, 590, .7); im = spr(im, candle(True), 810, 590, .7); return cam(im, 1.05 + .05 * u, 640, 400)
def C083(t, d):
    im = I("P-NAVE")
    for i in (3, 1, 4, 0, 2, 5): u = F.cl((t / d - .06 * (i % 3)) / .9, 0, 1) ** 1.6; h = int(140 + 640 * u); im = hop(im, scaled("W-FLEE", i, h // 8 * 8), 640 + ((i * 2.0) - 5) * (40 + 95 * u), 470 + 330 * u, t + i * .2, 3., 4) if t > 0 else im
    for j in range(8): u = (t * .7 + j / 8) % 1; im = spr(im, blob(48, (170, 196, 110)), 640 + 230 * math.sin(j * 2.2) * (.3 + u), 360 - 120 * u, .7 + 1.8 * u, 0, .45 * (1 - u))
    s = 5 * math.sin(t * 31); return cam(im, 1.06, 640 + s, 370)
NEED = "C-LAB C-OAK C-SMITHY C-CLOCK C-HERO C-BODY C-NIGHT C-YOUNG C-PRIEST C-HANDS C-BEDW C-BEDS C-SUN C-BROTHER COURT3 SOL4 W-FLEE".split()
KEYS = None
FILES_ = "C"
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
