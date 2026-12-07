"""Black Box Files thumbnails, version 2 (Jarne, 7 Dec): few words that add to the title instead of repeating it, one big
drawing, strong contrast, no 'everyone survived' on the image. Facts stay from the official report.
Run: /tmp/claude-0/tts/bin/python thumbs_v2.py OUT_DIR"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFilter
from bbkit import W, H, S, BG, LINE, AMBER, RED, DIM, PAPER, Q, font, grid
from scenes_sas751 import md81_side

ICE = (170, 220, 255)

def _base():
    im = Image.new("RGB", (W * S, H * S), BG)
    return im, ImageDraw.Draw(im)

def _glow(im, cx, cy, r, col):
    """A soft coloured glow under a part of the drawing (bang at the engine)."""
    g = Image.new("RGB", im.size, (0, 0, 0))
    ImageDraw.Draw(g).ellipse([Q(cx - r, cy - r), Q(cx + r, cy + r)], fill=col)
    g = g.filter(ImageFilter.GaussianBlur(r * S * 0.45))
    return Image.blend(im, Image.composite(g, im, g.convert("L")), 0.85)

def _burst(d, cx, cy, r, col):
    for i in range(10):
        a = i * math.pi / 5 + 0.2
        d.line([Q(cx + math.cos(a) * r * 0.45, cy + math.sin(a) * r * 0.45), Q(cx + math.cos(a) * r, cy + math.sin(a) * r)], fill=col, width=int(7 * S))

def _tag(d, txt):
    d.text(Q(80, 80), "THE BLACK BOX FILES", font=font("Bold", 38, mono=True), fill=DIM)
    d.text(Q(80, 1000), txt, font=font("Bold", 56), fill=AMBER, anchor="ls")

def sas_a(out):
    """'NO ENGINES.' with the MD-81 big, nose down, ice flying into the rear engine and the bang there."""
    im, d = _base(); grid(d)
    im = _glow(im, 1180, 330, 210, (150, 40, 20)); d = ImageDraw.Draw(im)
    md81_side(d, 1380, 420, s=1.25, col=PAPER)
    for i, (x, y) in enumerate(((1560, 452), (1480, 430), (1390, 420), (1310, 404), (1240, 392))):
        d.polygon([Q(x, y - 14), Q(x + 16, y), Q(x, y + 14), Q(x - 16, y)], fill=ICE)
    _burst(d, 1036, 362, 120, RED)
    d.text(Q(80, 760), "NO", font=font("ExtraBold", 250), fill=PAPER, anchor="ls")
    d.text(Q(80, 960), "ENGINES.", font=font("ExtraBold", 250), fill=RED, anchor="ls")
    _tag(d, "")
    im.resize((1280, 720), Image.LANCZOS).save(out, quality=92)

def sas_b(out):
    """'78 SECONDS' as one huge number, the plane small and alone in the cloud, both engines marked red."""
    im, d = _base(); grid(d)
    d.text(Q(80, 560), "78", font=font("ExtraBold", 520), fill=AMBER, anchor="ls")
    d.text(Q(80, 760), "SECONDS", font=font("ExtraBold", 190), fill=PAPER, anchor="ls")
    d.text(Q(86, 860), "from take-off to no engines", font=font("SemiBold", 62), fill=LINE, anchor="ls")
    im = _glow(im, 1420, 560, 260, (40, 50, 70)); d = ImageDraw.Draw(im)
    md81_side(d, 1530, 620, s=0.82, col=PAPER)
    d.rounded_rectangle([Q(1530 - 330 * 0.82, 620 - 62 * 0.82), Q(1530 - 200 * 0.82, 620 - 30 * 0.82)], radius=int(10 * S), outline=RED, width=int(8 * S))
    _burst(d, 1530 - 265 * 0.82, 620 - 46 * 0.82, 95, RED)
    d.text(Q(80, 1000), "SAS 751 · 1991", font=font("Bold", 56), fill=AMBER, anchor="ls")
    d.text(Q(80, 80), "THE BLACK BOX FILES", font=font("Bold", 38, mono=True), fill=DIM)
    im.resize((1280, 720), Image.LANCZOS).save(out, quality=92)

if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    sas_a(f"{out}/sas_a.jpg"); sas_b(f"{out}/sas_b.jpg")
