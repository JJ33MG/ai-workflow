"""The Sticks, life lessons 3 (29 Dec 2026): "I broke Grandpa's watch."
Who gets it wrong: Finn. Moment: he drops the watch, says "No" when Grandpa asks for it and hides it in his pocket. The pocket gets
longer and heavier every day while Grandpa looks for it, until Finn tells. The watch had stopped thirty years ago: Grandpa wears it
because it was his dad's, and because it is always lunchtime. Lesson, once: "The secret was heavier than the watch."
Mirrored end: the same question, now from Mum about her cake, at night. This time Finn says yes at once; Grandpa shows the watch.
Object: the watch (and the pocket that carries it). Hooks written: 1 "I broke Grandpa's watch." (picked: the event, and the worst
person it can belong to) 2 "Grandpa asked. I said no." 3 "Something in my pocket got heavier every day." 4 "I hid it for a week."
5 "Grandpa's watch is in my pocket. Broken." New: Grandpa (bm_lewis, a British grandpa, Mum's dad), his workshop. No title card, no music."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sets2 import *
DIR = os.environ.get("STICKS_DIR", "/tmp/claude-0/sticks2/s3e3")
VOICES = {"N": ("am_puck", 1.05, 1.38), "FINN": ("am_puck", 1.05, 1.38), "LENA": ("bf_emma", 1.0, 1.0), "GRANDPA": ("bm_lewis", 1.0, .97)}
FACES = {"N": "finn", "FINN": "finn", "LENA": "lena", "GRANDPA": "grandpa"}
LINES = [
    ("n1", "N", [("I broke Grandpa's watch.", .95, 0)]),
    ("g1", "GRANDPA", [("Finn?", .92, .30), ("Have you seen my watch?", .94, 0)]),
    ("f1", "FINN", [("No.", .92, 0)]),
    ("n2", "N", [("It got heavier every day.", .92, 0)]),
    ("g2", "GRANDPA", [("My dad gave me that watch.", .90, 0)]),
    ("f2", "FINN", [("I broke it.", .90, .50), ("And I said no.", .88, 0)]),
    ("g3", "GRANDPA", [("It stopped thirty years ago.", .92, 0)]),
    ("f3", "FINN", [("But you look at it every day!", .84, 0)]),
    ("g4", "GRANDPA", [("Yes.", .92, .35), ("It's always lunchtime.", .92, 0)]),
    ("n3", "N", [("The secret was heavier than the watch.", .87, 0)]),
    ("l1", "LENA", [("Finn?", 1.0, .25), ("Have you seen my cake?", .98, 0)]),
    ("f4", "FINN", [("Yes.", .95, .25), ("We ate it.", .95, 0)]),
    ("g5", "GRANDPA", [("It was lunchtime.", .92, 0)]),
]
def seam(p, side=-1): return p["x"] + p["hx"] + side * 52, p["y"] - 172 + min(0, p["hip"]) * -1       # where the pocket is sewn on
def scrape(sec, seed): n = int(sec * SR); return noise(sec, 250, 1900, seed) * np.sin(np.linspace(0, np.pi, n)) ** .6 * np.interp(np.arange(n), np.linspace(0, n, 9), np.random.default_rng(seed).uniform(.4, 1, 9))
def step_sfx(ts, v=.2): return [(t, thump(20 + i, .13, 80, 420), v) for i, t in enumerate(ts)]
def seat(world_hip, floor, legs):      # hip value so that somebody sits with the hips at world_hip and the feet on floor
    return legs - (floor - world_hip) - 5 + 26
CR = dict(crack=1)

def s1(tm, T, voice):
    hit = .30
    f = Actor("finn", [(.02, dict(Lx=30, Ly=150, Rx=112, Ry=140, lean=17)), (hit + .10, dict(eye=1.35, bo=.9, bi=1.0, smile=-.7, lean=-5, Lx=-136, Ly=-34, Rx=136, Ry=-34, eL=-1, eR=1, gL="open", gR="open", ly=.9, lx=.5)), (1.5, dict(tilt=5)), (2.1, dict(tilt=-3))],
              start=dict(x=440, y=1500, turn=.35, lean=10, smile=-.2, eye=1.2, bi=.6, bo=.7, lx=.7, ly=.6, Lx=36, Ly=96, Rx=98, Ry=92, eL=1, eR=-1, gL="open", gR="open"), blink=False).prepare(T)
    cam = Camera(dict(cx=520, cy=1190, z=1.34), [(.35, dict(z=1.46, cy=1200))])
    def draw(c, t, cm):
        def act(c):
            f.draw(c, t); u = t - hit
            if u < 0: k = (t + .10) / (hit + .10); watch(c, 560 + 78 * k, 1160 + 420 * k * k, 30 + 130 * k, .74)
            else:
                h = 54 * abs(math.sin(min(1, u / .30) * math.pi)) * (u < .30) + 16 * abs(math.sin(clamp((u - .30) / .18) * math.pi)); e = clamp(u / .48)
                floor_watch(c, 638 + 34 * ease(e), 1580 - h, 160 + 190 * ease(e), .74, crack=1, spring=clamp((u - .05) / .16), t=max(0, u - .05))
                if u < .16: burst(c, 640, 1560, 74 + 200 * u, 104 + 330 * u, 200, 340, 7, 8, (255, 250, 230))
        workshop(c, cm, t, act)
    return cam, draw, [(hit, thump(3, .16, 140, 900), .5), (hit + .01, noise(.16, 2600, 8500, 4) * np.linspace(1, 0, int(.16 * SR)) ** 2, .32), (hit + .06, clink(6, .26, 1500), .20), (hit + .32, thump(8, .1, 200, 900), .2)]

def s2(tm, T, voice):
    gr = 1.42
    def draw(c, t, cm):
        def act(c):
            k = ease((t - gr) / .22); up = ease((t - gr - .30) / .30); x, y = 640, 1572; hx, hy = 330 + (x - 62 - 330) * k, 1380 + (y - 40 - 1380) * k
            if up: hx -= 210 * up; hy -= 330 * up
            floor_watch(c, x if not up else hx + 62, y if not up else hy + 40, 350 - 24 * up, .74, sq=.62 + .3 * up, crack=1, spring=1, t=.45 + t)
            if t > gr - .1:
                a = (hx - 230, hy - 210); p = curve([a, (hx - 128, hy - 92), (hx, hy)]); c.drawPath(p, pen(13)); hand(c, (hx, hy), .62, "open" if t < gr + .22 else "fist", 1, None, 1.0)
        workshop(c, cm, t, act)
    cam = Camera(dict(cx=628, cy=1540, z=2.7), [(.1, dict(z=2.95))])
    return cam, draw, step_sfx((.42, .82, 1.22), .42) + [(gr + .2, rustle(.2, 5), .2)]
def rustle(sec, seed): n = int(sec * SR); a = noise(sec, 1800, 9000, seed); g = np.interp(np.arange(n), np.linspace(0, n, 14), np.random.default_rng(seed).uniform(.15, 1, 14)); return a * g * np.minimum(1, np.minimum(np.arange(n), np.arange(n)[::-1]) / 400)

def s3(tm, T, voice):
    a, b = tm["g1#"]; q, e = tm["f1"]; inn = .34
    f = Actor("finn", [(.04, dict(wL=1)), (inn + .16, dict(gL="rest")), (inn + .1, dict(turn=.45, lx=.9, ly=-.6, eye=1.2)), (b[1] - .1, dict(lx=.2, ly=.6, bi=1.1)), (q - .12, dict(lx=.9, ly=-.6, smile=.35)), (e + .3, dict(smile=-.3, lx=-.3, ly=.8))],
              start=dict(x=290, y=1500, turn=.2, lean=2, eye=1.2, bi=.9, bo=.5, smile=-.3, lx=.8, ly=-.2, Lx=-116, Ly=70, wLx=226, wLy=1330, eL=1, gL="fist", Rx=62, Ry=136, eR=-1),
              post=lambda t, p: p.update(turn=p["turn"] - .34 * math.sin((t - q + .05) * 11) * (q - .05 < t < q + .52)), blink=False); f.voice = voice("f1"); f.prepare(T)
    g = Actor("grandpa", [(.12, dict(x=(706, .95))), (a[0] + .1, dict(lx=-.7, ly=.5)), (b[0] - .1, dict(Lx=-128, Ly=96, Rx=-66, Ry=62, gR="point", ly=.8)), (b[0] + .5, dict(ly=.4, lx=-.9, tilt=-4)), (b[0] + .32, dict(Ry=80)), (b[0] + .5, dict(Ry=58)), (b[0] + .68, dict(Ry=80)), (b[0] + .86, dict(Ry=58)), (e + .1, dict(tilt=5, bi=.8, smile=-.2))],
              start=dict(x=1060, y=1494, turn=-.45, smile=.25, bi=.4, bo=.3, lx=-.6, ly=.3, Lx=-60, Ly=176, eL=1, gL="fist", Rx=60, Ry=180, eR=-1), post=lambda t, p: walk(p, 1060, 92) if t < 1.6 else None, phase=.3); g.voice = voice("g1"); g.prepare(T)
    cam = Camera(dict(cx=360, cy=1180, z=1.62), [], cuts=[(.62, dict(cx=520, cy=1060, z=1.18)), (q - .22, dict(cx=478, cy=1120, z=1.38))])
    def draw(c, t, cm):
        def act(c):
            g.draw(c, t); r = f.draw(c, t, defer="L"); k = clamp((t - inn) / .14); A = seam(r["pose"])
            if t < inn: h = r["L"]; watch(c, h[0] - 4, h[1] + 14, 20, .52, crack=1)
            else: pocket(c, A, (A[0] - 12, A[1] + 34 + 44 * k + 6 * math.sin(t * 9) * math.exp(-(t - inn) * 3)), .74 * (.5 + .5 * k), t=t)
            r["arm"](c)
        workshop(c, cm, t, act)
    return cam, draw, [(inn - .1, rustle(.24, 6), .3)] + step_sfx((.30, .62, .94), .3)

def hunch(p, t, w):      # carrying something heavy: pulled down on one side, breathing hard
    p["lean"] -= w + 1.6 * math.sin(t * 5.2); p["nod"] += 5 + 3 * math.sin(t * 5.2)
def s4(tm, T, voice):
    f = Actor("finn", [(.9, dict(lx=-.4, ly=.9)), (1.5, dict(lx=.9, ly=0))], start=dict(x=300, y=1540, turn=.35, bi=1.0, bo=-.1, smile=-.45, lx=.9, ly=.1, Lx=-64, Ly=128, Rx=70, Ry=128, eL=1, eR=-1, tilt=2), post=lambda t, p: hunch(p, t, 7)).prepare(T)
    g = Actor("grandpa", [(.5, dict(Rx=150, tilt=10)), (1.05, dict(Rx=186, tilt=4)), (1.6, dict(Rx=150, tilt=9))],
              start=dict(x=590, y=1520, turn=.45, lean=24, tilt=6, smile=-.1, bi=.5, bo=.4, lx=.8, ly=.8, wL=1, wLx=740, wLy=1500, eL=1, gL="rest", Rx=170, Ry=170, eR=1, gR="fist", **kneel(1)), held={"R": lambda c: torch(c, 72, 0, -14, .92, 230)}, phase=.4).prepare(T)
    cam = Camera(dict(cx=596, cy=1150, z=1.12), [(.1, dict(z=1.17))])
    def draw(c, t, cm):
        def act(c):
            g.draw(c, t); r = f.draw(c, t, defer="L"); A = seam(r["pose"]); pocket(c, A, (A[0] - 20 + 5 * math.sin(t * 2.6), A[1] + 112), .9, t=t); r["arm"](c)
        living(c, cm, t, act, warm=.8)
    return cam, draw, [(.5, scrape(.4, 3), .10), (1.5, scrape(.35, 4), .08)]
def s5(tm, T, voice):
    f = Actor("finn", [(.8, dict(lx=-.2, ly=.9)), (1.3, dict(lx=.9, ly=-.2))], start=dict(x=300, y=1530, turn=.35, bi=1.1, bo=-.2, smile=-.6, lx=.9, ly=-.1, wL=1, wLx=222, wLy=1386, eL=1, gL="fist", Rx=66, Ry=120, eR=-1, tilt=4), post=lambda t, p: hunch(p, t, 12)).prepare(T)
    sh = lambda t: 13 * math.sin(t * 24) * (.25 < t < 1.0)
    g = Actor("grandpa", [(1.05, dict(Lx=-118, Ly=-8, lean=3, tilt=-5, eye=1.15, ly=-.1))], start=dict(x=740, y=1500, turn=-.4, tilt=3, smile=-.15, bi=.5, bo=.5, lx=-.8, ly=.3, Lx=-150, Ly=36, eL=-1, gL="fist", Rx=60, Ry=172, eR=-1), post=lambda t, p: p.update(Ly=p["Ly"] + sh(t)), phase=.2).prepare(T)
    cam = Camera(dict(cx=520, cy=1090, z=1.22), [(.1, dict(z=1.28))])
    def draw(c, t, cm):
        def act(c):
            r = g.draw(c, t, defer="L"); h = r["L"]; c.save(); c.translate(h[0] - 22, h[1] + 4); k = ease((t - 1.05) / .25); c.rotate(180 - 118 * k); c.scale(1.5, 1.5); shoe(c, 0, 14, -1, (214, 70, 60)); c.restore(); r["arm"](c)
            r = f.draw(c, t, defer="L"); A = seam(r["pose"]); pocket(c, A, (A[0] - 26 + 4 * math.sin(t * 2.6), A[1] + 158), 1.12, t=t); r["arm"](c)
        hallway(c, cm, t, act)
    return cam, draw, [(.28 + i * .13, thump(40 + i, .07, 300, 1400), .13) for i in range(6)]
def s6(tm, T, voice):
    x0 = 350; W_ = lambda t: x0 + 92 * t + 15 * math.sin(t * 5.6)
    def tr(t, p): p["x"] = W_(t); walk(p, x0, 54, 20); p["lean"] += 5 * math.sin(t * 5.6); p["nod"] += 5 * abs(math.sin(t * 2.8))
    f = Actor("finn", [(1.0, dict(lx=.6, ly=-.6)), (1.7, dict(lx=.3, ly=.6))], start=dict(x=x0, y=1560, turn=.5, lean=19, bi=1.2, bo=-.3, smile=-.8, lx=.4, ly=.5, Lx=-108, Ly=132, Rx=-60, Ry=146, eL=1, eR=1, gL="fist", gR="fist", tilt=-6), post=tr, blink=False).prepare(T)
    g = Actor("grandpa", [(.6, dict(lean=14, tilt=9)), (1.3, dict(lean=6, tilt=-5, bi=.9, smile=-.4))], start=dict(x=760, y=1420, turn=.45, lean=10, smile=0, bi=.4, bo=.5, lx=.7, ly=.8, Lx=70, Ly=110, eL=1, gL="rest", Rx=172, Ry=22, eR=1, gR="fist"), phase=.5).prepare(T)
    cam = Camera(dict(cx=596, cy=1100, z=1.10), [(.1, dict(z=1.15, cx=610))])
    def draw(c, t, cm):
        def act(c):
            r = g.draw(c, t, defer="R"); h = r["R"]; shape(c, oval(h[0] + 26, h[1] + 22, 74, 15), (212, 84, 72)); c.drawCircle(h[0] + 26, h[1] + 3, 9, fill(INK)); r["arm"](c)
            r = f.draw(c, t, defer="L"); A = seam(r["pose"]); X = W_(max(0, t - .10)) - 186; c.drawOval(skia.Rect.MakeLTRB(X - 80, 1548, X + 70, 1584), soft((40, 18, 44), 130, 9)); pocket(c, A, (X, 1524 - 4 * abs(math.sin(t * 5.6))), 1.45, t=t); r["arm"](c)
        kitchen(c, cm, t, act, tbl=False, warm=.7)
    return cam, draw, [(.1 + i * .56, scrape(.42, 12 + i), .26) for i in range(int((T - .1) / .56))]

def sofa_gr(x, **kw): return dict(x=x, y=1400, hip=seat(1204, 1400, 314), fLx=-132, fRx=-74, kL=1, kR=1, sit=1, **kw)
def s7(tm, T, voice):
    a, b = tm["g2"]
    g = Actor("grandpa", [(a - .5, dict(ly=.9)), (a + .7, dict(lx=.5, ly=-.2)), (b - .2, dict(ly=.8, lx=-.1, bi=1.0)), (b + .3, dict(lid=.25, smile=-.3))],
              start=sofa_gr(610, turn=-.18, smile=-.35, bi=.9, bo=-.1, lx=-.2, ly=.7, Lx=-34, Ly=176, eL=1, gL="rest", Rx=-8, Ry=150, eR=-1, gR="rest", tilt=-3, nod=6), post=lambda t, p: p.update(Rx=p["Rx"] + 13 * math.sin(t * 4.4)), phase=.3); g.voice = voice("g2"); g.prepare(T)
    f = Actor("finn", [(a + .4, dict(lx=1)), (b - .1, dict(lx=-.5, ly=.9, tilt=-6, bi=1.2)), (b + .5, dict(nod=10))],
              start=dict(x=300, y=1330, hip=58, sit=1, fLx=-36, fRx=36, kL=1, kR=-1, turn=.3, bi=1.0, bo=-.2, smile=-.5, lx=.8, ly=-.4, Lx=-70, Ly=128, eL=1, Rx=52, Ry=130, eR=-1), post=lambda t, p: hunch(p, t, 6), blink=False).prepare(T)
    cam = Camera(dict(cx=460, cy=1110, z=1.36), [(.2, dict(z=1.48))])
    def draw(c, t, cm):
        def act(c):
            g.draw(c, t); r = f.draw(c, t, defer="L"); c.drawOval(skia.Rect.MakeLTRB(80, 1470, 260, 1510), soft((40, 18, 44), 150, 9)); pocket(c, (238, 1206), (172, 1452), 1.5, t=t); r["arm"](c)
        living(c, cm, t, act, warm=.2)
    return cam, draw, []

def s8(tm, T, voice):
    a, b = tm["f2#"]; pop = a[0] - .75
    f = Actor("finn", [(.30, dict(lean=11, wLy=1330)), (.62, dict(lean=-3, wLy=1352)), (.86, dict(lean=13, wLy=1312)), (pop, dict(wL=0, wR=0, Lx=98, Ly=74, Rx=134, Ry=70, eL=1, eR=-1, lean=6, turn=.45, lx=.5, ly=.3, smile=-.4, eye=1.1)), (a[0] - .1, dict(lx=.9, ly=-.5)), (a[1] + .1, dict(ly=.7, lx=.3)), (b[0], dict(lx=.9, ly=-.5, bi=1.3)), (b[1] + .1, dict(ly=.8, nod=8, tilt=-5))],
              start=dict(x=330, y=1540, turn=-.2, lean=0, bi=.7, bo=-.5, smile=-.7, lx=-.7, ly=.9, wL=1, wLx=250, wLy=1356, wR=1, wRx=296, wRy=1356, eL=1, eR=1, gL="fist", gR="fist")); f.voice = voice("f2"); f.prepare(T)
    g = Actor("grandpa", [(.4, dict(lx=-.9, ly=.4)), (pop + .12, dict(bo=.9, eye=1.15, ly=.5)), (b[1], dict(bi=.8, bo=.5, eye=1, tilt=-4))],
              start=sofa_gr(690, turn=-.4, smile=0, bi=.6, bo=.3, lx=-.7, ly=.5, Lx=-46, Ly=172, eL=1, Rx=34, Ry=172, eR=-1), phase=.3).prepare(T)
    cam = Camera(dict(cx=460, cy=1150, z=1.32), [(a[0] - .3, dict(cx=440, cy=1130, z=1.52))])
    def draw(c, t, cm):
        def act(c):
            g.draw(c, t); r = f.draw(c, t, defer="L"); A = seam(r["pose"]); u = t - pop
            if u < 0: B = (208 + 3 * math.sin(t * 40), 1522 - 26 * max(0, math.sin(t * 7)) * (t > .25)); pocket(c, A, B, 1.45 - .3 * clamp((t - pop + .3) / .3), t=t); r["arm"](c)
            else:
                w = math.exp(-u * 5) * math.sin(u * 34); pocket(c, A, (A[0] - 8 + 26 * w, A[1] + 30 + 22 * abs(w)), .34, t=t); hx, hy = (r["L"][0] + r["R"][0]) / 2, (r["L"][1] + r["R"][1]) / 2; watch(c, hx + 34, hy - 58, 24, .56, crack=1); r["arm"](c); hand(c, r["R"], -1.9, "fist", 1, None, .94)
                if u < .2: burst(c, A[0] - 10, A[1] + 50, 60 + 200 * u, 90 + 320 * u, 90, 270, 7, 8, (255, 250, 230))
        living(c, cm, t, act, warm=.4)
    return cam, draw, [(.28, scrape(.3, 21), .26), (.80, scrape(.34, 22), .32), (pop, thump(9, .16, 160, 1100), .5), (pop + .02, whoosh(.2, 6, 500, 2800), .25)]

def s9(tm, T, voice):
    a, b = tm["g3"]; c1, c2 = .85, a - .25
    g = Actor("grandpa", [(c2 - .05, dict(lx=-.7, ly=.1, bi=.6, bo=.6, smile=.35)), (a + .4, dict(tilt=-5)), (b, dict(smile=.6, lid=.1))],
              start=sofa_gr(600, turn=-.3, smile=-.05, bi=.9, bo=.5, lx=-.2, ly=1, nod=8, Lx=-66, Ly=158, eL=1, gL="open", Rx=10, Ry=158, eR=-1, gR="fist", tilt=-4)); g.voice = voice("g3"); g.prepare(T)
    cam = Camera(dict(cx=560, cy=1030, z=1.72), [(.05, dict(z=1.8))], cuts=[(c1, dict(cx=540, cy=1000, z=1.5)), (c2, dict(cx=552, cy=985, z=1.95))])
    def draw(c, t, cm):
        def act(c):
            if c1 <= t < c2:       # the watch in his palm: twelve o'clock, and nothing moves
                p = curve([(1180, 1400), (960, 1230), (720, 1112)]); tube(c, p, 96, SPEC["grandpa"]["shirt"], 8); c.drawPath(part(p, .86, 1), pen(108, dark(SPEC["grandpa"]["shirt"], .34))); hand(c, (668, 1090), -2.86, "open", 1, None, 7.4, 1.5); watch(c, 556, 1016, -10, 1.75, crack=1); return
            r = g.draw(c, t, defer="R"); x, y = (r["L"][0] + r["R"][0]) / 2, r["L"][1]; watch(c, x, y - 16, -8, .52, crack=1); r["arm"](c); hand(c, r["L"], -.9, "fist", 1, None, 1.06)
        living(c, cm, t, act, warm=.6)
    return cam, draw, []

def worn(k=.40, **kw): return lambda c: watch(c, -62 * k - 15, 0, 0, k, strap=2, crack=1, dial=66, **kw)
def s10(tm, T, voice):
    a, b = tm["f3"]; q = tm["g4#"]; cu = q[1][0] - .12
    f = Actor("finn", [(a - .1, dict(Lx=-46, Ly=52, Rx=128, Ry=40, gR="open", bo=.9, lean=7)), (b + .1, dict(Rx=70, Ry=124, lean=2)), (q[1][1] - .1, dict(smile=.9, bi=.2, tilt=6))],
              start=dict(x=290, y=1540, turn=.45, lean=3, bi=.9, bo=.4, smile=-.1, lx=.9, ly=-.3, eye=1.15, Lx=-62, Ly=126, eL=1, Rx=66, Ry=126, eR=-1)); f.voice = voice("f3"); f.prepare(T)
    g = Actor("grandpa", [(q[0][0] - .1, dict(tilt=5, smile=.7)), (q[1][0] - .25, dict(Lx=-150, Ly=22, ly=.5, lx=-.6)), (q[1][0] + .5, dict(lx=-.8, ly=.2, tilt=-4)), (q[1][1], dict(smile=1, bi=.2))],
              start=sofa_gr(690, turn=-.4, smile=.4, bi=.4, bo=.5, lx=-.7, ly=.4, Lx=-70, Ly=138, eL=-1, gL="fist", Rx=40, Ry=170, eR=-1), held={"L": worn(.46)}, phase=.3); g.voice = voice("g4"); g.prepare(T)
    cam = Camera(dict(cx=480, cy=1130, z=1.34), [(.1, dict(z=1.4))], cuts=[(cu, dict(cx=556, cy=1060, z=1.5))])
    def draw(c, t, cm):
        def act(c): r = g.draw(c, t, defer="L"); f.draw(c, t); r["arm"](c)
        living(c, cm, t, act, warm=.85)
    return cam, draw, []

def s11(tm, T, voice):
    a, b = tm["n3"]; pl = .55; cut = 1.62; hop = lambda t: (t - cut - .12) % .62 / .62 if t > cut + .12 else 0
    def bounce(t, p):
        h = hop(t); y = 92 * math.sin(math.pi * clamp(h / .72)); p["y"] -= y; p["air"] = y; p["hip"] += 22 * (h > .72) * math.sin(math.pi * (h - .72) / .28); p["fLx"] -= 10 * (y > 5); p["fRx"] += 14 * (y > 5); p["Ly"] -= .7 * y; p["Ry"] -= .7 * y
    f = Actor("finn", [], start=dict(x=300, y=1550, turn=.3, bi=.1, bo=.8, smile=.95, lx=.5, ly=-.2, Lx=-126, Ly=48, Rx=126, Ry=44, eL=1, eR=-1, gL="open", gR="open"), post=bounce, blink=False).prepare(T)
    g = Actor("grandpa", [(cut + .4, dict(ly=.1)), (b, dict(tilt=-6))], start=sofa_gr(710, turn=-.4, smile=.9, bi=.2, bo=.5, lx=-.8, ly=.1, Lx=-96, Ly=112, eL=-1, gL="fist", Rx=34, Ry=172, eR=-1), held={"L": worn(.46, plaster=1)}, phase=.3).prepare(T)
    cam = Camera(dict(cx=540, cy=960, z=1.45), [(.05, dict(z=1.55))], cuts=[(cut, dict(cx=480, cy=1130, z=1.3))])
    def draw(c, t, cm):
        def act(c):
            if t < cut:            # Finn mends the glass with his best plaster
                p = curve([(1130, 1330), (870, 1150), (640, 1010), (420, 850)]); q = part(p, 0, .80); tube(c, part(p, 0, .52), 128, SPEC["grandpa"]["shirt"], 8); c.drawPath(part(p, .47, .54), pen(142, dark(SPEC["grandpa"]["shirt"], .34))); c.drawPath(part(p, .54, .84), pen(40)); hand(c, (520, 926), -2.45, "fist", -1, None, 4.4, 2.4)
                k = clamp((t - pl + .3) / .3); on = t >= pl; watch(c, 640, 1006, 32, 1.75, crack=1, plaster=1 if on else 0, strap=2); d = 0 if on and t < pl + .22 else 1
                off = (1 - ease(k)) if not on else ease((t - pl - .22) / .3); hx, hy = 560 - 250 * off, 1110 + 330 * off
                if not on: plaster_strip(c, hx + 100, hy - 56, 12, 1.75)
                c.drawPath(curve([(hx - 330, hy + 420), (hx - 150, hy + 210), (hx, hy)]), pen(36)); hand(c, (hx, hy), -.75, "point", 1, None, 3.0, 3.4); return
            r = g.draw(c, t, defer="L"); r["arm"](c); r = f.draw(c, t, defer="L"); A = seam(r["pose"]); h = hop(t); fl = 20 * math.sin(h * 2 * math.pi)       # the pocket, empty and inside out
            shape(c, curve([(A[0] - 20, A[1] - 2), (A[0] + 20, A[1] - 2), (A[0] + 17, A[1] + 36), (A[0] - 6 - fl * .4, A[1] + 58 + fl), (A[0] - 28 - fl * .5, A[1] + 36 + fl * .6)], True), (250, 246, 238), ol=5); r["arm"](c)
        living(c, cm, t, act)
    return cam, draw, [(pl, thump(5, .1, 300, 1500), .3)] + [(cut + .12 + .62 * i + .45, thump(30 + i, .14, 80, 420), .32) for i in range(int((T - cut - .5) / .62))]

def s12(tm, T, voice):
    a, b = tm["l1#"]; y1, y2 = tm["f4#"]; q = tm["g5"]
    m = Actor("lena", [(.05, dict(x=(878, .7))), (b[0], dict(tilt=-5)), (y2[1] - .1, dict(eye=1.2, bo=.8, smile=-.1)), (q[1] + .15, dict(lx=-.9, ly=-.9, tilt=6)), (q[1] + .75, dict(lx=-.8, ly=.1, tilt=-4, lid=.12, bi=1.0, bo=.6, smile=.55))],
              start=dict(x=1120, y=1486, turn=-.45, smile=-.1, bi=1.3, bo=.4, lx=-.8, ly=.3, Lx=-128, Ly=128, eL=-1, gL="open", Rx=78, Ry=206, eR=-1), post=lambda t, p: walk(p, 1120, 84) if t < 1.3 else None); m.voice = voice("l1"); m.prepare(T)
    f = Actor("finn", [(a[0], dict(turn=.45, lx=.9, ly=-.5, eye=1.2)), (y1[0] - .12, dict(Rx=112, Ry=-96, gR="open", smile=.6, eR=1)), (y2[1] + .1, dict(lx=.7, ly=-.7, smile=.8)), (q[1], dict(smile=.95, Rx=66, Ry=124, eR=-1))],
              start=dict(x=205, y=1530, turn=.2, smile=.4, bi=.3, bo=.6, lx=.3, ly=.2, Lx=-64, Ly=128, eL=1, Rx=66, Ry=124, eR=-1), blink=False); f.voice = voice("f4"); f.prepare(T)
    g = Actor("grandpa", [(a[0] + .1, dict(lx=.9, ly=-.2, eye=1.15)), (y1[0], dict(lx=-.7, ly=.5)), (q[0] - .35, dict(turn=.4, lx=.7, ly=.4, Lx=-128, Ly=20, eL=-1, gL="fist")), (q[0] + .2, dict(lx=.9, ly=-.1)), (q[1], dict(smile=1, bi=.1))],
              start=dict(x=490, y=1494, turn=.3, smile=.3, bi=.3, bo=.6, lx=-.2, ly=.3, Lx=-60, Ly=170, eL=1, gL="fist", Rx=60, Ry=178, eR=-1), held={"L": worn(.54, plaster=1)}, phase=.3); g.voice = voice("g5"); g.prepare(T)
    cam = Camera(dict(cx=528, cy=1030, z=1.05), [(.1, dict(z=1.08))], cuts=[(y1[0] - .15, dict(cx=372, cy=1060, z=1.30)), (q[0] - .2, dict(cx=402, cy=880, z=1.72)), (q[1] + .1, dict(cx=524, cy=1010, z=1.10))])
    def draw(c, t, cm):
        def act(c):
            r = m.draw(c, t, defer="L"); h = r["L"]; r["arm"](c); cake_plate(c, h[0] - 14, h[1] - 20, .86); r = g.draw(c, t); cream(c, r, "grandpa"); r = f.draw(c, t); cream(c, r, "finn")
        workshop(c, cm, t, act, night=True)
    return cam, draw, step_sfx((.22, .50, .76), .28)

SHOTS = [Shot(["n1"], s1, .16, .95), Shot([], s2, 0, 2.1), Shot(["g1", "f1"], s3, 1.15, .85, .55), Shot(["n2"], s4, .20, .35), Shot([], s5, 0, 1.75), Shot([], s6, 0, 2.6),
         Shot(["g2"], s7, .75, 1.15), Shot(["f2"], s8, 2.0, .95), Shot(["g3"], s9, 2.4, .55), Shot(["f3", "g4"], s10, .15, .85, .30), Shot(["n3"], s11, .75, 1.35), Shot(["l1", "f4", "g5"], s12, .55, 1.75, .45)]
if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "sheet":          # sheet OUT t t t ... : stills, tiled (3 or fewer = large)
        from PIL import Image
        ts = [float(x) for x in a[2:]]; ims = still(DIR, LINES, SHOTS, VOICES, FACES, ts, a[1]); w = 330 if len(ims) > 3 else 700; n = min(len(ims), 7 if len(ims) > 3 else 3); h = w * 16 // 9
        out = Image.new("RGB", (n * w, h * ((len(ims) + n - 1) // n)))
        for i, im in enumerate(ims): out.paste(im.resize((w, h), Image.LANCZOS), (i % n * w, i // n * h))
        out.save(a[1], quality=90)
    else: build(DIR, LINES, SHOTS, VOICES, FACES, a[0] if a else f"{DIR}/s3e3.mp4")
