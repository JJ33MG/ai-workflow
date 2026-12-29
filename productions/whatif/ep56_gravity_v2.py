"""What If 56 in the new style (29 Dec 2026): "What if gravity switched off for five seconds?"   World: a street on a clear morning.
Numbers: physics_gravity_off.py (the old episode's own) and physics_gravity_jump.py (new: what happens to somebody who had just
jumped). People, cars and the fall move in real time with those formulas. Commands: see episode.py and NIEUWE_STIJL.md."""
import sys
from episode import *
import physics_gravity_off as P, physics_gravity_jump as J
NAME = "gravity"; G = P.method1(); T5 = J.T
N = dict(spin=f"{G['v']:.0f} m/s", fly=f"{G['dist'] / 1e3:.1f} km", rise=f"{G['rise'] * 100:.0f} cm", jump=f"{J.RISE:.0f} m", air=f"{G['air']:.0f} m", moon=f"{G['moon_d'] / 1e3:.0f} km", off=f"{G['moon_off'] * 100:.1f} cm", hit="60 km/h")
assert 58 < J.steps()[1] * 3.6 < 62
LINES = [("hook", "What if gravity switched off for five seconds?", 0),
         ("s0a", "At the equator, Earth spins you at four hundred sixty-five metres per second.", 0),
         ("s0b", "Without gravity, you fly straight on. But the ground turns with you.", 0),
         ("s1", "So after five seconds, you hang just forty-two centimetres up.", .15),
         ("s2", "Unless you had just jumped. Then nothing stops you: fourteen metres up.", .25),
         ("s3", "High in the sky, the air falls upward. A hundred and twenty-three metres, higher than the Statue of Liberty.", 0),
         ("s4a", "The Moon flies straight on for five kilometres.", 0), ("s4b", "It leaves its path by just three point four centimetres.", .1),
         ("s5", "Then gravity's back. If you stood still, it's like stepping off a chair.", .1),
         ("s6", "But if you jumped, you fall five storeys, and hit the street at sixty kilometres per hour.", .75),
         ("outro", "Which what if next? Subscribe for tomorrow's what if.", .35)]
WARM = (255, 196, 120)
def lift(tt): return G["rise"] * M * clamp(tt / T5) ** 2                    # who stood still, tt seconds after gravity went
def ASSETS():
    A["st"] = Street(5); A["cl"] = [cloud_img(i) for i in range(1, 6)]; A["pole"] = earth_tex(1700, 88, 20, light=(-.3, -.75, .6), seed=12); A["stars"] = Stars(); A["moon"] = moon_tex(1500, light=(-.6, -.35, .7))
    A["f1"] = facade(8, PASTEL[2], 6, 4, q=.8); A["f2"] = facade(41, PASTEL[2], 6, 3); A["lib"] = picture(300, 1000, liberty, 1.3); A["city"] = skyline(31, w=2600, h=420, lo=.2, hi=.75, col=(120, 150, 190), rim=(255, 236, 210), lit_=0, win=7, bw=(50, 110))
def day(c, t, hor, shift=0): sky(c, hor=hor); sun(c, 770, 560 + shift); cloud(c, A["cl"][0], 300 + 9 * t, 690 + shift, 560, .95); cloud(c, A["cl"][1], 830 + 6 * t, 980 + shift, 420, .9)
def flail(name, T, seed=0, big=1.0):
    r = random.Random(seed); ks = []
    for k in range(int(T / .34) + 2): ks.append((k * .34 + r.uniform(0, .1), dict(Lx=-r.uniform(80, 128) * big, Ly=-r.uniform(60, 230), Rx=r.uniform(80, 128) * big, Ry=-r.uniform(60, 230), fLx=-r.uniform(20, 80), fRx=r.uniform(20, 80), fLy=-r.uniform(0, 70), fRy=-r.uniform(0, 70), head=r.uniform(-12, 12))))
    return pose(name, ks, T, dict(open=.85, brow=.9, lx=.2, ly=.4, Lx=-118, Ly=-200, Rx=116, Ry=-190, fLx=-60, fRy=-50))
def rope(c, a, b, t):
    """A skipping rope between two hands, floating."""
    m = ((a[0] + b[0]) / 2 + 60 * math.sin(t * 2.2), max(a[1], b[1]) + 300 + 50 * math.sin(t * 3)); p = skia.Path(); p.moveTo(*a); p.cubicTo(a[0] - 200, m[1] - 60, m[0] - 160 + 70 * math.sin(t * 3), m[1], m[0], m[1]); p.cubicTo(m[0] + 160, m[1] + 20, b[0] + 220, m[1] - 90 * math.cos(t * 2), *b); c.drawPath(p, pen(9, (250, 232, 120))); c.drawPath(p, pen(3, (255, 255, 230), 160))
def cup(c): solid(c, poly([(-34, -52), (34, -52), (25, 52), (-25, 52)]), (250, 244, 232)); solid(c, rrect(-40, -66, 40, -48, 6), (70, 50, 50)); c.drawPath(poly([(-31, -16), (31, -16), (28, 22), (-28, 22)]), fill(CORAL))
def board(c): solid(c, rrect(-150, -14, 150, 14, 14), (92, 188, 176)); [ball(c, x, 30, 18, (250, 240, 220)) for x in (-96, 96)]
def football(c, r=62): ball(c, 0, 0, r, (248, 246, 240), lo=.35); [c.drawPath(poly([(math.cos(a + b) * r * .3 + math.cos(a) * d, math.sin(a + b) * r * .3 + math.sin(a) * d) for b in (0, 1.257, 2.513, 3.77, 5.027)]), fill((44, 44, 66))) for a, d in ((0, 0), (.6, r * .72), (2.7, r * .74), (4.6, r * .72))]
def jets(c, tt, n=70, v=6.3, top=2.0):
    """A burst water pipe: with gravity a 2 m plume; the drops that were on their way go on for ever."""
    r = random.Random(3)
    for i in range(n):
        born = r.uniform(-.6, tt); a = r.uniform(-.13, .13); u = tt - born; vv = v * r.uniform(.8, 1.0); y = vv * u * M; x = a * y; s = r.uniform(8, 20)
        c.drawPath(oval(x, -y, s, s * 1.25), shade(rad((x - s * .3, -y - s * .4), s * 1.6, [rgb((255, 255, 255), 240), rgb((150, 214, 240), 220), rgb((60, 130, 190), 200)], [0, .4, 1])))
# ---------------------------------------------------------------- shots
def loose(c, t, T, tt0, cam, hero, extra=True, texty=None):
    """The street while gravity is away; tt = seconds since it went. Everybody in the air had just jumped."""
    tt = tt0 + t; day(c, t, cam.hor, (cam.hor - 1400) * .55); L = lift(tt); st = A["st"]; j = []
    def fly(x, z, v, who, rot, w=0):
        y = v * tt * M; j.append((z, lambda c: (st.shadow(c, cam, x, y, z), st._at(c, cam, x, y, z, lambda c: person(c, flail(f"fl{who}{T:.2f}", T, who)(t), t, who, who), rot=rot + w * t))))
    if extra: fly(-520, 900, 2.2, 1, -14, 9); fly(560, 1500, 2.8, 3, 20, -8); fly(-60, 2300, 2.5, 2, 6, 14); fly(700, 3300, 1.9, 0, -20, 10); fly(-760, 3000, 2.7, 4, 12, -12)
    def stand(x, z, who): j.append((z, lambda c: (st.shadow(c, cam, x, L, z), st._at(c, cam, x, L, z, lambda c: person(c, pose(f"st{who}{T:.2f}", [(.1, dict(ly=-1, head=-8)), (.5, dict(Lx=-110, Ly=-130, Rx=108, Ry=-140))], T, dict(Lx=-66, Ly=-20, Rx=66, Ry=-20, open=.5, brow=.8))(t), t, who, who)))))
    stand(-900, 2100, 3); stand(960, 2500, 2)
    j.append((620, lambda c: (st.shadow(c, cam, 470, 1.7 * tt * M, 620, 100), st._at(c, cam, 470, 1.7 * tt * M, 620, lambda c: dog(c, t, air=1), rot=-18 + 14 * t, scale=1.15)))); j.append((1250, lambda c: st._at(c, cam, -1010, 0, 1250, lambda c: jets(c, tt + 1))))
    st.draw(c, cam, t, j + hero, lift=L)
def hook_a(c, t, T):
    u = t / T; tt = .85 + t; cam = Cam(0, .55 * M, -4.6 * M, 1330 + 270 * ease(u) + 30 * u, 1.0, -3 + 5 * u, shake(t, 16)); cam.begin(c); p = flail("hero", T, 11, 1.1); y = (.16 + .84 * t) * M; o = {}
    def hero(c): A["st"].shadow(c, cam, -40, y, 60); A["st"]._at(c, cam, -40, y, 60, lambda c: (o.update(explorer(c, p(t), t, rim=WARM, rim_a=.8))), rot=-10 + 16 * t, scale=1.25)
    loose(c, t, T, .85, cam, [(60, hero)]); 
    for f, x, y0, v, k, r0, w in ((cup, 170, 1420, -210, 1.5, 20, 60), (football, 930, 1240, -260, 1.25, 0, 50), (board, 830, 1690, -170, 1.35, -24, -30)): c.save(); c.translate(x + 20 * t, y0 + v * t); c.rotate(r0 + w * t); c.scale(k, k); f(c); c.restore()
    c.restore(); solid_text(c, "NO GRAVITY", 540, 330, 170, CREAM, fit=900, sy=1 + .1 * jolt(t + .02)); small(c, "for five seconds", 540, 424, 66, w="ExtraBold")
def planet(c, t, a, r, cy, streak=0): c.drawPaint(fill((3, 5, 18))); A["stars"].draw(c, t, dx=t * 60); globe(c, A["pole"], 540, cy, r, (110, 180, 255), .8, rot=a)
def spin(c, t, T):
    u = t / T; cam2(c, t, 2, 2 - 3 * u, 1.0 + .10 * u, cy=1200); R = 1150; cy = 2330; planet(c, t, -9 - 16 * t, R, cy)
    p = pose("spin", [(0, dict(lean=-9, Lx=-128, Ly=-128, Rx=124, Ry=-150, open=.5)), (.8, dict(Rx=128, Ry=-90, lx=-1)), (1.6, dict(Lx=-130, Ly=-170, open=.2, mouth=.6))], T, dict(brow=.7, lx=-.6, fLx=-66, fRx=56))
    for i in range(16): y = 640 + i * 34; x = ((i * 271 - t * (2300 + 90 * (i % 4))) % 1700) - 300; c.drawPath(curve([(x, y), (x + 170 + 14 * (i % 5) * 4, y)]), pen(6, (200, 230, 255), 120))
    c.save(); c.translate(540, cy - R + 8); c.scale(1.25, 1.25); explorer(c, p(t), t, rim=(120, 190, 255), rim_a=.9); c.restore(); c.restore(); num(c, N["spin"], "faster than sound", t - 1.7, 400, CREAM, 190)
def fly(c, t, T):
    u = t / T; cam2(c, t, 3, -5 + 3 * u, 1.04 + .06 * u, cy=1100); planet(c, t, -20 - 7 * t, 2500, 3950 - 20 * u)
    for i in range(9): y = 560 + i * 104; x = ((i * 413 - t * 3000) % 1900) - 400; c.drawPath(curve([(x, y), (x + 340, y)]), pen(6, (220, 238, 255), 110))
    p = pose("fly", [(0, dict(lean=0, Lx=-122, Ly=-210, Rx=-40, Ry=-30, fLx=20, fRx=70, fLy=-20)), (.9, dict(Ly=-190, Rx=60, Ry=-60, fRy=-30)), (1.8, dict(Lx=-126, Ly=-200, lx=-.4, ly=.9))], T, dict(open=.4, brow=.6, lx=-.8, turn=-.5, Lx=-122, Ly=-200)); c.save(); c.translate(620 - 90 * u, 1220 + 18 * math.sin(t * 2.4)); c.rotate(-62 + 5 * math.sin(t * 1.9)); c.scale(1.35, 1.35); c.translate(0, 190); explorer(c, p(t), t, rim=(120, 190, 255), rim_a=.9); c.restore(); c.restore()
    num(c, N["fly"], "straight on, in five seconds", t - .35, 400, SUNNY, 190)
def rise(c, t, T):
    u = t / T; tt = 2.0 + t * 3.0 / max(.1, T - .9); L = lift(tt); cam = Cam(0, .62 * M, -5.4 * M + 130 * u, 1290, 1.0, 1.5 - 2.5 * u); cam.begin(c); day(c, t, 1290); st = A["st"]; j = []
    def st_(x, z, who, tw=0): j.append((z, lambda c: (st.shadow(c, cam, x, L, z), st._at(c, cam, x, L + 4 * math.sin(t * 2 + who), z, lambda c: person(c, pose(f"ri{who}", [(.2, dict(ly=1, head=6)), (1.0 + .1 * who, dict(Lx=-104, Ly=-110, Rx=104, Ry=-120, open=.5)), (2, dict(ly=.2, head=0, Lx=-96, Ly=-80))], T, dict(Lx=-66, Ly=-14, Rx=66, Ry=-14, brow=.8, open=.2))(t), t, who, who)))))
    st_(-470, 260, 2); st_(640, 700, 1); st_(-900, 1300, 0); st_(330, 1700, 4)
    j.append((620, lambda c: (st.shadow(c, cam, -230, L, 620, 90), st._at(c, cam, -230, L, 620, lambda c: dog(c, t, air=.5)))))
    p = pose("rise", [(.2, dict(ly=1.2, head=8)), (.9, dict(Lx=-126, Ly=-140, Rx=128, Ry=-150)), (1.7, dict(ly=.1, lx=-.2, head=-4, open=.25, mouth=.9)), (2.3, dict(Rx=130, Ry=-120))], T, dict(open=.5, brow=.7)); hz = 0; hx = 40
    j.append((hz, lambda c: (st.shadow(c, cam, hx, L, hz, 150), st._at(c, cam, hx, L, hz, lambda c: explorer(c, p(t), t, rim=WARM, rim_a=.8)))))
    st.draw(c, cam, t, j, lift=L); a, b = cam.at(hx + 175, 0, hz), cam.at(hx + 175, L, hz); k = ease(t / .3)
    for w, col, al in ((16, (20, 14, 50), 150), (9, SUNNY, 255)): c.drawPath(curve([a[:2], b[:2]]), pen(w, col, al * k)); [c.drawPath(curve([(q[0] - 30, q[1]), (q[0] + 30, q[1])]), pen(w, col, al * k)) for q in (a, b)]
    c.restore(); num(c, N["rise"], "that's all, if you stood still", t - 1.6, 400, CORAL, 210, sub2="on the equator, gravity off everywhere")
def wallshot(c, t, y, k=1.06):
    """In front of a house, the eye at y metres above the pavement."""
    foot = 1060 + y * M * k; sky(c, hor=1500); cloud(c, A["cl"][2], 860, 900 + (y - 9) * 40, 520, .9); f, w, h = A["f1"]; x0 = 540 - 1290 * k
    c.drawImageRect(f, skia.Rect.MakeXYWH(x0, foot - h * k, w * k * 1.0, h * k), MIP, skia.Paint()); c.drawRect(skia.Rect.MakeLTRB(x0 + w * k, foot - h * k, x0 + w * k + 26, foot), fill(dark(PASTEL[2], .5))); c.drawRect(skia.Rect.MakeLTRB(-200, foot, W + 200, foot + 900), fill((236, 214, 190)))
    c.drawPaint(shade(lin((0, 0), (W, H), [rgb((255, 236, 190), 60), rgb((40, 30, 90), 70)]))); return foot
def jump(c, t, T):
    tt = clamp(5 - (T - .55 - t), 0, 5.35); h = J.V0 * tt + G["rise"] * (tt / 5) ** 2; k = 1.06; cam2(c, t, 2, 2 - 3 * t / T, 1.02); foot = wallshot(c, t, h + .4 + .5 * math.sin(t * .8), k)
    bw = 2.6 * M * k; x0 = 540 - 1290 * k
    for b, fl, who in ((1, 2, 2), (2, 1, 4), (1, 4, 1), (2, 3, 0)):                    # neighbours at their windows
        x = x0 + (b + .5) * bw; y = foot - (fl * 3 + .62) * M * k; dy = (foot - h * M * k) - y; c.save(); c.clipRect(skia.Rect.MakeXYWH(x - 105 * k, y - 330 * k, 210 * k, 331 * k)); c.translate(x, y + 150 * k); c.scale(k, k); person(c, {**REST, "Lx": -92, "Ly": -150, "Rx": 92, "Ry": -156 - 20 * math.sin(t * 9), "open": .8, "brow": 1, "lx": clamp((540 - x) / 300, -1, 1), "ly": clamp(dy / 500, -1, 1), "head": 6 if x < 540 else -6}, t, who, who); c.restore()
    p = flail("jump", T, 21, 1.08); c.save(); c.translate(590, foot - h * M * k); c.rotate(-8 + 7 * math.sin(t * 1.3)); c.scale(k * 1.12, k * 1.12); q = c.getTotalMatrix(); o = explorer(c, p(t), t, rim=WARM, rim_a=.8); rope(c, o["L"], o["R"], t); c.restore(); c.restore()
    num(c, f"{min(h, J.RISE):.0f} m", "and still going up", t - .15, 400, SUNNY, 220)
def liberty(c):
    """The statue on its pedestal, 93 m = 930 units, foot on (0, 0); torch at the top."""
    g = (112, 178, 160); s = (206, 188, 164); L = (-1, -.2); solid(c, poly([(-130, 0), (130, 0), (112, -90), (-112, -90)]), s, light=L); solid(c, poly([(-74, -90), (74, -90), (56, -410), (-56, -410)]), s, light=L); solid(c, rrect(-78, -440, 78, -404, 4), s, light=L); [c.drawRect(skia.Rect.MakeLTRB(-40 + i * 32, -360, -24 + i * 32, -170), fill(dark(s, .5), 170)) for i in range(3)]
    solid(c, curve([(-62, -440), (-56, -600), (-40, -716), (0, -734), (40, -716), (54, -600), (62, -440)], True), g, light=L); [c.drawPath(curve([(-40 + i * 20, -446), (-30 + i * 15, -580), (-20 + i * 10, -700)]), pen(4, dark(g, .4), 130)) for i in range(5)]
    tube(c, (-30, -706), (-52, -800), 14, 11, g); tube(c, (-52, -800), (-46, -876), 11, 8, g); solid(c, rrect(-60, -888, -32, -874, 3), g); solid(c, curve([(-58, -888), (-46, -930), (-34, -888)], True), (255, 206, 96)); tube(c, (34, -700), (52, -640), 15, 13, g); solid(c, rrect(36, -690, 66, -610, 4), dark(g, .1)); ball(c, 0, -768, 27, g); [c.drawPath(poly([(math.cos(a) * 24 - 4, -778 - math.sin(a) * 18), (math.cos(a) * 24 + 4, -778 - math.sin(a) * 18), (math.cos(a) * 54, -782 - math.sin(a) * 44)]), fill(lite(g, .2))) for a in (.35, .82, 1.3, 1.84, 2.3, 2.79)]
def air(c, t, T):
    """At the same scale: the statue 93 m, and how far the air a few kilometres up falls upward: 123 m."""
    u = t / T; cam2(c, t, 2.5, -2 + 3 * u, 1.0 + .07 * u, cy=1200); sky(c, (26, 100, 180), (110, 192, 224), (250, 226, 196), 1500); px = 7.0; base = 1560; tt = clamp((t - .1) / (T * .52)) * 5; up = .5 * G["air_v"] / 5 * tt * tt * px; sun(c, 860, 660)
    c.drawRect(skia.Rect.MakeLTRB(-200, base - 6, W + 200, H + 200), shade(lin((0, base), (0, H), [rgb((110, 180, 200)), rgb((40, 92, 140))]))); [c.drawPath(curve([(((i * 197 + t * 20) % 1400) - 160, base + 26 + (i * 53) % 330), (((i * 197 + t * 20) % 1400) - 40, base + 26 + (i * 53) % 330)]), pen(5, (220, 244, 250), 120)) for i in range(16)]
    im = A["lib"]; h = 1000 * px / 10; w = h * im.width() / im.height(); c.drawImageRect(im, skia.Rect.MakeXYWH(300 - w / 2, base - h, w, h), MIP, skia.Paint()); solid(c, rrect(150, base - 14, 460, base + 26, 16), (150, 160, 130))
    for i, (x, dy, w) in enumerate(((820, 60, 640), (560, 20, 520), (1010, 150, 560), (140, 110, 480), (690, 170, 520))):
        yy = base - 60 - up + dy; hh = w * .42
        for g in range(5): c.drawPath(curve([(x - w * .3 + g * w * .15, yy + hh * .3), (x - w * .3 + g * w * .15, yy + hh * .3 + min(up, 330) * (.6 + .1 * (g % 3)))]), pen(9, (255, 255, 255), 90)) if up > 20 and tt < 5 else None
        cloud(c, A["cl"][i], x + 8 * t, yy + 16 * math.sin(t * 1.4 + i), w)
    c.restore(); num(c, f"{G['air_v'] / 10 * tt * tt:.0f} m", "the air falls upward", t - .1, 370, CREAM, 200, sub2="the statue: 93 m")
def moon_a(c, t, T):
    u = t / T; cam2(c, t, 1.5, 4 - 5 * u, 1.0 + .12 * u); c.drawPaint(fill((3, 4, 14))); A["stars"].draw(c, t, dx=-t * 240); x = 700 - 210 * u; globe(c, A["moon"], x, 1190, 560, (255, 240, 214), .3)
    for i in range(9): y = 760 + i * 104; q = ((i * 377 + t * 1700) % 1900) - 400; c.drawPath(curve([(q, y), (q + 250, y)]), pen(6, (230, 236, 255), 80))
    c.restore(); num(c, N["moon"], "the Moon, straight on", t - .5, 400, CREAM, 200)
def moon_b(c, t, T):
    u = t / T; cam2(c, t, 1.5, -3 + 4 * u, 1.0 + .10 * u); c.drawPaint(fill((3, 4, 14))); A["stars"].draw(c, t, dx=-t * 40); globe(c, A["moon"], 900 - 40 * u, 1560, 900, (255, 240, 214), .3)
    g = 40 * ease(t / .5); p = pose("mb", [(.1, dict(Lx=-46, Ly=-64, Rx=48, Ry=-64, lx=0, ly=1)), (1.3, dict(ly=.2, mouth=.2, open=.3, head=7)), (2.2, dict(ly=1, head=2))], T, dict(Lx=-60, Ly=-90, Rx=60, Ry=-90, bad=.3, brow=.2, eL=1, eR=-1)); c.save(); c.translate(400, 1330 + 12 * math.sin(t * 2)); c.rotate(-6 + 3 * math.sin(t)); c.scale(1.7, 1.7); o = explorer(c, p(t), t, rim=(255, 240, 214), rim_a=.9); k = ease((t - .75) / .2); [c.drawPath(curve([(x, -222), (x, -178)]), pen(6, SUNNY, 255 * k)) for x in (-9, 11)]; c.restore(); c.restore(); num(c, N["off"], "off its path", t - .75, 400, CORAL, 200)
def back(c, t, T):
    h = max(0, G["rise"] - .5 * J.G_EQ * max(0, t - .5) ** 2) * M; land = .5 + math.sqrt(2 * G["rise"] / J.G_EQ); e = t - land; u = t / T; cam = Cam(0, .75 * M, -5.2 * M - 60 * u, 1290, 1.0 + .05 * u, -1 + 2 * u, shake(e, 26)); cam.begin(c); day(c, t, 1290); st = A["st"]; j = []; sq = .34 * jolt(e, 3, .3) if e > 0 else 0
    def st_(x, z, who): j.append((z, lambda c: (st.shadow(c, cam, x, h, z), st._at(c, cam, x, h, z, lambda c: person(c, pose(f"ba{who}", [(.5, dict(Ly=-210, Ry=-216, Lx=-90, Rx=90)), (land + .02, dict(Lx=-80, Ly=-30, Rx=80, Ry=-30, bob=22, open=.1, ly=.5)), (land + .3, dict(bob=0)), (land + .9, dict(ly=-1, head=-10, open=.6, brow=1, Rx=60, Ry=-190 if who % 2 else -40))], T, dict(Lx=-100, Ly=-110, Rx=100, Ry=-110, open=.4, brow=.6))(t), t, who, who)))))
    st_(-400, 260, 2); st_(420, 260, 3); st_(30, 800, 0); st_(720, 1100, 4); st_(-800, 1300, 1)
    j.append((-160, lambda c: (st.shadow(c, cam, 60, h, -160, 90), st._at(c, cam, 60, h, -160, lambda c: dog(c, t, air=0 if e > 0 else .6), scale=1.1)))); st.draw(c, cam, t, j, lift=h)
    for x, z in ((-400, 250), (420, 250), (30, 790), (60, -170)): Puff(land, x, z, 10, .5, 7, (240, 220, 200)).draw(c, cam, t, .6)
    c.restore(); solid_text(c, "GRAVITY", 540, 340, 170, CREAM, fit=880, sx=spring(t - .42, 2.6, .42), sy=spring(t - .42, 2.6, .42)); solid_text(c, "IS BACK", 540, 500, 170, CORAL, fit=880, sx=spring(t - .52, 2.6, .42), sy=spring(t - .52, 2.6, .42)) if t > .53 else None
_g = J.G_EQ; FALL = J.U / _g + math.sqrt(2 * J.TOP / _g)
def drop(c, t, T):
    s = max(0, t - (T - FALL)); h = max(0, J.RISE + J.U * s - .5 * _g * s * s); v = max(0, -(J.U - _g * s)); k = 1.06; cam2(c, t, 2 + v * .5, -3 + 4 * t / T, 1.02); foot = wallshot(c, t, h + .5 + (0 if s else .0), k)
    for i in range(12): x = (i * 173) % 1080; y = ((i * 331 - t * v * 420) % 2300) - 200; c.drawPath(curve([(x, y), (x, y + v * 26)]), pen(6, (255, 255, 255), min(130, v * 12))) if v > 2 else None
    p = flail("drop", T, 33, 1.12); c.save(); c.translate(560, foot - h * M * k); c.translate(0, -200 * k); c.rotate(-14 + 60 * ease(s / FALL)); c.translate(0, 200 * k); c.scale(k * 1.2, k * 1.2); explorer(c, p(t), t, rim=WARM, rim_a=.8); c.restore(); c.restore(); solid_text(c, f"{v * 3.6 * J.steps_ratio:.0f} km/h", 540, 400, 200, SUNNY, fit=880) if v > 1.2 else num(c, N["jump"], "five storeys up", t - .05, 400, SUNNY, 220)
J.steps_ratio = J.steps()[1] / J.LAND                                          # the air takes 1 km/h off
def crater(c, x, y, k):
    c.save(); c.translate(x, y); c.scale(k, k); c.drawPath(oval(0, 0, 330, 74), shade(rad((0, 14), 330, [rgb((24, 18, 44)), rgb((62, 54, 84)), rgb((120, 112, 138))], [0, .7, 1]))); r = random.Random(8)
    for i in range(17): a = i / 17 * 6.283 + r.uniform(-.1, .1); L = r.uniform(360, 620); c.drawPath(poly([(math.cos(a - .04) * 318, math.sin(a - .04) * 70), (math.cos(a + .03) * L, math.sin(a + .03) * L * .23), (math.cos(a + .05) * 318, math.sin(a + .05) * 70)]), fill((38, 30, 62)))
    for i in range(20): a = r.uniform(0, 6.283); d = r.uniform(300, 420); s = r.uniform(12, 34); solid(c, poly([(math.cos(a) * d - s, math.sin(a) * d * .23), (math.cos(a) * d - s * .3, math.sin(a) * d * .23 - s), (math.cos(a) * d + s, math.sin(a) * d * .23 - s * .4), (math.cos(a) * d + s * .6, math.sin(a) * d * .23 + s * .3)]), (138, 130, 156))
    c.restore()
def aftermath(c, t, T, e, name, zoom=1.0):
    """The Explorer in the hole, the neighbours around it; e = seconds since the hit."""
    cam = Cam(0, 1.25 * M, -5.0 * M, 1090, zoom, 0, shake(e, 46)); cam.begin(c); day(c, t, 1090, -120); st = A["st"]; j = []
    for x, z, who in ((-640, 620, 2), (610, 560, 3), (-250, 1000, 0), (330, 1050, 4)): j.append((z, lambda c, x=x, z=z, who=who: (st.shadow(c, cam, x, 0, z), st._at(c, cam, x, 0, z, lambda c: person(c, pose(f"{name}{who}", [(.15, dict(Lx=-60, Ly=-190, Rx=60, Ry=-190, bob=8)), (1.0 + .1 * who, dict(Lx=-70, Ly=-50, Rx=66, Ry=-180, bob=0, open=.3))], T, dict(open=.8, brow=1, ly=.8, lx=-x / 700))(t), t, who, who)))))
    st.draw(c, cam, t, j); x, y, k = cam.at(0, 0, 40); crater(c, x, y, k * 1.15); return cam, x, y, k
def sitting(c, x, y, k, p, t, wob=0): 
    c.save(); c.clipRect(skia.Rect.MakeLTRB(-300, -400, W + 300, y + 52 * k)); c.translate(x, y + 118 * k); c.rotate(wob); c.scale(k * 1.3, k * 1.3); o = explorer(c, p, t, rim=WARM, rim_a=.8); c.restore(); return o
def swirl(c, x, y, t, a=1.0):
    for i in range(4): q = t * 4.2 + i * 1.571; r = 15; px, py = x + math.cos(q) * 165, y + math.sin(q) * 38; c.drawPath(poly([(px + math.cos(b * 1.2566 / 2 - 1.571) * (r if b % 2 == 0 else r * .45) * 1.5, py + math.sin(b * 1.2566 / 2 - 1.571) * (r if b % 2 == 0 else r * .45) * 1.5) for b in range(10)]), fill(SUNNY, 255 * a))
def crash(c, t, T):
    u = t / T; cam, x, y, k = aftermath(c, t, T, t + .02, "cr", 1.12 - .05 * u); p = pose("crash", [(0, dict(sq=.35, bob=46)), (.18, dict(sq=0, bob=20, head=14)), (.6, dict(head=-8, lid=.35))], T, dict(open=.7, brow=.3, Lx=-150, Ly=-60, Rx=150, Ry=-60, sq=.5, bob=40)); o = sitting(c, x, y, k, p(t), t, 6 * jolt(t, 2)); Puff(-.03, 0, 0, 34, 1.7, 5, (226, 208, 200)).draw(c, cam, t, .9); swirl(c, *o["lamp"], t, ease((t - .3) / .3)) if t > .3 else None
    r = random.Random(2)
    for i in range(26): vx, vy = r.uniform(-900, 900), -r.uniform(600, 1700); s_ = r.uniform(8, 26); q = t + .05; px, py = x + vx * q, y + vy * q + 1500 * q * q; py < y + 60 and c.drawPath(poly([(px - s_, py), (px, py - s_), (px + s_, py + s_ * .4)]), fill((96, 86, 120)))
    c.restore(); num(c, N["hit"], "after five storeys", t + .12, 400, CORAL, 200, fit=760)
def outro(c, t, T):
    u = t / T; cam, x, y, k = aftermath(c, t, T, -1, "ou", 1.07 + .06 * u); p = pose("outro", [(.2, dict(Rx=112, Ry=-250, eR=1, open=.2, mouth=1, head=6)), (.55, dict(Rx=132, Ry=-240)), (.9, dict(Rx=106, Ry=-256)), (1.3, dict(Rx=132, Ry=-240, head=-6)), (1.8, dict(Rx=110, Ry=-250))], T, dict(bob=20, Lx=-150, Ly=-60, brow=.5, lid=.2)); o = sitting(c, x, y, k, p(t), t); swirl(c, *o["lamp"], t + 1); c.restore(); ending(c, t)

def shots(at, total):
    s = {k: x[0] for k, x in at.items()}
    return [(0, hook_a), (s["s0a"], spin), (s["s0b"], fly), (s["s1"], rise), (s["s2"], jump), (s["s3"], air), (s["s4a"], moon_a), (s["s4b"], moon_b), (s["s5"], back), (s["s6"], drop), (s["outro"] - 1.55, crash), (s["outro"], outro)]
FX = [("wind", "hook_a", 0, .6, 2.0), ("hit", "hook_a", 0, .6, 1.8), ("wind", "spin", 0, .5, 1.8), ("hit", "spin", 1.7, .4, 1.2), ("wind", "fly", 0, .6, 1.8), ("hit", "rise", 1.6, .4, 1.2), ("wind", "jump", 0, .5, 2.2), ("wind", "air", 0, .7, 2.4), ("hit", "air", "h", .4, 1.4), ("wind", "moon_a", 0, .4, 1.4), ("hit", "moon_b", .75, .35, 1.0), ("hit", "back", .79, .7, 1.6), ("wind", "drop", 1.6, .7, 2.0), ("hit", "crash", 0, .95, 2.4), ("wind", "outro", 0, .3, 1.2)]
if __name__ == "__main__": main(sys.modules[__name__])
