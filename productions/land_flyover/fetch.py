"""Data fetching for one Texas parcel order (all free/public sources, no API keys).

Everything here is cached under CACHE (county parcel files, bucket listings, index files, rate sheets), so a second
order in the same county is fast. Raw per-order downloads go to the order's RAW dir and are deleted afterwards.
"""
import json, math, os, re, ssl, subprocess, time, urllib.parse, zipfile, glob
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import pandas as pd
import geopandas as gpd
import shapely.ops
from shapely.geometry import box, Point, shape, mapping

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.environ.get('PF_CACHE', '/tmp/pf_cache')
os.makedirs(CACHE, exist_ok=True)
TX = 'https://tnris-data-warehouse.s3.amazonaws.com'
TNM = 'https://prd-tnm.s3.amazonaws.com'
OVT = 'https://overturemaps-us-west-2.s3.amazonaws.com'
OVT_RELEASE = os.environ.get('PF_OVERTURE', '2026-12-16.0')
UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36'

# Parcel attributes we may use. Owner and mailing fields are never read into the order data.
PARCEL_FIELDS = ['PROP_ID', 'GEO_ID', 'LEGAL_AREA', 'LGL_AREA_UNIT', 'GIS_AREA', 'GIS_AREA_UNIT', 'LEGAL_DESC',
                 'STAT_LAND_USE', 'LOC_LAND_USE', 'LAND_VALUE', 'IMP_VALUE', 'MKT_VALUE', 'SITUS_ADDR', 'SITUS_STRE',
                 'SITUS_ST_1', 'SITUS_ST_2', 'SITUS_CITY', 'SITUS_ZIP', 'SOURCE', 'DATE_ACQ', 'FIPS', 'COUNTY', 'TAX_YEAR', 'YEAR_BUILT']

# Imagery collections tried in this order (finest first); NAIP 2022 (60 cm, statewide) is the fallback.
IMAGERY = ['etcog-2024-nc-6in', 'capcog-2022-nccir-12in', 'stratmap-2021-nccir-6in-12in-caparea-brazos-kerr',
           'stratmap-2020-nccir-3in-6in-12in-caparea-mclennan', 'naip-2022-nccir-60cm']
NAIP = 'naip-2022-nccir-60cm'


def log(*a):
    print('[fetch]', *a, flush=True)


def curl(url, out=None, tries=4, timeout=120, method='GET', data=None, headers=()):
    """curl through the sandbox proxy; retries on dropped tunnels. Returns text (or the path for out=)."""
    cmd = ['curl', '-s', '-f', '-L', '-m', str(timeout), '-A', UA]
    for h in headers:
        cmd += ['-H', h]
    if method == 'POST':
        cmd += ['-X', 'POST', '--data-binary', '@-']
    if out:
        cmd += ['-o', out]
    cmd.append(url)
    last = None
    for i in range(tries):
        r = subprocess.run(cmd, input=data, capture_output=True, text=not out or data is not None)
        if r.returncode == 0:
            return out if out else r.stdout
        last = r.returncode
        time.sleep(2 + 3 * i)
    raise RuntimeError(f'download failed ({last}): {url}')


def s3_list(base, prefix, delimiter=None):
    """All keys (and sizes) under a prefix of a public bucket, paginated."""
    keys, tok = [], None
    while True:
        q = {'list-type': '2', 'prefix': prefix, 'max-keys': '1000'}
        if delimiter:
            q['delimiter'] = delimiter
        if tok:
            q['continuation-token'] = tok
        x = curl(f'{base}/?' + urllib.parse.urlencode(q))
        if delimiter:
            keys += re.findall(r'<Prefix>([^<]+)</Prefix>', x)[1:]
        else:
            keys += [(k, int(s)) for k, s in re.findall(r'<Key>([^<]+)</Key>.*?<Size>(\d+)</Size>', x)]
        m = re.search(r'<NextContinuationToken>([^<]+)<', x)
        if not m:
            return keys
        tok = m.group(1)


def cached_json(name, fn, max_age_h=24 * 30):
    p = os.path.join(CACHE, name)
    if os.path.exists(p) and time.time() - os.path.getmtime(p) < max_age_h * 3600:
        return json.load(open(p))
    v = fn()
    json.dump(v, open(p, 'w'))
    return v


# ---------------------------------------------------------------- parcels
def counties():
    """FIPS -> county slug, from the TxGIO 2025 listing (2026 files carry no names). 253 of 254 counties."""
    def build():
        out = {}
        for k, _ in s3_list(TX, 'LCD/collection/stratmap-2025-land-parcels/items/fgdb/'):
            m = re.search(r'parcels-(.+)_(48\d{3})_fgdb', k)
            if m:
                out[m.group(2)] = m.group(1)
        return out
    return cached_json('tx_counties.json', build)


def county_of_point(lon, lat):
    g = gpd.read_file(os.path.join(HERE, 'tx_counties.gpkg'))
    hit = g[g.contains(Point(lon, lat))]
    if not len(hit):
        raise SystemExit(f'point {lat},{lon} is not inside a Texas county with parcel data')
    return str(hit.iloc[0].TileID)


def county_fips(name_or_fips):
    c = counties()
    s = str(name_or_fips).strip().lower().replace(' county', '').replace(' ', '-')
    if re.fullmatch(r'48\d{3}', s):
        return s
    if re.fullmatch(r'\d{1,3}', s):
        return f'48{int(s):03d}'
    for f, n in c.items():
        if n == s:
            return f
    raise SystemExit(f'unknown Texas county "{name_or_fips}" (or no TxGIO parcel data: Donley County 48129 is missing)')


def parcel_layer(fips):
    """Local copy of the county's StratMap parcel geodatabase (2026, else 2025)."""
    d = os.path.join(CACHE, 'parcels', fips)
    gdbs = glob.glob(os.path.join(d, '**', '*.gdb'), recursive=True)
    if gdbs:
        return gdbs[0], open(os.path.join(d, 'year')).read()
    os.makedirs(d, exist_ok=True)
    name = counties().get(fips, '')
    for year, key in [('2026', f'stratmap-2026-land-parcels/items/fgdb/stratmap-2026-land-parcels_{fips}_fgdb.zip'),
                      ('2025', f'stratmap-2025-land-parcels/items/fgdb/stratmap-2025-land-parcels-{name}_{fips}_fgdb.zip')]:
        z = os.path.join(d, 'p.zip')
        try:
            curl(f'{TX}/LCD/collection/{key}', z, timeout=900)
        except RuntimeError:
            continue
        zipfile.ZipFile(z).extractall(d)
        os.remove(z)
        open(os.path.join(d, 'year'), 'w').write(year)
        return glob.glob(os.path.join(d, '**', '*.gdb'), recursive=True)[0], year
    raise SystemExit(f'no parcel file for county {fips}')


def join_parcels(parts):
    """Several cadastral parcels sold as one tract: one outline, the deeded acres added up; parcels apart are refused."""
    d = parts[0].copy()
    # a gap of under a metre between two mapped outlines is a drawing difference, not land
    g = gpd.GeoSeries([p.geometry.iloc[0].buffer(5e-6) for p in parts], crs=parts[0].crs).union_all().buffer(-5e-6)
    # a sliver narrower than about 4 m in the county's drawing would show as a loose line
    g = g.buffer(-2e-5, join_style='mitre').buffer(2e-5, join_style='mitre')
    if g.geom_type != 'Polygon':
        raise SystemExit('these parcels do not touch each other')
    d['geometry'] = [g]
    d['PROP_ID'] = '+'.join(str(p.PROP_ID.iloc[0]) for p in parts)
    if 'LEGAL_AREA' in d:
        d['LEGAL_AREA'] = str(round(sum(float(p.LEGAL_AREA.iloc[0]) for p in parts), 2))
    return d


def find_parcel(prop_id=None, fips=None, lon=None, lat=None):
    if prop_id is not None and '+' in str(prop_id):
        found = [find_parcel(prop_id=i, fips=fips) for i in str(prop_id).split('+')]
        return join_parcels([f[0] for f in found]), found[0][1]
    if fips is None:
        fips = county_of_point(lon, lat)
    gdb, year = parcel_layer(fips)
    import pyogrio
    cols = [c for c in PARCEL_FIELDS if c in pyogrio.read_info(gdb)['fields']]
    if prop_id is not None:
        df = pyogrio.read_dataframe(gdb, columns=cols, where=f"PROP_ID = '{prop_id}'")
        if not len(df):
            df = pyogrio.read_dataframe(gdb, columns=cols, where=f"GEO_ID = '{prop_id}'")
    else:
        pt = gpd.GeoSeries([Point(lon, lat)], crs=4326)
        info = pyogrio.read_info(gdb)
        p = pt.to_crs(info['crs']).iloc[0]
        df = pyogrio.read_dataframe(gdb, columns=cols, bbox=(p.x - 1e-3, p.y - 1e-3, p.x + 1e-3, p.y + 1e-3))
        df = df[df.contains(p)]
    if not len(df):
        raise SystemExit(f'parcel {prop_id or (lat, lon)} not found in county {fips}')
    if len(df) > 1:
        df = df.iloc[[df.geometry.area.argmax()]]
    df = df.to_crs(4326)
    df['PARCEL_YEAR'] = year
    return df, fips


def neighbours(fips, poly_ll, epsg, prop_id, around_m=60):
    """The outlines of the other parcels around one (metres, epsg): what lies between a lot and a road. Shapes only."""
    import pyogrio
    gdb, _ = parcel_layer(fips)
    crs = pyogrio.read_info(gdb)['crs']
    box_ = gpd.GeoSeries([poly_ll], crs=4326).to_crs(epsg).buffer(around_m).to_crs(crs).total_bounds
    df = pyogrio.read_dataframe(gdb, columns=['PROP_ID'], bbox=tuple(box_)).to_crs(epsg)
    return [g.buffer(0) for g, p in zip(df.geometry, df.PROP_ID) if g is not None and str(p) != str(prop_id)]


def utm_epsg(lon):
    return 26900 + int((lon + 180) // 6) + 1  # NAD83 / UTM zone N


# ---------------------------------------------------------------- imagery
def imagery_index(coll):
    d = os.path.join(CACHE, 'imgidx', coll)
    shp = glob.glob(os.path.join(d, '*.shp'))
    if not shp:
        os.makedirs(d, exist_ok=True)
        z = os.path.join(d, 'i.zip')
        try:
            curl(f'{TX}/LCD/collection/{coll}/assets/index/{coll}_index.zip', z)
        except RuntimeError:
            return None
        zipfile.ZipFile(z).extractall(d)
        os.remove(z)
        shp = glob.glob(os.path.join(d, '**', '*.shp'), recursive=True)
    if not shp:
        return None
    return gpd.read_file(shp[0])


def imagery_keys(coll):
    return cached_json(f'keys_{coll}.json', lambda: [k for k, s in s3_list(TX, f'LCD/collection/{coll}/items/') if k.endswith('.jp2')])


def plan_imagery(lon, lat, inner_half, outer_half):
    """Pick the finest collection that fully covers the inner box; NAIP 2022 for whatever else is needed."""
    epsg = utm_epsg(lon)
    c = gpd.GeoSeries([Point(lon, lat)], crs=4326).to_crs(epsg).iloc[0]
    inner = box(c.x - inner_half, c.y - inner_half, c.x + inner_half, c.y + inner_half)
    outer = box(c.x - outer_half, c.y - outer_half, c.x + outer_half, c.y + outer_half)
    plan = {}
    for coll in IMAGERY:
        idx = imagery_index(coll)
        if idx is None:
            continue
        idx = idx.to_crs(epsg)
        if not idx.union_all().buffer(1).contains(inner):
            continue
        sel = idx[idx.intersects(outer)]
        covers_outer = sel.union_all().buffer(1).contains(outer)
        plan = {'fine': coll, 'fine_tiles': tile_files(coll, sel), 'fine_covers_outer': bool(covers_outer)}
        if not covers_outer and coll != NAIP:
            n = imagery_index(NAIP).to_crs(epsg)
            plan['outer'] = NAIP
            plan['outer_tiles'] = tile_files(NAIP, n[n.intersects(outer)])
            # fine tiles only where needed for the two near levels
            plan['fine_tiles'] = tile_files(coll, idx[idx.intersects(inner.buffer(inner_half * 1.5))])
        break
    if not plan:
        raise SystemExit('no imagery collection covers this parcel')
    meta = {'fine': plan['fine'], 'outer': plan.get('outer', plan['fine'])}
    return plan, meta


def tile_files(coll, sel):
    keys = imagery_keys(coll)
    out = []
    tid = 'TileID' if 'TileID' in sel.columns else [c for c in sel.columns if c.lower() in ('tileid', 'tile_id', 'tile')][0]
    for t in sel[tid].astype(str):
        ks = [k for k in keys if f'_{t}_' in k or k.endswith(f'_{t}.jp2')]
        # prefer natural colour items over CIR-only ones when both exist
        ks.sort(key=lambda k: ('/cir/' in k, k))
        if ks:
            out.append(ks[0])
    return sorted(set(out))


def download_tiles(keys, dest):
    os.makedirs(dest, exist_ok=True)
    def one(k):
        p = os.path.join(dest, os.path.basename(k))
        if not os.path.exists(p):
            curl(f'{TX}/{k}', p + '.part', timeout=900)
            os.rename(p + '.part', p)
        return p
    with ThreadPoolExecutor(8) as ex:
        return list(ex.map(one, keys))


# ---------------------------------------------------------------- elevation
def lidar_projects():
    """All 3DEP 1 m project folders whose name starts with TX_ (Texas)."""
    return cached_json('tnm_1m_tx_projects.json',
                       lambda: [p for p in s3_list(TNM, 'StagedProducts/Elevation/1m/Projects/TX', '/') if '/TX_' in p])


def lidar_tiles(lon, lat, half):
    """1 m DEM COG URLs covering a box. Tile names follow USGS_1M_<zone>_x<E/10000>y<ceil(N/10000)> (or the older
    USGS_one_meter_x..y..); the project folder is found by listing each Texas project for that name (no TNM API)."""
    zone = int((lon + 180) // 6) + 1
    c = gpd.GeoSeries([Point(lon, lat)], crs=4326).to_crs(26900 + zone).iloc[0]
    names = set()
    for x in (c.x - half, c.x + half):
        for y in (c.y - half, c.y + half):
            names.add((int(x // 10000), int(math.ceil(y / 10000))))
    projs = lidar_projects()
    found = {}
    def look(arg):
        p, (tx, ty) = arg
        out = []
        for pref in (f'USGS_1M_{zone}_x{tx}y{ty}', f'USGS_one_meter_x{tx}y{ty}'):
            x = curl(f'{TNM}/?list-type=2&prefix={urllib.parse.quote(p + "TIFF/" + pref)}')
            out += [k for k in re.findall(r'<Key>([^<]+\.tif)</Key>', x)]
        return (tx, ty), out
    with ThreadPoolExecutor(16) as ex:
        for t, ks in ex.map(look, [(p, n) for n in names for p in projs]):
            found.setdefault(t, []).extend(ks)
    # newest project first (year in the folder name)
    yr = lambda k: max([int(y) for y in re.findall(r'(20\d\d)', k)] or [0])
    urls = []
    for t in sorted(found):
        for k in sorted(found[t], key=yr, reverse=True):
            urls.append(f'/vsicurl/{TNM}/{k}')
    return urls, zone


def dem13_tiles(lon0, lat0, lon1, lat1):
    out = []
    for la in range(int(math.ceil(lat0)), int(math.ceil(lat1)) + 1):
        for lo in range(int(math.ceil(-lon1)), int(math.ceil(-lon0)) + 1):
            out.append(f'/vsicurl/{TNM}/StagedProducts/Elevation/13/TIFF/current/n{la:02d}w{lo:03d}/USGS_13_n{la:02d}w{lo:03d}.tif')
    return out


# ---------------------------------------------------------------- Overture (roads, places, water, towns)
def _ovt_fs():
    import fsspec
    ctx = ssl.create_default_context(cafile=os.environ.get('SSL_CERT_FILE', '/root/.ccr/ca-bundle.crt')) \
        if os.path.exists('/root/.ccr/ca-bundle.crt') else None
    return fsspec.filesystem('https', client_kwargs={'trust_env': True}, ssl=ctx) if ctx else fsspec.filesystem('https')


def overture(theme, typ, bbox, columns=None):
    """Rows of an Overture theme/type inside bbox (lon0, lat0, lon1, lat1), read with HTTP range requests and
    row-group bbox statistics (no DuckDB extensions needed)."""
    import pyarrow.parquet as pq
    keys = cached_json(f'ovt_{OVT_RELEASE}_{theme}_{typ}.json',
                       lambda: [k for k, s in s3_list(OVT, f'release/{OVT_RELEASE}/theme={theme}/type={typ}/') if k.endswith('.parquet')])
    fs = _ovt_fs()
    x0, y0, x1, y1 = bbox

    def one(k):
        out = []
        for attempt in range(3):
            try:
                with fs.open(f'{OVT}/{k}', 'rb', block_size=2 ** 20) as f:
                    p = pq.ParquetFile(f)
                    md = p.metadata
                    cols = {md.schema.column(i).path: i for i in range(md.num_columns)}
                    for g in range(md.num_row_groups):
                        rg = md.row_group(g)
                        try:
                            st = lambda c: rg.column(cols[c]).statistics
                            if st('bbox.xmin').min > x1 or st('bbox.xmax').max < x0 or st('bbox.ymin').min > y1 or st('bbox.ymax').max < y0:
                                continue
                        except Exception:
                            pass
                        t = p.read_row_group(g, columns=columns).to_pandas()
                        b = pd.json_normalize(t['bbox'])
                        m = ((b.xmax >= x0) & (b.xmin <= x1) & (b.ymax >= y0) & (b.ymin <= y1)).values
                        if m.any():
                            out.append(t[m])
                return out
            except Exception as e:
                if attempt == 2:
                    raise
                time.sleep(3)
    with ThreadPoolExecutor(8) as ex:
        parts = [r for x in ex.map(one, keys) for r in x]
    if not parts:
        return gpd.GeoDataFrame(geometry=[], crs=4326)
    import shapely
    df = pd.concat(parts, ignore_index=True)
    df['geometry'] = shapely.from_wkb(df['geometry'])
    return gpd.GeoDataFrame(df, geometry='geometry', crs=4326)


def name_of(x):
    return x.get('primary') if isinstance(x, dict) else None


# ---------------------------------------------------------------- facts
def fema(poly_ll):
    """Flood zones from FEMA NFHL (layer 28 zones, layer 3 panels). 'No panel' means FEMA has no digital map here."""
    B = 'https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer'
    rings = [[list(c) for c in poly_ll.exterior.coords]]
    geom = json.dumps({'rings': rings, 'spatialReference': {'wkid': 4326}})
    def q(layer, fields, geomret):
        u = f'{B}/{layer}/query?' + urllib.parse.urlencode(dict(geometry=geom, geometryType='esriGeometryPolygon', inSR=4326,
            spatialRel='esriSpatialRelIntersects', outFields=fields, returnGeometry=str(geomret).lower(), outSR=4326, f='geojson' if geomret else 'json'))
        for i in range(4):
            try:
                return json.loads(curl(u, timeout=90))
            except Exception:
                time.sleep(4)
        return None
    pan = q(3, 'FIRM_PAN,EFF_DATE,PANEL_TYP', False)
    if pan is None:
        return {'status': 'error', 'note': 'FEMA NFHL did not answer'}
    panels = [f['attributes'] for f in pan.get('features', [])]
    if not panels:
        return {'status': 'unmapped', 'note': 'No effective digital FEMA flood map (NFHL) covers this parcel. Not mapped is not the same as no risk.'}
    z = q(28, 'FLD_ZONE,ZONE_SUBTY,SFHA_TF', True) or {}
    shares = {}
    tot = poly_ll.area
    sfha_parts = []
    for f in z.get('features', []):
        try:
            part = shape(f['geometry']).intersection(poly_ll)
            a = part.area / tot
        except Exception:
            continue
        p = f['properties']
        key = p.get('FLD_ZONE') + (' (floodway)' if 'FLOODWAY' in str(p.get('ZONE_SUBTY') or '') else '')
        shares[key] = shares.get(key, 0) + a
        if key.startswith(('A', 'V')) and not part.is_empty:
            sfha_parts.append(part)
    covered = sum(shares.values())
    if covered < 0.02:
        # a panel of a neighbouring study touches the parcel, but no flood zone polygon covers it
        return {'status': 'unmapped', 'panels_near': [p.get('FIRM_PAN') for p in panels],
                'note': 'No FEMA flood zone polygon covers this parcel (NFHL). Not mapped is not the same as no risk.'}
    sfha = sum(v for k, v in shares.items() if k.startswith(('A', 'V')))
    return {'status': 'mapped', 'covered_share': round(covered, 3), 'panels': [p.get('FIRM_PAN') for p in panels], 'zones': {k: round(v, 3) for k, v in shares.items()},
            'sfha_share': round(sfha, 3),
            # the high-risk part of the lot as a shape (lon/lat): the film tints it on the land; make_order takes it out of facts.json
            '_sfha_geom': mapping(shapely.ops.unary_union(sfha_parts)) if sfha_parts else None}


def soils(poly_ll):
    wkt = poly_ll.wkt
    def sda(q):
        body = json.dumps({'query': q, 'format': 'JSON+COLUMNNAME'})
        for i in range(3):
            try:
                t = curl('https://sdmdataaccess.sc.egov.usda.gov/Tabular/post.rest', method='POST', data=body,
                         headers=['Content-Type: application/json'], timeout=120)
                return json.loads(t).get('Table', [])
            except Exception:
                time.sleep(4)
        return None
    mu = sda(f"""SELECT mu.mukey, mu.muname, SUM(m.mupolygongeo.STIntersection(geometry::STGeomFromText('{wkt}',4326)).MakeValid().STArea()) AS a
FROM SDA_Get_Mupolygonkey_from_intersection_with_WktWgs84('{wkt}') k JOIN mupolygon m ON m.mupolygonkey=k.mupolygonkey
JOIN mapunit mu ON mu.mukey=m.mukey GROUP BY mu.mukey, mu.muname""")
    if not mu or len(mu) < 2:
        return {'status': 'missing'}
    rows = mu[1:]
    tot = sum(float(r[2]) for r in rows) or 1
    units = sorted([[r[1], float(r[2]) / tot, r[0]] for r in rows], key=lambda x: -x[1])
    keys = ','.join(f"'{u[2]}'" for u in units)
    it = sda(f"""SELECT c.mukey, c.comppct_r, i.interphrc FROM component c JOIN cointerp i ON i.cokey=c.cokey
WHERE c.mukey IN ({keys}) AND i.mrulename='ENG - Septic Tank Absorption Fields' AND i.ruledepth=0 AND c.majcompflag='Yes'""") or []
    rs = sda(f"""SELECT c.mukey, c.compname, (SELECT MIN(resdept_r) FROM corestrictions cr WHERE cr.cokey=c.cokey AND cr.reskind LIKE '%bedrock%') FROM component c
WHERE c.mukey IN ({keys}) AND c.majcompflag='Yes'""") or []
    share = {u[2]: u[1] for u in units}
    order = {'Not limited': 0, 'Somewhat limited': 1, 'Very limited': 2}
    w = {}
    for r in it[1:]:
        k = r[2]
        if k in order:
            w[k] = w.get(k, 0) + share.get(r[0], 0) * float(r[1] or 0) / 100
    septic = max(w, key=w.get) if w else None
    # depth to bedrock of the soil components (rock outcrop itself is bare rock, said separately)
    rock = [int(round(float(r[2]) / 2.54)) for r in rs[1:] if r[2] not in (None, '') and 'rock outcrop' not in str(r[1]).lower()]
    outcrop = any('rock outcrop' in str(r[1]).lower() for r in rs[1:])
    return {'status': 'ok', 'units': [[u[0], round(float(u[1]), 2)] for u in units[:4]], 'septic': septic,
            'septic_share': {k: round(float(v), 2) for k, v in w.items()}, 'bedrock_in': [min(rock), max(rock)] if rock else None,
            'rock_outcrop': outcrop}


def tax_rates(fips):
    """2025 rates from the Texas Comptroller sheets (county + every ISD that taxes in the county)."""
    d = os.path.join(CACHE, 'tax')
    os.makedirs(d, exist_ok=True)
    out = {}
    for k in ('county', 'school-district'):
        p = os.path.join(d, f'2025-{k}.xlsx')
        if not os.path.exists(p):
            curl(f'https://comptroller.texas.gov/taxes/property-tax/docs/2025-{k}-rates-levies.xlsx', p)
        x = pd.read_excel(p, header=None)
        cn = int(fips[2:]) // 2 + 1  # comptroller county number (alphabetical 1..254) = (FIPS+1)/2
        rows = x[pd.to_numeric(x[0], errors='coerce') == cn]
        out[k] = rows
    def total(row):
        nums = [v for v in row.tolist() if isinstance(v, (int, float)) and not pd.isna(v) and 0 < v < 3]
        return nums[-1] if nums else None  # last rate column = adopted total rate
    c = out['county']
    county_rate = total(c.iloc[0]) if len(c) else None
    isd = [(str(r[5]).strip(), total(r)) for _, r in out['school-district'].iterrows()]
    isd = [i for i in isd if i[1]]
    return {'year': 2025, 'county_rate': county_rate, 'isd': isd}


def pick_town(div):
    """The town named in the title: the nearest US city or town (or place of 400+ people); with none in reach, the
    nearest US village. Never a place across the border, never a hamlet."""
    if 'country' in div.columns:
        div = div[div['country'] == 'US']
    if not len(div):
        return None
    pop = pd.to_numeric(div['population'], errors='coerce').fillna(0) if 'population' in div.columns else 0
    towns = div[(pop >= 400) | div['class'].isin(['city', 'town'])].sort_values('dist')
    if not len(towns):
        towns = div[div['class'] == 'village'].sort_values('dist')
    return towns.iloc[0] if len(towns) else None


def town_of(div, areas, lot):
    """(the town to name, is the lot in it?). A lot inside a town's outline belongs to that town, also when another town's
    centre is nearer. None = the town has no outline in the data (a place without its own government), so not known."""
    t = pick_town(div)
    A = areas[areas.subtype == 'locality'] if len(areas) else areas
    for _, a in A.iterrows():
        if a.geometry.intersection(lot).area >= 0.5 * lot.area:
            own = div[div['name'] == a['name']].sort_values('dist')
            if len(own):
                return own.iloc[0], True
    if t is None:
        return None, None
    return t, False if (A['name'] == t['name']).any() else None


def nearest_things(lon, lat, poly_utm, epsg):
    """Towns (with road distance), schools, water and the access road from Overture."""
    d = 0.35
    res = {}
    try:
        div = overture('divisions', 'division', (lon - d, lat - d, lon + d, lat + d), columns=['names', 'subtype', 'class', 'country', 'population', 'geometry', 'bbox'])
        div = div[(div.subtype == 'locality')].copy()
        div['name'] = div.names.apply(name_of)
        div = div.to_crs(epsg)
        div['dist'] = div.distance(poly_utm.centroid)
        try:
            ar = overture('divisions', 'division_area', (lon - d, lat - d, lon + d, lat + d), columns=['names', 'subtype', 'geometry', 'bbox'])
            ar = ar[ar.subtype == 'locality'].to_crs(epsg); ar['name'] = ar.names.apply(name_of)
        except Exception as e:
            log('town outlines failed', e); ar = div.iloc[:0]
        t, inside = town_of(div, ar, poly_utm)
        res['town'] = {'inside': inside, 'name': t['name'], 'straight_mi': round(float(t.dist) / 1609.34, 1),
                       'xy': [float(t.geometry.x), float(t.geometry.y)]} if t is not None else None
    except Exception as e:
        res['town'] = None
        log('towns failed', e)
    try:
        pl = overture('places', 'place', (lon - 0.25, lat - 0.25, lon + 0.25, lat + 0.25), columns=['names', 'basic_category', 'confidence', 'operating_status', 'geometry', 'bbox'])
        pl = pl[(pl.confidence > 0.6) & (pl.operating_status.fillna('open') == 'open')].to_crs(epsg)
        pl['name'] = pl.names.apply(name_of)
        pl['mi'] = pl.distance(poly_utm) / 1609.34
        if res.get('town'):                 # is the town's point its center? shops and offices stand around a real one
            res['town']['central'] = bool((pl.distance(Point(res['town']['xy'])) < 400).sum() >= 20)
        cat = pl.basic_category.fillna('')
        sc = pl[cat.isin(['elementary_school', 'middle_school', 'high_school', 'school'])].sort_values('mi')
        res['schools'] = [[r['name'], round(float(r.mi), 1)] for _, r in sc.head(3).iterrows()]
        gr = pl[cat.isin(['grocery_store', 'supermarket'])].sort_values('mi')
        res['grocery'] = [gr.iloc[0]['name'], round(float(gr.iloc[0].mi), 1)] if len(gr) else None
    except Exception as e:
        log('places failed', e)
        res['schools'] = []
        if res.get('town'):
            res['town'].setdefault('central', False)
    try:
        w = overture('base', 'water', (lon - 0.05, lat - 0.05, lon + 0.05, lat + 0.05), columns=['names', 'subtype', 'class', 'geometry', 'bbox']).to_crs(epsg)
        w['name'] = w.names.apply(name_of)
        w['mi'] = w.distance(poly_utm) / 1609.34
        w = w.sort_values('mi')
        named = w[w.name.notna()]
        res['water'] = {'nearest': [w.iloc[0].subtype, round(float(w.iloc[0].mi), 2)] if len(w) else None,
                        'named': [named.iloc[0]['name'], named.iloc[0].subtype, round(float(named.iloc[0].mi), 2)] if len(named) else None}
    except Exception as e:
        log('water failed', e)
        res['water'] = None
    return res


def buildings_near(lon, lat, poly_utm, epsg, reach_m=200):
    """How many building footprints (Overture) stand on the parcel or within reach_m of its outline. Film look v2
    films built-up ground only from high and steep. None when the data could not be read."""
    d = (reach_m + poly_utm.minimum_rotated_rectangle.length / 2) / 90000
    try:
        b = overture('buildings', 'building', (lon - d, lat - d, lon + d, lat + d), columns=['id', 'bbox', 'geometry'])
        if not len(b):
            return 0
        return int((b.to_crs(epsg).distance(poly_utm) <= reach_m).sum())
    except Exception as e:
        log('buildings failed', e)
        return None


def roads_near(lon, lat, epsg, half_deg=0.012):
    r = overture('transportation', 'segment', (lon - half_deg, lat - half_deg, lon + half_deg, lat + half_deg),
                 columns=['names', 'subtype', 'class', 'geometry', 'bbox', 'id', 'connectors'])
    r = r[r.subtype == 'road'].copy()
    r['name'] = r.names.apply(name_of)
    return r.to_crs(epsg)


def drive_distance(lon, lat, town_xy, epsg, poly_utm):
    """Shortest road path (Overture segments + connectors) from the parcel's nearest road to the town."""
    import networkx as nx
    from shapely.geometry import Point as P
    tx, ty = town_xy
    t_ll = gpd.GeoSeries([P(tx, ty)], crs=epsg).to_crs(4326).iloc[0]
    x0, x1 = sorted([lon, t_ll.x]); y0, y1 = sorted([lat, t_ll.y])
    pad = 0.03
    seg = overture('transportation', 'segment', (x0 - pad, y0 - pad, x1 + pad, y1 + pad),
                   columns=['subtype', 'class', 'geometry', 'bbox', 'connectors'])
    seg = seg[seg.subtype == 'road']
    seg = seg[~seg['class'].isin(['footway', 'cycleway', 'path', 'steps', 'pedestrian', 'bridleway'])].to_crs(epsg)
    G = nx.Graph()
    pos = {}
    for g, cons in zip(seg.geometry, seg.connectors):
        if cons is None or len(cons) < 2:
            continue
        L = g.length
        cs = sorted([(c['at'], c['connector_id']) for c in cons])
        for (a1, c1), (a2, c2) in zip(cs[:-1], cs[1:]):
            G.add_edge(c1, c2, w=max((a2 - a1) * L, 0.1))
        for a, c in cs:
            if c not in pos:
                p = g.interpolate(a, normalized=True); pos[c] = (p.x, p.y)
    if not pos:
        return None
    ids = list(pos); xy = np.array([pos[i] for i in ids])
    from shapely.geometry import Point as P2
    start = ids[int(np.argmin([poly_utm.exterior.distance(P2(*p)) for p in xy]))]
    end = ids[int(np.argmin(((xy - np.array(town_xy)) ** 2).sum(1)))]
    try:
        L = nx.shortest_path_length(G, start, end, weight='w')
    except Exception:
        return None
    return round(L / 1609.34, 1)
