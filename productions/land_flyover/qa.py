"""QA for one order folder. Writes qa.json and exits non-zero on any failure.
usage: python3 qa.py <orderDir>
Rules: every video has the expected size, 30 fps and duration; loudness -14 LUFS ±1 and true peak <= -1 dBTP;
no black frames except the deliberate fades (first 1.0 s, last 1.2 s); the frame checks (parcel inside the safe frame,
never behind a card, text inside the margins, the outline never hidden by a raised building) passed for every format; send copies <= 30 MB; 5 stills 1920x1080;
a one-page PDF; GIS vs deeded area difference (warn above 10%, fail above 35%); a --public-sample run (overlay.json says so)
shows no street name and no dollar amount in any card, the title or the credits; a film look v2 order (overlay.json has
"film") follows the edit rules of film_v2.py: every moment long enough to read (0.3 s a word, at least 2.5 s), one text
at a time, 3 to 5 shots without a hole, no horizon, built-up ground only from 55° down and 300 m up, credits that match
the vertical exaggeration, and every figure derived again from facts.json.
"""
import json, os, re, subprocess, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from legal_desc import NOTE, has_owner_note
from public_sample import sample_leaks
from film_v2 import film_issues

D = sys.argv[1]
ONLY = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else None       # an order of some formats: only those are asked for, checked just as strictly
fails, warns, rep = [], [], {}
VIDS = {'flyover_16x9.mp4': (1920, 1080, 46), 'flyover_9x16.mp4': (1080, 1920, 46), 'flyover_square.mp4': (1080, 1080, 46),
        'flyover_16x9_send.mp4': (1920, 1080, 46), 'flyover_9x16_send.mp4': (1080, 1920, 46), 'teaser_9x16.mp4': (1080, 1920, 15)}
if ONLY:
    VIDS = {n: v for n, v in VIDS.items() if n.split('_')[1].split('.')[0] in [{'land': '16x9', 'port': '9x16', 'sq': 'square'}[o] for o in ONLY] and not n.startswith('teaser')}


def probe(p):
    j = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,width,height,r_frame_rate:format=duration',
                                   '-of', 'json', p], capture_output=True, text=True).stdout)
    v = [s for s in j['streams'] if s['codec_type'] == 'video'][0]
    a = [s for s in j['streams'] if s['codec_type'] == 'audio']
    n, d = v['r_frame_rate'].split('/')
    return {'w': v['width'], 'h': v['height'], 'fps': round(int(n) / int(d), 2), 'dur': round(float(j['format']['duration']), 2), 'audio': bool(a)}


def loud(p):
    e = subprocess.run(['ffmpeg', '-nostats', '-i', p, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    s = e[e.rindex('Summary:'):]
    i = float(re.search(r'I:\s+(-?[\d.]+) LUFS', s).group(1))
    tp = float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', s).group(1))
    return i, tp


def black(p, dur):
    e = subprocess.run(['ffmpeg', '-nostats', '-i', p, '-vf', 'blackdetect=d=0.1:pic_th=0.97:pix_th=0.08', '-an', '-f', 'null', '-'], capture_output=True, text=True).stderr
    segs = [(float(a), float(b)) for a, b in re.findall(r'black_start:([\d.]+) black_end:([\d.]+)', e)]
    return [s for s in segs if not (s[1] <= 1.0 or s[0] >= dur - 1.2)]


ovp = os.path.join(D, 'overlay.json')
TOTAL = (json.load(open(ovp)).get('film') or {}).get('total', 46) if os.path.exists(ovp) else 46     # film look v2 says how long it is
for name, (w, h, dur) in VIDS.items():
    dur = TOTAL if dur == 46 else dur
    p = os.path.join(D, name)
    if not os.path.exists(p):
        fails.append(f'{name} missing'); continue
    i = probe(p)
    r = dict(i)
    if (i['w'], i['h']) != (w, h): fails.append(f'{name}: {i["w"]}x{i["h"]} not {w}x{h}')
    if abs(i['fps'] - 30) > 0.01: fails.append(f'{name}: {i["fps"]} fps')
    if abs(i['dur'] - dur) > 0.3: fails.append(f'{name}: {i["dur"]} s not {dur}')
    if not i['audio']: fails.append(f'{name}: no audio')
    else:
        r['lufs'], r['true_peak'] = loud(p)
        if abs(r['lufs'] + 14) > 1: fails.append(f'{name}: loudness {r["lufs"]} LUFS')
        if r['true_peak'] > -1.0: fails.append(f'{name}: true peak {r["true_peak"]} dBTP')
    b = black(p, i['dur'])
    r['black_outside_fades'] = b
    if b: fails.append(f'{name}: black frames at {b[:3]}')
    r['mb'] = round(os.path.getsize(p) / 1e6, 1)
    if name.endswith('_send.mp4') and r['mb'] > 30: fails.append(f'{name}: {r["mb"]} MB > 30')
    rep[name] = r

for fmt in ONLY or ('land', 'port', 'sq'):
    p = os.path.join(D, f'checks_{fmt}.json')
    if not os.path.exists(p):
        fails.append(f'checks_{fmt}.json missing'); continue
    res = json.load(open(p))
    bad = [(r['t'], r['outside'], r['cardHit'], r['textOut'], r.get('hidden') or 0) for r in res if r['outside'] or r['cardHit'] or r['textOut'] or r.get('hidden')]
    rep[f'frame_checks_{fmt}'] = {'samples': len(res), 'failed': bad[:10]}
    if bad: fails.append(f'frame checks {fmt}: {len(bad)} samples fail, first {bad[0]}')

st = [os.path.join(D, 'stills', f'still_{i}.jpg') for i in range(1, 6)]
for s in st:
    if not os.path.exists(s): fails.append(f'{os.path.basename(s)} missing')
    elif Image.open(s).size != (1920, 1080): fails.append(f'{os.path.basename(s)} wrong size')
pdf = os.path.join(D, 'property_sheet.pdf')
if not os.path.exists(pdf): fails.append('property_sheet.pdf missing')
else:
    n = len(re.findall(rb'/Type\s*/Page[^s]', open(pdf, 'rb').read()))
    rep['pdf_pages'] = n
    if n != 1: fails.append(f'PDF has {n} pages')

f = json.load(open(os.path.join(D, 'facts.json')))
if f.get('legal_acres'):
    diff = abs(f['gis_acres'] - f['legal_acres']) / f['legal_acres']
    rep['area_diff_gis_vs_deeded'] = round(diff, 3)
    if diff > 0.35: fails.append(f'GIS area {f["gis_acres"]:.2f} vs deeded {f["legal_acres"]:.2f} ac differ {diff:.0%}')
    elif diff > 0.10: warns.append(f'GIS area differs {diff:.0%} from deeded (said on the card and the sheet)')
else:
    warns.append('no deeded acreage published')
if f.get('dem') != '1m': warns.append('no 1 m lidar: terrain and slope from the 10 m DEM (said on the sheet)')
txt = json.dumps(f).lower()
# 25 Dec: the legal description is the cleaned one (legal_desc.py); its "(owner notes ... left out)" note is no field
txt = txt.replace(NOTE.lower(), '')
for w in ('owner', 'mail_addr', 'name_care'):
    if w in txt: fails.append(f'personal field "{w}" in facts.json')
if has_owner_note(f.get('legal_desc')): fails.append('owner or mobile-home note in facts.json legal_desc (names of people): run it through clean_legal_desc')

# 25 Dec: a flyover made with --public-sample is published as a marketing example: no street name, no value
if os.path.exists(ovp):
    ov = json.load(open(ovp))
    rep['public_sample'] = bool(ov.get('public_sample'))
    if ov.get('public_sample'):
        for l in sample_leaks(ov, f):
            fails.append(f'public sample shows {l}')
    # 25 Dec: film look v2. The edit rules and every figure are checked on what the video really draws.
    rep['look'] = 'v2' if ov.get('film') else 'v1'
    if ov.get('film'):
        bad = film_issues(ov, f)
        rep['film_rules'] = {'moments': len(ov.get('cards') or []) + 2, 'shots': len(ov['film']['shots'].get('land') or []),
                             'built_up': ov['film'].get('built_up'), 've': ov['film'].get('ve'), 'broken': bad}
        for b in bad:
            fails.append(f'film rule: {b}')
    # 29 Dec: a Dutch order: no English word on film or sheet, every figure the same as in the English texts of these facts
    rep['lang'] = ov.get('lang') or 'en'
    if rep['lang'] == 'nl' and os.path.exists(pdf):
        import dutch
        bad = dutch.sheet_issues(pdf, f, f['country'])
        rep['dutch'] = {'texts': len(dutch.be.overlay_texts(ov)), 'rows': len({'BE': dutch.be, 'NL': dutch.nl}[f['country']].sheet_rows(f)), 'broken': bad}
        fails += bad

out = {'pass': not fails, 'fails': fails, 'warnings': warns, 'files': rep}
json.dump(out, open(os.path.join(D, 'qa.json'), 'w'), indent=1)
print('QA', 'PASS' if not fails else 'FAIL', fails, warns)
sys.exit(1 if fails else 0)
