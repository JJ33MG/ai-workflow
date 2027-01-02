"""A card-free still that reads as an aerial photo: a fixed camera over a kept scene, then photo_grade.py.

    python3 make_order.py --prop-id 26394 --county Brewster --out out/brewster_26394/ --scene-only     # once: builds the scene
    python3 hero_photo.py brewster_26394 out/brewster_26394/hero_3200.jpg --r 9 --pitch 28 --az 200

--r      camera distance in parcel radii (far + long lens reads as a photo, close + wide as a game)
--pitch  degrees down: 60-75 over built-up ground (roofs then look like any aerial photo), 20-40 over open relief
--az     side the camera stands on, counted from the south (0 = south of the parcel, looking north; 90 = east; 180 = north)
--fov    vertical lens angle (default 22, the film uses 38)
--tx/--ty  metres the aim point is moved east / north of the parcel centre
--ve     vertical exaggeration (default 1.0 = the real relief; the film uses 1.3)
Grade options are those of photo_grade.py (--sat, --haze-top, ...). --raw keeps the ungraded PNG next to the result.
"""
import argparse
import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import photo_grade  # noqa: E402

CACHE = os.environ.get('PF_CACHE', '/tmp/pf_cache')


def build_dir(scene):
    for d in (scene, os.path.join(CACHE, 'work', scene + '_hero', 'build'), os.path.join(CACHE, 'work', scene, 'build')):
        if os.path.exists(os.path.join(d, 'mesh.bin')):
            return d
    sys.exit(f'no kept scene for {scene}: run make_order.py ... --scene-only first')


def query(a):
    q = dict(fmt='land', clean=1, still=1, hero=1, aa=1, an=16, hr=a.r, hp=a.pitch, hth=a.az, hfov=a.fov, htx=a.tx, hty=a.ty, ve=a.ve,
             og=a.glow, ow=a.line, oe=a.rim, of=a.fill, olg=a.line_gold, sh=a.shade, hz=a.haze, hzn=a.haze_near, hzf=a.haze_far)
    return ''.join(f'&{k}={v}' for k, v in q.items())


def parser():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('scene', help='slug of a kept scene (out dir name) or a build directory'); ap.add_argument('out')
    ap.add_argument('--size', default='3200x1800')
    ap.add_argument('--r', type=float, default=7); ap.add_argument('--pitch', type=float, default=35); ap.add_argument('--az', type=float, default=0)
    ap.add_argument('--fov', type=float, default=22); ap.add_argument('--tx', type=float, default=0); ap.add_argument('--ty', type=float, default=0)
    ap.add_argument('--ve', type=float, default=1.0)
    ap.add_argument('--line', type=float, default=1.4, help='outline width (1 = the film)'); ap.add_argument('--glow', type=float, default=0.1)
    ap.add_argument('--line-gold', type=float, default=0, help='0 = the cream line, 1 = golden yellow (next to pale roads)')
    ap.add_argument('--rim', type=float, default=0.35, help='dark rim beside the line'); ap.add_argument('--fill', type=float, default=0.1)
    ap.add_argument('--shade', type=float, default=0.5, help='relief shading from the height model (0 = only the photo)')
    ap.add_argument('--haze', type=float, default=0.55, help='distance haze at full strength'); ap.add_argument('--haze-near', type=float, default=1.0)
    ap.add_argument('--haze-far', type=float, default=4.5, help='haze starts / is full at this many camera distances')
    ap.add_argument('--raw', action='store_true'); ap.add_argument('--quality', type=int, default=92)
    for k, v in photo_grade.DEFAULTS.items():
        if not isinstance(v, tuple):
            ap.add_argument('--' + k.replace('_', '-'), type=type(v), default=v)
    return ap


def prepare(build):
    """The empty overlay and the environment the renderer needs."""
    if not os.path.exists(os.path.join(build, 'overlay.json')):
        json.dump({'loc': {'k': '', 't': '', 's': ''}, 'pin': '', 'cards': [], 'end': '', 'credit': []}, open(os.path.join(build, 'overlay.json'), 'w'))
    three = os.path.join(CACHE, 'three', 'node_modules', 'three')
    return dict(os.environ, NODE_PATH=subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True).stdout.strip(), PF_THREE=three)


def main():
    a = parser().parse_args()
    w, h = map(int, a.size.split('x'))
    build = build_dir(a.scene)
    env = prepare(build)
    os.makedirs(os.path.dirname(os.path.abspath(a.out)), exist_ok=True)
    with tempfile.TemporaryDirectory() as td:
        subprocess.run(['node', os.path.join(HERE, 'render.cjs'), 'stills', str(w), str(h), '0', td, build, query(a)], check=True, env=env)
        png = os.path.join(td, f'still_{w}x{h}_0000.png')
        if a.raw:
            import shutil
            shutil.copy(png, os.path.splitext(a.out)[0] + '_raw.png')
        photo_grade.grade_file(png, a.out, a.quality, **{k: getattr(a, k) for k, v in photo_grade.DEFAULTS.items() if not isinstance(v, tuple)})
    print(a.out)


if __name__ == '__main__':
    main()
