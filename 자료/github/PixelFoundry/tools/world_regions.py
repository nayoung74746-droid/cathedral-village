"""Build the connected town, headlands, mountain and excavation maps from native art."""
from pathlib import Path
from functools import lru_cache
import hashlib,json,math
import numpy as np
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
# Road centre lines are interpolated between control points in world pixels.
# The landscape at each side of the road, horizon, waterline and buildings are authored per district.
DISTRICTS={
'residential':dict(size=(736,352),earth='forest-humus',road='ochre-track',path=[(0,263),(132,240),(255,236),(390,267),(536,246),(735,238)],radius=32,sky='valley-town',horizon=86,
 props=[('cobbler-house',107,186),('redbrick-school',384,193),('country-bus-stop',612,193),('street-postbox',225,209),('low-rubble-wall',277,186),('climbing-rose',67,192),('silver-birch',694,198),('mountain-maple',29,310),('terracotta-planter',466,200),('cotton-shrub',592,296),('rural-postwoman',216,240),('school-pupil',379,225),('small-sheepdog',485,284)],spawn=(287,250)),
'mountain':dict(size=(768,384),earth='alpine-scree',road='mountain-switchback',path=[(0,282),(116,240),(237,252),(329,291),(458,250),(560,211),(767,214)],radius=31,sky='folded-ridgelines',horizon=118,
 props=[('mountain-refuge',150,225),('stratified-outcrop',387,207),('ridge-watchtower',658,200),('red-pine',45,270),('mountain-fern',239,236),('limestone-column',517,206),('alpine-guide',314,272),('spotted-doe',544,290),('pyrite-vein',461,311),('forked-waypost',719,257)],spawn=(326,284)),
'harbor':dict(size=(800,384),earth='tidal-sandbar',road='ochre-track',path=[(0,237),(142,221),(295,213),(422,237),(602,215),(799,210)],radius=32,water='coastal-surface',shore=[(0,295),(95,282),(216,306),(324,293),(457,279),(575,285),(712,260),(800,253)],sky='tide-horizon',horizon=50,
 props=[('fishmonger-shop',92,172),('fisher-gable',304,157),('customs-warehouse',622,175),('quayside-crane',748,249),('shipping-cask',185,198),('reeved-rope-block',686,222),('weathered-packing-crate',566,195),('coastal-lugger',495,365),('bleached-driftwood',47,276),('estuary-captain',413,237),('shore-fisher',216,269),('sea-gull',658,267),('tidal-shell-colony',138,278)],spawn=(338,229)),
'underwater':dict(size=(704,352),earth='coral-sand',road='ocean-trench',path=[(0,267),(129,255),(255,216),(406,239),(542,269),(704,244)],radius=49,sky='submerged-sunbeams',horizon=144,
 props=[('kelp-grove',51,238),('branching-coral',193,207),('sea-fan',373,203),('sea-grapes',488,259),('tidal-shell-colony',104,293),('moon-jelly',315,176),('coral-seahorse',447,226),('spiral-hermit',205,272),('tide-octopus',588,269),('abyss-manta',636,180)],spawn=(254,243),player='young-diver',ambient='submerged-caustics'),
'cavern':dict(size=(736,352),earth='basalt-cavern',road='mine-rail',path=[(0,267),(120,258),(237,248),(364,262),(495,241),(611,237),(736,220)],radius=23,
 props=[('adit-entrance',97,164),('underground-wheel',343,176),('clay-smelting-furnace',616,192),('pyrite-vein',195,190),('azurite-vein',484,186),('amethyst-geode',687,269),('mine-foreman',259,238),('longleg-spider',396,303),('basalt-golem',554,235),('cave-bat',422,138),('oil-desk-lamp',121,212)],spawn=(251,252),player='joiner-apprentice',ambient='suspended-silt'),
'ruins':dict(size=(768,384),earth='ruined-pavement',road='altar-mosaic',path=[(0,264),(155,264),(291,237),(405,239),(545,258),(768,249)],radius=26,sky='cloister-distance',horizon=113,
 props=[('fallen-ruin-gateway',232,191),('bastion-curtain',536,184),('limestone-column',60,220),('blue-moss-island',328,276),('wood-ear-fungus',455,271),('banded-treasure-chest',720,215),('ruin-archaeologist',319,242),('ossuary-sentinel',475,277),('crownroot-colossus',653,260)],spawn=(300,250),player='joiner-apprentice',ambient='geode-aura'),
'snowfield':dict(size=(704,352),earth='snowfield-drift',road='permafrost',path=[(0,277),(127,249),(222,261),(343,226),(433,236),(589,253),(704,224)],radius=23,sky='winter-constellations',horizon=104,
 props=[('lunar-observatory',411,193),('cryptomeria',54,215),('ice-stalagmites',201,186),('lightning-snag',586,201),('brass-observing-telescope',505,221),('timber-wolf',570,268),('field-hare',148,259),('travelling-lutenist',340,232)],spawn=(348,246),ambient='blizzard-flakes'),
'storm-watch':dict(size=(672,352),earth='river-shingle',road='tidal-mudflat',path=[(0,253),(109,237),(232,253),(380,246),(491,205),(672,234)],radius=24,water='coastal-surface',shore=[(0,300),(114,313),(250,288),(371,294),(497,268),(672,284)],sky='saltwind-cliffs',horizon=71,
 props=[('headland-lighthouse',346,207),('saltworks-sluice',579,232),('shore-palm',68,220),('bleached-driftwood',191,278),('salt-porter',496,243),('lightkeeper',258,238),('sea-gull',398,261)],spawn=(294,248),storm=True),
'orchard':dict(size=(736,384),earth='forest-humus',road='ochre-track',path=[(0,242),(140,229),(281,243),(402,262),(530,233),(736,237)],radius=28,sky='towering-cumulus',horizon=88,
 props=[('field-windmill',133,226),('implement-barn',535,201),('mandarin-tree',303,192),('orchard-pear',675,196),('barred-hen',441,250),('ranch-keeper',359,239),('wool-sheep',604,290),('field-hare',164,266),('saffron-crocus',220,304)],spawn=(348,248)),
}
ROOMS={
'bakery-kitchen':('kiln-brick-wall','timber-floor',[('bakers-kneading-bench',89,138),('limestone-fireplace',231,125),('pastry-glass-case',397,150),('dish-rack',166,97),('baker',277,177),('spindle-dining-chair',79,193),('family-trestle-table',113,185)]),
'seed-store':('plaster-wall','loft-joists',[('stepped-goods-rack',95,137),('linen-cupboard',215,122),('merchant-counter',371,146),('terracotta-planter',33,150),('narrow-drawer-chest',442,133),('seed-merchant',293,166),('cotton-shrub',62,211)]),
'fisher-home':('ashlar-wall','timber-floor',[('cedar-wardrobe',64,133),('linen-bed',416,182),('soapstone-sink',180,139),('celadon-teapot',211,112),('moss-linen-sofa',296,157),('coastal-chart-frame',261,81),('oil-desk-lamp',131,124),('sea-cartographer',186,182)]),
}
# Each door stores a real walkable point on the other side. The first region keeps its old routes.
LINKS=[
('village',(26,221),'residential',(698,239)),('village',(95,209),'seed-store',(237,221)),('village',(436,186),'bakery-kitchen',(240,219)),
('residential',(25,257),'harbor',(758,215)),('harbor',(297,177),'fisher-home',(242,222)),('harbor',(203,274),'underwater',(55,255)),
('harbor',(29,241),'storm-watch',(633,237)),('forest',(599,203),'mountain',(42,281)),('mountain',(717,215),'snowfield',(43,267)),
('mountain',(467,298),'cavern',(61,261)),('cavern',(667,234),'ruins',(48,263)),('farm',(673,286),'orchard',(42,240))]
SPEECH={'rural-postwoman':('학교 앞 우편함에는 해가 지기 전에 들러요.','I collect the school post before sundown.'),'estuary-captain':('남쪽 조개밭에서 잠수하면 얕은 여로 들어갈 수 있소.','Dive at the southern shell bank to reach the reef.'),'alpine-guide':('철로 입구는 고개 아래, 눈길은 동쪽이오.','The mine lies below the pass. The snow road runs east.'),'mine-foreman':('청색 광맥을 지나면 옛 회랑이 나와.','The old cloister lies past the blue mineral vein.'),'ruin-archaeologist':('홍수 때 새긴 돌의 물결선을 보세요.','See the ripples carved after the flood.'),'seed-merchant':('완두는 서늘할 때 먼저 심어요.','Sow peas while the earth is still cool.'),'hearth-baker':('첫 빵은 호박이 익을 때쯤 나와요.','The first loaf is ready when the squash is ripe.'),'lightkeeper':('조수가 돌아서면 난간 안쪽으로 걸으세요.','Stay inside the rail when the tide turns.')}
MONSTERS={'basalt-golem','longleg-spider','ossuary-sentinel','crownroot-colossus','abyss-manta','amber-slime'}
def interp(xs,points):
    return np.interp(xs,[p[0] for p in points],[p[1] for p in points])
@lru_cache(maxsize=800)
def pixels(path):
    with Image.open(ROOT/path) as im:return np.array(im.convert('RGBA'))
def tile(rec,x,y,phase=0):
    key=f"{x%rec.get('macroSize',1)},{y%rec.get('macroSize',1)}" if isinstance(rec.get('macroSize',1),int) else ''
    path=rec.get('macroTiles',{}).get(key,rec['image'])
    frames=rec.get('macroFrames',{})
    if isinstance(frames,dict):
        values=frames.get(key,[])
        if values:path=values[phase%len(values)]
    return path
def texture_file(arr,store):
    contents=arr.tobytes();key=hashlib.blake2b(contents,digest_size=10).hexdigest()
    dest=store/(key+'.png')
    if not dest.exists():Image.fromarray(arr).save(dest)
    return dest.relative_to(ROOT).as_posix()
def floors(spec,records,root):
    root.mkdir(parents=True,exist_ok=True);ww,hh=spec['size'];layers=[];barriers=[]
    # Always sample adjoining cells at their world coordinates to prevent checkerboard seams.
    xs=np.arange(ww);ys=np.arange(hh)[:,None]
    edge=2*np.sin(xs*.083)+1.2*np.sin(xs*.23+.7)+3.3*np.sin(xs*.026)
    center=interp(xs,spec['path']);road=abs(ys-center)<spec['radius']+edge
    paint_path='world/materials/'+root.name+'.png'
    painting=pixels(paint_path) if (ROOT/paint_path).is_file() else None
    palette={'residential':(153,125,90),'mountain':(146,137,119),'harbor':(176,144,104),'underwater':(56,111,112),'cavern':(80,72,68),'ruins':(156,139,101),'snowfield':(162,175,191),'storm-watch':(113,119,119),'orchard':(155,134,94)}
    road_level=np.array(palette[root.name]);distance=abs(ys-center)
    ramp=np.clip((spec['radius']+edge-distance+3)/6,0,1)
    jitter=((np.arange(ww)[None,:]*19+ys*67+np.arange(ww)[None,:]*ys*3)%101)/101
    ramp=np.where((ramp>0)&(ramp<1),np.clip(ramp+(jitter-.5)*.40,0,1),ramp)
    if root.name=='cavern':
        rail=pixels(records['mine-rail']['macroSource']).transpose(1,0,2)
    if root.name=='orchard':
        plantation=(xs>=258)&(xs<=447)&(ys>=268)&(ys<346)
    water=ys>interp(xs,spec['shore'])+edge*1.5 if 'shore' in spec else np.zeros((hh,ww),bool)
    sky=np.zeros((hh,ww),bool);view=None
    if spec.get('sky'):
        horizon=spec['horizon']+14*np.sin(xs*.008+.1)+4*np.sin(xs*.046)+2*np.sin(xs*.14)
        sky=ys<horizon
        view=pixels(records[spec['sky']]['image']);sh,sw=view.shape[:2]
        # Reflect the outlying ends of an original panorama to preserve its native pixel density.
        xindex=np.abs((xs-(ww-sw)//2+sw-1)%(2*(sw-1))-(sw-1))
        cut={'residential':50,'mountain':20,'harbor':65,'underwater':18,'ruins':35,'snowfield':32,'storm-watch':55,'orchard':35}
        skyrows=np.arange(hh)+cut.get(root.name,0);view=view[np.clip(skyrows,0,sh-1)[:,None],xindex]
    for j in range(hh//32):
        for i in range(ww//32):
            rect=np.s_[j*32:j*32+32,i*32:i*32+32];rs=road[rect];ws=water[rect];ss=sky[rect]
            earth=tile(records[spec['earth']],i,j);path=tile(records[spec['road']],i,j)
            wet=records.get(spec.get('water'));frames=[]
            num=8 if wet and ws.any() and wet.get('macroFrames') else 1
            for n in range(num):
                if ws.all():name=tile(wet,i,j,n)
                elif painting is not None:
                    py,px=np.mgrid[j*32:j*32+32,i*32:i*32+32]
                    base=painting[py%painting.shape[0],px%painting.shape[1],:3].astype(float)
                    material=pixels(earth)[:,:,:3].astype(float);surface=pixels(path)[:,:,:3].astype(float)
                    field=base*.95+(material-material.mean((0,1)))*.10
                    trail=road_level+(surface-surface.mean((0,1)))*.26+(base-base.mean((0,1)))*.30
                    if root.name=='ruins':
                        medallion=(abs(px-226)<42)&(abs(py-221)<19)
                        trail[medallion]=surface[medallion]*.78+road_level*.22
                    strength=ramp[rect][:,:,None];color=field*(1-strength)+trail*strength
                    if root.name=='cavern':
                        row=(py-np.rint(center[px])).astype(int);inside=abs(row)<13
                        iron=rail[(row+24)%rail.shape[0],px%rail.shape[1],:3]
                        color[inside]=iron[inside]*.72+color[inside]*.28
                    if root.name=='orchard':
                        soil=pixels(records['tilled-soil']['image'])[:,:,:3].astype(float)
                        bed=plantation[rect]
                        color[bed]=soil[bed]*.86+np.array([125,92,65])*.14
                    if root.name=='cavern':
                        wall=pixels(tile(records['timbered-shaft'],i,j))[:,:,:3].astype(float)
                        stop=71+9*np.sin(px*.02)+3*np.sin(px*.13);cliff=py<stop
                        color[cliff]=wall[cliff]*.46+np.array([38,33,43])*.54
                    c=np.dstack((np.clip(np.rint(color/3)*3,0,255).astype('uint8'),np.full((32,32),255,'uint8')))
                    if ws.any():c[ws]=pixels(tile(wet,i,j,n))[ws]
                    if ss.any():c[ss]=view[rect][ss]
                    name=texture_file(c,root)
                elif rs.all() and not ss.any() and not ws.any():name=path
                elif not (rs.any() or ws.any() or ss.any()):name=earth
                else:
                    c=pixels(earth).copy();c[rs]=pixels(path)[rs]
                    if ws.any():c[ws]=pixels(tile(wet,i,j,n))[ws]
                    if ss.any():c[ss]=view[rect][ss]
                    name=texture_file(c,root)
                frames.append(name)
            cell=dict(x=32*i,y=32*j,image=frames[0])
            if len(set(frames))>1:cell.update(frames=frames,timer=155,phase=0)
            layers.append(cell)
    # Trace non-walkable ledges and water to eight-pixel precision. Merge identical
    # runs in adjacent rows into rectangles for both native physics and Canvas.
    blocked=(water|sky)[4::8,4::8];previous={}
    for j,row in enumerate(blocked):
        boundaries=np.flatnonzero(np.diff(np.r_[False,row,False]))
        active={}
        for left,right in zip(boundaries[::2],boundaries[1::2]):
            key=(int(left)*8,int(right-left)*8)
            if key in previous:
                ix=previous[key];barriers[ix][3]+=8
            else:
                ix=len(barriers);barriers.append([key[0],int(j)*8,key[1],8])
            active[key]=ix
        previous=active
    return layers,barriers
def objects(records,groups):
    out=[]
    for id,x,y in groups:
        if id=='baker':id='hearth-baker'
        a=records[id];o=dict(kind='prop',id=id,x=x,y=y,pivot=a['pivot'],image=a['image'])
        if a.get('shadow'):o['shadow']=a['shadow']
        if a.get('collisionRectRelativeToPivot'):o['collision']=a['collisionRectRelativeToPivot']
        if id in SPEECH:
            portrait=next((v for v in records.values() if v.get('category')=='portraits' and (v.get('subjectId')==id or v['id']==id+'-portrait')),None)
            if portrait:o['dialogue']=dict(name=a['nameKo'],nameEn=a['nameEn'],text=SPEECH[id][0],textEn=SPEECH[id][1],portrait=portrait['image'])
        if a['category'] in ('animals','characters'):
            names=[c['name'] for c in a.get('animations',[])]
            if id in MONSTERS:o['enemy']=True
            if a['category']=='animals':
                choose=lambda choices:next((nm for p in choices for nm in names if nm==p or nm.startswith(p+'-')),None)
                o['displayClip']=choose(['idle','swim','glide','fly','walk']) or (names[0] if names else '')
                o['moveClip']=a.get('locomotion') or choose(['walk','swim','glide','fly','lope','stomp','stride','crawl','scamper','drift','move']) or next((nm for nm in names if nm!=o['displayClip']),o['displayClip'])
                o['strikeClip']=a.get('behavior') or choose(['attack','strike','lunge','slam','pulse','behavior']) or (names[-1] if names else '')
            o['patrol']=[[x,y],[x+(-1 if x>420 else 1)*(16 if id in MONSTERS else 20),y+2]]
        out.append(o)
    return out
def build(maps,records):
    # Partial checkouts can still rebuild the original four locations.
    required={s[k] for s in DISTRICTS.values() for k in ('earth','road','water','sky') if k in s}
    required.update('hearth-baker' if k=='baker' else k for s in DISTRICTS.values() for k,_,_ in s['props'])
    required.update('hearth-baker' if k=='baker' else k for wall,floor,g in ROOMS.values() for k,_,_ in g)
    required.update(v for wall,floor,g in ROOMS.values() for v in (wall,floor))
    if required-set(records):return maps
    for id,spec in DISTRICTS.items():
        tiles,barriers=floors(spec,records,ROOT/'world/ground'/id)
        defaults={'mountain':(363,279),'cavern':(297,258),'ruins':(274,253),'snowfield':(309,253),'orchard':(322,248)}
        spawned=defaults.get(id,spec['spawn']);entries=objects(records,spec['props'])
        entries.append(dict(kind='human',x=spawned[0],y=spawned[1]))
        scene=dict(size=list(spec['size']),tileSize=32,tiles=tiles,barriers=barriers,objects=entries,details=[],exits=[],cameraOffset=[0,-86],tour=[])
        if spec.get('storm'):scene.update(weather='storm',nightAtEntry=True)
        if spec.get('player'):scene['playerAsset']=spec['player']
        if spec.get('ambient'):scene['ambient']=spec['ambient']
        maps[id]=scene
    for id,(wall,floor,props) in ROOMS.items():
        cells=[]
        for y in range(8):
            for x in range(15):
                rec=records[wall if y<3 else floor]
                path=tile(rec,x,y)
                if id=='seed-store' and y<3:
                    subtype='upper-course' if y==0 else 'lower-course' if y==2 else 'post-left' if x in (2,11) else ''
                    path=f'library/plaster-wall/variants/{subtype}.png' if subtype else records['plaster-wall']['image']
                if y>=3 and (floor=='timber-floor' or id=='seed-store'):
                    v=['','stagger-b','stagger-c'][(x+2*y)%3]
                    path=f'library/timber-floor/variants/{v}.png' if v else records['timber-floor']['image']
                cells.append(dict(x=32*x,y=32*y,image=path))
        furnishings=objects(records,props)
        if id=='fisher-home':
            furnishings.extend(objects(records,[('three-leg-stool',131,147)]))
            for obj in furnishings:
                mount={'oil-desk-lamp':(148,123),'celadon-teapot':(140,99)}.get(obj['id'])
                if mount:
                    sort_y,foot_y=mount
                    obj['y']=sort_y;obj['pivot']=[obj['pivot'][0],obj['pivot'][1]+sort_y-foot_y]
                    obj['collision']=[0,0,0,0]
        maps[id]=dict(size=[480,256],tileSize=32,tiles=cells,barriers=[[0,0,480,88]],objects=furnishings+[dict(kind='human',x=242,y=203)],details=[],exits=[],indoors=True)
    for left,lp,right,rp in LINKS:
        for frm,pt,to,landing in [(left,lp,right,rp),(right,rp,left,lp)]:
            maps[frm]['exits'].append(dict(x=pt[0]-14,y=pt[1]-10,w=28,h=20,to=to,spawn=list(landing)))
    maps['workshop']['indoors']=True
    crop_ids=['ripe-wheat','white-turnip','field-pumpkin','garden-peas']
    for i,key in enumerate(crop_ids):
        if key not in records or not records[key].get('fieldCrop'):continue
        a=records[key];fp=a['fieldCrop']
        for j,stage in enumerate((1,2,3)):
            maps['orchard']['objects'].append(dict(kind='prop',id=key,x=280+i*47,y=287+j*23,pivot=fp['pivot'],image=fp['stages'][stage],
            stageImages=fp['stages'],growth=True,key=f'{key}-{j}',stage=stage,harvest=key))
    return maps

