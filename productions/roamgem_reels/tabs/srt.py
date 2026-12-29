"""python3 srt.py <work> <out.srt>: captions from the voice's own timing (vo/tl.json); a line never touches the next one."""
import json, sys, textwrap
tl = json.load(open(sys.argv[1] + '/vo/tl.json')); L = tl['lines']; f = lambda s: '%02d:%02d:%02d,%03d' % (s // 3600, s % 3600 // 60, s % 60, round(s % 1 * 1000) % 1000)
out = []
for i, l in enumerate(L):
    z = min(max(l['end'] + .25, l['start'] + 1), L[i + 1]['start'] - .04 if i + 1 < len(L) else tl['total'])
    out.append(f"{i + 1}\n{f(l['start'])} --> {f(z)}\n" + '\n'.join(textwrap.wrap(l['text'].replace('roam gem dot com', 'roamgem.com'), 42, break_on_hyphens=False)) + '\n')
open(sys.argv[2], 'w').write('\n'.join(out)); print(open(sys.argv[2]).read())
