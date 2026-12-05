"""Drawings only Alaska Airlines 1282 needs (5 Dec): the cabin seat map around row 26 with the door plug,
the plug itself with its four bolts, the hole after it left, and a cabin altitude chart. Illustrations, not to scale."""
import math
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
