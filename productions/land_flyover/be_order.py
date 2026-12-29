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
ORDER_HOOKS = ('gather_facts', 'make_cards', 'overlay', 'sheet_rows', 'is_home', 'sample_leaks', 'run', 'main', 'SRC_M', 'simplify_ring', 'subprocess', 'land_mask')
FILM_HOOKS = ('moments', 'credits', 'built_up', 'is_home', 'fact_check', 'build', 'film_issues', 'SHOT_OF', 'DROP_ORDER', 'pick_total', 'extra_show', 'fixed', 'need', 'SPOT')
MAIN_NEEDS = ('--reuse', 'make_sheet.py', "'qa.py'", 'subprocess.run(', 'fetch.find_parcel', 'fetch.plan_imagery', 'gather_facts(', 'sheet_rows(f)', 'sample_leaks(ov, f)',
              "land_mask(build, sc, geo.pop('sfha', None))")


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
    v2.pick_total, v2.extra_show = be.pick_total, be.show_for
    v2.SPOT = be.V2_SPOT
    v2.SHOT_OF.update(be.V2_SHOTS)
    v2.DROP_ORDER[:] = be.V2_DROP


GEO_SHAPES = ('flood', 'nature', 'preempt', 'water', 'school')      # geo.json: GeoJSON in WGS84, written by dossier()


def geo_json(geo):
    """What the film draws on the land, as stored in work/geo.json (WGS84): the frontage edge as lines, and as GeoJSON
    the flood-prone part (from the sample points), the gewestplan zones, the nature layer, the pre-emption area, the
    watercourse and the nearest school. `geo` is what be_flanders.gather() returns (Lambert 72 shapes)."""
    from pyproj import Transformer
    from shapely.geometry import mapping
    from shapely.ops import linemerge
    import numpy as np, shapely
    t = Transformer.from_crs(be.EPSG_L72, 4326, always_xy=True)
    ll = lambda g: mapping(shapely.transform(g, lambda a: np.column_stack(t.transform(a[:, 0], a[:, 1]))))
    out = {'frontage': []}
    edge = geo.get('frontage_l72')
    if edge is not None and not edge.is_empty:
        parts = [g for g in getattr(edge, 'geoms', [edge]) if g.geom_type in ('LineString', 'LinearRing') and g.length > 0]
        merged = linemerge(parts) if len(parts) > 1 else parts[0]
        out['frontage'] = [[list(t.transform(x, y)) for x, y in g.simplify(0.5).coords] for g in getattr(merged, 'geoms', [merged]) if g.length >= 3]
    for k in GEO_SHAPES:
        g = geo.get(k + '_l72')
        if g is not None and not g.is_empty:
            out[k] = ll(g)
    zones = [(code, g) for code, g in geo.get('zones_l72') or [] if g is not None and not g.is_empty]
    if zones:
        out['zones'] = [{'code': code, 'geom': ll(g)} for code, g in zones]
    return out


def local_geo(work, sc):
    """geo.json in the scene's own metres (UTM, from the parcel centre). Returns (geo for film_v2.build(), shapes for
    the masks): frontage lines, the zones with a point to label each at, the watercourse as lines with its nearest
    point, the school; the shapes are the areas flemish_masks() paints."""
    gj = os.path.join(work, 'geo.json')
    if not os.path.exists(gj):
        return {}, {}
    from pyproj import Transformer
    from shapely.geometry import Polygon, shape
    from shapely.ops import nearest_points
    import numpy as np, shapely
    t = Transformer.from_crs(4326, sc['epsg'], always_xy=True)
    cx, cy = sc['center_utm']
    loc = lambda g: shapely.transform(shape(g), lambda a: np.column_stack(t.transform(a[:, 0], a[:, 1])) - np.array([cx, cy]))
    j = json.load(open(gj))
    geo, shapes = {}, {}
    lines = []
    for ln in j.get('frontage') or []:
        pts = [t.transform(x, y) for x, y in ln]
        lines.append([[round(x - cx, 1), round(y - cy, 1)] for x, y in pts])
    if lines:
        geo['frontage'] = lines
    for k in ('flood', 'nature', 'preempt'):
        if j.get(k):
            shapes[k] = loc(j[k])
    if j.get('zones'):
        zs = sorted(((z['code'], loc(z['geom'])) for z in j['zones']), key=lambda z: -z[1].area)
        geo['zones'] = [{'code': c, 'family': str(c or '')[:2], 'xy': [round(v, 1) for v in g.representative_point().coords[0]]} for c, g in zs]
        shapes['zones'] = [g for c, g in zs[:2]]
    parcel = Polygon(sc['poly'])
    if j.get('water'):
        w = loc(j['water'])
        near = nearest_points(w, parcel)[0]
        parts = [g for g in getattr(w, 'geoms', [w]) if g.geom_type == 'LineString' and g.length > 2]
        geo['water'] = {'lines': [[[round(x, 1), round(y, 1)] for x, y in g.simplify(1.0).coords] for g in parts], 'near_xy': [round(near.x, 1), round(near.y, 1)]}
    if j.get('school'):
        p = loc(j['school'])
        geo['school_xy'] = [round(p.x, 1), round(p.y, 1)]
    return geo, shapes


def flemish_masks(build, sc, shapes, base=None):
    """The areas the film tints, painted north-up around the parcel like prep.py's gentle.png:
    mask.png  red = gentle ground (prep.py), green = flood-prone part (from the sample points), blue = the nature layer
    mask2.png red = largest gewestplan zone, green = second zone, blue = where the right of pre-emption lies.
    `base` paints red and green (make_order.land_mask, kept so the Texas film and ours draw the same way).
    Returns which were drawn: {'flood_mask', 'nature_mask', 'preempt_mask', 'zones_mask'}."""
    from PIL import Image, ImageDraw, ImageFilter
    import make_order
    mk = sc.get('mask')
    if not mk:
        return {}
    px, half = mk['px'], mk['half']
    cx, cy = sc['center_utm']

    def paint(g):
        im = Image.new('L', (px, px), 0)
        if g is None or g.is_empty:
            return im, False
        d = ImageDraw.Draw(im)
        to = lambda x, y: ((x + half) / (2 * half) * px, (half - y) / (2 * half) * px)
        n = 0
        for q in getattr(g, 'geoms', [g]):
            if q.geom_type != 'Polygon':
                continue
            d.polygon([to(x, y) for x, y in q.exterior.coords], fill=255)
            for hole in q.interiors:
                d.polygon([to(x, y) for x, y in hole.coords], fill=0)
            n += 1
        return im.filter(ImageFilter.GaussianBlur(1.2)), n > 0

    (base or make_order.land_mask)(build, sc, None)             # red = gentle ground, as in every film
    mp = os.path.join(build, 'mask.png')
    if not os.path.exists(mp):
        return {}
    r, _, _ = Image.open(mp).convert('RGB').split()
    # The flood-prone part comes from sample points, so its edge is only known to a grid cell: draw it as a soft
    # rounded shape (blur by a third of a cell, then a firm edge again), never as stair steps that look measured.
    fl = shapes.get('flood')
    g, drawn = paint(fl)[0], {'flood_mask': fl is not None and not fl.is_empty}
    if drawn['flood_mask']:
        cell = math.sqrt(fl.area / max(1, round(fl.area / 250))) if fl.area > 0 else 10
        g = g.filter(ImageFilter.GaussianBlur(max(2.0, 0.45 * cell / (2 * half) * px))).point(lambda v: 0 if v < 108 else 255 if v > 148 else int((v - 108) * 255 / 40))
    nat, drawn['nature_mask'] = paint(shapes.get('nature'))
    Image.merge('RGB', (r, g, nat)).save(mp)
    zs = list(shapes.get('zones') or [])
    z1, a = paint(zs[0] if zs else None)
    z2, b = paint(zs[1] if len(zs) > 1 else None)
    pre, drawn['preempt_mask'] = paint(shapes.get('preempt'))
    drawn['zones_mask'] = a and b
    Image.merge('RGB', (z1, z2, pre)).save(os.path.join(build, 'mask2.png'))
    return drawn


def film_geo(work, build, sc, base=None):
    """Everything film_v2.build() needs to know about what can be drawn: local_geo() plus which masks exist."""
    geo, shapes = local_geo(work, sc)
    drawn = flemish_masks(build, sc, shapes, base) if os.path.isdir(build) else {}
    if not drawn.get('zones_mask'):
        geo.pop('zones', None)
    return dict(geo, **{k: v for k, v in drawn.items() if k != 'zones_mask'})


def raise_buildings(work, build, region, lang='en'):
    """--buildings: measured building heights in this film (relief3d.py writes them next to the scene, once), the credit
    that names them, and the slightly flatter camera that goes with them (film_v2.RAISED)."""
    import make_order, relief3d
    if not os.path.exists(os.path.join(build, 'relief3d.bin')):
        print('== building heights (laser, measured)')
        relief3d.build(work, region)
    make_order.SCENE_QS = '&h3d=1&aa=1'
    film_v2_module().RAISED = (relief3d.CREDIT_NL if lang == 'nl' else relief3d.CREDIT)[region]


def film_overlay(f, sc, geo, public_sample):
    """overlay.json as the film will draw it: the v2 edit when film_v2.py is there (checked against its own rules and
    the privacy rule, without rendering anything), else the six cards."""
    v2 = film_v2_module()
    if v2 is None:
        return be.overlay(f, be.make_cards(f, public_sample), public_sample)
    use_flemish_film(v2)
    ov = v2.build(f, sc, dict(geo), public_sample)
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
    # facts without their shapes (geo.json goes with the scene on --rebuild) would give a film that draws nothing: ask again
    if os.path.exists(fj) and os.path.exists(os.path.join(work, 'geo.json')) and not refresh and json.load(open(fj)).get('capakey') == key:
        f = json.load(open(fj))
        print('== facts: kept ones reused', fj)
    else:
        print('== facts (GRB, VMM, Mercator)')
        f, _, geo = be.gather(key, sc)
        json.dump(be.public_facts(f), open(fj, 'w'), indent=1, ensure_ascii=False, default=str)
        json.dump(geo_json(geo), open(os.path.join(work, 'geo.json'), 'w'))
    ov = film_overlay(f, sc, film_geo(work, build, sc), public_sample)
    for p in (os.path.join(build, 'overlay.json'), os.path.join(out, 'overlay.json')):
        json.dump(ov, open(p, 'w'), indent=1, ensure_ascii=False)
    return f, ov


def sheet(f, out, sc, view_args):
    """The one-page PDF (make_sheet.py, A4). Its picture is a card-free view of the scene with the real relief, like
    the film's."""
    slug, work, raw, build = paths(out)
    view = os.path.join(out, 'sheet_view.jpg')
    r = subprocess.run([sys.executable, os.path.join(HERE, 'hero_photo.py'), build, view, '--size', '1920x1080', '--ve', '1.0'] + view_args)
    if r.returncode:
        raise SystemExit('hero_photo.py failed')
    s = dict(be.sheet_meta(f, sc['map_span_m']), hero=view, map=os.path.join(build, 'sheet_map.jpg'), slope=os.path.join(build, 'sheet_slope.png'), rows=be.sheet_rows(f))
    sj = os.path.join(work, 'sheet.json'); json.dump(s, open(sj, 'w'))
    pdf = os.path.join(out, 'property_sheet.pdf')
    r = subprocess.run([sys.executable, os.path.join(HERE, 'make_sheet.py'), sj, pdf])
    if r.returncode:
        raise SystemExit('the sheet does not fit on one page (make_sheet.py): shorten rows in be_flanders.sheet_rows')
    return pdf


LINE_NL = '&olg=1'      # Dutch films: the outline in golden yellow, thicker, so it stays clear beside a pale road (Jarne, 29 Dec, on the Zwalm picture)


def order_sheet(mod, f, out, work, build, sc):
    """sheet.json for make_sheet.py, as make_order.main() writes it: the picture is a card-free still of the film."""
    s = dict(mod.sheet_meta(f, sc['map_span_m']), hero=os.path.join(out, 'stills', 'still_3.jpg'), map=os.path.join(build, 'sheet_map.jpg'),
             slope=os.path.join(build, 'sheet_slope.png'), rows=mod.sheet_rows(f))
    sj = os.path.join(work, 'sheet.json')
    json.dump(s, open(sj, 'w'))
    return sj


def film(key, out, public_sample, look=None, lang='en', only=None):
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
    geo, shapes = local_geo(work, sc)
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
    make_order.gather_facts = lambda *a, **k: dict(f, _geo=geo)                # main() takes _geo out again before it writes facts.json
    mask0 = make_order.land_mask

    def land_mask(build_, sc_, sfha):
        """main() asks for the flood mask here, just before film_v2.build(): paint all our masks and tell the film
        (through the same geo dict) which ones exist."""
        g = film_geo(work, build_, sc_, mask0)
        geo.clear(); geo.update(g)
        return bool(g.get('flood_mask'))
    make_order.land_mask = land_mask
    make_order.make_cards = lambda facts, public_sample=False: be.make_cards(facts, public_sample)
    make_order.overlay = lambda facts, cards, public_sample=False: be.overlay(facts, cards, public_sample)
    make_order.sample_leaks = be.sample_leaks
    make_order.sheet_rows = be.sheet_rows
    make_order.is_home = be.is_home
    v2 = film_v2_module()
    if v2 is not None:
        use_flemish_film(v2)
    if lang == 'nl':
        make_order.SCENE_QS += LINE_NL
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
                + (['--look', look] if look else []) + (['--only', only] if only else []))
    make_order.main()
    if only:                                # some formats only: make_order.main() stops after the render, the sheet and the check still follow
        make_order.run([sys.executable, os.path.join(HERE, 'make_sheet.py'), order_sheet(be, f, out, work, build, sc), os.path.join(out, 'property_sheet.pdf')])
        sys.exit(subprocess.run([sys.executable, os.path.abspath(__file__), '--qa', out, '--out', out, '--only', only]).returncode)


def qa(out, only=None):
    """qa.py on a Flemish order: the same rules, with the figures checked against the Flemish facts."""
    import runpy
    if json.load(open(os.path.join(out, 'overlay.json'))).get('lang') == 'nl':        # the order says itself in which language it is
        import dutch
        dutch.use('BE')
    v2 = film_v2_module()
    if v2 is not None:
        use_flemish_film(v2)
    import public_sample
    public_sample.sample_leaks = be.sample_leaks        # qa.py imports it by name: a Flemish sample is checked for street, number, postcode and key
    sys.argv = ['qa.py', out] + (['--only', only] if only else [])
    runpy.run_path(os.path.join(HERE, 'qa.py'), run_name='__main__')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--capakey'); ap.add_argument('--lat', type=float); ap.add_argument('--lon', type=float)
    ap.add_argument('--out', required=True)
    ap.add_argument('--public-sample', action='store_true', help='a sample we publish: no street, house number, parcel key or price in the video texts')
    ap.add_argument('--film', action='store_true', help='render the full order through make_order.py on the kept scene')
    ap.add_argument('--look', choices=['v2', 'v1'], help='with --film: passed on to make_order.py (its default is the edited film, v2)')
    ap.add_argument('--rebuild', action='store_true'); ap.add_argument('--refresh-facts', action='store_true'); ap.add_argument('--keep-raw', action='store_true')
    ap.add_argument('--buildings', action='store_true', help='raise the houses from measured laser heights (relief3d.py); for homes and parcels in a village')
    ap.add_argument('--no-sheet', action='store_true')
    ap.add_argument('--view', default='--r 6 --pitch 45 --az 200', help='hero_photo.py camera for the picture on the sheet')
    ap.add_argument('--qa', metavar='ORDER_DIR', help='run qa.py on a finished Flemish order (used by --film)')
    ap.add_argument('--lang', choices=['en', 'nl'], default='en', help='the language of the film and the sheet (dutch.py); overlay.json then says so and qa.py checks it')
    ap.add_argument('--only', help='with --film: only these formats, e.g. land,port (no square, no teaser); the sheet and the check still follow')
    a = ap.parse_args()
    if a.qa:
        return qa(os.path.abspath(a.qa), a.only)
    out = os.path.abspath(a.out); os.makedirs(out, exist_ok=True)
    key = a.capakey
    if not key:
        if a.lat is None or a.lon is None:
            ap.error('give --capakey, or --lat and --lon')
        from pyproj import Transformer
        key = be.parcel_at(*Transformer.from_crs(4326, be.EPSG_L72, always_xy=True).transform(a.lon, a.lat))
    key = key.strip().upper(); be.parse_capakey(key)
    sc = build_scene(key, out, a.rebuild, a.keep_raw)
    if a.lang == 'nl':
        import dutch
        gj = os.path.join(paths(out)[1], 'geo.json')
        dutch.DATE = os.path.getmtime(gj) if os.path.exists(gj) and not a.refresh_facts else None       # the day the registers were asked, not the day of the render
        dutch.use('BE')
    if a.buildings:
        raise_buildings(paths(out)[1], paths(out)[3], 'be', a.lang)
    f, ov = dossier(key, out, sc, a.public_sample, a.refresh_facts)
    if a.film:
        return film(key, out, a.public_sample, a.look, a.lang, a.only)
    if not a.no_sheet:
        print('sheet:', sheet(f, out, sc, a.view.split()))
    print('scene:', paths(out)[3])
    print('facts:', os.path.join(out, 'facts.json'))


if __name__ == '__main__':
    main()
