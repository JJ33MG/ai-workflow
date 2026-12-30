# Thumbnails that show all four rulers (Jarne, 30 Dec: "de thumbnail moet duidelijk maken over wat het gaat"). No new AI pictures:
# only the face sheets of the library. Run in the episode's work folder: python3 thumb4.py
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
import kit as K
W, H = 1280, 720
X = {"Q": [308, 692, 1080], "B": [325, 688, 1052], "C": [348, 712, 1072], "W": [340, 700, 1055]}   # rough centres on the sheets
def cut(k, col, row):
    """One head from a sheet: everything joined to the pale grey sheet goes, the drawn outline stays."""
    im = cv2.imread(f"img/{k}-FACE.jpg"); h, w = im.shape[:2]
    m = np.zeros((h + 2, w + 2), np.uint8); cv2.floodFill(im.copy(), m, (3, 3), 0, (9,) * 3, (9,) * 3, 4 | (255 << 8) | cv2.FLOODFILL_MASK_ONLY | cv2.FLOODFILL_FIXED_RANGE)
    fg = (m[1:-1, 1:-1] == 0).astype(np.uint8); fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, st, cen = cv2.connectedComponentsWithStats(fg)
    big = sorted([i for i in range(1, n) if st[i, 4] > 15000], key=lambda i: (cen[i][1] > h / 2, cen[i][0]))
    i = big[row * 3 + col]; x, y, ww, hh = st[i, :4]; a = (lab[y:y+hh, x:x+ww] == i).astype(np.uint8) * 255
    a = cv2.GaussianBlur(cv2.erode(a, np.ones((3, 3), np.uint8)), (3, 3), 0)
    return Image.fromarray(np.dstack([im[y:y+hh, x:x+ww, ::-1], a]))
def big(p, w):
    q = p.resize((w, round(p.height * w / p.width)), Image.LANCZOS); a = np.array(q).astype(np.float32); s = cv2.GaussianBlur(a[..., :3], (0, 0), 1.6)
    a[..., :3] = np.clip(a[..., :3] * 1.7 - s * .7, 0, 255); return Image.fromarray(a.astype(np.uint8))
def glow(im, p, x, y, col=(255, 255, 255), r=9):
    a = np.pad(np.array(p)[..., 3], 40); g = cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*r+1,) * 2)); g = cv2.GaussianBlur(g, (3, 3), 0)
    im.paste(Image.new("RGB", (g.shape[1], g.shape[0]), col), (x - 40, y - 40), Image.fromarray(g)); im.paste(p, (x, y), p)
def rays(w, h, c1, c2, cx, cy, n=11):
    yy, xx = np.mgrid[0:h, 0:w]; t = np.arctan2(yy - cy, xx - cx); s = (np.sin(t * n) > 0)[..., None]; d = np.hypot(xx - cx, yy - cy)[..., None] / max(w, h)
    return Image.fromarray(np.clip(np.where(s, np.array(c1), np.array(c2)) * (1.12 - .55 * d), 0, 255).astype(np.uint8))
def text(im, t, cx, cy, size, col=(255, 214, 40), sw=16, rot=0):
    L = Image.new("RGBA", im.size); d = ImageDraw.Draw(L); d.text((cx, cy), t, font=ImageFont.truetype(K.BB, size), fill=col, stroke_width=sw, stroke_fill=(14, 6, 16), anchor="mm")
    if rot: L = L.rotate(rot, center=(cx, cy), resample=Image.BICUBIC)
    im.paste(L, (0, 0), L)
BG = {"Q": ((150, 28, 34), (118, 18, 28)), "B": ((30, 112, 168), (20, 88, 140)), "C": ((112, 52, 140), (88, 36, 116)), "W": ((206, 122, 30), (176, 96, 20))}
def panels(face, y0, wd):
    im = Image.new("RGB", (W, H), (14, 6, 16)); sl = 34
    for i, k in enumerate("QBCW"):
        x0 = i * 320; m = Image.new("L", (W, H)); ImageDraw.Draw(m).polygon([(x0 + (sl if i else -50), 0), (x0 + 320 + (sl if i < 3 else 50), 0), (x0 + 320 - (sl if i < 3 else -50), H), (x0 - (sl if i else 50), H)], fill=255)
        P = Image.new("RGB", (W, H)); P.paste(rays(420, H, *BG[k], 210, 400), (x0 - 50, 0)); p = big(cut(k, *face[k]), wd[k]); glow(P, p, x0 + 160 - p.width // 2, y0 - p.height // 2); im.paste(P, (0, 0), m)
    d = ImageDraw.Draw(im)
    for i in (1, 2, 3): d.line([(i * 320 + sl, 0), (i * 320 - sl, H)], fill=(255, 255, 255), width=9)
    return im
SICK = {k: (2, 1) for k in "QBCW"}; SHOCK = {k: (2, 0) for k in "QBCW"}
D = panels(SHOCK, 470, {"Q": 392, "B": 352, "C": 372, "W": 372}); text(D, "WORST ENDING?", 640, 118, 212)
E = Image.new("RGB", (W, H)); E.paste(rays(W, H, (58, 30, 66), (44, 20, 52), 640, 400, 16))
def coffin(im, cx, cy, w, h):
    q = [(-.30, -.5), (.30, -.5), (.5, -.2), (.34, .5), (-.34, .5), (-.5, -.2)]; d = ImageDraw.Draw(im)
    for f, c in ((1.0, (20, 8, 12)), (.955, (150, 88, 44)), (.83, (20, 8, 12)), (.79, (66, 26, 44))): d.polygon([(cx + x * w * f, cy + y * h * (1 - (1 - f) * w / h)) for x, y in q], fill=c)
for i, k in enumerate("QBCW"):
    cx = 166 + i * 316; coffin(E, cx, 470, 316, 560); p = big(cut(k, *SICK[k]), {"Q": 300, "B": 262, "C": 268, "W": 290}[k]); glow(E, p, cx - p.width // 2, 440 - p.height // 2, r=5)
text(E, "WORST ENDING?", 640, 92, 178)
F = Image.new("RGB", (W, H))
for i, k in enumerate("QBCW"):
    x, y = (i % 2) * 640, (i // 2) * 360; T = rays(640, 360, *BG[k], 320, 200); p = big(cut(k, *SHOCK[k]), {"Q": 420, "B": 350, "C": 360, "W": 380}[k]); glow(T, p, (150 if i % 2 == 0 else 490) - 0 + (40 if i % 2 == 0 else -40) - p.width // 2, 26); F.paste(T, (x, y))
d = ImageDraw.Draw(F); d.line([(640, 0), (640, H)], fill=(255,) * 3, width=10); d.line([(0, 360), (W, 360)], fill=(255,) * 3, width=10)
text(F, "WORST", 640, 262, 230); text(F, "ENDING?", 640, 462, 190, (255, 255, 255))
g = Image.new("RGB", (1340, 420), (24, 24, 24))
for i, (n, im) in enumerate((("D", D), ("E", E), ("F", F))):
    im.save(f"thumb_{n}.jpg", quality=93); g.paste(im.resize((432, 243), Image.LANCZOS), (12 + i * 442, 20)); g.paste(im.resize((168, 94), Image.LANCZOS), (12 + i * 442, 296))
g.save("thumbs_four.jpg", quality=94)
