"""The Sticks format test 'Day 1 of Dad trying to wake up at 5 AM.' (made 16 Dec; FORMAT_TEST_day_counter.md, Script 1).
Format test, not a numbered episode: the same family, look, voices and warmth, told as a short streak with a big DAY
counter top-left in every scene (DAY 1, 3, 7, 14, 30, and DAY 31 at the very end), one beat per day. The first second is
the counter plus the goal in one line, spoken and on screen ("Day one of Dad trying to wake up at five a.m.").
Story: Dad (Rob) wants to be a five a.m. person. Day 1: the alarm, snooze, and suddenly it is 5:45; Dad whispers
"Tomorrow." Day 3: he really is up at five, proud, in the dark kitchen; he drinks a glass of water, looks around, and
there is nobody to tell, so he goes back to bed. Day 7: Finn is already sitting in the kitchen when Dad comes down ("I
heard your alarm. Every day." / "Oh."). Day 14: five a.m., Dad and Finn make toast together and Biscuit wakes up for the
toast; Dad was not more productive. Day 30: Dad sleeps right through the alarm, and Finn wakes him up with toast: "Come
on. It's our time." Payoff (the goal turned around): Dad never became a morning person, but he got thirty breakfasts
with Finn. The counter ticks over to DAY 31.
Characters as in the bible: Rob tries hard and is a bit silly about it, Finn is six and notices everything, Biscuit is
silent and only moves for food. Finn narrates, as always.
No laugh track, no music (Jarne, 1 Dec): small sound effects only (the alarm as short buzzy noise bursts, never a beep;
the toaster pop; the dog snoring at the end). Starts on the scene at 0 s, no title card (the counter is the hook)."""
import math, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sticks_kit import *
import sticks_kit as K
from PIL import ImageDraw

DIR = "/tmp/claude-0/sticks/day5am"
NIGHT, NIGHT_WALL, DAWN, DAWN2 = (52, 54, 86), (170, 168, 206), (70, 84, 140), (236, 150, 150)
DARK_WALL, DARK_WALL2, DARK_FLOOR = (196, 184, 170), (186, 170, 152), (150, 116, 86)
BED, BLANKET, PJ = (150, 104, 70), (120, 160, 210), (120, 170, 230)
TOAST, TOAST2, LED, GLASS = (226, 176, 104), (186, 124, 60), (240, 70, 60), (200, 228, 246)

LINES = [
    ("n1", "N", "Day one of Dad trying to wake up at five a.m."),
    ("n2", "N", "The alarm went off at five. Dad pressed snooze. Then it was five forty-five."),
    ("r1", "ROB", "Tomorrow."),
    ("n3", "N", "Day three. Dad was up at five. In the dark kitchen. He was very proud."),
    ("n4", "N", "He drank a glass of water. He looked around. There was nobody to tell."),
    ("n5", "N", "So he went back to bed."),
    ("n6", "N", "Day seven. Dad came down at five. But I was already there."),
    ("f1", "FINN", "I heard your alarm. Every day."),
    ("r2", "ROB", "Oh."),
    ("n7", "N", "Day fourteen. Five a.m. Dad and me made toast. Biscuit woke up for the toast."),
    ("n8", "N", "Dad was not more productive."),
    ("n9", "N", "Day thirty. The alarm went off. Dad slept right through it."),
    ("f2", "FINN", "Come on. It's our time."),
    ("n10", "N", "Dad never became a morning person. But he got thirty breakfasts with me."),
]
NATURAL = {
    "n1": [("Day one of Dad trying to wake up at five a.m.", 1.0, 0)],
    "n2": [("The alarm went off at five.", 1.0, 0.25), ("Dad pressed snooze.", 0.95, 0.35), ("Then it was five forty-five.", 0.92, 0)],
    "n3": [("Day three.", 0.9, 0.3), ("Dad was up at five.", 1.0, 0.2), ("In the dark kitchen.", 0.95, 0.25), ("He was very proud.", 0.9, 0)],
    "n4": [("He drank a glass of water.", 1.0, 0.3), ("He looked around.", 0.92, 0.4), ("There was nobody to tell.", 0.88, 0)],
    "n5": [("So he went back to bed.", 0.9, 0)],
    "n6": [("Day seven.", 0.9, 0.3), ("Dad came down at five.", 1.0, 0.3), ("But I was already there.", 0.95, 0)],
    "f1": [("I heard your alarm.", 0.95, 0.35), ("Every day.", 0.88, 0)],
    "n7": [("Day fourteen.", 0.9, 0.25), ("Five a.m.", 0.95, 0.2), ("Dad and me made toast.", 1.0, 0.3), ("Biscuit woke up for the toast.", 0.95, 0)],
    "n8": [("Dad was not more productive.", 0.9, 0)],
    "n9": [("Day thirty.", 0.88, 0.3), ("The alarm went off.", 1.0, 0.25), ("Dad slept right through it.", 0.92, 0)],
    "f2": [("Come on.", 0.95, 0.35), ("It's our time.", 0.9, 0)],
    "n10": [("Dad never became a morning person.", 0.9, 0.4), ("But he got thirty breakfasts with me.", 0.88, 0)],
}

SIT = {"lh": 80, "lk": -80, "rh": 70, "rk": -70}

# ---------- the DAY counter (format test) ----------
# The counter sits on top of the finished (zoomed) frame, so it never moves or grows with the camera and never shares
# space with the captions (bottom). The kit applies a shot's zoom with sticks_kit.zoom; this file wraps that one call so
# the counter is drawn right after it. Every shot therefore has a zoom (z 1.0 = none). The kit itself is unchanged.
_DAY = {"n": 1, "t": 0.0, "pop": False, "goal": True}

def counter(d, n, t=1.0, pop=False):
    """'DAY n' big in the top-left, on a white card with a thick ink edge; the goal in small letters under it."""
    k = 1.0 + (0.22 * (1 - ease(t / 0.3)) if pop else 0.0)   # a small pop when the day changes
    x0, y0 = 50, 150
    tw = d.textlength(f"DAY {n}", font=font("ExtraBold", 112 * k)) / S
    w, h = max(400 * k, tw + 70 * k), 170 * k
    d.rounded_rectangle([Q(x0, y0), Q(x0 + w, y0 + h)], radius=int(26 * S), fill=C["white"], outline=INK, width=int(8 * S))
    d.text(Q(x0 + w / 2, y0 + h * 0.43), f"DAY {n}", font=font("ExtraBold", 112 * k), fill=INK, anchor="mm")
    d.text(Q(x0 + w / 2, y0 + h * 0.83), "GOAL: UP AT 5 AM", font=font("ExtraBold", 30 * k), fill=C["rob"], anchor="mm")

_zoom = K.zoom
def _zoom_and_count(im, cx, cy, z):
    im = _zoom(im, cx, cy, z)
    counter(ImageDraw.Draw(im), _DAY["n"], _DAY["t"], _DAY["pop"])
    return im
K.zoom = _zoom_and_count

def day(n, draw, pop=False, tick=None):
    """A shot on day n. tick=(at, m): the counter turns to m at local time 'at' (the last shot: DAY 30 -> DAY 31)."""
    def wrapped(d, t):
        if tick and t >= tick[0]: _DAY.update(n=tick[1], t=t - tick[0], pop=True)
        else: _DAY.update(n=n, t=t, pop=pop)
        draw(d, t)
    return wrapped

# ---------- places and props ----------

def alarm_clock(d, x, y, text, ringing=False, t=0.0, s=1.0):
    """The bedside alarm clock: a small box with red numbers; when it rings it shakes and buzz lines fly off it."""
    jx = 5 * math.sin(t * 60) if ringing else 0
    d.rounded_rectangle([Q(x - 110 * s + jx, y - 80 * s), Q(x + 110 * s + jx, y)], radius=int(16 * S), fill=(60, 56, 64), outline=INK, width=int(6 * S))
    d.rounded_rectangle([Q(x - 90 * s + jx, y - 66 * s), Q(x + 90 * s + jx, y - 14 * s)], radius=int(8 * S), fill=(30, 20, 24))
    d.text(Q(x + jx, y - 40 * s), text, font=font("ExtraBold", 46 * s), fill=LED, anchor="mm")
    if ringing:
        for side in (-1, 1):
            for i in range(3):
                r = 130 * s + i * 26 * s + 10 * math.sin(t * 20 + i)
                a0 = -0.5 + i * 0.12
                ln(d, (x + side * r * 0.9, y - 60 * s - 30 * i * s), (x + side * (r + 34 * s) * 0.9, y - 80 * s - 34 * i * s), w=6)

def bedroom(d, sky=NIGHT):
    """Mum and Dad's room before five: dark window, the bed, the bedside table with the alarm clock (right)."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=NIGHT_WALL)
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor2"])
    d.rounded_rectangle([Q(560, 440), Q(820, 700)], radius=int(10 * S), fill=sky, outline=INK, width=int(7 * S))
    for sx, sy in ((600, 480), (660, 560), (760, 500), (730, 640)):
        d.ellipse([Q(sx - 5, sy - 5), Q(sx + 5, sy + 5)], fill=(250, 240, 200))
    ln(d, (690, 440), (690, 700), w=6); ln(d, (560, 570), (820, 570), w=6)
    d.rounded_rectangle([Q(40, 900), Q(760, 1120)], radius=int(30 * S), fill=BED, outline=INK, width=int(7 * S))   # headboard
    d.rounded_rectangle([Q(20, 1100), Q(780, 1460)], radius=int(30 * S), fill=C["white"], outline=INK, width=int(7 * S))
    for x in (220, 560):
        d.rounded_rectangle([Q(x - 110, 1060), Q(x + 110, 1150)], radius=int(30 * S), fill=(250, 250, 246), outline=INK, width=int(5 * S))
    d.rectangle([Q(820, 1150), Q(1040, 1350)], fill=C["wood"], outline=INK, width=int(6 * S))   # bedside table

def pillow_head(d, who, hx, hy, mood, asleep=False):
    r = 40
    d.ellipse([Q(hx - r, hy - r), Q(hx + r, hy + r)], fill=SKIN, outline=INK, width=int(6 * S))
    if who == "rob": d.chord([Q(hx - r - 2, hy - r - 4), Q(hx + r + 2, hy + r * 0.2)], 180, 360, fill=C["rob"], outline=INK, width=int(5 * S))
    if who == "lena": d.ellipse([Q(hx - 16, hy - r - 26), Q(hx + 16, hy - r + 6)], fill=INK)
    if asleep:
        for dx in (-15, 15): ln(d, (hx + dx - 7, hy - 9), (hx + dx + 7, hy - 9), w=4)
        ln(d, (hx - 8, hy + 16), (hx + 8, hy + 16), w=4)
    else:
        face(d, (hx, hy), r, mood)

def zzz(d, x, y, t):
    for i in range(3):
        k = (t * 0.8 + i / 3) % 1
        d.text(Q(x + 30 * i + 20 * k, y - 120 * k - 40 * i), "z", font=font("ExtraBold", 44 + 16 * i), fill=C["white"], anchor="mm", stroke_width=int(4 * S), stroke_fill=INK)

def in_bed(d, t, clock_text, ringing=False, rob="sleep", arm=0.0, lena_awake=False):
    """Mum and Dad in bed; rob = sleep (eyes shut, z z z) or awake (the caller draws his face). arm 0..1: Dad's arm reaching out to the snooze button."""
    bedroom(d)
    pillow_head(d, "rob", 560, 1090, "tired", asleep=(rob == "sleep"))
    pillow_head(d, "lena", 220, 1090, "tired", asleep=not lena_awake)
    d.rounded_rectangle([Q(20, 1170), Q(780, 1460)], radius=int(30 * S), fill=BLANKET, outline=INK, width=int(7 * S))
    alarm_clock(d, 930, 1150, clock_text, ringing=ringing, t=t)
    if arm > 0:  # Dad's arm comes out from under the blanket to the clock
        a = ease(arm)
        hand = (640 + 250 * a, 1180 - 80 * a)
        ln(d, (620, 1190), hand, w=12)
        d.ellipse([Q(hand[0] - 16, hand[1] - 16), Q(hand[0] + 16, hand[1] + 16)], fill=SKIN, outline=INK, width=int(4 * S))
    if rob == "sleep": zzz(d, 620, 960, t)

def kitchen(d, sky=NIGHT, dawn_edge=False, clock_hour=5):
    """The kitchen at five: lamp-lit wall, dark window, the wall clock on five."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=DARK_WALL)
    for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=DARK_WALL2)
    d.rectangle([Q(0, 1350), Q(W, H)], fill=DARK_FLOOR)
    d.rectangle([Q(0, 1340), Q(W, 1360)], fill=C["frame"], outline=INK, width=int(4 * S))
    d.rounded_rectangle([Q(620, 420), Q(940, 740)], radius=int(10 * S), fill=sky, outline=INK, width=int(7 * S))
    if dawn_edge: d.rectangle([Q(626, 660), Q(934, 734)], fill=DAWN2)
    ln(d, (780, 420), (780, 740), w=6); ln(d, (620, 580), (940, 580), w=6)
    # the wall clock, clear of the DAY counter (top-left) and the captions (bottom)
    x, y, r = 330, 880, 70
    d.ellipse([Q(x - r, y - r), Q(x + r, y + r)], fill=C["white"], outline=INK, width=int(7 * S))
    for k in range(12):
        a = k * math.pi / 6
        ln(d, (x + 0.8 * r * math.sin(a), y - 0.8 * r * math.cos(a)), (x + 0.9 * r * math.sin(a), y - 0.9 * r * math.cos(a)), w=4)
    ln(d, (x, y), (x, y - 0.75 * r), w=6)
    a = clock_hour * math.pi / 6
    ln(d, (x, y), (x + 0.5 * r * math.sin(a), y - 0.5 * r * math.cos(a)), w=9)
    # a little lamp over the table
    ln(d, (540, 0), (540, 820), w=4)
    d.polygon([Q(470, 900), Q(610, 900), Q(580, 820), Q(500, 820)], fill=(250, 220, 120), outline=INK)

def table(d, x0=160, x1=1000, y=1180):
    d.rectangle([Q(x0, y), Q(x1, y + 35)], fill=C["wood"], outline=INK, width=int(6 * S))
    ln(d, (x0 + 40, y + 35), (x0 + 40, 1350), w=9); ln(d, (x1 - 40, y + 35), (x1 - 40, 1350), w=9)

def glass(d, x, y, s=1.0, level=0.8):
    d.polygon([Q(x - 30 * s, y - 90 * s), Q(x + 30 * s, y - 90 * s), Q(x + 24 * s, y), Q(x - 24 * s, y)], fill=GLASS, outline=INK)
    if level > 0: d.rectangle([Q(x - 24 * s, y - 80 * s * level), Q(x + 24 * s, y - 4 * s)], fill=(150, 200, 236))
    d.line([Q(x - 30 * s, y - 90 * s), Q(x - 24 * s, y), Q(x + 24 * s, y), Q(x + 30 * s, y - 90 * s)], fill=INK, width=int(4 * S))

def toast(d, x, y, s=1.0, bite=False):
    d.rounded_rectangle([Q(x - 44 * s, y - 80 * s), Q(x + 44 * s, y)], radius=int(20 * S * s), fill=TOAST2, outline=INK, width=int(4 * S))
    d.rounded_rectangle([Q(x - 34 * s, y - 70 * s), Q(x + 34 * s, y - 10 * s)], radius=int(14 * S * s), fill=TOAST)
    if bite: d.ellipse([Q(x + 20 * s, y - 100 * s), Q(x + 64 * s, y - 56 * s)], fill=DARK_WALL)

def toaster(d, x, y, t, pop_at=None):
    up = 0.0 if pop_at is None or t < pop_at else min(1.0, (t - pop_at) / 0.15) * 60
    for k in (-1, 1):
        if pop_at is not None: toast(d, x + k * 36, y - 90 - up, s=0.6)
    d.rounded_rectangle([Q(x - 100, y - 120), Q(x + 100, y)], radius=int(30 * S), fill=(200, 204, 212), outline=INK, width=int(6 * S))
    for k in (-1, 1): d.rectangle([Q(x + k * 36 - 26, y - 124), Q(x + k * 36 + 26, y - 112)], fill=INK)
    d.rectangle([Q(x + 100, y - 70), Q(x + 120, y - 50)], fill=INK)

def plate(d, x, y, s=1.0):
    d.ellipse([Q(x - 70 * s, y - 14 * s), Q(x + 70 * s, y + 14 * s)], fill=C["white"], outline=INK, width=int(4 * S))

def calendar(d, x, y, crosses=30):
    """The kitchen calendar with a cross on every morning: thirty of them."""
    d.rectangle([Q(x, y), Q(x + 230, y + 240)], fill=C["white"], outline=INK, width=int(5 * S))
    d.rectangle([Q(x, y), Q(x + 230, y + 44)], fill=C["red"], outline=INK, width=int(5 * S))
    for i in range(35):
        cx, cy = x + 20 + (i % 7) * 32, y + 66 + (i // 7) * 36
        if i < crosses:
            ln(d, (cx - 9, cy - 9), (cx + 9, cy + 9), w=4, fill=C["rob"]); ln(d, (cx - 9, cy + 9), (cx + 9, cy - 9), w=4, fill=C["rob"])
        else:
            d.ellipse([Q(cx - 3, cy - 3), Q(cx + 3, cy + 3)], fill=(190, 190, 190))

def chair(d, x, y=1290):
    d.rectangle([Q(x - 70, y), Q(x + 70, y + 20)], fill=C["wood"], outline=INK, width=int(5 * S))
    ln(d, (x - 54, y + 20), (x - 54, 1350), w=8); ln(d, (x + 54, y + 20), (x + 54, 1350), w=8)

# ---------- scenes ----------

SNOOZE_AT, LATE_AT = 1.9, 3.7   # local times in the n2 shot: Dad's hand on snooze, then the clock says 5:45

def d1_alarm(d, t):
    """Day 1, the first second: 5:00 on the clock, the alarm ringing, Dad asleep."""
    in_bed(d, t, "5:00", ringing=True, rob="sleep")

def d1_snooze(d, t):
    late = t >= LATE_AT
    in_bed(d, t, "5:45" if late else "5:00", ringing=(t < SNOOZE_AT), rob="sleep",
           arm=max(0.0, min(1.0, (t - SNOOZE_AT + 0.6) / 0.6)) if t < SNOOZE_AT + 0.6 else max(0.0, 1 - (t - SNOOZE_AT - 0.6) / 0.4))

def d1_tomorrow(d, t):
    in_bed(d, t, "5:45", rob="awake")
    pillow_head(d, "rob", 560, 1090, "tired")

def d3_proud(d, t):
    kitchen(d)
    table(d, 520, 1000)
    r = person(d, (300, 1400), "rob", mood="happy", pose={"ls": 160, "le": 20, "rs": -160, "re": -20})   # arms up: I did it

def d3_water(d, t):
    """He drinks his water (to DRINK_END), looks around the empty kitchen (to LOOK_END), then: nobody to tell."""
    kitchen(d)
    table(d, 520, 1000)
    if t < DRINK_END:
        r = person(d, (300, 1400), "rob", mood="happy", pose={"ls": 150, "le": 60})
        glass(d, r["l"][0] + 20, r["l"][1] + 30, level=max(0.1, 0.8 - 0.4 * t))
    else:
        look = 1 if t >= LOOK_END or math.sin((t - DRINK_END) * 5) > 0 else -1
        person(d, (300, 1400), "rob", mood="neutral" if t < LOOK_END else "tired", flip=look, pose={"ls": 10})
        glass(d, 700, 1180, level=0.1)
        if t < LOOK_END:
            d.text(Q(560, 1000), "?", font=font("ExtraBold", 90), fill=C["white"], anchor="mm", stroke_width=int(6 * S), stroke_fill=INK)

def d3_back(d, t):
    in_bed(d, t, "5:12", rob="sleep")

def d7_finn(stage):
    def draw(d, t):
        kitchen(d)
        table(d, 420, 1000)
        chair(d, 640)
        f = person(d, (640, 1290), "finn", mood="happy" if stage == "finn" else "neutral", scale=0.62, flip=-1, pose={**SIT, "ls": 40, "le": 40})
        d.rounded_rectangle([Q(620, 1220), Q(660, 1300)], radius=int(10 * S), fill=PJ)  # pyjama stripe
        glass(d, 820, 1180, s=0.8, level=0.6)
        come = ease(t / 1.2) if stage == "enter" else 1.0
        person(d, (60 + 180 * come, 1400), "rob", mood="surprised" if stage != "enter" else "happy", pose=walk(t) if stage == "enter" and t < 1.2 else {"ls": 20})
    return draw

def d14_toast(d, t):
    kitchen(d, sky=DAWN)
    d.rectangle([Q(560, 1160), Q(1060, 1350)], fill=C["white"], outline=INK, width=int(6 * S))   # counter
    toaster(d, 800, 1160, t, pop_at=TOAST_AT)
    person(d, (260, 1400), "rob", mood="happy", pose={"ls": 60, "le": 20})
    person(d, (470, 1430), "finn", mood="happy", scale=0.62, pose={"ls": 60, "le": 20})
    wake = t > TOAST_AT + 0.4
    dog(d, 860 if not wake else 700, 1560, flip=-1, sleep=not wake)
    if wake: d.text(Q(620, 1380), "!", font=font("ExtraBold", 80), fill=C["white"], anchor="mm", stroke_width=int(6 * S), stroke_fill=INK)

def d14_nothing(d, t):
    """Dad at the table with toast, doing nothing in particular: a to-do list with nothing ticked."""
    kitchen(d, sky=DAWN)
    table(d, 160, 1000)
    chair(d, 340)
    person(d, (340, 1290), "rob", mood="happy", pose={**SIT, "ls": 80 + 20 * abs(math.sin(t * 3)), "le": 60})
    plate(d, 520, 1176); toast(d, 520, 1170, s=0.9)
    d.rectangle([Q(680, 1060), Q(900, 1176)], fill=C["white"], outline=INK, width=int(4 * S))   # the to-do list
    d.text(Q(790, 1084), "TO DO", font=font("ExtraBold", 26), fill=INK, anchor="mm")
    for i in range(3):
        d.rectangle([Q(700, 1104 + i * 22), Q(716, 1120 + i * 22)], outline=INK, width=int(3 * S))
        ln(d, (726, 1112 + i * 22), (880, 1112 + i * 22), w=3)
    dog(d, 760, 1560, flip=-1)

def d30_sleeps(d, t):
    in_bed(d, t, "5:00", ringing=True, rob="sleep")

def d30_finn(d, t):
    in_bed(d, t, "5:03", rob="sleep" if t < 0.7 else "awake")
    if t >= 0.7: pillow_head(d, "rob", 560, 1090, "happy" if t > 1.4 else "surprised")
    f = person(d, (870, 1430), "finn", mood="happy", scale=0.62, flip=-1, pose={"ls": 100, "le": 10})
    plate(d, f["l"][0] - 30, f["l"][1] - 4, s=0.8); toast(d, f["l"][0] - 30, f["l"][1] - 8, s=0.7)

def d30_breakfast(d, t):
    """The last shot: the window turning pink, Dad and Finn at the table with toast, the calendar full of crosses."""
    kitchen(d, sky=DAWN, dawn_edge=True, clock_hour=5)
    calendar(d, 700, 800)
    table(d, 160, 1000)
    chair(d, 300); chair(d, 760)
    person(d, (300, 1290), "rob", mood="happy", pose={**SIT, "ls": 60, "le": 40})
    person(d, (760, 1290), "finn", mood="happy", scale=0.62, flip=-1, pose={**SIT, "ls": 60, "le": 40})
    for x in (440, 620): plate(d, x, 1176); toast(d, x, 1170, s=0.8)
    dog(d, 540, 1540, flip=1, sleep=True)

DRINK_END, LOOK_END = 1.9, 3.4   # local times in the n4 shot (after "a glass of water.", after "He looked around.")
TOAST_AT = 3.9   # local time in the n7 shot when the toast pops (on "Biscuit woke up for the toast")

def Z(cx, cy, z, grow=0.0): return lambda t: (cx, cy, z + grow * t)

SHOTS = [
    (["n1"], 0.2, day(1, d1_alarm), Z(560, 1150, 1.0)),
    (["n2"], 0.3, day(1, d1_snooze), Z(700, 1150, 1.1)),
    (["r1"], 0.6, day(1, d1_tomorrow), Z(740, 1100, 1.35)),
    (["n3"], 0.3, day(3, d3_proud, pop=True), Z(480, 1150, 1.1)),
    (["n4"], 0.3, day(3, d3_water), Z(420, 1150, 1.2)),
    (["n5"], 0.5, day(3, d3_back), Z(560, 1150, 1.15)),
    (["n6"], 0.3, day(7, d7_finn("enter"), pop=True), Z(540, 1150, 1.05)),
    (["f1"], 0.4, day(7, d7_finn("finn")), Z(640, 1150, 1.45)),
    (["r2"], 0.7, day(7, d7_finn("oh")), Z(260, 1100, 1.5)),
    (["n7"], 0.4, day(14, d14_toast, pop=True), Z(560, 1200, 1.05)),
    (["n8"], 0.6, day(14, d14_nothing), Z(560, 1150, 1.15)),
    (["n9"], 0.3, day(30, d30_sleeps, pop=True), Z(620, 1150, 1.1)),
    (["f2"], 0.5, day(30, d30_finn), Z(700, 1150, 1.3)),
    (["n10"], 2.2, None, Z(560, 1150, 1.1, 0.012)),
]

def buzz():
    """The alarm: four short bursts of buzzy filtered noise (a cheap alarm clock rattling), never a beep or a tone."""
    out = f"{DIR}/buzz.mp3"
    if not os.path.exists(out):
        gate = "+".join(f"between(t,{i*0.22:.2f},{i*0.22+0.13:.2f})" for i in range(4))
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "anoisesrc=color=pink:amplitude=0.6:sample_rate=24000:seed=11", "-t", "0.9",
                        "-af", f"bandpass=f=2200:w=1800,volume='{gate}':eval=frame,afade=t=out:st=0.7:d=0.2", "-b:a", "160k", out], check=True)
    return out

def pop():
    """The toaster: one tiny click of noise."""
    out = f"{DIR}/pop.mp3"
    if not os.path.exists(out):
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "anoisesrc=color=white:amplitude=0.5:sample_rate=24000:seed=5", "-t", "0.12",
                        "-af", "highpass=f=1500,afade=t=in:d=0.002,afade=t=out:st=0.01:d=0.1", "-b:a", "160k", out], check=True)
    return out

def cues(st):
    # No laugh track, no music: the alarm (day 1 and day 30), the toaster on day 14, the dog snoring at the very end.
    return [(buzz(), st[0] + 0.05, 0.35), (buzz(), st[1] + 0.2, 0.3), (buzz(), st[11] + 0.1, 0.35), (buzz(), st[11] + 1.1, 0.3),
            (pop(), st[9] + TOAST_AT, 0.5), (sfx("snore"), st[13] + 2.0, 0.22)]

if __name__ == "__main__":
    os.makedirs(DIR, exist_ok=True)
    # the last shot: the counter turns from DAY 30 to DAY 31 as Finn says "thirty breakfasts with me" ends
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "tts"))
    n10 = say_natural(DIR, "n10", "N", NATURAL["n10"])
    last = SHOTS[-1]
    SHOTS[-1] = (last[0], last[1], day(30, d30_breakfast, tick=(0.2 + n10 + 0.1, 31)), last[3])
    build(DIR, LINES, SHOTS, cues, f"{DIR}/the_sticks_day1_5am.mp4", natural=NATURAL)
