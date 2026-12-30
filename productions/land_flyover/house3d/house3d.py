#!/usr/bin/env python3
"""A house from its floor plan as a 3D scene with real, path traced light baked in (see README, "The house in 3D").

  python3 house3d.py houses/<name>.json <build dir> [--density 0.09] [--spp 64]

Reads the house json (rooms, openings, roofs, furniture; units ft or m), writes for scene_house.html:
  house.json (groups, labels, areas), house.bin (triangles), lm_closed / lm_upper / lm_ground.png (light), tex_*.jpg.
Light is computed three times: house closed, roof off, upper floor off. Nothing here is guessed: what the json does not
hold is not built. No plan (route B) = floors with an outline and openings but `rooms: []`: only the outside is built
(--states closed), nothing opens, no areas exist; the rooms come from photo_room.py, each on its own.
"""
import argparse, json, os, sys, time
import numpy as np, cv2, shapely
from shapely.geometry import Polygon, box, LineString
from shapely.ops import unary_union
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import textures

FT = .3048
STATES = {'closed': ('roof', 'low', 'f2', 'f1', 'site'), 'upper': ('low', 'f2', 'f1', 'site'), 'ground': ('f1', 'site')}
rnd = lambda v: tuple(np.round(v, 3))

class Mesh:
    """planar faces; every face gets its own tile of light"""
    def __init__(s): s.F = []
    def face(s, pts, n, mat, grp, dens=1.0, tris=None, rot=False, two=False):
        s.F.append(dict(p=np.asarray(pts, float), n=np.asarray(n, float), mat=mat, grp=grp, dens=dens, tris=tris, rot=rot, two=two))
    def quad(s, a, b, c, d, mat, grp, **k):
        a, b, c, d = map(lambda v: np.asarray(v, float), (a, b, c, d)); n = np.cross(b - a, d - a); l = np.linalg.norm(n)
        if l > 1e-7: s.face([a, b, c, d], n / l, mat, grp, tris=[[0, 1, 2], [0, 2, 3]], **k)
    def flat(s, poly, y, up, mat, grp, **k):
        """horizontal polygon (shapely, x z) at height y"""
        for g in getattr(poly, 'geoms', [poly]):
            if g.is_empty or g.geom_type != 'Polygon' or g.area < 1e-3: continue
            pts, tri = [], []
            for t in shapely.constrained_delaunay_triangles(g).geoms:
                q = list(t.exterior.coords)[:3]; q = q if (t.exterior.is_ccw != up) else q[::-1]
                tri.append([len(pts), len(pts) + 1, len(pts) + 2]); pts += [(a, y, b) for a, b in q]
            s.face(pts, (0, 1 if up else -1, 0), mat, grp, tris=tri, **k)
    def box(s, x0, y0, z0, x1, y1, z1, mat, grp, T=None, skip='', **k):
        P = [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), (x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)]
        s.hexa(P, mat, grp, T, skip, **k)
    def hexa(s, P, mat, grp, T=None, skip='', **k):
        P = np.array(P, float); P = T(P) if T else P
        for key, q in dict(b=(0, 1, 2, 3), t=(4, 7, 6, 5), s=(0, 4, 5, 1), n=(3, 2, 6, 7), e=(0, 3, 7, 4), w=(1, 5, 6, 2)).items():
            if key not in skip: s.quad(*P[list(q)], mat, grp, **k)
    def rbox(s, x0, y0, z0, x1, y1, z1, r, mat, grp, T=None, seg=3, **k):
        """box with round edges (cushions): a rounded profile in y and z, round ends in x"""
        th = np.concatenate([np.linspace(q, q + np.pi / 2, seg + 1) for q in np.arange(4) * np.pi / 2])
        cy = np.where(np.sin(th + 1e-6) > 0, y1 - r, y0 + r); cz = np.where(np.cos(th + 1e-6) > 0, z1 - r, z0 + r)
        rings = []
        for a in np.linspace(0, np.pi / 2, seg + 1): rings.append((x0 + r - r * np.cos(a), r * np.sin(a)))
        rings += [(x0 + x1 - x, q) for x, q in rings[::-1]]
        R = [np.c_[np.full(len(th), x), cy + q * np.sin(th), cz + q * np.cos(th)] for x, q in rings]
        R = [T(q) if T else q for q in R]; m = len(th)
        for a, b in zip(R[:-1], R[1:]):
            for i in range(m): s.quad(a[i], b[i], b[(i + 1) % m], a[(i + 1) % m], mat, grp, **k)
        for q, f in ((R[0], 1), (R[-1], -1)):
            q = q[::f]; n = np.cross(q[1 * m // 4] - q[0], q[m // 2] - q[0]); l = np.linalg.norm(n)
            if l > 1e-7: s.face(q, n / l, mat, grp, tris=[[0, i, i + 1] for i in range(1, m - 1)], **k)
    def lathe(s, x, z, prof, mat, grp, T=None, m=14, **k):
        """turned shape: prof = [(radius, height), ...] from low to high"""
        a = np.arange(m) / m * 2 * np.pi; R = [np.c_[x + r * np.cos(a), np.full(m, y), z + r * np.sin(a)] for r, y in prof]
        R = [T(q) if T else q for q in R]
        for p, q in zip(R[:-1], R[1:]):
            for i in range(m): s.quad(p[i], q[i], q[(i + 1) % m], p[(i + 1) % m], mat, grp, **k)
        if prof[-1][0] > .02: s.face(R[-1][::-1], (0, 1, 0), mat, grp, tris=[[0, i, i + 1] for i in range(1, m - 1)], **k)

def place(at, rot, y=0):
    """furniture stands with its back to -z; rot turns it (90 = back to the outer east wall)"""
    c, s = np.cos(np.radians(rot)), np.sin(np.radians(rot))
    def T(P):
        P = np.asarray(P, float); return np.c_[at[0] + c * P[:, 0] + s * P[:, 2], y + P[:, 1], at[1] - s * P[:, 0] + c * P[:, 2]]
    return T

# outer boxes of the furniture in its own frame [x0 y0 z0 x1 y1 z1]: photo_room.py uses them for the depth of what a photo shows
def boxes(f):
    t = f['t']; w, d = f.get('size', [0, 0]); h = f.get('h'); x, z = w / 2, d / 2
    return dict(chair=[[-.74, 0, -.68, .74, 1.54, .76], [-.74, 1.5, -.72, .74, 3.05, -.58]], desk=[[-1.6, 0, -.86, 1.6, 2.67, .86]], table=[[-x, 2.3, -z, x, 2.53, z], [-x + .3, 0, -z + .4, x - .3, 2.3, z - .4]], roundtable=[[-1.75, 2.3, -1.2, 1.75, 2.52, 1.2], [-1.2, 2.3, -1.75, 1.2, 2.52, 1.75], [-.6, 0, -.6, .6, 2.3, .6]],
        counter=[[-x, 0, -z, x, 2.88, z], [-x, 4.4, -z, x, 7.2, -z + 1.1]], stove=[[-1.5, 0, -1.12, 1.5, 2.62, 1.15], [-1.4, 2.6, -1.12, 1.4, 4.3, -.5]], settee=[[-2.1, 0, -.95, 2.1, 1.6, 1], [-2.1, 1.3, -1.1, 2.1, 3.1, -.6]], armchair=[[-1.02, 0, -.95, 1.02, 1.6, 1], [-1.02, 1.3, -1.1, 1.02, 3.1, -.6]],
        bed=[[-1.75, 0, -3.3, 1.75, 1.6, 3.3], [-1.8, 0, -3.3, 1.8, 3.1, -3.1]], fireplace=[[-2.07, 0, 0, 2.07, 4.1, .7]], sidetable=[[-x, 0, -z, x, h or 2.4, z]], stand=[[-x, 0, -z, x, h or 2.4, z]], nightstand=[[-.8, 0, -.8, .8, h or 2.4, .8]], woodbox=[[-x or -1.8, 0, -z or -.8, x or 1.8, h or 1.6, z or .8]], dresser=[[-x or -1.8, 0, -z or -.8, x or 1.8, h or 3, z or .8]], toilet=[[-.8, 0, -.75, .8, 2.5, 1.4]], basin=[[-x, 0, -z, x, 2.8, z]]).get({'sofa': 'settee'}.get(t, t), [])

# a room nobody photographed still gets something to read it by; the film says "Furniture simplified"
def default_furniture(H):
    out = []; has = lambda k, P: any(f.get('floor', 0) == k and P.buffer(.2).contains(shapely.Point(f['at'])) for f in H.get('furniture', []))
    for k, fl in enumerate(H['floors']):
        for r in fl['rooms']:
            n = r.get('name', '').lower(); P = Polygon(r['poly'])
            if not n or r.get('porch') or has(k, P) or P.area < 25: continue
            x0, z0, x1, z1 = P.bounds; w, d = x1 - x0, z1 - z0; cx, cz = r.get('label') or (P.representative_point().x, P.representative_point().y); add = lambda t, at, rot=0, **q: out.append(dict(t=t, at=[round(at[0], 2), round(at[1], 2)], rot=rot, floor=k, simplified=True, **q)); L = w >= d
            free = lambda s, a, b: not any(o['kind'] != 'window' and o['axis'] == ('v' if s in 'ew' else 'h') and abs(o['at'] - dict(e=x0, w=x1, s=z0, n=z1)[s]) < 1 and o['a'] < b and o['b'] > a for o in fl['openings'])
            side = lambda need, depth: next((s for s in ('ewsn' if L else 'snew') if (d if s in 'ew' else w) >= need and free(s, (cz if s in 'ew' else cx) - need / 2, (cz if s in 'ew' else cx) + need / 2)), 'e' if L else 's')
            put = lambda s, off: (dict(e=(x0 + off, cz), w=(x1 - off, cz), s=(cx, z0 + off), n=(cx, z1 - off))[s], dict(e=90, w=270, s=0, n=180)[s])
            if 'bed' in n and 'bath' not in n: s = side(3.8, 6.8); add('bed', *put(s, 3.55))
            elif 'living' in n or 'family' in n or 'den' in n: s = side(4.6, 3); add('sofa', *put(s, 1.4)); add('coffeetable', put(s, 4.4)[0], put(s, 0)[1], size=[3.2, 1.7], h=1.4)
            elif 'dining' in n:
                a, b = (6, 3.2) if L else (3.2, 6); add('table', (cx, cz), 0, size=[a, b])
                for u in (-1.6, 1.6): add('chair', *(((cx + u, cz - 2.5), 0) if L else ((cx - 2.5, cz + u), 90))); add('chair', *(((cx + u, cz + 2.5), 180) if L else ((cx + 2.5, cz + u), 270)))
            elif 'kitchen' in n: s = side(6, 2); m = min((d if s in 'ew' else w) - 1.5, 9); add('counter', *put(s, 1.05), size=[round(m, 1), 2.0])
            elif 'bath' in n or 'powder' in n:
                add('toilet', (x0 + 1.3, z0 + 1.0), 0)
                if min(w, d) > 4.8 and 'half' not in n: add('tub', (x1 - 1.3, z1 - 2.6), 0, size=[2.5, 5])
                add('basin', put('n', .8)[0], 180, size=[2.4, 1.5])
            elif 'office' in n or 'study' in n: s = side(3.4, 3); add('desk', *put(s, 1.1)); q = put(s, 2.9); add('chair', q[0], (q[1] + 180) % 360)
    return out

def furniture(M, f, y0, grp):
    T = place(f['at'], f.get('rot', 0), y0 + f.get('y', 0)); t = f['t']; w, d = f.get('size', [0, 0]); k = dict(dens=f.get('dens', 1.0))
    B = lambda *a, **q: M.box(*a[:6], a[6], grp, T, **{**k, **q}); R = lambda *a, **q: M.rbox(*a[:7], a[7], grp, T, **{**k, **q})
    def legs(x0, z0, x1, z1, h, r, mat):
        for x in (x0, x1):
            for z in (z0, z1): M.lathe(x, z, [(r * .55, 0), (r * .8, h * .3), (r * 1.15, h * .5), (r * .7, h * .62), (r, h)], mat, grp, T, m=8, **k)
    if t == 'chair':
        legs(-.62, -.6, .62, .62, 1.42, .075, 'darkwood'); B(-.74, 1.42, -.68, .74, 1.54, .76, 'wood')
        for x in (-.66, .58): B(x, 1.54, -.7, x + .1, 3.05, -.6, 'darkwood')
        for y in (2.05, 2.75): B(-.58, y, -.68, .58, y + .3, -.61, 'darkwood')
        for z in (-.6, .62): B(-.6, .55, z - .04, .6, .63, z + .04, 'darkwood')
    elif t == 'desk':
        legs(-1.35, -.65, 1.35, .65, 2.05, .13, 'wood'); B(-1.5, 2.02, -.78, 1.5, 2.6, .78, 'wood'); B(-1.6, 2.6, -.86, 1.6, 2.67, .86, 'wood')
    elif t in ('settee', 'armchair'):
        W = 2.1 if t == 'settee' else 1.02; D = .95
        for x in (-W + .08, W - .08):
            for z in (-D + .1, D - .1): M.hexa([(x - .05, 0, z - .05), (x + .05, 0, z - .05), (x + .05, 0, z + .05), (x - .05, 0, z + .05), (x - .09, 1.0, z - .09), (x + .09, 1.0, z - .09), (x + .09, 1.0, z + .09), (x - .09, 1.0, z + .09)], 'darkwood', grp, T, **k)
        B(-W, .95, -D, W, 1.12, D, 'darkwood'); R(-W + .1, 1.08, -D + .2, W - .1, 1.58, D + .06, .17, 'velvet')
        R(-W, 1.3, -D - .12, W, 3.05, -D + .3, .19, 'velvet')
        for x in (-W - .08, W - .26): R(x, 1.3, -D + .1, x + .34, 2.32, D - .06, .16, 'velvet')
        B(-W - .04, 3.0, -D - .2, W + .04, 3.1, -D + .1, 'darkwood')
    elif t == 'table':
        x, z = w / 2, d / 2; legs(-x + .3, -z + .4, x - .3, z - .4, 2.2, .15, 'darkwood'); B(-x + .2, 2.0, -z + .3, x - .2, 2.42, z - .3, 'darkwood'); B(-x, 2.42, -z, x, 2.53, z, 'oak')
    elif t == 'roundtable':
        M.lathe(0, 0, [(.75, .12), (.7, .25), (.28, .4), (.24, 2.2), (.9, 2.3), (1.85, 2.38), (1.9, 2.44), (1.9, 2.5), (1.86, 2.52)], 'oak', grp, T, m=28, **k)
        for x, z in ((.95, 0), (-.95, 0), (0, .95), (0, -.95)): M.lathe(x, z, [(.4, 2.525), (.43, 2.56)], 'enamel', grp, T, m=14, **k)
    elif t == 'counter':
        x = w / 2; B(-x, 0, -d / 2, x, 2.75, d / 2 - .06, 'cabinet'); B(-x - .05, 2.75, -d / 2, x + .05, 2.88, d / 2 + .06, 'darkwood'); B(-x + 2.6, 2.88, -.45, -x + 4.9, 3.02, .55, 'enamel'); B(-x + .1, 4.4, -d / 2 - .1, x - .1, f.get('top', 7.2), -d / 2 + 1.0, 'cabinet')
    elif t in ('sidetable', 'stand', 'nightstand', 'coffeetable'):
        x, z, h = w / 2 or .8, d / 2 or .8, f.get('h', 2.4); legs(-x + .12, -z + .12, x - .12, z - .12, h - .3, .07, 'darkwood'); B(-x + .08, h - .4, -z + .08, x - .08, h - .08, z - .08, 'darkwood'); B(-x, h - .08, -z, x, h, z, 'wood')
    elif t in ('woodbox', 'dresser', 'wardrobe', 'bookcase'):
        x, z, h = w / 2 or 1.8, d / 2 or .8, f.get('h', dict(woodbox=1.6, dresser=3.0).get(t, 6.4)); B(-x, 0, -z, x, h, z, 'wood')
    elif t == 'sofa': furniture(M, {**f, 't': 'settee'}, y0, grp)
    elif t == 'tub':
        x, z = w / 2 or 1.25, d / 2 or 2.5; B(-x, 0, -z, x, 1.7, z, 'enamel'); B(-x + .2, 1.68, -z + .2, x - .2, 1.72, z - .2, 'mirror')
    elif t == 'stove':
        for x in (-1.1, 1.1):
            for z in (-.8, .8): M.lathe(x, z, [(.06, 0), (.1, .55)], 'enamel', grp, T, m=8, **k)
        B(-1.35, .5, -1.0, 1.35, 2.5, 1.0, 'enamel'); B(-1.5, 2.5, -1.12, 1.5, 2.62, 1.15, 'iron'); B(-1.3, 2.62, -1.12, 1.3, 4.0, -1.0, 'enamel'); B(-1.4, 3.7, -1.12, 1.4, 3.8, -.5, 'enamel')
        for x, z in ((-.7, -.3), (.7, -.3), (-.7, .55), (.7, .55)): M.lathe(x, z, [(.36, 2.63), (.36, 2.66)], 'iron', grp, T, m=14, **k)
        M.lathe(0, -.75, [(.24, 2.6), (.24, 7.0)], 'mirror', grp, T, m=12, **k)
    elif t == 'bed':
        R(-1.7, .75, -3.1, 1.7, 1.55, 3.2, .2, 'linen'); B(-1.75, .35, -3.2, 1.75, .85, 3.25, 'wood'); B(-1.8, 0, -3.3, 1.8, 3.1, -3.15, 'wood'); B(-1.8, 0, 3.2, 1.8, 1.7, 3.32, 'wood')
        for x in (-1.45, .15): R(x, 1.5, -2.9, x + 1.3, 1.86, -1.8, .16, 'enamel')
    elif t == 'toilet':
        B(-.8, 1.2, -.75, .8, 2.5, -.1, 'enamel'); M.lathe(0, .7, [(.35, 0), (.4, .6), (.68, 1.2), (.7, 1.35)], 'enamel', grp, T, m=16, **k)
    elif t == 'basin':
        x = w / 2; B(-x, 0, -d / 2, x, 2.6, d / 2, 'cabinet'); B(-x, 2.6, -d / 2, x, 2.7, d / 2, 'enamel'); M.lathe(0, 0, [(.5, 2.7), (.55, 2.78)], 'mirror', grp, T, m=16, **k)
    elif t == 'fireplace':
        B(-2.07, 0, -.02, 2.07, 4.0, .65, 'whitebrick'); B(-2.1, 3.55, 0, 2.1, 4.02, .75, 'whitebrick'); B(-2.3, 4.02, 0, 2.3, 4.18, .98, 'wood'); B(-2.07, 0, .65, 2.07, .15, 1.65, 'whitebrick')
        B(-1.3, .15, .64, 1.3, 2.9, .72, 'iron'); B(-.8, 1.05, .7, .8, 1.85, .74, 'enamel')
    elif t in ('mirror', 'picture'):
        x, h = (1.2, 3.45) if t == 'mirror' else (1.26, 2.2); B(-x, 0, 0, x, h, .1, 'darkwood'); B(-x + .24, .25, .08, x - .24, h - .25, .115, 'mirror')
    elif t == 'lamp':
        M.lathe(0, 0, [(.02, -.06), (.27, -.05), (.27, 0)], 'brass', grp, T, m=14, **k); M.lathe(0, 0, [(.02, -1.6), (.02, -.05)], 'brass', grp, T, m=6, **k)
        M.lathe(0, 0, [(.05, -2.05), (.18, -1.95), (.2, -1.7), (.38, -1.62), (.36, -1.35), (.2, -1.15), (.24, -1.05)], 'enamel', grp, T, m=16, **k)
    else: raise SystemExit(f'furniture {t!r} is not in the library')

# ---------------------------------------------------------------- the house
def opening_rect(o, wall):
    t = wall / 2 + .02
    return box(o['at'] - t, o['a'], o['at'] + t, o['b']) if o['axis'] == 'v' else box(o['a'], o['at'] - t, o['b'], o['at'] + t)
HEAD = dict(window=6.7, door=6.63, open=6.63); SILL = 1.9

def floor_solid(fl):
    foot = unary_union([Polygon(p) for p in fl['footprint']]); rooms = [(r, Polygon(r['poly'])) for r in fl['rooms']]
    return foot, rooms, foot.difference(unary_union([p for _, p in rooms]).buffer(1e-4)).buffer(0)

def build_floor(M, fl, k, H, wall):
    grp = 'f%d' % (k + 1); y0 = fl['level']; h = fl['height']; foot, rooms, solid = floor_solid(fl)
    ops = [(o, opening_rect(o, wall), 0 if o['kind'] != 'window' else o.get('sill', SILL), o.get('head', HEAD[o['kind']])) for o in fl['openings']]
    sk = -1.1 if k == 0 else -.58                                   # the siding runs on below the floor
    cuts = sorted({sk, 0, h, *[c for o in ops for c in (o[2], o[3])]}); side = {}
    prev = None; regs = []
    for a, b in zip(cuts[:-1], cuts[1:]):
        reg = foot if b <= 0 else solid.difference(unary_union([r for o, r, s, t in ops if s <= a + 1e-6 and t >= b - 1e-6] or [Polygon()]))
        regs.append(reg)
        for g in getattr(reg, 'geoms', [reg]):
            if g.geom_type != 'Polygon' or g.area < 1e-3: continue
            for j, ring in enumerate((g.exterior, *g.interiors)):
                c = np.array(ring.coords); cw = ring.is_ccw == (j == 0)
                if not cw: c = c[::-1]
                for p, q in zip(c[:-1], c[1:]):
                    if np.hypot(*(q - p)) < .02: continue
                    side.setdefault((rnd(p), rnd(q)), []).append((a, b))
    big = foot.buffer(-.03); done = [p.buffer(.02) for _, p in rooms]
    for (p, q), bands in side.items():
        bands.sort(); run = [list(bands[0])]
        for a, b in bands[1:]:
            if abs(run[-1][1] - a) < 1e-6: run[-1][1] = b
            else: run.append([a, b])
        p, q = np.array(p), np.array(q); d = (q - p) / np.linalg.norm(q - p); n = np.array([d[1], -d[0]])   # outward for a ccw ring in (x,z)
        m = (p + q) / 2 + n * .06; pt = shapely.Point(m)
        room = next((r for (r, _), b in zip(rooms, done) if b.contains(pt)), None)
        mat = 'siding' if not big.contains(pt) else ('siding' if room and room.get('porch') else 'wall' if room else 'trim')
        dens = 1.6 if room and room.get('photo') else 1.0
        for a, b in run:
            if room and b <= 0: continue
            A = [(p[0], y0 + a, p[1]), (p[0], y0 + b, p[1]), (q[0], y0 + b, q[1]), (q[0], y0 + a, q[1])]
            nn = np.cross(np.subtract(A[1], A[0]), np.subtract(A[3], A[0]))
            if nn[0] * n[0] + nn[2] * n[1] < 0: A = [A[3], A[2], A[1], A[0]]
            M.quad(*A, mat, grp, dens=dens)
    for lo, hi, y in zip(regs[:-1], regs[1:], cuts[1:-1]):
        if y > 0: M.flat(lo.difference(hi.buffer(1e-4)), y0 + y, True, 'trim', grp); M.flat(hi.difference(lo.buffer(1e-4)), y0 + y, False, 'trim', grp)
    M.flat(solid, y0 + h, True, 'cap', grp)
    # floors, ceilings, skirting
    void = unary_union([p for r, p in rooms if r.get('void')] or [Polygon()])
    for r, p in rooms:
        if not r.get('void'): M.flat(p, y0, True, 'deck' if r.get('porch') else 'floor', grp, dens=1.6 if r.get('photo') else 1.15, rot=not r.get('porch'))
        up = 'f%d' % (k + 2) if k + 1 < len(H['floors']) and unary_union([Polygon(q) for q in H['floors'][k + 1]['footprint']]).contains(p.centroid) else ('low' if k == 0 and len(H['floors']) > 1 else 'roof')
        M.flat(p.difference(Polygon() if k else unary_union([Polygon(q['poly']) for q in H['floors'][1]['rooms'] if q.get('void')] or [Polygon()]) if len(H['floors']) > 1 else Polygon()), y0 + h, False, 'ceil', up, dens=1.3 if r.get('photo') else .6, rot=True)
    M.flat(solid.union(foot.difference(unary_union([p for _, p in rooms]))).difference(solid.buffer(-9)), y0 + .002, True, 'floor', grp, dens=.7, rot=True)
    skirt(M, fl, rooms, ops, y0, grp)
    for o, r, s, t in ops: joinery(M, o, y0, s, t, wall, foot, grp)

def skirt(M, fl, rooms, ops, y0, grp):
    gaps = unary_union([r.buffer(.44) for o, r, s, t in ops if s == 0] or [Polygon()])
    for r, p in rooms:
        if r.get('porch') or r.get('void'): continue
        for a, b in zip(p.exterior.coords[:-1], p.exterior.coords[1:]):
            L = LineString([a, b]).difference(gaps)
            for g in getattr(L, 'geoms', [L]):
                if g.is_empty or g.length < .2: continue
                (x0, z0), (x1, z1) = g.coords[0], g.coords[-1]; d = np.array([x1 - x0, z1 - z0]) / g.length; n = np.array([-d[1], d[0]])
                if not p.contains(shapely.Point((x0 + x1) / 2 + n[0] * .1, (z0 + z1) / 2 + n[1] * .1)): n = -n
                q = n * .05; M.hexa([(x0, y0, z0), (x1, y0, z1), (x1 + q[0], y0, z1 + q[1]), (x0 + q[0], y0, z0 + q[1]), (x0, y0 + .82, z0), (x1, y0 + .82, z1), (x1 + q[0], y0 + .82, z1 + q[1]), (x0 + q[0], y0 + .82, z0 + q[1])] if np.cross([d[0], 0, d[1]], [n[0], 0, n[1]])[1] < 0 else
                       [(x1, y0, z1), (x0, y0, z0), (x0 + q[0], y0, z0 + q[1]), (x1 + q[0], y0, z1 + q[1]), (x1, y0 + .82, z1), (x0, y0 + .82, z0), (x0 + q[0], y0 + .82, z0 + q[1]), (x1 + q[0], y0 + .82, z1 + q[1])], 'trim', grp, None, 'bs', dens=.8)

def joinery(M, o, y0, s, t, wall, foot, grp):
    """casings both sides, sashes and glass, or a panelled door standing open"""
    v = o['axis'] == 'v'; a, b, c = o['a'], o['b'], o['at']; w = wall / 2
    def T(P):                                                       # local: x along the wall, z across it
        P = np.asarray(P, float); return np.c_[c - P[:, 2], P[:, 1] + y0, P[:, 0]] if v else np.c_[P[:, 0], P[:, 1] + y0, c + P[:, 2]]
    for sg in (-1, 1):
        px = (c - sg * (w + .1), (a + b) / 2) if v else ((a + b) / 2, c + sg * (w + .1)); out = not foot.contains(shapely.Point(px))
        mat = 'extcasing' if out else 'casing'; z0, z1 = sorted((sg * w, sg * (w + .07))); k = .42; low = s - k if o['kind'] == 'window' else 0; q = dict(dens=.9)
        if o['kind'] == 'open' and b - a > 5: mat = 'trim'
        M.box(a - k, low, z0, a, t, z1, mat, grp, T, **q); M.box(b, low, z0, b + k, t, z1, mat, grp, T, **q); M.box(a - k, t, z0, b + k, t + k, z1, mat, grp, T, **q)
        if o['kind'] == 'window': M.box(a, low, z0, b, s, z1, mat, grp, T, **q); z0, z1 = sorted((sg * w, sg * (w + .17))); M.box(a - k - .05, s - .05, z0, b + k + .05, s + .04, z1, mat, grp, T, **q)
    if o['kind'] == 'window':
        mid = (s + t) / 2
        for y, h, z in ((s, mid + .06, .06), (mid - .06, t, -.05)):
            for x0, x1, g0, g1 in ((a, a + .14, y, h), (b - .14, b, y, h), (a + .14, b - .14, y, y + .16), (a + .14, b - .14, h - .13, h)): M.box(x0, g0, z - .05, x1, g1, z + .05, 'casing', grp, T, dens=.7)
            M.quad(*T([(a + .14, y + .16, z), (b - .14, y + .16, z), (b - .14, h - .13, z), (a + .14, h - .13, z)]), 'glass', grp, dens=.3, two=True)
        if o.get('shade'):
            inn = -1 if v and foot.contains(shapely.Point(c + 1, (a + b) / 2)) else 1
            M.box(a + .04, t - (t - s) * o['shade'], inn * .16 - .01, b - .04, t, inn * .16 + .01, 'shade', grp, T)
    if o['kind'] == 'door' and b - a > 1.7:
        an = np.radians(o.get('open', 0 if o.get('ext') else 78)); W = b - a - .06
        def D(P):
            P = np.asarray(P, float); return T(np.c_[a + .03 + np.cos(an) * P[:, 0] - np.sin(an) * P[:, 2], P[:, 1], np.sin(an) * P[:, 0] + np.cos(an) * P[:, 2]])
        M.box(0, .03, -.06, W, t - .04, .06, 'door', grp, D)
        for i in range(5):
            y = .55 + i * (t - .9) / 5
            for z in (-.075, .075): M.box(.36, y, min(z, 0), W - .36, y + (t - .9) / 5 - .28, max(z, 0), 'casing', grp, D, 'b', dens=.7)

def build_hip(M, r):
    """a hipped roof over a rectangle: four sloping faces, the ridge along the longer side ("over" = eaves)"""
    (x0, x1), (z0, z1), g, ov, th = r['x'], r['z'], r['group'], r['over'], .14; pl, rd = r['plate'], r['ridge']; half = min(x1 - x0, z1 - z0) / 2; e = pl - ov * (rd - pl) / half; X0, X1, Z0, Z1 = x0 - ov, x1 + ov, z0 - ov, z1 + ov; h = half + ov
    if z1 - z0 >= x1 - x0: a, b = ((X0 + X1) / 2, Z0 + h), ((X0 + X1) / 2, Z1 - h); F = [[(X0, Z0), a, b, (X0, Z1)], [(X1, Z0), (X1, Z1), b, a], [(X0, Z0), (X1, Z0), a], [(X0, Z1), b, (X1, Z1)]]
    else: a, b = (X0 + h, (Z0 + Z1) / 2), (X1 - h, (Z0 + Z1) / 2); F = [[(X0, Z0), (X1, Z0), b, a], [(X0, Z1), a, b, (X1, Z1)], [(X0, Z0), a, (X0, Z1)], [(X1, Z0), (X1, Z1), b]]
    for f in F:
        for up in (True, False):
            P = [(x, (rd if (x, z) in (a, b) else e) + (th if up else 0), z) for x, z in f]; n = np.cross(np.subtract(P[1], P[0]), np.subtract(P[2], P[0])); n = n / np.linalg.norm(n)
            if (n[1] > 0) != up: P = P[::-1]; n = -n
            M.face(P, tuple(n), 'roof' if up else 'trim', g, dens=1. if up else .6, tris=[[0, i, i + 1] for i in range(1, len(P) - 1)])
    M.box(X0, e + th - .34, Z0 - .06, X1, e + th, Z0, 'trim', g); M.box(X0, e + th - .34, Z1, X1, e + th, Z1 + .06, 'trim', g); M.box(X0 - .06, e + th - .34, Z0, X0, e + th, Z1, 'trim', g); M.box(X1, e + th - .34, Z0, X1 + .06, e + th, Z1, 'trim', g)

def build_roof(M, r, wall):
    if r.get('type') == 'hip': return build_hip(M, r)
    (x0, x1), (z0, z1), g = r['x'], r['z'], r['group']; pl, rd, ov = r['plate'], r['ridge'], r['over']; xm = (x0 + x1) / 2; sl = (rd - pl) / (xm - x0)
    a = z0 - (ov if r['gables'][0] else 0); b = z1 + (ov if r['gables'][1] else 0); th = .14; e = pl - ov * sl
    for sg, xe in ((-1, x0 - ov), (1, x1 + ov)):
        up = [(xe, e + th, a), (xm, rd + th, a), (xm, rd + th, b), (xe, e + th, b)]; dn = [(xe, e, a), (xm, rd, a), (xm, rd, b), (xe, e, b)]
        q = up if sg > 0 else up[::-1]; q = q if np.cross(np.subtract(q[1], q[0]), np.subtract(q[3], q[0]))[1] > 0 else q[::-1]; M.quad(*q, 'roof', g)
        q = dn if np.cross(np.subtract(dn[1], dn[0]), np.subtract(dn[3], dn[0]))[1] < 0 else dn[::-1]; M.quad(*q, 'trim', g, dens=.6)
        f = .34; lo = [(xe, e + th - f, a), (xe, e + th, a), (xe, e + th, b), (xe, e + th - f, b)]; M.quad(*(lo if sg > 0 else lo[::-1]), 'trim', g, two=True)
        for z, s2 in ((a, -1), (b, 1)):
            q = [(xe, e + th - f, z), (xm, rd + th - f, z), (xm, rd + th, z), (xe, e + th, z)]; M.quad(*(q if (sg > 0) == (s2 < 0) else q[::-1]), 'trim', g, two=True)
        for z in np.arange(a + .6, b - .2, 2.0): M.box(min(xe + .06 * -sg, xe + ov * -sg), e - .22, z, max(xe + .06 * -sg, xe + ov * -sg), e + .1, z + .15, 'trim', g, dens=.5)
    M.box(xm - .28, rd + th - .05, a, xm + .28, rd + th + .06, b, 'roof', g)
    base = r.get('stop', pl)
    for on, z, s2 in zip(r['gables'], (z0, z1), (-1, 1)):
        if not on: continue
        P = [(x0, base, z), (x1, base, z), (x1, pl, z), (xm, rd, z), (x0, pl, z)]; P = P if s2 > 0 else P[::-1]
        for w, n in ((z, s2), (z - s2 * wall, -s2)):
            Q = [(x, y, w) for x, y, _ in (P if n == s2 else P[::-1])]; c = np.mean(Q, 0); M.face(Q + [tuple(c)], (0, 0, n), 'siding', g, tris=[[5, i, (i + 1) % 5] for i in range(5)])
        y = rd - 3.6; M.box(xm - 1.1, y, z - (.08 if s2 < 0 else 0), xm + 1.1, y + 2.6, z + (.08 if s2 > 0 else 0), 'trim', g)
        for i in range(9): M.hexa([(xm - .85, y + .28 + i * .24, z + s2 * .06), (xm + .85, y + .28 + i * .24, z + s2 * .06), (xm + .85, y + .28 + i * .24, z + s2 * .2), (xm - .85, y + .28 + i * .24, z + s2 * .2), (xm - .85, y + .46 + i * .24, z + s2 * .06), (xm + .85, y + .46 + i * .24, z + s2 * .06), (xm + .85, y + .3 + i * .24, z + s2 * .2), (xm - .85, y + .3 + i * .24, z + s2 * .2)], 'siding', g, dens=.8)

def build_porch(M, p, gr):
    x0, z0, x1, z1 = p['rect']; M.box(x0, -1.1, z0, x1, -.02, z1, 'siding', 'f1', skip='t')
    if not p.get('roomfloor'): M.flat(box(x0, z0, x1, z1), 0, True, 'deck', 'f1')
    M.flat(box(x0, z0, x1, z1), 7.94, False, 'ceil', 'low', dens=.6)
    for x, z in p.get('posts', []): M.box(x - .18, 0, z - .18, x + .18, 7.94, z + .18, 'trim', 'f1')
    t = .2; lines = dict(n=((x0, z1 - t, x1, z1)), s=((x0, z0, x1, z0 + t)), e=((x0, z0, x0 + t, z1)), w=((x1 - t, z0, x1, z1)))
    for sd in p['sides']:
        a = lines[sd]; al = 0 if sd in 'ns' else 1; lo, hi = a[al], a[al + 2]; door = p.get('door'); spans = [(lo, hi)]
        if door and door[0] == sd: spans = [(lo, door[1]), (door[2], hi)]
        def bx(u0, u1, y0, y1, mat, grow=0, **k):
            q = list(a); q[al], q[al + 2] = u0, u1; q[1 - al] -= grow; q[3 - al] += grow; M.box(q[0], y0, q[1], q[2], y1, q[3], mat, 'f1', **k)
        for u, v in spans:
            bx(u, v, 0, 2.45, 'siding'); bx(u, v, 2.45, 2.58, 'trim', .06); bx(u, v, 6.1, 7.94, 'siding')
            n = max(1, round((v - u) / 1.45))
            for i in range(n + 1): c = u + (v - u) * i / n; bx(max(u, c - .07), min(v, c + .07), 2.58, 6.1, 'trim')
            q = list(a); m = (a[1 - al] + a[3 - al]) / 2; P = [(u, 2.58), (v, 2.58), (v, 6.1), (u, 6.1)]
            M.quad(*[((c, y, m) if al == 0 else (m, y, c)) for c, y in P], 'screen', 'f1', dens=.3, two=True)
        if door and door[0] == sd:
            u, v = door[1:]; bx(u, v, 6.75, 7.94, 'siding'); q = .09
            for c0, c1, y0, y1 in ((u - .1, u + .18, 0, 6.75), (v - .18, v + .1, 0, 6.75), (u, v, 6.55, 6.8), (u + .18, v - .18, .05, .8), (u + .18, v - .18, 2.7, 2.95)): bx(c0, c1, y0, y1, 'extcasing', .02)
            m = (a[1 - al] + a[3 - al]) / 2; M.quad(*[((c, y, m) if al == 0 else (m, y, c)) for c, y in ((u + .18, .8), (v - .18, .8), (v - .18, 6.55), (u + .18, 6.55))], 'screen', 'f1', dens=.3, two=True)
    for c in {rnd(q) for q in ((x0, z0), (x1, z0), (x0, z1), (x1, z1))}: M.box(c[0] - .24, 0, c[1] - .24, c[0] + .24, 7.94, c[1] + .24, 'trim', 'f1')

def build_steps(M, s, gr):
    x0, z0, x1, z1 = s['rect']; d = 1 if s['to'] == 'n' else -1; st = z0 if d > 0 else z1; run = z1 - z0; land = run - 4 * .95
    y = -.35; f = lambda u, v: sorted((st + d * u, st + d * v))
    a, b = f(0, land); M.box(x0, y - .2, a, x1, y, b, 'deck', 'f1')
    for i in range(4): a, b = f(land + i * .95, land + (i + 1) * .95); h = y - (i + 1) * (y - gr) / 5; M.box(x0 + .2, h - .14, a, x1 - .2, h, b, 'deck', 'f1')
    for x in (x0, x1 - .14):
        for u in (.15, land - .1, run - .2): a, b = f(u, u + .28); top = 2.6 if u < run - 1 else 2.6 + (gr - y) * .8; M.box(x - .05, gr, a, x + .22, top, b, 'trim', 'f1')
        for i in range(4):
            u, v = f(.2, land); M.box(x, .1 + i * .68, u, x + .12, .5 + i * .68, v, 'trim', 'f1')
            u0, u1 = st + d * land, st + d * (run - .1); q = (gr - y) * .8; P = [(x, .1 + i * .68, u0), (x + .12, .1 + i * .68, u0), (x + .12, .1 + i * .68 + q, u1), (x, .1 + i * .68 + q, u1)]
            P = P + [(p[0], p[1] + .4, p[2]) for p in P]; P = P if d > 0 else [P[j] for j in (3, 2, 1, 0, 7, 6, 5, 4)]; M.hexa(P, 'trim', 'f1')

def build(H):
    M = Mesh(); wall = H.get('wall', .43); gr = H['ground']
    for k, fl in enumerate(H['floors']): build_floor(M, fl, k, H, wall)
    for p in H['floors'][0].get('porches', []): build_porch(M, p, gr)
    for r in H['roofs']: build_roof(M, r, wall)
    for c in H.get('chimneys', []):
        x0, z0, x1, z1 = c['rect']; tx0, tz0, tx1, tz1 = c.get('top', c['rect']); s0, s1 = c.get('shoulder', [7.94, 7.94]); up = 'f2' if 'top' in c else 'low'; m = min(s0, 7.94)
        M.box(x0, gr, z0, x1, m, z1, 'brick', 'f1')
        if s1 > s0: M.box(x0, m, z0, x1, s0, z1, 'brick', up); M.hexa([(x0, s0, z0), (x1, s0, z0), (x1, s0, z1), (x0, s0, z1), (tx0, s1, tz0), (tx1, s1, tz0), (tx1, s1, tz1), (tx0, s1, tz1)], 'brick', up)
        M.box(tx0, s1, tz0, tx1, c['height'], tz1, 'brick', up); M.box(tx0 - .1, c['height'] - 1.1, tz0 - .1, tx1 + .1, c['height'] - .75, tz1 + .1, 'brick', up)
    for s in H.get('steps', []): build_steps(M, s, gr)
    for s in H['floors'][0].get('stairs', []):
        x0, z0, x1, z1 = s['rect']; n = s['steps']
        for i in range(n):
            u = z0 + (z1 - z0) * i / n; v = z0 + (z1 - z0) * (i + 1) / n; M.box(x0, s['rise'] * i / n if i * s['rise'] / n < 7.4 else 7.4, u, x1, s['rise'] * (i + 1) / n, v, 'floor', 'f1' if s['rise'] * (i + 1) / n < 7.94 else 'f2')
    X = [p[0] for p in H['floors'][0]['footprint'][0]]; Z = [p[1] for p in H['floors'][0]['footprint'][0]]; zz = max([max(Z)] + [p['rect'][3] for p in H['floors'][0].get('porches', [])])
    under = unary_union([Polygon(q) for q in H['floors'][0]['footprint']] + [shapely.box(*q['rect']) for q in H['floors'][0].get('porches', [])]).buffer(.5)
    for x in np.linspace(min(X) + .4, max(X) - .4, 4):
        for z in np.linspace(min(Z) + .4, zz - .4, 6):
            if under.intersects(shapely.Point(x, z)): M.box(x - .36, gr, z - .36, x + .36, -1.1, z + .36, 'concrete', 'f1', skip='tb')
    for f in H.get('furniture', []) + (default_furniture(H) if H.get('default_furniture', True) else []):
        k = f.get('floor', 0); furniture(M, f, H['floors'][k]['level'], 'f%d' % (k + 1))
    cx, cz = (min(X) + max(X)) / 2, (min(Z) + zz) / 2; R = 72; M.quad((cx - R, gr, cz - R), (cx - R, gr, cz + R), (cx + R, gr, cz + R), (cx + R, gr, cz - R), 'ground', 'site', dens=.33)
    return M, (cx, cz, R)

# ---------------------------------------------------------------- light
ALB = {}
def atlas(M, dens):
    W = 4096; items = []
    for i, f in enumerate(M.F):
        n = f['n']
        if abs(n[1]) > .7: a, b = np.array([1., 0, 0]), np.array([0, 0, 1.]); 
        else: a = np.cross([0, 1., 0], n); a /= np.linalg.norm(a); b = np.cross(n, a)
        if abs(n[1]) > .7: b = np.cross(n, a); b /= np.linalg.norm(b); a = np.cross(b, n)
        U = f['p'] @ np.c_[a, b]; lo, hi = U.min(0), U.max(0); s = np.maximum(np.ceil((hi - lo) / (dens / f['dens'])), 1).astype(int)
        f.update(a=a, b=b, U=U, lo=lo, st=(hi - lo) / s, s=s, o=n * float(np.dot(n, f['p'][0]))); items.append((-(s[1] + 2), -(s[0] + 2), i))
    x = y = h = 0
    for mh, mw, i in sorted(items):
        w, hh = -mw, -mh
        if w > W: raise SystemExit('a face is too large for the light atlas: raise --density')
        if x + w > W: x, y, h = 0, y + h, 0
        M.F[i]['at'] = (x + 1, y + 1); x += w; h = max(h, hh)
    return W, y + h

G = {}
def init(M, W, Hh): G.update(M=M, W=W, H=Hh)
def gather_tris(M, groups):
    V, T, I = [], [], []; n = 0
    for i, f in enumerate(M.F):
        if f['grp'] not in groups or f['mat'] in ('glass', 'screen'): continue
        V.append(f['p']); t = np.array(f['tris']); T.append(t + n); I.append(np.full(len(t), i)); n += len(f['p'])
    return np.concatenate(V).astype(np.float32), np.concatenate(T).astype(np.int32), np.concatenate(I)

def texels(M, ids):
    P, N, A, B, K = [], [], [], [], []
    for i in ids:
        f = M.F[i]; w, h = f['s']; u, v = np.meshgrid((np.arange(w) + .5) * f['st'][0] + f['lo'][0], (np.arange(h) + .5) * f['st'][1] + f['lo'][1]); u, v = u.ravel(), v.ravel()
        if len(f['p']) > 4 or len(f['tris']) != 2:
            tri = f['U'][np.array(f['tris'])]; e = 1e-9; ins = np.zeros(len(u), bool); pad = max(f['st']) * .75
            pl = unary_union([Polygon(t).buffer(1e-6) for t in tri if abs(np.cross(np.r_[t[1] - t[0], 0], np.r_[t[2] - t[0], 0])[2]) > 1e-7]); ins = shapely.contains_xy(pl, u, v)
            if not ins.all():                                      # just outside the shape: use the nearest point on it
                near = shapely.contains_xy(pl.buffer(pad), u, v) & ~ins; inn = pl.buffer(-min(f['st']) * .3); inn = pl if inn.is_empty else inn
                if near.any(): q = shapely.get_coordinates(shapely.line_interpolate_point(inn.boundary, shapely.line_locate_point(inn.boundary, shapely.points(u[near], v[near])))); u[near], v[near] = q[:, 0], q[:, 1]
                ins |= near
        else: ins = np.ones(len(u), bool)
        x, y = np.meshgrid(np.arange(w) + f['at'][0], np.arange(h) + f['at'][1]); P.append((u[:, None] * f['a'] + v[:, None] * f['b'] + f['o'])[ins]); m = ins.sum()
        N.append(np.repeat(f['n'][None], m, 0)); A.append(np.repeat(f['a'][None], m, 0)); B.append(np.repeat(f['b'][None], m, 0)); K.append((y.ravel() * G['W'] + x.ravel())[ins])
    return [np.concatenate(q).astype(np.float32 if q is not K else np.int64) for q in (P, N, A, B, K)]

SUN_AZ, SUN_EL = 280., 42.
def sun_dir(az=SUN_AZ, el=SUN_EL):
    a, e = np.radians(az), np.radians(el); E, Nn = np.sin(a) * np.cos(e), np.cos(a) * np.cos(e); return np.array([-E, np.sin(e), Nn], np.float32)   # x = west, z = north
def sky(d):
    h = np.clip(d[:, 1], 0, 1)[:, None]; c = np.array([.86, .94, 1.04]) * (1 - h) + np.array([.55, .72, 1.0]) * h
    g = np.clip(d @ sun_dir(), 0, 1)[:, None]**6 * np.array([.5, .42, .3]); return np.where(d[:, 1:2] > -.02, c * .95 + g, np.array([.3, .3, .24]))

def work(a):
    ids, groups, spp, first, seed, tmp = a; M = G['M']; from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    if G.get('grp') != groups:
        V, T, I = gather_tris(M, groups); sc = rs.EmbreeScene(); TriangleMesh(sc, V[T]); G.update(grp=groups, sc=sc, I=I); F = M.F
        G['fa'] = np.array([f['a'] for f in F], np.float32); G['fb'] = np.array([f['b'] for f in F], np.float32); G['lo'] = np.array([f['lo'] for f in F]); G['st'] = np.array([f['st'] for f in F]); G['s'] = np.array([f['s'] for f in F]); G['at'] = np.array([f['at'] for f in F]); G['fn'] = np.array([f['n'] for f in F], np.float32); G['al'] = np.array([ALB[f['mat']] for f in F], np.float32); G['tw'] = np.array([f['two'] for f in F]); G['cl'] = np.array([f['mat'] == 'ceil' for f in F])
    r = np.random.default_rng(seed); P, N, A, B, K = texels(M, ids); m = len(P); E = np.zeros((m, 3), np.float32); L = None if first else np.load(tmp, mmap_mode='r'); O = P + N * .015
    s = sun_dir(); t1 = np.cross(s, [0, 1, 0]); t1 /= np.linalg.norm(t1); t2 = np.cross(s, t1); cos = np.clip(N @ s, 0, None); on = np.where(cos > 0)[0]
    if len(on):
        ns = 12; acc = np.zeros(len(on), np.float32)
        for j in range(ns):
            q, w = np.sqrt(r.random(len(on))) * .022, r.random(len(on)) * 6.2832; d = s + (q * np.cos(w))[:, None] * t1 + (q * np.sin(w))[:, None] * t2; jit = (r.random((len(on), 2)) - .5) * .09
            acc += G['sc'].run((O[on] + A[on] * jit[:, :1] + B[on] * jit[:, 1:]).astype(np.float32), d.astype(np.float32)) < 0
        E[on] += (acc / ns * cos[on])[:, None] * np.array([3.5, 3.12, 2.55], np.float32)
    ga = 2.399963; rot = r.random(m) * 6.2832; off = r.random(m)
    for j in range(spp):
        u = ((j + off) / spp); ph = j * ga + rot; q = np.sqrt(u); D = (q * np.cos(ph))[:, None] * A + (q * np.sin(ph))[:, None] * B + np.sqrt(1 - u)[:, None] * N; D = D.astype(np.float32)
        h = G['sc'].run(O.astype(np.float32), D, output=True); pr = h['primID']; miss = pr < 0; E[miss] += sky(D[miss]) / spp
        if L is not None:
            w = np.where(~miss)[0]; fi = G['I'][pr[w]]; X = O[w] + D[w] * h['tfar'][w][:, None]; ok = (np.einsum('ij,ij->i', D[w], G['fn'][fi]) < 0) | G['tw'][fi]
            uv = np.c_[np.einsum('ij,ij->i', X, G['fa'][fi]), np.einsum('ij,ij->i', X, G['fb'][fi])]; c = np.clip(((uv - G['lo'][fi]) / G['st'][fi]).astype(int), 0, G['s'][fi] - 1) + G['at'][fi]
            E[w[ok]] += (L[c[ok, 1], c[ok, 0]] * G['al'][fi[ok]]) / spp
        if 'roof' in groups:                                       # house closed: a soft ceiling light, as a photographer would add
            w = np.where(~miss)[0]; q = w[G['cl'][G['I'][pr[w]]]]; E[q] += np.array([.8, .77, .7], np.float32) / spp
    return K, E

def bake(M, W, Hh, groups, spp, procs, tmp, bounces=3):
    ids = [i for i, f in enumerate(M.F) if f['grp'] in groups]; size = np.array([np.prod(M.F[i]['s']) for i in ids]); cut = np.cumsum(size); nchunk = max(procs * 6, int(cut[-1] / 60000)); parts = [p for p in np.split(np.array(ids), np.searchsorted(cut, np.linspace(0, cut[-1], nchunk + 1)[1:-1])) if len(p)]
    L = np.zeros((Hh, W, 3), np.float32); have = np.zeros((Hh, W), np.float32)
    with Pool(procs, initializer=init, initargs=(M, W, Hh)) as pool:
        for b in range(bounces):
            if b: np.save(tmp, L)
            n = spp if b == bounces - 1 else max(16, spp // 3); new = np.zeros_like(L).reshape(-1, 3)
            for K, E in pool.imap_unordered(work, [(p, groups, n, b == 0, 1000 * b + i, tmp) for i, p in enumerate(parts)]): new[K] = E; have.reshape(-1)[K] = 1
            L = smooth(M, ids, new.reshape(Hh, W, 3), have)
    return L

def smooth(M, ids, L, have):
    """noise out, inside each face only; and one texel of the face's own light around it"""
    out = np.zeros_like(L)
    for i in ids:
        f = M.F[i]; (x, y), (w, h) = f['at'], f['s']; a, m = L[y:y + h, x:x + w], have[y:y + h, x:x + w]; a = np.pad(a, ((1, 1), (1, 1), (0, 0))); m = np.pad(m, 1); sg = 1.0 if f['mat'] != 'ground' else .8
        if max(w, h) > 2:
            q = cv2.GaussianBlur(m, (0, 0), sg)[..., None]; g = cv2.GaussianBlur(a, (0, 0), sg) / np.maximum(q, 1e-6); lum = lambda v: v.sum(-1, keepdims=True); e = np.abs(lum(a) - lum(g)) / (lum(g) + .02); k = np.clip((e - .35) / .3, 0, 1) * m[..., None]; a = np.where(q > 1e-4, g * (1 - k) + a * k, a); m = (q[..., 0] > 1e-4).astype(np.float32)
        for _ in range(4):
            if m.all(): break
            q = cv2.blur(m, (3, 3))[..., None]; g = cv2.blur(a * m[..., None], (3, 3)) / np.maximum(q, 1e-6); a = np.where(m[..., None] > 0, a, g); m = np.maximum(m, (q[..., 0] > 1e-6))
        out[y - 1:y + h + 1, x - 1:x + w + 1] = a
    return out

def encode(L): return (np.sqrt(np.clip(L / 6.0, 0, 1)) * 255 + .5).astype(np.uint8)[..., ::-1]

# ---------------------------------------------------------------- numbers on the floors
def areas(H):
    """square feet: from the plan's written sizes where it has them, else from the drawn outline"""
    k = 1 if H['units'] == 'ft' else 10.7639; out = []; tot = 0
    def size(s): a, b = s.replace('½', '.5').split("'"); return float(a) + float(b.strip('"') or 0) / 12
    for i, fl in enumerate(H['floors']):
        foot = unary_union([Polygon(p) for p in fl['footprint']]); por = unary_union([Polygon(r['poly']) for r in fl['rooms'] if r.get('porch')] or [Polygon()]); tot += foot.difference(por).area * k
        for r in fl['rooms']:
            if 'name' not in r: continue
            p = Polygon(r['poly']); c = r.get('label') or [p.centroid.x, p.centroid.y]; d = r.get('dims'); rect = abs(p.area - p.minimum_rotated_rectangle.area) < .5
            out.append(dict(floor=i, id=r['id'], name=r['name'], at=c, sqft=round(size(d[0]) * size(d[1])) if d and rect else round(p.area * k), dims=' × '.join(d) if d and rect else '', porch=bool(r.get('porch')), quiet=bool(r.get('quiet'))))
        for p in fl.get('porches', []):
            if p.get('name'): x0, z0, x1, z1 = p['rect']; out.append(dict(floor=i, id=p['id'], name=p['name'], at=[(x0 + x1) / 2, (z0 + z1) / 2], sqft=round((x1 - x0) * (z1 - z0) * k), dims='', porch=True, quiet=bool(p.get('quiet'))))
    return out, tot

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); ap.add_argument('house'); ap.add_argument('build'); ap.add_argument('--density', type=float, default=.095, help='feet per light texel'); ap.add_argument('--spp', type=int, default=64); ap.add_argument('--procs', type=int, default=3); ap.add_argument('--states', default='closed,upper,ground'); ap.add_argument('--no-light', action='store_true')
    o = ap.parse_args(); H = json.load(open(o.house)); os.makedirs(o.build, exist_ok=True); t0 = time.time()
    if not H.get('floors'): raise SystemExit('no floors in this json: nothing of the house to build, only photo_room.py applies')
    M, site = build(H); lib = textures.library(H.get('materials', {}))
    for k, (im, _, _) in lib.items(): cv2.imwrite(f'{o.build}/tex_{k}.jpg', im[..., ::-1], [1, 93]); ALB[k] = ((im.reshape(-1, 3).mean(0) / 255)**2.2).astype(np.float32)
    ALB['ground'] = np.array([.2, .19, .12], np.float32); W, Hh = atlas(M, o.density); print(f'{len(M.F)} faces, light atlas {W}x{Hh}')
    V, N, UV, LM, idx = [], [], [], [], {}; n = 0
    for f in M.F:
        _, su, sv = lib.get(f['mat'], (0, 1, 1)); U = f['U'][:, ::-1] if f['rot'] else f['U']; lm = ((f['U'] - f['lo']) / f['st'] + f['at']) / [W, Hh]
        V.append(f['p']); N.append(np.repeat(f['n'][None], len(f['p']), 0)); UV.append(U / [su, sv]); LM.append(lm); idx.setdefault(f"{f['grp']}|{f['mat']}", []).append(np.array(f['tris']) + n); n += len(f['p'])
    parts = []; allidx = []; k = 0
    for key, v in idx.items(): v = np.concatenate(v).ravel(); g, m = key.split('|'); parts.append(dict(group=g, mat=m, start=int(k), count=len(v))); k += len(v); allidx.append(v)
    with open(f'{o.build}/house.bin', 'wb') as fh:
        for a, t in ((V, np.float32), (N, np.float32), (UV, np.float32), (LM, np.float32)): fh.write(np.concatenate(a).astype(t).tobytes())
        fh.write(np.concatenate(allidx).astype(np.uint32).tobytes())
    ar, tot = areas(H); json.dump(dict(verts=int(n), indices=int(k), parts=parts, atlas=[W, Hh], labels=ar, total=round(tot / 10) * 10 if ar else None, site=site, ground=H['ground'], geo=H['geo'], levels=[f['level'] for f in H['floors']], sun=sun_dir().tolist(), title=H['title'], place=H['place']), open(f'{o.build}/house.json', 'w'), default=float)
    if not o.no_light:
        for s in o.states.split(','):
            L = bake(M, W, Hh, STATES[s], o.spp, o.procs, f'{o.build}/_l.npy'); g = next(f for f in M.F if f['mat'] == 'ground'); (gx, gy), (gw, gh) = g['at'], g['s']; J = json.load(open(f'{o.build}/house.json')); J['open'] = np.median(L[gy:gy + max(2, gh // 20), gx:gx + gw].reshape(-1, 3), 0).tolist(); json.dump(J, open(f'{o.build}/house.json', 'w')); cv2.imwrite(f'{o.build}/lm_{s}.png', encode(L), [16, 1]); print(s, f'{time.time() - t0:.0f} s', flush=True)
        if os.path.exists(f'{o.build}/_l.npy'): os.remove(f'{o.build}/_l.npy')
    for a in ar: print(a['name'], a['sqft'], a['dims'])
    print('indoors', round(tot))
if __name__ == '__main__': main()
