"""The Sticks, season 1 look (30 Nov): warm flat colours, one colour per character, a real home around them."""
import math
from PIL import Image, ImageDraw, ImageFont

W, H, S = 1080, 1920, 2
INK = (34, 30, 38)
SKIN = (255, 255, 255)
C = {
    "wall": (247, 232, 210), "wall2": (238, 214, 186), "floor": (196, 150, 108), "floor2": (180, 134, 94),
    "rob": (240, 128, 40), "lena": (86, 150, 110), "mia": (140, 96, 190), "finn": (248, 200, 50),
    "dog": (196, 150, 98), "dog2": (150, 108, 70), "sky": (180, 214, 236), "wood": (150, 104, 70), "white": (255, 255, 255),
    "door": (120, 84, 60), "frame": (250, 246, 238), "shadow": (0, 0, 0, 40), "red": (214, 70, 60),
}
FONT = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_f = {}
def font(w, s):
    if (w, s) not in _f: _f[(w, s)] = ImageFont.truetype(FONT.format(w), int(s * S))
    return _f[(w, s)]

def Q(x, y): return (x * S, y * S)
def ln(d, a, b, w=9, fill=INK):
    d.line([Q(*a), Q(*b)], fill=fill, width=int(w * S))
    for p in (a, b): d.ellipse([Q(p[0] - w / 2, p[1] - w / 2), Q(p[0] + w / 2, p[1] + w / 2)], fill=fill)

def limb(start, angles, lengths):
    pts, a, cur = [start], 0, start
    for ang, L in zip(angles, lengths):
        a += ang
        cur = (cur[0] + L * math.sin(math.radians(a)), cur[1] + L * math.cos(math.radians(a)))
        pts.append(cur)
    return pts

def face(d, head, r, mood, flip=1):
    hx, hy = head
    ex = hx + 6 * flip * r / 44
    s = r / 44
    eye = 5.5 * s
    for dx in (-15, 15):
        d.ellipse([Q(ex + dx * s - eye, hy - 9 * s - eye), Q(ex + dx * s + eye, hy - 9 * s + eye)], fill=INK)
    brow = {"neutral": (0, 0), "happy": (-3, -3), "worried": (4, -6), "annoyed": (-6, 4), "surprised": (-8, -8), "tired": (3, 3)}[mood if mood in ("neutral", "happy", "worried", "annoyed", "surprised", "tired") else "neutral"]
    for side in (-1, 1):
        o = (ex + side * 24 * s, hy - 24 * s + brow[0] * s); i = (ex + side * 7 * s, hy - 24 * s + brow[1] * s)
        ln(d, o, i, w=4.5 * s)
    m = (ex, hy + 14 * s)
    if mood == "happy": d.chord([Q(m[0] - 16 * s, m[1] - 10 * s), Q(m[0] + 16 * s, m[1] + 14 * s)], 0, 180, fill=INK)
    elif mood in ("worried", "tired"): ln(d, (m[0] - 10 * s, m[1] + 4 * s), (m[0] + 10 * s, m[1] + 1 * s), w=4.5 * s)
    elif mood == "surprised": d.ellipse([Q(m[0] - 7 * s, m[1] - 4 * s), Q(m[0] + 7 * s, m[1] + 12 * s)], fill=INK)
    elif mood == "annoyed": ln(d, (m[0] - 11 * s, m[1] + 3 * s), (m[0] + 11 * s, m[1] + 3 * s), w=5 * s)
    else: d.arc([Q(m[0] - 14 * s, m[1] - 12 * s), Q(m[0] + 14 * s, m[1] + 8 * s)], 20, 160, fill=INK, width=int(5 * s * S))

def person(d, hip, who, pose=None, mood="neutral", flip=1, scale=1.0):
    """A Stick from the hip. The torso is a coloured shirt; who = rob | lena | mia | finn."""
    k = scale
    p = {"ls": 18, "le": 8, "rs": -18, "re": -8, "lh": 7, "lk": 0, "rh": -7, "rk": 0}
    p.update(pose or {})
    f = lambda a: a * flip
    torso = 150 * k
    neck = (hip[0], hip[1] - torso)
    r = 44 * (1.0 if k >= 0.9 else 1.05)
    head = (neck[0], neck[1] - r - 6)
    # legs
    for h_, kk in (("lh", "lk"), ("rh", "rk")):
        a = limb(hip, [f(p[h_]), f(p[kk])], [98 * k, 96 * k]); ln(d, a[0], a[1]); ln(d, a[1], a[2])
    col = C[who]
    bw = 30 * k
    hands = {}
    def arm(key, s_, e_):
        # the forward arm hangs from the front shoulder, the other from the back one
        side = 1 if key == "l" else -1
        sh = (neck[0] + side * bw * 0.75 * flip, neck[1] + 16)
        a = limb(sh, [f(p[s_]), f(p[e_])], [76 * k, 70 * k]); ln(d, a[0], a[1]); ln(d, a[1], a[2]); hands[key] = a[2]
    arm("r", "rs", "re")  # behind the body
    # shirt (a rounded body block over the spine)
    d.rounded_rectangle([Q(hip[0] - bw, neck[1] + 4), Q(hip[0] + bw, hip[1] + 6)], radius=int(18 * k * S), fill=col, outline=INK, width=int(5 * S))
    if who == "mia":  # hoodie pocket and hood
        d.rounded_rectangle([Q(hip[0] - 18 * k, hip[1] - 52 * k), Q(hip[0] + 18 * k, hip[1] - 22 * k)], radius=int(8 * S), outline=INK, width=int(3 * S))
    if who == "lena":  # sweater collar
        d.arc([Q(neck[0] - 16, neck[1] - 6), Q(neck[0] + 16, neck[1] + 18)], 0, 180, fill=INK, width=int(4 * S))
    arm("l", "ls", "le")  # in front of the body
    # head
    d.ellipse([Q(head[0] - r, head[1] - r), Q(head[0] + r, head[1] + r)], fill=SKIN, outline=INK, width=int(7 * S))
    hx, hy = head
    if who == "rob":  # orange cap with a brim
        d.chord([Q(hx - r - 2, hy - r - 4), Q(hx + r + 2, hy + r * 0.2)], 180, 360, fill=C["rob"], outline=INK, width=int(6 * S))
        d.rounded_rectangle([Q(hx + 10 * flip if flip > 0 else hx - 64, hy - 30), Q(hx + 64 if flip > 0 else hx - 10, hy - 19)], radius=int(5 * S), fill=C["rob"], outline=INK, width=int(5 * S))
    elif who == "lena":  # bun
        d.ellipse([Q(hx - 6 * flip - 20, hy - r - 30), Q(hx - 6 * flip + 20, hy - r + 6)], fill=INK)
        d.arc([Q(hx - r - 3, hy - r - 3), Q(hx + r + 3, hy + r * 0.3)], 185, 355, fill=INK, width=int(11 * S))
    elif who == "mia":  # long hair with a fringe
        for side in (-1, 1): ln(d, (hx + side * (r - 2), hy - 16), (hx + side * (r + 8), hy + 64), w=10)
        d.chord([Q(hx - r - 4, hy - r - 6), Q(hx + r + 4, hy + r * 0.2)], 180, 360, fill=INK)
    elif who == "finn":  # messy tuft
        for kk in (-14, 0, 14): ln(d, (hx + kk, hy - r + 2), (hx + kk * 1.4 + 6, hy - r - 20), w=6)
    face(d, head, r, mood, flip)
    if who == "finn" and mood == "happy":  # the missing tooth
        d.rectangle([Q(hx + 6 * flip - 3, hy + 14), Q(hx + 6 * flip + 3, hy + 20)], fill=SKIN)
    return {"head": head, "neck": neck, **hands}

def dog(d, x, y, mood="neutral", flip=1, sleep=False):
    """Biscuit: old, round, floppy ears."""
    d.rounded_rectangle([Q(x - 70, y - 70), Q(x + 70, y - 10)], radius=int(30 * S), fill=C["dog"], outline=INK, width=int(6 * S))
    for lx in (-48, -20, 24, 50): ln(d, (x + lx, y - 18), (x + lx, y + 10), w=12, fill=INK)
    hx = x + 74 * flip; hy = y - 86
    d.ellipse([Q(hx - 40, hy - 36), Q(hx + 40, hy + 36)], fill=C["dog"], outline=INK, width=int(6 * S))
    for side in (-1, 1): d.ellipse([Q(hx + side * 34 - 14, hy - 30), Q(hx + side * 34 + 14, hy + 26)], fill=C["dog2"], outline=INK, width=int(5 * S))
    d.ellipse([Q(hx + 20 * flip - 9, hy + 4), Q(hx + 20 * flip + 9, hy + 18)], fill=INK)
    if sleep:
        for dx in (-12, 8): ln(d, (hx + dx - 5, hy - 8), (hx + dx + 5, hy - 8), w=4)
    else:
        for dx in (-12, 8): d.ellipse([Q(hx + dx - 5, hy - 13), Q(hx + dx + 5, hy - 3)], fill=INK)
    d.arc([Q(x - 70 * flip - 40, y - 100), Q(x - 70 * flip + 10, y - 50)], 180 if flip > 0 else 270, 270 if flip > 0 else 360, fill=INK, width=int(7 * S))

def hallway(d, t=0.0):
    """The Sticks' front hall: warm wall, wood floor, front door, coat hooks, a window with morning light."""
    d.rectangle([Q(0, 0), Q(W, 1350)], fill=C["wall"])
    for x in range(0, W, 90): d.rectangle([Q(x, 0), Q(x + 45, 1350)], fill=C["wall2"])  # soft stripes
    d.rectangle([Q(0, 1350), Q(W, H)], fill=C["floor"])
    for x in range(-40, W, 160): d.line([Q(x, 1350), Q(x - 120, H)], fill=C["floor2"], width=int(4 * S))
    d.rectangle([Q(0, 1340), Q(W, 1360)], fill=C["frame"], outline=INK, width=int(4 * S))
    # front door
    d.rounded_rectangle([Q(760, 640), Q(1010, 1350)], radius=int(10 * S), fill=C["door"], outline=INK, width=int(7 * S))
    d.ellipse([Q(785, 980), Q(805, 1000)], fill=(240, 200, 90), outline=INK, width=int(3 * S))
    d.rounded_rectangle([Q(820, 700), Q(950, 820)], radius=int(8 * S), fill=C["sky"], outline=INK, width=int(5 * S))
    # window with morning light
    d.rounded_rectangle([Q(90, 380), Q(380, 700)], radius=int(10 * S), fill=C["sky"], outline=INK, width=int(7 * S))
    ln(d, (235, 380), (235, 700), w=6); ln(d, (90, 540), (380, 540), w=6)
    d.ellipse([Q(290, 420), Q(350, 480)], fill=(255, 220, 120))
    # coat hooks and a family photo
    ln(d, (460, 560), (700, 560), w=8, fill=C["wood"])
    for x in (500, 580, 660): ln(d, (x, 560), (x, 590), w=6)
    d.polygon([Q(560, 590), Q(610, 590), Q(625, 760), Q(545, 760)], fill=C["lena"], outline=INK)
    d.rounded_rectangle([Q(470, 300), Q(660, 440)], radius=int(6 * S), fill=C["frame"], outline=INK, width=int(6 * S))
    for i, col in enumerate(("rob", "lena", "mia", "finn")):
        d.ellipse([Q(500 + i * 40, 340), Q(528 + i * 40, 368)], fill=C[col], outline=INK, width=int(3 * S))

def caption(d, s, y=1590):
    import textwrap
    lines = textwrap.wrap(s, 28)
    y = min(y, 1830 - len(lines) * 74)  # long lines start higher, so nothing falls off the bottom
    for i, line_ in enumerate(lines):
        d.text(Q(W / 2, y + i * 74), line_, font=font("ExtraBold", 58), fill=C["white"], anchor="mm", stroke_width=int(7 * S), stroke_fill=INK)

def canvas():
    im = Image.new("RGB", (W * S, H * S), C["wall"])
    return im, ImageDraw.Draw(im)

def save(im, path):
    im.resize((W, H), Image.LANCZOS).save(path, quality=92)
