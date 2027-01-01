"""What If 64 in the new style (1 Jan 2027): "What if the oceans vanished and left only their salt?"   World: a blinding white salt plain by day.
Numbers: physics_ocean_salt.py and physics_salt_v2.py. To scale: the block beside the statue, the crust beside the building, the cube against the
edge of space, the layer over the statue and the towers that stick out of it. Commands: see episode.py and NIEUWE_STIJL.md."""
import sys
from episode import *
from ep56_gravity_v2 import liberty
import physics_salt_v2 as P
NAME = "salt"; N = dict(g="35 g", block=f"{P.SHARE_M:.0f} m", floor=f"{P.FLOOR_M:.0f} m", cube=f"{round(P.CUBE_KM, -1):.0f} km", land=f"{P.LAND_M:.0f} m", torch="50+ m")
assert (N["block"], N["floor"], N["cube"], N["land"]) == ("139 m", "61 m", "280 km", "148 m")
LINES = [("hook", "What if the oceans vanished and left only their salt?", 0),
         ("s1", "Every kilogram of seawater hides thirty-five grams of salt. That sounds like nothing.", .1),
         ("s2", "But share it out, and you get your own solid block. A hundred and thirty-nine metres tall.", .15),
         ("s3", "Left on the empty sea floor, it's a crust sixty-one metres thick. As high as a twenty-storey building.", .1),
         ("s4", "Press it all into one cube, and it's two hundred and eighty kilometres high. Space starts at a hundred.", .1),
         ("s5", "Now spread it over the land instead. Every country disappears, a hundred and forty-eight metres deep.", .1),
         ("s6", "The Statue of Liberty is gone. Even her torch is more than fifty metres under.", .2),
         ("s7", "Only the tallest towers still stick out.", .5),
         ("outro", "Which what if next? Subscribe for tomorrow's what if.", .35)]
BLOOM = .30; VIG = .36; WHITE = (246, 248, 252); SHADOW = (150, 172, 206); RIM = (255, 246, 226)
def crust_tex(n=1024, cells=46, seed=4):
    """A salt flat from above, seamless: plates with raised white rims."""
    r = np.random.default_rng(seed); p = r.random((cells, 2)) * n; y, x = np.mgrid[0:n, 0:n].astype(np.float32); d1 = np.full((n, n), 1e9, np.float32); d2 = d1.copy(); w = (noise(n, 2.0, seed) - .5) * 90
    for a, b in p:
        dx = np.abs(x + w - a); dx = np.minimum(dx, n - dx); dy = np.abs(y + w - b); dy = np.minimum(dy, n - dy); d = np.hypot(dx, dy); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); d1 = np.where(m, d, d1)
    e = np.clip(1 - (d2 - d1) / 15, 0, 1); h = e * .05 + noise(n, 1.7, seed + 1) * .12; l = lit(h, (-.55, -.5, .67), 2.4); v = np.clip(.60 + .42 * l + .10 * e, 0, 1)[..., None]; return image(np.array([.90, .94, 1.0]) * v + (1 - v) * np.array([.35, .44, .62]) * .5)
def ASSETS():
    A["crust"] = crust_tex(); A["cl"] = [cloud_img(i) for i in range(1, 5)]; A["puff"] = [puff_img(i) for i in (1, 2, 3)]; A["rock"] = mud_tex(seed=8, cols=((0, (120, 84, 60)), (.5, (176, 132, 94)), (1, (226, 186, 138)))); A["grain"] = image(np.dstack([np.clip(.84 + .2 * lit(noise(1024, 1.35, 5), (-.5, -.7, .5), .9), 0, 1)] * 3) * np.array([.96, .98, 1.0]))
    A["st"] = Street(9); A["tower"] = facade(12, PASTEL[4], 20, 6); A["stars"] = Stars(240, 5); A["lib"] = picture(300, 1000, liberty, 1.3); A["far"] = skyline(12, w=2600, h=420, lo=.2, hi=.8, col=(140, 166, 204), rim=(255, 244, 224), lit_=0, win=7, bw=(50, 110))
def day(c, t, hor, low=(255, 232, 204)): sky(c, (22, 104, 190), (112, 198, 232), low, hor); sun(c, 860, 330, 56); cloud(c, A["cl"][0], 190 + 8 * t, hor - 420, 460, .95); cloud(c, A["cl"][1], 900 + 5 * t, hor - 250, 380, .85)
def flat(c, cam, seed=2, h=70, scale=2.2, far=15000):
    """The white plain, with low white dunes on the horizon and haze in the distance."""
    y = cam.hor + F * cam.zoom * cam.y / far; r = random.Random(seed); pts = [(-240 + i * 70, y + 8 - h * abs(math.sin(i * .8 + seed)) * r.uniform(.3, 1)) for i in range(24)]
    c.drawPath(curve([(-300, y + 20), *pts, (1400, y + 20)]), shade(lin((0, y - h), (0, y + 10), [rgb((236, 242, 250)), rgb((176, 198, 226))]))); floor(c, cam, A["crust"], scale, far); c.drawRect(skia.Rect.MakeLTRB(-90, y - 2, W + 90, y + 320), shade(lin((0, y), (0, y + 320), [rgb((214, 228, 244), 235), rgb((214, 228, 244), 0)])))
def puffs(c, t, x, y, s=1.0, n=14, seed=4, a=.95):
    if t <= 0: return
    r = random.Random(seed)
    for i in range(n * 5): q = math.radians(r.uniform(-165, -15)); v = r.uniform(300, 1200) * s; px, py = x + math.cos(q) * v * t, y + math.sin(q) * v * t + 1500 * s * t * t; py < y + 50 and c.drawCircle(px, py, r.uniform(4, 13) * s ** .5, fill(WHITE, 240))
    for i in range(n): u = r.uniform(-1, 1); k = outq(t / .9); im = A["puff"][i % 3]; w = (110 + 330 * k) * s * r.uniform(.6, 1.15); px, py = x + u * 560 * k * s, y - r.uniform(0, 110) * k * s; c.drawImageRect(im, skia.Rect.MakeXYWH(px - w / 2, py - w * .5, w, w), MIP, skia.Paint(Alphaf=clamp(a - t * .55)))
def ship(c, hull=(206, 62, 54), deck=(38, 48, 86)):
    """A freighter from the side, about 1100 long, keel on y = 0."""
    solid(c, poly([(-540, -210), (540, -210), (470, -96), (440, 0), (-470, 0), (-520, -90)]), hull, light=(0, -1)); c.drawPath(poly([(-540, -300), (590, -300), (540, -205), (-540, -205)]), shade(lin((0, -300), (0, -205), [rgb(lite(deck, .25)), rgb(deck)])))
    r = random.Random(3); [solid(c, rrect(-250 + i * 104, -300 - (j + 1) * 62, -152 + i * 104, -302 - j * 62, 4), r.choice(((246, 190, 88), (92, 178, 172), (236, 124, 98), (108, 148, 206), (244, 226, 196))), light=(-.6, -.6)) for i in range(7) for j in range(3 if i % 3 else 2)]
    solid(c, rrect(-500, -560, -290, -300, 10), (246, 242, 234)); [c.drawPath(rrect(-484 + i * 48, -536, -450 + i * 48, -500, 5), fill((40, 70, 110))) for i in range(4)]; solid(c, rrect(-450, -650, -370, -560, 8), hull); [c.drawCircle(470 - i * 40, -252, 9, fill(CREAM)) for i in range(2)]
    solid(c, rrect(-566, -120, -520, -20, 12), (206, 170, 90))
def shovel(c): solid(c, rrect(-8, -300, 8, -60, 6), (176, 120, 78)); solid(c, rrect(-40, -316, 40, -298, 8), (176, 120, 78)); solid(c, curve([(-48, -76), (48, -76), (44, 0), (0, 44), (-44, 0)], True), (120, 138, 166))
def block(c, x, y, w, h, d=.28, a=255):
    """A solid block of rock salt: front w x h on (x, y = foot, middle), a lit top and a shaded side."""
    dx, dy = w * d, -w * d * .5; L, R = x - w / 2, x + w / 2; c.save(); cp = poly([(L, y), (R, y), (R, y - h), (L, y - h)]); c.save(); c.clipPath(cp, True); s = A["grain"].makeShader(TILE, TILE, MIP, skia.Matrix.Translate(L, y)); c.drawPath(cp, skia.Paint(Shader=s)); c.drawPath(cp, shade(lin((L, y - h), (R, y), [rgb((255, 255, 255), 60), rgb((120, 150, 196), 130)]))); r = random.Random(5)
    for i in range(7): q = L + r.uniform(.05, .95) * w; z = y - r.uniform(.1, .95) * h; c.drawPath(curve([(q, z), (q + r.uniform(-.08, .08) * w, z - .10 * h), (q + r.uniform(-.1, .1) * w, z - .2 * h)]), pen(max(2, w * .006), (120, 146, 188), 120))
    c.restore(); c.drawPath(poly([(R, y), (R + dx, y + dy), (R + dx, y - h + dy), (R, y - h)]), shade(lin((R, 0), (R + dx, 0), [rgb((150, 174, 212)), rgb((112, 138, 184))]))); c.drawPath(poly([(L, y - h), (R, y - h), (R + dx, y - h + dy), (L + dx, y - h + dy)]), shade(lin((L, y - h), (R, y - h + dy), [rgb((255, 255, 255)), rgb((222, 234, 248))]))); c.restore()
def rule(c, x, y0, y1, k, col=SUNNY):
    y = lerp(y0, y1, k); c.drawLine(x, y0, x, y, pen(9, col)); [c.drawLine(x - 30, q, x + 30, q, pen(9, col)) for q in (y0, y)]
def man(c, p, t, x, y, k=1.0, rot=0.0, **kw): c.save(); c.translate(x, y); c.drawPath(oval(0, 6, 130 * k, 24 * k), skia.Paint(AntiAlias=True, Color=rgb((60, 84, 130), 130), MaskFilter=blur(9 * k))); c.rotate(rot); c.scale(k, k); o = explorer(c, p, t, **{"rim": RIM, "rim_a": .8, **kw}); c.restore(); return o
# ---------------------------------------------------------------- shots
def hook(c, t, T):
    u = t / T; hit = .34; sx, sy = shake(t - hit, 30); cam = Cam(0, 430, -1400, 1020, 1.0, -2 + 3 * u, (sx, sy)); cam.begin(c); day(c, t, 1040); flat(c, cam); r = random.Random(6)
    for x, z, k, a in ((-1500, 5200, 1.0, 12), (1500, 4300, .9, -14)): px, py, q = cam.at(x, 0, z); c.save(); c.translate(px, py); c.rotate(a); c.scale(q * k, q * k); ship(c, (92, 178, 172) if a < 0 else (246, 190, 88)); c.restore()
    k = clamp(t / hit); fall = 250 * (1 - k * k) if t < hit else 0; px, py = 560, 1250
    c.drawPath(oval(px, py + 6, 520, 44), skia.Paint(AntiAlias=True, Color=rgb((70, 96, 146), 150 * (.3 + .7 * k)), MaskFilter=blur(16))); c.save(); c.translate(px, py - fall); c.rotate(lerp(-5, 8, ease((t - hit) / .5)) + 2.2 * jolt(t - hit - .1, 1.6, .2)); c.scale(.92, .92); ship(c); c.restore(); puffs(c, t - hit, 560, 1260, 1.1, 18)
    for i in range(46): x = r.uniform(-40, 1120); y = r.uniform(-300, 1500) + t * r.uniform(1500, 2100); y < 1560 and t < .9 and c.drawPath(oval(x, y, 6, 20), fill((110, 190, 236), 220))
    p = pose("hook", [(hit, dict(bob=-26, Lx=-130, Ly=-230, Rx=128, Ry=-236, open=1, eye=1.15)), (.75, dict(bob=0, Lx=-120, Ly=-150, Rx=124, Ry=-170)), (1.6, dict(lx=-.9, ly=0, open=.4, head=-7)), (2.3, dict(lx=.9, head=7, open=.6))], T, dict(brow=1, open=.7, ly=-.6, Lx=-90, Ly=-60, Rx=90, Ry=-60)); man(c, p(t), t, 400 - 20 * u, 1540, 1.35); c.restore()
    solid_text(c, "NO OCEAN", 540, 340, 180, CREAM, fit=900, sy=1 + .1 * jolt(t + .02)); small(c, "just the salt", 540, 436, 66, w="ExtraBold")
def glass(c, t, T):
    u = t / T; cam2(c, t, 1.2, 0, 1.02 + .07 * u); day(c, t, 1180); flat(c, Cam(0, 360, -1400, 1170)); k = ease((t - .9) / 1.5)
    p = pose("glass", [(.5, dict(ly=.9, lx=.5, open=.2)), (1.6, dict(open=.7, brow=1)), (3.2, dict(open=0, mouth=.1, brow=-.3, head=8, Rx=120, Ry=-150)), (4.2, dict(lid=.35))], T, dict(brow=.5, lx=.6, ly=.6, turn=.3)); man(c, p(t), t, 285, 1470, 1.5)
    c.save(); c.translate(740, 1470); c.drawPath(oval(0, 6, 260, 36), skia.Paint(AntiAlias=True, Color=rgb((60, 84, 130), 130), MaskFilter=blur(12))); lv = lerp(-520, -6, k)
    if k < 1: c.drawPath(poly([(-168, lv), (168, lv), (168, -8), (-168, -8)]), shade(lin((-168, 0), (168, 0), [rgb((120, 206, 240), 225), rgb((40, 130, 190), 215)]))); c.drawPath(oval(0, lv, 168, 22), fill((170, 228, 246), 235))
    h = 92 * ease((t - 1.3) / 1.1)
    if h > 1: solid(c, curve([(-150, -8), (-84, -8 - h * .55), (0, -8 - h), (84, -8 - h * .55), (150, -8)], True), WHITE, hi=.5, lo=.22)
    for i in range(12): y = (i * 97 + t * 420) % 620; 0 < k < 1 and c.drawCircle(-130 + (i * 71) % 260 + 14 * math.sin(t * 3 + i), lv - y * .7, 20 + y * .05, fill((226, 244, 252), 120 * (1 - y / 620)))
    c.drawPath(rrect(-180, -600, 180, 0, 26), pen(12, (236, 250, 255), 220)); c.drawLine(-140, -540, -140, -70, pen(14, (255, 255, 255), 150)); c.restore(); c.restore(); num(c, N["g"], "in every kilogram of seawater", t - 1.9, 400, CREAM, 200)
def share(c, t, T):
    """Your own block: 139 m beside the 93 m statue, 5.4 px a metre."""
    u = t / T; hit = 1.15; sx, sy = shake(t - hit, 30); cam2(c, t, 1, 0, 1.0 + .06 * u, dx=sx, dy=sy, cy=1200); day(c, t, 1240); flat(c, Cam(0, 420, -1400, 1230), 5); m = 5.4; g = 1340; k = clamp(t / hit); f = 900 * (1 - k * k); w = P.SHARE_M * m
    h = 93 * m; c.drawImageRect(A["lib"], skia.Rect.MakeXYWH(150 - h * .15, g - h, h * .3, h), MIP, skia.Paint()); c.drawPath(oval(610, g + 6, 480, 40), skia.Paint(AntiAlias=True, Color=rgb((60, 84, 130), 170 * k), MaskFilter=blur(16))); block(c, 610, g - f, w * .72, w, .20); puffs(c, t - hit, 610, g, 1.0, 16, 9)
    p = pose("share", [(hit, dict(bob=-24, Lx=-130, Ly=-226, Rx=130, Ry=-226, open=1)), (hit + .5, dict(bob=0, Lx=-116, Ly=-130, Rx=120, Ry=-150)), (2.6, dict(ly=-1, head=-10, open=.5)), (3.8, dict(lx=-.4, ly=.2, head=0))], T, dict(brow=.9, lx=.4, ly=-.7, turn=.2)); man(c, p(t), t, 300, 1560, .95)
    if t > 2.5: rule(c, 940, g, g - w, ease((t - 2.5) / .5))
    c.restore(); num(c, N["block"], "of solid salt, just for you", t - 2.6, 340, SUNNY, 180)
def crust(c, t, T):
    """The sea floor cut open: the crust and a building of 61 m, 9.5 px a metre."""
    u = t / T; cam2(c, t, 1, 0, 1.0 + .05 * u, cy=1100); day(c, t, 900); m = 9.5; g = 1500; lay = P.FLOOR_M * m; k = ease(t / 1.5); y = g - lay * k; c.drawRect(skia.Rect.MakeLTRB(-90, g, 1200, 2100), skia.Paint(Shader=A["rock"].makeShader(TILE, TILE, MIP, skia.Matrix.Translate(0, g))))
    hb = 700 * (1 - ease((t - 2.5) / .45)); s = A["grain"].makeShader(TILE, TILE, MIP, skia.Matrix.Translate(0, y)); r = skia.Rect.MakeLTRB(-90, y, 560, g + 4); c.drawRect(r, skia.Paint(Shader=s)); c.drawRect(r, shade(lin((0, y), (0, g), [rgb((255, 255, 255), 50), rgb((116, 146, 196), 140)])))
    for i in range(6): q = y + (g - y) * (i + .6) / 6.4; c.drawPath(curve([(-90, q), (150, q + 12 * math.sin(i)), (330, q - 10), (560, q + 8)]), pen(4, (120, 146, 190), 90))
    c.drawPath(curve([(-90, y + 10), (-20, y - 12), (150, y + 6), (330, y - 10), (566, y + 2), (560, y + 30), (-90, y + 30)], True), fill((255, 255, 255)))
    if t > 2.3: im, w_, h_ = A["tower"]; b = 20 * 3 * m; w = b * im.width() / im.height(); w = min(w, 350); c.drawImageRect(im, skia.Rect.MakeXYWH(770 - w / 2 + 0, g - b - hb, w, b), MIP, skia.Paint()); puffs(c, t - 2.95, 770, g, .6, 8, 3)
    p = pose("crust", [(.1, dict(bob=-6, Lx=-126, Ly=-190, Rx=126, Ry=-190, open=.8)), (1.5, dict(bob=0, Ly=-120, Ry=-120, ly=1, open=.3)), (2.8, dict(lx=1, ly=-.2, open=.9, head=6)), (4.0, dict(open=.1, mouth=.8))], T, dict(brow=.9, ly=.6)); man(c, p(t), t, 250, y + 4, .72)
    if t > 1.4: rule(c, 520, g, y, ease((t - 1.4) / .4), CORAL)
    c.restore(); num(c, N["floor"], "of salt on the sea floor", t - 1.9, 400, CREAM, 200)
def space(c, t, T):
    """The cube on a dry Earth, 1.55 px a kilometre, with the edge of space (100 km) and the Space Station at 400 km."""
    u = t / T; cam2(c, t, 1, -1.5 + 3 * u, 1.10 - .06 * u, cy=1300); c.drawPaint(fill((3, 5, 18))); A["stars"].draw(c, t); q = 1.55; R = 6371 * q; g = 1480; cy = g + R
    c.drawCircle(540, cy, R + 190, shade(rad((540, cy), R + 190, [rgb((90, 170, 250), 0), rgb((90, 170, 250), 0), rgb((120, 200, 255), 235), rgb((70, 140, 240), 90), rgb((60, 120, 230), 0)], [0, R / (R + 190) - .004, R / (R + 190), (R + 60) / (R + 190), 1]))); cp = skia.Path(); cp.addCircle(540, cy, R); c.save(); c.clipPath(cp, True); c.drawRect(skia.Rect.MakeLTRB(-200, g - 20, 1300, 2200), skia.Paint(Shader=A["rock"].makeShader(TILE, TILE, MIP, skia.Matrix.Translate(-60 * t, g)))); c.drawRect(skia.Rect.MakeLTRB(-200, g - 20, 1300, 2200), shade(lin((0, g), (0, 2000), [rgb((150, 205, 255), 90), rgb((6, 10, 34), 190)]))); c.restore()
    hit = .9; k = clamp(t / hit); w = P.CUBE_KM * q; f = 1300 * (1 - k * k); block(c, 480, g + 8 - f, w, w, .24); t > hit and [c.drawCircle(480 + math.cos(a) * 900 * (t - hit), g - abs(math.sin(a)) * 420 * (t - hit), 7, fill(WHITE, 255 * clamp(1.3 - (t - hit)))) for a in [i * .21 for i in range(30)]]
    ly = g - 100 * q; a = ease((t - 4.0) / .4)
    if a > 0: [c.drawLine(x, ly, x + 34, ly, pen(8, SUNNY, 255 * a)) for x in range(-20, int(1100 * a), 62)]; small(c, "SPACE STARTS HERE", 772, ly - 26, 50, SUNNY, "Black", a, fit=430)
    x = lerp(150, 940, u); y = g - 400 * q; c.save(); c.translate(x, y); c.rotate(-6); solid(c, rrect(-44, -9, 44, 9, 6), (226, 232, 242)); [solid(c, rrect(s * 40 + i * 22 - 9, -44, s * 40 + i * 22 + 9, 44, 3), (70, 110, 190)) for s in (-1, 1) for i in (-1, 0, 1)]; c.restore(); small(c, "Space Station", clamp(x, 260, 790), y - 66, 46, a=.95)
    c.restore(); num(c, N["cube"], "high: all the sea salt in one cube", t - 2.3, 400, CREAM, 190)
def flood(c, t, T):
    """The salt comes down the street."""
    u = t / T; v = ease(t / 2.6); cam = Cam(0, 1.3 * M, -6.0 * M - 120 * u, 1010, 1.0, 2 - 3 * u, (5 * math.sin(t * 29) * v, 5 * math.sin(t * 37) * v)); cam.begin(c); day(c, t, 1010); z = lerp(44, 7.0, ease(t / (T * .96))) * M; h = lerp(9, 34, v) * M
    def wave(c):
        x0, y0, k = cam.at(0, 0, z); top = y0 - h * k; r = random.Random(3); pts = [(-300 + i * 90, top + 60 * math.sin(i * 1.3 + t * 3) + r.uniform(-50, 50)) for i in range(20)]; c.drawPath(curve([(-400, y0 + 16), (-400, top), *pts, (1500, top), (1500, y0 + 16)]), shade(lin((0, top), (0, y0 + 60), [rgb((255, 255, 255)), rgb((240, 246, 252)), rgb((188, 206, 234))], [0, .5, 1])))
        for i in range(80): px = r.uniform(-200, 1280); a = 1 - i / 80; py = lerp(y0, top, a) + 26 * math.sin(t * 5 + i); w = (1.6 + 2.2 * r.random()) * M * k; im = A["puff"][i % 3]; c.drawImageRect(im, skia.Rect.MakeXYWH(px - w / 2, py - w / 2, w, w), MIP, skia.Paint(Alphaf=.95))
        for i in range(26): px = -160 + i * 55; w = (1.1 + .9 * r.random()) * M * k * (1 + .12 * math.sin(t * 7 + i)); im = A["puff"][i % 3]; c.drawImageRect(im, skia.Rect.MakeXYWH(px - w / 2, y0 - w * .62, w, w), MIP, skia.Paint())
    def run(x, zz, who, ph): return (zz, lambda c: (A["st"].shadow(c, cam, x, 0, zz), A["st"]._at(c, cam, x, 30 * abs(math.sin(t * 9 + ph)), zz, lambda c: person(c, {**REST, "Lx": -90 + 50 * math.sin(t * 9 + ph), "Ly": -170, "Rx": 90 + 50 * math.sin(t * 9 + ph), "Ry": -170, "fLx": -34, "fRx": 34, "fLy": -50 * max(0, math.sin(t * 9 + ph)), "fRy": -50 * max(0, -math.sin(t * 9 + ph)), "open": .9, "brow": 1}, t, who, who))))
    jobs = [(z, wave), run(-420, 700 - 50 * t, 1, 0), run(430, 1100 - 90 * t, 3, 1.4)]; A["st"].draw(c, cam, t, jobs)
    p = {**pose("flood", [(.4, dict(head=-10, lx=-.9)), (1.4, dict(head=6, lx=.2)), (2.8, dict(head=-8, lx=-1)), (3.8, dict(head=0, lx=0))], T, dict(open=1, brow=1, eye=1.12))(t)}; w = math.sin(t * 9.5); p.update(Lx=-116 + 40 * w, Ly=-190 - 40 * w, Rx=116 + 40 * w, Ry=-190 + 40 * w, fLy=-56 * max(0, w), fRy=-56 * max(0, -w), lean=3 * w); man(c, p, t, 540, 1560 - 26 * abs(w), 1.35); c.restore(); num(c, N["land"], "of salt on every country", t - 2.9, 400, CREAM, 200)
def statue(c, t, T):
    """To scale, 4.6 px a metre: the statue (93 m) under the layer (148 m)."""
    u = t / T; cam2(c, t, 1, 0, 1.0 + .05 * u, cy=1200); day(c, t, 1000); q = 4.6; g = 1520; lay = P.LAND_M * q; k = ease(t / 1.7); y = g - lay * k; c.drawRect(skia.Rect.MakeLTRB(-90, g - 8, 1200, 2100), shade(lin((0, g), (0, 1900), [rgb((120, 176, 120)), rgb((52, 98, 84))])))
    c.save(); c.translate(0, g - 300); c.drawImageRect(A["far"], skia.Rect.MakeXYWH(-500, -40, 2100, 340), MIP, skia.Paint(Alphaf=.8)); c.restore(); h = 93 * q * 1000 / 930; c.drawImageRect(A["lib"], skia.Rect.MakeXYWH(540 - h * .15, g - h, h * .3, h), MIP, skia.Paint())
    r = skia.Rect.MakeLTRB(-90, y, 1200, g + 4); c.drawRect(r, shade(lin((0, y), (0, g), [rgb((250, 252, 255), 225), rgb((214, 228, 246), 165), rgb((170, 196, 230), 120)], [0, .5, 1]))); c.drawRect(r, skia.Paint(Shader=A["grain"].makeShader(TILE, TILE, MIP, skia.Matrix.Translate(0, y)), Alphaf=.28))
    c.drawPath(curve([(-120, y + 14), (60, y - 16), (260, y + 8), (480, y - 12), (700, y + 10), (900, y - 10), (1200, y + 6), (1200, y + 44), (-120, y + 44)], True), fill((255, 255, 255)))
    if k < 1: [c.drawImageRect(A["puff"][i % 3], skia.Rect.MakeXYWH(-120 + i * 110 + 30 * math.sin(t * 4 + i), y - 90 + 20 * math.sin(t * 6 + i * 2), 190, 170), MIP, skia.Paint(Alphaf=.9 * (1 - k) ** .4)) for i in range(12)]
    if t > 2.5: rule(c, 660, g - 93 * q, y, ease((t - 2.5) / .5), CORAL)
    p = pose("statue", [(0, dict(Lx=-124, Ly=-200, Rx=124, Ry=-200, open=.9)), (1.7, dict(Lx=-100, Ly=-90, Rx=100, Ry=-90, ly=1, open=.3, head=8)), (3.0, dict(open=.8, Rx=124, Ry=-160)), (4.0, dict(open=.1))], T, dict(brow=1, ly=.8)); man(c, p(t), t, 240, y + 6, .6); c.restore(); num(c, "TORCH", "more than 50 metres under", t - 2.6, 380, CORAL, 180)
def towers(c, t, T, shot="towers", roll=0.0, low=(255, 216, 176)):
    """Manhattan under 148 m: 2.5 px a metre, everything lower than the layer is gone."""
    u = t / T; cam2(c, t, 1, roll, 1.03 + .05 * u, cy=1200); day(c, t, 1190, low); q = 2.5; base = 1235; c.save(); c.clipRect(skia.Rect.MakeLTRB(-200, -100, 1300, base)); foot = base + P.LAND_M * q
    for x, hm, wm, col in ((60, 240, 44, (150, 160, 190)), (225, 205, 50, (190, 170, 160)), (560, 226, 52, (164, 178, 200)), (960, 250, 46, (176, 160, 168))): solid(c, rrect(x - wm * q / 2, foot - hm * q, x + wm * q / 2, foot, 2), col, light=(-1, 0)); [c.drawRect(skia.Rect.MakeXYWH(x - wm * q / 2 + 10 + i * 20, foot - hm * q + 14 + j * 26, 10, 15), fill((70, 92, 130), 190)) for i in range(int(wm * q / 20) - 0) for j in range(int((hm - 148) * q / 26))]
    c.save(); c.translate(385, foot); esb(c, q); c.restore(); c.save(); c.translate(780, foot); wtc(c, q); c.restore(); c.restore(); flat(c, Cam(0, 330, -1400, 1205), 3, 26); [c.drawPath(oval(x, base + 12, w, 20), fill((255, 255, 255))) for x, w in ((60, 110), (225, 110), (385, 170), (560, 110), (780, 140), (960, 110))]
def top(c, t, T):
    towers(c, t, T); p = pose("top", [(.3, dict(Lx=-100, Ly=-60, head=-8, lx=-.8)), (1.1, dict(head=8, lx=.9, open=.5)), (1.9, dict(lx=0, ly=0, open=.1, mouth=-.5, Lx=-122, Ly=-150, Rx=122, Ry=-150))], T, dict(brow=.8, back=0)); man(c, p(t), t, 420, 1560, 1.15); c.save(); c.translate(690, 1530); c.rotate(9); c.scale(1.2, 1.2); shovel(c); c.restore(); c.drawPath(oval(700, 1548, 92, 24), fill((255, 255, 255))); c.restore(); num(c, N["land"], "deep, and the towers stick out", t - .5, 400, SUNNY, 180)
def outro(c, t, T):
    u = t / T; towers(c, 3 + t, T, roll=0, low=(255, 200, 160)); p = pose("out", [(.2, dict(Lx=-96, Ly=-60, Rx=124, Ry=-226, open=.3, mouth=1)), (1.5, dict(open=.1, lx=.5)), (2.4, dict(lx=-.2, Ry=-150))], T, dict(brow=.7, mouth=1))(t); p = {**p, "Rx": p["Rx"] + 26 * math.sin(t * 9) * clamp(2.6 - t), "lean": 3 * math.sin(t * 2)}
    c.save(); c.translate(690, 1530); c.rotate(9); c.scale(1.2, 1.2); shovel(c); c.restore(); c.drawPath(oval(700, 1548, 92, 24), fill((255, 255, 255))); man(c, p, t, 420, 1560, 1.15); r = random.Random(8)
    for i in range(40): x = (r.uniform(0, 1400) + t * r.uniform(260, 620)) % 1400 - 150; y = r.uniform(1260, 1900) + 14 * math.sin(t * 3 + i); c.drawPath(oval(x, y, r.uniform(8, 26), r.uniform(2, 5)), fill((255, 255, 255), 190))
    c.restore(); ending(c, t)
def shots(at, total):
    s = {k: x[0] for k, x in at.items()}
    return [(0, hook), (s["s1"], glass), (s["s2"], share), (s["s3"], crust), (s["s4"], space), (s["s5"], flood), (s["s6"], statue), (s["s7"], top), (s["outro"], outro)]
FX = [("wind", "hook", 0, .6, 2.0), ("hit", "hook", .34, .95, 2.4), ("hit", "glass", 1.9, .4, 1.2), ("wind", "share", .2, .6, 1.2), ("hit", "share", 1.15, .95, 2.2), ("hit", "share", 2.6, .35, 1.0), ("wind", "crust", 0, .4, 1.8), ("hit", "crust", 1.9, .35, 1.0), ("hit", "crust", 2.95, .6, 1.4), ("hit", "space", .9, .9, 2.2), ("hit", "space", 2.3, .35, 1.0), ("hit", "space", 4.0, .35, 1.0), ("wind", "flood", 0, .9, 3.0), ("wind", "flood", 2.4, .8, 2.6), ("hit", "flood", 2.9, .5, 1.4), ("wind", "statue", 0, .6, 2.2), ("hit", "statue", 2.6, .5, 1.4), ("hit", "top", .5, .4, 1.2), ("wind", "outro", 0, .3, 1.2)]
if __name__ == "__main__": main(sys.modules[__name__])
