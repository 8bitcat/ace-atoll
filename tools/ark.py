# Kontaktark: python tools/ark.py ut.jpg bredd fil fil …
import sys; from PIL import Image
u,w,*f=sys.argv[1:]; w=int(w); I=[Image.open(x).convert('RGB') for x in f]; I=[i.resize((w,i.height*w//i.width)) for i in I]; n=min(len(I),max(1,1900//w)); h=max(i.height for i in I)
o=Image.new('RGB',(n*w,h*((len(I)+n-1)//n)))
for k,i in enumerate(I): o.paste(i,(k%n*w,k//n*h))
o.save(u,quality=88)
