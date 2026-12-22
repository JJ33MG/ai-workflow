"""Compare a run with the real map: where did the simulated cities grow, and how far is that from real cities?

Real cities: Natural Earth populated places (pop_max = metro population, Natural Earth's own figure)."""
import math
import geo


def haversine(a, b):
    lon1, lat1, lon2, lat2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 2 * 6371.0 * math.asin(math.sqrt(h))


def real_cities(world, min_pop=1_000_000):
    out = []
    bb = world.cfg["bbox"]
    for f in geo.load_json("places")["features"]:
        p = f["properties"]
        if (p.get("pop_max") or 0) < min_pop: continue
        lon, lat = p["longitude"], p["latitude"]
        if not (bb[0] < lon < bb[1] and bb[2] < lat < bb[3]): continue
        x, y = world.sim.to_px(lon, lat)
        if not (0 <= x < world.W and 0 <= y < world.H): continue
        out.append({"name": p["name"], "lonlat": [lon, lat], "pop": p["pop_max"], "country": p.get("adm0name"), "state": p.get("adm1name")})
    return sorted(out, key=lambda c: -c["pop"])


def nearest(lonlat, cities):
    best = min(cities, key=lambda c: haversine(lonlat, c["lonlat"]))
    return best, haversine(lonlat, best["lonlat"])
