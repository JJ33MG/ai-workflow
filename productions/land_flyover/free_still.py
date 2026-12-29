#!/usr/bin/env python3
"""The free preview still of an order: one 1920x1080 picture in the photo look of the site, with a watermark.

  Texas:    python3 make_order.py --prop-id 22548 --county Blanco --out out/x/ --still-only [--built-up]
  Elsewhere, once the region's script has built the scene (nc_order.py / be_order.py / nl_order.py ... --no-sheet):
            python3 free_still.py <out dir name> out/x/preview_still.jpg [--built-up]

The camera follows the ground: steep over flat or built-up land (a low camera shows houses as flat smears), lower where
hills carry the picture. --built-up is for a home or a village lot on a slope. Any hero_photo.py option can be added
(--az 120, --r 9): always look at the still before it goes to the customer.
"""
import argparse
import json
import os
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import hero_photo  # noqa: E402

RELIEF = 0.08       # rise over the parcel's width from which open land reads as hills
SHARP_M = 320       # closest camera distance at which the photo is still sharp at 1920 px
TEXT, TAG = 'PlotFlight preview', 'PlotFlight preview · not for publication'
LINE = {'en': (), 'nl': ('--line', '1.5', '--rim', '0.6', '--line-gold', '1')}       # Dutch pictures: the golden outline of the Dutch films (clear beside a pale road)
MARK = {'en': (TEXT, TAG), 'nl': ('PlotFlight voorbeeld', 'PlotFlight voorbeeld · niet voor publicatie')}


def camera(sc, built_up=False):
    # a small lot is seen from further away: from 7 radii the aerial photo itself would be enlarged and soft
    r = round(min(14.0, max(7.0, SHARP_M / sc['radius_m'])), 1)
    if built_up:
        return {'pitch': 65, 'r': r}
    rise = (sc['zmax_m'] - sc['zmin_m']) / (2 * sc['radius_m'])
    return {'pitch': 36 if rise >= RELIEF else 58, 'r': r}


def font(size):
    for p in ('/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'):
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default(size)


def watermark(im, lang='en'):
    """The name in rows across the whole picture, light enough to judge the land, plus a line in the corner."""
    TEXT, TAG = MARK[lang]
    w, h = im.size
    big, small = font(round(h * 0.042)), font(round(h * 0.02))
    layer = Image.new('RGBA', (2 * w, 2 * h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    tw = d.textlength(TEXT, font=big)
    for i, y in enumerate(range(0, 2 * h, round(h * 0.3))):
        for x in range(-round(tw), 2 * w, round(tw * 1.9)):
            d.text((x + (i % 2) * tw * 0.95, y), TEXT, font=big, fill=(255, 255, 255, 62), stroke_width=1, stroke_fill=(0, 0, 0, 34))
    layer = layer.rotate(18).crop((w // 2, h // 2, w // 2 + w, h // 2 + h))
    ImageDraw.Draw(layer).text((w * 0.97, h * 0.96), TAG, font=small, anchor='rs', fill=(255, 255, 255, 235), stroke_width=2, stroke_fill=(0, 0, 0, 120))
    return Image.alpha_composite(im.convert('RGBA'), layer).convert('RGB')


def make(scene, out, built_up=False, extra=(), lang='en'):
    build = hero_photo.build_dir(scene)
    cam = camera(json.load(open(os.path.join(build, 'scene.json'))), built_up)
    clean = os.path.splitext(out)[0] + '_clean.jpg'
    subprocess.run([sys.executable, os.path.join(HERE, 'hero_photo.py'), build, clean, '--size', '1920x1080',
                    '--pitch', str(cam['pitch']), '--r', str(cam['r']), *LINE[lang], *extra], check=True)
    watermark(Image.open(clean), lang).save(out, quality=88)
    os.remove(clean)            # only the marked picture stays, so the clean one is never mailed by mistake
    print('free still:', out, cam)


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('scene'); ap.add_argument('out'); ap.add_argument('--built-up', action='store_true')
    ap.add_argument('--lang', choices=['en', 'nl'], default='en', help='the language of the watermark')
    a, extra = ap.parse_known_args()
    make(a.scene, os.path.abspath(a.out), a.built_up, extra, a.lang)
