"""Editable pixel layers, projected shadow mattes and the independent meadow study."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from sprites import ROOT, cell_raster

# Native-pixel region paths isolate the crown/roof. Colours are always taken
# from the original cel. Erasing one layer exposes genuine transparency.
SPLIT = {
    ('A','tree'): [(0,98),(22,97),(31,82),(47,75),(56,71),(74,73),(83,70),(107,80),(128,72)],
    ('B','tree'): [(0,86),(24,88),(34,67),(54,73),(68,60),(83,77),(102,79),(128,72)],
    ('C','tree'): [(0,85),(17,83),(24,77),(33,91),(43,78),(52,65),(65,74),(85,83),(103,98),(128,89)],
    ('A','house'): [(0,99),(27,98),(45,91),(51,77),(114,79),(139,94),(176,77)],
    ('B','house'): [(0,85),(35,75),(55,67),(79,77),(93,76),(118,82),(148,84),(176,68)],
    ('C','house'): [(0,95),(39,86),(60,68),(78,90),(103,91),(110,81),(153,97),(176,113)],
}

def layers(style,kind,im):
    h,w=im.height,im.width
    outline=Image.new('1',im.size)
    ImageDraw.Draw(outline).polygon([(0,0),(w,0)]+list(reversed(SPLIT[style,kind])),fill=1)
    arr=np.array(im)
    cap=np.array(outline,dtype=bool)&(arr[:,:,3]!=0)
    # Bright detail is separated for repainting glints or changing illumination.
    lum=arr[:,:,:3] @ np.array([.25,.60,.15])
    bright=lum>np.quantile(lum[arr[:,:,3]>0],.87)
    names=('trunk','crown','sunlit-leaves') if kind=='tree' else ('walls','roof','lit-details')
    edit=ROOT/'source'/'editable'/style/kind
    edit.mkdir(parents=True,exist_ok=True)
    for name,mask in zip(names,[(~cap)&~bright,cap&~bright,bright]):
        result=arr.copy()
        result[~mask]=0
        Image.fromarray(result).save(edit/(name+'.png'))

def shadow(style,kind,im):
    a=np.asarray(im)[:,:,3]
    ys,xs=np.where(a>=128)
    h,w=a.shape
    footx=w//2;footy=h-3
    ww,hh=w+50,h+35
    # Forward-project every occupied source pixel. This keeps branch shadows
    # connected when several canopy rows collapse onto one ground row.
    contact=int(ys.max())
    depth=contact-ys
    def projected(horizontal,vertical,span,keep):
        mask=np.zeros((hh,ww),dtype='uint8')
        sx=np.rint(footx+(xs-footx)*span+horizontal*depth).astype(int)
        sy=np.rint(contact-1+vertical*depth).astype(int)
        mask[np.clip(sy[keep],0,hh-1),np.clip(sx[keep],0,ww-1)]=255
        return Image.fromarray(mask).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))
    cast=np.array(projected(.19,.12,.96,np.ones(len(depth),bool)))>0
    near=np.array(projected(.08,.11,1,depth<max(5,.115*h)))>0
    arr=np.zeros((hh,ww,4),dtype='uint8')
    arr[cast,:]=[*{'A':(53,56,46),'B':(32,40,46),'C':(33,51,70)}[style],54]
    arr[near,:]=[*{'A':(55,49,41),'B':(34,35,42),'C':(35,39,63)}[style],89]
    Image.fromarray(arr).save(ROOT/'assets'/style/kind/'shadow.png')

def method():
    im=Image.open(ROOT/'source/masters/A/meadow-study.png').convert('RGBA')
    # Recover a 32-cell window from the generated grid, whose pitch is about width/64.
    b=round(im.width/4)
    rgb,mask=cell_raster(im.crop((b,b,im.width-b,im.height-b)),(32,32))
    out=Image.fromarray(rgb).quantize(18,dither=Image.Dither.NONE).convert('RGBA')
    dst=ROOT/'review'/'methods'
    dst.mkdir(parents=True,exist_ok=True)
    out.save(dst/'meadow-generated.png')

if __name__=='__main__':
    for style in 'ABC':
        for kind in ('tree','house','human','cat'):
            im=Image.open(ROOT/'assets'/style/kind/'base.png').convert('RGBA')
            if (style,kind) in SPLIT: layers(style,kind,im)
            shadow(style,kind,im)
    method()

