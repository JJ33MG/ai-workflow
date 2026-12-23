"""Character sheet for Bumble & the Gem Team: the four kids and Bumble with their names, talents and lines.
  python3 productions/roamgem_kids/sheet.py [out.png]"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gemkit import *  # noqa: F401,F403
from PIL import Image, ImageDraw

LINES = {"mila": "\"Left, right, straight ahead!\"", "bo": "\"What's behind that hill?\"",
         "kiki": "\"Smile... click!\"", "pim": "\"But... why?\""}


def sheet(out):
    im = Image.new("RGB", (W * S, H * S)); d = ImageDraw.Draw(im)
    sky(d, H, top=(255, 244, 222), bot=(250, 226, 200))
    d.rectangle(q(0, 760, W, H), fill=(246, 216, 184))
    text(d, W / 2, 70, "Bumble & the Gem Team", 64, OUT)
    text(d, W / 2, 128, "Character sheet  ·  pilot  ·  team call: \"Map out, eyes open... let's find a gem!\"", 26, (130, 96, 120), "SemiBold")
    xs = {"mila": 165, "bo": 460, "kiki": 735, "pim": 995}
    for who, x in xs.items():
        kid(d, who, x, 720, t=0.4, arm={"mila": "hold", "bo": "wave", "kiki": "rest", "pim": "rest"}[who])
        k = KIDS[who]
        text(d, x, 790, k["name"], 46, OUT)
        talent = k["talent"] if who != "pim" else "the youngest"
        text(d, x, 836, talent, 24, (130, 96, 120), "SemiBold")
        text(d, x, 876, LINES[who], 20, (175, 80, 255), "Bold")
        if who == "pim": text(d, x, 912, "with Snuf the toy marmot", 20, (130, 96, 120), "Medium")
    bumble(d, 1390, 720, t=0.3, u=1.0)
    text(d, 1575, 790, "Bumble", 46, OUT)
    text(d, 1575, 836, "the round camper van (talks, one headlight eye)", 24, (130, 96, 120), "SemiBold")
    text(d, 1575, 876, "\"Toot-toot! Up the hills I go!\"", 24, (175, 80, 255), "Bold")
    text(d, W / 2, 1010, "Every episode: one real RoamGem road trip, one hidden gem, one task the child at home helps with.", 26, OUT, "Medium")
    im.resize((W, H), Image.LANCZOS).save(out)
    print(out)


if __name__ == "__main__":
    sheet(sys.argv[1] if len(sys.argv) > 1 else "/tmp/claude-0/kids_pilot/sheet.png")
