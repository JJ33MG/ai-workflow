"""The Sticks S2E3 'Dad let go of my bike. He didn't tell me.' (made 14 Dec; picked by Jarne 14 Dec, LEARNINGS.md The Sticks).
Special moment: the day the stabilisers come off. Dad holds the back of the seat. Finn: "Don't let go, OK? Promise?"
Dad: "I promise. I'm right here." Finn pedals past the post box, past the cat on the wall, past the big hedge, shouting
"Dad, I'm doing it! Are you still holding?" Nobody answers. At the end of the street he looks back: Dad is all the way
back at their gate, holding nothing. "Dad! You let go!" "Ages ago, buddy. At the post box." The moment Finn knows, he
falls into the hedge (not hurt). Dad comes running in his sunglasses, though it isn't even sunny. Mia: "Dad, are you
crying?" Dad: "No. It's the sun." Last shot: Finn rides the street again, Biscuit running next to him.
Meaning (Finn): you can do things before you know you can. Somebody just has to let go.
Season 2 rules (14 Dec): the moment belongs to the child; first spoken line is the event itself. Opening A/B test: this
episode starts on the scene at 0 s (no title card).
No laugh track, no music (Jarne, 1 Dec)."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *

DIR = "/tmp/claude-0/sticks/s2e3"
ROAD, KERB, PAVE = (150, 150, 156), (210, 206, 198), (226, 220, 210)
HEDGE, HEDGE2, CLOUD = (92, 150, 80), (76, 128, 66), (240, 244, 248)
HOUSES = [(236, 196, 160), (200, 214, 230), (240, 220, 150), (214, 190, 220), (200, 226, 190)]
BIKE = (60, 130, 210)

LINES = [
    ("n1", "N", "Dad let go of my bike. He didn't tell me. And I rode the whole street alone."),
    ("n2", "N", "It was the day my stabilisers came off. Dad held the back of my seat."),
    ("f1", "FINN", "Don't let go, OK? Promise?"),
    ("r1", "ROB", "I promise. I'm right here."),
    ("n3", "N", "I pedalled and pedalled. Past the post box. Past the cat on the wall. Past the big hedge."),
    ("f2", "FINN", "Dad, I'm doing it! Are you still holding?"),
    ("n4", "N", "Nobody said anything. At the end of the street, I looked back."),
    ("n5", "N", "Dad was all the way back at our gate. He wasn't holding anything."),
    ("f3", "FINN", "Dad! You let go!"),
    ("r2", "ROB", "Ages ago, buddy. At the post box."),
    ("n6", "N", "And as soon as I knew, I fell in the hedge."),
    ("n7", "N", "Dad came running. He was wearing his sunglasses. It wasn't even sunny."),
    ("m1", "MIA", "Dad, are you crying?"),
    ("r3", "ROB", "No. It's the sun."),
    ("n8", "N", "You can do things before you know you can. Somebody just has to let go."),
]
NATURAL = {
    "n1": [("Dad let go of my bike.", 0.95, 0.25), ("He didn't tell me.", 0.95, 0.3), ("And I rode the whole street alone.", 1.0, 0)],
    "n2": [("It was the day my stabilisers came off.", 1.0, 0.25), ("Dad held the back of my seat.", 1.0, 0)],
    "f1": [("Don't let go, OK?", 1.0, 0.3), ("Promise?", 0.88, 0)],
    "n3": [("I pedalled and pedalled.", 1.1, 0.15), ("Past the post box.", 1.1, 0.1), ("Past the cat on the wall.", 1.1, 0.1), ("Past the big hedge.", 1.1, 0)],
    "f2": [("Dad, I'm doing it!", 1.1, 0.2), ("Are you still holding?", 1.0, 0)],
    "n4": [("Nobody said anything.", 0.9, 0.35), ("At the end of the street, I looked back.", 0.95, 0)],
    "n5": [("Dad was all the way back at our gate.", 0.95, 0.3), ("He wasn't holding anything.", 0.9, 0)],
    "f3": [("Dad!", 1.0, 0.15), ("You let go!", 0.95, 0)],
    "n6": [("And as soon as I knew,", 0.95, 0.2), ("I fell in the hedge.", 1.05, 0)],
    "n7": [("Dad came running.", 1.05, 0.2), ("He was wearing his sunglasses.", 1.0, 0.3), ("It wasn't even sunny.", 0.95, 0)],
    "n8": [("You can do things before you know you can.", 0.9, 0.4), ("Somebody just has to let go.", 0.88, 0)],
}

# ---------- the street ----------

def street(d, off=0.0, cat=True):
    """Our street, scrolling left by `off` px as Finn rides: houses, a wall with a cat, the post box, the big hedge."""
    d.rectangle([Q(0, 0), Q(W, 1300)], fill=C["sky"])
    for cx, cy in ((220, 260), (760, 200)):
        x = (cx - off * 0.2) % (W + 300) - 150
        for dx, r in ((-50, 50), (0, 70), (60, 48)): d.ellipse([Q(x + dx - r, cy - r), Q(x + dx + r, cy + r)], fill=CLOUD)
    for i in range(-1, 6):
        wx = i * 380 - off % 380
        col = HOUSES[(i + int(off // 380)) % 5]
        d.rectangle([Q(wx + 20, 650), Q(wx + 340, 1180)], fill=col, outline=INK, width=int(6 * S))
        d.polygon([Q(wx, 660), Q(wx + 180, 500), Q(wx + 360, 660)], fill=C["red"], outline=INK)
        d.rounded_rectangle([Q(wx + 60, 730), Q(wx + 160, 830)], radius=int(6 * S), fill=(220, 236, 246), outline=INK, width=int(5 * S))
        d.rounded_rectangle([Q(wx + 210, 960), Q(wx + 300, 1180)], radius=int(6 * S), fill=C["door"], outline=INK, width=int(5 * S))
    d.rectangle([Q(0, 1180), Q(W, 1300)], fill=(196, 150, 108), outline=INK, width=int(4 * S))  # low front walls
    for x in range(int(-off % 90) - 90, W, 90): ln(d, (x, 1180), (x, 1300), w=3, fill=(160, 120, 86))
    d.rectangle([Q(0, 1300), Q(W, 1440)], fill=PAVE)
    d.rectangle([Q(0, 1440), Q(W, 1460)], fill=KERB, outline=INK, width=int(3 * S))
    d.rectangle([Q(0, 1460), Q(W, H)], fill=ROAD)
    for x in range(int(-off % 260) - 260, W, 260): d.rectangle([Q(x, 1690), Q(x + 140, 1710)], fill=(240, 240, 240))
    # the post box (world x 900), the cat on the wall (1700), the big hedge (2500)
    px = 900 - off
    if -100 < px < W + 100:
        d.rounded_rectangle([Q(px - 40, 1110), Q(px + 40, 1320)], radius=int(30 * S), fill=C["red"], outline=INK, width=int(6 * S))
        d.rectangle([Q(px - 26, 1160), Q(px + 26, 1172)], fill=INK)
    cx = 1700 - off
    if cat and -100 < cx < W + 100:
        d.ellipse([Q(cx - 40, 1120), Q(cx + 40, 1185)], fill=(70, 70, 80), outline=INK, width=int(4 * S))
        d.ellipse([Q(cx + 20, 1080), Q(cx + 66, 1126)], fill=(70, 70, 80), outline=INK, width=int(4 * S))
        for ex in (30, 56): d.polygon([Q(cx + ex - 10, 1090), Q(cx + ex + 6, 1090), Q(cx + ex - 2, 1066)], fill=(70, 70, 80), outline=INK)
        ln(d, (cx - 40, 1170), (cx - 70, 1220), w=6, fill=(70, 70, 80))
        for ex in (36, 52): d.ellipse([Q(cx + ex - 3, 1097), Q(cx + ex + 3, 1103)], fill=(250, 220, 90))
    hx = 2500 - off
    if -400 < hx < W + 400: hedge(d, hx)

def hedge(d, x, y0=1060, w=320):
    d.rounded_rectangle([Q(x - w / 2, y0), Q(x + w / 2, 1320)], radius=int(60 * S), fill=HEDGE, outline=INK, width=int(6 * S))
    for k in range(7): d.arc([Q(x - w / 2 + 20 + k * 40, y0 + 30 + (k % 2) * 40), Q(x - w / 2 + 70 + k * 40, y0 + 80 + (k % 2) * 40)], 200, 340, fill=HEDGE2, width=int(5 * S))

def gate(d, x):
    d.rectangle([Q(x - 70, 1200), Q(x + 70, 1310)], fill=C["white"], outline=INK, width=int(5 * S))
    for k in range(1, 5): ln(d, (x - 70 + 28 * k, 1200), (x - 70 + 28 * k, 1310), w=4)

def bike(d, x, y, t, s=1.0, spin=True, lying=False):
    """Finn's blue bike, wheels touching y; returns the seat and handlebar points."""
    r = 46 * s; rx, fx = x - 72 * s, x + 72 * s
    seat, bar, bb = (x - 22 * s, y - r - 72 * s), (x + 50 * s, y - r - 92 * s), (x, y - r + 4 * s)
    if lying:
        for wx in (rx, fx): d.ellipse([Q(wx - r, y - r * 0.4), Q(wx + r, y + r * 0.4)], outline=INK, width=int(6 * S))
        ln(d, (rx, y), (fx, y - 10), w=9, fill=BIKE)
        return seat, bar
    for wx in (rx, fx):
        d.ellipse([Q(wx - r, y - 2 * r), Q(wx + r, y)], fill=None, outline=INK, width=int(7 * S))
        for k in range(3):
            a = (t * 9 if spin else 0) + k * math.pi / 3
            ln(d, (wx - r * 0.85 * math.cos(a), y - r - r * 0.85 * math.sin(a)), (wx + r * 0.85 * math.cos(a), y - r + r * 0.85 * math.sin(a)), w=2.5)
    for a, b in ((( rx, y - r), bb), (bb, seat), (seat, (rx, y - r)), (bb, (bar[0] - 10 * s, bar[1] + 30 * s)), (seat, (bar[0] - 10 * s, bar[1] + 30 * s)), ((bar[0] - 10 * s, bar[1] + 30 * s), (fx, y - r))):
        ln(d, a, b, w=9 * s, fill=BIKE)
    ln(d, (bar[0] - 10 * s, bar[1] + 30 * s), bar, w=7 * s); ln(d, (bar[0] - 18 * s, bar[1]), (bar[0] + 14 * s, bar[1]), w=9 * s)
    d.rounded_rectangle([Q(seat[0] - 26 * s, seat[1] - 8 * s), Q(seat[0] + 22 * s, seat[1] + 8 * s)], radius=int(6 * S), fill=INK)
    return seat, bar

def rider(d, x, y, t, mood="happy", look_back=False, s=1.0):
    """Finn on the bike, pedalling."""
    seat, bar = bike(d, x, y, t, s=s)
    ph = t * 9
    f = person(d, (seat[0], seat[1] - 6), "finn", mood=mood, scale=0.62 * s, flip=-1 if look_back else 1,
               pose={"lh": (-45 + 22 * math.sin(ph)) * (-1 if look_back else 1), "lk": (60 + 10 * math.cos(ph)) * (-1 if look_back else 1),
                     "rh": (-45 - 22 * math.sin(ph)) * (-1 if look_back else 1), "rk": (60 - 10 * math.cos(ph)) * (-1 if look_back else 1),
                     "ls": (75 if not look_back else -75), "le": (25 if not look_back else -25), "rs": (65 if not look_back else -65), "re": 20 if not look_back else -20})
    hx, hy = f["head"]
    d.chord([Q(hx - 50 * s, hy - 54 * s), Q(hx + 50 * s, hy + 20 * s)], 180, 360, fill=C["red"], outline=INK, width=int(4 * S))  # helmet
    return f

def sunglasses(d, head, flip=1):
    hx, hy = head; ex = hx + 6 * flip
    for dx in (-15, 15): d.rounded_rectangle([Q(ex + dx - 15, hy - 22), Q(ex + dx + 15, hy + 2)], radius=int(6 * S), fill=INK)
    ln(d, (ex - 2, hy - 12), (ex + 2, hy - 12), w=4)

# ---------- scenes ----------

def opening(d, t):
    """The event: Finn riding alone, the street rolling by, and far behind him an empty pair of hands."""
    off = 60 * t
    street(d, off, cat=False)
    rider(d, 600, 1520, t)
    r = person(d, (220 - 25 * t, 1330), "rob", mood="happy", flip=1, pose={"ls": 60, "le": 30, "rs": -60, "re": -30})

def holding(talk=None):
    def draw(d, t):
        street(d, 0, cat=False)
        gate(d, 200)
        stab = talk is None and t < 1.0
        x = 560
        seat, bar = bike(d, x, 1520, t, spin=False)
        if stab:
            for sx in (x - 110, x - 40):
                ln(d, (x - 72, 1474), (sx, 1500), w=6, fill=(170, 170, 180))
                d.ellipse([Q(sx - 16, 1488), Q(sx + 16, 1520)], fill=INK)
        f = person(d, (seat[0], seat[1] - 6), "finn", mood="worried" if talk != "rob" else "happy", scale=0.62,
                   pose={"lh": -30, "lk": 70, "rh": -50, "rk": 70, "ls": 75, "le": 25, "rs": 65, "re": 20})
        hx, hy = f["head"]; d.chord([Q(hx - 50, hy - 54), Q(hx + 50, hy + 20)], 180, 360, fill=C["red"], outline=INK, width=int(4 * S))
        r = person(d, (seat[0] - 120, 1440), "rob", mood="happy", flip=1, pose={"ls": 70, "le": 50, "lh": 0, "rh": -10})
        dog(d, 880, 1640, flip=-1)
    return draw

def riding(talk=False, off0=150.0, speed=390.0):
    """Riding: the street rolls by; during "Past the post box. Past the cat on the wall. Past the big hedge." all three pass."""
    def draw(d, t):
        off = off0 + speed * t
        street(d, off)
        f = rider(d, 540, 1520, t, mood="happy")
        if talk:
            hx, hy = f["head"]
            for k in range(3): ln(d, (hx + 70, hy - 30 + k * 30), (hx + 100, hy - 40 + k * 36), w=5)
    return draw

def look_back(d, t):
    """End of the street: Finn stops and looks back."""
    street(d, 2900, cat=False)
    rider(d, 620, 1520, 0, mood="neutral" if t < 1.2 else "surprised", look_back=t > 0.8)

def far_dad(talk=None):
    """The long view back down the street: Dad, tiny, at our gate, hands empty."""
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, 1300)], fill=C["sky"])
        d.polygon([Q(0, 1300), Q(W, 1300), Q(W, H), Q(0, H)], fill=ROAD)
        d.polygon([Q(0, 1060), Q(W, 1060), Q(W, 1300), Q(0, 1300)], fill=PAVE)
        for i in range(8):  # houses getting smaller into the distance
            s = 1 - i * 0.1; x = 1080 - 150 * i - 60
            d.rectangle([Q(x - 70 * s, 1060 - 260 * s), Q(x + 70 * s, 1060)], fill=HOUSES[i % 5], outline=INK, width=int(4 * S))
            d.polygon([Q(x - 80 * s, 1060 - 255 * s), Q(x, 1060 - 340 * s), Q(x + 80 * s, 1060 - 255 * s)], fill=C["red"], outline=INK)
        gate(d, 160)
        r = person(d, (180, 1180), "rob", mood="happy", flip=1, scale=0.55, pose={"ls": 20 if talk != "rob" else 150, "le": 10, "rs": -20, "re": -10})
        if talk == "finn":
            bike(d, 900, 1700, 0, s=0.8, spin=False)
            f = person(d, (800, 1560), "finn", mood="surprised", scale=0.75, flip=-1, pose={"ls": 140, "le": 20})
        for k in range(2):  # empty hands
            hx, hy = (r["l"], r["r"])[k]
            d.text(Q(hx + (30 if k == 0 else -30), hy - 30), "?", font=font("ExtraBold", 40), fill=INK, anchor="mm") if talk is None and t > 1.2 else None
    return draw

def fall(d, t):
    street(d, 2500 - 540, cat=False)
    if t < 0.7:
        rider(d, 500 + 80 * t, 1520, t, mood="surprised")
    else:
        bike(d, 520, 1500, t, lying=True)
        for side in (-1, 1):  # Finn's legs sticking out of the hedge
            ln(d, (540 + side * 18, 1100), (540 + side * 44, 990 - 12 * math.sin(t * 8 + side)), w=9)
            shoe(d, 540 + side * 44, 990 - 12 * math.sin(t * 8 + side), col=(60, 60, 200))
        for k in range(5):
            a = k * 1.25
            d.ellipse([Q(540 + 120 * math.cos(a + t) - 10, 1100 + 80 * math.sin(a + t) - 6), Q(540 + 120 * math.cos(a + t) + 10, 1100 + 80 * math.sin(a + t) + 6)], fill=HEDGE2)

def dad_runs(talk=None):
    def draw(d, t):
        street(d, 2500 - 540, cat=False)
        bike(d, 520, 1500, t, lying=True)
        k = ease(t / 1.6) if talk is None else 1.0
        r = person(d, (100 + 600 * k, 1440), "rob", mood="worried" if talk is None else ("happy" if talk == "rob" else "neutral"), flip=-1 if talk else 1,
                   pose={**(walk(t, 12, 30) if k < 1 else {}), "ls": 40, "le": 30})
        sunglasses(d, r["head"], flip=-1 if talk else 1)
        if talk:
            hx, hy = r["head"]
            for side in (-1,): d.ellipse([Q(hx - 6 + side * 6 - 6, hy + 8), Q(hx - 6 + side * 6 + 6, hy + 24)], fill=(120, 190, 240), outline=INK, width=int(2 * S))  # a tear under the glasses
            f = person(d, (380, 1440), "finn", mood="happy", scale=0.62, flip=1)
            fx, fy = f["head"]; d.chord([Q(fx - 50, fy - 54), Q(fx + 50, fy + 20)], 180, 360, fill=C["red"], outline=INK, width=int(4 * S))
            for j in range(3): d.ellipse([Q(fx - 30 + j * 25, fy - 70), Q(fx - 18 + j * 25, fy - 60)], fill=HEDGE2)  # leaves in his helmet
            person(d, (180, 1440), "mia", mood="happy" if talk == "mia" else "neutral", scale=0.9, flip=1)
    return draw

def again(d, t):
    """Last shot: Finn rides the street again on his own, Biscuit running next to him; Dad waving at the gate."""
    off = 200 * t
    street(d, off)
    rider(d, 560, 1520, t, mood="happy")
    dog(d, 860 + 20 * math.sin(t * 6), 1680, flip=1)

SHOTS = [
    (["n1"], 0.3, opening, lambda t: (540, 1250, 1.15)),
    (["n2"], 0.4, holding(), lambda t: (480, 1250, 1.25)),
    (["f1"], 0.3, holding("finn"), lambda t: (480, 1200, 1.4)),
    (["r1"], 0.4, holding("rob"), lambda t: (420, 1200, 1.4)),
    (["n3"], 0.2, riding(), lambda t: (540, 1250, 1.15)),
    (["f2"], 0.3, riding(talk=True, off0=2800, speed=220), lambda t: (560, 1250, 1.3)),
    (["n4"], 0.4, look_back, lambda t: (600, 1250, 1.25)),
    (["n5"], 0.6, far_dad(), lambda t: (300, 1100, 1.6 + 0.08 * t)),
    (["f3"], 0.3, far_dad("finn"), None),
    (["r2"], 0.4, far_dad("rob"), lambda t: (300, 1100, 1.7)),
    (["n6"], 0.6, fall, lambda t: (540, 1250, 1.25)),
    (["n7"], 0.3, dad_runs(), lambda t: (520, 1250, 1.15)),
    (["m1"], 0.3, dad_runs("mia"), lambda t: (440, 1250, 1.3)),
    (["r3"], 0.6, dad_runs("rob"), lambda t: (620, 1150, 1.6)),
    (["n8"], 1.6, again, lambda t: (560, 1250, 1.12)),
]

def cues(st):
    # No laugh track, no music: birds over the street, Dad's running feet, birds again at the end.
    return [(sfx("birds"), st[0], 0.22), (sfx("run"), st[11] + 0.1, 0.35), (sfx("birds"), st[14], 0.25)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s2e3.mp4", natural=NATURAL)
