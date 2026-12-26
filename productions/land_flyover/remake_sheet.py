"""Make the property sheet of a Texas order again from its facts.json and its kept scene, without rendering a film
(for a change in the sheet's wording). Other regions: be_order.py / nl_order.py / nc_order.py without --film.

    python3 remake_sheet.py blanco llano_10931 brewster_26394        # -> out/<slug>/property_sheet.pdf
"""
import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import make_order as mo  # noqa: E402


def remake(slug):
    out = os.path.join(HERE, 'out', slug)
    f = json.load(open(os.path.join(out, 'facts.json')))
    if f.get('country'):
        sys.exit(f'{slug}: not a Texas order, use its own order script')
    work = os.path.join(mo.fetch.CACHE, 'work', slug)
    kept = os.path.join(work, 'sheet.json')
    if os.path.exists(kept):                # everything but the rows stays as it was
        s = json.load(open(kept))
    else:                                   # an older order: its picture and maps from the scene kept for the stills
        b = os.path.join(work + '_hero', 'build')
        sc = json.load(open(os.path.join(b, 'scene.json')))
        s = {'title': ('Home on ' if mo.is_home(f) else '') + f"{mo.acres_txt(f['gis_acres'])} acres · " + (mo.road_name(f['situs'].title()) + ', ' if f.get('situs') else '') + f"{f['county']} County, Texas",
             'sub': f"Property sheet built from free public data on {mo.time.strftime('%d %b %Y')}", 'hero': os.path.join(out, 'hero_3200_b.jpg' if os.path.exists(os.path.join(out, 'hero_3200_b.jpg')) else 'hero_3200.jpg'),
             'hero_caption': '3D view (real relief)', 'map': os.path.join(b, 'sheet_map.jpg'), 'slope': os.path.join(b, 'sheet_slope.png'),
             'map_caption': f"Aerial, {f['imagery']['label']}, north up, ~{sc['map_span_m']:.0f} m across",
             'disclaimer': json.load(open(os.path.join(mo.fetch.CACHE, 'work', 'brewster_26394', 'sheet.json')))['disclaimer']}    # the Texas text without an area note
        if f.get('legal_acres') and abs(f['gis_acres'] - f['legal_acres']) / f['legal_acres'] > 0.03:
            sys.exit(f'{slug}: the disclaimer needs its area note')
    s['rows'] = mo.sheet_rows(f)
    with tempfile.NamedTemporaryFile('w', suffix='.json') as t:
        json.dump(s, t); t.flush()
        subprocess.run([sys.executable, os.path.join(HERE, 'make_sheet.py'), t.name, os.path.join(out, 'property_sheet.pdf')], check=True)
    f['fire'] = {'status': 'not fetched', 'note': mo.WILDFIRE}
    json.dump(f, open(os.path.join(out, 'facts.json'), 'w'), indent=1, default=str)
    print(slug, 'sheet made again')


if __name__ == '__main__':
    for x in sys.argv[1:]:
        remake(x)
