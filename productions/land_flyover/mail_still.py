#!/usr/bin/env python3
"""The preview still of a broker's OWN listing for a cold mail: full size and a 960 px mail version (shown at 480).

  python3 nc_order.py --county Bertie --parno 6838608632 --scene-only --out out/own_x/       # or us_order.py / make_order.py --scene-only
  python3 mail_still.py own_x out/own_x/ --r 5.4 --pitch 50 --az 100                         # writes full.jpg and mail.jpg

Only for a parcel that is proven: a tax id, map or coordinates on the listing page itself AND official acres within 3% of
the listed acres (src/lib/plotStills.ts checkOwnStill refuses the rest). Several parcels: --parcel A+B+C, never one of them.
ALWAYS lay the outline over the map on the listing page. Rural parcel maps can lie tens of metres beside the aerial photo;
--shift E,N (metres) puts the outline where the listing's own map has it, and the mail then says so (placed: "listing_map").
"""
import argparse, io, json, os, subprocess, sys, tempfile
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import free_still, hero_photo  # noqa: E402

TEXT, MAX = 'PlotFlight preview', 150_000


def watermark(im):
    """Readable, but never over the outline's detail: once, faint, across the middle, and once in the corner."""
    w, h = im.size
    layer = Image.new('RGBA', im.size, (0, 0, 0, 0))
    ImageDraw.Draw(layer).text((w / 2, h / 2), TEXT, font=free_still.font(round(h * 0.085)), anchor='mm', fill=(255, 255, 255, 70), stroke_width=2, stroke_fill=(0, 0, 0, 30))
    layer = layer.rotate(18, center=(w / 2, h / 2))
    ImageDraw.Draw(layer).text((w * 0.975, h * 0.955), TEXT, font=free_still.font(round(h * 0.036)), anchor='rs', fill=(255, 255, 255, 235), stroke_width=2, stroke_fill=(0, 0, 0, 130))
    return Image.alpha_composite(im.convert('RGBA'), layer).convert('RGB')


def mail_jpeg(im, limit=MAX):
    """960 px wide, the best quality that stays under the limit."""
    small = im.resize((960, round(im.height * 960 / im.width)), Image.LANCZOS)
    for q in range(88, 48, -3):
        b = io.BytesIO(); small.save(b, 'JPEG', quality=q, optimize=True, progressive=True)
        if b.tell() <= limit:
            return b.getvalue()
    raise SystemExit(f'does not fit in {limit} bytes')


def shifted(build, east, north, dest):
    """The same scene with only the outline moved."""
    for f in os.listdir(build):
        if f != 'scene.json':
            os.symlink(os.path.join(build, f), os.path.join(dest, f))
    sc = json.load(open(os.path.join(build, 'scene.json')))
    for k in ('poly', 'poly_shader'):
        sc[k] = [[x + east, y + north] for x, y in sc[k]]
    json.dump(sc, open(os.path.join(dest, 'scene.json'), 'w'))
    return dest


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('scene'); ap.add_argument('out'); ap.add_argument('--shift', default='0,0', help='metres east,north; write it as --shift=68,-3')
    ap.add_argument('--line', default='2'); a, extra = ap.parse_known_args()
    east, north = (float(x) for x in a.shift.split(','))
    os.makedirs(a.out, exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        build = hero_photo.build_dir(a.scene)
        if east or north:
            os.makedirs(os.path.join(td, 's')); build = shifted(build, east, north, os.path.join(td, 's'))
        clean = os.path.join(td, 'clean.jpg')
        subprocess.run([sys.executable, os.path.join(HERE, 'hero_photo.py'), build, clean, '--size', '1920x1080', '--line', a.line, '--rim', '0.6', '--fill', '0.1', '--line-gold', '1', *extra], check=True)
        im = watermark(Image.open(clean).convert('RGB'))
    im.save(os.path.join(a.out, 'full.jpg'), quality=90)
    b = mail_jpeg(im); open(os.path.join(a.out, 'mail.jpg'), 'wb').write(b)
    print('mail still:', os.path.join(a.out, 'mail.jpg'), len(b), 'bytes')
