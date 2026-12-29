"""The Sticks, life lessons 4 (29 Dec 2026): "Biscuit ate my homework. Really."
Who gets it wrong: Biscuit, who eats it, and Finn, who had said it twice before when it was not true. Moment: the oldest excuse of
all, and today it happened. Mum has heard it on Monday and on Tuesday, so Finn does his sums again. Then Biscuit hiccups the last
corner back on to the floor: "Finn" and a star. Lesson, once: "My truth sounded just like my fibs."
Mirrored end: Dad says it about his list of jobs, with the list behind his back, and Biscuit makes it true: the picture of the first
second again. Object: the homework. Hooks written: 1 "Biscuit ate my homework. Really." (picked: everybody knows the excuse, and we see
that it is true) 2 "This time the dog really did it." 3 "Nobody believes me and I know why." 4 "My dog knows I am not lying."
5 "Mum has heard this one before." New: Biscuit on four legs, walking, chewing, asleep in his basket. No title card, no music."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sets2 import *
DIR = os.environ.get("STICKS_DIR", "/tmp/claude-0/sticks2/s3e4")
VOICES = {"N": ("am_puck", 1.05, 1.38), "FINN": ("am_puck", 1.05, 1.38), "LENA": ("bf_emma", 1.0, 1.0), "ROB": ("am_michael", 1.0, .94)}
FACES = {"N": "finn", "FINN": "finn", "LENA": "lena", "ROB": "rob"}
LINES = [
    ("n1", "N", [("Biscuit ate my homework.", .94, .35), ("Really.", .88, 0)]),
    ("f1", "FINN", [("Biscuit ate it!", .92, .25), ("Really!", .90, 0)]),
    ("l1", "LENA", [("Again, Finn?", .94, 0)]),
    ("n2", "N", [("On Monday, that was a fib.", .90, 0)]),
    ("n3", "N", [("On Tuesday, too.", .90, 0)]),
    ("n4", "N", [("My truth sounded just like my fibs.", .87, 0)]),
    ("l2", "LENA", [("He really ate it.", .92, 0)]),
    ("f2", "FINN", [("This time.", .88, 0)]),
    ("l3", "LENA", [("Rob, did you do your list?", .96, 0)]),
    ("r1", "ROB", [("Biscuit ate it.", .88, .40), ("Really.", .90, 0)]),
    ("f3", "FINN", [("Now he did.", .90, 0)]),
]
SIT = dict(sit=1, y=1500, hip=132, fLx=92, fRx=128, kL=-1, kR=-1)
def rustle(sec, seed): n = int(sec * SR); a = noise(sec, 1800, 9000, seed); g = np.interp(np.arange(n), np.linspace(0, n, 14), np.random.default_rng(seed).uniform(.15, 1, 14)); return a * g * np.minimum(1, np.minimum(np.arange(n), np.arange(n)[::-1]) / 400)
def chomps(a, b, v=.26): return [(a + i * .37, rustle(.17, 60 + i), v) for i in range(int((b - a) / .37))] + [(a + .05 + i * .37, thump(70 + i, .08, 180, 900), v * .8) for i in range(int((b - a) / .37))]
def hic(v=1): n = int(.13 * SR); t = np.arange(n) / SR; f = 260 + 2600 * t; return (np.sin(2 * np.pi * np.cumsum(f) / SR) * .6 + noise(.13, 500, 2400, 4) * .4) * np.sin(np.linspace(0, np.pi, n)) ** .7 * v      # a dog's hiccup: a short upward pop
def pads(t0, t1, v=.10): return [(t0 + i * .17, thump(80 + i, .07, 300, 1500), v) for i in range(int((t1 - t0) / .17))]
def glug(): n = int(.16 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * np.cumsum(300 - 900 * t) / SR) * np.sin(np.linspace(0, np.pi, n)) ** 2
def pencil(c, x, y, ang, k=1.0): c.save(); c.translate(x, y); c.rotate(ang); c.scale(k, k); shape(c, poly([(-44, -8), (24, -8), (44, 0), (24, 8), (-44, 8)]), (250, 196, 50), ol=4.5); c.drawPath(poly([(34, -4), (44, 0), (34, 4)]), fill(INK)); c.drawRect(skia.Rect.MakeLTRB(-44, -6, -34, 6), fill((226, 112, 120))); c.restore()
def eaten(t, ts): return sum(q * ease((t - a) / .14) for a, q in ts)        # goes in with a jerk per bite

def s1(tm, T, voice):
    a, b = tm["n1#"]; bites = [(.12, .10), (.49, .10), (.86, .11), (1.23, .10), (1.60, .10), (1.97, .08), (2.34, .05)]
    f = Actor("finn", [(.02, dict(Lx=30, Ly=96)), (.42, dict(eye=1.35, bo=.9, bi=1.1, smile=-.7, lean=-6, Lx=-132, Ly=-30, Rx=132, Ry=-30, eL=-1, eR=1)), (1.35, dict(tilt=5)), (b[0] - .1, dict(Lx=-96, Ly=70, Rx=126, Ry=44, eL=1, eR=-1, lean=7, tilt=-3, bi=1.3))],
              start=dict(x=280, y=1500, turn=.45, lean=12, smile=-.2, eye=1.25, bi=.9, bo=.6, lx=.8, ly=.4, Lx=40, Ly=88, Rx=128, Ry=80, eL=1, eR=-1, gL="open", gR="open"), blink=False).prepare(T)
    cam = Camera(dict(cx=520, cy=1230, z=1.36), [(.2, dict(z=1.46, cx=530))])
    def draw(c, t, cm):
        def act(c):
            pencil(c, 470, 1560, -20); f.draw(c, t); dog_stand(c, 770, 1512, t, 1.08, -1, look=(.7, -.3), tilt=3 * math.sin(t * 8.5), wag=1, chew=1, hold=lambda c: mouth_sheet(c, t, sheet_home, eaten(t, bites), .72), blinks=())
        living(c, cm, t, act)
    return cam, draw, [(0, rustle(.3, 3), .4)] + chomps(.12, T)

def s2(tm, T, voice):
    g = .98
    cam = Camera(dict(cx=630, cy=1268, z=2.5), [(.05, dict(z=2.7))])
    def draw(c, t, cm):
        def act(c):
            u = t - g; sw = math.sin(math.pi * clamp((u - .12) / .4)); lk = u > .75
            dog_stand(c, 770, 1512, t, 1.08, -1, look=(.8, -.2) if u < .7 else (.3, -.5), tilt=2 * math.sin(t * 8.5) * (u < 0) - 13 * sw, wag=1, chew=1 if u < 0 else (.0 if lk else .25 * (u < .15)), puff=clamp(1 - u * 5), tongue=lk, blinks=(g + .6,),
                      hold=(lambda c: mouth_sheet(c, t, sheet_home, .66 + .06 * ease((t - .35) / .12) + .4 * ease((t - g + .16) / .16), .72)) if u < .02 else None)
        living(c, cm, t, act)
    return cam, draw, chomps(.05, g - .15) + [(g - .14, whoosh(.16, 5, 900, 5000), .25), (g + .16, glug(), .30)]

def s3(tm, T, voice):
    a, b = tm["f1#"]; q, e = tm["l1"]
    f = Actor("finn", [(a[0] - .08, dict(Lx=-150, Ly=70, gL="point", eL=1)), (b[0] - .05, dict(Lx=-104, Ly=48, Rx=108, Ry=44, gL="open", gR="open", lean=8)), (q - .1, dict(Lx=-70, Ly=126, Rx=66, Ry=124, gL="rest", gR="rest", lean=0, bi=1.1)), (e, dict(smile=-.6, ly=.1, tilt=-5))],
              start=dict(x=450, y=1510, turn=.4, lean=3, smile=-.2, bi=.9, bo=.6, eye=1.2, lx=.8, ly=-.6, Lx=-120, Ly=70, eL=1, gL="point", Rx=70, Ry=116, eR=-1)); f.voice = voice("f1"); f.prepare(T)
    m = Actor("lena", [(a[1], dict(tilt=-6)), (b[1] + .02, dict(bi=.95, bo=.75, tilt=7, ly=.4)), (e + .1, dict(tilt=-4, smile=-.2))],
              start=dict(x=816, y=1492, turn=-.4, smile=.0, bi=.4, bo=.4, lx=-.8, ly=.4, Lx=-96, Ly=170, eL=1, gL="fist", Rx=104, Ry=172, eR=-1, gR="fist", tilt=-2), phase=.4); m.voice = voice("l1"); m.prepare(T)
    cam = Camera(dict(cx=520, cy=1090, z=1.13), [(.1, dict(z=1.17))], cuts=[(q - .16, dict(cx=640, cy=1020, z=1.42))])
    def draw(c, t, cm):
        def act(c): dog(c, 196, 1514, t, 1.0, 1, look=(.8, -.7), tilt=-4 + 9 * ease((t - a[1]) / .3), wag=.5, tongue=t > b[0], blinks=dog_blinks(T)); m.draw(c, t); f.draw(c, t)
        kitchen(c, cm, t, act, tbl=False, rainy=False)
    return cam, draw, []

def fib(day, hat):
    def make(tm, T, voice):
        a, b = tm["n3" if hat else "n2"]
        f = Actor("finn", [(.30, dict(Rx=156, Ry=96, gR="point")), (.62, dict(Rx=140, Ry=104)), (.80, dict(Rx=158, Ry=94)), (b, dict(smile=.9, tilt=-6))],
                  start=dict(x=370, y=1500, turn=.22, lean=-2, smile=.7, bi=.9, bo=.9, eye=1.1, lx=.1, ly=-.4, Lx=-70, Ly=128, eL=1, wL=0 if hat else 1, wLx=262, wLy=1262, gL="rest" if hat else "fist", Rx=90, Ry=112, eR=-1, gR="point"), phase=.3 if hat else 0, blink=False).prepare(T)
        cam = Camera(dict(cx=540, cy=1170, z=1.18), [(.1, dict(z=1.22))])
        def draw(c, t, cm):
            def act(c):
                dog_bed(c, 800, 1540, 1.05); dog_sleep(c, 800, 1530, t, 1.05, -1); dog_bed(c, 800, 1540, 1.05, True)
                if not hat: paper(c, 208, 1378, -7 + 2 * math.sin(t * 3), .78, sheet_blank)
                r = f.draw(c, t)
                if hat: paper_hat(c, r)
            living(c, cm, t, act, warm=1); memory(c, day)
        return cam, draw, [(.0, rustle(.18, 31 + hat), .2)]
    return make

def s6(tm, T, voice):
    a, b = tm["n4"]; tk = .62
    f = Actor("finn", [(.12, dict(wL=1, wR=1)), (tk + .1, dict(wL=0, wR=0, Lx=-74, Ly=108, Rx=78, Ry=108, lean=0)), (a - .15, dict(ly=.9, lx=.2, turn=.15, bi=1.1, smile=-.5)), (b + .2, dict(nod=8, tilt=-6))],
              start=dict(x=340, y=1510, turn=.42, lean=3, smile=-.4, bi=1.0, bo=.1, lx=.8, ly=-.5, Lx=-40, Ly=108, eL=1, Rx=60, Ry=100, eR=-1, gL="fist", gR="fist", wLx=440, wLy=1236, wRx=510, wRy=1216), blink=False).prepare(T)
    m = Actor("lena", [(tk + .12, dict(Lx=-84, Ly=196, gL="rest")), (tk + .3, dict(tilt=-3, turn=.45, lx=.6, ly=.2)), (tk + .42, dict(x=(1330, 1.7)))],
              start=dict(x=740, y=1494, turn=-.42, smile=.1, bi=1.0, bo=.6, lx=-.8, ly=.5, Lx=-184, Ly=92, eL=1, gL="fist", Rx=78, Ry=204, eR=-1, tilt=5), post=lambda t, p: walk(p, 740, 92) if t > tk + .4 else None, phase=.2).prepare(T)
    cam = Camera(dict(cx=520, cy=1090, z=1.2), [], cuts=[(a - .22, dict(cx=390, cy=1130, z=1.72))])
    def draw(c, t, cm):
        def act(c):
            k = ease((t - tk) / .30); r = m.draw(c, t, defer="L"); h = r["L"]
            PX = h[0] - 52, h[1] + 52
            if t < tk: paper(c, *PX, -6, .66, sheet_blank); r["arm"](c)
            else: r["arm"](c)
            q = f.draw(c, t, defer="L") if t >= tk else f.draw(c, t); g = q["L"], q["R"]; mx, my = (g[0][0] + g[1][0]) / 2, (g[0][1] + g[1][1]) / 2
            if t >= tk: paper(c, PX[0] + (mx - PX[0]) * k, PX[1] + (my + 26 - PX[1]) * k, -6 + 6 * k, .66, sheet_blank); hand(c, g[1], -2.3, "fist", 1, None, .94); q["arm"](c); hand(c, g[0], -.8, "fist", -1, None, .94)
        kitchen(c, cm, t, act, tbl=False, warm=.7, rainy=False)
    return cam, draw, [(tk, rustle(.18, 41), .2)] + [(tk + .6 + i * .32, thump(20 + i, .13, 80, 420), .16 - .03 * i) for i in range(4)]

H1, H2 = 2.30, 3.02
def s7(tm, T, voice):
    x0, x1 = 1130, 742; X = lambda t: x0 + (x1 - x0) * ease((t - .1) / 1.75) if t < 1.85 else x1
    f = Actor("finn", [(1.0, dict(lx=.9, ly=-.1)), (1.2, dict(turn=.5, tilt=4)), (1.3, dict(wRx=486, wRy=1486)), (H1 + .08, dict(eye=1.2, bo=.7)), (H2 + .06, dict(eye=1.4, bo=1, lean=-7, wR=0, Rx=112, Ry=58, gR="open", smile=.1)), (H2 + .5, dict(ly=.9, lx=.8, lean=9, nod=6))],
              start=dict(x=250, turn=.35, lean=11, lx=.5, ly=1, bi=.9, bo=-.1, smile=-.45, Lx=62, Ly=118, eL=1, gL="fist", wR=1, wRx=452, wRy=1488, eR=-1, gR="fist", tilt=3, eye=1, **SIT),
              held={"R": lambda c: pencil(c, 16, 4, 60, .8)}, post=lambda t, p: p.update(wRx=p["wRx"] + 11 * math.sin(t * 17) * (t < 1.0), wRy=p["wRy"] + 5 * math.cos(t * 13) * (t < 1.0)), blink=False).prepare(T)
    cam = Camera(dict(cx=520, cy=1270, z=1.26), [(.1, dict(z=1.3))], cuts=[(H1 - .32, dict(cx=500, cy=1290, z=1.42))])
    def draw(c, t, cm):
        def act(c):
            f_ = lambda h, s: s * math.sin(math.pi * clamp((t - h) / .20)); j = f_(H1, .6) + f_(H2, 1); go = clamp((t - .05) / .15) * clamp((1.9 - t) / .15); u = t - H2 - .05
            c.save(); c.translate(440, 1556); c.scale(1, .55); paper(c, 0, 0, -16, .86, sheet_blank); c.restore(); f.draw(c, t)
            for h in (H1, H2):
                if h < t < h + .22: burst(c, 592, 1400, 60 + 160 * (t - h), 96 + 300 * (t - h), 130, 235, 6, 8, (255, 250, 230))
            dog_stand(c, X(t), 1518 - 14 * j, t, 1.08, -1, moved=abs(X(t) - x0), go=go, head=.62 - .30 * j, look=(.4, .7) if t < 1.7 else (.8, -.1), tilt=-9 * j, sad=.95 if t < H2 else .55, wag=0 if t < H2 + .6 else .35, chew=1.0 * j, puff=.9 * clamp((t - H2 + .5) / .3) * (t < H2 + .03), blinks=dog_blinks(T, 2) if t < 1.7 else ())
            if u > 0:
                k = min(1, u / .42); m0 = (612, 1400); x, y = m0[0] + 28 * k, m0[1] + (1590 - m0[1]) * k - 230 * k * (1 - k)
                if k == 1: h = 12 * abs(math.sin(clamp((u - .42) / .16) * math.pi)); c.drawOval(skia.Rect.MakeLTRB(x - 74, 1578, x + 78, 1620), soft((40, 18, 44), 110, 7)); c.save(); c.translate(x, y - h); c.scale(1, .74); scrap(c, 0, 0, 352, .70); c.restore()
                else: scrap(c, x, y, 352 + 360 * (1 - k), .70)
        living(c, cm, t, act, warm=.35)
    return cam, draw, [(.05 + i * .30, noise(.20, 1500, 6500, 30 + i) * np.sin(np.linspace(0, np.pi * 3, int(.20 * SR))) ** 2, .13) for i in range(3)] + pads(.2, 1.8) + [(H1, hic(), .26), (H2, hic(), .42), (H2 + .45, rustle(.12, 51), .22)]

def s8(tm, T, voice):
    gr = .92
    cam = Camera(dict(cx=624, cy=1540, z=2.4), [(.05, dict(z=2.6))])
    def draw(c, t, cm):
        def act(c):
            c.save(); c.translate(440, 1556); c.scale(1, .55); paper(c, 0, 0, -16, .86, sheet_blank); c.restore(); dog_stand(c, 742, 1518, t, 1.08, -1, head=.55, look=(.7, .7), sad=.6, wag=.3)
            k = ease((t - gr + .28) / .26); up = ease((t - gr - .10) / .30); hx, hy = 250 + 336 * k, 1090 + 472 * k; hx += 70 * up; hy -= 300 * up; x, y = (640, 1590) if not up else (hx + 54, hy + 28)
            c.drawOval(skia.Rect.MakeLTRB(566, 1600, 718, 1636), soft((40, 18, 44), 110 * (1 - up), 7)); scrap(c, x, y, -8 + 10 * up, .74)
            p = curve([(hx - 250, hy - 230), (hx - 120, hy - 124), (hx, hy)]); c.drawPath(part(p, .4, 1), pen(13)); tube(c, part(p, 0, .72), 30, SPEC["lena"]["shirt"]); hand(c, (hx, hy), .8, "open" if t < gr else "fist", 1, None, 1.0)
        living(c, cm, t, act, warm=.5)
    return cam, draw, [(gr, rustle(.18, 5), .22)]

def s9(tm, T, voice):
    a, b = tm["l2"]; q, e = tm["f2"]
    m = Actor("lena", [(a - .1, dict(lx=-.7, ly=-.1, bo=.8, tilt=-5, smile=.1)), (e + .15, dict(eye=1.2, bo=1, smile=.2)), (e + .55, dict(smile=.95, joy=1, tilt=7, eye=1, bi=.7))],
              start=dict(x=720, y=1500, turn=-.42, lean=-3, smile=.1, joy=0, bi=1.4, bo=.6, lx=-.5, ly=.8, Lx=-126, Ly=104, eL=1, gL="fist", Rx=20, Ry=186, eR=-1, tilt=3, **kneel(-1)), phase=.4); m.voice = voice("l2"); m.prepare(T)
    f = Actor("finn", [(a + .1, dict(lx=.9, ly=-.2)), (b, dict(smile=.3, bi=.6)), (q - .25, dict(lx=-.6, ly=.5, tilt=-6)), (q - .02, dict(Rx=26, Ry=112, Lx=-26, Ly=116, bi=1.2)), (e + .05, dict(smile=.7, lx=.8, ly=-.3, tilt=5))],
              start=dict(x=350, y=1510, turn=.42, smile=-.05, bi=.9, bo=.5, eye=1.15, lx=.8, ly=.1, Lx=-64, Ly=126, eL=1, Rx=64, Ry=124, eR=-1), blink=False); f.voice = voice("f2"); f.prepare(T)
    cam = Camera(dict(cx=510, cy=1160, z=1.3), [(.1, dict(z=1.34))], cuts=[(q - .3, dict(cx=500, cy=1130, z=1.42))])
    def draw(c, t, cm):
        def act(c):
            dog(c, 130, 1520, t, .98, 1, look=(.9, -.4), tilt=6, sad=.9 if t < e else .2, wag=0 if t < e + .3 else .8, blinks=dog_blinks(T)); r = m.draw(c, t, defer="L"); h = r["L"]; scrap(c, h[0] - 48, h[1] - 14, -6, .70); r["arm"](c); f.draw(c, t)
        living(c, cm, t, act, warm=.8)
    return cam, draw, []

def s10(tm, T, voice):
    l0, l1 = tm["l3"]; a, b = tm["r1#"]; q, e = tm["f3"]; gb = b[1] + .28; x0, x1 = 1290, 1010; w0 = a[0] - .15; w1 = gb - .25
    X = lambda t: x0 + (x1 - x0) * ease((t - w0) / (w1 - w0)); go = lambda t: clamp((t - w0) / .15) * clamp((w1 - t) / .2) if w0 < t < w1 else 0; HX, HY = 800, 1086
    m = Actor("lena", [(b[1], dict(bi=.9, bo=.7, tilt=6)), (gb + .3, dict(lx=.9, ly=.6, eye=1.15, lid=0, bo=1, smile=.2)), (e + .2, dict(smile=.9, lid=.1))],
              start=dict(x=170, y=1486, turn=.42, smile=.3, bi=.6, bo=.6, lx=.9, ly=-.1, Lx=-104, Ly=170, eL=1, gL="fist", Rx=96, Ry=172, eR=-1, gR="fist", tilt=-3), phase=.2); m.voice = voice("l3"); m.prepare(T)
    d = Actor("rob", [(a[0], dict(smile=.7, tilt=-4)), (b[0] - .05, dict(tilt=4, bo=.9)), (gb + .06, dict(eye=1.3, bo=1, smile=-.1, lx=.5)), (gb + .30, dict(turn=.42, lx=.9, ly=.7, wR=0, Rx=128, Ry=190, gR="open", bi=1.0, tilt=5)), (q - .1, dict(ly=.8))],
              start=dict(x=620, y=1494, turn=-.34, smile=.5, bi=.8, bo=.6, lx=-.8, ly=0, Lx=-70, Ly=196, eL=1, gL="rest", wR=1, wRx=HX, wRy=HY, Rx=150, Ry=150, eR=-1, gR="fist", tilt=2), blink=False, phase=.6); d.voice = voice("r1"); d.prepare(T)
    f = Actor("finn", [(l1, dict(lx=1, ly=-.4)), (b[0], dict(lx=.9, ly=.1, bo=.8)), (gb + .15, dict(eye=1.3, smile=.3)), (q - .1, dict(lx=.9, ly=-.5, smile=.4, tilt=6, Rx=122, Ry=60, gR="point")), (e, dict(smile=.95, Rx=68, Ry=122, gR="rest"))],
              start=dict(x=390, y=1524, turn=.42, smile=.3, bi=.4, bo=.5, lx=.7, ly=-.6, Lx=-62, Ly=126, eL=1, Rx=66, Ry=124, eR=-1), phase=.4, blink=False); f.voice = voice("f3"); f.prepare(T)
    cam = Camera(dict(cx=528, cy=1060, z=1.02), [(.1, dict(z=1.05))], cuts=[(a[0] - .18, dict(cx=690, cy=1090, z=1.30)), (gb + .55, dict(cx=640, cy=1150, z=1.20)), (e + .30, dict(cx=700, cy=1170, z=1.46))])
    bites = [(gb + .5 + i * .37, .085) for i in range(12)]
    def draw(c, t, cm):
        def act(c):
            m.draw(c, t); on = t >= gb + .12
            if gb <= t < gb + .12: k = (t - gb) / .12; paper(c, HX + 14 + 40 * k, HY + 122 + 170 * k, -5 - 8 * k, .92 - .2 * k, sheet_list)      # pulled out of his hand
            elif not on: c.save(); c.translate(HX, HY); c.rotate(3 * math.sin(t * 3) - 5 * ease((t - w1) / .2)); paper(c, 14, 122, 0, .92, sheet_list); c.restore()
            d.draw(c, t); f.draw(c, t); re = 1 - ease((t - gb) / .3)
            if on and t < gb + .3: burst(c, HX + 60, 1310, 130 + 160 * (t - gb), 166 + 300 * (t - gb), 150, 260, 6, 8, (255, 250, 230))
            dog_stand(c, X(t) + (26 * ease((t - gb) / .2) if on else 0), 1520, t, 1.08, -1, moved=abs(X(t) - x0), go=go(t), head=.10, stretch=18 * ease((t - w1) / .2) * (re if on else 1), look=(.8, -.1), tilt=(3 * math.sin(t * 8.5) if on else -5 * ease((t - w1) / .2)), wag=1, chew=1 if t > gb + .3 else 0, hold=(lambda c: mouth_sheet(c, t, sheet_list, eaten(t, bites), .72)) if on else None, blinks=())
        kitchen(c, cm, t, act, tbl=False, rainy=False)
    return cam, draw, pads(w0 + .1, w1) + [(gb, rustle(.22, 8), .42), (gb, thump(9, .1, 200, 1100), .3)] + [x for x in chomps(gb + .45, T, .24)]

SHOTS = [Shot(["n1"], s1, .16, .50), Shot([], s2, 0, 2.35), Shot(["f1", "l1"], s3, .25, .70, .40), Shot(["n2"], fib("MON", 0), .35, .55), Shot(["n3"], fib("TUE", 1), .35, .90), Shot(["n4"], s6, 2.05, 1.0),
         Shot([], s7, 0, 4.25), Shot([], s8, 0, 1.45), Shot(["l2", "f2"], s9, .55, 1.25, .60), Shot(["l3", "r1", "f3"], s10, .45, 1.55, .50)]
if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "sheet":          # sheet OUT t t t ... : stills, tiled (3 or fewer = large)
        from PIL import Image
        ts = [float(x) for x in a[2:]]; ims = still(DIR, LINES, SHOTS, VOICES, FACES, ts, a[1]); w = 330 if len(ims) > 3 else 700; n = min(len(ims), 7 if len(ims) > 3 else 3); h = w * 16 // 9
        out = Image.new("RGB", (n * w, h * ((len(ims) + n - 1) // n)))
        for i, im in enumerate(ims): out.paste(im.resize((w, h), Image.LANCZOS), (i % n * w, i // n * h))
        out.save(a[1], quality=90)
    else: build(DIR, LINES, SHOTS, VOICES, FACES, a[0] if a else f"{DIR}/s3e4.mp4")
