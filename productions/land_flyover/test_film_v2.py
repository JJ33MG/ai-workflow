#!/usr/bin/env python3
"""Tests for film look v2 (film_v2.py): the edit rules of the PlotFlight video.

  python3 test_film_v2.py        (plain asserts; also collected by pytest)

25 Dec, Jarne on the video: "visueel beter; alle informatie mooi uitgelegd; het mag er niet als AI uitzien; het moet
eruitzien alsof iemand het zelf in elkaar steekt". So: one fact at a time with time to read, shown on the land where
it has a place, a calm camera that never flies low over roofs, and no figure that is not in facts.json.
"""
import copy, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import film_v2 as F
from public_sample import overlay_texts, sample_leaks
from test_home_cards import HOME, LAND

LANDF = dict(LAND, city=None, frontage_m=375.0, access_roads=['Miller Creek Loop'], access_road='Miller Creek Loop', elev_ft=['1,520', '1,750'], elev_m=[463.3, 533.3],
             soil={'status': 'ok', 'septic': 'Very limited', 'units': [['Brackett', 1.0]], 'bedrock_in': [11, 15]},
             near={'town': {'name': 'Johnson City', 'drive_mi': 9.2, 'straight_mi': 7.0, 'xy': [3000.0, 9000.0]}, 'schools': [], 'buildings_200m': 1},
             tax_est=[3060.0, 3410.0], market_value=327260.0)
SC = {'radius_m': 245.0, 'tex_m': 0.3, 'outer_m': 6400.0, 'center_utm': [0.0, 0.0], 'low_xy': [150.0, -60.0], 'high_xy': [-120.0, 150.0], 'mask': {'half': 300, 'px': 1024}}
GEO = {'frontage': [[[0, 0], [100, 0]]], 'flood_mask': True}
FLOODY = dict(LANDF, gis_acres=2.22, outline_acres=2.22, legal_acres=0.0, city='SUNRISE BEACH', elev_ft=['820', '830'], elev_m=[250.4, 254.2],
              flood={'status': 'mapped', 'zones': {'X': 0.361, 'AE': 0.639}, 'sfha_share': 0.639, 'covered_share': 1.0},
              slope=dict(LAND['slope'], acres_lt15=1.88), near=dict(LANDF['near'], buildings_200m=60))


def ids(ms):
    return [m['id'] for m in ms]


def test_one_fact_per_moment_in_plain_words():
    ms = F.moments(LANDF)
    assert ids(ms) == ['title', 'size', 'frontage', 'gentle', 'elevation', 'flood', 'septic', 'value', 'summary']
    by = {m['id']: m for m in ms}
    assert by['title']['k'] == 'Gregg County, Texas' and by['title']['v'] == '15.0 acres of land near Johnson City'      # place name + what it is
    assert by['title']['labels'] == ['Johnson City, 9 miles by road']                # drawn on the land, not a box
    assert by['size']['v'] == '15.0 acres' and by['size']['s'] == '16.71 acres on the deed, 15.0 by the mapped outline'
    assert by['frontage']['v'] == '≈ 1,230 ft' and by['frontage']['s'] == 'along Miller Creek Loop'
    assert by['gentle']['v'] == '≈ 2.5 acres' or by['gentle']['v'] == '≈ 2.4 acres'
    assert by['elevation']['v'] == '1,520–1,750 ft' and by['elevation']['s'] == 'a rise of 230 ft across the lot'
    assert by['flood']['v'] == 'Outside the flood zone'
    assert by['septic']['v'] == 'Very limited' and 'bedrock at 11–15 inches' in by['septic']['s']
    assert by['value']['v'] == '$327,260' and by['value']['s'] == 'Estimated tax $3,060–3,410 a year, before exemptions'
    assert by['summary']['v'] == '15.0 acres near Johnson City, with 1,230 ft of road frontage.'
    for m in ms:
        if m['id'] not in ('title', 'summary'):
            assert m['src'], m['id']                       # a small source line per fact
        t = ' '.join(str(m.get(k) or '') for k in 'kvs')
        assert not any(ord(c) > 0x2000 and c not in '–≈’' for c in t), t      # no emoji or symbols
        assert F.words(m) <= 16, (m['id'], F.words(m))    # short enough to read in one look


def test_a_fact_that_is_not_in_the_data_is_not_shown():
    f = dict(LANDF, near={'town': None, 'schools': []}, soil={'status': 'error'}, frontage_m=0.0, market_value=None, tax_est=None,
             flood={'status': 'unmapped'}, legal_acres=None)
    by = {m['id']: m for m in F.moments(f)}
    assert 'labels' not in by['title'] and 'septic' not in by
    assert by['title']['v'] == '15.0 acres of land'
    assert by['frontage']['v'] == 'None found' and 'Check legal access' in by['frontage']['s']
    assert by['flood']['v'] == 'Not mapped by FEMA' and 'not the same as no flood risk' in by['flood']['s']
    assert by['value']['v'] == 'Not published'
    assert by['size']['s'] == "measured on the county's parcel map; no building on the tax roll"
    assert by['summary']['v'] == '15.0 acres.'
    ov = F.build(f, SC, {})
    assert 'show' not in ov['title'] and not any(m.get('show', {}).get('kind') == 'frontage' for m in ov['cards'])     # nothing drawn for a missing fact
    assert F.film_issues(ov, f) == []


def test_no_buildings_is_only_said_when_nothing_speaks_against_it():
    """26 Dec: Gillespie 32988 said "no buildings on the tax roll" over a photo with a red roof on the lot; the county's
    own description mentions a mobile home there (taxed apart)."""
    from legal_desc import NOTE
    say = lambda **k: {m['id']: m for m in F.moments(dict(LANDF, **dict(dict(imp_value=0.0, legal_acres=LANDF['gis_acres'], legal_desc=''), **k)))}['size']['s']
    assert 'no buildings on the tax roll' in say(buildings_on_lot=0)
    assert say(buildings_on_lot=1).endswith('on the deed')
    assert say(legal_desc='ABS A1, 18.8 ACRES ' + NOTE).endswith('on the deed')


def test_reading_time_and_one_idea_at_a_time():
    for f in (LANDF, HOME, FLOODY):
        ms, cred = F.schedule(F.moments(f))
        for m in ms:
            assert m['full1'] - m['full0'] >= max(2.5, 0.3 * F.words(m)) - 1e-6, m['id']
        for a, b in zip(ms, ms[1:]):
            assert b['t0'] >= a['t1'] + F.GAP - 1e-6                    # never two texts at once
        assert ms[0]['t0'] >= 0.5 and cred['t0'] >= ms[-1]['t1'] and cred['t1'] <= 46 and cred['t1'] - cred['t0'] >= 2.0
        assert abs(cred['t1'] - (46 - F.END_FADE)) < 1e-6


def test_a_full_film_drops_optional_moments_never_reading_time():
    long = copy.deepcopy(LANDF)
    ms = F.moments(long)
    for m in ms:
        if m['id'] in ('size', 'frontage', 'gentle', 'flood', 'value'):
            m['s'] = m['s'] + ' and five more words here'
    out, _ = F.schedule(ms)
    assert 'elevation' not in ids(out) and 'size' in ids(out) and 'value' in ids(out)
    for m in out:
        assert m['full1'] - m['full0'] >= F.need(m) - 1e-6


def test_three_to_five_shots_one_calm_move_each():
    ov = F.build(LANDF, SC, GEO)
    for fmt, sh in ov['film']['shots'].items():
        assert [s['id'] for s in sh] == ['A', 'B', 'C', 'D', 'E']
        assert sh[0]['c0'] == 0 and sh[-1]['c1'] == 46
        for a, b in zip(sh, sh[1:]):
            assert a['c1'] == b['c0']
        for s in sh:
            assert abs(s['b']['az'] - s['a']['az']) <= 15 and abs(s['b']['pitch'] - s['a']['pitch']) <= 8
            assert s['fov'] <= 40                                        # a long lens (the old film: 38 / 50 / 58)
            for e in (s['a'], s['b']):
                assert e['r'] >= 4 * SC['radius_m']                       # far away, never a close pass
                assert e['pitch'] >= s['fov'] / 2 + 14                    # no horizon
                assert F.far_reach(e['r'], e['pitch'], fmt) <= 0.8 * SC['outer_m'] + 1
    land = {s['id']: s for s in ov['film']['shots']['land']}
    assert land['C']['a']['pitch'] < 45 and land['B']['a']['pitch'] >= 65      # open land: an oblique relief shot, the boundary from above
    assert abs(off(stands(land['C']['a']['az']), F.bearing(SC['low_xy']) - 7)) < 0.02      # the relief is filmed from the low side
    assert F.film_issues(ov, LANDF) == []


def stands(az):
    """The compass side the camera stands on, from the angle in the overlay, by scene_v2.html's own formula: the camera
    is at x = r sin(az) (east) and z = r cos(az), and z runs south there."""
    th = math.radians(az)
    return F.bearing((math.sin(th), -math.cos(th)))


def off(a, b):
    return (a - b + 180) % 360 - 180


def test_the_camera_stands_where_the_rules_say():
    """26 Dec: shots() gave the compass side of the camera while scene_v2.html counts that angle from the south and the
    other way round: "north up" was south up, and the way to town ran out of the bottom of the opening shot."""
    src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scene_v2.html')).read()
    assert 'camera.position.set(target.x + r * Math.cos(ph) * Math.sin(th), target.y + r * Math.sin(ph), target.z + r * Math.cos(ph) * Math.cos(th));' in src
    assert 'pos[3 * k] = xs[i];' in src and 'pos[3 * k + 2] = -ys[j];' in src          # x = east, z = south
    ms, _ = F.schedule(F.moments(LANDF))
    for town in ((3000, 9000), (-700, -7300), (680, 540), (-5000, 100)):
        for fmt in F.FORMATS:
            sh = {s['id']: s for s in F.shots(ms, fmt, 245.0, 0.3, 6400.0, False, town, (-150, 60), 10.0)}
            for s in ('B', 'E'):
                for e in (sh[s]['a'], sh[s]['b']):
                    assert abs(off(stands(e['az']), 180)) <= 13, (s, e)          # from the south, looking north: north is up
            for e in (sh['A']['a'], sh['A']['b']):
                assert abs(off(F.bearing(town), stands(e['az']) + 180)) <= 12, (town, e)        # the town nearly straight ahead


def test_a_shot_can_be_filmed_from_another_side():
    ms, _ = F.schedule(F.moments(LANDF))
    a = {s['id']: s for s in F.shots(ms, 'land', 245.0, 0.3, 6400.0, False, (3000, 9000))}
    keep = F.TURN
    try:
        F.TURN = {'D': 45}
        b = {s['id']: s for s in F.shots(ms, 'land', 245.0, 0.3, 6400.0, False, (3000, 9000))}
    finally:
        F.TURN = keep
    assert abs(off(stands(b['D']['a']['az']), stands(a['D']['a']['az'])) - 45) < 0.02      # clockwise on the compass
    assert all(a[k] == b[k] for k in 'ABCE')


def test_a_mountain_side_is_never_filmed_from_behind_its_crest():
    ms, _ = F.schedule(F.moments(LANDF))
    for relief, lo, hi in ((60.0, 25, 60), (30.0, 140, 180)):
        sh = {s['id']: s for s in F.shots(ms, 'land', 245.0, 0.3, 6400.0, False, None, (-150, 60), relief)}
        d = [abs(off(stands(sh['D'][e]['az']), stands(sh['C']['a']['az']))) for e in 'ab']
        assert all(lo <= x <= hi for x in d), (relief, d)


def test_built_up_ground_is_only_filmed_steeply_and_from_high():
    assert F.built_up(FLOODY) and not F.built_up(LANDF) and F.built_up(HOME)
    assert F.built_up(dict(LANDF, near={'town': None}, city='X')) and not F.built_up(dict(LANDF, near={'town': None}))     # no footprints: the tax roll decides
    small = dict(SC, radius_m=85.0)
    ov = F.build(FLOODY, small, GEO)
    assert ov['film']['built_up'] is True and ov['film']['ve'] == 1.0
    for fmt, sh in ov['film']['shots'].items():
        for s in sh:
            for e in (s['a'], s['b']):
                assert e['pitch'] >= 55, (fmt, s['id'], e)
                assert e['r'] * math.sin(math.radians(e['pitch'])) >= 300 - 1
                assert e['r'] >= 0.85 * small['tex_m'] * F.FORMATS[fmt][1] / (2 * math.tan(math.radians(s['fov'] / 2))) - 1     # never closer than the photo is sharp
    assert F.film_issues(ov, FLOODY) == []
    bad = copy.deepcopy(ov); bad['film']['shots']['land'][2]['a']['pitch'] = 35
    assert any('built-up' in x for x in F.film_issues(bad, FLOODY))
    low = copy.deepcopy(ov); low['film']['shots']['land'][1]['a']['r'] = 150
    assert any('above built-up ground' in x for x in F.film_issues(low, FLOODY))


def test_real_relief_unless_nearly_flat_open_land():
    assert F.vertical_exaggeration(LANDF, 245) == 1.0                       # 70 m of rise over 490 m: real relief
    flat = dict(LANDF, elev_m=[1000.0, 1004.0], elev_ft=['3,280', '3,290'])
    assert F.vertical_exaggeration(flat, 245) == 1.3
    assert F.vertical_exaggeration(dict(flat, near=dict(LANDF['near'], buildings_200m=30)), 245) == 1.0
    assert 'exaggerated 1.3×' in F.credits(flat, 1.3)[1] and 'exaggerated' not in ' '.join(F.credits(LANDF, 1.0))
    ov = F.build(flat, SC, GEO)
    assert ov['film']['ve'] == 1.3 and F.film_issues(ov, flat) == []
    ov['credit'] = F.credits(flat, 1.0)
    assert any('exaggeration' in x for x in F.film_issues(ov, flat))


def test_facts_are_shown_on_the_land():
    ov = F.build(LANDF, SC, GEO)
    show = {m['id']: m.get('show') for m in ov['cards']}
    assert show['frontage'] == {'kind': 'frontage', 'lines': GEO['frontage'], 'label': '1,230 ft'}
    assert ov['title']['show'] == {'kind': 'town', 'xy': [3000.0, 9000.0], 'label': 'Johnson City, 9 miles by road'}
    assert show['elevation'] == {'kind': 'elev', 'low': SC['low_xy'], 'high': SC['high_xy'], 'labels': ['Low point', 'High point']}
    assert show['gentle'] == {'kind': 'tint', 'channel': 'gentle'} and show['size'] == {'kind': 'fill'}
    assert show['flood'] is None                                           # outside the flood zone: nothing to tint
    ov2 = F.build(FLOODY, dict(SC, radius_m=85.0), GEO)
    fl = [m for m in ov2['cards'] if m['id'] == 'flood'][0]
    assert fl['v'] == '64% in flood zone AE' and fl['show'] == {'kind': 'tint', 'channel': 'flood'}
    assert 'show' not in [m for m in F.build(FLOODY, dict(SC, radius_m=85.0), {})['cards'] if m['id'] == 'flood'][0]     # no polygon, no tint


def test_every_figure_is_checked_against_the_facts():
    ov = F.build(LANDF, SC, GEO)
    assert F.fact_check(ov, LANDF) == []
    for mid, wrong in (('size', '16.0 acres'), ('frontage', '≈ 2,000 ft'), ('value', '$400,000'), ('elevation', '1,500–1,800 ft')):
        o = copy.deepcopy(ov)
        [m for m in o['cards'] if m['id'] == mid][0]['v'] = wrong
        assert any(x.startswith(mid) for x in F.fact_check(o, LANDF)), mid
    o = copy.deepcopy(ov); o['cards'][1]['src'] = None
    t = copy.deepcopy(ov); t['title']['labels'] = ['Johnson City, 4 miles by road']
    assert any(x.startswith('title') for x in F.fact_check(t, LANDF))
    assert any('no source line' in x for x in F.fact_check(o, LANDF))
    o = copy.deepcopy(ov); o['cards'][2]['full1'] = o['cards'][2]['full0'] + 1.0
    assert any('to read' in x for x in F.film_issues(o, LANDF))
    o = copy.deepcopy(ov); o['cards'][2]['t0'] = o['cards'][1]['t1'] - 0.5
    assert any('together' in x for x in F.film_issues(o, LANDF))


def test_the_sheet_and_the_film_round_the_way_to_town_alike():
    """26 Dec: Blanco lies 6.5 miles away by road: the film said 7, the sheet 6."""
    import make_order
    for d, want in ((6.5, '7 miles'), (1.4, '1.4 miles')):
        f = dict(LANDF, near=dict(LANDF['near'], town=dict(LANDF['near']['town'], drive_mi=d)))
        row = [r[1] for r in make_order.sheet_rows(f) if r[0] == 'Town & schools'][0]
        assert f'≈ {want} by road' in row and F.moments(f)[0]['labels'] == [f'Johnson City, {want} by road'], row


def test_home_wording():
    by = {m['id']: m for m in F.moments(HOME)}
    assert by['title']['v'] == 'Home on 0.24 acres in Longview' and 'labels' not in by['title'] and 'septic' not in by
    assert by['size'] == {'id': 'size', 'k': 'Lot size', 'v': '0.24 acres', 's': '10,260 sq ft, home built in 2022', 'src': 'Gregg County Appraisal District, 2026'}
    assert by['frontage']['k'] == 'Street frontage' and by['frontage']['s'] == 'along Lone Oak Lane'
    assert by['gentle']['v'] == 'Sloping lot'
    assert by['school']['v'] == '0.3 miles away' and by['school']['s'] == 'Spring Hill High School, in a straight line'
    assert by['summary']['v'] == 'A home on 0.24 acres in Longview, built in 2022.'


def test_public_sample_names_no_street_and_no_value():
    for f in (HOME, LANDF):
        ov = F.build(f, dict(SC, radius_m=30.0 if f is HOME else 245.0), GEO, public_sample=True)
        t = ' | '.join(overlay_texts(ov))
        assert ov['public_sample'] is True and sample_leaks(ov, f) == []
        assert '$' not in t and 'lone oak' not in t.lower() and 'miller creek' not in t.lower() and 'value' not in t.lower() and 'tax' not in t.lower()
        assert 'value' not in [m['id'] for m in ov['cards']]
        assert 'spring hill' not in t.lower()                          # 26 Dec: nor the school of a home (next to the town it finds the house)
        if f is HOME:
            sch = [m for m in ov['cards'] if m['id'] == 'school'][0]
            assert sch['v'] == '0.3 miles away' and sch['s'] == 'High school, in a straight line'
        fr = [m for m in ov['cards'] if m['id'] == 'frontage'][0]
        assert fr['v'].startswith('≈ ') and fr['s'] in ('along the street', 'along the road')        # the length stays
        assert F.film_issues(ov, f) == []
    own = F.build(HOME, dict(SC, radius_m=30.0), GEO)
    assert sample_leaks(dict(own, public_sample=True), HOME)               # a customer's own film would leak: the check sees v2 texts
    assert any('source' in x.lower() or 'Overture' in x for x in overlay_texts(own))     # source lines and labels are read too


def test_qa_fails_a_film_that_breaks_the_rules():
    import json, subprocess, tempfile
    d = tempfile.mkdtemp()
    def qa(ov, f):
        json.dump(f, open(os.path.join(d, 'facts.json'), 'w')); json.dump(ov, open(os.path.join(d, 'overlay.json'), 'w'))
        subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'qa.py'), d], capture_output=True)
        return json.load(open(os.path.join(d, 'qa.json')))
    good = F.build(FLOODY, dict(SC, radius_m=85.0), GEO)
    r = qa(good, FLOODY)
    assert r['files']['look'] == 'v2' and r['files']['film_rules']['broken'] == [] and not [x for x in r['fails'] if 'film rule' in x]
    bad = copy.deepcopy(good)
    bad['film']['shots']['port'][3]['b']['pitch'] = 40            # a slanted shot over houses
    [m for m in bad['cards'] if m['id'] == 'flood'][0]['v'] = '10% in flood zone AE'     # a figure that is not in the facts
    bad['cards'][0]['full1'] = bad['cards'][0]['full0'] + 1.2      # too short to read
    fails = ' | '.join(x for x in qa(bad, FLOODY)['fails'] if 'film rule' in x)
    assert 'built-up ground' in fails and 'flood' in fails and 'to read' in fails
    sample = F.build(HOME, dict(SC, radius_m=30.0), GEO)           # a customer's film marked as a public sample: the v2 texts are read
    sample['public_sample'] = True
    assert [x for x in qa(sample, HOME)['fails'] if 'public sample' in x]


def test_fine_print_can_be_read_on_a_phone():
    """25 Dec: the source lines and credits were 16-17 px on 16:9, which is 7 px on a phone held sideways."""
    assert F.type_issues() == []
    assert abs(F.phone_px('land', 16) - 7.03) < 0.01 and F.phone_px('land', F.TYPE['land']['src']) >= 9
    old = {'land': {'src': 16, 'credit': 17, 'label': 21}, 'port': {'src': 23, 'credit': 24, 'label': 30}, 'sq': {'src': 15, 'credit': 16, 'label': 19}}
    bad = ' | '.join(F.type_issues(old))
    assert 'land: the src text is 7.0 px' in bad and 'land: the label text' in bad and 'sq: the credit text' in bad
    ov = F.build(LANDF, SC, GEO)
    assert ov['film']['type'] == F.TYPE and F.film_issues(ov, LANDF) == []
    small = copy.deepcopy(ov); small['film']['type']['land']['src'] = 14
    assert any('src text' in x for x in F.film_issues(small, LANDF))


def test_film_length_is_a_rule_of_the_region():
    """Texas: 46 s, as before. A region with more to tell replaces pick_total(); everything follows the overlay."""
    import make_order
    ov = F.build(LANDF, SC, GEO)
    assert ov['film']['total'] == 46.0 and ov['film']['spot'] == 0.0 and F.extra_show({'id': 'flood'}, LANDF, SC, GEO) is None
    keep = F.pick_total
    try:
        F.pick_total = lambda ms: 58.0
        long = F.build(LANDF, SC, GEO)
    finally:
        F.pick_total = keep
    assert long['film']['total'] == 58.0 and F.film_issues(long, LANDF) == []
    assert long['film']['credits']['t1'] == 58.0 - F.END_FADE and all(sh[-1]['c1'] == 58.0 for sh in long['film']['shots'].values())
    assert long['summary']['t1'] > ov['summary']['t1']                                  # the extra seconds are reading time, spread over the moments
    assert make_order.send_kbps(46) == 4100 and make_order.send_kbps(65) < 3400         # the copy to send stays under 30 MB
    assert (make_order.send_kbps(65) + 128) * 65 / 8000 <= 28.6
    src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'render.cjs')).read()
    assert "[?&]T=" in src and 't <= T' in src and 'FPS * LEN' in src and 'Math.abs(F1 - F0) : T)' in src                    # the renderer takes the length from the order
    qa = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'qa.py')).read()
    assert "get('total', 46)" in qa


def test_the_rise_never_contradicts_the_two_heights():
    f = dict(LANDF, elev_ft=['350', '380'], elev_m=[108.1, 114.4])         # 354.7 and 375.3 ft: a rise of 20, not 30
    m = [x for x in F.moments(f) if x['id'] == 'elevation'][0]
    assert m['v'] == '350–380 ft' and '20 ft' not in m['s'], m
    assert 'a rise of 230 ft' in [x for x in F.moments(LANDF) if x['id'] == 'elevation'][0]['s']


def test_a_big_ranch_never_shows_the_edge_of_the_scene():
    """26 Dec, Brewster County (162 acres, 570 m radius): grey sky in the upper corners of the opening."""
    ov = F.build(dict(LANDF, gis_acres=161.9, outline_acres=161.9, legal_acres=160.0), dict(SC, radius_m=573.0), GEO)
    for fmt, sh in ov['film']['shots'].items():
        for s in sh:
            for e in (s['a'], s['b']):
                assert F.corner_reach(e['r'], e['pitch'], fmt) <= 0.95 * SC['outer_m'] + 1, (fmt, s['id'], e)
                assert e['r'] >= 4 * 573


if __name__ == '__main__':
    for k, v in list(globals().items()):
        if k.startswith('test_'):
            v(); print('ok', k)
