"""North Carolina for PlotFlight: one parcel from the state's open data (NC OneMap) plus the US national sources.

Host services.nconemap.gov (no key): parcels of all 100 counties, 6-inch state photo, road centrelines (NG911),
address points, streams of the 19 western counties, public schools. USGS: 3DEP 1 m lidar and NAIP. FEMA, USDA and
Overture are asked through fetch.py's own functions. Terms: https://www.nconemap.gov/pages/terms ("free and
unrestricted use", no written release needed, no warranty).

PRIVACY: the parcel layer also carries names and mailing addresses of people. Only PARCEL_FIELDS is ever requested
(never "*"), keep_fields() drops anything else a server might send, and a legal description, in which counties write
names, is cut down to its lot, tract and plat references (legal_ref).

Pure rules on top (test_nc_onemap.py), network below. The film's shared moments (size, frontage, gentle ground,
elevation, flood, septic) are film_v2.py's own; only what is different here is written here.
"""
import copy, json, math, os, re, subprocess, time, urllib.parse
from concurrent.futures import ThreadPoolExecutor
import film_v2
import us_frontage
from photo_tiles import cut_out
import be_flanders as be                     # tile_grid, pick_total: geometry and timing, no Flemish text

_BASE_MOMENTS, _BASE_CHECK = film_v2.moments, film_v2.fact_check          # before nc_order.py replaces them
BE_NAMES = ('tile_grid', 'pick_total')
ONEMAP = 'https://services.nconemap.gov/secure/rest/services/'
PARCELS = ONEMAP + 'NC1Map_Parcels/MapServer/1'
ROADS = ONEMAP + 'NC1Map_Transportation/MapServer/0'
ADDRESSES = ONEMAP + 'AddressNC/NC1Map_Addresses/MapServer/0'
STREAMS = ONEMAP + 'NC1Map_Hydrography/MapServer/4'
SCHOOLS = ONEMAP + 'NC1Map_Education/MapServer/3'
SEAMS = ONEMAP + 'NC1Map_Ortho_Acquisition_Related/MapServer/'
PHOTOS = {'state': {'url': ONEMAP + 'Imagery/Orthoimagery_Latest/ImageServer', 'key': 'nc-ortho-6in', 'res_m': 0.1524, 'max_px': 4000, 'credit': 'NC Orthoimagery Program (NCCGIA, NC 911 Board)'},
          'naip': {'url': 'https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer', 'key': 'usgs-naip-60cm', 'res_m': 0.6, 'max_px': 3000, 'credit': 'USGS / USDA NAIP',
                   'sat': 0.74, 'gamma': 1.18}}
PARCEL_FIELDS = ('parno', 'gisacres', 'recareano', 'improvval', 'landval', 'parval', 'struct', 'structyear', 'parusecode', 'parusedesc', 'parvaltype',
                 'legdecfull', 'siteadd', 'scity', 'cntyname', 'cntyfips', 'transfdate')
ACRE = 4046.86
FT = 3.28084
# the 19 western counties have the state's own detailed stream map; elsewhere we say so instead of "no stream"
STREAM_COUNTIES = {'Alleghany', 'Ashe', 'Avery', 'Buncombe', 'Burke', 'Caldwell', 'Cherokee', 'Clay', 'Cleveland', 'Graham', 'Haywood', 'Henderson', 'Jackson', 'Macon',
                   'Madison', 'McDowell', 'Mitchell', 'Polk', 'Rutherford', 'Swain', 'Transylvania', 'Watauga', 'Wilkes', 'Yancey'}
RIDGE = 'N.C. General Statutes 113A-205 to 214 (Mountain Ridge Protection Act)'
# Zoning, building rules and tax are county by county: only what was read, with where and when. Another county = "not looked up".
COUNTIES = {
    'Watauga': {
        'checked': '25 Dec 2026',
        'ordinance': 'Watauga County Planning and Development Ordinance',
        'zoning_v': 'No countywide zoning',
        'zoning_s': 'County zoning covers Foscoe-Grandfather and historic Valle Crucis. Ask about this lot.',
        'zoning_src': 'Watauga County ordinance, chapters 10 and 20',
        'zoning_sheet': 'The county has no countywide zoning: its ordinance zones the Foscoe-Grandfather community (ch. 10) and the Valle Crucis historic district (ch. 20). Water-supply watersheds '
                        '(ch. 21, map not checked), high-impact uses and subdivisions have their own rules. Ask Planning and Inspections in Boone (828-265-8043) about this lot.',
        'height_ft': 40,
        'height_src': 'Watauga County ordinance, chapter 12 · N.C. General Statute 113A-206',
        'height_sheet': 'No dwelling higher than 40 feet anywhere in the unincorporated county (ch. 12). The state ridge law covers ridges of 3,000 feet or more, 500 feet above '
                        'the valley, with the land up to 100 feet below the crest: the map at the register of deeds shows whether this lot is on one.',
        'tax': {'county': 0.318, 'fire': 0.05, 'fire_name': 'Meat Camp', 'year': 2026}, 'tax_url': 'wataugacounty.org, Tax Rates (2026)',
        'reappraisal': 'County values date from the 2022 reappraisal; the state table lists the next for 2027, so this figure can change soon.',
        'landslide': 'The N.C. Geological Survey has mapped landslide hazards in this county (landslidesncgs.org); that map is not in this sheet. Steep ground: look it up before you plan a house or drive.'}}


# =================================================================== pure: privacy
def is_personal(name):
    """True for a field of the parcel layer that is about a person: who holds the land (or what lies under it) and the
    address the tax bill goes to."""
    n = name.lower()
    return n.startswith(('own', 'mail', 'madd', 'subown', 'subsurf')) or n in ('munit', 'mcity', 'mstate', 'mzip')


def keep_fields(attrs):
    return {k: v for k, v in attrs.items() if k in PARCEL_FIELDS}


def legal_ref(text):
    """Lot, tract and plat references of a legal description, nothing else: "REMAINDER, <name> PROP, 20.220AC, PB30 PG061"
    is "Remainder, plat book 30, page 61". None when there is none."""
    t = str(text or '').upper()
    out = []
    if re.match(r'\s*REMAINDER\b', t):
        out.append('Remainder')
    for pat, word in ((r'\bLOTS?\s*#?\s*(\d+[A-Z]?(?:-[A-Z0-9]{1,2})?)\b', 'Lot'), (r'\b(?:TRACT|TR|T)\s*[-#]?\s*(\d+[A-Z]?(?:-[A-Z0-9]{1,2})?)\b', 'Tract')):
        m = re.search(pat, t)
        if m:
            out.append(f'{word} {m.group(1)}')
            break
    m = re.search(r'\bPB\s*(\d+)\s*(?:PG|P|/)\s*(\d+)\b', t)
    if m:
        out.append(f'plat book {int(m.group(1))}, page {int(m.group(2))}')
    s = ', '.join(out)
    return s[:1].upper() + s[1:] if s and s != 'Remainder' else None


def legal_acres(text, recorded):
    """The recorded acreage: the county's own field, else the figure in the legal description. None when neither has it."""
    if recorded and recorded > 0:
        return round(float(recorded), 3)
    m = re.search(r'\b(\d+(?:\.\d+)?)\s*(?:AC|ACRES?)\b', str(text or '').upper())
    return round(float(m.group(1)), 3) if m and float(m.group(1)) > 0 else None


def public_facts(f):
    """What goes into facts.json; refuses anything that looks like a field about people."""
    out = copy.deepcopy(f)
    txt = json.dumps(out, default=str).lower()
    for w in ('owner', 'ownname', 'mailadd', 'mail_addr', 'name_care', 'maddstname'):
        if w in txt:
            raise ValueError(f'facts carry the word "{w}": a raw service field was stored')
    return out


# =================================================================== pure: geometry, tax
def streams_on(parcel, lines):
    """The mapped streams inside the outline. `lines`: (LineString, name) in metres. Returns ({count, length_m, names},
    geometry): pieces that touch are one stream."""
    from shapely.ops import linemerge, unary_union
    from shapely.geometry import MultiLineString
    parts, names = [], []
    for g, n in lines:
        c = g.intersection(parcel)
        ps = [q for q in getattr(c, 'geoms', [c]) if q.geom_type == 'LineString' and q.length > 1]
        parts += ps
        if ps and str(n or '').strip() and str(n).strip() not in names:
            names.append(str(n).strip())
    if not parts:
        return {'status': 'ok', 'count': 0, 'length_m': 0.0, 'names': []}, None
    u = unary_union(parts)
    blobs = u.buffer(1.5)
    count = len(getattr(blobs, 'geoms', [blobs]))
    if u.geom_type == 'MultiLineString':
        u = linemerge(u)
    if u.geom_type == 'LineString':
        u = MultiLineString([u])
    return {'status': 'ok', 'count': count, 'length_m': round(float(u.length), 1), 'names': names}, u


def tax_for(county, value):
    t = (COUNTIES.get(county) or {}).get('tax')
    if not t or not value:
        return {'tax_est': None, 'tax_rates': t if value else None}
    return {'tax_est': round(value * (t['county'] + t['fire']) / 100, -1), 'tax_rates': t}


def download_plan(cx, cy, rp, photo):
    """The photo at the three resolutions of prep.py's texture levels (same extents as prep.py derives), in UTM."""
    L2, L1, OUTER = max(620.0, 1.9 * rp), max(1500.0, 4.5 * rp), max(6400.0, 10 * rp)
    plan = {'L2': L2, 'L1': L1, 'OUTER': OUTER, 'c_half': max(800.0, 1.6 * rp)}
    for k, half, res in (('native', L2 + 30, photo['res_m']), ('mid', L1 + 50, max(photo['res_m'], 0.6)), ('outer', OUTER + 150, round(2 * OUTER / 4096, 1))):
        tiles = be.tile_grid(cx - half, cy - half, cx + half, cy + half, res, photo['max_px'])
        plan[k] = {'res': res, 'tiles': tiles, 'bbox': (min(t[0][0] for t in tiles), min(t[0][1] for t in tiles), max(t[0][2] for t in tiles), max(t[0][3] for t in tiles))}
    return plan


# =================================================================== pure: the film
V2_SHOTS = {'title': 'A', 'size': 'B', 'frontage': 'B', 'elevation': 'C', 'gentle': 'C', 'water': 'C', 'flood': 'D', 'septic': 'D', 'zoning': 'D', 'height': 'D',
            'value': 'D', 'school': 'D', 'todo': 'E', 'summary': 'E'}
V2_DROP = ['school', 'height', 'septic']
pick_total = be.pick_total


def steep(f):
    """Hardly any gentle ground (under a tenth of the lot) on a lot that is steep in the middle too."""
    return f['slope']['acres_lt15'] < 0.1 * f['outline_acres'] and f['slope']['median_pct'] >= 25


def _assessor(f):
    return f"{f['county']} County Assessor via NC OneMap" + (f", {f['parcel_month']}" if f.get('parcel_month') else '')


def moments(f, public_sample=False):
    """film_v2.moments() with what is different in North Carolina: the state, the sources, the streams, the county's
    own rules, the tax value, and what the buyer still has to ask for."""
    g = dict(f, tax_est=None)
    by = {m['id']: m for m in _BASE_MOMENTS(g, public_sample)}
    c = COUNTIES.get(f['county']) or {}
    home = film_v2.is_home(f)
    by['title']['k'] = f"{f['county']} County, North Carolina"
    by['size']['src'] = _assessor(f)
    if not home and f.get('legal_acres') and f.get('imp_value') == 0:
        rec = 'on the recorded plat' if 'plat' in (f.get('legal_desc') or '') else 'on record'
        by['size']['s'] = by['size']['s'].replace('on the deed', rec)
        if f.get('buildings_on_lot') == 0 and f.get('addresses_on_lot') == 0:       # not taxed, no footprint, no address
            by['size']['s'] = f"{f['legal_acres']:.2f} acres {rec}, no building on it"
    fr = by['frontage']
    fr['src'] = 'State road centerlines (NC 911 Board, NC OneMap)'
    sl = f['slope']
    if steep(f):                            # "0.2 acres of gentle ground" would hide what matters: say how steep it is
        by['gentle'].update(k='Steep ground', v=f"{sl['median_pct']:.0f}% typical slope", s=f"Only {sl['acres_lt15']:.1f} acres slope less than 15%")
    s = f.get('streams') or {}
    if s.get('status') == 'ok':
        src = 'State stream map (NC OneMap)'
        if s['count']:
            n = 'One' if s['count'] == 1 else 'Two' if s['count'] == 2 else 'Three' if s['count'] == 3 else str(s['count'])
            what = f"{' and '.join(s['names'])} on the lot." if s.get('names') else f"{n} mapped {'stream runs' if s['count'] == 1 else 'streams run'} down the lot."
            by['water'] = {'id': 'water', 'k': 'Water', 'v': f"≈ {film_v2.ft(s['length_m'])} ft of stream", 's': what, 'src': src, 'labels': ['Stream']}
        else:
            by['water'] = {'id': 'water', 'k': 'Water', 'v': 'No mapped stream', 's': 'on the state stream map. A site visit decides.', 'src': src}
    if c:
        by['zoning'] = {'id': 'zoning', 'k': 'Zoning', 'v': c['zoning_v'], 's': c['zoning_s'], 'src': c['zoning_src']}
        by['height'] = {'id': 'height', 'k': 'Building height', 'v': f"{c['height_ft']} ft limit for homes", 's': 'Countywide. State ridge law can also apply near a crest.', 'src': c['height_src']}
    if 'value' in by:
        by['value']['k'] = 'County tax value'
        by['value']['src'] = _assessor(f)
        if f.get('market_value'):
            t = f.get('tax_rates')
            by['value']['s'] = f"About {film_v2.money(f['tax_est'])} tax a year, at the county's {t['year']} rates" if f.get('tax_est') else 'Tax rate not looked up'
        else:
            by['value']['s'] = 'The county lists no value.'
    ask = ['title', 'easements', 'septic evaluation', 'landslide map']
    if not c:
        ask.insert(0, 'zoning')
    by['todo'] = {'id': 'todo', 'k': 'Still to check', 'v': 'Not in open data', 's': ', '.join(ask).capitalize(), 'src': 'Register of deeds, county, N.C. Geological Survey'}
    order = ('title', 'size', 'frontage', 'elevation', 'gentle', 'water', 'flood', 'septic', 'zoning', 'height', 'school', 'value', 'todo', 'summary')
    return [by[i] for i in order if i in by]


def show_for(m, f, sc, geo):
    """film_v2.extra_show(): the streams as pale blue lines on the lot. Everything else is film_v2's own drawing."""
    w = (geo or {}).get('water') or {}
    if m['id'] == 'water' and w.get('lines') and m['v'].startswith('≈'):
        ends = [p for l in w['lines'] for p in (l[0], l[-1])]
        return {'kind': 'water', 'lines': w['lines'], 'at': max(ends, key=lambda p: math.hypot(*p)), 'label': m['labels'][0]}
    return None


def fact_check(ov, f):
    """film_v2.fact_check() for the shared figures, then ours, each derived again from facts.json."""
    bad = _BASE_CHECK(ov, f)
    by = {m['id']: m for m in ov['cards']}
    s = f.get('streams') or {}
    if 'water' in by:
        want = f"{film_v2.ft(s['length_m'])} ft" if s.get('count') else 'No mapped stream'
        if want not in by['water']['v']:
            bad.append(f'water: "{by["water"]["v"]}" does not carry "{want}" from facts.json')
    if 'gentle' in by and steep(f) and (f"{f['slope']['median_pct']:.0f}%" not in by['gentle']['v'] or f"{f['slope']['acres_lt15']:.1f} acres" not in by['gentle']['s']):
        bad.append('gentle: the slope is not the one in facts.json')
    if 'value' in by and f.get('tax_est') and film_v2.money(f['tax_est']) not in by['value']['s']:
        bad.append(f'value: the tax in "{by["value"]["s"]}" is not the one in facts.json')
    if ('zoning' in by or 'height' in by) and f['county'] not in COUNTIES:
        bad.append(f'zoning: no ordinance was read for {f["county"]} County')
    if 'North Carolina' not in ov['loc']['k']:
        bad.append('title: the state is missing')
    return bad


def credits(f, ve=1.0, public_sample=False):
    c = COUNTIES.get(f['county'])
    c1 = [(f.get('imagery') or {}).get('label', 'Aerial photo'), 'USGS 3DEP ' + ('lidar' if f['dem'] == '1m' else 'elevation'), f"NC OneMap (parcels: {f['county']} County; roads, streams)",
          'FEMA NFHL', 'USDA NRCS Soil Survey'] + ([f"{f['county']} County ordinance" + ('' if public_sample else ' and tax rates')] if c else []) + ['Overture Maps / © OpenStreetMap contributors']
    c2 = ["The boundary is the county's mapped outline, not a survey"] + ([] if public_sample or not f.get('tax_est') else ['Tax is an estimate'])
    if ve > 1.001:
        c2.append(f'Terrain height exaggerated {ve:.1f}×')
    return ['Sources: ' + ' · '.join(c1), ' · '.join(c2), 'Film by PlotFlight']


# =================================================================== pure: the sheet
_BASE_ROWS = None


def base_rows():
    """make_order.py's own sheet_rows, kept before nc_order.py puts ours in its place."""
    global _BASE_ROWS
    if _BASE_ROWS is None:
        import make_order
        _BASE_ROWS = make_order.sheet_rows
    return _BASE_ROWS


def sheet_rows(f):
    """Rows (label, value, source). The rows that are the same in every state come from make_order.sheet_rows()."""
    base = {r[0]: r for r in base_rows()(dict(f, tax_est=None, legal_desc=None))}
    c = COUNTIES.get(f['county']) or {}
    src = 'NC OneMap parcels: ' + _assessor(f).split(' via')[0] + (f" ({f['parcel_month']})" if f.get('parcel_month') else '')
    rows = [('Location', f"{f['county']} County, North Carolina · {f['lat']:.5f}° N, {-f['lon']:.5f}° W" + (f" · {f['situs'].title()}" if f.get('situs') else ' · no street address yet'), src + ' · AddressNC'),
            ('Parcel', f"Parcel number {f['prop_id']} · " + (f['legal_desc'] or 'no lot or plat reference published') + (f" · county use code: {f['use_desc'].lower()}" if f.get('use_desc') else ''), src),
            ('Size', f"{f['gis_acres']:.2f} acres by the county's mapped outline · " + (f"{f['legal_acres']:.2f} acres on record" if f.get('legal_acres') else 'no recorded acreage published')
             + (' · no building on the tax roll' if f.get('imp_value') == 0 else '') + (', building footprints or address points' if f.get('buildings_on_lot') == 0 and f.get('addresses_on_lot') == 0 else ''),
             src + ' · Overture buildings · AddressNC')]
    if f.get('market_value'):
        t = f.get('tax_rates')
        rows.append(('Tax value', f"{film_v2.money(f['market_value'])} (land {film_v2.money(f.get('land_value') or 0)}, buildings {film_v2.money(f.get('imp_value') or 0)}). {c.get('reappraisal', 'Counties reappraise at least every eight years: ask for the year.')} Not a market price.", src))
        rows.append(('Est. yearly tax', f"≈ {film_v2.money(f['tax_est'])} = county {t['county']} + fire district {t['fire']} per $100 ({t['fire_name']} district assumed from the road; most districts have this rate). Before any relief program or fees."
                     if f.get('tax_est') else 'Rate of this county not looked up.', c.get('tax_url', 'ncdor.gov, county tax rates')))
    else:
        rows.append(('Tax value', 'Not published by the county.', src))
    rows.append(base['Elevation'])
    rows.append(base['Slope'])
    fr = f.get('frontage_m') or 0
    rows.append(('Road frontage', (f"≈ {us_frontage.feet(fr)} ft ({fr:.0f} m) {us_frontage.where(f)}. A driveway needs a permit from the road's authority (NCDOT on a state road).")
                 if us_frontage.shown(f) else 'No mapped road along the boundary; check legal access and easements.', 'NC 911 Board road centerlines via NC OneMap + mapped outline'))
    s = f.get('streams') or {}
    if s.get('status') == 'ok':
        rows.append(('Streams', (f"{s['count']} mapped, ≈ {film_v2.ft(s['length_m'])} ft on the lot" + (f" ({', '.join(s['names'])})" if s.get('names') else ', without a name on the map') + '. Buffers and crossings can need a permit.')
                     if s['count'] else 'None on the lot on the state stream map.', 'NC Stream Mapping Program (western counties) via NC OneMap'))
    else:
        rows.append(('Streams', 'The state\'s detailed stream map does not cover this county.', 'NC OneMap'))
    if 'Soils' in base and len(f['soil'].get('units') or []) > 2:         # the two largest units; four long names do not fit a page
        so = f['soil']
        br = f". Bedrock at {film_v2.inches(so['bedrock_in'])} in." if so.get('bedrock_in') else ''
        base['Soils'] = ('Soils', '; '.join(f'{n} (~{p * 100:.0f}%)' for n, p in so['units'][:2]) + '; smaller units not listed' + br, base['Soils'][2])
    rows += [base[k] for k in ('Flood zone', 'Soils', 'Septic', 'Septic (if no sewer)', 'Soils / septic') if k in base]
    rows.append(('Zoning', c['zoning_sheet'] if c else 'Not looked up for this county: zoning in North Carolina is by county and town. Ask the county planning office.',
                 f"{c['ordinance']}, read {c['checked']}" if c else 'County planning office'))
    if c:
        rows.append(('Building height', c['height_sheet'], f"{c['ordinance']}, ch. 12 · {RIDGE}"))
    rows.append(('Landslide hazard', c.get('landslide', 'Not in this sheet: ask the N.C. Geological Survey (landslidesncgs.org covers part of the mountains).'), 'N.C. Geological Survey (DEQ)'))
    near = f.get('near') or {}
    t = near.get('town')
    parts = [f"{t['name']} ≈ {film_v2.miles(t['drive_mi'])} by road" if t.get('drive_mi') else f"{t['name']} {film_v2.miles(t['straight_mi'])} in a straight line"] if t else []
    parts += [f'{n} {film_v2.miles(d)} (straight line)' for n, d in (near.get('schools') or [])[:2]]
    if near.get('grocery'):
        parts.append(f"grocery: {near['grocery'][0]} {film_v2.miles(near['grocery'][1])}")
    rows.append(('Town & schools', ' · '.join(parts) or 'Not found in open data.', 'Overture Maps (town, road distance, grocery) · NC public schools via NC OneMap'))
    rows.append(('Still to check', 'Title, easements, covenants, road agreements and mineral rights (register of deeds, attorney); a septic site evaluation (county environmental health); wildfire risk.', 'Not in this data'))
    return rows


def sheet_meta(f, map_span_m):
    return {'title': f"{film_v2.acres_txt(f['gis_acres'])} acres · {(f.get('access_roads') or [''])[0] + ', ' if f.get('access_roads') else ''}{f['county']} County, NC",
            'sub': f"Property sheet built from free public data on {time.strftime('%d %b %Y')}", 'hero_caption': 'The lot as the film shows it (real relief)',
            'map_caption': f"Aerial, {f['imagery']['label']}, north up, ~{round(map_span_m * FT / 100) * 100:,.0f} ft across",
            'disclaimer': "The boundary is the county's mapped outline, not a survey; only a licensed surveyor can stake it out. Value, tax, frontage and distances are estimates from public datasets and may be out of date. "
                          "The county and the state decide on zoning, ridge, watershed, driveway and septic questions. Not an appraisal and not legal advice. Data: NC OneMap (NC Center for Geographic Information and Analysis; "
                          "parcels from the county; no warranty) · USGS 3DEP and USGS/USDA NAIP (public domain) · FEMA NFHL · USDA NRCS SSURGO · Overture Maps Foundation (© OpenStreetMap contributors, ODbL; places CDLA-Permissive-2.0)."}


# =================================================================== network
def query(layer, geom=None, kind='esriGeometryEnvelope', fields='objectid', where='1=1', geometry=True, limit=2000):
    """ArcGIS REST query in WGS84. Returns the features; raises when the service answers with an error."""
    p = {'where': where, 'outFields': fields, 'returnGeometry': str(geometry).lower(), 'outSR': 4326, 'f': 'json', 'resultRecordCount': limit}
    if geom:
        p.update(geometry=geom, geometryType=kind, inSR=4326, spatialRel='esriSpatialRelIntersects')
    body = urllib.parse.urlencode(p)
    err = None
    for i in range(4):
        r = subprocess.run(['curl', '-s', '-m', '120', '-X', 'POST', '--data-binary', '@-', layer + '/query'], input=body, capture_output=True, text=True)
        try:
            j = json.loads(r.stdout)
            if 'features' in j:
                return j['features']
            err = j.get('error')
        except ValueError:
            err = r.stdout[:120] or f'curl {r.returncode}'
        time.sleep(2 + 2 * i)
    raise RuntimeError(f'{layer}: {err}')


def _poly(rings):
    from shapely.geometry import Polygon
    ps = [Polygon(r) for r in rings if len(r) > 3]
    return Polygon(max(ps, key=lambda p: p.area).exterior)


def _parcel(fs, what):
    if not fs:
        raise SystemExit(f'parcel {what} not found in the NC OneMap parcel layer')
    fs = sorted(fs, key=lambda x: -(x['attributes'].get('gisacres') or 0))
    return {'attrs': keep_fields(fs[0]['attributes']), 'poly_ll': _poly(fs[0]['geometry']['rings'])}


def parcel_by_no(parno, county):
    if not re.fullmatch(r'[0-9A-Za-z .\-]+', parno) or not re.fullmatch(r'[A-Za-z .\-]+', county):
        raise SystemExit('a parcel number has digits, letters and dashes only')
    return _parcel(query(PARCELS, fields=','.join(PARCEL_FIELDS), where=f"parno='{parno}' AND UPPER(cntyname)='{county.upper()}'"), f'{parno} ({county})')


def parcel_at(lon, lat):
    return _parcel(query(PARCELS, f'{lon},{lat}', 'esriGeometryPoint', ','.join(PARCEL_FIELDS)), f'at {lat}, {lon}')


def lidar_projects():
    """The 3DEP 1 m project folders of North Carolina (fetch.lidar_projects lists those of Texas)."""
    import fetch
    return fetch.cached_json('tnm_1m_nc_projects.json', lambda: [p for p in fetch.s3_list(fetch.TNM, 'StagedProducts/Elevation/1m/Projects/NC', '/') if '/NC_' in p])


def photo_label(kind, lon, lat):
    """"USGS NAIP aerial photo, October 2022 (60 cm)": the flight month from the catalogue of the service."""
    if kind == 'naip':
        try:                    # a quarter quad is 3.75' wide; its name carries the flight date
            quad = f'm_{int(lat):02d}{int(-lon):03d}'
            u = PHOTOS['naip']['url']
            n = int((math.ceil(lat) - lat) // 0.125) * 8 + int((lon - math.floor(lon)) // 0.125) + 1
            q = ('n' if (math.ceil(lat) - lat) % 0.125 < 0.0625 else 's') + ('w' if (lon - math.floor(lon)) % 0.125 < 0.0625 else 'e')
            fs = query(u, fields='Name,Year', where=f"Name LIKE '{quad}{n:02d}_{q}_%'", geometry=False)
            d = max(re.search(r'_(20\d{6})', f['attributes']['Name']).group(1) for f in fs)
            return f"USGS NAIP aerial photo, {time.strftime('%B %Y', time.strptime(d, '%Y%m%d'))} (60 cm)", d
        except Exception as e:
            print('   NAIP flight date not found:', e)
            return 'USGS NAIP aerial photo (60 cm)', None
    for layer in (17, 16, 15, 14, 13):                      # flight areas 2026 .. 2022, newest first
        try:
            fs = query(SEAMS + str(layer), f'{lon},{lat}', 'esriGeometryPoint', '*', geometry=False)
        except RuntimeError:
            continue
        if fs:
            a = fs[0]['attributes']
            d = a.get('imagedate') or a.get('exposuredate')
            d = time.gmtime(d / 1000) if isinstance(d, (int, float)) else time.strptime(d, '%m/%d/%Y')
            return f"NC state orthophoto, {time.strftime('%B %Y', d)} (6 in)", time.strftime('%Y%m%d', d)
    return 'NC state orthophoto (6 in)', None


def fill_seams(a, most=16, long=100):
    """Where two flight strips do not quite meet, NAIP has a black line of a few pixels (Crescent Lake, Florida: 1.5 km
    long). Fill long thin black lines from both sides; a shadow is neither that black nor that straight and long."""
    import numpy as np
    from scipy import ndimage
    lab, n = ndimage.label(a.sum(0) <= 12)
    out = a
    for i, sl in enumerate(ndimage.find_objects(lab)):
        h, w = (s.stop - s.start for s in sl)
        part = lab[sl] == i + 1
        if max(h, w) < long or part.sum() / max(h, w) > most:
            continue
        tall = h >= w
        m = ndimage.binary_dilation(lab == i + 1, iterations=2)
        out = out.copy() if out is a else out
        for j in np.flatnonzero(m.any(1 if tall else 0)):
            row, line = (m[j], out[:, j]) if tall else (m[:, j], out[:, :, j])
            good = np.flatnonzero(~row)
            if len(good) > 1:
                bad = np.flatnonzero(row)
                for b in range(line.shape[0]):
                    line[b, bad] = np.interp(bad, good, line[b, good])
    return out


def tone(a, photo):
    """prep.py stretches every photo and adds 15% saturation, made for hazy Texas imagery. On October woods that gives a
    painted yellow, and white text no longer reads on it: take that back beforehand (same curve on every tile)."""
    import numpy as np
    if not photo.get('sat'):
        return a
    x = (a / 255.0) ** photo['gamma']
    g = x.mean(0, keepdims=True)
    if photo.get('dark_sat'):                       # deep water is dark purple on this photo, in strips: take the colour out of dark blue only
        k = np.clip((0.30 - g) / 0.12, 0, 1) * np.clip((x[2:3] - x[0:1]) / 0.03, 0, 1)
        x = x + (g * np.array([0.90, 1.02, 1.08])[:, None, None] - x) * k * (1 - photo['dark_sat'])
    return np.where(a.sum(0, keepdims=True) > 6, np.clip((g + (x - g) * photo['sat']) * 255 + 0.5, 3, 255), 0).astype(np.uint8)


def photo_tile(photo, bbox, w, h, epsg):
    import io
    import numpy as np
    from PIL import Image
    q = urllib.parse.urlencode({'bbox': ','.join(f'{v:.3f}' for v in bbox), 'bboxSR': epsg, 'imageSR': epsg, 'size': f'{w},{h}', 'format': 'jpg', 'compressionQuality': 95,
                                'interpolation': 'RSP_BilinearInterpolation', 'f': 'image', 'bandIds': '0,1,2'})
    for i in range(5):
        r = subprocess.run(['curl', '-s', '-f', '-m', '240', f"{photo['url']}/exportImage?{q}"], capture_output=True)
        try:
            a = np.array(Image.open(io.BytesIO(r.stdout)).convert('RGB')).transpose(2, 0, 1)
            if a.shape[1:] == (h, w):
                # under load the server now and then answers with an empty (black) tile, which left a soft square in the still
                if i == 4 or (a.max(0) < 6).mean() < 0.02:
                    return a
        except Exception:
            pass
        time.sleep(3 + 3 * i)
    raise RuntimeError(f"photo tile {bbox} failed: {r.stdout[:200]}")


def fetch_photo(photo, plan, raw, epsg):
    """The photo for prep.py: raw/img (native + mid) and raw/img_outer, as GeoTIFFs under the name ending prep.py globs
    for (*.jp2). The mid tiles leave out the ground of the native photo (photo_tiles.py)."""
    import rasterio
    from rasterio.transform import from_bounds
    for d in ('img', 'img_outer'):
        os.makedirs(os.path.join(raw, d), exist_ok=True)
    nb = plan['native']['bbox']

    def one(job):
        k, i, (bbox, w, h) = job
        path = os.path.join(raw, 'img_outer' if k == 'outer' else 'img', f"{'a' if k == 'native' else 'b' if k == 'mid' else 'c'}_{k}_{i:03d}.jp2")
        a = tone(fill_seams(photo_tile(photo, bbox, w, h, epsg)), photo)
        kw = dict(compress='jpeg', jpeg_quality=94, photometric='ycbcr') if k == 'native' else dict(compress='deflate')
        for n, (part, box_) in enumerate(cut_out(a, bbox, nb) if k == 'mid' else [(a, bbox)]):
            q = path if n == 0 else path.replace('.jp2', f'_{n}.jp2')
            ph, pw = part.shape[1:]
            with rasterio.open(q + '.tmp', 'w', driver='GTiff', width=pw, height=ph, count=3, dtype='uint8', crs=f'EPSG:{epsg}', transform=from_bounds(*box_, pw, ph),
                               tiled=True, blockxsize=512, blockysize=512, **kw) as d:
                d.write(part)
            os.replace(q + '.tmp', q)
    with ThreadPoolExecutor(3) as ex:
        list(ex.map(one, [(k, i, t) for k in ('native', 'mid', 'outer') for i, t in enumerate(plan[k]['tiles'])]))
    print('   photo ' + photo['key'] + ': ' + ', '.join(f"{len(plan[k]['tiles'])} tiles at {plan[k]['res']} m" for k in ('native', 'mid', 'outer')))


def gather(P, sc):
    """The dossier of a parcel. Returns (facts, shapes for the film in WGS84 GeoJSON: frontage lines and streams)."""
    import geopandas as gpd, shapely, numpy as np
    from pyproj import Transformer
    from shapely.geometry import LineString, Point, mapping
    import fetch
    a, pll, epsg = P['attrs'], P['poly_ll'], sc['epsg']
    to, back = Transformer.from_crs(4326, epsg, always_xy=True), Transformer.from_crs(epsg, 4326, always_xy=True)
    utm = lambda g: shapely.transform(g, lambda c: np.column_stack(to.transform(c[:, 0], c[:, 1])))
    ll = lambda g: shapely.transform(g, lambda c: np.column_stack(back.transform(c[:, 0], c[:, 1])))
    lot = utm(pll)
    c = pll.centroid
    lon, lat = c.x, c.y
    pad = 0.0015
    env = ','.join(f'{v:.6f}' for v in (pll.bounds[0] - pad, pll.bounds[1] - pad, pll.bounds[2] + pad, pll.bounds[3] + pad))
    county = str(a.get('cntyname') or '').strip().title().replace('Mcdowell', 'McDowell')
    val = lambda k: float(a[k]) if a.get(k) is not None else None
    t = time.gmtime(a['transfdate'] / 1000) if a.get('transfdate') else None
    ft = lambda m: f'{round(m * FT / 10) * 10:,.0f}'
    f = {'country': 'US', 'state': 'NC', 'county': county, 'fips': '37' + str(a.get('cntyfips') or '').zfill(3)[-3:], 'prop_id': a['parno'], 'geo_id': '',
         'legal_desc': legal_ref(a.get('legdecfull')), 'gis_acres': val('gisacres') or lot.area / ACRE, 'outline_acres': lot.area / ACRE,
         'legal_acres': legal_acres(a.get('legdecfull'), val('recareano')), 'market_value': val('parval') or None, 'land_value': val('landval'), 'imp_value': val('improvval'),
         'value_kind': a.get('parvaltype'), 'parcel_year': time.strftime('%Y', t) if t else None, 'parcel_month': time.strftime('%B %Y', t) if t else None,
         'land_use': None, 'use_desc': (str(a.get('parusedesc') or '').strip().capitalize() or None), 'year_built': str(a['structyear']) if a.get('structyear') and a['structyear'] > 1800 else None,
         'situs': re.sub(r'\s+', ' ', str(a.get('siteadd') or '')).strip() or None, 'city': str(a.get('scity') or '').strip() or None, 'lat': lat, 'lon': lon,
         'elev_ft': [ft(sc['zmin_m']), ft(sc['zmax_m'])], 'elev_m': [sc['zmin_m'], sc['zmax_m']], 'slope': sc['slope'], 'dem': sc['dem'], 'imagery': sc.get('imagery')}
    f.update(tax_for(county, f['market_value']))
    lines = lambda fs, name: [(utm(LineString(p)), name(q['attributes'])) for q in fs for p in (q.get('geometry') or {}).get('paths', []) if len(p) > 1]
    road_name = lambda q: re.sub(r'\s+', ' ', ' '.join(str(q.get(k) or '').strip() for k in ('st_pretyp', 'st_name', 'st_postyp'))).strip().title() or None
    with ThreadPoolExecutor(6) as ex:
        jobs = {'flood': ex.submit(fetch.fema, pll), 'soil': ex.submit(fetch.soils, pll), 'near': ex.submit(fetch.nearest_things, lon, lat, lot, epsg),
                'b200': ex.submit(fetch.buildings_near, lon, lat, lot, epsg), 'b0': ex.submit(fetch.buildings_near, lon, lat, lot, epsg, 0),
                'roads': ex.submit(query, ROADS, env, 'esriGeometryEnvelope', 'st_name,st_postyp,st_pretyp'), 'others': ex.submit(query, PARCELS, env, 'esriGeometryEnvelope', 'objectid,parno'),
                'addr': ex.submit(query, ADDRESSES, env, 'esriGeometryEnvelope', 'objectid'), 'streams': ex.submit(query, STREAMS, env, 'esriGeometryEnvelope', 'gnis_name'),
                'schools': ex.submit(query, SCHOOLS, f'{lon - .3},{lat - .25},{lon + .3},{lat + .25}', 'esriGeometryEnvelope', 'school_nam')}
        got = {}
        for k, fu in jobs.items():
            try:
                got[k] = fu.result()
            except Exception as e:
                print('   fact failed', k, e); got[k] = None
    shapes = {}
    f['flood'], f['soil'], f['near'] = got['flood'], got['soil'], got['near'] or {}
    sfha = (f['flood'] or {}).pop('_sfha_geom', None)
    if (f['flood'] or {}).get('panels'):    # near the state line FEMA also returns the neighbour state's panel; ours start with 37
        ps = sorted(set(f['flood']['panels']))
        f['flood']['panels'] = [p for p in ps if str(p).startswith('37')] or ps
    if sfha:
        shapes['flood'] = sfha
    f['near']['buildings_200m'], f['buildings_on_lot'] = got['b200'], got['b0']
    f['addresses_on_lot'] = None if got['addr'] is None else sum(pll.contains(Point(q['geometry']['x'], q['geometry']['y'])) for q in got['addr'] if q.get('geometry'))
    if got['schools']:
        ds = sorted((round(utm(Point(q['geometry']['x'], q['geometry']['y'])).distance(lot) / 1609.34, 1), q['attributes']['school_nam']) for q in got['schools'])
        f['near']['schools'] = [[n, d] for d, n in ds[:3]]
    if got['roads'] is None:
        raise SystemExit('the road centerlines did not answer: frontage unknown, try again')
    others = [utm(_poly(q['geometry']['rings'])).buffer(0) for q in got['others'] or [] if q['attributes'].get('parno') != a['parno'] and q.get('geometry')]
    # every NC 911 centreline is a road with addresses; the data gives no class
    fr = us_frontage.frontage(lot, [(g, n, 'residential') for g, n in lines(got['roads'], road_name)], others)
    runs = fr.pop('lines')
    f.update(fr)
    if runs:
        shapes['frontage'] = [[list(p) for p in ll(LineString(r)).coords] for r in runs]
    if county not in STREAM_COUNTIES or got['streams'] is None:
        f['streams'] = {'status': 'unmapped'}
    else:
        f['streams'], g = streams_on(lot, lines(got['streams'], lambda q: q.get('gnis_name')))
        if g is not None:
            shapes['water'] = mapping(ll(g))
    town = f['near'].get('town')
    if town:
        try:
            town['drive_mi'] = fetch.drive_distance(lon, lat, town['xy'], epsg, lot)
        except Exception as e:
            print('   drive distance failed', e); town['drive_mi'] = None
    f['fire'] = {'status': 'not fetched', 'note': ''}
    return f, shapes
