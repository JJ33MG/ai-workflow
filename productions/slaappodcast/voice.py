# python3 voice.py <part> <parts> <episode> : reads epN_script.md aloud, one wav per paragraph in ./epN/
import sys,re,os,numpy as np,soundfile as sf
sys.path.insert(0,'/home/user/ai-workflow/productions')
import voicekit as v
E=sys.argv[3]; S=os.path.join(os.path.dirname(os.path.abspath(__file__)),f'ep{E}_script.md'); k_,n_=int(sys.argv[1]),int(sys.argv[2])
t=open(S).read(); P=re.findall(r'^\*\*(\d+)\*\* ([\s\S]*?)(?=\n\s*\n|\Z)',t,re.M)
SAY=[('Berkeley','Barkley'),('Pall Mall','Pal Mal'),('Leerie','Leery'),('Cowper','Cooper'),('Berkhamsted','Berkumsted'),('De Quincey','De Kwinsy'),('Izaak','Isaac'),('Morecambe','Morkum'),('Compleat','Complete'),('caup','cawp'),("Tak' up",'Tack up'),
 ('Fresnel','Fraynell'),('Thoreau','Thorro'),('Celia Thaxter','Seelya Thackster'),('Pharos','Faiross'),('Sostratos','Sosstratoss'),('Ptolemy','Tollemy'),('Cordouan','Kordoo-an'),('Edenton','Eedenton'),('phare','far'),('faro','fahro'),("Minot's",'Mynots')]
k=v._kokoro(); st=v._style(v.VOICE); SR=24000
def trim(x):
    on=np.where(np.abs(x)>.004)[0]; return x[max(0,on[0]-600):on[-1]+2400]
if k_==0: print(len(P),'alineas',P[0][1][:60],P[-1])
for i,(num,p) in enumerate(P):
    o=f'ep{E}/{int(num):03d}.wav'
    if i%n_!=k_ or os.path.exists(o): continue
    p=re.sub(r'[*_]','',p.replace('\n',' '))
    for a,b in SAY: p=p.replace(a,b)
    ss=[s for s in re.split(r'(?<=[.?!])["”’\']?\s+',p) if s.strip()]
    a=[]
    for s in ss: a+=[trim(k.create(s,voice=st,speed=.8,lang='en-gb')[0]),np.zeros(int(.95*SR))]
    a.append(np.zeros(int(.95*SR))); sf.write(o+'.tmp.wav',np.concatenate(a),SR); os.rename(o+'.tmp.wav',o)
print('klaar',k_)
