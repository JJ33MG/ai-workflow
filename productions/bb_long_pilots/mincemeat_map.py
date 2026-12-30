"""Dark relief map of the Mediterranean: NOAA ETOPO relief, Natural Earth 1:10m coast (public domain). No borders: they moved in 1943."""
import json, math, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import map_coordinates, gaussian_filter
A = np.load('/home/user/ai-workflow/productions/earthsim/data/etopo/etopo10.npy').astype('f4')   # 1/6 deg
LON0, LON1, LAT0, LAT1, K = -20, 46, 24, 60, 82
m = lambda la: math.degrees(math.log(math.tan(math.pi / 4 + math.radians(la) / 2))); top = m(LAT1)
w, h = round((LON1 - LON0) * K), round((top - m(LAT0)) * K); print(w, h, A[0].mean(), A[-1].mean())
y, x = np.mgrid[0:h, 0:w].astype('f4'); lon = LON0 + x / K; lat = np.degrees(2 * np.arctan(np.exp(np.radians(top - y / K))) - np.pi / 2)
north = A[0].mean() < A[-1].mean()   # Antarctica is high: last row = south when row 0 is the pole sea
r = ((90 - lat) if north else (lat + 90)) * 6; c = (lon % 360) * 6
z = map_coordinates(A, [r, c], order=3, mode='nearest')
S = 2; im = Image.new('L', (w * S, h * S)); d = ImageDraw.Draw(im); cd = Image.new('L', (w, h)); 
P = lambda q: ((q[0] - LON0) * K * S, (top - m(max(-80, min(84, q[1])))) * K * S); lines = []
for f in json.load(open('/tmp/claude-0/bb_long/geo/ne_10m_admin_0_countries.geojson'))['features']:
    g = f['geometry']; ps = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    for p in ps:
        xs = [q[0] for q in p[0]]; ys = [q[1] for q in p[0]]
        if max(xs) < LON0 - 2 or min(xs) > LON1 + 2 or max(ys) < LAT0 - 2 or min(ys) > LAT1 + 2: continue
        d.polygon([P(q) for q in p[0]], fill=255, outline=255, width=3)
land = np.asarray(im.resize((w, h), Image.LANCZOS)).astype('f4') / 255
zz = gaussian_filter(np.maximum(z, 0), 2); gy, gx = np.gradient(zz); sh = np.clip(.5 + (-gx - gy) * .009, 0, 1)
rng = np.random.default_rng(1); n = gaussian_filter(rng.normal(size=(h, w)), 1.2); n /= n.std()
lc = np.stack([34 + 62 * sh + zz * .006, 46 + 66 * sh + zz * .006, 54 + 64 * sh + zz * .006], 2) + n[..., None] * 1.6
dep = np.clip(-z / 4000, 0, 1); near = gaussian_filter(land, 22); sc = np.stack([9 - 4 * dep + 16 * near, 22 - 9 * dep + 30 * near, 33 - 12 * dep + 36 * near], 2)
edge = np.clip(gaussian_filter(land, 1.1) * (1 - gaussian_filter(land, 1.1)) * 4, 0, 1) ** 1.5
o = sc * (1 - land[..., None]) + lc * land[..., None] + edge[..., None] * np.array([70, 88, 92])
Image.fromarray(np.clip(o, 0, 255).astype('u1')).save('/tmp/claude-0/mincemeat/map.png'); json.dump(dict(lon0=LON0, top=top, k=K, w=w, h=h), open('/tmp/claude-0/mincemeat/map.json', 'w'))
Image.open('/tmp/claude-0/mincemeat/map.png').resize((w // 3, h // 3)).save('/tmp/claude-0/mincemeat/map_s.jpg')
