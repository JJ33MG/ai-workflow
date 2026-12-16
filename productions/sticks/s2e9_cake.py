"""The Sticks S2E9 'We made Dad a birthday cake. Secretly.' (made 16 Dec; IDEAS_season2.md idea 4).
Special moment: it is Dad's birthday. At six o'clock in the morning Mia and Finn bake him a cake, secretly. Mia reads the
recipe, Finn does the eggs (all of them) and the sugar. The flour goes everywhere: on the floor, on Biscuit, a bit on the
ceiling. Mia: "Finn! Shh! He'll hear us!" Upstairs Dad and Mum lie awake and hear everything (the pan, Biscuit sneezing,
Mia saying shh very loudly). Dad: "I didn't hear anything." Mum: "Me neither. Go back to sleep." Then they sing Happy
Birthday, and Dad is very, very surprised ("A cake? For me? I had no idea!"). The cake is flat, a bit black, and salty:
the sugar was salt (Finn can read, nearly; the jar says SALT, Finn: "It looked like sugar!"). Mia: "Dad, you don't have
to eat it." Dad: "Are you kidding? Best cake I've ever had." Then he has a second slice, and a very big glass of water.
Meaning (Finn): love tastes better than cake. Even a salty one.
Characters as in the bible: Rob wants to be the dad who gets it right (he pretends to be surprised, he eats it all), Lena
sees everything and says one dry line, Mia (15) is in charge and whispers too loudly, Finn is six and wants to do the
big jobs himself, Biscuit is silent and his reaction is the joke (covered in flour).
Season 2 rules (14 Dec): the moment belongs to the child; first spoken line is the event itself. Opening A/B test (16 Dec,
alternating): this episode starts on the scene at 0 s, no title card (odd episodes 1, 3, 5, 7, 9 like this; even ones
keep the card).
No laugh track, no music (Jarne, 1 Dec): nobody sings on screen; small sound effects only (morning birds, the pan, the
kitchen door)."""
import math, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *

DIR = "/tmp/claude-0/sticks/s2e9"
DAWN, DAWN2 = (96, 104, 160), (236, 160, 140)
FLOUR, BOWL, EGG, YOLK = (252, 250, 244), (110, 170, 220), (250, 244, 228), (250, 200, 60)
CAKE, CAKE_TOP, BURNT, PLATE = (214, 160, 96), (236, 196, 140), (70, 52, 44), (236, 240, 244)
JAR, LID, WATER = (232, 238, 242), (214, 70, 60), (170, 210, 240)
BED, BLANKET, NIGHT_WALL = (150, 104, 70), (86, 150, 110), (206, 196, 220)
BUBBLES = (2.05, 2.9, 4.3)  # when CLANG!, ACHOO! and SHH!! appear in the bed shot (tuned to the spoken words)
CANDLES = ((214, 70, 60), (80, 150, 220), (86, 150, 110), (248, 200, 50))

LINES = [
    ("n1", "N", "We made Dad a birthday cake. Secretly. At six o'clock in the morning."),
    ("n2", "N", "Mia read the recipe. I did the eggs. All of them. And the sugar."),
    ("n3", "N", "The flour went everywhere. On the floor. On Biscuit. A bit on the ceiling."),
    ("m1", "MIA", "Finn! Shh! He'll hear us!"),
    ("n4", "N", "Upstairs, Dad heard everything. The pan. Biscuit sneezing. Mia saying shh, very loudly."),
    ("r1", "ROB", "I didn't hear anything."),
    ("l1", "LENA", "Me neither. Go back to sleep."),
    ("n5", "N", "Then we sang Happy Birthday. Dad was very surprised. Very, very surprised."),
    ("r2", "ROB", "A cake? For me? I had no idea!"),
    ("n6", "N", "The cake was flat. And a bit black. And salty. Because the sugar was salt."),
    ("f1", "FINN", "It looked like sugar!"),
    ("m2", "MIA", "Dad, you don't have to eat it."),
    ("r3", "ROB", "Are you kidding? Best cake I've ever had."),
    ("n7", "N", "Then he had a second slice. And a very big glass of water."),
    ("n8", "N", "Love tastes better than cake. Even a salty one."),
]
NATURAL = {
    "n1": [("We made Dad a birthday cake.", 0.95, 0.25), ("Secretly.", 0.85, 0.3), ("At six o'clock in the morning.", 0.95, 0)],
    "n2": [("Mia read the recipe.", 1.0, 0.2), ("I did the eggs.", 0.95, 0.2), ("All of them.", 0.9, 0.3), ("And the sugar.", 0.9, 0)],
    "n3": [("The flour went everywhere.", 1.0, 0.2), ("On the floor.", 1.0, 0.15), ("On Biscuit.", 0.95, 0.25), ("A bit on the ceiling.", 0.9, 0)],
    "m1": [("Finn!", 1.0, 0.15), ("Shh!", 1.0, 0.2), ("He'll hear us!", 1.05, 0)],
    "n4": [("Upstairs, Dad heard everything.", 1.0, 0.25), ("The pan.", 1.0, 0.15), ("Biscuit sneezing.", 1.0, 0.2), ("Mia saying shh, very loudly.", 0.95, 0)],
    "l1": [("Me neither.", 1.0, 0.25), ("Go back to sleep.", 0.95, 0)],
    "n5": [("Then we sang Happy Birthday.", 1.0, 0.25), ("Dad was very surprised.", 0.95, 0.2), ("Very, very surprised.", 0.88, 0)],
    "r2": [("A cake?", 1.0, 0.2), ("For me?", 1.0, 0.2), ("I had no idea!", 1.0, 0)],
    "n6": [("The cake was flat.", 0.95, 0.2), ("And a bit black.", 0.95, 0.2), ("And salty.", 0.9, 0.3), ("Because the sugar was salt.", 0.92, 0)],
    "f1": [("It looked like sugar!", 1.0, 0)],
    "r3": [("Are you kidding?", 1.0, 0.2), ("Best cake I've ever had.", 0.95, 0)],
    "n7": [("Then he had a second slice.", 0.95, 0.3), ("And a very big glass of water.", 0.95, 0)],
    "n8": [("Love tastes better than cake.", 0.88, 0.4), ("Even a salty one.", 0.88, 0)],
}

SIT = {"lh": 80, "lk": -80, "rh": 70, "rk": -70}

# ---------- places and props ----------

def kitchen(d, t=0.0, dawn=True, ceiling=False):
    """The kitchen before sunrise: dark blue window with a pink edge, the clock at six."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=C["wall"])
    for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=C["wall2"])
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    d.rectangle([Q(0, 1340), Q(W, 1360)], fill=C["frame"], outline=INK, width=int(4 * S))
    d.rounded_rectangle([Q(640, 300), Q(960, 620)], radius=int(10 * S), fill=DAWN if dawn else C["sky"], outline=INK, width=int(7 * S))
    if dawn: d.rectangle([Q(646, 540), Q(954, 614)], fill=DAWN2)
    else: d.ellipse([Q(840, 330), Q(920, 410)], fill=(255, 222, 120))
    ln(d, (800, 300), (800, 620), w=6); ln(d, (640, 460), (960, 460), w=6)
    clock(d, 300, 420, hour=6 if dawn else 8)
    if ceiling:  # the flour that reached the ceiling
        d.rectangle([Q(0, 0), Q(W, 26)], fill=C["frame"])  # the ceiling edge
        ln(d, (0, 26), (W, 26), w=5)
        for cx, cy, r in ((420, 60, 64), (510, 84, 44), (350, 96, 36), (580, 50, 34), (470, 120, 22)):
            d.ellipse([Q(cx - r, cy - r * 0.7), Q(cx + r, cy + r * 0.7)], fill=FLOUR)

def clock(d, x, y, r=74, hour=6):
    d.ellipse([Q(x - r, y - r), Q(x + r, y + r)], fill=C["white"], outline=INK, width=int(7 * S))
    for k in range(12):
        a = k * math.pi / 6
        ln(d, (x + 0.8 * r * math.sin(a), y - 0.8 * r * math.cos(a)), (x + 0.9 * r * math.sin(a), y - 0.9 * r * math.cos(a)), w=4)
    ln(d, (x, y), (x, y - 0.75 * r), w=6)   # minute hand on 12
    a = hour * math.pi / 6
    ln(d, (x, y), (x + 0.5 * r * math.sin(a), y - 0.5 * r * math.cos(a)), w=9)  # hour hand: six at dawn, eight when the cake comes

def table(d, x0=160, x1=1000, y=1180):
    d.rectangle([Q(x0, y), Q(x1, y + 35)], fill=C["wood"], outline=INK, width=int(6 * S))
    ln(d, (x0 + 40, y + 35), (x0 + 40, 1350), w=9); ln(d, (x1 - 40, y + 35), (x1 - 40, 1350), w=9)

def stool(d, x):
    """The kitchen chair Finn stands on to reach the table."""
    d.rectangle([Q(x - 80, 1300), Q(x + 80, 1322)], fill=C["wood"], outline=INK, width=int(5 * S))
    ln(d, (x - 60, 1322), (x - 60, 1420), w=8); ln(d, (x + 60, 1322), (x + 60, 1420), w=8)

def mixing_bowl(d, x, y, s=1.0):
    d.chord([Q(x - 110 * s, y - 120 * s), Q(x + 110 * s, y + 20 * s)], 0, 180, fill=BOWL, outline=INK, width=int(6 * S))
    d.ellipse([Q(x - 110 * s, y - 70 * s), Q(x + 110 * s, y - 30 * s)], fill=CAKE_TOP, outline=INK, width=int(5 * S))
    ln(d, (x + 30 * s, y - 50 * s), (x + 90 * s, y - 160 * s), w=8, fill=C["wood"])  # the spoon

def jar(d, x, y, label, s=1.0):
    """A kitchen jar with a big label: the viewer can read it, Finn nearly."""
    d.rounded_rectangle([Q(x - 50 * s, y - 130 * s), Q(x + 50 * s, y)], radius=int(14 * s * S), fill=JAR, outline=INK, width=int(5 * S))
    d.rounded_rectangle([Q(x - 54 * s, y - 150 * s), Q(x + 54 * s, y - 124 * s)], radius=int(6 * s * S), fill=LID, outline=INK, width=int(5 * S))
    d.rectangle([Q(x - 42 * s, y - 90 * s), Q(x + 42 * s, y - 44 * s)], fill=C["white"], outline=INK, width=int(3 * S))
    d.text(Q(x, y - 67 * s), label, font=font("ExtraBold", (26 if len(label) > 4 else 30) * s), fill=INK, anchor="mm")

def shells(d, x, y, n=9):
    for i in range(n):
        ex, ey = x - 80 + (i * 47) % 170, y - (i * 29) % 30
        d.chord([Q(ex - 22, ey - 16), Q(ex + 22, ey + 16)], 0, 180, fill=EGG, outline=INK, width=int(3 * S))

def flour_cloud(d, x, y, t, k=1.0):
    for i in range(9):
        a = i * 0.7 + t * 0.8
        cx, cy = x + 120 * k * math.cos(a), y - 60 * k - 70 * k * abs(math.sin(a * 1.3))
        r = (36 + (i % 3) * 16) * k
        d.ellipse([Q(cx - r, cy - r), Q(cx + r, cy + r)], fill=FLOUR)

def floury_dog(d, x, y, flip=1):
    """Biscuit, white with flour."""
    dog(d, x, y, flip=flip)
    for i in range(6):
        px, py = x - 50 + (i * 41) % 110, y - 58 + (i * 23) % 36
        d.ellipse([Q(px - 14, py - 9), Q(px + 14, py + 9)], fill=FLOUR)
    hx, hy = x + 74 * flip, y - 86
    d.ellipse([Q(hx - 10 * flip - 16, hy - 34), Q(hx - 10 * flip + 16, hy - 16)], fill=FLOUR)  # a white patch on his head

def cake(d, x, y, s=1.0, candles=True, t=0.0, slices=0):
    """Dad's cake: flat, black at the edges, a bit lopsided. slices = how many are gone."""
    d.ellipse([Q(x - 170 * s, y - 30 * s), Q(x + 170 * s, y + 30 * s)], fill=PLATE, outline=INK, width=int(5 * S))
    top, bot = y - 60 * s, y - 4 * s
    d.rounded_rectangle([Q(x - 130 * s, top), Q(x + 130 * s, bot)], radius=int(12 * s * S), fill=CAKE, outline=INK, width=int(5 * S))
    d.ellipse([Q(x - 130 * s, top - 22 * s), Q(x + 130 * s, top + 22 * s)], fill=CAKE_TOP, outline=INK, width=int(5 * S))
    for dx in (-118, -96, 96, 118):  # black edges
        d.ellipse([Q(x + dx * s - 16 * s, top - 6 * s), Q(x + dx * s + 16 * s, bot - 4 * s)], fill=BURNT)
    if slices:
        w = 34 * slices * s
        d.polygon([Q(x, top), Q(x + 30 * s + w, top - 18 * s), Q(x + 40 * s + w, bot - 6 * s), Q(x + 10 * s, bot)], fill=PLATE, outline=INK)
    if candles:
        for i, cx in enumerate((-70, -24, 24, 70)):
            px = x + cx * s
            d.rectangle([Q(px - 7 * s, top - 70 * s), Q(px + 7 * s, top - 6 * s)], fill=CANDLES[i], outline=INK, width=int(3 * S))
            fl = 1 + 0.15 * math.sin(t * 9 + i * 2)
            d.ellipse([Q(px - 10 * s, top - 104 * s * fl), Q(px + 10 * s, top - 72 * s)], fill=(255, 200, 70), outline=(230, 120, 40), width=int(3 * S))

def glass(d, x, y, s=1.0, level=0.8):
    """A very big glass of water."""
    d.polygon([Q(x - 50 * s, y - 220 * s), Q(x + 50 * s, y - 220 * s), Q(x + 40 * s, y), Q(x - 40 * s, y)], fill=C["white"], outline=INK)
    d.polygon([Q(x - 50 * s + 10 * s * (1 - level), y - 220 * s * level), Q(x + 50 * s - 10 * s * (1 - level), y - 220 * s * level), Q(x + 40 * s, y), Q(x - 40 * s, y)], fill=WATER)
    d.polygon([Q(x - 50 * s, y - 220 * s), Q(x + 50 * s, y - 220 * s), Q(x + 40 * s, y), Q(x - 40 * s, y)], outline=INK)

def bubble(d, x, y, word, size=64):
    d.text(Q(x, y), word, font=font("ExtraBold", size), fill=C["white"], anchor="mm", stroke_width=int(6 * S), stroke_fill=INK)

def head(d, who, hx, hy, mood):
    """A head on a pillow (someone lying in bed)."""
    r = 40
    d.ellipse([Q(hx - r, hy - r), Q(hx + r, hy + r)], fill=SKIN, outline=INK, width=int(6 * S))
    if who == "rob": d.chord([Q(hx - r - 2, hy - r - 4), Q(hx + r + 2, hy + r * 0.2)], 180, 360, fill=C["rob"], outline=INK, width=int(5 * S))
    if who == "lena": d.ellipse([Q(hx - 16, hy - r - 26), Q(hx + 16, hy - r + 6)], fill=INK)
    face(d, (hx, hy), r, mood)

# ---------- scenes ----------

def baking(d, t):
    """The event: six o'clock, dark outside; Mia with the recipe, Finn on a chair at the bowl."""
    kitchen(d, t)
    table(d)
    m = person(d, (250, 1360), "mia", mood="neutral", scale=0.9, pose={"ls": 120, "le": 40})
    x, y = m["l"]
    d.rounded_rectangle([Q(x - 20, y - 70), Q(x + 60, y + 10)], radius=int(6 * S), fill=C["white"], outline=INK, width=int(4 * S))
    for k in range(4): ln(d, (x - 8, y - 52 + k * 16), (x + 46, y - 52 + k * 16), w=3, fill=(150, 150, 160))
    stool(d, 550)
    person(d, (550, 1180), "finn", mood="happy", scale=0.62, pose={"ls": 110, "le": 30, "rs": -40})
    mixing_bowl(d, 760, 1180)
    dog(d, 860, 1560, flip=-1, sleep=True)

def eggs(d, t):
    """Finn cracking egg after egg (shells piling up); the two jars, SUGAR and SALT, the salt one open."""
    kitchen(d, t)
    table(d)
    stool(d, 300)
    f = person(d, (300, 1180), "finn", mood="happy", scale=0.62, pose={"ls": 100 + 20 * math.sin(t * 6), "le": 20, "rs": -30})
    x, y = f["l"]
    d.ellipse([Q(x - 18, y - 24), Q(x + 18, y + 18)], fill=EGG, outline=INK, width=int(3 * S))
    mixing_bowl(d, 520, 1180, s=0.9)
    shells(d, 520, 1170, n=min(9, 2 + int(t * 3)))
    jar(d, 760, 1180, "SUGAR")
    jar(d, 900, 1180, "SALT")
    d.rounded_rectangle([Q(940, 1080), Q(1000, 1100)], radius=int(6 * S), fill=LID, outline=INK, width=int(4 * S))  # its lid, off

def flour_everywhere(d, t):
    """The flour: in the air, on the floor, on Biscuit, a bit on the ceiling."""
    kitchen(d, t, ceiling=True)
    table(d)
    for i in range(10):  # flour on the floor
        fx, fy = 120 + (i * 97) % 860, 1400 + (i * 53) % 400
        d.ellipse([Q(fx - 50, fy - 16), Q(fx + 50, fy + 16)], fill=FLOUR)
    person(d, (300, 1360), "mia", mood="surprised", scale=0.9, pose={"ls": 60, "le": 40, "rs": -60})
    person(d, (560, 1400), "finn", mood="happy", scale=0.62, pose={"ls": 150, "le": 10, "rs": -150, "re": -10})
    mixing_bowl(d, 760, 1180, s=0.9)
    flour_cloud(d, 600, 1100, t)
    floury_dog(d, 860, 1520, flip=-1)

def shh(d, t):
    """Mia, a finger on her lips, whisper-shouting at Finn (and at the flour)."""
    kitchen(d, t, ceiling=True)
    m = person(d, (420, 1380), "mia", mood="annoyed", scale=0.9, pose={"ls": 160, "le": 70})
    person(d, (720, 1420), "finn", mood="surprised", scale=0.62, flip=-1, pose={"ls": 30})
    for i in range(6):
        fx, fy = 640 + (i * 37) % 150, 1080 + (i * 29) % 90
        d.ellipse([Q(fx - 14, fy - 14), Q(fx + 14, fy + 14)], fill=FLOUR)

def bed(talk=None):
    """Upstairs: Mum and Dad in bed, eyes wide open, the noises coming up through the floor."""
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, 1350)], fill=NIGHT_WALL)
        d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor2"])
        d.rounded_rectangle([Q(700, 300), Q(960, 560)], radius=int(10 * S), fill=DAWN, outline=INK, width=int(7 * S))
        d.rectangle([Q(706, 490), Q(954, 554)], fill=DAWN2)
        ln(d, (830, 300), (830, 560), w=6); ln(d, (700, 430), (960, 430), w=6)
        d.rounded_rectangle([Q(150, 900), Q(930, 1120)], radius=int(30 * S), fill=BED, outline=INK, width=int(7 * S))  # headboard
        d.rounded_rectangle([Q(130, 1100), Q(950, 1460)], radius=int(30 * S), fill=C["white"], outline=INK, width=int(7 * S))
        for x in (360, 720):
            d.rounded_rectangle([Q(x - 110, 1060), Q(x + 110, 1150)], radius=int(30 * S), fill=(250, 250, 246), outline=INK, width=int(5 * S))
        head(d, "rob", 360, 1090, "happy" if talk == "rob" else "surprised")
        head(d, "lena", 720, 1090, "neutral" if talk == "lena" else "surprised")
        d.rounded_rectangle([Q(130, 1170), Q(950, 1460)], radius=int(30 * S), fill=BLANKET, outline=INK, width=int(7 * S))
        if talk is None:
            for i, (w, x, at) in enumerate((("CLANG!", 250, BUBBLES[0]), ("ACHOO!", 540, BUBBLES[1]), ("SHH!!", 830, BUBBLES[2]))):
                if t > at:  # the noises float up through the floor, over the bed (clear of the caption)
                    k = ease((t - at) / 0.4)
                    bubble(d, x, 860 - 90 * k - (i % 2) * 60, w, size=58 + 12 * k)
    return draw

def surprise(talk=False):
    """The cake on the table, candles lit; Dad in the doorway, hands on his cheeks, very, very surprised."""
    def draw(d, t):
        kitchen(d, t, dawn=False, ceiling=True)
        d.rounded_rectangle([Q(40, 700), Q(240, 1350)], radius=int(10 * S), fill=C["door"], outline=INK, width=int(7 * S))
        r = person(d, (150, 1400), "rob", mood="surprised", pose={"ls": 160, "le": 150, "rs": -160, "re": -150} if not talk else {"ls": 130, "le": 60, "rs": -40})
        table(d, 300, 1020)
        cake(d, 640, 1176, s=1.0, t=t)
        person(d, (460, 1380), "mia", mood="happy", scale=0.9, flip=-1, pose={"ls": 30, "rs": -30})
        person(d, (880, 1430), "finn", mood="happy", scale=0.62, flip=-1, pose={"ls": 150, "le": 10, "rs": -150, "re": -10})
        floury_dog(d, 690, 1530, flip=-1)
    return draw

def cake_close(d, t):
    """Close on the cake: flat, black at the edges; the SALT jar next to it."""
    kitchen(d, t, dawn=False, ceiling=True)
    table(d, 100, 1040)
    cake(d, 500, 1176, s=1.5, candles=False)
    jar(d, 860, 1180, "SALT", s=1.2)

def finn_jar(d, t):
    """Finn holds up the jar: it looked like sugar."""
    kitchen(d, t, dawn=False, ceiling=True)
    f = person(d, (480, 1400), "finn", mood="worried", scale=0.62, pose={"ls": 100, "le": 40, "rs": -20})
    x, y = f["l"]
    jar(d, x + 40, y + 24, "SALT", s=1.0)

def mia_says(d, t):
    kitchen(d, t, dawn=False, ceiling=True)
    table(d, 60, 1020)
    person(d, (330, 1380), "mia", mood="worried", scale=0.9, flip=1, pose={"ls": 50, "le": 40})
    cake(d, 700, 1176, s=1.0, candles=False, slices=1)

def eats(second=False):
    """Dad at the table with a fork and a slice, chewing bravely; later the second slice and the big glass of water."""
    def draw(d, t):
        kitchen(d, t, dawn=False, ceiling=True)
        d.rectangle([Q(220, 1330), Q(340, 1348)], fill=C["wood"], outline=INK, width=int(5 * S))
        r = person(d, (280, 1330), "rob", mood="happy", pose={**SIT, "ls": 80 + 30 * abs(math.sin(t * 3)), "le": 60})
        x, y = r["l"]
        ln(d, (x, y), (x + 10, y - 60), w=5, fill=(150, 150, 160))  # the fork
        table(d, 360, 1040)
        cake(d, 820, 1176, s=0.9, candles=False, slices=2 if second else 1)
        d.ellipse([Q(420, 1160), Q(600, 1192)], fill=PLATE, outline=INK, width=int(4 * S))
        d.polygon([Q(450, 1172), Q(560, 1158), Q(560, 1130)], fill=CAKE, outline=INK)
        if second:
            glass(d, 650, 1176, s=1.0, level=max(0.15, 0.9 - 0.12 * t))
            for i in range(2):  # two empty plates stacked
                d.ellipse([Q(430, 1140 - i * 14), Q(590, 1168 - i * 14)], fill=PLATE, outline=INK, width=int(3 * S))
    return draw

def together(d, t):
    """Last shot: everybody at the table, Dad with an arm round Finn, flour still on the ceiling, Biscuit licking a crumb."""
    kitchen(d, t, dawn=False, ceiling=True)
    person(d, (190, 1400), "rob", mood="happy", pose={"ls": 40, "le": 30, "rs": -30})
    person(d, (350, 1400), "lena", mood="happy", pose={"ls": 30})
    person(d, (780, 1430), "finn", mood="happy", scale=0.62, flip=-1, pose={"ls": 150, "le": 10, "rs": -150, "re": -10})
    person(d, (920, 1390), "mia", mood="happy", scale=0.9, flip=-1, pose={"ls": 30})
    table(d, 420, 700)
    cake(d, 560, 1176, s=0.8, candles=False, slices=3)
    floury_dog(d, 540, 1540, flip=1)

SHOTS = [
    (["n1"], 0.3, baking, lambda t: (560, 1150, 1.15)),
    (["n2"], 0.3, eggs, lambda t: (600, 1200, 1.2)),
    (["n3"], 0.3, flour_everywhere, None),
    (["m1"], 0.4, shh, lambda t: (540, 1150, 1.4)),
    (["n4"], 0.4, bed(), lambda t: (540, 1250, 1.05)),
    (["r1"], 0.2, bed("rob"), lambda t: (420, 1150, 1.6)),
    (["l1"], 0.4, bed("lena"), lambda t: (660, 1150, 1.6)),
    (["n5"], 0.3, surprise(), lambda t: (540, 1150, 1.05)),
    (["r2"], 0.4, surprise(talk=True), lambda t: (260, 1100, 1.4)),
    (["n6"], 0.4, cake_close, lambda t: (600, 1120, 1.25)),
    (["f1"], 0.5, finn_jar, lambda t: (520, 1200, 1.5)),
    (["m2"], 0.3, mia_says, lambda t: (480, 1150, 1.35)),
    (["r3"], 0.5, eats(), lambda t: (420, 1120, 1.4)),
    (["n7"], 0.5, eats(second=True), lambda t: (480, 1120, 1.3)),
    (["n8"], 1.6, together, lambda t: (560, 1150, 1.15 + 0.015 * t)),
]

def clang():
    """The pan on the floor: a short burst of filtered noise that dies away (no tone)."""
    out = f"{DIR}/clang.mp3"
    if not os.path.exists(out):
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "anoisesrc=color=pink:amplitude=0.6:sample_rate=24000:seed=7", "-t", "0.5",
                        "-af", "bandpass=f=1800:w=1200,afade=t=in:d=0.005,afade=t=out:st=0.03:d=0.45", "-b:a", "160k", out], check=True)
    return out

def cues(st):
    # No laugh track, no music: morning birds at six, the pan upstairs (heard from the bed), the kitchen door when Dad comes in.
    return [(sfx("birds"), st[0], 0.2), (clang(), st[4] + BUBBLES[0] - 0.1, 0.5), (sfx("doors"), st[7] + 0.1, 0.25)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s2e9.mp4", natural=NATURAL)
