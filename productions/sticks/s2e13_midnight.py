"""The Sticks S2E13 'I missed midnight. So my family did it again.' (made 28 Dec for New Year's Eve; pattern of
LEARNINGS.md: a small childhood moment with a parent, seen through Finn).
Special moment: Finn wants to stay awake for New Year's Eve and falls asleep at nine, his face next to the popcorn. In
the morning he has missed it. Mum takes the clock off the wall and turns it back, Dad closes the curtains, and they all
count down again, in pyjamas, at eight in the morning.
Meaning (Finn): midnight isn't a time, it's when everybody is there.
No title card (LEARNINGS.md, 27 Dec). No laugh track, no music."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *

DIR = "/tmp/claude-0/sticks/s2e13"
NIGHT, SOFA, SOFA2 = (38, 44, 84), (92, 132, 176), (70, 106, 148)

LINES = [
    ("n1", "N", "I missed midnight on New Year's Eve. So my family did it again."),
    ("n2", "N", "I had a plan. I was going to stay awake. I practised all week."),
    ("n3", "N", "At seven, I wasn't tired. At eight, I wasn't tired."),
    ("n4", "N", "At nine, I closed my eyes for one second."),
    ("n5", "N", "It was a very long second."),
    ("r1", "ROB", "Finn. It's nearly midnight."),
    ("n6", "N", "Dad tried to wake me up. Mia used the party horn. In my ear."),
    ("m1", "MIA", "He's gone."),
    ("n7", "N", "When I opened my eyes, it was light outside. It was already next year."),
    ("f1", "FINN", "You did it without me."),
    ("n8", "N", "Nobody said anything. Then Mum took the clock off the wall."),
    ("l1", "LENA", "That's funny. It says one minute to twelve."),
    ("n9", "N", "Dad closed the curtains. Mia gave me a hat. And we all counted."),
    ("f2", "FINN", "Three! Two! One!"),
    ("r2", "ROB", "Happy New Year, Finn!"),
    ("n10", "N", "It was eight in the morning. It was the best midnight ever."),
    ("n11", "N", "Midnight isn't really a time. It's when everybody is there."),
]
NATURAL = {
    "n1": [("I missed midnight on New Year's Eve.", 0.95, 0.3), ("So my family did it again.", 0.95, 0)],
    "n2": [("I had a plan.", 0.95, 0.25), ("I was going to stay awake.", 0.98, 0.25), ("I practised all week.", 0.97, 0)],
    "n3": [("At seven, I wasn't tired.", 1.0, 0.3), ("At eight, I wasn't tired.", 0.95, 0)],
    "n4": [("At nine,", 0.92, 0.25), ("I closed my eyes for one second.", 0.92, 0)],
    "n6": [("Dad tried to wake me up.", 0.98, 0.25), ("Mia used the party horn.", 0.98, 0.35), ("In my ear.", 0.92, 0)],
    "n7": [("When I opened my eyes, it was light outside.", 0.95, 0.35), ("It was already next year.", 0.9, 0)],
    "n8": [("Nobody said anything.", 0.93, 0.45), ("Then Mum took the clock off the wall.", 0.95, 0)],
    "n9": [("Dad closed the curtains.", 0.98, 0.2), ("Mia gave me a hat.", 0.98, 0.2), ("And we all counted.", 0.95, 0)],
    "f2": [("Three!", 1.0, 0.35), ("Two!", 1.0, 0.35), ("One!", 1.0, 0)],
    "n10": [("It was eight in the morning.", 0.95, 0.35), ("It was the best midnight ever.", 0.95, 0)],
    "n11": [("Midnight isn't really a time.", 0.92, 0.35), ("It's when everybody is there.", 0.9, 0)],
}

# ---------- things ----------
def clock(d, x, y, h, m, r=84):
    """A round wall clock; h and m may be fractions, so the hands can turn."""
    d.ellipse([Q(x - r, y - r), Q(x + r, y + r)], fill=C["white"], outline=INK, width=int(8 * S))
    for i in range(12):
        a = math.radians(i * 30)
        ln(d, (x + (r - 20) * math.sin(a), y - (r - 20) * math.cos(a)), (x + (r - 14) * math.sin(a), y - (r - 14) * math.cos(a)), w=5)
    a, b = math.radians((h % 12 + m / 60) * 30), math.radians(m * 6)
    ln(d, (x, y), (x + r * 0.48 * math.sin(a), y - r * 0.48 * math.cos(a)), w=11)
    ln(d, (x, y), (x + r * 0.7 * math.sin(b), y - r * 0.7 * math.cos(b)), w=7, fill=C["red"])
    d.ellipse([Q(x - 7, y - 7), Q(x + 7, y + 7)], fill=INK)

def firework(d, x, y, t, col, r=64):
    k = (t % 1.3) / 1.3
    for i in range(10):
        a = math.radians(i * 36 + 10); p, q = r * ease(k * 1.4) * 0.55, r * ease(k * 1.4)
        if k < 0.85: ln(d, (x + p * math.cos(a), y + p * math.sin(a)), (x + q * math.cos(a), y + q * math.sin(a)), w=6, fill=col)

def room(d, t=0.0, night=True, works=False, curtains=0.0, clk=(9, 0)):
    dark = night or curtains > 0.9
    a, b = ((214, 196, 182), (204, 184, 170)) if dark else (C["wall"], C["wall2"])
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=a)
    for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=b)
    d.rectangle([Q(0, 1350), Q(W, H)], fill=(168, 126, 92) if dark else C["floor"])
    d.rectangle([Q(0, 1340), Q(W, 1360)], fill=C["frame"], outline=INK, width=int(4 * S))
    d.rounded_rectangle([Q(110, 470), Q(560, 830)], radius=int(10 * S), fill=NIGHT if night else C["sky"], outline=INK, width=int(8 * S))
    if night:
        for x, y in ((160, 520), (250, 610), (420, 510), (505, 590), (190, 760)): d.ellipse([Q(x - 4, y - 4), Q(x + 4, y + 4)], fill=(250, 240, 190))
        if works:
            firework(d, 215, 620, t, (255, 196, 70)); firework(d, 440, 700, t + 0.5, (240, 110, 120)); firework(d, 390, 560, t + 0.9, (130, 210, 240), 48)
    else: d.ellipse([Q(420, 510), Q(500, 590)], fill=(255, 210, 90))
    ln(d, (335, 474), (335, 826), w=7); ln(d, (114, 650), (556, 650), w=7)
    if curtains > 0:
        wd = 60 + 175 * curtains
        for x0, x1 in ((100, 100 + wd), (570 - wd, 570)):
            d.rectangle([Q(x0, 450), Q(x1, 870)], fill=C["red"], outline=INK, width=int(6 * S))
            for i in range(1, 4): ln(d, (x0 + (x1 - x0) * i / 4, 470), (x0 + (x1 - x0) * i / 4, 860), w=4, fill=(170, 50, 46))
        ln(d, (80, 450), (590, 450), w=12, fill=C["wood"])
    if clk: clock(d, 800, 600, *clk)
    # paper garland
    for i in range(12):
        x = 40 + i * 92; y = 330 + 26 * math.sin(i * 1.05)
        d.polygon([Q(x - 30, y), Q(x + 30, y), Q(x, y + 58)], fill=(C["rob"], C["lena"], C["mia"], C["finn"])[i % 4], outline=INK)

def sofa(d):
    d.rounded_rectangle([Q(130, 1060), Q(950, 1400)], radius=int(50 * S), fill=SOFA, outline=INK, width=int(8 * S))
    d.rounded_rectangle([Q(180, 1260), Q(900, 1420)], radius=int(30 * S), fill=SOFA2, outline=INK, width=int(7 * S))
    for x in (90, 890): d.rounded_rectangle([Q(x, 1160), Q(x + 100, 1440)], radius=int(40 * S), fill=SOFA, outline=INK, width=int(8 * S))

def hat(d, head, col, tilt=0):
    hx, hy = head
    d.polygon([Q(hx - 34, hy - 36), Q(hx + 34, hy - 36), Q(hx + tilt, hy - 124)], fill=col, outline=INK, width=int(6 * S))
    d.ellipse([Q(hx + tilt - 12, hy - 138), Q(hx + tilt + 12, hy - 114)], fill=C["white"], outline=INK, width=int(4 * S))

def horn(d, p, t, flip=1):
    x, y = p; n = 60 + 60 * abs(math.sin(t * 5))
    ln(d, (x, y), (x + 26 * flip, y), w=14, fill=C["finn"]); ln(d, (x + 26 * flip, y), (x + (26 + n) * flip, y), w=18, fill=C["red"])

def popcorn(d, x, y):
    for i in range(9): d.ellipse([Q(x - 62 + i * 14, y - 44 - 14 * (i % 3)), Q(x - 34 + i * 14, y - 16 - 14 * (i % 3))], fill=(255, 246, 214), outline=INK, width=int(3 * S))
    d.polygon([Q(x - 72, y - 26), Q(x + 72, y - 26), Q(x + 50, y + 50), Q(x - 50, y + 50)], fill=C["red"], outline=INK, width=int(6 * S))
    for q in (-34, 0, 34): ln(d, (x + q, y - 18), (x + q * 0.75, y + 42), w=10, fill=C["white"])

def asleep(d, t, x=430, y=1300, z=True):
    """Finn asleep on the sofa: he lies on a cushion, mouth open, his hat has slipped."""
    b = 4 * math.sin(t * 2.2)
    d.rounded_rectangle([Q(x - 150, y - 90), Q(x + 40, y + 30)], radius=int(40 * S), fill=C["white"], outline=INK, width=int(6 * S))
    ln(d, (x + 230, y - 16), (x + 330, y + 2)); ln(d, (x + 330, y + 2), (x + 410, y - 8))
    d.rounded_rectangle([Q(x + 40, y - 62 - b), Q(x + 250, y + 16)], radius=int(28 * S), fill=C["finn"], outline=INK, width=int(7 * S))
    hx, hy, r = x - 10, y - 40, 56
    d.ellipse([Q(hx - r, hy - r), Q(hx + r, hy + r)], fill=SKIN, outline=INK, width=int(7 * S))
    for kk in (-14, 0, 14): ln(d, (hx + kk - 34, hy - 42 + kk * 0.4), (hx + kk - 48, hy - 64 + kk * 0.4), w=6)
    for dx in (-20, 16): d.arc([Q(hx + dx - 12, hy - 16), Q(hx + dx + 12, hy + 4)], 10, 170, fill=INK, width=int(5 * S))
    d.ellipse([Q(hx - 9, hy + 14), Q(hx + 9, hy + 30 + b)], fill=INK)
    ln(d, (x + 110, y - 20 - b), (x + 180, y + 26), w=9)
    if z:
        for i in range(3):
            f = (t * 0.45 + i / 3) % 1
            d.text(Q(hx + 50 + 70 * f, hy - 70 - 150 * f), "z", font=font("ExtraBold", 40 + 26 * f), fill=INK, anchor="mm")

def sitting(d, x, y, mood="happy", eyes=False, party=True, scale=0.8):
    p = person(d, (x, y), "finn", mood=mood, scale=scale, pose={"lh": 70, "lk": -64, "rh": 58, "rk": -56, "ls": 40, "le": 60, "rs": -20, "re": 40})
    if party: hat(d, p["head"], C["mia"], 8)
    return p

# ---------- scenes ----------
def opening(d, t):
    """The event at 0 s: fireworks and a party at the window, and Finn fast asleep."""
    room(d, t, works=True, clk=(12, 0)); sofa(d)
    for x, who, col in ((330, "rob", C["lena"]), (560, "lena", C["finn"]), (770, "mia", C["rob"])):
        p = person(d, (x, 1120 - 10 * abs(math.sin(t * 5 + x))), who, mood="happy", pose={"ls": 150, "le": 10, "rs": -150, "re": -10})
        if who != "rob": hat(d, p["head"], col)
    d.rounded_rectangle([Q(180, 1150), Q(900, 1420)], radius=int(30 * S), fill=SOFA2, outline=INK, width=int(7 * S))
    for x in (90, 890): d.rounded_rectangle([Q(x, 1160), Q(x + 100, 1440)], radius=int(40 * S), fill=SOFA, outline=INK, width=int(8 * S))
    asleep(d, t)

def plan(d, t):
    """Practising: a mirror stare, eyes wide open."""
    room(d, t, clk=(7, 0)); sofa(d)
    p = sitting(d, 520, 1290, mood="surprised", party=False, scale=0.95)
    for dx in (-15, 15):
        hx, hy = p["head"]; d.ellipse([Q(hx + 6 + dx - 13, hy - 24), Q(hx + 6 + dx + 13, hy + 2)], fill=C["white"], outline=INK, width=int(4 * S)); d.ellipse([Q(hx + 6 + dx - 5, hy - 16), Q(hx + 6 + dx + 5, hy - 6)], fill=INK)
    popcorn(d, 760, 1230)

def evening(d, t):
    late = t > 2.3
    room(d, t, clk=(8 if late else 7, 0)); sofa(d)
    p = sitting(d, 520, 1290, mood="tired" if late else "happy")
    if late:
        hx, hy = p["head"]; o = 12 + 8 * math.sin(t * 2)
        d.ellipse([Q(hx - 6, hy + 8), Q(hx + 18, hy + 10 + o)], fill=INK)  # a yawn
    popcorn(d, 760, 1230)

def nine(d, t):
    room(d, t, clk=(9, 0)); sofa(d)
    k = ease((t - 1.6) / 1.2)
    if k < 0.99: popcorn(d, 760, 1230)
    if k < 0.99:
        p = sitting(d, 520 - 40 * k, 1290 + 10 * k, mood="tired")
        if t > 1.2:
            hx, hy = p["head"]
            for dx in (-9, 21):
                d.ellipse([Q(hx + dx - 11, hy - 20), Q(hx + dx + 11, hy + 2)], fill=SKIN); ln(d, (hx + dx - 9, hy - 8), (hx + dx + 9, hy - 8), w=5)
    else: asleep(d, t); popcorn(d, 760, 1420)

def long_second(d, t):
    """One very long second: the clock hands race from nine to nearly twelve."""
    m = min(174, 95 * t); room(d, t, clk=(9 + m // 60, m % 60)); sofa(d); asleep(d, t); popcorn(d, 760, 1420)

def wake(horn_on=False, gone=False):
    def draw(d, t):
        room(d, t, clk=(11, 56)); sofa(d)
        mi = person(d, (250, 1400), "mia", mood="annoyed" if gone else "neutral", pose={"ls": 80, "le": 20} if horn_on else {"ls": 20})
        hat(d, mi["head"], C["rob"])
        asleep(d, t, x=470, z=not horn_on)
        r = person(d, (850, 1430), "rob", mood="worried", flip=-1, pose={"ls": 60 + (10 * math.sin(t * 9) if not gone else 0), "le": 10})
        if horn_on: horn(d, (mi["head"][0] + 40, mi["head"][1] + 16), t)
    return draw

def morning(sad=False):
    def draw(d, t):
        room(d, t, night=False, clk=(8, 0)); sofa(d)
        p = sitting(d, 500, 1290, mood="worried" if sad or t > 2.4 else "surprised", party=False)
        d.rounded_rectangle([Q(420, 1290), Q(760, 1420)], radius=int(40 * S), fill=C["lena"], outline=INK, width=int(6 * S))  # blanket
        if sad:
            hx, hy = p["head"]; f = (t * 0.7) % 1
            d.ellipse([Q(hx + 22, hy + 46 * f), Q(hx + 34, hy + 16 + 46 * f)], fill=(130, 190, 240), outline=INK, width=int(2 * S))
        for x, col in ((250, C["rob"]), (850, C["mia"])): d.polygon([Q(x - 34, 1530), Q(x + 34, 1530), Q(x + 6, 1450)], fill=col, outline=INK)
        for i in range(16): d.rectangle([Q(100 + i * 57, 1490 + (i * 37) % 60), Q(116 + i * 57, 1500 + (i * 37) % 60)], fill=(C["red"], C["finn"], C["lena"])[i % 3])
    return draw

def mum_clock(talk=False):
    def draw(d, t):
        room(d, t, night=False, clk=None); 
        off = talk or t > 2.0
        if not off: clock(d, 800, 600, 8, 0)
        sofa(d)
        sitting(d, 330, 1290, mood="surprised" if talk else "worried", party=False)
        m = person(d, (790, 1420 if off else 1340), "lena", mood="happy" if talk else "neutral", flip=-1, pose={"ls": 62, "le": 40, "rs": 50, "re": 50} if off else {"ls": 165, "le": 0, "rs": 160, "re": 0})
        if off:
            k = ease(t / 1.4) if talk else 0  # the hands turn back from eight to one minute to twelve
            tot = 480 - 481 * k
            clock(d, m["l"][0] + 6, m["l"][1] - 10, (tot // 60) % 12, tot % 60, r=92)
    return draw

def curtains(d, t):
    k = ease((t - 0.2) / 1.3)
    room(d, t, night=False, curtains=max(0.02, k), clk=(11, 59)); sofa(d)
    person(d, (300, 1190), "rob", mood="happy", pose={"ls": 120 - 40 * k, "le": 0, "rs": -120 + 40 * k})
    sofa(d)
    f = sitting(d, 560, 1290, mood="happy" if t > 2.0 else "surprised", party=t > 2.4)
    m = person(d, (840, 1430), "mia", mood="happy", flip=-1, pose={"ls": 100, "le": 20})
    if t <= 2.4: hat(d, (m["l"][0], m["l"][1] + 50), C["mia"])

def party(done=True, shout=None):
    def draw(d, t):
        room(d, t, night=False, curtains=1.0, clk=(12, 0) if done else (11, 59))
        up = {"ls": 150, "le": 10, "rs": -150, "re": -10}
        for x, who, col in ((170, "rob", C["lena"]), (400, "lena", C["finn"]), (900, "mia", C["rob"])):
            p = person(d, (x, 1400 - (14 * abs(math.sin(t * 5 + x)) if done else 0)), who, mood="happy", pose=up if done else {"ls": 60, "le": 60})
            if who != "rob": hat(d, p["head"], col)
        f = person(d, (650, 1430 - (34 * abs(math.sin(t * 5.5)) if done else 6 * abs(math.sin(t * 6)))), "finn", mood="happy", scale=0.72, pose=up)
        hat(d, f["head"], C["mia"], 8)
        if shout:
            i = min(2, int(t / 0.95)); d.text(Q(540, 980), "321"[i], font=font("ExtraBold", 230), fill=C["finn"], anchor="mm", stroke_width=int(10 * S), stroke_fill=INK)
        if done:
            for i in range(46):
                x = (i * 173) % W; y = (i * 97 + t * (240 + (i * 31) % 160)) % 1500
                d.rectangle([Q(x, y), Q(x + 16, y + 24)], fill=(C["red"], C["finn"], C["lena"], C["mia"], C["rob"])[i % 5])
        dog(d, 860, 1560, flip=-1)
    return draw

def couch(d, t):
    """After: all four on the sofa in the dark living room, Finn in the middle, Biscuit asleep in front."""
    room(d, t, night=False, curtains=0.55, clk=(12, 4)); sofa(d)
    seat = {"lh": 62, "lk": -58, "rh": 50, "rk": -48}
    for x, who, col, fl in ((250, "rob", None, 1), (430, "lena", C["finn"], 1), (820, "mia", C["rob"], -1)):
        p = person(d, (x, 1300), who, mood="happy", flip=fl, pose={**seat, "ls": 30, "le": 40})
        if col: hat(d, p["head"], col)
    f = person(d, (625, 1300), "finn", mood="happy", scale=0.72, pose={**seat, "ls": 30, "le": 40}); hat(d, f["head"], C["mia"], 8)
    dog(d, 520, 1590, sleep=True)

SHOTS = [
    (["n1"], 0.4, opening, lambda t: (500, 1050, 1.12)),
    (["n2"], 0.3, plan, lambda t: (560, 1130, 1.35 + 0.02 * t)),
    (["n3"], 0.3, evening, lambda t: (600, 1000, 1.15)),
    (["n4"], 0.5, nine, lambda t: (560, 1050, 1.2 + 0.03 * t)),
    (["n5"], 0.6, long_second, lambda t: (560, 1000, 1.15)),
    (["r1"], 0.3, wake(), lambda t: (560, 1200, 1.2)),
    (["n6"], 0.4, wake(horn_on=True), lambda t: (520, 1200, 1.2)),
    (["m1"], 0.6, wake(gone=True), lambda t: (420, 1200, 1.4)),
    (["n7"], 0.4, morning(), lambda t: (500, 1080, 1.15)),
    (["f1"], 0.7, morning(sad=True), lambda t: (500, 1170, 1.55)),
    (["n8"], 0.5, mum_clock(), lambda t: (600, 1050, 1.15)),
    (["l1"], 0.6, mum_clock(talk=True), lambda t: (600, 1180, 1.35)),
    (["n9"], 0.3, curtains, lambda t: (540, 1080, 1.1)),
    (["f2"], 0.2, party(done=False, shout=True), lambda t: (560, 1180, 1.15)),
    (["r2"], 0.9, party(), lambda t: (540, 1150, 1.08)),
    (["n10"], 0.4, party(), lambda t: (540, 1180, 1.0 + 0.015 * t)),
    (["n11"], 1.6, couch, lambda t: (540, 1180, 1.15 + 0.02 * t)),
]

def cues(st):
    return [(sfx("tick"), st[4], 0.5), (sfx("birds"), st[8], 0.25)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s2e13.mp4", natural=NATURAL)
