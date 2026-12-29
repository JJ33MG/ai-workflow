"""The Sticks, life lessons 2 (29 Dec 2026): "Dad laughed at my drawing."
Who gets it wrong: Dad. Moment: Finn drew something, Dad laughs and calls it a nice potato; Finn is too hurt to say what it is and
says yes. The viewer can see the orange cap on the potato; Dad can not, until Mia says so. He says sorry and draws Finn: that one
is a pineapple. Lesson, once: "Now we ask first." Mirrored end: both hang on the wall, and Mum guesses.
Object: the drawing. Hooks written: 1 "Dad laughed at my drawing." (picked: event and a sting in one second) 2 "Dad called my drawing a
potato. It was him." (gives the turn away) 3 "I drew my dad. He said: nice potato." 4 "My dad did not know he was the potato."
5 "I will never draw again." Run: see LIFE_LESSONS.md. No title card, no music."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sets2 import *
DIR = os.environ.get("STICKS_DIR", "/tmp/claude-0/sticks2/s3e2")
VOICES = {"N": ("am_puck", 1.05, 1.38), "FINN": ("am_puck", 1.05, 1.38), "LENA": ("bf_emma", 1.0, 1.0), "ROB": ("am_michael", 1.0, .94), "MIA": ("af_heart", 1.05, 1.15)}   # the cast of sticks_kit.py
FACES = {"N": "finn", "FINN": "finn", "LENA": "lena", "ROB": "rob", "MIA": "mia"}
LINES = [
    ("n1", "N", [("Dad laughed at my drawing.", .95, 0)]),
    ("r1", "ROB", [("Ha! Nice potato!", 1.0, 0)]),
    ("n2", "N", [("It was not a potato.", .90, 0)]),
    ("f1", "FINN", [("Yes.", .90, .45), ("A potato.", .88, 0)]),
    ("n3", "N", [("I put my crayons away too.", .92, 0)]),
    ("m1", "MIA", [("Dad?", .95, .55), ("Potatoes don't wear hats.", .92, 0)]),
    ("r2", "ROB", [("Oh no.", .88, 0)]),
    ("r3", "ROB", [("I laughed before I looked.", .90, .45), ("I'm sorry, Finn.", .86, 0)]),
    ("n4", "N", [("Then he drew me.", .92, 0)]),
    ("f2", "FINN", [("What is it?", .92, 0)]),
    ("r4", "ROB", [("It's you.", .92, 0)]),
    ("n5", "N", [("Now we ask first.", .90, 0)]),
    ("l1", "LENA", [("Oh, how lovely!", .98, .30), ("A potato and a pineapple!", .95, 0)]),
]
SIT = dict(sit=1, y=1500, hip=132, fLx=92, fRx=128, kL=-1, kR=-1)
SITL = dict(sit=1, y=1500, hip=132, fLx=-128, fRx=-92, kL=1, kR=1)
def rustle(sec, seed): n = int(sec * SR); a = noise(sec, 1800, 9000, seed); g = np.interp(np.arange(n), np.linspace(0, n, 14), np.random.default_rng(seed).uniform(.15, 1, 14)); return a * g * np.minimum(1, np.minimum(np.arange(n), np.arange(n)[::-1]) / 400)
def chuckle(t, f=6.2): return .30 + .62 * abs(math.sin(t * math.pi * f / 2))

def s1(tm, T, voice):
    d = Actor("rob", [(.5, dict(lean=13, tilt=8)), (1.1, dict(lean=4, tilt=-4)), (1.7, dict(lean=12, tilt=7))],
              start=dict(x=690, y=1500, turn=-.45, joy=1, smile=.8, lean=5, Rx=30, Ry=138, eR=-1, gR="open", Lx=-158, Ly=84, eL=-1, gL="fist"),
              post=lambda t, p: p.update(open=chuckle(t), wide=.4, Ly=p["Ly"] + 5 * math.sin(t * 19), nod=p["nod"] + 6 * abs(math.sin(t * 9.7)), hip=7 * abs(math.sin(t * 9.7)))).prepare(T)
    f = Actor("finn", [(.42, dict(smile=.2, bi=.4)), (.75, dict(smile=-.4, bi=1.0, bo=.1, Lx=-66, Ly=128, Rx=62, Ry=124, eR=-1, gL="rest", gR="rest", lean=-3)), (1.5, dict(ly=.8, lx=.3, tilt=6, nod=6))],
              start=dict(x=270, y=1500, turn=.5, smile=.75, lx=.8, ly=-.7, bi=.5, bo=.6, Lx=-104, Ly=58, eL=1, Rx=104, Ry=52, eR=-1, gL="open", gR="open", eye=1.1), phase=.4).prepare(T)
    cam = Camera(dict(cx=510, cy=1060, z=1.24), [(.2, dict(z=1.32, cy=1045))])
    def draw(c, t, cm):
        def act(c): f.draw(c, t); r = d.draw(c, t, defer="L"); h = r["L"]; paper(c, h[0] - 84, h[1] - 74, -5 + 2 * math.sin(t * 19), .92, sheet_dad, bend=4 * math.sin(t * 17)); r["arm"](c)
        living(c, cm, t, act)
    return cam, draw, [(.05, rustle(.35, 3), .16)]

def s2(tm, T, voice):
    a, b = tm["r1"]
    d = Actor("rob", [(a + .32, dict(lean=-4, tilt=-6, Rx=-96, Ry=84, gR="point", eR=-1)), (b, dict(lean=6, tilt=5))],
              start=dict(x=650, y=1500, turn=-.35, smile=.9, lean=7, bi=.2, bo=.7, joy=0, Rx=86, Ry=120, eR=-1, gR="open", Lx=-164, Ly=70, eL=-1, gL="fist", lx=-.6, ly=.2)); d.voice = voice("r1"); d.prepare(T)
    k = b - .28
    cam = Camera(dict(cx=560, cy=900, z=1.62), [(.1, dict(z=1.72))], cuts=[(k, dict(cx=402, cy=868, z=2.6))])
    def draw(c, t, cm):
        def act(c): r = d.draw(c, t, defer="L"); h = r["L"]; paper(c, h[0] - 84, h[1] - 74, -4, .92, sheet_dad); r["arm"](c)
        living(c, cm, t, act)
    return cam, draw, []

def s3(tm, T, voice):
    a, b = tm["n2"]
    f = Actor("finn", [(a + .15, dict(ly=.8, lx=.2)), (b - .25, dict(lx=0, ly=0, turn=0, tilt=-3, bi=.7, lid=.12)), (b + .25, dict(smile=-.55))],
              start=dict(x=520, y=1500, turn=.35, smile=-.4, bi=1.0, bo=-.1, lx=.7, ly=-.6, Lx=-68, Ly=136, Rx=68, Ry=136, tilt=5), blink=False).prepare(T)
    cam = Camera(dict(cx=530, cy=1100, z=1.75), [(.1, dict(z=1.95, cy=1085))])
    return cam, lambda c, t, cm: living(c, cm, t, lambda c: f.draw(c, t), warm=.7), []

def s4(tm, T, voice):
    a, b = tm["f1#"]; pat = a[1] + .12
    f = Actor("finn", [(a[0] - .1, dict(ly=-.7, lx=.8)), (a[1] + .1, dict(lx=0, ly=.7)), (b[0] - .05, dict(lx=.7, ly=-.5, smile=.25)), (b[1] + .15, dict(smile=-.45, ly=.9, lx=-.1, nod=8, tilt=-5))],
              start=dict(x=390, y=1500, turn=.45, smile=.1, bi=.9, bo=-.1, lx=.5, ly=.4, Lx=-26, Ly=112, eL=1, Rx=40, Ry=118, eR=-1, gL="fist", gR="fist", tilt=4),
              post=lambda t, p: p.update(nod=p["nod"] + 9 * max(0, math.sin((t - pat - .2) * 15)) * (pat + .2 < t < pat + 1.05))); f.voice = voice("f1"); f.prepare(T)
    d = Actor("rob", [(pat - .25, dict(wL=1, wLy=905)), (pat + 1.1, dict(wLy=860)), (pat + 1.3, dict(wL=0, Lx=-110, Ly=130))],
              start=dict(x=740, y=1492, turn=-.45, smile=.75, joy=1, lean=-7, Rx=88, Ry=170, eR=-1, Lx=-104, Ly=150, eL=1, gL="open", wLx=425, wLy=840), post=lambda t, p: p.update(wLy=p["wLy"] + 9 * math.sin((t - pat - .2) * 15) * (pat + .2 < t < pat + 1.05)), phase=.7).prepare(T)
    cam = Camera(dict(cx=530, cy=1080, z=1.36), [(b[0] - .1, dict(cx=490, cy=1022, z=1.43))])
    def draw(c, t, cm):
        def act(c):
            q = d.draw(c, t, defer="L"); r = f.draw(c, t, defer="L"); hx, hy = (r["L"][0] + r["R"][0]) / 2, (r["L"][1] + r["R"][1]) / 2; paper(c, hx, hy + 8, 3, .60, sheet_dad); r["arm"](c); hand(c, r["R"], -2.4, "fist", 1, None, .94); q["arm"](c)
        living(c, cm, t, act, warm=.8)
    return cam, draw, [(pat + .2, noise(.8, 500, 2600, 4) * np.abs(np.sin(np.arange(int(.8 * SR)) / SR * 15)) ** 2, .10)]

def s5(tm, T, voice):
    cr, dr = 1.15, 1.95; fall = .34
    f = Actor("finn", [(.55, dict(ly=.95)), (cr, dict(Lx=-60, Ly=108, Rx=-26, Ry=112, bi=1.1, smile=-.7, nod=6)), (cr + .2, dict(Lx=-46, Rx=-40)), (cr + .45, dict(gL="fist", Rx=60, Ry=130)), (dr - .45, dict(wL=1, wLx=322, wLy=1236, gL="fist", eL=1)), (dr, dict(gL="open")), (dr + .55, dict(wL=0, Lx=-64, Ly=134, gL="rest", nod=12, tilt=-7, lean=-2, ly=1))],
              start=dict(x=500, y=1500, turn=-.5, lx=-.4, ly=.7, bi=.9, bo=-.2, smile=-.4, Lx=-76, Ly=98, eL=1, Rx=-8, Ry=104, eR=1, gL="fist", gR="fist", tilt=-3, wLx=322, wLy=1236)).prepare(T)
    cam = Camera(dict(cx=430, cy=1140, z=1.42), [(.2, dict(z=1.5)), (dr, dict(cx=410, cy=1200, z=1.56))])
    def draw(c, t, cm):
        def act(c):
            basket(c, 318, 1520); u = t - dr
            if u >= 0: k = min(1, u / fall); paper_ball(c, 318 + 5 * k, 1262 + (1428 - 1262) * k * k, 60 * k, .92)
            basket(c, 318, 1520, True); r = f.draw(c, t, defer="L"); mx, my = (r["L"][0] + r["R"][0]) / 2, (r["L"][1] + r["R"][1]) / 2
            if t < cr + .42:
                k = ease((t - cr) / .40); w = math.sin(t * 40) * 3 * (t > cr); paper(c, mx - 6, my - 10 * k, w, .60 - .26 * k, sheet_dad, folds=k, sq=1 - .25 * k); r["arm"](c)
            elif t < dr: h = r["L"]; paper_ball(c, h[0] - 6, h[1] + 14, 0, .92); r["arm"](c)
            else: r["arm"](c)
        hallway(c, cm, t, act, warm=.35)
    return cam, draw, [(cr, rustle(.5, 8), .42), (dr + fall, noise(.12, 500, 3600, 9) * np.linspace(1, 0, int(.12 * SR)), .30), (dr + fall + .02, thump(6, .14, 120, 600), .22)]

def s6(tm, T, voice):
    a, b = tm["n3"]; cl = a + .75; ps = b + .10
    f = Actor("finn", [(cl - .3, dict(wRy=1424, gR="open")), (cl - .02, dict(wRy=1463)), (ps - .2, dict(wRx=590, wRy=1505, gR="open", lean=8)), (ps + .1, dict(wRx=640, lean=14)), (ps + .65, dict(wR=0, Rx=66, Ry=96, lean=2, nod=9, gR="rest", tilt=6, lx=.2, ly=.9))],
              start=dict(x=490, turn=.45, lx=.5, ly=.9, bi=1.0, bo=-.2, smile=-.5, Lx=56, Ly=120, eL=1, gL="fist", wR=1, wRx=640, wRy=1360, eR=1, gR="open", tilt=5, **SIT)).prepare(T)
    cam = Camera(dict(cx=570, cy=1240, z=1.62), [(ps, dict(cx=600, z=1.55))], cuts=[])
    def draw(c, t, cm):
        def act(c):
            r = f.draw(c, t, defer="L"); bx = 650 + 130 * ease((t - ps) / .4); crayon_box(c, bx, 1560, 1.05, 1 - clamp((t - cl + .12) / .12))
            if t < ps - .1: a2 = r["R"]; hand(c, a2, 1.25, "open", 1, None, .94)
            r["arm"](c)
        living(c, cm, t, act, warm=.45)
    return cam, draw, [(cl - .02, thump(7, .16, 160, 1100), .5), (ps, noise(.42, 300, 1800, 5) * np.sin(np.linspace(0, np.pi, int(.42 * SR))), .22)]

def s7(tm, T, voice):
    a, b = tm["m1#"]
    m = Actor("mia", [(b[0] - .3, dict(lean=5, Rx=172, Ry=2, bo=.6, bi=.8, tilt=-4)), (b[0] + .5, dict(tilt=5, nod=5)), (b[1] - .2, dict(tilt=-3, nod=0, lid=.2))],
              start=dict(x=330, y=1500, turn=.45, lx=.7, ly=-.3, bi=.95, bo=.3, smile=-.1, Lx=-62, Ly=120, eL=1, gL="fist", Rx=150, Ry=34, eR=-1, gR="fist")); m.voice = voice("m1"); m.prepare(T)
    d = Actor("rob", [(a[1] + .02, dict(lx=-1)), (a[1] + .16, dict(turn=-.45, lean=-2, fLx=-46, fRx=30, tilt=-3)), (b[0] + .2, dict(ly=.7, lx=-.8, bi=.4, nod=6, lean=-6, smile=.1)), (b[1] - .1, dict(smile=-.1, bi=.6, eye=1.15))],
              start=dict(x=850, y=1492, turn=.5, smile=.5, lx=.4, Lx=-34, Ly=92, eL=-1, gL="fist", Rx=92, Ry=176, eR=-1), held={"L": lambda c: None}, phase=.3).prepare(T)
    cam = Camera(dict(cx=575, cy=1030, z=1.14), [(.1, dict(z=1.18))], cuts=[(b[0] - .2, dict(cx=572, cy=985, z=1.42))])
    def draw(c, t, cm):
        def act(c):
            basket(c, 120, 1470); basket(c, 120, 1470, True); r = d.draw(c, t, defer="L"); mug(c, r["L"][0] - 40, r["L"][1] + 14); r["arm"](c)
            r = m.draw(c, t, defer="R"); h = r["R"]; paper(c, h[0] + 60, h[1] - 72, 5, .80, sheet_dad, folds=.9); r["arm"](c)
        hallway(c, cm, t, act)
    return cam, draw, [(.0, rustle(.4, 11), .2)]

def s8(tm, T, voice):
    a, b = tm["r2"]; up = a - 1.5
    d = Actor("rob", [(up, dict(ly=-1.3, lx=-.2, bo=.9, eye=1.12)), (up + .45, dict(wL=1, eL=-1)), (up + .95, dict(wLx=492)), (a - .08, dict(ly=.7, lx=-.7, bi=1.2, bo=-.2, smile=-.7, tilt=-6, eye=1.2)), (b + .1, dict(lid=.12, nod=8))],
              start=dict(x=600, y=1492, turn=-.35, smile=-.05, lx=-.8, ly=.8, bi=.5, bo=.2, Lx=-78, Ly=170, eL=1, Rx=94, Ry=190, eR=-1, wLx=474, wLy=716, gR="rest", gL="open"), blink=False); d.voice = voice("r2"); d.prepare(T)
    cam = Camera(dict(cx=560, cy=900, z=1.95), [(up, dict(z=2.1))])
    c0 = up - .25
    def draw(c, t, cm):
        if t < c0:      # what he is holding, this time with his eyes open
            def act(c): paper(c, 560, 960, 3 - 2 * t, 1.0, sheet_dad, folds=.9); c.drawPath(curve([(300, 1420), (380, 1230), (444, 1096)]), pen(14)); tube(c, curve([(270, 1500), (352, 1300), (418, 1150)]), 40, SPEC["rob"]["shirt"]); hand(c, (446, 1088), -1.0, "fist", 1, None, 1.25)
            q = dict(cm); q.update(cx=560, cy=930 - 26 * t, z=2.35 + .12 * t); hallway(c, q, t, act, seat=False)
        else: hallway(c, cm, t, lambda c: d.draw(c, t, defer="L")["arm"](c))
    return cam, draw, [(up + .62, noise(.10, 700, 3000, 6) * np.linspace(1, 0, int(.10 * SR)), .20)]

def s9(tm, T, voice):
    a, b = tm["r3#"]
    f = Actor("finn", [(a[0] + .5, dict(lx=-.2)), (b[0] - .25, dict(lx=.9, ly=-.2, bi=1.0)), (b[0] + .15, dict(turn=.45, tilt=4, lx=.8, ly=-.5, smile=-.25)), (b[1] + .15, dict(smile=.05, bi=.7))],
              start=dict(x=350, turn=-.45, lx=-.6, ly=.8, bi=1.0, bo=-.2, smile=-.6, Lx=-60, Ly=112, eL=1, Rx=-66, Ry=118, eR=1, gL="fist", gR="fist", tilt=-6, nod=6, **SITL), phase=.2)
    f.prepare(T)
    d = Actor("rob", [(a[0] - .1, dict(ly=.8)), (a[1] + .1, dict(lx=-.8, ly=.2, bi=1.1)), (b[0] - .1, dict(lean=-9, tilt=-7, Rx=-46, Ry=170))],
              start=dict(x=730, y=1500, turn=-.45, lean=-3, lx=-.5, ly=.7, bi=1.0, bo=-.3, smile=-.4, Lx=-96, Ly=176, eL=1, Rx=-20, Ry=190, eR=-1, gL="fist", gR="rest", **kneel(-1))); d.voice = voice("r3"); d.prepare(T)
    cam = Camera(dict(cx=540, cy=1130, z=1.32), [(b[0] - .3, dict(cx=550, cy=1110, z=1.50))])
    def draw(c, t, cm):
        def act(c): d.draw(c, t); f.draw(c, t)
        living(c, cm, t, act, warm=.65)
    return cam, draw, []

def s10(tm, T, voice):
    a, b = tm["n4"]
    d = Actor("rob", [(a + .9, dict(tilt=-9)), (b + .35, dict(tilt=4, bi=.2))],
              start=dict(x=650, y=1500, turn=-.4, lean=-5, lx=-.6, ly=1.0, bi=-.7, bo=.4, smile=.2, tongue=1, tilt=5, Lx=-150, Ly=176, eL=1, gL="fist", Rx=-66, Ry=140, eR=-1, gR="fist", nod=8, **kneel(-1)),
              held={"R": lambda c: crayon(c, 20, 0, 70, "y", .95)}, post=lambda t, p: p.update(Rx=p["Rx"] + (13 * math.sin(t * 21) + 7 * math.sin(t * 6)) * (.35 + .65 * (math.sin(t * 3.1) > -.5)), Ry=p["Ry"] + 9 * math.cos(t * 17)), blink=False).prepare(T)
    f = Actor("finn", [(a + .5, dict(lean=13, tilt=8, bo=.9)), (b, dict(lean=9, tilt=12))], start=dict(x=250, turn=.5, lx=.9, ly=.1, bi=.5, bo=.6, smile=.05, Lx=52, Ly=118, eL=1, Rx=74, Ry=112, eR=-1, gL="fist", gR="fist", eye=1.1, **SIT), phase=.6).prepare(T)
    cam = Camera(dict(cx=500, cy=1130, z=1.38), [(.1, dict(cx=520, z=1.5))])
    def draw(c, t, cm):
        def act(c): f.draw(c, t); r = d.draw(c, t, defer="R"); h = r["L"]; paper(c, h[0] + 62, h[1] - 30, -10, .66, None, sq=.9); hand(c, (h[0] + 6, h[1]), .2, "fist", 1, None, 1.0); r["arm"](c)
        living(c, cm, t, act, warm=.9)
    return cam, draw, [(.05 + i * .30, noise(.22, 1500, 6500, 30 + i) * np.sin(np.linspace(0, np.pi * 3, int(.22 * SR))) ** 2, .15) for i in range(int((T - .5) / .30))]

def s11(tm, T, voice):
    a, b, e = tm["f2"][0], tm["f2"][1], tm["r4"]; fl_ = .22; lg = e[1] + .38
    d = Actor("rob", [(fl_, dict(Lx=-156, Ly=92, tilt=4)), (b, dict(lx=-.9, ly=.2)), (e[0], dict(tilt=-5, bo=.8, smile=.8)), (e[1] + .1, dict(smile=.5, bi=.9)), (lg + .25, dict(joy=1, smile=.9, lean=5))],
              start=dict(x=690, y=1500, turn=-.4, lean=0, lx=-.8, ly=.3, bi=.5, bo=.6, smile=.7, joy=0, Lx=-120, Ly=150, eL=-1, gL="fist", Rx=40, Ry=160, eR=-1, gR="fist", **kneel(-1))); d.voice = voice("r4"); q0 = [None]
    d.post = lambda t, p: p.update(open=max(p["open"], chuckle(t) * .8 * (t > lg + .3))); d.prepare(T)
    f = Actor("finn", [(fl_ + .1, dict(eye=1.25, bo=.8)), (a - .25, dict(tilt=12, lx=.8, ly=.1)), (b + .1, dict(lx=.9, ly=-.6)), (e[1] - .1, dict(lx=.7, ly=.1, tilt=2, eye=1.3)), (lg, dict(joy=1, smile=.95, lean=-9, tilt=-9, bi=.3, Lx=20, Ly=112, Rx=44, Ry=110, gL="open", gR="open"))],
              start=dict(x=270, turn=.5, lx=.8, ly=.1, bi=.4, bo=.4, smile=0, joy=0, Lx=52, Ly=118, eL=1, Rx=74, Ry=112, eR=-1, gL="fist", gR="fist", tilt=2, **SIT), phase=.6); f.voice = voice("f2")
    f.post = lambda t, p: p.update(open=max(p["open"], chuckle(t, 7.4) * (t > lg + .08)), nod=p["nod"] + 6 * abs(math.sin(t * 11)) * (t > lg)); f.prepare(T)
    cam = Camera(dict(cx=490, cy=1130, z=1.44), [(lg, dict(z=1.5))], cuts=[(fl_ + .32, dict(cx=456, cy=1070, z=2.7)), (a - .55, dict(cx=490, cy=1125, z=1.46))])
    def draw(c, t, cm):
        def act(c):
            f.draw(c, t); r = d.draw(c, t, defer="L"); h = r["L"]; k = ease((t - fl_) / .22); s = abs(math.cos(math.pi * k)) if k < 1 else 1
            paper(c, h[0] - 84, h[1] - 70, -4, .88, sheet_finn if k > .5 else None, sq=max(.05, s)); r["arm"](c)
        living(c, cm, t, act)
    return cam, draw, [(fl_ - .02, rustle(.28, 14), .24)]

def s12(tm, T, voice):
    hg = .30; sq = 1.05
    def step(t, p):      # two real steps into the hug: the foot that stands stays put, the other one lifts
        m = p["x"] - 300; k = clamp(m / 125)
        for q, u in (("R", clamp(k * 2)), ("L", clamp(k * 2 - 1))): p["f" + q + "x"] += 125 * ease(u) - min(m, 125); p["f" + q + "y"] = -24 * math.sin(math.pi * u)
    f = Actor("finn", [(.05, dict(lean=16, hx=6)), (hg, dict(x=425, lean=9, tilt=11, wL=1, lid=1)), (hg + .3, dict(smile=.7)), (sq, dict(lean=12, hip=8, tilt=14)), (sq + .55, dict(lean=9, hip=0, tilt=11))],
              start=dict(x=300, y=1512, turn=.5, lean=4, smile=.6, bi=.6, bo=.3, Lx=60, Ly=70, eL=-1, gL="open", Rx=16, Ry=84, eR=-1, gR="fist", wLx=644, wLy=1240, lx=.6, ly=-.4), blink=False, post=step, spring={"x": (2.2, 1, 0)}).prepare(T)
    d = Actor("rob", [(hg - .12, dict(wR=1, wL=1)), (hg + .05, dict(lean=-9, tilt=-10, lid=1)), (sq, dict(lean=-13, tilt=-13, wRx=384, wLx=376)), (sq + .55, dict(lean=-9, tilt=-10))],
              start=dict(x=652, y=1506, turn=-.4, lean=2, smile=.7, bi=.7, bo=.2, wRx=396, wRy=1256, eR=1, wLx=380, wLy=1196, eL=-1, gR="open", gL="open", Rx=196, Ry=66, Lx=-196, Ly=58, lx=-.7, ly=.5, **{**kneel(-1), "hip": 168}), blink=False,
              post=lambda t, p: p.update(wRy=p["wRy"] + (-16 * abs(math.sin((t - sq - .75) * 7)) if sq + .75 < t < sq + 1.65 else 0))).prepare(T)
    cam = Camera(dict(cx=520, cy=1130, z=1.40), [(.2, dict(cx=530, cy=1110, z=1.58))], {"z": (.7, 1, 0)})
    def draw(c, t, cm):
        def act(c):
            a, b = embrace(c, t, d, f); k = clamp((t - hg - .35) / .25) * (.55 + .45 * math.exp(-((t - sq - .2) / .3) ** 2)); h = a["R"]; creases(c, h[0] - 4, h[1] - 6, 1, 170 * k, (160, 104, 20))
        living(c, cm, t, act)
    return cam, draw, [(hg + .08, noise(.30, 160, 900, 3) * np.sin(np.linspace(0, np.pi, int(.30 * SR))), .30)]

def s13(tm, T, voice):
    a, b = tm["l1#"]; rx = b[1] + .12
    d = Actor("rob", [(a[0] + .1, dict(lx=.7, ly=-.3)), (rx, dict(smile=0, eye=1.2, bo=.8)), (rx + .35, dict(turn=-.45, lx=-.9, ly=.4, tilt=-4, smile=.1)), (rx + 1.1, dict(smile=.8, joy=1))],
              start=dict(x=520, y=1500, turn=-.2, smile=.8, joy=0, lx=-.2, ly=-1, bi=.3, bo=.4, wL=1, wLx=236, wLy=1236, eL=1, gL="rest", Rx=60, Ry=196, eR=-1, tilt=-4, **kneel(-1)), phase=.2).prepare(T)
    f = Actor("finn", [(a[0] + .1, dict(lx=.9, ly=-.5)), (rx, dict(smile=-.1, eye=1.25)), (rx + .5, dict(turn=.5, lx=.9, ly=-.3, tilt=5)), (rx + 1.15, dict(smile=.95, joy=1))],
              start=dict(x=270, y=1506, turn=.2, smile=.85, joy=0, lx=.3, ly=-1.1, bi=.3, bo=.5, Lx=-66, Ly=126, Rx=66, Ry=126, tilt=3), phase=.5).prepare(T)
    m = Actor("lena", [(a[0] - .1, dict(lx=-.8, ly=-1, Lx=-44, Ly=62, Rx=12, Ry=66, eL=1, eR=-1, gL="fist", gR="fist", tilt=-5, bo=.9)), (b[0] - .1, dict(Lx=-168, Ly=-20, eL=1, gL="point", tilt=4)), (b[1] + .15, dict(Lx=-44, Ly=62, gL="fist", tilt=-7))],
              start=dict(x=858, y=1490, turn=-.45, smile=.85, bi=1.05, bo=.5, lx=-.7, ly=-.5, Lx=-74, Ly=150, Rx=74, Ry=150)); m.voice = voice("l1"); m.prepare(T)
    cam = Camera(dict(cx=505, cy=965, z=1.14), [(.1, dict(z=1.18))], cuts=[(b[1] + .26, dict(cx=402, cy=1090, z=1.62))])
    def wall(c): frame(c, 330, 706, -2, .80, sheet_dad); frame(c, 604, 700, 2, .80, sheet_finn, (92, 142, 150))
    def draw(c, t, cm):
        def act(c): m.draw(c, t); r = d.draw(c, t); f.draw(c, t)
        living(c, cm, t, act, wall=wall)
    return cam, draw, [(.02, thump(2, .1, 100, 500), .16), (.30, thump(3, .1, 100, 500), .14)]

SHOTS = [Shot(["n1"], s1, .14, .40), Shot(["r1"], s2, .16, .75), Shot(["n2"], s3, .25, .60), Shot(["f1"], s4, .35, .95), Shot([], s5, 0, 3.05), Shot(["n3"], s6, .25, .85),
         Shot(["m1"], s7, .30, .45), Shot(["r2"], s8, 2.75, .55), Shot(["r3"], s9, .55, .85), Shot(["n4"], s10, .20, .75), Shot(["f2", "r4"], s11, 1.65, 1.45, .55), Shot(["n5"], s12, 1.55, 1.0), Shot(["l1"], s13, .85, 2.15)]
if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "sheet":          # sheet OUT t t t ... : stills, tiled (3 or fewer = large)
        from PIL import Image
        ts = [float(x) for x in a[2:]]; ims = still(DIR, LINES, SHOTS, VOICES, FACES, ts, a[1]); w = 330 if len(ims) > 3 else 700; n = min(len(ims), 7 if len(ims) > 3 else 3); h = w * 16 // 9
        out = Image.new("RGB", (n * w, h * ((len(ims) + n - 1) // n)))
        for i, im in enumerate(ims): out.paste(im.resize((w, h), Image.LANCZOS), (i % n * w, i // n * h))
        out.save(a[1], quality=90)
    else: build(DIR, LINES, SHOTS, VOICES, FACES, a[0] if a else f"{DIR}/s3e2.mp4")
