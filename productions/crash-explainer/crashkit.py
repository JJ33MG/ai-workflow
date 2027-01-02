"""Crash Explainer (Jarne, 15 Dec): illustrative traffic-accident animations for personal-injury lawyers.

Reuses the Black Box way of working (productions/blackbox/bbkit.py): PIL frames drawn at 2x and scaled down, rendered in
parallel, mixed with ffmpeg and mastered with productions/master.py so the sound passes src/lib/videoCheck.ts. No
narration: a quiet road ambience (brown noise, never a tone) and a soft impact sound.

A scenario is plain data (see demos.py): roads, signals, vehicles with a path and a speed profile, events for the
timeline, and the post-impact motion. Every frame carries "ILLUSTRATIVE ANIMATION - NOT TO SCALE": the video shows the
facts the lawyer supplied, it is not an expert reconstruction.

World units are metres: x east, y north, origin at the centre of the intersection; heading in radians from +x (CCW).
"""
import math, os, subprocess, sys
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, ".."))
from master import master  # noqa: E402

W, H, SS, FPS = 1920, 1080, 2, 30
FONT = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"
HIT = os.path.join(HERE, "..", "blackbox", "sfx", "sfx_hit.mp3")
MPH = 2.23694

GROUND, ASPHALT, WALK, CURB = (46, 56, 50), (58, 62, 68), (92, 98, 106), (150, 154, 160)
WHITE, YELLOW, TEXT, DIM, PANEL = (236, 238, 240), (232, 190, 60), (240, 242, 245), (150, 158, 170), (18, 22, 30)
RED, AMBER, GREEN = (230, 64, 56), (245, 170, 40), (70, 205, 120)
LANE, HALF = 3.6, 7.2          # lane width; half-width of a 2+2-lane road
MAP_W, MAP_H = 1440, 980       # top-down viewport (left); the panel sits right of it
_f = {}


def font(w, s, mono=False):
    k = (w, s, mono)
    if k not in _f: _f[k] = ImageFont.truetype(MONO if mono else FONT.format(w), int(s * SS))
    return _f[k]


def Q(x, y): return (x * SS, y * SS)
def ease(x): x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)
def mph(v): return f"{max(0, round(v * MPH))} mph"
def tlabel(t): return "T 0.0 s" if abs(t) < 0.05 else (f"T{'-' if t < 0 else '+'}{abs(t):.1f} s")


# ---------------------------------------------------------------- motion
class Path:
    """A dense polyline built from straight lines and arcs; s (metres along it) -> (x, y, heading)."""
    def __init__(self, start):
        self.pts = [start]

    def line(self, x, y, step=0.25):
        x0, y0 = self.pts[-1]; n = max(1, int(math.hypot(x - x0, y - y0) / step))
        self.pts += [(x0 + (x - x0) * i / n, y0 + (y - y0) * i / n) for i in range(1, n + 1)]
        return self

    def arc(self, cx, cy, r, a0, a1, step=0.1):
        n = max(2, int(abs(a1 - a0) * r / step))
        self.pts += [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cy + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(1, n + 1)]
        return self

    def shift_to(self, x, y, step=0.25):
        """A smooth lane change: straight ahead while the sideways offset follows a smoothstep."""
        x0, y0 = self.pts[-1]; n = max(2, int(math.hypot(x - x0, y - y0) / step))
        self.pts += [(x0 + (x - x0) * ease(i / n), y0 + (y - y0) * i / n) for i in range(1, n + 1)]
        return self

    def done(self):
        self.cum = [0.0]
        for (x0, y0), (x1, y1) in zip(self.pts, self.pts[1:]): self.cum.append(self.cum[-1] + math.hypot(x1 - x0, y1 - y0))
        return self

    def at(self, s):
        s = max(0.0, min(self.cum[-1] - 1e-6, s))
        lo, hi = 0, len(self.cum) - 1
        while hi - lo > 1:
            mid = (lo + hi) // 2
            if self.cum[mid] <= s: lo = mid
            else: hi = mid
        (x0, y0), (x1, y1) = self.pts[lo], self.pts[lo + 1]
        f = (s - self.cum[lo]) / max(1e-9, self.cum[lo + 1] - self.cum[lo])
        return x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, math.atan2(y1 - y0, x1 - x0)

    def s_of(self, x, y):
        """Arc length of the path point nearest (x, y)."""
        i = min(range(len(self.pts)), key=lambda k: (self.pts[k][0] - x) ** 2 + (self.pts[k][1] - y) ** 2)
        return self.cum[i]


class Vehicle:
    """label, colour, size, a path, a speed profile [(from_t, accel)] with speed v0 at t0, and where it is at T 0."""
    def __init__(self, label, name, color, path, v0, accel, s_impact, length=4.6, width=1.85, t0=-12.0, post=None, stopped=False):
        self.label, self.name, self.color, self.path = label, name, color, path
        self.length, self.width = length, width
        self.post = post or {"v": (0.0, 0.0), "spin": 0.0, "T": 1.0}
        dt, t, s, v = 1 / 240, t0, 0.0, v0
        self.tab = []
        while t <= 0.0 + 1e-9:
            self.tab.append((t, s, v))
            a = next((acc for (ft, acc) in reversed(accel) if t >= ft), 0.0) if accel else 0.0
            v = max(0.0, v + a * dt); s += v * dt; t += dt
        s_end = self.tab[-1][1]
        self.tab = [(tt, s_impact - (s_end - ss), vv) for tt, ss, vv in self.tab]
        self.impact = path.at(s_impact)
        self.v_impact = self.tab[-1][2]
        self.t0 = t0

    def state(self, t):
        """(x, y, heading, speed m/s) at time t (T 0 = first contact)."""
        if t <= 0:
            i = min(len(self.tab) - 1, max(0, int((t - self.t0) * 240)))
            _, s, v = self.tab[i]
            x, y, h = self.path.at(s)
            return x, y, h, v
        x0, y0, h0 = self.impact
        vx, vy = self.post["v"]; T = self.post["T"]; spin = math.radians(self.post["spin"])
        tt = min(t, T); k = tt - tt * tt / (2 * T)      # distance factor of a linear slow-down to rest at T
        speed = math.hypot(vx, vy) * max(0.0, 1 - t / T)
        return x0 + vx * k, y0 + vy * k, h0 + spin * k, speed

    def corners(self, t, inset=0.0):
        x, y, h, _ = self.state(t)
        f, n = (math.cos(h), math.sin(h)), (math.sin(h), -math.cos(h))
        hl, hw = self.length / 2 - inset, self.width / 2 - inset * 0.6
        return [(x + f[0] * a + n[0] * b, y + f[1] * a + n[1] * b) for a, b in ((hl, -hw), (hl, hw), (-hl, hw), (-hl, -hw))]


def box(x, y, h, front, back, width):
    """A rectangle on the ground: `front`/`back` metres ahead of/behind (x, y) along heading h."""
    f, n = (math.cos(h), math.sin(h)), (math.sin(h), -math.cos(h)); hw = width / 2
    return [(x + f[0] * a + n[0] * b, y + f[1] * a + n[1] * b) for a, b in ((front, -hw), (front, hw), (-back, hw), (-back, -hw))]


def overlap(p, q):
    """Do two convex polygons overlap (separating axis)?"""
    for poly in (p, q):
        for i in range(len(poly)):
            ex, ey = poly[(i + 1) % len(poly)][0] - poly[i][0], poly[(i + 1) % len(poly)][1] - poly[i][1]
            a, b = [ex * y - ey * x for x, y in p], [ex * y - ey * x for x, y in q]
            if max(a) <= min(b) or max(b) <= min(a): return False
    return True


class Semi(Vehicle):
    """A tractor with a 53 ft semitrailer (30 Dec). `path` is the tractor's; the trailer hangs on the fifth wheel and its
    axle is pulled along behind it, so it cuts the corner the way a real trailer does. After T 0 it rolls on along the
    path and stops after `roll` seconds."""
    KING, AXLE, NOSE, TAIL = -1.5, 12.2, 1.0, 15.15      # fifth wheel from the tractor's centre; from the kingpin: axle, nose, tail

    def __init__(self, *a, roll=1.2, **kw):
        super().__init__(*a, length=6.6, width=2.55, **kw)
        self.roll, p = roll, self.path
        self.trail, ax = [], None
        for s in p.cum:
            x, y, h = p.at(s); kx, ky = x + self.KING * math.cos(h), y + self.KING * math.sin(h)
            if ax is None: ax = (kx - self.AXLE * math.cos(h), ky - self.AXLE * math.sin(h))
            r = math.hypot(kx - ax[0], ky - ax[1]); ax = (kx + (ax[0] - kx) * self.AXLE / r, ky + (ax[1] - ky) * self.AXLE / r)
            self.trail.append(ax)
        self.s0 = self.tab[-1][1]

    def s_at(self, t):
        if t <= 0: return self.tab[min(len(self.tab) - 1, max(0, int((t - self.t0) * 240)))][1]
        k = min(t, self.roll); return self.s0 + self.v_impact * (k - k * k / (2 * self.roll))

    def state(self, t):
        if t <= 0: return super().state(t)
        return (*self.path.at(self.s_at(t)), self.v_impact * max(0.0, 1 - t / self.roll))

    def trailer_at(self, s):
        x, y, h = self.path.at(s); kx, ky = x + self.KING * math.cos(h), y + self.KING * math.sin(h)
        i = min(range(len(self.path.cum)), key=lambda j: abs(self.path.cum[j] - s)); ax, ay = self.trail[i]
        return kx, ky, math.atan2(ky - ay, kx - ax)

    def trailer(self, t): return box(*self.trailer_at(self.s_at(t)), self.NOSE, self.TAIL, 2.6)


class Moto(Vehicle):
    """A motorcycle with its rider (2 Jan). We never show what happens to the rider: a scenario with one sets `stop_at` 0."""
    def __init__(self, *a, **kw): super().__init__(*a, length=2.2, width=0.8, **kw)

    def parts(self, t):
        """[(ground box, z0, z1, colour)], low to high: wheels, body, handlebar, rider, helmet."""
        x, y, h, _ = self.state(t); b = lambda f, k, w: box(x, y, h, f, k, w)
        return [(b(1.1, -0.45, 0.16), 0.0, 0.65, (28, 30, 34)), (b(-0.45, 1.1, 0.2), 0.0, 0.65, (28, 30, 34)),
                (b(0.62, 0.95, 0.36), 0.4, 0.92, self.color), (b(0.62, -0.5, 0.8), 0.9, 1.02, (28, 30, 34)),
                (b(0.18, 0.28, 0.5), 0.92, 1.5, (58, 64, 74)), (b(0.3, 0.02, 0.28), 1.5, 1.8, (236, 240, 244))]


def contact_on_side(path2, w2, x_lane, behind=0.3, lo=None, hi=None):
    """Where the front centre of a car driving north in lane x_lane meets the right side of the turning vehicle on path2:
    returns (s2 on path2, y of that front point). Bisection on path2's arc length."""
    def g(s):
        x, y, h = path2.at(s)
        f, n = (math.cos(h), math.sin(h)), (math.sin(h), -math.cos(h))
        return x - behind * f[0] + w2 / 2 * n[0] - x_lane
    a, b = lo, hi
    for _ in range(60):
        m = (a + b) / 2
        if (g(a) < 0) == (g(m) < 0): a = m
        else: b = m
    x, y, h = path2.at(a)
    f, n = (math.cos(h), math.sin(h)), (math.sin(h), -math.cos(h))
    return a, y - behind * f[1] + w2 / 2 * n[1]


# ---------------------------------------------------------------- top-down view
class TopView:
    def __init__(self, scale, cx=0.0, cy=0.0):
        self.k, self.cx, self.cy = scale, cx, cy

    def p(self, x, y):
        return Q(MAP_W / 2 + (x - self.cx) * self.k, MAP_H / 2 - (y - self.cy) * self.k)

    def poly(self, d, pts, **kw): d.polygon([self.p(*q) for q in pts], **kw)

    def rect(self, d, x0, y0, x1, y1, **kw): self.poly(d, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], **kw)


def seg_quad(x0, y0, x1, y1, w):
    """A painted line of width w (metres) as a ground polygon."""
    dx, dy = x1 - x0, y1 - y0; n = math.hypot(dx, dy) or 1e-9; nx, ny = -dy / n * w / 2, dx / n * w / 2
    return [(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)]


def prim_polys(sc):
    """A scenario's own road layout (sc["prims"]: highway, T-junction ...) as ground polygons, in drawing order. The
    first two demos keep the built-in four-way intersection below."""
    out = []
    for pr in sc["prims"]:
        if pr[0] == "poly": out.append((pr[1], pr[2]))
        else: _, x0, y0, x1, y1, w, col = pr; out.append((seg_quad(x0, y0, x1, y1, w), col))
    return out


def draw_street_names(d, v, sc):
    for txt, (x, y), ang in sc.get("streets", []):
        tw = font("SemiBold", 18).getbbox(txt)
        im = Image.new("RGBA", (tw[2] + 8, tw[3] + 8), (0, 0, 0, 0)); ImageDraw.Draw(im).text((4, 4), txt, font=font("SemiBold", 18), fill=(200, 205, 212, 200))
        im = im.rotate(ang, expand=True); px, py = v.p(x, y)
        d._image.paste(im, (int(px - im.width / 2), int(py - im.height / 2)), im)


def octagon(cx, cy, r):
    return [(cx + r * math.cos(math.pi / 8 + i * math.pi / 4), cy + r * math.sin(math.pi / 8 + i * math.pi / 4)) for i in range(8)]


def draw_signs_top(d, v, sc):
    """Stop signs seen from above: a red octagon with STOP, the same size on screen at every scale."""
    for sg in sc.get("signs", []):
        px, py = v.p(*sg["at"]); r = 17 * SS
        d.polygon(octagon(px, py, r), fill=(200, 36, 36), outline=(245, 245, 245))
        d.text((px, py), "STOP", font=font("Bold", 10), fill=(250, 250, 250), anchor="mm")
        if sg.get("label"): d.text((px, py + r + 12 * SS), sg["label"], font=font("Bold", 13, mono=True), fill=DIM, anchor="mm")


def draw_roads(d, v, sc):
    if sc.get("prims"):
        d.rectangle([Q(0, 0), Q(MAP_W, MAP_H)], fill=GROUND)
        for pts, col in prim_polys(sc): v.poly(d, pts, fill=col)
        draw_street_names(d, v, sc); draw_signs_top(d, v, sc)
        return
    big = 400
    d.rectangle([Q(0, 0), Q(MAP_W, MAP_H)], fill=GROUND)
    v.rect(d, -HALF - 3.5, -big, HALF + 3.5, big, fill=WALK); v.rect(d, -big, -HALF - 3.5, big, HALF + 3.5, fill=WALK)
    v.rect(d, -HALF, -big, HALF, big, fill=ASPHALT); v.rect(d, -big, -HALF, big, HALF, fill=ASPHALT)
    lw = max(1, int(0.15 * v.k * SS))
    for sgn in (-1, 1):
        for x in (sgn * 0.12,):   # double yellow centre lines, both roads, outside the box
            for a, b in ((HALF + 3.5, big), (-big, -HALF - 3.5)):
                d.line([v.p(x, a), v.p(x, b)], fill=YELLOW, width=lw); d.line([v.p(a, x), v.p(b, x)], fill=YELLOW, width=lw)
        # dashed lane lines
        for along in range(int(HALF + 4), big, 9):
            for a0 in (along, -along - 3):
                d.line([v.p(sgn * LANE, a0), v.p(sgn * LANE, a0 + 3)], fill=WHITE, width=lw)
                d.line([v.p(a0, sgn * LANE), v.p(a0 + 3, sgn * LANE)], fill=WHITE, width=lw)
    # stop bars (right-hand traffic: each approach's bar covers its own two lanes) and crosswalks
    sb = max(2, int(0.45 * v.k * SS))
    d.line([v.p(0.2, -HALF - 3.8), v.p(HALF, -HALF - 3.8)], fill=WHITE, width=sb)
    d.line([v.p(-HALF, HALF + 3.8), v.p(-0.2, HALF + 3.8)], fill=WHITE, width=sb)
    d.line([v.p(-HALF - 3.8, -HALF), v.p(-HALF - 3.8, -0.2)], fill=WHITE, width=sb)
    d.line([v.p(HALF + 3.8, 0.2), v.p(HALF + 3.8, HALF)], fill=WHITE, width=sb)
    for i in range(-6, 7):
        a = i * 1.1
        v.rect(d, a - 0.3, HALF + 0.6, a + 0.3, HALF + 3.0, fill=(205, 208, 212)); v.rect(d, a - 0.3, -HALF - 3.0, a + 0.3, -HALF - 0.6, fill=(205, 208, 212))
        v.rect(d, HALF + 0.6, a - 0.3, HALF + 3.0, a + 0.3, fill=(205, 208, 212)); v.rect(d, -HALF - 3.0, a - 0.3, -HALF - 0.6, a + 0.3, fill=(205, 208, 212))
    # street names
    draw_street_names(d, v, sc)


def draw_signals(d, v, sc, t):
    for sig in sc.get("signals", []):
        x, y = sig["at"]; state = sig["state"](t) if callable(sig["state"]) else sig["state"]
        px, py = v.p(x, y); r = 9 * SS
        d.rounded_rectangle([px - r * 1.3, py - r * 3.7, px + r * 1.3, py + r * 3.7], radius=r, fill=(20, 22, 26), outline=(120, 124, 130), width=SS)
        for j, (col, name) in enumerate(((RED, "red"), (AMBER, "amber"), (GREEN, "green"))):
            on = state == name
            d.ellipse([px - r, py - r * 3.3 + j * r * 2.3, px + r, py - r * 1.3 + j * r * 2.3], fill=col if on else (52, 54, 58))
        d.text((px, py + r * 4.9), sig["label"], font=font("Bold", 13, mono=True), fill=DIM, anchor="mm")


def draw_semi_top(d, v, car, t):
    x, y, h, _ = car.state(t); kx, ky, th = car.trailer_at(car.s_at(t)); dark = tuple(int(c * 0.55) for c in car.color)
    v.poly(d, box(x, y, h, 3.3, 3.3, 1.1), fill=(34, 38, 44))                                 # frame
    for a in (-1.0, -2.3): v.poly(d, box(x, y, h, a + 0.5, -a + 0.5, 2.5), fill=(16, 18, 21))  # drive wheels
    v.poly(d, box(x, y, h, 3.3, 0.1, 2.5), fill=car.color, outline=(15, 17, 20), width=SS * 2)
    v.poly(d, box(x, y, h, 2.35, -1.65, 2.2), fill=(28, 34, 44))                              # windscreen
    v.poly(d, car.trailer(t), fill=(222, 226, 230), outline=(15, 17, 20), width=SS * 2)
    for a in range(1, 15, 2):                                                                 # roof ribs
        v.poly(d, box(kx, ky, th, -a + 0.04, a + 0.04, 2.3), fill=(196, 201, 207))
    v.poly(d, box(kx, ky, th, 1.0, -0.6, 2.6), fill=dark); v.poly(d, box(kx, ky, th, -14.75, 15.15, 2.6), fill=dark)


def draw_car_top(d, v, car, t, alpha=1.0):
    if isinstance(car, Semi): return draw_semi_top(d, v, car, t)
    if isinstance(car, Moto):
        for base, z0, _, col in car.parts(t)[:5]: v.poly(d, base, fill=col, outline=(15, 17, 20), width=SS)
        x, y, h, _ = car.state(t); px, py = v.p(x + 0.14 * math.cos(h), y + 0.14 * math.sin(h)); q = v.p(x + 0.34, y)[0] - v.p(x, y)[0]; q = abs(q) * 0.55
        return d.ellipse([px - q, py - q, px + q, py + q], fill=(236, 240, 244), outline=(15, 17, 20), width=SS)
    pts = car.corners(t)
    col = tuple(int(c * alpha + ASPHALT[i] * (1 - alpha)) for i, c in enumerate(car.color))
    v.poly(d, pts, fill=col, outline=(15, 17, 20), width=SS * 2)
    # windscreen: a dark band at the front third
    x, y, h, _ = car.state(t); f, n = (math.cos(h), math.sin(h)), (math.sin(h), -math.cos(h))
    hl, hw = car.length / 2, car.width / 2 - 0.18
    ws = [(x + f[0] * a + n[0] * b, y + f[1] * a + n[1] * b) for a, b in ((hl * 0.45, -hw), (hl * 0.45, hw), (hl * 0.12, hw), (hl * 0.12, -hw))]
    v.poly(d, ws, fill=(28, 34, 44))
    v.poly(d, [(x + f[0] * a + n[0] * b, y + f[1] * a + n[1] * b) for a, b in ((-hl * 0.55, -hw), (-hl * 0.55, hw), (-hl * 0.75, hw), (-hl * 0.75, -hw))], fill=(28, 34, 44))


def tag(d, xy, text, color):
    px, py = xy; f = font("Bold", 20)
    bw = f.getlength(text) / SS + 24
    d.rounded_rectangle([px, py, px + bw * SS, py + 34 * SS], radius=8 * SS, fill=(14, 16, 20), outline=color, width=2 * SS)
    d.text((px + 12 * SS, py + 17 * SS), text, font=f, fill=TEXT, anchor="lm")


def draw_trails(d, v, sc, t):
    for car in sc["cars"]:
        if not car.label: continue
        tt = sc["t_start"]
        while tt < t - 0.05:
            x, y, _, _ = car.state(tt); px, py = v.p(x, y); r = 3 * SS
            d.ellipse([px - r, py - r, px + r, py + r], fill=tuple(int(c * 0.75) for c in car.color))
            tt += 0.5


def watermark(d):
    d.rounded_rectangle([Q(24, 22), Q(618, 66)], radius=10 * SS, fill=(14, 16, 20), outline=(230, 190, 60), width=2 * SS)
    d.text(Q(321, 44), "ILLUSTRATIVE ANIMATION — NOT TO SCALE", font=font("Bold", 21, mono=True), fill=(240, 205, 90), anchor="mm")


def panel(d, sc, t, mode):
    x0 = MAP_W
    d.rectangle([Q(x0, 0), Q(W, H)], fill=PANEL); d.line([Q(x0, 0), Q(x0, H)], fill=(40, 46, 58), width=2 * SS)
    d.text(Q(x0 + 32, 40), "CRASH EXPLAINER", font=font("Bold", 16, mono=True), fill=DIM)
    yy = 70
    for line in sc["title_lines"]:
        d.text(Q(x0 + 32, yy), line, font=font("Bold", 30), fill=TEXT); yy += 40
    d.text(Q(x0 + 32, yy + 4), sc["subtitle"], font=font("Medium", 18), fill=DIM); yy += 52
    d.text(Q(x0 + 32, yy), mode, font=font("Bold", 16, mono=True), fill=(240, 205, 90)); yy += 40
    for car in sc["cars"]:
        if not car.label: continue
        _, _, _, sp = car.state(t)
        d.rounded_rectangle([Q(x0 + 28, yy), Q(W - 28, yy + 84)], radius=12 * SS, fill=(26, 31, 42))
        d.rounded_rectangle([Q(x0 + 28, yy), Q(x0 + 38, yy + 84)], radius=4 * SS, fill=car.color)
        d.text(Q(x0 + 54, yy + 24), f"{car.label} · {car.name}", font=font("SemiBold", 20), fill=TEXT, anchor="lm")
        d.text(Q(x0 + 54, yy + 58), car.desc, font=font("Medium", 16), fill=DIM, anchor="lm")
        d.text(Q(W - 44, yy + 42), mph(sp), font=font("Bold", 30), fill=TEXT, anchor="rm")
        yy += 100
    yy += 8
    d.text(Q(x0 + 32, yy), "TIMELINE", font=font("Bold", 16, mono=True), fill=DIM); yy += 34
    for et, text in sc["events"]:
        past = t >= et - 1e-6
        col = TEXT if past else (88, 96, 110)
        d.ellipse([Q(x0 + 34, yy + 6), Q(x0 + 46, yy + 18)], fill=(240, 205, 90) if past else (60, 66, 78))
        d.text(Q(x0 + 58, yy), tlabel(et), font=font("Bold", 17, mono=True), fill=col)
        lines = wrap(text, font("Medium", 18), 300)
        for j, ln in enumerate(lines):
            d.text(Q(x0 + 58, yy + 26 + j * 24), ln, font=font("Medium", 18), fill=col)
        yy += 34 + 24 * len(lines)
    d.text(Q(x0 + 32, H - 70), "Built only from the facts supplied.", font=font("Medium", 15), fill=DIM)
    d.text(Q(x0 + 32, H - 46), "Generic demo scenario — not a real case.", font=font("Medium", 15), fill=DIM)


def wrap(text, f, max_px):
    words, lines, cur = text.split(), [], ""
    for w in words:
        trial = (cur + " " + w).strip()
        if f.getlength(trial) / SS <= max_px: cur = trial
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines


def timeline(d, sc, t):
    a, b = sc["t_start"], sc["t_end"]; x0, x1, y = 60, MAP_W - 60, MAP_H + 46
    d.rectangle([Q(0, MAP_H), Q(MAP_W, H)], fill=(14, 17, 23))
    d.line([Q(x0, y), Q(x1, y)], fill=(70, 78, 92), width=4 * SS)
    X = lambda tt: x0 + (tt - a) / (b - a) * (x1 - x0)
    d.line([Q(x0, y), Q(X(min(b, max(a, t))), y)], fill=(240, 205, 90), width=4 * SS)
    for et, _ in sc["events"]:
        d.line([Q(X(et), y - 12), Q(X(et), y + 12)], fill=TEXT if t >= et else (90, 98, 112), width=2 * SS)
    for s in range(math.ceil(a), int(b) + 1):
        d.text(Q(X(s), y + 26), "T 0" if s == 0 else f"{s:+d} s", font=font("Medium", 14, mono=True), fill=DIM, anchor="mm")
    cx = X(min(b, max(a, t)))
    d.ellipse([Q(cx - 9, y - 9), Q(cx + 9, y + 9)], fill=(240, 205, 90))
    d.text(Q(x0, y - 26), tlabel(t), font=font("Bold", 18, mono=True), fill=TEXT, anchor="lm")


def frame_top(sc, t, mode, view):
    im = Image.new("RGB", (W * SS, H * SS), PANEL); d = ImageDraw.Draw(im)
    draw_roads(d, view, sc); draw_signals(d, view, sc, t); draw_trails(d, view, sc, t)
    for car in sc["cars"]: draw_car_top(d, view, car, t)
    if 0 <= t < 0.6:   # contact flash
        x, y = sc["contact"]; px, py = view.p(x, y); r = (14 + 40 * t) * SS
        d.ellipse([px - r, py - r, px + r, py + r], outline=(255, 235, 140), width=3 * SS)
    for car in sc["cars"]:
        if not car.label: continue
        x, y, _, sp = car.state(t); px, py = view.p(x, y)
        ox, oy = car.tag_offset
        tag(d, (px + ox * SS, py + oy * SS), f"{car.label}  {mph(sp)}", car.color)
    watermark(d); timeline(d, sc, t); panel(d, sc, t, mode)
    d.rectangle([Q(0, MAP_H - 2), Q(MAP_W, MAP_H)], fill=(40, 46, 58))
    return im


# ---------------------------------------------------------------- oblique 3D view
class Cam:
    def __init__(self, pos, target, focal=1500, cx=MAP_W / 2, cy=MAP_H / 2):
        self.c = pos; f = [target[i] - pos[i] for i in range(3)]; n = math.sqrt(sum(a * a for a in f)); self.f = [a / n for a in f]
        r = [self.f[1], -self.f[0], 0.0]; n = math.hypot(r[0], r[1]); self.r = [r[0] / n, r[1] / n, 0.0]
        fx, fy, fz = self.f; rx, ry, rz = self.r
        self.u = [ry * fz - rz * fy, rz * fx - rx * fz, rx * fy - ry * fx]
        self.focal, self.cx, self.cy = focal, cx, cy

    def cam(self, p):
        d = [p[i] - self.c[i] for i in range(3)]
        return (sum(d[i] * self.r[i] for i in range(3)), sum(d[i] * self.u[i] for i in range(3)), sum(d[i] * self.f[i] for i in range(3)))

    def scr(self, c):
        x, y, z = c
        return Q(self.cx + self.focal * x / z, self.cy - self.focal * y / z)

    def poly(self, pts3, near=1.0):
        """Projected polygon, clipped at the near plane (Sutherland-Hodgman); None when nothing is in front."""
        cs = [self.cam(p) for p in pts3]; out = []
        for i in range(len(cs)):
            a, b = cs[i], cs[(i + 1) % len(cs)]
            ina, inb = a[2] >= near, b[2] >= near
            if ina: out.append(a)
            if ina != inb:
                k = (near - a[2]) / (b[2] - a[2]); out.append(tuple(a[j] + (b[j] - a[j]) * k for j in range(3)))
        return [self.scr(c) for c in out] if len(out) >= 3 else None


def frame_3d(sc, t, mode, cam):
    im = Image.new("RGB", (W * SS, H * SS), PANEL); d = ImageDraw.Draw(im)
    # sky-less: a horizon gradient above the ground
    d.rectangle([Q(0, 0), Q(MAP_W, MAP_H)], fill=(24, 30, 38))
    def gp(pts, col):
        pp = cam.poly([(x, y, 0.0) for x, y in pts])
        if pp: d.polygon(pp, fill=col)
    if sc.get("prims"):
        big = sc.get("big", 260)
        gp([(-big, -big), (big, -big), (big, big), (-big, big)], GROUND)
        for pts, col in prim_polys(sc): gp(pts, col)
        return frame_3d_rest(sc, t, mode, cam, im, d)
    big = 260
    gp([(-big, -big), (big, -big), (big, big), (-big, big)], GROUND)
    gp([(-HALF - 3.5, -big), (HALF + 3.5, -big), (HALF + 3.5, big), (-HALF - 3.5, big)], WALK)
    gp([(-big, -HALF - 3.5), (big, -HALF - 3.5), (big, HALF + 3.5), (-big, HALF + 3.5)], WALK)
    gp([(-HALF, -big), (HALF, -big), (HALF, big), (-HALF, big)], ASPHALT)
    gp([(-big, -HALF), (big, -HALF), (big, HALF), (-big, HALF)], ASPHALT)
    def stripe(x0, y0, x1, y1, w, col):
        dx, dy = x1 - x0, y1 - y0; n = math.hypot(dx, dy); nx, ny = -dy / n * w / 2, dx / n * w / 2
        gp([(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)], col)
    for sgn in (-1, 1):
        for a, b in ((HALF + 3.5, big), (-big, -HALF - 3.5)):
            stripe(sgn * 0.12, a, sgn * 0.12, b, 0.12, YELLOW); stripe(a, sgn * 0.12, b, sgn * 0.12, 0.12, YELLOW)
        for along in range(int(HALF + 4), 120, 9):
            for a0 in (along, -along - 3):
                stripe(sgn * LANE, a0, sgn * LANE, a0 + 3, 0.14, WHITE); stripe(a0, sgn * LANE, a0 + 3, sgn * LANE, 0.14, WHITE)
    stripe(0.2, -HALF - 3.8, HALF, -HALF - 3.8, 0.45, WHITE); stripe(-HALF, HALF + 3.8, -0.2, HALF + 3.8, 0.45, WHITE)
    stripe(-HALF - 3.8, -HALF, -HALF - 3.8, -0.2, 0.45, WHITE); stripe(HALF + 3.8, 0.2, HALF + 3.8, HALF, 0.45, WHITE)
    for i in range(-6, 7):
        a = i * 1.1
        for (x0, y0, x1, y1) in ((a, HALF + 0.6, a, HALF + 3.0), (a, -HALF - 3.0, a, -HALF - 0.6), (HALF + 0.6, a, HALF + 3.0, a), (-HALF - 3.0, a, -HALF - 0.6, a)):
            stripe(x0, y0, x1, y1, 0.6, (205, 208, 212))
    return frame_3d_rest(sc, t, mode, cam, im, d)


def frame_3d_rest(sc, t, mode, cam, im, d):
    # vehicles: a body box and a cabin box, faces painted far to near with simple light
    faces = []
    def solid(base, z0, z1, col):
        cx, cy = sum(p[0] for p in base) / 4, sum(p[1] for p in base) / 4
        for i in range(4):
            p, q = base[i], base[(i + 1) % 4]; mx, my = (p[0] + q[0]) / 2 - cx, (p[1] + q[1]) / 2 - cy
            light = 0.55 + 0.35 * max(0.0, (mx * -0.6 + my * -0.8) / max(1e-6, math.hypot(mx, my)))
            faces.append(([(*p, z0), (*q, z0), (*q, z1), (*p, z1)], tuple(int(c * light) for c in col)))
        faces.append(([(*p, z1) for p in base], tuple(min(255, int(c * 1.05)) for c in col)))
    for car in sc["cars"]:
        if isinstance(car, Semi):
            x, y, h, _ = car.state(t); kx, ky, th = car.trailer_at(car.s_at(t))
            solid(box(x, y, h, 3.3, 3.3, 1.1), 0.5, 1.0, (60, 64, 70))
            for a in (-1.0, -2.3): solid(box(x, y, h, a + 0.5, -a + 0.5, 2.5), 0.05, 1.0, (40, 42, 46))
            solid(box(x, y, h, 3.3, 0.1, 2.5), 0.4, 1.9, car.color); solid(box(x, y, h, 2.9, 0.1, 2.4), 1.9, 2.9, (62, 78, 96)); solid(box(x, y, h, 2.7, 0.1, 2.45), 2.9, 3.6, car.color)
            for a in (11.6, 12.9): solid(box(kx, ky, th, -a + 0.5, a + 0.5, 2.5), 0.05, 1.0, (40, 42, 46))
            n = 6; step = (car.NOSE + car.TAIL) / n     # in pieces, so the painter's order stays right along 16 m
            for i in range(n): solid(box(kx, ky, th, car.NOSE - i * step, -(car.NOSE - (i + 1) * step), 2.6), 1.1, 4.1, (222, 226, 230))
            continue
        if isinstance(car, Moto):
            for base, z0, z1, col in car.parts(t): solid(base, z0, z1, col)
            continue
        cs, cl = getattr(car, "cabin", (-0.08, 0.55))   # cabin position (share of length, + is forward) and length share
        for (inset_l, z0, z1, shift, scale_l) in ((0.0, 0.25, 0.95, 0.0, 1.0), (0.0, 0.95, 1.5, cs, cl)):
            x, y, h, _ = car.state(t); f, n = (math.cos(h), math.sin(h)), (math.sin(h), -math.cos(h))
            hl, hw = car.length / 2 * scale_l, car.width / 2 - (0.12 if z0 > 0.5 else 0.0)
            cx, cy = x + f[0] * shift * car.length, y + f[1] * shift * car.length
            base = [(cx + f[0] * a + n[0] * b, cy + f[1] * a + n[1] * b) for a, b in ((hl, -hw), (hl, hw), (-hl, hw), (-hl, -hw))]
            top = [(px, py, z1) for px, py in base]; bot = [(px, py, z0) for px, py in base]
            glass = z0 > 0.5
            for i in range(4):
                j = (i + 1) % 4; quad = [bot[i], bot[j], top[j], top[i]]
                mx, my = (base[i][0] + base[j][0]) / 2 - cx, (base[i][1] + base[j][1]) / 2 - cy
                light = 0.55 + 0.35 * max(0.0, (mx * -0.6 + my * -0.8) / max(1e-6, math.hypot(mx, my)))
                col = (40, 52, 66) if glass else tuple(int(c * light) for c in car.color)
                faces.append((quad, col))
            faces.append((top, tuple(min(255, int(c * 1.05)) for c in car.color)))
    faces.sort(key=lambda fc: -sum(cam.cam(p)[2] for p in fc[0]) / len(fc[0]))
    for quad, col in faces:
        pp = cam.poly(quad)
        if pp: d.polygon(pp, fill=col, outline=(15, 17, 20) if min(col) < 100 else (150, 156, 163))
    for sig in sc.get("signals", []):   # a pole with the lit lamp, so the signal state reads in this view too
        x, y = sig["at"]; state = sig["state"](t) if callable(sig["state"]) else sig["state"]
        a, b = cam.cam((x, y, 0.0)), cam.cam((x, y, 4.6))
        if a[2] > 1 and b[2] > 1:
            pa, pb = cam.scr(a), cam.scr(b); r = max(5 * SS, int(cam.focal * 0.35 / b[2] * SS))
            d.line([pa, pb], fill=(110, 114, 120), width=max(SS, r // 3))
            d.rounded_rectangle([pb[0] - r * 1.3, pb[1] - r * 3.7, pb[0] + r * 1.3, pb[1] + r * 0.2], radius=r // 2, fill=(20, 22, 26))
            for j, (col, name) in enumerate(((RED, "red"), (AMBER, "amber"), (GREEN, "green"))):
                cy_ = pb[1] - r * 3.0 + j * r * 1.2
                d.ellipse([pb[0] - r * 0.55, cy_ - r * 0.55, pb[0] + r * 0.55, cy_ + r * 0.55], fill=col if state == name else (52, 54, 58))
    for sg in sc.get("signs", []):   # a stop sign on its post, facing the viewer
        x, y = sg["at"]; a, b = cam.cam((x, y, 0.0)), cam.cam((x, y, 2.4))
        if a[2] > 1 and b[2] > 1:
            pa, pb = cam.scr(a), cam.scr(b); r = max(6 * SS, int(cam.focal * 0.45 / b[2] * SS))
            d.line([pa, pb], fill=(150, 154, 160), width=max(SS, r // 5))
            d.polygon(octagon(pb[0], pb[1] - r * 0.6, r), fill=(200, 36, 36), outline=(245, 245, 245))
            if r >= 9 * SS: d.text((pb[0], pb[1] - r * 0.6), "STOP", font=font("Bold", max(6, r / SS * 0.55)), fill=(250, 250, 250), anchor="mm")
    if 0 <= t < 0.6:
        x, y = sc["contact"]; c = cam.cam((x, y, 1.0))
        if c[2] > 1:
            px, py = cam.scr(c); r = (16 + 40 * t) * SS
            d.ellipse([px - r, py - r, px + r, py + r], outline=(255, 235, 140), width=3 * SS)
    for car in sc["cars"]:
        if not car.label: continue
        x, y, _, sp = car.state(t); c = cam.cam((x, y, 2.6))
        if c[2] > 1:
            ox, oy = getattr(car, "tag3d", (-60, -40)); px, py = cam.scr(c); tag(d, (px + ox * SS, py + oy * SS), f"{car.label}  {mph(sp)}", car.color)
    watermark(d); timeline(d, sc, t); panel(d, sc, t, mode)
    d.rectangle([Q(0, MAP_H - 2), Q(MAP_W, MAP_H)], fill=(40, 46, 58))
    return im


# ---------------------------------------------------------------- cards
def card(lines, small, t, note=None):
    im = Image.new("RGB", (W * SS, H * SS), (12, 15, 21)); d = ImageDraw.Draw(im)
    a = ease(t / 0.6)
    col = lambda c: tuple(int(v * a + 12 * (1 - a)) for v in c)
    d.text(Q(W / 2, 300), "CRASH EXPLAINER", font=font("Bold", 24, mono=True), fill=col(DIM), anchor="mm")
    y = 400
    for ln in lines:
        d.text(Q(W / 2, y), ln, font=font("ExtraBold", 64), fill=col(TEXT), anchor="mm"); y += 84
    y += 20
    for ln in small:
        d.text(Q(W / 2, y), ln, font=font("Medium", 28), fill=col(DIM), anchor="mm"); y += 44
    d.rounded_rectangle([Q(W / 2 - 330, 900), Q(W / 2 + 330, 950)], radius=10 * SS, outline=col((230, 190, 60)), width=2 * SS)
    d.text(Q(W / 2, 925), "ILLUSTRATIVE ANIMATION — NOT TO SCALE", font=font("Bold", 22, mono=True), fill=col((240, 205, 90)), anchor="mm")
    if note: d.text(Q(W / 2, 1000), note, font=font("Medium", 20), fill=col(DIM), anchor="mm")
    return im


# ---------------------------------------------------------------- the film
def segments(sc):
    """[(duration s, kind, a, b, speed)] -> the film: title, real time, slow replay, oblique view, end card."""
    a, b = sc["t_start"], sc["t_end"]
    ra, rb = sc["replay"]
    return [(3.0, "title"), ((b - a), "top", a, 1.0, "TOP VIEW · REAL TIME"),
            ((rb - ra) / 0.25, "top", ra, 0.25, "TOP VIEW · REPLAY 0.25× SPEED"),
            ((sc["obl"][1] - sc["obl"][0]) / 0.5, "3d", sc["obl"][0], 0.5, "OBLIQUE 3D VIEW · 0.5× SPEED"),
            (4.5, "end")]


def _render(args):
    i, sc_name, out = args
    import demos
    sc = demos.SCENARIOS[sc_name]()
    tt = i / FPS; acc = 0.0
    for seg in segments(sc):
        if tt < acc + seg[0] or seg is segments(sc)[-1]: break
        acc += seg[0]
    local = tt - acc; kind = seg[1]
    if kind == "title":
        im = card(sc["title_lines"], [sc["subtitle"]], local, "Generic demo scenario — not a real case")
    elif kind == "end":
        im = card(["Facts used"], sc["facts"], local, "Built only from the facts supplied · not an expert reconstruction")
    else:
        t = min(seg[2] + local * seg[3], sc.get("stop_at", 1e9))   # a scenario may stop at the contact (motorcycle)
        # a scenario may move its views with the vehicles (a highway): center/camera are then functions of t
        if kind == "top": im = frame_top(sc, t, seg[4], TopView(sc["scale"], *(sc["center"](t) if callable(sc["center"]) else sc["center"])))
        else: im = frame_3d(sc, t, seg[4], Cam(*(sc["camera"](t) if callable(sc["camera"]) else sc["camera"])))
    im = im.resize((W, H), Image.LANCZOS)
    im.save(f"{out}/{i:06d}.jpg", quality=90)
    return i


def impact_times(sc):
    """Film seconds where T 0 is shown (for the impact sound)."""
    out, acc = [], 0.0
    for seg in segments(sc):
        if seg[1] in ("top", "3d"): out.append(acc + (0.0 - seg[2]) / seg[3])
        acc += seg[0]
    return out, acc


def render(sc_name, out_mp4, workers=4, only_frames=None):
    import demos
    sc = demos.SCENARIOS[sc_name]()
    work = os.path.join(os.path.dirname(out_mp4), "work", sc_name); fr = os.path.join(work, "f")
    os.makedirs(fr, exist_ok=True)
    hits, total = impact_times(sc)
    n = int(total * FPS)
    idx = only_frames if only_frames is not None else range(n)
    if only_frames is None:
        for f in os.listdir(fr): os.remove(os.path.join(fr, f))
    sys.path.insert(0, HERE)
    with Pool(workers) as pool: list(pool.imap_unordered(_render, [(i, sc_name, fr) for i in idx], chunksize=20))
    if only_frames is not None: return fr
    # sound: road ambience (low-passed brown noise with a slow swell, never a tone) and a soft impact at every T 0
    amb = os.path.join(work, "amb.wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", f"anoisesrc=color=brown:amplitude=0.5:duration={total:.2f}:seed=7",
                    "-f", "lavfi", "-i", f"anoisesrc=color=pink:amplitude=0.08:duration={total:.2f}:seed=11",
                    "-filter_complex", "[0]lowpass=f=420,highpass=f=40,volume=0.9[a];[1]lowpass=f=2600,highpass=f=300,tremolo=f=0.15:d=0.5[b];"
                    "[a][b]amix=inputs=2:normalize=0,afade=t=in:d=1.5,afade=t=out:st=" + f"{total - 1.5:.2f}:d=1.5", "-ac", "2", "-ar", "48000", amb], check=True)
    inputs, filt = ["-i", amb], ["[0:a]volume=1.0[a0]"]
    for j, at in enumerate(hits, start=1):
        inputs += ["-i", HIT]; filt.append(f"[{j}:a]adelay={int(at * 1000)}|{int(at * 1000)},volume={0.55 if j == 1 else 0.4}[a{j}]")
    filt.append("".join(f"[a{j}]" for j in range(len(hits) + 1)) + f"amix=inputs={len(hits) + 1}:normalize=0,apad,atrim=0:{total:.2f}[m]")
    wav = os.path.join(work, "mix.wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", ";".join(filt), "-map", "[m]", "-ar", "48000", wav], check=True)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{fr}/%06d.jpg", "-i", wav, "-c:v", "libx264", "-pix_fmt", "yuv420p",
                    "-crf", "20", "-preset", "medium", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out_mp4], check=True)
    return master(out_mp4, lufs=-17.0)   # subtle: no narration, so quieter than a YouTube video, still inside the check (-18..-11)
