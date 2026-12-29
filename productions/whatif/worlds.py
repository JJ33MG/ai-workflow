"""What If, the worlds (29 Dec 2026): big things kit2.py's Shorts can be set in, made once with numpy and reused.
Space (a real relief Moon, the Earth from NASA's Blue Marble, a Moon that breaks into pieces), street level (a city at dusk
in layers, flood water), inside the body, and the Earth cut open. The fixed parts of every What If stay in kit2.py: the
extruded letters, the number read-out with one line under it, the Explorer, the corner mark, the way it ends."""
import math, os, random
import numpy as np
from kit2 import *
MAPS = os.environ.get("EARTH_MAPS", "/home/user/roadgem/frontend/node_modules/three-globe/example/img")   # NASA Blue Marble / Black Marble, public domain

# ---------------------------------------------------------------- space
def disc(n):
    v = (np.arange(n) + .5) / n * 2 - 1; x, y = np.meshgrid(v, v); r2 = x * x + y * y; z = np.sqrt(np.clip(1 - r2, 0, 1))
    return x, y, z, np.clip((1 - np.sqrt(r2)) * n / 2, 0, 1)
def moon_tex(n=1300, seed=4, light=(-.62, -.45, .64), amb=.10, warm=(1.0, .97, .92)):
    """The Moon as a disc: dark seas, about 900 craters with rims, lit from one side."""
    x, y, z, a = disc(n); r = np.random.default_rng(seed); P = np.dstack([x, y, z])
    big = noise(n, 2.6, seed); fine = noise(n, 1.7, seed + 1); sea = np.clip((big - .52) * 7 + (fine - .5) * 1.6, 0, 1)
    h = fine * .020 + noise(n, 1.35, seed + 2) * .010; ray = np.zeros((n, n))
    for k in range(900):
        d = r.normal(size=3); d /= np.linalg.norm(d); d[2] = abs(d[2]); s = min(.125, .0105 * (1 / max(1e-3, r.random())) ** .55)
        cx, cy = (d[0] + 1) / 2 * n, (d[1] + 1) / 2 * n; m = int(s * n * 1.1) + 3
        x0, x1, y0, y1 = max(0, int(cx - m)), min(n, int(cx + m)), max(0, int(cy - m)), min(n, int(cy + m))
        if x1 - x0 < 3 or y1 - y0 < 3: continue
        q = np.sqrt(np.clip(2 - 2 * (P[y0:y1, x0:x1] @ d), 0, 9)) / s
        h[y0:y1, x0:x1] += s * .20 * (np.where(q < 1, (q ** 2.6 - 1) * .8, 0) + .55 * np.exp(-((q - 1.02) / .16) ** 2)) * (.35 if k % 3 == 0 else 1)
    for k in range(5):                                                        # young craters with bright rays
        d = np.array([r.uniform(-.7, .7), r.uniform(-.7, .7), .7]); d /= np.linalg.norm(d); dx, dy = x - d[0], y - d[1]; an = np.arctan2(dy, dx); q = np.hypot(dx, dy)
        ray += np.clip(np.cos(an * 9 + k) * .5 + np.cos(an * 23 + k * 2) * .5 - .1, 0, 1) * np.exp(-q * 5) * .5 + np.exp(-(q * 26) ** 2) * .6
    gy, gx = np.gradient(h, 2 / n); L = np.array(light) / np.linalg.norm(light)
    N = np.dstack([x - gx * 1.25, y - gy * 1.25, z + .02]); N /= np.linalg.norm(N, axis=2, keepdims=True); s = np.clip(N @ L, 0, 1) ** .85
    alb = .84 - .47 * sea + .10 * (fine - .5) + .25 * ray; c = np.clip(alb, .1, 1)[..., None] * (amb + 1.18 * s)[..., None] * np.array(warm)
    return image(np.dstack([c, a]))
def _map(name):
    im = skia.Image.open(f"{MAPS}/{name}.jpg"); return im.toarray(colorType=skia.kRGBA_8888_ColorType)[..., :3].astype(np.float32) / 255
def _look(m, lat, lon):
    H_, W_ = m.shape[:2]; u = ((lon / (2 * math.pi) + .5) % 1) * W_ - .5; v = np.clip((.5 - lat / math.pi) * H_ - .5, 0, H_ - 1.001)
    u0, v0 = np.floor(u).astype(int), np.floor(v).astype(int); fu, fv = (u - u0)[..., None], (v - v0)[..., None]; g = lambda a, b: m[np.clip(b, 0, H_ - 1), a % W_]
    return (g(u0, v0) * (1 - fu) + g(u0 + 1, v0) * fu) * (1 - fv) + (g(u0, v0 + 1) * (1 - fu) + g(u0 + 1, v0 + 1) * fu) * fv
def earth_tex(n=1300, lat0=25, lon0=10, light=(-.55, -.5, .67), dead=0.0, seed=9, clouds=True):
    """The Earth as a disc. dead 0 = today; 1 = the seas gone, the ground glowing through cracks."""
    x, y, z, a = disc(n); la, lo = math.radians(lat0), math.radians(lon0); Y = -y
    X1 = x; Y1 = Y * math.cos(la) + z * math.sin(la); Z1 = -Y * math.sin(la) + z * math.cos(la); lat = np.arcsin(np.clip(Y1, -1, 1)); lon = np.arctan2(X1, Z1) + lo
    col = _look(_map("earth-blue-marble"), lat, lon); L = np.array(light) / np.linalg.norm(light); s = x * L[0] + y * L[1] + z * L[2]; day = np.clip(s * 1.25 + .06, 0, 1)
    sea = np.clip((col[..., 2] - col[..., 0]) * 9 - .1, 0, 1); f = noise(n, 1.9, seed); g = noise(n, 2.3, seed + 1); col = np.clip(col * 1.32, 0, 1)
    if clouds: cl = np.clip((noise(n, 1.55, seed + 2, ax=1.9, ay=1.1) - .56) * 4.2, 0, 1)[..., None] * (1 - dead); col = col * (1 - cl * .72) + cl * .72
    if dead:
        crack = np.clip(1 - np.abs(2 * f - 1) * 7, 0, 1) ** 1.4 + .8 * np.clip(1 - np.abs(2 * noise(n, 1.7, seed + 5) - 1) * 9, 0, 1); rock = ramp(np.clip(g * .7 + f * .3, 0, 1), ((0, (34, 22, 24)), (.6, (92, 52, 40)), (1, (150, 92, 60))))
        hot = np.clip(crack + np.clip((g - .6) * 4, 0, 1), 0, 1.3)[..., None] * np.array([1.0, .42, .10]) + np.clip(crack - .75, 0, 1)[..., None] * np.array([.6, .8, .5]); k = dead
        spec = 0; body = (col * (1 - k) + rock * k) * day[..., None] + hot * k * 1.1
    else: spec = (np.clip(1 - ((x - L[0] * .55) ** 2 + (y - L[1] * .55) ** 2) * 9, 0, 1) ** 2 * sea * .28)[..., None]; body = col * day[..., None]
    rim = np.clip(1 - z, 0, 1) ** 2.4 * np.clip(s + .45, 0, 1); air = np.array([1.0, .42, .16]) * dead + np.array([.38, .68, 1.0]) * (1 - dead)
    return image(np.dstack([np.clip(body + spec + rim[..., None] * air * 1.1, 0, 1), a]))
def globe(c, img, x, y, r, air=(110, 180, 255), a=.55, rot=0.0):
    if air: c.drawCircle(x, y, r * 1.16, shade(rad((x, y), r * 1.16, [rgb(air, 0), rgb(air, 0), rgb(air, 255 * a), rgb(air, 70 * a), rgb(air, 0)], [0, .82, .862, .92, 1]), BlendMode=skia.BlendMode.kScreen))
    c.save(); c.translate(x, y); c.rotate(rot); c.drawImageRect(img, skia.Rect.MakeXYWH(-r, -r, 2 * r, 2 * r), MIP, skia.Paint()); c.restore()
class Stars:
    def __init__(s, n=260, seed=3): r = random.Random(seed); s.p = [(r.uniform(-120, W + 120), r.uniform(-120, H + 120), r.choice((1.2, 1.5, 2, 2.6, 3.4)), r.random() * 6, r.choice(((255, 255, 255), (200, 220, 255), (255, 226, 190)))) for _ in range(n)]
    def draw(s, c, t, dx=0, dy=0, a=1.0, streak=0):
        for x, y, r, ph, col in s.p:
            px, py = (x + dx * r / 3 + 120) % (W + 240) - 120, (y + dy * r / 3 + 120) % (H + 240) - 120; al = 255 * a * (.55 + .35 * math.sin(t * 2 + ph))
            if streak: c.drawPath(curve([(px, py), (px, py - streak * r / 3)]), pen(r, col, al))
            else: c.drawCircle(px, py, r, fill(col, al))
class Broken:
    """A disc cut into Voronoi pieces: open(u) lets go of the pieces nearest to `pull` first."""
    def __init__(s, n=58, seed=8, pull=90):
        r = random.Random(seed); s.pull = (math.cos(math.radians(pull)), math.sin(math.radians(pull))); pts = []
        while len(pts) < n:
            q = (r.uniform(-1, 1), r.uniform(-1, 1))
            if math.hypot(*q) < .98 and all(math.dist(q, o) > .13 for o in pts): pts.append(q)
        s.cells = []
        for i, p in enumerate(pts):
            poly_ = [(-1.2, -1.2), (1.2, -1.2), (1.2, 1.2), (-1.2, 1.2)]
            for j, o in enumerate(pts):
                if i == j: continue
                mx, my, nx, ny = (p[0] + o[0]) / 2, (p[1] + o[1]) / 2, o[0] - p[0], o[1] - p[1]; out = []
                for k in range(len(poly_)):
                    a, b = poly_[k], poly_[(k + 1) % len(poly_)]; da, db = (a[0] - mx) * nx + (a[1] - my) * ny, (b[0] - mx) * nx + (b[1] - my) * ny
                    if da <= 0: out.append(a)
                    if (da < 0) != (db < 0) and da != db: f = da / (da - db); out.append((a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f))
                poly_ = out
            jag = []                                                          # broken rock has no ruler-straight edges
            for k in range(len(poly_)):
                a, b = poly_[k], poly_[(k + 1) % len(poly_)]; m = 4; rr = random.Random(int((a[0] + b[0]) * 1e5) ^ int((a[1] + b[1]) * 1e5)); nn = [rr.uniform(-.035, .035) for _ in range(m)]
                if (a > b): nn = nn[::-1]
                L_ = math.dist(a, b) or 1; nx, ny = (-(b[1] - a[1]) / L_, (b[0] - a[0]) / L_) if a < b else ((b[1] - a[1]) / L_, -(b[0] - a[0]) / L_)
                jag.append(a); jag += [(lerp(a[0], b[0], (q + 1) / (m + 1)) + nx * nn[q] * min(1, L_ * 3), lerp(a[1], b[1], (q + 1) / (m + 1)) + ny * nn[q] * min(1, L_ * 3)) for q in range(m)]
            s.cells.append((p, jag, r.uniform(-1, 1), r.uniform(.6, 1.4)))
        s.cells.sort(key=lambda k: k[0][0] * s.pull[0] + k[0][1] * s.pull[1])
    def draw(s, c, img, x, y, r, crack=0.0, gap=0.0, t=0, stretch=0.0, hot=(255, 120, 40)):
        """crack 0..1: glowing lines; gap: how far the pieces are apart (in radii)."""
        c.save(); c.translate(x, y); c.rotate(math.degrees(math.atan2(s.pull[1], s.pull[0]))); c.scale(1 + stretch, 1 - stretch * .45); c.rotate(-math.degrees(math.atan2(s.pull[1], s.pull[0]))); c.scale(r, r); edge = oval(0, 0, 1)
        if gap <= 0: c.drawImageRect(img, skia.Rect.MakeXYWH(-1, -1, 2, 2), MIP, skia.Paint())
        for p, q, w, v in s.cells:
            near = (p[0] * s.pull[0] + p[1] * s.pull[1] + 1) / 2; g = gap * (.25 + 1.5 * near ** 1.6) * v; k = clamp(crack * 1.9 - (1 - near) * .9)
            c.save(); c.translate(p[0] * g * .8 + s.pull[0] * g * near * .9, p[1] * g * .8 + s.pull[1] * g * near * .9); c.translate(*p); c.rotate(w * g * 60); c.translate(-p[0], -p[1])
            path = poly(q); c.clipPath(edge, True) if gap <= 0 else None
            if gap > 0:
                piece = skia.Op(path, edge, skia.kIntersect_PathOp)
                if piece is None: c.restore(); continue
                c.save(); c.translate(.03, .045); c.drawPath(piece, fill(mix((52, 30, 30), hot, .35 * near))); c.restore(); c.save(); c.clipPath(piece, True); c.drawImageRect(img, skia.Rect.MakeXYWH(-1, -1, 2, 2), MIP, skia.Paint()); c.restore(); path = piece
            if k > 0:
                c.drawPath(path, pen(.030 * k, hot, 90 * k, MaskFilter=blur(.012))); c.drawPath(path, pen((.0075 * k) * v ** 2 + .0015, (255, 214, 150), 255 * k * min(1, v)))
            c.restore()
        c.restore()
class Debris:
    """Burning lumps with tails, falling in one direction (degrees, 90 = down)."""
    def __init__(s, n=26, seed=2, ang=100, area=(-200, -900, 1300, 1500), speed=(500, 1100), size=(5, 20)):
        r = random.Random(seed); s.p = [(r.uniform(area[0], area[2]), r.uniform(0, 1), r.uniform(*speed), r.uniform(*size), ang + r.uniform(-7, 7)) for _ in range(n)]; s.area = area
    def draw(s, c, t, a=1.0, tail=.34):
        h = s.area[3] - s.area[1]
        for x, u, v, r, an in s.p:
            d = (u * h + v * t) % h; dx, dy = math.cos(math.radians(an)), math.sin(math.radians(an)); px, py = x + dx * d, s.area[1] + dy * d; L = v * tail
            c.drawPath(poly([(px - dy * r, py + dx * r), (px + dy * r, py - dx * r), (px - dx * L, py - dy * L)]), shade(lin((px, py), (px - dx * L, py - dy * L), [rgb((255, 214, 130), 230 * a), rgb((255, 110, 40), 120 * a), rgb((255, 60, 20), 0)], [0, .3, 1]), BlendMode=skia.BlendMode.kScreen))
            c.drawCircle(px, py, r, fill((255, 246, 214), 255 * a)); glow(c, px, py, r * 5, (255, 140, 60), .55 * a)

# ---------------------------------------------------------------- street level
def skyline(seed, w=2600, h=1100, lo=.25, hi=.9, bw=(70, 150), col=(40, 44, 74), rim=(255, 176, 120), lit_=.32, win=9, gaps=0):
    """One layer of a city: towers with roofs, window grids and a rim of light on the left edge."""
    r = random.Random(seed)
    def d(c):
        x = -20
        while x < w:
            b = r.uniform(*bw); t = h * r.uniform(lo, hi) * (1.18 if r.random() < .16 else 1); y = h - t; kind = r.random(); shape = skia.Path(); shape.addRect(skia.Rect.MakeLTRB(x, y, x + b, h + 5))
            if kind < .22: shape.addRect(skia.Rect.MakeLTRB(x + b * .2, y - b * .35, x + b * .8, y)); shape.addRect(skia.Rect.MakeLTRB(x + b * .47, y - b * 1.1, x + b * .53, y))
            elif kind < .36: shape.addPath(poly([(x, y), (x + b, y - b * .5), (x + b, y)]))
            elif kind < .5: shape.addPath(poly([(x, y), (x + b / 2, y - b * .75), (x + b, y)]))
            elif kind < .75: shape.addRect(skia.Rect.MakeLTRB(x + b * .15, y - 16, x + b * .45, y))
            k = r.uniform(-.12, .16); f = lite(col, k) if k > 0 else dark(col, -k)
            c.drawPath(shape, shade(lin((x, 0), (x + b, 0), [rgb(mix(f, rim, .34)), rgb(f), rgb(dark(f, .38))], [0, .35, 1]))); c.drawPath(shape, shade(lin((0, y), (0, h), [rgb(rim, 46), rgb((10, 10, 34), 120)])))
            nx = max(2, int(b / (win * 1.9))); sx = b / nx
            yy = y + 14
            while yy < h:
                on = r.random() < .9
                for i in range(nx):
                    p = r.random()
                    if on and p < .86: c.drawRect(skia.Rect.MakeXYWH(x + i * sx + sx * .25, yy, sx * .5, win * 1.15), fill((255, 214, 138), r.uniform(150, 255)) if p < lit_ else fill((14, 16, 40), 95))
                yy += win * 2.2
            c.drawPath(shape, pen(2, rim, 60)); x += b + (r.uniform(2, 24) if r.random() < .5 else 0) + (r.uniform(0, gaps) if gaps else 0)
    return picture(w, h * 1.5, lambda c: (c.save(), c.translate(-w / 2, -h), d(c), c.restore()), 1.0)
def strip(c, img, x, y, k=1.0, a=1.0, tint=None):
    """A skyline layer: x = middle, y = its foot."""
    w, h = img.width() * k, img.height() * k; c.drawImageRect(img, skia.Rect.MakeXYWH(x - w / 2, y - h, w, h), MIP, skia.Paint(Alphaf=a, **({"ColorFilter": skia.ColorFilters.Blend(rgb(tint[0], 255 * tint[1]), skia.BlendMode.kSrcATop)} if tint else {})))
def water(c, y, t, col=(30, 74, 98), top=(120, 190, 200), amp=14, a=1.0, depth=700, seed=0, foam=True, x0=-80, x1=W + 80):
    """A heavy, moving water edge at screen height y."""
    f = lambda x: y + amp * math.sin(x * .0075 + t * 2.1 + seed) + amp * .5 * math.sin(x * .021 - t * 3.4 + seed * 2) + amp * .25 * math.sin(x * .05 + t * 5)
    xs = list(range(x0, x1 + 1, 16)); p = poly([(x, f(x)) for x in xs] + [(x1, y + depth), (x0, y + depth)])
    c.drawPath(p, shade(lin((0, y - amp), (0, y + depth * .6), [rgb(top, 255 * a), rgb(col, 255 * a), rgb(dark(col, .55), 255 * a)], [0, .16, 1])))
    if foam:
        c.drawPath(curve([(x, f(x) + 2) for x in xs]), pen(7, (236, 248, 246), 225 * a)); c.drawPath(curve([(x, f(x) + 24 + 7 * math.sin(x * .03 + t * 3)) for x in xs]), pen(4, (226, 244, 244), 90 * a))
    return f

# ---------------------------------------------------------------- the fixed corner mark
def brand(c, a=.9):
    p, w = glyphs("WHAT IF", 40, "Black", .01); c.save(); c.translate(62 + w / 2, 128); c.drawPath(p, skia.Paint(AntiAlias=True, Color=rgb((0, 4, 18), 150 * a), MaskFilter=blur(6))); c.drawPath(p, fill(CREAM, 255 * a)); c.restore(); q, w2 = glyphs("?", 58, "Black"); c.save(); c.translate(62 + w + 26, 132); c.rotate(10); c.drawPath(q, skia.Paint(AntiAlias=True, Color=rgb((0, 4, 18), 150 * a), MaskFilter=blur(6))); c.drawPath(q, fill(CORAL, 255 * a)); c.restore()
