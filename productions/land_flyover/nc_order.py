#!/usr/bin/env python3
"""PlotFlight in North Carolina: one parcel from NC OneMap and the US national open data.

  python3 nc_order.py --county Watauga --parno 2905-43-4868-000 --photo naip --out out/nc_watauga_mountain/          # scene + dossier + sheet
  python3 nc_order.py --lat 36.3411 --lon -81.6992 --out out/nc_x/                                                    # the parcel under a point
  python3 nc_order.py --county Watauga --parno 2905-43-4868-000 --photo naip --out out/nc_watauga_mountain/ --film    # the full order

--photo state (default): the state's own 6-inch photo, flown before the leaves come out, the sharpest and newest.
--photo naip: the USGS/USDA photo (60 cm). In the mountains it was flown in October: woods in autumn colour.
The scene remembers its photo; --photo only counts when it is built (--rebuild builds it again).

Without --film it builds and KEEPS the 3D scene ($PF_CACHE/work/<out dir name>/build) and writes facts.json,
overlay.json, sheet_view.jpg and property_sheet.pdf (Letter) into --out. --film copies no film code: like be_order.py
and nl_order.py it runs make_order.main() on the kept scene with the Texas lookups and texts replaced.
"""
import argparse, json, math, os, shutil, subprocess, sys, types
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import nc_onemap as nc
import be_order

CACHE, paths = be_order.CACHE, be_order.paths
STATE, DRIVER = 'NC', os.path.abspath(__file__)            # us_order.py runs this driver for other states: it sets these and `nc`
FETCH_NAMES = ('fema', 'soils', 'nearest_things', 'buildings_near', 'drive_distance', 'lidar_projects', 'lidar_tiles', 'dem13_tiles', 'cached_json', 's3_list', 'TNM')


def missing_hooks():
    """Names nc_order.py relies on that are gone from make_order.py, fetch.py, film_v2.py, be_order.py, be_flanders.py."""
    import fetch
    return (be_order.missing_hooks() + [f'fetch.{n}' for n in FETCH_NAMES if not hasattr(fetch, n)]
            + [f'be_flanders.{n}' for n in nc.BE_NAMES if not hasattr(nc.be, n)] + [f'be_order.{n}' for n in ('local_geo', 'film_geo', 'paths', 'CACHE') if not hasattr(be_order, n)])


def use_nc_film(v2):
    """Puts the North Carolina texts in the place of the Texas ones in film_v2 (this process only)."""
    v2.TURN = {}
    v2.moments, v2.credits, v2.fact_check, v2.pick_total, v2.extra_show = nc.moments, nc.credits, nc.fact_check, nc.pick_total, nc.show_for
    v2.SHOT_OF.update(nc.V2_SHOTS)
    v2.DROP_ORDER[:] = nc.V2_DROP


def build_scene(P, out, kind, rebuild=False, keep_raw=False):
    """Photo + height -> prep.py -> the kept scene. Returns scene.json."""
    from pyproj import Transformer
    from shapely.geometry import Polygon, mapping
    import fetch, make_order
    slug, work, raw, build = paths(out)
    scj = os.path.join(build, 'scene.json')
    if os.path.exists(os.path.join(build, 'mesh.bin')) and os.path.exists(scj) and not rebuild:
        print('== scene: kept one reused', build)
        sc = json.load(open(scj))
        if 'credit' not in sc['imagery']:                   # a film run that was cut off left make_order.main()'s Texas label here
            c, photo = P['poly_ll'].centroid, nc.PHOTOS[kind]
            label, date = nc.photo_label(kind, c.x, c.y)
            sc['imagery'] = {'fine': photo['key'], 'outer': photo['key'], 'label': label, 'date': date, 'credit': photo['credit']}
            json.dump(sc, open(scj, 'w'))
        return sc
    os.makedirs(CACHE, exist_ok=True)
    free = shutil.disk_usage(CACHE).free / 1e9
    if free < 2.5:
        raise SystemExit(f'only {free:.1f} GB free under {CACHE}: a scene needs about 1.5 GB while it is built')
    if rebuild:
        shutil.rmtree(work, ignore_errors=True)
    os.makedirs(raw, exist_ok=True); os.makedirs(build, exist_ok=True)
    pll = P['poly_ll']
    c = pll.centroid
    epsg = fetch.utm_epsg(c.x)
    t = Transformer.from_crs(4326, epsg, always_xy=True)
    lot = Polygon([t.transform(x, y) for x, y in pll.exterior.coords])
    cu = lot.centroid
    rp = max(math.hypot(x - cu.x, y - cu.y) for x, y in lot.exterior.coords)
    print(f"== parcel {P['attrs']['parno']}: {lot.area / nc.ACRE:.1f} acres, radius {rp:.0f} m")
    photo = nc.PHOTOS[kind]
    plan = nc.download_plan(cu.x, cu.y, rp, photo)
    print('== photo and height')
    label, date = nc.photo_label(kind, c.x, c.y)
    print('   ' + label, date or '')
    nc.fetch_photo(photo, plan, raw, epsg)
    fetch.lidar_projects = nc.lidar_projects
    lidar, _ = fetch.lidar_tiles(c.x, c.y, plan['c_half'] + 300)
    dlon = (plan['OUTER'] + 800) / (111320 * math.cos(math.radians(c.y))); dlat = (plan['OUTER'] + 800) / 110540
    order = {'poly_ll': mapping(pll), 'epsg': epsg, 'lidar': lidar, 'dem13': fetch.dem13_tiles(c.x - dlon, c.y - dlat, c.x + dlon, c.y + dlat), 'mode': 'full',
             'country': 'US', 'state': STATE, 'parno': P['attrs']['parno']}
    json.dump(order, open(os.path.join(work, 'order.json'), 'w'))
    print(f"   lidar {[os.path.basename(u) for u in lidar]}")
    r = subprocess.run([sys.executable, os.path.join(HERE, 'prep.py'), os.path.join(work, 'order.json'), raw, build])
    if r.returncode:
        raise SystemExit('prep.py failed')
    sc = json.load(open(scj))
    sc['poly_shader'] = [list(p) for p in make_order.simplify_ring(Polygon([(x, y) for x, y in sc['poly']])).exterior.coords]
    sc['imagery'] = {'fine': photo['key'], 'outer': photo['key'], 'label': label, 'date': date, 'credit': photo['credit']}
    sc['state'] = STATE
    json.dump(sc, open(scj, 'w'))
    if not keep_raw:
        shutil.rmtree(raw, ignore_errors=True)
    return sc


def dossier(P, out, sc, public_sample=False, refresh=False):
    import film_v2
    slug, work, raw, build = paths(out)
    fj, gj = os.path.join(out, 'facts.json'), os.path.join(work, 'geo.json')
    f = json.load(open(fj)) if os.path.exists(fj) and os.path.exists(gj) and not refresh else None
    if f and f.get('prop_id') == P['attrs']['parno']:
        print('== facts: kept ones reused', fj)
    else:
        print('== facts (state data, FEMA, USDA, Overture)')
        f, geo = nc.gather(P, sc)
        json.dump(nc.public_facts(f), open(fj, 'w'), indent=1, ensure_ascii=False, default=str)
        json.dump(geo, open(gj, 'w'))
    use_nc_film(film_v2)
    ov = film_v2.build(f, sc, be_order.film_geo(work, build, sc), public_sample)
    bad = film_v2.film_issues(ov, f)
    if public_sample:
        from public_sample import sample_leaks
        bad += sample_leaks(ov, f)
    if bad:
        raise SystemExit('film rules broken: ' + '; '.join(bad))
    for p in (os.path.join(build, 'overlay.json'), os.path.join(out, 'overlay.json')):
        json.dump(ov, open(p, 'w'), indent=1, ensure_ascii=False)
    print(f"   film {ov['film']['total']:.0f} s: " + ' | '.join(m['id'] for m in film_v2.all_moments(ov)))
    return f, ov


def sheet(f, out, sc, view_args):
    slug, work, raw, build = paths(out)
    view = os.path.join(out, 'sheet_view.jpg')
    if subprocess.run([sys.executable, os.path.join(HERE, 'hero_photo.py'), build, view, '--size', '1920x1080', '--ve', '1.0'] + view_args).returncode:
        raise SystemExit('hero_photo.py failed')
    s = dict(nc.sheet_meta(f, sc['map_span_m']), hero=view, map=os.path.join(build, 'sheet_map.jpg'), slope=os.path.join(build, 'sheet_slope.png'), rows=nc.sheet_rows(f))
    sj = os.path.join(work, 'sheet.json'); json.dump(s, open(sj, 'w'))
    pdf = os.path.join(out, 'property_sheet.pdf')
    if subprocess.run([sys.executable, os.path.join(HERE, 'make_sheet.py'), sj, pdf]).returncode:
        raise SystemExit('the sheet does not fit on one page (make_sheet.py): shorten rows in nc_onemap.sheet_rows')
    return pdf


def film(out, public_sample):
    """The full order through make_order.main() on the kept scene. Replaced for this run only: the parcel lookup, the
    imagery plan and elevation lists (the scene is built), the facts, the film's texts, the masks, the sheet."""
    import geopandas as gpd
    from shapely.geometry import shape
    import fetch, film_v2, make_order
    miss = missing_hooks()
    if miss:
        raise SystemExit('make_order.py or be_order.py changed, nc_order.py --film must follow: ' + ', '.join(miss))
    slug, work, raw, build = paths(out)
    f = json.load(open(os.path.join(out, 'facts.json')))
    order = json.load(open(os.path.join(work, 'order.json')))
    sc = json.load(open(os.path.join(build, 'scene.json')))
    geo, _ = be_order.local_geo(work, sc)
    pll, img = shape(order['poly_ll']), sc['imagery']
    fetch.county_fips = lambda c: f['fips']
    fetch.find_parcel = lambda pid, fips, lon, lat: (gpd.GeoDataFrame([{'PROP_ID': f['prop_id'], 'COUNTY': f['county']}], geometry=[pll], crs=4326), f['fips'])
    fetch.plan_imagery = lambda lon, lat, a, b: ({'fine_tiles': [], 'outer_tiles': []}, {'fine': img['fine'], 'outer': img['outer']})
    fetch.download_tiles = lambda *a, **k: None
    fetch.lidar_tiles = lambda lon, lat, half: (order['lidar'], order['epsg'] - 26900)
    fetch.dem13_tiles = lambda *a: order['dem13']
    for p in nc.PHOTOS.values():
        make_order.SRC_M[p['key']] = p['res_m']
    make_order.gather_facts = lambda *a, **k: dict(f, _geo=geo)
    mask0 = make_order.land_mask

    def land_mask(build_, sc_, sfha):
        g = be_order.film_geo(work, build_, sc_, mask0)
        geo.clear(); geo.update(g)
        return bool(g.get('flood_mask'))
    make_order.land_mask = land_mask
    nc.base_rows()                                          # keep the shared rows before ours take their place
    make_order.sheet_rows = nc.sheet_rows
    use_nc_film(film_v2)
    run0 = make_order.run

    def run(cmd, **kw):
        if any(str(c).endswith('make_sheet.py') for c in cmd):
            s = json.load(open(cmd[-2]))
            s.update(nc.sheet_meta(f, sc['map_span_m']))
            json.dump(s, open(cmd[-2], 'w'))
        return run0(cmd, **kw)
    make_order.run = run

    def sub_run(cmd, *a, **k):                              # qa.py is its own process: start it with our texts in place
        if isinstance(cmd, (list, tuple)) and any(str(c).endswith('qa.py') for c in cmd):
            cmd = [sys.executable, DRIVER, '--qa', cmd[-1], '--out', cmd[-1]]
        return subprocess.run(cmd, *a, **k)
    sub = types.ModuleType('subprocess'); sub.__dict__.update(subprocess.__dict__); sub.run = sub_run
    make_order.subprocess = sub
    sys.argv = ['make_order.py', '--prop-id', f['prop_id'], '--county', f['county'], '--out', out, '--reuse', '--keep'] + (['--public-sample'] if public_sample else [])
    try:
        make_order.main()
    finally:
        img_ = json.load(open(os.path.join(build, 'scene.json')))
        img_['imagery'] = img                               # make_order.main() writes a Texas label over ours
        json.dump(img_, open(os.path.join(build, 'scene.json'), 'w'))


def qa(out):
    import runpy
    import film_v2
    use_nc_film(film_v2)
    sys.argv = ['qa.py', out]
    runpy.run_path(os.path.join(HERE, 'qa.py'), run_name='__main__')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--parno'); ap.add_argument('--county'); ap.add_argument('--lat', type=float); ap.add_argument('--lon', type=float)
    ap.add_argument('--out', required=True); ap.add_argument('--photo', choices=list(nc.PHOTOS), default='state')
    ap.add_argument('--public-sample', action='store_true', help='no road name and no value or tax in the video (a home we publish)')
    ap.add_argument('--film', action='store_true'); ap.add_argument('--rebuild', action='store_true'); ap.add_argument('--refresh-facts', action='store_true')
    ap.add_argument('--keep-raw', action='store_true'); ap.add_argument('--no-sheet', action='store_true')
    ap.add_argument('--scene-only', action='store_true', help='build and keep the scene and stop: enough for a still (hero_photo.py, free_still.py), no dossier')
    ap.add_argument('--view', default='--r 7 --pitch 36 --az 80 --fill 0.06', help='hero_photo.py camera for the picture on the sheet')
    ap.add_argument('--qa', metavar='ORDER_DIR', help='run qa.py on a finished order (used by --film)')
    a = ap.parse_args()
    if a.qa:
        return qa(os.path.abspath(a.qa))
    out = os.path.abspath(a.out); os.makedirs(out, exist_ok=True)
    if a.parno and a.county:
        P = nc.parcel_by_no(a.parno, a.county)
    elif a.lat is not None and a.lon is not None:
        P = nc.parcel_at(a.lon, a.lat)
    else:
        ap.error('give --county and --parno, or --lat and --lon')
    sc = build_scene(P, out, a.photo, a.rebuild, a.keep_raw)
    if a.scene_only:
        return print('scene:', paths(out)[3])
    f, ov = dossier(P, out, sc, a.public_sample, a.refresh_facts)
    if a.film:
        return film(out, a.public_sample)
    if not a.no_sheet:
        print('sheet:', sheet(f, out, sc, a.view.split()))
    print('scene:', paths(out)[3])


if __name__ == '__main__':
    main()
