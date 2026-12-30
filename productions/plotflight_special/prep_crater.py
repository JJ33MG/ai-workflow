#!/usr/bin/env python3
"""USGS lidar + 10 m DEM + NAIP -> crater.npz (tensor grid, metres around the crater floor) and textures. Run in the data dir."""
import numpy as np, os
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
E0, N0, Z0 = 497939., 3876109., 1568.
near = np.load('mc_1m.npy'); far = np.load('mc_far60.npy')
def axis(half, lo, hi):
    p = [0.]; s = 1.0
    while p[-1] < hi:
        s = 1.0 if p[-1] < half else min(s * 1.022, 260); p.append(p[-1] + s)
    q = [0.]; s = 1.0
    while q[-1] < lo:
        s = 1.0 if q[-1] < half else min(s * 1.022, 260); q.append(q[-1] + s)
    return np.array([-v for v in q[:0:-1]] + p)
X = axis(720, 86000, 19000); Y = axis(720, 62000, 52000); print(len(X), len(Y))
x, y = np.meshgrid(X, Y)
E, N = x + E0, y + N0
zf = map_coordinates(far, [(3930000 - N) / 60 - .5, (E - 410000) / 60 - .5], order=1, mode='nearest')
col, row = E - 495900 - .5, 3878100 - N - .5
zn = map_coordinates(near, [row, col], order=1, mode='nearest')
ins = np.minimum.reduce([col, row, 3999 - col, 3999 - row]); w = np.clip(ins / 250, 0, 1); w = w * w * (3 - 2 * w)
z = zf * (1 - w) + zn * w - Z0
z -= (x**2 + y**2) / (2 * 6371000 * 1.16)                                  # earth curvature with refraction
np.savez('crater.npz', X=X.astype('f4'), Y=Y.astype('f4'), z=z.astype('f4'))
# near texture 4 km, 6600 px
T = Image.new('RGB', (6600, 6600)); T.paste(Image.open('mc_c.png').convert('RGB'), (0, 0)); T.paste(Image.open('mc_d.png').convert('RGB'), (3300, 0))
for i in range(2):
    for j in range(4): T.paste(Image.open(f'tl/mc_{j}_{i}.png').convert('RGB'), (j * 1650, 3300 + (1 - i) * 1650))
T.save('mc_tex.jpg', quality=95)
if os.path.exists('tl/mf_3_3.png'):
    F = Image.new('RGB', (2000, 2000))
    for i in range(4):
        for j in range(4): F.paste(Image.open(f'tl/mf_{j}_{i}.png').convert('RGB'), (j * 500, (3 - i) * 500))
    F.save('mc_ftex.jpg', quality=95)
