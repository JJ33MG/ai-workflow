"""No internal wording on a sheet or in a film: which host we render on, which server did not answer, what we skipped
(26 Dec: the live sample sheets said "USFS Wildfire Risk image services ... are not reachable from the render host").
usage: python3 test_customer_wording.py"""
import os
import json, os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import make_order as mo                      # noqa: E402
from customer_text import WILDFIRE, internal_words  # noqa: E402

FACTS = {'county': 'Test', 'prop_id': '1', 'geo_id': '', 'legal_desc': 'LOT 1', 'gis_acres': 10.0, 'outline_acres': 10.0, 'legal_acres': 10.0, 'market_value': 0, 'parcel_year': '2026',
         'lat': 30.0, 'lon': -98.0, 'elev_ft': ['1,000', '1,100'], 'elev_m': [305.0, 335.0], 'dem': '1m',
         'slope': {'median_pct': 5.0, 'acres_lt15': 9.0, 'acres_15_30': 1.0, 'acres_ge30': 0.0, 'largest_lt15_acres': 9.0}, 'frontage_m': 0.0}


def test_the_guard_knows_the_words():
    for bad in ('are not reachable from the render host', 'FEMA service did not answer', 'not fetched', 'HTTP 503', 'imagery.geoplatform.gov', 'not looked up', 'timed out'):
        assert internal_words(bad), bad
    for ok in (WILDFIRE, 'Not included in this sheet; see wildfirerisk.org', 'POI service (Onderwijs Vlaanderen)', 'FEMA NFHL web service', 'Not available on the day this sheet was made.'):
        assert not internal_words(ok), ok


def test_sheet_rows_with_everything_missing():
    for fire in (None, {'status': 'not fetched', 'note': 'USFS services are not reachable from the render host'}):
        for flood in (None, {'status': 'error', 'note': 'FEMA NFHL did not answer'}, {'status': 'unmapped'}):
            f = dict(FACTS, fire=fire, flood=flood)
            rows = mo.sheet_rows(f)
            assert dict((a, b) for a, b, _ in rows)['Wildfire'] == 'Not included in this sheet; see wildfirerisk.org'
            for r in rows:
                assert not internal_words(' '.join(r)), r
            for c in mo.make_cards(f):
                assert not internal_words(' '.join(c.values())), c


def test_sheet_rows_of_the_made_orders():
    for s in sorted(os.listdir(os.path.join(HERE, 'out'))) if os.path.isdir(os.path.join(HERE, 'out')) else []:
        p = os.path.join(HERE, 'out', s, 'facts.json')
        if os.path.exists(p):
            f = json.load(open(p))
            if not f.get('country'):         # Texas; the other regions' texts go through the guard in make_sheet.py
                for r in mo.sheet_rows(f):
                    assert not internal_words(' '.join(r)), (s, r)


def test_make_sheet_refuses_internal_wording():
    with tempfile.TemporaryDirectory() as d:
        sj = os.path.join(d, 's.json')
        json.dump({'title': 't', 'sub': 's', 'hero': '', 'map': '', 'slope': '', 'map_caption': '', 'disclaimer': '', 'rows': [['Wildfire', 'not reachable from the render host', 'x']]}, open(sj, 'w'))
        r = subprocess.run([sys.executable, os.path.join(HERE, 'make_sheet.py'), sj, os.path.join(d, 'o.pdf')], capture_output=True, text=True)
        assert r.returncode and 'internal wording' in r.stderr, r.stderr


def test_no_region_writes_such_a_text():
    """The sentences for a failed lookup in the other regions' modules, read from their source."""
    for m in ('film_v2.py', 'make_order.py', 'be_flanders.py', 'nl_pdok.py', 'nc_onemap.py'):
        for i, line in enumerate(open(os.path.join(HERE, m), encoding='utf8'), 1):
            if 'did not answer' in line and 'SystemExit' not in line and not line.split('did not answer')[0].count('#'):
                raise AssertionError(f'{m}:{i}: {line.strip()[:120]}')


def test_us_films_and_sheets_are_in_american_english():
    """30 Dec: "center", "color", "gray" on everything a US customer reads; notes for ourselves (comments, docstrings) are free."""
    import ast, json, re, glob
    BR = re.compile(r"\b(centre\w*|colour\w*|neighbour\w*|grey\w*|metres?|kerb\w*|harbour\w*|labour|favour\w*|catalogue|storeys?|towards|programme|licence|modell\w+|labell\w+)\b", re.I)
    here = os.path.dirname(os.path.abspath(__file__)); bad = []
    for f in ('film_v2.py', 'make_order.py', 'us_open.py', 'nc_onemap.py', 'us_frontage.py', 'house3d/film.py'):
        tree = ast.parse(open(os.path.join(here, f)).read())
        docs = {id(n.body[0].value) for n in ast.walk(tree) if isinstance(n, (ast.Module, ast.FunctionDef, ast.ClassDef)) and n.body and isinstance(n.body[0], ast.Expr)}
        bad += [f'{f}:{n.lineno} {n.value[:70]}' for n in ast.walk(tree) if isinstance(n, ast.Constant) and isinstance(n.value, str) and id(n) not in docs and BR.search(n.value)]
    for f in glob.glob(os.path.join(here, 'house3d/houses/*.json')):
        S = json.load(open(f))['film']
        bad += [f'{os.path.basename(f)} {v[:70]}' for v in re.findall(r'"((?:[^"\\]|\\.)*)"', json.dumps(S, ensure_ascii=False)) if BR.search(v)]
    assert not bad, bad


if __name__ == '__main__':
    n = 0
    for k, fn in list(globals().items()):
        if k.startswith('test_'):
            fn(); n += 1; print('ok', k)
    print(n, 'tests passed')
