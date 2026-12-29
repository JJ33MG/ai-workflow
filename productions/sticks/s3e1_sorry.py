"""The Sticks, life lessons, proof (29 Dec 2026): "Mum shouted at me about a spoon."
Who gets it wrong: Mum. Moment: a spoon falls, Mum explodes; Finn does not know what her day was like. She crawls under the
table (she does not fit) and says sorry. Lesson, once, in Finn's words: "I didn't know grown-ups say sorry too." Payoff: the whole
drawer falls, and Finn gives her own line back: "Spoons do that."
Hooks written (LIFE_LESSONS.md): 1 "Mum shouted at me. About a spoon." (picked) 2 "I dropped one spoon and Mum exploded."
3 "Mum said sorry. To me." 4 "My mum had a bad day. I got it." 5 "I hid under the table. Then Mum came too."
Run: see LIFE_LESSONS.md. No title card, no music (the show has none), all sound effects are shaped noise and short clinks."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sets2 import *
DIR = os.environ.get("STICKS_DIR", "/tmp/claude-0/sticks2/s3e1")
VOICES = {"N": ("am_puck", 1.05, 1.38), "FINN": ("am_puck", 1.05, 1.38), "LENA": ("bf_emma", 1.0, 1.0)}   # the cast of sticks_kit.py
FACES = {"N": "finn", "FINN": "finn", "LENA": "lena"}
LINES = [
    ("n1", "N", [("Mum shouted at me.", .97, .22), ("About a spoon.", .92, 0)]),
    ("l1", "LENA", [("Finn!", 1.0, .16), ("Can you be careful for once?", 1.06, 0)]),
    ("n2", "N", [("It was one spoon.", .95, .28), ("It fell.", .95, .28), ("Spoons do that.", .92, 0)]),
    ("n3", "N", [("I didn't know about the rain.", .98, 0)]),
    ("n4", "N", [("Or the bus.", .95, 0)]),
    ("n5", "N", [("Or the eggs.", .92, 0)]),
    ("n6", "N", [("I just went under the table.", .95, .35), ("Biscuit was already there.", .95, 0)]),
    ("n7", "N", [("Then it was very quiet.", .90, 0)]),
    ("n8", "N", [("Mums don't really fit under tables.", .95, 0)]),
    ("l2", "LENA", [("I had a horrible day.", .92, .40), ("And I gave it to you.", .90, .55), ("I'm sorry, Finn.", .86, 0)]),
    ("n9", "N", [("I didn't know grown-ups say sorry too.", .90, 0)]),
    ("f1", "FINN", [("Spoons do that.", .92, 0)]),
]
F0, M0 = dict(x=330, y=1500, turn=.5), dict(x=800, y=1470, turn=.75)
COAT = (86, 142, 150)
REST = dict(Lx=-76, Ly=145, Rx=76, Ry=145)
def fl(t, x0, y0, x1, y1, hop, sec): k = clamp(t / sec); return x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - hop * 4 * k * (1 - k)
def spoon_fall(t):
    """Out of the hand at t = 0, floor at .26 s, one big and one small bounce, then it rocks to rest."""
    if t < .26: k = t / .26; return 470 + 44 * k, 1290 + 212 * k * k, 40 + 200 * k
    if t < .62: x, y = fl(t - .26, 514, 1502, 566, 1504, 74, .36); return x, y, 240 + (t - .26) * 1000
    if t < .86: x, y = fl(t - .62, 566, 1504, 590, 1506, 20, .24); return x, y, 600 + (t - .62) * 480
    return 590, 1506, 715 + 9 * math.sin((t - .86) * 24) * math.exp(-(t - .86) * 2.6)

def s1(tm, T, voice):
    m = Actor("lena", [(.40, dict(turn=-.75, lean=-13, hx=-16, Lx=-222, Ly=24, eL=-1, gL="point", Rx=96, Ry=128, gR="fist", bi=-1.1, bo=.7, smile=-.7, lx=-.8, ly=.5, eye=1.12, tilt=-5)),
                       (1.15, dict(lean=-17, Lx=-212, Ly=52)), (1.55, dict(lean=-12, Lx=-222, Ly=30))],
              start={**M0, "Rx": 128, "Ry": 118, "eR": -1, "gR": "fist", "Lx": -70, "Ly": 170, "lx": .5, "ly": .6, "smile": -.15, "bi": -.4, "messy": 1, "bags": 1},
              held={"R": lambda c: spoon(c, 30, 0, 60, 1.15)}, post=lambda t, p: p.update(open=(.35 + .6 * abs(math.sin(t * 13))) * clamp((t - .5) * 8) * clamp((2.0 - t) * 5), wide=.3))
    m.d0.pop("messy"); m.d0.pop("bags"); q = m.post; m.post = lambda t, p: (q(t, p), p.update(messy=1, bags=1))
    f = Actor("finn", [(.05, dict(lx=.6, ly=.9, bi=.9, bo=.5, open=.3, eye=1.15)), (.62, dict(lean=-12, hx=-12, Lx=-52, Ly=64, Rx=66, Ry=52, eL=1, eR=-1, gL="open", gR="open", lx=.7, ly=-.5, eye=1.3, bi=1.2, bo=.9, open=.16, smile=-.5, tilt=-7, hip=16)), (1.7, dict(ly=.9, lx=.8, open=0, eye=1.05, lean=-5, Lx=-60, Ly=112, Rx=58, Ry=108))],
              start={**F0, "Rx": 120, "Ry": 60, "eR": 1, "gR": "open", "Lx": 62, "Ly": 106, "gL": "fist", "smile": -.1}, held={"L": lambda c: spoon(c, 26, 0, -58, .85, "fork")}, phase=.4, blink=False)
    f.prepare(T), m.prepare(T); k = tm["n1#"][1][0] - .10
    cam = Camera(dict(cx=545, cy=1060, z=1.24), [(.42, dict(cx=540, cy=1040, z=1.29, shake=6)), (.75, dict(shake=0))], {"cx": (1.5, 1, 0), "cy": (1.5, 1, 0), "z": (1.5, 1, 0), "shake": (5, 1, 0)}, cuts=[(k, dict(cx=575, cy=1440, z=2.5, shake=0))])
    def draw(c, t, cm):
        def act(c):
            m.draw(c, t); f.draw(c, t); x, y, a = spoon_fall(t); c.drawOval(skia.Rect.MakeLTRB(x - 56, 1500, x + 56, 1520), soft((44, 22, 50), 130 * clamp(1 - (1504 - y) / 220), 6)); spoon(c, x, y, a, 1.05)
            if .26 < t < .46: burst(c, 514, 1506, 34, 76, 190, 350, 6, 8, al=255 * (1 - (t - .26) / .2))
            if .5 < t < 1.9: q = m.pose(t); h = (q["x"] - 78, q["y"] - 640); burst(c, h[0] - 86, h[1] + 14, 60 + 8 * math.sin(t * 40), 124 + 12 * math.sin(t * 40), 132, 236, 5, 10, (214, 70, 60), 235)
        kitchen(c, cm, t, act, pot_on=True)
    return cam, draw, [(.24, clink(1, .32), .55), (.60, clink(2, .22, 2500), .30), (.84, clink(5, .16, 2700), .14), (.36, whoosh(.3, 4), .16)]

def s2(tm, T, voice):
    a, b = tm["l1#"]
    m = Actor("lena", [(max(0, a[0] - .16), dict(lean=-12, nod=7, bi=-1.1, bo=.6)), (b[0] - .16, dict(lean=4, Lx=-150, Ly=-28, Rx=150, Ry=-34, eL=-1, eR=1, gL="open", gR="open", tilt=6, bi=-.7, ly=-.3)), (b[0] + .62, dict(lean=-9, Lx=-126, Ly=52, Rx=124, Ry=48, tilt=-7, ly=.6, bi=-1.1)), (b[1] + .02, dict(lean=-3, Lx=-94, Ly=150, eL=1, Rx=94, Ry=150, eR=-1, gL="fist", gR="fist", smile=-.6))],
              start=dict(x=640, y=1470, turn=-.55, lean=-6, lx=-.7, ly=.6, bi=-.9, bo=.5, smile=-.6, Lx=-120, Ly=100, Rx=100, Ry=140, eye=1.08), post=lambda t, p: p.update(messy=1, bags=1)); m.voice = voice("l1"); m.prepare(T)
    cam = Camera(dict(cx=560, cy=900, z=1.75), [(a[0], dict(cx=575, cy=880, z=1.95)), (b[0], dict(z=1.70, cy=905))])
    def draw(c, t, cm):
        kitchen(c, cm, t, lambda c: m.draw(c, t), tbl=False)
    return cam, draw, [(b[0] - .1, whoosh(.3, 6), .10)]

def s3(tm, T, voice):
    a, b, d = tm["n2#"]
    f = Actor("finn", [(a[0] + .05, dict(Rx=128, Ry=112, eR=1, gR="point", lx=.8, ly=.9, tilt=5, lean=5)), (b[0] - .05, dict(ly=.95, tilt=-4, lean=1, Rx=80, Ry=120, gR="rest", eR=-1)), (d[0] - .14, dict(Lx=-124, Ly=34, Rx=124, Ry=34, eL=-1, eR=1, gL="open", gR="open", lx=0, ly=-.1, bi=.9, bo=1.0, turn=.05, tilt=9, nod=9, smile=-.35)), (d[0] + .75, dict(Lx=-70, Ly=132, Rx=70, Ry=132, eL=1, eR=-1, gL="rest", gR="rest", nod=0, tilt=3, bi=1.0, bo=-.2, ly=.7, lx=.4, smile=-.5))],
              start=dict(x=400, y=1500, turn=.35, bi=.7, smile=-.4, lx=.4, ly=.5, **REST)).prepare(T)
    cam = Camera(dict(cx=500, cy=1190, z=1.42), [(a[0], dict(cy=1200, z=1.50)), (d[0] - .1, dict(cx=440, cy=1130, z=1.64))])
    def draw(c, t, cm):
        def act(c): f.draw(c, t); c.drawOval(skia.Rect.MakeLTRB(596, 1522, 740, 1544), soft((44, 22, 50), 130, 6)); spoon(c, 664, 1530, -12, 1.2)
        kitchen(c, cm, t, act, warm=.75)
    return cam, draw, []

def gait(speed, x0, stride, bob=16, start=0.0):
    """Feet that stay put on the ground while they carry (no sliding), lifted in between."""
    def post(t, p):
        d = speed * (t - start); p["x"] = x0 + d
        for q, o in (("L", 0.0), ("R", .5)):
            u = (d / (2 * stride) + o) % 1; duty = .5
            if u < duty: p["f" + q + "x"] = stride * .5 - u * 2 * stride; p["f" + q + "y"] = 0; p["pitch" + q] = 0
            else: k = (u - duty) / (1 - duty); p["f" + q + "x"] = -stride * .5 + stride * ease(k); p["f" + q + "y"] = -math.sin(k * math.pi) * stride * .34; p["pitch" + q] = (-26 if k > .6 else 34) * math.sin(k * math.pi)
        p["hip"] += bob * .6 + bob * math.cos(d / stride * 2 * math.pi) * .5; return d / (2 * stride)
    return post

def s4(tm, T, voice):
    g = gait(150, 420, 104, 12); fp = .62
    def post(t, p): u = g(t, p); p.update(messy=1); p["Rx"] = p["Rx"]
    m = Actor("lena", [(fp, dict(lean=-9, Lx=-44, Ly=92, ly=-.9, lx=.3, eye=1.3, bi=.9, bo=.9, smile=-.7, open=.35, tilt=-9)), (fp + .55, dict(lean=6, ly=.2, eye=1, bi=-.5, bo=.1, open=0, lid=.35, tilt=4, Lx=-60, Ly=140))],
              start=dict(y=1500, turn=.55, lean=5, Rx=92, Ry=34, eR=1, gR="fist", Lx=-74, Ly=140, gL="fist", lx=.4, bi=.3, smile=-.1), held={"L": lambda c: None}, post=post, coat=COAT, wet=True).prepare(T)
    cam = Camera(dict(cx=560, cy=930, z=1.16), [(0, dict(cx=620, z=1.26)), (fp, dict(shake=4)), (fp + .2, dict(shake=0))], {"shake": (5, 1, 0)})
    def draw(c, t, cm):
        def act(c):
            r = m.draw(c, t, defer="R"); h = r["R"]; k = clamp((t - fp) / .12); wob = 9 * math.sin((t - fp) * 20) * math.exp(-max(0, t - fp) * 4) * (t > fp)
            umbrella(c, h[0], h[1], 7 + wob - 6 * k, k + .10 * wob / 9); r["arm"](c)
        street(c, cm, t, act)
    return cam, draw, [(0, rain(T, 5), .20), (fp - .12, whoosh(.36, 8, 200, 1800), .42)]

def s5(tm, T, voice):
    g = gait(330, 190, 160, 26); stop_at = .95
    def post(t, p):
        if t < stop_at: u = g(t, p); p["Lx"] = 90 * math.sin(u * 2 * math.pi) + 10; p["Ly"] = 90; p["wR"] = 0
        else:
            e = 330 * stop_at + 60 * math.sqrt(1 - (1 - clamp((t - stop_at) / .2)) ** 2) if t - stop_at < .2 else 330 * stop_at + 60; p["x"] = 190 + e; p["fLx"], p["fRx"] = -52, 60
        p["messy"] = 1
    m = Actor("lena", [(stop_at, dict(lean=-7, Rx=78, Ry=150, eR=-1, Lx=-78, Ly=150, eL=1, gL="rest", gR="rest", open=0, bi=.7, bo=-.2, smile=-.6, tilt=8, lid=.4)), (stop_at + .28, dict(lid=1, lean=-13, Rx=52, Ry=10, eR=1, gR="open", bi=-.8, tilt=-9)), (stop_at + .75, dict(lid=.45, lean=1, Rx=78, Ry=150, eR=-1, gR="rest", tilt=3, bi=.3))],
              start=dict(x=190, y=1520, turn=.75, lean=13, Rx=206, Ry=-70, eR=1, gR="open", Lx=60, Ly=90, eL=1, gL="fist", lx=.7, eye=1.15, bi=.9, bo=.8, open=.55, smile=-.2), post=post, coat=COAT, wet=True).prepare(T)
    cam = Camera(dict(cx=560, cy=1080, z=1.05), [(0, dict(cx=600, cy=1090, z=1.16))])
    def draw(c, t, cm):
        bx = 800 + 200 * t + 330 * t * t
        def splash(c):
            u = (t - stop_at) / .62
            if 0 < u < 1:                    # one wave off the back wheel, curling over her, with loose drops
                h = math.sin(min(1, u * 1.15) * math.pi); x0 = 1010 - 330 * u; al = int(235 * clamp((1 - u) * 3))
                for hk, ox in ((.62, 110), (1.0, 0), (.45, -70)):
                    H_, X = h * hk, x0 + ox; tp = (X - 150 * hk - 330 * u, 1440 - 560 * H_)
                    w = curve([(X + 120, 1462), (X + 50, 1440 - 250 * H_), (tp[0] + 90, tp[1] - 6), tp, (tp[0] + 40, tp[1] + 60 * H_), (X - 60, 1440 - 210 * H_), (X - 130 - 90 * u, 1462)], True)
                    c.drawPath(w, fill((168, 198, 230), al)); c.drawPath(w, pen(5.5, INK, al)); c.drawPath(curve([(X + 50, 1440), (X, 1440 - 250 * H_), (tp[0] + 80, tp[1] + 24)]), pen(8, (232, 242, 252), al))
                rr = random.Random(8)
                for i in range(30): a, q = rr.uniform(-1, .25), rr.uniform(.5, 1.25); x = x0 + a * 620 * u - 60; y = 1440 - 700 * h * q + 160 * u; z = rr.uniform(5, 15); c.drawCircle(x, min(y, 1540), z, fill((196, 216, 238), al))
        street(c, cm, t, lambda c: (m.draw(c, t), splash(c)), mid=lambda c: bus(c, bx, 1400, t))
    return cam, draw, [(0, rain(T, 6), .20), (0, noise(.9, 60, 320, 4) * np.linspace(1, .1, int(.9 * SR)) ** 1.3, .30), (stop_at, whoosh(.55, 9, 700, 6000), .55)]

def s6(tm, T, voice):
    br = .42
    m = Actor("lena", [(br + .06, dict(Rx=112, Ry=60, lean=-3, ly=.9, lx=.7, eye=1.3, bi=1.0, bo=.9, open=.3, smile=-.4, Lx=-74, Ly=110)), (br + .85, dict(ly=0, lx=0, turn=.02, eye=1, bi=.2, bo=-.3, open=0, smile=-.55, lid=.42, tilt=-5, Rx=92, Ry=110, Lx=-80, Ly=160))],
              start=dict(x=500, y=1510, turn=.4, Rx=104, Ry=124, eR=-1, gR="fist", Lx=-78, Ly=160, gL="rest", lx=.2, ly=.1, lid=.3, bi=.3, smile=-.3), post=lambda t, p: p.update(messy=1, bags=1), coat=COAT, wet=True).prepare(T)
    cam = Camera(dict(cx=560, cy=1040, z=1.17), [(br, dict(cy=1060, z=1.2)), (br + .85, dict(cx=520, cy=1000, z=1.2))])
    def draw(c, t, cm):
        def act(c):
            for i, (x1, y1, td) in enumerate(((560, 1560, .26), (690, 1592, .30), (790, 1552, .34), (640, 1530, .40))):
                if t > br + td: splat(c, x1, y1, .9 + .15 * (i % 2) * clamp((t - br - td) * 12))
            r = m.draw(c, t, defer="R"); hx, hy = r["R"]; u = t - br
            c.save(); c.translate(hx + 4, hy + 6); c.rotate(3 * math.sin(t * 4) * (1 if u < 0 else .4)); 
            c.drawPath(curve([(-34, 60), (-16, 6), (16, 6), (34, 60)]), pen(12)); c.drawPath(curve([(-34, 60), (-16, 6), (16, 6), (34, 60)]), pen(5, (236, 220, 196)))
            if u < 0: shape(c, poly([(-84, 56), (84, 56), (76, 236), (-76, 236)]), (226, 186, 140)); c.drawLine(-50, 60, -44, 232, pen(3.5, (180, 136, 98))); shape(c, curve([(20, 56), (30, 4), (60, 10), (64, 56)], True), (128, 176, 96), ol=5)
            else:   # the torn paper stays in the hand
                fl_ = 5 * math.sin(t * 5); shape(c, poly([(-84, 56), (84, 56), (80, 120), (52, 98), (30, 138 + fl_), (4, 104), (-24, 146), (-48, 100), (-80, 128 - fl_)]), (226, 186, 140))
            c.restore(); r["arm"](c)
            if u >= 0:
                for i, (x1, y1, td) in enumerate(((560, 1556, .26), (690, 1588, .30), (790, 1548, .34), (640, 1526, .40))):
                    if u < td: k = u / td; egg(c, hx - 30 + i * 22 + (x1 - hx + 30 - i * 22) * k, hy + 190 + (y1 - hy - 190) * k * k, i * 50 + 400 * k)
                if u < 1.2: k = min(1, u / .36); shape(c, poly([(q[0] + hx + 30 + 60 * k, q[1] + hy + 210 + (1500 - hy - 170) * k * k) for q in ((-60, -20), (60, -34), (66, 10), (-50, 28))]), (212, 170, 124), ol=5)
                else: shape(c, poly([(q[0] + hx + 90, q[1] + 1540) for q in ((-60, -20), (60, -34), (66, 10), (-50, 28))]), (212, 170, 124), ol=5)
        street(c, cm, t, act)
    return cam, draw, [(0, rain(T, 7), .20), (br - .04, noise(.16, 1200, 7000, 12) * np.linspace(1, 0, int(.16 * SR)), .40), (br + .27, thump(3, .2, 120, 900), .5), (br + .33, thump(4, .2, 140, 1000), .45), (br + .41, thump(5, .2, 120, 900), .4)]

SIT = dict(sit=1, y=1500, hip=132, fLx=92, fRx=128, kL=-1, kR=-1)
def s7(tm, T, voice):
    a, b = tm["n6#"]
    f = Actor("finn", [(b[0] - .05, dict(lx=-1, ly=.1, tilt=-6)), (b[0] + .55, dict(lean=-11, tilt=-14, wL=1, smile=.12, lid=.3, bi=.7)), (b[0] + .95, dict(wLy=1228, wLx=420)), (b[0] + 1.25, dict(wLy=1210, wLx=432)), (b[1] + .1, dict(lid=.28, smile=.12, bi=.8))],
              start=dict(x=590, turn=.28, Lx=60, Ly=126, Rx=118, Ry=112, eL=1, eR=-1, gL="fist", gR="fist", tilt=4, lx=.2, ly=.7, bi=1.0, bo=-.2, smile=-.55, wLx=430, wLy=1212, **SIT)).prepare(T)
    cam = Camera(dict(cx=690, cy=1240, z=1.52), [(b[0] - .25, dict(cx=478, cy=1225, z=1.36))], {"cx": (1.3, 1, 0), "z": (1.3, 1, 0)})
    def draw(c, t, cm):
        k = ease((t - b[0] - .2) / .4)
        def act(c): r = f.draw(c, t, defer="L"); dog(c, 380, 1506, t, 1.0, 1, look=(.9, -.3 * k), tilt=7 * k, wag=k, sad=.8 - .5 * k, lift=6 * k); r["arm"](c) if t > b[0] + .5 else None; (r["arm"](c) if t <= b[0] + .5 else None)
        under_table(c, cm, t, act)
    return cam, draw, []

def s8(tm, T, voice):
    n = tm["n7"][0]; g = max(.75, n - .1); up = g + .85
    m = Actor("lena", [(.12, dict(turn=-.55, lx=-.6, ly=.9, tilt=-6)), (.42, dict(hip=196, lean=-40, hx=20, wL=1, eL=-1, gL="open", fLx=-70, fRx=74, kL=0, kR=0)), (g, dict(gL="fist")), (g + .12, dict(hip=0, lean=-2, hx=0, wL=0, Lx=-128, Ly=66, fLx=-34, fRx=34, lx=-.9, ly=.7)), (up + .35, dict(bi=1.0, bo=-.4, smile=-.5, tilt=-9, nod=7)), (up + .95, dict(lx=-1, ly=.35, turn=-.65, tilt=-3))],
              start=dict(x=762, y=1500, turn=.35, lean=3, bi=.1, smile=-.4, Lx=-78, Ly=150, Rx=80, Ry=150, wLx=536, wLy=1508, lid=.25, lx=.3, ly=.4), post=lambda t, p: p.update(messy=1, bags=1), held={"L": lambda c: spoon(c, 34, 0, 62, 1.05) if held[0] else None}).prepare(T)
    held = [False]
    cam = Camera(dict(cx=560, cy=1110, z=1.16), [(up, dict(cx=590, cy=1030, z=1.34))])
    def feet(c):   # who is under the table? two red shoes and a tail
        for x in (196, 262): shoe(c, x, 1390, 1, (214, 70, 60)); c.drawLine(x - 4, 1362, x - 16, 1290, pen(20)); c.drawLine(x - 4, 1360, x - 14, 1300, pen(10, (255, 252, 246)))
        q = curve([(78, 1382), (116, 1386), (150, 1366 + 3 * math.sin(tt[0] * 9))]); c.drawPath(q, pen(32)); c.drawPath(q, pen(20, DOG))
    tt = [0]
    def draw(c, t, cm):
        tt[0] = t; held[0] = t >= g
        def act(c):
            if t < g: c.drawOval(skia.Rect.MakeLTRB(472, 1500, 600, 1522), soft((44, 22, 50), 130, 6)); spoon(c, 536, 1510, 172, 1.05)
            m.draw(c, t)
        kitchen(c, cm, t, act, under=feet, warm=.45)
    return cam, draw, [(g, clink(8, .14, 2600), .12)]

def crowd(t, T, wag=.2, tilt=0, look=(.9, 0)): return lambda c: dog(c, 196, 1506, t, .95, 1, look=look, tilt=tilt, wag=wag, sad=.4)
def s9(tm, T, voice):
    bk = .92
    f = Actor("finn", [(.35, dict(lx=.9, ly=-.1, turn=.5, tilt=5, eye=1.15, bi=.7, bo=.6)), (bk + .05, dict(eye=1.35, lean=-7, bo=1.0, tilt=-4, open=.18)), (bk + .7, dict(eye=1.05, lean=0, open=0, smile=.35, bi=.5, bo=.5))],
              start=dict(x=390, turn=.28, Lx=60, Ly=126, Rx=118, Ry=112, eL=1, eR=-1, gL="fist", gR="fist", smile=-.4, bi=.9, lx=.2, ly=.6, **SIT)).prepare(T)
    def post(t, p):
        k = clamp(t / .8); u = k * 2.0       # hands and knees walk in, then stay where they are
        p["x"] = 1235 - 235 * ease(k); p.update(messy=1, bags=1)
    m = Actor("lena", [(.0, dict(wLx=(760, .34))), (.38, dict(wRx=(846, .34))), (.80, dict(lean=-34, nod=-6)), (bk, dict(lean=-52, nod=14, lid=1, bi=-.9, smile=-.7, open=.4, tilt=14)), (bk + .5, dict(lid=0, open=0, bi=.7, bo=.3, smile=.1, tilt=9, lx=-.9, ly=.1, eye=1)), (bk + .55, dict(wRk=0))][:-1],
              start=dict(x=1235, y=1520, turn=-.75, hip=196, lean=-58, fLx=215, fRx=150, kL=1, kR=1, wL=1, wR=1, wLx=960, wLy=1500, wRx=1020, wRy=1482, eL=-1, eR=-1, gL="open", gR="open", lx=-.8, ly=-.2, bi=.4, smile=-.2, tilt=16), post=post, spring={"wLx": (4, 1, 0), "wRx": (4, 1, 0)}).prepare(T)
    cam = Camera(dict(cx=520, cy=1230, z=1.18), [(.1, dict(cx=600, cy=1215, z=1.26)), (bk, dict(shake=7)), (bk + .16, dict(shake=0))], {"shake": (6, 1, 0)})
    def draw(c, t, cm):
        u = t - bk; j = -13 * math.exp(-u * 9) * math.cos(u * 40) if u > 0 else 0
        def act(c):
            crowd(t, T, .3 + .7 * (t > bk + .6), 0)(c); f.draw(c, t); r = m.draw(c, t)
            if 0 <= u < .34: h = r["head"]; burst(c, h[0] + 6, h[1] - 140, 40, 104 + 90 * u, 180, 360, 7, 10, (255, 206, 80), 255 * (1 - u / .34))
        under_table(c, cm, t, act, jolt=j)
    return cam, draw, [(bk, thump(7, .26, 70, 420), .95), (bk + .06, clink(9, .16, 2300), .12)]

MSIT = dict(sit=1, x=770, y=1512, turn=-.5, hip=296, fLx=-150, fRx=-104, kL=1, kR=1)
def s10(tm, T, voice):
    a, b, d = tm["l2#"]
    m = Actor("lena", [(a[0] + .1, dict(ly=.9, tilt=-10, Rx=20, Ry=62, gR="open", eR=-1)), (a[1] + .1, dict(ly=.2, lx=-.9)), (b[0] - .05, dict(Rx=-46, Ry=64, tilt=-4, lean=-9, bi=1.1)), (b[0] + .62, dict(Rx=-128, Ry=66, eR=-1)), (d[0] - .35, dict(Rx=70, Ry=150, gR="rest", nod=6)), (d[0] - .12, dict(wL=1, eL=-1, lean=-12, tilt=-12, bi=1.25, bo=-.45, ly=.25))],
              start={**MSIT, "Lx": -58, "Ly": 146, "eL": 1, "gL": "fist", "Rx": 72, "Ry": 150, "eR": -1, "gR": "rest", "lx": -.5, "ly": .7, "bi": .8, "bo": -.2, "smile": -.3, "lean": -4, "wLx": 566, "wLy": 1318},
              held={"L": lambda c: spoon(c, 30, 0, 24, 1.0)}, post=lambda t, p: p.update(messy=1, bags=1)); m.voice = voice("l2"); m.prepare(T)
    f = Actor("finn", [(a[0] + .5, dict(lx=.9, ly=-.35, tilt=7)), (b[0] + .5, dict(bi=1.1, smile=-.25)), (d[0] + .15, dict(ly=.45, tilt=2)), (d[1] - .05, dict(ly=-.5, lx=.9, bi=.8, bo=.5, smile=.2, tilt=8, wR=1, eR=1, gR="open")), (d[1] + .32, dict(gR="fist"))],
              start=dict(x=390, turn=.5, Lx=60, Ly=126, Rx=118, Ry=112, eL=1, eR=-1, gL="fist", gR="fist", smile=-.3, bi=.7, lx=.7, ly=.3, wRx=548, wRy=1322, **SIT)).prepare(T)
    cam = Camera(dict(cx=575, cy=1190, z=1.42), [(a[0], dict(z=1.5, cx=585, cy=1175)), (d[0] - .3, dict(z=1.72, cx=590, cy=1175))], {"z": (.6, 1, 0), "cx": (.6, 1, 0), "cy": (.6, 1, 0)})
    def draw(c, t, cm): under_table(c, cm, t, lambda c: (crowd(t, T, .1, 5 * math.sin(t))(c), f.draw(c, t, ), m.draw(c, t)))
    return cam, draw, []

def s11(tm, T, voice):
    a = tm["n9#"][0]
    m = Actor("lena", [(.05, dict(wL=1, lean=-9, lid=1, tilt=-13, smile=.6, bi=.7)), (1.3, dict(wLy=1352)), (1.8, dict(wLy=1330)), (2.4, dict(wLy=1352))],
              start={**MSIT, "x": 738, "hip": 236, "Lx": -150, "Ly": 60, "Rx": 60, "Ry": 150, "eL": 1, "eR": -1, "gL": "fist", "gR": "rest", "wL": 1, "wLx": 424, "wLy": 1330, "bi": 1, "smile": .2, "lean": -3}).prepare(T)
    f = Actor("finn", [(.0, dict(lean=15, tilt=13, lid=1, smile=.55, bi=.6, wL=1, wR=1, x=470)), (a[1] - .55, dict(lid=.1, lx=-.6, ly=.1, smile=.62, bo=.4))],
              start={**SIT, "x": 440, "turn": .5, "hip": 148, "Lx": 60, "Ly": 70, "Rx": 90, "Ry": 60, "eL": -1, "eR": -1, "gL": "open", "gR": "open", "smile": .1, "bi": 1, "lx": .8, "ly": -.3, "wL": 1, "wR": 1, "wLx": 640, "wLy": 1312, "wRx": 672, "wRy": 1268}).prepare(T)
    cam = Camera(dict(cx=570, cy=1185, z=1.60), [(0, dict(cx=560, cy=1170, z=1.80)), (a[1] - .5, dict(cx=480, z=1.52))], {"z": (.5, 1, 0), "cx": (.7, 1, 0)})
    def draw(c, t, cm):
        k = ease((t - a[1] + .55) / .4)
        def hug(c, e):   # her sleeve comes round his back and the hand lies on his arm: without the sleeve it read as his own hand
            x, y = e[0] - 40, e[1]; q = curve([(x - 4, y - 34), (x - 14, y - 6), (x + 6, y + 14), (x + 40, y + 20)]); tube(c, q, 28, SPEC["lena"]["shirt"]); c.drawPath(part(q, .80, .99), pen(31, dark(SPEC["lena"]["shirt"], .34))); hand(c, (x + 54, y + 21), .1, "open", -1, k=1.06)
        def act(c): r = m.draw(c, t); f.draw(c, t); hug(c, r["L"]); dog(c, 130 + 90 * k, 1512, t, .95, 1, look=(.8, -.4), tilt=8 * k, wag=.4 + .6 * k, sad=.2, tongue=k > .3)
        under_table(c, cm, t, act)
    return cam, draw, []

def s12(tm, T, voice):
    dr, q = .62, tm["f1"][0]; hit = dr + .30; lau = tm["f1"][1] + .12; r_ = random.Random(4)
    bits = [dict(vx=r_.uniform(-520, 330), vy=r_.uniform(-1250, -420), y=r_.uniform(1480, 1640), a=r_.uniform(0, 360), w=r_.uniform(-900, 900), k=r_.uniform(.8, 1.0), kind=r_.choice(["spoon", "spoon", "fork", "knife"])) for _ in range(17)]
    m = Actor("lena", [(.30, dict(lean=9, wLx=560, wRx=690)), (dr - .1, dict(lean=16, hx=14)), (dr, dict(wL=0, wR=0, Lx=-130, Ly=20, Rx=130, Ry=16, eL=-1, eR=1, gL="open", gR="open", lean=7, eye=1.35, bi=1.2, bo=1.1, ly=.9, lx=-.5, open=.42, smile=-.3, hip=10)), (hit + .5, dict(open=0, Lx=-112, Ly=60, Rx=112, Ry=56, smile=-.5)), (q - .32, dict(lx=-1, ly=.4, turn=-.62, eye=1.15, bi=1.25, bo=.1, smile=-.3)),
                       (lau, dict(eye=1, smile=1, open=.55, lid=1, bi=.4, bo=.6, lean=9, tilt=9, Lx=-10, Ly=96, eL=1, gL="open", Rx=84, Ry=140, eR=-1, gR="rest", hip=8)), (lau + .5, dict(lean=-8, tilt=-9, open=.8)), (lau + .95, dict(lean=5, tilt=6, open=.55))],
              start=dict(x=765, y=1480, turn=-.35, lx=-.4, ly=.6, smile=.4, bi=.2, wL=1, wR=1, wLx=584, wLy=1214, wRx=716, wRy=1214, eL=1, eR=-1, gL="fist", gR="fist", lean=0), post=lambda t, p: p.update(messy=1, nod=p["nod"] + (7 * abs(math.sin((t - lau) * 15)) if t > lau + .15 else 0)))
    f = Actor("finn", [(dr, dict(lean=-9, eye=1.35, bi=1.1, bo=1.1, ly=.7, lx=.8, open=.25, Lx=-92, Ly=40, Rx=96, Ry=30, eL=-1, eR=1, gL="open", gR="fist", smile=-.2)), (hit + .5, dict(open=0, eye=1.2)), (q - .42, dict(lx=1, ly=-.5, lean=0, eye=1.05, bo=.6, bi=.4)), (q - .1, dict(Lx=-122, Ly=36, Rx=122, Ry=36, eL=-1, eR=1, gR="fist", tilt=10, nod=8, bo=1, bi=.7, smile=.5)), (lau, dict(eye=1, lid=1, smile=1, open=.55, nod=0, tilt=-9, lean=-8, Lx=16, Ly=112, eL=1, Rx=80, Ry=126, eR=-1)), (lau + .55, dict(lean=7, tilt=7)), (lau + 1.0, dict(lean=-5, tilt=-5))],
              start=dict(x=345, y=1500, turn=.45, Rx=100, Ry=44, eR=1, gR="fist", Lx=-72, Ly=130, smile=.5, lx=.8, ly=.2, tilt=4), held={"R": lambda c: spoon(c, 30, 0, -50, .95)}, post=lambda t, p: p.update(nod=p["nod"] + (6 * abs(math.sin((t - lau) * 17 + 1)) if t > lau + .15 else 0)), phase=.7)
    f.voice = voice("f1"); f.prepare(T); m.prepare(T)
    cam = Camera(dict(cx=560, cy=1100, z=1.18), [(hit, dict(shake=9)), (hit + .2, dict(shake=0)), (hit + .3, dict(z=1.10, cy=1120)), (q - .3, dict(cx=575, cy=1090, z=1.30))], {"shake": (6, 1, 0)})
    def draw(c, t, cm):
        def act(c):
            for b_ in sorted(bits, key=lambda b: b["y"]):
                u = t - hit
                if u > 0:
                    tf = (-b_["vy"] + math.sqrt(b_["vy"] ** 2 + 2 * 3600 * (b_["y"] - 1400))) / 3600; w = min(u, tf); x = 645 + b_["vx"] * w; y = 1400 + b_["vy"] * w + 1800 * w * w; ang = b_["a"] + b_["w"] * w; s_ = u - tf
                    if s_ > 0: y -= 26 * abs(math.sin(min(s_ / .22, 1) * math.pi)) if s_ < .22 else 0; ang += 14 * math.sin(s_ * 24) * math.exp(-s_ * 5); c.drawOval(skia.Rect.MakeLTRB(x - 48, b_["y"] - 2, x + 48, b_["y"] + 14), soft((44, 22, 50), 110, 5))
                    b_["now"] = (x, y, ang)
            m_, f_ = None, None
            r = m.draw(c, t); f.draw(c, t)
            if t < dr: hx = (r["L"][0] + r["R"][0]) / 2; box_drawer(c, hx, r["L"][1] + 34); [hand(c, r[s], math.pi / 2, "fist", 1, k=1.06) for s in "LR"]
            else: u = min(t - dr, .30) / .30; v = max(0, t - hit); box_drawer(c, 650 - 6 * u, 1250 + 200 * u * u - 24 * abs(math.sin(min(v / .2, 1) * math.pi)), -9 * u + 3 * math.exp(-v * 7) * math.sin(v * 40))
            for b_ in bits:
                if t - hit > 0: spoon(c, *b_["now"], b_["k"], b_["kind"])
        def cup(c): pass
        kitchen(c, cm, t, act, pot_on=False)
    sf = [(hit, thump(11, .3, 60, 380), .9)] + [(hit + .02 + i * .055 + (i * 7 % 5) * .012, clink(20 + i, .24, 1700 + i * 130), .42 * (1 - i / 16)) for i in range(12)] + [(hit + 1.0, clink(40, .2, 2500), .16)]
    return cam, draw, sf

SHOTS = [Shot(["n1"], s1, .18, .42), Shot(["l1"], s2, .14, .34), Shot(["n2"], s3, .22, .55), Shot(["n3"], s4, .10, .32), Shot(["n4"], s5, .28, .75), Shot(["n5"], s6, .34, .75),
         Shot(["n6"], s7, .20, .55), Shot(["n7"], s8, 1.0, 1.1), Shot(["n8"], s9, 1.25, .45), Shot(["l2"], s10, .35, .65), Shot(["n9"], s11, .95, 1.15), Shot(["f1"], s12, 2.05, 1.75)]
if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "sheet":          # sheet OUT t t t ... : full-size stills, tiled
        from PIL import Image
        ts = [float(x) for x in a[2:]]; ims = still(DIR, LINES, SHOTS, VOICES, FACES, ts, a[1]); w = 360 if len(ims) > 3 else 700; n = min(len(ims), 6 if len(ims) > 3 else 3); h = w * 16 // 9
        out = Image.new("RGB", (n * w, h * ((len(ims) + n - 1) // n)))
        for i, im in enumerate(ims): out.paste(im.resize((w, h), Image.LANCZOS), (i % n * w, i // n * h))
        out.save(a[1], quality=90)
    else: build(DIR, LINES, SHOTS, VOICES, FACES, a[0] if a else f"{DIR}/s3e1.mp4")
