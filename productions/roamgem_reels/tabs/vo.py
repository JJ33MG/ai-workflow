import sys,json; sys.path[:0]=["/home/user/ai-workflow/productions","/tmp/claude-0/mincemeat/pm"]
from voicekit import narrate
L=[("h1","Tom has thirty-one tabs open for Lake Bled.","build",.3,1.06),
("n1","Nina has one.","dry",.35,1.0),
("p1","Venice to Bled, three days.","plain",.1,1.06),("p2","Every day, planned.","punch",.3,1.0),
("r1","Tom's tab nine says left.","plain",.1,1.06),("r2","Tab twelve says right.","ask",.4,1.06),
("g1","Her plan stops here.","hush",.5,1.0),("g2","Four point nine stars.","build",.25,1.0),("g3","Tom stops too. For directions.","dry",.4,1.04),
("s1","Night one. Her plan lists three hotels.","plain",.15,1.06),("s2","His was in tab nineteen.","tense",.2,1.06),("s3","Sold out.","punch",.4,.96),
("c1","Day one costs her a hundred and sixty-four euros, hotel included.","plain",.15,1.06),("c2","His spreadsheet says error.","dry",.4,1.0),
("d1","Nine a.m. Her plan says: take the boat.","build",.15,1.06),("d2","His says: best time, seven a.m.","dry",.45,1.04),
("e1","So Tom closes the laptop.","hush",1.6,1.04),("e3","Don't, Tom.","dry",.55,1.0),
("z1","Plan yours free, at roam gem dot com.","plain",1.5,1.02)]
v=sys.argv[1] if len(sys.argv)>1 else None
r=narrate([dict(key=k,text=t,mood=m,pause=p,speed=sp) for k,t,m,p,sp in L],"vo/vo.wav",voice=(v or None))
print(r["total"]); [print(l["key"],l["start"],l["end"],l["text"]) for l in r["lines"]]
