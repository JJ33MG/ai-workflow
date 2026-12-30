#!/usr/bin/env python3
"""Where did the photographer stand? python3 match_photo.py <house.json file> <room id> <photo> [--frame x0,y0,x1,y1] [--write]

No clicking: the lines of the room that the plan knows (corners, wall to floor and ceiling, the frames of doors and windows) are laid
over the strong lines of the photo. First thousands of places in the room, coarse; the best ones are then fitted finely.
Writes a picture with the lines drawn on it (<photo>_match.jpg): LOOK at it, a wrong answer is easy to see. --write puts the camera
in the json (photos.<room>.camera). Exit code 1 when the fit is too poor to trust: then give matches by hand (see photo_room.py)."""
import argparse, json, os, sys, time
import numpy as np, cv2
from shapely.geometry import Polygon, Point, box
from shapely.ops import unary_union
from scipy.optimize import least_squares
from scipy.spatial.transform import Rotation as Rot
CAS, HEAD, SILL = .42, dict(window=6.7, door=6.63, open=6.63), 1.9

def lines3d(H, room, top=None):
    """[(a, b, weight)] of what a photo of this room can show"""
    for fl in H['floors']:
        for r in fl['rooms']:
            if r['id'] == room: break
        else: continue
        break
    else: raise SystemExit(f'no room {room!r} in the plan')
    P = [tuple(p) for p in r['poly']]; h = top or fl['height']; L = []; wall = H.get('wall', .43)
    for a, b in zip(P, P[1:] + P[:1]):
        L += [((a[0], 0, a[1]), (b[0], 0, b[1]), .8), ((a[0], h, a[1]), (b[0], h, b[1]), 1.0), ((a[0], 0, a[1]), (a[0], h, a[1]), 1.0)]
    for o in fl['openings']:
        v = o['axis'] == 'v'
        for a, b in zip(P, P[1:] + P[:1]):
            c, d = (0, 1) if v else (1, 0)
            if abs(a[c] - b[c]) > .01 or abs(a[c] - o['at']) > wall * .75: continue
            lo, hi = sorted((a[d], b[d])); m = (o['a'] + o['b']) / 2
            if not lo <= m <= hi: continue
            t, s = o.get('head', HEAD[o['kind']]), 0 if o['kind'] != 'window' else o.get('sill', SILL); f = lambda u, y: (a[0], y, u) if v else (u, y, a[1])
            for k in (0, CAS):
                y0 = s - k if o['kind'] == 'window' else 0; x0, x1, y1 = o['a'] - k, o['b'] + k, t + k
                L += [(f(x0, y0), f(x0, y1), 1.3), (f(x1, y0), f(x1, y1), 1.3), (f(x0, y1), f(x1, y1), 1.3)] + ([(f(x0, y0), f(x1, y0), 1.0)] if s else [])
    return L, P, h

def doors(H, room, P):
    for fl in H['floors']:
        if any(r['id'] == room for r in fl['rooms']):
            for o in fl['openings']:
                b = box(o['at'] - .6, o['a'], o['at'] + .6, o['b']) if o['axis'] == 'v' else box(o['a'], o['at'] - .6, o['b'], o['at'] + .6)
                if o['kind'] != 'window' and b.intersection(Polygon(P)).area > .3: yield o, None
def reach(o, _):
    """a photographer also stands in the doorway, or a step back through a wide opening"""
    d = 4.2 if o['b'] - o['a'] > 5 else 2.0; a, b = o['a'] + .3, o['b'] - .3; return box(o['at'] - d, a, o['at'] + d, b) if o['axis'] == 'v' else box(a, o['at'] - d, b, o['at'] + d)

def samples(L, step=.35):
    A, D, W = [], [], []
    for a, b, w in L:
        a, b = np.array(a, float), np.array(b, float); n = max(int(np.linalg.norm(b - a) / step), 2); t = (np.arange(n) + .5) / n
        A.append(a + (b - a) * t[:, None]); D.append(np.repeat(((b - a) / np.linalg.norm(b - a))[None], n, 0)); W.append(np.full(n, w))
    return np.concatenate(A), np.concatenate(D), np.concatenate(W)

def frame_of(im):
    """film edge or black border off"""
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY) if im.ndim == 3 else im; c = np.median(g, 0) > 40; r = np.median(g, 1) > 40; x = np.where(c)[0]; y = np.where(r)[0]; m = .012 if x[0] > 5 or y[0] > 5 else 0
    w, h = x[-1] - x[0], y[-1] - y[0]; return [int(x[0] + m * w), int(y[0] + m * h), int(x[-1] - m * w), int(y[-1] - m * h)]

NB = 12
def edge_maps(g):
    """for each of 12 line directions: the distance to the nearest strong edge that runs that way"""
    g = cv2.bilateralFilter(g, 9, 30, 5); gx, gy = cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1); mag = np.hypot(gx, gy); hi = np.percentile(mag, 94); e = cv2.Canny(g, hi * .55, hi * 1.1, L2gradient=True) > 0
    seg = cv2.createLineSegmentDetector(cv2.LSD_REFINE_STD).detect(g)[0]; seg = np.zeros((0, 4)) if seg is None else seg.reshape(-1, 4); le = np.hypot(seg[:, 2] - seg[:, 0], seg[:, 3] - seg[:, 1]); M = np.zeros((NB, *g.shape), np.uint8)
    for s, l in zip(seg, le):
        if l < g.shape[1] * .025: continue
        c = ((s[0] + s[2]) / 2, (s[1] + s[3]) / 2); q = mag[int(min(max(c[1], 0), g.shape[0] - 1)), int(min(max(c[0], 0), g.shape[1] - 1))]
        if q < hi * .45: continue
        b = np.arctan2(s[3] - s[1], s[2] - s[0]) / np.pi % 1 * NB
        for k in (int(b) % NB, int(round(b)) % NB, int(round(b) - 1) % NB): cv2.line(M[k], tuple(int(round(v)) for v in s[:2]), tuple(int(round(v)) for v in s[2:]), 1, 1)
    return np.stack([np.minimum(cv2.distanceTransform(1 - m, cv2.DIST_L2, 5), 60) for m in M]), seg[le > g.shape[1] * .03]

def view(p, X, D):
    """p = f, cy, yaw, pitch, roll, x, y, z -> image points, in front?, direction in the picture"""
    R = Rot.from_euler('zxy', [p[4], p[3], p[2]]).as_matrix(); F = np.array([[-1, 0, 0], [0, -1, 0], [0, 0, 1.]]) @ R.T       # looking along +z at yaw 0; picture x runs to -x (x = west, z = north)
    q = (X - p[5:8]) @ F.T; d = D @ F.T; z = q[:, 2]; ok = z > .4; z = np.where(ok, z, 1.); u = np.c_[p[0] * q[:, 0] / z, p[0] * q[:, 1] / z + p[1]]
    t = np.c_[d[:, 0] * z - q[:, 0] * d[:, 2], d[:, 1] * z - q[:, 1] * d[:, 2]]; return u, ok, np.arctan2(t[:, 1], t[:, 0]) / np.pi % 1, F

def seen(c, X, P, gaps):
    """which points of the room no wall hides from (x, z) = c; a look through a doorway counts"""
    A = np.array(P, float); B = np.roll(A, -1, 0); c = np.array(c); d = (X[:, [0, 2]] - c) * .985; ok = np.ones(len(X), bool)
    for a, b in zip(A, B):
        e = b - a; den = d[:, 0] * e[1] - d[:, 1] * e[0]; den = np.where(np.abs(den) < 1e-9, 1e-9, den); q = a - c; t = (q[0] * e[1] - q[1] * e[0]) / den; u = (q[0] * d[:, 1] - q[1] * d[:, 0]) / den; hit = (t > 0) & (t < 1) & (u > 0) & (u < 1)
        if hit.any():
            pt = c + d * t[:, None]
            for g in gaps: x0, z0, x1, z1 = g; hit &= ~((pt[:, 0] > x0) & (pt[:, 0] < x1) & (pt[:, 1] > z0) & (pt[:, 1] < z1))
            ok &= ~hit
    return ok

def cost(p, S, E, w, h, cap, full=False, see=None):
    X, D, W = S; W = W if see is None else W * see(p); u, ok, b, _ = view(p, X, D); x, y = u[:, 0] + w / 2, u[:, 1] + h / 2; ins = ok & (W > 0) & (x > 2) & (y > 2) & (x < w - 3) & (y < h - 3); r = np.full(len(X), 0.)
    i = np.where(ins)[0]; k = (np.round(b[i] * NB).astype(int)) % NB; a, c = x[i].astype(int), y[i].astype(int); fx, fy = x[i] - a, y[i] - c
    d = (E[k, c, a] * (1 - fx) + E[k, c, a + 1] * fx) * (1 - fy) + (E[k, c + 1, a] * (1 - fx) + E[k, c + 1, a + 1] * fx) * fy; r[i] = np.minimum(d, cap)
    if full: return r, ins
    return float((W[ins] * (r[ins] / cap * 1.7 - 1)).sum())          # each line found counts for the answer, each one missed almost as much against it

def match(H, room, im, frame, top=None, f0=None, log=print):
    L, P, h3 = lines3d(H, room, top); S = samples(L); x0, y0, x1, y1 = frame; g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY) if im.ndim == 3 else im; g = g[y0:y1, x0:x1]; k = 900 / g.shape[1]; g = cv2.resize(g, (900, round(g.shape[0] * k)), interpolation=cv2.INTER_AREA); h, w = g.shape
    E, seg = edge_maps(g); Q = np.array(P);  pol = unary_union([Polygon(P).buffer(-.4)] + [reach(o, v) for o, v in doors(H, room, P)]); C = [(x, z) for x in np.arange(Q[:, 0].min() - 3, Q[:, 0].max() + 3.1, .8) for z in np.arange(Q[:, 1].min() - 3, Q[:, 1].max() + 3.1, .8) if pol.contains(Point(x, z))]
    S0 = samples(L, .9); cand = []; fs = [f0 * k] if f0 else [w * v for v in (.55, .62, .7, .8, .92)]; sm = np.stack([cv2.blur(e, (5, 5)) for e in E])
    # turning a level camera only shifts and bends the lines: yaw every 4 degrees is fine for a cap of 30 px
    gaps = [box(*reach(o, v).bounds).bounds for o, v in doors(H, room, P)]; memo = {}
    def see(p):
        k = (round(p[5], 1), round(p[7], 1))
        if k not in memo: memo[k] = seen(k, S[0], P, gaps)
        return memo[k]
    for x, z in C:
        m = seen((x, z), S0[0], P, gaps); Sv = tuple(a[m] for a in S0)
        for f in fs:
            for yaw in np.radians(np.arange(0, 360, 5)):
                for cy in (-.09, 0, .07): p = np.array([f, cy * h, yaw, 0, 0, x, 4.8, z]); cand.append((cost(p, Sv, sm, w, h, 30), p))
    cand.sort(key=lambda c: c[0]); keep = []
    for c, p in cand:
        if all(abs(np.angle(np.exp(1j * (p[2] - q[2])))) > .14 or np.hypot(p[5] - q[5], p[7] - q[7]) > 1.3 or abs(p[0] / q[0] - 1) > .1 for _, q in keep): keep.append((c, p))
        if len(keep) >= 60: break
    best = []
    for c, p in keep:
        for cap in (40, 18, 8, 5):
            sc = np.array([w * .1, h * .06, .05, .02, .02, .5, .3, .5]); m = see(p); V = tuple(a[m] for a in S)
            fun = lambda q: np.r_[cost(p + q * sc, V, E, w, h, cap, True)[0] * np.sqrt(V[2]) / 10, (p[1] + q[1] * sc[1]) / h * 1.5, (p[3] + q[3] * sc[3]) * 12, (p[4] + q[4] * sc[4]) * 25, (p[6] + q[6] * sc[6] - 4.8) * .5]
            s = least_squares(fun, np.zeros(8), max_nfev=40, diff_step=2e-2); p = p + s.x * sc
        if pol.buffer(.8).contains(Point(p[5], p[7])) and 3 < p[6] < 6.6: best.append((cost(p, S, E, w, h, 10, see=see), p))
    best.sort(key=lambda b: b[0]); c, p = best[0]; r, ins = cost(p, S, E, w, h, 12, True, see); good = float(((r < 3.5) * S[2])[ins].sum() / S[2][ins].sum()); alt = next((b for b in best[1:] if np.hypot(b[1][5] - p[5], b[1][7] - p[7]) > 1 or abs(b[1][2] - p[2]) > .1), None)
    _, _, _, F = view(p, S[0][:1], S[1][:1]); cam = dict(f=float(p[0] / k), cx=float(w / 2 / k + x0), cy=float((h / 2 + p[1]) / k + y0), R=F.tolist(), C=[float(v) for v in p[5:8]], fit=round(good, 3), next=round(float(c / alt[0] if alt[0] < 0 else 99), 2) if alt else None)
    o = cv2.cvtColor(g, cv2.COLOR_GRAY2BGR); u, ok, _, _ = view(p, *S[:2])
    for (a, b), i, d in zip(np.round(u + [w / 2, h / 2]).astype(int), ok, r):
        if i and abs(a) < 4000 and abs(b) < 4000: cv2.circle(o, (int(a), int(b)), 2, (60, 200, 60) if d < 3.5 else (40, 40, 255), -1)
    return cam, o
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); ap.add_argument('house'); ap.add_argument('room'); ap.add_argument('photo'); ap.add_argument('--frame'); ap.add_argument('--top', type=float); ap.add_argument('--f', type=float); ap.add_argument('--out'); ap.add_argument('--write', action='store_true'); o = ap.parse_args(); t = time.time()
    H = json.load(open(o.house)); im = cv2.imread(o.photo); fr = [int(v) for v in o.frame.split(',')] if o.frame else frame_of(im); cam, pic = match(H, o.room, im, fr, o.top, o.f); fn = o.out or os.path.splitext(o.photo)[0] + '_match.jpg'; cv2.imwrite(fn, pic)
    print(f"{o.room}: camera {np.round(cam['C'], 2).tolist()} focal {cam['f']:.0f} px, {cam['fit']:.0%} of the plan's lines lie on a line of the photo, {cam['next']}x better than the next answer, {time.time() - t:.0f} s -> {fn}")
    if o.write: Q = H.setdefault('photos', {}).setdefault(o.room, {}); Q.update(frame=fr, camera=cam); Q.setdefault('file', os.path.basename(o.photo)); json.dump(H, open(o.house, 'w'), indent=1)
    sys.exit(0 if cam['fit'] > .75 else 1)
if __name__ == '__main__': main()
