"""The Sticks S2E11 'Mum cried more than me on my first day of school.' (made 27 Dec; IDEAS_season2.md idea 2).
Special moment: the school gate. Finn is brave; Mum won't let go of his hand, then hides behind a car that is lower than
she is. Finn runs back for one more hug: not for him, for her. At three o'clock she is the first one at the gate.
Meaning (Finn): goodbyes are hardest for the one who stays.
No title card: the A/B test S2E1-S2E10 was clear (LEARNINGS.md, 27 Dec). No laugh track, no music."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *

DIR = "/tmp/claude-0/sticks/s2e11"
GRASS, PATH, BRICK, BAG, CAR = (150, 196, 120), (222, 212, 196), (206, 120, 96), (60, 130, 210), (90, 150, 200)

LINES = [
    ("n1", "N", "Mum cried more than me on my first day of school."),
    ("n2", "N", "My bag was bigger than me. It had one apple in it."),
    ("l1", "LENA", "You'll be fine. You'll be absolutely fine."),
    ("n3", "N", "She said it three times. I think she was talking to herself."),
    ("n4", "N", "At the gate, I let go of her hand. But she didn't let go of mine."),
    ("f1", "FINN", "Mum. I need my hand back."),
    ("l2", "LENA", "Oh. Yes. Sorry."),
    ("n5", "N", "I walked in all by myself. I didn't look back. Only once."),
    ("n6", "N", "Mum was hiding behind our car. But Mum is taller than our car."),
    ("f2", "FINN", "Mum! I can see you!"),
    ("n7", "N", "So I ran all the way back, for one more hug. It wasn't for me. It was for her."),
    ("f3", "FINN", "I'm coming back at three o'clock, OK?"),
    ("l3", "LENA", "OK. Three o'clock."),
    ("n8", "N", "At three o'clock, she was the first one at the gate. I don't think she ever went home."),
    ("n9", "N", "Goodbyes are hardest for the one who stays."),
]
NATURAL = {
    "n1": [("Mum cried more than me", 0.97, 0.12), ("on my first day of school.", 0.95, 0)],
    "n2": [("My bag was bigger than me.", 1.0, 0.25), ("It had one apple in it.", 0.95, 0)],
    "n3": [("She said it three times.", 0.98, 0.3), ("I think she was talking to herself.", 0.95, 0)],
    "n4": [("At the gate, I let go of her hand.", 0.98, 0.3), ("But she didn't let go of mine.", 0.92, 0)],
    "f1": [("Mum.", 0.95, 0.3), ("I need my hand back.", 0.95, 0)],
    "n5": [("I walked in all by myself.", 1.0, 0.25), ("I didn't look back.", 0.95, 0.4), ("Only once.", 0.9, 0)],
    "n6": [("Mum was hiding behind our car.", 0.98, 0.35), ("But Mum is taller than our car.", 0.95, 0)],
    "f2": [("Mum!", 1.0, 0.2), ("I can see you!", 1.0, 0)],
    "n7": [("So I ran all the way back, for one more hug.", 1.05, 0.35), ("It wasn't for me.", 0.92, 0.25), ("It was for her.", 0.9, 0)],
    "n8": [("At three o'clock, she was the first one at the gate.", 1.0, 0.35), ("I don't think she ever went home.", 0.95, 0)],
    "n9": [("Goodbyes are hardest", 0.9, 0.15), ("for the one who stays.", 0.88, 0)],
}

# ---------- places and props ----------

def outside(d):
    d.rectangle([Q(0, 0), Q(W, 1300)], fill=C["sky"])
    for cx, cy in ((200, 240), (820, 170)):
        for dx, r in ((-50, 50), (0, 70), (60, 48)): d.ellipse([Q(cx + dx - r, cy - r), Q(cx + dx + r, cy + r)], fill=(240, 244, 248))
    d.rectangle([Q(0, 1290), Q(W, H)], fill=GRASS)

def school(d, clock="9"):
    """The school: a brick front with a clock, the fence and the open gate."""
    outside(d)
    d.rectangle([Q(140, 620), Q(940, 1290)], fill=BRICK, outline=INK, width=int(6 * S))
    d.polygon([Q(100, 630), Q(540, 430), Q(980, 630)], fill=(120, 80, 80), outline=INK)
    d.rounded_rectangle([Q(330, 690), Q(750, 780)], radius=int(8 * S), fill=C["white"], outline=INK, width=int(5 * S))
    d.text(Q(540, 735), "SCHOOL", font=font("ExtraBold", 64), fill=INK, anchor="mm")
    d.ellipse([Q(490, 510), Q(590, 610)], fill=C["white"], outline=INK, width=int(5 * S))
    a = math.radians({"9": -180, "3": 0}[clock]); ln(d, (540, 560), (540 + 26 * math.cos(a), 560 + 26 * math.sin(a)), w=6); ln(d, (540, 560), (540, 524), w=4)
    for x in (200, 770):
        for y in (840, 1030): d.rounded_rectangle([Q(x, y), Q(x + 110, y + 120)], radius=int(6 * S), fill=(220, 236, 246), outline=INK, width=int(5 * S))
    d.rounded_rectangle([Q(450, 960), Q(630, 1290)], radius=int(8 * S), fill=C["door"], outline=INK, width=int(6 * S))
    d.polygon([Q(440, 1290), Q(640, 1290), Q(860, H), Q(220, H)], fill=PATH)
    for x0, x1 in ((0, 330), (750, W)):
        for y in (1210, 1290): ln(d, (x0, y), (x1, y), w=8, fill=C["wood"])
        for x in range(x0 + 20, x1, 50): ln(d, (x, 1180), (x, 1330), w=10, fill=C["wood"])
    for x in (330, 750): d.rectangle([Q(x - 18, 1130), Q(x + 18, 1350)], fill=C["wood"], outline=INK, width=int(5 * S))

def bag(d, p, flip=1, s=1.0):
    """The blue school bag on Finn's back, bigger than he is; drawn before him."""
    x, y = p[0] - 46 * flip * s, p[1] - 60 * s
    d.rounded_rectangle([Q(x - 62 * s, y - 100 * s), Q(x + 62 * s, y + 70 * s)], radius=int(26 * S), fill=BAG, outline=INK, width=int(6 * S))
    d.rounded_rectangle([Q(x - 40 * s, y - 10 * s), Q(x + 40 * s, y + 50 * s)], radius=int(10 * S), fill=(90, 160, 230), outline=INK, width=int(4 * S))

def finn(d, x, y, mood="happy", flip=1, scale=0.62, pose=None):
    bag(d, (x, y), flip, scale / 0.62)
    return person(d, (x, y), "finn", mood=mood, flip=flip, scale=scale, pose=pose)

def tears(d, head, t, flip=1, n=2):
    hx, hy = head
    for k in range(n):
        for side in (-1, 1):
            a = (t * 0.9 + k / n + (0.25 if side > 0 else 0)) % 1
            x, y = hx + 6 * flip + side * 17, hy + 2 + 44 * a
            d.ellipse([Q(x - 6, y - 7), Q(x + 6, y + 9)], fill=(120, 190, 240), outline=INK, width=int(2 * S))

def car(d, x, y):
    d.rounded_rectangle([Q(x - 170, y - 190), Q(x + 130, y - 90)], radius=int(40 * S), fill=CAR, outline=INK, width=int(6 * S))
    for a, b in ((-140, -30), (-10, 100)): d.rounded_rectangle([Q(x + a, y - 170), Q(x + b, y - 104)], radius=int(12 * S), fill=(220, 236, 246), outline=INK, width=int(4 * S))
    d.rounded_rectangle([Q(x - 250, y - 120), Q(x + 230, y - 20)], radius=int(30 * S), fill=CAR, outline=INK, width=int(6 * S))
    for wx in (x - 150, x + 140):
        d.ellipse([Q(wx - 50, y - 70), Q(wx + 50, y + 30)], fill=INK); d.ellipse([Q(wx - 20, y - 40), Q(wx + 20, y)], fill=(200, 200, 205))

# ---------- scenes ----------

def opening(d, t):
    """The event: Finn cheerful with his bag, Mum next to him in tears."""
    school(d)
    m = person(d, (640, 1440), "lena", mood="worried", flip=-1, pose={"ls": 120, "le": 110, "rs": -20})
    tears(d, m["head"], t, -1)
    finn(d, 400, 1480, pose={"ls": 140 + 18 * math.sin(t * 8), "le": 20})

def the_bag(d, t):
    hallway(d)
    finn(d, 480, 1440, mood="neutral", scale=0.8, pose={"ls": 60, "le": 40})
    x, y = 730, 900 + 6 * math.sin(t * 3)
    d.ellipse([Q(x - 130, y - 135), Q(x + 130, y + 115)], fill=C["white"], outline=INK, width=int(6 * S))  # a thought bubble
    for bx, by, r in ((620, 1040, 22), (575, 1085, 13)): d.ellipse([Q(bx - r, by - r), Q(bx + r, by + r)], fill=C["white"], outline=INK, width=int(5 * S))
    d.ellipse([Q(x - 60, y - 55), Q(x + 60, y + 60)], fill=C["red"], outline=INK, width=int(6 * S))
    ln(d, (x, y - 50), (x + 8, y - 85), w=7); d.ellipse([Q(x + 8, y - 92), Q(x + 50, y - 70)], fill=GRASS, outline=INK, width=int(3 * S))

def fine(count=False):
    def draw(d, t):
        hallway(d)
        m = person(d, (610, 1400), "lena", mood="worried" if count else "happy", flip=-1, pose={"ls": 70, "le": 30 + 6 * math.sin(t * 6), "rs": 40, "re": 40})
        finn(d, 340, 1440, mood="neutral", pose={"ls": 15})
        if count:
            for i in range(min(3, 1 + int(t / 0.55))):
                d.text(Q(250 + i * 290, 880), "FINE", font=font("ExtraBold", 84), fill=C["white"], anchor="mm", stroke_width=int(6 * S), stroke_fill=INK)
    return draw

def hands(talk=None):
    """At the gate: Finn pulls to the school, Mum holds on."""
    def draw(d, t):
        school(d)
        pull = 10 * math.sin(t * 5) if talk is None and t > 1.6 else 0
        free = talk == "lena" and t > 0.4
        m = person(d, (700, 1440), "lena", mood="worried", flip=-1, pose={"ls": 30 if free else 48, "le": 60 if free else 8, "rs": -15})
        f = finn(d, 420 - pull, 1480, mood="neutral" if talk else "happy", flip=1 if talk else -1, pose={"ls": 60, "le": 20} if talk and not free else {"ls": 20, "rs": -75, "re": -10})
        if not free:
            a = f["l"] if talk else f["r"]; b = m["l"]
            ln(d, a, b, w=9); mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
            d.ellipse([Q(mx - 18, my - 18), Q(mx + 18, my + 18)], fill=SKIN, outline=INK, width=int(4 * S))
        if talk == "lena": tears(d, m["head"], t, -1)
    return draw

def walks_in(d, t):
    school(d)
    k = ease(t / 3.4); back = t > 3.0
    finn(d, 540, 1600 - 190 * k, mood="neutral" if not back else "surprised", scale=0.72 - 0.16 * k, flip=-1 if back else 1, pose=walk(t, 7, 22) if k < 1 else {})

def car_scene(d, t):
    """Mum behind the car: her bun, her eyes and the top of her sweater stick out above it."""
    outside(d)
    d.rectangle([Q(0, 1420), Q(W, H)], fill=(150, 150, 156))
    duck = 60 * ease((t - 1.6) / 0.5) if t > 1.6 else 0
    m = person(d, (540, 1390 + duck), "lena", mood="worried" if t < 1.6 else "surprised", flip=-1, pose={"ls": 100, "le": 100})
    tears(d, m["head"], t, -1)
    d.rectangle([Q(0, 1440), Q(W, H)], fill=(150, 150, 156))  # the road again: her legs are behind the car
    car(d, 540, 1480)

def seen(d, t):
    school(d)
    f = finn(d, 480, 1450, mood="surprised", scale=0.8, pose={"ls": 110 + 14 * math.sin(t * 9), "le": 15})
    hx, hy = f["head"]
    for k in range(3): ln(d, (hx + 72, hy - 30 + k * 28), (hx + 104, hy - 42 + k * 36), w=6)

def hug(talk=None):
    def draw(d, t):
        outside(d)
        d.rectangle([Q(0, 1420), Q(W, H)], fill=(150, 150, 156))
        car(d, 830, 1480)
        k = 1.0 if talk else ease(t / 1.5)
        x = 60 + 320 * k
        done = k >= 1
        m = person(d, (505, 1585), "lena", mood="happy" if done else "surprised", flip=-1,
                   pose={"lh": 75, "lk": -150, "rh": 65, "rk": -140, "ls": 75 if done else 95, "le": 20, "rs": 70 if done else 90, "re": 25} if done or k > .5 else {"ls": 60})
        finn(d, x, 1510, mood="happy", pose={"ls": 80, "le": 20, "rs": 70, "re": 10, **(walk(t, 13, 32) if not done else {})} if not done else {"ls": 78, "le": 8, "rs": 72, "re": 12})
        tears(d, m["head"], t, -1, n=1)
    return draw

def three(d, t):
    """Three o'clock: Mum alone at the gate, waving with both arms; Finn runs out."""
    school(d, "3")
    k = ease(t / 2.2)
    person(d, (770, 1470), "lena", mood="happy", flip=-1, pose={"ls": 150 + 12 * math.sin(t * 9), "le": 10, "rs": -150 - 12 * math.sin(t * 9), "re": -10})
    finn(d, 520 + 60 * k, 1390 + 120 * k, mood="happy", scale=0.5 + 0.14 * k, pose=walk(t, 12, 30) if k < 1 else {"ls": 120, "le": 10})

def home(d, t):
    """Walking home hand in hand."""
    outside(d)
    d.rectangle([Q(0, 1420), Q(W, 1660)], fill=PATH)
    x = 300 + 40 * t
    m = person(d, (x + 280, 1500), "lena", mood="happy", pose={**walk(t, 5, 18), "rs": -45, "re": -10})
    f = finn(d, x, 1530, mood="happy", pose={**walk(t, 5, 20), "ls": 70, "le": 20})
    ln(d, f["l"], m["r"], w=9)

SHOTS = [
    (["n1"], 0.4, opening, lambda t: (520, 1300, 1.25)),
    (["n2"], 0.4, the_bag, lambda t: (560, 1250, 1.25)),
    (["l1"], 0.2, fine(), lambda t: (500, 1200, 1.25)),
    (["n3"], 0.5, fine(count=True), lambda t: (540, 1150, 1.12)),
    (["n4"], 0.4, hands(), lambda t: (560, 1300, 1.25)),
    (["f1"], 0.3, hands("finn"), lambda t: (540, 1320, 1.4)),
    (["l2"], 0.5, hands("lena"), lambda t: (580, 1300, 1.4)),
    (["n5"], 0.5, walks_in, lambda t: (540, 1250, 1.12)),
    (["n6"], 0.6, car_scene, lambda t: (540, 1250, 1.2)),
    (["f2"], 0.4, seen, lambda t: (500, 1250, 1.35)),
    (["n7"], 0.6, hug(), lambda t: (460, 1330, 1.25 + 0.02 * t)),
    (["f3"], 0.2, hug("finn"), lambda t: (440, 1380, 1.55)),
    (["l3"], 0.5, hug("lena"), lambda t: (440, 1380, 1.55)),
    (["n8"], 0.5, three, lambda t: (560, 1250, 1.12)),
    (["n9"], 1.6, home, lambda t: (540, 1300, 1.2)),
]

def cues(st):
    return [(sfx("birds"), st[0], 0.2), (sfx("run"), st[10] + 0.1, 0.3), (sfx("birds"), st[14], 0.22)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s2e11.mp4", natural=NATURAL)
