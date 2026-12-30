#!/usr/bin/env python3
"""Site of the Farnsworth House in the model's own metres (origin = SW corner of the upper deck, x along the house, z 0 = lower terrace):
ground from USGS lidar, trees read from the small circles on HABS sheet 1. Run in <work dir>/data; needs ../loc/s1.tif."""
import numpy as np, cv2, json
from PIL import Image
from scipy.ndimage import map_coordinates
FT = .3048; OE, ON, ANG = 372077.7, 4610387.4, np.radians(9.5); Z0 = 566.75                  # ft NAVD88 of the lower terrace: lidar ground at the columns (563.35 ft) + 3.4 ft from the drawings
c, s = np.cos(ANG), np.sin(ANG)
def utm(x, y): return OE + x * c - y * s, ON + x * s + y * c
def loc(E, N): E = E - OE; N = N - ON; return E * c + N * s, -E * s + N * c
A = np.load(('data/' if __import__('os').path.exists('data/fw_1m.npy') else '') + 'fw_1m.npy') / FT
def ground(x, y): E, N = utm(np.atleast_1d(x), np.atleast_1d(y)); return (map_coordinates(A, [4611200 - N - .5, E - 371300 - .5], order=1, mode='nearest') - Z0) * FT
if __name__ == '__main__':
    def ax(lo, hi, near):
        p = [0.]; st = .6
        while p[-1] < hi: st = .6 if p[-1] < near else min(st * 1.05, 8); p.append(p[-1] + st)
        q = [0.]; st = .6
        while q[-1] < lo: st = .6 if q[-1] < near else min(st * 1.05, 8); q.append(q[-1] + st)
        return np.array([-v for v in q[:0:-1]] + p)
    X, Y = ax(420, 480, 70), ax(330, 330, 60); x, y = np.meshgrid(X, Y); z = ground(x, y)
    print('ground at columns', [(round(float(ground(a * FT, b * FT)[0] / FT), 2)) for a in (5.7, 27.7, 49.7, 71.7) for b in (0, 28.7)], 'stair', float(ground(17 * FT, -28 * FT)[0] / FT), len(X), len(Y))
    im = np.array(Image.open('../loc/s1.tif').convert('L').crop((800, 3000, 6700, 4500))); H = cv2.HoughCircles(cv2.GaussianBlur(im, (0, 0), 1), cv2.HOUGH_GRADIENT, 1, 8, param1=100, param2=11, minRadius=4, maxRadius=7)[0]
    px, py = H[:, 0] + 800, H[:, 1] + 3000; E = OE + (px - 1316.7) * .1905; N = ON - (py - 3990) * .1905; tx, ty = loc(E, N)
    ring = np.array([im[int(b), int(a)] for a, b in H[:, :2].round()]); k = (ring > 128); tx, ty = tx[k], ty[k]
    print('circles', len(tx)); np.savez('fw_site.npz', X=X, Y=Y, z=z.astype('f4'), tx=tx, ty=ty)
    v = cv2.cvtColor(im, cv2.COLOR_GRAY2BGR); [cv2.circle(v, (int(a), int(b)), 9, (0, 0, 255), 2) for a, b in H[k][:, :2]]; cv2.imwrite('../circ.png', cv2.resize(v[:, :2600], None, fx=.6, fy=.6, interpolation=cv2.INTER_AREA))
