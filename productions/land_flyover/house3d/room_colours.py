#!/usr/bin/env python3
"""Colours of a house from its own COLOUR photos: python3 room_colours.py <house.json> <photo dir> [--write]
It samples the usual places of a level room photo: bottom middle = floor, top middle = ceiling, a band above the middle = wall. Look at the
result: a rug, a curtain or a big picture can sit in the way.
Median of each, dark and burnt-out pixels left out, evened to a neutral daylight white. A black-and-white photo gives no colours and says so."""
import json, os, sys
import numpy as np, cv2
ZONES = dict(ceiling=(.30, .01, .70, .09), wall=(.12, .24, .88, .42), floor=(.28, .90, .72, .99))
def sample(im):
    """im BGR -> {part: [r, g, b]} or None for a black-and-white photo"""
    im = cv2.resize(im, (900, int(900 * im.shape[0] / im.shape[1])), interpolation=cv2.INTER_AREA); a = im.astype(np.float32); s = a.max(2) - a.min(2)
    if np.percentile(s, 97) < 9: return None
    h, w = im.shape[:2]; lum = a.mean(2); b = a[(lum > np.percentile(lum, 88)) & (lum < 250)]; g = np.median(b, 0) if len(b) else np.array([200.] * 3); g = np.clip(g.mean() / np.maximum(g, 1), .8, 1.25) ** .7; out = {}
    for k, (x0, y0, x1, y1) in ZONES.items():
        q = (a * g)[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)].reshape(-1, 3); l = q.mean(1); lo, hi = np.percentile(l, [30, 85]); q = q[(l >= lo) & (l <= hi)]; out[k] = [int(v) for v in np.clip(np.median(q, 0)[::-1], 0, 255)]
    return out
def main():
    p, d = sys.argv[1:3]; H = json.load(open(p)); got = {}
    for r, P in H.get('photos', {}).items():
        im = cv2.imread(os.path.join(d, P['file'])); c = sample(im) if im is not None else None; print(r, c or 'black and white or missing: no colours to take')
        if c: got[r] = c
    if got:
        m = {k: [int(v) for v in np.median([c[k] for c in got.values()], 0)] for k in ZONES}; print('house', m)
        if '--write' in sys.argv: H.setdefault('materials', {}).update(m); json.dump(H, open(p, 'w'), indent=1, ensure_ascii=False)
if __name__ == '__main__': main()
