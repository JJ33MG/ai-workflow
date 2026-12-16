"""The Sticks S2E10 'I broke Mum's favourite mug and blamed the dog.' (made 16 Dec; IDEAS_season2.md idea 5).
Special moment: Mum's favourite mug is the old yellow one with the flowers; she has had it since before Finn was born.
Finn only wants to look at it (he climbs on a chair to reach the shelf), and then it is on the floor in five pieces. Mum
comes in, and Finn hears himself say: "Biscuit did it!" Biscuit says nothing (he never does). Mum: "Oh, Biscuit." That
day Biscuit gets no treats, not one, because of Finn. Finn's tummy feels heavy all day: at lunch, at dinner, even in the
bath. At bedtime he can't hold it any more: "Mum... it wasn't Biscuit. It was me. I'm sorry." Mum: "I know, sweetheart."
Finn: "You knew?" Mum: "Biscuit can't reach the shelf, love." Then: "Thank you for telling me." Finn's tummy feels light
again, like a balloon. Biscuit gets three treats: one from Mum and two from Finn. Mum glues the mug back together and
still drinks from it (shown, not said: the yellow mug with glued cracks).
Meaning (Finn): a lie is heavy, you carry it around all day. The truth is much lighter.
Characters as in the bible: Lena sees everything and says little (she knew all along and waits for him), Finn is six and
wants to be big, Biscuit is silent and his face is the joke (the most innocent dog in the world).
Season 2 rules (14 Dec): the moment belongs to the child; first spoken line is the event itself. Opening A/B test (16 Dec,
alternating): this episode KEEPS the 2 s title card (even episodes 2, 4, 6, 8, 10 keep it; odd ones start on the scene).
No laugh track, no music (Jarne, 1 Dec): small sound effects only (the mug breaking, the bath, the dog snoring)."""
import math, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *

DIR = "/tmp/claude-0/sticks/s2e10"
MUG, PETAL, LEAF, GLUE = (250, 206, 70), (236, 120, 150), (86, 150, 110), (200, 160, 60)
SHELF, TREAT, JAR = (150, 104, 70), (214, 160, 96), (232, 238, 242)
CLOUD, NIGHT, NIGHT_WALL, BATH, WATER = (150, 150, 168), (52, 54, 86), (170, 168, 206), (240, 244, 248), (150, 200, 236)
DUVET, BALLOON = (80, 150, 220), (214, 70, 60)

LINES = [
    ("n1", "N", "I broke Mum's favourite mug. And I blamed the dog."),
    ("n2", "N", "It was the yellow one with the flowers. Mum had it before I was even born."),
    ("n3", "N", "I only wanted to look at it. Then it was on the floor. In five pieces."),
    ("f1", "FINN", "Biscuit did it!"),
    ("n4", "N", "Biscuit didn't say anything. He never does."),
    ("l1", "LENA", "Oh, Biscuit."),
    ("n5", "N", "That day, Biscuit got no treats. Not one. Because of me."),
    ("n6", "N", "My tummy felt heavy. All day. At lunch. At dinner. Even in the bath."),
    ("n7", "N", "At bedtime, I couldn't hold it any more."),
    ("f2", "FINN", "Mum... it wasn't Biscuit. It was me. I'm sorry."),
    ("l2", "LENA", "I know, sweetheart."),
    ("f3", "FINN", "You knew?"),
    ("l3", "LENA", "Biscuit can't reach the shelf, love. Thank you for telling me."),
    ("n8", "N", "Then my tummy felt light again. Like a balloon."),
    ("n9", "N", "Biscuit got three treats. One from Mum. Two from me."),
    ("n10", "N", "A lie is heavy. You carry it around all day. The truth is much lighter."),
]
NATURAL = {
    "n1": [("I broke Mum's favourite mug.", 0.95, 0.3), ("And I blamed the dog.", 0.9, 0)],
    "n2": [("It was the yellow one with the flowers.", 1.0, 0.25), ("Mum had it before I was even born.", 0.95, 0)],
    "n3": [("I only wanted to look at it.", 1.0, 0.3), ("Then it was on the floor.", 0.95, 0.25), ("In five pieces.", 0.85, 0)],
    "f1": [("Biscuit did it!", 1.05, 0)],
    "n4": [("Biscuit didn't say anything.", 0.95, 0.3), ("He never does.", 0.9, 0)],
    "n5": [("That day, Biscuit got no treats.", 1.0, 0.25), ("Not one.", 0.88, 0.3), ("Because of me.", 0.85, 0)],
    "n6": [("My tummy felt heavy.", 0.92, 0.25), ("All day.", 0.9, 0.2), ("At lunch.", 1.0, 0.15), ("At dinner.", 1.0, 0.2), ("Even in the bath.", 0.92, 0)],
    "n7": [("At bedtime,", 1.0, 0.2), ("I couldn't hold it any more.", 0.92, 0)],
    "f2": [("Mum...", 0.9, 0.4), ("it wasn't Biscuit.", 0.92, 0.3), ("It was me.", 0.85, 0.35), ("I'm sorry.", 0.85, 0)],
    "l2": [("I know, sweetheart.", 0.92, 0)],
    "f3": [("You knew?", 0.95, 0)],
    "l3": [("Biscuit can't reach the shelf, love.", 0.95, 0.35), ("Thank you for telling me.", 0.92, 0)],
    "n8": [("Then my tummy felt light again.", 0.95, 0.25), ("Like a balloon.", 0.9, 0)],
    "n9": [("Biscuit got three treats.", 1.0, 0.25), ("One from Mum.", 1.0, 0.2), ("Two from me.", 0.95, 0)],
    "n10": [("A lie is heavy.", 0.88, 0.35), ("You carry it around all day.", 0.92, 0.35), ("The truth is much lighter.", 0.88, 0)],
}

SIT = {"lh": 80, "lk": -80, "rh": 70, "rk": -70}

# ---------- places and props ----------

def kitchen(d, t=0.0):
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=C["wall"])
    for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=C["wall2"])
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    d.rectangle([Q(0, 1340), Q(W, 1360)], fill=C["frame"], outline=INK, width=int(4 * S))
    d.rounded_rectangle([Q(640, 300), Q(960, 620)], radius=int(10 * S), fill=C["sky"], outline=INK, width=int(7 * S))
    d.ellipse([Q(840, 330), Q(920, 410)], fill=(255, 222, 120))
    ln(d, (800, 300), (800, 620), w=6); ln(d, (640, 460), (960, 460), w=6)

def shelf(d, x0=120, x1=520, y=980, mug_on=True):
    """The high shelf with Mum's things: a plant, two plates and (until it falls) the yellow mug."""
    d.rectangle([Q(x0, y), Q(x1, y + 24)], fill=SHELF, outline=INK, width=int(5 * S))
    for bx in (x0 + 40, x1 - 40): ln(d, (bx, y + 24), (bx, y + 70), w=8, fill=SHELF)
    d.polygon([Q(x0 + 30, y), Q(x0 + 90, y), Q(x0 + 80, y - 60), Q(x0 + 40, y - 60)], fill=C["red"], outline=INK)
    for k in (-1, 0, 1): ln(d, (x0 + 60, y - 60), (x0 + 60 + 36 * k, y - 130), w=8, fill=LEAF)
    for px in (x0 + 140, x0 + 170):
        d.ellipse([Q(px - 50, y - 110), Q(px + 50, y - 2)], fill=C["white"], outline=INK, width=int(5 * S))
    if mug_on: yellow_mug(d, x1 - 110, y, s=0.9)

def yellow_mug(d, x, y, s=1.0, glued=False, steam=None, tilt=0.0):
    """Mum's favourite: old, yellow, little flowers. (x, y) = bottom centre. glued = the cracks after Mum fixed it."""
    w, h = 62 * s, 96 * s
    pts = [(-w, -h), (w, -h), (w, 0), (-w, 0)]
    ca, sa = math.cos(tilt), math.sin(tilt)
    rot = lambda px, py: (x + px * ca - py * sa, y + px * sa + py * ca)
    hx0, hy0 = rot(w - 6 * s, -h * 0.72); hx1, hy1 = rot(w + 28 * s, -h * 0.5); hx2, hy2 = rot(w - 6 * s, -h * 0.2)
    ln(d, (hx0, hy0), (hx1, hy1), w=10 * s); ln(d, (hx1, hy1), (hx2, hy2), w=10 * s)
    d.polygon([Q(*rot(*p)) for p in pts], fill=MUG, outline=INK)
    d.line([Q(*rot(*p)) for p in pts + [pts[0]]], fill=INK, width=int(max(3, 5 * s) * S))
    for fx, fy in ((-30, -60), (12, -38), (34, -72), (-18, -24)):
        cx, cy = rot(fx * s, fy * s)
        for k in range(5):
            a = k * 2 * math.pi / 5
            px, py = cx + 9 * s * math.cos(a), cy + 9 * s * math.sin(a)
            d.ellipse([Q(px - 6 * s, py - 6 * s), Q(px + 6 * s, py + 6 * s)], fill=PETAL)
        d.ellipse([Q(cx - 4 * s, cy - 4 * s), Q(cx + 4 * s, cy + 4 * s)], fill=C["white"])
    if glued:
        for a, b in (((-w, -h * 0.55), (-10 * s, -h * 0.4)), ((-10 * s, -h * 0.4), (14 * s, -h)), ((-10 * s, -h * 0.4), (w, -h * 0.25)), ((-20 * s, 0), (-10 * s, -h * 0.4))):
            ln(d, rot(*a), rot(*b), w=4 * s, fill=GLUE)
    if steam is not None:
        for k in (-1, 1):
            pts2 = [(x + k * 20 * s + 9 * s * math.sin(steam * 3 + j + k), y - h - 14 * s - j * 18 * s) for j in range(5)]
            for a, b in zip(pts2, pts2[1:]): ln(d, a, b, w=5 * s, fill=(170, 170, 180))

def pieces(d, x, y, s=1.0):
    """Five yellow pieces on the floor."""
    for i, (dx, dy, r) in enumerate(((-120, 10, 40), (-40, -10, 54), (50, 20, 36), (130, -4, 30), (10, 40, 26))):
        px, py = x + dx * s, y + dy * s
        pts = [(px + r * s * math.cos(a + i), py + 0.55 * r * s * math.sin(a + i)) for a in (0, 1.9, 3.3, 4.8)]
        d.polygon([Q(*p) for p in pts], fill=MUG, outline=INK)
        d.ellipse([Q(px - 7 * s, py - 7 * s), Q(px + 7 * s, py + 7 * s)], fill=PETAL)

def chair(d, x, y=1330):
    d.rectangle([Q(x - 80, y), Q(x + 80, y + 22)], fill=C["wood"], outline=INK, width=int(5 * S))
    ln(d, (x - 60, y + 22), (x - 60, y + 130), w=8); ln(d, (x + 60, y + 22), (x + 60, y + 130), w=8)
    ln(d, (x - 70, y), (x - 70, y - 180), w=9, fill=C["wood"])

def innocent_dog(d, x, y, flip=1):
    """Biscuit with big round eyes: the most innocent dog in the world."""
    dog(d, x, y, flip=flip)
    hx, hy = x + 74 * flip, y - 86
    for dx in (-12, 8):
        d.ellipse([Q(hx + dx - 11, hy - 19), Q(hx + dx + 11, hy + 3)], fill=C["white"], outline=INK, width=int(3 * S))
        d.ellipse([Q(hx + dx - 5, hy - 13), Q(hx + dx + 5, hy - 3)], fill=INK)

def treat(d, x, y, s=1.0):
    """A dog biscuit (bone shape)."""
    for dx in (-26, 26):
        for dy in (-9, 9): d.ellipse([Q(x + dx * s - 12 * s, y + dy * s - 12 * s), Q(x + dx * s + 12 * s, y + dy * s + 12 * s)], fill=TREAT, outline=INK, width=int(3 * S))
    d.rectangle([Q(x - 26 * s, y - 10 * s), Q(x + 26 * s, y + 10 * s)], fill=TREAT)
    ln(d, (x - 24 * s, y - 10 * s), (x + 24 * s, y - 10 * s), w=3); ln(d, (x - 24 * s, y + 10 * s), (x + 24 * s, y + 10 * s), w=3)

def treat_jar(d, x, y):
    d.rounded_rectangle([Q(x - 80, y - 170), Q(x + 80, y)], radius=int(18 * S), fill=JAR, outline=INK, width=int(6 * S))
    d.rounded_rectangle([Q(x - 86, y - 196), Q(x + 86, y - 164)], radius=int(8 * S), fill=C["red"], outline=INK, width=int(5 * S))
    for i in range(4): treat(d, x - 36 + (i % 2) * 66, y - 40 - (i // 2) * 50, s=0.8)
    d.rectangle([Q(x - 60, y - 140), Q(x + 60, y - 100)], fill=C["white"], outline=INK, width=int(3 * S))
    d.text(Q(x, y - 120), "TREATS", font=font("ExtraBold", 28), fill=INK, anchor="mm")

def heavy_cloud(d, x, y, t, light=0.0):
    """The heavy feeling: a grey cloud over Finn's head, low and slow."""
    for i, (dx, dy, r) in enumerate(((-60, 0, 46), (0, -24, 60), (62, 0, 46), (-20, 20, 40), (30, 22, 40))):
        bob = 6 * math.sin(t * 2 + i)
        d.ellipse([Q(x + dx - r, y + dy - r + bob), Q(x + dx + r, y + dy + r + bob)], fill=CLOUD, outline=INK, width=int(4 * S))

def bedroom(d, lamp=True):
    """Finn's room at night: dark window with stars, the bed with the blue duvet, the bedside lamp."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=NIGHT_WALL)
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor2"])
    d.rounded_rectangle([Q(620, 300), Q(900, 580)], radius=int(10 * S), fill=NIGHT, outline=INK, width=int(7 * S))
    for sx, sy in ((660, 340), (720, 420), (840, 360), (800, 520), (680, 500)):
        d.ellipse([Q(sx - 5, sy - 5), Q(sx + 5, sy + 5)], fill=(250, 240, 200))
    ln(d, (760, 300), (760, 580), w=6); ln(d, (620, 440), (900, 440), w=6)
    if lamp:
        d.polygon([Q(900, 1000), Q(1000, 1000), Q(980, 920), Q(920, 920)], fill=(250, 220, 120), outline=INK)
        ln(d, (950, 1000), (950, 1140), w=8)
        d.rectangle([Q(880, 1140), Q(1020, 1350)], fill=C["wood"], outline=INK, width=int(6 * S))
    d.rounded_rectangle([Q(60, 1080), Q(160, 1420)], radius=int(16 * S), fill=C["wood"], outline=INK, width=int(6 * S))   # headboard
    d.rounded_rectangle([Q(120, 1250), Q(860, 1420)], radius=int(24 * S), fill=C["white"], outline=INK, width=int(6 * S))

def in_bed(d, mood="worried", cloud=None, t=0.0):
    """Finn sitting up in bed under the blue duvet. Returns his head."""
    hx, hy = 260, 1130
    d.rounded_rectangle([Q(200, 1160), Q(320, 1280)], radius=int(24 * S), fill=C["finn"], outline=INK, width=int(5 * S))
    d.ellipse([Q(hx - 46, hy - 46), Q(hx + 46, hy + 46)], fill=SKIN, outline=INK, width=int(7 * S))
    for kk in (-14, 0, 14): ln(d, (hx + kk, hy - 44), (hx + kk * 1.4 + 6, hy - 64), w=6)
    face(d, (hx, hy), 46, mood)
    d.rounded_rectangle([Q(150, 1240), Q(860, 1330)], radius=int(24 * S), fill=DUVET, outline=INK, width=int(6 * S))
    if cloud is not None: heavy_cloud(d, hx, hy - 170, t)
    return (hx, hy)

# ---------- scenes ----------

def broken(d, t):
    """The event: the five yellow pieces on the floor, Finn on the chair under the shelf, frozen; Biscuit looks up."""
    kitchen(d, t)
    shelf(d, mug_on=False)
    chair(d, 420)
    person(d, (420, 1210), "finn", mood="surprised", scale=0.62, pose={"ls": 60, "le": 30, "rs": -60, "re": -30})
    pieces(d, 560, 1520)
    dog(d, 860, 1500, flip=-1)

def favourite(d, t):
    """Mum with her favourite mug, tea steaming, a long time ago and every morning since."""
    kitchen(d, t)
    shelf(d, mug_on=False)
    l = person(d, (480, 1400), "lena", mood="happy", pose={"ls": 80, "le": 50})
    x, y = l["l"]
    yellow_mug(d, x + 40, y + 50, s=1.1, steam=t)

def reach(d, t):
    """Finn on tiptoes on the chair, fingers on the mug; then it tips, falls and breaks."""
    kitchen(d, t)
    fall = max(0.0, (t - FALL_AT) / 0.5)
    shelf(d, mug_on=fall <= 0)
    chair(d, 420)
    person(d, (420, 1210 - (8 if fall <= 0 else 0)), "finn", mood="surprised" if fall > 0 else "happy", scale=0.62,
           pose={"ls": 150, "le": 10, "rs": -40} if fall <= 0 else {"ls": 60, "le": 30, "rs": -60, "re": -30})
    if 0 < fall < 1:
        y = 980 + (1520 - 980) * fall * fall
        yellow_mug(d, 410 + 150 * fall, y, s=0.9, tilt=fall * 3)
    elif fall >= 1:
        pieces(d, 560, 1520)
        if fall < 1.6:
            for k in range(6):
                a = k * math.pi / 5 + 0.3
                r0, r1 = 70 + 80 * (fall - 1), 110 + 80 * (fall - 1)
                ln(d, (560 + r0 * math.cos(a), 1480 - r0 * 0.6 * math.sin(a)), (560 + r1 * math.cos(a), 1480 - r1 * 0.6 * math.sin(a)), w=6)

def blame(d, t):
    """Mum in the door; Finn points at Biscuit."""
    kitchen(d, t)
    shelf(d, mug_on=False)
    d.rounded_rectangle([Q(40, 700), Q(240, 1350)], radius=int(10 * S), fill=C["door"], outline=INK, width=int(7 * S))
    person(d, (150, 1400), "lena", mood="surprised", pose={"ls": 30})
    person(d, (520, 1430), "finn", mood="worried", scale=0.62, flip=1, pose={"ls": 90, "le": 0, "rs": -20})
    pieces(d, 440, 1540, s=0.8)
    innocent_dog(d, 830, 1520, flip=-1)

def dog_close(d, t):
    """Biscuit, close: big innocent eyes. Not a word."""
    kitchen(d, t)
    innocent_dog(d, 500, 1420, flip=1)
    k = int(t * 2.5) % 4
    d.text(Q(640, 1160), "." * k, font=font("ExtraBold", 90), fill=INK, anchor="mm")

def oh_biscuit(d, t):
    """Mum crouching over the pieces, sad; she looks at the dog, then (just for a moment) at Finn."""
    kitchen(d, t)
    shelf(d, mug_on=False)
    l = person(d, (440, 1400), "lena", mood="tired", flip=1 if t < 0.8 else -1, pose={"lh": 60, "lk": -150, "rh": 50, "rk": -140, "ls": 60, "le": 30})
    pieces(d, 600, 1520, s=0.8)
    person(d, (180, 1430), "finn", mood="worried", scale=0.62, pose={"ls": 10})
    dog(d, 860, 1500, flip=-1)

def no_treats(d, t):
    """The treat jar on the counter, lid on; Biscuit sitting under it, looking up. Finn in the doorway, looking away."""
    kitchen(d, t)
    d.rectangle([Q(640, 1180), Q(1040, 1350)], fill=C["white"], outline=INK, width=int(6 * S))
    treat_jar(d, 840, 1180)
    dog(d, 470, 1480, flip=1)
    d.text(Q(560, 1270), "?", font=font("ExtraBold", 80), fill=INK, anchor="mm")
    person(d, (180, 1420), "finn", mood="worried", scale=0.62, flip=-1, pose={"ls": 10})

def heavy(d, t):
    """All day with the grey cloud: lunch, dinner, the bath. Biscuit watches him every time."""
    part = 0 if t < HEAVY_AT[0] else (1 if t < HEAVY_AT[1] else 2)
    if part < 2:
        kitchen(d, t)
        if part == 1:  # evening
            d.rounded_rectangle([Q(640, 300), Q(960, 620)], radius=int(10 * S), fill=(90, 100, 150), outline=INK, width=int(7 * S))
            ln(d, (800, 300), (800, 620), w=6); ln(d, (640, 460), (960, 460), w=6)
        d.rectangle([Q(200, 1180), Q(900, 1215)], fill=C["wood"], outline=INK, width=int(6 * S))
        ln(d, (240, 1215), (240, 1350), w=9); ln(d, (860, 1215), (860, 1350), w=9)
        d.rectangle([Q(450, 1222), Q(590, 1242)], fill=C["wood"], outline=INK, width=int(5 * S))  # a high chair for Finn
        ln(d, (465, 1242), (465, 1350), w=8); ln(d, (575, 1242), (575, 1350), w=8)
        f = person(d, (520, 1220), "finn", mood="tired", scale=0.62, pose={**SIT, "ls": 40, "le": 30})
        d.ellipse([Q(440, 1160), Q(620, 1190)], fill=C["white"], outline=INK, width=int(4 * S))
        if part == 0: d.rectangle([Q(480, 1140), Q(580, 1166)], fill=(236, 196, 140), outline=INK, width=int(3 * S))  # a sandwich, not eaten
        else:
            for k in range(5): d.ellipse([Q(470 + k * 26, 1150), Q(490 + k * 26, 1170)], fill=(86, 150, 110), outline=INK, width=int(2 * S))  # peas
        heavy_cloud(d, f["head"][0], f["head"][1] - 160, t)
        dog(d, 860, 1500, flip=-1)
        d.text(Q(300, 420), ("LUNCH", "DINNER")[part], font=font("ExtraBold", 72), fill=C["white"], anchor="mm", stroke_width=int(6 * S), stroke_fill=INK)
    else:
        d.rectangle([Q(0, 0), Q(W, 1350)], fill=(214, 232, 236))
        for x in range(0, W, 80):
            for y in range(0, 1350, 80): d.rectangle([Q(x, y), Q(x + 76, y + 76)], outline=(190, 210, 216), width=int(3 * S))
        d.rectangle([Q(0, 1350), Q(W, H)], fill=(180, 196, 204))
        d.rounded_rectangle([Q(140, 1120), Q(940, 1400)], radius=int(60 * S), fill=BATH, outline=INK, width=int(7 * S))
        hx, hy = 480, 1080
        d.ellipse([Q(hx - 46, hy - 46), Q(hx + 46, hy + 46)], fill=SKIN, outline=INK, width=int(7 * S))
        for kk in (-14, 0, 14): ln(d, (hx + kk, hy - 44), (hx + kk * 1.4 + 6, hy - 64), w=6)
        face(d, (hx, hy), 46, "tired")
        d.rectangle([Q(170, 1130), Q(910, 1170)], fill=WATER)
        for i in range(7):
            bx = 220 + i * 100; by = 1130 - 10 * math.sin(t * 3 + i)
            d.ellipse([Q(bx - 30, by - 26), Q(bx + 30, by + 14)], fill=C["white"], outline=(200, 210, 220), width=int(3 * S))
        heavy_cloud(d, hx, hy - 170, t)
        dog(d, 860, 1500, flip=-1)
        d.text(Q(300, 420), "BATH", font=font("ExtraBold", 72), fill=C["white"], anchor="mm", stroke_width=int(6 * S), stroke_fill=INK)

def bedtime(stage):
    """Bedtime: Finn sitting up in bed, Mum on the edge. stage: cloud | sorry | know | knew | shelf | light"""
    def draw(d, t):
        bedroom(d)
        mood = {"cloud": "worried", "sorry": "worried", "know": "worried", "knew": "surprised", "shelf": "happy", "light": "happy"}[stage]
        in_bed(d, mood, cloud=t if stage in ("cloud", "sorry") else None, t=t)
        if stage != "cloud":
            person(d, (620, 1260), "lena", mood="happy" if stage != "sorry" else "neutral", flip=-1, pose={**SIT, "ls": 50 if stage in ("know", "shelf") else 20, "le": 40})
        if stage == "light":
            bob = 14 * math.sin(t * 2.4)
            ln(d, (330, 1060 + bob), (380, 820 + bob), w=4)
            d.ellipse([Q(330, 680 + bob), Q(430, 820 + bob)], fill=BALLOON, outline=INK, width=int(5 * S))
        if stage == "shelf":
            # what Mum means: the shelf is up high, Biscuit is down low (a little thought bubble)
            for r, (cx, cy) in ((14, (560, 1010)), (22, (600, 950))): d.ellipse([Q(cx - r, cy - r), Q(cx + r, cy + r)], fill=C["white"], outline=INK, width=int(4 * S))
            d.rounded_rectangle([Q(440, 560), Q(900, 900)], radius=int(40 * S), fill=C["white"], outline=INK, width=int(5 * S))
            d.rectangle([Q(520, 640), Q(820, 660)], fill=SHELF, outline=INK, width=int(4 * S))
            yellow_mug(d, 760, 640, s=0.5)
            dog(d, 640, 860, flip=1)
    return draw

def three_treats(d, t):
    """Morning: Biscuit gets three treats, one from Mum and two from Finn."""
    kitchen(d, t)
    person(d, (200, 1400), "lena", mood="happy", pose={"ls": 60, "le": 20})
    person(d, (420, 1430), "finn", mood="happy", scale=0.62, pose={"ls": 60, "le": 20, "rs": -40})
    dog(d, 860, 1480, flip=-1)
    for i in range(3):
        if t > 0.6 + i * 0.7:
            treat(d, 560 + i * 90, 1470, s=1.1)
            d.text(Q(560 + i * 90, 1390), str(i + 1), font=font("ExtraBold", 64), fill=C["white"], anchor="mm", stroke_width=int(5 * S), stroke_fill=INK)

def ending(d, t):
    """Last shot: Mum's yellow mug, glued back together, tea steaming; Finn next to her; Biscuit asleep with a treat."""
    kitchen(d, t)
    chair(d, 300, 1250)
    person(d, (300, 1248), "lena", mood="happy", pose={**SIT, "ls": 80, "le": 50})
    d.rectangle([Q(200, 1180), Q(960, 1215)], fill=C["wood"], outline=INK, width=int(6 * S))
    ln(d, (240, 1215), (240, 1350), w=9); ln(d, (920, 1215), (920, 1350), w=9)
    yellow_mug(d, 520, 1180, s=1.1, glued=True, steam=t)
    person(d, (760, 1430), "finn", mood="happy", scale=0.62, flip=-1, pose={"ls": 20})
    dog(d, 560, 1490, flip=1, sleep=True)
    treat(d, 690, 1478, s=0.9)

FALL_AT = 1.6          # local time in the n3 shot when the mug tips (as "I only wanted to look at it." ends)
HEAVY_AT = (3.65, 4.6) # local times in the n6 shot when lunch turns to dinner and dinner to the bath

SHOTS = [
    ([], 2.0, title_card(10, "The Mug"), None),
    (["n1"], 0.3, broken, lambda t: (540, 1150, 1.15)),
    (["n2"], 0.3, favourite, lambda t: (540, 1150, 1.3)),
    (["n3"], 0.4, reach, lambda t: (500, 1150, 1.15)),
    (["f1"], 0.4, blame, lambda t: (480, 1150, 1.1)),
    (["n4"], 0.4, dog_close, lambda t: (560, 1300, 1.4)),
    (["l1"], 0.6, oh_biscuit, lambda t: (480, 1250, 1.25)),
    (["n5"], 0.3, no_treats, lambda t: (560, 1250, 1.15)),
    (["n6"], 0.4, heavy, lambda t: (540, 1150, 1.1)),
    (["n7"], 0.3, bedtime("cloud"), lambda t: (420, 1100, 1.3)),
    (["f2"], 0.5, bedtime("sorry"), lambda t: (420, 1100, 1.4)),
    (["l2"], 0.3, bedtime("know"), lambda t: (440, 1100, 1.35)),
    (["f3"], 0.4, bedtime("knew"), lambda t: (360, 1100, 1.6)),
    (["l3"], 0.4, bedtime("shelf"), lambda t: (560, 1000, 1.1)),
    (["n8"], 0.4, bedtime("light"), lambda t: (440, 1050, 1.25)),
    (["n9"], 0.4, three_treats, lambda t: (560, 1250, 1.15)),
    (["n10"], 1.6, ending, lambda t: (540, 1200, 1.15 + 0.015 * t)),
]

def smash():
    """The mug breaking: a short burst of bright noise that dies away fast (no tone)."""
    out = f"{DIR}/smash.mp3"
    if not os.path.exists(out):
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "anoisesrc=color=white:amplitude=0.5:sample_rate=24000:seed=3", "-t", "0.45",
                        "-af", "highpass=f=2500,afade=t=in:d=0.003,afade=t=out:st=0.02:d=0.4", "-b:a", "160k", out], check=True)
    return out

def cues(st):
    # No laugh track, no music: the mug breaking, the kitchen door when Mum comes in, the old dog snoring at the end.
    return [(smash(), st[3] + FALL_AT + 0.5, 0.45), (sfx("doors"), st[4] + 0.05, 0.25), (sfx("snore"), st[16] + 1.0, 0.25)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s2e10.mp4", natural=NATURAL)
