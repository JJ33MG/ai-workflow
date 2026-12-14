"""The Sticks S2E2 'I got lost in the supermarket. They said my name.' (made 14 Dec; picked by Jarne 14 Dec, LEARNINGS.md
The Sticks).
Special moment: Saturday shopping. Mum says "hold the trolley"; Finn holds it, then sees the dinosaur cereal. When he
looks up he follows the green jumper (Mum has a green jumper). It is a stranger: "Um. You're not my mum." The shelves
are very tall and every aisle looks the same. Then he remembers Mum's rule: if you get lost, stand still and tell
someone who works there. He tells the lady at the till: "I'm Finn. I'm lost. But I'm standing still." She picks up the
microphone, and his name is in the whole shop: "Would Finn's mum please come to till three? Finn is waiting for you."
Mum comes running, still holding the bananas she hadn't paid for, and hugs him (the bananas get squashed a bit, and
Finn a bit). Last shot without words: walking out, the dinosaur cereal is in the trolley.
Meaning (Finn): getting lost is the worst feeling in the world, but being found is the best one.
Season 2 rules (14 Dec): the moment belongs to the child; first spoken line is the event itself. Opening A/B test: this
episode KEEPS the 2 s title card (episodes 2 and 4 keep it, 1, 3 and 5 start on the scene).
No laugh track, no music (Jarne, 1 Dec)."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *
from sticks_kit import VOICES

DIR = "/tmp/claude-0/sticks/s2e2"
# The lady at the till: her own voice (a British woman, like Mum's but another), only in this episode.
VOICES["TILL"] = ("bf_lily", 1.0, 1.0)
C["till"] = (214, 70, 60)       # the shop's red uniform
C["lady"] = C["lena"]           # the stranger in the same green jumper as Mum
TILE, TILE2, SHELF = (232, 234, 236), (214, 218, 222), (196, 200, 206)
BANANA, DINO = (250, 214, 70), (96, 176, 96)

LINES = [
    ("n1", "N", "I got lost in the supermarket. Right next to the cereal."),
    ("n2", "N", "Mum said: hold the trolley. I held the trolley. Then I saw the dinosaur cereal."),
    ("n3", "N", "When I looked up, I followed the green jumper. Mum has a green jumper."),
    ("f1", "FINN", "Um. You're not my mum."),
    ("n4", "N", "The shelves were so tall. Every aisle looked the same."),
    ("n5", "N", "But Mum has a rule. If you get lost, stand still, and tell someone who works there."),
    ("f2", "FINN", "Um, excuse me. I'm Finn. I'm lost. But I'm standing still."),
    ("n6", "N", "The lady picked up a microphone. And then my name was in the whole shop."),
    ("c1", "TILL", "Would Finn's mum please come to till three? Finn is waiting for you."),
    ("n7", "N", "Then Mum came running. Still holding the bananas."),
    ("l1", "LENA", "Finn! Oh, Finn."),
    ("n8", "N", "She squashed the bananas a bit. And me a bit."),
    ("n9", "N", "Getting lost is the worst feeling in the world. But being found is the best one."),
]
NATURAL = {
    "n1": [("I got lost in the supermarket.", 0.95, 0.3), ("Right next to the cereal.", 1.0, 0)],
    "n2": [("Mum said: hold the trolley.", 1.0, 0.2), ("I held the trolley.", 0.95, 0.3), ("Then I saw the dinosaur cereal.", 1.08, 0)],
    "n3": [("When I looked up, I followed the green jumper.", 1.0, 0.25), ("Mum has a green jumper.", 0.95, 0)],
    "f1": [("Um.", 0.85, 0.35), ("You're not my mum.", 0.9, 0)],
    "n4": [("The shelves were so tall.", 0.9, 0.25), ("Every aisle looked the same.", 0.95, 0)],
    "n5": [("But Mum has a rule.", 0.95, 0.25), ("If you get lost, stand still,", 0.95, 0.15), ("and tell someone who works there.", 1.0, 0)],
    "f2": [("Um, excuse me.", 0.95, 0.2), ("I'm Finn.", 0.95, 0.15), ("I'm lost.", 0.9, 0.2), ("But I'm standing still.", 1.0, 0)],
    "n6": [("The lady picked up a microphone.", 1.0, 0.25), ("And then my name was in the whole shop.", 0.95, 0)],
    "n7": [("Then Mum came running.", 1.05, 0.2), ("Still holding the bananas.", 0.95, 0)],
    "n8": [("She squashed the bananas a bit.", 1.0, 0.25), ("And me a bit.", 0.9, 0)],
    "n9": [("Getting lost is the worst feeling in the world.", 0.92, 0.4), ("But being found is the best one.", 0.88, 0)],
}

# ---------- the shop ----------
BOX_COLS = [(214, 70, 60), (248, 200, 50), (86, 150, 110), (140, 96, 190), (80, 150, 220), (240, 128, 40), (236, 120, 150)]

def shelves(d, x0, x1, y0=260, y1=1350, rows=5, seed=0):
    """One tall shelf unit full of boxes."""
    d.rectangle([Q(x0, y0), Q(x1, y1)], fill=SHELF, outline=INK, width=int(6 * S))
    h = (y1 - y0) / rows
    for r in range(rows):
        top = y0 + r * h
        ln(d, (x0, top + h), (x1, top + h), w=8, fill=INK)
        x, i = x0 + 12, 0
        while True:
            bw = 50 + ((r * 7 + i * 13 + seed * 5) % 4) * 14
            if x + bw > x1 - 10: break
            bh = h * (0.55 + ((r + i + seed) % 3) * 0.12)
            d.rectangle([Q(x, top + h - bh), Q(x + bw - 8, top + h - 4)], fill=BOX_COLS[(r * 3 + i + seed) % 7], outline=INK, width=int(3 * S))
            x += bw; i += 1

def shop(d, sign="CEREAL"):
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=(244, 244, 240))
    d.rectangle([Q(0, 0), Q(W, 90)], fill=(220, 222, 226))
    for x in (160, 540, 920): d.rounded_rectangle([Q(x - 110, 40), Q(x + 110, 70)], radius=int(10 * S), fill=(255, 252, 230), outline=INK, width=int(3 * S))
    shelves(d, 30, 1050, seed=len(sign))
    d.rectangle([Q(0, 1350), Q(W, H)], fill=TILE)
    for x in range(0, W, 120):
        for y in range(1350, H, 120):
            if (x // 120 + y // 120) % 2: d.rectangle([Q(x, y), Q(x + 120, y + 120)], fill=TILE2)
    if sign:
        ln(d, (540, 90), (540, 140), w=4)
        d.rounded_rectangle([Q(380, 140), Q(700, 220)], radius=int(10 * S), fill=(40, 110, 170), outline=INK, width=int(5 * S))
        d.text(Q(540, 180), sign, font=font("ExtraBold", 44), fill=C["white"], anchor="mm")

def trolley(d, x, y, flip=1, items=(), squashed=False):
    """A shop trolley: a wire basket on wheels; its handle at (x, y) side `flip`."""
    bx0, bx1 = (x + 20, x + 320) if flip > 0 else (x - 320, x - 20)
    d.polygon([Q(bx0, y - 30), Q(bx1, y - 30), Q(bx1 - 30 * flip, y + 150), Q(bx0 + 20 * flip, y + 150)], fill=(220, 226, 232), outline=INK)
    for k in range(1, 6):
        xx = bx0 + (bx1 - bx0) * k / 6
        ln(d, (xx, y - 30), (xx - 10 * flip, y + 150), w=3, fill=(150, 156, 166))
    for k in range(1, 3): ln(d, (bx0, y - 30 + 60 * k), (bx1, y - 30 + 60 * k), w=3, fill=(150, 156, 166))
    ln(d, (x, y), (bx0 if flip > 0 else bx1, y - 30), w=7)
    ln(d, (bx0 + 10 * flip, y + 150), (bx0 + 10 * flip, y + 230), w=6); ln(d, (bx1 - 30 * flip, y + 150), (bx1 - 30 * flip, y + 230), w=6)
    for wx in (bx0 + 10 * flip, bx1 - 30 * flip): d.ellipse([Q(wx - 18, y + 222), Q(wx + 18, y + 258)], fill=INK)
    for j, it in enumerate(items):
        ix = bx0 + (60 + j * 90) * (1 if flip > 0 else -1) + (0 if flip > 0 else -60)
        if it == "dino": dino_box(d, ix + 40, y - 70, s=0.7)
        if it == "bananas": bananas(d, ix + 40, y - 50, squashed=squashed)

def dino_box(d, x, y, s=1.0, glow=False):
    if glow:
        for k in range(8):
            a = k * math.pi / 4
            ln(d, (x + 110 * s * math.cos(a), y + 140 * s * math.sin(a)), (x + 150 * s * math.cos(a), y + 180 * s * math.sin(a)), w=6, fill=(250, 210, 60))
    d.rectangle([Q(x - 70 * s, y - 100 * s), Q(x + 70 * s, y + 100 * s)], fill=DINO, outline=INK, width=int(5 * S))
    d.text(Q(x, y - 62 * s), "DINO", font=font("ExtraBold", 40 * s), fill=C["white"], anchor="mm", stroke_width=int(2 * S), stroke_fill=INK)
    # a small dinosaur: body, long neck, tail
    d.ellipse([Q(x - 40 * s, y + 10 * s), Q(x + 30 * s, y + 60 * s)], fill=(250, 214, 70), outline=INK, width=int(3 * S))
    ln(d, (x + 20 * s, y + 20 * s), (x + 40 * s, y - 20 * s), w=12 * s, fill=(250, 214, 70))
    d.ellipse([Q(x + 28 * s, y - 36 * s), Q(x + 58 * s, y - 14 * s)], fill=(250, 214, 70), outline=INK, width=int(3 * S))
    ln(d, (x - 36 * s, y + 36 * s), (x - 64 * s, y + 52 * s), w=10 * s, fill=(250, 214, 70))

def bananas(d, x, y, squashed=False, s=1.0):
    for k in range(3):
        o = (k - 1) * 18 * s
        if squashed: d.arc([Q(x - 50 * s, y - 10 * s + o), Q(x + 50 * s, y + 30 * s + o)], 200, 340, fill=BANANA, width=int(14 * s * S))
        else: d.arc([Q(x - 40 * s + o, y - 60 * s), Q(x + 40 * s + o, y + 40 * s)], 100, 200, fill=BANANA, width=int(14 * s * S))
    d.ellipse([Q(x - 8 * s, y - 64 * s), Q(x + 8 * s, y - 48 * s)], fill=(120, 90, 50))

def lady(d, hip, mood="neutral", flip=1):
    """A stranger in the same green jumper as Mum: a short grey bob, glasses."""
    info = person(d, hip, "lady", mood=mood, flip=flip)
    hx, hy = info["head"]; r = 44
    d.chord([Q(hx - r - 6, hy - r - 6), Q(hx + r + 6, hy + r * 0.5)], 180, 360, fill=(170, 170, 176), outline=INK, width=int(4 * S))
    for side in (-1, 1): d.rectangle([Q(hx + side * (r + 2) - 8, hy - 10), Q(hx + side * (r + 2) + 8, hy + 20)], fill=(170, 170, 176), outline=INK)
    ex = hx + 6 * flip
    for dx in (-15, 15): d.ellipse([Q(ex + dx - 12, hy - 21), Q(ex + dx + 12, hy + 3)], outline=INK, width=int(3 * S))
    return info

def cashier(d, x, mood="happy", mic=False):
    """The lady at the till behind the counter, red uniform, her name badge."""
    info = person(d, (x, 1250), "till", mood=mood, flip=-1, pose={"ls": 150, "le": 20} if mic else {"ls": 40, "le": 60})
    hx, hy = info["head"]
    d.chord([Q(hx - 50, hy - 52), Q(hx + 50, hy + 30)], 180, 360, fill=(120, 80, 50), outline=INK, width=int(4 * S))
    ln(d, (hx + 40, hy - 10), (hx + 52, hy + 60), w=14, fill=(120, 80, 50))  # ponytail
    nx, ny = info["neck"]
    d.rectangle([Q(nx - 22, ny + 30), Q(nx + 4, ny + 46)], fill=C["white"], outline=INK, width=int(2 * S))
    if mic:
        mx, my = info["l"]
        d.rounded_rectangle([Q(mx - 12, my - 30), Q(mx + 12, my + 20)], radius=int(10 * S), fill=(60, 60, 70), outline=INK, width=int(3 * S))
        ln(d, (mx, my + 20), (mx + 30, my + 120), w=3)
    return info

def till_bg(d):
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=(244, 244, 240))
    d.rectangle([Q(0, 0), Q(W, 90)], fill=(220, 222, 226))
    d.rectangle([Q(0, 1350), Q(W, H)], fill=TILE)
    d.rounded_rectangle([Q(560, 330), Q(860, 470)], radius=int(10 * S), fill=C["till"], outline=INK, width=int(6 * S))
    d.text(Q(710, 400), "TILL 3", font=font("ExtraBold", 66), fill=C["white"], anchor="mm")
    ln(d, (710, 90), (710, 330), w=4)
    shelves(d, 0, 420, y0=560, y1=1350, rows=4, seed=3)

def counter(d):
    d.rounded_rectangle([Q(560, 1240), Q(1080, 1440)], radius=int(10 * S), fill=(120, 130, 150), outline=INK, width=int(7 * S))
    d.rectangle([Q(560, 1240), Q(1080, 1275)], fill=(70, 74, 84), outline=INK, width=int(5 * S))

def speaker(d, x, y, t, on=True):
    d.polygon([Q(x - 60, y - 40), Q(x, y - 40), Q(x + 60, y - 90), Q(x + 60, y + 90), Q(x, y + 40), Q(x - 60, y + 40)], fill=(90, 94, 104), outline=INK)
    if on:
        for k in range(3):
            ph = (t * 2.5 + k / 3) % 1
            r = 90 + 120 * ph
            d.arc([Q(x - r + 60, y - r), Q(x + r + 60, y + r)], -45, 45, fill=INK, width=int(6 * S))

# ---------- scenes ----------

def alone(d, t):
    """The event: Finn, small, alone in a tall aisle, looking left and right."""
    shop(d, "CEREAL")
    f = person(d, (540, 1450), "finn", mood="worried", scale=0.55, flip=1 if int(t * 1.2) % 2 == 0 else -1)
    for k in (-1, 1): d.text(Q(540 + k * 120, 1150), "?", font=font("ExtraBold", 70), fill=INK, anchor="mm")

def hold_trolley(see=False):
    def draw(d, t):
        shop(d, "CEREAL")
        l = person(d, (300, 1340), "lena", mood="neutral", pose={"ls": 70, "le": 30, "rs": 70, "re": 30})
        trolley(d, l["l"][0] + 10, l["l"][1], items=("bananas",))
        f = person(d, (720, 1420), "finn", mood="surprised" if see else "neutral", scale=0.62, flip=-1, pose={"ls": 70, "le": 30} if not see else {"ls": 120, "le": 10})
        if see:
            dino_box(d, 880, 980, s=1.0, glow=int(t * 3) % 2 == 0)
    return draw

def follow(d, t):
    """Finn, with the dinosaur box, walks after a green jumper. From behind it looks like Mum."""
    shop(d, "BREAD")
    k = ease(t / 3.0)
    lady(d, (720 + 80 * k, 1330), flip=1, mood="neutral")
    trolley(d, 800 + 80 * k, 1170)
    f = person(d, (300 + 160 * k, 1420), "finn", mood="happy", scale=0.62, pose={**walk(t, 6, 14), "ls": 100, "le": 40})
    hx, hy = f["l"]; dino_box(d, hx + 30, hy - 40, s=0.55)

def not_mum(d, t):
    shop(d, "BREAD")
    lady(d, (720, 1330), flip=-1, mood="surprised")
    f = person(d, (420, 1420), "finn", mood="surprised", scale=0.62, pose={"ls": 100, "le": 40})
    hx, hy = f["l"]; dino_box(d, hx + 30, hy - 40, s=0.55)

def tall(d, t):
    """Tall shelves on both sides, Finn very small in the middle, the aisle going on and on."""
    d.rectangle([Q(0, 0), Q(W, H)], fill=(244, 244, 240))
    d.polygon([Q(380, 700), Q(700, 700), Q(W, H), Q(0, H)], fill=TILE)
    shelves(d, 0, 330, y0=0, y1=1500, rows=7, seed=2)
    shelves(d, 750, W, y0=0, y1=1500, rows=7, seed=5)
    for k in range(4):  # the aisle going on and on
        w_ = 160 - k * 30
        d.rectangle([Q(540 - w_ - 20, 500 + k * 40), Q(540 - w_ + 10, 760)], fill=SHELF, outline=INK, width=int(3 * S))
        d.rectangle([Q(540 + w_ - 10, 500 + k * 40), Q(540 + w_ + 20, 760)], fill=SHELF, outline=INK, width=int(3 * S))
    person(d, (540, 1300), "finn", mood="worried", scale=0.5, flip=1 if int(t) % 2 == 0 else -1)

def stand_still(d, t):
    """Finn stands very still, feet together; a thought bubble with Mum and her rule."""
    shop(d, "")
    person(d, (540, 1430), "finn", mood="neutral", scale=0.62, pose={"lh": 2, "rh": -2, "ls": 6, "rs": -6})
    for (x, y, r) in ((600, 1080, 14), (640, 1020, 22)): d.ellipse([Q(x - r, y - r), Q(x + r, y + r)], fill=C["white"], outline=INK, width=int(4 * S))
    d.rounded_rectangle([Q(330, 520), Q(930, 960)], radius=int(60 * S), fill=C["white"], outline=INK, width=int(6 * S))
    x, y, r = 450, 700, 60
    d.ellipse([Q(x - r, y - r), Q(x + r, y + r)], fill=SKIN, outline=INK, width=int(6 * S))
    d.ellipse([Q(x - 6 - 24, y - r - 40), Q(x - 6 + 24, y - r + 6)], fill=INK)
    d.arc([Q(x - r - 3, y - r - 3), Q(x + r + 3, y + r * 0.3)], 185, 355, fill=INK, width=int(12 * S))
    face(d, (x, y), r, "happy")
    d.text(Q(700, 650), "STAND", font=font("ExtraBold", 64), fill=INK, anchor="mm")
    d.text(Q(700, 730), "STILL", font=font("ExtraBold", 64), fill=INK, anchor="mm")
    d.text(Q(630, 860), "+ tell someone", font=font("Bold", 40), fill=INK, anchor="mm")

def at_till(mic=False):
    def draw(d, t):
        till_bg(d)
        cashier(d, 820, mood="happy" if not mic else "neutral", mic=mic)
        counter(d)
        person(d, (440, 1440), "finn", mood="worried" if not mic else "happy", scale=0.62, pose={"ls": 40, "le": 30})
    return draw

def announce(d, t):
    """The speaker in the ceiling; Finn below it, chin up, proud: that's his name."""
    shop(d, "")
    speaker(d, 470, 420, t)
    f = person(d, (540, 1430), "finn", mood="happy", scale=0.62, pose={"ls": 160, "le": 10})
    hx, hy = f["head"]
    for k in range(3):
        a = -1.2 + k * 0.4
        ln(d, (hx + 80 * math.cos(a), hy - 40 + 80 * math.sin(a)), (hx + 105 * math.cos(a), hy - 40 + 105 * math.sin(a)), w=5, fill=(250, 190, 40))

def running(d, t):
    """Mum running down the aisle with the bananas."""
    shop(d, "FRUIT")
    k = ease(t / 2.2)
    l = person(d, (900 - 420 * k, 1340), "lena", mood="worried", flip=-1, pose={**walk(t, 13, 34), "ls": 120, "le": 20})
    hx, hy = l["l"]; bananas(d, hx, hy - 10, s=0.8)
    for j in range(3): ln(d, (980 - 420 * k + j * 40, 1100 + j * 60), (1040 - 420 * k + j * 40, 1100 + j * 60), w=5, fill=(170, 170, 180))

def hug(squash=False):
    def draw(d, t):
        shop(d, "FRUIT")
        f = person(d, (520, 1420), "finn", mood="happy", scale=0.62, pose={"ls": 140, "le": 30, "rs": -140, "re": -30})
        l = person(d, (600, 1340), "lena", mood="happy" if squash else "worried", flip=-1, pose={"ls": 80, "le": 70, "rs": 70, "re": 70, "lh": -30, "lk": 60, "rh": -20, "rk": 50})
        hx, hy = l["l"]; bananas(d, hx - 10, hy, squashed=squash, s=0.9)
    return draw

def walk_out(d, t):
    """No words needed: walking out together, the squashed bananas and the dinosaur cereal in the trolley."""
    shop(d, "EXIT")
    k = ease(t / 4.0)
    l = person(d, (260 + 80 * k, 1340), "lena", mood="happy", pose={**walk(t, 5, 12), "ls": 70, "le": 30})
    trolley(d, l["l"][0] + 10, l["l"][1], items=("dino", "bananas"), squashed=True)
    person(d, (140 + 80 * k, 1420), "finn", mood="happy", scale=0.62, pose={**walk(t, 5, 12), "ls": 70, "le": 20})

SHOTS = [
    ([], 2.0, title_card(2, "Lost in the Supermarket"), None),
    (["n1"], 0.4, alone, lambda t: (540, 1150, 1.3)),
    (["n2"], 0.6, hold_trolley(see=False), lambda t: (520, 1150, 1.15)),
    ([], 0.9, hold_trolley(see=True), lambda t: (760, 1100, 1.35)),
    (["n3"], 0.3, follow, lambda t: (560, 1150, 1.15)),
    (["f1"], 0.6, not_mum, lambda t: (560, 1150, 1.3)),
    (["n4"], 0.6, tall, None),
    (["n5"], 0.4, stand_still, lambda t: (560, 1000, 1.1)),
    (["f2"], 0.4, at_till(), lambda t: (560, 1150, 1.2)),
    (["n6"], 0.3, at_till(mic=True), lambda t: (600, 1100, 1.2)),
    (["c1"], 0.5, announce, lambda t: (520, 960, 1.15)),
    (["n7"], 0.3, running, lambda t: (560, 1150, 1.15)),
    (["l1"], 0.3, hug(), lambda t: (560, 1200, 1.4)),
    (["n8"], 0.5, hug(squash=True), lambda t: (560, 1200, 1.4)),
    (["n9"], 1.6, walk_out, lambda t: (420, 1150, 1.15)),
]

def cues(st):
    # No laugh track, no music: Mum's running feet, then the shop doors at the end.
    return [(sfx("run"), st[11] + 0.1, 0.35), (sfx("doors"), st[14] + 1.0, 0.25)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s2e2.mp4", natural=NATURAL)
