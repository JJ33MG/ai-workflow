#!/usr/bin/env python3
"""Tests for the North Carolina dossier (nc_onemap.py, nc_order.py).

  python3 test_nc_onemap.py        (plain asserts; also collected by pytest; no network)

What must hold: the statewide parcel layer also carries names and mailing addresses of people, and none of those fields
is ever asked for, stored or shown; a legal description keeps only lot, tract and plat references (counties write names
in it); US units; zoning and height limits only for a county whose ordinance was read, with that source; a fact we do
not have is said to be missing; and the driver still finds what it replaces in make_order.py, fetch.py and film_v2.py.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import nc_onemap as nc
import film_v2
from shapely.geometry import LineString, box


def facts(**kw):
    """An invented mountain lot."""
    f = {'country': 'US', 'state': 'NC', 'county': 'Watauga', 'fips': '37189', 'prop_id': '0000-00-0000-000', 'geo_id': '', 'legal_desc': 'Plat book 30, page 61',
         'gis_acres': 20.22, 'outline_acres': 20.2, 'legal_acres': 20.22, 'market_value': 113200.0, 'land_value': 113200.0, 'imp_value': 0.0,
         'parcel_year': '2026', 'parcel_month': 'April 2026', 'land_use': None, 'use_desc': 'Residential vacant', 'year_built': None, 'situs': None, 'city': None,
         'lat': 36.34, 'lon': -81.70, 'elev_ft': ['4,210', '4,760'], 'elev_m': [1283.0, 1451.0], 'dem': '1m',
         'slope': {'median_pct': 38.0, 'p90_pct': 60.0, 'acres_lt15': 1.4, 'acres_15_30': 5.0, 'acres_ge30': 13.8, 'largest_lt15_acres': 0.6, 'dem': '1m'},
         'imagery': {'label': 'USGS NAIP aerial photo, October 2022 (60 cm)'}, 'frontage_m': 220.0, 'access_road': 'Example Road', 'access_roads': ['Example Road'],
         'addresses_on_lot': 0, 'buildings_on_lot': 0, 'streams': {'status': 'ok', 'count': 2, 'length_m': 667.0, 'names': []},
         'flood': {'status': 'mapped', 'covered_share': 1.0, 'panels': ['2905'], 'zones': {'X': 1.0}, 'sfha_share': 0.0},
         'soil': {'status': 'ok', 'units': [['Example loam, 30 to 50 percent slopes', 0.8]], 'septic': 'Very limited', 'septic_share': {'Very limited': 1.0}, 'bedrock_in': None, 'rock_outcrop': False},
         'tax_est': 420.0, 'tax_rates': {'county': 0.318, 'fire': 0.05, 'fire_name': 'Meat Camp', 'year': 2026},
         'near': {'town': {'name': 'Boone', 'straight_mi': 9.0, 'drive_mi': 12.3, 'xy': [1.0, 2.0]}, 'schools': [['Example Elementary', 5.0]], 'grocery': None, 'water': None, 'buildings_200m': 1}}
    f.update(kw)
    return f


SC = {'radius_m': 260.0, 'tex_m': 0.6, 'outer_m': 6400.0, 'low_xy': [230, 0], 'high_xy': [-230, 0], 'mask': {'half': 300, 'px': 1024}, 'center_utm': [0, 0]}


# ------------------------------------------------------------------ privacy
def test_no_field_about_people_is_ever_requested():
    for n in nc.PARCEL_FIELDS:
        assert not nc.is_personal(n), n
    for n in ('ownname', 'ownname2', 'ownfrst', 'ownlast', 'owntype', 'mailadd', 'munit', 'mcity', 'mstate', 'mzip', 'maddpref', 'maddstname', 'subsurfown', 'subowntype'):
        assert nc.is_personal(n), n
    assert '*' not in nc.PARCEL_FIELDS


def test_attributes_are_filtered_even_when_the_server_sends_more():
    a = nc.keep_fields({'parno': '1', 'ownname': 'X Y', 'mailadd': '1 Z ST', 'landval': 5})
    assert a == {'parno': '1', 'landval': 5}


def test_legal_reference_never_carries_a_name():
    assert nc.legal_ref('REMAINDER, JOHN DOE PROP, 20.220AC, PB30 PG061') == 'Remainder, plat book 30, page 61'
    assert nc.legal_ref('T-1 JANE ROE ESTATE') == 'Tract 1'
    assert nc.legal_ref('TRACT 4-B, 10.535AC, PB28 PG149') == 'Tract 4-B, plat book 28, page 149'
    assert nc.legal_ref('LOT 31 SOME CROSSING') == 'Lot 31'
    assert nc.legal_ref('20.847 A FROM JANE S ROE NCSR 1118') is None
    assert nc.legal_ref('') is None and nc.legal_ref(None) is None


def test_public_facts_refuses_people():
    nc.public_facts(facts())
    for bad in ({'ownname': 'X'}, {'note': 'the owner'}):
        try:
            nc.public_facts(facts(**bad))
        except ValueError:
            continue
        raise AssertionError(bad)


def test_acres_from_the_recorded_text():
    assert nc.legal_acres('REMAINDER, X PROP, 20.220AC, PB30 PG061', None) == 20.22
    assert nc.legal_acres('23.00 AC', 23.0) == 23.0
    assert nc.legal_acres('LOT 2', 0.0) is None
    assert nc.legal_acres(None, 15.5) == 15.5


# ------------------------------------------------------------------ streams, tax, rules
def test_streams_on_the_lot():
    lot = box(0, 0, 100, 100)
    s, g = nc.streams_on(lot, [(LineString([(-50, 50), (150, 50)]), 'Example Branch'), (LineString([(20, 0), (20, 40)]), ' '), (LineString([(0, 300), (90, 300)]), 'Far Creek')])
    assert s['count'] == 2 and s['length_m'] == 140.0 and s['names'] == ['Example Branch'], s
    assert abs(g.length - 140) < 1e-6
    s, g = nc.streams_on(lot, [])
    assert s == {'status': 'ok', 'count': 0, 'length_m': 0.0, 'names': []} and g is None


def test_pieces_of_one_stream_count_once():
    lot = box(0, 0, 100, 100)
    s, _ = nc.streams_on(lot, [(LineString([(0, 50), (40, 50)]), ''), (LineString([(40, 50), (90, 50)]), '')])
    assert s['count'] == 1 and s['length_m'] == 90.0


def test_tax_only_for_a_county_whose_rate_was_read():
    r = nc.tax_for('Watauga', 113200.0)
    assert r['tax_est'] == 420, r                       # 113,200 x (0.318 + 0.05) / 100 = 416.6, shown to the nearest $10
    assert nc.tax_for('Ashe', 100000.0) == {'tax_est': None, 'tax_rates': None}
    assert nc.tax_for('Watauga', None)['tax_est'] is None


# ------------------------------------------------------------------ the film
def film(f, **kw):
    import nc_order
    nc_order.use_nc_film(film_v2)
    geo = {'frontage': [[[0, 0], [0, 200]]], 'water': {'lines': [[[0, 0], [100, 20]], [[0, 50], [60, 50]]], 'near_xy': [0, 0]}}
    geo.update(kw)
    return film_v2.build(f, SC, geo)


def test_film_follows_the_rules():
    f = facts()
    ov = film(f)
    assert film_v2.film_issues(ov, f) == []
    assert ov['loc']['k'] == 'Watauga County, North Carolina'
    assert ov['film']['ve'] == 1.0
    by = {m['id']: m for m in ov['cards']}
    assert by['water']['v'] == '≈ 2,190 ft of stream' and by['water']['show']['kind'] == 'water'
    assert by['zoning']['v'] == 'No countywide zoning' and 'Foscoe' in by['zoning']['s']
    assert {m['id']: m for m in nc.moments(f)}['height']['v'] == '40 ft limit for homes'      # left out first when the film is too full; the sheet keeps it
    assert by['value']['v'] == '$113,200' and '$420' in by['value']['s']
    assert 'Texas' not in json.dumps(ov) and 'TxGIO' not in json.dumps(ov) and 'Appraisal District' not in json.dumps(ov)


def test_other_county_says_its_zoning_was_not_read():
    f = facts(county='Ashe', tax_est=None, tax_rates=None)
    ov = film(f)
    by = {m['id']: m for m in ov['cards']}
    assert 'height' not in by and 'zoning' not in by
    assert 'zoning' in by['todo']['s'].lower()
    row = {r[0]: r for r in nc.sheet_rows(f)}
    assert 'not looked up' in row['Zoning'][1].lower()


def test_no_stream_and_no_stream_map_are_two_things():
    none = {m['id']: m for m in nc.moments(facts(streams={'status': 'ok', 'count': 0, 'length_m': 0.0, 'names': []}))}
    assert none['water']['v'] == 'No mapped stream'
    assert 'water' not in {m['id'] for m in nc.moments(facts(streams={'status': 'unmapped'}))}


def test_a_wrong_figure_is_caught():
    f = facts()
    for mid, text in (('water', '≈ 9,999 ft of stream'), ('value', '$1'), ('elevation', '1–2 ft')):
        ov = film(f)
        [m for m in ov['cards'] if m['id'] == mid][0]['v'] = text
        assert any(b.startswith(mid) for b in film_v2.film_issues(ov, f)), mid


def test_public_sample_names_no_road_and_no_value():
    import nc_order, public_sample
    nc_order.use_nc_film(film_v2)
    f = facts()
    ov = film_v2.build(f, SC, {}, True)
    assert public_sample.sample_leaks(ov, f) == []


def test_north_is_up_in_the_plan_shot():
    import math
    for sh in film(facts())['film']['shots'].values():
        b = [s for s in sh if s['id'] == 'B'][0]
        for e in (b['a'], b['b']):                          # scene_v2.html: camera at x = sin(az), south = cos(az)
            assert math.cos(math.radians(e['az'])) > 0.95, e


def test_a_steep_lot_is_called_steep():
    by = {m['id']: m for m in nc.moments(facts())}
    assert by['gentle']['v'] == '38% typical slope' and by['gentle']['s'] == 'Only 1.4 acres slope less than 15%'
    s = dict(facts()['slope'], acres_lt15=8.0, median_pct=16.0)
    assert {m['id']: m for m in nc.moments(facts(slope=s))}['gentle']['v'] == '≈ 8.0 acres'


def test_the_film_fits_with_all_its_facts():
    ids = [m['id'] for m in film_v2.all_moments(film(facts()))]
    for i in ('gentle', 'water', 'flood', 'zoning', 'value', 'todo'):
        assert i in ids, ids


# ------------------------------------------------------------------ the sheet
def test_sheet_has_a_source_per_fact_and_names_what_is_missing():
    rows = nc.sheet_rows(facts())
    assert all(len(r) == 3 and r[1] and r[2] for r in rows)
    txt = json.dumps(rows, ensure_ascii=False)
    assert 'Texas' not in txt and 'TxGIO' not in txt and 'CAD' not in txt
    lab = {r[0]: r[1] for r in rows}
    assert '40 feet' in lab['Building height'] and '113A' in {r[0]: r[2] for r in rows}['Building height']
    assert 'not in this sheet' in lab['Landslide hazard'].lower()
    assert '2022' in lab['Tax value'] and '2027' in lab['Tax value']


# ------------------------------------------------------------------ downloads and the driver
def test_download_plan_covers_the_levels():
    p = nc.download_plan(437000.0, 4021000.0, 260.0, nc.PHOTOS['naip'])
    for k, half in (('native', 620), ('mid', 1500), ('outer', 6400)):
        b = p[k]['bbox']
        assert b[0] <= 437000 - half and b[2] >= 437000 + half and b[1] <= 4021000 - half and b[3] >= 4021000 + half
        assert all(w <= nc.PHOTOS['naip']['max_px'] and h <= nc.PHOTOS['naip']['max_px'] for _, w, h in p[k]['tiles'])
    assert p['native']['res'] == 0.6 and nc.download_plan(0, 0, 200, nc.PHOTOS['state'])['native']['res'] == 0.1524


def test_tone_keeps_black_as_no_data():
    import numpy as np
    a = np.zeros((3, 4, 4), np.uint8); a[:, 1:, :] = np.array([200, 180, 40])[:, None, None]
    b = nc.tone(a, nc.PHOTOS['naip'])
    assert (b[:, 0] == 0).all() and (b[:, 1:].sum(0) > 6).all()
    assert int(b[0, 1, 1]) - int(b[2, 1, 1]) < 160 and (nc.tone(a, nc.PHOTOS['state']) == a).all()


def test_cut_out_leaves_no_black_and_no_hole():
    import numpy as np
    from photo_tiles import cut_out
    a = np.full((3, 100, 120), 9, np.uint8)
    ps = cut_out(a, (0, 0, 120, 100), (30, 20, 90, 70))
    seen = np.zeros((100, 120), int)
    for p, (x0, y0, x1, y1) in ps:
        assert p.min() == 9 and p.shape[1:] == (y1 - y0, x1 - x0)
        seen[int(100 - y1):int(100 - y0), int(x0):int(x1)] += 1
    assert (seen[36:74, 36:84] == 0).all() and (seen[:30] > 0).all() and (seen[:, :30] > 0).all() and (seen[:, 91:] > 0).all() and (seen[81:] > 0).all()
    assert len(cut_out(a, (0, 0, 120, 100), (500, 500, 600, 600))) == 1


def test_driver_finds_what_it_replaces():
    import nc_order
    missing = nc_order.missing_hooks()
    assert missing == [], 'nc_order.py --film must follow: ' + ', '.join(missing)


if __name__ == '__main__':
    n = 0
    for k, v in sorted(globals().items()):
        if k.startswith('test_') and callable(v):
            v(); n += 1
            print('ok', k)
    print(n, 'tests passed')
