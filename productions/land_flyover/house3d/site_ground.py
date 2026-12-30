#!/usr/bin/env python3
"""The ground for the house film: python3 site_ground.py <house.json file> <aerial build dir> <house build dir>
The aerial photo stays as it is, seen from high up: only the house on it goes (the model stands there). Coming closer, 60 cm a pixel
turns into a blur; within ~20 m of the house it then passes into clean lawn that keeps the photo's own colours at that very place,
with the gravel and the path the outside photos show (json "site"). Also copies what the outside facts need (relief, flood mask)."""
import json, sys, numpy as np, cv2, os, shutil
from shapely.geometry import Polygon, box
from shapely.ops import unary_union
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from textures import noise, basket
F = .3048; N = 4096
def mend(im):
    """a broken square in the aerial photo (the image service sometimes hands out a tile with the blue channel gone wrong): its colours are
    brought back to those of the ground around it, channel by channel. Returns the picture and the square, or None when all is well."""
    a = im.astype(np.int16); m = cv2.resize((((a[..., 0] - a[..., 1]) > 34) & ((a[..., 0] - a[..., 2]) > 20)).astype(np.float32), (512, 512), interpolation=cv2.INTER_AREA); m = (cv2.blur(m, (9, 9)) > .55).astype(np.uint8)
    n, _, st, _ = cv2.connectedComponentsWithStats(m); k = 1 + int(np.argmax(st[1:, 4])) if n > 1 else 0
    if not k or st[k, 4] < 60 or st[k, 4] < .55 * st[k, 2] * st[k, 3]: return im, None
    f = im.shape[0] / 512; x, y, w, h = st[k, :4]; p = 7; x0, y0, x1, y1 = [int(v * f) for v in (max(x - p, 0), max(y - p, 0), min(x + w + p, 512), min(y + h + p, 512))]
    # the exact edges: where the blue minus green steps up
    d = (a[..., 0] - (a[..., 1] + a[..., 2]) / 2)[y0:y1, x0:x1]; q = int(9 * f)
    c, r = np.median(d[q * 2:-q * 2], 0), np.median(d[:, q * 2:-q * 2], 1); g = lambda v: (int(np.argmax(v[4:q * 2] - v[:q * 2 - 4])) + 3, len(v) - q * 2 + int(np.argmin(v[-q * 2 + 4:] - v[-q * 2:-4])) + 3); (l, e), (t, b) = g(c), g(r); X0, X1, Y0, Y1 = x0 + l, x0 + e, y0 + t, y0 + b
    o = im.copy(); z = np.zeros(im.shape[:2], bool); W = int((X1 - X0) * .6); z[max(Y0 - W, 0):Y1 + W, max(X0 - W, 0):X1 + W] = True; z[Y0 - 6:Y1 + 6, X0 - 6:X1 + 6] = False
    T = lambda q: np.c_[np.ones(len(q)), q[:, 1], q[:, 2], q[:, 1]**2 / 255., q[:, 2]**2 / 255., q[:, 1] * q[:, 2] / 255.]; q = im[z].astype(np.float32); q = q[(q[:, 0] - q[:, 1] < 25)][::17]; w = np.linalg.lstsq(T(q), q[:, 0], rcond=None)[0]      # green and red are still right: the blue that goes with them, learned from the ground around it
    s = im[Y0:Y1, X0:X1].reshape(-1, 3).astype(np.float32); o[Y0:Y1, X0:X1, 0] = np.clip(T(s) @ w, 0, 255).reshape(Y1 - Y0, X1 - X0)
    for v in (X0, X1): o[Y0:Y1, max(v - 2, 0):v + 2] = cv2.blur(o, (7, 1))[Y0:Y1, max(v - 2, 0):v + 2]
    for v in (Y0, Y1): o[max(v - 2, 0):v + 2, X0:X1] = cv2.blur(o, (1, 7))[max(v - 2, 0):v + 2, X0:X1]
    return o, [X0, Y0, X1, Y1]

parts = lambda g: list(getattr(g, 'geoms', [g]))
def main(hj, aerial, out):
    H = json.load(open(hj)); B = json.load(open(f'{out}/house.json')); cx, cz, R = B['site']; g = H['geo']; f0 = H['floors'][0]
    # photo -> house frame
    X = np.array([p[0] for p in f0['footprint'][0]]); zs = [p[1] for p in f0['footprint'][0]] + [p['rect'][3] for p in f0.get('porches', [])]
    ox, oz = (X.min() + X.max()) / 2, (min(zs) + max(zs)) / 2
    B['origin'] = [g['east'] + ox * F, g['north'] - oz * F]              # east, north (m) of house x = 0, z = 0; x runs west, z north
    sc = json.load(open(f'{aerial}/scene.json')); hx = B['origin']; sh = sc.get('poly_shader') or sc['poly']; sh = json.loads(sh) if isinstance(sh, str) else sh
    B['aerial'] = dict(levels=[l['half'] for l in sc['levels']], poly=[list(p) for p in sc['poly']], line=[list(p) for p in sh][:32], radius=sc['radius_m'], mask=(sc.get('mask') or {}).get('half'), zmin=sc['zmin_m'], credit=sc['imagery']['credit'], label=sc['imagery']['label'], acres=sc['acres_calc'])
    for a, b in (('tex1.jpg', 'aer1_tex1.jpg'), ('tex2.jpg', 'aer2_tex2.jpg'), ('mask.png', 'mask.png'), ('mesh.bin', 'mesh.bin'), ('overlay.json', 'overlay.json')):
        if a.startswith('tex'):
            q, bad = mend(cv2.imread(f'{aerial}/{a}')); os.path.lexists(f'{out}/{b}') and os.remove(f'{out}/{b}'); cv2.imwrite(f'{out}/{b}', q, [1, 93]) if bad else shutil.copy(f'{aerial}/{a}', f'{out}/{b}')
            if bad: print(f'{a}: a tile with broken colours at {bad} was mended')
        elif os.path.exists(f'{aerial}/{a}'): shutil.copy(f'{aerial}/{a}', f'{out}/{b}')
    u = (np.arange(N) + .5) / N * 2 * R - R; x = cx + u[None]; z = cz - u[:, None]        # row 0 = north (largest z), column 0 = small x (east)
    a = cv2.imread(f'{aerial}/tex2.jpg')[..., ::-1]; hf = sc['levels'][2]['half']; s = a.shape[0] / (2 * hf)
    e0, n0 = B['origin']; half = 150.0; c = a[max(int((hf - n0 - half) * s), 0):int((hf - n0 + half) * s), max(int((e0 + hf - half) * s), 0):int((e0 + hf + half) * s)].astype(np.float32)
    for k in range(2):                                                  # the wider surroundings, enlarged in steps with the edges kept
        c = cv2.resize(c, None, fx=2, fy=2, interpolation=cv2.INTER_LANCZOS4); c = np.clip(c + .75 * (c - cv2.GaussianBlur(c, (0, 0), 2.6 + k)), 0, 255); c = cv2.bilateralFilter(c, 7, 22, 3)
    cv2.imwrite(f'{out}/aer3.jpg', cv2.resize(c, (4096, 4096), interpolation=cv2.INTER_AREA).astype(np.uint8)[..., ::-1], [1, 92]); B['aer3'] = 2 * half
    # the lawn: the photo's grass and earth, spread under what stands on it (house, sheds, trees and their shadows)
    M = 512; um = (np.arange(M) + .5) / M * 2 * R - R; E = np.broadcast_to(e0 - (cx + um[None]) * F, (M, M)); Nn = np.broadcast_to(n0 + (cz - um[:, None]) * F, (M, M))
    im = cv2.remap(a, ((E + hf) * s - .5).astype(np.float32), ((hf - Nn) * s - .5).astype(np.float32), cv2.INTER_LINEAR).astype(np.float32)
    foot = unary_union([Polygon(p) for p in f0['footprint']] + [box(*p['rect']) for p in f0.get('porches', [])]); st = H.get('site', {}); px = lambda P, n: np.round(np.c_[(np.array(P)[:, 0] - cx + R), (cz + R - np.array(P)[:, 1])] / (2 * R) * n).astype(np.int32)
    lum = im.mean(-1); sat = im.max(-1) - im.min(-1); ok = ((lum > 112) & (lum < 195) & (sat > 22) & (im[..., 0] > im[..., 1] - 2)).astype(np.uint8); hm = np.zeros((M, M), np.uint8); cv2.fillPoly(hm, [px(g.exterior.coords, M) for g in parts(foot.buffer(5))], 1); ok[hm > 0] = 0; ok = cv2.erode(ok, np.ones((5, 5), np.uint8)).astype(np.float32)
    base = np.zeros_like(im); left = np.ones((M, M, 1), np.float32)
    for sg in (26, 60, 160):
        q = cv2.GaussianBlur(ok, (0, 0), sg)[..., None]; v = cv2.GaussianBlur(im * ok[..., None], (0, 0), sg) / np.maximum(q, 1e-5); w = np.clip(q * 4, 0, 1) * left; base += v * w; left -= w
    base = cv2.GaussianBlur(base / np.maximum(1 - left, 1e-3), (0, 0), 6); base = cv2.resize(base, (N, N), interpolation=cv2.INTER_CUBIC)
    n1, n2, n3 = noise(1, 1.6, n=N), noise(2, .55, n=N), noise(3, 2.0, n=N)
    grass = base * (1 + .045 * n1 + .05 * n3 + .1 * cv2.GaussianBlur(n2, (0, 0), 1.3) * 2.2)[..., None]
    m = np.zeros((N, N), np.uint8); cv2.fillPoly(m, [px(g.exterior.coords, N) for g in parts(foot)], 1); d = cv2.distanceTransform(1 - m, cv2.DIST_L2, 5) * 2 * R / N
    if st.get('gravel'):
        e = np.clip((st['gravel'] + 1.0 * noise(5, 2.4, n=N) + .12 * n1 - d) / .22, 0, 1)[..., None]; gr = np.array([200, 195, 183]) * (1 + .1 * cv2.GaussianBlur(n2, (0, 0), 1.0) * 2.4 + .03 * n1)[..., None]; grass = grass * (1 - e) + gr * e
    for p in st.get('paths', []):
        q = np.zeros((N, N), np.float32); cv2.fillPoly(q, [px(p['poly'], N)], 1.0); q = cv2.GaussianBlur(q, (0, 0), 1.2)[..., None]; t = basket([150, 92, 74], [120, 104, 92]); k = int(round(p.get('tile', 5.4) / (2 * R) * N)); t = cv2.resize(t, (k, k), interpolation=cv2.INTER_AREA); t = np.tile(t, (N // k + 1, N // k + 1, 1))[:N, :N]; grass = grass * (1 - q) + t * q
    cv2.imwrite(f'{out}/near.jpg', np.clip(grass, 0, 255).astype(np.uint8)[..., ::-1], [1, 90])
    cv2.imwrite(f'{out}/foot.png', cv2.resize(np.clip(d * 8, 0, 255), (1024, 1024), interpolation=cv2.INTER_AREA).astype(np.uint8))      # distance to the house, 8 = one foot
    k = noise(11, 1.15); k2 = noise(12, .8); cv2.imwrite(f'{out}/detail.png', np.clip(128 + 38 * np.dstack([k, k2, k]), 0, 255).astype(np.uint8))
    json.dump(B, open(f'{out}/house.json', 'w'))
if __name__ == '__main__': main(*sys.argv[1:4])
