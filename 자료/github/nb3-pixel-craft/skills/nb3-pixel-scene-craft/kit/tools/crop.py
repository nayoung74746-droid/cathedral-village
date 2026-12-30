import sys
from PIL import Image
# crop.py in.png out.png x y w h zoom
a=Image.open(sys.argv[1]).convert('RGB'); x,y,w,h,z=map(int,sys.argv[3:8])
a.crop((x,y,x+w,y+h)).resize((w*z,h*z),0).save(sys.argv[2])
