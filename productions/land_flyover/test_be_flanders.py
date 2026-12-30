#!/usr/bin/env python3
"""Tests for the Flanders dossier (be_flanders.py, be_order.py).

  python3 test_be_flanders.py        (plain asserts; also collected by pytest; no network)

What must hold: metric texts, an honest flood card (the open maps are not the P-/G-score), zoning in Dutch with an
English gloss, facts.json in the shape the film and qa.py read (and without the word qa.py refuses), a public sample
of a home that shows no street, house number, parcel key or price, a sheet that says where each missing document is
requested, and a driver that still finds the functions of make_order.py it replaces.
"""
import json, os, struct, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import be_flanders as be
from shapely.geometry import Polygon, LineString, box


# ------------------------------------------------------------------ fixtures (invented parcels, no real address)
def facts(home=False):
    f = {'country': 'BE', 'region': 'Flanders', 'municipality': 'Voorbeeldgem', 'province': 'East Flanders', 'nis': '45065',
         'county': 'Voorbeeldgem', 'capakey': '45027A0035/00A000', 'prop_id': '45027A0035/00A000',
         'department': 'VOORBEELDGEM 1 AFD/DORP/', 'section': 'A', 'parcel_number': '35A',
         'area_m2': 18517.0, 'gis_acres': 18517.0 / 4046.86, 'outline_acres': 18517.0 / 4046.86, 'legal_acres': None,
         'lat': 50.88, 'lon': 3.73, 'elev_m': [22.4, 31.2], 'dem': '1m', 'situs': None, 'city': None,
         'slope': {'median_pct': 6.0, 'p90_pct': 14.0, 'acres_lt15': 4.3, 'acres_15_30': 0.25, 'acres_ge30': 0.02, 'largest_lt15_acres': 4.1, 'dem': '1m'},
         'imagery': {'fine': 'omw-2026-15cm', 'outer': 'omw-2026-15cm', 'label': 'Flanders orthophoto winter 2026 (15 cm)', 'layer': 'OMWRGB26VL', 'res_m': 0.15},
         'frontage_m': 84.0, 'access_road': 'Molenstraat', 'access_roads': ['Molenstraat'],
         'buildings': {'main': 0, 'annex': 0, 'footprint_m2': 0.0},
         'zoning': {'status': 'ok', 'gewestplan': [{'code': '0900', 'nl': 'agrarische gebieden', 'share': 0.62, 'plan': 'origineel gewestplan Oudenaarde'},
                                                   {'code': '0701', 'nl': 'natuurgebieden', 'share': 0.38, 'plan': 'origineel gewestplan Oudenaarde'}],
                    'rup': [], 'overlays': []},
         'flood': {'status': 'sampled', 'points': 40, 'nog': {'Overstroombaar vanuit waterloop': 0.55}, 'rog': 0.2, 'designated': 0.0, 'wor': None},
         'water': {'name': 'Zwalmbeek', 'category': 'Geklasseerd, eerste categorie', 'distance_m': 0.0},
         'nature': [{'kind': 'VEN', 'name': 'De Midden- en Benedenloop van de Zwalm', 'share': 0.4}],
         'heritage': [], 'preemption': [], 'subdivision': [], 'soil_files': {'status': 'ok', 'files': []},
         'housing_registers': None, 'agri_region': 'Zandleemstreek',
         'near': {'schools': [['Basisschool De Voorbeeld', 1350.0, 'Gewoon lager onderwijs']], 'kern': {'type': 'kleine woonconcentraties', 'distance_m': 420.0}},
         'address': None}
    if home:
        f.update({'area_m2': 1250.0, 'gis_acres': 1250.0 / 4046.86, 'outline_acres': 1250.0 / 4046.86, 'frontage_m': 22.0,
                  'access_road': 'Kerkstraat', 'access_roads': ['Kerkstraat'], 'buildings': {'main': 1, 'annex': 1, 'footprint_m2': 164.0},
                  'zoning': {'status': 'ok', 'gewestplan': [{'code': '0102', 'nl': 'woongebieden met landelijk karakter', 'share': 1.0, 'plan': 'x'}], 'rup': [], 'overlays': []},
                  'flood': {'status': 'sampled', 'points': 25, 'nog': {}, 'rog': 0.0, 'designated': 0.0, 'wor': None},
                  'water': {'name': 'Molenbeek', 'category': 'Geklasseerd, tweede categorie', 'distance_m': 310.0}, 'nature': [],
                  'address': {'street': 'Kerkstraat', 'number': '12', 'postcode': '9999', 'text': 'Kerkstraat 12, 9999 Voorbeeldgem'},
                  'housing_registers': {'status': 'ok', 'hits': []}})
    return f


# ------------------------------------------------------------------ small pure helpers
def test_capakey():
    k = be.parse_capakey('45027B0311/00N000')
    assert k == {'department': '45027', 'section': 'B', 'ground': 311, 'bis': 0, 'exponent': 'N', 'power': 0, 'number': '311N'}
    assert be.parse_capakey('45040B0003/00_000')['number'] == '3'
    assert be.parse_capakey('45027B0309/00P002')['number'] == '309P2'
    assert be.parse_capakey('45027B0309/02P002')['number'] == '309/2P2'
    for bad in ('', '22548', '45027B311', None):
        try:
            be.parse_capakey(bad); raise AssertionError('accepted ' + repr(bad))
        except ValueError:
            pass


def test_province_from_nis():
    assert be.province('45065') == 'East Flanders' and be.province('24104') == 'Flemish Brabant'
    assert be.province('11002') == 'Antwerp' and be.province('34022') == 'West Flanders' and be.province('73109') == 'Limburg'
    assert be.province('62063') is None          # Liège: not Flanders, the dossier refuses it


def test_area_texts_are_metric():
    assert be.area_text(18517) == '1.85 ha'
    assert be.area_text(1250) == '1,250 m²'
    assert be.area_text(9990) == '9,990 m²' and be.area_text(10000) == '1.00 ha'
    assert be.area_long(18517) == '18,517 m² (1 ha 85 a 17 ca)'
    assert be.area_long(1250) == '1,250 m² (12 a 50 ca)'
    assert be.dist_text(84) == '85 m' and be.dist_text(1350) == '1.4 km' and be.dist_text(6) == '6 m' and be.dist_text(0) == '0 m'


def test_tile_grid_is_aligned_and_covers():
    t = be.tile_grid(100.03, 200.07, 100.03 + 700, 200.07 + 650, 0.15, 2048)
    xs = sorted({b[0] for b, w, h in t}); ys = sorted({b[1] for b, w, h in t})
    assert all(w <= 2048 and h <= 2048 for b, w, h in t)
    assert min(b[0] for b, w, h in t) <= 100.03 and max(b[2] for b, w, h in t) >= 800.03
    assert min(b[1] for b, w, h in t) <= 200.07 and max(b[3] for b, w, h in t) >= 850.07
    for b, w, h in t:                                    # whole pixels of exactly the asked size, on the 0.15 m grid
        assert abs((b[2] - b[0]) / w - 0.15) < 1e-9 and abs((b[3] - b[1]) / h - 0.15) < 1e-9
        assert abs(round(b[0] / 0.15) * 0.15 - b[0]) < 1e-6
    assert len(t) == len(xs) * len(ys) == 9             # no overlap, no gap: 3 x 3 tiles of 307.2 m
    area = sum((b[2] - b[0]) * (b[3] - b[1]) for b, w, h in t)
    assert abs(area - (max(b[2] for b, w, h in t) - xs[0]) * (max(b[3] for b, w, h in t) - ys[0])) < 1e-3


def test_tiff_from_multipart():
    tiff = b'II*\x00' + struct.pack('<I', 8) + b'payload' * 10
    body = b'--wcs\r\nContent-Type: text/xml\r\nContent-ID: GML-Part\r\n\r\n<gml/>\r\n--wcs\r\nContent-Type: image/tiff\r\nContent-ID: x\r\n\r\n' + tiff + b'\r\n--wcs--'
    assert be.tiff_from_multipart(body) == tiff
    assert be.tiff_from_multipart(tiff) == tiff                      # a bare TIFF passes through
    try:
        be.tiff_from_multipart(b'<ServiceException>too large</ServiceException>'); raise AssertionError('no error')
    except ValueError as e:
        assert 'too large' in str(e)


def test_fix_text():
    assert be.fix_text('Ruyskensveld â\x80\x93 Campus') == 'Ruyskensveld – Campus'
    assert be.fix_text('Gewoon lager onderwijs') == 'Gewoon lager onderwijs' and be.fix_text('Terweeënstraat') == 'Terweeënstraat'
    assert be.fix_text(None) is None and be.fix_text(' \r\n') == ''


# ------------------------------------------------------------------ geometry
def test_shares_and_frontage():
    p = box(0, 0, 100, 50)
    assert be.share_by(p, [(box(-10, -10, 40, 60), 'a'), (box(40, -10, 200, 60), 'b'), (box(500, 500, 600, 600), 'c')]) == {'b': 0.6, 'a': 0.4}
    assert be.share_by(p, []) == {}
    road = LineString([(-50, -6), (150, -6)])                         # centreline 6 m south of the lot
    side = LineString([(106, -50), (106, 100)])                       # a second road 6 m east
    fr = be.frontage(p, [(road, 'Molenstraat', 103), (side, 'Kouter', 103)], reach=12)
    assert abs(fr['frontage_m'] - (100 + 50 + 2 * 12 * 0)) < 30 and fr['access_roads'] == ['Molenstraat', 'Kouter']
    assert be.frontage(p, [(LineString([(-50, -6), (150, -6)]), 'nvt', 114)], reach=12) == {'frontage_m': 0.0, 'access_road': None, 'access_roads': []}   # a footpath is no access road
    assert be.frontage(p, [(LineString([(-50, -80), (150, -80)]), 'Ver', 103)], reach=12)['frontage_m'] == 0.0


def test_never_the_whole_length_on_two_streets_when_there_are_more():
    p = box(0, 0, 100, 50)
    A, B, C = (LineString([(-50, -6), (150, -6)]), 'Molenstraat', 103), (LineString([(106, -50), (106, 100)]), 'Kouter', 103), (LineString([(-6, -50), (-6, 100)]), 'Kerkstraat', 103)
    two, three = be.frontage(p, [A, B], reach=12), be.frontage(p, [A, B, C], reach=12)
    assert two['road_count'] == 2 and three['road_count'] == 3 and len(three['access_roads']) == 2
    f = dict(facts(), **three)
    card = lambda f: [m for m in be.moments(f) if m['id'] == 'frontage'][0]['s']
    assert card(f) == 'Along 3 roads, the longest stretch on Molenstraat.' and card(dict(facts(), **two)) == 'Along Molenstraat and Kouter.'
    row = {k: v for k, v, _ in be.sheet_rows(f)}['Road frontage']
    assert row.endswith('along 3 roads, the longest stretch on Molenstraat') and be.public_facts(f)['road_count'] == 3
    unnamed = be.frontage(p, [A, (B[0], None, 103)], reach=12)            # a road without a name is a road too
    assert unnamed['road_count'] == 2 and card(dict(facts(), **unnamed)) == 'Along 2 roads, the longest stretch on Molenstraat.'
    longest = be.frontage(p, [(A[0], None, 103), B], reach=12)
    assert card(dict(facts(), **longest)) == 'Along 2 roads, one of them Kouter.'


def test_sample_points_inside():
    p = Polygon([(0, 0), (100, 0), (100, 20), (20, 20), (20, 100), (0, 100)])       # an L: the centroid lies outside
    pts = be.sample_points(p, 40)
    assert 25 <= len(pts) <= 60 and all(p.contains(__import__('shapely').geometry.Point(x, y)) for x, y in pts)
    assert len(be.sample_points(box(0, 0, 3, 3), 40)) >= 1                                       # a tiny lot still gets a point


# ------------------------------------------------------------------ zoning and flood wording
def test_zoning_gloss():
    assert be.zoning_en('0900', 'agrarische gebieden') == 'Agricultural area'
    assert be.zoning_en('0901', 'landschappelijk waardevolle agrarische gebieden') == 'Agricultural area of landscape value'
    assert be.zoning_en('0100', 'woongebieden') == 'Residential area'
    assert be.zoning_en('0102', 'woongebieden met landelijk karakter') == 'Residential area with rural character'
    assert be.zoning_en('0105', 'woonuitbreidingsgebieden') == 'Residential expansion area (not yet buildable as such)'
    assert be.zoning_en('0701', 'natuurgebieden') == 'Nature area'
    assert be.zoning_en('4711', 'een zeldzame zone') is None                         # unknown code: Dutch only, nothing guessed
    z = be.zoning_main(facts()['zoning'])
    assert z == {'en': 'Agricultural area', 'nl': 'agrarische gebieden', 'share': 0.62, 'mixed': True}
    assert be.zoning_main({'status': 'failed'}) is None


def test_flood_summary_never_claims_a_score_or_safety():
    s = be.flood_summary(facts()['flood'])
    assert s['share'] == 0.55 and s['card_v'] == '≈ 55% flood-prone' and 'P-score' in s['card_s']
    dry = be.flood_summary(facts(home=True)['flood'])
    assert dry['share'] == 0 and dry['card_v'] == 'Not on the open flood maps'
    for x in (s, dry):
        t = json.dumps(x).lower()
        assert 'no risk' not in t and 'safe' not in t and 'waterinfo' in t
        assert 'P-score' in x['sheet'] and 'G-score' in x['sheet']
    na = be.flood_summary({'status': 'failed'})
    assert na['card_v'] == 'Not available' and na['share'] is None
    # the class "crossed by a river but no trace of flooding" is not flood-prone ground
    d = be.flood_summary({'status': 'sampled', 'points': 30, 'nog': {'Doorkruist door rivier maar geen sporen van overstroombaarheid': 1.0}, 'rog': 0, 'designated': 0})
    assert d['share'] == 0
    assert not be.nog_prone('Van natuure niet overstroombaar') and be.nog_prone('Overstroombaar vanuit waterloop')
    c = be.flood_summary({'status': 'sampled', 'points': 40, 'rog': 0, 'designated': 0, 'nog': {
        'Van natuure niet overstroombaar': 0.65, 'Combinatie overstroombaar vanuit waterloop - overstroombaar door afspoelend exces-hemelwater': 0.4}})
    assert c['share'] == 0.4 and c['card_v'] == '≈ 40% flood-prone'              # a combined class is flood-prone ground too


# ------------------------------------------------------------------ cards, overlay, sheet
def texts(ov):
    return ' | '.join(be.overlay_texts(ov))


def test_land_cards():
    f = facts()
    c = be.make_cards(f)
    assert len(c) == 6 and [x['k'] for x in c][:3] == ['Size', 'Terrain', 'Road frontage']
    assert c[0]['v'] == '1.85 ha' and '18,517 m²' in c[0]['s'] and 'no building' in c[0]['s']
    assert c[1]['v'] == 'Mostly level' and '1 m lidar' in c[1]['s']
    assert c[2]['v'] == '≈ 85 m' and c[2]['s'] == 'on Molenstraat'
    assert c[3]['k'] == 'Flood maps (VMM)' and c[3]['v'] == '≈ 55% flood-prone'
    assert c[4] == {'k': 'Zoning (gewestplan)', 'v': 'Agricultural area', 's': 'agrarische gebieden · 62% · rest: nature area'}
    assert all(len(x['v']) <= 28 and len(x['s']) <= 74 for x in c), [x for x in c if len(x['v']) > 28 or len(x['s']) > 74]   # a card is one short line
    assert c[5]['k'] == 'Protected nature' and c[5]['v'] == 'VEN network' and '40%' in c[5]['s']
    t = ' '.join(x['k'] + x['v'] + x['s'] for x in c)
    assert 'acre' not in t and ' ft' not in t and '$' not in t and ' mi' not in t          # metric only
    f['nature'] = []
    assert be.make_cards(f)[5] == {'k': 'Water nearby', 'v': 'Zwalmbeek', 's': 'along the boundary · 1st-category watercourse'}
    f['water'] = None
    assert be.make_cards(f)[5] == {'k': 'Elevation', 'v': '22–31 m', 's': 'above sea level (TAW) · from 1 m lidar'}


def test_home_cards_and_overlay():
    f = facts(home=True)
    assert be.is_home(f) and not be.is_home(facts())
    c = be.make_cards(f)
    assert [x['k'] for x in c] == ['Lot size', 'Lot terrain', 'Street frontage', 'Flood maps (VMM)', 'Zoning (gewestplan)', 'Nearest school']
    assert c[0]['v'] == '1,250 m²' and 'house' in c[0]['s'] and '164 m²' in c[0]['s']
    assert c[5]['v'] == '1.4 km' and 'Basisschool De Voorbeeld' in c[5]['s']
    assert c[4]['v'] == 'Rural residential area' and c[4]['s'] == 'woongebieden met landelijk karakter · whole parcel'
    assert all(len(x['v']) <= 28 and len(x['s']) <= 74 for x in c)
    ov = be.overlay(f, c)
    assert ov['loc']['k'] == 'Voorbeeldgem, East Flanders · Belgium' and ov['loc']['t'] == 'Home on 1,250 m² in Voorbeeldgem'
    assert ov['pin'] == '1,250 m² lot' and len(ov['credit']) == 2 and 'Digitaal Vlaanderen' in ov['credit'][0]
    assert 'orthophoto 2026' in ov['credit'][0] and len(ov['credit'][0]) <= 200 and ov['loc']['s'] == 'school 1.4 km · rural residential area'
    assert set(ov) >= {'loc', 'pin', 'cards', 'end', 'credit'}            # the keys scene.html draws
    land = be.overlay(facts(), be.make_cards(facts()))
    assert land['loc']['t'] == '1.85 ha in Voorbeeldgem' and land['pin'] == '1.85 ha'


def test_public_sample_shows_no_street_number_key_or_price():
    f = facts(home=True)
    c = be.make_cards(f, public_sample=True)
    ov = be.overlay(f, c, public_sample=True)
    t = texts(ov).lower()
    assert ov['public_sample'] is True and len(c) == 6
    assert 'kerkstraat' not in t and '45027' not in t and '9999' not in t and '€' not in t and '$' not in t
    assert [x for x in c if x['k'] == 'Street frontage'][0]['s'] == 'of street frontage · GRB road data'
    assert be.sample_leaks(ov, f) == []
    # 26 Dec: a home names no school and no watercourse either (with the municipality they find the house); a customer's film does
    pub, own2 = be.moments(f, True), be.moments(f)
    names = ' | '.join(be.overlay_texts({'cards': pub})).lower()
    assert 'molenbeek' not in names and 'voorbeeld,' not in names and 'primary school, in a straight line' in names and 'a 2nd-category watercourse' in names, names
    assert sum('nearby' in l for l in be.sample_leaks({'cards': own2}, f)) >= 3
    assert not any('nearby' in l for l in be.sample_leaks({'cards': be.moments(facts())}, facts()))          # open land may name its brook
    # a customer's own order names the street; the leak check catches each private thing
    own = be.overlay(f, be.make_cards(f))
    assert any('street name' in l for l in be.sample_leaks(own, f))
    bad = json.loads(json.dumps(ov)); bad['loc']['s'] = 'Parcel 45027A0035/00A000 · Kerkstraat 12 · € 395,000'
    why = ' ; '.join(be.sample_leaks(bad, f))
    assert 'parcel key' in why and 'street name' in why and 'price' in why and 'house number' in why
    # the US checker of qa.py reads the same facts and must catch the street too
    from public_sample import sample_leaks as us_leaks
    assert us_leaks(own, f) and us_leaks(ov, f) == []


def test_sheet_rows_say_where_missing_documents_come_from():
    for home in (False, True):
        f = facts(home)
        rows = be.sheet_rows(f)
        assert all(len(r) == 3 and all(isinstance(x, str) and x for x in r) for r in rows) and len(rows) <= 17      # one page
        lab = [r[0] for r in rows]
        for need in ('Location', 'Parcel', 'Size', 'Buildings', 'Elevation & slope', 'Zoning', 'Flood maps', 'P-score / G-score', 'Soil', 'Pre-emption', 'Not in open data'):
            assert any(l.startswith(need) for l in lab), need
        d = {r[0]: r[1] for r in rows}
        assert 'waterinfo.vlaanderen.be/informatieplicht' in d['P-score / G-score'] and 'not' in d['P-score / G-score'].lower()
        soil = [r[1] for r in rows if r[0].startswith('Soil')][0]
        assert 'bodemattest' in soil and 'OVAM' in soil and 'request it from OVAM' in soil
        nd = d['Not in open data']
        for w in ('To request', 'kadastraal inkomen', 'FPS Finance', 'stedenbouwkundig uittreksel', 'municipality of Voorbeeldgem'):
            assert w in nd, w
        assert ('EPC' in nd) == home
        assert ('VIVOO' in d['Buildings']) == home                          # the housing-quality registers only matter for a house
        t = json.dumps(rows)
        assert 'acres deeded' not in t and 'FEMA' not in t and 'Texas' not in t
    f = facts(); f['zoning'] = {'status': 'failed'}; f['flood'] = {'status': 'failed'}; f['nature'] = None; f['heritage'] = None
    d = {r[0]: r[1] for r in be.sheet_rows(f)}
    assert d['Zoning (gewestplan)'].startswith('Not available') and d['Flood maps (VMM)'].startswith('Not available')
    assert d['Nature'].startswith('Not available') and d['Heritage'].startswith('Not available')       # a failed lookup is never "none"


def test_sheet_meta():
    m = be.sheet_meta(facts(), 250.0)
    assert m['title'] == '1.85 ha · Voorbeeldgem, East Flanders (Belgium)' and 'Texas' not in json.dumps(m)
    assert 'Digitaal Vlaanderen' in m['disclaimer'] and 'not a surveyor' in m['disclaimer'] and 'P-score' in m['disclaimer']
    assert m['page'] == 'A4' and '1.3' not in m['hero_caption']                 # a Belgian sheet prints on A4, and the relief is the real one
    for home in (False, True):                                                   # metric on the sheet too: no feet, acres or miles
        t = ' | '.join(' '.join(r) for r in be.sheet_rows(facts(home))) + json.dumps(be.sheet_meta(facts(home), 250.0))
        assert not be.IMPERIAL.search(t), be.IMPERIAL.search(t)
    h = be.sheet_meta(facts(home=True), 120.0)
    assert h['title'] == 'Home on 1,250 m² · Kerkstraat 12, Voorbeeldgem'       # the private sheet carries the address, on one title line


def test_facts_shape_for_film_and_qa():
    for home in (False, True):
        f = facts(home)
        for k in ('gis_acres', 'outline_acres', 'legal_acres', 'county', 'prop_id', 'lat', 'lon', 'elev_m', 'slope', 'dem', 'imagery', 'frontage_m', 'access_roads', 'situs'):
            assert k in f, k
        t = json.dumps(be.public_facts(f)).lower()
        for w in ('owner', 'mail_addr', 'name_care'):            # qa.py fails an order on these words
            assert w not in t
    assert be.clean_poi({'NAAM': 'Basisschool X', 'POITYPE': 'Gewoon lager onderwijs', 'AUTTYPE': 'owner', 'EMAIL': 'a@b.be', 'TELEFOON': '1'}) == {'name': 'Basisschool X', 'type': 'Gewoon lager onderwijs'}


def test_plan_sizes():
    p = be.download_plan(104789.0, 174995.0, 105.0)
    assert p['native']['res'] == 0.15 and p['mid']['res'] == 0.6 and 3.0 <= p['outer']['res'] <= 3.3
    assert p['L2'] == 620.0 and p['L1'] == 1500.0 and p['OUTER'] == 6400.0             # the same extents prep.py derives
    for k, half in (('native', 620), ('mid', 1500), ('outer', 6400)):
        b = p[k]['bbox']
        assert b[0] <= 104789 - half * 1.02 and b[2] >= 104789 + half * 1.02 and b[1] <= 174995 - half * 1.02 and b[3] >= 174995 + half * 1.02
    assert len(p['native']['tiles']) <= 36 and len(p['mid']['tiles']) <= 16 and len(p['outer']['tiles']) <= 16
    big = be.download_plan(104789.0, 174995.0, 900.0)
    assert big['L2'] == 1710.0 and big['OUTER'] == 9000.0


def test_v2_moments_are_metric_sourced_and_private():
    for home in (False, True):
        f = facts(home)
        ms = be.moments(f)
        ids = [m['id'] for m in ms]
        assert ids[0] == 'title' and ids[-2:] == ['request', 'summary'] and ids[1:4] == ['size', 'frontage', 'gentle'] and 'flood' in ids and 'zoning' in ids
        assert ('school' in ids) == home and ('nature' in ids) == (not home) and 'water' in ids
        assert all(m.get('src') for m in ms[1:-1])                                   # every fact names its source
        t = ' | '.join(be.overlay_texts({'cards': ms}))
        assert 'acre' not in t and ' ft' not in t and '$' not in t and 'Texas' not in t and 'County' not in t and 'mile' not in t
        fl = [m for m in ms if m['id'] == 'flood'][0]
        assert be.NOT_SCORE in fl['s'] and 'P-score, G-score' in fl['s'] and 'safe' not in (fl['v'] + fl['s']).lower()
        rq = [m for m in ms if m['id'] == 'request'][0]                               # the papers that are not open data, each with its office
        assert '(overstromingsrapport)' in rq['s'] and '(bodemattest)' in rq['s'] and '(stedenbouwkundig uittreksel)' in rq['s'] and ('EPC' in rq['s']) == home
        assert 'waterinfo.vlaanderen.be' in rq['src'] and 'OVAM' in rq['src'] and 'municipality' in rq['src'] and ('seller' in rq['src']) == home
        pub = be.moments(f, public_sample=True)
        ov = {'loc': {'k': pub[0]['k'], 't': pub[0]['v'], 's': ''}, 'cards': pub[1:-1], 'end': pub[-1]['v'], 'credit': be.credits_v2(f, 1.3, True)}
        assert be.sample_leaks(ov, f) == []
        assert any('street name' in l for l in be.sample_leaks({'cards': ms}, f))    # the customer's own film names the street
    ms = be.moments(facts())
    by = {m['id']: m for m in ms}
    assert by['title']['k'] == 'Voorbeeldgem · East Flanders, Belgium'
    assert by['title']['v'] == '1.85 ha of land in Voorbeeldgem' and by['size']['v'] == '1.85 ha' and by['frontage']['labels'] == ['85 m']
    assert by['size']['k'] == 'Size' and '18,517 m²' in by['size']['s']
    assert by['flood']['v'] == '55% flood-prone' and 'floods by nature' in by['flood']['s']
    # zoning: plain English, the plan's Dutch name between brackets, the split with its shares, and the two labels drawn on the land
    assert by['zoning']['k'] == 'Zoning' and by['zoning']['v'] == 'Agricultural area'
    assert by['zoning']['s'] == 'Zoning plan (gewestplan): 62% agricultural area, 38% nature area.' and by['zoning']['labels'] == ['62% farmland', '38% nature']
    assert by['nature']['v'] == '40% of the lot' and 'Flemish Ecological Network (VEN)' in by['nature']['s']
    assert by['water']['v'] == 'Zwalmbeek' and by['water']['s'] == 'A 1st-category watercourse, on the boundary.' and by['water']['labels'] == ['Zwalmbeek']
    assert 'preempt' not in by
    pre = {m['id']: m for m in be.moments(dict(facts(), preemption=['Vlaams Ecologisch Netwerk'], preemption_share=0.4))}['preempt']
    assert pre['v'] == 'The Flemish Region may buy first' and 'voorkooprecht' in pre['k'].lower() and pre['s'] == 'On 40% of the lot, at the same price and conditions.'
    assert by['elevation']['v'] == '22–31 m' and by['elevation']['labels'] == ['Low point', 'High point'] and 'rise of 9 m' in by['elevation']['s'].lower()
    flat = {m['id']: m for m in be.moments(dict(facts(), elev_m=[16.6, 19.8], slope=dict(facts()['slope'], acres_lt15=4.57)))}
    assert 'elevation' not in flat and flat['gentle']['v'] == 'Level ground' and flat['gentle']['s'] == '17–20 m above sea level, nearly flat.'
    assert by['summary']['v'] == '1.85 ha in Voorbeeldgem, with 85 m of road frontage.'
    hm = {m['id']: m for m in be.moments(facts(home=True), public_sample=True)}
    assert hm['zoning']['s'] == 'In the zoning plan (gewestplan): zoned for housing and for farms.' and hm['zoning']['v'] == 'Rural residential area'
    assert hm['water']['v'] == '310 m away' and hm['water']['labels'] == ['Watercourse, 310 m'] and hm['school']['labels'] == ['School, 1.4 km'] and hm['frontage']['s'] == 'The side of the lot along the street.'
    cr = be.credits_v2(facts(), 1.3)
    assert len(cr) == 3 and cr[0].startswith('Sources: Digitaal Vlaanderen (orthophoto 2026') and '1.3×' in cr[1] and 'P- or G-score' in cr[1]
    assert be.built_up(facts(home=True)) and not be.built_up(dict(facts(), near={'buildings_200m': 2})) and be.built_up(dict(facts(), near={'buildings_200m': 9}))


def test_zone_names_and_colours():
    assert be.zone_singular('landschappelijk waardevolle agrarische gebieden') == 'landschappelijk waardevol agrarisch gebied'
    assert be.zone_singular('woongebieden met landelijk karakter') == 'woongebied met landelijk karakter'
    assert be.zone_singular('natuurgebieden met wetenschappelijke waarde of natuurreservaten') == 'natuurgebied met wetenschappelijke waarde of natuurreservaat'
    assert be.zone_singular("gebieden voor ambachtelijke bedrijven en kmo's") == "gebied voor ambachtelijke bedrijven en kmo's"
    assert be.zone_singular('iets onbekends') == 'iets onbekends'
    assert be.zone_label({'code': '0901', 'share': 0.765}) == '76% farmland' and be.zone_label({'code': '0701', 'share': 0.23}) == '23% nature'
    assert be.ZONE_COLORS['01'][0] > be.ZONE_COLORS['01'][1] and be.ZONE_COLORS['09'][2] < 0.5 and be.ZONE_COLORS['07'][1] > be.ZONE_COLORS['07'][0]   # red, yellow, green: the plan's own colours


def test_frontage_counts_only_what_lies_along_the_road():
    """395 m became 315 m on the Zwalm meadow: side lines that leave the road and the boundary behind a neighbour's
    plot were counted."""
    road = LineString([(-50, -6), (150, -6)])
    lot = box(0, 0, 100, 50)
    assert abs(be.frontage(lot, [(road, 'Molenstraat', 103)], reach=25)['frontage_m'] - 100) < 0.5        # not the first 19 m of both side lines
    notch = Polygon([(20, 0), (100, 0), (100, 50), (0, 50), (0, 15), (20, 15)])                          # somebody's 20 x 15 m plot sits in the corner on the road
    fr = be.frontage(notch, [(road, 'Molenstraat', 103)], reach=25, neighbours=[box(0, 0, 20, 15)])
    assert abs(fr['frontage_m'] - 80) < 0.5
    edge = be.frontage_edge(notch, [(road, 'Molenstraat', 103)], reach=25, neighbours=[box(0, 0, 20, 15)])
    assert abs(edge.length - 80) < 0.5 and edge.bounds[0] >= 19.9 and edge.bounds[3] <= 0.01
    assert be.frontage(lot, [(road, 'Molenstraat', 103)], reach=25, neighbours=[lot])['frontage_m'] > 99       # the lot itself in the neighbour list is ignored


def test_flood_shape_from_sample_points():
    lot = box(0, 0, 100, 100)
    pts = be.sample_points(lot, 100)
    assert be.flood_points(1186) == 40 and be.flood_points(27342) == 109 and be.flood_points(900000) == 110
    g = be.prone_cells(pts, [y > 50 for x, y in pts], lot)
    assert abs(g.area - 5000) < 300 and g.within(lot.buffer(0.01)) and g.bounds[1] > 45
    assert be.prone_cells(pts, [False] * len(pts), lot) is None
    whole = be.prone_cells(pts, [True] * len(pts), lot)
    assert whole.area > 9900


def test_v2_film_plan_follows_the_film_rules():
    """With film_v2.py present the Flemish moments must pass its own rule check (no rendering): a film as long as its
    moments need (46 to 66 s), every drawing on the land only when its shape is there."""
    import be_order
    v2 = be_order.film_v2_module()
    if v2 is None:
        return
    for home in (False, True):
        f = facts(home)
        f['near']['buildings_200m'] = 14 if home else 3
        f['preemption'], f['preemption_share'] = ([], None) if home else (['Vlaams Ecologisch Netwerk'], 0.4)
        sc = {'radius_m': 28.0 if home else 130.0, 'tex_m': 0.151, 'outer_m': 6400.0, 'center_utm': [0, 0], 'low_xy': [-10, 40], 'high_xy': [20, -60], 'mask': {'half': 150, 'px': 1024}}
        geo = {'frontage': [[[0, 0], [50, 0]]], 'flood_mask': True, 'nature_mask': True, 'preempt_mask': True, 'school_xy': [400.0, 900.0],
               'zones': [{'code': '0900', 'family': '09', 'xy': [10.0, 5.0]}, {'code': '0701', 'family': '07', 'xy': [-40.0, 30.0]}],
               'water': {'lines': [[[-200.0, 70.0], [200.0, 75.0]]], 'near_xy': [0.0, 72.0] if not home else [-300.0, 60.0]}}
        ov = be_order.film_overlay(f, sc, geo, public_sample=home)
        assert v2.film_issues(ov, f) == [] and ov['loc']['k'] == 'Voorbeeldgem · East Flanders, Belgium'
        assert ov['film']['built_up'] is home and 46 <= ov['film']['total'] <= 66 and ov['film']['spot'] == (be.V2_SPOT if home else 0.0)
        assert ov['film']['credits']['t1'] <= ov['film']['total'] and all(s[-1]['c1'] == ov['film']['total'] for s in ov['film']['shots'].values())
        t = ' | '.join(be.overlay_texts(ov))
        assert 'Texas' not in t and 'acres' not in t and ('Kerkstraat' not in t)
        assert be.fact_check(ov, f) == []
        wrong = json.loads(json.dumps(ov)); wrong['cards'][0]['v'] = '9.99 ha'
        assert any(x.startswith('size:') for x in be.fact_check(wrong, f))            # a figure that is not in facts.json is caught
        feet = json.loads(json.dumps(ov)); feet['cards'][1]['s'] = 'about 280 ft along the road'
        assert any(x.startswith('not metric') for x in be.fact_check(feet, f))        # no feet, acres or miles in a Flemish film
        by = {m['id']: m for m in ov['cards']}
        assert by['frontage']['show']['kind'] == 'frontage' and by['frontage']['show']['lines'] == [[[0, 0], [50, 0]]]
        assert by['request']['shot'] == 'E' and by['zoning']['shot'] == 'D' and by['flood']['shot'] == 'C'
        if home:
            assert by['school']['show'] == {'kind': 'town', 'xy': [400.0, 900.0], 'label': 'School, 1.4 km'}
            assert by['water']['show']['kind'] == 'town' and 'show' not in by['flood'] and 'show' not in by['zoning']      # nothing to tint: not on the maps, one zone
        else:
            assert by['flood']['show'] == {'kind': 'tint', 'channel': 'flood'} and by['nature']['show']['channel'] == 'nature' and by['preempt']['show']['channel'] == 'preempt'
            z = by['zoning']['show']
            assert z['channel'] == 'zones' and z['colors'] == [be.ZONE_COLORS['09'], be.ZONE_COLORS['07']] and [m['label'] for m in z['marks']] == ['62% farmland', '38% nature']
            assert by['water']['show']['kind'] == 'water' and by['water']['show']['label'] == 'Zwalmbeek'
        bare = be_order.film_overlay(f, sc, {}, public_sample=home)                   # no shapes kept: the same texts, nothing drawn but the size
        assert v2.film_issues(bare, f) == [] and [m.get('show', {}).get('kind') for m in bare['cards']].count('fill') == 1
        assert all(m.get('show', {}).get('kind') in (None, 'fill', 'elev') for m in bare['cards'])
    long = dict(facts(), preemption=['Vlaams Ecologisch Netwerk'], preemption_share=0.4, elev_m=[10.0, 40.0], access_roads=['Molenstraat', 'Lange Akkerstraat', 'Oude Baan'])
    long['zoning'] = dict(long['zoning'], rup=[{'name': 'x', 'zone': 'y', 'share': 0.5}])
    ms = be.moments(long)
    assert be.pick_total(ms) == 66.0                                                  # more than fits: the film stops at 66 s and schedule() drops in V2_DROP order
    kept = [m['id'] for m in v2.schedule(ms, 66.0)[0]]
    assert 'elevation' not in kept and kept[0] == 'title' and kept[-1] == 'summary' and 'zoning' in kept and 'flood' in kept


def test_masks_and_local_geo(tmp=None):
    """geo.json (WGS84) -> the scene's own metres and the two mask images the film tints."""
    import tempfile, be_order
    from PIL import Image
    from pyproj import Transformer
    from shapely.geometry import mapping, Point
    import shapely, numpy as np
    d = tempfile.mkdtemp()
    work, build = d, os.path.join(d, 'build'); os.makedirs(build)
    cx, cy = 551000.0, 5636800.0
    sc = {'epsg': 32631, 'center_utm': [cx, cy], 'radius_m': 70.0, 'mask': {'half': 100.0, 'px': 256}, 'poly': [[-50, -50], [50, -50], [50, 50], [-50, 50], [-50, -50]]}
    Image.new('L', (256, 256), 255).save(os.path.join(build, 'gentle.png'))
    t = Transformer.from_crs(32631, 4326, always_xy=True)
    ll = lambda g: mapping(shapely.transform(g, lambda a: np.column_stack(t.transform(a[:, 0] + cx, a[:, 1] + cy))))
    json.dump({'frontage': [[list(t.transform(cx - 50, cy - 50)), list(t.transform(cx + 50, cy - 50))]],
               'flood': ll(box(-50, 0, 50, 50)), 'nature': ll(box(-50, 20, 50, 50)), 'preempt': ll(box(-50, 20, 50, 50)),
               'zones': [{'code': '0701', 'geom': ll(box(-50, 20, 50, 50))}, {'code': '0901', 'geom': ll(box(-50, -50, 50, 20))}],
               'water': ll(LineString([(-150, 60), (150, 60)])), 'school': ll(Point(300, 400))}, open(os.path.join(work, 'geo.json'), 'w'))
    geo = be_order.film_geo(work, build, sc)
    assert geo['flood_mask'] and geo['nature_mask'] and geo['preempt_mask']
    assert [z['family'] for z in geo['zones']] == ['09', '07']                                     # largest first, whatever the order in the file
    assert abs(geo['frontage'][0][0][0] + 50) < 0.2 and abs(geo['school_xy'][0] - 300) < 0.2 and abs(geo['school_xy'][1] - 400) < 0.2
    assert abs(geo['water']['near_xy'][1] - 60) < 0.2 and len(geo['water']['lines']) == 1
    m1 = Image.open(os.path.join(build, 'mask.png')); m2 = Image.open(os.path.join(build, 'mask2.png'))
    px = lambda im, x, y: im.getpixel((int((x + 100) / 200 * 256), int((100 - y) / 200 * 256)))
    assert px(m1, 0, 35)[1] > 200 and px(m1, 0, -35)[1] < 30 and px(m1, 0, 35)[2] > 200 and px(m1, 0, 5)[2] < 30 and px(m1, 0, 0)[0] > 200
    assert px(m2, 0, -20)[0] > 200 and px(m2, 0, 35)[0] < 30 and px(m2, 0, 35)[1] > 200 and px(m2, 0, 35)[2] > 200
    import shutil; shutil.rmtree(d)
    assert be_order.film_geo(d, os.path.join(d, 'build'), sc) == {}                                # no geo.json: nothing to draw, no error


def test_the_coarse_photo_never_carries_black_ground():
    """26 Dec: fetch_ortho() painted the coarse photo black under the near one; the resampling mixed that black in and
    drew a thin dark line across the fields. The ground is now left out (photo_tiles.py)."""
    import io, tempfile
    import numpy as np, rasterio
    from PIL import Image
    plan = {'native': {'res': 0.5, 'bbox': (100, 100, 200, 200), 'tiles': [((100, 100, 200, 200), 200, 200)]},
            'mid': {'res': 1.0, 'tiles': [((0, 0, 300, 300), 300, 300)]}, 'outer': {'res': 3.0, 'tiles': [((-300, -300, 600, 600), 300, 300)]}}
    def http(url, params=None, **k):
        b = io.BytesIO(); Image.new('RGB', (params['width'], params['height']), (90, 120, 80)).save(b, 'TIFF'); return b.getvalue()
    keep, d = be.http, tempfile.mkdtemp()
    try:
        be.http = http
        be.fetch_ortho(plan, d, log=lambda *a: None)
    finally:
        be.http = keep
    seen = np.zeros((300, 300), bool)
    for n in os.listdir(os.path.join(d, 'img')):
        with rasterio.open(os.path.join(d, 'img', n)) as r:
            assert r.read().min() >= 80, n
            x0, y0, x1, y1 = (int(v) for v in r.bounds)
            seen[y0:y1, x0:x1] = True
    assert seen.all()                                        # and no gap between the near photo and the coarse one


def test_driver_finds_what_it_replaces():
    """be_order.py --film runs make_order.main() with the Belgian data and texts put in the place of the Texas ones.
    If the film code is rewritten and one of these names goes, this fails here instead of in the middle of a render."""
    import be_order
    missing = be_order.missing_hooks()
    assert missing == [], f'make_order.py / fetch.py no longer have: {missing}'


if __name__ == '__main__':
    n = 0
    for k, v in sorted(globals().items()):
        if k.startswith('test_') and callable(v):
            v(); n += 1
    print(f'ok ({n} tests)')
