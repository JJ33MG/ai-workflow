import sys,os,hashlib,time,numpy as np,soundfile as sf
sys.path[:0]=['/home/user/ai-workflow/productions','/dev/shm/slaap2']
import voicekit as v
from text import P,say
from plan import speed
k=v._kokoro(); st=v._style(v.VOICE); os.makedirs('c',exist_ok=True); t=time.time(); d=0
for i,p in enumerate(P):
    for s in p:
        sp=speed(i); f='c/'+hashlib.sha1(f'{say(s)}|{sp}'.encode()).hexdigest()[:14]+'.wav'
        if os.path.exists(f): continue
        x,sr=k.create(say(s),voice=st,speed=sp,lang='en-gb',trim=False); sf.write(f,x,sr,subtype='FLOAT'); d+=len(x)/sr
    print(i,round(d),round(time.time()-t),flush=True)
