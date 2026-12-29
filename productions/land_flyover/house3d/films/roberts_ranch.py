"""The camera, texts and timing of the Roberts Ranch proof: python3 films/roberts_ranch.py <build> [noplan]
Writes <build>/film.json. Route A (19 s): from the air, roof off, both floors with areas, down into the living room.
Route B "noplan" (12 s): from the air to the front, a soft passage, the living room from its photo alone; no size is shown."""
import json,numpy as np,sys
def dirv(az,p): a,p=np.radians(az),np.radians(p); return np.array([-np.sin(a)*np.cos(p),-np.sin(p),np.cos(a)*np.cos(p)])
P=json.load(open(sys.argv[1]+'/photo_living.json'))['cam']; cam=np.array(P['C']); AZ=P['az']
def crop(u0,v0,w): u0-=160; v0-=195; h=w*9/16; return dict(fov=float(2*np.degrees(np.arctan(h/2/P['f']))),shift=[-2*(P['cx']-u0)/w,-2*(v0-P['cy'])/h])
def key(t,pos,az,p,d,**k): return dict(t=t,to=[float(v) for v in np.array(pos)+dirv(az,p)*d],d=d,az=az,pitch=p,**k)
def orb(t,to,d,az,p,fov,shift=[0,0]): return dict(t=t,to=to,d=d,az=az,pitch=p,fov=fov,shift=shift)
if 'noplan' in sys.argv:
    T=12.0
    K=[orb(0,[15,2,25],900,176,62,32),orb(3.6,[14.8,8,28],150,158,32,32),orb(7.4,[14.8,5,50],26,178,16,36),orb(T,[14.8,5,50],25,178,16,36)]
    PK=[dict(key(7.2,cam+[.45,.1,.2],AZ+1.2,.4,9),**crop(2370,2080,4200)),dict(key(T,cam+[-.9,0,-.45],AZ-1.0,0,9),**crop(2420,2090,4120))]
    film=dict(T=T,camera=K,photoCamera=PK,aerial='.36',labels={},photo='photo_living',
     tracks=dict(closed=[[0,1]],upper=[[0,0]],ground=[[0,0]],exposure=[[0,.95]],roofLift=[[0,0]],roofAlpha=[[0,1]],f2Lift=[[0,0]],f2Alpha=[[0,1]],lowLift=[[0,0]],lowAlpha=[[0,1]],paper=[[1.6,0],[3.6,.85]],line=[[0,1],[2,1],[3.2,0]],veil=[[6.5,1],[7.3,0],[7.34,0],[8.4,1]],photo=[[7.31,0],[7.33,1]]),
     cards=[dict(k='Roberts Ranch, Main House',v='1926 family home',s='Immokalee, Collier County, Florida',a=.4,b=3.6),dict(k='Inside',v='Living room',s='with a brick fireplace',x=.36,a=8.5,b=T+1)],
     sources=[dict(a=0,b=3.6,text='Aerial photo: USGS / USDA NAIP, 2023'),dict(a=7.8,b=T+1,text='Photo: Robert Lawson, HABS FL-612-A-13, Library of Congress, 2020 (black and white, tinted). Example of a museum house, not a listing.')])
else:
    T=19.0
    K=[orb(0,[15,2,25],1500,176,66,32),orb(4.4,[14.6,7,27],128,152,46,32),orb(6.6,[14.8,8,28],104,151,60,32,[-.12,.02]),orb(9.6,[14.8,8,27.5],100,149,61,32,[-.12,.02]),orb(12.6,[14.8,1,27.5],102,147,61,32,[-.12,.02]),
       dict(key(14.6,[16.2,14.5,42.6],126,52,22),fov=40),dict(key(16.2,cam+[.6,.15,.3],AZ+2,1.0,9),**crop(2490,2080,4500)),dict(key(T,cam+[-.75,0,-.42],AZ-1.2,0,9),**crop(2530,2090,4420))]
    film=dict(T=T,camera=K,labelTurn=180-148,aerial='.36',labels={"1":[6.7,9.2],"0":[10.6,13.6]},
     tracks=dict(closed=[[4.6,1],[6.2,0],[14.6,0],[15.5,1]],upper=[[4.6,0],[6.2,1],[9.2,1],[10.4,0]],ground=[[9.2,0],[10.4,1],[14.6,1],[15.5,0]],
      exposure=[[0,.9],[14.6,.9],[15.5,2.5]],roofLift=[[4.4,0],[6.6,34],[14.2,34],[14.3,0]],roofAlpha=[[5.4,1],[6.5,0],[15.25,0],[15.5,1]],
      f2Lift=[[8.9,0],[11,34],[14.2,34],[14.3,0]],f2Alpha=[[10.0,1],[10.8,0],[15.25,0],[15.5,1]],lowLift=[[8.9,0],[11,34],[14.2,34],[14.3,0]],lowAlpha=[[10.0,1],[10.8,0],[15.25,0],[15.5,1]],
      paper=[[2.0,0],[4.4,1],[14.8,1],[15.4,0]],line=[[0,1],[2.6,1],[4.2,0]],photo=[[15.9,0],[16.8,1]]),
     cards=[dict(k='Roberts Ranch, Main House',v='1926 family home',s='Immokalee, Collier County, Florida',a=.5,b=4.2),
      dict(k='Second floor',v='Four bedrooms',s='and a half bath',a=6.8,b=9.2,ink=True),dict(k='The whole house',v='TOTAL sq ft indoors',s='both floors, porches not counted',a=10.8,b=13.6,ink=True),
      dict(k='Living room',v='153 sq ft',s="12'3½\" × 12'5\", with a brick fireplace",x=.36,a=16.6,b=T+1)],
     sources=[dict(a=0,b=4.2,text='Aerial photo: USGS / USDA NAIP, 2023'),dict(a=4.6,b=13.8,text='Built from the measured drawings HABS FL-612-A, Library of Congress. \nFurniture simplified, colours approximate.',ink=True),dict(a=16.0,b=T+1,text='Photo: Robert Lawson, HABS FL-612-A-13, Library of Congress, 2020 (black and white, tinted). Example film of a museum house, not a listing.')])
    tot=json.load(open(sys.argv[1]+'/house.json'))['total']; film['cards'][2]['v']=f"{tot:,} sq ft indoors"; print(tot)
    film['photo']='photo_living'
json.dump(film,open(sys.argv[1]+'/film.json','w'))
