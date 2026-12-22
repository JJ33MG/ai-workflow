"""Terra Run picture: the real map, the people as glowing dots, towns, events, a side panel with live numbers.

Everything drawn comes from a finished Run (frames per year, towns per year, stats, log) and the World grids.
A video is a list of shots; each shot maps its own time t (0..1) to a sim year, a camera and overlays.
"""
import math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONT = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"
_fonts = {}


def font(weight, size, mono=False):
    k = (weight, size, mono)
    if k not in _fonts: _fonts[k] = ImageFont.truetype(MONO if mono else FONT.format(weight), int(size))
    return _fonts[k]


INK = (236, 238, 240); DIM = (150, 160, 170); AMBER = (255, 196, 92); RED = (240, 80, 70); CYAN = (90, 220, 235)
PANEL_BG = (11, 15, 22); BROWN = (190, 120, 50); GREEN = (120, 210, 120)
GLOW_STOPS = [(0.0, (225, 100, 25)), (0.45, (245, 145, 45)), (0.75, (255, 185, 80)), (1.0, (255, 215, 140))]


def ease(t): return t * t * (3 - 2 * t)


def lerp(a, b, t): return a + (b - a) * t


def fmt(n):
    n = float(n)
    if n >= 1e6: return f"{n / 1e6:.1f} million" if n < 1e7 else f"{n / 1e6:.0f} million"
    return f"{int(round(n)):,}"


def short(n):
    n = float(n)
    if n >= 1e6: return f"{n / 1e6:.1f}M"
    if n >= 1e3: return f"{n / 1e3:.0f}k"
    return f"{int(n)}"


def _ramp(v, stops):
    xs = np.array([s[0] for s in stops]); cs = np.array([s[1] for s in stops], float)
    return np.stack([np.interp(v, xs, cs[:, k]) for k in range(3)], -1)


def stipple(h, w, seed=7, blur=1.3):
    """A fixed 'people' texture: soft blobs a few pixels wide (blurred noise, equalised to 0..255), so low density
    shows as scattered dots and high density fills in. Smooth on purpose: pixel noise flickers and bloats the video."""
    from scipy.ndimage import gaussian_filter
    rng = np.random.default_rng(seed)
    n = gaussian_filter(rng.random((h, w)).astype(np.float32), blur)
    r = np.empty(n.size, np.float32); r[np.argsort(n, axis=None)] = np.linspace(0, 255, n.size)
    return r.reshape(h, w).astype(np.uint8)


class Painter:
    def __init__(self, world, data, map_size=(1350, 1080)):
        """data: dict with frames (Y x H x W float32), towns (per year list of (id, i, j, pop)), stats, log."""
        self.w = world; self.d = data
        self.base = world.base_map()                       # 2160 x 2700 x 3
        self.BH, self.BW = self.base.shape[:2]
        self.MW, self.MH = map_size
        self.sx = self.BW / world.W; self.sy = self.BH / world.H    # base px per sim cell
        self.noise = stipple(self.BH, self.BW)
        self.base_img = Image.fromarray(self.base); self.noise_img = Image.fromarray(self.noise)
        self.frames = data["frames"]; self.nyears = len(self.frames) - 1

    # ---- camera --------------------------------------------------------------------------------------------------------
    def crop_box(self, cam):
        """cam = (cx, cy, zoom) in base pixels; zoom 1 = whole map. Returns (x0, y0, x1, y1) in base pixels."""
        cx, cy, z = cam
        w1 = min(self.BW, self.BH * self.MW / self.MH); h1 = w1 * self.MH / self.MW
        w, h = w1 / z, h1 / z
        cx = min(max(cx, w / 2), self.BW - w / 2); cy = min(max(cy, h / 2), self.BH - h / 2)
        return cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2

    def to_screen(self, box, bx, by):
        x0, y0, x1, y1 = box
        return (bx - x0) / (x1 - x0) * self.MW, (by - y0) / (y1 - y0) * self.MH

    def cell_px(self, i, j):
        return (j + 0.5) * self.sx, (i + 0.5) * self.sy

    def lonlat_px(self, lon, lat):
        x, y = self.w.basefr.to_px(lon, lat)
        return float(x), float(y)

    # ---- layers ---------------------------------------------------------------------------------------------------------
    def pop_at(self, year):
        y0 = int(math.floor(min(max(year, 0), self.nyears))); y1 = min(y0 + 1, self.nyears); f = min(max(year, 0), self.nyears) - y0
        return self.frames[y0] * (1 - f) + self.frames[y1] * f

    def map_layer(self, year, cam, pop_alpha=1.0, field=None, field_alpha=0.0):
        box = self.crop_box(cam)
        img = self.base_img.resize((self.MW, self.MH), Image.BILINEAR, box=box)
        arr = np.asarray(img, float)
        if field is not None and field_alpha > 0:
            arr = self._blend_field(arr, field, box, field_alpha)
        if pop_alpha > 0:
            P = self.pop_at(year)
            bx = (box[0] / self.sx, box[1] / self.sy, box[2] / self.sx, box[3] / self.sy)
            f = Image.fromarray(P.astype(np.float32), "F").resize((self.MW, self.MH), Image.BILINEAR, box=bx)
            dens = np.asarray(f) / 400.0
            v = np.maximum(np.clip((np.log10(np.maximum(dens, 1e-6)) + 1.3) / 2.6, 0, 1), 0.35) * (dens > 0.02)
            nz = np.asarray(self.noise_img.resize((self.MW, self.MH), Image.BILINEAR, box=box), float) / 255
            lit = np.clip((0.10 + 0.80 * v - nz) * 5, 0, 1)
            a = (0.35 + 0.30 * v) * lit * pop_alpha * (v > 0)
            col = _ramp(v, GLOW_STOPS)
            arr = arr * (1 - a[..., None]) + col * a[..., None]
            # soft halo
            halo = np.asarray(Image.fromarray((v * 255 * pop_alpha).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6)), float) / 255
            arr = arr + np.array([40, 22, 6]) * halo[..., None] * 0.5
        return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)), box

    def _blend_field(self, arr, field, box, alpha):
        """field: sim-grid array 0..1 shown in green (e.g. how many people a cell can feed)."""
        bx = (box[0] / self.sx, box[1] / self.sy, box[2] / self.sx, box[3] / self.sy)
        f = np.asarray(Image.fromarray(field.astype(np.float32), "F").resize((self.MW, self.MH), Image.BILINEAR, box=bx))
        f = np.clip(f, 0, 1)
        col = _ramp(f, [(0, (40, 40, 40)), (0.3, (70, 120, 60)), (0.7, (110, 190, 90)), (1.0, (170, 240, 130))])
        a = alpha * (0.25 + 0.6 * f) * (f > 0.01)
        return arr * (1 - a[..., None]) + col * a[..., None]

    # ---- overlays ---------------------------------------------------------------------------------------------------------
    def towns_at(self, year):
        y = int(round(min(max(year, 0), self.nyears)))
        return self.d["towns"][y]

    def draw_towns(self, d, box, year, label_top=0, min_pop=None, zoom=1.0, rank_of=None):
        min_pop = min_pop if min_pop is not None else (2000 if zoom >= 2.5 else 10000 if zoom >= 1.6 else 30000)
        towns = [t for t in self.towns_at(year) if t[3] >= min_pop]
        towns.sort(key=lambda t: -t[3])
        for k, (tid, i, j, pop) in enumerate(reversed(towns)):
            x, y = self.to_screen(box, *self.cell_px(i, j))
            if not (-20 < x < self.MW + 20 and -20 < y < self.MH + 20): continue
            r = (2.0 + 1.5 * math.sqrt(pop / 10000)) * min(1.35, zoom ** 0.25) * self.MW / 1350
            d.ellipse([x - r - 2, y - r - 2, x + r + 2, y + r + 2], fill=(15, 15, 18, 230))
            d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 250, 235))
        for k, (tid, i, j, pop) in reversed(list(enumerate(towns[:label_top]))):
            # the biggest towns as numbered amber discs (compact: no labels to collide)
            x, y = self.to_screen(box, *self.cell_px(i, j))
            if not (0 < x < self.MW and 0 < y < self.MH): continue
            r = 17 * self.MW / 1350
            d.ellipse([x - r - 2, y - r - 2, x + r + 2, y + r + 2], fill=(15, 15, 18, 240))
            d.ellipse([x - r, y - r, x + r, y + r], fill=AMBER + (255,))
            d.text((x, y + 1), str(k + 1), font=font("Bold", int(r * 1.15)), fill=(15, 15, 18), anchor="mm")

    def tag(self, d, x, y, txt, size=26, fill=INK, bg=(8, 10, 14), anchor="lm", weight="SemiBold", alpha=1.0):
        f = font(weight, size)
        w = d.textlength(txt, font=f)
        if anchor == "lm": x0 = x
        elif anchor == "rm": x0 = x - w - 16
        else: x0 = x - w / 2 - 8
        x0 = min(max(x0, 6), self.MW - w - 22)
        y0 = min(max(y - size * 0.75, 6), self.MH - size * 1.5 - 6)
        d.rounded_rectangle([x0, y0, x0 + w + 16, y0 + size * 1.5], radius=6, fill=bg + (int(210 * alpha),))
        d.text((x0 + 8, y0 + size * 0.75), txt, font=f, fill=fill + (int(255 * alpha),), anchor="lm")

    def ring(self, d, x, y, r, col, width=3, alpha=1.0):
        d.ellipse([x - r, y - r, x + r, y + r], outline=col + (int(255 * alpha),), width=width)

    def droughts(self, d, box, year):
        stats = self.d["stats"][int(round(min(max(year, 0), self.nyears)))]
        for (i, j, rc) in stats.get("droughts") or []:
            x, y = self.to_screen(box, *self.cell_px(i, j))
            r = rc * self.sx * self.MW / (box[2] - box[0])
            d.ellipse([x - r, y - r, x + r, y + r], fill=(70, 30, 10, 120))
            n = max(24, int(r / 6))
            for k in range(0, n, 2):     # dashed edge
                a0, a1 = 360 * k / n, 360 * (k + 1) / n
                d.arc([x - r, y - r, x + r, y + r], a0, a1, fill=(255, 150, 70, 235), width=4)
            if r > 30: self.tag(d, x, y, "DROUGHT", fill=(255, 170, 90), size=max(20, min(32, int(r / 6))), anchor="mm", weight="Bold")

    # ---- the side panel ------------------------------------------------------------------------------------------------
    def panel(self, img, year, x0=1350, events=None, highlight=None):
        d = ImageDraw.Draw(img, "RGBA")
        W, H = img.size
        d.rectangle([x0, 0, W, H], fill=PANEL_BG)
        d.line([x0, 0, x0, H], fill=(40, 48, 60), width=2)
        L = x0 + 44
        d.text((L, 46), "TERRA RUN", font=font("Bold", 24, mono=True), fill=DIM, anchor="lm")
        d.text((W - 40, 46), "SIMULATION", font=font("Bold", 22, mono=True), fill=AMBER, anchor="rm")
        st = self.d["stats"][int(min(max(round(year), 0), self.nyears))]
        d.text((L, 112), "YEAR", font=font("SemiBold", 26), fill=DIM, anchor="lm")
        d.text((L - 4, 186), f"{int(year):,}", font=font("ExtraBold", 104), fill=INK, anchor="lm")
        d.text((L, 272), "PEOPLE", font=font("SemiBold", 26), fill=DIM, anchor="lm")
        tot = self._interp_stat(year, "total")
        d.text((L - 2, 326), f"{int(tot):,}", font=font("Bold", 62), fill=AMBER, anchor="lm")
        rows = [("Settled land", f"{self._interp_stat(year, 'settled_km2') / 1e6:.2f} M km²" if self._interp_stat(year, 'settled_km2') >= 1e5 else f"{int(self._interp_stat(year, 'settled_km2')):,} km²"),
                ("Towns 1,000+", f"{st['towns']}"), ("Cities 100,000+", f"{st['cities']}"),
                ("Largest town", short(st["largest"]) if st["largest"] else "—")]
        for k, (a, b) in enumerate(rows):
            y = 410 + k * 50
            hl = highlight == a
            d.text((L, y), a, font=font("Medium", 30), fill=INK if hl else DIM, anchor="lm")
            d.text((W - 44, y), b, font=font("Bold", 32), fill=AMBER if hl else INK, anchor="rm")
        self.chart(d, L, 640, W - 44 - L, 190, year)
        # event ticker
        evs = events if events is not None else [e for e in self.d["log"] if e["year"] <= year and e["kind"] in TICKER_KINDS][-3:]
        d.text((L, 900), "LOG", font=font("Bold", 22, mono=True), fill=DIM, anchor="lm")
        for k, e in enumerate(reversed(evs)):
            y = 945 + k * 44
            a = 255 if k == 0 else 150
            d.text((L, y), f"{e['year']:>3}", font=font("Bold", 24, mono=True), fill=AMBER[:3] + (a,), anchor="lm")
            d.text((L + 68, y), ticker_text(e)[:30], font=font("Medium", 26), fill=INK[:3] + (a,), anchor="lm")
        return img

    def _interp_stat(self, year, key):
        y = min(max(year, 0), self.nyears); y0 = int(math.floor(y)); y1 = min(y0 + 1, self.nyears); f = y - y0
        return self.d["stats"][y0][key] * (1 - f) + self.d["stats"][y1][key] * f

    def chart(self, d, x, y, w, h, year):
        d.text((x, y - 24), "PEOPLE OVER TIME (log scale)", font=font("Bold", 20, mono=True), fill=DIM, anchor="lm")
        tots = np.array([s["total"] for s in self.d["stats"]], float)
        N = self.nyears
        lo, hi = 3.0, 8.0
        for e in (3, 4, 5, 6, 7, 8):
            yy = y + h - (e - lo) / (hi - lo) * h
            d.line([x, yy, x + w, yy], fill=(40, 48, 60), width=1)
            d.text((x + w, yy - 12), {3: "1k", 4: "10k", 5: "100k", 6: "1M", 7: "10M", 8: "100M"}[e], font=font("Medium", 18), fill=(110, 120, 130), anchor="rm")
        n = int(min(max(year, 0), N))
        if n >= 1:
            xs = x + np.arange(n + 1) / N * w
            ys = y + h - (np.log10(np.maximum(tots[:n + 1], 1)) - lo) / (hi - lo) * h
            d.line(list(zip(xs, ys)), fill=AMBER, width=3)
            d.ellipse([xs[-1] - 5, ys[-1] - 5, xs[-1] + 5, ys[-1] + 5], fill=AMBER)
        d.text((x, y + h + 18), "0", font=font("Medium", 18), fill=(110, 120, 130), anchor="lm")
        d.text((x + w, y + h + 18), f"{N}", font=font("Medium", 18), fill=(110, 120, 130), anchor="rm")


TICKER_KINDS = {"landing", "first_town", "reach", "population", "town_size", "plague_big", "drought_big", "new_leader"}


def ticker_text(e):
    t = e["text"]
    t = t.replace("Pioneers reach the ", "Reached ").replace(" River", "")
    t = t.replace(" people land on the coast", " land")
    return t


def caption_bar(img, text, y=None, size=40, max_w=None):
    """Large readable lower caption over the map (used for title cards and the rules)."""
    d = ImageDraw.Draw(img, "RGBA")
    f = font("Bold", size)
    max_w = max_w or 1250
    words = text.split(); lines, cur = [], ""
    for wd in words:
        t = (cur + " " + wd).strip()
        if d.textlength(t, font=f) > max_w and cur: lines.append(cur); cur = wd
        else: cur = t
    if cur: lines.append(cur)
    lh = size * 1.3; H = lh * len(lines) + 30
    y = y if y is not None else 1080 - H - 40
    W = max(d.textlength(l, font=f) for l in lines) + 60
    x0 = 675 - W / 2
    d.rounded_rectangle([x0, y, x0 + W, y + H], radius=14, fill=(6, 8, 12, 215))
    for k, l in enumerate(lines):
        d.text((675, y + 15 + lh * (k + 0.5)), l, font=f, fill=INK, anchor="mm")
    return img
