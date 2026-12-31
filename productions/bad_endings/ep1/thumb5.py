# The thumbnail of episode 1: all four rulers of the film, each with the thing his ending is about. Only pictures from the film.
import re, numpy as np
src = open("thumb4.py").read(); exec(src[:src.index("SICK =")])
from sheet import items
def prop(n, j, w, r=0.):
    p = Image.fromarray(items(n)[j]); p = p.resize((w, round(p.height * w / p.width)), Image.LANCZOS); return p.rotate(r, expand=True, resample=Image.BICUBIC)
def make(words, size, wd, y0, props):
    im = panels({"Q": (2, 0), "B": (2, 0), "C": (2, 0), "W": (2, 1)}, y0, wd)
    big_ = Image.new("L", (W * 3, H * 3)); d_ = ImageDraw.Draw(big_); [d_.line([((i * 320 + 34 - 68 * .24) * 3, H * 3 * .24), ((i * 320 - 34) * 3, H * 3)], fill=255, width=30) for i in (1, 2, 3)]; im.paste(Image.new("RGB", (W, H), (255, 255, 255)), (0, 0), big_.resize((W, H), Image.LANCZOS))   # smooth dividing lines
    ImageDraw.Draw(im).rounded_rectangle([150, 40, 1130, 172], 20, fill=(14, 6, 16))                                      # no stripes through the letters
    for n, j, w, r, x, y in props: p = prop(n, j, w, r); glow(im, p, x - p.width // 2, y - p.height // 2, r=6)
    text(im, words, 640, 112, size, sw=18); return im

A = make("WORST ENDING?", 214, {"Q": 440, "B": 400, "C": 420, "W": 420}, 440, [("PROP-CART", 2, 290, 14, 150, 640), ("PROP-CART", 6, 150, 0, 455, 610), ("PROP-SKULL", 0, 160, -6, 800, 625), ("W-PROPS", 4, 140, 6, 1050, 625)])
B = make("WORST ENDING?", 214, {"Q": 470, "B": 430, "C": 455, "W": 470}, 470, [])
g = Image.new("RGB", (1300, 480), (24, 24, 24))
for i, (n, im) in enumerate((("props", A), ("faces", B))): im.save(f"thumb_{n}.png"); g.paste(im.resize((640, 360), Image.LANCZOS), (5 + i * 650, 5)); g.paste(im.resize((168, 94), Image.LANCZOS), (5 + i * 650, 375))
g.save("thumbs_new.jpg", quality=94)
A.save("thumbnail.jpg", quality=93)
