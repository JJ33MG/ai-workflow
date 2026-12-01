"""The Sticks S1E3 'My Hero' (1 Dec, Jarne chose idea B).
Special moment: parents' evening; the teacher reads Finn's homework "My hero" out loud. Dad wore his good cap.
Core: kids see who keeps the family running, even when the grown-ups don't.
Payoff: the hero is Mum ("everything is already done when I wake up"). The next morning Dad gets up first and makes all
the lunch boxes, every one of them wrong. "Your morning off." Mum: the best breakfast she ever had.
Meaning (Finn): a hero is someone who does things nobody sees. Dad sees them now.
No laugh track (Jarne, 1 Dec): only the voices and small sounds."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *
from ep02_dinner import kitchen

DIR = "/tmp/claude-0/sticks/e3"
C["teacher"] = (120, 150, 200)

LINES = [
    ("n1", "N", "At parents' evening, my teacher read my homework out loud. Dad still talks about it."),
    ("n2", "N", "The homework was: write about your hero."),
    ("n3", "N", "Dad was sure it was him. He even wore his good cap."),
    ("r1", "ROB", "Superheroes run in this family."),
    ("n4", "N", "Mum came straight from work. She was still carrying everybody's lunch boxes."),
    ("e1", "FINN", "My hero is my mum."),
    ("n5", "N", "Dad's face did something."),
    ("e2", "FINN", "My mum is the fastest person in the world. When I wake up, everything is already done. My lunch box. Mia's hair thing. Dad's keys."),
    ("e3", "FINN", "Nobody ever sees her do it. So I think she has superpowers. Or she never sleeps."),
    ("n6", "N", "Mum looked at her shoes. Dad looked at Mum. Like he was seeing her for the first time."),
    ("n7", "N", "The next morning, Dad got up at six. Before Mum. For the first time ever."),
    ("n8", "N", "He made all the lunch boxes. Mia got my apple. I got his coffee. Biscuit got his sandwich."),
    ("l1", "LENA", "Rob... what is all this?"),
    ("r2", "ROB", "Your morning off."),
    ("n9", "N", "Every lunch box was wrong. Mum said it was the best breakfast she ever had."),
    ("n10", "N", "Dad says a hero is someone who does things nobody sees. He sees them now."),
]

BOARD = (52, 84, 70)
CHALK = (236, 240, 230)
SIT = {"lh": 112, "lk": -128, "rh": 104, "rk": -120}  # knees up high: grown-ups on children's chairs

def classroom(d, t, board="PARENTS' EVENING"):
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=(244, 236, 214))
    d.rectangle([Q(0, 1350), Q(W, H)], fill=(186, 170, 150))
    d.rectangle([Q(0, 1340), Q(W, 1360)], fill=C["frame"], outline=INK, width=int(4 * S))
    d.rounded_rectangle([Q(140, 240), Q(940, 620)], radius=int(10 * S), fill=BOARD, outline=C["wood"], width=int(14 * S))
    d.text(Q(540, 330), board, font=font("ExtraBold", 54), fill=CHALK, anchor="mm")
    d.text(Q(540, 430), "Homework: My Hero", font=font("Medium", 44), fill=CHALK, anchor="mm")
    # children's drawings on the wall
    for i, col in enumerate(((236, 130, 110), (120, 170, 220), (250, 210, 90))):
        x = 120 + i * 300
        d.rectangle([Q(x, 700), Q(x + 140, 820)], fill=C["white"], outline=INK, width=int(3 * S))
        d.ellipse([Q(x + 50, 725), Q(x + 90, 765)], fill=col)
        ln(d, (x + 70, 765), (x + 70, 800), w=4); ln(d, (x + 45, 780), (x + 95, 780), w=4)

def tiny_chair(d, x, y):
    d.rectangle([Q(x - 46, y), Q(x + 46, y + 16)], fill=(220, 120, 80), outline=INK, width=int(4 * S))
    for dx in (-38, 38): ln(d, (x + dx, y + 16), (x + dx, y + 96), w=7)

def lunch_boxes(d, x, y, s=1.0):
    for i, col in enumerate(("rob", "lena", "mia", "finn")):
        yy = y - i * 34 * s
        d.rounded_rectangle([Q(x - 48 * s, yy - 30 * s), Q(x + 48 * s, yy)], radius=int(6 * S), fill=C[col], outline=INK, width=int(4 * S))

def teacher(d, x, y, paper=True, t=0.0):
    p = person(d, (x, y), "teacher", mood="happy", flip=-1, pose={"ls": 150, "le": 30} if paper else None)
    hx, hy = p["head"]
    for dx in (-17, 13):  # glasses
        d.ellipse([Q(hx + dx - 12, hy - 22), Q(hx + dx + 12, hy + 2)], outline=INK, width=int(4 * S))
    if paper:
        px, py = p["l"]
        d.rectangle([Q(px - 44, py - 70), Q(px + 44, py + 40)], fill=C["white"], outline=INK, width=int(4 * S))
        for k in range(4): ln(d, (px - 30, py - 50 + k * 22), (px + 30, py - 50 + k * 22), w=3)
    return p

def parents(d, t, rob="happy", lena="neutral", boxes=True, rob_flip=1, lena_down=False, lena_in=1.0):
    tiny_chair(d, 300, 1310)
    tiny_chair(d, 560, 1310)
    person(d, (300, 1300), "rob", mood=rob, flip=rob_flip, pose={**SIT, "ls": 20, "le": 60})
    lx = 560 + (1 - lena_in) * 500
    l = person(d, (lx, 1300 if lena_in >= 1 else 1350), "lena", mood=lena, flip=-1,
               pose={**(SIT if lena_in >= 1 else walk(t)), "ls": 60, "le": 70} if not lena_down else {**SIT, "ls": 40, "le": 80})
    if boxes: lunch_boxes(d, l["l"][0] - 10, l["l"][1] + 10, 0.8)

def evening(rob="happy", lena="neutral", board="PARENTS' EVENING", rob_flip=1, lena_down=False, arrive=False):
    def draw(d, t):
        classroom(d, t, board)
        teacher(d, 860, 1330)
        parents(d, t, rob=rob, lena=lena, rob_flip=rob_flip, lena_down=lena_down, lena_in=ease(t / 2.5) if arrive else 1.0)
    return draw

def rob_proud(d, t):
    classroom(d, t)
    teacher(d, 860, 1330)
    parents(d, t, rob="happy")
    if t > 0.6:  # a little sparkle off the good cap
        for k in range(4):
            a = t * 3 + k * 1.6
            x, y = 360 + 70 * math.cos(a), 840 + 50 * math.sin(a)
            ln(d, (x - 10, y), (x + 10, y), w=4, fill=(250, 200, 60)); ln(d, (x, y - 10), (x, y + 10), w=4, fill=(250, 200, 60))

def homework(lines_shown, drawing=False):
    """Finn's homework on lined paper, close up: big child handwriting, a crayon drawing of Mum with a cape."""
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, H)], fill=(186, 170, 150))
        d.rectangle([Q(110, 190), Q(970, 1500)], fill=(252, 250, 240), outline=INK, width=int(6 * S))
        for y in range(330, 1500, 70): d.line([Q(110, y), Q(970, y)], fill=(170, 200, 230), width=int(3 * S))
        d.line([Q(200, 190), Q(200, 1500)], fill=(230, 140, 140), width=int(3 * S))
        d.text(Q(560, 270), "My Hero  -  by Finn (6)", font=font("ExtraBold", 50), fill=(60, 80, 160), anchor="mm")
        shown = lines_shown[: max(1, min(len(lines_shown), int(t / 1.3) + 1))]
        for i, txt in enumerate(shown):
            d.text(Q(225, 352 + i * 70), txt, font=font("SemiBold", 50), fill=(60, 80, 160))
        if drawing:
            k = ease(t / 1.2)
            cx, cy = 560, 1180
            d.polygon([Q(cx - 20, cy - 120), Q(cx + 20, cy - 120), Q(cx + 120, cy + 120 * k), Q(cx - 120, cy + 120 * k)], fill=(214, 70, 60))  # cape
            person(d, (cx, cy + 90), "lena", mood="happy", pose={"ls": 160, "le": 0, "rs": -160, "re": 0}, scale=0.8)
            d.text(Q(cx, 980), "SUPER MUM", font=font("ExtraBold", 60), fill=(214, 70, 60), anchor="mm")
    return draw

def rob_face(d, t):
    classroom(d, t)
    teacher(d, 860, 1330)
    parents(d, t, rob="surprised" if t > 0.4 else "happy")

def morning(clock="6:00", rob_mood="tired", lena_at_door=False, lena_mood="surprised", boxes_open=False, mug=False):
    def draw(d, t):
        kitchen(d, t, rain=False, clock_txt=clock)
        r = person(d, (300, 1290), "rob", mood=rob_mood, flip=1, pose={"ls": 95, "le": 50, "rs": 80, "re": 40})
        for i, col in enumerate(("rob", "lena", "mia", "finn")):  # four boxes on the counter
            x = 140 + i * 120
            d.rounded_rectangle([Q(x - 48, 950), Q(x + 48, 980)], radius=int(6 * S), fill=C[col], outline=INK, width=int(4 * S))
        if mug:
            mx, my = r["l"]
            d.rounded_rectangle([Q(mx - 22, my - 40), Q(mx + 22, my + 6)], radius=int(6 * S), fill=C["white"], outline=INK, width=int(4 * S))
            for k in range(3): ln(d, (mx - 10 + k * 10, my - 56 - 6 * math.sin(t * 4 + k)), (mx - 8 + k * 10, my - 72 - 6 * math.sin(t * 4 + k)), w=3, fill=(160, 160, 160))
        if lena_at_door:
            k = ease(t / 1.0)
            person(d, (900 - 120 * k, 1300), "lena", mood=lena_mood, flip=-1, pose=walk(t) if k < 1 else None)
    return draw

def wrong_lunches(d, t):
    kitchen(d, t, rain=False, clock_txt="7:15")
    m = person(d, (220, 1300), "mia", mood="annoyed", scale=0.9, pose={"ls": 100, "le": 40})
    d.ellipse([Q(m["l"][0] - 26, m["l"][1] - 40), Q(m["l"][0] + 26, m["l"][1] + 8)], fill=(214, 60, 60), outline=INK, width=int(4 * S))  # Finn's apple
    ln(d, (m["l"][0], m["l"][1] - 40), (m["l"][0] + 6, m["l"][1] - 56), w=4)
    f = person(d, (470, 1350), "finn", mood="surprised", scale=0.62, pose={"ls": 100, "le": 40})
    fx, fy = f["l"]
    d.rounded_rectangle([Q(fx - 22, fy - 40), Q(fx + 22, fy + 6)], radius=int(6 * S), fill=C["white"], outline=INK, width=int(4 * S))  # Dad's coffee
    d.text(Q(fx, fy - 70), "?", font=font("ExtraBold", 60), fill=INK, anchor="mm")
    dog(d, 760, 1560, flip=-1)
    d.polygon([Q(640, 1470), Q(700, 1470), Q(690, 1500), Q(650, 1500)], fill=(240, 210, 150), outline=INK)  # Dad's sandwich
    if t > 1.2:
        d.text(Q(540, 150), "3 lunch boxes · 3 wrong", font=font("ExtraBold", 50), fill=C["red"], anchor="mm")

def best_breakfast(d, t):
    kitchen(d, t, rain=False, clock_txt="7:30")
    d.rounded_rectangle([Q(60, 1190), Q(1020, 1250)], radius=int(12 * S), fill=C["wood"], outline=INK, width=int(7 * S))
    d.rectangle([Q(110, 1250), Q(140, 1460)], fill=C["wood"], outline=INK); d.rectangle([Q(940, 1250), Q(970, 1460)], fill=C["wood"], outline=INK)
    person(d, (260, 1240), "rob", mood="happy")
    l = person(d, (480, 1240), "lena", mood="happy", pose={"ls": 100, "le": 50})
    d.rounded_rectangle([Q(l["l"][0] - 22, l["l"][1] - 40), Q(l["l"][0] + 22, l["l"][1] + 6)], radius=int(6 * S), fill=C["white"], outline=INK, width=int(4 * S))
    person(d, (700, 1265), "mia", mood="happy", scale=0.9)
    person(d, (890, 1320), "finn", mood="happy", scale=0.62)
    dog(d, 560, 1540, flip=1, sleep=True)

SHOTS = [
    ([], 2.0, title_card(3, "My Hero"), None),
    (["n1"], 0.5, evening(), lambda t: (560, 1000, 1.3)),
    (["n2"], 0.4, evening(), lambda t: (540, 420, 1.6)),
    (["n3"], 0.2, rob_proud, lambda t: (330, 1050, 1.7)),
    (["r1"], 0.6, rob_proud, lambda t: (330, 1120, 1.8)),
    (["n4"], 0.6, evening(lena="tired", arrive=True), lambda t: (560, 1050, 1.4)),
    (["e1"], 0.8, homework(["My hero is my mum."]), None),
    (["n5"], 0.8, rob_face, lambda t: (300, 900, 2.0)),
    (["e2"], 0.6, homework(["My hero is my mum.", "She is the fastest person", "in the world.", "When I wake up, everything", "is already done.", "My lunch box. Mia's hair", "thing. Dad's keys."]), None),
    (["e3"], 1.0, homework(["Nobody ever sees her do it.", "So I think she has", "superpowers. Or she", "never sleeps."], drawing=True), None),
    (["n6"], 0.8, evening(rob="surprised", lena="neutral", rob_flip=1, lena_down=True), lambda t: (430, 1000, 1.5)),
    (["n7"], 0.4, morning(), lambda t: (300, 1050, 1.3)),
    (["n8"], 0.5, wrong_lunches, lambda t: (480, 1150, 1.25)),
    (["l1"], 0.3, morning(clock="7:00", rob_mood="happy", lena_at_door=True), None),
    (["r2"], 0.6, morning(clock="7:00", rob_mood="happy", lena_at_door=True, lena_mood="happy", mug=True), lambda t: (560, 1050, 1.4)),
    (["n9"], 0.5, best_breakfast, lambda t: (560, 1150, 1.25)),
    (["n10"], 1.8, best_breakfast, lambda t: (560, 1100, 1.2 + 0.04 * t)),
]

def cues(st):
    # No laugh track: the clock at six, the back door when Mum comes in.
    return [(sfx("tick"), st[11], 0.35), (sfx("doors"), st[13], 0.5)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s1e3.mp4")
