"""The Sticks, life lessons 5 (31 Dec 2026): "Mum missed my goal. She was filming it."      opening: story
Who gets it wrong: Mum, because she wants to keep it for ever. Moment: Finn scores, turns round to find her face and finds a phone. The
film shows grass and her thumb. "It's a nice thumb," he says, and that is all he says. At night she plays it to the end: the phone did
film him, with his arms up, looking for her, until the arms came down. Next match the phone goes into her bag, and she sees what no
film has: the ball goes over the bar and his shoe goes in. Lesson, once: "Nobody filmed it. We both saw it."
Mirrored end: the first picture again with Mum at the ball and Finn behind the phone, and his thumb. Object: the phone.
Hooks written: 1 "Mum missed my goal. She was filming it." (picked: one parent, one child, a contradiction you want explained) 2 "I
scored a goal. Mum filmed the grass." 3 "I looked for Mum. I found a phone." 4 "Mum has my goal on her phone. Almost." 5 "My first goal
is eleven seconds of thumb." New: the pitch (sun and overcast), goal, ball, phone with what it filmed. No title card, no music."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit2
from sets2 import *
DIR = os.environ.get("STICKS_DIR", "/dev/shm/s3e5")
VOICES = {"N": ("am_puck", 1.05, 1.38), "FINN": ("am_puck", 1.05, 1.38), "PHONE": ("am_puck", 1.05, 1.38), "LENA": ("bf_emma", 1.0, 1.0)}
FACES = {"N": "finn", "FINN": "finn", "PHONE": "finn", "LENA": "lena"}
LINES = [
    ("n1", "N", [("Mum missed my goal.", .95, .22), ("She was filming it.", .92, 0)]),
    ("n2", "N", [("I looked for her face.", .93, .42), ("I found a phone.", .90, 0)]),
    ("l1", "LENA", [("I got it!", 1.0, .20), ("All of it!", 1.0, 0)]),
    ("f1", "FINN", [("That's your thumb.", .90, 0)]),
    ("f2", "FINN", [("It's a nice thumb.", .88, 0)]),
    ("p1", "PHONE", [("Mum?", .90, .35), ("Did you see?", .90, 0)]),
    ("n3", "N", [("Next match.", .93, .22), ("I looked again.", .93, .40), ("There she was.", .90, 0)]),
    ("l2", "LENA", [("Your shoe scored!", 1.0, 0)]),
    ("n4", "N", [("Nobody filmed it.", .90, .35), ("We both saw it.", .88, 0)]),
    ("n5", "N", [("Then Mum scored.", .95, .30), ("I was filming it.", .92, 0)]),
    ("l3", "LENA", [("It's a nice thumb.", .92, 0)]),
]
_speak = kit2.speak
def speak(d, key, who, chunks, voices):        # his voice in the film comes out of a small loudspeaker
    a, m = _speak(d, key, who, chunks, voices)
    if who == "PHONE": f = np.fft.rfft(a); q = np.fft.rfftfreq(len(a), 1 / SR); f *= 1 / (1 + (430 / (q + 1)) ** 4) / (1 + (q / 3600) ** 4); a = np.fft.irfft(f, len(a)); a = (a / np.abs(a).max() * .62).astype(np.float32)
    return a, m
kit2.speak = speak
COAT = (86, 142, 150)
def cheer(sec, seed=3): n = int(sec * SR); a = sum(noise(sec, lo, hi, seed + i) * g for i, (lo, hi, g) in enumerate(((420, 900, 1), (1000, 1900, .7), (2200, 3600, .3)))); return a / np.abs(a).max() * np.minimum(1, np.arange(n) / (.12 * SR)) * np.linspace(1, 0, n) ** 1.4
def claps(sec, seed=5):
    r = np.random.default_rng(seed); out = np.zeros(int(sec * SR) + 4000)
    for _ in range(int(sec * 26)): i = int(r.uniform(0, sec) * SR); q = noise(.05, 900, 4200, int(r.integers(1, 9999))) * np.exp(-np.arange(int(.05 * SR)) / SR * 90); out[i:i + len(q)] += q * r.uniform(.2, .7) * (1 - i / (sec * SR)) ** .7
    return out / np.abs(out).max()
def birds(sec, seed=2): return noise(sec, 200, 900, seed) * .5
AIR = lambda T, v=.05: (0, noise(T, 180, 900, 21) * np.minimum(1, np.minimum(np.arange(int(T * SR)), np.arange(int(T * SR))[::-1]) / 1500), v)
KICK = lambda s=3: thump(s, .16, 90, 620)
NET = lambda s=4: noise(.34, 1400, 6500, s) * np.sin(np.linspace(0, np.pi, int(.34 * SR))) ** .7 * np.linspace(1, .2, int(.34 * SR))
HIT = (838, 1066)
def shot_ball(t, kt, start=(508, 1486)):
    """Rests at start, flies into the net in .38 s, hangs a moment, drops and rolls out a little. Returns x, y, angle, k, ground."""
    if t < kt: return (*start, 0, 1.0, start[1] + 36)
    u = t - kt; k = u / .38
    if k < 1: return start[0] + (HIT[0] - start[0]) * k, start[1] + (HIT[1] - start[1]) * k - 150 * k * (1 - k), 900 * u, 1 - .36 * k, 1522 - 226 * k
    v = u - .38; h = 1296 - 23 - HIT[1]; f = math.sqrt(2 * h / 1900)
    if v < f: return HIT[0], HIT[1] + 950 * v * v, 342 + 90 * v, .64, 1296
    w = v - f; b = 34 * abs(math.sin(clamp(w / .34) * math.pi)); return HIT[0] - 60 * (1 - math.exp(-w * 2)), 1296 - 23 - b, 380 - 150 * (1 - math.exp(-w * 2)), .64, 1296
def kick_keys(kt, back=(-78, -62), up=(128, -96)):
    return [(max(0, kt - .13), dict(fRx=up[0], fRy=up[1])), (kt + .24, dict(fRx=40, fRy=0))]
def hold_phone(c, r, dx=0, dy=0, ang=0, k=1.0, sq=1.0, who="lena"):
    """Between the two hands of r: the phone first, then both arms over it."""
    x, y = (r["L"][0] + r["R"][0]) / 2 + dx, (r["L"][1] + r["R"][1]) / 2 + dy; phone(c, x, y, ang, k, None, sq); r["arm"](c)

def opening(tm, T, voice, first):
    """The same picture twice: first = Finn shoots and Mum films, else Mum shoots and Finn films."""
    a, b = tm["n1#" if first else "n5#"]; kt = .30 if first else .42; cut = b[0] - .10; net = kt + .38
    if first:
        s = Actor("finn", [*kick_keys(kt), (kt - .1, dict(lean=-13, Lx=-128, Ly=30, Rx=96, Ry=86)), (net + .05, dict(lean=2, Lx=-116, Ly=-110, Rx=116, Ry=-112, eL=1, eR=-1, gL="open", gR="open", smile=1, bo=.9)), (net + .1, dict(hip=22)), (net + .28, dict(hip=0))],
                  start=dict(x=390, y=1530, turn=.42, lean=10, smile=.2, bi=-.2, bo=.3, eye=1.1, lx=.8, ly=.1, Lx=66, Ly=80, Rx=-104, Ry=70, eL=1, eR=1, fRx=-78, fRy=-62, fLx=10), blink=False, spring={"fRx": (5, 1, 0), "fRy": (5, 1, 0)}).prepare(T)
        w = Actor("lena", [(cut + .1, dict(tilt=9)), (cut + .75, dict(tilt=4))], start=dict(x=172, y=1392, turn=.40, lean=7, tilt=5, tongue=1, smile=.5, bi=.35, bo=.5, lx=.9, ly=.5, Lx=106, Ly=22, Rx=196, Ry=12, eL=1, eR=1, gL="fist", gR="fist"), scale=.80, phase=.3).prepare(T); cu = dict(cx=236, cy=985, z=1.95)
    else:
        s = Actor("lena", [*[(q, {k: (v * 1.35 if k != "fRy" else v * 1.3) for k, v in d.items()}) for q, d in kick_keys(kt)], (kt - .1, dict(lean=-14, Lx=-40, Ly=214, Rx=130, Ry=110)), (net + .05, dict(lean=2, Lx=-164, Ly=-118, Rx=164, Ry=-120, eL=-1, eR=1, gL="open", gR="open", smile=1, bi=.7, bo=.9))],
                  start=dict(x=404, y=1520, turn=.42, lean=10, smile=.3, bi=-.2, bo=.3, eye=1.1, lx=.8, ly=.1, Lx=96, Ly=110, Rx=-128, Ry=110, eL=1, eR=1, fRx=-112, fRy=-70, fLx=10), coat=COAT, blink=False, spring={"fRx": (5, 1, 0), "fRy": (5, 1, 0)}).prepare(T)
        w = Actor("finn", [(cut + .1, dict(tilt=10)), (cut + .75, dict(tilt=5))], start=dict(x=116, y=1400, turn=.40, lean=5, tilt=5, tongue=1, smile=.5, bi=.35, bo=.5, lx=.9, ly=.5, Lx=76, Ly=6, Rx=134, Ry=-4, eL=1, eR=1, gL="fist", gR="fist"), scale=.94, phase=.3).prepare(T); cu = dict(cx=200, cy=1090, z=2.05)
    cam = Camera(dict(cx=540, cy=1115, z=1.08), [(net, dict(z=1.12))], cuts=[(cut, cu)])
    def draw(c, t, cm):
        def act(c):
            goal(c, HIT, t - net); keeper(c, 640, 1312, .66, t, ease((t - net - .1) / .2)); x, y, an, k, g = shot_ball(t, kt); football(c, x, y, an, k, g)
            dog(c, 330 if not first else 356, 1400, t, .60, 1, look=(.9, -.4), wag=1 if t > net else .3, tongue=t > net, blinks=()) if t >= cut else None
            r = w.draw(c, t, defer="LR"); hold_phone(c, r, 6, -34 * (.8 if first else .9), 12, .74 if first else .70, .42); s.draw(c, t) if t < cut else None
            if 0 < t - kt < .14: burst(c, 508, 1486, 46 + 160 * (t - kt), 84 + 320 * (t - kt), 120, 250, 6, 8, (255, 255, 240))
        pitch(c, cm, t, act, sun=first, kids=first)
    return cam, draw, [AIR(T), (kt, KICK(), .8), (net, NET(), .34), (net + .10, cheer(1.3), .11 if first else .0)] + ([(net + .15, claps(1.4), .10)] if first else [])
def s1(tm, T, voice): return opening(tm, T, voice, True)

def pov(T, keys, coat=None, **start):          # what Finn sees when he looks for her: the same frame both times
    return Actor("lena", keys, start={**dict(x=540, y=1560, turn=.14, lean=0, smile=.8, bi=.7, bo=.6, lx=0, ly=.1, eye=1.1), **start}, coat=coat, phase=.2)
POV = dict(cx=540, cy=1040, z=1.52)
def s2(tm, T, voice):
    a, b = tm["n2#"]; c1 = b[0] - .16; c2 = b[1] + .30
    f = Actor("finn", [(.02, dict(turn=.10, lx=0)), (.25, dict(lx=-.8)), (.75, dict(lx=.7)), (1.1, dict(lx=0, ly=-.2)), (c2 - .1, dict(eye=1.05)), (c2 + .22, dict(Lx=-62, Ly=166, Rx=62, Ry=166, smile=-.35, bi=1.0, bo=-.1, gL="rest", gR="rest", ly=.1)), (c2 + .62, dict(ly=.8, nod=6))],
              start=dict(x=540, y=1520, turn=.5, lean=0, smile=1, bi=.2, bo=.8, eye=1.2, lx=.4, ly=-.1, Lx=-116, Ly=-112, Rx=116, Ry=-112, eL=1, eR=-1, gL="open", gR="open"), blink=False, spring={"Lx": (1.6, .9, 0), "Ly": (1.6, .9, 0), "Rx": (1.6, .9, 0), "Ry": (1.6, .9, 0)}).prepare(T)
    m = pov(T, [(c1 + .5, dict(tilt=5))], Lx=-72, Ly=-62, Rx=74, Ry=-62, eL=-1, eR=1, gL="fist", gR="fist").prepare(T)
    cam = Camera(dict(cx=540, cy=1200, z=1.36), [(.1, dict(z=1.44))], cuts=[(c1, POV), (c2, dict(cx=540, cy=1210, z=1.62))])
    def draw(c, t, cm):
        def act(c):
            if c1 <= t < c2: dog(c, 800, 1540, t, .95, -1, look=(.8, -.4), wag=1, tongue=True, blinks=()); r = m.draw(c, t, defer="LR"); hold_phone(c, r, 0, -24, 1.5 * math.sin(t * 3), 1.12)
            else: f.draw(c, t)
        pitch(c, cm, t, act)
    return cam, draw, [AIR(T), (0, claps(1.2, 8), .07)]

def own_shoe(c, x, y, ang):      # her own foot as she sees it, looking down: toe up, trouser leg out of the picture
    c.save(); c.translate(x, y); c.rotate(ang); c.scale(1.55, 1.55); c.drawOval(skia.Rect.MakeLTRB(-70, -140, 84, 130), soft((30, 44, 30), 120, 14)); shape(c, curve([(0, -132), (46, -104), (56, -30), (46, 60), (-46, 60), (-56, -30), (-46, -104)], True), SPEC["lena"]["shoe"], ol=9)
    c.drawPath(curve([(-50, -62), (0, -84), (50, -62)]), pen(6, dark(SPEC["lena"]["shoe"], .5))); [c.drawLine(-20, -44 + i * 24, 20, -44 + i * 24, pen(8, (250, 246, 238))) for i in range(4)]; shape(c, poly([(-62, 34), (62, 34), (80, 420), (-80, 420)]), SPEC["lena"]["pants"], ol=9); c.drawLine(-60, 56, 60, 56, pen(5, dark(SPEC["lena"]["pants"], .4))); c.restore()
def film(finn, look, th, sway=0.0):
    """What the phone filmed. look 0 = the grass and her own shoe, 1 = Finn far away; th = how far her thumb is in the picture (0-1)."""
    def screen(c, t):
        k = ease(look(t)); cm = dict(cx=540 + 60 * math.sin(t * 1.9) * (1 - k) + sway, cy=1930 - 790 * k + 34 * math.sin(t * 2.6) * (1 - k), z=1.25 + .05 * k, rot=-7 * (1 - k) + 2 * math.sin(t * 2.3))
        def act(c):
            goal(c); finn.draw(c, t) if finn else None
            if k < .95: own_shoe(c, 330, 2330, -9); own_shoe(c, 640, 2370, 8)
        pitch_layers(c, cm, t, act)
        q = th(t)
        if q > .01: thumb(c, 1240 - 640 * q + 16 * math.sin(t * 5), 560 + 14 * math.sin(t * 3.7), 172 + 4 * math.sin(t * 4), 1.7)
        c.drawRect(skia.Rect.MakeLTRB(90, 1770, 990, 1786), fill((255, 255, 255), 120)); c.drawRect(skia.Rect.MakeLTRB(90, 1770, 90 + 900 * clamp(.35 + t * .1), 1786), fill((226, 82, 70))); c.drawCircle(90 + 900 * clamp(.35 + t * .1), 1778, 22, fill((226, 82, 70)))
    return screen
def big_phone(c, t, screen, who="lena", coat=None, k=5.6, x=540, y=1010, glow=0.0):
    col = coat or SPEC[who]["shirt"]; full = who == "lena"
    for side in (-1, 1):
        X, Y = x + side * 47 * k, y + 330; p = curve([(X + side * 260, Y + 760), (X + side * 150, Y + 330), (X + side * 34, Y + 20)])
        tube(c, part(p, 0, .60), 104 if full else 96, col, 9) if full else c.drawPath(p, pen(40)); 
        if full: c.drawPath(part(p, .58, .95), pen(38)); c.drawPath(part(p, .52, .62), pen(118, dark(col, .34)))
    phone(c, x, y, 1.2 * math.sin(t * 1.4), k, lambda c: screen(c, t), glow=glow)
    for side in (-1, 1): X, Y = x + side * 47 * k, y + 330; hand(c, (X + side * 30, Y + 16), -math.pi / 2 - side * .62, "fist", -side, None, 3.3 if full else 3.0, 3.0)

def s3(tm, T, voice):
    a, b = tm["l1#"]; x0, x1 = -150, 372; arr = .85
    m = Actor("lena", [(.0, dict(x=(x1, arr))), (arr - .05, dict(lean=16, Rx=150, Ry=64, lx=.8, ly=.5)), (b[0] - .05, dict(tilt=7, smile=1)), (b[1], dict(lx=.7, ly=.7, tilt=3))],
              start=dict(x=x0, y=1500, turn=.45, lean=12, smile=1, bi=.8, bo=.7, eye=1.15, lx=.9, ly=.3, Lx=-80, Ly=120, eL=1, gL="fist", Rx=168, Ry=20, eR=1, gR="fist"), post=lambda t, p: walk(p, x0, 104, 34) if t < arr + .3 else None); m.voice = voice("l1"); m.prepare(T)
    f = Actor("finn", [(.3, dict(lx=-.9, ly=-.4)), (arr + .1, dict(lx=-.7, ly=-.1, bi=.8, bo=.5, smile=.15)), (b[1], dict(ly=-.05, lean=-6))],
              start=dict(x=756, y=1524, turn=-.42, smile=-.25, bi=.9, bo=0, lx=-.6, ly=.3, Lx=-62, Ly=166, eL=1, Rx=62, Ry=166, eR=-1), phase=.4, blink=False).prepare(T)
    cam = Camera(dict(cx=540, cy=1090, z=1.14), [(.2, dict(z=1.22, cy=1100))])
    def draw(c, t, cm):
        def act(c): f.draw(c, t); r = m.draw(c, t, defer="R"); h = r["R"]; phone(c, h[0] + 22, h[1] - 44, 14, .86, None, .75); r["arm"](c)
        pitch(c, cm, t, act)
    return cam, draw, [AIR(T)] + [(.12 + i * .22, thump(20 + i, .1, 90, 500), .2) for i in range(4)]

def s4(tm, T, voice):
    a, b = tm["f1"]; q, e = tm["f2"]; cut = b + .42
    sc = film(None, lambda t: 0, lambda t: .30 + .70 * ease((t - .55) / .35))
    m = Actor("lena", [(cut + .15, dict(smile=.1, bi=.9, bo=.5)), (e - .1, dict(lx=.8, ly=0, smile=-.1, bi=1.2, bo=-.2, tilt=6)), (e + .5, dict(smile=.15))],
              start=dict(x=330, y=1510, turn=.42, lean=6, smile=.85, bi=.7, bo=.7, lx=.6, ly=.9, Lx=30, Ly=196, eL=1, gL="fist", Rx=92, Ry=186, eR=-1, gR="fist", **kneel(1)), phase=.5).prepare(T)
    f = Actor("finn", [(q - .45, dict(lx=-.9, ly=-.1)), (q - .30, dict(wL=1, wLx=410, wLy=1132)), (e + .1, dict(wLy=1112)), (e + .28, dict(wLy=1134)), (e + .46, dict(wLy=1112)), (e + .64, dict(wLy=1134))],
              start=dict(x=580, y=1524, turn=-.42, smile=.25, bi=1.0, bo=.0, lx=-.6, ly=.7, Lx=-62, Ly=166, wLx=470, wLy=1260, eL=1, gL="open", Rx=62, Ry=166, eR=-1), blink=False); f.voice = voice("f2"); f.prepare(T)
    cam = Camera(dict(cx=540, cy=960, z=1.0), [(.1, dict(z=1.05))], cuts=[(cut, dict(cx=490, cy=1160, z=1.52))])
    def draw(c, t, cm):
        if t < cut: pitch(c, dict(cx=540, cy=1500, z=1.9, rot=0, shake=0), t, lambda c: None, kids=False); layer(c, cm, 1.0, lambda c: big_phone(c, t, sc)); return
        def act(c): r = m.draw(c, t, defer="R"); h = r["R"]; phone(c, h[0] - 24, h[1] - 28, -10, .72, None, .7); r["arm"](c); hand(c, r["L"], -.3, "fist", 1, None, 1.06); f.draw(c, t)
        pitch(c, cm, t, act, kids=False)
    return cam, draw, [AIR(T), (.55, noise(.22, 200, 900, 6) * np.sin(np.linspace(0, np.pi, int(.22 * SR))), .3)]

def night(c, cam, t, actors):
    layer(c, cam, .72, lambda c: (c.drawPicture(kit_pic(_lw)), night_window(c, 150, 500, 560, 850))); layer(c, cam, .86, lambda c: c.drawPicture(kit_pic(_lf))); layer(c, cam, .92, lambda c: (lamp(c, -40, 1330), c.drawPicture(kit_pic(_sf)))); layer(c, cam, 1.0, actors)
    grade(c, tint=(255, 226, 190), amb=(84, 84, 150), pool=(470, 900), rad_=900, glow=.10, vig=.6)
import sets2
kit_pic, _lw, _lf, _sf = sets2._cached, sets2._lwall, sets2._lfloor, sets2._sofa
def s5(tm, T, voice):
    a, b = tm["p1#"]; c1, c2 = 1.35, b[1] + 1.55; up = a[0] - .75
    m = Actor("lena", [(c2 - .3, dict(bi=1.3, bo=-.4, smile=-.45, eye=1.2)), (c2 + .75, dict(Lx=-30, Ly=134, Rx=40, Ry=134, lid=.1, ly=.2, lx=.6, tilt=-7)), (c2 + 1.2, dict(lx=.9, ly=-.4))],
              start=dict(x=520, y=1400, hip=336 - (1400 - 1204) + 21, fLx=-150, fRx=-86, kL=1, kR=1, sit=1, turn=-.2, lean=3, smile=.45, bi=.3, bo=.4, lx=.1, ly=.9, nod=6, Lx=-32, Ly=108, eL=1, gL="fist", Rx=44, Ry=108, eR=-1, gR="fist"), phase=.1).prepare(T)
    dn = b[1] + .50
    f = Actor("finn", [(up + .7, dict(lx=0)), (dn, dict(Lx=-62, Ly=166, Rx=62, Ry=166, smile=-.35, bi=1.0, bo=-.1, gL="rest", gR="rest")), (dn + .5, dict(ly=.8, nod=6))],
              start=dict(x=540, y=1500, turn=.12, smile=1, bi=.3, bo=.8, eye=1.15, Lx=-116, Ly=-112, Rx=116, Ry=-112, eL=1, eR=-1, gL="open", gR="open"), blink=False, spring={"Lx": (1.4, .9, 0), "Ly": (1.4, .9, 0), "Rx": (1.4, .9, 0), "Ry": (1.4, .9, 0)}); f.voice = voice("p1"); f.prepare(T)
    sc = film(f, lambda t: (t - up) / .6, lambda t: 1 - ease((t - up + .35) / .35))
    cam = Camera(dict(cx=520, cy=1060, z=1.30), [(.1, dict(z=1.38))], cuts=[(c1, dict(cx=540, cy=960, z=1.02)), (c2, dict(cx=520, cy=1000, z=1.62))])
    def draw(c, t, cm):
        if c1 <= t < c2: night(c, dict(cx=540, cy=1200, z=1.6, rot=0, shake=0), t, lambda c: None); layer(c, cm, 1.0, lambda c: big_phone(c, t, sc, glow=.5)); return
        def act(c): r = m.draw(c, t, defer="LR"); x, y = (r["L"][0] + r["R"][0]) / 2, (r["L"][1] + r["R"][1]) / 2; c.drawCircle(x, y - 90, 170, soft((190, 220, 255), 90, 50)); phone(c, x, y - 30, 0, .78); r["arm"](c)
        night(c, cm, t, act)
    return cam, draw, [(0, noise(T, 90, 420, 31) * .5, .03), (c1 + .1, claps(1.1, 12), .035)]

def s6(tm, T, voice):
    a, _, b = tm["n3#"]; dr = .62; c1 = a[0] - .12; c2 = b[0] - .14
    BX, BY = 690, 1236
    m = Actor("lena", [(.10, dict(ly=.4, bi=.9, bo=.2, smile=0, tilt=-5)), (.36, dict(wR=1, wRy=1090)), (dr, dict(wRy=1200, gR="open")), (dr + .32, dict(wR=0, Rx=92, Ry=150, gR="rest", eR=-1, lx=.8, ly=-.1, smile=.7, bo=.8, bi=.8, tilt=4))],
              start=dict(x=520, y=1520, turn=.35, lean=2, smile=.2, bi=.3, bo=.4, lx=.6, ly=.1, Lx=-78, Ly=160, eL=1, Rx=132, Ry=14, eR=1, gR="fist", wRx=BX, wRy=1060), coat=COAT, phase=.3).prepare(T)
    f = Actor("finn", [(c1 + .3, dict(lx=-.7)), (c1 + .8, dict(lx=.7)), (c1 + 1.15, dict(lx=0, ly=-.1, eye=1.2, bo=.8))], start=dict(x=540, y=1520, turn=.14, smile=.05, bi=.8, bo=.3, lx=.2, ly=.1, Lx=-62, Ly=166, Rx=62, Ry=166, eL=1, eR=-1), blink=False).prepare(T)
    wave = lambda t, p: p.update(Lx=p["Lx"] + 20 * math.sin(t * 15), Rx=p["Rx"] + 20 * math.sin(t * 15 + .6))
    v = pov(T, [(c2 + .05, dict(Lx=-168, Ly=-104, Rx=168, Ry=-104))], coat=COAT, smile=1, joy=0, eye=1.15, bi=.75, Lx=-170, Ly=-30, Rx=170, Ry=-30, eL=-1, eR=1, gL="open", gR="open"); v.post = wave; v.prepare(T)
    cam = Camera(dict(cx=560, cy=1030, z=1.50), [(.3, dict(cy=1070, z=1.58))], cuts=[(c1, dict(cx=540, cy=1210, z=1.55)), (c2, POV)])
    def draw(c, t, cm):
        def act(c):
            if t < c1:
                r = m.draw(c, t, defer="R"); hd = r["head"]; c.drawPath(curve([(hd[0] + 36, hd[1] + 118), (BX - 30, 1090), (BX - 52, BY - 66)]), pen(17)); c.drawPath(curve([(hd[0] + 36, hd[1] + 118), (BX - 30, 1090), (BX - 52, BY - 66)]), pen(7, (206, 118, 88))); handbag(c, BX, BY); h = r["R"]; u = t - dr
                if u < .02: phone(c, h[0] + 6, h[1] - 6 + 50 * ease((t - .36) / .2), 4 - 4 * ease((t - .36) / .2), .72)
                elif u < .2: phone(c, BX, h[1] + 44 + 900 * u * u + 60 * u, 0, .72)
                handbag(c, BX, BY, 1, True); r["arm"](c)
            elif t < c2: f.draw(c, t)
            else: dog(c, 800, 1540, t, .95, -1, look=(.8, -.4), wag=1, tongue=True, blinks=()); v.draw(c, t)
        pitch(c, cm, t, act, sun=False)
    return cam, draw, [AIR(T, .06), (dr + .16, thump(7, .12, 160, 900), .4)]

SH = (884, 1040)
def flying_shoe(t, kt):
    """Leaves the foot at kt, turns over twice, hits the net .62 s later, drops."""
    u = t - kt; k = u / .62; x0, y0 = 520, 1400
    if k < 1: return x0 + (SH[0] - x0) * k, y0 + (SH[1] - y0) * k - 4 * 170 * k * (1 - k), -30 - 690 * k, 1.12 - .32 * k
    v = u - .62; y = min(1290, SH[1] + 900 * v * v); return SH[0], y, 0 if y >= 1290 else -720 + 60 * v, .80
def s7(tm, T, voice):
    kt = .62; hit = kt + .62; x0 = 170
    def post(t, p):
        if t < kt - .12: walk(p, x0, 96, 40)
        if t >= kt: p["sockR"] = 1
        if t > hit + .3: p["fRy"] = min(p["fRy"], -46 + 7 * math.sin(t * 9)); p["lean"] += 5 * math.sin(t * 9)
    f = Actor("finn", [(.0, dict(x=(400, .5))), (kt - .26, dict(fRx=-90, fRy=-70, lean=9)), (kt - .10, dict(fRx=140, fRy=-128, lean=-17, Lx=-132, Ly=16, Rx=128, Ry=30, eL=1, eR=-1)), (kt + .2, dict(eye=1.4, bo=1, bi=.9, smile=-.1, ly=-.6, open=.3)), (kt + .42, dict(fRx=46, fRy=-46, lean=-3)), (hit + .1, dict(gL="open", gR="open", eye=1.35, open=.5)), (hit + .35, dict(ly=.0, lx=.9))],
              start=dict(x=x0, y=1530, turn=.45, lean=12, smile=.4, bi=-.5, bo=.2, eye=1.1, lx=.9, ly=.3, Lx=70, Ly=84, Rx=-96, Ry=76, eL=1, eR=1, gL="fist", gR="fist", open=0), post=post, blink=False, spring={"fRx": (5, 1, 0), "fRy": (5, 1, 0)}).prepare(T)
    cam = Camera(dict(cx=540, cy=1160, z=1.06), [(kt, dict(z=1.12, cx=570))])
    def draw(c, t, cm):
        def act(c):
            goal(c, SH, t - hit); keeper(c, 640, 1312, .66, t, ease((t - kt - .3) / .2)); u = t - kt
            if u < 0: football(c, 520, 1492, 0, 1, 1528)
            elif u < .8: k = u * 1.35; football(c, 520 + 470 * k, 1492 - 1560 * k + 260 * k * k, 1100 * k, 1 - .42 * k, 1528 - 230 * k)          # over the bar, out of the picture
            if u >= 0:
                x, y, an, k = flying_shoe(t, kt); c.save(); c.translate(x, y - 14 * k); c.rotate(an); c.scale(k * 1.15, k * 1.15); shoe(c, -10, 14, 1, SPEC["finn"]["shoe"]); c.restore()
            f.draw(c, t)
            if 0 < u < .16: burst(c, 520, 1480, 46 + 160 * u, 88 + 320 * u, 110, 330, 9, 8, (150, 118, 90))
            if 0 < u < .5:
                r = random.Random(3)
                for i in range(12): vx, vy = r.uniform(-300, 420), r.uniform(-620, -240); c.drawCircle(500 + vx * u, 1520 + vy * u + 1100 * u * u, r.uniform(5, 11), fill((126, 96, 72)))
        pitch(c, cm, t, act, sun=False, kids=False)
    return cam, draw, [AIR(T, .06), (kt, KICK(8), .7), (kt + .02, whoosh(.5, 4, 500, 2600), .30), (hit, NET(9), .36)] + [(.06 + i * .19, thump(40 + i, .1, 90, 420), .22) for i in range(3)]

def s8(tm, T, voice):
    a, b = tm["l2"]
    def post(t, p): h = abs(math.sin(clamp((t - .05) / (T - .1)) * math.pi * 3)) * 46; p["y"] -= h; p["air"] = h; p["fLy"] -= 0; p["hip"] += 16 * (h < 6)
    m = Actor("lena", [(.02, dict(Lx=-166, Ly=-112, Rx=166, Ry=-114)), (b + .02, dict(joy=1, Lx=-150, Ly=-136, Rx=150, Ry=-136))], start=dict(x=540, y=1560, turn=.16, smile=1, joy=0, bi=.8, bo=1, eye=1.25, lx=.2, ly=.0, Lx=-170, Ly=-20, Rx=170, Ry=-20, eL=-1, eR=1, gL="open", gR="open"), coat=COAT, post=post, blink=False); m.voice = voice("l2"); m.prepare(T)
    cam = Camera(dict(cx=540, cy=1040, z=1.36), [(.05, dict(z=1.46))])
    def draw(c, t, cm):
        def act(c): dog(c, 812, 1548, t, .95, -1, look=(.8, -.5), wag=1, tongue=True, blinks=()); handbag(c, 300, 1500, .9); handbag(c, 300, 1500, .9, True); m.draw(c, t)
        pitch(c, cm, t, act, sun=False, kids=False)
    return cam, draw, [AIR(T, .06)] + [(.05 + (T - .1) / 3 * (i + 1), thump(50 + i, .12, 90, 480), .3) for i in range(2)]

def giggle(t, w=6.5, ph=0): return .30 + .28 * math.sin(t * w * 2 + ph) if math.sin(t * w * .5 + ph) > -.75 else .1
def s9(tm, T, voice):
    a, b = tm["n4#"]
    m = Actor("lena", [(.5, dict(tilt=-8, lean=-8)), (1.1, dict(tilt=5, lean=-1)), (1.8, dict(tilt=-6, lean=-6)), (b[0], dict(joy=0, lx=-.8, ly=-.1, smile=1, tilt=-3, bi=.6))],
              start=dict(x=712, y=1512, turn=-.42, lean=-3, smile=1, joy=1, bi=.3, bo=.6, lx=-.8, ly=-.1, wL=1, wLx=486, wLy=1330, eL=1, gL="open", Rx=152, Ry=-26, eR=1, gR="fist", **kneel(-1)), coat=COAT, phase=.4, blink=False, post=lambda t, p: p.update(open=giggle(t) * (t < b[0]) * 1.2)).prepare(T)
    def one(t, p): p["sockR"] = 1; p["fRy"] = -52 + 6 * math.sin(t * 7); p["fRx"] = 30; p["lean"] += 3.5 * math.sin(t * 3.4); p["open"] = giggle(t, 7.4, 1) * (t < b[0]) * 1.2
    f = Actor("finn", [(.6, dict(tilt=8)), (1.2, dict(tilt=-6)), (1.9, dict(tilt=6)), (b[0], dict(joy=0, smile=1, tilt=2))],
              start=dict(x=452, y=1524, turn=.42, lean=3, smile=1, joy=1, bi=.3, bo=.7, lx=.8, ly=-.1, eye=1.1, Lx=-104, Ly=66, eL=1, gL="open", wR=1, wRx=630, wRy=1140, eR=1, gR="open"), post=one, blink=False).prepare(T)
    cam = Camera(dict(cx=560, cy=1120, z=1.34), [(.1, dict(z=1.50, cy=1130))], {"z": (.5, 1, 0), "cy": (.5, 1, 0)})
    def draw(c, t, cm):
        def act(c):
            r = m.draw(c, t, defer="LR"); q = f.draw(c, t, defer="R"); h = r["R"]; c.save(); c.translate(h[0], h[1] - 18); c.rotate(-8 + 5 * math.sin(t * 5)); c.scale(1.12, 1.12); shoe(c, -6, 0, -1, SPEC["finn"]["shoe"]); c.restore(); r["arm"](c); q["arm"](c)
        pitch(c, cm, t, act, sun=False, kids=False)
    return cam, draw, [AIR(T, .06)]

def s10(tm, T, voice):
    q, e = tm["l3"]; b = tm["n5#"][1]; c2 = b[1] + .26; c3 = c2 + 1.05
    cam, first, sfx = opening(tm, T, voice, False)
    top = Actor("lena", [], start=dict(x=560, y=1500, turn=.1, smile=1, bi=.7, Lx=-164, Ly=-118, Rx=164, Ry=-120, eL=-1, eR=1, gL="open", gR="open"), coat=COAT, blink=False).prepare(T)
    def sc(c, t):
        pitch_layers(c, dict(cx=520, cy=1080, z=1.0, rot=5), t, lambda c: (goal(c), top.draw(c, t)), sun=False, kids=False); thumb(c, 425 + 14 * math.sin(t * 5), 985, 176 + 3 * math.sin(t * 4), 1.72)
        c.drawRect(skia.Rect.MakeLTRB(90, 1770, 990, 1786), fill((255, 255, 255), 120)); c.drawRect(skia.Rect.MakeLTRB(90, 1770, 700, 1786), fill((226, 82, 70)))
    m = Actor("lena", [(q - .3, dict(lx=.8, ly=.0, tilt=5)), (e + .1, dict(joy=1, smile=1, tilt=-6))],
              start=dict(x=330, y=1510, turn=.42, lean=6, smile=.6, joy=0, bi=.7, bo=.6, lx=.6, ly=.7, Lx=-70, Ly=130, eL=1, gL="fist", wR=1, wRx=578, wRy=1186, eR=1, gR="open", **kneel(1)), coat=COAT, phase=.5, blink=False); m.voice = voice("l3"); m.prepare(T)
    f = Actor("finn", [(q, dict(lx=-.8, ly=-.1, smile=.4, bo=.8)), (e + .12, dict(joy=1, smile=1, tilt=8))],
              start=dict(x=650, y=1524, turn=-.42, smile=.1, joy=0, bi=.9, bo=.3, lx=-.5, ly=.8, Lx=-52, Ly=128, eL=1, gL="fist", Rx=30, Ry=128, eR=-1, gR="fist"), phase=.2, blink=False, post=lambda t, p: p.update(open=giggle(t, 7.4) * (t > e + .3))).prepare(T)
    cam.cuts += [(c2, dict(cx=540, cy=960, z=1.02)), (c3, dict(cx=500, cy=1160, z=1.52))]
    def draw(c, t, cm):
        if t < c2: first(c, t, cm); return
        if t < c3: pitch(c, dict(cx=540, cy=1500, z=1.9, rot=0, shake=0), t, lambda c: None, sun=False, kids=False); layer(c, cm, 1.0, lambda c: big_phone(c, t, sc, "finn")); return
        def act(c): r = m.draw(c, t, defer="R"); g = f.draw(c, t, defer="LR"); x, y = (g["L"][0] + g["R"][0]) / 2, (g["L"][1] + g["R"][1]) / 2; phone(c, x, y - 20, -4, .62, None, .8); g["arm"](c); r["arm"](c)
        pitch(c, cm, t, act, sun=False, kids=False)
    return cam, draw, sfx

SHOTS = [Shot(["n1"], s1, .16, .55), Shot(["n2"], s2, .20, 1.45), Shot(["l1"], s3, .55, .35), Shot(["f1", "f2"], s4, 1.10, 1.10, 1.25), Shot(["p1"], s5, 3.05, 3.15), Shot(["n3"], s6, 1.55, .75),
         Shot([], s7, 0, 2.35), Shot(["l2"], s8, .14, .55), Shot(["n4"], s9, 1.0, .85), Shot(["n5", "l3"], s10, .22, 1.25, 1.75)]
if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "sheet":          # sheet OUT t t t ... : stills, tiled (3 or fewer = large)
        from PIL import Image
        ts = [float(x) for x in a[2:]]; ims = still(DIR, LINES, SHOTS, VOICES, FACES, ts, a[1]); w = 330 if len(ims) > 3 else 700; n = min(len(ims), 7 if len(ims) > 3 else 3); h = w * 16 // 9
        out = Image.new("RGB", (n * w, h * ((len(ims) + n - 1) // n)))
        for i, im in enumerate(ims): out.paste(im.resize((w, h), Image.LANCZOS), (i % n * w, i // n * h))
        out.save(a[1], quality=90)
    else: build(DIR, LINES, SHOTS, VOICES, FACES, a[0] if a else f"{DIR}/s3e5.mp4")
