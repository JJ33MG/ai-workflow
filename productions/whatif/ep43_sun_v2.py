"""What If 43 in the new style (31 Dec 2026): "What if Earth suddenly stopped moving around the Sun?"   World: space with a boiling Sun, and one beach that gets hotter every time we see it.
On the beach the Sun is drawn at its true growth: 1.38, 2.58 and 9.2 times today's width. Numbers and sources: physics_sun_stop.py, physics_fall_sun.py. Commands: episode.py."""
import sys
from episode import *
import physics_sun_stop as P
P.check(); NAME = "sunstop"; F1 = P.A1
N = dict(race=f"{P.F.V_ORBIT / 1e3:.0f} km/s", day1=f"{round(F1['day1_km'], -3):,.0f} km", venus=f"{F1['t_venus_d']:.0f} days", light1=f"{F1['irr_venus']:.1f}×", merc=f"{F1['t_mercury_d']:.0f} days", light2=f"{F1['irr_mercury']:.1f}×", wide=f"{P.WIDE:.0f}×", light3=f"{P.BRIGHT:.0f}×", hit=f"{F1['v_hit'] / 1e3:.0f} km/s", years=f"{P.YEARS:.0f} years")
LINES = [("hook", "What if Earth suddenly stopped moving around the Sun?", 0),
         ("b1a", "We race around it at thirty kilometres per second.", 0),
         ("b1b", "That speed is all that keeps us from falling in.", .05),
         ("b2a", "So: stop. And at first, you notice almost nothing.", .1),
         ("b2b", "In one whole day, we fall twenty-two thousand kilometres. Not even twice Earth's own width.", .1),
         ("b3a", "But every day we fall faster. After forty-one days, we cross the orbit of Venus.", 0),
         ("b3b", "The sunlight is almost twice as strong.", .1),
         ("b4a", "Day fifty-seven: the orbit of Mercury.", 0),
         ("b4b", "Almost seven times the sunlight. Hot enough to boil water.", .1),
         ("b5", "One day left. The Sun is nine times as wide, and eighty-five times as bright.", .1),
         ("b6", "Then we hit, at six hundred sixteen kilometres per second. That's New York to London in nine seconds.", .35),
         ("b7", "And that one blow holds as much energy as the whole Sun gives off in ninety-four years.", .25),
         ("outro", "Which what if next? Subscribe for tomorrow's what if.", .35)]
HOT = (255, 170, 90); WARM = (255, 206, 130); BASE = 60                    # today's Sun on the beach: 60 px
def lava_tex(n=1024):
    f = np.clip(1 - np.abs(2 * noise(n, 1.9, 31) - 1) * 9, 0, 1) ** 1.3; g = noise(n, 1.8, 32); return image(ramp(g, ((0, (30, 20, 26)), (.6, (74, 46, 44)), (1, (120, 78, 62)))) * (.35 + .8 * lit(g, bump=.8))[..., None] * (1 - f[..., None]) + f[..., None] * np.array([1.0, .50, .12]))
def ASSETS():
    n = 1024; a = noise(n, 1.7, 21); b = noise(n, 1.25, 22); r = 1 - np.abs(2 * noise(n, 1.9, 23) - 1)
    A["g1"] = image(np.dstack([np.ones((n, n)), .30 + .75 * a, .02 + .55 * a ** 2.4, np.clip(.15 + .9 * np.abs(a - .5) * 2, 0, 1)])); A["g2"] = image(np.dstack([np.ones((n, n)), .86 + .1 * b, .45 + .4 * b, np.clip((r - .84) * 5.5 + (b - .62) * 1.4, 0, 1) * .85]))
    A["st"] = Stars(260, 9); A["e"] = earth_tex(1500, 22, -20, light=(.35, .55, .76)); A["burn"] = earth_tex(1500, 18, 15, light=(.1, .8, .60), dead=.20); A["atl"] = earth_tex(1500, *MID, light=(-.25, -.5, .8)); A["dead"] = earth_tex(1500, 18, 15, light=(.05, .95, .30), dead=1.0); A["pole"] = earth_tex(1700, 80, 40, light=(-.3, -.75, .6), seed=12)
    A["sea"] = Sea(1350); A["cl"] = [cloud_img(i) for i in (3, 4)]; A["lava"] = lava_tex(); A["puff"] = A["sea"].img
def sunball(c, t, x, y, r, a=1.0, flames=1.0, n=110):
    """A boiling Sun: granules that crawl (two layers at different speeds), a bright heart, a darker limb, tongues of fire on the edge."""
    glow(c, x, y, r * 1.55, (255, 130, 40), .75 * a); rnd = random.Random(6); T0, T1 = 0, 2 * math.pi
    for i in range(n if flames else 0):                                      # only the tongues that are on screen
        an = i / n * T1 + rnd.uniform(-.02, .02); L = r * rnd.uniform(.02, .085) * flames * (.75 + .35 * math.sin(t * rnd.uniform(1.4, 3.2) + i)); w = min(r, 700) * rnd.uniform(.03, .06); px, py = x + math.cos(an) * r * .985, y + math.sin(an) * r * .985
        if not (-200 < px < W + 200 and -200 < py < H + 200): continue
        c.save(); c.translate(px, py); c.rotate(math.degrees(an) + 90 + 16 * math.sin(t * 1.1 + i * 1.7)); c.drawPath(curve([(-w, 0), (-w * .5, -L * .55), (w * .5 * math.sin(t * 2 + i), -L), (w * .6, -L * .5), (w, 0)], True), shade(lin((0, 0), (0, -L), [rgb((255, 206, 110), 200 * a), rgb((255, 130, 40), 110 * a), rgb((255, 70, 20), 0)], [0, .45, 1]), BlendMode=skia.BlendMode.kScreen)); c.restore()
    c.save(); p = oval(x, y, r); c.clipPath(p, True); c.drawPaint(shade(rad((x, y), r, [rgb((255, 214, 104)), rgb((255, 176, 58)), rgb((250, 122, 26)), rgb((214, 66, 14))], [0, .55, .88, 1])))
    s = clamp(r / 1100, .22, 1.5)
    for im, k, vx, vy, al in ((A["g1"], 1.25, 14, -9, .62), (A["g2"], .8, -22, 16, .8)): m = skia.Matrix.Translate(x + vx * t, y + vy * t); m.preScale(s * k, s * k); c.drawPaint(skia.Paint(Shader=im.makeShader(TILE, TILE, MIP, m), Alphaf=al * a))
    c.drawPaint(shade(rad((x, y), r, [rgb((255, 250, 220), 90), rgb((255, 250, 220), 0), rgb((120, 20, 0), 0), rgb((120, 20, 0), 130)], [0, .5, .8, 1]))); c.restore(); c.drawPath(p, pen(max(2, r * .006), (255, 220, 140), 170 * a, MaskFilter=blur(max(1, r * .004))))
def arch(c, t, x, y, r, a0, a1, h, w=16, seed=0):
    """A loop of fire standing on the Sun's edge between two angles (degrees)."""
    pts = []
    for i in range(15): u = i / 14; an = math.radians(lerp(a0, a1, .5 - .5 * math.cos(math.pi * u)) + .45 * math.sin(t * 1.3 + u * 5 + seed)); q = r * .99 + h * math.sin(math.pi * u) * (1 + .06 * math.sin(t * 2 + seed)); pts.append((x + math.cos(an) * q, y + math.sin(an) * q))
    mx, my = (pts[0][0] + pts[-1][0]) / 2, (pts[0][1] + pts[-1][1]) / 2
    for g, wk in ((1.0, 1.0), (.93, .8), (1.06, .5)):
        q = curve([(mx + (a - mx) * g + 5 * math.sin(i * 1.3 + t * 3 + g * 9), my + (b - my) * g) for i, (a, b) in enumerate(pts)])
        for k, col, al in ((3.4, (255, 90, 20), 70), (1.5, (255, 140, 40), 140), (.5, (255, 226, 150), 190)): c.drawPath(q, pen(w * k * wk, col, al, BlendMode=skia.BlendMode.kScreen, MaskFilter=blur(w * .45 * k * wk)))
def tail(c, t, x, y, r, ang=-90, L=900, n=46, a=1.0, seed=3):
    """Fire that streams off the Earth, pointing at `ang` (degrees; -90 = up)."""
    rnd = random.Random(seed); c.save(); c.translate(x, y); c.rotate(ang + 90)
    for i in range(n):
        u = rnd.uniform(-1, 1); x0 = u * r * 1.02; y0 = r * math.sqrt(max(0, 1.04 - u * u)) * rnd.uniform(-.75, -.1); l = L * rnd.uniform(.45, 1) * (1.15 - .6 * abs(u)) * (.82 + .18 * math.sin(t * rnd.uniform(9, 17) + i)); w = r * rnd.uniform(.05, .13); s_ = 26 * math.sin(t * rnd.uniform(5, 9) + i * 2)
        c.drawPath(curve([(x0 - w, y0), (x0 * .92 - w * .8 + s_ * .3, y0 - l * .45), (x0 * .72 + s_, y0 - l), (x0 * .92 + w * .8 + s_ * .3, y0 - l * .45), (x0 + w, y0)], True), shade(lin((0, y0), (0, y0 - l), [rgb((255, 220, 130), 120 * a), rgb((255, 120, 40), 80 * a), rgb((220, 40, 20), 0)], [0, .4, 1]), BlendMode=skia.BlendMode.kScreen))
    c.restore()
def streaks(c, t, n=16, v=2400, ang=0, a=110, col=(255, 226, 190), y0=300, y1=1900, L=230, seed=2):
    r = random.Random(seed); c.save(); c.translate(540, 960); c.rotate(ang); c.translate(-540, -960)
    for i in range(n): y = lerp(y0, y1, (i + r.random()) / n); q = r.uniform(.7, 1.3); x = ((r.uniform(0, 2400) - t * v * q) % 2400) - 660; c.drawPath(curve([(x, y), (x + L * q, y)]), pen(r.choice((3, 5, 7)), col, a))
    c.restore()
def me_(c, p, t, **kw):
    """The Explorer here and now; hands come back in canvas pixels."""
    o = explorer(c, p, t, **kw); m = c.getTotalMatrix(); o["R"], o["L"] = xy(m, *o["R"]), xy(m, *o["L"]); return o
def onearth(c, t, cx, cy, r, p, s=1.2, rot=0, **kw): c.save(); c.translate(cx, cy); c.rotate(rot); c.translate(0, -r + 8); c.scale(s, s); o = explorer(c, p, t, **kw); c.restore(); return o
def panic(name, T, seed=0):
    r = random.Random(seed); ks = [(k * .3 + r.uniform(0, .08), dict(Lx=-r.uniform(90, 128), Ly=-r.uniform(170, 236), Rx=r.uniform(90, 128), Ry=-r.uniform(170, 236), head=r.uniform(-10, 10), fLx=-r.uniform(44, 66), fRx=r.uniform(44, 66))) for k in range(int(T / .3) + 2)]; return pose(name, ks, T, dict(open=1, brow=1, eye=1.12, lx=.1, ly=.7, Lx=-110, Ly=-220, Rx=112, Ry=-214))
# ---------------------------------------------------------------- shots
def hook_a(c, t, T):
    """The worst moment first: the Earth, on fire, drops onto a Sun that fills the bottom of the screen."""
    u = t / T; cam2(c, t, 7, -3 + 5 * u, 1.0 + .05 * u, cy=1200); c.drawPaint(shade(lin((0, 200), (0, H), [rgb((14, 6, 22)), rgb((96, 26, 14))]))); A["st"].draw(c, t, a=.7, dy=-t * 500, streak=26); R = 1500; sy = 3010 - 90 * ease(u) - 40 * u; sunball(c, t, 560, sy, R, n=340)
    arch(c, t, 560, sy, R, -112, -103, 170, 13); arch(c, t, 560, sy, R, -78, -66, 260, 15, 2); x, y, r = 545 + 10 * math.sin(t * 3), 1130 + 60 * u, 240; tail(c, t, x, y, r, -90 + 4 * math.sin(t * 2), 760); glow(c, x, y + r * .7, r * 1.7, (255, 130, 40), .8); globe(c, A["burn"], x, y, r, (255, 150, 70), .8, rot=-20 + 22 * t);
    onearth(c, t, x, y, r, panic("hk", T, 4)(t), .80, 7 * math.sin(t * 5), rim=WARM, rim_a=1, amb=(1, .93, .9)); c.restore(); k = 1 + .1 * jolt(t + .02); solid_text(c, "EARTH STOPS", 540, 330, 160, CREAM, fit=900, sy=k); small(c, "and falls into the Sun", 540, 424, 66, w="ExtraBold")
def ride(c, t, T, stop=99):
    """On top of the world, racing round the Sun. After `stop` seconds everything stands still."""
    u = t / T; v = 1.0 if t < stop else max(0, 1 - (t - stop) / .16); d = t if t < stop else stop + .08; e = t - stop; cam2(c, t, 2.5 * v + 16 * max(0, 1 - e * 2.2) * (e > 0), (3 - 5 * u) * (1 if stop > 90 else .6), 1.0 + .06 * u, cy=1200)
    c.drawPaint(shade(lin((0, 0), (0, H), [rgb((6, 8, 30)), rgb((26, 20, 52))]))); A["st"].draw(c, t, dx=-d * 420); sunball(c, t, 860 - 26 * t * v, 760, 118, n=60); R = 1150; cy = 2360; globe(c, A["pole"], 540, cy, R, (120, 190, 255), .8, rot=-6 - 16 * d); streaks(c, d, 18, 2700, 0, 120 * v, (200, 226, 255), 560, 1500) if v > .02 else None
    if stop > 90: p = pose("ride", [(0, dict(lean=-10)), (.7, dict(Rx=128, Ry=-116, mouth=1, lean=-7)), (1.5, dict(Lx=-130, Ly=-170, lean=-12)), (2.2, dict(Rx=124, Ry=-166))], T, dict(brow=.6, mouth=1, open=.35, lx=.6, lean=-10, Lx=-128, Ly=-126, Rx=126, Ry=-156, fLx=-68, fRx=60))
    else: p = pose("stop", [(stop, dict(lean=17, Lx=-60, Ly=-216, Rx=124, Ry=-176, open=.9, eye=1.12, head=12)), (stop + .5, dict(lean=0, Lx=-104, Ly=-100, Rx=104, Ry=-100, open=0, mouth=.2, head=0, eye=1)), (stop + .95, dict(lx=-1, head=-5)), (stop + 1.35, dict(lx=1, head=5)), (stop + 1.75, dict(Lx=-124, Ly=-128, Rx=124, Ry=-128, brow=1, lx=0, mouth=-.3, bad=0, head=9, bob=-6))], T, dict(brow=.6, mouth=1, open=.35, lx=.6, lean=-10, Lx=-128, Ly=-126, Rx=126, Ry=-156, fLx=-62, fRx=58))
    onearth(c, t, 520, cy, R, p(t), 1.3, rim=(140, 200, 255), rim_a=.9); c.restore()
def race(c, t, T): ride(c, t, T); num(c, N["race"], "round and round the Sun", t - 1.1, 400, CREAM, 200)
def swing(c, t, T):
    """The same race from outside: the Sun in the middle distance, the Earth sweeps past in front."""
    u = t / T; cam2(c, t, 2, -7 + 5 * u, 1.0 + .08 * u, cy=1100); c.drawPaint(fill((5, 6, 20))); A["st"].draw(c, t, dx=-t * 60); sx, sy = 540, 1000; sunball(c, t, sx, sy, 180, n=80); an = lambda t: 3.3 - 1.25 * t
    def at(q): s_ = math.sin(q); return sx + 330 * math.cos(q), sy + 300 * s_, 1 + .75 * s_
    tr = [at(an(t - i * .028)) for i in range(26)]; [c.drawPath(curve([a[:2], b[:2]]), pen(30 * a[2] * (1 - i / 26) + 2, (120, 190, 255), 120 * (1 - i / 26))) for i, (a, b) in enumerate(zip(tr, tr[1:]))]
    x, y, k = tr[0]; globe(c, A["e"], x, y, 84 * k, (120, 190, 255), .8, rot=30 * t); c.restore(); solid_text(c, "SPEED", 540, 390, 200, CREAM, fit=880, sx=spring(t - .1, 2.6, .42), sy=spring(t - .1, 2.6, .42)) if t > .11 else None; small(c, "keeps us from falling in", 540, 486, 62, w="ExtraBold", a=ease((t - .4) / .2), fit=900)
def stop(c, t, T): ride(c, t, T, .82); solid_text(c, "STOP", 540, 410, 240, CORAL, fit=880, sx=spring(t - .80, 2.8, .4), sy=spring(t - .80, 2.8, .4)) if t > .81 else None; small(c, "(if the stop itself hurt nobody)", 540, 500, 50, a=ease((t - 1.1) / .2), fit=900)
def day1(c, t, T):
    """The first day, true to scale: 1.74 Earth widths."""
    u = t / T; cam2(c, t, 1.5, 3 - 5 * u, 1.0 + .05 * u, cy=1150); c.drawPaint(shade(lin((0, 700), (0, H), [rgb((6, 8, 28)), rgb((70, 30, 30))]))); A["st"].draw(c, t, a=.8); glow(c, 540, 2260, 900, (255, 150, 60), .9); r = 165; k = clamp((t - .5) / (T * .52)); d = P.widths()[0] * 2 * r * k * k; y0 = 930; x = 500
    c.drawPath(oval(x, y0, r), pen(5, CREAM, 190, PathEffect=skia.DashPathEffect.Make([20, 16], 0))); small(c, "yesterday", x, y0 + 14, 48, w="ExtraBold", a=ease((k - .62) / .2)); globe(c, A["e"], x, y0 + d, r, (120, 190, 255), .7, rot=-8 * t)
    xx = 820; y1 = y0 + max(6, d); c.drawPath(curve([(xx, y0), (xx, y1)]), pen(9, SUNNY)); [c.drawPath(curve([(xx - 30, y), (xx + 30, y)]), pen(9, SUNNY)) for y in (y0, y1)]
    onearth(c, t, x, y0 + d, r, pose("d1", [(.6, dict(ly=.9, head=5)), (1.6, dict(Lx=-70, Ly=-60, Rx=116, Ry=-206, ly=.4)), (3.0, dict(Rx=40, Ry=-262, eR=1, ly=-.2, lid=.5, open=.6)), (4.1, dict(Rx=104, Ry=-90, eR=-1, lid=0, open=0, ly=.8, brow=.5))], T, dict(Lx=-104, Ly=-80, Rx=104, Ry=-80, mouth=.4))(t), .55, rim=WARM, rim_a=.9); c.restore()
    num(c, f"{round(F1['day1_km'] * k * k, -3):,.0f} km", "on day one", t - .6, 370, CREAM, 180)
def venus_tex(n=700):
    x, y, z, a = disc(n); f = noise(n, 2.0, 44, ax=.5, ay=2.6); s = np.clip(x * .2 + y * .75 + z * .6, 0, 1); return image(np.dstack([ramp(f, ((0, (196, 132, 70)), (.5, (232, 190, 120)), (1, (255, 236, 190)))) * (.12 + 1.0 * s)[..., None], a]))
def past(c, t, T):
    """Falling, faster and faster, past the orbit of Venus."""
    u = t / T; cam2(c, t, 1.5 + 4 * u, -4 + 8 * u, 1.0 + .08 * u, cy=1150); c.drawPaint(shade(lin((0, 300), (0, H), [rgb((8, 7, 28)), rgb((92, 34, 26))]))); A["st"].draw(c, t, a=.8, dy=-420 * t * t, streak=16 + 34 * u); sunball(c, t, 600, 2050 - 60 * u, 560, n=120)
    A.setdefault("ven", None) or A.__setitem__("ven", venus_tex()); yo = 2100 - 1430 * u; c.drawPath(curve([(-120, yo + 60), (300, yo - 14), (780, yo - 14), (1200, yo + 60)]), pen(6, (255, 226, 170), 170, PathEffect=skia.DashPathEffect.Make([26, 20], 0))); globe(c, A["ven"], 880, yo - 8, 84, (255, 220, 150), .5); small(c, "Venus", 880, yo + 134, 50, w="ExtraBold")
    x, y, r = 420 + 14 * math.sin(t * 2), 1150, 205; globe(c, A["e"], x, y, r, (120, 190, 255), .7, rot=-14 * t); streaks(c, t, 12, 1500 + 1600 * u, 90, 60 + 90 * u, y0=-300, y1=2200)
    onearth(c, t, x, y, r, pose("pa", [(.5, dict(ly=1, open=.6)), (1.5, dict(Lx=-126, Ly=-206, Rx=126, Ry=-150)), (2.4, dict(Lx=-118, Ly=-150, Rx=118, Ry=-214, open=.9)), (3.4, dict(Lx=-126, Ly=-216, Rx=120, Ry=-180)), (4.2, dict(lx=.9, Rx=128, Ry=-140))], T, dict(brow=.9, lx=.3, ly=.5, open=.4))(t), .66, 5 * math.sin(t * 3), rim=WARM, rim_a=1); c.restore(); num(c, N["venus"], "and we pass the orbit of Venus", t - 2.3, 390, CREAM, 200)
def beach(c, t, T, cam, r, heat, boil, sy=790, things=(), parasols=True):
    """The same beach every time; r = the Sun's radius (true ratio to today), heat 0..1 tints the air."""
    top, mid, low = mix((34, 116, 190), (150, 40, 26), heat), mix((120, 200, 226), (244, 122, 48), heat), mix((255, 226, 184), (255, 214, 120), heat); sky(c, top, mid, low, cam.hor); glow(c, 620, sy, r * 5.5, (255, 236, 180), .9); glow(c, 620, sy, r * 2.2, (255, 250, 220), .9); c.drawCircle(620, sy, r, fill((255, 252, 232), MaskFilter=blur(5)))
    A["sea"].draw(c, cam, t, boil, 0, col=mix((34, 128, 168), (150, 84, 70), heat * .75), top=mix((150, 214, 222), (255, 200, 140), heat)); sand(c, cam, 1350, 0, mix((246, 214, 160), (240, 160, 92), heat))
    for z, f in sorted(things, key=lambda q: -q[0]): f(c)
def at_(c, cam, x, y, z, f, rot=0, scale=1.0): Street._at(c, cam, x, y, z, f, 0, rot, scale)
def sweat(c, x, y, t, k, n=7):
    r = random.Random(3)
    for i in range(n): q = (t * r.uniform(.9, 1.5) + r.random()) % 1; s_ = r.choice((-1, 1)); px, py = x + s_ * (118 + 90 * q) * k, y + (-60 + r.uniform(-50, 40) - 60 * q + 190 * q * q) * k; c.drawPath(curve([(px, py - 17 * k), (px + 9 * k, py + 4 * k), (px, py + 12 * k), (px - 9 * k, py + 4 * k)], True), fill((190, 236, 255), 235 * (1 - q)))
def warm(c, t, T):
    u = t / T; cam = Cam(0, 1.1 * M, -4.4 * M + 60 * u, 1170, 1.0 + .03 * u, 1.5 - 3 * u); cam.begin(c); o = {}; r = BASE * lerp(1.0, P.F.AU / P.F.A_VENUS, ease(t / 1.0))
    p = pose("wa", [(.1, dict(Rx=70, Ry=-196, eR=1)), (.45, dict(Rx=104, Ry=-176)), (.8, dict(Rx=70, Ry=-200)), (1.15, dict(Rx=104, Ry=-176)), (1.5, dict(Rx=70, Ry=-200, ly=-.8, head=-5)), (1.9, dict(Rx=104, Ry=-176))], T, dict(Lx=-84, Ly=-10, Rx=90, Ry=-190, mouth=-.4, brow=.4, lx=.4, open=.25))
    def me(c): at_(c, cam, -90, 0, 40, lambda c: o.update(me_(c, p(t), t, rim=WARM, rim_a=.8)), 0, 1.12); f = o["R"]; c.save(); c.setMatrix(skia.Matrix()); c.translate(*f); c.rotate(-20 + 30 * math.sin(t * 9)); c.drawPath(curve([(0, 0), (-70, -90), (0, -130), (70, -90)], True), shade(lin((-60, -120), (60, 0), [rgb((255, 240, 214)), rgb((238, 96, 90))]))); [c.drawPath(curve([(0, 0), (x, -112 + abs(x) * .4)]), pen(3, (180, 60, 60), 150)) for x in (-44, -22, 0, 22, 44)]; c.restore()
    beach(c, t, T, cam, r, .16, .04, things=[(900, lambda c: at_(c, cam, -560, 0, 900, parasol, -6)), (40, me), (300, lambda c: at_(c, cam, 240, 0, 300, bucket))]); c.restore(); sweat(c, *o["face"], t, 1.3); num(c, N["light1"], "the sunlight on day 41", t - .35, 380, SUNNY, 230)
def boil(c, t, T, t0=0, first=True):
    u = t / T; cam = Cam(0, 1.1 * M, -4.4 * M + 50 * u, 1170, 1.0 + .04 * u, -2 + 4 * u, (3 * math.sin(t * 31), 3 * math.sin(t * 27))); cam.begin(c); o = {}; tt = t + t0; h = abs(math.sin(tt * 7.4)); L = math.sin(tt * 7.4) > 0
    p = {**panic(f"bo{int(first)}", T, 8 + first)(t), "fLy": -46 * h if L else 0, "fRy": 0 if L else -46 * h, "ly": .8}; r = BASE * P.WIDE_M
    def me(c): px, py, k = cam.at(-60, 0, 40); c.drawPath(oval(px, py, 120 * k, 20 * k), fill((90, 30, 20), 110)); at_(c, cam, -60, 30 * h, 40, lambda c: o.update(me_(c, p, tt, rim=WARM, rim_a=1, amb=(1, .95, .92))), 4 * math.sin(tt * 7.4), 1.12)
    def burning(c):
        at_(c, cam, 450, 0, 900, lambda c: parasol(c, (120, 60, 50), (170, 120, 90)), 9); x, y, k = cam.at(400, 600, 900)
        for i in range(9): q = math.sin(tt * (9 + i) + i * 2); a = (i - 4) * 58 * k; hh = (150 + 60 * q) * k * (1.5 - abs(i - 4) * .16); yy = y + abs(i - 4) * 22 * k; c.drawPath(curve([(x + a - 40 * k, yy), (x + a - 22 * k, yy - hh * .55), (x + a + 18 * q * k, yy - hh), (x + a + 26 * k, yy - hh * .5), (x + a + 40 * k, yy)], True), shade(lin((0, yy), (0, yy - hh), [rgb((255, 236, 140)), rgb((255, 130, 40), 230), rgb((240, 50, 20), 60)])))
    beach(c, tt, T, cam, r, .62, .95, 800, [(900, burning), (40, me), (150, lambda c: at_(c, cam, 340 - 60 * tt, 0, 150, lambda c: crab(c, tt * 1.6), 5 * math.sin(tt * 20), .9))]); c.restore(); sweat(c, *o["face"], tt, 1.3, 10); return u
def merc_a(c, t, T): boil(c, t, T, 0, True); num(c, N["merc"], "and we pass the orbit of Mercury", t - .1, 380, CREAM, 200)
def merc_b(c, t, T):
    """The sea is a kettle: tea."""
    u = t / T; cam = Cam(0, 1.25 * M, -3.2 * M + 60 * u, 1130, 1.0 + .04 * u, 2 - 4 * u, (3 * math.sin(t * 31), 3 * math.sin(t * 27))); cam.begin(c); o = {}; r = BASE * P.WIDE_M; s = A["sea"]; old = s.shore; s.shore = 760
    p = pose("tea", [(.6, dict(ly=.4, head=4)), (1.2, dict(lx=.9, ly=.8)), (1.5, dict(lx=.2, head=5)), (1.8, dict(ly=.1, mouth=1, brow=.8)), (2.3, dict(Ry=-150, open=.0)), (2.7, dict(eye=1.15, open=.7, brow=1, head=-7, mouth=-.5)), (3.1, dict(Ry=-120))], T, dict(Lx=-100, Ly=-40, Rx=96, Ry=-116, lx=.7, ly=.8, brow=.3, mouth=.7))
    beach(c, t + 3, T, cam, r, .68, 1.0, 690, []); s.shore = old; px, py, k = cam.at(-60, 0, 40); c.drawPath(oval(px, py, 120 * k, 20 * k), fill((90, 30, 20), 110)); at_(c, cam, -60, 0, 40, lambda c: o.update(me_(c, p(t), t, rim=WARM, rim_a=1, amb=(1, .95, .92))), 0, 1.0)
    hx, hy = o["R"]; c.save(); c.setMatrix(skia.Matrix()); c.translate(hx + 26, hy - 20); c.scale(1.5, 1.5); c.drawPath(oval(42, 8, 17, 19), pen(9, (92, 178, 172))); solid(c, poly([(-40, -34), (40, -34), (30, 42), (-30, 42)]), (108, 200, 192)); c.drawPath(oval(0, -34, 40, 9), fill((176, 96, 44))); c.restore()
    c.save(); c.setMatrix(skia.Matrix())
    for i in range(5): q = (t * .7 + i / 5) % 1; s_ = 34 + 70 * q; c.drawImageRect(A["puff"][i % 4], skia.Rect.MakeXYWH(hx + 26 + 26 * math.sin(i * 2 + t * 2) - s_, hy - 100 - 230 * q - s_, 2 * s_, 2 * s_), MIP, skia.Paint(Alphaf=.7 * math.sin(math.pi * q)))
    c.restore(); c.restore(); sweat(c, *o["face"], t, 1.4, 9); num(c, N["light2"], "the sunlight: enough to boil water", t - .15, 380, CORAL, 230)
def lastday(c, t, T):
    """One day before the hit. The small disc is today's Sun, at the same scale."""
    u = t / T; cam = Cam(0, 1.0 * M, -4.3 * M + 70 * u, 1210, 1.0 + .02 * u, 2 - 4 * u, (2 * math.sin(t * 29), 2 * math.sin(t * 23))); cam.begin(c); c.drawPaint(shade(lin((0, 0), (0, 1210), [rgb((44, 10, 18)), rgb((150, 40, 20)), rgb((255, 150, 60))], [0, .5, 1]))); r = BASE * P.WIDE; sunball(c, t, 570, 1190, r, flames=.6, n=100)
    k = ease((t - 1.5) / .3); c.drawCircle(170, 640, BASE * (1 + .2 * jolt(t - 1.5)), fill((255, 250, 226), 255 * k)); small(c, "today", 170, 756, 50, w="ExtraBold", a=k)
    for q, d, col in ((5200, .0, (120, 40, 26)), (3200, .5, (70, 24, 22))): y = cam.at(0, 0, q)[1]; c.drawPath(curve([(x, y - (60 + 46 * math.sin(x * .011 + d * 9) + 24 * math.sin(x * .031 + d)) * (1.3 - d)) for x in range(-160, 1261, 40)] + [(1260, y + 80), (-160, y + 80)]), fill(col))
    floor(c, cam, A["lava"], 1.5, 5200); y = cam.at(0, 0, 5200)[1]; c.drawRect(skia.Rect.MakeLTRB(-60, y, W + 60, H + 80), shade(lin((0, y), (0, H), [rgb((255, 120, 40), 150), rgb((60, 10, 10), 60)]))); o = {}; r_ = random.Random(5)
    for i in range(9): x = r_.uniform(-900, 900); q = (t * .35 + r_.random()) % 1; px, py, kk = cam.at(x, 0, r_.uniform(300, 1900)); s_ = (90 + 300 * q) * kk; c.drawImageRect(A["puff"][i % 4], skia.Rect.MakeXYWH(px - s_, py - s_ - 700 * q * kk, 2 * s_, 2 * s_), MIP, skia.Paint(Alphaf=.35 * math.sin(math.pi * q), ColorFilter=skia.ColorFilters.Blend(rgb((90, 40, 40)), skia.BlendMode.kModulate)))
    p = pose("ld", [(.5, dict(ly=-.6, lx=.4, head=-6)), (1.4, dict(open=.9, brow=1, eye=1.12)), (2.4, dict(lx=-.8, head=5)), (3.3, dict(lx=.5, ly=-.8, head=-5)), (4.2, dict(lid=.35, open=.3, mouth=-.8))], T, dict(Lx=-96, Ly=-40, Rx=130, Ry=-176, eR=1, brow=.7, lx=.2, ly=-.2, open=.4))
    c.drawPath(oval(*cam.at(-40, 0, 20)[:2], 190, 28), fill((20, 6, 12), 150)); at_(c, cam, -40, 0, 20, lambda c: o.update(me_(c, p(t), t, rim=(255, 220, 140), rim_a=1, amb=(.80, .66, .70))), 0, 1.15); hx, hy = o["R"]; c.save(); c.setMatrix(skia.Matrix()); c.translate(hx, hy); c.rotate(-7 + 2 * math.sin(t * 3)); c.scale(1.05, 1.05); c.drawPath(poly([(-7, 60), (7, 60), (5, -302), (-5, -302)]), fill((40, 24, 26)))
    for i in range(8): a = -300 + i * 85.7; c.drawPath(curve([(0, -300), (a * .7, -272), (a, -150 - 50 * (1 - (a / 300) ** 2))]), pen(6, (46, 26, 28)))
    for x0, x1, yy in ((-215, -130, -205), (40, 128, -232), (214, 298, -170)): c.drawPath(curve([(x0, yy), ((x0 + x1) / 2, yy - 60), (x1, yy + 6), ((x0 + x1) / 2, yy + 26 + 8 * math.sin(t * 9))], True), fill((96, 40, 36)))
    c.restore(); c.restore(); sweat(c, *o["face"], t, 1.3, 9)
    s2 = AT["b5"][2] * .60 - .1
    if t < 1.35: solid_text(c, "1 DAY LEFT", 540, 390, 170, CREAM, fit=880, sx=spring(t - .05, 2.6, .42), sy=spring(t - .05, 2.6, .42)) if t > .06 else None
    elif t < s2: num(c, N["wide"], "as wide as today", t - 1.4, 390, SUNNY, 240)
    else: num(c, N["light3"], "as bright as today", t - s2, 390, CORAL, 240)
def dive(c, t, T, part=0):
    """The last seconds. The speed is the speed at the surface."""
    full = AT["b7"][0] - AT["b6"][0]; T0 = t; t = t if part == 0 else full - T + t; T = full; u = t / T; hit = t - (T - .34); cam2(c, t, 5 + 12 * u, 5 - 9 * u, 1.0 + .10 * u, cy=1200); c.drawPaint(shade(lin((0, 0), (0, H), [rgb((26, 8, 20)), rgb((150, 44, 14))]))); A["st"].draw(c, t, a=.5, dy=-2600 * t, streak=60); R = 1700; q = ease(u) ** 1.4; sy = 3350 - 330 * q; sunball(c, t, 560, sy, R, n=380); arch(c, t, 560, sy, R, -84, -75, 230, 15, 1); arch(c, t, 560, sy, R, -112, -105, 180, 13, 3)
    x, y, r = 540 + 12 * math.sin(t * 5), lerp(900, 1240, q), lerp(250, 205, u); tail(c, t, x, y, r, -90 + 3 * math.sin(t * 3), 900, 56); glow(c, x, y + r * .6, r * 2.0, (255, 160, 60), .9); globe(c, A["dead"], x, y, r, (255, 140, 60), .9, rot=26 * t); streaks(c, t, 16, 3600, 90, 120, y0=-300, y1=2200)
    c.restore(); num(c, N["hit"], "straight into the Sun", t - 1.6, 390, CREAM, 190) if not part else None
    if hit > 0: c.drawPaint(fill((255, 248, 224), 255 * ease(hit / .3)))
def hit(c, t, T): dive(c, t, T, 1)
NYP, LON, MID = (40.71, -74.01), (51.51, -.13), (50, -38)
def ortho(lat, lon, r):
    a, b, a0, b0 = map(math.radians, (lat, lon, *MID)); return r * math.cos(a) * math.sin(b - b0), -r * (math.cos(a0) * math.sin(a) - math.sin(a0) * math.cos(a) * math.cos(b - b0))
def atlantic(c, t, T):
    """New York to London at that speed, on the real map (9 seconds; the film runs it faster)."""
    u = t / T; cam2(c, t, 3, -4 + 7 * u, 1.0 + .07 * u, cy=1000); c.drawPaint(shade(lin((0, 0), (0, H), [rgb((8, 8, 30)), rgb((40, 22, 48))]))); A["st"].draw(c, t, dx=-t * 40); r = 720; x, y = 540, 1190; globe(c, A["atl"], x, y, r, (120, 190, 255), .8); k = ease((t - .15) / (T * .62)); pts = []
    for i in range(41):
        q = i / 40; a, b = [[math.cos(math.radians(p[0])) * math.cos(math.radians(p[1])), math.cos(math.radians(p[0])) * math.sin(math.radians(p[1])), math.sin(math.radians(p[0]))] for p in (NYP, LON)]; w = math.acos(sum(i_ * j_ for i_, j_ in zip(a, b))); v = [(math.sin((1 - q) * w) * i_ + math.sin(q * w) * j_) / math.sin(w) for i_, j_ in zip(a, b)]; X, Y = ortho(math.degrees(math.asin(v[2])), math.degrees(math.atan2(v[1], v[0])), r * 1.0); pts.append((x + X, y + Y - 60 * math.sin(math.pi * q)))
    n = max(2, int(41 * k)); hx, hy = pts[n - 1]; c.drawPath(curve(pts[:n]), pen(26, (255, 130, 40), 120, MaskFilter=blur(10))); c.drawPath(curve(pts[:n]), pen(12, (255, 226, 150))); glow(c, hx, hy, 130, (255, 190, 100), 1); c.drawCircle(hx, hy, 17, fill((255, 252, 236)))
    for (px, py), nm, dy, al in ((pts[0], "New York", 92, 1), (pts[-1], "London", 92, 1)): c.drawCircle(px, py, 13, fill(CORAL)); c.drawCircle(px, py, 13, pen(5, CREAM)); small(c, nm, px + (30 if nm == "New York" else -20), py + dy, 56, w="ExtraBold")
    c.restore(); num(c, f"{P.NY_S * k:.0f} seconds", "New York to London", t - .05, 390, SUNNY, 150)
def float_(c, t, T, name, ks, start, burnt, x=330, y=1460):
    p = pose(name, ks, T, start); c.save(); c.translate(x, y + 16 * math.sin(t * 1.7)); c.rotate(-7 + 4 * math.sin(t * 1.1)); c.scale(1.12, 1.12); o = me_(c, p(t), t, rim=(255, 214, 130), rim_a=1, amb=(.96, .88, .90)); c.restore()
    c.save(); c.setMatrix(skia.Matrix()); a, b = o["R"], (o["R"][0] + 300, o["R"][1] - 190); c.drawPath(curve([(a[0] - 40, a[1] + 26), b]), pen(9, (150, 104, 74))); c.save(); c.translate(*b); c.rotate(-32); solid(c, rrect(-40, -30, 40, 30, 15), mix((255, 246, 234), (58, 38, 36), burnt), hi=.5, lo=.35); c.restore()
    if burnt > .5: [c.drawImageRect(A["puff"][i], skia.Rect.MakeXYWH(b[0] - 40 - 40 * q + 20 * math.sin(i + t), b[1] - 60 - 260 * q - 40 * q, 80 + 80 * q, 80 + 80 * q), MIP, skia.Paint(Alphaf=.4 * math.sin(math.pi * q), ColorFilter=skia.ColorFilters.Blend(rgb((110, 100, 110)), skia.BlendMode.kModulate))) for i in range(4) for q in ((t * .5 + i / 4) % 1,)]
    c.restore(); return o
SX, SY, SR = 650, 1080, 390
def blast(c, t):
    """The blow, seen from far away: the Earth is only a hundredth of the Sun's width. Rings and fire are a drawing."""
    an = -2.62; x, y = SX + math.cos(an) * SR * .97, SY + math.sin(an) * SR * .97; k = 1 - math.exp(-2.2 * t)
    for i, (d, w) in enumerate(((.95, 22), (.62, 12))): c.save(); c.clipPath(oval(SX, SY, SR), True); c.drawCircle(x, y, 40 + 720 * d * k, pen(w * (1.6 - k), (255, 252, 230), 210 * math.exp(-.45 * t))); c.restore()
    glow(c, x, y, 330 * (.8 + .6 * math.exp(-2.0 * t)) * (1 + .05 * math.sin(t * 13)), (255, 244, 214), 1.0); r = random.Random(9)
    for i in range(30):
        a = an + r.uniform(-.95, .95); L = r.uniform(100, 270) * k * (1 + .08 * math.sin(t * 5 + i)); w = r.uniform(7, 20); c.save(); c.translate(x, y); c.rotate(math.degrees(a) + 90); c.drawPath(curve([(-w, 0), (-w * .5, -L * .6), (0, -L), (w * .5, -L * .6), (w, 0)], True), shade(lin((0, 0), (0, -L), [rgb((255, 250, 226), 235), rgb((255, 170, 70), 170), rgb((255, 80, 30), 0)], [0, .4, 1]), BlendMode=skia.BlendMode.kScreen)); c.restore()
def space(c, t): c.drawPaint(shade(lin((0, 0), (0, H), [rgb((8, 7, 26)), rgb((30, 16, 40))]))); A["st"].draw(c, t, dx=t * 16); sunball(c, t, SX, SY, SR, n=110); arch(c, t, SX, SY, SR, -40, -20, 90, 9, 4)
def blow(c, t, T):
    u = t / T; cam2(c, t, 14 * max(0, 1 - t * 1.4) + 1.5, -2 + 4 * u, 1.0 + .06 * u, cy=1100); space(c, t); blast(c, t)
    float_(c, t, T, "bl", [(.9, dict(open=.8, Lx=-120, Ly=-160)), (2.4, dict(Rx=120, Ry=-130, open=.4, lx=.7)), (3.7, dict(Lx=-110, Ly=-60, brow=1, open=.7, head=6))], dict(Lx=-60, Ly=-210, Rx=112, Ry=-120, lx=.7, ly=-.6, open=1, brow=1, eye=1.12, fLx=-60, fRx=50, fLy=-20, fRy=-30), 0); c.restore()
    if t < .4: c.drawPaint(fill((255, 248, 224), 255 * (1 - ease(t / .4))))
    num(c, N["years"], "of sunshine, in one blow", t - (T - 2.35), 390, SUNNY, 190)
def outro(c, t, T):
    u = t / T; cam2(c, t, 1.5, 2 - 4 * u, 1.06 + .05 * u, cy=1100); space(c, t + 6); blast(c, t + 5.5)
    float_(c, t + 6, T + 6, "ou", [(6.3, dict(ly=-.2, lx=1)), (7.0, dict(mouth=-.6, brow=.2, head=8)), (7.9, dict(lx=0, ly=.1, mouth=.9, Lx=-118, Ly=-216, head=-4)), (8.3, dict(Lx=-132, Ly=-200)), (8.7, dict(Lx=-112, Ly=-222)), (9.1, dict(Lx=-132, Ly=-200))], dict(Lx=-104, Ly=-60, Rx=120, Ry=-130, lx=.9, ly=-.4, open=.1, brow=.8, fLx=-60, fRx=50, fLy=-20, fRy=-30), 1, y=1500); c.restore(); ending(c, t)
AT = {}; SPLIT = .60
def shots(at, total):
    AT.update(at); s = {k: x[0] for k, x in at.items()}
    return [(0, hook_a), (s["b1a"], race), (s["b1b"], swing), (s["b2a"], stop), (s["b2b"], day1), (s["b3a"], past), (s["b3b"], warm), (s["b4a"], merc_a), (s["b4b"], merc_b), (s["b5"], lastday), (s["b6"], dive), (s["b6"] + SPLIT * at["b6"][2], atlantic), (s["b7"] - .95, hit), (s["b7"], blow), (s["outro"], outro)]
FX = [("wind", "hook_a", 0, .8, 2.4), ("hit", "hook_a", 0, .6, 1.8), ("wind", "race", 0, .6, 2.4), ("hit", "race", 1.1, .35, 1.0), ("wind", "swing", .3, .6, 2.0), ("hit", "stop", .82, .8, 1.8), ("wind", "day1", .6, .4, 2.6), ("hit", "day1", 3.5, .3, 1.0), ("wind", "past", 0, .7, 3.2), ("hit", "past", 2.3, .4, 1.2), ("hit", "warm", .35, .4, 1.2), ("hit", "merc_a", .1, .4, 1.2), ("wind", "merc_b", 0, .5, 2.4), ("hit", "merc_b", .15, .5, 1.4), ("hit", "lastday", 0, .6, 1.6), ("hit", "lastday", 1.4, .4, 1.2), ("wind", "dive", 0, .9, 3.4), ("hit", "dive", 1.6, .4, 1.2), ("wind", "atlantic", .1, .8, 2.0), ("wind", "hit", 0, .9, 1.4), ("hit", "blow", 0, 1.0, 2.6), ("hit", "blow", 3.4, .4, 1.2), ("wind", "outro", 0, .3, 1.4)]
if __name__ == "__main__": main(sys.modules[__name__])
