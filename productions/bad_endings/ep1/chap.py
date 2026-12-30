import importlib, sys, json
b=0; L=[]
for a in ("act","act2","act3","act4"):
    m=importlib.import_module(a); o,t=m.plan(); n=round(t*30)
    for k,s,d,*r in o: L.append((k,round(b+s,2),round(d,2),r[-1]))
    print(a, round(t,2)); b+=t
json.dump(L,open("timeline.json","w"))
for k,s,d,x in L:
    if k in "O001 O009 Q001 Q012 Q020 Q044 Q070 Q086 Q101 B001 B010 B028 B045 B069 B076 V001 C001 C018 C030 C042 C062 C077 W001 W017 W036 W043 W053 W064 W078 W088 F001 F007 F018 F029 F032 F034".split(): print(f"{int(s//60)}:{int(s%60):02d}",k,d,x)
