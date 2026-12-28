"""Wild Logic 6 (toucan): two stills finished locally (no extra Imagine cost). Run once after `images`.
wl06_heat -> wl06_thermal: false colours of a heat camera, the beak hot. wl06_blood -> wl06_vessels: a clear blood vessel network."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import wildlogic_ep as w

def thermal():
    im = Image.open(w.local("wl06_heat")).convert("RGB"); a = np.asarray(im).astype(np.float32)
    H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]
    lum = a @ np.array([.3, .59, .11])
    poly = Image.new("L", (W, H), 0)
    ImageDraw.Draw(poly).polygon([(40, 575), (45, 480), (95, 405), (190, 355), (320, 330), (435, 335), (440, 450), (395, 510), (280, 505), (170, 520), (90, 565)], fill=255)
    inside = np.asarray(poly.filter(ImageFilter.GaussianBlur(5))).astype(np.float32) / 255
    sky = np.clip(lum / 255, 0, 1)
    beak = inside * np.clip((a[..., 0] - a[..., 2] + 60) / 120, 0.35, 1) 
    bird = Image.new("L", (W, H), 0); d = ImageDraw.Draw(bird)
    d.polygon([(430, 335), (520, 335), (560, 420), (570, 540), (720, 640), (720, 1040), (610, 1010), (470, 800), (400, 660), (385, 560), (410, 470)], fill=255)
    body = np.asarray(bird.filter(ImageFilter.GaussianBlur(9))).astype(np.float32) / 255
    temp = 0.07 + 0.10 * sky + body * (0.20 + 0.16 * sky)
    eye = np.exp(-(((xx - 465) / 42) ** 2 + ((yy - 410) / 38) ** 2)); temp = np.maximum(temp, 0.72 * eye)
    temp = temp * (1 - inside) + inside * (0.62 + 0.36 * np.clip(beak, 0, 1) * np.clip(0.55 + 0.45 * sky, 0, 1))
    t = Image.fromarray((np.clip(temp, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))
    temp = np.asarray(t).astype(np.float32) / 255
    sh = 85; temp = np.concatenate([np.repeat(temp[:, :1], sh, 1), temp[:, :-sh]], 1)  # room left of the beak tip for the zoom
    stops = [0, .15, .35, .55, .72, .88, 1]; cols = np.array([[8, 4, 40], [40, 12, 110], [120, 20, 150], [215, 45, 95], [250, 130, 25], [255, 215, 50], [255, 252, 210]], np.float32)
    out = np.stack([np.interp(temp, stops, cols[:, c]) for c in range(3)], -1)
    Image.fromarray(out.astype(np.uint8)).save(os.path.join(w.IMG, "wl06_thermal.jpg"), quality=94)

def vessels():
    im = Image.open(w.local("wl06_blood")).convert("RGB"); S = 2
    lay = Image.new("L", (im.width * S, im.height * S), 0); d = ImageDraw.Draw(lay)
    def curve(p, wd):
        pts = []
        for i in range(41):
            t = i / 40; b = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3]
            pts.append((sum(k * q[0] for k, q in zip(b, p)) * S, sum(k * q[1] for k, q in zip(b, p)) * S))
        for i, q in enumerate(pts):
            r = wd * S * (1 - .55 * i / 40) / 2; d.ellipse([q[0] - r, q[1] - r, q[0] + r, q[1] + r], fill=255)
            if i: d.line([pts[i - 1], q], fill=255, width=max(1, int(2 * r)))
    curve([(262, 490), (380, 485), (500, 530), (640, 670)], 13)
    for p in ([(300, 487), (340, 450), (390, 430), (450, 440)], [(380, 494), (430, 462), (490, 462), (545, 500)], [(470, 522), (520, 510), (570, 530), (620, 590)],
              [(310, 489), (350, 520), (390, 545), (440, 555)], [(420, 505), (460, 545), (500, 570), (550, 590)], [(520, 555), (550, 595), (580, 625), (620, 665)]):
        curve(p, 7)
    for p in ([(370, 440), (390, 422), (420, 415), (440, 418)], [(470, 463), (500, 450), (530, 462), (560, 485)], [(370, 532), (380, 548), (400, 562), (420, 566)], [(480, 555), (490, 575), (510, 590), (530, 598)]):
        curve(p, 4)
    lay = lay.resize(im.size, Image.LANCZOS)
    glow = lay.filter(ImageFilter.GaussianBlur(9)).point(lambda v: min(255, int(v * 1.2)))
    im.paste((255, 90, 50), mask=glow); im.paste((190, 8, 20), mask=lay)
    im.save(os.path.join(w.IMG, "wl06_vessels.jpg"), quality=94)

if __name__ == "__main__":
    thermal(); vessels()
