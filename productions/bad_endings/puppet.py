"""Paper-puppet kit for History's Bad Endings: one still becomes layers that act (head, arm, jaw, eyes, props), without any AI video.
Everything works on the 1280x720 still; film.cam enlarges it. Layers are cached in /tmp/claude-0/be2/cache."""
import os, math, hashlib, functools
import numpy as np, cv2
from PIL import Image, ImageDraw
import film as F
C = "/tmp/claude-0/be2/cache/"; os.makedirs(C, exist_ok=True); INK = (20, 12, 18)
def pmask(*polys, blur=0):
    m = np.zeros((720, 1280), np.uint8)
    for p in polys: cv2.fillPoly(m, [np.array(p, np.int32)], 255, cv2.LINE_AA)
    return cv2.GaussianBlur(m, (0, 0), blur) if blur else m
def cut(n, poly, band=9, keep=(), drop=(), soft=.7):
    """Layer (RGBA float premultiplied, full canvas): grabCut finds the ink outline inside a band around a rough polygon."""
    k = C + hashlib.md5(repr((n, poly, band, keep, drop, soft)).encode()).hexdigest() + ".npy"
    im = F.img(n) if isinstance(n, str) else n
    if isinstance(n, str) and os.path.exists(k): a = np.load(k)
    else:
        m = pmask(poly); g = np.full((720, 1280), cv2.GC_BGD, np.uint8)
        if band:
            e = np.ones((2 * band + 1,) * 2, np.uint8); out = cv2.dilate(m, e); inn = cv2.erode(m, e); g[out > 127] = cv2.GC_PR_BGD; g[m > 127] = cv2.GC_PR_FGD; g[inn > 127] = cv2.GC_FGD
            for p in keep: g[pmask(p) > 127] = cv2.GC_FGD
            for p in drop: g[pmask(p) > 127] = cv2.GC_BGD
            x, y, w, h = cv2.boundingRect(out); x0, y0, x1, y1 = max(0, x - 30), max(0, y - 30), min(1280, x + w + 30), min(720, y + h + 30); s = g[y0:y1, x0:x1].copy()
            cv2.grabCut(im[y0:y1, x0:x1].copy(), s, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK); a = np.zeros((720, 1280), np.uint8); a[y0:y1, x0:x1] = np.where((s == 1) | (s == 3), 255, 0)
            a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); a = cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
            c, _ = cv2.findContours(a, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); a[:] = 0; cv2.drawContours(a, [q for q in c if cv2.contourArea(q) > 60], -1, 255, -1)
        else: a = m
        a = cv2.GaussianBlur(a, (0, 0), soft); np.save(k, a) if isinstance(n, str) else None
    al = a[..., None].astype(np.float32) / 255; return np.dstack([im * al, al * 255]).astype(np.float32)
def union(*L): return functools.reduce(np.maximum, [l[..., 3] for l in L])
def fill(im, m, noise=2.5, dil=21, shut=None):
    """Background plate: smooth push-pull fill of mask m (float or uint8 0..255), for backgrounds without much drawing."""
    m0 = cv2.dilate(m.astype(np.uint8), np.ones((dil, dil), np.uint8)) > 20; m = (m0 if shut is None else m0 | (shut > 100)).astype(np.float32); f = im.astype(np.float32); w = 1 - m; P = [(f * w[..., None], w)]
    while min(P[-1][1].shape) > 4: a, b = P[-1]; P.append((cv2.pyrDown(a), cv2.pyrDown(b)))
    o = P[-1][0] / (P[-1][1][..., None] + 1e-4)
    for a, b in P[-2::-1]: o = cv2.pyrUp(o, dstsize=(b.shape[1], b.shape[0])); b = np.clip(b, 0, 1)[..., None]; o = a + o * (1 - b)
    o += np.random.default_rng(2).normal(0, noise, m.shape)[..., None]; q = cv2.GaussianBlur(m0.astype(np.float32), (0, 0), 1.2)[..., None]; return (f * (1 - q) + o * q).clip(0, 255).astype(np.uint8)       # shut: pixels never used as a source
def grow(m, k): return cv2.dilate(m.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
def hfill(im, m, dil=17, w=60, soft=3):
    """Plate for drawn ground (map, planks, water, glass): every row goes on by mirroring its own left and right neighbours."""
    m = grow(m, dil) > 20; o = im.astype(np.float32); f = o.copy()
    for y in np.where(m.any(1))[0]:
        r = np.flatnonzero(np.diff(np.r_[0, m[y].astype(np.int8), 0])); 
        for a, b in zip(r[::2], r[1::2]):
            pa = r[1::2][list(r[::2]).index(a) - 1] if a != r[0] else 0; nb = list(r[::2]).index(b) if b in r[::2] else None; nx = [q for q in r[::2] if q > b]; wl = min(w, a - pa); wr = min(w, (nx[0] if nx else 1280) - b); n = b - a; x = np.arange(n); t = lambda k, W: np.where(k % (2 * W) < W, k % (2 * W), 2 * W - 1 - k % (2 * W))
            L = o[y, a - 1 - t(x, wl)] if wl > 3 else None; R = o[y, b + t(n - 1 - x, wr)] if wr > 3 else None; u = np.linspace(0, 1, n)[:, None]; u = np.clip((u - .3) / .4, 0, 1); u = u * u * (3 - 2 * u); f[y, a:b] = L * (1 - u) + R * u if L is not None and R is not None else L if R is None else R
    g = cv2.GaussianBlur(f, (0, 0), .9); q = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.3)[..., None]; return (o * (1 - q) + g * q).clip(0, 255).astype(np.uint8)
def telea(im, m, r=5): return cv2.inpaint(im, (cv2.dilate(m.astype(np.uint8), np.ones((7, 7))) > 20).astype(np.uint8) * 255, r, cv2.INPAINT_TELEA)
def mat(piv, rot=0., sx=1., sy=None, dx=0., dy=0., shear=0.):
    sy = sx if sy is None else sy; r = math.radians(rot); c, s = math.cos(r), math.sin(r); A = np.array([[c, -s], [s, c]]) @ np.array([[sx, shear], [0, sy]]); p = np.array(piv, float); t = p + (dx, dy) - A @ p; return np.column_stack([A, t])      # + = clockwise on screen
def chain(a, b): return (np.vstack([a, [0, 0, 1]]) @ np.vstack([b, [0, 0, 1]]))[:2]                      # b first, then a
def tint_shadow(q, k): q[..., :3] *= k; return q
def put(im, L, M=None, a=1.):
    """Composite a full-canvas layer, moved by matrix M."""
    if M is not None: L = cv2.warpAffine(L, M.astype(np.float32), (1280, 720), flags=cv2.INTER_LINEAR)
    al = L[..., 3:] / 255 * a; return (im * (1 - al) + L[..., :3] * a).clip(0, 255).astype(np.uint8)
def sway(im, box, amp, t, f=1.6, wl=90, up=0., fl=0.):
    """Painted smoke, fire or water starts to flow: rows inside box (cx, cy, rx, ry) wave, more the higher they are."""
    cx, cy, rx, ry = box; x0, x1, y0, y1 = max(0, int(cx - 1.4 * rx)), min(1280, int(cx + 1.4 * rx)), max(0, int(cy - 1.4 * ry)), min(720, int(cy + 1.4 * ry)); X, Y = F.XX[y0:y1, x0:x1], F.YY[y0:y1, x0:x1]; w = np.exp(-(((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2) ** 3) * amp
    mx = X + w * (np.sin(Y / wl * 6.28 + t * f * 6.28) + .5 * np.sin(Y / wl * 11 + X / wl * 5 + t * f * 9)); my = Y + w * up * np.sin(X / wl * 7 + Y / wl * 4 + t * f * 7); o = im.copy(); o[y0:y1, x0:x1] = cv2.remap(im, mx.astype(np.float32), my.astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT); return o
def draw(im, box, fn, S=4, blur=0):
    """fn(d, q) paints with PIL on a supersampled patch box=(x0,y0,x1,y1); q maps still coordinates."""
    x0, y0, x1, y1 = [int(v) for v in box]; p = Image.new("RGBA", ((x1 - x0) * S, (y1 - y0) * S)); d = ImageDraw.Draw(p); d.S = S; q = lambda P: [((x - x0) * S, (y - y0) * S) for x, y in P]; fn(d, q); p = p.resize((x1 - x0, y1 - y0), Image.LANCZOS)
    return F.over(im.copy(), np.array(p), (x0 + x1) / 2, (y0 + y1) / 2)
def ell(cx, cy, rx, ry, rot=0, n=40, a0=0, a1=360):
    r = math.radians(rot); return [(cx + rx * math.cos(u) * math.cos(r) - ry * math.sin(u) * math.sin(r), cy + rx * math.cos(u) * math.sin(r) + ry * math.sin(u) * math.cos(r)) for u in np.radians(np.linspace(a0, a1, n))]
def eye(im, cx, cy, rx, ry, px=0., py=0., pr=.36, lid=0., rot=0., skin=(120, 160, 205), iris=(40, 60, 92), low=0., lw=2.4, white=(236, 244, 246)):
    """A whole new eyeball over the painted one: pupil looks at (px, py) in -1..1, lid 0 open .. 1 closed. skin and iris BGR."""
    def f(d, q):
        S = d.S; E = ell(cx, cy, rx, ry, rot); m = Image.new("L", d.im.size); md = ImageDraw.Draw(m); md.polygon(q(E), fill=255); L = Image.new("RGBA", m.size, (*white[::-1], 255)); ld = ImageDraw.Draw(L); r = pr * min(rx, ry) * 1.25; X, Y = cx + px * (rx - r) * .92, cy + py * (ry - r) * .92
        ld.polygon(q(ell(X, Y, r, r)), fill=(*iris[::-1], 255), outline=INK); ld.polygon(q(ell(X, Y, r * .62, r * .62)), fill=INK); ld.polygon(q(ell(X - r * .3, Y - r * .35, r * .24, r * .24)), fill=(255, 255, 255))
        if lid > 0: y = cy - ry + 2 * ry * lid; ld.polygon(q([(cx - rx * 1.3, cy - ry * 1.4), (cx + rx * 1.3, cy - ry * 1.4), (cx + rx * 1.3, y), (cx, y + ry * .22 * min(1, 2 * lid)), (cx - rx * 1.3, y)]), fill=(*skin[::-1], 255)); ld.line(q([(cx - rx * 1.2, y), (cx, y + ry * .22 * min(1, 2 * lid)), (cx + rx * 1.2, y)]), fill=INK, width=int(lw * 1.2 * S), joint="curve")
        base = d._image; base.paste(L, (0, 0), m); d.line(q(E + E[:2]), fill=INK, width=int(lw * S), joint="curve")
    r = max(rx, ry) + 6; return draw(im, (cx - r, cy - r, cx + r, cy + r), f)
def mouth(im, cx, cy, w, h, rot=0., teeth=True, tongue=True, lw=3., sad=0.):
    """Open mouth of width w and height h; h < 3 gives a closed line (sad > 0 bends it down)."""
    r = max(w, h) * .75 + 8
    if h < 3:
        P = [(cx + u * w / 2, cy + sad * w * .16 * (u * u * 2 - 1)) for u in np.linspace(-1, 1, 15)]; return draw(im, (cx - r, cy - r, cx + r, cy + r), lambda d, q: d.line(q(P), fill=INK, width=int(lw * d.S), joint="curve"))
    def f(d, q):
        E = [(x, y if y > cy else cy + (y - cy) * .75) for x, y in ell(cx, cy, w / 2, h / 2, rot)]; m = Image.new("L", d._image.size); ImageDraw.Draw(m).polygon(q(E), fill=255); L = Image.new("RGBA", m.size, (58, 14, 26, 255)); ld = ImageDraw.Draw(L)
        if tongue: ld.polygon(q(ell(cx, cy + h * .42, w * .34, h * .28)), fill=(196, 84, 84, 255))
        if teeth: ld.polygon(q([(cx - w, cy - h), (cx + w, cy - h), (cx + w * .5, cy - h * .20), (cx, cy - h * .14), (cx - w * .5, cy - h * .20)]), fill=(250, 246, 232, 255)); ld.line(q([(cx + w * .5, cy - h * .20), (cx, cy - h * .14), (cx - w * .5, cy - h * .20)]), fill=INK, width=int(lw * .5 * d.S))
        d._image.paste(L, (0, 0), m); d.line(q(E + E[:2]), fill=INK, width=int(lw * d.S), joint="curve")
    return draw(im, (cx - r, cy - r, cx + r, cy + r), f)
def skin(im, polys, ref):
    """Paint over a painted feature with the skin around it; ref = skin colour BGR, so ink, beard and teeth never bleed in."""
    m = pmask(*polys); x, y, w, h = cv2.boundingRect(m); x0, y0, x1, y1 = max(0, x - 60), max(0, y - 60), min(1280, x + w + 60), min(720, y + h + 60); c = im[y0:y1, x0:x1].astype(np.float32); q = m[y0:y1, x0:x1]; r = np.float32(ref)
    ok = (np.abs(c - r).max(2) < 48) & (cv2.dilate(q, np.ones((5, 5), np.uint8)) < 20); ok = cv2.erode(ok.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(np.float32); n = cv2.GaussianBlur(ok, (0, 0), 16); f = (cv2.GaussianBlur(c * ok[..., None], (0, 0), 16) + r * .02) / (n[..., None] + .02)
    a = cv2.GaussianBlur(cv2.dilate(q, np.ones((5, 5), np.uint8)), (0, 0), 1.6)[..., None] / 255.; o = im.copy(); o[y0:y1, x0:x1] = c * (1 - a) + f * a; return o
@functools.lru_cache(None)
def drape():
    """A closed crimson curtain (1280x720), cut from the dinner still: its two halves mirrored to one full cloth."""
    c = F.img("j_dinner")[42:420, 300:512]; c = cv2.resize(c, (640, 720), interpolation=cv2.INTER_CUBIC); r = np.hstack([c, c[:, ::-1]]); cv2.line(r, (640, 0), (640, 720), INK, 5, cv2.LINE_AA); return r
def cloth(im, quad, dark=1., seam=True, t=0., mask=None):
    """Closed curtain hung in a four-corner window (tl, tr, br, bl)."""
    d = drape(); w, h = max(8, int(quad[1][0] - quad[0][0])), max(8, int(quad[3][1] - quad[0][1])); M = cv2.getPerspectiveTransform(np.float32([[0, 0], [1280, 0], [1280, 720], [0, 720]]), np.float32(quad)); o = cv2.warpPerspective(cv2.GaussianBlur(d, (0, 0), max(.1, 300 / w * .6)), M, (1280, 720), flags=cv2.INTER_AREA)
    m = pmask([tuple(p) for p in quad], blur=.6)[..., None] / 255.
    if mask is not None: m = m * mask[..., None]
    return (im * (1 - m) + np.clip(o * dark, 0, 255) * m).astype(np.uint8)
@functools.lru_cache(None)
def puff(seed):
    """Cartoon stink cloud with an ink edge."""
    S = 3; r = np.random.default_rng(seed); im = Image.new("RGBA", (220 * S, 200 * S)); d = ImageDraw.Draw(im); B = [(110 + 48 * math.cos(a) * r.uniform(.7, 1.1), 100 + 38 * math.sin(a) * r.uniform(.7, 1.1), r.uniform(26, 40)) for a in np.linspace(0, 6.28, 8)[:-1]] + [(110, 100, 46)]
    for k, c in ((4, (44, 70, 44, 235)), (0, (128, 170, 112, 235))): [d.ellipse([(x - q - k) * S, (y - q - k) * S, (x + q + k) * S, (y + q + k) * S], fill=c) for x, y, q in B]
    for x, y, q in B[1:5]: d.ellipse([(x - q * .72 - 6) * S, (y - q * .72 - 8) * S, (x + q * .5 - 6) * S, (y + q * .4 - 8) * S], fill=(172, 204, 140, 235))
    return np.array(im.resize((220, 200), Image.LANCZOS))
def smoke(im, t, src, n=7, life=2.2, size=.8, drift=(60, -170), seed=0, a=.92):
    for i in range(n):
        u = ((t / life + i / n) % 1); k = int(t / life + i / n); r = np.random.default_rng(seed * 100 + i * 7 + k); x = src[0] + r.uniform(-1, 1) * src[2] + drift[0] * u * r.uniform(.5, 1.4) + 14 * math.sin(t * 2.5 + i); y = src[1] + drift[1] * u; al = min(1, u * 16) * (1 - F.ease(F.seg(u, .72, 1))) * a
        sp = F.turn(puff((i + k + seed) % 6), 25 * math.sin(i + t * .8), size * (.25 + .95 * u) * r.uniform(.8, 1.2)); im = F.over(im, sp, x, y, al)
    return im
def flame(im, t, x, y, r, k=.35):
    """Living candle or torch: glow breathes, flame licks."""
    f = math.sin(t * 13 + x) * math.sin(t * 7.3 + y); R = int(r * 5); x0, x1, y0, y1 = max(0, x - R), min(1280, x + R), max(0, y - R), min(720, y + R); g = np.exp(-(((F.XX[y0:y1, x0:x1] - x) / (r * 2.6)) ** 2 + ((F.YY[y0:y1, x0:x1] - y) / (r * 2.6)) ** 2)); im = im.copy(); im[y0:y1, x0:x1] = np.clip(im[y0:y1, x0:x1] * (1 + k * f * g)[..., None], 0, 255); return sway(im, (x, y - r * .3, r * .55, r), r * .10, t, 2.6, r * 1.6, .5)
