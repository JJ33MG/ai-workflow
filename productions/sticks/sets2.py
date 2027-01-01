"""The Sticks, engine 2: the places and the things (29 Dec 2026). Every place is built in layers with a depth, so the camera
gives parallax; one light per place (kit2.grade)."""
from kit2 import *
WOOD, WOOD2, CREAM = (176, 122, 80), (142, 92, 62), (255, 246, 228)

# ---------- things ----------
def spoon(c, x, y, ang=0, k=1.0, kind="spoon"):
    """A spoon (or fork, knife) with its handle's middle at x, y; the bowl points along +x."""
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(k, k); m, m2 = (214, 220, 232), (146, 154, 176)
    c.drawLine(-46, 0, 24, 0, pen(17)); c.drawLine(-46, 0, 24, 0, pen(8, m)); c.drawLine(-46, -2, 24, -2, pen(3, (255, 255, 255)))
    if kind == "spoon": shape(c, oval(47, 0, 28, 18), m, ol=5); c.drawPath(oval(48, 1, 18, 10), fill(m2)); c.drawPath(curve([(36, -6), (46, -9), (56, -7)]), pen(4, (255, 255, 255)))
    elif kind == "fork":
        shape(c, rrect(20, -14, 42, 14, 7), m, ol=5)
        for yy in (-10, 0, 10): c.drawLine(40, yy, 70, yy, pen(9)); c.drawLine(38, yy, 70, yy, pen(4, m))
    else: shape(c, curve([(18, 7), (30, -10), (74, -11), (82, -1), (70, 8)], True), m, ol=5)
    c.restore()
def plate(c, x, y, k=1.0): shape(c, oval(x, y, 74 * k, 19 * k), (250, 250, 252)); c.drawPath(oval(x, y - 2 * k, 46 * k, 10 * k), pen(3, (190, 196, 214)))
def pot(c, x, y, t, steam=True):
    if steam:
        for i in range(3):
            q = (t * .5 + i / 3) % 1; c.drawPath(curve([(x - 34 + i * 34 + 9 * math.sin(t * 2 + i + j), y - 88 - q * 130 - j * 22) for j in range(3)]), pen(15 * (1 - q * .4), (255, 255, 255), 90 * math.sin(q * math.pi)))
    for sd in (-1, 1): c.drawLine(x + sd * 78, y - 52, x + sd * 106, y - 52, pen(19)); c.drawLine(x + sd * 78, y - 52, x + sd * 104, y - 52, pen(8, (70, 62, 78)))
    shape(c, rrect(x - 82, y - 78, x + 82, y, 16), (212, 84, 72)); shape(c, oval(x, y - 78, 82, 15), (120, 46, 50)); c.drawPath(oval(x, y - 75, 68, 9), fill((236, 150, 84)))
def burst(c, x, y, r0, r1, a0=0, a1=360, n=9, w=9, col=INK, al=255):
    for i in range(n): a = math.radians(a0 + (a1 - a0) * i / max(1, n - 1)); k = 1 if i % 2 else .8; c.drawLine(x + r0 * math.cos(a), y + r0 * math.sin(a), x + (r0 + (r1 - r0) * k) * math.cos(a), y + (r0 + (r1 - r0) * k) * math.sin(a), pen(w, col, al))
def umbrella(c, x, y, ang, flip, col=(214, 70, 60)):
    """flip 0 = a good umbrella, 1 = blown inside out."""
    c.save(); c.translate(x, y); c.rotate(ang); c.drawLine(0, 56, 0, -236, pen(15)); c.drawLine(0, 54, 0, -234, pen(6, (190, 194, 208))); top = -236; e = top + 105 * (1 - 2 * flip); w = 205 - 26 * flip
    q = curve([(-w, e), (-w * .72, top - 6 + (1 - flip) * -26 + flip * 24), (0, top - 74 * (1 - flip) + 26 * flip), (w * .72, top - 6 + (1 - flip) * -26 + flip * 24), (w, e), (w * .5, e - 26 + 44 * flip), (0, e - 6 + flip * 118), (-w * .5, e - 26 + 44 * flip)], True)
    shape(c, q, col); 
    for sx in (-.5, .5): c.drawPath(curve([(sx * w, e - 26 + 44 * flip), (sx * w * .6, (top + e) / 2 + 20 * flip - 26 * (1 - flip)), (0, top - 66 * (1 - flip) + 30 * flip)]), pen(4, dark(col, .4)))
    c.restore()
def egg(c, x, y, ang=0): c.save(); c.translate(x, y); c.rotate(ang); shape(c, curve([(0, -27), (17, -8), (17, 12), (0, 23), (-17, 12), (-17, -8)], True), (250, 232, 208), ol=5); c.restore()
def splat(c, x, y, k=1.0): shape(c, curve([(x - 54 * k, y), (x - 26 * k, y - 11 * k), (x + 8 * k, y - 9 * k), (x + 56 * k, y - 3 * k), (x + 34 * k, y + 12 * k), (x - 10 * k, y + 13 * k), (x - 40 * k, y + 10 * k)], True), (255, 252, 244), ol=4.5); shape(c, oval(x + 2, y - 5 * k, 20 * k, 11 * k), (250, 190, 50), ol=4)
def box_drawer(c, x, y, ang=0, k=1.0):
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(k, k); shape(c, poly([(-140, -40), (140, -40), (116, -84), (-116, -84)]), (110, 76, 60)); shape(c, rrect(-150, -44, 150, 46, 10), (238, 214, 178)); c.drawPath(rrect(-128, -26, 128, 28, 6), pen(4, (190, 156, 120))); c.drawLine(-34, 2, 34, 2, pen(17)); c.drawLine(-34, 2, 34, 2, pen(7, (214, 180, 96))); c.restore()

# ---------- the kitchen ----------
def _cached(fn, _m={}):
    if fn.__name__ not in _m:
        rec = skia.PictureRecorder(); fn(rec.beginRecording(skia.Rect.MakeLTRB(-600, -600, 1700, 2500))); _m[fn.__name__] = rec.finishRecordingAsPicture()
    return _m[fn.__name__]
def _wall(c):
    p = skia.Paint(); p.setShader(lin((-200, 0), (1280, 900), [rgb((255, 232, 196)), rgb((250, 214, 170)), rgb((226, 180, 146))])); c.drawRect(skia.Rect.MakeLTRB(-400, -300, 1480, 1200), p)
    c.drawPath(poly([(-400, -300), (-70, -300), (-70, 1190), (-400, 1420)]), fill((214, 168, 138))); c.drawLine(-70, -300, -70, 1190, pen(5))
    for y in range(-260, 720, 96):
        for x in range(-40, 1500, 192): c.drawPath(curve([(x + (y // 96 % 2) * 96, y), (x + 9 + (y // 96 % 2) * 96, y - 13), (x + 18 + (y // 96 % 2) * 96, y)]), pen(4, (232, 178, 132), 120))
    # tiles above the worktop
    c.drawRect(skia.Rect.MakeLTRB(-70, 730, 1480, 960), fill((232, 238, 232)))
    for i, x in enumerate(range(-70, 1480, 66)):
        for j, y in enumerate(range(730, 940, 58)):
            if (i * 7 + j * 5) % 9 == 0: c.drawRect(skia.Rect.MakeLTRB(x, y, x + 66, y + 58), fill((176, 208, 204)))
    for x in range(-70, 1480, 66): c.drawLine(x, 730, x, 960, pen(3, (190, 194, 196)))
    for y in range(730, 960, 58): c.drawLine(-70, y, 1480, y, pen(3, (190, 194, 196)))
    c.drawLine(-70, 730, 1480, 730, pen(5))
    # shelf with jars, right
    shape(c, rrect(640, 560, 1110, 584, 6), WOOD)
    for x, w, h, col in ((670, 64, 92, (236, 196, 112)), (752, 54, 74, (212, 96, 80)), (826, 64, 104, (170, 200, 180))):
        shape(c, rrect(x, 560 - h, x + w, 560, 12), col); shape(c, rrect(x + 4, 544 - h, x + w - 4, 564 - h, 6), WOOD2, ol=5)
    shape(c, curve([(960, 560), (948, 500), (1030, 500), (1018, 560)], True), (206, 118, 88))
    for a in (-46, -18, 10, 38): c.drawPath(curve([(989, 502), (989 + a * .7, 452), (989 + a * 1.7, 420)]), pen(20)); c.drawPath(curve([(989, 502), (989 + a * .7, 452), (989 + a * 1.7, 420)]), pen(10, (110, 162, 96)))
    # Finn's drawing on the wall
    c.save(); c.translate(520, 560); c.rotate(-5); shape(c, rrect(-56, -70, 56, 70, 4), (255, 252, 244), ol=5)
    for x, col, h in ((-32, (240, 128, 46), 40), (-8, (84, 152, 112), 36), (14, (146, 100, 196), 30), (34, (250, 200, 52), 22)): c.drawCircle(x, 22 - h, 8, pen(3.5)); c.drawLine(x, 30 - h, x, 40, pen(5, col))
    c.drawCircle(34, -48, 9, fill((250, 200, 60))); c.drawLine(-14, -74, 14, -74, pen(12, (222, 92, 84))); c.restore()
def _counter(c):
    c.drawPath(poly([(-500, 1190), (1600, 1190), (1700, 2300), (-600, 2300)]), fill((206, 154, 112)))
    p = skia.Paint(); p.setShader(lin((0, 1190), (0, 1900), [rgb((150, 100, 80), 150), rgb((206, 154, 112), 0)])); c.drawRect(skia.Rect.MakeLTRB(-600, 1190, 1700, 1900), p)
    for i in range(-14, 26): x = 540 + (i - 4) * 74; c.drawLine(540 + (x - 540) * 1.0, 1190, 540 + (x - 540) * 2.6, 2300, pen(3.6, (164, 114, 82)))
    for i, y in enumerate((1240, 1312, 1410, 1540, 1720, 1950)):
        for j in range(-3, 5): x = 540 + (j * 260 + i * 97 - 200) * (1 + i * .16); c.drawLine(x, y, x + 70 + i * 10, y, pen(3.6, (164, 114, 82)))
    # base units
    shape(c, rrect(560, 990, 1500, 1200, 4), (112, 152, 160)); c.drawRect(skia.Rect.MakeLTRB(560, 1176, 1500, 1200), fill((66, 72, 92)))
    for x in (580, 800, 1020, 1240): shape(c, rrect(x, 1008, x + 200, 1062, 8), (134, 174, 178), ol=5); shape(c, rrect(x, 1074, x + 200, 1168, 8), (134, 174, 178), ol=5); c.drawLine(x + 78, 1034, x + 122, 1034, pen(13)); c.drawLine(x + 78, 1034, x + 122, 1034, pen(5, (240, 206, 120)))
    shape(c, rrect(536, 950, 1520, 994, 8), (246, 226, 196))
def window(c, t, x0=70, y0=470, x1=440, y1=880, rainy=True):
    p = skia.Paint(); p.setShader(lin((0, y0), (0, y1), [rgb((104, 126, 160)), rgb((160, 172, 188))] if rainy else [rgb((150, 206, 236)), rgb((236, 240, 222))])); r = rrect(x0, y0, x1, y1, 10); c.drawPath(r, p); c.save(); c.clipPath(r, doAntiAlias=True)
    c.drawPath(curve([(x0 - 20, y1), (x0 + 60, y1 - 110), (x0 + 150, y1 - 70), (x0 + 250, y1 - 140), (x1 + 30, y1 - 60), (x1 + 30, y1 + 30), (x0 - 20, y1 + 30)], True), fill((92, 116, 128) if rainy else (130, 176, 120)))
    if rainy:
        for i in range(26): a = (i * 97 % 370) + x0; b = y0 + ((i * 151 + t * 900) % (y1 - y0 + 80)) - 60; c.drawLine(a, b, a - 9, b + 46, pen(3.4, (214, 228, 242), 150))
    else: c.drawCircle(x1 - 90, y0 + 90, 40, fill((255, 226, 130)))
    c.drawPath(poly([(x0 + 40, y0), (x0 + 110, y0), (x0 + 10, y1), (x0 - 60, y1)]), fill((255, 255, 255), 38)); c.restore()
    c.drawPath(r, pen(24)); c.drawPath(r, pen(13, CREAM)); c.drawLine((x0 + x1) / 2, y0, (x0 + x1) / 2, y1, pen(18)); c.drawLine((x0 + x1) / 2, y0, (x0 + x1) / 2, y1, pen(8, CREAM)); shape(c, rrect(x0 - 26, y1 + 4, x1 + 26, y1 + 28, 6), CREAM)
def cloth(c, x0, x1, y0, y1, t=0.0, n=7):
    """A hanging tablecloth with a waving, scalloped edge and dots."""
    pts = [(x0, y0), (x1, y0), (x1, y1)]; w = (x1 - x0) / n; p = skia.Path(); p.moveTo(x0, y0); p.lineTo(x1, y0); p.lineTo(x1, y1)
    for i in range(n): a = x1 - i * w; d = 34 + 5 * math.sin(t * 1.4 + i); p.quadTo(a - w / 2, y1 + d, a - w, y1)
    p.close(); shape(c, p, (252, 240, 222)); c.save(); c.clipPath(p, doAntiAlias=True)
    for i in range(int((x1 - x0) / 58) + 2):
        for j in range(int((y1 - y0) / 56) + 3): c.drawCircle(x0 + i * 58 + (j % 2) * 29, y0 + 26 + j * 56, 9, fill((222, 92, 84)))
    for i in range(n): a = x0 + i * w; q = skia.Paint(); q.setShader(lin((a, 0), (a + w, 0), [rgb((90, 50, 80), 74), rgb((90, 50, 80), 0), rgb((255, 255, 255), 40)], [0, .4, 1])); c.drawRect(skia.Rect.MakeLTRB(a, y0, a + w, y1 + 50), q)
    c.restore(); c.drawPath(p, pen(OL))
def table(c, t=0.0, under=None):
    """The kitchen table, a little behind the actors: top at y 1090, legs to y 1390."""
    c.drawOval(skia.Rect.MakeLTRB(-60, 1366, 560, 1424), soft((44, 22, 50), 120, 14))
    for x in (8, 470): shape(c, poly([(x, 1120), (x + 34, 1120), (x + 28, 1392), (x + 6, 1392)]), WOOD)
    if under: under(c)
    shape(c, poly([(-20, 1050), (470, 1050), (540, 1116), (-60, 1116)]), (255, 246, 230)); cloth(c, -60, 540, 1112, 1216, t, 6)
    plate(c, 120, 1080); spoon(c, 236, 1086, -8, .62, "fork"); shape(c, curve([(338, 1096), (330, 1030), (390, 1030), (382, 1096)], True), (170, 206, 222))
def kitchen(c, cam, t, actors, front=None, pot_on=True, tbl=True, under=None, warm=1.0, rainy=True):
    layer(c, cam, .72, lambda c: (c.drawPicture(_cached(_wall)), window(c, t, rainy=rainy)))
    layer(c, cam, .86, lambda c: (c.drawPicture(_cached(_counter)), pot(c, 930, 952, t, pot_on)))
    if tbl: layer(c, cam, .95, lambda c: table(c, t, under))
    layer(c, cam, 1.0, actors)
    if front: layer(c, cam, 1.3, front)
    grade(c, tint=(255, 246, 230), amb=mix((150, 128, 170), (196, 170, 176), warm), pool=(620, 760), glow=.16 * warm)

# ---------- under the table ----------
def under_table(c, cam, t, actors, jolt=0.0, front=None):
    def far(c):
        c.drawRect(skia.Rect.MakeLTRB(-400, 0, 1480, 1200), fill((226, 178, 140))); c.drawRect(skia.Rect.MakeLTRB(-400, 1040, 1480, 1086), fill((246, 230, 206))); c.drawLine(-400, 1086, 1480, 1086, pen(5)); c.drawLine(-400, 1040, 1480, 1040, pen(4))
        shape(c, rrect(690, 700, 1500, 1090, 6), (112, 152, 160)); shape(c, rrect(712, 720, 912, 1050, 8), (134, 174, 178), ol=5); shape(c, rrect(932, 720, 1132, 1050, 8), (134, 174, 178), ol=5)
        c.drawLine(880, 780, 880, 850, pen(14)); c.drawLine(880, 780, 880, 850, pen(6, (240, 206, 120)))
    layer(c, cam, .7, far)
    def floor(c):
        c.drawRect(skia.Rect.MakeLTRB(-500, 1180, 1600, 2400), fill((206, 154, 112)))
        for i in range(-14, 24): x = (i - 4) * 90; c.drawLine(540 + x, 1180, 540 + x * 2.4, 2300, pen(3.6, (164, 114, 82)))
        for i, y in enumerate((1250, 1350, 1480, 1650, 1880)):
            for j in range(-3, 5): x = 540 + (j * 280 + i * 97 - 200) * (1 + i * .16); c.drawLine(x, y, x + 90, y, pen(3.6, (164, 114, 82)))
        p = skia.Paint(); p.setShader(rad((520, 1500), 760, [rgb((60, 30, 66), 120), rgb((60, 30, 66), 60), rgb((60, 30, 66), 0)], [0, .7, 1])); c.drawRect(skia.Rect.MakeLTRB(-500, 1180, 1600, 2400), p)
        for x in (96, 930): shape(c, poly([(x, 700), (x + 48, 700), (x + 42, 1286), (x + 6, 1286)]), WOOD2)
    layer(c, cam, .85, floor)
    layer(c, cam, .9, lambda c: (c.translate(0, jolt), cloth(c, -300, 1400, 560, 806, t, 10), c.drawRect(skia.Rect.MakeLTRB(-400, 0, 1500, 790), fill((104, 70, 64), 255)), [c.drawLine(-400, y, 1500, y, pen(4, (78, 50, 54))) for y in (640, 700, 752)]))
    layer(c, cam, 1.0, actors)
    def near(c):
        c.translate(0, jolt)
        for x in (-86, 1062): shape(c, poly([(x, 500), (x + 104, 500), (x + 94, 1722), (x + 10, 1722)]), WOOD)
        c.drawRect(skia.Rect.MakeLTRB(-500, -400, 1600, 60), fill((255, 246, 230))); cloth(c, -300, 1400, 50, 610, t, 9)
    layer(c, cam, 1.12, near)
    if front: layer(c, cam, 1.3, front)
    grade(c, tint=(255, 240, 220), amb=(120, 100, 150), pool=(560, 1130), rad_=980, glow=.12, vig=.5)

# ---------- the street in the rain ----------
def _houses(c):
    p = skia.Paint(); p.setShader(lin((0, 0), (0, 1100), [rgb((96, 112, 144)), rgb((164, 174, 192))])); c.drawRect(skia.Rect.MakeLTRB(-600, -500, 1700, 1300), p)
    for x, w, h, col in ((-260, 330, 820, (134, 132, 160)), (70, 290, 640, (152, 140, 160)), (360, 300, 900, (122, 128, 156)), (660, 330, 700, (150, 134, 150)), (990, 360, 880, (128, 126, 152))):
        shape(c, rrect(x, 1180 - h, x + w, 1190, 4), col, shade=.3); c.drawPath(poly([(x - 14, 1184 - h), (x + w / 2, 1100 - h), (x + w + 14, 1184 - h)]), fill(dark(col, .3))); c.drawPath(poly([(x - 14, 1184 - h), (x + w / 2, 1100 - h), (x + w + 14, 1184 - h)]), pen(5))
        for i in range(2):
            for j in range(int(h / 190)):
                a, b = x + 50 + i * (w - 170), 1240 - h + j * 180; on = (i + j * 3 + x) % 4 == 0; shape(c, rrect(a, b, a + 74, b + 100, 6), (255, 220, 140) if on else (96, 108, 142), ol=5); c.drawLine(a + 37, b, a + 37, b + 100, pen(4))
def rainfall(c, t, a=130, n=70, k=1.0):
    for i in range(n): x = (i * 173 % 1400) - 100; y = ((i * 311 + t * 2300 * k) % 2300) - 200; c.drawLine(x, y, x - 22, y + 100, pen(3.8, (220, 232, 246), a))
def street(c, cam, t, actors, mid=None, stop=True):
    layer(c, cam, .6, lambda c: c.drawPicture(_cached(_houses)))
    def road(c):
        c.drawRect(skia.Rect.MakeLTRB(-600, 1180, 1800, 1300), fill((156, 154, 172))); c.drawLine(-600, 1180, 1800, 1180, pen(5)); c.drawRect(skia.Rect.MakeLTRB(-600, 1300, 1800, 1400), fill((92, 92, 116))); c.drawRect(skia.Rect.MakeLTRB(-600, 1300, 1800, 1318), fill((190, 188, 200))); c.drawLine(-600, 1300, 1800, 1300, pen(5))
        if stop: c.drawLine(210, 640, 210, 1290, pen(22)); c.drawLine(210, 640, 210, 1290, pen(11, (170, 176, 196))); shape(c, rrect(150, 560, 300, 690, 20), (70, 120, 190)); text(c, "BUS", 225, 645, 58, (255, 255, 255))
    layer(c, cam, .85, road)
    if mid: layer(c, cam, .95, mid)
    def pave(c):
        c.drawRect(skia.Rect.MakeLTRB(-600, 1400, 1800, 2500), fill((150, 148, 170))); c.drawRect(skia.Rect.MakeLTRB(-600, 1400, 1800, 1424), fill((196, 194, 208))); c.drawLine(-600, 1400, 1800, 1400, pen(5)); c.drawLine(-600, 1424, 1800, 1424, pen(4))
        for i in range(-7, 9): c.drawLine(540 + i * 230, 1424, 540 + i * 420, 2400, pen(4, (120, 118, 144)))
        for y in (1560, 1760): c.drawLine(-600, y, 1800, y, pen(4, (120, 118, 144)))
        for x, y, w in ((250, 1540, 170), (820, 1660, 210), (330, 1790, 190)):
            c.drawOval(skia.Rect.MakeLTRB(x - w, y - 24, x + w, y + 24), fill((122, 136, 170))); c.drawOval(skia.Rect.MakeLTRB(x - w * .7, y - 16, x + w * .5, y + 6), fill((190, 204, 224), 130)); q = (t * 1.5 + x) % 1; c.drawOval(skia.Rect.MakeLTRB(x - 60 * q, y - 9 * q, x + 60 * q, y + 9 * q), pen(3.4, (226, 236, 248), 200 * (1 - q)))
    layer(c, cam, 1.0, lambda c: (pave(c), actors(c)))
    layer(c, cam, 1.25, lambda c: rainfall(c, t))
    grade(c, tint=(232, 238, 252), amb=(116, 120, 168), pool=(540, 900), rad_=1100, vig=.5)
def bus(c, x, y, t):
    c.save(); c.translate(x, y + 3 * math.sin(t * 30)); shape(c, rrect(-420, -400, 420, -40, 40), (222, 92, 84)); c.drawRect(skia.Rect.MakeLTRB(-417, -190, 417, -150), fill((255, 236, 208)))
    for i in range(5): shape(c, rrect(-390 + i * 148, -360, -262 + i * 148, -220, 14), (176, 206, 226), ol=5); c.drawPath(poly([(-370 + i * 148, -225), (-340 + i * 148, -355), (-316 + i * 148, -355), (-346 + i * 148, -225)]), fill((255, 255, 255), 90))
    for i, xx in enumerate((-300, -152, 140)): c.drawCircle(xx + 60 * (i == 2), -262, 28, fill((60, 54, 80))); c.drawRect(skia.Rect.MakeLTRB(xx + 60 * (i == 2) - 34, -240, xx + 60 * (i == 2) + 34, -224), fill((60, 54, 80)))
    c.drawCircle(-404, -100, 14, fill((255, 90, 70))); c.drawCircle(-404, -100, 14, pen(4)); c.restore()
    for wx in (-260, 250): c.drawCircle(x + wx, y - 40, 62, fill(INK)); c.drawCircle(x + wx, y - 40, 34, fill((180, 184, 200))); [c.drawLine(x + wx, y - 40, x + wx + 28 * math.cos(t * 14 + a), y - 40 + 28 * math.sin(t * 14 + a), pen(5)) for a in (0, 2.09, 4.19)]

# ---------- a car that drives through a puddle ----------
def car(c, x, y, t, col=(84, 132, 178), face=1):
    """Side view, the wheels turn. x = middle, y = the road."""
    c.save(); c.translate(x, y + 2 * math.sin(t * 34)); c.scale(face, 1)
    shape(c, curve([(-150, -150), (-110, -238), (-20, -262), (80, -250), (150, -160)], True), (150, 190, 212)); c.drawLine(8, -256, 8, -152, pen(9))
    shape(c, curve([(-292, -60), (-290, -140), (-160, -166), (150, -168), (262, -138), (296, -96), (290, -52), (0, -40)], True), col)
    c.drawLine(8, -160, 8, -66, pen(4)); c.drawLine(34, -126, 70, -126, pen(9)); shape(c, oval(274, -106, 13, 17), (255, 236, 170), ol=5); shape(c, rrect(-296, -122, -272, -92, 6), (226, 82, 70), ol=5); c.restore()
    for wx in (-180, 172):
        c.drawCircle(x + wx, y - 46, 54, fill(INK)); c.drawCircle(x + wx, y - 46, 29, fill((186, 190, 204)))
        for a in (0, 2.09, 4.19): c.drawLine(x + wx, y - 46, x + wx + 24 * math.cos(t * 16 * face + a), y - 46 + 24 * math.sin(t * 16 * face + a), pen(5))
def splash(c, x, y, u, face=-1, k=1.0, seed=4, sec=.85, vx0=0.0, hit=None):
    """Water thrown up by a wheel at x, y; u = seconds since the wheel hit the puddle; it flies to `face`; vx0 = speed of the wheel.
    The wheel keeps throwing for .2 s: every jet is the row of water it has thrown so far, each bit flying and falling on its own
    (gravity). So the jets curve over, thin out and break into drops; mist hangs behind, rings where drops land.
    hit = x of somebody in the way: the water stops there and bursts into small drops that fall down their front."""
    if u <= 0 or u > sec: return
    r = random.Random(seed); G = 2500.0; fade = clamp((sec - u) / .25); W_, HI = (178, 206, 236), (240, 248, 255)
    def at(v, a, s, src=0.0): return x + face * (v * math.cos(a) * s) * k + vx0 * src, y + (-v * math.sin(a) * s + .5 * G * s * s) * k
    c.drawOval(skia.Rect.MakeLTRB(x - (120 + 240 * min(u, .5)) * k, y - 13, x + (120 + 240 * min(u, .5)) * k, y + 18), fill((186, 206, 230), 150 * fade))
    for i in range(14):
        X, Y = at(r.uniform(500, 1150), math.radians(r.uniform(25, 75)), u * .8)
        if Y < y: c.drawCircle(X, Y, (30 + 110 * u) * k, soft((226, 238, 250), 44 * fade * clamp(u * 12), 30))
    jets = [(r.uniform(.74, 1.0) * (1050 + 820 * math.sin(math.radians(24 + 4.8 * i))), math.radians(24 + 4.4 * i + r.uniform(-3, 3)), r.uniform(26, 44)) for i in range(14)]
    r2 = [-18, 22, 4, 38, -6, 14, 30, -12, 8]
    for w, col, d in ((8, INK, 0), (0, W_, 0), (-.62, HI, 4)):              # one outline round all the water, then the water, then its light
        for v, a, wd in jets:
            s1, s0 = u, max(0.0, u - .20)
            pts = [(s0 + (s1 - s0) * q / 9) for q in range(10)]
            for q in range(9):
                p0, p1 = at(v, a, pts[q], u - pts[q]), at(v, a, pts[q + 1], u - pts[q + 1])
                if min(p0[1], p1[1]) > y or (hit is not None and (p1[0] - hit) * face > r2[(q * 7 + int(wd)) % 9]) or (u > .32 and (q + int(wd)) % 4 == 0): continue
                f = q / 9; free = clamp((u - .20) / .12); th = wd * k * ((1 - free) * (1 - .62 * f) + free * (.18 + .82 * math.sin(math.pi * (.08 + .84 * f)))) * clamp(1.3 - 1.25 * u) + 2; th = th + w if w > 0 else th if w == 0 else th * .3
                if col is HI and q % 3 == 2: continue
                c.drawLine(p0[0] - d * face, p0[1] - d, p1[0] - d * face, min(p1[1], y) - d, pen(th, col))
    for i in range(56):
        v, a, _ = r.choice(jets); v *= r.uniform(.84, 1.2); a += r.uniform(-.13, .13); dl = r.uniform(0, .2); q = u - dl; z = r.triangular(3, 13, 5) * k
        if q <= .02: continue
        X, Y = at(v, a, q, dl); land = r.uniform(0, 80)
        if hit is not None and (X - hit) * face > 0:       # it has hit: bounce back a little and drop
            th = max(.001, (hit - x) / (face * v * math.cos(a) * k)); X0, Y0 = at(v, a, min(q, th), dl); e = max(0, q - th); X, Y = hit - face * (30 + 160 * ((i * 37) % 10) / 10) * e * 1.6 + face * (i * 53 % 60), Y0 - 260 * e * ((i * 29) % 10) / 10 + .5 * G * e * e * .6
        if Y > y + land:
            g = (q - 2 * v * math.sin(a) / G) / .22
            if 0 < g < 1: c.drawOval(skia.Rect.MakeLTRB(X - 24 * g, y + land - 6 * g, X + 24 * g, y + land + 6 * g), pen(3, HI, 210 * (1 - g)))
            continue
        an = math.atan2(-v * math.sin(a) + G * q, face * v * math.cos(a)); tx, ty = X - math.cos(an) * z * 1.9, Y - math.sin(an) * z * 1.9; mx_, my_ = (X + tx) / 2, (Y + ty) / 2
        for w, col in ((4.5, INK), (0, W_)): c.drawCircle(X, Y, z + w * .8, fill(col, 255 * fade)); c.drawLine(X, Y, mx_, my_, pen(z * 1.35 + w * 1.5, col, 255 * fade)); c.drawLine(mx_, my_, tx, ty, pen(z * .6 + w * 1.5, col, 255 * fade))
        c.drawCircle(X - z * .25, Y - z * .3, z * .36, fill((255, 255, 255), 240 * fade))

# ---------- paper and crayons ----------
CRAY = {"b": (158, 112, 72), "o": (240, 128, 46), "y": (246, 196, 44), "k": (62, 52, 62), "r": (214, 70, 60), "g": (92, 160, 92), "u": (72, 104, 168)}
def scrib(c, pts, col, w, seed=1, close=False):
    """A wax crayon line by a child: wobbles, doubles, is not quite closed."""
    r = random.Random(seed)
    for j in range(2): c.drawPath(curve([(x + r.uniform(-2.2, 2.2), y + r.uniform(-2.2, 2.2)) for x, y in pts], close), pen(w * (1 - .35 * j), CRAY[col], 235 - 90 * j))
def hatch(c, path, col, w=7, gap=11, seed=1):
    r = random.Random(seed); b = path.getBounds(); c.save(); c.clipPath(path, doAntiAlias=True); y = b.top() - 40
    while y < b.bottom() + 60: c.drawLine(b.left() - 6, y + r.uniform(0, 16), b.right() + 6, y - 34 + r.uniform(-7, 7), pen(w, CRAY[col], 205)); y += gap
    c.restore()
def sheet_dad(c):
    """What Finn drew: his dad. Round, brown beard shadow all over, thin legs, and an orange cap. Paper 230 x 290, middle at 0, 0."""
    body = curve([(-66, -34), (-52, -74), (4, -86), (58, -66), (74, -4), (60, 56), (6, 78), (-54, 62), (-76, 14)], True); hatch(c, body, "b", 9, 12, 3); scrib(c, [(-66, -34), (-52, -74), (4, -86), (58, -66), (74, -4), (60, 56), (6, 78), (-54, 62), (-76, 14)], "b", 8, 2, True)
    scrib(c, [(-26, 76), (-30, 104), (-28, 128), (-46, 130)], "k", 6, 4); scrib(c, [(26, 76), (28, 104), (30, 126), (50, 128)], "k", 6, 5)
    scrib(c, [(-74, 6), (-96, -8), (-104, -28)], "k", 6, 6); scrib(c, [(74, 4), (94, 14), (102, 34)], "k", 6, 7)
    c.drawCircle(-22, -22, 7.5, fill(CRAY["k"])); c.drawCircle(26, -26, 6.5, fill(CRAY["k"])); scrib(c, [(-32, 14), (-10, 34), (18, 34), (42, 10)], "r", 7, 8)
    hat = curve([(-58, -70), (-46, -116), (4, -130), (52, -112), (62, -68)], True); hatch(c, hat, "o", 9, 10, 9); scrib(c, [(-58, -70), (-46, -116), (4, -130), (52, -112), (62, -68), (100, -62), (98, -52), (-56, -64)], "o", 8, 10, True)
def sheet_finn(c):
    """What Dad drew: Finn. Yellow shirt, star, spiky hair... a pineapple."""
    pts = [(-46, -30), (-22, -54), (24, -54), (50, -26), (56, 30), (38, 82), (0, 96), (-40, 80), (-58, 26)]; body = curve(pts, True); hatch(c, body, "y", 10, 12, 3); scrib(c, pts, "y", 8, 2, True); scrib(c, pts, "k", 4, 12, True)
    for i, (x, h) in enumerate(((-40, 96), (-22, 122), (-2, 134), (20, 120), (40, 94))): scrib(c, [(x * .62 - 9, -50), (x * 1.15, -h), (x * .62 + 9, -50)], "k", 7, 20 + i)
    c.drawCircle(-18, -16, 6.5, fill(CRAY["k"])); c.drawCircle(20, -18, 7.5, fill(CRAY["k"])); scrib(c, [(-22, 10), (0, 22), (24, 6)], "r", 7, 8)
    c.drawPath(poly([(20 * math.cos(-math.pi / 2 + i * 4 * math.pi / 5), 54 + 20 * math.sin(-math.pi / 2 + i * 4 * math.pi / 5)) for i in range(5)]), pen(5, CRAY["r"]))
    scrib(c, [(-56, 16), (-84, -4), (-92, -22)], "k", 6, 6); scrib(c, [(56, 14), (82, -8), (92, -24)], "k", 6, 7); scrib(c, [(-20, 94), (-22, 124), (-40, 126)], "k", 6, 4); scrib(c, [(18, 94), (20, 122), (38, 124)], "k", 6, 5)
def paper(c, x, y, ang=0, k=1.0, what=None, folds=0.0, bend=0.0, sq=1.0):
    """A sheet with a drawing (what = sheet_dad ...). folds 0-1 = it has been crumpled; sq < 1 = turned away from us."""
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(k * sq, k); j = 5 * folds
    p = skia.Path(); p.moveTo(-115 + j, -145); p.quadTo(0, -145 + bend + 2 * j, 115 - j, -145 + j); p.quadTo(115 + bend * .5 - j, 0, 115, 145 - j); p.quadTo(0, 145 + bend, -115 - j * .5, 145); p.quadTo(-115 + bend * .5 + j, 0, -115 + j, -145); p.close()
    c.save(); c.translate(5, 9); c.drawPath(p, soft((40, 20, 50), 80, 6)); c.restore(); pa = fill((255, 253, 246)); pa.setShader(lin((-115, -145), (115, 145), [rgb((255, 255, 252)), rgb((255, 252, 243)), rgb((232, 222, 226))], [0, .6, 1])); c.drawPath(p, pa); c.save(); c.clipPath(p, doAntiAlias=True)
    if what: what(c)
    if folds:
        for q in ([(-120, -50), (-20, -20), (40, -70), (120, -40)], [(-60, -150), (-20, -20), (-50, 60), (-10, 150)], [(40, -70), (60, 40), (120, 80)], [(-120, 70), (-50, 60), (60, 40), (80, 150)]):
            c.drawPath(poly(q, False), pen(5, (150, 134, 160), 120 * folds)); c.save(); c.translate(3, 3); c.drawPath(poly(q, False), pen(3, (255, 255, 255), 210 * folds)); c.restore()
        for q in ([(-120, -50), (-20, -20), (-60, -150), (-120, -150)], [(40, -70), (60, 40), (120, 80), (120, -40)], [(-50, 60), (60, 40), (80, 150), (-10, 150)]): c.drawPath(poly(q), fill((120, 100, 140), 30 * folds))
    c.restore(); c.drawPath(p, pen(5 / k)); c.restore()
def paper_ball(c, x, y, ang=0, k=1.0):
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(k, k); q = [(-44, -10), (-30, -40), (4, -46), (38, -28), (46, 6), (26, 40), (-10, 46), (-40, 24)]; shape(c, poly(q), (250, 246, 238), ol=5)
    c.drawPath(poly([(-30, -40), (-6, -8), (4, -46)], False), pen(3.4, (160, 146, 168))); c.drawPath(poly([(46, 6), (-6, -8), (-40, 24)], False), pen(3.4, (160, 146, 168))); c.drawPath(poly([(-6, -8), (4, 22), (26, 40)], False), pen(3.4, (160, 146, 168)))
    c.drawLine(12, -26, 28, -12, pen(7, CRAY["o"], 220)); c.drawLine(-22, 14, -8, 30, pen(7, CRAY["b"], 220)); c.restore()
def mug(c, x, y, col=(92, 142, 150)): c.drawPath(curve([(x + 24, y - 34), (x + 48, y - 26), (x + 24, y - 6)]), pen(14)); c.drawPath(curve([(x + 24, y - 34), (x + 48, y - 26), (x + 24, y - 6)]), pen(5, col)); shape(c, rrect(x - 28, y - 46, x + 28, y + 12, 9), col, ol=5); shape(c, oval(x, y - 45, 27, 7), (98, 62, 48), ol=4.5)
def frame(c, x, y, ang, k, what, col=WOOD):
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(k, k); c.drawRect(skia.Rect.MakeLTRB(-146, -170, 160, 196), soft((40, 20, 50), 100, 10)); shape(c, rrect(-150, -180, 150, 180, 8), col); c.drawRect(skia.Rect.MakeLTRB(-122, -152, 122, 152), fill((255, 253, 246))); c.save(); c.clipRect(skia.Rect.MakeLTRB(-122, -152, 122, 152)); what(c); c.restore()
    c.drawPath(poly([(-122, -40), (-122, -152), (-20, -152)]), fill((255, 255, 255), 70)); c.drawRect(skia.Rect.MakeLTRB(-122, -152, 122, 152), pen(5)); c.restore()
def crayon(c, x, y, ang, col, k=1.0): c.save(); c.translate(x, y); c.rotate(ang); c.scale(k, k); shape(c, poly([(-40, -10), (26, -10), (44, -3), (44, 3), (26, 10), (-40, 10)]), CRAY[col], ol=5); c.drawLine(-24, -10, -24, 10, pen(3.4)); c.drawLine(18, -10, 18, 10, pen(3.4)); c.restore()
def crayon_box(c, x, y, k=1.0, open_=1.0):
    c.save(); c.translate(x, y); c.scale(k, k); c.drawOval(skia.Rect.MakeLTRB(-96, -10, 104, 16), soft((44, 22, 50), 120, 7))
    if open_ > .05:
        for i, q in enumerate("royguk"): crayon(c, -58 + i * 23, -74 - 22 * open_ + (i * 7 % 3) * 6, -90, q, .9)
    shape(c, rrect(-84, -84, 84, 0, 8), (250, 206, 84)); c.drawRect(skia.Rect.MakeLTRB(-81, -56, 81, -22), fill((92, 160, 92))); 
    for i, q in enumerate("ruo"): c.drawCircle(-34 + i * 34, -39, 10, fill(CRAY[q])); c.drawCircle(-34 + i * 34, -39, 10, pen(3.4))
    if open_ <= .05: shape(c, rrect(-90, -104, 90, -76, 8), (240, 186, 60))
    c.restore()
def basket(c, x, y, front=False, k=1.0):
    """A paper basket: draw it once behind a falling thing and once with front=True."""
    c.save(); c.translate(x, y); c.scale(k, k)
    if not front: c.drawOval(skia.Rect.MakeLTRB(-96, -14, 104, 18), soft((44, 22, 50), 130, 9)); shape(c, oval(0, -176, 92, 22), (92, 74, 88))
    else:
        p = skia.Path(); p.moveTo(-92, -176); p.quadTo(0, -132, 92, -176); p.lineTo(70, -4); p.quadTo(0, 14, -70, -4); p.close(); shape(c, p, (150, 178, 176)); c.save(); c.clipPath(p, doAntiAlias=True)
        for i in range(-9, 10): c.drawLine(i * 26, -190, i * 26 + 60, 10, pen(3.4, (96, 122, 126), 190)); c.drawLine(i * 26, -190, i * 26 - 60, 10, pen(3.4, (96, 122, 126), 190))
        c.restore(); c.drawPath(p, pen(OL)); c.drawPath(curve([(-92, -176), (-48, -158), (0, -153), (48, -158), (92, -176)]), pen(17)); c.drawPath(curve([(-92, -176), (-48, -158), (0, -153), (48, -158), (92, -176)]), pen(7, (190, 212, 208)))
    c.restore()

# ---------- the living room ----------
def _lwall(c):
    p = skia.Paint(); p.setShader(lin((-200, 0), (1280, 900), [rgb((176, 210, 200)), rgb((150, 190, 184)), rgb((118, 160, 164))])); c.drawRect(skia.Rect.MakeLTRB(-500, -400, 1600, 1200), p)
    for x in range(-480, 1600, 88): c.drawRect(skia.Rect.MakeLTRB(x, -400, x + 40, 1130), fill((255, 255, 255), 20))
    c.drawRect(skia.Rect.MakeLTRB(-500, 1122, 1600, 1200), fill((244, 236, 220))); c.drawLine(-500, 1122, 1600, 1122, pen(5)); c.drawLine(-500, 1142, 1600, 1142, pen(3, (196, 184, 176))); c.drawLine(-500, 1196, 1600, 1196, pen(5))
    # bookcase, right
    shape(c, rrect(800, 470, 1240, 1196, 8), WOOD); r = random.Random(5)
    for y in (650, 830, 1010, 1180):
        c.drawRect(skia.Rect.MakeLTRB(822, y - 150, 1218, y), fill((112, 74, 58))); x = 828
        while x < 1190:
            w = r.randint(20, 36); h = r.randint(86, 134)
            if r.random() < .84: shape(c, rrect(x, y - h, x + w, y, 4), r.choice(((214, 92, 80), (240, 178, 74), (92, 142, 150), (246, 226, 196), (128, 100, 160), (112, 160, 110))), ol=4)
            x += w + 2
        c.drawRect(skia.Rect.MakeLTRB(818, y, 1222, y + 16), fill(lite(WOOD, .2))); c.drawLine(818, y, 1222, y, pen(4)); c.drawLine(818, y + 16, 1222, y + 16, pen(4))
def _lfloor(c):
    c.drawRect(skia.Rect.MakeLTRB(-700, 1190, 1800, 2500), fill((188, 134, 96))); p = skia.Paint(); p.setShader(lin((0, 1190), (0, 1800), [rgb((104, 66, 70), 150), rgb((188, 134, 96), 0)])); c.drawRect(skia.Rect.MakeLTRB(-700, 1190, 1800, 1800), p)
    for i, y in enumerate((1222, 1272, 1340, 1430, 1550, 1710, 1920)):
        c.drawLine(-700, y, 1800, y, pen(3.4, (146, 98, 72)))
        for j in range(-3, 6): x = 540 + (j * 300 + i * 131 % 300 - 260) * (1 + i * .10); c.drawLine(x, y, x + 6 * (x - 540) / 300, y + (50, 68, 90, 120, 160, 210, 300)[i], pen(3.4, (146, 98, 72)))
    c.drawOval(skia.Rect.MakeLTRB(-90, 1360, 1170, 1700), fill(INK)); c.drawOval(skia.Rect.MakeLTRB(-84, 1364, 1164, 1692), fill((226, 122, 98))); c.drawOval(skia.Rect.MakeLTRB(-20, 1386, 1100, 1668), pen(16, (250, 232, 204))); c.drawOval(skia.Rect.MakeLTRB(110, 1430, 970, 1624), fill((240, 158, 122))); c.drawOval(skia.Rect.MakeLTRB(110, 1430, 970, 1624), pen(5, (190, 92, 78)))
def _sofa(c):
    B = (70, 104, 132); c.drawOval(skia.Rect.MakeLTRB(40, 1330, 860, 1392), soft((44, 22, 50), 140, 13))
    for x in (96, 780): c.drawLine(x, 1330, x, 1372, pen(30)); c.drawLine(x, 1330, x, 1368, pen(17, WOOD2))
    shape(c, curve([(70, 1250), (74, 1000), (120, 950), (430, 936), (770, 950), (818, 1000), (822, 1250)], True), B, shade=.22)
    c.drawPath(curve([(440, 944), (436, 1060), (440, 1160)]), pen(5))
    for x in (260, 620): c.drawCircle(x, 1052, 8, fill(dark(B, .4))); [c.drawPath(curve([(x, 1052), (x + a * 26, 1052 + b * 20)]), pen(3.4, dark(B, .4))) for a, b in ((-1, -1), (1, -1), (-1, 1), (1, 1))]
    for x0, x1 in ((96, 446), (446, 796)): shape(c, rrect(x0, 1152, x1, 1236, 30), lite(B, .12))
    shape(c, rrect(84, 1222, 808, 1342, 18), B, shade=.3)
    for x0, x1 in ((22, 124), (768, 870)): shape(c, rrect(x0, 1080, x1, 1346, 46), lite(B, .06))
    c.save(); c.translate(204, 1106); c.rotate(-12); shape(c, rrect(-74, -66, 74, 62, 22), (246, 196, 80)); [c.drawLine(-50 + i * 25, -44, -50 + i * 25, 42, pen(5, (214, 120, 60))) for i in range(5)]; c.restore()
def lamp(c, x, y):
    c.drawOval(skia.Rect.MakeLTRB(x - 60, y - 10, x + 64, y + 14), soft((44, 22, 50), 120, 7)); c.drawLine(x, y - 6, x, y - 560, pen(17)); c.drawLine(x, y - 6, x, y - 560, pen(6, (214, 180, 96))); shape(c, oval(x, y - 6, 52, 13), (214, 180, 96)); c.drawCircle(x, y - 610, 190, soft((255, 226, 150), 96, 60)); shape(c, poly([(x - 62, y - 700), (x + 62, y - 700), (x + 104, y - 540), (x - 104, y - 540)]), (255, 232, 170), shade=.12)
def living(c, cam, t, actors, wall=None, warm=1.0, front=None, sofa=True, rainy=False):
    """wall(c): extra things on the wall (frames), drawn at the wall's depth."""
    layer(c, cam, .72, lambda c: (c.drawPicture(_cached(_lwall)), window(c, t, 150, 500, 600, 860, rainy) if not wall else wall(c)))
    layer(c, cam, .86, lambda c: c.drawPicture(_cached(_lfloor)))
    layer(c, cam, .92, lambda c: (lamp(c, -40, 1330), c.drawPicture(_cached(_sofa)) if sofa else None))
    layer(c, cam, 1.0, actors)
    if front: layer(c, cam, 1.3, front)
    grade(c, tint=(255, 248, 234), amb=mix((132, 124, 176), (182, 164, 180), warm), pool=(500, 800), glow=.13 * warm)

# ---------- the hallway ----------
def _hall(c):
    p = skia.Paint(); p.setShader(lin((-200, 0), (1280, 900), [rgb((250, 222, 164)), rgb((240, 202, 138)), rgb((212, 162, 116))])); c.drawRect(skia.Rect.MakeLTRB(-500, -400, 1700, 1200), p)
    c.drawRect(skia.Rect.MakeLTRB(-500, 880, 1700, 1200), fill((246, 238, 224))); c.drawLine(-500, 880, 1700, 880, pen(5)); c.drawLine(-500, 902, 1700, 902, pen(4, (190, 176, 166)))
    for x in range(-460, 1700, 172): c.drawPath(rrect(x, 934, x + 136, 1136, 5), pen(4, (196, 182, 172)))
    c.drawRect(skia.Rect.MakeLTRB(-500, 1160, 1700, 1200), fill((226, 212, 196))); c.drawLine(-500, 1160, 1700, 1160, pen(4)); c.drawLine(-500, 1198, 1700, 1198, pen(5))
    # the front door, left
    shape(c, rrect(-60, 420, 350, 1198, 6), (252, 244, 230)); shape(c, rrect(-26, 456, 316, 1198, 4), (88, 138, 118))
    shape(c, rrect(24, 510, 266, 740, 10), (186, 218, 232), shade=.1); c.drawLine(145, 510, 145, 740, pen(9)); c.drawLine(24, 625, 266, 625, pen(9)); c.drawPath(poly([(60, 736), (120, 514), (140, 514), (80, 736)]), fill((255, 255, 255), 90))
    c.drawPath(rrect(24, 800, 266, 850, 8), pen(6, dark((88, 138, 118), .4))); c.drawPath(rrect(24, 910, 266, 1140, 8), pen(6, dark((88, 138, 118), .4))); c.drawCircle(280, 850, 15, fill((240, 206, 120))); c.drawCircle(280, 850, 15, pen(5))
    # hooks with coats, right
    shape(c, rrect(560, 560, 1130, 604, 8), WOOD)
    for x, col, L in ((640, (86, 142, 150), 330), (800, (240, 178, 74), 220), (960, (104, 92, 140), 350), (1080, (214, 92, 80), 60)):
        c.drawLine(x, 580, x, 606, pen(13)); c.drawLine(x, 580, x, 606, pen(5, (214, 180, 96)))
        if L > 100: shape(c, curve([(x - 16, 606), (x + 16, 606), (x + 56, 650), (x + 62, 606 + L), (x, 618 + L), (x - 62, 606 + L), (x - 56, 650)], True), col); c.drawLine(x, 640, x + 2, 604 + L, pen(4)); c.drawPath(curve([(x - 38, 680), (x - 42, 606 + L * .7), (x - 36, 606 + L * .85)]), pen(4))
        else: c.drawPath(curve([(x, 600), (x - 14, 690), (x - 6, 780)]), pen(36)); c.drawPath(curve([(x, 600), (x - 14, 690), (x - 6, 780)]), pen(24, col)); [c.drawLine(x - 22, 650 + i * 40, x + 4, 654 + i * 40, pen(8, (250, 236, 210))) for i in range(3)]
def _hfloor(c):
    c.drawRect(skia.Rect.MakeLTRB(-700, 1190, 1800, 2500), fill((176, 104, 84)))
    ys = [1190, 1240, 1306, 1396, 1520, 1690, 1930, 2260]
    for a, b in zip(ys, ys[1:]):
        for j in range(-9, 11):
            if (j + ys.index(a)) % 2: f, g = (a - 700) / 490, (b - 700) / 490; c.drawPath(poly([(540 + j * 110 * f, a), (540 + (j + 1) * 110 * f, a), (540 + (j + 1) * 110 * g, b), (540 + j * 110 * g, b)]), fill((238, 214, 184)))
    p = skia.Paint(); p.setShader(lin((0, 1190), (0, 1700), [rgb((80, 44, 66), 130), rgb((80, 44, 66), 0)])); c.drawRect(skia.Rect.MakeLTRB(-700, 1190, 1800, 1700), p)
    shape(c, poly([(90, 1236), (450, 1236), (470, 1300), (40, 1300)]), (112, 118, 100)); [c.drawLine(96 + i * 36, 1244, 80 + i * 39, 1292, pen(3.4, (80, 84, 74))) for i in range(11)]
def bench(c, x=850, y=1330):
    c.drawOval(skia.Rect.MakeLTRB(x - 240, y - 14, x + 250, y + 22), soft((44, 22, 50), 120, 10))
    for q in (-200, 200): shape(c, rrect(x + q - 15, y - 150, x + q + 15, y, 4), WOOD2)
    shape(c, rrect(x - 230, y - 172, x + 230, y - 138, 8), WOOD); shape(c, rrect(x - 206, y - 62, x + 206, y - 42, 5), WOOD, ol=5)
    for i, col in enumerate(((214, 70, 60), (74, 62, 66), (150, 82, 70))): shoe(c, x - 130 + i * 120, y - 62, 1, col); shoe(c, x - 108 + i * 120, y - 60, 1, col)
def hallway(c, cam, t, actors, warm=.7, front=None, seat=True):
    layer(c, cam, .72, lambda c: c.drawPicture(_cached(_hall)))
    layer(c, cam, .86, lambda c: c.drawPicture(_cached(_hfloor)))
    if seat: layer(c, cam, .93, bench)
    layer(c, cam, 1.0, actors)
    if front: layer(c, cam, 1.3, front)
    grade(c, tint=(255, 246, 230), amb=mix((140, 118, 166), (188, 160, 170), warm), pool=(540, 800), glow=.12 * warm)

# ---------- Grandpa's watch ----------
def watch(c, x, y, ang=0, k=1.0, crack=0.0, plaster=0.0, spring=0.0, strap=1, t=0.0, dial=0):
    """A wrist watch, dial radius 60 at k 1. It always says twelve. crack 0-1, plaster 0-1 (a star plaster over the crack),
    spring 0-1 = the coil that jumped out. strap: 1 = lying open, 2 = round a wrist (ends run away behind the arm)."""
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(k, k); L, L2 = (150, 88, 58), (112, 62, 46)
    if strap == 1:
        for sd in (-1, 1): q = curve([(-28, sd * 50), (-26, sd * 104), (-20, sd * 168), (20, sd * 168), (26, sd * 104), (28, sd * 50)]); shape(c, q, L); [c.drawCircle(0, sd * h, 4.4, fill(INK)) for h in ((96, 116, 136) if sd > 0 else ())]
        shape(c, rrect(-28, -186, 28, -160, 6), (240, 206, 120), ol=5)
    elif strap == 2: shape(c, rrect(-30, -84, 30, 84, 12), L)
    if spring > .02:
        q = [(40 + (i * 7.5 + 16 * math.cos(i * 1.45)) * spring, -40 - (i * 9 + 15 * math.sin(i * 1.45)) * spring + 5 * math.sin(t * 24 + i * .4) * math.exp(-t * 2.2) * i * .22) for i in range(17)]; c.drawPath(curve(q), pen(11)); c.drawPath(curve(q), pen(4.6, (206, 214, 230)))
    shape(c, rrect(56, -10, 74, 10, 4), (240, 206, 120), ol=5); shape(c, oval(0, 0, 62, 62), (240, 206, 120)); shape(c, oval(0, 0, 49, 49), (255, 253, 244), ol=4.5, shade=.08)
    c.rotate(dial)
    for i in range(12): a = i * math.pi / 6; c.drawLine(43 * math.sin(a), -43 * math.cos(a), 38 * math.sin(a), -38 * math.cos(a), pen(3)) if i else None
    text(c, "12", 0, -26, 25)
    c.drawLine(0, 6, 0, -14, pen(9)); c.drawLine(0, 6, 0, -21, pen(4.4)); c.drawCircle(0, 0, 5.5, fill((214, 70, 60))); c.drawCircle(0, 0, 5.5, pen(2.6))
    c.drawPath(poly([(-40, -14), (-14, -42), (-2, -44), (-44, 2)]), fill((255, 255, 255), 110))
    if crack > .02:
        r = random.Random(4)
        for a, l in ((-58, 60), (6, 40), (62, 38), (128, 52), (178, 58), (232, 44)):
            pts = [(18, 12)]; q = math.radians(a)
            for j in range(1, 4): pts.append((18 + math.cos(q) * l * crack * j / 3 + r.uniform(-5, 5), 12 + math.sin(q) * l * crack * j / 3 + r.uniform(-5, 5)))
            c.save(); c.clipPath(oval(0, 0, 49, 49), doAntiAlias=True); c.drawPath(poly(pts, False), pen(3.6, (70, 84, 120))); c.translate(2, 2); c.drawPath(poly(pts, False), pen(1.8, (255, 255, 255), 200)); c.restore()
    if plaster > .02: plaster_strip(c, 14, 24, -20, plaster)
    c.restore()
def plaster_strip(c, x, y, ang=0, k=1.0):
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(k, k); shape(c, rrect(-46, -15, 46, 15, 14), (246, 186, 150), ol=4.5); shape(c, rrect(-17, -15, 17, 15, 2), (255, 226, 200), ol=3)
    c.drawPath(poly([((11 if i % 2 == 0 else 5) * math.cos(-math.pi / 2 + i * math.pi / 5), (11 if i % 2 == 0 else 5) * math.sin(-math.pi / 2 + i * math.pi / 5)) for i in range(10)]), fill((224, 82, 62)))
    for sx in (-34, -27, 27, 34): [c.drawCircle(sx, sy, 1.9, fill((190, 120, 96))) for sy in (-6, 0, 6)]
    c.restore()
def pocket(c, a, b, k=1.0, col=(72, 104, 168), t=0.0, tug=0.0):
    """Finn's trouser pocket pulled long by what is in it. a = where it is sewn on, b = where the weight hangs (or lies)."""
    dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1; u = (dx / L, dy / L); n = (-u[1], u[0]); at = lambda f, w: (a[0] + dx * f + n[0] * w, a[1] + dy * f + n[1] * w); w0, w1, w2 = 27, max(11, 23 - L * .035), 40 * k
    q = curve([at(-.02, w0), at(.35, w1), at(max(.4, 1 - 52 * k / L), w1 + 5), at(1, w2), at(1 + 34 * k / L, w2 * .55), at(1 + 34 * k / L, -w2 * .55), at(1, -w2), at(max(.4, 1 - 52 * k / L), -w1 - 5), at(.35, -w1), at(-.02, -w0)], True)
    shape(c, q, lite(col, .08)); c.save(); c.translate(b[0], b[1]); c.scale(k, k); c.drawPath(oval(-2, 0, 25, 25), pen(3.6, dark(col, .5))); c.drawPath(curve([(-16, -10), (-8, -18), (4, -20)]), pen(4.4, lite(col, .5))); c.restore()
    for o in (-.45, .1, .5): c.drawPath(curve([at(.06, w0 * o), at(.4, w1 * o * .8), at(max(.42, 1 - 62 * k / L), w1 * o)]), pen(3, dark(col, .5), 170))
    c.drawLine(*at(-.02, w0 + 3), *at(-.02, -w0 - 3), pen(11)); c.drawLine(*at(-.02, w0), *at(-.02, -w0), pen(4.6, lite(col, .4)))

# ---------- Grandpa's workshop ----------
def birdhouse(c, x, y, k, col, roof=(214, 92, 80)):
    c.save(); c.translate(x, y); c.scale(k, k); shape(c, poly([(-48, 0), (-48, -92), (0, -136), (48, -92), (48, 0)]), col); c.drawPath(poly([(-64, -86), (0, -146), (64, -86)], False), pen(25)); c.drawPath(poly([(-64, -86), (0, -146), (64, -86)], False), pen(13, roof))
    c.drawCircle(0, -66, 17, fill(INK)); c.drawLine(0, -34, 0, -22, pen(12)); c.drawLine(0, -34, 0, -22, pen(5, WOOD)); c.restore()
def _shop(c):
    p = skia.Paint(); p.setShader(lin((-200, 0), (1280, 900), [rgb((222, 176, 124)), rgb((204, 154, 106)), rgb((172, 120, 88))])); c.drawRect(skia.Rect.MakeLTRB(-500, -400, 1700, 1200), p); r = random.Random(7)
    for x in range(-480, 1700, 108):
        c.drawLine(x, -400, x, 1200, pen(4.4, (142, 96, 70)))
        for _ in range(3): y = r.randint(-200, 1100); c.drawPath(curve([(x + 34, y), (x + 40, y + 60), (x + 36, y + 130)]), pen(3, (170, 118, 84)))
    # pegboard with tools, right
    shape(c, rrect(560, 500, 1130, 850, 8), (240, 222, 188))
    for i in range(18): [c.drawCircle(582 + i * 32, 522 + j * 32, 3, fill((190, 164, 130))) for j in range(11)]
    H_ = (214, 92, 80); M_ = (196, 204, 220)
    c.drawLine(630, 560, 630, 740, pen(23)); c.drawLine(630, 580, 630, 740, pen(11, WOOD)); shape(c, rrect(588, 540, 676, 584, 8), M_)                                      # hammer
    shape(c, poly([(724, 560), (744, 560), (800, 780), (724, 780)]), M_); shape(c, rrect(712, 520, 764, 572, 12), (240, 178, 74)); [c.drawLine(726 + i * 9, 780, 731 + i * 9, 790, pen(4)) for i in range(8)]   # saw
    for x, col, h in ((848, H_, 110), (900, (92, 142, 150), 84), (950, (240, 178, 74), 120)): c.drawLine(x, 620, x, 620 + h, pen(13)); c.drawLine(x, 620, x, 620 + h, pen(5, M_)); shape(c, rrect(x - 15, 552, x + 15, 628, 11), col, ol=5)   # screwdrivers
    c.drawCircle(1040, 600, 34, pen(24)); c.drawCircle(1040, 600, 34, pen(12, M_)); c.drawLine(1040, 640, 1040, 770, pen(24)); c.drawLine(1040, 640, 1040, 770, pen(12, M_))      # spanner
    # shelf with bird houses, left of the board
    shape(c, rrect(-60, 452, 480, 476, 5), WOOD2); birdhouse(c, 30, 452, .82, (92, 142, 150)); birdhouse(c, 400, 452, .9, (246, 214, 150), (92, 142, 150))
def _shopfloor(c):
    c.drawRect(skia.Rect.MakeLTRB(-700, 1190, 1800, 2500), fill((158, 120, 104))); p = skia.Paint(); p.setShader(lin((0, 1190), (0, 1700), [rgb((70, 44, 62), 170), rgb((70, 44, 62), 0)])); c.drawRect(skia.Rect.MakeLTRB(-700, 1190, 1800, 1700), p)
    for i in range(-14, 24): x = (i - 4) * 96; c.drawLine(540 + x, 1190, 540 + x * 2.5, 2400, pen(4, (118, 84, 78)))
    c.drawLine(-700, 1190, 1800, 1190, pen(5))
    for x, y, a in ((180, 1600, 20), (260, 1650, 80), (820, 1610, -30), (900, 1680, 50), (560, 1720, 10), (700, 1450, 70), (120, 1450, 130)):
        c.save(); c.translate(x, y); c.rotate(a); c.drawPath(curve([(-16, 0), (-6, -11), (6, -4), (0, 6), (-7, 1)]), pen(9)); c.drawPath(curve([(-16, 0), (-6, -11), (6, -4), (0, 6), (-7, 1)]), pen(4, (244, 208, 150))); c.restore()      # wood shavings
def _bench2(c):
    c.drawOval(skia.Rect.MakeLTRB(330, 1330, 1160, 1392), soft((44, 22, 50), 150, 13))
    for x in (380, 1050): shape(c, rrect(x, 1040, x + 52, 1366, 4), WOOD2)
    shape(c, rrect(400, 1210, 1080, 1246, 4), WOOD2); shape(c, rrect(330, 990, 1170, 1056, 8), (206, 150, 100)); [c.drawLine(350 + i * 170, 1016 + (i % 2) * 14, 450 + i * 170, 1018 + (i % 2) * 14, pen(3.4, (156, 104, 72))) for i in range(5)]
    birdhouse(c, 940, 990, 1.05, (250, 236, 208), (240, 178, 74)); shape(c, rrect(1040, 930, 1110, 990, 6), (92, 142, 150), ol=5); [c.drawLine(1056 + i * 13, 930, 1050 + i * 17, 880, pen(9)) for i in range(4)]; [c.drawLine(1056 + i * 13, 930, 1050 + i * 17, 882, pen(3.6, q)) for i, q in enumerate(((250, 206, 84), (214, 92, 80), (92, 160, 92), (128, 100, 160)))]
    for x, w in ((520, 70), (606, 46)): shape(c, rrect(x, 966, x + w, 990, 3), (236, 190, 130), ol=5)
def night_window(c, x0, y0, x1, y1):
    r = rrect(x0, y0, x1, y1, 10); p = skia.Paint(); p.setShader(lin((0, y0), (0, y1), [rgb((24, 30, 72)), rgb((62, 66, 122))])); c.drawPath(r, p); c.save(); c.clipPath(r, doAntiAlias=True)
    c.drawCircle((x0 + x1) / 2 + 66, y0 + 96, 74, soft((255, 240, 190), 120, 22)); c.drawCircle((x0 + x1) / 2 + 66, y0 + 96, 47, fill((255, 246, 206))); c.drawCircle((x0 + x1) / 2 + 86, y0 + 84, 42, fill((34, 40, 86)))
    for i in range(13):
        if math.hypot(x0 + (i * 83 % int(x1 - x0)) - (x0 + x1) / 2 - 70, y0 + 20 + (i * 61 % 220) - y0 - 92) > 66: c.drawCircle(x0 + (i * 83 % int(x1 - x0)), y0 + 20 + (i * 61 % 220), 3 + i % 3, fill((255, 250, 226)))
    c.drawPath(curve([(x0 - 20, y1 - 40), (x0 + 90, y1 - 90), (x1 - 90, y1 - 50), (x1 + 20, y1 - 80), (x1 + 20, y1 + 20), (x0 - 20, y1 + 20)], True), fill((30, 34, 66))); c.restore()
    m = (x0 + x1) / 2; c.drawPath(r, pen(24)); c.drawPath(r, pen(13, CREAM)); c.drawLine(m, y0, m, y1, pen(18)); c.drawLine(m, y0, m, y1, pen(8, CREAM)); shape(c, rrect(x0 - 26, y1 + 4, x1 + 26, y1 + 28, 6), CREAM)
def workshop(c, cam, t, actors, night=False, front=None, bench_=True, warm=1.0):
    layer(c, cam, .72, lambda c: (c.drawPicture(_cached(_shop)), night_window(c, 60, 540, 440, 860) if night else window(c, t, 60, 540, 440, 860, False)))
    layer(c, cam, .86, lambda c: c.drawPicture(_cached(_shopfloor)))
    if bench_: layer(c, cam, .93, lambda c: c.drawPicture(_cached(_bench2)))
    layer(c, cam, 1.0, actors)
    if front: layer(c, cam, 1.3, front)
    if night: grade(c, tint=(255, 236, 200), amb=(92, 92, 158), pool=(560, 900), rad_=960, glow=.16, vig=.55)
    else: grade(c, tint=(255, 246, 228), amb=mix((140, 118, 166), (190, 162, 168), warm), pool=(500, 800), glow=.14 * warm)
def floor_watch(c, x, y, ang=0, k=1.0, sq=.62, **kw): c.save(); c.translate(x, y); c.scale(1, sq); c.drawCircle(4, 10, 74 * k, soft((30, 14, 40), 120, 9)); watch(c, 0, 0, ang, k, **kw); c.restore()
def torch(c, x, y, ang, k=1.0, L=330):
    """A torch with its beam; the light starts at x, y and goes along ang."""
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(k, k); p = skia.Paint(AntiAlias=True); p.setShader(lin((0, 0), (L, 0), [rgb((255, 240, 160), 190), rgb((255, 240, 160), 0)])); c.drawPath(poly([(6, -20), (L, -120), (L, 120), (6, 20)]), p)
    shape(c, rrect(-84, -15, -20, 15, 6), (92, 142, 150), ol=5); shape(c, poly([(-24, -14), (4, -26), (4, 26), (-24, 14)]), (240, 178, 74), ol=5); c.restore()
def cake_plate(c, x, y, k=1.0, t=0.0):
    """What is left of a cake: crumbs, a smear of cream, one candle lying down."""
    c.save(); c.translate(x, y); c.scale(k, k); shape(c, oval(0, 0, 104, 30), (250, 250, 252)); c.drawPath(oval(0, -4, 74, 18), pen(3.4, (190, 196, 214))); shape(c, curve([(-50, -8), (-26, -17), (6, -12), (-8, 0), (-36, 1)], True), (255, 214, 220), ol=4)
    for x_, y_, r_ in ((22, -8, 7), (40, -2, 5), (4, 4, 5), (-20, 8, 4), (34, 8, 6)): c.drawCircle(x_, y_, r_ + 2.4, fill(INK)); c.drawCircle(x_, y_, r_, fill((176, 118, 74)))
    c.drawLine(14, -16, 58, -20, pen(13)); c.drawLine(14, -16, 58, -20, pen(6, (92, 142, 150))); c.restore()
def cream(c, h, who, tilt=0):
    """Cake on somebody's face: h = the dict draw() returns. A blob on the cheek and crumbs round the mouth."""
    p, r = h["pose"], h["r"] / 100; c.save(); c.translate(*h["head"]); c.translate(0, r * 80); c.rotate(p["tilt"] + (p["lean"] - (9 * clamp(p["turn"] * 2.5, -1, 1) if who == "grandpa" else 0)) * .35); c.translate(0, -r * 80); c.scale(r, r); f = p["turn"] * 38; s = 1 if p["turn"] >= 0 else -1
    shape(c, curve([(f + s * 38, 46), (f + s * 58, 36), (f + s * 70, 50), (f + s * 60, 66), (f + s * 42, 62)], True), (255, 214, 220), ol=4.2)
    for x_, y_ in ((-36, 58), (-26, 72), (-46, 46), (24, 82)): c.drawCircle(f + s * x_, y_, 5.4, fill(INK)); c.drawCircle(f + s * x_, y_, 3.4, fill((196, 134, 84)))
    c.restore()

# ---------- homework, the list, and what a dog does with them ----------
def star(c, x, y, r, col=(250, 196, 50), ol=4.5): shape(c, poly([(x + (r if i % 2 == 0 else r * .46) * math.sin(i * math.pi / 5), y - (r if i % 2 == 0 else r * .46) * math.cos(i * math.pi / 5)) for i in range(10)]), col, ol=ol)
def _sums(c, a):
    for i, (q, r, col) in enumerate((("2+3=", "5", (62, 104, 186)), ("4+4=", "8", (206, 74, 66)), ("6-1=", "5", (66, 140, 88)))):
        y = -76 + i * 62; c.drawLine(-100, y + 12, 100, y + 12, pen(2.6, (176, 196, 222))); text(c, q, -88, y, 58, (70, 62, 84), False)
        if a: text(c, r, 50, y, 58, col, False)
def sheet_home(c): _sums(c, True); text(c, "Finn", -92, 122, 54, (120, 84, 176), False); star(c, 72, 104, 32)      # done, with his name and a star: the last bit to be eaten
def sheet_blank(c): _sums(c, False); c.drawLine(-92, 122, 20, 122, pen(3.4, (150, 140, 160)))                      # nobody has done anything yet
def sheet_list(c):
    text(c, "DAD", 0, -78, 74, (226, 104, 34))
    for i, q in enumerate(("bins", "lamp", "sink")): y = -20 + i * 62; c.drawRect(skia.Rect.MakeLTRB(-90, y - 34, -54, y + 2), pen(5.5)); text(c, q, -34, y, 52, (70, 62, 84), False)
def mouth_sheet(c, t, what, gone=0.0, k=.62, swing=0.0):
    """A sheet hanging out of a mouth (origin = the lips): gathered at the teeth, full width below. gone 0-1 slides it in."""
    c.save(); c.rotate(swing + 2.5 * math.sin(t * 8.5)); c.scale(k, k); y0 = -30 - 290 * gone; w = 115
    p = poly([(-w, y0), (w, y0), (w, y0 + 232), (w - 16, y0 + 244), (w - 4, y0 + 262), (w - 8, y0 + 290), (-w, y0 + 290)]); g = 74 - 66 * gone; f = poly([(-22, -24), (22, -24), (w + 2, g), (w + 2, 420), (-w - 2, 420), (-w - 2, g)]); q = skia.Op(p, f, skia.kIntersect_PathOp)
    if y0 + 290 > -10:
        c.save(); c.translate(5, 9); c.drawPath(q, soft((40, 20, 50), 80, 6)); c.restore(); pa = fill((255, 253, 246)); pa.setShader(lin((-w, 0), (w, 280), [rgb((255, 255, 252)), rgb((255, 252, 243)), rgb((232, 222, 226))], [0, .6, 1])); c.drawPath(q, pa)
        c.save(); c.clipPath(q, doAntiAlias=True); c.save(); c.translate(0, y0 + 145); what(c); c.restore()
        for a in (-58, -30, 0, 30, 58): c.drawLine(a * .24, -24, a, g - 12, pen(3.6, (160, 144, 168), 190))
        c.restore(); c.drawPath(q, pen(5 / k))
    c.restore()
def scrap(c, x, y, ang=0, k=1.0, what=sheet_home):
    """What came back: the bottom strip with the name and the star, a row of tooth marks along the top."""
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(k, k); c.translate(0, -106)
    p = poly([(-115, 82), (-98, 62), (-80, 78), (-60, 58), (-42, 76), (-20, 56), (0, 74), (22, 54), (42, 72), (62, 52), (84, 70), (100, 54), (115, 72), (115, 145), (-115, 145)]); c.save(); c.translate(5, 9); c.drawPath(p, soft((40, 20, 50), 90, 6)); c.restore()
    c.drawPath(p, fill((255, 252, 240))); c.save(); c.clipPath(p, doAntiAlias=True); what(c); c.restore(); c.drawPath(p, pen(5 / k ** .5)); c.restore()
def paper_hat(c, h, what=sheet_blank):
    """The homework folded into a hat; h = the dict draw() returns."""
    p, r = h["pose"], h["r"] / 100; c.save(); c.translate(*h["head"]); c.translate(0, r * 80); c.rotate(p["tilt"] + p["lean"] * .35 - 4); c.translate(p["turn"] * 16, -r * 80); c.scale(r, r)
    q = poly([(-132, -58), (-4, -196), (132, -62), (120, -44), (-122, -40)]); shape(c, q, (255, 253, 246), shade=.14); c.save(); c.clipPath(q, doAntiAlias=True); c.save(); c.translate(6, -76); c.scale(.8, .8); text(c, "2+3=", 0, 8, 62, (70, 62, 84)); c.restore(); c.restore()
    c.drawPath(poly([(-126, -62), (0, -78), (126, -66)], False), pen(4, (170, 154, 176))); c.restore()
def memory(c, day):
    """A look back: a cream photo edge round the whole picture and the day on a leaf of the calendar. Draw it last, on the screen itself."""
    o = skia.Path(); o.addRect(skia.Rect.MakeWH(W, H)); q = skia.Op(o, rrect(30, 30, W - 30, H - 30, 60), skia.kDifference_PathOp); c.drawPaint(fill((255, 214, 150), 34)); c.drawPath(q, fill((255, 246, 228))); c.drawPath(rrect(30, 30, W - 30, H - 30, 60), pen(7))
    c.save(); c.translate(872, 580); c.rotate(5); c.drawPath(rrect(-104, -84, 112, 96, 16), soft((30, 14, 40), 120, 9)); shape(c, rrect(-104, -90, 104, 86, 16), (255, 253, 246)); c.save(); c.clipPath(rrect(-104, -90, 104, 86, 16), doAntiAlias=True); c.drawRect(skia.Rect.MakeLTRB(-104, -90, 104, -44), fill((214, 70, 60))); c.restore(); c.drawLine(-104, -44, 104, -44, pen(5)); c.drawPath(rrect(-104, -90, 104, 86, 16), pen(OL)); text(c, day, 0, 48, 86)
    for q in (-52, 52): c.drawLine(q, -104, q, -74, pen(12))
    c.restore()

# ---------- the football pitch, the ball, the phone ----------
def _sky(sun):
    def f(c):
        p = skia.Paint(); p.setShader(lin((0, 0), (0, 1080), [rgb((112, 186, 230)), rgb((224, 240, 236))] if sun else [rgb((158, 190, 220)), rgb((236, 234, 222))])); c.drawRect(skia.Rect.MakeLTRB(-700, -600, 1800, 1200), p)
        if sun: c.drawCircle(150, 520, 150, soft((255, 240, 170), 150, 50)); c.drawCircle(150, 520, 62, fill((255, 232, 130)))
        for x, y, k in ((420, 560, 1.0), (880, 480, 1.25), (-120, 700, .9), (1230, 660, 1.0)):
            for dx, dy, q in ((-70, 8, 44), (-20, -16, 58), (44, -4, 50), (92, 14, 34)): c.drawCircle(x + dx * k, y + dy * k, q * k, fill((255, 255, 255) if sun else (214, 220, 230), 235))
            c.drawRect(skia.Rect.MakeLTRB(x - 108 * k, y + 14 * k, x + 122 * k, y + 50 * k), fill((255, 255, 255) if sun else (214, 220, 230), 235))
        for x, w, h, col in ((-330, 230, 190, (232, 178, 140)), (60, 210, 170, (214, 142, 122)), (880, 240, 190, (236, 196, 146)), (1190, 230, 170, (206, 150, 140))):
            shape(c, rrect(x, 1070 - h, x + w, 1090, 4), col, ol=5); q = poly([(x - 18, 1072 - h), (x + w / 2, 978 - h), (x + w + 18, 1072 - h)]); c.drawPath(q, fill((168, 88, 82))); c.drawPath(q, pen(5))
            for i in (0, 1): shape(c, rrect(x + 34 + i * (w - 122), 1112 - h, x + 88 + i * (w - 122), 1170 - h, 5), (196, 222, 232), ol=4.5)
        G = (98, 160, 96) if sun else (96, 150, 100)
        for x, k in ((-420, 1.1), (-60, .95), (330, 1.15), (520, .85), (760, 1.1), (1110, 1.0), (1460, 1.1)):
            c.drawLine(x, 1090, x, 960, pen(34)); c.drawLine(x, 1090, x, 960, pen(22, WOOD2))
            shape(c, curve([(x + 104 * k * math.cos(a * math.pi / 5) * (1 + .09 * (a % 2)), 902 + 112 * k * math.sin(a * math.pi / 5) * (1 + .09 * (a % 2))) for a in range(10)], True), G, shade=.3)
        shape(c, rrect(-700, 1038, 1800, 1110, 20), dark(G, .16), ol=5)
    return f
def _sky1(c): _sky(True)(c)
def _sky2(c): _sky(False)(c)
def _grass(sun):
    def f(c):
        A, B = ((132, 194, 98), (116, 178, 86)) if sun else ((126, 180, 100), (110, 164, 88))
        c.drawRect(skia.Rect.MakeLTRB(-900, 1096, 2000, 2700), fill(A)); ys = [1096, 1140, 1200, 1284, 1400, 1560, 1780, 2080, 2500]
        for i in range(0, 8, 2): c.drawRect(skia.Rect.MakeLTRB(-900, ys[i], 2000, ys[i + 1]), fill(B))
        c.drawLine(-900, 1096, 2000, 1096, pen(5)); r = random.Random(11)
        c.drawLine(-900, 1306, 2000, 1306, pen(11, (250, 252, 244)))                                                          # the goal line
        for i in range(150):
            y = 1120 + 1300 * r.random() ** 1.5; x = r.uniform(-500, 1600); k = .4 + (y - 1100) / 700
            for a in (-7, 0, 7): c.drawLine(x + a * .5 * k, y, x + a * k, y - 15 * k, pen(3.4 * k ** .5, dark(B, .26)))
        for i in range(34):
            y = 1330 + 1000 * r.random(); x = r.uniform(-400, 1500); k = .4 + (y - 1100) / 700; [c.drawCircle(x + 6 * k * math.cos(q * 1.257), y + 6 * k * math.sin(q * 1.257), 4.2 * k, fill((255, 255, 250))) for q in range(5)]; c.drawCircle(x, y, 3.6 * k, fill((250, 200, 60)))
        if not sun:
            for x, y, w in ((300, 1580, 210), (760, 1660, 170), (120, 1760, 190)): c.drawPath(curve([(x - w, y), (x - w * .5, y - 26), (x + w * .3, y - 20), (x + w, y + 4), (x + w * .4, y + 28), (x - w * .6, y + 24)], True), fill((134, 104, 78))); c.drawOval(skia.Rect.MakeLTRB(x - w * .5, y - 9, x + w * .4, y + 9), fill((166, 142, 120)))
    return f
def _grass1(c): _grass(True)(c)
def _grass2(c): _grass(False)(c)
def far_kid(c, x, y, k, shirt, t, run=0.0, face=1, hair=HAIR, seed=0):
    """A small child far away on the pitch; run 0-1 = running."""
    c.save(); c.translate(x, y); c.scale(k * face, k); u = t * 11 + seed; s, o = math.sin(u) * run, math.cos(u) * run; b = -10 * abs(o)
    c.drawOval(skia.Rect.MakeLTRB(-60, -10, 70, 14), soft((30, 40, 30), 110, 8))
    for q in (s, -s): p = curve([(0, -88 + b), (20 * q + 12 * run, -46 + b * .5), (52 * q, -8 - 16 * max(0, -q) * run)]); c.drawPath(p, pen(20)); c.drawPath(p, pen(9, (72, 78, 110))); c.drawLine(52 * q - 4, -7 - 16 * max(0, -q) * run, 52 * q + 18, -7 - 16 * max(0, -q) * run, pen(17))
    for q in (s, -s): c.drawPath(curve([(4, -164 + b), (-34 * q - 8, -130 + b), (-46 * q + 22, -112 + b)]), pen(11))
    shape(c, curve([(-26, -178 + b), (26, -178 + b), (38, -90 + b), (0, -82 + b), (-38, -90 + b)], True), shirt); shape(c, oval(6, -222 + b, 52, 52), SKIN)
    shape(c, curve([(-48, -216 + b), (-46, -262 + b), (4, -286 + b), (54, -258 + b), (56, -236 + b), (16, -248 + b), (-22, -240 + b), (-30, -206 + b)], True), hair, ol=5)
    for ex in (14, 36): c.drawOval(skia.Rect.MakeLTRB(ex - 5, -228 + b, ex + 5, -210 + b), fill(INK))
    c.restore()
def keeper(c, x, y, k, t, look=0.0, shirt=(222, 92, 84)):
    """The goalkeeper: sits in the grass and looks at a daisy. look 0-1 = lifts his head at last."""
    c.save(); c.translate(x, y); c.scale(k, k); c.drawOval(skia.Rect.MakeLTRB(-80, -14, 100, 16), soft((30, 40, 30), 120, 9))
    for sx in (0, 26): p = curve([(4 + sx * .3, -26), (50 + sx, -56), (76 + sx, -10)]); c.drawPath(p, pen(26)); c.drawPath(p, pen(14, (72, 78, 110))); c.drawLine(74 + sx, -9, 96 + sx, -9, pen(20))
    shape(c, curve([(-26, -120), (28, -118), (42, -24), (0, -8), (-42, -22)], True), shirt); hy, hx, a = -162 - 10 * look, 14 - 8 * look, 18 - 22 * look
    c.save(); c.translate(hx, hy); c.rotate(a); shape(c, oval(0, 0, 54, 54), SKIN); shape(c, curve([(-55, 8), (-54, -34), (-6, -66), (46, -44), (54, -18), (14, -30), (-24, -22), (-34, 14)], True), (150, 96, 58), ol=5)
    for ex in (10, 34): c.drawOval(skia.Rect.MakeLTRB(ex - 5.5, -8 - 3 * look, ex + 5.5, 11 + 3 * look), fill(INK))
    c.drawPath(curve([(12, 24), (24, 30 - 4 * look), (36, 22)]), pen(5)); c.restore()
    p = curve([(8, -100), (40, -74), (74, -92)]); c.drawPath(p, pen(12)); c.drawLine(76, -92, 82, -124, pen(5, (70, 130, 70))); [c.drawCircle(82 + 9 * math.cos(q * 1.257 + .3), -130 + 9 * math.sin(q * 1.257 + .3), 7.4, fill(INK)) for q in range(5)]; [c.drawCircle(82 + 9 * math.cos(q * 1.257 + .3), -130 + 9 * math.sin(q * 1.257 + .3), 5.4, fill((255, 255, 250))) for q in range(5)]; c.drawCircle(82, -130, 5, fill((250, 200, 60))); c.drawCircle(78, -92, 11, fill(INK)); c.drawCircle(78, -92, 7, fill(SKIN)); c.restore()
GOAL = (500, 906, 1040, 1300)          # left, top, right, ground
def goal(c, hit=None, u=0.0):
    """Seen from the front. hit = where something flew into the net, u = seconds since then: the net bulges and swings back."""
    x0, y0, x1, y1 = GOAL; a = 0 if hit is None or u < 0 else 58 * math.exp(-u * 3.4) * abs(math.cos(u * 9)) + 10 * clamp(u * 9)
    def at(x, y):
        x, y = x + (770 - x) * .10 * clamp((y - y0) / 300), y - 10 * math.sin(math.pi * (x - x0) / (x1 - x0)) * clamp((y1 - y) / 380)
        if a: dx, dy = hit[0] - x, hit[1] - y; g = math.exp(-(dx * dx + dy * dy) / 15000); d = math.hypot(dx, dy) or 1; x += dx / d * min(d, a * g); y += dy / d * min(d, a * g) - .25 * a * g
        return x, y
    c.drawRect(skia.Rect.MakeLTRB(x0, y0, x1, y1), fill((60, 90, 80), 34))
    for w, col, al in ((5.4, (74, 96, 104), 120), (2.6, (255, 255, 255), 245)):
        for i in range(13): x = x0 + i * (x1 - x0) / 12; c.drawPath(curve([at(x, y0 + j * (y1 - y0 - 8) / 9) for j in range(10)]), pen(w, col, al))
        for j in range(9): y = y0 + (j + .5) * (y1 - y0) / 9; c.drawPath(curve([at(x0 + i * (x1 - x0) / 12, y) for i in range(13)]), pen(w, col, al))
    f = poly([(x0, y1), (x0, y0), (x1, y0), (x1, y1)], False); c.drawOval(skia.Rect.MakeLTRB(x0 - 30, y1 - 9, x0 + 40, y1 + 11), soft((30, 40, 30), 120, 5)); c.drawOval(skia.Rect.MakeLTRB(x1 - 30, y1 - 9, x1 + 40, y1 + 11), soft((30, 40, 30), 120, 5))
    c.drawPath(f, pen(29)); c.drawPath(f, pen(17, (252, 252, 250))); c.drawLine(x0 + 4, y0 + 5, x1 - 4, y0 + 5, pen(4, (200, 206, 220)))
def football(c, x, y, ang=0, k=1.0, shadow=None):
    """shadow = the height of the ground under it."""
    if shadow is not None: h = clamp(1 - (shadow - y - 34 * k) / 330); c.drawOval(skia.Rect.MakeLTRB(x - 40 * k * (.6 + .4 * h), shadow - 9 * k, x + 46 * k * (.6 + .4 * h), shadow + 10 * k), soft((26, 40, 30), 150 * h, 5))
    c.save(); c.translate(x, y); c.scale(k, k); b = oval(0, 0, 36, 36); shape(c, b, (252, 252, 252), ol=0, shade=.2); c.save(); c.clipPath(b, doAntiAlias=True); c.rotate(ang)
    pent = lambda q, r, a0: poly([(q[0] + r * math.cos(a0 + i * 1.2566), q[1] + r * math.sin(a0 + i * 1.2566)) for i in range(5)])
    c.drawPath(pent((0, 0), 13.5, -1.571), fill(INK))
    for i in range(5): a = -1.571 + i * 1.2566; c.drawLine(13 * math.cos(a), 13 * math.sin(a), 27 * math.cos(a), 27 * math.sin(a), pen(3.4)); c.drawPath(pent((35 * math.cos(a), 35 * math.sin(a)), 12, a + math.pi), fill(INK))
    c.restore(); c.drawPath(b, pen(5.6 / max(.6, k) ** .5)); c.restore()
def pitch_layers(c, cam, t, actors, sun=True, kids=True):
    """The place without its light (also what the phone filmed: see film() in s3e5)."""
    layer(c, cam, .55, lambda c: c.drawPicture(_cached(_sky1 if sun else _sky2)))
    def ground(c):
        c.drawPicture(_cached(_grass1 if sun else _grass2))
        if kids:
            for x, v, col, h, s in ((90, 26, (222, 92, 84), (150, 96, 58), 0), (330, -20, (250, 200, 52), (60, 44, 46), 2)): far_kid(c, x + v * math.sin(t * .8 + s) * 2, 1188 + 8 * s, .42, col, t, 1, 1 if v * math.cos(t * .8 + s) > 0 else -1, h, s)
    layer(c, cam, .86, ground); layer(c, cam, 1.0, actors)
def pitch(c, cam, t, actors, sun=True, kids=True, front=None):
    pitch_layers(c, cam, t, actors, sun, kids)
    if front: layer(c, cam, 1.3, front)
    if sun: grade(c, tint=(255, 251, 234), amb=(196, 184, 190), pool=(480, 760), rad_=1250, glow=.13, vig=.34)
    else: grade(c, tint=(252, 249, 242), amb=(178, 176, 198), pool=(520, 800), rad_=1250, glow=.06, vig=.34)
CASE = (70, 92, 148)
def phone(c, x, y, ang=0, k=1.0, screen=None, sq=1.0, glow=0.0):
    """Upright, 96 x 176 at k 1. screen(c) draws the picture on a canvas of 1080 x 1920; without it we see the back: the lens and
    Finn's star. sq < 1 = turned away from us; glow = its light in a dark room."""
    c.save(); c.translate(x, y); c.rotate(ang); 
    if glow: c.drawCircle(0, 0, 100 * k, soft((190, 220, 255), 150 * glow, 34 * k))
    c.scale(k * sq, k); o = OL / max(1, k) ** .8 if k > 1.5 else OL; b = rrect(-48, -88, 48, 88, 14); shape(c, b, CASE, ol=o)
    if screen:
        s = rrect(-42, -75, 42, 75, 6); c.save(); c.clipPath(s, doAntiAlias=True); c.translate(-42, -75); c.scale(84 / 1080, 150 / 1920); screen(c); c.restore(); c.drawPath(poly([(-42, -20), (-42, -75), (4, -75)]), fill((255, 255, 255), 30)); c.drawPath(s, pen(o * .6)); c.drawCircle(0, -81.5, 2.2, fill(INK))
    else: shape(c, rrect(-40, -80, -6, -40, 9), dark(CASE, .3), ol=4); c.drawCircle(-23, -68, 7.5, fill(INK)); c.drawCircle(-23, -51, 7.5, fill(INK)); c.drawCircle(-25, -70, 2.6, fill((210, 230, 255))); c.drawCircle(-25, -53, 2.6, fill((210, 230, 255))); star(c, 8, 28, 24, ol=4)
    c.restore()
def thumb(c, x, y, ang, k=1.0):
    """A thumb in front of a lens: far too big and a little pink. The tip is at x, y; it comes in along ang."""
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(k, k); q = curve([(0, 0), (-30, -118), (-150, -176), (-330, -168), (-620, -190), (-620, 190), (-330, 172), (-150, 170), (-34, 116)], True); c.drawPath(q, soft((60, 24, 50), 130, 22)); shape(c, q, (255, 226, 214), ol=13, shade=.16)
    shape(c, curve([(-34, 0), (-52, -74), (-120, -96), (-196, -82), (-212, 0), (-196, 82), (-120, 96), (-52, 74)], True), (255, 206, 200), ol=9, shade=.1); c.drawPath(curve([(-66, -46), (-104, -66), (-150, -62)]), pen(12, (255, 255, 255), 220))
    for o in (0, 34): c.drawPath(curve([(-330 - o, -70), (-346 - o, 0), (-330 - o, 70)]), pen(8, (206, 150, 150)))
    c.restore()
def handbag(c, x, y, k=1.0, front=False, col=(206, 118, 88)):
    """Mum's bag on her shoulder: the back edge first, then with front=True over whatever goes in."""
    c.save(); c.translate(x, y); c.scale(k, k)
    if not front: shape(c, oval(0, -70, 74, 17), (92, 50, 48))
    else: p = curve([(-74, -70), (-86, 10), (-70, 52), (0, 60), (70, 52), (86, 10), (74, -70), (0, -54)], True); shape(c, p, col); c.drawPath(curve([(-74, -46), (0, -30), (74, -46)]), pen(4, dark(col, .45))); shape(c, oval(0, -18, 12, 12), (240, 206, 120), ol=4.5)
    c.restore()

# ---------- snakes and ladders ----------
SNAKE = (112, 168, 96)
def sq(n): r, q = divmod(n - 1, 6); return 100 + 160 * (q if r % 2 == 0 else 5 - q), 900 - 160 * r      # middle of square n on a board of 1000 x 1000
def snake_at(u): return 420 + 160 * u + 88 * math.sin(u * math.pi * 3), 104 + 790 * u                 # the big snake: 0 = its head (square 34), 1 = its tail (square 4)
def _board(c):
    c.drawPath(rrect(-16, -16, 1016, 1016, 26), soft((40, 20, 50), 130, 16)); shape(c, rrect(-14, -14, 1014, 1014, 22), WOOD, ol=9); cols = ((255, 244, 220), (250, 214, 150), (190, 222, 214), (246, 190, 168))
    for n in range(1, 37):
        x, y = sq(n); c.drawRect(skia.Rect.MakeLTRB(x - 80, y - 80, x + 80, y + 80), fill((255, 226, 110) if n == 36 else cols[(n * 3 + (n - 1) // 6) % 4])); c.drawRect(skia.Rect.MakeLTRB(x - 80, y - 80, x + 80, y + 80), pen(4, (150, 112, 96)))
        star(c, x, y + 4, 58, ol=6) if n == 36 else text(c, str(n), x - 46, y - 32, 44, (120, 92, 100))
    for x, y0, y1 in ((740, 260, 740), (100, 420, 740)):
        for w, col in ((24, INK), (13, (206, 140, 78))):
            for i in range(int((y1 - y0) / 62)): c.drawLine(x - 30, y0 + 34 + i * 62, x + 30, y0 + 34 + i * 62, pen(w - 3, col))
            for s in (-1, 1): c.drawLine(x + s * 32, y0 - 24, x + s * 32, y1 + 24, pen(w, col))
    small = curve([(900, 250), (936, 330), (866, 420), (926, 510), (892, 590)]); big = curve([snake_at(i / 24) for i in range(25)])
    for p, w, col in ((small, 34, (176, 120, 190)), (big, 58, SNAKE)):
        c.drawPath(p, pen(w + 14)); c.drawPath(p, pen(w, col)); d = skia.Paint(pen(w * .30, dark(col, .30))); d.setPathEffect(skia.DashPathEffect.Make([3, w * .95], 0)); c.drawPath(p, d)
    for x, y, r, col in ((900, 246, 27, (176, 120, 190)), (*snake_at(0), 46, SNAKE)):
        c.drawLine(x, y - r, x, y - r * 1.55, pen(6, (214, 70, 60))); shape(c, oval(x, y, r, r * .92), col, ol=6)
        for s in (-1, 1): c.drawCircle(x + s * r * .42, y - r * .25, r * .28, fill((255, 255, 255))); c.drawCircle(x + s * r * .42, y - r * .25, r * .28, pen(3)); c.drawCircle(x + s * r * .42, y - r * .22, r * .12, fill(INK))
def _quad(q): m = skia.Matrix(); m.setPolyToPoly([skia.Point(0, 0), skia.Point(1000, 0), skia.Point(1000, 1000), skia.Point(0, 1000)], [skia.Point(*p) for p in q]); return m
ON_TABLE = _quad([(380, 1232), (664, 1232), (704, 1326), (340, 1326)]); UP_CLOSE = _quad([(104, 660), (976, 660), (1070, 1640), (10, 1640)])
def at(m, p): q = m.mapXY(float(p[0]), float(p[1])); return q.fX, q.fY
def board(c, m): c.save(); c.concat(m); c.drawPicture(_cached(_board)); c.restore()
def pawn(c, x, y, k, who, **face):
    """A playing piece with the player's own head, standing on x, y."""
    c.save(); c.translate(x, y); c.scale(k, k); c.drawOval(skia.Rect.MakeLTRB(-54, -14, 66, 22), soft((40, 18, 44), 130, 7)); ol = 3.4 / k ** .5
    shape(c, curve([(-50, 2), (-42, -22), (-20, -56), (-15, -92), (15, -92), (20, -56), (42, -22), (50, 2), (0, 16)], True), TAB[who], ol=ol); c.translate(0, -126); c.scale(.50, .50); draw_head(c, who, {**defaults(who), "sway": 0, "wide": 0, **face}); c.restore()
def games_table(c):
    """A low wooden chest between the players: top y 1222-1340, front down to 1560."""
    c.drawOval(skia.Rect.MakeLTRB(250, 1536, 800, 1586), soft((44, 22, 50), 150, 13)); shape(c, rrect(292, 1352, 752, 1560, 8), WOOD2, shade=.3)
    for x in (316, 530): shape(c, rrect(x, 1386, x + 198, 1532, 8), lite(WOOD2, .10), ol=4.5); c.drawCircle(x + 99, 1410, 10, fill(INK)); c.drawCircle(x + 99, 1410, 6, fill((240, 206, 120)))
    shape(c, poly([(318, 1220), (726, 1220), (790, 1340), (254, 1340)]), lite(WOOD, .22)); shape(c, rrect(252, 1338, 792, 1366, 6), WOOD)
def crown(c, x, y, ang=0, k=1.0):
    """A crown cut out of yellow paper; x, y = the middle of its lower edge."""
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(k, k); q = poly([(-104, 0), (-120, -96), (-66, -48), (-34, -122), (0, -58), (34, -122), (66, -48), (120, -96), (104, 0), (52, 13), (-52, 13)]); c.save(); c.translate(3, 9); c.drawPath(q, soft((40, 18, 44), 90, 6)); c.restore()
    shape(c, q, (255, 212, 72), shade=.2); c.drawPath(curve([(-102, -14), (0, 0), (102, -14)]), pen(5, (224, 150, 40))); star(c, 0, -24, 22, (224, 82, 62), 4); [c.drawCircle(a, b, 9, fill((92, 142, 150))) or c.drawCircle(a, b, 9, pen(3.4)) for a, b in ((-62, -24), (62, -24))]; c.restore()
def wear_crown(c, h, slip=0.0, lift=0.0):
    """h = the dict draw() returns. slip = crooked (degrees), lift = above the head (px)."""
    p, r = h["pose"], h["r"] / 100; c.save(); c.translate(*h["head"]); c.translate(0, r * 80); c.rotate(p["tilt"] + p["lean"] * .35 + slip); c.translate(p["turn"] * 20, -r * 80 - lift); c.scale(r, r); crown(c, 0, -62, 0, 1.0); c.restore()
def die(c, x, y, k=1.0, ang=0, n=3):
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(k, k); shape(c, rrect(-26, -26, 26, 26, 9), (255, 253, 246), ol=5)
    for a, b in {1: ((0, 0),), 2: ((-11, -11), (11, 11)), 3: ((-13, -13), (0, 0), (13, 13)), 6: ((-11, -14), (-11, 0), (-11, 14), (11, -14), (11, 0), (11, 14))}[n]: c.drawCircle(a, b, 5, fill(INK))
    c.restore()
def living_night(c, cam, t, actors):
    """The living room after dark: only the lamp is on."""
    layer(c, cam, .72, lambda c: (c.drawPicture(_cached(_lwall)), night_window(c, 150, 500, 560, 850))); layer(c, cam, .86, lambda c: c.drawPicture(_cached(_lfloor))); layer(c, cam, .92, lambda c: (lamp(c, -40, 1330), c.drawPicture(_cached(_sofa)))); layer(c, cam, 1.0, actors)
    grade(c, tint=(255, 230, 196), amb=(96, 92, 152), pool=(440, 900), rad_=980, glow=.12, vig=.5)
