"""Road frontage of a US order (Texas make_order.py, North Carolina nc_onemap.py): which part of the boundary lies on a
public road, how long it is, and how the film, the card and the sheet say it. Pure geometry in metres, no network.
Tests: test_us_frontage.py.

Three rules, piece by piece (1 m) along the outline:
1. ALONG a road: the boundary runs the same way as the road (within 50 degrees), within reach of its centreline, and
   nobody else's parcel lies in between. A side line runs away from the road, so it never counts. A corner lot counts
   both roads.
2. At the END of a road (a closed lane, a turning circle): only the edge that faces the road's last point, within 22 m,
   again with nobody in between. It is said as "at the end of <road>".
3. In doubt it does not count: motorways, tracks, unnamed driveways and roads of unknown kind are no frontage.

The figure stays an estimate: a road centreline and a mapped outline are each a few metres off.
"""
import math

STEP = 1.0
END_REACH = 22.0            # a turning circle's right of way has a radius of 50 to 60 ft (15-18 m)
ALIGNED, FACING = 0.64, 0.64    # cos 50 degrees
INSIDE = 9.0                # a survey line often runs to the middle of a county road, and centrelines are a few metres off
SHOW_M, SHOW_END_M = 10.0, 2.0
NOT_PUBLIC = {'footway', 'path', 'cycleway', 'steps', 'pedestrian', 'bridleway', 'track', 'motorway'}
NAMED_ONLY = {'service', 'unknown', ''}         # without a name: a driveway, an alley or nobody knows
WIDE = {'trunk': 50.0, 'primary': 50.0, 'secondary': 30.0, 'tertiary': 30.0}        # highways have a wider right of way


def _text(v):
    s = '' if v is None else str(v).strip()
    return None if s.lower() in ('', 'nan', 'none') else s


def is_frontage_road(name, cls):
    c = (_text(cls) or '').lower()
    return c not in NOT_PUBLIC and (c not in NAMED_ONLY or _text(name) is not None)


def is_right_of_way(parcel, roads):
    """A parcel that is the road itself: long and thin, with the centreline along most of its length."""
    if parcel.area <= 0 or parcel.length ** 2 / parcel.area < 40:
        return False
    return sum(r.intersection(parcel).length for r in roads) >= 0.6 * parcel.length / 2


def _merged(roads):
    """[(line, name, class)] with the pieces of one road joined, so that a split in the data is no road end."""
    from shapely.ops import linemerge
    by = {}
    for g, n, c in roads:
        by.setdefault((_text(n), (_text(c) or '').lower()), []).extend(q for q in getattr(g, 'geoms', [g]) if q.geom_type == 'LineString' and q.length > 0)
    out = []
    for (n, c), parts in by.items():
        m = linemerge(parts) if len(parts) > 1 else parts[0] if parts else None
        out += [(q, n, c) for q in (getattr(m, 'geoms', [m]) if m is not None else [])]
    return out


def pieces(lot, roads, neighbours=(), reach=25.0, centre=0.0):
    """[(LineString, road name or None, 'along' | 'end')] of the outline that counts. roads: (line, name, class) in the
    same metres as the lot; neighbours: the other parcels around it. centre: where parcels meet in the middle of the road
    (no strip cut out for it, as in Montana), a centreline this close to the outline IS the boundary, on whichever side the
    maps put it; 0 = never."""
    from shapely.geometry import LineString, Point
    from shapely.ops import unary_union
    from shapely.prepared import prep
    ok = _merged([r for r in roads if is_frontage_road(r[1], r[2])])
    near = [r for r in ok if r[0].distance(lot) <= max(reach, WIDE.get(r[2], 0), END_REACH)]
    if not near:
        return []
    lines = [r[0] for r in ok]
    others = [o.buffer(0) for o in neighbours if o is not None and not o.is_empty]
    others = [o for o in others if o.intersection(lot).area < 0.5 * min(o.area, lot.area) and not is_right_of_way(o, lines)]
    block = unary_union(others) if others else None
    hit = prep(block) if block is not None else None

    def dead_end(line, at):
        return not line.is_ring and all(o is line or o.distance(at) > 1.0 for o in lines)

    def clear(m, q, inside):
        way = LineString([m, q])
        if way.length <= max(0.6, centre):
            return True
        way = LineString([way.interpolate(0.3), q])
        return way.intersection(lot).length <= inside and not (hit and hit.intersects(way) and way.intersection(block).length > 0.5)

    out = []
    cs = list(lot.exterior.coords)
    for (ax, ay), (bx, by) in zip(cs, cs[1:]):
        L = math.hypot(bx - ax, by - ay)
        if L < 0.05:
            continue
        ux, uy, k = (bx - ax) / L, (by - ay) / L, max(1, math.ceil(L / STEP))
        for i in range(k):
            p0, p1 = [(ax + (bx - ax) * j / k, ay + (by - ay) * j / k) for j in (i, i + 1)]
            m = Point((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)
            for d, g, n, c in sorted(((g.distance(m), g, n, c) for g, n, c in near), key=lambda t: t[0]):
                s = g.project(m)
                q = g.interpolate(s)
                r0, r1 = g.interpolate(max(0.0, s - 2)), g.interpolate(min(g.length, s + 2))
                rl = math.hypot(r1.x - r0.x, r1.y - r0.y) or 1.0
                tx, ty = (r1.x - r0.x) / rl, (r1.y - r0.y) / rl
                past = not g.is_ring and (s <= 0.01 or s >= g.length - 0.01) and abs((m.x - q.x) * tx + (m.y - q.y) * ty) > 2.0
                if past:                                    # beyond the last point of this road: only a road's end can face the lot
                    if d <= END_REACH and dead_end(g, q) and abs(ux * (m.x - q.x) + uy * (m.y - q.y)) / d <= FACING and clear(m, q, 0.5):
                        out.append((LineString([p0, p1]), n, 'end')); break
                elif d <= max(reach, WIDE.get(c, 0)) and abs(ux * tx + uy * ty) >= ALIGNED and clear(m, q, INSIDE):
                    out.append((LineString([p0, p1]), n, 'along')); break
    return out


def road_names(by, least=5.0, keep=()):
    """{road name or None: metres} -> {access_roads: the two longest names, road_count: every road that counts, one
    without a name included, unnamed_longest}. The same rule for the US, Flanders and the Netherlands."""
    by = {n: m for n, m in by.items() if m > least or n in keep}
    names = sorted((n for n in by if n), key=lambda n: -by[n]); rest = by.get(None, 0.0)
    return {'access_roads': names[:2], 'road_count': len(by), 'unnamed_longest': bool(names) and rest > by[names[0]]}


def along_text(f, name=str, word='along'):
    """"along A and B"; with more roads than names never the whole length on the names: "along 3 roads, the longest
    stretch on A"."""
    names = [n for n in f.get('access_roads') or [] if n]
    if names and (f.get('road_count') or 0) > len(names):
        return f"along {f['road_count']} roads, " + ('one of them ' if f.get('unnamed_longest') else 'the longest stretch on ') + name(names[0])
    return f'{word} ' + ' and '.join(map(name, names))


def frontage(lot, roads, neighbours=(), reach=25.0, centre=0.0):
    """The facts: frontage_m, access_road, access_roads (longest first, at most two), road_count (how many named roads count), frontage_end (the roads that only
    end at the lot), service_road (True when only a driveway or private lane is mapped here), lines (what the film draws)."""
    from shapely.ops import linemerge
    roads = list(roads)
    ps = pieces(lot, roads, neighbours, reach, centre)
    runs, total, kinds = [], 0.0, {}
    for key in dict.fromkeys((n, k) for _, n, k in ps):
        parts = [g for g, n, k in ps if (n, k) == key]
        m = linemerge(parts) if len(parts) > 1 else parts[0]
        for r in getattr(m, 'geoms', [m]):
            if r.length >= (SHOW_END_M if key[1] == 'end' else 3.0):        # a stray metre is noise in the maps
                runs.append(r); total += r.length
                kinds.setdefault(key[0], {}).setdefault(key[1], 0.0)
                kinds[key[0]][key[1]] += r.length
    got = road_names({n: sum(k.values()) for n, k in kinds.items()}, 10.0, [n for n, k in kinds.items() if 'end' in k])
    names = got['access_roads']
    joined = linemerge(runs) if len(runs) > 1 else runs[0] if runs else None
    return {'frontage_m': round(float(total), 1), 'access_road': names[0] if names else None, **got,
            'frontage_end': [n for n in names if 'along' not in kinds[n]] or ([''] if kinds and all('along' not in k for k in kinds.values()) else []),
            'service_road': not runs and any((_text(c) or '').lower() == 'service' and g.distance(lot) <= 5 for g, _, c in roads),
            'lines': [[[float(x), float(y)] for x, y in g.simplify(0.3).coords] for g in (getattr(joined, 'geoms', [joined]) if joined is not None else [])]}


# ------------------------------------------------------------------ how it is said
def shown(f):
    """Is there frontage to tell? From 10 m along a road; where a road ends on the lot, its own width is the fact."""
    return (f.get('frontage_m') or 0) >= (SHOW_END_M if f.get('frontage_end') else SHOW_M)


def feet(m):
    """Rounded to 10 ft; a short one to 5 ft (10 ft would be a fifth of it)."""
    v = m * 3.28084
    return f'{round(v / 5) * 5}' if v < 200 else f'{round(v / 10) * 10:,.0f}'


def where(f, public=False, home=False):
    """"along Brushy Ridge Trail", "at the end of Thunderbird Lane"."""
    from film_v2 import road_name
    what = 'the street' if home else 'the road'
    end, names = f.get('frontage_end') or [], [n for n in f.get('access_roads') or [] if n]
    along = [n for n in names if n not in end]
    if public or not names:
        return ('at the end of ' + (what if public else 'an unnamed road')) if end and not along else 'along ' + (what if public else 'an unnamed road')
    if (f.get('road_count') or 0) > len(names) and along:
        return along_text(dict(f, access_roads=along), road_name)
    parts = (['along ' + ' and '.join(map(road_name, along))] if along else []) + (['at the end of ' + ' and '.join(road_name(n) for n in end)] if end else [])
    return ' and '.join(parts)


def none_found(f):
    return ('Only a driveway or private lane is mapped here.' if f.get('service_road') else 'No mapped road touches the boundary.') + ' Check legal access.'
