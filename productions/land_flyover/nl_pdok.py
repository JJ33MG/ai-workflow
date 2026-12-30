"""The Netherlands: the parcel dossier from the national open data platform PDOK (the Dutch "Geopunt").

Everything here comes from two official hosts, without keys:
  api.pdok.nl       OGC API Features: BRK kadastrale kaart (parcels), BAG (buildings with bouwjaar, addresses), BGT
                    (water, road surfaces), NWB (road centrelines with street names), bestuurlijke gebieden, Natura
                    2000, RCE heritage, Wkpb public-law restrictions, BRP crop parcels, the water boards' dikes
                    (keringen), their protection zones and water-level areas, funderingsproblematiek, TOP10NL
  service.pdok.nl   luchtfoto (orthoHR 8 cm, WMS), AHN height model (DTM and DSM 0.5 m, WCS), Ruimtelijke plannen
                    (bestemmingsplannen, WMS GetFeatureInfo with geometry), ROR flood-risk areas, BRO bodemkaart
The top half is pure (texts, moments, sheet rows, privacy check: test_nl_pdok.py); the bottom half talks to the
services. Coordinates are RD New (EPSG:28992), heights NAP, until prep.py turns the scene into UTM 31N or 32N.
nl_order.py is the command; README.md ("Netherlands") lists every source with its licence.

Nothing is invented: a lookup that fails is "Not available", a document that is not on PDOK is named with the office
that issues it, and the dike and flood-area facts are never called a flood-risk rating.

The geometry and text helpers that are the same in Flanders are taken from be_flanders.py (BE_NAMES;
test_nl_pdok.py fails when one of them is gone).
"""
import copy, io, json, math, os, re, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor

import be_flanders as be
import sheet_english as en
import us_frontage
from photo_tiles import cut_out
from public_sample import name_leaks

BE_NAMES = ('dist_text', 'pct', 'tile_grid', 'share_by', 'front_pieces', 'sample_points', 'overlay_texts', '_norm', 'IMPERIAL', 'pick_total', '_listed',
            '_soft', 'V2_SPOT', 'V2_TOTAL', 'fix_text', 'frontage_reach')
dist_text, pct, tile_grid, share_by, sample_points, overlay_texts, IMPERIAL, pick_total = \
    be.dist_text, be.pct, be.tile_grid, be.share_by, be.sample_points, be.overlay_texts, be.IMPERIAL, be.pick_total
_norm, _listed, _soft, fix_text, frontage_reach, V2_SPOT = be._norm, be._listed, be._soft, be.fix_text, be.frontage_reach, be.V2_SPOT

API = 'https://api.pdok.nl/'
SVC = 'https://service.pdok.nl/'
RD_URI = 'http://www.opengis.net/def/crs/EPSG/0/28992'
EPSG_RD = 28992
ORTHO = {'wms': SVC + 'hwh/luchtfotorgb/wms/v1_0', 'layer': 'Actueel_orthoHR', 'res_m': 0.08, 'key': 'pdok-orthohr-8cm', 'max_px': 2500,
         'label': 'PDOK aerial photo (8 cm)'}
TONE = ((0.76, 1.0), (0.78, 1.0), (0.84, 0.97))            # exponent and factor for red, green, blue (tone())
AHN = SVC + 'rws/ahn/wcs/v1_0'
PLANS = SVC + 'kadaster/ruimtelijke-plannen/wms/v1_0'
ACRE = 4046.86
MINUS = '−'
LIWO = 'LIWO (basisinformatie-overstromingen.nl)'


# =================================================================== pure: names and numbers
def parse_kad(text):
    """A kadastrale aanduiding as the Kadaster writes it: kadastrale gemeente (its name, or its 5-character AKR code
    like BSR00), sectie (1-2 letters), perceelnummer. 'BSR00 I 258', 'bsr00-i-258', 'Beemster I 258'."""
    s = re.sub(r'\s+', ' ', str(text or '').strip())
    m = re.match(r'^([A-Za-z]{3}\d{2})[ \-]([A-Za-z]{1,2})[ \-](\d{1,5})$', s)
    if m:
        code, sec, num = m.group(1).upper(), m.group(2).upper(), int(m.group(3))
        return {'code': code, 'gemeente': None, 'section': sec, 'number': num, 'text': f'{code} {sec} {num}'}
    m = re.match(r"^(.*[A-Za-zÀ-ÿ.)])\s+([A-Za-z]{1,2})\s+(\d{1,5})$", s)
    if m and not re.search(r'\d', m.group(1)):
        g, sec, num = m.group(1).strip(), m.group(2).upper(), int(m.group(3))
        return {'code': None, 'gemeente': g, 'section': sec, 'number': num, 'text': f'{g} {sec} {num}'}
    raise ValueError(f'not a kadastrale aanduiding (like "BSR00 I 258" or "Beemster I 258"): {text!r}')


def utm_epsg(lon):
    """The Netherlands lies in two UTM zones: 31N west of 6 degrees east, 32N east of it."""
    return 32631 if lon < 6.0 else 32632


def area_text(m2):
    return f'{m2 / 10000:.2f} ha' if m2 >= 10000 else f'{round(m2):,} m²'


def area_long(m2):
    """42,460 m² (4 ha 24 a 60 ca): the way a Dutch deed writes it."""
    n = round(m2)
    ha, a, ca = n // 10000, n % 10000 // 100, n % 100
    return f"{n:,} m² ({f'{ha} ha ' if ha else ''}{a} a {ca:02d} ca)"


def nap(z):
    """A height the Dutch way: '−4.1 m NAP', '+3.0 m NAP' (NAP is about mean sea level)."""
    v = round(z + 0.0, 1)
    return f"{'+' if v > 0 else MINUS if v < 0 else ''}{abs(v):.1f} m NAP"


def nap_range(e):
    a, b = round(e[0], 1), round(e[1], 1)
    if a == b:
        return nap(a)
    sign = lambda v: ('+' if v > 0 else MINUS if v < 0 else '') + f'{abs(v):.1f}'
    return f'{sign(a)} to {sign(b)} m NAP'


def nap_headline(e):
    """The figure of the elevation moment. 'below sea level' only when the whole lot is below NAP."""
    lo, hi = round(e[0], 1), round(e[1], 1)
    mid = round((e[0] + e[1]) / 2, 1)
    if hi < 0:
        return {'v': f'{abs(mid):.1f} m below sea level', 'below': True}
    if lo >= 0:
        return {'v': (f'{lo:.1f} m above sea level' if lo == hi else f'{lo:.1f} to {hi:.1f} m above sea level'), 'below': False}
    return {'v': f'{MINUS}{abs(lo):.1f} to +{hi:.1f} m, around sea level', 'below': False}


def download_plan(cx, cy, rp, src_res=None):
    """What nl_order.py downloads around a parcel centre (RD) of radius rp: the photo at three resolutions for the
    three texture levels of prep.py (same extents as prep.py derives). The margins are wider than in Flanders: RD New
    is turned up to 3 degrees against UTM (zone 32 in the east)."""
    src_res = src_res or ORTHO['res_m']
    L2, L1, OUTER = max(620.0, 1.9 * rp), max(1500.0, 4.5 * rp), max(6400.0, 10 * rp)
    px2 = 2 * L2 / 8192
    res_n = src_res if px2 < 0.2 else round(px2 * 0.8, 2)
    res_m = max(0.6, math.floor(2 * L1 / 4096 * 0.82 * 10) / 10)
    res_o = round(2 * OUTER / 4096, 1)
    plan = {'L2': L2, 'L1': L1, 'OUTER': OUTER, 'c_half': max(800.0, 1.6 * rp)}
    for k, half, res in (('native', L2 * 1.06 + 30, res_n), ('mid', L1 * 1.06 + 50, res_m), ('outer', OUTER * 1.06 + 150, res_o)):
        tiles = tile_grid(cx - half, cy - half, cx + half, cy + half, res, ORTHO['max_px'])
        plan[k] = {'res': res, 'tiles': tiles, 'bbox': (min(t[0][0] for t in tiles), min(t[0][1] for t in tiles),
                                                           max(t[0][2] for t in tiles), max(t[0][3] for t in tiles))}
    return plan


def fill_gaps(a):
    """AHN's terrain model has no value under water and buildings. Fills each gap from the nearest measured cell (a
    ditch gets the height of its bank) and returns (filled, share that was empty)."""
    import numpy as np
    m = np.isnan(a)
    share = float(m.mean())
    if share in (0.0, 1.0):
        return a, share
    from scipy.ndimage import distance_transform_edt
    idx = distance_transform_edt(m, return_distances=False, return_indices=True)
    return a[tuple(idx)], share


def height_from(dsm, dtm, inside):
    """Height of a building: the surface model inside its footprint (90th percentile) minus the ground around it
    (median of the terrain model within the window, outside the footprint). None without ground values."""
    import numpy as np
    ground = dtm[~inside & np.isfinite(dtm)]
    top = dsm[inside & np.isfinite(dsm)]
    if ground.size < 5 or top.size < 3:
        return None
    return round(float(np.percentile(top, 90) - np.median(ground)), 1)


# =================================================================== pure: geometry
def ditch_along(parcel, water, reach=4.0):
    """How much of the boundary runs along water (a sloot): the boundary within `reach` of a BGT water surface.
    Returns {'ditch_m', 'edge'} with the edge as lines for the film."""
    from shapely.ops import unary_union
    near = [w for w in water if w.distance(parcel) <= reach]
    if not near:
        return {'ditch_m': 0.0, 'edge': None}
    edge = parcel.exterior.intersection(unary_union(near).buffer(reach))
    if edge.is_empty or edge.length < 3:
        return {'ditch_m': 0.0, 'edge': None}
    return {'ditch_m': round(float(edge.length), 1), 'edge': edge}


def blocking_neighbours(others, public_surfaces, share=0.5):
    """Of the other cadastral parcels, those that really lie between a lot and the road. A Dutch road often has its
    own parcel with the verge and the roadside ditch: a parcel that is mostly BGT road or water surface is public
    domain and does not block the frontage."""
    from shapely.ops import unary_union
    if not public_surfaces:
        return list(others)
    pub = unary_union(public_surfaces)
    return [o for o in others if o.area > 0 and o.intersection(pub).area / o.area < share]


def frontage(parcel, roads, reach=12, neighbours=()):
    """Road frontage as in Flanders (be_flanders.front_pieces): boundary along a public road, nothing private in
    between. `roads`: (line, street name, None)."""
    pcs = be.front_pieces(parcel, roads, reach, neighbours)
    if not pcs:
        return {'frontage_m': 0.0, 'access_road': None, 'access_roads': []}
    by = {}
    for g, n in pcs:
        by[n or None] = by.get(n or None, 0) + g.length
    got = us_frontage.road_names(by); names = got['access_roads']
    return {'frontage_m': round(float(sum(g.length for g, _ in pcs)), 1), 'access_road': names[0] if names else None, **got}


def frontage_edge(parcel, roads, reach=12, neighbours=()):
    from shapely.ops import unary_union
    pcs = be.front_pieces(parcel, roads, reach, neighbours)
    return unary_union([g for g, _ in pcs]) if pcs else None


# =================================================================== pure: bestemming
# bestemmingshoofdgroep (the national standard SVBP 2012) -> English gloss, colour family of the film, plain line
ZONE_GROUPS = {
    'agrarisch': ('Agricultural', '09', 'For farming, not housing.'),
    'agrarisch met waarden': ('Agricultural with landscape or nature value', '09', 'Zoned for farming, with protected landscape or nature value.'),
    'wonen': ('Residential', '01', 'Zoned for housing.'),
    'woongebied': ('Residential area', '01', 'Zoned for housing.'),
    'tuin': ('Garden', '03', 'Zoned as garden with a house: no main building here.'),
    'natuur': ('Nature', '07', 'Zoned as nature. Not building land.'),
    'bos': ('Forest', '08', 'Zoned as forest. Not building land.'),
    'groen': ('Green space', '08', 'Zoned as green space.'),
    'recreatie': ('Recreation', '04', 'Zoned for recreation.'),
    'sport': ('Sports', '04', 'Zoned for sports.'),
    'bedrijf': ('Business', '10', 'Zoned for business.'),
    'bedrijventerrein': ('Business park', '10', 'Zoned as a business park.'),
    'maatschappelijk': ('Community facilities', '02', 'Zoned for community facilities.'),
    'gemengd': ('Mixed use', '02', ''), 'centrum': ('Town centre', '02', ''), 'detailhandel': ('Retail', '10', ''), 'horeca': ('Hotels and catering', '10', ''),
    'kantoor': ('Offices', '10', ''), 'dienstverlening': ('Services', '10', ''), 'cultuur en ontspanning': ('Culture and leisure', '04', ''),
    'verkeer': ('Traffic', '02', 'Zoned as road or traffic area.'), 'water': ('Water', '02', 'Zoned as water.'), 'overig': ('Other', '02', ''),
}
ZONES_LABEL = {'01': 'housing', '03': 'garden', '02': 'public use', '04': 'recreation', '07': 'nature', '08': 'forest', '09': 'farmland', '10': 'business'}
ZONE_COLORS = dict(be.ZONE_COLORS, **{'03': [0.52, 0.74, 0.46]})
CATEGORY_EN = {'primair': 'primary', 'regionaal': 'regional', 'overig': 'other'}


def _cat(c):
    return CATEGORY_EN.get(str(c or '').lower(), str(c or '').lower())
IN_FORCE = ('vastgesteld', 'geconsolideerd', 'onherroepelijk')


def zoning_en(group):
    g = ZONE_GROUPS.get(str(group or '').strip().lower())
    return g[0] if g else None


def zone_code(group):
    g = ZONE_GROUPS.get(str(group or '').strip().lower())
    return g[1] if g else '00'


def parse_maatvoering(text):
    """'"maximum bouwhoogte (m)"="10", "maximum goothoogte (m)"="6"' -> {'bouwhoogte_m': 10.0, 'goothoogte_m': 6.0}."""
    out = {}
    for name, val in re.findall(r'"([^"]+)"\s*=\s*"([^"]+)"', str(text or '')):
        try:
            v = float(val.replace(',', '.'))
        except ValueError:
            continue
        n = name.lower()
        if 'maximum' in n or 'maximale' in n:
            if 'bouwhoogte' in n: out['bouwhoogte_m'] = v
            elif 'goothoogte' in n: out['goothoogte_m'] = v
            elif 'bebouwingspercentage' in n: out['bebouwing_pct'] = v
    return out


def _in_force(p):
    st = str(p.get('planstatus') or '').lower()
    return any(w in st for w in IN_FORCE) and str(p.get('historisch') or '0') in ('0', 'false', 'False')


def zoning_from(parcel, feats):
    """The bestemming of a parcel from the features of the Ruimtelijke plannen service: `feats` = [{'layer', 'geom',
    'p'}]. The single zoning (enkelbestemming) comes from the newest plan in force that zones the parcel; a draft
    (ontwerp) never counts. Double zonings are collected from every plan in force. Returns (zoning, [(code, shape)])."""
    from shapely.ops import unary_union
    live = [f for f in feats if _in_force(f['p']) and f['geom'] is not None and not f['geom'].is_empty]
    eb = [f for f in live if f['layer'] == 'enkelbestemming' and f['geom'].intersection(parcel).area > 0.005 * parcel.area]
    if not eb:
        return {'status': 'none', 'zones': [], 'double': [], 'plan': None, 'build': None, 'bouwvlak_m2': None}, []
    newest = max(eb, key=lambda f: (str(f['p'].get('datum') or ''), 'geconsolideerd' not in str(f['p'].get('planstatus'))))
    pid = newest['p'].get('plangebied')
    mine = [f for f in eb if f['p'].get('plangebied') == pid]
    sh = share_by(parcel, [(f['geom'], (fix_text(f['p'].get('naam')), str(f['p'].get('bestemmingshoofdgroep') or '').lower())) for f in mine])
    zones = [{'code': zone_code(g), 'group': g, 'nl': n, 'share': s} for (n, g), s in sh.items() if s >= 0.01]
    shapes = [(z['code'], unary_union([f['geom'] for f in mine if fix_text(f['p'].get('naam')) == z['nl']]).intersection(parcel)) for z in zones]
    dbl = []
    for f in live:
        if f['layer'] == 'dubbelbestemming' and f['geom'].intersection(parcel).area > 0.01 * parcel.area:
            n = fix_text(f['p'].get('naam'))
            if n and n not in dbl:
                dbl.append(n)
    build = {}
    for f in live:
        if f['layer'] == 'maatvoering' and f['p'].get('plangebied') == pid and f['geom'].intersection(parcel).area > 1:
            for k, v in parse_maatvoering(f['p'].get('maatvoering')).items():
                build[k] = max(build.get(k, 0), v)
    bv = [f['geom'] for f in live if f['layer'] == 'bouwvlak' and f['p'].get('plangebied') == pid]
    bva = round(float(unary_union(bv).intersection(parcel).area), 0) if bv else None
    names = [f for f in feats if f['layer'] == 'bestemmingsplangebied' and (f['p'].get('plangebied') == pid or f['p'].get('identificatie') == pid)]
    plan = {'name': fix_text(names[0]['p'].get('naam')) if names else None, 'id': pid, 'date': str(newest['p'].get('datum') or '')[:10],
            'status': str(newest['p'].get('planstatus') or '')}
    return {'status': 'ok', 'zones': zones, 'double': sorted(dbl), 'plan': plan, 'build': build or None, 'bouwvlak_m2': bva if bva and bva >= 1 else None}, shapes


def zoning_main(z):
    if not z or z.get('status') != 'ok' or not z.get('zones'):
        return None
    g = sorted(z['zones'], key=lambda x: -x['share'])
    return {'en': zoning_en(g[0]['group']), 'nl': g[0]['nl'], 'group': g[0]['group'], 'share': g[0]['share'], 'mixed': len(g) > 1}


def zone_name(z):
    """A zone in the film's running text: English; an unknown one keeps the plan's own words in brackets."""
    e = zoning_en(z['group'])
    return e.lower() if e else f"another zone ({z['nl']})"


def zone_label(z):
    return f"{pct(z['share'])} {ZONES_LABEL.get(z['code'], 'other zone')}"


def build_text(z):
    b = (z or {}).get('build') or {}
    parts = []
    if b.get('bouwhoogte_m'):
        parts.append(f"building height up to {b['bouwhoogte_m']:g} m")
    if b.get('goothoogte_m'):
        parts.append(f"eaves up to {b['goothoogte_m']:g} m")
    if b.get('bebouwing_pct'):
        parts.append(f"at most {b['bebouwing_pct']:g}% built on")
    return ', '.join(parts)


# =================================================================== pure: water safety (never a rating)
NOT_RATING = 'Not a flood-risk rating.'


def safety_summary(f):
    """What PDOK itself knows about water safety: the nearest dike of the water board (kering) with its category, the
    board's protection zone on the lot, and whether the lot lies in the EU flood-risk area (ROR). The flood depth
    maps are on LIWO, which is no PDOK service: named, never guessed."""
    s = f.get('safety') or {}
    if s.get('status') != 'ok':
        return {'v': 'Not available', 's': f'Flood depths: {LIWO}. {NOT_RATING}',
                'sheet': f'Not available on the day this sheet was made. Flood depth maps: {LIWO}. This is not a flood-risk rating.'}
    d, wb = s.get('dike'), (f.get('water_board') or {}).get('name') or 'the water board'
    below = f.get('elev_m') and round(f['elev_m'][1], 1) < 0
    parts = []
    if s.get('zone'):
        on = f"{pct(s['zone_share'])} of the lot" if 0 < (s.get('zone_share') or 0) < 0.95 else 'The lot'
        v = 'In the protection zone of a dike'
        sub = f"{on} lies in {en.dike_zone(s['zone'])} of a {_cat(d['category']) + ' ' if d and d.get('category') else ''}dike. Building or digging needs a permit from {wb}."
    elif d and d.get('distance_m') is not None and d['distance_m'] <= 150:
        v = f"{dist_text(d['distance_m'])} from a {'primary ' if d.get('category') == 'primair' else ''}dike"
        sub = f"A {_cat(d.get('category'))} dike ({d.get('name') or 'no name in the register'}), kept by {wb}."
    elif below:
        v = 'Kept dry by dikes and pumps'
        sub = 'A polder: the water board manages the water level.'
    else:
        v = 'Water managed by the water board'
        sub = f"{wb} keeps the dikes and the water level here."
    if d:
        parts.append(f"Nearest dike in the water boards' register: {d.get('name') or 'unnamed'} ({_cat(d.get('category')) or 'category unknown'}), {dist_text(d['distance_m'])} from the lot")
    else:
        parts.append("No dike of the water boards' register within 3 km")
    parts.append(f"dike protection zone on {pct(s['zone_share'])} of the lot ({s['zone']})" if s.get('zone') else 'no dike protection zone on the lot')
    if s.get('ror') is None:
        parts.append('EU flood-risk area (ROR): not available')
    elif s.get('ror'):
        parts.append('inside the EU flood-risk area (ROR)' + (f": {en.ror_type(s['ror_type'])}" if s.get('ror_type') else ''))
    else:
        parts.append('outside the EU flood-risk area (ROR) as mapped')
    sheet = '; '.join(parts) + f". Flood depths and chances per scenario: {LIWO}, not a PDOK service. This is not a flood-risk rating."
    return {'v': v, 's': sub + ' ' + NOT_RATING, 'sheet': sheet}


# =================================================================== pure: cards, overlay, privacy
def is_home(f):
    """A house on its lot: a BAG building with a dwelling in it and at most 0.8 ha."""
    return (f.get('buildings') or {}).get('main', 0) > 0 and f['area_m2'] <= 8000


def built_up(f):
    n = (f.get('near') or {}).get('buildings_200m')
    if n is not None:
        return n >= 5 or is_home(f)
    return bool(is_home(f) or f['area_m2'] <= 12000)


def _dem(f):
    return 'AHN lidar, 0.5 m' if f.get('dem') == '1m' else 'AHN height model (resampled)'


def _house(f):
    """The dwelling among the buildings (the one with a use, else the largest)."""
    items = (f.get('buildings') or {}).get('items') or []
    live = [b for b in items if b.get('use')] or items
    return max(live, key=lambda b: b.get('footprint_m2') or 0) if live else None


def _built_line(f):
    h = _house(f)
    if not h:
        return ''
    bits = [f"Built in {h['year']}" if h.get('year') else 'Building year not registered']
    if h.get('floor_m2'):
        bits.append(f"{h['floor_m2']:,} m² of floor area (BAG)")
    if h.get('height_m'):
        bits.append(f"about {h['height_m']:.0f} m high")
    return ', '.join(bits) + '.'


def _photo_year(f):
    y = (f.get('imagery') or {}).get('year')
    return f' {y}' if y else ''


def make_cards(f, public_sample=False):
    """The six cards of the old film look (v1): size, elevation (NAP), frontage, water safety, bestemming, then water
    or nature. Metric, English with the Dutch term."""
    home = is_home(f)
    private = home and public_sample         # a home we publish: what is nearby and how far, never its name
    b = f.get('buildings') or {}
    cards = []
    if home:
        cards.append({'k': 'Lot size', 'v': area_text(f['area_m2']), 's': (_built_line(f) or 'house on the lot').rstrip('.') + ' · BAG'})
    else:
        cards.append({'k': 'Size', 'v': area_text(f['area_m2']), 's': ('no building in the BAG' if not b.get('count') else f"{b['count']} building(s) in the BAG") + ' · cadastral map'})
    h = nap_headline(f['elev_m'])
    cards.append({'k': 'Elevation (NAP)', 'v': h['v'], 's': f"{nap_range(f['elev_m'])} · {_dem(f)}"})
    fr = f.get('frontage_m') or 0
    kind = 'street' if home else 'road'
    if fr >= 5:
        names = f.get('access_roads') or []
        cards.append({'k': f'{kind.title()} frontage', 'v': f'≈ {dist_text(fr)}', 's': f'of {kind} frontage · NWB road data' if public_sample or not names else us_frontage.along_text(f, word='on')})
    else:
        cards.append({'k': 'Road frontage', 'v': 'None found', 's': 'No public road along the boundary · check the right of way'})
    ss = safety_summary(f)
    cards.append({'k': 'Dikes and water', 'v': ss['v'], 's': 'Water boards’ register · ' + NOT_RATING.rstrip('.')})
    zm = zoning_main(f.get('zoning'))
    if zm:
        cards.append({'k': 'Zoning (bestemming)', 'v': zm['en'] or zm['nl'], 's': f"{zm['nl']} · " + (pct(zm['share']) + ' of the lot' if zm['mixed'] else 'whole lot') + ' · bestemmingsplan'})
    else:
        cards.append({'k': 'Zoning (bestemming)', 'v': 'Not available', 's': 'No plan found in the Ruimtelijke plannen service'})
    w = f.get('water') or {}
    if (w.get('ditch_m') or 0) >= 10:
        cards.append({'k': 'Water (sloot)', 'v': f"≈ {dist_text(w['ditch_m'])}", 's': 'of the boundary runs along a ditch · BGT'})
    elif w.get('name') and (w.get('distance_m') or 9e9) <= 1000:
        cards.append({'k': 'Water nearby', 'v': 'River or canal' if private else w['name'], 's': f"{dist_text(w['distance_m'])} away · TOP10NL"})
    elif f.get('nature_near'):
        n = f['nature_near']
        cards.append({'k': 'Natura 2000', 'v': dist_text(n['distance_m']), 's': 'to the nearest protected area · RVO' if private else f"to {n['name']} · RVO"})
    else:
        cards.append({'k': 'Water board', 'v': (f.get('water_board') or {}).get('name') or 'Not available', 's': 'waterschap · manages water level and dikes'})
    return cards


def sample_leaks(ov, f):
    """Texts of a public sample that still show the street, the house number, the postcode, the village (woonplaats
    or kadastrale gemeente, when it is not the municipality), the kadastrale aanduiding, or a value (WOZ, price),
    and for a home the name of the water, protected area or monument near it."""
    adr, home = f.get('address') or {}, is_home(f)
    streets = {_norm(n) for n in list(f.get('access_roads') or []) + [f.get('access_road'), adr.get('street')] if n}
    muni = _norm(f.get('municipality') or '')
    places = {_norm(n) for n in (f.get('woonplaats'), f.get('kad_gemeente'), adr.get('town')) if n and _norm(n) != muni and _norm(n) not in muni.split()}
    sec, num, code = str(f.get('section') or '').lower(), str(f.get('parcel_number') or ''), str(f.get('kad_code') or '').lower()
    pc = re.sub(r'\s+', '', str(adr.get('postcode') or '')).lower()
    leaks = name_leaks(overlay_texts(ov), f) if home else []
    for t in overlay_texts(ov):
        n = _norm(t)
        for s in sorted(streets):
            if re.search(r'(?<![0-9a-zà-ÿ])' + re.escape(s) + r'(?![a-zà-ÿ])', n):
                leaks.append(f'street name "{s}": {t}')
                if adr.get('number') and re.search(re.escape(s) + r'\s*' + re.escape(_norm(adr['number'])) + r'(?![0-9])', n):
                    leaks.append(f'house number: {t}')
        for p in sorted(places):
            if re.search(r'(?<![0-9a-zà-ÿ])' + re.escape(p) + r'(?![a-zà-ÿ])', n):
                leaks.append(f'village "{p}": {t}')
        if sec and num and (re.search(r'(?<![a-z])' + re.escape(sec) + r'\s*(nr|nummer|no)?\s*' + re.escape(num) + r'(?![0-9])', n) or (code and code in n)):
            leaks.append(f'kadastrale aanduiding: {t}')
        if pc and re.search(r'(?<![0-9])' + pc[:4] + r'\s*' + pc[4:] + r'(?![a-z])', n):
            leaks.append(f'postcode: {t}')
        if '€' in t or '$' in t or re.search(r'\b(eur|euro|woz|asking price|vraagprijs)\b', n):
            leaks.append(f'value: {t}')
    return leaks


def overlay(f, cards, public_sample=False):
    home = is_home(f)
    town = f['municipality']
    zm = zoning_main(f.get('zoning'))
    credit1 = [f"Map data: PDOK (aerial photo{_photo_year(f)} 8 cm, AHN height model, BGT, NWB)", 'Kadaster (cadastral map, BAG)', "water boards' registers", 'Ruimtelijke plannen', 'CC BY 4.0 / CC0']
    credit2 = 'Terrain height exaggerated 1.3× · Boundary is the cadastral map, not a survey · Dike and flood-area facts are not a flood-risk rating'
    ov = {'loc': {'k': f"{town}, {f['province']} · Netherlands", 't': (f'Home on {area_text(f["area_m2"])}' if home else area_text(f['area_m2'])) + f' in {town}',
                  's': (zm['en'] or zm['nl']).lower() if zm else f"{f['lat']:.4f}° N, {f['lon']:.4f}° E"},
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
# A the opening, B from above (size, building, frontage), C the first look around (terrain, height against NAP, the
# ditches, the dike), D the other side (bestemming, nature, heritage, crop), E the pull-back (papers, closing).
V2_SHOTS = {'title': 'A', 'size': 'B', 'built': 'B', 'frontage': 'B', 'gentle': 'C', 'elevation': 'C', 'water': 'C', 'dike': 'C',
            'zoning': 'D', 'nature': 'D', 'heritage': 'D', 'crop': 'D', 'request': 'E', 'summary': 'E'}
V2_DROP = ['gentle', 'crop', 'water', 'nature', 'heritage', 'built']      # left out first when even the longest film is too full


def moments(f, public_sample=False):
    """film_v2.moments() for the Netherlands: one fact at a time, metric, in plain English for a buyer from
    abroad, an official Dutch term only between brackets (sheet_english.py is the guard), each with its source line. What the Netherlands has: the height against NAP, the building year from the
    BAG, the ditches, the dike and its protection zone, the bestemming with its building rules."""
    home = is_home(f)
    private = home and public_sample         # a home we publish: what is nearby and how far, never its name
    town = f['municipality']
    cad = 'Cadastral map (BRK), Kadaster'
    a = area_text(f['area_m2'])
    b = f.get('buildings') or {}
    out = [{'id': 'title', 'k': f"{town} · {f['province']}, Netherlands", 'v': (f'Home on {a}' if home else f'{a} of land') + f' in {town}', 's': '', 'src': None}]

    # --- size (the cadastre's own registered size when it has one)
    reg = f.get('kad_area_m2')
    if home:
        fp = round(b.get('footprint_m2') or 0)
        out.append({'id': 'size', 'k': 'Lot size', 'v': a, 's': f'The buildings stand on {fp:,} m² of it.' if fp else 'With a house on it.', 'src': cad})
        bl = _built_line(f)
        if bl:
            h = _house(f)
            out.append({'id': 'built', 'k': 'The house', 'v': f"Built in {h['year']}" if h.get('year') else 'Year not registered',
                        's': ' '.join(x for x in (f"{h['floor_m2']:,} m² of floor area." if h.get('floor_m2') else '', f"About {h['height_m']:.0f} m high." if h.get('height_m') else '') if x) or 'From the buildings register.',
                        'src': 'BAG (Kadaster)' + (', height from AHN' if h.get('height_m') else '')})
    else:
        s = f"{round(reg):,} m² in the cadastre." if reg else f"{round(f['area_m2']):,} m² on the cadastral map."
        s += ' No building on it.' if not b.get('count') else f" {b['count']} building(s) on it."
        out.append({'id': 'size', 'k': 'Size', 'v': a, 's': s, 'src': cad})

    # --- frontage
    fr = f.get('frontage_m') or 0
    kf = 'Street frontage' if home else 'Road frontage'
    roads = 'NWB road register, Rijkswaterstaat'
    if fr >= 5:
        names = [n for n in (f.get('access_roads') or []) if n]
        s = ('The side of the lot along the street.' if home else 'The sides of the lot along a public road.') if public_sample or not names else 'A' + us_frontage.along_text(f)[1:] + '.'
        out.append({'id': 'frontage', 'k': kf, 'v': f'≈ {dist_text(fr)}', 's': s, 'src': roads, 'labels': [dist_text(fr)]})
    else:
        out.append({'id': 'frontage', 'k': kf, 'v': 'None found', 's': 'No public road touches the boundary. Check the right of way.', 'src': roads})

    # --- terrain and the height against NAP
    e = f['elev_m']
    rise = e[1] - e[0]
    ahn = 'National height model (AHN), 0.5 m lidar' if f.get('dem') == '1m' else 'National height model (AHN)'
    if rise >= 1.5:
        out.append({'id': 'gentle', 'k': 'Lot terrain' if home else 'Terrain', 'v': f'{rise:.1f} m of height difference',
                    's': 'Between the lowest and the highest point of the lot.', 'src': ahn})
    h = nap_headline(e)
    es = f'{nap_range(e)}. NAP is the Dutch sea-level datum.' + ('' if rise >= 1.5 else ' The lot is level.')
    out.append({'id': 'elevation', 'k': 'Elevation', 'v': h['v'], 's': es, 'src': ahn})

    # --- water: the ditches on the boundary, or the river nearby
    w = f.get('water') or {}
    wb = (f.get('water_board') or {}).get('name')
    if (w.get('ditch_m') or 0) >= 10:
        out.append({'id': 'water', 'k': 'Water', 'v': f"≈ {dist_text(w['ditch_m'])} of ditch", 's': 'Boundary that runs along a ditch.' + (f' Water board: {wb}.' if wb else ''),
                    'src': 'BGT water surfaces (PDOK)', 'labels': ['Ditch']})
    elif w.get('name') and (w.get('distance_m') or 9e9) <= 1000:
        out.append({'id': 'water', 'k': 'Water nearby', 'v': f"{dist_text(w['distance_m'])} away" if private else w['name'],
                    's': ('A river or canal.' if private else f"{dist_text(w['distance_m'])} from the boundary.") + (f' Water board: {wb}.' if wb else ''),
                    'src': 'TOP10NL (Kadaster)', 'labels': [f"{'Water' if private else w['name']}, {dist_text(w['distance_m'])}"]})

    # --- dikes: what the water boards' register says, never a rating
    ss = safety_summary(f)
    out.append({'id': 'dike', 'k': 'Dikes', 'v': ss['v'], 's': ss['s'], 'src': "Water boards' register of dikes and their zones, PDOK"})

    # --- zoning
    zm = zoning_main(f.get('zoning'))
    if zm:
        z = f['zoning']
        g = sorted(z['zones'], key=lambda x: -x['share'])
        m = {'id': 'zoning', 'k': 'Zoning', 'v': zm['en'] or 'See the zoning plan', 'src': 'National register of zoning plans, Kadaster'}
        if zm['mixed']:
            m['s'] = f"Zoning plan (bestemmingsplan): {pct(zm['share'])} {zone_name(g[0])}, {pct(g[1]['share'])} {zone_name(g[1])}."
            m['labels'] = [zone_label(x) for x in g[:2]]
        else:
            plain = (ZONE_GROUPS.get(zm['group']) or ('', '', ''))[2]
            m['s'] = 'In the zoning plan (bestemmingsplan)' + (': ' + plain[0].lower() + plain[1:] if plain else '.' if zm['en'] else f': {zone_name(g[0])}.')
        bt = build_text(z)
        if bt:
            m['s'] = m['s'].strip() + ' ' + bt[0].upper() + bt[1:] + '.'
        m['s'] = m['s'].strip()
        out.append(m)

    # --- nature and heritage
    if f.get('nature'):
        n = sorted(f['nature'], key=lambda x: -x['share'])[0]
        out.append({'id': 'nature', 'k': 'Protected nature', 'v': f"{pct(n['share'])} in Natura 2000", 's': 'A European protected area.' if private else f"{n['name']}: a European protected area.", 'src': 'Natura 2000 (RVO), PDOK'})
    elif f.get('nature_near') and f['nature_near']['distance_m'] <= 1000:
        n = f['nature_near']
        out.append({'id': 'nature', 'k': 'Natura 2000 nearby', 'v': f"{dist_text(n['distance_m'])} away", 's': ('A' if private else f"{n['name']}, a") + ' European protected area. Matters for a permit (nitrogen).', 'src': 'Natura 2000 (RVO), PDOK'})
    if f.get('heritage'):
        hh = f['heritage'][0]
        out.append({'id': 'heritage', 'k': 'Heritage', 'v': en._outside(en.heritage_type_nl(hh['type'])).strip(), 's': f"{en.heritage_name(hh['name'])}." if hh.get('name') and not private else 'Registered with the heritage agency.', 'src': 'National heritage agency (RCE), PDOK'})

    # --- crop (land)
    c = f.get('crop')
    if not home and c and c.get('crop'):
        out.append({'id': 'crop', 'k': 'Use', 'v': en.crop_land(c.get('category')),
                    's': f"Registered crop in {c['year']}: {crop_text(c)}.", 'src': 'National register of crop parcels (RVO)'})

    # --- the papers nobody can read from PDOK: named, with the office
    papers = ['Title, mortgages, easements (Kadaster land registry)', f'Flood depth maps ({LIWO.split(" (")[0]})', 'Planning changes since 2024 (Omgevingsloket)', 'Soil reports (bodemloket.nl)']
    if home:
        papers.append('Tax value and energy label (owner)')
    out.append({'id': 'request', 'k': 'Still to request', 'v': 'Not in this film', 's': '\n'.join(papers), 'src': 'Each is requested from the office in brackets.', 'src_plain': True})

    line = (f'A home on {a} in {town}' if home else (f'{a}, {h["v"]}' if h['below'] else f'{a} in {town}' + (f', with {dist_text(fr)} of road frontage' if fr >= 5 else '')))
    out.append({'id': 'summary', 'k': '', 'v': line + '.', 's': '', 'src': None})
    return out


CROPS_EN = {'grasland, blijvend': 'permanent grassland', 'grasland, tijdelijk': 'temporary grassland', 'grasland, natuurlijk': 'natural grassland', 'knoflook': 'garlic',
            'aardappelen, consumptie': 'potatoes', 'aardappelen, poot nak': 'seed potatoes', 'aardappelen, zetmeel': 'starch potatoes', 'tarwe, winter-': 'winter wheat',
            'tarwe, zomer-': 'spring wheat', 'gerst, zomer-': 'spring barley', 'gerst, winter-': 'winter barley', 'bieten, suiker-': 'sugar beet', 'maïs, snij-': 'silage maize',
            'uien, zaai-': 'onions', 'tulpen, bloembollen en -knollen': 'tulip bulbs', 'lelies, bloembollen en -knollen': 'lily bulbs', 'bloemkool': 'cauliflower',
            'appelen, aangeplant lopende seizoen': 'apples', 'peren, aangeplant lopende seizoen': 'pears'}


def crop_text(c):
    """The registered crop in English; one we have no English for keeps the register's words in brackets."""
    return crop_en(c) or f"another crop ({c['crop']})"


def crop_en(c):
    return CROPS_EN.get(str(c.get('crop') or '').strip().lower().split(' (')[0])


def ditch_label_at(lines, frontage=None):
    """Where the word stands: beside the middle of the longest straight stretch of ditch that is not the side of the road
    (there it read as the name of the road). None when every stretch runs along the road."""
    road = [p for l in frontage or [] for a, b in zip(l, l[1:]) for p in (a, b, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2))]
    best = None
    for l in lines:
        for a, b in zip(l, l[1:]):
            m, L = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), math.hypot(b[0] - a[0], b[1] - a[1])
            if any(math.hypot(m[0] - q[0], m[1] - q[1]) < 0.35 * L for q in road):
                continue
            if best is None or L > best[0]:
                best = (L, [round(m[0], 1), round(m[1], 1)])
    return best[1] if best else None


def show_for(m, f, sc, geo):
    """film_v2.extra_show() for the Netherlands: what a moment draws on the land. `geo` is what
    be_order.local_geo() gives (local metres): frontage, zones, nature_mask, preempt_mask (the dike's protection
    zone), water {lines, near_xy}."""
    geo = geo or {}
    i = m['id']
    lab = m.get('labels') or []
    if i == 'zoning' and geo.get('zones') and len(geo['zones']) > 1 and lab:
        z = geo['zones'][:2]
        return {'kind': 'tint', 'channel': 'zones', 'colors': [ZONE_COLORS.get(x['family'], [0.8, 0.8, 0.8]) for x in z],
                'marks': [{'xy': x['xy'], 'label': l} for x, l in zip(z, lab)]}
    if i == 'nature' and geo.get('nature_mask') and '%' in m['v']:
        return {'kind': 'tint', 'channel': 'nature'}
    if i == 'dike' and geo.get('preempt_mask'):
        return {'kind': 'tint', 'channel': 'preempt'}
    if i == 'water' and lab and geo.get('water'):
        w = geo['water']
        if w.get('lines') and (f.get('water') or {}).get('ditch_m', 0) >= 10:
            return {'kind': 'water', 'lines': w['lines'], 'at': ditch_label_at(w['lines'], geo.get('frontage')) or w.get('near_xy'), 'label': lab[0]}
        if w.get('near_xy'):
            return {'kind': 'town', 'xy': w['near_xy'], 'label': lab[0]}
    return None


def fact_check(ov, f):
    """film_v2.fact_check() for the Netherlands: derives each moment's figure again from facts.json; returns what
    differs. Also: metric only, 'below sea level' only when the whole lot is, and the dike moment never a rating."""
    ms = [dict(ov.get('title') or {}, id='title', k=ov['loc']['k'], v=ov['loc']['t'], s=ov['loc']['s'])] + list(ov['cards']) + [dict(ov.get('summary') or {}, id='summary', k='', v=ov['end'], s='')]
    by = {m['id']: m for m in ms}
    bad = []

    def want(mid, text, where='v'):
        m = by.get(mid)
        if m and str(text) not in str(m.get(where) or ''):
            bad.append(f'{mid}: "{m.get(where)}" does not carry "{text}" from facts.json')
    a = area_text(f['area_m2'])
    want('title', a); want('size', a); want('summary', a); want('title', f['municipality'], 'k'); want('title', 'Netherlands', 'k')
    fr = f.get('frontage_m') or 0
    want('frontage', dist_text(fr) if fr >= 5 else 'None found')
    h = nap_headline(f['elev_m'])
    want('elevation', h['v']); want('elevation', nap_range(f['elev_m']), 's')
    if not h['below']:
        for m in ms:
            if 'below sea level' in ' '.join(str(m.get(k) or '') for k in ('k', 'v', 's')).lower():
                bad.append(f"{m['id']}: says below sea level, but the lot reaches {nap(f['elev_m'][1])}")
    if 'dike' in by:
        want('dike', NOT_RATING, 's')
        if re.search(r'\bsafe\b|no (flood )?risk', (by['dike']['v'] + ' ' + by['dike']['s']).lower()):
            bad.append('dike: the registers never say safe')
        want('dike', safety_summary(f)['v'])
    zm = zoning_main(f.get('zoning'))
    if 'zoning' in by:
        if not zm:
            bad.append('zoning: shown but none in facts.json')
        else:
            want('zoning', zm['en'] or 'See the zoning plan')
            if zm['mixed'] or not zm['en']:
                want('zoning', zone_name(max(f['zoning']['zones'], key=lambda x: x['share'])), 's')
            if zm['mixed']:
                want('zoning', pct(zm['share']), 's')
    w = f.get('water') or {}
    if 'water' in by:
        want('water', dist_text(w['ditch_m']) if (w.get('ditch_m') or 0) >= 10 else dist_text(w['distance_m']) if ov.get('public_sample') and is_home(f) else w.get('name'))
    if 'built' in by:
        hh = _house(f)
        if not hh:
            bad.append('built: no building in facts.json')
        elif hh.get('year'):
            want('built', hh['year'])
    if 'nature' in by:
        want('nature', pct(sorted(f['nature'], key=lambda x: -x['share'])[0]['share']) if f.get('nature') else dist_text(f['nature_near']['distance_m']))
    if 'crop' in by:
        want('crop', crop_text(f['crop']), 's'); want('crop', f['crop']['year'], 's')
    if 'request' in by:
        want('request', 'Kadaster', 's'); want('request', 'LIWO', 's')
    for m in ms:
        if m['id'] not in ('title', 'summary') and not m.get('src'):
            bad.append(f"{m['id']}: no source line")
    for t in overlay_texts(ov):
        if IMPERIAL.search(t):
            bad.append(f'not metric: "{t}"')
    return bad + en.film_dutch(overlay_texts(ov), f)


def credits_v2(f, ve=1.0, public_sample=False):
    c1 = [f"PDOK (aerial photo{_photo_year(f)}, AHN, BGT, NWB)", 'Kadaster (cadastral map, BAG, zoning plans)', 'the water boards', 'RVO', 'RCE', 'CC BY 4.0 / CC0']
    c2 = ['The boundary is the cadastral map, not a survey', 'Dike facts are not a flood-risk rating']
    if ve > 1.001:
        c2.append(f'Terrain height exaggerated {ve:.1f}×')
    return ['Sources: ' + ' · '.join(c1), ' · '.join(c2), 'Film by PlotFlight']


# =================================================================== pure: the sheet
def sheet_rows(f):
    """Every fact with its source, short enough for one A4 page (make_sheet.py fails a longer sheet)."""
    home = is_home(f)
    adr = (f.get('address') or {}).get('text')
    rows = [('Location', f"{adr if adr else f['municipality']}, {f['province']}, Netherlands · {f['lat']:.5f}° N, {f['lon']:.5f}° E", 'BAG addresses + municipal boundaries (Kadaster, PDOK)'),
            ('Parcel', f"Cadastral municipality (kadastrale gemeente) {f.get('kad_gemeente')}, code {f.get('kad_code')}, section {f['section']}, number {f['parcel_number']} · municipality {f['municipality']}",
             'BRK cadastral map (kadastrale kaart), Kadaster, PDOK')]
    reg = f.get('kad_area_m2')
    rows.append(('Size', (f"{area_long(reg)} registered by the Kadaster, {en.registered_kind(f.get('kad_area_kind'))}; " if reg else '') +
                 f"{round(f['area_m2']):,} m² measured on the map outline. The cadastral map is an index, not a survey.", 'BRK cadastral map: registered area (kadastrale grootte) + polygon'))
    b = f.get('buildings')
    if b is None:
        bt = 'Not available on the day this sheet was made.'
    elif not b.get('count'):
        bt = 'No building on the parcel in the BAG.'
    else:
        its = sorted(b['items'], key=lambda x: -(x.get('footprint_m2') or 0))[:3]
        bt = '; '.join((f"{en.building_use(x['use'])}, " if x.get('use') else 'outbuilding, ') + (f"built {x['year']}" if x.get('year') else 'year unknown') + f", {round(x['footprint_m2']):,} m² footprint"
                       + (f", {x['floor_m2']:,} m² floor area" if x.get('floor_m2') else '') + (f", ≈ {x['height_m']:.0f} m high" if x.get('height_m') else '') for x in its)
        bt += f". {b['count']} building(s), {pct(b['footprint_m2'] / f['area_m2'])} of the lot."
        if home and f.get('foundation'):
            bt += f" Foundation-risk indication for this postcode area: {en.foundation(f['foundation'])}."
    rows.append(('Buildings (BAG)', bt, 'BAG buildings (pand, verblijfsobject), Kadaster; height: AHN surface minus terrain model' + ('; RVO foundation-risk map' if home else '')))
    e, s = f['elev_m'], f['slope']
    h = nap_headline(e)
    rows.append(('Elevation (NAP)', f"{nap_range(e)} (2nd to 98th percentile of the measured ground on the lot; ditches and buildings are not measured): {h['v']}. Median slope {s['median_pct']:.0f}%.",
                 f"AHN DTM 0.5 m (Rijkswaterstaat / Het Waterschapshuis, PDOK){'' if f.get('dem') == '1m' else ', resampled'}"))
    fr = f.get('frontage_m') or 0
    rows.append(('Road frontage', (f"≈ {dist_text(fr)}" + (' ' + us_frontage.along_text(f, word='on') if f.get('access_roads') else ' on an unnamed public road')) if fr >= 5
                 else 'No public road found along the boundary; check access and easements (erfdienstbaarheden).', 'NWB road register (Rijkswaterstaat) + parcel outline'))
    z = f.get('zoning') or {}
    if z.get('status') == 'ok' and z.get('zones'):
        zt = '; '.join(f"{pct(g['share'])} " + en.with_term(zoning_en(g['group']) or 'zone', g['nl']) for g in z['zones'][:3])
        if z.get('double'):
            zt += ' · second layer of rules (dubbelbestemming): ' + ', '.join(en.double_zone(x) for x in z['double'][:3])
        bt2 = build_text(z)
        if bt2:
            zt += ' · ' + bt2
        if z.get('bouwvlak_m2'):
            zt += f" · building zone (bouwvlak) {round(z['bouwvlak_m2']):,} m²"
        zt += f". {en.plan_text(z.get('plan'))}."
    elif z.get('status') == 'none':
        zt = 'No zone of a zoning plan (bestemmingsplan) found on the parcel in the national plan service.'
    else:
        zt = 'Not available on the day this sheet was made; ask the municipality.'
    zt += " Since 1 Jan 2024 part of the municipality's environment plan (omgevingsplan); later changes are only in the Omgevingsloket (omgevingswet.overheid.nl), not on PDOK."
    rows.append(('Zoning (bestemming)', zt, 'National plan service (Ruimtelijke plannen WMS), Kadaster, PDOK'))
    ss = safety_summary(f)
    rows.append(('Dikes & flood area', ss['sheet'], "Water boards' dikes and protection zones (Het Waterschapshuis), EU flood-risk areas (Rijkswaterstaat), PDOK"))
    w, wb = f.get('water'), f.get('water_board') or {}
    wt = 'Not available.' if w is None else \
        ((f"≈ {dist_text(w['ditch_m'])} of the boundary runs along a ditch (sloot)" if (w.get('ditch_m') or 0) >= 10 else 'No ditch on the boundary in the BGT')
         + (f"; {w['name']} at {dist_text(w['distance_m'])}" if w.get('name') else '') + '.')
    wt += f" Water board: {wb.get('name') or 'not available'}" + (f", water-level area (peilgebied) {wb['peilgebied']}" if wb.get('peilgebied') else '') + '. Maintenance duties: the board\'s register (legger).'
    rows.append(('Water', wt, 'BGT water surfaces, TOP10NL, water board areas (PDOK)'))
    nat = f.get('nature')
    nt = 'Not available on the day this sheet was made.' if nat is None else \
        ('; '.join(f"{n['name']} ({pct(n['share'])} of the lot)" for n in nat[:2]) if nat else 'No Natura 2000 area on the parcel.')
    if nat is not None and f.get('nature_near'):
        nt += f" Nearest: {f['nature_near']['name']}, {dist_text(f['nature_near']['distance_m'])}."
    rows.append(('Nature', nt + ' National nature network (Natuurnetwerk Nederland): ask the province, not on PDOK.', 'Natura 2000 (RVO, PDOK)'))
    her, wk = f.get('heritage'), f.get('wkpb')
    ht = _listed(her, lambda x: en.heritage_type_nl(x['type']) + (f" ({x['name']})" if x.get('name') else ''), 'No national heritage site on the parcel: monument (rijksmonument), protected townscape or UNESCO.')
    ht = ht.rstrip('.') + '. Public-law restrictions (Wkpb): ' + ('not available.' if wk is None else ('; '.join(f"registered{' since ' + x['date'] if x.get('date') else ''} ({x['group']})" for x in wk[:3]) + '.' if wk else 'none drawn on the parcel.'))
    rows.append(('Heritage & restrictions', ht, 'National heritage agency (RCE); register of public-law restrictions (Wkpb), Kadaster, PDOK'))
    c, so = f.get('crop'), f.get('soil')
    lt = (f"Registered crop {c['year']}: {en.with_term(crop_en(c) or 'crop', c['crop'])}, {pct(c['share'])} of the lot. " if c and c.get('crop') else ('' if home else 'No registered crop parcel. '))
    lt += f"Soil map: {en.soil_name(so['name'], so['code'])}." if so and so.get('name') else 'Soil map: not mapped here (built-up) or not available.'
    rows.append(('Land use & soil', lt + ' Soil contamination reports: bodemloket.nl, not on PDOK.', 'BRP crop parcels (RVO); BRO soil map (PDOK)'))
    todo = ['title, mortgages and easements: Kadaster (paid extract) or notary', f'flood depths: {LIWO}', f"permits and the binding rules: municipality of {f['municipality']} / Omgevingsloket", 'soil reports: bodemloket.nl']
    if home:
        todo += ['property-tax value (WOZ): wozwaardeloket.nl or the owner', 'energy label (energielabel): ep-online.nl or the seller']
    rows.append(('Not on PDOK', 'To request: ' + '; '.join(todo) + '.', 'Named so nothing is assumed'))
    return [(a, b_, c_) for a, b_, c_ in rows]


def sheet_meta(f, map_span_m, private_mark=False):
    a_ = f.get('address') or {}
    where = f"{a_.get('street')} {a_.get('number')}, {a_.get('town') or f['municipality']}" if is_home(f) and a_.get('text') else f"{f['municipality']}, {f['province']} (Netherlands)"
    sub = f"Property sheet built from Dutch open data (PDOK) on {time.strftime('%d %b %Y')}"
    return {'title': (f"Home on {area_text(f['area_m2'])}" if is_home(f) else area_text(f['area_m2'])) + ' · ' + where,
            'sub': ('PRIVATE · carries the address and the parcel: not for publication · ' if private_mark else '') + sub,
            'page': 'A4', 'hero_caption': 'The lot as the film shows it (outline: cadastral map)',
            'map_caption': f"Aerial, {f['imagery']['label']}, north up, ~{map_span_m:.0f} m across",
            'disclaimer': "The boundary is the Kadaster's cadastral map, an index and not a survey; only the Kadaster can stake out a boundary. The dike and flood-area facts are register data, "
                          "not a flood-risk rating. Zoning is read from the digital zoning plans (bestemmingsplannen); the municipality and the Omgevingsloket are binding. Not a valuation and not legal advice. "
                          "Sources via PDOK: aerial photo (Het Waterschapshuis / Beeldmateriaal Nederland, CC BY 4.0) · AHN (CC0) · Kadaster: BRK, BAG, TOP10NL, spatial plans, Wkpb · "
                          "BGT · Rijkswaterstaat: NWB, ROR · the water boards (CC BY-SA 4.0) · RVO · RCE (CC BY 4.0) · BRO."}


def public_facts(f):
    """What goes into facts.json: the dossier as gathered. qa.py refuses a facts file with the words of the Texas
    owner fields, so no raw service field with them may slip in."""
    out = copy.deepcopy(f)
    txt = json.dumps(out, default=str).lower()
    for w in ('owner', 'mail_addr', 'name_care'):
        if w in txt:
            raise ValueError(f'facts carry the word "{w}": a raw service field was stored')
    return out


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


def items(api, collection, bbox=None, limit=3000, **filters):
    """Features of an OGC API collection on api.pdok.nl in an RD box, as (properties, shapely geometry)."""
    from shapely.geometry import shape
    p = dict(f='json', crs=RD_URI, limit=1000, **filters)
    if bbox is not None:
        p.update({'bbox-crs': RD_URI, 'bbox': ','.join(f'{v:.2f}' for v in bbox)})
    url = f'{API}{api}/collections/{collection}/items?' + urllib.parse.urlencode(p)
    out = []
    while url and len(out) < limit:
        j = json.loads(http(url))
        out += [(x['properties'], shape(x['geometry'])) for x in j.get('features') or [] if x.get('geometry')]
        url = next((l['href'] for l in j.get('links') or [] if l.get('rel') == 'next'), None)
    return out


def feature_info(base, layers, x, y, count=60):
    """WMS GetFeatureInfo at an RD point, as (layer, properties, geometry or None)."""
    from shapely.geometry import shape
    j = json.loads(http(base, dict(service='WMS', version='1.3.0', request='GetFeatureInfo', layers=layers, query_layers=layers, crs=f'EPSG:{EPSG_RD}',
                                   bbox=f'{x - 1},{y - 1},{x + 1},{y + 1}', width=3, height=3, i=1, j=1, info_format='application/json', feature_count=count)))
    out = []
    for ft in j.get('features') or []:
        g = None
        try:
            g = shape(ft['geometry']) if ft.get('geometry') else None
            if g is not None and not g.is_valid:
                g = g.buffer(0)
        except Exception:
            g = None
        out.append((str(ft.get('id') or '').split('.')[0].replace('_vlak', ''), str(ft.get('id') or ''), ft.get('properties') or {}, g))
    return out


BRK = 'kadaster/brk-kadastrale-kaart/ogc/v1'


def _parcel(p, g):
    from shapely.geometry import Polygon
    poly = g if g.geom_type == 'Polygon' else max(g.geoms, key=lambda q: q.area)
    return {'kad': f"{p['akr_kadastrale_gemeente_code_waarde']} {p['sectie']} {p['perceelnummer']}", 'kad_code': p['akr_kadastrale_gemeente_code_waarde'],
            'kad_gemeente': p['kadastrale_gemeente_waarde'], 'section': p['sectie'], 'number': p['perceelnummer'], 'kad_area_m2': p.get('kadastrale_grootte_waarde'),
            'kad_area_kind': p.get('soort_grootte_waarde'), 'geom': Polygon(poly.exterior)}


def parcel_by_kad(text):
    """The parcel polygon (RD) and its names from the BRK kadastrale kaart, by kadastrale aanduiding."""
    k = parse_kad(text)
    flt = {'sectie': k['section'], 'perceelnummer': k['number']}
    flt.update({'akr_kadastrale_gemeente_code_waarde': k['code']} if k['code'] else {'kadastrale_gemeente_waarde': k['gemeente']})
    r = items(BRK, 'perceel', **flt)
    if not r:
        raise SystemExit(f"no parcel {k['text']} on the kadastrale kaart (check the kadastrale gemeente: its name or its code like BSR00)")
    if len(r) > 1:
        raise SystemExit(f"{len(r)} parcels answer to {k['text']}: give the kadastrale gemeente by its code (like BSR00)")
    return _parcel(*r[0])


def parcel_at(x, y):
    from shapely.geometry import Point
    for p, g in items(BRK, 'perceel', (x - 2, y - 2, x + 2, y + 2)):
        if g.contains(Point(x, y)):
            return _parcel(p, g)['kad']
    raise SystemExit('no cadastral parcel under that point (outside the Netherlands?)')


def _box(poly, pad):
    x0, y0, x1, y1 = poly.bounds
    return (x0 - pad, y0 - pad, x1 + pad, y1 + pad)


def ahn_window(cov, bbox, res=0.5):
    """A window of the AHN height model (dtm_05m or dsm_05m) as a float array with NaN where it has no value."""
    import numpy as np
    from rasterio.io import MemoryFile
    x0, y0, x1, y1 = bbox
    q = f'{AHN}?service=WCS&version=2.0.1&request=GetCoverage&coverageId={cov}&format=image/tiff&subset=x({x0},{x1})&subset=y({y0},{y1})'
    if res > 0.5:
        q += f'&scalesize=x({int(round((x1 - x0) / res))}),y({int(round((y1 - y0) / res))})'
    with MemoryFile(be.tiff_from_multipart(http(q, timeout=240))) as m, m.open() as s:
        a = s.read(1).astype(np.float32)
    a[(a < -50) | (a > 400) | ~np.isfinite(a)] = np.nan
    return a


def building_height(pand):
    """Height of a BAG building from AHN: surface model minus terrain model (height_from)."""
    import numpy as np
    from rasterio.features import geometry_mask
    from rasterio.transform import from_origin
    x0, y0, x1, y1 = [math.floor(v * 2) / 2 for v in _box(pand, 12)]
    dsm, dtm = ahn_window('dsm_05m', (x0, y0, x1, y1)), ahn_window('dtm_05m', (x0, y0, x1, y1))
    if dsm.shape != dtm.shape:
        return None
    inside = ~geometry_mask([pand.buffer(-0.5) if pand.buffer(-0.5).area > 4 else pand], out_shape=dsm.shape, transform=from_origin(x0, y1, 0.5, 0.5))
    return height_from(dsm, dtm, inside)


def nap_stats(poly):
    """The lot's height against NAP from the measured AHN ground cells inside it (water and buildings have no
    value and are left out): 2nd percentile, 98th percentile and median. The extremes of the filled scene are the
    ditch banks, not the land."""
    import numpy as np
    from rasterio.features import geometry_mask
    from rasterio.transform import from_origin
    x0, y0, x1, y1 = [math.floor(v) for v in _box(poly, 2)]
    res = 0.5 if max(x1 - x0, y1 - y0) <= 1200 else math.ceil(max(x1 - x0, y1 - y0) / 2400 * 2) / 2
    x1, y1 = x0 + math.ceil((x1 - x0) / res) * res, y0 + math.ceil((y1 - y0) / res) * res
    a = ahn_window('dtm_05m', (x0, y0, x1, y1), res)
    inner = poly.buffer(-2.0) if poly.buffer(-2.0).area > 0.3 * poly.area else poly
    v = a[~geometry_mask([inner], out_shape=a.shape, transform=from_origin(x0, y1, res, res)) & np.isfinite(a)]
    if v.size < 20:
        return None
    return {'p2': round(float(np.percentile(v, 2)), 2), 'p98': round(float(np.percentile(v, 98)), 2), 'median': round(float(np.median(v)), 2), 'cells': int(v.size), 'res_m': res}


def gather(kad, sc=None):
    """The whole dossier of one parcel. `sc` is prep.py's scene.json (elevation, slope); without it those facts are
    left out (nl_order.py always has it). Returns (facts, parcel polygon, shapes for the film in RD)."""
    from shapely.geometry import Point
    from shapely.ops import unary_union
    from pyproj import Transformer
    P = parcel_by_kad(kad)
    poly = P['geom']
    c = poly.centroid
    lon, lat = Transformer.from_crs(EPSG_RD, 4326, always_xy=True).transform(c.x, c.y)
    rp = max(math.hypot(x - c.x, y - c.y) for x, y in poly.exterior.coords)
    adm = items('kadaster/brk-bestuurlijke-gebieden/ogc/v1', 'gemeentegebied', (c.x - 1, c.y - 1, c.x + 1, c.y + 1))
    adm = [p for p, g in adm if g.contains(c)] or [p for p, g in adm]
    if not adm:
        raise SystemExit('the parcel lies in no Dutch municipality (bestuurlijke gebieden)')
    f = {'country': 'NL', 'region': 'Netherlands', 'municipality': adm[0]['naam'], 'county': adm[0]['naam'], 'province': adm[0]['ligt_in_provincie_naam'],
         'kad': P['kad'], 'prop_id': P['kad'], 'geo_id': '', 'kad_gemeente': P['kad_gemeente'], 'kad_code': P['kad_code'], 'section': P['section'], 'parcel_number': str(P['number']),
         'kad_area_m2': P['kad_area_m2'], 'kad_area_kind': P['kad_area_kind'], 'area_m2': round(poly.area, 1), 'gis_acres': poly.area / ACRE, 'outline_acres': poly.area / ACRE,
         'legal_acres': None, 'legal_desc': '', 'market_value': None, 'land_value': None, 'imp_value': None, 'situs': None, 'city': None,
         'lat': lat, 'lon': lon, 'center_rd': [round(c.x, 2), round(c.y, 2)], 'radius_m': round(rp, 1),
         'imagery': {'fine': ORTHO['key'], 'outer': ORTHO['key'], 'label': ORTHO['label'], 'layer': ORTHO['layer'], 'res_m': ORTHO['res_m'], 'year': None}}
    if sc:
        f.update({'elev_m': [sc['zmin_m'], sc['zmax_m']], 'elev_ft': [f"{round(sc['zmin_m'] * 3.28084):,.0f}", f"{round(sc['zmax_m'] * 3.28084):,.0f}"],
                  'slope': sc['slope'], 'dem': sc['dem']})
        if (sc.get('imagery') or {}).get('year'):
            f['imagery'].update(year=sc['imagery']['year'], label=sc['imagery']['label'])
    st = _soft(lambda: nap_stats(poly))
    if st:                                      # the measured ground of the lot itself; the scene's extremes stay in elev_scene_m
        f['elev_scene_m'] = f.get('elev_m')
        f['elev_m'], f['nap'] = [st['p2'], st['p98']], st
    elif not sc:
        raise SystemExit('AHN gave no height for this parcel')
    geo = {}
    BAG, BGT = 'kadaster/bag/ogc/v2', 'lv/bgt/ogc/v1'

    def buildings():
        around = items(BAG, 'pand', _box(poly, 200), limit=6000)
        geo['buildings_200m'] = sum(1 for p, g in around if g.distance(poly) <= 200 and 'gesloopt' not in str(p.get('status')).lower())
        vbo = [(p, g) for p, g in items(BAG, 'verblijfsobject', _box(poly, 2)) if poly.buffer(0.5).contains(g)]
        out, area, main = [], 0.0, 0
        for p, g in around:
            a = g.intersection(poly).area
            if a < 4 or a < 0.3 * g.area or any(w in str(p.get('status')).lower() for w in ('gesloopt', 'niet gerealiseerd', 'bouwvergunning')):
                continue
            inside = [v for v, pt in vbo if g.buffer(0.5).contains(pt)]
            use = fix_text(p.get('gebruiksdoel')) or (fix_text(inside[0].get('gebruiksdoel')) if inside else None)
            floor = sum(int(v.get('oppervlakte') or 0) for v in inside) or None
            ht = _soft(lambda: building_height(g)) if a >= 12 else None
            out.append({'year': p.get('bouwjaar'), 'use': use, 'status': fix_text(p.get('status')), 'footprint_m2': round(a, 1), 'floor_m2': floor, 'height_m': ht})
            area += a
            main += 1 if use and 'woon' in use else 0
        adr = None
        if vbo:
            v = sorted(vbo, key=lambda t: (str(t[0].get('huisnummer')), str(t[0].get('huisletter') or '')))[0][0]
            num = f"{v.get('huisnummer')}{v.get('huisletter') or ''}" + (f"-{v['toevoeging']}" if v.get('toevoeging') else '')
            adr = {'street': fix_text(v.get('openbare_ruimte_naam')), 'number': num, 'postcode': v.get('postcode'), 'town': fix_text(v.get('woonplaats_naam')),
                   'text': f"{fix_text(v.get('openbare_ruimte_naam'))} {num}, {v.get('postcode')} {fix_text(v.get('woonplaats_naam'))}", 'count': len(vbo)}
        return {'count': len(out), 'main': main, 'annex': len(out) - main, 'footprint_m2': round(area, 1), 'items': out}, adr

    def roads():
        segs = [(g, fix_text(p.get('stt_naam')), None) for p, g in items('rws/nationaal-wegenbestand-wegen/ogc/v1', 'wegvakken', _box(poly, 70))
                if str(p.get('bst_code') or '') not in ('FP', 'VP', 'BU', 'RP', 'VB', 'VV', 'VD') and str(p.get('wegbehsrt')) != 'R']
        others = [g for p, g in items(BRK, 'perceel', _box(poly, 35)) if not (p['sectie'] == P['section'] and p['perceelnummer'] == P['number'] and p['akr_kadastrale_gemeente_code_waarde'] == P['kad_code'])]
        surf = [g for col in ('wegdeel', 'ondersteunendwegdeel', 'waterdeel', 'ondersteunendwaterdeel') for p, g in items(BGT, col, _box(poly, 40)) if not p.get('eind_registratie')]
        nb = blocking_neighbours(others, surf)
        reach = frontage_reach(rp)
        geo['frontage_rd'] = frontage_edge(poly, segs, reach, nb)
        return frontage(poly, segs, reach, nb)

    def water():
        wat = [g for p, g in items(BGT, 'waterdeel', _box(poly, 15)) if not p.get('eind_registratie')]
        d = ditch_along(poly, wat)
        out = {'ditch_m': d['ditch_m'], 'name': None, 'category': None, 'distance_m': None}
        if d['edge'] is not None:
            geo['water_rd'] = d['edge']
        named = [(g.distance(poly), fix_text(p.get('naamnl')), fix_text(p.get('typewater')), g) for col in ('waterdeel_vlak', 'waterdeel_lijn')
                 for p, g in items('brt/top10nl/ogc/v1', col, _box(poly, 1000)) if p.get('naamnl')]
        if named:
            dist, name, typ, g = min(named, key=lambda t: t[0])
            out.update(name=name, category=typ, distance_m=round(dist, 1))
            if d['edge'] is None:
                geo['water_rd'] = g.boundary.intersection(poly.buffer(1200)) if g.geom_type.endswith('Polygon') else g.intersection(poly.buffer(1200))
        return out

    def water_board():
        pg = [(p, g) for p, g in items('hwh/waterschappen-waterbeheergebieden-imwa/ogc/v1', 'peilgebied', (c.x - 1, c.y - 1, c.x + 1, c.y + 1))]
        hit = [p for p, g in pg if g.contains(c)] or [p for p, g in pg]
        return {'name': fix_text(hit[0].get('waterbeheerder')), 'peilgebied': fix_text(hit[0].get('naam'))} if hit else {'name': None, 'peilgebied': None}

    def safety():
        ks = [(g.distance(poly), p) for p, g in items('hwh/waterschappen-keringen-imwa/ogc/v1', 'waterkering', _box(poly, 3000))]
        dike = None
        if ks:
            prim = [k for k in ks if str(k[1].get('categoriewaterkering')).lower() == 'primair' and k[0] <= min(ks, key=lambda t: t[0])[0] + 150]
            d, p = min(prim or ks, key=lambda t: t[0])
            dike = {'name': fix_text(p.get('naam')), 'category': fix_text(p.get('categoriewaterkering')), 'distance_m': round(d, 1), 'board': fix_text(p.get('waterbeheerder'))}
        zs = [(g.intersection(poly), fix_text(p.get('zoneringtype'))) for col in ('beschermingszone', 'waterstaatswerkwaterkering')
              for p, g in items('hwh/waterschappen-zoneringen-imwa/ogc/v1', col, _box(poly, 2)) if p.get('statusleggerwaterveiligheid', p.get('statuslegger')) != 'Niet van toepassing']
        zs = [(g, n or 'Waterstaatswerk waterkering') for g, n in zs if g.area > 0.01 * poly.area]
        zone, share = None, 0
        if zs:
            u = unary_union([g for g, _ in zs])
            geo['dike_rd'] = u
            share = round(min(1.0, u.area / poly.area), 3)
            zone = sorted({n for _, n in zs})[0] if len({n for _, n in zs}) == 1 else ' + '.join(sorted({n for _, n in zs})[:2])
        ror, rtype = None, None
        try:
            hits = feature_info(SVC + 'rws/overstromingen-risicogebied/wms/v1_0', 'NZ.RiskZone', c.x, c.y, 10)
            ror = bool(hits)
            rtype = '; '.join(sorted({fix_text(h[2].get('description')) for h in hits if h[2].get('description')})[:2]) or None
        except Exception as e:
            print('   fact failed: ROR', str(e)[:120], flush=True)
        return {'status': 'ok', 'dike': dike, 'zone': zone, 'zone_share': share, 'ror': ror, 'ror_type': rtype}

    def zoning():
        layers = 'enkelbestemming,dubbelbestemming,bouwvlak,maatvoering,bestemmingsplangebied'
        seen, feats = set(), []
        pts = sample_points(poly, 9 if poly.area < 8000 else 16)
        with ThreadPoolExecutor(3) as ex:
            for hits in ex.map(lambda p: feature_info(PLANS, layers, p[0], p[1]), pts):
                for layer, fid, props, g in hits:
                    if fid not in seen:
                        seen.add(fid)
                        feats.append({'layer': layer, 'geom': g, 'p': props})
        z, shapes = zoning_from(poly, feats)
        geo['zones_rd'] = shapes
        return z

    def nature():
        n2k = items('rvo/natura2000/ogc/v1', 'natura2000', _box(poly, 3000))
        on = share_by(poly, [(g, fix_text(p.get('naam_n2k'))) for p, g in n2k])
        out = [{'kind': 'Natura 2000', 'name': k, 'share': v} for k, v in on.items() if v >= 0.01]
        if out:
            geo['nature_rd'] = unary_union([g for p, g in n2k if fix_text(p.get('naam_n2k')) == out[0]['name']]).intersection(poly)
        near = None
        if n2k:
            d, p = min(((g.distance(poly), p) for p, g in n2k), key=lambda t: t[0])
            near = {'name': fix_text(p.get('naam_n2k')), 'kind': fix_text(p.get('beschermin')), 'distance_m': round(d, 0)}
        return out, near

    def heritage():
        api = 'rce/beschermde-gebieden-cultuurhistorie/ogc/v1'
        out = []
        for p, g in items(api, 'rce_inspire_polygons', _box(poly, 2)):
            a = g.intersection(poly).area / poly.area
            if a >= 0.01:
                ns = str(p.get('namespace') or '')
                typ = 'UNESCO World Heritage' if 'werelderfgoed' in ns else 'Protected townscape (beschermd gezicht)' if 'gezicht' in ns else 'Rijksmonument' if 'rijksmonum' in ns else 'Protected heritage site'
                out.append({'type': typ, 'name': fix_text(p.get('text')), 'share': round(min(a, 1.0), 3)})
        for p, g in items(api, 'rce_inspire_points', _box(poly, 2)):
            if poly.contains(g):
                out.append({'type': 'Rijksmonument', 'name': fix_text(p.get('text')), 'share': 0})
        return sorted(out, key=lambda x: -x['share'])

    def wkpb():
        out = []
        for p, g in items('kadaster/brk-publiekrechtelijke-beperkingen-wkpb/ogc/v1', 'pb_multipolygon', _box(poly, 2)):
            if g.intersection(poly).area > 0.01 * poly.area:
                out.append({'group': fix_text(p.get('naam_groep')), 'basis': fix_text(p.get('grondslag_omschrijving')), 'date': str(p.get('datum_in_werking') or '')[:10] or None})
        return out

    def crop():
        best = None
        for p, g in items('rvo/gewaspercelen/ogc/v1', 'brpgewas', _box(poly, 2)):
            a = g.intersection(poly).area / poly.area
            if a >= 0.2 and (best is None or a > best['share']):
                best = {'crop': fix_text(p.get('gewas')), 'category': fix_text(p.get('category')), 'year': p.get('jaar'), 'share': round(min(a, 1.0), 3)}
        return best

    def soil():
        hits = feature_info(SVC + 'bzk/bro-bodemkaart/wms/v1_0', 'soilarea', c.x, c.y, 3)
        return {'code': hits[0][2].get('first_soilcode') or hits[0][2].get('soilcode'), 'name': fix_text(hits[0][2].get('first_soilname'))} if hits else None

    def foundation():
        for p, g in items('rvo/indicatieve-aandachtsgebieden-funderingsproblematiek/ogc/v1', 'indgebfunderingsproblematiek', (c.x - 1, c.y - 1, c.x + 1, c.y + 1)):
            if g.contains(c):
                return fix_text(p.get('legenda'))
        return None

    br = _soft(buildings)
    f['buildings'], f['address'] = br if br else (None, None)
    f['woonplaats'] = (f['address'] or {}).get('town')
    with ThreadPoolExecutor(5) as ex:
        futs = {k: ex.submit(_soft, fn, d) for k, fn, d in (
            ('_roads', roads, None), ('water', water, None), ('water_board', water_board, None), ('safety', safety, {'status': 'failed'}),
            ('zoning', zoning, {'status': 'failed'}), ('_nature', nature, None), ('heritage', heritage, None), ('wkpb', wkpb, None), ('crop', crop, None),
            ('soil', soil, None), ('foundation', foundation if is_home(f) else (lambda: None), None))}
        r = {k: v.result() for k, v in futs.items()}
    rd = r.pop('_roads') or {'frontage_m': 0.0, 'access_road': None, 'access_roads': []}
    nat = r.pop('_nature')
    f.update(r); f.update(rd)
    f['nature'], f['nature_near'] = nat if nat else (None, None)
    f['near'] = {'buildings_200m': geo.pop('buildings_200m', None)}
    return f, poly, geo


# =================================================================== rasters (photo and height) for prep.py
def _write_tif(path, arr, bbox, nodata=None, jpeg=False):
    import rasterio
    from rasterio.transform import from_bounds
    h, w = arr.shape[-2:]
    cnt = 1 if arr.ndim == 2 else arr.shape[0]
    kw = dict(compress='jpeg', jpeg_quality=92, photometric='ycbcr', blockxsize=512, blockysize=512) if jpeg else dict(compress='deflate')
    with rasterio.open(path, 'w', driver='GTiff', width=w, height=h, count=cnt, dtype=arr.dtype, crs=f'EPSG:{EPSG_RD}', transform=from_bounds(*bbox, w, h),
                       tiled=True, nodata=nodata, **kw) as d:
        d.write(arr if arr.ndim == 3 else arr[None])


def tone(a):
    """The spring flight is dark and cold: prep.py's stretch is set by the white roofs, so the fields came out as a murky
    blue green. One mild curve on every tile: lighter mid tones, a little warmer. Black stays black (no data)."""
    import numpy as np
    lut = np.array([[round(min(255, 255 * (i / 255) ** g * k)) for i in range(256)] for g, k in TONE], np.uint8)
    out = np.stack([lut[c][a[c]] for c in range(3)])
    return np.where((a.sum(0) > 6) & (out.sum(0) <= 6), 3, out).astype(np.uint8)


def ortho_tile(bbox, w, h, layer=None):
    import numpy as np
    from PIL import Image
    b = http(ORTHO['wms'], dict(service='WMS', version='1.3.0', request='GetMap', layers=layer or ORTHO['layer'], styles='', crs=f'EPSG:{EPSG_RD}',
                                bbox=','.join(f'{v:.3f}' for v in bbox), width=w, height=h, format='image/jpeg'), timeout=180)
    a = np.array(Image.open(io.BytesIO(b)).convert('RGB')).transpose(2, 0, 1)
    if a.shape[1:] != (h, w):
        raise RuntimeError(f'ortho tile {a.shape} is not {h}x{w}')
    return a


def photo_year(cx, cy):
    """Which flight the 'Actueel' layer shows here: the year layer whose picture is the same (None when no year
    layer matches). The service has no date per pixel."""
    import numpy as np
    box_ = (cx - 40, cy - 40, cx + 40, cy + 40)
    try:
        cur = ortho_tile(box_, 400, 400).astype(np.int16)
        for y in range(time.gmtime().tm_year, time.gmtime().tm_year - 4, -1):
            try:
                if float(np.abs(ortho_tile(box_, 400, 400, f'{y}_orthoHR').astype(np.int16) - cur).mean()) < 1.0:
                    return y
            except Exception:
                continue
    except Exception:
        pass
    return None


def fetch_ortho(plan, raw, log=print):
    """The photo for prep.py: raw/img (native + mid) and raw/img_outer. The files are GeoTIFFs with the name ending
    prep.py globs for (*.jp2); GDAL reads them by content. The mid tiles leave out the ground of the native photo
    (photo_tiles.py) and are stored without loss; the native tiles as JPEG inside the TIFF."""
    os.makedirs(os.path.join(raw, 'img'), exist_ok=True); os.makedirs(os.path.join(raw, 'img_outer'), exist_ok=True)
    nb = plan['native']['bbox']
    jobs = [(k, i, t) for k in ('native', 'mid', 'outer') for i, t in enumerate(plan[k]['tiles'])]

    def one(job):
        k, i, (bbox, w, h) = job
        path = os.path.join(raw, 'img_outer' if k == 'outer' else 'img', f"{'a' if k == 'native' else 'b' if k == 'mid' else 'c'}_{k}_{i:03d}.jp2")
        if os.path.exists(path):
            return
        a = tone(ortho_tile(bbox, w, h))
        for n, (part, box_) in enumerate(cut_out(a, bbox, nb) if k == 'mid' else [(a, bbox)]):
            q = path if n == 0 else path.replace('.jp2', f'_{n}.jp2')
            _write_tif(q + '.tmp', part, box_, jpeg=(k == 'native'))
            os.replace(q + '.tmp', q)
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(one, jobs))
    log(f"   ortho {ORTHO['layer']}: {len(plan['native']['tiles'])} tiles at {plan['native']['res']} m, {len(plan['mid']['tiles'])} at {plan['mid']['res']} m, {len(plan['outer']['tiles'])} at {plan['outer']['res']} m")


def fetch_dem(cx, cy, plan, raw, log=print):
    """AHN terrain model at 0.5 m around the parcel and at 5 m for the far ground, gaps (water, buildings) filled.
    Returns (near paths, far paths) for prep.py's order.json."""
    import numpy as np
    os.makedirs(os.path.join(raw, 'dem'), exist_ok=True)

    def cover(name, half, res, chunk):
        path = os.path.join(raw, 'dem', name + '.tif')
        if os.path.exists(path):
            return path
        x0, y0 = math.floor(cx - half), math.floor(cy - half)
        n = int(math.ceil(2 * half / res))
        out = np.full((n, n), np.nan, np.float32)
        wins = [(i, j) for j in range(0, n, chunk) for i in range(0, n, chunk)]

        def one(ij):
            i, j = ij
            w, h = min(chunk, n - i), min(chunk, n - j)
            bx0, by1 = x0 + i * res, y0 + n * res - j * res
            a = ahn_window('dtm_05m', (bx0, by1 - h * res, bx0 + w * res, by1), res)
            if a.shape != (h, w):
                raise RuntimeError(f'AHN: got {a.shape}, asked {h}x{w}')
            out[j:j + h, i:i + w] = a
        with ThreadPoolExecutor(3) as ex:
            list(ex.map(one, wins))
        filled, share = fill_gaps(out)
        if share >= 1.0:
            raise SystemExit('AHN has no height here (outside the Netherlands?)')
        _write_tif(path, np.where(np.isnan(filled), -9999, filled).astype(np.float32), (x0, y0, x0 + n * res, y0 + n * res), nodata=-9999)
        log(f'   AHN dtm_05m: {n}x{n} at {res} m, {share * 100:.0f}% without a value (water, buildings, abroad), filled from the nearest ground')
        return path
    near = cover('ahn05', (plan['c_half'] + 400) * 1.06, 0.5, 1500)
    far = cover('ahn5m', (plan['OUTER'] + 1000) * 1.06, 5.0, 1000)
    return [near], [far]
