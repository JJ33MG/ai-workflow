"""Belgium, Flanders: the parcel dossier from the region's own open data (the owner's "Geopunt").

Everything here comes from three official hosts, without keys:
  geo.api.vlaanderen.be        Digitaal Vlaanderen: CaPaKey, GRB (parcels, buildings, roads, watercourses, addresses),
                               orthophoto (OMW, 15 cm), DHM Vlaanderen (1 m lidar / 5 m), VMM flood maps, POI, RVV
  www.mercator.vlaanderen.be   Departement Omgeving: gewestplan and RUP (DSI), nature, heritage, OVAM soil files
The top half is pure (texts, cards, sheet rows, privacy check: test_be_flanders.py); the bottom half talks to the
services. Coordinates are Belgian Lambert 72 (EPSG:31370) until prep.py turns the scene into UTM 31N.
be_order.py is the command; README.md ("Belgium - Flanders") lists every source with its licence.

Nothing is invented: a lookup that fails is "Not available", a document that is not open data is named with the
office that issues it ("request it from ..."), and the open flood maps are never called the P- or G-score.
"""
import copy, io, json, math, os, re, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

import sheet_english as en
from photo_tiles import cut_out
from public_sample import name_leaks, school_kind

GEO = 'https://geo.api.vlaanderen.be/'
MERCATOR = 'https://www.mercator.vlaanderen.be/raadpleegdienstenmercatorpubliek/wfs'
ORTHO = {'service': 'OMW', 'layer': 'OMWRGB26VL', 'year': 2026, 'res_m': 0.15, 'key': 'omw-2026-15cm',
         'label': 'Flanders orthophoto winter 2026 (15 cm)'}
EPSG_L72, EPSG_UTM = 31370, 32631
ACRE = 4046.86
PROVINCES = {'1': 'Antwerp', '2': 'Flemish Brabant', '3': 'West Flanders', '4': 'East Flanders', '7': 'Limburg'}
WALLOON_BRABANT = ('25',)            # NIS 25xxx is Walloon Brabant: same first digit as Flemish Brabant


# =================================================================== pure: names and numbers
def parse_capakey(key):
    """'45027B0311/00N000' -> department, section, ground number, bis, exponent, power and the number as the
    cadastre writes it ('311N', '309P2', '309/2P2')."""
    m = re.match(r'^(\d{5})([A-Z])(\d{4})/(\d{2})([A-Z_])(\d{3})$', str(key or '').strip().upper())
    if not m:
        raise ValueError(f'not a CaPaKey (like 45027B0311/00N000): {key!r}')
    dep, sec, ground, bis, exp, power = m.groups()
    num = str(int(ground)) + (f'/{int(bis)}' if int(bis) else '') + (exp if exp != '_' else '') + (str(int(power)) if int(power) else '')
    return {'department': dep, 'section': sec, 'ground': int(ground), 'bis': int(bis), 'exponent': exp if exp != '_' else '',
            'power': int(power), 'number': num}


def province(nis):
    n = str(nis or '')
    return None if n[:2] in WALLOON_BRABANT else PROVINCES.get(n[:1])


def area_text(m2):
    return f'{m2 / 10000:.2f} ha' if m2 >= 10000 else f'{round(m2):,} m²'


def area_long(m2):
    """18,517 m² (1 ha 85 a 17 ca): the way a Belgian deed writes it. Metric only."""
    n = round(m2)
    ha, a, ca = n // 10000, n % 10000 // 100, n % 100
    return f"{n:,} m² ({f'{ha} ha ' if ha else ''}{a} a {ca:02d} ca)"


def dist_text(m):
    if m >= 1000:
        return f'{m / 1000:.1f} km'
    return f'{round(m)} m' if m < 10 else f'{round(m / 5) * 5} m'


def pct(x):
    return f'{round(x * 100)}%'


def fix_text(s):
    """Service texts: trims, and repairs UTF-8 that arrived read as Latin-1 ('â\\x80\\x93' is a dash)."""
    if s is None:
        return None
    s = str(s)
    if 'Ã' in s or 'â\x80' in s or 'Â' in s:
        try:
            s = s.encode('latin1').decode('utf8')
        except (UnicodeEncodeError, UnicodeDecodeError):
            pass
    return s.strip()


def tile_grid(x0, y0, x1, y1, res, max_px=2048):
    """Request windows of at most max_px pixels that cover the box, without overlap, on the grid of `res`
    (so a 15 cm photo is fetched pixel for pixel, not resampled by the server)."""
    i0, j0 = math.floor(x0 / res), math.floor(y0 / res)
    i1, j1 = math.ceil(x1 / res), math.ceil(y1 / res)
    out = []
    for j in range(j0, j1, max_px):
        for i in range(i0, i1, max_px):
            w, h = min(max_px, i1 - i), min(max_px, j1 - j)
            out.append(((i * res, j * res, (i + w) * res, (j + h) * res), w, h))
    return out


def download_plan(cx, cy, rp):
    """What be_order.py downloads around a parcel centre (Lambert 72) of radius rp: the photo at three resolutions
    for the three texture levels of prep.py (same extents as prep.py derives), with margins for the small rotation
    between Lambert 72 and UTM."""
    L2, L1, OUTER = max(620.0, 1.9 * rp), max(1500.0, 4.5 * rp), max(6400.0, 10 * rp)
    px2 = 2 * L2 / 8192
    res_n = ORTHO['res_m'] if px2 < 0.2 else round(px2 * 0.8, 2)
    res_m = max(0.6, math.floor(2 * L1 / 4096 * 0.82 * 10) / 10)
    res_o = round(2 * OUTER / 4096, 1)
    plan = {'L2': L2, 'L1': L1, 'OUTER': OUTER, 'c_half': max(800.0, 1.6 * rp)}
    for k, half, res in (('native', L2 * 1.03 + 30, res_n), ('mid', L1 * 1.03 + 50, res_m), ('outer', OUTER * 1.02 + 150, res_o)):
        tiles = tile_grid(cx - half, cy - half, cx + half, cy + half, res)
        plan[k] = {'res': res, 'tiles': tiles, 'bbox': (min(t[0][0] for t in tiles), min(t[0][1] for t in tiles),
                                                           max(t[0][2] for t in tiles), max(t[0][3] for t in tiles))}
    return plan


def tiff_from_multipart(body):
    """The WCS answers multipart (GML + TIFF): the TIFF part alone. Raises with the server's words when there is none."""
    i = min([p for p in (body.find(b'II*\x00'), body.find(b'MM\x00*')) if p >= 0], default=-1)
    if i < 0:
        raise ValueError('no TIFF in the answer: ' + body[:300].decode('utf8', 'replace'))
    if i == 0:
        return body
    first = body.split(b'\n', 1)[0]
    crlf = first.endswith(b'\r')
    boundary = first.strip()
    end = body.rfind((b'\r\n' if crlf else b'\n') + boundary)
    return body[i:end if end > i else len(body)]


# =================================================================== pure: geometry
def share_by(parcel, items):
    """Share of the parcel inside each labelled polygon: {label: share}, labels that miss it left out."""
    out = {}
    for geom, label in items:
        a = parcel.intersection(geom).area / parcel.area
        if a > 0.0005:
            out[label] = out.get(label, 0) + a
    return {k: round(min(v, 1.0), 3) for k, v in sorted(out.items(), key=lambda x: -x[1])}


# Wegenregister morphology that is no way in for a car: motorway and its ramps, pedestrian zone, foot/cycle path, tram, ferry
NO_ACCESS_MORF = {101, 107, 108, 113, 114, 116, 130}


def front_pieces(parcel, roads, reach=12, neighbours=()):
    """The pieces of the boundary that lie ALONG a public road: within `reach` of a centreline, running the same way
    as the road (within 50 degrees), with nothing but public domain between them and the road. So the first metres of
    a side line that leaves the road do not count, and neither does a boundary behind somebody else's lot (the notch
    around a neighbour's house plot). `roads`: (line, street name, morphology); `neighbours`: the other cadastral
    parcels around. Returns [(LineString, street name or None)], each at most 3 m long."""
    from shapely.geometry import LineString, Point
    from shapely.ops import nearest_points, unary_union
    ok = [(g, None if str(n or '').strip().lower() in ('', 'nvt', 'ng', 'none') else fix_text(n)) for g, n, morf in roads
          if morf not in NO_ACCESS_MORF and g.distance(parcel) < reach + 18]
    if not ok:
        return []
    parts = []
    for g, n in ok:
        parts += [(q, n) for q in getattr(g, 'geoms', [g]) if q.geom_type == 'LineString' and q.length > 0]
    others = [o for o in neighbours if o.intersection(parcel).area < 0.5 * min(o.area, parcel.area)]
    block = unary_union(others) if others else None
    cs = list(parcel.exterior.coords)
    out = []
    for (ax, ay), (bx, by) in zip(cs, cs[1:]):
        L = math.hypot(bx - ax, by - ay)
        if L < 0.05:
            continue
        k = max(1, math.ceil(L / 3.0))
        ux, uy = (bx - ax) / L, (by - ay) / L
        for i in range(k):
            p0 = (ax + (bx - ax) * i / k, ay + (by - ay) * i / k); p1 = (ax + (bx - ax) * (i + 1) / k, ay + (by - ay) * (i + 1) / k)
            m = Point((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)
            for d, g, n in sorted(((q.distance(m), q, n) for q, n in parts), key=lambda t: t[0]):
                if d > reach:
                    break
                s_ = g.project(m)
                r0, r1 = g.interpolate(max(0, s_ - 2)), g.interpolate(min(g.length, s_ + 2))
                rl = math.hypot(r1.x - r0.x, r1.y - r0.y)
                if rl > 0 and abs(ux * (r1.x - r0.x) + uy * (r1.y - r0.y)) / rl < 0.64:
                    continue                                # runs away from this road: a side line
                q = nearest_points(g, m)[0]
                way = LineString([m, q])
                if way.length > 0.6:
                    way = LineString([way.interpolate(0.3), q])
                    if way.intersection(parcel).length > 0.5 or (block is not None and way.intersection(block).length > 0.5):
                        continue                            # the lot itself or a neighbour's lies in between
                out.append((LineString([p0, p1]), n))
                break
    return out


def frontage(parcel, roads, reach=12, neighbours=()):
    """Road frontage: the boundary length along a public road (front_pieces()), and the streets it lies on (GRB
    Wegsegment). A Flemish cadastral parcel ends at the public domain, so the centreline lies a few metres outside it."""
    pcs = front_pieces(parcel, roads, reach, neighbours)
    if not pcs:
        return {'frontage_m': 0.0, 'access_road': None, 'access_roads': []}
    by = {}
    for g, n in pcs:
        if n:
            by[n] = by.get(n, 0) + g.length
    names = [n for n, L in sorted(by.items(), key=lambda x: -x[1]) if L > 5]
    return {'frontage_m': round(float(sum(g.length for g, _ in pcs)), 1), 'access_road': names[0] if names else None, 'access_roads': names[:2]}


def frontage_edge(parcel, roads, reach=12, neighbours=()):
    """The boundary pieces that count as frontage (the film highlights them), or None."""
    from shapely.ops import unary_union
    pcs = front_pieces(parcel, roads, reach, neighbours)
    return unary_union([g for g, _ in pcs]) if pcs else None


def frontage_reach(radius_m):
    """12-25 m from the centreline: wide on open land, narrow on a house lot (else the side lines count)."""
    return max(12, min(25, round(0.3 * radius_m)))


def sample_points(parcel, n=40):
    """About n points spread evenly inside the parcel (for map layers that can only be asked point by point)."""
    from shapely.geometry import Point
    step = max(math.sqrt(parcel.area / n), 0.5)
    x0, y0, x1, y1 = parcel.bounds
    pts = []
    y = y0 + step / 2
    while y < y1:
        x = x0 + step / 2
        while x < x1:
            if parcel.contains(Point(x, y)):
                pts.append((x, y))
            x += step
        y += step
    if not pts:
        p = parcel.representative_point()
        pts = [(p.x, p.y)]
    return pts


# =================================================================== pure: zoning and flood wording
ZONES_EN = {
    'woongebieden': 'Residential area',
    'woongebieden met landelijk karakter': 'Residential area with rural character',
    'woongebieden met cultureel, historische en/of esthetische waarde': 'Residential area of cultural, historical or aesthetic value',
    'woongebieden met culturele, historische en/of esthetische waarde': 'Residential area of cultural, historical or aesthetic value',
    'woonuitbreidingsgebieden': 'Residential expansion area (not yet buildable as such)',
    'woonparken': 'Residential park (low density)',
    'agrarische gebieden': 'Agricultural area',
    'landschappelijk waardevolle agrarische gebieden': 'Agricultural area of landscape value',
    'natuurgebieden': 'Nature area',
    'natuurgebieden met wetenschappelijke waarde of natuurreservaten': 'Nature reserve area',
    'bosgebieden': 'Forest area', 'groengebieden': 'Green area', 'parkgebieden': 'Park area', 'bufferzones': 'Buffer zone',
    'gebieden voor gemeenschapsvoorzieningen en openbaar nut': 'Community facilities and public utility area',
    'gebieden voor dagrecreatie': 'Day recreation area', 'gebieden voor verblijfrecreatie': 'Holiday accommodation area',
    'recreatiegebieden': 'Recreation area', 'industriegebieden': 'Industrial area',
    "gebieden voor ambachtelijke bedrijven en kmo's": 'Craft and small business area',
    'ontginningsgebieden': 'Extraction area', 'bestaande waterwegen': 'Waterway',
}


# shorter glosses for a card's big line (the sheet uses the full one)
ZONES_SHORT = {
    'woongebieden met landelijk karakter': 'Rural residential area',
    'landschappelijk waardevolle agrarische gebieden': 'Farmland of landscape value',
    'woongebieden met cultureel, historische en/of esthetische waarde': 'Residential, heritage value',
    'woongebieden met culturele, historische en/of esthetische waarde': 'Residential, heritage value',
    'woonuitbreidingsgebieden': 'Residential expansion area',
    'gebieden voor gemeenschapsvoorzieningen en openbaar nut': 'Community facilities area',
    'natuurgebieden met wetenschappelijke waarde of natuurreservaten': 'Nature reserve area',
}


def zone_singular(nl):
    """The gewestplan legend names its zones in the plural ('agrarische gebieden'); one lot lies in one
    'agrarisch gebied'. Unknown names are returned as they are."""
    t = re.sub(r'\s+', ' ', str(nl or '').strip())
    for a, b in ((r'gebieden\b', 'gebied'), (r'waardevolle agrarische gebied', 'waardevol agrarisch gebied'), (r'agrarische gebied', 'agrarisch gebied'),
                 (r'woonparken', 'woonpark'), (r'bufferzones', 'bufferzone'), (r'natuurreservaten', 'natuurreservaat'), (r'waterwegen', 'waterweg')):
        t = re.sub(a, b, t)
    return t


def zoning_short(nl):
    k = re.sub(r'\s+', ' ', str(nl or '').strip().lower())
    return ZONES_SHORT.get(k) or ZONES_EN.get(k)


def zone_name(nl):
    """A zone in the film's running text: English; a zone we have no English for keeps the plan's own words in brackets."""
    e = zoning_short(nl)
    return e[0].lower() + e[1:] if e else f'another zone ({zone_singular(nl)})'


def zoning_en(code, nl):
    """English gloss of a gewestplan zone, by its official Dutch name. None when we do not know it: then only the
    Dutch name is shown (nothing guessed)."""
    return ZONES_EN.get(re.sub(r'\s+', ' ', str(nl or '').strip().lower()))


def zoning_main(z):
    if not z or z.get('status') != 'ok' or not z.get('gewestplan'):
        return None
    g = sorted(z['gewestplan'], key=lambda x: -x['share'])
    return {'en': zoning_en(g[0].get('code'), g[0]['nl']), 'nl': g[0]['nl'], 'share': g[0]['share'], 'mixed': len(g) > 1}


WATERINFO = 'waterinfo.vlaanderen.be/informatieplicht'


def nog_prone(label):
    """Is a class of the 'van nature overstroombare gebieden' map flood-prone ground? The map also has the classes
    'Van natuure niet overstroombaar' (the service's spelling) and 'doorkruist door rivier maar geen sporen van
    overstroombaarheid', and combined classes that start with 'Combinatie'."""
    l = str(label or '').lower()
    return 'overstroombaar' in l and 'niet overstroombaar' not in l and 'geen sporen' not in l


def flood_summary(fl):
    """The open VMM maps (van nature overstroombaar, recent overstroomd, afgebakend overstromingsgebied), as a share
    of the parcel. They are background, NOT the P-score/G-score a seller must state: that comes from the free
    overstromingsrapport on waterinfo.vlaanderen.be, which is no open web service."""
    if not fl or fl.get('status') != 'sampled':
        return {'share': None, 'card_v': 'Not available', 'card_s': f'See waterinfo.be · P-score: {WATERINFO.split("/")[0]}',
                'sheet': f'Not available on the day this sheet was made. The official P-score and G-score are in the free flood report (overstromingsrapport) on {WATERINFO}.'}
    nog = {k: v for k, v in (fl.get('nog') or {}).items() if nog_prone(k)}
    share = fl.get('prone')
    if share is None:
        share = max([sum(nog.values()), fl.get('rog') or 0, fl.get('designated') or 0])
    share = round(min(share, 1.0), 3)
    parts = []
    if nog:
        parts.append('Naturally flood-prone (van nature overstroombaar, NOG): ' + ', '.join(f'{pct(v)} {en.nog_class(k)}' for k, v in nog.items()))
    else:
        parts.append('Naturally flood-prone (NOG map): none')
    parts.append(f"flooded since 1988 (ROG): {pct(fl['rog']) if fl.get('rog') else 'none'}")
    parts.append(f"designated flood area or bank zone (oeverzone): {pct(fl['designated']) if fl.get('designated') else 'none'}")
    if fl.get('wor'):
        parts.append(f"open land kept free for water, building ban (watergevoelig openruimtegebied): {pct(fl['wor'])}")
    sheet = ' · '.join(parts) + f". {fl.get('points', '?')} sample points. Background maps: not the P-score or G-score."
    if share >= 0.005:
        sheet = f'{pct(share)} of the lot is on at least one of the maps. ' + sheet       # the figure the film shows
        return {'share': share, 'card_v': f'≈ {pct(share)} flood-prone', 'card_s': f'Open VMM maps · official P-score: {WATERINFO.split("/")[0]}', 'sheet': sheet}
    return {'share': 0, 'card_v': 'Not on the open flood maps', 'card_s': f'NOG/ROG maps · official P-score: {WATERINFO.split("/")[0]}', 'sheet': sheet}


# =================================================================== pure: cards, overlay, privacy
def is_home(f):
    """A house on its lot: a main building in the GRB and at most 0.8 ha."""
    return (f.get('buildings') or {}).get('main', 0) > 0 and f['area_m2'] <= 8000


def _dem(f):
    return 'from 1 m lidar' if f.get('dem') == '1m' else 'from the 5 m height model (no lidar here)'


def _water_class(cat):
    c = str(cat or '').lower()
    for w, t in (('eerste', '1st-category watercourse'), ('tweede', '2nd-category watercourse'), ('derde', '3rd-category watercourse'), ('bevaarbaar', 'navigable waterway')):
        if w in c:
            return t
    return 'watercourse'


NATURE_EN = {'VEN': 'VEN network', 'Habitat': 'Natura 2000 (habitats)', 'Bird': 'Natura 2000 (birds)', 'Grassland': 'Protected grassland'}


def make_cards(f, public_sample=False):
    """Six cards, metric, English with the official Dutch term where it matters: size, terrain, frontage, flood maps,
    zoning, then for land protected nature / heritage / nearby water / elevation (first that applies), for a home
    the nearest school. public_sample: the frontage card names no street."""
    home = is_home(f)
    b = f.get('buildings') or {}
    cards = []
    if home:
        extra = f" and {b['annex']} outbuilding{'s' if b['annex'] != 1 else ''}" if b.get('annex') else ''
        cards.append({'k': 'Lot size', 'v': area_text(f['area_m2']), 's': f"house{extra} · {round(b.get('footprint_m2') or 0):,} m² footprint (GRB)"})
    else:
        built = 'no building in the GRB' if not (b.get('main') or b.get('annex')) else f"{(b.get('main') or 0) + (b.get('annex') or 0)} building(s) in the GRB"
        cards.append({'k': 'Size', 'v': area_text(f['area_m2']), 's': (f"{round(f['area_m2']):,} m² · " if f['area_m2'] >= 10000 else 'cadastral outline · ') + built})
    s = f['slope']
    gentle = s['acres_lt15'] / max(f['outline_acres'], 1e-6)
    if gentle >= 0.9:
        cards.append({'k': 'Lot terrain' if home else 'Terrain', 'v': 'Mostly level', 's': f"{pct(min(gentle, 1))} under 15% slope · {_dem(f)}"})
    elif home:
        cards.append({'k': 'Lot terrain', 'v': 'Sloping lot' if s['median_pct'] >= 8 else 'Gently sloping', 's': f"Median slope {s['median_pct']:.0f}% · {_dem(f)}"})
    else:
        cards.append({'k': 'Gentle ground (under 15% slope)', 'v': f"≈ {area_text(s['acres_lt15'] * ACRE)}", 's': f"Median slope {s['median_pct']:.0f}% · {_dem(f)}"})
    fr = f.get('frontage_m') or 0
    kind = 'street' if home else 'road'
    if fr >= 5:
        names = f.get('access_roads') or []
        cards.append({'k': f'{kind.title()} frontage', 'v': f'≈ {dist_text(fr)}',
                      's': f'of {kind} frontage · GRB road data' if public_sample else ('on ' + ' and '.join(names)) if names else 'on an unnamed public road (GRB)'})
    else:
        cards.append({'k': 'Road frontage', 'v': 'None found', 's': 'No public road in the GRB along the boundary · check access'})
    fs = flood_summary(f.get('flood'))
    cards.append({'k': 'Flood maps (VMM)', 'v': fs['card_v'], 's': fs['card_s']})
    zm = zoning_main(f.get('zoning'))
    if zm:
        rest = sorted((f['zoning']['gewestplan']), key=lambda x: -x['share'])[1:]
        sub = f"{zm['nl']} · {pct(zm['share'])}" if zm['mixed'] else f"{zm['nl']} · whole parcel"
        if zm['mixed']:
            more = f" · rest: {(zoning_short(rest[0]['nl']) or rest[0]['nl']).lower()}"
            sub += more if len(sub + more) <= 74 else ' of the parcel'
        if f['zoning'].get('rup') and len(sub) <= 60:
            sub += ' · RUP applies'
        cards.append({'k': 'Zoning (gewestplan)', 'v': zoning_short(zm['nl']) or 'See the Dutch zone name', 's': sub})
    else:
        cards.append({'k': 'Zoning (gewestplan)', 'v': 'Not available', 's': 'Ask the municipality'})
    sch = ((f.get('near') or {}).get('schools') or [])
    e = f['elev_m']
    elev = {'k': 'Elevation', 'v': (f'{e[0]:.0f}' if round(e[0]) == round(e[1]) else f'{e[0]:.0f}–{e[1]:.0f}') + ' m', 's': f'above sea level (TAW) · {_dem(f)}'}
    w = f.get('water') or {}
    if home:
        cards.append({'k': 'Nearest school', 'v': dist_text(sch[0][1]), 's': f'{school_kind(sch[0]) if public_sample else sch[0][0]} · straight line'} if sch else elev)
    elif f.get('nature'):
        n = sorted(f['nature'], key=lambda x: -x['share'])[0]
        cards.append({'k': 'Protected nature', 'v': NATURE_EN.get(n['kind'], n['kind']), 's': f"{pct(n['share'])} of the parcel · restrictions on use apply"})
    elif f.get('heritage'):
        h = f['heritage'][0]
        cards.append({'k': 'Heritage', 'v': h['type'][0].upper() + h['type'][1:], 's': f"{pct(h['share'])} of the parcel · Onroerend Erfgoed"})
    elif w.get('name') and w.get('distance_m', 9e9) <= 500:
        cards.append({'k': 'Water nearby', 'v': w['name'],
                      's': ('along the boundary' if w['distance_m'] <= 5 else f"{dist_text(w['distance_m'])} away") + ' · ' + _water_class(w.get('category'))})
    else:
        cards.append(elev)
    return cards


def overlay_texts(ov):
    """Every text an overlay.json can put on screen, for the old six cards and for the v2 moments alike (kicker,
    figure, sentence, source line, labels drawn on the land, credits)."""
    out = []

    def walk(x, key=None):
        if isinstance(x, str):
            if x and key not in ('id', 'shot', 'kind', 'channel'):
                out.append(x)
        elif isinstance(x, dict):
            for k, v in x.items():
                if k != 'film':                 # camera numbers, no text
                    walk(v, k)
        elif isinstance(x, (list, tuple)):
            for v in x:
                walk(v, key)
    walk(ov)
    return out


def _norm(s):
    return re.sub(r'\s+', ' ', re.sub(r'[^0-9a-zà-ÿ€$/]+', ' ', str(s).lower())).strip()


def sample_leaks(ov, f):
    """Texts of a public sample that still show the street, the house number, the postcode, the parcel key or a price,
    and for a home the name of a school, watercourse or protected area near it."""
    adr = f.get('address') or {}
    streets = {_norm(n) for n in list(f.get('access_roads') or []) + [f.get('access_road'), adr.get('street')] if n}
    key = str(f.get('capakey') or '')
    keys = {k for k in (_norm(key), _norm(key.split('/')[0]), key[:5]) if len(k) >= 5}
    leaks = name_leaks(overlay_texts(ov), f) if is_home(f) else []
    for t in overlay_texts(ov):
        n = _norm(t)
        for s in sorted(streets):
            if re.search(r'(?<![0-9a-zà-ÿ])' + re.escape(s) + r'(?![a-zà-ÿ])', n):
                leaks.append(f'street name "{s}": {t}')
                if adr.get('number') and re.search(re.escape(s) + r'\s*' + re.escape(_norm(adr['number'])) + r'(?![0-9])', n):
                    leaks.append(f'house number: {t}')
        if any(k in n for k in keys):
            leaks.append(f'parcel key: {t}')
        if adr.get('postcode') and re.search(r'(?<![0-9])' + re.escape(str(adr['postcode'])) + r'(?![0-9])', n):
            leaks.append(f'postcode: {t}')
        if '€' in t or '$' in t or re.search(r'\beur(o)?\b', n):
            leaks.append(f'price: {t}')
    return leaks


def overlay(f, cards, public_sample=False):
    home = is_home(f)
    town = f['municipality']
    sub = []
    sch = ((f.get('near') or {}).get('schools') or [])
    if sch:
        sub.append(f'school {dist_text(sch[0][1])}')
    zm = zoning_main(f.get('zoning'))
    if zm and zoning_short(zm['nl']):
        sub.append(zoning_short(zm['nl']).lower())
    credit1 = [f"Map data: Digitaal Vlaanderen (orthophoto {f['imagery'].get('layer', '')[6:8] and '20' + f['imagery']['layer'][6:8]}, DHM Vlaanderen II {'lidar' if f.get('dem') == '1m' else 'height model'}, GRB)",
               'Cadastral plan: FPS Finance', 'VMM flood maps', 'Departement Omgeving (DSI)', 'Gratis open data licentie Vlaanderen']
    credit2 = 'Terrain height exaggerated 1.3× · Boundary is the cadastral plan outline (GRB), not a surveyor’s measurement · Flood maps shown are not the official P- or G-score'
    ov = {'loc': {'k': f"{town}, {f['province']} · Belgium", 't': (f'Home on {area_text(f["area_m2"])}' if home else area_text(f['area_m2'])) + f' in {town}',
                  's': ' · '.join(sub) or f"{f['lat']:.4f}° N, {f['lon']:.4f}° E"},
          'pin': f"{area_text(f['area_m2'])} lot" if home else area_text(f['area_m2']), 'cards': cards,
          'end': 'Your home and its street, filmed without a drone.' if home else 'Your parcel, filmed without a drone.',
          'credit': [' · '.join(credit1), credit2]}
    if public_sample:
        ov['public_sample'] = True
        leaks = sample_leaks(ov, f)
        if leaks:
            raise SystemExit('public sample still shows private facts: ' + '; '.join(leaks))
    return ov


# =================================================================== pure: the texts of the edited film (film_v2.py)
# Which shot a moment sits in. A the opening, B from above (size, frontage), C the first look around (terrain, flood
# map, water), D the other side (bestemming, nature, right of pre-emption, school), E the pull-back (papers, closing).
V2_SHOTS = {'title': 'A', 'size': 'B', 'frontage': 'B', 'gentle': 'C', 'elevation': 'C', 'flood': 'C', 'water': 'C',
            'zoning': 'D', 'nature': 'D', 'preempt': 'D', 'school': 'D', 'request': 'E', 'summary': 'E'}
V2_DROP = ['elevation', 'school', 'water', 'preempt', 'nature']      # left out first when even the longest film is too full
V2_SPOT = 0.16          # a house lot between other houses: the ground further than 2-5 lot radii away is 16% darker, so the eye finds the lot
V2_TOTAL = (46.0, 66.0)                                              # the film is as long as its moments need, within this

# What a zone means for a buyer, in one plain line. Only for zones whose rule is the same everywhere (KB 28 Dec 1972);
# any other zone gets no such line.
ZONES_PLAIN = {
    'woongebieden': 'Zoned for housing.',
    'woongebieden met landelijk karakter': 'Zoned for housing and for farms.',
    'woonparken': 'Zoned for housing on large green lots.',
    'woonuitbreidingsgebieden': 'Reserved for housing later. Not building land yet.',
    'agrarische gebieden': 'Zoned for farming, not for housing.',
    'landschappelijk waardevolle agrarische gebieden': 'Zoned for farming, and the landscape is protected.',
    'natuurgebieden': 'Zoned as nature. Not building land.',
    'natuurgebieden met wetenschappelijke waarde of natuurreservaten': 'Zoned as a nature reserve. Not building land.',
    'bosgebieden': 'Zoned as forest. Not building land.',
    'parkgebieden': 'Zoned as park. Not building land.',
    'industriegebieden': 'Zoned for industry.',
}
# two words for a label drawn on the land
ZONES_LABEL = {'01': 'housing', '02': 'public use', '04': 'recreation', '07': 'nature', '08': 'forest', '09': 'farmland', '10': 'industry'}
# The gewestplan's own colours (woongebied red, agrarisch yellow, natuur and bos green, industrie purple, recreatie
# orange, gemeenschapsvoorzieningen blue), muted so they sit on a photo.
ZONE_COLORS = {'01': [0.86, 0.36, 0.30], '02': [0.42, 0.62, 0.86], '04': [0.93, 0.62, 0.30], '07': [0.40, 0.70, 0.42], '08': [0.30, 0.58, 0.36],
               '09': [0.96, 0.84, 0.40], '10': [0.62, 0.46, 0.78]}
IMPERIAL = re.compile(r"(?<![a-z])(ft|feet|foot|acres?|miles?|mi|sq ?ft|inch(es)?|yards?)(?![a-z])", re.I)


def zone_family(z):
    return str(z.get('code') or '')[:2]


def zone_label(z):
    return f"{pct(z['share'])} {ZONES_LABEL.get(zone_family(z), 'other zone')}"


NOT_SCORE = 'Not the official flood scores (P-score, G-score).'


def built_up(f):
    """Houses around (then film_v2 allows no low or slanted shot): GRB buildings within 200 m, or a home, or a small lot."""
    n = (f.get('near') or {}).get('buildings_200m')
    if n is not None:
        return n >= 5 or is_home(f)
    return bool(is_home(f) or f['area_m2'] <= 12000)


def pick_total(ms):
    """film_v2.pick_total() for Flanders: as long as the moments need to be read, plus a little air, between 46 and
    60 s. (Past 60 s film_v2.schedule() leaves moments out in V2_DROP order; it never shortens one.)"""
    import film_v2
    want = film_v2.fixed(ms) + sum(film_v2.need(m) for m in ms)
    return float(min(V2_TOTAL[1], max(V2_TOTAL[0], math.ceil(want * 1.04))))


def moments(f, public_sample=False):
    """film_v2.moments() for Flanders: one fact at a time, metric, in plain English for a buyer from abroad; the
    official Dutch term stands between brackets only where it helps to look the thing up (sheet_english.py is the
    guard, fact_check() fails on Dutch). Each with its source line. Same ids as the Texas film where the fact is the same (so its shots and drawings
    work), plus what Flanders has: bestemming, protected nature, right of pre-emption, the watercourse, and the
    papers that are still to be requested."""
    home = is_home(f)
    town = f['municipality']
    cad = 'GRB cadastral plan, Digitaal Vlaanderen'
    lidar = 'DHM Vlaanderen II, 1 m lidar' if f.get('dem') == '1m' else 'DHM Vlaanderen I, 5 m height model'
    a = area_text(f['area_m2'])
    b = f.get('buildings') or {}
    out = [{'id': 'title', 'k': f"{town} · {f['province']}, Belgium", 'v': (f'Home on {a}' if home else f'{a} of land') + f' in {town}', 's': '', 'src': None}]

    # --- size
    if home:
        fp = round(b.get('footprint_m2') or 0)
        out.append({'id': 'size', 'k': 'Lot size', 'v': a, 's': f'The house stands on {fp:,} m² of it.' if fp else 'With a house on it.', 'src': cad})
    else:
        s = (f"{round(f['area_m2']):,} m² on the cadastral plan." if f['area_m2'] >= 10000 else 'Measured on the cadastral plan.')
        s += ' No building on it.' if not (b.get('main') or b.get('annex')) else f" {(b.get('main') or 0) + (b.get('annex') or 0)} building(s) on it."
        out.append({'id': 'size', 'k': 'Size', 'v': a, 's': s, 'src': cad})

    # --- frontage
    fr = f.get('frontage_m') or 0
    kf = 'Street frontage' if home else 'Road frontage'
    roads = 'GRB road map, Digitaal Vlaanderen'
    if fr >= 5:
        names = [n for n in (f.get('access_roads') or []) if n]
        s = ('The side of the lot along the street.' if home else 'The sides of the lot along a public road.') if public_sample or not names else 'Along ' + ' and '.join(names) + '.'
        out.append({'id': 'frontage', 'k': kf, 'v': f'≈ {dist_text(fr)}', 's': s, 'src': roads, 'labels': [dist_text(fr)]})
    else:
        out.append({'id': 'frontage', 'k': kf, 'v': 'None found', 's': 'No public road touches the boundary. Check the right of way.', 'src': roads})

    # --- terrain: in flat Flanders the slope and the height are one idea; a real rise gets its own moment
    sl = f['slope']
    share = sl['acres_lt15'] / max(f['outline_acres'], 1e-6)
    e = f['elev_m']
    rise = e[1] - e[0]
    ev = f'{e[0]:.0f} m' if round(e[0]) == round(e[1]) else f'{e[0]:.0f}–{e[1]:.0f} m'
    kt = 'Lot terrain' if home else 'Terrain'
    if rise < 6:
        flat = 'Level ground' if share >= 0.9 else ('Sloping lot' if sl['median_pct'] >= 8 else 'Gently sloping')
        out.append({'id': 'gentle', 'k': kt, 'v': flat, 's': f"{ev} above sea level, " + ('nearly flat.' if share >= 0.9 else f"a typical slope of {sl['median_pct']:.0f}%."), 'src': lidar})
    else:
        if share >= 0.9:
            out.append({'id': 'gentle', 'k': kt, 'v': 'Mostly level', 's': f'{pct(min(share, 1))} of the lot slopes less than 15%.', 'src': lidar})
        elif home:
            out.append({'id': 'gentle', 'k': kt, 'v': 'Sloping lot' if sl['median_pct'] >= 8 else 'Gently sloping', 's': f"A typical slope of {sl['median_pct']:.0f}%.", 'src': lidar})
        else:
            out.append({'id': 'gentle', 'k': 'Gentle ground', 'v': f"≈ {area_text(sl['acres_lt15'] * ACRE)}", 's': 'Slopes less than 15%. The rest is steeper.', 'src': lidar})
        out.append({'id': 'elevation', 'k': 'Elevation', 'v': ev, 's': f'A rise of {rise:.0f} m across the lot.', 'src': lidar, 'labels': ['Low point', 'High point']})

    # --- flood: the open background maps, never called the score
    fs = flood_summary(f.get('flood'))
    vmm = 'VMM flood maps (NOG, ROG), sampled at points'
    if fs['share'] is None:
        out.append({'id': 'flood', 'k': 'Flood map', 'v': 'Not available', 's': NOT_SCORE, 'src': 'VMM flood maps'})
    elif fs['share'] >= 0.005:
        out.append({'id': 'flood', 'k': 'Flood map', 'v': f"{pct(fs['share'])} flood-prone",
                    's': 'In blue: ground that floods by nature. ' + NOT_SCORE, 'src': vmm})
    else:
        out.append({'id': 'flood', 'k': 'Flood map', 'v': 'Not on the flood maps',
                    's': 'Neither as flood-prone by nature nor as flooded since 1988. ' + NOT_SCORE, 'src': vmm})

    # --- water
    w = f.get('water') or {}
    if w.get('name') and w.get('distance_m', 9e9) <= 500:
        d = w['distance_m']
        cls = _water_class(w.get('category'))
        art = 'A ' + cls if cls != 'watercourse' else 'A watercourse'
        m = {'id': 'water', 'k': 'Water', 'v': w['name'], 's': f"{art}, " + ('on the boundary.' if d <= 5 else f"{dist_text(d)} from the boundary."),
             'src': 'Flemish Hydrographic Atlas (GRB)'}
        m['labels'] = [w['name']] if d <= 40 else [f"{w['name']}, {dist_text(d)}"]
        if home and public_sample:                  # a home we publish: its name plus the municipality would find the house
            m['v'] = 'On the boundary' if d <= 5 else f'{dist_text(d)} away'
            m['s'] = f'{art}.'
            m['labels'] = ['Watercourse'] if d <= 40 else [f'Watercourse, {dist_text(d)}']
        out.append(m)

    # --- zoning
    zm = zoning_main(f.get('zoning'))
    if zm:
        g = sorted(f['zoning']['gewestplan'], key=lambda x: -x['share'])
        plain = ZONES_PLAIN.get(re.sub(r'\s+', ' ', zm['nl'].strip().lower()), '')
        m = {'id': 'zoning', 'k': 'Zoning', 'v': zoning_short(zm['nl']) or 'See the zoning plan', 'src': 'Regional zoning plan, Departement Omgeving'}
        if zm['mixed']:
            rest = g[1]
            m['s'] = f"Zoning plan (gewestplan): {pct(zm['share'])} {zone_name(zm['nl'])}, {pct(rest['share'])} {zone_name(rest['nl'])}."
            m['labels'] = [zone_label(z) for z in g[:2]]
        else:
            m['s'] = 'In the zoning plan (gewestplan)' + (': ' + plain[0].lower() + plain[1:] if plain else '.' if zoning_short(zm['nl']) else f": {zone_name(zm['nl'])}.")
        m['s'] = m['s'].strip()
        if f['zoning'].get('rup'):
            m['s'] += ' A newer plan (RUP) also applies.'
        out.append(m)

    # --- nature, and the right of pre-emption that often comes with it
    if f.get('nature'):
        n = sorted(f['nature'], key=lambda x: -x['share'])[0]
        full = {'VEN': 'Lies in the Flemish Ecological Network (VEN): nature comes first there.',
                'Habitat': 'A European habitat area.',
                'Bird': 'A European bird area.',
                'Grassland': 'Historic permanent grassland: it may not be ploughed freely.'}.get(n['kind'], 'Rules on its use apply.')
        out.append({'id': 'nature', 'k': 'Protected nature',
                    'v': f"{pct(n['share'])} of the lot" if n['kind'] == 'VEN' else f"{pct(n['share'])} {NATURE_EN.get(n['kind'], 'protected area')}",
                    's': full, 'src': 'Nature layers, ANB (via Mercator)'})
    pre = f.get('preemption') or []
    if pre:
        who = 'The Flemish Region' if re.search(r'ecologisch|natuur', pre[0], re.I) else 'A public body'
        out.append({'id': 'preempt', 'k': 'Right of first refusal (voorkooprecht)', 'v': f'{who} may buy first',
                    's': (f"On {pct(f['preemption_share'])} of the lot, at" if 0 < (f.get('preemption_share') or 0) < 0.95 else 'At')
                         + ' the same price and conditions.', 'src': 'Register of first-refusal rights (RVV), Digitaal Vlaanderen'})

    # --- school (a home)
    sch = ((f.get('near') or {}).get('schools') or [])
    if home and sch:
        out.append({'id': 'school', 'k': 'Nearest school', 'v': f'{dist_text(sch[0][1])} away', 's': f'{school_kind(sch[0]) if public_sample else sch[0][0]}, in a straight line.', 'src': 'POI service, Onderwijs Vlaanderen',
                    'labels': [f'School, {dist_text(sch[0][1])}']})

    # --- the papers nobody can read from open data: named, with the office
    papers = ['Flood report (overstromingsrapport)', 'Soil certificate (bodemattest)', 'Planning extract (stedenbouwkundig uittreksel)']
    if home:
        papers.append('Energy (EPC) and asbestos certificates')
    out.append({'id': 'request', 'k': 'Still to request', 'v': 'Not in open data', 's': '\n'.join(papers), 'src': 'In this order from: waterinfo.vlaanderen.be, OVAM, the municipality' + (', the seller.' if home else '.'), 'src_plain': True})

    line = (f'A home on {a} in {town}' if home else f'{a} in {town}' + (f', with {dist_text(fr)} of road frontage' if fr >= 5 else ''))
    out.append({'id': 'summary', 'k': '', 'v': line + '.', 's': '', 'src': None})
    return out


def show_for(m, f, sc, geo):
    """film_v2.extra_show() for Flanders: what a moment draws on the land. `geo` is what be_order.local_geo() gives
    (local metres): frontage, flood_mask, zones, nature_mask, preempt_mask, water {lines, near_xy}, school_xy."""
    geo = geo or {}
    i = m['id']
    lab = m.get('labels') or []
    if i == 'flood' and geo.get('flood_mask') and '%' in m['v']:
        return {'kind': 'tint', 'channel': 'flood'}
    if i == 'zoning' and geo.get('zones') and len(geo['zones']) > 1 and lab:
        z = geo['zones'][:2]
        return {'kind': 'tint', 'channel': 'zones', 'colors': [ZONE_COLORS.get(x['family'], [0.8, 0.8, 0.8]) for x in z],
                'marks': [{'xy': x['xy'], 'label': l} for x, l in zip(z, lab)]}
    if i == 'nature' and geo.get('nature_mask'):
        return {'kind': 'tint', 'channel': 'nature'}
    if i == 'preempt' and geo.get('preempt_mask'):
        return {'kind': 'tint', 'channel': 'preempt'}
    if i == 'water' and lab and geo.get('water'):
        w = geo['water']
        if w.get('lines') and (f.get('water') or {}).get('distance_m', 9e9) <= 40:
            return {'kind': 'water', 'lines': w['lines'], 'at': w.get('near_xy'), 'label': lab[0]}
        if w.get('near_xy'):
            return {'kind': 'town', 'xy': w['near_xy'], 'label': lab[0]}
    if i == 'school' and lab and geo.get('school_xy'):
        return {'kind': 'town', 'xy': geo['school_xy'], 'label': lab[0]}
    return None


def fact_check(ov, f):
    """film_v2.fact_check() for Flanders: derives each moment's figure again from facts.json; returns what differs.
    Also: no text of a Flemish film is in feet, acres or miles."""
    ms = [dict(ov.get('title') or {}, id='title', k=ov['loc']['k'], v=ov['loc']['t'], s=ov['loc']['s'])] + list(ov['cards']) + [dict(ov.get('summary') or {}, id='summary', k='', v=ov['end'], s='')]
    by = {m['id']: m for m in ms}
    bad = []

    def want(mid, text, where='v'):
        m = by.get(mid)
        if m and str(text) not in str(m.get(where) or ''):
            bad.append(f'{mid}: "{m.get(where)}" does not carry "{text}" from facts.json')
    a = area_text(f['area_m2'])
    want('title', a); want('size', a); want('summary', a); want('title', f['municipality'], 'k'); want('title', 'Belgium', 'k')
    fr = f.get('frontage_m') or 0
    want('frontage', dist_text(fr) if fr >= 5 else 'None found')
    e = f['elev_m']
    if 'gentle' in by and by['gentle']['v'].startswith('≈'):
        want('gentle', area_text(f['slope']['acres_lt15'] * ACRE))
    for mid in ('gentle', 'elevation'):
        m = by.get(mid)
        if m and (mid == 'elevation' or 'above sea level' in (m.get('s') or '')):
            want(mid, f"{e[0]:.0f}", 's' if mid == 'gentle' else 'v'); want(mid, f"{e[1]:.0f}", 's' if mid == 'gentle' else 'v')
    fs = flood_summary(f.get('flood'))
    if 'flood' in by:
        if fs['share']:
            want('flood', pct(fs['share']))
        elif '%' in by['flood']['v']:
            bad.append('flood: a share is shown but the open maps show none on the lot')
        want('flood', NOT_SCORE, 's')
        if re.search(r'\bsafe\b|no (flood )?risk', (by['flood']['v'] + ' ' + by['flood']['s']).lower()):
            bad.append('flood: the open maps never say safe')
    zm = zoning_main(f.get('zoning'))
    if 'zoning' in by and zm:
        want('zoning', zoning_short(zm['nl']) or 'See the zoning plan')
        if zm['mixed'] or not zoning_short(zm['nl']):
            want('zoning', zone_name(zm['nl']), 's')
        if zm['mixed']:
            want('zoning', pct(zm['share']), 's')
    if 'school' in by:
        want('school', school_kind(f['near']['schools'][0]) if ov.get('public_sample') else f['near']['schools'][0][0], 's'); want('school', dist_text(f['near']['schools'][0][1]))
    if 'nature' in by:
        want('nature', pct(sorted(f['nature'], key=lambda x: -x['share'])[0]['share']))
    if 'preempt' in by:
        if not f.get('preemption'):
            bad.append('preempt: a right of pre-emption is shown but none is in facts.json')
        else:
            want('preempt', 'at the same price and conditions' if 0 < (f.get('preemption_share') or 0) < 0.95 else 'At the same price and conditions', 's')
            if 0 < (f.get('preemption_share') or 0) < 0.95:
                want('preempt', pct(f['preemption_share']), 's')
    if 'water' in by:
        private = is_home(f) and ov.get('public_sample')
        if not private:
            want('water', f['water']['name'])
        if f['water']['distance_m'] > 5:
            want('water', dist_text(f['water']['distance_m']), 'v' if private else 's')
    if 'request' in by:
        want('request', 'bodemattest', 's'); want('request', 'overstromingsrapport', 's')
    for m in ms:
        if m['id'] not in ('title', 'summary') and not m.get('src'):
            bad.append(f"{m['id']}: no source line")
    for t in overlay_texts(ov):
        if IMPERIAL.search(t):
            bad.append(f'not metric: "{t}"')
    return bad + en.film_dutch(overlay_texts(ov), f)


def credits_v2(f, ve=1.0, public_sample=False):
    yr = '20' + f['imagery']['layer'][6:8] if f.get('imagery', {}).get('layer') else ''
    c1 = [f"Digitaal Vlaanderen (orthophoto {yr}, DHM Vlaanderen II, GRB)".replace(' ,', ','), 'FPS Finance (cadastral plan)', 'VMM', 'Departement Omgeving', 'ANB',
          'free open-data licence (Gratis open data licentie Vlaanderen)']
    c2 = ['The boundary is the cadastral plan, not a survey', 'The flood map is not the P- or G-score']
    if ve > 1.001:
        c2.append(f'Terrain height exaggerated {ve:.1f}×')
    return ['Sources: ' + ' · '.join(c1), ' · '.join(c2), 'Film by PlotFlight']


# =================================================================== pure: the sheet
def _listed(items, fmt, none):
    """None (the lookup failed) is 'Not available'; an empty list is the service's own 'nothing here'."""
    if items is None:
        return 'Not available on the day this sheet was made.'
    return '; '.join(fmt(i) for i in items[:3]) + (f' (+{len(items) - 3} more)' if len(items) > 3 else '') if items else none


def sheet_rows(f):
    """Every fact with its source, short enough for one page (make_sheet.py fails a longer sheet)."""
    home = is_home(f)
    k = parse_capakey(f['capakey'])
    DV = 'Digitaal Vlaanderen'
    adr = (f.get('address') or {}).get('text')
    rows = [('Location', f"{adr if adr else f['municipality']}, {f['province']}, Belgium · {f['lat']:.5f}° N, {f['lon']:.5f}° E", f'CaPaKey + GRB addresses ({DV})'),
            ('Parcel', f"CaPaKey {f['capakey']} · {fix_text(f.get('department') or '').strip('/').replace('/', ' / ')} · section {k['section']}, number {k['number']}",
             f"GRB parcels (administratief perceel), {DV}; cadastral plan of FPS Finance, situation {f.get('fiscal_date') or 'see GRB'}"),
            ('Size', f"{area_long(f['area_m2'])} by the cadastral plan outline; the area in the deed can differ.", 'Computed from the GRB parcel polygon')]
    b = f.get('buildings')
    bt = 'Not available on the day this sheet was made.' if b is None else \
        (f"{b['main']} main building(s), {b['annex']} outbuilding(s), {round(b['footprint_m2']):,} m² footprint ({pct(b['footprint_m2'] / f['area_m2'])} of the lot)." if b['main'] or b['annex'] else 'No building on the parcel in the GRB.')
    src_b = f'GRB buildings (gebouw aan de grond), {DV}'
    if home:
        hr = f.get('housing_registers')
        bt += ' Housing-quality registers: not available.' if hr is None else (' On a housing-quality register (' + '; '.join(hr['hits']) + ').' if hr.get('hits')
                                                                               else ' Not on the VIVOO list of unfit homes nor in the register of repair orders.')
        src_b += ' · POI service, Wonen in Vlaanderen'
    rows.append(('Buildings', bt, src_b))
    e, s = f['elev_m'], f['slope']
    dem = 'DHM Vlaanderen II, 1 m lidar terrain model' if f.get('dem') == '1m' else 'DHM Vlaanderen I, 5 m (no 1 m lidar for this parcel)'
    rows.append(('Elevation & slope', f"{e[0]:.1f}–{e[1]:.1f} m above sea level (TAW) · median slope {s['median_pct']:.0f}% · under 15%: {area_text(s['acres_lt15'] * ACRE)} · 15–30%: {area_text(s['acres_15_30'] * ACRE)} · 30%+: {area_text(s['acres_ge30'] * ACRE)}", f'{dem} ({DV})'))
    fr = f.get('frontage_m') or 0
    rows.append(('Road frontage', (f"≈ {dist_text(fr)}" + (' on ' + ' and '.join(f['access_roads']) if f.get('access_roads') else ' on an unnamed public road')) if fr >= 5
                 else 'No public road found along the boundary; check access and rights of way (erfdienstbaarheden).', f'GRB road segments (wegsegment), {DV} + parcel outline'))
    z = f.get('zoning') or {}
    if z.get('status') == 'ok' and z.get('gewestplan'):
        zt = '; '.join(f"{pct(g['share'])} " + en.with_term(zoning_en(g.get('code'), g['nl']) or 'zone', g['nl']) for g in z['gewestplan'][:3])
        if z.get('overlays'):
            zt += ' · overlay (' + ', '.join(z['overlays'][:2]) + ')'
        zt += f". Regional plan ({z['gewestplan'][0].get('plan') or 'gewestplan'})."
        zt += (' A newer implementation plan (RUP) also applies and overrides the regional plan where it sets a zone (' + '; '.join(f"{r['name']}: {r['zone']}" for r in z['rup'][:2]) + ').') if z.get('rup') \
            else ' No newer implementation plan (RUP) on the parcel in the DSI layers.'
    elif z.get('status') == 'ok':
        zt = 'No zone of the regional plan (gewestplan) found on the parcel in the DSI layer; ask the municipality.'
    else:
        zt = 'Not available on the day this sheet was made; ask the municipality.'
    rows.append(('Zoning (gewestplan)', zt, 'Regional plan (gewestplan) and RUP layers of the DSI, Departement Omgeving (Mercator)'))
    fs = flood_summary(f.get('flood'))
    rows.append(('Flood maps (VMM)', fs['sheet'], 'VMM flood maps (NOG, ROG, overstromingsgebieden en oeverzones), geo.api.vlaanderen.be/VMM; WOR: DSI'))
    rows.append(('P-score / G-score', f'Not an open web service, so not on this sheet: read both (classes A–D) in the free flood report (overstromingsrapport) on {WATERINFO}. A seller must state them in every advert.', 'Flood-information duty of a seller (informatieplicht), VMM / CIW'))
    w = f.get('water')
    rows.append(('Water nearby', 'Not available.' if w is None else (f"{w['name'] or 'unnamed watercourse'} ({_water_class(w.get('category'))}) " + ('along the boundary' if w['distance_m'] <= 5 else f"{dist_text(w['distance_m'])} from the parcel")) if w else 'No watercourse of the Flemish water atlas (VHA) within 600 m.',
                 f'GRB watercourses (VHA-waterloopsegment), {DV}'))
    rows.append(('Nature', _listed(f.get('nature'), lambda n: f"{NATURE_EN.get(n['kind'], n['kind'])}: {pct(n['share'])} ({n['name']})" if n.get('name') else f"{NATURE_EN.get(n['kind'], n['kind'])} ({pct(n['share'])}{', ' + {'verbod': 'changing it is banned', 'vergunningsplicht': 'changing it needs a permit'}.get(n['note'], 'status: ' + str(n['note'])) if n.get('note') else ''})",
                                   'Not in VEN/IVON, a Natura 2000 area or a protected permanent grassland.'), 'VEN, EU habitat and bird areas, protected grassland (HPG), ANB/INBO via Mercator'))
    rows.append(('Heritage', _listed(f.get('heritage'), lambda h: f"{en.heritage_type(h['type'])}, {pct(h['share'])} of the lot ({h['name']})", 'No protected or listed heritage on the parcel (monument, landscape, townscape, archaeology).'), 'Flemish heritage agency (Onroerend Erfgoed) via Mercator'))
    pre, sub = f.get('preemption'), f.get('subdivision')
    pt = 'Pre-emption: not available.' if pre is None else ('Right of pre-emption (voorkooprecht): ' + '; '.join(en.preempt_theme(x) for x in pre) + '.' if pre else 'No Flemish right of pre-emption (RVV themes; municipal rights are not in this layer).')
    st = 'Subdivision files (verkaveling): not available.' if sub is None else (
        'Subdivision file (verkaveling): ' + '; '.join(f"{v['number']}, {v['date']} ({v['what']}, {v['state']})" for v in sub[:2]) + '.' if sub
        else 'No subdivision file (verkaveling) since 2018 in the Omgevingsloket; the municipality has the older ones.')
    rows.append(('Pre-emption', pt, f'Right of pre-emption layers (RVV), {DV}'))
    rows.append(('Subdivision', st, 'Omgevingsloket subdivision layer via Mercator'))       # 17 rows: make_sheet.py then sets the smaller type that fits the page
    sf = f.get('soil_files') or {}
    soil = ('OVAM file on the parcel: ' + '; '.join(f"{x['dossier']}{', ' + x['date'] if x.get('date') else ''} ({x['type']})" for x in sf['files'][:2]) + '. ') if sf.get('files') else \
        ('No OVAM soil-investigation file drawn on the parcel. ' if sf.get('status') == 'ok' else 'OVAM file layer not available. ')
    rows.append(('Soil certificate (bodemattest)', soil + 'That is not the soil certificate (bodemattest), which every transfer needs: request it from OVAM (paid, per parcel).', 'OVAM soil investigations and clean-ups (bodemonderzoeken en saneringen) via Mercator'))
    near = f.get('near') or {}
    np_ = [f"{n} {dist_text(d)}" for n, d, t in (near.get('schools') or [])[:2]]
    if near.get('kern') and near['kern']['distance_m'] <= 300:
        np_.append(('inside a' if near['kern']['distance_m'] <= 1 else dist_text(near['kern']['distance_m']) + ' from a') + f" mapped village core ({near['kern']['type']})")
    if f.get('agri_region'):
        np_.append(f"farming region {f['agri_region']}")
    rows.append(('Schools & surroundings', (' · '.join(np_) + ' (straight line). ' if np_ else 'No school found within 5 km in the POI service. ') + 'Stations and bus stops are not on this sheet.', f'POI service (Onderwijs Vlaanderen), village cores 2022 (kernen), farming regions (landbouwstreken), {DV} / Mercator'))
    todo = ['cadastral income (kadastraal inkomen) and the name on the title: FPS Finance (kadastraal uittreksel)',
            f"permits, breaches and the binding planning extract (stedenbouwkundig uittreksel): municipality of {f['municipality']}", 'soil map: DOV', 'easements and mortgages: notary']
    if home:
        todo.insert(2, 'EPC and asbestos certificate: seller')
    rows.append(('Not in open data', 'To request: ' + '; '.join(todo) + '.', 'Named so nothing is assumed'))
    return [(a, b, c) for a, b, c in rows]


def sheet_meta(f, map_span_m):
    adr = (f.get('address') or {}).get('text')
    a_ = f.get('address') or {}
    # one title line: street and number with the town (postcode and country are in the Location row)
    where = f"{a_.get('street')} {a_.get('number')}, {f['municipality']}" if is_home(f) and adr else f"{f['municipality']}, {f['province']} (Belgium)"
    return {'title': (f"Home on {area_text(f['area_m2'])}" if is_home(f) else area_text(f['area_m2'])) + ' · ' + where,
            'sub': f"Property sheet built from Flemish open data on {time.strftime('%d %b %Y')}",
            'page': 'A4', 'hero_caption': 'The lot as the film shows it (outline: cadastral plan)',
            'map_caption': f"Aerial, {f['imagery']['label']}, north up, ~{map_span_m:.0f} m across",
            'disclaimer': "The boundary is the cadastral plan outline (GRB), not a surveyor's measurement. The flood maps are open background maps, not the P-score or G-score. "
                          "Zoning is read from the digital plans; only the municipality's planning extract (stedenbouwkundig uittreksel) is binding. Not a valuation and not legal advice. "
                          "Sources: Digitaal Vlaanderen (orthophoto, DHM Vlaanderen, GRB, CaPaKey, POI, RVV) · FPS Finance (cadastral plan) · VMM · Departement Omgeving · Onroerend Erfgoed · ANB/INBO · OVAM, "
                          "under the Flemish free open-data licences (Gratis open data licentie Vlaanderen, modellicentie gratis hergebruik)."}


def public_facts(f):
    """What goes into facts.json: the dossier as gathered. qa.py refuses a facts file with the words of the Texas
    owner fields, so no service text with them may slip in (the POI service marks its publisher with one)."""
    out = copy.deepcopy(f)
    txt = json.dumps(out).lower()
    for w in ('owner', 'mail_addr', 'name_care'):
        if w in txt:
            raise ValueError(f'facts carry the word "{w}": a raw service field was stored')
    return out


def clean_poi(p):
    return {'name': fix_text(p.get('NAAM')), 'type': fix_text(p.get('POITYPE'))}


# =================================================================== network
def http(url, params=None, timeout=120, tries=3):
    if params:
        url += ('&' if '?' in url else '?') + urllib.parse.urlencode(params)
    err = None
    for i in range(tries):
        try:
            with urllib.request.urlopen(url, timeout=timeout) as r:
                return r.read()
        except Exception as e:                      # a refused or slow service: wait and try again
            err = e
            time.sleep(4 * (i + 1) if i < tries - 1 else 0)
    raise RuntimeError(f'{url[:160]}: {err}')


def wfs(base, layer, bbox, limit=4000):
    """Features of a WFS layer in a Lambert 72 box, as (properties, shapely geometry)."""
    from shapely.geometry import shape
    out, start = [], 0
    while True:
        j = json.loads(http(base, dict(service='WFS', version='2.0.0', request='GetFeature', typeNames=layer, outputFormat='application/json',
                                       srsName=f'EPSG:{EPSG_L72}', count=1000, startIndex=start,
                                       bbox=','.join(f'{v:.2f}' for v in bbox) + f',urn:ogc:def:crs:EPSG::{EPSG_L72}')))
        fs = j.get('features') or []
        out += [(x['properties'], shape(x['geometry'])) for x in fs if x.get('geometry')]
        start += 1000
        if len(fs) < 1000 or len(out) >= limit:
            return out


def _box(poly, pad):
    x0, y0, x1, y1 = poly.bounds
    return (x0 - pad, y0 - pad, x1 + pad, y1 + pad)


def parcel_by_capakey(key):
    """The parcel polygon (Lambert 72) and its names from the CaPaKey service."""
    from shapely.geometry import shape
    parse_capakey(key)
    a, b = key.strip().upper().split('/')
    j = json.loads(http(f'{GEO}capakey/v2/parcel/{a}/{b}', dict(geometry='full', srs=EPSG_L72)))
    g = shape(json.loads(j['geometry']['shape']))
    return {'capakey': j['capakey'], 'nis': j['municipalityCode'], 'municipality': j['municipalityName'], 'department': j.get('departmentName'),
            'section': j.get('sectionCode'), 'addresses': j.get('adres') or [], 'geom': g}


def parcel_at(x, y):
    """The CaPaKey of the administrative parcel under a Lambert 72 point (GRB)."""
    from shapely.geometry import Point
    for p, g in wfs(GEO + 'GRB/wfs', 'GRB:ADP', (x - 2, y - 2, x + 2, y + 2)):
        if g.contains(Point(x, y)):
            return p['CAPAKEY']
    raise SystemExit('no cadastral parcel under that point (public domain, or outside Flanders)')


def _soft(fn, default=None):
    try:
        return fn()
    except Exception as e:
        print('   fact failed:', getattr(fn, '__name__', 'lookup'), str(e)[:200], flush=True)
        return default


def flood_points(area_m2):
    """How many points the flood maps are asked at: about 40 on a house lot, up to 110 on a field (a point every ~16 m
    on 3 ha), so the shares are finer and the film can tint the flood-prone part."""
    return int(max(40, min(110, round(area_m2 / 250))))


def prone_cells(pts, flags, parcel):
    """The flood-prone part as a shape: the grid cell of every sample point that is flood-prone, joined, corners
    rounded, cut to the parcel. It is as exact as the points are: a cell is `step` across. None when nothing is prone."""
    from shapely.geometry import box
    from shapely.ops import unary_union
    hit = [p for p, fl in zip(pts, flags) if fl]
    if not hit:
        return None
    xs = sorted({round(x, 3) for x, _ in pts})
    step = min((b - a for a, b in zip(xs, xs[1:]) if b - a > 0.01), default=math.sqrt(parcel.area / max(len(pts), 1)))
    h = step / 2 + 0.01
    g = unary_union([box(x - h, y - h, x + h, y + h) for x, y in hit])
    g = g.buffer(step * 0.35).buffer(-step * 0.7).buffer(step * 0.35)        # round the stair steps, drop single spikes
    g = g.intersection(parcel)
    return None if g.is_empty else g


def flood_sample(poly, keep=None):
    """VMM flood maps at 40-110 points in the parcel (the service has no vector download): shares per map. `keep`
    (a dict) receives 'flood_l72': the flood-prone part as a shape, for the film's tint."""
    pts = sample_points(poly, flood_points(poly.area))
    layers = 'NatOverstrGeb,RecOvstrGeb,OvstrGebOeverZ'

    def one(p):
        x, y = p
        j = json.loads(http(GEO + 'VMM/wms', dict(service='WMS', version='1.3.0', request='GetFeatureInfo', layers=layers, query_layers=layers, crs=f'EPSG:{EPSG_L72}',
                                                  bbox=f'{x - 1},{y - 1},{x + 1},{y + 1}', width=3, height=3, i=1, j=1, info_format='application/geo+json', feature_count=20), tries=5))
        hit = {'nog': set(), 'rog': False, 'des': False}
        for ft in j.get('features') or []:
            ln, pr = ft.get('layerName'), ft.get('properties') or {}
            if ln == 'NatOverstrGeb':
                hit['nog'].add(fix_text(pr.get('LBLNATOORZ')) or 'onbekend')
            elif ln == 'RecOvstrGeb':
                hit['rog'] = True
            elif ln == 'OvstrGebOeverZ':
                hit['des'] = True
        return hit
    with ThreadPoolExecutor(3) as ex:           # more at once and the service answers 503
        hits = list(ex.map(one, pts))
    n = len(hits)
    nog = {}
    for h in hits:
        for lab in h['nog']:
            nog[lab] = nog.get(lab, 0) + 1 / n
    flags = [bool(h['rog'] or h['des'] or any(nog_prone(l) for l in h['nog'])) for h in hits]
    prone = sum(flags) / n
    if keep is not None:
        keep['flood_l72'] = prone_cells(pts, flags, poly)
    return {'status': 'sampled', 'points': n, 'nog': {k: round(v, 3) for k, v in sorted(nog.items(), key=lambda x: -x[1])},
            'rog': round(sum(h['rog'] for h in hits) / n, 3), 'designated': round(sum(h['des'] for h in hits) / n, 3), 'prone': round(prone, 3)}


def gather(key, sc=None):
    """The whole dossier of one parcel. `sc` is prep.py's scene.json (elevation, slope, radius); without it those
    facts are left out (be_order.py always has it)."""
    from shapely.geometry import Point
    from shapely.ops import unary_union
    from pyproj import Transformer
    P = parcel_by_capakey(key)
    prov = province(P['nis'])
    if not prov:
        raise SystemExit(f"{P['municipality']} (NIS {P['nis']}) is not in the Flemish Region: this dossier only covers Flanders")
    poly = P['geom']
    if poly.geom_type == 'MultiPolygon':
        poly = max(poly.geoms, key=lambda g: g.area)
    c = poly.centroid
    lon, lat = Transformer.from_crs(EPSG_L72, 4326, always_xy=True).transform(c.x, c.y)
    rp = max(math.hypot(x - c.x, y - c.y) for x, y in poly.exterior.coords)
    f = {'country': 'BE', 'region': 'Flanders', 'municipality': P['municipality'], 'county': P['municipality'], 'province': prov, 'nis': P['nis'],
         'capakey': P['capakey'], 'prop_id': P['capakey'], 'geo_id': '', 'department': fix_text(P['department']), 'section': P['section'],
         'parcel_number': parse_capakey(P['capakey'])['number'], 'area_m2': round(poly.area, 1), 'gis_acres': poly.area / ACRE, 'outline_acres': poly.area / ACRE,
         'legal_acres': None, 'legal_desc': '', 'market_value': None, 'land_value': None, 'imp_value': None, 'situs': None, 'city': None,
         'lat': lat, 'lon': lon, 'center_l72': [round(c.x, 2), round(c.y, 2)], 'radius_m': round(rp, 1),
         'imagery': {'fine': ORTHO['key'], 'outer': ORTHO['key'], 'label': ORTHO['label'], 'layer': ORTHO['layer'], 'res_m': ORTHO['res_m']}}
    if sc:
        f.update({'elev_m': [sc['zmin_m'], sc['zmax_m']], 'elev_ft': [f"{round(sc['zmin_m'] * 3.28084 / 10) * 10:,.0f}", f"{round(sc['zmax_m'] * 3.28084 / 10) * 10:,.0f}"],
                  'slope': sc['slope'], 'dem': sc['dem']})
    G, M = GEO + 'GRB/wfs', MERCATOR
    geo = {}                    # shapes the film draws on the land; never written to facts.json

    def adp():
        r = [p for p, g in wfs(G, 'GRB:ADP', _box(poly, 1)) if p.get('CAPAKEY') == P['capakey']]
        return r[0].get('FISCDATUM') if r else None

    def buildings():
        main = annex = 0; area = 0.0
        around = wfs(G, 'GRB:GBG', _box(poly, 200))
        geo['buildings_200m'] = sum(1 for p, g in around if g.distance(poly) <= 200)
        for p, g in around:
            a = g.intersection(poly).area
            if a >= 4 and a >= 0.3 * g.area:            # a neighbour's wall on the line is not a building on this lot
                area += a
                if p.get('TYPE') == 1: main += 1
                else: annex += 1
        return {'main': main, 'annex': annex, 'footprint_m2': round(area, 1)}

    def roads():
        segs = [(g, p.get('LSTRNM') if str(p.get('LSTRNM') or 'nvt') not in ('nvt', 'ng') else p.get('RSTRNM'), p.get('MORF')) for p, g in wfs(G, 'GRB:Wegsegment', _box(poly, 60))]
        nb = [g for p, g in wfs(G, 'GRB:ADP', _box(poly, 30)) if p.get('CAPAKEY') != P['capakey']]
        geo['frontage_l72'] = frontage_edge(poly, segs, frontage_reach(rp), nb)
        return frontage(poly, segs, frontage_reach(rp), nb)

    def water():
        """The watercourse to name: one on the boundary before one further off, and of those the highest category
        with a name (the Zwalmbeek before the nameless ditch beside it)."""
        rank = lambda cat: next((i for i, w in enumerate(('bevaarbaar', 'eerste', 'tweede', 'derde')) if w in str(cat or '').lower()), 9)
        segs = wfs(G, 'GRB:WLAS', _box(poly, 600))
        c = sorted(((g.distance(poly) > 15, not fix_text(p.get('NAAM')), rank(p.get('LBLCATC')) if g.distance(poly) <= 15 else 0, g.distance(poly), p)
                    for p, g in segs), key=lambda t: t[:4])
        if not c:
            return {}
        far, noname, _, d, p = c[0]
        if noname:                                  # nothing named on the boundary: the nearest named one, if any
            named = [t for t in c if not t[1]]
            if named:
                d, p = min((t[3], i) for i, t in enumerate(named))[0], named[min((t[3], i) for i, t in enumerate(named))[1]][4]
        name = fix_text(p.get('NAAM')) or None
        # its course near the lot, for the film: every segment with the same name (or the one segment when nameless)
        course = [g for pp, g in segs if pp is p or (name and fix_text(pp.get('NAAM')) == name)]
        geo['water_l72'] = unary_union(course).intersection(poly.buffer(max(4 * rp, 250)))
        return {'name': name, 'category': fix_text(p.get('LBLCATC')), 'distance_m': round(d, 1)}

    def zoning():
        gw = [(g, (fix_text(p.get('svnaam')), p.get('legende'), fix_text(p.get('naam')))) for p, g in wfs(M, 'lu:lu_gwp_gv', _box(poly, 2))]
        sh = share_by(poly, gw)
        gp = [{'code': k[1], 'nl': k[0], 'share': v, 'plan': k[2]} for k, v in sh.items() if v >= 0.01]
        geo['zones_l72'] = [(z['code'], unary_union([g for g, k in gw if k[1] == z['code'] and k[0] == z['nl']]).intersection(poly)) for z in gp]
        ov = [fix_text(p.get('svnaam')) for p, g in wfs(M, 'lu:lu_gwp_ov', _box(poly, 2)) if g.intersection(poly).area > 0.02 * poly.area]
        rup = []
        for lay in ('lu:lu_gemrup_gv', 'lu:lu_prorup_gv', 'lu:lu_gewrup_gv'):
            for p, g in wfs(M, lay, _box(poly, 2)):
                a = g.intersection(poly).area / poly.area
                if a > 0.02:
                    rup.append({'name': fix_text(p.get('naam')), 'zone': fix_text(p.get('svnaam')), 'share': round(a, 3), 'level': lay.split('_')[1].replace('rup', '') + ' RUP'})
        return {'status': 'ok', 'gewestplan': gp, 'overlays': sorted(set(x for x in ov if x)), 'rup': sorted(rup, key=lambda r: -r['share'])}

    def nature():
        out, shapes = [], {}
        for lay, kind, nm in (('ps:ps_ven', 'VEN', 'naam'), ('ps:ps_hbtrl', 'Habitat', 'naam'), ('ps:ps_vglrl', 'Bird', 'naam'), ('ps:ps_hpg_bsch_grsl', 'Grassland', None)):
            hits = [(g, (fix_text(p.get(nm)) if nm else None, fix_text(p.get('statuut')) if not nm else None)) for p, g in wfs(M, lay, _box(poly, 2))]
            for (name, note), s in share_by(poly, hits).items():
                if s >= 0.01:
                    out.append({'kind': kind, 'name': name, 'share': s, **({'note': note} if note else {})})
                    shapes.setdefault(kind, []).extend(g for g, _ in hits)
        out = sorted(out, key=lambda x: -x['share'])
        if out:                                     # the film tints the layer it names: the largest one
            geo['nature_l72'] = unary_union(shapes[out[0]['kind']]).intersection(poly)
        return out

    def heritage():
        out = []
        for lay in ('ps:ps_bes_monument', 'ps:ps_bes_land', 'ps:ps_bes_sd_gezicht', 'ps:ps_bes_arch_site', 'ps:ps_bes_ovgzone', 'ps:ps_vast_be', 'ps:ps_vast_le', 'am:am_erfgls', 'ps:ps_unesco_kern'):
            hits = [(g, (fix_text(p.get('type_naam')) or lay.split(':')[1], fix_text(p.get('naam')))) for p, g in wfs(M, lay, _box(poly, 2))]
            for (typ, name), s in share_by(poly, hits).items():
                if s >= 0.01:
                    out.append({'type': typ, 'name': name, 'share': s})
        return sorted(out, key=lambda x: -x['share'])

    def preemption():
        caps = http(GEO + 'RVV/wfs', dict(service='WFS', request='GetCapabilities')).decode('utf8', 'replace')
        themes = re.findall(r'<Name>(RVV:[^<]+)</Name>\s*<Title>([^<]*)</Title>', caps)
        out, shapes = [], []
        for lay, title in themes:
            hit = [g for p, g in wfs(GEO + 'RVV/wfs', lay, _box(poly, 2)) if g.intersection(poly).area > 0.01 * poly.area]
            if hit:
                out.append(fix_text(title).replace('RVV ', '').replace('Rvv ', ''))
                if not shapes:
                    shapes = hit                    # the film shows the first theme it names
        if shapes:
            geo['preempt_l72'] = unary_union(shapes).intersection(poly)
            geo['preemption_share'] = round(min(1.0, geo['preempt_l72'].area / poly.area), 3)
        return out

    def subdivision():
        out = []
        for p, g in wfs(M, 'lu:lu_omv_vk_v2', _box(poly, 2)):
            if g.intersection(poly).area > 0.05 * poly.area:
                out.append({'what': fix_text(p.get('handeling_omschrijving')), 'number': str(p.get('projectnummer')), 'state': fix_text(p.get('huidige_toestand')), 'date': str(p.get('datum_huidige_toestand'))})
        return out

    def soil_files():
        out = []
        for p, g in wfs(M, 'so:so_bodsan_info', _box(poly, 2)):
            if g.intersection(poly).area > 0.01 * poly.area:
                dates = [p.get(k) for k in ('datum_bsp', 'datum_bbo', 'datum_obo', 'datum_sbo', 'datum_eeo') if p.get(k)]
                out.append({'dossier': str(p.get('dossier_id')), 'type': fix_text(p.get('opdrachttype_hoogstconform')), 'date': max(dates) if dates else None})
        return {'status': 'ok', 'files': out}

    def wor():
        return round(sum(g.intersection(poly).area for p, g in wfs(M, 'lu:lu_wor_gv', _box(poly, 2))) / poly.area, 3) or None

    def near():
        pois = wfs(GEO + 'POI/wfs', 'POI:POI', _box(poly, 5000), limit=8000)
        sch, where = {}, {}
        for p, g in pois:
            if p.get('THEMA') == 'Onderwijs' and p.get('CATEGORIE') in ('Basisonderwijs', 'Secundair onderwijs'):
                cp = clean_poi(p)
                d = g.distance(poly)
                if cp['name'] and (cp['name'] not in sch or d < sch[cp['name']][1]):
                    sch[cp['name']] = [cp['name'], round(d, 0), cp['type']]
                    where[cp['name']] = g
        if sch:
            geo['school_l72'] = where[min(sch.values(), key=lambda x: x[1])[0]]
        reg = None
        if (f.get('buildings') or {}).get('main'):
            reg = {'status': 'ok', 'hits': sorted({fix_text(p.get('POITYPE')) for p, g in pois if p.get('CATEGORIE') == 'Woningkwaliteit' and poly.contains(g)
                                                    and 'conformiteitsattest' not in str(p.get('POITYPE')).lower()})}
        kern = None
        ks = [(g.distance(poly), fix_text(p.get('kernbewoni'))) for p, g in wfs(M, 'lu:lu_klv_kern_vlaa_2022_v3', _box(poly, 4000))]
        if ks:
            d, t = min(ks)
            kern = {'type': t, 'distance_m': round(d, 0)}
        return {'schools': sorted(sch.values(), key=lambda x: x[1])[:3], 'kern': kern}, reg

    def agri():
        j = json.loads(http(GEO + 'ALV/wms', dict(service='WMS', version='1.3.0', request='GetFeatureInfo', layers='lbstrbel', query_layers='lbstrbel', crs=f'EPSG:{EPSG_L72}',
                                                  bbox=f'{c.x - 1},{c.y - 1},{c.x + 1},{c.y + 1}', width=3, height=3, i=1, j=1, info_format='application/geo+json')))
        return fix_text(j['features'][0]['properties'].get('NAAM')) if j.get('features') else None

    def address():
        hits = [p for p, g in wfs(G, 'GRB:Adres', _box(poly, 2)) if poly.contains(g) and p.get('STATUS') == 2]
        if not hits:
            return None
        p = sorted(hits, key=lambda p: (str(p.get('HUISNR')), str(p.get('BUSNR'))))[0]
        return {'street': fix_text(p.get('STRAATNM')), 'number': str(p.get('HUISNR')), 'postcode': str(p.get('POSTCODE')), 'text': fix_text(p.get('ADRESNAAM')), 'count': len(hits)}

    f['buildings'] = _soft(buildings)
    with ThreadPoolExecutor(6) as ex:
        futs = {k: ex.submit(_soft, fn, d) for k, fn, d in (
            ('fiscal_date', adp, None), ('_roads', roads, None), ('water', water, None), ('zoning', zoning, {'status': 'failed'}), ('nature', nature, None),
            ('heritage', heritage, None), ('preemption', preemption, None), ('subdivision', subdivision, None), ('soil_files', soil_files, {'status': 'failed'}),
            ('_wor', wor, None), ('_near', near, None), ('agri_region', agri, None), ('address', address, None),
            ('flood', lambda: flood_sample(poly, geo), {'status': 'failed'}))}
        r = {k: v.result() for k, v in futs.items()}
    rd = r.pop('_roads') or {'frontage_m': 0.0, 'access_road': None, 'access_roads': []}
    nr = r.pop('_near')
    w = r.pop('_wor')
    f.update(r); f.update(rd)
    if f['flood'].get('status') == 'sampled':
        f['flood']['wor'] = w
    f['near'], f['housing_registers'] = nr if nr else ({}, None)
    if geo.get('preemption_share') is not None:
        f['preemption_share'] = geo.pop('preemption_share')
    if geo.get('buildings_200m') is not None:
        f['near']['buildings_200m'] = geo.pop('buildings_200m')
    return f, poly, geo


# =================================================================== rasters (photo and height) for prep.py
def _write_tif(path, arr, bbox, nodata=None):
    import rasterio
    from rasterio.transform import from_bounds
    h, w = arr.shape[-2:]
    cnt = 1 if arr.ndim == 2 else arr.shape[0]
    with rasterio.open(path, 'w', driver='GTiff', width=w, height=h, count=cnt, dtype=arr.dtype, crs=f'EPSG:{EPSG_L72}', transform=from_bounds(*bbox, w, h),
                       compress='deflate', tiled=True, nodata=nodata) as d:
        d.write(arr if arr.ndim == 3 else arr[None])


def fetch_ortho(plan, raw, log=print):
    """The photo for prep.py: raw/img (native + mid) and raw/img_outer. The files are GeoTIFFs with the name ending
    prep.py globs for (*.jp2); GDAL reads them by content. The mid tiles leave out the ground of the native photo
    (photo_tiles.py). Until 26 Dec that ground was painted black, which left a dark hairline round the near photo."""
    import numpy as np
    from PIL import Image
    os.makedirs(os.path.join(raw, 'img'), exist_ok=True); os.makedirs(os.path.join(raw, 'img_outer'), exist_ok=True)
    nb = plan['native']['bbox']
    jobs = [(k, i, t) for k in ('native', 'mid', 'outer') for i, t in enumerate(plan[k]['tiles'])]

    def one(job):
        k, i, (bbox, w, h) = job
        path = os.path.join(raw, 'img_outer' if k == 'outer' else 'img', f"{'a' if k == 'native' else 'b' if k == 'mid' else 'c'}_{k}_{i:03d}.jp2")
        if os.path.exists(path):
            return
        b = http(f"{GEO}{ORTHO['service']}/wms", dict(service='WMS', version='1.3.0', request='GetMap', layers=ORTHO['layer'], styles='', crs=f'EPSG:{EPSG_L72}',
                                                      bbox=','.join(f'{v:.3f}' for v in bbox), width=w, height=h, format='image/tiff'), timeout=180)
        a = np.array(Image.open(io.BytesIO(b)).convert('RGB')).transpose(2, 0, 1)
        if a.shape[1:] != (h, w):
            raise RuntimeError(f'ortho tile {a.shape} is not {h}x{w}')
        for n, (part, box_) in enumerate(cut_out(a, bbox, nb) if k == 'mid' else [(a, bbox)]):
            q = path if n == 0 else path.replace('.jp2', f'_{n}.jp2')
            _write_tif(q + '.tmp', part, box_)
            os.replace(q + '.tmp', q)
    Image.MAX_IMAGE_PIXELS = None
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(one, jobs))
    log(f"   ortho {ORTHO['layer']}: {len(plan['native']['tiles'])} tiles at {plan['native']['res']} m, {len(plan['mid']['tiles'])} at {plan['mid']['res']} m, {len(plan['outer']['tiles'])} at {plan['outer']['res']} m")


def fetch_dem(cx, cy, plan, raw, log=print):
    """DHM Vlaanderen II terrain model at 1 m around the parcel and DHM Vlaanderen I at 5 m for the far ground.
    Returns (lidar paths, far paths) for prep.py's order.json."""
    import numpy as np
    import rasterio
    from rasterio.io import MemoryFile
    os.makedirs(os.path.join(raw, 'dem'), exist_ok=True)

    def cover(name, cov, half, res, chunk):
        path = os.path.join(raw, 'dem', name + '.tif')
        if os.path.exists(path):
            return path
        x0, y0 = math.floor(cx - half), math.floor(cy - half)
        n = int(math.ceil(2 * half / res))
        out = np.full((n, n), -9999, np.float32)
        wins = [(i, j) for j in range(0, n, chunk) for i in range(0, n, chunk)]

        def one(ij):
            i, j = ij
            w, h = min(chunk, n - i), min(chunk, n - j)
            bx0, by1 = x0 + i * res, y0 + n * res - j * res
            b = http(GEO + f'DHMV/wcs?service=WCS&version=2.0.1&request=GetCoverage&coverageId={cov}&format=image/tiff&subset=x({bx0},{bx0 + w * res})&subset=y({by1 - h * res},{by1})', timeout=240)
            with MemoryFile(tiff_from_multipart(b)) as m, m.open() as s:
                a = s.read(1).astype(np.float32)
            if a.shape != (h, w):
                raise RuntimeError(f'{cov}: got {a.shape}, asked {h}x{w}')
            a[(a < -500) | (a > 1000) | ~np.isfinite(a)] = -9999
            out[j:j + h, i:i + w] = a
        with ThreadPoolExecutor(3) as ex:
            list(ex.map(one, wins))
        _write_tif(path, out, (x0, y0, x0 + n * res, y0 + n * res), nodata=-9999)
        log(f'   {cov}: {n}x{n} at {res} m, {float((out > -9000).mean()) * 100:.0f}% with data')
        return path
    near = cover('dtm1m', 'DHMVII_DTM_1m', plan['c_half'] + 400, 1.0, 1500)
    far = cover('dtm5m', 'DHMVI_DTM_5m', plan['OUTER'] + 1000, 5.0, 1500)
    return [near], [far]
