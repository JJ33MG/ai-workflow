# What If channel art (9 Dec): YouTube banner 2560x1440 (text inside the 1546x423 safe area) and profile picture 800x800.
# Same look as the episodes: sky gradient, green Earth, red ball, navy Inter ExtraBold.
import math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
def font(w, s): return ImageFont.truetype(F.format(w), s)
SKY1, SKY2, GROUND, INK, BALL, ACC = (110, 170, 255), (200, 228, 255), (96, 170, 90), (20, 24, 40), (255, 90, 60), (255, 200, 40)

def sky(w, h):
    im = Image.new("RGB", (w, h)); d = ImageDraw.Draw(im)
    for y in range(h):
        t = y / (h - 1); d.line([(0, y), (w, y)], fill=tuple(int(SKY1[i] + (SKY2[i] - SKY1[i]) * t) for i in range(3)))
    return im

def ball(d, x, y, r):
    d.ellipse([x - r, y - r, x + r, y + r], fill=BALL)
    d.ellipse([x - r * 0.45, y - r * 0.6, x - r * 0.05, y - r * 0.2], fill=(255, 160, 140))

def dashed_arc(d, pts, width, color, dash=5):
    for i in range(0, len(pts) - 1, dash * 2):
        seg = pts[i:i + dash + 1]
        if len(seg) > 1: d.line(seg, fill=color, width=width)

# Banner
W, H = 2560, 1440
im = sky(W, H); d = ImageDraw.Draw(im)
R = 6000; cx, cy = W / 2, H + R - 330            # a big curved Earth along the bottom
d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=GROUND)
d.ellipse([cx - R + 40, cy - R + 40, cx + R - 40, cy + R - 40], outline=(80, 150, 76), width=6)
x0, x1, top = 150, 2410, 340                       # the throw: a parabola from left to right
pts = [(x0 + (x1 - x0) * t, (H - 330) - (H - 330 - top) * 4 * t * (1 - t)) for t in [i / 400 for i in range(401)]]
dashed_arc(d, pts[:322], 8, (255, 255, 255))
bx, by = pts[322]; ball(d, bx, by, 46)
for (sx, sy, r) in [(380, 300, 70), (2150, 250, 90), (1900, 420, 55)]:   # soft clouds
    for dx, dy, rr in [(0, 0, r), (r * 0.9, 10, r * 0.8), (-r * 0.9, 12, r * 0.75)]:
        d.ellipse([sx + dx - rr, sy + dy - rr * 0.7, sx + dx + rr, sy + dy + rr * 0.7], fill=(245, 250, 255))
d.text((W / 2, H / 2 - 40), "WHAT IF…", font=font("ExtraBold", 190), fill=INK, anchor="mm")
d.text((W / 2, H / 2 + 105), "Simple questions. Real physics. Wild answers.", font=font("SemiBold", 54), fill=INK, anchor="mm")
im.save("whatif_banner_2560x1440.png", optimize=True)

# Profile picture (YouTube shows it as a circle: everything sits inside the middle)
S = 800
pf = sky(S, S); d = ImageDraw.Draw(pf)
R = 900; cx, cy = S / 2, S + R - 210
d.ellipse([cx - R, cy - R, cx + R, cy + R], fill=GROUND)
pts = [(120 + 560 * t, 330 - 200 * 4 * t * (1 - t)) for t in [i / 200 for i in range(201)]]
dashed_arc(d, pts[:160], 9, (255, 255, 255), dash=4)
bx, by = pts[160]; ball(d, bx, by, 38)
d.text((S / 2, 400), "WHAT", font=font("ExtraBold", 140), fill=INK, anchor="mm")
d.text((S / 2, 530), "IF?", font=font("ExtraBold", 140), fill=INK, anchor="mm")
pf.save("whatif_profile_800.png", optimize=True)

# Check: the profile as YouTube crops it, and the banner as phones show it (safe area)
m = Image.new("L", (S, S), 0); ImageDraw.Draw(m).ellipse([0, 0, S, S], fill=255)
c = Image.new("RGB", (S, S), (255, 255, 255)); c.paste(pf, mask=m); c.save("check_profile_circle.png")
im.crop(((W - 1546) // 2, (H - 423) // 2, (W + 1546) // 2, (H + 423) // 2)).save("check_banner_safe_area.png")
