#!/usr/bin/env python3
"""The free preview of an order: one 1920x1080 picture in the photo look of the site and a silent 6-second clip of the same
view (preview_clip.mp4, 1280x720, under 8 MB so it fits in the mail), both with a watermark.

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
import tempfile

import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import hero_photo  # noqa: E402
import photo_grade  # noqa: E402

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


def mark_layer(size, lang='en'):
    TEXT, TAG = MARK[lang]
    w, h = size
    big, small = font(round(h * 0.042)), font(round(h * 0.02))
    layer = Image.new('RGBA', (2 * w, 2 * h), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    tw = d.textlength(TEXT, font=big)
    for i, y in enumerate(range(0, 2 * h, round(h * 0.3))):
        for x in range(-round(tw), 2 * w, round(tw * 1.9)):
            d.text((x + (i % 2) * tw * 0.95, y), TEXT, font=big, fill=(255, 255, 255, 62), stroke_width=1, stroke_fill=(0, 0, 0, 34))
    layer = layer.rotate(18).crop((w // 2, h // 2, w // 2 + w, h // 2 + h))
    ImageDraw.Draw(layer).text((w * 0.97, h * 0.96), TAG, font=small, anchor='rs', fill=(255, 255, 255, 235), stroke_width=2, stroke_fill=(0, 0, 0, 120))
    return layer


def watermark(im, lang='en'):
    """The name in rows across the whole picture, light enough to judge the land, plus a line in the corner."""
    return Image.alpha_composite(im.convert('RGBA'), mark_layer(im.size, lang)).convert('RGB')


CLIP_S, CLIP_SIZE, FPS, MAX_CLIP_MB = 6, (1280, 720), 30, 8
SWEEP, PUSH = 26, 0.16       # degrees round the property and how much nearer, over the whole clip: calm enough to judge the land


def clip(scene, out, built_up=False, extra=(), lang='en'):
    """The same view, moving: the camera glides round while the boundary draws itself. Every frame is graded and marked; a
    frame without the mark is never written to disk as a film the customer could get."""
    build = hero_photo.build_dir(scene)
    cam = camera(json.load(open(os.path.join(build, 'scene.json'))), built_up)
    a = hero_photo.parser().parse_args([build, out, '--pitch', str(cam['pitch']), '--r', str(cam['r']), *LINE[lang], *extra])
    w, h = CLIP_SIZE
    look = {k: getattr(a, k) for k, v in photo_grade.DEFAULTS.items() if not isinstance(v, tuple)}
    look['grain'] = 0       # a fixed grain over a moving picture looks like a dirty screen
    layer = np.asarray(mark_layer(CLIP_SIZE, lang), dtype=np.float32) / 255
    alpha, ink = layer[..., 3:], layer[..., :3]
    with tempfile.TemporaryDirectory() as td:
        raw = os.path.join(td, 'raw.mp4')
        subprocess.run(['node', os.path.join(HERE, 'render.cjs'), 'video', str(w), str(h), raw, build,
                        hero_photo.query(a) + f'&T={CLIP_S}&hclip={CLIP_S}&hsw={SWEEP}&hpush={PUSH}'], check=True, env=hero_photo.prepare(build))
        src = subprocess.Popen(['ffmpeg', '-v', 'error', '-i', raw, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
        dst = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{w}x{h}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264',
                                '-preset', 'slow', '-crf', '21', '-maxrate', '9M', '-bufsize', '9M', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
        n = 0
        while len(b := src.stdout.read(w * h * 3)) == w * h * 3:
            g = photo_grade.grade(np.frombuffer(b, np.uint8).reshape(h, w, 3).astype(np.float32) / 255, **look)
            dst.stdin.write(((g * (1 - alpha) + ink * alpha) * 255 + .5).astype(np.uint8).tobytes()); n += 1
        dst.stdin.close()
        if src.wait() or dst.wait() or n != CLIP_S * FPS:
            raise SystemExit(f'the clip has {n} of {CLIP_S * FPS} frames')
    mb = os.path.getsize(out) / 1e6
    if mb > MAX_CLIP_MB:
        raise SystemExit(f'the clip is {mb:.1f} MB: too heavy for a mail')
    print(f'free clip: {out} {mb:.1f} MB', cam)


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
    clip(a.scene, os.path.join(os.path.dirname(os.path.abspath(a.out)), 'preview_clip.mp4'), a.built_up, extra, a.lang)
