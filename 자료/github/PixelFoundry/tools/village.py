"""Build the native market paving, prop exports and the connected village map."""
import json
import math
from pathlib import Path
from PIL import Image, ImageColor
from regional_terrain import corner_field

ROOT=Path(__file__).resolve().parents[1]
REG=ROOT/'library'
def save_json(path,data):
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
def link(path):
    return path.relative_to(ROOT).as_posix()
def asset_data(identifier,ko,en,category,size,pivot):
    return dict(id=identifier,nameKo=ko,nameEn=en,category=category,regions=['village'],
        image=f'library/{identifier}/base.png',width=size[0],height=size[1],pivot=pivot,
        animations=[],variants=[],transitions=[],licenseStatus='CC0-1.0',codeLicense='MIT',version='1.0.0',rightsHolder='PixelFoundry contributors')

def stamp(im,rows,origin,colors):
    for y,row in enumerate(rows):
        for x,key in enumerate(row):
            if key!='.':im.putpixel((origin[0]+x,origin[1]+y),colors[key])

def compose(*imgs):
    out=imgs[0].copy()
    for image in imgs[1:]:out.alpha_composite(image)
    return out

def stitch_axis(chart,period):
    # Carve the least disruptive join through actual stone colors. No RGB
    # interpolation: the output retains the source image's palette.
    import numpy as np
    h,w,_=chart.shape
    overlap=w-period
    cost=np.sum((chart[:,:overlap,:3].astype(float)-chart[:,period:,:3])**2,axis=2)
    score=cost[0].copy()
    parents=np.zeros((h,overlap),dtype=int)
    for y in range(1,h):
        left=np.r_[np.inf,score[:-1]]
        right=np.r_[score[1:],np.inf]
        candidates=np.stack([left,score,right])
        delta=np.argmin(candidates,axis=0)-1
        parents[y]=np.arange(overlap)+delta
        score=cost[y]+np.min(candidates,axis=0)
    cut=int(score.argmin())
    out=chart[:,:period].copy()
    for y in range(h-1,-1,-1):
        out[y,:cut+1]=chart[y,period:period+cut+1]
        cut=parents[y,cut]
    return out

def seamless(source,period):
    import numpy as np
    horizontal=stitch_axis(np.asarray(source),period)
    return Image.fromarray(stitch_axis(horizontal.transpose(1,0,2),period).transpose(1,0,2))

def edge(grass,tile,mask):
    if mask==0:return grass.copy()
    if mask==15:return tile.copy()
    out=grass.copy()
    for y in range(32):
        for x in range(32):
            val=corner_field(mask,x,y)
            material=tile.getpixel((x,y))
            stone=material[0]+material[1]>295
            if val>.51 or (val>.437 and stone):out.putpixel((x,y),material)
            elif val>.407:out.putpixel((x,y),(144,145,110,255))
    for x,y in [(2,5),(9,14),(20,9),(23,22),(8,27)]:
        if .39<corner_field(mask,x+1,y+1)<.49:
            stamp(out,['..h..','.lls.','..ss.'],(x,y),dict(h=(168,172,114,255),l=(146,151,89,255),s=(119,130,79,255)))
    return out

def cobble():
    import numpy as np
    dest=REG/'cobble-lane'
    for name in ['source','variants','transitions','field-edges']:(dest/name).mkdir(parents=True,exist_ok=True)
    chart=Image.open(dest/'source/pavement-chart.png').convert('RGBA')
    field=seamless(chart,128)
    base=seamless(chart.crop((50,45,90,85)),32)
    base.save(dest/'base.png')
    pixels=np.asarray(base);shade=pixels[:,:,0].astype(float)+pixels[:,:,1]
    layers=[shade<294,(shade>=294)&(shade<340),shade>=340]
    source=[]
    for key,keep in zip(['grout','hand-cut-setts','moss-and-wear'],layers):
        out=pixels.copy();out[~keep]=0
        p=dest/'source'/f'{key}.png';Image.fromarray(out).save(p);source.append(link(p))
    variants={}
    for i,(x,y) in enumerate([(5,8),(77,58),(33,83)]):
        mat=seamless(chart.crop((x,y,x+40,y+40)),32)
        p=dest/'variants'/f'setts-{i+1}.png';mat.save(p);variants[f'setts-{i+1}']=link(p)
    drain=base.copy()
    metal={k:(*ImageColor.getrgb('#'+v),255) for k,v in dict(z='575a50',d='6a6a56',m='8a8771',h='b2ad8e').items()}
    stamp(drain,['..hhhhhhhhhh..','.hmmmmmmmmmmh.','.mzzdmzzdmzzm.','.mzzdmzzdmzzm.','.mdddmdddmddm.','.mmmmmmmmmmmm.','..dddddddddd..'],(9,11),metal)
    drain_path=dest/'variants/drain.png';drain.save(drain_path);variants['drain']=link(drain_path)
    grass=Image.open(ROOT/'assets/A/terrain/base.png').convert('RGBA')
    edges=[]
    for mask in range(16):
        path=dest/'transitions'/f'{mask}.png';edge(grass,base,mask).save(path);edges.append(link(path))
    matrix={}
    for j in range(4):
        for i in range(4):
            tile=field.crop((i*32,j*32,i*32+32,j*32+32))
            path=dest/'variants'/f'field-{i}-{j}.png';tile.save(path)
            matrix[f'{i},{j}']=link(path)
            for mask in range(1,15):
                edge(grass,tile,mask).save(dest/'field-edges'/f'{i}-{j}-{mask}.png')
    data=asset_data('cobble-lane','종자 골목 돌길','Seed Market Setts','terrain',(32,32),[0,0])
    data.update(variants=list(variants.values())+list(matrix.values()),variantRoles=variants,transitions=edges,
        cornerBits=['NW','NE','SW','SE'],editable=source,macroSize=4,macroCells=matrix,
        patternSource=link(dest/'source/pavement-chart.png'),macroEdgePattern='library/cobble-lane/field-edges/{x}-{y}-{mask}.png')
    save_json(dest/'asset.json',data)

PROPS={
    'seed-exchange':('씨앗 교환소','Seed Exchange','buildings'),
    'village-bakery':('복숭앗빛 화덕 빵집','Apricot Oven Bakery','buildings'),
    'covered-produce-stall':('채소 천막 가판대','Covered Produce Stall','buildings'),
    'village-bench':('장터 참나무 벤치','Market Oak Bench','buildings')}

def export_native(identifier):
    # The three editable, binary-alpha layers are the native art masters.
    dest=REG/identifier
    shelf=dest/'source'
    paths=[shelf/(n+'.png') for n in ('structure','surface','sunlight')]
    if not all(p.exists() for p in paths):return
    image=compose(*(Image.open(p).convert('RGBA') for p in paths))
    image.save(dest/'base.png')
    spec=json.loads((shelf/'placement.json').read_text(encoding='utf8'))
    data=asset_data(identifier,*PROPS[identifier],image.size,spec['pivot'])
    data.update(collisionRectRelativeToPivot=spec['collision'],shadow=link(dest/'shadow.png'),
        editable=[link(p) for p in paths],method='Pixel-art study reconstructed on the native grid and edited in separate material/value cels.')
    if 'door' in spec:data['doorLocal']=spec['door']
    save_json(dest/'asset.json',data)

def dist_seg(x,y,a,b):
    dx,dy=b[0]-a[0],b[1]-a[1]
    t=max(0,min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)))
    return math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)
def inside_lane(i,j):
    x,y=i*32,j*32
    ways=[(42,[(-40,262),(70,251),(147,230),(227,214),(312,201),(398,207),(514,229),(615,256)]),
          (28,[(140,237),(143,208),(145,179)]),(28,[(375,211),(389,189),(409,165)]),
          (18,[(288,208),(301,250),(308,275)])]
    return any(dist_seg(x,y,a,b)<r for r,points in ways for a,b in zip(points,points[1:]))

def village():
    if not all((REG/x/'asset.json').exists() for x in PROPS):return
    def prop(id,x,y,**extra):
        record=json.loads((REG/id/'asset.json').read_text(encoding='utf8'))
        object=dict(kind='prop',id=id,x=x,y=y,image=record['image'],pivot=record['pivot'])
        if record.get('shadow'):object['shadow']=record['shadow']
        if record.get('collisionRectRelativeToPivot'):object['collision']=record['collisionRectRelativeToPivot']
        object.update(extra)
        return object
    tiles=[]
    for j in range(10):
        for i in range(18):
            seed=(i*213+j*563+i*j*17)%4
            mask=sum(int(inside_lane(i+dx,j+dy))<<b for b,(dx,dy) in enumerate([(0,0),(1,0),(0,1),(1,1)]))
            if mask==15:
                path=f'variants/field-{i%4}-{j%4}.png'
                if (i,j) in ((6,7),(15,7)):path='variants/drain.png'
                tile=dict(image='library/cobble-lane/'+path)
            elif mask:tile=dict(image=f'library/cobble-lane/field-edges/{i%4}-{j%4}-{mask}.png')
            else:tile=dict(variant=seed,worn=0)
            tiles.append(dict(x=i*32,y=j*32,**tile))
    objects=[prop('seed-exchange',138,201),prop('village-bakery',394,178),
             prop('covered-produce-stall',74,294),prop('village-bench',303,269),
             dict(kind='human',x=540,y=242),dict(kind='cat',x=220,y=266),dict(kind='tree',x=575,y=131)]
    if (REG/'fruit-crate/asset.json').exists():objects.append(prop('fruit-crate',126,282))
    if (REG/'herbalist/asset.json').exists():
        objects.append(prop('herbalist',222,210,dialogue=dict(name='장터 약초상',nameEn='Market herbalist',
             text='오늘은 씨앗 서랍을 정리하는 날이에요. 마른 사프란은 종이 봉투에 담아 두면 좋아요.',
             textEn='I’m sorting the seed drawers today. A folded paper packet works well for dry saffron.',
             portrait='library/herbalist-portrait/base.png')))
    notes=[('drift',-12,28),('rush',4,65),('bloom',12,79),('scree',19,102),
           ('bank',203,90),('rush',248,112),('chips',277,112),('bloom',252,140),
           ('rush',15,183),('herbs',7,192),('mat',486,115),('scree',494,146),
           ('bloom',530,136),('rush',507,157),('herbs',178,281),('drift',185,281),
           ('chips',246,288),('bloom',354,282),('mat',385,273),('scree',421,285),
           ('bank',461,287),('rush',542,291)]
    data=dict(size=[576,320],tileSize=32,cameraOffset=[0,-72],tiles=tiles,details=[dict(type=k,x=x,y=y) for k,x,y in notes],
        objects=objects,tour=[[540,242],[491,224],[417,213],[349,215],[306,234],[338,246],[410,236],[479,241]],
        catRoute=[[220,266],[264,266]],barriers=[],exits=[dict(x=559,y=199,w=17,h=88,to='farm',spawn=[48,242])])
    save_json(ROOT/'metadata/village.json',data)

if __name__=='__main__':
    cobble()
    for identifier in PROPS:export_native(identifier)
    village()
