"""Pilots A and B (23 Dec): country shapes and the two real RoamGem routes, prepared once for drawing.
Countries: Natural Earth 1:10m admin-0 (public domain), clipped to Europe and simplified; written to out/data/europe.json.
Routes: planner.route of each trip (Google encoded polyline, precision 5) decoded to [lon, lat]; written to
out/data/route_<tag>.json (and route_<tag>_alt.json, the toll-free road) with the cumulative km along it (haversine), so a frame can draw "the first X km".
Run with the system python3 (needs shapely): python3 geo_prep.py"""
import json, math, os, sys
from shapely.geometry import shape, box, mapping

HERE = os.path.dirname(os.path.abspath(__file__)); DATA = f"{HERE}/out/data"
NE = "/home/user/ai-workflow/productions/concepts_v2/out/data/countries/countries.geojson"
BBOX = (-12, 34, 28, 60)

def decode(s):
    pts, i, lat, lon = [], 0, 0, 0
    while i < len(s):
        for k in (0, 1):
            shift = res = 0
            while True:
                b = ord(s[i]) - 63; i += 1; res |= (b & 0x1f) << shift; shift += 5
                if b < 0x20: break
            d = ~(res >> 1) if res & 1 else res >> 1
            if k == 0: lat += d
            else: lon += d
        pts.append((lon / 1e5, lat / 1e5))
    return pts

def hav(a, b):
    (lo1, la1), (lo2, la2) = a, b
    p1, p2 = math.radians(la1), math.radians(la2)
    h = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lo2 - lo1) / 2) ** 2
    return 2 * 6371.0088 * math.asin(math.sqrt(h))

def main():
    os.makedirs(DATA, exist_ok=True)
    g = json.load(open(NE)); clip = box(*BBOX); out = []
    for f in g["features"]:
        geom = shape(f["geometry"])
        if not geom.intersects(clip): continue
        geom = geom.intersection(clip).simplify(0.01, preserve_topology=True)
        polys = [geom] if geom.geom_type == "Polygon" else [p for p in getattr(geom, "geoms", []) if p.geom_type == "Polygon"]
        rings = [[(round(x, 3), round(y, 3)) for x, y in p.exterior.coords] for p in polys if p.area > 0.002]
        if rings: out.append({"iso": f["properties"]["ISO_A2_EH"], "name": f["properties"]["NAME"], "rings": rings})
    json.dump(out, open(f"{DATA}/europe.json", "w"))
    print("countries", len(out))
    for tag in sys.argv[1:] or ["A", "B"]:
        t = json.load(open(f"{DATA}/trip{tag}.json"))
        for kind, enc in (("", t["planner"]["route"]), ("_alt", t["planner"].get("alt", {}).get("route"))):
            if not enc: continue
            pts = decode(enc); cum = [0.0]
            for a, b in zip(pts, pts[1:]): cum.append(cum[-1] + hav(a, b))
            json.dump({"pts": pts, "km": cum}, open(f"{DATA}/route_{tag}{kind}.json", "w"))
            print(tag + kind, len(pts), "points", round(cum[-1]), "km haversine; trip says", t["totalDistance"])

if __name__ == "__main__":
    main()
