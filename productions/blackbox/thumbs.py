"""Black Box Files thumbnails (1280x720), same look as the episodes. Run: /tmp/claude-0/tts/bin/python thumbs.py OUT_DIR"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw
from bbkit import W, H, S, BG, LINE, AMBER, RED, DIM, PAPER, Q, font, grid, plane_side

THUMBS = {
    "01_gimli": ("OUT OF FUEL", "AT 41,000 FT", "Air Canada 143 · 1983", RED),
    "02_ba9": ("ALL 4 ENGINES", "WENT SILENT", "British Airways 9 · 1982", AMBER),
    "03_ba5390": ("CAPTAIN HALF OUT", "THE WINDOW", "British Airways 5390 · 1990", RED),
    "04_air_transat_236": ("BOTH ENGINES OUT", "OVER THE ATLANTIC", "Air Transat 236 · 2001", AMBER),
    "05_us_airways_1549": ("NO ENGINES", "ONE RIVER", "US Airways 1549 · 2009", RED),
    "06_qantas_32": ("ENGINE BURST", "4 MINUTES IN", "Qantas 32 · A380 · 2010", RED),
    "07_klm_867": ("ALL 4 ENGINES", "FILLED WITH GLASS", "KLM 867 · Alaska · 1989", AMBER),
    "08_ba38": ("LOST THRUST", "AT 720 FEET", "British Airways 38 · Heathrow · 2008", RED),
    "09_air_france_358": ("OFF THE RUNWAY", "INTO A RAVINE", "Air France 358 · Toronto · 2005", AMBER),
    "10_sas_751": ("BOTH ENGINES GONE", "IN 78 SECONDS", "SAS 751 · Gottröra · 1991", RED),
    "11_alaska_1282": ("A HOLE IN THE PLANE", "AT 14,830 FEET", "Alaska 1282 · Portland · 2024", RED),
}

def _md81(d):
    from scenes_sas751 import md81_side
    md81_side(d, 1380, 300, s=1.35, col=LINE)

def _b737_hole(d):  # episode 11: the 737-9 with the hole where the left plug was
    plane_side(d, 1430, 300, s=1.5, col=LINE, nose_down=0.12)
    d.rectangle([Q(1196, 254), Q(1236, 336)], fill=(4, 6, 10), outline=RED, width=int(7 * S))

PLANES = {"10_sas_751": _md81, "11_alaska_1282": _b737_hole}  # episodes with their own aircraft drawing

def thumb(top, bottom, sub, col, out, plane=None):
    im = Image.new("RGB", (W * S, H * S), BG)
    d = ImageDraw.Draw(im)
    grid(d)
    if plane: plane(d)
    else: plane_side(d, 1430, 300, s=1.5, col=LINE, nose_down=0.12)
    d.text(Q(90, 70), "THE BLACK BOX FILES", font=font("Bold", 40, mono=True), fill=DIM)
    for i, (txt, c) in enumerate(((top, PAPER), (bottom, col))):
        size = 190
        while d.textlength(txt, font=font("ExtraBold", size)) > 1740 * S: size -= 6
        d.text(Q(90, 560 + i * 210), txt, font=font("ExtraBold", size), fill=c, anchor="ls")
    d.text(Q(92, 990), sub, font=font("SemiBold", 52), fill=AMBER)
    d.text(Q(1830, 990), "EVERYONE SURVIVED", font=font("Bold", 40, mono=True), fill=(90, 200, 140), anchor="ra")
    im.resize((1280, 720), Image.LANCZOS).save(out, quality=92)

if __name__ == "__main__":
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for k, v in THUMBS.items(): thumb(*v, f"{out}/blackbox_{k}_thumb.jpg", plane=PLANES.get(k))
