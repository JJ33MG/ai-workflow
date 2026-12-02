"""The Sticks S1E5 'Mum Can't Sleep' (series bible, 30 Nov; made 2 Dec).
Special moment: one night at three o'clock, Mum is awake with everything a mum carries in her head. Finn knows, because
he was awake too (his cough).
She checks on everyone: Mia asleep under her phone, Finn pretending to sleep. In the kitchen the light is already on:
Dad, also awake, also with tea. "You too?" "Me too." They say nothing else and drink their tea until it is cold.
Payoff: in the morning nobody talks about it, but Dad has made the lunch boxes. All correct this time (episode 3).
Meaning: grown-ups worry about everybody at night. The lucky ones don't do it alone.
No laugh track (Jarne, 1 Dec)."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *

DIR = "/tmp/claude-0/sticks/e5"
DARK, FLOOR_DARK, MOON = (44, 46, 76), (86, 72, 64), (250, 240, 200)

LINES = [
    ("n1", "N", "Grown-ups think kids sleep through everything. We don't."),
    ("n2", "N", "One night at three o'clock, Mum was awake. I know, because I was awake too. I had a cough."),
    ("n3", "N", "Mum lay in bed and thought about everything. Tomorrow's lunch boxes. Why Mia doesn't talk anymore. My cough."),
    ("n4", "N", "So she got up, and checked on everybody."),
    ("n5", "N", "Mia was asleep with her phone on her face. Mum put the phone away, and the blanket on."),
    ("n6", "N", "Then she came to my room. I pretended to sleep. She put her hand on my head, like she was checking I was still there."),
    ("n7", "N", "Then she went down to make tea. But the kitchen light was already on."),
    ("n8", "N", "Dad was there. Also awake. Also with tea."),
    ("l1", "LENA", "You too?"),
    ("r1", "ROB", "Me too."),
    ("n9", "N", "They didn't say anything else. They just drank tea, until the tea was cold."),
    ("n10", "N", "In the morning, nobody talked about it. But Dad had made the lunch boxes. All correct this time."),
    ("n11", "N", "I think that's what grown-ups do at night. They worry about everybody. And the lucky ones don't do it alone."),
]

def night_room(d, clock=None):
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=DARK)
    d.rectangle([Q(0, 1350), Q(W, H)], fill=FLOOR_DARK)
    d.rounded_rectangle([Q(700, 300), Q(960, 600)], radius=int(10 * S), fill=(30, 34, 60), outline=INK, width=int(7 * S))
    ln(d, (830, 300), (830, 600), w=6); ln(d, (700, 450), (960, 450), w=6)
    d.ellipse([Q(860, 330), Q(920, 390)], fill=MOON)
    if clock:
        d.rounded_rectangle([Q(120, 200), Q(320, 300)], radius=int(14 * S), fill=(230, 230, 220), outline=INK, width=int(5 * S))
        d.text(Q(220, 250), clock, font=font("ExtraBold", 54), fill=INK, anchor="mm")

def bed(d, x, y, w=560, col=(240, 236, 226)):
    d.rounded_rectangle([Q(x, y), Q(x + w, y + 180)], radius=int(20 * S), fill=col, outline=INK, width=int(7 * S))
    d.rounded_rectangle([Q(x, y - 40), Q(x + 100, y + 180)], radius=int(16 * S), fill=C["wood"], outline=INK, width=int(6 * S))

def head(d, who, x, y, mood="tired", r=34, closed=False):
    d.ellipse([Q(x - r, y - r), Q(x + r, y + r)], fill=SKIN, outline=INK, width=int(6 * S))
    if who == "lena":
        d.ellipse([Q(x - 14, y - r - 26), Q(x + 14, y - r + 4)], fill=INK)
    elif who == "mia":
        d.chord([Q(x - r - 4, y - r - 6), Q(x + r + 4, y + r * 0.2)], 180, 360, fill=INK)
    elif who == "finn":
        for kk in (-12, 0, 12): ln(d, (x + kk, y - r + 2), (x + kk * 1.4 + 5, y - r - 18), w=5)
    if closed:
        for dx in (-12, 12): ln(d, (x + dx - 7, y - 6), (x + dx + 7, y - 6), w=4)
    else:
        face(d, (x, y), r, mood)

def lena_awake(d, t):
    """Mum in bed, eyes open; Dad's side of the bed is empty. Her worries float above her."""
    night_room(d, "3:00")
    bed(d, 160, 1120)
    d.rounded_rectangle([Q(230, 1080), Q(380, 1150)], radius=int(26 * S), fill=C["white"], outline=INK, width=int(5 * S))
    d.rounded_rectangle([Q(420, 1080), Q(570, 1150)], radius=int(26 * S), fill=C["white"], outline=INK, width=int(5 * S))  # Dad's pillow: empty
    head(d, "lena", 300, 1070, "worried")
    d.rounded_rectangle([Q(250, 1130), Q(700, 1210)], radius=int(20 * S), fill=C["lena"], outline=INK, width=int(5 * S))

def worries(d, t):
    lena_awake(d, t)
    items = [("lunch", 250, 760), ("mia", 520, 640), ("cough", 800, 780)]
    for i, (k, x, y) in enumerate(items):
        if t < 0.9 * i: continue
        d.ellipse([Q(x - 120, y - 90), Q(x + 120, y + 90)], fill=(240, 240, 250), outline=INK, width=int(5 * S))
        for j in range(3): d.ellipse([Q(330 - j * 10 + (x - 330) * j / 3 - 10, 980 - (980 - y) * j / 3 - 10), Q(330 - j * 10 + (x - 330) * j / 3 + 10, 980 - (980 - y) * j / 3 + 10)], fill=(240, 240, 250), outline=INK, width=int(3 * S))
        if k == "lunch":
            for n, col in enumerate(("rob", "mia", "finn")):
                d.rounded_rectangle([Q(x - 70, y - 50 + n * 34), Q(x + 70, y - 22 + n * 34)], radius=int(6 * S), fill=C[col], outline=INK, width=int(3 * S))
        if k == "mia":
            head(d, "mia", x - 30, y, "neutral", r=40)
            d.rounded_rectangle([Q(x + 20, y - 40), Q(x + 70, y + 40)], radius=int(8 * S), fill=INK)
            d.text(Q(x + 95, y - 40), "...", font=font("ExtraBold", 40), fill=INK, anchor="mm")
        if k == "cough":
            head(d, "finn", x - 20, y + 10, "worried", r=38)
            d.text(Q(x + 60, y - 30), "kh!", font=font("ExtraBold", 40), fill=C["red"], anchor="mm")

def hall_walk(d, t):
    night_room(d)
    for x in (120, 470):  # two bedroom doors, slightly open
        d.rectangle([Q(x, 760), Q(x + 220, 1350)], fill=(70, 60, 60), outline=INK, width=int(6 * S))
        d.polygon([Q(x + 220, 760), Q(x + 250, 790), Q(x + 250, 1320), Q(x + 220, 1350)], fill=(250, 220, 140))
    k = ease(t / 2.5)
    person(d, (900 - 420 * k, 1340), "lena", mood="tired", flip=-1, pose=walk(t, speed=4.0, amp=14) if k < 1 else None)

def mia_room(d, t):
    night_room(d)
    bed(d, 160, 1120)
    head(d, "mia", 290, 1080, closed=True)
    d.rounded_rectangle([Q(250, 1130), Q(700, 1210)], radius=int(20 * S), fill=C["mia"] if t > 1.6 else (200, 200, 210), outline=INK, width=int(5 * S))
    if t < 1.6:  # the phone glowing on her face
        d.rounded_rectangle([Q(260, 1030), Q(330, 1090)], radius=int(8 * S), fill=(170, 200, 255), outline=INK, width=int(4 * S))
    l = person(d, (820, 1330), "lena", mood="happy" if t > 1.6 else "neutral", flip=-1, pose={"ls": 110, "le": 30} if t > 0.8 else None)
    if t > 1.6:
        d.rounded_rectangle([Q(l["l"][0] - 14, l["l"][1] - 30), Q(l["l"][0] + 14, l["l"][1] + 10)], radius=int(5 * S), fill=INK)

def finn_room(d, t):
    night_room(d)
    bed(d, 160, 1120)
    head(d, "finn", 290, 1080, closed=True)
    d.rounded_rectangle([Q(250, 1130), Q(700, 1210)], radius=int(20 * S), fill=C["finn"], outline=INK, width=int(5 * S))
    d.ellipse([Q(350, 1050), Q(410, 1110)], fill=(176, 130, 86), outline=INK, width=int(4 * S))  # Teddy (episode 4)
    k = ease(t / 1.4)
    person(d, (520, 1330), "lena", mood="happy", flip=-1, pose={"ls": 40 + 80 * k, "le": 40 * k})
    if t > 2.2 and int(t * 3) % 3 == 0:  # one eye opens a crack
        ln(d, (300, 1074), (312, 1074), w=6)

def finn_awake(d, t):
    """Finn awake in his bed at three, eyes open, with his cough."""
    night_room(d, "3:00")
    bed(d, 160, 1120)
    head(d, "finn", 290, 1080, "worried")
    d.rounded_rectangle([Q(250, 1130), Q(700, 1210)], radius=int(20 * S), fill=C["finn"], outline=INK, width=int(5 * S))
    d.ellipse([Q(350, 1050), Q(410, 1110)], fill=(176, 130, 86), outline=INK, width=int(4 * S))
    if int(t * 1.5) % 2 == 0: d.text(Q(400, 980), "kh!", font=font("ExtraBold", 44), fill=C["red"], anchor="mm")

def kitchen_night(talk=None, cold=False):
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, 1350)], fill=(60, 64, 80))
        d.rectangle([Q(0, 1350), Q(W, H)], fill=FLOOR_DARK)
        d.polygon([Q(440, 300), Q(640, 300), Q(760, 1350), Q(320, 1350)], fill=(110, 104, 90))  # the cone of the one lamp
        d.ellipse([Q(500, 260), Q(580, 320)], fill=(250, 220, 140), outline=INK, width=int(4 * S))
        ln(d, (540, 0), (540, 270), w=4)
        d.rounded_rectangle([Q(220, 1170), Q(860, 1225)], radius=int(12 * S), fill=C["wood"], outline=INK, width=int(7 * S))
        d.rectangle([Q(260, 1225), Q(290, 1440)], fill=C["wood"], outline=INK); d.rectangle([Q(790, 1225), Q(820, 1440)], fill=C["wood"], outline=INK)
        r = person(d, (330, 1250), "rob", mood="happy" if talk == "rob" else "tired", pose={"ls": 70, "le": 70})
        l = person(d, (750, 1250), "lena", mood="happy" if talk == "lena" else "tired", flip=-1, pose={"ls": 70, "le": 70})
        for hand, x in ((r["l"], 420), (l["l"], 660)):
            d.rounded_rectangle([Q(x - 26, 1120), Q(x + 26, 1170)], radius=int(6 * S), fill=C["white"], outline=INK, width=int(4 * S))
            if not cold:
                for k in range(2): ln(d, (x - 6 + k * 12, 1100 - 6 * math.sin(t * 3 + k)), (x - 4 + k * 12, 1076 - 6 * math.sin(t * 3 + k)), w=3, fill=(200, 200, 200))
        d.rounded_rectangle([Q(120, 200), Q(320, 300)], radius=int(14 * S), fill=(230, 230, 220), outline=INK, width=int(5 * S))
        d.text(Q(220, 250), "3:40" if cold else "3:10", font=font("ExtraBold", 54), fill=INK, anchor="mm")
    return draw

def morning_boxes(d, t):
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=(236, 240, 228))
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    d.rounded_rectangle([Q(60, 980), Q(1020, 1040)], radius=int(8 * S), fill=C["wood"], outline=INK, width=int(5 * S))
    for i, (col, name) in enumerate((("rob", "ROB"), ("lena", "MUM"), ("mia", "MIA"), ("finn", "FINN"))):
        x = 180 + i * 240
        d.rounded_rectangle([Q(x - 80, 900), Q(x + 80, 978)], radius=int(10 * S), fill=C[col], outline=INK, width=int(5 * S))
        d.rounded_rectangle([Q(x - 60, 860), Q(x + 60, 900)], radius=int(8 * S), fill=C["white"], outline=INK, width=int(4 * S))
        d.text(Q(x, 880), name, font=font("ExtraBold", 30), fill=INK, anchor="mm")
        if t > 1.0 + 0.3 * i: d.text(Q(x, 820), "ok", font=font("ExtraBold", 40), fill=(60, 140, 80), anchor="mm")
    person(d, (260, 1330), "rob", mood="happy", pose={"ls": 140, "le": 20})
    person(d, (560, 1330), "lena", mood="happy", flip=-1)
    person(d, (760, 1345), "mia", mood="neutral", scale=0.9, flip=-1)
    person(d, (920, 1370), "finn", mood="happy", scale=0.62, flip=-1)

SHOTS = [
    ([], 2.0, title_card(5, "Mum Can't Sleep"), None),
    (["n1"], 0.5, finn_awake, lambda t: (360, 1050, 1.9)),
    (["n2"], 0.4, lena_awake, lambda t: (420, 1000, 1.5)),
    (["n3"], 0.8, worries, lambda t: (520, 920, 1.25)),
    (["n4"], 0.4, hall_walk, lambda t: (560, 1050, 1.3)),
    (["n5"], 0.6, mia_room, lambda t: (520, 1120, 1.45)),
    (["n6"], 0.8, finn_room, lambda t: (400, 1120, 1.6)),
    (["n7"], 0.4, kitchen_night(), lambda t: (540, 1080, 1.45)),
    (["n8"], 0.4, kitchen_night(), lambda t: (380, 1080, 1.8)),
    (["l1"], 0.3, kitchen_night("lena"), lambda t: (700, 1080, 1.8)),
    (["r1"], 0.5, kitchen_night("rob"), lambda t: (380, 1080, 1.8)),
    (["n9"], 1.2, kitchen_night(cold=True), lambda t: (540, 1120, 1.6 + 0.03 * t)),
    (["n10"], 0.6, morning_boxes, lambda t: (540, 1050, 1.3)),
    (["n11"], 1.8, kitchen_night(cold=True), lambda t: (540, 1120, 1.45 + 0.04 * t)),
]

def cues(st):
    # No laugh track: the clock at three, a door, the morning.
    return [(sfx("tick"), st[2], 0.3), (sfx("doors"), st[4] + 0.4, 0.35), (sfx("birds"), st[12], 0.35)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s1e5.mp4")
