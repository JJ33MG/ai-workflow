import cv2,numpy as np
from PIL import Image,ImageDraw,ImageFont
import kit as K
def words(im,lines,x,y,size,rot=-4,cols=((255,255,255),(255,214,40))):
    L=Image.new("RGBA",(1280,720)); d=ImageDraw.Draw(L); f=ImageFont.truetype(K.BB,size)
    for i,t in enumerate(lines): d.text((x,y+i*size*.98),t,font=f,fill=cols[i],stroke_width=16,stroke_fill=(14,6,16),anchor="lm")
    L=L.rotate(-rot,center=(x+250,y),resample=Image.BICUBIC); a=np.array(L).astype(np.float32); A=a[...,3:]/255; return (im*(1-A)+a[...,2::-1]*A).clip(0,255).astype(np.uint8)
def crop(n,x,y,w): i=cv2.imread(f"img/{n}.jpg"); h=w*9/16; return cv2.warpAffine(i,np.float32([[1280/w,0,-x*1280/w],[0,1280/w,-y*1280/w]]),(1280,720),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def pop(i):
    h=cv2.cvtColor(i,cv2.COLOR_BGR2HSV).astype(np.float32); h[...,1]=np.clip(h[...,1]*1.12,0,255); h[...,2]=np.clip(h[...,2]*1.08,0,255); return cv2.cvtColor(h.astype(np.uint8),cv2.COLOR_HSV2BGR)
A=words(pop(crop("th_a",250,20,1030)),["DIDN'T","FIT"],36,280,190)
B=words(pop(crop("th_b",255,165,790)),["DIDN'T FIT"],300,95,150,0,((255,214,40),))
C=words(pop(crop("th_c",120,0,1160)),["DIDN'T","FIT"],30,270,205)
for n,i in zip("ABC",(A,B,C)): cv2.imwrite(f"thumb_{n}.jpg",i,[1,93])
g=np.full((420,1320,3),(24,24,24),np.uint8)
for k,i in enumerate((A,B,C)): g[20:20+243,10+k*438:10+k*438+432]=cv2.resize(i,(432,243),interpolation=3); g[290:384,10+k*438:178+k*438]=cv2.resize(i,(168,94),interpolation=3)
cv2.imwrite("thumbs_side_by_side.jpg",g,[1,93])
