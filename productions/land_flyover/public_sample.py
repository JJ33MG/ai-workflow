"""--public-sample: what a flyover we publish as a marketing example may not show (25 Dec).

A sample of somebody's home is public marketing: the video names no street and no value. make_order.py builds the
cards without them; qa.py runs sample_leaks() on the overlay.json the order leaves behind and fails the run when a
card, the title or the credits still carry the road name or a dollar amount. No heavy imports: qa.py uses this too.
"""
import re

SUFFIX = {'trl': 'trail', 'rd': 'road', 'ln': 'lane', 'dr': 'drive', 'hwy': 'highway', 'st': 'street', 'ave': 'avenue', 'blvd': 'boulevard',
          'ct': 'court', 'cir': 'circle', 'pl': 'place', 'pkwy': 'parkway', 'way': 'way', 'loop': 'loop', 'cv': 'cove', 'ter': 'terrace'}
KINDS = set(SUFFIX) | set(SUFFIX.values())


def norm(s):
    return re.sub(r'[^a-z0-9$]+', ' ', str(s).lower()).strip()


def private_terms(f):
    """Every way the parcel's street can be written: as the data has it, with the suffix spelled out, and the bare name."""
    names = list(f.get('access_roads') or []) + [f.get('access_road'), f.get('situs')]
    out = []
    for n in names:
        w = norm(n or '').split()
        while w and w[0].isdigit():          # a house number alone is no street name (and would match "0.24")
            w = w[1:]
        if not w:
            continue
        forms = [w]
        if w[-1] in SUFFIX:
            forms.append(w[:-1] + [SUFFIX[w[-1]]])
        if w[-1] in KINDS and (len(w) > 2 or len(' '.join(w[:-1])) >= 5):
            forms.append(w[:-1])             # "lone oak"; a short single word ("Elm") would match too much alone
        for x in forms:
            t = ' '.join(x)
            if t not in out:
                out.append(t)
    return out


def overlay_texts(ov):
    """All text the video draws: title block, pin, cards (v2: the moments, with their source line and the labels
    drawn on the land), closing line, credits."""
    loc = ov.get('loc') or {}
    t = [loc.get('k'), loc.get('t'), loc.get('s'), ov.get('pin'), ov.get('end')] + list(ov.get('credit') or [])
    t += list((ov.get('title') or {}).get('labels') or [])
    for c in ov.get('cards') or []:
        t += [c.get('k'), c.get('v'), c.get('s'), c.get('src')] + list(c.get('labels') or [])
    return [str(x) for x in t if x]


def sample_leaks(ov, f):
    """Texts of a public sample that still show the street name or a dollar amount, as 'why: text'."""
    terms = private_terms(f)
    leaks = []
    for t in overlay_texts(ov):
        n = norm(t)
        hit = [x for x in terms if re.search(r'(?<![a-z0-9])' + re.escape(x) + r'(?![a-z0-9])', n)]
        if hit:
            leaks.append(f'street name "{hit[0]}": {t}')
        if '$' in t:
            leaks.append(f'dollar amount ($): {t}')
    return leaks
