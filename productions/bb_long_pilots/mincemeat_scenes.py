"""Scenes of proof 3 (Operation Mincemeat). Each scene = f(c, t, d): draws second t of a shot of d seconds on canvas c.
The dead man is only ever a distant or covered silhouette: no face, no wounds."""
import json
from kit25 import *
D = "/tmp/claude-0/mincemeat/"; DARK, RIM, SKY = 0xFF060B11, 0xFFA9D4E2, 0xFF8FC4D6
sin, cos, pi = math.sin, math.cos, math.pi
# ---------------------------------------------------------------- props
def rr(x, y, w, h, r): return skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(x, y, w, h), r, r)
def briefcase(c, x, y, s=1., rot=0., lit=1., flap=0.):
    """Leather briefcase, centre top at (x, y), 200 x 145 units; flap 0 = closed, 1 = open."""
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); L = lambda u: mixc(0xFF120B06, u, lit)
    c.drawPath(smooth([(-34, 6), (-30, -20), (30, -20), (34, 6)], False), paint(L(0xFF3A2010), stroke=9))
    c.drawRRect(rr(-100, 0, 200, 145, 12), paint(shader=lin((-100, 0), (100, 145), [L(0xFFB46A2A), L(0xFF7A431A), L(0xFF3E200C)], [0, .45, 1])))
    c.drawRRect(rr(-94, 6, 188, 133, 9), paint(al(0xFFFFD9A0, .28 * lit), stroke=1.4))
    k = 1 - 2 * ease(flap); hgt = 78 * k
    if flap > 0: c.drawRect(skia.Rect(-92, -2, 92, 10), paint(L(0xFF1A0D05)))
    p = poly([(-100, 4), (100, 4), (96, 4 + hgt * .8), (60, 4 + hgt), (-60, 4 + hgt), (-96, 4 + hgt * .8)]); c.drawPath(p, paint(shader=lin((0, 0), (0, 4 + hgt), [L(0xFFC67A34), L(0xFF70390F)]))); c.drawPath(p, paint(al(0xFFFFE2B0, .4 * lit), stroke=1.5))
    if flap < .5:
        for sx in (-56, 56): c.drawRRect(rr(sx - 9, 0, 18, 100, 4), paint(L(0xFF4A260C))); c.drawRRect(rr(sx - 13, 66, 26, 20, 3), paint(L(0xFFE8B34A), stroke=4))
        c.drawRRect(rr(-17, 58, 34, 28, 4), paint(L(0xFFF0BE55))); c.drawCircle(0, 70, 4, paint(INK)); c.drawRect(skia.Rect(-1.6, 70, 1.6, 80), paint(INK))
    c.restore()
def chain(c, a, b, sag=40, n=14, w=7, col=0xFFD9C08A, lit=1.):
    """Chain of links hanging from a to b."""
    pts = [(lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n) + sag * 4 * (i / n) * (1 - i / n)) for i in range(n + 1)]
    for i in range(n):
        (x0, y0), (x1, y1) = pts[i], pts[i + 1]; L = math.hypot(x1 - x0, y1 - y0); c.save(); c.translate((x0 + x1) / 2, (y0 + y1) / 2); c.rotate(math.degrees(math.atan2(y1 - y0, x1 - x0)))
        hh = w * (1. if i % 2 else .42); R = rr(-L * .66, -hh, L * 1.32, hh * 2, hh); c.drawRRect(R, paint(0xFF140E06, stroke=w * .85)); c.drawRRect(R, paint(mixc(0xFF20180C, col, lit), stroke=w * .5)); c.restore()
def sheet(c, x, y, w, h, rot=0., lines=9, head=None, seed=0, shade_=0., typed=9e9):
    """Sheet of cream paper, centre (x, y), with typed lines (drawn as text blocks, not readable)."""
    c.save(); c.translate(x, y); c.rotate(rot); r = skia.Rect(-w / 2, -h / 2, w / 2, h / 2)
    c.save(); c.translate(8, 14); c.drawRect(r, paint(0x90000000, blur=16)); c.restore()
    c.drawRect(r, paint(shader=lin((-w / 2, -h / 2), (w / 2, h / 2), [0xFFF4EAD2, 0xFFDCCBA6]))); g = np.random.default_rng(seed); y0 = -h / 2 + h * .12; k = 0
    if head: text(c, head, 0, y0 + h * .03, "type", h * .052, 0xFF2A2017, "m"); y0 += h * .11
    for i in range(lines):
        x0 = -w * .4; end = w * .4 if i % 4 != 3 else w * (.05 + .2 * g.random()); yy = y0 + i * (h * .74 / max(1, lines))
        while x0 < end - w * .03:
            ww = w * (.03 + .09 * g.random()); ww = min(ww, end - x0); k += 1
            if k < typed: c.drawRRect(rr(x0, yy, ww, h * .017, 2), paint(0xC03A3026))
            x0 += ww + w * .018
    if shade_: c.drawRect(r, paint(al(0xFF000000, shade_)))
    c.restore()
def cone(c, x, y, x0, x1, y1, col=0xFFFFD08A, a=.5):
    p = poly([(x - 30, y), (x + 30, y), (x1, y1), (x0, y1)]); c.drawPath(p, paint(shader=lin((x, y), (x, y1), [al(col, a), al(col, 0)]), blur=26, blend=SCR))
def desk(c, t, warm=(960, 480), a=.85, r=900):
    """Dark wooden desk seen from above in a pool of lamp light."""
    c.clear(0xFF0B0705); g = np.random.default_rng(4)
    for i in range(9): c.drawRect(skia.Rect(-200, i * 150 - 60, W + 200, i * 150 + 87), paint(mixc(0xFF21130A, 0xFF2E1B0F, g.random())))
    for i in range(70):
        y = g.random() * 1300 - 60; x = g.random() * W; c.drawPath(smooth([(x, y), (x + 200, y + 5 * sin(i)), (x + 420, y - 4), (x + 700, y + 3)], False), paint(al(0xFF0A0502, .5), stroke=1 + 2 * g.random()))
    c.drawPaint(paint(shader=rad(warm, r, [al(0xFFFFC277, a * .62), al(0xFFC47A34, a * .22), al(0xFF000000, .0)], [0, .45, 1]), blend=SCR))
    c.drawPaint(paint(shader=rad(warm, r * 1.25, [0x00000000, 0x30000000, 0xD8000000], [.3, .6, 1])))
def hand(c, x, y, ang, s=1., col=0xFF16100C, rim=0xFFFFC98A, pinch=0., cuff=0xFFD8CDB4, length=900):
    """Hand from the side that comes in from outside the frame, thumb and first finger meeting near (x, y)."""
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(s, s); o = 10 + 22 * (1 - pinch)
    f1 = union(limb((0, -o * .3), (74, -40 - o * .5), 11, 16), limb((74, -40 - o * .5), (160, -22), 16, 25)); th = union(limb((0, o * .5), (62, 34 + o * .3), 12, 17), limb((62, 34 + o * .3), (150, 40), 17, 28))
    f2 = union(limb((52, -62), (120, -76), 13, 17), limb((120, -76), (190, -40), 17, 26)); f3 = union(limb((92, -96), (150, -98), 12, 16), limb((150, -98), (214, -50), 16, 24))
    palm = smooth([(120, -52), (190, -78), (262, -62), (300, -20), (296, 44), (240, 74), (160, 66), (118, 20)]); ar = poly([(270, -58), (length, -120), (length, 130), (270, 62)])
    body(c, f3, mixc(col, 0xFF000000, .35), rim, (-.2, -1), 7, 3, .5); body(c, f2, mixc(col, 0xFF000000, .2), rim, (-.2, -1), 7, 3, .7)
    body(c, union(f1, th, palm), col, rim, (-.2, -1), 9, 4, .95)
    body(c, poly([(300, -66), (350, -72), (350, 80), (300, 72)]), cuff, None); body(c, poly([(338, -88), (length, -140), (length, 150), (338, 98)]), 0xFF10141C, rim, (-.2, -1), 10, 5, .5); c.restore()
# ---------------------------------------------------------------- people
def person(c, x, y, s, t=0., look=0, cap="naval", hl=None, hr=None, rim=RIM, dirv=(1, -.7), coat=1., bow=0., wind=0., flipL=1, flipR=-1, base=DARK, back=False):
    """Standing cut-out figure seen from the front or back, feet at (x, y), 400 units tall. hl, hr = hand targets."""
    c.save(); c.translate(x, y); c.scale(s, s); sh = -318
    legs = [union(limb((sx * 22, -200), (sx * 25, -100), 27, 20), limb((sx * 25, -100), (sx * 27, -10), 19, 13), smooth([(sx * 12, -16), (sx * 40, -16), (sx * 50, 2), (sx * 10, 2)])) for sx in (-1, 1)]
    w1, w2 = wind * 14 * sin(t * 3.1), wind * (24 + 14 * sin(t * 2.3 + 1)); cy = -186 + 112 * coat
    tor = smooth([(-17, sh - 22), (-38, sh - 4), (-66, sh + 14), (-72, sh + 50), (-56, -228), (-60 + w1 * .4, cy), (0 + w1 * .5, cy + 6), (60 + w2, cy - 3), (56, -228), (72, sh + 50), (66, sh + 14), (38, sh - 4), (17, sh - 22)])
    aL = arm((-52, sh + 30), hl or (-70, -160 + 3 * sin(t * 1.3)), 80, 80, (23, 18, 13), flipL, 14)[0]; aR = arm((52, sh + 30), hr or (70, -160 + 3 * sin(t * 1.3 + 2)), 80, 80, (23, 18, 13), flipR, 14)[0]
    hx, hy = look * 5, sh - 40 + bow * 12; hd = union(limb((0, sh + 2), (hx * .5, hy + 18), 21, 17), smooth([(hx - 27, hy - 10), (hx - 20, hy - 30), (hx, hy - 37), (hx + 20, hy - 30), (hx + 27, hy - 10), (hx + 24 + 5 * look, hy + 14), (hx + 9 + 7 * look, hy + 33), (hx - 9 + 5 * look, hy + 33), (hx - 24 + 2 * look, hy + 14)]), skia.Path.Circle(hx - 27 + 8 * max(look, 0), hy + 2, 6), skia.Path.Circle(hx + 27 + 8 * min(look, 0), hy + 2, 6))
    if cap == "naval": hd = union(hd, smooth([(hx - 45, hy - 32), (hx - 20, hy - 53), (hx + 20, hy - 53), (hx + 45, hy - 32), (hx + 31, hy - 14), (hx - 31, hy - 14)]), smooth([(hx - 30, hy - 17), (hx + 30, hy - 17), (hx + 32 + 9 * look, hy - 7), (hx - 32 + 9 * look, hy - 7)]))
    if cap == "cap": hd = union(hd, smooth([(hx - 32, hy - 16), (hx - 24, hy - 42), (hx + 24, hy - 42), (hx + 32, hy - 16)]), smooth([(hx - 26 + 14 * look, hy - 18), (hx + 26 + 14 * look, hy - 18), (hx + 28 + 24 * look, hy - 8), (hx - 28 + 24 * look, hy - 8)]))
    if cap == "helmet": hd = union(hd, smooth([(hx - 41, hy - 4), (hx - 33, hy - 34), (hx, hy - 50), (hx + 33, hy - 34), (hx + 41, hy - 4), (hx, hy - 9)]))
    if cap == "none": hd = union(hd, smooth([(hx - 28, hy - 8), (hx - 26, hy - 34), (hx - 4, hy - 43), (hx + 24, hy - 35), (hx + 28, hy - 12), (hx + 10, hy - 22), (hx - 14, hy - 22)]))
    body(c, union(tor, aL, aR, hd, *legs), base, rim, dirv, 6, 2.6, .95); ink = mixc(base, rim, .17)
    for q in (aL, aR): c.save(); c.clipPath(tor, doAntiAlias=True); body(c, q, base, rim, dirv, 4, 2, .34); c.restore()
    if back:
        c.drawRRect(rr(-34, sh + 30, 68, 74, 10), paint(mixc(base, rim, .07))); c.drawRRect(rr(-34, sh + 30, 68, 74, 10), paint(ink, stroke=2)); c.drawRect(skia.Rect(-34, sh + 56, 34, sh + 60), paint(ink)); [c.drawLine(sx * 26, sh + 4, sx * 30, sh + 34, paint(ink, stroke=7)) for sx in (-1, 1)]; c.drawPath(union(limb((52, -190), (64, sh - 40), 7, 5), limb((64, sh - 40), (67, sh - 92), 3.4, 3)), paint(mixc(base, 0xFF000000, .4))); c.drawLine(61, sh - 30, 65, sh - 90, paint(al(rim, .5), stroke=1.6))
    else:
        c.drawPath(poly([(-18, sh - 8), (0, sh + 62), (18, sh - 8)], False), paint(ink, stroke=2.4)); c.drawPath(smooth([(0, sh + 62), (2, -230), (w1 * .4, cy)], False), paint(ink, stroke=2)); c.drawPath(poly([(-6, sh + 2), (6, sh + 2), (4, sh + 48), (-4, sh + 48)]), paint(ink))
    c.restore()
def floater(c, x, y, s, t, base=0xFF04090E, rim=RIM, case=True, lit=1., a=.95):
    """The major seen from below or the side: face down at the surface, coat open in the water, briefcase on its chain."""
    c.save(); c.translate(x, y); c.scale(s, s); c.rotate(2.2 * sin(t * .8)); q = lambda k, f=1.: sin(t * 1.1 * f + k); dv = (.1, -1)
    far = union(limb((60, 14), (72 + 8 * q(1), 98), 19, 15), limb((72 + 8 * q(1), 98), (54 + 14 * q(1.6), 178), 15, 11), skia.Path.Circle(53 + 14 * q(1.6), 188, 13)); legf = union(limb((292, 20), (378, 72 + 6 * q(2)), 25, 19), limb((378, 72 + 6 * q(2)), (468, 118 + 14 * q(2.6)), 18, 13), smooth([(462, 106 + 14 * q(2.6)), (520, 118 + 16 * q(2.6)), (522, 134 + 16 * q(2.6)), (460, 134 + 14 * q(2.6))]))
    body(c, union(far, legf), mixc(base, 0xFF1A3A46, .35), rim, dv, 5, 3, .35)
    if case: px, py = 176 + 26 * q(.4, .8), 300 + 5 * q(0); chain(c, (170, 40), (px, py - 18), -6, 15, 5.5, lit=lit); glow(c, (px, py + 60), 330, AMBER, .30 * lit); briefcase(c, px, py, 1.02, -5 * q(.4, .8), lit)
    coat = smooth([(38, -10), (120, -34), (230, -30), (330, -8), (420, 26 + 9 * q(3)), (452, 82 + 20 * q(3.4)), (386, 70 + 14 * q(3.9)), (342, 116 + 22 * q(4.4)), (280, 74 + 10 * q(5)), (222, 122 + 18 * q(5.6)), (170, 64), (96, 52), (44, 30)])
    leg = union(limb((300, 12), (398, 40 + 5 * q(1.2)), 27, 20), limb((398, 40 + 5 * q(1.2)), (500, 78 + 12 * q(1.8)), 19, 13), smooth([(492, 64 + 12 * q(1.8)), (556, 70 + 15 * q(1.8)), (560, 88 + 15 * q(1.8)), (492, 94 + 12 * q(1.8))]))
    near = union(limb((66, 16), (26 + 9 * q(0), 100), 22, 17), limb((26 + 9 * q(0), 100), (-6 + 16 * q(.7), 184), 17, 12), smooth([(-18 + 16 * q(.7), 180), (4 + 16 * q(.7), 180), (6 + 18 * q(.7), 214), (-10 + 20 * q(.7), 226), (-22 + 18 * q(.7), 206)]))
    head = union(limb((50, 6), (10, 20), 19, 18), smooth([(18, -14), (-12, -22), (-40, -4), (-46, 26), (-24, 46), (6, 42), (20, 20)]))
    body(c, union(leg, coat, head), base, rim, dv, 8, 4, a); body(c, near, base, rim, (-.5, -1), 5, 3, a * .42); c.save(); c.clipPath(coat, doAntiAlias=True); c.drawPath(smooth([(164, -40), (174, 10), (170, 70)], False), paint(0xFF2A1E12, stroke=17)); c.drawPath(smooth([(164, -40), (174, 10), (170, 70)], False), paint(al(rim, .22), stroke=2)); c.restore(); c.drawPath(smooth([(-44, 0), (-30, -20), (4, -20), (24, -6), (8, 8), (-16, 4), (-30, 18)]), paint(0xFF020507)); c.restore()
def sub_side(c, x, y, s, base=0xFF040A10, rim=None, dirv=(0, -1), a=.7, deck=True):
    """S-class style submarine from the side, bow to the left, 1000 units long; y = deck line."""
    c.save(); c.translate(x, y); c.scale(s, s)
    hull = smooth([(-520, 4), (-440, -10), (-200, -8), (120, -6), (330, 2), (470, 20), (512, 30), (460, 44), (300, 74), (0, 88), (-300, 78), (-450, 48), (-510, 24)])
    tower = smooth([(-92, -4), (-84, -62), (-60, -76), (58, -76), (74, -56), (112, -44), (118, -4)]); p = union(hull, tower, poly([(-14, -70), (-14, -150), (-6, -150), (-6, -70)]), poly([(22, -70), (22, -122), (28, -122), (28, -70)]), poly([(470, 18), (506, -20), (516, -18), (508, 28)]))
    if deck: p = union(p, poly([(-232, -8), (-232, -30), (-196, -30), (-196, -8)]), limb((-214, -26), (-300, -38), 5, 3))
    body(c, p, base, rim, dirv, 7, 4, a)
    if rim: 
        c.drawPath(smooth([(-515, 4), (-460, -52), (-88, -74)], False), paint(al(rim, .25), stroke=1.6)); 
        for i in range(-18, 19): c.drawCircle(i * 24, 16 - (i / 20) ** 2 * 4, 2.2, paint(al(rim, .18)))
    c.restore()
def bubbles(c, t, x, y, n=26, seed=2, a=.5, h=700):
    for q in np.random.default_rng(seed).random((n, 4)):
        k = (t * (.10 + .16 * q[0]) + q[1]) % 1; r = 2 + 7 * q[2] * (.5 + k); X = x + 60 * (q[3] - .5) + 18 * sin(t * 3 + q[1] * 20) * k; Y = y - h * k
        c.drawCircle(X, Y, r, paint(al(0xFFCDEBF2, a * (1 - k) * .8), stroke=1.6)); c.drawCircle(X - r * .3, Y - r * .3, r * .25, paint(al(0xFFFFFFFF, a * (1 - k))))
# ---------------------------------------------------------------- 1 the sea
def s_under(c, t, d):
    under(c, t + 3, lx=1080, top=40); z = 1 + .07 * ease(t / d); c.save(); cam(c, 960, 520, z, .5 * sin(t * .5)); dust(c, t, 80, 0xFFBFE6EE, .5, (-14, 6), (1, 3.4), 4)
    floater(c, 640 - 14 * t, 262 + 10 * sin(t * 1.2), 1.62, t); bubbles(c, t, 1010, 760, 16, 5, .4, 460); c.restore(); dust(c, t, 14, 0xFFD8F2F6, .28, (-46, 10), (7, 16), 9)
def s_under2(c, t, d):
    under(c, t + 9, lx=760, top=-30, lite=(.5, .8, .9)); k = t / d; c.save(); cam(c, 960, 540 + 24 * k, 1.0 + .03 * k)
    c.save(); X = lerp(1750, 1010, out(k * .8) * .55 + k * .45); body_a = .75
    c.saveLayerAlpha(None, 235); sub_side(c, X, 770, 1.62, 0xFF050E15, 0xFF8FD0E2, (0, -1), .95); c.restore(); c.restore()
    floater(c, 700 - 10 * t, 190 + 8 * sin(t * 1.2), .72, t + 2); dust(c, t, 70, 0xFFBFE6EE, .45, (18, 5), (1, 3), 14); c.restore(); bubbles(c, t, X + 760, 780, 24, 8, .4, 500)
def coast(c, y, seed, h, col, x0=0, amp=1.):
    g = np.random.default_rng(seed); pts = [(-40, y + 6)]
    for i in range(0, 41): x = i * 50 - 20; k = cl((x - x0) / 700) if x0 >= 0 else cl((-x0 - x) / 700); pts.append((x, y - h * ease(k) * (.55 + .45 * g.random()) * amp))
    c.drawPath(smooth(pts + [(W + 40, y + 6)]), paint(col))
DAWN = dict(sky0=(.05, .09, .15), sky1=(.34, .27, .22), lite=(1., .62, .30), deep=(.015, .045, .065))
def rowboat(c, x, y, s, t, act="row", rim=0xFFFFC27A, reach=0.):
    """Rowing boat with the fisherman; the boat rocks, oars and arms follow the stroke."""
    c.save(); c.translate(x, y + 5 * sin(t * 1.7)); c.scale(s, s); c.rotate(1.6 * sin(t * 1.4)); ph = t * 2.3; dv = (.5, -1)
    if act == "row":
        k = sin(ph); lean = 10 * k; hip = (28, -36); shd = (28 - 16 - lean * 2.3, -132 + abs(lean) * .5); hnd = (-40 - 30 * k, -92 + 9 * cos(ph))
        oar = (-64 + 0, -52); bl = (oar[0] - (hnd[0] - oar[0]) * 3.6 - 60, oar[1] - (hnd[1] - oar[1]) * 2.6 + 26)
        c.drawPath(poly([hnd, bl], False), paint(0xFF0A0806, stroke=7)); body(c, smooth([(bl[0] - 16, bl[1] - 8), (bl[0] + 14, bl[1] - 10), (bl[0] + 4, bl[1] + 40), (bl[0] - 22, bl[1] + 38)]), 0xFF0A0806, rim, dv, 4, 2, .7)
        body(c, union(limb(hip, (-26, -56), 19, 15), limb((-26, -56), (-52, -20), 14, 10)), DARK, rim, dv, 5, 2.5, .6); body(c, union(limb(hip, shd, 25, 25), limb(shd, (shd[0] - 8, shd[1] - 26), 13, 11), smooth([(shd[0] - 30, shd[1] - 44), (shd[0] - 10, shd[1] - 66), (shd[0] + 14, shd[1] - 46), (shd[0] + 6, shd[1] - 22), (shd[0] - 18, shd[1] - 20)])), DARK, rim, dv, 6, 3)
        hx, hy = shd[0] - 8, shd[1] - 52; body(c, union(smooth([(hx - 26, hy - 2), (hx - 12, hy - 20), (hx + 14, hy - 18), (hx + 24, hy)]), smooth([(hx - 44, hy + 2), (hx - 20, hy - 6), (hx - 16, hy + 6)])), DARK, rim, dv, 4, 2); body(c, arm(shd, hnd, 56, 56, (15, 12, 9), -1, 11)[0], DARK, rim, dv, 5, 2.5)
    else:
        A, B = (70 - 40 * reach, -330 + 20 * reach), (-190 - 90 * reach, 20 + 40 * reach); A = (lerp(40, 30, reach), lerp(-330, -250, reach)); hk = lambda u: (lerp(A[0], B[0], u * .55) , lerp(A[1], B[1], u * .55)); q = lambda p: (6 + p[0] * .56, -26 + p[1] * .56); c.drawPath(poly([q(A), q(B)], False), paint(0xFF0A0806, stroke=6)); c.drawPath(poly([q(A), q(B)], False), paint(al(rim, .5), stroke=1.5)); e = q(B); c.drawPath(smooth([e, (e[0] - 16, e[1] + 2), (e[0] - 20, e[1] - 14)], False), paint(0xFF0A0806, stroke=5))
        person(c, 6, -26, .56, t, look=-1, cap="cap", hl=hk(.62), hr=hk(.30), rim=rim, dirv=dv, coat=.2, flipL=-1)
    body(c, smooth([(-196, -58), (-120, -36), (0, -30), (120, -36), (182, -54), (160, 8), (100, 26), (-110, 26), (-166, 6)]), 0xFF0B0A0A, rim, dv, 7, 3.5); c.drawPath(smooth([(-184, -40), (-60, -14), (90, -14), (174, -38)], False), paint(al(rim, .3), stroke=2.5)); c.restore()
def gulls(c, t, n=5, x=1300, y=230):
    for i in range(n):
        X, Y = x + i * 74 - 34 * t + 20 * sin(i * 3), y + 40 * sin(i * 2.2) - 5 * t; f = 14 * sin(t * 7 + i * 1.7); c.drawPath(smooth([(X - 26, Y - f), (X - 9, Y - 6), (X, Y), (X + 9, Y - 6), (X + 26, Y - f)], False), paint(0xFF0D151B, stroke=3.4))
def s_boat(c, t, d):
    sea(c, t + 5, 520, (1330, 455), **DAWN, chop=1., cam=20 * t); coast(c, 524, 3, 120, 0xFF1A2228, x0=-900); fog(c, t, (.8, .55, .36), .35, (380, 620), 26); gulls(c, t)
    c.save(); cam(c, 960 + 10 * t, 560, 1.03 + .05 * t / d); X = 1330 - 74 * t; c.drawOval(skia.Rect(X - 210, 716, X + 200, 760), paint(0xB0020507, blur=16)); rowboat(c, X, 716, 1.05, t); c.restore(); title(c, "SPAIN, 1943", 120, 250, t - .15, 170)
def surface_body(c, x, y, s, t, rim):
    """Only the back and the coat above the water, no face; the case floats next to it."""
    b = 6 * sin(t * 1.6); c.save(); c.translate(x, y + b); c.scale(s, s); c.rotate(1.5 * sin(t * 1.3))
    p = union(smooth([(-150, 28), (-140, -8), (-104, -42), (-40, -60), (40, -44), (120, -28), (200, -22), (262, 0), (280, 28)]), smooth([(-214, 28), (-218, 2), (-196, -16), (-168, -14), (-150, 6), (-146, 28)]), smooth([(318, 28), (322, 8), (346, 0), (366, 12), (368, 28)])); body(c, p, 0xFF070B0E, rim, (.4, -1), 8, 3.5, .95)
    c.drawPath(smooth([(-152, 10), (-118, -26), (-96, -46)], False), paint(al(rim, .35), stroke=4)); c.drawPath(smooth([(58, -42), (72, -10), (66, 26)], False), paint(0xFF241A10, stroke=15)); c.drawPath(smooth([(58, -42), (72, -10), (66, 26)], False), paint(al(rim, .3), stroke=2)); c.drawPath(smooth([(-90, -44), (-40, -14), (30, -16)], False), paint(al(rim, .16), stroke=3)); c.drawPath(smooth([(100, -24), (150, -4), (230, -4)], False), paint(al(rim, .16), stroke=3)); c.restore()
def lap(c, x, y, w, t, col, n=5, a=.6):
    for i in range(n):
        yy = y + i * 13; ww = w * (1 + .10 * i); pts = [(x - ww + 2 * ww * j / 12, yy + 5 * sin(j * 1.3 + t * 3 + i * 1.9)) for j in range(13)]; c.drawPath(smooth(pts, False), paint(al(col, a * (1 - i / n) * (.7 + .3 * sin(t * 2 + i))), stroke=3.4 - .4 * i, blur=.8))
def s_find(c, t, d):
    sea(c, t + 30, 400, (1230, 320), **DAWN, chop=1.1); coast(c, 404, 8, 90, 0xFF1A2228, x0=-1100); fog(c, t, (.8, .55, .36), .3, (270, 520), 22); k = t / d; c.save(); cam(c, 960 - 30 * k, 560, 1.04 + .08 * ease(k)); X = lerp(1390, 1190, out(k * 1.3))
    c.drawOval(skia.Rect(X - 330, 640, X + 330, 700), paint(0xB0020507, blur=18)); rowboat(c, X, 640, 1.62, t, "stand", reach=ease((t - .35) / .7)); lap(c, X, 676, 300, t, 0xFFFFC98A, 4, .5)
    c.drawOval(skia.Rect(250, 800, 1010, 900), paint(0xC0010305, blur=22)); surface_body(c, 610, 838, 1.2, t, 0xFFFFC27A); briefcase(c, 1000, 812 + 6 * sin(t * 2), .66, 9 + 5 * sin(t * 1.6), .8); chain(c, (700, 846), (958, 834), 20, 14, 5); lap(c, 630, 868, 390, t, 0xFFFFC98A, 4, .5); c.restore()
def s_case(c, t, d):
    sea(c, t + 60, 170, (1500, 60), sky0=(.05, .09, .15), sky1=(.3, .24, .2), lite=(1., .62, .30), deep=(.012, .045, .066), chop=1.25); k = ease(t / d); c.save(); cam(c, 960 + 60 * k, 560 - 10 * k, 1. + .12 * k); b = 11 * sin(t * 1.9)
    c.drawOval(skia.Rect(800, 760, 1560, 900), paint(0xD0010406, blur=30)); briefcase(c, 1180, 430 + b, 2.75, 5 + 3 * sin(t * 1.5)); glow(c, (1180, 610), 620, AMBER, .2)
    B = smooth([(-80, 450 + b), (120, 470 + b), (330, 470 + b), (540, 540 + b), (720, 640 + b * .6), (850, 770), (820, 860), (-80, 870)]); body(c, B, 0xFF0B1013, 0xFFFFC27A, (.3, -1), 15, 7, .9); c.save(); c.clipPath(B, doAntiAlias=True)
    [c.drawPath(smooth(q, False), paint(0x2CFFC27A, stroke=5)) for q in ([(500, 560 + b), (590, 660 + b), (620, 800)], [(600, 610 + b), (690, 700 + b), (730, 820)], [(150, 500 + b), (180, 640 + b), (150, 790)])]
    c.drawPath(smooth([(362, 440 + b), (388, 620 + b), (366, 880)], False), paint(0xFF2A1C0E, stroke=62)); c.drawPath(smooth([(331, 440 + b), (357, 620 + b), (335, 880)], False), paint(0x55FFC27A, stroke=3)); c.drawPath(smooth([(393, 440 + b), (419, 620 + b), (397, 880)], False), paint(0x55FFC27A, stroke=3)); c.drawRect(skia.Rect(-100, 740, 900, 900), paint(shader=lin((0, 740), (0, 850), [0, 0xE0020609]))); c.restore(); c.drawRRect(rr(346, 566 + b, 84, 84, 10), paint(0xFFE8B34A, stroke=9))
    chain(c, (428, 610 + b), (1096, 424 + b), 90 + 26 * sin(t * 2.2), 15, 17); lap(c, 1190, 812, 420, t, 0xFFFFC98A, 7, .8); lap(c, 250, 800, 360, t + 2, 0xFFFFC98A, 6, .7)
    for i in range(10): q = (t * .9 + i * .37) % 1; c.drawCircle(560 + i * 62 + 14 * q, 700 + 120 * q * q, 4 * (1 - q) + 1.5, paint(al(0xFFFFE0B8, .8 * (1 - q))))
    c.restore()
def s_open(c, t, d):
    desk(c, t, (960, 560), .7, 1000); o = ease((t - .15) / .7); k = t / d; c.save(); cam(c, 960, 560 - 40 * ease(k), 1.02 + .08 * k); glow(c, (960, 520), 200 + 620 * o, AMBER, .75 * o)
    ps = [(-330, -10, 3), (330, 14, 5), (0, -3, 7)]
    for i, (dx, r, s) in enumerate(ps):
        g = out((t - .45 - i * .22) / 1.1)
        if g > 0: sz = lerp(.5, 1.0 if i < 2 else 1.25, g); sheet(c, 960 + dx * 1.5 * g, lerp(560, 330 if i < 2 else 400, g) + 6 * sin(t * 2 + i), 330 * sz, 440 * sz, r * g + 2 * sin(t * 1.3 + i), 9, "MOST SECRET" if i == 2 else None, s, .12 if i < 2 else 0)
    briefcase(c, 960, 620, 3.1, 0, 1, o); dust(c, t, 40, 0xFFFFD79A, .7, (6, -60), (1.4, 4), 6, (520, 80, 1400, 700)); c.restore()
# ---------------------------------------------------------------- 2 the man who never was
def card(c, t, gone):
    """Identity card, 1000 x 620, centre 0, 0; gone 0..1 dissolves the holder."""
    c.save(); c.translate(14, 26); c.drawRRect(rr(-500, -310, 1000, 620, 18), paint(0xA0000000, blur=26)); c.restore(); c.drawRRect(rr(-500, -310, 1000, 620, 18), paint(shader=lin((-500, -310), (500, 310), [0xFFEADFC2, 0xFFC9B88F]))); c.drawRRect(rr(-478, -288, 956, 576, 10), paint(0xFF5B4A30, stroke=3))
    text(c, "IDENTITY CARD", 90, -214, "big", 76, 0xFF3A2C1A, "m", 6); c.drawRect(skia.Rect(-300 + 160, -186, 440, -183), paint(0xFF5B4A30)); c.save(); c.clipRect(skia.Rect(-440, -180, -170, 190)); c.drawRect(skia.Rect(-440, -180, -170, 190), paint(shader=lin((-440, -180), (-170, 190), [0xFF8C8068, 0xFF5E5544])))
    c.saveLayerAlpha(None, int(255 * (1 - gone))); c.save(); c.translate(-305, 560); c.scale(1.75, 1.75); person(c, 0, 0, 1, t, cap="naval", rim=0xFFFFF0D0, dirv=(-1, -.6), base=0xFF1B1A18); c.restore(); c.restore(); c.restore(); c.drawRect(skia.Rect(-440, -180, -170, 190), paint(0xFF3A2C1A, stroke=4))
    for i, (a, b) in enumerate((("RANK", "MAJOR"), ("NAME", "WILLIAM MARTIN"), ("SERVICE", "ROYAL MARINES"))):
        y = -110 + i * 118; text(c, a, -120, y, "SemiBold", 24, 0xFF7A6644, track=4); c.drawRect(skia.Rect(-120, y + 66, 440, y + 68), paint(0x905B4A30))
        for j, ch in enumerate(b): 
            g = cl(gone * 2.2 - (j * 37 % 11) / 9); text(c, ch, -120 + j * 37 * 1.0, y + 54 - 40 * g, "type", 56, 0xFF231A10, a=1 - g)
def flakes(c, g, seed, box, col, n=170):
    if g <= 0: return
    for q in np.random.default_rng(seed).random((n, 5)):
        k = cl(g * 1.5 - q[0] * .5); 
        if 0 < k < 1: X = lerp(box[0], box[2], q[1]) + 420 * k * k * (.4 + q[2]); Y = lerp(box[1], box[3], q[3]) - 330 * k * (.2 + q[4]); c.save(); c.translate(X, Y); c.rotate(400 * k * q[2]); z = 11 * q[4] + 4; c.drawRect(skia.Rect(-z, -z * .5, z, z * .5), paint(al(col, 1 - k))); c.restore()
def s_card(c, t, d):
    desk(c, t, (980, 500), .8, 980); k = out(t / .55); c.save(); cam(c, 960, 540, 1.0 + .05 * t / d); c.translate(960 + 60 * (1 - k), 540 + 760 * (1 - k)); c.rotate(-4 + 16 * (1 - k)); card(c, t, 0); q = (t - .5) / .9
    if 0 < q < 1: c.clipRRect(rr(-500, -310, 1000, 620, 18)); c.drawPath(poly([(-900 + 1800 * q, -320), (-740 + 1800 * q, -320), (-900 + 1800 * q, 320), (-1060 + 1800 * q, 320)]), paint(0x70FFF4D8, blur=20))
    c.restore()
def s_never(c, t, d):
    desk(c, t, (980, 500), .8 - .3 * ease(t / d), 980); g = ease((t - 1.15) / 1.5); c.save(); cam(c, 960, 540, 1.10 + .10 * ease(t / d), -.8 * ease(t / d)); c.translate(960, 540); c.rotate(-4); card(c, t, g); flakes(c, g, 3, (-430, -170, -180, 180), 0xFF2A2620, 200); flakes(c, g, 5, (-120, -90, 430, 190), 0xFF2A2014, 150); c.restore()
    if t > 1.75: title(c, "NEVER EXISTED", 960, 930, t - 1.75, 210, AMBER, "m")
def s_office(c, t, d):
    c.clear(0xFF070B10); k = t / d; c.save(); cam(c, 940 + 40 * k, 540, 1.04 + .05 * k); c.drawRect(skia.Rect(1080, 90, 1640, 640), paint(shader=lin((1080, 90), (1640, 640), [0xFF1E3A48, 0xFF0D1B25])))
    for i in (0, 1): a = -90 + 24 * sin(t * .8 + i * 2) + (i * 18 - 9); c.save(); c.clipRect(skia.Rect(1080, 90, 1640, 640)); c.translate(1300 + i * 130, 760); c.rotate(a + 90); c.drawPath(poly([(-6, 0), (6, 0), (52, -900), (-52, -900)]), paint(0x55BFE6F2, blur=9, blend=SCR)); c.restore()
    c.drawPath(poly([(1080, 640), (1080, 560), (1150, 560), (1150, 520), (1210, 520), (1210, 575), (1300, 575), (1330, 500), (1360, 575), (1480, 575), (1480, 540), (1560, 540), (1560, 590), (1640, 590), (1640, 640)]), paint(0xFF081017)); 
    for x in (1080, 1360, 1640): c.drawRect(skia.Rect(x - 8, 80, x + 8, 650), paint(0xFF05080B))
    for y in (80, 360, 640): c.drawRect(skia.Rect(1070, y - 8, 1650, y + 8), paint(0xFF05080B))
    cone(c, 760, 380, 330, 1230, 900, 0xFFFFC277, .75); glow(c, (760, 420), 520, 0xFFFFB45A, .5); fog(c, t, (.75, .6, .45), .35, (120, 700), 24)
    person(c, 1330, 1010, 1.72, t, look=-1, cap="none", hl=(-96 + 8 * sin(t * 2.4), -262 + 14 * sin(t * 2.4)), rim=0xFFFFBE70, dirv=(-1, -.4), coat=.25, flipL=-1)
    c.save(); c.translate(1330 + 1.72 * (-96 + 8 * sin(t * 2.4)) - 14, 1010 + 1.72 * (-262 + 14 * sin(t * 2.4)) - 26); c.rotate(-14 + 4 * sin(t * 2.4)); c.drawRRect(rr(-58, -38, 104, 68, 5), paint(0xFFE6D6AE)); c.drawRect(skia.Rect(-50, -30, -20, 12), paint(0xFF5A4A34)); [c.drawRect(skia.Rect(-10, -26 + i * 14, 36 - i * 8, -20 + i * 14), paint(0xFF6A5A42)) for i in range(3)]; c.drawPath(smooth([(26, 2), (52, -6), (62, 24), (40, 42), (22, 28)]), paint(0xFF120D0A)); c.restore()
    # the typist, seated, seen from the side
    b = 3 * sin(t * 1.5); sh = (470, 560 + b); body(c, smooth([(380, 960), (392, 720), (420, 560 + b), (480, 526 + b), (530, 580 + b), (540, 740), (560, 960)]), DARK, 0xFFFFBE70, (1, -.6), 11, 5); hx, hy = 512, 452 + b
    body(c, union(limb((484, 540 + b), (500, 490 + b), 24, 21), smooth([(hx - 52, hy - 16), (hx - 20, hy - 58), (hx + 30, hy - 48), (hx + 44, hy - 8), (hx + 58, hy + 10), (hx + 44, hy + 22), (hx + 36, hy + 48), (hx - 10, hy + 50), (hx - 44, hy + 26)])), DARK, 0xFFFFBE70, (1, -.6), 9, 4)
    c.drawPath(smooth([(hx - 54, hy - 14), (hx - 24, hy - 62), (hx + 32, hy - 54), (hx + 44, hy - 26), (hx + 6, hy - 24), (hx - 8, hy + 4), (hx - 28, hy + 30), (hx - 48, hy + 20)]), paint(0xFF050404)); c.drawRect(skia.Rect(250, 838, 1240, 862), paint(0xFF2A190D)); c.drawRect(skia.Rect(250, 838, 1240, 842), paint(0xFFB97A3C)); c.drawRect(skia.Rect(270, 862, 1220, 1100), paint(0xFF0B0705)); pp = (t * 1.3) % 1
    c.save(); c.clipRect(skia.Rect(640, 300, 900, 762)); sheet(c, 768, 700 - 26 * (t * 1.1), 170, 230, 0, 9, None, 3); c.restore()
    body(c, union(smooth([(650, 838), (662, 768), (700, 742), (840, 742), (876, 768), (886, 838)]), limb((672, 748), (866, 748), 13, 13), limb((656, 826), (700, 800), 12, 10)), 0xFF0C0F12, 0xFFFFC98A, (.2, -1), 7, 3); [c.drawCircle(664 + j * 15 + r * 6, 800 + r * 13, 4.6, paint(0xFFBDA67C)) for r in range(2) for j in range(5)]; 
    for i in (0, 1): f = abs(sin(t * 12 + i * 1.6)); body(c, arm((sh[0] + 14, sh[1] + 40), (642 + i * 46, 794 - 22 * f), 160, 150, (31, 24, 16), -1, 19)[0], mixc(DARK, 0xFF000000, .3 * (1 - i)), 0xFFFFBE70, (.4, -1), 8, 4, .9 if i else .5)
    c.drawPath(union(limb((960, 838), (960, 470), 7, 7), limb((960, 470), (800, 400), 7, 7), smooth([(900, 838), (1020, 838), (1000, 820), (920, 820)])), paint(0xFF120D09)); c.drawPath(poly([(700, 420), (820, 420), (790, 350), (740, 350)]), paint(0xFF2C6A55)); c.drawOval(skia.Rect(700, 410, 820, 432), paint(0xFFFFE9B8)); c.restore()
# ---------------------------------------------------------------- 3 the map
_M = {}
def mapim():
    if not _M: _M["im"] = skia.Image.open(D + "map.png").withDefaultMipmaps(); _M.update(json.load(open(D + "map.json")))
    return _M["im"]
class Map3:
    """Relief map lying on a table, seen by a tilted camera: at = (lon, lat), w = width in degrees, tilt in degrees."""
    def __init__(s, at, w, tilt=48, rot=0., dx=0, dy=0): mapim(); s.s = W / (w * _M["k"]); s.c = s.px(*at); s.ti = math.radians(tilt); s.ro = math.radians(rot); s.D = 1700.; s.dx, s.dy = dx, dy
    def px(s, lon, lat): return (lon - _M["lon0"]) * _M["k"], (_M["top"] - math.degrees(math.log(math.tan(pi / 4 + math.radians(lat) / 2)))) * _M["k"]
    def mat(s):
        a, b = cos(s.ro) * s.s, sin(s.ro) * s.s; ct, st = cos(s.ti), sin(s.ti); D_ = s.D; cx, cy = s.c; X = [a, -b, -a * cx + b * cy]; Y = [b, a, -b * cx - a * cy]; w = [-Y[0] * st, -Y[1] * st, D_ - Y[2] * st]; ox, oy = W / 2 + s.dx, H / 2 + s.dy
        r = [D_ * X[i] + ox * w[i] for i in range(3)] + [D_ * ct * Y[i] + oy * w[i] for i in range(3)] + w; return skia.Matrix.MakeAll(*[q / D_ for q in r])
    def p(s, lon, lat, h=0.):
        x, y = s.px(lon, lat); x -= s.c[0]; y -= s.c[1]; X = (x * cos(s.ro) - y * sin(s.ro)) * s.s; Y = (x * sin(s.ro) + y * cos(s.ro)) * s.s; w = (s.D - Y * sin(s.ti) - h * cos(s.ti)) / s.D
        return W / 2 + s.dx + X / w, H / 2 + s.dy + (Y * cos(s.ti) - h * sin(s.ti)) / w, 1 / w
    def draw(s, c, t, lamp=None):
        c.clear(0xFF030609); c.save(); c.concat(s.mat()); c.drawImage(mapim(), 0, 0, skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear)); c.restore(); q = lamp or (960, 560)
        c.drawPaint(paint(shader=rad(q, 1150, [0x38FFE2B0, 0x10FFC890, 0x00000000], [0, .5, 1]), blend=SCR)); c.drawPaint(paint(shader=rad(q, 1250, [0, 0x20000000, 0xD0000000], [.25, .6, 1])))
    def label(s, c, lon, lat, tx, t, size=80, col=CREAM, a=1., dy=0):
        x, y, z = s.p(lon, lat); k = out(t / .35); 
        if k > 0: f = size * z; w = tw(tx, "big", f, 6 * z); c.drawRect(skia.Rect(x - w / 2 - 20, y + dy - f * .8, x + w / 2 + 20, y + dy + 10), paint(al(0xFF000000, .55 * k * a), blur=22)); text(c, tx, x, y + dy + 20 * (1 - k), "big", f, col, "m", 6 * z, k * a)
    def arrow(s, c, a, b, k, col=AMBER, wid=26, arch=110, alpha=1., bend=0.):
        """Ribbon arrow that flies in an arc over the map, with a shadow on the ground; k = how much is drawn."""
        if k <= 0.02: return
        n = 34; m = max(2, int(n * k)); pt = lambda u, h: s.p(lerp(a[0], b[0], u) - bend * (b[1] - a[1]) * 4 * u * (1 - u), lerp(a[1], b[1], u) + bend * (b[0] - a[0]) * 4 * u * (1 - u), h)
        def rib(hh, w0):
            q = [pt(i / n * (k * n / m), hh * 4 * (i / n * (k * n / m)) * (1 - i / n * (k * n / m))) for i in range(m + 1)]; L, R = [], []
            for i, (x, y, z) in enumerate(q):
                x1, y1, _ = q[min(i + 1, m)]; x0, y0, _ = q[max(i - 1, 0)]; g = math.hypot(x1 - x0, y1 - y0) or 1; nx, ny = -(y1 - y0) / g, (x1 - x0) / g; ww = w0 * z * (.35 + .65 * i / m); L.append((x + nx * ww, y + ny * ww)); R.append((x - nx * ww, y - ny * ww))
            x, y, z = q[-1]; x0, y0, _ = q[-2] if m > 1 else q[0]; g = math.hypot(x - x0, y - y0) or 1; ux, uy = (x - x0) / g, (y - y0) / g; hw = w0 * z * 2.3
            return poly(L + [(x - uy * hw, y + ux * hw), (x + ux * hw * 1.6, y + uy * hw * 1.6), (x + uy * hw, y - ux * hw)] + R[::-1])
        c.drawPath(rib(0, wid), paint(al(0xFF000000, .55 * alpha), blur=12)); p = rib(arch, wid); r = p.getBounds(); c.drawPath(p, paint(al(col, .35 * alpha), blur=18)); c.drawPath(p, paint(shader=lin((r.left(), r.top()), (r.right(), r.bottom()), [al(mixc(col, 0xFFFFFFFF, .3), alpha), al(mixc(col, 0xFF000000, .25), alpha)])))
def tank(c, x, y, s, t=0., face=1, col=0xFF0B0F12, rim=0xFFCFE3E8, move=1., a=.9):
    """Panzer from the side, 200 units long, bottom of the tracks at (x, y); wheels turn when it moves."""
    c.save(); c.translate(x, y - 2.0 * s * abs(sin(t * 9)) * move); c.scale(s * face, s); dv = (-.3 * face, -1)
    body(c, smooth([(-100, -26), (-90, -42), (80, -44), (102, -30), (92, -6), (74, 0), (-74, 0), (-94, -8)]), mixc(col, 0xFF000000, .3), rim, dv, 5, 2.5, a * .6)
    for i in range(6): X = -66 + i * 27; c.drawCircle(X, -15, 12, paint(mixc(col, rim, .16))); c.drawCircle(X, -15, 12, paint(al(rim, .25), stroke=1.6)); an = t * 7 * move; c.drawLine(X - 9 * cos(an), -15 - 9 * sin(an), X + 9 * cos(an), -15 + 9 * sin(an), paint(al(rim, .35), stroke=2))
    body(c, union(poly([(-98, -40), (-92, -62), (66, -64), (100, -44), (100, -38)]), poly([(-48, -60), (-40, -96), (34, -98), (52, -76), (50, -60)]), poly([(48, -88), (150, -90), (150, -82), (48, -76)]), poly([(-22, -96), (-22, -108), (10, -108), (10, -96)])), col, rim, dv, 5, 2.5, a)
    c.restore()
def pin(c, x, y, s, t, k):
    k = back(k); 
    if k > 0: c.drawOval(skia.Rect(x - 80 * s, y - 14 * s, x + 80 * s, y + 14 * s), paint(al(0xFF000000, .6 * cl(k)), blur=8)); tank(c, x, y - (1 - min(k, 1)) * 160 * s, s * cl(k, .2, 1.1), t, 1, 0xFF0A0D10, 0xFFE2EEF0, 0)
def ships(c, m, t, k, a=(10.4, 36.0), b=(13.6, 36.75), n=5):
    for i in range(n):
        u = cl(k * 1.15 - i * .05); x, y, z = m.p(lerp(a[0], b[0] + .3 * i, u) + .28 * i, lerp(a[1], b[1], u) - .34 * (i % 3)); s = .5 * z; c.save(); c.translate(x, y + 2 * sin(t * 3 + i)); c.scale(s, s); c.drawPath(smooth([(-130, 8), (-60, 14), (80, 14), (170, 30)], False), paint(0x66FFE0B0, stroke=5, blur=2)); body(c, poly([(-80, -14), (92, -20), (74, 10), (-66, 10)]), 0xFF0C1013, 0xFFFFD9A0, (0, -1), 6, 3); body(c, poly([(-30, -14), (-30, -46), (10, -46), (10, -34), (34, -34), (34, -14)]), 0xFF0C1013, 0xFFFFD9A0, (0, -1), 6, 3); c.restore()
def s_map1(c, t, d):
    k = ease(t / d); m = Map3((lerp(9, 12.8, k), lerp(40, 37.2, k)), lerp(38, 19, k), lerp(34, 50, k), -3 * k); m.draw(c, t); g = seg(t, .9, 2.3); m.arrow(c, (9.9, 35.6), (13.6, 37.0), ease(g), arch=60, wid=30); m.arrow(c, (15.2, 34.4), (14.9, 36.6), ease(g - .15), arch=50, wid=26); ships(c, m, t, g * .6)
    glow(c, m.p(14.1, 37.5)[:2], 240, AMBER, .5 * ease(seg(t, .8, 1.6))); m.label(c, 13.9, 38.9, "SICILY", t - 1.0, 120, AMBER); m.label(c, 9.4, 34.2, "ALLIES", t - .5, 74)
def s_map2(c, t, d):
    k = ease(t / d); m = Map3((lerp(12.8, 13.6, k), lerp(37.2, 38.6, k)), lerp(19, 17, k), 50, lerp(-3, 4, k)); m.draw(c, t); m.arrow(c, (9.9, 35.6), (13.6, 37.0), 1, arch=60, wid=30); m.arrow(c, (15.2, 34.4), (14.9, 36.6), 1, arch=50, wid=26); glow(c, m.p(14.1, 37.5)[:2], 260, AMBER, .4 + .15 * sin(t * 5))
    for i, (lo, la) in enumerate(((12.6, 42.2), (14.6, 41.1), (16.2, 40.3), (13.2, 37.85), (14.6, 37.9))): x, y, z = m.p(lo, la); pin(c, x, y, 1.0 * z, t, seg(t, .12 + i * .16, .5 + i * .16))
    for i in range(3): x, y, z = m.p(14.0, 37.5); r = 150 * ((t * .7 + i / 3) % 1) * z; c.drawOval(skia.Rect(x - r * 1.5, y - r * .8, x + r * 1.5, y + r * .8), paint(al(AMBER, .7 * (1 - r / 150 / z)), stroke=4))
    m.label(c, 17.9, 37.0, "SICILY", 9, 120, AMBER)
def s_landing(c, t, d, dawn=False):
    kw = dict(sky0=(.03, .05, .08), sky1=(.10, .15, .19), lite=(.5, .62, .7), deep=(.01, .03, .045)) if not dawn else dict(sky0=(.10, .12, .16), sky1=(.5, .36, .24), lite=(1., .7, .4), deep=(.02, .05, .07)); roll = 1.8 * sin(t * 1.9); hz = 470 + 24 * sin(t * 1.5); c.save(); cam(c, 960, 540, 1.09 + .06 * t / d, roll)
    sea(c, t * 1.4 + 80, hz, (960, hz - 40) if dawn else (420, 130), chop=1.5, **kw); c.drawPath(smooth([(-60, hz + 4), (120, hz - 70), (420, hz - 40), (700, hz - 120), (980, hz - 74), (1240, hz - 150), (1560, hz - 60), (1980, hz - 110), (1990, hz + 6)]), paint(0xFF070C10))
    if not dawn:
        for i, x in enumerate((560, 1420)):
            an = 90 + 34 * sin(t * .9 + i * 2.4); c.save(); c.translate(x, hz - 84); c.rotate(an - 90); c.drawPath(poly([(-7, 0), (7, 0), (150, 900), (-150, 900)]), paint(shader=lin((0, 0), (0, 900), [0xB0DDF2F8, 0x00DDF2F8]), blur=8, blend=SCR)); c.restore(); glow(c, (x, hz - 84), 90, 0xFFE8F6FA, .9)
        for i in range(7):
            q = (t * 1.25 + i * .43) % 1.6; x = 260 + (i * 397) % 1420
            if q < .22: glow(c, (x, hz - 62 - (i * 13) % 40), 200 * (1 - q * 3), AMBER, 1.)
        for i in range(6): q = (t * 1.6 + i * .29) % 1; x0 = 300 + (i * 531) % 1300; X = lerp(x0, x0 + (i % 3 - 1) * 460, q); Y = lerp(hz - 60, hz - 420, q) ; c.drawLine(X, Y, X + (i % 3 - 1) * 26, Y - 24, paint(0xFFFFC66E, stroke=5, blur=1.5))
    for i in range(16): q = (t * 1.3 + i * .137) % 1; s = -1 if i % 2 else 1; X = 960 + s * (760 + 200 * q + 12 * i); Y = 760 - 300 * sin(pi * q) + i * 6; c.drawCircle(X, Y, 5 + 12 * (1 - q), paint(al(0xFFBFD8E0, .5 * (1 - q)), blur=3))
    rp = ease((t - .12) / .6) if dawn else 0; col = 0xFF0A0E11; rim = 0xFFFFC27A if dawn else RIM
    if rp: glow(c, (960, 560), 900, 0xFFFFC98A, .5 * rp)
    top = lerp(500, 800, rp); body(c, poly([(520, 1000), (560, top), (1360, top), (1400, 1000)]), 0xFF11171B, rim, (0, -1), 9, 4, .7)
    if rp < .5:
        for i in range(4): c.drawLine(640 + i * 210, top + 12, 630 + i * 214, 1000, paint(al(rim, .12), stroke=5))
    body(c, poly([(-100, 1200), (-100, 520), (470, 470), (560, 500), (520, 1200)]), col, rim, (.5, -1), 10, 5, .6); body(c, poly([(2020, 1200), (2020, 520), (1450, 470), (1360, 500), (1400, 1200)]), col, rim, (-.5, -1), 10, 5, .6)
    for j, (row, s, n, y) in enumerate(((0, 1.0, 4, 1010), (1, 1.45, 4, 1230), (2, 2.1, 4, 1560))):
        for i in range(n): X = 960 + (i - (n - 1) / 2) * 190 * s + 30 * (j % 2) ; b = 9 * sin(t * 2.6 + i * 1.3 + j); person(c, X, y + b, s, t, look=sin(t + i) * .5, cap="helmet", rim=rim, dirv=(0, -1), base=mixc(0xFF10171B, 0xFF04070A, j / 2), back=True)
    c.restore()
def s_ramp(c, t, d): s_landing(c, t, d, True)
# ---------------------------------------------------------------- 4 inventing a man
def s_uniform(c, t, d):
    """His trench coat on a hanger; two hands close the belt that will carry the chain."""
    c.clear(0xFF07090C); k = t / d; c.save(); cam(c, 960, 500 + 70 * k, 1.03 + .12 * ease(k)); c.drawPaint(paint(shader=rad((960, 260), 1100, [0xFF39434A, 0xFF141B21, 0xFF05080A], [0, .5, 1]))); cone(c, 960, -60, 420, 1500, 1200, 0xFFFFDDA8, .55); fog(c, t, (.7, .65, .55), .22, (100, 1000), 16); K, R = 0xFF85734E, 0xFFFFDCA8; sw = 5 * sin(t * 1.6)
    c.drawRect(skia.Rect(950, -40, 970, 220), paint(0xFF1A1512)); c.drawPath(smooth([(960, 170), (840, 206), (740, 256), (960, 240), (1180, 256), (1080, 206)]), paint(0xFF2A1A0E))
    for s in (-1, 1): p = smooth([(960 + s * 176, 262), (960 + s * 288, 340), (960 + s * 336, 580), (960 + s * 340 + sw, 850), (960 + s * 250 + sw, 866), (960 + s * 232, 620), (960 + s * 196, 440)]); c.drawPath(p, paint(shader=lin((960 + s * 180, 300), (960 + s * 340, 850), [mixc(K, 0xFF000000, .25), mixc(K, 0xFF000000, .62)]))); body(c, p, 0, R, (0, -1), 12, 6, .5); c.drawPath(poly([(960 + s * 246 + sw, 780), (960 + s * 340 + sw, 768), (960 + s * 341 + sw, 800), (960 + s * 247 + sw, 812)]), paint(mixc(K, 0xFF000000, .7)))
    J = smooth([(884, 226), (764, 262), (738, 350), (762, 560), (752, 720), (700, 1160), (960, 1190), (1220, 1160), (1168, 720), (1158, 560), (1182, 350), (1156, 262), (1036, 226), (960, 250)]); c.drawPath(J, paint(shader=lin((740, 240), (1180, 1000), [0xFFA8946A, K, 0xFF3E3522]))); body(c, J, 0, R, (-.3, -1), 13, 7, .55)
    c.drawPath(poly([(892, 230), (960, 420), (1028, 230)]), paint(0xFFCDBF9A)); c.drawPath(poly([(944, 262), (976, 262), (984, 410), (960, 440), (936, 410)]), paint(0xFF2E2A1C))
    for s in (-1, 1): L = poly([(960 + s * 74, 214), (960 + s * 2, 440), (960 + s * 84, 404), (960 + s * 176, 330), (960 + s * 112, 296), (960 + s * 134, 246)]); c.drawPath(L, paint(mixc(K, 0xFFFFE8C0, .12))); body(c, L, 0, R, (-.3, -1), 6, 3, .6); c.drawPath(L, paint(0x50201808, stroke=3)); c.drawRRect(rr(960 + s * 164 - 44, 258, 88, 24, 8), paint(mixc(K, 0xFFFFE8C0, .1))); c.drawCircle(960 + s * 138, 270, 6, paint(0xFF2B2010))
    c.drawPath(smooth([(1004, 432), (1010, 700), (1020, 1160)], False), paint(0x90201E12, stroke=5)); h = seg(t, .1, 1.5) * 3
    for i in range(3):
        for s in (-1, 1): y = 478 + i * 74; c.drawCircle(960 + s * 66, y + 3, 15, paint(0x60000000, blur=3)); c.drawCircle(960 + s * 66, y, 14, paint(0xFF3A2A14)); c.drawCircle(960 + s * 66, y, 14, paint(al(R, .5), stroke=2)); h > i + .3 and c.drawCircle(960 + s * 66 - 4, y - 5, 4, paint(0xFFFFE8B8))
    q = ease((t - .35) / 1.3); by = 716; c.drawRRect(rr(744, by - 27, 432, 54, 6), paint(shader=lin((0, by - 27), (0, by + 27), [0xFF9A8558, 0xFF5C4D30]))); c.drawRRect(rr(916, by - 36, 88, 72, 8), paint(AMBER, stroke=10)); x = lerp(1180, 1000, q); c.drawPath(poly([(x - 70, by - 22), (x + 60, by - 22), (x + 60, by + 22), (x - 70, by + 22), (x - 92, by)]), paint(0xFFA8946A)); c.drawPath(poly([(x - 70, by - 22), (x + 60, by - 22), (x + 60, by + 22), (x - 70, by + 22), (x - 92, by)]), paint(0x70201808, stroke=3))
    j = 3 * sin(t * 8); hand(c, x - 6, by + 10 + j, 14, 1.0, 0xFF2A1C14, 0xFFFFD0A0, .8); c.save(); c.translate(902 - 60 * (1 - q), by + 18 - j); c.scale(-1, 1); hand(c, 0, 0, 18, 1.0, 0xFF241811, 0xFFFFD0A0, .7); c.restore(); c.restore()
def photo(c, x, y, w, rot, t):
    h = w * 1.35; c.save(); c.translate(x, y); c.rotate(rot); c.save(); c.translate(10, 18); c.drawRect(skia.Rect(-w / 2, -h / 2, w / 2, h / 2), paint(0xA0000000, blur=18)); c.restore(); c.drawRect(skia.Rect(-w / 2, -h / 2, w / 2, h / 2), paint(0xFFF1E8D2)); r = skia.Rect(-w * .43, -h * .45, w * .43, h * .45); c.save(); c.clipRect(r); s = w / 300
    c.drawRect(r, paint(shader=lin((0, -h * .45), (0, h * .45), [0xFFB9A786, 0xFF85745A]))); c.scale(s, s); c.drawPath(smooth([(-140, 176), (-58, 88), (0, 80), (58, 88), (140, 176), (140, 260), (-140, 260)]), paint(0xFF4B3D2C)); hair = union(smooth([(-62, -30), (-52, -96), (0, -116), (54, -96), (66, -30), (84, 20), (70, 58), (44, 40), (-42, 40), (-66, 60), (-84, 22)]), skia.Path.Circle(-26, -84, 32), skia.Path.Circle(20, -88, 38), skia.Path.Circle(-66, 40, 24), skia.Path.Circle(66, 38, 25)); c.drawPath(hair, paint(0xFF2C2118)); c.drawPath(union(smooth([(-44, -40), (0, -78), (46, -40), (40, 14), (0, 52), (-38, 14)]), limb((0, 34), (0, 92), 21, 26)), paint(0xFFCDB792))
    c.drawPath(smooth([(-54, -30), (-34, -84), (12, -92), (54, -60), (30, -62), (-14, -58)]), paint(0xFF2C2118)); c.drawPath(smooth([(-24, 8), (0, 24), (26, 6), (0, 14)]), paint(0xFF6B4636)); [c.drawPath(smooth([(sx - 9, -16), (sx, -20), (sx + 9, -16)], False), paint(0xFF3A2A1C, stroke=4)) for sx in (-20, 22)]; c.restore(); c.restore()
def tickets(c, x, y, rot, k):
    for i in (1, 0):
        c.save(); c.translate(x + i * 60, y + i * 34); c.rotate(rot + i * 13); c.save(); c.translate(8, 12); c.drawRRect(rr(-190, -88, 380, 176, 8), paint(0x90000000, blur=12)); c.restore(); p = union(poly([(-190, -88), (190, -88), (190, 88), (-190, 88)])); c.drawPath(p, paint(shader=lin((-190, -88), (190, 88), [0xFFE9C98C, 0xFFC79C58]))); c.drawRect(skia.Rect(-174, -72, 174, 72), paint(0xFF6B4520, stroke=3)); c.drawPath(poly([(84, -88), (84, 88)], False), skia.Paint(AntiAlias=True, Color=0xFF6B4520, StrokeWidth=3, Style=skia.Paint.kStroke_Style, PathEffect=skia.DashPathEffect.Make([10, 9], 0))); text(c, "THEATRE", -46, 6, "big", 62, 0xFF4A2C10, "m", 3); text(c, "ADMIT ONE", -46, 46, "SemiBold", 24, 0xFF6B4520, "m", 3); text(c, "2" + str(4 + i), 134, 20, "big", 60, 0xFF4A2C10, "m"); c.restore()
def drop(t, at): k = cl((t - at) / .32); return k, 1 + .9 * (1 - k) ** 2 * (1 if k < 1 else 0), -520 * (1 - k) ** 2
def s_pocket(c, t, d):
    a2 = d * .56; k = ease((t - a2 + .15) / .7); desk(c, t, (lerp(760, 1080, k), 520), .85, 960); c.save(); cam(c, lerp(760, 1180, k), lerp(520, 560, k), lerp(1.14, 1.26, k), lerp(-1.5, 2, k) + .4 * sin(t)); sheet(c, 1010, 560, 520, 680, 7, 12, None, 11, .1); c.drawCircle(1500, 260, 120, paint(0xFF1B100A)); c.drawCircle(1500, 260, 104, paint(0xFF0B0604)); q = (t * .5) % 1
    for i in range(3): c.drawPath(smooth([(1500 + 18 * sin(t * 2 + i + j) * j * .6, 250 - j * 34 - 20 * q) for j in range(6)], False), paint(0x22FFF0D8, stroke=16, blur=10))
    v, z, dy = drop(t, .30)
    if v > 0: photo(c, 700, 530 + dy, 380 * z, -9 + 14 * (1 - v), t)
    v, z, dy = drop(t, a2)
    if v > 0: c.save(); c.translate(1250, 600 + dy); c.scale(z, z); tickets(c, 0, 0, 8 - 20 * (1 - v), v); c.restore()
    hx = 700 + 40 + 700 * ease((t - .62) / .8); hand(c, hx + 120, 560 + 220 * ease((t - .62) / .8), 28, 1.3, 0xFF2A1C14, 0xFFFFD0A0, 1) if t < 1.5 and v <= 1 and t > .25 else None; c.restore()
def bank(c, t, x, y, s, rot, typed, stamp):
    c.save(); c.translate(x, y); c.scale(s, s); c.rotate(rot); r = skia.Rect(-420, -330, 420, 330); c.save(); c.translate(12, 20); c.drawRect(r, paint(0xA0000000, blur=22)); c.restore(); c.drawRect(r, paint(shader=lin((-420, -330), (420, 330), [0xFFF4EAD2, 0xFFD8C69E]))); text(c, "THE BANK", 0, -240, "serif", 74, 0xFF2A2017, "m"); c.drawRect(skia.Rect(-360, -210, 360, -207), paint(0xFF2A2017)); n = int(typed)
    for i, l in enumerate(("Major W. Martin, R.M.", "", "Dear Sir,", "Your account is overdrawn by", "", "", "Kindly pay it back at once.")):
        if l: text(c, l[:max(0, n)], -350, -140 + i * 58, "type", 38, 0xFF2A2017); n -= len(l)
        if i == 4: text(c, "£79 19s. 2d."[:max(0, n)], -350, -140 + i * 58 + 38, "type", 76, 0xFF2A2017); n -= 12
    if stamp > 0:
        k = cl(stamp / .13); z = 1 + 1.6 * (1 - k); c.save(); c.translate(4, 112); c.rotate(-11); c.scale(z, z); p = paint(al(0xFFD9780A, .92 * k)); q = paint(al(0xFFD9780A, .92 * k), stroke=11); w = tw("OVERDRAWN", "big", 170, 8); c.drawRRect(rr(-w / 2 - 34, -92, w + 68, 184, 14), q); text(c, "OVERDRAWN", 0, 62, "big", 170, anchor="m", track=8, p=p); c.restore()
    c.restore()
def s_bank(c, t, d):
    desk(c, t, (960, 520), .85, 960); k, z, dy = drop(t, .05); c.save(); cam(c, 960 - 30 * t / d, 520 + 30 * ease(t / d), 1.12 + .14 * ease(t / d)); bank(c, t, 960, 530 + dy, 1.12 * (1 + .3 * (1 - k)), -2, 48 * t, 0); hand(c, 1420 + 80 * sin(t * .8), 820 - 60 * ease(t), 34, 1.3, 0xFF2A1C14, 0xFFFFD0A0, .4); c.restore()
STAMP = [1.9]
def s_stamp(c, t, d):
    at = STAMP[0]; desk(c, t, (960, 520), .85, 960); q = t - at; j = shake(t, 16 * math.exp(-q * 9)) if q > 0 else (0, 0); c.save(); cam(c, 960 + j[0], 500 + 40 * ease(t / d) + j[1], 1.18 + .20 * ease(t / at) + (.05 * math.exp(-q * 5) if q > 0 else 0), 1.5); bank(c, t, 960, 480, 1.12, -2, 999, q)
    v = ease((t - at + .75) / .62) if q < 0 else 1 - .0; up = ease(q / .45) if q > 0 else 0; y = lerp(-470 + 95 * ease(t / max(.1, at - .75)) + 16 * sin(t * 2.2), 0, v ** 3) - 560 * up; x = 1008 + 240 * up + 26 * sin(t * 1.5) * (1 - v)
    if up < 1:
        c.save(); c.translate(x, 600 + y); c.rotate(-13); c.drawRRect(rr(-330, -70, 660, 130, 18), paint(shader=lin((0, -70), (0, 60), [0xFF6A3B17, 0xFF2C1507]))) if q < .06 or up > 0 else None; c.drawRRect(rr(-42, -260, 84, 200, 34), paint(shader=lin((-42, 0), (42, 0), [0xFF8A5426, 0xFF331A09]))); fist = smooth([(-92, -290), (0, -330), (96, -290), (108, -210), (70, -160), (-70, -160), (-106, -214)]); body(c, union(fist, poly([(-70, -300), (-40, -1000), (170, -1000), (80, -290)])), 0xFF2A1C14, 0xFFFFD0A0, (-.4, -1), 12, 6)
        [c.drawPath(smooth([(xx, -196), (xx + 5, -250), (xx + 2, -286)], False), paint(0x60000000, stroke=5)) for xx in (-46, 0, 46)]; body(c, poly([(-96, -420), (110, -420), (190, -1000), (-90, -1000)]), 0xFF10141C, 0xFFFFD0A0, (-1, -.3), 10, 5, .6); c.restore()
    if 0 < q < .5: [c.drawCircle(960 + cos(i * .7) * (260 + 500 * q), 610 + sin(i * .7) * (120 + 260 * q), 5 * (1 - 2 * q) + 1, paint(al(0xFFEAD9B0, 1 - 2 * q))) for i in range(18)]
    c.restore()
# ---------------------------------------------------------------- 5 the lie and the eyelash
def s_greece(c, t, d):
    k = ease(t / d); m = Map3((lerp(14.5, 17.4, k), lerp(37.6, 38.2, k)), lerp(20, 23, k), 50, lerp(4, -4, k)); m.draw(c, t, (lerp(800, 1150, k), 540)); g = seg(t, .25, 1.3); m.arrow(c, (12.4, 34.6), (21.6, 37.2), ease(g), arch=190, wid=34, bend=-.06); m.arrow(c, (10.4, 36.4), (9.3, 39.2), ease(seg(t, .7, 1.5)), arch=60, wid=18, alpha=.8)
    glow(c, m.p(22.2, 38.6)[:2], 340, AMBER, .75 * ease(seg(t, 1.0, 1.5))); m.label(c, 22.6, 39.5, "GREECE", t - .95, 150, AMBER); m.label(c, 14.0, 37.5, "SICILY", 9, 80, 0xFF8FA2A8, .75); m.label(c, 9.2, 40.3, "SARDINIA", t - 1.3, 52, CREAM, .85)
def lash(c, x, y, s, a=1., rot=0.):
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); p = skia.PathBuilder(); p.moveTo(-60, 14); p.cubicTo(-30, -26, 26, -30, 62, 6); p.cubicTo(26, -21, -28, -17, -60, 17); p.close(); q = p.detach(); c.save(); c.translate(3, 6); c.drawPath(q, paint(al(0xFF000000, .4 * a), blur=3)); c.restore(); c.drawPath(q, paint(al(0xFF0A0705, a))); c.restore()
def macro_paper(c, t, x=960, y=600, open_=1., hair=None):
    """Folded letter close up: lower half lying flat, upper half rising from the fold line."""
    c.drawPath(poly([(x - 780, y + 440), (x + 780, y + 440), (x + 700, y), (x - 700, y)]), paint(shader=lin((0, y), (0, y + 440), [0xFFCDBB92, 0xFFF3E8CD])))
    up = open_; hair and hair()
    if up < 0: c.drawPath(poly([(x - 700, y), (x + 700, y), (x + 780 * 1 - 0, y - 420 * up), (x - 780, y - 420 * up)]), paint(shader=lin((0, y), (0, y - 420 * up + 1), [0xFFB7A47C, mixc(0xFF8C7A56, 0xFFEFE3C6, -up)]))); c.drawLine(x - 780, y - 420 * up, x + 780, y - 420 * up, paint(0x70302010, stroke=6, blur=4)); return
    c.drawPath(poly([(x - 700, y), (x + 700, y), (x + 760, y - 420 * up), (x - 760, y - 420 * up)]), paint(shader=lin((0, y - 420 * up), (0, y), [0xFFF4EAD2, 0xFFB7A47C])))
    g = np.random.default_rng(5)
    for i in range(9):
        yy = y - 380 * up + i * 40 * up; X = x - 640; e = x + 600 if i % 4 != 3 else x - 100
        while X < e: ww = 30 + 110 * g.random(); c.drawRRect(rr(X, yy, min(ww, e - X), 12 * abs(up), 2), paint(0x9A3A3026)); X += ww + 22
    c.drawPath(smooth([(x - 700, y), (x, y + 3), (x + 700, y)], False), paint(0x905A4726, stroke=5, blur=2))
def tweezers(c, x, y, ang, gap):
    c.save(); c.translate(x, y); c.rotate(ang)
    for s in (-1, 1): p = poly([(0, s * gap * .5), (12, s * (gap * .5 + 7)), (330, s * (30 + gap)), (560, s * 20), (560, s * 4), (330, s * (14 + gap)), (10, s * (gap * .5 + 1))]); c.drawPath(p, paint(shader=lin((0, -40), (0, 40), [0xFFF2EEE2, 0xFF7C7A74, 0xFF2D2C2A]))); 
    c.restore()
def s_lash(c, t, d):
    desk(c, t, (960, 560), .9, 1000); k = ease(t / d); c.save(); cam(c, 960, 620 - 10 * k, 1.05 + .16 * k); macro_paper(c, t); down = ease((t - .15) / 1.05); rel = ease((t - 1.35) / .25); up = ease((t - 1.6) / .8); X, Y = lerp(1280, 1010, down) + 420 * up, lerp(260, 672, down) - 380 * up; jit = 2 * sin(t * 13) * (1 - rel); lx, ly = (X - 40, Y + jit) if rel < .5 else (970, 672)
    if t > 1.6: r = 60 + 90 * out((t - 1.6) / .5); c.drawOval(skia.Rect(970 - r * 1.3, 672 - r * .6, 970 + r * 1.3, 672 + r * .6), paint(al(AMBER, .95 * (1 - .3 * sin(t * 6))), stroke=6))
    lash(c, lx, ly, 1.15, 1, -6 + 14 * (1 - down)); tweezers(c, X, Y + jit, -38, 5 + 22 * rel); hand(c, X + 330 + 10, Y - 262 + jit, -30, 1.5, 0xFF2A1C14, 0xFFFFD0A0, .8); c.restore()
def s_fold(c, t, d):
    desk(c, t, (960, 600), .9 - .3 * ease(t / d), 900); k = ease((t - .35) / 1.2); c.save(); cam(c, 965, lerp(650, 640, k), lerp(1.45, 1.12, k), -1.5 * ease(t / d)); r = 92 + 7 * sin(t * 5)
    def hair(): lash(c, 970, 672, 1.15, 1, -6); c.drawOval(skia.Rect(970 - r * 1.3, 672 - r * .6, 970 + r * 1.3, 672 + r * .6), paint(AMBER, stroke=6))
    macro_paper(c, t, open_=cos(pi * k), hair=hair)
    if k > .97: g = ease((t - 1.6) / .5); c.drawOval(skia.Rect(970 - r * 1.3, 672 - r * .6, 970 + r * 1.3, 672 + r * .6), paint(al(AMBER, .55 * g), stroke=6, blur=3)); lash(c, 970, 672, 1.15, .28 * g, -6)
    c.restore()
# ---------------------------------------------------------------- 6 the submarine
MOON = dict(sky0=(.014, .035, .065), sky1=(.07, .15, .21), lite=(.62, .80, .92), deep=(.008, .03, .05))
def s_surface(c, t, d):
    sea(c, t + 100, 480, (1420, 440), **MOON, chop=1.2, cam=30 * t); coast(c, 484, 12, 60, 0xFF0A1218, x0=-800); k = out((t - .1) / 2.0); c.save(); cam(c, 960 - 20 * t, 560, 1.04 + .07 * t / d); X = 1010 - 40 * t; Y = lerp(1010, 716, k); wl = 776
    c.save(); c.clipRect(skia.Rect(-200, -200, 2200, wl)); c.translate(X, Y); c.rotate(lerp(7, 0, k)); sub_side(c, 0, 0, 1.55, 0xFF070D12, RIM, (.5, -1), .95)
    for i in range(46):
        q = np.random.default_rng(i).random(4); u = (t * (1.1 + q[0]) + q[1]) % 1; x = -700 + 1400 * q[2]; a = (1 - k * .75) * .75 * (1 - u); c.drawLine(x, 10 + 90 * u * u, x + 2, 34 + 130 * u * u, paint(al(0xFFD5EDF4, a), stroke=3 + 4 * q[3], blur=1.5))
    c.restore(); e = 1 - .55 * k
    for i in range(60): q = np.random.default_rng(90 + i).random(4); u = (t * (.8 + .7 * q[0]) + q[1]) % 1; x = X + (-760 + 1520 * q[2]); h = (60 + 170 * q[3]) * e; c.drawCircle(x + 40 * (u - .5) * (1 if q[2] > .5 else -1), wl - h * sin(pi * u), 5 + 15 * q[3] * e, paint(al(0xFFD5EDF4, .42 * (1 - u) * e + .06), blur=6))
    c.drawOval(skia.Rect(X - 800, wl - 8, X + 800, wl + 70), paint(0x90010406, blur=16))
    for i in range(110):
        q = np.random.default_rng(300 + i).random(4); x = -830 + 1660 * q[0]; ed = 1 - abs(x / 850) ** 4; yy = wl + 2 + 26 * q[1] ** 2 + 3 * sin(t * 3 + q[2] * 9); ww = 26 + 70 * q[3]; c.drawOval(skia.Rect(X + x - ww + 12 * sin(t * 1.7 + i), yy - 3, X + x + ww + 12 * sin(t * 1.7 + i), yy + 3), paint(al(0xFFD5EDF4, (.10 + .30 * e) * ed * (.5 + .5 * sin(t * 2.4 + q[2] * 20))), blur=2.5))
    c.restore(); fog(c, t, (.35, .5, .58), .4, (380, 760), 30); title(c, "4:15 AM", 120, 230, t - 1.2, 150) if False else None
def s_deck(c, t, d):
    sea(c, t + 140, 560, (1460, 520), **MOON, chop=.9, cam=16 * t); k = t / d; c.save(); cam(c, 960 + 30 * k, 560, 1.03 + .06 * k, .7 * sin(t * 1.1)); body(c, smooth([(-100, 850), (400, 818), (1000, 812), (1600, 824), (2060, 850), (2060, 1200), (-100, 1200)]), 0xFF080E13, RIM, (.3, -1), 12, 5, .9); body(c, poly([(-60, 830), (-40, 330), (190, 300), (250, 480), (262, 826)]), 0xFF060B10, RIM, (1, -.5), 11, 5, .8)
    body(c, smooth([(1080, 806), (1160, 762), (1420, 752), (1600, 770), (1680, 812), (1380, 830)]), 0xFF11181B, 0xFFFFC27A, (-1, -.6), 9, 4, .8); g = (1012, 640 + 5 * sin(t * 2)); glow(c, g, 520, AMBER, .55 + .05 * sin(t * 11)); W1 = 0xFFFFC27A
    for x, s, lo, b in ((430, 1.05, 1, 1.0), (590, 1.0, 1, .9), (1780, 1.06, -1, 1.)): person(c, x, 838, s, t, look=lo, cap="none", rim=W1 if x < 1000 else RIM, dirv=(1, -.4) if x < 1000 else (-1, -.5), bow=b, wind=.8, hl=(-10, -172), hr=(12, -170))
    person(c, 830, 838, 1.12, t, look=1, cap="none", rim=W1, dirv=(1, -.4), bow=.8, wind=1., hl=(4, -184), hr=(44, -182)); c.save(); c.translate(858, 622); c.rotate(-6); f = abs(sin(t * 1.4)); c.drawPath(poly([(-34, -8), (0, 6), (34, -8), (34, 10), (0, 24), (-34, 10)]), paint(0xFFF0E4C6)); c.drawLine(0, 6, 0, 24, paint(0xFF6A5638, stroke=3)); c.drawPath(smooth([(0, 6), (18 * cos(f * 3), -14 * f), (32 * cos(f * 3), -8 - 10 * f)], False), paint(0xFFF7EEDA, stroke=3)); c.restore()
    c.drawLine(g[0], 640, g[0], 600, paint(0xFF0A0A0A, stroke=5)); c.drawRRect(rr(g[0] - 20, g[1] - 24, 40, 56, 8), paint(0xFFFFE2A0)); c.drawRRect(rr(g[0] - 23, g[1] - 28, 46, 64, 8), paint(0xFF1A120A, stroke=6)); body(c, limb((g[0], 826), (g[0], 600), 5, 5), 0xFF0A0D10); c.restore(); fog(c, t, (.35, .5, .58), .4, (420, 860), 34)
def s_drift(c, t, d):
    k = t / d; sea(c, t + 170, 380, (960, 345), **MOON, chop=1.05); c.save(); cam(c, 960, 560 + 20 * k, 1.02 + .05 * k); c.save(); c.clipRect(skia.Rect(0, 0, W, 404)); sub_side(c, 560 - 34 * t, 394 + 26 * ease(t / 2.4), .34, 0xFF04080C, RIM, (.6, -1), .7); c.restore(); lap(c, 580 - 34 * t, 404, 130, t, 0xFFBFDCE6, 1, .4)
    Y = 760 - 14 * t; c.drawOval(skia.Rect(560, Y - 40, 1360, Y + 80), paint(0xD0010305, blur=24)); surface_body(c, 940, Y, 1.05, t, 0xFFCDE6EE); briefcase(c, 1310, Y - 26 + 6 * sin(t * 2), .62, 10 + 5 * sin(t * 1.6), .85); chain(c, (1012, Y + 8), (1268, Y - 4), 20, 14, 5); glow(c, (1310, Y + 10), 260, AMBER, .28); lap(c, 960, Y + 34, 420, t, 0xFFCDE6EE, 7, .7); c.restore(); fog(c, t, (.35, .5, .58), .35, (300, 620), 26)
# ---------------------------------------------------------------- 7 the papers come back
def envelope(c, x, y, s, rot, k=0.):
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); r = skia.Rect(-330, -210, 330, 210); c.save(); c.translate(12, 20); c.drawRect(r, paint(0xA0000000, blur=20)); c.restore(); c.drawRect(r, paint(shader=lin((-330, -210), (330, 210), [0xFFEFE2C4, 0xFFC8B587])))
    for p in (poly([(-330, 210), (-20, -10), (330, 210)], False), poly([(-330, -210), (0, 60), (330, -210)], False)): c.drawPath(p, paint(0x805A4726, stroke=4))
    c.drawPath(poly([(-330, -210), (0, 60), (330, -210)]), paint(shader=lin((0, -210), (0, 60), [0xFFF6ECD4, 0xFFD9C89E]))); c.drawPath(poly([(-330, -210), (0, 60), (330, -210)]), paint(0x605A4726, stroke=3)); g = np.random.default_rng(3); W0 = smooth([((58 + 9 * g.random()) * cos(a * pi / 7), 46 + (58 + 9 * g.random()) * sin(a * pi / 7)) for a in range(14)]); c.drawPath(W0, paint(shader=rad((-16, 28), 90, [0xFFFFB650, 0xFFC4700F, 0xFF6A3604]))); c.drawCircle(0, 46, 40, paint(0x90532A04, stroke=5)); c.drawPath(poly([(-22, 62), (-26, 32), (-11, 46), (0, 26), (11, 46), (26, 32), (22, 62)]), paint(0xB0532A04)); c.restore()
def lens(c, x, y, r, z, draw):
    """Magnifying glass: draws the scene again, z times larger, inside the glass."""
    c.save(); c.clipPath(skia.Path.Circle(x, y, r), doAntiAlias=True); c.translate(x, y); c.scale(z, z); c.translate(-x, -y); draw(); c.restore(); c.drawCircle(x, y, r, paint(shader=rad((x - r * .4, y - r * .5), r * 1.4, [0x40FFFFFF, 0x08FFFFFF, 0x30000000], [0, .4, 1]))); a = pi / 4; b = r + 8
    c.drawPath(limb((x + b * cos(a), y + b * sin(a)), (x + (b + 330) * cos(a), y + (b + 330) * sin(a)), 15, 24), paint(shader=lin((x, y + r), (x + r, y), [0xFF1B0E06, 0xFF6A3B17]))); c.drawCircle(x, y, r + 6, paint(0xFF2A1B0C, stroke=22)); c.drawCircle(x, y, r + 4, paint(0xFFE0AE55, stroke=11)); c.drawArc(skia.Rect(x - r - 4, y - r - 4, x + r + 4, y + r + 4), 190, 70, False, paint(0xFFFFF0C8, stroke=6))
def s_back(c, t, d):
    desk(c, t, (960, 540), .85, 960); k = out((t - .05) / .6); c.save(); cam(c, 960, 540, 1.04 + .08 * ease(t / d), .6 * sin(t * .6)); sheet(c, 420, 640, 360, 480, -14, 9, None, 21, .25); envelope(c, lerp(2100, 1010, k), lerp(200, 540, k), 1.22, lerp(30, -5, k)); x = lerp(2100, 1010, k) + 330 + 900 * ease((t - .7) / .7); hand(c, x + 60, lerp(200, 540, k) + 130, 18, 1.5, 0xFF2A1C14, 0xFFFFD0A0, 1); c.restore()
def s_seal(c, t, d):
    k = t / d; a = lambda: envelope(c, 960, 500, 1.75, -3); desk(c, t, (960, 520), .9, 900); c.save(); cam(c, 960, 560, 1.06 + .10 * ease(k)); a(); x, y = lerp(560, 990, ease(t / 1.2)) + 26 * sin(t * 1.5), lerp(420, 590, ease(t / 1.2)) + 16 * sin(t * 2.1); lens(c, x, y, 215, 1.75, a); hand(c, x + 330, y + 360, 38, 1.7, 0xFF2A1C14, 0xFFFFD0A0, 1); c.restore()
def s_gone(c, t, d):
    at = GONE[0]; q = t - at; j = shake(t, 14 * math.exp(-q * 7)) if q > 0 else (0, 0); desk(c, t, (960, 600), .95 if q < 0 else .7, 1000); c.save(); cam(c, 960 + j[0], 620 + j[1], 1.1 + .1 * ease(t / d) + (.10 * out(q / .2) if q > 0 else 0)); o = ease(t / .8); macro_paper(c, t, open_=lerp(-.75, 1, o)) 
    lx = lerp(-300, 970, ease((t - .1) / max(.3, at - .1))); r = 96
    if q < 0: c.drawPaint(paint(shader=rad((lx, 672), 330, [0x55FFF0C8, 0x00FFF0C8]), blend=SCR))
    else: p = skia.Paint(AntiAlias=True, Color=al(AMBER, 1), StrokeWidth=8, Style=skia.Paint.kStroke_Style, PathEffect=skia.DashPathEffect.Make([26, 18], -t * 60)); r = 96 + 160 * math.exp(-q * 8); c.drawOval(skia.Rect(970 - r * 1.35, 672 - r * .62, 970 + r * 1.35, 672 + r * .62), p); glow(c, (970, 672), 460, AMBER, .5 * math.exp(-q * 1.2))
    c.restore()
    if q > .08: title(c, "GONE", 960, 330, q - .08, 330, AMBER, "m")
GONE = [1.2]
# ---------------------------------------------------------------- 8 the wrong country
def s_tankmap(c, t, d):
    k = ease(t / d); m = Map3((lerp(7, 15, k), lerp(45.5, 42.5, k)), lerp(27, 31, k), 46, lerp(6, -5, k)); m.draw(c, t); a, b = (2.4, 47.6), (22.6, 39.9); g = ease(seg(t, .15, d - .25)); m.arrow(c, a, b, g, arch=80, wid=22, bend=.14); m.label(c, 2.4, 48.4, "FRANCE", 9, 80); m.label(c, 22.6, 38.2, "GREECE", t - d * .5, 120, AMBER)
    for i in range(3): u = cl(g - .02 - i * .075); u and (lambda q: tank(c, q[0], q[1], .74 * q[2], t, 1, 0xFF0A0D10, 0xFFE8F2F4))(m.p(lerp(a[0], b[0], u) - .14 * (b[1] - a[1]) * 4 * u * (1 - u), lerp(a[1], b[1], u) + .14 * (b[0] - a[0]) * 4 * u * (1 - u), 80 * 4 * u * (1 - u)))
def s_column(c, t, d):
    c.drawPaint(paint(shader=lin((0, 0), (0, 760), [0xFF16232C, 0xFF8A5A34, 0xFFE0A45A], [0, .75, 1]))); glow(c, (560, 640), 700, 0xFFFFC98A, .6); c.save(); cam(c, 960, 560, 1.05 + .05 * t / d); c.drawPath(smooth([(-80, 700), (200, 520), (480, 610), (760, 470), (1100, 600), (1400, 500), (1700, 620), (2020, 540), (2020, 900), (-80, 900)]), paint(0xFF3A2C22)); c.drawPath(smooth([(-80, 760), (300, 690), (800, 730), (1300, 680), (2020, 740), (2020, 1300), (-80, 1300)]), paint(0xFF15100C)); fog(c, t, (.95, .66, .4), .5, (480, 860), 60)
    for i, (y, s, v) in enumerate(((770, 1.0, 90), (830, 1.55, 150), (960, 2.6, 260))):
        for j in range(3 if i < 2 else 2): X = (j * 760 * (1 if i < 2 else 1.25) + v * t + i * 210) - 260; [c.drawCircle(X - 110 * s - 40 * s * q, y - 10 * s - 26 * s * q, 34 * s * (.4 + q), paint(al(0xFFC79A66, .20 * (1 - q)), blur=14 * s)) for q in [((t * 1.3 + n * .25 + j * .1) % 1) for n in range(4)]]; tank(c, X, y, s, t + j, 1, mixc(0xFF241B14, 0xFF070605, i / 2), 0xFFFFC98A)
    c.save(); c.translate(1500, 900); c.rotate(1.2 * sin(t * 5)); c.drawRect(skia.Rect(-12, -430, 12, 200), paint(0xFF0A0705)); p = poly([(-230, -440), (170, -440), (250, -370), (170, -300), (-230, -300)]); c.drawPath(p, paint(0xFFE9DBB8)); c.drawPath(p, paint(0xFF1A120A, stroke=7)); text(c, "GREECE", -16, -326, "big", 122, 0xFF1A120A, "m", 4); c.restore(); c.restore()
def s_sicily(c, t, d):
    k = out(t / d); m = Map3((13.9, lerp(36.6, 37.1, k)), lerp(16, 12.5, k), 52, lerp(-6, 2, k)); m.draw(c, t); 
    for i, (a, b) in enumerate((((10.6, 35.2), (13.4, 37.0)), ((13.2, 34.2), (14.35, 36.95)), ((16.6, 34.6), (15.2, 36.85)))): m.arrow(c, a, b, ease(seg(t, .02 + i * .09, .5 + i * .09)), arch=90, wid=34)
    q = t - .5; r = 500 * out(q / .8) if q > 0 else 0; x, y, z = m.p(14.2, 37.3); r and c.drawOval(skia.Rect(x - r * 1.4, y - r * .7, x + r * 1.4, y + r * .7), paint(al(AMBER, .8 * (1 - q / .8)), stroke=10)); glow(c, (x, y), 420, AMBER, .7 * ease(q / .3)); m.label(c, 14.1, 38.75, "SICILY", t - .35, 170, AMBER)
# ---------------------------------------------------------------- 9 the grave
def quad(w, h, P):
    """Matrix that lays a w x h sheet on the four screen points P (perspective)."""
    A, B = [], []
    for (x, y), (X, Y) in zip(((0, 0), (w, 0), (w, h), (0, h)), P): A += [[x, y, 1, 0, 0, 0, -X * x, -X * y], [0, 0, 0, x, y, 1, -Y * x, -Y * y]]; B += [X, Y]
    return skia.Matrix.MakeAll(*[float(v) for v in np.linalg.solve(np.array(A, float), np.array(B, float))], 1.)
def s_grave(c, t, d):
    c.drawPaint(paint(shader=lin((0, 0), (0, 620), [0xFF0A1622, 0xFF27414C, 0xFFB4703A], [0, .7, 1]))); glow(c, (1420, 560), 620, 0xFFFFB45A, .5); k = ease(t / d); c.save(); cam(c, 960, 560 + 70 * k, 1.03 + .16 * k); c.drawRect(skia.Rect(-100, 520, 2100, 640), paint(0xFF1A1A1B)); c.drawRect(skia.Rect(-100, 516, 2100, 526), paint(0x80FFC27A))
    for i, (x, h, w) in enumerate(((150, 420, 62), (330, 500, 70), (1610, 470, 68), (1790, 390, 60), (560, 300, 44), (1390, 280, 42))): sw = 9 * sin(t * 1.1 + i); body(c, smooth([(x - w * .5, 600), (x - w + sw * .2, 470), (x - w * .55 + sw * .6, 600 - h * .72), (x + sw, 600 - h), (x + w * .55 + sw * .6, 600 - h * .72), (x + w + sw * .2, 470), (x + w * .5, 600)]), 0xFF070C0F, 0xFFFFB45A, (1 if x < 1400 else -1, -.3), 9, 5, .5)
    c.drawPath(poly([(-100, 610), (2100, 610), (2100, 1300), (-100, 1300)]), paint(shader=lin((0, 610), (0, 1100), [0xFF2A221A, 0xFF0C0B0A]))); g = np.random.default_rng(6)
    for q in g.random((240, 4)): x, y = q[0] * 2100 - 80, 630 + 500 * q[1] ** 1.4; h = 12 + 34 * q[1]; c.drawPath(smooth([(x, y), (x + 3, y - h * .6), (x + 8 * sin(t * 1.6 + x * .01) + 5, y - h)], False), paint(mixc(0xFF1D2A20, 0xFF6A5630, q[2] * .5), stroke=2.5))
    P = [(700, 690), (1220, 690), (1400, 1010), (520, 1010)]; c.drawPath(poly([(520, 1010), (1400, 1010), (1396, 1052), (524, 1052)]), paint(0xFF1B1D1F)); c.drawPath(poly(P), paint(0xFF000000, blur=18)); M = quad(880, 900, P)
    c.save(); c.concat(M); c.drawRect(skia.Rect(0, 0, 880, 900), paint(shader=lin((0, 0), (880, 900), [0xFF8E9290, 0xFF5E6466, 0xFF3C4246]))); c.drawRect(skia.Rect(26, 26, 854, 874), paint(0x50FFFFFF, stroke=4)); text(c, "WILLIAM MARTIN", 440, 260, "serif", 76, 0xFF14181A, "m"); text(c, "DIED 24 APRIL 1943", 440, 380, "serif", 56, 0xFF1C2224, "m"); a = ease((t - .9) / .8); 
    if a > 0: e = .75 + .25 * sin(t * 3.4); p = skia.Paint(AntiAlias=True, Color=al(AMBER, a * e), StrokeWidth=7, Style=skia.Paint.kStroke_Style, PathEffect=skia.DashPathEffect.Make([34, 22], -t * 40)); c.drawRect(skia.Rect(110, 540, 770, 740), paint(al(AMBER, .16 * a * e))); c.drawRect(skia.Rect(110, 540, 770, 740), p); text(c, "?", 440, 712, "big", 200, AMBER, "m", a=a)
    c.restore(); X, Y = 1290, 960
    for i, (dx, dy) in enumerate(((0, 0), (34, 12), (-26, 18), (12, 34), (52, 36))): c.drawPath(smooth([(X + dx, Y + dy), (X + dx + 60, Y + dy + 44), (X + 150, Y + 84)], False), paint(0xFF263A22, stroke=5)); [c.drawCircle(X + dx + 11 * cos(a * 1.26 + i), Y + dy + 8 * sin(a * 1.26 + i), 9, paint(0xFFE9DFCB)) for a in range(5)]; c.drawCircle(X + dx, Y + dy, 6, paint(AMBER))
    c.restore(); dust(c, t, 46, 0xFFFFD79A, .55, (16, -14), (1.2, 3.6), 5); fog(c, t, (.6, .5, .4), .3, (520, 800), 18); title(c, "SECRET FOR 50 YEARS", 960, 210, t - 2.35, 170, CREAM, "m")
