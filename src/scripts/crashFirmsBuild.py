"""Builds src/data/usInjuryFirms.json.gz (injury firms) and src/data/usLandFirms.json.gz (land and ranch brokers): US firms with a website, from Overture Maps Places (open data,
CDLA-Permissive 2.0, https://docs.overturemaps.org). Reads the parquet files over HTTP ranges, nothing large on disk.
Usage: python3 crashFirmsBuild.py scan <release> <file 0-15> <part> <parts> <outdir>   (several side by side)
       python3 crashFirmsBuild.py merge <outdir> <out.json.gz> [law | land | town]
Only the firm's name, website, town and state are kept; no phone, address line, e-mail or person."""
import collections, glob, gzip, io, json, random, re, sys, time, urllib.request
from urllib.parse import urlparse
B = 'https://overturemaps-us-west-2.s3.amazonaws.com/'
COLS = ['names.primary', 'websites', 'addresses', 'basic_category', 'taxonomy.primary', 'taxonomy.alternates', 'operating_status', 'confidence']
# Not a firm's own site: social pages, directories, site builders without a domain of their own.
SHARED = re.compile(r'(^|\.)(facebook|instagram|linkedin|twitter|x|youtube|google|goo|yelp|avvo|justia|findlaw|lawyers|martindale|superlawyers|nolo|bbb|yellowpages|mapquest|linktr|business\.site|wixsite|squarespace|weebly|godaddysites|wordpress|blogspot|state|gov|edu)\.?[a-z]*$', re.I)


class Ranges(io.RawIOBase):
    def __init__(self, key, size): self.u, self.n, self.p = B + key, size, 0
    def seekable(self): return True
    def readable(self): return True
    def tell(self): return self.p
    def seek(self, o, w=0): self.p = o if w == 0 else self.p + o if w == 1 else self.n + o; return self.p
    def read(self, n=-1):
        n = self.n - self.p if n < 0 else n
        if not n: return b''
        for t in range(5):
            try:
                q = urllib.request.Request(self.u, headers={'Range': f'bytes={self.p}-{self.p + n - 1}'})
                d = urllib.request.urlopen(q, timeout=60).read(); break
            except Exception:
                if t == 4: raise
                time.sleep(2 ** t)
        self.p += len(d); return d
    def readinto(self, b): d = self.read(len(b)); b[:len(d)] = d; return len(d)


# 31 Dec: the first list (land, ranch, farm, acreage, timber, rural) was used up in two nights; these names sell land too.
LAND = re.compile(r'\b(land|lands|ranch|ranches|ranchland|farm|farms|farmland|acreage|acres|timber|timberlands?|rural|hunting|outdoors?|whitetail|wildlife|recreational|country|homestead|plantations?|sporting)\b', re.I)
SELLS = re.compile(r'\b(brokers?|brokerage|realty|real estate|realtors?|propert(y|ies)|land (co|company|group|sales|partners|investments?|holdings|source|store|pros?|team|for sale)|(ranch|farm|acreage) (sales|group|team|company)|auctions?|auctioneers?)\b', re.I)
NOT = re.compile(r'\b(survey\w*|title|builders?|homes|apartments?|village|estates|community|hoa|engineer\w*|parking|management|storage|law|insurance|mobile|rv|country club|vacation|rentals?)\b', re.I)


# 31 Dec: brokers in country towns sell land too, without the word in their name. Only the states whose parcels we draw
# (DRAWABLE_STATES in lib/plotListing.ts) and towns with at most TOWN_MAX estate firms, so no city or suburb offices.
DRAWABLE, TOWN_MAX = ('TX', 'FL', 'MT', 'CO'), 12
town = lambda x: ((x['l'] or '').strip().lower(), (x['r'] or '')[-2:])


def wanted(kind, x):
    if kind == 'town': return x['k'] in ('town', 'land') and x['l'] and SELLS.search(x['n']) and not NOT.search(x['n'])
    if kind == 'land': return x['k'] == 'land' and LAND.search(x['n']) and SELLS.search(x['n']) and not NOT.search(x['n'])
    return x['k'] == 'law' and ('personal_injury' in x['c'] or re.search(r'injury|accident', x['n'], re.I))


def scan(release, i, part, parts, out):
    import pyarrow.parquet as pq
    xml = urllib.request.urlopen(f'{B}?list-type=2&prefix=release/{release}/theme=places/type=place/', timeout=60).read().decode()
    files = list(zip(re.findall('<Key>([^<]*)', xml), map(int, re.findall('<Size>([^<]*)', xml))))
    p = pq.ParquetFile(Ranges(*files[i])); m = p.metadata
    ix = {m.row_group(0).column(j).path_in_schema: j for j in range(m.num_columns)}
    st = lambda g, q: m.row_group(g).column(ix[q]).statistics
    boxes = [(-125, 24.4, -66.5, 49.4), (-170, 51, -129, 71.5), (-160.5, 18.8, -154.7, 22.3)]   # mainland, Alaska, Hawaii
    us = [g for g in range(m.num_row_groups) if any(st(g, 'bbox.xmax').max >= a and st(g, 'bbox.xmin').min <= c and st(g, 'bbox.ymax').max >= b and st(g, 'bbox.ymin').min <= d for a, b, c, d in boxes)]
    with open(f'{out}/o{i}_{part}.jsonl', 'w') as f:
        for g in us[part::parts]:
            for x in p.read_row_group(g, columns=COLS).to_pylist():
                a = (x['addresses'] or [{}])[0]
                t = x['taxonomy'] or {}
                cat = ' '.join([x['basic_category'] or '', t.get('primary') or '', *(t.get('alternates') or [])])
                name = (x['names'] or {}).get('primary') or ''
                kind = 'law' if re.search('attorney|_law|legal_service', cat) else None if 'real_estate' not in cat else 'land' if LAND.search(name) else 'town' if (a.get('region') or '')[-2:] in DRAWABLE else None
                if x['websites'] and a.get('country') == 'US' and kind:
                    f.write(json.dumps(dict(k=kind, n=name, w=x['websites'][0], c=cat, r=a.get('region'), l=a.get('locality'), o=x['operating_status'], f=x['confidence'] or 0)) + '\n')


def host(w): return re.sub(r'^www\.', '', (urlparse(w if '://' in w else 'https://' + w).hostname or '').lower())


def merge(src, out, kind='law'):
    rows, seen = {}, collections.Counter()
    towns = collections.Counter(town(json.loads(l)) for f in glob.glob(f'{src}/o*.jsonl') for l in open(f)) if kind == 'town' else {}
    for f in sorted(glob.glob(f'{src}/o*.jsonl')):
        for line in open(f):
            x = json.loads(line)
            if 'closed' in (x['o'] or '') or x['f'] < .5 or not wanted(kind, x) or (kind == 'town' and towns[town(x)] > TOWN_MAX): continue
            h, st = host(x['w']), (x['r'] or '').replace('US-', '')
            if not re.fullmatch(r'[a-z0-9.-]+\.[a-z]{2,}', h) or SHARED.search(h) or not re.fullmatch('[A-Z]{2}', st): continue
            seen[h] += 1
            rows.setdefault(h, [re.sub(r'\s+', ' ', x['n']).strip()[:160], h if not re.search(r'//www\.', x['w']) else 'www.' + h, (x['l'] or '')[:80], st])
    list_ = [rows[h] for h in sorted(rows)]
    random.Random(29).shuffle(list_)   # every state from the first night on
    with gzip.GzipFile(out, 'wb', mtime=0) as z: z.write(json.dumps(list_, ensure_ascii=False, separators=(',', ':')).encode())
    print(len(list_), 'firms', collections.Counter(r[3] for r in list_).most_common(12), [h for h, n in seen.most_common(12)])


if __name__ == '__main__':
    if sys.argv[1] == 'scan': scan(sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5]), sys.argv[6])
    else: merge(*sys.argv[2:5])
