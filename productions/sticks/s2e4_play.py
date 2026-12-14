"""The Sticks S2E4 'I forgot my one line in the school play' (made 14 Dec; picked by Jarne 14 Dec, LEARNINGS.md The Sticks).
Special moment: Finn is a tree in the school play, a tree with one line: "Look! The sun is coming up!" He practised it at
breakfast, in the bath and to Biscuit, and every night on the phone to Grandma (Rob's mum, from S1E11). Grandma sits in
the front row. His turn comes, everybody looks at the tree, and his head goes empty, like a box. "Um..." Then, from the
front row, very loud: Grandma says his line. Finn says it after her, the cardboard sun comes up, and everybody claps,
for him and a little bit for Grandma. Dad: "Mum, you're not allowed to say the lines." Grandma (never wrong, S1E11):
"I didn't say it. I helped."
Meaning (Finn): if you forget your line, it's OK. A family remembers your lines for you.
Season 2 rules (14 Dec): the moment belongs to the child; first spoken line is the event itself. Opening A/B test: this
episode KEEPS the 2 s title card (episodes 2 and 4 keep it, 1, 3 and 5 start on the scene).
No laugh track, no music (Jarne, 1 Dec)."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *
from sticks_kit import VOICES

DIR = "/tmp/claude-0/sticks/s2e4"
# Grandma, exactly as in S1E11: rose cardigan, grey bun, round glasses; an older, slower, lower voice.
C["gran"] = (206, 96, 128)
VOICES["GRAN"] = ("af_sarah", 0.92, 0.9)
C["tree"] = (150, 104, 70)
C["kid1"], C["kid2"] = (80, 150, 220), (236, 120, 150)
GREY, LEAVES, LEAVES2 = (196, 196, 200), (96, 170, 90), (76, 140, 70)
HALL, HALL2, CURTAIN, CURTAIN2 = (52, 46, 64), (70, 62, 84), (176, 50, 60), (146, 36, 48)
SPOT, SUN = (255, 246, 210), (250, 200, 60)

LINES = [
    ("n1", "N", "I forgot my one line in the school play. I was a tree. A tree with one line."),
    ("n2", "N", "My line was: Look! The sun is coming up! I practised it at breakfast. In the bath. To Biscuit."),
    ("n3", "N", "Grandma came to watch. She sat in the front row."),
    ("n4", "N", "Then it was my turn. Everybody looked at the tree."),
    ("n5", "N", "And my head went empty. Like a box."),
    ("f1", "FINN", "Um..."),
    ("n6", "N", "Then somebody in the front row said it. Very loud."),
    ("g1", "GRAN", "Look! The sun is coming up!"),
    ("n7", "N", "It was Grandma. She knew my line. I said it to her on the phone. Every night."),
    ("f2", "FINN", "Look! The sun is coming up!"),
    ("n8", "N", "Everybody clapped. For me. And a little bit for Grandma."),
    ("r1", "ROB", "Mum, you're not allowed to say the lines."),
    ("g2", "GRAN", "I didn't say it. I helped."),
    ("n9", "N", "If you forget your line, it's OK. A family remembers your lines for you."),
]
NATURAL = {
    "n1": [("I forgot my one line in the school play.", 0.95, 0.3), ("I was a tree.", 0.95, 0.2), ("A tree with one line.", 0.9, 0)],
    "n2": [("My line was: Look! The sun is coming up!", 1.0, 0.3), ("I practised it at breakfast.", 1.05, 0.1), ("In the bath.", 1.05, 0.1), ("To Biscuit.", 0.95, 0)],
    "n3": [("Grandma came to watch.", 1.0, 0.2), ("She sat in the front row.", 0.95, 0)],
    "n4": [("Then it was my turn.", 0.95, 0.25), ("Everybody looked at the tree.", 0.9, 0)],
    "n5": [("And my head went empty.", 0.85, 0.4), ("Like a box.", 0.85, 0)],
    "f1": [("Um...", 0.7, 0)],
    "n6": [("Then somebody in the front row said it.", 1.0, 0.25), ("Very loud.", 0.9, 0)],
    "n7": [("It was Grandma.", 0.95, 0.2), ("She knew my line.", 0.95, 0.25), ("I said it to her on the phone.", 1.0, 0.15), ("Every night.", 0.95, 0)],
    "f2": [("Look!", 1.0, 0.15), ("The sun is coming up!", 1.0, 0)],
    "n8": [("Everybody clapped.", 1.0, 0.2), ("For me.", 0.95, 0.25), ("And a little bit for Grandma.", 0.95, 0)],
    "n9": [("If you forget your line, it's OK.", 0.92, 0.4), ("A family remembers your lines for you.", 0.88, 0)],
}

# ---------- people ----------

def gran(d, hip, pose=None, mood="neutral", flip=1, scale=0.95, crossed=False):
    """Grandma (S1E11): rose cardigan, grey hair with a bun, round glasses."""
    p = {"ls": 8, "le": -98, "rs": -8, "re": 98} if crossed else pose
    info = person(d, hip, "gran", pose=p, mood=mood, flip=flip, scale=scale)
    hx, hy = info["head"]; r = 44 * (1.0 if scale >= 0.9 else 1.05)
    nx, ny = info["neck"]
    if crossed:
        k = scale; y = ny + 16 + 72 * k
        for a, b in (((nx - 34 * k, y + 2 * k), (nx + 40 * k, y - 8 * k)), ((nx + 34 * k, y + 2 * k), (nx - 40 * k, y - 8 * k))):
            ln(d, a, b, w=10); d.ellipse([Q(b[0] - 9, b[1] - 9), Q(b[0] + 9, b[1] + 9)], fill=SKIN, outline=INK, width=int(4 * S))
    for by in (40, 80, 120): d.ellipse([Q(nx - 5, ny + by * scale - 5), Q(nx + 5, ny + by * scale + 5)], fill=C["white"], outline=INK, width=int(2 * S))
    d.chord([Q(hx - r - 4, hy - r - 6), Q(hx + r + 4, hy - r * 0.3)], 180, 360, fill=GREY, outline=INK, width=int(4 * S))
    d.ellipse([Q(hx - 6 * flip - 24, hy - r - 38), Q(hx - 6 * flip + 24, hy - r + 4)], fill=GREY, outline=INK, width=int(4 * S))
    ex = hx + 6 * flip
    for dx in (-15, 15): d.ellipse([Q(ex + dx - 13, hy - 9 - 13), Q(ex + dx + 13, hy - 9 + 13)], outline=INK, width=int(3.5 * S))
    ln(d, (ex - 2, hy - 10), (ex + 2, hy - 10), w=3.5)
    return info

def tree_finn(d, hip, mood="neutral", arms_up=False, t=0.0, scale=0.62):
    """Finn in his tree costume: a brown trunk, a big round crown of leaves around his face, twig arms."""
    k = scale; hx, hy = hip[0], hip[1] - 150 * k - 46.2 - 6
    for a in range(10):
        ang = a * math.pi / 5 + 0.2
        cx, cy = hx + 78 * math.cos(ang), hy - 10 + 70 * math.sin(ang)
        d.ellipse([Q(cx - 46, cy - 46), Q(cx + 46, cy + 46)], fill=LEAVES if a % 2 else LEAVES2, outline=INK, width=int(4 * S))
    pose = {"ls": 150, "le": 25, "rs": -150, "re": -25} if arms_up else {"ls": 60, "le": 40, "rs": -60, "re": -40}
    sway = 4 * math.sin(t * 2)
    pose = {k_: v + (sway if k_ in ("ls", "rs") else 0) for k_, v in pose.items()}
    info = person(d, hip, "tree", mood=mood, scale=k, pose=pose)
    for key in ("l", "r"):
        x, y = info[key]
        for j in range(2): d.ellipse([Q(x - 16 + j * 14, y - 22 - j * 8), Q(x + 4 + j * 14, y - 4 - j * 8)], fill=LEAVES, outline=INK, width=int(3 * S))
    return info

def kid(d, hip, who, t=0.0, mood="happy"):
    """The other children in the play: a bunny (kid1) and a flower (kid2)."""
    info = person(d, hip, who, mood=mood, scale=0.6)
    hx, hy = info["head"]
    if who == "kid1":
        for side in (-1, 1): d.ellipse([Q(hx + side * 22 - 14, hy - 120), Q(hx + side * 22 + 14, hy - 30)], fill=C["white"], outline=INK, width=int(4 * S))
    else:
        for a in range(8):
            ang = a * math.pi / 4
            d.ellipse([Q(hx + 58 * math.cos(ang) - 20, hy + 58 * math.sin(ang) - 20), Q(hx + 58 * math.cos(ang) + 20, hy + 58 * math.sin(ang) + 20)], fill=(250, 214, 70), outline=INK, width=int(3 * S))
        person(d, hip, who, mood=mood, scale=0.6)
    return info

# ---------- places ----------

def stage(d, spot=None, sun_y=None):
    """The school hall stage: red curtains, a painted backdrop of hills, a cardboard sun on a string."""
    d.rectangle([Q(0, 0), Q(W, H)], fill=HALL)
    d.rectangle([Q(60, 260), Q(1020, 1360)], fill=(180, 214, 236))
    d.ellipse([Q(-100, 980), Q(600, 1500)], fill=(150, 200, 120), outline=INK, width=int(5 * S))
    d.ellipse([Q(400, 1020), Q(1200, 1560)], fill=(130, 186, 104), outline=INK, width=int(5 * S))
    sy = sun_y if sun_y is not None else 1180
    ln(d, (760, 260), (760, sy - 80), w=3)
    d.ellipse([Q(680, sy - 80), Q(840, sy + 80)], fill=SUN, outline=INK, width=int(6 * S))
    for a in range(10):
        ang = a * math.pi / 5
        ln(d, (760 + 95 * math.cos(ang), sy + 95 * math.sin(ang)), (760 + 125 * math.cos(ang), sy + 125 * math.sin(ang)), w=6, fill=SUN)
    d.rectangle([Q(0, 1360), Q(W, H)], fill=(150, 104, 70))
    for y in range(1400, H, 60): ln(d, (0, y), (W, y), w=3, fill=(130, 88, 58))
    for side in (0, 1):  # curtains
        x0, x1 = (0, 170) if side == 0 else (910, W)
        d.rectangle([Q(x0, 0), Q(x1, 1500)], fill=CURTAIN, outline=INK, width=int(5 * S))
        for x in range(x0 + 30, x1, 45): ln(d, (x, 0), (x, 1500), w=5, fill=CURTAIN2)
    d.rectangle([Q(0, 0), Q(W, 200)], fill=CURTAIN, outline=INK, width=int(5 * S))
    for x in range(0, W, 80): d.chord([Q(x, 150), Q(x + 80, 250)], 0, 180, fill=CURTAIN, outline=INK, width=int(4 * S))
    if spot:
        x = spot
        d.polygon([Q(x - 60, 200), Q(x + 60, 200), Q(x + 230, 1480), Q(x - 230, 1480)], fill=(250, 240, 200))
        d.ellipse([Q(x - 230, 1430), Q(x + 230, 1530)], fill=SPOT)

def audience(d, t, talk=None, clap=False):
    """The hall seen from the stage: rows of heads in the dark, the family in the front row, Grandma in the middle."""
    d.rectangle([Q(0, 0), Q(W, H)], fill=HALL)
    for row in range(4):
        y = 520 + row * 150; r = 30 + row * 4
        for i in range(9):
            x = 80 + i * 115 + (row % 2) * 55
            d.ellipse([Q(x - r, y - r), Q(x + r, y + r)], fill=HALL2, outline=(40, 34, 50), width=int(3 * S))
            d.rounded_rectangle([Q(x - r - 8, y + r - 4), Q(x + r + 8, y + r + 70)], radius=int(16 * S), fill=HALL2)
    up = {"ls": 150, "le": 40, "rs": -150, "re": -40} if clap else None
    clap_pose = lambda i: {"ls": 120 + 25 * math.sin(t * 14 + i), "le": 50, "rs": -120 - 25 * math.sin(t * 14 + i), "re": -50} if clap else None
    person(d, (150, 1420), "mia", mood="happy" if clap else "neutral", scale=0.9, pose=clap_pose(0))
    person(d, (350, 1410), "lena", mood="happy" if clap else "neutral", pose=clap_pose(1))
    gp = {"ls": 150, "le": 60} if talk == "gran" else clap_pose(2)
    gran(d, (560, 1420), pose=gp, mood="happy" if (clap or talk == "gran") else ("annoyed" if talk == "gran2" else "neutral"), crossed=talk == "gran2")
    person(d, (790, 1410), "rob", mood="happy" if clap else ("worried" if talk == "rob" else "neutral"), flip=-1, pose=clap_pose(3) if clap else ({"ls": 70, "le": 50} if talk == "rob" else None))
    if talk == "gran":
        for k in range(3): ln(d, (640, 1110 + k * 40), (700 + k * 10, 1090 + k * 50), w=6, fill=(250, 240, 200))
    d.rectangle([Q(0, 1440), Q(W, H)], fill=(150, 104, 70), outline=INK, width=int(6 * S))  # the stage edge in front
    for y in range(1480, H, 60): ln(d, (0, y), (W, y), w=3, fill=(130, 88, 58))

def kitchen(d):
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=C["wall"])
    for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=C["wall2"])
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    d.rounded_rectangle([Q(640, 300), Q(960, 620)], radius=int(10 * S), fill=C["sky"], outline=INK, width=int(7 * S))
    ln(d, (800, 300), (800, 620), w=6); ln(d, (640, 460), (960, 460), w=6)

# ---------- scenes ----------

def frozen(d, t):
    """The event: Finn the tree in the spotlight, mouth open, nothing coming out."""
    stage(d, spot=540)
    kid(d, (260, 1420), "kid1", mood="neutral")
    kid(d, (830, 1420), "kid2", mood="neutral")
    tree_finn(d, (540, 1430), mood="surprised", t=t)

def practise(d, t):
    """Practising at breakfast: Finn points at the window, Biscuit is the audience."""
    kitchen(d)
    f = person(d, (420, 1380), "finn", mood="happy", scale=0.62, pose={"ls": 150, "le": 10})
    dog(d, 760, 1600, flip=-1)
    d.ellipse([Q(880, 330), Q(940, 390)], fill=(255, 220, 120))

def front_row(d, t): audience(d, t)

def my_turn(d, t):
    stage(d, spot=540)
    kid(d, (260, 1420), "kid1", mood="neutral")
    kid(d, (830, 1420), "kid2", mood="neutral")
    tree_finn(d, (540, 1430), mood="neutral", t=t)
    for x in (300, 780):  # the other children look at the tree
        d.text(Q(x, 1000), "...", font=font("ExtraBold", 50), fill=C["white"], anchor="mm")

def empty_head(d, t):
    """Inside Finn's head: an empty cardboard box, a fly going round."""
    d.rectangle([Q(0, 0), Q(W, H)], fill=HALL)
    d.ellipse([Q(140, 420), Q(940, 1220)], fill=(244, 236, 220), outline=INK, width=int(8 * S))
    bx, by = 540, 900
    d.polygon([Q(bx - 200, by - 60), Q(bx + 200, by - 60), Q(bx + 200, by + 180), Q(bx - 200, by + 180)], fill=(210, 170, 120), outline=INK)
    d.polygon([Q(bx - 200, by - 60), Q(bx - 120, by - 160), Q(bx + 280, by - 160), Q(bx + 200, by - 60)], fill=(230, 196, 150), outline=INK)
    d.polygon([Q(bx - 150, by - 60), Q(bx - 80, by - 130), Q(bx + 230, by - 130), Q(bx + 160, by - 60)], fill=(120, 90, 60))  # inside: empty
    fx, fy = bx + 160 * math.cos(t * 3), by - 260 + 50 * math.sin(t * 6)
    d.ellipse([Q(fx - 8, fy - 8), Q(fx + 8, fy + 8)], fill=INK)
    for side in (-1, 1): d.ellipse([Q(fx + side * 10 - 8, fy - 18), Q(fx + side * 10 + 8, fy - 4)], outline=INK, width=int(2 * S))

def um(d, t):
    stage(d, spot=540)
    tree_finn(d, (540, 1430), mood="worried", t=t)

def gran_says(d, t): audience(d, t, talk="gran")

def phone(d, t):
    """Every night on the phone: Finn in pyjamas on the left, Grandma in her armchair on the right."""
    d.rectangle([Q(0, 0), Q(540, H)], fill=(60, 64, 100))
    d.rectangle([Q(540, 0), Q(W, H)], fill=(236, 214, 200))
    ln(d, (540, 0), (540, H), w=8)
    d.rounded_rectangle([Q(110, 380), Q(330, 620)], radius=int(10 * S), fill=(40, 44, 76), outline=INK, width=int(6 * S))
    d.ellipse([Q(240, 420), Q(290, 470)], fill=(250, 240, 200))
    f = person(d, (290, 1360), "finn", mood="happy", scale=0.62, pose={"ls": 150, "le": 120})
    hx, hy = f["l"]; d.rounded_rectangle([Q(hx - 14, hy - 30), Q(hx + 14, hy + 30)], radius=int(6 * S), fill=INK)
    d.rounded_rectangle([Q(640, 1080), Q(1000, 1420)], radius=int(40 * S), fill=(150, 120, 170), outline=INK, width=int(7 * S))
    g = gran(d, (800, 1330), pose={"ls": 150, "le": 120}, mood="happy", flip=-1)
    hx, hy = g["l"]; d.rounded_rectangle([Q(hx - 14, hy - 30), Q(hx + 14, hy + 30)], radius=int(6 * S), fill=INK)
    d.text(Q(800, 520), "every night", font=font("Bold", 48), fill=INK, anchor="mm")

def says_it(d, t):
    """Finn says it, branches up, and the cardboard sun comes up behind him."""
    stage(d, spot=540, sun_y=1180 - 620 * ease((t - 0.6) / 1.8))
    kid(d, (260, 1420), "kid1")
    kid(d, (830, 1420), "kid2")
    tree_finn(d, (540, 1430), mood="happy", arms_up=True, t=t)

def clapping(d, t): audience(d, t, clap=True)
def rob_says(d, t): audience(d, t, talk="rob")
def gran_helped(d, t): audience(d, t, talk="gran2")

def after(d, t):
    """After the play: Grandma and Finn (still a tree) on the stage, Grandma's hand on his leaves. The family around."""
    stage(d, spot=None, sun_y=560)
    person(d, (200, 1420), "rob", mood="happy")
    tree_finn(d, (520, 1440), mood="happy", t=t)
    g = gran(d, (720, 1420), pose={"ls": 90, "le": 60}, mood="happy", flip=-1)
    person(d, (900, 1430), "lena", mood="happy", flip=-1)

SHOTS = [
    ([], 2.0, title_card(4, "The School Play"), None),
    (["n1"], 0.4, frozen, lambda t: (540, 1150, 1.25)),
    (["n2"], 0.3, practise, lambda t: (540, 1150, 1.2)),
    (["n3"], 0.4, front_row, lambda t: (480, 1150, 1.2)),
    (["n4"], 0.3, my_turn, lambda t: (540, 1150, 1.15)),
    (["n5"], 0.8, empty_head, None),
    (["f1"], 1.0, um, lambda t: (540, 1170, 1.6 + 0.1 * t)),
    (["n6"], 0.2, front_row, lambda t: (540, 1150, 1.2)),
    (["g1"], 0.4, gran_says, lambda t: (560, 1150, 1.5)),
    (["n7"], 0.4, phone, None),
    (["f2"], 0.9, says_it, lambda t: (540, 1100, 1.15)),
    (["n8"], 0.4, clapping, lambda t: (480, 1150, 1.15)),
    (["r1"], 0.2, rob_says, lambda t: (660, 1150, 1.5)),
    (["g2"], 0.5, gran_helped, lambda t: (580, 1150, 1.6)),
    (["n9"], 1.6, after, lambda t: (540, 1150, 1.12 + 0.02 * t)),
]

def cues(st):
    # No laugh track, no music, no effects: the hall is quiet, so the silence after "Like a box" is heard.
    return []

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s2e4.mp4", natural=NATURAL)
