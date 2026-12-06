"""The Sticks S1E10 'The Lost Tooth' (made 6 Dec).
Special moment: Finn's loose tooth (his trademark) finally falls out. Of course on the morning of the school photo,
so the photo shows him grinning with a big gap.
That night Dad sneaks in with a coin and doesn't tell Mum. Then Mum sneaks in with a coin and doesn't tell Dad.
They bump into each other in the dark doorway. Biscuit sees everything.
Kern: growing up means losing something small, and the grown-ups secretly make it worth it.
Afloop: in the morning Finn finds two coins: "The tooth fairy must think I'm really good." The gap photo goes on the
fridge, and it's everybody's favourite.
No laugh track, no music (Jarne, 1 Dec)."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *

DIR = "/tmp/claude-0/sticks/e10"
DARK, FLOOR_DARK, MOON = (44, 46, 76), (86, 72, 64), (250, 240, 200)
COIN = (240, 196, 70)

LINES = [
    ("n1", "N", "When a kid loses something small, grown-ups do something secret. I found out the night I lost my tooth."),
    ("n2", "N", "My tooth was loose for weeks. I wiggled it at breakfast, at dinner, and in the bath."),
    ("n3", "N", "On the morning of the school photo, it finally came out. In my toast."),
    ("f1", "FINN", "Mum! My tooth is in my toast!"),
    ("l1", "LENA", "Today? Of course it's today."),
    ("m1", "MIA", "Your photo is going to be so funny."),
    ("n4", "N", "The photo man said smile. So I smiled as big as I could."),
    ("n5", "N", "That night, I put my tooth under my pillow. I was asleep. Mostly."),
    ("n6", "N", "First Dad came in, very quietly, with a coin. He didn't tell Mum."),
    ("n7", "N", "Then Mum came in, very quietly, with a coin. She didn't tell Dad."),
    ("n8", "N", "They met in the dark doorway."),
    ("r1", "ROB", "What are you doing here?"),
    ("l2", "LENA", "What are YOU doing here?"),
    ("n9", "N", "Biscuit saw everything. He never told."),
    ("n10", "N", "In the morning, there were two coins under my pillow."),
    ("f2", "FINN", "Two coins! The tooth fairy must think I'm really good."),
    ("n11", "N", "Growing up means you lose something small. But at night, the grown-ups sneak in and make it worth it."),
]

# ---------- small helpers ----------

def kitchen_bg(d, photo_day=True):
    """Morning kitchen: window with sun, a calendar that says PHOTO DAY, the breakfast table."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=C["wall"])
    for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=C["wall2"])
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    d.rectangle([Q(0, 1340), Q(W, 1360)], fill=C["frame"], outline=INK, width=int(4 * S))
    d.rounded_rectangle([Q(640, 300), Q(960, 620)], radius=int(10 * S), fill=C["sky"], outline=INK, width=int(7 * S))
    ln(d, (800, 300), (800, 620), w=6); ln(d, (640, 460), (960, 460), w=6)
    d.ellipse([Q(860, 330), Q(930, 400)], fill=(255, 220, 120))
    if photo_day:
        d.rounded_rectangle([Q(130, 300), Q(430, 560)], radius=int(8 * S), fill=C["white"], outline=INK, width=int(6 * S))
        d.rectangle([Q(130, 300), Q(430, 360)], fill=C["red"], outline=INK, width=int(6 * S))
        d.text(Q(280, 430), "PHOTO", font=font("ExtraBold", 50), fill=INK, anchor="mm")
        d.text(Q(280, 495), "DAY", font=font("ExtraBold", 50), fill=INK, anchor="mm")

def table(d):
    d.rounded_rectangle([Q(80, 1170), Q(1000, 1225)], radius=int(12 * S), fill=C["wood"], outline=INK, width=int(7 * S))
    d.rectangle([Q(130, 1225), Q(160, 1440)], fill=C["wood"], outline=INK); d.rectangle([Q(920, 1225), Q(950, 1440)], fill=C["wood"], outline=INK)

def tooth(d, x, y, size=1.0, ang=0.0):
    """A little white tooth (two roots), rotated by ang degrees around its top."""
    pts = [(-9, 0), (9, 0), (10, 12), (5, 22), (0, 15), (-5, 22), (-10, 12)]
    a = math.radians(ang)
    poly = [Q(x + size * (px * math.cos(a) - py * math.sin(a)), y + size * (px * math.sin(a) + py * math.cos(a))) for px, py in pts]
    d.polygon(poly, fill=C["white"], outline=INK, width=int(3 * S))

def coin(d, x, y, r=16):
    d.ellipse([Q(x - r, y - r), Q(x + r, y + r)], fill=COIN, outline=INK, width=int(4 * S))
    d.ellipse([Q(x - r * 0.5, y - r * 0.5), Q(x + r * 0.5, y + r * 0.5)], outline=(200, 150, 40), width=int(2 * S))

def loose_mouth(d, f, t, flip=1):
    """Finn's open mouth with the loose tooth wobbling (over the face from person())."""
    hx, hy = f["head"]; r = 46.2
    mx, my = hx + 6 * flip * r / 44, hy + 14 * r / 44
    d.ellipse([Q(mx - 20, my - 10), Q(mx + 20, my + 24)], fill=INK)
    tooth(d, mx, my - 9, size=1.05, ang=20 * math.sin(t * 9))

def kid_head(d, x, y, mood="happy", r=34, closed=False, gap=True):
    """Finn's head on the pillow / above the blanket."""
    d.ellipse([Q(x - r, y - r), Q(x + r, y + r)], fill=SKIN, outline=INK, width=int(6 * S))
    for kk in (-12, 0, 12): ln(d, (x + kk, y - r + 2), (x + kk * 1.4 + 5, y - r - 18), w=5)
    if closed:
        for dx in (-12, 12): ln(d, (x + dx - 7, y - 6), (x + dx + 7, y - 6), w=4)
        d.arc([Q(x - 8, y + 6), Q(x + 8, y + 16)], 20, 160, fill=INK, width=int(4 * S))
    else:
        face(d, (x, y), r, mood)
        if mood == "happy" and gap:
            s = r / 44; ex = x + 6 * s
            d.rectangle([Q(ex - 3, y + 14 * s), Q(ex + 3, y + 14 * s + 6)], fill=SKIN)

def night_bg(d, door_light=False):
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=DARK)
    d.rectangle([Q(0, 1350), Q(W, H)], fill=FLOOR_DARK)
    d.rounded_rectangle([Q(120, 300), Q(380, 600)], radius=int(10 * S), fill=(30, 34, 60), outline=INK, width=int(7 * S))
    ln(d, (250, 300), (250, 600), w=6); ln(d, (120, 450), (380, 450), w=6)
    d.ellipse([Q(290, 330), Q(350, 390)], fill=MOON)
    for i in range(6):
        sx, sy = 150 + (i * 47) % 200, 480 + (i * 31) % 100
        d.ellipse([Q(sx - 3, sy - 3), Q(sx + 3, sy + 3)], fill=(240, 240, 200))
    # the doorway on the right (hall light behind it)
    d.rectangle([Q(760, 640), Q(1000, 1350)], fill=(250, 220, 140) if door_light else (64, 62, 92), outline=INK, width=int(6 * S))

def finn_bed(d, t, sleep=True, sit=False, coins=0, mood="happy"):
    d.rounded_rectangle([Q(90, 1150), Q(650, 1330)], radius=int(20 * S), fill=(240, 236, 226), outline=INK, width=int(7 * S))
    d.rounded_rectangle([Q(90, 1110), Q(190, 1330)], radius=int(16 * S), fill=C["wood"], outline=INK, width=int(6 * S))
    d.rounded_rectangle([Q(140, 1090), Q(330, 1180)], radius=int(30 * S), fill=C["white"], outline=INK, width=int(5 * S))  # pillow
    if sit:
        # sitting up: yellow shirt above the blanket
        d.rounded_rectangle([Q(220, 1030), Q(300, 1180)], radius=int(18 * S), fill=C["finn"], outline=INK, width=int(5 * S))
        kid_head(d, 260, 975, mood, r=40)
    else:
        kid_head(d, 245, 1110, closed=sleep)
    d.rounded_rectangle([Q(200, 1150), Q(640, 1220)], radius=int(20 * S), fill=C["finn"], outline=INK, width=int(5 * S))  # blanket
    d.ellipse([Q(330, 1090), Q(390, 1150)], fill=(176, 130, 86), outline=INK, width=int(4 * S))  # Teddy (episode 4)
    for k in range(coins): coin(d, 300 + k * 50, 1120 if not sit else 1240, r=18)

# ---------- scenes ----------

def wobble(d, t):
    """Breakfast: Finn wiggling the loose tooth with one finger."""
    kitchen_bg(d, photo_day=False)
    table(d)
    f = person(d, (540, 1360), "finn", mood="surprised", scale=0.62, pose={"ls": 150, "le": 40})
    loose_mouth(d, f, t)
    dog(d, 860, 1600, flip=-1)

def toast(focus=None):
    """The morning of the photo: the tooth comes out in the toast."""
    def draw(d, t):
        kitchen_bg(d)
        table(d)
        person(d, (230, 1300), "lena", mood="surprised" if focus == "lena" else "neutral", pose={"ls": 90, "le": 50} if focus == "lena" else None)
        mi = person(d, (820, 1320), "mia", mood="happy" if focus == "mia" else "neutral", scale=0.9, flip=-1, pose={"ls": 100, "le": 80})
        d.rounded_rectangle([Q(mi["l"][0] - 16, mi["l"][1] - 46), Q(mi["l"][0] + 16, mi["l"][1] + 6)], radius=int(6 * S), fill=INK)
        up = focus in ("finn", "lena", "mia")
        f = person(d, (520, 1360), "finn", mood="happy" if up else "neutral", scale=0.62, pose={"ls": 125, "le": 15} if up else {"ls": 60, "le": 40})
        hx, hy = f["l"]
        d.rounded_rectangle([Q(hx - 34, hy - 30 if up else hy - 10), Q(hx + 34, hy + 30 if up else hy + 50)], radius=int(12 * S), fill=(224, 170, 100), outline=INK, width=int(5 * S))
        if up:
            tooth(d, hx, hy - 12, size=1.4)
            for k in range(3):  # sparkle
                a = k * 2.1 + t * 2
                ln(d, (hx + 60 * math.cos(a), hy - 10 + 60 * math.sin(a)), (hx + 78 * math.cos(a), hy - 10 + 78 * math.sin(a)), w=5, fill=COIN)
        else:
            d.rectangle([Q(500, 1150), Q(580, 1168)], fill=C["white"], outline=INK, width=int(3 * S))  # plate
    return draw

def school_photo(d, t):
    """The school photo: blue backdrop, a camera on a tripod, Finn on a stool grinning with the gap. Flash."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=(220, 214, 200))
    d.rectangle([Q(0, 1350), Q(W, H)], fill=(170, 160, 150))
    d.rounded_rectangle([Q(140, 500), Q(700, 1400)], radius=int(10 * S), fill=(110, 150, 200), outline=INK, width=int(6 * S))
    d.rounded_rectangle([Q(330, 1240), Q(510, 1280)], radius=int(8 * S), fill=C["wood"], outline=INK, width=int(5 * S))  # stool
    ln(d, (350, 1280), (340, 1420), w=8); ln(d, (490, 1280), (500, 1420), w=8)
    person(d, (420, 1250), "finn", mood="happy", scale=0.62, pose={"lh": 80, "lk": -80, "rh": 70, "rk": -70})
    # camera on a tripod
    cx, cy = 770, 1000
    ln(d, (cx, cy + 50), (cx - 60, 1420), w=7); ln(d, (cx, cy + 50), (cx + 60, 1420), w=7); ln(d, (cx, cy + 50), (cx, 1420), w=7)
    d.rounded_rectangle([Q(cx - 80, cy - 60), Q(cx + 80, cy + 50)], radius=int(10 * S), fill=(60, 60, 70), outline=INK, width=int(6 * S))
    d.ellipse([Q(cx - 110, cy - 40), Q(cx - 40, cy + 30)], fill=(150, 170, 200), outline=INK, width=int(6 * S))
    d.rectangle([Q(cx - 30, cy - 90), Q(cx + 20, cy - 60)], fill=(230, 230, 230), outline=INK, width=int(4 * S))
    if 2.2 < t < 2.5:  # flash
        d.rectangle([Q(0, 0), Q(W, H)], fill=(255, 255, 250))

def the_photo(d, t):
    """The photo itself: a framed portrait, Finn's big gap grin, 'Class 1B'."""
    d.rectangle([Q(0, 0), Q(W, H)], fill=(236, 226, 210))
    d.rounded_rectangle([Q(220, 560), Q(860, 1380)], radius=int(10 * S), fill=C["white"], outline=INK, width=int(8 * S))
    d.rectangle([Q(260, 600), Q(820, 1240)], fill=(110, 150, 200), outline=INK, width=int(5 * S))
    d.rounded_rectangle([Q(450, 1040), Q(630, 1240)], radius=int(30 * S), fill=C["finn"], outline=INK, width=int(6 * S))
    x, y, r = 540, 900, 120
    d.ellipse([Q(x - r, y - r), Q(x + r, y + r)], fill=SKIN, outline=INK, width=int(9 * S))
    for kk in (-40, 0, 40): ln(d, (x + kk, y - r + 4), (x + kk * 1.4 + 14, y - r - 50), w=9)
    s = r / 44
    for dx in (-15, 15): d.ellipse([Q(x + dx * s - 14, y - 9 * s - 14), Q(x + dx * s + 14, y - 9 * s + 14)], fill=INK)
    d.chord([Q(x - 60, y + 10), Q(x + 60, y + 90)], 0, 180, fill=INK)  # the biggest grin
    d.rectangle([Q(x - 50, y + 50), Q(x + 50, y + 64)], fill=C["white"])  # teeth
    d.rectangle([Q(x + 2, y + 48), Q(x + 22, y + 66)], fill=INK)  # the gap
    d.text(Q(540, 1310), "Class 1B", font=font("Bold", 46), fill=INK, anchor="mm")

def bedtime(d, t):
    night_bg(d, door_light=True)
    finn_bed(d, t, sleep=t > 2.0)
    if t < 2.0: tooth(d, 250, 1160, size=0.9)  # going under the pillow
    if int(t * 2) % 2 == 0 and t > 2.4: d.text(Q(400, 1000), "z z z", font=font("ExtraBold", 44), fill=(230, 230, 240), anchor="mm")

def sneak(who):
    """One parent tiptoeing in with a coin, finger on the lips. The other never knows."""
    def draw(d, t):
        night_bg(d)
        finn_bed(d, t)
        k = ease(t / 2.4)
        x = 900 - 380 * k
        tip = walk(t, speed=3.5, amp=12) if k < 1 else {}
        p = person(d, (x, 1330), who, mood="worried", flip=-1, pose={**tip, "ls": 120, "le": 60, "rs": -30, "re": -40})
        coin(d, p["l"][0], p["l"][1], r=16)
        hx, hy = p["head"]
        ln(d, (hx - 8, hy + 4), (hx - 8, hy + 30), w=6)  # shh
        if int(t * 2) % 2 == 0: d.text(Q(400, 1000), "z z z", font=font("ExtraBold", 44), fill=(230, 230, 240), anchor="mm")
        if who == "lena":  # a coin is already under the pillow; she doesn't see it in the dark
            pass
    return draw

def doorway(talk=None):
    """The bump: Dad on his way out, Mum on her way in, nose to nose in the dark doorway. Biscuit watches."""
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, 1350)], fill=DARK)
        d.rectangle([Q(0, 1350), Q(W, H)], fill=FLOOR_DARK)
        d.rectangle([Q(260, 540), Q(820, 1350)], fill=(64, 62, 92), outline=INK, width=int(8 * S))  # the dark doorway
        d.rectangle([Q(230, 510), Q(850, 545)], fill=(110, 84, 64), outline=INK, width=int(5 * S))
        bump = talk is None and 0.6 < t < 1.0
        k = ease(t / 0.6) if talk is None else 1.0
        rx, lx = 220 + 170 * k, 860 - 170 * k
        r = person(d, (rx, 1330), "rob", mood="surprised" if talk != "rob" else "worried", pose={"ls": 60, "le": 40})
        l = person(d, (lx, 1330), "lena", mood="surprised" if talk != "lena" else "annoyed", flip=-1, pose={"ls": 60, "le": 40})
        coin(d, r["l"][0], r["l"][1], r=14); coin(d, l["l"][0], l["l"][1], r=14)
        if bump or (talk is None and t >= 1.0):
            for a in range(5):
                ang = a * 1.26 + 0.3
                cx, cy = 540, 1000
                ln(d, (cx + 40 * math.cos(ang), cy + 40 * math.sin(ang)), (cx + 75 * math.cos(ang), cy + 75 * math.sin(ang)), w=6, fill=COIN)
        if talk == "rob": d.text(Q(rx, 760), "psst", font=font("Bold", 40), fill=(220, 220, 240), anchor="mm")
        if talk == "lena": d.text(Q(lx, 760), "psst", font=font("Bold", 40), fill=(220, 220, 240), anchor="mm")
        dog(d, 880, 1600, flip=-1, sleep=talk == "dog" and t > 2.0)
        if talk == "dog": d.text(Q(780, 1440), "...", font=font("ExtraBold", 60), fill=(230, 230, 240), anchor="mm")
    return draw

def morning(talk=False):
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, 1350)], fill=(236, 240, 228))
        d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
        d.rounded_rectangle([Q(120, 300), Q(380, 600)], radius=int(10 * S), fill=C["sky"], outline=INK, width=int(7 * S))
        ln(d, (250, 300), (250, 600), w=6); ln(d, (120, 450), (380, 450), w=6)
        d.ellipse([Q(290, 330), Q(350, 390)], fill=(255, 220, 120))
        d.rectangle([Q(700, 640), Q(1060, 1350)], fill=(250, 236, 200), outline=INK, width=int(6 * S))  # open door
        if talk:
            finn_bed(d, t, sleep=False, sit=True, coins=2)
            f = (260, 975)
            for k in range(2): coin(d, 200 + k * 120, 1080 - 30 * abs(math.sin(t * 3 + k)), r=22)
            # Mum and Dad in the doorway, looking at each other
            person(d, (800, 1330), "rob", mood="happy" if t > 1.6 else "neutral", pose={"ls": 18, "le": 8})
            person(d, (960, 1330), "lena", mood="happy" if t > 1.6 else "neutral", flip=-1)
        else:
            finn_bed(d, t, sleep=t < 0.8, sit=t >= 0.8, coins=2, mood="surprised")
    return draw

def fridge(d, t):
    """The end: the gap photo on the fridge, with the two coins taped next to it."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=C["wall"])
    for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=C["wall2"])
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    d.rounded_rectangle([Q(260, 260), Q(820, 1400)], radius=int(26 * S), fill=(236, 240, 244), outline=INK, width=int(8 * S))
    ln(d, (260, 640), (820, 640), w=7); ln(d, (300, 480), (300, 580), w=10); ln(d, (300, 720), (300, 860), w=10)
    # the photo
    d.rectangle([Q(390, 700), Q(700, 1060)], fill=C["white"], outline=INK, width=int(5 * S))
    d.rectangle([Q(410, 720), Q(680, 1000)], fill=(110, 150, 200))
    kid_head(d, 545, 850, "happy", r=70, gap=False)
    d.rectangle([Q(551, 864), Q(565, 876)], fill=SKIN)
    d.rounded_rectangle([Q(500, 920), Q(590, 1000)], radius=int(16 * S), fill=C["finn"], outline=INK, width=int(4 * S))
    d.ellipse([Q(530, 680), Q(560, 710)], fill=C["red"], outline=INK, width=int(3 * S))  # magnet
    coin(d, 470, 1110, r=26); coin(d, 540, 1110, r=26)
    d.rectangle([Q(450, 1095), Q(560, 1108)], fill=(240, 240, 220, 200))  # tape
    d.text(Q(620, 1110), "x2", font=font("ExtraBold", 40), fill=INK, anchor="lm")
    if t > 1.0:
        f = person(d, (900, 1400), "finn", mood="happy", scale=0.62, flip=-1, pose={"ls": 130, "le": 20})
    dog(d, 160, 1620, flip=1, sleep=t > 3.0)

SHOTS = [
    ([], 2.0, title_card(10, "The Lost Tooth"), None),
    (["n1"], 0.5, wobble, lambda t: (540, 1080, 2.3)),
    (["n2"], 0.4, wobble, lambda t: (540, 1150, 1.45)),
    (["n3"], 0.3, toast(), lambda t: (520, 1050, 1.3)),
    (["f1"], 0.3, toast("finn"), lambda t: (520, 1120, 1.8)),
    (["l1"], 0.3, toast("lena"), lambda t: (320, 1050, 1.6)),
    (["m1"], 0.4, toast("mia"), lambda t: (720, 1080, 1.6)),
    (["n4"], 0.6, school_photo, lambda t: (520, 1120, 1.6)),
    ([], 1.6, the_photo, lambda t: (540, 960, 1.1 + 0.05 * t)),
    (["n5"], 0.4, bedtime, lambda t: (420, 1100, 1.5)),
    (["n6"], 0.4, sneak("rob"), lambda t: (520, 1060, 1.35)),
    (["n7"], 0.4, sneak("lena"), lambda t: (520, 1060, 1.35)),
    (["n8"], 0.5, doorway(), lambda t: (540, 1050, 1.35)),
    (["r1"], 0.2, doorway("rob"), lambda t: (430, 1000, 1.7)),
    (["l2"], 0.3, doorway("lena"), lambda t: (650, 1000, 1.7)),
    (["n9"], 0.8, doorway("dog"), lambda t: (700, 1200, 1.4)),
    (["n10"], 0.4, morning(), lambda t: (420, 1050, 1.5)),
    (["f2"], 0.8, morning(talk=True), lambda t: (560, 1050, 1.3)),
    (["n11"], 1.8, fridge, lambda t: (560, 1000, 1.2 + 0.03 * t)),
]

def cues(st):
    # No laugh track, no music: the snore while he sleeps, a creaky door when they sneak, the birds in the morning.
    return [(sfx("snore"), st[9] + 2.4, 0.3), (sfx("doors"), st[10] + 0.2, 0.3), (sfx("birds"), st[16], 0.35)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s1e10.mp4")
