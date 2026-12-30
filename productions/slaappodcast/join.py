import re,numpy as np,soundfile as sf
S='/tmp/claude-0/s/653606993107/scratchpad/slaap/ep1/script.md'; t=open(S).read()
body=t.split('---',1)[1]; SR=24000; a=[np.zeros(int(1*SR))]; first=True; marks=[]; n=SR
for m in re.finditer(r'^## (.+)$|^\*\*(\d+)\*\*',body,re.M):
    if m.group(1):
        if not first: a.append(np.zeros(int(2.5*SR))); n+=int(2.5*SR)
        first=False; marks.append((n/SR,m.group(1)))
    else:
        x=sf.read(f'ep1/{int(m.group(2)):03d}.wav')[0]; a.append(x); n+=len(x)
a.append(np.zeros(4*SR)); x=np.concatenate(a).astype('float32'); sf.write('ep1.wav',x,SR); print(len(x)/SR/60)
for s,h in marks: print(f'{int(s//60):02d}:{int(s%60):02d} {h}')
