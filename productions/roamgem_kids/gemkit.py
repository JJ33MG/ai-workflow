"""Bumble & the Gem Team: drawing kit for the RoamGem kids' series (pilot, 23 Dec).

An ORIGINAL series (no rocket, no music-painting gimmick, no knee-pat take-off): four kids and Bumble, a round little
camper van with a headlight eye, drive a real RoamGem road trip and do one small task at each hidden gem, with the child
watching. Look: warm, rounded, flat colours with a soft plum outline. Everything is drawn with PIL at 2x (3840x2160) and
downsampled, so the edges stay smooth. Coordinates in this file are in 1920x1080 units; S scales them.
"""
import math
from PIL import Image, ImageDraw, ImageFont

W, H, S = 1920, 1080, 2
OUT = (64, 42, 62)            # soft plum outline, never pure black
FONT = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_f = {}


def font(w, s):
    if (w, s) not in _f: _f[(w, s)] = ImageFont.truetype(FONT.format(w), int(s * S))
    return _f[(w, s)]


def ease(x): x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)


def q(*v): return [int(round(a * S)) for a in v]
def lw(u, base=5.0): return max(2, int(round(base * u * S)))


def ell(d, cx, cy, rx, ry, fill, u=1.0, ol=True, w=5.0):
    d.ellipse(q(cx - rx, cy - ry, cx + rx, cy + ry), fill=fill, outline=OUT if ol else None, width=lw(u, w) if ol else 0)


def rrect(d, x0, y0, x1, y1, r, fill, u=1.0, ol=True, w=5.0):
    d.rounded_rectangle(q(x0, y0, x1, y1), radius=int(r * S), fill=fill, outline=OUT if ol else None, width=lw(u, w) if ol else 0)


def poly(d, pts, fill, u=1.0, ol=True, w=5.0):
    d.polygon([tuple(q(x, y)) for x, y in pts], fill=fill, outline=OUT if ol else None, width=lw(u, w) if ol else 0)


def limb(d, x0, y0, x1, y1, width, fill, u=1.0):
    """A thick rounded limb with an outline: outline-coloured line + round caps, then the fill on top."""
    ow = width + 10 * u
    d.line(q(x0, y0, x1, y1), fill=OUT, width=int(ow * S))
    for x, y in ((x0, y0), (x1, y1)): d.ellipse(q(x - ow / 2, y - ow / 2, x + ow / 2, y + ow / 2), fill=OUT)
    d.line(q(x0, y0, x1, y1), fill=fill, width=int(width * S))
    for x, y in ((x0, y0), (x1, y1)): d.ellipse(q(x - width / 2, y - width / 2, x + width / 2, y + width / 2), fill=fill)


def gem_icon(d, cx, cy, r, fill=(175, 80, 255), u=1.0, ol=True):
    """RoamGem's faceted gem: a crown on top, a point at the bottom."""
    pts = [(cx - r, cy - r * 0.25), (cx - r * 0.55, cy - r * 0.75), (cx + r * 0.55, cy - r * 0.75), (cx + r, cy - r * 0.25), (cx, cy + r)]
    poly(d, pts, fill, u, ol, 4)
    light = tuple(min(255, c + 70) for c in fill)
    poly(d, [(cx - r * 0.55, cy - r * 0.75), (cx - r * 0.15, cy - r * 0.25), (cx - r, cy - r * 0.25)], light, u, False)
    poly(d, [(cx - r * 0.15, cy - r * 0.25), (cx + r * 0.3, cy - r * 0.25), (cx, cy + r)], light, u, False)
    if ol:
        d.line(q(cx - r, cy - r * 0.25, cx + r, cy - r * 0.25), fill=OUT, width=lw(u, 3))


def sparkle(d, cx, cy, r, col=(255, 236, 120)):
    k = r * 0.28
    poly(d, [(cx, cy - r), (cx + k, cy - k), (cx + r, cy), (cx + k, cy + k), (cx, cy + r), (cx - k, cy + k), (cx - r, cy), (cx - k, cy - k)], col, ol=False)


def text(d, x, y, s, size, fill=(255, 255, 255), weight="ExtraBold", anchor="mm", stroke=0, stroke_fill=OUT):
    d.text(q(x, y), s, font=font(weight, size), fill=fill, anchor=anchor, stroke_width=int(stroke * S), stroke_fill=stroke_fill)


def label(d, x, y, s, size=34, bg=(255, 250, 235), fg=OUT, sub=None):
    f = font("ExtraBold", size); tw = d.textlength(s, font=f) / S
    sw = d.textlength(sub, font=font("SemiBold", size * 0.62)) / S if sub else 0
    w = max(tw, sw) + 56; h = size * (1.9 if sub else 1.45)
    rrect(d, x - w / 2, y - h / 2, x + w / 2, y + h / 2, h / 2 if not sub else 26, bg, w=4)
    if sub:
        text(d, x, y - size * 0.33, s, size, fg); text(d, x, y + size * 0.5, sub, size * 0.62, (120, 90, 120), "SemiBold")
    else:
        text(d, x, y + 1, s, size, fg)


# ---------------------------------------------------------------------------------------------------------- the kids
KIDS = {
    "mila": dict(name="Mila", talent="the map reader", skin=(122, 80, 56), u=1.0, phase=0.0),
    "bo":   dict(name="Bo", talent="the explorer", skin=(250, 216, 186), u=1.1, phase=1.3),
    "kiki": dict(name="Kiki", talent="the photographer", skin=(238, 204, 168), u=1.0, phase=2.4),
    "pim":  dict(name="Pim", talent="the youngest, asks every question", skin=(186, 128, 90), u=0.8, phase=3.7),
}


def _eyes(d, hx, hy, u, look, blink, r=1.0, glasses=None):
    for sx in (-1, 1):
        ex, ey = hx + sx * 27 * u + look * 7 * u, hy - 4 * u
        if blink:
            d.arc(q(ex - 13 * u, ey - 8 * u, ex + 13 * u, ey + 10 * u), 200, 340, fill=OUT, width=lw(u, 5))
        else:
            ell(d, ex, ey, 14 * u * r, 18 * u * r, (255, 255, 255), u, w=3.5)
            px = ex + look * 4 * u
            ell(d, px, ey + 2 * u, 8.5 * u, 10 * u, (52, 36, 48), u, ol=False)
            ell(d, px + 3 * u, ey - 2.5 * u, 3.2 * u, 3.2 * u, (255, 255, 255), u, ol=False)
        if glasses:
            d.ellipse(q(ex - 23 * u, ey - 23 * u, ex + 23 * u, ey + 23 * u), outline=glasses, width=lw(u, 6))
    if glasses:
        d.line(q(hx - 4 * u + look * 7 * u, hy - 8 * u, hx + 4 * u + look * 7 * u, hy - 8 * u), fill=glasses, width=lw(u, 5))


def _mouth(d, mx, my, u, talk, big=False):
    if talk > 0.08:
        h = (6 + 24 * min(1.0, talk)) * u; w = (16 + 8 * min(1.0, talk)) * u
        ell(d, mx, my + h / 2 - 4 * u, w, h / 2 + 3 * u, (150, 40, 60), u, w=3.5)
        ell(d, mx, my + h - 2 * u, w * 0.55, max(2.0, h * 0.22), (240, 120, 140), u, ol=False)
    else:
        r = (24 if big else 18) * u
        d.arc(q(mx - r, my - r * 0.9, mx + r, my + r * 0.6), 20, 160, fill=OUT, width=lw(u, 5))


def kid(d, who, x, y, t=0.0, talk=0.0, look=0.0, arm="rest", blink=False, scale=1.0, hop=0.0):
    """Draws one kid with feet at (x, y). arm: rest | wave | point | up | brow (hand above the eyes, looking)."""
    k = KIDS[who]; u = k["u"] * scale; sk = k["skin"]
    bob = math.sin(t * 3.2 + k["phase"]) * 3 * u
    y = y - hop
    tall = 1.12 if who == "bo" else 1.0
    hip = y - 62 * u * tall; top = hip - 112 * u
    hy = top - 66 * u + bob; hx = x
    hr = 74 * u if who != "pim" else 80 * u
    # back hair / hats behind the head
    if who == "mila":
        for dx, dy, r in ((-58, -50, 38), (58, -50, 38), (-40, -88, 40), (40, -88, 40), (0, -104, 44), (-70, -10, 30), (70, -10, 30)):
            ell(d, hx + dx * u, hy + dy * u, r * u, r * u, (44, 28, 26), u)
    if who == "kiki":
        rrect(d, hx - hr - 12 * u, hy - hr - 8 * u, hx + hr + 12 * u, hy + hr * 0.72, 70 * u, (34, 32, 52), u)
    # legs and shoes
    legc = {"mila": (36, 150, 156), "bo": (132, 98, 64), "kiki": (110, 80, 168), "pim": (60, 60, 92)}[who]
    shoe = {"mila": (240, 96, 80), "bo": (90, 70, 56), "kiki": (250, 250, 240), "pim": (226, 54, 60)}[who]
    for sx in (-1, 1):
        sw = math.sin(t * 9) * 10 * u * sx if hop > 1 else 0
        limb(d, x + sx * 20 * u, hip - 4 * u, x + sx * 22 * u + sw, y - 16 * u, 26 * u, legc if who != "bo" else sk, u)
        if who == "pim":
            rrect(d, x + sx * 22 * u - 18 * u + sw, y - 46 * u, x + sx * 22 * u + 18 * u + sw, y - 6 * u, 8 * u, shoe, u)
        if who == "bo":
            rrect(d, x + sx * 20 * u - 18 * u, hip - 12 * u, x + sx * 20 * u + 18 * u, hip + 26 * u, 8 * u, legc, u)
        ell(d, x + sx * 26 * u + sw, y - 10 * u, 25 * u, 14 * u, shoe, u)
    # body
    bodyc = {"mila": (250, 198, 72), "bo": (246, 140, 64), "kiki": (240, 112, 100), "pim": (192, 152, 232)}[who]
    rrect(d, x - 56 * u, top + bob * 0.5, x + 56 * u, hip + 8 * u, 46 * u, bodyc, u)
    if who == "mila":   # teal dungarees with a gem button
        rrect(d, x - 46 * u, top + 52 * u + bob * 0.5, x + 46 * u, hip + 8 * u, 26 * u, (36, 150, 156), u)
        for sx in (-1, 1): d.line(q(x + sx * 30 * u, top + 6 * u + bob * 0.5, x + sx * 30 * u, top + 56 * u + bob * 0.5), fill=(36, 150, 156), width=lw(u, 9))
        gem_icon(d, x, top + 80 * u + bob * 0.5, 11 * u, (255, 236, 120), u)
    if who == "bo":     # white stripes on the shirt, khaki vest with pockets, binoculars
        for i in range(3): d.line(q(x - 50 * u, top + (30 + i * 26) * u + bob * 0.5, x + 50 * u, top + (30 + i * 26) * u + bob * 0.5), fill=(255, 236, 214), width=lw(u, 7))
        for sx in (-1, 1):
            poly(d, [(x + sx * 56 * u, top + 26 * u + bob * 0.5), (x + sx * 14 * u, top + 6 * u + bob * 0.5), (x + sx * 20 * u, hip + 8 * u), (x + sx * 56 * u, hip + 2 * u)], (196, 168, 104), u)
            rrect(d, x + sx * 38 * u - 12 * u, top + 62 * u + bob * 0.5, x + sx * 38 * u + 12 * u, top + 84 * u + bob * 0.5, 4 * u, (176, 146, 86), u, w=3)
        for sx in (-1, 1): ell(d, x + sx * 13 * u, top + 40 * u + bob * 0.5, 12 * u, 15 * u, (70, 74, 86), u, w=4)
    if who == "kiki":   # big camera with a red strap
        d.line(q(x - 40 * u, top + 4 * u + bob * 0.5, x, top + 52 * u + bob * 0.5), fill=(214, 40, 56), width=lw(u, 7))
        d.line(q(x + 40 * u, top + 4 * u + bob * 0.5, x, top + 52 * u + bob * 0.5), fill=(214, 40, 56), width=lw(u, 7))
        rrect(d, x - 40 * u, top + 46 * u + bob * 0.5, x + 40 * u, top + 98 * u + bob * 0.5, 12 * u, (250, 244, 228), u)
        ell(d, x, top + 72 * u + bob * 0.5, 19 * u, 19 * u, (60, 62, 78), u, w=4)
        ell(d, x - 4 * u, top + 67 * u + bob * 0.5, 6 * u, 6 * u, (150, 200, 240), u, ol=False)
        rrect(d, x + 18 * u, top + 38 * u + bob * 0.5, x + 34 * u, top + 48 * u + bob * 0.5, 3 * u, (214, 40, 56), u, w=3)
    if who == "pim":    # raincoat buttons and the plush marmot Snuf
        for i in range(3): ell(d, x, top + (28 + i * 26) * u + bob * 0.5, 5 * u, 5 * u, (255, 236, 120), u, w=2.5)
    # arms
    sy = top + 26 * u + bob * 0.5
    sleeve = {"mila": (250, 198, 72), "bo": sk, "kiki": (240, 112, 100), "pim": (192, 152, 232)}[who]
    wave = math.sin(t * 10) * 18
    hands = {"rest": ((-78, 92), (78, 92)), "wave": ((-78, 92), (96, -70 + wave)), "point": ((-78, 92), (128, 4)),
             "up": ((-92, -76 + wave * 0.6), (92, -76 - wave * 0.6)), "brow": ((-78, 92), (34, -64)), "hold": ((-58, 70), (58, 70))}[arm]
    for sx, (hxo, hyo) in zip((-1, 1), hands):
        ex, ey = x + hxo * u, sy + hyo * u
        limb(d, x + sx * 46 * u, sy, ex, ey, 24 * u, sleeve, u)
        ell(d, ex, ey, 14 * u, 14 * u, sk, u, w=4)
    if who == "pim" and arm in ("rest", "point", "brow"):
        cx, cy = x - 62 * u, sy + 84 * u   # Snuf in the left hand
        ell(d, cx, cy, 26 * u, 30 * u, (176, 128, 84), u)
        for sx in (-1, 1): ell(d, cx + sx * 14 * u, cy - 26 * u, 8 * u, 8 * u, (150, 104, 68), u, w=3)
        for sx in (-1, 1): ell(d, cx + sx * 9 * u, cy - 8 * u, 3.5 * u, 3.5 * u, OUT, u, ol=False)
        ell(d, cx, cy + 2 * u, 7 * u, 5 * u, (240, 220, 190), u, w=2.5)
    if who == "mila" and arm in ("hold",):
        rrect(d, x - 64 * u, sy + 30 * u, x + 64 * u, sy + 106 * u, 12 * u, (246, 130, 60), u)    # her map pad
        rrect(d, x - 54 * u, sy + 38 * u, x + 54 * u, sy + 98 * u, 6 * u, (220, 240, 214), u, w=3)
        d.line(q(x - 40 * u, sy + 88 * u, x - 10 * u, sy + 60 * u, x + 20 * u, sy + 74 * u, x + 42 * u, sy + 48 * u), fill=(175, 80, 255), width=lw(u, 5))
        gem_icon(d, x + 42 * u, sy + 48 * u, 8 * u, (175, 80, 255), u)
    # head
    ell(d, hx - hr * 0.98, hy + 6 * u, 14 * u, 18 * u, sk, u, w=4); ell(d, hx + hr * 0.98, hy + 6 * u, 14 * u, 18 * u, sk, u, w=4)
    ell(d, hx, hy, hr, hr * 0.96, sk, u)
    # front hair, hats
    if who == "mila":
        for dx, r in ((-40, 30), (-10, 34), (24, 32), (50, 26)):
            ell(d, hx + dx * u, hy - hr * 0.82, r * u, r * 0.8 * u, (44, 28, 26), u, w=4)
        ell(d, hx + 50 * u, hy - hr * 1.15, 13 * u, 13 * u, (240, 96, 80), u, w=3.5)   # a red hair bobble
    if who == "bo":
        for i in range(7):
            a = math.radians(200 + i * 22)
            ell(d, hx + math.cos(a) * hr * 0.8, hy + math.sin(a) * hr * 0.7 - 4 * u, 18 * u, 14 * u, (222, 112, 52), u, w=3.5)
        poly(d, [(hx - hr * 1.25, hy - hr * 0.62), (hx + hr * 1.25, hy - hr * 0.62), (hx + hr * 0.78, hy - hr * 0.82), (hx - hr * 0.78, hy - hr * 0.82)], (122, 142, 74), u)
        rrect(d, hx - hr * 0.78, hy - hr * 1.42, hx + hr * 0.78, hy - hr * 0.7, 34 * u, (122, 142, 74), u)
        d.line(q(hx - hr * 0.78, hy - hr * 0.86, hx + hr * 0.78, hy - hr * 0.86), fill=(232, 210, 120), width=lw(u, 8))
        for fx, fy in ((-28, 26), (-20, 34), (24, 30), (32, 24), (-34, 34)): ell(d, hx + fx * u, hy + fy * u, 2.8 * u, 2.8 * u, (214, 130, 90), u, ol=False)
    if who == "kiki":
        for sx in (-1, 1):
            rrect(d, hx + sx * (hr - 8 * u) - 22 * u, hy - hr * 0.6, hx + sx * (hr - 8 * u) + 22 * u, hy + hr * 0.7, 18 * u, (34, 32, 52), u, w=4)
        d.chord(q(hx - hr - 6 * u, hy - hr - 10 * u, hx + hr + 6 * u, hy + hr * 0.4), 180, 360, fill=(34, 32, 52), outline=OUT, width=lw(u, 4))
        for sx in (-1, 1):
            d.rectangle(q(hx + sx * (hr - 8 * u) - 18 * u, hy - hr * 0.5, hx + sx * (hr - 8 * u) + 18 * u, hy - hr * 0.2), fill=(34, 32, 52))
        sparkle(d, hx + 46 * u, hy - hr * 0.62, 17 * u, (255, 214, 64))   # her star clip
    if who == "pim":
        d.chord(q(hx - hr - 4 * u, hy - hr * 1.12, hx + hr + 4 * u, hy + hr * 0.5), 180, 360, fill=(70, 176, 196), outline=OUT, width=lw(u, 5))
        rrect(d, hx - hr - 6 * u, hy - hr * 0.42, hx + hr + 6 * u, hy - hr * 0.16, 12 * u, (250, 244, 228), u, w=4)
        for i in range(5): d.line(q(hx - hr * 0.7 + i * hr * 0.35, hy - hr * 1.0, hx - hr * 0.7 + i * hr * 0.35, hy - hr * 0.48), fill=(52, 150, 172), width=lw(u, 4))
        ell(d, hx, hy - hr * 1.18, 26 * u, 26 * u, (255, 210, 90), u)
    # face
    _eyes(d, hx, hy + (8 * u if who == "pim" else 0), u, look, blink, glasses=(246, 130, 60) if who == "mila" else None)
    for sx in (-1, 1): ell(d, hx + sx * 46 * u, hy + 28 * u, 13 * u, 8 * u, tuple(min(255, int(c * 0.6 + v * 0.4)) for c, v in zip(sk, (255, 120, 130))), u, ol=False)
    _mouth(d, hx + look * 5 * u, hy + 36 * u, u, talk, big=(who == "pim"))
    return hx, hy - hr  # top of the head (for name tags)


# ---------------------------------------------------------------------------------------------------------- Bumble
def bumble(d, x, y, t=0.0, talk=0.0, u=1.0, moving=False, blink=False, face=1):
    """Bumble, the round camper van, side view facing right (face=1) with its back wheel at x. y = ground."""
    bob = (math.sin(t * 14) * 3 if moving else math.sin(t * 2.4) * 2) * u
    L, Hh = 470 * u, 300 * u
    x0, x1 = x - 60 * u, x - 60 * u + L
    yb = y - 46 * u + bob; yt = yb - Hh
    if face < 0:  # mirror by drawing on a temp image would be costly; Bumble always faces right in the pilot
        pass
    # pop-up roof: an orange tent like a hat
    poly(d, [(x0 + 70 * u, yt + 18 * u), (x0 + 120 * u, yt - 58 * u), (x1 - 170 * u, yt - 58 * u), (x1 - 120 * u, yt + 18 * u)], (246, 138, 60), u)
    for i in range(4): d.line(q(x0 + 140 * u + i * 52 * u, yt - 50 * u, x0 + 130 * u + i * 52 * u, yt + 12 * u), fill=(226, 112, 44), width=lw(u, 4))
    # body: cream top, mint bottom
    rrect(d, x0, yt, x1, yb, 110 * u, (120, 206, 182), u)
    d.chord(q(x0 + 2 * u, yt + 2 * u, x1 - 2 * u, yt + 2 * u + 2 * Hh * 0.62), 180, 360, fill=(255, 246, 222))
    rrect(d, x0, yt, x1, yb, 110 * u, None, u)
    d.line(q(x0 + 20 * u, yt + Hh * 0.6, x1 - 20 * u, yt + Hh * 0.6), fill=(246, 138, 60), width=lw(u, 9))
    # windows (round)
    for wx in (x0 + 90 * u, x0 + 205 * u):
        rrect(d, wx - 46 * u, yt + 42 * u, wx + 46 * u, yt + 128 * u, 34 * u, (178, 226, 246), u)
        d.line(q(wx - 22 * u, yt + 58 * u, wx - 34 * u, yt + 86 * u), fill=(236, 250, 255), width=lw(u, 6))
    # front window
    rrect(d, x1 - 160 * u, yt + 42 * u, x1 - 60 * u, yt + 128 * u, 34 * u, (178, 226, 246), u)
    d.line(q(x1 - 126 * u, yt + 58 * u, x1 - 138 * u, yt + 86 * u), fill=(236, 250, 255), width=lw(u, 6))
    # the gem on the door
    gem_icon(d, x0 + 250 * u, yt + 200 * u, 28 * u, (175, 80, 255), u)
    # face: one big headlight eye with a lid, a bumper smile
    ex, ey = x1 - 80 * u, yb - 128 * u
    ell(d, ex, ey, 38 * u, 40 * u, (255, 255, 250), u)
    if blink:
        d.arc(q(ex - 26 * u, ey - 14 * u, ex + 26 * u, ey + 18 * u), 200, 340, fill=OUT, width=lw(u, 6))
    else:
        ell(d, ex + 8 * u, ey + 4 * u, 17 * u, 19 * u, (52, 36, 48), u, ol=False)
        ell(d, ex + 13 * u, ey - 3 * u, 6 * u, 6 * u, (255, 255, 255), u, ol=False)
        d.chord(q(ex - 40 * u, ey - 42 * u, ex + 40 * u, ey + 30 * u), 200, 340, fill=(120, 206, 182), outline=OUT, width=lw(u, 4))
    m = min(1.0, talk)
    if m > 0.08:
        ell(d, x1 - 80 * u, yb - 68 * u + m * 2 * u, 26 * u, (6 + 13 * m) * u, (150, 40, 60), u, w=4)
    else:
        d.arc(q(x1 - 120 * u, yb - 100 * u, x1 - 40 * u, yb - 56 * u), 15, 165, fill=OUT, width=lw(u, 7))
    rrect(d, x1 - 16 * u, yb - 74 * u, x1 + 10 * u, yb - 46 * u, 10 * u, (255, 214, 90), u, w=4)  # bumper nose light
    # wheels
    spin = -t * 9 if moving else 0
    for wx in (x0 + 105 * u, x1 - 118 * u):
        ell(d, wx, yb + 8 * u, 50 * u, 50 * u, (60, 56, 72), u)
        ell(d, wx, yb + 8 * u, 24 * u, 24 * u, (255, 246, 222), u, w=4)
        for j in range(3):
            a = spin + j * 2.094
            ell(d, wx + math.cos(a) * 12 * u, yb + 8 * u + math.sin(a) * 12 * u, 4 * u, 4 * u, (246, 138, 60), u, ol=False)
    return x1, yt


# ---------------------------------------------------------------------------------------------------------- scenery
def sky(d, y1, top=(126, 196, 244), bot=(236, 244, 250)):
    for i in range(0, int(y1) + 4, 4):
        a = i / max(1, y1)
        d.rectangle(q(0, i, W, i + 4), fill=tuple(int(c0 + (c1 - c0) * a) for c0, c1 in zip(top, bot)))


def cloud(d, x, y, s=1.0):
    for dx, dy, r in ((-60, 10, 42), (-10, -14, 56), (48, 4, 46), (90, 18, 32), (-100, 22, 28)):
        ell(d, x + dx * s, y + dy * s, r * s, r * s * 0.9, (255, 255, 255), s, ol=False)


def tree(d, x, y, s=1.0, col=(58, 138, 96)):
    d.rectangle(q(x - 6 * s, y - 20 * s, x + 6 * s, y), fill=(120, 84, 60))
    for i, (w, h) in enumerate(((46, 50), (38, 46), (28, 40))):
        yy = y - 16 * s - i * 30 * s
        poly(d, [(x - w * s, yy), (x + w * s, yy), (x, yy - h * s - 10 * s)], col, s, w=3)


def flower(d, x, y, col):
    for a in range(5):
        ang = a * 1.2566
        ell(d, x + math.cos(ang) * 7, y + math.sin(ang) * 7, 6, 6, col, ol=False)
    ell(d, x, y, 4.5, 4.5, (255, 220, 90), ol=False)


def meadow():
    """Opening scene background (cached by the caller)."""
    im = Image.new("RGB", (W * S, H * S)); d = ImageDraw.Draw(im)
    sky(d, 700)
    cloud(d, 300, 170, 1.1); cloud(d, 1420, 120, 0.9); cloud(d, 980, 230, 0.6)
    poly(d, [(-50, 640), (260, 380), (520, 600), (820, 300), (1180, 620), (1500, 360), (1980, 640)], (154, 178, 214), ol=False)
    for px, py in ((260, 380), (820, 300), (1500, 360)):
        poly(d, [(px - 58, py + 58), (px, py), (px + 58, py + 58), (px + 28, py + 48), (px, py + 66), (px - 30, py + 46)], (252, 252, 255), ol=False)
    d.pieslice(q(-400, 560, 1100, 1300), 180, 360, fill=(132, 202, 112))
    d.pieslice(q(700, 520, 2400, 1360), 180, 360, fill=(116, 190, 100))
    d.rectangle(q(0, 860, W, H), fill=(126, 198, 108))
    for x, y, s in ((120, 700, 1.0), (210, 720, 1.2), (1700, 690, 1.1), (1790, 712, 0.9), (1610, 724, 1.3)): tree(d, x, y, s)
    poly(d, [(820, 1080), (1100, 1080), (1010, 870), (930, 870)], (236, 212, 160), ol=False)
    import random
    rnd = random.Random(4)
    for _ in range(46):
        flower(d, rnd.uniform(20, 1900), rnd.uniform(900, 1060), rnd.choice([(255, 140, 160), (255, 255, 255), (250, 200, 80), (190, 150, 232)]))
    return im


def mountain_pts(cx, base, top, wdt):
    """The Dachstein massif as a jagged ridge: main summit (Hoher Dachstein) a little right of centre."""
    shape = [(-1.0, 0.0), (-0.78, 0.36), (-0.66, 0.30), (-0.5, 0.62), (-0.36, 0.55), (-0.22, 0.80), (-0.1, 0.72),
             (0.06, 1.0), (0.16, 0.86), (0.28, 0.92), (0.42, 0.66), (0.56, 0.72), (0.72, 0.42), (0.86, 0.48), (1.0, 0.0)]
    return [(cx + a * wdt, base - b * (base - top)) for a, b in shape]


def lake():
    """Vorderer Gosausee: the lake in front, the Dachstein (with its ice) behind, its mirror image in the water."""
    im = Image.new("RGB", (W * S, H * S)); d = ImageDraw.Draw(im)
    SH = 560   # far shore line = mirror line
    sky(d, SH, top=(110, 186, 242), bot=(222, 238, 250))
    cloud(d, 260, 130, 0.9); cloud(d, 1650, 170, 1.0)
    pts = mountain_pts(1120, SH, 210, 640)
    poly(d, pts, (150, 152, 176), ol=False)
    # shadow faces and the ice on top
    poly(d, [(1120 + 0.06 * 640, 210), (1120 + 0.16 * 640, SH - 0.86 * 350), (1120 + 0.42 * 640, SH - 0.66 * 350), (1120 + 0.30 * 640, SH)], (124, 126, 152), ol=False)
    ice = [(x, y) for x, y in pts if y < SH - 0.5 * 350]
    snow = []
    for (x, y) in pts:
        if y < SH - 0.55 * 350: snow.append((x, y))
    poly(d, [(1120 - 0.5 * 640, SH - 0.62 * 350), (1120 - 0.36 * 640, SH - 0.55 * 350), (1120 - 0.22 * 640, SH - 0.80 * 350),
             (1120 - 0.1 * 640, SH - 0.72 * 350), (1120 + 0.06 * 640, 210), (1120 + 0.16 * 640, SH - 0.86 * 350), (1120 + 0.28 * 640, SH - 0.92 * 350),
             (1120 + 0.42 * 640, SH - 0.66 * 350), (1120 + 0.32 * 640, SH - 0.58 * 350), (1120 + 0.18 * 640, SH - 0.66 * 350), (1120 + 0.04 * 640, SH - 0.60 * 350),
             (1120 - 0.12 * 640, SH - 0.58 * 350), (1120 - 0.3 * 640, SH - 0.48 * 350)], (250, 252, 255), ol=False)
    d.line([tuple(q(x, y)) for x, y in pts], fill=(96, 92, 120), width=lw(1, 4), joint="curve")
    # forested slopes left and right, down to the water
    poly(d, [(-20, 300), (180, 330), (420, 420), (640, SH), (-20, SH)], (66, 132, 96), ol=False)
    poly(d, [(1940, 260), (1740, 300), (1520, 420), (1360, SH), (1940, SH)], (60, 124, 90), ol=False)
    for i in range(14): tree(d, 20 + i * 44, SH - 4 - max(0, (300 - i * 22)) * 0.1, 0.8 + (i % 3) * 0.12, (46, 112, 80))
    for i in range(12): tree(d, 1400 + i * 46, SH - 4, 0.8 + (i % 3) * 0.12, (42, 106, 76))
    # mirror image: everything above the shore, flipped, tinted to the lake colour, with soft ripples
    up = im.crop((0, 0, W * S, SH * S)).transpose(Image.FLIP_TOP_BOTTOM)
    water = Image.new("RGB", up.size, (58, 168, 172))
    refl = Image.blend(up, water, 0.38)
    im.paste(refl.crop((0, 0, W * S, (H - SH) * S)), (0, SH * S))
    d = ImageDraw.Draw(im)
    for i in range(26):
        yy = SH + 12 + i * 20
        for j in range(7):
            xx = (j * 297 + i * 131) % 1900
            d.line(q(xx, yy, xx + 70 + (i % 4) * 20, yy), fill=(170, 226, 226), width=lw(1, 2.5))
    d.line(q(0, SH, W, SH), fill=(90, 150, 140), width=lw(1, 3))
    # the bank where the team stands (bottom left) and a pebble beach on the right
    poly(d, [(-20, 860), (380, 830), (760, 900), (900, 1100), (-20, 1100)], (122, 194, 104), ol=False)
    poly(d, [(-20, 860), (380, 830), (760, 900)], (122, 194, 104), w=4)
    poly(d, [(1500, 1100), (1640, 960), (1940, 930), (1940, 1100)], (210, 196, 170), ol=False)
    for x, y in ((1680, 1000), (1760, 1040), (1850, 990), (1600, 1060), (1900, 1050)): ell(d, x, y, 22, 12, (180, 166, 146), ol=False)
    return im


def peak_reflection_xy():
    """Where the mirrored main summit sits in lake(): x of the summit, y mirrored about the shore (560)."""
    return 1120 + 0.06 * 640, 560 + (560 - 210)


# ---------------------------------------------------------------------------------------------------------- the map
def decode_polyline(s):
    pts, idx, lat, lng = [], 0, 0, 0
    while idx < len(s):
        for which in (0, 1):
            shift = res = 0
            while True:
                b = ord(s[idx]) - 63; idx += 1; res |= (b & 0x1F) << shift; shift += 5
                if b < 0x20: break
            dv = ~(res >> 1) if res & 1 else res >> 1
            if which == 0: lat += dv
            else: lng += dv
        pts.append((lat / 1e5, lng / 1e5))
    return pts


class MapView:
    """A stylised map of the trip in a box: lon/lat -> screen."""
    def __init__(self, box, bbox=(11.3, 47.33, 14.15, 48.25)):
        self.box, self.bbox = box, bbox
        x0, y0, x1, y1 = box; lo0, la0, lo1, la1 = bbox
        k = math.cos(math.radians((la0 + la1) / 2))
        sx = (x1 - x0) / ((lo1 - lo0) * k); sy = (y1 - y0) / (la1 - la0)
        self.s = min(sx, sy); self.k = k
        self.cx, self.cy = (x0 + x1) / 2, (y0 + y1) / 2
        self.clo, self.cla = (lo0 + lo1) / 2, (la0 + la1) / 2

    def xy(self, lat, lon):
        return self.cx + (lon - self.clo) * self.k * self.s, self.cy - (lat - self.cla) * self.s


def draw_map(d, mv, route, progress=1.0, show_gem=True, gem_found=False, t=0.0, van=True):
    x0, y0, x1, y1 = mv.box
    rrect(d, x0, y0, x1, y1, 40, (238, 230, 200), w=6)
    gx, gy = mv.xy(48.02, 12.25); text(d, gx, gy, "GERMANY", 30, (170, 160, 130))
    ax, ay = mv.xy(47.56, 12.45); text(d, ax, ay, "AUSTRIA", 30, (130, 160, 120))
    # mountains (little triangles) in the south
    for la, lo in ((47.45, 11.75), (47.47, 12.2), (47.42, 13.15), (47.45, 13.85), (47.68, 14.0)):
        mx, my = mv.xy(la, lo)
        poly(d, [(mx - 34, my + 22), (mx, my - 28), (mx + 34, my + 22)], (176, 172, 196), w=3)
        poly(d, [(mx - 12, my - 10), (mx, my - 28), (mx + 12, my - 10)], (255, 255, 255), ol=False)
    # lakes: Chiemsee, Hallstaetter See, Gosausee (approximate outlines)
    for la, lo, rx, ry in ((47.87, 12.45, 34, 26), (47.56, 13.66, 9, 34), (47.528, 13.507, 8, 6)):
        lx, ly = mv.xy(la, lo); ell(d, lx, ly, rx, ry, (130, 200, 226), w=3)
    # the route
    n = len(route); m = max(2, int(n * min(1.0, progress)))
    pts = [mv.xy(*p) for p in route[:m]]
    d.line([tuple(q(*p)) for p in pts], fill=(255, 255, 255), width=lw(1, 20), joint="curve")
    d.line([tuple(q(*p)) for p in pts], fill=(175, 80, 255), width=lw(1, 11), joint="curve")
    # towns
    for name, la, lo, anchor in (("Munich", 48.1351, 11.582, "rs"), ("Salzburg", 47.8095, 13.055, "ls"), ("Hallstatt", 47.5622, 13.6493, "ls")):
        tx, ty = mv.xy(la, lo)
        ell(d, tx, ty, 13, 13, (255, 255, 255), w=5)
        dx = -24 if anchor == "rs" else 24
        text(d, tx + dx, ty - 16, name, 36, OUT, anchor=anchor, stroke=4, stroke_fill=(255, 250, 235))
    # the gem: a detour to Vorderer Gosausee (dotted)
    if show_gem:
        hx, hy = mv.xy(47.58, 13.62); gx, gy = mv.xy(47.528, 13.507)
        for i in range(8):
            a = i / 8; b = (i + 0.5) / 8
            d.line(q(hx + (gx - hx) * a, hy + (gy - hy) * a, hx + (gx - hx) * b, hy + (gy - hy) * b), fill=(175, 80, 255), width=lw(1, 8))
        pulse = 1 + 0.12 * math.sin(t * 6)
        if gem_found:
            for j in range(4):
                a = t * 2 + j * 1.57
                sparkle(d, gx + math.cos(a) * 64, gy - 30 + math.sin(a) * 50, 14)
        gem_icon(d, gx, gy - 34, 30 * pulse, (175, 80, 255) if not gem_found else (255, 196, 40))
        text(d, gx - 24, gy + 38, "Gosausee", 32, (120, 50, 170), anchor="rm", stroke=4, stroke_fill=(255, 250, 235))
    if van and pts:
        vx, vy = pts[-1]
        ell(d, vx, vy, 30, 30, (120, 206, 182), w=5)
        ell(d, vx + 6, vy - 4, 11, 12, (255, 255, 250), w=3); ell(d, vx + 9, vy - 3, 5, 6, OUT, ol=False)
        d.arc(q(vx - 14, vy, vx + 14, vy + 18), 20, 160, fill=OUT, width=lw(1, 4))
