"""Proof 1, cheap version: only two AI shots stay (the opening walk, also used for the gag and the night road; and the pill), every
other shot is acted by puppet.py from the stills we already have. Same voice, cuts and sound.   run.sh film2.py [still t ...]"""
import sys, math, functools, subprocess
import numpy as np, cv2
import film as F, puppet as P
from film import seg, ease, back, cam, warp, over, stamp, flies, img, s, e, W, H
from puppet import cut, put, mat, chain, fill, telea, eye, mouth, union, pmask, sway
D2 = "/tmp/claude-0/be2/"
cl_arr = lambda x: np.clip(x, 0, 1)
osc = lambda t, f, p=0.: math.sin(t * f * 6.2832 + p)
bump = lambda t, c, w: math.exp(-((t - c) / w) ** 2)
CUT = list(F.CUT); ENDS = list(F.ENDS)
# ---------------------------------------------------------------- the smash
KP = [[(332, 540), (345, 505), (340, 480), (352, 474), (368, 466), (390, 474), (398, 490), (400, 540), (396, 565), (412, 600), (412, 640), (375, 650), (336, 640), (338, 590), (350, 570)],
      [(458, 555), (468, 520), (463, 494), (488, 480), (513, 490), (520, 520), (532, 560), (522, 585), (538, 610), (536, 655), (500, 667), (462, 655), (461, 605), (474, 585)],
      [(618, 565), (632, 540), (632, 510), (648, 487), (668, 487), (686, 510), (686, 540), (696, 570), (682, 598), (694, 625), (692, 672), (656, 681), (618, 672), (618, 615), (636, 598)],
      [(758, 545), (776, 520), (775, 488), (802, 475), (828, 495), (822, 520), (832, 555), (814, 580), (828, 615), (826, 655), (792, 664), (752, 655), (755, 600), (770, 580)],
      [(892, 540), (910, 505), (910, 482), (938, 466), (964, 484), (956, 505), (966, 545), (950, 565), (962, 600), (960, 640), (925, 649), (886, 640), (890, 590), (904, 565)]]
KB = [(374, 640), (499, 655), (656, 671), (790, 654), (925, 639)]
@functools.lru_cache(None)
def smash():
    im = img("c2"); K = [cut("c2", p, 6) for p in KP]
    arm = cut("c2", [(742, 246), (782, 214), (822, 196), (850, 165), (880, 128), (912, 97), (922, 90), (922, 55), (945, 36), (985, 33), (1008, 58), (1005, 110), (975, 134), (955, 130), (958, 160), (975, 220), (1000, 350), (990, 364), (940, 376), (900, 385), (790, 382), (772, 380), (748, 340)], 7)
    head = cut("c2", [(385, 165), (520, 90), (665, 62), (813, 88), (813, 168), (780, 186), (718, 190), (714, 135), (680, 150), (690, 182), (703, 195), (700, 240), (690, 285), (685, 340), (665, 405), (645, 455), (600, 410), (585, 350), (578, 300), (560, 270), (536, 262), (526, 215), (533, 178), (490, 182), (486, 240), (392, 246)], 5)
    f0 = fill(im, union(arm, head), 2, 27); g = cv2.GaussianBlur((P.grow(union(arm), 27) > 20).astype(np.float32), (0, 0), 6)[..., None]; fm = fill(im, np.maximum(union(arm, head), pmask([(290, 250), (700, 225), (770, 260), (770, 530), (300, 600)])), 2, 27)[:, ::-1]; bg = (f0 * (1 - g) + fm * g).astype(np.uint8)
    # what the cut-outs leave open: black robe, left fist, round shoulder, neck
    rb = (24, 20, 26); mh = pmask([(548, 262), (690, 238), (712, 300), (690, 380), (640, 470), (585, 380), (556, 300)], blur=1)[..., None] / 255.; body = pmask([(300, 250), (560, 250), (700, 236), (765, 262), (770, 392), (766, 530), (320, 570), (300, 500)]) > 100
    q = np.where(body[..., None], np.where(union(arm)[..., None] > 20, bg, im), bg); q = (q * (1 - mh) + telea(im, union(head)) * mh).astype(np.uint8); q = P.hfill(q, union(*K), 15, 46)
    def rob(d, z):
        d.polygon(z([(700, 236), (735, 242), (760, 262), (768, 300), (768, 396), (760, 470), (690, 470), (700, 330)]), fill=rb[::-1])
        d.polygon(z([(338, 440), (400, 455), (396, 520), (385, 552), (330, 560), (325, 500)]), fill=rb[::-1]); d.polygon(z([(470, 470), (520, 470), (530, 515), (470, 520)]), fill=rb[::-1])
        [(d.polygon(z(P.ell(x, y, 13, 17, 8)), fill=(222, 164, 116)), d.line(z(P.ell(x, y, 13, 17, 8)), fill=P.INK, width=3 * d.S)) for x, y in ((452, 502), (505, 500), (488, 508), (470, 509))]
    q2 = P.draw(q, (320, 230, 800, 570), rob); orig = body & (P.grow(union(arm, *K), 5) < 20) & (P.grow(union(head), 3) < 20); q2 = np.where(orig[..., None], im, q2)
    return q2, arm, head, K
def c(t, d):
    bg, arm, head, K = smash(); T = 1.59; k = t - T; im = bg
    wind = ease(seg(t, .55, 1.25)); hitp = seg(t, T - .16, T); rot = -13 * wind + (100) * hitp ** 2 * 1. + (13 * hitp); rot = rot if k < 0 else 100 - 7 * math.exp(-k * 6) * math.cos(k * 28) + 0
    lean = -5 * wind * (1 - hitp) + (6 * math.exp(-max(0, k) * 1.2) if k > 0 else 6 * hitp); laugh = 5 * abs(osc(t, 2.6)) * (1 - hitp) * (1 if t < 1.3 else 0) + (6 * abs(osc(k, 2.9)) * seg(k, .35, .6) if k > 0 else 0)
    im = P.flame(P.flame(P.flame(im, t, 100, 190, 48), t, 1177, 185, 48), t, 1076, 226, 30); im = P.flame(im, t, 202, 230, 30)
    M = mat((620, 520), lean * .35, dy=2 * lean * .3); body = warp(im, [(610, 420, 330, 190, lean * 1.6, abs(lean) * .5)]); im = body
    im = put(im, arm, chain(mat((610, 420), 0, dx=lean * 1.6), mat((752, 300), rot, 1 + .10 * hitp)))
    im = put(im, head, mat((625, 330), lean + 2.2 * osc(t, 2.6) * (1 - hitp), dx=lean * 1.6, dy=-laugh + 10 * hitp * math.exp(-max(0, k) * 3)))
    # brows and grin work, eyes go down to the victims
    # kings tremble, then fly
    for i in (4, 0, 3, 1, 2):
        L, (bx, by) = K[i], KB[i]; sd = i * 1.7; tr = 1.8 * osc(t, 9, sd) * (.4 + seg(t, .6, 1.4)); dl = .02 + abs(4 - i) * .035
        if k < dl: M = mat((bx, by), tr)
        else:
            u = k - dl; dirn = (-1, -1, 1, -1, 1)[i] if i != 2 else -1; vx = (-60, -95, -40, 70, 175)[i]; h = (150, 105, 135, 190, 120)[i]; T1 = .52 + .05 * (i % 3); f = min(u / T1, 1); y = -4 * h * f * (1 - f); b2 = seg(u, T1, T1 + .26); y -= 4 * 20 * b2 * (1 - b2); x = vx * (f + .35 * ease(seg(u, T1, T1 + .6))); sg = 1 if vx > 0 else -1; r = sg * (450 * f if i % 2 else 90 * ease(f)); r = sg * (450 if i % 2 else 90) * f + sg * 7 * math.sin(u * 16) * math.exp(-u * 3) * (f >= 1); M = mat((bx, by - 82), r, dx=x, dy=y + 52 * f)
        im = put(im, L, M)
    if k > 0:                                                                           # dust and map scraps from the fist
        rg = np.random.default_rng(5); im = im.copy()
        for j in range(26):
            a_, v = rg.uniform(-3.0, -.15), rg.uniform(120, 430); x, y = 905 + v * math.cos(a_) * k, 535 + v * math.sin(a_) * k + 520 * k * k
            if k < .9: cv2.circle(im, (int(x), int(y)), max(1, int(rg.uniform(3, 8) * (1 - k))), (150, 196, 226) if j % 2 else (60, 96, 140), -1, cv2.LINE_AA)
    sh = 13 * math.exp(-k * 8) if k > 0 else 0; z = 1.05 + .06 * ease(seg(t, 0, T)) + .10 * ease(seg(k, .0, .5)); r = cam(im, z, 650 + sh * math.sin(t * 90), 352 + sh * math.sin(t * 71) + 18 * ease(seg(k, 0, .5)))
    return stamp(r, t, "QIN SHI HUANG", "First Emperor of China, 221 BC", t1=d - .45, y=175)
# ---------------------------------------------------------------- the mirror
@functools.lru_cache(None)
def mirror():
    im = img("d_mirror"); hand = cut("d_mirror", [(732, 300), (765, 264), (802, 264), (834, 312), (806, 370), (798, 455), (768, 462), (768, 370)], 5, soft=.6)
    sk = cut("d_mirror", [(784, 160), (875, 127), (975, 138), (1094, 200), (1088, 264), (1015, 264), (1013, 215), (992, 212), (993, 260), (982, 290), (966, 322), (935, 331), (884, 326), (874, 292), (861, 245), (864, 205), (880, 190), (852, 200), (850, 234), (788, 226)], 5, soft=.6)
    hd = cut("d_mirror", [(82, 240), (290, 88), (467, 51), (633, 77), (637, 188), (510, 232), (503, 172), (474, 172), (486, 200), (500, 240), (502, 300), (522, 420), (532, 520), (516, 592), (480, 555), (410, 480), (395, 432), (362, 410), (335, 352), (300, 345), (278, 300), (283, 270), (290, 232), (228, 238), (228, 326), (100, 344)], 6)
    gl = P.hfill(im, union(sk, hand), 13, 40); gl2 = fill(im, union(sk, hand), 1.5, 21, np.maximum(255 - pmask(P.ell(911, 318, 180, 245, 8)), pmask([(850, 330), (1000, 330), (1060, 400), (1000, 600), (740, 600), (790, 400)]))); bg = np.where((P.grow(union(sk, hand), 21) > 20)[..., None], gl2, im); sl = pmask([(740, 385), (815, 385), (815, 560), (740, 560)], blur=3)[..., None] / 255.; bg = (bg * (1 - sl) + gl * sl).astype(np.uint8)
    nk = pmask([(880, 300), (960, 300), (965, 345), (930, 380), (895, 350)]) > 100; bg = np.where((nk & (sk[..., 3] < 40))[..., None], im, bg)
    room = fill(im, union(hd), 1.5, 25); tel = telea(im, union(hd), 7); low = pmask([(270, 330), (560, 350), (560, 640), (270, 560)], blur=2)[..., None] / 255.; mm = (P.grow(union(hd), 25) > 20) & (pmask([(520, 400), (720, 330), (720, 0), (1280, 0), (1280, 720), (560, 720), (545, 560)]) < 20); mm |= (union(hd) > 0); mm &= (union(hd) > 0) | (pmask([(285, 335), (530, 335), (560, 640), (200, 640), (230, 430)]) < 20); bg2 = np.where(mm[..., None], room * (1 - low) + tel * low, bg).astype(np.uint8)
    jw = pmask([(870, 291), (916, 294), (962, 288), (978, 296), (966, 334), (880, 334)], blur=.6)[..., None] / 255.; return bg2, hand, sk * (1 - jw), sk * jw, hd
def m_mirror(t, d):
    bg, hand, sk, jaw, hd = mirror(); im = P.flame(P.flame(bg, t, 95, 462, 46, .3), t, 1196, 484, 46, .3); on = ease(seg(t, .2, .5)); ch = on * abs(osc(t, 4.5)); nod = on * osc(t, 1.35)
    tilt = 6 * nod; M = mat((925, 330), tilt, dx=5 * nod, dy=-4 * abs(nod)); J = chain(M, mat((900, 290), 2 * ch, dy=13 * ch))
    im = P.draw(im, (860, 270, 985, 345), lambda dd, q: dd.polygon(q([(884, 285), (958, 283), (956, 306), (890, 308)]), fill=(24, 14, 26))) if ch > .1 else im
    im = put(put(im, jaw, J), sk, M); im = put(im, hand, mat((781, 456), on * 17 * osc(t, 1.7) + 3, dy=4 * (1 - on)))
    im[:] = im; sc = ease(seg(t, .45, .8)); tr = sc * osc(t, 11); E = warp(im, [(420, 560, 260, 190, -8 * sc, 3 * abs(tr))]); im = E
    H_ = hd.copy(); face = (hd[..., :3] + (1 - hd[..., 3:] / 255) * 40).clip(0, 255).astype(np.uint8)
    pr = .40 - .16 * sc; bl = bump(t, .38, .06); px, py = .55 + .06 * tr, .05 + .05 * osc(t, 8); face = eye(face, 381, 243, 22, 21, px, py, pr, bl, skin=(104, 150, 214)); face = eye(face, 456, 226, 19, 21, px, py, pr, bl, skin=(104, 150, 214))
    face = warp(face, [(442, 372, 62, 50, 0, 15 * sc + 3 * tr), (365, 208, 40, 18, 0, -8 * sc), (450, 185, 40, 18, 0, -8 * sc)]); al = hd[..., 3:]; al2 = np.maximum(al, 0); H_ = np.dstack([face * (al2 / 255.), al2]).astype(np.float32)
    im = put(im, H_, mat((400, 430), -7 * sc + .8 * tr, dx=-12 * sc, dy=-4 * sc))
    if sc > .3:
        for i in range(4): u = (t * 1.3 + i * .37) % 1; a_ = (-3.0, -2.75, -.25, -.02)[i]; x, y = 390 + (190 + 90 * u) * math.cos(a_), 200 + (150 + 90 * u) * math.sin(a_) + 90 * u * u; im = P.draw(im, (x - 16, y - 18, x + 16, y + 18), lambda dd, q: (dd.polygon(q(P.ell(x, y, 8, 12, math.degrees(a_) + 90)), fill=P.INK), dd.polygon(q(P.ell(x, y, 5.5, 9.5, math.degrees(a_) + 90)), fill=(206, 232, 246))))
    u = ease(seg(t, .1, d * .8)); return cam(im, 1.02 + .22 * u, 640 + 40 * u, 360 - 40 * u, rot=1.2 * u + .15 * tr)
# ---------------------------------------------------------------- the ships, and the wait
@functools.lru_cache(None)
def harbour():
    im = img("e_ships"); big = cut("e_ships", [(676, 420), (722, 168), (770, 160), (765, 130), (790, 130), (800, 185), (836, 105), (892, 105), (893, 55), (925, 55), (940, 105), (938, 140), (990, 180), (1002, 330), (1070, 440), (1118, 416), (1122, 436), (1042, 520), (1000, 585), (930, 592), (820, 580), (730, 550), (690, 500)], 9, soft=.6)
    sm = cut("e_ships", [(598, 232), (635, 225), (640, 200), (655, 205), (660, 245), (690, 262), (694, 380), (680, 425), (690, 440), (694, 500), (620, 505), (562, 480), (545, 425), (570, 415), (592, 370)], 7, soft=.6)
    arm = cut("e_ships", [(250, 330), (300, 312), (360, 335), (375, 330), (478, 288), (500, 288), (580, 253), (592, 262), (560, 285), (572, 300), (550, 325), (522, 330), (522, 480), (500, 500), (430, 505), (370, 500), (310, 470), (270, 420)], 6)
    man = cut("e_ships", [(134, 145), (340, 88), (416, 128), (412, 186), (380, 188), (384, 145), (356, 158), (362, 220), (368, 320), (478, 288), (500, 288), (590, 250), (592, 264), (570, 300), (552, 326), (522, 332), (522, 482), (500, 502), (380, 506), (385, 560), (398, 719), (130, 719), (135, 560), (125, 470), (165, 340), (205, 270), (200, 240), (225, 190), (190, 215), (140, 210)], 8)
    rp = np.zeros((720, 1280), np.uint8); [cv2.line(rp, a_, b_, 255, 9) for a_, b_ in (((994, 270), (1070, 446)), ((994, 276), (1100, 438)))]; rp[:, :990] = 0; im0 = im; im = telea(im, rp, 4); m = P.grow(np.maximum(np.maximum(union(big, sm), union(arm)), pmask([(838, 62), (930, 45), (930, 100), (838, 95)], [(725, 135), (800, 125), (800, 165), (725, 165)], [(600, 205), (660, 195), (660, 235), (600, 230)])), 21); m[:392, 1064:] = 0; m = np.maximum(m, pmask([(985, 255), (1010, 262), (1040, 330), (1066, 392), (1066, 408), (985, 408)])); m[405:640, 540:1138] = 255; m[255:520, 520:600] = 255
    # sky: every row from its own open ends, plus painted clouds from the free sky; sea: tiled from the open water on the right
    sky = fill(im, m, 2, 9, pmask([(0, 392), (1280, 392), (1280, 720), (0, 720)])); f = sky.astype(np.float32)
    cl_ = im[20:200, 990:1270][:, ::-1].astype(np.float32) - cv2.GaussianBlur(im[20:200, 990:1270][:, ::-1].astype(np.float32), (0, 0), 40)
    for x, y, k in ((640, 60, .8), (800, 160, .7), (560, 200, .55)):
        c_ = cv2.resize(cl_, (300, 150)); g = np.outer(np.hanning(150) ** .5, np.hanning(300) ** .5)[..., None] * k; a_ = (m[y:y + 150, x:x + 300, None] > 0); f[y:y + 150, x:x + 300] += c_ * g * a_
    sea = im[405:720].astype(np.float32); o = f.copy(); src = im[405:720, 1140:1280].astype(np.float32); w = src.shape[1]
    for x in range(395, 1140):
        k = (1140 - x) % (2 * w); k = k if k < w else 2 * w - 1 - k; o[405:720, x] = src[:, min(w - 1, k)] * (1 - .16 * F.cl((1040 - x) / 500))
    sm_ = cv2.GaussianBlur(m, (0, 0), 6)[..., None] / 255.; quay = pmask([(360, 505), (420, 535), (560, 585), (890, 719), (1280, 719), (1280, 720), (0, 720), (0, 505)])
    low = np.zeros((720, 1280), np.uint8); low[405:] = 255; q = np.where((low > 0)[..., None] & (m > 0)[..., None], o, np.where((m > 0)[..., None], f, im)); 
    band = pmask([(420, 392), (1090, 392), (1090, 412), (420, 412)], blur=5)[..., None] / 255. * (m > 0)[..., None]; q = q * (1 - band) + cv2.GaussianBlur(q.astype(np.float32), (0, 0), 7) * band
    # the reflection of the ships on the water
    r = pmask([(545, 470), (1130, 470), (1180, 719), (560, 590), (420, 520)], blur=14)[..., None] / 255.; qz = pmask([(340, 500), (430, 530), (560, 580), (720, 640), (900, 719), (0, 719), (0, 430), (130, 430)])[..., None] > 60; q = np.where(qz & (m[..., None] == 0), im, q * (1 - r) + np.where((low > 0)[..., None], o, q) * r)
    q = np.where(qz & (sm_ > .02), np.where((union(arm) > 0)[..., None], telea(im, union(arm)), im), q).clip(0, 255).astype(np.uint8)
    return q, big, sm, arm, man
def glint(im, t):
    im = im.copy(); Y = F.YY; sh = (np.sin(Y * .35 + t * 5 + F.XX * .02) > .86) & (Y > 410) & (F.XX > 600 + (Y - 410) * .9) & (Y < 712); im[sh] = np.minimum(255, im[sh].astype(int) + 20).astype(np.uint8); return im
def beads(im, t, x0, y0, x1, y1, amp): return warp(im, [((x0 + x1) / 2, y1, (x1 - x0) * .7, (y1 - y0) * .7, amp * math.sin(t * 5 + x0), 0)])
def ships(t, d):
    q, big, sm, arm, man = harbour(); im = glint(q, t); u = seg(t, .25, d + .5); k = u ** 1.15; r = 1.5 * osc(t, .55)
    for L, (x, y), T, z1, ph in ((sm, (640, 498), (905, 409), .16, 1.), (big, (870, 575), (985, 420), .20, 0.)):
        z = 1 + (z1 - 1) * ease(k) ** .8; M = mat((x, y), r * (1 if ph else -1), z, dx=(T[0] - x) * ease(k), dy=(T[1] - y) * ease(k) + 3 * osc(t, .7, ph)); w = np.array([x, y]) + (np.array(T) - (x, y)) * ease(k)
        im = P.draw(im, (w[0] - 220 * z, w[1] - 26 * z, w[0] + 220 * z, w[1] + 30 * z + 4), lambda dd, p: [dd.polygon(p(P.ell(w[0] + (i - 3) * 52 * z, w[1] + (3 * math.sin(t * 7 + i)) * z, 44 * z, 9 * z)), fill=(255, 238, 206, 170)) for i in range(7)], 2)
        sail = L.copy() if 0 else L; im = put(im, sail, M)
    a_ = -4 * abs(osc(t, .9)) * (1 - u) + 14 * ease(seg(t, 2.1, d)); jab = 9 * bump(t, .55, .12) + 9 * bump(t, 1.05, .12)
    im = put(im, man); base = warp(im, [(285, 200, 150, 110, 2 * osc(t, .8), 2 * abs(osc(t, 1.6)))]); return cam(beads(beads(base, t, 380, 145, 412, 190, 5), t, 138, 150, 192, 215, 5), 1.03 + .05 * ease(t / d), 660, 360)
def wait(t, d):
    """The same pier, year after year: he still points. Sun, moon, sun, moon; beard and cobweb grow, a gull moves in on his arm."""
    q, big, sm, arm, man = harbour(); T0 = 1.9; u = seg(t, 0, T0); g = ease(u); im = glint(put(q, man), t).copy(); S = 3; sw = 7 * math.sin(t * 2.4)
    L = 20 + 250 * g; top = 272; Q = [(328, top - 14), (352, top - 16), (372 + sw * .2, top + .22 * L), (380 + sw * .6, top + .55 * L), (370 + sw, top + .84 * L), (358 + sw * 1.8, top + L + 30), (348 + sw, top + .8 * L), (326 + sw * .6, top + .5 * L), (320 + sw * .2, top + .2 * L)]
    if u > .02:
        Pb = F.bez(Q, 12)
        def bd(dd, p):
            dd.polygon(p(Pb), fill=(16, 13, 24, 255))
            for i in range(5): dd.line(p([(335 + i * 7 + (sw * v - (i - 2) * 3.2 * v + 9 * v + 4 * math.sin(v * 5 + i)), top - 10 + (L + 16) * v) for v in np.linspace(0, .93, 14)]), fill=(104, 94, 118, 255), width=dd.S, joint="curve")
        im = P.draw(im, (300, 230, 420, 590), bd)
    if g > .3:
        a_ = int(225 * seg(g, .3, .85)); c0 = (560, 268); R_ = [(478, 292), (440, 306), (404, 318), (384, 300), (388, 250), (398, 180)]
        def web(dd, p):
            for r in R_: dd.line(p([c0, r]), fill=(250, 244, 230, a_), width=int(1.2 * dd.S))
            for k in (.3, .48, .66, .82, .95): dd.line(p([(c0[0] + (r[0] - c0[0]) * k, c0[1] + (r[1] - c0[1]) * k + 5 * (j % 2)) for j, r in enumerate(R_)]), fill=(250, 244, 230, a_), width=dd.S, joint="curve")
        im = P.draw(im, (370, 170, 570, 330), web)
    ph = u * 3; n = .5 - .5 * math.cos(ph * 2 * math.pi) if ph < 3 else 0; fl = seg(t, 1.25, 1.75); gx, gy = 980 - 490 * ease(fl), 60 + 178 * ease(fl) - 40 * math.sin(fl * math.pi)
    if fl > 0: im = over(im, F.gull(2.15 < t < 2.5 or 2.7 < t < 3.0)[:, ::-1].copy() if 0 else F.gull(2.15 < t < 2.5 or 2.7 < t < 3.0), gx, gy + (6 * abs(math.sin(t * 14)) if fl < 1 else 2 * bump(t, 2.3, .1)))
    if fl >= 1: bl = max(bump(t, 2.95, .05), bump(t, 2.3, .05)); im = eye(im, 325, 191, 10, 8.5, .9 if t < 2.35 else .75, -.1 if t < 2.35 else .75, .42, max(.18, bl), skin=(96, 140, 206)); im = P.draw(im, (300, 164, 345, 184), lambda dd, p: dd.line(p([(312, 172), (326, 172), (340, 180)]), fill=P.INK, width=4 * dd.S))
    z = ease(seg(t, 1.6, d)); im = warp(im, [(285, 200, 150, 110, 0, 2.5 * osc(t, .5))]); return cam(F.grade(im, n * .95), 1.05 + .42 * z, 640 - 200 * z, 360 - 110 * z)
# ---------------------------------------------------------------- the alchemist
@functools.lru_cache(None)
def lab():
    im = img("f3"); arc = np.zeros((720, 1280), np.uint8); cv2.polylines(arc, [np.array([(394, 292), (402, 250), (414, 215), (436, 182), (462, 163), (492, 156), (524, 157), (556, 168)], np.int32)], False, 255, 11); im = telea(im, arc, 4)
    st = np.zeros((720, 1280), np.uint8); cv2.polylines(st, [np.array([(692, 228), (706, 246), (714, 290), (720, 360), (726, 440), (730, 474)], np.int32)], False, 255, 20); st[:, :690] = 0; im = telea(im, st, 4)
    head = cut(im, [(715, 95), (745, 50), (830, 10), (930, 15), (1010, 70), (1030, 170), (1000, 240), (940, 262), (905, 262), (895, 300), (880, 350), (862, 412), (835, 400), (806, 320), (800, 250), (786, 210), (745, 195), (725, 140)], 0, soft=6)
    lad = cut(im, [(533, 170), (556, 158), (598, 160), (606, 166), (645, 163), (672, 178), (698, 218), (690, 246), (650, 266), (616, 262), (604, 258), (560, 240), (538, 222)], 6)
    bg = fill(im, union(head), 1.5, 9); bd = pmask([(790, 250), (960, 230), (1000, 260), (960, 420), (800, 420)], blur=4)[..., None] / 255.; bg = (bg * (1 - bd) + telea(im, union(head)) * bd).astype(np.uint8); bg = np.where((P.grow(union(lad), 11) > 20)[..., None], fill(im, union(lad), 1.5, 15), bg); return bg, head, lad
def brew_im(t, d, k0=0.):
    bg, head, lad = lab(); im = sway(bg, (420, 130, 190, 200), 9, t, .55, 150, .7); im = sway(im, (590, 40, 130, 70), 7, t, .5, 130, .7); im = P.flame(im, t, 405, 490, 62, .5); im = P.smoke(im, t, (410, 285, 60), 5, 2.4, .55, (30, -190), 3, .55)
    pr = 5 * osc(t, .9); M = mat((585, 250), 4 * osc(t, 1.1) + 3, dy=pr * .5); lip = M @ np.array([692, 228, 1]); ld = lad
    def stream(dd, q):
        Pn = [(lip[0] + (728 - lip[0]) * u ** .55 + 1.6 * math.sin(u * 14 - t * 24) * u, lip[1] + (478 - lip[1]) * u) for u in np.linspace(0, 1, 26)]; S = dd.S; dd.line(q(Pn), fill=P.INK, width=15 * S, joint="curve"); dd.line(q(Pn), fill=(176, 192, 206), width=10 * S, joint="curve"); dd.line(q([(x - 2, y) for x, y in Pn]), fill=(250, 252, 255), width=4 * S, joint="curve")
        for i in range(4): v = (t * 2.6 + i / 4) % 1; j = int(v * 23); dd.line(q([(x + 2, y) for x, y in Pn[j:j + 3]]), fill=(92, 104, 126), width=3 * S)
        for i in range(3): v = (t * 2.2 + i / 3) % 1; dd.arc([(728 - 34 * v - q_x0) * S, (478 - 7 * v - q_y0) * S, (728 + 34 * v - q_x0) * S, (478 + 7 * v - q_y0) * S], 0, 360, fill=(240, 246, 250, int(230 * (1 - v))), width=2 * S)
    q_x0, q_y0 = 680, 215; im = P.draw(im, (680, 215, 775, 492), stream); im = put(im, ld, M)
    la = abs(osc(t, 2.4)); H_ = head; im = put(im, H_, mat((890, 300), 4.5 * osc(t, .55, .6) - 2, dy=-5 * la)); dy = -5 * la; wg = 9 * max(0, osc(t, 1.5)); return warp(im, [(812, 160 + dy, 36, 13, 0, -wg), (868, 152 + dy, 36, 13, 0, -wg), (850, 262 + dy, 52, 26, 0, 9 * la), (1000, 420, 160, 190, 0, -4 * la)])
def brew(t, d): z = ease(t / d); return cam(brew_im(t, d), 1.04 + .12 * z, 640 + 40 * z, 350 - 30 * z)
PC = [(440, 618, 27), (518, 604, 26), (563, 583, 24), (546, 645, 29), (611, 621, 28), (659, 600, 25), (700, 621, 27), (749, 652, 30), (830, 632, 28), (644, 668, 31)]
@functools.lru_cache(None)
def tray():
    im = img("f3"); m = np.zeros((720, 1280), np.uint8)
    for x, y, r in PC: cv2.circle(m, (x, y), r + 3, 255, -1); cv2.ellipse(m, (x, y + int(1.45 * r)), (r + 5, r), 0, 0, 360, 255, -1)
    shut = 255 - pmask([(330, 612), (580, 566), (960, 625), (820, 700), (520, 712)]); return m, shut, [cut("f3", P.ell(x, y, r + 1, r + 1), 0, soft=.8) for x, y, r in PC]
def pills(t, d):
    m, shut, S = tray(); im = brew_im(t + 2.8, d); f = fill(im, m, 1.2, 7, shut); im = f
    for i, L in enumerate(S):
        x, y, r = PC[i]; T = .35 + .085 * i; u = t - T; 
        if u < -.22: continue
        yy = -520 * (min(0, u) / .22) ** 2 if u < 0 else -46 * abs(math.sin(min(u, .62) / .31 * math.pi)) * (.45 if u > .31 else 1) * (u < .62); sq = .20 * math.exp(-max(0, u) * 14) * (u > 0); dx = 3.0 * math.sin(u * 9 + i) * math.exp(-u * 1.2) if u > 0 else 0
        im = put(im, L, mat((x, y - r), 0, 1, -.8, dy=2.45 * r - yy * .25), .16 * (u > 0)); im = put(im, L, mat((x, y + r), 0, 1 + sq, 1 - sq, dx=dx, dy=yy))
        g = bump(t, 1.35 + .11 * ((i * 3) % 10), .07)
        if g > .1: R = 26 * g; im = P.draw(im, (x - 30, y - 42, x + 30, y + 18), lambda dd, q: [dd.polygon(q([(x - 7 + R * math.cos(a_), y - 11 + R * math.sin(a_)) if j % 2 == 0 else (x - 7 + 3.5 * math.cos(a_), y - 11 + 3.5 * math.sin(a_)) for j, a_ in enumerate(np.linspace(0, 2 * math.pi, 9)[:-1])]), fill=(255, 255, 255, 245))])
    z = ease(seg(t, .05, .4)); z2 = ease(seg(t, 1.3, d)); return cam(im, 1.16 + .55 * z + .55 * z2, 680 - 30 * z, 320 + 280 * z)
# ---------------------------------------------------------------- he dies
@functools.lru_cache(None)
def seat():
    im = img("h2"); dr = np.zeros((720, 1280), np.uint8); [cv2.ellipse(dr, (x, y), (9, 11), 0, 0, 360, 255, -1) for x, y in ((515, 249), (555, 252), (717, 243), (755, 279), (542, 337), (468, 393), (690, 423), (686, 455), (692, 492), (715, 498), (599, 526), (578, 550), (618, 505))]; im = telea(im, dr, 3)
    fan = cut(im, [(502, 402), (518, 368), (556, 348), (612, 349), (650, 376), (664, 412), (661, 474), (640, 477), (592, 482), (576, 488), (586, 506), (572, 542), (546, 549), (530, 545), (522, 580), (512, 578), (516, 545), (498, 520), (500, 486), (522, 476), (504, 430)], 5)
    face = [(568, 150), (572, 118), (692, 118), (697, 150), (702, 186), (714, 192), (706, 238), (694, 246), (692, 300), (684, 350), (664, 392), (640, 372), (600, 352), (588, 300), (588, 246), (560, 238), (553, 192), (568, 184)]
    head = cut(im, face, 5); crown = cut(im, [(444, 124), (572, 71), (696, 71), (823, 122), (820, 190), (725, 200), (722, 146), (694, 152), (690, 130), (640, 114), (600, 118), (573, 132), (570, 152), (530, 146), (528, 206), (448, 196)], 5)
    m = union(head, crown); bg = fill(im, m, 1.5, 21, pmask([(400, 285), (870, 285), (900, 720), (380, 720)])); low = pmask([(560, 282), (715, 282), (720, 420), (560, 420)], blur=2)[..., None] / 255.; bg = np.where((P.grow(m, 21) > 20)[..., None], bg * (1 - low) + telea(im, m) * low, im).astype(np.uint8); shoulders = pmask([(400, 470), (560, 282), (715, 282), (880, 480)]) > 128; bg = np.where(((P.grow(m, 5) < 20) & shoulders)[..., None], im, bg)
    f = P.hfill(im, union(fan), 11, 30); f = np.where(shoulders[..., None] | (F.YY > 470)[..., None], f, im); bg = np.where((P.grow(union(fan), 13) > 20)[..., None], f, bg)
    fr = cv2.GaussianBlur((P.grow(m, 25) > 20).astype(np.float32), (0, 0), 4)[..., None]; free = (P.grow(m, 25) < 20) & (F.XX > 436) & (F.XX < 838) & ~(((F.XX - 780) ** 2 + (F.YY - 72) ** 2) < 75 ** 2); row = np.full((720, 3), np.nan)
    for y in range(42, 240):
        g_ = im[y][free[y]]; row[y] = np.median(g_, 0) if len(g_) > 5 else np.nan
    ok = ~np.isnan(row[:, 0]); row = np.stack([np.interp(np.arange(720), np.flatnonzero(ok), row[ok, c_]) for c_ in range(3)], 1); row = cv2.GaussianBlur(row.astype(np.float32), (1, 41), 9)[:, None]
    up = cl_arr((235 - F.YY) / 30)[..., None] * fr; bg = (bg * (1 - up) + (row + np.random.default_rng(3).normal(0, 2, (720, 1280, 1))) * up).clip(0, 255).astype(np.uint8)
    hole = (P.grow(union(fan), 11) > 20) & (F.YY < 492) | (pmask([(575, 330), (668, 330), (668, 420), (575, 420)]) > 100)
    def chest(dd, q):
        dd.polygon(q([(490, 335), (600, 320), (655, 385), (672, 420), (672, 500), (600, 500), (585, 560), (520, 560), (490, 500)]), fill=(28, 31, 38)); B = [(676, 372), (640, 425), (590, 490), (548, 560)]; dd.line(q(B), fill=P.INK, width=36 * dd.S, joint="curve"); dd.line(q(B), fill=(226, 160, 62), width=30 * dd.S, joint="curve"); dd.line(q(B), fill=(178, 44, 32), width=22 * dd.S, joint="curve")
        for i in range(9): u = i / 8; x, y = 668 - 112 * u, 384 + 165 * u; dd.arc([(x - 6 - 490) * dd.S, (y - 6 - 320) * dd.S, (x + 6 - 490) * dd.S, (y + 6 - 320) * dd.S], 40 * i, 40 * i + 250, fill=(238, 180, 84), width=2 * dd.S)
        for l in ([(520, 380), (560, 420), (580, 480)], [(505, 440), (540, 470)], [(610, 345), (630, 380)]): dd.line(q(l), fill=(12, 12, 16), width=4 * dd.S, joint="curve")
    c2_ = P.draw(bg, (490, 320, 680, 565), chest); k = cv2.GaussianBlur(hole.astype(np.float32), (0, 0), 1.2)[..., None]; bg = (bg * (1 - k) + c2_ * k).astype(np.uint8); return bg, fan, head, crown
_sl = {}
def sleeve(bg):
    if "a" not in _sl: _sl["a"] = P.draw(bg, (450, 440, 640, 610), lambda dd, q: (dd.polygon(q([(498, 462), (560, 452), (606, 470), (616, 540), (606, 588), (540, 600), (478, 588), (474, 520)]), fill=(19, 21, 23)), [dd.line(q(l), fill=(8, 8, 14), width=4 * dd.S, joint="curve") for l in ([(520, 466), (512, 520), (528, 590)], [(566, 460), (560, 520), (572, 590)])], dd.line(q([(540, 470), (536, 530)]), fill=(44, 48, 52), width=3 * dd.S)), 3, 1)
    return _sl["a"]
def dies(t, d):
    bg, fan, head, crown = seat(); bg = sleeve(bg); Td, Th = .52 * d, .72 * d; al = 1 - ease(seg(t, .9, Th)); im = sway(bg, (560, 260, 420, 90), 1.6, t, .5, 60, .6); br = 5 * osc(t, .75) * (1 - ease(seg(t, 1.6, Th)))
    dr = ease(seg(t, Td - .22, Td + .04)); fr = 17 * math.sin(6.28 * (t * 1.45)) * (1 - .55 * seg(t, .7, 1.6)) * (1 - dr); im = warp(im, [(635, 440, 300, 190, 0, -br)])
    fall = seg(t, Th - .42, Th); fall = fall * fall; bo = math.exp(-max(0, t - Th) * 6) * math.sin(max(0, t - Th) * 24) * 7 if t > Th else 0; nod = 8 * bump(t, 1.35, .22); dy = 76 * fall + nod + bo - br * .6; tl = 7 * fall + 2.5 * osc(t, .5) * al
    hd = head; hc = hd[..., :3] + (1 - hd[..., 3:] / 255) * 90; hc = hc.clip(0, 255).astype(np.uint8); cl_ = ease(seg(t, 1.5, 2.0)); sk_ = (118, 138, 122)
    if cl_ > .05:                                                    # the lids go down for good
        hc = P.draw(hc, (585, 176, 690, 214), lambda q_, z: [(q_.polygon(z(P.ell(x, 192, 19, 9)), fill=(122, 138, 118)), q_.line(z([(x + u, 194 + 5 * (1 - (u / 19) ** 2)) for u in range(-19, 20, 3)]), fill=P.INK, width=3 * q_.S)) for x in (606, 661)])
    hd = np.dstack([hc * (hd[..., 3:] / 255), hd[..., 3:]]).astype(np.float32); M = mat((632, 300), tl, 1, 1 - .16 * fall, dy=dy); im = put(im, hd, M)
    im = put(im, crown, chain(M, mat((632, 130), -3 * fall, 1 + .05 * fall, 1 + .30 * fall, dy=34 * fall + 3 * bo * .3)))
    im = put(im, fan, mat((515, 560), fr + 78 * dr, 1, dx=-26 * dr, dy=48 * dr + 6 * math.exp(-max(0, t - Td) * 9) * math.sin(max(0, t - Td) * 30)) if 1 else None)
    for i in range(5):
        u = (t * .8 + i * .23) % 1; x = (598, 672, 640, 588, 690)[i]; y = 150 + dy * .8 + 130 * u ** 1.6
        if t < Th: im = P.draw(im, (x - 9, y - 14, x + 9, y + 14), lambda q_, z: (q_.polygon(z(P.ell(x, y, 5, 8)), fill=P.INK), q_.polygon(z(P.ell(x, y, 3.3, 6)), fill=(222, 240, 250))))
    if t > Th + .1: u = ease(seg(t, Th + .1, Th + .75)); X, Y = 860 - 190 * u, 60 + 108 * u + (1 - u) * 20 * math.sin(t * 20); im = over(im, F.turn(F.fly(int(t * 30) % 2 if u < 1 else 1), 12 * math.sin(t * 6), .22), X, Y)
    z = ease(seg(t, .3, d)); r = cam(im, 1.05 + .20 * z, 640, 330 + 10 * z, rot=.7 * math.sin(t * 2.4)); return stamp(r, t, "SUMMER, 210 BC", "Far from home", t1=d - .55)
# ---------------------------------------------------------------- the ministers
FGP = [(66, 500), (300, 378), (400, 338), (560, 329), (570, 345), (574, 455), (556, 458), (540, 472), (520, 482), (486, 498), (462, 482), (470, 550), (522, 568), (560, 562), (640, 588), (674, 632), (740, 672), (790, 719), (76, 719), (130, 655), (232, 612), (252, 540), (232, 522), (202, 524), (198, 602), (82, 612)]
@functools.lru_cache(None)
def window():
    im = img("i2"); fg = cut("i2", FGP, 5); A = cut("i2", [(414, 210), (436, 200), (455, 180), (453, 84), (627, 84), (634, 170), (637, 238), (652, 252), (640, 312), (614, 322), (612, 430), (578, 524), (462, 524), (440, 420), (436, 300), (418, 262)], 6); B = cut("i2", [(655, 268), (674, 254), (671, 130), (697, 84), (858, 84), (874, 134), (946, 166), (944, 188), (888, 166), (890, 202), (926, 206), (932, 262), (896, 284), (894, 332), (830, 412), (740, 396), (690, 342), (668, 312)], 6)
    m = union(A, B); br = im.min(2) > 185; hi = fill(im, m, 1, 19, np.where(br, 0, 255).astype(np.uint8)); lo = P.hfill(im, m, 13, 40); w = cv2.GaussianBlur(cl_arr((F.YY - 285) / 50).astype(np.float32), (0, 0), 8)[..., None]; w = np.maximum(w, cv2.GaussianBlur(pmask([(884, 80), (1000, 80), (1000, 300), (925, 300)]), (0, 0), 3)[..., None] / 255.); bg = (hi * (1 - w) + lo * w).astype(np.uint8)
    hl = cut("i2", [(318, 240), (330, 222), (385, 220), (398, 236), (386, 262), (360, 288), (330, 284), (312, 268)], 4); hr = cut("i2", [(1068, 345), (1082, 316), (1110, 318), (1120, 345), (1118, 376), (1090, 384), (1070, 370)], 4); h2 = cut("i2", [(154, 345), (166, 318), (196, 318), (210, 340), (204, 374), (172, 382), (156, 370)], 4)
    wm = pmask([(182, 101), (440, 89), (640, 87), (890, 89), (1102, 99), (1102, 521), (182, 521)], blur=.6).astype(np.float32) / 255; bg = P.hfill(bg, union(hl), 7, 30)
    def robes(dd, q):                                                # what the heads were hiding: shoulders, lapel, curtain edge
        K = dict(fill=P.INK, width=5 * dd.S, joint="curve")
        dd.polygon(q([(884, 84), (962, 84), (990, 200), (1000, 262), (934, 268), (914, 200)]), fill=(122, 28, 34)); dd.line(q([(884, 84), (914, 200), (934, 268)]), **K); [dd.line(q(l), fill=(92, 18, 28), width=4 * dd.S) for l in ([(916, 92), (952, 250)], [(940, 92), (975, 240)])]
        T = [(352, 316), (388, 298), (430, 288), (520, 292), (585, 312), (625, 350), (648, 430), (657, 521)]; dd.polygon(q(T + [(470, 521), (440, 420), (352, 340)]), fill=(44, 86, 128)); dd.line(q(T), **K); dd.line(q([(600, 350), (612, 430), (606, 520)]), fill=(24, 52, 84), width=4 * dd.S)
        T = [(664, 521), (686, 440), (712, 396), (770, 352), (850, 300), (905, 280), (950, 279)]; dd.polygon(q(T + [(950, 360), (880, 440), (800, 521)]), fill=(112, 60, 132)); dd.line(q(T), **K); dd.polygon(q([(880, 290), (926, 281), (916, 350), (870, 420), (790, 521), (738, 521), (815, 440), (862, 370)]), fill=(48, 38, 46), outline=P.INK)
    rb = P.draw(bg, (340, 84, 1010, 522), robes, 3); k_ = cv2.GaussianBlur((P.grow(np.maximum(m, pmask([(890, 120), (960, 120), (960, 275), (890, 275)])), 23) > 20).astype(np.float32), (0, 0), 1.2)[..., None]; k_[:, :340] = 0; k_[522:] = 0; bg = (bg * (1 - k_) + rb * k_).astype(np.uint8); o = P.hfill(im, union(hr, h2), 9, 26); return bg, fg, A, B, hl, hr, wm, im, o
def recolour(L, f):
    a = L[..., 3:]; g = f((L[..., :3] + (255 - a) * .45).clip(0, 255).astype(np.uint8)); return np.dstack([g * (a / 255.), a]).astype(np.float32)
def peek(t, d):
    bg, fg, A, B, hl, hr, wm, orig, bare = window(); T = 3.33 * d / 4.46; sA, sB = (140, 176, 214), (120, 164, 220)
    k1 = ease(seg(t, 1.0, 1.15)) * (1 - ease(seg(t, 1.75, 1.88))); k2 = ease(seg(t, 1.88, 1.98)) * (1 - ease(seg(t, 2.25, 2.33))); k3 = ease(seg(t, 2.33, 2.42)) * (1 - ease(seg(t, 2.72, 2.8))); k4 = ease(seg(t, 2.8, 2.95)); k0 = max(0, 1 - k1 - k2 - k3 - k4)
    xa = -.55 * k0 + .95 * k1 - .95 * k2 + .95 * k3 + .9 * k4; ya = .75 * k0 + .1 * k1; xb = -.75 * k0 - .95 * k1 - .95 * k2 + .95 * k3 - .9 * k4; yb = .75 * k0 + .05; bl = max(bump(t, .95, .05), bump(t, 2.78, .05)); nar = .30 * k4; gasp = ease(seg(t, .10, .32)); sh = (1 - seg(t, .3, 1.0)) * osc(t, 12) * 2.5 * gasp
    h = 14 + 64 * gasp * (1 - .75 * ease(seg(t, 1.0, 1.3))) + 14 * abs(osc(t, 3.2)) * (1.05 < t < 1.8); h = h * (1 - ease(seg(t, 1.82, 1.95))); wv = 1 + .08 * gasp * k0
    def fa(g):
        for (x, y, r, q) in ((513, 229, 24, 25), (590, 240, 20, 20)): g = eye(g, x, y, r * wv, q * wv, xa, ya, .30 + .12 * k4, max(bl, nar), skin=sA)
        return warp(g, [(520, 178, 44, 16, 0, -12 * gasp * k0 + 9 * k4), (590, 180, 34, 16, 0, -12 * gasp * k0 + 9 * k4)])
    def fb(g):
        g = P.skin(g, [P.ell(790, 342, 49, 44)], (108, 158, 222)); g = mouth(g, 788, 344 if h > 3 else 348, 66 - 8 * k1, h, 4, sad=.9)
        for (x, y, r, q) in ((717, 250, 24, 25), (805, 227, 26, 27)): g = eye(g, x, y, r * wv, q * wv, xb, yb, .30 + .12 * k4, max(bl, nar), skin=sB)
        return warp(g, [(705, 193, 40, 16, 0, -10 * gasp * k0 + 12 * k4), (795, 172, 44, 16, 0, -10 * gasp * k0 + 12 * k4)])
    nd = 9 * (bump(t, 3.02, .07) + bump(t, 3.2, .07)); out = ease(seg(t, T, T + .35)); pop = 26 * (1 - back(seg(t, 0, .28)))
    im = put(bg, recolour(A, fa), mat((540, 420), -5 * k0 * gasp + 7 * k1 - 5 * k2 + 5 * k3 + 6 * k4, dx=8 * k1 - 9 * k2 + 7 * k3 + 10 * k4 + sh - 70 * out, dy=pop + nd - 6 * gasp * k0))
    im = put(im, recolour(B, fb), mat((790, 420), -4 * k0 * gasp - 7 * k1 - 5 * k2 + 6 * k3 - 7 * k4, dx=-9 * k1 - 9 * k2 + 7 * k3 - 11 * k4 - sh + 80 * out, dy=pop + nd - 6 * gasp * k0))
    c_ = ease(seg(t, T, T + .42)); im = (im * wm[..., None] + orig * (1 - wm[..., None])).astype(np.uint8); im = put(put(im, hl), hr) if c_ <= 0 else im
    if c_ > 0:                                                       # they pull the curtains shut, hands last
        xl, xr = 330 + 314 * c_, 1000 - 358 * c_; bn = 10 * math.sin(t * 20) * (1 - c_)
        im = P.cloth(im, ((-280 * (1 - c_) + 184 * c_, 84), (xl + bn, 84), (xl - bn - 30 * (1 - c_), 524), (-280 * (1 - c_) + 184 * c_, 524)), .72, mask=wm); im = P.cloth(im, ((xr + bn, 84), (1560 - 458 * c_, 84), (1560 - 458 * c_, 524), (xr - bn + 30 * (1 - c_), 524)), .72, mask=wm)
        im = P.draw(im, (184, 86, 1102, 521), lambda dd, q: [dd.line(q([(x + b0, 86), (x - b0, 521)]), fill=P.INK, width=4 * dd.S) for x, b0 in ((xl, bn), (xr, bn)) if 184 < x < 1100], 2)
        im = (im * wm[..., None] + bare * (1 - wm[..., None])).astype(np.uint8)
        if c_ < .97 or t < T + .55: sl = ease(seg(t, T + .42, T + .55)); im = put(im, hl, mat((360, 250), 0, dx=xl - 366, dy=60 + 0 * sl), 1 - sl); im = put(im, hr, mat((1095, 350), 0, dx=xr - 1090, dy=-10), 1 - sl)
    dk = .62 * ease(seg(t, T + .1, T + .5)); im = (im * (1 - dk * np.float32([.7, .95, .85]))).astype(np.uint8) if dk > 0 else im; L = fg.copy(); L[..., :3] *= 1 - .55 * dk; im = put(im, L)
    r = cam(im, 1.02 + .13 * ease(seg(t, 0, 1.1)) - .13 * ease(seg(t, T, T + .4)) + .01 * math.sin(t * 3), 720, 320 + 3 * math.sin(t * 40) * bump(t, T + .43, .06)); return r
# ---------------------------------------------------------------- dinner
@functools.lru_cache(None)
def supper():
    im = img("j_dinner"); bowl = cut("j_dinner", [(731, 313), (746, 303), (770, 288), (800, 280), (832, 291), (855, 311), (858, 322), (850, 342), (838, 341), (826, 336), (806, 334), (786, 338), (770, 344), (752, 356), (742, 346)], 3); arm = cut("j_dinner", [(562, 268), (640, 250), (655, 286), (700, 277), (744, 304), (738, 318), (692, 330), (664, 327), (662, 372), (645, 383), (602, 376), (560, 352)], 6)
    head = cut("j_dinner", [(924, 322), (936, 284), (962, 260), (1010, 256), (1042, 280), (1056, 268), (1074, 284), (1068, 306), (1046, 312), (1040, 340), (1034, 360), (1010, 362), (996, 374), (962, 378), (934, 362)], 6)
    body = cut("j_dinner", [(674, 366), (740, 356), (765, 336), (800, 330), (850, 345), (884, 338), (890, 350), (916, 364), (900, 380), (872, 386), (880, 400), (920, 392), (950, 372), (1022, 358), (1050, 390), (1076, 500), (1066, 540), (1000, 552), (940, 548), (912, 540), (910, 495), (850, 470), (826, 445), (828, 415), (800, 392), (740, 386), (676, 374)], 6)
    stm = pmask([(728, 312), (770, 190), (820, 110), (900, 90), (920, 200), (880, 300), (850, 312)]); wall = fill(im, np.maximum(np.maximum(union(bowl), stm), union(head, body)), 1.5, 13, pmask([(0, 0), (768, 0), (768, 560), (0, 560)], [(0, 550), (1280, 550), (1280, 720), (0, 720)], [(900, 380), (1100, 360), (1110, 560), (820, 560)]))
    bg = np.where((F.XX > 770)[..., None] & (P.grow(np.maximum(np.maximum(union(bowl), stm), union(head, body)), 13) > 20)[..., None], wall, im); vm = np.maximum(np.maximum(union(bowl, arm), pmask([(722, 340), (722, 236), (769, 236), (769, 340)])), union(body)); vm[:, 771:] = 0; vf = im.transpose(1, 0, 2); vv = np.zeros((1280, 1280, 3), np.uint8); vv[:, :720] = vf; mm_ = np.zeros((1280, 1280), np.uint8); mm_[:, :720] = vm.T; vv = P.hfill(vv, mm_, 9, 40)[:, :720].transpose(1, 0, 2); bg = np.where(((F.XX <= 770) & (P.grow(vm, 9) > 20))[..., None], vv, bg)
    robe = lambda dd, q: (dd.polygon(q([(548, 262), (575, 256), (600, 262), (625, 254), (652, 272), (662, 330), (656, 380), (546, 380)]), fill=(88, 48, 98)), [dd.line(q(l), fill=P.INK, width=4 * dd.S, joint="curve") for l in ([(572, 258), (598, 300), (604, 378)], [(626, 256), (600, 300)], [(560, 300), (572, 376)], [(640, 290), (632, 378)])], dd.line(q([(582, 262), (602, 296), (618, 262)]), fill=(222, 216, 220), width=5 * dd.S, joint="curve"))
    rb_ = P.draw(bg, (540, 250, 665, 384), robe); k_ = cv2.GaussianBlur(cv2.bitwise_and((P.grow(union(arm), 9) > 20).astype(np.uint8) * 255, pmask([(546, 262), (640, 262), (645, 384), (546, 384)])), (0, 0), 1)[..., None] / 255.; bg = (bg * (1 - k_) + rb_ * k_).astype(np.uint8)
    kn = P.pmask([(925, 520), (1072, 500), (1090, 600), (900, 610)]) > 100; bg = np.where((kn & (P.grow(union(body), 5) > 20))[..., None], np.uint8([112, 104, 106]), bg); return bg, bowl, arm, head, body
def dinner(t, d):
    bg, bowl, arm, head, body = supper(); T1, T2, T3 = .22 * d, .38 * d, .60 * d; gr = ease(seg(t, .15, T1)); pull = ease(seg(t, T2, T2 + .30)); lift = back(seg(t, T1 + .05, T2)) * 13; bow = ease(seg(t, T3 + .30, T3 + .62)); sur = ease(seg(t, T2 + .12, T2 + .25)) * (1 - ease(seg(t, T3 + .25, T3 + .4)))
    im = bg; bd = -4 * bow - 2 * sur; MB = mat((1000, 545), 7 * bow * -1, dx=0, dy=0); jl = 3 * bump(t, T1, .05) - 5 * pull * (1 - ease(seg(t, T2 + .3, T2 + .5)))
    def srv(im):
        im = put(im, body, chain(MB, mat((960, 440), 0, dy=jl))); pr_ = sur
        def f(g):
            if sur > .1: g = eye(eye(g, 938, 312, 8 + 2 * sur, 10 * (.4 + .6 * sur), -.9, -.1, .42, 0, skin=(118, 164, 222), lw=2), 967, 312, 11 + 2 * sur, 12 * (.4 + .6 * sur), -.9, -.1, .42, 0, skin=(118, 164, 222), lw=2); g = P.skin(g, [P.ell(953, 341, 23, 9)], (112, 160, 222)); g = mouth(g, 948, 345, 14 * sur + 4, 17 * sur + 3, lw=2.4, teeth=False)
            if bow > .3: g = g
            return warp(g, [(950, 288, 36, 13, 0, -9 * sur)])
        return put(im, recolour(head, f), chain(MB, mat((1000, 365), -9 * bow + 4 * sur + 1.2 * osc(t, 1.2), dy=jl * .5 - 4 * sur)))
    im = srv(im); mv = -205 * pull; M = mat((800, 330), -3 * lift / 13, dx=mv, dy=-lift - 6 * pull)
    if pull < 1:
        cx, cy = 795, 326; im2 = P.draw(im, (560, 280, 880, 380), lambda dd, q: (dd.polygon(q([(cx + mv + u * 57, cy - lift - 6 * pull + 44 * math.sqrt(max(0, 1 - u * u)) - 2) for u in np.linspace(-1, 1, 30)]), fill=(128, 76, 38)), dd.line(q([(cx + mv + u * 57, cy - lift - 6 * pull + 44 * math.sqrt(max(0, 1 - u * u)) - 2) for u in np.linspace(-1, 1, 30)]), fill=P.INK, width=4 * dd.S, joint="curve"))) if lift > 4 else im
        im = put(im2, bowl, M); im = im if lift > 4 else srv(im)
        for i in range(4): u = (t * .9 + i / 4) % 1; x, y = 795 + mv + 16 * math.sin(i * 2 + u * 7), 275 - lift - 130 * u; im = P.draw(im, (x - 34, y - 34, x + 34, y + 34), lambda dd, q: dd.line(q([(x + 7 * math.sin(v * 4 + t * 4 + i), y + 30 - 60 * v) for v in np.linspace(0, 1, 30)]), fill=(232, 228, 236, int(60 * math.sin(math.pi * u) * (1 - pull))), width=int(17 * dd.S), joint="curve"), 3, 1)
        im = put(im, arm, mat((650, 300), 0, dx=-16 * (1 - gr) + mv + 10 * gr * (1 - pull), dy=-lift * .9 - 6 * pull)); o = img("j_dinner"); lc = pmask([(0, 0), (546, 0), (546, 720), (0, 720)])[..., None] > 128; im = np.where(lc, bg, im)
    c_ = ease(seg(t, T3 - .05, T3 + .24)); 
    if c_ > 0:
        x1 = 560 + 158 * c_; w_ = 9 * math.sin(t * 24) * math.exp(-max(0, t - T3 - .2) * 5); im = P.cloth(im, ((292, 0), (x1 + w_, 0), (x1 - w_, 424), (300, 424)), .92); im = P.draw(im, (292, 0, 740, 440), lambda dd, q: (dd.line(q([(x1 + w_, 0), (x1 - w_, 424)]), fill=P.INK, width=5 * dd.S), dd.line(q([(300, 425), (420, 432), (560, 426), (x1 - w_, 425)]), fill=P.INK, width=7 * dd.S, joint="curve"))); im = srv(im)
    return cam(im, 1.04 + .10 * ease(t / d), 720 + 20 * ease(t / d), 340)
# ---------------------------------------------------------------- the smell and the fish
def shut(im):
    """Closed curtains in every window of the fish-cart carriage."""
    im = P.cloth(im, ((215, 166), (288, 157), (287, 345), (222, 342)), .98); a_ = pmask([(400, 186), (414, 166), (450, 152), (470, 139), (548, 140), (556, 152), (582, 168), (588, 186), (586, 341), (402, 341)], blur=.6) / 255.; im = P.cloth(im, ((398, 138), (590, 138), (590, 343), (398, 343)), 1., mask=a_.astype(np.float32))
    im = P.draw(im, (380, 130, 610, 440), lambda dd, q: dd.polygon(q([(396, 341), (432, 341), (430, 372), (398, 374)]), fill=(14, 13, 16))); return P.draw(im, (380, 130, 610, 350), lambda dd, q: dd.line(q([(400, 341), (402, 186), (416, 168), (450, 153), (472, 140), (546, 140), (556, 152), (580, 168), (588, 186), (586, 341), (400, 341)]), fill=P.INK, width=5 * dd.S, joint="curve"))
@functools.lru_cache(None)
def dock():
    im = shut(img("k3")); sm_ = pmask([(0, 180), (60, 170), (110, 250), (150, 255), (190, 260), (215, 300), (150, 312), (100, 312), (0, 300)]); basket = cut("k3", [(733, 350), (756, 330), (800, 321), (850, 325), (884, 348), (892, 395), (862, 426), (818, 440), (806, 420), (800, 395), (780, 383), (762, 392), (745, 402), (737, 385)], 4)
    ho = cv2.dilate(pmask([(738, 385), (806, 385), (808, 482), (725, 482)]), np.ones((3, 3), np.uint8)); bg = P.hfill(im, np.maximum(ho, union(basket)), 5, 44); fr = pmask([(470, 446), (697, 491), (897, 474), (900, 620), (480, 620)]); front = np.dstack([im * (fr[..., None] / 255.), fr]).astype(np.float32)
    hA = cut("k3", [(706, 215), (735, 180), (775, 184), (782, 225), (778, 270), (762, 292), (738, 300), (712, 280)], 5); hB = cut("k3", [(852, 215), (885, 185), (930, 190), (930, 225), (924, 270), (910, 290), (884, 298), (858, 280)], 5); mn = cut("k3", [(1050, 235), (1070, 190), (1122, 190), (1128, 235), (1126, 280), (1112, 292), (1104, 330), (1084, 368), (1066, 330), (1062, 300), (1072, 285), (1054, 270)], 5)
    return bg, basket, front, hA, hB, mn
def pong(im, t, seed=0): im = sway(im, (45, 240, 62, 130), 8, t, .55, 110, .8); im = sway(im, (160, 50, 190, 80), 8, t, .5, 120, .8); return sway(im, (770, 60, 190, 90), 8, t, .5, 130, .8)
def stink(t, d):
    bg = shut(img("k3")); hb = .5 + .5 * math.sin(t * 7.0); im = pong(bg, t); im = warp(im, [(350, 250, 330, 210, 2.2 * osc(t, 7), -5 * hb, 1 + .07 * hb)])
    gust = 1 + .9 * seg(t, .4, d); im = P.smoke(im, t + 3, (495, 175, 60), 6, 2.0, .62 * gust, (120, -190), 1); im = P.smoke(im, t + 3, (252, 180, 25), 5, 2.2, .52 * gust, (-110, -170), 2); im = P.smoke(im, t + 2, (615, 330, 8), 4, 2.4, .42 * gust, (70, -120), 4, .9)
    r = cam(im, 1.90 + .08 * t / d, 345 + 2 * osc(t, 7), 236); g = np.zeros_like(r); g[:] = (40, 120, 70); r = cv2.addWeighted(r, 1 - .13 * seg(t, 0, d), g, .13 * seg(t, 0, d), 0); return flies(r, t, 9, (150, 120, 1500, 760), .5, 2)
@functools.lru_cache(None)
def fsp(i): f = F.turn(F.fish(), (0, 25, -30, 60, -70, 110, 155, 200)[i % 8], .155); return f
def cart(t, d):
    bg, basket, front, hA, hB, mn = dock(); T0, T1 = .12, .62 * d; on = ease(seg(t, .02, .2)); off = ease(seg(t, T1, T1 + .3)); sk_ = on * (1 - off); im = pong(bg, t); rk = sk_ * 6 * osc(t, 3.3) + 10 * on - 34 * off
    im = warp(im, [(745, 380, 80, 160, 3 * sk_ * osc(t, 3.3), 4 * sk_ * osc(t, 6.6)), (900, 380, 80, 160, 3 * sk_ * osc(t, 3.3), -4 * sk_ * osc(t, 6.6))])
    nfall = 26; spots = [(560 + 41 * (i * 5 % 8) + 9 * (i % 3), 484 - 4 * (i % 4) - 10 * (i // 8)) for i in range(nfall)]
    for i in range(nfall):
        u = t - T0 - i * (T1 - T0) / nfall; F_ = .30; 
        if u < F_: continue
        x, y = spots[i]; b_ = 5 * math.exp(-(u - F_) * 9) * math.sin((u - F_) * 40); im = over(im, fsp((i * 3) % 8 if i % 2 else i % 3), x + (18 if x < 600 else 0), y - b_ - 4)
    for i in range(nfall):
        u = t - T0 - i * (T1 - T0) / nfall
        if 0 <= u < .30: v = u / .30; x, y = spots[i]; X = 772 + (x - 772) * v; Y = 392 + (y - 392) * v * v - 34 * math.sin(v * 3.14); im = over(im, F.turn(F.fish(), 300 * v + 70 * i, .15), X, Y)
    im = put(im, front, mat((690, 540), 0, dy=1.6 * sk_ * osc(t, 7))); im = put(im, basket, mat((818, 385), rk, dy=5 * sk_ * osc(t, 6.6) - 16 * off, dx=0)); hs = lambda p: 5 * sk_ * osc(t, 3.3, p)
    im = put(im, hA, mat((745, 290), hs(0) - 6 * off, dy=3 * abs(hs(1)) * .5)); im = put(im, hB, mat((890, 290), hs(1.5) + 6 * off, dy=3 * abs(hs(2)) * .5)); nd = 8 * (bump(t, T1 + .35, .10) + bump(t, T1 + .62, .10)); im = put(im, mn, mat((1090, 330), 3 * osc(t, .8) + nd * .5, dy=nd))
    im = P.smoke(im, t + 3, (495, 180, 60), 5, 2.1, .6, (130, -190), 1); im = P.smoke(im, t + 3, (252, 185, 25), 4, 2.2, .5, (-100, -160), 2); im = warp(im, [(350, 260, 280, 170, 1.5 * osc(t, 7), 0)])
    return flies(cam(im, 1.05 + .10 * ease(t / d), 860, 385), t, 6, (900, 520, 700, 250), .34, 5)
# ---------------------------------------------------------------- nobody dares to ask
@functools.lru_cache(None)
def court():
    im = img("l2"); im = P.cloth(im, ((0, 190), (108, 170), (108, 404), (0, 404)), .72); im = P.cloth(im, ((154, 178), (294, 180), (292, 404), (158, 404)), .72); im = P.draw(im, (0, 160, 300, 410), lambda dd, q: [dd.line(q(l), fill=P.INK, width=5 * dd.S, joint="curve") for l in ([(0, 190), (108, 170), (108, 404), (0, 404)], [(154, 404), (154, 178), (294, 180), (292, 404), (154, 404)])]); src = im
    drops = np.zeros((720, 1280), np.uint8); [cv2.ellipse(drops, (x, y), (11, 9), 0, 0, 360, 255, -1) for x, y in ((556, 77), (552, 114), (573, 103), (565, 148), (561, 173), (565, 195), (573, 204), (703, 126), (697, 146), (656, 204), (680, 207), (672, 199))]; src = cv2.inpaint(src, drops, 3, cv2.INPAINT_TELEA)
    fore = cut(src, [(478, 238), (484, 214), (504, 212), (506, 178), (522, 178), (526, 214), (524, 236), (514, 258), (516, 312), (498, 322), (484, 314), (480, 262)], 4); head = cut(src, [(572, 150), (584, 118), (610, 100), (630, 98), (640, 80), (668, 86), (668, 106), (680, 112), (674, 124), (662, 122), (660, 156), (668, 166), (660, 192), (640, 194), (630, 214), (610, 226), (592, 218), (582, 190), (578, 172)], 5)
    hand = cut(src, [(762, 372), (774, 362), (776, 338), (787, 338), (790, 360), (804, 374), (800, 408), (784, 404), (766, 396)], 3); ph = cut(src, [(738, 312), (756, 292), (760, 262), (778, 240), (782, 222), (836, 222), (842, 268), (866, 288), (854, 300), (854, 322), (842, 330), (832, 352), (800, 358), (770, 356), (746, 340)], 5)
    blue = cut(src, [(376, 238), (388, 205), (390, 162), (446, 162), (446, 205), (460, 240), (452, 262), (438, 300), (426, 384), (412, 384), (398, 310), (384, 268)], 5); gr = cut(src, [(914, 238), (926, 200), (946, 152), (1002, 152), (1004, 190), (1024, 200), (1006, 230), (998, 256), (988, 284), (944, 290), (922, 270)], 5)
    bg = fill(src, union(fore, head, ph, blue, gr), 1.5, 15, pmask([(330, 250), (900, 250), (900, 720), (330, 720)])); t_ = telea(src, union(fore, head, ph, hand, blue, gr)); low = pmask([(556, 208), (668, 208), (700, 250), (700, 330), (480, 330), (520, 270)], [(700, 330), (900, 330), (900, 420), (700, 420)], [(330, 275), (512, 275), (512, 400), (330, 400)], [(880, 262), (1060, 262), (1060, 400), (880, 400)], blur=1.5)[..., None] / 255.; m = (P.grow(union(fore, head, ph, hand, blue, gr), 15) > 20)[..., None]; bg = np.where(m, bg * (1 - low) + t_ * low, src).astype(np.uint8); return bg, fore, head, hand, ph, blue, gr
def ask(t, d):
    bg, fore, head, hand, ph, blue, gr = court(); G = .8 * d; up = back(seg(t, .22, .48)); shut_ = ease(seg(t, 1.72, 1.92)); down = ease(seg(t, 1.95, 2.4)); im = P.smoke(bg.copy(), t + 3, (300, 330, 12), 4, 2.2, .34, (60, -190), 6, .8); im = sway(im, (1110, 140, 40, 90), 6, t, .8, 60, 0)
    talk = (abs(osc(t, 3.1)) * .55 + .45) * (seg(t, .5, .62)) * (1 - shut_); g = bump(t, G, .09); no = ease(seg(t, 1.05, 1.2)) * (1 - ease(seg(t, 2.5, 2.8))); hsh = no * osc(t, 1.9)
    sb = (120, 160, 214); look = ease(seg(t, 1.25, 1.4)); wide = back(seg(t, 1.25, 1.45)) * (1 - .4 * down); bl = max(bump(t, .2, .05), bump(t, 1.62, .05), bump(t, G + .12, .06))
    def fh(q):
        q = P.skin(q, [P.ell(601, 191, 18, 24)], (112, 158, 220)); h = 5 + 30 * talk if shut_ < .9 else 0; q = mouth(q, 601, 190 + (4 if h > 3 else 6), 21 - 2 * shut_, h, sad=1.1, lw=2.6)
        for x, r in ((594, 9.5), (624, 9.5)): q = eye(q, x, 147, r * (1 + .15 * wide), 12.5 * (1 + .18 * wide), .1 - .5 * (1 - look) + .85 * look, .1 + .55 * look, .42 - .10 * wide, bl, skin=sb, lw=1.8)
        return warp(q, [(602, 122, 34, 9, 0, -5 * wide), (603, 214, 20, 12, 0, 5 * g)])
    im = put(im, recolour(blue, lambda q: warp(q, [(396, 262, 14, 14, -5 * abs(osc(t, .6)), 0), (440, 262, 14, 14, 5 * abs(osc(t, .6)), 0)])), mat((418, 380), 1.6 * osc(t, .7), dy=-3 * abs(osc(t, .6)))); im = put(im, gr, mat((960, 285), 3 * osc(t, .45, 1), dy=2 * osc(t, .9)))
    im = put(im, recolour(head, fh), mat((612, 222), -3 * (1 - look) + 5 * look + 1.2 * osc(t, 3) * talk, dy=-3 * talk + 7 * g - 4 * wide * (1 - down)))
    a_ = 62 * (1 - up) + 66 * down + 3 * osc(t, 2.4) * (1 - down) * up; im = put(im, fore, mat((500, 312), a_, 1, 1 - .14 * down, dx=2 * a_ / 60, dy=5 * down))
    im = put(im, recolour(ph, lambda q: eye(eye(q, 776, 299, 11, 6.5, -.8, -.5, .60, .22, -8, skin=(112, 156, 212), lw=1.8), 806, 299, 12, 6.5, -.8, -.5, .60, .22, 8, skin=(112, 156, 212), lw=1.8)), mat((800, 352), 2 * hsh, dx=10 * hsh)); im = put(im, hand, mat((784, 400), 5 * hsh * .5 + 3 * osc(t, 3) * no))
    for i in range(3):
        u = (t * 1.1 + i / 3) % 1
        if t > 1.3: x, y = (578, 640, 586)[i], 118 + 95 * u * u; im = P.draw(im, (x - 8, y - 12, x + 8, y + 12), lambda dd, q: (dd.polygon(q(P.ell(x, y, 4.5, 7.5)), fill=P.INK), dd.polygon(q(P.ell(x, y, 3, 5.5)), fill=(214, 236, 250))))
    return flies(cam(im, 1.10 + .42 * ease(seg(t, .5, d)), 650 + 20 * ease(t / d), 300 - 30 * ease(t / d)), t, 5, (1300, 380, 500, 300), .34, 4)
# ---------------------------------------------------------------- free fixes: closed drape and a lacquered Chinese coffin
def coffin(im):
    def f(dd, q):
        S = dd.S; O = (255, 194, 84); L = (24, 15, 20); R = (122, 24, 30)
        dd.polygon(q([(676, 122), (950, 122), (950, 216), (676, 216)]), fill=(30, 18, 28))
        dd.polygon(q([(700, 168), (926, 168), (918, 213), (708, 213)]), fill=L); dd.line(q([(700, 168), (708, 213), (918, 213), (926, 168)]), fill=O, width=int(1.6 * S), joint="curve"); dd.polygon(q([(716, 177), (910, 177), (904, 206), (722, 206)]), fill=R, outline=O)
        top = [(684, 140), (700, 149), (740, 144), (813, 141), (886, 144), (926, 149), (942, 140), (938, 160), (930, 171), (696, 171), (688, 160)]; dd.polygon(q(top), fill=(38, 25, 32)); dd.line(q(top + top[:2]), fill=P.INK, width=4 * S, joint="curve"); dd.line(q([(690, 153), (704, 157), (813, 150), (922, 157), (936, 153)]), fill=O, width=int(1.8 * S), joint="curve"); dd.line(q([(696, 169), (930, 169)]), fill=O, width=2 * S)
        for i in range(5):                                          # cloud scrolls in gold
            x = 745 + 34 * i; X, Y = q([(x, 191)])[0]
            for r, a0, a1 in ((8, 150, 450), (4.5, 100, 360)): dd.arc([X - r * S, Y - r * S, X + r * S, Y + r * S], a0, a1, fill=O, width=int(1.7 * S))
            dd.line(q([(x + 7, 195), (x + 14, 199), (x + 24, 194)]), fill=O, width=int(1.6 * S), joint="curve")
    return P.draw(im, (676, 122, 950, 216), f)
@functools.lru_cache(None)
def tomb():
    im = _img("m_clay"); L = cut(im, [(690, 262), (694, 225), (740, 216), (800, 222), (806, 268), (816, 330), (800, 420), (660, 420), (650, 300)], 6); return put(coffin(im), L)
_img = F.img
F.img = functools.lru_cache(None)(lambda n: tomb() if n == "m_clay" and globals().get("_ready") else _img(n))
F.drape = P.drape
NEW = {f.__name__: f for f in (c, m_mirror, ships, wait, brew, pills, dies, peek, dinner, stink, cart, ask)}
_ready = True
FN_ = [(t0, NEW.get(f.__name__, f)) for t0, f in F.CUT]
def frame(i):
    t = i / F.FPS; j = max(k for k in range(len(FN_)) if FN_[k][0] <= t + 1e-6); t0, f = FN_[j]; im = f(t - t0, F.ENDS[j] - t0); v, g = F.look(); o = im.astype(np.float32) * v + g[i // 2 % 5]; fl = math.exp(-(t - t0) * 14) if f.__name__ in ("cart", "c") else 0
    return np.clip(o + 40 * fl, 0, 255).astype(np.uint8)
if __name__ == "__main__":
    n = round(F.TOTAL * F.FPS); a, b = (int(x) for x in sys.argv[2:4]) if len(sys.argv) > 3 else (0, n); b = min(b, n)
    p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", "30", "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-maxrate", "9M", "-bufsize", "16M", "-threads", "2", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", f"{D2}{sys.argv[1]}.mp4"], stdin=subprocess.PIPE)
    for i in range(a, b): p.stdin.write(frame(i).tobytes()); i % 150 or print(i, flush=True)
    p.stdin.close(); print("done", p.wait(), b - a)
