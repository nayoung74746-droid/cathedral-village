"""Bake native animal paintings with their illustrated wings, joints and elastic body controls."""
from pathlib import Path
import argparse
import json
import math
import re

import numpy as np
from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
SCHEMA = "native-animal-motion-v1"


def curve(keys, phase, loop):
    if isinstance(keys, (int, float)):
        return keys
    count = len(keys)
    if count == 1:
        return keys[0]
    t = phase * (count if loop else count - 1)
    i = math.floor(t)
    if not loop and i >= count - 1:
        return keys[-1]
    def key(i):
        return keys[i % count] if loop else keys[max(0, min(count - 1, i))]
    a, b, c, d = (key(j) for j in range(i-1, i+3))
    u = t-i
    return b + .5*u*((c-a)+u*((2*a-5*b+4*c-d)+u*(3*(b-c)+d-a)))


def sample(image, sx, sy):
    h, w = image.shape[:2]
    ix, iy = np.floor(sx+.5).astype(int), np.floor(sy+.5).astype(int)
    valid = (ix >= 0) & (iy >= 0) & (ix < w) & (iy < h)
    out = np.zeros((h,w,4), dtype=np.uint8)
    out[valid] = image[iy[valid],ix[valid]]
    return out


def rotate_part(im, layer, t, loop, x, y):
    if "pivot" not in layer:
        return im
    cx, cy = layer["pivot"]
    move = layer.get("move", [0,0])
    sx, sy = layer.get("scale", [1,1])
    dx = (x-cx-curve(move[0],t,loop))/curve(sx,t,loop)
    dy = (y-cy-curve(move[1],t,loop))/curve(sy,t,loop)
    fraction = np.clip(np.sqrt(dx*dx+dy*dy)/layer.get("reach",10),0,1)
    fraction = fraction*fraction*(3-2*fraction)
    angle = np.deg2rad(curve(layer.get("angle",0),t,loop)+fraction*curve(layer.get("flex",0),t,loop))
    cos, sin = np.cos(angle), np.sin(angle)
    return sample(im, cx+cos*dx+sin*dy, cy-sin*dx+cos*dy)


def radial(r2):
    return r2*np.log(np.maximum(1e-10,r2))


def margin(coord, size):
    normal=np.clip(np.minimum(coord,size-1-coord)/4,0,1)
    return normal*normal*(3-2*normal)


def body_warp(im, controls, t, loop, x, y):
    if not controls:
        return im
    src = np.array([p[:2] for p in controls], dtype=float)
    delta = np.array([[curve(p[2],t,loop),curve(p[3],t,loop)] for p in controls])
    if np.max(np.abs(delta)) < 1e-7:
        return im
    scale = max(im.shape[:2])
    cur = (src + delta)/scale
    linear = np.column_stack((np.ones(len(cur)),cur))
    radius = ((cur[:,None,:]-cur[None,:,:])**2).sum(axis=2)
    kernel = radial(radius) + np.eye(len(cur))*.00003
    system = np.block([[kernel,linear],[linear.T,np.zeros((3,3))]])
    coeff = np.linalg.solve(system,np.vstack((-delta,np.zeros((3,2)))))
    px=x/scale;py=y/scale
    dx = coeff[-3,0] + px*coeff[-2,0] + py*coeff[-1,0]
    dy = coeff[-3,1] + px*coeff[-2,1] + py*coeff[-1,1]
    for (u,v),(ox,oy) in zip(cur,coeff):
        k=radial((px-u)**2+(py-v)**2)
        dx+=ox*k;dy+=oy*k
    return sample(im,x+dx*margin(x,im.shape[1]),y+dy*margin(y,im.shape[0]))


def clean_fragments(image, maximum):
    if not maximum:
        return image
    # A single native sample on the far side of a rotated pointed feather can
    # round to an unattached speck. Keep intentional objects such as the perch.
    covered=image[:,:,3]!=0
    remaining=covered.copy()
    h,w=remaining.shape
    while np.any(remaining):
        cy,cx=np.nonzero(remaining)
        start=(int(cy[0]),int(cx[0]))
        remaining[start]=False
        pixels=[start]
        for y,x in pixels:
            for yy in range(max(y-1,0),min(y+2,h)):
                for xx in range(max(x-1,0),min(x+2,w)):
                    if remaining[yy,xx]:
                        remaining[yy,xx]=False
                        pixels.append((yy,xx))
        if len(pixels)<=maximum:
            yy,xx=zip(*pixels)
            image[yy,xx]=0
    return image


def prepare(master, spec, x, y):
    h,w=master.shape[:2]
    used=np.zeros((h,w),dtype=bool)
    parts={}
    stitch=np.zeros_like(used)
    for part in spec.get("parts",[]):
        mask=Image.new("1",(w,h))
        ImageDraw.Draw(mask).polygon([tuple(p) for p in part["outline"]],fill=1)
        selected=np.asarray(mask,dtype=bool) & ~used
        used |= selected
        rgba=np.zeros_like(master);rgba[selected]=master[selected]
        parts[part["id"]]=rgba
        if "pivot" in part:
            cx,cy=part["pivot"]
            stitch |= (x-cx)**2+(y-cy)**2 <= part.get("stitch",1.7)**2
    core=master.copy();core[used & ~stitch]=0
    parts["body"]=core
    return parts


def render(master, spec, foundation=None):
    master=np.asarray(master.convert("RGBA"))
    h,w=master.shape[:2];y,x=np.mgrid[:h,:w].astype(float)
    parts=prepare(master,spec,x,y)
    if foundation is not None:
        parts["body"]=np.asarray(foundation.convert("RGBA"))
    definitions={p["id"]:p for p in spec.get("parts",[])}
    frames=[];count=len(spec["durationsMs"]);loop=spec["loop"]
    for i in range(count):
        phase=i/(count if loop else max(1,count-1))
        merged=np.zeros_like(master)
        for name in spec.get("order",["body"]):
            part=rotate_part(parts[name],definitions.get(name,{}),phase,loop,x,y)
            imask=part[:,:,3]>0
            merged[imask]=part[imask]
        merged=body_warp(merged,spec.get("bodyControls",[]),phase,loop,x,y)
        merged=rotate_part(merged,spec.get("attitude",{}),phase,loop,x,y)
        merged=clean_fragments(merged,spec.get("fragmentLimit",0))
        frames.append(Image.fromarray(merged))
    return frames


def build(folder):
    cfg=json.loads((folder/"source/aquatic-motion.json").read_text("utf8"))
    if cfg.get("schema")!=SCHEMA:
        raise ValueError("Incompatible motion source")
    rows=[]
    for clip in cfg["clips"]:
        name=clip["name"];master=clip["master"]
        if not re.fullmatch(r"[a-z][a-z0-9-]*",name) or not re.fullmatch(r"[a-z][a-z0-9-]*\.png",master):
            raise ValueError("Invalid source or clip filename")
        out=folder/name;out.mkdir(exist_ok=True)
        foundation=None
        if "foundation" in clip:
            if not re.fullmatch(r"[a-z][a-z0-9-]*\.png",clip["foundation"]):
                raise ValueError("Invalid foundation filename")
            with Image.open(folder/"source"/clip["foundation"]) as under:
                foundation=under.convert("RGBA")
        with Image.open(folder/"source"/master) as pic:
            sequence=render(pic,clip,foundation)
        for i,im in enumerate(sequence):
            im.save(out/(str(i)+".png"))
        rows.append(sequence)
    w,h=rows[0][0].size
    sheet=Image.new("RGBA",(max(map(len,rows))*w,len(rows)*h))
    for j,seq in enumerate(rows):
        for i,im in enumerate(seq):
            sheet.paste(im,(i*w,j*h))
    sheet.save(folder/"sheet.png")
    return rows


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("ids",nargs="*")
    args=parser.parse_args()
    library=(ROOT/"library").resolve()
    folders={p.parents[1].name:p.parents[1] for p in library.glob("*/source/aquatic-motion.json")
             if p.parents[1].resolve().parent==library and re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*",p.parents[1].name)}
    for name in args.ids:
        if name not in folders:parser.error("Unknown animal ID: "+name)
    for name in args.ids or sorted(folders):build(folders[name])
