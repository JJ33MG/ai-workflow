"""The Sticks, life lessons 6 (1 Jan 2027): "Dad cheated. So I won."      opening: direct
Who gets it wrong: Dad, because he cannot bear to see Finn sad. Moment: nine games of snakes and ladders, nine paper-crown wins; then the
mug comes down a second too early and Dad's finger is still pushing his own piece down the snake. Finn takes the crown off: "Then it
isn't mine." They play for real. Finn loses. Lesson, once: "I lost. Best game ever." (being taken seriously beats winning).
Mirrored end: "When somebody wins, it's bedtime", and now Finn's finger pushes his own piece down the same snake, with Dad's own bad
acting: "Oh no. What a pity." Object: the paper crown.
Hooks written: 1 "Dad cheated. So I won." (picked: one parent, one child, a contradiction, five words) 2 "Dad lost nine games. On purpose."
3 "I caught Dad cheating." 4 "My dad is the worst at losing." 5 "I won nine times. Dad has a secret."
New: the board with its snake, pieces with the players' own heads, the crown, the chest. No title card, no music."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit2
from sets2 import *
DIR = os.environ.get("STICKS_DIR", "/dev/shm/s3e6")
VOICES = {"N": ("am_puck", 1.05, 1.38), "FINN": ("am_puck", 1.05, 1.38), "ROB": ("am_michael", 1.0, .94)}
FACES = {"N": "finn", "FINN": "finn", "ROB": "rob"}
LINES = [
    ("n1", "N", [("Dad cheated.", .95, .55), ("So I won.", .93, 0)]),
    ("f1", "FINN", [("That's nine times!", 1.0, 0)]),
    ("r1", "ROB", [("Oh no.", .88, .30), ("What a pity.", .88, 0)]),
    ("f2", "FINN", [("Dad?", .92, .45), ("You let me win?", .92, 0)]),
    ("r2", "ROB", [("Only a little.", .92, 0)]),
    ("f3", "FINN", [("All nine times?", .92, 0)]),
    ("f4", "FINN", [("Then it isn't mine.", .88, 0)]),
    ("r3", "ROB", [("I didn't want you to be sad.", .92, 0)]),
    ("f5", "FINN", [("Play for real.", .92, 0)]),
    ("r4", "ROB", [("I won?", .88, 0)]),
    ("n3", "N", [("I lost.", .93, .40), ("Best game ever.", .93, 0)]),
    ("r5", "ROB", [("When somebody wins, it's bedtime.", .95, 0)]),
    ("f6", "FINN", [("Oh no.", .88, .45), ("What a pity.", .88, 0)]),
]
FX, DX, GY = 236, 812, 1500
FINN = dict(x=FX, y=GY, turn=.45, lx=.7, ly=.2, Lx=-62, Ly=150, eL=1, Rx=70, Ry=140, eR=-1)
DAD = dict(x=DX, y=GY, turn=-.45, lx=-.7, ly=.4, Rx=92, Ry=190, eR=-1, Lx=-60, Ly=190, eL=1, **kneel(-1))
P = lambda p: at(ON_TABLE, p)
def tap(s=1): return thump(s, .09, 240, 1500)
def slide(sec=1.1, s=3): n = int(sec * SR); return noise(sec, 900, 3200, s) * np.linspace(.25, 1, n) * np.sin(np.linspace(0, np.pi, n)) ** .6 * (.6 + .4 * np.sin(np.arange(n) / SR * 62))
def chuckle(t, f=6.2, ph=0): return .30 + .55 * abs(math.sin(t * math.pi * f / 2 + ph))
def room(c, cm, t, back, over, pawns, look=(0, 0), crown_at=None, d=None, night=False, dog_kw=None):
    """Players behind the chest, the board on it, their arms over it. pawns = [(who, board point, face)]."""
    def act(c):
        dog(c, 536, 1392, t, .86, 1 if look[0] >= 0 else -1, look=look, **{"wag": .25, "blinks": (), **(dog_kw or {})}); back(c); games_table(c); board(c, ON_TABLE)
        if crown_at: crown(c, *crown_at)
        if d: die(c, *d)
        for w, q, f in sorted(pawns, key=lambda e: e[1][1]): pawn(c, *P(q), .46, w, **f)
        over(c)
    (living_night if night else living)(c, cm, t, act)

def push_insert(c, t, u, who, night=False, still_=()):
    """Close on the board: one finger pushes who's own piece down the big snake. u 0-1."""
    cm = dict(cx=540, cy=1000, z=1.0 + .02 * t, rot=-1.5, shake=0); dad = who == "rob"; s = 1 if dad else -1
    def act(c):
        c.drawRect(skia.Rect.MakeLTRB(-400, -300, 1500, 2300), fill(lite(WOOD, .22))); [c.drawLine(-400, y, 1500, y + 20, pen(5, dark(WOOD, .06), 90)) for y in range(-200, 2300, 170)]
        board(c, UP_CLOSE); x, y = at(UP_CLOSE, snake_at(u)); others = [*still_, (who, (x, y), dict(turn=-.3 * s, lx=s * .8, ly=-.2, smile=-.5 if u > .04 else .1, bi=1.0, bo=.2, eye=1.15))]
        for w, q, f in sorted(others, key=lambda e: e[1][1]): pawn(c, *q, 1.45, w, **f)
        hx, hy = x + s * 158, y - 106; k = 3.0 if dad else 2.5; e = (hx + s * 560, hy + 250); p = curve([(hx + s * 30, hy + 8), (hx + s * 260, hy + 70), e])
        c.save(); c.translate(6, 60); c.drawPath(p, soft((40, 18, 44), 70, 16)) if False else None; c.restore()
        if dad: c.drawPath(part(p, 0, .40), pen(40)); tube(c, part(p, .30, 1), 104, SPEC["rob"]["shirt"], 9); c.drawPath(part(p, .27, .33), pen(118)); c.drawPath(part(p, .275, .325), pen(102, dark(SPEC["rob"]["shirt"], .3)))
        else: c.drawPath(p, pen(36))
        hand(c, (hx, hy), math.pi - .10 if dad else .10, "point", -s, None, k, 3.2)
    layer(c, cm, 1.0, act)
    if night: grade(c, tint=(255, 230, 196), amb=(96, 92, 152), pool=(440, 900), rad_=1060, glow=.10, vig=.45)
    else: grade(c, tint=(255, 248, 234), amb=(182, 164, 180), pool=(500, 860), glow=.10)
def pushed(t, a, b): return ease((t - a) / (b - a)) * .94

def s1(tm, T, voice):
    a, b = tm["n1#"]; cut = b[0] - .10
    f = Actor("finn", [(cut + .04, dict(wR=0, Rx=116, Ry=-112, Lx=-116, Ly=-110, smile=1, lx=.2, ly=-.5)), (cut + .10, dict(hip=18)), (cut + .28, dict(hip=0))],
              start={**FINN, "smile": .9, "bi": .4, "bo": .8, "wR": 1, "wRx": 388, "wRy": 1196, "gL": "open", "gR": "open", "eL": 1, "eR": -1, "eye": 1.1}, blink=False).prepare(T)
    d = Actor("rob", [(cut + .55, dict(lx=-.9, ly=.1))], start={**DAD, "smile": .05, "bi": .6, "bo": .9, "lx": .5, "ly": -1, "tilt": 6, "gL": "rest"}, blink=False, post=lambda t, p: p.update(open=.16)).prepare(T)
    cam = Camera(dict(cx=524, cy=1075, z=1.18), [(cut - .1, dict(z=1.22))])
    def draw(c, t, cm):
        if t < cut: push_insert(c, t, pushed(t, -.18, cut - .05), "rob", still_=[("finn", at(UP_CLOSE, sq(35)), dict(turn=-.3, lx=-.5, ly=-.2, smile=.6))]); return
        r = []
        def back(c): q = f.draw(c, t, defer="LR"); wear_crown(c, q, 0, 10 * abs(math.sin(clamp((t - cut) / .4) * math.pi))); r[:] = [q, d.draw(c, t, defer="LR")]
        room(c, cm, t, back, lambda c: [q["arm"](c) for q in r], [("finn", sq(36), dict(smile=1, turn=.3)), ("rob", snake_at(.94), dict(smile=-.4, turn=-.3))], (-.6, -.4), d=(700, 1278, .55, 12, 2))
    return cam, draw, [(0, slide(cut - .05), .30), (cut, tap(4), .5)]

def s2(tm, T, voice):
    q, a = tm["f1"], tm["r1#"]; a, b = a; cut = a[0] - .16
    f = Actor("finn", [(.3, dict(tilt=6)), (q[1], dict(tilt=-4))], start={**FINN, "smile": 1, "bi": .5, "bo": .8, "lx": .8, "ly": -.1, "Lx": -116, "Ly": -104, "Rx": 112, "Ry": -108, "gL": "open", "gR": "open"}, blink=False, post=lambda t, p: p.update(hip=p["hip"] + 12 * abs(math.sin(t * 9)) * (t < cut))); f.voice = voice("f1"); f.prepare(T)
    d = Actor("rob", [(a[0] + .02, dict(tilt=-15, lean=7, lid=1, smile=-.75, bi=1.2, bo=.6, wL=1)), (b[0] - .05, dict(tilt=-18)), (b[1] + .05, dict(wL=0, gL="rest", lid=0, lx=.0, ly=-.1, eye=1.1, eL=1, smile=.55, bi=.5, bo=.8, tilt=-8)), (b[1] + .55, dict(lx=-.9, smile=.2))],
              start={**DAD, "smile": -.1, "bi": .8, "bo": .5, "wLx": DX - 104, "wLy": 872, "eL": -1, "gL": "open"}, blink=False); d.voice = voice("r1"); d.prepare(T)
    cam = Camera(dict(cx=400, cy=1060, z=1.34), [(.1, dict(z=1.40))], cuts=[(cut, dict(cx=742, cy=985, z=1.72))])
    def draw(c, t, cm):
        r = []
        def back(c): h = f.draw(c, t, defer="LR"); wear_crown(c, h, 3 * math.sin(t * 9)); r[:] = [h, d.draw(c, t, defer="LR")]
        room(c, cm, t, back, lambda c: [h["arm"](c) for h in r], [("finn", sq(36), dict(smile=1, turn=.3)), ("rob", snake_at(.94), dict(smile=-.4, turn=-.3))], (-.5, -.4) if t < cut else (.9, -.3), d=(700, 1278, .55, 12, 2))
    return cam, draw, []

def s3(tm, T, voice):
    a, b = tm["f2#"]; dn = 1.30; cut = a[0] - .30
    f = Actor("finn", [(dn, dict(wRx=332, wRy=1222, tilt=0, ly=.3, lid=0)), (dn + .22, dict(eye=1.35, bo=1, bi=.9, smile=-.1, lx=.9, ly=.7)), (cut, dict(ly=.1)), (b[0] - .1, dict(bi=1.1, smile=-.35, tilt=7))],
              start={**FINN, "tilt": -10, "smile": .1, "wR": 1, "wRx": 306, "wRy": 1090, "eR": 1, "gR": "fist", "lid": 1}, blink=False); f.voice = voice("f2"); f.prepare(T)
    U = lambda t: ease((t - .10) / 1.45) * .62 if t < dn + .25 else ease((dn + .15) / 1.45) * .62
    def post(t, p): x, y = P(snake_at(U(t))); p.update(wL=1, wLx=x + 42, wLy=y - 34)
    d = Actor("rob", [(.35, dict(lx=-.9, ly=-.1)), (.75, dict(lx=-.6, ly=.8)), (dn + .26, dict(lx=-.9, ly=-.15, eye=1.4, bo=1, bi=.9, smile=-.45, lean=-9)), (dn + .7, dict(smile=.25, bi=1.3))],
              start={**DAD, "lean": -12, "smile": .25, "bi": .1, "bo": .5, "ly": .8, "eL": 1, "gL": "point"}, blink=False, post=post).prepare(T)
    cam = Camera(dict(cx=524, cy=1075, z=1.18), [(.1, dict(z=1.20)), (dn + .2, dict(z=1.24))], cuts=[(cut, dict(cx=296, cy=1040, z=2.0))])
    def draw(c, t, cm):
        r = []
        def back(c): h = f.draw(c, t, defer="R"); wear_crown(c, h); r[:] = [h, d.draw(c, t, defer="LR")]
        def over(c):
            h = r[0]["R"]; c.save(); c.translate(h[0] - 18, h[1] + 6); c.rotate(-16 * clamp((dn + .1 - t) / .2)); c.scale(1.45, 1.45); mug(c, 0, 0, (222, 92, 84)); c.restore(); r[0]["arm"](c); r[1]["arm"](c)
        lk = (.9, .3) if t < dn + .5 else (-.9, -.3)
        room(c, cm, t, back, over, [("finn", sq(35), dict(smile=.6, turn=.3)), ("rob", snake_at(U(t)), dict(smile=-.5, turn=-.3, bi=1))], lk, d=(700, 1278, .55, 12, 6), dog_kw=dict(wag=0))
    return cam, draw, [(.12, slide(1.3, 7), .16), (dn + .18, thump(8, .12, 180, 900), .4)]

def s4(tm, T, voice):
    a = tm["r2"]; q = tm["f3"]
    d = Actor("rob", [(a[0] - .1, dict(smile=.45, tilt=6)), (a[1] + .1, dict(smile=.2)), (q[0] + .25, dict(lx=.9, ly=-.5, smile=-.1)), (q[1] + .05, dict(lx=.4, ly=.9, smile=-.45, bi=1.25, bo=-.2, tilt=-6, nod=8)), (q[1] + .55, dict(lx=-.6, ly=.5))],
              start={**DAD, "smile": .3, "bi": 1.2, "bo": .5, "lx": -.9, "ly": .1, "wR": 1, "wRx": DX + 74, "wRy": 985, "eR": 1, "gR": "open"}, blink=False, post=lambda t, p: p.update(wRy=p["wRy"] + 7 * math.sin(t * 15) * (t < q[1]))); d.voice = voice("r2"); d.prepare(T)
    f = Actor("finn", [], start={**FINN, "bi": 1, "smile": -.3}).prepare(T)
    cam = Camera(dict(cx=772, cy=985, z=1.82), [(.1, dict(z=1.92))])
    def draw(c, t, cm):
        r = []
        def back(c): h = f.draw(c, t, defer="LR"); wear_crown(c, h); r[:] = [h, d.draw(c, t)]
        room(c, cm, t, back, lambda c: r[0]["arm"](c), [("finn", sq(35), dict(smile=.6, turn=.3)), ("rob", snake_at(.5), dict(smile=-.5, turn=-.3))], (.9, -.3), dog_kw=dict(wag=0))
    return cam, draw, []

def s5(tm, T, voice):
    a, b = tm["f4"]; up, off = .10, .55; dn = b + .25
    f = Actor("finn", [(up, dict(wL=1, wR=1, eL=-1, eR=1)), (off, dict(eL=1, eR=-1, wLx=FX - 24, wLy=1200, wRx=FX + 112, wRy=1196, ly=.9, lx=.5, nod=6)), (a - .1, dict(smile=-.4)), (b + .1, dict(lx=.9, ly=-.1, bi=1.1)), (dn, dict(wLx=FX + 74, wLy=1226, wRx=FX + 190, wRy=1222, ly=.7)), (dn + .5, dict(wL=0, wR=0, gL="rest", gR="rest", lx=.3, ly=1))],
              start={**FINN, "bi": 1.0, "bo": .1, "smile": -.3, "ly": .5, "gL": "fist", "gR": "fist", "wLx": FX - 88, "wLy": 972, "wRx": FX + 124, "wRy": 972}, blink=False); f.voice = voice("f4"); f.prepare(T)
    d = Actor("rob", [(a, dict(ly=.6))], start={**DAD, "smile": -.5, "bi": 1.25, "bo": -.1}, phase=.4).prepare(T)
    cam = Camera(dict(cx=300, cy=1070, z=1.78), [(.1, dict(z=1.9)), (dn, dict(cx=340, cy=1120, z=1.7))])
    on = off - .03
    def draw(c, t, cm):
        r = []
        def back(c):
            h = f.draw(c, t, defer="LR"); r[:] = [h, d.draw(c, t, defer="LR")]
            if t < on: wear_crown(c, h)
        def over(c):
            h = r[0]; x, y = (h["L"][0] + h["R"][0]) / 2, (h["L"][1] + h["R"][1]) / 2
            if on <= t < dn + .5: crown(c, x, y + 10, (h["R"][1] - h["L"][1]) * .2, .70 + .28 * clamp(1 - (t - on) / .2))
            h["arm"](c); r[1]["arm"](c)
        room(c, cm, t, back, over, [("finn", sq(35), dict(smile=.6, turn=.3)), ("rob", snake_at(.5), dict(smile=-.5, turn=-.3))], (-.9, -.2), crown_at=CROWN if t >= dn + .5 else None, dog_kw=dict(wag=0, sad=.6))
    return cam, draw, [(on, noise(.18, 1800, 8000, 5) * np.linspace(1, .2, int(.18 * SR)), .14), (dn + .42, tap(6), .28)]
CROWN = (FX + 132, 1236, 0, .70)

def s6(tm, T, voice):
    a, q = tm["r3"], tm["f5"]; cut = q[0] - .22
    d = Actor("rob", [(a[0], dict(lx=-.8, ly=.1, tilt=-5)), (a[1] + .05, dict(ly=.6)), (cut, dict(ly=-.1, bi=.9, smile=-.1)), (q[1] + .25, dict(nod=10, smile=.35, bi=.5))], start={**DAD, "smile": -.45, "bi": 1.25, "bo": -.1, "lx": -.3, "ly": .9, "lean": -5}, blink=False); d.voice = voice("r3"); d.prepare(T)
    f = Actor("finn", [(a[1] - .1, dict(lx=.9, ly=-.2)), (cut + .05, dict(bi=-.75, bo=.1, smile=.15, lean=8, wR=1)), (cut + .28, dict(gR="open"))], start={**FINN, "smile": -.35, "bi": 1.0, "lx": .4, "ly": .8, "wRx": 372, "wRy": 1180, "eR": 1, "gR": "fist"}, blink=False); f.voice = voice("f5"); f.prepare(T)
    cam = Camera(dict(cx=720, cy=1010, z=1.62), [(.1, dict(z=1.7))], cuts=[(cut, dict(cx=400, cy=1085, z=1.56))])
    fall = cut + .28
    def draw(c, t, cm):
        r = []
        def back(c): r[:] = [f.draw(c, t, defer="LR"), d.draw(c, t, defer="LR")]
        u = clamp((t - fall) / .34); D = None if t < fall else (392 + 90 * u + 260 * u, 1188 + 90 * u - 60 * abs(math.sin(u * math.pi * 2)) * (1 - u * .6), .62, 500 * (1 - u), 3)
        room(c, cm, t, back, lambda c: [h["arm"](c) for h in r], [("finn", sq(1), dict(smile=.4, turn=.3, bi=-.6)), ("rob", (200, 950), dict(smile=.2, turn=-.3, bi=-.4))], (.8, -.3) if t < cut else (-.8, -.3), crown_at=CROWN, d=D, dog_kw=dict(wag=0 if t < cut else .6))
    return cam, draw, [(fall + .17, tap(11), .4), (fall + .34, tap(12), .3)]

def s7(tm, T, voice):
    c1, c2 = 1.25, 2.75
    f = Actor("finn", [(.05, dict(lean=17)), (.5, dict(lx=.9, ly=-.3)), (c2 - .1, dict(lean=0, bi=1.1, bo=1, eye=1.4, smile=-.3, open=.8, lx=.6, ly=.8, wL=1, wR=1, wLx=FX - 92, wLy=980, wRx=FX + 104, wRy=980, gL="open", gR="open", eL=1, eR=-1)), (c2 + .55, dict(joy=1, smile=1, open=0, lean=-8, tilt=-9, bi=.3, wL=0, wR=0, Lx=-20, Ly=116, Rx=36, Ry=118))],
              start={**FINN, "bi": -.9, "bo": 0, "smile": .05, "lean": 9, "ly": .7, "joy": 0}, blink=False, post=lambda t, p: p.update(open=max(p["open"], chuckle(t, 7.2) * (t > c2 + .65)), nod=p["nod"] + 6 * abs(math.sin(t * 11)) * (t > c2 + .65))).prepare(T)
    d = Actor("rob", [(.05, dict(lean=-16)), (.6, dict(lx=-.9, ly=-.1)), (c2, dict(lean=-3, bi=1.1, bo=.8, eye=1.2, smile=-.3, lx=-.9, ly=0)), (c2 + 1.0, dict(smile=.7, bi=.5))], start={**DAD, "bi": -.9, "bo": 0, "smile": .05, "lean": -8, "ly": .8}, phase=.3, blink=False).prepare(T)
    cam = Camera(dict(cx=524, cy=1050, z=1.18), [(.05, dict(z=1.25))], cuts=[(c2, dict(cx=330, cy=1050, z=1.66))])
    def draw(c, t, cm):
        if c1 <= t < c2:
            u = ease((t - c1 - .34) / .80) * .94; cm = dict(cx=540, cy=1000 + 40 * u, z=1.02 + .03 * (t - c1), rot=1.5, shake=5 * (0 < u < .9)); x, y = at(UP_CLOSE, snake_at(u))
            def act(c):
                c.drawRect(skia.Rect.MakeLTRB(-400, -300, 1500, 2300), fill(lite(WOOD, .22))); board(c, UP_CLOSE); dd = ("rob", at(UP_CLOSE, sq(29)), dict(turn=-.3, lx=-.8, ly=.5, smile=.1, bi=.8, bo=.6))
                c.save(); hop = 60 * abs(math.sin(clamp((t - c1) / .28) * math.pi)); me = ("finn", (x, y - hop), dict(turn=.2, eye=1.3, bi=1.1, bo=1, smile=-.3, open=.9 if u > .02 else .1, ly=.6))
                for w, q, k in sorted((dd, me), key=lambda e: e[1][1]): pawn(c, *q, 1.45, w, **k)
                c.restore()
                if .05 < u < .9: [c.drawLine(x + a, y - 300 - 20 * i, x + a, y - 380 - 44 * i, pen(8, (255, 255, 255), 190)) for i, a in enumerate((-60, 0, 60))]
            layer(c, cm, 1.0, act); grade(c, tint=(255, 248, 234), amb=(182, 164, 180), pool=(500, 860), glow=.10); return
        r = []
        def back(c): r[:] = [f.draw(c, t, defer="LR"), d.draw(c, t, defer="LR")]
        fp, dp = (sq(35), sq(29)) if t < c1 else (snake_at(.94), sq(29))
        u = clamp(t / .45); D = (600 + 90 * u, 1278 - 90 * abs(math.sin(u * math.pi * 1.5)) * (1 - u * .7), .62, 620 * (1 - u), 1)
        room(c, cm, t, back, lambda c: [h["arm"](c) for h in r], [("finn", fp, dict(smile=.2, turn=.3, bi=-.7)), ("rob", dp, dict(smile=.1, turn=-.3, bi=-.7))], (.7 * math.sin(t * 5), .3), crown_at=CROWN, d=D, dog_kw=dict(wag=.5))
    return cam, draw, [(.28, tap(21), .4), (.45, tap(22), .3), (c1 + .28, tap(23), .5), (c1 + .36, whoosh(.8, 6, 500, 3000)[::-1], .34), (c1 + 1.12, thump(9, .14, 120, 700), .5)]

def s8(tm, T, voice):
    a, b = tm["r4"]; go = .12; th = b + 1.05; fl = .46
    G = P(sq(36)); S0 = P(sq(35)); K = lambda t: ease((t - go) / .5)
    def dp(t): k = K(t); return sq(35)[0] + (sq(36)[0] - sq(35)[0]) * k, sq(35)[1]
    def post(t, p):
        if t < go + .9: x, y = P(dp(t)); p.update(wL=1, wLx=x + 34, wLy=y - 34)
    d = Actor("rob", [(go + .9, dict(wL=0, Lx=-50, Ly=150, gL="open", lean=-3)), (a - .15, dict(lx=-.9, ly=-.1, eye=1.25, bi=1.2, bo=.7, smile=-.25)), (th + fl, dict(ly=-1, nod=12, eye=1.3, smile=.2)), (th + fl + .28, dict(joy=1, smile=1, bi=.3, lean=3, Lx=-150, Ly=-70, Rx=150, Ry=-70, gL="open", gR="open", eL=-1, eR=1))],
              start={**DAD, "lean": -14, "bi": .7, "bo": .3, "smile": 0, "joy": 0, "gL": "point", "ly": .8}, blink=False, post=post); d.voice = voice("r4"); d.prepare(T)
    f = Actor("finn", [(a - .2, dict(ly=1, lx=.3, nod=10, smile=-.3, bi=1)), (b + .45, dict(lx=.9, ly=-.2, nod=0, smile=.95, bi=.4, bo=.9)), (b + .40, dict(wR=1, gR="fist")), (th - .22, dict(wRx=FX + 30, wRy=1090, lean=-9)), (th - .02, dict(wRx=FX + 170, wRy=1020, lean=10, gR="open")), (th + .5, dict(wR=0, Rx=112, Ry=-90, Lx=-112, Ly=-90, joy=1, lean=0, gL="open"))],
              start={**FINN, "smile": .1, "bi": .7, "ly": .7, "joy": 0, "wRx": CROWN[0] + 24, "wRy": 1214, "eR": 1}, blink=False, spring={"wRx": (4.5, .8, 0), "wRy": (4.5, .8, 0)}).prepare(T)
    cam = Camera(dict(cx=540, cy=1060, z=1.18), [(.1, dict(z=1.20))], cuts=[(a - .22, dict(cx=758, cy=985, z=1.72)), (b + .28, dict(cx=524, cy=1045, z=1.19))])
    gr = b + .62
    def draw(c, t, cm):
        r = []; u = (t - th) / fl
        def back(c):
            r[:] = [f.draw(c, t, defer="LR"), d.draw(c, t, defer="LR")]
            if u >= 1: wear_crown(c, r[1], 9 + 9 * math.exp(-(t - th - fl) * 5) * math.cos((t - th - fl) * 16))
        def over(c):
            h = r[0]["R"]
            if gr <= t < th: crown(c, h[0] + 16, h[1] + 8, -10, .72)
            r[0]["arm"](c); r[1]["arm"](c)
            if 0 <= u < 1: x0, y0 = FX + 186, 1020; x1, y1 = r[1]["head"][0] - 8, r[1]["head"][1] - 64; crown(c, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - 4 * 120 * u * (1 - u), 378 * u, .72 + .26 * u)
        lk = (.8, -.3) if t < b + .3 else (-.8, -.3) if t < th else (.8, -.7)
        room(c, cm, t, back, over, [("finn", snake_at(.94), dict(smile=.2, turn=.3)), ("rob", dp(t), dict(smile=.9, turn=-.3))], lk, crown_at=CROWN if t < gr else None, d=(700, 1278, .55, 12, 1), dog_kw=dict(wag=0 if t < th + fl else 1, tongue=t > th + fl))
    return cam, draw, [(go + .5, tap(31), .5), (th - .04, whoosh(.42, 9, 700, 3200), .26), (th + fl, tap(33), .4)]

def s9(tm, T, voice):
    a, b = tm["n3#"]
    def dance(t, p): w = math.sin(t * 8.6); p["lean"] += 9 * w; p["tilt"] += 8 * math.sin(t * 8.6 + .9); p["Lx"] += 26 * w; p["Rx"] += 26 * w; p["Ly"] += 24 * abs(w); p["Ry"] += 24 * (1 - abs(w)); p["hip"] += 9 * abs(w); p["open"] = chuckle(t, 5.6) * (not (a[0] - .1 < t < a[1]))
    d = Actor("rob", [], start={**DAD, "smile": 1, "joy": 1, "bi": .3, "bo": .7, "Lx": -150, "Ly": -96, "Rx": 150, "Ry": -96, "eL": -1, "eR": 1, "gL": "fist", "gR": "fist"}, post=dance, blink=False).prepare(T)
    f = Actor("finn", [(a[0] - .1, dict(joy=0, lx=.9, ly=-.3)), (b[0], dict(tilt=5)), (b[1] + .1, dict(joy=1, tilt=-7))], start={**FINN, "smile": 1, "joy": 1, "bi": .4, "bo": .8, "eye": 1.1, "Lx": -40, "Ly": 122, "Rx": 40, "Ry": 122, "lean": -5, "gL": "open", "gR": "open"}, post=lambda t, p: p.update(open=chuckle(t, 7.2, 1) * (t < a[0] - .1 or t > b[1] + .2), hip=p["hip"] + 6 * abs(math.sin(t * 10))), blink=False).prepare(T)
    cam = Camera(dict(cx=524, cy=1050, z=1.15), [(.1, dict(z=1.20))], {"z": (.5, 1, 0)})
    def draw(c, t, cm):
        r = []
        def back(c): r[:] = [f.draw(c, t, defer="LR"), d.draw(c, t, defer="LR")]; wear_crown(c, r[1], 9 + 3 * math.sin(t * 8.6))
        room(c, cm, t, back, lambda c: [h["arm"](c) for h in r], [("finn", snake_at(.94), dict(smile=.8, turn=.3)), ("rob", sq(36), dict(smile=.9, turn=-.3))], (.7, -.5), d=(700, 1278, .55, 12, 1), dog_kw=dict(wag=1, tongue=True))
    return cam, draw, [(.05 + i * .365, thump(60 + i, .1, 80, 360), .16) for i in range(int(T / .365))]

def s10(tm, T, voice):
    q = tm["r5"]; a, b = tm["f6#"]; c1 = q[1] + .35; c2 = b[0] - .20
    d = Actor("rob", [(q[0] - .55, dict(lid=.9)), (q[0] - .1, dict(lid=.25, wR=0)), (q[1] + .05, dict(lid=.6, tilt=8)), (c2, dict(lid=1, tilt=13, nod=10, lean=-4))], start={**DAD, "smile": .2, "bi": .4, "lid": .3, "tilt": 5, "wR": 1, "wRx": DX - 20, "wRy": 975, "eR": 1, "gR": "open"}, blink=False, post=lambda t, p: p.update(open=max(p["open"], .85 * math.sin(math.pi * clamp((t - .05) / .75))))); d.voice = voice("r5"); d.prepare(T)
    f = Actor("finn", [(q[0] + .6, dict(lx=.9, ly=-.2, eye=1.25, bo=.8, smile=-.1)), (q[1] - .05, dict(lx=.5, ly=.9)), (c2 - .05, dict(wL=1, tilt=-15, lean=-6, lid=1, smile=-.7, bi=1.2, bo=.6)), (b[1] + .08, dict(wL=0, gL="rest", lid=0, lx=0, ly=-.1, eye=1.1, smile=.75, bi=.5, bo=.8, tilt=-6))],
              start={**FINN, "smile": .6, "bi": .5, "bo": .4, "ly": .7, "wLx": FX - 34, "wLy": 962, "eL": 1, "gL": "open", "eye": 1}, blink=False); f.voice = voice("f6"); f.prepare(T)
    cam = Camera(dict(cx=528, cy=1055, z=1.17), [(.1, dict(z=1.21))], cuts=[(c2, dict(cx=300, cy=1040, z=1.72))])
    def draw(c, t, cm):
        if c1 <= t < c2: push_insert(c, t - c1, pushed(t, c1 + .05, c2 - .05), "finn", True, still_=[("rob", at(UP_CLOSE, sq(32)), dict(turn=-.3, lid=.9, smile=.1))]); return
        r = []
        def back(c): r[:] = [f.draw(c, t, defer="LR"), d.draw(c, t, defer="LR")]; wear_crown(c, r[1], 9)
        room(c, cm, t, back, lambda c: [h["arm"](c) for h in r], [("finn", snake_at(.0) if t < c1 else snake_at(.94), dict(smile=.5 if t < c1 else -.4, turn=.3)), ("rob", sq(32), dict(smile=.1, turn=-.3))], (-.8, -.3), d=(700, 1278, .55, 12, 2), night=True, dog_kw=dict(wag=.2, sad=.3))
    return cam, draw, [(0, noise(T, 90, 420, 31) * .5, .03), (c1, slide(c2 - c1, 13), .28)]

SHOTS = [Shot(["n1"], s1, .16, .30), Shot(["f1", "r1"], s2, .10, 1.00, .40), Shot(["f2"], s3, 2.45, .35), Shot(["r2", "f3"], s4, .30, 1.05, .40), Shot(["f4"], s5, 1.30, 1.15), Shot(["r3", "f5"], s6, .35, .70, .55),
         Shot([], s7, 0, 4.35), Shot(["r4"], s8, 1.15, 2.30), Shot(["n3"], s9, .75, .70), Shot(["r5", "f6"], s10, 1.05, 1.05, .75)]
if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "sheet":          # sheet OUT t t t ... : stills, tiled (3 or fewer = large)
        from PIL import Image
        ts = [float(x) for x in a[2:]]; ims = still(DIR, LINES, SHOTS, VOICES, FACES, ts, a[1]); w = 330 if len(ims) > 3 else 700; n = min(len(ims), 7 if len(ims) > 3 else 3); h = w * 16 // 9
        out = Image.new("RGB", (n * w, h * ((len(ims) + n - 1) // n)))
        for i, im in enumerate(ims): out.paste(im.resize((w, h), Image.LANCZOS), (i % n * w, i // n * h))
        out.save(a[1], quality=90)
    else: build(DIR, LINES, SHOTS, VOICES, FACES, a[0] if a else f"{DIR}/s3e6.mp4")
