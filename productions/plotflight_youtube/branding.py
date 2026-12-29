"""PlotFlight's YouTube pictures (30 Dec), from our own sharp masters in the site's look: python3 branding.py [preview dir].
avatar.jpg 800x800 (a circle on YouTube), banner.jpg 2560x1440: text and parcel stay inside the middle 1546x423 (phone)."""
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont
HERE = Path(__file__).parent
MASTERS = HERE.parent / "plotflight_site/build/masters"
FONTS = Path("/tmp/pf_cache/fonts")  # Instrument Serif and Archivo (OFL), the site's fonts
NIGHT, SAND, GOLD = (13, 15, 12), (236, 228, 210), (242, 207, 99)
W, H, SW, SH = 2560, 1440, 1546, 423

def serif(s): return ImageFont.truetype(str(FONTS / "InstrumentSerif-Regular.ttf"), s)
def sans(s, w=500):
    f = ImageFont.truetype(str(FONTS / "Archivo-VF.ttf"), s)
    f.set_variation_by_axes([w, 100] if len(f.get_variation_axes()) == 2 else [w])
    return f

def avatar():
    """The site's mark (favicon.svg): the gold parcel; inside it real Texas fields. Drawn 4x, then reduced."""
    k = 4; S = 800 * k
    img = Image.new("RGB", (S, S), NIGHT)
    pts = [((x - 16.5) * 35 * k + S / 2, (y - 16) * 35 * k + S / 2) for x, y in [(9, 11), (22, 8), (24, 21), (11, 24)]]
    land = Image.open(MASTERS / "hale.jpg").convert("RGB").crop((1750, 700, 2850, 1800)).resize((S, S), Image.LANCZOS)
    mask = Image.new("L", (S, S), 0); ImageDraw.Draw(mask).polygon(pts, fill=255)
    img.paste(land, (0, 0), mask)
    d = ImageDraw.Draw(img); w = 50 * k
    d.line(pts + pts[:2], fill=GOLD, width=w, joint="curve")
    for x, y in pts: d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=GOLD)
    return img.resize((800, 800), Image.LANCZOS)

def banner():
    x0, y0 = 640, 0
    img = Image.open(MASTERS / "llano.jpg").convert("RGB").crop((x0, y0, x0 + W, y0 + H))  # native pixels, never enlarged
    sx, sy = (W - SW) // 2, (H - SH) // 2
    # a soft dark wash behind the words only; the land keeps its own colours
    wash = Image.new("L", (W, H), 0)
    ImageDraw.Draw(wash).rectangle((sx + 830, sy + 20, sx + SW, sy + SH - 20), fill=110)
    img = Image.composite(Image.new("RGB", (W, H), NIGHT), img, wash.filter(ImageFilter.GaussianBlur(120)))
    d = ImageDraw.Draw(img); x = sx + 850
    d.text((x - 6, sy + 40), "PlotFlight", font=serif(150), fill=SAND)
    d.text((x, sy + 222), "Real land and homes, from above.", font=sans(43), fill=SAND)
    d.text((x, sy + 278), "Every fact with its source.", font=sans(43), fill=SAND)
    d.text((x, sy + 344), "plotflight.com", font=sans(38, 600), fill=GOLD)
    return img

if __name__ == "__main__":
    a, b = avatar(), banner()
    a.save(HERE / "avatar.jpg", quality=94); b.save(HERE / "banner.jpg", quality=93)
    if len(sys.argv) > 1:
        o = Path(sys.argv[1]); sx, sy = (W - SW) // 2, (H - SH) // 2
        phone = Image.new("RGB", (1170, 620), "white")
        phone.paste(b.crop((sx, sy, sx + SW, sy + SH)).resize((1170, 320), Image.LANCZOS), (0, 0))
        x = 30
        for s in (240, 120, 72, 48):
            m = Image.new("L", (s, s), 0); ImageDraw.Draw(m).ellipse((0, 0, s - 1, s - 1), fill=255)
            phone.paste(a.resize((s, s), Image.LANCZOS), (x, 350), m); x += s + 30
        phone.save(o / "phone.png"); b.resize((1280, 720), Image.LANCZOS).save(o / "tv.png")
        b.crop((0, sy, W, sy + SH)).resize((1920, 317), Image.LANCZOS).save(o / "desktop.png")
