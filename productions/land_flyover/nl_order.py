#!/usr/bin/env python3
"""PlotFlight in the Netherlands: one parcel from the national open data (PDOK).

  python3 nl_order.py --kad "BSR00 I 258" --out out/nl_beemster_polder/                 # scene + dossier + sheet (no film)
  python3 nl_order.py --kad "Beemster I 258" --out out/nl_x/                             # kadastrale gemeente by name
  python3 nl_order.py --lat 52.5617 --lon 4.9394 --out out/nl_x/                         # the parcel under a point
  python3 nl_order.py --kad "<code> <sectie> <nr>" --out out/nl_home_<gemeente>/ --public-sample   # a home we publish
  python3 nl_order.py --kad "BSR00 I 258" --out out/nl_beemster_polder/ --film           # the full order through make_order.py

Without --film it builds and KEEPS the 3D scene ($PF_CACHE/work/<out dir name>/build, the folder hero_photo.py and
make_order.py --reuse read), gathers the dossier (nl_pdok.py) and writes facts.json, overlay.json, sheet_view.jpg and
property_sheet.pdf (A4) into --out. A scene that exists is reused; --rebuild downloads again, --refresh-facts asks
the services again.

--film copies no film code: like be_order.py it runs make_order.main() on the kept scene with the Texas lookups and
texts replaced by the Dutch ones (see film()). The masks and the local geometry are be_order.py's own functions.
test_nl_pdok.py fails when make_order.py, fetch.py, film_v2.py or be_order.py lose a name this relies on.
"""
import argparse, json, math, os, shutil, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import nl_pdok as nl
import be_order

CACHE = be_order.CACHE
BE_ORDER_NAMES = ('missing_hooks', 'film_v2_module', 'local_geo', 'flemish_masks', 'film_geo', 'raise_buildings', 'paths', 'CACHE', 'FETCH_HOOKS', 'ORDER_HOOKS', 'FILM_HOOKS')
# what film() puts in the place of the Texas (and Flemish) texts
NL_FILM_NAMES = ('moments', 'credits_v2', 'built_up', 'is_home', 'fact_check', 'pick_total', 'show_for', 'V2_SPOT', 'V2_SHOTS', 'V2_DROP', 'make_cards', 'overlay',
                 'sample_leaks', 'sheet_rows', 'sheet_meta', 'ORTHO', 'utm_epsg')
TURN = {}               # --turn: degrees added to the side a shot is filmed from
paths, film_v2_module = be_order.paths, be_order.film_v2_module


def missing_hooks():
    """Names nl_order.py relies on that are gone: be_order.py's own list for make_order.py, fetch.py and film_v2.py,
    plus the functions of be_order.py and be_flanders.py that the Dutch order reuses."""
    miss = [f'be_order.{n}' for n in BE_ORDER_NAMES if not hasattr(be_order, n)]
    miss += [f'be_flanders.{n}' for n in nl.BE_NAMES + ('tiff_from_multipart', 'ZONE_COLORS') if not hasattr(nl.be, n)]
    return miss + (be_order.missing_hooks() if hasattr(be_order, 'missing_hooks') else [])


def use_dutch_film(v2):
    """Puts the Dutch texts in the place of the Texas ones in film_v2 (this process only)."""
    v2.moments, v2.credits, v2.built_up, v2.is_home, v2.fact_check = nl.moments, nl.credits_v2, nl.built_up, nl.is_home, nl.fact_check
    v2.pick_total, v2.extra_show = nl.pick_total, nl.show_for
    v2.TURN = TURN
    v2.SPOT = nl.V2_SPOT
    v2.SHOT_OF.update(nl.V2_SHOTS)
    v2.DROP_ORDER[:] = nl.V2_DROP


def geo_json(geo):
    """What the film draws on the land, as stored in work/geo.json (WGS84), in the shape be_order.local_geo() reads:
    the frontage edge as lines, the bestemming zones, the Natura 2000 part, the ditches (or the river bank) as
    'water', and the dike's protection zone on the channel the film draws as a hatch ('preempt'). `geo` is what
    nl_pdok.gather() returns (RD shapes)."""
    from pyproj import Transformer
    from shapely.geometry import mapping
    from shapely.ops import linemerge
    import numpy as np, shapely
    t = Transformer.from_crs(nl.EPSG_RD, 4326, always_xy=True)
    ll = lambda g: mapping(shapely.transform(g, lambda a: np.column_stack(t.transform(a[:, 0], a[:, 1]))))
    lines = lambda g: [q for q in getattr(g, 'geoms', [g]) if q.geom_type in ('LineString', 'LinearRing') and q.length > 0]
    out = {'frontage': []}
    edge = geo.get('frontage_rd')
    if edge is not None and not edge.is_empty and lines(edge):
        parts = lines(edge)
        merged = linemerge(parts) if len(parts) > 1 else parts[0]
        out['frontage'] = [[list(t.transform(x, y)) for x, y in g.simplify(0.5).coords] for g in getattr(merged, 'geoms', [merged]) if g.length >= 3]
    w = geo.get('water_rd')
    if w is not None and not w.is_empty and lines(w):
        parts = lines(w)
        out['water'] = ll(linemerge(parts) if len(parts) > 1 else parts[0])
    for src, dst in (('nature_rd', 'nature'), ('dike_rd', 'preempt')):
        g = geo.get(src)
        if g is not None and not g.is_empty:
            out[dst] = ll(g)
    zones = [(code, g) for code, g in geo.get('zones_rd') or [] if g is not None and not g.is_empty]
    if zones:
        out['zones'] = [{'code': code, 'geom': ll(g)} for code, g in zones]
    return out


def film_overlay(f, sc, geo, public_sample):
    """overlay.json as the film will draw it: the v2 edit when film_v2.py is there (checked against its own rules and
    the privacy rule, without rendering anything), else the six cards."""
    v2 = film_v2_module()
    if v2 is None:
        return nl.overlay(f, nl.make_cards(f, public_sample), public_sample)
    use_dutch_film(v2)
    ov = v2.build(f, sc, dict(geo), public_sample)
    bad = v2.film_issues(ov, f) + (nl.sample_leaks(ov, f) if public_sample else [])
    if bad:
        raise SystemExit('film rules broken: ' + '; '.join(bad))
    return ov


def poly_wgs(poly):
    from pyproj import Transformer
    from shapely.geometry import Polygon
    t = Transformer.from_crs(nl.EPSG_RD, 4326, always_xy=True)
    return Polygon([t.transform(x, y) for x, y in poly.exterior.coords])


def build_scene(kad, out, rebuild=False, keep_raw=False):
    """Photo + height -> prep.py -> the kept scene. Returns scene.json."""
    from shapely.geometry import mapping, Polygon
    slug, work, raw, build = paths(out)
    scj = os.path.join(build, 'scene.json')
    if os.path.exists(os.path.join(build, 'mesh.bin')) and os.path.exists(scj) and not rebuild:
        print('== scene: kept one reused', build)
        return json.load(open(scj))
    P = nl.parcel_by_kad(kad)
    poly = P['geom']
    c = poly.centroid
    rp = max(math.hypot(x - c.x, y - c.y) for x, y in poly.exterior.coords)
    print(f"== parcel {P['kad']}: {P['kad_gemeente']}, {poly.area:,.0f} m², radius {rp:.0f} m")
    free = shutil.disk_usage(CACHE if os.path.exists(CACHE) else '/tmp').free / 1e9
    if free < 2.5:
        raise SystemExit(f'only {free:.1f} GB free under {CACHE}: a scene needs about 1.5 GB while it is built')
    if rebuild:
        shutil.rmtree(work, ignore_errors=True)
    os.makedirs(raw, exist_ok=True); os.makedirs(build, exist_ok=True)
    plan = nl.download_plan(c.x, c.y, rp)
    print('== photo and height (PDOK)')
    year = nl.photo_year(c.x, c.y)
    nl.fetch_ortho(plan, raw)
    near, far = nl.fetch_dem(c.x, c.y, plan, raw)
    pll = poly_wgs(poly)
    order = {'poly_ll': mapping(pll), 'epsg': nl.utm_epsg(pll.centroid.x), 'lidar': near, 'dem13': far, 'mode': 'full', 'country': 'NL', 'kad': P['kad']}
    json.dump(order, open(os.path.join(work, 'order.json'), 'w'))
    print('== prep')
    r = subprocess.run([sys.executable, os.path.join(HERE, 'prep.py'), os.path.join(work, 'order.json'), raw, build])
    if r.returncode:
        raise SystemExit('prep.py failed')
    sc = json.load(open(scj))
    import make_order                       # only for the outline simplifier the shader needs
    simp = make_order.simplify_ring(Polygon([(x, y) for x, y in sc['poly']]))
    sc['poly_shader'] = [list(p) for p in simp.exterior.coords]
    label = f"PDOK aerial photo {year} (8 cm)" if year else nl.ORTHO['label']
    sc['imagery'] = {'fine': nl.ORTHO['key'], 'outer': nl.ORTHO['key'], 'label': label, 'year': year}
    sc['country'] = 'NL'
    json.dump(sc, open(scj, 'w'))
    if not keep_raw:
        shutil.rmtree(raw, ignore_errors=True)          # the downloads; the built scene is all a still or the film needs
    return sc


def dossier(kad, out, sc, public_sample=False, refresh=False):
    slug, work, raw, build = paths(out)
    fj = os.path.join(out, 'facts.json')
    want = nl.parse_kad(kad)
    # facts without their shapes (geo.json goes with the scene on --rebuild) would give a film that draws nothing: ask again
    old = json.load(open(fj)) if os.path.exists(fj) and os.path.exists(os.path.join(work, 'geo.json')) and not refresh else None
    if old and old.get('section') == want['section'] and str(old.get('parcel_number')) == str(want['number']) and (want['code'] or want['gemeente']) in (old.get('kad_code'), old.get('kad_gemeente')):
        f = old
        print('== facts: kept ones reused', fj)
    else:
        print('== facts (PDOK: BRK, BAG, BGT, NWB, plans, water boards, RVO, RCE)')
        f, _, geo = nl.gather(kad, sc)
        json.dump(nl.public_facts(f), open(fj, 'w'), indent=1, ensure_ascii=False, default=str)
        json.dump(geo_json(geo), open(os.path.join(work, 'geo.json'), 'w'))
    ov = film_overlay(f, sc, be_order.film_geo(work, build, sc), public_sample)
    for p in (os.path.join(build, 'overlay.json'), os.path.join(out, 'overlay.json')):
        json.dump(ov, open(p, 'w'), indent=1, ensure_ascii=False)
    return f, ov


def sheet(f, out, sc, view_args, private_mark=False):
    """The one-page PDF (make_sheet.py, A4). Its picture is a card-free view of the scene with the real relief."""
    slug, work, raw, build = paths(out)
    view = os.path.join(out, 'sheet_view.jpg')
    r = subprocess.run([sys.executable, os.path.join(HERE, 'hero_photo.py'), build, view, '--size', '1920x1080', '--ve', '1.0'] + view_args)
    if r.returncode:
        raise SystemExit('hero_photo.py failed')
    s = dict(nl.sheet_meta(f, sc['map_span_m'], private_mark), hero=view, map=os.path.join(build, 'sheet_map.jpg'), slope=os.path.join(build, 'sheet_slope.png'), rows=nl.sheet_rows(f))
    sj = os.path.join(work, 'sheet.json'); json.dump(s, open(sj, 'w'))
    pdf = os.path.join(out, 'property_sheet.pdf')
    r = subprocess.run([sys.executable, os.path.join(HERE, 'make_sheet.py'), sj, pdf])
    if r.returncode:
        raise SystemExit('the sheet does not fit on one page (make_sheet.py): shorten rows in nl_pdok.sheet_rows')
    return pdf


def film(kad, out, public_sample, look=None, lang='en', only=None):
    """The full order (three videos, copies, teaser, stills, sheet, QA) through make_order.main(), on the kept scene.
    Replaced for this run only, as in be_order.film(): the Texas parcel lookup, imagery plan and elevation lists
    (the scene is already built, --reuse), the UTM zone, the facts, the film's texts, the masks, the privacy check,
    the sheet rows and the sheet's title and disclaimer."""
    import geopandas as gpd
    import fetch, make_order
    miss = missing_hooks()
    if miss:
        raise SystemExit('make_order.py or be_order.py changed, nl_order.py --film must follow: ' + ', '.join(miss))
    slug, work, raw, build = paths(out)
    if not os.path.exists(os.path.join(build, 'mesh.bin')):
        raise SystemExit(f'no kept scene in {build}: run nl_order.py without --film first')
    f = json.load(open(os.path.join(out, 'facts.json')))
    order = json.load(open(os.path.join(work, 'order.json')))
    sc = json.load(open(os.path.join(build, 'scene.json')))
    geo, shapes = be_order.local_geo(work, sc)
    from shapely.geometry import shape
    pll = shape(order['poly_ll'])
    fetch.county_fips = lambda c: 'NL'
    fetch.find_parcel = lambda pid, fips, lon, lat: (gpd.GeoDataFrame([{'PROP_ID': f['kad'], 'COUNTY': f['municipality']}], geometry=[pll], crs=4326), 'NL')
    fetch.utm_epsg = lambda lon: order['epsg']
    fetch.plan_imagery = lambda lon, lat, a, b: ({'fine_tiles': [], 'outer_tiles': []}, {'fine': nl.ORTHO['key'], 'outer': nl.ORTHO['key']})
    fetch.download_tiles = lambda *a, **k: None
    fetch.lidar_tiles = lambda lon, lat, half: (order['lidar'], order['epsg'] - 32600)
    fetch.dem13_tiles = lambda *a: order['dem13']
    make_order.SRC_M[nl.ORTHO['key']] = nl.ORTHO['res_m']
    make_order.gather_facts = lambda *a, **k: dict(f, _geo=geo)                # main() takes _geo out again before it writes facts.json
    mask0 = make_order.land_mask

    def land_mask(build_, sc_, sfha):
        g = be_order.film_geo(work, build_, sc_, mask0)
        geo.clear(); geo.update(g)
        return bool(g.get('flood_mask'))
    make_order.land_mask = land_mask
    make_order.make_cards = lambda facts, public_sample=False: nl.make_cards(facts, public_sample)
    make_order.overlay = lambda facts, cards, public_sample=False: nl.overlay(facts, cards, public_sample)
    make_order.sample_leaks = nl.sample_leaks
    make_order.sheet_rows = nl.sheet_rows
    make_order.is_home = nl.is_home
    v2 = film_v2_module()
    if v2 is not None:
        use_dutch_film(v2)
    if lang == 'nl':
        make_order.SCENE_QS += be_order.LINE_NL
    run0 = make_order.run

    def run(cmd, **kw):
        if any(str(c).endswith('make_sheet.py') for c in cmd):
            sj = cmd[-2]
            s = json.load(open(sj))
            s.update(nl.sheet_meta(f, sc['map_span_m'], public_sample and nl.is_home(f)))
            json.dump(s, open(sj, 'w'))
        return run0(cmd, **kw)
    make_order.run = run

    class Sub:
        """make_order starts qa.py as its own process, where the Dutch rules above would be gone: start it through
        `nl_order.py --qa` instead. Everything else is plain subprocess."""
        def __getattr__(self, n):
            return getattr(subprocess, n)

        def run(self, cmd, *a, **k):
            if isinstance(cmd, (list, tuple)) and any(str(c).endswith('qa.py') for c in cmd):
                cmd = [sys.executable, os.path.abspath(__file__), '--qa', cmd[-1], '--out', cmd[-1]]
            return subprocess.run(cmd, *a, **k)
    make_order.subprocess = Sub()
    sys.argv = (['make_order.py', '--prop-id', f['kad'], '--county', 'NL', '--out', out, '--reuse', '--keep'] + (['--public-sample'] if public_sample else [])
                + (['--look', look] if look else []) + (['--only', only] if only else []))
    make_order.main()
    if only:                                # some formats only: make_order.main() stops after the render, the sheet and the check still follow
        make_order.run([sys.executable, os.path.join(HERE, 'make_sheet.py'), be_order.order_sheet(nl, f, out, work, build, sc), os.path.join(out, 'property_sheet.pdf')])
        sys.exit(subprocess.run([sys.executable, os.path.abspath(__file__), '--qa', out, '--out', out, '--only', only]).returncode)


def qa(out, only=None):
    """qa.py on a Dutch order: the same rules, with the figures checked against the Dutch facts."""
    import runpy
    if json.load(open(os.path.join(out, 'overlay.json'))).get('lang') == 'nl':        # the order says itself in which language it is
        import dutch
        dutch.use('NL')
    v2 = film_v2_module()
    if v2 is not None:
        use_dutch_film(v2)
    import public_sample
    public_sample.sample_leaks = nl.sample_leaks        # qa.py imports it by name
    sys.argv = ['qa.py', out] + (['--only', only] if only else [])
    runpy.run_path(os.path.join(HERE, 'qa.py'), run_name='__main__')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--kad', help='kadastrale aanduiding: "BSR00 I 258" or "Beemster I 258"'); ap.add_argument('--lat', type=float); ap.add_argument('--lon', type=float)
    ap.add_argument('--out', required=True)
    ap.add_argument('--public-sample', action='store_true', help='a sample we publish: only the municipality; no street, number, postcode, village, kadastrale aanduiding or value in the video texts')
    ap.add_argument('--film', action='store_true', help='render the full order through make_order.py on the kept scene')
    ap.add_argument('--look', choices=['v2', 'v1'], help='with --film: passed on to make_order.py')
    ap.add_argument('--rebuild', action='store_true'); ap.add_argument('--refresh-facts', action='store_true'); ap.add_argument('--keep-raw', action='store_true')
    ap.add_argument('--buildings', action='store_true', help='raise the houses from measured laser heights (relief3d.py); for homes and parcels in a village')
    ap.add_argument('--no-sheet', action='store_true')
    ap.add_argument('--view', default='--r 6 --pitch 62 --az 200', help='hero_photo.py camera for the picture on the sheet')
    ap.add_argument('--turn', default='', help='film a shot from another side, e.g. "D=45" (degrees clockwise), when its text lies on a farmyard or a pale field')
    ap.add_argument('--qa', metavar='ORDER_DIR', help='run qa.py on a finished Dutch order (used by --film)')
    ap.add_argument('--lang', choices=['en', 'nl'], default='en', help='the language of the film and the sheet (dutch.py); overlay.json then says so and qa.py checks it')
    ap.add_argument('--only', help='with --film: only these formats, e.g. land,port (no square, no teaser); the sheet and the check still follow')
    a = ap.parse_args()
    if a.qa:
        return qa(os.path.abspath(a.qa), a.only)
    TURN.update({k.strip(): float(v) for k, v in (x.split('=') for x in a.turn.split(',') if x)})
    out = os.path.abspath(a.out); os.makedirs(out, exist_ok=True)
    kad = a.kad
    if not kad:
        if a.lat is None or a.lon is None:
            ap.error('give --kad, or --lat and --lon')
        from pyproj import Transformer
        kad = nl.parcel_at(*Transformer.from_crs(4326, nl.EPSG_RD, always_xy=True).transform(a.lon, a.lat))
    kad = nl.parse_kad(kad)['text']
    sc = build_scene(kad, out, a.rebuild, a.keep_raw)
    if a.lang == 'nl':
        import dutch
        gj = os.path.join(paths(out)[1], 'geo.json')
        dutch.DATE = os.path.getmtime(gj) if os.path.exists(gj) and not a.refresh_facts else None       # the day the registers were asked, not the day of the render
        dutch.use('NL')
    if a.buildings:
        be_order.raise_buildings(paths(out)[1], paths(out)[3], 'nl', a.lang)
    f, ov = dossier(kad, out, sc, a.public_sample, a.refresh_facts)
    if a.film:
        return film(kad, out, a.public_sample, a.look, a.lang, a.only)
    if not a.no_sheet:
        print('sheet:', sheet(f, out, sc, a.view.split(), a.public_sample and nl.is_home(f)))
    print('scene:', paths(out)[3])
    print('facts:', os.path.join(out, 'facts.json'))


if __name__ == '__main__':
    main()
