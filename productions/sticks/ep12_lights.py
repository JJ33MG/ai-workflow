"""The Sticks S1E12 'Lights Off' (made 6 Dec).
Special moment: the big storm, the night the power went out. Finn acts brave "for Biscuit" and holds the old dog very
tight. Dad can't find the torch: it is in his own pocket (Mum finds it; Dad says he put it there on purpose).
Kern: everybody in the house is scared of the dark, and nobody says it, until one person does.
Afloop: in the candle light Mia quietly admits she is a bit scared too. Then Mum: "Me too." Then Dad, last:
"...Fine. Me too." They drag all the blankets into the living room and sleep there together, Biscuit in the middle.
At two o'clock the lights come back on, and nobody moves.
Meaning (Finn, who still never says he was scared): being scared is easier when you're not the only one who says it.
No laugh track, no music (Jarne, 1 Dec)."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *

DIR = "/tmp/claude-0/sticks/e12"
DARK, DARK2, FLOOR_DARK = (40, 44, 74), (48, 52, 84), (82, 68, 62)
STORM, FLASH, CANDLE = (54, 62, 96), (226, 232, 250), (255, 214, 120)
SOFA, SOFA2 = (176, 92, 82), (150, 74, 66)

LINES = [
    ("n1", "N", "Everybody in my family is scared of something. The night the lights went out, we found out it was the same thing."),
    ("n2", "N", "There was a big storm. The rain was really loud. And then, everything went black."),
    ("r1", "ROB", "Nobody panic. I've got a torch."),
    ("n3", "N", "Dad looked for the torch everywhere. In the drawer. Under the sofa. In the fridge."),
    ("n4", "N", "It was in his pocket. Mum found it. Dad said he put it there on purpose."),
    ("n5", "N", "I held Biscuit very tight. That was for Biscuit."),
    ("f1", "FINN", "Don't worry, Biscuit. I'm not scared."),
    ("n6", "N", "Biscuit wasn't scared. Biscuit was squished."),
    ("n7", "N", "Mum lit a candle. We all sat on the sofa. Nobody said anything. Then Mia said something."),
    ("m1", "MIA", "I'm a bit scared too."),
    ("l1", "LENA", "Me too."),
    ("n8", "N", "Everybody looked at Dad."),
    ("r2", "ROB", "Fine. Me too."),
    ("n9", "N", "So we dragged all the blankets into the living room, and we slept there. All of us. Biscuit in the middle."),
    ("n10", "N", "At two o'clock, the lights came back on. Nobody moved."),
    ("n11", "N", "I still say I wasn't scared. That was for Biscuit. But I found out something that night. Being scared is easier when you're not the only one who says it."),
]

def flash_on(t, every=3.1, at=0.4):
    """A lightning flash: a short double blink, every few seconds."""
    p = (t - at) % every
    return t >= at and (p < 0.09 or 0.16 < p < 0.24)

def living_room(d, t, dark=True, flash=False, lamp=False, clock=None):
    """The Sticks' living room in the storm: window with rain, a lamp, the sofa."""
    wall = FLASH if flash else (DARK if dark else C["wall"])
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=wall)
    if not dark and not flash:
        for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=C["wall2"])
    elif dark and not flash:
        for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=DARK2)
    d.rectangle([Q(0, 1350), Q(W, H)], fill=FLOOR_DARK if dark and not flash else C["floor"])
    d.rectangle([Q(0, 1340), Q(W, 1360)], fill=C["frame"] if not dark else (110, 104, 120), outline=INK, width=int(4 * S))
    # the window, the storm outside
    d.rounded_rectangle([Q(620, 240), Q(960, 620)], radius=int(10 * S), fill=(250, 250, 255) if flash else STORM, outline=INK, width=int(7 * S))
    for i in range(26):
        x = 632 + (i * 53) % 316; y = 250 + ((i * 89 + t * 520) % 350)
        ln(d, (x, y), (x - 7, y + 24), w=3, fill=(120, 140, 190) if flash else (170, 184, 220))
    if flash:
        d.polygon([Q(800, 250), Q(760, 400), Q(800, 400), Q(740, 600), Q(840, 370), Q(800, 370), Q(840, 250)], fill=(255, 236, 120), outline=INK)
    ln(d, (790, 240), (790, 620), w=6); ln(d, (620, 430), (960, 430), w=6)
    # curtains
    for x0, x1 in ((580, 640), (940, 1000)):
        d.rounded_rectangle([Q(x0, 220), Q(x1, 680)], radius=int(12 * S), fill=(120, 96, 150) if dark and not flash else (170, 130, 200), outline=INK, width=int(5 * S))
    # the standing lamp
    ln(d, (110, 640), (110, 1340), w=8)
    d.polygon([Q(50, 640), Q(170, 640), Q(150, 540), Q(70, 540)], fill=CANDLE if lamp else (90, 86, 100), outline=INK)
    d.ellipse([Q(70, 1320), Q(150, 1350)], fill=INK)
    if clock:
        d.rounded_rectangle([Q(220, 230), Q(440, 330)], radius=int(14 * S), fill=(230, 230, 220), outline=INK, width=int(5 * S))
        d.text(Q(330, 280), clock, font=font("ExtraBold", 54), fill=INK, anchor="mm")

def sofa(d, dark=True):
    col, col2 = (SOFA, SOFA2) if not dark else ((130, 70, 70), (110, 58, 58))
    d.rounded_rectangle([Q(150, 960), Q(930, 1190)], radius=int(40 * S), fill=col2, outline=INK, width=int(7 * S))
    d.rounded_rectangle([Q(150, 1150), Q(930, 1300)], radius=int(30 * S), fill=col, outline=INK, width=int(7 * S))
    for x in (110, 930): d.rounded_rectangle([Q(x, 1060), Q(x + 70, 1300)], radius=int(30 * S), fill=col2, outline=INK, width=int(7 * S))
    for x in (200, 880): ln(d, (x, 1300), (x, 1340), w=10, fill=INK)

def candle(d, x, y, t):
    """A candle on a little table, with a warm circle of light that flickers."""
    fl = 1 + 0.04 * math.sin(t * 13) + 0.03 * math.sin(t * 7)
    for r, col in ((520, (70, 62, 82)), (400, (98, 82, 88)), (280, (130, 104, 90)), (160, (170, 134, 96))):
        r *= fl; d.ellipse([Q(x - r, y - 40 - r * 0.8), Q(x + r, y - 40 + r * 0.8)], fill=col)

def candle_stick(d, x, y, t):
    d.rounded_rectangle([Q(x - 150, y), Q(x + 150, y + 30)], radius=int(8 * S), fill=C["wood"], outline=INK, width=int(5 * S))
    for dx in (-120, 120): ln(d, (x + dx, y + 30), (x + dx, 1500), w=8)
    d.rectangle([Q(x - 16, y - 90), Q(x + 16, y)], fill=(250, 246, 230), outline=INK, width=int(4 * S))
    fy = y - 90; sw = 4 * math.sin(t * 11)
    d.polygon([Q(x + sw, fy - 46), Q(x + 12, fy - 12), Q(x, fy), Q(x - 12, fy - 12)], fill=CANDLE, outline=INK)

def torch(d, x, y, on=False, ang=0.0, beam=520, flip=1):
    """Dad's torch: a grey tube with a yellow lens; when on, a pale beam."""
    ca, sa = math.cos(math.radians(ang)), math.sin(math.radians(ang))
    tip = (x + 40 * ca * flip, y + 40 * sa)
    if on:
        far = (x + beam * ca * flip, y + beam * sa)
        nx, ny = -sa, ca * flip
        d.polygon([Q(*tip), Q(far[0] + nx * 170, far[1] + ny * 170), Q(far[0] - nx * 170, far[1] - ny * 170)], fill=(244, 232, 170))
    ln(d, (x - 30 * ca * flip, y - 30 * sa), tip, w=20, fill=(150, 156, 170))
    d.ellipse([Q(tip[0] - 14, tip[1] - 14), Q(tip[0] + 14, tip[1] + 14)], fill=CANDLE if on else (200, 200, 160), outline=INK, width=int(3 * S))

def storm_start(d, t):
    """Evening, the storm outside, the lights still on: the whole family on the sofa, Biscuit on the floor."""
    living_room(d, t, dark=False, lamp=True)
    sofa(d, dark=False)
    sit = {"lh": 95, "lk": -95, "rh": 85, "rk": -85}
    person(d, (270, 1190), "rob", mood="happy", pose=sit)
    person(d, (450, 1190), "lena", mood="neutral", pose=sit)
    person(d, (630, 1200), "mia", mood="neutral", scale=0.9, pose={**sit, "ls": 120, "le": 40})
    d.rounded_rectangle([Q(700, 1050), Q(730, 1100)], radius=int(5 * S), fill=INK)  # her phone
    person(d, (800, 1220), "finn", mood="worried" if t > 2.0 else "neutral", scale=0.62, flip=-1, pose=sit)
    dog(d, 860, 1560, flip=-1)

def blackout(d, t):
    """The storm, then black: before the cut, the lit room; after, only lightning shows the family."""
    if t < 3.0:
        storm_start(d, t); return
    fl = flash_on(t, every=1.6, at=3.4)
    living_room(d, t, dark=True, flash=fl)
    sofa(d, dark=not fl)
    sit = {"lh": 95, "lk": -95, "rh": 85, "rk": -85}
    person(d, (270, 1190), "rob", mood="surprised", pose=sit)
    person(d, (450, 1190), "lena", mood="surprised", pose=sit)
    person(d, (630, 1200), "mia", mood="surprised", scale=0.9, pose=sit)
    person(d, (800, 1220), "finn", mood="worried", scale=0.62, flip=-1, pose=sit)
    dog(d, 860, 1560, flip=-1)
    if t < 3.6: d.text(Q(540, 760), "click", font=font("ExtraBold", 60), fill=C["white"], anchor="mm")

def rob_stands(d, t):
    """Dad stands up in the dark, very calm, patting himself down."""
    fl = flash_on(t, every=2.4, at=1.2)
    living_room(d, t, dark=True, flash=fl)
    sofa(d, dark=not fl)
    sit = {"lh": 95, "lk": -95, "rh": 85, "rk": -85}
    person(d, (450, 1190), "lena", mood="neutral", pose=sit)
    person(d, (630, 1200), "mia", mood="worried", scale=0.9, pose=sit)
    person(d, (800, 1220), "finn", mood="worried", scale=0.62, flip=-1, pose=sit)
    r = person(d, (300, 1400), "rob", mood="happy", pose={"ls": 150 + 10 * math.sin(t * 5), "le": 30})
    torch(d, 300 + 34, 1392, on=False, ang=90)  # the torch, sticking out of his pocket the whole time
    dog(d, 860, 1560, flip=-1)

def search(d, t):
    """The kitchen in the dark: Dad in the open fridge, its light the only light. The torch in his pocket."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=DARK)
    d.rectangle([Q(0, 1350), Q(W, H)], fill=FLOOR_DARK)
    d.rectangle([Q(0, 1340), Q(W, 1360)], fill=(110, 104, 120), outline=INK, width=int(4 * S))
    # counter with a drawer pulled open
    d.rounded_rectangle([Q(40, 980), Q(420, 1030)], radius=int(8 * S), fill=(110, 84, 64), outline=INK, width=int(5 * S))
    d.rectangle([Q(60, 1030), Q(400, 1340)], fill=(70, 66, 84), outline=INK, width=int(5 * S))
    d.rectangle([Q(110, 1060), Q(350, 1130)], fill=(90, 84, 100), outline=INK, width=int(5 * S))
    # the fridge: open, glowing
    d.polygon([Q(820, 1350), Q(980, 1350), Q(1080, H), Q(560, H)], fill=(120, 130, 150))
    d.rectangle([Q(700, 600), Q(1000, 1350)], fill=(236, 244, 250), outline=INK, width=int(7 * S))
    for y in (800, 980, 1160): ln(d, (710, y), (990, y), w=5, fill=(180, 190, 200))
    d.ellipse([Q(740, 900), Q(800, 980)], fill=C["red"], outline=INK, width=int(3 * S))
    d.rounded_rectangle([Q(860, 1080), Q(930, 1160)], radius=int(8 * S), fill=C["white"], outline=INK, width=int(4 * S))
    d.polygon([Q(700, 600), Q(620, 640), Q(620, 1320), Q(700, 1350)], fill=(210, 216, 226), outline=INK)
    k = int(t * 1.6) % 2
    person(d, (560, 1340), "rob", mood="worried" if k else "surprised", flip=1, pose={"ls": 100 + 20 * k, "le": 20, "rs": 60, "re": 20})
    torch(d, 560 - 34, 1330, on=False, ang=90)  # still in his pocket
    if int(t * 2) % 3 == 0: d.text(Q(300, 880), "?", font=font("ExtraBold", 90), fill=C["white"], anchor="mm")

def found(d, t):
    """Mum takes the torch out of Dad's pocket. Light. Dad, proud: on purpose."""
    on = t > 1.4
    living_room(d, t, dark=True)
    if on: torch(d, 610, 1140, on=True, ang=-62, beam=620, flip=-1)
    person(d, (420, 1340), "rob", mood="surprised" if t < 3.2 else "happy", pose={"ls": 150, "le": 20} if t > 3.2 else None)
    l = person(d, (680, 1340), "lena", mood="annoyed", flip=-1, pose={"ls": 40, "le": 60} if not on else {"ls": 150, "le": 10})
    if on: torch(d, l["l"][0], l["l"][1], on=False, ang=-62, flip=-1)
    else: torch(d, 420 + 34, 1330, on=False, ang=90)
    dog(d, 880, 1580, flip=-1)

def hug_biscuit(talk=False, squish=False):
    """Finn on the floor with Biscuit, holding him very tight, in the beam of the torch."""
    def draw(d, t):
        fl = flash_on(t, every=2.6, at=1.0)
        living_room(d, t, dark=True, flash=fl)
        d.polygon([Q(1080, 200), Q(1080, 520), Q(380, 1500), Q(860, 1600)], fill=(150, 144, 130) if not fl else C["wall"])  # torch beam from the side
        sofa(d, dark=not fl)
        sq = 5 * math.sin(t * 9) if squish else 0
        hold = {"lh": 95, "lk": -95, "rh": 85, "rk": -85, "ls": 62 - sq, "le": 40, "rs": 75 - sq, "re": 30}
        dog(d, 600 + sq, 1610, flip=-1)
        person(d, (440, 1560), "finn", mood="happy" if talk else "worried", scale=0.62, pose=hold)
        if squish:
            for k in range(3): ln(d, (680, 1480 - k * 34), (720, 1470 - k * 40), w=6, fill=C["white"])
            d.text(Q(760, 1380), "!", font=font("ExtraBold", 70), fill=C["white"], anchor="mm")
    return draw

def candle_sofa(focus=None, t_flash=True):
    """The candle on the little table; the family close together on the sofa, everyone looking at whoever speaks."""
    def draw(d, t):
        fl = t_flash and flash_on(t, every=3.4, at=1.6)
        living_room(d, t, dark=True, flash=fl)
        if not fl: candle(d, 540, 1300, t)
        sofa(d, dark=not fl)
        sit = {"lh": 95, "lk": -95, "rh": 85, "rk": -85}
        moods = {"rob": "neutral", "lena": "neutral", "mia": "worried", "finn": "worried"}
        if focus == "mia": moods.update(mia="worried", lena="surprised", rob="surprised")
        if focus == "lena": moods.update(lena="worried", mia="happy")
        if focus == "dad": moods.update(rob="annoyed" if t < 0.6 else "worried", lena="happy", mia="happy")
        if focus == "rob": moods.update(rob="worried", lena="happy", mia="happy", finn="happy")
        person(d, (280, 1190), "rob", mood=moods["rob"], pose=sit)
        person(d, (440, 1190), "lena", mood=moods["lena"], flip=-1 if focus == "dad" else 1, pose=sit)
        person(d, (610, 1200), "mia", mood=moods["mia"], scale=0.9, flip=-1, pose=sit)
        person(d, (770, 1220), "finn", mood=moods["finn"], scale=0.62, flip=-1, pose={**sit, "ls": 60, "le": 40})
        dog(d, 860, 1250, flip=-1)  # Biscuit squeezed onto the end of the sofa next to Finn
        candle_stick(d, 540, 1420, t)
    return draw

def blanket_head(d, who, x, y, r=40, open_=False):
    d.ellipse([Q(x - r, y - r), Q(x + r, y + r)], fill=SKIN, outline=INK, width=int(6 * S))
    if who == "rob":
        d.chord([Q(x - r - 2, y - r - 4), Q(x + r + 2, y + r * 0.2)], 180, 360, fill=C["rob"], outline=INK, width=int(5 * S))
    elif who == "lena":
        d.ellipse([Q(x - 16, y - r - 28), Q(x + 16, y - r + 4)], fill=INK)
    elif who == "mia":
        d.chord([Q(x - r - 4, y - r - 6), Q(x + r + 4, y + r * 0.2)], 180, 360, fill=INK)
    elif who == "finn":
        for kk in (-12, 0, 12): ln(d, (x + kk, y - r + 2), (x + kk * 1.4 + 5, y - r - 18), w=5)
    if open_: face(d, (x, y), r, "neutral")
    else:
        for dx in (-13, 13): ln(d, (x + dx - 8, y + 2), (x + dx + 8, y + 2), w=4)

def blanket_floor(lights=False, clock=None, drag=False):
    """Everybody on the living-room floor under all the blankets, Biscuit in the middle."""
    def draw(d, t):
        living_room(d, t, dark=not lights, lamp=lights, clock=clock)
        if not lights: candle(d, 540, 1240, t)
        if drag and t < 2.0:  # the blankets still coming in
            k = ease(t / 2.0)
            d.rounded_rectangle([Q(-200 + 300 * k, 1120), Q(200 + 300 * k, 1260)], radius=int(30 * S), fill=C["mia"], outline=INK, width=int(6 * S))
        # pillows, then heads, then the blankets on top
        heads = [("rob", 180), ("mia", 350), ("dog", 540), ("finn", 720), ("lena", 890)]
        for who, x in heads:
            if who != "dog": d.rounded_rectangle([Q(x - 80, 1140), Q(x + 80, 1210)], radius=int(26 * S), fill=C["white"], outline=INK, width=int(5 * S))
        for who, x in heads:
            if who == "dog":
                d.ellipse([Q(x - 46, 1130), Q(x + 46, 1210)], fill=C["dog"], outline=INK, width=int(6 * S))
                for side in (-1, 1): d.ellipse([Q(x + side * 40 - 15, 1136), Q(x + side * 40 + 15, 1200)], fill=C["dog2"], outline=INK, width=int(5 * S))
                d.ellipse([Q(x - 10, 1180), Q(x + 10, 1196)], fill=INK)
                for dx in (-16, 16): ln(d, (x + dx - 6, 1160), (x + dx + 6, 1160), w=4)
            else:
                blanket_head(d, who, x, 1160, open_=False)
        cols = [C["rob"], C["mia"], C["dog"], C["finn"], C["lena"]]
        for i, (col, (_, x)) in enumerate(zip(cols, heads)):
            d.rounded_rectangle([Q(x - 100, 1190), Q(x + 100, 1440)], radius=int(34 * S), fill=col, outline=INK, width=int(6 * S))
        d.rounded_rectangle([Q(60, 1260), Q(1020, 1460)], radius=int(40 * S), fill=(214, 120, 110), outline=INK, width=int(7 * S))
        for x in range(120, 1000, 110): ln(d, (x, 1270), (x + 30, 1450), w=4, fill=(236, 160, 150))
        if int(t * 1.5) % 2 == 0: d.text(Q(540, 1040), "z z z", font=font("ExtraBold", 50), fill=INK if lights else (230, 230, 240), anchor="mm")
        if lights and t < 0.4: d.text(Q(540, 760), "click", font=font("ExtraBold", 60), fill=INK, anchor="mm")
    return draw

SHOTS = [
    ([], 2.0, title_card(12, "Lights Off"), None),
    (["n1"], 0.4, storm_start, lambda t: (540, 1150, 1.3)),
    (["n2"], 0.6, blackout, lambda t: (540, 1150, 1.3)),
    (["r1"], 0.4, rob_stands, lambda t: (400, 1100, 1.6)),
    (["n3"], 0.4, search, lambda t: (620, 1080, 1.35)),
    (["n4"], 0.8, found, lambda t: (550, 1120, 1.4)),
    (["n5"], 0.2, hug_biscuit(), lambda t: (540, 1400, 1.7)),
    (["f1"], 0.3, hug_biscuit(talk=True), lambda t: (520, 1420, 2.0)),
    (["n6"], 0.7, hug_biscuit(squish=True), lambda t: (560, 1420, 1.9)),
    (["n7"], 0.5, candle_sofa(), lambda t: (540, 1150, 1.3)),
    (["m1"], 0.6, candle_sofa("mia", t_flash=False), lambda t: (610, 1080, 2.0)),
    (["l1"], 0.6, candle_sofa("lena", t_flash=False), lambda t: (470, 1080, 1.9)),
    (["n8"], 0.5, candle_sofa("dad", t_flash=False), lambda t: (400, 1100, 1.6)),
    (["r2"], 0.8, candle_sofa("rob", t_flash=False), lambda t: (300, 1060, 2.1)),
    (["n9"], 0.6, blanket_floor(drag=True), lambda t: (540, 1120, 1.12)),
    (["n10"], 0.8, blanket_floor(lights=True, clock="2:00"), lambda t: (540, 1000, 1.15)),
    (["n11"], 1.8, blanket_floor(lights=True, clock="2:00"), lambda t: (540, 1080, 1.12 + 0.015 * t)),
]

def cues(st):
    # No laugh track, no music: the fridge door, the clock at two, everybody snoring.
    return [(sfx("doors"), st[4] + 0.2, 0.35), (sfx("tick"), st[15], 0.3), (sfx("snore"), st[16] + 0.6, 0.3)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s1e12.mp4")
