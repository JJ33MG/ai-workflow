"""Drawings only Qantas 32 needs (3 Dec): the A380 seen from above with its damage, an ECAM-style screen,
the runway the crew had left, and the No. 1 engine that would not stop. Illustrations, not to scale."""
import math
from bbkit import *

def a380_top(d, cx, cy, s=1.0, hit=0.0, leak=0.0, col=LINE):
    """An A380 seen from above, nose up. hit (0..1) draws the No. 2 engine bursting and debris through the left wing;
    leak (0..1) draws the fuel trailing from the left wing."""
    def p(x, y): return Q(cx + x * s, cy + y * s)
    w = int(3 * S)
    body = [(-34, -400), (-22, -440), (0, -455), (22, -440), (34, -400), (36, 330), (20, 420), (0, 440), (-20, 420), (-36, 330)]
    wing_l = [(-34, -60), (-470, 140), (-480, 175), (-34, 60)]
    wing_r = [(34, -60), (470, 140), (480, 175), (34, 60)]
    tail_l = [(-30, 330), (-190, 400), (-190, 420), (-24, 400)]
    tail_r = [(30, 330), (190, 400), (190, 420), (24, 400)]
    for poly in (wing_l, wing_r, tail_l, tail_r, body):
        d.polygon([p(*q) for q in poly], fill=BG); d.line([p(*q) for q in poly + [poly[0]]], fill=col, width=w)
    # four engines: 1 and 2 on the left wing (outboard, inboard), 3 and 4 on the right
    engines = {1: (-330, 40), 2: (-170, -20), 3: (170, -20), 4: (330, 40)}
    for n, (ex, ey) in engines.items():
        c = RED if (n == 2 and hit > 0) else col
        d.rounded_rectangle([p(ex - 22, ey - 70), p(ex + 22, ey + 40)], radius=int(10 * S), outline=c, width=w)
        d.text(p(ex, ey + 70), str(n), font=font("Bold", 26, mono=True), fill=c, anchor="mm")
    if hit > 0:
        ex, ey = engines[2]
        for i in range(9):  # debris fanning out from the burst disc, through the wing and the belly
            ang = math.radians(-70 + i * 18)
            r = 60 + 260 * ease(hit) * (0.6 + 0.4 * ((i * 37) % 10) / 10)
            d.line([p(ex, ey), p(ex + r * math.cos(ang) * 0.7, ey + r * math.sin(ang))], fill=AMBER if i % 2 else RED, width=int(2 * S))
        d.ellipse([p(ex - 30 * hit, ey - 30 * hit), p(ex + 30 * hit, ey + 30 * hit)], outline=RED, width=int(4 * S))
    if leak > 0:
        for i in range(14):
            y0 = 120 + i * 28 * ease(leak)
            d.line([p(-260 - i % 3 * 18, y0), p(-262 - i % 3 * 18, y0 + 16)], fill=AMBER, width=int(3 * S))

def a380_scene(tag, hit_at=None, leak_at=None, label=None):
    def draw(d, t):
        grid(d); stamp(d, tag)
        hit = 0.0 if hit_at is None else max(0.0, min(1.0, (t - hit_at) / 1.2))
        leak = 0.0 if leak_at is None else max(0.0, min(1.0, (t - leak_at) / 3.0))
        a380_top(d, 960, 560, s=1.05, hit=hit, leak=leak)
        if label: d.text(Q(1500, 980), label, font=font("SemiBold", 34), fill=LINE, anchor="mm")
    return draw

def ecam(tag, messages, per=0.9, title="ECAM (ILLUSTRATION)"):
    """An ECAM-style screen; messages appear one by one. messages: (text, colour)."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.rounded_rectangle([Q(460, 170), Q(1460, 930)], radius=int(18 * S), fill=(6, 8, 12), outline=DIM, width=int(4 * S))
        d.text(Q(960, 210), title, font=font("Bold", 24, mono=True), fill=DIM, anchor="mm")
        shown = min(len(messages), int(t / per) + 1)
        for i, (txt, c) in enumerate(messages[:shown]):
            d.text(Q(520, 270 + i * 58), txt, font=font("Bold", 34, mono=True), fill=c)
        if shown < len(messages) or int(t * 2) % 2 == 0:
            d.rectangle([Q(520, 270 + shown * 58 + 8), Q(540, 270 + shown * 58 + 40)], fill=GREEN)
    return draw

def runway(tag, total_m, needed_m, left_m, labels=("needed", "left over")):
    """The runway: the length the landing used against the length still ahead."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        x0, x1, y = 180, 1740, 560
        d.rectangle([Q(x0, y - 70), Q(x1, y + 70)], fill=(30, 34, 44), outline=DIM, width=int(3 * S))
        for x in range(x0 + 40, x1 - 40, 120): d.rectangle([Q(x, y - 6), Q(x + 60, y + 6)], fill=DIM)
        a = ease(t / 2.5)
        xn = x0 + (x1 - x0) * needed_m / total_m * a
        d.rectangle([Q(x0, y - 70), Q(xn, y + 70)], outline=AMBER, width=int(6 * S))
        d.text(Q(x0, y - 120), f"{total_m:,} m runway", font=font("Bold", 34, mono=True), fill=LINE)
        if t > 2.6:
            if labels[0]: d.text(Q((x0 + xn) / 2, y + 120), f"{labels[0]}: {needed_m:,} m", font=font("Bold", 36, mono=True), fill=AMBER, anchor="mm")
            d.text(Q((xn + x1) / 2, y + 120), f"{labels[1]}: {left_m:,} m", font=font("Bold", 36, mono=True), fill=GREEN, anchor="mm")
    return draw

def engine_foam(tag):
    """On the ground: the aircraft stopped, fire trucks spraying foam at the No. 1 engine that still runs."""
    def draw(d, t):
        grid(d); stamp(d, tag)
        d.rectangle([Q(0, 760), Q(W, H)], fill=(30, 34, 44))
        cx, cy = 900, 630
        a380_top_side(d, cx, cy)
        k = ease(t / 3.0)
        gx, gy = cx - 60 * 1.3, cy + 48 * 1.3  # the outer engine on this side
        d.text(Q(gx, cy + 170), "No. 1 engine: still running", font=font("Bold", 30, mono=True), fill=AMBER, anchor="mm")
        for i, tx in enumerate((260, 1640)):
            d.rectangle([Q(tx - 110, 690), Q(tx + 110, 760)], fill=RED); d.rectangle([Q(tx - 60, 650), Q(tx + 40, 690)], fill=RED)
            for j in range(18):
                u = (j / 18 + t * 0.6) % 1.0 * k
                x = tx + (gx - tx) * u; y = 650 + (gy - 650) * u - 160 * math.sin(math.pi * u)
                d.ellipse([Q(x - 8, y - 8), Q(x + 8, y + 8)], fill=PAPER)
    return draw

def a380_top_side(d, cx, cy):
    """A double-deck airliner in side view, on its wheels (the A380 outline: two rows of windows)."""
    plane_side(d, cx, cy, s=1.3, engines=2)
    for x in range(-300, 250, 36): d.ellipse([Q(cx + x * 1.3, cy - 46 * 1.3), Q(cx + (x + 12) * 1.3, cy - 34 * 1.3)], outline=LINE, width=int(2 * S))
    for x in (-60, 60): d.ellipse([Q(cx + x * 1.3 - 18, cy + 80), Q(cx + x * 1.3 + 18, cy + 116)], outline=LINE, width=int(3 * S))
