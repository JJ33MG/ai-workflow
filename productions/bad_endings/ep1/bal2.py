import act2 as act,sys,numpy as np,soundfile as sf
P,T=act.plan(); m,sr=sf.read(sys.argv[1]); m=m.mean(1); vs={c:sf.read(f"vo/vo_{c}.wav")[0] for c in "BV"}
vo=np.zeros(len(m)+9600)
for c,t0 in (("B",0),("V",252.875)): i=int(t0*sr); x=vs[c]; x=x if x.ndim==1 else x.mean(1); x=x[:len(m)-i]; vo[i:i+len(x)]+=x
q=slice(50*sr,60*sr); lag=max(range(-1500,1500),key=lambda l:abs(m[q]@vo[50*sr+l:60*sr+l])); vo=np.roll(vo,-lag)[:len(m)]
g=(m@vo)/(vo@vo); r=m-g*vo; d=lambda x:20*np.log10(np.sqrt((x**2).mean())+1e-9); o=[]
for k,t,du,*_ in P:
    a,b=int(t*sr),int((t+du)*sr); v=vo[a:b]*g; w=np.convolve(np.abs(v)>.01,np.ones(4800),"same")>0; o.append((round(float(d(v[w])-d(r[a:b][w])),1),k,round(float(d(r[a:b])))))
o.sort(); print("lag",lag,"g",g); print(o[:16]); print(np.median([x[0] for x in o])); print("quietest",sorted(o,key=lambda x:x[2])[:6])
