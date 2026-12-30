import json,sys,numpy as np,soundfile as sf; sys.path.insert(0,"/home/user/ai-workflow/productions")
import voicekit as V
def rep(name,wav,js):
    x,sr=sf.read(wav); x=x if x.ndim==1 else x.mean(1); L=json.load(open(js))["lines"]; C=[];S=[];P=[];R=[];W=0;D=0;J=0
    for i,l in enumerate(L):
        y=x[int(l["start"]*sr):int(l["end"]*sr)].astype(np.float64); c,s,j=V.contour(y,sr); d=l["end"]-l["start"]; n=len(l["text"].split()); W+=n; D+=d; J+=j
        C.append(c);S.append(s);R.append(20*np.log10(np.sqrt((y**2).mean())+1e-9))
        if i+1<len(L): P.append(L[i+1]["start"]-l["end"])
    k=[np.corrcoef(a,b)[0,1] for a,b in zip(C,C[1:]) if a.std()>0 and b.std()>0]; T=L[-1]["end"]
    print(f"{name}: {T/60:.2f} min, {W} words, {W/T*60:.0f} wpm with pauses, {W/D*60:.0f} speaking; pitch spread {np.median(S):.1f} st; neighbour tunes alike {np.mean(k):.2f}; loudness varies {np.std(R):.1f} dB; pauses {min(P):.2f}-{max(P):.2f} s (sd {np.std(P):.2f}); jumps {J}",flush=True)
    return [(l["key"],l["text"],round(s,1)) for l,s in zip(L,S) if s<2]
rep("proof","/tmp/claude-0/be2/vo/vo.wav","/tmp/claude-0/be2/vo/vo.json")
flat=[]
for k in sys.argv[1]: flat+=rep(k,f"vo/vo_{k}.wav",f"vo/vo_{k}.json")
print("flat lines",flat)
