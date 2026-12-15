"""The Sticks S2E6 'I spent all my money on Mum's present.' (made 16 Dec; IDEAS_season2.md idea 1, Christmas, timely).
Special moment: Finn buys Mum's Christmas present on his own, with all his money: four pounds and twenty pence. Mia takes
him to the gift shop but stays on her phone ("Just pick one, Finn. Any one."). Finn can read. Nearly. So he picks the
biggest mug, the one with a heart on it: "This one. It says... Mum. Probably." The viewer can already read it: WORLD'S
BEST DAD. He wraps it himself and uses all the tape. On Christmas morning Mum opens it first; Dad reads it out ("World's
best... Dad?"), Mia looks up from her phone ("Oh no."), and Finn's face goes hot. Mum: "It's perfect. I'm keeping it."
Dad: "Can I borrow it?" Mum: "No. Finn gave it to me." Since then Mum drinks her tea from it every single day, and Dad is
not allowed to touch it.
Meaning (Finn): it doesn't matter what a present says. It matters who gave it.
Characters as in the bible: Mia hides behind her phone, Rob wants to be the one looked up to (it says DAD, so he wants
it), Lena sees everything and says little, Finn wants to be big and do it all by himself.
Season 2 rules (14 Dec): the moment belongs to the child; first spoken line is the event itself. Opening A/B test (16 Dec,
alternating so each group gets four): this episode KEEPS the 2 s title card (2, 4, 6, 8 keep it; 1, 3, 5, 7 start on the
scene). No piggy bank and no saving with the parents (bible: not to do): Finn simply has his own money.
No laugh track, no music (Jarne, 1 Dec)."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *

DIR = "/tmp/claude-0/sticks/s2e6"
SOFA, SOFA2 = (176, 92, 82), (150, 74, 66)
SHOPWALL, SHOPWALL2 = (232, 222, 246), (220, 206, 238)
TREE, TREE2, GOLD, COIN = (60, 140, 80), (44, 116, 64), (250, 200, 60), (238, 196, 70)
PAPER, PAPER2, TAPE = (214, 70, 60), (255, 236, 236), (228, 232, 236)
SNOWSKY = (196, 210, 228)

LINES = [
    ("n1", "N", "I spent all my money on Mum's Christmas present. Four pounds and twenty pence."),
    ("n2", "N", "Mia took me to the shop. She was on her phone the whole time."),
    ("m1", "MIA", "Just pick one, Finn. Any one."),
    ("n3", "N", "I can read. Nearly. So I picked the biggest mug. It had a heart on it."),
    ("f1", "FINN", "This one. It says... Mum. Probably."),
    ("n4", "N", "I wrapped it all by myself. I used all the tape."),
    ("n5", "N", "On Christmas morning, Mum opened it first."),
    ("r1", "ROB", "World's best... Dad?"),
    ("m2", "MIA", "Oh no."),
    ("n6", "N", "My face went hot. Four pounds and twenty pence."),
    ("l1", "LENA", "It's perfect. I'm keeping it."),
    ("r2", "ROB", "Can I borrow it?"),
    ("l2", "LENA", "No. Finn gave it to me."),
    ("n7", "N", "Mum drinks her tea from it every single day. Dad is not allowed to touch it."),
    ("n8", "N", "It doesn't matter what a present says. It matters who gave it."),
]
NATURAL = {
    "n1": [("I spent all my money on Mum's Christmas present.", 0.95, 0.3), ("Four pounds and twenty pence.", 0.88, 0)],
    "n2": [("Mia took me to the shop.", 1.0, 0.2), ("She was on her phone the whole time.", 1.05, 0)],
    "n3": [("I can read.", 0.95, 0.2), ("Nearly.", 0.85, 0.3), ("So I picked the biggest mug.", 1.0, 0.15), ("It had a heart on it.", 0.95, 0)],
    "f1": [("This one.", 0.92, 0.25), ("It says...", 0.9, 0.35), ("Mum.", 0.85, 0.3), ("Probably.", 0.9, 0)],
    "n4": [("I wrapped it all by myself.", 1.0, 0.25), ("I used all the tape.", 0.95, 0)],
    "n5": [("On Christmas morning,", 1.0, 0.15), ("Mum opened it first.", 0.95, 0)],
    "n6": [("My face went hot.", 0.92, 0.35), ("Four pounds and twenty pence.", 0.85, 0)],
    "n7": [("Mum drinks her tea from it every single day.", 1.0, 0.3), ("Dad is not allowed to touch it.", 0.95, 0)],
    "n8": [("It doesn't matter what a present says.", 0.9, 0.4), ("It matters who gave it.", 0.88, 0)],
}

# ---------- props ----------

def mug(d, x, y, s=1.0, words=True, steam=None):
    """The mug: big, white, the words Finn could not read, and a red heart under them. (x, y) = bottom centre."""
    w, h = 74 * s, 112 * s
    d.arc([Q(x + w - 30 * s, y - h + 18 * s), Q(x + w + 28 * s, y - 22 * s)], -90, 90, fill=INK, width=int(9 * s * S))
    d.rounded_rectangle([Q(x - w, y - h), Q(x + w, y)], radius=int(12 * s * S), fill=C["white"], outline=INK, width=int(max(3, 5 * s) * S))
    if words:
        for i, (wd, sz) in enumerate((("WORLD'S", 17), ("BEST", 17), ("DAD", 23))):
            d.text(Q(x, y - h + 20 * s + i * 22 * s), wd, font=font("ExtraBold", sz * s), fill=INK if i < 2 else C["red"], anchor="mm")
        hx, hy = x, y - 24 * s
    else:
        hx, hy = x, y - h / 2
    r = 8 * s
    d.ellipse([Q(hx - r * 1.9, hy - r), Q(hx + r * 0.1, hy + r * 0.8)], fill=C["red"])
    d.ellipse([Q(hx - r * 0.1, hy - r), Q(hx + r * 1.9, hy + r * 0.8)], fill=C["red"])
    d.polygon([Q(hx - r * 1.85, hy), Q(hx + r * 1.85, hy), Q(hx, hy + r * 2.0)], fill=C["red"])
    if steam is not None:
        for k in (-1, 1):
            pts = [(x + k * 24 * s + 10 * s * math.sin(steam * 3 + j + k), y - h - 14 * s - j * 18 * s) for j in range(5)]
            for a, b in zip(pts, pts[1:]): ln(d, a, b, w=5 * s, fill=(170, 170, 180))

def chair(d, x, y, h=150):
    """A kitchen chair under someone sitting with the hip at (x, y)."""
    d.rectangle([Q(x - 55, y + 4), Q(x + 55, y + 22)], fill=C["wood"], outline=INK, width=int(5 * S))
    ln(d, (x - 45, y + 22), (x - 45, y + h), w=8); ln(d, (x + 45, y + 22), (x + 45, y + h), w=8)

def coins(d, x, y, n=5):
    for i in range(n):
        cx, cy = x - 30 + (i % 3) * 26, y - 6 - (i // 3) * 16
        d.ellipse([Q(cx - 16, cy - 10), Q(cx + 16, cy + 10)], fill=COIN, outline=INK, width=int(3 * S))

def phone(d, hand):
    x, y = hand
    d.rounded_rectangle([Q(x - 16, y - 46), Q(x + 16, y + 6)], radius=int(6 * S), fill=INK)
    d.rectangle([Q(x - 11, y - 40), Q(x + 11, y)], fill=(120, 190, 240))

def cheeks(d, head, flip=1):
    hx, hy = head
    for dx in (-22, 26):
        d.ellipse([Q(hx + dx * flip - 12, hy + 4), Q(hx + dx * flip + 12, hy + 18)], fill=(244, 120, 120))

def shop(d):
    """The gift shop: lilac wall, tinsel, shelves of mugs and a low table with the biggest one at the end."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=SHOPWALL)
    for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=SHOPWALL2)
    d.rectangle([Q(0, 1350), Q(W, H)], fill=(170, 150, 140))
    d.rectangle([Q(0, 1340), Q(W, 1360)], fill=C["frame"], outline=INK, width=int(4 * S))
    d.rounded_rectangle([Q(360, 180), Q(720, 290)], radius=int(10 * S), fill=C["red"], outline=INK, width=int(6 * S))
    d.text(Q(540, 236), "GIFTS", font=font("ExtraBold", 66), fill=C["white"], anchor="mm")
    for i in range(14):  # tinsel
        x = i * 80; y = 110 + 18 * math.sin(i * 1.3)
        d.ellipse([Q(x - 14, y - 14), Q(x + 14, y + 14)], fill=(TREE, GOLD, C["red"])[i % 3], outline=INK, width=int(3 * S))
    cols = (C["finn"], C["lena"], C["sky"], (236, 120, 150), C["mia"])
    for row, y in enumerate((560, 820)):
        d.rectangle([Q(60, y), Q(1020, y + 22)], fill=C["wood"], outline=INK, width=int(5 * S))
        for j in range(7):
            x = 130 + j * 135
            d.rounded_rectangle([Q(x - 34, y - 80), Q(x + 34, y)], radius=int(8 * S), fill=cols[(j + row * 2) % 5], outline=INK, width=int(4 * S))
            d.arc([Q(x + 22, y - 64), Q(x + 52, y - 24)], -90, 90, fill=INK, width=int(6 * S))
    # the low table
    d.rectangle([Q(560, 1200), Q(1040, 1230)], fill=C["wood"], outline=INK, width=int(6 * S))
    ln(d, (600, 1230), (600, 1350), w=9); ln(d, (1000, 1230), (1000, 1350), w=9)
    for j, x in enumerate((620, 720)):
        d.rounded_rectangle([Q(x - 30, 1130), Q(x + 30, 1200)], radius=int(8 * S), fill=cols[j + 2], outline=INK, width=int(4 * S))

def living(d, snow_t=0.0):
    """Christmas at home: the living room with a snowy window, the tree and the presents."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=C["wall"])
    for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=C["wall2"])
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    d.rectangle([Q(0, 1340), Q(W, 1360)], fill=C["frame"], outline=INK, width=int(4 * S))
    d.rounded_rectangle([Q(560, 300), Q(900, 620)], radius=int(10 * S), fill=SNOWSKY, outline=INK, width=int(7 * S))
    for i in range(16):
        sx = 580 + (i * 53) % 300; sy = 320 + ((i * 97) + snow_t * 60) % 280
        d.ellipse([Q(sx - 6, sy - 6), Q(sx + 6, sy + 6)], fill=C["white"])
    ln(d, (730, 300), (730, 620), w=6); ln(d, (560, 460), (900, 460), w=6)
    for i in range(9):  # paper chain
        x = 40 + i * 54; y = 230 + 30 * math.sin(i / 8 * math.pi)
        d.ellipse([Q(x - 24, y - 14), Q(x + 24, y + 14)], outline=(C["red"], TREE, GOLD)[i % 3], width=int(7 * S))

def xmas_tree(d, x, y):
    d.rectangle([Q(x - 22, y - 70), Q(x + 22, y)], fill=C["wood"], outline=INK, width=int(5 * S))
    for i, (w, top, bot) in enumerate(((190, y - 380, y - 60), (150, y - 520, y - 250), (110, y - 640, y - 410))):
        d.polygon([Q(x - w, bot), Q(x, top), Q(x + w, bot)], fill=TREE if i % 2 == 0 else TREE2, outline=INK)
    for bx, by, col in ((x - 90, y - 110, C["red"]), (x + 70, y - 140, GOLD), (x - 30, y - 300, C["sky"]), (x + 50, y - 330, C["red"]),
                        (x - 40, y - 470, GOLD), (x + 30, y - 540, C["mia"]), (x + 120, y - 90, C["mia"])):
        d.ellipse([Q(bx - 16, by - 16), Q(bx + 16, by + 16)], fill=col, outline=INK, width=int(3 * S))
    st = [(x + 40 * math.cos(a) * (1 if k % 2 == 0 else 0.45), y - 680 + 40 * math.sin(a) * (1 if k % 2 == 0 else 0.45))
          for k, a in enumerate(-math.pi / 2 + j * math.pi / 5 for j in range(10))]
    d.polygon([Q(*p) for p in st], fill=GOLD, outline=INK)

def presents(d, x, y):
    for dx, w, h, col in ((0, 120, 90, C["lena"]), (130, 90, 120, C["mia"]), (230, 110, 70, C["sky"])):
        d.rectangle([Q(x + dx, y - h), Q(x + dx + w, y)], fill=col, outline=INK, width=int(5 * S))
        d.rectangle([Q(x + dx + w / 2 - 8, y - h), Q(x + dx + w / 2 + 8, y)], fill=GOLD)

def parcel(d, x, y, s=1.0, torn=0.0):
    """Finn's wrapping: lumpy, red with white dots, and far too much tape."""
    pts = [(x - 90 * s, y), (x - 100 * s, y - 70 * s), (x - 70 * s, y - 140 * s), (x + 10 * s, y - 160 * s), (x + 90 * s, y - 130 * s), (x + 104 * s, y - 50 * s), (x + 80 * s, y)]
    d.polygon([Q(*p) for p in pts], fill=PAPER, outline=INK)
    for i in range(9):
        px, py = x - 60 * s + (i * 37 % 130) * s, y - 30 * s - (i * 53 % 110) * s
        d.ellipse([Q(px - 7 * s, py - 7 * s), Q(px + 7 * s, py + 7 * s)], fill=PAPER2)
    if torn < 1:
        for i in range(11):
            a = i * 0.9
            cx, cy = x + 60 * s * math.cos(a) * 0.9, y - 75 * s + 55 * s * math.sin(a * 1.7)
            dx, dy = 70 * s * math.cos(a + 1.2), 70 * s * math.sin(a + 1.2)
            nx, ny = -dy / 70 * 9, dx / 70 * 9
            d.polygon([Q(cx - dx + nx, cy - dy + ny), Q(cx + dx + nx, cy + dy + ny), Q(cx + dx - nx, cy + dy - ny), Q(cx - dx - nx, cy - dy - ny)], fill=TAPE, outline=(150, 150, 160))

def sofa(d, x0=90, x1=990):
    d.rounded_rectangle([Q(x0, 1020), Q(x1, 1250)], radius=int(40 * S), fill=SOFA2, outline=INK, width=int(7 * S))
    d.rounded_rectangle([Q(x0 - 30, 1180), Q(x1 + 30, 1400)], radius=int(40 * S), fill=SOFA, outline=INK, width=int(7 * S))

SIT = {"lh": 80, "lk": -80, "rh": 70, "rk": -70}

# ---------- scenes ----------

def money(d, t):
    """The event: Finn in the gift shop, holding out all his money in one hand."""
    shop(d)
    f = person(d, (420, 1400), "finn", mood="happy", scale=0.62, pose={"ls": 95, "le": -20})
    coins(d, f["l"][0] + 10, f["l"][1] + 4)
    if t > 1.0:
        d.text(Q(f["head"][0] - 40, f["head"][1] - 120), "£4.20", font=font("ExtraBold", 64), fill=GOLD, anchor="mm", stroke_width=int(5 * S), stroke_fill=INK)

def mia_phone(talk=False):
    def draw(d, t):
        shop(d)
        m = person(d, (200, 1340), "mia", mood="neutral", scale=0.9, pose={"ls": 150, "le": 40})
        phone(d, m["l"])
        f = person(d, (440, 1400), "finn", mood="happy" if not talk else "neutral", scale=0.62, flip=-1 if talk else 1, pose={"ls": 30, "le": 10})
        if talk:
            for k in range(3):
                x = 480 + 36 * k + 6 * math.sin(t * 4 + k); d.text(Q(x, 1140 - 30 * k), "?", font=font("ExtraBold", 46), fill=INK, anchor="mm")
    return draw

def pick(d, t):
    """Finn on his toes at the low table, reaching for the biggest mug (the viewer can read it, Finn can't)."""
    shop(d)
    person(d, (800, 1380), "finn", mood="happy", scale=0.62, pose={"lh": 4, "rh": -4, "ls": 125 + 10 * math.sin(t * 2), "le": 10, "rs": -40})
    mug(d, 920, 1200, s=1.1)

def show_mug(d, t):
    """Close: Finn holds the mug up with both hands, proud. WORLD'S BEST DAD."""
    shop(d)
    f = person(d, (470, 1400), "finn", mood="happy", scale=0.62, pose={"ls": 80, "le": 50, "rs": 80, "re": 50})
    mug(d, f["l"][0] + 60, f["l"][1] + 40, s=1.25)

def wrap(d, t):
    """At the kitchen table: the parcel, all the tape, an empty tape roll, and a bit of tape on Biscuit's nose."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=C["wall"])
    for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=C["wall2"])
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    d.rounded_rectangle([Q(640, 300), Q(960, 620)], radius=int(10 * S), fill=SNOWSKY, outline=INK, width=int(7 * S))
    ln(d, (800, 300), (800, 620), w=6); ln(d, (640, 460), (960, 460), w=6)
    person(d, (300, 1400), "finn", mood="happy", scale=0.62, pose={"ls": 70, "le": 30, "rs": -10})
    d.rectangle([Q(380, 1180), Q(1000, 1215)], fill=C["wood"], outline=INK, width=int(6 * S))
    ln(d, (420, 1215), (420, 1350), w=9); ln(d, (960, 1215), (960, 1350), w=9)
    parcel(d, 620, 1180, s=1.0)
    d.ellipse([Q(820, 1130), Q(890, 1180)], outline=INK, width=int(6 * S))  # the empty roll
    d.ellipse([Q(840, 1142), Q(870, 1168)], fill=C["wall"])
    dog(d, 760, 1640, flip=1)
    d.polygon([Q(812, 1550), Q(862, 1536), Q(866, 1552), Q(816, 1566)], fill=TAPE, outline=(150, 150, 160))

def morning(open_=0.0, talk=None):
    """Christmas morning on the sofa: Mum in the middle with the parcel or the mug, Dad and Mia either side, Finn on the floor."""
    def draw(d, t):
        living(d, t)
        xmas_tree(d, 900, 1360)
        presents(d, 640, 1350)
        sofa(d, 90, 700)
        r = person(d, (190, 1250), "rob", mood="surprised" if talk == "rob" else "happy", pose={**SIT, "ls": 60 if talk == "rob" else 20, "le": 30})
        mood = "happy" if talk in (None, "lena", "rob") else "neutral"
        l = person(d, (400, 1250), "lena", mood=mood, pose={**SIT, "ls": 70, "le": 40, "rs": -60, "re": -40})
        m = person(d, (600, 1250), "mia", mood="surprised" if talk == "mia" else "neutral", scale=0.9, flip=-1, pose={**SIT, "ls": 150, "le": 30})
        if talk != "mia": phone(d, m["l"])
        if open_ < 1: parcel(d, 400, l["l"][1] + 10, s=0.6)
        else: mug(d, 405, l["l"][1] + 4, s=0.75)
        person(d, (430, 1560), "finn", mood="happy" if talk != "finn" else "worried", scale=0.62, pose={"lh": 70, "lk": -150, "rh": 60, "rk": -140, "ls": 20})
    return draw

def read_it(d, t):
    """Close on the mug in Mum's hands, Dad leaning in to read it."""
    living(d, t)
    xmas_tree(d, 900, 1360)
    sofa(d, 90, 700)
    person(d, (260, 1230), "rob", mood="surprised", pose={**SIT, "ls": 60, "le": 40}, flip=1)
    l = person(d, (440, 1250), "lena", mood="neutral", pose={**SIT, "ls": 70, "le": 50, "rs": -70, "re": -50})
    mug(d, 450, l["l"][1] + 6, s=0.9)

def mia_looks(d, t):
    living(d, t)
    sofa(d, 90, 990)
    m = person(d, (540, 1250), "mia", mood="surprised", scale=0.9, pose={**SIT, "ls": 40, "le": 10})
    phone(d, m["l"])

def hot(d, t):
    """Finn's face goes hot: red cheeks, little heat lines."""
    living(d, t)
    xmas_tree(d, 900, 1360)
    f = person(d, (480, 1480), "finn", mood="worried", scale=0.62, pose={"lh": 70, "lk": -150, "rh": 60, "rk": -140})
    cheeks(d, f["head"])
    hx, hy = f["head"]
    for k in (-1, 0, 1):
        x = hx + 40 * k; w = 8 * math.sin(t * 6 + k)
        ln(d, (x + w, hy - 80), (x - w, hy - 110), w=5, fill=C["red"]); ln(d, (x - w, hy - 110), (x + w, hy - 140), w=5, fill=C["red"])

def keep(talk=None):
    """Mum holds the mug to her chest. Dad reaches for it; she moves it away."""
    def draw(d, t):
        living(d, t)
        xmas_tree(d, 900, 1360)
        sofa(d, 90, 700)
        reach = talk in ("rob", "lena")
        r = person(d, (190, 1250), "rob", mood="annoyed" if talk == "lena" else "happy", pose={**SIT, "ls": 75 if reach else 20, "le": 15 if reach else 30})
        l = person(d, (420, 1250), "lena", mood="happy", pose={**SIT, "ls": 40, "le": 100, "rs": -30, "re": -100})
        away = 40 * ease(t / 0.6) if talk == "lena" else 0
        mug(d, 430 + away, l["neck"][1] + 110, s=0.75)
        person(d, (620, 1560), "finn", mood="happy", scale=0.62, flip=-1, pose={"lh": 70, "lk": -150, "rh": 60, "rk": -140, "ls": 20})
    return draw

DAYS = ("MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN")

def every_day(d, t):
    """Every single day: Mum at the kitchen table with her tea in it, the calendar flipping; Dad with a plain mug, sulking."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=C["wall"])
    for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=C["wall2"])
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    k = int(t / 0.75) % 7
    sky = (SNOWSKY, C["sky"], (150, 160, 180))[k % 3]
    d.rounded_rectangle([Q(640, 300), Q(960, 620)], radius=int(10 * S), fill=sky, outline=INK, width=int(7 * S))
    if k % 3 == 1: d.ellipse([Q(840, 330), Q(920, 410)], fill=(255, 222, 120))
    if k % 3 == 2:
        for i in range(10): ln(d, (660 + i * 30, 340 + (i * 37) % 200), (650 + i * 30, 380 + (i * 37) % 200), w=4, fill=(90, 110, 160))
    ln(d, (800, 300), (800, 620), w=6); ln(d, (640, 460), (960, 460), w=6)
    d.rounded_rectangle([Q(200, 340), Q(420, 580)], radius=int(8 * S), fill=C["white"], outline=INK, width=int(6 * S))
    d.rectangle([Q(200, 340), Q(420, 400)], fill=C["red"], outline=INK, width=int(6 * S))
    d.text(Q(310, 490), DAYS[k], font=font("ExtraBold", 72), fill=INK, anchor="mm")
    chair(d, 420, 1330)
    l = person(d, (420, 1330), "lena", mood="happy", pose={**SIT, "ls": 80, "le": 40})
    d.rectangle([Q(300, 1180), Q(1000, 1215)], fill=C["wood"], outline=INK, width=int(6 * S))
    ln(d, (340, 1215), (340, 1350), w=9); ln(d, (960, 1215), (960, 1350), w=9)
    mug(d, 560, 1180, s=0.9, steam=t)
    r = person(d, (860, 1400), "rob", mood="annoyed", flip=-1, pose={"ls": 60, "le": 70})
    mug(d, r["l"][0] - 10, r["l"][1] + 10, s=0.5, words=False)

def together(d, t):
    """Last shot: Mum and Finn at the table, the mug between them, snow outside."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=C["wall"])
    for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=C["wall2"])
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    d.rounded_rectangle([Q(380, 300), Q(700, 620)], radius=int(10 * S), fill=SNOWSKY, outline=INK, width=int(7 * S))
    for i in range(12):
        sx = 400 + (i * 53) % 280; sy = 320 + ((i * 97) + t * 60) % 280
        d.ellipse([Q(sx - 6, sy - 6), Q(sx + 6, sy + 6)], fill=C["white"])
    ln(d, (540, 300), (540, 620), w=6); ln(d, (380, 460), (700, 460), w=6)
    chair(d, 300, 1330); chair(d, 790, 1380, h=120)
    person(d, (300, 1330), "lena", mood="happy", pose={**SIT, "ls": 80, "le": 50})
    person(d, (790, 1380), "finn", mood="happy", scale=0.62, flip=-1, pose={**SIT, "ls": 80, "le": 50})
    d.rectangle([Q(200, 1200), Q(900, 1235)], fill=C["wood"], outline=INK, width=int(6 * S))
    ln(d, (240, 1235), (240, 1350), w=9); ln(d, (860, 1235), (860, 1350), w=9)
    mug(d, 545, 1200, s=1.0, steam=t)
    dog(d, 640, 1620, flip=-1, sleep=True)

SHOTS = [
    ([], 2.0, title_card(6, "The Present"), None),
    (["n1"], 0.4, money, lambda t: (480, 1150, 1.3)),
    (["n2"], 0.2, mia_phone(), lambda t: (460, 1100, 1.15)),
    (["m1"], 0.4, mia_phone(talk=True), lambda t: (420, 1080, 1.35)),
    (["n3"], 0.3, pick, lambda t: (800, 1120, 1.4)),
    (["f1"], 0.6, show_mug, lambda t: (560, 1150, 1.6)),
    (["n4"], 0.5, wrap, lambda t: (560, 1200, 1.25)),
    (["n5"], 0.3, morning(), lambda t: (520, 1150, 1.1)),
    (["r1"], 0.4, read_it, lambda t: (420, 1080, 1.7)),
    (["m2"], 0.4, mia_looks, lambda t: (540, 1050, 1.5)),
    (["n6"], 0.4, hot, lambda t: (480, 1250, 1.5)),
    (["l1"], 0.3, keep(), lambda t: (400, 1150, 1.3)),
    (["r2"], 0.2, keep("rob"), lambda t: (330, 1150, 1.35)),
    (["l2"], 0.5, keep("lena"), lambda t: (380, 1150, 1.35)),
    (["n7"], 0.3, every_day, lambda t: (560, 1050, 1.1)),
    (["n8"], 1.6, together, lambda t: (545, 1150, 1.15 + 0.02 * t)),
]

def cues(st):
    # No laugh track, no music: the shop door at the start, the old dog snoring at the end.
    return [(sfx("doors"), st[1] + 0.1, 0.25), (sfx("snore"), st[15] + 1.0, 0.25)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s2e6.mp4", natural=NATURAL)
