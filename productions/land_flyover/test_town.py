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


if __name__ == '__main__':
    for n, f in list(globals().items()):
        if n.startswith('test_'):
            f(); print('ok', n)
