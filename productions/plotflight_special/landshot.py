#!/usr/bin/env python3
"""Last shot of the Farnsworth film: the real aerial photo (NAIP, public domain) with FEMA's high-risk flood zone (zone AE) on it.
python landshot.py <data dir> <out dir> <t0> <t1> <t zone on> [single t]"""
import sys, os, json, numpy as np, cv2
D, OUT, T0, T1, TZ = sys.argv[1], sys.argv[2], *map(float, sys.argv[3:6]); FPS = 24; W, H = 1080, 1920; HE, HN = 372088.5, 4610392.
far = np.zeros((2100, 2100, 3), 'u1')
for i in range(3):
    for j in range(3): far[(2 - i) * 700:(3 - i) * 700, j * 700:(j + 1) * 700] = cv2.imread(f'{D}/tl/fw_{j}_{i}.png')[:, :, :3]
near = cv2.imread(f'{D}/fw_near.png')[:, :, :3]
# one 0.25 m mosaic, 1400 m square
S = 5600; x0, y1 = 371388., 4611092.; big = cv2.resize(far[int(4611450 - y1):int(4611450 - y1) + 1400, int(x0 - 371000):int(x0 - 371000) + 1400], (S, S), interpolation=cv2.INTER_CUBIC).astype('f4'); a, b = int((371788 - x0) * 4), int((y1 - 4610700) * 4)
m = cv2.GaussianBlur(cv2.copyMakeBorder(np.ones((2280, 2280), 'f4'), 60, 60, 60, 60, cv2.BORDER_CONSTANT), (0, 0), 25)[..., None]; n = near.astype('f4'); r = big[b:b + 2400, a:a + 2400]; big[b:b + 2400, a:a + 2400] = r * (1 - m) + (n + (r.mean((0, 1)) - n.mean((0, 1))) * .5) * m
g = big / 255; g = g**1.15; l = g.mean(2, keepdims=True); g = l + (g - l) * .92; g = g * [1.0, .95, .94] * 1.12; g = np.clip(g + .55 * (g - cv2.GaussianBlur(g, (0, 0), 2.2)), 0, 1)
Z = np.zeros((S, S), 'u1'); fw = Z.copy()
for f in json.load(open(f'{D}/zones.json'))['features']:
    if f['attributes']['FLD_ZONE'] != 'AE': continue
    P = [((np.array(r) - [x0, y1]) * [4, -4]).round().astype('i4') for r in f['geometry']['rings']]; q = np.zeros_like(Z); cv2.fillPoly(q, P, 1); Z |= q
hx, hy = int((HE - x0) * 4), int((y1 - HN) * 4); print('house inside zone AE:', bool(Z[hy, hx])); zf = cv2.GaussianBlur(Z.astype('f4'), (0, 0), 2); ed = np.clip(cv2.dilate(Z, np.ones((9, 9))) - cv2.erode(Z, np.ones((5, 5))), 0, 1).astype('f4'); ed = cv2.GaussianBlur(ed, (0, 0), 1.5)
g = (g * 255 + .5).astype('u1'); Zm = np.dstack([(zf * 255).astype('u1'), (ed.clip(0, 1) * 255).astype('u1')]); del big, near, far, zf, ed, l, n, m, Z, fw
from cam_land import ease, cam
def homography(t):                                  # mosaic px -> screen
    p, r, u, f, F = cam(t, T0, T1); A = np.stack([r * F, -u * F, f]); K = np.array([[1, 0, W / 2], [0, 1, H / 2], [0, 0, 1.]]); M = K @ A; g_ = np.array([[.25, 0, x0], [0, -.25, y1], [0, 0, 0], [0, 0, 1.]]); return M @ np.c_[np.eye(3), -p] @ g_
def render(t):                                      # picture and zone go to the screen first, then the tint: little memory
    k = ease((t - TZ) / .9); A = np.diag([2, 2, 1]) @ homography(t); wp = lambda im, bv: cv2.resize(cv2.warpPerspective(im, A, (W * 2, H * 2), flags=cv2.INTER_LINEAR, borderValue=bv), (W, H), interpolation=cv2.INTER_AREA).astype('f4') / 255; o = wp(g, (76, 90, 82))
    if k <= 0: return o
    z = wp(Zm, (0, 0)); vy, vx = np.mgrid[0:H, 0:W].astype('f4'); I = np.linalg.inv(homography(t)); d = I[2, 0] * vx + I[2, 1] * vy + I[2, 2]; dist = np.hypot((I[0, 0] * vx + I[0, 1] * vy + I[0, 2]) / d - hx, (I[1, 0] * vx + I[1, 1] * vy + I[1, 2]) / d - hy - 500) / 4; R = 700 * k; w = np.clip((R - dist) / 60, 0, 1); al = .60 * (z[:, :, 0] * w)[..., None]; e = .85 * (z[:, :, 1] * w)[..., None]
    o = o * (1 - al) + np.array([.92, .52, .10]) * al * (.55 + .9 * o.mean(2, keepdims=True)); o = o * (1 - e) + np.array([1., .86, .45]) * e; return o + (np.exp(-((dist - R) / 9)**2) * z[:, :, 0])[..., None] * (k < 1) * .35
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); J = [round(float(x) * FPS) for x in sys.argv[6].split(',')] if len(sys.argv) > 6 else range(round(T0 * FPS), round(T1 * FPS) + 1); vy, vx = np.mgrid[-1:1:H * 1j, -1:1:W * 1j]; vg = (1 - .33 * np.clip(vx**2 * .45 + vy**2 * .65, 0, 1))[..., None]; last = None
    for i in J: im = render(i / FPS) * vg + np.random.default_rng(i).normal(0, .007, (H, W, 1)); cv2.imwrite(f'{OUT}/f{i:04d}.jpg', (np.clip(im, 0, 1) * 255 + .5).astype('u1'), [cv2.IMWRITE_JPEG_QUALITY, 97])
