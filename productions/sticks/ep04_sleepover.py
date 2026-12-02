"""The Sticks S1E4 'The First Sleepover' (series bible, 30 Nov; made 2 Dec).
Special moment: Finn's first night away from home, at his friend Leo's. Big and brave when he leaves.
Turn: at ten o'clock he asks Leo's mum to call home "just to say goodnight". Dad answers before the first ring is over,
and drives through town in his pyjamas (and his good cap).
Payoff (Finn, half asleep in the car): "I wasn't scared, Dad. I thought you'd miss me." Dad: "...Yeah. I did."
Mum later: Dad had been sitting next to the phone since eight o'clock, with his car keys.
Meaning: growing up is hard. Mum didn't say for who.
No laugh track (Jarne, 1 Dec)."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *

DIR = "/tmp/claude-0/sticks/e4"
C["leo"] = (90, 170, 200)
NIGHT = (34, 40, 70)

LINES = [
    ("n1", "N", "The first time I slept somewhere else, I was the bravest person in our house. For about three hours."),
    ("n2", "N", "My friend Leo asked me to sleep over. I said yes before Mum could say anything."),
    ("l1", "LENA", "Toothbrush. Pyjamas. Teddy."),
    ("f1", "FINN", "I don't need Teddy. I'm big now."),
    ("n3", "N", "Mum put Teddy in my bag anyway. Under the socks."),
    ("r1", "ROB", "Have fun, champ. Don't worry about us. We'll be fine."),
    ("m1", "MIA", "Finally. A quiet house."),
    ("n4", "N", "At Leo's house we had pizza, and a pillow fort, and a scary movie. The scary movie was a mistake."),
    ("n5", "N", "At ten o'clock, Leo was asleep. And Leo's house made noises our house doesn't make."),
    ("n6", "N", "So I asked Leo's mum to call home. Just to say goodnight."),
    ("n7", "N", "Dad answered before the first ring was even finished."),
    ("r2", "ROB", "I'm coming."),
    ("n8", "N", "He drove through the whole town in his pyjamas. And his good cap."),
    ("f2", "FINN", "I wasn't scared, Dad. I thought you'd miss me."),
    ("r3", "ROB", "Yeah. I did."),
    ("n9", "N", "Mum told me later: Dad had been sitting next to the phone since eight o'clock. With his car keys."),
    ("n10", "N", "Mum says growing up is hard. She didn't say for who."),
]

def bag(d, x, y, open_=True, t=0.0):
    d.rounded_rectangle([Q(x - 90, y - 70), Q(x + 90, y + 40)], radius=int(16 * S), fill=(120, 90, 180), outline=INK, width=int(6 * S))
    d.arc([Q(x - 50, y - 120), Q(x + 50, y - 40)], 180, 360, fill=INK, width=int(7 * S))
    if open_:  # teddy's ears peeking out from under the socks
        for dx in (-22, 22): d.ellipse([Q(x + dx - 16, y - 96), Q(x + dx + 16, y - 64)], fill=(176, 130, 86), outline=INK, width=int(4 * S))
        d.ellipse([Q(x - 30, y - 90), Q(x + 30, y - 50)], fill=(176, 130, 86), outline=INK, width=int(4 * S))
        d.rounded_rectangle([Q(x - 70, y - 72), Q(x + 70, y - 48)], radius=int(8 * S), fill=(240, 240, 240), outline=INK, width=int(4 * S))

def leaving(focus=None):
    """The front hall: Finn with his bag at the door, the family seeing him off."""
    def draw(d, t):
        hallway(d, t)
        person(d, (230, 1300), "rob", mood="happy", pose={"ls": 140 if focus == "rob" else 18, "le": 30 if focus == "rob" else 8})
        person(d, (420, 1300), "lena", mood="neutral" if focus != "lena" else "happy", pose={"ls": 80, "le": 60} if focus == "lena" else None)
        person(d, (590, 1320), "mia", mood="annoyed" if focus == "mia" else "neutral", scale=0.9, flip=-1)
        f = person(d, (760, 1360), "finn", mood="happy", scale=0.62, flip=-1, pose={"ls": 20, "le": 10})
        bag(d, f["l"][0] - 10, f["l"][1] + 60, open_=focus in ("lena", "teddy"), t=t)
        dog(d, 120, 1560, flip=1)
    return draw

def pillow_fort(scary=False, asleep=False):
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, 1350)], fill=(58, 60, 92) if scary or asleep else (232, 220, 200))
        d.rectangle([Q(0, 1350), Q(W, H)], fill=(110, 90, 80) if scary or asleep else C["floor"])
        # the TV and its flickering glow
        glow = (140, 170, 230) if int(t * 6) % 2 else (110, 140, 200)
        d.rounded_rectangle([Q(700, 820), Q(1000, 1020)], radius=int(10 * S), fill=glow if scary else (40, 40, 50), outline=INK, width=int(7 * S))
        if scary: d.text(Q(850, 920), "BOO", font=font("ExtraBold", 54), fill=(250, 250, 250), anchor="mm")
        # the pillow fort: a blanket over two chairs
        d.polygon([Q(80, 1360), Q(160, 1060), Q(560, 1040), Q(640, 1360)], fill=(220, 120, 110), outline=INK)
        for x in range(120, 620, 70): ln(d, (x, 1360), (x + 20, 1080), w=3, fill=(240, 160, 150))
        d.rectangle([Q(220, 1180), Q(500, 1360)], fill=(40, 34, 50))  # the opening
        # Finn and Leo inside, heads only
        for who, x, mood in (("leo", 300, "happy" if not asleep else "tired"), ("finn", 420, "worried" if (scary or asleep) else "happy")):
            r = 34
            d.ellipse([Q(x - r, 1250 - r), Q(x + r, 1250 + r)], fill=SKIN, outline=INK, width=int(6 * S))
            if who == "finn":
                for kk in (-12, 0, 12): ln(d, (x + kk, 1250 - r + 2), (x + kk * 1.4 + 5, 1250 - r - 18), w=5)
            else:
                d.chord([Q(x - r - 2, 1250 - r - 4), Q(x + r + 2, 1250 + r * 0.1)], 180, 360, fill=(90, 60, 40))
            face(d, (x, 1250), r, mood)
        if asleep and int(t * 2) % 2 == 0:
            d.text(Q(250, 1150), "z z z", font=font("ExtraBold", 44), fill=(230, 230, 240), anchor="mm")
        if not scary and not asleep:  # pizza box
            d.rectangle([Q(660, 1440), Q(900, 1480)], fill=(214, 184, 140), outline=INK, width=int(5 * S))
        if asleep:  # the house's noises
            for k, word in enumerate(("creak", "drip", "tick")):
                if t > 0.6 * k: d.text(Q(760 + 60 * k, 560 + 140 * k), word, font=font("Bold", 40), fill=(220, 220, 240), anchor="mm")
    return draw

def phone_call(d, t):
    """Home, ten o'clock: Dad in his pyjamas, already holding the phone."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=(70, 66, 90))
    d.rectangle([Q(0, 1350), Q(W, H)], fill=(120, 96, 76))
    d.rounded_rectangle([Q(120, 200), Q(320, 300)], radius=int(14 * S), fill=C["white"], outline=INK, width=int(5 * S))
    d.text(Q(220, 250), "10:00", font=font("ExtraBold", 54), fill=INK, anchor="mm")
    # a lamp and a small table with the phone base
    d.rectangle([Q(560, 1100), Q(780, 1130)], fill=C["wood"], outline=INK, width=int(5 * S))
    ln(d, (600, 1130), (600, 1340), w=8); ln(d, (740, 1130), (740, 1340), w=8)
    d.polygon([Q(640, 920), Q(720, 920), Q(750, 1010), Q(610, 1010)], fill=(250, 220, 140), outline=INK)
    ln(d, (680, 1010), (680, 1100), w=6)
    r = person(d, (430, 1300), "rob", mood="worried" if t < 1.2 else "neutral", pose={"ls": 150, "le": 40})
    hx, hy = r["head"]
    d.rounded_rectangle([Q(r["l"][0] - 12, r["l"][1] - 50), Q(r["l"][0] + 12, r["l"][1] + 6)], radius=int(5 * S), fill=INK)
    # pyjama stripes on the shirt
    for k in range(4): ln(d, (400, 1170 + k * 32), (460, 1170 + k * 32), w=5, fill=(250, 220, 190))
    if t < 0.8:
        for k in range(3): d.arc([Q(r["l"][0] - 40 - k * 18, r["l"][1] - 80 - k * 18), Q(r["l"][0] + 40 + k * 18, r["l"][1] + 10 + k * 18)], 300, 360, fill=(250, 240, 200), width=int(4 * S))

def night_drive(talk=False):
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, 1100)], fill=NIGHT)
        for i in range(30):
            x = (i * 137) % W; y = (i * 89) % 600
            d.ellipse([Q(x - 3, y - 3), Q(x + 3, y + 3)], fill=(240, 240, 200))
        d.ellipse([Q(820, 120), Q(940, 240)], fill=(250, 240, 200))
        for i, x in enumerate((60, 420, 780)):
            d.rectangle([Q(x, 620), Q(x + 300, 1100)], fill=(60, 64, 96), outline=INK, width=int(5 * S))
            d.polygon([Q(x - 20, 630), Q(x + 150, 470), Q(x + 320, 630)], fill=(80, 60, 80), outline=INK)
            if i != 1: d.rounded_rectangle([Q(x + 40, 720), Q(x + 120, 800)], radius=int(6 * S), fill=(250, 220, 120), outline=INK, width=int(4 * S))
        d.rectangle([Q(0, 1100), Q(W, H)], fill=(70, 72, 80))
        off = (t * 300) % 240
        for x in range(-240, W + 240, 240): d.rectangle([Q(x - off, 1460), Q(x - off + 140, 1476)], fill=(220, 220, 220))
        cx, cy = 540, 1280
        d.rounded_rectangle([Q(cx - 420, cy - 120), Q(cx + 420, cy + 80)], radius=int(60 * S), fill=(230, 80, 70), outline=INK, width=int(7 * S))
        d.rounded_rectangle([Q(cx - 300, cy - 300), Q(cx + 260, cy - 110)], radius=int(70 * S), fill=(230, 80, 70), outline=INK, width=int(7 * S))
        d.rounded_rectangle([Q(cx - 270, cy - 270), Q(cx - 30, cy - 120)], radius=int(40 * S), fill=(90, 100, 140), outline=INK, width=int(5 * S))
        d.rounded_rectangle([Q(cx, cy - 270), Q(cx + 230, cy - 120)], radius=int(40 * S), fill=(90, 100, 140), outline=INK, width=int(5 * S))
        for wx in (cx - 250, cx + 250):
            d.ellipse([Q(wx - 80, cy + 10), Q(wx + 80, cy + 170)], fill=INK); d.ellipse([Q(wx - 36, cy + 54), Q(wx + 36, cy + 126)], fill=(200, 200, 200))
        # Dad driving (cap), Finn in the back with Teddy, eyes half shut
        hx, hy, r = cx + 130, cy - 175, 30
        d.ellipse([Q(hx - r, hy - r), Q(hx + r, hy + r)], fill=SKIN, outline=INK, width=int(5 * S))
        d.chord([Q(hx - r - 2, hy - r - 4), Q(hx + r + 2, hy + r * 0.2)], 180, 360, fill=C["rob"], outline=INK, width=int(4 * S))
        face(d, (hx, hy), r, "happy" if talk and t > 1.0 else "neutral", flip=-1 if talk else 1)
        fx, fy, fr = cx - 150, cy - 160, 26
        d.ellipse([Q(fx - fr, fy - fr), Q(fx + fr, fy + fr)], fill=SKIN, outline=INK, width=int(5 * S))
        for kk in (-9, 0, 9): ln(d, (fx + kk, fy - fr + 2), (fx + kk + 4, fy - fr - 14), w=4)
        face(d, (fx, fy), fr, "tired")
        d.ellipse([Q(fx + 18, fy + 6), Q(fx + 50, fy + 38)], fill=(176, 130, 86), outline=INK, width=int(3 * S))  # Teddy
    return draw

def waiting_at_home(d, t):
    """Mum's side of the story: the chair by the phone, the keys, Biscuit at the door."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=(70, 66, 90))
    d.rectangle([Q(0, 1350), Q(W, H)], fill=(120, 96, 76))
    d.rounded_rectangle([Q(120, 200), Q(320, 300)], radius=int(14 * S), fill=C["white"], outline=INK, width=int(5 * S))
    d.text(Q(220, 250), "8:00" if t < 1.6 else "9:00" if t < 3.2 else "10:00", font=font("ExtraBold", 54), fill=INK, anchor="mm")
    # the armchair
    d.rounded_rectangle([Q(300, 1080), Q(620, 1300)], radius=int(30 * S), fill=(150, 110, 90), outline=INK, width=int(7 * S))
    d.rounded_rectangle([Q(330, 960), Q(590, 1120)], radius=int(30 * S), fill=(170, 126, 104), outline=INK, width=int(7 * S))
    person(d, (460, 1180), "rob", mood="worried", pose={"lh": 95, "lk": -95, "rh": 85, "rk": -85, "ls": 60, "le": 70})
    d.rectangle([Q(660, 1100), Q(820, 1125)], fill=C["wood"], outline=INK, width=int(5 * S))
    d.rounded_rectangle([Q(700, 1060), Q(740, 1100)], radius=int(5 * S), fill=INK)  # the phone
    ln(d, (770, 1090), (790, 1060), w=5, fill=(230, 200, 90)); d.ellipse([Q(776, 1040), Q(806, 1070)], outline=(230, 200, 90), width=int(5 * S))  # keys
    dog(d, 880, 1560, flip=-1, sleep=True)
    person(d, (900, 1330), "lena", mood="happy", flip=-1)

def bed_end(d, t):
    """Home: Finn asleep in his own bed, Teddy out of the bag; Dad in the doorway."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=(60, 58, 86))
    d.rectangle([Q(0, 1350), Q(W, H)], fill=(110, 90, 76))
    d.rounded_rectangle([Q(120, 1120), Q(700, 1300)], radius=int(20 * S), fill=(240, 236, 226), outline=INK, width=int(7 * S))
    d.rounded_rectangle([Q(120, 1080), Q(220, 1300)], radius=int(16 * S), fill=C["wood"], outline=INK, width=int(6 * S))
    d.rounded_rectangle([Q(160, 1060), Q(330, 1150)], radius=int(30 * S), fill=C["white"], outline=INK, width=int(5 * S))
    fx, fy, fr = 270, 1080, 30
    d.ellipse([Q(fx - fr, fy - fr), Q(fx + fr, fy + fr)], fill=SKIN, outline=INK, width=int(5 * S))
    for kk in (-10, 0, 10): ln(d, (fx + kk, fy - fr + 2), (fx + kk + 4, fy - fr - 16), w=5)
    for dx in (-10, 10): ln(d, (fx + dx - 6, fy - 6), (fx + dx + 6, fy - 6), w=4)  # closed eyes
    d.rounded_rectangle([Q(240, 1110), Q(680, 1180)], radius=int(20 * S), fill=C["finn"], outline=INK, width=int(5 * S))  # blanket
    d.ellipse([Q(330, 1060), Q(390, 1120)], fill=(176, 130, 86), outline=INK, width=int(4 * S))  # Teddy
    d.rectangle([Q(820, 700), Q(1000, 1350)], fill=(250, 220, 140))  # the lit doorway
    person(d, (910, 1330), "rob", mood="happy", flip=-1)
    if int(t * 2) % 2 == 0: d.text(Q(420, 980), "z z z", font=font("ExtraBold", 44), fill=(230, 230, 240), anchor="mm")

SHOTS = [
    ([], 2.0, title_card(4, "The First Sleepover"), None),
    (["n1"], 0.5, leaving(), lambda t: (470, 1150, 1.35)),
    (["n2"], 0.3, leaving(), lambda t: (720, 1150, 1.6)),
    (["l1"], 0.3, leaving("lena"), lambda t: (520, 1100, 1.5)),
    (["f1"], 0.4, leaving("lena"), lambda t: (740, 1200, 1.8)),
    (["n3"], 0.5, leaving("teddy"), lambda t: (740, 1350, 2.0)),
    (["r1"], 0.4, leaving("rob"), lambda t: (300, 1050, 1.6)),
    (["m1"], 0.6, leaving("mia"), lambda t: (590, 1050, 1.7)),
    (["n4"], 0.6, pillow_fort(scary=False), lambda t: (540, 1150, 1.5)),
    (["n5"], 0.8, pillow_fort(asleep=True), lambda t: (540, 1050, 1.5)),
    (["n6"], 0.4, pillow_fort(asleep=True), lambda t: (380, 1240, 2.2)),
    (["n7"], 0.3, phone_call, lambda t: (500, 1100, 1.4)),
    (["r2"], 0.6, phone_call, lambda t: (450, 1050, 1.9)),
    (["n8"], 0.5, night_drive(), lambda t: (540, 1150, 1.2)),
    (["f2"], 0.5, night_drive(), lambda t: (430, 1130, 2.6)),
    (["r3"], 0.9, night_drive(talk=True), lambda t: (620, 1130, 2.6)),
    (["n9"], 0.8, waiting_at_home, lambda t: (600, 1180, 1.5)),
    (["n10"], 1.8, bed_end, lambda t: (590, 1150, 1.25 + 0.03 * t)),
]

def cues(st):
    # No laugh track: a door at the start, the phone ringing, the car, the door at home.
    return [(sfx("doors"), st[1] + 0.3, 0.45), (sfx("tick"), st[9], 0.25), (sfx("keys"), st[16], 0.4), (sfx("snore"), st[17] + 1.0, 0.35)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s1e4.mp4")
