"""Drawings only SAS 751 needs (5 Dec): an MD-81 with its engines at the tail, the wing with clear ice on top,
ice going from the wing into the engines, and the aircraft broken in three in a field. Illustrations, not to scale."""
import math
from bbkit import *

ICE = (170, 215, 235)
SNOW = (210, 218, 228)

def md81_side(d, cx, cy, s=1.0, col=LINE, pieces=0.0):
    """An MD-80 in side view: long thin body, T-tail, two engines on the rear fuselage. pieces (0..1) breaks it in three."""
    def p(x, y, off=0): return Q(cx + (x + off) * s, cy + y * s)
    gap = 60 * pieces
    nose = [(140, -30), (360, -30), (420, -14), (440, 4), (420, 22), (360, 30), (140, 30)]
    mid = [(-160, -30), (140, -30), (140, 30), (-160, 30)]
    tail = [(-460, -30), (-160, -30), (-160, 30), (-420, 30), (-470, 6)]
    for poly, off in ((nose, gap), (mid, 0), (tail, -gap)):
        d.polygon([p(x, y, off) for x, y in poly], fill=BG); d.line([p(x, y, off) for x, y in poly + [poly[0]]], fill=col, width=int(3 * S))
    d.line([p(-400, -30, -gap), p(-430, -190, -gap), p(-380, -190, -gap), p(-330, -30, -gap)], fill=col, width=int(3 * S))  # fin
    d.line([p(-470, -190, -gap), p(-330, -190, -gap)], fill=col, width=int(4 * S))  # T-tail
    d.rounded_rectangle([p(-330, -62, -gap), p(-200, -30, -gap)], radius=int(14 * s * S), outline=col, width=int(3 * S))  # rear engine
    d.line([p(-20, 10), p(-60, 60), p(80, 60), p(120, 10)], fill=col, width=int(3 * S))  # wing
    for x in range(-120, 340, 34):
        off = gap if x >= 140 else 0
        d.ellipse([p(x, -16, off), p(x + 12, -4, off)], outline=col, width=int(2 * S))

def md81_card(tag, label, pieces=0.0):
    def draw(d, t):
        grid(d); stamp(d, tag)
        md81_side(d, 960 + 12 * math.sin(t * 0.6), 520, s=1.5, pieces=pieces)
        d.text(Q(960, 860), label, font=font("SemiBold", 40), fill=LINE, anchor="mm")
    return draw

def wing_ice(tag, show_ice=True, label="clear ice: hard to see, hard to feel"):
    """A wing cross-section with a sheet of clear ice on the upper surface and slush/frost underneath."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        top = [(260 + i * 70, 560 - 160 * math.sin(math.pi * min(1, (i / 20) ** 0.6))) for i in range(21)]
        bot = [(1660 - i * 70, 600 + 30 * math.sin(math.pi * i / 20)) for i in range(21)]
        d.polygon([Q(*q) for q in top + bot], fill=(30, 36, 50), outline=LINE)
        if show_ice:
            k = ease(t / 2.5)
            n = int(len(top) * k)
            if n > 1:
                d.line([Q(x, y - 14) for x, y in top[:n]], fill=ICE, width=int(10 * S))
            d.text(Q(960, 300), label, font=font("Bold", 34, mono=True), fill=ICE, anchor="mm")
        d.text(Q(960, 760), "wing, seen from the side (illustration)", font=font("Medium", 28), fill=DIM, anchor="mm")
    return draw

def ice_into_engines(tag):
    """Pieces of ice leave the wing root and fly back into the engines on the tail."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        md81_side(d, 1000, 540, s=1.6)
        for i in range(12):
            u = ((t * 0.5 + i / 12) % 1.0)
            x = 1000 + 1.6 * (40 - 340 * u); y = 540 + 1.6 * (10 - 60 * u) + 10 * math.sin(i * 2.1)
            d.polygon([Q(x, y - 9), Q(x + 10, y), Q(x, y + 9), Q(x - 10, y)], fill=ICE)
    return draw

def surge_bars(tag, rows):
    """Engine pressure ratio per engine, flickering as the engines surge: rows = (name, colour)."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        for i, (name, col) in enumerate(rows):
            y = 380 + i * 260
            v = 0.75 + 0.25 * math.sin(t * (9 + i * 3)) * (1 if t > 0.8 else 0)
            v = max(0.05, v - max(0.0, t - 4.0) * 0.25)
            d.text(Q(220, y - 70), name, font=font("Bold", 40, mono=True), fill=LINE)
            d.rectangle([Q(220, y), Q(1500, y + 80)], outline=DIM, width=int(3 * S))
            d.rectangle([Q(220, y), Q(220 + 1280 * v, y + 80)], fill=col)
            if t > 0.8 and int(t * 4) % 2 == 0:
                d.text(Q(1560, y + 40), "SURGE", font=font("Bold", 40, mono=True), fill=RED, anchor="lm")
    return draw

def field(tag, pieces=1.0, trees=True):
    """The snowy field at Gottröra: the fuselage in three pieces, trees behind it."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.rectangle([Q(0, 700), Q(W, H)], fill=(52, 58, 70))
        for i in range(90):
            x = (i * 151) % W; y = 710 + (i * 37) % 360
            d.ellipse([Q(x - 3, y - 2), Q(x + 3, y + 2)], fill=SNOW)
        if trees:
            for i in range(11):
                x = 100 + i * 170; h = 160 + (i * 53) % 90
                d.polygon([Q(x, 700 - h), Q(x - 50, 700), Q(x + 50, 700)], fill=(26, 52, 42))
        md81_side(d, 960, 700, s=1.3, pieces=ease(t / 2.0) * pieces)
    return draw
