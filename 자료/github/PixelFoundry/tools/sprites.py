"""Reconstruct discrete target cells from pixel-art masters, then clean alpha &
isolated colours. The draft is retained at the exact same pivot for review.
"""
from pathlib import Path
from collections import deque
import sys
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SPEC = {'tree':((128,144),(122,137),46),'house':((176,160),(170,154),58),
        'human':((64,64),(43,54),30),'cat':((48,48),(40,33),27)}

def cell_raster(source, size):
    rgba=np.asarray(source)
    w,h=size
    # In each target cell collect 25 source samples, retain the colour closest
    # to the channel median within the visible portion. Never interpolate RGB.
    xx=np.minimum(((np.arange(w)[:,None]+(np.arange(5)+.5)/5)*source.width/w).astype(int),source.width-1)
    yy=np.minimum(((np.arange(h)[:,None]+(np.arange(5)+.5)/5)*source.height/h).astype(int),source.height-1)
    cells=rgba[yy[:,None,:,None],xx[None,:,None,:]].reshape(h,w,25,4)
    occupied=cells[...,3]>=148
    rgb=cells[...,:3].astype(np.float32)
    sorted_values=np.sort(np.where(occupied[...,None],rgb,512),axis=2)
    ranks=np.maximum(0,(occupied.sum(2)-1)//2)
    median=np.take_along_axis(sorted_values,ranks[:,:,None,None],axis=2)
    distances=((rgb-median)**2).sum(3)+np.where(occupied,0,1e8)
    sample=np.take_along_axis(rgb,np.argmin(distances,axis=2)[:,:,None,None],axis=2).squeeze(2).astype('uint8')
    return sample, occupied.sum(2)>=13

def island_cleanup(mask):
    h,w=mask.shape
    pending=mask.copy()
    for y,x in np.argwhere(mask):
        if not pending[y,x]: continue
        q=deque([(y,x)]); comp=[]
        pending[y,x]=False
        while q:
            j,i=q.popleft()
            comp.append((j,i))
            for dy,dx in [(0,-1),(0,1),(-1,0),(1,0),(-1,-1),(1,1),(-1,1),(1,-1)]:
                a,b=j+dy,i+dx
                if 0<=a<h and 0<=b<w and pending[a,b]:
                    pending[a,b]=False
                    q.append((a,b))
        if len(comp)<=2:
            for j,i in comp: mask[j,i]=False
    return mask

def prep(source, category):
    canvas,limit,ncol=SPEC[category]
    al=np.asarray(source)[:,:,3]
    yy,xx=np.where(al>=172)
    source=source.crop((xx.min(), yy.min(), xx.max()+1, yy.max()+1))
    scale=min(limit[0]/source.width,limit[1]/source.height)
    w,h=max(1,round(scale*source.width)),max(1,round(scale*source.height))
    origin=((canvas[0]-w)//2,canvas[1]-3-h)
    rgb,mask=cell_raster(source,(w,h))
    # Preserve the sampled first pass for the revision viewer.
    draft_arr=np.dstack((rgb, mask.astype('uint8')*255))
    draft_arr[~mask]=0
    before=Image.new('RGBA',canvas)
    before.paste(Image.fromarray(draft_arr),origin)
    mask=island_cleanup(mask)
    visible=rgb[mask]
    # Learn colours only from visible material; avoid quantizing the silhouette against a matte.
    palette=Image.fromarray(visible[None,:,:]).quantize(ncol,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
    mapped=Image.fromarray(rgb).quantize(palette=palette,dither=Image.Dither.NONE).convert('RGB')
    arr=np.asarray(mapped).copy()
    # Repair stray pixels only in a strong, nearly identical neighbourhood.
    padded=np.pad(arr,((1,1),(1,1),(0,0)), mode='edge')
    for y in range(1,h-1):
        for x in range(1,w-1):
            if not mask[y-1:y+2,x-1:x+2].all(): continue
            window=padded[y:y+3,x:x+3].reshape(9,3)
            center=window[4]
            if np.sum(np.all(window==center,axis=1))!=1: continue
            colors,counts=np.unique(window,axis=0,return_counts=True)
            mode=colors[counts.argmax()]
            if counts.max()>=5 and np.linalg.norm(mode.astype(float)-center)<22:
                arr[y,x]=mode
    final=np.dstack((arr,mask.astype('uint8')*255))
    final[~mask]=0
    out=Image.new('RGBA',canvas)
    out.paste(Image.fromarray(final),origin)
    return before,out

def build(style,category):
    source=ROOT/'source'/'masters'/style/f'{category}.png'
    if not source.exists(): return
    before,after=prep(Image.open(source).convert('RGBA'),category)
    dest=ROOT/'assets'/style/category
    dest.mkdir(parents=True,exist_ok=True)
    before_path=ROOT/'review'/'drafts'/style
    before_path.mkdir(parents=True,exist_ok=True)
    before.save(before_path/f'{category}.png')
    after.save(dest/'base.png')

if __name__=='__main__':
    for style in 'ABC':
        for category in SPEC:
            build(style,category)

