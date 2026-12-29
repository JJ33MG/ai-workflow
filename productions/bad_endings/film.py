"""History's Bad Endings, proof 1: cuts the acted shots to the voice, adds the locally animated ones (dead emperor with
fly, years on the pier, night procession, clay soldier with fish, dessert king), name cards, camera, light and grain.
  run.sh film.py            full film -> /tmp/claude-0/be/pic.mp4      run.sh film.py still 3.2 10 ...   test frames"""
import sys, json, math, subprocess, functools
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter
cv2.setNumThreads(2)
W, H, FPS = 1920, 1080, 30; D = "/tmp/claude-0/be/"
VO = json.load(open(D + "vo/vo.json")); K = {l["key"]: l for l in VO["lines"]}
s = lambda k: K[k]["start"]; e = lambda k: K[k]["end"]
cl = lambda x, a=0., b=1.: max(a, min(b, x)); ease = lambda x: cl(x) ** 2 * (3 - 2 * cl(x)); seg = lambda t, a, b: cl((t - a) / (b - a))
back = lambda x: 1 + 2.4 * (cl(x) - 1) ** 3 + 1.4 * (cl(x) - 1) ** 2
FN = "/home/user/ai-workflow/productions/bb_pilots/fonts/Fraunces-600.ttf"; BB = "/usr/share/fonts/opentype/bebas-neue/BebasNeue-Bold.otf"

@functools.lru_cache(3)
def clip(n):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{D}vid/{n}.mp4", "-map", "0:v:0", "-f", "rawvideo", "-pix_fmt", "bgr24", "-"], capture_output=True).stdout
    f = np.frombuffer(r, np.uint8); return f[:len(f) // (1280 * 720 * 3) * 1280 * 720 * 3].reshape(-1, 720, 1280, 3)
@functools.lru_cache(None)
def img(n): return cv2.resize(cv2.imread(n if "/" in n else f"{D}img/{n}.jpg"), (1280, 720))
def vf(n, t): f = clip(n); return f[int(cl(t * 24, 0, len(f) - 1))]
def cam(im, z=1., cx=640., cy=360., rot=0.):
    """Crop of a 1280x720 picture around (cx, cy) at zoom z -> 1920x1080, never outside the picture, lightly sharpened."""
    hw, hh = 640 / z, 360 / z; cx = cl(cx, hw, 1280 - hw); cy = cl(cy, hh, 720 - hh); k = 1.5 * z
    M = np.float32([[k, 0, W / 2 - k * cx], [0, k, H / 2 - k * cy]])
    if rot: M = (cv2.getRotationMatrix2D((W / 2, H / 2), rot, 1 + abs(rot) * .012) @ np.vstack([M, [0, 0, 1]])).astype(np.float32)
    o = cv2.warpAffine(im, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    return cv2.addWeighted(o, 1.45, cv2.GaussianBlur(o, (0, 0), 1.8), -.45, 0)
YY, XX = np.mgrid[0:720, 0:1280].astype(np.float32)
def warp(im, moves):
    """moves: (cx, cy, rx, ry, dx, dy[, scale_y]) soft local shifts: a region follows (dx, dy); scale_y < 1 squeezes it."""
    mx, my = XX.copy(), YY.copy()
    for cx, cy, rx, ry, dx, dy, *sy in moves:
        g = np.exp(-(((XX - cx) / rx) ** 2 + ((YY - cy) / ry) ** 2) ** 2); mx -= g * dx; my -= g * dy
        if sy: my += g * (YY - cy) * (1 / sy[0] - 1)
    return cv2.remap(im, mx, my, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
def over(im, sp, x, y, a=1.):
    """Sprite (RGBA numpy, straight alpha) centred at x, y."""
    h, w = sp.shape[:2]; x0, y0 = int(round(x - w / 2)), int(round(y - h / 2)); X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(im.shape[1], x0 + w), min(im.shape[0], y0 + h)
    if X1 <= X0 or Y1 <= Y0: return im
    q = sp[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]; al = q[..., 3:].astype(np.float32) / 255 * a; r = im[Y0:Y1, X0:X1]; im = im.copy() if not im.flags.writeable else im
    im[Y0:Y1, X0:X1] = (r * (1 - al) + q[..., 2::-1] * al).astype(np.uint8); return im
def turn(sp, deg, k=1.):
    p = Image.fromarray(sp); p = p.resize((max(2, int(p.width * k)), max(2, int(p.height * k))), Image.LANCZOS); return np.array(p.rotate(deg, Image.BICUBIC, expand=True))
def bez(p, n=24):
    """Closed Catmull-Rom curve through p."""
    o = []; m = len(p)
    for i in range(m):
        a, b, c, d = (np.array(p[(i + j - 1) % m], float) for j in range(4))
        for u in np.linspace(0, 1, n, endpoint=False): o.append(tuple(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3)))
    return o
@functools.lru_cache(None)
def fish():
    S = 2; im = Image.new("RGBA", (900 * S, 420 * S)); d = ImageDraw.Draw(im); q = lambda P: [(x * S, y * S) for x, y in P]; INK = (14, 12, 24, 255); w = 9 * S
    body = bez([(60, 215), (190, 120), (400, 95), (610, 165), (720, 205), (610, 262), (400, 320), (190, 300)]); tail = [(690, 205), (850, 90), (815, 205), (860, 330)]
    for P, c in ((tail, (92, 126, 150, 255)), (bez([(330, 115), (430, 40), (520, 120)]), (72, 104, 132, 255)), (bez([(380, 310), (440, 385), (500, 292)]), (72, 104, 132, 255))): d.polygon(q(P), fill=c); d.line(q(P + P[:1]), fill=INK, width=w, joint="curve")
    m = Image.new("L", im.size); ImageDraw.Draw(m).polygon(q(body), fill=255); g = np.linspace(0, 1, im.height)[:, None, None]; g = np.clip((g - .25) / .5, 0, 1)
    col = (np.array([78, 116, 146]) * (1 - g) + np.array([222, 232, 232]) * g).repeat(im.width, 1); layer = Image.fromarray(np.dstack([col, np.full(col.shape[:2], 255)]).astype(np.uint8), "RGBA"); im.paste(layer, (0, 0), m)
    d = ImageDraw.Draw(im); d.line(q(body + body[:2]), fill=INK, width=w, joint="curve")
    d.arc((165 * S, 125 * S, 285 * S, 300 * S), -75, 75, fill=INK, width=6 * S)
    for x, y, l in ((340, 165, 70), (440, 160, 80), (540, 185, 60), (380, 205, 60), (490, 215, 60)): d.line(q([(x, y), (x + l, y + 7)]), fill=(48, 74, 100, 255), width=6 * S)
    d.ellipse([125 * S, 165 * S, 185 * S, 225 * S], fill=(250, 246, 226, 255), outline=INK, width=6 * S)
    for a in (0, 1): d.line(q([(140, 180 + a * 30), (170, 210 - a * 30)]), fill=INK, width=6 * S)          # x-eye: a cartoon dead fish
    d.line(q([(68, 222), (105, 238), (125, 232)]), fill=INK, width=6 * S); d.line(q([(230, 128), (400, 112), (560, 150)]), fill=(255, 205, 120, 200), width=5 * S)
    return np.array(im.resize((900, 420), Image.LANCZOS))
@functools.lru_cache(None)
def fly(up):
    """A drawn housefly: striped body, red eyes, see-through wings up or down."""
    S = 3; im = Image.new("RGBA", (200 * S, 160 * S)); I = (16, 12, 24, 255)
    for sx in (-1, 1):
        w = Image.new("RGBA", im.size); d = ImageDraw.Draw(w); d.ellipse([(100 - 24) * S, 6 * S, (100 + 24) * S, 82 * S], fill=(232, 236, 244, 175), outline=I, width=3 * S); d.line([(100 * S, 80 * S), (100 * S, 22 * S)], fill=(120, 116, 136, 220), width=2 * S)
        im = Image.alpha_composite(im, w.rotate(-sx * (38 if up else 82), Image.BICUBIC, center=(100 * S, 82 * S)))
    d = ImageDraw.Draw(im)
    for x in (-1, 1):
        for y in (86, 98, 110): d.line([(100 * S, y * S), ((100 + x * 34) * S, (y + 8) * S), ((100 + x * 40) * S, (y + 24) * S)], fill=I, width=3 * S)
    d.ellipse([76 * S, 74 * S, 124 * S, 142 * S], fill=(44, 40, 66, 255), outline=I, width=4 * S); [d.line([(82 * S, y * S), (118 * S, y * S)], fill=(98, 94, 128, 255), width=3 * S) for y in (106, 118, 129)]
    d.ellipse([82 * S, 52 * S, 118 * S, 84 * S], fill=(30, 26, 44, 255), outline=I, width=3 * S)
    for x in (85, 101): d.ellipse([x * S, 53 * S, (x + 15) * S, 71 * S], fill=(196, 44, 52, 255), outline=I, width=2 * S)
    return np.array(im.resize((200, 160), Image.LANCZOS))
def flies(im, t, n, box, size=.3, seed=1):
    for i in range(n):
        a, b = 1.7 + .5 * ((i * 7 + seed) % 5), 2.3 + .4 * ((i * 3 + seed) % 4); x = box[0] + box[2] * (.5 + .5 * math.sin(a * t + i * 2.1)); y = box[1] + box[3] * (.5 + .5 * math.sin(b * t * 1.3 + i * 1.3)) + 6 * math.sin(t * 31 + i)
        im = over(im, turn(fly(int(t * 30 + i) % 2), 20 * math.sin(a * t + i), size * (.8 + .1 * (i % 4))), x, y)
    return im
def grade(im, night): 
    if night <= 0: return im
    f = im.astype(np.float32); g = f.mean(2, keepdims=True); n = (f * .35 + g * .65) * np.array([.80, .46, .42], np.float32); return np.clip(f * (1 - night) + n * night, 0, 255).astype(np.uint8)
def stamp(im, t, big, small, side="l", t1=2.6, y=905):
    """Name card: a burgundy ribbon with gold edge that slides in and leaves."""
    u = ease(seg(t, .15, .5)) * (1 - ease(seg(t, t1, t1 + .3)))
    if u <= 0: return im
    sp = card(big, small); w = sp.shape[1]; x = -w / 2 + u * (w + 0) if side == "l" else W + w / 2 - u * w; return over(im, sp, x, y)
@functools.lru_cache(None)
def card(big, small):
    f1, f2 = ImageFont.truetype(BB, 118), ImageFont.truetype(FN, 44); w = int(max(f1.getlength(big), f2.getlength(small))) + 170; im = Image.new("RGBA", (w, 230)); d = ImageDraw.Draw(im)
    d.polygon([(0, 14), (w - 14, 14), (w - 60, 115), (w - 14, 216), (0, 216)], fill=(56, 14, 38, 245)); d.line([(0, 14), (w - 14, 14), (w - 60, 115), (w - 14, 216), (0, 216)], fill=(226, 170, 72, 255), width=7, joint="curve")
    d.text((80, 24), big, font=f1, fill=(250, 226, 170)); d.text((82, 144), small, font=f2, fill=(240, 214, 196)); return np.array(im)
# ------------------------------------------------------------------ shots: f(t, dur) -> 1920x1080 BGR
def a(t, d): im = cam(vf("a", t * 2.2 / d), 1.0 + .10 * ease(t / d), 700, 380); return flies(im, t, 7, (120, 260, 900, 330), .32)
@functools.lru_cache(None)
def drape():
    c = cv2.imread(D + "fr/j_last.png")[4:425, 296:712]; return cv2.resize(c, (1280, 720), interpolation=cv2.INTER_CUBIC)
@functools.lru_cache(None)
def pale():
    """The dead emperor: the warm half of his face goes as grey-blue as the shaded half."""
    im = img("b_inside").astype(np.float32); B, G, R = im[..., 0], im[..., 1], im[..., 2]; m = ((R > 150) & (R - B > 38) & (R - B < 116) & (((XX - 688) / 102) ** 2 + ((YY - 265) / 112) ** 2 < 1) & (R - G > 18) & (XX > 585) & (XX < 785) & (YY > 170) & (YY < 372) & (G > 95)).astype(np.float32)
    m = cv2.GaussianBlur(cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5))), (0, 0), 1.2)[..., None] * .8; y = im.mean(2, keepdims=True); return (im * (1 - m) + y * np.array([1.06, .98, .80]) * m).clip(0, 255).astype(np.uint8)
def b(t, d):
    im = pale(); j = math.sin(t * 7.5) * 1.6 + 2.4 * math.exp(-((t - .95) * 9) ** 2); nod = 9 * math.sin(t * 2.2) + 3 * j
    im = warp(im, [(690, 200, 330, 230, nod * .8, abs(nod) * .35 + j), (500, 160, 70, 110, -nod * .6, 0), (880, 250, 80, 90, -nod * .7, 0), (640, 520, 420, 260, 0, j)]).copy()
    # the fly lands on his nose, and he does not care
    u = ease(seg(t, .55, 1.25)); X = 1010 - 332 * u + (1 - u) * 60 * math.sin(t * 13); Y = 90 + 172 * u + (1 - u) * 40 * math.sin(t * 17); w = seg(t, 1.6, 2.6)
    im = over(im, turn(fly(int(t * 30) % 2 if u < 1 or 1.62 < t < 2.5 else 1), 14 * math.sin(t * 5), .40), X + nod * .8 - 14 * w, Y + j - 46 * w)
    o = ease(seg(t, .05, .6)); z = 1.02 + .42 * ease(seg(t, .5, d)); r = cam(im, z, 670, 275 + 40 * (1 - ease(t / d)))
    if o < 1:                                                       # curtains part
        cc = cam(drape()); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); f = np.maximum(.06, 1 - o); wv = 26 * o * np.sin(yy / 130 + t * 9) + 60 * o * (yy / H) ** 2   # they bunch up while they slide
        gap = 960 * o + wv * (o > 0); L = 960 - gap; R_ = 960 + gap; sx = np.where(xx < L, xx / np.maximum(L, 1) * 955, np.where(xx > R_, 965 + (xx - R_) / np.maximum(W - R_, 1) * 955, -1)).astype(np.float32)
        q = cv2.remap(cc, sx, yy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE); m = (sx >= 0)[..., None]; edge = ((np.abs(xx - L) < 5) | (np.abs(xx - R_) < 5))[..., None]; r = np.where(edge, np.uint8([24, 12, 16]), np.where(m, q, r))
    return r
def a_gag(t, d): return flies(cam(vf("a", 2.02 + t * 1.0 / d), 1.75 + .08 * t, 985, 265), t, 4, (100, 150, 800, 400), .55, 3)
def c(t, d): h = seg(t, 1.42, 1.5) * math.exp(-max(0, t - 1.45) * 6); im = cam(vf("c", t * 3 / d), 1.03 + .05 * ease(t / d), 640 + 5 * h * math.sin(t * 90), 372 + 7 * h * math.sin(t * 70)); return stamp(im, t, "QIN SHI HUANG", "First Emperor of China, 221 BC", t1=d - .45, y=175)
def m_mirror(t, d): u = ease(seg(t, .1, d * .8)); return cam(vf("d", t * 3 / d), 1.0 + .22 * u, 640 + 160 * u, 360 - 40 * u, rot=1.2 * u)
def ships(t, d): return cam(vf("e", t * 3.05 / d), 1.02)
@functools.lru_cache(None)
def pier():
    im = cv2.imread(D + "fr/e_last.png").astype(np.float32); o = im.copy(); L, R = 540, 830; x = np.arange(L, R)
    tile = lambda k, w: np.where(k % (2 * w) < w, k % (2 * w), 2 * w - 1 - k % (2 * w)); left = im[:, L - 1 - tile(x - L, 125)]; right = im[:, R + tile(R - 1 - x, 120)]
    m = np.linspace(0, 1, R - L)[None, :, None]; m = m * m * (3 - 2 * m); low = cl_arr((YY[:, L:R] - 520) / 30)[..., None]; m = m * (1 - low) + low; f = left * (1 - m) + right * m
    f += np.random.default_rng(1).normal(0, 2, f.shape[:2])[..., None]; al = np.ones((720, R - L), np.float32); al[:125] = 0; al[125:150] = np.linspace(0, 1, 25)[:, None]
    al *= cl_arr(((530 + (XX[:, L:R] - 395) * (160 / 475)) - 5 - YY[:, L:R]) / 6) * np.minimum(1, np.minimum((np.arange(R - L) + 1) / 28, (R - L - np.arange(R - L)) / 8))[None]
    o[:, L:R] = im[:, L:R] * (1 - al[..., None]) + f * al[..., None]; return o.clip(0, 255).astype(np.uint8)
def cl_arr(x): return np.clip(x, 0, 1)
@functools.lru_cache(None)
def gull(open_):
    S = 4; im = Image.new("RGBA", (150 * S, 120 * S)); d = ImageDraw.Draw(im); q = lambda P: [(x * S, y * S) for x, y in P]; I = (16, 12, 24, 255)
    for P, cc in ((bez([(28, 70), (60, 52), (98, 48), (112, 66), (92, 88), (56, 90)]), (246, 240, 230, 255)), (bez([(96, 60), (98, 34), (116, 26), (128, 38), (118, 62)]), (250, 246, 238, 255)), (bez([(12, 76), (52, 58), (88, 62), (60, 80)]), (150, 158, 176, 255))): d.polygon(q(P), fill=cc); d.line(q(P + P[:1]), fill=I, width=3 * S)
    B = [(126, 36), (146, 40), (126, 46)] if not open_ else [(124, 34), (146, 28), (128, 42), (146, 50), (124, 46)]; d.polygon(q(B), fill=(240, 160, 40, 255)); d.line(q(B + B[:1]), fill=I, width=2 * S); d.ellipse([115 * S, 35 * S, 121 * S, 41 * S], fill=I)
    for x in (70, 82): d.line(q([(x, 88), (x + 2, 108), (x + 9, 109)]), fill=(200, 120, 30, 255), width=3 * S)
    return np.array(im.resize((150, 120), Image.LANCZOS))
def wait(t, d):
    """The pier, year after year: sun, moon, sun, moon; his beard grows, a cobweb appears, a gull moves in."""
    T0 = 1.9; u = seg(t, 0, T0); im = pier().copy(); g = ease(u)
    S = 3; ov = Image.new("RGBA", (420 * S, 560 * S)); dr = ImageDraw.Draw(ov); L = 25 + 235 * g; sw = 7 * math.sin(t * 2.4)   # local frame offset (0, 160)
    top = 325 - 160; P = [(330, top - 48), (362, top - 48), (369 + sw * .2, top + .22 * L), (364 + sw * .6, top + .55 * L), (356 + sw, top + .84 * L), (351 + sw * 1.8, top + L + 30), (344 + sw, top + .8 * L), (331 + sw * .6, top + .5 * L), (325 + sw * .2, top + .2 * L)]; Pb = bez(P, 12)
    if u > .02:
        dr.polygon([(x * S, y * S) for x, y in Pb], fill=(16, 13, 24, 255))
        for i in range(5): dr.line([(x_ * S, y_ * S) for x_, y_ in ((337 + i * 6 + (sw * u_ - (i - 2) * 3.2 * u_ + 9 * u_ + 4 * math.sin(u_ * 5 + i)), top - 20 + (L + 26) * u_) for u_ in np.linspace(0, .93, 14))], fill=(92, 82, 106, 255), width=S, joint='curve')
    if g > .35:
        a_ = int(210 * seg(g, .35, .9)); c0 = (78, 318 - 160)                                      # cobweb: lamp post to crown
        rays = [(122, 172 - 160), (150, 190 - 160), (188, 226 - 160), (204, 262 - 160)]
        for r in rays: dr.line([(c0[0] * S, c0[1] * S), (r[0] * S, r[1] * S)], fill=(244, 238, 226, a_), width=2 * S // 2)
        for k in (.35, .55, .75, .92): dr.line([((c0[0] + (r[0] - c0[0]) * k) * S, (c0[1] + (r[1] - c0[1]) * k + 4) * S) for r in rays], fill=(244, 238, 226, a_), width=S, joint="curve")
    im = over(im, np.array(ov.resize((420, 560), Image.LANCZOS)), 210, 440)
    ph = seg(t, 0, T0) * 3; n = .5 - .5 * math.cos(ph * 2 * math.pi) if ph < 3 else 0
    fl = seg(t, 1.25, 1.75); gx, gy = 700 - 455 * ease(fl), 40 + 33 * ease(fl) - 60 * math.sin(fl * math.pi) * .4
    if fl > 0: im = over(im, gull(2.15 < t < 2.5 or 2.7 < t < 3.0), gx, gy + (3 * abs(math.sin(t * 14)) if fl < 1 else 0))
    im = im.copy(); sh = (np.sin(YY * .35 + t * 5 + XX * .02) > .86) & (YY > 400) & (XX > 880) & (YY < 700); im[sh] = np.minimum(255, im[sh].astype(int) + 22).astype(np.uint8)
    return cam(grade(im, n * .95), 1.02 + .22 * ease(seg(t, 1.6, d)), 640 - 260 * ease(seg(t, 1.6, d)), 360 - 60 * ease(seg(t, 1.6, d)))
def brew(t, d): return cam(vf("f", t * 1.9 / d), 1.03 + .03 * t, 640, 350)
def pills(t, d):
    im = cam(vf("f", 1.75 + t * 1.25 / d), 1.5 + .55 * ease(t / d), 700, 330 + 250 * ease(seg(t, .15, d * .7)))
    return im
def swallow(t, d):
    c0 = 1.0; F = s("g2") - s("g1") - .12
    if t < c0: return cam(vf("g", t * .92 / c0), 1.04 + .06 * t, 640, 360)
    if t < F: u = t - c0; gulp = math.exp(-((u - .25) * 9) ** 2); return cam(warp(vf("g", 1.78 + u * .62 / (F - c0)), [(640, 420, 170, 90, 0, 16 * gulp)]), 1.42, 640, 285 + 10 * gulp)
    u = t - F; q = seg(u, .75, 1.1); return cam(vf("g", 2.42 + u * 1.0), 1.42 + .25 * ease(seg(u, .1, 1.5)), 640 + q * 5 * math.sin(t * 60), 290 + q * 4 * math.sin(t * 47), rot=1.5 * q * math.sin(t * 38) * .5)
def dies(t, d): im = cam(vf("h", t * 3.05 / d), 1.03 + .16 * ease(t / d), 640, 330 + 20 * math.sin(t * 7) * .15, rot=.5 * math.sin(t * 2.4)); return stamp(im, t, "SUMMER, 210 BC", "Far from home", t1=d - .55)
def peek(t, d): im = cam(vf("i", t * 3.05 / (d - .25)), 1.0 + .16 * ease(seg(t, 0, 1.2)) - .16 * ease(seg(t, d - 1.2, d - .5)), 760, 300); return im
def dinner(t, d): return cam(vf("j", t * 3.05 / d), 1.03 + .04 * t / d, 700, 350)
def stink(t, d): im = cam(vf("k", t * .85 / d), 1.80 + .1 * t / d, 285, 225); g = np.zeros_like(im); g[:] = (40, 120, 70); return flies(cv2.addWeighted(im, 1 - .14 * seg(t, 0, d), g, .14 * seg(t, 0, d), 0), t, 9, (150, 120, 1500, 760), .5, 2)
def cart(t, d): return flies(cam(vf("k", .3 + t * 2.75 / d), 1.05 + .10 * ease(t / d), 860, 385), t, 6, (900, 520, 700, 250), .34, 5)
def ask(t, d): return flies(cam(vf("l", t * 3.05 / d), 1.10 + .30 * ease(seg(t, .5, d)), 660 - 20 * ease(t / d), 300), t, 5, (1300, 380, 500, 300), .34, 4)
def night(t, d):
    """Two months on the road: the procession rolls on, day and night flicker past."""
    im = vf("a", (t * 1.15) % 2.95)[:, :900]; im = cv2.copyMakeBorder(im, 0, 0, 0, 380, cv2.BORDER_REFLECT); ph = t / d * 3.5; n = .5 - .5 * math.cos(ph * 2 * math.pi)
    b_ = 5 * abs(math.sin(t * 9)); r = cam(grade(im, n), 1.5, 440 + 14 * t, 330 + b_); return stamp(r, t, "TWO MONTHS", "on the road", t1=d - .4)
@functools.lru_cache(None)
def lid():
    S = 4; m = Image.new("RGBA", (72 * S, 34 * S)); d = ImageDraw.Draw(m); c = img("m_clay")[392:398, 676:690].reshape(-1, 3).mean(0)[::-1]; d.ellipse([3 * S, 4 * S, 69 * S, 31 * S], fill=(*[int(v) for v in c], 255)); m = m.filter(ImageFilter.GaussianBlur(1.6 * S)); d = ImageDraw.Draw(m)
    d.line([(x * S, y * S) for x, y in [(8, 14), (20, 21), (36, 24), (52, 22), (65, 15)]], fill=(20, 14, 22, 255), width=4 * S, joint="curve"); return np.array(m.resize((72, 34), Image.LANCZOS))
def clay(t, d):
    hit = s("m2") - s("m1") + 0; T1 = clay.hit; wk = math.exp(-((t - (T1 - .75)) * 7) ** 2); k = max(0, t - T1); sq = math.exp(-k * 7) * math.cos(k * 26) if t >= T1 else 0
    # flickering lamps, eyes slide towards us, a wink; then the fish
    im = img("m_clay"); f = 1 + .10 * math.sin(t * 11) * math.sin(t * 5.3); q = im.astype(np.float32); lamp = np.exp(-((XX - 170) / 260) ** 2 - ((YY - 190) / 200) ** 2) + np.exp(-((XX - 970) / 240) ** 2 - ((YY - 190) / 180) ** 2); q *= (1 + (f - 1) * (.35 + 1.2 * lamp))[..., None]; im = np.clip(q, 0, 255).astype(np.uint8)
    im = warp(im, [(690, 350, 46, 14, 0, 6 * wk), (735, 300, 190, 130, 0, 12 * sq)]).copy()
    if wk > .35: im = over(im, lid(), 689, 372)
    z = 1.05 + .55 * ease(seg(t, 0, T1 * .8)); cx, cy = 690, 300; r = cam(im, z, cx, cy)
    if t > T1 - .28:
        X, Y = W / 2 + 1.5 * z * (733 - max(cx, 640 / z)), H / 2 + 1.5 * z * (226 - max(cy, 360 / z)); u = seg(t, T1 - .28, T1); y = -260 + (Y + 260) * u * u; fl = turn(fish(), 40 * (1 - u) - 7 + 5 * sq, .62); fl = cv2.resize(fl, (int(fl.shape[1] * (1 + .16 * sq)), max(2, int(fl.shape[0] * (1 - .28 * sq))))); r = over(r, fl, X + 6, y + 26 * sq * .4)
    return r
clay.hit = 99
@functools.lru_cache(None)
def feast():
    """The king without his bun hand, and the bun hand (with cuff) on its own."""
    im = img("n_king"); m = np.zeros((720, 1280), np.uint8); P = [(464, 338), (474, 311), (505, 292), (520, 288), (552, 288), (582, 301), (605, 331), (607, 360), (593, 389), (562, 394), (560, 412), (545, 432), (532, 455), (505, 474), (470, 492), (472, 512), (440, 545), (412, 552), (398, 535), (376, 520), (366, 500), (356, 470), (354, 440), (372, 400), (398, 392), (418, 372), (448, 352)]
    cv2.fillPoly(m, [np.array(P, np.int32)], 255, cv2.LINE_AA); sp = np.dstack([im[..., ::-1], cv2.GaussianBlur(m, (0, 0), .8)])
    hole = cv2.dilate(m, np.ones((9, 9))); hole[:, 612:] = 0; q = cv2.inpaint(im, hole, 5, cv2.INPAINT_TELEA)
    # the sleeve behind the cuff: plain coat blue with inked folds, no smear
    lay = q.copy(); lay[:] = (104, 66, 24); [cv2.polylines(lay, [np.array(l, np.int32)], False, c, w, cv2.LINE_AA) for l, c, w in (([(352, 440), (392, 462), (470, 470)], (26, 14, 14), 5), ([(360, 505), (400, 500), (462, 486)], (26, 14, 14), 4), ([(368, 470), (420, 482)], (150, 104, 44), 5), ([(392, 530), (430, 512), (480, 500)], (150, 104, 44), 4), ([(376, 550), (424, 548), (470, 520), (500, 490)], (26, 14, 14), 6))]
    r = np.zeros_like(hole); cv2.fillPoly(r, [np.array([(344, 425), (520, 425), (520, 500), (478, 520), (436, 556), (376, 552), (352, 500)], np.int32)], 255); r = cv2.GaussianBlur(cv2.bitwise_and(r, hole), (0, 0), 1.2)[..., None] / 255.; return (q * (1 - r) + lay * r).astype(np.uint8), sp
def dessert(t, d):
    base, sp = feast(); u = back(seg(t, .2, .85)) if t > .2 else 0; ch = seg(t, 1.0, 1.1) * math.sin((t - 1.0) * 15); down = 0
    im = warp(base, [(655, 200, 250, 200, -34 * u + 3 * math.sin(t * 3), 20 * u + 4 * ch), (655, 300, 150, 60, 0, 6 * ch), (600, 180, 34, 24, 0, 0, 1 + .18 * u), (683, 178, 34, 24, 0, 0, 1 + .18 * u)]).copy()
    im = over(im, turn(sp, -5 * u), 640 + 62 * u, 360 - 58 * u + 5 * ch)
    r = cam(im, 1.04 + .16 * ease(t / d), 640, 320); rng = np.random.default_rng(4)
    if t > .95:                                                   # sugar and crumbs fly
        for i in range(34): v = rng.uniform(-420, 420); w_ = rng.uniform(-520, -80); k = t - .95; x = 960 + v * k; y = 440 + w_ * k + 1100 * k * k; 0 < y < H and cv2.circle(r, (int(x), int(y)), int(rng.uniform(3, 8)), (225, 240, 250) if i % 3 else (80, 140, 205), -1, cv2.LINE_AA)
    bl = ease(seg(t, d - .35, d)); return (r * (1 - bl)).astype(np.uint8) if bl else r
CUT = [(0, a), (e("a1") + .05, b), (s("a3") - .10, a_gag), (s("c1") - .12, c), (s("d1") - .12, m_mirror), (s("e1") - .12, ships), (s("e2") - .15, wait), (s("f1") - .12, brew), (s("f2") - .05, pills), (s("g1") - .12, swallow),
       (s("h1") - .15, dies), (s("i1") - .12, peek), (s("j1") - .12, dinner), (s("k1") - .12, stink), (s("k2") - .12, cart), (s("l1") - .12, ask), (s("m1") - .12, night), (s("m2") - .12, clay), (s("n1") - .10, dessert)]
TOTAL = e("n1") + .6; ENDS = [x[0] for x in CUT[1:]] + [TOTAL]; clay.hit = e("m2") - (s("m2") - .12) + .08
@functools.lru_cache(None)
def look():
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); v = 1 - .25 * np.clip(((x / W - .5) ** 2 * 2.2 + (y / H - .5) ** 2 * 2.2) ** 1.1 * 1.5, 0, 1); r = np.random.default_rng(3)
    g = [cv2.GaussianBlur(r.normal(0, 1, (H // 2 + 60, W // 2 + 60)).astype(np.float32), (0, 0), .8) for _ in range(5)]; return v[..., None], [cv2.resize(q, (W + 120, H + 120))[:H, :W, None] * 5.5 for q in g]
def frame(i):
    t = i / FPS; j = max(k for k in range(len(CUT)) if CUT[k][0] <= t + 1e-6); t0, f = CUT[j]; im = f(t - t0, ENDS[j] - t0); v, g = look(); o = im.astype(np.float32) * v + g[i // 2 % 5]
    fl = math.exp(-(t - t0) * 14) if f in (cart, c) else 0
    return np.clip(o + 40 * fl, 0, 255).astype(np.uint8)
if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "still":
        for x in sys.argv[2:]: cv2.imwrite(f"{D}st_{float(x):05.2f}.jpg", cv2.resize(frame(int(float(x) * FPS)), (960, 540), interpolation=cv2.INTER_AREA))
        sys.exit()
    n = round(TOTAL * FPS); i0 = round(float(sys.argv[2]) * FPS) if len(sys.argv) > 2 else 0; p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-maxrate", "9M", "-bufsize", "16M", "-threads", "2", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", D + ("pic2.mp4" if i0 else "pic.mp4")], stdin=subprocess.PIPE)
    for i in range(i0, n): p.stdin.write(frame(i).tobytes()); i % 150 or print(i, n, flush=True)
    p.stdin.close(); print("done", p.wait(), n / FPS)
