import hashlib,json,re,subprocess,sys,numpy as np,soundfile as sf
sys.path.insert(0,'/dev/shm/slaap2')
from text import P,say
from plan import *
SR=24000; W=240; rng=np.random.default_rng(7)
def env(x): n=len(x)//W; return np.sqrt((x[:n*W].reshape(n,W)**2).mean(1)+1e-12)
def cut(x):
    e=env(x); on=np.where(e>e.max()*.006)[0]          # -44 dB below the loudest 10 ms
    a=max(0,on[0]*W-int(.07*SR)); b=min(len(x),(on[-1]+1)*W+int(.22*SR)); lead=(on[0]*W)/SR
    y=x[a:b].copy(); f=int(.03*SR); g=int(.16*SR)
    y[:f]*=np.sin(np.linspace(0,np.pi/2,f))**2; y[-g:]*=np.cos(np.linspace(0,np.pi/2,g))**2
    return y,lead
def rms(y): e=env(y); return np.sqrt((e[e>e.max()*.1]**2).mean())
parts=[np.zeros(int(3.5*SR))]; t=3.5; tl=[]; leads=[]
for i,p in enumerate(P):
    ps,pp=pauses(i)
    for j,s in enumerate(p):
        x,_=sf.read('c/'+hashlib.sha1(f'{say(s)}|{speed(i)}'.encode()).hexdigest()[:14]+'.wav')
        y,l=cut(x); leads.append(l); y=y*(.08/rms(y))*10**(level(i)/20); gap=pp if j==len(p)-1 else ps
        tl.append(dict(p=i,text=s,start=round(t,2),end=round(t+len(y)/SR,2))); parts+=[y,np.zeros(int(gap*SR))]; t+=(len(y)+int(gap*SR))/SR
parts.append(np.zeros(int(14*SR))); x=np.concatenate(parts); n=len(x)
print('min lead s',min(leads),'len',n/SR,'words',sum(len(s.split()) for p in P for s in p))
json.dump(tl,open('timeline.json','w'),indent=0)
sf.write('voice.wav',x,SR,subtype='FLOAT')
subprocess.run(['ffmpeg','-v','error','-y','-i','voice.wav','-af','highpass=f=60,aresample=48000:resampler=soxr','-c:a','pcm_f32le','v48.wav'],check=False) 
if not __import__('os').path.exists('v48.wav'): subprocess.run(['ffmpeg','-v','error','-y','-i','voice.wav','-af','highpass=f=60,aresample=48000','-c:a','pcm_f32le','v48.wav'],check=True)
v,_=sf.read('v48.wav'); S=48000; n=len(v)
# distant rain: our own noise, darkened, no drops, very slow swell
N2=2**int(np.ceil(np.log2(n))); f=np.fft.rfftfreq(N2,1/S); H=(np.maximum(f,150)/500)**-.75/np.sqrt(1+(180/np.maximum(f,1))**6)/np.sqrt(1+(f/4500)**4)
def noise(): r=np.fft.irfft(np.fft.rfft(rng.standard_normal(N2))*H,N2)[:n]; return r/r.std()
m=noise(); st=np.stack([m*.75+noise()*.66,m*.75+noise()*.66],1)
tt=np.arange(n)/S; sw=10**((.8*np.sin(2*np.pi*tt/47)+.6*np.sin(2*np.pi*tt/31+1))/20)
fd=np.minimum(np.clip(tt/5,0,1),np.clip((tt[-1]-tt)/13,0,1)); fd=np.sin(fd*np.pi/2)**2
bed=st*(10**(-49/20)*sw*fd)[:,None]
def lufs(a):
    sf.write('m.wav',a,S,subtype='FLOAT'); e=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i','m.wav','-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',e)[-1]),float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS',e)[-1])
vv=np.stack([v,v],1); g=-19.6-lufs(vv)[0]
sf.write('m.wav',vv*10**(g/20)+bed,S,subtype='FLOAT')
subprocess.run(['ffmpeg','-v','error','-y','-i','m.wav','-af','aresample=192000,alimiter=limit=0.6:attack=5:release=120:level=0,aresample=48000','-c:a','pcm_f32le','master.wav'],check=True)
a,_=sf.read('master.wav'); print('gain',g,'master',lufs(a),'limited dB',20*np.log10(np.abs(vv*10**(g/20)).max()/.6))
out='/tmp/claude-0/s/653606993107/scratchpad/slaap/episode.mp3'
subprocess.run(['ffmpeg','-v','error','-y','-i','master.wav','-af','volume=0.5dB','-ar','44100','-c:a','libmp3lame','-b:a','160k','-metadata','title=The Lamplighter (trial episode)',out],check=True)
