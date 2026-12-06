"""The Sticks S1E9 'Heartbreak' (series bible: Mia's first crush ends in heartbreak, and of all people Rob says the
right thing; follows E8, Mia's first crush; made 6 Dec).
Kern: Mia's first heartbreak. The boy likes someone else. She hides in her purple hoodie behind her phone and stops
drawing. Mum tries good advice ("plenty of fish in the sea"); it doesn't land. Then Dad, who never says the right thing
and is never wrong (just ask him), sits next to her on the stairs. No joke. A long silence. "It hurts because you were
brave." Mia leans on him.
Afloop (stitch): the next morning there is a new drawing on the fridge: the whole family, and Dad is drawn a little
taller than he really is. Dad: "Accurate."
Meaning (Finn): sometimes the person who gets everything wrong says the one right thing. That's why Dad is taller on
our fridge.
No laugh track, no music (Jarne, 1 Dec)."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *

DIR = "/tmp/claude-0/sticks/e9"
DUSK, DUSK_FLOOR = (214, 196, 186), (170, 132, 100)
STEP, SX0, SX1 = 90, 250, 830  # the staircase seen from the front: step k's top edge is at 1350 - STEP * k

LINES = [
    ("n1", "N", "My dad never says the right thing. Except once. I was there."),
    ("n2", "N", "Remember Mia's crush? The boy from her class? He liked somebody else."),
    ("n3", "N", "Mia put her hood up, and hid behind her phone. For three days."),
    ("n4", "N", "And she stopped drawing. That week, the fridge stayed empty."),
    ("f1", "FINN", "Is Mia broken?"),
    ("l0", "LENA", "Just her heart. A little."),
    ("l1", "LENA", "Sweetheart, there are plenty of fish in the sea."),
    ("m1", "MIA", "I don't want a fish, Mum."),
    ("n6", "N", "It was good advice. It just didn't land."),
    ("n7", "N", "Then Dad sat down next to her. We all held our breath. Even Biscuit."),
    ("r1", "ROB", "So. The boy."),
    ("m2", "MIA", "Dad. Please don't."),
    ("n8", "N", "He didn't make a joke. He just sat there. For a long time."),
    ("r2", "ROB", "It hurts because you were brave."),
    ("n9", "N", "And Mia leaned on him. Like when she was little. Like me."),
    ("n10", "N", "The next morning, there was a new drawing on the fridge. The whole family."),
    ("n11", "N", "And Dad was a little bit taller than he really is."),
    ("r3", "ROB", "Accurate."),
    ("n12", "N", "Sometimes the person who gets everything wrong says the one right thing. That's why Dad is taller on our fridge."),
]

SIT = {"lh": 100, "lk": -122, "rh": -100, "rk": 122}  # sitting on a step, seen from the front: knees up, feet one step down

def hood(d, h, r=44):
    """Mia's purple hood pulled up around her head."""
    hx, hy = h
    d.arc([Q(hx - r - 16, hy - r - 18), Q(hx + r + 16, hy + r + 14)], 150, 390, fill=C["mia"], width=int(20 * S))
    d.arc([Q(hx - r - 26, hy - r - 28), Q(hx + r + 26, hy + r + 24)], 150, 390, fill=INK, width=int(4 * S))

def phone(d, x, y, glow=True):
    d.rounded_rectangle([Q(x - 30, y - 46), Q(x + 30, y + 46)], radius=int(9 * S), fill=INK)
    if glow: d.rounded_rectangle([Q(x - 22, y - 36), Q(x + 22, y + 34)], radius=int(5 * S), fill=(170, 200, 255))

def stairs_bg(d, t=0.0):
    """The stairs in the hall, seen from the front, in the evening."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=DUSK)
    for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=(204, 186, 176))
    d.rectangle([Q(0, 1350), Q(W, H)], fill=DUSK_FLOOR)
    for x in range(-40, W, 160): d.line([Q(x, 1350), Q(x - 120, H)], fill=(156, 120, 90), width=int(4 * S))
    for k in range(10, 0, -1):
        y = 1350 - STEP * k
        d.rectangle([Q(SX0, y), Q(SX1, y + STEP)], fill=(128, 86, 58), outline=INK, width=int(4 * S))  # riser
        d.rectangle([Q(SX0 - 8, y - 6), Q(SX1 + 8, y + 26)], fill=(226, 190, 140), outline=INK, width=int(4 * S))  # tread
        d.rectangle([Q(SX0, y + 26), Q(SX1, y + 40)], fill=(104, 70, 48))  # its shadow
    for x in (SX0 - 30, SX1 + 30):  # banister posts
        ln(d, (x, 380), (x, 1350), w=14, fill=C["door"])
        d.ellipse([Q(x - 20, 350), Q(x + 20, 390)], fill=C["door"], outline=INK, width=int(4 * S))
    # a family photo on the wall, and the light switch
    d.rounded_rectangle([Q(860, 300), Q(1030, 430)], radius=int(6 * S), fill=C["frame"], outline=INK, width=int(6 * S))
    for i, col in enumerate(("rob", "lena", "mia", "finn")):
        d.ellipse([Q(885 + i * 36, 352), Q(911 + i * 36, 378)], fill=C[col], outline=INK, width=int(3 * S))
    d.rounded_rectangle([Q(60, 900), Q(110, 970)], radius=int(6 * S), fill=C["frame"], outline=INK, width=int(4 * S))

def sitting_mia(d, x, y, hooded=True, phone_up=True, mood="worried"):
    m = person(d, (x, y), "mia", mood=mood, scale=0.9, pose={**SIT, **({"ls": 140, "le": 105} if phone_up else {"ls": 30, "le": 30})})
    if hooded: hood(d, m["head"])
    if phone_up: phone(d, m["l"][0] + 4, m["l"][1] + 58)
    return m

def tilted(d, fn, pivot, angle):
    """Draw fn(layer) and lean everything above the pivot (a hip) by angle degrees; the legs stay put."""
    base = d._image
    layer = Image.new("RGBA", base.size, (0, 0, 0, 0))
    fn(ImageDraw.Draw(layer))
    px, py = int(pivot[0] * S), int(pivot[1] * S)
    box = 420 * S
    upper = layer.crop((px - box, py - box, px + box, py))
    lower = layer.crop((px - box, py, px + box, py + box))
    base.paste(lower, (px - box, py), lower)
    upper = upper.rotate(angle, resample=Image.BICUBIC, center=(box, box))
    base.paste(upper, (px - box, py - box), upper)

def dad_proud(d, t):
    """Opening: Dad at the foot of the stairs, sure of himself."""
    stairs_bg(d, t)
    person(d, (540, 1340), "rob", mood="happy", pose={"ls": 150, "le": 30, "rs": -40, "re": -60})
    dog(d, 860, 1560, flip=-1)

def phone_news(d, t):
    """Mia's phone: the boy (blue shirt) and another girl, a heart between them; Mia's own heart cracks."""
    d.rectangle([Q(0, 0), Q(W, H)], fill=(60, 50, 80))
    d.rounded_rectangle([Q(260, 420), Q(820, 1440)], radius=int(50 * S), fill=INK)
    d.rounded_rectangle([Q(290, 480), Q(790, 1380)], radius=int(30 * S), fill=(236, 240, 250))
    for x, col, hair in ((420, (90, 140, 210), "boy"), (660, (230, 120, 150), "girl")):
        d.rounded_rectangle([Q(x - 60, 820), Q(x + 60, 980)], radius=int(24 * S), fill=col, outline=INK, width=int(5 * S))
        d.ellipse([Q(x - 50, 700), Q(x + 50, 800)], fill=SKIN, outline=INK, width=int(5 * S))
        if hair == "boy": d.chord([Q(x - 52, 696), Q(x + 52, 760)], 180, 360, fill=(90, 60, 40))
        else:
            d.chord([Q(x - 54, 694), Q(x + 54, 760)], 180, 360, fill=(230, 180, 80))
            for side in (-1, 1): ln(d, (x + side * 50, 740), (x + side * 56, 800), w=9, fill=(230, 180, 80))
        face(d, (x, 750), 50, "happy")
    hx, hy = 540, 640  # the heart between them
    d.ellipse([Q(hx - 36, hy - 30), Q(hx, hy + 6)], fill=C["red"]); d.ellipse([Q(hx, hy - 30), Q(hx + 36, hy + 6)], fill=C["red"])
    d.polygon([Q(hx - 35, hy - 6), Q(hx + 35, hy - 6), Q(hx, hy + 40)], fill=C["red"])
    # Mia's heart underneath, cracking
    split = 18 * ease((t - 1.2) / 0.6)
    cx, cy = 540, 1160
    for side in (-1, 1):
        o = side * split
        pts = [(cx + o, cy - 40), (cx + o + side * 12, cy - 10), (cx + o - side * 8, cy + 14), (cx + o + side * 6, cy + 40), (cx + o, cy + 90)]
        outer = [(cx + o + side * 70, cy - 70), (cx + o + side * 120, cy - 20), (cx + o + side * 100, cy + 30)]
        d.polygon([Q(*p) for p in [(cx + o, cy - 40), (cx + o + side * 30, cy - 85)] + outer + [(cx + o, cy + 90)] + pts[::-1][1:]], fill=(250, 210, 220), outline=INK)

def hiding(d, t):
    """Mia on the stairs, hood up, behind her phone."""
    stairs_bg(d, t)
    sitting_mia(d, 540, 1350 - STEP * 4)

def empty_fridge(talk=None):
    """The kitchen: the fridge with only magnets on it, Mia's pencils untouched. Finn asks, Mum answers."""
    def draw(d, t):
        kitchen(d)
        for i, (mx, my) in enumerate(((700, 720), (800, 820), (660, 900), (840, 980))):
            d.ellipse([Q(mx - 12, my - 12), Q(mx + 12, my + 12)], fill=(C["red"], C["finn"], C["lena"], C["mia"])[i], outline=INK, width=int(3 * S))
        person(d, (380, 1330), "lena", mood="happy" if talk == "lena" else "worried", pose={"ls": 60, "le": 40} if talk == "lena" else None)
        person(d, (230, 1360), "finn", mood="worried" if talk != "lena" else "neutral", scale=0.62, pose={"ls": 150, "le": 20} if talk == "finn" else None)
    return draw

def kitchen(d):
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=(236, 240, 228))
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    d.rounded_rectangle([Q(90, 380), Q(380, 640)], radius=int(10 * S), fill=C["sky"], outline=INK, width=int(7 * S))
    ln(d, (235, 380), (235, 640), w=6); ln(d, (90, 510), (380, 510), w=6)
    # counter with Mia's pencil cup
    d.rounded_rectangle([Q(0, 1000), Q(560, 1060)], radius=int(8 * S), fill=C["wood"], outline=INK, width=int(5 * S))
    d.rectangle([Q(20, 1060), Q(540, 1350)], fill=(220, 206, 186), outline=INK, width=int(5 * S))
    d.rounded_rectangle([Q(440, 920), Q(500, 1000)], radius=int(8 * S), fill=C["mia"], outline=INK, width=int(4 * S))
    for k, col in enumerate((C["red"], C["finn"], C["lena"])): ln(d, (452 + k * 18, 920), (446 + k * 22, 870), w=8, fill=col)
    # the fridge
    d.rounded_rectangle([Q(600, 560), Q(940, 1350)], radius=int(26 * S), fill=(246, 246, 250), outline=INK, width=int(7 * S))
    ln(d, (600, 820), (940, 820), w=5)
    ln(d, (630, 640), (630, 760), w=9); ln(d, (630, 880), (630, 1040), w=9)

def mini(d, x, foot, h, who):
    """A crayon stick figure in Mia's drawing."""
    r = 13 * h
    body_top, body_bot = foot - 60 * h, foot - 26 * h
    ln(d, (x - 7 * h, body_bot), (x - 10 * h, foot), w=4); ln(d, (x + 7 * h, body_bot), (x + 10 * h, foot), w=4)
    d.rounded_rectangle([Q(x - 11 * h, body_top), Q(x + 11 * h, body_bot)], radius=int(4 * S), fill=C[who] if who != "dog" else C["dog"], outline=INK, width=int(2 * S))
    ln(d, (x - 11 * h, body_top + 6), (x - 22 * h, body_top + 22 * h), w=3); ln(d, (x + 11 * h, body_top + 6), (x + 22 * h, body_top + 22 * h), w=3)
    hy = body_top - r - 2
    d.ellipse([Q(x - r, hy - r), Q(x + r, hy + r)], fill=SKIN, outline=INK, width=int(3 * S))
    if who == "rob": d.chord([Q(x - r - 2, hy - r - 3), Q(x + r + 2, hy + r * 0.2)], 180, 360, fill=C["rob"], outline=INK, width=int(2 * S))
    if who == "lena": d.ellipse([Q(x - 6, hy - r - 10), Q(x + 6, hy - r + 2)], fill=INK)
    if who == "mia": d.chord([Q(x - r - 2, hy - r - 3), Q(x + r + 2, hy + r * 0.2)], 180, 360, fill=INK)
    if who == "finn": ln(d, (x, hy - r), (x + 3, hy - r - 8), w=3)
    d.arc([Q(x - r * 0.5, hy - r * 0.2), Q(x + r * 0.5, hy + r * 0.6)], 20, 160, fill=INK, width=int(2 * S))

def drawing(d, x0, y0):
    """Mia's new drawing: the whole family, Biscuit too. Dad is drawn a little taller than he really is."""
    w_, h_ = 300, 360
    d.rectangle([Q(x0, y0), Q(x0 + w_, y0 + h_)], fill=C["white"], outline=INK, width=int(4 * S))
    d.ellipse([Q(x0 + w_ / 2 - 14, y0 - 14), Q(x0 + w_ / 2 + 14, y0 + 14)], fill=C["red"], outline=INK, width=int(3 * S))  # magnet
    d.ellipse([Q(x0 + w_ - 70, y0 + 24), Q(x0 + w_ - 24, y0 + 70)], fill=(255, 220, 120))  # crayon sun
    foot = y0 + h_ - 40
    ln(d, (x0 + 16, foot + 4), (x0 + w_ - 16, foot + 4), w=4, fill=(120, 180, 90))  # grass
    mini(d, x0 + 52, foot, 2.05, "rob")
    mini(d, x0 + 112, foot, 1.35, "lena")
    mini(d, x0 + 166, foot, 1.25, "mia")
    mini(d, x0 + 214, foot, 0.85, "finn")
    d.rounded_rectangle([Q(x0 + 236, foot - 26), Q(x0 + 284, foot - 4)], radius=int(8 * S), fill=C["dog"], outline=INK, width=int(2 * S))
    d.ellipse([Q(x0 + 266, foot - 42), Q(x0 + 292, foot - 16)], fill=C["dog"], outline=INK, width=int(2 * S))

def advice(talk=None):
    """Mum at the foot of the stairs with good advice; Mia on the step, hood up."""
    def draw(d, t):
        stairs_bg(d, t)
        sitting_mia(d, 540, 1350 - STEP * 4, mood="annoyed" if talk == "mia" else "worried", phone_up=talk != "mia")
        l = person(d, (930, 1340), "lena", mood="happy" if talk == "lena" else "worried", flip=-1, pose={"ls": 80, "le": 50} if talk == "lena" else None)
        if talk == "lena" and t > 0.8:  # a little fish, for the sea
            fx, fy = 820, 700 + 8 * math.sin(t * 4)
            d.ellipse([Q(fx - 40, fy - 22), Q(fx + 30, fy + 22)], fill=(120, 180, 220), outline=INK, width=int(4 * S))
            d.polygon([Q(fx + 26, fy), Q(fx + 56, fy - 22), Q(fx + 56, fy + 22)], fill=(120, 180, 220), outline=INK)
            d.ellipse([Q(fx - 26, fy - 8), Q(fx - 16, fy + 2)], fill=INK)
    return draw

def dad_comes(d, t):
    """Mum leaves, Dad walks over and sits down; Finn and Biscuit watch from the door."""
    stairs_bg(d, t)
    # the kitchen door on the left, Finn peeking round it, Biscuit below
    d.rectangle([Q(0, 700), Q(150, 1350)], fill=(250, 226, 160), outline=INK, width=int(5 * S))
    sitting_mia(d, 480, 1350 - STEP * 4)
    k = ease(t / 2.2)
    if k < 1:
        person(d, (960 - 330 * k, 1340 - 20 * k), "rob", mood="neutral", flip=-1, pose=walk(t, speed=4.0, amp=14))
    else:
        person(d, (630, 1350 - STEP * 4), "rob", mood="neutral", flip=-1, pose=SIT)
    person(d, (110, 1370), "finn", mood="surprised", scale=0.62)
    dog(d, 160, 1570, flip=1)

def together(talk=None, lean=0.0):
    """Dad and Mia side by side on the stairs. With lean, she leans on him and his arm goes round her."""
    def draw(d, t):
        stairs_bg(d, t)
        d.rectangle([Q(0, 700), Q(150, 1350)], fill=(250, 226, 160), outline=INK, width=int(5 * S))
        y = 1350 - STEP * 4
        hugging = lean > 0 and t > 0.6
        r = person(d, (630, y), "rob", mood="happy" if hugging else ("neutral" if talk != "rob" else "worried"), flip=-1,
                   pose={**SIT, **({"ls": 125, "le": 40} if hugging else {})})
        a = -lean * ease((t - 0.2) / 1.2)
        mia_mood = "tired" if lean else ("annoyed" if talk == "mia" else "worried")
        if lean:
            tilted(d, lambda ld: sitting_mia(ld, 480, y, hooded=True, phone_up=False, mood=mia_mood), (480, y), a)
        else:
            sitting_mia(d, 480, y, phone_up=talk != "rob", mood=mia_mood)
        person(d, (110, 1370), "finn", mood="happy" if hugging else "worried", scale=0.62)
        dog(d, 160, 1570, flip=1, sleep=False)
        if talk == "long":  # the long silence: a clock ticking on the wall
            d.ellipse([Q(880, 520), Q(1000, 640)], fill=C["white"], outline=INK, width=int(5 * S))
            ln(d, (940, 580), (940, 540), w=5)
            a_ = t * 1.4; ln(d, (940, 580), (940 + 44 * math.sin(a_), 580 - 44 * math.cos(a_)), w=4)
    return draw

def morning(talk=None):
    """The next morning: a new drawing on the fridge. Dad looks at it; Mia, hood down, eats her cereal."""
    def draw(d, t):
        kitchen(d)
        drawing(d, 620, 640)
        person(d, (490, 1330), "rob", mood="happy", flip=1, pose={"ls": 140, "le": 10} if talk == "rob" else {"ls": 60, "le": 70})
        person(d, (200, 1345), "mia", mood="happy" if talk == "rob" else "neutral", scale=0.9)
        person(d, (335, 1370), "finn", mood="happy", scale=0.62)
        dog(d, 900, 1560, flip=-1)
    return draw

def fridge_close(d, t):
    morning()(d, t)

SHOTS = [
    ([], 2.0, title_card(9, "Heartbreak"), None),
    (["n1"], 0.3, dad_proud, lambda t: (540, 1100, 1.45)),
    (["n2"], 0.4, phone_news, lambda t: (540, 900, 1.15)),
    (["n3"], 0.4, hiding, lambda t: (540, 900, 1.6 + 0.02 * t)),
    (["n4"], 0.4, empty_fridge(), lambda t: (560, 1000, 1.3)),
    (["f1"], 0.3, empty_fridge("finn"), lambda t: (330, 1130, 1.8)),
    (["l0"], 0.3, empty_fridge("lena"), lambda t: (350, 1050, 1.7)),
    (["l1"], 0.4, advice("lena"), lambda t: (760, 1000, 1.5)),
    (["m1"], 0.5, advice("mia"), lambda t: (560, 880, 1.8)),
    (["n6"], 0.4, advice(), lambda t: (700, 1000, 1.35)),
    (["n7"], 0.4, dad_comes, lambda t: (540, 1050, 1.3)),
    (["r1"], 0.3, together("rob"), lambda t: (560, 900, 1.8)),
    (["m2"], 0.4, together("mia"), lambda t: (500, 880, 2.0)),
    (["n8"], 0.6, together("long"), lambda t: (600, 900, 1.45)),
    (["r2"], 0.8, together("rob"), lambda t: (600, 860, 2.0 + 0.04 * t)),
    (["n9"], 1.0, together(lean=20), lambda t: (560, 900, 1.7)),
    (["n10"], 0.4, morning(), lambda t: (560, 1000, 1.3)),
    (["n11"], 0.3, fridge_close, lambda t: (770, 820, 2.4)),
    (["r3"], 0.5, morning("rob"), lambda t: (470, 980, 1.5)),
    (["n12"], 1.5, fridge_close, lambda t: (770, 830, 2.0 + 0.05 * t)),
]

def cues(st):
    # No laugh track, no music: a door when she disappears into her hoodie, the ticking silence, the morning.
    return [(sfx("doors"), st[3] + 0.3, 0.35), (sfx("tick"), st[13] + 0.3, 0.3), (sfx("birds"), st[16], 0.35)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s1e9.mp4")
