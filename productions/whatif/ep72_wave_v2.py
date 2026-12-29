"""What If 72 (29 Dec 2026): "What if the highest wave ever measured hit New York?"   World: a storm-green New York, a bay in Alaska. Fast, low, shaking; a calm end.
Numbers and sources: physics_wave_ny.py. Commands: see episode.py and NIEUWE_STIJL.md."""
import sys
from episode import *
import physics_wave_ny as P
P.check(); NAME = "wave"
N = dict(run=f"{P.RUNUP:.0f} m", esb=f"{P.ESB:.0f} m", kmh=f"{round(P.KMH, -1):.0f} km/h", load="500 tonnes", ele=f"{P.HERD:.0f}", depth=f"{P.CHANNEL:.0f} m", brk=f"{P.BREAK:.0f} m")
LINES = [("hook", "What if the highest wave ever measured hit New York?", 0),
         ("b1", "Alaska, nineteen fifty-eight. Part of a mountain crashes into a bay. The water shoots five hundred twenty-four metres up the slope.", .1),
         ("b2", "That's taller than the Empire State Building. Antenna and all.", .1),
         ("b3", "Only the tip of One World Trade Center would stick out.", .1),
         ("b4", "Water that deep races along at over two hundred fifty kilometres per hour. From the harbour to Central Park in under two minutes.", .1),
         ("b5", "And the weight? Over five hundred tonnes on every square metre of street.", .1),
         ("b6", "But breathe. New York can't get this wave. Its harbour is only fifteen metres deep. A wave there breaks at around twelve.", .15),
         ("b7", "And in that bay in Alaska, a father and his son rode the wave in their fishing boat. They survived.", .15),
         ("outro", "Which what if next? Subscribe for tomorrow's what if.", .35)]
FOG = (190, 214, 188); RIM = (214, 244, 214); AMB = (.84, .92, .88); STORM = ((18, 44, 60), (62, 112, 116), (222, 224, 176))
def ASSETS(): A["st"] = Street(9, palms=False); A["cl"] = [cloud_img(i, col=(120, 150, 156), low=(46, 74, 88)) for i in range(4)]; A["cw"] = [cloud_img(i + 7) for i in range(3)]; A["s1"] = skyline(21, w=1700, h=420, lo=.22, hi=.62, col=(58, 88, 102), win=5, bw=(34, 70), rim=(230, 230, 186), lit_=.3); A["s2"] = skyline(25, w=1900, h=330, lo=.3, hi=.75, col=(26, 50, 68), win=8, bw=(70, 130), rim=(230, 230, 186), lit_=.4)
def storm(c, t, hor=1480, col=STORM):
    c.drawPaint(shade(lin((0, -60), (0, hor), [rgb(col[0]), rgb(col[1]), rgb(col[2])], [0, .6, 1])))
    for i, (x, y, w) in enumerate(((180, 180, 900), (900, 120, 1000), (520, 330, 800), (1040, 430, 700), (60, 470, 640))): cloud(c, A["cl"][i % 4], x + (14 + 5 * i) * t, y, w, .85)
def runner(name, T, d=.2, face=1, **kw):
    ks = []
    for k in range(int(T / d) + 2): s_ = 1 if k % 2 else -1; ks.append((k * d, dict(fLx=-34 + 26 * s_, fLy=-40 if s_ > 0 else 0, fRx=34 + 26 * s_, fRy=0 if s_ > 0 else -40, Lx=-104, Ly=-190 + 60 * s_, Rx=104, Ry=-190 - 60 * s_, lean=4 * s_, bob=10 * (k % 2))))
    return pose(name, ks, T, {**dict(open=1, brow=1, eye=1.12, turn=.5 * face, lx=-.6, ly=-.5), **kw})
def me(c, x, y, s, p, t, **kw): c.save(); c.translate(x, y); c.scale(s, s); explorer(c, p, t, amb=AMB, rim=RIM, rim_a=.95, **kw); c.restore()
def wavewall(c, t, y0, h, gap=520, seed=2):
    """The wave seen from the front at the end of the street: a green wall with a curling white edge."""
    top = y0 - h; f = lambda x: top + 46 * math.sin(x * .006 + t * 1.3) + 22 * math.sin(x * .017 - t * 2) - 60 * math.exp(-((x - 540) / 380) ** 2); xs = range(-200, 1301, 24); p = poly([(x, f(x)) for x in xs] + [(1300, y0 + 40), (-200, y0 + 40)])
    c.drawPath(p, shade(lin((0, top), (0, y0), [rgb((168, 228, 206)), rgb((52, 146, 150)), rgb((16, 76, 98)), rgb((8, 40, 60))], [0, .22, .62, 1]))); c.save(); c.clipPath(p, True); r = random.Random(seed)
    for i in range(80): x = r.uniform(-150, 1250); q = (r.random() + t * .5) % 1; a = 120 * math.sin(math.pi * q); y = lerp(y0, top, q); L = h * r.uniform(.1, .24); c.drawPath(curve([(x, y + L), (x + 12 * math.sin(i), y + L * .5), (x + (540 - x) * .05, y)]), pen(r.uniform(3, 12), (206, 244, 230), a, MaskFilter=blur(2)))
    c.drawPath(curve([(x, f(x) + 120) for x in xs]), pen(110, (6, 44, 62), 90, MaskFilter=blur(36))); c.restore(); r = random.Random(seed + 1)
    for i in range(320): x = r.uniform(-120, 1200); s_ = r.uniform(12, 52); y = f(x) + r.uniform(-20, 74) + 12 * math.sin(t * 4 + i); c.drawCircle(x, y, s_, shade(rad((x - s_ * .3, y - s_ * .4), s_ * 1.5, [rgb((255, 255, 250), 235), rgb((222, 244, 236), 170), rgb((170, 216, 210), 0)], [0, .5, 1])))
    for i in range(70): x = r.uniform(-80, 1160); q = (r.random() + t * .8) % 1; c.drawCircle(x + 60 * q * math.sin(i), f(x) + 40 + 700 * q * q, r.uniform(3, 10), fill((236, 252, 246), 220 * (1 - q)))
# ---------------------------------------------------------------- shots
def hook_a(c, t, T):
    u = t / T; cam = Cam(0, .5 * M, -4.6 * M - 60 * u, 1330, 1.0, 3 - 5 * u, shake(t, 14)); cam.begin(c); storm(c, t, 1330); wavewall(c, t, 1360, 760 + 330 * ease(u * 1.1)); p = runner("hk", T, .19); q = [runner(f"hk{i}", T, .17 + .02 * i) for i in range(3)]; st = A["st"]; z = lerp(1.2 * M, .1 * M, u)
    th = [(z, lambda c: (st.shadow(c, cam, 20, 0, z), st._at(c, cam, 20, 0, z, lambda c: explorer(c, p(t), t, amb=AMB, rim=RIM, rim_a=.95), scale=1.2)))]
    for i, (x, dz) in enumerate(((-430, 1.7), (520, 2.4), (-250, 4.6))): Z = z + dz * M; th.append((Z, lambda c, x=x, Z=Z, i=i: (st.shadow(c, cam, x, 0, Z), st._at(c, cam, x, 0, Z, lambda c: person(c, q[i](t), t, i, i, AMB)))))
    st.draw(c, cam, t, th, fogc=FOG); rain(c, t, 60); c.restore(); solid_text(c, "524 METRES", 540, 330, 160, SUNNY, fit=900, side=(12, 60, 74), sy=1 + .1 * jolt(t + .02)); small(c, "the highest wave ever measured", 540, 424, 56, w="ExtraBold", fit=900)
def bay(c, t, T):
    """Lituya Bay from the side, 1 px = 0.78 m: the rock falls on the right, the water climbs on the left."""
    u = t / T; hit = 3.7; cam2(c, t, 2 + 16 * max(0, 1 - abs(t - hit) * 2.2), -2 + 4 * u, 1.0 + .06 * u, cy=1300); storm(c, t, 1500, ((58, 92, 130), (140, 176, 196), (246, 230, 200))); sea = 1500; k = 1.28; top = sea - P.RUNUP * k
    far = poly([(-200, 1500), (60, 1080), (240, 1220), (460, 960), (640, 1180), (860, 1010), (1300, 1500)]); c.drawPath(far, shade(lin((0, 960), (0, 1500), [rgb((176, 196, 214)), rgb((130, 160, 180))]))); c.drawPath(poly([(460, 960), (540, 1058), (500, 1050), (450, 1090), (400, 1040), (380, 1050)]), fill((244, 248, 252)))
    L = curve([(-300, 500), (-120, 640), (40, 760), (150, 960), (270, 1200), (370, 1420), (460, 1700)]); L.lineTo(460, 2100); L.lineTo(-300, 2100); L.close(); Rk = curve([(1300, 420), (1130, 600), (1010, 760), (930, 1000), (860, 1240), (800, 1460), (740, 1700)]); Rk.lineTo(740, 2100); Rk.lineTo(1300, 2100); Rk.close()
    slope = lambda y: float(np.interp(y, [640, 760, 960, 1200, 1420, 1700], [-120, 40, 150, 270, 370, 460]))
    for P_, x0, x1, a, b in ((L, -200, 460, (112, 148, 118), (46, 84, 84)), (Rk, 740, 1250, (150, 150, 162), (70, 78, 104))): c.drawPath(P_, shade(lin((x0, 700), (x1, 1500), [rgb(a), rgb(b)])))
    r = random.Random(3); wet = ease((t - hit - .25) / 1.7); lvl = lerp(sea, top, wet)
    for i in range(46):
        y = r.uniform(760, 1470); x = slope(y) - r.uniform(4, 210); gone = y > lvl - 10
        if x > -60 and not gone: c.save(); c.translate(x, y + 30); pine(c, 74, (40, 88, 80), .2); c.restore()
    fall = clamp((t - 1.0) / (hit - 1.0)); c.save(); c.clipPath(Rk, True); scar = poly([(1130, 560), (1040, 680), (1000, 760), (962, 930), (900, 1080), (880, 1190), (936, 1160), (968, 1226), (1016, 1120), (1050, 1130), (1072, 960), (1120, 900), (1130, 760), (1180, 700)]); c.drawPath(scar, shade(lin((900, 600), (1100, 1200), [rgb((196, 164, 142), 255 * ease((t - .9) / .5)), rgb((120, 100, 108), 255 * ease((t - .9) / .5))]))); c.restore()
    c.drawRect(skia.Rect.MakeLTRB(-300, sea, W + 300, H + 300), shade(lin((0, sea), (0, H), [rgb((86, 158, 176)), rgb((24, 82, 116)), rgb((10, 40, 66))], [0, .3, 1])))
    for i in range(34):
        q = clamp(fall * 1.25 - i * .007); a0 = (r.uniform(960, 1120), r.uniform(700, 1140)); x = lerp(a0[0], 760 + r.uniform(-60, 40), q ** 1.3); y = lerp(a0[1], sea + 60, q * q); s_ = r.uniform(24, 68)
        if q < 1: c.save(); c.translate(x + 5 * math.sin(t * 40 + i) * (q < .02), y); c.rotate(r.uniform(0, 360) + 500 * q); solid(c, poly([(math.cos(j * 1.047) * s_ * (1 + .2 * math.sin(i + j * 2)), math.sin(j * 1.047) * s_ * .85) for j in range(6)]), (150, 132, 128)); c.restore()
    if t > hit:
        e = t - hit; fade = 1 - ease((e - 1.6) / 1.2)                          # the splash runs over the bay and up the left slope
        rr = random.Random(9); ys = [lerp(sea + 40, lvl, j / 16) for j in range(17)]; wid = lambda j: (330 * (1 - j / 16) ** 1.5 + 74) * math.sin(math.pi * min(.5, wet * 1.4 + .1)) * (.45 + .55 * fade) + 12 * math.sin(j * 1.3 + t * 10)
        if e < 2.6:                                                            # the fountain where the rock went in
            for i in range(150): a = rr.uniform(3.5, 5.6); v = rr.uniform(500, 1750); d = rr.uniform(0, .5); q = max(0, e - d); x = 760 + math.cos(a) * v * .5 * q; y = sea + math.sin(a) * v * q + 1150 * q * q; s_ = rr.uniform(16, 74) * (.4 + q); al = 235 * clamp((2.4 - e) * 1.6); c.drawCircle(x, y, s_, shade(rad((x - s_ * .3, y - s_ * .4), s_ * 1.5, [rgb((255, 255, 255), al), rgb((206, 236, 242), al * .8), rgb((150, 206, 220), 0)], [0, .5, 1]))) if q > 0 and y < sea + 70 else None
        b = curve([(slope(y) - 40, y) for y in ys] + [(slope(y) + wid(16 - j), y) for j, y in enumerate(ys[::-1])], True); c.drawPath(b, shade(lin((0, lvl), (0, sea), [rgb((226, 248, 246)), rgb((112, 196, 206)), rgb((34, 112, 142))], [0, .35, 1]))); c.save(); c.clipPath(b, True)
        for i in range(34): y = lerp(sea, lvl, (rr.random() + t * .8) % 1); x = slope(y) + rr.uniform(-10, 200); c.drawPath(curve([(x + 60, y + 130), (x + 20, y + 60), (x, y)]), pen(rr.uniform(4, 12), (236, 252, 250), 130, MaskFilter=blur(2)))
        c.restore()
        for i in range(260):                                                   # white water all along its edge and on top
            j = rr.random(); y = lerp(sea + 20, lvl, j); k_ = 16 * j; x = slope(y) + wid(k_) * rr.uniform(.72, 1.08) if i % 3 else slope(y) + wid(k_) * rr.random(); y += 10 * math.sin(t * 8 + i) - (50 * rr.random() if j > .85 else 0); s_ = rr.uniform(10, 46) * (.6 + .5 * fade); al = 230 if i % 3 else 120; c.drawCircle(x, y, s_, shade(rad((x - s_ * .3, y - s_ * .4), s_ * 1.5, [rgb((255, 255, 255), al), rgb((222, 242, 244), al * .75), rgb((180, 220, 228), 0)], [0, .5, 1])))
        for i in range(70): a = rr.uniform(-1.9, -.9); v = rr.uniform(150, 560); q = (rr.random() + t * 1.1) % 1; x = slope(lvl) + math.cos(a) * v * q; y = lvl + math.sin(a) * v * q + 420 * q * q; c.drawCircle(x, y, rr.uniform(4, 13) * (1 - q * .6), fill((246, 254, 252), 220 * (1 - q)))
        water(c, sea - 24 * fade * abs(math.sin(e * 5)), t * 2, (30, 100, 134), (150, 214, 220), 26, .92, 900)
    q = ease((t - hit - .3) / .4)
    if q > 0: x = 640; c.drawPath(curve([(x, sea), (x, lvl)]), pen(8, SUNNY, 255 * q)); [c.drawPath(curve([(x - 30, y), (x + 30, y)]), pen(8, SUNNY, 255 * q)) for y in (sea, lvl)]
    c.restore()
    if t < hit: num(c, "1958", "Lituya Bay, Alaska", t - .1, 400, CREAM, 220)
    else: num(c, f"{P.RUNUP * wet:.0f} m", "up the slope", t - hit - .3, 400, SUNNY, 220)
def towers(c, t, T, who):
    """Side view of New York, one scale: 1.62 px a metre. The wave rolls in from the right."""
    u = t / T; U, g = (1.62, 1560) if who == "esb" else (1.62, 1560); cam2(c, t, 3 + 6 * u, -1.5 + 3 * u, 1.0 + .05 * u, cy=1300); storm(c, t, 1560); top = g - P.RUNUP * U
    if who == "esb":
        c.save(); c.translate(320, g); esb(c, U); c.restore(); c.save(); strip(c, A["s1"], 420, g + 10); c.restore(); c.drawRect(skia.Rect.MakeLTRB(-300, g, W + 300, H), fill((26, 52, 66))); x = lerp(900, 250, ease(t / (T * .95))); breaker(c, x, g + 30, P.RUNUP * U, t); strip(c, A["s2"], 560, g + 190); s_ = lambda y, w0, w1: c.drawPath(curve([(w0, y), (w1, y)]), pen(6, SUNNY))
        c.drawPath(curve([(104, g), (104, top)]), pen(7, SUNNY)); s_(g, 78, 130); s_(top, 78, 130); c.drawPath(curve([(130, top), (x + 40, top)]), pen(4, SUNNY, 180, PathEffect=skia.DashPathEffect.Make([16, 14], 0))); small(c, "443 m", 320, g - 443 * U - 18, 50, w="ExtraBold"); water(c, 1790, t, (18, 70, 88), (130, 196, 190), 16, 1, 500)
    else:
        lv = top; c.save(); c.translate(560, g); wtc(c, U); c.restore(); water(c, lv, t * 1.4, (18, 92, 112), (150, 222, 206), 18, .88, 1700); r = random.Random(4)
        for i in range(26): y = lv + 100 + (i * 57) % 900; x = ((i * 233 + t * 40 * (1 + i % 3)) % 1500) - 200; c.drawPath(curve([(x, y), (x + 60, y - 5), (x + 120, y)]), pen(4, (180, 230, 220), 60))
        for i, (x, w) in enumerate(((210, 1), (840, -1))): c.save(); c.translate(x + 26 * math.sin(t + i), lv + 210 + 150 * i); c.scale(w * .9, .9); car_front(c, ((250, 200, 60), (236, 106, 84))[i], t); c.restore()
    rain(c, t, 40, 60); c.restore()
def city(c, t, T): towers(c, t, T, "esb"); num(c, N["run"], "the same height, here", t - .5, 400, CREAM, 220)
def tip(c, t, T):
    """Close to the water line: the spire sticks out 17 m; the scale zooms in on it."""
    k = ease((t - .15) / 1.3); u = t / T; cam2(c, t, 3, 2 - 4 * u, 1.0 + .04 * u, cy=1200); storm(c, t, 1300); U = 1.62 * (31 / 1.62) ** k; lv = lerp(1010, 1400, k); g = lv + P.RUNUP * U
    c.save(); c.translate(560, g); wtc(c, U); c.restore(); topy = g - 541.3 * U; s_ = lerp(.1, .86, k)
    if k > .3: c.save(); c.translate(560 - 92 * s_, topy + 480 * s_); c.rotate(-7 + 4 * math.sin(t * 2.2)); c.scale(s_, s_); explorer(c, pose("tp", [(.8, dict(Lx=-110, Ly=-60)), (2.0, dict(Lx=-128, Ly=-200, open=.8)), (2.5, dict(Lx=-108, Ly=-236)), (3.0, dict(Lx=-128, Ly=-200))], T, dict(Rx=84, Ry=-226, Lx=-110, Ly=-60, open=.5, brow=1, lx=-.5, ly=.9, fLx=20, fRx=66, fRy=-40, fLy=-20, turn=.4))(t), t, amb=AMB, rim=RIM, rim_a=.95); c.restore()
    water(c, lv, t * 1.4, (18, 92, 112), (150, 222, 206), lerp(12, 34, k), .93, 1700)
    for i in range(3): x = (260 + 330 * i + 60 * math.sin(t * .7 + i * 2)); y = 740 + 90 * i + 24 * math.sin(t * 2 + i); f_ = 26 * math.sin(t * 9 + i * 2); c.drawPath(curve([(x - 58, y - f_), (x - 26, y - 16), (x, y), (x + 26, y - 16), (x + 58, y - f_)]), pen(10, (250, 252, 250)))
    rain(c, t, 40, 60); c.restore(); num(c, f"{P.TIP:.0f} m", "still above water", t - 1.7, 400, SUNNY, 220)
def race(c, t, T):
    """Down the avenue on the roof of a taxi, the wave right behind."""
    u = t / T; z = -4.4 * M; cam = Cam(120 * math.sin(t * 1.1), .8 * M, z, 1240, 1.0, 5 * math.sin(t * 1.3), shake(t, 12)); st = A["st"]; run = -(t * 17 * M) % (30 * M); cam.z = z; cam.begin(c); storm(c, t, 1240); wavewall(c, t * 1.6, 1290, 640 + 260 * u + 60 * math.sin(t * 2), seed=6)
    hold = st.b, st.cars; per = 30 * M; st.b = sorted([(a, z0 + s_ - per, z1 + s_ - per, h, i, k) for a, z0, z1, h, i, k in A["one"] for s_ in (run, run + per, run + 2 * per)], key=lambda q: -q[1]); st.cars = []
    X = 40 * math.sin(t * 2.1); Z = -.2 * M; p = pose("rc", [(k * .5, dict(Ly=-160 - 50 * (k % 2), Ry=-210 + 50 * (k % 2), head=8 * (-1) ** k, lean=6 * (-1) ** k)) for k in range(int(T / .5) + 2)], T, dict(Lx=-130, Rx=130, open=1, brow=1, eye=1.1, lx=-.5, ly=-.4, fLx=-70, fRx=70, bob=34, turn=.4))
    st.draw(c, cam, t, [(Z, lambda c: (st.shadow(c, cam, X, 0, Z, 190), st._at(c, cam, X, 0, Z, lambda c: (car_front(c, (250, 200, 60), t, 8 * abs(math.sin(t * 12))), c.drawPath(rrect(-60, -392, 60, -352, 8), fill((255, 250, 230))), small(c, "TAXI", 0, -360, 34, (40, 40, 60), "Black"), c.save(), c.translate(0, -384), explorer(c, p(t), t, amb=AMB, rim=RIM, rim_a=.95), c.restore()), rot=2.5 * math.sin(t * 5), scale=.70)))], fogc=FOG); st.b, st.cars = hold
    for i in range(16): y = ((i * 197 + t * 2600) % 1900) + 100; s_ = -1 if i % 2 else 1; x = 540 + s_ * (360 + (i * 53) % 200); q = (y - 100) / 1900; c.drawPath(curve([(x, y), (x + s_ * 80 * q, y + 170 * q + 30)]), pen(3 + 6 * q, (236, 250, 240), 110))
    rain(c, t, 60); c.restore(); num(c, N["kmh"], "that's how fast it runs", t - 1.9, 360, CREAM, 180) if t < T - 2.8 else num(c, "< 2 min", "harbour to Central Park", t - (T - 2.75), 360, SUNNY, 210)
def load(c, t, T):
    """One square metre of street, and 90 elephants on it."""
    u = t / T; up = ease((t - 1.0) / (T - 1.4)); yy = 3700 * up; cam2(c, t, 2 + 4 * (1 - up), -2 + 3 * u, 1.0); storm(c, t, 1500 + yy * .2); c.save(); c.translate(0, yy); c.drawRect(skia.Rect.MakeLTRB(-300, 1560, W + 300, 4000), shade(lin((0, 1560), (0, 2000), [rgb((120, 140, 142)), rgb((52, 66, 82))])))
    c.drawPath(poly([(390, 1610), (690, 1610), (740, 1700), (340, 1700)]), fill(SUNNY)); c.drawPath(poly([(406, 1618), (674, 1618), (716, 1692), (364, 1692)]), fill((96, 112, 122))); small(c, "1 m²", 540, 1780, 64, w="ExtraBold")
    for i in range(90):
        y = 1664 - i * 98; drop = clamp((t - .15 - i * .028) / .28)
        if drop <= 0 or not -300 < y + yy < H + 300: continue
        sq = 1 - .10 * math.exp(-((t - .43 - i * .028) * 7) ** 2); sw = i * .9 * math.sin(t * 1.6 + i * .05); c.save(); c.translate(540 + sw, y - 700 * (1 - drop * drop)); c.scale(1.02 * (1 if i % 2 else -1), 1.02 * sq); elephant(c, ((150, 156, 186), (166, 166, 190), (138, 148, 180))[i % 3]); c.restore()
    if t < 2.4: p = pose("ld", [(.3, dict(ly=-.6)), (.9, dict(ly=-1.3, open=1, Lx=-118, Ly=-206))], T, dict(brow=1, open=.5, lx=.9, Rx=104, Ry=-60, Lx=-104, Ly=-60)); me(c, 190, 1760, .95, p(t), t)
    c.restore(); c.restore(); num(c, N["load"], "on every square metre", t - 1.1, 380, CORAL, 170) if t < T - 1.5 else num(c, N["ele"], "elephants, one on top of the other", t - (T - 1.45), 380, SUNNY, 250)
def harbour(c, t, T):
    """Cut through the harbour: shallow water, the giant trips and falls flat."""
    u = t / T; cam2(c, t, 2, 2 - 3 * u, 1.0 + .05 * u, cy=1300); k = ease((t - .5) / 1.6); a, b, d = [mix(p, q, ease((t - .4) / 2.4)) for p, q in zip(STORM, ((52, 130, 190), (140, 206, 224), (255, 228, 186)))]; c.drawPaint(shade(lin((0, -60), (0, 1500), [rgb(a), rgb(b), rgb(d)], [0, .6, 1]))); [cloud(c, A["cw"][i % 3], x + 12 * t, y, w, .9 * k) for i, (x, y, w) in enumerate(((180, 640, 460), (860, 760, 560), (520, 560, 380)))]
    px = 20.0; sea = 1420; bed = sea + 15.24 * px; strip(c, A["s1"], 540, sea + 20, .9, tint=None); f = lambda x: 24 * math.sin(x * .007 + t * 1.6)
    h = lerp(1500, P.BREAK * px, k); breaker(c, lerp(660, 600, ease(u * 1.2)), sea + 20, h, t, col=tuple(mix(p, q, k) for p, q in zip(((150, 222, 210), (40, 132, 144), (10, 58, 82), (6, 28, 48)), ((176, 234, 224), (92, 182, 190), (58, 148, 168), (44, 122, 150)))), body=1500 + 2400 * k, spray=.6)
    c.drawRect(skia.Rect.MakeLTRB(-300, sea, W + 300, bed), shade(lin((0, sea), (0, bed), [rgb((86, 176, 188), 245), rgb((22, 88, 118), 250)]))); water(c, sea, t, (60, 150, 170), (190, 236, 230), 9, .5, 60)
    c.drawPath(poly([(x, bed + 10 * math.sin(x * .02)) for x in range(-300, 1400, 40)] + [(1400, 2300), (-300, 2300)]), shade(lin((0, bed), (0, H), [rgb((214, 178, 130)), rgb((112, 84, 80))]))); x = 150; q = ease((t - 2.6) / .4); c.drawPath(curve([(x, sea), (x, bed)]), pen(8, SUNNY, 255 * q)); [c.drawPath(curve([(x - 26, y), (x + 26, y)]), pen(8, SUNNY, 255 * q)) for y in (sea, bed)]; small(c, N["depth"], x + 116, (sea + bed) / 2 + 18, 60, w="ExtraBold", a=q)
    for i in range(5): xx = (i * 260 + t * (50 + 12 * i)) % 1400 - 160; yy = sea + 90 + (i * 47) % 150; c.save(); c.translate(xx, yy); solid(c, curve([(34, 0), (8, -16), (-22, -6), (-46, -18), (-42, 0), (-46, 18), (-22, 6), (8, 16)], True), (246, 170, 96)); c.drawCircle(18, -3, 3.4, fill((20, 20, 40))); c.restore()
    c.save(); c.translate(400, sea + 6 + 8 * math.sin(t * 2)); c.rotate(3 * math.sin(t * 1.7)); c.scale(.92, .92); solid(c, oval(0, 0, 190, 34), (246, 246, 240)); solid(c, oval(0, -8, 150, 20), CORAL); explorer(c, pose("hb", [(1.0, dict(open=.8, brow=1, lx=1, ly=-.8)), (2.4, dict(Lx=-104, Ly=-60, Rx=104, Ry=-60, open=.1, mouth=1, brow=.2, ly=-.2)), (4.2, dict(head=7)), (5.4, dict(head=-5, Rx=118, Ry=-236, eR=1))], T, dict(Lx=-118, Ly=-230, Rx=118, Ry=-230, open=1, brow=1, lx=1, ly=-1, fLx=-60, fRx=60))(t), t, amb=mix(AMB, (1, 1, 1), k), rim=(255, 236, 200), rim_a=.9); c.restore()
    c.restore(); num(c, N["depth"], "that's all the water there is", t - 3.2, 380, CREAM, 220) if t < T - 2.1 else num(c, N["brk"], "higher, and it breaks", t - (T - 2.05), 380, SUNNY, 230)
def boat(c, t, T, end=False):
    u = t / T; cam2(c, t, 2, -2 + 4 * u, 1.0 + .06 * u, cy=1300); c.drawPaint(shade(lin((0, -60), (0, 1500), [rgb((44, 74, 134)), rgb((186, 152, 184)), rgb((255, 206, 150))], [0, .55, 1]))); sun(c, 820, 900, 90); [cloud(c, A["cw"][i], x + 9 * t, y, w, .8) for i, (x, y, w) in enumerate(((180, 700, 480), (900, 640, 420), (470, 820, 380)))]; c.drawPath(poly([(-200, 1420), (60, 1080), (220, 1230), (420, 1030), (600, 1260), (760, 1180), (980, 1300), (1300, 1100), (1300, 1500), (-200, 1500)]), shade(lin((0, 1030), (0, 1450), [rgb((116, 116, 170)), rgb((170, 148, 180))]))); c.drawPath(poly([(420, 1030), (490, 1120), (440, 1106), (400, 1140), (370, 1092)]), fill((255, 240, 236)))
    big = 0 if end else 1; ph = t * 1.5; sw = (lambda x: 1420 - big * 230 * math.exp(-((x - 560 + 40 * math.sin(ph)) / 330) ** 2) + 14 * math.sin(x * .012 + t * 2)); xs = range(-200, 1301, 20); water(c, 1470, t, (54, 118, 156), (170, 200, 220), 14, 1, 900) if end else None
    bx = 540 + 60 * math.sin(ph * .7); by = sw(bx); an = math.degrees(math.atan2(sw(bx + 60) - sw(bx - 60), 120)) + 5 * math.sin(t * 2.1); c.save(); c.translate(bx, by + 4); c.rotate(an); c.scale(1.05, 1.05); hop = abs(math.sin(t * 5)) * 14; pp = lambda n, d: pose(n, [(k * .45 + d, dict(Ly=-220 + 40 * (k % 2), Ry=-190 - 40 * (k % 2), head=6 * (-1) ** k)) for k in range(int(T / .45) + 1)], T, dict(Lx=-112, Rx=112, mouth=1, open=.6, brow=.6))
    if not end:
        for x, s_, who, d in ((60, .78, 0, 0), (200, .52, 1, .2)): c.save(); c.translate(x, -70 - hop * (who == 1)); c.scale(s_, s_); person(c, pp(f"bt{who}", d)(t), t, 1, who, (1, .95, .92)); c.restore()
    else: c.save(); c.translate(120, -70); c.scale(.86, .86); explorer(c, pose("ou", [(.1, dict(Rx=112, Ry=-250, eR=1, mouth=1)), (.5, dict(Rx=134, Ry=-240)), (.85, dict(Rx=106, Ry=-256)), (1.2, dict(Rx=134, Ry=-240, head=-6)), (1.6, dict(Rx=108, Ry=-252, head=4))], T, dict(brow=.6, Lx=-104, Ly=-60, fLx=-58, fRx=58))(t), t, amb=(1, .96, .94), rim=(255, 220, 180), rim_a=.95); c.restore()
    fishing_boat(c); c.restore()
    if not end:
        p = poly([(x, sw(x) + 26) for x in xs] + [(1300, 2200), (-200, 2200)]); c.drawPath(p, shade(lin((0, 1190), (0, H), [rgb((176, 220, 226)), rgb((58, 128, 164)), rgb((24, 60, 104))], [0, .2, 1]))); c.drawPath(curve([(x, sw(x) + 28) for x in xs]), pen(9, (250, 254, 252), 240)); r = random.Random(2)
        for i in range(60): x = r.uniform(-60, 1140); d = r.uniform(50, 560); c.drawPath(curve([(x - 50, sw(x - 50) + d), (x, sw(x) + d - 6), (x + 50, sw(x + 50) + d)]), pen(4, (210, 238, 242), 90))
        q = ease((t - 2.2) / .4); y0, y1 = 1450, 1196; [c.drawPath(curve(l_), pen(8, SUNNY, 255 * q)) for l_ in ([(985, y0), (985, y1)], [(959, y0), (1011, y0)], [(959, y1), (1011, y1)])]
    c.restore()
def dad(c, t, T): boat(c, t, T); num(c, "THEY SURVIVED", "a wave of about 30 m, at their boat", t - (T - 2.0), 400, SUNNY, 140) if t > T - 2.0 else num(c, "1958", "Lituya Bay, Alaska", t - .2, 400, CREAM, 220)
def outro(c, t, T): boat(c, t, T, True); ending(c, t)
def ASSETS2(): r = [b for b in A["st"].b]; per = 30 * M; A["one"] = [b for b in r if 0 <= b[1] < per - 200]
_as = ASSETS
def ASSETS(): _as(); ASSETS2()
def shots(at, total):
    s = {k: x[0] for k, x in at.items()}
    return [(0, hook_a), (s["b1"], bay), (s["b2"], city), (s["b3"], tip), (s["b4"], race), (s["b5"], load), (s["b6"], harbour), (s["b7"], dad), (s["outro"], outro)]
FX = [("wind", "hook_a", 0, .9, 2.8), ("hit", "hook_a", 0, .7, 2.0), ("hit", "bay", 3.7, 1.0, 2.4), ("wind", "bay", 3.8, .8, 2.8), ("wind", "city", 0, .9, 3.0), ("wind", "tip", 0, .5, 2.4), ("wind", "race", 0, .9, 3.0), ("wind", "race", 3.0, .8, 3.0), ("hit", "load", .4, .6, 1.4), ("hit", "load", 1.1, .7, 1.6), ("wind", "harbour", .4, .7, 2.0), ("hit", "harbour", 2.0, .5, 1.6), ("wind", "dad", 0, .4, 2.4), ("wind", "outro", 0, .25, 1.4)]
if __name__ == "__main__": main(sys.modules[__name__])
