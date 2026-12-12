import sys; from PIL import Image, ImageDraw
fs=sys.argv[2:]; out=sys.argv[1]; h=640
ims=[Image.open(f).convert('RGB') for f in fs]; ims=[i.resize((int(i.width*h/i.height),h)) for i in ims]
cols=min(5,len(ims)); rows=(len(ims)+cols-1)//cols; w=max(i.width for i in ims)
c=Image.new('RGB',(w*cols,h*rows),'black'); d=ImageDraw.Draw(c)
for k,(i,f) in enumerate(zip(ims,fs)):
  x,y=(k%cols)*w,(k//cols)*h; c.paste(i,(x,y)); d.text((x+6,y+6),f.split('/')[-1][:18],fill='yellow')
c.save(out,quality=85)
