"""Off by default (be_order.py / nl_order.py --buildings): measured height for the buildings around a parcel (Flanders, the Netherlands); trees stay a trial.

usage: python3 relief3d.py <workDir> --region be|nl [--radius 1500] [--no-gate]
       then render scene_v2.html with &h3d=1 (add &aa=1: roof edges need it)

<workDir>/build is a finished scene (prep.py). Height = surface model (DSM: roofs, crowns) minus terrain model (DTM),
both measured by laser; footprints come from the GRB (Flanders) or the BAG (Netherlands). Nothing is guessed: a building
the surface model does not know (built after the laser flight) stays flat. Writes build/relief3d.bin, relief3d.json and
relief3d_ao.png; without them, or without &h3d=1, the film is exactly what it was.
"""
import argparse, json, math, os, sys, time
import numpy as np
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
MIN_TREE = 2.5          # m: lower growth stays flat (the photo shows it well enough)
MIN_BUILDING = 2.0      # m: under this the surface model saw no building (new since the flight, or demolished)
MAX_TREE = 45.0         # m: higher cells are masts, birds or errors
WOOD_HALF_WIDTH = 8.0    # m: narrower growth (one tree, a row, a hedge) stays flat, see clean_canopy()


# =================================================================== pure: height logic (test_relief3d.py)
def height_above_ground(dsm, dtm):
    """DSM minus DTM, never negative. Ground missing under buildings or water is filled from the nearest measured cell;
    a cell without a surface value has no height."""
    g = np.array(dtm, np.float32)
    bad = ~np.isfinite(g)
    if bad.all():
        raise ValueError('no terrain values')
    if bad.any():
        g = g[tuple(ndi.distance_transform_edt(bad, return_distances=False, return_indices=True))]
    h = np.array(dsm, np.float32) - g
    return np.clip(np.where(np.isfinite(h), h, 0), 0, None)


def opened(mask, r):
    """Binary opening with a disc of radius r cells (by distances: fast for a wide disc)."""
    core = ndi.distance_transform_edt(np.pad(mask, 1))[1:-1, 1:-1] > r
    return ndi.distance_transform_edt(~core) <= r if core.any() else np.zeros_like(mask)


def clean_canopy(h, blocked, cell=1.0, min_h=MIN_TREE, half_width=WOOD_HALF_WIDTH):
    """The crowns as the laser measured them, cleaned: buildings, roads and water out, spikes (masts, wires, birds)
    out, the gaps of bare winter crowns closed, a light smoothing. Woods only: a single tree or a row stays flat, because
    the laser flight is years older than the photo and one tree that has gone since, or whose photo is mostly the lawn
    under it, stands there as a green pyramid. The renderer never stretches the photo over this surface: it draws the
    crowns as thin horizontal slices (scene_v2.html)."""
    c = np.where(blocked | (h > MAX_TREE), 0, h)
    c = ndi.grey_opening(c, size=max(2, int(round(2 / cell))))                 # wires and single returns
    c = ndi.grey_closing(c, size=max(3, int(round(3 / cell))))                 # a bare crown is mostly gaps
    c = ndi.median_filter(np.where(blocked, 0, c), size=3)
    body = ndi.binary_closing(c >= min_h, iterations=max(1, int(round(2 / cell)))) & ~blocked
    wood = opened(body, half_width / cell)
    wood = ndi.binary_dilation(wood, iterations=max(1, int(round(3 / cell)))) & (c >= min_h)      # the outer crowns belong to it
    return ndi.gaussian_filter(np.where(wood, c, 0), 0.8 / cell).astype(np.float32)


def looks_like_open_ground(rgb, cell):
    """Where the photo shows even grass or a crop, there are no trees any more, whatever the older laser flight says."""
    x = rgb.astype(np.float32) / 255
    y = x.mean(-1)
    n = max(3, int(round(5 / cell)))
    m = ndi.uniform_filter(y, n); sd = np.sqrt(np.clip(ndi.uniform_filter(y * y, n) - m * m, 0, None))
    green = ndi.uniform_filter(x[..., 1] - np.maximum(x[..., 0], x[..., 2]), n)
    return (green > 0.06) & (sd < 0.055) & (m > 0.22)


def axes(poly):
    """Unit vector along the long side of the smallest rectangle around the footprint, the one across, and its centre."""
    r = poly.minimum_rotated_rectangle
    p = np.array(r.exterior.coords)[:4]
    a, b = p[1] - p[0], p[2] - p[1]
    u = a if np.hypot(*a) >= np.hypot(*b) else b
    u = u / max(np.hypot(*u), 1e-9)
    return u, np.array([-u[1], u[0]]), p.mean(0)


def fit_roof(pts, z, poly):
    """A clean roof through the surface cells of one building: flat, one slope, or a gable (ridge along or across).
    Returns {'kind', 'at': f(points) -> height, 'ridge': (axis, offset) or None, 'err'}; kind 'measured' when no simple
    shape fits within 0.45 m, and the caller then follows the measured surface itself."""
    u, v, c = axes(poly)
    q = pts - c
    best = None

    def robust(A):
        w = np.ones(len(z)); s = None
        for _ in range(6):
            s = np.linalg.lstsq(A * w[:, None], z * w, rcond=None)[0]
            r = np.abs(A @ s - z)
            w = 1 / np.sqrt(np.maximum(r, 0.1))
        return s, float(np.mean(np.minimum(np.abs(A @ s - z), 1.5)))

    def offer(kind, err, cost, at, ridge=None):
        nonlocal best
        if best is None or err + cost < best['err'] + best['cost']:
            best = {'kind': kind, 'err': err, 'cost': cost, 'at': at, 'ridge': ridge}
    med = float(np.median(z))
    offer('flat', float(np.mean(np.minimum(np.abs(z - med), 1.5))), 0.0, lambda p: np.full(len(p), med))
    if len(z) >= 12:
        s, e = robust(np.column_stack([np.ones(len(z)), q @ u, q @ v]))
        if np.hypot(s[1], s[2]) < 1.2:
            offer('slope', e, 0.06, lambda p, s=s: s[0] + (p - c) @ u * s[1] + (p - c) @ v * s[2])
        for ax in (v, u):
            t = q @ ax
            lo, hi = np.percentile(t, [2, 98])
            for o in np.linspace(lo + 0.3 * (hi - lo), hi - 0.3 * (hi - lo), 9):
                s, e = robust(np.column_stack([np.ones(len(z)), -np.abs(t - o)]))
                if 0.15 < s[1] < 2.2:
                    offer('gable', e, 0.10, lambda p, s=s, ax=ax, o=o: s[0] - s[1] * np.abs((p - c) @ ax - o), (ax, float(o) + float(c @ ax)))
    if best['err'] > 0.45:
        best = dict(best, kind='measured', ridge=None)
    return best


def building_height_ok(z, area=1e9):
    """The laser saw a building here: high enough, and not a crown hanging over a shed (a small footprint that is far
    higher than it is wide)."""
    return len(z) >= 4 and float(np.percentile(z, 75)) >= MIN_BUILDING and float(np.median(z)) <= 3.5 + 0.8 * math.sqrt(area)


# =================================================================== geometry
def under_trees(z, around):
    """A roof among crowns as high as itself: the photo shows the trees there, not the roof, so it stays flat."""
    return len(z) > 0 and len(around) > 0 and float(np.median(around)) >= max(MIN_TREE, 0.8 * float(np.median(z)))


def outline_fits_laser(z, around):
    """For a footprint registered after the laser flight (often an old shed, entered late): the flight must have seen
    a building with exactly this outline, high inside and open ground around it. Otherwise the height belongs to
    whatever stood there before, and the building stays flat."""
    return float(np.mean(z > 0.7 * MIN_BUILDING)) >= 0.85 and (len(around) == 0 or float(np.mean(around > 0.7 * MIN_BUILDING)) <= 0.3)


def split_ridge(poly, ridge):
    from shapely.geometry import LineString
    from shapely.ops import split
    if ridge is None:
        return [poly]
    ax, o = ridge
    d = np.array([-ax[1], ax[0]]); m = ax * o; c = np.array([poly.centroid.x, poly.centroid.y]); m = m + d * ((c - m) @ d)
    return [g for g in split(poly, LineString([m - d * 500, m + d * 500])).geoms if g.area > 0.05]


def triangles(poly):
    import shapely
    return np.array([np.array(t.exterior.coords)[:3] for t in shapely.constrained_delaunay_triangles(poly).geoms]).reshape(-1, 3, 2)


def roof_and_walls(poly, roof, base):
    """Triangles (n, 3, [x, y, z]) of the roof and quads as triangles of the walls, z above the datum of `base`.
    `roof` gives the absolute roof height at points; walls run from the roof edge down to `base`."""
    from shapely.geometry.polygon import orient
    import shapely
    tri = []
    if roof['kind'] == 'measured':
        from scipy.spatial import Delaunay
        ring = np.array(shapely.segmentize(poly, 1.5).exterior.coords)[:-1]
        x0, y0, x1, y1 = poly.bounds
        X, Y = np.meshgrid(np.arange(x0 + .5, x1, 1.25), np.arange(y0 + .5, y1, 1.25))
        inn = np.column_stack([X.ravel(), Y.ravel()])
        inn = inn[shapely.contains_xy(poly.buffer(-0.5), inn[:, 0], inn[:, 1])]
        P = np.vstack([ring, inn])
        t = P[Delaunay(P).simplices]
        cc = t.mean(1)
        tri = t[shapely.contains_xy(poly, cc[:, 0], cc[:, 1])]
    else:
        tri = np.concatenate([triangles(p) for p in split_ridge(poly, roof['ridge'])])
    z = roof['at'](tri.reshape(-1, 2)).reshape(-1, 3, 1)
    top = np.concatenate([tri, np.maximum(z, base + 0.5)], 2)
    ring = np.array(orient(poly).exterior.coords)
    pts = [ring[0]]
    for a, b in zip(ring[:-1], ring[1:]):            # extra wall points at the ridge and along a measured edge
        cut = []
        if roof['ridge'] is not None:
            ax, o = roof['ridge']; da, db = a @ ax - o, b @ ax - o
            if da * db < 0:
                cut = [da / (da - db)]
        elif roof['kind'] == 'measured':
            n = max(1, int(np.hypot(*(b - a)) / 1.5)); cut = [i / n for i in range(1, n)]
        pts += [a + (b - a) * t for t in cut] + [b]
    pts = np.array(pts)
    zt = np.maximum(roof['at'](pts), base + 0.5)
    a, b, za, zb = pts[:-1], pts[1:], zt[:-1, None], zt[1:, None]
    lo = np.full_like(za, base)
    A, B, C, D = np.hstack([a, lo]), np.hstack([b, lo]), np.hstack([b, zb]), np.hstack([a, za])
    wall = np.concatenate([np.stack([A, B, C], 1), np.stack([A, C, D], 1)])
    return top.astype(np.float32), wall.astype(np.float32)


# =================================================================== data
def fetch_be(cx, cy, half):
    import be_flanders as be
    from rasterio.io import MemoryFile
    x0, y0, n, ch = math.floor(cx - half), math.floor(cy - half), int(2 * half), 1000

    def cover(cov):
        out = np.full((n, n), np.nan, np.float32)
        for j in range(0, n, ch):
            for i in range(0, n, ch):
                w, h = min(ch, n - i), min(ch, n - j)
                b = be.http(be.GEO + f'DHMV/wcs?service=WCS&version=2.0.1&request=GetCoverage&coverageId={cov}&format=image/tiff'
                            f'&subset=x({x0 + i},{x0 + i + w})&subset=y({y0 + n - j - h},{y0 + n - j})', timeout=240)
                with MemoryFile(be.tiff_from_multipart(b)) as m, m.open() as s:
                    a = s.read(1).astype(np.float32)
                a[(a < -500) | (a > 1000)] = np.nan
                out[j:j + h, i:i + w] = a
        return out
    foot = [(g, int(str(p.get('BEGINDATUM') or '')[:4] or 0) or None) for p, g in be.wfs(be.GEO + 'GRB/wfs', 'GRB:GBG', (x0, y0, x0 + n, y0 + n), limit=20000)]
    open_ = [g for l in ('GRB:WBN', 'GRB:WTZ', 'GRB:SBN') for _, g in be.wfs(be.GEO + 'GRB/wfs', l, (x0, y0, x0 + n, y0 + n), limit=20000)]
    return cover('DHMVII_DSM_1m'), cover('DHMVII_DTM_1m'), x0, y0 + n, foot, open_, 2015, 'DHM Vlaanderen II (1 m laser, 2013-2015), GRB'


def fetch_nl(cx, cy, half):
    import nl_pdok as nl
    x0, y0, n, ch = math.floor(cx - half), math.floor(cy - half), int(2 * half), 1000

    def cover(cov):
        out = np.full((n, n), np.nan, np.float32)
        for j in range(0, n, ch):
            for i in range(0, n, ch):
                w, h = min(ch, n - i), min(ch, n - j)
                out[j:j + h, i:i + w] = nl.ahn_window(cov, (x0 + i, y0 + n - j - h, x0 + i + w, y0 + n - j), 1.0)
        return out
    foot = [(g, int(p.get('bouwjaar') or 0) or None) for p, g in nl.items('kadaster/bag/ogc/v2', 'pand', (x0, y0, x0 + n, y0 + n), limit=20000)]
    open_ = [g for l in ('wegdeel', 'waterdeel') for p, g in nl.items('lv/bgt/ogc/v1', l, (x0, y0, x0 + n, y0 + n), limit=20000) if not p.get('eind_registratie')]
    return cover('dsm_05m'), cover('dtm_05m'), x0, y0 + n, foot, open_, 2022, 'AHN (laser, 0.5 m), BAG'


# the credit of a film with raised buildings: where the heights come from and when they were flown (AHN: the WCS says version 4, 2020-2022)
CREDIT = {'be': 'Building heights: DHM Vlaanderen II, laser flights 2013–2015; newer buildings stay flat',
          'nl': 'Building heights: AHN4, laser flights 2020–2022; newer buildings stay flat'}
CREDIT_NL = {'be': 'Gebouwhoogtes: DHM Vlaanderen II, laservluchten 2013–2015; nieuwere gebouwen blijven vlak',
             'nl': 'Gebouwhoogtes: AHN4, laservluchten 2020–2022; nieuwere gebouwen blijven vlak'}
REGION = {'be': (31370, fetch_be), 'nl': (28992, fetch_nl)}


class Ground:
    """The film's own terrain mesh (mesh.bin): everything raised stands on exactly that surface."""
    def __init__(self, path):
        with open(path, 'rb') as f:
            nx, ny = np.fromfile(f, np.int32, 2)
            self.xs, self.ys = np.fromfile(f, np.float32, nx), np.fromfile(f, np.float32, ny)
            self.h = np.fromfile(f, np.float32, nx * ny).reshape(ny, nx)

    def at(self, x, y):
        i = np.interp(x, self.xs, np.arange(len(self.xs))); j = np.interp(y, self.ys, np.arange(len(self.ys)))
        return ndi.map_coordinates(self.h, [j, i], order=1, mode='nearest')


class Photo:
    """The film's own textures, to read tones from (sRGB 0-255)."""
    def __init__(self, build, sc):
        from PIL import Image
        Image.MAX_IMAGE_PIXELS = None
        self.lv = [(sc['levels'][i]['half'], np.asarray(Image.open(f'{build}/tex{i}.jpg').convert('RGB'))) for i in (2, 1)]

    def at(self, x, y):
        out = None
        for half, a in reversed(self.lv):
            n = a.shape[0]
            c = np.clip(((x + half) / (2 * half) * n).astype(int), 0, n - 1); r = np.clip(((half - y) / (2 * half) * n).astype(int), 0, n - 1)
            v = a[r, c]
            inside = (np.maximum(np.abs(x), np.abs(y)) < half * 0.97)[..., None]
            out = v if out is None else np.where(inside, v, out)
        return out


def wall_tone(rgb):
    """A plain muted wall colour from the photo around the building: the lit half of the ring, mostly grey, mid-dark."""
    if len(rgb) < 4:
        rgb = np.array([[120, 112, 104]])
    x = rgb.astype(np.float32) / 255
    y = x.mean(1)
    c = np.median(x[y >= np.median(y)], 0)
    g = c.mean()
    c = g + (c - g) * 0.35 + np.array([0.02, 0.0, -0.02])
    c *= float(np.clip(g, 0.34, 0.56)) / max(g, 1e-3)
    return np.clip(c, 0, 1)


def build(work, region, radius=1500.0, gate=True, log=print):
    from pyproj import Transformer
    import shapely
    from rasterio.features import rasterize
    from rasterio.transform import from_origin
    from PIL import Image
    t0 = time.time()
    b = os.path.join(work, 'build'); sc = json.load(open(f'{b}/scene.json'))
    epsg, fetch = REGION[region]
    CX, CY = sc['center_utm']
    fwd = Transformer.from_crs(sc['epsg'], epsg, always_xy=True); inv = Transformer.from_crs(epsg, sc['epsg'], always_xy=True)
    c = fwd.transform(CX, CY)
    dsm, dtm, X0, Y1, foot, open_, flown, source = fetch(*c, radius * 1.06 + 20)
    h_raw = height_above_ground(dsm, dtm); del dtm, dsm
    t_fetch = time.time() - t0
    # onto the film's grid (1 m, north-up in UTM)
    n = int(2 * radius); ax = np.arange(n) - radius + 0.5
    GX, GY = np.meshgrid(ax, -ax)
    E, N = fwd.transform(GX + CX, GY + CY)
    H = ndi.map_coordinates(h_raw, [Y1 - N - 0.5, E - X0 - 0.5], order=1, mode='nearest').astype(np.float32); del E, N, h_raw
    ground, photo = Ground(f'{b}/mesh.bin'), Photo(b, sc)
    tr = from_origin(-radius, radius, 1, 1)
    polys = []
    local = lambda g: shapely.transform(shapely.force_2d(g), lambda a: np.column_stack(inv.transform(a[:, 0], a[:, 1])) - [CX, CY])
    for g, year in ((local(g), y) for g, y in foot):
        for p in getattr(g, 'geoms', [g]):
            if p.geom_type == 'Polygon' and p.is_valid and p.area > 6 and max(np.abs(p.bounds)) < radius - 30:
                polys.append((shapely.simplify(shapely.Polygon(p.exterior), 0.12), year))
    bmask = rasterize([(p.buffer(1.4), 1) for p, _ in polys], out_shape=(n, n), transform=tr, all_touched=True).astype(bool) if polys else np.zeros((n, n), bool)
    bmask0 = bmask.copy()
    if open_:                                    # no crowns over roads, railways and water: the photo shows those
        bmask |= rasterize([(local(g).buffer(1.0), 1) for g in open_ if g.area > 1], out_shape=(n, n), transform=tr).astype(bool)
    can = clean_canopy(H, bmask)
    if gate:
        og = ndi.binary_opening(looks_like_open_ground(photo.at(GX, GY), 1.0), iterations=2)
        gone = float((og & (can > MIN_TREE)).sum())
        can = ndi.gaussian_filter(np.where(og, 0, can), 0.6)
    else:
        gone = 0.0
    edge = np.clip((radius - 20 - np.maximum(np.abs(GX), np.abs(GY))) / 200, 0, 1)
    can *= edge
    # canopy cells: fine near the parcel, coarser further out
    near = min(620.0, radius)
    parts = {'v': [], 'n': [], 'i': []}; nv = 0; chunks = []
    gy, gx = np.gradient(can); gy = -gy
    TILE = 150
    for step, keep in ((1.5, lambda x, y: max(abs(x), abs(y)) < near), (3.0, lambda x, y: max(abs(x), abs(y)) >= near)):
        k = int(radius // TILE) + 1
        for tj in range(-k, k):
            for ti in range(-k, k):
                x0, y0 = ti * TILE, tj * TILE
                if not keep(x0 + TILE / 2, y0 + TILE / 2):
                    continue
                a = np.arange(0, TILE + 0.01, step)
                X, Y = np.meshgrid(x0 + a, y0 + a)
                rc = [radius - Y - 0.5, X + radius - 0.5]
                hh = ndi.map_coordinates(can, rc, order=1, mode='constant')
                if hh.max() < 0.5:
                    continue
                m = len(a); q = np.arange(m * m).reshape(m, m)
                cell = np.maximum.reduce([hh[:-1, :-1], hh[1:, :-1], hh[:-1, 1:], hh[1:, 1:]]) > 0.1
                A, B, C, D = q[:-1, :-1][cell], q[:-1, 1:][cell], q[1:, :-1][cell], q[1:, 1:][cell]
                idx = np.stack([A, B, C, B, D, C], 1).ravel()
                used, idx = np.unique(idx, return_inverse=True)
                X, Y, hh = X.ravel()[used], Y.ravel()[used], hh.ravel()[used]
                sx = ndi.map_coordinates(gx, [radius - Y - 0.5, X + radius - 0.5], order=1); sy = ndi.map_coordinates(gy, [radius - Y - 0.5, X + radius - 0.5], order=1)
                parts['v'].append(np.column_stack([X, ground.at(X, Y), -Y, hh])); ln = np.sqrt(sx ** 2 + sy ** 2 + 1)
                parts['n'].append(np.column_stack([-sx / ln, 1 / ln, sy / ln]))
                parts['i'].append(idx); chunks.append([nv, len(used), len(idx)]); nv += len(used)
    # buildings
    up, roofs, walls, wn, wc = [], [], [], [], []
    stats = {'footprints': len(polys), 'raised': 0, 'flat': 0, 'slope': 0, 'gable': 0, 'measured': 0, 'no_height': 0, 'newer': 0, 'under_trees': 0}
    Hm = ndi.median_filter(H, size=3)
    for p, year in polys:
        x0, y0, x1, y1 = p.bounds
        c0, c1, r0, r1 = int(x0 + radius), int(x1 + radius) + 1, int(radius - y1), int(radius - y0) + 1
        xx, yy = GX[r0:r1, c0:c1], GY[r0:r1, c0:c1]
        inner = p.buffer(-0.8) if p.buffer(-0.8).area > 8 else p.buffer(-0.3)
        ins = shapely.contains_xy(inner, xx, yy)
        z = H[r0:r1, c0:c1][ins]
        if not building_height_ok(z, p.area):
            stats['no_height'] += 1; continue
        rr0, rr1, cc0, cc1 = max(r0 - 5, 0), r1 + 5, max(c0 - 5, 0), c1 + 5
        ringm = shapely.contains_xy(p.buffer(5), GX[rr0:rr1, cc0:cc1], GY[rr0:rr1, cc0:cc1]) & ~bmask0[rr0:rr1, cc0:cc1]
        if under_trees(z, H[rr0:rr1, cc0:cc1][ringm]):
            stats['under_trees'] += 1; continue
        if year is not None and year > flown and not outline_fits_laser(z, H[rr0:rr1, cc0:cc1][ringm]):
            stats['newer'] += 1; continue
        pts = np.column_stack([xx[ins], yy[ins]])
        ok = z > 0.5 * np.median(z) if np.median(z) > 1 else z > 0
        roof = fit_roof(pts[ok], z[ok], p)
        if roof['err'] > 0.9 and p.area < 200:       # a small footprint whose surface is no roof at all: crowns over it
            stats['under_trees'] += 1; continue
        g0 = float(np.median(ground.at(pts[:, 0], pts[:, 1])))
        if roof['kind'] == 'measured':              # the measured surface, its rim taken from just inside the walls
            loc = Hm[r0:r1, c0:c1]
            idx = ndi.distance_transform_edt(~ins, return_distances=False, return_indices=True)
            m50 = float(np.median(z)); fill = ndi.gaussian_filter(np.clip(loc[tuple(idx)], 0.4 * m50, 1.8 * m50), 0.6)      # a crown over the roof, a courtyard: held near the roof
            f = lambda P, fill=fill, r0=r0, c0=c0: ndi.map_coordinates(fill, [radius - P[:, 1] - 0.5 - r0, P[:, 0] + radius - 0.5 - c0], order=1, mode='nearest')
        else:
            f = roof['at']
        roof = dict(roof, at=lambda P, f=f: f(P) + g0)
        out = p.buffer(0.25, join_style='mitre')     # roofs reach a little over the wall line the cadastre draws
        if out.geom_type != 'Polygon':
            out = p
        rp = np.array(out.exterior.coords)
        base = float(ground.at(rp[:, 0], rp[:, 1]).min()) - 0.4
        try:
            top, wall = roof_and_walls(out, roof, base)
        except Exception as e:
            log('roof failed', e); continue
        up.append(p); stats['raised'] += 1; stats[roof['kind']] += 1
        T = top.reshape(-1, 3)
        roofs.append(np.column_stack([T[:, 0], T[:, 2], -T[:, 1], T[:, 2] - ground.at(T[:, 0], T[:, 1])]))
        ang = np.linspace(0, 1, 60)
        rx = np.concatenate([[q.x for q in (out.buffer(d).exterior.interpolate(t, normalized=True) for t in ang)] for d in (1.0, 2.0)])
        ry = np.concatenate([[q.y for q in (out.buffer(d).exterior.interpolate(t, normalized=True) for t in ang)] for d in (1.0, 2.0)])
        tone = wall_tone(photo.at(rx, ry))
        Wl = wall.reshape(-1, 3)
        e = wall[:, 1, :2] - wall[:, 0, :2]; e2 = wall[:, 2, :2] - wall[:, 0, :2]
        e = np.where((np.hypot(*e.T) > np.hypot(*e2.T))[:, None], e, e2); L = np.maximum(np.hypot(*e.T), 1e-6)
        nn = np.column_stack([e[:, 1] / L, np.zeros(len(L)), e[:, 0] / L])
        hg = Wl[:, 2] - ground.at(Wl[:, 0], Wl[:, 1])
        walls.append(np.column_stack([Wl[:, 0], Wl[:, 2], -Wl[:, 1], hg])); wn.append(np.repeat(nn, 3, 0)); wc.append(np.tile(tone, (len(Wl), 1)))
    cat = lambda a, w: np.concatenate(a).astype(np.float32) if a else np.zeros((0, w), np.float32)
    blocks = {'canopy_v': cat(parts['v'], 4), 'canopy_n': cat(parts['n'], 3), 'canopy_i': np.concatenate(parts['i']).astype(np.uint32) if parts['i'] else np.zeros(0, np.uint32),
              'roof_v': cat(roofs, 4), 'wall_v': cat(walls, 4), 'wall_n': cat(wn, 3), 'wall_c': cat(wc, 3)}
    head, off = {}, 0
    with open(f'{b}/relief3d.bin', 'wb') as f:
        for k, a in blocks.items():
            f.write(a.tobytes()); head[k] = [off, int(a.size)]; off += a.nbytes
    # very soft contact darkening at the wall feet, on the ground only
    solid = rasterize([(p, 1) for p in up], out_shape=(n, n), transform=tr).astype(np.float32) if up else np.zeros((n, n), np.float32)
    ao = np.clip(ndi.gaussian_filter(solid, 1.6) * 1.6, 0, 1)
    Image.fromarray((ao * 255).astype(np.uint8)).save(f'{b}/relief3d_ao.png')
    meta = {'half': radius, 'blocks': head, 'chunks': chunks, 'source': source, 'stats': stats, 'canopy_ha': round(float((can > MIN_TREE).sum()) / 1e4, 2),
            'canopy_dropped_ha': round(gone / 1e4, 2), 'canopy_p95_m': round(float(np.percentile(can[can > MIN_TREE], 95)), 1) if (can > MIN_TREE).any() else 0,
            'seconds': {'fetch': round(t_fetch, 1), 'total': round(time.time() - t0, 1)}}
    json.dump(meta, open(f'{b}/relief3d.json', 'w'))
    log({k: v for k, v in meta.items() if k not in ('chunks', 'blocks')}, 'MB', round(off / 1e6, 1))
    return meta


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('work'); ap.add_argument('--region', choices=list(REGION), required=True)
    ap.add_argument('--radius', type=float, default=1500.0); ap.add_argument('--no-gate', action='store_true', help='keep canopy where the photo shows open grass')
    a = ap.parse_args()
    build(os.path.abspath(a.work), a.region, a.radius, not a.no_gate)


if __name__ == '__main__':
    main()
