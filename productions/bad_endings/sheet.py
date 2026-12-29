import sys,glob; from PIL import Image
o,c,w,*f=sys.argv[1:];c=int(c);w=int(w);I=[Image.open(x).convert("RGB") for x in f];h=w*9//16
S=Image.new("RGB",(c*w,-(-len(I)//c)*h))
for i,x in enumerate(I): S.paste(x.resize((w,h)),(i%c*w,i//c*h))
S.save(o,quality=88)
