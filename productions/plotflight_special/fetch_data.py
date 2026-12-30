#!/usr/bin/env python3
"""Open data for the two special films: USGS 3DEP 1 m lidar (S3) and USGS/USDA NAIP imagery (The National Map).
  python fetch_data.py find <lon> <lat> <state>      list 1 m tiles
  python fetch_data.py dem <url> <x0> <y0> <x1> <y1> <out.npy> [step]
  python fetch_data.py img <epsg> <x0> <y0> <x1> <y1> <px> <out.png>"""
import sys, re, urllib.request, urllib.parse, math, json
import numpy as np
S = 'https://prd-tnm.s3.amazonaws.com/'
def ls(prefix):
    out, dirs, tok = [], [], None
    while 1:
        u = S + '?list-type=2&delimiter=/&prefix=' + urllib.parse.quote(prefix) + ('&continuation-token=' + urllib.parse.quote(tok) if tok else '')
        t = urllib.request.urlopen(u, timeout=40).read().decode()
        out += re.findall(r'<Key>([^<]+)</Key>', t); dirs += re.findall(r'<CommonPrefixes><Prefix>([^<]+)', t)
        m = re.search(r'<NextContinuationToken>([^<]+)', t)
        if not m: return out, dirs
        tok = m[1]
if sys.argv[1] == 'find':
    from pyproj import Transformer
    lon, lat, st = float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]; z = int((lon + 180) // 6 + 1)
    e, n = Transformer.from_crs(4326, 26900 + z, always_xy=True).transform(lon, lat); print('utm', z, e, n)
    a, b = int(e // 10000), math.ceil(n / 10000)
    from concurrent.futures import ThreadPoolExecutor
    P = [d for d in ls('StagedProducts/Elevation/1m/Projects/')[1] if f'/{st}_' in d]; print(len(P), 'projects')
    def f(p): return [k for k in ls(p + 'TIFF/')[0] if f'x{a}y{b}' in k]
    with ThreadPoolExecutor(8) as x:
        for r in x.map(f, P):
            for k in r: print(S + k)
elif sys.argv[1] == 'dem':
    import rasterio, rasterio.enums; from rasterio.windows import from_bounds
    u = sys.argv[2]; b = list(map(float, sys.argv[3:7])); st = int(sys.argv[8]) if len(sys.argv) > 8 else 1
    with rasterio.open('/vsicurl/' + u) as d:
        w = from_bounds(*b, d.transform); a = d.read(1, window=w, boundless=True, fill_value=np.nan, out_shape=(int(w.height // st), int(w.width // st)), resampling=rasterio.enums.Resampling.average if st > 1 else rasterio.enums.Resampling.nearest)
        a = np.where((a < -1000) | (a > 9000), np.nan, a); print(d.crs, d.bounds, a.shape, np.nanmin(a), np.nanmax(a), np.isnan(a).mean()); np.save(sys.argv[7], a.astype('f4'))
else:
    ep, x0, y0, x1, y1, px, out = sys.argv[2:9]; x0, y0, x1, y1 = map(float, (x0, y0, x1, y1)); px = int(px); py = round(px * (y1 - y0) / (x1 - x0))
    q = dict(bbox=f'{x0},{y0},{x1},{y1}', bboxSR=ep, imageSR=ep, size=f'{px},{py}', format='png', interpolation='RSP_CubicConvolution', bandIds='0,1,2', f='image')
    r = urllib.request.urlopen('https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage?' + urllib.parse.urlencode(q), timeout=100).read()
    open(out, 'wb').write(r); print(len(r), px, py)
