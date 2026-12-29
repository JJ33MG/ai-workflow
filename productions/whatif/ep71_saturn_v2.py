"""What If 71 (29 Dec 2026): "What if Saturn took the Moon's place?"   World: a camp by a mountain lake at night, and space. Slow, wide, quiet; then the bill.
Numbers and sources: physics_saturn.py. Commands: see episode.py and NIEUWE_STIJL.md."""
import sys
from episode import *
import physics_saturn as P
P.check(); NAME = "saturn"
N = dict(wide=f"{P.WIDER:.0f}×", rings="1/5", bright="5,000×", mass=f"{P.EARTHS:.0f} EARTHS", month=f"{P.MONTH:.1f} days", pull=f"{round(P.PULL, -2):,.0f}×", tide=f"{P.TIDE / 1000:.0f} km")
LINES = [("hook", "What if Saturn took the Moon's place?", 0),
         ("b1", "Same distance as our Moon. But thirty-five times wider.", .15),
         ("b2", "And its rings would stretch across a fifth of the whole sky.", .1),
         ("b3", "Forget dark nights. A full Saturn shines five thousand times brighter than a full Moon. Midnight looks like a cloudy day.", .1),
         ("b4", "Sounds lovely. But Saturn weighs as much as ninety-five Earths. So it doesn't circle us. We circle it.", .2),
         ("b5", "One lap takes less than three days. That's your new month.", .1),
         ("b6", "And the tides? It pulls almost eight thousand times harder than the Moon.", .1),
         ("b7", "On paper, the sea piles up four kilometres high. Higher than Mount Fuji.", .1),
         ("outro", "Which what if next? Subscribe for tomorrow's what if.", .35)]
WARM = (255, 222, 170); NIGHT = ((12, 16, 52), (76, 66, 124)); DAY_ = ((70, 104, 160), (206, 196, 196))
def ASSETS(): A["s"] = Saturn(); A["m"] = moon_tex(700); A["e"] = earth_tex(900, 25, 10); A["st"] = Stars(300, 4); A["cp"] = Camp(); A["cl"] = [cloud_img(i) for i in range(3)]
def heaven(c, t, k=0.0, hor=1180):
    a, b = mix(NIGHT[0], DAY_[0], k), mix(NIGHT[1], DAY_[1], k); c.drawPaint(shade(lin((0, -100), (0, hor), [rgb(a), rgb(mix(a, b, .5)), rgb(b)], [0, .55, 1]))); A["st"].draw(c, t, a=1 - k) if k < .98 else None; return a, b
def camp(c, t, a, b, k, sx, sy, r, tilt=.30, rot=-14, hor=1180, bank=1500):
    def mir(c): c.save(); c.translate(0, 2 * hor); c.scale(1, -1); A["s"].draw(c, sx, sy + (hor - sy) * .16, r, tilt, rot, a=.34, halo=.3); c.restore()
    A["s"].draw(c, sx, sy, r, tilt, rot); A["cp"].draw(c, t, hor, k, WARM, (a, b), mir, bank)
def me(c, x, y, s, p, t, amb=(.86, .84, 1), **kw): c.save(); c.translate(x, y); c.scale(s, s); c.drawPath(oval(20, 2, 120, 16), fill((8, 12, 34), 120)); explorer(c, p, t, amb=amb, rim=WARM, rim_a=.95, **kw); c.restore()
def hook_a(c, t, T):
    u = t / T; cam2(c, t, 2 + 6 * max(0, 1 - t * 2), 2 - 4 * u, 1.0 + .07 * u, cy=1300); a, b = heaven(c, t, .12); camp(c, t, a, b, .10, 560, 850 - 60 * ease(u), 236 + 10 * u, .32, -16)
    c.save(); c.translate(260, 1660); c.scale(.95, .95); tent(c, .9 + .1 * math.sin(t * 7)); c.restore()
    me(c, 700, 1800, 1.12, pose("hk", [(.5, dict(Lx=-128, Ly=-206)), (1.0, dict(Rx=112, Ry=-250, eR=1)), (1.7, dict(head=8))], T, dict(Lx=-110, Ly=-250, Rx=122, Ry=-196, open=1, brow=1, eye=1.12, lx=-.4, ly=-1, head=-6, fLx=-62, fRx=62))(t), t); c.restore(); num(c, "SATURN", "where the Moon used to be", t + .30, 330, SUNNY, 190)
def size(c, t, T):
    """Moon and Saturn at the same distance, same scale: 1737 against 60268 km."""
    u = t / T; cam2(c, t, 1.5, -3 + 5 * u, 1.0); c.drawPaint(fill((4, 5, 18))); A["st"].draw(c, t, dx=-t * 20); k = ease((t - 1.35) / 1.1); r = 520; q = r * P.RM / P.RS; z = lerp(9.5, 1.0, k); mx, my = 170, 690
    c.save(); c.translate(lerp(540, mx, k), lerp(1000, my, k)); c.scale(z, z); c.translate(-mx, -my); A["s"].draw(c, 740, 1120, r, .26, -16) if k > .01 else None; globe(c, A["m"], mx, my, q, (255, 244, 220), .3); c.restore()
    if k > .9: j = ease((k - .9) / .1); c.drawPath(oval(mx, my, 46), pen(5, SUNNY, 230 * j)); small(c, "our Moon", mx + 20, my + 100, 50, w="ExtraBold", a=j)
    c.restore(); num(c, "384,400 km", "just as far as our Moon", t - .1, 400, CREAM, 150) if t < 1.75 else num(c, N["wide"], "wider than our Moon", t - 1.9, 400, SUNNY, 230)
def rings(c, t, T):
    """The whole sky from horizon to horizon as an arc of 180 degrees; the rings take 39 of them."""
    u = t / T; cam2(c, t, 1.5, 2 - 4 * u, 1.0 + .05 * u, cy=1500); a, b = heaven(c, t, .06, 1500); hor = 1500; R = 372; ox, oy = 540, hor - 6; half = math.radians(P.RINGS / 2); g = ease((t - .3) / 1.1)
    camp(c, t, a, b, .06, 540, 980, 1.0, hor=hor, bank=1640) if False else A["cp"].draw(c, t, hor, .06, WARM, (a, b), None, 1690)
    pt = lambda q: (ox + R * math.sin(q), oy - R * math.cos(q)); A["s"].draw(c, *pt(0), R * math.sin(half) / 2.27, .30, 0, halo=.5)
    arc = [pt(math.radians(v)) for v in range(-90, 91, 3)]; n = max(2, int(len(arc) * g)); c.drawPath(curve(arc[:n]), pen(5, (255, 255, 255), 130, PathEffect=skia.DashPathEffect.Make([16, 14], 0)))
    if g > .99:
        h = ease((t - 1.5) / .5)
        for i in range(5): q0, q1 = -math.pi / 2 + i * math.pi / 5 + .03, -math.pi / 2 + (i + 1) * math.pi / 5 - .03; c.drawPath(curve([(ox + (R + 112) * math.sin(q0 + (q1 - q0) * j / 8), oy - (R + 112) * math.cos(q0 + (q1 - q0) * j / 8)) for j in range(9)]), pen(26 if i == 2 else 16, SUNNY if i == 2 else (150, 156, 210), 255 * clamp(h * 5 - i) * (1 if i == 2 else .7)))
        for s_ in (-1, 1): c.drawPath(poly([(ox, oy), pt(s_ * half)], False), pen(4, SUNNY, 150 * h))
    me(c, 540, 1660, .74, pose("ri", [(.8, dict(Lx=-134, Ly=-170, Rx=134, Ry=-170)), (1.8, dict(Lx=-118, Ly=-236, Rx=118, Ry=-236)), (2.8, dict(head=8))], T, dict(Lx=-60, Ly=-150, Rx=60, Ry=-150, ly=-1, open=.7, brow=1, fLx=-60, fRx=60))(t), t); c.restore(); num(c, N["rings"], "of the sky, horizon to horizon", t - 1.7, 400, SUNNY, 230)
def owl(c, t):
    """An owl on a branch who had plans for the night. Foot on (0, 0), 200 high."""
    tube(c, (-150, 12), (220, 2), 15, 12, (96, 66, 60)); solid(c, oval(0, -88, 70, 92), (150, 104, 84)); c.drawPath(oval(0, -62, 44, 56), fill((226, 190, 150)))
    for s_ in (-1, 1): solid(c, poly([(s_ * 62, -150), (s_ * 30, -168), (s_ * 58, -214)]), (130, 88, 74)); solid(c, curve([(s_ * 56, -124), (s_ * 82, -60), (s_ * 50, -8), (s_ * 40, -70)], True), (120, 80, 70)); bl = 0 if (t * .9) % 1 > .93 else 1; c.drawCircle(s_ * 29, -128, 28, fill((255, 246, 224))); c.drawCircle(s_ * 29, -128, 19 * bl + 1, fill((255, 186, 60))); c.drawCircle(s_ * 29 + 5 * math.sin(t * 2.4), -128, 9 * bl + 1, fill((24, 18, 34)))
    c.drawPath(poly([(-9, -114), (9, -114), (0, -94)]), fill((250, 170, 70)))
def bright(c, t, T):
    u = t / T; k = ease((t - .9) / .8); cam2(c, t, 1.5, -2 + 3 * u, 1.0 + .06 * u, cy=1400); a, b = heaven(c, t, .10 + .78 * k); q = keys(t, (0, 0.0), (.9, 0.0), (1.7, 1.0)) if False else k
    camp(c, t, a, b, .08 + .84 * k, 560, 880, 250, .32, -14, 1180, 1480); glow(c, 560, 880, 900, (255, 236, 196), .5 * k)
    c.save(); c.translate(230, 1600); c.scale(.85, .85); tent(c, 1 - .8 * k); c.restore(); c.save(); c.translate(930, 1230); c.scale(1.15, 1.15); owl(c, t); c.restore()
    p = pose("br", [(.9, dict(open=.4)), (1.3, dict(Rx=40, Ry=-262, eR=1, lid=.6, lean=-8, open=.5)), (2.6, dict(lid=.1, ly=-.9)), (3.4, dict(Rx=104, Ry=-60, eR=-1, lean=0, mouth=-.5, lx=.8, open=.2)), (4.6, dict(head=8, lx=-.6)), (5.8, dict(head=-8))], T, dict(Lx=-104, Ly=-60, Rx=104, Ry=-60, ly=-.8, brow=.8, fLx=-58, fRx=58)); me(c, 660, 1790, 1.1, p(t), t, amb=mix((.80, .80, 1), (1, .97, .92), k)); c.restore()
    if t < T - 2.6: num(c, N["bright"], "brighter than a full Moon", t - 2.3, 360, SUNNY, 200)
    else: num(c, "00:00", "at night", t - (T - 2.55), 360, CREAM, 230)
def orbit(c, t, T, month=False):
    """Seen from space, sizes true to scale (distance squeezed): the Earth goes round Saturn."""
    u = t / T; cam2(c, t, 1.5, 6 - 8 * u, (1.0 + .06 * u) if not month else 1.02 + .05 * u); c.drawPaint(fill((4, 5, 18))); A["st"].draw(c, t, dx=-t * 14); r = 156; x, y = 540, 1080; rx, ry = 404, 214; w = 1.0 if not month else 2 * math.pi / max(.5, T - 1.0); an = (2.5 + w * t) if not month else 1.9 + w * t; e = r * P.RE / P.RS * 2.6
    path = oval(0, 0, rx, ry); c.save(); c.translate(x, y); c.rotate(-10); c.drawPath(path, pen(4, (255, 255, 255), 90, PathEffect=skia.DashPathEffect.Make([14, 14], 0))); c.restore()
    ex, ey = rx * math.cos(an), ry * math.sin(an); co, si = math.cos(math.radians(-10)), math.sin(math.radians(-10)); X, Y = x + ex * co - ey * si, y + ex * si + ey * co; front = math.sin(an) > 0
    def earth():
        if month: tr = [(x + rx * math.cos(an - j * .06) * co - ry * math.sin(an - j * .06) * si, y + rx * math.cos(an - j * .06) * si + ry * math.sin(an - j * .06) * co) for j in range(16)]; [c.drawPath(curve([tr[j], tr[j + 1]]), pen(9 * (1 - j / 16) + 1, (130, 200, 255), 200 * (1 - j / 16))) for j in range(15)]
        globe(c, A["e"], X, Y, e * (1 + .18 * math.sin(an)), a=.8)
    if not front: earth()
    A["s"].draw(c, x, y, r, .34, -10)
    if front: earth()
    small(c, "Earth", X, Y - e - 34, 46, w="ExtraBold") if front or abs(math.cos(an)) > .75 else None; c.restore()
def mass(c, t, T):
    if t < T * .56:                                                           # a balance: one Saturn, a heap of Earths
        u = t / (T * .56); cam2(c, t, 1.5, -2 + 4 * u, 1.0 + .05 * u, cy=1100); c.drawPaint(shade(lin((0, 0), (0, H), [rgb((14, 16, 48)), rgb((44, 40, 92))]))); A["st"].draw(c, t, a=.6); g = lerp(-13, 0, spring(t - .75, 1.0, .35)) if t > .75 else -13; c.save(); c.translate(540, 1000); c.scale(.86, .86); solid(c, poly([(-26, 0), (26, 0), (60, 640), (-60, 640)]), (110, 118, 170)); solid(c, rrect(-200, 630, 200, 676, 20), (90, 96, 150)); ends = []
        for s_ in (-1, 1): ends.append((s_ * 330 * math.cos(math.radians(g)), s_ * 330 * math.sin(math.radians(g))))
        tube(c, ends[0], ends[1], 15, 15, (246, 190, 88)); ball(c, 0, 0, 34, (255, 214, 120)); r = random.Random(4)
        for (ex, ey), who in zip(ends, "SE"):
            [c.drawPath(curve([(ex, ey), (ex + d, ey + 330)]), pen(5, (230, 226, 240), 170)) for d in (-180, 180)]
            if who == "S": A["s"].draw(c, ex, ey + 210, 92, .28, -12, halo=.25)
            else:
                pos = []; rows = [13, 12, 12, 11, 11, 10, 9, 7, 5, 3, 2]
                for j, n in enumerate(rows): pos += [(ex + (i - (n - 1) / 2) * 27 + (j % 2) * 3, ey + 312 - j * 23) for i in range(n)]
                for i, (px, py) in enumerate(pos[:95]): d = clamp((t - i * .008) / .3); c.drawImageRect(A["e"], skia.Rect.MakeXYWH(px - 14, py - 14 - 700 * (1 - d * d), 28, 28), MIP, skia.Paint(Alphaf=clamp(d * 3)))
            solid(c, curve([(ex - 190, ey + 330), (ex + 190, ey + 330), (ex + 130, ey + 384), (ex, ey + 400), (ex - 130, ey + 384)], True), (246, 190, 88), hi=.4)
        c.restore(); c.restore(); num(c, N["mass"], "that's one Saturn", t - 1.3, 400, SUNNY, 146)
    else: orbit(c, t - T * .56, T * .44); num(c, "WE CIRCLE IT", "", t - T * .56 - .5, 400, CREAM, 150)
def month(c, t, T): orbit(c, t, T, True); k = clamp((t - .2) / (T - 1.4)); num(c, f"{P.MONTH * k:.1f} days", "one lap = one month", t - .1, 400, SUNNY, 200)
def tides(c, t, T):
    """The camp again: the lake is a bay now, and it does not stop rising."""
    u = t / T; cam2(c, t, 3 + 6 * u, 2 - 5 * u, 1.02 + .05 * u, cy=1300); a, b = heaven(c, t, .35); A["s"].draw(c, 540, 860, 330, .32, -14, halo=.6); lv = 1560 - 300 * ease(u * 1.05); A["cp"].draw(c, t, 1180, .35, WARM, (a, b), None, 1560); cy = lv
    c.save(); c.translate(270, lv + 34 + 10 * math.sin(t * 2.2)); c.rotate(7 * math.sin(t * 1.9)); c.scale(.9, .9); tent(c, .5); c.restore()
    c.save(); c.translate(730, lv + 120 + 14 * math.sin(t * 2.2 + 1)); c.rotate(-6 * math.sin(t * 1.9)); c.scale(1.2, 1.2); solid(c, oval(0, 0, 170, 46), (246, 190, 88)); solid(c, oval(0, -12, 118, 26), (190, 120, 60)); c.translate(0, 6); p = pose("ti", [(.3, dict(Lx=-130, Ly=-210, Rx=130, Ry=-120)), (.7, dict(Ly=-120, Ry=-210)), (1.1, dict(Ly=-210, Ry=-120)), (1.5, dict(Ly=-120, Ry=-210)), (2.0, dict(Ly=-210, Ry=-120)), (2.5, dict(Ly=-120, Ry=-210)), (3.0, dict(Ly=-210, Ry=-120)), (3.6, dict(Ly=-120, Ry=-210))], T, dict(open=1, brow=1, eye=1.1, bob=30, fLx=-60, fRx=60)); explorer(c, p(t), t, amb=(.92, .9, 1), rim=WARM, rim_a=.95); c.restore()
    water(c, lv + 60, t * 1.7, (26, 76, 124), (140, 190, 214), 26, .96, 900); c.restore(); num(c, N["pull"], "the pull of the Moon", t - 1.9, 360, CORAL, 210)
def fuji(c, t, T):
    """Same scale: Mount Fuji 3776 m, the paper tide 4.1 km."""
    u = t / T; cam2(c, t, 2, -2 + 4 * u, 1.0 + .05 * u, cy=1200); a, b = heaven(c, t, .5, 1640); A["s"].draw(c, 800, 720, 200, .30, -16); base = 1660; m = .205; top = base - 3776 * m; xs = [0, 90, 190, 310, 450, 600]; ys = [0, 60, 210, 390, 580, 3776 * m]
    prof = [(540 - x, top + y) for x, y in zip(xs, ys)][::-1] + [(540 + x, top + y) for x, y in zip(xs, ys)][1:]; prof[len(xs) - 1] = (540, top + 12); body = curve(prof); body.lineTo(1300, base + 400); body.lineTo(-200, base + 400); body.close(); c.drawPath(body, shade(lin((200, 0), (900, 0), [rgb((132, 146, 196)), rgb((84, 96, 152)), rgb((44, 50, 100))], [0, .45, 1]))); c.save(); c.clipPath(body, True)
    c.drawPath(poly([(200, top - 40), (880, top - 40), (760, top + 250), (690, top + 190), (640, top + 290), (580, top + 200), (530, top + 310), (470, top + 200), (420, top + 280), (370, top + 200), (300, top + 250)]), shade(lin((330, 0), (760, 0), [rgb((255, 246, 232)), rgb((206, 212, 240)), rgb((130, 140, 196))], [0, .5, 1]))); c.restore()
    small(c, "Mount Fuji", 235, top + 60, 50, w="ExtraBold"); small(c, "3.8 km", 235, top + 120, 50, w="ExtraBold")
    lv = lerp(base, base - P.TIDE * m, ease((t - .3) / (T - 1.5))); water(c, lv, t * 1.5, (24, 84, 134), (150, 200, 220), 14, .80, 1500); x = 960; c.drawPath(curve([(x, base), (x, lv)]), pen(8, SUNNY)); [c.drawPath(curve([(x - 26, y), (x + 26, y)]), pen(8, SUNNY)) for y in (base, lv)]
    c.save(); c.translate(560, lv + 26 + 8 * math.sin(t * 2.4)); c.rotate(5 * math.sin(t * 2)); c.scale(.62, .62); solid(c, oval(0, 0, 170, 46), (246, 190, 88)); solid(c, oval(0, -12, 118, 26), (190, 120, 60)); explorer(c, pose("fu", [(.6, dict(ly=.9)), (1.6, dict(ly=.2, lx=-.8)), (2.6, dict(lx=.8, open=.7)), (3.4, dict(Lx=-120, Ly=-230, Rx=120, Ry=-230))], T, dict(Lx=-120, Ly=-90, Rx=120, Ry=-90, brow=1, open=.4, bob=24))(t), t, amb=(.92, .9, 1), rim=WARM, rim_a=.95); c.restore(); c.restore(); num(c, N["tide"], "of water, on paper", t - 1.5, 330, CREAM, 220)
def outro(c, t, T):
    u = t / T; cam2(c, t, 1.5, 2 - 3 * u, 1.0 + .05 * u, cy=1300); a, b = heaven(c, t, .16); camp(c, t, a, b, .14, 560, 900, 250, .32, -16); c.save(); c.translate(250, 1660); c.scale(.95, .95); tent(c, .9 + .1 * math.sin(t * 7)); c.restore()
    me(c, 700, 1800, 1.12, pose("ou", [(.1, dict(Rx=112, Ry=-250, eR=1, mouth=1)), (.5, dict(Rx=134, Ry=-240)), (.85, dict(Rx=106, Ry=-256)), (1.2, dict(Rx=134, Ry=-240, head=-6)), (1.6, dict(Rx=108, Ry=-252, head=4))], T, dict(brow=.6, Lx=-104, Ly=-60, fLx=-58, fRx=58))(t), t); c.restore(); ending(c, t)
def shots(at, total):
    s = {k: x[0] for k, x in at.items()}
    return [(0, hook_a), (s["b1"], size), (s["b2"], rings), (s["b3"], bright), (s["b4"], mass), (s["b5"], month), (s["b6"], tides), (s["b7"], fuji), (s["outro"], outro)]
FX = [("hit", "hook_a", 0, .8, 2.4), ("wind", "size", 1.3, .5, 2.0), ("hit", "size", 1.9, .4, 1.2), ("hit", "rings", 1.7, .4, 1.2), ("wind", "bright", .8, .5, 1.6), ("hit", "bright", 2.3, .4, 1.2), ("hit", "mass", 1.2, .6, 1.4), ("wind", "month", 0, .6, 2.8), ("wind", "tides", 0, .8, 3.0), ("hit", "tides", 1.9, .6, 1.8), ("wind", "fuji", .2, .6, 2.6), ("hit", "fuji", 1.5, .5, 1.4), ("wind", "outro", 0, .25, 1.4)]
if __name__ == "__main__": main(sys.modules[__name__])
