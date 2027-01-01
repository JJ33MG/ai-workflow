"""What If 45 in the new style (1 Jan 2027): "What if you jumped off the tallest cliff in the Solar System?"   World: an ice moon.
Verona Rupes on Miranda, a moon of Uranus. Numbers: physics_cliff_miranda.py and physics_cliff_v2.py. The sky is right: Uranus stands 23 degrees wide
in it, 281 px in radius at this lens. The cliff against the Everests is to scale; the texture, the plain and the speed of the picture are a
drawing. Commands: see episode.py and NIEUWE_STIJL.md."""
import sys
from episode import *
import physics_cliff_miranda as P, physics_cliff_v2 as Q
NAME = "cliff"; G = P.method1(); E = P.earth(); KG = 70 * G["g"] / P.G0
N = dict(high="20 km", ever=f"{P.H / P.EVEREST:.1f}×", one=f"{Q.ONE * 100:.0f} cm", kg=f"{KG:.1f} kg", earth=f"{E['t']:.0f} s", mir=f"{G['t'] / 60:.1f} min", hit=f"{G['v'] * 3.6:.0f} km/h", sky=f"{P.SKYDIVER_KMH:.0f} km/h")
assert (N["hit"], N["mir"], N["earth"], N["one"], N["kg"]) == ("195 km/h", "12.7 min", "64 s", "3 cm", "0.6 kg")
U_R = F * math.tan(math.radians(Q.DIA / 2))
LINES = [("hook", "What if you jumped off the tallest cliff in the Solar System?", 0),
         ("s1", "It's on Miranda, a little moon of Uranus. And it may be twenty kilometres high.", .1),
         ("s2", "That's more than two Mount Everests on top of each other.", .15),
         ("s3", "So you jump. And almost nothing happens. After one second, you've dropped three centimetres.", .1),
         ("s4", "Miranda is so small, you weigh as little as a bottle of water does on Earth.", 0),
         ("s5a", "On Earth, without air, this fall would take sixty-four seconds.", 0),
         ("s5b", "Here, it takes almost thirteen minutes.", .15),
         ("s6", "But you never stop speeding up. You hit the bottom at a hundred and ninety-five kilometres per hour.", .1),
         ("s7", "That's as fast as a skydiver on Earth. But there's no air here. So your parachute does nothing.", .1),
         ("s8", "A NASA page says you might even survive. Just bring a really good airbag.", .5),
         ("outro", "Which what if next? Subscribe for tomorrow's what if.", .35)]
SPOKEN = {"s1": "It's on Miranda, a little moon of Yooranus. And it may be twenty kilometres high.", "s8": "A Nassa page says you might even survive. Just bring a really good airbag."}
BLOOM = .5; ICE = ((0, (50, 66, 96)), (.45, (122, 142, 168)), (1, (226, 234, 242)))
SUNL = (255, 246, 226); CYAN = (150, 226, 232)
def ASSETS():
    A["stars"] = Stars(320, 8); A["L"] = cliff_tex(seed=5, side=1, cols=ICE); A["R"] = cliff_tex(seed=15, side=-1, cols=ICE, edge=.4); A["face"] = cliff_tex(seed=25, side=1, cols=ICE, edge=-.4, rough=.1)
    A["ice"] = mud_tex(seed=31, cols=((0, (74, 88, 112)), (.5, (140, 156, 176)), (1, (214, 224, 234)))); A["ev"] = mountain_tex(); A["st"] = Street(5); A["cl"] = [cloud_img(i) for i in (1, 2)]; A["dust"] = [puff_img(i, col=(232, 240, 250), low=(130, 150, 184)) for i in (1, 2, 3)]
def uranus(c, x, y, r):
    """A calm, pale blue-green ball, lit from the upper left, with its thin dark rings seen almost from the edge."""
    c.drawCircle(x, y, r * 1.5, shade(rad((x, y), r * 1.5, [rgb(CYAN, 74), rgb(CYAN, 40), rgb(CYAN, 0)], [0, .66, 1]), BlendMode=skia.BlendMode.kScreen))
    c.drawCircle(x, y, r, shade(rad((x - r * .42, y - r * .40), r * 1.72, [rgb((226, 250, 248)), rgb((150, 218, 226)), rgb((58, 130, 158)), rgb((8, 26, 52))], [0, .36, .70, 1])))
    c.save(); cp = skia.Path(); cp.addCircle(x, y, r); c.clipPath(cp, True); c.translate(x, y); c.rotate(-16); [c.drawPath(curve([(-r, q * r), (0, q * r + 16), (r, q * r)]), pen(r * .07, (255, 255, 255), 16, MaskFilter=blur(9))) for q in (-.5, -.1, .42)]; c.restore()
    c.save(); c.translate(x, y); c.rotate(-16); [c.drawLine(-r * k, 0, r * k, 0, pen(w, (210, 236, 240), a)) for k, w, a in ((2.0, 3, 190), (1.86, 2, 120))]; c.restore()
def heaven(c, t, x=760, y=620, k=1.0, dx=0, dy=0): c.drawPaint(fill((3, 5, 16))); A["stars"].draw(c, t, dx, dy); uranus(c, x, y, U_R * k)
def plain(c, cam, far=16000, fade=True):
    """The ground far below: ice, darker towards the horizon."""
    floor(c, cam, A["ice"], 3.0, far); y0 = cam.hor + F * cam.zoom * cam.y / far
    c.drawRect(skia.Rect.MakeLTRB(-60, y0 - 2, W + 60, y0 + 460), shade(lin((0, y0), (0, y0 + 460), [rgb((5, 9, 26), 220), rgb((5, 9, 26), 0)])))
def far_ridge(c, hor, seed=4, h=90, col=(44, 58, 88), dx=0):
    r = random.Random(seed); pts = [(-200 + i * 62 + dx, hor + 14 - h * abs(math.sin(i * .9 + seed)) * r.uniform(.35, 1)) for i in range(26)]
    c.drawPath(poly([(-260, hor + 30), *pts, (1500, hor + 30)]), shade(lin((0, hor - h), (0, hor + 20), [rgb(lite(col, .35)), rgb(dark(col, .35))])))
def ledge(c, x, y, w, h, side=-1, k=1.0):
    """The top of the cliff with its edge at x, y; side -1: the rock lies to the left. The face goes down from it."""
    c.save(); X = (lambda q: x + side * q); r = random.Random(7); edge = [(X(18 * r.random() * (1 if i else 0) + 26 * math.sin(i * .7)), y + i * 60) for i in range(int(h / 60) + 2)]
    p = poly([(X(w), y - 10), (X(0), y), *edge[1:], (X(w), y + h + 60)]); c.save(); c.clipPath(p, True); im = A["face"]; s = w * 1.1; hh = s * im.height() / im.width(); yy = y
    while yy < y + h: c.drawImageRect(im, skia.Rect.MakeXYWH(min(X(0), X(w)) - s * .05, yy, s, hh), MIP, skia.Paint()); yy += hh
    c.drawRect(skia.Rect.MakeLTRB(-400, y, 1500, y + h + 60), shade(lin((x, 0), (X(w), 0), [rgb((255, 250, 236), 70), rgb((10, 16, 44), 30), rgb((10, 16, 44), 170)], [0, .3, 1]))); c.restore()
    top = poly([(X(w + 60), y - 74 * k), (X(70), y - 60 * k), (X(-6), y - 8), (X(0), y + 12), (X(60), y + 22), (X(w + 60), y + 34)]); c.drawPath(top, shade(lin((0, y - 74 * k), (0, y + 34), [rgb((170, 186, 208)), rgb((238, 244, 250)), rgb((190, 204, 224))]))); c.restore()
def streaks(c, t, v=3200, n=16, a=110, seed=2, x0=-40, x1=1120):
    r = random.Random(seed)
    for i in range(n): x = r.uniform(x0, x1); L = r.uniform(120, 340); y = (r.uniform(0, 2600) - t * v * r.uniform(.8, 1.2)) % 2600 - 340; c.drawLine(x, y, x, y + L, pen(r.uniform(3, 7), (226, 240, 255), a * r.uniform(.5, 1)))
def chips(c, t, v=2200, n=14, seed=5):
    """Bits of ice that fall along with you (in a vacuum everything falls alike) and drift slowly past."""
    r = random.Random(seed)
    for i in range(n):
        x, y = r.uniform(40, 1040), (r.uniform(0, 2200) + t * r.uniform(-50, 50)) % 2200 - 140; s = r.uniform(7, 22); c.save(); c.translate(x, y); c.rotate(t * r.uniform(-90, 90) + i * 40); solid(c, poly([(-s, -s * .3), (-s * .2, -s), (s, -s * .4), (s * .7, s * .7), (-s * .5, s * .8)]), (196, 214, 234)); c.restore()
def tumble(name, T, seed=3, big=1.0):
    r = random.Random(seed); ks = [(k * .36 + r.uniform(0, .1), dict(Lx=-r.uniform(90, 130) * big, Ly=-r.uniform(90, 235), Rx=r.uniform(90, 130) * big, Ry=-r.uniform(90, 235), fLx=-r.uniform(25, 80), fRx=r.uniform(25, 80), fLy=-r.uniform(0, 70), fRy=-r.uniform(0, 70), head=r.uniform(-12, 12))) for k in range(int(T / .36) + 2)]
    return pose(name, ks, T, dict(open=.9, brow=1, eye=1.12, ly=.5, Lx=-120, Ly=-200, Rx=120, Ry=-190, fLx=-60, fRx=60, fRy=-50))
def man(c, p, t, x, y, k=1.0, rot=0.0, **kw):
    """The Explorer in the air: x, y = the middle of the body."""
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(k, k); c.translate(0, 200); o = explorer(c, p, t, **{"rim": CYAN, "rim_a": .9, **kw}); c.restore(); return o
def airfall(c, t, T, scroll, y=5200, hor=520, z=-1500, lx=60, ux=640, uy=560):
    """Falling along the wall: the plain below, the walls rush up."""
    cam = Cam(40 * math.sin(t * .7), y, z, hor, 1.0, 2.5 * math.sin(t * .8 + .4), (3 * math.sin(t * 31), 3 * math.sin(t * 37))); cam.begin(c); heaven(c, t, ux, uy, dy=-t * 8); far_ridge(c, hor + 130); plain(c, Cam(cam.x, 2600, z, hor + 120))
    wall(c, Cam(cam.x, 0, z, hor), A["R"], 620, 1700, 2500, -1, -scroll * .55); wall(c, Cam(cam.x, 0, z, hor), A["L"], lx, 500, 1700, 1, -scroll); return cam
# ---------------------------------------------------------------- shots
def hook(c, t, T):
    u = t / T; airfall(c, t, T, 2600 * t, hor=620 - 30 * u, lx=170, ux=820, uy=640); streaks(c, t, 4200, 15, 120); p = tumble("hook", T, 11, 1.08)
    man(c, p(t), t, 640 + 26 * math.sin(t * 1.7), 1120 - 30 * u, 1.75 + .12 * u, -24 + 26 * t); chips(c, t); c.restore(); solid_text(c, "20 KM DOWN", 540, 340, 170, CREAM, fit=900, sy=1 + .1 * jolt(t + .02))
def wide(c, t, T, zoom, pan=0):
    """The whole cliff from far away, 900 px = 20 km at zoom 1. Returns the foot line and the px per km."""
    cam2(c, t, 1.5, 0, zoom, cy=1100); heaven(c, t, 330 - pan * .2, 560, 1.0); far_ridge(c, 1400, 6, 70); cam = Cam(0, 900, -1400, 1400); plain(c, cam, 20000)
    ledge(c, 760 - pan, 540, 620, 900, 1, .32); c.drawPath(poly([(700 - pan, 1452), (790 - pan, 1390), (900 - pan, 1410), (1500, 1400), (1500, 1500), (690 - pan, 1490)]), shade(lin((0, 1390), (0, 1490), [rgb((196, 210, 228)), rgb((110, 128, 156))]))); return 1440, 45.0
def high(c, t, T):
    u = t / T; wide(c, t, T, 1.0 + .10 * u); p = pose("high", [(.3, dict(Lx=-120, Ly=-210)), (1.2, dict(Lx=-100, Ly=-120)), (2.2, dict(ly=1, head=8))], T, dict(lx=-.6, mouth=.6, turn=-.3))
    c.save(); c.translate(880, 540); c.scale(.17, .17); explorer(c, p(t), t, rim=CYAN, rim_a=1); c.restore(); k = .5 + .5 * math.sin(t * 7); c.drawCircle(880, 502, 62 + 8 * k, pen(6, CORAL, 255 * clamp(3.4 - t))); c.restore()
    if t > 2.6:
        q = ease((t - 2.6) / .5); c.drawLine(560, 1440 - 900 * q, 560, 1440, pen(9, SUNNY)); [c.drawLine(526, y, 594, y, pen(9, SUNNY)) for y in (1440, 1440 - 900 * q)]
    num(c, "MIRANDA", "a moon of Uranus", (t - .6) * (t < 2.7), 330, CREAM, 150); num(c, N["high"], "high, says NASA", t - 2.75, 330, SUNNY, 190, sub2="others say at least 5 km")
def everest(c, t, T):
    u = t / T; foot, km = wide(c, t, T, 1.10 - .04 * u); im = A["ev"]; h = P.EVEREST / 1e3 * km; full = h / (1 - (59 + 45) / 1000); w = full * im.width() / im.height() * .92
    c.save(); c.clipRect(skia.Rect.MakeLTRB(-200, -200, 1400, foot + 6))
    for i, t0 in enumerate((.15, .75, 1.45)):
        if t < t0: continue
        k = 1 - ease((t - t0) / .28); y = foot - i * h - 560 * k; x = 360 + 10 * math.sin(i * 2)
        if i == 2: c.save(); c.clipRect(skia.Rect.MakeLTRB(-200, foot - 900, 1400, y + 60))
        c.drawImageRect(im, skia.Rect.MakeXYWH(x - w / 2, y - full * .955, w, full), MIP, skia.Paint(Alphaf=.45 if i == 2 else 1))
        if i == 2: c.restore()
    c.restore(); c.drawLine(120, foot - 900, 800, foot - 900, pen(6, SUNNY, 230 * clamp((t - 1.6) * 4)))
    for i, t0 in enumerate((.43, 1.03)):
        if t > t0: solid_text(c, "EVEREST", 360, foot - i * h - 70, 62, CREAM, fit=330)
    c.restore(); num(c, N["ever"], "Mount Everest", t - 1.5, 330, SUNNY, 200)
def edge_scene(c, t, T, zoom, roll=0, cx=600, cy=1000):
    cam2(c, t, 1.2, roll, zoom, cx, cy); heaven(c, t, 800, 600); far_ridge(c, 1180, 3, 60); plain(c, Cam(0, 1500, -1400, 1160), 20000); ledge(c, 520, 1300, 760, 900, -1)
def jump(c, t, T):
    """She steps off and hangs there: after one second of fall 3 cm (drawn to scale: 400 units = 1.8 m)."""
    u = t / T; go = .55; edge_scene(c, t, T, 1.06 + .05 * u); tt = max(0, t - go - .25); px = 400 / 1.8 * 1.35
    p = pose("jump", [(.15, dict(sq=.35, Lx=-120, Ly=-60, Rx=90, Ry=-50)), (go, dict(sq=-.2, Lx=-128, Ly=-226, Rx=128, Ry=-230, fLx=-50, fRx=60, open=.9, lid=0)), (1.5, dict(fLy=-30, fRy=-50)), (2.1, dict(open=.15, mouth=-.2, ly=1, lx=.3, head=10, Ly=-170, Ry=-170)), (2.9, dict(ly=.1, lx=-.8, head=-4, Rx=120, Ry=-140, Lx=-116, Ly=-130))], T, dict(brow=.8, turn=.2, ly=.4))
    x = 410 + 250 * outq(clamp((t - go) / .5)); y = 1290 - 60 * math.sin(clamp((t - go) / .5) * math.pi / 2) + .5 * .0674 * tt * tt * px; c.save(); c.translate(x, y); c.scale(1.35, 1.35); explorer(c, p(t), t, rim=CYAN, rim_a=.9); c.restore(); c.restore()
    if t > 2.0 and t < T: small(c, "...", 540, 400, 120, w="Black", a=clamp((t - 1.6) * 4) * clamp((3.0 - t) * 4))
def onecm(c, t, T):
    """Close on the boots: the line where they were and where they are."""
    u = t / T; cam2(c, t, 1, 0, 1.0 + .07 * u); heaven(c, t, 250, 760, 1.5); px = 3.1; d = Q.ONE * 1000 * px * min(1, max(0, (t - .15)) / 1.0) ** 2   # 1 mm = 3.1 px: 34 mm = 104 px
    far_ridge(c, 1560, 3, 60); plain(c, Cam(0, 900, -1400, 1550), 20000)
    for x in (300, 780):                                                      # boots at 1 mm = 3.1 px would fill the frame: drawn about life-size against the ruler
        c.save(); c.translate(x, 1010 + d); s = 1 if x > 540 else -1; solid(c, rrect(-118, -1400, 118, -60, 70), CORAL); solid(c, oval(0, -640, 128, 112), CORAL, hi=.5); solid(c, oval(0, -640, 84, 72), NAVY); solid(c, rrect(-130, -190, 130, -130, 26), (214, 222, 234)); solid(c, rrect(-150 + 20 * s, -130, 150 + 20 * s, -14, 52), NAVY); solid(c, rrect(-160 + 20 * s, -36, 160 + 20 * s, 0, 16), (206, 214, 226)); c.restore()
    c.drawLine(60, 1010, 1020, 1010, pen(7, CREAM, 220))
    if t > .2: c.drawLine(540, 1010, 540, 1010 + d, pen(12, SUNNY)); c.drawLine(470, 1010 + d, 610, 1010 + d, pen(9, SUNNY))
    c.restore(); num(c, N["one"], "in the first second", t - .75, 1340, SUNNY, 210)
def bottle(c, k=1.0):
    c.save(); c.scale(k, k); p = poly([(-44, 0), (44, 0), (48, -14), (46, -170), (20, -214), (20, -236), (-20, -236), (-20, -214), (-46, -170), (-48, -14)]); c.drawPath(p, shade(lin((-48, 0), (48, 0), [rgb((220, 244, 255), 220), rgb((110, 190, 230), 190), rgb((40, 110, 170), 220)]))); solid(c, rrect(-47, -130, 47, -70, 6), (250, 246, 236)); solid(c, rrect(-24, -262, 24, -232, 6), CORAL); c.drawLine(-32, -160, -32, -20, pen(7, (255, 255, 255), 170)); c.restore()
def scale_(c, x, y, txt, k=1.0):
    c.save(); c.translate(x, y); c.scale(k, k); solid(c, rrect(-170, 0, 170, 96, 24), (230, 236, 244)); c.drawPath(rrect(-112, 20, 112, 80, 12), fill((20, 30, 60))); small(c, txt, 0, 68, 54, (255, 214, 110), w="Black"); c.restore()
def weigh(c, t, T):
    """Two scales that show the same: 70 kg of you on Miranda, a 0.6 litre bottle on Earth."""
    u = t / T; cam2(c, t, 1.2, 0, 1.0 + .05 * u); heaven(c, t, 180, 700); far_ridge(c, 1260, 9, 110); plain(c, Cam(0, 520, -1400, 1270), 16000); k = ease((t - .9) / .45); val = lambda t0: f"{.57 + .9 * jolt(t - t0, 1.6, .2):.1f} kg".replace("-", "")
    p = pose("weigh", [(.4, dict(Lx=-124, Ly=-170, Rx=124, Ry=-180, open=.6, ly=.9)), (1.3, dict(lx=1, ly=.5, open=.1, Lx=-112, Ly=-120, Rx=112, Ry=-120)), (2.0, dict(brow=.9, ly=1, mouth=.9, open=.35)), (3.0, dict(lx=.6, open=0))], T, dict(brow=.8, ly=.6)); x = lerp(540, 285, k); y = 1285 - 60 * abs(jolt(t - .02, 1.2, .3)); scale_(c, x, 1285, val(0), 1.15); c.save(); c.translate(x, y); c.scale(1.2, 1.2); explorer(c, p(t), t, rim=CYAN, rim_a=.9); c.restore()
    if k > 0:
        e = lerp(1180, 560, k); c.save(); c.clipPath(poly([(e + 50, -80), (1300, -80), (1300, 2000), (e - 50, 2000)]), True); sky(c, hor=1300); cloud(c, A["cl"][0], 900 + 10 * t, 700, 420, .95); c.drawRect(skia.Rect.MakeLTRB(300, 1290, 1300, 2000), shade(lin((0, 1290), (0, 1900), [rgb((132, 200, 112)), rgb((52, 120, 84))])))
        bx = 815 + 500 * (1 - k); scale_(c, bx, 1285, "0.6 kg", 1.15); c.save(); c.translate(bx, 1287 - 300 * (1 - outq((t - .9) / .6))); bottle(c, 1.75); c.restore(); c.restore(); c.drawLine(e + 50, -80, e - 50, 2000, pen(14, CREAM))
    c.restore(); small(c, "you, on Miranda", 285, 1510, 54, w="ExtraBold", a=k, fit=460); small(c, "a bottle, on Earth", 815, 1510, 54, w="ExtraBold", a=ease((t - 1.5) / .3), fit=460); num(c, N["kg"], None, t - 1.5, 420, CREAM, 200)
def clockrun(c, t, T):
    """The same 20 km on Earth, without air: a blue sky would mean air, so the sky is black and the ground is Earth's."""
    u = t / T; A.setdefault("earth", earth_tex(1700, 30, -40, light=(-.4, -.6, .69), clouds=True)); cam2(c, t, 3, 3 - 4 * u, 1.04 + .10 * u); c.drawPaint(fill((3, 5, 16))); A["stars"].draw(c, t, dy=-t * 60); globe(c, A["earth"], 540, 2560 - 90 * u, 1500, (110, 180, 255), .7, rot=-6 * t)
    streaks(c, t, 5600, 18, 150, 4); p = tumble("earth", T, 5); man(c, p(t), t, 560, 1000 + 40 * u, 1.55, 200 + 120 * t, rim=(120, 190, 255)); c.restore(); num(c, N["earth"], "on Earth, without air", t - 1.7, 400, CREAM, 210)
def slow(c, t, T):
    """Miranda: thirteen minutes. She lies back and waits; nothing seems to move."""
    u = t / T; airfall(c, t, T, 130 * t, hor=560, ux=720, uy=600); p = pose("slow", [(.2, dict(Lx=-70, Ly=-236, Rx=74, Ry=-236, fLx=-10, fRx=42, fRy=-46)), (1.2, dict(lx=.4, ly=-1)), (1.9, dict(lid=.7))], T, dict(mouth=.5, brow=.1, ly=-.6, lid=.25))
    chips(c, t * .5, n=10); man(c, p(t), t, 560, 1110 + 14 * math.sin(t * 1.3), 1.6, -78 + 5 * math.sin(t * .9)); c.restore(); num(c, N["mir"], "on Miranda", t - .9, 400, SUNNY, 200)
def faster(c, t, T):
    u = t / T; v = lerp(700, 5200, ease(u)); s = T * (700 * u + 4500 * (u ** 3 - u ** 4 / 2)); airfall(c, t, T, s, hor=620 - 120 * u); streaks(c, t, v, 6 + int(16 * u), 60 + 110 * u); p = tumble("faster", T, 21); man(c, p(t), t, 540, 1020, 1.5 + .15 * u, 160 + 60 * u); c.restore()
    k = clamp(t / (T * .92)); num(c, f"{lerp(40, 180, k):.0f} km/h", "and still speeding up", t + .3, 400, CREAM, 180)
def puffs(c, t, x, y, s=1.0, n=16, seed=4):
    """Dust in a vacuum: every grain flies its own arc; drawn slowed down by the weak gravity."""
    r = random.Random(seed)
    for i in range(n * 7):
        a = math.radians(r.uniform(-168, -12)); v = r.uniform(260, 1150) * s; px, py = x + math.cos(a) * v * t, y + math.sin(a) * v * .62 * t + 90 * t * t; q = r.uniform(4, 15)
        if py < y + 60: c.drawCircle(px, py, q, fill(mix((236, 244, 252), (150, 170, 200), r.random()), 235))
    for i in range(n): a = r.uniform(-1, 1); k = outq(t / 1.1); im = A["dust"][i % 3]; w = (120 + 330 * k) * s * r.uniform(.6, 1.1); px, py = x + a * 620 * k * s, y - 20 - r.uniform(0, 90) * k; c.drawImageRect(im, skia.Rect.MakeXYWH(px - w / 2, py - w * .42, w, w * .84), MIP, skia.Paint(Alphaf=clamp(.75 - t * .25)))
def ground(c, t, T, sh=0, zoom=1.0, dx=0):
    """At the foot of the cliff."""
    x, y = shake(t, sh); cam2(c, t, 1.2, 0, zoom, dx=x, dy=y); heaven(c, t, 300, 560); far_ridge(c, 1230, 12, 80); plain(c, Cam(0, 560, -1400, 1220), 16000); cm = Cam(0, 0, -900, 1300); wall(c, cm, A["R"], 400, 900, 1700, -1, 260)
def impact(c, t, T):
    u = t / T; k = .10
    ground(c, max(0, t - k), T, 34, 1.06 + .06 * u)
    if t < k: p = tumble("hit0", T, 31); man(c, p(t), t, 480, 300 + 950 * t / k, 1.3, 190)
    else:
        c.drawPath(oval(470, 1452, 250, 52), shade(rad((470, 1440), 250, [rgb((24, 34, 62)), rgb((70, 88, 120)), rgb((210, 222, 236))], [0, .7, 1])))
        p = pose("hit1", [(0, dict(Lx=-110, Ly=-20, Rx=110, Ry=-20)), (.8, dict(fLx=-58, fRx=52)), (1.3, dict(fLx=-44, fRx=66))], T, dict()); c.save(); c.clipRect(skia.Rect.MakeLTRB(-50, 0, W + 50, 1448)); c.translate(470, 1180 + 10 * jolt(t - k)); c.rotate(180 + 7 * math.sin(t * 5) * math.exp(-t)); c.scale(1.2, 1.2); q = p(t); q = {**q, "fLx": -44 + 16 * math.sin(t * 9), "fRx": 52 + 16 * math.sin(t * 9 + 2)}; c.translate(0, 125); explorer(c, q, t, rim=CYAN, rim_a=.9); c.restore(); puffs(c, t - k, 470, 1450)
    c.restore(); num(c, N["hit"], "after 20 kilometres", t - .2, 400, CORAL, 180)
def canopy(c, t, k=1.0, full=1.0):
    """A parachute, harness at (0, 0). full 1 = a taut dome, 0 = a limp cloth that hangs next to you."""
    h, w = lerp(300, 560, full), lerp(120, 380, full); wob = (1 - full) * 26; P_ = lambda a, q=1: (w * math.cos(a) * q + wob * math.sin(t * 2 + a * 3), -h - lerp(70, 210, full) * math.sin(a) * q + wob * math.cos(t * 1.7 + a * 4))
    for i in range(7): a = math.pi * i / 6; c.drawPath(curve([(0, 0), ((P_(a)[0]) * .5 + wob * math.sin(t * 2.3 + i), (P_(a)[1]) * .5 + wob), P_(a)]), pen(4, (236, 240, 248), 220))
    for i in range(6):
        a, b = math.pi * i / 6, math.pi * (i + 1) / 6; x0, x1 = P_(a), P_(b); apex = (wob * math.sin(t * 1.3) * 2, -h - lerp(70, 250, full)); m = P_((a + b) / 2, lerp(.72, .96, full)); solid(c, curve([x0, ((x0[0] + apex[0]) / 2 * lerp(1, 1.25, full), (x0[1] + apex[1]) / 2 - 34 * full), apex, ((x1[0] + apex[0]) / 2 * lerp(1, 1.25, full), (x1[1] + apex[1]) / 2 - 34 * full), x1, m], True), ((255, 98, 58), (250, 242, 226))[i % 2])
def diver(c, t, T):
    u = t / T; cam2(c, t, 4, -3 + 4 * u, 1.05 + .06 * u); sky(c, hor=1700); sun(c, 250, 560); [cloud(c, A["cl"][i % 2], 120 + i * 330 % 1000, (2100 + i * 620 - t * 1500) % 2300 - 200, 620 + 120 * i, .95) for i in range(4)]
    p = tumble("diver", T, 9, 1.0); man(c, {**p(t), "fLy": -60, "fRy": -50}, t, 560, 1060, 1.5, 76 + 5 * math.sin(t * 3), rim=(255, 240, 210)); streaks(c, t, 3800, 12, 130, 6); c.restore(); num(c, N["sky"], "a skydiver on Earth", t - .3, 400, CREAM, 180)
def limp(c, t, T):
    u = t / T; airfall(c, t, T, 2300 * t, hor=560, ux=700, uy=560); streaks(c, t, 4000, 12, 110); op = .5
    p = pose("limp", [(0, dict(Rx=40, Ry=-60)), (.35, dict(Rx=124, Ry=-130, open=.2, mouth=.8)), (1.2, dict(ly=-1, head=-8)), (1.9, dict(open=.8, brow=1, Lx=-124, Ly=-226, Rx=124, Ry=-226)), (2.6, dict(Lx=-110, Ly=-206, Rx=130, Ry=-236))], T, dict(brow=.4, Lx=-116, Ly=-150)); x, y = 540 + 14 * math.sin(t * 1.9), 1210
    if t > op: c.save(); c.translate(x, y - 90); c.rotate(12 * math.sin(t * 1.4) + 14); s = 1.05 * outq((t - op) / .6); c.scale(s, s); canopy(c, t, 1, .34); c.restore()
    man(c, p(t), t, x, y, 1.45, 4 * math.sin(t * 2)); c.restore(); num(c, "NO AIR", "nothing to push against", t - 1.4, 380, CORAL, 180)
def airbag(c, t, x, y, r=250, rot=0.0, p=None, front=True):
    """A bunch of balls, like the ones Mars landers bounced on, with a face in the middle."""
    c.save(); c.translate(x, y); c.rotate(rot); R_ = r * .56
    for i in range(7): a = math.radians(i * 360 / 7); ball(c, math.cos(a) * r * .72, math.sin(a) * r * .72, R_, (236, 226, 204)); c.drawPath(curve([(math.cos(a) * r * .5, math.sin(a) * r * .5), (math.cos(a + .2) * r * .9, math.sin(a + .2) * r * .9), (math.cos(a) * r * 1.2, math.sin(a) * r * 1.2)]), pen(5, (170, 156, 140), 150))
    c.drawCircle(0, 0, r * .46, fill((40, 46, 74)))
    if p: c.save(); cp = skia.Path(); cp.addCircle(0, 0, r * .46); c.clipPath(cp, True); c.rotate(-rot * .85); c.translate(0, r * 1.02 + 8); c.scale(1.02, 1.02); explorer(c, p, t, rim=CYAN, rim_a=.7); c.restore()
    c.drawCircle(0, 0, r * .46, pen(16, (206, 194, 170))); c.restore()
def bounce(c, t, T, t0=1.15):
    """Falls in, squashes, and sails off in a long, slow arc."""
    if t < t0: k = t / t0; return 400 + 60 * k, 560 + 590 * k ** 1.7, 1.0, -160 * (1 - k)
    u = t - t0; sq = 1 - .30 * math.exp(-u * 9) * math.cos(u * 20); return 460 + 62 * u, 1150 - 150 * u + 21 * u * u, sq, 26 * u
def survive(c, t, T):
    u = t / T; t0 = 1.45; ground(c, max(0, t - t0), T, 20 if t > t0 else 0, 1.03 + .06 * u); x, y, s, rot = bounce(c, t, T, t0); p = pose("bag", [(t0, dict(open=.9, eye=1.15, brow=1)), (t0 + .6, dict(open=0, mouth=1, brow=.5))], T, dict(open=.5, brow=.9))
    g = clamp((y - 400) / 750); c.drawPath(oval(x, 1420, 250 * (.5 + .5 * g), 34), skia.Paint(AntiAlias=True, Color=rgb((6, 10, 30), 150 * g), MaskFilter=blur(14)))
    if t > t0: puffs(c, t - t0, 460, 1420, .7, 9, 8)
    c.save(); c.translate(x, y + 260 * (1 - s)); c.scale(1 + (1 - s) * .8, s); airbag(c, t, 0, 0, 250, rot, p(t)); c.restore(); c.restore()
    num(c, "MIGHT SURVIVE", "says a NASA page, with a good airbag", t - 1.6, 380, SUNNY, 130)
def outro(c, t, T):
    u = t / T; ground(c, 2 + t, T, 0, 1.09 - .05 * u); p = pose("bagout", [(.3, dict(open=.2, mouth=1, lx=.5)), (1.4, dict(lx=-.6, lid=.1)), (2.4, dict(ly=.4))], T, dict(mouth=1, brow=.5)); h = abs(math.sin((t + .35) * 1.25)) ; x = 460 + 20 * t; y = 1225 - 210 * h
    c.drawPath(oval(x, 1420, 250 * (1 - .4 * h), 34), skia.Paint(AntiAlias=True, Color=rgb((6, 10, 30), 150 * (1 - .6 * h)), MaskFilter=blur(14))); airbag(c, t, x, y, 250, 46 + 24 * t, p(t)); c.restore(); ending(c, t)

def shots(at, total):
    s = {k: x[0] for k, x in at.items()}
    return [(0, hook), (s["s1"], high), (s["s2"], everest), (s["s3"], jump), (s["s3"] + .60 * at["s3"][2], onecm), (s["s4"], weigh), (s["s5a"], clockrun), (s["s5b"], slow), (s["s6"], faster), (s["s6"] + .44 * at["s6"][2], impact), (s["s7"], diver), (s["s7"] + .41 * at["s7"][2], limp), (s["s8"], survive), (s["outro"], outro)]
FX = [("wind", "hook", 0, .8, 2.6), ("hit", "hook", 0, .6, 1.8), ("wind", "high", 0, .4, 2.0), ("hit", "high", 2.75, .5, 1.4), ("hit", "everest", .43, .5, 1.0), ("hit", "everest", 1.03, .5, 1.0), ("hit", "everest", 1.73, .35, 1.0), ("wind", "jump", .5, .35, 1.4), ("hit", "onecm", .75, .35, 1.0), ("hit", "weigh", .5, .35, 1.0), ("wind", "clockrun", 0, .8, 2.4), ("hit", "clockrun", 1.7, .4, 1.2), ("hit", "slow", .9, .3, 1.0), ("wind", "faster", 0, .8, 2.6), ("hit", "impact", .10, .95, 2.4), ("wind", "diver", 0, .8, 2.2), ("wind", "limp", 0, .5, 2.2), ("hit", "limp", 1.4, .45, 1.2), ("hit", "survive", "h", .0, .1), ("wind", "outro", 0, .3, 1.2)]
if __name__ == "__main__": main(sys.modules[__name__])
