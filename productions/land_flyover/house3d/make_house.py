#!/usr/bin/env python3
"""Everything for one house: python3 make_house.py houses/<x>.json <aerial build dir> <photo dir> <build dir> [--draft]
1 the house in 3D with its light  2 the ground around it from the aerial photo  3 every photographed room
Then write the film (films/<x>.py) and render: node ../render.cjs video 1280 720 out.mp4 <build dir> "&scene=house&T=19"
Needs numpy, opencv, scipy, shapely, trimesh, embreex."""
import json, os, shutil, subprocess, sys
def main(house, aerial, photos, out, *flags):
    here = os.path.dirname(os.path.abspath(__file__)); H = json.load(open(house)); os.makedirs(out, exist_ok=True); run = lambda s, *a: subprocess.run([sys.executable, os.path.join(here, s), *a], check=True)
    plan = any(f['rooms'] for f in H['floors']); q = ['--density', '.16', '--spp', '32'] if '--draft' in flags else ['--density', '.095', '--spp', '72']
    run('house3d.py', house, out, *q, *([] if plan else ['--states', 'closed']))
    if not plan:
        for s in ('upper', 'ground'): shutil.copy(f'{out}/lm_closed.png', f'{out}/lm_{s}.png')      # never seen: without a plan the house stays shut
    for a, b in (('tex1', 'aer1_tex1'), ('tex2', 'aer2_tex2')): shutil.copy(f'{aerial}/{a}.jpg', f'{out}/{b}.jpg')
    run('site_ground.py', house, aerial, out)
    for r in H.get('photos', {}): run('photo_room.py', house, r, photos, out)
if __name__ == '__main__': main(*sys.argv[1:])
