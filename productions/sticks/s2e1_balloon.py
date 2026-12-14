"""The Sticks S2E1 'My balloon flew away on my birthday' (made 14 Dec; picked by Jarne 14 Dec, LEARNINGS.md The Sticks).
Special moment: Finn's sixth birthday in the garden. He wants to hold his red balloon "like a big boy" instead of having it
tied to his wrist, then points at the cake with the balloon hand, and it flies away: past the roof, past the tree, a dot.
Dad puts on his cap, takes the car keys and goes to "find it". He is gone a long time; they eat the cake without him
(Biscuit too). Then he comes back with a red balloon: "It's the same one. It came back down." It still has a price tag on
the string; Mum cuts it off very fast. Mia: "The same one. Sure." Mum: "Mia."
Meaning (Finn, who knows): sometimes grown-ups lie a little, so we can be happy. And sometimes, we let them.
Season 2 rules (14 Dec): the moment belongs to the child; first spoken line is the event itself; title in the pattern
"My/I + concrete thing + twist". Opening A/B test: this episode starts on the scene at 0 s (no title card).
No laugh track, no music (Jarne, 1 Dec)."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *

DIR = "/tmp/claude-0/sticks/s2e1"
GRASS, GRASS2, LEAF = (126, 186, 96), (108, 166, 82), (96, 160, 90)
BAL, EVE = (222, 56, 60), (122, 110, 160)

LINES = [
    ("n1", "N", "On my sixth birthday, my red balloon flew away. Right out of my hand."),
    ("n2", "N", "Mum wanted to tie it to my wrist. But I said I could hold it. Like a big boy."),
    ("n3", "N", "Then I pointed at the cake. With the balloon hand."),
    ("f1", "FINN", "No, no, no! Come back! It's my birthday!"),
    ("n4", "N", "It went up past the roof, past the tree, and then it was just a dot."),
    ("m1", "MIA", "Balloons don't come back, Finn."),
    ("n5", "N", "Dad put his cap on and got his car keys."),
    ("r1", "ROB", "Don't worry, buddy. I'll go and find it."),
    ("n6", "N", "Dad was gone for a long time. We had the cake without him. Biscuit had some too."),
    ("n7", "N", "Then the door opened. And Dad had a red balloon."),
    ("r2", "ROB", "It's the same one. It came back down."),
    ("f2", "FINN", "It came back down?"),
    ("r3", "ROB", "Yep. Landed right in a shop. Lucky."),
    ("n8", "N", "It still had a price on the string. Mum cut it off very fast."),
    ("m2", "MIA", "The same one. Sure."),
    ("l1", "LENA", "Mia."),
    ("n9", "N", "This time, I let Mum tie it to my wrist."),
    ("n10", "N", "I knew it wasn't the same one. Sometimes grown-ups lie a little, so we can be happy. And sometimes, we let them."),
]
# Finn (narrator and on screen) like a real child: (words, speed factor, pause after).
NATURAL = {
    "n1": [("On my sixth birthday,", 1.0, 0.15), ("my red balloon flew away.", 0.95, 0.3), ("Right out of my hand.", 1.0, 0)],
    "n2": [("Mum wanted to tie it to my wrist.", 1.0, 0.2), ("But I said I could hold it.", 1.05, 0.25), ("Like a big boy.", 0.9, 0)],
    "n3": [("Then I pointed at the cake.", 1.0, 0.35), ("With the balloon hand.", 0.88, 0)],
    "f1": [("No, no, no!", 1.15, 0.1), ("Come back!", 1.05, 0.15), ("It's my birthday!", 0.95, 0)],
    "n4": [("It went up past the roof,", 1.0, 0.1), ("past the tree,", 1.0, 0.2), ("and then it was just a dot.", 0.9, 0)],
    "n6": [("Dad was gone for a long time.", 0.95, 0.25), ("We had the cake without him.", 1.0, 0.3), ("Biscuit had some too.", 1.05, 0)],
    "n7": [("Then the door opened.", 0.95, 0.3), ("And Dad had a red balloon.", 1.0, 0)],
    "f2": [("It came back down?", 0.9, 0)],
    "n8": [("It still had a price on the string.", 1.0, 0.25), ("Mum cut it off very fast.", 1.1, 0)],
    "n9": [("This time,", 0.95, 0.15), ("I let Mum tie it to my wrist.", 1.0, 0)],
    "n10": [("I knew it wasn't the same one.", 0.95, 0.4), ("Sometimes grown-ups lie a little,", 0.95, 0.1), ("so we can be happy.", 0.95, 0.45),
            ("And sometimes,", 0.9, 0.15), ("we let them.", 0.85, 0)],
}

# ---------- props ----------

def balloon(d, x, y, r=62, hand=None, tag=False, t=0.0):
    """A red balloon centred at (x, y); the string waves down to `hand` (or hangs loose). `tag`: a price tag on the string."""
    sway = 6 * math.sin(t * 2.2)
    x += sway
    d.ellipse([Q(x - r * 0.84, y - r), Q(x + r * 0.84, y + r)], fill=BAL, outline=INK, width=int(6 * S))
    d.ellipse([Q(x - r * 0.45, y - r * 0.62), Q(x - r * 0.18, y - r * 0.2)], fill=(250, 170, 170))
    d.polygon([Q(x - 9, y + r + 12), Q(x + 9, y + r + 12), Q(x, y + r - 2)], fill=BAL, outline=INK)
    ex, ey = hand if hand else (x - 10, y + r + 12 + 3.2 * r)
    pts = []
    for i in range(13):
        k = i / 12
        pts.append(Q(x + (ex - x) * k + 10 * math.sin(k * 7 + t * 3) * (1 - k * 0.5), y + r + 12 + (ey - y - r - 12) * k))
    d.line(pts, fill=INK, width=int(3 * S))
    if tag:
        mx, my = x + (ex - x) * 0.45, y + r + 12 + (ey - y - r - 12) * 0.45
        d.rounded_rectangle([Q(mx + 4, my - 4), Q(mx + 96, my + 40)], radius=int(6 * S), fill=C["white"], outline=INK, width=int(4 * S))
        d.text(Q(mx + 50, my + 18), "2.99", font=font("Bold", 28), fill=INK, anchor="mm")

def party_hat(d, x, y, col=(80, 170, 220), s=1.0):
    d.polygon([Q(x - 26 * s, y), Q(x + 26 * s, y), Q(x, y - 70 * s)], fill=col, outline=INK)
    d.ellipse([Q(x - 9 * s, y - 80 * s), Q(x + 9 * s, y - 62 * s)], fill=(250, 220, 90), outline=INK, width=int(3 * S))

def cake(d, x, y, lit=True, slice_gone=False):
    d.rounded_rectangle([Q(x - 110, y - 90), Q(x + 110, y)], radius=int(14 * S), fill=(250, 226, 236), outline=INK, width=int(6 * S))
    d.rectangle([Q(x - 110, y - 92), Q(x + 110, y - 66)], fill=(236, 120, 150), outline=INK, width=int(4 * S))
    if slice_gone: d.polygon([Q(x + 30, y - 92), Q(x + 110, y - 92), Q(x + 110, y)], fill=C["wall"], outline=INK)
    # the 6 candle
    d.text(Q(x, y - 140), "6", font=font("ExtraBold", 80), fill=(80, 150, 220), anchor="mm", stroke_width=int(3 * S), stroke_fill=INK)
    if lit: d.ellipse([Q(x - 9, y - 214), Q(x + 9, y - 186)], fill=(255, 196, 70), outline=INK, width=int(2 * S))

def garden(d, t=0.0):
    """The back garden on a sunny birthday: sky, the house on the left, a tree, a fence and bunting."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=C["sky"])
    d.ellipse([Q(820, 180), Q(940, 300)], fill=(255, 222, 120))
    d.rectangle([Q(0, 520), Q(300, 1350)], fill=C["wall"], outline=INK, width=int(7 * S))
    d.polygon([Q(-40, 540), Q(150, 360), Q(340, 540)], fill=C["red"], outline=INK)
    d.rounded_rectangle([Q(60, 640), Q(240, 820)], radius=int(8 * S), fill=(200, 226, 240), outline=INK, width=int(6 * S))
    ln(d, (150, 640), (150, 820), w=5)
    d.rectangle([Q(890, 760), Q(940, 1350)], fill=C["wood"], outline=INK, width=int(6 * S))
    d.ellipse([Q(760, 470), Q(1080, 800)], fill=LEAF, outline=INK, width=int(7 * S))
    d.rectangle([Q(0, 1350), Q(W, H)], fill=GRASS)
    for x in range(300, W, 70): d.rectangle([Q(x, 1150), Q(x + 40, 1350)], fill=C["white"], outline=INK, width=int(4 * S))
    ln(d, (300, 1200), (W, 1200), w=6, fill=INK)
    ln(d, (300, 700), (880, 620), w=3)
    for i in range(7):
        bx = 330 + i * 80; by = 700 - (bx - 300) * 80 / 580
        cols = (C["red"], C["finn"], C["lena"], C["mia"])
        d.polygon([Q(bx - 22, by), Q(bx + 22, by - 3), Q(bx, by + 44)], fill=cols[i % 4], outline=INK)

def party_table(d):
    d.rounded_rectangle([Q(330, 1210), Q(1040, 1262)], radius=int(12 * S), fill=C["white"], outline=INK, width=int(7 * S))
    for x in range(350, 1030, 60): d.rectangle([Q(x, 1214), Q(x + 30, 1258)], fill=(236, 120, 150))
    ln(d, (380, 1262), (380, 1440), w=9); ln(d, (990, 1262), (990, 1440), w=9)

# ---------- scenes ----------

def hold(pointing=False):
    """Finn holds the balloon himself, a big boy. Pointing at the cake with the balloon hand lets it go."""
    def draw(d, t):
        garden(d, t)
        party_table(d)
        cake(d, 820, 1212)
        person(d, (140, 1340), "lena", mood="worried" if pointing else "happy", pose={"ls": 40, "le": 40})
        if pointing:
            k = ease(t / 1.4)
            f = person(d, (520, 1380), "finn", mood="happy" if t < 1.6 else "surprised", scale=0.62, pose={"ls": 160 - 80 * k, "le": 10})
            if t < 1.6:
                hx, hy = f["l"]; balloon(d, hx - 10, hy - 210, hand=(hx, hy), t=t)
            else:
                hx, hy = f["l"]; up = ease((t - 1.6) / 1.4)
                balloon(d, hx - 10 + 60 * up, hy - 210 - 700 * up, t=t)
        else:
            f = person(d, (520, 1380), "finn", mood="happy", scale=0.62, pose={"ls": 160, "le": 10})
            hx, hy = f["l"]; balloon(d, hx - 10, hy - 210, hand=(hx, hy), t=t)
        hx, hy = f["head"]; party_hat(d, hx, hy - 40, s=0.8)
        dog(d, 300, 1640, flip=1)
        party_hat(d, 374, 1520, col=C["finn"], s=0.6)
    return draw

def come_back(d, t):
    """Finn, both arms up, shouting at the sky. The balloon is high above the tree."""
    garden(d, t)
    party_table(d)
    cake(d, 820, 1212)
    f = person(d, (520, 1380), "finn", mood="surprised", scale=0.62, pose={"ls": 165, "le": 5, "rs": -165, "re": -5, "lh": 10 * math.sin(t * 12), "rh": -10 * math.sin(t * 12)})
    hx, hy = f["head"]; party_hat(d, hx, hy - 40, s=0.8)
    balloon(d, 760, 330 - 60 * t, r=34, t=t)
    dog(d, 300, 1640, flip=1)

def sky(d, t):
    """Looking up: the balloon rises past the roof and the tree and becomes a dot."""
    d.rectangle([Q(0, 0), Q(W, H)], fill=C["sky"])
    k = ease(t / 3.4)
    y = 1250 - 1000 * k; r = 70 - 62 * k
    d.polygon([Q(-20, H), Q(-20, 1480), Q(380, 1250), Q(700, H)], fill=C["red"], outline=INK)  # the roof from below
    d.ellipse([Q(700, 1150), Q(1200, 1700)], fill=LEAF, outline=INK, width=int(7 * S))       # the tree top
    if r > 14: balloon(d, 520 + 80 * k, y, r=r, t=t)
    else: d.ellipse([Q(600 - 7, y - 7), Q(600 + 7, y + 7)], fill=BAL, outline=INK, width=int(2 * S))
    for i, (bx, by) in enumerate(((180, 300), (300, 420), (850, 380))):  # birds
        bx += 20 * t
        d.arc([Q(bx - 26, by - 10), Q(bx, by + 14)], 200, 340, fill=INK, width=int(4 * S))
        d.arc([Q(bx, by - 10), Q(bx + 26, by + 14)], 200, 340, fill=INK, width=int(4 * S))

def mia_says(d, t):
    garden(d, t)
    party_table(d)
    cake(d, 820, 1212)
    person(d, (330, 1360), "mia", mood="neutral", scale=0.9, pose={"ls": 30, "le": 60})
    f = person(d, (620, 1380), "finn", mood="worried", scale=0.62, flip=-1)
    hx, hy = f["head"]; party_hat(d, hx, hy - 40, s=0.8)
    d.ellipse([Q(752, 196), Q(762, 206)], fill=BAL)

def keys(talk=False):
    """The hall: Dad, cap on, car keys in his hand, off on a mission."""
    def draw(d, t):
        hallway(d, t)
        k = ease(t / 1.0)
        r = person(d, (560, 1330), "rob", mood="happy" if talk else "neutral", flip=1, pose={"ls": 90 + 40 * k, "le": 40} if not talk else {"ls": 130, "le": 30})
        hx, hy = r["l"]
        for i in range(3):
            ln(d, (hx, hy), (hx + 10 + i * 8, hy + 34 - i * 6), w=5, fill=(200, 196, 150))
        d.ellipse([Q(hx - 12, hy - 12), Q(hx + 12, hy + 12)], outline=INK, width=int(4 * S))
        f = person(d, (280, 1380), "finn", mood="worried" if not talk else "happy", scale=0.62)
        hx, hy = f["head"]; party_hat(d, hx, hy - 40, s=0.8)
    return draw

def cake_without(d, t):
    """Mum, Mia and Finn eat the cake; Dad's chair is empty, the clock hands move round. Biscuit has a slice."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=C["wall"])
    for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=C["wall2"])
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    cx, cy = 540, 420
    d.ellipse([Q(cx - 110, cy - 110), Q(cx + 110, cy + 110)], fill=C["white"], outline=INK, width=int(7 * S))
    a = t * 2.2
    ln(d, (cx, cy), (cx + 80 * math.sin(a), cy - 80 * math.cos(a)), w=6)
    ln(d, (cx, cy), (cx + 50 * math.sin(a / 12), cy - 50 * math.cos(a / 12)), w=8)
    party_table(d)
    d.rounded_rectangle([Q(60, 1210), Q(330, 1262)], radius=int(12 * S), fill=C["white"], outline=INK, width=int(7 * S))
    cake(d, 700, 1212, lit=False, slice_gone=True)
    person(d, (180, 1340), "lena", mood="neutral", pose={"ls": 60, "le": 70})
    person(d, (440, 1360), "mia", mood="neutral", scale=0.9, pose={"ls": 70, "le": 80})
    f = person(d, (930, 1380), "finn", mood="worried", scale=0.62, flip=-1, pose={"ls": 70, "le": 70})
    hx, hy = f["head"]; party_hat(d, hx, hy - 40, s=0.8)
    dog(d, 560, 1640, flip=1)
    d.polygon([Q(630, 1580), Q(690, 1580), Q(690, 1540)], fill=(250, 226, 236), outline=INK)  # Biscuit's slice

def door(talk=None):
    """Dad comes back through the front door with a red balloon (price tag on the string)."""
    def draw(d, t):
        hallway(d, t)
        d.rectangle([Q(760, 640), Q(1010, 1350)], fill=(250, 236, 200), outline=INK, width=int(7 * S))  # door open
        k = ease(t / 1.3) if talk is None else 1.0
        x = 900 - 230 * k
        rp = {**(walk(t, 6, 14) if k < 1 else {}), "ls": 150, "le": 10}
        r = person(d, (x, 1330), "rob", mood="happy", flip=-1, pose=rp)
        hx, hy = r["l"]; balloon(d, hx, hy - 200, hand=(hx, hy), tag=True, t=t)
        if talk:
            f = person(d, (260, 1380), "finn", mood="surprised" if talk == "finn" else "happy", scale=0.62, pose={"ls": 40, "le": 40} if talk != "finn" else {"ls": 150, "le": 40})
            fx, fy = f["head"]; party_hat(d, fx, fy - 40, s=0.8)
    return draw

def snip(d, t):
    """Close: Mum's scissors cut the price tag off the string. The tag falls."""
    d.rectangle([Q(0, 0), Q(W, H)], fill=C["wall"])
    for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, H)], fill=C["wall2"])
    ln(d, (540, 200), (540, 1500), w=5)
    cut = t > 0.9
    ty = 820 + (380 * ease((t - 0.9) / 0.6) if cut else 0)  # falls, but stays above the captions
    d.rounded_rectangle([Q(560, ty - 40), Q(820, ty + 80)], radius=int(10 * S), fill=C["white"], outline=INK, width=int(6 * S))
    d.text(Q(690, ty + 20), "2.99", font=font("ExtraBold", 66), fill=INK, anchor="mm")
    if not cut: ln(d, (540, 790), (600, ty - 40), w=4)  # the tag's own thread
    o = 30 if t < 0.9 else 6
    for sgn in (-1, 1):  # scissors coming from the left
        ln(d, (300, 800 + sgn * 34), (580, 800 + sgn * o * 0.3), w=16, fill=(170, 170, 180))
        d.ellipse([Q(200, 800 + sgn * 56 - 46), Q(300, 800 + sgn * 56 + 46)], outline=C["lena"], width=int(16 * S))

def mia_sure(talk="mia"):
    def draw(d, t):
        hallway(d, t)
        m = person(d, (220, 1360), "mia", mood="annoyed" if talk == "mia" else "neutral", scale=0.9, pose={"ls": 8, "le": -98, "rs": -8, "re": 98})
        nx, ny = m["neck"]; y = ny + 16 + 64
        for a, b in (((nx - 30, y + 2), (nx + 36, y - 8)), ((nx + 30, y + 2), (nx - 36, y - 8))): ln(d, a, b, w=10)
        person(d, (520, 1340), "lena", mood="annoyed" if talk == "lena" else "neutral", flip=-1)
        r = person(d, (800, 1330), "rob", mood="happy", flip=-1, pose={"ls": 150, "le": 10})
        hx, hy = r["l"]; balloon(d, hx, hy - 200, hand=(hx, hy), t=t)
    return draw

def tie(d, t):
    """Mum ties the string round Finn's wrist, the balloon above him."""
    garden(d, t)
    l = person(d, (360, 1340), "lena", mood="happy", pose={"ls": 70, "le": 50})
    f = person(d, (560, 1380), "finn", mood="happy", scale=0.62, flip=-1, pose={"ls": 80, "le": 0})
    hx, hy = f["l"]
    balloon(d, hx + 30, hy - 330, hand=(hx, hy), t=t)
    for k in range(3): d.arc([Q(hx - 14, hy - 8 + k * 6), Q(hx + 14, hy + 6 + k * 6)], 0, 360, fill=INK, width=int(3 * S))
    fx, fy = f["head"]; party_hat(d, fx, fy - 40, s=0.8)
    dog(d, 820, 1640, flip=-1)

def window_end(d, t):
    """Evening: Finn at his bedroom window, the new balloon tied to his wrist; far up in the sky, a tiny red dot."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=C["wall"])
    for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=C["wall2"])
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    d.rounded_rectangle([Q(200, 280), Q(880, 1000)], radius=int(12 * S), fill=EVE, outline=INK, width=int(8 * S))
    d.rectangle([Q(204, 700), Q(876, 996)], fill=(236, 150, 110))
    ln(d, (540, 280), (540, 1000), w=7); ln(d, (200, 640), (880, 640), w=7)
    d.ellipse([Q(330 - 10, 420 - 10), Q(330 + 10, 420 + 10)], fill=BAL, outline=INK, width=int(2 * S))                    # the first balloon, far away
    if int(t * 1.4) % 2: d.ellipse([Q(700, 360), Q(706, 366)], fill=(250, 240, 200))
    d.rectangle([Q(170, 1000), Q(910, 1040)], fill=C["frame"], outline=INK, width=int(5 * S))
    f = person(d, (470, 1380), "finn", mood="happy", scale=0.62, flip=1, pose={"ls": 60, "le": 20})
    hx, hy = f["l"]
    balloon(d, 700, 1000 - 40 * math.sin(t), r=60, hand=(hx, hy), t=t)
    dog(d, 820, 1640, flip=-1, sleep=t > 3)

SHOTS = [
    (["n1"], 0.3, hold(pointing=True), lambda t: (520, 1100, 1.25)),
    (["n2"], 0.3, hold(), lambda t: (420, 1100, 1.3)),
    (["n3"], 0.6, hold(pointing=True), lambda t: (560, 1050, 1.2)),
    (["f1"], 0.3, come_back, lambda t: (560, 1000, 1.25)),
    (["n4"], 0.6, sky, None),
    (["m1"], 0.4, mia_says, lambda t: (460, 1150, 1.4)),
    (["n5"], 0.3, keys(), lambda t: (480, 1100, 1.3)),
    (["r1"], 0.4, keys(talk=True), lambda t: (480, 1100, 1.35)),
    (["n6"], 0.5, cake_without, lambda t: (540, 1050, 1.12)),
    (["n7"], 0.4, door(), lambda t: (640, 1000, 1.2)),
    (["r2"], 0.3, door("rob"), lambda t: (560, 1000, 1.3)),
    (["f2"], 0.3, door("finn"), lambda t: (420, 1100, 1.4)),
    (["r3"], 0.4, door("rob"), lambda t: (560, 1000, 1.3)),
    (["n8"], 0.5, snip, None),
    (["m2"], 0.2, mia_sure("mia"), lambda t: (500, 1050, 1.25)),
    (["l1"], 0.5, mia_sure("lena"), lambda t: (500, 1050, 1.25)),
    (["n9"], 0.4, tie, lambda t: (480, 1050, 1.3)),
    (["n10"], 1.6, window_end, lambda t: (540, 1020, 1.08 + 0.015 * t)),
]

def cues(st):
    # No laugh track, no music: birds in the garden, the car keys, the front door, birds again at the end.
    return [(sfx("birds"), st[0], 0.25), (sfx("keys"), st[6] + 0.4, 0.4), (sfx("doors"), st[9], 0.3)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s2e1.mp4", natural=NATURAL)
