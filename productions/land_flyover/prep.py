"""Build the 3D scene data for one parcel order (generic, any Texas parcel).

usage: python3 prep.py <order.json> <rawDir> <buildDir>

order.json (written by make_order.py) holds the parcel outline (WGS84), the UTM EPSG, the imagery tiles already
downloaded into <rawDir>/img (fine) and <rawDir>/img_outer (outer), the 1 m lidar COG URLs and the 10 m DEM URLs,
and the mode ("full" or "preview"). Outputs in <buildDir>: tex0/1/2.jpg, mesh.bin, scene.json (geometry, levels,
camera scale, elevation range, slope, DEM source) and the two PDF maps (sheet_map.jpg, sheet_slope.png).
Local frame: metres in UTM, origin at the parcel centroid, x east, y north.
"""
import glob, json, math, os, sys
os.environ.setdefault('GDAL_NUM_THREADS', 'ALL_CPUS'); os.environ.setdefault('OPJ_NUM_THREADS', 'ALL_CPUS')
import numpy as np
import rasterio
import geopandas as gpd
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_origin, Affine
from rasterio.windows import from_bounds
from scipy.ndimage import gaussian_filter, map_coordinates, label, zoom
from shapely.geometry import shape, Polygon, box
from PIL import Image, ImageDraw
from concurrent.futures import ProcessPoolExecutor
from crs_fix import true_crs

ORDER, RAW, BUILD = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(BUILD, exist_ok=True)
O = json.load(open(ORDER))
EPSG = O['epsg']
UTM = f'EPSG:{EPSG}'
poly = gpd.GeoSeries([shape(O['poly_ll'])], crs=4326).to_crs(EPSG).iloc[0]
if poly.geom_type == 'MultiPolygon':
    poly = max(poly.geoms, key=lambda g: g.area)
poly = Polygon(poly.exterior)  # holes are ignored for the outline
CX, CY = poly.centroid.x, poly.centroid.y
RP = max(math.hypot(x - CX, y - CY) for x, y in poly.exterior.coords)  # parcel radius from its centroid
PREVIEW = O.get('mode') == 'preview'

L2 = max(620.0, 1.9 * RP)
L1 = max(1500.0, 4.5 * RP)
OUTER = (L1 * 1.8) if PREVIEW else max(6400.0, 10 * RP)
LEVELS = [(OUTER, 2048 if PREVIEW else 4096), (L1, 2048 if PREVIEW else 4096), (L2, 4096)]


def finest_px():
    """A small lot (a home) is filmed from close by: when the imagery is fine enough (6 in), the near level gets
    8192 px instead of 4096, so the house and street are not shown from a texture twice as coarse as the photo."""
    tiles = sorted(glob.glob(f'{RAW}/img/*.jp2'))
    if not tiles:
        return 4096, None
    with rasterio.open(tiles[0]) as s:
        crs = true_crs(s.crs)
        src_m = s.res[0] * (crs.linear_units_factor[1] if crs.is_projected else 1.0)
    return (8192 if src_m <= 0.55 * (2 * L2 / 4096) else 4096), src_m


L2PX, SRC_M = finest_px()
LEVELS[2] = (L2, L2PX)


def log(*a):
    print('[prep]', *a, flush=True)


def tile_into_levels(f, levels, dsts, wsums, locks):
    """Decode one tile once per distinct decimation and warp it into every level it touches.
    JPEG2000 resolution levels make decimated reads cheap; the finest level is the only full-resolution read."""
    with rasterio.open(f) as s:
        crs = true_crs(s.crs)   # some collections mis-declare their unit (crs_fix.py)
        unit = crs.linear_units_factor[1] if crs.is_projected else 1.0
        src_m = s.res[0] * unit
        tb = gpd.GeoSeries([box(*s.bounds)], crs=crs).to_crs(UTM).iloc[0]
        cache = {}
        for lvl, (half, px) in enumerate(levels):
            if not tb.intersects(box(CX - half, CY - half, CX + half, CY + half)):
                continue
            res = 2 * half / px
            fac = 2 ** max(0, int(math.floor(math.log2(max(res / src_m, 1)))))
            if fac not in cache:
                h, w = max(1, s.height // fac), max(1, s.width // fac)
                a = s.read([1, 2, 3], out_shape=(3, h, w), resampling=Resampling.average)   # uint8: a 6 in tile is 440 MB, as float32 1.7 GB
                cache[fac] = (a, s.transform * Affine.scale(s.width / w, s.height / h))
            a, st = cache[fac]
            # warp only into the part of the level this tile covers (a full 8192 px canvas per tile does not fit in memory)
            bx0, by0, bx1, by1 = tb.bounds
            c0 = max(0, int(math.floor((bx0 - (CX - half)) / res)) - 2); c1 = min(px, int(math.ceil((bx1 - (CX - half)) / res)) + 2)
            r0 = max(0, int(math.floor(((CY + half) - by1) / res)) - 2); r1 = min(px, int(math.ceil(((CY + half) - by0) / res)) + 2)
            if c1 <= c0 or r1 <= r0:
                continue
            dt = from_origin(CX - half + c0 * res, CY + half - r0 * res, res, res)
            tmp = np.zeros((3, r1 - r0, c1 - c0), np.uint8)
            valid = np.zeros((r1 - r0, c1 - c0), np.float32)
            rs = Resampling.average if fac * src_m < res * 0.75 else Resampling.bilinear
            reproject(a, tmp, src_transform=st, src_crs=crs, dst_transform=dt, dst_crs=UTM, resampling=rs, dst_nodata=0, num_threads=2)
            reproject(np.ones(a.shape[1:], np.float32), valid, src_transform=st, src_crs=crs, dst_transform=dt, dst_crs=UTM,
                      resampling=Resampling.bilinear, dst_nodata=0)
            # tiles carry black collars: treat pure black as no data
            m = (valid > 0.999) & (tmp.sum(0) > 6)
            with locks[lvl]:
                dsts[lvl][:, r0:r1, c0:c1][:, m] = tmp[:, m]
                wsums[lvl][r0:r1, c0:c1][m] = 1


def grade(rgb, lohi):
    """Same stretch for every level (taken from the widest one), so the levels blend without a colour step."""
    lo, hi = lohi
    x = rgb / 255.0
    x = np.clip((x - lo) / max(hi - lo, 0.2), 0, 1)
    lum = x.mean(0, keepdims=True)
    x = lum + (x - lum) * 1.15
    x = np.clip(x, 0, 1) ** 0.95
    return np.clip(x * 255, 0, 255).astype(np.uint8)


def imagery():
    import threading
    from concurrent.futures import ThreadPoolExecutor
    fine = sorted(glob.glob(f'{RAW}/img/*.jp2'))
    outer = sorted(glob.glob(f'{RAW}/img_outer/*.jp2'))
    dsts = [np.zeros((3, px, px), np.float32) for _, px in LEVELS]
    wsums = [np.zeros((px, px), np.float32) for _, px in LEVELS]
    locks = [threading.Lock() for _ in LEVELS]
    jobs = []
    if outer:   # outer collection only feeds level 0; the fine one feeds 1 and 2 (and 0 where it has data)
        jobs += [(f, [LEVELS[0], (1e-9, 1), (1e-9, 1)]) for f in outer]
    jobs += [(f, LEVELS) for f in fine]
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(lambda j: tile_into_levels(j[0], j[1], dsts, wsums, locks), jobs))
    res = {l: (dsts[l], wsums[l]) for l in range(3)}
    # fill holes of a finer level from the coarser one, so no black ever shows
    holes = {}
    d0, w0 = res[0]
    smp = d0[:, w0 > 0][:, ::97] / 255.0
    lohi = (float(np.percentile(smp, 0.5)), float(np.percentile(smp, 99.7))) if smp.size else (0.02, 0.95)
    for lvl in (0, 1, 2):
        dst, wsum = res[lvl]
        holes[lvl] = float((wsum == 0).mean())
        if lvl > 0 and holes[lvl] > 0:
            half, px = LEVELS[lvl]; ph, pp = LEVELS[lvl - 1]
            pd_, _ = res[lvl - 1]
            # sample the coarser level onto this grid
            xs = (np.arange(px) + 0.5) / px * 2 * half - half
            u = (xs + ph) / (2 * ph) * pp - 0.5
            v = u  # rows: y_i = -x_i on this square grid, so the coarser row index equals the column index
            V, U = np.meshgrid(v, u, indexing='ij')
            for c in range(3):
                up = map_coordinates(pd_[c], [V, U], order=1, mode='nearest')
                dst[c][wsum == 0] = up[wsum == 0]
        img = grade(dst, lohi)
        Image.fromarray(img.transpose(1, 2, 0)).save(f'{BUILD}/tex{lvl}.jpg', quality=92)
    log('imagery holes', holes)
    return holes


def read_dem(urls, bounds, res, nodata_ok=True):
    """Mosaic DEM sources (first wins) onto a UTM grid; NaN where none has data."""
    x0, y0, x1, y1 = bounds
    n = (int(round((y1 - y0) / res)), int(round((x1 - x0) / res)))
    t = from_origin(x0, y1, res, res)
    out = np.full(n, np.nan, np.float32)
    for u in urls:
        try:
            with rasterio.open(u) as s:
                b = rasterio.warp.transform_bounds(UTM, s.crs, x0 - 50, y0 - 50, x1 + 50, y1 + 50)
                win = from_bounds(*b, s.transform).round_offsets().round_lengths()
                win = win.intersection(rasterio.windows.Window(0, 0, s.width, s.height))
                a = s.read(1, window=win, masked=True).filled(np.nan).astype(np.float32)
                if a.size == 0 or np.isnan(a).all():
                    continue
                tmp = np.full(n, np.nan, np.float32)
                reproject(a, tmp, src_transform=s.window_transform(win), src_crs=s.crs, dst_transform=t, dst_crs=UTM,
                          resampling=Resampling.bilinear, src_nodata=np.nan, dst_nodata=np.nan)
                m = np.isnan(out) & ~np.isnan(tmp)
                out[m] = tmp[m]
        except Exception as e:
            log('dem source failed', u, e)
        if not np.isnan(out).any():
            break
    return out, t


def fillnan(a):
    if np.isnan(a).all():
        return a
    m = np.isnan(a)
    if m.any():
        from scipy.ndimage import distance_transform_edt
        idx = distance_transform_edt(m, return_distances=False, return_indices=True)
        a = a[tuple(idx)]
    return a


def heights():
    c_half = max(800.0, 1.6 * RP)
    H1 = c_half + 300
    pad = OUTER + 200
    h10, t10 = read_dem(O['dem13'], (CX - pad, CY - pad, CX + pad, CY + pad), 10.0)
    if np.isnan(h10).all():
        raise SystemExit('no 10 m DEM for this area')
    h10 = fillnan(h10)
    dem_source = '10m'
    h1 = None
    if O.get('lidar'):
        h1, t1 = read_dem(O['lidar'], (CX - H1, CY - H1, CX + H1, CY + H1), 1.0)
        share = float(np.isnan(h1).mean())
        log('1 m lidar nan share', round(share, 3))
        # the parcel itself must be covered by lidar to call it lidar
        from rasterio.features import geometry_mask
        pm = ~geometry_mask([poly], out_shape=h1.shape, transform=t1)
        if np.isnan(h1[pm]).mean() > 0.02 or share > 0.5:
            h1 = None
        else:
            # fill lidar gaps from the 10 m DEM
            X, Y = np.meshgrid(np.arange(h1.shape[1]) + 0.5, np.arange(h1.shape[0]) + 0.5)
            gx, gy = t1 * (X, Y)
            col, row = ~t10 * (gx, gy)
            fill = map_coordinates(h10, [row - 0.5, col - 0.5], order=1, mode='nearest')
            h1 = np.where(np.isnan(h1), fill, h1)
            h1 = gaussian_filter(h1, 1.2)
            dem_source = '1m'
    def sample(arr, t, x, y):
        col, row = ~t * (x, y)
        return map_coordinates(arr, [row - 0.5, col - 0.5], order=1, mode='nearest')
    # vertex budget ~0.7 M: the photo carries the fine detail, the mesh only the relief
    step_c = float(np.clip(RP / 70, 4.0, 9.0))
    b_half = max(2200.0, 4 * RP)
    step_b = float(np.clip(RP / 22, 12, 30))
    step_a = float(np.clip(OUTER / 170, 38, 90))
    def axis():
        a = np.arange(-OUTER, -b_half, step_a)
        b = np.arange(-b_half, -c_half, step_b)
        c = np.arange(-c_half, c_half, step_c)
        return np.concatenate([a, b, c, -b[::-1], -a[::-1], [OUTER]])
    xs = axis(); ys = axis()
    X, Y = np.meshgrid(xs, ys)
    H = sample(h10, t10, X + CX, Y + CY)
    if h1 is not None:
        g1 = sample(h1, t1, X + CX, Y + CY)
        edge = np.maximum(np.abs(X), np.abs(Y))
        w = np.clip((H1 - 50 - edge) / 250, 0, 1); w = w * w * (3 - 2 * w)
        H = H * (1 - w) + g1 * w
    H = H.astype(np.float32)
    log('grid', len(xs), 'x', len(ys), '=', len(xs) * len(ys), 'vertices; dem', dem_source)
    with open(f'{BUILD}/mesh.bin', 'wb') as f:
        np.array([len(xs), len(ys)], np.int32).tofile(f)
        xs.astype(np.float32).tofile(f); ys.astype(np.float32).tofile(f); H.tofile(f)
    # parcel stats + slope from the best DEM
    if h1 is not None:
        z, t, cell = h1, t1, 1.0
    else:
        z, t, cell = h10, t10, 10.0
    from rasterio.features import geometry_mask
    m = ~geometry_mask([poly], out_shape=z.shape, transform=t)
    zz = gaussian_filter(z, 1.5 if cell == 1 else 0.6)
    gy, gx = np.gradient(zz, cell)
    sl = np.hypot(gx, gy) * 100
    v = sl[m]
    lab, n = label((sl < 15) & m)
    big = np.bincount(lab.ravel())[1:].max() * cell * cell / 4046.86 if n else 0
    a = cell * cell / 4046.86
    slope = {'median_pct': float(np.median(v)), 'p90_pct': float(np.percentile(v, 90)),
             'acres_lt15': float((v < 15).sum() * a), 'acres_15_30': float(((v >= 15) & (v < 30)).sum() * a),
             'acres_ge30': float((v >= 30).sum() * a), 'largest_lt15_acres': float(big), 'dem': dem_source}
    slope_map(sl, gx, gy, m, t)
    return float(z[m].min()), float(z[m].max()), dem_source, slope, land_marks(sl, zz, m, t)


def land_marks(sl, zz, m, t):
    """What film look v2 shows on the land itself: the gentle ground (the same slope cells the acreage on the sheet
    counts) as a north-up mask around the parcel, and where the lowest and highest ground lie (local metres)."""
    half, px = round(RP * 1.15 + 5, 1), 1024
    res = 2 * half / px
    X = CX - half + (np.arange(px) + 0.5) * res
    Y = CY + half - (np.arange(px) + 0.5) * res
    inv = ~t
    cols = (inv.a * X[None, :] + inv.b * Y[:, None] + inv.c) - 0.5
    rows = (inv.d * X[None, :] + inv.e * Y[:, None] + inv.f) - 0.5
    g = map_coordinates(((sl < 15) & m).astype(np.float32), [rows, cols], order=1, mode='constant', cval=0)
    Image.fromarray((np.clip(g, 0, 1) * 255).astype(np.uint8)).save(f'{BUILD}/gentle.png')
    zi = np.where(m, zz, np.nan)
    lo = np.unravel_index(np.nanargmin(zi), zi.shape); hi = np.unravel_index(np.nanargmax(zi), zi.shape)
    xy = lambda rc: [round(float((t * (rc[1] + 0.5, rc[0] + 0.5))[0] - CX), 1), round(float((t * (rc[1] + 0.5, rc[0] + 0.5))[1] - CY), 1)]
    return {'mask': {'half': half, 'px': px}, 'low_xy': xy(lo), 'high_xy': xy(hi)}


def slope_map(sl, gx, gy, m, t):
    rows, cols = np.where(m)
    pad = int(0.25 * max(np.ptp(rows), np.ptp(cols))) + 10
    r0, r1 = max(rows.min() - pad, 0), min(rows.max() + pad, sl.shape[0])
    c0, c1 = max(cols.min() - pad, 0), min(cols.max() + pad, sl.shape[1])
    sl, gx, gy, m = sl[r0:r1, c0:c1], gx[r0:r1, c0:c1], gy[r0:r1, c0:c1], m[r0:r1, c0:c1]
    cls = np.zeros(sl.shape + (3,), np.uint8)
    for i, c in enumerate([(120, 190, 110), (240, 200, 90), (215, 110, 80)]):
        cls[np.digitize(sl, [15, 30]) == i] = c
    hs = np.clip(0.8 + 0.2 * (-gx * 0.7 + gy * 0.7) / (1 + np.hypot(gx, gy)), 0.55, 1.1)
    img = (cls * hs[..., None]).clip(0, 255).astype(np.uint8)
    img[~m] = (img[~m] * 0.35 + 255 * 0.65).astype(np.uint8)
    im = Image.fromarray(img)
    tt = t * Affine.translation(c0, r0)
    pts = [(~tt) * (x, y) for x, y in poly.exterior.coords]
    s = 1400 / max(im.size)
    im = im.resize((int(im.size[0] * s), int(im.size[1] * s)), Image.NEAREST)
    d = ImageDraw.Draw(im)
    d.line([(x * s, y * s) for x, y in pts] + [(pts[1][0] * s, pts[1][1] * s)], fill=(30, 30, 30), width=5, joint='curve')
    im.save(f'{BUILD}/sheet_slope.png')


def aerial_map():
    a = Image.open(f'{BUILD}/tex2.jpg'); half, px = LEVELS[2]
    res = 2 * half / px
    topx = lambda x, y: ((x - CX + half) / res, (CY + half - y) / res)
    crop = min(half * 0.98, max(420.0, RP * 1.6))
    x0, y0 = topx(CX - crop, CY + crop); x1, y1 = topx(CX + crop, CY - crop)
    a = a.crop((int(x0), int(y0), int(x1), int(y1))).convert('RGB')
    d = ImageDraw.Draw(a)
    pts = [(topx(x, y)[0] - int(x0), topx(x, y)[1] - int(y0)) for x, y in poly.exterior.coords]
    d.line(pts + [pts[1]], fill=(255, 205, 60), width=max(6, int(a.size[0] / 180)), joint='curve')
    a.resize((1400, 1400), Image.LANCZOS).save(f'{BUILD}/sheet_map.jpg', quality=90)
    return 2 * crop


def main():
    import time
    t0 = time.time()
    zmin, zmax, dem_source, slope, marks = heights()
    log('heights', round(time.time() - t0, 1), 's'); t0 = time.time()
    holes = imagery()
    log('imagery', round(time.time() - t0, 1), 's')
    span = aerial_map()
    ll = gpd.GeoSeries([poly.centroid], crs=EPSG).to_crs(4326).iloc[0]
    # densified outline for the frame checks (every ~RP/40 m)
    ring = poly.exterior
    nd = max(64, int(ring.length / max(RP / 40, 2)))
    dense = [ring.interpolate(i / nd, normalized=True) for i in range(nd)]
    sc = {
        'center_utm': [CX, CY], 'center_lonlat': [ll.x, ll.y], 'epsg': EPSG,
        'poly': [[x - CX, y - CY] for x, y in ring.coords],
        'poly_dense': [[p.x - CX, p.y - CY] for p in dense],
        'radius_m': RP, 'tex_m': max(2 * L2 / L2PX, SRC_M or 0), 'levels': [{'half': h, 'px': p} for h, p in LEVELS], 'outer_m': OUTER,
        'zmin_m': zmin, 'zmax_m': zmax, 'dem': dem_source, 'slope': slope, 'imagery_holes': holes,
        'acres_calc': poly.area / 4046.8564224, 'map_span_m': span, 'mode': O.get('mode', 'full'),
    }
    sc.update(marks)
    json.dump(sc, open(f'{BUILD}/scene.json', 'w'), indent=1)
    log('done', {k: v for k, v in sc.items() if k not in ('poly', 'poly_dense')})


if __name__ == '__main__':
    main()
