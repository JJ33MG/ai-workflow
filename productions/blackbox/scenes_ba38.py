"""Drawings only British Airways 38 needs (4 Dec): the fuel path through the fuel-oil heat exchanger where ice gathered,
a fuel thermometer, and the last approach to Heathrow's runway 27L, ending short of it. Illustrations, not to scale."""
import math
from bbkit import *

ICE = (170, 215, 235)

def fuel_path(tag, ice=0.0, release_at=None, labels=("fuel tank", "pumps", "fuel-oil heat exchanger", "engine")):
    """Fuel flows from the tank through the pumps to the heat exchanger and on to the engine.
    ice (0..1): ice crystals building up on the face of the heat exchanger. release_at: second the ice breaks loose."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        boxes = [(160, 420, 460, 660), (600, 480, 780, 600), (920, 380, 1240, 700), (1380, 440, 1760, 640)]
        for (x0, y0, x1, y1), name in zip(boxes, labels):
            d.rounded_rectangle([Q(x0, y0), Q(x1, y1)], radius=int(16 * S), outline=LINE, width=int(4 * S))
            d.text(Q((x0 + x1) / 2, y1 + 50), name, font=font("SemiBold", 30), fill=DIM, anchor="mm")
        for k in range(12):  # tubes inside the heat exchanger
            y = 400 + k * 25
            d.line([Q(960, y), Q(1220, y)], fill=DIM, width=int(2 * S))
        for (a, b) in ((460, 600), (780, 920), (1240, 1380)):
            d.line([Q(a, 540), Q(b, 540)], fill=AMBER, width=int(8 * S))
        released = release_at is not None and t > release_at
        k = 0.0 if released else ease(t / 4.0) * ice
        for j in range(int(60 * k)):  # crystals stuck to the face of the exchanger
            y = 390 + (j * 37) % 300; x = 930 + (j * 13) % 22
            d.polygon([Q(x, y - 8), Q(x + 7, y), Q(x, y + 8), Q(x - 7, y)], fill=ICE)
        n = 30 if not released else 30
        for j in range(n):  # fuel (and once released, ice) moving along
            u = (t * 0.35 + j / n) % 1.0
            x = 460 + (1380 - 460) * u
            if x > 930 and x < 960 and k > 0.6 and not released: continue  # blocked at the face
            col = ICE if released and 880 < x < 1380 and j % 3 == 0 else AMBER
            d.ellipse([Q(x - 6, 534), Q(x + 6, 546)], fill=col)
    return draw

def thermometer(tag, readings, unit="°C", lo=-40, hi=10):
    """A fuel thermometer stepping through readings: (label, value)."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        i = min(len(readings) - 1, int(t / 1.6))
        label, v = readings[i]
        x, y0, y1 = 760, 220, 860
        d.rounded_rectangle([Q(x - 30, y0), Q(x + 30, y1)], radius=int(30 * S), outline=LINE, width=int(4 * S))
        d.ellipse([Q(x - 55, y1 - 20), Q(x + 55, y1 + 90)], outline=LINE, width=int(4 * S))
        frac = (v - lo) / (hi - lo)
        yv = y1 - (y1 - y0) * frac
        col = ICE if v < 0 else AMBER
        d.rectangle([Q(x - 16, yv), Q(x + 16, y1 + 20)], fill=col); d.ellipse([Q(x - 40, y1), Q(x + 40, y1 + 75)], fill=col)
        for tick in range(lo, hi + 1, 10):
            yt = y1 - (y1 - y0) * (tick - lo) / (hi - lo)
            d.line([Q(x + 34, yt), Q(x + 60, yt)], fill=DIM, width=int(2 * S))
            d.text(Q(x + 70, yt), f"{tick}", font=font("Bold", 24, mono=True), fill=DIM, anchor="lm")
        d.text(Q(1060, 460), f"{v} {unit}", font=font("ExtraBold", 110), fill=col, anchor="lm")
        d.text(Q(1060, 580), label, font=font("SemiBold", 36), fill=LINE, anchor="lm")
    return draw

def short_final(tag, points, runway_x=(1180, 1820), ground_y=820, touchdown_label="", show_at=0.0):
    """Side view of the last approach: points = (x, y) path in screen pixels ending on the ground before the runway."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.rectangle([Q(0, ground_y), Q(W, H)], fill=(26, 40, 34))
        d.rectangle([Q(runway_x[0], ground_y - 6), Q(runway_x[1], ground_y + 10)], fill=(60, 66, 80))
        d.text(Q(runway_x[0] + 20, ground_y + 40), "runway 27L", font=font("SemiBold", 30), fill=LINE)
        d.line([Q(runway_x[0], ground_y - 30), Q(runway_x[0], ground_y + 30)], fill=PAPER, width=int(4 * S))
        u = ease((t - show_at) / 6.0)
        n = max(2, int(len(points) * u))
        pts = points[:n]
        d.line([Q(*p) for p in pts], fill=AMBER, width=int(5 * S))
        x, y = pts[-1]
        d.polygon([Q(x - 26, y - 10), Q(x + 30, y), Q(x - 26, y + 10)], fill=AMBER)
        if u >= 1.0 and touchdown_label:
            d.text(Q(x, ground_y + 90), touchdown_label, font=font("Bold", 32, mono=True), fill=RED, anchor="mm")
    return draw
