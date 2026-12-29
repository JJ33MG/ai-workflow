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

# ================================================================ street level in real perspective (29 Dec 2026, episodes 56 and 54)
# Units: a grown-up is 400 high = 1.70 m, so 1 m = 235 units. The eye is a kit2.Cam; everything stands at (x, y, z).
M = 235.0
PASTEL = ((236, 124, 98), (246, 190, 88), (92, 178, 172), (244, 226, 196), (108, 148, 206), (226, 146, 160), (168, 196, 122))
def facade(seed, col, floors=5, bays=4, night=0.0, dim=0.0, q=.30):
    """One house front, floors of 3 m, bays of 2.6 m: shutters, balconies, a shop with an awning. night 0..1 lights the windows."""
    r = random.Random(seed); fh, bw = 3 * M, 2.6 * M; w, h = bays * bw, floors * fh + 90; trim = lite(col, .55); sh = dark(col, .4)
    glass = (lambda: (255, 214, 138) if r.random() < .55 * night else mix((58, 88, 116), (20, 24, 44), max(night, dim)))
    def d(c):
        c.save(); c.translate(-w / 2, -h); c.drawRect(skia.Rect.MakeWH(w, h), shade(lin((0, 0), (0, h), [rgb(lite(col, .16)), rgb(col), rgb(dark(col, .16))], [0, .5, 1])))
        c.drawRect(skia.Rect.MakeXYWH(0, 0, w, 66), fill(trim)); c.drawRect(skia.Rect.MakeXYWH(0, 66, w, 26), fill(sh, 150)); st = r.random(); shut = mix(r.choice(PASTEL), (40, 70, 90), .35)
        for f in range(1, floors):
            y = h - (f + 1) * fh
            for b in range(bays):
                x = b * bw + bw / 2; ww, wh = 210, 400; y0 = y + 170; balc = (b + f) % 2 == 0 and st < .7
                if balc: wh = 500
                c.drawRect(skia.Rect.MakeXYWH(x - ww / 2 - 26, y0 - 26, ww + 52, wh + 44), fill(trim)); g = glass(); c.drawRect(skia.Rect.MakeXYWH(x - ww / 2, y0, ww, wh), shade(lin((x, y0), (x + ww * .4, y0 + wh), [rgb(lite(g, .5)), rgb(g), rgb(dark(g, .35))], [0, .4, 1])))
                c.drawRect(skia.Rect.MakeXYWH(x - 7, y0, 14, wh), fill(trim)); c.drawRect(skia.Rect.MakeXYWH(x - ww / 2, y0 + wh * .34, ww, 12), fill(trim)); c.drawRect(skia.Rect.MakeXYWH(x - ww / 2, y0, ww, 30), fill((10, 14, 40), 90))
                if st < .5:
                    for s_ in (-1, 1): c.drawRect(skia.Rect.MakeXYWH(x + s_ * (ww / 2 + 66) - 46, y0 - 8, 92, wh + 14), fill(shut)); [c.drawRect(skia.Rect.MakeXYWH(x + s_ * (ww / 2 + 66) - 34, y0 + 14 + k * 40, 68, 12), fill(dark(shut, .35), 150)) for k in range(int(wh / 40))]
                if balc:
                    c.drawRect(skia.Rect.MakeXYWH(x - 216, y0 + wh, 432, 34), fill(dark(trim, .2))); c.drawRect(skia.Rect.MakeXYWH(x - 216, y0 + wh + 34, 432, 34), fill((10, 14, 40), 80)); c.drawRect(skia.Rect.MakeXYWH(x - 210, y0 + wh - 176, 420, 14), fill((38, 42, 70)))
                    for k in range(11): c.drawRect(skia.Rect.MakeXYWH(x - 208 + k * 41, y0 + wh - 176, 8, 178), fill((38, 42, 70)))
                    if r.random() < .6: solid(c, rrect(x - 176, y0 + wh - 206, x + 176, y0 + wh - 168, 8), (172, 104, 84)); [ball(c, x - 160 + k * 20, y0 + wh - 214 - r.uniform(0, 34), r.uniform(15, 25), r.choice(((74, 150, 90), (96, 172, 98), (64, 132, 84), (238, 96, 110), (255, 190, 110)))) for k in range(17)]
            c.drawRect(skia.Rect.MakeXYWH(0, y + fh - 14, w, 22), fill(trim, 200))
        y = h - fh; aw = r.choice(PASTEL); g = lite((60, 84, 110), .1) if not night else (255, 214, 138)
        c.drawRect(skia.Rect.MakeXYWH(50, y + 210, w - 100, fh - 210), shade(lin((0, y + 210), (w * .4, h), [rgb(lite(g, .35)), rgb(g), rgb(dark(g, .5))], [0, .4, 1])))
        for k in range(bays + 1): c.drawRect(skia.Rect.MakeXYWH(50 + k * (w - 100) / bays - 12, y + 210, 24, fh - 210), fill(sh))
        c.drawRect(skia.Rect.MakeXYWH(50, h - 110, w - 100, 110), fill(dark(shut, .3))); n = int((w - 80) / 90)
        for k in range(n): x = 40 + k * (w - 80) / n; c.drawPath(rrect(x, y + 120, x + (w - 80) / n + 1, y + 300 + 14 * (k % 2), 22), fill(aw if k % 2 else (250, 242, 226)))
        c.drawRect(skia.Rect.MakeXYWH(40, y + 300, w - 80, 60), fill((10, 14, 40), 90)); c.restore()
    return picture(w, h, d, q), w, h
def quad(c, img, pts, a=1.0, dim=0.0, tint=(12, 18, 54), fog=0.0, fogc=(255, 214, 180)):
    """An image on any flat wall: pts = the screen corners top-left, top-right, bottom-right, bottom-left."""
    w, h = img.width(), img.height(); m = skia.Matrix()
    if not m.setPolyToPoly([skia.Point(0, 0), skia.Point(w, 0), skia.Point(w, h), skia.Point(0, h)], [skia.Point(*p) for p in pts]): return
    c.save(); c.concat(m); fl = []
    if dim: fl.append(skia.ColorFilters.Blend(rgb(tint, 255 * dim), skia.BlendMode.kSrcATop))
    if fog: fl.append(skia.ColorFilters.Blend(rgb(fogc, 255 * fog), skia.BlendMode.kSrcATop))
    f = None
    for x in [q for q in fl if q is not None]: f = x if f is None else x.makeComposed(f)
    c.drawImageRect(img, skia.Rect.MakeWH(w, h), MIP, skia.Paint(AntiAlias=True, Alphaf=a, **({"ColorFilter": f} if f else {}))); c.restore()
def palm(c, t=0.0, h=1500, col=(84, 168, 98), sway=1.0):
    """A palm tree on (0, 0)."""
    top = (60 + 14 * math.sin(t * 1.3) * sway, -h); tr = curve([(0, 0), (22, -h * .4), top]); c.drawPath(tr, pen(46, dark((172, 128, 92), .35))); c.drawPath(curve([(-8, 0), (12, -h * .4), (top[0] - 9, top[1])]), pen(20, (196, 150, 108)))
    for i in range(9):
        an = math.pi * (i / 8) * 1.24 - .38; ex, ey = top[0] - math.cos(an) * 400, top[1] - math.sin(an) * 250 + 90 + 26 * math.sin(t * 1.7 + i) * sway; mx, my = (top[0] + ex) / 2, min(top[1], ey) - 110 * abs(math.sin(an)) - 40
        g = mix(dark(col, .35), lite(col, .2), (i * 5 % 9) / 8); c.drawPath(poly([top, (mx, my - 34), (ex, ey), (mx + 6, my + 44)]), fill(g)); c.drawPath(curve([top, (mx, my), (ex, ey)]), pen(8, lite(g, .3)))
def car_front(c, col=(72, 160, 206), t=0.0, up=0.0):
    """A small car from the front, 1.8 m wide, wheels on y = 0. up: how far the body has risen on its springs."""
    for s_ in (-1, 1): solid(c, rrect(s_ * 168 - 40, -112, s_ * 168 + 40, 0, 16), (40, 40, 58))
    c.save(); c.translate(0, -up); solid(c, curve([(-150, -210), (-126, -330), (-60, -352), (60, -352), (126, -330), (150, -210)], True), dark(col, .1)); c.drawPath(poly([(-128, -214), (-108, -318), (108, -318), (128, -214)]), shade(lin((-100, -318), (60, -214), [rgb((222, 248, 255)), rgb((104, 160, 196)), rgb((52, 88, 126))], [0, .45, 1])))
    solid(c, rrect(-206, -226, 206, -62, 46), col, hi=.45); c.drawPath(rrect(-96, -150, 96, -104, 14), fill(dark(col, .65)))
    for s_ in (-1, 1): ball(c, s_ * 150, -146, 34, (255, 246, 214), hi=.7, lo=.12); solid(c, rrect(s_ * 218 - 24, -258, s_ * 218 + 24, -220, 12), dark(col, .1))
    solid(c, rrect(-212, -92, 212, -56, 16), (214, 220, 232)); c.drawPath(rrect(-52, -96, 52, -62, 6), fill((250, 250, 246))); c.restore()
PEOPLE = [dict(skin=(150, 98, 68), hair=(34, 26, 34), top=(250, 206, 92), legs=(52, 74, 132), style="bun"), dict(skin=(238, 190, 156), hair=(196, 110, 52), top=(92, 188, 176), legs=(74, 56, 92), style="short"),
          dict(skin=(198, 140, 100), hair=(44, 34, 40), top=(238, 112, 126), legs=(46, 54, 86), style="long"), dict(skin=(112, 72, 54), hair=(28, 22, 28), top=(240, 240, 232), legs=(202, 92, 66), style="short"), dict(skin=(244, 204, 176), hair=(214, 214, 222), top=(120, 134, 206), legs=(96, 84, 78), style="bun")]
def person(c, p, t=0.0, who=0, seed=0, amb=(1, 1, 1)):
    """A passer-by, 400 high, feet on (0, 0). Same pose names as the Explorer (kit2.REST), simpler body."""
    w = PEOPLE[who % len(PEOPLE)]; q = lambda col: tuple(v * a for v, a in zip(col, amb)); skin, hair, top, legs = (q(w[k]) for k in ("skin", "hair", "top", "legs")); out = {}
    hip = -172 + p["bob"]; le = math.radians(p["lean"]); up = lambda x, y: (x * math.cos(le) - y * math.sin(le), hip + x * math.sin(le) + y * math.cos(le)); tn = p["turn"]
    def arm(s_, hx, hy, e): sh = up(s_ * 44, -96); el, hd = ik(sh, up(hx, hy), 58, 56, e); tube(c, sh, el, 18, 15, top); tube(c, el, hd, 14, 11, skin); ball(c, hd[0], hd[1], 14, skin); return hd
    for s_, fx, fy, kk in ((-1, p["fLx"] * .62, p["fLy"], p["kL"]), (1, p["fRx"] * .62, p["fRy"], p["kR"])):
        h = up(s_ * 22, 0); kn, an = ik(h, (fx, fy - 20), 80, 76, kk * .6); tube(c, h, kn, 24, 20, legs); tube(c, kn, an, 20, 15, legs); solid(c, curve([(an[0] - 20, an[1] + 20), (an[0] - 18, an[1] - 6), (an[0] + 10, an[1] - 6), (an[0] + 34 * (1 if tn >= 0 else -1), an[1] + 12), (an[0] + 30 * (1 if tn >= 0 else -1), an[1] + 20)], True), q((250, 244, 232)))
    a1 = arm(-1, p["Lx"] * .92, p["Ly"] - 0, p["eL"]) if tn > .3 else None
    c.save(); c.translate(0, hip); c.rotate(p["lean"]); solid(c, curve([(-46, -112), (-52, -50), (-40, 14), (40, 14), (52, -50), (46, -112), (0, -124)], True), top); c.restore()
    if a1 is None: a1 = arm(-1, p["Lx"] * .92, p["Ly"], p["eL"])
    a2 = arm(1, p["Rx"] * .92, p["Ry"], p["eR"]); nx, ny = up(tn * 4, -112); tube(c, (nx, ny + 4), (nx, ny - 22), 15, 14, dark(skin, .18)); c.save(); c.translate(nx, ny - 66); c.rotate(p["lean"] * .5 + p["head"])
    if w["style"] == "long": solid(c, curve([(-50, -24), (-55, 30), (-70, 78), (-20, 66), (20, 66), (70, 78), (55, 30), (50, -24), (0, -58)], True), hair)
    if w["style"] == "bun": ball(c, -10, -62, 24, hair)
    ball(c, 0, 0, 50, skin, hi=.3, lo=.24); cap = skia.Path(); cap.moveTo(-53, 4); cap.cubicTo(-58, -66, 58, -70, 53, 4); cap.cubicTo(40, -26, 16 + tn * 16, -34, tn * 14, -24); cap.cubicTo(-18, -34, -42, -26, -53, 4); cap.close(); solid(c, cap, hair, hi=.2)
    ex, ey = tn * 14 + p["lx"] * 6, 4 + p["ly"] * 6; bl = (t + seed * 1.7) % 3.1; lid = max(p["lid"], math.sin(bl / .13 * math.pi) if bl < .13 else 0)
    for s_ in (-1, 1): c.drawPath(oval(ex + s_ * 19, ey, 8, max(1.4, 11.5 * (1 - lid) * p["eye"])), fill((32, 24, 40))); c.drawCircle(ex + s_ * 19 - 2.4, ey - 4, 2.8, fill((255, 255, 255))); c.drawPath(curve([(ex + s_ * 29, ey - 18 - p["brow"] * 6 + p["bad"] * 5), (ex + s_ * 19, ey - 23 - p["brow"] * 6), (ex + s_ * 9, ey - 20 - p["brow"] * 6 - p["bad"] * 6)]), pen(5, hair))
    o = p["open"]; m = p["mouth"]
    if o > .08: solid(c, oval(ex, ey + 25, 7 + 6 * o, 3 + 11 * o), (120, 38, 48), hi=0, lo=.3)
    else: k = skia.Path(); k.moveTo(ex - 12, ey + 22 - m * 3); k.quadTo(ex, ey + 22 + m * 8, ex + 12, ey + 22 - m * 3); c.drawPath(k, pen(4.4, (120, 52, 54)))
    c.restore(); out["L"], out["R"] = a1, a2; return out
def dog(c, t=0.0, col=(214, 150, 92), air=0.0, sit=False):
    """A dog looking right, 1.6 of a grown-up's knee: about 190 long, paws on (0, 0). air 0..1: paddling with all four."""
    d = dark(col, .25); w = lambda i: air * 26 * math.sin(t * 13 + i * 1.8)
    for i, x in enumerate((-58, 44)): tube(c, (x, -78), (x + 8 + w(i), -14 - 16 * air), 12, 9, d)
    tail = 18 * math.sin(t * 11); c.drawPath(curve([(-78, -104), (-112, -132 + tail * .4), (-124, -164 + tail)]), pen(15, col)); solid(c, rrect(-88, -128, 66, -62, 34), col); solid(c, oval(26, -84, 34, 22), lite(col, .5), hi=.2)
    for i, x in enumerate((-70, 34)): tube(c, (x, -78), (x + 4 + w(i + 2), -12 - 16 * air), 14, 10, col)
    c.save(); c.translate(84, -150); c.rotate(-14 * air); solid(c, oval(0, 0, 42, 38), col); solid(c, oval(34, 12, 27, 18), lite(col, .5), hi=.2); ball(c, 58, 6, 9, (40, 32, 44)); c.drawCircle(12, -8, 6.5, fill((32, 24, 40))); c.drawCircle(10, -10, 2.2, fill((255, 255, 255)))
    fl = 34 * air * (1 + .2 * math.sin(t * 9)); c.drawPath(curve([(-16, -26), (-44, -8 - fl), (-40, 26 - fl * 1.5), (-20, 16 - fl * .4)], True), fill(d)); c.drawPath(curve([(28, 30), (34, 54), (46, 30)], True), fill((240, 116, 124))) if air else None; c.restore()
def cloud_img(seed=1, w=1100, h=460, col=(255, 255, 255), low=(176, 196, 226)):
    """A heap cloud, made once: a flat foot, round heads, lit from above."""
    r = random.Random(seed); b = [(w * (.5 + (k - 13) / 26 * .74), h * .66 - math.sin((k + .5) / 27 * math.pi) * h * r.uniform(.10, .36), h * r.uniform(.13, .25)) for k in range(27)]
    def d(c):
        c.save(); c.translate(-w / 2, -h); lay = skia.Paint(ImageFilter=skia.ImageFilters.Blur(5, 5)); c.saveLayer(None, lay)
        for x, y, k in b: c.drawCircle(x, y, k, shade(rad((x - k * .25, y - k * .45), k * 1.7, [rgb(col), rgb(mix(col, low, .45)), rgb(low)], [0, .55, 1])))
        c.drawPath(rrect(w * .12, h * .62, w * .88, h * .84, h * .1), shade(lin((0, h * .6), (0, h * .84), [rgb(mix(col, low, .5), 0), rgb(low)]))); c.restore()
        for x, y, k in sorted(b, key=lambda q: q[1])[:18]: c.drawCircle(x - k * .1, y - k * .15, k * .8, shade(rad((x - k * .3, y - k * .4), k * .8, [rgb(col, 200), rgb(col, 0)])))
        c.restore()
    return picture(w, h, d, 1.0)
def cloud(c, img, x, y, w, a=1.0): h = w * img.height() / img.width(); c.drawImageRect(img, skia.Rect.MakeXYWH(x - w / 2, y - h / 2, w, h), MIP, skia.Paint(Alphaf=clamp(a)))
def sky(c, top=(34, 116, 190), mid=(120, 200, 226), low=(255, 226, 184), hor=1050, gone=0.0, y0=-60):
    """Daylight. gone 0..1 takes the air away: the blue drains to black, the sun stays."""
    k = ease(gone); b = (4, 5, 14); c.drawPaint(shade(lin((0, y0), (0, hor), [rgb(mix(top, b, k)), rgb(mix(mid, b, k)), rgb(mix(low, b, k))], [0, .55, 1])))
def sun(c, x, y, r=64, gone=0.0, a=1.0):
    """The sun: a soft disc in air, a hard white one with a burning rim without it."""
    if gone < 1: glow(c, x, y, r * 7, (255, 236, 190), .85 * a * (1 - gone))
    if gone > 0: glow(c, x, y, r * 4.2, (255, 250, 240), .9 * a * gone)
    c.drawCircle(x, y, r, skia.Paint(AntiAlias=True, Color=rgb((255, 252, 238), 255 * a), MaskFilter=blur(lerp(9, 1.2, gone))))
class Street:
    """A street seen from the middle of the road: houses of 3-6 floors on both sides, palms, cars. draw() far to near;
    `things` = [(z, function(c))] are drawn in between at their own depth. gone 0..1: the air leaves (black sky, hard light)."""
    def __init__(s, seed=2, depth=46, half=6.4, night=0.0, dim=0.0, palms=True, cars=True):
        r = random.Random(seed); s.X = half * M; s.night = night; s.b = []; s.pal = []; s.cars = []; tex = {}
        for side in (-1, 1):
            z = -6 * M; last = None
            while z < depth * M:
                k = r.choice([i for i in range(len(PASTEL)) if i != last]); last = k; fl, by = r.randint(4, 6), r.randint(3, 4); key = (k, fl, by)
                if key not in tex: tex[key] = facade(seed * 31 + k * 7 + fl, PASTEL[k], fl, by, night, dim)
                img, w, h = tex[key]; s.b.append((side, z, z + w, h, img, PASTEL[k])); z += w
            if palms: s.pal += [(side, 5 * M + i * 9 * M + (4 * M if side > 0 else 0)) for i in range(4)]
            if cars: s.cars += [(side * s.X * .60, 9 * M + i * 7.5 * M + r.uniform(0, M) + (3 * M if side < 0 else 0), r.choice(((72, 160, 206), (236, 106, 84), (246, 196, 84), (232, 236, 240), (96, 176, 132)))) for i in range(4)]
        s.b.sort(key=lambda q: -q[1])
    def ground(s, c, cam, gone=0.0, fogc=(255, 220, 186)):
        a = cam.at(0, 0, 60 * M); y = a[1]; k = ease(gone); rd = mix((126, 122, 142), (92, 92, 104), k); c.drawRect(skia.Rect.MakeLTRB(-400, y, W + 400, H + 600), shade(lin((0, y), (0, H), [rgb(mix(mix(rd, fogc, .55), rd, k)), rgb(rd), rgb(dark(rd, .3))], [0, .22, 1])))
        near, far = cam.z + 70, cam.z + 60 * M
        def band(x0, x1, col, h=0): c.drawPath(poly([cam.at(x0, h, far)[:2], cam.at(x1, h, far)[:2], cam.at(x1, h, near)[:2], cam.at(x0, h, near)[:2]]), fill(col))
        for q in (-1, 1): band(q * s.X * 1.02, q * s.X * .76, mix((236, 214, 190), (168, 166, 172), k)); band(q * s.X * .76, q * s.X * .745, mix((176, 150, 146), (112, 110, 120), k))
        z = -(cam.z % (3 * M)) + cam.z
        for i in range(-1, 20):
            z0 = z + i * 3 * M
            if z0 > near: c.drawPath(poly([cam.at(-16, 0, z0)[:2], cam.at(16, 0, z0)[:2], cam.at(16, 0, z0 + 1.4 * M)[:2], cam.at(-16, 0, z0 + 1.4 * M)[:2]]), fill((255, 246, 226), 210))
        w = s.X; c.drawPath(poly([cam.at(w, 0, far)[:2], cam.at(w * .12, 0, far)[:2], cam.at(w * .12, 0, near)[:2], cam.at(w, 0, near)[:2]]), fill(mix((34, 30, 78), (2, 3, 12), k), 96 + 110 * k))   # the shade of the right-hand houses
    def draw(s, c, cam, t, things=(), gone=0.0, fogc=(255, 220, 186), lift=0.0, sway=1.0):
        """lift: how high everything that is not fixed to the ground hangs (units)."""
        s.ground(c, cam, gone, fogc); k = ease(gone); jobs = [(z, f) for z, f in things]
        for side, z0, z1, h, img, col in s.b:
            if z1 < cam.z + 90: continue
            def f(c, side=side, z0=z0, z1=z1, h=h, img=img, col=col):
                x = side * s.X; dep = clamp((z0 - cam.z) / (46 * M)); fog = .62 * dep * (1 - k); n = max(z0, cam.z + 60); dm = (.40 + .34 * k) if side > 0 else .0
                if z0 > cam.z + 90:                                             # the end wall that looks at us
                    a, b = cam.at(x, h, z0), cam.at(x + side * 900, 0, z0); wc = mix(dark(col, .30 + .3 * k), fogc, fog); c.drawRect(skia.Rect.MakeLTRB(min(a[0], b[0]), a[1], max(a[0], b[0]), b[1]), fill(wc))
                P_ = lambda y, z: cam.at(x, y, z)[:2]; u = (n - z0) / (z1 - z0); pts = [P_(h, n), P_(h, z1), P_(0, z1), P_(0, n)]; im = img
                if side > 0: pts = [pts[1], pts[0], pts[3], pts[2]]
                if u > .001:                                                    # only the part in front of the eye
                    w_ = img.width(); r_ = skia.IRect.MakeLTRB(int(u * w_), 0, w_, img.height()) if side < 0 else skia.IRect.MakeLTRB(0, 0, int((1 - u) * w_), img.height()); im = img.makeSubset(r_)
                    if im is None: return
                quad(c, im, pts, dim=dm, tint=mix((40, 36, 96), (2, 3, 12), k), fog=fog, fogc=fogc)
            jobs.append((z0 + 40, f))
        for side, z in s.pal:
            if z > cam.z + 200: jobs.append((z, lambda c, side=side, z=z: s._at(c, cam, side * s.X * .82, 0, z, lambda c: palm(c, t + z, sway=sway), k)))
        for x, z, col in s.cars:
            if z > cam.z + 200:
                jobs.append((z, lambda c, x=x, z=z, col=col: (s.shadow(c, cam, x, lift, z, 250), s._at(c, cam, x, lift, z, lambda c: car_front(c, col, t), k))))
        for z, f in sorted(jobs, key=lambda q: -q[0]): f(c)
    @staticmethod
    def _at(c, cam, x, y, z, f, gone=0.0, rot=0.0, scale=1.0):
        px, py, k = cam.at(x, y, z); c.save(); c.translate(px, py); c.rotate(rot); c.scale(k * scale, k * scale); f(c); c.restore()
    @staticmethod
    def shadow(c, cam, x, y, z, w=130, a=.42):
        px, py, k = cam.at(x, 0, z); g = 1 / (1 + max(0, y) / 300); c.drawPath(oval(px, py, w * k * (1.3 - .3 * g), w * .2 * k), skia.Paint(AntiAlias=True, Color=rgb((20, 14, 50), 255 * a * g), MaskFilter=blur(max(1, 10 * k))))

# ================================================================ the coast (29 Dec 2026, episode 54): sand, sea, a sky that can go
def puff_img(seed=1, s=420, col=(255, 255, 255), low=(192, 206, 232)):
    """One soft ball of steam or smoke, made once: draw it big, small, faint."""
    r = random.Random(seed)
    def d(c):
        c.save(); c.translate(0, -s / 2)
        for i in range(26):
            a, q = r.uniform(0, 6.283), r.uniform(0, .52) * s * .5; x, y = math.cos(a) * q, math.sin(a) * q * .85; k = s * r.uniform(.13, .22); c.drawCircle(x, y, k, shade(rad((x - k * .3, y - k * .4), k * 1.25, [rgb(col, 235), rgb(mix(col, low, .5), 170), rgb(low, 0)], [0, .5, 1])))
        c.restore()
    return picture(s, s, d, 1.0)
class Sea:
    """The sea from the horizon to the shore line at z = shore. boil 0..1: domes swell and burst, steam shoots up."""
    def __init__(s, shore=1300, n=74, seed=5, wide=9000): r = random.Random(seed); s.shore = shore; s.p = sorted([((r.random() - .5), shore + 160 + 9000 * r.random() ** 2.1, r.random(), r.uniform(.7, 1.4), r.uniform(.75, 1.3), i) for i in range(n)], key=lambda q: -q[1]); s.img = [puff_img(i) for i in range(4)]; s.w = wide
    def draw(s, c, cam, t, boil=0.0, gone=0.0, col=(34, 128, 168), top=(150, 214, 222), steam=1.0):
        k = ease(gone); y0 = cam.at(0, 0, 90000)[1]; f = lambda x: cam.at(0, 0, s.shore)[1] + 16 * math.sin(x * .006 + t * 1.3) + 9 * math.sin(x * .017 - t * 1.9); xs = list(range(-160, W + 161, 24)); edge = [(x, f(x)) for x in xs]
        c.drawPath(poly([(-160, y0), (W + 160, y0)] + edge[::-1]), shade(lin((0, y0), (0, cam.at(0, 0, s.shore)[1]), [rgb(mix(mix(col, top, .5), (10, 34, 66), k)), rgb(mix(col, (18, 74, 112), k)), rgb(mix(top, (70, 150, 170), k))], [0, .5, 1])))
        for i in range(34):
            z = s.shore + 120 + ((i * 397) % 7600); x = ((i * 877 + t * 60) % 7000) - 3500; px, py, q = cam.at(x, 0, z); c.drawPath(curve([(px - 120 * q, py), (px, py - 8 * q), (px + 120 * q, py)]), pen(max(1.2, 9 * q), (232, 250, 252), 130))
        if boil > .01:
            for u, z, ph, sp, sz, i in s.p:
                x = u * s.w * (z / 2600 + .35) * .6; px, py, q = cam.at(x, 0, z); v = (t * sp * .95 + ph) % 1.0; r = 150 * sz * q * boil
                if px < -300 or px > W + 300: continue
                g = ease(v / .45)
                if v < .5: c.drawPath(oval(px, py, r * g * 1.2, r * g * .34), fill((236, 250, 252), 150)); ball(c, px, py - r * .22 * g, r * .62 * g, (146, 212, 226), hi=.7, lo=.35); c.drawCircle(px - r * .2 * g, py - r * .42 * g, r * .13 * g, fill((255, 255, 255), 220))
                else:
                    e = (v - .5) / .5
                    for b in range(6): a = -1.571 + (b - 2.5) * .34; d = r * (1.1 + sz) * outq(e * 1.1); c.drawCircle(px + math.cos(a) * d, py + math.sin(a) * d * 1.3 + r * 1.2 * e * e, max(1, r * .11 * (1 - e)), fill((230, 248, 252), 230))
                if steam and i % 2 == 0:
                    w = (t * sp * .55 + ph * 1.7) % 1.0; m = s.img[i % 4]; d = r * (1.0 + 3.0 * w); al = steam * boil * .75 * math.sin(math.pi * min(1, w * 1.05)); c.drawImageRect(m, skia.Rect.MakeXYWH(px - d + 60 * q * math.sin(i), py - d * 1.1 - 1500 * q * w * boil, 2 * d, 2 * d), MIP, skia.Paint(Alphaf=clamp(al)))
        for o, w, a in ((0, 11, 235), (22, 5, 130)): c.drawPath(curve([(x, y + o) for x, y in edge]), pen(w, (248, 252, 252), a))
        return f
def sand(c, cam, shore=1300, gone=0.0, col=(246, 214, 160)):
    y = cam.at(0, 0, shore)[1] - 30; k = ease(gone); c.drawRect(skia.Rect.MakeLTRB(-400, y, W + 400, H + 400), shade(lin((0, y), (0, H), [rgb(dark(col, .22)), rgb(col), rgb(dark(col, .3))], [0, .16, 1]))); r = random.Random(4)
    for i in range(90): z = r.uniform(cam.z + 260, shore - 60); x = r.uniform(-1500, 1500); px, py, q = cam.at(x, 0, z); c.drawPath(oval(px, py, 16 * q, 4 * q), fill(dark(col, .35), 90 + 60 * k))
def hard_shadow(c, cam, x, z, w=120, L=420, a=.5, lift=0.0):
    """Without air the shadows are sharp: a long, dark shape on the ground, away from a sun on the right."""
    px, py, k = cam.at(x, 0, z); e = 90 * lift * k; c.drawPath(curve([(px - 20 * k - e, py + 12 * k), (px + w * .7 * k - e, py - 5 * k), (px - L * .5 * k - e, py + 52 * k), (px - L * k - e, py + 92 * k), (px - L * 1.05 * k - e, py + 70 * k), (px - L * .5 * k - e, py + 18 * k)], True), fill((16, 10, 36), 255 * a))
def parasol(c, a=(238, 96, 90), b=(250, 242, 226)):
    c.drawPath(poly([(-7, 0), (7, 0), (5, -520), (-5, -520)]), fill((214, 190, 160))); top = (0, -640); n = 7; xs = [-300 + 600 * i / n for i in range(n + 1)]; ye = lambda x: -470 - 60 * (1 - (x / 300) ** 2)
    for i in range(n): p = skia.Path(); p.moveTo(*top); p.quadTo(xs[i] * .8, -620, xs[i], ye(xs[i])); p.quadTo((xs[i] + xs[i + 1]) / 2, ye((xs[i] + xs[i + 1]) / 2) + 26, xs[i + 1], ye(xs[i + 1])); p.quadTo(xs[i + 1] * .8, -620, *top); p.close(); c.drawPath(p, fill(mix(a if i % 2 == 0 else b, (40, 20, 70), .06 * (n - 1 - i))))
def balloon(c, a=(246, 190, 88), b=(238, 96, 90), sag=0.0):
    """A hot-air balloon, basket on (0, 0), 1500 high. sag 0..1: it loses its shape."""
    w = 480 * (1 - .45 * sag); top = -1500 + 260 * sag; n = 8
    for i in range(n):
        u0, u1 = -1 + 2 * i / n, -1 + 2 * (i + 1) / n; p = skia.Path(); p.moveTo(0, top); s0, s1 = math.sin(u0 * 1.571), math.sin(u1 * 1.571); j = 40 * sag * (-1) ** i
        p.cubicTo(w * 1.25 * s0, top, w * 1.25 * s0 + j, top + 700, 70 * s0, -330); p.lineTo(70 * s1, -330); p.cubicTo(w * 1.25 * s1 - j, top + 700, w * 1.25 * s1, top, 0, top); p.close(); c.drawPath(p, shade(lin((-w, top), (w, -330), [rgb(lite(a if i % 2 else b, .25)), rgb(a if i % 2 else b), rgb(dark(a if i % 2 else b, .45))], [0, .5, 1])))
    for x in (-50, 50): c.drawPath(curve([(x * 1.3, -330), (x, -110)]), pen(5, (60, 50, 60)))
    solid(c, rrect(-66, -116, 66, 0, 14), (176, 116, 74)); c.drawRect(skia.Rect.MakeLTRB(-70, -122, 70, -104), fill((110, 68, 50)))
def crab(c, t=0.0, col=(236, 96, 78)):
    """A worried crab, about 260 wide, feet on (0, 0)."""
    for s_ in (-1, 1):
        for i in range(3): a = 9 * math.sin(t * 14 + i * 2 + s_); c.drawPath(curve([(s_ * 60, -44), (s_ * (98 + i * 12), -66 + i * 12 + a), (s_ * (112 + i * 9 - 12 * i), -2)]), pen(10, dark(col, .2)))
        g = 12 * math.sin(t * 11 + s_); tube(c, (s_ * 66, -62), (s_ * 104, -118 + g), 10, 12, col); c.save(); c.translate(s_ * 110, -142 + g); c.rotate(s_ * 16); q = 11 + 9 * math.sin(t * 17 + s_); solid(c, curve([(-26, 18), (-36, -12), (-q, -46), (-6, -8)], True), col); solid(c, curve([(26, 18), (36, -12), (q, -46), (6, -8)], True), col); solid(c, oval(0, 12, 28, 20), col); c.restore()
    solid(c, oval(0, -50, 82, 46), col, hi=.45)
    for s_ in (-1, 1): c.drawPath(curve([(s_ * 24, -84), (s_ * 26, -116)]), pen(8, col)); ball(c, s_ * 26, -124, 17, (255, 252, 246), hi=.2, lo=.15); c.drawCircle(s_ * 26, -128, 8, fill((32, 24, 40)))
    solid(c, oval(0, -40, 14, 9 + 5 * abs(math.sin(t * 6))), (110, 34, 44), hi=0)
def bucket(c, a=(108, 148, 206), b=(246, 190, 88)):
    """A child's bucket and spade on the sand, about 200 high."""
    c.drawPath(curve([(-66, -150), (0, -236), (66, -150)]), pen(9, (244, 240, 232))); solid(c, poly([(-72, -154), (72, -154), (52, 0), (-52, 0)]), a, hi=.45); solid(c, rrect(-80, -168, 80, -142, 10), lite(a, .3)); c.save(); c.translate(150, 0); c.rotate(14); solid(c, rrect(-8, -230, 8, -70, 6), b); solid(c, rrect(-30, -246, 30, -224, 9), b); solid(c, curve([(-36, -84), (36, -84), (34, -20), (0, 14), (-34, -20)], True), b, hi=.45); c.restore()

# ================================================================ inside the body (29 Dec 2026, episode 70)
def cell(c, x, y, r, tilt, rot, col=(214, 34, 40), blur_=0):
    """A red blood cell: a disc with a dent, tilt 0..1 = seen from the edge .. from above."""
    c.save(); c.translate(x, y); c.rotate(rot); kw = {"MaskFilter": blur(blur_)} if blur_ else {}
    c.drawPath(oval(0, r * .22, r, r * tilt), shade(lin((0, 0), (0, r * tilt * 1.4), [rgb(dark(col, .3)), rgb(dark(col, .72))]), **kw)); c.drawPath(oval(0, 0, r, r * tilt), shade(rad((-r * .35, -r * tilt * .7), r * 1.7, [rgb((255, 150, 130)), rgb(col), rgb(dark(col, .5))], [0, .45, 1]), **kw))
    c.drawPath(oval(0, r * .03, r * .56, r * tilt * .50), shade(rad((r * .1, r * tilt * .3), r * .75, [rgb(lite(col, .16)), rgb(dark(col, .30)), rgb(dark(col, .55))], [0, .55, 1]), MaskFilter=blur(max(1, r * .035)))); c.drawPath(oval(-r * .25, -r * tilt * .74, r * .42, r * tilt * .10), skia.Paint(AntiAlias=True, Color=rgb((255, 226, 214), 170), MaskFilter=blur(r * .04))); c.restore()
class Vessel:
    """Flying through a blood vessel: wall rings that come at you, red cells around you. speed = rings a second."""
    def __init__(s, seed=7, n=30, cells=46):
        r = random.Random(seed); s.n = n; s.w = [[1 + .05 * math.sin(math.radians(a * 5) + i * 1.3) + .025 * math.sin(math.radians(a * 11) - i * 2) + r.uniform(-.012, .012) for a in range(0, 360, 12)] for i in range(n)]
        s.q = [(r.uniform(0, 6.283), r.uniform(.24, .92), r.random(), r.uniform(-90, 90), r.randint(0, 4), r.uniform(-60, 60)) for _ in range(cells)]; s.im = [picture(440, 440, lambda c, k=k: cell(c, 0, -230, 200, .30 + .15 * k, 0), 1.0) for k in range(5)]
    def draw(s, c, t, speed=3.0, cx=560, cy=880, R=1500, bend=(120, -90), near=(120, 14, 40), far=(255, 184, 150), cells=1.0, size=1.0, pulse=0.0, hole=None):
        c.drawPaint(fill(dark(near, .3))); f = t * speed; items = []; at = lambda z: (1 / (.10 + z * 1.0), z)       # z 0 near .. 1 far
        ctr = lambda z: (cx + bend[0] * z * z + 26 * math.sin(t * 1.1) * z, cy + bend[1] * z * z + 20 * math.cos(t * .9) * z)
        for i in range(s.n):
            z = ((i - f) % s.n) / s.n; items.append((z, i))
        for z, i in sorted(items, reverse=False):                                 # near rings first: every farther ring covers the middle
            k = 1 / (.12 + 1.9 * z); rr = R * .15 * k * (1 + pulse * .05 * math.sin(z * 9 - t * 9)); x, y = ctr(z); col = mix(near, far, z ** .8); w = s.w[i]; pts = [(x + math.cos(math.radians(a)) * rr * q, y + math.sin(math.radians(a)) * rr * q * 1.1) for a, q in zip(range(0, 360, 12), w)]
            p = curve(pts, True); c.drawPath(p, shade(rad((x - rr * .35, y - rr * .45), rr * 1.7, [rgb(lite(col, .2)), rgb(col), rgb(dark(col, .42))], [0, .55, 1]))); c.drawPath(p, pen(2 + 10 * (1 - z), lite(col, .4), 60))
        x, y = ctr(1); glow(c, x, y, 420, lite(far, .5), .95)
        for a, d, ph, rot, k, w in sorted(s.q, key=lambda q: -((q[2] - f * .035) % 1)):
            z = (ph - f * .035) % 1; g = 1 / (.12 + 1.9 * z); rr = R * .15 * g * d; x, y = ctr(z); px, py = x + math.cos(a) * rr, y + math.sin(a) * rr * 1.1; q = 46 * g * size * .38; al = clamp((1 - z) * 5) * clamp(z * 26) * cells
            if al > .02 and -q < px < W + q and -q < py < H + q: c.save(); c.translate(px, py); c.rotate(rot + w * t); c.drawImageRect(s.im[k], skia.Rect.MakeXYWH(-q * 1.1, -q * 1.1, 2.2 * q, 2.2 * q), MIP, skia.Paint(Alphaf=al)); c.restore()
def white_img(seed=2):
    """A white blood cell, 600 wide: knobbly, pale, its lobed nucleus shining through."""
    r = random.Random(seed)
    def d(c):
        c.save(); c.translate(0, -300); ball(c, 0, 0, 236, (226, 216, 240), lo=.35)
        for x, y, q in ((-80, -50, 82), (40, -88, 74), (76, 46, 86), (-38, 78, 66)): c.drawCircle(x, y, q, shade(rad((x - 20, y - 26), q * 1.2, [rgb((176, 130, 214), 200), rgb((128, 84, 184), 170), rgb((128, 84, 184), 0)], [0, .7, 1])))
        b = [(r.uniform(0, 6.283), r.uniform(.62, 1.0)) for _ in range(150)]
        for a, q in sorted(b, key=lambda v: -v[1]): s_ = 40 - 14 * (1 - q); ball(c, math.cos(a) * 228 * q, math.sin(a) * 228 * q, s_, (238, 230, 246), lo=.22)
        c.restore()
    return picture(620, 620, d, 1.0)
def heart(c, t=0.0, beat=0.0, col=(214, 44, 62)):
    """A heart with its big vessels, about 760 high, middle on (0, 0). beat 0..1 squeezes it."""
    c.save(); k = 1 - .07 * beat; c.scale(k, 1 + .03 * beat); v = dark(col, .1)
    c.drawPath(curve([(40, -120), (20, -330), (-70, -420), (-190, -380)]), pen(120, dark(col, .4))); c.drawPath(curve([(40, -120), (20, -330), (-70, -420), (-190, -380)]), pen(96, lite(v, .12))); c.drawPath(curve([(-150, -90), (-170, -260), (-172, -420)]), pen(86, dark((88, 110, 190), .4))); c.drawPath(curve([(-150, -90), (-170, -260), (-172, -420)]), pen(66, (98, 126, 206))); c.drawPath(curve([(110, -120), (150, -260), (270, -290)]), pen(84, dark((88, 110, 190), .4))); c.drawPath(curve([(110, -120), (150, -260), (270, -290)]), pen(64, (98, 126, 206)))
    b = curve([(0, -190), (150, -230), (270, -120), (250, 60), (130, 250), (-10, 370), (-130, 260), (-240, 70), (-260, -90), (-150, -210)], True); solid(c, b, col, hi=.4, lo=.55); c.save(); c.clipPath(b, True)
    for p in ([(60, -200), (40, 0), (60, 180), (0, 350)], [(48, -20), (140, 60), (180, 160)], [(50, 60), (-60, 130), (-110, 220)], [(-200, -60), (-120, 10), (-60, 0)]): c.drawPath(curve(p), pen(17, dark(col, .4), 200)); c.drawPath(curve([(x - 5, y - 5) for x, y in p]), pen(7, (255, 150, 140), 200))
    c.drawPath(oval(-150, -90, 70, 40), skia.Paint(AntiAlias=True, Color=rgb((255, 226, 220), 130), MaskFilter=blur(18))); c.restore(); c.restore()

# ================================================================ Saturn, and a camp by a mountain lake (29 Dec 2026, episode 71)
class Saturn:
    """Saturn with its rings, true proportions (rings to 2.27 radii, Cassini gap). draw(c, x, y, r, tilt = how open the rings are 0..1, rot degrees)."""
    def __init__(s, n=1100, light=(-.55, -.35, .76), seed=6):
        x, y, z, a = disc(n); L = np.array(light) / np.linalg.norm(light); f = noise(n, 2.2, seed, ax=.25, ay=2.2); lat = np.arcsin(np.clip(y * .92 + z * .28, -1, 1)); v = lat + (f - .5) * .05
        b = .5 + .22 * np.sin(v * 9) + .14 * np.sin(v * 21 + 1) + .07 * np.sin(v * 47 + 2) + .04 * np.sin(v * 90) + (f - .5) * .15; col = ramp(np.clip(b, 0, 1), ((0, (176, 128, 84)), (.35, (222, 178, 120)), (.65, (246, 216, 160)), (1, (255, 240, 204))))
        d = np.clip((x * L[0] + y * L[1] + z * L[2]) * 1.2 + .06, 0, 1) ** .85; rim = np.clip(1 - z, 0, 1) ** 3 * np.clip(d + .2, 0, 1); s.ball = image(np.dstack([np.clip(col * (d[..., None] * .98 + .03) + rim[..., None] * np.array([.5, .4, .28]) * .5, 0, 1), a]))
        m = 1400; g = np.linspace(-2.32, 2.32, m); X, Y = np.meshgrid(g, g); q = np.hypot(X, Y); r = np.random.default_rng(3); prof = np.interp(np.linspace(1, 2.4, 900), np.linspace(1, 2.4, 160), r.random(160)); k = np.interp(q, np.linspace(1, 2.4, 900), prof)
        base = np.interp(q, [1.10, 1.24, 1.27, 1.52, 1.54, 1.94, 1.955, 2.02, 2.035, 2.20, 2.215, 2.262, 2.275], [0, .10, .30, .42, .92, .95, .06, .06, .72, .70, .30, .62, 0]); al = np.clip(base * (.74 + .42 * k), 0, 1); al[(q < 1.1) | (q > 2.28)] = 0
        cc = ramp(np.clip(.25 + .75 * k * (base > .5) + .1, 0, 1), ((0, (150, 118, 92)), (.5, (222, 190, 146)), (1, (255, 242, 214)))); sh = np.array(L[:2]) / np.hypot(*L[:2]); along = -(X * sh[0] + Y * sh[1]); across = np.abs(X * sh[1] - Y * sh[0]); dk = np.clip((1.0 - across) * 14, 0, 1) * (along > 0) * .9
        s.ring = image(np.dstack([cc * (1 - dk[..., None]), al])); s.n = m
    def draw(s, c, x, y, r, tilt=.30, rot=-14.0, a=1.0, halo=.4):
        if halo: glow(c, x, y, r * 2.5, (255, 214, 150), halo)
        c.save(); c.translate(x, y); c.rotate(rot); R = 2.32 * r; box = skia.Rect.MakeLTRB(-R, -R * tilt, R, R * tilt); p = skia.Paint(Alphaf=clamp(a))
        c.save(); c.clipRect(skia.Rect.MakeLTRB(-R, -R, R, 0)); c.drawImageRect(s.ring, box, MIP, p); c.restore()
        c.save(); c.scale(1, .92); c.drawImageRect(s.ball, skia.Rect.MakeXYWH(-r, -r, 2 * r, 2 * r), MIP, p); c.restore()
        c.save(); c.clipPath(oval(0, 0, r * .99, r * .91), True); c.drawPath(oval(0, -r * .30 * tilt - r * .02, 1.7 * r, 1.7 * r * tilt), pen(r * .40 * tilt + 2, (50, 26, 22), 120 * a, MaskFilter=blur(r * .02 + 1))); c.restore()
        c.save(); c.clipRect(skia.Rect.MakeLTRB(-R, 0, R, R)); c.drawImageRect(s.ring, box, MIP, p); c.restore(); c.restore()
def pine(c, h=300, col=(26, 58, 66), lit_=0.0):
    """A fir, foot on (0, 0)."""
    c.drawRect(skia.Rect.MakeLTRB(-h * .03, -h * .2, h * .03, 0), fill((56, 40, 44)))
    for i in range(5): y = -h * (.10 + .17 * i); w = h * (.26 - .042 * i); p = poly([(0, y - h * .30), (w, y), (w * .45, y - h * .03), (0, y + h * .015), (-w * .45, y - h * .03), (-w, y)]); c.drawPath(p, shade(lin((-w, y), (w, y), [rgb(lite(col, .16 + .4 * lit_)), rgb(col), rgb(dark(col, .35))], [0, .45, 1])))
def tent(c, glow_=1.0, col=(238, 128, 74)):
    """A tent about 420 wide, foot on (0, 0)."""
    c.drawPath(poly([(-60, -250), (210, -226), (330, 0), (170, 0)]), shade(lin((0, -240), (330, 0), [rgb(dark(col, .12)), rgb(dark(col, .5))]))); solid(c, poly([(-60, -250), (170, 0), (-250, 0)]), col, hi=.3, lo=.25); c.drawPath(poly([(-60, -205), (20, 0), (-120, 0)]), shade(lin((0, -200), (0, 0), [rgb(mix((70, 44, 60), (255, 190, 90), glow_)), rgb(mix((50, 30, 50), (255, 226, 140), glow_))]))); c.drawPath(poly([(-60, -205), (-120, 0), (-160, 0)]), fill(lite(col, .25)))
    for x, y, X in ((-250, 0, -330), (330, 0, 400)): c.drawPath(curve([(-60 if x < 0 else 210, -250 if x < 0 else -226), (X, 0)]), pen(4, (240, 230, 210), 150))
class Camp:
    """A lake between mountains. day 0 night .. 1 bright; put the sky and whatever hangs in it yourself, then draw()."""
    def __init__(s, seed=5):
        r = random.Random(seed); s.r = []
        for k, (base, amp, n) in enumerate(((0, 330, 9), (30, 210, 13))): pts = [(-200 + i * 1500 / (n * 2), -(amp * (r.uniform(.55, 1) if i % 2 else r.uniform(.18, .4)) + base * 0)) for i in range(n * 2 + 1)]; s.r.append(pts)
        s.t = [(-40 + i * 64 + r.uniform(-20, 20), r.uniform(120, 230)) for i in range(19)]
    def draw(s, c, t, hor=1180, day=0.0, light=(255, 214, 160), sky_=((14, 18, 54), (60, 58, 110)), mirror=None, bank=1500, rise=0.0):
        m1, m2 = mix((58, 62, 112), (150, 160, 190), day), mix((30, 38, 80), (92, 122, 140), day)
        for pts, col in zip(s.r, (m1, m2)):
            P = [(x, hor + y) for x, y in pts]; c.drawPath(poly([(-260, hor + 4)] + P + [(1360, hor + 4)]), shade(lin((0, hor - 330), (0, hor), [rgb(lite(col, .1)), rgb(mix(col, sky_[1], .5))])))
            for i in range(1, len(P) - 1, 2): x, y = P[i]; q, w = P[i + 1]; h_ = hor - y; c.drawPath(poly([(x, y), (x + (q - x) * .9, y + (w - y) * .9), (x + 8, y + h_ * .72)]), fill(dark(col, .35), 150)); o, v = P[i - 1]; c.drawPath(poly([(x, y), (x + (o - x) * .42, y + (v - y) * .42), (x + (o - x) * .18, y + (v - y) * .55), (x + (q - x) * .1, y + h_ * .16), (x + (q - x) * .34, y + (w - y) * .34)]), fill(mix((206, 212, 238), light, .3), 215))
        for x, h in s.t: c.save(); c.translate(x, hor + 8); pine(c, h * .62, mix((20, 40, 66), (54, 104, 92), day)); c.restore()
        c.drawRect(skia.Rect.MakeLTRB(-300, hor, W + 300, H + 300), shade(lin((0, hor), (0, bank + 60), [rgb(mix(sky_[1], m2, .4)), rgb(mix(sky_[0], (30, 90, 130), .3 + .3 * day))])))
        if mirror: c.save(); c.clipRect(skia.Rect.MakeLTRB(-300, hor, W + 300, H + 300)); mirror(c); c.restore()
        r = random.Random(8)
        for i in range(46): y = hor + 10 + (bank - hor) * r.random() ** 1.4; w = 26 + 150 * (y - hor) / (bank - hor + 1); x = (r.uniform(-200, 1300) + t * 14 * (1 if i % 2 else -1)) % 1500 - 200; c.drawPath(curve([(x - w, y), (x, y - 3), (x + w, y)]), pen(2 + 5 * (y - hor) / 340, mix(sky_[1], light, .55), 80 + 60 * math.sin(t * 1.7 + i)))
        if bank < H + 100:
            g = mix((22, 40, 58), (86, 132, 84), day); xs = range(-300, W + 301, 30); p = poly([(x, bank + 26 * math.sin(x * .004 + 1) + 7 * math.sin(x * .03)) for x in xs] + [(W + 300, H + 300), (-300, H + 300)]); c.drawPath(p, shade(lin((0, bank - 20), (0, H + 60), [rgb(lite(g, .22)), rgb(g), rgb(dark(g, .5))], [0, .18, 1])))
            for i in range(90): x, y = r.uniform(-100, 1180), bank + 40 + 560 * r.random(); h = 14 + 30 * (y - bank) / 500; c.drawPath(curve([(x, y), (x + 5 * math.sin(t * 1.5 + i), y - h)]), pen(4, lite(g, .2), 120))

# ================================================================ New York and a very big wave (29 Dec 2026, episode 72)
def esb(c, u, col=(112, 106, 118), seed=3):
    """The Empire State Building, u px a metre, foot on (0, 0): 381 m to the roof, 443 m with the antenna."""
    g = lambda x0, x1, y0, y1: solid(c, rrect(x0 * u, -y1 * u, x1 * u, -y0 * u, 1), col, light=(-1, 0), hi=.4)
    g(-62, 62, 0, 24); g(-46, 46, 24, 95); g(-34, 34, 95, 290); g(-26, 26, 290, 320); g(-9, 9, 320, 372); c.drawPath(poly([(-9 * u, -372 * u), (9 * u, -372 * u), (3 * u, -386 * u), (-3 * u, -386 * u)]), fill(lite(col, .3))); c.drawPath(poly([(-2.2 * u, -384 * u), (2.2 * u, -384 * u), (.6 * u, -443 * u), (-.6 * u, -443 * u)]), fill(lite(col, .5)))
    r = random.Random(seed)
    for (x0, x1, y0, y1) in ((-42, 42, 28, 92), (-31, 31, 98, 286), (-23, 23, 294, 316)):
        y = y0
        while y < y1:
            x = x0
            while x < x1: c.drawRect(skia.Rect.MakeXYWH(x * u, -(y + 4) * u, 2.6 * u, 4 * u), fill((255, 218, 150), 235) if r.random() < .42 else fill((20, 20, 48), 130)); x += 5.6
            y += 8.5
def wtc(c, u, col=(120, 160, 190)):
    """One World Trade Center: 417 m to the roof, 541 m with the spire; eight tall triangles of glass."""
    f = lambda pts: poly([(x * u, -y * u) for x, y in pts]); w, top, r = 31, 417, 22; c.drawPath(f([(-w, 0), (w, 0), (w, 57), (-w, 57)]), shade(lin((-w * u, 0), (w * u, 0), [rgb(lite(col, .3)), rgb(dark(col, .45))])))
    c.drawPath(f([(-w, 57), (-8, 57), (-r, top)]), fill(lite(col, .35))); c.drawPath(f([(-8, 57), (-r, top), (r, top)]), fill(lite(col, .08))); c.drawPath(f([(-8, 57), (w, 57), (r, top)]), fill(dark(col, .30)))
    for y in range(66, 412, 12): c.drawPath(curve([(-w * u * .95, -y * u), (w * u * .9, -y * u)]), pen(max(1, .9 * u), (230, 244, 255), 26))
    c.drawPath(f([(-r, top), (r, top), (r, top + 5), (-r, top + 5)]), fill(lite(col, .5))); c.drawPath(f([(-11, top + 7), (11, top + 7), (11, top + 11), (-11, top + 11)]), fill(dark(col, .2))); c.drawPath(f([(-3.6, top + 4), (3.6, top + 4), (1.0, 541.3), (-1.0, 541.3)]), shade(lin((-4 * u, 0), (4 * u, 0), [rgb((240, 244, 250)), rgb((140, 150, 176))])))
def breaker(c, x, base, h, t, seed=5, col=((150, 222, 210), (40, 132, 144), (10, 58, 82), (6, 28, 48)), body=1500, spray=1.0):
    """A curling wave from the side, breaking to the left: lip at x, foot on y = base, h px high."""
    top = base - h; k = h / 850; X = lambda q: x + q * k; w = 9 * math.sin(t * 2.3); b = skia.Path(); b.moveTo(X(body), base + 60); b.lineTo(X(body), top + 40 * k); b.cubicTo(X(700), top - 70 * k, X(380), top - 30 * k, X(180), top); b.cubicTo(X(40), top + 14 * k, X(-50), top + 90 * k + w, X(10), top + (180 + w) * k); b.cubicTo(X(100), top + 125 * k, X(180), top + 185 * k, X(232), top + 335 * k); b.cubicTo(X(300), top + 560 * k, X(330), base - 100 * k, X(230), base + 60); b.close()
    c.drawPath(b, skia.Paint(AntiAlias=True, Color=rgb((0, 14, 24), 150), MaskFilter=blur(36))); c.drawPath(b, shade(lin((x, top), (X(500), base), [rgb(q) for q in col], [0, .25, .65, 1]))); c.save(); c.clipPath(b, True); r = random.Random(seed)
    for i in range(70):
        ph = (r.random() + t * .35) % 1; x0 = 180 + 460 * r.random(); al = r.uniform(24, 90) * math.sin(math.pi * ph) ** .5; ln = [(X(x0 + 260), base + 40), (X(x0 + 70), base - h * .45), (X(x0 - 50), top + (210 + 90 * r.random()) * k), (X(x0 - 190 - 60 * r.random()), top + (56 + 60 * r.random()) * k)]; c.drawPath(curve(ln), pen(r.uniform(3, 13) * k, (206, 244, 234), al, MaskFilter=blur(2)))
    c.restore(); r = random.Random(seed + 1)
    for i in range(420):                                                       # foam rolls over the lip
        q = (r.random() + t * .16) % 1; p = (lerp(980, -20, q), -30 + 42 * q + 480 * max(0, q - .82)); s = r.uniform(7, 32) * k * (.6 + .4 * math.sin(math.pi * q)); px, py = X(p[0] + r.uniform(-46, 34)), top + (p[1] + r.uniform(-24, 56)) * k; al = 235 * clamp((1 - q) * 9) * clamp(q * 9)
        if px < W + 60: c.drawCircle(px, py, s, shade(rad((px - s * .3, py - s * .4), s * 1.5, [rgb((255, 255, 252), al), rgb((224, 244, 240), al * .75), rgb((186, 224, 224), 0)], [0, .5, 1])))
    for i in range(int(180 * spray)): a, d0 = r.uniform(1.7, 3.5), r.uniform(60, 420); q = (r.random() + t * r.uniform(.5, .9)) % 1; d = d0 * outq(q); c.drawCircle(X(30 + math.cos(a) * d), top + (130 + math.sin(a) * d * .4 + 420 * q * q) * k, r.uniform(2, 8) * k ** .5 * (1 - .5 * q), fill((242, 252, 250), 230 * (1 - q)))
    return top
def rain(c, t, n=70, a=70, ang=.32, seed=3):
    r = random.Random(seed)
    for i in range(n): x = (r.uniform(-200, 1300) - t * 900 * ang) % 1500 - 200; y = (r.uniform(0, 2100) + t * r.uniform(2300, 3200)) % 2200 - 140; L = r.uniform(60, 130); c.drawPath(curve([(x, y), (x - L * ang, y + L)]), pen(r.uniform(2, 4), (220, 240, 240), a))
def fishing_boat(c, col=(238, 240, 236), band=(222, 82, 66)):
    """A small wooden fishing boat, about 640 wide, waterline on y = 0."""
    hull = curve([(-320, -120), (-250, 20), (-160, 66), (150, 70), (260, 30), (330, -150), (180, -104), (0, -88), (-180, -96)], True); solid(c, hull, col, hi=.3, lo=.35); c.save(); c.clipPath(hull, True); c.drawRect(skia.Rect.MakeLTRB(-340, 14, 340, 90), fill(band)); c.drawPath(curve([(-320, -84), (0, -56), (330, -110)]), pen(12, dark(band, .1))); c.restore()
    solid(c, rrect(-250, -236, -90, -96, 14), (250, 214, 130), hi=.35); c.drawPath(rrect(-232, -216, -176, -160, 8), fill((60, 84, 120))); c.drawPath(rrect(-162, -216, -106, -160, 8), fill((60, 84, 120))); solid(c, rrect(-266, -254, -74, -230, 10), band); tube(c, (-40, -96), (-40, -430), 8, 5, (150, 110, 84)); c.drawPath(curve([(-40, -420), (320, -140)]), pen(3, (60, 56, 70), 170)); c.drawPath(curve([(-40, -420), (-310, -110)]), pen(3, (60, 56, 70), 170))

# ================================================================ a volcano cut open, ash (29 Dec 2026, episode 73)
class Plume:
    """An ash column that opens like an umbrella, lit from below. draw(t, grow 0..1): it climbs and rolls all the time."""
    def __init__(s, seed=4, n=420):
        q = random.Random(seed); s.b = [(q.random(), q.uniform(-1, 1), q.uniform(.7, 1.25), q.uniform(.4, 1), q.uniform(.7, 1.2)) for _ in range(n)]
        s.im = {}
        for h in range(6):
            for v in range(3):
                col = mix(mix((110, 86, 92), (192, 174, 170), v / 2), (255, 130, 50), h / 5 * .85); s.im[h, v] = picture(200, 200, lambda c, col=col: c.drawCircle(0, -100, 96, shade(rad((-38, -143), 149, [rgb(lite(col, .34)), rgb(col), rgb(dark(col, .34), 225), rgb(dark(col, .42), 0)], [0, .42, .78, 1]))), 1.0)
    def draw(s, c, t, x, y0, y1, grow=1.0, w=1.0, hot=1.0, speed=.10, cap=420):
        o = []
        for ph, u, sz, tn, v in s.b:
            k = (ph + t * speed * v) % 1; kk = k ** .85
            if kk > grow: continue
            wd = (46 + 92 * kk + cap * max(0, (kk - .70) / .30) ** 1.5) * w; o.append((lerp(y0, y1, kk) + 22 * math.sin(ph * 40), x + u * wd + 8 * math.sin(t * 1.4 + ph * 30), (34 + 78 * kk) * sz * w, kk, tn, clamp(kk * 14) * clamp((1 - k) * 9)))
        for y, px, r, kk, tn, al in sorted(o, key=lambda q: q[3], reverse=True):
            h = int(clamp((1 - kk * 3.2) * hot, 0, 1) * 5); c.drawImageRect(s.im[h, int(tn * 2.9)], skia.Rect.MakeXYWH(px - r, y - r, 2 * r, 2 * r), MIP, skia.Paint(Alphaf=al))
def bombs(c, t, x, y, n=30, seed=2, reach=560, col=(255, 236, 190)):
    r = random.Random(seed)
    for i in range(n):
        a = math.radians(r.uniform(205, 335)); v = r.uniform(.5, 1) * reach * 1.7; q = (r.random() + t * r.uniform(.45, .7)) % 1; T_ = q * 1.5; px = x + math.cos(a) * v * T_ * .7; py = y + math.sin(a) * v * T_ + 700 * T_ * T_; vx, vy = math.cos(a) * v * .7, math.sin(a) * v + 1400 * T_; L = 80 / max(1, math.hypot(vx, vy)); al = 255 * clamp(q * 12) * clamp((1 - q) * 5)
        c.drawPath(poly([(px - 7, py), (px + 7, py), (px - vx * L, py - vy * L)]), shade(lin((px, py), (px - vx * L, py - vy * L), [rgb((255, 220, 130), al), rgb((255, 80, 20), 0)]), BlendMode=skia.BlendMode.kScreen)); c.drawCircle(px, py, 9, fill(col, al))
class Under:
    """The ground cut open: g = surface on screen, u = px a kilometre. chamber 5-17 km down. melt 1 = all molten (the show), 0 = the real mush."""
    def __init__(s): s.tex = mud_tex(seed=6, cols=((0, (96, 60, 52)), (.5, (150, 100, 76)), (1, (204, 150, 108)))); f = noise(512, 1.8, 3); n = np.clip(1 - np.abs(2 * f - 1) * 6, 0, 1)[..., None]; s.vein = image(np.dstack([np.ones((512, 512, 3)) * np.array([1, .95, .7]), n[..., 0] * .75])); r = random.Random(12); s.gr = [(r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(26, 62), r.random(), r.uniform(0, 60)) for _ in range(300)]
    def ridge(s, g, dip=1.0): return [(x, g - 22 * math.sin(x * .006 + 1) + 54 * dip * math.exp(-((x - 540) / 210) ** 2) - 12 * math.sin(x * .021)) for x in range(-160, 1241, 20)]
    def draw(s, c, t, g=960, u=38.0, dip=1.0, melt=1.0, pipe=1.0, trees=True):
        R = s.ridge(g, dip); earth = poly(R + [(1300, H + 1500), (-160, H + 1500)]); c.save(); c.clipPath(earth, True); c.drawPaint(skia.Paint(Shader=s.tex.makeShader(TILE, TILE, MIP, skia.Matrix.Scale(.8, .55))))
        for i, (d, col) in enumerate(((0, (212, 178, 140)), (1.6, (190, 128, 104)), (3.3, (150, 92, 92)), (6.5, (120, 72, 88)), (11, (92, 54, 78)), (18, (70, 38, 62)))):
            pts = [(x, g + d * u + 16 * math.sin(x * .008 + i * 1.7) + 7 * math.sin(x * .03 + i)) for x in range(-160, 1241, 20)]; c.drawPath(poly(pts + [(1300, H + 1500), (-160, H + 1500)]), skia.Paint(AntiAlias=True, Color=rgb(col), BlendMode=skia.BlendMode.kMultiply) if i == 0 else fill(col, 92)); c.drawPath(curve(pts), pen(5, dark(col, .5), 130))
        y0, y1 = g + 5 * u, g + 17 * u; cy, ry = (y0 + y1) / 2, (y1 - y0) / 2; pu = 1 + .03 * math.sin(t * 2.4); glow(c, 540, cy, 720 * pu, (255, 110, 40), .9 * (.35 + .65 * melt)); w = [(540 + math.cos(math.radians(a)) * 440 * (1 + .06 * math.sin(math.radians(a * 3))), cy + math.sin(math.radians(a)) * ry * (1 + .05 * math.sin(math.radians(a * 5) + 1))) for a in range(0, 360, 12)]; cp = curve(w, True)
        c.drawPath(cp, pen(26, (120, 20, 10), 200, MaskFilter=blur(12))); c.drawPath(cp, shade(rad((540, cy - 60), 470, [rgb((255, 244, 190)), rgb((255, 190, 70)), rgb((250, 104, 30)), rgb((176, 36, 16))], [0, .3, .7, 1]))); c.save(); c.clipPath(cp, True); c.drawImageRect(s.vein, skia.Rect.MakeLTRB(60 + 14 * math.sin(t), y0 - 40, 1020 + 14 * math.sin(t), y1 + 40), MIP, skia.Paint())
        r = random.Random(2)
        for i in range(40): x, y, q = r.uniform(150, 930), r.uniform(y0, y1), r.uniform(5, 20); y = y0 + (y - y0 - t * (30 + 3 * q)) % (y1 - y0); ball(c, x, y, q, (255, 206, 110), hi=.6, lo=.2) if melt > .5 else None
        if melt < 1:                                                            # the real thing: crystals packed together, a little melt in between
            for x, y, q, k, ro in s.gr:
                e = ease((1 - melt) * 1.8 - k * .8); q *= e
                if q > 2: X, Y = 540 + x * 460, cy + y * (ry + 10); solid(c, poly([(X + math.cos(math.radians(ro + a * 60)) * q * (1 + .16 * math.sin(a * 2 + ro)), Y + math.sin(math.radians(ro + a * 60)) * q * .9) for a in range(6)]), mix((128, 84, 88), (178, 126, 112), k), hi=.28, lo=.35)
        c.restore(); y2 = R[35][1] + 26
        if pipe > 0: p = poly([(480, y0 + 40), (508, g + 60), (430, y2 - 40), (650, y2 - 40), (572, g + 60), (600, y0 + 40)]); c.drawPath(p, pen(20, (150, 30, 10), 160 * pipe, MaskFilter=blur(9))); c.drawPath(p, shade(lin((0, y0 + 40), (0, y2 - 30), [rgb((255, 206, 90), 255 * pipe), rgb((255, 246, 206), 255 * pipe)])))
        c.restore(); grass = (86, 104, 70)
        if pipe > 0: c.drawPath(curve([p for p in R if p[0] < 440]), pen(12, grass)); c.drawPath(curve([p for p in R if p[0] > 650]), pen(12, grass))
        else: c.drawPath(curve(R), pen(14, grass))
        r = random.Random(2)
        for i in range(34 if trees else 0): x = r.choice((r.uniform(-60, 380), r.uniform(700, 1140))); q = r.uniform(60, 104); y = R[int((x + 160) / 20)][1] + 8; c.save(); c.translate(x, y); c.rotate(3 * math.sin(t * 2 + i) * pipe); pine(c, q, (48, 82, 68), .1); c.restore()
        return R
def bison(c, t=0.0, col=(112, 76, 62)):
    """A bison from the side, about 330 wide, hooves on y = 0, looking left."""
    d = dark(col, .3); [solid(c, rrect(x, -90, x + 26, 0, 10), d) for x in (-84, 70)]; b = curve([(-120, -150), (-70, -226), (-10, -232), (70, -178), (134, -160), (144, -90), (100, -60), (0, -58), (-90, -64), (-126, -100)], True); solid(c, b, col, hi=.3); [solid(c, rrect(x, -88, x + 28, 0, 10), col) for x in (-56, 98)]; c.drawPath(curve([(142, -146), (166, -110 + 8 * math.sin(t * 5)), (160, -78)]), pen(7, d))
    m = curve([(-78, -214), (-20, -200), (-26, -110), (-60, -56), (-112, -50), (-150, -84), (-160, -140), (-124, -196)], True); solid(c, m, dark(col, .28), hi=.25); solid(c, oval(-138, -104, 34, 44), dark(col, .4)); solid(c, oval(-150, -72, 20, 16), (70, 48, 50)); [c.drawPath(curve([(x, -150), (x - 14 * s_, -176), (x + 2 * s_, -192)]), pen(10, (238, 226, 200))) for x, s_ in ((-118, -1), (-160, 1))]; c.drawCircle(-148, -112, 6, fill((20, 14, 20))); c.drawCircle(-150, -114, 2, fill((255, 255, 255))); c.drawPath(curve([(-120, -56), (-114, -24), (-104, -54)]), pen(12, dark(col, .4)))
def geyser(c, t, im, h=430, a=.9):
    """A geyser: steam that climbs from (0, 0)."""
    for i in range(26): q = (i / 26 + t * .42) % 1; s_ = 34 + 130 * q; c.drawImageRect(im[i % len(im)], skia.Rect.MakeXYWH(math.sin(i * 7 + t) * 40 * q + 60 * q * q - s_ / 2, -h * outq(q) - s_ / 2, s_, s_), MIP, skia.Paint(Alphaf=clamp(a * (1 - q) * 1.3) * clamp(q * 14)))
    c.drawPath(poly([(-9, 4), (9, 4), (20, -h * .55), (-20, -h * .55)]), shade(lin((0, 0), (0, -h * .55), [rgb((255, 255, 255), 230), rgb((255, 255, 255), 0)]))); solid(c, curve([(-90, 10), (-30, -14), (30, -14), (90, 10)], True), (226, 212, 192))
def ashfall(c, t, n=120, a=150, col=(210, 204, 204), seed=5):
    r = random.Random(seed)
    for i in range(n): z = r.uniform(.4, 1.4); y = (r.uniform(0, 2100) + t * 150 * z) % 2100 - 90; x = (r.uniform(-100, 1200) + 34 * math.sin(t * .9 * z + i) + t * 26) % 1300 - 110; c.drawCircle(x, y, 4.5 * z, fill(col, a))
