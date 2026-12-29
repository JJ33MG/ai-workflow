"""Layers for "31 tabs" (episode 1): the Jamnik photo cut in sky / church+hill, and the live page's parts.
   python prep.py <work>   (work holds clips/jamnik_rg.jpg and cap/*.png)"""
import sys, os
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
import numpy as np
w = sys.argv[1]; A = os.path.join(w, "assets"); os.makedirs(A, exist_ok=True)
im = Image.open(f"{w}/clips/jamnik_rg.jpg").convert("RGB")
a = np.asarray(im).astype(float) / 255
a = np.where(a < .5, a ** .6 * .5 ** .4, a)                       # shadows opened, highlights as they are
im = ImageEnhance.Color(Image.fromarray((a * 255).clip(0, 255).astype("uint8"))).enhance(1.2)
S = 3
m = Image.new("L", (im.width * S, im.height * S), 0); d = ImageDraw.Draw(m)
church = [(471, 218), (459, 315), (442, 372), (420, 425), (390, 470), (339, 518), (347, 536), (334, 866), (290, 904), (319, 918), (316, 1002), (301, 1008), (314, 1022), (314, 1090),
          (650, 1090), (650, 970), (680, 958), (556, 846), (558, 578), (568, 572), (540, 522), (512, 460), (497, 400), (477, 316)]
hill = [(0, 1132), (40, 1098), (68, 1086), (68, 990), (82, 990), (74, 1084), (224, 1060), (232, 1034), (300, 1030), (314, 1050), (650, 1060), (650, 1080), (682, 1086), (682, 1067), (720, 1067), (720, 1100), (768, 1108),
        (772, 1124), (836, 1132), (845, 1090), (868, 1060), (862, 1040), (915, 1000), (905, 965), (850, 965), (880, 945), (832, 908), (890, 915), (882, 872), (915, 885), (903, 835), (960, 782), (960, 1283), (0, 1283)]
for p in (church, hill): d.polygon([(x * S, y * S) for x, y in p], fill=255)
for r in ((469, 146, 476, 222), (454, 168, 494, 175), (456, 181, 492, 187), (456, 194, 490, 200), (466, 146, 482, 160)): d.rectangle([v * S for v in r], fill=255)
m = m.resize(im.size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(.7))
fg = im.copy(); fg.putalpha(m)
# the sky and mountains behind: the church's place filled by spreading the sky around it
k = np.asarray(m.filter(ImageFilter.MaxFilter(9))).astype(float) / 255; k = 1 - (k > .02)
b = np.asarray(im).astype(float); num, den = np.zeros_like(b), np.zeros(b.shape[:2])
def box(x, r):
    for ax in (0, 1):
        c = np.cumsum(np.pad(x, [(r + 1, r) if i == ax else (0, 0) for i in range(2)], mode="constant"), axis=ax)
        x = (np.take(c, range(2 * r + 1, c.shape[ax]), ax) - np.take(c, range(0, c.shape[ax] - 2 * r - 1), ax)) / (2 * r + 1)
    return x
for r in (8, 24, 60, 140):
    n = np.stack([box(b[..., c] * k, r) for c in range(3)], -1)
    dd = box(k * 1.0, r)
    miss = (den < .02); num[miss], den[miss] = n[miss], dd[miss]
fill = num / np.maximum(den, 1e-4)[..., None]
bg = Image.fromarray((np.where(k[..., None] > 0, b, fill)).clip(0, 255).astype("uint8"))
f = 1920 / 1283 * 1.12; sz = (int(960 * f), int(1283 * f))
bg.resize(sz, Image.LANCZOS).save(f"{A}/jam_sky.jpg", quality=93); fg.resize(sz, Image.LANCZOS).save(f"{A}/jam_fg.png")
P = {n: Image.open(f"{w}/cap/{n}.png").convert("RGB") for n in ("form0", "form1", "form2", "form3", "day1_full", "day2_full", "day3_full")}
def cut(src, name, x, y, ww, h): P[src].crop((int(x * 3), int(y * 3), int((x + ww) * 3), int((y + h) * 3))).save(f"{A}/{name}.png")
for i in range(4): cut(f"form{i}", f"form{i}", 0, 0, 360, 1100)
for i in (1, 2, 3): cut(f"day{i}_full", f"d{i}head", 0, 1780, 360, 440)
cut("day1_full", "sleep", 0, 5180, 360, 860); cut("day1_full", "cost", 0, 2590, 360, 330); cut("day1_full", "map", 16, 88, 328, 294)
cut("day2_full", "boat", 0, 3970, 360, 300)
