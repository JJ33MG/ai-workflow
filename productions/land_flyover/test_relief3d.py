"""python3 test_relief3d.py : the height logic of the 3D trial (relief3d.py), on made-up surfaces. No network."""
import os
import numpy as np
from shapely.geometry import Polygon, box
import relief3d as R


def grid(poly, step=1.0):
    x0, y0, x1, y1 = poly.bounds
    X, Y = np.meshgrid(np.arange(x0 + 0.5, x1, step), np.arange(y0 + 0.5, y1, step))
    return np.column_stack([X.ravel(), Y.ravel()])


def test_height_above_ground():
    dtm = np.full((5, 5), 10.0); dtm[2, 2] = np.nan              # no ground measured under a building
    dsm = np.full((5, 5), 10.0); dsm[2, 2] = 16.0; dsm[0, 0] = 9.5; dsm[4, 4] = np.nan
    h = R.height_above_ground(dsm, dtm)
    assert abs(h[2, 2] - 6) < 1e-5 and h[0, 0] == 0 and h[4, 4] == 0 and np.isfinite(h).all()


def test_flat_roof_ignores_a_chimney():
    p = box(0, 0, 12, 8); q = grid(p); z = np.full(len(q), 3.2); z[5] = 5.0
    r = R.fit_roof(q, z, p)
    assert r['kind'] == 'flat' and abs(r['at'](np.array([[1.0, 1.0]]))[0] - 3.2) < 0.05


def test_gable_keeps_ridge_and_eaves():
    p = box(0, 0, 14, 8); q = grid(p)
    rng = np.random.default_rng(1)
    z = 7.0 - 0.8 * np.abs(q[:, 1] - 4) + rng.normal(0, 0.12, len(q))
    r = R.fit_roof(q, z, p)
    assert r['kind'] == 'gable', r['kind']
    ridge, eave = r['at'](np.array([[7, 4.0], [7, 0.0]]))
    assert abs(ridge - 7.0) < 0.35 and abs(eave - 3.8) < 0.35, (ridge, eave)
    top, wall = R.roof_and_walls(p, r, -0.4)
    assert abs(top[:, :, 2].max() - ridge) < 0.3 and abs(wall[:, :, 2].min() + 0.4) < 1e-5
    area = 0.5 * np.abs(np.cross(np.append(top[:, 1, :2] - top[:, 0, :2], np.zeros((len(top), 1)), 1),
                                 np.append(top[:, 2, :2] - top[:, 0, :2], np.zeros((len(top), 1)), 1))[:, 2]).sum()
    assert abs(area - p.area) < 0.05                              # the roof covers the footprint once, no holes
    flat = wall.reshape(-1, 3)
    assert all(p.exterior.distance(__import__('shapely').Point(x, y)) < 1e-3 for x, y, _ in flat)      # clean vertical walls


def test_irregular_roof_follows_the_measurement():
    p = Polygon([(0, 0), (20, 0), (20, 8), (8, 8), (8, 20), (0, 20)])
    q = grid(p); z = np.where(q[:, 0] > 10, 3.0, np.where(q[:, 1] > 10, 9.0, 5.5))
    r = R.fit_roof(q, z, p)
    assert r['kind'] == 'measured'
    top, _ = R.roof_and_walls(p, dict(r, at=lambda P: np.full(len(P), 4.0)), 0.0)
    c = top[:, :, :2].mean(1)
    assert all(p.buffer(1e-6).contains(__import__('shapely').Point(*x)) for x in c)                    # nothing across the notch


def test_what_stays_flat():
    assert not R.building_height_ok(np.full(50, 0.3))             # built after the flight: no height, nothing invented
    assert R.building_height_ok(np.full(50, 5.0), 100)
    assert not R.building_height_ok(np.full(9, 18.0), 12)         # a crown over a shed is no tower
    assert R.under_trees(np.full(9, 6.0), np.full(20, 8.0)) and not R.under_trees(np.full(9, 6.0), np.full(20, 0.2))
    assert R.outline_fits_laser(np.full(20, 3.0), np.zeros(30))
    assert not R.outline_fits_laser(np.r_[np.full(10, 3.0), np.zeros(10)], np.zeros(30))               # only half was there before
    assert not R.outline_fits_laser(np.full(20, 3.0), np.full(30, 3.0))                                # an older, larger building


def test_canopy():
    h = np.zeros((120, 120), np.float32)
    h[20:80, 20:80] = 14; h[30:70:7, 30:70:7] = 0                # a wood with bare gaps
    h[100, :] = 9                                                 # a wire
    h[95:100, 30:35] = 12                                         # one tree
    h[50, 50] = 80                                                # a mast
    b = np.zeros(h.shape, bool); b[20:40, 60:80] = True           # a building or road
    c = R.clean_canopy(h, b)
    assert c[37, 37] > 12 and c[55, 55] > 12 and c.max() < 15     # gaps closed, no spike
    assert c[100, 90] == 0 and c[97, 32] == 0                     # wire and single tree flat
    assert c[25, 72] < 0.2 and c[110, 110] == 0
    assert (R.clean_canopy(np.zeros((30, 30), np.float32), np.zeros((30, 30), bool)) == 0).all()


def test_photo_overrules_old_trees():
    rng = np.random.default_rng(2)
    grass = np.clip(np.array([70, 120, 75]) + rng.normal(0, 4, (40, 40, 3)), 0, 255).astype(np.uint8)
    wood = np.clip(np.array([110, 105, 85]) + rng.normal(0, 40, (40, 40, 1)), 0, 255).astype(np.uint8).repeat(3, 2)
    assert R.looks_like_open_ground(grass, 1.0)[10:30, 10:30].mean() > 0.95
    assert R.looks_like_open_ground(wood, 1.0).mean() < 0.05


def test_wall_tone_is_muted():
    t = R.wall_tone(np.array([[250, 60, 60]] * 20)); assert t.max() - t.min() < 0.35 and 0.2 < t.mean() < 0.65
    assert R.wall_tone(np.zeros((0, 3), np.uint8)).shape == (3,)


def test_off_by_default():
    s = open(os.path.join(R.HERE, 'scene_v2.html')).read()
    assert "if (P.get('h3d') === '1') {" in s and "P.get('trees') === '1'" in s
    for f in ('make_order.py', 'be_order.py', 'nl_order.py', 'film_v2.py'):
        assert 'h3d' not in open(os.path.join(R.HERE, f)).read(), f


if __name__ == '__main__':
    for k, f in list(globals().items()):
        if k.startswith('test_'):
            f(); print('ok', k)
