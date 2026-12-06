"""The Sticks S1E7 'Finn Says It' (made 6 Dec). Follows E6: Dad lost his job and hides it; he comes home at lunchtime.
Special moment: the dinner where the family secret is said out loud, by the youngest.
Kern: everybody already knew Dad's secret; nobody dared to say it, except the one who didn't know you weren't supposed to.
Midden: Dad comes home at lunch in his work shirt and tie ("Busy day today!"); Mum knows, Mia knows, Biscuit gets four
walks a day. At dinner Finn says it: "Dad doesn't have a job anymore." Silence. Biscuit stops chewing.
Afloop: Mia, who rolls her eyes at everything, puts all her babysitting money on the table "for the family. Don't make it
weird." Dad half laughs, half cries. "How did you know?" Finn: "I thought it was a secret you wanted everybody to know."
Everybody hugs Dad; Biscuit eats the dessert.
Meaning (Finn): sometimes the bravest thing in a family is the thing nobody dares to say. He didn't know it was brave.
No laugh track, no music (Jarne, 1 Dec)."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *
from ep02_dinner import kitchen

DIR = "/tmp/claude-0/sticks/e7"
MONEY, CAKE = (130, 190, 120), (250, 214, 226)

LINES = [
    ("n1", "N", "Everybody in my family knew Dad's secret. Nobody said it. Except me."),
    ("n2", "N", "Dad lost his job. He thought nobody knew."),
    ("n3", "N", "But he came home at lunchtime. Every day. In his work shirt. With his tie."),
    ("r1", "ROB", "Busy day today!"),
    ("n4", "N", "Mum knew. Mia knew. Even Biscuit knew. He got four walks a day."),
    ("n5", "N", "So at dinner, I just said it."),
    ("f1", "FINN", "Dad doesn't have a job anymore."),
    ("n6", "N", "Nobody moved. Biscuit stopped chewing."),
    ("n7", "N", "Then Mia, who rolls her eyes at everything, put her babysitting money on the table. All of it."),
    ("m1", "MIA", "It's for the family. Don't make it weird."),
    ("n8", "N", "Dad made a sound. Half laughing, half crying. I never heard that sound before."),
    ("r2", "ROB", "How did you know?"),
    ("f2", "FINN", "You came home every day at lunch. I thought it was a secret you wanted everybody to know."),
    ("l1", "LENA", "We all knew, love. We were waiting for you."),
    ("n9", "N", "Then everybody hugged Dad. And Biscuit ate the dessert."),
    ("n10", "N", "Sometimes the bravest thing in a family is the thing nobody dares to say. I didn't know it was brave. I just said it."),
]

def tie(d, p):
    """Dad's work tie, hanging from the neck point person() returns."""
    x, y = p["neck"]
    d.polygon([Q(x - 9, y + 8), Q(x + 9, y + 8), Q(x + 13, y + 80), Q(x, y + 96), Q(x - 13, y + 80)], fill=(60, 80, 150), outline=INK)

def clock(d, txt, x=860, y=250):
    d.rounded_rectangle([Q(x - 100, y - 50), Q(x + 100, y + 50)], radius=int(14 * S), fill=C["white"], outline=INK, width=int(5 * S))
    d.text(Q(x, y), txt, font=font("ExtraBold", 54), fill=INK, anchor="mm")

def tears(d, head, t, flip=1):
    hx, hy = head
    for k, dx in enumerate((-22, 26)):
        f = (t * 0.9 + k * 0.5) % 1.0
        x = hx + dx + 6 * flip; y = hy + 2 + 46 * f
        d.ellipse([Q(x - 6, y - 6), Q(x + 6, y + 10)], fill=(130, 190, 240), outline=INK, width=int(2 * S))

def money(d, x, y, n=5):
    """Mia's babysitting money: a little stack of notes with a few coins."""
    for i in range(n):
        o = i * 6
        d.rounded_rectangle([Q(x - 70 + o, y - 26 - o), Q(x + 70 + o, y + 14 - o)], radius=int(5 * S), fill=MONEY, outline=INK, width=int(3 * S))
    d.ellipse([Q(x - 20 + (n - 1) * 6, y - 18 - (n - 1) * 6), Q(x + 20 + (n - 1) * 6, y + 6 - (n - 1) * 6)], outline=INK, width=int(3 * S))
    for cx in (x + 96, x + 124): d.ellipse([Q(cx - 16, y - 12), Q(cx + 16, y + 10)], fill=(240, 200, 90), outline=INK, width=int(3 * S))

def bone(d, x, y, ang=0.0):
    c, s_ = math.cos(ang), math.sin(ang)
    a = (x - 34 * c, y - 34 * s_); b = (x + 34 * c, y + 34 * s_)
    ln(d, a, b, w=12, fill=C["white"])
    for p in (a, b):
        for o in (-8, 8): d.ellipse([Q(p[0] - 10 - o * s_, p[1] - 10 + o * c), Q(p[0] + 10 - o * s_, p[1] + 10 + o * c)], fill=C["white"], outline=INK, width=int(2 * S))

def hall_lunch(talk=False):
    """Dad comes home at lunchtime, briefcase and tie, as if from work."""
    def draw(d, t):
        hallway(d, t)
        clock(d, "12:15", 860, 520)
        k = ease(t / 2.2)
        pose = walk(t, speed=5.0, amp=16) if k < 1 and not talk else ({"ls": 150, "le": 20} if talk else None)
        r = person(d, (900 - 330 * k, 1340), "rob", mood="happy" if talk else "worried", flip=-1, pose=pose)
        tie(d, r)
        hx, hy = r["r"]  # briefcase in the back hand
        d.rounded_rectangle([Q(hx - 44, hy), Q(hx + 44, hy + 64)], radius=int(8 * S), fill=(110, 70, 50), outline=INK, width=int(5 * S))
        d.arc([Q(hx - 16, hy - 18), Q(hx + 16, hy + 10)], 180, 360, fill=INK, width=int(5 * S))
        dog(d, 230, 1440, mood="happy", flip=1)
    return draw

def everybody_knew(d, t):
    """Mum and Mia exchange a look in the kitchen; Biscuit waits at the door with his lead. Walks: four."""
    kitchen(d, t, rain=False, clock_txt="12:20")
    l = person(d, (300, 1300), "lena", mood="neutral", flip=1, pose={"ls": 60, "le": 70})
    m = person(d, (560, 1320), "mia", mood="annoyed", scale=0.9, flip=-1, pose={"ls": 100, "le": 60})
    d.rounded_rectangle([Q(m["l"][0] - 22, m["l"][1] - 50), Q(m["l"][0] + 22, m["l"][1] + 10)], radius=int(6 * S), fill=INK)
    # a little chalkboard on the wall
    d.rounded_rectangle([Q(690, 700), Q(1000, 900)], radius=int(8 * S), fill=(50, 70, 60), outline=C["wood"], width=int(10 * S))
    d.text(Q(845, 750), "WALKS", font=font("ExtraBold", 40), fill=C["white"], anchor="mm")
    n = min(4, int(t * 1.6) + 1)
    for i in range(n): ln(d, (775 + i * 30, 800), (775 + i * 30, 870), w=7, fill=C["white"])
    if n == 4: ln(d, (760, 860), (880, 810), w=7, fill=C["white"])
    dog(d, 840, 1450, mood="happy", flip=-1)
    ln(d, (766, 1380), (720, 1480), w=6, fill=C["red"])  # the lead in his mouth
    d.ellipse([Q(700, 1470), Q(740, 1500)], outline=C["red"], width=int(6 * S))

def dining(d, t, clock_txt):
    """The kitchen at dinner time: tiles, the window at dusk, the clock, a lamp over the table."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=(236, 240, 228))
    for y in range(700, 1350, 60):
        for x in range(0 if (y // 60) % 2 else 30, W, 60): d.rectangle([Q(x, y), Q(x + 56, y + 56)], fill=(226, 232, 218))
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    d.rectangle([Q(0, 1340), Q(W, 1360)], fill=C["frame"], outline=INK, width=int(4 * S))
    d.rounded_rectangle([Q(660, 260), Q(980, 600)], radius=int(10 * S), fill=(236, 170, 120), outline=INK, width=int(7 * S))
    ln(d, (820, 260), (820, 600), w=6); ln(d, (660, 430), (980, 430), w=6)
    d.rounded_rectangle([Q(120, 200), Q(320, 300)], radius=int(14 * S), fill=C["white"], outline=INK, width=int(5 * S))
    d.text(Q(220, 250), clock_txt, font=font("ExtraBold", 54), fill=INK, anchor="mm")
    ln(d, (540, 0), (540, 700), w=4)
    d.chord([Q(470, 660), Q(610, 780)], 180, 360, fill=(250, 220, 140), outline=INK, width=int(5 * S))

def dinner(talk=None, quiet=False, money_k=None, laugh=False, end=False):
    """Dinner at the kitchen table, everybody seated behind it, Biscuit chewing on the floor."""
    def draw(d, t):
        dining(d, t, "6:30")
        bob = (lambda i: 0) if quiet else (lambda i: 3 * math.sin(t * 4 + i))
        rob_pose = {"ls": 150, "le": 40, "rs": -60, "re": -40} if laugh else {"ls": 60, "le": 60}
        r = person(d, (200, 1200 + bob(0)), "rob", mood="happy" if (laugh or end or talk == "rob") else ("surprised" if quiet else "neutral"), pose=rob_pose)
        tie(d, r)
        if laugh: tears(d, r["head"], t)
        l = person(d, (420, 1200 + bob(1)), "lena", mood="happy" if (end or talk == "lena") else ("worried" if quiet else "neutral"), flip=-1, pose={"ls": 60, "le": 60})
        mpose = {"ls": 70 + 30 * ease((t - 0.3) / 1.2), "le": 30} if money_k is not None else {"ls": 60, "le": 60}
        m = person(d, (650, 1210 + bob(2)), "mia", mood="happy" if end else ("annoyed" if talk == "mia" or money_k == "slide" else ("surprised" if quiet else "neutral")), scale=0.9, flip=-1, pose=mpose)
        f = person(d, (870, 1165 + bob(3)), "finn", mood="happy" if (talk == "finn" or end) else ("neutral" if quiet else "happy"), scale=0.62, flip=-1,
                   pose={"ls": 160, "le": 10} if talk == "finn" else {"ls": 60, "le": 60})
        # the table, over everybody's lap
        d.rounded_rectangle([Q(60, 1180), Q(1020, 1235)], radius=int(10 * S), fill=C["wood"], outline=INK, width=int(7 * S))
        d.rectangle([Q(90, 1235), Q(990, 1390)], fill=(236, 226, 206))
        for x in range(90, 990, 60): d.rectangle([Q(x, 1235), Q(x + 30, 1390)], fill=(226, 212, 190))
        d.rectangle([Q(90, 1235), Q(990, 1390)], outline=INK, width=int(5 * S))
        for x in (200, 420, 650, 870):  # plates
            d.ellipse([Q(x - 60, 1160), Q(x + 60, 1192)], fill=C["white"], outline=INK, width=int(4 * S))
        # dessert in the middle (gone at the end)
        if not end:
            d.rounded_rectangle([Q(710, 1110), Q(810, 1170)], radius=int(10 * S), fill=CAKE, outline=INK, width=int(5 * S))
            d.ellipse([Q(748, 1088), Q(772, 1112)], fill=C["red"], outline=INK, width=int(3 * S))
        else:
            d.ellipse([Q(700, 1150), Q(820, 1182)], fill=C["white"], outline=INK, width=int(4 * S))
            for cx in (730, 760, 792): d.ellipse([Q(cx - 5, 1158), Q(cx + 5, 1168)], fill=CAKE)
        if money_k is not None:  # the money slides from Mia's place to the middle
            k = ease((t - 0.3) / 1.4) if money_k == "slide" else 1.0
            money(d, 610 - 90 * k, 1172)
        # Biscuit on the floor
        chew = not quiet and not end
        dog(d, 200, 1480, mood="happy", flip=1)
        hx, hy = 200 + 74, 1480 - 86
        if end:  # cream on his nose
            d.ellipse([Q(hx + 4, hy - 4), Q(hx + 40, hy + 18)], fill=CAKE, outline=INK, width=int(3 * S))
        else:
            bone(d, hx + 30, hy + 30 + (5 * math.sin(t * 14) if chew else 0), 0.3 if chew else 0.0)
            if chew and int(t * 3) % 2 == 0:
                d.text(Q(hx + 110, hy - 40), "chomp", font=font("ExtraBold", 36), fill=INK, anchor="mm")
        if talk == "finn" and t < 1.5 and not quiet:
            d.text(Q(870, 880), "!", font=font("ExtraBold", 70), fill=C["red"], anchor="mm")
    return draw

def hug(d, t):
    """Everybody hugs Dad; behind them Biscuit has climbed on the table, nose in the dessert."""
    dining(d, t, "6:45")
    d.rounded_rectangle([Q(620, 1120), Q(1060, 1170)], radius=int(8 * S), fill=C["wood"], outline=INK, width=int(6 * S))
    d.rectangle([Q(640, 1170), Q(1040, 1300)], fill=(236, 226, 206), outline=INK, width=int(5 * S))
    d.rounded_rectangle([Q(700, 1080), Q(780, 1122)], radius=int(8 * S), fill=CAKE, outline=INK, width=int(4 * S))
    dog(d, 880, 1200, mood="happy", flip=-1)
    if int(t * 3) % 2 == 0: d.text(Q(780, 1020), "nom", font=font("ExtraBold", 36), fill=INK, anchor="mm")
    k = ease(t / 1.2)
    person(d, (330 + 60 * k, 1340), "lena", mood="happy", pose={"ls": 95, "le": 20 * k, "rs": -60})
    person(d, (760 - 60 * k, 1350), "mia", mood="happy", scale=0.9, flip=-1, pose={"ls": 95, "le": 20 * k, "rs": -60})
    r = person(d, (540, 1330), "rob", mood="happy", pose={"ls": 120, "le": 50, "rs": -120, "re": -50})
    tie(d, r)
    tears(d, r["head"], t)
    person(d, (590, 1380), "finn", mood="happy", scale=0.62, flip=-1, pose={"ls": 110, "le": 40})

SHOTS = [
    ([], 2.0, title_card(7, "Finn Says It"), None),
    (["n1"], 0.5, dinner(quiet=True), lambda t: (800, 1020, 1.9)),
    (["n2"], 0.4, hall_lunch(), lambda t: (640, 1060, 1.3)),
    (["n3"], 0.3, hall_lunch(), lambda t: (600, 1080, 1.45 + 0.03 * t)),
    (["r1"], 0.4, hall_lunch(talk=True), lambda t: (560, 1080, 1.7)),
    (["n4"], 0.6, everybody_knew, lambda t: (560, 1050, 1.25)),
    (["n5"], 0.3, dinner(), lambda t: (540, 1080, 1.2)),
    (["f1"], 0.6, dinner(talk="finn"), lambda t: (820, 1000, 1.9)),
    (["n6"], 1.2, dinner(quiet=True), lambda t: (300, 1280, 2.0)),
    (["n7"], 0.6, dinner(quiet=True, money_k="slide"), lambda t: (580, 1060, 1.6)),
    (["m1"], 0.4, dinner(talk="mia", money_k="done"), lambda t: (600, 1030, 1.7)),
    (["n8"], 0.6, dinner(laugh=True, quiet=True, money_k="done"), lambda t: (300, 1020, 1.8)),
    (["r2"], 0.3, dinner(laugh=True, quiet=True, money_k="done"), lambda t: (320, 1030, 1.7)),
    (["f2"], 0.7, dinner(talk="finn", quiet=True, money_k="done"), lambda t: (800, 1010, 1.8)),
    (["l1"], 0.6, dinner(talk="lena", quiet=True, money_k="done"), lambda t: (420, 1030, 1.7)),
    (["n9"], 0.8, hug, lambda t: (580, 1080, 1.3)),
    (["n10"], 1.8, dinner(end=True, money_k="done"), lambda t: (540, 1080, 1.2 + 0.03 * t)),
]

def cues(st):
    # No laugh track, no music: the front door at lunchtime, the clock in the silence, Biscuit's walk.
    return [(sfx("doors"), st[2] + 0.2, 0.35), (sfx("keys"), st[3] + 0.4, 0.3), (sfx("tick"), st[8] + 0.2, 0.3)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s1e7.mp4")
