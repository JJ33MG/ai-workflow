import sys,json; sys.path.insert(0,"/home/user/ai-workflow/productions")
from voicekit import narrate
L=[("a1","This carriage holds the most powerful man in China.","tense",.25),
("a2","He has been dead for weeks.","punch",.4),
("a3","But nobody will mention the smell.","dry",.45),
("c1","Qin Shi Huang crushed every rival kingdom.","build",.25),
("d1","But one enemy refused to surrender. Death.","tense",.35),
("e1","So he sent ships to find the elixir of life.","build",.25),
("e2","They never came back.","punch",.25),
("e3","A very sensible crew.","dry",.35),
("f1","So his alchemists made him pills instead.","plain",.2),
("f2","Tradition says they were full of mercury.","hush",.35),
("g1","They were meant to make him immortal.","build",.35),
("g2","They probably did the opposite.","dry",.5),
("h1","Then, on a journey, in summer, the emperor died.","hush",.45),
("i1","His ministers feared a revolt.","tense",.2),
("i2","So they told nobody.","punch",.35),
("j1","They even kept serving him dinner.","dry",.4),
("k1","But in that heat, a secret starts to smell.","tense",.25),
("k2","Their solution? Carts full of fish.","punch",.45),
("l1","Everyone smelled it. Nobody dared to ask.","plain",.45),
("m1","So he did rule on after death.","build",.25),
("m2","For about two months. Thanks to fish.","dry",1.15),
("n1","Next time: a king, and one dessert too many.","ask",.7)]
SAY={"c1":"Chin Shir Hwahng crushed every rival kingdom."}
if __name__=="__main__":
    r=narrate([dict(key=k,text=t,mood=m,pause=round(p*.72,2),**({"say":SAY[k]} if k in SAY else {})) for k,t,m,p in L],"/tmp/claude-0/be/vo/vo.wav")
    print(r["total"]); [print(l["key"],l["start"],l["end"]) for l in r["lines"]]
