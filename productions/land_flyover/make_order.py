#!/usr/bin/env python3
"""PlotFlight: one Texas parcel order, end to end, without hand work.

  python3 make_order.py --prop-id 22548 --county Blanco --out out/22548/
  python3 make_order.py --lat 30.1668 --lon -98.4136 --out out/x/            (county from the point)
  python3 make_order.py --prop-id 22548 --county 48031 --out out/p/ --still-only   (free preview: 1 watermarked still)

Outputs in --out: flyover_16x9.mp4, flyover_9x16.mp4, flyover_square.mp4, *_send.mp4 (~25 MB), teaser_9x16.mp4 (15 s),
stills/still_1..5.jpg, property_sheet.pdf, facts.json, checks_*.json, qa.json, timing.json, contact_sheet.jpg.
Exit code is non-zero when any QA rule fails (see qa.py). Raw tiles and frames are deleted at the end (--keep keeps them).
"""
import argparse, json, math, os, shutil, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import fetch
from legal_desc import clean_legal_desc, legal_desc_for_sheet
from public_sample import private_terms, overlay_texts, sample_leaks, school_kind
import film_v2
import geopandas as gpd
from shapely.geometry import mapping, Polygon, shape
from shapely.ops import linemerge

T_TOTAL = 46
MUSIC = 'https://assets.mixkit.co/music/184/184.mp3'
FORMATS = {'land': (1920, 1080), 'port': (1080, 1920), 'sq': (1080, 1080)}
TIMING = {}
SCENE_QS = ''                       # more for the scene of a region's film (be_order.py --buildings: raised buildings)
HERO = (2560, 1440)                 # sharp card-free stills for the site (hero/hero_t*.jpg)
HERO_T = [11, 14, 17, 20, 23, 26, 29, 32, 35]


def step(name):
    class C:
        def __enter__(s): s.t = time.time(); print(f'== {name}', flush=True)
        def __exit__(s, *a): TIMING[name] = round(time.time() - s.t, 1); print(f'   {name}: {TIMING[name]} s', flush=True)
    return C()


def run(cmd, **kw):
    r = subprocess.run(cmd, **kw)
    if r.returncode:
        raise SystemExit(f'command failed ({r.returncode}): {" ".join(map(str, cmd))[:300]}')
    return r


def three_dir():
    d = os.path.join(fetch.CACHE, 'three')
    if not os.path.exists(os.path.join(d, 'node_modules/three/build/three.module.js')):
        os.makedirs(d, exist_ok=True)
        run(['npm', 'init', '-y'], cwd=d, capture_output=True)
        run(['npm', 'i', 'three@0.170.0'], cwd=d, capture_output=True)
    return os.path.join(d, 'node_modules/three')


def node_env():
    return dict(os.environ, NODE_PATH=subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True).stdout.strip(), PF_THREE=three_dir(),
                PF_FONTS=fonts_dir())


def money(v):
    return f'${v:,.0f}'


def ft(m):
    return f'{round(m * 3.28084 / 10) * 10:,.0f}'


def acres_txt(a):
    """15.0, 5.1, but 0.24 for a house lot (one decimal would say "0.2")."""
    return f'{a:.2f}' if a < 1 else f'{a:.1f}'


def is_home(f):
    """A house on a subdivision lot (product "Home neighbourhood video"): improvements on the tax roll, at most 2 acres,
    and a residential state land-use code (A single-family, B multi-family) when the county gives one."""
    lu = str(f.get('land_use') or '').strip().upper()
    return (f.get('imp_value') or 0) > 0 and f['gis_acres'] <= 2 and (not lu or lu[0] in 'AB')


def frontage_reach(radius_m):
    """How far from a road centreline a boundary still counts as frontage: 25 m on land, less on a house lot, where
    25 m would also count the side lines."""
    return max(12, min(25, round(0.3 * radius_m)))


def inches(rng):
    """11–15, but 53 when both ends are the same (never "53–53")."""
    return f'{rng[0]}' if rng[0] == rng[1] else f'{rng[0]}–{rng[1]}'


SRC_M = {'naip-2022-nccir-60cm': 1.0, 'etcog-2024-nc-6in': 0.15}     # metres a photo really resolves (NAIP's 60 cm pixels are soft); the others are 12 in (0.3)


def hero_zoom(tex_m, radius_m):
    """Zoom-out for the sharp stills: one screen pixel of a 2560x1440 frame (38° lens) covers 0.000478 m of ground
    per metre of distance; the camera circles at about 800 m x S. Below one photo pixel per screen pixel it backs off."""
    S = max(0.42, min(5, radius_m / 260))
    return max(1.0, min(2.2, tex_m / (0.000478 * 800 * S)))


def sqft(acres):
    return f'{round(acres * 43560 / 10) * 10:,.0f} sq ft'


def simplify_ring(poly, n=31):
    """≤ n vertices for the shader outline (the exact ring is kept for checks and maps)."""
    tol = 0.2
    p = poly
    while len(p.exterior.coords) > n + 1:
        p = poly.simplify(tol, preserve_topology=True)
        tol *= 1.5
    return p


def clean_float(x):
    try:
        v = float(x)
        return v if math.isfinite(v) else None
    except Exception:
        return None


# ------------------------------------------------------------------ facts + cards
def gather_facts(row, fips, epsg, poly_utm, poly_ll, lon, lat, sc, preview):
    f = {'county': str(row.get('COUNTY') or fetch.counties().get(fips, '')).replace('-', ' ').title(), 'fips': fips,
         'prop_id': str(row.get('PROP_ID') or ''), 'geo_id': str(row.get('GEO_ID') or ''),
         # 25 Dec: never the raw text: a county's legal description can end in an owner note with names (legal_desc.py)
         'legal_desc': clean_legal_desc(str(row.get('LEGAL_DESC') or '')),
         'gis_acres': clean_float(row.get('GIS_AREA')) or poly_utm.area / 4046.86,
         'outline_acres': poly_utm.area / 4046.86,
         'legal_acres': clean_float(row.get('LEGAL_AREA')) if str(row.get('LGL_AREA_UNIT') or 'Acres').lower().startswith('ac') else None,
         'market_value': clean_float(row.get('MKT_VALUE')), 'land_value': clean_float(row.get('LAND_VALUE')),
         'imp_value': clean_float(row.get('IMP_VALUE')), 'parcel_year': row.get('PARCEL_YEAR'),
         'land_use': str(row.get('STAT_LAND_USE') or '').split(',')[0].strip() or None,
         'year_built': (str(row.get('YEAR_BUILT')).strip()[:4] if str(row.get('YEAR_BUILT') or '').strip()[:4].isdigit() and 1800 < int(str(row.get('YEAR_BUILT')).strip()[:4]) < 2100 else None),
         'situs': ' '.join(str(row.get(k)) for k in ('SITUS_ST_1', 'SITUS_ST_2') if row.get(k) not in (None, '') and str(row.get(k)) != 'nan') or None,
         'city': row.get('SITUS_CITY') if str(row.get('SITUS_CITY') or '') not in ('', 'nan', 'None') else None,
         'lat': lat, 'lon': lon, 'elev_ft': [ft(sc['zmin_m']), ft(sc['zmax_m'])], 'elev_m': [sc['zmin_m'], sc['zmax_m']],
         'slope': sc['slope'], 'dem': sc['dem'], 'imagery': sc.get('imagery')}
    if preview:
        return f
    with ThreadPoolExecutor(4) as ex:
        fl = ex.submit(fetch.fema, poly_ll)
        so = ex.submit(fetch.soils, poly_ll)
        tx = ex.submit(fetch.tax_rates, fips)
        nt = ex.submit(fetch.nearest_things, lon, lat, poly_utm, epsg)
        rd = ex.submit(fetch.roads_near, lon, lat, epsg, max(0.012, sc['radius_m'] / 60000))
        bd = ex.submit(fetch.buildings_near, lon, lat, poly_utm, epsg)
        for k, fut in (('flood', fl), ('soil', so), ('tax', tx), ('near', nt), ('roads', rd)):
            try:
                f[k] = fut.result()
            except Exception as e:
                print('fact failed', k, e)
                f[k] = None
    roads = f.pop('roads', None)
    geo = {}                            # shapes the film draws on the land (local metres); never written to facts.json
    f['frontage_m'], f['access_road'] = 0.0, None
    if roads is not None and len(roads):
        bad = {'footway', 'path', 'cycleway', 'steps', 'pedestrian', 'bridleway', 'track'}
        r = roads[~roads['class'].isin(bad)]
        reach = frontage_reach(sc['radius_m'])
        near = r[r.distance(poly_utm) < 30]
        if len(near):
            edge = poly_utm.exterior.intersection(near.union_all().buffer(reach))
            f['frontage_m'] = float(edge.length)
            geo['frontage'] = local_lines(edge, poly_utm.centroid)
            nn = near.assign(d=near.distance(poly_utm), L=[poly_utm.exterior.intersection(g.buffer(reach)).length for g in near.geometry])
            nn = nn[nn.name.notna()].groupby('name').L.sum().sort_values(ascending=False)
            nn = nn[nn > 10]
            f['access_road'] = nn.index[0] if len(nn) else None
            f['access_roads'] = list(nn.index[:2])
    try:
        n = bd.result()
        if n is not None and f.get('near') is not None:
            f['near']['buildings_200m'] = n
    except Exception as e:
        print('fact failed buildings', e)
    sfha = (f.get('flood') or {}).pop('_sfha_geom', None)
    if sfha:
        geo['sfha'] = gpd.GeoSeries([shape(sfha)], crs=4326).to_crs(epsg).iloc[0].intersection(poly_utm)
    f['_geo'] = geo
    town = (f.get('near') or {}).get('town')
    if town:
        try:
            town['drive_mi'] = fetch.drive_distance(lon, lat, town['xy'], epsg, poly_utm)
        except Exception as e:
            print('drive distance failed', e); town['drive_mi'] = None
    t = f.get('tax')
    if t and f['market_value'] and t.get('county_rate') and t.get('isd'):
        rates = [t['county_rate'] + i[1] for i in t['isd']]
        f['tax_est'] = [round(f['market_value'] * min(rates) / 100, -1), round(f['market_value'] * max(rates) / 100, -1)]
    f['fire'] = {'status': 'not fetched', 'note': 'USFS Wildfire Risk image services (imagery.geoplatform.gov) are not reachable from the render host'}
    return f


def local_lines(geom, centre, min_m=3.0):
    """A (multi)line as lists of [x, y] in metres from the parcel centre: the frontage edge the film highlights."""
    parts = [g for g in getattr(geom, 'geoms', [geom]) if g.geom_type in ('LineString', 'LinearRing') and g.length > 0]
    if not parts:
        return []
    merged = linemerge(parts) if len(parts) > 1 else parts[0]
    lines = [g for g in getattr(merged, 'geoms', [merged]) if g.length >= min_m]
    return [[[round(x - centre.x, 1), round(y - centre.y, 1)] for x, y in g.simplify(0.5).coords] for g in lines]


def land_mask(build, sc, sfha):
    """mask.png for the scene: red = gentle ground (prep.py's gentle.png), green = the lot's part in the FEMA high-risk
    zone. Both are only tinted while their moment is on screen. Returns whether a flood shape was drawn."""
    from PIL import Image, ImageDraw, ImageFilter
    mk = sc.get('mask')
    gp = os.path.join(build, 'gentle.png')
    if not mk or not os.path.exists(gp):
        return False
    px, half = mk['px'], mk['half']
    gentle = Image.open(gp).convert('L')
    flood = Image.new('L', (px, px), 0)
    drawn = False
    if sfha is not None and not sfha.is_empty:
        cx, cy = sc['center_utm']
        to = lambda x, y: ((x - cx + half) / (2 * half) * px, (cy + half - y) / (2 * half) * px)
        d = ImageDraw.Draw(flood)
        for g in getattr(sfha, 'geoms', [sfha]):
            if g.geom_type != 'Polygon':
                continue
            d.polygon([to(x, y) for x, y in g.exterior.coords], fill=255)
            for hole in g.interiors:
                d.polygon([to(x, y) for x, y in hole.coords], fill=0)
            drawn = True
    Image.merge('RGB', (gentle.filter(ImageFilter.GaussianBlur(1.2)), flood.filter(ImageFilter.GaussianBlur(1.2)), Image.new('L', (px, px), 0))).save(os.path.join(build, 'mask.png'))
    return drawn


def fonts_dir():
    """The site's type pair (Instrument Serif + Archivo, both OFL), fetched once into the cache. If a download fails
    the scene falls back to the serif and Inter on the machine."""
    d = os.path.join(fetch.CACHE, 'fonts'); os.makedirs(d, exist_ok=True)
    base = 'https://raw.githubusercontent.com/google/fonts/main/ofl/'
    for name, url in (('InstrumentSerif-Regular.ttf', base + 'instrumentserif/InstrumentSerif-Regular.ttf'),
                      ('Archivo-VF.ttf', base + 'archivo/Archivo%5Bwdth%2Cwght%5D.ttf')):
        p = os.path.join(d, name)
        if not os.path.exists(p) or os.path.getsize(p) < 20000:
            try:
                fetch.curl(url, p)
            except Exception as e:
                print('font not fetched (the film uses the local fallback):', name, e)
    return d


def road_name(n):
    if not n:
        return None
    for a, b in ((' Trl', ' Trail'), (' Rd', ' Road'), (' Ln', ' Lane'), (' Dr', ' Drive'), (' Hwy', ' Highway')):
        if n.endswith(a):
            n = n[: -len(a)] + b
    return n


def make_cards(f, public_sample=False):
    """Card rule: always size, gentle ground, frontage; then flood, septic, value/tax; wildfire swaps in when high.
    public_sample (a flyover we publish as a marketing example): the frontage card keeps its length but names no
    road, and the elevation takes the place of the value/tax card. Everything else is the customer's card."""
    cards = []
    la = f.get('legal_acres')
    vac = ' · no improvements on the tax roll' if f.get('imp_value') == 0 else (' · improvements on the tax roll' if (f.get('imp_value') or 0) > 0 else '')
    home = is_home(f)
    if home:
        cards.append({'k': 'Lot size', 'v': f"{acres_txt(f['gis_acres'])} acres",
                      's': sqft(f['gis_acres']) + ' by GIS outline · home' + (f" built {f['year_built']} (tax roll)" if f.get('year_built') else ' on the tax roll')})
    else:
        cards.append({'k': 'Size', 'v': f"{acres_txt(f['gis_acres'])} acres",
                      's': (f"{la:.2f} acres deeded" if la else 'Deeded acreage not published') + vac})
    s = f['slope']; total = max(f['gis_acres'], 0.01)
    dem = 'from 1 m lidar' if f['dem'] == '1m' else 'from 10 m elevation (no lidar here)'
    if s['acres_lt15'] >= 0.9 * f['outline_acres']:
        cards.append({'k': 'Terrain', 'v': 'Mostly level', 's': f"{s['acres_lt15'] / max(f['outline_acres'], 0.01) * 100:.0f}% under 15% slope · {dem}"})
    elif home:
        cards.append({'k': 'Lot terrain', 'v': 'Sloping lot' if s['median_pct'] >= 8 else 'Gently sloping', 's': f"Median slope {s['median_pct']:.0f}% · {dem}"})
    else:
        cards.append({'k': 'Gentle ground (under 15% slope)', 'v': f"≈ {s['acres_lt15']:.1f} acres", 's': f"Median slope {s['median_pct']:.0f}% · {dem}"})
    fr = f.get('frontage_m') or 0
    if fr >= 10:
        rn = [road_name(r) for r in (f.get('access_roads') or [])]
        cards.append({'k': 'Street frontage' if home else 'Road frontage', 'v': f"≈ {ft(fr)} ft",
                      's': f"of {'street' if home else 'road'} frontage · open road data" if public_sample
                      else ('on ' + ' and '.join(rn)) if rn else 'on an unnamed road (open road data)'})
    else:
        cards.append({'k': 'Road frontage', 'v': 'None found', 's': 'No road in open data along the boundary · check access'})
    fl = f.get('flood') or {}
    if fl.get('status') == 'unmapped':
        cards.append({'k': 'Flood zone', 'v': 'No FEMA flood map', 's': 'Area not mapped by FEMA (not the same as no risk)'})
    elif fl.get('status') == 'mapped':
        sf = fl.get('sfha_share', 0)
        zones = sorted(fl.get('zones', {}).items(), key=lambda x: -x[1])
        part = '' if fl.get('covered_share', 1) > 0.95 else f" (mapped part, {fl['covered_share'] * 100:.0f}% of the lot)"
        if sf >= 0.005:
            az = [z for z, v in zones if z.startswith(('A', 'V'))]
            cards.append({'k': 'Flood zone (FEMA)', 'v': f"{sf * 100:.0f}% in zone {az[0] if az else 'A'}", 's': 'Special flood hazard area · check insurance'})
        else:
            cards.append({'k': 'Flood zone (FEMA)', 'v': 'Zone X', 's': 'Outside the mapped 1%-a-year flood zone' + part})
    else:
        cards.append({'k': 'Flood zone', 'v': 'Not available', 's': 'FEMA service did not answer'})
    so = f.get('soil') or {}
    sch = ((f.get('near') or {}).get('schools') or [])
    if home:
        # a house on a street: the nearest school says more than a septic rating (the soil facts stay on the sheet)
        if sch:
            cards.append({'k': 'Nearest school', 'v': f"{sch[0][1]:.1f} mi", 's': f"{school_kind(sch[0]) if public_sample else sch[0][0]} · straight line"})
        else:
            cards.append({'k': 'Home on the tax roll', 'v': money(f.get('imp_value') or 0), 's': f"Improvements · land {money(f.get('land_value') or 0)}"})
    elif so.get('status') == 'ok' and so.get('septic'):
        br = so.get('bedrock_in')
        cards.append({'k': 'Septic (USDA soils)', 'v': so['septic'],
                      's': (f"Bedrock at {inches(br)} in · site evaluation needed" if br else f"{so['units'][0][0].split(',')[0]} · site evaluation needed")})
    else:
        cards.append({'k': 'Septic (USDA soils)', 'v': 'No rating', 's': 'Soil survey has no septic rating here'})
    mv = f.get('market_value')
    if public_sample:
        e = f['elev_ft']
        cards.append({'k': 'Elevation', 'v': (e[0] if e[0] == e[1] else f"{e[0]}–{e[1]}") + ' ft', 's': 'above sea level · ' + dem})
    elif mv:
        te = f.get('tax_est')
        cards.append({'k': f"Market value {f.get('parcel_year') or ''}".strip(), 'v': money(mv),
                      's': (f"Est. tax ≈ {money(te[0])}{'–' + money(te[1]) if te[1] != te[0] else ''}/yr · before exemptions" if te else 'Tax estimate not available')})
    else:
        cards.append({'k': 'Market value', 'v': 'Not published', 's': 'The appraisal district lists no value'})
    fire = f.get('fire') or {}
    if fire.get('level') in ('High', 'Very High'):
        i = 4 if home or (so.get('septic') in (None, 'Not limited')) else 5
        cards[i] = {'k': 'Wildfire (USFS)', 'v': fire['level'], 's': 'Wildfire hazard potential'}
    return cards


def overlay(f, cards, public_sample=False):
    near = f.get('near') or {}
    town = near.get('town')
    sub = []
    if town:
        d = town.get('drive_mi')
        sub.append(f"approx. {film_v2.miles(d)} drive to {town['name']}" if d else f"{town['straight_mi']:.0f} mi from {town['name']} (straight line)")
    sc = near.get('schools') or []
    if sc:
        sub.append(f"school ~{max(1, round(sc[0][1]))} mi")
    credit1 = ['Map data: USGS 3DEP ' + ('lidar' if f['dem'] == '1m' else 'elevation'), f"TxGIO {f['imagery']['label']}",
               f"Parcel & value: {f['county']} CAD via TxGIO", 'FEMA NFHL', 'USDA NRCS Soil Survey', 'Texas Comptroller 2025 rates',
               'Roads & places: Overture Maps / © OpenStreetMap']
    credit2 = 'Terrain height exaggerated 1.3× · Boundary is the appraisal-district GIS outline, not a survey · Tax is an estimate before exemptions'
    if public_sample:                   # no value or tax card, so no value or tax credit either
        credit1 = [c.replace('Parcel & value:', 'Parcel:') for c in credit1 if not c.startswith('Texas Comptroller')]
        credit2 = credit2.replace(' · Tax is an estimate before exemptions', '')
    home = is_home(f)
    where = f" near {town['name']}" if town else ''
    if home and f.get('city'):          # a house inside a city: say the city of its address, not the nearest small town
        where = f" in {str(f['city']).title()}"
        sub = [f"{school_kind(sc[0]) if public_sample else sc[0][0]} {sc[0][1]:.1f} mi"] if sc else []
    ov = {'loc': {'k': f"{f['county']} County, Texas", 't': ('Home on ' if home else '') + f"{acres_txt(f['gis_acres'])} acres" + where,
                    's': ' · '.join(sub) or f"{f['lat']:.4f}° N, {-f['lon']:.4f}° W"},
            'pin': f"{acres_txt(f['gis_acres'])}-acre lot" if home else f"{acres_txt(f['gis_acres'])} acres", 'cards': cards,
            'end': 'Your home and its street, filmed without a drone.' if home else 'Your parcel, filmed without a drone.',
            'credit': [' · '.join(credit1), credit2]}
    if public_sample:
        ov['public_sample'] = True
        leaks = sample_leaks(ov, f)
        if leaks:
            raise SystemExit('public sample still shows private facts: ' + '; '.join(leaks))
    return ov


def sheet_rows(f):
    rows = []
    src_p = f"TxGIO StratMap {f.get('parcel_year')} land parcels ({f['county']} CAD)"
    loc = f"{f['county']} County, Texas · {f['lat']:.5f}° N, {-f['lon']:.5f}° W" + (f" · {road_name(f['situs'].title())}" if f.get('situs') else '') + (f", {f['city'].title()}" if f.get('city') else '')
    rows.append(('Location', loc, src_p))
    rows.append(('Parcel', f"Property ID {f['prop_id']}" + (f" · GEO ID {f['geo_id']}" if f.get('geo_id') else '') + (f" · {legal_desc_for_sheet(f['legal_desc'])}" if f.get('legal_desc') else ' · legal description not published'), src_p))
    la = f.get('legal_acres')
    home = is_home(f)
    rows.append(('Size', f"{f['gis_acres']:.2f} acres by GIS outline" + (f" ({sqft(f['gis_acres'])})" if home else '') + ' · ' + (f"{la:.2f} acres deeded" if la else 'deeded acreage not published')
                 + (f" · home built {f['year_built']} (tax roll)" if home and f.get('year_built') else ''), src_p))
    if f.get('market_value'):
        rows.append(('Market value', f"{money(f['market_value'])}" + (f" (land {money(f['land_value'])}, improvements {money(f['imp_value'] or 0)})" if f.get('land_value') is not None else ''), f"{f['county']} CAD via TxGIO, tax year {f.get('parcel_year')}"))
    else:
        rows.append(('Market value', 'Not published by the appraisal district.', src_p))
    t = f.get('tax') or {}
    if f.get('tax_est'):
        isds = ', '.join(f"{n} {r:.4f}" for n, r in t['isd'])
        rows.append(('Est. yearly tax', f"≈ {money(f['tax_est'][0])}–{money(f['tax_est'][1])} = county {t['county_rate']:.4f} + school district ({isds}). Estimate before exemptions; city, ESD, water or MUD districts are not included; an agricultural or wildlife valuation can lower it a lot.", 'Texas Comptroller, 2025 rates and levies'))
    else:
        rows.append(('Est. yearly tax', 'Not available (no published value or rate).', 'Texas Comptroller'))
    rows.append(('Elevation', f"{f['elev_ft'][0]}–{f['elev_ft'][1]} ft ({f['elev_m'][0]:.0f}–{f['elev_m'][1]:.0f} m)", 'USGS 3DEP ' + ('1 m lidar' if f['dem'] == '1m' else '1/3 arc-second (10 m) DEM — no lidar for this parcel')))
    s = f['slope']
    rows.append(('Slope', f"Median {s['median_pct']:.0f}% · under 15%: {s['acres_lt15']:.1f} ac · 15–30%: {s['acres_15_30']:.1f} ac · 30%+: {s['acres_ge30']:.1f} ac · largest gentle area {s['largest_lt15_acres']:.1f} ac", 'Computed from USGS 3DEP ' + ('1 m lidar' if f['dem'] == '1m' else '10 m DEM (coarse)')))
    fr = f.get('frontage_m') or 0
    rows.append(('Road frontage', (f"≈ {ft(fr)} ft ({fr:.0f} m)" + (' on ' + ' and '.join(road_name(r) for r in f.get('access_roads') or []) if f.get('access_roads') else '')) if fr >= 10 else 'No road found along the boundary in open road data; check legal access and easements.', 'Overture Maps transportation (© OpenStreetMap contributors) + GIS outline'))
    fl = f.get('flood') or {}
    if fl.get('status') == 'unmapped':
        fv = 'No effective digital FEMA flood map (NFHL) covers this parcel. Not mapped is not the same as no risk; ask the county floodplain administrator.'
    elif fl.get('status') == 'mapped':
        fv = 'Zones: ' + ', '.join(f"{z} {v * 100:.0f}%" for z, v in sorted(fl['zones'].items(), key=lambda x: -x[1])) + (f" (map covers {fl['covered_share'] * 100:.0f}% of the lot)" if fl.get('covered_share', 1) < 0.95 else '') + f" · panel {', '.join(fl.get('panels') or [])}"
    else:
        fv = 'Not available (FEMA service did not answer).'
    rows.append(('Flood zone', fv, 'FEMA NFHL web service'))
    so = f.get('soil') or {}
    if so.get('status') == 'ok':
        rows.append(('Soils', '; '.join(f"{n} (~{p * 100:.0f}%)" for n, p in so['units']) + (f". Bedrock at {inches(so['bedrock_in'])} in." if so.get('bedrock_in') else ''), 'USDA NRCS SSURGO via Soil Data Access'))
        if home:
            rows.append(('Septic (if no sewer)', f"Soil rating for a conventional absorption field: {so.get('septic') or 'no rating'}. This only matters if the home is not on city sewer; ask the city or utility district.", 'USDA NRCS interpretation "ENG - Septic Tank Absorption Fields"'))
        else:
            rows.append(('Septic', f"Conventional absorption field: {so.get('septic') or 'no rating'}. A licensed site evaluation is required.", 'USDA NRCS interpretation "ENG - Septic Tank Absorption Fields"'))
    else:
        rows.append(('Soils / septic', 'Not available from the soil survey.', 'USDA NRCS Soil Data Access'))
    fire = f.get('fire') or {}
    rows.append(('Wildfire', fire.get('summary') or 'Not included: ' + fire.get('note', 'not fetched'), 'USFS Wildfire Risk to Communities'))
    near = f.get('near') or {}
    town = near.get('town')
    tparts = []
    if town:
        tparts.append(f"{town['name']} ≈ {film_v2.miles(town['drive_mi'])} by road" if town.get('drive_mi') else f"{town['name']} {town['straight_mi']:.0f} mi (straight line)")
    for n, d in (near.get('schools') or [])[:2]:
        tparts.append(f"{n} {d:.1f} mi")
    if near.get('grocery'):
        tparts.append(f"grocery: {near['grocery'][0]} {near['grocery'][1]:.1f} mi")
    rows.append(('Town & schools', ' · '.join(tparts) + ' (schools straight line)' if tparts else 'Not found in open data.', 'Overture Maps divisions/places; road distance on Overture roads'))
    w = near.get('water') or {}
    wv = []
    if w.get('named'):
        wv.append(f"{w['named'][0]} ({w['named'][1]}) ≈ {w['named'][2]:.1f} mi")
    if w.get('nearest') and (not w.get('named') or w['nearest'][1] < w['named'][2] - 0.05):
        wv.append(f"nearest {w['nearest'][0]} ≈ {w['nearest'][1]:.1f} mi")
    rows.append(('Water nearby', ' · '.join(wv) or 'None within ~3 mi in open data.', 'Overture Maps base (© OpenStreetMap contributors)'))
    rows.append(('Zoning / restrictions', 'Texas counties have no general zoning outside city limits. Deed restrictions, a POA/HOA or city rules may still apply.', 'Not in free data: check county clerk / city'))
    rows.append(('Mineral rights, easements', 'Not available from free public data.', 'Check title commitment / county clerk'))
    return rows


NAMES = {'land': 'flyover_16x9', 'port': 'flyover_9x16', 'sq': 'flyover_square'}


def music(mp3, dur, path, start=0.0):
    pre = path + '.pre.wav'
    run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', str(start), '-t', str(dur), '-i', mp3, '-af',
         f'afade=t=in:d=0.6,afade=t=out:st={dur - 3.5}:d=3.5', '-ar', '48000', pre])
    r = subprocess.run(['ffmpeg', '-nostats', '-i', pre, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True)
    j = json.loads(r.stderr[r.stderr.rindex('{'):])
    mi = f"measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}"
    run(['ffmpeg', '-y', '-loglevel', 'error', '-i', pre, '-af', f'loudnorm=I=-14:TP=-1.5:LRA=11:linear=true:{mi}', '-ar', '48000', path])
    os.remove(pre)


GRAIN = 'noise=c0s=4:c0f=t'            # film look v2: fine luma grain that changes every frame, like the stills' grain (photo_grade.py)


def send_kbps(dur):
    """Video bitrate of the copy to send: 4,100 kbit/s, less for a film longer than 46 s so the file stays under
    30 MB (28.5 MB with 128 kbit/s sound)."""
    return int(min(4100, 28.5 * 8000 / dur - 128))


def enc(fm, raw_video, m46, work, out, grain=False, dur=T_TOTAL):
    dst = os.path.join(out, NAMES[fm] + '.mp4')
    run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw_video, '-i', m46, '-map', '0:v', '-map', '1:a'] + (['-vf', GRAIN] if grain else []) + ['-c:v', 'libx264', '-preset', 'medium',
         '-crf', '21', '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', dst])
    if fm in ('land', 'port'):
        snd = os.path.join(out, NAMES[fm] + '_send.mp4'); pl = os.path.join(work, 'pl_' + fm)
        kb = send_kbps(dur)
        common = ['-c:v', 'libx264', '-preset', 'medium', '-b:v', f'{kb}k', '-maxrate', f'{round(kb * 1.22)}k', '-bufsize', '8000k', '-passlogfile', pl]
        run(['ffmpeg', '-y', '-loglevel', 'error', '-i', dst] + common + ['-pass', '1', '-an', '-f', 'null', '/dev/null'])
        run(['ffmpeg', '-y', '-loglevel', 'error', '-i', dst] + common + ['-pass', '2', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', snd])
    return dst


# ------------------------------------------------------------------ main
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--prop-id'); ap.add_argument('--county'); ap.add_argument('--lat', type=float); ap.add_argument('--lon', type=float)
    ap.add_argument('--out', required=True); ap.add_argument('--still-only', action='store_true'); ap.add_argument('--keep', action='store_true')
    ap.add_argument('--reuse', action='store_true', help='reuse the scene build of an earlier --keep run (development)')
    ap.add_argument('--public-sample', action='store_true', help='a flyover we publish as a marketing example: no street name and no value or tax in the video (cards, title, credits); the sheet is unchanged and stays private')
    ap.add_argument('--hero-zoom', type=float, help='zoom-out of the second hero set (default: from the photo resolution)')
    ap.add_argument('--scene-only', action='store_true', help='build and keep the scene (work/<out>_hero/build) and render nothing; hero_photo.py films it')
    ap.add_argument('--look', choices=['v2', 'v1'], default='v2', help='v2 (default): the edited film, 5 shots, one fact at a time, shown on the land (film_v2.py, scene_v2.html); v1: the old orbit with six cards')
    ap.add_argument('--only', help='development: render only these formats (land,port,sq); no teaser, no QA')
    ap.add_argument('--plan-only', action='store_true', help='development: stop after the frame checks and keep the scene (stills can then be made with render.cjs)')
    ap.add_argument('--hero-only', action='store_true', help='only the sharp 2560x1440 card-free stills (hero/hero_t*.jpg) from the full scene; facts.json is not touched')
    a = ap.parse_args()
    if not (a.prop_id and a.county) and not (a.lat is not None and a.lon is not None):
        ap.error('give --prop-id with --county, or --lat and --lon')
    out = os.path.abspath(a.out); os.makedirs(out, exist_ok=True)
    if a.scene_only:
        a.hero_only = a.keep = True
    work = os.path.join(fetch.CACHE, 'work', os.path.basename(out.rstrip('/')) + ('_pv' if a.still_only else '_hero' if a.hero_only and not a.reuse else ''))
    raw, build = os.path.join(work, 'raw'), os.path.join(work, 'build')
    os.makedirs(raw, exist_ok=True); os.makedirs(build, exist_ok=True)
    t_all = time.time()
    preview = a.still_only
    V2 = a.look == 'v2' and not preview and not a.hero_only
    only = [x for x in (a.only or '').split(',') if x in FORMATS] or list(FORMATS)

    with step('parcel'):
        fips = fetch.county_fips(a.county) if a.county else None
        df, fips = fetch.find_parcel(a.prop_id, fips, a.lon, a.lat)
        row = df.iloc[0].to_dict()
        poly_ll = df.geometry.iloc[0]
        poly_ll = max(poly_ll.geoms, key=lambda g: g.area) if poly_ll.geom_type == 'MultiPolygon' else poly_ll
        poly_ll = Polygon(poly_ll.exterior)
        c = poly_ll.centroid
        lon, lat = c.x, c.y
        epsg = fetch.utm_epsg(lon)
        poly_utm = gpd.GeoSeries([poly_ll], crs=4326).to_crs(epsg).iloc[0]
        cu = poly_utm.centroid
        rp = max(math.hypot(x - cu.x, y - cu.y) for x, y in poly_utm.exterior.coords)
        print(f'   parcel {row.get("PROP_ID")} county {fips} {poly_utm.area / 4046.86:.1f} ac radius {rp:.0f} m')

    L1 = max(1500.0, 4.5 * rp); OUTER = L1 * 1.8 if preview else max(6400.0, 10 * rp)
    with step('imagery+dem'):
        plan, imeta = fetch.plan_imagery(lon, lat, L1, OUTER)
        reuse = a.reuse and os.path.exists(os.path.join(build, 'mesh.bin'))
        if not reuse:
            fetch.download_tiles(plan['fine_tiles'], os.path.join(raw, 'img'))
            if plan.get('outer_tiles'):
                fetch.download_tiles(plan['outer_tiles'], os.path.join(raw, 'img_outer'))
        c_half = max(800.0, 1.6 * rp)
        lidar, zone = fetch.lidar_tiles(lon, lat, c_half + 300)
        dlon = (OUTER + 800) / (111320 * math.cos(math.radians(lat))); dlat = (OUTER + 800) / 110540
        dem13 = fetch.dem13_tiles(lon - dlon, lat - dlat, lon + dlon, lat + dlat)
        print(f"   imagery {imeta} ({len(plan['fine_tiles'])}+{len(plan.get('outer_tiles', []))} tiles), lidar {len(lidar)} tiles, dem13 {len(dem13)}")
    order = {'poly_ll': mapping(poly_ll), 'epsg': epsg, 'lidar': lidar, 'dem13': dem13, 'mode': 'preview' if preview else 'full'}
    json.dump(order, open(os.path.join(work, 'order.json'), 'w'))
    with step('prep'):
        if not (a.reuse and os.path.exists(os.path.join(build, 'mesh.bin'))):
            run([sys.executable, os.path.join(HERE, 'prep.py'), os.path.join(work, 'order.json'), raw, build])
    sc = json.load(open(os.path.join(build, 'scene.json')))
    lab = {'naip-2022-nccir-60cm': 'NAIP 2022 imagery (60 cm)'}
    sc['imagery'] = {'fine': imeta['fine'], 'outer': imeta['outer'],
                     'label': lab.get(imeta['fine'], 'StratMap ' + imeta['fine'].split('-')[1] + ' orthoimagery')}
    simp = simplify_ring(Polygon([(x, y) for x, y in sc['poly']]))
    sc['poly_shader'] = [list(p) for p in simp.exterior.coords]
    json.dump(sc, open(os.path.join(build, 'scene.json'), 'w'))

    EMPTY_OV = {'loc': {'k': '', 't': '', 's': ''}, 'pin': '', 'cards': [], 'end': '', 'credit': []}
    env = node_env()
    R = os.path.join(HERE, 'render.cjs')

    def heroes():
        """Sharp 16:9 stills at 2560x1440 without cards, one per orbit angle; the best one becomes the site's hero."""
        os.makedirs(os.path.join(out, 'hero'), exist_ok=True)
        sets = [('hero', 1.0)]
        zw = hero_zoom(max(sc.get('tex_m') or 0, 2 * sc['levels'][2]['half'] / sc['levels'][2]['px'], SRC_M.get(imeta['fine'], 0.3)), sc['radius_m'])
        zw = a.hero_zoom or zw
        if zw > 1.05:       # from the video's distance the photo would be enlarged: a second set from further away is sharp at 100%
            sets.append(('hero_wide', zw))
        for name, zm in sets:
            hd = os.path.join(work, name); os.makedirs(hd, exist_ok=True)
            run(['node', R, 'stills', str(HERO[0]), str(HERO[1]), ','.join(map(str, HERO_T)), hd, build, f'&fmt=land&clean=1&still=1&jpg=1&an=8&zm={zm:.3f}'], env=env)
            for t in HERO_T:
                shutil.copy(os.path.join(hd, f'still_{HERO[0]}x{HERO[1]}_{t:04d}.jpg'), os.path.join(out, 'hero', f'{name}_t{t}.jpg'))

    if a.hero_only:
        json.dump(EMPTY_OV, open(os.path.join(build, 'overlay.json'), 'w'))
        if a.scene_only:
            shutil.rmtree(raw, ignore_errors=True)      # the downloads are large; the built scene is all a still needs
            print('scene:', build, TIMING)
            return
        with step('hero stills'):
            heroes()
        if not a.keep:
            shutil.rmtree(work, ignore_errors=True)
        print('hero stills:', os.path.join(out, 'hero'), TIMING)
        return

    with step('facts'):
        f = gather_facts(row, fips, epsg, poly_utm, poly_ll, lon, lat, sc, preview)
        geo = f.pop('_geo', {})
        if preview:
            ov = EMPTY_OV
        elif V2:
            geo['flood_mask'] = land_mask(build, sc, geo.pop('sfha', None))
            ov = film_v2.build(f, sc, geo, a.public_sample)
            leaks = sample_leaks(ov, f) if a.public_sample else []
            if leaks:
                raise SystemExit('public sample still shows private facts: ' + '; '.join(leaks))
            bad = film_v2.film_issues(ov, f)
            if bad:
                raise SystemExit('film rules broken: ' + '; '.join(bad))
        else:
            ov = overlay(f, make_cards(f, a.public_sample), a.public_sample)
        json.dump(ov, open(os.path.join(build, 'overlay.json'), 'w'))
        if not preview:                 # what the video says, kept with the order: qa.py checks a public sample against it
            json.dump(ov, open(os.path.join(out, 'overlay.json'), 'w'), indent=1, ensure_ascii=False)
        json.dump(f, open(os.path.join(out, 'facts.json'), 'w'), indent=1, default=str)

    if preview:
        with step('preview still'):
            sd = os.path.join(work, 'st'); os.makedirs(sd, exist_ok=True)
            run(['node', R, 'stills', '1920', '1080', '22', sd, build, '&clean=1&still=1&wm=1&jpg=1&aa=0'], env=env)
            shutil.move(os.path.join(sd, 'still_1920x1080_0022.jpg'), os.path.join(out, 'preview_still.jpg'))
        TIMING['total'] = round(time.time() - t_all, 1)
        json.dump(TIMING, open(os.path.join(out, 'timing.json'), 'w'), indent=1)
        if not a.keep:
            shutil.rmtree(work, ignore_errors=True)
        print('preview:', os.path.join(out, 'preview_still.jpg'), TIMING)
        return

    # frame checks with automatic re-framing
    params = {}
    total = ov['film'].get('total', T_TOTAL) if V2 else T_TOTAL          # film_v2.pick_total: 46 s in Texas
    VQ = f"&v=2&ve={ov['film']['ve']}&T={total:g}" + SCENE_QS if V2 else ''
    with step('frame checks'):
        def check(fmt):
            w, h = FORMATS[fmt]
            p = {'zm': 1.0, 'lo': 0.15, 'vo': 0.15 if fmt == 'port' else 0.12 if fmt == 'sq' else 0.0}
            if V2:      # the parcel sits right of (16:9) or above (9:16, square) the text block from the first frame to the last
                p = {'zm': 1.0, 'lo': 0.12 if fmt == 'land' else 0.0, 'vo': {'land': 0.05, 'port': 0.13, 'sq': 0.12}[fmt]}
            for attempt in range(8):
                qs = f"&fmt={fmt}&zm={p['zm']:.3f}&lo={p['lo']:.3f}&vo={p['vo']:.3f}" + VQ
                cj = os.path.join(out, f'checks_{fmt}.json')
                run(['node', R, 'check', str(w), str(h), cj, build, qs], env=env, capture_output=True)
                res = json.load(open(cj))
                outside = [r['t'] for r in res if r['outside']]
                hits = [r['t'] for r in res if r['cardHit']]
                text = sorted({x for r in res for x in r['textOut']})
                if text:
                    raise SystemExit(f'{fmt}: text outside the margins: {text}')
                hidden = [r['t'] for r in res if r.get('hidden')]
                if hidden:
                    raise SystemExit(f'{fmt}: a raised building hides the outline at {hidden[:6]}')
                if not outside and not hits:
                    return fmt, dict(p, qs=qs, attempts=attempt + 1)
                print(f'   {fmt} attempt {attempt + 1}: outside at {outside[:6]} cards hit at {hits[:6]} -> reframe')
                if hits and fmt == 'land' and p['lo'] < (0.2 if V2 else 0.24):
                    p['lo'] += 0.03
                elif hits and fmt != 'land' and p['vo'] < (0.2 if V2 else 0.24):
                    p['vo'] += 0.025
                else:
                    p['zm'] *= 1.12
            raise SystemExit(f'{fmt}: parcel still out of frame or behind cards after 8 attempts')
        with ThreadPoolExecutor(3) as ex:
            for fmt, p in ex.map(check, only):
                params[fmt] = p
        print('   framing', params)

    if a.plan_only:
        json.dump(dict(TIMING, framing=params), open(os.path.join(out, 'timing.json'), 'w'), indent=1)
        print('plan only: scene kept in', build)
        return

    # v2: one clean still per shot (its middle); v1: five orbit angles
    still_t = [round((s['c0'] + s['c1']) / 2) for s in ov['film']['shots']['land']] if V2 else [11, 17, 23, 29, 35]
    with step('render'):
        vids = {}
        def render(fmt):
            w, h = FORMATS[fmt]
            v = os.path.join(work, f'raw_{fmt}.mp4')
            run(['node', R, 'video', str(w), str(h), v, build, params[fmt]['qs']], env=env)
            return fmt, v
        def stills():
            sd = os.path.join(work, 'st'); os.makedirs(sd, exist_ok=True)
            run(['node', R, 'stills', '1920', '1080', ','.join(map(str, still_t)), sd, build, '&fmt=land&clean=1&still=1&jpg=1' + VQ], env=env)
            return sd
        mp3 = os.path.join(fetch.CACHE, 'music_184.mp3')
        if not os.path.exists(mp3):
            fetch.curl(MUSIC, mp3)
        m46 = os.path.join(work, 'm46.wav'); music(mp3, total, m46)
        m15 = os.path.join(work, 'm15.wav'); music(mp3, 15, m15)
        def render_enc(fm):
            fm, v = render(fm)
            enc(fm, v, m46, work, out, grain=V2, dur=total)
            return fm, v
        with ThreadPoolExecutor(4) as ex:
            futs = [ex.submit(render_enc, fm) for fm in only]
            sfut = ex.submit(stills)
            for fu in futs:
                fm, v = fu.result(); vids[fm] = v
            sd = sfut.result()
        os.makedirs(os.path.join(out, 'stills'), exist_ok=True)
        for i, t in enumerate(still_t):
            shutil.copy(os.path.join(sd, f'still_1920x1080_{t:04d}.jpg'), os.path.join(out, 'stills', f'still_{i + 1}.jpg'))

    if a.only:
        TIMING['total'] = round(time.time() - t_all, 1)
        json.dump(dict(TIMING, framing=params), open(os.path.join(out, 'timing.json'), 'w'), indent=1)
        print('development render of', only, 'done in', TIMING['total'], 's (no teaser, sheet or QA)')
        return

    with step('hero stills'):
        heroes()

    with step('teaser'):
        # 15 s teaser. v2: from the cut to the boundary shot (size, frontage, then the relief); v1: the close orbit with the outline
        t_start = [s for s in ov['film']['shots']['port'] if s['id'] == 'B'][0]['c0'] + 0.2 if V2 else 15.5
        run(['ffmpeg', '-y', '-loglevel', 'error', '-ss', f'{t_start:.2f}', '-t', '15', '-i', vids['port'], '-i', m15, '-map', '0:v', '-map', '1:a',
             '-vf', 'fade=t=in:st=0:d=0.4,fade=t=out:st=14.3:d=0.7' + (',' + GRAIN if V2 else ''), '-c:v', 'libx264', '-preset', 'medium', '-crf', '21', '-pix_fmt', 'yuv420p',
             '-c:a', 'aac', '-b:a', '160k', '-shortest', '-movflags', '+faststart', os.path.join(out, 'teaser_9x16.mp4')])

    with step('sheet'):
        sheet = {'title': ('Home on ' if is_home(f) else '') + f"{acres_txt(f['gis_acres'])} acres · " + (road_name(f['situs'].title()) + ', ' if f.get('situs') else '') + f"{f['county']} County, Texas",
                 'sub': f"Property sheet built from free public data on {time.strftime('%d %b %Y')}",
                 'hero': os.path.join(out, 'stills', 'still_3.jpg'),
                 'hero_caption': ('3D view from the film' + (f" (terrain {ov['film']['ve']:.1f}× exaggerated)" if ov['film']['ve'] > 1.001 else '')) if V2 else None, 'map': os.path.join(build, 'sheet_map.jpg'), 'slope': os.path.join(build, 'sheet_slope.png'),
                 'map_caption': f"Aerial, {sc['imagery']['label']}, north up, ~{sc['map_span_m']:.0f} m across",
                 'rows': sheet_rows(f),
                 'disclaimer': f"The boundary is the appraisal-district GIS outline, not a survey" + (f"; the GIS area ({f['gis_acres']:.2f} ac) differs from the deeded area ({f['legal_acres']:.2f} ac)" if f.get('legal_acres') and abs(f['gis_acres'] - f['legal_acres']) / f['legal_acres'] > 0.03 else '') + ". Values, tax and distances are estimates from public datasets and may be out of date; the tax figure is before exemptions. Check HOA/POA, deed restrictions, easements and mineral rights with the county clerk and a title company, and septic feasibility with a licensed site evaluator. Not an appraisal and not legal advice. Data: USGS 3DEP (public domain) · TxGIO StratMap (no use constraints) · county appraisal district · FEMA NFHL · USDA NRCS SSURGO · Texas Comptroller · Overture Maps Foundation (© OpenStreetMap contributors, ODbL; places CDLA-Permissive-2.0)."}
        sj = os.path.join(work, 'sheet.json'); json.dump(sheet, open(sj, 'w'))
        run([sys.executable, os.path.join(HERE, 'make_sheet.py'), sj, os.path.join(out, 'property_sheet.pdf')])

    with step('qa'):
        TIMING['total_before_qa'] = round(time.time() - t_all, 1)
        json.dump(TIMING, open(os.path.join(out, 'timing.json'), 'w'), indent=1)
        q = subprocess.run([sys.executable, os.path.join(HERE, 'qa.py'), out])
    subprocess.run([sys.executable, os.path.join(HERE, 'contact.py'), out])
    TIMING['total'] = round(time.time() - t_all, 1)
    json.dump(dict(TIMING, framing=params), open(os.path.join(out, 'timing.json'), 'w'), indent=1)
    if not a.keep:
        shutil.rmtree(work, ignore_errors=True)
    print('done in', TIMING['total'], 's; qa exit', q.returncode)
    sys.exit(q.returncode)


if __name__ == '__main__':
    main()
