"""python3 -m pytest test_house3d.py   (the drawing itself is not in git: its walls are checked against house3d/houses/roberts_ranch_walls.png)"""
import copy, json, os, re, sys
import numpy as np, pytest
cv2 = pytest.importorskip('cv2'); pytest.importorskip('scipy'); pytest.importorskip('shapely')
from shapely.geometry import Polygon
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/house3d')
import house3d, photo_room, film as filmplan, trace_plan, room_colours, site_ground, make_house
load = lambda n: json.load(open(f'{HERE}/house3d/houses/{n}.json')); A, B = load('roberts_ranch'), load('roberts_ranch_noplan')

def made(H, **film):
    """the film plan of a house, on a made-up plot of 300 x 200 m"""
    H = copy.deepcopy(H); H.setdefault('film', {}).update(film); line = [[-150, -100], [150, -100], [150, 100], [-150, 100]]
    L, tot = house3d.areas(H); O = dict(cards=[dict(id=i, k=i, v='1', s='', src='x') for i in ('size', 'frontage', 'elevation', 'flood')]); cams = {}
    for i, r in enumerate(('living', 'dining', 'kitchen')): C, az, f = (([14.87, 4.84, 39.9], 119, 3191), ([19.65, 5, 18.25], 327.5, 2773), ([21.06, 4.72, 2.59], 336, 3149))[i]; cams[r] = dict(C=C, az=az, f=f, w=4600, h=3700, cx=2300, cy=1850)
    return filmplan.make(H, dict(aerial=dict(line=line), origin=[H['geo']['east'], H['geo']['north']], labels=L, total=round(tot, -1)), O, cams)

def test_walls_lie_where_the_drawing_has_them():
    want = cv2.imread(HERE + '/house3d/houses/roberts_ranch_walls.png', 0) > 127; got = np.zeros_like(want, np.uint8); s = 20     # 20 px per foot, first floor, two feet of margin
    f = A['floors'][0]; px = lambda p: np.round((np.array(p) + 2) * s).astype(np.int32)
    foot = np.zeros_like(got)
    for q in f['footprint']: cv2.fillPoly(foot, [px(q)], 1)
    rooms = np.zeros_like(got)
    for r in f['rooms']: cv2.fillPoly(rooms, [px(r['poly'])], 1)
    got = cv2.dilate(foot, np.ones((3, 3), np.uint8)) & ~cv2.erode(rooms, np.ones((3, 3), np.uint8)) & 1
    near = cv2.dilate(got, np.ones((13, 13), np.uint8)); inside = foot > 0; miss = (want & inside & (near == 0)).sum() / (want & inside).sum()
    assert miss < .02, f'{miss:.1%} of the drawn walls has no wall in the model within 3.6 inches'

def test_areas_follow_the_written_sizes():
    L, tot = house3d.areas(A); a = {l['name']: l['sqft'] for l in L}
    assert a['Living room'] == round((12 + 3.5 / 12) * (12 + 5 / 12)) == 153 and round(tot, -1) == 1850
    for f in A['floors']:                                          # and the drawn outline agrees with what is written
        for r in f['rooms']:
            if r.get('dims'): w = next(l['sqft'] for l in L if l['id'] == r['id']); assert abs(Polygon(r['poly']).area - w) / w < .06, r['id']

def test_rooms_do_not_overlap_and_stay_inside():
    for f in A['floors']:
        from shapely.ops import unary_union
        P = [Polygon(r['poly']) for r in f['rooms']]; foot = unary_union([Polygon(q) for q in f['footprint']] + P).buffer(0); assert abs(unary_union(P).area - sum(p.area for p in P)) < .5; assert all(p.difference(foot).area < .01 for p in P)

def test_without_a_plan_nothing_is_said_about_the_layout():
    assert all(f['rooms'] == [] and f['stairs'] == [] for f in B['floors']) and B['furniture'] == []
    L, _ = house3d.areas(B); assert L == []
    F = made(B); assert not re.search(r"sq ft|\d\s*['\"×]\s*\d", ' '.join(str(c.get(k) or '') for c in F['cards'] for k in ('k', 'v', 's') if not c.get('credit') and c['a'] > F['outside'])) and F['labels'] == {}

def camera(H):
    Q = H['photos']['living']; return photo_room.solve(Q['matches'], (5000, 4016))
def test_photo_camera_fits_the_plan():
    p, e, size = camera(A); assert e.max() < 5000 * .006 and 4 < p[7] < 5.5

def test_room_size_from_the_photo_alone_is_close_to_the_plan():
    p, e, size = camera(B); assert abs(size['depth'] - (12 + 5 / 12)) < .4                                                       # one photo, ceiling taken as 8 ft
    q, _, _ = camera(A); assert np.hypot(p[6] - (q[6] - .43), p[8] - (q[8] - 42.13)) < 1.5

def test_solver_finds_a_camera_it_has_not_seen():
    from scipy.spatial.transform import Rotation as R
    C = np.array([9., 5., -8.]); M = R.from_rotvec(photo_room.look(C, [1, 4, -3])).as_matrix(); X = np.array([[0, 8, 0], [0, 0, 0], [0, 8, -11], [0, 0, -11], [6, 8, 0], [6, 0, 0]], float); q = (X - C) @ M.T; U = np.c_[2000 + 2600 * q[:, 0] / q[:, 2], 1500 + 2600 * q[:, 1] / q[:, 2]]
    N = [[0, 8, 0], [0, 0, 0], [0, 8, '-a'], [0, 0, '-a'], ['b', 8, 0], ['b', 0, 0]]; p, e, s = photo_room.solve([[n, u.tolist()] for n, u in zip(N, U)], (4000, 3000)); assert e.max() < 3 and abs(s['a'] - 11) < .3 and np.abs(p[6:9] - C).max() < .4

def test_the_example_is_the_museum():
    assert all(h['id'].startswith('roberts-ranch') or 'Roberts Ranch' in h['title'] for h in (A, B)) and all('Immokalee' in h['place'] and 'HABS FL-612-A' in h['photos']['living']['source'] for h in (A, B))

def test_the_film_cuts_on_the_beat_shows_the_land_first_and_walks_through_the_doors():
    F = made(A); beat = lambda t: abs((t - filmplan.FIRST) / filmplan.BEAT - round((t - filmplan.FIRST) / filmplan.BEAT)) < .02; assert 70 <= F['T'] <= 90 and F['outside'] > 20
    assert all(beat(p['t'][0] + .55) for p in F['photos']) and [p['id'] for p in F['photos']] == ['living', 'dining', 'kitchen']
    c = sorted(F['cards'], key=lambda c: c['a']); assert all(a['b'] <= b['a'] + .06 for a, b in zip(c, c[1:])), 'two texts at once'; assert all(q['b'] - q['a'] > 2.4 for q in c)
    from shapely.geometry import LineString; from shapely.ops import unary_union
    fl = A['floors'][0]; cams = [([14.87, 39.9], [19.65, 18.25]), ([19.65, 18.25], [21.06, 2.59])]; room = unary_union([Polygon(r['poly']) for r in fl['rooms']]).buffer(.02); gaps = [Polygon([(o['at'] - .6, o['a']), (o['at'] + .6, o['a']), (o['at'] + .6, o['b']), (o['at'] - .6, o['b'])]) if o['axis'] == 'v' else Polygon([(o['a'], o['at'] - .6), (o['b'], o['at'] - .6), (o['b'], o['at'] + .6), (o['a'], o['at'] + .6)]) for o in fl['openings'] if o['kind'] != 'window']
    for a, b in cams: assert LineString(filmplan.walk(fl, a, b)).difference(unary_union([room] + gaps).buffer(.05)).length < .1, 'the camera goes through a wall'

def test_the_maker_is_only_in_the_brand_line_so_it_can_be_left_out():
    F = made(A); b = F.pop('brand'); assert b['text'] == 'plotflight.com' and b['a'] > F['T'] - 12 and 'plotflight' not in json.dumps(F).lower(); assert any('Library of Congress' in c['s'] for c in F['cards'] if c.get('credit'))

def test_ad_shots_are_there(): F = made(A); assert set(F['shots']) == {'open', 'inside', 'roof_closing', 'rise'} and all(0 < a < b <= F['T'] for a, b in F['shots'].values())

def test_hip_roof_is_closed_and_meets_its_ridge():
    M = house3d.Mesh(); house3d.build_hip(M, dict(group='roof', type='hip', x=[0, 30], z=[0, 40], plate=8, ridge=14, over=1.5)); top = [f for f in M.F if f['mat'] == 'roof']; P = np.concatenate([f['p'] for f in top])
    assert len(top) == 4 and all(f['n'][1] > 0 for f in top) and abs(P[:, 1].max() - 14.14) < .01 and P[:, 1].min() > 6 and np.allclose([P[:, 0].min(), P[:, 0].max(), P[:, 2].min(), P[:, 2].max()], [-1.5, 31.5, -1.5, 41.5])

def test_empty_rooms_get_plain_furniture_that_stays_inside():
    H = copy.deepcopy(A); H['furniture'] = []; H.pop('default_furniture', None); F = house3d.default_furniture(H); assert len(F) >= 6
    for f in F:
        if f.get('floor', 0) == 0: assert any(Polygon(r['poly']).contains(__import__('shapely.geometry').geometry.Point(f['at'])) for r in H['floors'][0]['rooms']), f

def plan_picture():
    im = np.full((900, 1100, 3), 255, np.uint8); k = 30; w = 14
    for x0, y0, x1, y1 in ((100, 100, 100 + 14 * k, 100 + 12 * k), (100 + 14 * k + w, 100, 100 + 26 * k + w, 100 + 12 * k)): cv2.rectangle(im, (x0 - w, y0 - w), (x1 + w - 1, y1 + w - 1), (0, 0, 0), -1)
    for x0, y0, x1, y1 in ((100, 100, 100 + 14 * k, 100 + 12 * k), (100 + 14 * k + w, 100, 100 + 26 * k + w, 100 + 12 * k)): cv2.rectangle(im, (x0, y0), (x1 - 1, y1 - 1), (255,) * 3, -1)
    x = 100 + 14 * k; cv2.rectangle(im, (x, 200), (x + w - 1, 290), (255,) * 3, -1); cv2.rectangle(im, (200, 86), (290, 99), (255,) * 3, -1); cv2.line(im, (200, 92), (290, 92), (0, 0, 0), 2); return im

def test_a_plan_picture_becomes_rooms_with_doors_and_a_wrong_size_is_reported(tmp_path):
    cv2.imwrite(str(tmp_path / 'p.png'), plan_picture()); R = [dict(name='Living room', at=[300, 300], size=["14'", "12'"]), dict(name='Kitchen', at=[700, 300], size=['12\' 0"', 12])]; T = trace_plan.trace(dict(image='p.png', rooms=R), 'up', base=str(tmp_path)); assert abs(T['k'] - 30) < .3 and T['warn'] == []
    r, o = trace_plan.to_house(T, 'up', [0, 0]); a = [Polygon(q['poly']).area for q in r]; assert abs(a[0] - 168) < 4 and abs(a[1] - 144) < 4 and sorted(q['kind'] for q in o) == ['door', 'window']
    R[1]['size'] = ["15'", "12'"]; assert any('Kitchen' in w for w in trace_plan.trace(dict(image='p.png', rooms=R), 'up', base=str(tmp_path))['warn'])

def test_written_sizes_are_read():
    for s, v in (("12'3½\"", 12 + 3.5 / 12), ("12' 3 1/2\"", 12 + 3.5 / 12), ("12'-6\"", 12.5), ("12'", 12), (11.25, 11.25), ("10'11\"", 10 + 11 / 12)): assert abs(trace_plan.feet(s) - v) < 1e-6, s

def test_colours_come_from_a_colour_photo_only():
    im = np.zeros((600, 900, 3), np.uint8); im[:60] = (245, 245, 245); im[60:420] = (190, 215, 225); im[420:] = (60, 95, 140); c = room_colours.sample(im); assert c['floor'][0] > c['floor'][1] > c['floor'][2] and min(c['ceiling']) > 215 and abs(c['wall'][0] - 225) < 20
    assert room_colours.sample(cv2.cvtColor(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), cv2.COLOR_GRAY2BGR)) is None

def test_a_broken_tile_in_the_aerial_is_mended_and_a_good_one_left_alone():
    g = np.random.default_rng(1); n = cv2.GaussianBlur(g.normal(0, 60, (1024, 1024)).astype(np.float32), (0, 0), 9) * 9; good = np.clip(np.stack([90 + n, 118 + n, 112 + n * 1.1], 2), 0, 255).astype(np.uint8); q, b = site_ground.mend(good); assert b is None
    bad = good.copy(); bad[300:560, 420:680, 0] = np.clip(bad[300:560, 420:680, 0].astype(int) + 110, 0, 255); q, b = site_ground.mend(bad); assert b and max(abs(np.array(b) - [420, 300, 680, 560])) <= 6 and np.abs(q[320:540, 440:660].astype(int) - good[320:540, 440:660]).mean() < 6

def test_a_plan_leaves_out_what_was_not_given_and_one_floor_opens_up():
    a, b = [[0, 0], [10, 0], [10, 10], [0, 10]], [[10.4, 0], [20, 0], [20, 6], [10.4, 6]]; f = trace_plan.outline([a, b], .4); assert len(f) == 1 and abs(Polygon(f[0]).area - (10.8 * 10.8 + 9.6 * 6.8 + .0)) < 3 and not Polygon(f[0]).contains(__import__('shapely').Point(15, 9)); assert trace_plan.written(12 + 3.5 / 12) == "12'3½\"" and trace_plan.written(12) == "12'0\""
    H = dict(units='ft', ground=-1.2, wall=.4, floors=[dict(level=0, height=8, footprint=f, rooms=[dict(id='a', name='A', poly=a), dict(id='b', name='B', poly=b)], openings=[])], roofs=[dict(group='roof', type='hip', x=[-.4, 20.4], z=[-.4, 10.4], plate=8, ridge=12, over=1)], furniture=[]); M = house3d.build(H)[0]; assert {q['grp'] for q in M.F if q['mat'] == 'ceil'} == {'roof'}

def test_a_house_in_town_is_not_told_the_town_is_miles_away():
    import film; t = dict(name='Immokalee', miles='1.2 miles', xy=[1, 2])
    a = film.town_card(dict(place='12.9 acres in Immokalee, Florida', town=t)); assert (a['k'], a['s'], a['show']['label']) == ('Town center', 'by road to the center of Immokalee', 'Town center')
    b = film.town_card(dict(place='12.9 acres near Boone', town=dict(t, name='Mabel'))); assert (b['k'], b['s']) == ('Nearest town', 'by road to Mabel')
