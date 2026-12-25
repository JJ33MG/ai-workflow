#!/usr/bin/env python3
"""Tests for --public-sample: a flyover we publish as a marketing example of somebody's home.

  python3 test_public_sample.py        (plain asserts; also collected by pytest)

25 Dec: the sample of a home in Longview showed "Street frontage ≈ 100 ft · on Lone Oak Lane" and "Market value
$430,290" in the video itself. A public sample of an occupied home names no street and no value; a customer's own
order (no flag) keeps every card as it was.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from make_order import make_cards, overlay, private_terms, overlay_texts, sample_leaks
from test_home_cards import HOME, LAND


def texts(ov):
    return ' | '.join(overlay_texts(ov))


def test_public_sample_names_no_street_and_no_value():
    cards = make_cards(HOME, public_sample=True)
    ov = overlay(HOME, cards, public_sample=True)
    t = texts(ov)
    assert len(cards) == 6                                   # the layout keeps its six cards
    assert 'lone oak' not in t.lower() and '$' not in t and '430' not in t
    fr = [c for c in cards if c['k'] == 'Street frontage'][0]
    assert fr['v'] == '≈ 70 ft' and fr['s'] == 'of street frontage · open road data'      # the length stays
    assert not any('value' in c['k'].lower() or 'est. tax' in c['s'].lower() for c in cards)
    assert cards[5] == {'k': 'Elevation', 'v': '350–380 ft', 's': 'above sea level · from 1 m lidar'}   # a true fact in the value card's place
    assert ov['loc']['t'] == 'Home on 0.24 acres in Longview' and ov['public_sample'] is True
    assert 'value' not in t.lower() and 'tax is an estimate' not in t.lower()             # credits: no value or tax line either
    assert sample_leaks(ov, HOME) == []
    # everything else is the customer's card, word for word
    assert cards[:2] + cards[3:5] == make_cards(HOME)[:2] + make_cards(HOME)[3:5]


def test_public_sample_on_land_too():
    cards = make_cards(LAND, public_sample=True)
    t = texts(overlay(LAND, cards, public_sample=True))
    assert len(cards) == 6 and 'lone oak' not in t.lower() and '$' not in t
    assert [c for c in cards if c['k'] == 'Road frontage'][0]['s'] == 'of road frontage · open road data'


def test_customer_orders_unchanged_without_the_flag():
    cards = make_cards(HOME)
    ov = overlay(HOME, cards)
    assert any(c['k'] == 'Street frontage' and c['s'] == 'on Lone Oak Lane' for c in cards)
    assert cards[5]['k'] == 'Market value 2026' and cards[5]['v'] == '$430,290' and '$7,000–$8,000/yr' in cards[5]['s']
    assert 'public_sample' not in ov and 'Parcel & value: Gregg CAD via TxGIO' in ov['credit'][0] and 'Tax is an estimate' in ov['credit'][1]
    assert make_cards(HOME, public_sample=False) == cards


def test_leak_check_finds_a_street_or_a_dollar():
    # what qa.py runs on the overlay a --public-sample order leaves behind
    terms = private_terms(HOME)
    assert 'lone oak ln' in terms and 'lone oak lane' in terms and 'lone oak' in terms and '4512' not in terms
    bad = overlay(HOME, make_cards(HOME))                    # a customer overlay is no public sample
    leaks = sample_leaks(bad, HOME)
    assert any('lone oak' in l for l in leaks) and any('$' in l for l in leaks)
    ok = overlay(HOME, make_cards(HOME, public_sample=True), public_sample=True)
    ok['cards'][2]['s'] = 'on LONE  OAK LN'                    # spacing and case do not hide it
    assert sample_leaks(ok, HOME)
    assert private_terms(dict(HOME, situs=None, access_roads=[], access_road=None)) == []


def test_qa_fails_a_public_sample_that_still_names_the_street():
    import subprocess, tempfile
    d = tempfile.mkdtemp()
    json.dump(HOME, open(os.path.join(d, 'facts.json'), 'w'))
    def qa(ov):
        json.dump(ov, open(os.path.join(d, 'overlay.json'), 'w'))
        subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'qa.py'), d], capture_output=True)
        return json.load(open(os.path.join(d, 'qa.json')))['fails']
    good = overlay(HOME, make_cards(HOME, public_sample=True), public_sample=True)
    assert not [x for x in qa(good) if 'public sample' in x]
    leaky = dict(good, cards=make_cards(HOME))
    fails = [x for x in qa(leaky) if 'public sample' in x]
    assert fails and 'lone oak' in ' '.join(fails).lower() and '$' in ' '.join(fails)
    assert not [x for x in qa(overlay(HOME, make_cards(HOME))) if 'public sample' in x]     # a customer order may name its street


if __name__ == '__main__':
    for n, f in list(globals().items()):
        if n.startswith('test_'):
            f(); print('ok', n)
