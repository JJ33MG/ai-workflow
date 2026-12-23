"""Character sheet v2: the chosen AI model sheet (Grok Imagine) with names, talents and lines in our own typography.
  python3 productions/roamgem_kids/sheet_v2.py <sheet.jpg> <out.png>"""
import os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

WORK = os.environ.get("KIDS_V2_DIR", "/tmp/claude-0/kids_v2")
INK, SOFT, ACCENT, BG = (64, 42, 62), (130, 96, 120), (150, 60, 220), (246, 237, 220)


def font(weight=600, size=40):
    p = f"{WORK}/fonts/fr/package/files/fredoka-latin-{weight}-normal.woff"
    if not os.path.exists(p):   # Fredoka, SIL Open Font License, from the npm registry (@fontsource/fredoka)
        os.makedirs(f"{WORK}/fonts/fr", exist_ok=True)
        tgz = subprocess.check_output(["npm", "pack", "@fontsource/fredoka", "--silent"], cwd=f"{WORK}/fonts", text=True).split()[-1]
        subprocess.run(["tar", "xzf", tgz, "-C", "fr"], cwd=f"{WORK}/fonts", check=True)
    return ImageFont.truetype(p, size)


CAST = [  # x centre on the 1920-wide sheet, name, talent, catch line
    (292, "Mila", "reads the map", "\"Left, right, straight ahead!\""),
    (622, "Bo", "explores everything", "\"What's behind that hill?\""),
    (938, "Kiki", "takes the pictures", "\"Smile... click!\""),
    (1222, "Pim", "the youngest, with Snuf", "\"But... why?\""),
    (1580, "Bumble", "the talking camper van", "\"Toot-toot! Up the hills I go!\""),
]


def sheet(src, out):
    art = Image.open(src).convert("RGB").resize((1920, 1080), Image.LANCZOS)
    im = Image.new("RGB", (1920, 1340), BG); im.paste(art, (0, 110)); d = ImageDraw.Draw(im)
    d.text((960, 62), "Bumble & the Gem Team", font=font(700, 72), fill=INK, anchor="mm")
    d.text((960, 128), "character model sheet  ·  pilot v2", font=font(500, 30), fill=SOFT, anchor="mm")
    for x, name, talent, line in CAST:
        d.text((x, 1180), name, font=font(700, 54), fill=INK, anchor="mm")
        d.text((x, 1228), talent, font=font(500, 26), fill=SOFT, anchor="mm")
        d.text((x, 1268), line, font=font(600, 24), fill=ACCENT, anchor="mm")
    d.text((960, 1318), "Team call: \"Map out, eyes open... let's find a gem!\"", font=font(500, 24), fill=SOFT, anchor="mm")
    im.save(out); print(out)


if __name__ == "__main__":
    sheet(sys.argv[1], sys.argv[2])
