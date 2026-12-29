#!/usr/bin/env python3
"""Tests for the Florida and Montana dossiers (us_open.py, us_order.py).

  python3 test_us_open.py        (plain asserts; also collected by pytest; no network)

What must hold: no field about people is asked for, stored or shown; each state's record is read the right way (Florida's
county numbers, Montana's appraisal by productivity); shoreline, streams and public land are measured, and what is not in
the data is said to be missing; no Texan source, rate or wording; every figure in the film is the one in facts.json.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import film_v2
import us_open as us
from shapely.geometry import Polygon, box

SC = {'radius_m': 260.0, 'tex_m': 0.6, 'outer_m': 6400.0, 'low_xy': [230, 0], 'high_xy': [-230, 0], 'mask': {'half': 300, 'px': 1024}, 'center_utm': [0, 0]}


def facts(state='FL', **kw):
    """An invented lot."""
    f = {'country': 'US', 'state': state, 'prop_id': '01-02-03-0000-0040-0000', 'geo_id': '', 'legal_desc': 'Section 5, Township 9 S, Range 23 E', 'gis_acres': 15.2, 'outline_acres': 15.2, 'legal_acres': 15.0,
         'land_use': None, 'use_desc': 'acreage not zoned agricultural', 'year_built': None, 'situs': None, 'city': None, 'lat': 29.7, 'lon': -82.0, 'parcel_year': '2026',
         'market_value': 210000.0, 'land_value': 210000.0, 'imp_value': 0.0, 'buildings_roll': 0, 'land_classes': {}, 'sale': None, 'tax_est': None,
         'elev_ft': ['80', '110'], 'elev_m': [24.4, 33.5], 'dem': '1m', 'slope': {'median_pct': 4.0, 'p90_pct': 9.0, 'acres_lt15': 14.9, 'acres_15_30': 0.3, 'acres_ge30': 0.0, 'largest_lt15_acres': 14.0, 'dem': '1m'},
         'imagery': {'label': 'USGS NAIP aerial photo, December 2023 (60 cm)'}, 'frontage_m': 120.0, 'access_road': 'Cypress Road', 'access_roads': ['Cypress Road'], 'buildings_on_lot': 0,
         'shore': {'status': 'ok', 'count': 1, 'length_m': 200.0, 'names': ['Lake Example'], 'kinds': ['lake'], 'under_share': 0.05},
         'flood': {'status': 'mapped', 'covered_share': 1.0, 'panels': ['12019C0001E'], 'zones': {'X': 0.7, 'AE': 0.3}, 'sfha_share': 0.3},
         'soil': {'status': 'ok', 'units': [['Example fine sand, 0 to 5 percent slopes', 0.8]], 'septic': 'Somewhat limited', 'septic_share': {'Somewhat limited': 1.0}, 'bedrock_in': None, 'rock_outcrop': False},
         'near': {'town': {'name': 'Example', 'straight_mi': 3.0, 'drive_mi': 4.3, 'xy': [1000.0, 2000.0]}, 'schools': [['Example Elementary', 5.0]], 'grocery': None, 'water': None, 'buildings_200m': 1}}
    if state == 'MT':
        f.update(county='Gallatin', fips='30031', gis_acres=233.2, outline_acres=233.2, legal_acres=231.14, market_value=25432.0, land_value=25432.0, use_desc='vacant land', lat=45.98, lon=-111.06,
                 land_classes={'grazing': 172.9, 'forest': 58.2}, shore={'status': 'ok', 'count': 0, 'length_m': 0.0, 'names': [], 'kinds': [], 'under_share': 0.0}, elev_ft=['5,300', '6,250'], elev_m=[1615.0, 1905.0],
                 slope={'median_pct': 31.0, 'p90_pct': 55.0, 'acres_lt15': 30.0, 'acres_15_30': 80.0, 'acres_ge30': 123.2, 'largest_lt15_acres': 9.0, 'dem': '1m'},
                 streams={'status': 'ok', 'count': 2, 'length_m': 1200.0, 'names': [], 'flow': 'part of the year'}, public_m=1500.0,
                 flood={'status': 'mapped', 'covered_share': 1.0, 'panels': ['30031C0001D'], 'zones': {'D': 1.0}, 'sfha_share': 0})
    else:
        f.update(county='Clay', fips='12019')
    f.update(kw)
    return f


def film(f, public=False):
    import nc_order, us_order
    us_order.use_state(f['state'])
    nc_order.use_nc_film(film_v2)
    return film_v2.build(f, SC, {'frontage': [[[0, 0], [0, 200]]], 'water': {'lines': [[[0, 0], [100, 20]]], 'near_xy': [0, 0]}}, public)


def by_id(f):
    return {m['id']: m for m in us.moments(f)}


# ------------------------------------------------------------------ privacy
def test_no_field_about_people_is_ever_requested():
    for s in us.STATES.values():
        assert not [n for n in s['fields'] if us.is_personal(n)] and '*' not in s['fields'] and s['id'] in s['fields']
    for n in ('OWN_NAME', 'OWN_ADDR1', 'FIDU_NAME', 'S_LEGAL', 'OwnerName', 'OwnerAddress1', 'DbaName', 'CareOfTaxpayer', 'CityStateZip'):
        assert us.is_personal(n), n


def test_attributes_are_filtered_even_when_the_server_sends_more():
    assert us.keep_fields('FL', {'JV': 1, 'OWN_NAME': 'X Y'}) == {'JV': 1}
    assert us.keep_fields('MT', {'GISAcres': 1, 'OwnerName': 'X Y', 'DbaName': 'Z'}) == {'GISAcres': 1}


def test_a_montana_legal_text_keeps_no_name():
    assert us.mt_legal('S26, T03 N, R05 E, ACRES 231.14, JANE ROE TRACT 8 SE4', None) == 'Section 26, Township 3 N, Range 5 E'
    assert us.mt_legal('S22, T05 S, R09 E, C.O.S. 2917RB', '2917RB') == 'Section 22, Township 5 S, Range 9 E, certificate of survey 2917RB'
    assert us.mt_legal('JOHN DOE PLACE', 'J DOE') is None


# ------------------------------------------------------------------ the records
def test_florida_county_numbers_and_codes():
    assert len(us.FL_COUNTIES) == 67 and len(us.MT_COUNTIES) == 56
    base = {'PARCEL_ID': 'A1', 'ASMNT_YR': 2026, 'DOR_UC': '000', 'JV': 1000, 'LND_VAL': 900, 'LND_SQFOOT': 435600, 'NO_BULDNG': 0, 'SALE_PRC1': 0, 'SALE_YR1': 0, 'SALE_MO1': ' ', 'TWN': '09S', 'RNG': '23E', 'SEC': '05'}
    for no, name, fips in ((11, 'Alachua', '12001'), (20, 'Clay', '12019'), (23, 'Miami-Dade', '12086'), (65, 'St. Johns', '12109'), (77, 'Washington', '12133')):
        r = us.record('FL', dict(base, CO_NO=no), 10.0)
        assert (r['county'], r['fips']) == (name, fips), r
    assert r['legal_acres'] == 10.0 and r['imp_value'] == 100.0 and r['use_desc'] == 'vacant residential' and r['sale'] is None
    assert r['legal_desc'] == 'Section 5, Township 9 S, Range 23 E'


def test_a_token_sale_price_is_no_sale():
    a = {'CO_NO': 20, 'PARCEL_ID': 'A1', 'SALE_PRC1': 100, 'SALE_YR1': 2024, 'SALE_MO1': '03'}
    assert us.record('FL', a, 10.0)['sale'] is None
    assert us.record('FL', dict(a, SALE_PRC1=250000), 10.0)['sale'] == {'price': 250000.0, 'when': 'March 2024'}


def test_montana_record():
    r = us.record('MT', {'PARCELID': '06', 'CountyName': 'Gallatin', 'TaxYear': 2026, 'PropType': 'Vacant Land', 'LegalDescriptionShort': 'S26, T03 N, R05 E', 'TotalAcres': 231.14, 'TotalBuildingValue': 0,
                         'TotalLandValue': 25432, 'TotalValue': 25432, 'GrazingAcres': 172.946, 'ForestAcres': 58.194, 'NonQualAcres': 0}, 233.0)
    assert r['fips'] == '30031' and r['land_classes'] == {'grazing': 172.9, 'forest': 58.2} and r['imp_value'] == 0 and r['market_value'] == 25432


# ------------------------------------------------------------------ geometry
def test_shoreline_is_the_shore_not_the_lot_line():
    lot = box(0, 0, 100, 100)
    s, g = us.shoreline(lot, [(box(-500, 90, 500, 600), 'Lake Example', 'lake'), (box(400, 0, 500, 50), 'Far Pond', 'pond')])
    assert s['count'] == 1 and s['names'] == ['Lake Example'] and 130 <= s['length_m'] <= 142 and s['under_share'] == 0.1, s
    s, g = us.shoreline(lot, [])
    assert s['count'] == 0 and g is None


def test_dark_water_loses_its_purple_and_land_keeps_its_colour():
    import numpy as np, nc_onemap
    a = np.zeros((3, 1, 3), np.uint8)
    a[:, 0, 0], a[:, 0, 1], a[:, 0, 2] = (28, 28, 62), (150, 140, 110), (40, 55, 35)
    old, new = (nc_onemap.tone(a, dict(us.PHOTOS['naip'], dark_sat=d)).astype(int) for d in (None, 0.25))
    assert new[2, 0, 0] - new[0, 0, 0] < 0.6 * (old[2, 0, 0] - old[0, 0, 0]) and (new[:, 0, 1:] == old[:, 0, 1:]).all()


def test_a_black_line_between_flight_strips_is_filled():
    import numpy as np, nc_onemap
    a = np.full((3, 300, 200), 60, np.uint8)
    a[:, :, 100:106] = 0
    a[:, 20:50, 20:50] = 0                                  # a black patch is no seam
    b = nc_onemap.fill_seams(a)
    assert b[:, :, 90:120].min() >= 59 and (b[:, 20:50, 20:50] == 0).all() and (a[:, :, 100:106] == 0).all()


def test_public_land_and_roads():
    lot = Polygon([(0, 0), (100, 0), (100, 100), (0, 100)])
    assert 100 <= us.shared_boundary(lot, [box(105, 0, 900, 100)]) <= 125 and us.shared_boundary(lot, [box(200, 0, 900, 100)]) == 0
    assert us.mt_road_class('Local') == 'residential' and us.mt_road_class('Private') == 'track' and us.mt_road_class(None) == 'track'
    assert us.flow_of([46003, 46003]) == 'part of the year' and us.flow_of([46003, 46006]) == 'mixed' and us.flow_of([]) == 'unknown'


def test_frontage_where_the_boundary_is_the_road_itself():
    from shapely.geometry import LineString
    import us_frontage
    lot, across = box(0, 0, 100, 100), box(-50, -200, 150, 0)
    road = lambda y: [(LineString([(-50, y), (150, y)]), 'Pass Road', 'residential')]
    assert us_frontage.frontage(lot, road(-3), [across])['frontage_m'] == 0             # the strict rule everywhere else
    assert 95 <= us_frontage.frontage(lot, road(-3), [across], centre=5.0)['frontage_m'] <= 110
    assert us_frontage.frontage(lot, road(-12), [across], centre=5.0)['frontage_m'] == 0      # somebody's land lies in between


# ------------------------------------------------------------------ the film
def test_films_follow_the_rules_and_carry_no_texan_text():
    for st, name in (('FL', 'Clay County, Florida'), ('MT', 'Gallatin County, Montana')):
        f = facts(st)
        ov = film(f)
        assert film_v2.film_issues(ov, f) == [] and ov['loc']['k'] == name
        txt = json.dumps(ov, ensure_ascii=False)
        assert not [w for w in ('Texas', 'TxGIO', 'Appraisal District', 'deed', 'Comptroller', 'North Carolina') if w in txt]


def test_the_water_is_told_as_the_data_has_it():
    assert by_id(facts())['water']['v'] == '≈ 660 ft of shoreline' and 'Lake Example' in by_id(facts())['water']['s']
    m = by_id(facts('MT'))['water']
    assert m['v'] == '≈ 3,940 ft of stream' and m['s'] == 'Two mapped streams cross the land; they run part of the year'
    assert by_id(facts('MT', streams={'status': 'ok', 'count': 0, 'length_m': 0.0, 'names': [], 'flow': 'unknown'}))['water']['v'] == 'No mapped stream'
    assert 'water' not in by_id(facts('MT', streams={'status': 'error'}))


def test_zone_d_is_not_called_outside_the_flood_zone():
    m = by_id(facts('MT'))['flood']
    assert m['v'] == 'Not studied' and 'Zone D' in m['s']
    assert 'Zone D' in {r[0]: r[1] for r in us.sheet_rows(facts('MT'))}['Flood zone']


def test_a_mixed_septic_rating_is_said_as_mixed():
    so = dict(facts()['soil'], septic='Very limited', septic_share={'Very limited': 0.46, 'Somewhat limited': 0.43})
    f = facts(soil=so)
    m = by_id(f)['septic']
    assert m['v'] == 'Very limited' and m['s'].startswith('on about 46% of the lot and somewhat limited on about 43%')
    assert 'somewhat limited on ≈ 43%' in {r[0]: r[1] for r in us.sheet_rows(f)}['Septic']
    assert film_v2.film_issues(film(f), f) == [] and us.septic_split(facts()) is None


def test_a_highway_without_a_name_gets_its_number():
    assert us.route_name([{'network': 'US:FL', 'ref': None}, {'network': 'US:US', 'ref': '17'}]) == 'US Highway 17'
    assert us.route_name([{'network': 'US:FL', 'ref': '40'}]) == 'State Road 40' and us.route_name(None) is None and us.route_name([{'network': 'US:FL', 'ref': None}]) is None


def test_values_are_no_market_price_and_no_tax_is_made_up():
    mt, fl = by_id(facts('MT'))['value'], by_id(facts())['value']
    assert mt['v'] == '$25,432' and 'Not a market price' in mt['s'] and fl['k'] == 'Just value 2026' and 'not an asking price' in fl['s']
    for st in ('FL', 'MT'):
        assert 'Not calculated' in {r[0]: r[1] for r in us.sheet_rows(facts(st))}['Yearly tax']


def test_a_wrong_figure_is_caught():
    f = facts('MT')
    for mid, text in (('water', '≈ 9,999 ft of stream'), ('public', '≈ 1 ft shared'), ('value', '$1'), ('flood', 'Outside the flood zone')):
        ov = film(f)
        [m for m in ov['cards'] if m['id'] == mid][0]['v'] = text
        assert any(b.startswith(mid) for b in film_v2.film_issues(ov, f)), mid


def test_a_texan_photo_label_is_caught():
    f = facts('MT', imagery={'label': 'StratMap naip orthoimagery'})
    assert any('Texas' in b for b in film_v2.film_issues(film(f), f))


def test_public_sample_names_no_road_and_no_value():
    import public_sample
    f = facts()
    assert public_sample.sample_leaks(film(f, True), f) == []


# ------------------------------------------------------------------ the sheet and the driver
def test_sheet_has_a_source_per_fact_and_names_what_is_missing():
    from customer_text import internal_words
    for st in ('FL', 'MT'):
        rows = us.sheet_rows(facts(st))
        assert all(len(r) == 3 and r[1] and r[2] for r in rows)
        txt = json.dumps(rows, ensure_ascii=False)
        assert not [w for w in ('Texas', 'TxGIO', 'CAD)', 'Comptroller') if w in txt] and not internal_words(txt)
        assert 'mineral rights' in txt and 'Zoning' in {r[0] for r in rows}


def test_a_tract_of_several_parcels_is_one_outline_with_all_acres():
    part = lambda n, x, ac: {'state': 'MT', 'attrs': {'PARCELID': n, 'parno': n, 'CountyName': 'Wheatland', 'TotalAcres': ac, 'GISAcres': ac}, 'poly_ll': box(x, 46, x + .01, 46.01)}
    t = us.join_tract('MT', [part('1', -109.50, 20.94), part('2', -109.49, 62.29)])
    assert t['poly_ll'].geom_type == 'Polygon' and abs(t['poly_ll'].area - 2e-4) < 1e-7
    assert t['attrs']['parno'] == '1+2' and t['attrs']['TotalAcres'] == 83.23 and t['attrs']['CountyName'] == 'Wheatland'
    try:
        us.join_tract('MT', [part('1', -109.50, 20), part('2', -109.40, 20)])
    except SystemExit:
        return
    raise AssertionError('parcels apart must be refused')


def test_driver_finds_what_it_replaces_and_leaves_north_carolina_alone():
    import nc_onemap, nc_order, us_order
    assert us_order.missing_hooks() == []
    nc_order.nc, nc_order.STATE = nc_onemap, 'NC'
    assert nc_order.missing_hooks() == []


if __name__ == '__main__':
    n = 0
    for k, v in sorted(globals().items()):
        if k.startswith('test_') and callable(v):
            v(); n += 1
            print('ok', k)
    print(n, 'tests passed')
