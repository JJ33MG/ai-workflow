"""The Sticks S1E6 'Dad's Early' (series bible, 30 Nov: "Rob is early home (his job)"; made 6 Dec).
Kern: grown-ups hide things because they are proud, and the people who love them see it anyway.
Special moment: one Tuesday Dad comes home at two in the afternoon. "I took the afternoon off." And Wednesday, and
Thursday. On Friday he picks Finn up from school, and Finn finds Dad's work badge under the car seat, in the crumbs.
"I don't need it today," in his big happy voice: his dentist voice.
Afloop: Finn tells Mum, quietly. Mum knew all along: she has known all week, and she still packs his lunch box every
morning, because he still leaves at eight and should have a good lunch, wherever he goes.
Dad eats it on a park bench; the box always comes home empty.
Meaning (Finn): grown-ups hide things because they're proud. But the people who love them see it anyway. And pack
their lunch.
No laugh track, no music (Jarne, 1 Dec)."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *

DIR = "/tmp/claude-0/sticks/e6"
DAY_SKY, GRASS, CAR = (176, 212, 236), (120, 176, 100), (230, 80, 70)
BOX = C["rob"]  # Dad's lunch box: his colour, as in episode 5

LINES = [
    ("n1", "N", "Grown-ups think they're good at hiding things. They're not. We just pretend we don't see."),
    ("n2", "N", "One Tuesday, Dad came home at two o'clock in the afternoon."),
    ("r1", "ROB", "Surprise! I took the afternoon off."),
    ("n4", "N", "Dad never takes the afternoon off. But on Wednesday, he came home at two again. And on Thursday."),
    ("m1", "MIA", "Don't you have, like, a job?"),
    ("r2", "ROB", "I'm the boss of my own afternoons."),
    ("n5", "N", "On Friday, he picked me up from school. He has never picked me up from school."),
    ("n6", "N", "In the car, I found his work badge. Under the seat, in the crumbs."),
    ("f1", "FINN", "Dad! You forgot your badge!"),
    ("r3", "ROB", "Oh. That. I don't need it today."),
    ("n7", "N", "He said it in his big happy voice. His dentist voice."),
    ("n8", "N", "So I told Mum. Quietly."),
    ("l1", "LENA", "I know, love. I've known all week."),
    ("f2", "FINN", "Then why do you still make his lunch box?"),
    ("l2", "LENA", "Because he still leaves at eight. And he should have a good lunch, wherever he goes."),
    ("n9", "N", "I don't know where Dad went every morning. But his lunch box always came home empty."),
    ("n10", "N", "I think grown-ups hide things because they're proud. But the people who love them see it anyway. And pack their lunch."),
]


# ---------- props ----------

def wall_clock(d, x, y, hour, minute=0, r=70):
    d.ellipse([Q(x - r, y - r), Q(x + r, y + r)], fill=C["white"], outline=INK, width=int(7 * S))
    for k in range(12):
        a = math.radians(k * 30)
        ln(d, (x + 0.8 * r * math.sin(a), y - 0.8 * r * math.cos(a)), (x + 0.9 * r * math.sin(a), y - 0.9 * r * math.cos(a)), w=4)
    ah = math.radians((hour % 12) * 30 + minute * 0.5); am = math.radians(minute * 6)
    ln(d, (x, y), (x + 0.5 * r * math.sin(ah), y - 0.5 * r * math.cos(ah)), w=9)
    ln(d, (x, y), (x + 0.78 * r * math.sin(am), y - 0.78 * r * math.cos(am)), w=6)

def lunch_box(d, x, y, open_=False, w=150):
    h = w * 0.55
    d.rounded_rectangle([Q(x - w / 2, y - h), Q(x + w / 2, y)], radius=int(12 * S), fill=BOX, outline=INK, width=int(5 * S))
    if open_:  # lid up, a sandwich inside
        d.rounded_rectangle([Q(x - w / 2, y - h - 60), Q(x + w / 2, y - h - 4)], radius=int(10 * S), fill=BOX, outline=INK, width=int(5 * S))
        d.polygon([Q(x - 40, y - h + 6), Q(x + 40, y - h + 6), Q(x, y - h - 40)], fill=(246, 220, 160), outline=INK)
    else:
        d.rounded_rectangle([Q(x - 24, y - h - 22), Q(x + 24, y - h + 2)], radius=int(6 * S), outline=INK, width=int(5 * S))
        d.text(Q(x, y - h / 2), "ROB", font=font("ExtraBold", w * 0.2), fill=INK, anchor="mm")

def badge(d, x, y, s=1.0, lanyard=True):
    """Dad's work badge: a white card on a blue lanyard, his face with the cap, ROB."""
    w, h = 150 * s, 200 * s
    if lanyard:
        d.arc([Q(x - 90 * s, y - h / 2 - 160 * s), Q(x + 90 * s, y - h / 2 + 20 * s)], 200, 340, fill=(70, 110, 200), width=int(10 * s * S))
    d.rounded_rectangle([Q(x - w / 2, y - h / 2), Q(x + w / 2, y + h / 2)], radius=int(12 * s * S), fill=C["white"], outline=INK, width=int(5 * S))
    d.rectangle([Q(x - w / 2 + 4, y - h / 2 + 4), Q(x + w / 2 - 4, y - h / 2 + 36 * s)], fill=(70, 110, 200))
    r = 30 * s; hy = y - 10 * s
    d.ellipse([Q(x - r, hy - r), Q(x + r, hy + r)], fill=SKIN, outline=INK, width=int(4 * S))
    d.chord([Q(x - r - 2, hy - r - 3), Q(x + r + 2, hy + r * 0.2)], 180, 360, fill=C["rob"], outline=INK, width=int(3 * S))
    d.text(Q(x, y + 62 * s), "ROB", font=font("ExtraBold", 30 * s), fill=INK, anchor="mm")

def briefcase(d, hand):
    x, y = hand
    d.rounded_rectangle([Q(x - 50, y + 4), Q(x + 50, y + 74)], radius=int(8 * S), fill=(110, 76, 50), outline=INK, width=int(5 * S))
    d.arc([Q(x - 18, y - 12), Q(x + 18, y + 14)], 180, 360, fill=INK, width=int(5 * S))


# ---------- scenes ----------

def living_room(focus=None):
    """Two o'clock: the living room, the front door on the left, Mia on the sofa, Finn on the rug, Dad in the door."""
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, 1350)], fill=(236, 226, 204))
        d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
        d.rectangle([Q(0, 1340), Q(W, 1360)], fill=C["frame"], outline=INK, width=int(4 * S))
        # the open front door, bright daylight behind it
        d.rectangle([Q(70, 640), Q(330, 1350)], fill=(250, 240, 200), outline=INK, width=int(7 * S))
        d.polygon([Q(330, 640), Q(400, 610), Q(400, 1380), Q(330, 1350)], fill=C["door"], outline=INK)
        wall_clock(d, 700, 520, 2, 0)
        d.text(Q(700, 630), "TUESDAY", font=font("ExtraBold", 34), fill=INK, anchor="mm")
        # the sofa
        d.rounded_rectangle([Q(560, 1080), Q(1040, 1250)], radius=int(30 * S), fill=(110, 140, 170), outline=INK, width=int(7 * S))
        d.rounded_rectangle([Q(530, 1160), Q(1060, 1320)], radius=int(26 * S), fill=(96, 124, 154), outline=INK, width=int(7 * S))
        m = person(d, (820, 1190), "mia", mood="annoyed" if focus == "mia" else ("surprised" if focus == "look" else "neutral"),
                   flip=-1, scale=0.9, pose={"lh": 95, "lk": -95, "rh": 85, "rk": -85, "ls": 60, "le": 70})
        d.rounded_rectangle([Q(m["l"][0] - 16, m["l"][1] - 46), Q(m["l"][0] + 16, m["l"][1] + 6)], radius=int(5 * S), fill=INK)
        # Finn on the rug with his crayons
        d.ellipse([Q(440, 1420), Q(880, 1520)], fill=(214, 120, 100), outline=INK, width=int(5 * S))
        person(d, (620, 1460), "finn", mood="surprised" if focus in ("look", None) and t > 0.6 else "happy", scale=0.62, flip=-1,
               pose={"lh": 90, "lk": -90, "rh": 80, "rk": -80, "ls": 40, "le": 40})
        for k, col in enumerate(((214, 70, 60), (60, 120, 200), (60, 160, 90))):
            ln(d, (720 + k * 30, 1470), (740 + k * 30, 1440), w=8, fill=col)
        # Dad in the doorway with his briefcase
        cheer = focus == "rob" and t > 0.3
        r = person(d, (200, 1330), "rob", mood="happy", pose={"ls": 160, "le": 10, "rs": -160, "re": -10} if cheer else {"ls": 10, "le": 0})
        if not cheer: briefcase(d, r["l"])
        dog(d, 960, 1620, flip=-1, sleep=focus != "rob")
    return draw

def calendar(d, t):
    """The kitchen calendar: every day this week, Dad's cap at two o'clock."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=(236, 226, 204))
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    d.rounded_rectangle([Q(110, 380), Q(970, 1120)], radius=int(12 * S), fill=C["white"], outline=INK, width=int(7 * S))
    d.rectangle([Q(114, 384), Q(966, 500)], fill=C["red"])
    d.text(Q(540, 442), "THIS WEEK", font=font("ExtraBold", 60), fill=C["white"], anchor="mm")
    for i, day in enumerate(("MON", "TUE", "WED", "THU", "FRI")):
        x0 = 110 + i * 172
        if i: ln(d, (x0, 500), (x0, 1120), w=4)
        d.text(Q(x0 + 86, 545), day, font=font("ExtraBold", 40), fill=INK, anchor="mm")
        if 1 <= i <= 3 and t > 0.3 + 0.8 * (i - 1):  # Dad's cap appears, day after day
            cx, cy, r = x0 + 86, 720, 44
            d.ellipse([Q(cx - r, cy - r), Q(cx + r, cy + r)], fill=SKIN, outline=INK, width=int(5 * S))
            d.chord([Q(cx - r - 2, cy - r - 4), Q(cx + r + 2, cy + r * 0.2)], 180, 360, fill=C["rob"], outline=INK, width=int(4 * S))
            face(d, (cx, cy), r, "happy")
            d.text(Q(cx, 830), "2:00", font=font("ExtraBold", 42), fill=C["red"], anchor="mm")
    d.text(Q(110 + 4 * 172 + 86, 720), "?", font=font("ExtraBold", 110), fill=(190, 190, 190), anchor="mm")
    person(d, (880, 1400), "finn", mood="worried", scale=0.62, flip=-1, pose={"ls": 150, "le": 20})

def school_gate(d, t):
    """Friday, school's out: Dad at the gate, waving with both arms, the only dad there."""
    d.rectangle([Q(0, 0), Q(W, 1250)], fill=DAY_SKY)
    d.ellipse([Q(820, 140), Q(960, 280)], fill=(255, 220, 120))
    d.rectangle([Q(140, 520), Q(940, 1250)], fill=(220, 160, 120), outline=INK, width=int(7 * S))
    d.polygon([Q(100, 530), Q(540, 330), Q(980, 530)], fill=(170, 80, 70), outline=INK)
    d.rounded_rectangle([Q(380, 560), Q(700, 650)], radius=int(10 * S), fill=C["white"], outline=INK, width=int(5 * S))
    d.text(Q(540, 605), "SCHOOL", font=font("ExtraBold", 56), fill=INK, anchor="mm")
    for x in (200, 760):
        d.rounded_rectangle([Q(x, 720), Q(x + 120, 840)], radius=int(8 * S), fill=C["sky"], outline=INK, width=int(5 * S))
    d.rectangle([Q(470, 900), Q(610, 1250)], fill=C["door"], outline=INK, width=int(6 * S))
    d.rectangle([Q(0, 1250), Q(W, H)], fill=GRASS)
    d.rectangle([Q(0, 1330), Q(W, H)], fill=(190, 186, 176))  # the pavement
    # fence with an open gate
    for x in range(20, W, 70):
        if 420 < x < 660: continue
        ln(d, (x, 1160), (x, 1340), w=10, fill=(250, 250, 250)); ln(d, (x, 1160), (x, 1340), w=4)
    ln(d, (0, 1200), (420, 1200), w=6); ln(d, (660, 1200), (W, 1200), w=6)
    k = ease(t / 1.6)
    person(d, (860, 1420), "rob", mood="happy", flip=-1, pose={"ls": 150 + 20 * math.sin(t * 8), "le": 20, "rs": -150, "re": -10})
    f = person(d, (540 + 140 * k, 1450), "finn", mood="surprised" if k < 1 else "happy", scale=0.62, pose=walk(t, speed=9) if k < 1 else None)
    d.rounded_rectangle([Q(f["neck"][0] - 52, f["neck"][1] + 10), Q(f["neck"][0] - 20, f["neck"][1] + 80)], radius=int(8 * S), fill=(60, 120, 200), outline=INK, width=int(4 * S))

def back_seat(d, t):
    """In the car, from Finn's seat: the badge on the floor under Dad's seat, in the crumbs."""
    d.rectangle([Q(0, 0), Q(W, H)], fill=(70, 72, 84))
    d.rounded_rectangle([Q(80, 260), Q(1000, 760)], radius=int(60 * S), fill=DAY_SKY, outline=INK, width=int(8 * S))  # windscreen
    for x in (180, 420, 700):
        d.ellipse([Q(x, 560), Q(x + 160, 700)], fill=(130, 180, 110))
    # the back of Dad's seat, and the dark gap under it
    d.rounded_rectangle([Q(160, 640), Q(620, 1160)], radius=int(50 * S), fill=(120, 120, 136), outline=INK, width=int(7 * S))
    d.rounded_rectangle([Q(260, 520), Q(520, 660)], radius=int(30 * S), fill=(120, 120, 136), outline=INK, width=int(7 * S))
    d.rectangle([Q(120, 1160), Q(960, 1460)], fill=(46, 46, 56), outline=INK, width=int(6 * S))
    for i in range(26):  # crumbs
        x = 170 + (i * 97) % 760; y = 1200 + (i * 53) % 230
        d.ellipse([Q(x - 7, y - 5), Q(x + 7, y + 5)], fill=(214, 176, 110))
    pull = ease((t - 0.8) / 1.2)
    bx, by = 560 + 60 * pull, 1330 - 230 * pull
    badge(d, bx, by, s=1.15)
    if t < 0.8 and int(t * 4) % 2 == 0:
        d.text(Q(780, 1240), "!", font=font("ExtraBold", 90), fill=(250, 220, 90), anchor="mm")
    # Finn's hand reaching in from the right
    ln(d, (1100, 1260 - 120 * pull), (bx + 80, by + 40), w=12)

def driveway(focus=None):
    """Home, Friday afternoon: the car in the drive, Finn holding up the badge, Dad by the car door."""
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, 1300)], fill=DAY_SKY)
        d.ellipse([Q(60, 120), Q(190, 250)], fill=(255, 220, 120))
        # the front of the house
        d.rectangle([Q(420, 420), Q(1080, 1300)], fill=C["wall"], outline=INK, width=int(7 * S))
        d.polygon([Q(380, 440), Q(760, 220), Q(1120, 440)], fill=(170, 80, 70), outline=INK)
        d.rounded_rectangle([Q(820, 860), Q(1000, 1300)], radius=int(8 * S), fill=C["door"], outline=INK, width=int(6 * S))
        d.rounded_rectangle([Q(520, 560), Q(720, 760)], radius=int(8 * S), fill=C["sky"], outline=INK, width=int(6 * S))
        ln(d, (620, 560), (620, 760), w=5); ln(d, (520, 660), (720, 660), w=5)
        d.rectangle([Q(0, 1300), Q(W, H)], fill=(190, 186, 176))
        # the car, side on
        cx, cy = 300, 1300
        d.rounded_rectangle([Q(cx - 300, cy - 110), Q(cx + 300, cy + 70)], radius=int(50 * S), fill=CAR, outline=INK, width=int(7 * S))
        d.rounded_rectangle([Q(cx - 200, cy - 270), Q(cx + 180, cy - 100)], radius=int(60 * S), fill=CAR, outline=INK, width=int(7 * S))
        d.rounded_rectangle([Q(cx - 170, cy - 240), Q(cx - 10, cy - 112)], radius=int(30 * S), fill=(150, 170, 200), outline=INK, width=int(5 * S))
        d.rounded_rectangle([Q(cx + 10, cy - 240), Q(cx + 150, cy - 112)], radius=int(30 * S), fill=(150, 170, 200), outline=INK, width=int(5 * S))
        for wx in (cx - 180, cx + 180):
            d.ellipse([Q(wx - 70, cy + 10), Q(wx + 70, cy + 150)], fill=INK); d.ellipse([Q(wx - 30, cy + 50), Q(wx + 30, cy + 110)], fill=(200, 200, 200))
        rob_mood = {"finn": "surprised", "rob": "worried" if t < 0.5 else "happy", "voice": "happy"}.get(focus, "neutral")
        r = person(d, (620, 1460), "rob", mood=rob_mood, flip=-1, pose={"ls": 40, "le": 60} if focus == "rob" else {"ls": 10, "le": 0})
        if focus == "voice":  # the big happy smile, and a drop of sweat
            hx, hy = r["head"]
            d.polygon([Q(hx + 50, hy - 30), Q(hx + 42, hy - 6), Q(hx + 58, hy - 6)], fill=(120, 180, 240), outline=INK)
        f = person(d, (860, 1500), "finn", mood="happy" if focus == "finn" else "worried", scale=0.62, flip=-1, pose={"ls": 150, "le": 10})
        badge(d, f["l"][0] - 30, f["l"][1] - 75, s=0.55, lanyard=False)
    return draw

def kitchen(focus=None, empty=False):
    """Mum's kitchen at a quarter to eight: tiles, the fridge, and Dad's orange lunch box on the counter."""
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, 1350)], fill=(232, 238, 226))
        for y in range(820, 1040, 60):
            for x in range(0, W, 60): d.rectangle([Q(x + 2, y + 2), Q(x + 58, y + 58)], fill=(214, 228, 222))
        d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
        wall_clock(d, 540, 360, 7, 45, r=64)
        # fridge with drawings (Mia's, Finn's)
        d.rounded_rectangle([Q(800, 520), Q(1060, 1350)], radius=int(16 * S), fill=(242, 242, 246), outline=INK, width=int(7 * S))
        ln(d, (800, 820), (1060, 820), w=6); ln(d, (830, 640), (830, 760), w=8); ln(d, (830, 880), (830, 1000), w=8)
        d.rectangle([Q(880, 580), Q(1000, 700)], fill=C["white"], outline=INK, width=int(3 * S))
        d.ellipse([Q(910, 600), Q(970, 660)], fill=C["finn"], outline=INK, width=int(3 * S))
        # counter
        d.rectangle([Q(0, 1040), Q(780, 1350)], fill=(170, 128, 96), outline=INK, width=int(6 * S))
        d.rectangle([Q(0, 1020), Q(790, 1050)], fill=(236, 230, 220), outline=INK, width=int(5 * S))
        lunch_box(d, 300, 1022, open_=not empty and focus != "close")
        if focus == "close" or empty:
            pass
        else:  # the bread and the apple
            d.ellipse([Q(430, 970), Q(480, 1020)], fill=C["red"], outline=INK, width=int(4 * S))
        talk_l = focus == "lena"
        person(d, (170, 1330), "lena", mood="happy" if talk_l else "neutral", pose={"ls": 70, "le": 40})
        person(d, (620, 1400), "finn", mood="worried" if focus in ("finn", "tell") else "surprised" if focus == "lena" else "neutral",
               scale=0.62, flip=-1, pose={"ls": 60, "le": 70} if focus == "finn" else None)
        if focus == "tell" and int(t * 3) % 2 == 0:
            d.text(Q(500, 1180), "psst", font=font("Bold", 40), fill=INK, anchor="mm")
        dog(d, 860, 1640, flip=-1)
    return draw

def park_bench(d, t):
    """Ten o'clock on a weekday: Dad alone on a bench in the park, his shirt and his lunch box."""
    d.rectangle([Q(0, 0), Q(W, 1200)], fill=DAY_SKY)
    for x, y in ((140, 260), (620, 180)):
        for dx in (0, 60, 120): d.ellipse([Q(x + dx, y), Q(x + dx + 110, y + 70)], fill=C["white"])
    d.rectangle([Q(0, 1200), Q(W, H)], fill=GRASS)
    for x in (120, 920):  # trees
        d.rectangle([Q(x - 26, 820), Q(x + 26, 1260)], fill=C["wood"], outline=INK, width=int(5 * S))
        d.ellipse([Q(x - 170, 520), Q(x + 170, 900)], fill=(90, 150, 80), outline=INK, width=int(6 * S))
    d.rectangle([Q(0, 1440), Q(W, 1520)], fill=(214, 196, 160))  # path
    # the bench
    d.rectangle([Q(260, 1080), Q(820, 1120)], fill=C["wood"], outline=INK, width=int(5 * S))
    d.rectangle([Q(260, 1140), Q(820, 1180)], fill=C["wood"], outline=INK, width=int(5 * S))
    d.rectangle([Q(240, 1210), Q(840, 1250)], fill=C["wood"], outline=INK, width=int(5 * S))
    for x in (290, 790): ln(d, (x, 1250), (x, 1380), w=10)
    r = person(d, (470, 1230), "rob", mood="tired" if t < 1.5 else "neutral",
               pose={"lh": 95, "lk": -95, "rh": 85, "rk": -85, "ls": 120 if int(t * 1.2) % 2 else 70, "le": 40})
    d.polygon([Q(r["l"][0] - 30, r["l"][1] + 10), Q(r["l"][0] + 30, r["l"][1] + 10), Q(r["l"][0], r["l"][1] - 30)], fill=(246, 220, 160), outline=INK)
    lunch_box(d, 650, 1210, open_=True, w=130)
    for k, (bx, by) in enumerate(((760, 1470), (880, 1490))):  # two pigeons waiting for crumbs
        hop = 10 * abs(math.sin(t * 4 + k))
        d.ellipse([Q(bx - 30, by - 30 - hop), Q(bx + 30, by + 10 - hop)], fill=(150, 150, 170), outline=INK, width=int(4 * S))
        d.ellipse([Q(bx - 50, by - 50 - hop), Q(bx - 20, by - 20 - hop)], fill=(150, 150, 170), outline=INK, width=int(4 * S))
        d.ellipse([Q(bx - 40, by - 42 - hop), Q(bx - 34, by - 36 - hop)], fill=INK)
    d.rounded_rectangle([Q(820, 260), Q(1020, 360)], radius=int(14 * S), fill=C["white"], outline=INK, width=int(5 * S))
    d.text(Q(920, 310), "10:00", font=font("ExtraBold", 50), fill=INK, anchor="mm")

def homecoming(d, t):
    """Two o'clock again: Mum at the front door takes the empty lunch box; Finn watches from the window."""
    d.rectangle([Q(0, 0), Q(W, 1300)], fill=DAY_SKY)
    d.rectangle([Q(60, 380), Q(1020, 1300)], fill=C["wall"], outline=INK, width=int(7 * S))
    d.polygon([Q(20, 400), Q(540, 140), Q(1060, 400)], fill=(170, 80, 70), outline=INK)
    d.rectangle([Q(380, 760), Q(640, 1300)], fill=(250, 240, 200), outline=INK, width=int(7 * S))  # open door
    d.polygon([Q(640, 760), Q(700, 730), Q(700, 1330), Q(640, 1300)], fill=C["door"], outline=INK)
    # the window, Finn's head in it
    d.rounded_rectangle([Q(120, 520), Q(320, 720)], radius=int(8 * S), fill=C["sky"], outline=INK, width=int(6 * S))
    fx, fy, fr = 220, 650, 34
    d.ellipse([Q(fx - fr, fy - fr), Q(fx + fr, fy + fr)], fill=SKIN, outline=INK, width=int(5 * S))
    for kk in (-12, 0, 12): ln(d, (fx + kk, fy - fr + 2), (fx + kk * 1.4 + 5, fy - fr - 18), w=5)
    face(d, (fx, fy), fr, "happy")
    d.rectangle([Q(124, 690), Q(316, 716)], fill=C["wall2"])  # the sill hides his chin
    d.rectangle([Q(0, 1300), Q(W, H)], fill=(190, 186, 176))
    k = ease(t / 1.5)
    l = person(d, (520, 1300), "lena", mood="happy", pose={"ls": 60 + 30 * k, "le": 30})
    r = person(d, (820, 1320), "rob", mood="happy", flip=-1, pose={"ls": 70, "le": 30})
    hx = r["l"][0] - (r["l"][0] - l["l"][0]) * 0.5 * k
    lunch_box(d, hx, r["l"][1] + 40, w=110)
    wall_clock(d, 900, 520, 2, 0, r=56)


SHOTS = [
    ([], 2.0, title_card(6, "Dad's Early"), None),
    (["n1"], 0.3, kitchen("close"), lambda t: (300, 1000, 2.2 - 0.04 * t)),
    (["n2"], 0.3, living_room(), lambda t: (420, 1000, 1.3)),
    (["r1"], 0.3, living_room("rob"), lambda t: (220, 1080, 1.8)),
    (["n4"], 0.4, calendar, lambda t: (540, 900, 1.15)),
    (["m1"], 0.3, living_room("mia"), lambda t: (780, 1100, 1.9)),
    (["r2"], 0.3, living_room("rob"), lambda t: (220, 1080, 1.8)),
    (["n5"], 0.3, school_gate, lambda t: (600, 1150, 1.25)),
    (["n6"], 0.3, back_seat, lambda t: (540, 1150, 1.1 + 0.05 * t)),
    (["f1"], 0.3, driveway("finn"), lambda t: (760, 1250, 1.7)),
    (["r3"], 0.3, driveway("rob"), lambda t: (640, 1150, 1.8)),
    (["n7"], 0.3, driveway("voice"), lambda t: (620, 1150, 2.0)),
    (["n8"], 0.3, kitchen("tell"), lambda t: (400, 1100, 1.45)),
    (["l1"], 0.3, kitchen("lena"), lambda t: (220, 1050, 1.8)),
    (["f2"], 0.3, kitchen("finn"), lambda t: (560, 1200, 1.9)),
    (["l2"], 0.3, kitchen("lena"), lambda t: (260, 1050, 1.7)),
    (["n9"], 0.4, park_bench, lambda t: (540, 1170, 1.5)),
    (["n10"], 1.6, homecoming, lambda t: (560, 1050, 1.3 + 0.03 * t)),
]

def cues(st):
    # No laugh track, no music: the front door on Tuesday, the car keys, birds in the park.
    return [(sfx("doors"), st[2] + 0.2, 0.4), (sfx("keys"), st[9], 0.35), (sfx("birds"), st[16], 0.3)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s1e6.mp4")
