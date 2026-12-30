#!/usr/bin/env python3
"""Tests for fetch.pick_town: the town in a video's title is a place in the United States.

  python3 test_town.py

25 Dec: a 160-acre tract in south Brewster County was titled "near Manuel Benavides", a town across the Rio Grande in
Mexico. A border parcel names the nearest US town, or the nearest US village when no town is in reach.
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import pandas as pd
from fetch import pick_town

ROWS = [dict(name='Manuel Benavides', country='MX', **{'class': 'town'}, population=1500, dist=32000),
        dict(name='Lajitas', country='US', **{'class': 'village'}, population=75, dist=12000),
        dict(name='Terlingua', country='US', **{'class': 'village'}, population=110, dist=20000),
        dict(name='A Ranch Gate', country='US', **{'class': 'hamlet'}, population=None, dist=3000)]


def test_never_a_town_abroad():
    assert pick_town(pd.DataFrame(ROWS))['name'] == 'Lajitas'          # nearest US village: no US town in reach


def test_a_us_town_wins_over_a_nearer_village():
    rows = ROWS + [dict(name='Alpine', country='US', **{'class': 'town'}, population=6000, dist=45000)]
    assert pick_town(pd.DataFrame(rows))['name'] == 'Alpine'


def test_nothing_in_reach():
    assert pick_town(pd.DataFrame(ROWS[:1])) is None
    assert pick_town(pd.DataFrame(ROWS[3:])) is None                   # a hamlet alone is no town


def test_a_lot_inside_a_town_is_in_that_town():
    """30 Dec: "12.9 acres in Immokalee", then "Nearest town: 1.2 miles to Immokalee". Overture's town is a point, its centre."""
    from shapely.geometry import Point, box
    from fetch import town_of
    div = pd.DataFrame([dict(name='Longview', country='US', **{'class': 'city'}, population=80000, dist=9000, geometry=Point(9000, 0)), dict(name='East Mountain', country='US', **{'class': 'town'}, population=900, dist=6000, geometry=Point(0, 6000))])
    lot, area = box(0, 0, 50, 50), lambda n, g: dict(name=n, subtype='locality', geometry=g)
    t, inside = town_of(div, pd.DataFrame([area('Longview', box(-100, -100, 9500, 500))]), lot); assert (t['name'], inside) == ('Longview', True)      # its own town, not the nearest point
    t, inside = town_of(div, pd.DataFrame([area('East Mountain', box(-500, 5000, 500, 7000))]), lot); assert (t['name'], inside) == ('East Mountain', False)
    t, inside = town_of(div, pd.DataFrame(columns=['name', 'subtype', 'geometry']), lot); assert (t['name'], inside) == ('East Mountain', None)       # no outline in the data: unknown


def test_words_for_a_town_you_are_in():
    import film_v2 as v2, make_order as mo
    from test_film_v2 import LANDF
    T = lambda **k: dict(LANDF, near=dict(LANDF['near'], town=dict(name='Crescent City', straight_mi=.7, drive_mi=.6, xy=[0, 0], **k)))
    a, b, c = T(inside=True), T(inside=None), T(inside=False); title = lambda f: v2.moments(f)[0]
    assert title(a)['v'].endswith(' in Crescent City') and title(a)['labels'] == ['Centre of Crescent City, 0.6 miles by road']
    assert title(b)['v'].endswith(' near Crescent City') and title(b)['labels'] == ['Centre of Crescent City, 0.6 miles by road']        # close by and unknown: true either way
    assert title(c)['labels'] == ['Crescent City, 0.6 miles by road']
    row = lambda f: {k: v for k, v, _ in mo.sheet_rows(f)}['Town & schools']
    assert row(b).startswith('Centre of Crescent City ≈ 0.6 miles by road')
    assert row(a).startswith('in Crescent City, ≈ 0.6 miles by road to its centre') and row(c).startswith('Crescent City ≈ 0.6 miles by road')


if __name__ == '__main__':
    for n, f in list(globals().items()):
        if n.startswith('test_'):
            f(); print('ok', n)
