"""The Sticks, life lessons 7 (2 Jan 2027): "I told Dad I hated him."      opening: story
Who gets it wrong: Finn. Moment: bedtime, Biscuit comes straight from the mud into his bed, Dad takes the dog out, and three words come out.
He is frightened by his own words; nobody punishes him. Next morning Dad cuts the crusts off his sandwich all the same, and eats
them himself, like always. Finn puts a note in Dad's lunch. Lesson, once: "I was angry. I still love you."
Mirrored end: Finn stands as high as Dad again, the dog between them again, but now he cuts Dad's crusts and eats them, like Dad does:
"I hate crusts." "Me too." (Dad never liked them either.) The word of the first line comes back with its meaning turned round, so the
end runs into the beginning. Object: the crusts of the sandwich.
Hooks written: 1 "I told Dad I hated him." (picked: one parent, one child, the thing you can't unsay) 2 "I said the worst thing to Dad.
He made me a sandwich." 3 "Dad ate my crusts for six years." (gives the twist away) 4 "Three words I couldn't take back." 5 "I hated Dad for
one night." New: Finn's bedroom (evening, night), his pyjamas, the worktop, the sandwich, lunch boxes, Dad's canteen. No title card, no music."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit2
from sets2 import *
from sets2 import _cached
DIR = os.environ.get("STICKS_DIR", "/dev/shm/s3e7")
VOICES = {"N": ("am_puck", 1.05, 1.38), "FINN": ("am_puck", 1.05, 1.38), "ROB": ("am_michael", 1.0, .94)}
FACES = {"N": "finn", "FINN": "finn", "ROB": "rob"}
LINES = [
    ("n1", "N", [("I told Dad I hated him.", .95, 0)]),
    ("f1", "FINN", [("I hate you!", .95, 0)]),
    ("r1", "ROB", [("Good night, Finn.", .88, 0)]),
    ("n2", "N", [("It was only muddy paws.", .92, .40), ("I couldn't take it back.", .90, 0)]),
    ("n3", "N", [("He still cut my crusts off.", .93, .45), ("And ate them. Like always.", .93, 0)]),
    ("n4", "N", [("I was angry.", .90, .35), ("I still love you.", .88, 0)]),
    ("n5", "N", [("Next day, I cut his.", .93, 0)]),
    ("f2", "FINN", [("I hate crusts.", .90, 0)]),
    ("r2", "ROB", [("Me too.", .88, 0)]),
]
MUD, CRUST, CRUMB, JAM = (112, 74, 52), (190, 126, 70), (255, 244, 218), (206, 62, 74)
SHEET, PYJ = (236, 240, 250), (122, 176, 214)
def air(T, v=.03, lo=160, hi=800): n = int(T * SR); return (0, noise(T, lo, hi, 21) * np.minimum(1, np.minimum(np.arange(n), np.arange(n)[::-1]) / 1500), v)
def rustle(sec, seed): n = int(sec * SR); a = noise(sec, 1800, 9000, seed); g = np.interp(np.arange(n), np.linspace(0, n, 14), np.random.default_rng(seed).uniform(.15, 1, 14)); return a * g * np.minimum(1, np.minimum(np.arange(n), np.arange(n)[::-1]) / 400)
def crunch(seed=1, n=4, gap=.24):
    out = np.zeros(int((n * gap + .2) * SR))
    for i in range(n):
        for j in range(3): q = noise(.05, 900, 5200, seed + 7 * i + j) * np.exp(-np.arange(int(.05 * SR)) / SR * 70); k = int((i * gap + j * .026) * SR); out[k:k + len(q)] += q * (1 - .14 * i) * (1, .6, .4)[j]
    return out / np.abs(out).max()
def saw(sec, seed=3, f=3.4): n = int(sec * SR); return noise(sec, 700, 4200, seed) * np.abs(np.sin(np.arange(n) / SR * math.pi * f)) ** 1.5 * np.minimum(1, np.minimum(np.arange(n), np.arange(n)[::-1]) / 900)
CALM = {"wRx": (3.0, .92, 0), "wRy": (3.0, .92, 0)}      # a hand with food in it does not overshoot into an eye
def chew(p, t, a, b, f=2.1, amp=.34):
    """Lips shut, the jaw goes round."""
    if a < t < b: w = math.sin((t - a) * math.pi * 2 * f); p["smile"] += amp * w; p["nod"] += 2.6 * w; p["tilt"] += 1.2 * math.cos((t - a) * math.pi * 2 * f)
def cheek(c, h, t, side=1, k=1.0):
    """A full cheek on a head that draw() returned."""
    p, r = h["pose"], h["r"] / 100; c.save(); c.translate(*h["head"]); c.translate(0, r * 80); c.rotate(p["tilt"] + p["lean"] * .35); c.translate(0, -r * 80); c.scale(r, r); f = p["turn"] * 36
    b = oval(f + side * 57, 50, (25 + 2 * math.sin(t * 13)) * k, 21 * k); c.drawPath(b, fill((255, 236, 226))); c.drawArc(b.getBounds(), 300 if side > 0 else 60, 180, False, pen(5)); c.restore()

# ---------- the sandwich ----------
def crust(c, x, y, ang=0, k=1.0, L=58):
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(k, k); shape(c, rrect(-L, -12, L, 12, 9), CRUST, ol=5); c.drawLine(-L + 9, 7, L - 9, 7, pen(7, CRUMB)); c.restore()
def sandwich(c, x, y, k=1.0, bad=0.0):
    """On a plate, seen from the front: white bread, jam, white bread. bad = a six-year-old cut it."""
    c.save(); c.translate(x, y); c.scale(k, k); plate(c, 0, 4, 1.5); w = 9 * bad
    for y0, y1, col in ((-16, 0, CRUMB), (-26, -14, JAM), (-44, -24, CRUMB)): shape(c, poly([(-70 + w, y0), (66 - 2 * w, y0 + w), (72 - w, y1), (-76, y1 + .3 * w)]), col, ol=4.5)
    shape(c, poly([(-52, -74 + w), (50 - w, -70 - w * .6), (68 - 2 * w, -42 + w), (-70 + w, -42)]), lite(CRUMB, .2), ol=4.5)
    if bad: shape(c, oval(40, 2, 9, 5), JAM, ol=3.5); c.drawLine(-46, -58, -20, -50, pen(4, (226, 196, 150)))
    c.restore()
def lunchbox(c, x, y, col, label, open_=1.0, front=False, k=1.0):
    """Once behind what goes in, once with front=True. open_ 0 = the lid is on."""
    c.save(); c.translate(x, y); c.scale(k, k)
    if not front:
        c.drawOval(skia.Rect.MakeLTRB(-130, -8, 136, 16), soft((44, 22, 50), 130, 7))
        if open_ > .02: h = 84 * open_; shape(c, rrect(-112, -84 - h, 112, -78, 16), lite(col, .22)); c.drawPath(rrect(-94, -70 - h, 94, -88, 10), pen(3.6, dark(col, .3))) if h > 40 else None
        shape(c, oval(0, -82, 108, 13), dark(col, .45), ol=5)
    else:
        shape(c, rrect(-116, -84, 116, 0, 16), col); text(c, label, 0, -20, 62, (255, 250, 236))
        for s in (-1, 1): shape(c, rrect(s * 84 - 12, -92, s * 84 + 12, -62, 5), (246, 206, 92), ol=4)
        if open_ <= .02: shape(c, rrect(-122, -108, 122, -78, 12), lite(col, .16))
    c.restore()
def sheet_note(c):
    for s, y, col in (("I WAS", -96, "u"), ("ANGRY.", -50, "r"), ("I STILL", 4, "u"), ("LOVE YOU.", 50, "r")): text(c, s, 0, y, 46 if s != "LOVE YOU." else 40, CRAY[col])
    text(c, "Finn", -30, 116, 40, CRAY["k"]); h = skia.Path(); h.moveTo(42, 124); h.cubicTo(6, 100, 16, 74, 42, 92); h.cubicTo(68, 74, 78, 100, 42, 124); h.close(); c.drawPath(h, fill(CRAY["r"]))
def sheet_small(c):
    for i, (w, col) in enumerate(((60, "u"), (74, "r"), (66, "u"), (84, "r"))): scrib(c, [(-w, -86 + i * 48), (-w / 3, -94 + i * 48), (w / 3, -80 + i * 48), (w, -88 + i * 48)], col, 11, i)
def pencil(c, x=10, y=4, ang=-116, col=(246, 196, 44)): c.save(); c.translate(x, y); c.rotate(ang); shape(c, rrect(-44, -7, 34, 7, 3), col, ol=4.5); shape(c, poly([(34, -7), (52, 0), (34, 7)]), (250, 226, 190), ol=4); c.restore()

# ---------- places ----------
def worktop(c, top=(246, 226, 196), front=(112, 152, 160)):
    """Between the actors and us: the top y 1236-1330, its front below. Draw the bodies first, then this, then the arms."""
    shape(c, rrect(-400, 1322, 1500, 2100, 4), front); p = skia.Paint(); p.setShader(lin((0, 1330), (0, 1460), [rgb((44, 30, 60), 130), rgb((44, 30, 60), 0)])); c.drawRect(skia.Rect.MakeLTRB(-400, 1330, 1500, 1460), p)
    for x in range(-330, 1400, 290): shape(c, rrect(x, 1386, x + 262, 1900, 10), lite(front, .14), ol=5); c.drawLine(x + 100, 1424, x + 162, 1424, pen(14)); c.drawLine(x + 100, 1424, x + 162, 1424, pen(6, (240, 206, 120)))
    shape(c, poly([(-400, 1236), (1500, 1236), (1540, 1326), (-440, 1326)]), top, shade=.10); shape(c, rrect(-420, 1322, 1520, 1352, 4), dark(top, .18))
def morning(c, cam, t, back, over):
    """Kitchen in the sun, everybody behind the worktop."""
    kitchen(c, cam, t, lambda c: (back(c), worktop(c), over(c)), pot_on=False, tbl=False, rainy=False)
def paw(c, x, y, k=1.0, ang=0, sq=.55):
    c.save(); c.translate(x, y); c.scale(k, k * sq); c.rotate(ang); c.drawOval(skia.Rect.MakeLTRB(-16, -10, 16, 16), fill(MUD, 225)); [c.drawCircle(a, b, 7, fill(MUD, 225)) for a, b in ((-19, -13), (-7, -23), (8, -23), (20, -13))]; c.restore()
def _bwall(c):
    p = skia.Paint(); p.setShader(lin((-200, 0), (1280, 900), [rgb((176, 184, 226)), rgb((150, 158, 208)), rgb((118, 122, 176))])); c.drawRect(skia.Rect.MakeLTRB(-500, -400, 1600, 1210), p); r = random.Random(4)
    for i in range(34): star(c, -380 + i % 8 * 250 + r.uniform(-50, 50), 60 + i // 8 * 250 + r.uniform(-60, 60), r.uniform(9, 17), (250, 226, 150), 0)
    c.drawRect(skia.Rect.MakeLTRB(-500, 1150, 1600, 1210), fill((240, 236, 240))); c.drawLine(-500, 1150, 1600, 1150, pen(5)); c.drawLine(-500, 1206, 1600, 1206, pen(5))
    c.save(); c.translate(196, 640); c.rotate(-4); shape(c, rrect(-92, -116, 92, 116, 4), (255, 252, 244), ol=5); c.scale(.72, .72); sheet_dad(c); c.restore()
    shape(c, rrect(800, 800, 1100, 822, 5), WOOD); shape(c, rrect(826, 716, 884, 800, 6), (214, 92, 80), ol=5); shape(c, rrect(884, 736, 930, 800, 6), (246, 206, 92), ol=5); football(c, 990, 764, 20, .9)
def _bfloor(c):
    c.drawRect(skia.Rect.MakeLTRB(-700, 1200, 1800, 2500), fill((196, 146, 112))); p = skia.Paint(); p.setShader(lin((0, 1200), (0, 1700), [rgb((70, 44, 80), 150), rgb((70, 44, 80), 0)])); c.drawRect(skia.Rect.MakeLTRB(-700, 1200, 1800, 1800), p)
    for y in (1250, 1320, 1420, 1560, 1750): c.drawLine(-700, y, 1800, y, pen(3.4, (152, 106, 84)))
    c.drawOval(skia.Rect.MakeLTRB(480, 1420, 1240, 1660), fill(INK)); c.drawOval(skia.Rect.MakeLTRB(486, 1425, 1234, 1654), fill((92, 142, 150))); c.drawOval(skia.Rect.MakeLTRB(560, 1450, 1160, 1628), pen(13, (250, 232, 204)))
def bed(c):
    """Finn's bed: you can stand on it at y 1306. Clean it was, this morning."""
    c.drawOval(skia.Rect.MakeLTRB(-140, 1490, 690, 1550), soft((44, 22, 50), 140, 13))
    for x in (-96, 622): shape(c, rrect(x, 1400, x + 34, 1520, 6), WOOD2)
    shape(c, rrect(-130, 1030, -70, 1520, 18), WOOD); shape(c, rrect(-100, 1420, 660, 1474, 8), WOOD); shape(c, rrect(630, 1230, 676, 1520, 16), WOOD)
    shape(c, curve([(-96, 1290), (-60, 1262), (60, 1258), (560, 1258), (632, 1276), (644, 1330), (640, 1432), (300, 1440), (-96, 1434)], True), SHEET, shade=.16); shape(c, curve([(-70, 1268), (-60, 1214), (40, 1200), (150, 1212), (166, 1262), (60, 1284)], True), (255, 255, 255), shade=.12)
    c.drawPath(curve([(-96, 1344), (200, 1352), (420, 1346), (642, 1338)]), pen(4, (176, 186, 216)))
    for x in (60, 210, 350, 520): c.drawPath(curve([(x, 1358), (x + 12, 1396), (x + 2, 1428)]), pen(4, (176, 186, 216)))
    for x, y, k, a in ((212, 1296, 1.0, 70), (290, 1326, 1.1, 90), (400, 1300, 1.0, 80), (470, 1330, 1.15, 100), (590, 1304, 1.0, 70), (560, 1388, 1.15, 20), (604, 1426, 1.0, 10)): paw(c, x, y, k, a)
def bedroom(c, cam, t, actors):
    layer(c, cam, .72, lambda c: (c.drawPicture(_cached(_bwall)), night_window(c, 424, 520, 704, 850))); layer(c, cam, .86, lambda c: c.drawPicture(_cached(_bfloor))); layer(c, cam, 1.0, lambda c: (bed(c), actors(c)))
    grade(c, tint=(255, 240, 216), amb=(140, 124, 178), pool=(560, 780), glow=.14)
def _cwall(c):
    p = skia.Paint(); p.setShader(lin((-200, 0), (1280, 900), [rgb((226, 232, 220)), rgb((206, 218, 208)), rgb((166, 184, 186))])); c.drawRect(skia.Rect.MakeLTRB(-500, -400, 1600, 2400), p); c.drawRect(skia.Rect.MakeLTRB(-500, 900, 1600, 2400), fill((150, 178, 176))); c.drawLine(-500, 900, 1600, 900, pen(5))
    c.drawCircle(806, 620, 88, fill(INK)); c.drawCircle(806, 620, 80, fill((255, 253, 246))); [c.drawLine(806 + 62 * math.sin(i * math.pi / 6), 620 - 62 * math.cos(i * math.pi / 6), 806 + 72 * math.sin(i * math.pi / 6), 620 - 72 * math.cos(i * math.pi / 6), pen(5)) for i in range(12)]; c.drawLine(806, 620, 806, 580, pen(10)); c.drawLine(806, 620, 810, 562, pen(6)); c.drawCircle(806, 620, 8, fill((214, 70, 60)))
    shape(c, rrect(930, 760, 1300, 1400, 8), (120, 140, 168)); [shape(c, rrect(946 + i * 120, 780, 1052 + i * 120, 1400, 5), (146, 166, 192), ol=5) for i in range(3)]
def canteen(c, cam, t, back, over):
    """Where Dad eats at work: clock at noon, lockers, a long table."""
    layer(c, cam, .72, lambda c: (c.drawPicture(_cached(_cwall)), window(c, t, 90, 500, 440, 820, False))); layer(c, cam, 1.0, lambda c: (back(c), worktop(c, (232, 206, 170), (126, 100, 96)), over(c)))
    grade(c, tint=(255, 250, 238), amb=(176, 168, 190), pool=(520, 820), glow=.08)
class pyjamas:          # the same Finn, dressed for bed
    def __enter__(s): s.o = dict(SPEC["finn"]); SPEC["finn"].update(shirt=PYJ, pants=PYJ)
    def __exit__(s, *a): SPEC["finn"].update(s.o)
def leash(c, a, b, slack=20):
    p = curve([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + slack), b]); c.drawPath(p, pen(15)); c.drawPath(p, pen(7, (214, 70, 60)))

# ---------- shots ----------
DOGX, DOGY = 560, 1310
COLLAR = (DOGX - 30, DOGY - 122)
def muddy(c, t, **kw):
    dog(c, DOGX, DOGY, t, .86, -1, **{"blinks": (), "sad": .8, **kw})
    for a in (14, 52): x = DOGX - .86 * (a + 4); shape(c, curve([(x - 22, DOGY + 3), (x - 17, DOGY - 20), (x + 15, DOGY - 24), (x + 20, DOGY + 2)], True), MUD, ol=5)
    for x, y, r in ((60, -70, 11), (36, -44, 8), (74, -36, 9), (10, -96, 7)): c.drawOval(skia.Rect.MakeLTRB(DOGX + x - r * 1.3, DOGY + y - r, DOGX + x + r, DOGY + y + r), fill(MUD, 215))
FB = dict(x=352, y=1306, turn=.45, sockL=1, sockR=1, Lx=-62, Ly=150, eL=1, Rx=70, Ry=140, eR=-1)
DB = dict(x=838, y=1506, turn=-.45, Rx=92, Ry=190, eR=-1, Lx=-60, Ly=190, eL=1)

def s1(tm, T, voice):
    q = tm["f1"]; cut = q[0] - .20
    f = Actor("finn", [(.30, dict(lean=4)), (.62, dict(lean=13)), (.95, dict(lean=5)), (1.3, dict(lean=12)), (cut, dict(lean=-6, wR=0, wL=0, Lx=-70, Ly=118, Rx=72, Ry=116, gL="fist", gR="fist", eL=1, eR=-1, lid=0)), (q[0] - .02, dict(lean=15, bi=-1.1, tilt=4, Lx=-96, Ly=84, Rx=98, Ry=82))],
              start={**FB, "lean": 11, "bi": -.95, "bo": .1, "smile": -.7, "lx": .9, "ly": -.3, "wR": 1, "wRx": 486, "wRy": 1118, "wL": 1, "wLx": 470, "wLy": 1160, "eL": -1, "eR": 1, "gL": "open", "gR": "open"}, blink=False); f.voice = voice("f1"); f.prepare(T)
    d = Actor("rob", [(.28, dict(lean=7)), (.6, dict(lean=2)), (.95, dict(lean=8)), (1.3, dict(lean=3))], start={**DB, "lean": 4, "bi": .5, "bo": .1, "smile": -.15, "lx": -.8, "ly": .5, "wL": 1, "wLx": 690, "wLy": 1076, "gL": "fist", "Rx": 104, "Ry": 176}, blink=False).prepare(T)
    cam = Camera(dict(cx=566, cy=1060, z=1.13), [(.05, dict(z=1.18))], cuts=[(cut, dict(cx=430, cy=950, z=1.95, shake=0)), (q[0], dict(shake=2.5)), (q[1], dict(shake=0))])
    def draw(c, t, cm):
        def act(c):
            with pyjamas():
                r = d.draw(c, t, defer="L"); w = 5 * math.sin(t * 9); muddy(c, t, tilt=w, look=(-.5 if t < cut else -.9, -.4)); a = f.draw(c, t, defer="LR"); leash(c, r["L"], (COLLAR[0] + 26 + w, COLLAR[1]), 8); r["arm"](c); a["arm"](c)
        bedroom(c, cm, t, act)
    return cam, draw, [(.05, rustle(1.3, 3), .10)]

def s2(tm, T, voice):
    a, b = tm["r1"]; c1 = 1.20; mo = .22
    f = Actor("finn", [(mo, dict(wL=1, wR=1, eL=-1, eR=1, lean=-5)), (mo + .05, dict(eye=1.35, bo=1, bi=1.1)), (a - .2, dict(lx=.9, ly=-.2))], start={**FB, "lean": 8, "bi": -.5, "bo": .2, "smile": -.4, "eye": 1.05, "lx": .8, "ly": -.3, "Lx": -90, "Ly": 90, "Rx": 92, "Ry": 88, "wLx": FB["x"] - 8, "wLy": 902, "wRx": FB["x"] + 44, "wRy": 902, "eL": 1, "eR": -1, "gL": "fist", "gR": "fist"}, blink=False).prepare(T)
    d = Actor("rob", [(c1 + .12, dict(ly=.7, lx=-.5, lid=.15, bi=1.0)), (a - .12, dict(lx=-.9, ly=.1, lid=0, smile=-.1, bi=1.1, bo=.3, tilt=-6)), (b + .05, dict(smile=.22, nod=6))], start={**DB, "bi": .7, "bo": .6, "smile": -.15, "eye": 1.12, "lx": -.9, "ly": .1, "lean": 1, "wL": 1, "wLx": 700, "wLy": 1110, "gL": "fist"}, blink=False, post=lambda t, p: p.update(open=p["open"] * .55, wide=min(p.get("wide", 0), -.2))); d.voice = voice("r1"); d.prepare(T)      # soft: he is not cheerful
    cam = Camera(dict(cx=405, cy=960, z=1.85), [], cuts=[(c1, dict(cx=770, cy=900, z=1.72))])
    def draw(c, t, cm):
        def act(c):
            with pyjamas(): r = d.draw(c, t, defer="L"); muddy(c, t, look=(-.5, -.5) if t < c1 else (.8, -.6)); a_ = f.draw(c, t, defer="LR"); leash(c, r["L"], (COLLAR[0] + 26, COLLAR[1]), 46); r["arm"](c); a_["arm"](c)
        bedroom(c, cm, t, act)
    return cam, draw, [air(T)]

def s3(tm, T, voice):
    a, b = tm["n2#"]
    st = simulate(dict(lx=0, ly=-.7, bi=1.1, bo=.3, smile=-.45, eye=1.15, tilt=0, lid=0, nod=0, up=0), [(a[0] + .5, dict(lx=-.7)), (a[1] + .1, dict(lx=.8, ly=.1, tilt=5)), (b[0] + .3, dict(up=1, lx=.9)), (b[1] + .05, dict(ly=.4))], T, {"up": (1.6, .9, 0), "tilt": (1.3, .9, 0)})
    cam = Camera(dict(cx=540, cy=1060, z=1.02), [(.1, dict(z=1.12))], {"z": (.35, 1, 0)})
    def draw(c, t, cm):
        p = st[min(len(st) - 1, int(t * FPS))]
        if 0 <= t - (a[1] + .12) < .17: p = {**p, "lid": 1 - abs(t - a[1] - .2) / .09}
        def act(c):
            c.drawRect(skia.Rect.MakeLTRB(-400, -400, 1500, 2400), fill(SHEET)); shape(c, rrect(-300, -300, 1400, 560, 20), WOOD, ol=9); [c.drawLine(x, -300, x, 560, pen(6, dark(WOOD, .4))) for x in range(-180, 1400, 190)]
            shape(c, curve([(110, 700), (170, 620), (540, 590), (910, 620), (972, 700), (990, 1000), (930, 1230), (540, 1260), (150, 1230), (92, 1000)], True), (255, 255, 255), ol=9, shade=.2)
            [c.drawPath(curve(q), pen(7, (196, 202, 226))) for q in ([(190, 690), (240, 760), (250, 830)], [(890, 690), (850, 750), (830, 830)], [(170, 1120), (250, 1090), (300, 1040)])]
            c.drawOval(skia.Rect.MakeLTRB(330, 800, 790, 1250), soft((60, 44, 100), 120, 26)); c.save(); c.translate(540 + 20 * p["tilt"] / 5, 985); c.rotate(p["tilt"]); c.scale(1.95, 1.95); draw_head(c, "finn", {**defaults("finn"), **p, "sway": 0, "wide": 0, "turn": .05 * p["lx"]}); c.restore()
            y = 1196 - 40 * p["up"] + 3 * math.sin(t * 2); shape(c, curve([(-300, y + 30), (120, y + 6), (540, y - 14), (960, y + 6), (1400, y + 30), (1400, 2500), (-300, 2500)], True), (150, 176, 220), ol=9, shade=.1); shape(c, curve([(-300, y + 24), (120, y), (540, y - 20), (960, y), (1400, y + 24), (1400, y + 112), (960, y + 84), (540, y + 66), (120, y + 84), (-300, y + 112)], True), SHEET, ol=8, shade=.12)
            for x0, y0, x1, y1 in ((300, 1420, 240, 1800), (800, 1400, 860, 1800), (560, 1360, 540, 1560)): c.drawPath(curve([(x0, y0), ((x0 + x1) / 2 + 26, (y0 + y1) / 2), (x1, y1)]), pen(8, (112, 136, 186)))
            [paw(c, x, y + 1440, 2.5, r, .9) for x, y, r in ((350, 30, 14), (560, 130, 24), (745, 10, 20))]
            for s in (-1, 1): hand(c, (540 + s * 200, y + 44), -math.pi / 2 - s * .18, "fist", s, None, 2.5, 3.2)
            c.drawPath(poly([(1080, 200), (1500, 100), (1500, 2100), (760, 2100)]), soft((255, 224, 150), 70, 60))
        layer(c, cm, 1.0, act); grade(c, tint=(206, 210, 255), amb=(74, 76, 140), pool=(540, 860), rad_=1080, glow=.10, glowc=(190, 200, 255), vig=.5)
    return cam, draw, [air(T, .025, 90, 420)]

def bread_insert(c, t, u, who):
    """From above: hands, knife, the last crust comes off. u 0-1 = how far the knife is. Finn's cut is not straight."""
    bad = who == "finn"; k = 2.5 if bad else 3.1; cm = dict(cx=540, cy=1060, z=1.0 + .03 * t, rot=-2 if not bad else 2, shake=1.2 if 0 < u < 1 else 0)
    x0, y0, x1, y1 = 300, 820, 720, 1250; wob = lambda y: (34 * math.sin((y - y0) / 52) + 12 * math.sin(y / 17)) if bad else 0
    def act(c):
        c.drawRect(skia.Rect.MakeLTRB(-400, -400, 1500, 2500), fill((246, 226, 196))); shape(c, rrect(90, 640, 980, 1480, 60), lite(WOOD, .22), ol=9); [c.drawPath(curve([(120, y), (500, y + 14), (950, y - 4)]), pen(5, WOOD, 120)) for y in range(700, 1470, 92)]
        ky = y0 - 50 + (y1 - y0 + 90) * u; R = [(x1 + wob(y), y) for y in range(y0, y1 + 1, 18)]; L_ = [(x0 + (wob(y + 40) * .7), y) for y in range(y1, y0 - 1, -18)]; body = poly(R + L_)
        c.save(); c.translate(16, 24); c.drawPath(body, soft((60, 30, 40), 130, 10)); c.restore()
        cr = poly([(x0 + wob(y1 + 40) * .7, y1 - 20), (x1 + wob(y1), y1 - 20), (x1 + wob(y1) + 4, y1 + 66), (x0 + 8, y1 + 62)]); c.save(); c.translate(8, 12); c.drawPath(cr, pen(9)); c.drawPath(cr, fill(CRUST)); c.restore(); shape(c, cr, CRUST, ol=8)      # the lower crust is still on
        c.save(); c.translate(12, 17); c.drawPath(body, pen(9)); c.drawPath(body, fill(CRUMB)); c.restore(); c.save(); c.translate(6, 9); c.drawPath(body, fill(JAM)); c.restore(); shape(c, body, CRUMB, ol=8, shade=.08)
        r = random.Random(7); [c.drawCircle(r.uniform(x0 + 50, x1 - 50), r.uniform(y0 + 30, y1 - 30), r.uniform(3, 7), fill((232, 208, 166))) for _ in range(34)]
        def strip(c, pts, off, ang):      # the outer side is brown, the cut side white
            c.save(); c.translate(x1 + off, y0); c.rotate(ang); c.translate(-x1, -y0); W_ = 62; q = poly([(a, b) for a, b in pts] + [(x1 + W_, b) for a, b in reversed(pts)]); shape(c, q, CRUST, ol=8); c.save(); c.clipPath(q, doAntiAlias=True); c.drawPath(poly(pts, False), pen(44 if bad else 30, CRUMB)); c.restore(); c.drawPath(q, pen(8)); c.restore()
        cutp = [p for p in R if p[1] <= ky]; rest = [p for p in R if p[1] >= ky - 18]
        if len(rest) > 1: strip(c, rest, 0, 0)
        if len(cutp) > 1: strip(c, cutp, 14 + (30 * clamp((u - .9) * 10)), -5 * u)
        for x, y, a, L in ((196, 760, 84, 96), (470, 742, 3, 104), (420, 1424, -4, 108)) if not bad else ((190, 780, 70, 74), (420, 738, 9, 60), (600, 756, -14, 48), (360, 1424, -8, 92)): crust(c, x, y, a, 1.9, L)
        X = x1 + wob(ky) + 5; J = 26 * math.sin(t * 21) * (0 < u < 1) + 10
        spoon(c, X + 4, ky + 262 + J, -90, 3.5, "knife"); h = (X + 14, ky + 300 + J); p = curve([h, (h[0] + 110, h[1] + 210), (h[0] + 330, h[1] + 1100)]); H2 = (x0 + 96, 1120); p2 = curve([H2, (H2[0] - 110, H2[1] + 240), (H2[0] - 300, H2[1] + 1150)])
        for q in (p2, p):
            c.drawPath(q, pen(38))
            if not bad: tube(c, part(q, .15, 1), 104, SPEC["rob"]["shirt"], 9); c.drawPath(part(q, .135, .18), pen(118)); c.drawPath(part(q, .139, .176), pen(102, dark(SPEC["rob"]["shirt"], .3)))
        hand(c, h, -1.9, "fist", 1, None, k, 3.2); hand(c, H2, -1.05, "open", -1, None, k, 3.2)
    layer(c, cm, 1.0, act); grade(c, tint=(255, 248, 234), amb=(186, 166, 178), pool=(520, 960), glow=.10)

BLUE, YEL = (70, 104, 168), (236, 170, 50)
MF = dict(x=262, y=1500, turn=.45, lx=.9, ly=-.2, Lx=-50, Ly=120, Rx=50, Ry=120, eL=1, eR=-1)
MD = dict(x=762, y=1500, turn=-.40, lx=-.8, ly=.5, Rx=92, Ry=190, eR=-1, Lx=-60, Ly=190, eL=1)
def s4(tm, T, voice):
    a, b = tm["n3#"]; c1 = 1.85; bite = b[0] + .22
    d = Actor("rob", [(a[1] + .05, dict(wRx=MD["x"] - 12, wRy=826, ly=.1)), (bite, dict(wRx=MD["x"] + 64, wRy=1170, gR="rest", smile=.45, bi=.5, bo=.6)), (bite + .25, dict(lx=-.9, ly=.5)), (b[1] + .05, dict(bi=.6, smile=.6))],
              start={**MD, "ly": .8, "bi": .4, "bo": .4, "smile": .2, "wL": 1, "wLx": 610, "wLy": 1250, "gL": "rest", "wR": 1, "wRx": 820, "wRy": 1226, "eR": -1, "gR": "fist"}, blink=False, spring=CALM, post=lambda t, p: chew(p, t, bite + .05, T + 1)).prepare(T)
    f = Actor("finn", [(c1 + .3, dict(lx=.8, ly=.5)), (a[1] + .1, dict(lx=.9, ly=-.7, bo=.8, eye=1.2)), (bite + .2, dict(bi=.8, smile=.05)), (b[1], dict(lx=.7, ly=.5, smile=.15, tilt=5))],
              start={**MF, "bi": 1.1, "bo": .2, "smile": -.4, "lx": .9, "ly": -.3, "wL": 1, "wLx": 226, "wLy": 1240, "wR": 1, "wRx": 322, "wRy": 1240, "gL": "fist", "gR": "fist"}, blink=False).prepare(T)
    cam = Camera(dict(cx=520, cy=1034, z=1.26), [(c1, dict(z=1.33, cy=1024))])
    def draw(c, t, cm):
        if t < c1: bread_insert(c, t, clamp((t + .10) / 1.60), "rob"); return
        r = []
        def over(c):
            sandwich(c, 560, 1302, .98); crust(c, 744, 1300, 8, .8); crust(c, 716, 1278, -12, .8); lunchbox(c, 420, 1288, YEL, "FINN", 1, k=.72); lunchbox(c, 420, 1288, YEL, "FINN", 1, True, k=.72)
            h = r[1]["R"]
            if t < bite: crust(c, h[0] + 2, h[1] - 12, -24, .8)
            else: cheek(c, r[1], t, -1)
            r[0]["arm"](c); r[1]["arm"](c)
        morning(c, cm, t, lambda c: r.__setitem__(slice(None), [f.draw(c, t, defer="LR"), d.draw(c, t, defer="LR")]), over)
    return cam, draw, [air(T), (0, saw(1.45), .22), (bite, crunch(5, 6, .24), .20)]

def s5(tm, T, voice):
    c1 = 1.70; dr = c1 + 1.0; X = 470
    w = Actor("finn", [(.8, dict(tilt=-7)), (1.3, dict(tilt=6))], start={**MF, "x": X, "turn": .2, "lean": 7, "ly": 1, "lx": .3, "tongue": 1, "bi": .45, "bo": .2, "smile": .2, "tilt": 6, "wL": 1, "wLx": X - 74, "wLy": 1262, "gL": "open", "wR": 1, "wRx": X + 50, "wRy": 1242, "eL": 1, "eR": -1, "gR": "fist"}, held={"R": lambda c: pencil(c)}, blink=False,
              post=lambda t, p: p.update(wRx=p["wRx"] + 24 * math.sin(t * 3.4) + 8 * math.sin(t * 24), wRy=p["wRy"] + 5 * math.cos(t * 19))).prepare(T)
    f = Actor("finn", [(c1 + .35, dict(wRx=604, wRy=1108, lx=.9, ly=.3)), (dr, dict(wRy=1176)), (dr + .18, dict(gR="open")), (dr + .30, dict(wRy=1096, lx=.2, ly=-.5, bi=1.0, smile=.15)), (dr + .55, dict(lx=-.9, ly=-.1, wRx=560, wRy=1240, gR="rest"))],
              start={**MF, "x": X, "bi": .8, "bo": .6, "smile": .1, "lx": -.9, "ly": -.3, "lean": 5, "wL": 1, "wLx": X - 64, "wLy": 1250, "wR": 1, "wRx": 560, "wRy": 1096, "eR": -1, "gR": "fist", "gL": "fist"}, blink=False).prepare(T)
    cam = Camera(dict(cx=495, cy=1130, z=1.70), [(.05, dict(z=1.8))], cuts=[(c1, dict(cx=545, cy=1100, z=1.60))])
    def draw(c, t, cm):
        r = []; A = w if t < c1 else f
        def over(c):
            h = r[0]
            if t < c1: (c.save(), c.translate(X + 22, 1284), c.scale(1, .42), paper(c, 0, 0, -6, .80, sheet_small), c.restore()); h["arm"](c); return
            lunchbox(c, 640, 1296, BLUE, "DAD", 1); q = h["R"]
            c.save(); c.clipRect(skia.Rect.MakeLTRB(0, 0, 1100, 1284))
            if t < dr + .18: paper(c, q[0] + 32, q[1] + 30, 4, .46, sheet_small)
            else: u = clamp((t - dr - .18) / .2); paper(c, 634, 1216 + 30 * u, 4, .46, sheet_small)
            c.restore()
            lunchbox(c, 640, 1296, BLUE, "DAD", 1, True); h["arm"](c)
        morning(c, cm, t, lambda c: r.__setitem__(slice(None), [A.draw(c, t, defer="LR")]), over)
    return cam, draw, [air(T), *[(.05 + i * .30, noise(.22, 1500, 6500, 30 + i) * np.sin(np.linspace(0, np.pi * 3, int(.22 * SR))) ** 2, .13) for i in range(5)], (dr, rustle(.3, 9), .2)]

def s6(tm, T, voice):
    a, b = tm["n4#"]; op = .55; tk = 1.45; c1 = a[0] - .22; c2 = b[1] + .28; X = 540
    d = Actor("rob", [(op, dict(wLy=1120, wRy=1120)), (op + .25, dict(eye=1.2, bo=.9, bi=.8, smile=.1)), (tk - .2, dict(wL=1, wLx=560, wLy=1200, gL="fist")), (tk + .1, dict(wLx=588, wLy=1090))],
              start={**MD, "x": X, "y": 1590, "turn": .12, "lx": .1, "ly": .9, "smile": .15, "bi": .3, "bo": .3, "wL": 1, "wR": 1, "wLx": X - 92, "wLy": 1212, "wRx": X + 92, "wRy": 1212, "eL": 1, "eR": -1, "gL": "fist", "gR": "fist"}, blink=False).prepare(T)
    e = Actor("rob", [(c2 + .25, dict(lid=1, smile=.85, bi=.8)), (c2 + .35, dict(wLx=X + 8, wRx=X + 62, wLy=1142, wRy=1150, tilt=-9, lean=-3)), (c2 + .9, dict(nod=6))], start={**MD, "x": X, "y": 1590, "turn": .05, "lx": 0, "ly": .8, "smile": .5, "bi": 1.0, "bo": .5, "wL": 1, "wR": 1, "wLx": X - 52, "wLy": 1172, "wRx": X + 54, "wRy": 1172, "eL": 1, "eR": -1, "gL": "fist", "gR": "fist"}, blink=False).prepare(T)
    cam = Camera(dict(cx=560, cy=1040, z=1.42), [(.05, dict(z=1.5))], cuts=[(c1, dict(cx=540, cy=960, z=1.0)), (c2, dict(cx=540, cy=1020, z=1.72))])
    def draw(c, t, cm):
        if c1 <= t < c2:
            def far(c): c.drawRect(skia.Rect.MakeLTRB(-400, -400, 1500, 2500), fill((232, 206, 170))); [c.drawLine(-400, y, 1500, y + 10, pen(5, (206, 172, 134))) for y in range(-300, 2500, 210)]
            def act(c):
                paper(c, 540, 1060, -2 + 1.2 * math.sin(t * 1.6), 2.75, sheet_note, folds=.25)
                for s in (-1, 1):
                    h = (540 + s * 318, 1392); p = curve([h, (h[0] + s * 70, h[1] + 260), (h[0] + s * 50, h[1] + 760)]); c.drawPath(p, pen(40)); tube(c, part(p, .24, 1), 104, SPEC["rob"]["shirt"], 9); c.drawPath(part(p, .22, .29), pen(118)); c.drawPath(part(p, .225, .285), pen(102, dark(SPEC["rob"]["shirt"], .3))); hand(c, h, -math.pi / 2 - s * .5, "fist", -s, None, 3.1, 3.2)
            layer(c, cm, .8, far); layer(c, {**cm, "z": cm["z"] * (1 + .02 * (t - c1))}, 1.0, act); grade(c, tint=(255, 250, 238), amb=(186, 170, 184), pool=(540, 980), glow=.10); return
        r = []; A = d if t < c1 else e
        def over(c):
            h = r[0]; o = ease((t - op) / .22) if t < c1 else 1
            if t < c1:
                lunchbox(c, X, 1304, BLUE, "DAD", o)
                if o > .5: q = h["L"]; y = 1230 if t < tk else q[1] - 40; paper(c, X + 24 if t < tk else q[0] - 22, y, 4, .46, sheet_small)
                lunchbox(c, X, 1304, BLUE, "DAD", o, True); h["arm"](c)
            else: x, y = (h["L"][0] + h["R"][0]) / 2, (h["L"][1] + h["R"][1]) / 2; paper(c, x, y + 4, -3, .58, None); h["arm"](c)
        canteen(c, cm, t, lambda c: r.__setitem__(slice(None), [A.draw(c, t, defer="LR")]), over)
    return cam, draw, [air(T, .035, 200, 1200), (op, thump(5, .1, 300, 2200), .4), (tk, rustle(.3, 12), .2), (c2 + .3, rustle(.3, 15), .12)]

def s7(tm, T, voice):
    cam = Camera(dict(cx=540, cy=960, z=1))
    return cam, lambda c, t, cm: bread_insert(c, t, clamp((t + .10) / (T - .15)), "finn"), [(0, saw(T - .05, 8, 4.2), .24)]

def s8(tm, T, voice):
    q, m = tm["f2"], tm["r2"]; sl, up, bite = .25, 1.35, 1.72; FY = 1396
    f = Actor("finn", [(sl, dict(wRx=444, wRy=1262, lean=9)), (up - .45, dict(wRx=392, wRy=1250, gR="fist", lean=0, ly=.5)), (up - .1, dict(wRy=1000, wRx=296, ly=-.1)), (bite, dict(wRx=350, wRy=1180, gR="rest", smile=.5, lx=.9, ly=-.1)), (bite + .55, dict(smile=-.1, bi=.9, bo=.1, lx=.3)), (q[0] - .35, dict(smile=-.85, lid=.45, bi=.5, bo=-.3, tilt=-9, nod=6)), (q[0] - .05, dict(lid=0, lx=.9, ly=-.1, bi=1.0, smile=-.5, tilt=-3)), (m[0] + .18, dict(eye=1.45, bo=1.3, bi=1.3, smile=-.1, lean=-7, tilt=4, lx=1, open=.34))],
              start={**MF, "y": FY, "smile": .7, "bi": .4, "bo": .6, "lx": .9, "ly": -.1, "wL": 1, "wLx": 216, "wLy": 1242, "gL": "fist", "wR": 1, "wRx": 330, "wRy": 1236, "gR": "open", "eR": -1}, blink=False, post=lambda t, p: chew(p, t, bite + .1, q[0] - .30), spring=CALM); f.voice = voice("f2"); f.prepare(T)
    d = Actor("rob", [(sl + .35, dict(bo=.9, bi=.9, ly=.7)), (up - .45, dict(wRx=762, wRy=1262)), (up - .15, dict(wRy=826, wRx=MD["x"] - 12)), (bite, dict(wRx=MD["x"] + 70, wRy=1176, gR="rest", smile=.55)), (q[1] - .1, dict(lx=-.9, ly=.2)), (m[0] - .12, dict(bi=.9, bo=.7, smile=.35, tilt=-5)), (m[1] + .05, dict(smile=.8, bi=.7, tilt=-8))],
              start={**MD, "smile": .5, "bi": .5, "bo": .6, "lx": -.9, "ly": .3, "wL": 1, "wLx": 640, "wLy": 1246, "gL": "rest", "wR": 1, "wRx": 830, "wRy": 1180, "eR": -1, "gR": "fist"}, blink=False, post=lambda t, p: (chew(p, t, bite + .1, m[0] - .1), chew(p, t, m[1] + .1, T + 1, amp=.15)), spring=CALM); d.voice = voice("r2"); d.prepare(T)
    cam = Camera(dict(cx=520, cy=1034, z=1.26), [(.1, dict(z=1.31))], cuts=[(q[0] - .42, dict(cx=330, cy=970, z=1.72)), (q[1] + .16, dict(cx=502, cy=1016, z=1.31))])
    def draw(c, t, cm):
        r = []
        def back(c): dog(c, 516, 1356, t, .86, -1 if t < q[1] else 1, look=(.5, -.7), wag=1, tongue=True, blinks=()); r[:] = [f.draw(c, t, defer="LR"), d.draw(c, t, defer="LR")]
        def over(c):
            sandwich(c, 440 + 134 * ease((t - sl - .08) / .45), 1310, 1.0, 1); crust(c, 250, 1302, 8, .75)
            if t < up - .30: crust(c, 388, 1262, 14, .72) if t > sl + .6 else None; crust(c, 762, 1276, -6, .72)
            for h, s, a in ((r[0], 1, 20), (r[1], -1, -24)):
                if up - .30 <= t < bite: crust(c, h["R"][0] + 2, h["R"][1] - 12, a, .72)
            if bite <= t < q[0] - .05: cheek(c, r[0], t, 1, .95)
            if t >= bite: cheek(c, r[1], t, -1)
            r[0]["arm"](c); r[1]["arm"](c)
        morning(c, cm, t, back, over)
    return cam, draw, [air(T), (bite, crunch(5, 5, .24), .22), (sl + .1, noise(.4, 300, 1800, 5) * np.sin(np.linspace(0, np.pi, int(.4 * SR))), .2), (bite + .09, crunch(11, 4, .25), .18)]

SHOTS = [Shot(["n1", "f1"], s1, .12, .08, .50), Shot(["r1"], s2, 2.15, .75), Shot(["n2"], s3, .80, .75), Shot(["n3"], s4, 2.45, 1.0), Shot([], s5, 0, 3.95), Shot(["n4"], s6, 2.75, 1.95), Shot(["n5"], s7, .10, .15), Shot(["f2", "r2"], s8, 3.20, .80, .45)]
if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "sheet":          # sheet OUT t t t ... : stills, tiled (3 or fewer = large)
        from PIL import Image
        ts = [float(x) for x in a[2:]]; ims = still(DIR, LINES, SHOTS, VOICES, FACES, ts, a[1]); w = 330 if len(ims) > 3 else 700; n = min(len(ims), 7 if len(ims) > 3 else 3); h = w * 16 // 9
        out = Image.new("RGB", (n * w, h * ((len(ims) + n - 1) // n)))
        for i, im in enumerate(ims): out.paste(im.resize((w, h), Image.LANCZOS), (i % n * w, i // n * h))
        out.save(a[1], quality=90)
    else: build(DIR, LINES, SHOTS, VOICES, FACES, a[0] if a else f"{DIR}/s3e7.mp4")
