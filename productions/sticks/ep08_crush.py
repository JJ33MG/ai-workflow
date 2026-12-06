"""The Sticks S1E8 'The First Crush' (series bible: Mia's first crush, the storyline that starts small; made 6 Dec).
Special moment: Mia (15) falls in love for the first time. She smiles at her phone, which she never does, and fills her
sketchbook with the same boy, over and over.
Middle: Finn investigates like a detective (magnifying glass, a list of clues) and gets thrown out. Dad says he will
handle it like a cool dad, and fails badly: "So... is he... tall?" Mia's door closes. Very loud.
Kern: everyone is shy the first time, even dads.
Afloop: Mum says nothing and asks nothing. She quietly gives Mia an old letter: Dad's first love letter to Mum, written
when he was sixteen, never sent; she found it years later in a box in the attic. "Dear Lena. I like your hair. And your
face. And also your bike." Mia laughs, out loud, for the first time in weeks. "He was so scared of me. He still is,
a little." The last picture in her sketchbook: Dad at sixteen, blushing.
Meaning (Finn): everybody is shy the first time. Even dads. Especially dads.
No laugh track (Jarne, 1 Dec): Mia's laugh is only seen, the sound is just Finn sneaking and her door, twice."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *

DIR = "/tmp/claude-0/sticks/e8"
PAPER, OLD = (252, 250, 244), (236, 214, 160)
ROOM, ROOM2 = (226, 214, 236), (214, 200, 228)  # Mia's room: soft lilac walls

LINES = [
    ("n1", "N", "Everybody is shy the first time they fall in love. Even the people who say they're not."),
    ("n2", "N", "Mia is fifteen. For weeks, she smiled at her phone. Mia never smiles."),
    ("n3", "N", "And in her sketchbook, she drew the same boy. Again. And again. And again."),
    ("n4", "N", "So I became a detective."),
    ("f1", "FINN", "Clue one. Curly hair. Clue two. Mia is happy. Very suspicious."),
    ("m1", "MIA", "Finn! Out of my room!"),
    ("n5", "N", "I told Dad. Dad said he'd handle it. Like a cool dad."),
    ("r1", "ROB", "So, Mia. I hear there's a... boy."),
    ("m2", "MIA", "Dad. No."),
    ("r2", "ROB", "Is he... tall?"),
    ("n6", "N", "Mia went to her room and closed the door. Very loud."),
    ("r3", "ROB", "I think that went well."),
    ("n7", "N", "That night, Mum didn't ask anything. She just gave Mia an old letter."),
    ("n8", "N", "Dad's first love letter to Mum. He was sixteen, and never dared to send it. Mum found it years later, in the attic."),
    ("m3", "MIA", "Dear Lena. I like your hair. And your face. And also your bike."),
    ("n9", "N", "And Mia laughed. Out loud. For the first time in weeks."),
    ("l1", "LENA", "He was so scared of me. He still is, a little."),
    ("n11", "N", "I think everybody is shy the first time. Even dads. Especially dads."),
]

# ---------- props ----------
def boy_face(d, x, y, r=40, w=4):
    """Mia's drawing of the boy: a round head, curly hair, a shy smile. Always the same."""
    d.ellipse([Q(x - r, y - r), Q(x + r, y + r)], outline=INK, width=int(w * S))
    for k in range(5):
        cx = x - r * 0.8 + k * r * 0.4
        d.arc([Q(cx - r * 0.28, y - r * 1.15), Q(cx + r * 0.28, y - r * 0.6)], 160, 380, fill=INK, width=int(w * S))
    for dx in (-0.35, 0.35): d.ellipse([Q(x + dx * r - 3, y - r * 0.15 - 3), Q(x + dx * r + 3, y - r * 0.15 + 3)], fill=INK)
    d.arc([Q(x - r * 0.35, y + r * 0.05), Q(x + r * 0.35, y + r * 0.5)], 20, 160, fill=INK, width=int(w * S))

def heart(d, x, y, s=14, col=(226, 90, 120)):
    d.ellipse([Q(x - s, y - s), Q(x, y)], fill=col); d.ellipse([Q(x, y - s), Q(x + s, y)], fill=col)
    d.polygon([Q(x - s, y - s / 2), Q(x + s, y - s / 2), Q(x, y + s)], fill=col)

def phone(d, hand, glow=True):
    x, y = hand
    d.rounded_rectangle([Q(x - 16, y - 46), Q(x + 16, y + 6)], radius=int(6 * S), fill=(170, 200, 255) if glow else INK, outline=INK, width=int(4 * S))

def mia_room(d, door=True):
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=ROOM)
    for x in range(0, W, 120): d.rectangle([Q(x, 0), Q(x + 60, 1350)], fill=ROOM2)
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    for x in range(-40, W, 160): d.line([Q(x, 1350), Q(x - 120, H)], fill=C["floor2"], width=int(4 * S))
    d.rectangle([Q(0, 1340), Q(W, 1360)], fill=C["frame"], outline=INK, width=int(4 * S))
    # window and a poster with a star
    d.rounded_rectangle([Q(120, 360), Q(420, 680)], radius=int(10 * S), fill=C["sky"], outline=INK, width=int(7 * S))
    ln(d, (270, 360), (270, 680), w=6); ln(d, (120, 520), (420, 520), w=6)
    d.rounded_rectangle([Q(520, 380), Q(700, 620)], radius=int(6 * S), fill=C["mia"], outline=INK, width=int(6 * S))
    d.regular_polygon((Q(610, 500)[0], Q(610, 500)[1], 60 * S), 5, rotation=18, fill=(250, 220, 120), outline=INK)
    if door:  # her door, open
        d.rectangle([Q(800, 640), Q(1040, 1350)], fill=(250, 236, 200), outline=INK, width=int(7 * S))
        d.polygon([Q(800, 640), Q(860, 680), Q(860, 1310), Q(800, 1350)], fill=C["door"], outline=INK)

def bed(d, x=60, y=1150, w=620):
    d.rounded_rectangle([Q(x, y), Q(x + w, y + 190)], radius=int(20 * S), fill=(240, 236, 226), outline=INK, width=int(7 * S))
    d.rounded_rectangle([Q(x, y - 60), Q(x + 90, y + 190)], radius=int(16 * S), fill=C["wood"], outline=INK, width=int(6 * S))
    d.rounded_rectangle([Q(x + 90, y + 20), Q(x + w, y + 120)], radius=int(16 * S), fill=C["mia"], outline=INK, width=int(5 * S))

SIT = {"lh": 95, "lk": -95, "rh": 85, "rk": -85}

# ---------- scenes ----------
def phone_smile(d, t):
    """Mia on her bed, smiling at her phone; small hearts drift up from it."""
    mia_room(d)
    bed(d)
    m = person(d, (420, 1200), "mia", mood="happy", scale=0.9, pose={**SIT, "ls": 120, "le": 50})
    phone(d, m["l"])
    for k in range(3):
        p = (t * 0.6 + k / 3) % 1.0
        heart(d, m["l"][0] + 40 + 30 * math.sin(p * 6 + k), m["l"][1] - 70 - p * 260, s=12 + 6 * (1 - p))

def sketchbook(d, t):
    """The sketchbook, open: the same curly-haired boy, again and again."""
    d.rectangle([Q(0, 0), Q(W, H)], fill=C["wood"])
    d.rounded_rectangle([Q(70, 470), Q(1010, 1450)], radius=int(16 * S), fill=PAPER, outline=INK, width=int(8 * S))
    ln(d, (540, 480), (540, 1440), w=5, fill=(200, 196, 186))
    spots = [(x, y) for page in ((210, 400), (680, 870)) for y in (640, 840, 1040, 1240) for x in page]
    n = 1 + int(t / 0.22)
    for i, (x, y) in enumerate(spots[:n]):
        boy_face(d, x + (10 if i % 2 else -10), y, r=66 if i % 3 else 60, w=5)
    if n > 16: heart(d, 940, 1400, s=22)
    ln(d, (760, 1500), (900, 1380), w=12, fill=C["finn"])  # her pencil
    d.polygon([Q(900, 1380), Q(918, 1356), Q(928, 1376)], fill=INK)

def detective(clue=0, caught=False):
    """Finn in Mia's doorway with a magnifying glass and his list of clues."""
    def draw(d, t):
        mia_room(d)
        bed(d)
        m = person(d, (380, 1200), "mia", mood="annoyed" if caught else "happy", scale=0.9, flip=1 if caught else -1,
                   pose={**SIT, "ls": 150 if caught else 120, "le": 10 if caught else 50})
        if not caught: phone(d, m["l"])
        # the sketchbook on the bed
        d.rounded_rectangle([Q(520, 1110), Q(650, 1160)], radius=int(5 * S), fill=PAPER, outline=INK, width=int(4 * S))
        boy_face(d, 585, 1134, r=14, w=2)
        sneak = 0 if caught else 30 * math.sin(t * 3)
        f = person(d, (900 + sneak, 1370), "finn", mood="worried" if caught else "neutral", scale=0.62, flip=-1, pose={"ls": 100, "le": 40})
        hx, hy = f["l"]
        ln(d, (hx, hy), (hx - 30, hy - 30), w=8, fill=C["wood"])
        d.ellipse([Q(hx - 80, hy - 80), Q(hx - 20, hy - 20)], fill=(210, 236, 250), outline=INK, width=int(6 * S))
        if clue:  # his notebook of clues
            d.rounded_rectangle([Q(700, 160), Q(1020, 470)], radius=int(10 * S), fill=PAPER, outline=INK, width=int(6 * S))
            d.text(Q(860, 205), "CLUES", font=font("ExtraBold", 44), fill=INK, anchor="mm")
            if t > 0.3 or clue > 1: d.text(Q(730, 290), "1. curly hair", font=font("Bold", 34), fill=INK, anchor="lm")
            if t > 2.0 or clue > 1: d.text(Q(730, 360), "2. Mia happy", font=font("Bold", 34), fill=INK, anchor="lm")
            if t > 3.2 or clue > 1: d.text(Q(730, 430), "?!", font=font("ExtraBold", 40), fill=C["red"], anchor="lm")
        if caught:
            d.text(Q(560, 860), "OUT!", font=font("ExtraBold", 80), fill=C["red"], anchor="mm", stroke_width=int(4 * S), stroke_fill=INK)
    return draw

def kitchen(focus=None):
    """The kitchen table: Dad trying to be cool, Mia on her phone, Finn and Mum watching."""
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, 1350)], fill=C["wall"])
        for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=C["wall2"])
        d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
        d.rectangle([Q(0, 1340), Q(W, 1360)], fill=C["frame"], outline=INK, width=int(4 * S))
        # cupboards and a fridge with a drawing
        d.rounded_rectangle([Q(60, 300), Q(460, 520)], radius=int(10 * S), fill=C["frame"], outline=INK, width=int(6 * S))
        ln(d, (260, 300), (260, 520), w=5)
        d.rounded_rectangle([Q(840, 520), Q(1040, 1345)], radius=int(16 * S), fill=(236, 240, 244), outline=INK, width=int(6 * S))
        ln(d, (840, 820), (1040, 820), w=5)
        # the table
        d.rounded_rectangle([Q(160, 1170), Q(820, 1225)], radius=int(12 * S), fill=C["wood"], outline=INK, width=int(7 * S))
        d.rectangle([Q(200, 1225), Q(230, 1440)], fill=C["wood"], outline=INK); d.rectangle([Q(750, 1225), Q(780, 1440)], fill=C["wood"], outline=INK)
        rmood = "happy" if focus == "rob1" else "worried" if focus in ("rob2", "mia2") else "happy" if focus == "rob3" else "neutral"
        lean = 8 * math.sin(t * 2) if focus == "rob2" else 0
        r = person(d, (300 + lean, 1250), "rob", mood=rmood, pose={"ls": 70, "le": 70} if focus != "rob3" else {"ls": 160, "le": -10})
        if focus == "rob3":  # thumbs up
            d.ellipse([Q(r["l"][0] - 14, r["l"][1] - 14), Q(r["l"][0] + 14, r["l"][1] + 14)], fill=SKIN, outline=INK, width=int(4 * S))
            ln(d, (r["l"][0], r["l"][1] - 10), (r["l"][0], r["l"][1] - 36), w=8)
        d.rounded_rectangle([Q(380, 1130), Q(420, 1170)], radius=int(5 * S), fill=C["white"], outline=INK, width=int(4 * S))  # his coffee
        if focus != "rob3":
            m = person(d, (680, 1250), "mia", mood="annoyed" if focus in ("mia2", "rob2") else "neutral", scale=0.9, flip=-1, pose={"ls": 110, "le": 50})
            phone(d, m["l"], glow=True)
        else:  # her empty chair
            d.rounded_rectangle([Q(640, 1060), Q(720, 1250)], radius=int(10 * S), fill=C["wood"], outline=INK, width=int(5 * S))
        f = person(d, (960, 1385), "finn", mood="surprised" if focus == "rob2" else "happy", scale=0.62, flip=-1)
        dog(d, 560, 1600, flip=-1)
        if focus == "rob2":
            d.text(Q(300, 820), "tall?", font=font("ExtraBold", 60), fill=C["rob"], anchor="mm", stroke_width=int(3 * S), stroke_fill=INK)
            for k in range(3): ln(d, (360 + k * 26, 900), (370 + k * 26, 930), w=6, fill=(120, 170, 230))  # sweat drops
    return draw

def slam(d, t):
    """The hall upstairs: Mia's door shut, a sign on it. Dad alone at the bottom of the stairs."""
    hallway(d, t)
    d.rectangle([Q(760, 640), Q(1010, 1350)], fill=C["mia"], outline=INK, width=int(7 * S))  # her door, painted purple
    d.ellipse([Q(785, 980), Q(805, 1000)], fill=(240, 200, 90), outline=INK, width=int(3 * S))
    d.rounded_rectangle([Q(800, 760), Q(970, 860)], radius=int(8 * S), fill=PAPER, outline=INK, width=int(5 * S))
    d.text(Q(885, 810), "KEEP OUT", font=font("ExtraBold", 32), fill=C["red"], anchor="mm")
    if t < 0.6:
        for k in range(3): ln(d, (740 - k * 20, 700 + k * 200), (700 - k * 20, 690 + k * 200), w=7)  # bang lines
    person(d, (380, 1330), "rob", mood="worried", flip=1)
    dog(d, 150, 1560, flip=1)

def knock(d, t):
    """Evening: Mum at Mia's door with an old envelope behind her back."""
    mia_room(d)
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=(150, 140, 180))
    d.rectangle([Q(120, 360), Q(420, 680)], fill=(60, 66, 110), outline=INK, width=int(7 * S))
    d.ellipse([Q(330, 400), Q(390, 460)], fill=(250, 240, 200))
    bed(d)
    m = person(d, (380, 1200), "mia", mood="tired", scale=0.9, pose=SIT)
    l = person(d, (720, 1330), "lena", mood="happy" if t > 1.2 else "neutral", flip=-1, pose={"ls": 80 if t > 1.2 else 10, "le": 50 if t > 1.2 else 10})
    x, y = l["l"]
    d.rounded_rectangle([Q(x - 50, y - 34), Q(x + 30, y + 20)], radius=int(4 * S), fill=OLD, outline=INK, width=int(4 * S))
    ln(d, (x - 50, y - 34), (x - 10, y - 4), w=3); ln(d, (x + 30, y - 34), (x - 10, y - 4), w=3)

def letter(d, t):
    """The letter itself: old paper, a boy's handwriting, crossed-out words, and no stamp."""
    d.rectangle([Q(0, 0), Q(W, H)], fill=(120, 96, 150))
    d.polygon([Q(110, 380), Q(990, 340), Q(1010, 1430), Q(90, 1460)], fill=OLD, outline=INK)
    for k in range(9): ln(d, (150, 560 + k * 92), (950, 548 + k * 92), w=2, fill=(200, 176, 130))
    hand = font("Bold", 52)
    d.text(Q(170, 470), "Dear Lena,", font=hand, fill=(40, 50, 110), anchor="lm")
    rows = ["I like your hair.", "And your face.", "And also your bike.", "", "From Rob", "(age 16)"]
    for k, row in enumerate(rows):
        if t > 0.6 + 0.7 * k: d.text(Q(180, 600 + k * 92), row, font=font("Medium", 46), fill=(40, 50, 110), anchor="lm")
    # crossed-out tries
    d.text(Q(560, 470), "beautif", font=font("Medium", 42), fill=(40, 50, 110), anchor="lm")
    ln(d, (550, 470), (740, 466), w=6, fill=(40, 50, 110))
    d.text(Q(540, 1230), "NEVER SENT", font=font("ExtraBold", 52), fill=C["red"], anchor="mm")
    heart(d, 860, 1110, s=26, col=(200, 80, 100))

def laugh(talk=None):
    """Mia laughing out loud on her bed, the letter in her hands; Mum beside her."""
    def draw(d, t):
        mia_room(d)
        d.rectangle([Q(0, 0), Q(W, 1350)], fill=(150, 140, 180))
        d.rectangle([Q(120, 360), Q(420, 680)], fill=(60, 66, 110), outline=INK, width=int(7 * S))
        d.ellipse([Q(330, 400), Q(390, 460)], fill=(250, 240, 200))
        bed(d)
        bounce = 6 * abs(math.sin(t * 9)) if talk != "lena" else 0
        m = person(d, (330, 1200 - bounce), "mia", mood="happy", scale=0.9, pose={**SIT, "ls": 100, "le": 60})
        x, y = m["l"]
        d.polygon([Q(x - 30, y - 70), Q(x + 50, y - 74), Q(x + 54, y + 10), Q(x - 26, y + 14)], fill=OLD, outline=INK)
        person(d, (590, 1200), "lena", mood="happy", flip=-1, pose=SIT)
        if talk != "lena":
            for k, (dx, dy) in enumerate(((-90, -330), (60, -380), (150, -300))):
                if int(t * 4 + k) % 3: d.text(Q(330 + dx, 1200 + dy), "ha", font=font("ExtraBold", 50), fill=C["mia"], anchor="mm", stroke_width=int(3 * S), stroke_fill=INK)
    return draw

def ending(d, t):
    """The sketchbook on Mia's desk, the old letter tucked inside: a new drawing next to the boy, Dad at sixteen, in his cap."""
    d.rectangle([Q(0, 0), Q(W, H)], fill=C["wood"])
    d.rounded_rectangle([Q(70, 470), Q(1010, 1450)], radius=int(16 * S), fill=PAPER, outline=INK, width=int(8 * S))
    ln(d, (540, 480), (540, 1440), w=5, fill=(200, 196, 186))
    boy_face(d, 300, 900, r=110, w=6)
    d.text(Q(300, 1110), "him", font=font("Bold", 44), fill=INK, anchor="mm")
    # Dad at sixteen, drawn by Mia: same round head, his cap, a very nervous face
    k = ease(t / 1.5)
    x, y, r = 780, 900, 110
    d.ellipse([Q(x - r, y - r), Q(x + r, y + r)], outline=INK, width=int(6 * S))
    d.chord([Q(x - r - 2, y - r - 4), Q(x + r + 2, y + r * 0.2)], 180, 360, fill=C["rob"], outline=INK, width=int(5 * S))
    face(d, (x, y), r * 0.9, "worried")
    d.text(Q(780, 1110), "Dad, 16", font=font("Bold", 44), fill=INK, anchor="mm")
    if k > 0.5:
        for dx in (-70, 70): ln(d, (x + dx, y + 40), (x + dx + 10, y + 70), w=6, fill=(230, 120, 120))  # blushing
    d.polygon([Q(560, 1200), Q(980, 1190), Q(990, 1420), Q(570, 1430)], fill=OLD, outline=INK)
    d.text(Q(780, 1300), "Dear Lena...", font=font("Medium", 42), fill=(40, 50, 110), anchor="mm")

SHOTS = [
    ([], 2.0, title_card(8, "The First Crush"), None),
    (["n1"], 0.3, phone_smile, lambda t: (400, 1050, 1.3)),
    (["n2"], 0.3, phone_smile, lambda t: (420, 1000, 1.6 + 0.02 * t)),
    (["n3"], 0.5, sketchbook, lambda t: (540, 960, 1.05)),
    (["n4"], 0.3, detective(), lambda t: (800, 1150, 1.7)),
    (["f1"], 0.3, detective(clue=1), None),
    (["m1"], 0.5, detective(caught=True), lambda t: (600, 1080, 1.3)),
    (["n5"], 0.3, kitchen(), lambda t: (600, 1150, 1.25)),
    (["r1"], 0.3, kitchen("rob1"), lambda t: (360, 1080, 1.7)),
    (["m2"], 0.3, kitchen("mia2"), lambda t: (650, 1080, 1.8)),
    (["r2"], 0.6, kitchen("rob2"), lambda t: (380, 1000, 1.6)),
    (["n6"], 0.3, slam, lambda t: (620, 1050, 1.3)),
    (["r3"], 0.3, kitchen("rob3"), lambda t: (360, 1080, 1.7)),
    (["n7"], 0.3, knock, lambda t: (560, 1080, 1.3)),
    (["n8"], 0.3, letter, lambda t: (550, 900, 1.05)),
    (["m3"], 0.3, letter, lambda t: (540, 860, 1.15)),
    (["n9"], 0.6, laugh(), lambda t: (440, 1050, 1.5)),
    (["l1"], 0.3, laugh("lena"), lambda t: (520, 1060, 1.6)),
    (["n11"], 1.4, ending, lambda t: (540, 960, 1.05 + 0.03 * t)),
]

def cues(st):
    # No laugh track: Finn sneaking, Mia's door, the knock (doors) at night.
    return [(sfx("run"), st[4] + 0.2, 0.3), (sfx("doors"), st[11] + 0.1, 0.5), (sfx("doors"), st[13] + 0.2, 0.3)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s1e8.mp4")
