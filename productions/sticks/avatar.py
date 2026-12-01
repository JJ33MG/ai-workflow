"""The Sticks channel avatar (800x800): the family, close up, in the show's look. Run: /tmp/claude-0/tts/bin/python avatar.py OUT"""
import sys
from PIL import Image, ImageDraw
from style import C, S, Q, person, dog, canvas

def avatar(out):
    im, d = canvas()
    # The family shoulder to shoulder, heads in the middle of the circle.
    for x, who, k in ((300, "rob", 1.0), (460, "lena", 0.95), (640, "mia", 0.9), (790, "finn", 0.72)):
        person(d, (x, 1180), who, mood="happy", scale=k)
    dog(d, 600, 1280, mood="happy")
    side = 740
    x0, y0 = 175, 690
    im.crop((x0 * S, y0 * S, (x0 + side) * S, (y0 + side) * S)).resize((800, 800), Image.LANCZOS).save(out, quality=94)

if __name__ == "__main__":
    avatar(sys.argv[1])
