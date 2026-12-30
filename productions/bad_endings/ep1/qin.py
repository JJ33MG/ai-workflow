"""Test film of episode 1, Qin part: one shot per spoken line, everything from the approved proof's stills and clips plus kit.py. No AI cost.
  run.sh qin.py still Q036 ...   three frames per line      run.sh qin.py sheet   contact sheet in order      run.sh qin.py film a b out.mp4   frames a..b"""
import os, sys, json, math, functools, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, cv2
from kit import *
from puppet import cut, put, mat, chain, eye, mouth, union, sway, draw
rc = N.recolour; O_ = "/tmp/claude-0/s/653606993107/scratchpad/bad-endings-ep1/"
def vf(n, t): return F.vf(n, t)
# ---------------------------------------------------------------- actors
@functools.lru_cache(None)
def men():                                                                  # blue body, blue head, purple body, purple head
    a, b, c, d = (x.copy() for x in L.cast()); a[:206] = 0; c[:336] = 0; return a, b, c, d
def actor(im, who, x, y, k=.8, rot=0., head=0., talk=0., look=(0, 0), blink=0., mouth_=None, up=0., brow=0.):
    """Blue (old minister) or purple (round eunuch) of the cast sheet, anywhere, any size, with new eyes and mouth."""
    cb, ch, eb, eh = men(); body, hd, foot, neck = (cb, ch, (560, 672), (558, 225)) if who == "blue" else (eb, eh, (806, 672), (800, 350)); px, py = look; sk = (150, 178, 214) if who == "blue" else (112, 160, 222)
    def f(q):
        if who == "blue":
            for a in (540, 571): q = eye(q, a, 154, 9.5, 9, px, py, .42, blink, skin=sk, lw=1.8)
            return mouth(q, 556, 197, 13, 4 + 12 * talk, lw=2, teeth=False) if mouth_ is None else mouth_(q, 556, 197)
        q = P.skin(q, [P.ell(797, 324, 28, 9)], sk)
        for a in (779, 815): q = eye(q, a, 296, 10, 8, px, py, .46, max(blink, .12), skin=sk, lw=1.8)
        return mouth(q, 797, 326, 20, 2 + 15 * talk, sad=-1, lw=2.2, teeth=talk > .2) if mouth_ is None else mouth_(q, 797, 326)
    A = mat(foot, rot, k, dx=x - foot[0], dy=y - foot[1]); im = shadow(im, x, y - 4, 95 * k * 1.2, 13 * k * 1.3); im = put(im, body, A)
    return put(im, rc(hd, f), chain(A, mat(neck, head, dy=-3 * talk - up)))
@functools.lru_cache(None)
def fist():
    """The emperor's raised arm, recoloured to the purple of the round eunuch: a hand that is not his own."""
    a = N.smash()[1].copy(); c, al = a[..., :3], a[..., 3:]; y = c.mean(2, keepdims=True); d = (y < 74).astype(np.float32) * (F.YY > 118)[..., None]; a[..., :3] = c * (1 - d) + (y * np.float32([1.9, .9, 1.55]) + np.float32([26, 8, 22]) * al / 255) * d; return a
@functools.lru_cache(None)
def sit(): return cut(F.pale(), [(230, 60), (520, 30), (900, 40), (1010, 100), (1000, 220), (850, 180), (800, 330), (980, 470), (1060, 719), (290, 719), (380, 470), (590, 360), (560, 180), (400, 150), (400, 200), (240, 100)], 9)
def spr(im, sp, x, y, k=1., r=0., a=1.): return over(im.copy(), turn(sp, r, k), x, y, a)
def dust(im, t, y=640, n=9, a=.20):
    im = im.copy()
    for i in range(n): u = (t * .5 + i / n) % 1; x = 1350 - 1500 * ((i * .37 + t * .22) % 1); r = 40 + 90 * u; y0, y1, x0, x1 = max(0, int(y - r)), min(720, int(y + r)), max(0, int(x - 2 * r)), min(1280, int(x + 2 * r)); 
    return im
def heat(im, t, y0=330, amp=3.2):
    g = np.clip((F.YY - y0) / 90, 0, 1) * np.clip((720 - F.YY) / 300, .25, 1) * amp; return cv2.remap(im, F.XX + (g * np.sin(F.YY / 9 + t * 9)).astype(np.float32), F.YY, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
@functools.lru_cache(None)
def wheels(): return [cut("a2", ell(x, y, a * .84, b * .86), 0, soft=.8) for x, y, a, b in WH]
WH = [(262, 443, 38, 84), (403, 487, 35, 65)]                               # wheels stand at an angle: turn as a circle, then squash
@functools.lru_cache(None)
def clean():
    """The convoy before the trouble: no smell, no fish cart, a guard who still breathes freely."""
    im = F.img("a2"); w = P.pmask([(240, 60), (262, 60), (322, 90), (345, 158), (322, 165), (290, 130), (245, 108)], [(205, 200), (222, 200), (245, 258), (232, 262)], [(690, 115), (706, 118), (704, 155), (680, 160), (676, 205), (652, 240), (650, 252), (612, 302), (600, 296), (618, 240), (612, 200), (648, 180), (642, 150)]); body = P.pmask([(240, 200), (250, 160), (415, 112), (615, 145), (612, 300), (640, 330), (640, 560), (240, 560)]); im = P.fill(im, w, 1.5, 9, body)
    g = cut("a2", [(950, 150), (1005, 150), (1045, 195), (1040, 285), (1105, 345), (1100, 395), (1035, 400), (1072, 530), (1066, 590), (1104, 612), (1040, 668), (925, 660), (875, 650), (880, 600), (882, 530), (905, 400), (880, 365), (895, 280), (945, 265), (945, 190)], 9)
    im = P.fill(im, np.maximum(union(g), P.pmask([(920, 190), (946, 190), (946, 255), (920, 255)], [(1042, 220), (1068, 220), (1068, 270), (1042, 270)])), 1.5, 15); m = P.pmask([(0, 285), (268, 285), (262, 352), (236, 372), (224, 440), (232, 505), (0, 505)]); im = P.fill(im, m, 1.5, 3, body)
    im = shadow(im, 110, 498, 130, 14, .5); im = over(im, turn(coach(), 0, .62), 96, 372); main = cut("a2", [(258, 188), (262, 165), (415, 118), (602, 158), (590, 305), (604, 312), (590, 420), (440, 545), (380, 552), (360, 480), (300, 500), (262, 530), (224, 470), (232, 380), (268, 355)], 6); im = put(im, main)
    sd = cut("cast", [(1010, 105), (1085, 105), (1095, 200), (1185, 290), (1180, 470), (1140, 560), (1150, 678), (940, 678), (965, 560), (930, 470), (930, 290), (1010, 200)], 12); bg = np.median(F.img("cast")[40:90, 1000:1240].reshape(-1, 3), 0); near = (np.abs(F.img("cast").astype(np.float32) - bg).max(2) < 26).astype(np.uint8); near = cv2.dilate(cv2.morphologyEx(near, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)), np.ones((5, 5), np.uint8)); sd = sd * (1 - cv2.GaussianBlur(near.astype(np.float32), (0, 0), .8))[..., None]; im = shadow(im, 990, 655, 110, 14); return put(im, sd, mat((1050, 672), 0, .90, dx=-62, dy=-20))
def ride(t, img_="a2", hop=1.):
    """The convoy still rolls: carriage jolts, horses nod, wheels turn."""
    j = hop * (2.2 * math.sin(t * 8.1) + 1.4 * math.sin(t * 13.7)); n1, n2 = 6 * osc(t, 1.7), 6 * osc(t, 1.7, 1.2)
    im = warp(F.img(img_) if isinstance(img_, str) else img_, [(410, 270, 170, 190, 0, j), (705, 330, 50, 60, 3 * n1 * .5, n1), (835, 330, 55, 60, 3 * n2 * .5, n2), (1010, 250, 60, 90, 0, 3 * abs(osc(t, 1.8)))])
    for w, (x, y, a, b) in zip(wheels(), WH):
        r = math.radians(t * 110); c, s_ = math.cos(r), math.sin(r); A = np.diag([a / b, 1.]) @ np.array([[c, -s_], [s_, c]]) @ np.diag([b / a, 1.]); p = np.array([x, y], float); im = put(im, w, np.column_stack([A, p - A @ p + (0, j * .3)]))
    return im
# ---------------------------------------------------------------- shots, one per line: f(t, d) -> 1920x1080
def Q033(t, d):                                                             # another idea: he lifts his head out of the smoke
    u = back(seg(t, .15, .6)); im = N.brew_im(t, d); r = cam(im, 1.30 + .10 * ease(t / d), 800, 300 + 40 * (1 - u)); return spr(r, note(0), -99, -99) if False else r
Q034 = lambda t, d: label(N.pills(t, d), t, "PILLS FOR LIVING FOREVER", y=130, t0=.7)
def Q035(t, d):                                                             # he nods wisely, a small lamp of an idea
    im = N.brew_im(t + 3, d); r = cam(im, 2.05 + .12 * ease(t / d), 850, 215 + 7 * osc(t, .9)); return r
def Q036(t, d):                                                             # rusty nail against silver drop
    im = desk(); im = shadow(im, 390, 560, 210, 20); im = shadow(im, 880, 566, 150, 20); im = spr(im, rusty(), 380, 520, 1.15, 3); u = seg(t, d * .42, d * .42 + .3); y = 505 - 420 * (1 - u) ** 2 if u > 0 else -200; sq = math.exp(-max(0, t - d * .42 - .3) * 6) * math.cos(max(0, t - d * .42 - .3) * 22) * (u >= 1)
    q = quick(int(t * 7) % 5); q = cv2.resize(q, (int(q.shape[1] * (1.35 + .22 * sq)), int(q.shape[0] * (1.35 - .25 * sq)))); im = over(im, q, 880, y + 14 * sq)
    if u >= 1: im = light(im, 880, 500, 170, (255, 246, 235), .30 * (.6 + .4 * osc(t, 1.5)))
    r = cam(im, 1.05 + .10 * ease(t / d), 640 + 60 * ease(seg(t, d * .35, d * .6)), 420); r = label(r, t, "RUSTS", 600, 900, .25, size=80); return label(r, t, "NEVER RUSTS", 1370, 900, d * .5, size=80)
def metal(k=9.5):
    im = F.img("g2").astype(np.float32); y = cv2.GaussianBlur(im.mean(2), (0, 0), 1.0) / 255.; s_ = .5 + .5 * np.sin(y * k - 1.1 + F.YY / 190); m = np.clip(y * .62 + s_ * .42, 0, 1); m[im.max(2) < 46] *= .35; return (np.dstack([m * 255, m * 246, m * 236])).clip(0, 255)
@functools.lru_cache(None)
def chrome(): return metal()
@functools.lru_cache(None)
def gman(): return union(cut("g2", [(224, 138), (300, 110), (520, 42), (782, 42), (1040, 132), (1036, 160), (780, 196), (782, 330), (776, 450), (830, 482), (945, 540), (1052, 724), (172, 724), (300, 540), (440, 482), (490, 440), (470, 330), (482, 198), (240, 172)], 6)) / 255.
def Q037(t, d):                                                             # he flexes, a wave of metal runs over him and leaves again
    base = F.img("g2").astype(np.float32); y = -120 + 980 * ease(seg(t, .5, d * .55)); y2 = -160 + 1000 * ease(seg(t, d * .72, d)); a = (1 / (1 + np.exp((F.YY + .25 * F.XX - y - 160) / 9))) * (1 - 1 / (1 + np.exp((F.YY + .25 * F.XX - y2 - 160) / 9))); a = (a * gman())[..., None]
    im = base * (1 - a) + chrome() * a; b = np.exp(-((F.YY + .25 * F.XX - y - 160) / 16) ** 2)[..., None] * gman()[..., None] * (.0 if t > d * .6 else 1.); im = (im + (255 - im) * b * .8).clip(0, 255).astype(np.uint8)
    im = warp(im, [(640, 200, 330, 240, 0, 5 * osc(t, 1.1)), (640, 640, 420, 160, 0, -8 * ease(seg(t, .2, .8)))]); 
    if d * .5 < t < d * .78: im = light(im, 760, 110, 90, (255, 255, 255), .7 * abs(osc(t, 3)))
    return cam(im, 1.10 + .10 * ease(t / d), 660, 330)
@functools.lru_cache(None)
def stoneman():
    """The painted emperor as a mountain: rock texture inside his own ink lines, snow on the hat, the last sun on his right side."""
    im = F.img("g2").astype(np.float32); m = gman(); g = im.mean(2); al = m.copy(); r = np.random.default_rng(8); n = sum(a * cv2.resize(r.normal(0, 1, (h, w)).astype(np.float32), (1280, 720), interpolation=cv2.INTER_CUBIC) for h, w, a in ((9, 14, .10), (28, 46, .09), (90, 150, .05)))
    crack = cv2.resize(r.normal(0, 1, (16, 26)).astype(np.float32), (1280, 720), interpolation=cv2.INTER_CUBIC); crack = np.exp(-(crack / .035) ** 2) * (cv2.resize(r.normal(0, 1, (7, 12)).astype(np.float32), (1280, 720), interpolation=cv2.INTER_CUBIC) > .2)
    y = np.clip(g / 255, 0, 1); base = .20 + .62 * y ** .8; base[g < 40] = .13 + .10 * (F.YY[g < 40] > 330); side = np.clip((F.XX - 480) / 520, 0, 1); base = base * (1 + n) * (1 - .55 * crack)
    o = base[..., None] * (np.float32([150, 112, 128]) * (1 - side[..., None]) + np.float32([112, 142, 206]) * side[..., None]) * 1.25
    o *= 1.16; free = ((im.max(2) > 62) & (F.YY > 196) & (F.YY < 450) & (((F.XX > 455) & (F.XX < 540)) | ((F.XX > 740) & (F.XX < 815)))) | (m < .5); _, lab = cv2.connectedComponents(free.astype(np.uint8), connectivity=4); al = al * (1 - cv2.GaussianBlur(((lab == lab[300, 60]) & (m > .4)).astype(np.float32), (0, 0), .8)); al = np.minimum(al, np.where(((F.XX - 640) ** 2 > 0) & (F.YY > 196) & (F.YY < 262) & ((F.XX < 494) | (F.XX > 768)), 0, 1))
    X = F.XX[0]; edge = np.interp(X, [224, 520, 782, 1036], [140, 42, 42, 134]); f = np.clip(np.minimum(X - 226, 1034 - X) / 60, 0, 1) ** .5; top = edge - f * (13 + 6 * np.sin(X / 63 + .6) + 3 * np.sin(X / 27)); low = edge + f * (16 + 7 * np.sin(X / 37 + 1) + 9 * np.maximum(0, np.sin(X / 58 + 2)) ** 2); band = np.clip((F.YY - top[None]) / 1.5, 0, 1) * np.clip((low[None] - F.YY) / 1.5, 0, 1) * (f[None] > 0)
    v = np.clip((F.YY - top[None]) / np.maximum(1, low - top)[None], 0, 1); sn = (np.float32([250, 240, 236]) * (1 - side[..., None]) + np.float32([214, 236, 254]) * side[..., None]) * (1 - .30 * (v > .62) * 1.)[..., None]; ln = np.clip(1 - np.minimum(np.abs(F.YY - top[None]), np.abs(F.YY - low[None])) / 3.2, 0, 1) * (f[None] > 0) * 1.6; ln = np.clip(ln, 0, 1)
    o = o * (1 - band[..., None]) + sn * band[..., None]; o = o * (1 - ln[..., None]) + 22 * ln[..., None]; al = np.maximum(al, np.maximum(band, ln))
    return np.dstack([o.clip(0, 255) * al[..., None], al * 255]).astype(np.float32)
@functools.lru_cache(None)
def sea_rock():
    """The calm sea of the approved ship shot, the emperor standing in it as big as an island."""
    im = F.pier(); im = P.fill(im, P.pmask([(985, 392), (1050, 300), (1100, 262), (1130, 262), (1170, 330), (1215, 380), (1240, 392)]), 1.5, 9); L_ = stoneman(); A = mat((640, 720), 0, .56, dx=225, dy=-312); top = put(im * 0, L_, A); a = put(im * 0, np.dstack([L_[..., 3:]] * 3 + [L_[..., 3:]]), A)[..., :1] / 255.
    hor = 398; k = np.clip((hor + 6 - F.YY) / 14, 0, 1)[..., None]; o = im * (1 - a * k) + top * k
    ref = top[::-1]; ra = a[::-1]; sh = 2 * hor - 719; M = np.float32([[1, 0, 0], [0, 1, sh]]); ref = cv2.warpAffine(ref.astype(np.float32), M, (1280, 720)); ra = cv2.warpAffine(ra.astype(np.float32), M, (1280, 720)); q = (np.clip((F.YY - hor) / 6, 0, 1) * np.clip((640 - F.YY) / 240, 0, 1) * .62); q = q * ra; o = o * (1 - q[..., None]) + (ref * .62) * q[..., None] * 1.0
    mist = np.exp(-((F.YY - hor + 6) / 26) ** 2) * (.55 + .2 * np.sin(F.XX / 70) + .12 * np.sin(F.XX / 31 + 2)) * np.exp(-((F.XX - 865) / 330) ** 2); o = o + (np.float32([150, 200, 246]) - o) * mist[..., None]; return o.clip(0, 255).astype(np.uint8)
@functools.lru_cache(None)
def gull(k):
    p = Pad(120, 80); a = (-26, -4, 20)[k]
    for s_ in (-1, 1): p.shape(bez([(60, 40), (60 + s_ * 26, 30 + a * .7), (60 + s_ * 52, 34 + a), (60 + s_ * 28, 42 + a * .4)], 8), (250, 244, 236), 3, (2, 4))
    p.shape(ell(60, 42, 13, 8), (250, 244, 236), 3, (2, 3)); return p.out()
def Q038(t, d):                                                             # he bites on a stone; cut: he stands in the sea as a mountain, gulls around his hat
    T = d * .43
    if t < T:
        g = abs(osc(t, 2.2)); im = warp(F.img("g2"), [(620, 392, 90, 46, 0, 9 * g)]); im = P.draw(im, (560, 430, 670, 540), lambda dd, q: None); im = spr(im, stone(), 610, 484 - 9 * g, .80, 5 * osc(t, 1.1)); im = put(im, cut("g2", [(470, 470), (520, 458), (566, 462), (590, 470), (591, 484), (570, 494), (520, 500), (470, 512)], 0, soft=.8), mat((500, 480), 0, 1, dy=-9 * g))
        return cam(im, 1.75 + .35 * ease(t / T), 630, 400)
    k = t - T; im = sea_rock(); w = np.clip((F.YY - 396) / 60, 0, 1); im = cv2.remap(im, F.XX + (w * 3.2 * np.sin(F.YY / 5.5 + k * 3.2)).astype(np.float32), F.YY, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
    for i in range(5): a = k * (.35 + .06 * i) + (.2, 2.7, .75, 3.0, 2.3)[i]; im = spr(im, gull([0, 1, 2, 1][int(k * 9 + i) % 4]), 865 + (285 + 34 * i) * math.cos(a), 150 - (50 + 14 * i) * math.sin(a), .42 + .05 * i, 8 * math.cos(a))
    return cam(im, 1.84 - .29 * ease(k / (d - T)), 866, 250 + 20 * ease(k / (d - T)))
@functools.lru_cache(None)
def stone(): p = Pad(130, 120); p.shape(bez([(14, 66), (26, 28), (62, 10), (104, 26), (118, 66), (98, 102), (54, 110), (22, 96)], 8), (132, 122, 124), 5, (11, 12), .5, 1.4, .3); [p.line(l, 2.6, (62, 50, 58)) for l in ([(44, 30), (56, 50), (50, 66), (64, 82)], [(56, 50), (78, 46)], [(88, 70), (98, 84)])]; [p.flat(ell(x, y, a, a * .7), (92, 82, 88)) for x, y, a in ((36, 60, 4), (80, 30, 3.4), (74, 94, 4), (96, 54, 3))]; return p.out()
def Q039(t, d):                                                             # ladle pours silver metal, close
    im = F.img("f_pills"); im = sway(im, (735, 480, 14, 80), 3.5, t, 3.2, 40, .6); im = sway(im, (1000, 180, 110, 180), 9, t, .5, 130, .8); im = P.flame(im, t, 205, 230, 46); f = 1 + .06 * math.sin(t * 9)
    im = warp(im, [(660, 330, 120, 90, 0, 5 * osc(t, .7))]); z = ease(t / d); return light(cam(im, 1.75 + .5 * z, 700 + 25 * z, 440 + 50 * z), 700, 560, 300, (240, 250, 255), .10 * f) if False else cam(im, 1.75 + .5 * z, 700 + 25 * z, 440 + 50 * z)
def desk_thermo(t, lev, sk, fl=None):
    im = shadow(desk(), 600, 610, 420, 22, .55); im = spr(im, thermo(), 590, 490, 1.22); L_ = int(660 * lev)
    return P.draw(im, (240, 440, 1010, 500), lambda dd, q: (dd.rounded_rectangle([*q([(262, 458)])[0], *q([(285 + L_, 475)])[0]], 8 * dd.S, fill=(104, 112, 130)), dd.line(q([(290, 463), (278 + L_, 463)]), fill=(236, 244, 250), width=4 * dd.S)), 3)
@functools.lru_cache(None)
def orb_map(R):
    v, u = np.mgrid[-R:R, -R:R].astype(np.float32) / R; r2 = u * u + v * v; return u, v, r2, np.sqrt(np.clip(1 - r2, 0, 1))
def orb(R, src, cx, cy, span, tint=.62, a=0.):
    """A drop of liquid silver with the room mirrored in it (fish-eye), inked edge, painted highlights."""
    u, v, r2, nz = orb_map(R); f = .50 + .50 * r2 ** 1.1; c, s_ = math.cos(a), math.sin(a); q = cv2.remap(src, (cx + (u * c - v * s_) * f * span).astype(np.float32), (cy + (u * s_ + v * c) * f * span).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT).astype(np.float32)
    g = q.mean(2, keepdims=True); sil = np.clip(40 + g * 1.05, 0, 255) * np.float32([1.03, 1.0, .95]); o = q * (1 - tint) + sil * tint; sh = np.clip(1.06 - .62 * np.clip(r2, 0, 1) ** 2.2 - .20 * np.clip(u * .5 + v * .7, 0, 1), .2, 1.2)[..., None]; o = o * sh
    rim = np.exp(-((np.sqrt(r2) - .86) / .05) ** 2) * np.clip(u * .6 + v * .8, 0, 1); o = o + (255 - o) * rim[..., None] * .55
    for x, y, a_, b, k in ((-.42, -.50, .20, .11, .95), (-.16, -.70, .07, .04, .8)): w = 1 / (1 + np.exp(((((u - x) * .8 - (v - y) * .6) / b) ** 2 * .35 + (((u - x) * .6 + (v - y) * .8) / a_) ** 2 - 1) * 7)); o = o + (255 - o) * w[..., None] * k
    e = np.clip((np.sqrt(r2) - (1 - 7.5 / R - .008)) * R / 1.6, 0, 1)[..., None]; o = o * (1 - e) + np.float32(INK[::-1]) * e; al = np.clip((1 - np.sqrt(r2)) * R / 1.4, 0, 1) * 255; return np.dstack([o[..., ::-1].clip(0, 255), al]).astype(np.uint8)
def Q040(t, d):                                                             # thermometer (under 3 s), then the metal runs over the table in drops
    T = min(2.7, d * .52)
    if t < T: r = cam(desk_thermo(t, .14 + .72 * ease(seg(t, .1, T * .9)), 0), 1.10 + .22 * ease(t / T), 590 + 90 * ease(t / T), 440); return label(r, t, "MERCURY", y=230, t0=T * .38, size=120)
    k = t - T; im = desk(); room = soft_room()
    for i, (x0, v, y, R, w) in enumerate(((-90, 560, 530, 34, .1), (-150, 760, 585, 56, 0.), (-300, 900, 640, 82, .15), (-520, 820, 548, 40, .3), (-640, 1000, 610, 66, .2))):
        x = x0 + v * (k + .34) - 60 * k * k; wob = 1 + .05 * math.sin(k * 13 + i); im = shadow(im, x + 10, y + R * .92, R * 1.1, R * .20, .6); q = orb(R * 2, room, 640 - x * .2, 330, 420, .7, x / R * .16); q = cv2.resize(q, (int(2 * R * wob), int(2 * R / wob)), interpolation=cv2.INTER_AREA); im = over(im.copy(), q, x, y)
    return cam(im, 1.18 + .10 * k, 660, 500)
@functools.lru_cache(None)
def soft_room(): return (cv2.GaussianBlur(F.img("f3"), (0, 0), 16).astype(np.float32) * 1.75 + 26).clip(0, 255).astype(np.uint8)
@functools.lru_cache(None)
def skull_room(): im = F.img("d_mirror").copy(); return im
def Q041(t, d):                                                             # he admires himself in the drop; the mirror image turns into a skull; the fly pays for it
    im = desk(); R = 232; T = d * .50; j = 1 + .012 * math.sin(t * 3); u = ease(seg(t, T, T + .22)); k0 = ease(t / T); a = orb(R, F.img("g2"), 645 + 14 * osc(t, .6), 285 + 8 * osc(t, 1.2), 470 - 90 * k0, .42) if u < 1 else 0; b = orb(R, skull_room(), 918, 232 + 6 * abs(osc(t, 2.4)), 250 - 40 * ease(seg(t, T, d)), .30) if u > 0 else 0
    q = a if u <= 0 else b if u >= 1 else (a * (1 - u) + b * u).astype(np.uint8); im = shadow(im, 660, 640, 250, 34, .7); q = cv2.resize(q, (int(2 * R * j), int(2 * R / j)), interpolation=cv2.INTER_AREA); im = over(im.copy(), q, 640, 405)
    if u > 0: im = light(im, 640, 400, 420, (90, 220, 120), .22 * u); im = P.draw(im, (0, 0, 1280, 720), lambda dd, q_: None)
    r = cam(im, 1.16 + .16 * ease(t / d), 640, 400); fx, fy = 1130, 330
    if t < T + .30: w = 1 - ease(seg(t, .2, T)); r = over(r, turn(F.fly(int(t * 30) % 2), 12 * math.sin(t * 7), .9), fx + 520 * w + 40 * math.sin(t * 9) * w, fy - 200 * w + 30 * math.sin(t * 6) * w)
    else: k = t - T - .30; r = over(r, turn(F.fly(1), 180 + 160 * min(k, .6), .9), fx + 330 * min(k, .62), min(fy + 1500 * k * k - 200 * k, 905))
    return label(r, t, "POISON", x=1560, y=300, t0=T + .12, size=130)
def Q042(t, d):                                                             # the pill stops in front of the open mouth
    im = F.img("g2"); w = .5 * osc(t, 6); hold = ease(seg(t, .1, .5)); im = warp(im, [(560, 480, 110, 90, 26 * hold + w, -34 * hold)]); r = cam(im, 1.15 + .75 * ease(t / d), 640, 330 - 10 * ease(t / d)); return label(r, t, "WE DO NOT KNOW", y=130, t0=d * .35)
def Q043(t, d):
    T = .30 * d
    if t < T: return cam(vf("g", .75 + t * .55 / T), 1.42, 640, 300)
    u = (t - T) / (d - T); q = seg(u, .45, .7); return cam(vf("g", 1.55 + u * 1.45), 1.42 + .25 * ease(u), 640 + q * 5 * math.sin(t * 60), 290 + q * 4 * math.sin(t * 47), rot=.7 * q * math.sin(t * 38))
def Q044(t, d): im = ride(t, clean()); r = cam(im, 1.75 - .42 * ease(t / d), 420 + 260 * ease(t / d), 290); return label(r, t, "TOUR NUMBER 5", t0=.5)
def Q045(t, d):                                                             # heat, close to the turning wheel
    im = heat(ride(t, clean(), 1.6), t, 250, 1.8); im = light(im, 800, 100, 260, (110, 190, 255), .28 + .06 * osc(t, .7)); r = cam(im, 2.1 - .1 * t / d, 500 + 40 * t / d, 420); return label(r, t, "SUMMER, 210 BC", t0=.3)
Q046 = lambda t, d: N.dies(t * .9, 5.6)                                      # he fans himself, sweats, gets worse
def Q047(t, d):                                                             # a minister wants to say it; hands shut his mouth
    im = hall(); T = d * .48; k = seg(t, T, T + .12); sh = math.exp(-max(0, t - T) * 7) * math.sin(t * 60) * (t > T); tk = (abs(osc(t, 3)) * .7 + .3) * (1 - k) * (t > .15)
    im = actor(im, "purple", 1010, 690, 1.12, head=-6 * k, look=(-.9, 0), blink=.1); im = actor(im, "blue", 640 + 6 * sh, 1080, 1.75, head=3 * osc(t, .9) * (1 - k) + 4 * sh, talk=tk, look=(.3 - .9 * k, -.2 * k), up=8 * k)
    hands = N.window(); L1, L2 = hands[4], hands[5]
    for i, (x0, y0, x, y, r) in enumerate(((-60, 300, 598, 236, 70), (1340, 330, 676, 240, -80), (640, 760, 640, 262, 0))):
        u = back(seg(t, T + i * .07, T + .14 + i * .07)); 
        if u > 0: X, Y = x0 + (x - x0) * u, y0 + (y - y0) * u; im = reach(im, x0, y0, X, Y, i)
    return cam(im, 1.28 + .22 * k, 650, 285 + 10 * sh)
def reach(im, x0, y0, x, y, i):
    """A sleeve with a flat hand that comes from outside the picture."""
    a = math.atan2(y - y0, x - x0); c, s_ = math.cos(a), math.sin(a); R = lambda u, v: (x + u * c - v * s_, y + u * s_ + v * c); col = [(120, 40, 60), (54, 96, 66), (92, 50, 100)][i]; p = Pad(1280, 720, 2)
    p.shape([R(-900, -62), R(-70, -40), R(-60, 40), R(-900, 66)], col, 5, (4, 9)); p.shape([R(-82, -45), R(-58, -43), R(-52, 43), R(-78, 46)], (214, 150, 70), 4, (3, 5)); p.shape(bez([R(-60, -20), R(-20, -28), R(8, -26), R(18, 0), R(6, 28), R(-24, 28), R(-60, 20)], 8), (236, 182, 138), 4, (4, 7))
    for v in (-19, -6, 7, 20): p.shape(bez([R(0, v - 6), R(36, v - 6), R(43, v), R(36, v + 6), R(0, v + 6)], 6), (236, 182, 138), 3.4, (2, 5))
    return over(im, p.out(), 640, 360)
def whistle(q, x, y): return mouth(q, x, y, 9, 9, lw=2.4, teeth=False, tongue=False)
def Q048(t, d):                                                             # everybody studies the ceiling and whistles
    im = hall(); s1 = 3 * osc(t, .8); w = whistle; im = actor(im, "blue", 420, 705, 1.0, rot=s1 * .4, head=-9 + s1, look=(.25, -1), mouth_=w); im = actor(im, "purple", 830, 705, 1.05, rot=-s1 * .4, head=9 - s1, look=(-.35, -1), mouth_=w)
    r = cam(im, 1.24 + .06 * t / d, 640, 400)
    for i in range(6):
        u = (t * .55 + i / 6) % 1; x = (1000 if i % 2 else 560) + (150 if i % 2 else -120) * u + 18 * math.sin(u * 9); r = over(r, turn(note(i % 2), 14 * math.sin(u * 8 + i), 1.5), x, 520 - 380 * u, min(1, 4 * u) * (1 - ease(seg(u, .75, 1))))
    return r
def Q049(t, d): r = cam(vf("h", min(t * 2.4 / d, 3)), 1.03 + .22 * ease(t / d), 640, 335); return tintall(r, (1.15, .95, .85), .38 * ease(seg(t, d * .6, d)))
Q050 = lambda t, d: N.peek(t, d + 1.2)
def path(u): x = 1010 - 800 * u; return x, 210 + 330 * u + 60 * math.sin(u * 9)
@functools.lru_cache(None)
def coach():
    a = cut("a2", [(258, 188), (264, 168), (415, 122), (600, 160), (588, 300), (604, 312), (580, 400), (440, 470), (436, 540), (400, 552), (368, 500), (366, 460), (300, 460), (292, 510), (262, 528), (228, 480), (232, 385), (266, 355)], 5); x0, y0, x1, y1 = 205, 95, 615, 530; q = a[y0:y1, x0:x1]; al = q[..., 3:]; return np.dstack([(q[..., 2::-1] / np.maximum(al, 1) * 255).clip(0, 255), al]).astype(np.uint8)
def Q051(t, d):                                                             # a very long way on the map
    im = parchment().copy(); u = ease(seg(t, .2, d)); n = 46
    for i in range(n): x, y = path(i / (n - 1)); cv2.circle(im, (int(x), int(y)), 5, (40, 40, 170) if i / n < .30 * u else (70, 80, 110), -1, cv2.LINE_AA)
    cv2.drawMarker(im, tuple(int(v) for v in path(0)), (30, 30, 180), cv2.MARKER_TILTED_CROSS, 40, 9, cv2.LINE_AA); x, y = path(.30 * u); im = shadow(im, x, y + 24, 60, 9, .5); im = spr(im, coach(), x, y - 26 + 3 * math.sin(t * 16), .30, 4 * math.sin(t * 11))
    r = cam(im, 1.75 - .72 * ease(seg(t, .1, d * .7)), 960 - 330 * ease(seg(t, .1, d * .7)), 270 + 90 * ease(seg(t, .1, d * .7))); return label(r, t, "2 MONTHS TO THE PALACE", t0=d * .45)
@functools.lru_cache(None)
def angry(i):
    """A man of the crowd, cut from the approved stills: grey-robed servant or the shouting soldier, angry, mouth open, own robe colour. RGBA sprite, feet cut off."""
    kind = i % 3; r = np.random.default_rng(i + 3)
    if kind < 2:
        L_ = cut("j_dinner", [(905, 330), (925, 290), (950, 262), (1010, 254), (1045, 272), (1075, 280), (1078, 300), (1050, 330), (1030, 365), (1062, 400), (1084, 470), (1090, 560), (890, 560), (885, 470), (915, 410), (960, 385), (925, 372), (908, 350)], 6)
        def f(q):
            q = P.skin(q, [P.ell(952, 339, 20, 8, 6)], (108, 164, 226)); q = mouth(q, 953, 346, 29, 25, 4, teeth=True, tongue=False, lw=3); 
            for x, y in ((941, 313), (966, 316)): q = eye(q, x, y, 9, 8, -.7, .2, .5, .2, skin=(108, 164, 226), lw=2.)
            return P.draw(q, (915, 280, 1000, 320), lambda dd, z: (dd.line(z([(927, 293), (948, 304)]), fill=P.INK, width=6 * dd.S), dd.line(z([(955, 305), (984, 292)]), fill=P.INK, width=7 * dd.S)), 3)
        L_ = rc(L_, f); box = (885, 250, 1092, 556)
    else:
        L_ = cut("l2", [(572, 110), (600, 92), (628, 72), (676, 74), (690, 112), (662, 130), (670, 170), (650, 200), (690, 226), (716, 262), (716, 380), (500, 380), (505, 250), (540, 232), (580, 215), (574, 170)], 5)
        L_ = rc(L_, lambda q: P.draw(q, (575, 110, 660, 150), lambda dd, z: (dd.line(z([(584, 126), (606, 139)]), fill=P.INK, width=6 * dd.S), dd.line(z([(614, 139), (646, 124)]), fill=P.INK, width=6 * dd.S)), 3)); box = (500, 72, 718, 378)
    x0, y0, x1, y1 = box; q = L_[y0:y1, x0:x1].astype(np.float32); al = q[..., 3:]; c = q[..., :3] / np.maximum(al, 1) * 255
    if kind < 2: low = np.clip((F.YY[y0:y1, x0:x1] - 372) / 6, 0, 1)[..., None]; tint = np.float32([(.62, .72, 1.25), (.62, .95, .72), (1.15, .78, .70), (.66, .88, 1.12)][i // 3 % 4]); sat = c.max(2, keepdims=True) - c.min(2, keepdims=True); low = low * (sat < 62); c = c * (1 - low) + c * tint * low
    q = np.dstack([c.clip(0, 255), al]).astype(np.uint8)[..., [2, 1, 0, 3]]; q = cv2.copyMakeBorder(q, 2, 2, 2, 2, cv2.BORDER_CONSTANT); return q if i % 2 else q[:, ::-1]
@functools.lru_cache(None)
def dim(i, k, rim=0):
    q = angry(i).astype(np.float32); y = np.linspace(1.08, .55, q.shape[0])[:, None, None]; return np.dstack([(q[..., :3] * k * y * np.float32([1.10, .86, .92])).clip(0, 255), q[..., 3:]]).astype(np.uint8)
@functools.lru_cache(None)
def armt(i):
    """A painted raised fist (the emperor's own arm, plain sleeve) that holds a burning torch."""
    L_ = (fist() if i % 2 else N.smash()[1]).copy(); x0, y0, x1, y1 = 740, 24, 1016, 392; q = L_[y0:y1, x0:x1]; al = q[..., 3:]; c = (q[..., :3] / np.maximum(al, 1) * 255); YX = F.YY[y0:y1, x0:x1]; skin = (c[..., 2] > 150) & (c[..., 1] > 95) & (YX < 125); g = c.mean(2, keepdims=True); rob = np.clip(34 + g * .62, 0, 255) * np.float32([(.86, .72, 1.12), (.95, .72, .92), (.70, .80, 1.10)][i % 3]); c = np.where(skin[..., None] | (g < 34), c, rob); return np.dstack([c.clip(0, 255), al]).astype(np.uint8)[..., [2, 1, 0, 3]]
@functools.lru_cache(None)
def night_town():
    im = np.zeros((720, 1280, 3), np.float32); y = np.linspace(0, 1, 720)[:, None, None]; im[:] = np.float32([66, 30, 40]) * (1 - y) + np.float32([44, 52, 130]) * y; r = np.random.default_rng(2)
    im = im * (1 + .06 * cv2.resize(r.normal(0, 1, (12, 20)).astype(np.float32), (1280, 720), interpolation=cv2.INTER_CUBIC))[..., None]; im = im.clip(0, 255).astype(np.uint8); p = Pad(1280, 720, 2)
    for x, w, h, c in ((90, 210, 330, (52, 30, 58)), (400, 250, 250, (46, 26, 54)), (690, 190, 390, (56, 32, 58)), (930, 240, 280, (46, 28, 54)), (1190, 230, 360, (54, 30, 58))):
        y0 = 560 - h; p.shape([(x - w * .40, y0 + 60), (x + w * .40, y0 + 60), (x + w * .40, 720), (x - w * .40, 720)], c, 5, (12, 0), .6, 1.4, .16)
        for j in range(1 + (h > 300)): yy = y0 + 118 * j; p.shape(bez([(x - w * .62, yy + 62), (x - w * .40, yy + 34), (x - w * .20, yy - 6), (x + w * .20, yy - 6), (x + w * .40, yy + 34), (x + w * .62, yy + 62), (x, yy + 72)], 6), (74, 40, 62), 5, (8, 10), .55, 1.6, .2); [p.line([(x + w * a * .30, yy), (x + w * a * .52, yy + 58)], 2.6, (30, 14, 30)) for a in (-1, -.6, -.2, .2, .6, 1)]
        for a in (-.2, .2): yy = y0 + 96; p.shape([(x + w * a - 17, yy), (x + w * a + 17, yy), (x + w * a + 17, yy + 46), (x + w * a - 17, yy + 46)], (240, 164, 74), 4, (3, 4), .8, 1.1); p.line([(x + w * a, yy), (x + w * a, yy + 46)], 3); p.line([(x + w * a - 17, yy + 23), (x + w * a + 17, yy + 23)], 3)
    return cv2.GaussianBlur(over(im, p.out(), 640, 360), (0, 0), 1.7)
def Q052(t, d):                                                             # a crowd of painted men; torches light up one by one, then they start to shout
    u = ease(t / d); im = tintall(night_town(), (.95, .92, 1.1), .1); im = light(im, 640, 560, 620, (40, 110, 240), .12 + .42 * u)
    rows = ((8, 470, .74, .50), (7, 590, 1.0, .74), (5, 760, 1.5, 1.0))
    for row, (n, y, k, br) in enumerate(rows):
        for i in range(n):
            x = 1280 * (i + .5 * (row % 2) + .22) / n; j = (i * 5 + row * 7) % 12; sh = ease(seg(t, .3 + .12 * ((i * 3 + row) % 5), .9 + .12 * ((i * 3 + row) % 5))); b = 10 * k * abs(osc(t, 1.5 + .17 * (i % 4), i * 1.7 + row)) * sh; on = seg(t, .12 + .11 * ((i * 5 + row * 3) % 13), .30 + .11 * ((i * 5 + row * 3) % 13))
            if (i + row) % 2 == 0 and on > 0:
                a = armt(i + row); hx, hy = x + 74 * k, y - 126 * k - 30 * ease(on) * k - b; w = 7 * osc(t, 1.3, i + row); fk = .62 * k; X, Y = hx + 74 * fk, hy - 132 * fk
                im = P.draw(im, (max(0, int(X - 60)), max(0, int(Y - 150 * k)), min(1280, int(X + 60)), min(720, int(Y + 70 * k))), lambda dd, q: (dd.line(q([(X - 7 * k, Y + 52 * k), (X + 5 * k, Y - 62 * k)]), fill=P.INK, width=int(17 * k * dd.S)), dd.line(q([(X - 7 * k, Y + 50 * k), (X + 5 * k, Y - 60 * k)]), fill=(128, 74, 44), width=int(9 * k * dd.S))), 2) if 60 < X < 1220 and Y > 40 else im
                im = spr(im, flame_s(int(t * 10 + i) % 4), X + 6 * k, Y - 98 * k, .52 * k * ease(on)); im = over(im.copy(), turn((a * np.float32([br, br, br, 1])).astype(np.uint8), 0, fk), hx, hy); im = light(im, X, Y - 90 * k, 150 * k, (50, 150, 255), .34 * on)
            im = spr(im, dim(j, br), x, y - 18 * k - b, .92 * k, 2.5 * osc(t, 1.4, i + row))
    r = cam(im, 1.05 + .20 * u, 640 + 40 * u, 400); return label(r, t, "REVOLT?", y=170, t0=d * .55, size=120)
@functools.lru_cache(None)
def flame_s(k):
    p = Pad(150, 210); r = np.random.default_rng(k + 20); j = lambda: r.uniform(-8, 8); B_ = ((75, 200), (38, 168), (44, 118), (62, 96), (58, 58), (78, 12), (92, 60), (104, 96), (116, 126), (110, 170))
    p.shape(bez([(x + j() * .6, y + j() * (y < 150)) for x, y in B_], 8), (232, 92, 34), 4, (6, 5), .75, 1.2, .1)
    for s_, c in ((.70, (250, 168, 50)), (.42, (255, 238, 160))): p.flat(bez([(75 + (x - 75) * s_ + j() * .4, 196 + (y - 200) * s_) for x, y in B_], 8), c)
    return p.out()
def Q053(t, d):                                                             # they pull the curtains shut, a finger on the lips
    T = d * .35; f = N.peek(2.0 + t * .5, 9.); u = ease(seg(t, T, T + .55)); cc = cam(P.drape()); g = int(960 * u)
    if g > 4: a = cv2.resize(cc[:, :960], (g, H)); b = cv2.resize(cc[:, 960:], (g, H)); f = f.copy(); f[:, :g] = a; f[:, W - g:] = b; cv2.line(f, (g, 0), (g, H), (24, 12, 16), 8); cv2.line(f, (W - g, 0), (W - g, H), (24, 12, 16), 8)
    r = label(f, t, "TOP SECRET", y=540, t0=T + .55, size=150); k = math.exp(-max(0, t - T - .6) * 9) * (t > T + .6); return np.roll(r, int(8 * k * math.sin(t * 80)), 1) if k > .05 else r
@functools.lru_cache(None)
def faces():
    o = []
    for n, x, y, r in (("i2", 527, 205, 142), ("i2", 776, 205, 146), ("l2", 578, 180, 78), ("l2", 990, 268, 72), ("j_dinner", 1003, 330, 80)):
        im = F.img(n); x0, y0 = int(x - r), int(y - r); q = cv2.copyMakeBorder(im, 200, 200, 200, 200, cv2.BORDER_REFLECT)[y0 + 200:y0 + 200 + 2 * r, x0 + 200:x0 + 200 + 2 * r]; q = cv2.resize(q, (300, 300), interpolation=cv2.INTER_CUBIC); m = Image.new("L", (900, 900)); ImageDraw.Draw(m).ellipse([20, 20, 880, 880], fill=255); m = np.array(m.resize((300, 300), Image.LANCZOS)); p = Pad(330, 330, 3); p.shape(ell(165, 165, 154, 154), (176, 122, 48), 5, (6, 8), .6, 1.3); b = p.out(); a = cv2.resize(m, (290, 290))[..., None] / 255.; b[20:310, 20:310, :3] = b[20:310, 20:310, :3] * (1 - a) + cv2.resize(q, (290, 290))[..., ::-1] * a; o.append(b)
    return o
def Q054(t, d):                                                             # five faces, five lit medallions, the count goes up
    r = cv2.GaussianBlur(cam(hall(), 1.2, 640, 300), (0, 0), 6); r = (r * .6).astype(np.uint8); n = 0
    for i, f in enumerate(faces()):
        T = .1 + i * (d * .6) / 5; u = back(seg(t, T, T + .22)); n += t > T
        if u > 0: r = over(r, turn(f, 3 * osc(t, 1.1, i), 1.16 * max(.05, u)), 235 + 362 * i, 450 + (54 if i % 2 else -20) + 5 * osc(t, 3, i))
    return label(r, t, f"{n} PEOPLE KNOW" if n > 1 else "1 PERSON KNOWS", y=890, t0=0, size=110)
def Q055(t, d): return cam(vf("j", t * 3.0 / d), 1.03 + .06 * t / d, 700, 350)
@functools.lru_cache(None)
def eaten():
    """The dinner still, after dinner: steam and food gone, a clean bowl and two bones on the servant's tray."""
    im = F.img("j_dinner"); m = P.pmask([(736, 262), (752, 150), (775, 60), (850, 40), (930, 60), (925, 160), (892, 262), (884, 318), (888, 352), (866, 360), (750, 358), (740, 322)]); im = P.fill(im, m, 1.6, 5); wl = cv2.GaussianBlur(np.repeat(np.median(F.img("j_dinner")[:, 1090:1130], 1)[:, None].astype(np.float32), 8, 1), (0, 0), 30)[:, :1]; g_ = cv2.GaussianBlur((m > 20).astype(np.float32) * (F.XX > 764) * (F.YY < 330), (0, 0), 7) * np.clip((F.XX - 762) / 4, 0, 1); g_ = np.maximum(g_, ((F.XX > 766) & (F.XX < 925) & (F.YY < 316)).astype(np.float32)); g_ = cv2.GaussianBlur(g_, (0, 0), 1.2) * np.clip((960 - F.XX) / 60, 0, 1); im = (im * (1 - g_[..., None]) + wl * g_[..., None]).astype(np.uint8); p = Pad(1280, 720, 3)
    p.shape(bez([(748, 322), (770, 316), (850, 316), (872, 322), (858, 350), (836, 364), (786, 364), (762, 350)], 8), (150, 86, 44), 4, (6, 8), .6, 1.35, .14); p.shape(ell(810, 321, 62, 10), (96, 50, 34), 4, (-4, -5), .7, 1.2)
    for x, y, a in ((862, 356, -10), (882, 361, 14)): Q = lambda u, v: rot([(x + u, y + v)], a, (x, y))[0]; p.shape([Q(-20, -3), Q(16, -3), Q(16, 3), Q(-20, 3)], (246, 232, 204), 2.6, (1, 2)); [p.shape(ell(*Q(u, v), 5, 4.4), (246, 232, 204), 2.4, (1, 2)) for u, v in ((-21, -4), (-21, 4), (18, -4), (18, 4))]
    for x, y in ((830, 366), (784, 368), (741, 362)): p.flat(ell(x, y, 2.6, 1.8), (250, 244, 230))
    return over(im, p.out(), 640, 360)
def Q056(t, d):                                                             # empty bowl back; the round one chews, licks his lips and burps; the servant stares
    im = eaten(); T = d * .50; c = abs(osc(t, 2.7)) * (t < T); im = warp(im, [(566, 232, 30, 24, -5 * c, 3 * c), (622, 232, 30, 24, 5 * c, 3 * c), (592, 246, 40, 20, 0, 4 * c)]); sk = (96, 160, 232); u = seg(t, T, T + .5)
    for x, y in ((573, 224), (620, 222), (600, 240), (584, 238)): im = P.draw(im, (560, 210, 640, 250), lambda dd, q, x=x, y=y: dd.ellipse([*q([(x - 2.4, y - 1.7)])[0], *q([(x + 2.4, y + 1.7)])[0]], fill=(236, 246, 250), outline=(40, 40, 60)), 4) if t < T + .25 or x < 590 else im
    if 0 < u < 1: a = math.pi * u; x = 594 + 26 * math.cos(a); y = 228 + 4 * math.sin(a); im = P.draw(im, (555, 205, 640, 260), lambda dd, q: dd.polygon(q(ell(x, y + 5, 9, 11)), fill=(214, 92, 96), outline=P.INK, width=2 * dd.S), 4)
    if t > T + .55:
        k = t - T - .55; o = 13 * math.exp(-k * 3); im = mouth(im, 594, 230, 24, 5 + o, lw=2.6, teeth=False)
        for i in range(2): im = over(im.copy(), turn(puffy(i), 0, .16 + .22 * k + .06 * i), 632 + 70 * k + 26 * i, 214 - 40 * k - 14 * i, max(0, .85 - .55 * k))
    st = ease(seg(t, .1, .4)); bl = bump(t, T - .1, .07) + bump(t, T + .8, .07)
    for x, y in ((945, 311), (966, 313)): im = eye(im, x, y, 10.5 + st, 6 + 6 * st, -.55, .55 - .9 * (t > T), .40, min(1, bl), skin=(92, 150, 224), lw=2.2)
    if st > .5: im = P.skin(im, [P.ell(951, 338, 19, 8)], (108, 164, 226)); im = mouth(im, 947, 341, 13, 10, lw=2.6, teeth=False)
    return cam(im, 2.02 + .16 * ease(t / d), 765, 285)
# ---------------------------------------------------------------- second passage: the smell
def Q068(t, d):                                                             # a question for a shut curtain
    im = L.street(); im = P.cloth(im, ((292, 0), (724, 0), (720, 424), (300, 424)), .95); bow = ease(seg(t, .5, 1.1)) * (1 - .5 * ease(seg(t, d - .7, d - .2))); u = ease(seg(t, 0, .5)); im = actor(im, "blue", 980 + 260 * (1 - u), 672, .86, rot=-13 * bow, head=-4 * bow, talk=(abs(osc(t, 3)) * .7) * (t > 1), look=(-.9, .1)); im = spr(im, scroll(260, 170), 872 + 260 * (1 - u) - 34 * bow, 408 + 34 * bow, .52, -6 + 6 * bow); return cam(im, 1.12 + .08 * t / d, 740, 380)
@functools.lru_cache(None)
def dead():
    """The pale emperor without the warm specks the first recolouring left on his skin."""
    im = F.pale().astype(np.float32); m = cv2.GaussianBlur(P.pmask([(604, 170), (770, 180), (772, 300), (745, 345), (690, 350), (620, 340), (600, 260)]).astype(np.float32) / 255, (0, 0), 1.5); w = np.clip((im[..., 2] - im[..., 0] - 6) / 14, 0, 1) * m; w = cv2.GaussianBlur(cv2.dilate(w, np.ones((5, 5))), (0, 0), 1.6)[..., None] * m[..., None]; g = im.mean(2, keepdims=True); return (im * (1 - w) + np.minimum(185, g) * np.float32([1.14, 1.0, .84]) * w).clip(0, 255).astype(np.uint8)
@functools.lru_cache(None)
def dead_sit(): L_ = sit().copy(); L_[..., :3] = dead() * (L_[..., 3:] / 255.); return L_
@functools.lru_cache(None)
def round_head():
    b = N.window()[3].copy(); w = (b[..., :3].min(2) > 175) & (F.XX > 850) & (F.YY < 190); w = cv2.dilate(w.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0; return b * (~w)[..., None]
def Q069(t, d):                                                             # the round eunuch pops up behind the sofa and does the talking; the dead mouth flaps along
    base = dead(); im = base; u = back(seg(t, d * .18, d * .18 + .3)); dn = ease(seg(t, d - .30, d - .05)); up = u * (1 - dn); B, hr = round_head(), N.window()[5]; tk = abs(osc(t, 2.9)) * abs(osc(t, .8, .6)) ** .5 * (t > d * .30) * (t < d - .4); tk = float(tk); side = -.95 if t % 1.5 < 1.0 else .8
    if up > 0:
        def f(g):
            g = P.skin(g, [P.ell(790, 342, 49, 44)], (108, 158, 222)); g = mouth(g, 786, 342, 46, 5 + 34 * tk, 4)
            for x, y, r, q in ((717, 250, 24, 25), (805, 227, 26, 27)): g = eye(g, x, y, r, q, side, .1, .34, .30, skin=(120, 164, 220))
            return g
        X, Y = 918, 268 + 260 * (1 - up); A = mat((775, 245), 5 * osc(t, .9), .74, dx=X - 775, dy=Y - 245); im = P.draw(im, (820, 60, 1100, 620), lambda dd, q: (dd.polygon(q([(X - 130, Y + 320), (X - 112, Y + 150), (X - 60, Y + 104), (X + 60, Y + 104), (X + 84, Y + 150), (X + 84, Y + 320)]), fill=(104, 50, 104), outline=P.INK, width=4 * dd.S), dd.polygon(q(ell(X + 1, Y - 112, 46, 34)), fill=(38, 28, 34), outline=P.INK, width=4 * dd.S)), 2)
        im = put(im, rc(B, f), A)
    m = P.pmask([(640, 384), (1006, 384), (1016, 440), (1060, 486), (1100, 560), (1100, 719), (640, 719)], blur=.7)[..., None] / 255.; im = (im * (1 - m) + base * m).astype(np.uint8)
    if up > .6: 
        for x in (812, 1000): im = put(im, hr, mat((1094, 350), -90, .95, dx=x - 1094, dy=388 - 350))
    im = put(im, dead_sit()); nod = 5 * tk; im = P.skin(im, [P.ell(676, 316, 23, 9)], (196, 176, 150)) if tk > .08 else im; im = mouth(im, 666, 312, 38, 4 + 20 * tk, 4, lw=2.6, teeth=True, tongue=False) if tk > .08 else im; im = warp(im, [(690, 190, 330, 220, nod * .4, nod * .8)])
    im = spr(im, F.fly(int(t * 30) % 2 if t % 1.4 < .3 else 1), 640 + 30 * math.sin(t * 2), 214 + 10 * math.sin(t * 3), .32); return cam(im, 1.14 + .10 * t / d, 740, 315)
@functools.lru_cache(None)
def train(): return cut("a2", [(258, 188), (262, 165), (415, 116), (602, 156), (606, 300), (690, 330), (705, 262), (745, 262), (790, 270), (850, 270), (870, 390), (845, 420), (860, 585), (700, 604), (540, 580), (440, 552), (380, 552), (300, 500), (262, 530), (224, 470), (232, 380), (268, 355)], 8)
def Q070(t, d):                                                             # a huge sun rises behind the small black carriage: heat
    u = ease(t / d); y = np.linspace(0, 1, 720)[:, None, None]; im = np.repeat((np.float32([40, 120, 240]) * (1 - y) + np.float32([110, 200, 255]) * y), 1280, 1); r = 170 + 120 * u; cy = 470 - 150 * u
    im = light(im.astype(np.uint8), 640, cy, r * 2.1, (150, 225, 255), .75); im = P.draw(im, (300, 0, 980, 720), lambda dd, q: dd.polygon(q(ell(640, cy, r, r)), fill=(255, 250, 214)), 2); im = heat(im, t, 180, 1.3)
    im = P.draw(im, (0, 500, 1280, 720), lambda dd, q: dd.polygon(q([(0, 720), (0, 584)] + [(x, 580 + 3 * math.sin(x / 210) + 1.5 * math.sin(x / 37)) for x in range(0, 1290, 20)] + [(1280, 720)]), fill=(58, 24, 44)), 2)
    L_ = train().copy(); al = L_[..., 3:] / 255.; L_[..., :3] = np.float32([34, 16, 38]) * al + L_[..., :3] * .10; x = -170 + 300 * u; return cam(put(im, L_, mat((540, 580), 0, .78, dx=x + 60, dy=36 + 1.5 * math.sin(t * 9))), 1.02 + .12 * u, 640, 380)
Q071 = lambda t, d: N.stink(t, d)
GP = ((330, 330, .98), (520, 486, 1.16), (672, 292, 1.04), (850, 478, 1.20), (962, 318, .96), (684, 540, .86), (468, 222, .80))
def bug_scene(t, d, mode):
    im = belly()
    if mode == 1:                                                           # food to eat
        for i, (x, y) in enumerate(((600, 400), (760, 390), (690, 430))): k = max(.1, 1 - .8 * seg(t, .5 + i * .3, d)); im = spr(im, F.fish(), x, y, .20 * k, 20 * i - 15)
    for i, (x, y, k) in enumerate(GP):
        b = abs(osc(t, 1.3 + .13 * i, i)); X, Y = x + 10 * osc(t, .4, i), y - 14 * b
        if mode == 1: X += (690 - x) * .14 * ease(seg(t, .4, d)); Y += (400 - y) * .10 * ease(seg(t, .4, d)); m = 1 if osc(t, 3, i) > 0 else 0
        else: m = 0 if mode == 0 else 2
        im = shadow(im, X, y + 78 * k, 56 * k, 11 * k, .55); im = spr(im, germ(i, m, mode == 1, 1 if mode == 2 else 0), X, Y - 14 * k, k * (1 + (.05 * osc(t, 5, i) if mode == 2 else 0)), 7 * osc(t, 1.1, i))
    if mode == 2:
        for i in range(12): u = (t * .75 + i / 12) % 1; g = GP[i % 7]; im = spr(im, bubble(), g[0] + 30 * math.sin(u * 7 + i), g[1] - 60 - 330 * u, .22 + .5 * u, 0, min(1, 5 * u) * (1 - ease(seg(u, .8, 1))))
        for i in range(5): u = (t * .42 + i / 5) % 1; im = over(im.copy(), turn(puffy(i % 3), 12 * i, .45 + .9 * u), 300 + 170 * i + 40 * math.sin(u * 4 + i), 330 - 300 * u, .8 * min(1, 4 * u) * (1 - ease(seg(u, .7, 1))))
        im = tintall(im, (.85, 1.18, .92), .24 * ease(t / d))
    return im
def Q072(t, d):                                                             # through the robe of the dead man into his belly
    T = .75
    if t < T: return cam(dead(), 1.15 + 1.9 * ease(t / T) ** 1.5, 640 + 0 * t, 360 + 215 * ease(t / T))
    u = ease(seg(t, T, T + .5)); im = bug_scene(t, d, 0)
    if u < 1: R = 60 + 640 * u; m = np.clip((R - np.hypot((F.XX - 640) * .72, F.YY - 380)) / 3, 0, 1)[..., None]; e = np.exp(-((R - np.hypot((F.XX - 640) * .72, F.YY - 380)) / 5) ** 2)[..., None]; im = (im * m + robe_bg() * (1 - m)) * (1 - e); im = im.clip(0, 255).astype(np.uint8)
    return label(cam(im, 1.02 + .10 * ease(t / d), 640, 372), t, "INSIDE YOUR BELLY", y=1000, t0=T + .35)
@functools.lru_cache(None)
def robe_bg(): return cv2.resize(dead()[439:719, 391:889], (1280, 720), interpolation=cv2.INTER_CUBIC)
def Q073(t, d): return cam(bug_scene(t, d, 1), 1.85 + .10 * t / d, 560 + 250 * ease(t / d), 405)
def Q074(t, d): r = cam(bug_scene(t, d, 2), 1.06, 640 + 3 * osc(t, 5) * seg(t, d * .4, d), 370); return label(r, t, "GAS", x=1600, y=850, t0=d * .30, size=190)
def Q075(t, d):                                                             # guard first, then the horses
    T = d * .5; im = ride(t, hop=.6)
    if t < T: im = warp(im, [(1015, 215, 60, 60, 0, 5 * osc(t, 4))]); return flies(cam(im, 2.35, 1010, 230), t, 4, (300, 150, 1200, 500), .6, 2)
    k = t - T; tw = back(seg(k, .15, .5)); im = warp(im, [(705, 320, 62, 80, 20 * tw, -16 * tw), (835, 320, 62, 80, 24 * tw, -14 * tw)]); r = cam(im, 2.15, 790, 330); 
    for i in range(3): r = over(r, turn(puffy(i), 0, .5 + .3 * i), 120 + 160 * i + 130 * k, 380 - 60 * i + 20 * math.sin(k * 5 + i), .8)
    return r
def puffy(i): return P.puff(i)
def Q076(t, d):                                                             # finger up, idea: one fish
    im = hall(); T = d * .55; u = back(seg(t, T, T + .25)); im = actor(im, "purple", 900, 700, 1.05, look=(-.7, -.3 * u), head=-3 * u, talk=.5 * u); im = actor(im, "blue", 480, 705, 1.08, look=(.4 * u, -.8 * u), head=-4 * osc(t, .6) * (1 - u), talk=.8 * u, up=6 * u, mouth_=None)
    if u > 0: im = light(im, 690, 190, 260, (120, 220, 255), .55 * u); im = spr(im, F.fish(), 690, 190 + 5 * osc(t, 1.2), .38 * u, -8 + 6 * osc(t, 1.5))
    r = cam(im, 1.28, 680, 350); return label(r, t, "FISH!", y=900, t0=T + .05, size=150)
Q077 = lambda t, d: N.cart(t, d)
def Q078(t, d): im = cam(vf("a", t * 3 / d), 1.0 + .08 * ease(t / d), 660, 380); return flies(im, t, 8, (120, 260, 1500, 330), .32)
@functools.lru_cache(None)
def pile():
    im = N.dock()[0]; g = np.random.default_rng(6); im = put(im, cut("k3", [(480, 420), (900, 420), (900, 470), (480, 470)], 0, soft=9), None, 0.)
    for i in range(46): u = i / 45; x = g.uniform(515, 865); y = 405 + 62 * u + 16 * abs(x - 690) / 175; im = spr(im, F.fish(), x, y, g.uniform(.15, .2), g.uniform(-60, 60) + (180 if i % 2 else 0))
    return put(im, N.dock()[2])
@functools.lru_cache(None)
def hunter():
    """The pier with the emperor, and his figure once more as a layer (he stands before the fish)."""
    return F.pier()
def Q079(t, d):                                                             # first the hunt at sea, then the cart: one fish winks
    C = d * .50
    if t < C:
        im = hunter(); u = seg(t, .25, C - .1); x = 1010 - 380 * u; y = 470 - 330 * math.sin(math.pi * u) + 60 * u; im = warp(im, [(240, 190, 170, 130, 4 * osc(t, 1.2), 8 * (1 - u) - 14 * math.sin(math.pi * u))])
        q = cv2.resize(turn(big_fish(), -34 + 78 * u, .62), None, fx=1, fy=1); low = im.copy()
        if 0 < u < 1:
            im = over(im.copy(), q, x, y); w = np.clip((F.YY - 468) / 5, 0, 1)[..., None]; im = (im * (1 - w) + low * w).astype(np.uint8)
            k = t - .25
            if k < .75: im = spr(im, splash_(), 1010, 452, .5 + .9 * min(1, k * 3), 0, 1 - ease(seg(k, .35, .75)))
            for i in range(11): r_ = np.random.default_rng(i); a, v, s0 = r_.uniform(-2.5, -.65), r_.uniform(190, 420), r_.uniform(4, 9); px, py = 1010 + v * k * math.cos(a), 462 + 1.35 * v * k * math.sin(a) + 520 * k * k; im = P.draw(im, (560, 60, 1270, 600), lambda dd, q_: dd.polygon(q_(ell(px, py, s0 * .8, s0)), fill=(250, 250, 240), outline=P.INK, width=2 * dd.S), 2) if py < 472 and k > .02 else im
        if u >= 1 or u > .93: k = max(0, t - (C - .1) + .1); im = spr(im, splash_(), 640, 470, .4 + 1.6 * k)
        return cam(im, 1.12 + .08 * t / C, 640, 330)
    t2, d2 = t - C, d - C; im = pile(); r = cam(im, 3.0 + .3 * ease(t2 / d2), 730, 455); T = d2 * .50; w = bump(t2, T, .15); f = big_fish(w > .3, 10 * osc(t, .7)); u = back(seg(t2, 0, .35)); r = over(r, turn(f, 12 + 3 * osc(t, .9), 1.25), 1010, 1300 - 700 * u); return flies(r, t, 5, (200, 150, 1500, 500), .6, 3)
@functools.lru_cache(None)
def splash_():
    p = Pad(300, 190); W = (252, 226, 178)
    for a, h, w in ((-1, 92, 20), (1, 84, 20), (-.55, 122, 17), (.5, 130, 17), (0, 104, 15)): x = 150 + 74 * a; p.shape(bez([(x - w, 168), (x - w * .5 + 22 * a, 168 - h * .55), (x + 44 * a, 168 - h), (x + 56 * a, 168 - h * .96), (x + w * .8 + 22 * a, 168 - h * .45), (x + w, 168)], 8), W, 3, (5, 8), .84, 1.15)
    p.shape(bez([(40, 170), (80, 158), (150, 154), (220, 158), (260, 170), (150, 182)], 8), (255, 240, 206), 2.4); q = p.out(); return cv2.resize(q, (300, 100), interpolation=cv2.INTER_AREA)
def big_fish(wink=False, look=0.): return _fish(wink, round(look / 2) * 2)
@functools.lru_cache(40)
def _fish(wink, look):
    f = cv2.resize(F.fish(), (980, 457), interpolation=cv2.INTER_CUBIC); x, y = 169, 212; p = Pad(980, 457, 2); p.shape(ell(x, y, 50, 48), (250, 246, 226), 6, (4, 5)); p.flat(ell(x + look, y + 4, 18, 20), INK)
    if wink: p.shape(ell(x, y, 50, 48), (96, 130, 158), 6, (4, 5)); p.line([(x - 40, y + 4), (x, y + 18), (x + 40, y + 4)], 7)
    q = p.out(); a = q[..., 3:] / 255.; return np.dstack([f[..., :3] * (1 - a) + q[..., :3] * a, np.maximum(f[..., 3:], q[..., 3:])]).astype(np.uint8)
def Q080(t, d):
    im = ride(t); im = F.grade(im, 1.); im = np.clip(im.astype(np.float32) * np.float32([1.35, 1.12, 1.0]), 0, 255).astype(np.uint8); im = P.draw(im, (720, 20, 880, 180), lambda dd, q: dd.polygon(q(ell(800, 100, 58, 58)), fill=(246, 242, 220)), 2); im = light(im, 800, 100, 200, (255, 230, 190), .30); im = light(im, 512, 250, 150, (60, 170, 255), .40 + .05 * math.sin(t * 9)); im = light(im, 340, 250, 90, (60, 170, 255), .25); r = cam(im, 1.06 + .16 * t / d, 600 + 60 * t / d, 350); return label(flies(r, t, 5, (150, 300, 900, 300), .3), t, "WEEK AFTER WEEK", t0=d * .3)
def Q081(t, d): return flies(cam(vf("l", t * 3.0 / d), 1.10 + .30 * ease(seg(t, .5, d)), 660 - 20 * ease(t / d), 300), t, 5, (1300, 380, 500, 300), .34, 4)
# ---------------------------------------------------------------- the score
def table(t): r = cam(hall(), 1.15, 640, 330); r = cv2.GaussianBlur(r, (0, 0), 4); return (r * .72).astype(np.uint8)
XC = (900, 1270, 1640)
def cards(t, s1, s2, u1=0., u2=0., sh=0.):
    r = table(t); r = light(r, 420, 500, 520, (90, 180, 255), .30); r = over(r, turn(ruler_card(), .6 * osc(t, .4), 1.18), 400, 520); g = 6 * math.sin(t * 60) * sh
    for i, (a, b, u) in enumerate(((score("silly"), score("silly", 7), u1), (score("slow"), score("slow", 4), u2))): r = over(r, turn(flip(a, b, u), (-2, 1.5)[i], 1.04 + .10 * math.sin(math.pi * u)), XC[i], 520 - 40 * math.sin(math.pi * u))
    r = over(r, turn(score("back"), 2 + g, 1.04), XC[2] + g, 520); return over(r, turn(nail(), 4 + g, 1.1), XC[2] + 4 + g, 330)
@functools.lru_cache(None)
def big(kind, n=None): return score(kind, n, 2.)
@functools.lru_cache(None)
def frame_():
    """Gold frame, 960x620, hole 880x540: the scene we are scoring plays in it."""
    p = Pad(960, 620, 2); p.shape([(6, 6), (946, 6), (946, 606), (6, 606)], (176, 122, 48), 6, (8, 10), .6, 1.35, .12); p.shape([(26, 26), (926, 26), (926, 586), (26, 586)], (120, 74, 30), 4, (5, 6)); return p.out()
def replay(r, im, x, y, rot_=0.):
    f = frame_().copy(); q = cv2.resize(im, (880, 540), interpolation=cv2.INTER_AREA)[..., ::-1]; f[36:576, 36:916, :3] = q; f[36:576, 36:916, 3] = 255; cv2.rectangle(f, (36, 36), (915, 575), (*INK, 255), 5); return over(r, turn(f, rot_, 1.), x, y)
def Q101(t, d):                                                             # his portrait comes down close, the cards are dealt beside it
    u = back(seg(t, 0, .4)); r = light(table(t), 520, 540, 620, (90, 180, 255), .36); r = over(r, turn(ruler_card(), 5 * (1 - u) + .8 * osc(t, .5), 1.52), 520, 560 - 700 * (1 - u))
    for i, q in enumerate((score("silly"), score("slow"), score("back"))): v = back(seg(t, .45 + .14 * i, .75 + .14 * i)); r = over(r, turn(q, (-4, 2, 6)[i] + 40 * (1 - v), 1.02), 1085 + 318 * i + 900 * (1 - v), 540 + (24, -6, 30)[i]) if v > 0 else r
    return r
def one(t, d, kind, n, clip, side):
    """One category fills the screen: the scene in a frame, the card beside it turns to its number."""
    T = d * .34; u = ease(seg(t, T, T + .34)); r = light(table(t), 960, 540, 760, (90, 180, 255), .28); xa, xb = (610, 1500) if side else (1310, 420); v = back(seg(t, 0, .3)); r = replay(r, clip, xa, 540 + 40 * (1 - v), (-1.6, 1.4)[side]); return over(r, turn(flip(big(kind), big(kind, n), u), (2.5, -2.5)[side], .90 + .10 * math.sin(math.pi * u) + .05 * math.exp(-max(0, t - T - .34) * 8) * (u >= 1)), xb, 540 - 50 * math.sin(math.pi * u))
def Q102(t, d): return one(t, d, "silly", 7, Q078(1.2 + t, 5.)[90:990, 240:1707], 1)
def Q103(t, d): return one(t, d, "slow", 4, cam(vf("h", min(.9 + t * .62, 2.95)), 1.0, 640, 360)[60:960, 226:1693], 0)
def Q104(t, d):                                                             # the carriage is overtaken by a snail
    im = ride(t * .5, hop=.6); im = im.copy(); p = snail(); x = 120 + 860 * t / d; im = shadow(im, x, 676, 90, 10); im = spr(im, p, x, 628 + 3 * osc(t, 2.2), .95 + .05 * osc(t, 2.2)); return cam(im, 1.05, 640, 400)
@functools.lru_cache(None)
def snail(): p = Pad(260, 180); ico_snail(p, 118, 100, 1.2); return p.out()
def Q105(t, d):                                                             # the two numbers run together to eleven; the last card shakes and will not open
    T = d * .26; u = ease(seg(t, T - .35, T)); r = light(table(t), 960, 540, 700, (90, 180, 255), .26); r = over(r, turn(ruler_card(), .6 * osc(t, .4), .92), 270, 500)
    if u < 1: r = over(r, turn(score("silly", 7), -3, 1.05), 720 + 150 * u, 500); r = over(r, turn(score("slow", 4), 3, 1.05), 1080 - 150 * u, 500)
    if u > .6: k = back(seg(t, T - .12, T + .2)); r = over(r, turn(total(), -3 + 1.2 * osc(t, .6), max(.05, 1.0 * k)), 880, 510)
    sh = seg(t, d * .45, d * .5) * (1 if t < d * .92 else .3); g = 9 * math.sin(t * 60) * sh; z = 1.12 + .42 * ease(seg(t, d * .42, d * .62)); r = over(r, turn(big("back"), 2 + g * .7, z * .5), 1490 + g, 520); return over(r, turn(nail(), 4 + g, 1.1 * z), 1490 + g, 520 - 200 * z)
@functools.lru_cache(None)
def total(): p = Pad(560, 560, 2); p.shape([(280 + (262 if i % 2 else 214) * math.cos(i * math.pi / 16), 280 + (262 if i % 2 else 214) * math.sin(i * math.pi / 16)) for i in range(32)], (214, 150, 58), 7, (10, 12), .6, 1.35, .1); p.shape(ell(280, 280, 196, 196), (92, 22, 52), 6, (8, 10), .7, 1.25, .06); p.text(280, 256, "11", 270, CREAM, ink=6); p.text(280, 398, "POINTS", 76, GOLD, ink=3); return p.out()
SEG = [("Q033", "Q056"), ("Q068", "Q081"), ("Q101", "Q105")]
def plan():
    """[(key, film start, duration, voice in, voice out)]: passages of the narration one after the other."""
    f = O_ + "vo/vo_Q.json"
    if os.path.exists(f): J = {x["key"]: x for x in json.load(open(f))["lines"]}
    else:                                                                   # no voice yet: guessed times, only for test frames
        J = {}; c = 0.; n = 0; on = False
        for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "episode1.txt")):
            if l.startswith("=="): on = l[3] == "Q"
            elif on and "|" in l: n += 1; m_, p_, x_ = l.split("|")[:3]; e_ = c + .36 * len(x_.split()) + .3; J[f"Q{n:03d}"] = dict(key=f"Q{n:03d}", start=c, end=e_, text=x_); c = e_ + 1.25 * float(p_)
    K = sorted(J); o = []; t = 0.
    for a, b in SEG:
        ks = [k for k in K if a <= k <= b]
        for i, k in enumerate(ks):
            s0 = J[k]["start"] - .12; nx = J[ks[i + 1]]["start"] - .12 if i + 1 < len(ks) else J[k]["end"] + (.45 if b != "Q105" else 1.0); o.append((k, t, nx - s0, s0, J[k]["text"])); t += nx - s0
    return o, t
if __name__ == "__main__":
    PL, TOT = plan(); m = sys.argv[1]; look = F.look()
    def fr(k, t, d): return globals()[k](t, d)
    if m == "still":
        o = []
        for k, _, d, _, _ in PL:
            if k in sys.argv[2:]: o.append(np.hstack([cv2.resize(fr(k, x * d, d), (640, 360), interpolation=cv2.INTER_AREA) for x in (.12, .5, .9)]))
        for i in range(0, len(o), 6): cv2.imwrite(f"{O_}../t/still{i // 6}.jpg", np.vstack(o[i:i + 6]), [1, 85])
    elif m == "sheet":
        o = [cv2.resize(fr(k, .72 * d, d), (480, 270), interpolation=cv2.INTER_AREA) for k, _, d, _, _ in PL]
        while len(o) % 5: o.append(o[0] * 0)
        cv2.imwrite(O_ + "../t/sheet.jpg", np.vstack([np.hstack(o[i:i + 5]) for i in range(0, len(o), 5)]), [1, 85])
    elif m == "film":
        n = round(TOT * 30); a, b = int(sys.argv[2]), min(n, int(sys.argv[3])); v, g = look
        p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", "30", "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-maxrate", "9M", "-bufsize", "16M", "-threads", "2", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", sys.argv[4]], stdin=subprocess.PIPE)
        for i in range(a, b):
            t = i / 30; k, t0, d, _, _ = [q for q in PL if q[1] <= t + 1e-6][-1]; im = fr(k, t - t0, d); p.stdin.write(np.clip(im.astype(np.float32) * v + g[i // 2 % 5], 0, 255).astype(np.uint8).tobytes()); i % 150 or print(i, n, flush=True)
        p.stdin.close(); print("done", p.wait(), b - a)
