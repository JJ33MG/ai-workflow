"""Pilot 2 helper: RoamGem's two saved roads for a trip (planner.route = fastest, planner.alt.route = toll-free, Google
encoded polylines), marked per point as shared or only-this-route, for the map stage."""
import json, math, sys


def decode(s):
    pts, i, lat, lng = [], 0, 0, 0
    while i < len(s):
        vals = []
        for _ in (0, 1):
            r = sh = 0
            while True:
                b = ord(s[i]) - 63; i += 1; r |= (b & 31) << sh; sh += 5
                if b < 32: break
            vals.append(~(r >> 1) if r & 1 else r >> 1)
        lat += vals[0]; lng += vals[1]
        pts.append((lat / 1e5, lng / 1e5))
    return pts


def hav(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    return 12742 * math.asin(math.sqrt(math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2))


def marked(line, other, near_km=0.3):
    grid = {}
    for q in other: grid.setdefault((round(q[0], 1), round(q[1], 1)), []).append(q)
    def near(p):
        k = (round(p[0], 1), round(p[1], 1))
        return any(hav(p, q) < near_km for dx in (-0.1, 0, 0.1) for dy in (-0.1, 0, 0.1)
                   for q in grid.get((round(k[0] + dx, 1), round(k[1] + dy, 1)), []))
    cum, out = 0.0, []
    for i, p in enumerate(line):
        if i: cum += hav(line[i - 1], p)
        out.append([round(p[1], 5), round(p[0], 5), round(cum, 2), 1 if near(p) else 0])
    return out


def main(trip_json, out):
    p = json.load(open(trip_json))["planner"]
    fast, free = decode(p["route"]), decode(p["alt"]["route"])
    json.dump({"fast": marked(fast, free), "free": marked(free, fast)}, open(out, "w"))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
