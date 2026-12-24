"""Prepare scene data for the land flyover proof.

Inputs (downloaded to RAW, see README.md): parcel.gpkg (one parcel), img/*.jp2 (TxGIO StratMap 2021 12in tiles),
dem1m_x55y334.tif (USGS 3DEP 1 m), the USGS 1/3 arc-second DEM read remotely (COG), roads.gpkg.
Outputs (BUILD): tex0/1/2.jpg (three imagery levels), mesh.bin (non-uniform height grid), meta.json.
Local frame: metres in UTM 14N (EPSG:26914), origin at the parcel centroid, x east, y north.
"""
import glob, json, math, os, sys
import numpy as np
import rasterio
import geopandas as gpd
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_origin, Affine
from rasterio.windows import from_bounds
from scipy.ndimage import gaussian_filter, map_coordinates
from PIL import Image, ImageEnhance
from concurrent.futures import ProcessPoolExecutor

RAW = sys.argv[1] if len(sys.argv) > 1 else '/tmp/lf/raw'
BUILD = sys.argv[2] if len(sys.argv) > 2 else '/tmp/lf/build'
os.makedirs(BUILD, exist_ok=True)
UTM = 'EPSG:26914'
DEM13 = '/vsicurl/https://prd-tnm.s3.amazonaws.com/StagedProducts/Elevation/13/TIFF/current/n31w099/USGS_13_n31w099.tif'

parcel = gpd.read_file(f'{RAW}/parcel.gpkg').to_crs(UTM)
poly = max(parcel.geometry.iloc[0].geoms, key=lambda g: g.area)
CX, CY = poly.centroid.x, poly.centroid.y
OUTER = 6400.0  # half size of the whole terrain (m)

# imagery levels: (half size m, pixels)
LEVELS = [(OUTER, 4096), (1500.0, 4096), (620.0, 4096)]


def render_level(args):
    lvl, half, px, files = args
    res = 2 * half / px
    dst = np.zeros((3, px, px), np.float32)
    wsum = np.zeros((px, px), np.float32)
    dt = from_origin(CX - half, CY + half, res, res)
    for f in files:
        with rasterio.open(f) as s:
            # decimate on read (JPEG2000 resolution levels) to about half the target pixel size
            fac = 2 ** max(0, int(math.floor(math.log2(max(res / 2 / s.res[0] * 0.3048, 1)))))
            h, w = s.height // fac, s.width // fac
            a = s.read([1, 2, 3], out_shape=(3, h, w), resampling=Resampling.average).astype(np.float32)
            st = s.transform * Affine.scale(s.width / w, s.height / h)
            tmp = np.zeros((3, px, px), np.float32)
            valid = np.zeros((px, px), np.float32)
            reproject(a, tmp, src_transform=st, src_crs=s.crs, dst_transform=dt, dst_crs=UTM,
                      resampling=Resampling.average if fac * s.res[0] * 0.3048 < res else Resampling.bilinear, src_nodata=None, dst_nodata=0)
            reproject(np.ones((h, w), np.float32), valid, src_transform=st, src_crs=s.crs, dst_transform=dt, dst_crs=UTM,
                      resampling=Resampling.bilinear, dst_nodata=0)
            m = valid > 0.999
            dst[:, m] = tmp[:, m]
            wsum[m] = 1
    return lvl, dst, wsum


def grade(rgb):
    """Gentle look: lift the winter-brown grass a little, more contrast, slight warmth."""
    x = rgb / 255.0
    x = np.clip((x - 0.04) / 0.92, 0, 1)
    lum = x.mean(0, keepdims=True)
    x = lum + (x - lum) * 1.18
    x = np.clip(x, 0, 1) ** 0.95
    x[0] *= 1.02
    x[2] *= 0.97
    return np.clip(x * 255, 0, 255).astype(np.uint8)


def imagery():
    from shapely.geometry import box
    files = sorted(glob.glob(f'{RAW}/img/*.jp2'))
    # bounds of each tile in UTM
    tb = {}
    for f in files:
        with rasterio.open(f) as s:
            tb[f] = gpd.GeoSeries([box(*s.bounds)], crs=s.crs).to_crs(UTM).iloc[0]
    jobs = []
    for i, (half, px) in enumerate(LEVELS):
        b = box(CX - half, CY - half, CX + half, CY + half)
        jobs.append((i, half, px, [f for f in files if tb[f].intersects(b)]))
    with ProcessPoolExecutor(3) as ex:
        for lvl, dst, wsum in ex.map(render_level, jobs):
            holes = float((wsum == 0).mean())
            print(f'level {lvl}: {len(jobs[lvl][3])} tiles, holes {holes:.4%}')
            img = grade(dst)
            Image.fromarray(img.transpose(1, 2, 0)).save(f'{BUILD}/tex{lvl}.jpg', quality=93)
            np.save(f'{BUILD}/holes{lvl}.npy', (wsum == 0))


def heights():
    # 10 m DEM over the whole area (with margin), resampled into UTM at 10 m
    n10 = int(2 * (OUTER + 200) / 10)
    h10 = np.zeros((n10, n10), np.float32)
    t10 = from_origin(CX - OUTER - 200, CY + OUTER + 200, 10, 10)
    with rasterio.open(DEM13) as s:
        lon0, lat0, lon1, lat1 = rasterio.warp.transform_bounds(UTM, s.crs, CX - OUTER - 600, CY - OUTER - 600, CX + OUTER + 600, CY + OUTER + 600)
        win = from_bounds(lon0, lat0, lon1, lat1, s.transform).round_offsets().round_lengths()
        a = s.read(1, window=win)
        reproject(a, h10, src_transform=s.window_transform(win), src_crs=s.crs, dst_transform=t10, dst_crs=UTM, resampling=Resampling.bilinear)
    # 1 m lidar DEM over the inner area
    H1 = 1100
    with rasterio.open(f'{RAW}/dem1m_x55y334.tif') as s:
        win = from_bounds(CX - H1, CY - H1, CX + H1, CY + H1, s.transform).round_offsets().round_lengths()
        h1 = s.read(1, window=win, masked=True).filled(np.nan).astype(np.float32)
        t1 = s.window_transform(win)
    print('1 m DEM nan share', float(np.isnan(h1).mean()))
    h1 = gaussian_filter(np.nan_to_num(h1, nan=float(np.nanmean(h1))), 1.2)

    def sample(arr, t, x, y):
        col, row = ~t * (x, y)
        return map_coordinates(arr, [row - 0.5, col - 0.5], order=1, mode='nearest')

    # non-uniform grid: 2.5 m near the parcel, 8 m around, 25 m outside
    def axis():
        a = np.arange(-OUTER, -2200, 25.0)
        b = np.arange(-2200, -800, 8.0)
        c = np.arange(-800, 800, 2.5)
        return np.concatenate([a, b, c, -b[::-1], -a[::-1], [OUTER]])
    xs = axis(); ys = axis()
    X, Y = np.meshgrid(xs, ys)
    g10 = sample(h10, t10, X + CX, Y + CY)
    g1 = sample(h1, t1, X + CX, Y + CY)
    edge = np.maximum(np.abs(X), np.abs(Y))
    w = np.clip((1050 - edge) / 250, 0, 1)
    w = w * w * (3 - 2 * w)
    H = (g10 * (1 - w) + g1 * w).astype(np.float32)
    print('grid', len(xs), 'x', len(ys), '=', len(xs) * len(ys), 'vertices')
    with open(f'{BUILD}/mesh.bin', 'wb') as f:
        np.array([len(xs), len(ys)], np.int32).tofile(f)
        xs.astype(np.float32).tofile(f); ys.astype(np.float32).tofile(f); H.tofile(f)
    # stats on the parcel from the 1 m DEM (unsmoothed would be similar)
    from rasterio.features import geometry_mask
    m = ~geometry_mask([poly], out_shape=h1.shape, transform=t1)
    return float(h1[m].min()), float(h1[m].max()), float(np.median(H))


def main():
    if 'nodem' not in sys.argv:
        zmin, zmax, zmed = heights()
    else:
        zmin = zmax = zmed = 0
    if 'noimg' not in sys.argv:
        imagery()
    roads = gpd.read_file(f'{RAW}/roads.gpkg').to_crs(UTM)
    acc = roads[roads.distance(poly) < 40].sort_values(by='name').name.dropna().unique().tolist()
    lonlat = gpd.GeoSeries([poly.centroid], crs=UTM).to_crs(4326).iloc[0]
    meta = {
        'center_utm': [CX, CY], 'center_lonlat': [lonlat.x, lonlat.y],
        'poly': [[x - CX, y - CY] for x, y in poly.exterior.coords],
        'levels': [{'half': h, 'px': p} for h, p in LEVELS],
        'zmin_m': zmin, 'zmax_m': zmax, 'zmed_m': zmed,
        'acres_gis': float(parcel.GIS_AREA.iloc[0]), 'acres_calc': poly.area / 4046.8564224,
        'access_roads': acc,
    }
    json.dump(meta, open(f'{BUILD}/meta.json', 'w'), indent=1)
    print(json.dumps({k: v for k, v in meta.items() if k != 'poly'}, indent=1))


if __name__ == '__main__':
    main()
