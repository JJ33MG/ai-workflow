"""--public-sample: what a flyover we publish as a marketing example may not show (25 Dec).

A sample of somebody's home is public marketing: the video names no street and no value. make_order.py builds the
cards without them; qa.py runs sample_leaks() on the overlay.json the order leaves behind and fails the run when a
card, the title or the credits still carry the road name or a dollar amount. Since 26 Dec the sample of a home also names
no school, stream, protected area or monument near it: the municipality plus two such names finds the house. The film
says what it is and how far ("Primary school, 660 m away"). be_flanders.py and nl_pdok.py use the same name_leaks(). No heavy imports: qa.py uses this too.
"""
import re
from film_v2 import is_home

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


GENERIC = {'vrije', 'gemeentelijke', 'stedelijke', 'basisschool', 'kleuterschool', 'lagere', 'middenschool', 'school', 'college', 'atheneum', 'instituut', 'campus', 'vbs', 'gbs',
           'de', 'het', 't', 'den', 'der', 'van', 'the', 'of', 'at', 'elementary', 'middle', 'junior', 'senior', 'high', 'primary', 'intermediate', 'academy', 'isd',
           'creek', 'river', 'lake', 'branch', 'beek', 'gracht'}


def _plain(s):
    return re.sub(r'\s+', ' ', re.sub(r'[^0-9a-zà-ÿ]+', ' ', str(s).lower())).strip()


def nearby_names(f):
    """Names that give a home away together with its municipality (26 Dec): the schools, the stream or river, the
    protected area and the monument near it, whole and without their generic words ("Vrije Basisschool Dorp" also
    counts as "dorp"). The municipality itself is in the title and may be shown."""
    near = f.get('near') or {}
    raw = [s[0] for s in near.get('schools') or []]
    raw += [((near.get('water') or {}).get('named') or [None])[0], (f.get('water') or {}).get('name'), (f.get('nature_near') or {}).get('name')]
    raw += [h.get('name') for h in list(f.get('heritage') or []) + list(f.get('nature') or [])]
    public = {_plain(x) for x in (f.get('municipality'), f.get('city'), f.get('county'), f.get('province'), (near.get('town') or {}).get('name')) if x}
    out = []
    for n in raw:
        full = _plain(n or '')
        bare = ' '.join(w for w in full.split() if w not in GENERIC)
        for t in (full, bare if len(bare) >= 4 else ''):
            if t and t not in public and t not in out:
                out.append(t)
    return out


def name_leaks(texts, f):
    """For the public sample of a home: the texts that name a school, stream, protected area or monument near it."""
    out = []
    for t in texts:
        n = _plain(t)
        hit = [x for x in nearby_names(f) if re.search(r'(?<![0-9a-zà-ÿ])' + re.escape(x) + r'(?![0-9a-zà-ÿ])', n)]
        if hit:
            out.append(f'name of a place nearby "{hit[0]}": {t}')
    return out


def school_kind(school):
    """What a school is, without its name: from the official level when the data has one (third field), else from its name."""
    t = ' '.join(str(x) for x in list(school[:1]) + list(school[2:3])).lower()
    for words, kind in ((('middle school', 'junior high'), 'Middle school'), (('high school',), 'High school'), (('secundair', 'middenschool', 'atheneum'), 'Secondary school'),
                        (('lager', 'basisschool', 'elementary', 'primary'), 'Primary school'), (('kleuter',), 'Nursery school')):
        if any(w in t for w in words):
            return kind
    return 'School'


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
    """Texts of a public sample that still show the street name or a dollar amount, and for a home the name of a school
    or stream near it, as 'why: text'."""
    terms = private_terms(f)
    leaks = name_leaks(overlay_texts(ov), f) if is_home(f) else []
    for t in overlay_texts(ov):
        n = norm(t)
        hit = [x for x in terms if re.search(r'(?<![a-z0-9])' + re.escape(x) + r'(?![a-z0-9])', n)]
        if hit:
            leaks.append(f'street name "{hit[0]}": {t}')
        if '$' in t:
            leaks.append(f'dollar amount ($): {t}')
    return leaks
