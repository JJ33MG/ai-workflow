"""Camera, light and crop per shot, so a picture that comes back never looks the same twice.
Rules: neighbours never have the same size; one picture never gets the same crop + move + light twice while combinations last;
the mood limits which moves and lights may be used. Picture-only moments are listed by hand in HOLD."""
SIZE = {'wide': ['whole picture', 'whole, mirrored', 'left two thirds', 'right two thirds'], 'medium': ['centre', 'left half', 'right half', 'upper half', 'centre, mirrored'], 'close': ['face or main object', 'hands or small object', 'face, mirrored', 'from below', 'over the shoulder']}
MOVE = {'tense': ['slow push in', 'creep left', 'creep right', 'slow tilt up'], 'punch': ['fast push in', 'snap zoom', 'drop with a small shake'], 'dry': ['still, only the actor moves', 'slow pull out', 'small drift right']}
MOVE_ = ['slow push in', 'slow pull out', 'pan with the action', 'pan against the action', 'tilt down', 'rise']
LIGHT = {'tense': ['cold blue, one candle', 'low red', 'dark edges, torch flicker'], 'punch': ['hard white flash, then normal', 'low red', 'warm, strong contrast'], 'dry': ['flat warm day', 'soft gold', 'as painted']}
LIGHT_ = ['as painted', 'morning gold', 'grey day', 'late orange', 'torch flicker', 'blue night']
# shots whose size is decided by the story
FIX = {'Q043': 'medium', 'Q049': 'medium', 'Q055': 'wide', 'Q078': 'wide', 'Q081': 'wide', 'B035': 'wide', 'C032': 'wide', 'W024': 'wide', 'W073': 'medium'}
HOLD = {'O001': 1.0, 'Q043': 1.2, 'Q049': 1.5, 'Q081': 1.5, 'Q105': 1.2, 'B035': 2.0, 'C032': 1.5, 'W024': 1.5, 'W073': 2.0}
def vary(S):
    used, last, out = {}, None, []
    for i, r in enumerate(S):
        key, mood, pics = r[0], r[1], r[4].split(','); best = None
        for si, z in enumerate(SIZE):
            if z == last and FIX.get(key) != z or i + 1 < len(S) and FIX.get(S[i + 1][0]) == z and key not in FIX or key in FIX and FIX[key] != z: continue
            for ci, c in enumerate(SIZE[z]):
                for mi, m in enumerate(MOVE.get(mood, MOVE_)):
                    for li, l in enumerate(LIGHT.get(mood, LIGHT_)):
                        cost = sum(100 * ((c, m, l) in used.get(p, ())) + 9 * sum(c == u[0] for u in used.get(p, ())) + 3 * sum(m == u[1] for u in used.get(p, ())) + 3 * sum(l == u[2] for u in used.get(p, ())) for p in pics)
                        cost += 4 * (bool(out) and out[-1][2] == m) + 2 * (bool(out) and out[-1][3] == l) + ((i * 7 + si * 5 + ci * 3 + mi * 2 + li) % 11) * .1
                        if best is None or cost < best[0]: best = (cost, z, c, m, l)
        _, z, c, m, l = best; last = z; [used.setdefault(p, []).append((c, m, l)) for p in pics]; out.append((z, c, m, l, HOLD.get(key, '')))
    return out
def check(S, rows):
    n = same = rep = 0; seen = set()
    for r, x, y in zip(S, rows, [None] + rows): same += y is not None and x[0] == y[0]
    for r, x in zip(S, rows):
        for p in r[4].split(','): rep += (p, *x[1:4]) in seen; seen.add((p, *x[1:4])); n += 1
    print(f'variation: {n} uses of pictures, {rep} exact repeats, {same} neighbours with the same size; picture-only {sum(HOLD.values()):.1f} s; unknown hold keys {set(HOLD) - {r[0] for r in S}}')
