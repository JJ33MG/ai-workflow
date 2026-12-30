import cv2,numpy as np,sys
W="/tmp/claude-0/s/653606993107/scratchpad/bad-endings-ep1/img/"
c=int(sys.argv[1]);w=1920//c;o=[]
for n in sys.argv[2:]:
    i=cv2.resize(cv2.imread(W+n+".jpg"),(w,w*9//16),interpolation=3); cv2.putText(i,n,(8,24),0,.7,(0,0,0),4); cv2.putText(i,n,(8,24),0,.7,(0,255,255),2); o.append(i)
while len(o)%c:o.append(o[0]*0)
cv2.imwrite(W+"../g.jpg",np.vstack([np.hstack(o[i:i+c]) for i in range(0,len(o),c)]))
