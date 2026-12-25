#!/usr/bin/env python3
"""Tests for the home wording (product "Home neighbourhood video"): a house on a subdivision lot is not described
like raw land.

  python3 test_home_cards.py        (plain asserts; also collected by pytest)

25 Dec: the first home order (a builder-owned house on a 0.24-acre lot in Longview) would have said "0.2 acres",
"Gentle ground ≈ 0.1 acres" and "Septic: very limited" for a house on a city street. Land orders keep their cards.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from make_order import is_home, make_cards, overlay, acres_txt, sheet_rows, frontage_reach

SLOPE = {'median_pct': 16.0, 'p90_pct': 20, 'acres_lt15': 0.11, 'acres_15_30': 0.12, 'acres_ge30': 0.01, 'largest_lt15_acres': 0.06}
HOME = {'county': 'Gregg', 'fips': '48183', 'prop_id': '1', 'geo_id': '', 'legal_desc': 'LT 15 BLK 1 LONE OAK SUB', 'gis_acres': 0.2355,
        'outline_acres': 0.2355, 'legal_acres': None, 'market_value': 430290.0, 'land_value': 53500.0, 'imp_value': 376790.0,
        'parcel_year': '2026', 'situs': '4512 LONE OAK LN', 'city': 'LONGVIEW', 'lat': 32.56, 'lon': -94.79, 'elev_ft': ['350', '380'],
        'elev_m': [108, 115], 'slope': SLOPE, 'dem': '1m', 'imagery': {'label': 'StratMap 2024 orthoimagery'}, 'land_use': 'A1', 'year_built': '2022',
        'frontage_m': 21.0, 'access_roads': ['Lone Oak Ln'], 'flood': {'status': 'mapped', 'zones': {'X': 1.0}, 'sfha_share': 0, 'covered_share': 1, 'panels': ['1']},
        'soil': {'status': 'ok', 'septic': 'Very limited', 'units': [['Bowie fine sandy loam', 1.0]], 'bedrock_in': None},
        'tax_est': [7000, 8000], 'tax': {'county_rate': 0.3, 'isd': [['Longview ISD', 1.3]]},
        'near': {'town': {'name': 'Longview', 'drive_mi': 4, 'straight_mi': 3}, 'schools': [['Spring Hill High School', 0.3]]}}
LAND = dict(HOME, gis_acres=15.04, outline_acres=15.04, legal_acres=16.71, imp_value=0.0, land_use='D1', year_built=None,
            slope=dict(SLOPE, acres_lt15=2.45, acres_15_30=3.75, acres_ge30=8.8))


def test_is_home():
    assert is_home(HOME)
    assert not is_home(LAND)
    assert not is_home(dict(HOME, imp_value=0.0))                 # an empty lot is land
    assert not is_home(dict(HOME, gis_acres=12.0, outline_acres=12.0))   # a house on acreage is sold as land
    assert not is_home(dict(HOME, land_use='F1'))                 # commercial building


def test_small_lots_get_two_decimals():
    assert acres_txt(0.2355) == '0.24' and acres_txt(15.04) == '15.0' and acres_txt(5.14) == '5.1'


def test_home_cards_read_like_a_house():
    cards = make_cards(HOME)
    text = ' | '.join(f"{c['k']} {c['v']} {c['s']}" for c in cards)
    assert len(cards) == 6
    assert cards[0]['k'] == 'Lot size' and cards[0]['v'] == '0.24 acres' and '10,260 sq ft' in cards[0]['s'] and cards[0]['s'].endswith('home built 2022 (tax roll)')
    assert 'Septic' not in text and 'Gentle ground' not in text and 'no improvements' not in text
    assert any(c['k'] == 'Street frontage' and 'Lone Oak Lane' in c['s'] for c in cards)
    assert any(c['k'].startswith('Flood zone') for c in cards)
    assert any(c['k'] == 'Nearest school' and '0.3 mi' in c['v'] for c in cards)
    assert any(c['k'].startswith('Market value') and '$430,290' in c['v'] for c in cards)


def test_home_overlay_and_sheet():
    ov = overlay(HOME, make_cards(HOME))
    assert ov['loc']['t'] == 'Home on 0.24 acres in Longview' and ov['pin'] == '0.24-acre lot'
    assert ov['loc']['s'] == 'Spring Hill High School 0.3 mi'          # the same distance as the card, never "~1 mi"
    far = dict(HOME, city=None, near=dict(HOME['near'], town={'name': 'East Mountain', 'drive_mi': 5, 'straight_mi': 4}))
    assert overlay(far, make_cards(far))['loc']['t'] == 'Home on 0.24 acres near East Mountain'
    assert ov['end'] == 'Your home and its street, filmed without a drone.'
    rows = dict((k, v) for k, v, _ in sheet_rows(HOME))
    assert 'Septic' not in rows and 'only matters if the home is not on city sewer' in rows['Septic (if no sewer)']
    assert '10,260 sq ft' in rows['Size']


def test_frontage_reach_fits_the_lot():
    # a 25 m reach around the street also counts the side lines of a 20 m wide house lot (190 ft instead of ~70 ft)
    assert frontage_reach(33) == 12 and frontage_reach(60) == 18 and frontage_reach(111) == 25 and frontage_reach(600) == 25


def test_one_bedrock_depth_is_not_a_range():
    from make_order import inches
    assert inches([53, 53]) == '53' and inches([11, 15]) == '11–15'


def test_hero_zoom_backs_off_only_when_the_photo_is_coarser_than_the_screen():
    from make_order import hero_zoom
    assert hero_zoom(0.15, 33) == 1.0            # 6 in photo, house lot
    assert 1.8 < hero_zoom(0.30, 111) < 1.9      # 12 in photo, 2-acre lot
    assert hero_zoom(1.0, 1200) == 1.0           # NAIP, a whole section: already far enough
    assert hero_zoom(3.0, 30) == 2.2             # never further than 2.2x


def test_land_cards_unchanged():
    cards = make_cards(LAND)
    assert [c['k'] for c in cards][:3] == ['Size', 'Gentle ground (under 15% slope)', 'Road frontage']
    assert cards[0]['v'] == '15.0 acres' and any(c['k'] == 'Septic (USDA soils)' for c in cards)
    ov = overlay(LAND, cards)
    assert ov['loc']['t'] == '15.0 acres near Longview' and ov['pin'] == '15.0 acres' and ov['end'] == 'Your parcel, filmed without a drone.'
    assert 'Septic' in dict((k, v) for k, v, _ in sheet_rows(LAND))


if __name__ == '__main__':
    for n, f in list(globals().items()):
        if n.startswith('test_'):
            f(); print('ok', n)
