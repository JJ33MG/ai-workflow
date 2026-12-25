#!/usr/bin/env python3
"""PlotFlight in Flanders (Belgium): one parcel from the region's own open data.

  python3 be_order.py --capakey 45027A0035/00A000 --out out/be_zwalm_meadow/           # scene + dossier + sheet (no film)
  python3 be_order.py --lat 50.8836 --lon 3.7265 --out out/be_x/                        # the parcel under a point
  python3 be_order.py --capakey <key> --out out/be_home_<town>/ --public-sample         # a home we publish: no street, number, key
  python3 be_order.py --capakey <key> --out out/be_zwalm_meadow/ --film                 # the full order through make_order.py

Without --film it builds and KEEPS the 3D scene ($PF_CACHE/work/<out dir name>/build, the folder hero_photo.py and
make_order.py --reuse read), gathers the dossier (be_flanders.py) and writes facts.json, overlay.json, sheet_view.jpg
and property_sheet.pdf into --out. A scene that exists is reused; --rebuild downloads again, --refresh-facts asks the
services again.

--film does not copy the film code: it runs make_order.main() on the kept scene with the Texas lookups and texts
replaced by the Flemish ones (see film()), so the film always has the current look, cards layout, audio, copies and QA.
test_be_flanders.py fails when make_order.py no longer has a function this relies on.
"""
import argparse, inspect, json, math, os, shutil, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import be_flanders as be

CACHE = os.environ.get('PF_CACHE', '/tmp/pf_cache')
FETCH_HOOKS = ('county_fips', 'find_parcel', 'utm_epsg', 'plan_imagery', 'download_tiles', 'lidar_tiles', 'dem13_tiles', 'CACHE')
ORDER_HOOKS = ('gather_facts', 'make_cards', 'overlay', 'sheet_rows', 'is_home', 'sample_leaks', 'run', 'main', 'SRC_M', 'simplify_ring', 'subprocess')
FILM_HOOKS = ('moments', 'credits', 'built_up', 'is_home', 'fact_check', 'build', 'film_issues', 'SHOT_OF', 'DROP_ORDER')
MAIN_NEEDS = ('--reuse', 'make_sheet.py', "'qa.py'", 'subprocess.run(', 'fetch.find_parcel', 'fetch.plan_imagery', 'gather_facts(', 'sheet_rows(f)', 'sample_leaks(ov, f)')


def film_v2_module():
    """The edited film's rules (film_v2.py, look v2), or None on a checkout that only has the old six-card film."""
    try:
        import film_v2
        return film_v2
    except ImportError:
        return None


def missing_hooks():
    """Names be_order.py --film replaces in make_order.py / fetch.py / film_v2.py that are no longer there."""
    import fetch, make_order
    miss = [f'fetch.{n}' for n in FETCH_HOOKS if not hasattr(fetch, n)] + [f'make_order.{n}' for n in ORDER_HOOKS if not hasattr(make_order, n)]
    if hasattr(make_order, 'main'):
        src = inspect.getsource(make_order.main)
        miss += [f'make_order.main uses {s}' for s in MAIN_NEEDS if s not in src]
        v2 = film_v2_module()
        if v2 is not None:
            miss += [f'film_v2.{n}' for n in FILM_HOOKS if not hasattr(v2, n)]
            miss += [f'make_order.main uses {s}' for s in ('film_v2.build(', "f.pop('_geo'") if s not in src]
    return miss


def use_flemish_film(v2):
    """Puts the Flemish texts in the place of the Texas ones in film_v2 (this process only): the moments, the credits,
    what counts as built-up and as a home, the check of each figure against facts.json, and where our three extra
    moments sit."""
    v2.moments, v2.credits, v2.built_up, v2.is_home, v2.fact_check = be.moments, be.credits_v2, be.built_up, be.is_home, be.fact_check
    v2.SHOT_OF.update(be.V2_SHOTS)
    v2.DROP_ORDER[:] = be.V2_DROP


def local_geo(work, sc):
    """What the film draws on the land, in the scene's local metres: the frontage edge kept in work/geo.json."""
    gj = os.path.join(work, 'geo.json')
    if not os.path.exists(gj):
        return {}
    from pyproj import Transformer
    t = Transformer.from_crs(4326, sc['epsg'], always_xy=True)
    cx, cy = sc['center_utm']
    lines = []
    for ln in json.load(open(gj)).get('frontage') or []:
        pts = [t.transform(x, y) for x, y in ln]
        lines.append([[round(x - cx, 1), round(y - cy, 1)] for x, y in pts])
    return {'frontage': lines} if lines else {}


def film_overlay(f, sc, geo, public_sample):
    """overlay.json as the film will draw it: the v2 edit when film_v2.py is there (checked against its own rules and
    the privacy rule, without rendering anything), else the six cards."""
    v2 = film_v2_module()
    if v2 is None:
        return be.overlay(f, be.make_cards(f, public_sample), public_sample)
    use_flemish_film(v2)
    ov = v2.build(f, sc, dict(geo, flood_mask=False), public_sample)
    bad = v2.film_issues(ov, f) + (be.sample_leaks(ov, f) if public_sample else [])
    if bad:
        raise SystemExit('film rules broken: ' + '; '.join(bad))
    return ov


def paths(out):
    slug = os.path.basename(os.path.abspath(out).rstrip('/'))
    work = os.path.join(CACHE, 'work', slug)
    return slug, work, os.path.join(work, 'raw'), os.path.join(work, 'build')


def poly_wgs(poly):
    from pyproj import Transformer
    from shapely.geometry import Polygon
    t = Transformer.from_crs(be.EPSG_L72, 4326, always_xy=True)
    return Polygon([t.transform(x, y) for x, y in poly.exterior.coords])


def build_scene(key, out, rebuild=False, keep_raw=False):
    """Photo + height -> prep.py -> the kept scene. Returns scene.json."""
    from shapely.geometry import mapping, Polygon
    slug, work, raw, build = paths(out)
    scj = os.path.join(build, 'scene.json')
    if os.path.exists(os.path.join(build, 'mesh.bin')) and os.path.exists(scj) and not rebuild:
        print('== scene: kept one reused', build)
        return json.load(open(scj))
    P = be.parcel_by_capakey(key)
    poly = P['geom'] if P['geom'].geom_type == 'Polygon' else max(P['geom'].geoms, key=lambda g: g.area)
    poly = Polygon(poly.exterior)
    c = poly.centroid
    rp = max(math.hypot(x - c.x, y - c.y) for x, y in poly.exterior.coords)
    print(f"== parcel {key}: {P['municipality']}, {poly.area:,.0f} m², radius {rp:.0f} m")
    free = shutil.disk_usage(CACHE if os.path.exists(CACHE) else '/tmp').free / 1e9
    if free < 2.5:
        raise SystemExit(f'only {free:.1f} GB free under {CACHE}: a scene needs about 1.5 GB while it is built')
    if rebuild:
        shutil.rmtree(work, ignore_errors=True)
    os.makedirs(raw, exist_ok=True); os.makedirs(build, exist_ok=True)
    plan = be.download_plan(c.x, c.y, rp)
    print('== photo and height (Digitaal Vlaanderen)')
    be.fetch_ortho(plan, raw)
    lidar, far = be.fetch_dem(c.x, c.y, plan, raw)
    order = {'poly_ll': mapping(poly_wgs(poly)), 'epsg': be.EPSG_UTM, 'lidar': lidar, 'dem13': far, 'mode': 'full', 'country': 'BE', 'capakey': key}
    json.dump(order, open(os.path.join(work, 'order.json'), 'w'))
    print('== prep')
    r = subprocess.run([sys.executable, os.path.join(HERE, 'prep.py'), os.path.join(work, 'order.json'), raw, build])
    if r.returncode:
        raise SystemExit('prep.py failed')
    sc = json.load(open(scj))
    import make_order                       # only for the outline simplifier the shader needs
    simp = make_order.simplify_ring(Polygon([(x, y) for x, y in sc['poly']]))
    sc['poly_shader'] = [list(p) for p in simp.exterior.coords]
    sc['imagery'] = {'fine': be.ORTHO['key'], 'outer': be.ORTHO['key'], 'label': be.ORTHO['label']}
    sc['country'] = 'BE'
    json.dump(sc, open(scj, 'w'))
    if not keep_raw:
        shutil.rmtree(raw, ignore_errors=True)          # ~0.5 GB of downloads; the built scene is all a still or the film needs
    return sc


def dossier(key, out, sc, public_sample=False, refresh=False):
    slug, work, raw, build = paths(out)
    fj = os.path.join(out, 'facts.json')
    if os.path.exists(fj) and not refresh and json.load(open(fj)).get('capakey') == key:
        f = json.load(open(fj))
        print('== facts: kept ones reused', fj)
    else:
        print('== facts (GRB, VMM, Mercator)')
        f, _, geo = be.gather(key, sc)
        json.dump(be.public_facts(f), open(fj, 'w'), indent=1, ensure_ascii=False, default=str)
        edge = geo.get('frontage_l72')
        lines = []
        if edge is not None and not edge.is_empty:
            from pyproj import Transformer
            from shapely.ops import linemerge
            t = Transformer.from_crs(be.EPSG_L72, 4326, always_xy=True)
            parts = [g for g in getattr(edge, 'geoms', [edge]) if g.geom_type in ('LineString', 'LinearRing') and g.length > 0]
            merged = linemerge(parts) if len(parts) > 1 else parts[0]
            lines = [[list(t.transform(x, y)) for x, y in g.simplify(0.5).coords] for g in getattr(merged, 'geoms', [merged]) if g.length >= 3]
        json.dump({'frontage': lines}, open(os.path.join(work, 'geo.json'), 'w'))
    ov = film_overlay(f, sc, local_geo(work, sc), public_sample)
    for p in (os.path.join(build, 'overlay.json'), os.path.join(out, 'overlay.json')):
        json.dump(ov, open(p, 'w'), indent=1, ensure_ascii=False)
    return f, ov


def sheet(f, out, sc, view_args):
    """The one-page PDF (make_sheet.py). Its picture is a card-free view of the scene with the film's 1.3x relief,
    because make_sheet.py captions it so."""
    slug, work, raw, build = paths(out)
    view = os.path.join(out, 'sheet_view.jpg')
    r = subprocess.run([sys.executable, os.path.join(HERE, 'hero_photo.py'), build, view, '--size', '1920x1080', '--ve', '1.3'] + view_args)
    if r.returncode:
        raise SystemExit('hero_photo.py failed')
    s = dict(be.sheet_meta(f, sc['map_span_m']), hero=view, map=os.path.join(build, 'sheet_map.jpg'), slope=os.path.join(build, 'sheet_slope.png'), rows=be.sheet_rows(f))
    sj = os.path.join(work, 'sheet.json'); json.dump(s, open(sj, 'w'))
    pdf = os.path.join(out, 'property_sheet.pdf')
    r = subprocess.run([sys.executable, os.path.join(HERE, 'make_sheet.py'), sj, pdf])
    if r.returncode:
        raise SystemExit('the sheet does not fit on one page (make_sheet.py): shorten rows in be_flanders.sheet_rows')
    return pdf


def film(key, out, public_sample, look=None):
    """The full order (three videos, copies, teaser, stills, sheet, QA) through make_order.main(), on the kept scene.
    Replaced for this run only: the Texas parcel lookup, imagery plan and elevation lists (the scene is already built,
    --reuse), the UTM zone (fetch.utm_epsg is NAD83, America only), the facts, the film's texts (film_v2 moments and
    credits for look v2, the six cards for v1), the privacy check, the sheet rows, and the sheet's title and
    disclaimer (make_order writes "County, Texas")."""
    import geopandas as gpd
    import fetch, make_order
    miss = missing_hooks()
    if miss:
        raise SystemExit('make_order.py changed, be_order.py --film must follow: ' + ', '.join(miss))
    slug, work, raw, build = paths(out)
    if not os.path.exists(os.path.join(build, 'mesh.bin')):
        raise SystemExit(f'no kept scene in {build}: run be_order.py without --film first')
    f = json.load(open(os.path.join(out, 'facts.json')))
    order = json.load(open(os.path.join(work, 'order.json')))
    sc = json.load(open(os.path.join(build, 'scene.json')))
    geo = local_geo(work, sc)
    from shapely.geometry import shape
    pll = shape(order['poly_ll'])
    fetch.county_fips = lambda c: 'BE'
    fetch.find_parcel = lambda pid, fips, lon, lat: (gpd.GeoDataFrame([{'PROP_ID': key, 'COUNTY': f['municipality']}], geometry=[pll], crs=4326), 'BE')
    fetch.utm_epsg = lambda lon: be.EPSG_UTM
    fetch.plan_imagery = lambda lon, lat, a, b: ({'fine_tiles': [], 'outer_tiles': []}, {'fine': be.ORTHO['key'], 'outer': be.ORTHO['key']})
    fetch.download_tiles = lambda *a, **k: None
    fetch.lidar_tiles = lambda lon, lat, half: (order['lidar'], 31)
    fetch.dem13_tiles = lambda *a: order['dem13']
    make_order.SRC_M[be.ORTHO['key']] = be.ORTHO['res_m']
    make_order.gather_facts = lambda *a, **k: dict(f, _geo=dict(geo))          # main() takes _geo out again before it writes facts.json
    make_order.make_cards = lambda facts, public_sample=False: be.make_cards(facts, public_sample)
    make_order.overlay = lambda facts, cards, public_sample=False: be.overlay(facts, cards, public_sample)
    make_order.sample_leaks = be.sample_leaks
    make_order.sheet_rows = be.sheet_rows
    make_order.is_home = be.is_home
    v2 = film_v2_module()
    if v2 is not None:
        use_flemish_film(v2)
    run0 = make_order.run

    def run(cmd, **kw):
        if any(str(c).endswith('make_sheet.py') for c in cmd):
            sj = cmd[-2]
            s = json.load(open(sj))
            s.update(be.sheet_meta(f, sc['map_span_m']))
            json.dump(s, open(sj, 'w'))
        return run0(cmd, **kw)
    make_order.run = run

    class Sub:
        """make_order starts qa.py as its own process, where the Flemish rules above would be gone: start it through
        `be_order.py --qa` instead, which puts them back before qa.py runs. Everything else is plain subprocess."""
        def __getattr__(self, n):
            return getattr(subprocess, n)

        def run(self, cmd, *a, **k):
            if isinstance(cmd, (list, tuple)) and any(str(c).endswith('qa.py') for c in cmd):
                cmd = [sys.executable, os.path.abspath(__file__), '--qa', cmd[-1], '--out', cmd[-1]]
            return subprocess.run(cmd, *a, **k)
    make_order.subprocess = Sub()
    sys.argv = (['make_order.py', '--prop-id', key, '--county', 'BE', '--out', out, '--reuse', '--keep'] + (['--public-sample'] if public_sample else [])
                + (['--look', look] if look else []))
    make_order.main()


def qa(out):
    """qa.py on a Flemish order: the same rules, with the figures checked against the Flemish facts."""
    import runpy
    v2 = film_v2_module()
    if v2 is not None:
        use_flemish_film(v2)
    sys.argv = ['qa.py', out]
    runpy.run_path(os.path.join(HERE, 'qa.py'), run_name='__main__')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--capakey'); ap.add_argument('--lat', type=float); ap.add_argument('--lon', type=float)
    ap.add_argument('--out', required=True)
    ap.add_argument('--public-sample', action='store_true', help='a sample we publish: no street, house number, parcel key or price in the video texts')
    ap.add_argument('--film', action='store_true', help='render the full order through make_order.py on the kept scene')
    ap.add_argument('--look', choices=['v2', 'v1'], help='with --film: passed on to make_order.py (its default is the edited film, v2)')
    ap.add_argument('--rebuild', action='store_true'); ap.add_argument('--refresh-facts', action='store_true'); ap.add_argument('--keep-raw', action='store_true')
    ap.add_argument('--no-sheet', action='store_true')
    ap.add_argument('--view', default='--r 6 --pitch 45 --az 200', help='hero_photo.py camera for the picture on the sheet')
    ap.add_argument('--qa', metavar='ORDER_DIR', help='run qa.py on a finished Flemish order (used by --film)')
    a = ap.parse_args()
    if a.qa:
        return qa(os.path.abspath(a.qa))
    out = os.path.abspath(a.out); os.makedirs(out, exist_ok=True)
    key = a.capakey
    if not key:
        if a.lat is None or a.lon is None:
            ap.error('give --capakey, or --lat and --lon')
        from pyproj import Transformer
        key = be.parcel_at(*Transformer.from_crs(4326, be.EPSG_L72, always_xy=True).transform(a.lon, a.lat))
    key = key.strip().upper(); be.parse_capakey(key)
    sc = build_scene(key, out, a.rebuild, a.keep_raw)
    f, ov = dossier(key, out, sc, a.public_sample, a.refresh_facts)
    if a.film:
        return film(key, out, a.public_sample, a.look)
    if not a.no_sheet:
        print('sheet:', sheet(f, out, sc, a.view.split()))
    print('scene:', paths(out)[3])
    print('facts:', os.path.join(out, 'facts.json'))


if __name__ == '__main__':
    main()
