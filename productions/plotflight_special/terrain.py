#!/usr/bin/env python3
"""Meteor Crater film frames with terrain.cpp. python terrain.py <data dir> <out dir> <scale%> <spp> <t,t,.. | a-b/k,n> [cam json]
The light (sun shadows, sky, one bounce) is baked once into <data>/light_*.npy; delete those after changing the sun."""
import sys, os, json, ctypes, time, hashlib
import numpy as np, cv2
from scipy.interpolate import CubicSpline, PchipInterpolator
from scipy.ndimage import map_coordinates
HERE = os.path.dirname(os.path.abspath(__file__)); D, OUT, SC, SPP, FR = sys.argv[1], sys.argv[2], float(sys.argv[3]) / 100, int(sys.argv[4]), sys.argv[5]
C = json.load(open(sys.argv[6] if len(sys.argv) > 6 else f'{HERE}/crater_cam.json')); FPS = 30
L = ctypes.CDLL(os.environ.get('TERRAIN_SO', '/dev/shm/pfspecial/terrain.so')); fp = lambda a: a.ctypes.data_as(ctypes.c_void_p); F = ctypes.c_float
E0, N0, Z0 = 497939., 3876109., 1568.
near = np.load(f'{D}/mc_1m.npy')[::-1]; far = np.load(f'{D}/mc_far60.npy')[::-1]                          # south first
nx, ny = 495900.5 - E0, 3874100.5 - N0; fx, fy = 410030 - E0, 3810030 - N0
x, y = np.meshgrid(nx + np.arange(4000), ny + np.arange(4000)); curv = lambda x, y: (x * x + y * y) / (2 * 6371000 * 1.16)
f = map_coordinates(far, [(y - fy) / 60, (x - fx) / 60], order=1); w = np.clip(np.minimum.reduce([x - nx, y - ny, nx + 3999 - x, ny + 3999 - y]) / 250, 0, 1); w = w * w * (3 - 2 * w)
near = np.ascontiguousarray(near * w + f * (1 - w) - Z0 - curv(x, y), 'f4'); X, Y = np.meshgrid(fx + 60 * np.arange(far.shape[1]), fy + 60 * np.arange(far.shape[0])); far = np.ascontiguousarray(far - Z0 - curv(X, Y), 'f4'); del x, y, f, w
rd = lambda p: np.ascontiguousarray(cv2.imread(p)[:, :, ::-1]); T1, T2 = rd(f'{D}/mc_tex.jpg'), rd(f'{D}/mc_ftex.jpg')
sky = np.ascontiguousarray(np.minimum(np.load(f'{D}/sky.npy'), 25) * C['sky'], 'f4'); az, el = np.radians(C['sun']); sd = [np.sin(az) * np.cos(el), np.cos(az) * np.cos(el), np.sin(el)]
sun = np.array(sd + [C['sun_e'] * v for v in C['sun_c']] + [.012], 'f4'); par = np.array(C['haze'] + [C['haze_km'] * 1000, C['sat'], C['val']] + C['tint'] + [0], 'f4')
L.setup(4000, 4000, F(1), F(nx), F(ny), fp(near), far.shape[1], far.shape[0], F(60), F(fx), F(fy), fp(far), fp(T1), T1.shape[0], F(4000), fp(T2), T2.shape[0], F(24000), F(497900 - E0), F(3876100 - N0), fp(sky), sky.shape[1], sky.shape[0], fp(sun), fp(par))
key = hashlib.md5(json.dumps([C['sun'], C['sun_e'], C['sun_c'], C['sky'], 'v2']).encode()).hexdigest()[:8]; lp = f'{D}/light_{key}.npz'; n = 4000 * 4000
if os.path.exists(lp): q = np.load(lp); s, a = np.ascontiguousarray(q['s'].astype('f4') / 255), np.ascontiguousarray(q['a'].astype('f4')); L.light_io(fp(s), fp(a), 1)
else:
    t = time.time(); L.bake(48, 1); s, a = np.empty((4000, 4000), 'f4'), np.empty((4000, 4000, 3), 'f4'); L.light_io(fp(s), fp(a), 0); a = np.ascontiguousarray(cv2.GaussianBlur(a, (0, 0), 1.3)); s = np.ascontiguousarray(cv2.GaussianBlur(s, (0, 0), .7)); L.light_io(fp(s), fp(a), 1)
    np.savez(lp, s=(s * 255 + .5).astype('u1'), a=a.astype('f2')); print('bake', round(time.time() - t), flush=True)
K = C['keys']; T = [k[0] for k in K]; P = CubicSpline(T, [k[1] for k in K], bc_type='natural'); Q = CubicSpline(T, [k[2] for k in K], bc_type='natural'); FV = PchipInterpolator(T, [k[3] for k in K])
def gz(p): return near[int(np.clip(p[1] - ny, 0, 3999)), int(np.clip(p[0] - nx, 0, 3999))]
OBG = float(near[int(-ny), int(-nx)])
def cam(t):
    t = float(np.clip(t, T[0], T[-1])); p, q = P(t).copy(), Q(t); p[2] = max(p[2], gz(p) + C['clear']); d = q - p; d /= np.linalg.norm(d); r = np.cross(d, [0, 0, 1]); r /= np.linalg.norm(r); return np.r_[p, r, np.cross(r, d), d, np.tan(np.radians(float(FV(t)) / 2)), 0]
def rise(t):
    a, b, c, d = C['rise']; u = np.clip((t - a) / (b - a), 0, 1); u = 1 - (1 - u)**3; v = np.clip((t - c) / (d - c), 0, 1); return OBG - 200 * (1 - u) - 200 * v**2.5
M1 = np.array([[.842479062253094, .0423282422610123, .0423756549057051], [.0784335999999992, .878468636469772, .0784336], [.0792237451477643, .0791661274605434, .879142973793104]]).T
M2 = np.linalg.inv(M1)
def agx(c, slope=1.13, sat=1.22):
    c = np.log2(np.maximum(c @ M1.T, 1e-10)); c = np.clip((c + 12.47393) / 16.5, 0, 1); x2 = c * c; x4 = x2 * x2; c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + .4298 * x2 + .1191 * c - .00232
    l = (c * [.2126, .7152, .0722]).sum(-1, keepdims=True); c = np.maximum(c, 0)**slope; l = (c * [.2126, .7152, .0722]).sum(-1, keepdims=True); c = np.maximum(l + (c - l) * sat, 0); c = c @ M2.T; return np.clip(c, 0, 1)
W, H = round(1080 * SC), round(1920 * SC)
if '/' in FR: r, k = FR.split('/'); a, b = map(int, r.split('-')); k, m = map(int, k.split(',')); jobs = [i for i in range(a, b) if i % m == k]
else: jobs = [round(float(t) * FPS) for t in FR.split(',')]
os.makedirs(OUT, exist_ok=True); buf = np.empty((H, W, 3), 'f4')
for i in jobs:
    o = f'{OUT}/f{i:04d}.jpg'
    if '/' in FR and os.path.exists(o): continue
    s = time.time(); t = i / FPS; L.obz(F(rise(t))); c = np.r_[cam(t), cam(t + .5 / FPS)].astype('f4'); L.frame(W, H, SPP, fp(c), i, fp(buf))
    im = buf * 2**C['exp']; br = np.maximum(im - 1.2, 0); im = im + .10 * cv2.GaussianBlur(br, (0, 0), 14 * SC); im = agx(im); g = np.random.default_rng(i).normal(0, .009, (H, W, 1)); yy, xx = np.mgrid[-1:1:H * 1j, -1:1:W * 1j]; im = im * (1 - .16 * np.clip(xx**2 * .5 + yy**2 * .6, 0, 1))[..., None] + g
    cv2.imwrite(o + '.tmp.jpg', (np.clip(im, 0, 1)[:, :, ::-1] * 255 + .5).astype('u1'), [cv2.IMWRITE_JPEG_QUALITY, 97]); os.replace(o + '.tmp.jpg', o); print('FRAME', i, round(time.time() - s, 1), flush=True)
