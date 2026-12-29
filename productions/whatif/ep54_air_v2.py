"""What If 54 in the new style (29 Dec 2026): "What if all the air on Earth disappeared?"   World: a beach at noon under a black sky.
Every number comes from physics_air_gone.py (the old episode's own, two methods each). Commands: see episode.py and NIEUWE_STIJL.md."""
import sys
from episode import *
import physics_air_gone as P
NAME = "air"; T_COL = P.COLUMN_T; BRIGHT = P.BRIGHTER * 100; CM = P.D1 * 100; THIN = P.THINNER
N = dict(noon="12:00", col=f"{T_COL:.0f} tonnes", sun=f"+{BRIGHT:.0f}%", boil="37 °C", out="10 s", sea=f"{CM:.0f} cm", thin=f"{round(THIN, -1):.0f}×")
LINES = [("hook", "What if all the air on Earth disappeared?", 0),
         ("s0", "At noon, the sky turns black. There's nothing left to make it blue.", 0),
         ("s1", "And it's silent. You can scream, but nobody hears you.", .1),
         ("s2", "Ten tonnes of air just left every square metre. As heavy as ten metres of water.", .1),
         ("s3", "Now nothing softens the Sun. It burns thirty-six percent harder.", .1),
         ("s4", "Without air pressure, water boils at thirty-seven degrees. So the water on your tongue starts to boil.", .1),
         ("s5", "You stay awake for about ten seconds.", .35),
         ("s6", "But then, Earth fights back. The oceans boil.", 0), ("s7", "They lose just twenty-four centimetres.", 0), ("s8", "And that steam builds a new sky, sixty times thinner than the old one.", .15),
         ("outro", "Which what if next? Subscribe for tomorrow's what if.", .35)]
WHITE = (255, 250, 236); SX, SY = 800, 690
def ASSETS():
    A["sea"] = Sea(1350); A["st"] = Street(11, palms=False); A["cl"] = [cloud_img(i) for i in (3, 4, 5)]; A["stars"] = Stars(150, 8); A["earth"] = earth_tex(1700, 12, -150, light=(.62, -.55, .56), seed=5, clouds=False); A["puff"] = A["sea"].img
def at_(c, cam, x, y, z, f, rot=0, s=1.0): Street._at(c, cam, x, y, z, f, rot=rot, scale=s)
def scream(name, T, **kw): return pose(name, [(.0, dict(open=1)), (.5, dict(head=5, Ry=-206)), (1.0, dict(head=-5, Ly=-206)), (1.5, dict(head=4)), (2.0, dict(head=-4))], T, {**dict(open=1, brow=.9, Lx=-116, Ly=-190, Rx=116, Ry=-190), **kw})
def beach(c, t, cam, gone, boil, things=(), steam=1.0, shore=1350):
    """Sky, sea, sand, then the things by depth."""
    sky(c, (30, 112, 196), (112, 204, 232), (232, 240, 226), cam.hor, gone)
    if gone > .8: A["stars"].draw(c, t * .2, a=.5 * (gone - .8) * 5)
    sun(c, SX, SY, 70, gone); A["sea"].shore = shore; A["sea"].draw(c, cam, t, boil, gone, steam=steam); A["sea"].shore = 1350; sand(c, cam, shore, gone)
    if gone > .5: glow(c, SX - 100, cam.hor + 300, 700, (255, 246, 220), .16)
    for z, f in sorted(things, key=lambda q: -q[0]): f(c)
def folk(cam, t, x, z, who, p, rot=0, s=1.0): return (z, lambda c: (hard_shadow(c, cam, x, z), at_(c, cam, x, 0, z, lambda c: person(c, p, t, who, who), rot, s)))
# ---------------------------------------------------------------- shots
def hook_a(c, t, T):
    u = t / T; g = clamp(.34 + t / 1.25); cam = Cam(0, 1.15 * M, -4.5 * M + 120 * u, 1150, 1.0 + .03 * u, -2.5 + 4 * u, shake(t, 20)); cam.begin(c); th = []
    p = scream("hk", T, lx=.4, ly=-.7); th.append((40, lambda c: (hard_shadow(c, cam, -180, 40, 150, 520), at_(c, cam, -180, 0, 40, lambda c: explorer(c, p(t), t, rim=WHITE, rim_a=1), -4 + 3 * u, 1.2))))
    th.append((760, lambda c: (hard_shadow(c, cam, -900, 760, 40, 700), at_(c, cam, -880, 0, 760, parasol, -7)))); th.append(folk(cam, t, 480, 420, 3, scream("hk3", T, lx=-.4, ly=-.6)(t))); th.append(folk(cam, t, 760, 640, 2, scream("hk2", T, ly=-.6)(t))); th.append((300, lambda c: (hard_shadow(c, cam, 200, 300, 70, 260), at_(c, cam, 200, 0, 300, lambda c: dog(c, t)))))
    y = 8.6 * M - .5 * 9.81 * M * (t * .9 + .25) ** 2 * .42; th.insert(0, (4200, lambda c: at_(c, cam, 1500 - 60 * t, max(-3 * M, y), 4200, lambda c: balloon(c, sag=clamp(.35 + t * .5)), 10 + 14 * u, 1.35)))
    th.append((-300, lambda c: (hard_shadow(c, cam, 110, -300, 90, 240), at_(c, cam, 110 + 60 * t, 0, -300, lambda c: crab(c, t), 0, .95)))); beach(c, t, cam, g, .75 + .45 * ease(t / 1.2), th, 1.2, 760)
    for i, (x, y0, w) in enumerate(((210, 700, 520), (720, 560, 460), (470, 880, 420))):                 # the last clouds go up and thin out
        q = t + .18; cloud(c, A["cl"][i], x + (x - 540) * .5 * q, y0 - 560 * q * q, w * (1 + .5 * q), .9 * clamp(1 - q / 1.15))
    r = random.Random(6)
    for i in range(26): x = r.uniform(0, W); y0 = r.uniform(300, 1300); L = r.uniform(120, 360); q = (t * 2.4 + r.random()) % 1; c.drawPath(curve([(x, y0 - 900 * q), (x + (x - 540) * .12, y0 - 900 * q - L)]), pen(5, (214, 240, 255), 150 * (1 - g * .8) * math.sin(q * 3.14)))
    c.restore(); solid_text(c, "NO AIR", 540, 360, 230, CREAM, fit=860, sy=1 + .1 * jolt(t + .02))
def noon(c, t, T):
    u = t / T; cam = Cam(0, .75 * M, -5.4 * M + 240 * u, 1300, 1.0, 2 - 4 * u); cam.begin(c); c.drawPaint(fill((3, 4, 12))); A["stars"].draw(c, t * .2, a=.45); sun(c, 640, 720, 74, 1.0); st = A["st"]; th = []
    def pp(x, z, who, k): th.append((z, lambda c: (hard_shadow(c, cam, x, z, 100, 340, .62), at_(c, cam, x, 0, z, lambda c: person(c, pose(f"no{who}", [(.15 * k, dict(ly=-1, head=-12)), (.5 + .1 * k, dict(Rx=88, Ry=-196)), (1.6, dict(Lx=-96, Ly=-180))], T, dict(open=.7, brow=1, lx=.2))(t), t, who, who)))))
    pp(-640, 700, 0, 1); pp(520, 900, 4, 2); pp(-300, 1700, 1, 3)
    p = pose("noon", [(.1, dict(ly=-1, head=-10)), (.5, dict(Rx=112, Ry=-226, eR=1)), (1.5, dict(open=.7, head=-4, lx=-.5)), (2.3, dict(lx=.5))], T, dict(brow=1, open=.4)); th.append((60, lambda c: (hard_shadow(c, cam, 60, 60, 150, 520, .62), at_(c, cam, 60, 0, 60, lambda c: explorer(c, p(t), t, rim=WHITE, rim_a=1)))))
    st.draw(c, cam, t, th, gone=1.0, fogc=(20, 22, 40), sway=0); c.restore(); num(c, N["noon"], "noon, and the sky is black", t - .1, 400, SUNNY, 220)
def horn(c): solid(c, poly([(0, -14), (150, -74), (150, 74), (0, 14)]), (246, 190, 88)); solid(c, oval(150, 0, 20, 76), (255, 226, 160)); solid(c, rrect(-24, -18, 8, 18, 8), (70, 60, 84)); solid(c, rrect(20, 10, 42, 62, 8), (70, 60, 84))
def silent(c, t, T):
    u = t / T; cam = Cam(0, 1.1 * M, -4.3 * M, 1180, 1.0 + .07 * u, -2 + 3 * u); cam.begin(c); th = []; b = .5 + .5 * math.sin(t * 9)
    p = pose("si", [(0, dict(turn=.8, lx=1, Rx=112, Ry=-150, eR=1)), (.3, dict(head=-7, lean=6)), (1.0, dict(head=4, lean=9)), (1.7, dict(head=-6, lean=7)), (2.5, dict(head=0, lx=.4, ly=-.6, lean=0))], T, dict(turn=.8, lx=1, open=1, bad=.5, Rx=112, Ry=-150, eR=1, Lx=-96, Ly=-90))
    def me(c):
        def body(c): o = explorer(c, {**p(t), "open": .55 + .45 * b if t < 2.5 else .2}, t, rim=WHITE, rim_a=1); c.translate(o["R"][0] - 6, o["R"][1] - 30); c.rotate(-8 + 3 * math.sin(t * 22)); c.scale(1.2, 1.2); horn(c)
        hard_shadow(c, cam, -230, 40, 150, 480); at_(c, cam, -230, 0, 40, body, 0, 1.15)
    th.append((40, me)); th.append(folk(cam, t, 390, 200, 1, pose("si1", [(.6, dict(Lx=-60, Ly=-196, head=10)), (1.6, dict(Lx=-118, Ly=-120, Rx=118, Ry=-120, head=-8, brow=1)), (2.4, dict(head=6))], T, dict(lx=-1, brow=.3, mouth=-.6))(t), 0, 1.1)); th.append((900, lambda c: (hard_shadow(c, cam, 900, 900, 40, 700), at_(c, cam, 860, 0, 900, lambda c: parasol(c, (92, 178, 172)), 8))))
    th.append((-250, lambda c: at_(c, cam, 60, 0, -250, bucket, 0, .9))); beach(c, t, cam, 1.0, .5, th, 1, 900); c.restore(); solid_text(c, "SILENCE", 540, 400, 210, CREAM, fit=790, sx=spring(t - .15, 2.6, .5), sy=spring(t - .15, 2.6, .5)) if t > .16 else None
def column(c, t, T):
    """1 m2 of ground with 10 m of water on it (true to scale with the Explorer): the weight of the air that stood there."""
    u = t / T; cam = Cam(0, 2.3 * M, -11.0 * M, 1290, 1.0 + .03 * u, 1.5 - 2.5 * u); cam.begin(c); g = ease((t - .15) / .55); lf = max(0, t - (T - .75)); h = 10 * M * g; y0 = 9 * M * lf * lf * 2.2; x0 = 210
    def col(c):
        a, b, cc, d = cam.at(x0 - M / 2, y0, 0), cam.at(x0 + M / 2, y0, 0), cam.at(x0 + M / 2, y0 + h, 0), cam.at(x0 - M / 2, y0 + h, 0); hard_shadow(c, cam, x0 - 40, 0, 150, 900, .5)
        c.drawPath(poly([cam.at(x0 - M / 2, 0, -M / 2)[:2], cam.at(x0 + M / 2, 0, -M / 2)[:2], cam.at(x0 + M / 2, 0, M / 2)[:2], cam.at(x0 - M / 2, 0, M / 2)[:2]]), fill(SUNNY)); e = cam.at(x0 + M / 2, y0, M)[0] - b[0]
        c.drawPath(poly([a[:2], b[:2], cc[:2], d[:2]]), shade(lin((a[0], 0), (b[0], 0), [rgb((170, 232, 246), 235), rgb((60, 160, 206), 225), rgb((24, 88, 150), 240)], [0, .45, 1]))); q = 26 * cam.zoom; c.drawPath(poly([d[:2], cc[:2], (cc[0] - q, cc[1] - q), (d[0] + q * .2, d[1] - q)]), fill((206, 246, 252), 240)); r = random.Random(3)
        c.save(); c.clipPath(poly([a[:2], b[:2], cc[:2], d[:2]]))
        for i in range(24): yy = a[1] - ((r.random() * 1300 + t * r.uniform(90, 220)) % 1300); c.drawCircle(lerp(a[0] + 10, b[0] - 10, r.random()), yy, r.uniform(3, 9), fill((240, 254, 255), 170))
        c.drawRect(skia.Rect.MakeLTRB(a[0] + 12, -400, a[0] + 26, H), fill((255, 255, 255), 90)); c.restore()
    if t > .7 and lf == 0:
        def rule(c): a, b = cam.at(x0 - M * .72, 0, 0), cam.at(x0 - M * .72, 10 * M, 0); [(c.drawPath(curve([a[:2], (b[0], max(b[1], 540))]), pen(w, col_, al)), c.drawPath(curve([(a[0] - 22, a[1]), (a[0] + 22, a[1])]), pen(w, col_, al))) for w, col_, al in ((14, (8, 8, 24), 160), (7, SUNNY, 255))]
    else: rule = lambda c: None
    p = pose("co", [(.2, dict(ly=-1, head=-14, lx=.8)), (.9, dict(Rx=104, Ry=-206, eR=1)), (T - .6, dict(Lx=-116, Ly=-200, Rx=116, Ry=-210, open=1))], T, dict(open=.6, brow=1, turn=.4))
    beach(c, t, cam, 1.0, .25, [(0, col), (-1, rule), (-60, lambda c: (hard_shadow(c, cam, -330, -60, 150, 480), at_(c, cam, -330, 0, -60, lambda c: explorer(c, p(t), t, rim=WHITE, rim_a=1), 0, 1.0)))]); c.restore()
    num(c, N["col"], "of air gone, per square metre", t - .3, 400, CREAM, 190); small(c, "10 m of water", 290, 960, 62, a=ease((t - 2.2) / .3) * clamp((T - .7 - t) * 6)) if t > 2.2 else None
def burn(c, t, T):
    u = t / T; cam2(c, t, 3, 3 - 5 * u, 1.0 + .10 * u, cy=1200); c.drawPaint(fill((4, 4, 12))); A["stars"].draw(c, t * .2, a=.4); x, y, R = 760, 880, 300 + 26 * u
    glow(c, x, y, 1150, (255, 214, 130), .95); c.save(); c.translate(x, y)
    for i in range(24): a = i / 24 * 6.283 + t * .16; L = 620 + 130 * math.sin(t * 5 + i * 2.3); c.drawPath(poly([(math.cos(a - .055) * R * .96, math.sin(a - .055) * R * .96), (math.cos(a) * L, math.sin(a) * L), (math.cos(a + .055) * R * .96, math.sin(a + .055) * R * .96)]), fill((255, 224, 140), 120))
    c.drawCircle(0, 0, R, shade(rad((0, 0), R, [rgb((255, 255, 250)), rgb((255, 250, 226)), rgb((255, 226, 130))], [0, .7, 1]))); c.restore(); c.drawPath(curve([(-200, 1590), (300, 1530), (800, 1560), (1300, 1520), (1300, 2300), (-200, 2300)], True), shade(lin((0, 1520), (0, 1980), [rgb((255, 232, 180)), rgb((206, 158, 116)), rgb((90, 60, 80))], [0, .3, 1])))
    p = pose("bu", [(.1, dict(Rx=66, Ry=-214, eR=1, lean=-8)), (.9, dict(head=-9, Lx=-116, Ly=-150)), (1.7, dict(Rx=74, Ry=-206, head=-4)), (2.6, dict(lean=-11))], T, dict(lid=.35, bad=.6, open=.5, mouth=-.6, lean=-5, Rx=100, Ry=-150, eR=1, fLx=-66, fRx=56)); c.save(); c.translate(330, 1560); c.drawPath(curve([(60, 6), (-80, 0), (-560, 80), (-560, 130), (-60, 46)], True), fill((30, 14, 40), 170)); c.scale(1.65, 1.65); explorer(c, p(t), t, amb=(1, .95, .86), rim=(255, 236, 170), rim_a=1); c.restore(); c.restore()
    num(c, N["sun"], "more sunlight on your skin", t - (T - 2.0), 400, SUNNY, 220)
def tongue(c, t, T):
    """Very close: a mouth, and the water on the tongue."""
    u = t / T; b = ease((t - .9) / 1.6); cam2(c, t, 2 + 4 * b, -2 + 3 * u, 1.0 + .10 * u, cy=1150); c.drawPaint(shade(lin((0, 0), (0, H), [rgb((226, 158, 118)), rgb((206, 132, 98)), rgb((150, 84, 80))], [0, .6, 1]))); glow(c, 240, 700, 620, (255, 214, 176), .28)
    for q in (-1, 1): c.drawPath(oval(540 + q * 62, 640, 34, 20), skia.Paint(AntiAlias=True, Color=rgb((104, 48, 48), 200), MaskFilter=blur(9)))
    c.drawCircle(540, 560, 190, shade(rad((490, 500), 210, [rgb((250, 194, 156), 220), rgb((226, 158, 118), 0)]))); o = 1 + .02 * math.sin(t * 7); lip = curve([(90, 1130), (300, 930), (460, 880), (540, 905), (620, 880), (780, 930), (990, 1130), (840, 1450 * o), (540, 1560 * o), (240, 1450 * o)], True); solid(c, lip, (206, 84, 92), hi=.25, lo=.3)
    inn = curve([(170, 1130), (330, 1010), (540, 985), (750, 1010), (910, 1130), (780, 1380 * o), (540, 1460 * o), (300, 1380 * o)], True); c.drawPath(inn, fill((60, 14, 32))); c.save(); c.clipPath(inn, True)
    for i in range(8): x = 230 + i * 88; solid(c, rrect(x, 940, x + 84, 1078 + 18 * math.sin((i + .5) / 8 * 3.14), 24), (252, 248, 238), hi=.2, lo=.14)
    tg = curve([(230, 1560), (250, 1290), (380, 1190), (540, 1210), (700, 1190), (830, 1290), (850, 1560)], True); solid(c, tg, (238, 112, 120), hi=.4, lo=.3); c.drawPath(curve([(540, 1218), (532, 1330), (540, 1470)]), pen(12, (190, 70, 92), 150)); r = random.Random(5)
    for i in range(46):                                                       # the wet film rolls up into bubbles and bursts
        x = r.uniform(280, 800); y = 1240 + abs(x - 540) * .12 + r.uniform(0, 200); v = (t * r.uniform(1.1, 2.0) + r.random()) % 1; q = r.uniform(14, 40) * ease(v * 1.5) * b; al = 255 * clamp((1 - v) * 6)
        if q > 1: c.drawCircle(x, y - 60 * v, q, shade(rad((x - q * .3, y - 60 * v - q * .35), q * 1.4, [rgb((255, 255, 255), al), rgb((214, 238, 250), al * .35), rgb((255, 255, 255), al * .85)], [0, .5, 1])))
    c.restore()
    for i in range(9): w = (t * .7 + i / 9) % 1; d = 110 + 200 * w; c.drawImageRect(A["puff"][i % 4], skia.Rect.MakeXYWH(540 + (i - 4) * 74 - d + 40 * math.sin(i + t), 1240 - d - 560 * w, 2 * d, 2 * d), MIP, skia.Paint(Alphaf=.5 * b * math.sin(3.14 * w)))
    c.restore(); num(c, N["boil"], "is now enough to boil water", t - .5, 400, CREAM, 210)
def out10(c, t, T):
    u = t / T; cam = Cam(0, 1.0 * M, -4.2 * M, 1190, 1.0 + .06 * u, 2 - 4 * u); cam.begin(c); f = ease((t - .75) / .7); th = []; sw = 6 * math.sin(t * 4) * (1 - f)
    p = pose("o1", [(.1, dict(head=14, lid=.3)), (.7, dict(lid=1, Lx=-60, Ly=-20, Rx=60, Ry=-20, open=.2, head=24))], T, dict(open=.6, brow=.5, lid=.1, Lx=-90, Ly=-170, Rx=80, Ry=-60)); th.append((60, lambda c: (hard_shadow(c, cam, 190, 60, 130, 420), at_(c, cam, 190 - 150 * f, 0, 60, lambda c: person(c, p(t), 1.0 if t > .7 else t, 2, 2), sw - 34 * f, 1.18))))
    q = pose("o2", [(.55, dict(Rx=122, Ry=-104, lx=1, lean=6)), (.95, dict(Rx=128, Ry=-140, bob=12, ly=.4, open=.8)), (1.6, dict(ly=.7, open=.3))], T, dict(turn=.6, lx=.8, brow=.9, open=.5, Lx=-80, Ly=-60, Rx=96, Ry=-60, fLx=-66, fRx=60)); th.append((30, lambda c: (hard_shadow(c, cam, -250, 30, 150, 480), at_(c, cam, -250, 0, 30, lambda c: explorer(c, q(t), t, rim=WHITE, rim_a=1), 0, 1.15))))
    th.append((900, lambda c: at_(c, cam, 900, 0, 900, lambda c: parasol(c, (246, 190, 88)), 8))); beach(c, t, cam, 1.0, .4 + .3 * u, th); c.restore(); num(c, N["out"], "and you pass out", t - .5, 400, CORAL, 230)
def boat(c): solid(c, curve([(-250, -64), (-190, 34), (0, 60), (190, 34), (260, -84), (180, -46), (0, -36), (-180, -46)], True), CORAL); c.drawPath(curve([(-232, -40), (0, -14), (240, -56)]), pen(9, CREAM))
def boil(c, t, T):
    u = t / T; cam = Cam(0, 2.2 * M, -4 * M + 200 * u, 940, 1.0, -4 + 7 * u, (8 * math.sin(t * 23), 9 * math.sin(t * 29))); cam.begin(c); sky(c, gone=1.0, hor=940); A["stars"].draw(c, t * .2, a=.4); sun(c, 830, 640, 70, 1.0); s = A["sea"]; old = s.shore; s.shore = -300; s.draw(c, cam, t * 1.25, .75 + .5 * ease(u), 1.0, steam=1.1); s.shore = old
    p = scream("bo", T); y = 40 * math.sin(t * 6); x, yy, k = cam.at(-60, 0, 260); c.save(); c.translate(x, yy - 30 + y); c.rotate(12 * math.sin(t * 5.1)); c.scale(k * 1.25, k * 1.25); c.save(); c.clipRect(skia.Rect.MakeLTRB(-400, -800, 400, -30)); c.translate(0, 70); explorer(c, p(t), t, rim=WHITE, rim_a=1); c.restore(); boat(c); c.restore()
    for i in range(7): w = (t * .9 + i / 7) % 1; d = 90 + 170 * w; c.drawImageRect(A["puff"][i % 4], skia.Rect.MakeXYWH(120 + i * 150 - d, 1720 - 900 * w - d, 2 * d, 2 * d), MIP, skia.Paint(Alphaf=.55 * math.sin(3.14 * w)))
    c.restore(); solid_text(c, "THE OCEANS", 540, 340, 150, CREAM, fit=880, sx=spring(t - T * .5, 2.6, .45), sy=spring(t - T * .5, 2.6, .45)) if t > T * .5 + .02 else None; solid_text(c, "BOIL", 540, 520, 210, CORAL, fit=880, sx=spring(t - T * .5 - .12, 2.6, .45), sy=spring(t - T * .5 - .12, 2.6, .45)) if t > T * .5 + .14 else None
def lose(c, t, T):
    """The harbour wall: the old water line and the new one, 24 cm lower, next to the Explorer."""
    u = t / T; cam2(c, t, 2, 1.5 - 2.5 * u, 1.0 + .08 * u, cy=1150); c.drawPaint(fill((4, 5, 14))); A["stars"].draw(c, t * .2, a=.4); sun(c, 860, 660, 64, 1.0); k = 2.35; top = 1230; c.drawRect(skia.Rect.MakeLTRB(-200, top, 640, H + 300), shade(lin((0, top), (0, H), [rgb((214, 200, 190)), rgb((150, 136, 146)), rgb((80, 70, 96))], [0, .3, 1]))); c.drawRect(skia.Rect.MakeLTRB(-200, top - 34, 676, top + 16), fill((238, 226, 210))); r = random.Random(3)
    for j in range(7): [c.drawPath(rrect(-190 + i * 210 + (j % 2) * 105, top + 30 + j * 104, -190 + i * 210 + (j % 2) * 105 + 200, top + 124 + j * 104, 12), fill((24, 16, 44), 16 + r.randint(0, 34))) for i in range(4) if -190 + i * 210 + (j % 2) * 105 + 200 < 640]
    y0 = top + 120; d = CM / 100 * M * k * ease((t - .35) / (T * .5)); c.drawRect(skia.Rect.MakeLTRB(-200, y0, 640, y0 + d), fill((62, 118, 112), 150)); p = pose("lo", [(.2, dict(lean=16, ly=1, lx=1, head=10)), (1.2, dict(open=.6)), (1.9, dict(head=2, lx=.2, ly=0))], T, dict(turn=.6, lx=1, ly=.7, brow=.7, lean=8, Lx=-90, Ly=-120, Rx=100, Ry=-130)); c.save(); c.translate(300, top - 30); c.scale(1.2, 1.2); explorer(c, p(t), t, rim=WHITE, rim_a=1); c.restore()
    water(c, y0 + d, t, (22, 92, 130), (150, 214, 226), 8, .96, 900, x0=-200, x1=W + 200); [ball(c, x, y0 + d + 40 + (i * 61) % 300, 8 + (i * 7) % 20 + 5 * math.sin(t * 9 + i), (150, 216, 230), hi=.7) for i, x in enumerate(range(60, 1080, 54))]
    for i in range(7): w = (t * .8 + i / 7) % 1; q = 60 + 130 * w; c.drawImageRect(A["puff"][i % 4], skia.Rect.MakeXYWH(700 + (i * 97) % 330 - q, y0 - 480 * w - q, 2 * q, 2 * q), MIP, skia.Paint(Alphaf=.6 * math.sin(3.14 * w)))
    x = 730; a = ease((t - .5) / .3)
    for w, col, al in ((18, (10, 8, 30), 170), (10, SUNNY, 255)): c.drawPath(curve([(x, y0), (x, y0 + d)]), pen(w, col, al * a)); [c.drawPath(curve([(x - 44, y), (x + 44, y)]), pen(w, col, al * a)) for y in (y0, y0 + d)]
    c.restore(); num(c, N["sea"], "of every ocean, gone", t - .45, 370, CREAM, 200, sub2="if the sea stays at 15 °C")
def newsky(c, t, T):
    u = t / T; cam2(c, t, 1.5, -4 + 6 * u, 1.0 + .10 * u, cy=1300); c.drawPaint(fill((3, 4, 12))); A["stars"].draw(c, t, dx=-t * 30); g = ease((t - .2) / 2.4); x, y, R = 540, 1560, 760; globe(c, A["earth"], x, y, R, (170, 196, 240), .10 + .55 * g, rot=-10 + 5 * t); r = random.Random(12)
    c.save(); c.translate(x, y)
    for i in range(70):                                                       # steam leaves the sea, spreads and becomes a thin veil
        a = r.uniform(0, 6.283); d = R * math.sqrt(r.random()) * .97; w = clamp((g * 1.5 - r.random() * .5)); q = R * r.uniform(.10, .24) * w; px, py = math.cos(a + t * .05) * d, math.sin(a + t * .05) * d; sq = max(.25, math.sqrt(max(0, 1 - (d / R) ** 2)))
        if q > 2: c.save(); c.translate(px, py); c.rotate(math.degrees(a)); c.scale(sq, 1); c.drawImageRect(A["puff"][i % 4], skia.Rect.MakeXYWH(-q, -q, 2 * q, 2 * q), MIP, skia.Paint(Alphaf=.42 * w)); c.restore()
    c.restore(); p = pose("ns", [(.3, dict(Rx=112, Ry=-224, eR=1, ly=1, head=8)), (1.3, dict(open=.6, Lx=-128, Ly=-150)), (2.4, dict(ly=.1, lx=0, mouth=1, open=.1, head=-4))], T, dict(brow=.8, ly=.6, lx=.4)); c.save(); c.translate(320, 1080 + 14 * math.sin(t * 1.8)); c.rotate(-14 + 5 * math.sin(t)); c.scale(.95, .95); explorer(c, p(t), t, rim=(190, 214, 255), rim_a=.9); c.restore(); c.restore()
    num(c, N["thin"], "thinner than the old sky", t - (T - 2.4), 400, SUNNY, 230)
def outro(c, t, T):
    u = t / T; cam = Cam(0, 1.1 * M, -4.6 * M + 120 * u, 1130, 1.0, 1 - 2 * u); cam.begin(c); c.drawPaint(shade(lin((0, 0), (0, 1130), [rgb((8, 8, 26)), rgb((42, 44, 86)), rgb((166, 150, 178))], [0, .6, 1]))); A["stars"].draw(c, t * .2, a=.35); sun(c, 850, 800, 62, .6); A["sea"].draw(c, cam, t, .7, .8); sand(c, cam, 1350, .8); hard_shadow(c, cam, -40, 40, 150, 520, .4)
    p = pose("ou", [(.1, dict(Rx=112, Ry=-250, eR=1, mouth=1)), (.5, dict(Rx=134, Ry=-240)), (.85, dict(Rx=106, Ry=-256)), (1.2, dict(Rx=134, Ry=-240, head=-6)), (1.6, dict(Rx=108, Ry=-252, head=4))], T, dict(brow=.5, Lx=-110, Ly=-100)); at_(c, cam, 650, 0, 700, lambda c: parasol(c), 6); at_(c, cam, 330, 0, 260, lambda c: dog(c, t)); at_(c, cam, 230, 0, -260, lambda c: crab(c, t * .5), 0, .9); at_(c, cam, -60, 0, 40, lambda c: explorer(c, p(t), t, rim=(230, 220, 255), rim_a=.9), 0, 1.1); c.restore(); ending(c, t)
def shots(at, total):
    s = {k: x[0] for k, x in at.items()}
    return [(0, hook_a), (s["s0"], noon), (s["s1"], silent), (s["s2"], column), (s["s3"], burn), (s["s4"], tongue), (s["s5"], out10), (s["s6"], boil), (s["s7"], lose), (s["s8"], newsky), (s["outro"], outro)]
FX = [("wind", "hook_a", 0, .8, 2.4), ("hit", "hook_a", 0, .6, 1.8), ("hit", "noon", .1, .5, 1.5), ("wind", "column", 0, .5, 1.6), ("hit", "column", .7, .6, 1.6), ("wind", "burn", 0, .5, 2.0), ("hit", "tongue", .5, .4, 1.2), ("wind", "tongue", 1.2, .3, 2.0), ("hit", "out10", 1.35, .5, 1.4), ("wind", "boil", 0, .8, 2.6), ("hit", "boil", "h", .7, 1.8), ("hit", "lose", .45, .4, 1.2), ("wind", "newsky", 0, .5, 2.6), ("wind", "outro", 0, .3, 1.2)]
if __name__ == "__main__": main(sys.modules[__name__])
