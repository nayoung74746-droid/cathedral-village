"""Bake a four-beat feline walk, standing rest and seated acting from editable native pigments."""
from pathlib import Path
import argparse
import json
import math

import numpy as np
from PIL import Image

from animate import gif_preview

ROOT = Path(__file__).resolve().parents[1]
TAU = math.tau
Y, X = np.mgrid[:48, :48]
STANCE = .625


def smooth(t):
    t = np.clip(t, 0, 1)
    return t*t*(3-2*t)


def remap(image, dx, dy):
    """Sample painted texels at integer centres; empty source space stays transparent."""
    a = np.asarray(image)
    sx, sy = np.rint(X-dx).astype(int), np.rint(Y-dy).astype(int)
    keep = (sx >= 0) & (sy >= 0) & (sx < 48) & (sy < 48)
    result = np.zeros_like(a)
    result[keep] = a[sy[keep], sx[keep]]
    return Image.fromarray(result)


def tail_fractions(path):
    """Arc distance from the sacrum. Unlike a row mask this follows the curl at the tip."""
    best = np.full(X.shape, np.inf)
    where = np.zeros(X.shape)
    lengths = [math.dist(a,b) for a,b in zip(path,path[1:])]
    offset = 0.
    for (ax,ay),(bx,by),length in zip(path,path[1:],lengths):
        t = np.clip(((X-ax)*(bx-ax)+(Y-ay)*(by-ay))/(length*length),0,1)
        dist = (X-ax-t*(bx-ax))**2 + (Y-ay-t*(by-ay))**2
        closer = dist<best
        where[closer] = (offset+length*t[closer])/sum(lengths)
        best = np.minimum(best,dist)
        offset += length
    return smooth((where-.14)/.86)


def tail_offsets(u, phase, reach_x, reach_y, neutral=False):
    lag = .86*u
    # Two joints transmit a counter-swing through the curve, while the root follows the pelvis.
    swing = np.sin(phase-lag)
    curl = np.sin(2*phase-lag-.45)
    if neutral:
        swing = swing - np.sin(-lag)
        curl = curl - np.sin(-lag-.45)
    return u*(reach_x*swing+.36*curl), u*(reach_y*curl-.26*swing)


def paw_path(phase, stride, floor, hind):
    """A stance paw moves backwards locally at precisely the rate the animal travels."""
    if phase < STANCE:
        return stride*(phase-STANCE/2), floor
    t = (phase-STANCE)/(1-STANCE)
    advance = stride*(1-STANCE)
    x = stride*STANCE*(.5-smooth(t)) + advance*(2*t**3-3*t*t+t)
    lift = (4.0 if hind else 3.5) * math.sin(math.pi*t)**1.35
    return x, floor-lift


def elbow_point(root, carpus, upper, lower, bend):
    """Two-bone joint around a planted toe; fore elbow and hind stifle bend oppositely."""
    dx, dy = carpus[0]-root[0], carpus[1]-root[1]
    span = max(1e-5, math.hypot(dx,dy))
    upper = max(upper,span-lower+.02)
    along = (upper**2-lower**2+span**2)/(2*span)
    height = math.sqrt(max(0,upper**2-along**2))*bend
    return (root[0]+(dx*along+dy*height)/span,root[1]+(dy*along-dx*height)/span)


class PaintedLeg:
    def __init__(self, folder, info, paws):
        self.near = info['near']
        self.hind = info['kind']=='hind'
        self.anchor = info['root']
        self.phase = (0 if self.hind else -.20)+(0 if self.near else .5)
        source = np.array(Image.open(folder/info['layer']).convert('RGBA'))
        self.rows = {}
        for y, line in enumerate(source):
            xs = np.flatnonzero(line[:,3])
            if len(xs):
                stamp = line[xs[0]:xs[-1]+1].copy()
                if not self.near:
                    # A single material ramp keeps the far limbs legible as they cross the near paws.
                    stamp[:,:3] = np.rint(stamp[:,:3]*[.80,.80,.83]).astype('uint8')
                self.rows[y] = stamp
        self.first, self.last = min(self.rows),max(self.rows)
        self.paws = {}
        for name,filename in paws.items():
            a=np.array(Image.open(folder/filename).convert('RGBA'))
            if not self.near:
                a[:,:,:3]=np.rint(a[:,:,:3]*[.75,.75,.80]).astype('uint8')
            self.paws[name]=Image.fromarray(a)

    def paint_bones(self, positions):
        # Register the transverse fur sections along the bones, including at a nearly
        # horizontal hock. A scanline taken straight across the sprite splits that joint.
        joints=np.array(positions,dtype=float)
        distances=np.linalg.norm(np.diff(joints,axis=0),axis=1)
        path=np.r_[0,np.cumsum(distances)]
        source_y=[self.first,35,39 if self.hind else 40,self.last-1]
        widths=[2.95,2.05,1.47,1.08] if self.hind else [2.08,1.70,1.30,1.04]
        if not self.near:widths=[v*.90 for v in widths]
        nearest=np.full(X.shape,np.inf)
        pigment=np.zeros((48,48,4),dtype='uint8')
        for i,((ax,ay),(bx,by)) in enumerate(zip(joints,joints[1:])):
            dx,dy=bx-ax,by-ay
            length=distances[i]
            t=np.clip(((X-ax)*dx+(Y-ay)*dy)/max(length**2,1e-8),0,1)
            off_x,off_y=X-ax-t*dx,Y-ay-t*dy
            along=path[i]+t*length
            width=np.interp(along,path,widths)
            distance=np.hypot(off_x,off_y)/width
            selected=(distance<=1)&(distance<nearest)
            yy,xx=np.nonzero(selected)
            if not len(xx):continue
            nearest[selected]=distance[selected]
            # The pigments on the left and right edges stay on those edges as a joint flexes.
            across=(off_x*dy-off_y*dx)/max(length,1e-8)
            u=np.clip(.5+across[selected]/(2*width[selected]),0,1)
            rows=np.rint(np.interp(along[selected],path,source_y)).astype(int)
            for j,(y,x) in enumerate(zip(yy,xx)):
                row=self.rows[rows[j]]
                pigment[y,x]=row[round(u[j]*(len(row)-1))]
        return Image.fromarray(pigment)

    def pose(self, t, stride, bias_y, resting):
        q = (t+self.phase) % 1
        ax,ay = self.anchor
        floor = 44.0 if self.near else 43.0
        step,foot_y = paw_path(q, stride, floor, self.hind)
        paw_x = ax + step - (.9 if not self.hind else 1.7)
        if resting:
            foot_y = floor
        root = (ax-.78*math.cos(TAU*(q-.06)), ay+bias_y-(0 if self.near else .55))
        swing = max(0,(q-STANCE)/(1-STANCE))
        fold = 0 if resting else math.sin(math.pi*swing)
        if self.hind:
            hock = (paw_x+2.7+1.65*fold,foot_y-4.85+.35*fold)
            joint = elbow_point(root,hock,5.75,5.20,-1.)
        else:
            hock = (paw_x+.82+2.05*fold,foot_y-2.85-.60*fold)
            joint = elbow_point(root,hock,5.65,6.0,1.)
        ankle=(paw_x+.45,foot_y-1.65)
        leg=self.paint_bones([root,joint,hock,ankle])
        shape='planted' if resting or not swing else 'tucked' if swing<.62 else 'reaching'
        # Add the toe pad on its own pixel grid. On stance the same toe can be tracked on the ground.
        leg.alpha_composite(self.paws[shape],(round(paw_x)-2,round(foot_y)-2))
        return leg


class Cat:
    def __init__(self, source):
        self.source=source
        folder=source/'locomotion'
        self.model=json.loads((folder/'gait.json').read_text(encoding='utf8'))
        self.torso = Image.open(source/'walking-torso.png').convert('RGBA')
        self.tail = Image.open(source/'walking-tail.png').convert('RGBA')
        self.tail_u = tail_fractions(self.model['tailSpine'])
        self.legs = [PaintedLeg(folder,s,self.model['pawLayers']) for s in self.model['legs']]
        self.front = self.model['legs'][0]['root'][0]
        self.hip = self.model['legs'][2]['root'][0]
        self.end_weight = smooth((X-self.front)/(self.hip-self.front))
        self.head_weight = 1-smooth((X-(self.front-6))/9)
        self.rest_body = Image.open(source/'01-body.png').convert('RGBA')
        self.rest_tail = Image.open(source/'02-tail.png').convert('RGBA')
        self.rest_tail_u = tail_fractions(self.model['restTailSpine'])
        self.eyes = {s:Image.open(source/('03-eyes-'+s+'.png')).convert('RGBA') for s in ('open','narrow','closed')}

    def profile(self, t, rest_phase=None, blink=False):
        resting = rest_phase is not None
        # Offset zero to the transfer of support, where a standing pose can join the walk.
        t = t+.185
        p = TAU*t
        shoulder = -.67*math.cos(2*p-.50)
        pelvis = -.82*math.cos(2*p+.85)
        base_dx = .65*np.sin(p-.42)*(1-self.end_weight)-.4*np.sin(p+.18)*self.end_weight
        dy = (1-self.end_weight)*shoulder + self.end_weight*pelvis
        dy = dy*(1-.65*self.head_weight)
        tail_dx,tail_dy = tail_offsets(self.tail_u,p,1.30,.62)
        if resting:
            q=TAU*rest_phase
            dy = dy - .69*math.sin(q)**2 * (1-self.end_weight)
            base_dx = base_dx-.77*math.sin(q)*self.head_weight
            idle_x,idle_y = tail_offsets(self.tail_u,q,1.48,.66,neutral=True)
            tail_dx,tail_dy = tail_dx+idle_x,tail_dy+idle_y
        torso = self.torso
        if blink:
            torso=torso.copy()
            ex,ey=self.model['eye']
            torso.putpixel((ex+1,ey),torso.getpixel((ex+1,ey-1)))
            torso.putpixel((ex,ey),torso.getpixel((ex,ey+1)))
        torso = remap(torso,base_dx,dy)
        tail = remap(self.tail,tail_dx,tail_dy+pelvis)
        frame=Image.new('RGBA',(48,48))
        legs=[leg.pose(t,self.model['stridePixels'],pelvis if leg.hind else shoulder,resting) for leg in self.legs]
        for leg,part in zip(self.legs,legs):
            if not leg.near:frame.alpha_composite(part)
        frame.alpha_composite(tail)
        for leg,part in zip(self.legs,legs):
            if leg.near:frame.alpha_composite(part)
        frame.alpha_composite(torso)
        return frame

    def seated(self,t,eye):
        p=TAU*t
        body=self.rest_body.copy()
        body.alpha_composite(self.eyes[eye])
        nx,ny=self.model['restNeck']
        head=1-smooth((Y-(ny-3))/9)
        trunk=1-smooth((Y-ny)/(41-ny))
        # Head orientation, breathing and the one listening ear have different clocks.
        glance=math.sin(p)*(.5+.5*math.sin(p-.30))
        dx=1.38*glance*head + .30*math.sin(2*p)*trunk
        dy=-.93*(math.sin(p)**2)*trunk
        (bx,by),(tx,ty)=self.model['restEar']
        ear=smooth((by-Y)/max(1,by-ty))*(1-smooth((np.abs(X-tx)-2)/3))
        twitch=1.4*math.exp(-((t-.61)/.042)**2)-.72*math.exp(-((t-.67)/.051)**2)
        body=remap(body,dx+ear*twitch,dy+.43*ear*twitch)
        is_low=self.model['restTailSpine'][-1][1] > 37
        tail_dx,tail_dy = tail_offsets(self.rest_tail_u,p,1.25 if is_low else 2.25,
                                       -.62 if is_low else 1.02,neutral=True)
        tail = remap(self.rest_tail,tail_dx,tail_dy)
        frame=body.copy()
        frame.alpha_composite(tail)
        # A diagonal one-pixel tail tip can separate at the outermost pixel-grid rounding.
        pixels=np.array(frame)
        alpha=np.pad((pixels[:,:,3]>0).astype('uint8'),1)
        neighbours=sum(alpha[y:y+48,x:x+48] for y in range(3) for x in range(3))
        pixels[(pixels[:,:,3]>0)&(neighbours==1)]=0
        return Image.fromarray(pixels)


def clip(output, name, frames, times, compress=False):
    if compress:
        poses, delays = [], []
        for img, ms in zip(frames,times):
            if poses and poses[-1].tobytes()==img.tobytes():
                delays[-1]+=ms
            else:
                poses.append(img)
                delays.append(ms)
        frames,times=poses,delays
    folder=output/name
    folder.mkdir(parents=True,exist_ok=True)
    for i,im in enumerate(frames):
        im.save(folder/f'{i}.png')
    for p in folder.glob('*.png'):
        if p.stem.isdecimal() and int(p.stem)>=len(frames):
            p.unlink()
    (folder/'timing.json').write_text(json.dumps(dict(name=name,durationsMs=times,loop=True))+'\n',encoding='utf8')
    return frames,times


def build(style, root=ROOT):
    source=root/'source/editable'/style/'cat'
    output=root/'assets'/style/'cat'
    model=Cat(source)
    count=model.model['walkFrames'];period=model.model['cycleMs']
    boundaries=[round(i*period/count) for i in range(count+1)]
    timing=[b-a for a,b in zip(boundaries,boundaries[1:])]
    walk=[model.profile(i/count) for i in range(count)]
    standing=[model.profile(0,i/36,blink=i in (22,23)) for i in range(36)]
    sheet=Image.new('RGBA',(48*count,96))
    for row, direction in enumerate(('w','e')):
        def face(im):
            return im if direction=='w' else im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        native=[face(im) for im in walk]
        clip(output,'walk-'+direction,native,timing)
        for i,im in enumerate(native):
            sheet.paste(im,(48*i,48*row))
        idle=[face(im) for im in standing]
        clip(output,'idle-'+direction,idle,[105]*36,True)
        (output/'facing').mkdir(exist_ok=True)
        idle[0].save(output/'facing'/(direction+'.png'))
    sheet.save(output/'walk-sheet.png')
    frames=[]
    n=48
    for i in range(n):
        eye='closed' if i==19 else 'narrow' if i in (18,20) else 'open'
        frames.append(model.seated(i/n,eye))
    frames,times=clip(output,'idle',frames,[90]*n,True)
    frames[0].save(output/'base.png')
    sheet=Image.new('RGBA',(48*len(frames),48))
    for i,im in enumerate(frames):sheet.paste(im,(i*48,0))
    sheet.save(output/'sheet.png')
    gif_preview(frames,times,output/'idle.gif')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('styles',nargs='*',metavar='STYLE',help='A, B or C. Defaults to the installed native models.')
    options=parser.parse_args().styles or [s for s in 'ABC' if (ROOT/'source/editable'/s/'cat/locomotion/gait.json').exists()]
    for s in options:
        if s not in ('A','B','C'):parser.error('Unknown cat style: '+s)
        build(s)

