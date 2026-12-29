#!/usr/bin/env python3
"""The ground right around the house: python3 site_ground.py <house.json file> <aerial build dir> <house build dir>
The national aerial photo is 60 cm a pixel: up close it is a blur. Within ~20 m of the house it is replaced by clean lawn in the
photo's own colour, with the gravel and the path the outside photos show (json "site"). Beyond that the photo stays."""
import json, sys, numpy as np, cv2, shapely, os
from shapely.geometry import Polygon, box
from shapely.ops import unary_union
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from textures import noise, basket
F = .3048; N = 4096
def main(hj, aerial, out):
    H = json.load(open(hj)); B = json.load(open(f'{out}/house.json')); cx, cz, R = B['site']; g = H['geo']; f0 = H['floors'][0]
    # photo -> house frame
    X = np.array([p[0] for p in f0['footprint'][0]]); zs = [p[1] for p in f0['footprint'][0]] + [p['rect'][3] for p in f0.get('porches', [])]
    ox, oz = (X.min() + X.max()) / 2, (min(zs) + max(zs)) / 2
    B['origin'] = [g['east'] + ox * F, g['north'] - oz * F]              # east, north (m) of house x = 0, z = 0; x runs west, z north
    sc = json.load(open(f'{aerial}/scene.json')); B['aerial'] = dict(levels=[l['half'] for l in sc['levels']], poly=[list(p) for p in sc['poly']], credit=sc['imagery']['credit'], label=sc['imagery']['label'], acres=sc['acres_calc'])
    u = (np.arange(N) + .5) / N * 2 * R - R; x = cx + u[None]; z = cz - u[:, None]        # row 0 = north (largest z), column 0 = small x (east)
    a = cv2.imread(f'{aerial}/tex2.jpg')[..., ::-1]; hf = sc['levels'][2]['half']; s = a.shape[0] / (2 * hf)
    E = B['origin'][0] - x * F; Nn = B['origin'][1] + z * F
    im = cv2.remap(a, np.broadcast_to((E + hf) * s - .5, (N, N)).astype(np.float32), np.broadcast_to((hf - Nn) * s - .5, (N, N)).astype(np.float32), cv2.INTER_CUBIC).astype(np.float32)
    # the wider surroundings: the same photo, enlarged in steps with its edges kept, so the zoom stays crisp for longer
    e0, n0 = B['origin']; half = 150.0; c = a[max(int((hf - n0 - half) * s), 0):int((hf - n0 + half) * s), max(int((e0 + hf - half) * s), 0):int((e0 + hf + half) * s)].astype(np.float32)
    for k in range(2):
        c = cv2.resize(c, None, fx=2, fy=2, interpolation=cv2.INTER_LANCZOS4); c = np.clip(c + .75 * (c - cv2.GaussianBlur(c, (0, 0), 2.6 + k)), 0, 255); c = cv2.bilateralFilter(c, 7, 22, 3)
    cv2.imwrite(f'{out}/aer3.jpg', cv2.resize(c, (4096, 4096), interpolation=cv2.INTER_AREA).astype(np.uint8)[..., ::-1], [1, 92]); B['aer3'] = 2 * half; json.dump(B, open(f'{out}/house.json', 'w'))
    lum = im.mean(-1); sat = im.max(-1) - im.min(-1); lawn = (lum > 95) & (lum < 190) & (sat > 25); base = np.median(im[lawn][::97], 0); green = np.array([118, 121, 78], np.float32); base = .72 * base + .28 * green
    n1, n2, n3 = noise(1, 1.6, n=N), noise(2, .55, n=N), noise(3, 2.2, n=N); hue = np.clip(.5 + .3 * n3, 0, 1)[..., None]
    grass = (base * (1 - hue) + np.array([150, 138, 103]) * hue) * (1 + .05 * n1 + .1 * cv2.GaussianBlur(n2, (0, 0), 1.3) * 2.2)[..., None]
    foot = unary_union([Polygon(p) for p in f0['footprint']] + [box(*p['rect']) for p in f0.get('porches', [])]); st = H.get('site', {})
    m = np.zeros((N, N), np.uint8); px = lambda P: np.round(np.c_[(np.array(P)[:, 0] - cx + R), (cz + R - np.array(P)[:, 1])] / (2 * R) * N).astype(np.int32)
    cv2.fillPoly(m, [px(foot.exterior.coords)], 1); d = cv2.distanceTransform(1 - m, cv2.DIST_L2, 5) * 2 * R / N
    if st.get('gravel'):
        e = np.clip((st['gravel'] + 1.0 * noise(5, 2.4, n=N) + .12 * n1 - d) / .22, 0, 1)[..., None]; gr = np.array([206, 202, 192]) * (1 + .1 * cv2.GaussianBlur(n2, (0, 0), 1.0) * 2.4 + .03 * n1)[..., None]; grass = grass * (1 - e) + gr * e
    for p in st.get('paths', []):
        q = np.zeros((N, N), np.float32); cv2.fillPoly(q, [px(p['poly'])], 1.0); q = cv2.GaussianBlur(q, (0, 0), 1.2)[..., None]; t = basket([150, 92, 74], [120, 104, 92]); k = int(round(p.get('tile', 5.4) / (2 * R) * N)); t = cv2.resize(t, (k, k), interpolation=cv2.INTER_AREA); t = np.tile(t, (N // k + 1, N // k + 1, 1))[:N, :N]; grass = grass * (1 - q) + t * q
    cv2.imwrite(f'{out}/near.jpg', np.clip(grass, 0, 255).astype(np.uint8)[..., ::-1], [1, 90])
    k = noise(11, 1.15); k2 = noise(12, .8); cv2.imwrite(f'{out}/detail.png', np.clip(128 + 38 * np.dstack([k, k2, k]), 0, 255).astype(np.uint8))
if __name__ == '__main__': main(*sys.argv[1:4])
