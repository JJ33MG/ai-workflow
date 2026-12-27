"""The Sticks S2E12 'I cut my own hair. Then Dad tried to fix it.' (made 27 Dec; pattern of LEARNINGS.md 14 Dec: a small
childhood disaster everybody had, seen through Finn).
Special moment: one snip, then the other side is longer. A winter hat at breakfast in June. Dad says "I can fix this"
and cannot. The next morning Dad takes off his cap: he has cut his own hair too. "Now there's two of us."
Meaning (Finn): when somebody looks silly with you, you don't feel silly any more.
No title card (LEARNINGS.md, 27 Dec). No laugh track, no music."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *

DIR = "/tmp/claude-0/sticks/s2e12"
HAT, HAIR = (200, 70, 70), INK
C["finn0"], C["rob0"] = C["finn"], C["rob"]  # the same shirts, without the usual tuft and cap: this episode draws the hair

LINES = [
    ("n1", "N", "I cut my own hair. Then Dad tried to fix it. That made it worse."),
    ("n2", "N", "It was only one bit. It was in my eyes. So I used my craft scissors."),
    ("n3", "N", "Snip. Then the other side was longer. Snip. Then that side was longer."),
    ("n4", "N", "And then there wasn't a lot of hair left."),
    ("n5", "N", "So I wore my winter hat at breakfast. In June."),
    ("l1", "LENA", "Finn, why are you wearing a hat?"),
    ("f1", "FINN", "My head is cold."),
    ("n6", "N", "Mum lifted it up. Nobody said anything for a very long time."),
    ("r1", "ROB", "Don't worry. I can fix this."),
    ("n7", "N", "Dad could not fix this."),
    ("m1", "MIA", "Oh no. It looks like a map."),
    ("n8", "N", "The next morning, I didn't want to go to school."),
    ("n9", "N", "Then Dad came down. He took off his cap. He had cut his own hair too."),
    ("r2", "ROB", "Now there's two of us."),
    ("n10", "N", "We looked terrible. It was the best walk to school ever."),
    ("n11", "N", "When somebody looks silly with you, you don't feel silly any more."),
]
NATURAL = {
    "n1": [("I cut my own hair.", 0.95, 0.25), ("Then Dad tried to fix it.", 0.98, 0.25), ("That made it worse.", 0.92, 0)],
    "n2": [("It was only one bit.", 0.98, 0.2), ("It was in my eyes.", 1.0, 0.2), ("So I used my craft scissors.", 0.97, 0)],
    "n3": [("Snip.", 0.95, 0.3), ("Then the other side was longer.", 1.03, 0.2), ("Snip.", 0.95, 0.3), ("Then that side was longer.", 1.03, 0)],
    "n4": [("And then", 0.9, 0.2), ("there wasn't a lot of hair left.", 0.93, 0)],
    "n5": [("So I wore my winter hat at breakfast.", 0.98, 0.35), ("In June.", 0.9, 0)],
    "n6": [("Mum lifted it up.", 0.95, 0.4), ("Nobody said anything for a very long time.", 0.9, 0)],
    "n8": [("The next morning,", 0.97, 0.15), ("I didn't want to go to school.", 0.93, 0)],
    "n9": [("Then Dad came down.", 1.0, 0.25), ("He took off his cap.", 0.95, 0.5), ("He had cut his own hair too.", 0.92, 0)],
    "n10": [("We looked terrible.", 0.97, 0.35), ("It was the best walk to school ever.", 1.0, 0)],
    "n11": [("When somebody looks silly with you,", 0.92, 0.2), ("you don't feel silly any more.", 0.9, 0)],
}

# ---------- hair, hat, scissors ----------
# tufts per stage: (angle on the head in degrees, 90 = top; length)
LONG = [(150, 40), (132, 44), (114, 46), (96, 46), (78, 46), (60, 44), (42, 40), (30, 36)]
ONE = [(150, 40), (132, 44), (114, 46), (96, 46), (78, 12), (60, 44), (42, 40), (30, 36)]
TWO = [(150, 40), (132, 14), (114, 46), (96, 10), (78, 12), (60, 10), (42, 40), (30, 10)]
FEW = [(150, 34), (118, 8), (92, 12), (58, 8), (34, 30)]
FIXED = [(158, 8), (140, 26), (104, 7), (88, 30), (52, 6), (36, 10)]
DADS = [(162, 26), (140, 7), (118, 30), (96, 6), (70, 9), (46, 28), (24, 20)]

def hair(d, head, tufts, k=1.0):
    hx, hy = head; r = 46 * k
    for a, n in tufts:
        for da in (-6, 0, 6):
            t = math.radians(a + da); u = math.radians(a + da - 10)
            ln(d, (hx + (r - 5) * math.cos(t), hy - (r - 5) * math.sin(t)), (hx + (r + n * k) * math.cos(u), hy - (r + n * k) * math.sin(u)), w=7)

def finn(d, x, y, tufts, mood="neutral", flip=1, scale=0.62, pose=None, hat=False):
    p = person(d, (x, y), "finn0", mood=mood, flip=flip, scale=scale, pose=pose)
    if hat: beanie(d, p["head"])
    else: hair(d, p["head"], tufts)
    return p

def beanie(d, head):
    hx, hy = head
    d.chord([Q(hx - 54, hy - 74), Q(hx + 54, hy + 34)], 180, 360, fill=HAT, outline=INK, width=int(6 * S))
    d.rounded_rectangle([Q(hx - 58, hy - 40), Q(hx + 58, hy - 14)], radius=int(10 * S), fill=C["white"], outline=INK, width=int(5 * S))
    d.ellipse([Q(hx - 20, hy - 104), Q(hx + 20, hy - 64)], fill=C["white"], outline=INK, width=int(5 * S))

def scissors(d, p, t, s=1.0):
    x, y = p; a = 0.18 + 0.22 * abs(math.sin(t * 6))
    for side in (-1, 1):
        ex, ey = x + 74 * s * math.cos(side * a - 0.9), y + 74 * s * math.sin(side * a - 0.9)
        ln(d, (x, y), (ex, ey), w=9, fill=(170, 176, 186))
        gx, gy = x - 26 * s * math.cos(side * a - 0.9), y - 26 * s * math.sin(side * a - 0.9)
        d.ellipse([Q(gx - 14, gy - 14), Q(gx + 14, gy + 14)], outline=C["red"], width=int(7 * S))

def bits(d, x, y, n):
    for i in range(n):
        bx, by = x + (i * 53) % 260 - 130, y + (i * 29) % 50
        d.arc([Q(bx - 18, by - 10), Q(bx + 18, by + 14)], 190, 330, fill=HAIR, width=int(5 * S))

# ---------- places ----------

def room(d, window=True):
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=C["wall"])
    for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=C["wall2"])
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    d.rectangle([Q(0, 1340), Q(W, 1360)], fill=C["frame"], outline=INK, width=int(4 * S))
    if window:
        d.rounded_rectangle([Q(700, 330), Q(980, 620)], radius=int(10 * S), fill=C["sky"], outline=INK, width=int(7 * S))
        d.ellipse([Q(860, 370), Q(940, 450)], fill=(255, 210, 90)); ln(d, (840, 330), (840, 620), w=6)

def bathroom(d):
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=(206, 230, 232))
    for x in range(0, W, 120): ln(d, (x, 0), (x, 1350), w=2, fill=(180, 212, 216))
    for y in range(0, 1350, 120): ln(d, (0, y), (W, y), w=2, fill=(180, 212, 216))
    d.rectangle([Q(0, 1350), Q(W, H)], fill=(190, 196, 204))

def mirror(tufts, count, mood="neutral", cut=True):
    """Finn in the bathroom mirror, big, scissors in hand; hair falls in the sink."""
    def draw(d, t):
        bathroom(d)
        d.rounded_rectangle([Q(250, 560), Q(830, 1240)], radius=int(30 * S), fill=(232, 244, 248), outline=C["wood"], width=int(18 * S))
        cur = tufts(t) if callable(tufts) else tufts
        k = 2.6; hx, hy = 540, 930
        d.rounded_rectangle([Q(420, 1050), Q(660, 1230)], radius=int(40 * S), fill=C["finn"], outline=INK, width=int(7 * S))
        d.ellipse([Q(hx - 46 * k, hy - 46 * k), Q(hx + 46 * k, hy + 46 * k)], fill=SKIN, outline=INK, width=int(9 * S))
        hair(d, (hx, hy), cur, k); face(d, (hx, hy), 44 * k, mood)
        if cur is LONG:  # the one bit that hangs in his eyes
            for dx in (0, 16, 32, 48): ln(d, (hx + 10 + dx, hy - 112 + dx * 0.25), (hx + 30 + dx + 6 * math.sin(t * 3), hy - 8 + dx * 0.4), w=9)
        if cut:
            side = 1 if math.sin(t * 1.9) > -0.2 else -1
            scissors(d, (hx + side * 150, hy - 70 + 12 * math.sin(t * 6)), t, 1.5)
        d.rounded_rectangle([Q(200, 1290), Q(880, 1420)], radius=int(40 * S), fill=C["white"], outline=INK, width=int(7 * S))
        n = count(t) if callable(count) else count
        bits(d, 540, 1310, n)
        if cut:
            fy = 1000 + (t * 420) % 280
            d.arc([Q(690, fy), Q(730, fy + 26)], 190, 330, fill=HAIR, width=int(6 * S))
    return draw

def tbl(d):
    d.rectangle([Q(170, 1220), Q(930, 1440)], fill=(120, 170, 200), outline=INK, width=int(6 * S))  # tablecloth down to the floor
    for x in range(210, 930, 80): ln(d, (x, 1230), (x, 1434), w=10, fill=(150, 194, 220))
    d.rectangle([Q(140, 1190), Q(960, 1226)], fill=C["wood"], outline=INK, width=int(6 * S))

# ---------- scenes ----------

def opening(d, t):
    """The event: Finn's bad hair, Dad behind him with the scissors, making it worse."""
    bathroom(d)
    r = person(d, (650, 1400), "rob", mood="worried", flip=-1, pose={"ls": 98, "le": 30, "rs": 60, "re": 40})
    f = finn(d, 420, 1440, TWO if t < 1.3 else FIXED, mood="surprised" if t > 2.6 else "neutral", scale=0.75)
    scissors(d, (r["l"][0] - 10, r["l"][1] - 6), t, 0.9)
    bits(d, 420, 1500, 4 + int(t * 2))

def breakfast(talk=None, lifted=False):
    def draw(d, t):
        room(d)
        d.rounded_rectangle([Q(130, 380), Q(400, 610)], radius=int(8 * S), fill=C["white"], outline=INK, width=int(6 * S))
        d.rectangle([Q(130, 380), Q(400, 440)], fill=C["red"], outline=INK, width=int(6 * S)); d.text(Q(265, 526), "JUNE", font=font("ExtraBold", 72), fill=INK, anchor="mm")
        r = person(d, (270, 1330), "rob", mood="surprised" if lifted else "neutral", pose={"ls": 60, "le": 40})
        m = person(d, (820, 1330), "lena", mood="surprised" if lifted else ("worried" if talk else "neutral"), flip=-1, pose={"ls": 105 if lifted else 40, "le": 35 if lifted else 30})
        f = finn(d, 540, 1255, FEW, mood="worried" if lifted else "neutral", scale=0.72, hat=not lifted, pose={"ls": 45, "le": 50})
        if lifted: beanie(d, (m["l"][0] - 6, m["l"][1] - 10))
        elif talk != "lena":
            hx, hy = f["head"]; a = (t * 0.8) % 1
            d.ellipse([Q(hx + 58, hy - 6 + 40 * a), Q(hx + 70, hy + 12 + 40 * a)], fill=(120, 190, 240), outline=INK, width=int(2 * S))  # sweating
        tbl(d)
        for x in (330, 560, 780): d.ellipse([Q(x - 60, 1166), Q(x + 60, 1194)], fill=C["white"], outline=INK, width=int(5 * S))
    return draw

def dad_fix(d, t):
    bathroom(d)
    r = person(d, (620, 1400), "rob", mood="happy", flip=-1, pose={"ls": 125, "le": 30, "rs": -40, "re": -60})
    scissors(d, (r["l"][0], r["l"][1] - 8), t, 1.1)
    finn(d, 380, 1440, FEW, mood="worried", scale=0.72)

def map_scene(d, t):
    bathroom(d)
    person(d, (770, 1400), "mia", mood="surprised", scale=0.95, flip=-1, pose={"ls": 85, "le": 10})
    r = person(d, (230, 1400), "rob", mood="worried", pose={"ls": 150, "le": 120})
    finn(d, 500, 1440, FIXED, mood="annoyed", scale=0.75)
    bits(d, 500, 1510, 12)

def blanket(d, t):
    """The next morning: Finn in bed under the blanket, only his eyes and the hat."""
    room(d)
    d.rounded_rectangle([Q(110, 1010), Q(180, 1480)], radius=int(16 * S), fill=C["wood"], outline=INK, width=int(6 * S))
    d.rounded_rectangle([Q(150, 1240), Q(960, 1460)], radius=int(30 * S), fill=C["white"], outline=INK, width=int(6 * S))
    d.rounded_rectangle([Q(200, 1160), Q(420, 1260)], radius=int(40 * S), fill=C["white"], outline=INK, width=int(6 * S))
    hx, hy = 330, 1170
    d.ellipse([Q(hx - 46, hy - 46), Q(hx + 46, hy + 46)], fill=SKIN, outline=INK, width=int(7 * S))
    face(d, (hx, hy), 44, "worried"); beanie(d, (hx, hy))
    d.rounded_rectangle([Q(270, 1190 + 4 * math.sin(t * 2)), Q(960, 1450)], radius=int(40 * S), fill=C["finn"], outline=INK, width=int(6 * S))

def cap(d, x, y, flip=1):
    d.chord([Q(x - 46, y - 40), Q(x + 46, y + 40)], 180, 360, fill=C["rob"], outline=INK, width=int(6 * S))
    d.rounded_rectangle([Q(x + (10 if flip > 0 else -64), y - 8), Q(x + (64 if flip > 0 else -10), y + 4)], radius=int(5 * S), fill=C["rob"], outline=INK, width=int(5 * S))

def reveal(talk=False):
    """Dad comes down with his cap on, then lifts it: his own hair is just as bad."""
    def draw(d, t):
        hallway(d)
        off = talk or t > 2.0
        x = 640 if talk else 860 - 220 * ease(t / 1.2)
        pose = {"ls": 150, "le": -20, "rs": -20} if off else {**walk(t, 8, 18), "ls": 20 + 120 * ease((t - 1.3) / 0.7)}
        r = person(d, (x, 1400), "rob0" if off else "rob", mood="happy", flip=-1, pose=pose)
        if off:
            hair(d, r["head"], DADS); cap(d, r["l"][0], r["l"][1] - 6, -1)
        finn(d, 320, 1440, FIXED, mood="happy" if talk else ("surprised" if off else "worried"), scale=0.72, pose={"ls": 30})
    return draw

def street(d, off):
    d.rectangle([Q(0, 0), Q(W, 1300)], fill=C["sky"])
    for i in range(-1, 5):
        x = i * 380 - off % 380; col = [(236, 196, 160), (200, 214, 230), (240, 220, 150), (214, 190, 220)][(i + int(off // 380)) % 4]
        d.rectangle([Q(x + 20, 680), Q(x + 340, 1300)], fill=col, outline=INK, width=int(6 * S))
        d.polygon([Q(x, 690), Q(x + 180, 520), Q(x + 360, 690)], fill=C["red"], outline=INK)
        d.rounded_rectangle([Q(x + 60, 780), Q(x + 160, 890)], radius=int(6 * S), fill=(220, 236, 246), outline=INK, width=int(5 * S))
        d.rounded_rectangle([Q(x + 210, 1030), Q(x + 300, 1300)], radius=int(6 * S), fill=C["door"], outline=INK, width=int(5 * S))
    d.rectangle([Q(0, 1300), Q(W, 1620)], fill=(226, 220, 210)); d.rectangle([Q(0, 1620), Q(W, H)], fill=(150, 150, 156))

def walking(d, t):
    """Side by side to school, two terrible haircuts, heads high; Biscuit behind them."""
    street(d, 170 * t)
    r = person(d, (620, 1470), "rob0", mood="happy", pose={**walk(t, 6, 20), "rs": -40, "re": -10}); hair(d, r["head"], DADS)
    f = finn(d, 380, 1500, FIXED, mood="happy", scale=0.72, pose={**walk(t, 6, 20), "ls": 62, "le": 30})
    ln(d, f["l"], r["r"], w=9)
    dog(d, 170, 1590 - 8 * abs(math.sin(t * 6)), flip=1)

SHOTS = [
    (["n1"], 0.4, opening, lambda t: (500, 1250, 1.3)),
    (["n2"], 0.3, mirror(LONG, 0, cut=False), lambda t: (540, 1020, 1.1 + 0.02 * t)),
    (["n3"], 0.3, mirror(lambda t: ONE if t < 2.6 else TWO, lambda t: 2 + int(t * 2)), lambda t: (540, 1020, 1.15)),
    (["n4"], 0.7, mirror(FEW, 16, mood="surprised", cut=False), lambda t: (540, 1020, 1.25)),
    (["n5"], 0.4, breakfast(), lambda t: (520, 1050, 1.1)),
    (["l1"], 0.2, breakfast("lena"), lambda t: (640, 1130, 1.35)),
    (["f1"], 0.5, breakfast("finn"), lambda t: (540, 1130, 1.6)),
    (["n6"], 0.9, breakfast(lifted=True), lambda t: (540, 1130, 1.2 + 0.03 * t)),
    (["r1"], 0.3, dad_fix, lambda t: (500, 1230, 1.3)),
    (["n7"], 0.6, mirror(FIXED, 22, mood="annoyed", cut=False), lambda t: (540, 1020, 1.25)),
    (["m1"], 0.6, map_scene, lambda t: (560, 1250, 1.25)),
    (["n8"], 0.5, blanket, lambda t: (460, 1220, 1.35)),
    (["n9"], 0.6, reveal(), lambda t: (540, 1200, 1.2)),
    (["r2"], 0.7, reveal(talk=True), lambda t: (500, 1200, 1.35)),
    (["n10"], 0.4, walking, lambda t: (500, 1300, 1.2)),
    (["n11"], 1.6, walking, lambda t: (500, 1320, 1.3)),
]

def cues(st):
    return [(sfx("doors"), st[12], 0.2), (sfx("birds"), st[14], 0.22)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s2e12.mp4", natural=NATURAL)
