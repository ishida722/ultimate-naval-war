import sys,glob
from PIL import Image
c=int(sys.argv[2]);f=sys.argv[3:];w,h=(640,360) if c<4 else (480,270)
o=Image.new('RGB',(c*w,-(-len(f)//c)*h))
for i,n in enumerate(f):o.paste(Image.open(n).convert('RGB').resize((w,h)),(i%c*w,i//c*h))
o.save(sys.argv[1])
