"""python3 test_photo_grade.py"""
import numpy as np

import photo_grade as pg

flat = lambda rgb, h=120, w=200: np.tile(np.array(rgb, dtype=np.float32), (h, w, 1))
sat = lambda a: float((a.max(-1) - a.min(-1)).mean())
QUIET = dict(grain=0, vignette=0, soften=0)

# shape, range and type are kept; the same input gives the same output
a = np.random.default_rng(1).random((90, 160, 3)).astype(np.float32)
g = pg.grade(a)
assert g.shape == a.shape and g.dtype == np.float32 and 0 <= g.min() and g.max() <= 1
assert np.array_equal(g, pg.grade(a))

# colours come down, green water and grass more than a red roof
green, red = flat((0.10, 0.42, 0.18)), flat((0.55, 0.25, 0.18))
kg, kr = sat(pg.grade(green, **QUIET)) / sat(green), sat(pg.grade(red, **QUIET)) / sat(red)
assert kg < 0.75 and kg < kr - 0.08 and 0.6 < kr < 1.0, (kg, kr)

# a grey stays grey enough (the split tone is slight) and the brightness is about kept
grey = pg.grade(flat((0.5, 0.5, 0.5)), **QUIET)
assert abs(grey.mean() - 0.5) < 0.04 and sat(grey) < 0.03

# blacks are raised, whites are held back: no pure black or white
assert pg.grade(flat((0, 0, 0)), **QUIET).min() > 0.02 and pg.grade(flat((1, 1, 1)), **QUIET).max() < 0.995

# no sharpening: across a hard edge the brightness only moves between its two sides (no halo)
edge = np.concatenate([flat((0.25, 0.25, 0.25), 60, 100), flat((0.75, 0.75, 0.75), 60, 100)], axis=1)
e = pg.grade(edge, grain=0, vignette=0)[30] @ pg.LUM
assert e.min() >= e[0] - 1e-4 and e.max() <= e[-1] + 1e-4 and np.all(np.diff(e) >= -1e-4)
# ... and the lens softness spreads that edge over more than one pixel
assert int(((e > e[0] + 0.02) & (e < e[-1] - 0.02)).sum()) >= 2

# vignette: corners darker than the centre, but gently
v = pg.grade(flat((0.5, 0.5, 0.5)), grain=0, soften=0)
assert 0.80 < v[0, 0].mean() / v[60, 100].mean() < 0.97

# grain is fine and small
n = pg.grade(flat((0.5, 0.5, 0.5)), vignette=0, soften=0) @ pg.LUM
assert 0.004 < n.std() < 0.03

# haze grows toward the top: less contrast and brighter there, the bottom untouched
stripes = flat((0.2, 0.2, 0.2)); stripes[:, ::2] = 0.6
h = pg.grade(stripes, haze_top=0.4, **QUIET); h0 = pg.grade(stripes, **QUIET)
assert h[2].std() < 0.75 * h[-2].std() and h[2].mean() > h[-2].mean() and np.allclose(h[-2], h0[-2], atol=1e-5)
print('photo_grade: ok')
