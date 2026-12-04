"""Drawings only Air France 358 needs (4 Dec): a thunderstorm over the runway, the overrun into the ravine,
and the aircraft's exits seen from above with the slides that could and could not be used. Illustrations, not to scale."""
import math
from bbkit import *

RAIN = (110, 140, 190)

def storm(tag, lightning=True):
    def draw(d, t):
        grid(d); stamp(d, tag)
        for i in range(7):  # the cloud base
            x = 200 + i * 260
            d.ellipse([Q(x - 220, 120 + (i % 2) * 40), Q(x + 220, 400 + (i % 2) * 40)], fill=(34, 40, 56))
        for i in range(120):  # rain
            x = (i * 53 + t * 120) % W; y = 380 + ((i * 97 + t * 900) % 600)
            d.line([Q(x, y), Q(x - 14, y + 40)], fill=RAIN, width=int(2 * S))
        d.rectangle([Q(0, 900), Q(W, H)], fill=(30, 34, 44))
        d.rectangle([Q(300, 930), Q(1620, 960)], fill=(60, 66, 80))
        if lightning and int(t * 2.3) % 5 == 0:
            x = 600 + (int(t * 2.3) * 271) % 800
            pts = [(x, 360), (x - 40, 520), (x + 30, 560), (x - 30, 760), (x + 10, 900)]
            d.line([Q(*p) for p in pts], fill=PAPER, width=int(6 * S))
    return draw

def overrun(tag, runway_m, touchdown_m, exit_speed=None, ravine=True, show_s=6.0, unit="m"):
    """Top-down runway: touchdown point, where the aircraft left the end, and the ravine beyond it."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        x0, x1, y = 160, 1500, 520
        d.rectangle([Q(x0, y - 60), Q(x1, y + 60)], fill=(44, 48, 60), outline=DIM, width=int(3 * S))
        for x in range(x0 + 40, x1 - 40, 110): d.rectangle([Q(x, y - 5), Q(x + 55, y + 5)], fill=DIM)
        d.text(Q(x0, y - 110), f"runway 24L · {runway_m:,} {unit}", font=font("Bold", 32, mono=True), fill=LINE)
        if ravine:
            d.polygon([Q(1640, 300), Q(1760, 300), Q(1800, 760), Q(1600, 760)], fill=(16, 30, 28), outline=GREEN)
            d.text(Q(1700, 800), "ravine", font=font("SemiBold", 30), fill=GREEN, anchor="mm")
        xt = x0 + (x1 - x0) * touchdown_m / runway_m
        d.line([Q(xt, y - 80), Q(xt, y + 80)], fill=AMBER, width=int(4 * S))
        d.text(Q(xt, y + 120), f"touchdown ≈ {touchdown_m:,} {unit}", font=font("Bold", 30, mono=True), fill=AMBER, anchor="mm")
        d.rectangle([Q(x0, y - 60), Q(xt, y + 60)], fill=fade(DIM, 0.35))
        u = ease(t / show_s)
        xe = xt + (1700 - xt) * u
        d.line([Q(xt, y), Q(xe, y + (40 if xe > x1 else 0))], fill=RED, width=int(5 * S))
        d.polygon([Q(xe - 24, y - 12), Q(xe + 22, y), Q(xe - 24, y + 12)], fill=RED)
        if u > 0.95 and exit_speed:
            d.text(Q(x1, y - 110), f"off the end at about {exit_speed}", font=font("Bold", 30, mono=True), fill=RED, anchor="mm")
    return draw

def exits(tag, doors, note=""):
    """The A340 from above with its eight floor-level exits. doors: list of 8 states, 'used' (slide), 'jump' (used without
    a working slide), 'no' or 'unknown' (left side front to back, then right side front to back)."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        cx, cy = 960, 540
        d.rounded_rectangle([Q(cx - 760, cy - 70), Q(cx + 760, cy + 70)], radius=int(70 * S), outline=LINE, width=int(4 * S))
        d.polygon([Q(cx - 120, cy - 70), Q(cx + 120, cy - 70), Q(cx - 60, cy - 400), Q(cx - 160, cy - 400)], outline=LINE)
        d.polygon([Q(cx - 120, cy + 70), Q(cx + 120, cy + 70), Q(cx - 60, cy + 400), Q(cx - 160, cy + 400)], outline=LINE)
        xs = [cx + 560, cx + 260, cx - 280, cx - 620]
        col = {"used": GREEN, "no": RED, "unknown": DIM, "jump": AMBER}
        for i, state in enumerate(doors[:8]):
            if t < 0.4 * i: continue
            side = -1 if i < 4 else 1
            x = xs[i % 4]; y = cy + side * 70
            d.rectangle([Q(x - 30, y - 12), Q(x + 30, y + 12)], fill=col[state])
            if state == "used":
                d.polygon([Q(x - 26, y + side * 12), Q(x + 26, y + side * 12), Q(x + 46, y + side * 150), Q(x - 46, y + side * 150)], outline=GREEN, width=int(3 * S))
        for i, name in enumerate(["L1", "L2", "L3", "L4", "R1", "R2", "R3", "R4"]):
            side = -1 if i < 4 else 1
            d.text(Q(xs[i % 4], cy + side * 35), name, font=font("Bold", 24, mono=True), fill=DIM, anchor="mm")
        d.text(Q(cx + 840, cy), "nose →", font=font("Bold", 26, mono=True), fill=DIM, anchor="lm")
        if note: d.text(Q(cx, 980), note, font=font("SemiBold", 32), fill=LINE, anchor="mm")
    return draw

def ravine_fire(tag):
    """The aircraft stopped in the ravine; smoke and fire rising behind it, slides out at the front."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.polygon([Q(0, 700), Q(600, 700), Q(900, 920), Q(1300, 920), Q(1600, 700), Q(W, 700), Q(W, H), Q(0, H)], fill=(20, 34, 30))
        plane_side(d, 1080, 830, s=1.1, nose_down=6)
        for i in range(10):
            fx = 820 + i * 50; fl = 60 + 50 * math.sin(t * 7 + i)
            d.polygon([Q(fx, 880), Q(fx + 24, 880 - fl * 2), Q(fx + 48, 880)], fill=RED if i % 2 else AMBER)
        for i in range(16):
            u = (t * 0.2 + i / 16) % 1.0
            r = 40 + 90 * u
            d.ellipse([Q(860 + 30 * math.sin(i) - r, 700 - 380 * u - r), Q(860 + 30 * math.sin(i) + r, 700 - 380 * u + r)], fill=fade((70, 70, 74), 0.8 - 0.6 * u))
    return draw
