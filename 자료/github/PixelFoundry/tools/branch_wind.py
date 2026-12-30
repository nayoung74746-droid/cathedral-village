"""Bake native wind / underwater current from editable source/wind-rig.json controls.

Coordinates and radii are native pixels. A branch traces a material attachment,
elbow and tip. Two rotations transfer load and then bend the tip with a delay.
Pins follow actual trunks, rocks and holdfasts. The renderer interpolates geometry
only; each exported RGBA cell is an original pigment or transparent.
"""
import argparse
import json
import math
import re
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
RIG_SCHEMA = 'PixelFoundry branch rig 1'
DRIVES = {
    'breeze': [0, .09, .37, .75, 1, .86, .42, -.12, -.43, -.33, -.11, -.018],
    'current': [0, .28, .61, .90, 1, .84, .49, .07, -.36, -.64, -.66, -.41],
}


def smooth(a):
    a = np.clip(a, 0, 1)
    return a * a * (3 - 2 * a)


def drive(keys, t):
    # Periodic cubic curve through the authored points. The start and end share velocity.
    position = (t % 1) * len(keys)
    i = math.floor(position)
    p = position - i
    a, b, c, d = (keys[(i + j) % len(keys)] for j in (-1, 0, 1, 2))
    return b + .5 * ((c-a)*p + (2*a-5*b+4*c-d)*p*p + (-a+3*b-3*c+d)*p*p*p)


def projected_segment(x, y, first, last):
    dx, dy = np.subtract(last, first)
    length = math.hypot(dx, dy)
    if not length:
        raise ValueError('A branch segment needs two distinct points')
    along = np.clip(((x-first[0])*dx + (y-first[1])*dy) / (length*length), 0, 1)
    distance = np.hypot(x-first[0]-along*dx, y-first[1]-along*dy)
    return along, distance, length


def exposure_durations(poses, period, medium):
    """Time existing poses on a circular clock, in integer milliseconds."""
    count = len(poses)
    weights = np.ones(count)
    if medium == 'breeze':
        # The breeze crosses neutral between gust and recoil. The source holds
        # several subpixel bends there. Centre the passage on the actual visible
        # hold for this silhouette, and give the loaded tips a little more time.
        neutral = poses[0].tobytes()
        moving = [i for i, pose in enumerate(poses) if pose.tobytes() != neutral]
        if moving:
            leading = moving[0]
            trailing = count - 1 - moving[-1]
            centre = (leading - trailing) / (2 * count)
        else:
            centre = 0
        midpoints = (np.arange(count) + .5) / count
        distance = np.abs((midpoints - centre + .5) % 1 - .5)
        weights = .38 + .62 * smooth((distance - .085) / .145)
    boundaries = np.rint(period * np.cumsum(weights) / weights.sum()).astype(int)
    return np.diff(boundaries, prepend=0).tolist()


class NativeRig:
    def __init__(self, image, data):
        self.image=np.array(image.convert('RGBA'))
        self.data=data
        self.h,self.w=self.image.shape[:2]
        if data['imageSize'] != [self.w,self.h]:
            raise ValueError('Image/rig coordinates differ')
        self.y,self.x=np.indices((self.h,self.w),dtype=float)
        self.mobility=np.ones((self.h,self.w))
        for pin in data['pins']:
            path = pin['path']
            radius = pin['radius']
            for a,b in zip(path,path[1:]):
                _,distance,_=projected_segment(self.x,self.y,a,b)
                self.mobility=np.minimum(self.mobility,smooth((distance-radius)/3.4))
        self.controls=[]
        total=np.zeros((self.h,self.w))
        for node in data['branches']:
            root,elbow,tip=node['path']
            u,d0,l0=projected_segment(self.x,self.y,root,elbow)
            v,d1,l1=projected_segment(self.x,self.y,elbow,tip)
            first = d0 < d1
            distance = np.minimum(d0, d1)
            along=np.where(first,u*l0,l0+v*l1)/(l0+l1)
            # A broad constant-weight centre keeps a flower head, fruit or leaf pad coherent.
            # Adjacent lobes blend only through their flexible shoulders.
            width=node['radius']*(.73+.27*smooth(along/.64))
            support=1-smooth((distance-width*.38)/(width*.83))
            base=support*smooth(along/.55)
            distal=base*smooth((along-.32)/.42)
            total+=base
            self.controls.append((node,root,elbow,base,distal))
        self.normalizer=np.maximum(1,total)
        # Preserve the original connectivity of single-pixel stems. Record their
        # actual painted neighbours, including a 1px diagonal joining two leaves.
        occupied=self.image[:,:,3]>0
        pad=np.pad(occupied,1,constant_values=False)
        neighbours=sum(pad[1+dy:1+dy+self.h,1+dx:1+dx+self.w].astype(int)
                       for dy in (-1,0,1) for dx in (-1,0,1) if dx or dy)
        thin=occupied & (neighbours<=4)
        self.twig_links=[]
        for ox,oy in ((1,0),(0,1),(1,1),(-1,1)):
            linked=occupied & pad[1+oy:1+oy+self.h,1+ox:1+ox+self.w]
            sy,sx=np.nonzero(linked)
            ty,tx=sy+oy,sx+ox
            narrow=thin[sy,sx] | thin[ty,tx]
            self.twig_links.append((sy[narrow],sx[narrow],ty[narrow],tx[narrow]))

    def displacement(self, t):
        dx = np.zeros_like(self.x)
        dy = np.zeros_like(self.y)
        keys=DRIVES[self.data['medium']]
        for node,root,elbow,base,distal in self.controls:
            radians=math.radians(node['degrees'])
            for pivot,influence,share,delay in ((root,base,.63,node['lag']*.55),
                                                 (elbow,distal,.58,node['lag'])):
                angle=radians*share*(drive(keys,t-delay)-drive(keys,-delay))
                x = self.x - pivot[0]
                y = self.y - pivot[1]
                sin = math.sin(angle)
                cos = math.cos(angle) - 1
                dx+=influence*(cos*x-sin*y)
                dy+=influence*(sin*x+cos*y)
        dx*=self.mobility/self.normalizer
        dy*=self.mobility/self.normalizer
        # A captured silhouette has a finite original canvas. Avoid pushing edge pigments into a hard crop.
        dx=np.clip(dx,-np.maximum(0,(self.x-.65)*.84),np.maximum(0,(self.w-1.65-self.x)*.84))
        dy=np.clip(dy,-np.maximum(0,(self.y-.65)*.84),np.maximum(0,(self.h-1.65-self.y)*.84))
        return dx,dy

    def sample_field(self, field, x, y):
        x = np.clip(x, 0, self.w-1)
        y = np.clip(y, 0, self.h-1)
        x0, y0 = x.astype(int), y.astype(int)
        x1, y1 = np.minimum(x0+1, self.w-1), np.minimum(y0+1, self.h-1)
        u, v = x-x0, y-y0
        return ((1-u)*(1-v)*field[y0,x0]+u*(1-v)*field[y0,x1]
                +(1-u)*v*field[y1,x0]+u*v*field[y1,x1])

    def source_cell(self, x, y, dx, dy):
        # Invert the small local bend once more at the estimated source position.
        ix = x-self.sample_field(dx, x, y)
        iy = y-self.sample_field(dy, x, y)
        u=np.rint(x-self.sample_field(dx,ix,iy)).astype(int)
        v=np.rint(y-self.sample_field(dy,ix,iy)).astype(int)
        visible=(u>=0)&(v>=0)&(u<self.w)&(v<self.h)
        sample=self.image[np.clip(v,0,self.h-1),np.clip(u,0,self.w-1)].copy()
        sample[~visible]=0
        return sample

    def pose(self, t):
        if t == 0:
            return Image.fromarray(self.image)
        dx,dy=self.displacement(t)
        out=self.source_cell(self.x,self.y,dx,dy)
        cover=(out[:,:,3]>0).astype(int)
        first_visible=out.copy()
        # Native coverage protects one-pixel twigs at the outside of an arc.
        # Interior cells always use the centre sample, keeping ink clusters and fruit markings stable.
        for ox,oy in ((-.33,0),(.33,0),(0,-.33),(0,.33),
                      (-.33,-.33),(.33,-.33),(-.33,.33),(.33,.33)):
            sample=self.source_cell(self.x+ox,self.y+oy,dx,dy)
            occupied=sample[:,:,3]>0
            missing = (first_visible[:,:,3] == 0) & occupied
            first_visible[missing] = sample[missing]
            cover+=occupied
        # Use the majority coverage on both edges so the branch does not get
        # thicker as it moves away from the neutral pixel lattice.
        fill=(out[:,:,3]==0)&(cover>=5)
        out[fill]=first_visible[fill]
        out[(out[:,:,3]>0)&(cover<=3)]=0
        for sy,sx,ty,tx in self.twig_links:
            ax, ay = sx+dx[sy,sx], sy+dy[sy,sx]
            bx, by = tx+dx[ty,tx], ty+dy[ty,tx]
            gap=(np.abs(np.rint(bx)-np.rint(ax))>1) | (np.abs(np.rint(by)-np.rint(ay))>1)
            for portion in (0,.5,1):
                xx=np.rint(ax*(1-portion)+bx*portion).astype(int)
                yy=np.rint(ay*(1-portion)+by*portion).astype(int)
                empty=out[yy,xx,3]==0
                if portion==.5:
                    empty &= gap
                v,u=(sy,sx) if portion<=.5 else (ty,tx)
                out[yy[empty],xx[empty]]=self.image[v[empty],u[empty]]
        pinned=self.mobility==0
        out[pinned]=self.image[pinned]
        return Image.fromarray(out)


def build(directory):
    rig_file=directory/'source/wind-rig.json'
    data=json.loads(rig_file.read_text(encoding='utf8'))
    if data.get('schema') != RIG_SCHEMA:
        raise ValueError(f'Unsupported branch rig: {rig_file}')
    rig=NativeRig(Image.open(directory/'base.png'),data)
    frames = []
    durations = []
    count = data['exposures']
    period = data['cycleMs']
    poses = [rig.pose(i/count) for i in range(count)]
    for frame, exposure in zip(poses, exposure_durations(poses, period, data['medium'])):
        if frames and frame.tobytes()==frames[-1].tobytes():
            durations[-1]+=exposure
        else:
            frames.append(frame)
            durations.append(exposure)
    if len(frames)>1 and frames[-1].tobytes()==frames[0].tobytes():
        durations[0] += durations.pop()
        frames.pop()
    dest=directory/'wind'
    dest.mkdir(exist_ok=True)
    size=frames[0].size
    sheet=Image.new('RGBA',(size[0]*len(frames),size[1]))
    paths=[]
    for i,frame in enumerate(frames):
        path=dest/f'{i}.png'
        frame.save(path)
        sheet.paste(frame,(i*size[0],0))
        paths.append(path.relative_to(ROOT).as_posix())
    sheet_path=directory/'wind-sheet.png'
    sheet.save(sheet_path)
    meta_file=directory/'asset.json'
    meta=json.loads(meta_file.read_text(encoding='utf8'))
    clip=next(c for c in meta['animations'] if c['name']=='wind')
    previous_paths=clip['frames']
    clip.update(frames=paths,durationsMs=durations,loop=True,sheet=sheet_path.relative_to(ROOT).as_posix(),
                rig=rig_file.relative_to(ROOT).as_posix())
    meta_file.write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    for old in set(previous_paths).difference(paths):
        old_path=ROOT/old
        if old_path.parent==dest and old_path.suffix=='.png' and old_path.stem.isdecimal():
            old_path.unlink(missing_ok=True)
    return len(frames)


if __name__=='__main__':
    arg=argparse.ArgumentParser(description=__doc__)
    arg.add_argument('ids',nargs='*',help='Library IDs. When omitted, render all compatible branch rigs.')
    args=arg.parse_args()
    library = (ROOT/'library').resolve()
    folders_by_id = {}
    for rig in sorted(library.glob('*/source/wind-rig.json')):
        folder = rig.parents[1]
        if folder.resolve().parent != library or not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', folder.name):
            continue
        if json.loads(rig.read_text(encoding='utf8')).get('schema') == RIG_SCHEMA:
            folders_by_id[folder.name] = folder
    for requested in args.ids:
        if requested not in folders_by_id:
            arg.error(f'Unknown or unsupported library ID: {requested}')
    folders = [folders_by_id[s] for s in args.ids] if args.ids else folders_by_id.values()
    for folder in folders:
        print(folder.name,build(folder))
