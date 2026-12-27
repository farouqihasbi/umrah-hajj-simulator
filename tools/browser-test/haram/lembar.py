import sys
from PIL import Image,ImageDraw
out,*n=sys.argv[1:]
W,H=960,540
im=Image.new('RGB',(W*2,H*((len(n)+1)//2)))
for i,p in enumerate(n):
    a=Image.open(p).convert('RGB').resize((W,H)); ImageDraw.Draw(a).text((8,8),p,fill=(255,0,0)); im.paste(a,(W*(i%2),H*(i//2)))
im.save(out)
