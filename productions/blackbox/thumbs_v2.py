"""Black Box Files thumbnails, version 2 (Jarne, 7 Dec): few words that add to the title instead of repeating it, one big
drawing, strong contrast, no 'everyone survived' on the image. Facts stay from the official report.
Run: /tmp/claude-0/tts/bin/python thumbs_v2.py OUT_DIR"""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFilter
from bbkit import W, H, S, BG, LINE, AMBER, RED, DIM, PAPER, Q, font, grid, plane_side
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

def _fit(d, txt, size, maxw, weight="ExtraBold"):
    while d.textlength(txt, font=font(weight, size)) > maxw * S and size > 60: size -= 8
    return font(weight, size)

def number_thumb(big, word, line, tag, out, plane):
    """Style B (Jarne chose it, 7 Dec): one huge number, one word, one short line, the plane small on the right."""
    im, d = _base(); grid(d)
    d.text(Q(80, 560), big, font=_fit(d, big, 520, 1020), fill=AMBER, anchor="ls")
    d.text(Q(80, 760), word, font=_fit(d, word, 190, 1020), fill=PAPER, anchor="ls")
    d.text(Q(86, 860), line, font=_fit(d, line, 62, 1060, "SemiBold"), fill=LINE, anchor="ls")
    im = _glow(im, 1590, 600, 240, (40, 50, 70)); d = ImageDraw.Draw(im)
    plane(d)
    d.text(Q(80, 1000), tag, font=font("Bold", 56), fill=AMBER, anchor="ls")
    d.text(Q(80, 80), "THE BLACK BOX FILES", font=font("Bold", 38, mono=True), fill=DIM)
    im.resize((1280, 720), Image.LANCZOS).save(out, quality=92)

def _md81_burst(d):
    k = 0.68; cx, cy = 1590, 620
    md81_side(d, cx, cy, s=k, col=PAPER)
    d.rounded_rectangle([Q(cx - 330 * k, cy - 62 * k), Q(cx - 200 * k, cy - 30 * k)], radius=int(10 * S), outline=RED, width=int(8 * S))
    _burst(d, cx - 265 * k, cy - 46 * k, 95, RED)

def _jet(engines=2, burst=True, ash=False):
    def draw(d):
        k = 0.68; cx, cy = 1590, 620
        if ash:  # a grey cloud of volcanic ash around the plane
            for i in range(14):
                x = cx - 280 + (i * 97) % 560; y = cy - 110 + (i * 53) % 220
                d.ellipse([Q(x - 60, y - 44), Q(x + 60, y + 44)], fill=(48, 50, 56))
        plane_side(d, cx, cy, s=k, col=PAPER, engines=engines)
        d.rounded_rectangle([Q(cx, cy + 34 * k), Q(cx + 110 * k, cy + 62 * k)], radius=int(10 * S), outline=RED, width=int(8 * S))
        if burst: _burst(d, cx + 55 * k, cy + 48 * k, 95, RED)
    return draw

def _b737_hole(d):
    k = 0.68; cx, cy = 1590, 620
    plane_side(d, cx, cy, s=k, col=PAPER)
    d.rectangle([Q(cx - 156 * k, cy - 31 * k), Q(cx - 129 * k, cy + 24 * k)], fill=(4, 6, 10), outline=RED, width=int(6 * S))

def _ravine(d):
    k = 0.68; cx, cy = 1590, 600
    d.polygon([Q(1240, 760), Q(1380, 700), Q(1560, 740), Q(1740, 690), Q(1920, 760), Q(1920, 1080), Q(1240, 1080)], fill=(28, 34, 30))
    plane_side(d, cx, cy, s=k, col=PAPER, engines=2, nose_down=8)
    for i in range(6):  # flames at the fuselage: the report says fire started outside before the aircraft stopped
        x = cx - 170 + i * 50
        d.polygon([Q(x, cy - 24), Q(x + 18, cy - 100 - (i % 3) * 26), Q(x + 36, cy - 24)], fill=(220, 90 + i * 12, 40))

def _a330_down(d):
    k = 0.68; cx, cy = 1590, 600
    plane_side(d, cx, cy, s=k, col=PAPER, engines=2, nose_down=16)  # 8.4 degrees, drawn twice as steep to be seen
    for i in range(4):  # loose things going up
        x = cx - 120 + i * 70
        d.line([Q(x, cy - 70), Q(x, cy - 150 - (i % 2) * 30)], fill=RED, width=int(5 * S))
        d.polygon([Q(x - 12, cy - 150 - (i % 2) * 30), Q(x, cy - 175 - (i % 2) * 30), Q(x + 12, cy - 150 - (i % 2) * 30)], fill=RED)

def _b777_fire(d):
    """The 777 stopped on the runway, fire under the left engine and black smoke rising over the fuselage."""
    from scenes_ba2276 import _flames, _smoke
    k = 0.68; cx, cy = 1590, 600
    d.rectangle([Q(1180, cy + 110), Q(1920, cy + 170)], fill=(40, 44, 52))
    _smoke(d, cx + 40, cy - 30, 0.5, 1.0, -150, -70, n=12, size=70)
    plane_side(d, cx, cy, s=k, col=PAPER)
    _flames(d, cx + 20, cy + 60, 120, 0.4, 1.0)

def _runway_night(d):
    """The A350 on short final with its landing lights, the small Dash 8 on the runway ahead: three white tail lights."""
    from scenes_jal516 import a350_side, dash8_side
    gy = 700
    d.rectangle([Q(1150, gy), Q(1920, gy + 60)], fill=(30, 34, 42))
    for x in range(1170, 1920, 60): d.ellipse([Q(x - 4, gy + 26), Q(x + 4, gy + 34)], fill=(255, 250, 230))
    a350_side(d, 1270, gy - 30, s=0.5, col=PAPER, pitch=3.5, lights=True)
    dash8_side(d, 1790, gy, s=0.68, col=AMBER, t=0.05)

def _taxiway_night(d):
    """The A320, landing lights on, low over a row of airliners' tails on taxiway C; green taxiway lights."""
    from scenes_ac759 import jet_side, SIDE
    gy = 760
    d.rectangle([Q(1150, gy), Q(1920, gy + 50)], fill=(26, 30, 36))
    for x in range(1170, 1920, 50): d.ellipse([Q(x - 5, gy + 20), Q(x + 5, gy + 30)], fill=(90, 235, 140))
    for i, x in enumerate((1330, 1600, 1870)):
        L, fin, dia, belly = SIDE["a340" if i == 1 else "787"]
        jet_side(d, x, gy, L, fin, dia, belly, 1.25, 2.4, engines=4 if i == 1 else 2, col=LINE, lw=2, gear=False)
    d.polygon([Q(1690, 578), Q(1920, 560), Q(1920, 720)], fill=(60, 58, 44))
    L, fin, dia, belly = SIDE["a320"]
    jet_side(d, 1540, 590, L, fin, dia, 0.001, 2.2, 2.2, engines=2, col=AMBER, gear=False, lw=3)

def _fog_runway(d):
    """Freezing fog: the 767 low over the runway, gear down, nose coming up; the 737 rolling ahead with its white
    wingtip light; grey fog banks over both."""
    from scenes_ac759 import jet_side
    from scenes_aus import FOG_LOW, FDX_C, SWA_C, DIM767, DIM737, glow
    gy = 780
    d.rectangle([Q(1100, gy), Q(1920, gy + 50)], fill=(48, 50, 56))
    for x in range(1120, 1920, 50): d.ellipse([Q(x - 4, gy + 22), Q(x + 4, gy + 30)], fill=(255, 250, 230))
    L, fin, dia, belly = DIM737
    jet_side(d, 1730, gy, L, fin, dia, belly, 2.6, 2.6, engines=2, col=SWA_C, lw=3)
    glow(d, 1745, gy - 28, 6, (255, 255, 255), 1.0, BG)
    L, fin, dia, belly = DIM767
    jet_side(d, 1380, gy - 75, L, fin, dia, belly, 2.6, 2.6, engines=2, col=FDX_C, pitch=6.0, lw=3)
    for i, (x, y) in enumerate(((1250, 560), (1650, 520), (1450, 880), (1800, 640))):
        d.ellipse([Q(x - 260, y - 22), Q(x + 260, y + 22)], fill=(44, 48, 58))

# Facts from the official reports (see research/*.md); the number is never the same as in the title.
EPISODES = {
    "06_qantas_32": ("469", "ON BOARD", "and an engine that burst apart", "Qantas 32 · A380 · 2010", _jet(burst=True)),
    "07_klm_867": ("4", "ENGINES DOWN", "inside a cloud of volcanic ash", "KLM 867 · Alaska · 1989", _jet(burst=False, ash=True)),
    "08_ba38": ("-34°C", "THE FUEL", "ice formed in it, all the way from Beijing", "British Airways 38 · 2008", _jet(burst=False)),
    "09_air_france_358": ("309", "ON BOARD", "and then the plane caught fire", "Air France 358 · Toronto · 2005", _ravine),
    "10_sas_751": ("78", "SECONDS", "from take-off to no engines", "SAS 751 · 1991", _md81_burst),
    "11_alaska_1282": ("26", "ROW", "the two seats next to the hole were empty", "Alaska 1282 · 2024", _b737_hole),
    "12_qantas_72": ("8.4°", "NOSE DOWN", "in a clear sky, by its own computers", "Qantas 72 · A330 · 2008", _a330_down),
    "13_ba_2276": ("2", "DOORS", "of the eight could be used", "British Airways 2276 · Las Vegas · 2015", _b777_fire),
    "14_japan_airlines_516": ("40", "SECONDS", "a plane stood on the runway in the dark", "Japan Airlines 516 · Tokyo · 2024", _runway_night),
    "15_air_canada_759": ("4", "AIRLINERS", "waiting on it, full of passengers", "Air Canada 759 · San Francisco · 2017", _taxiway_night),
    "16_fedex_1432_southwest_708": ("31 FT", "ABOVE THE RUNWAY", "and the 737 still rolling on it, in fog", "FedEx 1432 · Southwest 708 · Austin · 2023", _fog_runway),
}

if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for k, v in EPISODES.items(): number_thumb(*v[:4], f"{out}/blackbox_{k}_thumb.jpg", v[4])
