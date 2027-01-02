"""The stills inside the first mails to truck and motorcycle firms (2 Jan): an oblique frame of the demo the mail links to,
960x560 like demo-left-turn.jpg, with the same bar under it. Writes src/crashExplainer/mail/demo-<key>.jpg.

  python3 productions/crash-explainer/mail_stills.py
"""
import os, sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import crashkit as k, demos  # noqa: E402,E401
OUT = os.path.join(HERE, "..", "..", "src", "crashExplainer", "mail")
# key, scenario, moment, length shown, camera (None = the film's own), crop of the 1920x1080 frame (x, y, width)
STILLS = [("motorcycle", "motorcycle", -0.9, "0:38", ((16.0, -31.0, 9.5), (2.2, -7.0, 0.0), 1380), (210, 150, 1150)),
          ("truck-turn", "truck_turn", -0.3, "0:41", None, (210, 150, 1150))]


def main():
    for key, name, t, length, cam, (x, y, w) in STILLS:
        sc = demos.SCENARIOS[name](); cam = cam or sc["camera"]
        if name == "motorcycle":
            next(v for v in sc["cars"] if v.label == "V1").tag3d = (45, -60)          # beside the motorcycle, not over the van
        im = k.frame_3d(sc, t, "", k.Cam(*cam)).resize((k.W, k.H), Image.LANCZOS).crop((x, y, x + w, y + round(w * 500 / 960))).resize((960, 500), Image.LANCZOS)
        out = Image.new("RGB", (960, 560), (27, 46, 78)); out.paste(im, (0, 0)); d = ImageDraw.Draw(out)
        f = k.ImageFont.truetype(k.FONT.format("Medium"), 24); b = k.ImageFont.truetype(k.FONT.format("Bold"), 25)
        d.text((26, 530), "Illustrative demo, invented scenario, not to scale", font=f, fill=(255, 255, 255), anchor="lm")
        d.rounded_rectangle([810, 509, 934, 551], radius=21, fill=(255, 255, 255))
        d.polygon([(832, 518), (832, 542), (852, 530)], fill=(27, 46, 78)); d.text((859, 530), length, font=b, fill=(27, 46, 78), anchor="lm")
        p = os.path.join(OUT, f"demo-{key}.jpg"); out.save(p, quality=86, optimize=True); print(p, os.path.getsize(p))


if __name__ == "__main__":
    main()
