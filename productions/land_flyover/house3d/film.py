#!/usr/bin/env python3
"""The whole film of one house, camera, texts and timing: python3 film.py <house.json file> <build dir>   -> <build>/film.json
Order: the plot from above with its outline and facts one by one, slow zoom, roof off, upper floor, ground floor with the areas, the
photographed rooms one after the other (the camera walks there through the doors of the plan), up again, roof on, back over the plot.
Everything is worked out from the house json, the photos' cameras and the overlay.json of the flyover; cuts and arrivals fall on the beat.
Settings in the json, all optional ("film"): title, place, kind, facts [ids], built, rooms [ids], room_text {id: text}, plan_source,
photo_credit {id: text}, notice, credits, brand, views {id: {land|port: [u, v, width] as shares of the photo}}. Two formats, one timing."""
import heapq, json, os, sys
import numpy as np
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
BEAT, FIRST = 60 / 118.0, .488                                                        # Mixkit track 184, measured
snap = lambda t: FIRST + round((t - FIRST) / BEAT) * BEAT
ASP = dict(land=16 / 9, port=9 / 16)
def town_card(S):
    """S['town'] = {name, miles, xy, inside}: xy and miles run to the town's centre (Overture's point). A house in the town
    never hears that the town lies 1.2 miles away."""
    t = S['town']; near = t.get('inside') or t['name'] in S.get('place', '').split(',')[0]
    return dict(k='Town centre' if near else 'Nearest town', v=t['miles'], s=f"by road to {'the centre of ' if near else ''}{t['name']}", src=t.get('src', 'Open road data (Overture Maps, OpenStreetMap)'),
                show=dict(kind='town', xy=t['xy'], label='Town centre' if near else t['name']))

def dirv(az, p): a, p = np.radians(az), np.radians(p); return np.array([-np.sin(a) * np.cos(p), -np.sin(p), np.cos(a) * np.cos(p)])
def ndc(X, to, d, az, p, fov, asp):
    f = dirv(az, p); c = np.asarray(to, float) - f * d; r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f); q = np.asarray(X, float) - c; z = q @ f; k = 1 / np.tan(np.radians(fov / 2)); return np.c_[q @ r / z * k / asp, q @ u / z * k]
def fit(X, to, az, p, fov, fmt, frame):
    """the distance and the lens shift that put the points X inside frame (l, t, r, b as shares of the picture)"""
    l, t, r, b = frame; lo, hi = 20., 30000.
    for _ in range(50):
        d = (lo * hi)**.5; q = ndc(X, to, d, az, p, fov, ASP[fmt]); w = np.ptp(q, 0)
        if (q[:, 0].size and w[0] <= 2 * (r - l) and w[1] <= 2 * (b - t)): hi = d
        else: lo = d
    q = ndc(X, to, hi, az, p, fov, ASP[fmt]); c = (q.max(0) + q.min(0)) / 2; return hi, [float(c[0] - (l + r - 1)), float(c[1] - (1 - t - b))]
near = lambda a, ref: ref + (a - ref + 180) % 360 - 180

def walk(fl, A, B):
    """the shortest way from A to B (x, z) through the open doors of a floor"""
    doors = [o for o in fl['openings'] if o['kind'] != 'window' and not o.get('ext') and o['b'] - o['a'] > 2]; ps = []; bx = []
    for o in doors:
        m = (o['a'] + o['b']) / 2; q = 1.3 if o['b'] - o['a'] < 5 else .9
        for m1 in ([m] if o['b'] - o['a'] < 5 else np.linspace(o['a'] + 1.2, o['b'] - 1.2, 5)): ps += [((o['at'] + s * q, m1) if o['axis'] == 'v' else (m1, o['at'] + s * q)) for s in (-1, 1)]
        g = .55 if o['b'] - o['a'] < 5 else .8; bx.append(box(o['at'] - 1.2, o['a'] + g, o['at'] + 1.2, o['b'] - g) if o['axis'] == 'v' else box(o['a'] + g, o['at'] - 1.2, o['b'] - g, o['at'] + 1.2))
    free = unary_union([Polygon(r['poly']).buffer(-.6) for r in fl['rooms'] if not r.get('void')] + bx).buffer(.02); N = [tuple(A), tuple(B)] + ps
    for r in fl['rooms']: c = Polygon(r['poly']).representative_point(); N.append((c.x, c.y))
    ok = lambda a, b: free.covers(LineString([a, b])) or (a in N[:2] or b in N[:2]) and LineString([a, b]).difference(free).length < 1.5
    D = {0: 0.}; P = {}; Q = [(0., 0)]
    while Q:
        d, i = heapq.heappop(Q)
        if i == 1: break
        if d > D[i]: continue
        for j in range(len(N)):
            if j != i and N[j] != N[i] and ok(N[i], N[j]):
                e = d + np.hypot(*np.subtract(N[i], N[j])) + .6
                if e < D.get(j, 1e9): D[j] = e; P[j] = i; heapq.heappush(Q, (e, j))
    if 1 not in D: return None
    r = [1]
    while r[-1]: r.append(P[r[-1]])
    return [N[i] for i in r[::-1]]

def make(H, B, O, cams):
    S = H.get('film', {}); J = B['aerial']; FT = .3048; ox, on = B['origin']; gx = lambda e, n: [(ox - e) / FT, H['ground'], (n - on) / FT]; plot = [gx(*p) for p in J['line']]; pc = np.mean([np.min(plot, 0), np.max(plot, 0)], 0)
    fp = np.array(H['floors'][0]['footprint'][0], float); po = [q['rect'] for q in H['floors'][0].get('porches', [])]; x0, z0 = np.min([fp.min(0)] + [r[:2] for r in po], 0); x1, z1 = np.max([fp.max(0)] + [r[2:] for r in po], 0); top = max(r['ridge'] for r in H['roofs']); mid = np.array([(x0 + x1) / 2, 4, (z0 + z1) / 2])
    body = [[x, y, z] for x in (x0, x1) for z in (z0, z1) for y in (0, top * .8)]; plan = any(r.get('name') for f in H['floors'] for r in f['rooms']); two = len(H['floors']) > 1
    front = S.get('front', 'n'); FA = dict(n=180, s=360, e=270, w=90)[front]                       # looking at the front of the house
    long_ns = z1 - z0 > x1 - x0; cards, K, tr, photos = [], dict(land=[], port=[]), {}, []
    def key(f, t, to, d, az, p, fov, sh=(0, 0)): K[f].append(dict(t=round(float(t), 3), to=[float(v) for v in to], d=float(d), az=float(az), pitch=float(p), fov=float(fov), shift=[float(v) for v in sh]))
    BOX = dict(land=dict(plot=(.05, .10, .95, .665), wide=(.12, .16, .88, .60), house=(.33, .07, .95, .93), end=(.10, .08, .90, .60)), port=dict(plot=(.05, .13, .95, .52), wide=(.10, .16, .90, .50), house=(.06, .10, .94, .66), end=(.08, .12, .92, .50)))
    # ---- outside: one slow move, a fact every eight beats
    ids = [i for i in S.get('facts', ['size', 'frontage', 'elevation', 'flood', 'town']) if i == 'town' and S.get('town') or any(c['id'] == i for c in O['cards'])]; t = snap(5.3); step = 8 * BEAT; t_in = t
    cards.append(dict(k=S.get('kind', 'The house and its land'), v=S.get('title', H['title']), s=S.get('place', H['place']), src=S.get('notice', ''), a=.7, b=t - .1))
    for i in ids:
        if i == 'town': c = town_card(S)
        else:
            c0 = next(c for c in O['cards'] if c['id'] == i); c = {k: c0.get(k) for k in ('k', 'v', 's', 'src')}; sh = c0.get('show'); c.update(S.get('fact_text', {}).get(i, {}))
            if sh: c['show'] = sh
        cards.append(dict(c, a=t + .05, b=t + step - .05)); t += step
    t_out = t; t_house = snap(t_out + 6.1)
    for f in K:
        a0 = FA + 15; a1 = FA - (18 if f == 'land' else 6)
        d, s = fit(plot, pc, a0, 63, 32, f, BOX[f]['wide']); key(f, 0, pc, d * 1.3, a0, 66, 32, s); n = 4
        Z = [(a0 + (a1 - a0) * (.12 + .72 * i / n), 63 - 6 * i / n) for i in range(n + 1)]; far = max(fit(plot, pc, az, p, 32, f, BOX[f]['plot'])[0] for az, p in Z)      # one distance for all of it: the plot stays the same size while the facts pass
        for i, (az, p) in enumerate(Z): key(f, t_in + (t_out - t_in) * i / n, pc, far * (1.05 - .05 * i / n) * (1.3 if f == 'port' and i == n and ids[-1:] == ['town'] else 1), az, p, 32, fit(plot, pc, az, p, 32, f, BOX[f]['plot'])[1])
        d2, s2 = fit(body, mid, a1, 46, 32, f, (.20, .12, .80, .72) if f == 'land' else (.08, .16, .92, .60)); key(f, t_house, mid, d2 * 1.12, a1, 46, 32, s2)
    if S.get('built'): cards.append(dict(S['built'], a=t_out + .2, b=t_house - 2.1, show=dict(kind='house', label=S['built'].get('label', 'The house'))))
    INK = dict(ink=True); src = S.get('plan_source', 'Built from the floor plan. Furniture simplified, colours approximate.'); names = lambda k: [r for r in B['labels'] if r['floor'] == k and not r['quiet']]
    t = t_house; Lb = {}; tr = dict(closed=[[0, 1]], upper=[[0, 0]], ground=[[0, 0]], exposure=[[0, .92]], paper=[[t_house - 3.3, 0], [t_house - 1.1, 1]], line=[[0, 1], [t_out + .6, 1], [t_out + 2.6, 0]]); az_h = dict(land=FA - 30, port=FA - 6) if long_ns else dict(land=FA - 24, port=FA + 84)
    sw = lambda n, *p: tr.setdefault(n, []).extend([[float(a), float(b)] for a, b in p])
    if plan:
        t_up = snap(t + 2.6); sw('roofLift', (t + .5, 0), (t_up, 34)); sw('roofAlpha', (t + 1.3, 1), (t_up - .1, 0)); beds = [r for r in names(1) if 'bed' in r['name'].lower()] if two else []
        if two:
            t_l1 = snap(t_up + 4.6); Lb['1'] = [t_up - .1, t_l1]; W = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six']; ba = [r['name'].lower() for r in names(1) if 'bath' in r['name'].lower()]
            cards.append(dict(k='Second floor', v=f"{W[len(beds)]} bedroom{'s' * (len(beds) != 1)}" if beds else 'Upstairs', s=('and a ' + ba[0]) if len(ba) == 1 else f'and {len(ba)} baths' if ba else '', src=src, a=t_up, b=t_l1, **INK)); sw('closed', (t + .5, 1), (t_up - .2, 0)); sw('upper', (t + .5, 0), (t_up - .2, 1), (t_l1 - .1, 1), (t_l1 + 1.2, 0)); sw('ground', (t_l1 - .1, 0), (t_l1 + 1.2, 1)); t_gr = snap(t_l1 + 1.8)
            for g in ('f2', 'low'): sw(g + 'Lift', (t_l1 - .2, 0), (t_gr, 34)); sw(g + 'Alpha', (t_l1 + .5, 1), (t_gr - .2, 0))
        else: t_gr = t_up; sw('closed', (t + .5, 1), (t_up - .2, 0)); sw('ground', (t + .5, 0), (t_up - .2, 1))
        t_l0 = snap(t_gr + 5.6); Lb['0'] = [t_gr, t_l0 - .45]; cards.append(dict(k='The whole house' if two else 'Inside', v=f"{B['total']:,} sq ft indoors", s=('both floors' if two else 'one floor') + (', porches not counted' if any(r['porch'] for r in B['labels']) else ''), src=src, a=t_gr + .1, b=t_l0, **INK))
        for f in K:
            flat = [[x, y, z] for x in (x0, x1) for z in (z0, z1) for y in (0, 7)]
            for u, dz in ((t_up, 0), (t_l0, -5)): d, s = fit(flat if f == 'land' else flat, [mid[0], 5, mid[2]], az_h[f] + dz, 62, 32, f, BOX[f]['house']); key(f, u, [mid[0], 5, mid[2]], d, az_h[f] + dz, 62, 32, s)
        t = t_l0
    def zoom(f, t0, t1, n=6):
        """between two keys far apart in height: what the camera flies to moves over the picture in one steady line, it does not swing out of sight"""
        A, B2 = [next(k for k in K[f] if abs(k['t'] - round(float(q), 3)) < 2e-3) for q in (t0, t1)]; mix = lambda a, b, u: a + (b - a) * u; small = A if A['d'] < B2['d'] else B2; big = B2 if small is A else A
        for i in range(1, n):
            u = i / n; e = u * u * (3 - 2 * u) * .75 + u * .25; d = np.exp(mix(np.log(A['d']), np.log(B2['d']), e)); r = (d - small['d']) / (big['d'] - small['d'])
            key(f, mix(A['t'], B2['t'], u), np.array(small['to']) + (np.array(big['to']) - small['to']) * r, d, mix(A['az'], B2['az'], e), mix(A['pitch'], B2['pitch'], e), mix(A['fov'], B2['fov'], e), np.array(small['shift']) + (np.array(big['shift']) - small['shift']) * r)
    for f in K: zoom(f, t_out, t_house)
    # ---- inside
    rooms = [r for r in S.get('rooms', list(cams)) if r in cams]; prev = None; HOLD = 3.4; fl = H['floors'][0]; dips = []
    def shot(f, r, u):                                                    # a small move in front of the photo; upright pictures pan across it
        c = cams[r]; C = np.array(c['C']); az = c['az']; F = dirv(az, 0); side = np.cross(F, [0, 1, 0]); m = min(c['w'], c['h'] * ASP[f]); v = S.get('views', {}).get(r, {}).get(f, [.5, .55, None]); w = m * (v[2] or .95) * (1 - .05 * u); h = w / ASP[f]; pan = (v[3] if len(v) > 3 else .0) * (2 * u - 1)
        uc = np.clip((v[0] + pan) * c['w'], w / 2 + .02 * c['w'], c['w'] * .98 - w / 2); vc = np.clip(v[1] * c['h'], h / 2 + .012 * c['h'], c['h'] * .988 - h / 2); P = C + F * (-.12 + .5 * u) * S.get('move', 1) + side * (.22 - .44 * u) * S.get('move', 1)
        return P, az, float(2 * np.degrees(np.arctan(h / 2 / c['f']))), [-2 * (c['cx'] - uc) / w, -2 * (vc - c['cy']) / h]
    for i, r in enumerate(rooms):
        c = cams[r]; C = np.array(c['C']); path = None
        if not plan: dt = 1.4
        elif prev is None: dt = 3.2
        else: path = walk(fl, cams[prev]['C'][::2], C[::2]); L = sum(np.hypot(*np.subtract(a, b)) for a, b in zip(path, path[1:])) if path else 10; dt = float(np.clip(L / 5.2, 2.2, 6.0))
        t1 = snap(t + dt); ph = dict(id=r, fwd=dirv(c['az'], 0).tolist(), far=c.get('far', 16.)); out = snap(t1 + 1.6 + HOLD); last = i == len(rooms) - 1
        for f in K:
            if prev is None and plan:
                base = K[f][-1]['az']; a = near(c['az'], base); q = base * .4 + a * .6; key(f, t + dt * .6, C + [0, 8.6, 0] + dirv(q, 56) * 5, 5, q, 56, 46 if f == 'land' else 56)      # first right above the photographer's place, then straight down: never through a wall
            elif path and len(path) > 2:
                q = np.array(path); L = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]; a = K[f][-1]['az']
                for k in range(1, len(q) - 1):
                    g = q[k + 1] - q[k - 1]; g2 = q[k + 1] - q[k]; b = np.degrees(np.arctan2(-g2[0], g2[1])); a2 = near(c['az'], a); direct = L[-1] < 20 and abs(near(b, a) - a) > 100
                    a = a + (a2 - a) * L[k] / L[-1] if direct else a + (a2 - a) * .5 if L[-1] - L[k] < 8 else near(b, a); key(f, t + (t1 - t) * (.08 + .84 * L[k] / L[-1]), [q[k][0], 4.9, q[k][1]], .5, a, 1.5, 58 if f == 'land' else 70)
            if not plan: P0, a, fv, sh = shot(f, r, 0); key(f, t1 - .001, K[f][-1]['to'], K[f][-1]['d'] * .8, K[f][-1]['az'], K[f][-1]['pitch'], K[f][-1]['fov'], K[f][-1]['shift']) if prev is None else None
            for u, tt in ((0, t1), (1, out + (.25 if plan else 0))): P, a, fv, sh = shot(f, r, u); key(f, tt, P + dirv(a, 0) * .5, .5, near(a, K[f][-1]['az']), 0, fv, sh)
        ph['t'] = [t1 - .55, t1 + 1.05, out - .35, out + .75] if plan else [t1 - .002, t1 - .001, out, out + .001]
        if not plan: dips.append([t1, .55])
        nm = next((q for q in B['labels'] if q['id'] == r), None); sq = f"{nm['sqft']} sq ft" if nm else None; ex = S.get('room_text', {}).get(r, ''); nmv = nm['name'] if nm else dict(living='Living room', dining='Dining room').get(r, r.replace('_', ' ').capitalize())
        cards.append(dict(k=nmv if sq else 'Inside', v=sq or nmv, s=(nm['dims'] + (', ' if nm['dims'] and ex else '') + ex) if nm else ex, src=S.get('photo_credit', {}).get(r, ''), a=t1 + .35, b=out + .05)); photos.append(ph); prev = r; t = out
    if plan and rooms:                                                    # behind the first and the last full photo the house changes: closed with its ceilings, then open again
        a, b = photos[0]['t'][1] + .15, photos[-1]['t'][2] - .15
        for n, v1, v2 in (('closed', 1, 0), ('ground', 0, 1), ('exposure', 2.6, .92), ('paper', 0, 1)): p = tr[n][-1][1]; sw(n, (a, p), (a + .02, v1), (b, v1), (b + .02, v2))
        for g in ('roof', 'f2', 'low'):
            if g + 'Lift' in tr: sw(g + 'Lift', (a, 34), (a + .02, 0), (b, 0), (b + .02, 34)); sw(g + 'Alpha', (a, 0), (a + .02, 1), (b, 1), (b + .02, 0))
    # ---- and back out
    t_h2 = snap(t + 4.4 if plan else t + 1.2); t_end = snap(t_h2 + 4.6); T = round(t_end + (7.6 if S.get('credits') else 5), 2)
    for f in K:
        a = K[f][-1]['az']; e = near(FA + 176, a) if plan else FA; h = a + (e - a) * .45
        if plan and rooms: key(f, t + .85, C + [0, 8.2, 0] + dirv(a + (h - a) * .06, 58) * 5, 5, a + (h - a) * .06, 58, 52); key(f, t + 2.0, [C[0], 4, C[2] + dirv(a, 0)[2] * 3], 27, a + (h - a) * .35, 57, 42)
        d, s = fit(body, mid, h, 52, 32, f, (.16, .10, .84, .90) if f == 'land' else (.08, .14, .92, .74)); key(f, t_h2, mid, d * 1.05, h, 52, 32, s)
        for u, tt in ((1.0, t_end), (1.07, T)): d, s = fit(plot, pc, e, 60, 32, f, BOX[f]['end']); key(f, tt, pc, d * u, e, 60, 32, s)
    for f in K: zoom(f, t_h2, t_end)
    if not plan: dips.append([t, .55])
    if plan:
        r0, r1 = t_h2 - 1.7, t_h2 + .5; st = r0
        for g in (('low', 'f2') if two else ()) : sw(g + 'Lift', (st, 34), (st + 1.3, 0)); sw(g + 'Alpha', (st, 0), (st + .6, 1))
        sw('roofLift', (r0 + .8, 34), (r1, 0)); sw('roofAlpha', (r0 + .8, 0), (r0 + 1.4, 1)); sw('ground', (r0 + .3, 1), (r1, 0)); sw('closed', (r0 + .3, 0), (r1, 1))
    sw('paper', (t_h2 + .4, 1), (t_h2 + 2.4, 0)); sw('line', (t_end - 2.4, 0), (t_end - .6, 1))
    m = snap(t_end + 2.7) if S.get('credits') else T; cards.append(dict(k=S.get('closing_k', 'The house and its land'), v=S.get('title', H['title']), s=S.get('closing', S.get('place', H['place'])), a=t_end - 1.0, b=m - .1, end=True))
    if S.get('credits'): cards.append(dict(k=S.get('notice', ''), s=S['credits'], a=m, b=T + 1, credit=True))
    for n, v in dict(roofLift=0, roofAlpha=1, f2Lift=0, f2Alpha=1, lowLift=0, lowAlpha=1).items(): tr.setdefault(n, [[0, v]])
    for f in K: K[f].sort(key=lambda k: k['t'])
    hits = [('roof', t_house + .5), ('floor', cards and Lb.get('1', [0, 0])[1])] + [('room', p['t'][0]) for p in photos] + [('rise', t + .4), ('roof', t_h2 - .9)]
    return dict(T=T, outside=float(t_out), camera=K, tracks={k: sorted(v, key=lambda q: q[0]) for k, v in tr.items()}, labels=Lb, labelScale=S.get('labelScale', dict(land=.94, port=1.3)), cards=cards, photos=photos, dips=dips, brand=dict(text=S.get('brand', 'plotflight.com'), a=float(t_end - 1), b=T + 1), sounds=[[n, round(float(u), 3)] for n, u in hits if u], aerial=S.get('aerial', '.40'),
        shots=dict(open=[float(Lb['0'][0] + 1), float(Lb['0'][1])] if plan else None, inside=[float(photos[0]['t'][0] - 2.4), float(photos[0]['t'][2])] if photos else None, roof_closing=[float(t_h2 - 1.7), float(t_h2 + .6)], rise=[float(t_h2 + .3), float(T - .9)]))
def main(hj, out):
    H = json.load(open(hj)); B = json.load(open(f'{out}/house.json')); O = json.load(open(f'{out}/overlay.json')); cams = {}
    for r in H.get('photos', {}):
        if os.path.exists(f'{out}/photo_{r}.json'):
            c = cams[r] = json.load(open(f'{out}/photo_{r}.json'))['cam']; q = next((q for q in H['floors'][0]['rooms'] if q['id'] == r), None)
            if q: c['far'] = float(max(np.dot(np.array([x, 0, z]) - c['C'], dirv(c['az'], 0)) for x, z in q['poly']))
    F = make(H, B, O, cams); json.dump(F, open(f'{out}/film.json', 'w'), indent=1); print(f"{F['T']} s, {len(F['cards'])} texts, rooms: {', '.join(p['id'] for p in F['photos'])}")
if __name__ == '__main__': main(*sys.argv[1:3])
