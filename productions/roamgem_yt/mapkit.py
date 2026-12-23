"""Shared drawing for the RoamGem YouTube pilots (23 Dec): a clean map of Europe with a real RoamGem route drawn on it.
Data from geo_prep.py (Natural Earth countries, the trip's own decoded planner.route). Projection: Mercator (keeps
shapes); units are degrees of longitude and Mercator degrees of latitude.
A view is (lon, lat, px_per_degree) centred on a point of the frame; maps are drawn at SS x and scaled down (smooth edges)."""
import json, math, os
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); DATA = f"{HERE}/out/data"
SEA, LAND, BORDER = (188, 214, 228), (246, 242, 233), (196, 188, 172)
ON_ROUTE = (214, 236, 222)          # countries the road crosses, once the car is in them
GREEN, GREEN_D, YELLOW, ORANGE, INK = (16, 104, 82), (11, 61, 51), (246, 182, 46), (232, 96, 52), (24, 30, 36)
SS = 2

def merc(lat): return math.degrees(math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)))

class Geo:
    def __init__(self, tag):
        self.countries = json.load(open(f"{DATA}/europe.json"))
        r = json.load(open(f"{DATA}/route_{tag}.json")); self.route = [(x, merc(y)) for x, y in r["pts"]]; self.km = r["km"]
        p = f"{DATA}/route_{tag}_alt.json"
        if os.path.exists(p):
            a = json.load(open(p)); self.alt = [(x, merc(y)) for x, y in a["pts"]]; self.alt_km = a["km"]
        for c in self.countries: c["prj"] = [[(x, merc(y)) for x, y in ring] for ring in c["rings"]]

    def upto(self, km, alt=False):
        """The route's points up to `km` along it (the last one interpolated)."""
        pts, cum = (self.alt, self.alt_km) if alt else (self.route, self.km)
        if km >= cum[-1]: return pts
        lo, hi = 0, len(cum) - 1
        while lo < hi:
            m = (lo + hi) // 2
            if cum[m] < km: lo = m + 1
            else: hi = m
        i = max(1, lo); u = (km - cum[i - 1]) / max(1e-9, cum[i] - cum[i - 1])
        (x0, y0), (x1, y1) = pts[i - 1], pts[i]
        return pts[:i] + [(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u)]

    def at(self, km, alt=False): return self.upto(km, alt)[-1]

def view_fn(view, w, h, cy_frac=0.5):
    lon, lat, s = view; cx, cy = lon, merc(lat)
    return lambda p: (w / 2 + (p[0] - cx) * s, h * cy_frac + (cy - p[1]) * s)

def lerp_view(a, b, u):
    """Zoom in log space so the move feels even."""
    return (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, math.exp(math.log(a[2]) + (math.log(b[2]) - math.log(a[2])) * u))

def thin(pts, minpx=1.5):
    out = [pts[0]]
    for p in pts[1:]:
        if abs(p[0] - out[-1][0]) + abs(p[1] - out[-1][1]) >= minpx: out.append(p)
    if out[-1] != pts[-1]: out.append(pts[-1])
    return out

def render_map(geo, w, h, view, lit=(), cy_frac=0.5, layers=(), labels=()):
    W2, H2 = w * SS, h * SS
    im = Image.new("RGB", (W2, H2), SEA); d = ImageDraw.Draw(im)
    lon, lat, s = view; P = view_fn((lon, lat, s * SS), W2, H2, cy_frac)
    for c in geo.countries:
        fill = ON_ROUTE if c["iso"] in lit else LAND
        for ring in c["prj"]:
            pts = [P(p) for p in ring]
            xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
            if max(xs) < 0 or min(xs) > W2 or max(ys) < 0 or min(ys) > H2: continue
            d.polygon(pts, fill=fill)
    for c in geo.countries:
        for ring in c["prj"]:
            pts = [P(p) for p in ring]
            xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
            if max(xs) < 0 or min(xs) > W2 or max(ys) < 0 or min(ys) > H2: continue
            d.line(pts + [pts[0]], fill=BORDER, width=2)
    for fn in layers: fn(d, P, SS)
    im = im.resize((w, h), Image.LANCZOS)
    return im

def polyline(d, pts, col, width, ss):
    if len(pts) < 2: return
    pts = thin(pts, 1.5 * ss)
    d.line(pts, fill=col, width=int(width * ss), joint="curve")
    r = width * ss / 2
    for x, y in (pts[0], pts[-1]): d.ellipse([x - r, y - r, x + r, y + r], fill=col)

def dashed(d, pts, col, width, ss, dash=18, gap=12):
    pts = thin(pts, 1.0 * ss); acc = 0.0; on = True; seg = [pts[0]]
    for a, b in zip(pts, pts[1:]):
        L = math.hypot(b[0] - a[0], b[1] - a[1]); pos = 0.0
        while pos < L:
            lim = (dash if on else gap) * ss - acc; step = min(lim, L - pos)
            pos += step; acc += step
            p = (a[0] + (b[0] - a[0]) * pos / L, a[1] + (b[1] - a[1]) * pos / L)
            if on: seg.append(p)
            if acc >= (dash if on else gap) * ss - 1e-6:
                if on and len(seg) > 1: d.line(seg, fill=col, width=int(width * ss))
                on = not on; acc = 0.0; seg = [p]
    if on and len(seg) > 1: d.line(seg, fill=col, width=int(width * ss))

def dot(d, x, y, r, col, ring=None, rw=0):
    if ring: d.ellipse([x - r - rw, y - r - rw, x + r + rw, y + r + rw], fill=ring)
    d.ellipse([x - r, y - r, x + r, y + r], fill=col)
