"""The Sticks S2E7 'Biscuit was sick and nobody said it.' (made 16 Dec; IDEAS_season2.md idea 3).
Special moment: one morning Biscuit, the old family dog, does not eat his breakfast. Biscuit ALWAYS eats his breakfast,
and Dad's, and Finn's. Mum and Dad take him to the vet, and when they come back everybody is fine. Very fine: Dad says
"fine" four times, Mum makes pancakes on a Tuesday, and Mia puts her phone down for a whole dinner. Nobody says it.
That night Finn, who is scared of the dark and never says so, takes his pillow downstairs and lies next to Biscuit's
basket: "It's OK, Biscuit. I'm a bit scared too. We can be scared together." Then the stairs creak: Mia with her pillow
("Move over."), then Mum, then Dad with all the blankets ("I'm just checking the heating."). Nobody says anything; they
all sleep on the floor. In the morning Biscuit wakes up first and steals Finn's sock.
Meaning (Finn): when a family is scared, they don't always say it. They just bring their pillow.
Characters as in the bible: Rob hides things out of pride (fine, fine, the heating), Lena carries everything without a
word (pancakes), Mia hides her feelings behind her phone (so putting it down says everything), Finn is scared of the dark
and goes anyway, Biscuit is silent and his reaction is the joke.
No medical claims: we never say what Biscuit had; he is old, he was poorly for a night, and he is better in the morning.
Season 2 rules (14 Dec): the moment belongs to the child; first spoken line is the event itself. Opening A/B test (16 Dec,
alternating so each group gets four): this episode starts on the scene at 0 s, no title card (1, 3, 5, 7 like this;
2, 4, 6, 8 keep the card).
No laugh track, no music (Jarne, 1 Dec)."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *

DIR = "/tmp/claude-0/sticks/s2e7"
DARK, FLOOR_DARK, MOON = (52, 54, 86), (96, 80, 70), (250, 240, 200)
BASKET, CUSHION, KIBBLE = (120, 84, 60), (220, 190, 150), (130, 86, 50)
PILLOW, PANCAKE = (250, 250, 246), (236, 186, 100)
BLANKETS = ((86, 150, 110), (214, 70, 60), (80, 150, 220), (240, 128, 40))
SOCK = (80, 150, 220)

LINES = [
    ("n1", "N", "Biscuit was sick. Nobody said it. But I knew. He didn't eat his breakfast."),
    ("n2", "N", "Biscuit always eats his breakfast. And Dad's breakfast. And mine."),
    ("n3", "N", "Mum and Dad took him to the vet. When they came back, everybody was fine."),
    ("r1", "ROB", "He's fine, buddy. Fine. Everything's fine. Totally fine."),
    ("n4", "N", "Dad said fine four times. Mum made pancakes. On a Tuesday."),
    ("n5", "N", "And Mia put her phone down. For a whole dinner."),
    ("n6", "N", "That night, I took my pillow downstairs. It was very dark. I went anyway."),
    ("f1", "FINN", "It's OK, Biscuit. I'm a bit scared too. We can be scared together."),
    ("n7", "N", "Then the stairs creaked. It was Mia, with her pillow."),
    ("m1", "MIA", "Move over."),
    ("n8", "N", "Then Mum came. Then Dad, with all the blankets."),
    ("r2", "ROB", "I'm just... checking the heating."),
    ("n9", "N", "Nobody said anything. We all just slept on the floor."),
    ("n10", "N", "In the morning, Biscuit woke up first. And he stole my sock."),
    ("f2", "FINN", "Biscuit! That's my sock!"),
    ("n11", "N", "When a family is scared, they don't always say it. They just bring their pillow."),
]
NATURAL = {
    "n1": [("Biscuit was sick.", 0.92, 0.25), ("Nobody said it.", 0.9, 0.3), ("But I knew.", 0.9, 0.2), ("He didn't eat his breakfast.", 0.95, 0)],
    "n2": [("Biscuit always eats his breakfast.", 1.0, 0.2), ("And Dad's breakfast.", 1.0, 0.2), ("And mine.", 0.9, 0)],
    "n3": [("Mum and Dad took him to the vet.", 1.0, 0.25), ("When they came back, everybody was fine.", 0.95, 0)],
    "n4": [("Dad said fine four times.", 1.0, 0.25), ("Mum made pancakes.", 1.0, 0.2), ("On a Tuesday.", 0.9, 0)],
    "n5": [("And Mia put her phone down.", 0.95, 0.25), ("For a whole dinner.", 0.9, 0)],
    "n6": [("That night, I took my pillow downstairs.", 1.0, 0.25), ("It was very dark.", 0.88, 0.3), ("I went anyway.", 0.9, 0)],
    "f1": [("It's OK, Biscuit.", 0.9, 0.3), ("I'm a bit scared too.", 0.88, 0.3), ("We can be scared together.", 0.9, 0)],
    "n7": [("Then the stairs creaked.", 0.95, 0.3), ("It was Mia, with her pillow.", 1.0, 0)],
    "n8": [("Then Mum came.", 1.0, 0.25), ("Then Dad, with all the blankets.", 1.0, 0)],
    "n9": [("Nobody said anything.", 0.92, 0.3), ("We all just slept on the floor.", 0.95, 0)],
    "n10": [("In the morning, Biscuit woke up first.", 1.0, 0.3), ("And he stole my sock.", 0.95, 0)],
    "f2": [("Biscuit!", 1.0, 0.2), ("That's my sock!", 1.0, 0)],
    "n11": [("When a family is scared, they don't always say it.", 0.9, 0.4), ("They just bring their pillow.", 0.88, 0)],
}

# ---------- places and props ----------

def kitchen(d, morning=True):
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=C["wall"])
    for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=C["wall2"])
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    d.rectangle([Q(0, 1340), Q(W, 1360)], fill=C["frame"], outline=INK, width=int(4 * S))
    d.rounded_rectangle([Q(640, 300), Q(960, 620)], radius=int(10 * S), fill=C["sky"] if morning else (90, 100, 150), outline=INK, width=int(7 * S))
    ln(d, (800, 300), (800, 620), w=6); ln(d, (640, 460), (960, 460), w=6)

def bowl(d, x, y, full=True):
    d.polygon([Q(x - 80, y - 50), Q(x + 80, y - 50), Q(x + 60, y), Q(x - 60, y)], fill=C["red"], outline=INK)
    if full:
        for i in range(9):
            kx = x - 56 + (i % 5) * 28; ky = y - 58 - (i // 5) * 14
            d.ellipse([Q(kx - 12, ky - 9), Q(kx + 12, ky + 9)], fill=KIBBLE, outline=INK, width=int(2 * S))
    d.text(Q(x, y - 24), "BISCUIT", font=font("ExtraBold", 22), fill=C["white"], anchor="mm")

def basket(d, x, y, w=260):
    h = 110 * min(1.0, w / 220)
    d.ellipse([Q(x - w, y - h), Q(x + w, y + h)], fill=BASKET, outline=INK, width=int(7 * S))
    d.ellipse([Q(x - w + 40, y - h + 20), Q(x + w - 40, y + h - 30)], fill=CUSHION)

def pillow(d, x, y, s=1.0):
    d.rounded_rectangle([Q(x - 70 * s, y - 34 * s), Q(x + 70 * s, y + 34 * s)], radius=int(24 * s * S), fill=PILLOW, outline=INK, width=int(5 * S))

def night_room(d, stairs=True):
    """The living room at night: dark blue, moon in the window, the stairs coming down on the left."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=DARK)
    d.rectangle([Q(0, 1350), Q(W, H)], fill=FLOOR_DARK)
    d.rounded_rectangle([Q(620, 300), Q(900, 600)], radius=int(10 * S), fill=(30, 34, 60), outline=INK, width=int(7 * S))
    ln(d, (760, 300), (760, 600), w=6); ln(d, (620, 450), (900, 450), w=6)
    d.ellipse([Q(800, 330), Q(860, 390)], fill=MOON)
    d.polygon([Q(620, 1350), Q(900, 1350), Q(1000, 1800), Q(520, 1800)], fill=(120, 110, 120))  # moonlight on the floor
    if stairs:
        for i in range(7):
            x0 = 0; x1 = 120 + i * 50; y = 640 + i * 100
            d.rectangle([Q(x0, y), Q(x1, y + 100)], fill=(80, 70, 90), outline=INK, width=int(5 * S))
        ln(d, (30, 560), (420, 1300), w=8, fill=C["wood"])

def zzz(d, x, y, t):
    for k in range(3):
        a = (t * 0.8 + k / 3) % 1
        d.text(Q(x + 40 * a + 20 * k, y - 120 * a - 30 * k), "z", font=font("ExtraBold", 40 + 14 * k), fill=(230, 230, 250), anchor="mm")

def head(d, who, hx, hy, mood):
    """A head on a pillow (someone lying under a blanket)."""
    r = 40 if who != "finn" else 34
    d.ellipse([Q(hx - r, hy - r), Q(hx + r, hy + r)], fill=SKIN, outline=INK, width=int(6 * S))
    if who == "rob": d.chord([Q(hx - r - 2, hy - r - 4), Q(hx + r + 2, hy + r * 0.2)], 180, 360, fill=C["rob"], outline=INK, width=int(5 * S))
    if who == "lena": d.ellipse([Q(hx - 16, hy - r - 26), Q(hx + 16, hy - r + 6)], fill=INK)
    if who == "mia": d.chord([Q(hx - r - 4, hy - r - 6), Q(hx + r + 4, hy + r * 0.2)], 180, 360, fill=INK)
    if who == "finn":
        for kk in (-10, 0, 10): ln(d, (hx + kk, hy - r + 2), (hx + kk * 1.4 + 5, hy - r - 16), w=5)
    face(d, (hx, hy), r, mood)

def floor_bed(d, heads, t, awake=(), sock=False):
    """The family asleep on the floor under the blankets, heads on pillows, around Biscuit's basket. heads: who, x."""
    basket(d, 880, 1470, w=200)
    d.rounded_rectangle([Q(130, 1400), Q(710, 1580)], radius=int(40 * S), fill=BLANKETS[0], outline=INK, width=int(7 * S))
    for i, x in enumerate(range(170, 690, 130)):
        d.rectangle([Q(x, 1400), Q(x + 50, 1580)], fill=BLANKETS[(i + 1) % 4])
    d.rounded_rectangle([Q(130, 1400), Q(710, 1580)], radius=int(40 * S), outline=INK, width=int(7 * S))
    for who, x in heads:
        pillow(d, x, 1370, s=0.75)
        head(d, who, x, 1352, "happy" if who in awake else "tired")
    if not awake: zzz(d, 450, 1280, t)

def stairs_arrive(d, t, who, carry=None, k=1.0):
    """Someone at the bottom of the stairs, carrying a pillow or the blankets."""
    x = 200 + 120 * k
    p = person(d, (x, 1380), who, mood="neutral", scale=0.9 if who == "mia" else 1.0, flip=1, pose={"ls": 70, "le": 60, "rs": 60, "re": 60})
    hx, hy = p["l"]
    if carry == "pillow": pillow(d, hx + 10, hy - 10, s=0.7)
    if carry == "blankets":
        for i, col in enumerate(BLANKETS):
            d.rounded_rectangle([Q(hx - 60, hy - 10 - i * 38), Q(hx + 90, hy + 24 - i * 38)], radius=int(12 * S), fill=col, outline=INK, width=int(5 * S))
    return p

# ---------- scenes ----------

def no_breakfast(d, t):
    """The event: Biscuit lying by his full bowl with his head down, Finn crouching next to him."""
    kitchen(d)
    bowl(d, 760, 1450)
    dog(d, 520, 1500, flip=1, sleep=True)
    person(d, (280, 1360), "finn", mood="worried", scale=0.62, pose={"lh": 60, "lk": -150, "rh": 50, "rk": -140, "ls": 50, "le": 20})

def thief(d, t):
    """What Biscuit always does: breakfast, then Dad's toast off the table, then Finn's."""
    kitchen(d)
    d.rectangle([Q(160, 1180), Q(1000, 1215)], fill=C["wood"], outline=INK, width=int(6 * S))
    ln(d, (200, 1215), (200, 1350), w=9); ln(d, (960, 1215), (960, 1350), w=9)
    for x in (380, 760):
        d.ellipse([Q(x - 80, 1160), Q(x + 80, 1190)], fill=C["white"], outline=INK, width=int(5 * S))
    person(d, (300, 1400), "rob", mood="surprised", pose={"ls": 40, "le": 30})
    person(d, (860, 1420), "finn", mood="surprised", scale=0.62, flip=-1, pose={"ls": 40})
    hop = abs(math.sin(t * 5)) * 20
    dog(d, 560, 1520 - hop, flip=1)
    d.rounded_rectangle([Q(620, 1390 - hop), Q(690, 1440 - hop)], radius=int(8 * S), fill=PANCAKE, outline=INK, width=int(4 * S))
    bowl(d, 160, 1500, full=False)

def back_from_vet(d, t):
    """The front door: Dad carrying Biscuit in, Mum behind him. Big smiles."""
    hallway(d)
    r = person(d, (620, 1400), "rob", mood="happy", flip=-1, pose={"ls": 80, "le": 70, "rs": 70, "re": 70})
    dog(d, 560, r["neck"][1] + 100, flip=-1, sleep=True)
    person(d, (880, 1400), "lena", mood="happy", flip=-1, pose={"ls": 30})
    person(d, (220, 1420), "finn", mood="worried", scale=0.62, pose={"ls": 20})

def fine(d, t):
    """Dad, too happy: thumbs up, a drop of sweat, and every 'fine' counted on the wall."""
    hallway(d)
    r = person(d, (560, 1400), "rob", mood="happy", pose={"ls": 150, "le": 30, "rs": -40})
    hx, hy = r["l"]
    d.ellipse([Q(hx - 16, hy - 16), Q(hx + 16, hy + 16)], fill=SKIN, outline=INK, width=int(4 * S))
    ln(d, (hx, hy - 12), (hx, hy - 40), w=8)
    x, y = r["head"]
    d.polygon([Q(x - 60, y - 40), Q(x - 70, y - 14), Q(x - 50, y - 14)], fill=C["sky"], outline=INK)
    n = min(4, 1 + int(t / 0.9))
    for i in range(n):
        d.text(Q(250 + (i % 2) * 560, 820 + (i // 2) * 110), "FINE", font=font("ExtraBold", 72), fill=C["white"], anchor="mm", stroke_width=int(6 * S), stroke_fill=INK)

def pancakes(d, t):
    """Mum at the stove making pancakes; the calendar says TUESDAY."""
    kitchen(d)
    d.rounded_rectangle([Q(150, 360), Q(450, 600)], radius=int(8 * S), fill=C["white"], outline=INK, width=int(6 * S))
    d.rectangle([Q(150, 360), Q(450, 420)], fill=C["red"], outline=INK, width=int(6 * S))
    d.text(Q(300, 510), "TUESDAY", font=font("ExtraBold", 56), fill=INK, anchor="mm")
    d.rectangle([Q(560, 1150), Q(1040, 1350)], fill=C["white"], outline=INK, width=int(6 * S))
    for x in (680, 900): d.ellipse([Q(x - 70, 1130), Q(x + 70, 1160)], fill=(60, 60, 70))
    l = person(d, (440, 1400), "lena", mood="neutral", pose={"ls": 80, "le": 30})
    hx, hy = l["l"]
    ln(d, (hx, hy), (hx + 160, hy - 10), w=9)
    flip_y = 140 * abs(math.sin(t * 2.2))
    d.ellipse([Q(hx + 140, hy - 30 - flip_y), Q(hx + 260, hy - 6 - flip_y)], fill=PANCAKE, outline=INK, width=int(4 * S))
    for i in range(3): d.ellipse([Q(860 - 60, 1120 - i * 22 - 20), Q(860 + 60, 1120 - i * 22)], fill=PANCAKE, outline=INK, width=int(4 * S))

def dinner(d, t):
    """Dinner, very quiet: Mia's phone face down on the table; everybody looks at the basket."""
    kitchen(d, morning=False)
    d.rectangle([Q(120, 1180), Q(960, 1215)], fill=C["wood"], outline=INK, width=int(6 * S))
    ln(d, (160, 1215), (160, 1350), w=9); ln(d, (920, 1215), (920, 1350), w=9)
    person(d, (240, 1330), "rob", mood="tired", pose={"lh": 80, "lk": -80, "rh": 70, "rk": -70, "ls": 70, "le": 30})
    person(d, (460, 1330), "lena", mood="tired", pose={"lh": 80, "lk": -80, "rh": 70, "rk": -70, "ls": 70, "le": 30})
    m = person(d, (680, 1330), "mia", mood="worried", scale=0.9, flip=-1, pose={"lh": 80, "lk": -80, "rh": 70, "rk": -70, "ls": 60, "le": 30})
    d.rounded_rectangle([Q(560, 1162), Q(640, 1180)], radius=int(4 * S), fill=INK)
    person(d, (860, 1380), "finn", mood="worried", scale=0.62, flip=-1, pose={"lh": 80, "lk": -80, "rh": 70, "rk": -70, "ls": 40})
    basket(d, 560, 1470, w=150)
    dog(d, 530, 1500, flip=1, sleep=True)

def downstairs(d, t):
    """Night: Finn comes down with his pillow, into the dark."""
    night_room(d)
    k = ease(t / 2.5)
    f = person(d, (300 + 200 * k, 1400), "finn", mood="worried", scale=0.62, pose={"ls": 70, "le": 60, **walk(t, amp=14)} if k < 1 else {"ls": 70, "le": 60})
    pillow(d, f["l"][0] + 20, f["l"][1] - 10, s=0.6)
    basket(d, 800, 1440, w=180)
    dog(d, 780, 1470, flip=-1, sleep=True)

def together_scared(d, t):
    """Finn lying on his pillow next to the basket, a hand on Biscuit."""
    night_room(d, stairs=False)
    basket(d, 720, 1560, w=220)
    dog(d, 700, 1600, flip=-1, sleep=True)
    d.rounded_rectangle([Q(80, 1500), Q(480, 1620)], radius=int(40 * S), fill=C["finn"], outline=INK, width=int(6 * S))
    pillow(d, 160, 1480, s=0.8)
    face_ = (180, 1450)
    d.ellipse([Q(face_[0] - 40, face_[1] - 40), Q(face_[0] + 40, face_[1] + 40)], fill=SKIN, outline=INK, width=int(6 * S))
    for kk in (-12, 0, 12): ln(d, (180 + kk, 1412), (180 + kk * 1.4 + 5, 1394), w=5)
    face(d, face_, 40, "worried")
    ln(d, (420, 1540), (540, 1520), w=9)

def mia_arrives(talk=False):
    def draw(d, t):
        night_room(d)
        basket(d, 820, 1450, w=180)
        dog(d, 800, 1480, flip=-1, sleep=True)
        d.rounded_rectangle([Q(500, 1450), Q(700, 1530)], radius=int(40 * S), fill=C["finn"], outline=INK, width=int(6 * S))
        pillow(d, 480, 1450, s=0.6); head(d, "finn", 480, 1436, "neutral" if talk else "worried")
        if talk:
            m = person(d, (300, 1440), "mia", mood="neutral", scale=0.9, pose={"lh": 60, "lk": -150, "rh": 50, "rk": -140, "ls": 40, "le": 30})
            pillow(d, 180, 1520, s=0.7)
        else:
            stairs_arrive(d, t, "mia", "pillow", k=ease(t / 1.2))
    return draw

def everyone(d, t):
    """Mum comes down, then Dad, with all the blankets."""
    night_room(d)
    basket(d, 840, 1450, w=170)
    dog(d, 820, 1480, flip=-1, sleep=True)
    stairs_arrive(d, t, "lena", None, k=3.0 * ease(t / 1.0))
    if t > 1.3: stairs_arrive(d, t, "rob", "blankets", k=-0.8 + 1.3 * ease((t - 1.3) / 0.8))

def heating(d, t):
    night_room(d)
    r = person(d, (420, 1400), "rob", mood="worried", pose={"ls": 70, "le": 60, "rs": 60, "re": 60})
    hx, hy = r["l"]
    for i, col in enumerate(BLANKETS):
        d.rounded_rectangle([Q(hx - 60, hy - 10 - i * 38), Q(hx + 90, hy + 24 - i * 38)], radius=int(12 * S), fill=col, outline=INK, width=int(5 * S))
    d.rounded_rectangle([Q(820, 1100), Q(1000, 1300)], radius=int(10 * S), fill=(200, 200, 210), outline=INK, width=int(6 * S))
    for x in range(845, 990, 30): ln(d, (x, 1120), (x, 1280), w=6, fill=(150, 150, 160))

def asleep(d, t):
    night_room(d, stairs=False)
    floor_bed(d, [("rob", 200), ("lena", 320), ("mia", 450), ("finn", 580)], t)
    dog(d, 880, 1500, flip=-1, sleep=True)

def sock_steal(talk=False):
    """Morning: sun in the window, Biscuit up first with Finn's blue sock in his mouth, tail going."""
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, 1350)], fill=C["wall"])
        for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=C["wall2"])
        d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
        d.rounded_rectangle([Q(620, 300), Q(900, 600)], radius=int(10 * S), fill=C["sky"], outline=INK, width=int(7 * S))
        d.ellipse([Q(800, 330), Q(860, 390)], fill=(255, 222, 120))
        ln(d, (760, 300), (760, 600), w=6); ln(d, (620, 450), (900, 450), w=6)
        floor_bed(d, [("rob", 200), ("lena", 320), ("mia", 450), ("finn", 580)], t, awake=("finn",) if talk else ())
        hop = abs(math.sin(t * 4)) * 16
        dog(d, 900, 1330 - hop, flip=-1)
        d.rounded_rectangle([Q(780, 1230 - hop), Q(840, 1270 - hop)], radius=int(10 * S), fill=SOCK, outline=INK, width=int(4 * S))
        d.rectangle([Q(820, 1200 - hop), Q(842, 1250 - hop)], fill=SOCK, outline=INK, width=int(4 * S))
        if talk:
            d.text(Q(560, 1200), "!", font=font("ExtraBold", 90), fill=INK, anchor="mm")
    return draw

def end(d, t):
    """Everybody awake and laughing on the floor; Biscuit runs a circle with the sock."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=C["wall"])
    for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=C["wall2"])
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    d.rounded_rectangle([Q(620, 300), Q(900, 600)], radius=int(10 * S), fill=C["sky"], outline=INK, width=int(7 * S))
    d.ellipse([Q(800, 330), Q(860, 390)], fill=(255, 222, 120))
    ln(d, (760, 300), (760, 600), w=6); ln(d, (620, 450), (900, 450), w=6)
    floor_bed(d, [("rob", 200), ("lena", 320), ("mia", 450), ("finn", 580)], t, awake=("rob", "lena", "mia", "finn"))
    x = 780 + 60 * math.sin(t * 1.5); fl = -1 if math.cos(t * 1.5) > 0 else 1
    dog(d, x, 1330, flip=fl)
    sx = x + 90 * fl
    d.rounded_rectangle([Q(sx - 30, 1230), Q(sx + 30, 1270)], radius=int(10 * S), fill=SOCK, outline=INK, width=int(4 * S))

SHOTS = [
    (["n1"], 0.3, no_breakfast, lambda t: (460, 1350, 1.3)),
    (["n2"], 0.4, thief, lambda t: (560, 1250, 1.15)),
    (["n3"], 0.3, back_from_vet, lambda t: (560, 1150, 1.15)),
    (["r1"], 0.4, fine, lambda t: (540, 1100, 1.15)),
    (["n4"], 0.3, pancakes, lambda t: (540, 1050, 1.1)),
    (["n5"], 0.6, dinner, lambda t: (540, 1250, 1.15)),
    (["n6"], 0.4, downstairs, lambda t: (540, 1250, 1.1)),
    (["f1"], 0.6, together_scared, lambda t: (420, 1420, 1.6)),
    (["n7"], 0.2, mia_arrives(), lambda t: (420, 1250, 1.15)),
    (["m1"], 0.4, mia_arrives(talk=True), lambda t: (460, 1420, 1.4)),
    (["n8"], 0.4, everyone, lambda t: (420, 1250, 1.1)),
    (["r2"], 0.5, heating, lambda t: (560, 1200, 1.3)),
    (["n9"], 0.8, asleep, lambda t: (540, 1450, 1.3)),
    (["n10"], 0.3, sock_steal(), lambda t: (540, 1400, 1.25)),
    (["f2"], 0.4, sock_steal(talk=True), lambda t: (560, 1420, 1.25)),
    (["n11"], 1.6, end, lambda t: (560, 1350, 1.15 + 0.015 * t)),
]

def cues(st):
    # No laugh track, no music: the front door back from the vet, the old dog's snore at night, the morning birds.
    return [(sfx("doors"), st[2] + 0.1, 0.3), (sfx("snore"), st[12] + 0.3, 0.3), (sfx("birds"), st[13], 0.25)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s2e7.mp4", natural=NATURAL)
