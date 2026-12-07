"""Drawings only Alaska Airlines 1282 needs (5 Dec): the cabin seat map around row 26 with the door plug,
the plug itself with its four bolts, the hole after it left, and a cabin altitude chart. Illustrations, not to scale."""
import math, textwrap
from bbkit import *

def seat_map(tag, rows=(22, 30), plug_row=26, empty=(), hole=False, note=""):
    """Top-down strip of the cabin: 3+3 seats per row, the plug on the left at plug_row. empty: seats like '26A'."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        r0, r1 = rows
        n = r1 - r0 + 1
        x0, x1 = 220, 1700
        cw = (x1 - x0) / n
        d.rounded_rectangle([Q(x0 - 40, 260), Q(x1 + 40, 820)], radius=int(60 * S), outline=LINE, width=int(4 * S))
        for i, r in enumerate(range(r0, r1 + 1)):
            x = x0 + i * cw + cw / 2
            d.text(Q(x, 540), str(r), font=font("Bold", 24, mono=True), fill=DIM, anchor="mm")
            for j, letter in enumerate("ABC"):
                y = 300 + j * 70
                seat = f"{r}{letter}"
                c = AMBER if seat in empty else LINE
                d.rounded_rectangle([Q(x - 26, y), Q(x + 26, y + 52)], radius=int(8 * S), outline=c, width=int(3 * S))
            for j, letter in enumerate("DEF"):
                y = 600 + j * 70
                d.rounded_rectangle([Q(x - 26, y), Q(x + 26, y + 52)], radius=int(8 * S), outline=LINE, width=int(3 * S))
            if r == plug_row:
                k = ease(t / 1.0)
                col = RED if hole else AMBER
                d.rectangle([Q(x - 40, 240), Q(x + 40, 262)], fill=col)
                d.text(Q(x, 200), "hole" if hole else "door plug", font=font("Bold", 30, mono=True), fill=col, anchor="mm")
                if hole:
                    for q in range(8):
                        u = (t * 0.8 + q / 8) % 1.0
                        d.line([Q(x + 60 * (q - 4) * (1 - u) / 4, 300 - 0 * u), Q(x + 10 * (q - 4), 300 - 120 * u)], fill=fade(PAPER, 1 - u), width=int(2 * S))
        if note: d.text(Q(960, 900), note, font=font("SemiBold", 32), fill=LINE, anchor="mm")
        d.text(Q(x1 + 60, 540), "nose →", font=font("Bold", 26, mono=True), fill=DIM, anchor="lm")
    return draw

def plug(tag, bolts=True, lift=0.0, labels=True):
    """The door plug from inside: a panel with a window, two upper guide fittings and two lower hinge fittings, each with a bolt.
    bolts=False draws the four bolt holes empty. lift moves the plug up (the way it is opened) by that many pixels."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        cx, cy = 960, 540 - lift * ease(t / 2.0)
        d.rounded_rectangle([Q(cx - 230, cy - 330), Q(cx + 230, cy + 330)], radius=int(40 * S), outline=LINE, width=int(5 * S))
        d.rounded_rectangle([Q(cx - 90, cy - 150), Q(cx + 90, cy + 40)], radius=int(40 * S), outline=DIM, width=int(4 * S))
        spots = [(cx - 260, cy - 260, "upper guide"), (cx + 260, cy - 260, "upper guide"), (cx - 260, cy + 290, "lower hinge"), (cx + 260, cy + 290, "lower hinge")]
        for i, (x, y, name) in enumerate(spots):
            d.rectangle([Q(x - 30, y - 22), Q(x + 30, y + 22)], outline=LINE, width=int(3 * S))
            show = bolts or t < 0.8 + i * 0.6
            if show:
                d.ellipse([Q(x - 14, y - 14), Q(x + 14, y + 14)], fill=GREEN)
            else:
                d.ellipse([Q(x - 14, y - 14), Q(x + 14, y + 14)], outline=RED, width=int(4 * S))
            if labels:
                d.text(Q(x + (70 if x > cx else -70), y), name, font=font("Bold", 26, mono=True), fill=DIM, anchor="lm" if x > cx else "rm")
        d.text(Q(960, 960), "four bolts: in place" if bolts else "four bolts: not reinstalled", font=font("Bold", 36, mono=True), fill=GREEN if bolts else RED, anchor="mm")
    return draw

def cabin_alt(tag, points, marks=()):
    """Cabin altitude against time (seconds): a near-vertical jump at the blowout, then the descent."""
    tmax = max(p[0] for p in points); amax = max(p[1] for p in points)
    X = lambda s: 220 + 1440 * s / tmax
    Y = lambda a: 860 - 560 * a / amax
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.line([Q(220, 860), Q(1660, 860)], fill=DIM, width=int(3 * S)); d.line([Q(220, 860), Q(220, 280)], fill=DIM, width=int(3 * S))
        for a in range(0, int(amax) + 1, 5000):
            d.text(Q(200, Y(a)), f"{a:,}", font=font("Bold", 22, mono=True), fill=DIM, anchor="rm")
        u = ease(t / 4.0)
        shown = [p for p in points if p[0] <= tmax * u]
        if len(shown) >= 2: d.line([Q(X(s), Y(a)) for s, a in shown], fill=AMBER, width=int(5 * S))
        for s, label in marks:
            if s <= tmax * u:
                a = next((p[1] for p in points if p[0] >= s), 0)
                d.ellipse([Q(X(s) - 9, Y(a) - 9), Q(X(s) + 9, Y(a) + 9)], fill=RED)
                d.text(Q(X(s) + 16, Y(a) - 30), label, font=font("SemiBold", 28), fill=LINE)
    return draw

# ---------- added 7 Dec for episode 11 (all illustrations, not to scale) ----------
def fuselage(tag, hole=False, note=""):
    """Side view of the 737-9 with the left plug aft of the wing marked (NTSB figure 2: one opening each side)."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        plane_side(d, 960, 470, s=1.9)
        x, y = 960 - 150 * 1.9, 470
        col = RED if hole else AMBER
        on = hole or int(t * 2) % 2 == 0 or t > 2.5
        if hole:
            d.rectangle([Q(x - 14, y - 52), Q(x + 14, y + 40)], fill=BG, outline=RED, width=int(4 * S))
        elif on:
            d.rectangle([Q(x - 14, y - 52), Q(x + 14, y + 40)], outline=col, width=int(5 * S))
        d.line([Q(x, y + 50), Q(x, 720)], fill=col, width=int(3 * S))
        d.text(Q(x, 760), "the hole" if hole else "door plug", font=font("Bold", 36, mono=True), fill=col, anchor="mm")
        d.text(Q(x, 810), "row 26 · aft of the wing", font=font("Medium", 30), fill=DIM, anchor="mm")
        if note: d.text(Q(960, 930), note, font=font("SemiBold", 34), fill=LINE, anchor="mm")
    return draw

def plug_side(tag, creep_s=6.0, rise=60, bolts=False, note=""):
    """Section through one side of the plug: the frame's stop pad outside, the plug's stop pin inside.
    Without bolts the plug creeps up flight by flight until the pin clears the pad."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        u = 0.0 if bolts else ease(t / creep_s)
        lift = rise * u
        # fuselage frame (fixed) with its stop pad
        d.rectangle([Q(1000, 200), Q(1080, 900)], outline=LINE, width=int(4 * S))
        d.rectangle([Q(940, 480), Q(1000, 560)], fill=fade(LINE, 0.5), outline=LINE, width=int(3 * S))
        d.text(Q(1110, 520), "frame stop pad", font=font("Bold", 28, mono=True), fill=DIM, anchor="lm")
        d.text(Q(1110, 230), "outside", font=font("Medium", 28), fill=DIM, anchor="lm")
        # plug (moves up) with its stop pin, just inboard of the pad
        py = -lift
        d.rectangle([Q(760, 200 + py), Q(860, 900 + py)], outline=AMBER, width=int(4 * S))
        d.rectangle([Q(860, 560 + py), Q(940, 610 + py)], fill=AMBER)
        d.text(Q(740, 585 + py), "plug stop pin", font=font("Bold", 28, mono=True), fill=AMBER, anchor="rm")
        d.text(Q(740, 230), "cabin", font=font("Medium", 28), fill=DIM, anchor="rm")
        # dirt lines left by each small step up (NTSB 2.2.2.1)
        for k in range(int(u * 7)):
            yy = 260 + py + k * (rise / 7)
            d.line([Q(860, yy), Q(990, yy)], fill=fade(PAPER, 0.35), width=int(2 * S))
        overlap = max(0.0, 610 + py - 560 - 0) if 560 + py < 560 else 50
        held = (610 + py) > 560
        d.text(Q(960, 960), ("four bolts stop it rising" if bolts else ("still held by the stops" if held else "pin clear of the pad: nothing holds it")),
               font=font("Bold", 34, mono=True), fill=GREEN if bolts else (AMBER if held else RED), anchor="mm")
        d.polygon([Q(810, 170 + py), Q(790, 200 + py), Q(830, 200 + py)], fill=AMBER if not bolts else DIM)
        if note: d.text(Q(960, 1025), note, font=font("SemiBold", 30), fill=LINE, anchor="mm")
    return draw

def climb(tag, upto=None):
    """Altitude from the FDR points in the report (straight lines between them), with the cabin-warning period shaded.
    Seconds after 17:07:00 PST: departure ~0, 17:12:33 14,830 ft, 17:13:41 16,320 ft, 17:17:00 10,000 ft, 17:26:46 landing."""
    pts = [(0, 31), (333, 14830), (401, 16320), (600, 10000), (1186, 31)]
    marks = [(333, "17:12:33 · 14,830 ft · bang"), (401, "17:13:41 · 16,320 ft"), (600, "17:17:00 · below 10,000"), (1186, "17:26:46 · landed")]
    X = lambda s: 220 + 1440 * s / 1200
    Y = lambda a: 860 - 520 * a / 17000
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.rectangle([Q(X(333), 300), Q(X(665), 860)], fill=(48, 24, 28))
        d.text(Q(X(499), 830), "cabin warning on", font=font("Bold", 24, mono=True), fill=RED, anchor="mm")
        d.line([Q(220, 860), Q(1680, 860)], fill=DIM, width=int(3 * S)); d.line([Q(220, 860), Q(220, 300)], fill=DIM, width=int(3 * S))
        for a in (0, 5000, 10000, 15000):
            d.text(Q(200, Y(a)), f"{a:,}", font=font("Bold", 22, mono=True), fill=DIM, anchor="rm")
        for s, lab in ((0, "17:07"), (300, "17:12"), (600, "17:17"), (900, "17:22"), (1200, "17:27")):
            d.text(Q(X(s), 890), lab, font=font("Bold", 22, mono=True), fill=DIM, anchor="mm")
        u = ease(t / 5.0) if upto is None else upto
        tmax = 1186 * u
        shown = [p for p in pts if p[0] <= tmax]
        if len(shown) < len(pts) and len(shown) >= 1:
            a, b = shown[-1], pts[len(shown)]
            k = (tmax - a[0]) / (b[0] - a[0]); shown = shown + [(tmax, a[1] + (b[1] - a[1]) * k)]
        if len(shown) >= 2: d.line([Q(X(s), Y(a)) for s, a in shown], fill=AMBER, width=int(5 * S))
        for i, (s, lab) in enumerate(marks):
            if s <= tmax:
                a = next(p[1] for p in pts if p[0] == s)
                d.ellipse([Q(X(s) - 9, Y(a) - 9), Q(X(s) + 9, Y(a) + 9)], fill=RED if i == 0 else LINE)
                dx, dy, anc = [(-18, 10, "rs"), (18, -18, "ls"), (18, -18, "ls"), (-18, -22, "rs")][i]
                d.text(Q(X(s) + dx, Y(a) + dy), lab, font=font("SemiBold", 26), fill=LINE, anchor=anc)
        d.text(Q(960, 960), "feet · Pacific time · lines drawn straight between recorded points", font=font("Medium", 24), fill=DIM, anchor="mm")
    return draw

def deck_door(tag):
    """Top view of the flight deck: the door swings open into the cabin as the pressure goes (it is designed to)."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.polygon([Q(1500, 540), Q(1300, 340), Q(900, 340), Q(900, 740), Q(1300, 740)], outline=LINE, width=int(4 * S))
        d.line([Q(900, 340), Q(900, 480)], fill=LINE, width=int(6 * S)); d.line([Q(900, 600), Q(900, 740)], fill=LINE, width=int(6 * S))
        for x, y in ((1150, 460), (1150, 620)): d.rounded_rectangle([Q(x - 50, y - 40), Q(x + 50, y + 40)], radius=int(10 * S), outline=DIM, width=int(3 * S))
        ang = math.radians(90 * ease((t - 0.4) / 0.4))
        hx, hy = 900, 600
        d.line([Q(hx, hy), Q(hx - 120 * math.sin(ang), hy - 120 * math.cos(ang))], fill=AMBER, width=int(10 * S))
        d.rectangle([Q(300, 340), Q(900, 740)], outline=DIM, width=int(3 * S))
        d.text(Q(600, 300), "cabin", font=font("Bold", 28, mono=True), fill=DIM, anchor="mm")
        d.text(Q(1150, 300), "flight deck", font=font("Bold", 28, mono=True), fill=DIM, anchor="mm")
        if t > 0.8:
            for i in range(6):
                u = (t * 0.9 + i / 6) % 1.0
                y = 470 + i * 26
                d.line([Q(1100 - 500 * u, y), Q(1040 - 500 * u, y)], fill=fade(PAPER, 1 - u), width=int(3 * S))
        d.text(Q(960, 880), "designed to open in a rapid depressurization", font=font("Bold", 34, mono=True), fill=AMBER, anchor="mm")
        d.text(Q(960, 940), "not in the crews' manuals at the time", font=font("Medium", 32), fill=DIM, anchor="mm")
    return draw

def masks(tag, n=6):
    """Looking forward down a cabin: the oxygen masks drop from above the seats."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.arc([Q(260, 120), Q(1660, 1500)], 200, 340, fill=LINE, width=int(4 * S))
        d.line([Q(260, 900), Q(1660, 900)], fill=LINE, width=int(4 * S))
        for side, xs in ((0, (420, 560, 700)), (1, (1220, 1360, 1500))):
            for x in xs:
                d.rounded_rectangle([Q(x - 60, 640), Q(x + 60, 880)], radius=int(14 * S), outline=DIM, width=int(3 * S))
            d.rectangle([Q(xs[0] - 70, 330), Q(xs[-1] + 70, 370)], outline=DIM, width=int(3 * S))
            for i, x in enumerate(xs):
                k = ease((t - 0.3 - i * 0.12 - side * 0.2) / 0.5)
                y = 370 + 200 * k + 8 * math.sin(t * 3 + i)
                d.line([Q(x, 370), Q(x, y)], fill=PAPER, width=int(2 * S))
                d.ellipse([Q(x - 24, y), Q(x + 24, y + 40)], outline=AMBER, width=int(4 * S))
        d.text(Q(960, 970), "every mask in the cabin dropped", font=font("Bold", 34, mono=True), fill=LINE, anchor="mm")
    return draw

def bolt_hole(tag):
    """A bolt hole, magnified: the faint washer outline, and no marks from a bolt."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        cx, cy = 760, 540
        d.rounded_rectangle([Q(cx - 300, cy - 260), Q(cx + 300, cy + 260)], radius=int(30 * S), fill=(30, 38, 54), outline=LINE, width=int(4 * S))
        d.ellipse([Q(cx - 150, cy - 150), Q(cx + 150, cy + 150)], outline=fade(PAPER, 0.25), width=int(3 * S))
        d.ellipse([Q(cx - 80, cy - 80), Q(cx + 80, cy + 80)], fill=BG, outline=LINE, width=int(5 * S))
        r = 360; a = t * 0.7
        d.ellipse([Q(cx + r * 0.0 - 190, cy - 190), Q(cx + 190, cy + 190)], outline=AMBER, width=int(5 * S)) if t > 0.5 else None
        items = ["no contact damage", "no deformation", "paint undisturbed", "faint washer outline: a bolt was there once"]
        for i, s in enumerate(items):
            if t > 0.8 + i * 0.9:
                d.text(Q(1140, 380 + i * 90), s, font=font("SemiBold", 36), fill=AMBER if i == 3 else LINE)
        d.text(Q(960, 960), "all four bolt holes looked like this", font=font("Bold", 32, mono=True), fill=DIM, anchor="mm")
    return draw

def photo_18_39(tag):
    """Drawing of what the 18:39 photo showed (NTSB figure 18): plug closed; at the three visible bolt spots, nothing."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        cx, cy = 900, 540
        d.rounded_rectangle([Q(cx - 230, cy - 330), Q(cx + 230, cy + 330)], radius=int(40 * S), outline=LINE, width=int(5 * S))
        d.rounded_rectangle([Q(cx - 90, cy - 150), Q(cx + 90, cy + 40)], radius=int(40 * S), outline=DIM, width=int(4 * S))
        spots = [(cx - 260, cy - 260, "fwd upper guide", True), (cx + 260, cy - 260, "aft upper guide", False),
                 (cx - 260, cy + 290, "fwd lower hinge", True), (cx + 260, cy + 290, "aft lower hinge", True)]
        for i, (x, y, name, seen) in enumerate(spots):
            if t < 0.6 + i * 0.6: continue
            if seen:
                d.ellipse([Q(x - 40, y - 40), Q(x + 40, y + 40)], outline=RED, width=int(5 * S))
                d.text(Q(x + (56 if x > cx else -56), y), "no bolt", font=font("Bold", 28, mono=True), fill=RED, anchor="lm" if x > cx else "rm")
            else:
                d.rectangle([Q(x - 44, y - 44), Q(x + 44, y + 44)], fill=(40, 44, 56))
                d.text(Q(x + 60, y), "out of view", font=font("Bold", 26, mono=True), fill=DIM, anchor="lm")
        d.text(Q(1360, 420), "19 SEP 2023", font=font("Bold", 40, mono=True), fill=PAPER, anchor="lm")
        d.text(Q(1360, 480), "about 18:39", font=font("Bold", 40, mono=True), fill=AMBER, anchor="lm")
        d.text(Q(1360, 560), "text message photo:", font=font("Medium", 30), fill=DIM, anchor="lm")
        d.text(Q(1360, 600), "plug closed", font=font("Medium", 30), fill=LINE, anchor="lm")
        d.text(Q(960, 1000), "drawing after NTSB figure 18", font=font("Medium", 24), fill=DIM, anchor="mm")
    return draw

def barriers(tag, labels):
    """The report's list of defences that failed (NTSB 2.4.3), drawn as slices whose holes line up."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        n = len(labels); x0 = 300; gap = 1320 / (n - 1)
        for i, lab in enumerate(labels):
            x = x0 + i * gap
            on = t > 0.4 + i * 0.7
            d.polygon([Q(x - 30, 300), Q(x + 30, 260), Q(x + 30, 700), Q(x - 30, 740)], outline=AMBER if on else DIM, fill=(28, 34, 48))
            d.ellipse([Q(x - 18, 480), Q(x + 18, 540)], fill=BG, outline=RED if on else DIM, width=int(3 * S))
            if on:
                for j, part in enumerate(textwrap.wrap(lab, 14)):
                    d.text(Q(x, 790 + j * 34), part, font=font("Medium", 26), fill=LINE, anchor="mm")
        k = ease((t - 0.4 - n * 0.7) / 1.5)
        if k > 0: d.line([Q(160, 510), Q(160 + 1600 * k, 510)], fill=RED, width=int(5 * S))
    return draw

def enhancement(tag):
    """The design enhancement (NTSB 1.12.2.7): two secondary retention devices, and lanyards that keep a removed bolt hanging in sight."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        cx, cy = 820, 540
        d.rounded_rectangle([Q(cx - 230, cy - 330), Q(cx + 230, cy + 330)], radius=int(40 * S), outline=LINE, width=int(5 * S))
        for i, (x, y) in enumerate(((cx - 260, cy - 260), (cx + 260, cy - 260), (cx - 260, cy + 290), (cx + 260, cy + 290))):
            d.rectangle([Q(x - 30, y - 22), Q(x + 30, y + 22)], outline=LINE, width=int(3 * S))
            sw = 10 * math.sin(t * 2 + i)
            if t > 1.0:
                d.line([Q(x, y + 22), Q(x + sw, y + 110)], fill=AMBER, width=int(2 * S))
                d.rounded_rectangle([Q(x + sw - 8, y + 110), Q(x + sw + 8, y + 160)], radius=int(4 * S), fill=PAPER)
        if t > 2.2:
            for y in (cy - 80, cy + 120):
                d.rectangle([Q(cx - 250, y - 16), Q(cx - 180, y + 16)], fill=GREEN); d.rectangle([Q(cx + 180, y - 16), Q(cx + 250, y + 16)], fill=GREEN)
        d.text(Q(1220, 400), "lanyards:", font=font("Bold", 34, mono=True), fill=AMBER, anchor="lm")
        d.text(Q(1220, 450), "a removed bolt stays in sight", font=font("Medium", 30), fill=LINE, anchor="lm")
        if t > 2.2:
            d.text(Q(1220, 580), "retention devices:", font=font("Bold", 34, mono=True), fill=GREEN, anchor="lm")
            d.text(Q(1220, 630), "stop it rising without bolts", font=font("Medium", 30), fill=LINE, anchor="lm")
            d.text(Q(1220, 675), "wall panels won't fit unless engaged", font=font("Medium", 30), fill=LINE, anchor="lm")
        d.text(Q(960, 1045), "Boeing and Spirit AeroSystems design · certification pending in the report", font=font("Medium", 24), fill=DIM, anchor="mm")
    return draw

def gap(tag):
    """The lower edge of the unbolted right plug at three heights (NTSB 1.10.1.2): the gap a walkaround would have to notice."""
    vals = [("fully down", 0.079), ("middle", 0.315), ("point of instability", 0.630)]
    def draw(d, t):
        grid(d); stamp(d, tag)
        for i, (lab, v) in enumerate(vals):
            x = 380 + i * 580
            if t < 0.3 + i * 1.0: continue
            g = 18 + v * 160
            d.rectangle([Q(x - 200, 300), Q(x + 200, 600)], outline=LINE, width=int(4 * S))
            d.rectangle([Q(x - 240, 600 + g), Q(x + 240, 700 + g)], outline=DIM, width=int(4 * S))
            d.text(Q(x, 890), f'{v:.3f}"', font=font("Bold", 52, mono=True), fill=AMBER if i < 2 else RED, anchor="mm")
            d.text(Q(x, 955), lab, font=font("Medium", 32), fill=LINE, anchor="mm")
        d.text(Q(960, 1030), "gap at the lower edge, outside (gap exaggerated)", font=font("Medium", 28), fill=DIM, anchor="mm")
    return draw
