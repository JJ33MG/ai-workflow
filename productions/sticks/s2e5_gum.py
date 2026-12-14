"""The Sticks S2E5 'I swallowed my gum. I thought I had seven years left.' (made 14 Dec; picked by Jarne 14 Dec,
LEARNINGS.md The Sticks).
Special moment: Finn swallows his chewing gum by accident. Big sister Mia tells him the old playground myth: swallowed
gum stays in your tummy for seven years ("It just sits there"). Finn, six, works it out: he has seven years left, and he
gets ready. He says goodbye to Biscuit ("You can have my bed, Biscuit. In seven years."), gives Mia his dinosaur cards
and Dad his best rock ("You'll know. In seven years."). At bedtime Mum sees the empty toy box, and he tells her about
the gum. Mum: gum doesn't stay seven years; it comes out in a day or two. "So I'm staying?" "You're staying. For a very,
very long time." The next morning Mia has already written her name on the dinosaur cards: "Fine. But I'm keeping the
T-rex."
The fact: the seven-years story is a myth; swallowed gum is not digested but passes through the body in a few days, like
other food that is not digested (what Mum says).
Meaning (Finn): big sisters know everything. Except that.
Season 2 rules (14 Dec): the moment belongs to the child; first spoken line is the event itself. Opening A/B test: this
episode starts on the scene at 0 s (no title card).
No laugh track, no music (Jarne, 1 Dec)."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *

DIR = "/tmp/claude-0/sticks/s2e5"
SOFA, SOFA2 = (176, 92, 82), (150, 74, 66)
DARK, FLOOR_DARK, MOON, LAMP = (52, 54, 86), (96, 80, 70), (250, 240, 200), (255, 222, 140)
GUM, ROCK, CARD = (246, 150, 190), (150, 150, 160), (96, 176, 96)

LINES = [
    ("n1", "N", "I swallowed my gum. By accident. And Mia said it stays in your tummy for seven years."),
    ("m1", "MIA", "Seven years, Finn. It just sits there."),
    ("n2", "N", "So I thought I had seven years left."),
    ("n3", "N", "I had to get ready. First, I said goodbye to Biscuit."),
    ("f1", "FINN", "You can have my bed, Biscuit. In seven years."),
    ("n4", "N", "I gave Mia my dinosaur cards. I gave Dad my best rock."),
    ("r1", "ROB", "Thanks, buddy. What's this for?"),
    ("f2", "FINN", "You'll know. In seven years."),
    ("n5", "N", "At bedtime, Mum saw my empty toy box. So I told her about the gum."),
    ("l1", "LENA", "Oh, sweetheart. Gum doesn't stay seven years. It comes out in a day or two."),
    ("f3", "FINN", "So I'm staying?"),
    ("l2", "LENA", "You're staying. For a very, very long time."),
    ("n6", "N", "The next morning, Mia had already written her name on my dinosaur cards."),
    ("m2", "MIA", "Fine. But I'm keeping the T-rex."),
    ("n7", "N", "Big sisters know everything. Except that."),
]
NATURAL = {
    "n1": [("I swallowed my gum.", 0.95, 0.2), ("By accident.", 0.95, 0.3), ("And Mia said it stays in your tummy for seven years.", 1.0, 0)],
    "n2": [("So I thought", 0.95, 0.15), ("I had seven years left.", 0.85, 0)],
    "n3": [("I had to get ready.", 1.0, 0.25), ("First, I said goodbye to Biscuit.", 0.95, 0)],
    "f1": [("You can have my bed, Biscuit.", 0.92, 0.3), ("In seven years.", 0.85, 0)],
    "n4": [("I gave Mia my dinosaur cards.", 1.05, 0.2), ("I gave Dad my best rock.", 1.0, 0)],
    "f2": [("You'll know.", 0.9, 0.3), ("In seven years.", 0.85, 0)],
    "n5": [("At bedtime, Mum saw my empty toy box.", 1.0, 0.3), ("So I told her about the gum.", 0.95, 0)],
    "f3": [("So I'm staying?", 0.85, 0)],
    "n6": [("The next morning,", 1.0, 0.15), ("Mia had already written her name on my dinosaur cards.", 1.05, 0)],
    "n7": [("Big sisters know everything.", 0.9, 0.45), ("Except that.", 0.85, 0)],
}

# ---------- places and props ----------

def living(d):
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=C["wall"])
    for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=C["wall2"])
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    d.rectangle([Q(0, 1340), Q(W, 1360)], fill=C["frame"], outline=INK, width=int(4 * S))
    d.rounded_rectangle([Q(620, 320), Q(940, 640)], radius=int(10 * S), fill=C["sky"], outline=INK, width=int(7 * S))
    ln(d, (780, 320), (780, 640), w=6); ln(d, (620, 480), (940, 480), w=6)
    d.rounded_rectangle([Q(140, 360), Q(420, 560)], radius=int(6 * S), fill=C["frame"], outline=INK, width=int(6 * S))
    for i, col in enumerate(("rob", "lena", "mia", "finn")):
        d.ellipse([Q(180 + i * 60, 430), Q(220 + i * 60, 470)], fill=C[col], outline=INK, width=int(3 * S))

def sofa(d, x0=90, x1=990):
    d.rounded_rectangle([Q(x0, 1020), Q(x1, 1250)], radius=int(40 * S), fill=SOFA2, outline=INK, width=int(7 * S))
    d.rounded_rectangle([Q(x0 - 30, 1180), Q(x1 + 30, 1400)], radius=int(40 * S), fill=SOFA, outline=INK, width=int(7 * S))

def seven(d, x, y, s=1.0, col=None):
    d.text(Q(x, y), "7", font=font("ExtraBold", 140 * s), fill=col or C["white"], anchor="mm", stroke_width=int(6 * S), stroke_fill=INK)

def card_box(d, x, y, name=False):
    d.rounded_rectangle([Q(x - 90, y - 60), Q(x + 90, y + 60)], radius=int(10 * S), fill=CARD, outline=INK, width=int(5 * S))
    d.text(Q(x, y - 22), "DINO", font=font("ExtraBold", 36), fill=C["white"], anchor="mm", stroke_width=int(2 * S), stroke_fill=INK)
    d.text(Q(x, y + 22), "CARDS", font=font("ExtraBold", 30), fill=C["white"], anchor="mm", stroke_width=int(2 * S), stroke_fill=INK)
    if name:
        d.rounded_rectangle([Q(x - 70, y + 70), Q(x + 70, y + 120)], radius=int(6 * S), fill=C["white"], outline=INK, width=int(3 * S))
        d.text(Q(x, y + 95), "MIA'S", font=font("ExtraBold", 34), fill=C["mia"], anchor="mm")

def rock(d, x, y, s=1.0):
    d.polygon([Q(x - 34 * s, y + 10 * s), Q(x - 20 * s, y - 22 * s), Q(x + 16 * s, y - 26 * s), Q(x + 36 * s, y + 4 * s), Q(x + 14 * s, y + 24 * s), Q(x - 22 * s, y + 22 * s)], fill=ROCK, outline=INK)
    d.ellipse([Q(x - 6 * s, y - 10 * s), Q(x + 4 * s, y)], fill=(200, 200, 210))

def bedroom(d, lamp=True):
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=DARK)
    d.rectangle([Q(0, 1350), Q(W, H)], fill=FLOOR_DARK)
    d.rounded_rectangle([Q(120, 300), Q(380, 600)], radius=int(10 * S), fill=(30, 34, 60), outline=INK, width=int(7 * S))
    ln(d, (250, 300), (250, 600), w=6); ln(d, (120, 450), (380, 450), w=6)
    d.ellipse([Q(290, 330), Q(350, 390)], fill=MOON)
    if lamp:
        d.polygon([Q(860, 900), Q(960, 900), Q(990, 1000), Q(830, 1000)], fill=LAMP, outline=INK)
        ln(d, (910, 1000), (910, 1160), w=7)
        d.rectangle([Q(840, 1160), Q(980, 1350)], fill=C["wood"], outline=INK, width=int(5 * S))
        d.ellipse([Q(700, 820), Q(1080, 1200)], fill=(80, 78, 100))
        d.polygon([Q(860, 900), Q(960, 900), Q(990, 1000), Q(830, 1000)], fill=LAMP, outline=INK)
        ln(d, (910, 1000), (910, 1160), w=7)
        d.rectangle([Q(840, 1160), Q(980, 1350)], fill=C["wood"], outline=INK, width=int(5 * S))

def toy_box(d, x, y, empty=True):
    d.rectangle([Q(x - 110, y - 120), Q(x + 110, y)], fill=(80, 150, 220), outline=INK, width=int(6 * S))
    d.polygon([Q(x - 110, y - 120), Q(x - 80, y - 200), Q(x + 140, y - 200), Q(x + 110, y - 120)], fill=(110, 170, 230), outline=INK)
    d.text(Q(x, y - 60), "TOYS", font=font("ExtraBold", 44), fill=C["white"], anchor="mm", stroke_width=int(2 * S), stroke_fill=INK)
    if not empty: d.ellipse([Q(x - 40, y - 160), Q(x + 10, y - 110)], fill=C["red"], outline=INK)

def bed(d, finn_mood="worried", sit=False, mum=False, hug=False, closed=False):
    d.rounded_rectangle([Q(90, 1150), Q(700, 1330)], radius=int(20 * S), fill=(240, 236, 226), outline=INK, width=int(7 * S))
    d.rounded_rectangle([Q(90, 1110), Q(190, 1330)], radius=int(16 * S), fill=C["wood"], outline=INK, width=int(6 * S))
    d.rounded_rectangle([Q(140, 1090), Q(330, 1180)], radius=int(30 * S), fill=C["white"], outline=INK, width=int(5 * S))
    if mum:
        person(d, (560, 1300), "lena", mood="happy" if hug else "neutral", flip=-1, pose={"ls": 80, "le": 60, "lh": -80, "lk": 80, "rh": -70, "rk": 80} if hug else {"lh": -80, "lk": 80, "rh": -70, "rk": 80, "ls": 30, "le": 30})
    if sit:
        d.rounded_rectangle([Q(220, 1030), Q(300, 1180)], radius=int(18 * S), fill=C["finn"], outline=INK, width=int(5 * S))
        x, y, r = 260, 975, 40
        d.ellipse([Q(x - r, y - r), Q(x + r, y + r)], fill=SKIN, outline=INK, width=int(6 * S))
        for kk in (-12, 0, 12): ln(d, (x + kk, y - r + 2), (x + kk * 1.4 + 5, y - r - 18), w=5)
        face(d, (x, y), r, finn_mood)
    d.rounded_rectangle([Q(200, 1150), Q(690, 1220)], radius=int(20 * S), fill=C["finn"], outline=INK, width=int(5 * S))

# ---------- scenes ----------

def gulp(d, t):
    """The event: on the sofa, Finn's eyes go wide, hand on his throat; GULP. Mia next to him on her phone."""
    living(d); sofa(d)
    m = person(d, (330, 1250), "mia", mood="neutral", scale=0.9, pose={"lh": 80, "lk": -80, "rh": 70, "rk": -70, "ls": 100, "le": 80})
    d.rounded_rectangle([Q(m["l"][0] - 16, m["l"][1] - 46), Q(m["l"][0] + 16, m["l"][1] + 6)], radius=int(6 * S), fill=INK)
    f = person(d, (640, 1270), "finn", mood="surprised" if t > 0.5 else "happy", scale=0.62, flip=-1, pose={"lh": 80, "lk": -80, "rh": 70, "rk": -70, "ls": 150, "le": 100})
    hx, hy = f["head"]
    if t < 0.5: d.ellipse([Q(hx - 18, hy + 4), Q(hx + 2, hy + 24)], fill=GUM, outline=INK, width=int(3 * S))
    else: d.text(Q(hx + 40, hy - 140), "GULP", font=font("ExtraBold", 80), fill=C["white"], anchor="mm", stroke_width=int(6 * S), stroke_fill=INK)

def mia_myth(d, t):
    """Mia turns to him, very serious, seven fingers up."""
    living(d); sofa(d)
    m = person(d, (380, 1250), "mia", mood="neutral", scale=0.9, pose={"lh": 80, "lk": -80, "rh": 70, "rk": -70, "ls": 150, "le": 20, "rs": -150, "re": -20})
    for k in ("l", "r"):
        x, y = m[k]
        for j in range(5 if k == "l" else 2): ln(d, (x, y), (x - 16 + j * 9, y - 30), w=4)
    seven(d, 380, 720, s=1.0)
    person(d, (700, 1270), "finn", mood="worried", scale=0.62, flip=-1, pose={"lh": 80, "lk": -80, "rh": 70, "rk": -70})

def counting(d, t):
    """Finn alone, counting on his fingers, a big 7 over his head, the years going by."""
    living(d)
    f = person(d, (540, 1400), "finn", mood="worried", scale=0.62, pose={"ls": 110, "le": 60, "rs": -110, "re": -60})
    n = min(7, 1 + int(t * 2.6))
    for i in range(n):
        a = math.pi + i * math.pi / 6
        x, y = 540 + 260 * math.cos(a), 900 + 200 * math.sin(a)
        d.ellipse([Q(x - 40, y - 40), Q(x + 40, y + 40)], fill=C["white"], outline=INK, width=int(5 * S))
        d.text(Q(x, y), str(i + 1), font=font("ExtraBold", 50), fill=INK, anchor="mm")
    if n == 7: d.text(Q(540, 560), "YEARS", font=font("ExtraBold", 80), fill=C["white"], anchor="mm", stroke_width=int(6 * S), stroke_fill=INK)

def goodbye_biscuit(talk=False):
    """Finn kneeling by Biscuit's basket, a hand on the old dog's head."""
    def draw(d, t):
        living(d)
        d.ellipse([Q(420, 1420), Q(940, 1640)], fill=(120, 84, 60), outline=INK, width=int(7 * S))
        d.ellipse([Q(460, 1440), Q(900, 1600)], fill=(220, 190, 150))
        dog(d, 560, 1600, flip=1, sleep=False)
        person(d, (430, 1515), "finn", mood="worried" if not talk else "neutral", scale=0.62, pose={"lh": 60, "lk": -150, "rh": 50, "rk": -140, "ls": 25, "le": 0})
        if talk:
            for k in range(2): d.text(Q(700 + k * 40, 1340 - k * 40), "?", font=font("ExtraBold", 50), fill=INK, anchor="mm")
    return draw

def give_cards(d, t):
    living(d)
    m = person(d, (720, 1340), "mia", mood="surprised", scale=0.9, flip=-1, pose={"ls": 70, "le": 30})
    f = person(d, (400, 1400), "finn", mood="neutral", scale=0.62, pose={"ls": 80, "le": 10})
    k = ease(t / 1.4)
    card_box(d, 470 + 160 * k, 1130)

def give_rock(talk=None):
    def draw(d, t):
        living(d); sofa(d, 300, 990)
        r = person(d, (720, 1250), "rob", mood="happy" if talk != "finn" else "neutral", flip=-1, pose={"lh": -80, "lk": 80, "rh": -70, "rk": 80, "ls": 60, "le": 70})
        rock(d, r["l"][0], r["l"][1] - 20, s=1.1)
        person(d, (330, 1410), "finn", mood="neutral" if talk == "finn" else "worried", scale=0.62, pose={"ls": 20, "le": 10})
    return draw

def bedtime(d, t):
    bedroom(d)
    toy_box(d, 820, 1520)
    bed(d, sit=True, mum=True, finn_mood="worried")

def talk_bed(mood="worried", hug=False):
    def draw(d, t):
        bedroom(d)
        bed(d, sit=True, mum=True, hug=hug, finn_mood=mood)
    return draw

def morning(talk=False):
    """The next morning: Mia with the card box, MIA'S written on it, a T-rex card in her hand."""
    def draw(d, t):
        living(d)
        m = person(d, (620, 1340), "mia", mood="happy" if talk else "neutral", scale=0.9, flip=-1, pose={"ls": 60, "le": 40, "rs": -120, "re": -20})
        card_box(d, 760, 1180, name=True)
        if talk:
            x, y = m["r"]
            d.rounded_rectangle([Q(x - 40, y - 60), Q(x + 40, y + 50)], radius=int(6 * S), fill=C["white"], outline=INK, width=int(4 * S))
            d.text(Q(x, y - 5), "T", font=font("ExtraBold", 60), fill=CARD, anchor="mm", stroke_width=int(2 * S), stroke_fill=INK)
        person(d, (300, 1400), "finn", mood="neutral", scale=0.62, pose={"ls": 50, "le": 30})
    return draw

def together(d, t):
    """Last shot: Finn and Mia on the sofa with the cards between them, Biscuit asleep on the floor."""
    living(d); sofa(d)
    person(d, (380, 1250), "mia", mood="happy", scale=0.9, pose={"lh": 80, "lk": -80, "rh": 70, "rk": -70, "ls": 70, "le": 50})
    person(d, (640, 1270), "finn", mood="happy", scale=0.62, flip=-1, pose={"lh": 80, "lk": -80, "rh": 70, "rk": -70, "ls": 70, "le": 40})
    for i in range(3):
        x = 470 + i * 40
        d.rounded_rectangle([Q(x - 26, 1100 + i * 6), Q(x + 26, 1170 + i * 6)], radius=int(5 * S), fill=C["white"], outline=INK, width=int(3 * S))
        d.ellipse([Q(x - 12, 1120 + i * 6), Q(x + 12, 1144 + i * 6)], fill=CARD)
    dog(d, 820, 1620, flip=-1, sleep=True)

SHOTS = [
    (["n1"], 0.3, gulp, lambda t: (520, 1050, 1.3)),
    (["m1"], 0.4, mia_myth, lambda t: (520, 1000, 1.25)),
    (["n2"], 0.8, counting, None),
    (["n3"], 0.2, goodbye_biscuit(), lambda t: (560, 1350, 1.4)),
    (["f1"], 0.6, goodbye_biscuit(talk=True), lambda t: (560, 1380, 1.6)),
    (["n4"], 0.2, give_cards, lambda t: (560, 1150, 1.2)),
    (["r1"], 0.2, give_rock(), lambda t: (540, 1150, 1.3)),
    (["f2"], 0.6, give_rock("finn"), lambda t: (500, 1150, 1.35)),
    (["n5"], 0.4, bedtime, lambda t: (540, 1150, 1.15)),
    (["l1"], 0.3, talk_bed("worried"), lambda t: (420, 1050, 1.5)),
    (["f3"], 0.4, talk_bed("worried"), lambda t: (400, 1050, 1.6)),
    (["l2"], 0.6, talk_bed("happy", hug=True), lambda t: (420, 1050, 1.5)),
    (["n6"], 0.2, morning(), lambda t: (540, 1150, 1.2)),
    (["m2"], 0.5, morning(talk=True), lambda t: (600, 1150, 1.35)),
    (["n7"], 1.6, together, lambda t: (540, 1150, 1.15 + 0.02 * t)),
]

def cues(st):
    # No laugh track, no music: the snore of the old dog at the end, the morning birds.
    return [(sfx("birds"), st[12], 0.25), (sfx("snore"), st[14] + 0.8, 0.25)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s2e5.mp4", natural=NATURAL)
