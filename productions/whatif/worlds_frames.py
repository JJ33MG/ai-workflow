"""Key frames of three questions we have not made yet, each in another world (29 Dec 2026): python worlds_frames.py OUTDIR
 street   What if the highest wave ever measured hit New York?   524 m run-up, Lituya Bay 1958 (USGS FAQ; NASA Earth Observatory);
          Empire State Building 443 m with its antenna (its own fact sheet; Skyscraper Center). Both drawn to the same scale.
 body     What if you surfed one lap through your own blood?     heart 5 L a minute, 5 L of blood = about 1 minute (StatPearls; OpenStax)
 cutaway  What if Yellowstone erupted like its biggest time?      2,450 km3 (USGS; NPS), upper magma body 5 to 17 km down (USGS)"""
import sys
from kit2 import *
from worlds import *
def esb(c, u, col):
    """The Empire State Building, u px a metre: 381 m to the roof, 443 m with the antenna."""
    g = lambda x0, x1, y0, y1: solid(c, rrect(x0 * u, -y1 * u, x1 * u, -y0 * u, 1), col, light=(-1, 0), hi=.4)
    g(-62, 62, 0, 24); g(-46, 46, 24, 95); g(-34, 34, 95, 290); g(-26, 26, 290, 320); g(-9, 9, 320, 372); c.drawPath(poly([(-9 * u, -372 * u), (9 * u, -372 * u), (3 * u, -386 * u), (-3 * u, -386 * u)]), fill(lite(col, .3))); c.drawPath(poly([(-2.2 * u, -384 * u), (2.2 * u, -384 * u), (.6 * u, -443 * u), (-.6 * u, -443 * u)]), fill(lite(col, .5)))
    r = random.Random(3)
    for (x0, x1, y0, y1) in ((-42, 42, 28, 92), (-31, 31, 98, 286), (-23, 23, 294, 316)):
        y = y0
        while y < y1:
            x = x0
            while x < x1: c.drawRect(skia.Rect.MakeXYWH(x * u, -(y + 4) * u, 2.6 * u, 4 * u), fill((255, 218, 150), 235) if r.random() < .42 else fill((20, 20, 48), 130)); x += 5.6
            y += 8.5
def street(c, t=1.0):
    c.drawPaint(shade(lin((0, 0), (0, 1500), [rgb((14, 34, 52)), rgb((46, 92, 104)), rgb((176, 200, 176)), rgb((236, 220, 170))], [0, .4, .8, 1]))); u, g = 1.62, 1480; top = g - 524 * u
    for i in range(5): glow(c, 200 + i * 170, 900, 500, (210, 220, 180), .10)
    # the wave: its crest at 524 m on the same scale as the tower
    b = skia.Path(); b.moveTo(1300, g + 60); b.lineTo(1300, top - 40); b.cubicTo(1080, top - 60, 820, top - 20, 640, top); b.cubicTo(500, top + 14, 430, top + 90, 470, top + 170); b.cubicTo(560, top + 120, 640, top + 180, 690, top + 330); b.cubicTo(760, top + 560, 820, g - 100, 760, g + 60); b.close()
    c.drawPath(b, skia.Paint(AntiAlias=True, Color=rgb((0, 14, 24), 150), MaskFilter=blur(40))); c.drawPath(b, shade(lin((500, top), (1050, g), [rgb((150, 218, 208)), rgb((40, 128, 140)), rgb((12, 56, 78)), rgb((6, 28, 46))], [0, .25, .65, 1]))); c.save(); c.clipPath(b, True); r = random.Random(5)
    for i in range(70):
        y0 = r.uniform(0, 1); x0 = 640 + 420 * r.random(); c.drawPath(curve([(x0 + 260 * (1 - y0), g + 40), (x0 + 80, g - 380), (x0 - 40, top + 210 + 90 * r.random()), (x0 - 170 - 60 * r.random(), top + 50 + 60 * r.random())]), pen(r.uniform(3, 12), (200, 240, 230), r.uniform(20, 70), MaskFilter=blur(2)))
    c.restore()
    for i in range(700):                                                       # foam along the lip and spray in front
        k = r.random(); p = (lerp(1120, 460, k), top - 30 + 40 * k + (90 * max(0, k - .8) * 5)); s = r.uniform(5, 30); q = (p[0] + r.uniform(-50, 34), p[1] + r.uniform(-20, 60)); c.drawCircle(*q, s, shade(rad((q[0] - s * .3, q[1] - s * .4), s * 1.5, [rgb((255, 255, 252), 235), rgb((224, 244, 240), 170), rgb((190, 226, 224), 0)], [0, .5, 1])))
    for i in range(260): a, d = r.uniform(1.6, 3.6), r.uniform(20, 380) ** 1.0; c.drawCircle(480 + math.cos(a) * d * .9, top + 130 + math.sin(a) * d * .4 + d * d * .0017, r.uniform(1.5, 7), fill((240, 252, 248), r.uniform(90, 230)))
    strip(c, skyline(21, w=1500, h=420, lo=.25, hi=.72, col=(52, 78, 96), win=5, bw=(34, 70), rim=(230, 226, 180), lit_=.3), 400, g + 10); c.save(); c.translate(300, g + 6); esb(c, u, (112, 106, 118)); c.restore()
    strip(c, skyline(25, w=1700, h=330, lo=.3, hi=.75, col=(24, 44, 66), win=8, bw=(70, 130), rim=(230, 226, 180), lit_=.4), 560, g + 190)
    c.drawPath(curve([(116, top), (116, g - 10)]), pen(6, SUNNY)); [c.drawPath(curve([(94, y), (138, y)]), pen(6, SUNNY)) for y in (top, g - 10)]; c.drawPath(curve([(138, top), (500, top)]), pen(3, SUNNY, 170, PathEffect=skia.DashPathEffect.Make([14, 12], 0)))
    c.drawRect(skia.Rect.MakeLTRB(0, 1640, W, H), shade(lin((0, 1640), (0, H), [rgb((44, 56, 76)), rgb((14, 20, 36))]))); c.drawRect(skia.Rect.MakeLTRB(0, 1626, W, 1646), fill((150, 160, 160)))
    c.save(); c.translate(800, 1640); c.scale(.95, .95); explorer(c, {**REST, **dict(Lx=-104, Ly=-235, Rx=104, Ry=-235, eL=-1, eR=1, lean=-4)}, t, amb=(.76, .86, .84), rim=(210, 240, 220), rim_a=.95, back=True); c.restore()
    solid_text(c, "524 m", 540, 380, 260, CREAM); small(c, "the highest a wave ever climbed", 540, 480, 60, w="ExtraBold", fit=900); small(c, "443 m", 420, g - 443 * u + 6, 46, w="ExtraBold")
def cell(c, x, y, r, tilt, rot, col=(214, 34, 40), blur_=0):
    c.save(); c.translate(x, y); c.rotate(rot); kw = {"MaskFilter": blur(blur_)} if blur_ else {}
    c.drawPath(oval(0, r * .22, r, r * tilt), shade(lin((0, 0), (0, r * tilt * 1.4), [rgb(dark(col, .3)), rgb(dark(col, .72))]), **kw)); c.drawPath(oval(0, 0, r, r * tilt), shade(rad((-r * .35, -r * tilt * .7), r * 1.7, [rgb((255, 150, 130)), rgb(col), rgb(dark(col, .5))], [0, .45, 1]), **kw))
    c.drawPath(oval(0, r * .03, r * .56, r * tilt * .50), shade(rad((r * .1, r * tilt * .3), r * .75, [rgb(lite(col, .16)), rgb(dark(col, .30)), rgb(dark(col, .55))], [0, .55, 1]), MaskFilter=blur(max(1, r * .035)))); c.drawPath(oval(-r * .25, -r * tilt * .74, r * .42, r * tilt * .10), skia.Paint(AntiAlias=True, Color=rgb((255, 226, 214), 170), MaskFilter=blur(r * .04))); c.restore()
def body(c, t=1.0):
    c.drawPaint(fill((60, 6, 20))); cx, cy = 600, 760; r = random.Random(7)
    for i in range(26, 0, -1):                                                 # the vessel wall, ring by ring, bending away
        k = i / 26; R = 70 + 1250 * k ** 1.7; ox = cx - 130 * (1 - k) ** 2; oy = cy - 110 * (1 - k) ** 2; col = mix((255, 176, 140), (126, 14, 40), k ** .55); pts = []
        for a in range(0, 360, 10): w = 1 + .045 * math.sin(math.radians(a * 5) + i * 1.3) + .02 * math.sin(math.radians(a * 11) - i); pts.append((ox + math.cos(math.radians(a)) * R * w, oy + math.sin(math.radians(a)) * R * w * 1.12))
        c.drawPath(curve(pts, True), shade(rad((ox - R * .3, oy - R * .4), R * 1.6, [rgb(lite(col, .22)), rgb(col), rgb(dark(col, .42))], [0, .55, 1])))
        c.drawPath(curve(pts, True), pen(3 + 9 * k, lite(col, .35), 70, MaskFilter=blur(3 + 4 * k)))
    glow(c, cx - 120, cy - 100, 520, (255, 220, 180), .95)
    for i in range(34): k = r.random() ** 1.6; a = r.uniform(0, 6.283); d = (90 + 640 * k) * r.uniform(.35, 1); cell(c, cx - 110 * (1 - k) + math.cos(a) * d, cy - 90 * (1 - k) + math.sin(a) * d * 1.15, 24 + 84 * k, r.uniform(.3, .8), r.uniform(-60, 60))
    for x, y, q in ((930, 620, 92), (190, 930, 80)):                           # white cells: pale and knobbly
        for i in range(60): a = r.uniform(0, 6.283); d = q * r.random() ** .5; ball(c, x + math.cos(a) * d, y + math.sin(a) * d, q * .26, (236, 226, 240), lo=.25)
    cell(c, 500, 1400, 400, .34, -9); c.save(); c.translate(490, 1372); c.rotate(-7); c.scale(1.35, 1.35); c.drawPath(oval(0, 6, 130, 22), skia.Paint(AntiAlias=True, Color=rgb((60, 0, 10), 150), MaskFilter=blur(12)))
    explorer(c, {**REST, **dict(Lx=-138, Ly=-168, Rx=136, Ry=-190, eL=1, eR=-1, fLx=-88, fRx=84, bob=28, lean=9, head=-8, turn=.5, open=.9, brow=1, lx=.4, ly=-.3)}, t, amb=(1, .84, .82), rim=(255, 206, 170), rim_a=.9); c.restore()
    cell(c, 60, 1760, 330, .62, 24, blur_=12); cell(c, 1090, 1690, 290, .7, -30, blur_=10)
    for i in range(16): y = r.uniform(520, 1500); x = r.choice((r.uniform(-60, 120), r.uniform(900, 1080))); c.drawPath(curve([(x, y), (x + (x - 540) * .3, y + (y - cy) * .3)]), pen(6, (255, 236, 220), 90, MaskFilter=blur(2)))
    solid_text(c, "1 minute", 540, 380, 230, CREAM, side=(120, 14, 30), fit=900); small(c, "one lap through your body", 540, 480, 64, w="ExtraBold", fit=900)
def plume(c, x, y0, y1, r, seed=4):
    """An ash column that opens like an umbrella, lit from below."""
    q = random.Random(seed); b = []
    for i in range(620): k = q.random() ** .8; w = 46 + 92 * k + (420 * max(0, (k - .70) / .30) ** 1.5); b.append((lerp(y0, y1, k) + q.uniform(-30, 30) - 10, x + q.uniform(-1, 1) * w, (34 + 78 * k) * q.uniform(.7, 1.25), k))
    b.sort(key=lambda v: v[2], reverse=True)
    for y, px, s, k in b:
        col = mix((118, 92, 96), (196, 178, 172), k * q.uniform(.4, 1)); hot = max(0, 1 - k * 3.2); col = mix(col, (255, 130, 50), hot * .8); c.drawCircle(px, y, s, shade(rad((px - s * .4, y - s * .45), s * 1.55, [rgb(lite(col, .34)), rgb(col), rgb(dark(col, .34), 215), rgb(dark(col, .42), 0)], [0, .42, .78, 1])))
def cutaway(c, t=1.0):
    g, u = 960, 38.0; c.drawPaint(shade(lin((0, 0), (0, g), [rgb((22, 22, 50)), rgb((108, 62, 84)), rgb((250, 160, 92))])))          # 38 px a km under the ground
    glow(c, 540, g, 820, (255, 120, 50), .8); plume(c, 540, g, 560, 1); r = random.Random(2)
    for i in range(26): a = math.radians(r.uniform(200, 340)); d = r.uniform(140, 520); px, py = 540 + math.cos(a) * d, g - 60 + math.sin(a) * d * .8; L = 90; c.drawPath(poly([(px - 7, py), (px + 7, py), (px - math.cos(a) * L, py - math.sin(a) * L)]), shade(lin((px, py), (px - math.cos(a) * L, py - math.sin(a) * L), [rgb((255, 220, 130)), rgb((255, 80, 20), 0)]), BlendMode=skia.BlendMode.kScreen)); c.drawCircle(px, py, 9, fill((255, 236, 190)))
    ridge = [(x, g - 22 * math.sin(x * .006 + 1) - 34 * math.exp(-((x - 540) / 210) ** 2) * -1.6 - 12 * math.sin(x * .021)) for x in range(-60, 1141, 20)]; earth = poly(ridge + [(1200, H + 60), (-60, H + 60)]); c.save(); c.clipPath(earth, True)
    tex = mud_tex(seed=6, cols=((0, (96, 60, 52)), (.5, (150, 100, 76)), (1, (204, 150, 108)))); c.drawPaint(skia.Paint(Shader=tex.makeShader(TILE, TILE, MIP, skia.Matrix.Scale(.8, .55))))
    for i, (d, col) in enumerate(((0, (212, 178, 140)), (1.6, (190, 128, 104)), (3.3, (150, 92, 92)), (6.5, (120, 72, 88)), (11, (92, 54, 78)), (18, (70, 38, 62)))):
        pts = [(x, g + d * u + 16 * math.sin(x * .008 + i * 1.7) + 7 * math.sin(x * .03 + i)) for x in range(-60, 1141, 20)]; c.drawPath(poly(pts + [(1200, H + 60), (-60, H + 60)]), skia.Paint(AntiAlias=True, Color=rgb(col), BlendMode=skia.BlendMode.kMultiply) if i == 0 else fill(col, 92)); c.drawPath(curve(pts), pen(5, dark(col, .5), 130))
    y0, y1 = g + 5 * u, g + 17 * u; cy, ry = (y0 + y1) / 2, (y1 - y0) / 2; glow(c, 540, cy, 720, (255, 110, 40), .9); w = [(540 + math.cos(math.radians(a)) * 440 * (1 + .06 * math.sin(math.radians(a * 3))), cy + math.sin(math.radians(a)) * ry * (1 + .05 * math.sin(math.radians(a * 5) + 1))) for a in range(0, 360, 12)]
    c.drawPath(curve(w, True), pen(26, (120, 20, 10), 200, MaskFilter=blur(12))); c.drawPath(curve(w, True), shade(rad((540, cy - 60), 470, [rgb((255, 244, 190)), rgb((255, 190, 70)), rgb((250, 104, 30)), rgb((176, 36, 16))], [0, .3, .7, 1]))); c.save(); c.clipPath(curve(w, True), True)
    f = noise(512, 1.8, 3); n = np.clip(1 - np.abs(2 * f - 1) * 6, 0, 1)[..., None]; c.drawImageRect(image(np.dstack([np.ones((512, 512, 3)) * np.array([1, .95, .7]), n[..., 0] * .75])), skia.Rect.MakeLTRB(60, y0 - 40, 1020, y1 + 40), MIP, skia.Paint(MaskFilter=blur(2)))
    for i in range(40): ball(c, r.uniform(150, 930), r.uniform(y0, y1), r.uniform(5, 20), (255, 206, 110), hi=.6, lo=.2)
    c.restore(); pipe = poly([(480, y0 + 40), (508, g + 60), (430, g - 30), (650, g - 30), (572, g + 60), (600, y0 + 40)]); c.drawPath(pipe, pen(20, (150, 30, 10), 160, MaskFilter=blur(9))); c.drawPath(pipe, shade(lin((0, y0 + 40), (0, g - 30), [rgb((255, 206, 90)), rgb((255, 246, 206))])))
    c.restore(); glow(c, 540, g - 20, 380, (255, 226, 150), .9); c.drawPath(curve([p for p in ridge if p[0] < 440]), pen(12, (86, 104, 70))); c.drawPath(curve([p for p in ridge if p[0] > 650]), pen(12, (86, 104, 70)))
    for i in range(34):
        x = r.choice((r.uniform(-10, 400), r.uniform(690, 1090))); s = r.uniform(26, 50); y = g - 22 * math.sin(x * .006 + 1) - 12 * math.sin(x * .021) + 6; [solid(c, poly([(x - s * .36 * k, y - s * h_), (x + s * .36 * k, y - s * h_), (x, y - s * (h_ + .75))]), (44, 72, 62), light=(1 if x < 540 else -1, -.2)) for k, h_ in ((1, 0), (.8, .4), (.6, .8))]
    for d, nm in ((5, "5 km down"), (17, "17 km")): y = g + d * u; c.drawPath(curve([(30, y), (100, y)]), pen(6, CREAM)); small(c, nm, 190 if d == 5 else 130, y - 20, 42, w="ExtraBold")
    c.save(); c.translate(905, g + 14); c.scale(.55, .55); explorer(c, {**REST, **dict(Lx=-104, Ly=-235, Rx=104, Ry=-235, eL=-1, eR=1, lean=8, open=.9, brow=1, lx=-1, ly=-.4, turn=-.6)}, t, amb=(1, .86, .78), rim=(255, 190, 110), rim_a=.9); c.restore()
    solid_text(c, "2,450 km³", 540, 380, 200, CREAM, side=(110, 30, 20), fit=900); small(c, "of magma, in one eruption", 540, 480, 64, w="ExtraBold", fit=900)
if __name__ == "__main__":
    s = skia.Surface(W, H); c = s.getCanvas()
    for f in (street, body, cutaway): c.resetMatrix(); c.clear(rgb((0, 0, 0))); f(c); brand(c); finish(s, 5, bloom=.45); s.makeImageSnapshot().save(f"{sys.argv[1]}/wereld-{f.__name__}.png")
