"""A region of the real Earth as grids: what the simulation reads (per 20 km cell) and the base map the renderer draws.

    w = World.build("north_america")   # cached in data/world_<name>.npz + data/base_<name>.png
"""
import json, os
import numpy as np
from PIL import Image
from scipy.ndimage import binary_dilation, gaussian_filter

import geo

REGIONS = {
    # Lambert equal-area centre, extent in km (x0, x1, y0, y1), sim cell km, base map pixels (2x the video map)
    "north_america": dict(lon0=-96.0, lat0=40.0, ext=(-2700.0, 3100.0, -2400.0, 2240.0), cell=20.0, base=(2700, 2160),
                          bbox=(-140.0, -45.0, 10.0, 65.0)),
}
REGION_FEATURES = ["APPALACHIAN MTS.", "GREAT PLAINS", "ROCKY MOUNTAINS", "GREAT BASIN", "CENTRAL LOWLAND", "COASTAL PLAIN",
                   "Central Valley", "SIERRA NEVADA", "CASCADE RANGE", "COLORADO PLATEAU", "CANADIAN SHIELD", "PIEDMONT",
                   "SONORAN DESERT", "CHIHUAHUAN DESERT", "Great Salt Lake Desert", "Black Rock Desert", "Big Bend", "White Sands",
                   "ALTI-PLANICIE MEXICANA", "SIERRA MADRE OCCIDENTAL", "SIERRA MADRE ORIENTAL", "Llano Estacado"]
DESERTS = {"SONORAN DESERT", "CHIHUAHUAN DESERT", "Great Salt Lake Desert", "Black Rock Desert", "Big Bend", "White Sands", "GREAT BASIN"}


class World:
    def __init__(self, name, **arrays):
        self.name = name; self.cfg = REGIONS[name]; self.__dict__.update(arrays)
        c = self.cfg; x0, x1, y0, y1 = c["ext"]
        self.proj = geo.Proj(c["lon0"], c["lat0"])
        self.H, self.W = self.land.shape
        self.sim = geo.Frame(self.proj, x0, x1, y0, y1, self.W, self.H)
        self.basefr = geo.Frame(self.proj, x0, x1, y0, y1, *c["base"])
        self.region_names = json.loads(str(self.region_names_json))
        self.river_names = {tuple(map(int, k.split(","))): v for k, v in json.loads(str(self.river_names_json)).items()}

    @classmethod
    def build(cls, name, force=False):
        path = os.path.join(geo.DATA, f"world_{name}.npz")
        if os.path.exists(path) and not force:
            z = np.load(path, allow_pickle=False); return cls(name, **{k: z[k] for k in z.files})
        c = REGIONS[name]; x0, x1, y0, y1 = c["ext"]; proj = geo.Proj(c["lon0"], c["lat0"]); bb = c["bbox"]
        W, H = int(round((x1 - x0) / c["cell"])), int(round((y1 - y0) / c["cell"]))
        fr = geo.Frame(proj, x0, x1, y0, y1, W, H)
        land_f = geo.raster_polys(fr, geo.load_json("land")["features"], ss=4, bbox=bb)
        lake_f = geo.raster_polys(fr, geo.load_json("lakes")["features"], ss=4, bbox=bb)
        land = (land_f - lake_f) > 0.5
        lake = (lake_f > 0.5)
        elev = geo.elevation(fr).astype(np.float32)
        temp = geo.air_temperature(fr, elev).astype(np.float32)
        rivers = geo.load_json("rivers")["features"]
        rank, rnames = geo.river_rank_grid(fr, rivers, bb)
        rank[~land] = 99
        water_adj = binary_dilation(~land, iterations=1)
        coast = land & water_adj
        lakeshore = land & binary_dilation(lake, iterations=1)
        # named regions (Natural Earth geography polygons) as an id grid; 0 = none
        feats = [f for f in geo.load_json("regions")["features"]
                 if (f["properties"].get("name") or f["properties"].get("NAME")) in REGION_FEATURES
                 and (f["properties"].get("region") or f["properties"].get("REGION")) == "North America"]
        region = np.zeros((H, W), np.int16); names = []
        for f in feats:
            nm = f["properties"].get("name") or f["properties"].get("NAME")
            if nm in names: continue
            names.append(nm)
            m = geo.raster_polys(fr, [f], ss=2, bbox=bb) > 0.5
            region[m & (region == 0)] = len(names)
        gy, gx = np.gradient(elev, c["cell"] * 1000)
        slope = np.hypot(gx, gy).astype(np.float32)
        lon, lat = fr.lonlat()
        arrays = dict(land=land, lake=lake, elev=elev, temp=temp, river_rank=rank, coast=coast, lakeshore=lakeshore,
                      region=region, slope=slope, lon=lon.astype(np.float32), lat=lat.astype(np.float32),
                      region_names_json=np.array(json.dumps(names)),
                      river_names_json=np.array(json.dumps({f"{k[0]},{k[1]}": v for k, v in rnames.items()})))
        np.savez_compressed(path, **arrays)
        return cls(name, **arrays)

    # --- derived -------------------------------------------------------------------------------------------------------
    def region_mask(self, nm):
        return self.region == (self.region_names.index(nm) + 1) if nm in self.region_names else np.zeros_like(self.land)

    def desert(self):
        m = np.zeros_like(self.land)
        for nm in DESERTS: m |= self.region_mask(nm)
        return m

    def cell_of(self, lon, lat):
        px, py = self.sim.to_px(lon, lat)
        return int(py), int(px)

    def base_map(self):
        """The shaded relief base map at 2x video resolution (RGB uint8), cached as a PNG."""
        path = os.path.join(geo.DATA, f"base_{self.name}.png")
        if os.path.exists(path): return np.asarray(Image.open(path).convert("RGB"))
        img = render_base(self)
        Image.fromarray(img).save(path)
        return img


# --- the look of the base map ------------------------------------------------------------------------------------------
OCEAN_DEEP, OCEAN_SHELF = np.array([8, 16, 28]), np.array([18, 38, 56])
LAND_STOPS = [(-50, (52, 60, 52)), (300, (62, 70, 58)), (900, (78, 78, 64)), (1800, (96, 88, 74)), (3000, (124, 118, 110)), (4500, (160, 158, 154))]
RIVER = np.array([70, 140, 190]); LAKE = np.array([16, 40, 62])


def _ramp(v, stops):
    xs = np.array([s[0] for s in stops], float); cs = np.array([s[1] for s in stops], float)
    return np.stack([np.interp(v, xs, cs[:, k]) for k in range(3)], -1)


def render_base(w):
    c = w.cfg; fr = w.basefr; bb = c["bbox"]
    elev = gaussian_filter(geo.elevation(fr), 0.8)
    land_f = geo.raster_polys(fr, geo.load_json("land")["features"], ss=2, bbox=bb)
    lake_f = geo.raster_polys(fr, geo.load_json("lakes")["features"], ss=2, bbox=bb)
    hs = geo.hillshade(elev, fr.km, z=5.0)
    land_col = _ramp(elev, LAND_STOPS) * (0.55 + 0.75 * hs[..., None])
    depth = np.clip(-elev / 4000.0, 0, 1)[..., None]
    sea_col = OCEAN_SHELF * (1 - depth) + OCEAN_DEEP * depth
    sea_col = sea_col * (0.9 + 0.2 * hs[..., None])
    img = sea_col * (1 - land_f[..., None]) + land_col * land_f[..., None]
    img = img * (1 - lake_f[..., None]) + LAKE * lake_f[..., None]
    # rivers: Natural Earth scalerank -> width (major rivers thicker)
    def width(p):
        sr = int(p.get("scalerank") or 9)
        return {1: 3.2, 2: 2.8, 3: 2.4, 4: 2.0, 5: 1.7, 6: 1.4, 7: 1.2, 8: 1.0}.get(sr, 0.9)
    riv = geo.draw_lines(fr, geo.load_json("rivers")["features"], width, ss=2, bbox=bb) * land_f
    img = img * (1 - 0.85 * riv[..., None]) + RIVER * 0.85 * riv[..., None]
    # coastline: a thin light edge
    edge = np.clip(np.abs(gaussian_filter(land_f, 0.7) - land_f) * 3, 0, 1)
    img = img * (1 - 0.35 * edge[..., None]) + np.array([150, 170, 180]) * 0.35 * edge[..., None]
    return np.clip(img, 0, 255).astype(np.uint8)
