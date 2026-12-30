#!/usr/bin/env python3
"""One command from a folder to both films:
  python3 make_house.py <house.json file> <aerial build dir> <photo dir> <build dir> <out dir> [--draft] [--steps model,ground,photos,film,check,poster,render,sound,teaser] [--sizes 1920x1080,1080x1920]
  python3 make_house.py ... --steps film,check,render,sound,teaser --patch 9:13   after a changed text: only those seconds are rendered again
  python3 make_house.py ... --shot open|inside|roof_closing|rise|12.6:12.2 [--dur 2.4] [--clean | --labels] [--sizes 1080x1920]
                  one piece of the film for an ad (12.6:12.2 = backwards), without our name; --clean: no words, only the outline; --labels: only the room names and areas;
                  --down .15: everything that part of the picture lower, to leave room for words on top (not for the photographed rooms)
1 model   the house in 3D with its light (house3d.py)            2 ground  the land around it from the aerial photo (site_ground.py)
3 photos  every photographed room as a 3D picture (photo_room.py)  4 film    camera, texts and timing (film.py)
5 check   both formats, every half second: text off the picture, texts or labels on each other, the outline cut off -> checks.json
6 render  per format: with the maker's name, and "unbranded" without any name or mark (many MLS databases refuse branded media; the sources stay)
Then the music, soft whooshes, -14 LUFS, a poster still and a 15 s teaser. The aerial build dir comes from make_order.py (the flyover).
Working times per step go to times.json. Needs numpy, opencv, scipy, shapely, trimesh, embreex, ffmpeg."""
import argparse, json, os, shutil, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); NODE = os.path.join(HERE, '..', 'render.cjs')
MUSIC = 'https://assets.mixkit.co/music/184/184.mp3'          # Mixkit track 184, Mixkit Free License (see README); 118.0 beats a minute
def tools():
    """three.js, the fonts and playwright: taken from the environment, else fetched into the cache the way make_order.py does"""
    if all(os.path.isdir(os.environ.get(k, '')) for k in ('PF_THREE', 'PF_FONTS')) and os.environ.get('NODE_PATH'): return
    sys.path.insert(0, os.path.join(HERE, '..')); import make_order; os.environ.update(make_order.node_env())
def sh(*a, **k): return subprocess.run([str(v) for v in a], check=True, **k)
def loud(f):
    t = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr; return json.loads(t[t.rindex('{'):t.rindex('}') + 1])
def whooshes(film, wav, sr=48000):
    """our own soft air and wood sounds, made here from noise (no licence needed)"""
    import wave
    from scipy.signal import butter, sosfilt
    n = int((film['T'] + 1) * sr); x = np.zeros((n, 2)); g = np.random.default_rng(5)
    def air(t, d, lo, hi, a, pan=0):
        m = int(d * sr); u = np.linspace(0, 1, m); e = np.sin(np.pi * u**.8)**2; w = g.standard_normal((m, 2)); y = sosfilt(butter(2, [lo, hi], 'band', fs=sr, output='sos'), w, axis=0) * e[:, None] * a * [1 - pan, 1 + pan]; i = int((t - d * .45) * sr); j = max(0, -i); x[i + j:i + m] += y[j:len(x) - i]
    def knock(t, a):
        m = int(.22 * sr); u = np.arange(m) / sr; y = (np.sin(2 * np.pi * 92 * u) * np.exp(-u * 26) + .25 * sosfilt(butter(2, 700, fs=sr, output='sos'), g.standard_normal(m)) * np.exp(-u * 60)) * a; i = int(t * sr); x[i:i + m] += y[:max(0, len(x) - i), None]
    for k, t in film['sounds']:
        if k == 'roof': air(t + .8, 1.7, 180, 1100, .16)
        elif k == 'floor': air(t + .7, 1.5, 200, 1300, .14)
        elif k == 'room': air(t + .7, 1.5, 300, 2400, .10, .25)
        else: air(t + 1.2, 2.4, 140, 900, .15)
    if film['sounds'] and film.get('shots', {}).get('roof_closing'): knock(film['shots']['roof_closing'][1] - .2, .16)
    x = np.clip(x, -1, 1)
    with wave.open(wav, 'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(sr); f.writeframes((x * 32000).astype('<i2').tobytes())
def sound(silent, out, music, film, T, start=0.):
    w = out + '.wav'; whooshes(film, w); mix = f"[1:a]atrim={start}:{start + T},asetpts=PTS-STARTPTS,afade=t=in:d=0.5,afade=t=out:st={T - 2.2:.2f}:d=2.2,volume=-15dB[m];[2:a]atrim={start}:{start + T},asetpts=PTS-STARTPTS[s];[m][s]amix=2:duration=first:normalize=0[a]"; tmp = out + '.a.wav'
    sh('ffmpeg', '-v', 'error', '-y', '-i', silent, '-i', music, '-i', w, '-filter_complex', mix, '-map', '[a]', '-ar', 48000, tmp); L = loud(tmp)
    af = f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={L['input_i']}:measured_TP={L['input_tp']}:measured_LRA={L['input_lra']}:measured_thresh={L['input_thresh']}:offset={L['target_offset']}:linear=true,aresample=48000"
    sh('ffmpeg', '-v', 'error', '-y', '-i', silent, '-i', tmp, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', af, '-c:a', 'aac', '-b:a', '192k', '-t', f'{T:.3f}', '-movflags', '+faststart', out)
    for f in (w, tmp): os.remove(f)
    L = loud(out); return dict(lufs=float(L['input_i']), peak=float(L['input_tp']))
def small(f, T):
    """a copy of at most about 28 MB, to send"""
    k = int(min(6000, 27.5 * 8000 / T - 200)); a = ['nice', 'ffmpeg', '-v', 'error', '-y', '-i', f, '-c:v', 'libx264', '-preset', 'medium', '-b:v', f'{k}k', '-maxrate', f'{2 * k}k', '-bufsize', f'{4 * k}k', '-pix_fmt', 'yuv420p', '-passlogfile', f + '.log']
    sh(*a, '-pass', 1, '-an', '-f', 'null', '-'); sh(*a, '-pass', 2, '-c:a', 'copy', '-movflags', '+faststart', f[:-4] + '_send.mp4'); [os.remove(f + '.log' + e) for e in ('-0.log', '-0.log.mbtree')]
def render(size, out, build, q, log=True): w, h = size.split('x'); sh('nice', 'node', NODE, 'video', w, h, out, build, '&scene=house' + q, stdout=None if log else subprocess.DEVNULL)
def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    for a in ('house', 'aerial', 'photos', 'build', 'out'): ap.add_argument(a)
    ap.add_argument('--draft', action='store_true'); ap.add_argument('--steps', default='model,ground,photos,film,check,poster,render,sound,teaser'); ap.add_argument('--sizes', default='1920x1080,1080x1920'); ap.add_argument('--music'); ap.add_argument('--shot'); ap.add_argument('--dur', type=float); ap.add_argument('--clean', action='store_true'); ap.add_argument('--patch', default=''); ap.add_argument('--labels', action='store_true'); ap.add_argument('--down', type=float, default=0); ap.add_argument('--jobs', type=int, default=2)
    o = ap.parse_args(); H = json.load(open(o.house)); os.makedirs(o.build, exist_ok=True); os.makedirs(o.out, exist_ok=True); py = lambda s, *a: sh('nice', sys.executable, os.path.join(HERE, s), *a); times = {}; tools(); steps = [] if o.shot else o.steps.split(','); name = H['id'].replace('_', '-')
    if o.shot:
        F = json.load(open(f'{o.build}/film.json')); a, b = F['shots'][o.shot] if o.shot in F['shots'] else map(float, o.shot.split(':'))
        for s in o.sizes.split(','): f = f"{o.out}/{name}_{o.shot.replace(':', '-')}_{s}.mp4"; render(s, f, o.build, f"&T={F['T']}&from={a}&to={b}&still=1&brand=0" + (f'&dur={o.dur}' if o.dur else '') + ('&clean=1' if o.clean or o.labels else '') + ('&labels=1' if o.labels else '') + (f'&down={o.down}' if o.down else '')); print(f)
        return
    def step(n, fn):
        if n in steps: t = time.time(); fn(); times[n] = round(time.time() - t)
    plan = any(f['rooms'] for f in H['floors'])
    def model():
        py('house3d.py', o.house, o.build, *(['--density', '.16', '--spp', '24'] if o.draft else ['--density', '.095', '--spp', '72']), *([] if plan else ['--states', 'closed']))
        if not plan:
            for s in ('upper', 'ground'): sh('cp', f'{o.build}/lm_closed.png', f'{o.build}/lm_{s}.png')      # never seen: without a plan the house stays shut
    def photos():
        with ThreadPoolExecutor(o.jobs) as ex: list(ex.map(lambda r: py('photo_room.py', o.house, r, o.photos, o.build), H.get('photos', {})))
    step('model', model); step('ground', lambda: py('site_ground.py', o.house, o.aerial, o.build)); step('photos', photos); step('film', lambda: py('film.py', o.house, o.build)); F = json.load(open(f'{o.build}/film.json')); T = F['T']; rep = dict(house=H['title'], seconds=T, ok=True, formats={}); old = f'{o.out}/checks.json'; rep = json.load(open(old)) if 'check' not in steps and os.path.exists(old) else rep; tf = f'{o.out}/times.json'; times.update({k: v for k, v in (json.load(open(tf)) if os.path.exists(tf) else {}).items()})
    def check():
        for s in o.sizes.split(','):
            f = f'{o.build}/check_{s}.json'; w, h = s.split('x'); sh('nice', 'node', NODE, 'check', w, h, f, o.build, f'&scene=house&T={T}', stdout=subprocess.DEVNULL); R = json.load(open(f)); bad = {}
            for r in R:
                for k in r['out'] + r['hit']: bad.setdefault(k, []).append(r['t'])
            rep['formats'][s] = dict(moments=len(R), problems=[dict(what=k, at=[min(v), max(v)]) for k, v in bad.items()]); rep['ok'] &= not bad
        json.dump(rep, open(f'{o.out}/checks.json', 'w'), indent=1); print('check', 'ok' if rep['ok'] else json.dumps(rep['formats']))
    step('check', check)
    def films():
        music = o.music or f'{o.build}/music_184.mp3'
        if not os.path.exists(music): sh('curl', '-sf', '-m', '120', '-o', music, MUSIC)
        cut = round((F['brand']['a'] - .1) * 30) / 30; J = [(s, b) for s in o.sizes.split(',') for b in ('shared', 'brand', 'plain')]; part = lambda s, b: f'{o.build}/part_{s}_{b}.mp4'
        def one(j): s, b = j; render(s, part(s, b), o.build, f'&T={T}&from=0&to={cut}' if b == 'shared' else f"&T={T}&from={cut}&to={T}&brand={int(b == 'brand')}")
        def patch(s):
            """only the seconds that changed: a new piece between two key frames of the shared part, the rest copied"""
            a, b = [float(v) for v in o.patch.split(':')]; p = part(s, 'shared'); d = f'{o.build}/patch_{s}'; os.makedirs(d, exist_ok=True)
            K = [round(float(l.split(',')[0]) * 30) for l in subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'packet=pts_time,flags', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout.split() if ',K' in l]; n = round(cut * 30)
            k0 = max(k for k in K if k <= a * 30); k1 = min([k for k in K if k >= b * 30] or [n]); at = [k for k in (k0, k1) if 0 < k < n]
            sh('ffmpeg', '-v', 'error', '-y', '-i', p, '-c', 'copy', '-f', 'segment', '-segment_frames', ','.join(map(str, at)), '-reset_timestamps', 1, f'{d}/%d.mp4')
            render(s, f'{d}/new.mp4', o.build, f'&T={T}&from={k0 / 30}&to={k1 / 30}'); L = ([f'{d}/0.mp4'] if k0 else []) + [f'{d}/new.mp4'] + ([f'{d}/{len(at)}.mp4'] if k1 < n else [])
            open(f'{d}/l.txt', 'w').write(''.join(f"file '{os.path.abspath(f)}'\n" for f in L)); sh('ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', 0, '-i', f'{d}/l.txt', '-c', 'copy', f'{d}/all.mp4')
            c = int(subprocess.run(['ffprobe', '-v', 'error', '-count_packets', '-select_streams', 'v', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', f'{d}/all.mp4'], capture_output=True, text=True).stdout)
            if c != n: raise SystemExit(f'patch: {c} frames, expected {n}')
            os.replace(f'{d}/all.mp4', p); shutil.rmtree(d)
        with ThreadPoolExecutor(o.jobs) as ex: list(ex.map(patch, o.sizes.split(',')) if o.patch else ex.map(one, J))
    def sounds():
        music = o.music or f'{o.build}/music_184.mp3'; part = lambda s, b: f'{o.build}/part_{s}_{b}.mp4'
        for s in o.sizes.split(','):
            for b in ('brand', 'plain'):
                l = f'{o.build}/list.txt'; open(l, 'w').write(''.join(f"file '{os.path.abspath(part(s, p))}'\n" for p in ('shared', b))); raw = f'{o.build}/raw_{s}.mp4'; out = f"{o.out}/{name}_{s}{'' if b == 'brand' else '_unbranded'}.mp4"
                sh('ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', 0, '-i', l, '-c', 'copy', raw); rep['formats'].setdefault(s, {}).setdefault('sound', {})[os.path.basename(out)] = q = sound(raw, out, music, F, T); rep['ok'] = bool(rep['ok'] and abs(q['lufs'] + 14) <= .7 and q['peak'] <= -1); os.remove(raw); small(out, T)
        json.dump(rep, open(f'{o.out}/checks.json', 'w'), indent=1)
    def teaser():
        B = 60 / 118.; q = lambda t: round(t * 30) / 30; L = F['labels']; P = F['photos']; c = F['cards']; end = next((k for k in c if k.get('end')), None); seg = [(c[1]['a'] - .05, 8)]
        if '0' in L: seg.append((L['0'][0] - B, 6))
        seg += [(p['t'][0] - .3, n) for p, n in zip(P[:1] + P[2:3], (6, 4))]; seg.append(((end or c[-1])['a'] + .1, 5))
        for s in o.sizes.split(','):
            for b in ('', '_unbranded'):
                src = f'{o.out}/{name}_{s}{b}.mp4'; f = ''.join(f'[0:v]trim={q(a):.4f}:{q(a) + q(n * B):.4f},setpts=PTS-STARTPTS[v{i}];' for i, (a, n) in enumerate(seg)) + ''.join(f'[v{i}]' for i in range(len(seg))) + f'concat={len(seg)}:v=1:a=0[v]'; raw = f'{o.build}/raw_t.mp4'; T2 = sum(q(n * B) for _, n in seg)
                sh('nice', 'ffmpeg', '-v', 'error', '-y', '-i', src, '-filter_complex', f, '-map', '[v]', '-c:v', 'libx264', '-crf', 17, '-pix_fmt', 'yuv420p', '-r', 30, raw); sound(raw, f'{o.out}/{name}_teaser_{s}{b}.mp4', o.music or f'{o.build}/music_184.mp3', dict(T=T2 + 1, sounds=[]), T2, .488); os.remove(raw)
    def poster():
        if not F['shots'].get('open'): return
        t = round(F['shots']['open'][0] + 1, 2)
        for s, z in (('3200x1800', ''), ('1800x3200', '')): w, h = s.split('x'); sh('nice', 'node', NODE, 'stills', w, h, t, o.build, o.build, '&scene=house&still=1&jpg=1', stdout=subprocess.DEVNULL); g = f'{o.build}/still_{s}_{t:04}.jpg'; g = g if os.path.exists(g) else sorted((os.path.join(o.build, q) for q in os.listdir(o.build) if q.startswith(f'still_{s}_')), key=os.path.getmtime)[-1]; shutil.move(g, f'{o.out}/{name}_poster_{s}.jpg')
    step('poster', poster); step('render', films); step('sound', sounds); step('teaser', teaser); json.dump(times, open(f'{o.out}/times.json', 'w')); print('seconds per step', times)
if __name__ == '__main__': main()
