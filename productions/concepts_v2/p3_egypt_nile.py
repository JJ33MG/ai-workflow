"""Proof 3 (concept "Why Here": one map explains one surprising fact about where people live).
"112 million people live in Egypt. Almost all of them on this thin green line." 45-55 s Short, voice bf_emma, Mixkit 839.

Data (all public domain, nothing filmed): Natural Earth 10m countries, rivers + lake centrelines, populated places, 50m land
(github.com/nvkelso/natural-earth-vector); NOAA ETOPO1 10' relief (the copy productions/earthsim/geo.py keeps). Projection:
spherical Lambert azimuthal equal-area, so one pixel of the base map is exactly 1 km^2 and areas can be counted.

Facts (sources in docs/youtube-concepts-dec-2026-v2.md, section "Proof videos"):
- Egypt: 112,870,457 people (2025 est.), 1,001,450 km^2, desert climate; "approximately 95% of the population lives within
  20 km (12 mi) of the Nile River and its delta" (CIA World Factbook, factbook.json mirror, read 22 Dec 2026).
- Texas 695,662 km^2 (Wikipedia "Texas") -> Egypt is 1.44 Texas.
- Nile water: about 68% from the Ethiopian Highlands (Blue Nile + Atbarah), Wikipedia "Nile" citing Senay 2014.
- Measured here: the land within 20 km of the Nile, Lake Nasser's centreline and the two delta branches, as a share of
  Egypt's area on this map (printed by the script and saved in out/p3_egypt_nile_measure.json). The delta between the two
  branches is wider than 40 km near the sea, so this strip is a slightly narrow reading of "the Nile and its delta".
"""
import json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.append(os.path.join(os.path.dirname(HERE), "earthsim"))
from kit import W, H, OUT, font, ease, ramp, lerp, mixc, build  # noqa: E402
import geo  # noqa: E402  (projection, ETOPO relief, hillshade, Natural Earth files)

NAME = "p3_egypt_nile"
COUNTRIES = os.path.join(OUT, "data", "countries", "countries.geojson")
LON0, LAT0 = 31.0, 22.0
X0, X1, Y0, Y1 = -1100, 1100, -1900, 1700          # km; 1 px = 1 km
GW, GH = X1 - X0, Y1 - Y0
INK, MUTE, GREEN, BLUE, GOLD, RED = (250, 248, 240), (200, 196, 185), (90, 230, 110), (70, 160, 255), (255, 206, 84), (255, 90, 80)
SEA = (14, 38, 72)
POP, AREA, TEXAS, ETHIOPIA_SHARE = 112_870_457, 1_001_450, 695_662, 68
P = geo.Proj(LON0, LAT0)
# Blue Nile (Abay / El Bahr el Azraq), White Nile (El Bahr el Abyad / Bahr el Jebel), Atbara + Tekeze/Setit: Natural Earth names
TRIBUTARIES = ("Abay", "El Bahr el Azraq", "El Bahr el Abyad", "Bahr el Jebel", "Atbara", "Tekeze", "Setit", "Sobat")


def px(lon, lat):
    x, y = P.fwd(np.asarray(lon, float), np.asarray(lat, float))
    return x - X0, Y1 - y


def rings(geom):
    cs = geom["coordinates"]
    polys = cs if geom["type"] == "MultiPolygon" else [cs]
    return polys


def lines(geom):
    cs = geom["coordinates"]
    return cs if geom["type"] == "MultiLineString" else [cs]


def raster_polys(polys, keep=lambda ring: True):
    m = Image.new("L", (GW, GH), 0); d = ImageDraw.Draw(m)
    for poly in polys:
        for k, ring in enumerate(poly):
            a = np.asarray(ring); x, y = px(a[:, 0], a[:, 1])
            d.polygon(list(zip(x.tolist(), y.tolist())), fill=255 if k == 0 else 0)
    return np.asarray(m) > 127


def base():
    """Relief base map, masks and measurements (cached in out/p3_work)."""
    work = os.path.join(OUT, "p3_work"); os.makedirs(work, exist_ok=True)
    cache = os.path.join(work, "base.npz")
    if os.path.exists(cache):
        z = np.load(cache); return {k: z[k] for k in z.files}
    cj = json.load(open(COUNTRIES))
    egypt = next(f for f in cj["features"] if f["properties"]["ADMIN"] == "Egypt")
    eg = raster_polys(rings(egypt["geometry"]))
    others = np.zeros_like(eg)
    for f in cj["features"]:
        if f["properties"]["ADMIN"] != "Egypt": others |= raster_polys(rings(f["geometry"]))
    land = eg | others
    # borders
    bm = Image.new("L", (GW, GH), 0); bd = ImageDraw.Draw(bm)
    for f in cj["features"]:
        for poly in rings(f["geometry"]):
            a = np.asarray(poly[0]); x, y = px(a[:, 0], a[:, 1])
            pts = list(zip(x.tolist(), y.tolist()))
            if max(x) < -50 or min(x) > GW + 50 or max(y) < -50 or min(y) > GH + 50: continue
            bd.line(pts + [pts[0]], fill=255 if f["properties"]["ADMIN"] == "Egypt" else 120, width=4 if f["properties"]["ADMIN"] == "Egypt" else 2)
    borders = np.asarray(bm)
    # the Nile: main river (+ through Lake Nasser) and the two delta branches
    rj = geo.load_json("rivers")
    nile = Image.new("L", (GW, GH), 0); nd = ImageDraw.Draw(nile)
    strip = Image.new("L", (GW, GH), 0); sd = ImageDraw.Draw(strip)
    for f in rj["features"]:
        name = f["properties"].get("name")
        if name in TRIBUTARIES:                                      # drawn, not part of the 20 km strip
            for ln in lines(f["geometry"]):
                a = np.asarray(ln); x, y = px(a[:, 0], a[:, 1]); nd.line(list(zip(x.tolist(), y.tolist())), fill=255, width=4, joint="curve")
            continue
        if name not in ("Nile", "Rosetta Branch", "Damietta Branch"): continue
        for ln in lines(f["geometry"]):
            a = np.asarray(ln); x, y = px(a[:, 0], a[:, 1]); pts = list(zip(x.tolist(), y.tolist()))
            nd.line(pts, fill=255, width=5, joint="curve")
            sd.line(pts, fill=255, width=40, joint="curve")              # 20 km either side (1 px = 1 km)
            for q in pts: sd.ellipse([q[0] - 20, q[1] - 20, q[0] + 20, q[1] + 20], fill=255)
    nile = np.asarray(nile) > 127
    strip = (np.asarray(strip) > 127) & eg
    # relief
    yy, xx = np.mgrid[0:GH, 0:GW].astype(np.float32)
    lon, lat = P.inv(xx + X0 + 0.5, Y1 - yy - 0.5)
    elev = geo.sample_ll(geo.etopo(), 90.0, -1 / 6, 0.0, 1 / 6, np.mod(lon, 360), lat).astype(np.float32)
    hs = geo.hillshade(elev, 1.0, z=3.0).astype(np.float32)
    out = dict(eg=eg, others=others, land=land, borders=borders, nile=nile, strip=strip, hs=hs, elev=elev)
    np.savez_compressed(cache, **out)
    return out


B = None
LAYERS = {}


def layers():
    """RGB pictures of the base map: plain, with the green strip, and the strip alone as alpha."""
    global B
    if LAYERS: return LAYERS
    B = base()
    land, eg, hs, elev = B["land"], B["eg"], B["hs"], B["elev"]
    sand = np.array([214, 186, 140], np.float32); dark = np.array([150, 132, 104], np.float32)
    shade = (0.55 + 0.6 * hs)[..., None]
    img = np.where(eg[..., None], sand * shade, dark * shade * 0.85)
    hi = np.clip((elev - 1200) / 1800, 0, 1)[..., None]                      # highlands lighter/greener (Ethiopia)
    img = img * (1 - 0.35 * hi) + np.array([120, 140, 90], np.float32) * 0.35 * hi * shade
    sea = np.array(SEA, np.float32) * (0.85 + 0.15 * np.clip(-elev / 4000, 0, 1))[..., None]
    img = np.where(land[..., None], img, sea)
    b = B["borders"][..., None] / 255.0
    img = img * (1 - 0.7 * b) + np.array([255, 245, 220], np.float32) * 0.7 * b
    plain = img.copy()
    nl = B["nile"][..., None]
    plain = np.where(nl, np.array(BLUE, np.float32), plain)
    green = np.where(B["strip"][..., None], np.array([60, 200, 90], np.float32) * shade * 1.1, plain)
    green = np.where(nl, np.array(BLUE, np.float32), green)
    LAYERS["plain"] = Image.fromarray(np.clip(plain, 0, 255).astype(np.uint8))
    LAYERS["green"] = Image.fromarray(np.clip(green, 0, 255).astype(np.uint8))
    LAYERS["dim"] = Image.fromarray(np.clip(np.where(B["strip"][..., None], green, plain * 0.42), 0, 255).astype(np.uint8))
    return LAYERS


def measure():
    b = base() if B is None else B
    eg_km2 = int(b["eg"].sum()); strip_km2 = int(b["strip"].sum())
    tana = (37.3, 12.0); aswan = (32.90, 24.09)
    def gc(a, c):
        l1, p1, l2, p2 = map(math.radians, (a[0], a[1], c[0], c[1]))
        return 6371 * 2 * math.asin(math.sqrt(math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin((l2 - l1) / 2) ** 2))
    pl = geo.load_json("places")
    cities = {}
    for f in pl["features"]:
        p = f["properties"]
        if p.get("adm0name") == "Egypt" and p["name"] in ("Cairo", "Alexandria", "Giza", "Luxor", "Aswan", "Asyut"):
            lon, lat = f["geometry"]["coordinates"]; x, y = px(lon, lat)
            cities[p["name"]] = {"lon": lon, "lat": lat, "x": float(x), "y": float(y),
                                 "in_strip": bool(b["strip"][int(round(float(y))), int(round(float(x)))])}
    m = {"egypt_km2_on_map": eg_km2, "egypt_km2_factbook": AREA, "strip_km2": strip_km2,
         "strip_share": round(strip_km2 / eg_km2, 4), "tana_to_aswan_km": round(gc(tana, aswan)), "cities": cities}
    json.dump(m, open(os.path.join(OUT, f"{NAME}_measure.json"), "w"), indent=1)
    return m


M = measure()
SHARE = M["strip_share"] * 100
DIST = M["tana_to_aswan_km"]
ON_LINE = [c for c in ("Cairo", "Asyut", "Luxor", "Aswan") if M["cities"].get(c, {}).get("in_strip")]

BEATS = [
    {"key": "hook", "say": "A hundred and twelve million people live in Egypt. Almost all of them, on this thin green line.", "pause": 0.3},
    {"key": "size", "say": "Egypt is huge. A million square kilometres. Almost one and a half times Texas."},
    {"key": "share", "say": "But ninety-five percent of Egyptians live within twenty kilometres of the Nile and its delta."},
    {"key": "measure", "say": f"I measured that strip on the map. It's only about {round(SHARE)} percent of the country."},
    {"key": "desert", "say": "The rest is desert, where it hardly ever rains. So where does the water come from?"},
    {"key": "source", "say": f"Mostly from here. About two thirds of the Nile's water falls as rain on Ethiopia's highlands, more than {int(DIST // 100 * 100):,} kilometres away."},
    {"key": "cities", "say": "That's why the big cities sit right on the line. " + ", ".join(ON_LINE[:4]) + "."},
    {"key": "outro", "say": "Follow Why Here. One map, one answer.", "pause": 0.2, "tail": 0.9},
]

# camera: centre (km, map coords) and width shown (km)
CAM = {
    "egypt": (P.fwd(30.0, 26.6), 1250),
    "delta": (P.fwd(31.2, 30.4), 420),
    "south": (P.fwd(33.5, 17.0), 1500),
}


def cam_px(c):
    (x, y), wkm = c
    return x - X0, Y1 - y, wkm


def view(layer, c, alpha_layer=None, a=0.0):
    cx, cy, wkm = c
    hkm = wkm * H / W
    box = (int(cx - wkm / 2), int(cy - hkm / 2), int(cx + wkm / 2), int(cy + hkm / 2))
    im = LAYERS[layer].crop(box).resize((W, H), Image.BICUBIC)
    if alpha_layer and a > 0:
        im2 = LAYERS[alpha_layer].crop(box).resize((W, H), Image.BICUBIC)
        im = Image.blend(im, im2, a)
    return im, box


def to_screen(box, x, y):
    return (x - box[0]) / (box[2] - box[0]) * W, (y - box[1]) / (box[3] - box[1]) * H


def blend_cam(c1, c2, u):
    a, b = cam_px(c1), cam_px(c2)
    # zoom in log space so it feels even
    w = math.exp(lerp(math.log(a[2]), math.log(b[2]), u))
    return (lerp(a[0], b[0], u), lerp(a[1], b[1], u), w)


def card(d, lines_, y=210, col=INK):
    yy = y
    for i, (txt, size, c) in enumerate(lines_):
        if i: yy += lines_[i - 1][1] * 0.62 + size * 0.62 + 14
        d.text((W / 2, yy), txt, font=font("Black" if i == 0 else "Bold", size), fill=c or col, anchor="mm",
               stroke_width=6, stroke_fill=(10, 14, 20))


def city(d, box, name, show_name=True):
    c = M["cities"][name]; x, y = to_screen(box, c["x"], c["y"])
    d.ellipse([x - 13, y - 13, x + 13, y + 13], fill=INK, outline=(20, 20, 20), width=4)
    if show_name:
        d.text((x + 26, y), name, font=font("ExtraBold", 46), fill=INK, anchor="lm", stroke_width=6, stroke_fill=(10, 14, 20))


def draw(key, u, tl, t):
    layers()
    E, D_, S = cam_px(CAM["egypt"]), cam_px(CAM["delta"]), cam_px(CAM["south"])
    if key == "hook":
        c = blend_cam(CAM["egypt"], CAM["egypt"], 0)
        c = (c[0], c[1], c[2] * lerp(1.08, 1.0, ease(u)))
        im, box = view("plain", c, "green", ramp(tl, 2.6, 3.6))
        d = ImageDraw.Draw(im)
        card(d, [("112,000,000", 96, GOLD), ("people in Egypt", 50, INK)], 200)
    elif key == "size":
        im, box = view("plain", E)
        d = ImageDraw.Draw(im)
        card(d, [("1,001,450 km²", 92, INK), (f"{AREA / TEXAS:.2f}× Texas", 56, GOLD)], 200)
    elif key == "share":
        im, box = view("plain", E, "green", ramp(tl, 0.3, 1.5))
        d = ImageDraw.Draw(im)
        card(d, [("95%", 150, GREEN), ("live within 20 km of the Nile", 46, INK)], 220)
    elif key == "measure":
        a = ramp(tl, 0.4, 1.4)
        im, box = view("green", E, "dim", a)
        d = ImageDraw.Draw(im)
        card(d, [(f"{SHARE:.1f}%", 150, GREEN), ("of Egypt's land (measured)", 46, INK)], 220)
    elif key == "desert":
        im, box = view("green", E)
        d = ImageDraw.Draw(im)
        card(d, [("desert", 120, GOLD), ("almost no rain", 50, INK)], 220)
    elif key == "source":
        k = ramp(tl, 0.0, 2.2)
        cx, cy, w = blend_cam(CAM["egypt"], CAM["south"], k)
        im, box = view("plain", (cx, cy, w))
        d = ImageDraw.Draw(im)
        tx, ty = px(37.3, 12.0); ax, ay = px(32.9, 24.09)
        sx, sy = to_screen(box, float(tx), float(ty)); bx, by = to_screen(box, float(ax), float(ay))
        if tl > 1.6:
            r = 30 + 10 * math.sin(tl * 4)
            d.ellipse([sx - r, sy - r, sx + r, sy + r], outline=GOLD, width=8)
            d.text((sx - 50, sy), "Ethiopian Highlands", font=font("ExtraBold", 44), fill=INK, anchor="rm", stroke_width=6, stroke_fill=(10, 14, 20))
        if tl > 2.4:
            d.line([(sx, sy), (bx, by)], fill=GOLD, width=5)
            d.ellipse([bx - 12, by - 12, bx + 12, by + 12], fill=INK)
            d.text((bx - 24, by + 10), "Aswan, Egypt", font=font("ExtraBold", 44), fill=INK, anchor="rt", stroke_width=6, stroke_fill=(10, 14, 20))
        card(d, [(f"{ETHIOPIA_SHARE}%", 140, GOLD), ("of the Nile's water", 46, INK)], 220)
    elif key == "cities":
        k = ramp(tl, 0.0, 1.0)
        cx, cy, w = blend_cam(CAM["south"], CAM["egypt"], k)
        im, box = view("green", (cx, cy, w))
        d = ImageDraw.Draw(im)
        per = 2.6 / max(1, len(ON_LINE[:4]))
        for i, name in enumerate(ON_LINE[:4]):
            if tl > 1.0 + i * per * 0.8: city(d, box, name)
        card(d, [("on the line", 90, GREEN)], 210)
    else:  # outro
        im, box = view("green", E)
        im = Image.blend(im, Image.new("RGB", (W, H), (10, 14, 20)), 0.55 * ramp(tl, 0, 0.5))
        d = ImageDraw.Draw(im)
        a = ramp(tl, 0.1, 0.7)
        d.text((W / 2, 700), "WHY", font=font("Black", 190), fill=mixc((10, 14, 20), INK, a), anchor="mm")
        d.text((W / 2, 890), "HERE", font=font("Black", 190), fill=mixc((10, 14, 20), GREEN, a), anchor="mm")
        d.text((W / 2, 1040), "one map, one answer", font=font("Medium", 44), fill=mixc((10, 14, 20), MUTE, a), anchor="mm")
        if tl > 1.0:
            d.rounded_rectangle([W / 2 - 220, 1160, W / 2 + 220, 1260], radius=50, fill=(230, 33, 23))
            d.text((W / 2, 1210), "FOLLOW", font=font("ExtraBold", 54), fill=(255, 255, 255), anchor="mm")
    return im


if __name__ == "__main__":
    print(json.dumps({k: v for k, v in M.items() if k != "cities"}), ON_LINE)
    if "--measure" not in sys.argv:
        layers()
        build(NAME, BEATS, draw, voice="bf_emma", speed=1.0, music="839")
