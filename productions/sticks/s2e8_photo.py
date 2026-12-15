"""The Sticks S2E8 'We took 47 photos for one family picture.' (made 16 Dec; IDEAS_season2.md idea 7).
Special moment: on holiday at the beach, Dad wants one nice family picture. He puts his phone on a rock, presses the
timer and runs ("Everybody smile! Three, two, one!"). Photo one: Dad isn't there yet. Photo nine: Mia is looking at her
phone ("What? I was smiling. At my phone."). Photo twenty: Biscuit is eating a sandwich, somebody else's. Photo thirty-one:
Finn's eyes are closed ("I didn't blink! The camera blinked!"). Photo forty-six: a seagull. Mum: "Rob. Last one. Please."
Then Biscuit chases the seagull, Dad falls over in the sand, and everybody laughs. Photo forty-seven is blurry, nobody is
looking, everybody is laughing. It is on the fridge now; Mum says it's the best one.
Meaning (Finn): the best picture isn't the one where everybody looks nice. It's the one where everybody's laughing.
Characters as in the bible: Rob wants to be the dad who gets it right (and will not give up), Lena sees it all and
says one dry line, Mia lives behind her phone, Finn is six and blames the camera, Biscuit is silent and his reaction is
the joke.
Season 2 rules (14 Dec): the moment belongs to the child; first spoken line is the event itself. Opening A/B test (16 Dec,
alternating so each group gets four): this episode KEEPS the 2 s title card (2, 4, 6, 8 keep it; 1, 3, 5, 7 start on the
scene).
No laugh track, no music (Jarne, 1 Dec): the family laughs in the picture only; the camera click is a small sound effect."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *
from PIL import ImageFilter

DIR = "/tmp/claude-0/sticks/s2e8"
SEA, SEA2, SAND, SAND2 = (80, 160, 220), (60, 136, 200), (242, 216, 160), (226, 196, 136)
ROCK, GULL_GREY, BEAK, TABLE = (140, 140, 150), (180, 184, 192), (250, 190, 60), (120, 92, 72)
BREAD, HAM = (240, 210, 150), (236, 150, 150)

LINES = [
    ("n1", "N", "We took forty-seven photos for one family picture. On holiday. At the beach."),
    ("n2", "N", "Dad put his phone on a rock. He pressed the timer. Then he ran."),
    ("r1", "ROB", "Everybody smile! Three, two, one!"),
    ("n3", "N", "Photo one. Dad wasn't there yet."),
    ("n4", "N", "Photo nine. Mia was looking at her phone."),
    ("m1", "MIA", "What? I was smiling. At my phone."),
    ("n5", "N", "Photo twenty. Biscuit was eating a sandwich. Somebody else's sandwich."),
    ("n6", "N", "Photo thirty-one. My eyes were closed."),
    ("f1", "FINN", "I didn't blink! The camera blinked!"),
    ("n7", "N", "Photo forty-six. A seagull."),
    ("l1", "LENA", "Rob. Last one. Please."),
    ("n8", "N", "Then Biscuit chased the seagull. Dad fell over. And everybody laughed."),
    ("n9", "N", "Photo forty-seven was blurry. Nobody was looking. We were all laughing."),
    ("n10", "N", "It's on our fridge now. Mum says it's the best one."),
    ("n11", "N", "The best picture isn't the one where everybody looks nice. It's the one where everybody's laughing."),
]
NATURAL = {
    "n1": [("We took forty-seven photos for one family picture.", 0.95, 0.3), ("On holiday.", 0.95, 0.15), ("At the beach.", 0.95, 0)],
    "n2": [("Dad put his phone on a rock.", 1.0, 0.2), ("He pressed the timer.", 1.0, 0.2), ("Then he ran.", 1.1, 0)],
    "n3": [("Photo one.", 0.95, 0.25), ("Dad wasn't there yet.", 0.95, 0)],
    "n4": [("Photo nine.", 0.95, 0.25), ("Mia was looking at her phone.", 1.0, 0)],
    "n5": [("Photo twenty.", 0.95, 0.25), ("Biscuit was eating a sandwich.", 1.0, 0.3), ("Somebody else's sandwich.", 0.92, 0)],
    "n6": [("Photo thirty-one.", 0.95, 0.25), ("My eyes were closed.", 0.9, 0)],
    "f1": [("I didn't blink!", 1.0, 0.25), ("The camera blinked!", 1.0, 0)],
    "n7": [("Photo forty-six.", 0.95, 0.4), ("A seagull.", 0.85, 0)],
    "n8": [("Then Biscuit chased the seagull.", 1.05, 0.2), ("Dad fell over.", 1.0, 0.25), ("And everybody laughed.", 0.95, 0)],
    "n9": [("Photo forty-seven was blurry.", 0.95, 0.25), ("Nobody was looking.", 0.95, 0.2), ("We were all laughing.", 0.9, 0)],
    "n10": [("It's on our fridge now.", 1.0, 0.25), ("Mum says it's the best one.", 0.95, 0)],
    "n11": [("The best picture isn't the one where everybody looks nice.", 0.9, 0.4), ("It's the one where everybody's laughing.", 0.88, 0)],
}

# ---------- the beach ----------

def beach(d, t=0.0):
    d.rectangle([Q(0, 0), Q(W, 900)], fill=C["sky"])
    d.ellipse([Q(800, 180), Q(940, 320)], fill=(255, 222, 120))
    for cx, cy in ((200, 300), (560, 220)):
        for dx, r in ((-50, 46), (0, 64), (56, 44)): d.ellipse([Q(cx + dx - r, cy - r), Q(cx + dx + r, cy + r)], fill=C["white"])
    d.rectangle([Q(0, 900), Q(W, 1120)], fill=SEA)
    for i in range(8):
        x = (i * 160 + t * 30) % (W + 160) - 80
        d.arc([Q(x - 50, 960 + (i % 3) * 50), Q(x + 50, 1000 + (i % 3) * 50)], 200, 340, fill=C["white"], width=int(5 * S))
    d.rectangle([Q(0, 1120), Q(W, H)], fill=SAND)
    for i in range(30):
        x, y = (i * 137) % W, 1160 + (i * 211) % 700
        d.ellipse([Q(x - 5, y - 3), Q(x + 5, y + 3)], fill=SAND2)
    # the parasol
    ln(d, (110, 1120), (150, 1480), w=8, fill=C["wood"])
    d.chord([Q(-60, 1020), Q(280, 1240)], 180, 360, fill=C["red"], outline=INK, width=int(6 * S))

def rock(d, x=900, y=1480, phone=True):
    d.polygon([Q(x - 110, y), Q(x - 90, y - 70), Q(x - 20, y - 100), Q(x + 70, y - 80), Q(x + 110, y)], fill=ROCK, outline=INK)
    if phone:
        d.rounded_rectangle([Q(x - 22, y - 160), Q(x + 22, y - 90)], radius=int(6 * S), fill=INK)
        d.ellipse([Q(x - 8, y - 150), Q(x + 8, y - 134)], fill=(120, 190, 240))

def gull(d, x, y, s=1.0, flap=None):
    """A seagull: white, grey wings, yellow beak, one black eye. flap = wing angle in time, None = wings folded."""
    d.ellipse([Q(x - 60 * s, y - 30 * s), Q(x + 50 * s, y + 30 * s)], fill=C["white"], outline=INK, width=int(max(3, 4 * s) * S))
    d.ellipse([Q(x + 20 * s, y - 70 * s), Q(x + 80 * s, y - 10 * s)], fill=C["white"], outline=INK, width=int(max(3, 4 * s) * S))
    d.polygon([Q(x + 76 * s, y - 46 * s), Q(x + 116 * s, y - 38 * s), Q(x + 76 * s, y - 30 * s)], fill=BEAK, outline=INK)
    d.ellipse([Q(x + 52 * s, y - 54 * s), Q(x + 64 * s, y - 42 * s)], fill=INK)
    if flap is None:
        d.polygon([Q(x - 40 * s, y - 16 * s), Q(x + 20 * s, y - 14 * s), Q(x - 10 * s, y + 14 * s)], fill=GULL_GREY, outline=INK)
        for dx in (-10, 10): ln(d, (x + dx * s, y + 28 * s), (x + dx * s, y + 60 * s), w=5 * s, fill=BEAK)
    else:
        a = math.sin(flap * 10) * 50 * s
        for side in (-1, 1):
            d.polygon([Q(x - 20 * s, y - 10 * s), Q(x + 20 * s, y - 10 * s), Q(x - 10 * s, y - 10 * s - (90 * s + a) * side ** 2)], fill=GULL_GREY, outline=INK)

def sandwich(d, x, y, s=1.0):
    d.polygon([Q(x - 30 * s, y), Q(x + 30 * s, y), Q(x, y - 40 * s)], fill=BREAD, outline=INK)
    ln(d, (x - 26 * s, y - 6 * s), (x + 26 * s, y - 6 * s), w=6 * s, fill=HAM)

def closed_eyes(d, head, scale=0.62, flip=1):
    """Finn's eyes shut tight (over the face that person() drew)."""
    hx, hy = head; r = 44 * (1.0 if scale >= 0.9 else 1.05); s = r / 44
    ex = hx + 6 * flip * s
    for dx in (-15, 15):
        d.ellipse([Q(ex + dx * s - 8 * s, hy - 9 * s - 8 * s), Q(ex + dx * s + 8 * s, hy - 9 * s + 8 * s)], fill=SKIN)
        d.arc([Q(ex + dx * s - 7 * s, hy - 15 * s), Q(ex + dx * s + 7 * s, hy - 3 * s)], 200, 340, fill=INK, width=int(4 * S))

def lineup(d, t, rob="here", mia_phone=False, sandwich_dog=False, finn_shut=False, all_laugh=False, moods=None):
    """The family in a row on the sand, smiling for the phone. rob: here | gone | running | rock | sitting."""
    mood = moods or {}
    hap = "happy"
    if rob == "here":
        person(d, (260, 1350), "rob", mood=mood.get("rob", hap), pose={"ls": 30, "rs": -60, "re": -60})
    elif rob == "running":
        k = min(1.0, t / 1.6)
        person(d, (900 - 640 * ease(k), 1350), "rob", mood=mood.get("rob", "surprised"), flip=-1, pose={"ls": 60, "le": 40, **(walk(t, 12, 30) if k < 1 else {})})
    elif rob == "rock":
        person(d, (880, 1400), "rob", mood=mood.get("rob", "neutral"), flip=1, pose={"lh": 60, "lk": -150, "rh": 50, "rk": -140, "ls": 70, "le": 10})
    elif rob == "sitting":
        person(d, (250, 1500), "rob", mood="happy", pose={"lh": 85, "lk": 5, "rh": 95, "rk": -5, "ls": 120, "le": 30, "rs": -120, "re": -30})
        lift = 160 * ease(t / 1.2)
        d.chord([Q(320 - 46, 1000 - lift), Q(320 + 46, 1060 - lift)], 180, 360, fill=C["rob"], outline=INK, width=int(5 * S))
    person(d, (420, 1350), "lena", mood=mood.get("lena", hap), pose={"ls": 20})
    m = person(d, (570, 1360), "mia", mood=mood.get("mia", hap), scale=0.9, flip=-1 if mia_phone else 1, pose={"ls": 150 if mia_phone else 20, "le": 40 if mia_phone else 0})
    if mia_phone:
        x, y = m["l"]; d.rounded_rectangle([Q(x - 16, y - 46), Q(x + 16, y + 6)], radius=int(6 * S), fill=INK)
    f = person(d, (700, 1400), "finn", mood=mood.get("finn", hap), scale=0.62, pose={"ls": 150 if all_laugh else 30, "le": 20, "rs": -150 if all_laugh else -30})
    if finn_shut: closed_eyes(d, f["head"])
    if sandwich_dog:
        dog(d, 840, 1520, flip=1)
        sandwich(d, 985, 1466, s=2.0)
    elif rob == "rock":
        dog(d, 470, 1540, flip=1)
    elif rob != "sitting":
        dog(d, 840, 1520, flip=1)

def snapshot(draw, t, box=(110, 760, 1010, 1660), size=(860, 856), blur=0):
    im, dd = canvas(); draw(dd, t)
    crop = im.crop(tuple(int(v * S) for v in box)).resize((int(size[0] * S), int(size[1] * S)), Image.BICUBIC)
    return crop.filter(ImageFilter.GaussianBlur(blur * S)) if blur else crop

def photo(n, scene, blur=0, box=(110, 760, 1010, 1660)):
    """One of the 47: the picture as a print on the holiday table, its number written under it, a flash when it is taken."""
    def draw(d, t):
        d.rectangle([Q(0, 0), Q(W, H)], fill=TABLE)
        for y in range(0, H, 120): d.line([Q(0, y), Q(W, y + 30)], fill=(108, 82, 64), width=int(4 * S))
        d.rounded_rectangle([Q(90, 190), Q(990, 1440)], radius=int(8 * S), fill=C["white"], outline=INK, width=int(6 * S))
        d._image.paste(snapshot(scene, t, box=box, blur=blur), (int(110 * S), int(210 * S)))
        d.rectangle([Q(110, 210), Q(970, 1066)], outline=INK, width=int(4 * S))
        d.text(Q(540, 1250), f"PHOTO {n}", font=font("ExtraBold", 92), fill=INK, anchor="mm")
        if t < 0.3:  # the flash fades out (never a hard white frame)
            im = d._image
            im.paste(Image.blend(im, Image.new("RGB", im.size, C["white"]), 0.85 * (1 - t / 0.3)), (0, 0))
    return draw

# ---------- scenes ----------

def posing(d, t):
    """The event: the family lined up on the beach, the photo counter running up to 47."""
    beach(d, t); rock(d, 940, 1600)
    lineup(d, t)
    n = min(47, 1 + int(t * 10))
    d.text(Q(540, 560), str(n), font=font("ExtraBold", 200), fill=C["white"], anchor="mm", stroke_width=int(9 * S), stroke_fill=INK)
    d.text(Q(540, 700), "PHOTO" if n == 1 else "PHOTOS", font=font("ExtraBold", 70), fill=C["white"], anchor="mm", stroke_width=int(6 * S), stroke_fill=INK)

def timer(d, t):
    """Dad at the rock pressing the timer, then running."""
    beach(d, t)
    rock(d, 990, 1480)
    lineup(d, t if t < 2.2 else t - 2.2, rob="rock" if t < 2.2 else "running")

def running(d, t):
    beach(d, t); rock(d, 940, 1600)
    lineup(d, t, rob="running")

def p1(d, t): beach(d, t); lineup(d, t, rob="gone", moods={"lena": "neutral"}); person(d, (1010, 1350), "rob", mood="surprised", flip=-1, pose={"ls": 60, "le": 40, **walk(0.3, 12, 30)})
def p9(d, t): beach(d, t); lineup(d, t, mia_phone=True)
def p20(d, t): beach(d, t); lineup(d, t, sandwich_dog=True)
def p31(d, t): beach(d, t); lineup(d, t, finn_shut=True)
def p46(d, t): beach(d, t); lineup(d, t); gull(d, 500, 1200, s=4.5)
def p47(d, t): beach(d, t); lineup(d, 1.0, rob="sitting", all_laugh=True); gull(d, 820, 760, s=1.2, flap=0.4); dog(d, 900, 1560, flip=1)

def mia_close(d, t):
    beach(d, t)
    m = person(d, (540, 1380), "mia", mood="happy", scale=0.9, pose={"ls": 150, "le": 40})
    x, y = m["l"]; d.rounded_rectangle([Q(x - 16, y - 46), Q(x + 16, y + 6)], radius=int(6 * S), fill=INK)
    d.rectangle([Q(x - 11, y - 40), Q(x + 11, y)], fill=(120, 190, 240))

def finn_close(d, t):
    beach(d, t); rock(d, 860, 1500)
    person(d, (480, 1420), "finn", mood="annoyed", scale=0.62, pose={"ls": 95, "le": 0})

def last_one(d, t):
    beach(d, t); rock(d, 990, 1480)
    lineup(d, t, rob="rock", moods={"lena": "tired", "mia": "tired", "finn": "tired"})

def chaos(d, t):
    """Biscuit after the seagull, Dad sitting in the sand with his cap in the air, everybody laughing."""
    beach(d, t)
    lineup(d, t, rob="sitting", all_laugh=True)
    up = ease(t / 2.0)
    gull(d, 820 + 100 * up, 1300 - 600 * up, s=1.2, flap=t)
    hop = abs(math.sin(t * 6)) * 30
    dog(d, 780 + 80 * up, 1560 - hop, flip=1)

def kitchen_fridge(d, t):
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=C["wall"])
    for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=C["wall2"])
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    d.rounded_rectangle([Q(540, 360), Q(900, 1360)], radius=int(20 * S), fill=(236, 240, 244), outline=INK, width=int(7 * S))
    ln(d, (540, 760), (900, 760), w=6); ln(d, (580, 820), (580, 960), w=8); ln(d, (580, 480), (580, 620), w=8)
    # the photo on the fridge, held by a magnet: blurry, everybody laughing
    d.rounded_rectangle([Q(630, 470), Q(860, 720)], radius=int(4 * S), fill=C["white"], outline=INK, width=int(4 * S))
    d._image.paste(snapshot(p47, 0.0, size=(200, 196), blur=3), (int(645 * S), int(485 * S)))
    d.ellipse([Q(730, 450), Q(760, 480)], fill=C["red"], outline=INK, width=int(3 * S))

def fridge(d, t):
    kitchen_fridge(d, t)
    person(d, (330, 1400), "lena", mood="happy", pose={"ls": 140, "le": 10})
    person(d, (180, 1440), "finn", mood="happy", scale=0.62, pose={"ls": 20})

def fridge_end(d, t):
    kitchen_fridge(d, t)
    person(d, (330, 1400), "lena", mood="happy", pose={"ls": 20})
    person(d, (180, 1440), "finn", mood="happy", scale=0.62, pose={"ls": 20})

SHOTS = [
    ([], 2.0, title_card(8, "The Family Photo"), None),
    (["n1"], 0.3, posing, lambda t: (540, 1150, 1.1)),
    (["n2"], 0.2, timer, lambda t: (600, 1250, 1.15)),
    (["r1"], 0.4, running, lambda t: (560, 1250, 1.15)),
    (["n3"], 0.4, photo(1, p1), None),
    (["n4"], 0.2, photo(9, p9), None),
    (["m1"], 0.4, mia_close, lambda t: (540, 1150, 1.5)),
    (["n5"], 0.4, photo(20, p20), None),
    (["n6"], 0.2, photo(31, p31, box=(430, 1000, 990, 1560)), None),
    (["f1"], 0.4, finn_close, lambda t: (560, 1250, 1.5)),
    (["n7"], 0.6, photo(46, p46), None),
    (["l1"], 0.4, last_one, lambda t: (600, 1250, 1.2)),
    (["n8"], 0.4, chaos, lambda t: (540, 1250, 1.12)),
    (["n9"], 0.6, photo(47, p47, blur=7), None),
    (["n10"], 0.3, fridge, lambda t: (560, 1000, 1.15)),
    (["n11"], 1.6, fridge_end, lambda t: (745, 595, 1.4 + 0.6 * ease(t / 6))),
]

def click():
    """The camera click: the first two ticks of the clock tick (0.09-0.24 s), so it sounds like a shutter."""
    out = f"{DIR}/click.mp3"
    if not os.path.exists(out):
        import subprocess
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", sfx("tick"), "-af", "atrim=0.09:0.24,afade=t=out:st=0.2:d=0.04", "-b:a", "160k", out], check=True)
    return out

def cues(st):
    # No laugh track, no music: the sea and gulls (birds) on the beach, a click for every photo taken.
    return [(sfx("birds"), st[1], 0.25)] + [(click(), st[i], 1.6) for i in (4, 5, 7, 8, 10, 13)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s2e8.mp4", natural=NATURAL)
