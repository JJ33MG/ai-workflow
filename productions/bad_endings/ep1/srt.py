# Captions for YouTube, exactly the spoken words, from the film's own line list (timeline.json by chap.py)
import json
L=json.load(open("timeline.json")); f=lambda s:f"{int(s//3600):02d}:{int(s//60)%60:02d}:{int(s%60):02d},{int(round(s*1000))%1000:03d}"
with open("episode1.srt","w") as o:
    for i,(k,s,d,x) in enumerate(L):
        e=s+d-.04
        if len(x)>42:
            w=x.split(); j=min(range(1,len(w)),key=lambda j:abs(len(" ".join(w[:j]))-len(" ".join(w[j:])))); x=" ".join(w[:j])+"\n"+" ".join(w[j:])
        o.write(f"{i+1}\n{f(s+.08)} --> {f(e)}\n{x}\n\n")
print(len(L),L[-1])
