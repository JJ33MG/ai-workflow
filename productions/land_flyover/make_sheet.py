"""One-page property sheet (PDF; US Letter, or A4 when sheet.json says "page": "A4").
usage: python3 make_sheet.py <sheet.json> <out.pdf>
sheet.json: {title, sub, hero, map, slope, map_caption, rows: [[label, value, source], ...], disclaimer,
             optional: page ("Letter" | "A4"), hero_caption}
Image paths are absolute. The page is checked to fit on one page (fails otherwise).
"""
import json, sys, os, subprocess, html, re, tempfile
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from customer_text import internal_words
from sheet_english import PHRASES

S, OUT = json.load(open(sys.argv[1])), sys.argv[2]
_bad = internal_words(' | '.join([S['title'], S['sub'], S['disclaimer'], S['map_caption'], S.get('hero_caption') or ''] + [x for r in S['rows'] for x in r]))
if _bad:
    sys.exit(f'internal wording on a customer sheet: {_bad}')
NL = S.get('lang') == 'nl'            # a Dutch order (dutch.py)
_nl = [] if NL else PHRASES.findall(' | '.join(x for r in S['rows'] for x in r))
if _nl:
    sys.exit(f'Dutch wording on an English sheet: {_nl}')
work = tempfile.mkdtemp(prefix='pfsheet_')
hero = os.path.join(work, 'hero.jpg')
Image.open(S['hero']).convert('RGB').resize((1200, 675)).save(hero, quality=88)
mp = os.path.join(work, 'map.jpg'); Image.open(S['map']).convert('RGB').resize((900, 900)).save(mp, quality=88)
sl = os.path.join(work, 'slope.png'); im = Image.open(S['slope']); im.thumbnail((900, 900)); im.save(sl)
def cell(t):
    """A Dutch sheet keeps a figure with its unit, and "P-score", on one line."""
    t = html.escape(t)
    return re.sub(r'(?<![\w-])[PG]-score|\d (?:m²|ha|km|m)(?!\w)', lambda m: f'<span style="white-space:nowrap">{m[0]}</span>', t) if NL else t


tr = '\n'.join(f"<tr><th>{html.escape(a)}</th><td>{cell(b)}<div class='src'>{html.escape(c)}</div></td></tr>" for a, b, c in S['rows'])
n = len(S['rows'])
A4 = str(S.get('page') or 'Letter').upper() == 'A4'
PW, PH, PXW, PXH = ('8.27in', 'A4', 794, 1123) if A4 else ('8.5in', 'Letter', 816, 1056)
hero_cap = S.get('hero_caption') or ('3D-beeld uit de film' if NL else '3D view from the flyover (terrain 1.3× exaggerated)')
fs = 8.0 if n <= 16 else 7.4
pad = 3.3 if n <= 16 else 2.6
page = f"""<!DOCTYPE html><html{' lang="nl"' if NL else ''}><head><meta charset="utf-8"><style>
@page {{ size: {PH}; margin: 0; }}
body {{ margin: 0; font-family: Inter, sans-serif; color: #17191c; width: {PW}; }}
.wrap {{ padding: 0.38in 0.5in 0.2in; }}
h1 {{ font-size: 20pt; margin: 0; letter-spacing: -.01em; }}
.sub {{ color: #5b6068; font-size: 9.5pt; margin-top: 3pt; }}
.imgs {{ display: grid; grid-template-columns: 1.55fr 1fr 1fr; gap: 8pt; margin: 9pt 0 7pt; }}
.imgs figure {{ margin: 0; }} .imgs img {{ width: 100%; height: 1.38in; object-fit: cover; border-radius: 6pt; display: block; }}
.imgs img.contain {{ object-fit: contain; background: #f3f4f5; }}
figcaption {{ font-size: 7pt; color: #5b6068; margin-top: 3pt; }}
.key i {{ display: inline-block; width: 8pt; height: 8pt; border-radius: 2pt; margin: 0 2pt -1pt 5pt; }}
table {{ border-collapse: collapse; width: 100%; font-size: {fs}pt; line-height: 1.28; }}
th {{ text-align: left; vertical-align: top; width: 1.35in; padding: {pad}pt 8pt {pad}pt 0; color: #8a6a10; font-weight: 600; font-size: 7.4pt; text-transform: uppercase; letter-spacing: .06em; border-top: 0.6pt solid #e3e5e8; }}
td {{ padding: {pad}pt 0; border-top: 0.6pt solid #e3e5e8; }}
.src {{ color: #7a8089; font-size: 6.8pt; margin-top: 1pt; }}
.disc {{ margin-top: 8pt; font-size: 6.8pt; color: #5b6068; line-height: 1.4; border-top: 1pt solid #d4a017; padding-top: 6pt; }}
</style></head><body><div class="wrap">
<h1>{html.escape(S['title'])}</h1>
<div class="sub">{html.escape(S['sub'])}</div>
<div class="imgs">
<figure><img src="hero.jpg"><figcaption>{html.escape(hero_cap)}</figcaption></figure>
<figure><img src="map.jpg"><figcaption>{html.escape(S['map_caption'])}</figcaption></figure>
<figure><img class="contain" src="slope.png"><figcaption class="key">{"Helling" if NL else "Slope"}<i style="background:#78be6e"></i>&lt;15%<i style="background:#f0c85a"></i>15–30%<i style="background:#d76e50"></i>30%+</figcaption></figure>
</div>
<table>{tr}</table>
<div class="disc"><b>{'Voorbehoud.' if NL else 'Disclaimers.'}</b> {cell(S['disclaimer'])}</div>
</div></body></html>"""
open(os.path.join(work, 'sheet.html'), 'w').write(page)
js = f"""const {{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch();const p=await b.newPage({{viewport:{{width:{PXW},height:{PXH}}}}});
await p.goto('file://{work}/sheet.html');await p.waitForTimeout(400);
let h=await p.evaluate(()=>document.querySelector('.wrap').scrollHeight);
if(h>{PXH}&&{fs}>7.4){{await p.addStyleTag({{content:'table{{font-size:7.4pt!important}} th,td{{padding-top:2.6pt!important;padding-bottom:2.6pt!important}}'}});h=await p.evaluate(()=>document.querySelector('.wrap').scrollHeight);}}
await p.pdf({{path:'{OUT}',format:'{PH}',printBackground:true,pageRanges:'1'}});await b.close();
if(h>{PXH}){{console.error('sheet too long: '+h+' px');process.exit(4);}}console.log('sheet height',h);}})();"""
env = dict(os.environ, NODE_PATH=subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True).stdout.strip())
r = subprocess.run(['node', '-e', js], env=env)
subprocess.run(['rm', '-rf', work])
sys.exit(r.returncode)
