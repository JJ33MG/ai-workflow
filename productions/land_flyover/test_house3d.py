"""python3 -m pytest test_house3d.py   (the drawing itself is not in git: its walls are checked against house3d/houses/roberts_ranch_walls.png)"""
import json, os, re, sys
import numpy as np, pytest
cv2 = pytest.importorskip('cv2'); pytest.importorskip('scipy'); pytest.importorskip('shapely')
from shapely.geometry import Polygon
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/house3d')
import house3d, photo_room
load = lambda n: json.load(open(f'{HERE}/house3d/houses/{n}.json')); A, B = load('roberts_ranch'), load('roberts_ranch_noplan')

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
    src = open(HERE + '/house3d/films/roberts_ranch.py').read(); b = src[src.index("if 'noplan'"):src.index('\nelse:')]; assert not re.search(r'sq ft|\d\s*[\'"×]\s*\d', b)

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
