"""What If 37 in the new style (2 Jan 2027): "What if all the water in the sky fell at once?"   World: a street in a storm, green and grey.
Numbers and sources: physics_sky.py (every number two ways). The hanging sea of the first shot and the speed of the flood are a drawing.
Commands: see episode.py and NIEUWE_STIJL.md."""
import sys
from episode import *
import physics_sky as P
NAME = "sky"; RU = P.REC_24H_MM / 1e3
N = dict(vol=f"{P.SKY_KM3:,.0f} km³", cube=f"{P.cube_km():.0f} km", mm=f"{P.depth_mm():.0f} mm", ru=f"{RU:.1f} m", times=f"{P.REC_24H_MM / P.depth_mm():.0f}×", days=f"{P.refill_days():.1f} days", year=f"{P.times_year():.0f}×")
assert tuple(N.values()) == ("12,900 km³", "23 km", "25 mm", "1.8 m", "72×", "9.5 days", "38×") and abs(P.refill_days_t() / P.refill_days() - 1) < .01 and round(P.times_year_t()) == 38 and abs(P.depth_mm_mass() / P.depth_mm() - 1) < .02
LINES = [("hook", "What if all the water in the sky fell at once?", .1),
         ("s1", "Every cloud, every drop, all the damp in the air. Twelve thousand nine hundred cubic kilometres.", .1),
         ("s2", "As one cube, it stands twenty-three kilometres tall. That's more than two Mount Everests.", .1),
         ("s3", "Now spread it over the whole Earth, and let it drop.", .25),
         ("s4a", "And you get...", .25),
         ("s4b", "twenty-five millimetres. One inch. It doesn't even reach your ankles.", .15),
         ("s5", "One storm beat that. In nineteen sixty-six, the island of Réunion got one point eight metres of rain. In a single day.", .1),
         ("s6", "That's seventy-two times the whole sky. How is that possible?", .1),
         ("s7", "Because the sky never stops filling up. The sun lifts new water from the sea, and in nine and a half days, all of it is replaced.", .1),
         ("s8", "So the sky isn't a tank. It's a pump. And it runs thirty-eight times a year.", .4),
         ("outro", "Which what if next? Subscribe for tomorrow's what if.", .35)]
SPOKEN = {"s5": "One storm beat that. In nineteen sixty-six, the island of Ray-union got one point eight metres of rain. In a single day."}
BLOOM = .45; SEA = ((196, 240, 232), (70, 162, 170), (18, 84, 110), (6, 34, 58)); FOG = (150, 182, 176); RIM = (190, 250, 240)
def ASSETS():
    A["st"] = Street(5, dim=.25, palms=False); A["st2"] = Street(12, dim=.1); A["cl"] = [cloud_img(i) for i in (1, 2, 3)]; A["dk"] = [cloud_img(i, col=(150, 172, 176), low=(58, 78, 92)) for i in (1, 2, 3)]; A["pf"] = [puff_img(i, col=(244, 252, 250), low=(150, 196, 200)) for i in (1, 2, 3)]; A["mt"] = mountain_tex(); A["stars"] = Stars(260, 6); A["earth"] = earth_tex(1400, 12, 20, light=(-.5, -.5, .7))
def storm(c, hor=1100, k=0.0): c.drawPaint(shade(lin((0, -80), (0, hor), [rgb(mix((24, 50, 62), (40, 120, 180), k)), rgb(mix((78, 118, 118), (140, 206, 226), k)), rgb(mix((176, 200, 176), (255, 232, 196), k))], [0, .6, 1])))
def dark_clouds(c, t, y=420, a=.95, seed=3, n=7):
    r = random.Random(seed); [cloud(c, A["dk"][i % 3], (i * 231 + t * r.uniform(20, 60)) % 1500 - 200, y + r.uniform(-260, 160), r.uniform(560, 900), a) for i in range(n)]
def me(c, x, y, s, p, t, rot=0, **kw): c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); o = explorer(c, p, t, **{"rim": RIM, "rim_a": .9, **kw}); c.restore(); return o
def hanging(c, t, y, seed=2):
    """A sea that hangs upside down over the street: its heavy belly is at height y and it comes down in lumps."""
    f = lambda x: y + 92 * math.sin(x * .0062 + seed + t * .9) + 46 * math.sin(x * .017 - t * 2.1) + 20 * math.sin(x * .043 + t * 4); xs = list(range(-160, W + 161, 20)); pts = [(x, f(x)) for x in xs]; p = poly([(-160, -300)] + pts + [(W + 160, -300)])
    c.drawPath(poly([(-160, -300)] + [(x, q + 60) for x, q in pts] + [(W + 160, -300)]), fill((8, 30, 46), 90)); c.drawPath(p, shade(lin((0, -200), (0, y + 120), [rgb(SEA[3]), rgb(SEA[2]), rgb(SEA[1]), rgb(SEA[0])], [0, .45, .84, 1]))); c.save(); c.clipPath(p, True); r = random.Random(seed)
    for i in range(26): x, q = r.uniform(-100, 1180), y * r.uniform(-.1, .95) + 20 * math.sin(t * 2 + i); L = r.uniform(80, 260); c.drawPath(curve([(x - L, q + 16 * math.sin(i)), (x, q + 26), (x + L, q - 10 * math.sin(i))]), pen(r.uniform(4, 12), SEA[0], r.uniform(26, 80)))
    c.restore(); c.drawPath(curve(pts), pen(20, (240, 254, 250), 235)); c.drawPath(curve([(x, q - 30) for x, q in pts]), pen(8, (240, 254, 250), 110))
    for i in range(30):                                                       # lumps and drops that let go
        u = (r.random() + t * r.uniform(.7, 1.2)) % 1; x = r.uniform(-20, 1100); s = r.uniform(8, 32) * (1 - .3 * u); q = f(x) + 900 * u * u; solid(c, curve([(x, q - s * 2.3), (x + s * .85, q), (x, q + s), (x - s * .85, q)], True), SEA[1], hi=.7)
def street(c, t, cam, st, lvl=0.0, things=(), heavy=1.0, k=0.0):
    """The street, with water lvl units deep: what stands in it is drawn first, the water over it."""
    cam.begin(c); storm(c, cam.hor, k)
    if k < .5: dark_clouds(c, t, 360)
    st.draw(c, cam, t, sorted(things, key=lambda q: -q[0]) if lvl == 0 else (), fogc=mix(FOG, (240, 226, 200), k))
    if lvl > 0:
        y = cam.at(0, lvl, 40 * M)[1]; c.drawRect(skia.Rect.MakeLTRB(-400, y, W + 400, H + 400), shade(lin((0, y), (0, H), [rgb(mix(FOG, SEA[1], .4), 120), rgb(SEA[1], 150), rgb(SEA[2], 205)], [0, .3, 1]))); r = random.Random(7)
        for i in range(44): z = cam.z + 260 + (i * 211) % 5600; x = r.uniform(-1500, 1500) + 30 * math.sin(t + i); a, b, q = cam.at(x, lvl, z); L = 200 * q; c.drawPath(curve([(a - L, b), (a, b + 9 * q * math.sin(t * 3 + i)), (a + L, b)]), pen(max(1.2, 7 * q), (232, 252, 248), 120))
    if lvl > 0:                                                               # an inch of water: everybody stands on top of it, the soles just under
        for _, fn in things: fn(c)
        a, b, q = cam.at(0, lvl, 0); [c.drawPath(oval(a, b + 2 * q, (150 + 60 * w_) * q, (18 + 10 * w_) * q), pen(max(1.5, 5 * q), (236, 254, 250), 200 * (1 - w_))) for w_ in ((t * .8) % 1, (t * .8 + .5) % 1)]
    if heavy:
        rain(c, t, int(90 * heavy), 110, .1); r = random.Random(9)
        for i in range(int(46 * heavy)):
            z = cam.z + r.uniform(240, 4200); a, b, q = cam.at(r.uniform(-1300, 1300), lvl, z); u = (r.random() + t * 2.6) % 1; c.drawPath(oval(a, b, 60 * q * u + 2, 15 * q * u + 1), pen(max(1, 5 * q), (240, 254, 250), 220 * (1 - u))); [c.drawCircle(a + s * 40 * q * u, b - 110 * q * u * (1 - u) * 2, max(1, 7 * q * (1 - u)), fill((240, 254, 250), 220 * (1 - u))) for s in (-1, .4, 1)]
# ---------------------------------------------------------------- shots
def hook(c, t, T):
    u = t / T; cam = Cam(0, .9 * M, -4.3 * M + 150 * u, 1330, 1.0, 3 - 5 * u, (6 * math.sin(t * 37), 6 * math.sin(t * 31))); st = A["st"]; p = pose("hk", [(.5, dict(Lx=-96, Ly=-246, Rx=96, Ry=-246)), (1.3, dict(Lx=-80, Ly=-226, Rx=84, Ry=-226, sq=.3, head=5))], T, dict(Lx=-124, Ly=-176, Rx=124, Ry=-176, open=1, brow=1, eye=1.15, ly=-1))
    street(c, t, cam, st, 0, [(0, lambda c: (st.shadow(c, cam, 0, 0, 0), st._at(c, cam, 0, 0, 0, lambda c: explorer(c, p(t), t, rim=RIM, rim_a=.9))))], .9); hanging(c, t, 640 + 380 * u ** 2.2); c.restore(); solid_text(c, "ALL OF IT", 540, 380, 190, CREAM, fit=900, sy=1 + .1 * jolt(t + .02))
def water_cube(c, x, y, s, t, a=1.0):
    """A cube of water seen from slightly above: front face, lower-left at (x, y)."""
    d = s * .34; F = [(x, y), (x + s, y), (x + s, y - s), (x, y - s)]; Tp = [(x, y - s), (x + s, y - s), (x + s + d, y - s - d * .62), (x + d, y - s - d * .62)]; Sd = [(x + s, y), (x + s + d, y - d * .62), (x + s + d, y - s - d * .62), (x + s, y - s)]
    c.drawPath(poly(F), shade(lin((x, y - s), (x + s * .6, y), [rgb((176, 236, 236), 240 * a), rgb((70, 168, 184), 236 * a), rgb((20, 92, 124), 244 * a)], [0, .42, 1]))); c.drawPath(poly(Sd), shade(lin((x + s, 0), (x + s + d, 0), [rgb((34, 112, 140), 246 * a), rgb((8, 52, 84), 250 * a)]))); c.drawPath(poly(Tp), shade(lin((x, y - s), (x + s, y - s - d), [rgb((226, 254, 250), 250 * a), rgb((130, 212, 218), 250 * a)])))
    c.save(); c.clipPath(poly(F), True); r = random.Random(4); [c.drawPath(curve([(x + s * q0 - s * .2, y - s * q1), (x + s * q0, y - s * q1 + s * .03 * math.sin(t * 2 + i)), (x + s * q0 + s * .2, y - s * q1)]), pen(max(2, s * .011), (226, 252, 250), 90 * a)) for i, (q0, q1) in enumerate((r.random(), (r.random() - t * .03) % 1) for _ in range(22))]; c.restore(); c.drawPath(poly(F), pen(max(2, s * .008), (236, 255, 252), 190 * a))
def gather(c, t, T):
    """Every cloud is pulled into one lump of water."""
    u = t / T; cam2(c, t, 3, -2 + 4 * u, 1.0 + .06 * u); k = ease((t - .7) / (T * .55)); storm(c, 1900, k * .8); x0, y0 = 540, 1080; r = random.Random(6); s = 90 + 400 * k
    for i in range(18): a = r.uniform(0, 6.283); d0 = r.uniform(420, 980); q = clamp((t - .3 - r.uniform(0, 1.9)) / 1.3); d = d0 * (1 - q * q); w = r.uniform(460, 760) * (1 - .86 * q * q); cloud(c, A["dk" if i % 2 else "cl"][i % 3], x0 + math.cos(a + 1.6 * q) * d, y0 + math.sin(a + 1.6 * q) * d * 1.3, w, .96 if q < 1 else 0)
    for i in range(70): a = r.uniform(0, 6.283); q = (r.random() + t * r.uniform(.5, .9)) % 1; d = lerp(900, 120, q); X, Y = x0 + math.cos(a + q) * d, y0 + math.sin(a + q) * d * 1.2; c.drawCircle(X, Y, 4 + 8 * q, fill(SEA[0], 230 * clamp(q * 3)))
    water_cube(c, x0 - s * .58, y0 + s * .5, s, t, clamp(t * 2)); me(c, 860, 1810, .8, pose("ga", [(.5, dict(Lx=-60, Ly=-250, Rx=100, Ry=-130)), (2.0, dict(Rx=118, Ry=-210, eR=1, open=.9))], T, dict(lx=-.7, ly=-1, brow=.9, open=.4, turn=-.4))(t), t); c.drawPath(poly([(x, 1800 + 16 * math.sin(x * .012)) for x in range(-200, 1301, 30)] + [(1300, 2300), (-200, 2300)]), shade(lin((0, 1790), (0, H + 60), [rgb((96, 130, 104)), rgb((34, 58, 62))]))); c.restore(); num(c, N["vol"], "all the water in the sky", t - (T - 2.5), 380, CREAM, 180)
def cube(c, t, T):
    """The cube and two Everests at one scale, 28 px a kilometre."""
    u = t / T; cam2(c, t, 2 + 12 * max(0, 1 - abs(t - .5) * 3), 2 - 4 * u, 1.0 + .05 * u, cy=1500); px, g = 28.0, 1640; s = P.cube_km() * px; storm(c, 1600, .75); [cloud(c, A["cl"][i], x + 10 * t, y, w, .8) for i, (x, y, w) in enumerate(((120, 1290, 420), (980, 1380, 420), (640, 1440, 380)))]; c.drawRect(skia.Rect.MakeLTRB(-300, g - 20, W + 300, H + 300), shade(lin((0, g), (0, H), [rgb((118, 146, 124)), rgb((40, 66, 76))]))); y = g - 1100 * max(0, 1 - (t / .5) ** 2) if t < .5 else g
    c.drawPath(oval(560, g + 8, 480, 34), skia.Paint(AntiAlias=True, Color=rgb((6, 30, 40), 130), MaskFilter=blur(16))); water_cube(c, 95, y, s, t); im = A["mt"]; h = P.EVEREST_KM * px; full = h / (1 - 104 / 1000); w = full * im.width() / im.height() * .95
    for i, t0 in enumerate((T - 2.1, T - 1.5)):
        if t > t0: q = 1 - ease((t - t0) / .3); yy = g - i * h - 420 * q; X = 400 + 14 * i; c.drawImageRect(im, skia.Rect.MakeXYWH(X - w / 2, yy - full * .955, w, full), MIP, skia.Paint(Alphaf=1 - q)); small(c, "Everest", X, yy - 60, 52, w="ExtraBold", a=1 - q)
    c.restore(); num(c, N["cube"], "high, wide and deep", t - 1.3, 360, SUNNY, 210)
def spread(c, t, T):
    """The lump lands on the globe and runs out over all of it."""
    u = t / T; cam2(c, t, 2, -3 + 6 * u, 1.0 + .07 * u); c.drawPaint(fill((3, 6, 18))); A["stars"].draw(c, t); x, y, r = 540, 1180, 430; globe(c, A["earth"], x, y, r, (110, 180, 255), .6, rot=-8 + 10 * u); k = ease((t - .5) / 1.3); ang = lerp(4, 181, k)
    c.save(); clip = skia.Path(); clip.addCircle(x, y, r + 26); c.clipPath(clip, True); R = (r + 26) * math.sin(math.radians(min(90, ang))); yy = y - (r + 26) * math.cos(math.radians(ang)); cap = skia.Path(); cap.addRect(skia.Rect.MakeLTRB(x - 600, y - 600, x + 600, yy)); cap.addOval(skia.Rect.MakeLTRB(x - R, yy - R * .22, x + R, yy + R * .22)); cap.setFillType(skia.PathFillType.kWinding); c.drawPath(cap, shade(rad((x - 150, y - 180), r * 1.5, [rgb((200, 250, 250), 130), rgb((80, 180, 200), 120), rgb((14, 70, 110), 150)], [0, .5, 1])))
    if k < .98: c.drawArc(skia.Rect.MakeLTRB(x - R, yy - R * .22, x + R, yy + R * .22), 0, 180, False, pen(16 * (1 - .6 * k), (240, 255, 252), 235))
    c.restore(); q = clamp(t / .5); s = 130 * (1 - ease((t - .5) / .3)); d = lerp(760, r + 30, q * q)
    if s > 2: water_cube(c, x - s * .6, y - d + 10, s, t)
    p = pose("sp", [(.8, dict(Lx=-60, Ly=-96, Rx=60, Ry=-96, brow=1, open=.5)), (1.9, dict(lid=.9, Lx=-40, Ly=-180, Rx=40, Ry=-180))], T, dict(ly=-.6, lx=-.3)); me(c, 860, 1840, .78, p(t), t); c.restore(); num(c, "EVERYWHERE", "the same depth all over the Earth", t - 1.5, 360, CREAM, 128)
def duck(c, t):
    """A swimming ring with a duck's head, worn round the hips (front half drawn after the Explorer)."""
    c.drawPath(curve([(-150, -150), (-96, -96), (0, -80), (96, -96), (150, -150)]), pen(64, (250, 206, 74))); c.drawPath(curve([(-150, -162), (-96, -112), (0, -98), (96, -112), (150, -162)]), pen(14, (255, 240, 170), 200)); ball(c, 150, -214, 46, (250, 206, 74)); solid(c, curve([(186, -222), (232, -208), (188, -196)], True), (240, 128, 60)); c.drawCircle(160, -226, 8, fill((30, 26, 44)))
def ready(c, t, T):
    """Goggles on, duck on, eyes shut. A splash..."""
    u = t / T; cam = Cam(0, .85 * M, -3.5 * M + 60 * u, 1180, 1.0, 2 - 2 * u); st = A["st"]; p = pose("rd", [], T, dict(Lx=-120, Ly=-180, Rx=120, Ry=-180, lid=1, mouth=-.8, brow=-.2)); k = clamp((t - .5) / .45)
    street(c, t, cam, st, 0, [(0, lambda c: (st.shadow(c, cam, 0, 0, 0), st._at(c, cam, 0, 0, 0, lambda c: (explorer(c, p(t), t, rim=RIM, rim_a=.9), duck(c, t)))))], 1.2); hanging(c, t, lerp(40, 2300, k ** 1.6)) if k > 0 else None; c.restore()
def inch(c, t, T):
    """Down at the boots, 27 px a centimetre: the water is 25 mm deep."""
    u = t / T; big = T * .56; q = P.depth_mm() / 10 * 27 * ease(t / .5)
    if t < big:
        cam2(c, t, 2 * math.exp(-t * 2), -1.5 + 3 * u, 1.0 + .08 * u, cy=1300); storm(c, 1420, .25); g = 1480; r = random.Random(3); [c.drawRect(skia.Rect.MakeXYWH(-120 + i * 210, 900 - r.uniform(0, 300), 190, 700), shade(lin((0, 700), (0, 1420), [rgb(mix(PASTEL[i % 5], (70, 100, 108), .45)), rgb(mix(PASTEL[i % 5], FOG, .7))]), MaskFilter=blur(14))) for i in range(7)]; c.drawRect(skia.Rect.MakeLTRB(-200, 1400, 1300, 2200), shade(lin((0, 1400), (0, 1800), [rgb((128, 148, 148)), rgb((62, 78, 92))])))
        for x in (350, 740):
            s = 1 if x > 540 else -1; c.save(); c.translate(x, g); solid(c, rrect(-118, -1900, 118, -60, 70), CORAL); solid(c, oval(0, -640, 128, 112), CORAL, hi=.5); solid(c, oval(0, -640, 84, 72), NAVY); solid(c, rrect(-130, -190, 130, -130, 26), (214, 222, 234)); solid(c, rrect(-150 + 20 * s, -130, 150 + 20 * s, -14, 52), NAVY); solid(c, rrect(-160 + 20 * s, -36, 160 + 20 * s, 0, 16), (206, 214, 226)); c.restore()
        f = lambda x: g - q + 5 * math.sin(x * .02 + t * 5) + 3 * math.sin(x * .05 - t * 7); xs = range(-160, 1261, 20); c.drawPath(poly([(x, f(x)) for x in xs] + [(1260, 2200), (-160, 2200)]), shade(lin((0, g - q), (0, g + 400), [rgb(SEA[0], 190), rgb(SEA[1], 170), rgb(SEA[2], 225)], [0, .3, 1]))); c.drawPath(curve([(x, f(x)) for x in xs]), pen(7, (244, 255, 252)))
        for i in range(12): w = (t * 1.3 + i * .31) % 1; X = (i * 197) % 1080; c.drawPath(oval(X, g + 60 + (i * 53) % 260, 70 * w, 16 * w), pen(5, (240, 255, 252), 200 * (1 - w)))
        a = ease((t - .5) / .3); X = 130; [c.drawLine(*l_, pen(10, SUNNY, 255 * a)) for l_ in ((X, g, X, g - q), (X - 40, g, X + 40, g), (X - 40, g - q, X + 40, g - q))]; c.restore()
    else:
        v = t - big; D = T - big; cam = Cam(0, .95 * M, -3.5 * M + 40 * v, 1180, 1.0, -1.5 + 2 * v / D); st = A["st"]; p = pose("in", [(.25, dict(lid=0, ly=1, brow=.9, mouth=-.5)), (.8, dict(head=9, lx=.2)), (1.5, dict(ly=.1, lx=0, brow=-.3, mouth=-1, head=-4, Lx=-118, Ly=-70, Rx=118, Ry=-70))], D, dict(Lx=-120, Ly=-170, Rx=120, Ry=-170, lid=1, mouth=-.8)); street(c, t, cam, st, P.depth_mm() / 1e3 * M, [(0, lambda c: (st.shadow(c, cam, 0, 0, 0), st._at(c, cam, 0, 0, 0, lambda c: (explorer(c, p(v), t, rim=RIM, rim_a=.9), duck(c, t)))))], 0, .45); c.restore()
    num(c, N["mm"], "about one inch", t - .55, 380, SUNNY, 220)
def reunion(c, t, T):
    """The same street scale: 1 m = 235 units, the Explorer 1.7 m, the water 1.825 m."""
    u = t / T; t1 = T * .42; L = RU * M * ease((t - t1) / (T * .40)); cam = Cam(0, 1.15 * M, -4.3 * M + 120 * u, 1080, 1.0, 2.5 - 4 * u, (4 * math.sin(t * 29), 3 * math.sin(t * 23))); st = A["st2"]; X = 40
    p = pose("re", [(t1, dict(ly=1, brow=1, open=.5)), (t1 + .8, dict(Lx=-90, Ly=-246, Rx=90, Ry=-246, ly=-.3)), (T - 1.0, dict(open=0, mouth=-.9, eye=1.15))], T, dict(Lx=-126, Ly=-120, Rx=120, Ry=-130, brow=.6, open=.3, lx=-.4)); th = [(0, lambda c: (st.shadow(c, cam, X, 0, 0), st._at(c, cam, X, 0, 0, lambda c: explorer(c, p(t), t, rim=RIM, rim_a=.9))))]; y = cam.at(0, L, 0)[1]; yf = cam.at(0, L, 30 * M)[1]; f = lambda x: y + 9 * math.sin(x * .011 + t * 3) + 5 * math.sin(x * .031 - t * 4); xs = range(-400, W + 401, 20)
    if L > 2 and y > yf: th.append((40, lambda c: c.drawPath(poly([(-400, yf), (W + 400, yf)] + [(x, f(x)) for x in xs][::-1]), shade(lin((0, yf), (0, y + 2), [rgb(SEA[1], 215), rgb(SEA[0], 190)])))))   # the surface behind the Explorer
    street(c, t, cam, st, 0, th, 1.5)
    if L > 2:
        c.drawPath(poly([(x, f(x)) for x in xs] + [(W + 400, H + 400), (-400, H + 400)]), shade(lin((0, y), (0, H), [rgb(SEA[1], 120), rgb(SEA[2], 190), rgb(SEA[3], 230)], [0, .5, 1]))); c.drawPath(curve([(x, f(x)) for x in xs]), pen(9, (244, 255, 252), 230)); r = random.Random(4)
        for i in range(16): q = (r.random() + t * .5) % 1; c.drawCircle(cam.at(X, 0, 0)[0] + 90 * math.sin(i * 2.1) + 14 * math.sin(t * 4 + i), lerp(cam.at(0, min(250, L * .5), 0)[1], y + 20, q), 4 + 9 * q, pen(4, (236, 255, 252), 210))
        x1, g0, _ = cam.at(X - 250, 0, 0); [c.drawLine(*l_, pen(10, SUNNY)) for l_ in ((x1, g0, x1, y), (x1 - 34, g0, x1 + 34, g0), (x1 - 34, y, x1 + 34, y))]
    c.restore()
    if t < t1: num(c, "1966", "Réunion, in the Indian Ocean", t - .9, 380, CREAM, 220)
    else: num(c, N["ru"], "of rain in 24 hours, a world record", t - t1 - 1.0, 380, SUNNY, 220)
def times(c, t, T):
    """72 cubes, each of them the whole sky."""
    u = t / T; cam2(c, t, 2, -2 + 4 * u, 1.04 + .05 * u, cy=1200); storm(c, 1900, .3); k = clamp(t / 1.7); n = min(72, int(77 * k)); s = 76
    for i in range(n): col, row = i % 8, i // 8; x, y = 130 + col * 104, 1660 - row * 108; q = clamp((k * 77 - i) / 5); water_cube(c, x, y - 130 * (1 - q) ** 2, s, t + i, q)
    me(c, 890, 1870, .5, pose("ti", [(1.8, dict(Lx=-124, Ly=-130, Rx=124, Ry=-130, head=8, brow=1, mouth=-.3))], T, dict(lx=-.8, ly=-1, turn=-.4, open=.3))(t), t); c.restore(); num(c, N["times"], "the whole sky, on one place", t - 1.1, 380, CREAM, 240)
def refill(c, t, T):
    """The sun on the sea, the steam goes up and becomes cloud."""
    u = t / T; cam2(c, t, 2, 1.5 - 3 * u, 1.0 + .06 * u); sky(c, hor=1210); sun(c, 800, 690, 70); gr = ease(t / (T * .7)); [cloud(c, A["cl"][i % 3], x + 12 * t, y, w * (.25 + .75 * clamp(gr * 1.7 - i * .12)), clamp(gr * 2.4 - i * .25)) for i, (x, y, w) in enumerate(((250, 760, 620), (760, 850, 560), (480, 650, 700), (960, 620, 520), (110, 920, 460)))]
    c.drawRect(skia.Rect.MakeLTRB(-400, 1210, 1500, 2300), shade(lin((0, 1210), (0, H), [rgb((150, 216, 220)), rgb((40, 140, 176)), rgb((10, 62, 104))], [0, .3, 1]))); [c.drawPath(curve([((i * 263 + t * 40) % 1300 - 200 + q * L, 1226 + 660 * (i / 34) ** 1.5 + 9 * math.sin(t * 2 + i + q * 2)) for q in (0, .5, 1)]), pen(2 + 5 * i / 34, (232, 252, 252), 130)) for i, L in ((i, 50 + 7 * i) for i in range(34))]; r = random.Random(3)
    for i in range(30): q = (r.random() + t * r.uniform(.22, .38)) % 1; x = r.uniform(0, 1080) + 30 * math.sin(t + i); y = lerp(1560, 800, q); w = 70 + 190 * q; c.drawImageRect(A["pf"][i % 3], skia.Rect.MakeXYWH(x - w / 2, y - w / 2, w, w), MIP, skia.Paint(Alphaf=.55 * math.sin(math.pi * q)))
    for i in range(3):
        q = (t * .42 + i / 3) % 1; x = 220 + i * 300; y = lerp(1440, 1010, q); c.save(); c.translate(x, y); solid(c, poly([(0, -70), (58, 6), (24, 6), (24, 84), (-24, 84), (-24, 6), (-58, 6)]), (255, 214, 92)); c.restore() if q < 1 else None
    b = 12 * math.sin(t * 1.7); me(c, 540, 1690 + b, .95, pose("rf", [(1.0, dict(Rx=90, Ry=-246, eR=1, ly=-1)), (3.0, dict(Lx=-100, Ly=-240, open=.5)), (T - 1.6, dict(Lx=-104, Ly=-80, Rx=104, Ry=-80, ly=0, mouth=1, open=0))], T, dict(ly=-.7, lx=.4, brow=.6))(t), t, rot=3 * math.sin(t * 1.3)); c.save(); c.translate(540, 1730 + b); c.rotate(3 * math.sin(t * 1.3)); c.scale(1.15, 1.15); fishing_boat(c); c.restore(); c.restore(); num(c, N["days"], "and all of it is new", t - (T - 2.7), 380, SUNNY, 190)
def pump(c, t, T):
    """A hand pump between the sea and the sky."""
    u = t / T; cam2(c, t, 2, -1.5 + 3 * u, 1.0 + .06 * u, cy=1250); storm(c, 1500, 1); x, g = 430, 1560; a = math.sin(t * 5.2); [cloud(c, A["cl"][i], xx, y, w * (1 + .05 * a), 1) for i, (xx, y, w) in enumerate(((430, 760, 620), (690, 720, 520), (210, 730, 440)))]
    rain(c, t, 30, 120, .0); c.drawRect(skia.Rect.MakeLTRB(-300, g, W + 300, H + 300), shade(lin((0, g), (0, H), [rgb((70, 170, 186)), rgb((10, 62, 100))]))); [c.drawPath(curve([(X + 40 * math.sin(t + i), g + 40 + i * 37), (X + 90 + 40 * math.sin(t + i), g + 30 + i * 37), (X + 180 + 40 * math.sin(t + i), g + 40 + i * 37)]), pen(6, (226, 252, 250), 130)) for i, X in enumerate((60, 620, 260, 800, 420, 90, 700))]
    solid(c, rrect(x - 40, 770, x + 40, g + 130, 18), (120, 140, 156)); solid(c, rrect(x - 92, 1060, x + 92, g - 40, 40), (222, 82, 66)); solid(c, rrect(x - 110, 1030, x + 110, 1086, 20), (236, 226, 204)); solid(c, rrect(x - 110, g - 70, x + 110, g - 14, 20), (236, 226, 204)); [c.drawCircle(x, lerp(1030, 800, q), 12, fill(SEA[0], 255 * (1 - q))) for q in [(t * 1.6 + i / 4) % 1 for i in range(4)]]
    hx, hy = 790, 1300 + 60 * a; tube(c, (x + 90, 1200), (hx, hy), 20, 17, (120, 140, 156)); solid(c, rrect(690, 1548, 1010, 1610, 22), (176, 124, 88)); p = pose("pu", [], T, dict(mouth=1, brow=.5, lx=-.6, turn=-.5)); q = dict(p(t)); bx, by, s = 850, 1550, 1.05; q.update(Lx=(hx - bx) / s, Ly=(hy - by) / s + 125 - 4, Rx=(hx + 24 - bx) / s, Ry=(hy - by) / s + 125 + 4, sq=.12 * max(0, a), reach=1.25); me(c, bx, by, s, q, t); c.restore()
    if t < T * .55: num(c, "A PUMP", "not a tank", t - 1.2, 380, CREAM, 200)
    else: num(c, N["year"], "a year, the whole sky", t - T * .55 - .2, 380, SUNNY, 240)
def outro(c, t, T):
    u = t / T; cam = Cam(0, .95 * M, -3.5 * M + 90 * u, 1260, 1.0, -1.5 + 2.5 * u); st = A["st2"]; h = abs(math.sin(t * 3.4)); p = pose("ou", [(.1, dict(Rx=112, Ry=-250, eR=1, mouth=1)), (.5, dict(Rx=134, Ry=-240)), (.85, dict(Rx=106, Ry=-256)), (1.2, dict(Rx=134, Ry=-240, head=-6)), (1.6, dict(Rx=108, Ry=-252, head=4))], T, dict(brow=.6, Lx=-116, Ly=-110)); street(c, t, cam, st, P.depth_mm() / 1e3 * M, [(0, lambda c: (st.shadow(c, cam, 0, 70 * h, 0), st._at(c, cam, 0, 70 * h, 0, lambda c: (explorer(c, p(t), t, rim=(255, 244, 220), rim_a=.8), duck(c, t)))))], 0, 1.0); x, y, k = cam.at(0, 0, 0); w = (t * 3.4 / math.pi) % 1
    [c.drawCircle(x + s * (60 + 190 * w), y - 190 * w * (1 - w) * 2, 13 * (1 - w) + 2, fill((226, 252, 250), 240 * (1 - w))) for s in (-1, -.6, .6, 1)]; c.restore(); ending(c, t)
def shots(at, total):
    s = {k: x[0] for k, x in at.items()}
    return [(0, hook), (s["s1"], gather), (s["s2"], cube), (s["s3"], spread), (s["s4a"], ready), (s["s4b"], inch), (s["s5"], reunion), (s["s6"], times), (s["s7"], refill), (s["s8"], pump), (s["outro"], outro)]
FX = [("wind", "hook", 0, .9, 2.6), ("hit", "hook", 0, .6, 1.8), ("wind", "gather", .3, .7, 3.0), ("hit", "cube", .5, .9, 1.8), ("hit", "spread", .5, .6, 1.5), ("wind", "spread", .5, .6, 2.0), ("wind", "ready", .2, .8, 1.4), ("hit", "inch", .0, .5, 1.2), ("wind", "reunion", 0, .8, 3.0), ("wind", "reunion", "h", .6, 3.0), ("hit", "times", 1.1, .6, 1.6), ("wind", "refill", 0, .4, 3.0), ("hit", "pump", 1.2, .5, 1.3), ("wind", "outro", 0, .3, 1.6)]
if __name__ == "__main__": main(sys.modules[__name__])
