#!/usr/bin/env python3
"""Tests for the Netherlands dossier (nl_pdok.py, nl_order.py).

  python3 test_nl_pdok.py        (plain asserts; also collected by pytest; no network)

What must hold: a kadastrale aanduiding is read the way the Kadaster writes it; heights are NAP and a polder is said
to lie below sea level only when it does; metric texts; zoning (bestemming) in Dutch with an English gloss and only
from plans in force; a water-safety text that never claims a flood rating or safety; facts.json in the shape the film
and qa.py read; a public sample of a home that shows no street, house number, postcode, village, kadastrale aanduiding
or value; a sheet that says where every missing document is requested; and a driver that still finds the functions of
make_order.py, film_v2.py and be_order.py it relies on.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nl_pdok as nl
from shapely.geometry import Polygon, LineString, box


# ------------------------------------------------------------------ fixtures (invented parcels, no real address)
def facts(home=False):
    f = {'country': 'NL', 'region': 'Netherlands', 'municipality': 'Voorbeeldgemeente', 'county': 'Voorbeeldgemeente', 'province': 'Noord-Holland',
         'kad': 'VBD00 K 123', 'prop_id': 'VBD00 K 123', 'geo_id': '', 'kad_gemeente': 'Voorbeelddorp', 'kad_code': 'VBD00', 'section': 'K', 'parcel_number': '123',
         'kad_area_m2': 42460, 'kad_area_kind': 'Vastgesteld', 'area_m2': 42455.0, 'gis_acres': 42455.0 / 4046.86, 'outline_acres': 42455.0 / 4046.86,
         'legal_acres': None, 'legal_desc': '', 'market_value': None, 'land_value': None, 'imp_value': None, 'situs': None, 'city': None,
         'lat': 52.56, 'lon': 4.93, 'radius_m': 190.0, 'elev_m': [-4.31, -3.84], 'dem': '1m',
         'slope': {'median_pct': 0.6, 'p90_pct': 2.0, 'acres_lt15': 10.49, 'acres_15_30': 0.0, 'acres_ge30': 0.0, 'largest_lt15_acres': 10.49, 'dem': '1m'},
         'imagery': {'fine': 'pdok-orthohr-8cm', 'outer': 'pdok-orthohr-8cm', 'label': 'PDOK aerial photo 2026 (8 cm)', 'layer': 'Actueel_orthoHR', 'res_m': 0.08, 'year': 2026},
         'frontage_m': 212.0, 'access_road': 'Voorbeeldweg', 'access_roads': ['Voorbeeldweg'],
         'buildings': {'count': 0, 'main': 0, 'annex': 0, 'footprint_m2': 0.0, 'items': []},
         'zoning': {'status': 'ok', 'zones': [{'code': '09', 'group': 'agrarisch', 'nl': 'Agrarisch', 'share': 1.0}], 'double': ['Waarde - Archeologie 4'],
                    'plan': {'name': 'Buitengebied 2012', 'id': 'NL.IMRO.0000.BPBUITEN-VA01', 'date': '2021-10-26', 'status': 'vastgesteld'},
                    'build': None, 'bouwvlak_m2': None},
         'water': {'ditch_m': 560.0, 'name': None, 'category': None, 'distance_m': 0.0},
         'water_board': {'name': 'Hoogheemraadschap Voorbeeld', 'peilgebied': 'Voorbeeldpolder'},
         'safety': {'status': 'ok', 'ror': True, 'dike': {'name': 'Voorbeelddijk', 'category': 'regionaal', 'distance_m': 1850.0}, 'zone': None, 'zone_share': 0},
         'nature': [], 'nature_near': {'name': 'Voorbeeldmeer', 'kind': 'VR', 'distance_m': 2400.0},
         'heritage': [{'type': 'UNESCO World Heritage', 'name': 'Droogmakerij De Voorbeeld', 'share': 1.0}], 'wkpb': [],
         'crop': {'crop': 'Grasland, blijvend', 'category': 'Grasland', 'year': 2025, 'share': 0.97},
         'soil': {'code': 'Mn25A', 'name': 'Kalkrijke poldervaaggronden; lichte klei'}, 'foundation': None,
         'near': {'buildings_200m': 2}, 'address': None, 'woonplaats': None}
    if home:
        f.update({'kad': 'VBD00 C 928', 'prop_id': 'VBD00 C 928', 'section': 'C', 'parcel_number': '928', 'kad_area_m2': 2274, 'area_m2': 2252.8,
                  'gis_acres': 2252.8 / 4046.86, 'outline_acres': 2252.8 / 4046.86, 'radius_m': 45.0, 'elev_m': [0.62, 2.95],
                  'slope': {'median_pct': 3.0, 'p90_pct': 9.0, 'acres_lt15': 0.55, 'acres_15_30': 0.005, 'acres_ge30': 0.0, 'largest_lt15_acres': 0.55, 'dem': '1m'},
                  'frontage_m': 31.0, 'access_road': 'Dijkstraat', 'access_roads': ['Dijkstraat'], 'province': 'Utrecht',
                  'buildings': {'count': 2, 'main': 1, 'annex': 1, 'footprint_m2': 232.0,
                                'items': [{'year': 1975, 'use': 'woonfunctie', 'status': 'Pand in gebruik', 'footprint_m2': 180.0, 'floor_m2': 164, 'height_m': 7.6},
                                          {'year': 1990, 'use': None, 'status': 'Pand in gebruik', 'footprint_m2': 52.0, 'floor_m2': None, 'height_m': 3.1}]},
                  'zoning': {'status': 'ok', 'zones': [{'code': '01', 'group': 'wonen', 'nl': 'Wonen', 'share': 1.0}], 'double': ['Waterstaat - Waterkering', 'Waarde - Archeologie 6'],
                             'plan': {'name': 'Kernen Voorbeeld', 'id': 'NL.IMRO.0000.BPKERNEN-VA01', 'date': '2020-06-25', 'status': 'geconsolideerd'},
                             'build': {'bouwhoogte_m': 10.0, 'goothoogte_m': 6.0}, 'bouwvlak_m2': 410.0},
                  'water': {'ditch_m': 0.0, 'name': 'Lek', 'category': 'rivier', 'distance_m': 260.0},
                  'safety': {'status': 'ok', 'ror': True, 'dike': {'name': 'Voorbeeldwaard', 'category': 'primair', 'distance_m': 38.0}, 'zone': 'Beschermingszone A', 'zone_share': 0.64},
                  'nature_near': {'name': 'Uiterwaarden Voorbeeld', 'kind': 'HR', 'distance_m': 140.0}, 'heritage': [], 'crop': None, 'soil': None,
                  'foundation': 'Kwetsbaar gebied - 40-60 %', 'near': {'buildings_200m': 41}, 'woonplaats': 'Voorbeelddorp',
                  'address': {'street': 'Dijkstraat', 'number': '12', 'postcode': '9999ZZ', 'town': 'Voorbeelddorp', 'text': 'Dijkstraat 12, 9999ZZ Voorbeelddorp'}})
    return f


# ------------------------------------------------------------------ small pure helpers
def test_kadastrale_aanduiding():
    assert nl.parse_kad('BSR00 I 258') == {'code': 'BSR00', 'gemeente': None, 'section': 'I', 'number': 258, 'text': 'BSR00 I 258'}
    assert nl.parse_kad('bsr00-i-258')['text'] == 'BSR00 I 258'
    assert nl.parse_kad('Beemster I 258') == {'code': None, 'gemeente': 'Beemster', 'section': 'I', 'number': 258, 'text': 'Beemster I 258'}
    assert nl.parse_kad("'s-Gravenhage AB 12")['gemeente'] == "'s-Gravenhage" and nl.parse_kad("'s-Gravenhage AB 12")['section'] == 'AB'
    assert nl.parse_kad('Nieuwer-Amstel K 7')['gemeente'] == 'Nieuwer-Amstel'
    for bad in ('', '258', 'BSR00 258', 'Beemster I', None, '45027B0311/00N000'):
        try:
            nl.parse_kad(bad); raise AssertionError('accepted ' + repr(bad))
        except ValueError:
            pass


def test_utm_zone_by_longitude():
    assert nl.utm_epsg(4.9) == 32631 and nl.utm_epsg(5.99) == 32631 and nl.utm_epsg(6.0) == 32632 and nl.utm_epsg(7.1) == 32632


def test_nap_wording():
    assert nl.nap(-4.14) == '−4.1 m NAP' and nl.nap(0.04) == '0.0 m NAP' and nl.nap(2.95) == '+3.0 m NAP'
    below = nl.nap_headline([-4.31, -3.84])
    assert below == {'v': '4.1 m below sea level', 'below': True}, below
    assert nl.nap_headline([0.62, 2.95]) == {'v': '0.6 to 3.0 m above sea level', 'below': False}
    mixed = nl.nap_headline([-0.6, 0.4])
    assert mixed['below'] is False and 'around sea level' in mixed['v'], mixed
    assert nl.nap_headline([1.21, 1.24])['v'] == '1.2 m above sea level'
    assert '−4.3 to −3.8 m NAP' in nl.nap_range([-4.31, -3.84])


def test_area_and_plan_sizes():
    assert nl.area_text(42455) == '4.25 ha' and nl.area_text(2252.8) == '2,253 m²'
    assert nl.area_long(42460) == '42,460 m² (4 ha 24 a 60 ca)'
    p = nl.download_plan(124000.0, 508000.0, 190.0, 0.08)
    assert p['native']['res'] == 0.08 and all(w <= 2500 and h <= 2500 for _, w, h in p['native']['tiles'])
    half = (p['native']['bbox'][2] - p['native']['bbox'][0]) / 2
    assert half >= p['L2'] * 1.06, 'the photo must cover the near texture after the turn from RD to UTM'
    assert p['mid']['res'] >= 0.5 and p['outer']['res'] >= 2.5
    big = nl.download_plan(124000.0, 508000.0, 900.0, 0.08)
    assert big['native']['res'] > 0.2, 'a very large parcel is not fetched at 8 cm (the texture could not show it)'
    assert len(big['native']['tiles']) <= 80


def test_fill_gaps():
    import numpy as np
    a = np.array([[1.0, np.nan, 3.0], [np.nan, np.nan, 3.0], [1.0, np.nan, np.nan]], np.float32)
    b, share = nl.fill_gaps(a)
    assert not np.isnan(b).any() and abs(share - 5 / 9) < 1e-6 and b[0, 0] == 1.0 and b[2, 2] == 3.0
    c, s0 = nl.fill_gaps(np.full((2, 2), np.nan, np.float32))
    assert s0 == 1.0 and np.isnan(c).all()


def test_ditch_length_along_the_boundary():
    parcel = box(0, 0, 100, 50)
    water = [box(-4, -10, 0, 60), box(0, 50, 100, 53), box(300, 300, 310, 310)]       # west side and north side
    d = nl.ditch_along(parcel, water)
    assert 140 <= d['ditch_m'] <= 160, d
    assert d['edge'] is not None and d['edge'].length > 100
    assert nl.ditch_along(parcel, [box(300, 300, 310, 310)])['ditch_m'] == 0


def test_never_the_whole_length_on_two_roads_when_there_are_more():
    p = box(0, 0, 100, 50)
    R = [(LineString([(-50, -6), (150, -6)]), 'Voorbeeldweg', None), (LineString([(106, -50), (106, 100)]), 'Dijkweg', None), (LineString([(-6, -50), (-6, 100)]), 'Molenweg', None)]
    f = dict(facts(), **nl.frontage(p, R, 12)); assert f['road_count'] == 3
    assert [m for m in nl.moments(f) if m['id'] == 'frontage'][0]['s'] == 'Along 3 roads, the longest stretch on Voorbeeldweg.'
    assert {k: v for k, v, _ in nl.sheet_rows(f)}['Road frontage'].endswith('along 3 roads, the longest stretch on Voorbeeldweg') and nl.public_facts(f)['road_count'] == 3


def test_public_strips_do_not_block_frontage():
    parcel = box(0, 0, 100, 50)
    verge = box(0, -8, 100, 0)                              # the road's own parcel with verge and ditch
    neighbour = box(100, 0, 160, 50)
    road_surface = [box(-50, -8, 200, -2)]
    keep = nl.blocking_neighbours([verge, neighbour], road_surface)
    assert keep == [neighbour], 'a parcel that is mostly road or water is public domain, not a neighbour in between'
    fr = nl.frontage(parcel, [(LineString([(-50, -5), (200, -5)]), 'Voorbeeldweg', None)], 12, keep)
    assert 95 <= fr['frontage_m'] <= 101 and fr['access_road'] == 'Voorbeeldweg', fr


# ------------------------------------------------------------------ bestemming
def test_zoning_picks_the_plan_in_force():
    sq = box(0, 0, 100, 100)
    feats = [
        {'layer': 'enkelbestemming', 'geom': box(0, 0, 70, 100), 'p': {'naam': 'Agrarisch', 'bestemmingshoofdgroep': 'agrarisch', 'datum': '2021-10-26', 'planstatus': 'vastgesteld', 'plangebied': 'P2', 'dossierstatus': 'geheel onherroepelijk in werking'}},
        {'layer': 'enkelbestemming', 'geom': box(70, 0, 100, 100), 'p': {'naam': 'Natuur', 'bestemmingshoofdgroep': 'natuur', 'datum': '2021-10-26', 'planstatus': 'vastgesteld', 'plangebied': 'P2'}},
        {'layer': 'enkelbestemming', 'geom': box(0, 0, 100, 100), 'p': {'naam': 'Agrarisch - oud', 'bestemmingshoofdgroep': 'agrarisch', 'datum': '2012-01-01', 'planstatus': 'vastgesteld', 'plangebied': 'P1'}},
        {'layer': 'enkelbestemming', 'geom': box(0, 0, 100, 100), 'p': {'naam': 'Wonen', 'bestemmingshoofdgroep': 'wonen', 'datum': '2026-01-01', 'planstatus': 'ontwerp', 'plangebied': 'P3'}},
        {'layer': 'dubbelbestemming', 'geom': sq, 'p': {'naam': 'Waarde - Archeologie 4', 'datum': '2021-10-26', 'planstatus': 'vastgesteld', 'plangebied': 'P2'}},
        {'layer': 'dubbelbestemming', 'geom': sq, 'p': {'naam': 'Waarde - Archeologie 4', 'datum': '2012-01-01', 'planstatus': 'vastgesteld', 'plangebied': 'P1'}},
        {'layer': 'dubbelbestemming', 'geom': sq, 'p': {'naam': 'Waarde - Ontwerp', 'datum': '2026-01-01', 'planstatus': 'ontwerp', 'plangebied': 'P3'}},
        {'layer': 'bouwvlak', 'geom': box(10, 10, 30, 30), 'p': {'datum': '2021-10-26', 'planstatus': 'vastgesteld', 'plangebied': 'P2'}},
        {'layer': 'maatvoering', 'geom': box(10, 10, 30, 30), 'p': {'maatvoering': '"maximum bouwhoogte (m)"="10", "maximum goothoogte (m)"="6"', 'datum': '2021-10-26', 'planstatus': 'vastgesteld', 'plangebied': 'P2'}},
        {'layer': 'bestemmingsplangebied', 'geom': sq, 'p': {'naam': 'Buitengebied 2012 herziening', 'plangebied': 'P2', 'identificatie': 'P2', 'datum': '2021-10-26', 'planstatus': 'vastgesteld'}},
    ]
    z, shapes = nl.zoning_from(sq, feats)
    assert z['status'] == 'ok' and [(x['nl'], x['share'], x['code']) for x in z['zones']] == [('Agrarisch', 0.7, '09'), ('Natuur', 0.3, '07')], z
    assert z['double'] == ['Waarde - Archeologie 4'], 'a draft plan (ontwerp) is never shown as the zoning'
    assert z['build'] == {'bouwhoogte_m': 10.0, 'goothoogte_m': 6.0} and z['bouwvlak_m2'] == 400.0
    assert z['plan']['name'] == 'Buitengebied 2012 herziening' and z['plan']['date'] == '2021-10-26'
    assert len(shapes) == 2 and abs(shapes[0][1].area - 7000) < 1
    empty, _ = nl.zoning_from(sq, [])
    assert empty == {'status': 'none', 'zones': [], 'double': [], 'plan': None, 'build': None, 'bouwvlak_m2': None}
    assert nl.zone_code('tuin') != nl.zone_code('wonen') and nl.zone_code('tuin') in nl.ZONE_COLORS and nl.zone_code('tuin') in nl.ZONES_LABEL, 'house and garden get two colours'
    assert nl.zoning_en('agrarisch') == 'Agricultural' and nl.zoning_en('wonen') == 'Residential' and nl.zoning_en('iets nieuws') is None
    assert nl.parse_maatvoering('"maximum bouwhoogte (m)"="10", "maximum goothoogte (m)"="6"') == {'bouwhoogte_m': 10.0, 'goothoogte_m': 6.0}
    assert nl.parse_maatvoering('"maximum bebouwingspercentage (%)"="40"') == {'bebouwing_pct': 40.0}


# ------------------------------------------------------------------ water safety: never a rating, never "safe"
def test_safety_never_claims_a_rating_or_safety():
    for f in (facts(), facts(True)):
        s = nl.safety_summary(f)
        txt = (s['v'] + ' ' + s['s'] + ' ' + s['sheet']).lower()
        assert 'not a flood-risk rating' in txt and 'liwo' in txt, s
        assert ' safe' not in txt and 'no risk' not in txt and 'no flood' not in txt, s
    home = nl.safety_summary(facts(True))
    assert 'dike' in home['v'].lower() and 'beschermingszone' in home['s'].lower() and 'permit' in home['s'].lower(), home
    assert 'primary dike' in home['s'] and 'primair' not in home['s'], 'the category is said in English in the film'
    failed = dict(facts(), safety={'status': 'failed'})
    assert nl.safety_summary(failed)['v'] == 'Not available'


# ------------------------------------------------------------------ cards, moments, privacy
def test_land_moments():
    f = facts()
    ms = nl.moments(f)
    by = {m['id']: m for m in ms}
    assert ms[0]['id'] == 'title' and 'Netherlands' in ms[0]['k'] and '4.25 ha' in ms[0]['v'] and ms[-1]['id'] == 'summary'
    assert by['elevation']['v'] == '4.1 m below sea level' and '−4.3 to −3.8 m NAP' in by['elevation']['s']
    assert 'Agricultural' in by['zoning']['v'] and '(bestemmingsplan)' in by['zoning']['s'] and by['zoning']['k'] == 'Zoning'
    assert by['water']['labels'] and '560 m' in by['water']['v'] and by['water']['labels'] == ['Ditch']
    assert 'UNESCO' in by['heritage']['v'] + by['heritage']['s']
    assert by['crop']['v'] == 'Grassland' and '2025' in by['crop']['s']
    assert 'permanent grassland' in by['crop']['s'] and nl.crop_text({'crop': 'Iets onbekends'}) == 'another crop (Iets onbekends)'
    assert 'request' in by and 'Kadaster' in by['request']['s'] and 'LIWO' in by['request']['s']
    for m in ms:
        assert m['id'] in nl.V2_SHOTS, m['id']
        if m['id'] not in ('title', 'summary'):
            assert m.get('src'), m['id'] + ' has no source line'
        for t in (m['k'], m['v'], m['s']):
            assert not nl.IMPERIAL.search(t), t


def test_home_moments_and_public_sample():
    f = facts(True)
    ms = nl.moments(f, public_sample=True)
    by = {m['id']: m for m in ms}
    assert 'Home on 2,253 m²' in ms[0]['v'] and 'Voorbeeldgemeente' in ms[0]['v']
    assert by['built']['v'] == 'Built in 1975' and '164 m²' in by['built']['s'] and '8 m high' in by['built']['s']
    assert 'dike' in by['dike']['v'].lower() and 'Not a flood-risk rating' in by['dike']['s']
    assert '10 m' in by['zoning']['s'] and 'Residential' in by['zoning']['v']
    ov = {'loc': {'k': ms[0]['k'], 't': ms[0]['v'], 's': ''}, 'cards': ms[1:-1], 'end': ms[-1]['v'], 'credit': nl.credits_v2(f, 1.0, True)}
    assert nl.sample_leaks(ov, f) == [], nl.sample_leaks(ov, f)
    private = nl.moments(f, public_sample=False)
    ov2 = {'loc': {'k': private[0]['k'], 't': private[0]['v'], 's': ''}, 'cards': private[1:-1], 'end': private[-1]['v'], 'credit': []}
    assert any('street name' in x for x in nl.sample_leaks(ov2, f)), 'the private film names the street; the check must see it'


def test_public_sample_check_sees_every_private_fact():
    f = facts(True)
    def leaks(text):
        return nl.sample_leaks({'loc': {'k': '', 't': '', 's': ''}, 'cards': [{'id': 'x', 'k': 'k', 'v': text, 's': ''}], 'end': '', 'credit': []}, f)
    assert leaks('Along Dijkstraat.') and leaks('Dijkstraat 12') and any('house number' in x for x in leaks('Dijkstraat 12'))
    assert leaks('9999 ZZ') and leaks('9999ZZ'), 'postcode with and without the space'
    assert leaks('Parcel C 928') and leaks('VBD00 C 928') and leaks('sectie C nummer 928')
    assert leaks('In Voorbeelddorp'), 'the village (woonplaats, kadastrale gemeente) is narrower than the municipality'
    assert leaks('WOZ value on request') and leaks('€ 450.000') and leaks('Asking price 450 000 euro')
    assert leaks('Built in 1975 in Voorbeeldgemeente') == [], 'the municipality and the building year may be shown'
    assert leaks('928 m² of garden') == [], 'a bare number is not the parcel'


def test_a_home_sample_names_no_water_and_no_protected_area():
    f = dict(facts(True), water={'name': 'Voorbeeldrivier', 'distance_m': 195.0}, nature_near={'name': 'Voorbeeldboezem', 'distance_m': 255.0}, nature=[],
             heritage=[{'type': 'Rijksmonument', 'name': 'Hoeve Voorbeeld'}])
    wrap = lambda ms: {'loc': {'k': ms[0]['k'], 't': ms[0]['v'], 's': ''}, 'cards': ms[1:-1], 'end': ms[-1]['v'], 'credit': [], 'public_sample': True}
    pub = {m['id']: m for m in nl.moments(f, public_sample=True)}
    assert nl.sample_leaks(wrap(list(pub.values())), f) == []
    assert pub['water']['v'] == '195 m away' or '200 m away' == pub['water']['v'], pub['water']
    assert pub['nature']['s'].startswith('A European protected area') and pub['heritage']['v'] == 'National monument' and 'Hoeve' not in pub['heritage']['s']
    assert not [x for x in nl.fact_check(wrap(list(pub.values())), f) if x.startswith(('water', 'nature'))]
    assert sum('nearby' in x for x in nl.sample_leaks(wrap(nl.moments(f)), f)) >= 3
    assert nl.sample_leaks({'loc': {}, 'cards': nl.make_cards(f, True), 'end': '', 'credit': []}, f) == []


def test_cards_and_overlay_v1():
    for home in (False, True):
        f = facts(home)
        cards = nl.make_cards(f, public_sample=home)
        assert len(cards) == 6 and all(c['k'] and c['v'] and c['s'] for c in cards), cards
        ov = nl.overlay(f, cards, public_sample=home)
        assert 'Netherlands' in ov['loc']['k'] and len(ov['credit']) == 2 and 'PDOK' in ov['credit'][0]
        for t in nl.overlay_texts(ov):
            assert not nl.IMPERIAL.search(t), t


def test_fact_check_catches_a_wrong_figure():
    f = facts()
    ms = nl.moments(f)
    ov = {'loc': {'k': ms[0]['k'], 't': ms[0]['v'], 's': ms[0]['s']}, 'cards': ms[1:-1], 'end': ms[-1]['v'], 'credit': []}
    assert nl.fact_check(ov, f) == [], nl.fact_check(ov, f)
    wrong = json.loads(json.dumps(ov))
    for m in wrong['cards']:
        if m['id'] == 'elevation':
            m['v'] = '2.0 m below sea level'
    assert any(x.startswith('elevation') for x in nl.fact_check(wrong, f))
    above = dict(f, elev_m=[0.5, 0.9])
    assert any('below sea level' in x for x in nl.fact_check(ov, above)), 'below sea level may only be said when the whole lot is'
    imperial = json.loads(json.dumps(ov)); imperial['cards'][0]['s'] = '10.5 acres'
    assert any('not metric' in x for x in nl.fact_check(imperial, f))


# ------------------------------------------------------------------ sheet
def test_sheet_rows_say_where_missing_documents_come_from():
    for home in (False, True):
        f = facts(home)
        rows = nl.sheet_rows(f)
        assert all(len(r) == 3 and all(isinstance(x, str) and x for x in r) for r in rows), rows
        assert len(rows) <= 19, 'more rows do not fit on one page'
        txt = ' '.join(b for _, b, _ in rows)
        for need in ('Kadaster', 'LIWO', 'Omgevingsloket', 'bodemloket', 'NAP', 'not a flood-risk rating'):
            assert need.lower() in txt.lower(), need
        if home:
            for need in ('WOZ', 'energielabel', '1975', 'Dijkstraat 12', 'Beschermingszone A', '10 m'):
                assert need in txt, need
        else:
            assert 'Grasland, blijvend' in txt and 'UNESCO' in txt and 'below sea level' in txt
    failed = dict(facts(), zoning={'status': 'failed'}, nature=None, heritage=None, wkpb=None, buildings=None, crop=None, soil=None, safety={'status': 'failed'})
    txt = ' '.join(b for _, b, _ in nl.sheet_rows(failed))
    assert txt.count('Not available') >= 4 and 'No Natura 2000' not in txt, 'a lookup that failed is never reported as "none"'


def test_sheet_meta():
    m = nl.sheet_meta(facts(), 760.0)
    assert m['page'] == 'A4' and '4.25 ha' in m['title'] and 'Noord-Holland' in m['title'] and 'CC BY 4.0' in m['disclaimer'] and 'not a survey' in m['disclaimer'].lower()
    h = nl.sheet_meta(facts(True), 300.0)
    assert 'Dijkstraat 12' in h['title'], 'the private sheet of a home carries its address'
    hp = nl.sheet_meta(facts(True), 300.0, private_mark=True)
    assert hp['sub'].startswith('PRIVATE')


def test_facts_shape_for_film_and_qa():
    f = facts(True)
    for k in ('county', 'prop_id', 'gis_acres', 'outline_acres', 'area_m2', 'elev_m', 'slope', 'dem', 'imagery', 'lat', 'lon', 'municipality'):
        assert k in f, k
    out = nl.public_facts(f)
    assert out == f and out is not f
    try:
        nl.public_facts(dict(f, raw={'OWNER_NAME': 'x'})); raise AssertionError('a raw owner field was stored')
    except ValueError:
        pass
    assert nl.is_home(f) and not nl.is_home(facts()) and nl.built_up(f) and not nl.built_up(facts())


def test_building_height_from_surface_minus_ground():
    import numpy as np
    dsm = np.full((40, 40), 1.0, np.float32); dtm = np.full((40, 40), 1.0, np.float32)
    dsm[10:30, 10:30] = 8.6; dtm[10:30, 10:30] = np.nan           # AHN has no ground under a building
    inside = np.zeros((40, 40), bool); inside[10:30, 10:30] = True
    assert nl.height_from(dsm, dtm, inside) == 7.6
    assert nl.height_from(dsm, np.full((40, 40), np.nan, np.float32), inside) is None


# ------------------------------------------------------------------ the driver
def test_geo_json_and_masks(tmp=None):
    """nl_order writes geo.json in the shape be_order.local_geo() reads; the dike zone travels on the channel the
    film draws as a hatch (preempt)."""
    import tempfile, nl_order
    geo = {'frontage_rd': LineString([(124000, 508000), (124100, 508000)]), 'water_rd': LineString([(124000, 508050), (124100, 508050)]),
           'zones_rd': [('09', box(124000, 508000, 124070, 508050)), ('07', box(124070, 508000, 124100, 508050))], 'dike_rd': box(124000, 508000, 124100, 508020), 'nature_rd': None}
    gj = nl_order.geo_json(geo)
    assert len(gj['frontage']) == 1 and 4.9 < gj['frontage'][0][0][0] < 5.0 and 52.5 < gj['frontage'][0][0][1] < 52.6
    assert gj['preempt']['type'] == 'Polygon' and [z['code'] for z in gj['zones']] == ['09', '07'] and 'nature' not in gj and gj['water']['type'] == 'LineString'
    json.dumps(gj)


def test_ditch_label_never_stands_on_the_road():
    lot = [[[0, 0], [100, 0], [100, 80], [0, 80], [0, 0]]]
    at = nl.ditch_label_at(lot, [[[0, 0], [100, 0]]])
    assert at == [50.0, 80.0], at
    assert nl.ditch_label_at([[[0, 0], [100, 0]]], [[[0, 0], [100, 0]]]) is None


def test_tone_lifts_the_fields_and_keeps_no_data_black():
    import numpy as np
    a = np.zeros((3, 2, 2), np.uint8); a[:, 1] = np.array([50, 75, 60])[:, None]
    b = nl.tone(a)
    assert (b[:, 0] == 0).all() and (b[:, 1] > a[:, 1]).all() and b[0, 1, 0] - 50 > b[2, 1, 0] - 60


def test_north_is_up_in_the_plan_shot():
    import math, film_v2, nl_order
    nl_order.use_dutch_film(film_v2)
    ov = film_v2.build(facts(), {'radius_m': 190.0, 'tex_m': 0.15, 'outer_m': 6400.0}, {})
    b = [s for s in ov['film']['shots']['land'] if s['id'] == 'B'][0]
    assert math.cos(math.radians(b['a']['az'])) > 0.95, b


def test_driver_finds_what_it_replaces():
    """nl_order.py --film runs make_order.main() with the Texas lookups replaced, and reuses the mask and geometry code
    of be_order.py. If make_order.py, fetch.py, film_v2.py or be_order.py lose one of these names, this fails here
    instead of in the middle of a paid order."""
    import nl_order
    missing = nl_order.missing_hooks()
    assert missing == [], 'nl_order.py --film must follow: ' + ', '.join(missing)
    for name in nl_order.NL_FILM_NAMES:
        assert hasattr(nl, name), 'nl_pdok.' + name


if __name__ == '__main__':
    n = 0
    for k, v in sorted(globals().items()):
        if k.startswith('test_') and callable(v):
            v(); n += 1
            print('ok', k)
    print(n, 'tests passed')
