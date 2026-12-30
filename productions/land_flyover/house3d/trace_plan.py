#!/usr/bin/env python3
"""A picture of a floor plan becomes the house json: python3 trace_plan.py <trace.json> <out.json> [--roof hip|gable]
trace.json: {"title", "place", "north": "up"|"down"|"left"|"right", "floors": [{"image": "plan1.png", "rooms": [
   {"name": "Living room", "at": [x, y], "size": ["12'3½\\"", "12'5\\""]}, ...]}]}
Per room one point in it (picture pixels) and, where the plan writes them, its sizes (x size first, then y, as they lie in the picture).
"poly": [[x, y], ...] instead of "at" for a room that is no rectangle; "open": ["left"] for a side without a wall.
The walls are found in the picture (thick dark strokes), corners snap to them at right angles, the written sizes give the scale and are
compared with what was traced; doors and windows are the gaps in the walls. Writes <out>_trace_<floor>.png: LOOK at it before going on.
A plan with walls drawn as two thin lines instead of filled ones needs "walls": "outline". Nothing is invented: a room not given is left out."""
import json, os, re, sys
import numpy as np, cv2
def feet(s):
    """12'3½", 12' 3 1/2", 12.3, 12'-3" -> feet"""
    if isinstance(s, (int, float)): return float(s)
    s = s.replace('½', ' 1/2').replace('¼', ' 1/4').replace('¾', ' 3/4').replace('’', "'").replace('”', '"').replace('-', ' '); m = re.match(r"\s*(\d+(?:\.\d+)?)\s*(?:'|ft)?\s*(?:(\d+(?:\.\d+)?)(?!\s*/))?\s*(?:(\d+)/(\d+))?\s*\"?\s*$", s)
    if not m: raise SystemExit(f'cannot read the size {s!r}')
    return float(m[1]) + (float(m[2] or 0) + (float(m[3]) / float(m[4]) if m[3] else 0)) / 12
def written(v):
    """feet -> 12'3½\" (to the half inch)"""
    h = round(v * 24); f, h = divmod(h, 24); return f"{f}'{h // 2}{'½' if h % 2 else ''}\""
def walls(im, outline=False):
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY) if im.ndim == 3 else im; d = (g < 110).astype(np.uint8)
    if outline: d = cv2.morphologyEx(d, cv2.MORPH_CLOSE, np.ones((max(5, im.shape[1] // 110),) * 2, np.uint8))
    t = np.concatenate([np.diff(np.flatnonzero(np.diff(np.r_[0, r, 0])))[::2] for r in np.r_[d[::7], d.T[::7, :min(d.shape)] if d.shape[0] == d.shape[1] else d[3::7]]]); t = t[(t > 4) & (t < im.shape[1] / 25)]
    th = float(np.median(t[t >= np.percentile(t, 45)])) if len(t) else 9.; k = max(3, int(th * .62)); return cv2.morphologyEx(d, cv2.MORPH_OPEN, np.ones((k, k), np.uint8)), d, th
def grow(S, at, th, stop, lim=None, need=.28):
    """a rectangle grows from the point until each side stands against a wall"""
    I = S.astype(np.int64).cumsum(0).cumsum(1); I = np.pad(I, ((1, 0), (1, 0))); s = lambda x0, y0, x1, y1: I[y1, x1] - I[y0, x1] - I[y1, x0] + I[y0, x0]; h, w = S.shape; r = [at[0] - 6, at[1] - 6, at[0] + 6, at[1] + 6]; hit = [False] * 4; r = [int(v) for v in r]
    q = max(3, int(th * .5))
    while not all(hit):
        for k in range(4):
            if hit[k]: continue
            x0, y0, x1, y1 = r; L = (y1 - y0) if k in (0, 2) else (x1 - x0)
            if (k == 0 and x0 < q + 2) or (k == 1 and y0 < q + 2) or (k == 2 and x1 > w - q - 2) or (k == 3 and y1 > h - q - 2): hit[k] = 'edge'; continue
            A = s(x0 - q, y0, x0, y1) if k == 0 else s(x0, y0 - q, x1, y0) if k == 1 else s(x1, y0, x1 + q, y1) if k == 2 else s(x0, y1, x1, y1 + q)
            if A / (L * q) > need * .9 and A / (L * q) >= .5 * need: 
                if A > .8 * q * need * L and L > 3 * th: hit[k] = 'wall'; continue
            r[k] += -1 if k < 2 else 1
            if lim and k in (0, 2) and lim[0] and r[2] - r[0] >= lim[0] and (hit[0] or hit[2]): hit[k] = 'size'
            if lim and k in (1, 3) and lim[1] and r[3] - r[1] >= lim[1] and (hit[1] or hit[3]): hit[k] = 'size'
    for k in range(4):                                              # the last step, to the face of the wall itself
        if hit[k] == 'wall':
            for d in range(q + 1):
                x0, y0, x1, y1 = r; a = [s(x0 - 1, y0, x0, y1), s(x0, y0 - 1, x1, y0), s(x1, y0, x1 + 1, y1), s(x0, y1, x1, y1 + 1)][k]
                if a > .2 * ((y1 - y0) if k in (0, 2) else (x1 - x0)): break
                r[k] += -1 if k < 2 else 1
    return r, hit
def trace(F, north, scale=None, base='.', log=print):
    im = cv2.imread(os.path.join(base, F['image'])); S, D, th = walls(im, F.get('walls') == 'outline'); R = F['rooms']; k = scale
    def one(r, k):
        if 'poly' in r: return None, None
        z = [feet(v) for v in r['size']] if r.get('size') else [None, None]; return grow(S, r['at'], th, None, [v and k and v * k * .995 for v in z])
    if not k:                                                       # first look: the rooms with written sizes agree on a scale
        q = [];
        for r in R:
            if r.get('size') and 'at' in r: (x0, y0, x1, y1), h = one(r, None); a, b = map(feet, r['size']); q += [(x1 - x0) / a, (y1 - y0) / b]
        if not q: raise SystemExit('no written size anywhere: give at least one room its sizes, or no size can be shown')
        q = np.array(q); k = float(max(q, key=lambda v: (np.abs(q / v - 1) < .02).sum())); k = float(np.median(q[np.abs(q / k - 1) < .02]))
    out, warn = [], []
    for r in R:
        if 'poly' in r:
            P = [list(p) for p in r['poly']]; rr = int(th * 1.4)
            for i, p in enumerate(P):                               # every corner to the nearest wall face, both ways
                c = np.mean(r['poly'], 0)
                for a in (0, 1):
                    n = P[(i + 1) % len(P)] if abs(r['poly'][i][a] - r['poly'][(i + 1) % len(P)][a]) < th else P[i - 1]; m = [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2]; lo, hi = sorted((p[1 - a], n[1 - a])); sl = slice(int(lo) + 2, max(int(hi) - 2, int(lo) + 4)); L = [(S[sl, int(p[0]) + d] if a == 0 else S[int(p[1]) + d, sl]).mean() for d in range(-rr, rr + 1)]; st = np.abs(np.diff(np.array(L) > .25)); w = np.flatnonzero(st)
                    if len(w): p[a] = int(p[a]) + int(min(w, key=lambda v: abs(v - rr))) - rr + 1
            o = dict(r, px=P)
        else:
            (x0, y0, x1, y1), hit = one(r, k)
            if r.get('size'):
                a, b = map(feet, r['size'])
                for i, (v, w) in enumerate((((x1 - x0) / k, a), ((y1 - y0) / k, b))):
                    if abs(v - w) > max(.25, .025 * w): warn.append(f"{r['name']}: traced {v:.2f} ft {'across' if i == 0 else 'down'} the picture, the plan says {w:.2f}")
            if 'edge' in hit: warn.append(f"{r['name']}: ran to the edge of the picture, give it a size or a poly")
            o = dict(r, px=[[x0, y0], [x1, y0], [x1, y1], [x0, y1]])
        out.append(o)
    for i, a in enumerate(out):
        for b in out[:i]:
            A, B = [np.array(q['px']) for q in (a, b)]; w = np.minimum(A.max(0), B.max(0)) - np.maximum(A.min(0), B.min(0))
            if 'poly' not in a and 'poly' not in b and (w > th).all(): warn.append(f"{a['name']} and {b['name']} lie over each other: give one of them a size or a poly")
    # doors and windows: the gaps in the wall beside a room
    X = np.concatenate([o['px'] for o in out]); ops = []; W = int(round(th)); inside = lambda x, y: any(cv2.pointPolygonTest(np.array(o['px'], np.float32), (float(x), float(y)), False) > 0 for o in out)
    for o in out:
        P = np.array(o['px']); c = P.mean(0)
        for a, b in zip(P, np.roll(P, -1, 0)):
            v = abs(a[0] - b[0]) < abs(a[1] - b[1]); lo, hi = sorted((a[1], b[1]) if v else (a[0], b[0])); at = int(a[0] if v else a[1]); m = (lo + hi) / 2; ins = cv2.pointPolygonTest(P.astype(np.float32), (float(at + 3), float(m)) if v else (float(m), float(at + 3)), False) > 0; s = -1 if ins else 1; t0, t1 = sorted((at, at + s * W)); q = S[lo:hi, max(t0, 0):t1] if v else S[max(t0, 0):t1, lo:hi].T; e = D[lo:hi, max(t0, 0):t1] if v else D[max(t0, 0):t1, lo:hi].T
            if not q.size: continue
            gap = np.r_[0, (q.mean(1) < .3).astype(int), 0]; st, en = np.flatnonzero(np.diff(gap) > 0), np.flatnonzero(np.diff(gap) < 0)
            for i, j in zip(st, en):
                if (j - i) / k < 1.5: continue
                mid = lo + (i + j) / 2; far = at + s * W * 2.2; out_ = not (inside(far, mid) if v else inside(mid, far)); lines = (e[i + 3:j - 3].mean(0) > .8).sum(); kind = 'open' if (j - i) / k > 5 and not out_ else 'window' if out_ and lines >= 1 and (j - i) / k > 1.5 and lines < W * .8 else 'door'
                if out_ and (j - i) / k > 8: continue
                n = dict(kind=kind, axis='v' if v else 'h', at=at + s * W / 2, a=lo + i, b=lo + j, **({'ext': True} if out_ and kind == 'door' else {}))
                if not any(p['axis'] == n['axis'] and abs(p['at'] - n['at']) < W and min(p['b'], n['b']) - max(p['a'], n['a']) > .5 * (n['b'] - n['a']) for p in ops): ops.append(n)
    return dict(im=im, S=S, th=th, k=k, rooms=out, ops=ops, warn=warn)
def outline(P, w):
    """the outer walls: round the rooms that were given, and nothing more"""
    from shapely.geometry import Polygon; from shapely.ops import unary_union
    u = unary_union([Polygon(p).buffer(w * 1.6, join_style=2) for p in P]).buffer(-w * .6, join_style=2); return [[[round(a, 2), round(b, 2)] for a, b in g.exterior.simplify(.08).coords[:-1]] for g in sorted(getattr(u, 'geoms', [u]), key=lambda g: -g.area)]
def to_house(T, north, org):
    """picture -> house frame: x = west, z = north, feet"""
    k = T['k']; f = dict(up=lambda x, y: (-x, -y), down=lambda x, y: (x, y), left=lambda x, y: (y, -x), right=lambda x, y: (-y, x))[north]; g = lambda x, y: [round(a / k - b, 2) for a, b in zip(f(x, y), org)]; turn = north in ('left', 'right'); R, O = [], []
    for r in T['rooms']: R.append({**{'id': r.get('id') or re.sub(r'\W+', '', r['name'].lower()), 'name': r['name'], 'poly': [g(*p) for p in r['px']]}, **({'dims': [written(feet(v)) for v in (r['size'][::-1] if turn else r['size'])]} if r.get('size') else {}), **({'porch': True} if 'porch' in r['name'].lower() else {})})
    for o in T['ops']:
        v = o['axis'] == 'v'; p, q = (g(o['at'], o['a']), g(o['at'], o['b'])) if v else (g(o['a'], o['at']), g(o['b'], o['at'])); v2 = v != turn; O.append({**{x: y for x, y in o.items() if x in ('kind', 'ext')}, 'axis': 'v' if v2 else 'h', 'at': p[0 if v2 else 1], 'a': min(p[1 if v2 else 0], q[1 if v2 else 0]), 'b': max(p[1 if v2 else 0], q[1 if v2 else 0])})
    return R, O
def main():
    J = json.load(open(sys.argv[1])); out = sys.argv[2]; roof = sys.argv[sys.argv.index('--roof') + 1] if '--roof' in sys.argv else 'gable'; base = os.path.dirname(os.path.abspath(sys.argv[1])); n = J.get('north', 'up'); floors = []; k = None; org = None; h = J.get('ceiling', 8.0); bad = 0
    for i, F in enumerate(J['floors']):
        T = trace(F, n, None, base); w = T['th'] / T['k']; f = dict(up=(-1, -1, 0, 1), down=(1, 1, 0, 1), left=(1, -1, 1, 0), right=(-1, 1, 1, 0))[n]; P = np.concatenate([r['px'] for r in T['rooms']]).astype(float); xz = np.c_[f[0] * P[:, f[2]], f[1] * P[:, f[3]]] / T['k']
        o = xz.min(0) - w if org is None or 'align' not in F else org; org = o if org is None else org; R, O = to_house(T, n, o); foot = outline([r['poly'] for r in R if not r.get('porch')], w); floors.append(dict(level=round(i * (h + 1), 2), height=h, footprint=foot, rooms=R, openings=O))
        im = T['im'].copy(); C = [(60, 160, 60), (200, 120, 30), (40, 120, 230), (170, 60, 170)]
        for j, r in enumerate(T['rooms']): cv2.polylines(im, [np.array(r['px'], np.int32)], True, C[j % 4], 4); cv2.putText(im, r['name'], tuple(np.mean(r['px'], 0).astype(int) - [40, 0]), 0, .8, C[j % 4], 2)
        for p in T['ops']: c = dict(window=(255, 140, 0), door=(0, 0, 255), open=(0, 160, 160))[p['kind']]; A, B = ((p['at'], p['a']), (p['at'], p['b'])) if p['axis'] == 'v' else ((p['a'], p['at']), (p['b'], p['at'])); cv2.line(im, tuple(int(v) for v in A), tuple(int(v) for v in B), c, 7)
        cv2.imwrite(f'{os.path.splitext(out)[0]}_trace_{i}.png', im); print(f"floor {i + 1}: {T['k']:.2f} px per foot, walls {w:.2f} ft, {len(R)} rooms, {len(O)} openings"); bad += len(T['warn'])
        for m in T['warn']: print('  CHECK', m)
    Q = np.concatenate(floors[0]['footprint']); a, b = Q.min(0), Q.max(0); top = floors[-1]['level'] + h; half = min(b - a) / 2
    H = dict(id=J.get('id', 'house'), title=J.get('title', ''), place=J.get('place', ''), units='ft', wall=round(w, 2), geo=J.get('geo', dict(east=0, north=0, bearing=0)), ground=J.get('ground', -1.2), site=dict(gravel=2.0), floors=floors, roofs=[dict(group='roof', type=roof, x=[float(a[0]), float(b[0])], z=[float(a[1]), float(b[1])], plate=top, ridge=round(top + half * J.get('pitch', .5), 2), over=1.4, gables=[1, 1])], furniture=[], photos=J.get('photos', {}), film=J.get('film', {}))
    json.dump(H, open(out, 'w'), indent=1, ensure_ascii=False); print('written', out, '(the roof is one simple shape over all of it with a guessed pitch: set "roofs" from the photos of the outside)'); sys.exit(1 if bad else 0)
if __name__ == '__main__': main()
