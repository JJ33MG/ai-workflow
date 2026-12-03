"""Drawings only KLM 867 needs (3 Dec): Redoubt erupting, a 747 inside the ash cloud, and the inside of a jet engine
where the ash melts. Illustrations, not to scale."""
import math
from bbkit import *

ASH = (110, 104, 96)

def volcano(tag, plume=1.0, label="Redoubt Volcano, Alaska"):
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.polygon([Q(260, 940), Q(860, 470), Q(960, 455), Q(1060, 470), Q(1660, 940)], fill=(34, 40, 54), outline=LAND)
        d.polygon([Q(820, 505), Q(900, 470), Q(960, 480), Q(1020, 470), Q(1100, 505), Q(960, 520)], fill=PAPER)  # snow
        k = ease(t / 3.0) * plume
        for i in range(26):  # the ash column climbs and spreads
            u = (i / 26)
            h = 300 * u * k
            r = 40 + 150 * u * k
            x = 960 + 160 * u * k * math.sin(i * 1.3 + t * 0.4)
            d.ellipse([Q(x - r, 455 - h - r * 0.45), Q(x + r, 455 - h + r * 0.45)], fill=fade(ASH, 0.35 + 0.4 * (1 - u)))
        d.text(Q(960, 990), label, font=font("SemiBold", 32), fill=DIM, anchor="mm")
    return draw

def in_ash(tag, glow=False):
    """The 747 inside the cloud: everything goes brown. glow draws St Elmo's fire, which no source reports for KLM 867: keep it off there."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        k = ease(t / 2.0)
        for i in range(140):
            x = (i * 137 + t * 380) % W; y = (i * 71) % H
            d.ellipse([Q(x - 3, y - 3), Q(x + 3, y + 3)], fill=fade(ASH, 0.5 * k))
        d.rectangle([Q(0, 0), Q(W, H)], outline=fade(ASH, k), width=int(30 * S))
        plane_side(d, 960, 540, s=1.4, engines=2)
        if glow:
            for j in range(6):
                a = t * 7 + j
                x = 960 + 1.4 * 400 + 30 * math.cos(a); y = 540 - 1.4 * 20 + 20 * math.sin(a * 1.3)
                d.line([Q(x, y), Q(x + 30 * math.cos(a * 2), y + 30 * math.sin(a * 2))], fill=(150, 190, 255), width=int(3 * S))
    return draw

def engine_cut(tag, melt=True):
    """A jet engine cut open: air in, compressor, combustor (very hot), turbine. Ash melts in the fire and sets as glass on the turbine vanes."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        y0, y1 = 340, 740
        d.line([Q(220, y0), Q(1700, y0 + 60)], fill=LINE, width=int(4 * S)); d.line([Q(220, y1), Q(1700, y1 - 60)], fill=LINE, width=int(4 * S))
        for i in range(8):  # compressor stages
            x = 420 + i * 55
            d.line([Q(x, 380 + i * 6), Q(x, 700 - i * 6)], fill=LINE, width=int(4 * S))
        d.rounded_rectangle([Q(900, 440), Q(1180, 640)], radius=int(30 * S), outline=AMBER, width=int(4 * S))  # combustor
        for i in range(5):
            fx = 940 + i * 50; fl = 30 + 20 * math.sin(t * 9 + i)
            d.polygon([Q(fx, 600), Q(fx + 20, 600 - fl * 2), Q(fx + 40, 600)], fill=RED)
        for i in range(4):  # turbine
            x = 1300 + i * 70
            d.line([Q(x, 420), Q(x, 660)], fill=LINE, width=int(6 * S))
        d.text(Q(500, 790), "compressor", font=font("SemiBold", 30), fill=DIM, anchor="mm")
        d.text(Q(1040, 790), "combustor", font=font("SemiBold", 30), fill=AMBER, anchor="mm")
        d.text(Q(1400, 790), "turbine", font=font("SemiBold", 30), fill=DIM, anchor="mm")
        for i in range(30):  # ash particles flowing in
            x = 220 + ((t * 300 + i * 61) % 1100); y = 420 + (i * 47) % 240
            d.ellipse([Q(x - 5, y - 5), Q(x + 5, y + 5)], fill=ASH if x < 900 else RED)
        if melt and t > 2.0:
            k = ease((t - 2.0) / 2.0)
            d.rectangle([Q(1290, 420), Q(1290 + 20 * k, 660)], fill=(160, 210, 220))
            d.text(Q(1300, 360), "melted ash sets as glass", font=font("Bold", 30, mono=True), fill=(160, 210, 220), anchor="mm")
    return draw
