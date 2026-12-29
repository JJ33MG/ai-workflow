"""What If 73 (29 Dec 2026): "What if Yellowstone erupted like its biggest time?"   World: the ground cut open, ash-grey streets. One blow, then slow and downwards.
Numbers and sources: physics_yellowstone.py. Commands: see episode.py and NIEUWE_STIJL.md."""
import sys
from episode import *
import physics_yellowstone as P
P.check(); NAME = "yellow"
N = dict(vol=f"{P.VOL:,.0f} km³", cube=f"{P.CUBE:.1f} km", times="2,000×", cm=f"{P.LAYER:.0f} cm", solid=f"{P.SOLID:.0%}", odds=f"1 in {P.ODDS:,}")
LINES = [("hook", "What if Yellowstone erupted like its biggest time?", 0),
         ("b1", "Two million years ago, it threw out two thousand four hundred fifty cubic kilometres of rock and ash.", .1),
         ("b2", "Pack that into one cube, and it's over thirteen kilometres tall. Everest reaches only two thirds of the way.", .1),
         ("b3", "It's more than two thousand times the ash of Mount Saint Helens.", .1),
         ("b4", "Spread out evenly, it would bury the whole United States twenty-five centimetres deep.", .1),
         ("b5", "But ash isn't fair. Close by, it lies metres deep. New York gets a thin grey layer.", .15),
         ("b6", "So, is it about to blow? Look below. The magma starts five kilometres down. But at least eighty percent of it is solid.", .15),
         ("b7", "That's a wet sponge, not a full tank. The chance this year? About one in seven hundred thirty thousand.", .15),
         ("outro", "Which what if next? Subscribe for tomorrow's what if.", .35)]
HOT = (255, 190, 110); AMBH = (1, .86, .78); GREY = (170, 164, 168)
def ASSETS(): A["u"] = Under(); A["p"] = Plume(); A["cl"] = [cloud_img(i) for i in range(3)]; A["pf"] = [puff_img(i) for i in range(3)]; A["st"] = Street(5, dim=.25, palms=False); A["ny"] = Street(9, palms=False); A["mt"] = mountain_tex(1100, 1000, 21); A["stars"] = Stars(200, 6)
def me(c, x, y, s, p, t, amb=AMBH, rim=HOT, rot=0, **kw): c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); explorer(c, p, t, amb=amb, rim=rim, rim_a=.92, **kw); c.restore()
def dusk(c, g=960): c.drawPaint(shade(lin((0, -200), (0, g), [rgb((22, 22, 50)), rgb((108, 62, 84)), rgb((250, 160, 92))])))
def flap(name, T, d=.32, **kw): return pose(name, [(k * d, dict(Ly=-240 + 90 * (k % 2), Ry=-150 - 90 * (k % 2), head=7 * (-1) ** k, bob=12 * (k % 2))) for k in range(int(T / d) + 2)], T, {**dict(Lx=-116, Rx=116, open=1, brow=1, eye=1.12, lx=-.9, ly=-.5, turn=-.6), **kw})
def hook_a(c, t, T):
    u = t / T; cam2(c, t, 13 - 6 * u, -2 + 3 * u, 1.10 - .08 * u, cy=1100, f=17); dusk(c); tt = t + 1.6; glow(c, 540, 960, 820, (255, 120, 50), .85); A["p"].draw(c, tt, 540, 1010, 560, 1.0, 1.0, speed=.22); bombs(c, tt, 540, 940, 34); A["u"].draw(c, tt); glow(c, 540, 960, 380, (255, 226, 150), .9); me(c, 890, 965, .6, flap("hk", T)(t), t); c.restore(); num(c, "YELLOWSTONE", "at its very biggest", t + .3, 330, SUNNY, 150)
def rise(c, t, T):
    """From the side: the column goes up past an airliner. Ground at y 1700, 40 px a km."""
    u = t / T; cam2(c, t, 5, 2 - 4 * u, 1.0 + .05 * u, cy=1500); c.drawPaint(shade(lin((0, -100), (0, 1700), [rgb((20, 22, 58)), rgb((92, 74, 118)), rgb((244, 156, 110)), rgb((255, 206, 140))], [0, .45, .85, 1]))); A["stars"].draw(c, t, a=.6); g = 1690; k = clamp(.25 + t / (T * .7)); glow(c, 540, g, 620, (255, 130, 60), .9); A["p"].draw(c, t + 2, 540, g + 10, 660, k, 1.15, speed=.16, cap=560); bombs(c, t + 2, 540, g - 10, 26, reach=420)
    c.drawPath(poly([(-200, g + 40), (60, g - 60), (300, g - 26), (470, g + 16), (610, g + 16), (780, g - 30), (980, g - 70), (1300, g + 30), (1300, 2200), (-200, 2200)]), shade(lin((0, g - 60), (0, H), [rgb((72, 66, 84)), rgb((30, 28, 50))]))); r = random.Random(3)
    for i in range(40): x = r.choice((r.uniform(-20, 400), r.uniform(680, 1100))); c.save(); c.translate(x, g - 14 + r.uniform(0, 26) - 20 * (abs(x - 540) > 300)); pine(c, r.uniform(40, 84), (40, 46, 66)); c.restore()
    y = g - 11 * 40; x = lerp(1330, 930, ease(t / 1.5)) - 70 * u; c.save(); c.translate(x, y); c.rotate(4 * math.sin(t * 2)); c.scale(-1, 1); solid(c, curve([(-96, -8), (-60, -20), (60, -20), (100, -4), (60, 14), (-70, 10)], True), (244, 244, 248)); solid(c, poly([(-92, -14), (-66, -14), (-84, -56), (-104, -56)]), (238, 112, 90)); solid(c, poly([(-14, 0), (30, 0), (-30, 46), (-48, 46)]), (210, 214, 228)); [c.drawCircle(q, -6, 4, fill((70, 90, 130))) for q in range(-50, 66, 15)]; c.restore(); small(c, "11 km", x + 6, y - 74, 46, w="ExtraBold"); me(c, 250, 1830, .72, flap("rs", T, turn=.5, lx=.8, ly=-1)(t), t); c.restore(); num(c, N["vol"], "of rock and ash", t - 2.6, 380, CREAM, 180)
def box(c, x, y, s, col, grid=0, a=1.0, lines=1.0):
    """A cube seen from slightly above: front face lower-left at (x, y), side s."""
    d = s * .34; F = [(x, y), (x + s, y), (x + s, y - s), (x, y - s)]; Tp = [(x, y - s), (x + s, y - s), (x + s + d, y - s - d * .62), (x + d, y - s - d * .62)]; Sd = [(x + s, y), (x + s + d, y - d * .62), (x + s + d, y - s - d * .62), (x + s, y - s)]
    c.drawPath(poly(F), shade(lin((x, y - s), (x + s, y), [rgb(lite(col, .16), 255 * a), rgb(col, 255 * a), rgb(dark(col, .2), 255 * a)], [0, .4, 1]))); c.drawPath(poly(Tp), shade(lin((x, y - s), (x + s, y - s - d), [rgb(lite(col, .5), 255 * a), rgb(lite(col, .28), 255 * a)]))); c.drawPath(poly(Sd), shade(lin((x + s, 0), (x + s + d, 0), [rgb(dark(col, .34), 255 * a), rgb(dark(col, .52), 255 * a)])))
    if grid:
        p = skia.Path()
        for i in range(1, grid): q = i * s / grid; e = i * d / grid; p.moveTo(x + q, y); p.lineTo(x + q, y - s); p.lineTo(x + q + d, y - s - d * .62); p.moveTo(x, y - q); p.lineTo(x + s, y - q); p.lineTo(x + s + d, y - q - d * .62); p.moveTo(x + e, y - s - e * .62); p.lineTo(x + s + e, y - s - e * .62); p.lineTo(x + s + e, y - e * .62)
        c.drawPath(p, pen(max(1.2, s / grid * .05), (50, 34, 50), 150 * lines))
def cube(c, t, T):
    """Everest and the cube at one scale: 40 px a kilometre."""
    u = t / T; cam2(c, t, 2 + 12 * max(0, 1 - abs(t - .75) * 3), -2 + 4 * u, 1.0 + .05 * u, cy=1500); c.drawPaint(shade(lin((0, -100), (0, 1600), [rgb((60, 66, 128)), rgb((190, 130, 150)), rgb((255, 206, 150))]))); px, g = 40.0, 1640; s = P.CUBE * px; [cloud(c, A["cl"][i], x + 10 * t, y, w, .7) for i, (x, y, w) in enumerate(((120, 760, 520), (980, 900, 480), (640, 640, 380)))]
    c.drawRect(skia.Rect.MakeLTRB(-300, g - 20, W + 300, H + 300), shade(lin((0, g), (0, H), [rgb((150, 116, 116)), rgb((62, 50, 76))]))); y = g - 900 * max(0, 1 - (t / .72) ** 2) if t < .72 else g; sq = 1; c.drawPath(oval(620, g + 6, 390, 32), skia.Paint(AntiAlias=True, Color=rgb((30, 16, 40), 120), MaskFilter=blur(16))); box(c, 310, y, s, (166, 112, 104)); e = ease((t - 1.0) / .4); [c.drawPath(curve(l_), pen(8, SUNNY, 255 * e)) for l_ in ([(262, g), (262, g - s)], [(234, g), (290, g)], [(234, g - s), (290, g - s)])]; im = A["mt"]; h = P.EVEREST * px; q = ease((t - 2.9) / .5)
    w = h * im.width() / im.height() * 1.05; c.save(); c.translate(0, (1 - q) * 520); c.saveLayerAlpha(skia.Rect.MakeLTRB(-300, -300, W + 300, H + 600), int(255 * clamp(q * 1.4))); c.drawImageRect(im, skia.Rect.MakeXYWH(24, g + 14 - h, w, h), MIP, skia.Paint()); small(c, "Everest 8.8 km", 290, g + 84, 52, w="ExtraBold"); c.restore(); c.restore()
    c.restore(); num(c, N["cube"], "high, wide and deep", t - 1.5, 380, SUNNY, 200)
def helens(c, t, T):
    """The same cube, cut into pieces of 1 cubic kilometre: one of them is Mount St. Helens."""
    u = t / T; k = ease((t - .75) / 1.3); g = 1640; s0 = P.CUBE * 40; z = lerp(5.6, 1.0, k); cam2(c, t, 1.5, 2 - 3 * u, 1.0); c.drawPaint(shade(lin((0, -100), (0, 1600), [rgb((52, 50, 104)), rgb((150, 104, 140)), rgb((250, 190, 150))]))); fx, fy = 190, g; c.save(); c.translate(lerp(540, fx, k), lerp(1500, fy, k)); c.scale(z, z); c.translate(-fx, -fy); c.drawRect(skia.Rect.MakeLTRB(-900, g - 16, 2400, 4000), shade(lin((0, g), (0, H), [rgb((140, 106, 112)), rgb((62, 50, 76))])))
    box(c, 296, g, s0, (166, 112, 104), 13, lines=1); box(c, 170, g, 40, (250, 176, 84)); c.restore(); j = 1 - k; me(c, lerp(850, 92, k), lerp(1730, 1690, k), lerp(1.05, .42, k), pose("he", [(.3, dict(Lx=-120, Ly=-200, eL=-1)), (1.2, dict(ly=-1, open=.8, brow=1, Lx=-104, Ly=-60)), (2.2, dict(head=8))], T, dict(Lx=-104, Ly=-60, Rx=104, Ry=-60, lx=-.8, ly=-.2, brow=.5))(t), t, amb=(1, .92, .92)); c.restore()
    if t < 1.0: num(c, "1 km³", "Mount St. Helens, 1980", t + .1, 380, CREAM, 210)
    else: num(c, N["times"], "that, and then some", t - 1.9, 380, SUNNY, 220)
def ashst(c, t, st, cam, layer, things=(), col=GREY):
    fog = (176, 164, 162); cam.begin(c); c.drawPaint(shade(lin((0, -60), (0, cam.hor), [rgb((92, 84, 96)), rgb((140, 128, 134)), rgb((190, 174, 166))]))); glow(c, 760, 560, 300, (255, 206, 160), .5); hold = st.cars; st.draw(c, cam, t, [(1e6, lambda c: None)], fogc=fog)
    y = cam.at(0, layer, 40 * M)[1]; f = lambda x: 0; c.drawRect(skia.Rect.MakeLTRB(-400, y, W + 400, H + 400), shade(lin((0, y), (0, H), [rgb(mix(col, fog, .6), 238), rgb(col, 250), rgb(dark(col, .32))], [0, .25, 1]))); r = random.Random(7)
    for i in range(46): z = cam.z + 300 + (i * 211) % 5200; x = r.uniform(-1500, 1500); a, b, k = cam.at(x, layer, z); c.drawPath(oval(a, b, 190 * k, 22 * k), fill(lite(col, .22), 90))
    for z, fn in sorted(things, key=lambda q: -q[0]): fn(c)
def layer(c, t, T):
    """A street under 25 cm, everything to scale."""
    u = t / T; L = P.LAYER / 100 * M * ease((t - .1) / (T * .62)); cam = Cam(0, .75 * M, -3.6 * M + 90 * u, 1180, 1.0, 1.5 - 3 * u); p = pose("la", [(.7, dict(ly=1, head=6, open=.4)), (1.8, dict(Lx=-124, Ly=-130, Rx=124, Ry=-130, ly=.9)), (3.0, dict(ly=-.4, head=-6, Lx=-104, Ly=-60, Rx=104, Ry=-60, mouth=-.6))], T, dict(Lx=-80, Ly=-20, Rx=80, Ry=-20, brow=.6)); st = A["st"]; X = 60
    cars = [(z, x, col) for x, z, col in st.cars if z > 500]; keep = st.cars; st.cars = []; th = []
    for z, x, col in cars: th.append((z, lambda c, x=x, z=z, col=col: st._at(c, cam, x, 0, z, lambda c: (c.save(), c.clipRect(skia.Rect.MakeLTRB(-600, -900, 600, -L)), car_front(c, mix(col, GREY, .45), t), c.drawPath(curve([(-60, -352 - .4 * L), (0, -366 - .5 * L), (60, -352 - .4 * L)]), pen(30, GREY)), c.restore()))))
    th.append((0, lambda c: st._at(c, cam, X, 0, 0, lambda c: (c.save(), c.clipRect(skia.Rect.MakeLTRB(-600, -900, 600, -L + 2)), explorer(c, p(t), t, amb=(.94, .9, .92), rim=(255, 226, 196), rim_a=.8), c.restore(), c.drawPath(oval(0, -L + 3, 104, 12), fill(lite(GREY, .25)))))))
    th.append((-10, lambda c: st._at(c, cam, X - 210, 0, -10, lambda c: ([c.drawPath(curve(l_), pen(8, SUNNY)) for l_ in ([(0, 0), (0, -L)], [(-30, 0), (30, 0)], [(-30, -L), (30, -L)])]))))
    ashst(c, t, st, cam, L, th); st.cars = keep; ashfall(c, t); c.restore(); num(c, N["cm"], "on all of the United States", t - 1.9, 380, SUNNY, 230)
def cabin(c, t):
    solid(c, rrect(-250, -300, 250, 0, 4), (150, 100, 78)); [c.drawPath(curve([(-250, y), (250, y)]), pen(6, (108, 70, 60), 180)) for y in range(-280, 0, 40)]; solid(c, poly([(-310, -280), (0, -480), (310, -280)]), (122, 70, 66)); solid(c, rrect(120, -520, 190, -370, 4), (170, 120, 110)); c.drawPath(rrect(-170, -230, -60, -130, 6), fill((255, 214, 130))); c.drawPath(rrect(60, -230, 150, 0, 6), fill((90, 56, 54)))
def unfair(c, t, T):
    """Two halves: close to the volcano, and New York."""
    u = t / T; sp = lerp(1960, 1010, ease((t - 3.0) / .45)); c.save(); c.clipRect(skia.Rect.MakeLTRB(-300, -300, W + 300, sp)); cam2(c, t, 1.5, 0, 1.0 + .04 * u, cy=900); c.drawPaint(shade(lin((0, 0), (0, 1200), [rgb((60, 46, 66)), rgb((130, 90, 96)), rgb((226, 140, 100))]))); A["p"].draw(c, t + 3, 860, 900, 420, 1.0, .62, speed=.12); g = 1500 - 560 * ease((t - 2.95) / .5); L = 400 * ease((t - .5) / 2.0); r = random.Random(4)
    for i in range(12): x = -40 + i * 104; c.save(); c.translate(x, g - 20 * math.sin(i)); pine(c, r.uniform(300, 440), (70, 74, 82)); c.restore()
    c.save(); c.translate(400, g + 40); cabin(c, t); c.restore(); xs = range(-200, 1301, 30); f = lambda x: g + 40 - L + 22 * math.sin(x * .006 + 1) + 8 * math.sin(x * .02); c.drawPath(poly([(x, f(x)) for x in xs] + [(1300, 2400), (-200, 2400)]), shade(lin((0, g - L), (0, g + 400), [rgb(lite(GREY, .3)), rgb(GREY), rgb(dark(GREY, .4))], [0, .25, 1]))); c.drawPath(curve([(x, f(x)) for x in xs]), pen(7, (226, 220, 220), 200))
    me(c, 790, f(790) + 8, .72, pose("un", [(.8, dict(ly=1, Lx=-118, Ly=-200, Rx=118, Ry=-200, open=.8)), (2.2, dict(head=6, lx=-.9))], T, dict(Lx=-104, Ly=-60, Rx=104, Ry=-60, brow=1, lx=-.6, open=.3))(t), t); ashfall(c, t, 130); c.restore(); small(c, "close by: metres", 540, min(1780, sp - 60), 66, w="ExtraBold"); c.restore()
    if sp < 1940:
        c.save(); c.clipRect(skia.Rect.MakeLTRB(0, sp, W, H)); c.translate(0, sp - 440); c.save(); cam = Cam(0, .7 * M, -3.9 * M, 1000, 1.0, 0); st = A["ny"]; p = pose("ny", [(3.6, dict(Rx=70, Ry=-250, eR=1, head=0, ly=-.7)), (4.8, dict(head=7, lx=.6)), (5.6, dict(head=-5))], T, dict(Lx=-104, Ly=-60, Rx=70, Ry=-250, eR=1, brow=.5, open=.1)); o = {}
        def hero(c): c.save(); c.translate(70, -470); c.drawPath(curve([(0, 0), (0, 230)]), pen(9, (80, 60, 80))); solid(c, curve([(-190, 0), (-130, -110), (0, -156), (130, -110), (190, 0), (126, -18), (64, 0), (0, -18), (-64, 0), (-126, -18)], True), CORAL); c.drawPath(curve([(-120, -112), (0, -158), (120, -112)]), pen(18, lite(GREY, .2))); c.restore(); explorer(c, p(t), t, amb=(.96, .94, .96), rim=(255, 236, 210), rim_a=.8)
        ashst(c, t, st, cam, 3, [(0, lambda c: (st.shadow(c, cam, -60, 0, 0), st._at(c, cam, -60, 0, 0, hero)))], (150, 146, 154)); ashfall(c, t, 50, 120); c.restore(); c.restore(); c.restore(); c.drawRect(skia.Rect.MakeLTRB(0, sp - 7, W, sp + 7), fill(CREAM)); small(c, "New York: a thin layer", 540, H - 110, 66, w="ExtraBold") if sp < 1350 else None
    num(c, "NOT FAIR", "USGS model of a smaller eruption", t - .5, 330, CREAM, 170) if t < 3.0 else None
def below(c, t, T):
    """The camera sinks from the geyser to the magma, which turns out to be mostly crystals."""
    k = ease((t - 1.5) / 1.8); u = t / T; m = 1 - ease((t - 4.6) / 1.4); cam2(c, t, 1.5, -1.5 + 3 * u, 1.0 + .10 * u, cy=1300); dy = 560 * (1 - k); c.save(); c.translate(0, dy); c.save(); c.translate(0, -dy); c.drawPaint(shade(lin((0, 0), (0, 1500), [rgb((60, 130, 196)), rgb((150, 206, 226)), rgb((255, 226, 186))]))); [cloud(c, A["cl"][i], x + 10 * t, y - 300 * k, w, .9) for i, (x, y, w) in enumerate(((200, 740, 460), (900, 640, 420), (560, 940, 360)))]; c.restore()
    R = A["u"].draw(c, t, 800, 46.0, .0, m, 0.0); at = lambda x: R[int((x + 160) / 20)][1]; c.save(); c.translate(560, at(560)); geyser(c, t, A["pf"], 330); c.restore(); c.save(); c.translate(250, at(250) + 6); c.scale(.62, .62); bison(c, t); c.restore(); me(c, 830, at(830) + 6, .52, pose("be", [(1.2, dict(ly=1, head=6)), (2.6, dict(Lx=-104, Ly=-60)), (5.4, dict(ly=.9, open=.7, brow=1))], T, dict(Lx=-60, Ly=-20, Rx=104, Ry=-60, lx=-.6, brow=.3))(t), t, amb=(1, .98, .95), rim=(255, 240, 210))
    q = ease((t - 2.9) / .4); [(c.drawPath(curve([(36, y), (110, y)]), pen(7, CREAM, 255 * q)), small(c, nm, 206, y - 18, 48, w="ExtraBold", a=q)) for y, nm in ((800 + 5 * 46, "5 km down"),)]; c.restore(); c.restore(); num(c, N["solid"], "solid rock, at least", t - 5.4, 380, CREAM, 230)
def odds(c, t, T):
    """One red dot, and then the other 729,999: 854 x 854, all of them drawn."""
    u = t / T
    if t < T * .40:
        v = t / (T * .4); cam2(c, t, 1.5, -2 + 3 * v, 1.0 + .06 * v, cy=1100); c.drawPaint(shade(lin((0, 0), (0, H), [rgb((70, 40, 62)), rgb((40, 24, 50))]))); glow(c, 540, 1240, 700, (255, 120, 60), .5); r = random.Random(6); pt = [(540 + r.uniform(-1, 1) * 390, 1240 + r.uniform(-1, 1) * 330, r.uniform(26, 92)) for _ in range(70)]; body = rrect(110, 880, 970, 1600, 120); solid(c, body, (196, 140, 116), hi=.3, lo=.4); c.save(); c.clipPath(body, True)
        for i, (x, y, q) in enumerate(pt): c.drawPath(oval(x, y, q * .55, q * .42), shade(rad((x, y + 4), q * .55, [rgb((255, 226, 130)), rgb((255, 130, 40)), rgb((130, 40, 30))], [0, .6, 1])))
        c.restore(); hy = 60 * abs(math.sin(t * 2.4)); 
        for i in range(8): w = (t * .8 + i / 8) % 1; c.drawCircle(220 + i * 92, 1610 + 260 * w * w, 13 * (1 - .4 * w), fill((255, 150, 60), 255 * (1 - w)))
        me(c, 540, 892, .74, pose("sp", [(.6, dict(bob=40)), (1.0, dict(bob=0)), (1.4, dict(bob=40)), (1.8, dict(bob=0, mouth=1)), (2.2, dict(bob=36)), (2.6, dict(bob=0))], T, dict(Lx=-104, Ly=-60, Rx=104, Ry=-60, brow=.3, ly=.4))(t), t); c.restore(); num(c, "A SPONGE", "not a full tank", t - .5, 380, CREAM, 180)
    else:
        v = t - T * .4; D = T * .6; n = 854; k = ease(v / (D * .62)); step = 300 * (1.17 / 300) ** k; c.drawPaint(fill((18, 14, 40))); px, py = 540, 1130; i0, j0 = 500, 380; ox, oy = lerp(px, px + (i0 - n / 2) * 1.17, k ** 3), lerp(py, py + (j0 - n / 2) * 1.17, k ** 3); c.save(); c.clipRect(skia.Rect.MakeLTRB(ox - (i0 + .5) * step, oy - (j0 + .5) * step, ox + (n - i0 - .5) * step, oy + (n - j0 - .5) * step))
        sh = A.setdefault("dot", picture(64, 64, lambda c: c.drawCircle(0, -32, 25, fill((170, 160, 220))), 1.0)); z = step / sh.width(); m = skia.Matrix(); m.setScaleTranslate(z, z, ox - step / 2, oy - step / 2); c.drawPaint(skia.Paint(Shader=sh.makeShader(skia.TileMode.kRepeat, skia.TileMode.kRepeat, MIP, m))); c.restore(); r_ = max(6, step * .40); glow(c, ox, oy, max(60, r_ * 3), (255, 90, 60), .8); ball(c, ox, oy, r_, (255, 84, 60)); q = ease((k - .9) / .1); c.drawPath(oval(ox, oy, 60), pen(7, SUNNY, 255 * q)); num(c, N["odds"], "the chance this year, says the USGS", v - .9, 380, CREAM, 130)
def outro(c, t, T):
    u = t / T; cam2(c, t, 1.5, -1.5 + 2 * u, 1.0 + .05 * u, cy=1400); g = 1480; c.drawPaint(shade(lin((0, 0), (0, g), [rgb((60, 130, 196)), rgb((150, 206, 226)), rgb((255, 226, 186))]))); [cloud(c, A["cl"][i], x + 10 * t, y, w, .9) for i, (x, y, w) in enumerate(((200, 860, 460), (900, 780, 420), (520, 1020, 360)))]; c.drawPath(poly([(-200, g), (120, g - 230), (330, g - 120), (560, g - 270), (820, g - 110), (1010, g - 210), (1300, g)]), shade(lin((0, g - 270), (0, g), [rgb((150, 170, 200)), rgb((190, 196, 200))]))); r = random.Random(5)
    for i in range(24): c.save(); c.translate(-40 + i * 50, g + 12); pine(c, r.uniform(110, 200), (54, 104, 86), .2); c.restore()
    c.drawPath(poly([(x, g + 10 * math.sin(x * .01)) for x in range(-200, 1301, 30)] + [(1300, 2300), (-200, 2300)]), shade(lin((0, g), (0, H), [rgb((168, 184, 112)), rgb((104, 132, 84)), rgb((58, 84, 68))], [0, .3, 1]))); c.save(); c.translate(800, g + 40); geyser(c, t, A["pf"], 520); c.restore(); c.save(); c.translate(850, 1740); c.scale(.95, .95); bison(c, t); c.restore()
    me(c, 380, 1800, 1.12, pose("ou", [(.1, dict(Rx=112, Ry=-250, eR=1, mouth=1)), (.5, dict(Rx=134, Ry=-240)), (.85, dict(Rx=106, Ry=-256)), (1.2, dict(Rx=134, Ry=-240, head=-6)), (1.6, dict(Rx=108, Ry=-252, head=4))], T, dict(brow=.6, Lx=-104, Ly=-60, fLx=-58, fRx=58))(t), t, amb=(1, 1, 1), rim=(255, 240, 210)); c.restore(); ending(c, t)
def shots(at, total):
    s = {k: x[0] for k, x in at.items()}
    return [(0, hook_a), (s["b1"], rise), (s["b2"], cube), (s["b3"], helens), (s["b4"], layer), (s["b5"], unfair), (s["b6"], below), (s["b7"], odds), (s["outro"], outro)]
FX = [("hit", "hook_a", 0, 1.0, 2.8), ("wind", "hook_a", .1, .8, 2.8), ("wind", "rise", 0, .8, 3.0), ("hit", "rise", 2.6, .5, 1.4), ("hit", "cube", .72, .9, 1.8), ("hit", "cube", 3.2, .4, 1.2), ("wind", "helens", .7, .5, 1.6), ("hit", "helens", 1.9, .5, 1.4), ("wind", "layer", 0, .4, 3.0), ("hit", "unfair", 3.2, .5, 1.4), ("wind", "below", 1.4, .5, 2.4), ("hit", "below", 5.4, .5, 1.4), ("wind", "odds", 2.8, .5, 2.4), ("wind", "outro", 0, .3, 1.6)]
if __name__ == "__main__": main(sys.modules[__name__])
