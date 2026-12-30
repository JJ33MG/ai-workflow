#!/usr/bin/env python3
"""One photo of a room as a 3D scene: python3 photo_room.py <house.json file> <room id> <photo dir> <build dir>

1 solve    the camera from points seen in the photo whose place is known (plan sizes, or for route B the room's own box)
2 depth    every pixel gets its place in the room: walls, floor, ceiling and the boxes of the furniture
3 layers   the room without the furniture (what stood behind it is filled in) and the furniture cut out in front of it
4 colour   a black and white photo is tinted per material; a colour photo is left alone ("tint": false)
json photos.<room>: file, frame [x0 y0 x1 y1], room [x0 z0 x1 z1], height, matches [[x y z, u v] ...], solids, objects {name, poly, at, rot, boxes}
Only small camera moves around the photo's own place look right; the film keeps to that."""
import json, os, sys
import numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Rot

def look(c, t):
    z = np.array(t, float) - c; z /= np.linalg.norm(z); x = np.cross([0, -1, 0.], z); x /= np.linalg.norm(x); return Rot.from_matrix(np.array([x, np.cross(z, x), z])).as_rotvec()

def solve(P, size):
    """camera from [[x,y,z],[u,v]]. A coordinate may be null (unknown) or a name such as "width" (unknown, the same wherever that
    name stands; "-width" = the same length the other way; a named size is positive): without a floor plan the room's own sizes come out of the photo this way. Focal length and lens shift are free."""
    U = np.array([m[1] for m in P], float); names, where = [], []; W, Hh = size
    for i, m in enumerate(P):
        for j, v in enumerate(m[0]):
            if v is None or isinstance(v, str):
                n = (v or f'?{i}.{j}').lstrip('-')
                if n not in names: names.append(n)
                where.append((i, j, names.index(n), -1 if v and v[0] == '-' else 1))
    A0 = np.array([[np.nan if v is None or isinstance(v, str) else v for v in m[0]] for m in P], float); ctr = np.nan_to_num(np.nanmean(A0, 0), nan=0.); A0 = np.nan_to_num(A0)
    def pts(p):
        A = A0.copy()
        for i, j, k, sg in where: A[i, j] = sg * p[9 + k]
        return A
    def proj(p, A): q = (A - p[6:9]) @ Rot.from_rotvec(p[3:6]).as_matrix().T; z = np.where(q[:, 2] > .05, q[:, 2], .05); return np.c_[p[1] + p[0] * q[:, 0] / z, p[2] + p[0] * q[:, 1] / z]
    res = lambda p: np.r_[((proj(p, pts(p)) - U) / (W / 800)).ravel(), (p[1] - W / 2) / (W * .08), (p[2] - Hh / 2) / (Hh * .1), [min(0, p[9 + k]) * 50 for k, n in enumerate(names) if n[0] != '?']]
    best = None
    for a in range(0, 360, 30):
        for r in (6, 11):
            for g in ((1,) if not names else (6, 14)):
                c = ctr + [r * np.sin(np.radians(a)), .8, r * np.cos(np.radians(a))]; p0 = np.r_[W * .68, W / 2, Hh / 2, look(c, ctr), c, [g if not n.startswith('?') else 0 for n in names]]
                s = least_squares(res, p0, loss='soft_l1', x_scale='jac', max_nfev=250)
                if best is None or s.cost < best.cost: best = s
    p = best.x; e = np.linalg.norm(proj(p, pts(p)) - U, axis=1); return p, e, {n: float(p[9 + k]) for k, n in enumerate(names)}

def tint_table():
    # the colours of the 3D model (house3d's materials), a little softer; top (pale scrubbed wood) and oak are never read as wall, however bright
    return dict(wall=(1.05, .995, .86), ceiling=(1.05, .995, .87), floor=(1.5, .89, .56), wood=(1.68, .85, .46), top=(1.3, .945, .62), brick=(1.05, .995, .87), oak=(1.5, .89, .53), iron=(1.035, 1., .9), velvet=(1.14, 1.03, .42), glass=(.97, 1.03, .93), brass=(1.16, 1.0, .74), white=(1.04, .995, .89))

def rays(P, w, h, s):
    u, v = np.meshgrid((np.arange(w) * s + P['x0']), (np.arange(h) * s + P['y0'])); d = np.stack([(u - P['cx']) / P['f'], (v - P['cy']) / P['f'], np.ones_like(u, float)], -1) @ np.array(P['R']); return d.reshape(-1, 3)
def hit_box(o, d, b, T=None):
    """distance along d to the box [x0 y0 z0 x1 y1 z1]; inf where it is missed"""
    if T is not None: o = T[0].T @ (o - T[1]); d = d @ T[0]
    with np.errstate(divide='ignore', invalid='ignore'): t0 = (np.array(b[:3]) - o) / d; t1 = (np.array(b[3:]) - o) / d
    a = np.minimum(t0, t1).max(-1); z = np.maximum(t0, t1).min(-1); return np.where((a < z) & (a > .1), a, np.inf)

def main(hj, room, pdir, out):
    H = json.load(open(hj)); Q = H['photos'][room]; im = cv2.imread(os.path.join(pdir, Q['file'])); x0, y0, x1, y1 = Q['frame']
    p, e, size = solve(Q['matches'], (im.shape[1], im.shape[0])); print('camera at', p[6:9].round(2), 'focal', round(p[0]), 'px; miss per point, % of the picture width:', (e / im.shape[1] * 100).round(2))
    if size: print('sizes read from the photo (ft):', {k: round(v, 2) for k, v in size.items() if k[0] != '?'})
    if 'room' not in Q:                                            # the plan knows it
        fl = next(f for f in H['floors'] if any(r['id'] == room for r in f['rooms'])); q = np.array(next(r for r in fl['rooms'] if r['id'] == room)['poly']); Q['room'] = [*q.min(0), *q.max(0)]; Q.setdefault('height', fl['height'])
    if Q.get('solids') == 'auto':                                  # the furniture of the model stands where the photo shows it: its boxes give the depth, no cut-outs by hand
        import house3d; rx0, rz0, rx1, rz1 = Q['room']; Q['solids'] = [dict(box=b, at=f['at'], rot=f.get('rot', 0), y=f.get('y', 0), mat=Q.get('mats', {}).get(f['t'], 'wall')) for f in H.get('furniture', []) if not f.get('floor') and rx0 < f['at'][0] < rx1 and rz0 < f['at'][1] < rz1 for b in house3d.boxes(f)]
    val = lambda v: v if not isinstance(v, str) else -size[v[1:]] if v[0] == '-' else size[v]
    if e.max() > im.shape[1] * .012: print('WARNING: a point is more than 1.2% off, check it')
    P = dict(f=p[0], cx=p[1], cy=p[2], R=Rot.from_rotvec(p[3:6]).as_matrix(), C=p[6:9], x0=x0, y0=y0); C = P['C']; im = im[y0:y1, x0:x1]; h, w = im.shape[:2]
    g = .5; W, Hh = int(w * g), int(h * g); pic = cv2.resize(im, (W, Hh), interpolation=cv2.INTER_AREA)
    # depth of the empty room, per texture pixel / 4
    s = 4; dw, dh = W // s + 1, Hh // s + 1; D = rays(P, dw, dh, s / g); rx0, rz0, rx1, rz1 = map(val, Q['room']); top = Q['height']
    with np.errstate(divide='ignore'): cand = np.stack([(0 - C[1]) / D[:, 1], (top - C[1]) / D[:, 1], (rx0 - C[0]) / D[:, 0], (rx1 - C[0]) / D[:, 0], (rz0 - C[2]) / D[:, 2], (rz1 - C[2]) / D[:, 2]], 1)
    cand[cand < .05] = np.inf; skip = [dict(e=2, w=3, s=4, n=5)[k] for k in Q.get('open', [])]; cand[:, skip] = np.inf; kind = cand.argmin(1); t = cand.min(1); reg = np.array(['floor', 'ceiling', 'wall', 'wall', 'wall', 'wall'])[kind]
    for b in Q.get('solids', []):
        T = None
        if 'at' in b: r = np.radians(b['rot']); T = (np.array([[np.cos(r), 0, np.sin(r)], [0, 1, 0], [-np.sin(r), 0, np.cos(r)]]), np.array([b['at'][0], b.get('y', 0), b['at'][1]]))
        q = hit_box(C, D, b['box'], T); m = q < t; t = np.where(m, q, t); reg = np.where(m, b['mat'], reg)
    if Q.get('smooth', True): t = 1 / cv2.GaussianBlur((1 / t).reshape(dh, dw).astype(np.float32), (0, 0), 1.6).ravel()      # no knife edges in the depth: a small move bends the picture a little, it never tears
    room_t = t.reshape(dh, dw); reg = reg.reshape(dh, dw); masks, depth = {}, {}
    px = lambda poly: np.round((np.array(poly, float) * Q.get('polyscale', 1) - [x0, y0]) * g).astype(np.int32)
    for o in Q.get('objects', []):                                 # furniture: outline by hand, sharpened by the photo itself
        m = np.zeros((Hh, W), np.uint8)
        for q in o['poly']: cv2.fillPoly(m, [px(q)], 1)
        k = o.get('band', 9); el = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * k + 1,) * 2); sure = cv2.erode(m, el); maybe = cv2.dilate(m, el); gc = np.where(sure > 0, 1, np.where(m > 0, 3, np.where(maybe > 0, 2, 0))).astype(np.uint8)
        if o.get('cut', True):
            ys, xs = np.where(maybe); a = slice(max(ys.min() - 60, 0), ys.max() + 60), slice(max(xs.min() - 60, 0), xs.max() + 60); sub = gc[a].copy(); cv2.grabCut(pic[a], sub, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK); m = np.zeros_like(m); m[a] = np.isin(sub, (1, 3)); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        for q in o.get('keep', []): cv2.fillPoly(m, [px(q)], 1)
        for q in o.get('holes', []): cv2.fillPoly(m, [px(q)], 0)
        masks[o['name']] = m
        T = None
        if 'at_px' in o:                                           # no plan: the spot on the floor is read from the photo
            q = (np.array(o['at_px'], float) * Q.get('polyscale', 1)); d = np.array([(q[0] - P['cx']) / P['f'], (q[1] - P['cy']) / P['f'], 1.]) @ P['R']; X = C - d * C[1] / d[1]; o['at'] = [X[0], X[2]]
        if 'at' in o: r = np.radians(o.get('rot', 0)); T = (np.array([[np.cos(r), 0, np.sin(r)], [0, 1, 0], [-np.sin(r), 0, np.cos(r)]]), np.array([o['at'][0], 0, o['at'][1]]))
        q = np.min([hit_box(C, D, b, T) for b in o['boxes']], 0).reshape(dh, dw); bad = ~np.isfinite(q); _, lab = cv2.distanceTransformWithLabels(bad.astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL); val = np.zeros(lab.max() + 1); val[lab[~bad]] = q[~bad]; q = np.where(bad, val[lab], q)
        depth[o['name']] = np.minimum(cv2.blur(q.astype(np.float32), (3, 3)), room_t - .01)
    allm = np.clip(sum(masks.values()) if masks else np.zeros((Hh, W), np.uint8), 0, 1).astype(np.uint8)
    # behind the furniture: fill in from around it, at low size (only a narrow edge ever shows)
    hole = cv2.dilate(allm, np.ones((5, 5), np.uint8)); soft = cv2.GaussianBlur(hole.astype(np.float32), (0, 0), 1.2)[..., None]
    big = cv2.resize(np.unique(reg, return_inverse=True)[1].reshape(dh, dw).astype(np.uint8), (dw * s, dh * s), interpolation=cv2.INTER_NEAREST)[:Hh, :W]; names = np.unique(reg); rb = names[big]
    f = 4; small = cv2.resize(pic, (W // f, Hh // f), interpolation=cv2.INTER_AREA).astype(np.float32); hs = cv2.resize(cv2.dilate(hole, np.ones((5, 5), np.uint8)), (W // f, Hh // f), interpolation=cv2.INTER_AREA) > 0; bs = cv2.resize(big, (W // f, Hh // f), interpolation=cv2.INTER_NEAREST); fs = small.copy()
    for k in np.unique(bs):                                        # each surface only from itself: no floor on the wall
        ok = ((bs == k) & ~hs).astype(np.float32); acc = np.zeros_like(small); w8 = np.zeros((*ok.shape, 1), np.float32)
        for sg in (2, 5, 12, 30, 80): q = cv2.GaussianBlur(ok, (0, 0), sg)[..., None]; g8 = cv2.GaussianBlur(small * ok[..., None], (0, 0), sg) / np.maximum(q, 1e-5); r8 = np.clip(q * 6, 0, 1) * (1 - w8); acc += g8 * r8; w8 += r8
        m = (bs == k) & hs; fs[m] = (acc / np.maximum(w8, 1e-4))[m]
    fill = cv2.resize(fs, (W, Hh), interpolation=cv2.INTER_CUBIC)
    # colour
    L = lambda a: (a.astype(np.float32) / 255)**2.2
    def grade(a, regions):
        l = L(a).mean(-1); l = l * Q.get('gain', 1.0); l = l * (1 + l * .18) / (1 + l * .42) * 1.12
        if Q.get('tint', True) is False: return np.clip(L(a) * Q.get('gain', 1.0), 0, 1)
        TT = tint_table(); c = np.zeros((*l.shape, 3), np.float32)
        for k in np.unique(regions): c[regions == k] = TT[k]
        for k, thr, wd in (('wall', *Q.get('wood_below', [.34, .14])), ('brick', .16, .08)):  # dark parts of the marked places on a white wall are wooden casings and frames
            z = ((regions == k) & (dark > 0))[..., None]; d = np.clip((thr + wd - l) / wd, 0, 1)[..., None]; c = np.where(z, c * (1 - d) + np.array(TT['wood']) * d, c)
        z = (regions == 'velvet')[..., None]; d = np.clip((.045 - l) / .03, 0, 1)[..., None]; c = np.where(z, c * (1 - d) + np.array(TT['wood']) * d, c)
        z = np.isin(regions, ('velvet', 'wood'))[..., None]; d = np.clip((l - .32) / .12, 0, 1)[..., None]; c = np.where(z, c * (1 - d) + np.array(TT['wall']) * d, c)   # bits of wall at the edge of a cut-out
        c = cv2.GaussianBlur(c, (0, 0), 1.5); y = c @ np.array([.2126, .7152, .0722], np.float32); return np.clip(l[..., None] * c / y[..., None], 0, 1)
    for a in Q.get('areas', []): 
        m = np.zeros((Hh, W), np.uint8)
        for e4 in a.get('ellipses', []): t4 = np.linspace(0, 2 * np.pi, 40); cv2.fillPoly(m, [px(np.c_[e4[0] + e4[2] * np.cos(t4), e4[1] + e4[3] * np.sin(t4)])], 1)      # plates and cups
        if 'poly' in a: cv2.fillPoly(m, [px(a['poly'])], 1)
        rb = np.where(m > 0, a['mat'], rb)
    dark = np.zeros((Hh, W), np.uint8)
    for q in Q.get('dark_wood', []): cv2.fillPoly(dark, [px(q)], 1)
    enc = lambda a: (np.clip(a, 0, 1)**(1 / 2.2) * 255 + .5).astype(np.uint8)[..., ::-1]
    layers, raw = [], []
    def add(name, t, img, alpha, order, keep=None):
        X = C + D * t.reshape(-1, 1); uv = np.stack(np.meshgrid(np.arange(dw) * s / W, 1 - np.arange(dh) * s / Hh), -1).reshape(-1, 2); i = np.arange(dw * dh).reshape(dh, dw); a, b, c, d = i[:-1, :-1], i[:-1, 1:], i[1:, :-1], i[1:, 1:]; q = np.stack([a, c, b, b, c, d], -1).reshape(-1, 6)
        if keep is not None: q = q[keep[:-1, :-1].ravel()]
        use = np.unique(q); re = np.zeros(dw * dh, np.uint32); re[use] = np.arange(len(use)); q = re[q]
        if alpha is None: cv2.imwrite(f'{out}/{name}.jpg', enc(img), [1, 94]); fn = f'{name}.jpg'
        else: cv2.imwrite(f'{out}/{name}.png', np.dstack([enc(img), alpha]), [16, 3]); fn = f'{name}.png'
        raw.append(X[use].astype(np.float32).tobytes() + uv[use].astype(np.float32).tobytes() + q.astype(np.uint32).tobytes()); layers.append(dict(tex=fn, verts=int(len(use)), indices=int(q.size), order=order))
    clean = pic * (1 - soft) + fill * soft; add(f'photo_{room}_room', room_t, grade(np.clip(clean, 0, 255), rb), None, 0)
    for n, o in enumerate(sorted(Q.get('objects', []), key=lambda o: -np.median(depth[o['name']][cv2.resize(masks[o['name']], (dw, dh), interpolation=cv2.INTER_NEAREST) > 0]))):
        m = masks[o['name']]; rg = np.full((Hh, W), o['mat']); al = np.clip(cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.6) * 2.4 - 1.35, 0, 1); near = cv2.resize(cv2.dilate(m, np.ones((13, 13), np.uint8)), (dw, dh), interpolation=cv2.INTER_NEAREST) > 0
        add(f"photo_{room}_{o['name']}", depth[o['name']], grade(pic, rg), (al * 255).astype(np.uint8), n + 1, near)
    json.dump(dict(layers=layers, cam=dict(f=p[0], cx=p[1] - x0, cy=p[2] - y0, C=C.tolist(), w=w, h=h, az=float(np.degrees(np.arctan2(-P['R'][2][0], P['R'][2][2])) % 360))), open(f'{out}/photo_{room}.json', 'w')); open(f'{out}/photo_{room}.bin', 'wb').write(b''.join(raw))
    if '--debug' in sys.argv:
        o = pic.copy(); o[..., 2] = np.maximum(o[..., 2], allm * 160); cv2.imwrite(f'{out}/debug_{room}.jpg', o)
if __name__ == '__main__': main(*sys.argv[1:5])
