"""The Black Box Files channel avatar (800x800): a flight recorder in the show's colours. Run: /tmp/claude-0/tts/bin/python avatar.py OUT"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw
from bbkit import BG, AMBER, LINE, font

def avatar(out, n=800, s=3):
    N = n * s
    im = Image.new("RGB", (N, N), BG)
    d = ImageDraw.Draw(im)
    # faint grid, like the episodes
    for g in range(0, N, 50 * s): d.line([(g, 0), (g, N)], fill=(24, 30, 44), width=s); d.line([(0, g), (N, g)], fill=(24, 30, 44), width=s)
    P = lambda x, y: (x * s, y * s)
    # the recorder: an orange box with reflective stripes
    d.rounded_rectangle([P(200, 250), P(600, 560)], radius=40 * s, fill=AMBER)
    for y in (290, 520):
        d.rectangle([P(200, y - 12), P(600, y + 12)], fill=(240, 238, 230))
        for x in range(214, 590, 40): d.polygon([P(x, y - 12), P(x + 20, y - 12), P(x + 8, y + 12), P(x - 12, y + 12)], fill=(30, 30, 36))
    d.text(P(400, 405), "BLACK BOX", font=font("ExtraBold", 92), fill=(30, 30, 36), anchor="mm")
    d.text(P(400, 640), "FILES", font=font("Bold", 84, mono=True), fill=LINE, anchor="mm")
    im.resize((n, n), Image.LANCZOS).save(out, quality=94)

if __name__ == "__main__":
    avatar(sys.argv[1])
