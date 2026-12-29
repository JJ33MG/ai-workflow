"""Any US state for PlotFlight: the national open data plus one small parcel module per state (Florida, Montana).

National, the same for every state: NAIP photo (USGS/USDA, 60 cm), 3DEP terrain, FEMA flood map, USDA soils, Overture
roads, towns, water and buildings. They are asked through nc_onemap.py's and fetch.py's own functions. What a state adds is
one entry in STATES: its parcel service, the fields we may ask for, and how its values are to be read.

  Florida: services9.arcgis.com, Florida_Statewide_Cadastral (Department of Revenue; all 67 counties, tax roll once a year).
  Montana: gisservice.mt.gov, Montana Cadastral Framework, state road centerlines, state copy of the National Hydrography
           Dataset, public lands (Montana State Library, Department of Revenue).

PRIVACY: both parcel layers also carry names and mailing addresses of people. Only the fields listed per state are ever
requested (never "*"), keep_fields() drops anything else a server might send, and a legal description (counties write names
in it) is cut down to section, township, range and survey number. Tests: test_us_open.py.
"""
import json, math, re, time
from concurrent.futures import ThreadPoolExecutor
import film_v2
import nc_onemap as nc
import us_frontage
from nc_onemap import ACRE, FT, BE_NAMES, base_rows, be, download_plan, photo_label, pick_total, public_facts, query, show_for, streams_on  # noqa: F401 (the driver asks this module for them)

_BASE_MOMENTS, _BASE_CHECK = nc._BASE_MOMENTS, nc._BASE_CHECK
MT_HOST = 'https://gisservice.mt.gov/arcgis/rest/services/'
MT_ROADS = MT_HOST + 'msdi_transportation_map_v1/MapServer/0'
MT_STREAMS = MT_HOST + 'msdi_hydrography_map_v1/MapServer/3'
MT_PUBLIC = MT_HOST + 'msdi_cadastral_map_v1/MapServer/2'
PHOTOS = {'naip': dict(nc.PHOTOS['naip'], sat=0.86, gamma=1.0)}
WATER_TONE = {'FL': 0.25}                       # states whose lots lie on dark lakes: how much colour deep water keeps
CURRENT = None                                  # the state of this run (us_order.py sets it)

FL_COUNTIES = ('Alachua Baker Bay Bradford Brevard Broward Calhoun Charlotte Citrus Clay Collier Columbia Miami-Dade DeSoto Dixie Duval Escambia Flagler Franklin Gadsden Gilchrist '
               'Glades Gulf Hamilton Hardee Hendry Hernando Highlands Hillsborough Holmes Indian_River Jackson Jefferson Lafayette Lake Lee Leon Levy Liberty Madison Manatee Marion '
               'Martin Monroe Nassau Okaloosa Okeechobee Orange Osceola Palm_Beach Pasco Pinellas Polk Putnam St._Johns St._Lucie Santa_Rosa Sarasota Seminole Sumter Suwannee Taylor '
               'Union Volusia Wakulla Walton Washington').replace('_', '\u00a0').split(' ')
MT_COUNTIES = ('Beaverhead Big_Horn Blaine Broadwater Carbon Carter Cascade Chouteau Custer Daniels Dawson Deer_Lodge Fallon Fergus Flathead Gallatin Garfield Glacier Golden_Valley '
               'Granite Hill Jefferson Judith_Basin Lake Lewis_and_Clark Liberty Lincoln McCone Madison Meagher Mineral Missoula Musselshell Park Petroleum Phillips Pondera '
               'Powder_River Powell Prairie Ravalli Richland Roosevelt Rosebud Sanders Sheridan Silver_Bow Stillwater Sweet_Grass Teton Toole Treasure Valley Wheatland Wibaux '
               'Yellowstone').replace('_', '\u00a0').split(' ')
FL_COUNTIES, MT_COUNTIES = [c.replace('\u00a0', ' ') for c in FL_COUNTIES], [c.replace('\u00a0', ' ') for c in MT_COUNTIES]
# only the use codes that mean land without a building; any other code is given as its number
FL_USE = {'000': 'vacant residential', '010': 'vacant commercial', '040': 'vacant industrial', '070': 'vacant institutional', '099': 'acreage not zoned agricultural'}

STATES = {
    'FL': {'name': 'Florida', 'fips': '12', 'id': 'PARCEL_ID',
           'parcels': 'https://services9.arcgis.com/Gh9awoU677aKree0/arcgis/rest/services/Florida_Statewide_Cadastral/FeatureServer/0',
           'fields': ('CO_NO', 'PARCEL_ID', 'ASMNT_YR', 'DOR_UC', 'JV', 'LND_VAL', 'LND_SQFOOT', 'NO_BULDNG', 'ACT_YR_BLT', 'SALE_PRC1', 'SALE_YR1', 'SALE_MO1', 'TWN', 'RNG', 'SEC', 'PHY_ADDR1', 'PHY_CITY'),
           'office': 'County Property Appraiser', 'via': 'Florida Department of Revenue', 'credit': 'Florida Department of Revenue and county property appraisers (parcels, tax roll)',
           'value_k': 'Just value', 'road_src': 'Open road data (Overture Maps, OpenStreetMap)', 'road_sheet': 'Overture Maps transportation (© OpenStreetMap contributors) + mapped outline',
           'todo': ['title', 'zoning', 'wetlands', 'easements', 'septic site evaluation'], 'todo_src': 'County clerk, planning office, water management district, health department',
           'zoning': 'Not in statewide data: zoning and the future land use map are set by the county or city. Ask its planning office.',
           'missing': 'Title, easements, covenants and mineral rights (clerk of court, title company); wetlands and their buffers (water management district, Florida DEP); rights to build a dock; '
                      'a septic site evaluation (county health department); wildfire and hurricane risk.',
           'value_note': "Just value is the appraiser's estimate of market value on January 1; it is not an asking price.",
           'tax': 'Not calculated: the state parcel data has no tax rate. Ask the county tax collector; the tax can change after a sale.',
           'tax_film': "The county's estimate of market value, not an asking price.", 'disc': 'The county and the water management district decide on zoning, wetland, dock and septic questions.'},
    'MT': {'name': 'Montana', 'fips': '30', 'id': 'PARCELID', 'parcels': MT_HOST + 'msdi_cadastral_map_v1/MapServer/1',
           'fields': ('PARCELID', 'CountyName', 'GISAcres', 'TaxYear', 'PropType', 'LegalDescriptionShort', 'CertificateOfSurvey', 'AddressLine1', 'TotalAcres', 'TotalBuildingValue', 'TotalLandValue',
                      'TotalValue', 'ContinuousCropAcres', 'FallowAcres', 'ForestAcres', 'GrazingAcres', 'WildHayAcres', 'IrrigatedAcres', 'NonQualAcres'),
           'office': 'Montana Department of Revenue', 'via': 'Montana State Library', 'credit': 'Montana State Library and Department of Revenue (parcels, roads, streams, public land)',
           'value_k': 'State appraisal', 'road_src': 'State road centerlines (Montana State Library)', 'road_sheet': 'Montana State Library road centerlines + mapped outline',
           'todo': ['title', 'water and mineral rights', 'easements', 'zoning', 'septic permit'], 'todo_src': 'County clerk and recorder, planning office, DNRC, health department',
           'zoning': 'Not in statewide data: Montana land can be under county, city or citizen-initiated zoning, or none. Ask the county planning office.',
           'missing': 'Title, easements and covenants (county clerk and recorder); water rights (Montana DNRC); mineral rights; grazing leases; a septic permit (county health department); winter access; wildfire risk.',
           'value_note': '', 'tax': 'Not calculated: the state parcel data has no tax bill or mill levy. Ask the county treasurer.',
           'tax_film': 'The state data has no tax bill. Ask the county.', 'disc': 'The county and the state decide on zoning, water, access and septic questions.'}}


# =================================================================== pure: privacy and the parcel record
def is_personal(name):
    """True for a field about a person: who holds the land, on whose behalf, under what trade name, and where their mail goes."""
    n = name.lower()
    return n.startswith(('own', 'fidu', 'dba', 'careof', 'care_of', 'mail')) or n in ('citystatezip', 's_legal')


def keep_fields(state, attrs):
    return {k: v for k, v in attrs.items() if k in STATES[state]['fields']}


def section_ref(sec, twn, rng):
    def side(v, a, b):
        m = re.fullmatch(r'0*(\d+)\s*([A-Z]?)', str(v or '').strip().upper())
        return f"{m.group(1)} {({a: a, b: b}).get(m.group(2)[:1], '')}".strip() if m and int(m.group(1)) else None
    s = re.fullmatch(r'0*(\d+)', str(sec or '').strip())
    t, r = side(twn, 'N', 'S'), side(rng, 'E', 'W')
    return f'Section {s.group(1)}, Township {t}, Range {r}' if s and s.group(1) != '0' and t and r else None


def mt_legal(text, cos=None):
    """Section, township, range and certificate of survey of a Montana legal description, nothing else."""
    t = str(text or '').upper()
    m = re.search(r'\bS\s*(\d{1,2})\s*,\s*T\s*(\d{1,2}\s*[NS])\s*,\s*R\s*(\d{1,2}\s*[EW])\b', t)
    out = section_ref(*m.groups()) if m else None
    c = re.fullmatch(r'[0-9]+[A-Z]{0,3}', str(cos or '').strip().upper())
    return ', '.join(x for x in (out, f'certificate of survey {c.group(0)}' if c else None) if x) or None


def record(state, a, outline_acres):
    """One parcel in the words the film and the sheet use, whatever the state calls its fields."""
    num = lambda k: float(a[k]) if a.get(k) not in (None, '') else None
    txt = lambda k: re.sub(r'\s+', ' ', str(a.get(k) or '')).strip() or None
    r = {'prop_id': str(a[STATES[state]['id']]).strip(), 'gis_acres': outline_acres, 'land_classes': {}, 'sale': None, 'city': None}
    if state == 'FL':
        n = int(a['CO_NO'])
        name = FL_COUNTIES[n - 11]
        jv, land, y = num('JV') or None, num('LND_VAL'), int(num('SALE_YR1') or 0)
        r.update(county=name, fips='12086' if name == 'Miami-Dade' else f'12{2 * (n - 11) + 1:03d}', legal_desc=section_ref(a.get('SEC'), a.get('TWN'), a.get('RNG')),
                 legal_acres=round(num('LND_SQFOOT') / 43560, 2) if num('LND_SQFOOT') else None, market_value=jv, land_value=land,
                 imp_value=max(0.0, jv - land) if jv and land else None, buildings_roll=int(num('NO_BULDNG') or 0), parcel_year=str(int(num('ASMNT_YR'))) if num('ASMNT_YR') else None,
                 use_desc=FL_USE.get(str(a.get('DOR_UC') or '').zfill(3), f"code {a.get('DOR_UC')}"), situs=txt('PHY_ADDR1'), city=txt('PHY_CITY'),
                 year_built=str(int(num('ACT_YR_BLT'))) if (num('ACT_YR_BLT') or 0) > 1800 else None)
        if (num('SALE_PRC1') or 0) > 100 and y > 1900:                # $100 is what a deed without a real price says
            m = int(num('SALE_MO1') or 0) if str(a.get('SALE_MO1') or '').strip().isdigit() else 0
            r['sale'] = {'price': num('SALE_PRC1'), 'when': (time.strftime('%B ', (2000, m, 1, 0, 0, 0, 0, 1, 0)) if 1 <= m <= 12 else '') + str(y)}
    else:
        name = txt('CountyName') or ''
        r.update(county=name, fips=f'30{2 * MT_COUNTIES.index(name) + 1:03d}', legal_desc=mt_legal(a.get('LegalDescriptionShort'), a.get('CertificateOfSurvey')), legal_acres=num('TotalAcres') or None,
                 market_value=num('TotalValue') or None, land_value=num('TotalLandValue'), imp_value=num('TotalBuildingValue'), buildings_roll=0 if num('TotalBuildingValue') == 0 else None,
                 parcel_year=str(int(num('TaxYear'))) if num('TaxYear') else None, use_desc=(txt('PropType') or '').lower() or None, situs=txt('AddressLine1'), year_built=None,
                 land_classes={k: round(num(f), 1) for k, f in (('grazing', 'GrazingAcres'), ('forest', 'ForestAcres'), ('wild hay', 'WildHayAcres'), ('irrigated', 'IrrigatedAcres'),
                                                                ('crop', 'ContinuousCropAcres'), ('fallow', 'FallowAcres'), ('non-qualified farm', 'NonQualAcres')) if num(f)})
    return r


def by_productivity(f):
    """Montana appraises farm, grazing and forest land by what it can produce, far below a sale price."""
    return f.get('state') == 'MT' and any(k in (f.get('land_classes') or {}) for k in ('grazing', 'forest', 'wild hay', 'irrigated', 'crop', 'fallow'))


# =================================================================== pure: roads, water, public land
def mt_road_class(c):
    """The state's road classes in the words us_frontage.py knows. In doubt it is no public road."""
    return {'primary': 'primary', 'secondary': 'secondary', 'local': 'residential', 'service drive': 'service', 'alley': 'service'}.get(str(c or '').strip().lower(), 'track')


def route_name(routes):
    """The number of a main road that has no name on the open map: US Highway 17, State Road 40."""
    for net, word in (('US:I', 'Interstate'), ('US:US', 'US Highway'), ('US:', 'State Road')):
        for r in routes if routes is not None else []:
            n, ref = str(r.get('network') or ''), str(r.get('ref') or '').strip()
            if re.fullmatch(r'[0-9]+[A-Z]?', ref) and (n == net or net == 'US:' and re.fullmatch(r'US:[A-Z]{2}', n) and n != 'US:US'):
                return f'{word} {ref}'
    return None


def shoreline(lot, waters, reach=20.0, least=15.0):
    """The shore of the mapped lakes and rivers that touch a lot. waters: (Polygon, name, kind) in metres.
    Returns ({count, length_m, names, kinds, under_share}, lines). The shore is measured, not the outline: a lot line often runs out
    into the lake, or stops a few metres short of it."""
    from shapely.ops import unary_union
    near, got = lot.buffer(reach), []
    for g, n, k in waters:
        rings = [q.exterior for q in getattr(g, 'geoms', [g]) if q.geom_type == 'Polygon']
        s = unary_union([r.intersection(near) for r in rings]) if rings else None
        if s is not None and s.length >= least:
            got.append((s, str(n or '').strip(), k, g))
    got.sort(key=lambda t: -t[0].length)
    if not got:
        return {'status': 'ok', 'count': 0, 'length_m': 0.0, 'names': [], 'kinds': [], 'under_share': 0.0}, None
    return {'status': 'ok', 'count': len(got), 'length_m': round(sum(t[0].length for t in got), 1), 'names': list(dict.fromkeys(t[1] for t in got if t[1])),
            'kinds': list(dict.fromkeys(t[2] for t in got)), 'under_share': round(unary_union([t[3].buffer(0) for t in got]).intersection(lot).area / lot.area, 3)}, unary_union([t[0] for t in got])


def flow_of(fcodes):
    """National Hydrography Dataset codes: does the stream run all year?"""
    k = {{46006: 'all year', 46003: 'part of the year', 46007: 'only after rain or snowmelt'}.get(int(c or 0), 'unknown') for c in fcodes}
    return k.pop() if len(k) == 1 else 'mixed' if k else 'unknown'


def shared_boundary(lot, public, slack=15.0):
    """How many metres of the outline lie against public land (both maps are a few metres off)."""
    return round(sum(lot.exterior.intersection(p.buffer(slack)).length for p in public), 1)


# =================================================================== pure: the film
V2_SHOTS = dict(nc.V2_SHOTS, public='C')
V2_DROP = ['school', 'septic', 'elevation']


def _roll(f):
    s = STATES[f['state']]
    who = f"{f['county']} {s['office']}" if f['state'] == 'FL' else s['office']
    return f"{who} via {s['via']}" + (f", {f['parcel_year']}" if f.get('parcel_year') else '')


def _on(names, kinds):
    if names:
        return 'on ' + ' and '.join(names[:2])
    return {'lake': 'on a lake', 'river': 'on a river', 'pond': 'on a pond', 'reservoir': 'on a reservoir'}.get((kinds or [''])[0], 'on open water') + ' without a name on the map'


def _water(f):
    w = f.get('shore') or {}
    if w.get('count'):
        return {'id': 'water', 'k': 'Waterfront', 'v': f"≈ {film_v2.ft(w['length_m'])} ft of shoreline", 's': _on(w['names'], w['kinds']) + ', measured on the open map',
                'src': 'Overture Maps (OpenStreetMap)', 'labels': ['Shoreline']}
    s = f.get('streams') or {}
    if s.get('status') != 'ok':
        return None
    src = 'National Hydrography Dataset (Montana State Library)'
    if not s['count']:
        return {'id': 'water', 'k': 'Water', 'v': 'No mapped stream', 's': 'on the state map. A site visit decides.', 'src': src}
    n = {1: 'One mapped stream crosses', 2: 'Two mapped streams cross', 3: 'Three mapped streams cross'}.get(s['count'], f"{s['count']} mapped streams cross")
    if s.get('names'):
        n = ' and '.join(s['names']) + (' crosses' if s['count'] == 1 else ' cross')
    one = s['count'] == 1
    fl = {'all year': '; the map shows water all year', 'part of the year': f"; {'it runs' if one else 'they run'} part of the year", 'only after rain or snowmelt': f"; {'it runs' if one else 'they run'} only after rain or snowmelt"}.get(s.get('flow'), '')
    return {'id': 'water', 'k': 'Water', 'v': f"≈ {film_v2.ft(s['length_m'])} ft of stream", 's': f'{n} the land{fl}', 'src': src, 'labels': ['Stream']}


def septic_split(f):
    """No single rating covers 60% of the lot: then the largest one alone would say too much. [(rating, share)] or None."""
    w = sorted(((f.get('soil') or {}).get('septic_share') or {}).items(), key=lambda t: -t[1])
    return w[:2] if len(w) > 1 and w[0][1] < 0.6 and w[1][1] >= 0.05 else None


def _undetermined(f):
    """Zone D: FEMA has a map here but has not studied the risk. film_v2 would call that Zone X."""
    fl = f.get('flood') or {}
    return fl.get('status') == 'mapped' and fl.get('sfha_share', 0) < 0.005 and (fl.get('zones') or {}).get('D', 0) > 0.05


def moments(f, public_sample=False):
    """film_v2.moments() with what is different per state: sources, water, public land, the value, what is still to ask."""
    s = STATES[f['state']]
    by = {m['id']: m for m in _BASE_MOMENTS(dict(f, tax_est=None), public_sample)}
    by['title']['k'] = f"{f['county']} County, {s['name']}"
    by['size']['src'] = _roll(f)
    ac, la = film_v2.acres_txt(f['gis_acres']), f.get('legal_acres')
    empty = f.get('imp_value') == 0 and not f.get('buildings_on_lot') and not f.get('buildings_roll')
    if not film_v2.is_home(f):
        by['size']['s'] = (f'{la:.1f} acres on the tax roll' + (f', {ac} by the mapped outline' if abs(la - f['gis_acres']) / la > 0.03 else ', no building on it' if empty else '')
                           if la else "measured on the county's parcel map" + ('; no building on it' if empty else ''))
    by['frontage']['src'] = s['road_src']
    sl = f['slope']
    if by['gentle']['v'].startswith('≈') and nc.steep(f):
        by['gentle'].update(k='Steep ground', v=f"{sl['median_pct']:.0f}% typical slope", s=f"Only {sl['acres_lt15']:.1f} acres slope less than 15%")
    w = _water(f)
    if w:
        by['water'] = w
    if (f.get('public_m') or 0) >= 30:
        by['public'] = {'id': 'public', 'k': 'Public land', 'v': f"≈ {film_v2.ft(f['public_m'])} ft shared", 's': 'of the boundary lies against public land. Ask about access.', 'src': 'Montana public lands map (Montana State Library)'}
    two = septic_split(f)
    if two and 'septic' in by:
        by['septic']['s'] = f"on about {two[0][1] * 100:.0f}% of the lot and {two[1][0].lower()} on about {two[1][1] * 100:.0f}%. A site test decides."
    if _undetermined(f):
        by['flood'].update(v='Not studied', s="Zone D on FEMA's map: a flood risk is possible but not determined.")
    if 'value' in by:
        by['value'].update(k=f"{s['value_k']} {f.get('parcel_year') or ''}".strip(), src=_roll(f).rsplit(',', 1)[0])
        by['value']['s'] = 'The state data lists no value.' if not f.get('market_value') else 'For its use as farm or forest land. Not a market price.' if by_productivity(f) else s['tax_film']
    by['todo'] = {'id': 'todo', 'k': 'Still to check', 'v': 'Not in open data', 's': ', '.join(s['todo']).capitalize(), 'src': s['todo_src']}
    order = ('title', 'size', 'frontage', 'elevation', 'gentle', 'water', 'public', 'flood', 'septic', 'school', 'value', 'todo', 'summary')
    if w and (f.get('shore') or {}).get('count'):                       # on a lake the water comes first
        order = ('title', 'size', 'frontage', 'water', 'elevation', 'gentle', 'flood', 'septic', 'school', 'value', 'todo', 'summary')
    return [by[i] for i in order if i in by]


def fact_check(ov, f):
    bad = _BASE_CHECK(ov, f)
    by = {m['id']: m for m in ov['cards']}
    if 'water' in by:
        w = (f.get('shore') or {}) if (f.get('shore') or {}).get('count') else f.get('streams') or {}
        want = f"{film_v2.ft(w['length_m'])} ft" if w.get('count') else 'No mapped stream'
        if want not in by['water']['v']:
            bad.append(f'water: "{by["water"]["v"]}" does not carry "{want}" from facts.json')
    if 'public' in by and f"{film_v2.ft(f.get('public_m') or 0)} ft" not in by['public']['v']:
        bad.append('public: the shared boundary is not the one in facts.json')
    if 'gentle' in by and by['gentle']['k'] == 'Steep ground' and f"{f['slope']['median_pct']:.0f}%" not in by['gentle']['v']:
        bad.append('gentle: the slope is not the one in facts.json')
    if 'flood' in by and _undetermined(f) and by['flood']['v'] != 'Not studied':
        bad.append('flood: zone D is not said as undetermined')
    if STATES[f['state']]['name'] not in ov['loc']['k']:
        bad.append('title: the state is missing')
    if any(w in json.dumps(ov) for w in ('Texas', 'StratMap')) or 'StratMap' in str(f.get('imagery')):
        bad.append('a Texas text or source is left in the film')
    return bad


def credits(f, ve=1.0, public_sample=False):
    c1 = [(f.get('imagery') or {}).get('label', 'Aerial photo'), 'USGS 3DEP ' + ('lidar' if f['dem'] == '1m' else 'elevation'), STATES[f['state']]['credit'], 'FEMA NFHL', 'USDA NRCS Soil Survey',
          'Overture Maps / © OpenStreetMap contributors']
    c2 = ['The boundary is the mapped outline of the tax parcel, not a survey']
    if ve > 1.001:
        c2.append(f'Terrain height exaggerated {ve:.1f}×')
    return ['Sources: ' + ' · '.join(c1), ' · '.join(c2), 'Film by PlotFlight']


# =================================================================== pure: the sheet
def sheet_rows(f):
    s = STATES[f['state']]
    base = {r[0]: r for r in base_rows()(dict(f, tax_est=None, legal_desc=None))}
    src, money = _roll(f), film_v2.money
    rows = [('Location', f"{f['county']} County, {s['name']} · {f['lat']:.5f}° N, {-f['lon']:.5f}° W" + (f" · {f['situs'].title()}" if f.get('situs') else ' · no street address on the tax roll'), src),
            ('Parcel', f"Parcel number {f['prop_id']}" + (f" · {f['legal_desc']}" if f.get('legal_desc') else '') + (f" · use on the tax roll: {f['use_desc']}" if f.get('use_desc') else ''), src),
            ('Size', f"{f['gis_acres']:.1f} acres by the mapped outline · " + (f"{f['legal_acres']:.1f} acres on the tax roll" if f.get('legal_acres') else 'no acreage on the tax roll')
             + (' · no building on the tax roll' if f.get('imp_value') == 0 else '') + (' or in open building footprints' if f.get('imp_value') == 0 and f.get('buildings_on_lot') == 0 else ''), src + ' · Overture buildings')]
    if f.get('land_classes'):
        rows.append(('Land classes', ' · '.join(f'{v:.1f} acres {k}' for k, v in f['land_classes'].items()) + ' (as the state appraises it).', src))
    if f.get('market_value'):
        note = ('Farm, grazing and forest land is appraised by what it can produce, not by what it would sell for.' if by_productivity(f) else s['value_note'])
        rows.append((s['value_k'], f"{money(f['market_value'])} (land {money(f.get('land_value') or 0)}, buildings and other {money(f.get('imp_value') or 0)}). {note}".strip(), src))
    else:
        rows.append((s['value_k'], 'Not in the state data.', src))
    if f.get('sale'):
        rows.append(('Last sale on the roll', f"{money(f['sale']['price'])}, {f['sale']['when']}. It can include other land or special terms.", src))
    rows.append(('Yearly tax', s['tax'], 'Not in this data'))
    two = septic_split(f)
    if two and 'Septic' in base:
        base['Septic'] = ('Septic', 'Conventional absorption field: ' + ', '.join(f'{k.lower()} on ≈ {v * 100:.0f}%' for k, v in two) + ' of the lot. A licensed site evaluation is required.', base['Septic'][2])
    base['Elevation'] = ('Elevation', base['Elevation'][1].replace('(-0', '(0'), base['Elevation'][2])
    rows += [base['Elevation'], base['Slope']]
    fr = f.get('frontage_m') or 0
    rows.append(('Road frontage', f"≈ {us_frontage.feet(fr)} ft ({fr:.0f} m) {us_frontage.where(f)}. Ask who maintains the road and whether a driveway needs a permit." if us_frontage.shown(f)
                 else us_frontage.none_found(f) + ' Ask for easements.', s['road_sheet']))
    w, st = f.get('shore') or {}, f.get('streams') or {}
    if w.get('count'):
        under = f" The map shows ≈ {w['under_share'] * 100:.0f}% of the lot under water." if w.get('under_share', 0) >= 0.02 else ''
        rows.append(('Waterfront', f"≈ {film_v2.ft(w['length_m'])} ft of shoreline {_on(w['names'], w['kinds'])}.{under} The water line moves; a survey sets the legal boundary.", 'Overture Maps base (© OpenStreetMap contributors)'))
    elif w.get('status') == 'ok':
        rows.append(('Waterfront', 'No mapped lake or river touches the lot.', 'Overture Maps base (© OpenStreetMap contributors)'))
    if st.get('status') == 'ok':
        fl = {'mixed': 'some all year, some not', 'unknown': 'flow not given'}.get(st.get('flow'), f"runs {st.get('flow')}")
        rows.append(('Streams', f"{st['count']} mapped, ≈ {film_v2.ft(st['length_m'])} ft on the lot" + (f" ({', '.join(st['names'])})" if st.get('names') else ', without a name on the map') + f'; {fl}. Water rights are separate from the land.'
                     if st['count'] else 'None on the lot on the state map.', 'National Hydrography Dataset, Montana State Library'))
    if f.get('public_m') is not None:
        rows.append(('Public land', f"≈ {film_v2.ft(f['public_m'])} ft of the boundary lies against land on the state's public lands map. That is no right of way: ask the agency about access." if f['public_m'] >= 30
                     else "None against the boundary on the state's public lands map.", 'Montana Public Lands, Montana State Library'))
    if _undetermined(f):
        base['Flood zone'] = ('Flood zone', base['Flood zone'][1] + '. Zone D: possible but not studied.', base['Flood zone'][2])
    if 'Soils' in base and len(f['soil'].get('units') or []) > 2:
        so = f['soil']
        base['Soils'] = ('Soils', '; '.join(f'{n} (~{p * 100:.0f}%)' for n, p in so['units'][:2]) + '; smaller units not listed' + (f". Bedrock at {film_v2.inches(so['bedrock_in'])} in." if so.get('bedrock_in') else ''), base['Soils'][2])
    rows += [base[k] for k in ('Flood zone', 'Soils', 'Septic', 'Septic (if no sewer)', 'Soils / septic') if k in base]
    rows += [('Zoning', s['zoning'], 'Not in this data'), base['Town & schools'], ('Still to check', s['missing'], 'Not in this data')]
    return rows


def sheet_meta(f, map_span_m):
    s = STATES[f['state']]
    return {'title': f"{film_v2.acres_txt(f['gis_acres'])} acres · {(f.get('access_roads') or [''])[0] + ', ' if f.get('access_roads') else ''}{f['county']} County, {s['name']}",
            'sub': f"Property sheet built from free public data on {time.strftime('%d %b %Y')}", 'hero_caption': 'The land as the film shows it',
            'map_caption': f"Aerial, {f['imagery']['label']}, north up, ~{round(map_span_m * FT / 100) * 100:,.0f} ft across",
            'disclaimer': 'The boundary is the mapped outline of the tax parcel, not a survey; only a licensed surveyor can stake it out. Values, frontage and distances are estimates from public datasets and may be out of date. '
                          + s['disc'] + f" Not an appraisal and not legal advice. Data: {s['credit']}, provided without warranty · USGS 3DEP and USGS/USDA NAIP (public domain) · FEMA NFHL · USDA NRCS SSURGO · "
                          'Overture Maps Foundation (© OpenStreetMap contributors, ODbL; places CDLA-Permissive-2.0).'}


# =================================================================== network
def _parcel(state, fs, what):
    if not fs:
        raise SystemExit(f"parcel {what} not found in the {STATES[state]['name']} parcel layer")
    f = max(fs, key=lambda x: nc._poly(x['geometry']['rings']).area)
    a = keep_fields(state, f['attributes'])
    return {'state': state, 'attrs': dict(a, parno=str(a[STATES[state]['id']]).strip()), 'poly_ll': nc._poly(f['geometry']['rings'])}


def join_tract(state, parts):
    """Several cadastral parcels sold as one tract: one outline and the official acres added up. Parcels that do not touch are refused."""
    from shapely.ops import unary_union
    slack = 5e-6                                            # about half a metre: a drawing difference between two outlines, not land
    g = unary_union([p['poly_ll'].buffer(slack, join_style='mitre') for p in parts]).buffer(-slack, join_style='mitre')
    if g.geom_type != 'Polygon':
        raise SystemExit('these parcels do not touch each other')
    a = dict(parts[0]['attrs'], parno='+'.join(p['attrs']['parno'] for p in parts))
    # figures of land and value add up; everything else (class, year, county) stays the first parcel's
    for k in [k for k in a if k.endswith('Acres') or k in ('TotalBuildingValue', 'TotalLandValue', 'TotalValue', 'JV', 'LND_VAL', 'LND_SQFOOT', 'NO_BULDNG')]:
        a[k] = round(sum(float(p['attrs'].get(k) or 0) for p in parts), 3)
    a[STATES[state]['id']] = a['parno']
    return {'state': state, 'attrs': a, 'poly_ll': g}


def parcel_by_id(state, pid):
    if '+' in pid:
        return join_tract(state, [parcel_by_id(state, i) for i in pid.split('+')])
    if not re.fullmatch(r'[0-9A-Za-z .\-]+', pid):
        raise SystemExit('a parcel number has digits, letters and dashes only')
    s = STATES[state]
    return _parcel(state, query(s['parcels'], fields=','.join(s['fields']), where=f"{s['id']}='{pid}'"), pid)


def parcel_at(state, lon, lat):
    s = STATES[state]
    return _parcel(state, query(s['parcels'], f'{lon},{lat}', 'esriGeometryPoint', ','.join(s['fields'])), f'at {lat}, {lon}')


def lidar_projects():
    """The 3DEP 1 m project folders of the current state."""
    import fetch
    return fetch.cached_json(f'tnm_1m_{CURRENT.lower()}_projects.json', lambda: [p for p in fetch.s3_list(fetch.TNM, f'StagedProducts/Elevation/1m/Projects/{CURRENT}', '/') if f'/{CURRENT}_' in p])


def fetch_photo(photo, plan, raw, epsg):
    return nc.fetch_photo(dict(photo, dark_sat=WATER_TONE.get(CURRENT)), plan, raw, epsg)


def gather(P, sc):
    """The dossier of a parcel. Returns (facts, shapes for the film in WGS84: frontage lines, shore or streams, flood area)."""
    import numpy as np, shapely
    from pyproj import Transformer
    from shapely.geometry import LineString, mapping
    import fetch
    state, a, pll, epsg = P['state'], P['attrs'], P['poly_ll'], sc['epsg']
    s = STATES[state]
    to, back = Transformer.from_crs(4326, epsg, always_xy=True), Transformer.from_crs(epsg, 4326, always_xy=True)
    utm = lambda g: shapely.transform(g, lambda c: np.column_stack(to.transform(c[:, 0], c[:, 1])))
    ll = lambda g: shapely.transform(g, lambda c: np.column_stack(back.transform(c[:, 0], c[:, 1])))
    lot, lon, lat = utm(pll), pll.centroid.x, pll.centroid.y
    pad = 0.0015
    env = ','.join(f'{v:.6f}' for v in (pll.bounds[0] - pad, pll.bounds[1] - pad, pll.bounds[2] + pad, pll.bounds[3] + pad))
    ft = lambda m: f'{round(m * FT / 10) * 10:,.0f}'
    f = {'country': 'US', 'state': state, 'geo_id': '', 'outline_acres': lot.area / ACRE, 'tax_est': None, 'land_use': None, 'lat': lat, 'lon': lon,
         'elev_ft': [ft(sc['zmin_m']), ft(sc['zmax_m'])], 'elev_m': [sc['zmin_m'], sc['zmax_m']], 'slope': sc['slope'], 'dem': sc['dem'], 'imagery': sc.get('imagery')}
    f.update(record(state, a, lot.area / ACRE))
    half = max(0.012, sc['radius_m'] / 60000)
    jobs = {'flood': (fetch.fema, pll), 'soil': (fetch.soils, pll), 'near': (fetch.nearest_things, lon, lat, lot, epsg), 'b200': (fetch.buildings_near, lon, lat, lot, epsg),
            'b0': (fetch.buildings_near, lon, lat, lot, epsg, 0), 'others': (query, s['parcels'], env, 'esriGeometryEnvelope', s['id']),
            'water': (fetch.overture, 'base', 'water', tuple(map(float, env.split(','))), ['names', 'subtype', 'class', 'geometry', 'bbox'])}
    if state == 'MT':
        jobs.update(roads=(query, MT_ROADS, env, 'esriGeometryEnvelope', 'St_Name,St_PosTyp,RoadClass'), streams=(query, MT_STREAMS, env, 'esriGeometryEnvelope', 'gnis_name,ftype,fcode'),
                    public=(query, MT_PUBLIC, env, 'esriGeometryEnvelope', 'Acreage'))
    else:
        jobs['roads'] = (fetch.roads_near, lon, lat, epsg, half)
        jobs['routes'] = (fetch.overture, 'transportation', 'segment', tuple(map(float, env.split(','))), ['id', 'routes', 'geometry', 'bbox'])
    got = {}
    with ThreadPoolExecutor(5) as ex:
        fut = {k: ex.submit(*v) for k, v in jobs.items()}
        for k, fu in fut.items():
            try:
                got[k] = fu.result()
            except Exception as e:
                print('   fact failed', k, e); got[k] = None
    for k, what in (('roads', 'road data'), ('others', 'neighbouring parcels')):      # never "none found" because a server did not answer
        if got[k] is None:
            raise SystemExit(f'the {what} did not answer: frontage unknown, try again')
    shapes = {}
    f['flood'], f['soil'], f['near'] = got['flood'], got['soil'], got['near'] or {}
    sfha = (f['flood'] or {}).pop('_sfha_geom', None)
    if (f['flood'] or {}).get('panels'):
        ps = sorted(set(f['flood']['panels']))
        f['flood']['panels'] = [p for p in ps if str(p).startswith(s['fips'])] or ps
    if sfha:
        shapes['flood'] = sfha
    f['near']['buildings_200m'], f['buildings_on_lot'] = got['b200'], got['b0']
    others = [utm(nc._poly(q['geometry']['rings'])).buffer(0) for q in got['others'] if str(q['attributes'].get(s['id'])).strip() != f['prop_id'] and q.get('geometry')]
    if state == 'MT':
        name = lambda q: re.sub(r'\s+', ' ', ' '.join(str(q.get(k) or '').strip() for k in ('St_Name', 'St_PosTyp'))).strip() or None
        roads = [(utm(LineString(p)), name(q['attributes']), mt_road_class(q['attributes'].get('RoadClass'))) for q in got['roads'] for p in (q.get('geometry') or {}).get('paths', []) if len(p) > 1]
    else:
        r, nr = got['roads'], {} if got['routes'] is None else dict(zip(got['routes']['id'], got['routes']['routes']))
        roads = [(g, n if isinstance(n, str) and n else route_name(nr.get(i)), c) for g, n, c, i in zip(r.geometry, r['name'], r['class'], r['id'])]
    fr = us_frontage.frontage(lot, roads, others, centre=5.0 if state == 'MT' else 0.0)       # Montana's parcels meet in the middle of the road
    runs = fr.pop('lines')
    f.update(fr)
    if runs:
        shapes['frontage'] = [[list(p) for p in ll(LineString(r)).coords] for r in runs]
    f['shore'], g = {'status': 'error'}, None
    if got['water'] is not None:
        w = got['water']
        w = w[w.geometry.type.isin(['Polygon', 'MultiPolygon'])] if len(w) else w
        f['shore'], g = shoreline(lot, [(utm(x), fetch.name_of(n), k) for x, n, k in zip(w.geometry, w['names'], w['subtype'])] if len(w) else [])
    if state == 'MT':
        if got['streams'] is None:
            f['streams'] = {'status': 'error'}
        else:
            fs = [q for q in got['streams'] if q['attributes'].get('ftype') in (460, 558)]         # rivers and streams; no ditches or pipes
            lines = [(utm(LineString(p)), str(q['attributes'].get('gnis_name') or '').title(), q['attributes'].get('fcode')) for q in fs for p in (q.get('geometry') or {}).get('paths', []) if len(p) > 1]
            f['streams'], gs = streams_on(lot, [x[:2] for x in lines])
            f['streams']['flow'] = flow_of([c for l, _, c in lines if l.intersection(lot).length > 1])
            g = g if g is not None else gs
        f['public_m'] = None if got['public'] is None else shared_boundary(lot, [utm(shapely.Polygon(r)).buffer(0) for q in got['public'] for r in q['geometry']['rings'] if len(r) > 3])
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
