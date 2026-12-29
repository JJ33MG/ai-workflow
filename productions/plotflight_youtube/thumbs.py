"""Thumbnails for the long films (1920x1080): one parcel, at most 3 words. Native pixels of our masters, never enlarged."""
import json, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
from branding import GOLD, HERE, MASTERS, NIGHT, SAND, sans
# (x, y, width) of the 16:9 crop in the master, and the corner the words stand in (away from the parcel)
CROP = {"brewster": (700, 300, 1920, "bl"), "llano": (640, 260, 1920, "br"), "beemster": (420, 260, 2300, "bl"), "watauga": (60, 280, 1920, "bl"), "bridger": (760, 380, 1920, "bl"),
        "hale": (680, 320, 1920, "tl"), "gregg": (640, 360, 1920, "br"), "zwalm": (820, 330, 2100, "br"), "crescent": (700, 230, 2500, "tr"), "blanco": (900, 330, 2300, "br"),
        "gillespie": (300, 600, 2130, "tr"), "tieltwinge": (560, 340, 1920, "br")}
def thumb(slug, words):
    x, y, w, corner = CROP[slug]; m = Image.open(MASTERS / f"{slug}.jpg").convert("RGB"); h = round(w * 9 / 16)
    x, y = min(x, m.width - w), min(y, m.height - h)
    img = m.crop((x, y, x + w, y + h)).resize((1920, 1080), Image.LANCZOS)
    f = sans(190, 800); parts = words.split(); lines = [words] if len(words) < 8 else parts if len(parts) < 3 else [parts[0], " ".join(parts[1:])] if len(parts[0]) >= len(parts[2]) else [" ".join(parts[:2]), parts[2]]
    d = ImageDraw.Draw(img); tw = max(d.textlength(l, font=f) for l in lines); th = 185 * len(lines)
    tx = 70 if corner[1] == "l" else 1920 - 70 - tw; ty = 50 if corner[0] == "t" else 1080 - 90 - th
    if corner[0] == "b" and corner[1] == "r": ty -= 90  # YouTube's length label sits bottom right
    wash = Image.new("L", img.size, 0); ImageDraw.Draw(wash).rectangle((tx - 20, ty, tx + tw + 20, ty + th), fill=165)
    img = Image.composite(Image.new("RGB", img.size, NIGHT), img, wash.filter(ImageFilter.GaussianBlur(70)))
    d = ImageDraw.Draw(img)
    for i, l in enumerate(lines): d.text((tx, ty + i * 185), l, font=f, fill=GOLD if i == 0 else SAND)
    return img
if __name__ == "__main__":
    ks = [u for u in json.loads((HERE / "kits.json").read_text())["uploads"] if u["thumb"]]
    (HERE / "thumbs").mkdir(exist_ok=True); sheet = Image.new("RGB", (4 * 480, 3 * 270))
    for i, u in enumerate(ks):
        t = thumb(u["example"], u["thumbWords"]); t.save(HERE / u["thumb"], quality=88)
        sheet.paste(t.resize((480, 270), Image.LANCZOS), (i % 4 * 480, i // 4 * 270))
    if len(sys.argv) > 1: sheet.save(Path(sys.argv[1]) / "thumbs.png")
