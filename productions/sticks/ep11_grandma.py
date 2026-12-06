"""The Sticks S1E11 'Grandma Comes to Stay' (series bible, 30 Nov: "Oma komt later logeren, en dan zie je waar Robs
koppigheid vandaan komt"; made 6 Dec). New character: Grandma, Rob's mother (rose cardigan, grey bun, glasses).
Special moment: Grandma moves in for one week. On the first morning she rearranges Mum's whole kitchen and never admits
she is wrong: "The spoons were always in this drawer." Dad is furious: "You're wrong." "I'm not wrong."
Then they cross their arms, exactly the same. Mia sees it, Mum sees it, even Biscuit sees it. Dad: "I'm nothing like her.
I'm not wrong." Mum: "Rob. Listen to yourself."
Kern: koppigheid zit in de familie; je ergert je het meest aan wat je van je ouders hebt.
Afloop: that night Grandma and Dad both secretly get up to fix the same wobbly shelf and meet in the dark kitchen, each
with a screwdriver. Nobody says sorry. Grandma holds, Dad screws, and the shelf never wobbles again. In the morning all
three stand in front of it with crossed arms: Dad, Grandma, and Finn.
Meaning (Finn): now I know where Dad gets it from. And maybe one day someone will say that about me.
No laugh track, no music (Jarne, 1 Dec)."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *
from sticks_kit import VOICES

DIR = "/tmp/claude-0/sticks/e11"
# Grandma's own colour and voice, local to this episode (sticks_kit has no grandma voice): an older, slower, lower
# American woman's voice, since Rob (am_michael) is her son.
C["gran"] = (206, 96, 128)
VOICES["GRAN"] = ("af_sarah", 0.92, 0.9)
GREY = (196, 196, 200)
NIGHT, NIGHT_FLOOR, MOON = (46, 50, 80), (86, 72, 64), (250, 240, 200)

LINES = [
    ("n1", "N", "Every family has one person who is never wrong. Then Grandma came to stay, and we had two."),
    ("n2", "N", "Grandma is Dad's mum. She came for one week, with lots of opinions."),
    ("n3", "N", "On the first morning, she moved everything in Mum's kitchen."),
    ("l1", "LENA", "Where are the spoons?"),
    ("g1", "GRAN", "The spoons were always in this drawer."),
    ("n4", "N", "They were never in that drawer. Dad was furious."),
    ("r1", "ROB", "Mum, you can't just move things. You're wrong."),
    ("g2", "GRAN", "I'm not wrong."),
    ("n5", "N", "Dad crossed his arms. Grandma crossed her arms. Exactly the same."),
    ("m1", "MIA", "Oh no. There's two of them."),
    ("n6", "N", "Mia saw it. Mum saw it. Even Biscuit saw it."),
    ("r2", "ROB", "What? I'm nothing like her. I'm not wrong."),
    ("l2", "LENA", "Rob. Listen to yourself."),
    ("n7", "N", "That night, I heard a noise. The wobbly shelf. Dad always said he'd fix it."),
    ("n8", "N", "Grandma was in the dark kitchen, with a screwdriver. Then Dad came in. With a screwdriver."),
    ("g3", "GRAN", "It wobbles."),
    ("r3", "ROB", "I know. Hold this."),
    ("n9", "N", "Nobody said sorry. Grandma held, Dad screwed. It never wobbled again."),
    ("n10", "N", "Now I know where Dad gets it from. And maybe one day, someone will say that about me."),
]

# ---------- people ----------
CROSS = {"ls": 8, "le": -98, "rs": -8, "re": 98}

def arms_crossed(d, info, scale=1.0):
    """Two forearms folded over the shirt, the same for everybody who is never wrong."""
    nx, ny = info["neck"]; k = scale; y = ny + 16 + 72 * k
    for a, b in (((nx - 34 * k, y + 2 * k), (nx + 40 * k, y - 8 * k)), ((nx + 34 * k, y + 2 * k), (nx - 40 * k, y - 8 * k))):
        ln(d, a, b, w=10)
        d.ellipse([Q(b[0] - 9, b[1] - 9), Q(b[0] + 9, b[1] + 9)], fill=SKIN, outline=INK, width=int(4 * S))

def figure(d, hip, who, pose=None, mood="neutral", flip=1, scale=1.0, crossed=False):
    info = person(d, hip, who, pose=CROSS if crossed else pose, mood=mood, flip=flip, scale=scale)
    if crossed: arms_crossed(d, info, scale)
    return info

def gran(d, hip, pose=None, mood="neutral", flip=1, crossed=False, scale=0.95):
    """Grandma: rose cardigan, grey hair with a bun, round glasses."""
    info = figure(d, hip, "gran", pose=pose, mood=mood, flip=flip, scale=scale, crossed=crossed)
    hx, hy = info["head"]; r = 44 * (1.0 if scale >= 0.9 else 1.05)
    nx, ny = info["neck"]
    for by in (40, 80, 120): d.ellipse([Q(nx - 5, ny + by * scale - 5), Q(nx + 5, ny + by * scale + 5)], fill=C["white"], outline=INK, width=int(2 * S))
    d.chord([Q(hx - r - 4, hy - r - 6), Q(hx + r + 4, hy - r * 0.3)], 180, 360, fill=GREY, outline=INK, width=int(4 * S))
    d.ellipse([Q(hx - 6 * flip - 24, hy - r - 38), Q(hx - 6 * flip + 24, hy - r + 4)], fill=GREY, outline=INK, width=int(4 * S))
    ex = hx + 6 * flip
    for dx in (-15, 15):
        d.ellipse([Q(ex + dx - 13, hy - 9 - 13), Q(ex + dx + 13, hy - 9 + 13)], outline=INK, width=int(3.5 * S))
    ln(d, (ex - 2, hy - 10), (ex + 2, hy - 10), w=3.5)
    return info

def screwdriver(d, hand, up=True):
    x, y = hand
    d.rounded_rectangle([Q(x - 10, y - 14), Q(x + 10, y + 22)], radius=int(5 * S), fill=C["red"], outline=INK, width=int(3 * S))
    ln(d, (x, y - 14), (x, y - 60) if up else (x, y + 60), w=5, fill=(170, 170, 180))

# ---------- the kitchen ----------
JARS = [("TEA", (150, 190, 140)), ("SALT", (230, 230, 230)), ("SUGAR", (240, 210, 150))]

def kitchen(d, t=0.0, night=False, wobble=0.0, jar_order=(0, 1, 2), drawer=None, door=False):
    """Mum's kitchen: counter with three drawers on the left, window, and the wobbly shelf on the right."""
    wall = NIGHT if night else (240, 236, 214)
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=wall)
    if not night:
        for y in range(880, 1050, 40):  # tiles behind the counter
            d.line([Q(40, y), Q(600, y)], fill=(222, 214, 190), width=int(3 * S))
    d.rectangle([Q(0, 1350), Q(W, H)], fill=NIGHT_FLOOR if night else C["floor"])
    if not night:
        for x in range(-40, W, 160): d.line([Q(x, 1350), Q(x - 120, H)], fill=C["floor2"], width=int(4 * S))
    # window
    d.rounded_rectangle([Q(110, 330), Q(400, 640)], radius=int(10 * S), fill=(30, 34, 60) if night else C["sky"], outline=INK, width=int(7 * S))
    ln(d, (255, 330), (255, 640), w=6); ln(d, (110, 485), (400, 485), w=6)
    if night: d.ellipse([Q(300, 360), Q(360, 420)], fill=MOON)
    else: d.ellipse([Q(300, 370), Q(350, 420)], fill=(255, 220, 120))
    # door to the hall (Finn peeks here at night)
    dc = (60, 54, 60) if night else C["door"]
    d.rounded_rectangle([Q(880, 760), Q(1080, 1350)], radius=int(8 * S), fill=dc, outline=INK, width=int(6 * S))
    # counter with three drawers
    top = (120, 84, 60) if night else C["wood"]
    front = (90, 80, 90) if night else (250, 246, 238)
    d.rounded_rectangle([Q(40, 1040), Q(600, 1080)], radius=int(8 * S), fill=top, outline=INK, width=int(6 * S))
    d.rectangle([Q(60, 1080), Q(580, 1350)], fill=front, outline=INK, width=int(6 * S))
    for i in range(3):
        y = 1100 + i * 82
        dx = 50 if drawer == i else 0
        d.rounded_rectangle([Q(80 + dx, y), Q(560 + dx, y + 68)], radius=int(6 * S), fill=front, outline=INK, width=int(5 * S))
        ln(d, (290 + dx, y + 34), (350 + dx, y + 34), w=7)
        if drawer == i:  # empty inside: no spoons
            d.rectangle([Q(560, y + 4), Q(610, y + 64)], fill=(200, 190, 170), outline=INK, width=int(3 * S))
    # jars on the counter
    for slot, j in enumerate(jar_order):
        name, col = JARS[j]; x = 140 + slot * 160
        d.rounded_rectangle([Q(x - 50, 920), Q(x + 50, 1040)], radius=int(14 * S), fill=col, outline=INK, width=int(5 * S))
        d.rounded_rectangle([Q(x - 40, 900), Q(x + 40, 924)], radius=int(6 * S), fill=C["wood"], outline=INK, width=int(4 * S))
        d.text(Q(x, 985), name, font=font("ExtraBold", 24), fill=INK, anchor="mm")
    shelf(d, wobble, night)
    if night:  # moonlight on the floor
        d.polygon([Q(110, 640), Q(400, 640), Q(560, 1350), Q(260, 1350)], fill=(60, 64, 96))

def shelf(d, wobble, night):
    """The wobbly shelf: fixed on the left bracket, loose on the right. wobble = degrees of tilt."""
    x0, y0, w = 560, 620, 340
    a = math.radians(wobble)
    x1, y1 = x0 + w * math.cos(a), y0 + w * math.sin(a)
    col = (120, 84, 60) if night else C["wood"]
    d.polygon([Q(x0, y0 - 14), Q(x1, y1 - 14), Q(x1, y1 + 14), Q(x0, y0 + 14)], fill=col, outline=INK)
    ln(d, (x0 + 20, y0 + 14), (x0 + 20, y0 + 90), w=8); ln(d, (x0 + 20, y0 + 90), (x0 + 80, y0 + 14), w=6)
    ln(d, (x1 - 20, y1 + 14), (x1 - 20, y1 + 90), w=8)
    for i, col2 in enumerate(((230, 120, 100), (120, 170, 220), (240, 220, 130))):  # three plates standing on it
        px = x0 + 70 + i * 100; py = y0 + (px - x0) * math.tan(a) - 14
        d.ellipse([Q(px - 34, py - 68), Q(px + 34, py)], fill=col2, outline=INK, width=int(5 * S))

# ---------- shots ----------
def opening(d, t):
    """Dad and Grandma side by side, arms crossed, the same face."""
    kitchen(d)
    figure(d, (380, 1330), "rob", mood="annoyed", crossed=True)
    gran(d, (700, 1336), mood="annoyed", flip=-1, crossed=True)

def arrival(d, t):
    hallway(d)
    k = ease(t / 2.6)
    x = 900 - 300 * k
    info = gran(d, (x, 1336), mood="happy", flip=-1, pose=walk(t, 4.0, 14) if k < 1 else {"ls": -20})
    hx, hy = info["r"]
    d.rounded_rectangle([Q(hx - 70, hy - 10), Q(hx + 50, hy + 90)], radius=int(12 * S), fill=(120, 90, 70), outline=INK, width=int(6 * S))
    ln(d, (hx - 20, hy - 10), (hx, hy - 30), w=6)
    figure(d, (150, 1330), "rob", mood="neutral", pose={"ls": 150, "le": 10} if int(t * 3) % 2 else {"ls": 130, "le": 20})
    figure(d, (330, 1330), "lena", mood="neutral")
    figure(d, (470, 1370), "finn", mood="happy", scale=0.62)

def rearrange(d, t):
    orders = [(0, 1, 2), (1, 0, 2), (2, 0, 1), (2, 1, 0)]
    kitchen(d, jar_order=orders[min(3, int(t / 1.0))])
    gran(d, (700, 1336), mood="happy", flip=-1, pose={"ls": 120 + 15 * math.sin(t * 5), "le": 30})

def spoons_lena(d, t):
    kitchen(d, jar_order=(2, 1, 0), drawer=0)
    figure(d, (300, 1340), "lena", mood="annoyed", pose={"ls": 70, "le": 40})
    gran(d, (760, 1336), mood="neutral", flip=-1)

def spoons_gran(d, t):
    kitchen(d, jar_order=(2, 1, 0), drawer=0)
    figure(d, (300, 1340), "lena", mood="surprised")
    gran(d, (760, 1336), mood="happy", flip=-1, pose={"ls": 95, "le": 0})

def furious(talk):
    def draw(d, t):
        kitchen(d, jar_order=(2, 1, 0))
        k = ease(t / 1.2) if talk == "n" else 1
        figure(d, (120 + 220 * k, 1330), "rob", mood="annoyed", pose={"ls": 100, "le": 0} if talk == "rob" else (walk(t, 6, 18) if k < 1 else None))
        gran(d, (720, 1336), mood="annoyed" if talk == "gran" else "neutral", flip=-1, crossed=talk == "gran")
        figure(d, (90, 1340), "lena", mood="neutral")
    return draw

def crossing(d, t):
    kitchen(d, jar_order=(2, 1, 0))
    figure(d, (360, 1330), "rob", mood="annoyed", crossed=t > 1.4)
    gran(d, (720, 1336), mood="annoyed", flip=-1, crossed=t > 3.0)

def mia_sees(d, t):
    kitchen(d, jar_order=(2, 1, 0))
    figure(d, (300, 1330), "rob", mood="annoyed", crossed=True)
    gran(d, (560, 1336), mood="annoyed", flip=-1, crossed=True)
    info = figure(d, (900, 1345), "mia", mood="surprised", scale=0.9, flip=-1, pose={"ls": 70, "le": 50})
    hx, hy = info["l"]
    d.rounded_rectangle([Q(hx - 16, hy - 40), Q(hx + 16, hy + 10)], radius=int(5 * S), fill=INK)

def everyone_sees(d, t):
    kitchen(d, jar_order=(2, 1, 0))
    figure(d, (420, 1310), "rob", mood="annoyed", crossed=True, scale=0.9)
    gran(d, (640, 1316), mood="annoyed", flip=-1, crossed=True, scale=0.86)
    figure(d, (140, 1400), "mia", mood="surprised", scale=0.9)
    figure(d, (900, 1400), "lena", mood="surprised" if t > 1.2 else "neutral", flip=-1)
    dog(d, 560, 1560, flip=-1)
    for i, (x, y) in enumerate(((140, 1000), (900, 980), (480, 1380))):
        if t > 0.2 + 1.0 * i:
            d.text(Q(x, y), "!", font=font("ExtraBold", 90), fill=C["red"], anchor="mm", stroke_width=int(4 * S), stroke_fill=INK)

def rob_denies(talk):
    def draw(d, t):
        kitchen(d, jar_order=(2, 1, 0))
        figure(d, (380, 1330), "rob", mood="annoyed", crossed=True)
        gran(d, (680, 1336), mood="happy" if talk == "lena" else "annoyed", flip=-1, crossed=True)
        figure(d, (920, 1340), "lena", mood="neutral" if talk == "lena" else "tired", flip=-1)
    return draw

def night_shelf(d, t):
    kitchen(d, night=True, wobble=3 * math.sin(t * 9) * (1 if int(t) % 2 == 0 else 0.3), jar_order=(2, 1, 0))
    if t > 2.0:  # Finn peeking in from the hall door
        figure(d, (960, 1370), "finn", mood="worried", scale=0.62, flip=-1)

def night_meet(d, t):
    kitchen(d, night=True, wobble=3 * math.sin(t * 9), jar_order=(2, 1, 0))
    g = gran(d, (560, 1336), mood="surprised" if t > 3.4 else "neutral", pose={"ls": 150, "le": 10})
    screwdriver(d, g["l"])
    if t > 2.6:
        k = ease((t - 2.6) / 1.4)
        r = figure(d, (1080 - 240 * k, 1330), "rob", mood="surprised", flip=-1, pose={"ls": 100, "le": 40})
        screwdriver(d, r["l"])

def night_talk(who):
    def draw(d, t):
        kitchen(d, night=True, wobble=2.5 * math.sin(t * 9), jar_order=(2, 1, 0))
        g = gran(d, (560, 1336), mood="happy" if who == "gran" else "neutral", pose={"ls": 100, "le": 40})
        screwdriver(d, g["l"])
        r = figure(d, (840, 1330), "rob", mood="happy" if who == "rob" else "neutral", flip=-1, pose={"ls": 100, "le": 40})
        screwdriver(d, r["l"])
    return draw

def fixing(d, t):
    kitchen(d, night=True, wobble=max(0.0, 3 - t) * math.sin(t * 9), jar_order=(2, 1, 0))
    gran(d, (760, 1336), mood="neutral", flip=-1, pose={"ls": 165, "le": 15})
    r = figure(d, (900, 1330), "rob", mood="neutral", flip=-1, pose={"ls": 170 + 8 * math.sin(t * 10), "le": 0})
    screwdriver(d, r["l"])
    if t > 2.4:
        figure(d, (300, 1370), "finn", mood="happy", scale=0.62)

def morning(d, t):
    kitchen(d, jar_order=(2, 1, 0))
    figure(d, (320, 1330), "rob", mood="happy", crossed=True)
    gran(d, (560, 1336), mood="happy", crossed=True)
    figure(d, (770, 1370), "finn", mood="happy" if t > 1.6 else "neutral", scale=0.62, crossed=t > 1.0, flip=-1)

SHOTS = [
    ([], 2.0, title_card(11, "Grandma Comes to Stay"), None),
    (["n1"], 0.3, opening, lambda t: (540, 1050, 1.35 + 0.03 * t)),
    (["n2"], 0.3, arrival, lambda t: (540, 1050, 1.25)),
    (["n3"], 0.3, rearrange, lambda t: (420, 1050, 1.35)),
    (["l1"], 0.2, spoons_lena, lambda t: (420, 1080, 1.45)),
    (["g1"], 0.3, spoons_gran, lambda t: (560, 1050, 1.4)),
    (["n4"], 0.2, furious("n"), lambda t: (480, 1050, 1.3)),
    (["r1"], 0.2, furious("rob"), lambda t: (520, 1050, 1.4)),
    (["g2"], 0.3, furious("gran"), lambda t: (640, 1050, 1.6)),
    (["n5"], 0.3, crossing, lambda t: (540, 1050, 1.35)),
    (["m1"], 0.3, mia_sees, lambda t: (620, 1080, 1.3)),
    (["n6"], 0.3, everyone_sees, lambda t: (540, 1150, 1.2)),
    (["r2"], 0.2, rob_denies("rob"), lambda t: (520, 1050, 1.45)),
    (["l2"], 0.3, rob_denies("lena"), lambda t: (680, 1050, 1.4)),
    (["n7"], 0.3, night_shelf, lambda t: (720, 900, 1.35)),
    (["n8"], 0.3, night_meet, lambda t: (720, 1000, 1.3)),
    (["g3"], 0.2, night_talk("gran"), lambda t: (700, 1000, 1.5)),
    (["r3"], 0.3, night_talk("rob"), lambda t: (700, 1000, 1.5)),
    (["n9"], 0.3, fixing, lambda t: (680, 1000, 1.25)),
    (["n10"], 1.5, morning, lambda t: (560, 1050, 1.35 + 0.03 * t)),
]

def cues(st):
    # No laugh track: the front door when Grandma arrives, the clock at night, the morning birds.
    return [(sfx("doors"), st[2] + 0.2, 0.35), (sfx("tick"), st[14], 0.3), (sfx("birds"), st[19], 0.3)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s1e11.mp4")
