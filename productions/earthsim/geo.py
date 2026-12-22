"""Terra Run map layer: real, public-domain geodata -> grids for the simulation and the picture.

Sources (all public domain, fetched once into productions/earthsim/data/, which is gitignored):
  - Elevation: NOAA ETOPO1 Ice Surface, 10 arc-minute version as hosted by pyvista (vtk-data, EarthModels/ETOPO_10min_Ice.vtp).
    NOAA's own servers (ngdc.noaa.gov) are not reachable from this environment; the values are ETOPO1's.
  - Coasts, lakes, rivers, places, named regions: Natural Earth (github.com/nvkelso/natural-earth-vector, geojson).
  - Temperature: NCEP/NCAR Reanalysis near-surface air temperature 2013-2014 over North America (2.5 degrees), the
    xarray tutorial copy (github.com/pydata/xarray-data, air_temperature.nc). Annual mean, corrected for height at
    6.5 C per km against the smoothed terrain.

Everything is projected with a spherical Lambert azimuthal equal-area projection, so a grid cell is the same area
everywhere (population density stays honest).
"""
import json, math, os, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data")
R = 6371.0
RAW = "https://raw.githubusercontent.com"
SOURCES = {
    "etopo": f"{RAW}/pyvista/vtk-data/master/Data/EarthModels/ETOPO_10min_Ice.vtp",
    "land": f"{RAW}/nvkelso/natural-earth-vector/master/geojson/ne_50m_land.geojson",
    "lakes": f"{RAW}/nvkelso/natural-earth-vector/master/geojson/ne_50m_lakes.geojson",
    "rivers": f"{RAW}/nvkelso/natural-earth-vector/master/geojson/ne_10m_rivers_lake_centerlines.geojson",
    "places": f"{RAW}/nvkelso/natural-earth-vector/master/geojson/ne_10m_populated_places_simple.geojson",
    "regions": f"{RAW}/nvkelso/natural-earth-vector/master/geojson/ne_10m_geography_regions_polys.geojson",
    "air": f"{RAW}/pydata/xarray-data/master/air_temperature.nc",
}
EXT = {"etopo": "vtp", "air": "nc"}


def fetch(key):
    """Local path of a source file, downloaded once (each into its own folder: downloads are data, never code)."""
    d = os.path.join(DATA, key); os.makedirs(d, exist_ok=True)
    p = os.path.join(d, f"{key}.{EXT.get(key, 'geojson')}")
    if not os.path.exists(p) or os.path.getsize(p) < 1000:
        subprocess.run(["curl", "-sSL", "--fail", "-m", "600", "-o", p, SOURCES[key]], check=True)
    return p


class Proj:
    """Spherical Lambert azimuthal equal-area, km."""
    def __init__(self, lon0, lat0):
        self.l0, self.p0 = math.radians(lon0), math.radians(lat0)

    def fwd(self, lon, lat):
        l, p = np.radians(lon) - self.l0, np.radians(lat)
        k = np.sqrt(2 / (1 + math.sin(self.p0) * np.sin(p) + math.cos(self.p0) * np.cos(p) * np.cos(l)))
        return R * k * np.cos(p) * np.sin(l), R * k * (math.cos(self.p0) * np.sin(p) - math.sin(self.p0) * np.cos(p) * np.cos(l))

    def inv(self, x, y):
        rho = np.hypot(x, y) + 1e-9
        c = 2 * np.arcsin(np.clip(rho / (2 * R), -1, 1))
        lat = np.arcsin(np.cos(c) * math.sin(self.p0) + y * np.sin(c) * math.cos(self.p0) / rho)
        lon = self.l0 + np.arctan2(x * np.sin(c), rho * math.cos(self.p0) * np.cos(c) - y * math.sin(self.p0) * np.sin(c))
        return np.degrees(lon), np.degrees(lat)


class Frame:
    """A rectangle of the projected plane sampled on a pixel grid (row 0 = north)."""
    def __init__(self, proj, x0, x1, y0, y1, w, h):
        self.proj, self.x0, self.x1, self.y0, self.y1, self.w, self.h = proj, x0, x1, y0, y1, w, h
        self.km = (x1 - x0) / w

    def centers(self):
        xs = self.x0 + (np.arange(self.w) + 0.5) * (self.x1 - self.x0) / self.w
        ys = self.y1 - (np.arange(self.h) + 0.5) * (self.y1 - self.y0) / self.h
        return np.meshgrid(xs, ys)

    def lonlat(self):
        return self.proj.inv(*self.centers())

    def to_px(self, lon, lat):
        x, y = self.proj.fwd(np.asarray(lon, float), np.asarray(lat, float))
        return (x - self.x0) / (self.x1 - self.x0) * self.w, (self.y1 - y) / (self.y1 - self.y0) * self.h


def _rings(geom):
    if geom is None: return []
    if geom["type"] == "Polygon": return [geom["coordinates"]]
    if geom["type"] == "MultiPolygon": return geom["coordinates"]
    return []


def _lines(geom):
    if geom is None: return []
    if geom["type"] == "LineString": return [geom["coordinates"]]
    if geom["type"] == "MultiLineString": return geom["coordinates"]
    return []


def _in_view(coords, bbox):
    a = np.asarray(coords, float)
    return a.size and a[:, 0].max() > bbox[0] and a[:, 0].min() < bbox[1] and a[:, 1].max() > bbox[2] and a[:, 1].min() < bbox[3]


def raster_polys(fr, features, ss=2, bbox=(-180, -30, 0, 85)):
    """Fraction of each pixel covered by the polygons (supersampled)."""
    im = Image.new("L", (fr.w * ss, fr.h * ss), 0); d = ImageDraw.Draw(im)
    for f in features:
        for poly in _rings(f["geometry"]):
            for k, ring in enumerate(poly):
                if not _in_view(ring, bbox): continue
                px, py = fr.to_px([c[0] for c in ring], [c[1] for c in ring])
                d.polygon(list(zip(px * ss, py * ss)), fill=0 if k else 255)
    a = np.asarray(im.resize((fr.w, fr.h), Image.BOX), float) / 255
    return a


def load_json(key):
    return json.load(open(fetch(key)))


def etopo():
    """(elev grid 1081x2161, lat 90..-90, lon 0..360) in metres."""
    cache = os.path.join(DATA, "etopo", "etopo10.npy")
    if not os.path.exists(cache):
        from vtp_read import read_arrays
        a = read_arrays(fetch("etopo"), names=("altitude",))["altitude"]
        np.save(cache, a.reshape(1081, 2161).astype(np.float32))
    return np.load(cache)


def sample_ll(grid, lat0, dlat, lon0, dlon, lon, lat):
    """Bilinear sample of a regular lat/lon grid (row 0 = lat0, step dlat, may be negative)."""
    fi = (lat - lat0) / dlat; fj = (lon - lon0) / dlon
    i0 = np.clip(np.floor(fi).astype(int), 0, grid.shape[0] - 2); j0 = np.clip(np.floor(fj).astype(int), 0, grid.shape[1] - 2)
    ti = np.clip(fi - i0, 0, 1); tj = np.clip(fj - j0, 0, 1)
    g = grid
    return (g[i0, j0] * (1 - ti) * (1 - tj) + g[i0 + 1, j0] * ti * (1 - tj) + g[i0, j0 + 1] * (1 - ti) * tj + g[i0 + 1, j0 + 1] * ti * tj)


def elevation(fr):
    lon, lat = fr.lonlat()
    return sample_ll(etopo(), 90.0, -1 / 6, 0.0, 1 / 6, np.mod(lon, 360), lat)


def air_temperature(fr, elev):
    """Annual mean near-surface temperature (C), NCEP 2013-2014, height-corrected (6.5 C/km vs terrain smoothed ~250 km)."""
    from scipy.io import netcdf_file
    from scipy.ndimage import gaussian_filter
    f = netcdf_file(fetch("air"), "r", mmap=False)
    a = f.variables["air"]; t = a[:].astype(float) * a.scale_factor + getattr(a, "add_offset", 0.0)
    mean = t.mean(axis=0) - 273.15                      # 25 x 53, lat 75..15, lon 200..330
    lon, lat = fr.lonlat()
    tm = sample_ll(mean, 75.0, -2.5, 200.0, 2.5, np.mod(lon, 360), lat)
    smooth = gaussian_filter(np.maximum(elev, 0), sigma=125 / fr.km)
    return tm - 0.0065 * (np.maximum(elev, 0) - smooth)


def hillshade(elev, km, az=315, alt=40, z=6.0):
    gy, gx = np.gradient(elev / 1000.0 * z, km)
    slope = np.arctan(np.hypot(gx, gy)); aspect = np.arctan2(-gx, gy)
    a, b = math.radians(az), math.radians(alt)
    hs = math.sin(b) * np.cos(slope) + math.cos(b) * np.sin(slope) * np.cos(a - aspect)
    return np.clip(hs, 0, 1)


def draw_lines(fr, features, width_of, ss=2, bbox=(-180, -30, 0, 85)):
    """Rasterised river lines (0..1), width per feature from width_of(props) in output pixels (0 = skip)."""
    im = Image.new("L", (fr.w * ss, fr.h * ss), 0); d = ImageDraw.Draw(im)
    for f in features:
        wd = width_of(f["properties"])
        if not wd: continue
        for line in _lines(f["geometry"]):
            if len(line) < 2 or not _in_view(line, bbox): continue
            px, py = fr.to_px([c[0] for c in line], [c[1] for c in line])
            d.line(list(zip(px * ss, py * ss)), fill=255, width=max(1, int(round(wd * ss))), joint="curve")
    return np.asarray(im.resize((fr.w, fr.h), Image.BOX), float) / 255


def river_rank_grid(fr, rivers, bbox):
    """Per pixel: the best (lowest) Natural Earth scalerank of a river passing through it (99 = none), and its name."""
    rank = np.full((fr.h, fr.w), 99, np.int16); names = {}
    for f in rivers:
        p = f["properties"]; sr = int(p.get("scalerank") or 9)
        for line in _lines(f["geometry"]):
            if len(line) < 2 or not _in_view(line, bbox): continue
            a = np.asarray(line, float)
            # dense samples along the line (every ~1/3 cell)
            px, py = fr.to_px(a[:, 0], a[:, 1])
            for k in range(len(px) - 1):
                n = max(2, int(math.hypot(px[k + 1] - px[k], py[k + 1] - py[k]) * 3))
                xs = np.linspace(px[k], px[k + 1], n).astype(int); ys = np.linspace(py[k], py[k + 1], n).astype(int)
                ok = (xs >= 0) & (xs < fr.w) & (ys >= 0) & (ys < fr.h)
                xs, ys = xs[ok], ys[ok]
                better = rank[ys, xs] > sr
                rank[ys[better], xs[better]] = sr
                if p.get("name"):
                    for y, x in zip(ys[better], xs[better]): names[(int(y), int(x))] = p["name"]
    return rank, names
