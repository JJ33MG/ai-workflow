"""Builds src/data/beEstateFirms.json.gz: Flemish estate agents and developers with a website, from Overture Maps Places
(open data, CDLA-Permissive 2.0). Same source and helpers as crashFirmsBuild.py; only name, website, town.
Usage: python3 plotFirmsBe.py scan <release> <file 0-15> <outdir>   (several side by side), then: python3 plotFirmsBe.py merge <outdir> <out.json.gz>"""
import glob, gzip, json, random, re, sys, urllib.request
import crashFirmsBuild as b
BOX = (2.5, 50.68, 5.95, 51.51)
KEEP = re.compile(r'real_estate_agent|home_developer|real_estate_service real_estate_service|apartment_agent')
FRENCH = re.compile(r"\b(immobili[eè]re|agence|b[aâ]timents?|syndic|g[eé]rance|du|des|les)\b", re.I)
OTHER = re.compile(r'\b(syndicus|landmeter\w*|notaris\w*|verzekering\w*|architect\w*|studentenkot\w*|coworking|parking|vakantie\w*)\b', re.I)


def scan(release, i, out):
    import pyarrow.parquet as pq
    xml = urllib.request.urlopen(f'{b.B}?list-type=2&prefix=release/{release}/theme=places/type=place/', timeout=60).read().decode()
    files = list(zip(re.findall('<Key>([^<]*)', xml), map(int, re.findall('<Size>([^<]*)', xml))))
    p = pq.ParquetFile(b.Ranges(*files[i])); m = p.metadata
    ix = {m.row_group(0).column(j).path_in_schema: j for j in range(m.num_columns)}
    st = lambda g, q: m.row_group(g).column(ix[q]).statistics
    x0, y0, x1, y1 = BOX
    with open(f'{out}/o{i}.jsonl', 'w') as f:
        for g in range(m.num_row_groups):
            if st(g, 'bbox.xmax').max < x0 or st(g, 'bbox.xmin').min > x1 or st(g, 'bbox.ymax').max < y0 or st(g, 'bbox.ymin').min > y1: continue
            for x in p.read_row_group(g, columns=b.COLS).to_pylist():
                a, t = (x['addresses'] or [{}])[0], x['taxonomy'] or {}
                cat = ' '.join([x['basic_category'] or '', t.get('primary') or '', *(t.get('alternates') or [])])
                if x['websites'] and a.get('country') == 'BE' and 'real_estate' in cat:
                    f.write(json.dumps(dict(n=(x['names'] or {}).get('primary') or '', w=x['websites'][0], c=cat, r=a.get('region'), l=a.get('locality'), o=x['operating_status'], f=x['confidence'] or 0)) + '\n')


def merge(src, out):
    rows, every = {}, [json.loads(l) for f in sorted(glob.glob(f'{src}/o*.jsonl')) for l in open(f)]
    town = lambda x: (x['l'] or '').strip().lower()
    south = {town(x) for x in every if x['r'] in ('BE-WAL', 'BE-BRU')} - {town(x) for x in every if (x['r'] or '').startswith('BE-V')} | {'brussels', 'brussel', 'bruxelles', ''}
    for f in sorted(glob.glob(f'{src}/o*.jsonl')):
        for line in open(f):
            x = json.loads(line); h = b.host(x['w'])
            if 'closed' in (x['o'] or '') or x['f'] < .5 or not KEEP.search(x['c']) or FRENCH.search(x['n']) or OTHER.search(x['n']): continue
            if x['r'] in ('BE-WAL', 'BE-BRU') or (town(x) in south and not (x['r'] or '').startswith('BE-V')) or not re.fullmatch(r'[a-z0-9.-]+\.[a-z]{2,}', h) or b.SHARED.search(h): continue
            rows.setdefault(h, [re.sub(r'\s+', ' ', x['n']).strip()[:160], h if '//www.' not in x['w'] else 'www.' + h, (x['l'] or '').title()[:80], 'BE'])
    l = [rows[h] for h in sorted(rows)]
    random.Random(29).shuffle(l)
    l.sort(key=lambda r: not re.search(r'immo|vastgoed|makelaar|grond|verkavel|bouw|wonen', r[0] + r[1], re.I))   # the surest ones first
    with gzip.GzipFile(out, 'wb', mtime=0) as z: z.write(json.dumps(l, ensure_ascii=False, separators=(',', ':')).encode())
    print(len(l), 'firms', l[:15])


if __name__ == '__main__':
    if sys.argv[1] == 'scan': scan(sys.argv[2], int(sys.argv[3]), sys.argv[4])
    else: merge(sys.argv[2], sys.argv[3])
