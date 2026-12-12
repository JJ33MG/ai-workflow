"""clipzss profile picture (Jarne, 12 Dec): 1080x1080, readable as a small circle on Instagram.
A play triangle cut by a diagonal "clip" slash, on a warm gradient; the name small under it."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math, os
S = 1080
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
img = Image.new("RGB", (S, S))
px = img.load()
a, b = (255, 64, 120), (255, 150, 40)          # pink to orange
for y in range(S):
    for x in range(S):
        t = (x + y) / (2 * S)
        px[x, y] = tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))
# soft dark vignette so the white mark pops
vig = Image.new("L", (S, S), 0)
ImageDraw.Draw(vig).ellipse((-200, -200, S + 200, S + 200), fill=255)
vig = vig.filter(ImageFilter.GaussianBlur(160))
img = Image.composite(img, Image.new("RGB", (S, S), (40, 10, 40)), vig)
d = ImageDraw.Draw(img)
cx, cy, r = S // 2 + 20, S // 2 - 70, 270
tri = [(cx - r * 0.75, cy - r), (cx - r * 0.75, cy + r), (cx + r * 0.95, cy)]
mask = Image.new("L", (S, S), 0)
ImageDraw.Draw(mask).polygon(tri, fill=255)
# the "clip": a diagonal gap through the triangle
gap = Image.new("L", (S, S), 0)
g = ImageDraw.Draw(gap)
ang = math.radians(-60); w = 34
dx, dy = math.cos(ang) * 900, math.sin(ang) * 900
ox, oy = math.sin(ang) * w, -math.cos(ang) * w
c0 = (cx - 40, cy)
g.polygon([(c0[0] - dx + ox, c0[1] - dy + oy), (c0[0] + dx + ox, c0[1] + dy + oy), (c0[0] + dx - ox, c0[1] + dy - oy), (c0[0] - dx - ox, c0[1] - dy - oy)], fill=255)
mask = Image.composite(Image.new("L", (S, S), 0), mask, gap)
shadow = mask.filter(ImageFilter.GaussianBlur(18))
img.paste((60, 10, 50), (14, 18), shadow)
img.paste((255, 255, 255), (0, 0), mask)
font = ImageFont.truetype(F.format("Black") if os.path.exists(F.format("Black")) else F.format("Bold"), 105)
txt = "clipzss"
tw = d.textlength(txt, font=font)
d.text(((S - tw) / 2, cy + r + 25), txt, font=font, fill=(255, 255, 255))
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "clipzss_avatar.jpg")
img.save(out, quality=95)
print(out)
