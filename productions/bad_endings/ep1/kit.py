"""Drawing kit of episode 1: ink-and-gouache objects made here ($0), so they sit next to the painted stills: labels, score cards,
germs, thermometer, map, crowd, scroll, mountain. Everything is an RGBA sprite or a 1280x720 BGR set."""
import sys, math, functools
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import film as F, film2 as N, libtest as L, puppet as P
from film import seg, ease, back, cam, warp, over, turn, flies, W, H, FN, BB, bez
F.stamp = N.stamp = lambda im, *a, **k: im                    # the proof's name plates sit inside its shots: here plates are set per line
osc, bump = N.osc, N.bump; INK = (20, 12, 18); GOLD = (226, 170, 72); CREAM = (250, 236, 206)
def dark(c, k): return tuple(int(max(0, min(255, v * k))) for v in c[:3])
class Pad:
    """Supersampled sheet; shape() gives every form a shadow side, a lit side and an uneven ink edge."""
    def __init__(s, w, h, S=3): s.w, s.h, s.S = w, h, S; s.im = Image.new("RGBA", (w * S, h * S))
    def q(s, Q): return [(x * s.S, y * s.S) for x, y in Q]
    def shape(s, Q, c, lw=4, sh=(7, 8), k=.62, hi=1.22, tex=.10, ink=INK, seed=1, a=255):
        S = s.S; m = Image.new("L", s.im.size); ImageDraw.Draw(m).polygon(s.q(Q), fill=255); M = np.array(m); H_, W_ = M.shape
        x0, x1 = max(0, int(min(p[0] for p in Q) * S) - 4), min(W_, int(max(p[0] for p in Q) * S) + 5); y0, y1 = max(0, int(min(p[1] for p in Q) * S) - 4), min(H_, int(max(p[1] for p in Q) * S) + 5)
        if x1 <= x0 or y1 <= y0: return
        M = M[y0:y1, x0:x1]; T = lambda dx, dy: cv2.warpAffine(M, np.float32([[1, 0, dx * S], [0, 1, dy * S]]), (M.shape[1], M.shape[0]))
        o = np.zeros((*M.shape, 3), np.float32) + np.float32(c[:3]); sd = cv2.GaussianBlur(255 - T(-sh[0], -sh[1]), (0, 0), 1.2 * S) / 255.; li = cv2.GaussianBlur(255 - T(sh[0] * .55, sh[1] * .55), (0, 0), .8 * S) / 255.
        o = o * (1 - sd[..., None] * (1 - k)); o = o + (np.minimum(255, np.float32(c[:3]) * hi + 14) - o) * (li * (1 - sd) * .75)[..., None]
        r = np.random.default_rng(seed); n = cv2.resize(cv2.GaussianBlur(r.normal(0, 1, (max(4, M.shape[0] // 14), max(4, M.shape[1] // 26))).astype(np.float32), (0, 0), 1), (M.shape[1], M.shape[0]), interpolation=cv2.INTER_CUBIC); o *= (1 + tex * n)[..., None]
        s.im.paste(Image.fromarray(o.clip(0, 255).astype(np.uint8)), (x0, y0), Image.fromarray((M * (a / 255)).astype(np.uint8)))
        if lw: s.line(list(Q) + list(Q[:2]), lw, ink)
    def line(s, Q, w=3, c=INK): ImageDraw.Draw(s.im).line(s.q(Q), fill=(*c[:3], c[3] if len(c) > 3 else 255), width=max(1, int(w * s.S)), joint="curve"); d = ImageDraw.Draw(s.im); r = w * s.S / 2; [d.ellipse([x * s.S - r, y * s.S - r, x * s.S + r, y * s.S + r], fill=(*c[:3], c[3] if len(c) > 3 else 255)) for x, y in (Q[0], Q[-1])]
    def flat(s, Q, c): ImageDraw.Draw(s.im).polygon(s.q(Q), fill=c if len(c) > 3 else (*c, 255))
    def text(s, x, y, t, size, c=INK, f=BB, anchor="mm", ink=0): ImageDraw.Draw(s.im).text((x * s.S, y * s.S), t, font=ImageFont.truetype(f, int(size * s.S)), fill=c, anchor=anchor, stroke_width=int(ink * s.S), stroke_fill=INK)
    def out(s): return np.array(s.im.resize((s.w, s.h), Image.LANCZOS))
ell = P.ell
def rot(Q, a, c=(0, 0)): r = math.radians(a); return [(c[0] + (x - c[0]) * math.cos(r) - (y - c[1]) * math.sin(r), c[1] + (x - c[0]) * math.sin(r) + (y - c[1]) * math.cos(r)) for x, y in Q]
def shadow(im, x, y, rx, ry, a=.45): y0, y1, x0, x1 = max(0, int(y - 2 * ry)), min(720, int(y + 2 * ry)), max(0, int(x - 1.6 * rx)), min(1280, int(x + 1.6 * rx)); g = np.exp(-(((F.XX[y0:y1, x0:x1] - x) / rx) ** 2 + ((F.YY[y0:y1, x0:x1] - y) / ry) ** 2) * 1.6) * a; im = im.copy(); im[y0:y1, x0:x1] = im[y0:y1, x0:x1] * (1 - g[..., None]); return im
def light(im, x, y, r, col=(90, 190, 255), k=.35):
    h, w = im.shape[:2]; gx = np.exp(-((np.arange(w) - x) / r) ** 2); gy = np.exp(-((np.arange(h) - y) / r) ** 2); g = (gy[:, None] * gx[None]).astype(np.float32)[..., None] * k; return (im + (255 - im.astype(np.float32)) * g * np.float32(col) / 255).clip(0, 255).astype(np.uint8)
def tintall(im, bgr, k): return (im * (1 - k) + im.astype(np.float32).mean(2, keepdims=True) * np.float32(bgr) * k).clip(0, 255).astype(np.uint8)
def label(im, t, txt, x=960, y=930, t0=.15, t1=99, size=92, w=None):
    """Caption plate for what a deaf viewer must know: burgundy ribbon, gold edge, on the finished 1920 frame."""
    u = back(seg(t, t0, t0 + .28)) * (1 - ease(seg(t, t1, t1 + .2)))
    return im if u <= .02 else over(im, turn(plate(txt, size), 2.5 * (1 - u), max(.05, u)), x, y)
@functools.lru_cache(None)
def plate(txt, size):
    f = ImageFont.truetype(BB, size); w = int(f.getlength(txt)) + 130; h = int(size * 1.42); p = Pad(w + 24, h + 24, 2); a = 12
    p.flat([(a + 8, a + 12), (a + w - 2, a + 12), (a + w - 24, a + h / 2 + 8), (a + w - 2, a + h + 4), (a + 8, a + h + 4), (a + 30, a + h / 2 + 8)], (10, 4, 14, 120))
    p.shape([(a, a), (a + w, a), (a + w - 24, a + h / 2), (a + w, a + h), (a, a + h), (a + 24, a + h / 2)], (84, 20, 48), 5, (3, 6), .7, 1.3, .05, GOLD); p.text(a + w / 2, a + h / 2 + 3, txt, size, CREAM); return p.out()
# ---------------------------------------------------------------- score cards
def ico_hat(p, x, y, k):
    for a, c in ((-1, (196, 44, 60)), (0, (232, 176, 60)), (1, (60, 120, 150))):
        Q = bez([(x + (-34 + 24 * a) * k, y + 30 * k), (x + (a * 62 - 18) * k, y - (44 if a else 74) * k), (x + a * 92 * k, y + (-6 if a else -84) * k), (x + (a * 60 + 16) * k, y + (-8 if a else -50) * k), (x + (34 + 24 * a) * k, y + 30 * k)], 10); p.shape(Q, c, 4 * k)
        p.shape(ell(x + (a * 94) * k, y + (0 if a else -88) * k, 11 * k, 11 * k), (250, 214, 100), 3 * k, (3, 3))
    p.shape([(x - 62 * k, y + 24 * k), (x + 62 * k, y + 24 * k), (x + 56 * k, y + 50 * k), (x - 56 * k, y + 50 * k)], (242, 226, 196), 4 * k)
def ico_snail(p, x, y, k):
    p.shape(bez([(x - 78 * k, y + 46 * k), (x - 66 * k, y + 22 * k), (x + 30 * k, y + 20 * k), (x + 62 * k, y - 22 * k), (x + 88 * k, y - 24 * k), (x + 92 * k, y + 6 * k), (x + 70 * k, y + 46 * k)], 10), (168, 190, 110), 4 * k)
    p.shape(ell(x - 8 * k, y - 8 * k, 48 * k, 46 * k), (206, 120, 64), 4 * k); p.line([(x - 8 * k + r * math.cos(a) * k, y - 8 * k + r * math.sin(a) * k) for r, a in ((38 - 1.45 * i, i * .52) for i in range(25))], 4 * k)
    for dx in (70, 90): p.line([(x + dx * k, y - 20 * k), (x + (dx + 8) * k, y - 48 * k)], 4 * k); p.shape(ell(x + (dx + 8) * k, y - 52 * k, 8 * k, 8 * k), (250, 246, 236), 3 * k, (2, 2)); p.flat(ell(x + (dx + 10) * k, y - 51 * k, 3.4 * k, 3.4 * k), INK)
    p.line([(x + 78 * k, y + 10 * k), (x + 86 * k, y + 13 * k), (x + 93 * k, y + 6 * k)], 3 * k)
def ico_coffin(p, x, y, k):
    Q = rot([(x - 26 * k, y - 78 * k), (x + 26 * k, y - 78 * k), (x + 48 * k, y - 38 * k), (x + 30 * k, y + 70 * k), (x - 30 * k, y + 70 * k), (x - 48 * k, y - 38 * k)], 12, (x, y)); p.shape(Q, (128, 78, 48), 5 * k); R = rot([(x + (a - x) * .74, y + (b - y) * .80) for a, b in [(x - 26 * k, y - 78 * k), (x + 26 * k, y - 78 * k), (x + 48 * k, y - 38 * k), (x + 30 * k, y + 70 * k), (x - 30 * k, y + 70 * k), (x - 48 * k, y - 38 * k)]], 12, (x, y)); p.line(R + R[:1], 2.6 * k, (70, 38, 26))
    for a, b in (((x, y - 46 * k), (x, y + 24 * k)), ((x - 20 * k, y - 22 * k), (x + 20 * k, y - 22 * k))): p.line(rot([a, b], 12, (x, y)), 7 * k, (236, 188, 92))
ICO = dict(silly=(ico_hat, "SILLY"), slow=(ico_snail, "SLOW"), after=(ico_coffin, "AFTER"))
def big_out(p, k): return np.array(p.im.resize((int(p.w * k), int(p.h * k)), Image.LANCZOS))
@functools.lru_cache(None)
def score(kind, n=None, k=1.):
    """One card, 300x420: icon, name, and the number once it is known. kind 'back' = face down."""
    p = Pad(330, 450, 3); Q = [(15 + x, 15 + y) for x, y in ((14, 0), (286, 0), (300, 14), (300, 406), (286, 420), (14, 420), (0, 406), (0, 14))]; p.flat([(x + 7, y + 9) for x, y in Q], (8, 4, 12, 130))
    if kind == "back":
        p.shape(Q, (92, 22, 52), 6, (6, 8), .7, 1.2, .08); R = [(15 + x, 15 + y) for x, y in ((22, 22), (278, 22), (278, 398), (22, 398))]; p.line(R + R[:1], 4, GOLD)
        for i in range(-4, 9): [p.line([(max(41, min(289, 41 + 62 * i + 180 * u)), 41 + 348 * u) for u in (0, 1)][:: s_], 2, (128, 44, 74)) for s_ in (1,)]
        p.text(165, 232, "?", 190, GOLD, BB, ink=4); return big_out(p, k)
    p.shape(Q, (246, 230, 198), 6, (6, 8), .82, 1.02, .05); R = [(15 + x, 15 + y) for x, y in ((14, 14), (286, 14), (286, 406), (14, 406))]; p.line(R + R[:1], 3, (176, 120, 52)); f, t = ICO[kind]
    if n is None: f(p, 165, 170, 1.15); p.text(165, 330, t, 92, (92, 22, 52)); p.text(165, 398, "0 to 10", 34, (120, 84, 60), FN)
    else: f(p, 165, 112, .72); p.text(165, 262, str(n), 215, (178, 36, 48), BB, ink=5); p.text(165, 392, t, 66, (92, 22, 52))
    return big_out(p, k)
def flip(a, b, u):
    """Card a turns into card b, u 0..1."""
    s = a if u < .5 else b; c = abs(math.cos(u * math.pi)); w = max(3, int(s.shape[1] * c)); return cv2.resize(s, (w, s.shape[0]), interpolation=cv2.INTER_AREA)
@functools.lru_cache(None)
def nail(): p = Pad(60, 90); p.shape([(26, 26), (34, 26), (31, 84), (29, 84)], (150, 156, 170), 2.5, (2, 2)); p.shape(ell(30, 20, 19, 11), (178, 184, 196), 3, (3, 4)); return p.out()
@functools.lru_cache(None)
def ruler_card(name="QIN SHI HUANG"):
    """The ruler's portrait in a heavy gold frame, cut from the approved stills."""
    p = Pad(520, 640, 2); p.shape([(10, 10), (510, 10), (510, 630), (10, 630)], (176, 122, 48), 6, (8, 10), .6, 1.35, .12); p.shape([(38, 38), (482, 38), (482, 602), (38, 602)], (120, 74, 30), 4, (5, 6)); o = p.out(); im = F.img("g2")[60:560, 440:832]; im = cv2.resize(im, (424, 541), interpolation=cv2.INTER_CUBIC); o[48:589, 48:472, :3] = im[..., ::-1]; o[48:589, 48:472, 3] = 255; cv2.rectangle(o, (48, 48), (471, 588), (*INK, 255), 4)
    p2 = Pad(520, 110, 2); p2.shape([(60, 14), (460, 14), (446, 52), (460, 92), (60, 92), (74, 52)], (84, 20, 48), 5, (3, 5), .7, 1.3, .05, GOLD); p2.text(260, 55, name, 58, CREAM); q = p2.out(); a = q[..., 3:] / 255.; o[530:640] = np.dstack([o[530:640, :, :3] * (1 - a) + q[..., :3] * a, np.maximum(o[530:640, :, 3:], q[..., 3:])]).astype(np.uint8); return o
# ---------------------------------------------------------------- sets
@functools.lru_cache(None)
def hall():
    """The torch-lit hall without anybody in it: the clean right side of the map room, mirrored."""
    c = F.img("c2")[0:392, 1016:1280]; m = np.hstack([c, c[:, ::-1]]); h = np.hstack([m, m]); h = cv2.resize(h, (1280, 600), interpolation=cv2.INTER_CUBIC); h = cv2.GaussianBlur(h, (0, 0), 1.6); o = np.zeros((720, 1280, 3), np.uint8); o[:600] = h
    y = np.linspace(0, 1, 170)[:, None, None]; fl = np.float32([52, 24, 58]) * (1 - y) + np.float32([26, 14, 34]) * y; fl = np.repeat(fl, 1280, 1); n = cv2.resize(np.random.default_rng(4).normal(0, 1, (22, 60)).astype(np.float32), (1280, 170), interpolation=cv2.INTER_CUBIC); o[550:] = (fl * (1 + .10 * n[..., None])).clip(0, 255)
    for x in range(-900, 2300, 170): cv2.line(o, (640 + int((x - 640) * .62), 552), (640 + int((x - 640) * 1.25), 720), (24, 12, 26), 2, cv2.LINE_AA)
    for y_ in (552, 590, 645): cv2.line(o, (0, y_), (1280, y_), (24, 12, 26), 3 if y_ == 552 else 2, cv2.LINE_AA)
    return light(o, 640, 610, 420, (70, 130, 220), .22)
@functools.lru_cache(None)
def desk():
    """Table top in the alchemist's room, out of focus behind: stage for small objects."""
    b = cv2.GaussianBlur(cv2.resize(F.img("f3")[0:470, 0:836], (1280, 720)), (0, 0), 7); b = (b * .62).astype(np.uint8); y0 = 470; t = np.zeros((250, 1280, 3), np.float32) + np.float32([34, 56, 96]); r = np.random.default_rng(9)
    n = cv2.resize(r.normal(0, 1, (90, 7)).astype(np.float32), (1280, 250), interpolation=cv2.INTER_CUBIC); t *= (1 + .13 * n)[..., None]; t *= np.linspace(1.15, .5, 250)[:, None, None]; b[y0:] = t.clip(0, 255)
    for i in range(6): y = y0 + 6 + int(250 * (i / 6) ** 1.5); cv2.line(b, (0, y), (1280, y + r.integers(-3, 4)), (14, 18, 34), 3, cv2.LINE_AA)
    return light(b, 640, 430, 380, (90, 180, 250), .22)
@functools.lru_cache(None)
def parchment():
    b = np.zeros((720, 1280, 3), np.float32) + np.float32([150, 196, 226]); r = np.random.default_rng(3)
    for a, s in ((.07, 9), (.06, 34), (.03, 160)): b *= (1 + a * cv2.resize(r.normal(0, 1, (s, s * 2)).astype(np.float32), (1280, 720), interpolation=cv2.INTER_CUBIC))[..., None]
    d = np.maximum(np.abs(F.XX - 640) / 640, np.abs(F.YY - 360) / 360); b *= (1 - .42 * np.clip((d - .55) / .45, 0, 1) ** 1.6)[..., None]; p = Pad(1280, 720, 2)
    coast = bez([(1180, 60), (1040, 130), (1110, 220), (1010, 300), (1120, 360), (1060, 470), (1150, 560), (1080, 700), (1400, 760), (1400, -40)], 12); p.shape(coast, (112, 160, 176), 5, (-8, 4), .8, 1.1)
    for i in range(9): x, y = 1130 + 34 * (i % 3), 180 + 58 * i; p.line([(x, y), (x + 12, y - 7), (x + 24, y), (x + 36, y - 7), (x + 48, y)], 2.4, (70, 110, 130))
    for y0, a in ((250, 26), (520, 34)): p.line([(x, y0 + a * math.sin(x / 90) + 14 * math.sin(x / 37)) for x in range(-10, 1080, 12)], 9, (96, 144, 164)); 
    for x, y, k in ((180, 150, 1.), (260, 170, .8), (340, 380, 1.2), (440, 400, .9), (620, 130, 1.), (700, 150, .75), (800, 600, 1.), (890, 610, .8), (330, 630, .9), (560, 640, .7)): p.shape([(x - 52 * k, y + 34 * k), (x, y - 40 * k), (x + 52 * k, y + 34 * k)], (176, 146, 104), 4, (10, 0), .7, 1.1); p.flat([(x - 14 * k, y - 19 * k), (x, y - 40 * k), (x + 14 * k, y - 19 * k), (x + 4 * k, y - 12 * k), (x - 5 * k, y - 20 * k)], (250, 244, 226))
    x, y = 150, 560
    for i in range(3): w = 92 - 22 * i; yy = y - 46 * i; p.shape([(x - w * .55, yy), (x + w * .55, yy), (x + w * .55, yy - 24), (x - w * .55, yy - 24)], (178, 60, 50), 4); p.shape(bez([(x - w * .95, yy - 18), (x, yy - 34), (x + w * .95, yy - 18), (x + w * .5, yy - 46), (x - w * .5, yy - 46)], 8), (52, 70, 92), 4)
    return over(b.clip(0, 255).astype(np.uint8), p.out(), 640, 360)
@functools.lru_cache(None)
def folk(i):
    """One man of an angry crowd, as a dark cut-out with a warm rim."""
    r = np.random.default_rng(i); p = Pad(170, 420, 2); c = [(46, 26, 48), (56, 30, 44), (38, 26, 54), (60, 36, 40)][i % 4]; h = 112 + r.integers(-14, 14); f = (168, 104, 74)
    p.shape(bez([(20, 420), (26, h + 100), (52, h + 58), (118, h + 58), (146, h + 100), (152, 420)], 10), c, 4, (-9, 5), .55, 1.9); p.shape(ell(85, h + 14, 33, 40), f, 4, (-10, 5), .42, 1.25); p.shape(ell(85, h - 32, 11, 13), (24, 16, 26), 3); p.shape(bez([(50, h + 6), (56, h - 26), (85, h - 34), (114, h - 26), (121, h + 6), (104, h - 12), (66, h - 12)], 8), (30, 20, 32), 3)
    for x in (72, 99): p.line([(x - 10, h + (0 if x < 85 else 7) - 4), (x + 10, h + (7 if x < 85 else 0) - 4)], 4); p.flat(ell(x, h + 12, 4.4, 4.4), INK)
    p.shape(ell(85, h + 34, 10, 8), (60, 14, 26), 3, (2, 2)); return p.out()
@functools.lru_cache(None)
def torch(k):
    p = Pad(110, 460); p.shape([(34, 250), (76, 250), (84, 458), (26, 458)], (52, 30, 50), 4, (-6, 4), .6, 1.8); p.shape([(48, 262), (62, 262), (66, 108), (44, 108)], (98, 62, 40), 4); p.shape([(38, 118), (72, 118), (68, 92), (42, 92)], (60, 44, 50), 4); p.shape(bez([(36, 206), (74, 204), (80, 230), (72, 254), (38, 254), (31, 230)], 8), (168, 104, 74), 4, (-5, 5), .5, 1.3); [p.line([(40, y), (66, y)], 2.6) for y in (218, 230, 242)]
    r = np.random.default_rng(k); j = lambda: r.uniform(-6, 6)
    for s_, c in ((1., (232, 84, 28)), (.68, (250, 164, 40)), (.36, (255, 236, 150))): p.flat(bez([(55 + (x - 55) * s_ + j() * s_, 98 + (y - 98) * s_) for x, y in ((55, 104), (28, 78), (34, 44), (50, 28), (54, 4), (70, 34), (82, 66), (76, 92))], 8), c)
    return p.out()
# ---------------------------------------------------------------- objects
@functools.lru_cache(None)
def scroll(w=300, h=210, seal=True, lines=6, red=False):
    p = Pad(w + 40, h + 60); x0, y0 = 20, 30; p.shape([(x0 + 12, y0), (x0 + w - 12, y0), (x0 + w - 12, y0 + h), (x0 + 12, y0 + h)], (238, 216, 168), 4, (6, 6), .8, 1.05)
    for i in range(lines): x = x0 + w - 44 - i * (w - 90) / max(1, lines - 1); [p.line([(x + a, y0 + 26 + j * 26), (x + b, y0 + 26 + j * 26 + c)], 3.4, (56, 34, 40)) for j in range(int((h - 60) / 26)) for a, b, c in (((-7, 7, 0),) if (i + j) % 3 == 0 else ((-6, 6, 9), (6, -5, 11)) if (i + j) % 3 == 1 else ((0, 0, 14), (-7, 7, 6)))]
    for y in (y0 - 6, y0 + h + 6): p.shape([(x0 - 4, y - 9), (x0 + w + 4, y - 9), (x0 + w + 4, y + 9), (x0 - 4, y + 9)], (122, 42, 44), 4, (2, 5))
    if seal: p.shape([(x0 + 26, y0 + h - 56), (x0 + 70, y0 + h - 56), (x0 + 70, y0 + h - 14), (x0 + 26, y0 + h - 14)], (196, 40, 44), 3)
    return p.out()
@functools.lru_cache(None)
def thermo(skull=False):
    """An old wall thermometer lying in front of us; its label says MERCURY, or shows a skull."""
    p = Pad(760, 300); p.shape([(30, 60), (730, 60), (744, 76), (744, 224), (730, 240), (30, 240), (16, 224), (16, 76)], (150, 92, 48), 6, (6, 9), .6, 1.3, .16); p.shape([(180, 84), (716, 84), (716, 150), (180, 150)], (240, 226, 192), 3)
    for i in range(27): x = 196 + i * 19; p.line([(x, 88), (x, 88 + (22 if i % 5 == 0 else 12))], 2.6)
    p.shape([(96, 118), (690, 118), (699, 122), (703, 131), (699, 140), (690, 144), (96, 144)], (214, 226, 232), 4, (2, 5), .8, 1.1); p.shape(ell(84, 131, 44, 42), (204, 216, 224), 5, (8, 8), .6, 1.2); return p.out()
@functools.lru_cache(None)
def tag(skull):
    p = Pad(420, 150); p.shape([(12, 75), (50, 12), (406, 12), (406, 138), (50, 138)], (246, 230, 196), 5, (5, 7), .82, 1.05); p.shape(ell(46, 75, 9, 9), (90, 60, 44), 3)
    if not skull: p.text(232, 80, "MERCURY", 96, (56, 30, 44))
    else:
        for a in (24, -24): p.line(rot([(120, 82), (340, 82)], a, (230, 82)), 13); p.line(rot([(120, 82), (340, 82)], a, (230, 82)), 7, (250, 244, 226))
        p.shape(bez([(188, 62), (200, 30), (230, 20), (260, 30), (272, 62), (258, 88), (252, 112), (208, 112), (202, 88)], 8), (252, 246, 228), 4); [p.flat(ell(x, 66, 13, 15), INK) for x in (212, 248)]; p.flat([(230, 82), (223, 95), (237, 95)], INK); [p.line([(x, 100), (x, 111)], 2.6) for x in (219, 230, 241)]
    return p.out()
@functools.lru_cache(None)
def quick(k=0):
    """A blob of liquid silver metal."""
    p = Pad(260, 190); j = 5 * math.sin(k * 1.3); Q = bez([(26, 122), (54, 62 + j), (128, 38 - j), (206, 60 - j), (236, 120), (190, 156), (76, 158)], 12); p.shape(Q, (168, 178, 192), 5, (12, 16), .42, 1.4, .03); p.flat(bez([(66, 92), (96, 62 + j), (140, 56), (112, 78), (84, 104)], 8), (250, 253, 255)); p.flat(ell(196, 118, 15, 7, -30), (232, 240, 248)); p.line([(70, 136), (120, 146), (186, 140)], 5, (92, 98, 116)); return p.out()
@functools.lru_cache(None)
def rusty():
    p = Pad(420, 170); Q = [(66, 72), (330, 78), (404, 92), (330, 104), (66, 108)]; p.shape(Q, (156, 76, 36), 5, (4, 9), .5, 1.3, .3); p.shape([(34, 44), (66, 48), (68, 132), (34, 136), (22, 90)], (142, 66, 34), 5, (6, 6), .55, 1.3, .3); r = np.random.default_rng(3)
    for _ in range(26): x = r.uniform(74, 320); p.flat(ell(x, r.uniform(80, 102), r.uniform(3, 9), r.uniform(2, 5)), [(206, 112, 50), (104, 44, 28), (186, 92, 40)][r.integers(3)])
    return p.out()
GC = ((132, 146, 92), (190, 104, 92), (206, 148, 78), (92, 122, 142), (138, 92, 128))              # sage, brick, ochre, slate, plum: the robes of the court
@functools.lru_cache(None)
def germ(i, mood=0, nap=False, puffd=0):
    """The staff of the belly: lumpy little officials with a minister's hat, heavy eyelids, some with a beard. mood 0 busy, 1 eating (open mouth), 2 full; nap = chopsticks and bowl."""
    c = GC[i % 5]; p = Pad(290, 300); r = np.random.default_rng(i + 4); cx, cy = 145, 172; k = 1 + .14 * puffd; sk = [(1.0, .92), (.84, 1.12), (1.14, .86), (.92, 1.02), (1.06, 1.0)][i % 5]; fat = 1.16 if mood == 2 else 1.; pt = lambda a, R: (cx + R * sk[0] * k * fat * math.cos(a), cy + R * sk[1] * k * math.sin(a))
    for j in range(11):                                                     # short tapered feelers
        a = .35 + 6.28 * j / 11 + r.uniform(-.12, .12)
        if -2.3 < (a if a < math.pi else a - 6.28) < -.85: continue
        x0, y0 = pt(a, 54); x1, y1 = pt(a + .16, 82); p.shape([(x0 - 6 * math.sin(a), y0 + 6 * math.cos(a)), (x1, y1), (x0 + 6 * math.sin(a), y0 - 6 * math.cos(a))], dark(c, .8), 3.2, (2, 2))
    p.shape(bez([pt(a, 60 + r.uniform(-7, 7)) for a in np.linspace(0, 6.28, 11)[:-1]], 8), c, 5.5, (13, 15), .50, 1.32, .24)
    for j in range(5): a = .55 + .13 * j; (x0, y0), (x1, y1) = pt(a, 50 - 2 * j), pt(a + .05, 37 - 3 * j); p.line([(x0, y0), (x1, y1)], 2.4, dark(c, .42))    # hatching on the shadow side
    for _ in range(4): a = r.uniform(2.4, 4.0); x0, y0 = pt(a, r.uniform(34, 46)); p.shape(ell(x0, y0, r.uniform(3, 6), r.uniform(3, 5)), dark(c, .78), 1.6, (1, 1))
    hy = cy - 50 * sk[1] * k; hat = (40, 32, 46)                             # hat of the ministers
    p.shape(bez([(cx - 24, hy - 22), (cx - 21, hy - 56), (cx, hy - 62), (cx + 22, hy - 56), (cx + 25, hy - 22)], 8), hat, 4.5, (6, 6), .5, 2.0); p.shape(bez([(cx - 43, hy + 10), (cx - 38, hy - 20), (cx, hy - 30), (cx + 38, hy - 20), (cx + 43, hy + 10), (cx, hy + 1)], 8), hat, 4.5, (7, 6), .5, 2.0); p.shape(ell(cx, hy - 11, 6, 6), (226, 170, 72), 2.4, (2, 2))
    for x in (-21, 20):
        e = cy - 14
        if mood == 2: p.line([(cx + x - 14, e + 2), (cx + x - 4, e + 7), (cx + x + 6, e + 7), (cx + x + 13, e + 1)], 4.5); p.line([(cx + x - 9, e + 13), (cx + x + 7, e + 13)], 2.2, dark(c, .45))
        else:
            p.shape(ell(cx + x, e, 16, 15), (248, 240, 220), 4, (3, 4), .82, 1.02); p.flat(ell(cx + x + (3 if mood == 0 else -x * .22), e + 3, 6, 7), INK); p.flat(ell(cx + x + 1, e, 2, 2), (255, 255, 255)); p.shape([(cx + x - 18, e - 16), (cx + x + 18, e - 16), (cx + x + 17, e - 5), (cx + x - 17, e - 5)], dark(c, .92), 0, (1, 1)); p.line([(cx + x - 17, e - 5), (cx + x + 17, e - 5)], 4)
        s_ = 1 if x > 0 else -1; tilt = -5 if mood == 2 else 7; p.line([(cx + x - s_ * 15, e - 20 + tilt), (cx + x + s_ * 15, e - 24)], 6.5)
    m = cy + 22
    if mood == 1: p.shape(bez([(cx - 25, m - 4), (cx, m - 9), (cx + 25, m - 4), (cx + 17, m + 22), (cx - 17, m + 22)], 8), (70, 16, 30), 4.5, (3, 4)); p.shape([(cx - 18, m - 5), (cx + 18, m - 5), (cx + 15, m + 3), (cx - 15, m + 3)], (246, 236, 212), 2.4, (1, 2)); p.shape(ell(cx + 1, m + 17, 11, 5), (196, 84, 88), 0, (2, 2))
    elif mood == 2: p.line([(cx - 20, m), (cx - 6, m + 9), (cx + 8, m + 9), (cx + 21, m - 1)], 5); p.line([(cx + 21, m - 1), (cx + 25, m - 5)], 4)
    else: p.line([(cx - 17, m + 5), (cx, m + 8), (cx + 18, m + 1)], 5); p.line([(cx - 6, m + 16), (cx + 7, m + 16)], 2.4, dark(c, .45))
    if i % 5 in (1, 3): 
        for s_ in (-1, 1): p.shape(bez([(cx + s_ * 3, cy + 13), (cx + s_ * 22, cy + 13), (cx + s_ * 31, cy + 36), (cx + s_ * 28, cy + 46), (cx + s_ * 19, cy + 22)], 6), (226, 220, 206) if i % 5 == 3 else (44, 34, 40), 2.8, (2, 3))
    if nap:
        for a, b in ((0, 0), (13, 5)): p.line([(cx - 96 + a, cy + 70), (cx - 74 + a + b, cy - 34)], 8); p.line([(cx - 96 + a, cy + 70), (cx - 74 + a + b, cy - 34)], 4, (206, 140, 74))
        p.shape(ell(cx - 84, cy + 36, 15, 13), c, 4, (4, 5), .55, 1.3); p.shape(bez([(cx + 54, cy + 24), (cx + 122, cy + 24), (cx + 108, cy + 56), (cx + 88, cy + 62), (cx + 66, cy + 56)], 8), (178, 58, 48), 4.5, (6, 8), .6, 1.3); p.shape(ell(cx + 88, cy + 24, 34, 7), (92, 30, 34), 3.5, (-2, -3)); p.shape(ell(cx + 58, cy + 48, 13, 12), c, 4, (4, 5), .55, 1.3)
    return p.out()
@functools.lru_cache(None)
def belly():
    """Inside a belly: a hole in the emperor's painted robe, warm walls with inked folds, light from above."""
    import qin as Q
    b = cv2.GaussianBlur(Q.robe_bg(), (0, 0), 1.2); b = (b * .62).astype(np.uint8); p = Pad(1280, 720, 2); r = np.random.default_rng(5); wob = lambda A, B, s_, n=30: bez([(640 + (A + r.uniform(-s_, s_)) * math.cos(a), 376 + (B + r.uniform(-s_, s_)) * math.sin(a)) for a in np.linspace(0, 6.28, n + 1)[:-1]], 5)
    p.shape(wob(486, 334, 7), (150, 76, 66), 8, (14, 16), .55, 1.35, .22); p.shape(wob(448, 298, 6), (196, 104, 84), 5, (-12, -14), .62, 1.25, .2); p.shape(wob(420, 272, 8), (112, 40, 50), 6, (-22, -26), .50, 1.35, .28)
    for i in range(26):                                                     # folds of the wall: dark ink line with a lit edge
        a = i / 26 * 6.28 + r.uniform(-.07, .07); L0 = r.uniform(.62, .80); Q_ = [(640 + 414 * f * math.cos(a + w), 376 + 266 * f * math.sin(a + w)) for f, w in ((.99, 0), (.92, .035), (.84, -.03), (L0, .03))]; p.line([(x + 5, y + 6) for x, y in Q_], 7, (158, 66, 66)); p.line(Q_, 5, (52, 14, 28))
    for i in range(34): a, f = r.uniform(0, 6.28), r.uniform(.1, .78); x, y = 640 + 400 * f * math.cos(a), 376 + 250 * f * math.sin(a); p.line([(x, y), (x + r.uniform(12, 26), y + r.uniform(-3, 3))], 3, (78, 24, 38))
    o = over(b, p.out(), 640, 360); return light(o, 600, 250, 300, (110, 170, 255), .22)
@functools.lru_cache(None)
def bubble(): p = Pad(150, 150); p.shape(ell(75, 75, 58, 58), (126, 160, 92), 6, (12, 13), .55, 1.3, .14, INK, 1, 225); p.flat(ell(54, 50, 14, 9, -35), (238, 252, 220)); return p.out()
@functools.lru_cache(None)
def note(k): p = Pad(80, 110); p.line([(48, 84), (48, 22), (68 if k else 66, 34)], 6); p.shape(ell(34, 86, 17, 13, -18), (246, 204, 92), 4, (3, 3)); p.line([(48, 82), (48, 22), (67, 36)], 3, (246, 204, 92)); return p.out()
@functools.lru_cache(None)
def pebble(): p = Pad(120, 110); p.shape(bez([(18, 62), (30, 28), (66, 16), (102, 38), (104, 74), (66, 96), (28, 88)], 8), (138, 132, 140), 5, (8, 9), .55, 1.35, .22); p.line([(46, 40), (60, 54), (56, 72)], 3); p.line([(60, 54), (80, 58)], 3); return p.out()
@functools.lru_cache(None)
def mount():
    """A mountain that looks down on him."""
    p = Pad(900, 700, 2); Q = [(0, 700), (70, 560), (120, 520), (190, 380), (240, 350), (320, 180), (372, 150), (440, 50), (500, 96), (548, 190), (610, 226), (664, 360), (730, 410), (800, 560), (900, 700)]; p.shape(Q, (126, 112, 140), 8, (46, 6), .5, 1.25, .18)
    p.shape([(320, 180), (372, 150), (440, 50), (500, 96), (548, 190), (520, 236), (486, 200), (452, 250), (410, 206), (372, 244), (348, 206)], (246, 244, 250), 6, (14, 8), .72, 1.02)
    for a in ([(250, 420), (300, 520), (284, 620)], [(640, 420), (610, 500), (650, 600)], [(170, 560), (200, 640)], [(740, 560), (716, 650)]): p.line(a, 5)
    for x in (375, 515): p.shape(ell(x, 352, 46, 34), (250, 244, 226), 6, (4, 5)); p.flat([(x - 60, 300), (x + 60, 300), (x + 56, 340), (x - 56, 340)], (112, 98, 124)); p.line([(x - 56, 341), (x + 56, 341)], 7); p.flat(ell(x - 4, 366, 13, 14), INK)
    p.shape(bez([(420, 392), (446, 380), (474, 394), (492, 452), (446, 470), (404, 452)], 8), (140, 124, 150), 5); p.line([(374, 524), (420, 506), (478, 506), (520, 530)], 9); return p.out()
