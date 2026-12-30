import json,re,difflib,soundfile as sf,numpy as np
from pocketsphinx import Decoder
tl=json.load(open('timeline.json')); x,sr=sf.read('q.wav'); d=Decoder(samprate=16000,loglevel='FATAL')
N=lambda s:re.sub(r"[^a-z' ]"," ",s.lower()).split()
tot=ok=0; res=[]
for l in tl:
    a=x[int((l['start']-.35)*sr):int((l['end']+.35)*sr)]; a=(a/np.abs(a).max()*20000).astype(np.int16)
    d.start_utt(); d.process_raw(a.tobytes(),False,True); d.end_utt(); h=d.hyp().hypstr if d.hyp() else ''
    r,g=N(l['text']),N(h); m=sum(b.size for b in difflib.SequenceMatcher(None,r,g).get_matching_blocks()); tot+=len(r); ok+=m; res.append((m/len(r),l['start'],l['text'],h))
    f=int(r[0]==(g or [''])[0]); res[-1]+=(f,); print(len(res),flush=True) if len(res)%20==0 else 0
print('words',tot,'matched',ok,round(ok/tot,3),'first word ok',sum(r[4] for r in res),'/',len(res))
for r in sorted(res)[:22]: print(round(r[0],2),r[1],r[2],'=>',r[3])
