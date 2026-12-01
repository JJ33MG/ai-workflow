"""The Sticks S1E2 'What's for Dinner?' (1 Dec).
Core: we never agree on anything, but we always end up at the same table.
Payoff: four votes, four winners, nobody wins; Biscuit has to decide, sniffs every plate and falls asleep on Finn's
shoe (from episode 1). Dad: "...pizza?" Everyone: "Pizza!" Like every Friday.
Meaning (Finn): four different dinners, and one pizza. That's what a family is."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *

DIR = "/tmp/claude-0/sticks/e2"

LINES = [
    ("n1", "N", "In my family, every night at six o'clock, there's a big fight. About dinner."),
    ("n2", "N", "Dad always wants barbecue. Even when it's raining."),
    ("r1", "ROB", "It's not raining that much!"),
    ("n3", "N", "Mia wants sushi. Because her friends eat sushi."),
    ("m1", "MIA", "Normal people eat sushi, Dad."),
    ("n4", "N", "Mum wants something healthy. With vegetables. Green ones."),
    ("l1", "LENA", "One green thing. That's all I ask."),
    ("n5", "N", "And I want fries. Only fries. With nothing touching them."),
    ("n6", "N", "So we vote. Dad voted barbecue. Mia voted sushi. Mum voted healthy. I voted fries. Four votes. Four winners. Nobody won."),
    ("l2", "LENA", "Fine. Biscuit decides."),
    ("n7", "N", "Biscuit sniffed the sausage. Then the sushi. Then the salad. Then my fries. And then he lay down on my shoe, and fell asleep."),
    ("r2", "ROB", "So... pizza?"),
    ("n8", "N", "So we had pizza. Like every Friday."),
    ("n9", "N", "We never agree on anything. But we always end up at the same table. Dad says that's what a family is. Four different dinners. And one pizza."),
]

RAIN = (150, 170, 196)
def kitchen(d, t, rain=True, clock_txt="6:00"):
    """The Sticks' kitchen: tiles, a window with the rain outside, a clock, the counter."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=(236, 240, 228))
    for y in range(700, 1350, 60):
        for x in range(0 if (y // 60) % 2 else 30, W, 60): d.rectangle([Q(x, y), Q(x + 56, y + 56)], fill=(226, 232, 218))
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    d.rectangle([Q(0, 1340), Q(W, 1360)], fill=C["frame"], outline=INK, width=int(4 * S))
    d.rounded_rectangle([Q(660, 260), Q(980, 600)], radius=int(10 * S), fill=RAIN if rain else C["sky"], outline=INK, width=int(7 * S))
    ln(d, (820, 260), (820, 600), w=6); ln(d, (660, 430), (980, 430), w=6)
    if rain:
        for i in range(24):
            x = 670 + (i * 47) % 300; y = 270 + ((i * 83 + t * 400) % 320)
            ln(d, (x, y), (x - 6, y + 22), w=3, fill=(230, 236, 246))
    d.rounded_rectangle([Q(120, 200), Q(320, 300)], radius=int(14 * S), fill=C["white"], outline=INK, width=int(5 * S))
    d.text(Q(220, 250), clock_txt, font=font("ExtraBold", 54), fill=INK, anchor="mm")
    d.rounded_rectangle([Q(60, 980), Q(600, 1040)], radius=int(8 * S), fill=C["wood"], outline=INK, width=int(5 * S))
    d.rectangle([Q(80, 1040), Q(580, 1340)], fill=(214, 200, 176), outline=INK, width=int(5 * S))

def food(d, kind, x, y, s=1.0):
    if kind == "bbq":  # a sausage on a plate
        d.ellipse([Q(x - 60 * s, y - 14 * s), Q(x + 60 * s, y + 14 * s)], fill=C["white"], outline=INK, width=int(4 * S))
        d.rounded_rectangle([Q(x - 40 * s, y - 16 * s), Q(x + 40 * s, y + 2 * s)], radius=int(9 * s * S), fill=(176, 86, 60), outline=INK, width=int(3 * S))
    elif kind == "sushi":
        d.ellipse([Q(x - 60 * s, y - 14 * s), Q(x + 60 * s, y + 14 * s)], fill=C["white"], outline=INK, width=int(4 * S))
        for k in (-28, 0, 28): d.ellipse([Q(x + k * s - 13 * s, y - 22 * s), Q(x + k * s + 13 * s, y + 2 * s)], fill=C["white"], outline=INK, width=int(3 * S)); d.ellipse([Q(x + k * s - 6 * s, y - 15 * s), Q(x + k * s + 6 * s, y - 5 * s)], fill=(236, 110, 90))
    elif kind == "salad":
        d.ellipse([Q(x - 60 * s, y - 14 * s), Q(x + 60 * s, y + 14 * s)], fill=C["white"], outline=INK, width=int(4 * S))
        for k in (-26, -6, 14, 30): d.ellipse([Q(x + k * s - 16 * s, y - 26 * s), Q(x + k * s + 16 * s, y - 2 * s)], fill=(110, 180, 90), outline=INK, width=int(2 * S))
    elif kind == "fries":
        d.polygon([Q(x - 30 * s, y - 40 * s), Q(x + 30 * s, y - 40 * s), Q(x + 22 * s, y + 10 * s), Q(x - 22 * s, y + 10 * s)], fill=C["red"], outline=INK)
        for k in (-18, -6, 6, 18): ln(d, (x + k * s, y - 40 * s), (x + k * s * 1.2, y - 74 * s), w=7 * s, fill=(246, 206, 80))
    elif kind == "pizza":
        d.ellipse([Q(x - 120 * s, y - 40 * s), Q(x + 120 * s, y + 40 * s)], fill=(236, 186, 110), outline=INK, width=int(5 * S))
        d.ellipse([Q(x - 100 * s, y - 30 * s), Q(x + 100 * s, y + 30 * s)], fill=(214, 70, 50))
        for k in (-60, -20, 30, 70): d.ellipse([Q(x + k * s - 10 * s, y - 12 * s), Q(x + k * s + 10 * s, y + 4 * s)], fill=(250, 236, 200))

def family_in_kitchen(focus=None, votes=False):
    def draw(d, t):
        kitchen(d, t)
        hands = {"ls": 160, "le": 10} if votes else {}
        bob = lambda i: 4 * math.sin(t * 5 + i) if votes else 0
        r = person(d, (240, 1290 + bob(0)), "rob", mood="happy" if focus == "rob" else "neutral", pose={"rs": -20, "re": -40, **({"ls": 95, "le": 55} if focus == "rob" else hands)})
        if focus == "rob": food(d, "bbq", r["l"][0] + 20, r["l"][1] - 6, 1.15)
        m = person(d, (450, 1310 + bob(1)), "mia", mood="annoyed" if focus == "mia" else "neutral", scale=0.9, pose={**({"ls": 95, "le": 55} if focus == "mia" else hands)})
        if focus == "mia": food(d, "sushi", m["l"][0] + 20, m["l"][1] - 6, 1.15)
        l = person(d, (650, 1290 + bob(2)), "lena", mood="neutral", flip=-1, pose={**({"ls": 95, "le": 55} if focus == "lena" else hands)})
        if focus == "lena": food(d, "salad", l["l"][0] - 20, l["l"][1] - 6, 1.15)
        f = person(d, (850, 1350 + bob(3)), "finn", mood="happy", scale=0.62, flip=-1, pose={**({"ls": 95, "le": 55} if focus == "finn" else hands)})
        if focus == "finn": food(d, "fries", f["l"][0] - 8, f["l"][1] + 4, 1.0)
        if votes and t > 1.0:
            for x, word in ((240, "BBQ"), (450, "SUSHI"), (650, "HEALTHY"), (850, "FRIES")):
                d.rounded_rectangle([Q(x - 80, 560), Q(x + 80, 630)], radius=int(10 * S), fill=C["white"], outline=INK, width=int(4 * S))
                d.text(Q(x, 595), word, font=font("ExtraBold", 34), fill=INK, anchor="mm")
            if t > 3.0: d.text(Q(540, 480), "4 votes · 4 winners · 0 dinners", font=font("ExtraBold", 46), fill=C["red"], anchor="mm")
    return draw

def plates_on_floor(d, t):
    kitchen(d, t)
    for i, kind in enumerate(("bbq", "sushi", "salad", "fries")):
        food(d, kind, 180 + i * 240, 1520, 1.2)
    # Biscuit walks from plate to plate, then to Finn's shoe and falls asleep on it
    stops = [180, 420, 660, 900]
    k = t / 1.6
    if k < 4:
        i = int(k); frac = k - i
        x = stops[i] + (stops[min(3, i + 1)] - stops[i]) * ease(frac * 2 - 1) if frac > 0.5 else stops[i]
        dog(d, x - 70, 1460, flip=1)
        if frac < 0.5: d.text(Q(x, 1380), "sniff", font=font("ExtraBold", 40), fill=INK, anchor="mm")
    else:
        shoe(d, 540, 1720)
        dog(d, 540, 1720, flip=1, sleep=True)
        if int(t * 2) % 2 == 0: d.text(Q(640, 1560), "z z z", font=font("ExtraBold", 48), fill=INK, anchor="mm")
    person(d, (980, 1350), "finn", mood="surprised" if k >= 4 else "happy", scale=0.62, flip=-1)

def pizza_table(d, t, laugh=False):
    kitchen(d, t, rain=True, clock_txt="6:45")
    bob = lambda i: 5 * math.sin(t * 9 + i) if laugh else 0
    person(d, (200, 1240 + bob(0)), "rob", mood="happy", pose={"ls": 150, "le": 20})
    person(d, (420, 1240 + bob(1)), "lena", mood="happy")
    person(d, (650, 1265 + bob(2)), "mia", mood="happy", scale=0.9)
    person(d, (870, 1320 + bob(3)), "finn", mood="happy", scale=0.62)
    d.rounded_rectangle([Q(60, 1190), Q(1020, 1250)], radius=int(12 * S), fill=C["wood"], outline=INK, width=int(7 * S))
    d.rectangle([Q(110, 1250), Q(140, 1460)], fill=C["wood"], outline=INK); d.rectangle([Q(940, 1250), Q(970, 1460)], fill=C["wood"], outline=INK)
    food(d, "pizza", 540, 1170, 1.4)
    dog(d, 520, 1540, flip=1, sleep=True); shoe(d, 520, 1560)

def doorbell_pizza(d, t):
    kitchen(d, t, clock_txt="6:30")
    person(d, (240, 1290), "rob", mood="happy", pose={"ls": 100, "le": 40})
    k = ease(t / 1.5)
    d.rounded_rectangle([Q(330, 1030 - 20 * k), Q(570, 1080 - 20 * k)], radius=int(6 * S), fill=(214, 184, 140), outline=INK, width=int(5 * S))
    d.text(Q(450, 1055 - 20 * k), "PIZZA", font=font("ExtraBold", 34), fill=C["red"], anchor="mm")
    for x, who, sc in ((560, "lena", 1.0), (720, "mia", 0.9), (880, "finn", 0.62)):
        person(d, (x, 1290 + (1350 - 1290) * (sc < 0.7) + 20 * (0.9 <= sc < 1)), who, mood="happy", scale=sc, flip=-1, pose={"ls": 160, "le": 10, "rs": -160, "re": -10})

SHOTS = [
    ([], 2.0, title_card(2, "What's for Dinner?"), None),
    (["n1"], 0.5, family_in_kitchen(), None),
    (["n2"], 0.1, family_in_kitchen("rob"), lambda t: (300, 1100, 1.7)),
    (["r1"], 0.5, family_in_kitchen("rob"), lambda t: (520, 900, 1.5)),
    (["n3", "m1"], 0.5, family_in_kitchen("mia"), lambda t: (450, 1150, 1.7)),
    (["n4", "l1"], 0.5, family_in_kitchen("lena"), lambda t: (640, 1150, 1.7)),
    (["n5"], 0.5, family_in_kitchen("finn"), lambda t: (830, 1250, 1.8)),
    (["n6"], 0.6, family_in_kitchen(votes=True), None),
    (["l2"], 0.5, family_in_kitchen("lena"), lambda t: (640, 1150, 1.6)),
    (["n7"], 1.0, plates_on_floor, None),
    (["r2"], 0.6, doorbell_pizza, lambda t: (400, 1100, 1.5)),
    (["n8"], 0.6, lambda d, t: pizza_table(d, t, laugh=True), None),
    (["n9"], 1.8, pizza_table, lambda t: (540, 1150, 1.0 + 0.02 * t)),
]

def cues(st):
    return [(sfx("tick"), st[1], 0.3), (sfx("laugh"), st[7] + 3.5, 0.35), (sfx("snore"), st[9] + 6.0, 0.55), (sfx("laugh"), st[11] + 0.5, 0.5)]

if __name__ == "__main__":
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_s1e2.mp4")
