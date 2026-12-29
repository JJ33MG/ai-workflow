"""Paper maps for the proofs: Natural Earth 1:10m shapes (public domain) + ETOPO1 relief (NOAA, public domain).
Mercator projection. Layers are saved as PNGs of one size; labels are drawn later, sharp, by engine.py."""
import json, math, sys, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from shapely.geometry import shape, box
from shapely.ops import unary_union
G = "/tmp/claude-0/bb_long/geo/"; OUT = "/tmp/claude-0/bb_long/maps/"; os.makedirs(OUT, exist_ok=True)
ETOPO = "/home/user/ai-workflow/productions/earthsim/data/etopo/etopo10.npy"
SEA, LAND = (47, 72, 84), (226, 214, 190)
def merc(la): return math.degrees(math.log(math.tan(math.pi / 4 + math.radians(la) / 2)))
class Map:
    def __init__(s, name, lon0, lon1, lat0, lat1, w):
        s.name, s.lon0, s.lat1 = name, lon0, lat1; s.k = w / (lon1 - lon0); s.w = w
        s.h = int(round((merc(lat1) - merc(lat0)) * s.k)); s.bb = box(lon0 - 1, lat0 - 1, lon1 + 1, lat1 + 1)
    def xy(s, lon, lat): return ((lon - s.lon0) * s.k, (merc(s.lat1) - merc(lat)) * s.k)
    def mask(s, geom, ss=2):
        im = Image.new("L", (s.w * ss, s.h * ss), 0); d = ImageDraw.Draw(im); g = geom.intersection(s.bb)
        for p in getattr(g, "geoms", [g]):
            if p.geom_type != "Polygon": continue
            d.polygon([tuple(ss * c for c in s.xy(*q[:2])) for q in p.exterior.coords], fill=255)
            for r in p.interiors: d.polygon([tuple(ss * c for c in s.xy(*q[:2])) for q in r.coords], fill=0)
        return im.resize((s.w, s.h), Image.LANCZOS)
    def lines(s, geoms, width, color, alpha, ss=2):
        im = Image.new("L", (s.w * ss, s.h * ss), 0); d = ImageDraw.Draw(im)
        for g in geoms:
            b = g.boundary if "Polygon" in g.geom_type else g
            b = b.intersection(s.bb)
            for l in getattr(b, "geoms", [b]):
                if l.geom_type == "LineString": d.line([tuple(ss * c for c in s.xy(*q[:2])) for q in l.coords], fill=int(255 * alpha), width=int(width * ss), joint="curve")
        im = im.resize((s.w, s.h), Image.LANCZOS); L = Image.new("RGBA", im.size, color + (0,)); L.putalpha(im); return L
    def relief(s):
        z = np.load(ETOPO).astype(float); H, W = z.shape
        lon = s.lon0 + np.arange(s.w) / s.k; my = merc(s.lat1) - np.arange(s.h) / s.k
        lat = np.degrees(2 * np.arctan(np.exp(np.radians(my))) - math.pi / 2)
        from scipy.ndimage import map_coordinates, gaussian_filter
        r = (90 - lat) / 180 * (H - 1); c = np.mod(lon, 360) / 360 * (W - 1)
        R, C = np.meshgrid(r, c, indexing="ij"); e = map_coordinates(z, [R, C], order=3, mode="nearest")
        gy, gx = np.gradient(gaussian_filter(np.maximum(e, 0), 2)); sh = -(gx + gy) * .7
        return np.clip(sh / 170, -1, 1), e
def countries():
    C = {f["properties"]["ADMIN"]: shape(f["geometry"]).buffer(0) for f in json.load(open(G + "ne_10m_admin_0_countries.geojson"))["features"]}
    C["Kazakhstan"] = unary_union([C["Kazakhstan"].buffer(.02), C.pop(next(n for n in C if "ayk" in n or "aik" in n)).buffer(.02)]).buffer(-.02); return C  # the leased Baikonur area is Kazakhstan
def base(m, land, tint=None):
    """tint: [(geom, rgb, strength)]"""
    sh, e = m.relief(); lm = np.asarray(m.mask(land), float)[..., None] / 255
    a = np.ones((m.h, m.w, 3)) * SEA; a += np.clip(e / 6000, -1, 0)[..., None] * 16
    L = np.ones((m.h, m.w, 3)) * LAND
    for g, rgb, k in tint or []:
        t = np.asarray(m.mask(g), float)[..., None] / 255 * k; L = L * (1 - t) + np.array(rgb) * t
    L = np.clip(L * (1 + sh[..., None] * .7) - np.clip(e / 6000, 0, 1)[..., None] * 14, 0, 255)
    a = a * (1 - lm) + L * lm
    a += np.random.default_rng(3).normal(0, 2.2, (m.h, m.w, 1))
    im = Image.fromarray(np.clip(a, 0, 255).astype("uint8")).convert("RGBA")
    im.alpha_composite(m.lines([land], 1.6, (40, 40, 36), .75)); return im
def bolivia():
    C = countries(); A = json.load(open(G + "ne_10m_admin_1_states_provinces.geojson"))["features"]
    reg = {f["properties"]["name"]: shape(f["geometry"]).buffer(0) for f in A if f["properties"]["admin"] == "Chile"}; print(list(reg))
    m = Map("bolivia", -86, -54, -34, -6, 3000)
    near = unary_union([g.intersection(m.bb) for g in C.values() if g.intersects(m.bb)])
    lakes = [shape(f["geometry"]).buffer(0) for f in json.load(open(G + "ne_10m_lakes.geojson"))["features"] if f["properties"].get("name") in ("Lago Titicaca", "Lake Titicaca", "Lago Poopó")]
    print(len(lakes), m.w, m.h)
    B, P, H = C["Bolivia"], C["Peru"], C["Chile"]
    water = m.mask(unary_union(lakes))
    def wat(im): im.paste(Image.new("RGBA", im.size, (52, 104, 128, 255)), (0, 0), water); im.alpha_composite(m.lines(lakes, 1.5, (30, 60, 74), .9)); return im
    GOLD, RED = (214, 158, 62), (176, 66, 52)
    # today
    im = base(m, near, [(B, GOLD, .75)]); im.alpha_composite(m.lines([g for g in C.values() if g.intersects(m.bb)], 2, (90, 80, 64), .55)); im.alpha_composite(m.lines([B], 5, (92, 58, 14), 1)); wat(im).convert("RGB").save(OUT + "bol_now.png")
    # early 1879: coast north of 24 S (treaties of 1866/1874) up to the Loa was Bolivian; Tarapaca and Arica were Peruvian
    ant = next(g for n, g in reg.items() if "Antofagasta" in n); north = [g for n, g in reg.items() if "Tarapac" in n or "Arica" in n]; assert len(north) == 2
    strip = ant.intersection(box(-80, -24, -60, -15)); peru = unary_union([P.buffer(.002)] + [g.buffer(.002) for g in north]).difference(strip); chile = H.intersection(box(-80, -60, -60, -24))
    others = [g for n, g in C.items() if g.intersects(m.bb) and n not in ("Bolivia", "Peru", "Chile")]
    bol = unary_union([B.buffer(.003), strip.buffer(.003)])
    for nm, col in (("before", GOLD), ("after", RED)):
        im = base(m, near, [(B, GOLD, .75), (strip, col, .8), (chile, RED, .55)])
        im.alpha_composite(m.lines(others + [peru, chile], 2, (90, 80, 64), .55)); im.alpha_composite(m.lines([bol if nm == "before" else B], 5, (92, 58, 14), 1))
        if nm == "after": im.alpha_composite(m.lines([strip], 4, (110, 30, 24), 1))
        wat(im).convert("RGB").save(OUT + f"bol_{nm}.png")
    json.dump(dict(lon0=m.lon0, lat1=m.lat1, k=m.k, w=m.w, h=m.h), open(OUT + "bol.json", "w"))
def turkmen():
    C = countries(); S = ["Russia", "Ukraine", "Belarus", "Moldova", "Lithuania", "Latvia", "Estonia", "Georgia", "Armenia", "Azerbaijan", "Kazakhstan", "Uzbekistan", "Turkmenistan", "Kyrgyzstan", "Tajikistan", "Baikonur Cosmodrome Administered Area"]
    m = Map("tkm", 15, 125, 24, 72, 3000); print(m.w, m.h)
    inter = [g.intersection(m.bb) for n, g in C.items() if "Bay" not in n and g.intersects(m.bb)]; near = unary_union([g.intersection(m.bb) for g in C.values() if g.intersects(m.bb)]); cr = shape(next(f for f in json.load(open(G + "ne_10m_admin_1_states_provinces.geojson"))["features"] if f["properties"]["name"] in ("Crimea", "Krym"))["geometry"])
    U = unary_union([C[n].buffer(.01) for n in C if n in S or "Bay" in n] + [cr]); T = C["Turkmenistan"]
    cas = [shape(f["geometry"]).buffer(0) for f in json.load(open(G + "ne_10m_lakes.geojson"))["features"] if f["properties"].get("scalerank", 9) <= 1]
    near = near.difference(unary_union(cas))
    for nm, tint in (("ussr", [(U, (176, 66, 52), .62)]), ("alone", [(T, (214, 158, 62), .85)])):
        im = base(m, near, tint)
        im.alpha_composite(m.lines([C[n] for n in S if n in C] if nm == "ussr" else inter, 1.6, (70, 40, 32), .5))
        im.alpha_composite(m.lines([T], 4, (255, 240, 200) if nm == "ussr" else (92, 58, 14), 1)); im.convert("RGB").save(OUT + f"tkm_{nm}.png")
    json.dump(dict(lon0=m.lon0, lat1=m.lat1, k=m.k, w=m.w, h=m.h), open(OUT + "tkm.json", "w"))
if __name__ == "__main__":
    bolivia(); turkmen()
