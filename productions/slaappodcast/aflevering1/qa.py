import json,numpy as np,soundfile as sf,re,subprocess
x,s=sf.read('master.wav'); tl=json.load(open('timeline.json')); m=x.mean(1)
db=lambda a:20*np.log10(np.sqrt((a**2).mean())+1e-9)
print('per min voice rms', [round(np.mean([db(m[int(l['start']*s):int(l['end']*s)]) for l in tl if k*60<=l['start']<k*60+60] or [0]),1) for k in range(11)])
v=[db(m[int(l['start']*s):int(l['end']*s)]) for l in tl]; print('biggest step between sentences dB',round(max(abs(np.diff(v))),1))
g=[db(m[int((a['end']+.2)*s):int((b['start']-.1)*s)]) for a,b in zip(tl,tl[1:])]; print('gap floor dB',round(min(g),1),round(max(g),1))
d2=np.abs(np.diff(m,2)); # click: isolated 2nd-difference spike against its 20ms surroundings
w=960; n=len(d2)//w; b=d2[:n*w].reshape(n,w); r=b.max(1)/(np.sqrt((b**2).mean(1))+1e-9); i=np.argsort(-r)[:6]; print('spikiest 20ms',[(round(k*w/s,2),round(r[k],1),round(b[k].max(),4)) for k in i])
print('first ms of each sentence dB max',round(max(db(m[int(l['start']*s):int(l['start']*s)+240]) for l in tl),1))
print('gaps',[round(b['start']-a['end'],2) for a,b in zip(tl,tl[1:])][:6],'...',[round(b['start']-a['end'],2) for a,b in zip(tl,tl[1:])][-6:])
W=[len(l['text'].split())/(l['end']-l['start'])*60 for l in tl]; print('wpm first/last 20',np.mean(W[:20]),np.mean(W[-20:]))
