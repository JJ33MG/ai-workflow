#!/usr/bin/env python3
"""Fill single missing frames from their two real neighbours (dense optical flow, both ways). python between.py <frames dir> <n frames> <cut,cut,..> | test <dir> <i>"""
import sys, os, cv2, numpy as np
D = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM); D.setFinestScale(1)
def mid(a, b):
    g, h = (cv2.cvtColor(x, cv2.COLOR_BGR2GRAY) for x in (a, b)); f, r = D.calc(g, h, None), D.calc(h, g, None); H, W = g.shape; y, x = np.mgrid[0:H, 0:W].astype('f4'); w = lambda im, fl: cv2.remap(im, x - fl[..., 0] / 2, y - fl[..., 1] / 2, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE).astype('f4')
    p, q = w(a, f), w(b, r); fr = cv2.remap(r, x + f[..., 0], y + f[..., 1], cv2.INTER_LINEAR); e = np.clip(np.linalg.norm(f + fr, axis=2) / 3, 0, 1)[..., None]; return p, q, e
lap = lambda x: np.median(np.abs(cv2.Laplacian(cv2.cvtColor(np.clip(x, 0, 255).astype('u1'), cv2.COLOR_BGR2GRAY), cv2.CV_32F))) / .6745      # grain in the even parts, not detail
def make(a, b, s=0):                                     # averaging takes the film grain away (give it back, or the film shimmers) and softens thin lines a little
    p, q, e = mid(a, b); m = (p + q) / 2; n = np.sqrt(max(((lap(a) + lap(b)) / 2)**2 - lap(m)**2, 0) / 20); m = m + .3 * (m - cv2.GaussianBlur(m, (0, 0), 1.0)); return np.clip(m + (np.random.default_rng(s).normal(0, n, m.shape[:2] + (1,)) if n > 1 else 0), 0, 255).astype('u1')
if sys.argv[1] == 'test':
    d, i = sys.argv[2], int(sys.argv[3]); R = lambda k: cv2.imread(f'{d}/f{k:04d}.jpg'); m = make(R(i - 1), R(i + 1)); t = R(i); print('error to the real frame', np.abs(m.astype('f4') - t).mean().round(2), ' neighbour', np.abs(R(i - 1).astype('f4') - t).mean().round(2)); cv2.imwrite('v.jpg', np.hstack([t[900:1800, 100:950], m[900:1800, 100:950]]))
else:
    d, n = sys.argv[1], int(sys.argv[2]); cuts = set(map(int, sys.argv[3].split(','))) if len(sys.argv) > 3 else set(); P = lambda k: f'{d}/f{k:04d}.jpg'; k = 0
    for i in range(1, n - 1):
        if not os.path.exists(P(i)) and os.path.exists(P(i - 1)) and os.path.exists(P(i + 1)) and i not in cuts and i + 1 not in cuts: cv2.imwrite(P(i), make(cv2.imread(P(i - 1)), cv2.imread(P(i + 1)), i), [cv2.IMWRITE_JPEG_QUALITY, 97]); k += 1
    print('filled', k, 'missing', [i for i in range(n) if not os.path.exists(P(i))])
