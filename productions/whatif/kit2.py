"""What If, picture engine 2 (29 Dec 2026, Jarne: "What If a bit better visually, just as professional; not the look of The Sticks").
Episodes 1-69 keep their own drawing code; this module stands on its own and is used by the *_v2.py episodes.

What makes the look (own identity, nothing shared with sticks/kit2.py):
- YOU are a recurring character: the Explorer, coral-orange suit, big round glass helmet with a lamp. One silhouette that works
  under water, in space, under the ground and above a city. (In the old episodes "you" was a red dot in the same coral.)
- A real perspective world: a Cam with a focal length, a floor drawn with a true homography, cliffs and particles at their own
  distance, so every camera move gives parallax by itself.
- Light is a layer: the scene is painted fully lit, then multiplied by a light map (ambient + lamps); beams, glow and bloom are
  added on top. A dark place is dark because no lamp reaches it, not because it was painted grey.
- Rock, mud, snow and mountains are height fields shaded by their own slope (numpy), not flat polygons.
- Numbers are things: extruded letters that stand, hang or fall in the scene and catch the lamp. No slide cards.

Needs skia-python and numpy. Units: pixels of a 1080x1920 frame at distance F. World x right, y UP from the floor, z away from
the viewer. Keep what must be read inside SAFE."""
import math, random
import numpy as np
import skia

W, H, FPS, F = 1080, 1920, 30, 1400.0
SAFE = (60, 150, 1020, 1500)         # YouTube's own title bar and bottom texts start under y 1536; buttons right of x 930 below y ~900
CORAL, NAVY, CREAM, SUNNY = (255, 98, 58), (38, 48, 86), (255, 240, 214), (255, 206, 92)
SKIN, HAIRC = (246, 196, 158), (74, 44, 40)
FONT = "/usr/share/fonts/opentype/inter/InterDisplay-{}.otf"

# ---------------------------------------------------------------- small helpers
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def ease(x): x = clamp(x); return x * x * (3 - 2 * x)
def outq(x): x = clamp(x); return 1 - (1 - x) ** 3
def lerp(a, b, k): return a + (b - a) * k
def mix(a, b, k): return tuple(a[i] + (b[i] - a[i]) * k for i in range(3))
def rgb(c, a=255): return skia.Color(*(int(clamp(v, 0, 255)) for v in c[:3]), int(clamp(a, 0, 255)))
def dark(c, k=.35): return mix(c, (14, 18, 52), k)
def lite(c, k=.35): return mix(c, (255, 250, 232), k)
def spring(t, f=2.2, z=.35):
    """0 -> 1 with overshoot, t seconds after the push (a hit, a landing, a pop)."""
    if t <= 0: return 0.0
    w = 2 * math.pi * f; wd = w * math.sqrt(1 - z * z)
    return 1 - math.exp(-z * w * t) * (math.cos(wd * t) + z * w / wd * math.sin(wd * t))
def jolt(t, f=3.2, z=.22):
    """A knock at t = 0 that rings out: 0 -> peak about 1 -> 0."""
    return 0.0 if t <= 0 else math.exp(-z * 2 * math.pi * f * t) * math.sin(2 * math.pi * f * t)
def keys(t, *ks):
    """Eased value through (time, value) points."""
    if t <= ks[0][0]: return ks[0][1]
    for (a, u), (b, v) in zip(ks, ks[1:]):
        if t < b: return lerp(u, v, ease((t - a) / (b - a)))
    return ks[-1][1]
def fill(col, a=255, **kw): return skia.Paint(AntiAlias=True, Color=rgb(col, a), **kw)
def pen(w, col, a=255, **kw):
    return skia.Paint(AntiAlias=True, Color=rgb(col, a), Style=skia.Paint.kStroke_Style, StrokeWidth=w,
                      StrokeCap=skia.Paint.kRound_Cap, StrokeJoin=skia.Paint.kRound_Join, **kw)
def blur(r): return skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, max(.1, r))
def lin(p0, p1, cols, pos=None): return skia.GradientShader.MakeLinear([skia.Point(*p0), skia.Point(*p1)], cols, pos)
def rad(p, r, cols, pos=None): return skia.GradientShader.MakeRadial(skia.Point(*p), max(.1, r), cols, pos)
def shade(sh, **kw): return skia.Paint(AntiAlias=True, Shader=sh, **kw)
def poly(pts, close=True):
    p = skia.Path(); p.moveTo(*pts[0])
    for q in pts[1:]: p.lineTo(*q)
    if close: p.close()
    return p
def curve(pts, close=False):
    n = len(pts); p = skia.Path(); p.moveTo(*pts[0])
    g = (lambda i: pts[i % n]) if close else (lambda i: pts[max(0, min(n - 1, i))])
    for i in range(n if close else n - 1):
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        p.cubicTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1])
    if close: p.close()
    return p
def rrect(x0, y0, x1, y1, r): p = skia.Path(); p.addRoundRect(skia.Rect.MakeLTRB(x0, y0, x1, y1), r, r); return p
def oval(cx, cy, rx, ry=None): p = skia.Path(); ry = rx if ry is None else ry; p.addOval(skia.Rect.MakeLTRB(cx - rx, cy - ry, cx + rx, cy + ry)); return p
def solid(c, path, col, light=(-.5, -.85), hi=.32, lo=.42):
    """A rounded, lit form: light side, own colour, shade side. No outline."""
    b = path.getBounds(); cx, cy = b.centerX(), b.centerY(); k = max(b.width(), b.height()) / 2
    c.drawPath(path, shade(lin((cx + light[0] * k, cy + light[1] * k), (cx - light[0] * k, cy - light[1] * k),
                               [rgb(lite(col, hi)), rgb(col), rgb(dark(col, lo))], [0, .42, 1])))
def ball(c, x, y, r, col, light=(-.4, -.5), hi=.45, lo=.5):
    c.drawCircle(x, y, r, shade(rad((x + light[0] * r, y + light[1] * r), r * 1.65, [rgb(lite(col, hi)), rgb(col), rgb(dark(col, lo))], [0, .4, 1])))
def tube(c, a, b, r1, r2, col, hi=.3, lo=.42):
    """A tapered limb from a to b, lit from the upper left whatever way it points."""
    dx, dy = b[0] - a[0], b[1] - a[1]; L = math.hypot(dx, dy) or 1e-6; nx, ny = -dy / L, dx / L
    if nx * .5 + ny * .85 > 0: nx, ny = -nx, -ny                       # n points to the light
    p = poly([(a[0] + nx * r1, a[1] + ny * r1), (b[0] + nx * r2, b[1] + ny * r2), (b[0] - nx * r2, b[1] - ny * r2), (a[0] - nx * r1, a[1] - ny * r1)])
    p.addCircle(*a, r1); p.addCircle(*b, r2); p.setFillType(skia.PathFillType.kWinding)
    q = skia.Path(); q.addCircle(*a, r1); q2 = skia.Path(); q2.addCircle(*b, r2); body = skia.Op(skia.Op(poly([(a[0] + nx * r1, a[1] + ny * r1), (b[0] + nx * r2, b[1] + ny * r2), (b[0] - nx * r2, b[1] - ny * r2), (a[0] - nx * r1, a[1] - ny * r1)]), q, skia.kUnion_PathOp), q2, skia.kUnion_PathOp) or p
    r = max(r1, r2); m = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    c.drawPath(body, shade(lin((m[0] + nx * r, m[1] + ny * r), (m[0] - nx * r, m[1] - ny * r), [rgb(lite(col, hi)), rgb(col), rgb(dark(col, lo))], [0, .4, 1])))

# ---------------------------------------------------------------- height fields and textures (numpy, made once)
def noise(n, beta=2.0, seed=0, m=None, ax=1.0, ay=1.0):
    """Seamless fractal noise n x m, 0..1 (1/f^beta spectrum; ax, ay stretch it)."""
    m = m or n; r = np.random.default_rng(seed)
    fy, fx = np.fft.fftfreq(n)[:, None] * n * ay, np.fft.rfftfreq(m)[None] * m * ax
    k = np.sqrt(fx * fx + fy * fy); k[0, 0] = 1; amp = k ** (-beta); amp[0, 0] = 0
    s = np.fft.irfft2(np.fft.rfft2(r.standard_normal((n, m))) * amp, s=(n, m)); s -= s.mean(); s /= s.std() * 5
    return np.clip(s + .5, 0, 1).astype(np.float32)
def lit(h, light=(-.5, -.75, .6), bump=6.0):
    """Slope shading of a height field, about 0..1.3."""
    gy, gx = np.roll(h, -1, 0) - np.roll(h, 1, 0), np.roll(h, -1, 1) - np.roll(h, 1, 1)
    l = np.array(light) / np.linalg.norm(light); gx, gy = gx * bump * 40, gy * bump * 40
    return np.clip((-gx * l[0] - gy * l[1] + l[2]) / np.sqrt(gx * gx + gy * gy + 1), 0, 1.3)
def image(a):
    """float RGB(A) 0..1 -> skia image."""
    if a.shape[2] == 3: a = np.dstack([a, np.ones(a.shape[:2])])
    a = np.clip(a, 0, 1).copy(); a[..., :3] *= a[..., 3:]
    return skia.Image.fromarray((a * 255).astype(np.uint8).copy(order="C"), skia.kRGBA_8888_ColorType, skia.kPremul_AlphaType).withDefaultMipmaps()
MIP = skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear)
TILE = skia.TileMode.kRepeat
def ramp(v, stops):
    """Colour ramp: stops [(at, (r,g,b))] in 0..255, v 0..1 -> float RGB 0..1."""
    xs = [s[0] for s in stops]
    return np.dstack([np.interp(v, xs, [s[1][k] / 255 for s in stops]) for k in range(3)])
def mud_tex(n=1024, seed=3, cols=((0, (86, 98, 112)), (.5, (150, 150, 146)), (1, (214, 200, 176)))):
    h = noise(n, 2.1, seed) * .72 + noise(n, 1.5, seed + 1) * .10 + .18 * (1 - np.abs(2 * noise(n, 2.2, seed + 2, ay=2.2) - 1)) ** 3
    return image(ramp(np.clip(h, 0, 1), cols) * (.35 + .75 * lit(h, bump=.9))[..., None])
def cliff_tex(n=2048, m=1024, seed=5, side=1, edge=.34, rough=.55, cols=((0, (52, 66, 92)), (.45, (112, 120, 134)), (1, (206, 190, 168)))):
    """A rock wall, seamless from top to bottom, with a free edge on one side (side 1: the rock is on the left)."""
    big = 1 - np.abs(2 * noise(n, 2.3, seed, m, ax=1.0, ay=.5) - 1); mid = 1 - np.abs(2 * noise(n, 2.0, seed + 1, m, ax=1.5, ay=.8) - 1)
    h = big * .62 + mid * .28 + noise(n, 1.45, seed + 2, m) * .10
    x = np.linspace(0, 1, m)[None].repeat(n, 0); prof = noise(n, 2.0, seed + 3, 8)[:, :1]; prof2 = noise(n, 1.7, seed + 4, 8)[:, :1]
    e = 1 - edge + (prof - .5) * rough + (prof2 - .5) * .07 + (h - .6) * .10
    a = np.clip((e - x) * m / 3, 0, 1); near = np.clip((e - x) / .16, 0, 1)
    h2 = h - (1 - near) ** 2 * .5
    s = .22 + .95 * lit(h2, (.45, -.7, .62), 1.5)
    s *= .45 + .55 * near + .25 * (1 - near) * (big > .7)
    col = ramp(np.clip(h, 0, 1), cols) * s[..., None]; out = np.dstack([col, a])
    return image(out if side == 1 else out[:, ::-1])
def mountain_tex(w=1100, h=1000, seed=21, steep=1.0):
    """A snow mountain seen from the side: a height field drawn front over back. The peak is 59 px under the top edge, the foot 45 px above the bottom."""
    nz = 460; x = np.linspace(-1, 1, w)[None]; z = np.linspace(-1, 1, nz)[:, None]
    n1 = 1 - np.abs(2 * noise(1024, 2.0, seed) - 1); n2 = 1 - np.abs(2 * noise(1024, 1.8, seed + 1) - 1); n3 = noise(1024, 1.7, seed + 2)
    ix, iz = (np.linspace(0, 760, w).astype(int))[None], (np.linspace(0, 640, nz).astype(int))[:, None]
    q = n1[iz, ix] * .6 + n2[iz, ix] * .3 + n3[iz, ix] * .1
    d = np.sqrt((x * 1.0) ** 2 + (z * 1.03) ** 2); ang = np.arctan2(z, x)
    ridge = .10 * np.cos(ang * 3 + .6) * np.clip(d * 2, 0, 1) + .05 * np.cos(ang * 7 + 2) * np.clip(d * 2, 0, 1)
    base = np.clip(1 - (d * (1 - ridge)) ** .95, 0, 1)
    hh = base * .80 + .50 * (q - .62) * np.clip(d * 7, 0, 1) * np.clip((1.05 - d) * 2.5, 0, 1); hh = np.clip(hh, .002, None); hh = hh / hh.max(); hh = np.where(d > 1.02, 0, hh)
    gz, gx = np.gradient(hh, 2 / nz, 2 / w); gz, gx = gz * .55, gx * .55; L = np.array((-.62, .62, -.35)); L = L / np.linalg.norm(L)
    s = np.clip((-gx * L[0] + L[1] * .9 - gz * L[2]) / np.sqrt(gx * gx + gz * gz + .8), 0, 1.4)
    slope = np.sqrt(gx * gx + gz * gz); snow = np.clip((hh - .36 + (q - .6) * .7) * 5, 0, 1) * np.clip(1.9 - slope * .55, 0.05, 1)
    col = ramp(np.clip(q, 0, 1), ((0, (58, 62, 84)), (.6, (108, 104, 112)), (1, (164, 150, 142))))
    col = col * (1 - snow[..., None]) + np.array([.95, .97, 1.0]) * snow[..., None]
    col = col * (.30 + .95 * s)[..., None] * np.array([1.0, .99, .97]) + (1 - np.clip(s, 0, 1))[..., None] * np.array([.03, .06, .13])
    tilt = 90; ys = (h - tilt - hh * (h - tilt - 14) + (z + 1) / 2 * tilt)
    out = np.zeros((h, w, 4)); yy = np.arange(h)[:, None]
    for k in range(nz):                                                       # far row first, near row over it
        row = ys[k][None]; vis = (yy >= row) & (hh[k][None] > .004)
        out[..., :3] = np.where(vis[..., None], col[k][None], out[..., :3]); out[..., 3] = np.where(vis, 1, out[..., 3])
    return image(out)

# ---------------------------------------------------------------- camera
class Cam:
    """x, y: where the eye is (y above the floor); z: eye position along the depth axis; hor: screen height of the eye line."""
    def __init__(s, x=0, y=420, z=-F, hor=760, zoom=1.0, roll=0.0, shake=(0, 0)): s.x, s.y, s.z, s.hor, s.zoom, s.roll, s.shake = x, y, z, hor, zoom, roll, shake
    def at(s, x, y, z=0):
        k = F * s.zoom / max(30.0, z - s.z); return W / 2 + (x - s.x) * k, s.hor + (s.y - y) * k, k
    def begin(s, c):
        c.save(); c.translate(W / 2 + s.shake[0], H / 2 + s.shake[1]); c.rotate(s.roll); k = 1.03 + .024 * abs(s.roll); c.scale(k, k); c.translate(-W / 2, -H / 2)
def shake(t, amp, f=17.0):
    """Knock at t = 0; two unrelated wobbles, gone in about half a second."""
    if t < 0: return (0, 0)
    e = amp * math.exp(-5.5 * t); return (e * math.sin(t * f * 2.1 + 1), e * math.sin(t * f * 2.9))
def floor(c, cam, tex, scale=1.0, far=9000, bend=0):
    """The ground plane in true perspective."""
    k = F * cam.zoom; near = 60.0; S = scale
    m = skia.Matrix.MakeAll(k * S, W / 2, -k * cam.x, 0, cam.hor, k * cam.y, 0, 1, 0)
    # texture v axis = distance from the eye; world z of the eye scrolls the texture
    sh = tex.makeShader(TILE, TILE, MIP, skia.Matrix.Translate(0, -cam.z))
    y0 = cam.hor + k * cam.y / far
    c.save(); c.clipRect(skia.Rect.MakeLTRB(-60, y0, W + 60, H + 80)); c.concat(m)
    c.drawRect(skia.Rect.MakeLTRB(-far * 1.2 / S, near, far * 1.2 / S, far), skia.Paint(Shader=sh)); c.restore()
def sprite(c, cam, img, x, y, z, w, flip=False, alpha=255, paint=None, anchor=(.5, 1.0)):
    """An image standing in the world: w world units wide, anchored at its foot."""
    sx, sy, k = cam.at(x, y, z); ww = w * k; hh = ww * img.height() / img.width()
    c.save(); c.translate(sx, sy)
    if flip: c.scale(-1, 1)
    c.drawImageRect(img, skia.Rect.MakeXYWH(-ww * anchor[0], -hh * anchor[1], ww, hh), MIP, paint or skia.Paint(Alphaf=alpha / 255)); c.restore()
def wall(c, cam, img, x, z, w, side=1, shift=0.0):
    """An endless cliff at distance z whose free edge region ends near world x. side 1: rock on the left."""
    sx, sy, k = cam.at(x, 0, z); ww = w * k; hh = ww * img.height() / img.width(); y = (sy + shift * k) % hh - hh
    x0 = sx - ww if side == 1 else sx
    r = skia.Rect.MakeXYWH(0, 0, ww, hh + 1)
    while y < H + 40:
        c.save(); c.translate(x0, y); c.drawImageRect(img, r, MIP, skia.Paint()); c.restore()
        if (side == 1 and x0 > -40) or (side != 1 and x0 + ww < W + 40):       # more rock behind the image: its mirror image
            c.save(); c.translate(x0 + 1 if side == 1 else x0 + 2 * ww - 1, y); c.scale(-1, 1)
            c.drawImageRect(img, r, MIP, skia.Paint()); c.restore()
        y += hh

# ---------------------------------------------------------------- light and finish
class Light:
    """The light map of a shot: ambient colour (0..255 per channel) plus pools. Multiplied over the painted scene."""
    def __init__(s, amb, grad=None): s.amb, s.grad, s.pools = amb, grad, []
    def pool(s, x, y, r, col=(255, 236, 200), a=1.0, sq=1.0, rot=0.0): s.pools.append((x, y, r, col, a, sq, rot)); return s
    def apply(s, c, q=6):
        w, h = W // q + 2, H // q + 2; sf = skia.Surface.MakeRasterN32Premul(w, h); m = sf.getCanvas(); m.scale(1 / q, 1 / q)
        m.clear(rgb(s.amb))
        if s.grad: m.drawPaint(shade(lin((0, s.grad[0]), (0, s.grad[1]), [rgb(s.grad[2]), rgb(s.amb)])))
        for x, y, r, col, a, sq, rot in s.pools:
            m.save(); m.translate(x, y); m.rotate(rot); m.scale(1, sq)
            m.drawCircle(0, 0, r, shade(rad((0, 0), r, [rgb(col, 255 * a), rgb(col, 150 * a), rgb(col, 48 * a), rgb(col, 0)], [0, .35, .7, 1]), BlendMode=skia.BlendMode.kScreen)); m.restore()
        c.drawImageRect(sf.makeImageSnapshot(), skia.Rect.MakeXYWH(-q, -q, w * q, h * q), MIP, skia.Paint(BlendMode=skia.BlendMode.kMultiply))
def glow(c, x, y, r, col, a=1.0):
    c.drawCircle(x, y, r, shade(rad((x, y), r, [rgb(col, 255 * a), rgb(col, 90 * a), rgb(col, 24 * a), rgb(col, 0)], [0, .22, .55, 1]), BlendMode=skia.BlendMode.kScreen))
def beam(c, x, y, ang, L, spread=16, col=(255, 236, 196), a=.5):
    """A lamp's cone in misty water, from (x, y) towards ang (degrees, 0 = right, 90 = down)."""
    c.save(); c.translate(x, y); c.rotate(ang)
    for k, al in ((1.0, .45), (.62, .55), (.3, .6)):
        s = math.tan(math.radians(spread * k)) * L
        c.drawPath(poly([(0, -5), (L, -s), (L, s), (0, 5)]), shade(lin((0, 0), (L, 0), [rgb(col, 255 * a * al), rgb(col, 90 * a * al), rgb(col, 0)], [0, .4, 1]),
                   BlendMode=skia.BlendMode.kScreen, MaskFilter=blur(4 + s * .10)))
    c.restore()
def rays(c, t, x=540, y=-200, L=1500, n=9, a=.35, col=(190, 240, 255), wide=.9, seed=2):
    """Sun shafts through the surface, slowly shifting."""
    r = random.Random(seed)
    for i in range(n):
        u = (i + .5) / n * 2 - 1 + .06 * math.sin(t * .5 + i * 2.1); w = r.uniform(26, 90); ln = L * r.uniform(.65, 1.0); al = a * (.55 + .45 * math.sin(t * r.uniform(.6, 1.3) + i * 1.7))
        x0, x1 = x + u * 420, x + u * 420 + u * wide * ln * .55
        c.drawPath(poly([(x0 - w * .4, y), (x0 + w * .4, y), (x1 + w * 1.5, y + ln), (x1 - w * 1.5, y + ln)]),
                   shade(lin((0, y), (0, y + ln), [rgb(col, 255 * al), rgb(col, 120 * al), rgb(col, 0)], [0, .4, 1]), BlendMode=skia.BlendMode.kScreen, MaskFilter=blur(16)))
class Motes:
    """Drifting specks at their own distance: marine snow, dust, ash. vy > 0 sinks. They wrap round the eye."""
    def __init__(s, n=170, box=(1500, 2400, 2600), vy=26, seed=7, size=3.2):
        r = random.Random(seed); s.p = [(r.random(), r.random(), r.random(), r.random(), r.uniform(.5, 1.5)) for _ in range(n)]; s.box, s.vy, s.size = box, vy, size
    def draw(s, c, cam, t, col=(214, 232, 240), a=.55, z0=-900):
        bx, by, bz = s.box
        for u, v, w, ph, sz in s.p:
            z = z0 + w * bz
            if z - cam.z < 120: continue
            x = cam.x + ((u * bx + 24 * math.sin(t * .5 + ph * 9) - cam.x) % bx) - bx / 2; y = cam.y + ((v * by - t * s.vy * (.6 + ph) - cam.y) % by) - by / 2
            px, py, k = cam.at(x, y, z); out = abs(z - 0) / 1300; rr = max(1.1, s.size * sz * k * (1 + 1.4 * max(0, -z / 600)))
            al = a * clamp(1.15 - out * .7, .12, 1) * (.6 + .4 * math.sin(t * 1.4 + ph * 20)) * (.45 if z < -350 else 1)
            c.drawCircle(px, py, rr, fill(col, 255 * al, **({"MaskFilter": blur(rr * .5)} if rr > 5 else {})))
class Bubbles:
    """Air that rises, wobbles and grows; born between t0 and t1 at (x, y) in the world."""
    def __init__(s, t0, t1, src, n=26, seed=3, up=260, spread=60, z=0):
        r = random.Random(seed); s.b = [(r.uniform(t0, t1), r.uniform(-spread, spread), r.uniform(3, 13), r.random() * 6.3, r.uniform(.75, 1.3)) for _ in range(n)]; s.src, s.up, s.z = src, up, z
    def draw(s, c, cam, t, a=.8):
        for b, dx, r, ph, v in s.b:
            u = t - b
            if u <= 0 or u > 3.2: continue
            x0, y0 = s.src(b) if callable(s.src) else s.src
            x, y = x0 + dx * outq(u) + 10 * math.sin(u * 6 + ph) * min(1, u * 2), y0 + s.up * v * u
            px, py, k = cam.at(x, y, s.z); rr = r * k * (1 + .25 * u); al = 255 * a * clamp(3.2 - u) * clamp(u * 8)
            c.drawCircle(px, py, rr, shade(rad((px - rr * .3, py - rr * .3), rr * 1.5, [rgb((255, 255, 255), al * .25), rgb((190, 235, 250), al * .15), rgb((235, 252, 255), al)], [0, .55, 1])))
            c.drawCircle(px - rr * .35, py - rr * .38, rr * .22, fill((255, 255, 255), al))
class Puff:
    """Silt thrown up by a landing at time t0: soft clouds that spread and hang."""
    def __init__(s, t0, x, z=0, n=22, power=1.0, seed=5, col=(206, 200, 184)):
        r = random.Random(seed); s.t0, s.x, s.z, s.col = t0, x, z, col; s.p = [(r.choice((-1, 1)) * r.uniform(.25, 1.0) * 330 * power, r.uniform(20, 170) * power, r.uniform(40, 95) * power, r.uniform(-60, 60)) for _ in range(n)]
    def draw(s, c, cam, t, a=.5):
        u = t - s.t0
        if u <= 0 or u > 4: return
        for vx, vy, r, dz in s.p:
            g = 1 - math.exp(-2.6 * u); x, y = s.x + vx * g, vy * g * (1.1 - .18 * u) + 8
            px, py, k = cam.at(x, y, s.z + dz); rr = r * k * (.35 + g * 1.1); al = 255 * a * clamp(u * 9) * math.exp(-.95 * u)
            c.drawCircle(px, py, rr, shade(rad((px, py), rr, [rgb(s.col, al), rgb(s.col, al * .55), rgb(s.col, 0)], [0, .45, 1])))
_grain = None; _vig = {}; LINEAR = skia.SamplingOptions(skia.FilterMode.kLinear)
def finish(surf, i, bloom=.55, vig=.42, grain=.035, tint=None):
    """Bloom, a soft vignette and fine grain over the whole frame."""
    global _grain
    c = surf.getCanvas(); im = surf.makeImageSnapshot(); q = 5; w, h = W // q, H // q
    if bloom:
        s = skia.Surface.MakeRasterN32Premul(w, h); m = s.getCanvas()
        k = 1.9; o = -.92                                                  # only what is brighter than about half survives
        m.drawImageRect(im, skia.Rect.MakeWH(w, h), skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kNearest),
                        skia.Paint(ColorFilter=skia.ColorFilters.Matrix([k, 0, 0, 0, o, 0, k, 0, 0, o, 0, 0, k, 0, o, 0, 0, 0, 1, 0])))
        g = s.makeImageSnapshot()
        b = skia.Surface.MakeRasterN32Premul(w, h); bc = b.getCanvas(); bc.clear(0)
        for sg, al in ((3.0, .5), (13.0, .6)): bc.drawImage(g, 0, 0, skia.SamplingOptions(), skia.Paint(ImageFilter=skia.ImageFilters.Blur(sg, sg), BlendMode=skia.BlendMode.kScreen, Alphaf=min(1, bloom * al)))
        c.drawImageRect(b.makeImageSnapshot(), skia.Rect.MakeWH(W, H), LINEAR, skia.Paint(BlendMode=skia.BlendMode.kScreen))
    if vig:                                                                 # made once, small, then stretched
        if vig not in _vig: v = skia.Surface.MakeRasterN32Premul(W // 4, H // 4); m = v.getCanvas(); m.scale(.25, .25); m.drawPaint(shade(rad((W / 2, H * .46), H * .66, [rgb((0, 0, 0), 0), rgb((2, 4, 16), 0), rgb((2, 4, 16), 255 * vig)], [0, .52, 1]))); _vig[vig] = v.makeImageSnapshot()
        c.drawImageRect(_vig[vig], skia.Rect.MakeWH(W, H), LINEAR, skia.Paint())
    if grain:
        if _grain is None:
            r = np.random.default_rng(1).normal(128, 46, (512, 512)).clip(0, 255).astype(np.uint8)
            _grain = skia.Image.fromarray(np.dstack([r, r, r, np.full_like(r, 255)]).copy(order="C"), skia.kRGBA_8888_ColorType)
        ox, oy = (i * 173) % 512, (i * 311) % 512
        c.drawPaint(skia.Paint(Shader=_grain.makeShader(TILE, TILE, skia.SamplingOptions(), skia.Matrix.Translate(ox, oy)), BlendMode=skia.BlendMode.kOverlay, Alphaf=grain * 2.2))

# ---------------------------------------------------------------- numbers that are things
_tf = {}
def typeface(w="Black"):
    if w not in _tf: _tf[w] = skia.Typeface.MakeFromFile(FONT.format(w))
    return _tf[w]
def glyphs(txt, size, w="Black", track=-.012):
    """The outline of a line of text, centred on x = 0, standing on y = 0. Returns (path, width)."""
    f = skia.Font(typeface(w), size); f.setSubpixel(True); out = skia.Path(); x = 0
    for ch, g, adv in zip(txt, f.textToGlyphs(txt), f.getWidths(f.textToGlyphs(txt))):
        p = f.getPath(g)
        if p: out.addPath(p, x, 0)
        x += adv + track * size
    x -= track * size; m = skia.Matrix.Translate(-x / 2, 0); out.transform(m); return out, x
def solid_text(c, txt, x, y, size, col=CREAM, depth=.10, dirn=(.35, 1.0), w="Black", side=None, rot=0.0, skew=0.0, alpha=1.0, fit=None, sx=1.0, sy=1.0, shadow=True):
    """Extruded letters: the face catches the light, the side is its shade colour. (x, y) = middle of the baseline."""
    p, tw = glyphs(txt, size, w)
    k = min(1, fit / tw) if fit else 1.0; side = side or dark(col, .62)
    c.save(); c.translate(x, y); c.rotate(rot); c.skew(skew, 0); c.scale(k * sx, k * sy)
    if alpha < 1: c.saveLayerAlpha(None, int(255 * clamp(alpha)))
    n = max(3, int(size * depth / 2)); dx, dy = dirn[0] * size * depth, dirn[1] * size * depth
    if shadow:
        c.save(); c.translate(dx * 1.3, dy * 1.3); c.drawPath(p, skia.Paint(AntiAlias=True, Color=rgb((0, 4, 18), 120), MaskFilter=blur(size * .07))); c.restore()
    for j in range(n, 0, -1):
        c.save(); c.translate(dx * j / n, dy * j / n); c.drawPath(p, fill(mix(side, dark(side, .5), j / n))); c.restore()
    b = p.getBounds()
    c.drawPath(p, shade(lin((0, b.top()), (0, b.bottom()), [rgb(lite(col, .55)), rgb(col), rgb(dark(col, .16))], [0, .5, 1])))
    if alpha < 1: c.restore()
    c.restore(); return tw * k
def small(c, txt, x, y, size, col=(255, 255, 255), w="Bold", a=1.0, fit=None):
    """A line next to a number: always with a soft dark halo, so it stays readable on any picture."""
    p, tw = glyphs(txt, size, w, 0.0); k = min(1, fit / tw) if fit else 1
    c.save(); c.translate(x, y); c.scale(k, k); c.drawPath(p, skia.Paint(AntiAlias=True, Color=rgb((0, 6, 24), 215 * a), MaskFilter=blur(size * .16), Style=skia.Paint.kStrokeAndFill_Style, StrokeWidth=size * .16))
    c.drawPath(p, fill(col, 255 * a)); c.restore(); return tw * k

# ---------------------------------------------------------------- the Explorer
def xy(m, x, y): q = m.mapXY(x, y); return (q.x(), q.y())
def ik(s, t, a, b, sign):
    dx, dy = t[0] - s[0], t[1] - s[1]; d = math.hypot(dx, dy) or 1e-6; D = max(abs(a - b) + 4, min(a + b - 2, d)); ux, uy = dx / d, dy / d
    m = (a * a - b * b + D * D) / (2 * D); h = math.sqrt(max(0, a * a - m * m)) * sign
    return (s[0] + ux * m - uy * h, s[1] + uy * m + ux * h), (s[0] + ux * D, s[1] + uy * D)
REST = dict(bob=0, lean=0, head=0, turn=0, lx=0, ly=0, brow=0, bad=0, mouth=.3, open=0, lid=0, Lx=-104, Ly=-112, Rx=104, Ry=-112,
            fLx=-48, fLy=0, fRx=48, fRy=0, sq=0, lamp=1.0, eL=1, eR=-1, kL=1, kR=-1, eye=1.0, reach=1.0)
class Pose:
    """Keys [(t, {name: value})] -> values that move with springs: hands late and loose, feet firm, eyes quick."""
    TUNE = {**{k: (2.6, .52) for k in ("Lx", "Ly", "Rx", "Ry")}, **{k: (3.4, .85) for k in ("fLx", "fLy", "fRx", "fRy")},
            **{k: (6.0, .9) for k in ("lx", "ly", "brow", "bad", "mouth", "open", "lid", "eye", "lamp")}, "bob": (2.8, .5), "lean": (2.2, .55), "head": (2.0, .48), "turn": (2.6, .8), "sq": (3.0, .4)}
    def __init__(s, ks, T, start=None):
        v0 = {**REST, **(start or {})}; n = int(T * FPS) + 3; s.f = [dict() for _ in range(n)]; ks = sorted(ks, key=lambda k: k[0]); sub = 6; dt = 1 / FPS / sub
        for name, v in v0.items():
            ev = [(t, k[name]) for t, k in ks if name in k]; f, z = s.TUNE.get(name, (4, 1)); w = 2 * math.pi * f; x, xd, j, tgt = float(v), 0.0, 0, float(v)
            while j < len(ev) and ev[j][0] <= 0: tgt = x = float(ev[j][1]); j += 1
            if name in ("eL", "eR", "kL", "kR"):
                for i in range(n):
                    while j < len(ev) and ev[j][0] <= i / FPS: tgt = ev[j][1]; j += 1
                    s.f[i][name] = tgt
                continue
            for i in range(n):
                while j < len(ev) and ev[j][0] <= i / FPS + 1e-9: tgt = ev[j][1]; j += 1
                s.f[i][name] = x
                for _ in range(sub): xd += (w * w * (tgt - x) - 2 * z * w * xd) * dt; x += xd * dt
    def __call__(s, t, **over): return {**s.f[int(clamp(round(t * FPS), 0, len(s.f) - 1))], **over}

def explorer(c, p, t=0.0, amb=(1, 1, 1), rim=(120, 214, 255), rim_a=.55, back=False, hold=None, seed=0):
    """Draws the Explorer with the floor between the feet at (0, 0), about 400 high. amb multiplies the suit colours;
    the face keeps the warm light of its own helmet. Returns the lamp position and the hands (local units)."""
    breath = math.sin(t * 2.1 + seed); q = clamp(p["sq"], -.4, .5); hipy = -125 + p["bob"] + q * 60; out = {}
    lean = math.radians(p["lean"] + .8 * math.sin(t * 1.1 + seed))
    def up(x, y): return x * math.cos(lean) - y * math.sin(lean), hipy + x * math.sin(lean) + y * math.cos(lean)   # body space, hips at 0
    tn = p["turn"]; sL, sR = up(-60 + tn * 14, -112 - breath * 1.5), up(60 + tn * 14, -112 - breath * 1.5)
    kf = skia.ColorFilters.Matrix([amb[0], 0, 0, 0, 0, 0, amb[1], 0, 0, 0, 0, 0, amb[2], 0, 0, 0, 0, 0, 1, 0])
    box = skia.Rect.MakeLTRB(-420, -640, 420, 120)
    c.saveLayer(box, skia.Paint(ColorFilter=kf))
    # air tanks
    for sx in (-1, 1): x, y = up(sx * 48 - tn * 26, -70); c.save(); c.translate(x, y); c.rotate(math.degrees(lean)); solid(c, rrect(-26, -72, 26, 66, 24), (206, 214, 226)); solid(c, rrect(-27, -30, 27, -14, 6), NAVY); c.restore()
    # legs
    for s_, fx, fy, kk in ((-1, p["fLx"], p["fLy"], p["kL"]), (1, p["fRx"], p["fRy"], p["kR"])):
        h = up(s_ * 32 + tn * 6, 0); foot = (fx, fy - 26); kn, an = ik(h, foot, 52, 50, kk)
        tube(c, h, kn, 33, 29, CORAL); tube(c, kn, an, 29, 27, CORAL); ball(c, kn[0], kn[1], 19, NAVY, hi=.3)
        c.save(); c.translate(an[0], an[1]); d = 1 if (tn > .25 or (abs(tn) <= .25 and s_ > 0)) else -1
        solid(c, rrect(-29, -10, 29, 8, 9), CREAM); b = skia.Path(); b.moveTo(-28, 4); b.lineTo(28, 4); b.cubicTo(32 + 20 * (d > 0), 6, 36 + 22 * (d > 0), 26, 30 + 22 * (d > 0), 27); b.lineTo(-30 - 22 * (d < 0), 27); b.cubicTo(-36 - 22 * (d < 0), 26, -32 - 20 * (d < 0), 6, -28, 4); b.close()
        solid(c, b, NAVY, hi=.22); c.drawPath(rrect(-30 - 22 * (d < 0), 21, 30 + 22 * (d > 0), 29, 4), fill(dark(NAVY, .5))); c.restore()
    def arm(s_, sh, hx, hy, e):
        tgt = up(hx, hy); g = p["reach"] if s_ > 0 else 1; el, hd = ik(sh, tgt, 66 * g, 62 * g, e); tube(c, sh, el, 29, 24, CORAL); tube(c, el, hd, 24, 21, CORAL)
        a = math.degrees(math.atan2(hd[1] - el[1], hd[0] - el[0])); c.save(); c.translate(*hd); c.rotate(a)
        solid(c, rrect(-14, -24, 2, 24, 7), CREAM); solid(c, oval(16, 0, 25, 23), NAVY, hi=.3); solid(c, oval(12, -22 * s_ * (1 if e * s_ < 0 else -1), 10, 13), NAVY, hi=.3); c.restore()
        out["L" if s_ < 0 else "R"] = (hd[0] + 14 * math.cos(math.radians(a)), hd[1] + 14 * math.sin(math.radians(a))); return hd
    behind = hold == "front"
    if behind: arm(-1, sL, p["Lx"], p["Ly"], p["eL"]); arm(1, sR, p["Rx"], p["Ry"], p["eR"])
    # torso
    c.save(); c.translate(0, hipy); c.rotate(math.degrees(lean)); c.scale(1 + q * .25, 1 - q * .2)
    b = skia.Path(); b.moveTo(-58, -132); b.cubicTo(-86, -118, -80, -50, -66, 14); b.cubicTo(-40, 34, 40, 34, 66, 14); b.cubicTo(80, -50, 86, -118, 58, -132); b.close(); solid(c, b, CORAL)
    c.save(); c.clipPath(b, True); c.drawRect(skia.Rect.MakeLTRB(-90, -14, 90, 8), fill(NAVY)); c.drawPath(rrect(-13 + tn * 20, -18, 13 + tn * 20, 12, 5), fill(SUNNY))
    c.drawPath(curve([(-90, -40), (-30, -34), (40, -36), (90, -44)]), pen(3, dark(CORAL, .3), 120)); c.restore()
    if not back:
        x = tn * 26; solid(c, rrect(x - 36, -98, x + 36, -46, 11), CREAM, hi=.3, lo=.25)
        for j, cc in enumerate(((98, 226, 170), SUNNY, (92, 190, 255))): c.drawCircle(x - 20 + j * 20, -82, 6.2, fill(cc if (int(t * 2 + j) % 3) else mix(cc, NAVY, .55)))
        c.drawPath(rrect(x - 25, -69, x + 25, -56, 5), fill(NAVY)); c.drawPath(rrect(x - 21, -65, x - 21 + 30 + 8 * math.sin(t * 3), -60, 2), fill((92, 226, 200)))
    c.restore()
    if not behind: arm(-1, sL, p["Lx"], p["Ly"], p["eL"]); arm(1, sR, p["Rx"], p["Ry"], p["eR"])
    # helmet
    nx, ny = up(tn * 6, -132); c.save(); c.translate(nx, ny); c.rotate(math.degrees(lean) * .6 + p["head"]); R = 98; hy = -74
    solid(c, oval(0, 0, 66, 19), CREAM, hi=.3, lo=.35)
    for s_ in (-1, 1): solid(c, rrect(s_ * 94 - 13 - tn * 10, hy - 26, s_ * 94 + 13 - tn * 10, hy + 26, 11), NAVY, hi=.35)
    c.drawPath(rrect(-19 + tn * 8, hy - R - 25, 19 + tn * 8, hy - R + 12, 8), shade(lin((-19, 0), (19, 0), [rgb(lite(NAVY, .4)), rgb(NAVY), rgb(dark(NAVY, .5))])))
    c.restore(); c.restore()                                             # head frame, suit layer
    c.save(); c.translate(nx, ny); c.rotate(math.degrees(lean) * .6 + p["head"])
    c.drawCircle(0, hy, R, shade(rad((0, hy + 26), R * 1.1, [rgb((86, 128, 152)), rgb((36, 66, 104)), rgb((12, 26, 58))], [0, .6, 1])))
    if not back:
        c.save(); cp = skia.Path(); cp.addCircle(0, hy, R - 4); c.clipPath(cp, True); fx, fy = tn * 24 + p["lx"] * 3, hy + 15 + p["ly"] * 3
        solid(c, rrect(-34 + fx * .5, hy + 50, 34 + fx * .5, hy + 120, 16), dark(CORAL, .35))
        solid(c, oval(fx - tn * 8, fy - 12, 71, 70), HAIRC, hi=.18); ball(c, fx - 63 + tn * 10, fy + 8, 13, SKIN); ball(c, fx + 63 + tn * 10, fy + 8, 13, SKIN)
        ball(c, fx, fy + 4, 62, SKIN, (-.15, -.1), hi=.28, lo=.2)
        hp = skia.Path(); hp.moveTo(fx - 64, fy - 4); hp.cubicTo(fx - 66, fy - 66, fx + 66, fy - 70, fx + 64, fy - 4); hp.cubicTo(fx + 46, fy - 34, fx + 20 + tn * 14, fy - 42, fx + 4 + tn * 14, fy - 30); hp.cubicTo(fx - 20, fy - 44, fx - 48, fy - 34, fx - 64, fy - 4); hp.close(); solid(c, hp, HAIRC, hi=.2)
        ex = fx + tn * 12 + p["lx"] * 5; ey = fy + 8 + p["ly"] * 5; lid = p["lid"]; bl = (t + seed * 1.37) % 2.9
        if bl < .13: lid = max(lid, math.sin(bl / .13 * math.pi))
        for s_ in (-1, 1):
            rx, ry = 10.5 * p["eye"], max(1.6, 15.5 * p["eye"] * (1 - lid)); c.drawPath(oval(ex + s_ * 24, ey, rx, ry), fill((34, 26, 44)))
            if ry > 6: c.drawCircle(ex + s_ * 24 - 3.4, ey - ry * .36, 4.1, fill((255, 255, 255))); c.drawCircle(ex + s_ * 24 + 3.6, ey + ry * .4, 2.0, fill((255, 255, 255), 170))
            by = ey - 27 - p["brow"] * 7; c.drawPath(curve([(ex + s_ * 36, by + 3 + p["bad"] * 7), (ex + s_ * 24, by - 3), (ex + s_ * 12, by + 1 - p["bad"] * 8)]), pen(6, HAIRC))
            c.drawCircle(ex + s_ * 40, ey + 21, 10, skia.Paint(AntiAlias=True, Color=rgb((240, 110, 96), 80), MaskFilter=blur(5)))
        mx, my, o, m = ex, ey + 29, p["open"], p["mouth"]
        if o > .08: solid(c, oval(mx, my + 2, 9 + 7 * o, 3 + 13 * o), (120, 38, 48), hi=0, lo=.3); c.drawPath(oval(mx, my + 2 + 8 * o, 6 + 4 * o, 3.5 * o), fill((236, 120, 116)))
        else: q = skia.Path(); q.moveTo(mx - 15, my - m * 4); q.cubicTo(mx - 7, my + m * 7, mx + 7, my + m * 7, mx + 15, my - m * 4); c.drawPath(q, pen(5, (118, 52, 54)))
        c.restore()
    else: solid(c, oval(0, hy + 16, 64, 62), HAIRC)
    # glass
    c.drawCircle(0, hy, R, shade(rad((0, hy), R, [rgb((180, 236, 255), 0), rgb((180, 236, 255), 14), rgb((196, 240, 255), 120)], [0, .74, 1])))
    c.drawPath(curve([(-74, hy - 22), (-60, hy - 53), (-30, hy - 76)]), pen(13, (255, 255, 255), 175, MaskFilter=blur(1.4))); c.drawCircle(-78, hy + 6, 6, fill((255, 255, 255), 150))
    c.drawPath(curve([(44, hy + 72), (66, hy + 50), (78, hy + 24)]), pen(6, rim, 150, MaskFilter=blur(1.5))); c.drawCircle(0, hy, R, pen(6, mix(tuple(v * a for v, a in zip(CREAM, amb)), CREAM, .35)))
    if rim_a: c.drawArc(skia.Rect.MakeLTRB(-R - 2, hy - R - 2, R + 2, hy + R + 2), -65, 110, False, pen(6, rim, 255 * rim_a, MaskFilter=blur(2)))
    lx, ly = 0 + tn * 8, hy - R - 9
    if p["lamp"] > .02: c.drawPath(rrect(lx - 13, ly - 11, lx + 13, ly + 7, 5), fill(mix(NAVY, (255, 250, 226), clamp(p["lamp"])))); glow(c, lx, ly, 74, (255, 232, 170), .8 * p["lamp"])
    M = c.getTotalMatrix(); c.restore()
    out["lamp"], out["face"] = xy(M, lx, ly), xy(M, 0, hy); return out      # in canvas pixels
def stand(c, cam, x, y, z, p, t, scale=1.0, rot=0.0, shadow=.5, **kw):
    """The Explorer in the world, with a contact shadow on the floor."""
    if shadow:
        px, py, k = cam.at(x, 0, z); g = 1 / (1 + max(0, y) / 160); c.drawPath(oval(px, py + 4 * k, 130 * k * scale * (1.4 - .4 * g), 26 * k * scale), skia.Paint(AntiAlias=True, Color=rgb((4, 8, 24), 255 * shadow * g), MaskFilter=blur(12 * k * scale)))
    px, py, k = cam.at(x, y, z); c.save(); c.translate(px, py); c.scale(k * scale, k * scale)
    if rot: c.translate(0, -200); c.rotate(rot); c.translate(0, 200)
    o = explorer(c, p, t, **kw); m = c.getTotalMatrix(); c.restore()
    for h in "LR": o[h] = xy(m, *o[h])
    o["k"] = k * scale; return o


# ---------------------------------------------------------------- things to compare with (all at their foot or middle on (0, 0))
def picture(w, h, draw, scale=2.0):
    """Draw a prop once, use it as an image (elephants in a stack)."""
    s = skia.Surface.MakeRasterN32Premul(int(w * scale), int(h * scale)); c = s.getCanvas(); c.scale(scale, scale); c.translate(w / 2, h); draw(c)
    return s.makeImageSnapshot().withDefaultMipmaps()
def elephant(c, col=(150, 156, 186)):
    """Side view, about 210 wide and 160 high, standing on (0, 0), looking right."""
    d = dark(col, .28)
    for x in (-52, 26): solid(c, rrect(x, -70, x + 30, 0, 10), d)
    c.drawPath(curve([(-88, -108), (-100, -84), (-97, -56)]), pen(6, d)); solid(c, oval(-97, -52, 5, 8), dark(col, .6))
    b = skia.Path(); b.moveTo(-88, -92); b.cubicTo(-88, -156, 10, -158, 46, -138); b.lineTo(60, -72); b.cubicTo(40, -40, -60, -36, -80, -58); b.close(); solid(c, b, col, hi=.45)
    for x in (-82, 6): solid(c, rrect(x, -76, x + 34, 0, 11), col, hi=.3); [c.drawPath(oval(x + 7 + k * 10, -3, 4, 4), fill(lite(col, .6))) for k in range(3)]
    h = skia.Path(); h.moveTo(34, -128); h.cubicTo(44, -166, 98, -156, 100, -112); h.cubicTo(104, -84, 110, -60, 104, -30); h.cubicTo(102, -12, 84, -14, 88, -30); h.cubicTo(92, -52, 84, -66, 76, -72); h.cubicTo(52, -70, 34, -92, 34, -128); h.close(); solid(c, h, lite(col, .10), hi=.4)
    c.drawPath(curve([(80, -74), (94, -64), (108, -70)]), pen(7, (255, 250, 236)))
    e = skia.Path(); e.moveTo(50, -140); e.cubicTo(10, -156, -8, -110, 14, -84); e.cubicTo(30, -70, 50, -92, 56, -110); e.close(); solid(c, e, mix(col, (236, 160, 170), .28), hi=.35); c.drawPath(e, pen(2.5, d))
    c.drawCircle(76, -116, 5, fill((30, 24, 44))); c.drawCircle(74.4, -118, 1.8, fill((255, 255, 255)))
def car(c, col=(72, 206, 190)):
    """A small car, about 230 wide, wheels on y = 0."""
    b = skia.Path(); b.moveTo(-112, -26); b.cubicTo(-116, -62, -96, -68, -78, -70); b.cubicTo(-62, -108, -44, -116, -6, -116); b.cubicTo(34, -116, 48, -96, 62, -72); b.cubicTo(100, -68, 114, -58, 114, -28); b.cubicTo(114, -18, 106, -16, 98, -16); b.lineTo(-98, -16); b.cubicTo(-108, -16, -112, -18, -112, -26); b.close(); solid(c, b, col, hi=.5)
    for q in ([(-64, -72), (-50, -100), (-14, -104), (-14, -72)], [(-6, -72), (-6, -104), (26, -100), (46, -72)]): c.drawPath(poly(q), shade(lin((0, -104), (0, -72), [rgb((206, 244, 255)), rgb((70, 120, 160))])))
    c.drawPath(curve([(-108, -48), (0, -52), (110, -46)]), pen(3, dark(col, .3))); solid(c, oval(106, -50, 8, 9), (255, 244, 190)); solid(c, oval(-109, -50, 5, 9), (255, 90, 80)); solid(c, rrect(-118, -28, 120, -16, 6), dark(col, .55))
    for x in (-66, 66): ball(c, x, -20, 23, (44, 44, 62)); ball(c, x, -20, 12, (214, 220, 230))
def snailfish(c, t, col=(255, 196, 200), L=330):
    """Side view, looking right, head at about x = 0; a soft tail that never stops waving."""
    n = 16; sp = []
    for i in range(n + 1):
        u = i / n; sp.append((L * .22 - u * L, math.sin(t * 7 - u * 5.2) * 26 * u ** 1.5, (math.sin(min(1, u * 3.1 + .28) * math.pi / 2) * 56 * (1 - u) ** .85 + 3) * (1 if u > 0 else .86)))
    for k, a in ((1.55, 70), ):                                             # the see-through fin along back and belly
        c.drawPath(curve([(x, y - r * k - 8 * math.sin(t * 9 + i)) for i, (x, y, r) in enumerate(sp[3:])] + [(x, y + r * k + 8 * math.sin(t * 9 + i)) for i, (x, y, r) in reversed(list(enumerate(sp[3:])))], True), fill(lite(col, .4), a))
    b = curve([(x, y - r) for x, y, r in sp] + [(x, y + r) for x, y, r in reversed(sp)] + [(L * .22 + 20, 4)], True)
    c.drawPath(b, shade(lin((L * .3, -40), (-L * .6, 40), [rgb(lite(col, .55)), rgb(col), rgb(mix(col, (190, 110, 170), .5))], [0, .45, 1]))); c.save(); c.clipPath(b, True)
    c.drawCircle(-6, 22, 40, skia.Paint(AntiAlias=True, Color=rgb((226, 96, 110), 110), MaskFilter=blur(14))); c.drawPath(oval(30, -34, 60, 14), skia.Paint(AntiAlias=True, Color=rgb((255, 255, 255), 130), MaskFilter=blur(9))); c.restore()
    f = math.sin(t * 6) * 10; c.drawPath(curve([(14, 18), (-6, 62 + f), (-44, 70 + f), (-34, 34), (-14, 14)], True), fill(lite(col, .45), 200))
    c.drawCircle(62, -14, 9, fill((26, 22, 40))); c.drawCircle(59, -17, 3, fill((255, 255, 255))); c.drawPath(curve([(62, 20), (73, 26), (84, 22)]), pen(4, (180, 84, 100)))
def amphipod(c, t, col=(255, 188, 140), phase=0.0):
    """A shrimp-like amphipod, about 150 long, feet on y = 0, looking right: arched back, side plates, long feelers, tucked tail."""
    d = dark(col, .32); g = lambda i: math.sin(t * 13 + i * 1.1 + phase)
    for i in range(7):                                                      # legs step in a wave
        x = -30 + i * 12; c.drawPath(curve([(x, -30), (x - 9 + 5 * g(i), -14), (x + 3 + 10 * g(i), -1 - 5 * max(0, g(i + 1.4)))]), pen(3.6, d))
    for l, n in ((0, 122), (8, 104)): w = 7 * math.sin(t * 5 + phase + l); c.drawPath(curve([(50, -50 + l), (78, -72 + l + w * .4), (n, -60 + l + w)]), pen(3, d))
    c.drawPath(curve([(-58, -30), (-76, -14), (-70, -4)]), pen(7, d)); c.drawPath(curve([(-70, -6), (-84, -2)]), pen(4, d)); c.drawPath(curve([(-70, -6), (-80, -12)]), pen(4, d))
    for i in range(9):                                                      # overlapping shell plates, tail to head
        u = i / 8; x = -58 + u * 100; y = -28 - 27 * math.sin((u * .86 + .10) * math.pi); h = 9 + 15 * math.sin((u * .8 + .12) * math.pi)
        c.save(); c.translate(x, y); c.rotate(lerp(-34, 20, u)); solid(c, oval(0, 4, 11, h), mix(col, (255, 240, 220), .45 * (i % 2)), hi=.5, lo=.3); c.restore()
    ball(c, 48, -46, 13, mix(col, (255, 240, 220), .25)); c.drawCircle(53, -49, 4.4, fill((36, 24, 40))); c.drawCircle(51.8, -50.6, 1.5, fill((255, 255, 255)))
    c.drawPath(curve([(-46, -46), (-6, -74), (36, -62)]), pen(4, (255, 255, 255), 90, MaskFilter=blur(3)))
def pill(c, txt, x, y, size=46, col=(230, 33, 23), a=1.0, s=1.0):
    p, tw = glyphs(txt, size, "ExtraBold", 0); c.save(); c.translate(x, y); c.scale(s, s); w = tw / 2 + 42
    c.drawPath(rrect(-w, -size * .98 + 8, w, size * .98 + 8, size), skia.Paint(AntiAlias=True, Color=rgb((0, 0, 20), 120), MaskFilter=blur(12))); solid(c, rrect(-w, -size * .98, w, size * .98, size), col, light=(0, -1), hi=.2, lo=.2)
    c.translate(0, size * .36); c.drawPath(p, fill((255, 255, 255))); c.restore()
