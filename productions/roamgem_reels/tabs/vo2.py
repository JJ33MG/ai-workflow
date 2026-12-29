"""Voice of an episode: python vo2.py <work> <episode>   (run with a python that has Kokoro, see voicekit.py)
Lines come from epN.json: [key, text, mood, pause AFTER it, speed, optional spoken spelling]. Writes <work>/vo/vo_f.wav + tl.json (atempo 1.07)."""
import json, os, subprocess, sys
here = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.abspath(f'{here}/../..'), os.environ.get('KOKORO_PM', '/tmp/claude-0/mincemeat/pm')]
from voicekit import narrate
W, EP = sys.argv[1:3]; L = json.load(open(f'{here}/ep{EP}.json'))['voice']; os.makedirs(f'{W}/vo', exist_ok=True); os.chdir(W); A = 1.07
r = narrate([dict(key=l[0], text=l[1], mood=l[2], pause=l[3], speed=l[4], **({"say": l[5]} if len(l) > 5 else {})) for l in L], "vo/vo.wav", voice=None)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'vo/vo.wav', '-af', f'atempo={A}', 'vo/vo_f.wav'], check=True)
tl = dict(total=round(r['total'] / A, 3), lines=[dict(key=l['key'], text=l['text'], start=round(l['start'] / A, 3), end=round(l['end'] / A, 3)) for l in r['lines']])
json.dump(tl, open('vo/tl.json', 'w'), indent=1); print(tl['total']); [print(l['key'], l['start'], l['end'], l['text']) for l in tl['lines']]
