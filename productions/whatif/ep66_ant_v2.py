"""What If 66 in the new style (31 Dec 2026): "What if every ant on Earth merged into one giant ant?"   World: San Francisco Bay in golden evening light, fog, the red bridge.
Ant, bridge, and giant human are drawn at one true scale per picture. Numbers and sources: physics_ant_v2.py, physics_ant_giant.py. Commands: episode.py."""
import sys
from episode import *
import physics_ant_v2 as P
P.check(); NAME = "giantant"
N = dict(per=f"{P.PER:.1f} million", mt=f"{P.MT:.0f} million t", long=f"{P.L / 1000:.1f} km", back="> 500 m", load=f"{round(P.LOAD[0], -5):,.0f}×", neck="5,000×", giant=f"{P.GIANT / 1000:.0f} km", dog=f"{round(sum(P.DOG) / 2, -1):.0f} cm")
LINES = [("hook", "What if every ant on Earth merged into one giant ant?", 0),
         ("a1", "There are twenty quadrillion of them. Two point four million for every person.", .1),
         ("a2", "Together, they weigh a fifth of what all humans weigh.", .1),
         ("a3", "And the giant is one point six kilometres long. Longer than the main span of the Golden Gate Bridge.", .1),
         ("a4", "Its back is over five hundred metres up. Twice as high as the bridge's towers.", .1),
         ("a5", "So, time to run? No. It can't take a single step.", .15),
         ("a6a", "It's two hundred thousand times longer than a real ant.", 0),
         ("a6b", "So every joint carries two hundred thousand times the load.", 0),
         ("a7", "A real ant's neck snaps at five thousand.", .8),
         ("a8", "But now merge all humans the same way. You get one giant, three kilometres tall.", .15),
         ("a9", "And next to that giant, the ant is the size of a small dog.", .3),
         ("outro", "Which what if next? Subscribe for tomorrow's what if.", .35)]
RUST, GAST, FARC, GOLD = (168, 66, 46), (84, 38, 50), (96, 42, 50), (255, 206, 130)
REDB = (214, 78, 52); AMB = (1, .95, .92); LM = P.L                          # the ant in metres
SKY = EVE = ((52, 66, 138), (232, 132, 122), (255, 216, 152)); DAY = ((44, 104, 184), (134, 192, 226), (255, 236, 206))   # the giant human gets a new morning
# ---------------------------------------------------------------- the ant, 1000 units long, feet on y = 0
def blob(c, x, y, w, h, rot, col, rim=.7):
    """One plate of the body (x, y up from the ground): lit form, a glossy streak and a gold edge."""
    c.save(); c.translate(x, -y); c.rotate(-rot); solid(c, oval(0, 0, w / 2, h / 2), col, hi=.42, lo=.55); k = min(w, h)
    c.drawPath(curve([(-w * .32, -h * .24), (-w * .10, -h * .36), (w * .16, -h * .34)]), pen(k * .07, (255, 236, 214), 110, MaskFilter=blur(k * .03)))
    if rim: c.drawArc(skia.Rect.MakeLTRB(-w / 2 + 1, -h / 2 + 1, w / 2 - 1, h / 2 - 1), 200, 130, False, pen(max(1.2, k * .022), GOLD, 200 * rim))
    c.restore()
def limb(c, pts, rs, col):
    q = [(a, -b) for a, b in pts]
    for (a, b), (r1, r2) in zip(zip(q, q[1:]), rs): tube(c, a, b, r1, r2, col, hi=.4, lo=.55)
STAND = ([((640, 200), (800, 315), (900, 12)), ((550, 190), (570, 335), (500, 12)), ((460, 190), (270, 365), (100, 12))], [((620, 210), (740, 310), (770, 30)), ((550, 200), (620, 320), (630, 30)), ((450, 200), (330, 350), (250, 30))])
FLAT = ([((630, 80), (800, 170), (1020, 10)), ((540, 80), (600, 210), (800, 10)), ((460, 80), (240, 200), (10, 10))], [((620, 90), (740, 200), (920, 20)), ((540, 90), (440, 220), (340, 20)), ((450, 90), (300, 220), (80, 20))])
def ant(c, t, flat=0.0, step=None, jaw=.3, head=0.0, wag=0.0, sad=0.0, bob=None):
    """Side view, looking right, x 0..1000. step = phase of a run; flat 0..1 = on its belly."""
    dy = -130 * flat + (3.5 * math.sin(t * 2.2) if bob is None else bob); up = lambda q: (q[0], q[1] + dy * (q[1] > 60) * (1 if flat < .01 else 0))
    def legs(k): 
        out = []
        for i, (a, b) in enumerate(zip(STAND[k], FLAT[k])):
            j = [(lerp(u[0], v[0], flat), lerp(u[1], v[1], flat)) for u, v in zip(a, b)]; j[0] = up(j[0])
            if step is not None: ph = step + (i + k) * math.pi; d, l = 62 * math.sin(ph), 46 * max(0, math.cos(ph)); j[2] = (j[2][0] + d, j[2][1] + l); j[1] = (j[1][0] + d * .5, j[1][1] + l * .8)
            out.append(j)
        return out
    def leg(j, col, w=1.0): a, b, f = j; s_ = 1 if f[0] > b[0] or f[0] > 700 else -1; limb(c, [a, b, f, (f[0] + 52 * s_, f[1] - 4)], [(23 * w, 15 * w), (13 * w, 8 * w), (7 * w, 4 * w)], col); ball(c, b[0], -b[1], 15 * w, lite(col, .12))
    def feeler(o, col): w = 14 * math.sin(t * 3.1 + o * 2); limb(c, [(hx + 40 + o, hy + 40), (hx + 110 + o, hy + 160 + w), (hx + 205 + o, hy + 100 + w * 2), (hx + 250 + o, hy - 6 + w * 3)], [(8, 9), (8, 10), (10, 7)], col)
    hx, hy = 862, 245 + dy - 14 * sad; [leg(j, FARC, .92) for j in legs(1)]; feeler(-22, FARC)
    c.save(); c.translate(300, -(212 + dy)); c.rotate(-wag); c.translate(-300, 212 + dy); blob(c, 150, 225 + dy, 300, 204, 6, GAST)
    for gx in (85, 150, 215): h = 98 * math.sqrt(max(0, 1 - ((gx - 150) / 150) ** 2)); c0 = 225 + dy + (gx - 150) * .105; c.drawPath(curve([(gx - 18 * (1 - ((q - 5) / 5) ** 2), -(c0 + h * (q - 5) / 5)) for q in range(11)]), pen(5, dark(GAST, .5), 200)); c.drawPath(curve([(gx + 6 - 18 * (1 - ((q - 5) / 5) ** 2), -(c0 + h * (q - 5) / 5)) for q in range(5, 11)]), pen(3, GOLD, 90))
    c.restore(); blob(c, 325, 212 + dy, 76, 42, 0, RUST, 0); blob(c, 328, 245 + dy, 36, 90, 0, RUST); blob(c, 735, 255 + dy, 76, 54, 0, FARC, 0)
    for q in ((445, 240, 206, 122, -8), (545, 255, 176, 112, 6), (625, 262, 204, 144, 0)): blob(c, q[0], q[1] + dy, *q[2:], RUST)
    near = legs(0); [blob(c, j[0][0], j[0][1] + 6, 64, 92, 14, RUST, 0) for j in near]; c.save(); c.translate(760, -(252 + dy)); c.rotate(-head); c.translate(-760, 252 + dy)
    for s_, col in ((-1, dark(GAST, .2)), (1, GAST)): c.save(); c.translate(hx + 72, -(hy - 66)); c.rotate(28 + s_ * 20 * jaw); solid(c, curve([(-10, -20), (62, -16), (96, 8), (70, 6), (52, 14), (34, 10), (14, 22), (-12, 18)], True), col, hi=.5); c.restore()
    blob(c, hx, hy, 240, 160, -34, RUST); ex, ey = hx + 16, -(hy + 28); c.save(); c.translate(ex, ey); c.rotate(24); solid(c, oval(0, 0, 30, 39), (30, 20, 34), hi=.35); c.restore(); c.drawPath(oval(ex - 9, ey - 13, 9, 11), fill((255, 244, 226), 235)); c.drawCircle(ex + 9, ey + 11, 4, fill((255, 220, 180), 170))
    if sad: c.drawPath(curve([(ex - 44, ey - 30 + 8 * sad), (ex - 6, ey - 52), (ex + 34, ey - 50 - 14 * sad)]), pen(11, dark(RUST, .5), 255 * clamp(sad)))
    feeler(0, RUST); c.restore(); [leg(j, RUST) for j in near]
def front(c, t, jaw=.5, lift=0.0, stomp=0.0, sad=0.0, sway=0.0):
    """Seen head-on, same units: head 200 wide, feet on y = 0. lift: the left front foot off the ground."""
    b = 4 * math.sin(t * 2) ; f = lambda s_, hip, knee, foot, w, col: (limb(c, [(s_ * hip[0], hip[1] + b), (s_ * knee[0], knee[1] + b * .6), (s_ * foot[0], foot[1])], [(26 * w, 18 * w), (16 * w, 9 * w)], col), ball(c, s_ * knee[0], -(knee[1] + b * .6), 18 * w, lite(col, .1)))
    for s_ in (-1, 1): f(s_, (50, 190), (250, 372), (420, 26), .85, FARC); f(s_, (60, 195), (300, 338), (330, 14), .95, dark(RUST, .22))
    blob(c, 0, 250 + b, 210, 200, 0, GAST); blob(c, 0, 262 + b, 170, 150, 0, dark(RUST, .15)); L = lift * 60
    f(1, (62, 205), (205, 322), (226, 0), 1.1, RUST); f(-1, (62, 205), (215 + 10 * lift, 326 + L * .8), (240 + 14 * lift, L), 1.1, RUST)
    c.save(); c.translate(sway * 14, -(238 + b)); c.rotate(sway * 5)
    for s_ in (-1, 1): w = 10 * math.sin(t * 3 + s_); limb(c, [(s_ * 34, 42), (s_ * 66, 158 + w), (s_ * 140, 128 + w), (s_ * 176, 40 + 2 * w)], [(8, 9), (8, 10), (10, 6)], RUST)
    for s_ in (-1, 1): c.save(); c.translate(s_ * 40, 62); c.rotate(-s_ * 26 * jaw); solid(c, curve([(s_ * 26, -20), (s_ * 34, 20), (s_ * 14, 62), (-s_ * 30, 82), (-s_ * 14, 58), (-s_ * 20, 44), (-s_ * 4, 34), (-s_ * 10, 16), (-s_ * 12, -14)], True), GAST, hi=.5); c.restore()
    h = curve([(0, -80), (56, -88), (98, -56), (100, 0), (74, 56), (30, 80), (-30, 80), (-74, 56), (-100, 0), (-98, -56), (-56, -88)], True); solid(c, h, RUST, hi=.42, lo=.5); c.drawPath(h, pen(3.5, GOLD, 150)); c.drawPath(curve([(-60, -62), (-30, -72), (4, -70)]), pen(9, (255, 236, 214), 120, MaskFilter=blur(3))); solid(c, curve([(-26, 40), (26, 40), (34, 74), (-34, 74)], True), dark(RUST, .3))
    for s_ in (-1, 1):
        c.save(); c.translate(s_ * 74, -14); c.rotate(s_ * 14); solid(c, oval(0, 0, 24, 34), (30, 20, 34), hi=.35); c.drawPath(oval(-8, -12, 8, 10), fill((255, 244, 226), 235)); c.restore()
        a, d = (-1, 1) if sad > .5 else (1, -1); c.drawPath(curve([(s_ * 98, -58 + 14 * a * -1), (s_ * 70, -60), (s_ * 42, -56 + 16 * a)]), pen(10, dark(RUST, .55)))
    c.restore()
# ---------------------------------------------------------------- the bay
def heaven(c, t, hor, sx=800, sy=None, k=1.0):
    c.drawPaint(shade(lin((0, -60), (0, hor), [rgb(SKY[0]), rgb(SKY[1]), rgb(SKY[2])], [0, .62, 1]))); sun(c, sx, sy or hor - 170, 74); [cloud(c, A["cl"][i], x + 9 * t, hor - y, w, .85) for i, (x, y, w) in enumerate(((150, 560, 520), (930, 700, 430), (560, 420, 380)))]
def hills(c, y, k=1.0, dx=0):
    for d, h, col in ((0, 1.0, (150, 104, 138)), (3, .62, (112, 78, 122))): c.drawPath(curve([(x, y - k * h * (110 + 70 * math.sin(x * .0042 + d + dx) + 34 * math.sin(x * .013 + d * 2 + dx))) for x in range(-240, 1361, 60)] + [(1360, y + 60), (-240, y + 60)]), shade(lin((0, y - 200 * k), (0, y), [rgb(col), rgb(mix(col, SKY[2], .45))])))
def fog(c, t, y, n=9, s=260, a=.55, v=26, seed=2, col=(255, 226, 204)):
    r = random.Random(seed)
    for i in range(n): x = ((i + r.random()) * 1600 / n + t * v * r.uniform(.6, 1.4)) % 1700 - 300; q = s * r.uniform(.7, 1.4); c.drawImageRect(A["puff"][i % 4], skia.Rect.MakeXYWH(x - q, y - q * .42 + r.uniform(-20, 20), 2 * q, q * .9), MIP, skia.Paint(Alphaf=a, ColorFilter=skia.ColorFilters.Blend(rgb(col), skia.BlendMode.kModulate)))
def bay(c, y, t, amp=8): water(c, y, t, (70, 92, 136), (244, 176, 146), amp, 1, 900, foam=False); r = random.Random(4); [c.drawPath(curve([(x, yy), (x + w, yy)]), pen(4, (255, 226, 180), 120)) for i in range(30) for yy in (y + 24 + 360 * (i / 30) ** 1.4,) for w in (r.uniform(30, 110),) for x in ((r.uniform(0, 1500) + t * 30) % 1500 - 200,)]
def bridge(c, U, side=343):
    """The Golden Gate Bridge from the side, U px a metre, foot of the left tower on (0, 0): span 1,280 m, towers 227 m, road at 67 m."""
    S, H_, D = P.SPAN * U, P.TOWER * U, -67 * U; w = max(1.6, 1.1 * U * 2); cab = lambda x: -(76 + (227 - 76) * ((x - 640) / 640) ** 2) * U; xs = [i * 1280 / 48 for i in range(49)]
    for i in range(1, 48): c.drawPath(curve([(xs[i] * U, cab(xs[i])), (xs[i] * U, D)]), pen(max(1, .8 * U), REDB, 170))
    for a, b in ((-side, 0), (1280, 1280 + side)):
        o = 0 if b == 0 else 1280; e = a if b == 0 else b; c.drawPath(curve([(o * U, -H_), ((o + e) / 2 * U, -(140 * U)), (e * U, D)]), pen(w * 1.6, REDB)); [c.drawPath(curve([(lerp(o, e, q) * U, D), (lerp(o, e, q) * U, -lerp(227, 72, q) * U * (1 - .12 * math.sin(math.pi * q)))]), pen(max(1, .8 * U), REDB, 150)) for q in [j / 13 for j in range(1, 13)]]
    c.drawPath(curve([(x * U, cab(x)) for x in xs]), pen(w * 1.6, REDB)); solid(c, rrect(-side * U, D - 4 * U, S + side * U, D + 5 * U, 1), dark(REDB, .12), light=(0, -1))
    for x in (0, S): solid(c, poly([(x - 11 * U, 0), (x - 7 * U, -H_), (x + 7 * U, -H_), (x + 11 * U, 0)]), REDB, light=(-1, 0)); [c.drawRect(skia.Rect.MakeLTRB(x - 9 * U, -h * U - 3 * U, x + 9 * U, -h * U + 3 * U), fill(dark(REDB, .3))) for h in (95, 135, 172, 205)]; solid(c, rrect(x - 22 * U, -10 * U, x + 22 * U, 8 * U, 3), (150, 130, 140))
def ruler(c, x0, y0, x1, y1, a=1.0, w=8):
    dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy) or 1; nx, ny = -dy / L * 28, dx / L * 28
    for col, ww, al in (((40, 20, 50), w + 6, 120), (SUNNY, w, 255)): [c.drawPath(curve(q), pen(ww, col, al * a)) for q in ([(x0, y0), (x1, y1)], [(x0 - nx, y0 - ny), (x0 + nx, y0 + ny)], [(x1 - nx, y1 - ny), (x1 + nx, y1 + ny)])]
def me(c, x, y, s, p, t, shadow=True, **kw):
    c.save(); c.translate(x, y); c.scale(s, s); c.drawPath(oval(0, 2, 120, 15), fill((40, 16, 40), 110)) if shadow else None; o = explorer(c, p, t, amb=kw.pop("amb", AMB), rim=(255, 220, 160), rim_a=.95, **kw); m = c.getTotalMatrix(); o["R"], o["L"] = xy(m, *o["R"]), xy(m, *o["L"]); c.restore(); return o
def ASSETS():
    A["cl"] = [cloud_img(i, col=(255, 236, 222), low=(206, 140, 160)) for i in (1, 2, 4)]; A["puff"] = [puff_img(i) for i in range(4)]
    A["ai"] = [picture(1240, 420, lambda c, k=k: (c.translate(-560, -14), ant(c, 0, step=k * math.pi / 3)), .20) for k in range(6)]; A["pp"] = [picture(260, 470, lambda c, k=k: person(c, {**REST, "Lx": -110, "Ly": -200, "Rx": 110, "Ry": -200, "open": .4}, 1, k, k), .3) for k in range(5)]
    def pts(draw, w, h, n, seed):
        im = picture(w, h, draw, .25).toarray(colorType=skia.kRGBA_8888_ColorType)[..., 3]; ys, xs = np.nonzero(im > 128); r = np.random.default_rng(seed); i = r.choice(len(xs), n); q = np.stack([xs[i] * 4.0 - w / 2, ys[i] * 4.0 - h], 1); return q[np.argsort(-q[:, 1] + r.uniform(-60, 60, n))]
    A["shape"] = pts(lambda c: (c.translate(-560, 0), ant(c, 0)), 1300, 460, 1500, 3); A["human"] = pts(lambda c: explorer(c, {**REST}, 0), 420, 520, 1100, 4)
def at_(c, cam, x, y, z, f, rot=0, scale=1.0): Street._at(c, cam, x, y, z, f, 0, rot, scale)
class Deck:
    """On the bridge, in the middle of the road; the tower 420 m away, the ant 960 m away (metres, true perspective)."""
    TZ, AZ = 420, 960
    def draw(s, c, cam, t, things=(), beast=None, splash=None):
        hor = cam.hor; heaven(c, t, hor, 860, hor - 90); hills(c, hor + 14, .8); y = cam.at(0, 0, 3000 * M)[1]; c.drawRect(skia.Rect.MakeLTRB(-200, hor + 8, W + 200, H + 200), shade(lin((0, hor), (0, hor + 400), [rgb((250, 190, 150)), rgb((86, 96, 146))])))
        k = 1400 * cam.zoom / (s.AZ * M) * LM * M / 1000; q = cam.at(0, -67 * M, s.AZ * M); fog(c, t, hor - 6, 8, 230, .5, 18, 3)
        c.save(); c.translate(q[0], q[1]); c.scale(k, k); beast(c) if beast else None; c.restore()
        if splash: splash(c, lambda x, y: (q[0] + x * k, q[1] - y * k), k)
        fog(c, t, hor + 26, 9, 250, .62, 34, 7); P_ = lambda x, y, z: cam.at(x * M, y * M, z * M)[:2]; zs = [-3, -1.5, 0, 2, 4, 7, 11, 16, 24, 36, 54, 80, 120, 180, 260, 340, s.TZ]; zs = [z for z in zs if z * M > cam.z + 60]; cab = lambda z: 3 + 149 * ((z + 220) / 640) ** 2
        for z in (s.TZ,):                                                      # the tower: two legs and four beams
            for x in (-13.7, 13.7): a, b = P_(x - 5, 152, z), P_(x + 5, -67, z); solid(c, skia.Path().addRect(skia.Rect.MakeLTRB(min(a[0], b[0]), a[1], max(a[0], b[0]), b[1])) or rrect(a[0], a[1], b[0], b[1], 1), REDB, light=(-1, 0))
            for h, d in ((146, 11), (112, 9), (76, 9), (38, 9)): a, b = P_(-12, h, z), P_(12, h - d, z); solid(c, rrect(a[0], a[1], b[0], b[1], 2), dark(REDB, .14), light=(0, -1))
        far, near = zs[-1], zs[0]; road = lambda x0, x1, col, h=0: c.drawPath(poly([P_(x0, h, far), P_(x1, h, far), P_(x1, h, near), P_(x0, h, near)]), fill(col))
        c.drawPath(poly([P_(-9.4, 0, far), P_(9.4, 0, far), P_(9.4, 0, near), P_(-9.4, 0, near)]), shade(lin((0, hor), (0, H), [rgb((206, 152, 150)), rgb((120, 100, 130)), rgb((82, 70, 102))], [0, .3, 1])))
        for q_ in (-1, 1): road(q_ * 9.4, q_ * 13.7, (226, 178, 160)); road(q_ * 9.4, q_ * 9.75, dark(REDB, .35))
        for lane in (-6.3, -3.15, 3.15, 6.3):
            for i in range(26):
                z0 = near + i * 7 - 0; 
                if z0 > near - .1: c.drawPath(poly([P_(lane - .07, 0, z0 + .2), P_(lane + .07, 0, z0 + .2), P_(lane + .07, 0, z0 + 3), P_(lane - .07, 0, z0 + 3)]), fill((255, 240, 220), 190))
        road(-.14, -.04, SUNNY); road(.04, .14, SUNNY)
        for q_ in (-1, 1):                                                     # railing, hangers, the big cable
            c.drawPath(poly([P_(q_ * 13.7, 1.25, z) for z in zs] + [P_(q_ * 13.7, 1.05, z) for z in zs[::-1]]), fill(REDB)); c.drawPath(poly([P_(q_ * 13.7, .25, z) for z in zs] + [P_(q_ * 13.7, .05, z) for z in zs[::-1]]), fill(dark(REDB, .2)))
            for i in range(90):
                z = near + i * 1.1; a, b = P_(q_ * 13.7, 1.15, z), P_(q_ * 13.7, .1, z); ww = cam.at(0, 0, z * M)[2] * 16; ww > .8 and c.drawPath(curve([a, b]), pen(ww, REDB, 230))
            for i in range(27): z = 1 + i * 15.24; a, b = P_(q_ * 13.7, cab(z), z), P_(q_ * 13.7, 1, z); c.drawPath(curve([a, b]), pen(max(1.4, cam.at(0, 0, z * M)[2] * 22), dark(REDB, .1)))
            c.drawPath(poly([P_(q_ * 13.7, cab(z) + .46, z) for z in zs] + [P_(q_ * 13.7, cab(z) - .46, z) for z in zs[::-1]]), shade(lin((0, 300), (0, hor), [rgb(lite(REDB, .2)), rgb(REDB)])))
        for z, f in sorted(things, key=lambda q: -q[0]): f(c)
DK = Deck()
def runner(x, z, who, T, t, hop=1.0):
    """One of the people running towards us."""
    def f(c, cam): ph = t * 11 + who * 1.7; h = 26 * abs(math.sin(ph)); p = {**pose(f"rn{who}{T:.2f}", [(k * .3 + .05 * who, dict(Lx=-110 + 20 * (k % 2), Ly=-190 - 40 * (k % 2), Rx=112 - 20 * (k % 2), Ry=-230 + 40 * (k % 2))) for k in range(int(T / .3) + 2)], T, dict(Lx=-110, Ly=-200, Rx=110, Ry=-200, open=1, brow=1))(t), "fLy": -50 * max(0, math.sin(ph)), "fRy": -50 * max(0, -math.sin(ph))}; Street.shadow(c, cam, x, 0, z); at_(c, cam, x, h, z, lambda c: person(c, p, t, who, who, AMB), 4 * math.sin(ph))
    return f
def flee(name, T, t, seed=0):
    ph = t * 11.5; r = random.Random(seed); ks = [(k * .28, dict(Lx=-r.uniform(96, 128), Ly=-r.uniform(150, 236), Rx=r.uniform(96, 128), Ry=-r.uniform(150, 236), head=r.uniform(-9, 9))) for k in range(int(T / .28) + 2)]
    return {**pose(name, ks, T, dict(open=1, brow=1, eye=1.12, lx=-.2, ly=-.2, Lx=-112, Ly=-216, Rx=116, Ry=-190))(t), "fLy": -56 * max(0, math.sin(ph)), "fRy": -56 * max(0, -math.sin(ph))}, 26 * abs(math.sin(ph))
def geysers(c, pos, k, e, x0, seed=5, n=40):
    """The water a landing foot throws up; e = seconds since."""
    if not 0 < e < 3: return
    r = random.Random(seed); x, y = pos(x0, 0)
    for i in range(n): a = r.uniform(-2.5, -.64); v = r.uniform(120, 420); q = e * 1.1; px, py = x + math.cos(a) * v * q, y + math.sin(a) * v * q + 210 * q * q; s_ = r.uniform(22, 64) * (.5 + .6 * q); al = 235 * clamp((2.4 - e) * .9); py < y + 40 and c.drawCircle(px, py, s_, shade(rad((px - s_ * .3, py - s_ * .4), s_ * 1.5, [rgb((255, 250, 242), al), rgb((250, 214, 200), al * .75), rgb((220, 170, 180), 0)], [0, .5, 1])))
# ---------------------------------------------------------------- shots
def hook_a(c, t, T):
    u = t / T; hit = .0; cam = Cam(0, 1.9 * M, -4.7 * M, 1240, 1.0 + .05 * ease(u), -2.5 + 4 * u, shake(t - .0, 30)); 
    if t > 1.7: q = shake(t - 1.7, 34); cam.shake = q
    cam.begin(c); L = clamp((t - .75) / .55) if t < 1.45 else 1 - clamp((t - 1.45) / .25) ** 2; o = [(z * M, lambda c, f=runner(x * M, z * M, w, T, t): f(c, cam)) for x, z, w in ((-3.6, 5.2 - t * 1.5, 1), (3.4, 6.5 - t * 1.6, 3), (-1.6, 11 - t * 1.7, 2), (1.7, 13 - t * 1.4, 4), (-5.2, 14 - t * 1.4, 0))]
    o += [(z * M, lambda c, x=x, z=z, col=col: (Street.shadow(c, cam, x * M, 0, z * M, 250), at_(c, cam, x * M, 0, z * M, lambda c: car_front(c, col, t)))) for x, z, col in ((-4.7, 20, (72, 160, 206)), (4.8, 17, (246, 196, 84)), (-7.8, 30, (232, 236, 240)), (1.6, 34, (96, 176, 132)))]
    p, h = flee("hk", T, t, 5); o.append((40, lambda c: (Street.shadow(c, cam, 20, 0, 40, 150), at_(c, cam, 20, h, 40, lambda c: explorer(c, p, t, amb=AMB, rim=GOLD, rim_a=.95), 3 * math.sin(t * 11.5), 1.12))))
    DK.draw(c, cam, t, o, lambda c: front(c, t, .35 + .65 * abs(math.sin(t * 3.2)), L, sway=math.sin(t * 2.1)), lambda c, pos, k: (geysers(c, pos, k, t + .25, 226, 5), geysers(c, pos, k, t - 1.68, -240, 6))); c.restore()
    solid_text(c, "GIANT ANT", 540, 330, 170, CREAM, fit=900, sy=1 + .1 * jolt(t + .02)); small(c, "every ant on Earth in one", 540, 424, 66, w="ExtraBold", fit=900)
def swarm(c, t, T):
    """They come from everywhere."""
    u = t / T; cam = Cam(0, 2.6 * M, -6.4 * M + 120 * u, 1010, 1.0, 2 - 4 * u); cam.begin(c); heaven(c, t, 1010, 830, 860); hills(c, 1030, 1.0, 1); g = lambda z: cam.at(0, 0, z)[1]; c.drawRect(skia.Rect.MakeLTRB(-300, 1022, W + 300, H + 300), shade(lin((0, 1022), (0, H), [rgb((226, 168, 118)), rgb((158, 116, 92)), rgb((92, 66, 76))], [0, .3, 1])))
    r = random.Random(3); jobs = []
    for i in range(560):
        x0, z0 = r.uniform(-1, 1), r.uniform(0, 1); v = r.uniform(.8, 1.3); side = 1 if i % 2 else -1; q = (z0 + t * .11 * v) % 1; X = side * lerp(11 * M, .4 * M, q) * (1 + .1 * x0); Z = lerp(-4.2 * M, 34 * M, r.random() ** 2.0) + 60 * x0; jobs.append((Z, X, side, i))
    p = pose("sw", [(.4, dict(ly=.9, head=-6)), (1.1, dict(lx=-.9, Lx=-120, Ly=-150)), (1.8, dict(lx=.9, Rx=124, Ry=-160, open=.7)), (2.6, dict(lx=0, ly=1, Lx=-110, Ly=-215, Rx=110, Ry=-215)), (3.6, dict(lx=-.7, head=6))], T, dict(Lx=-100, Ly=-120, Rx=100, Ry=-120, open=.5, brow=1, eye=1.1)); done = False
    for Z, X, side, i in sorted(jobs, key=lambda q: -q[0]):
        if not done and Z < 60: cx, cy, k = cam.at(0, 0, 60); me(c, cx, cy, k * 1.15, {**p(t), "fLy": -30 * max(0, math.sin(t * 13)), "fRy": -30 * max(0, -math.sin(t * 13))}, t); done = True
        x, y, k = cam.at(X, 0, Z); w = 300 * k
        if not -200 < x < W + 200: continue
        im = A["ai"][int(t * 16 + i) % 6]; h = w * im.height() / im.width(); c.save(); c.translate(x, y); c.drawPath(oval(0, 0, w * .42, w * .05), fill((50, 20, 40), 90)); c.scale(-side, 1); c.drawImageRect(im, skia.Rect.MakeXYWH(-w / 2, -h, w, h), MIP, skia.Paint()); c.restore()
    c.restore(); num(c, N["per"], "ants for every person", t - 2.0, 390, SUNNY, 160)
def pour(c, t, im, tgt, t0, spread, size, x0, y0, s, col=None, seed=3):
    """Little ones run in from both sides and climb into a shape."""
    r = random.Random(seed); n = len(tgt)
    for i, (X, Y) in enumerate(tgt):
        b = t0 + spread * i / n * .8 + r.uniform(0, spread * .2); q = clamp((t - b) / .55); side = 1 if r.random() < .5 else -1; tx, ty = x0 + X * s, y0 + Y * s; sx = tx + side * r.uniform(500, 1200); 
        if t < b: sx -= side * 260 * min(1, (t - b + .8)); x, y = sx, y0 + r.uniform(-6, 26)
        else: x = lerp(sx - side * 208, tx, ease(q)); y = lerp(y0, ty, ease(q)) - 90 * math.sin(math.pi * q)
        if -60 < x < W + 60: m = im[(i + int(t * 14)) % len(im)]; h = size * m.height() / m.width(); c.save(); c.translate(x, y); c.rotate((i * 37 % 60) - 30 if q >= 1 else 0); c.scale(-side, 1); c.drawImageRect(m, skia.Rect.MakeXYWH(-size / 2, -h / 2, size, h), MIP, skia.Paint()); c.restore()
def merge(c, t, T):
    u = t / T; done = T * .60; e = t - done; cam2(c, t, 1.5 + 22 * max(0, 1 - e * 2) * (e > 0), -2 + 4 * u, 1.0 + .06 * u, cy=1250); y0 = 1440; heaven(c, t, y0, 820, 1180); hills(c, y0 + 10, 1.1, 2); bay(c, y0 - 6, t); s_ = .80; x0 = 525
    if e < .12: pour(c, t, A["ai"], A["shape"], -.25, done * .95, 58, x0, y0, s_)
    if e > 0: c.save(); c.translate(x0 - 560 * s_ + 1, y0); k = s_ * (1 + .05 * jolt(e)); c.scale(k, k); ant(c, t, jaw=.3 + .7 * math.exp(-e * 2), head=10 * jolt(e, 1.2)); c.restore(); c.drawCircle(x0, 1230, 900, shade(rad((x0, 1230), 900, [rgb((255, 240, 210), 255 * clamp(1 - e / .25)), rgb((255, 220, 170), 0)])))
    fog(c, t, y0 + 26, 8, 230, .6, 40, 3); c.drawPath(curve([(-200, 1720), (200, 1640), (620, 1690), (1300, 1600), (1300, 2200), (-200, 2200)], True), shade(lin((0, 1620), (0, H), [rgb((132, 112, 92)), rgb((66, 50, 70))])))
    me(c, 330, 1800, .92, pose("mg", [(.3, dict(ly=-.7)), (done, dict(Lx=-116, Ly=-226, Rx=116, Ry=-226, open=1, lean=-7, head=-6)), (done + .7, dict(Ly=-150, Ry=-190))], T, dict(lx=.6, ly=-.5, open=.4, brow=1, eye=1.08, Lx=-104, Ly=-110, Rx=104, Ry=-110))(t), t); c.restore(); num(c, N["mt"], "a fifth of all humans together", t - done - .02, 390, CREAM, 150)
def span(c, t, T):
    """One scale: the ant 1,616 m, the span 1,280 m. The camera walks along it, then steps back."""
    k = ease((t - T * .46) / 1.1); U = lerp(1.25, .54, k); u = t / T; X = lerp(lerp(-120, 760, ease(t / (T * .52))), 808, k); y0 = lerp(1500, 1440, k); cam2(c, t, 2, 1.5 - 3 * u, 1.0 + .02 * u, cy=1250); heaven(c, t, y0, 850, 1120); hills(c, y0 + 6, .9 + .3 * (1 - k), .002 * X); sx = 540 - X * U
    c.save(); c.translate(sx, y0 + 6); c.scale(LM * U / 1000, LM * U / 1000); ant(c, t, jaw=.3 + .2 * math.sin(t * 3)); c.restore(); fog(c, t, y0 - 8, 8, 240, .55, 26, 4); bay(c, y0, t, 5)
    c.save(); c.translate(540 + (168 - X) * U, y0 + 14); bridge(c, U); c.restore(); fog(c, t, y0 + 40, 7, 260, .5, 50, 9)
    q = ease((t - T * .46 - .9) / .4); a0, b0 = 540 - X * U, 540 + (LM - X) * U; ruler(c, a0, 1560, b0, 1560, q); small(c, "ant", 540, 1530, 54, w="ExtraBold", a=q); ruler(c, 540 + (168 - X) * U, 1680, 540 + (168 + P.SPAN - X) * U, 1680, q); small(c, "bridge span: 1.28 km", 540, 1650, 54, w="ExtraBold", a=q); c.restore(); num(c, N["long"], "from tail to jaws", t - 1.5, 390, SUNNY, 220)
def tall(c, t, T):
    """Same scale: the tower 227 m, the ant's back about 540 m (0.30 to 0.45 of its length)."""
    u = t / T; U = 1.72; k = ease((t - .5) / 1.8); y0 = lerp(1240, 1600, k); cam2(c, t, 2, -2 + 4 * u, 1.0 + .04 * u, cy=1200); heaven(c, t, y0, 200, y0 - 260); hills(c, y0 + 8, 1.0, 3); back = P.BACK * U
    c.save(); c.translate(640 - 640 * LM * U / 1000, y0 + 10); c.scale(LM * U / 1000, LM * U / 1000); ant(c, t, jaw=.4, head=-6 + 5 * math.sin(t * 1.4)); c.restore(); fog(c, t, y0 - 8, 8, 260, .55, 26, 4); bay(c, y0, t, 7)
    c.save(); c.translate(250, y0 + 18); bridge(c, U); c.restore(); fog(c, t, y0 + 60, 7, 280, .5, 50, 9); small(c, "227 m", 250, y0 - P.TOWER * U - 34, 54, w="ExtraBold"); g = ease((t - 1.0) / 1.2); ruler(c, 935, y0, 935, y0 - max(30, back * g), clamp((t - .9) * 5)); c.restore(); num(c, N["back"], "to its back (our estimate)", t - 1.5, 370, SUNNY, 210)
def nostep(c, t, T):
    u = t / T; turn = T * .36; r = ease((t - turn) / .3); cam = Cam(0, 1.7 * M, -4.3 * M, 1240, 1.10 + .05 * u, 2 - 3 * u, shake(t - T * .72, 16)); cam.begin(c); p, h = flee("ns", T, t, 9); q = pose("ns2", [(turn + .1, dict(lx=-1, head=-8, open=.3)), (turn + .7, dict(Lx=-84, Ly=-20, Rx=84, Ry=-20, open=0, mouth=.3, brow=.3)), (turn + 1.3, dict(lx=0, head=5, brow=.9, Rx=126, Ry=-130, Lx=-126, Ly=-130))], T, dict(open=1, brow=1, lx=-.2, ly=-.2, Lx=-112, Ly=-216, Rx=116, Ry=-190))(t); pp = {k: lerp(p[k], q[k], r) if isinstance(p[k], (int, float)) else p[k] for k in p}; h *= 1 - r
    z = lerp(3.0, -.1, ease(t / turn)) * M; w = clamp((t - turn) / .5); tr = w * math.sin(t * 38)
    DK.draw(c, cam, t + 5, [(z, lambda c: (Street.shadow(c, cam, -120, 0, z, 150), at_(c, cam, -120, h, z, lambda c: explorer(c, pp, t, amb=AMB, rim=GOLD, rim_a=.95), 3 * math.sin(t * 11.5) * (1 - r), 1.12)))] + [(zz * M, lambda c, x=x, zz=zz, col=col: at_(c, cam, x * M, 0, zz * M, lambda c: car_front(c, col, t))) for x, zz, col in ((4.8, 9, (246, 196, 84)), (-4.7, 19, (72, 160, 206)))],
            lambda c: (c.translate(3 * tr, 10 * w), front(c, t, .2, .28 * w * (1 + .3 * tr), sad=w, sway=.25 * tr))); c.restore()
    num(c, "0 STEPS", "it can't even lift a foot", t - T * .62, 360, CORAL, 180)
def tiny(c, t, T):
    """A real ant on a glove (8 mm)."""
    u = t / T; cam2(c, t, 1.5, -2 + 4 * u, 1.0 + .07 * u, cy=1100); heaven(c, t, 1500, 860, 1180); hills(c, 1510, 1.2, 1.2); c.save(); c.translate(150, 1520); c.scale(.8, .8); c.drawPaint(skia.Paint(Color=0)); ant(c, t); c.restore(); fog(c, t, 1500, 8, 300, .7, 26, 4); c.drawRect(skia.Rect.MakeLTRB(-200, 1500, W + 200, H + 200), shade(lin((0, 1500), (0, H), [rgb((250, 190, 150)), rgb((86, 80, 130))])))
    p = pose("ty", [(.3, dict(head=6)), (1.2, dict(eye=1.15, mouth=.9)), (2.2, dict(head=2, brow=.8))], T, dict(Lx=-96, Ly=-30, Rx=128, Ry=-92, eR=-1, lx=.9, ly=.5, brow=.5, mouth=.6, open=0, turn=.35)); o = me(c, 330, 2190, 2.75, p(t), t, False); x, y = o["R"]; c.save(); c.setMatrix(skia.Matrix()); im = 230; c.translate(x - 100, y - 50); c.scale(im / 1000, im / 1000); c.drawPath(oval(500, 6, 420, 26), fill((20, 10, 40), 120)); ant(c, t, step=t * 9 if t < 1.0 else None, wag=5 * math.sin(t * 9)); c.restore(); c.restore()
    num(c, N["load"], "longer than this one", t - 1.0, 390, SUNNY, 200, fit=760)
def knee(c, t, T):
    """One giant knee; the balloon is 25 m high at this scale would be a speck: it is much closer to us."""
    u = t / T; cam2(c, t, 3 + 5 * u, 3 - 5 * u, 1.0 + .10 * u, cy=1050); heaven(c, t, 1800, 850, 1500); fog(c, t, 1560, 9, 330, .8, 40, 4); tr = 3 * math.sin(t * 40) * (.4 + u); K = (520 + tr, 860); blob(c, -60, -760, 900, 640, 10, RUST)
    tube(c, (90, 1010), K, 150, 112, RUST, hi=.4, lo=.55); tube(c, K, (930, 2100), 100, 70, RUST, hi=.4, lo=.55); ball(c, *K, 138, lite(RUST, .10)); c.drawArc(skia.Rect.MakeLTRB(K[0] - 134, K[1] - 134, K[0] + 134, K[1] + 134), 200, 140, False, pen(7, GOLD, 170)); r = random.Random(12)
    for i in range(7):                                                        # cracks from the joint outwards
        a = r.uniform(0, 6.283); g = clamp((t - .35 - i * .16) / .5); L = r.uniform(120, 250) * g; x, y = K[0] + math.cos(a) * 14, K[1] + math.sin(a) * 14; pts = [(x, y)]
        for j in range(6): a += r.uniform(-.5, .5); x += math.cos(a) * L / 6; y += math.sin(a) * L / 6; pts.append((x, y))
        if g > 0: c.save(); c.clipPath(skia.Op(oval(*K, 137), poly([(K[0] - 180, K[1] + 40), (K[0] + 60, K[1] - 110), (1090, 1960), (850, 2100)]), skia.kUnion_PathOp), True); c.drawPath(poly(pts, False), pen(11, (60, 16, 26))); c.drawPath(poly(pts, False), pen(3.5, (255, 190, 110))); c.restore()
    for i in range(26): b = r.uniform(.3, T); q = t - b; vx, s_ = r.uniform(-240, 240), r.uniform(8, 26); x, y = K[0] + r.uniform(-120, 120) + vx * q, K[1] + 60 + 700 * q * q; 0 < q < 1.6 and (c.save(), c.translate(x, y), c.rotate(q * 300 + i * 40), solid(c, poly([(-s_, s_ * .4), (-s_ * .2, -s_), (s_, -s_ * .2), (s_ * .4, s_)]), RUST), c.restore())
    bx, by = 880 + 14 * math.sin(t), 1190 - 40 * u + 10 * math.sin(t * 1.7); c.save(); c.translate(bx, by); c.rotate(3 * math.sin(t * 1.3)); c.scale(.31, .31); balloon(c, (92, 178, 172), (250, 242, 226)); c.save(); c.translate(0, -84); c.scale(.62, .62); explorer(c, pose("kn", [(.8, dict(Lx=-118, Ly=-216, Rx=118, Ry=-216, open=1)), (2.2, dict(Lx=-124, Ly=-180))], T, dict(lx=-.9, ly=-.2, brow=1, open=.5, Lx=-100, Ly=-120, Rx=100, Ry=-120, fLy=-60, fRy=-60))(t), t, amb=AMB, rim=GOLD, rim_a=.9); c.restore(); solid(c, rrect(-66, -116, 66, 0, 14), (176, 116, 74)); c.restore(); c.restore()
    num(c, N["load"], "the load on every joint", t - .9, 390, CORAL, 200, fit=760)
def fall(c, t, T):
    """The legs fold. The splash is a drawing, the fall is shown faster than it would be."""
    u = t / T; t0 = 1.75; f = clamp((t - t0) / .75) ** 2.2; e = t - t0 - .75; U = .54; y0 = 1440; cam2(c, t, 2 + 6 * f + 26 * max(0, 1 - e * 1.3) * (e > 0), -1.5 + 3 * u, 1.0 + .05 * u, cy=1250); heaven(c, t, y0, 850, 1120); hills(c, y0 + 6, 1.1, 1.6); tr = clamp(t / t0) * (1 - f); sx = 540 - 808 * U
    c.save(); c.translate(sx + 5 * tr * math.sin(t * 44), y0 + 6); c.scale(LM * U / 1000, LM * U / 1000 * (1 - .06 * jolt(e, 2.2))); ant(c, t, flat=max(f, .10 * tr * (.6 + .4 * math.sin(t * 9))), jaw=.2 + .8 * f, sad=1, head=-10 * tr + 6 * f, bob=0); c.restore()
    if e > 0:
        r = random.Random(8)
        for i in range(120):
            x = r.uniform(-60, 1140); a = -1.571 + (x - 540) / 900 + r.uniform(-.3, .3); v = r.uniform(120, 560); q = e * 1.05; px, py = x + math.cos(a) * v * q, y0 + 10 + math.sin(a) * v * q + 300 * q * q; s_ = r.uniform(60, 130) * (.45 + .8 * min(1, q)); al = .85 * clamp((1.9 - e) * 1.1) * clamp(e * 8)
            if py < y0 + 60: c.save(); c.translate(px, py); c.rotate(i * 47 + 20 * e); c.drawImageRect(A["puff"][i % 4], skia.Rect.MakeLTRB(-s_, -s_ * .7, s_, s_ * .7), MIP, skia.Paint(Alphaf=al)); c.restore()
        for i in range(90): x = r.uniform(-60, 1140); a = -1.571 + (x - 540) / 700 + r.uniform(-.4, .4); v = r.uniform(300, 900); q = e * 1.05; py = y0 + math.sin(a) * v * q + 520 * q * q; py < y0 + 20 and c.drawCircle(x + math.cos(a) * v * q, py, r.uniform(3, 9), fill((255, 250, 242), 220 * clamp((1.9 - e))))
    fog(c, t, y0 - 6, 8, 240, .5, 26, 4); bay(c, y0, t * (1 + 1.5 * f), 6 + 26 * (e > 0) * math.exp(-max(0, e) * 1.0)); c.save(); c.translate(540 + (168 - 808) * U, y0 + 14); bridge(c, U); c.restore(); fog(c, t, y0 + 44, 7, 260, .5, 50, 9)
    c.drawPath(curve([(-200, 1740), (200, 1660), (620, 1710), (1300, 1620), (1300, 2200), (-200, 2200)], True), shade(lin((0, 1640), (0, H), [rgb((132, 112, 92)), rgb((66, 50, 70))]))); me(c, 760, 1830, .86, pose("fa", [(t0 + .2, dict(Lx=-40, Ly=-250, Rx=40, Ry=-250, eL=-1, eR=1, open=.9, lid=.0)), (t0 + .8, dict(bob=16, lid=.8, sq=.2)), (t0 + 1.2, dict(bob=0, lid=0, sq=0, Lx=-104, Ly=-70, Rx=104, Ry=-70, open=.2, mouth=-.6))], T, dict(lx=-.6, ly=-.6, open=.4, brow=1, Lx=-104, Ly=-110, Rx=104, Ry=-110))(t), t); c.restore()
    num(c, N["neck"], "is where a real ant's neck snaps", t - .75, 390, SUNNY, 220) if t < t0 + .9 or e < 0 else num(c, N["neck"], "is where a real ant's neck snaps", 9, 390, SUNNY, 220)
G = .31; GY = 1680; GS = P.GIANT * G / 432                                     # 432 = the Explorer from sole to helmet in its own units
def giants(c, t, body=True, pose_=None, dog_=None, x=400, cl=1.0):
    global SKY; SKY = DAY
    heaven(c, t, GY - 40, 860, 1330); hills(c, GY - 30, .55, 2.2); bay(c, GY - 40, t, 4); o = None
    if body: o = me(c, x, GY, GS, pose_, t, False)
    if dog_ is not None: c.save(); c.translate(dog_[0], GY + 26); c.scale(LM * G / 1000 * dog_[1], LM * G / 1000); ant(c, t, step=dog_[2], wag=dog_[3], jaw=.5 + .4 * math.sin(t * 9), bob=dog_[4]); c.restore()
    [cloud(c, A["cl"][i], (xx + v * t) % 1500 - 200, y, w, .92 * cl) for i, (xx, y, w, v) in enumerate(((60, 1332, 330, 26), (1130, 1240, 300, 20), (1290, 1380, 240, 32)))]; fog(c, t, GY - 30, 7, 150, .5, 20, 4); c.save(); c.translate(60, GY + 64); bridge(c, G); c.restore(); bay(c, GY + 70, t, 5); fog(c, t, GY + 80, 7, 170, .5, 34, 9); SKY = EVE; return o
def human(c, t, T):
    u = t / T; done = T * .50; e = t - done; cam2(c, t, 1.5 + 24 * max(0, 1 - e * 2) * (e > 0), 2 - 4 * u, 1.0 + .04 * u, cy=1250)
    p = pose("hu", [(done + .1, dict(Lx=-118, Ly=-150, Rx=118, Ry=-150, open=.8, eye=1.12)), (done + .8, dict(Lx=-104, Ly=-70, Rx=104, Ry=-70, ly=1, lx=.4, head=6, open=.3)), (done + 1.6, dict(lx=-.6, head=-4, mouth=.8, open=0))], T, dict(Lx=-104, Ly=-112, Rx=104, Ry=-112, brow=1, open=.6))
    giants(c, t, e > 0, p(t), None)
    if e < .12: pour(c, t, A["pp"], A["human"], -.25, done * .95, 26, 400, GY, GS, seed=5)
    if e > 0: c.drawCircle(400, 1200, 900, shade(rad((400, 1200), 900, [rgb((255, 240, 210), 255 * clamp(1 - e / .25)), rgb((255, 220, 170), 0)])))
    if e > .6: ruler(c, 760, GY, 760, GY - max(40, P.GIANT * G * ease((e - .6) / .5)))
    c.restore(); num(c, N["giant"], "all of us in one (would collapse too)", t - done - .05, 370, SUNNY, 230)
def leash(c, a, b): p = skia.Path(); p.moveTo(*a); p.quadTo((a[0] + b[0]) / 2, max(a[1], b[1]) + 60, *b); c.drawPath(p, pen(11, (60, 26, 50), 120)); c.drawPath(p, pen(8, (92, 190, 180)))
def walkies(c, t, T, end=False):
    u = t / T; cam2(c, t, 1.5, -1.5 + 3 * u, 1.0 + .05 * u, cy=1250); inn = 1 if end else ease(t / 1.0); X = lerp(1180, 500, inn); go = inn < .995; hop = 0 if go else 20 * abs(math.sin(t * 7)) * (1 if end or t > 1.6 else 0)
    ks = [(.1, dict(lx=.9, ly=.8, head=8, open=.6, brow=1)), (1.3, dict(open=0, mouth=1, Rx=112, Ry=-46)), (2.0, dict(Rx=122, Ry=-30)), (2.4, dict(Rx=108, Ry=-52)), (2.8, dict(Rx=122, Ry=-30)), (3.4, dict(lx=0, ly=.1, head=-3))] if not end else [(.1, dict(Lx=-112, Ly=-250, eL=-1, mouth=1)), (.5, dict(Lx=-134, Ly=-240)), (.85, dict(Lx=-106, Ly=-256)), (1.2, dict(Lx=-134, Ly=-240, head=6)), (1.6, dict(Lx=-108, Ly=-252, head=-4))]
    p = pose("wk" + str(end), ks, T, dict(Lx=-96, Ly=-40, Rx=112, Ry=-46, brow=.6, mouth=1)); o = giants(c, t + (8 if end else 4), True, p(t), (X + 500 * LM * G / 500 * .5 + 250, -1, t * 13 if go else None, 11 * math.sin(t * 13), hop * .8), 335)
    ax = X + 500 * LM * G / 500 * .5 + 250 - 740 * LM * G / 1000; b = (ax, GY + 26 - (268 + hop * .8) * LM * G / 1000); c.save(); m = c.getTotalMatrix(); q = skia.Matrix(); m.invert(q); a = xy(q, *o["R"]); leash(c, a, b); c.restore(); c.restore()
    if end: ending(c, t)
    else: num(c, N["dog"], "the ant, if you were that giant", t - 1.7, 390, CREAM, 220)
def outro(c, t, T): walkies(c, t, T, True)
def shots(at, total):
    s = {k: x[0] for k, x in at.items()}
    return [(0, hook_a), (s["a1"], swarm), (s["a2"], merge), (s["a3"], span), (s["a4"], tall), (s["a5"], nostep), (s["a6a"], tiny), (s["a6b"], knee), (s["a7"], fall), (s["a8"], human), (s["a9"], walkies), (s["outro"], outro)]
FX = [("hit", "hook_a", 0, 1.0, 2.2), ("hit", "hook_a", 1.7, 1.0, 2.2), ("wind", "swarm", 0, .6, 3.2), ("hit", "swarm", 2.0, .35, 1.0), ("wind", "merge", 0, .7, 1.9), ("hit", "merge", 1.84, .9, 1.8), ("wind", "span", 0, .5, 2.6), ("hit", "span", 1.5, .4, 1.2), ("wind", "tall", .4, .7, 2.2), ("hit", "tall", 1.5, .4, 1.2), ("hit", "nostep", 2.15, .6, 1.4), ("hit", "tiny", 1.0, .35, 1.0), ("hit", "knee", .35, .5, 1.2), ("hit", "knee", .9, .6, 1.4), ("wind", "fall", 1.5, .8, 1.4), ("hit", "fall", 2.5, 1.0, 2.4), ("wind", "human", 0, .7, 2.6), ("hit", "human", 2.68, .9, 1.8), ("wind", "walkies", 0, .4, 1.2), ("hit", "walkies", 1.7, .35, 1.0), ("wind", "outro", 0, .25, 1.4)]
if __name__ == "__main__": main(sys.modules[__name__])
