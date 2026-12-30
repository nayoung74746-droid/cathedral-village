"""Shared world layers and collision/pivot placements for the three connected maps."""
import json,math
from pathlib import Path
from PIL import Image
from regional_terrain import farm_edge,shore
from scene_map import worn_vertex
ROOT=Path(__file__).resolve().parents[1]

def records():
    return {p.parent.name:json.loads(p.read_text(encoding='utf8')) for p in (ROOT/'library').glob('*/asset.json')}

def bitmask(fn,i,j):
    return sum(int(fn(i+x,j+y))<<k for k,(x,y) in enumerate(((0,0),(1,0),(0,1),(1,1))))
def noise(i,j):return ((i*59+j*71+(i*j*13)^(j*373+i*83))>>2)%4

def prop(c,id,x,y,**opts):
    a=c.get(id)
    if not a:return None
    p=dict(kind='prop',id=id,x=x,y=y,image=a['image'],pivot=a['pivot'])
    if 'shadow' in a:p['shadow']=a['shadow']
    if 'collisionRectRelativeToPivot' in a:p['collision']=a['collisionRectRelativeToPivot']
    p.update(opts)
    return p
def exit_to(x,y,w,h,where,spawn):
    return dict(x=x,y=y,w=w,h=h,to=where,spawn=spawn)
def maskcell(asset,mask):return 'library/'+asset+'/transitions/'+str(mask)+'.png'
def clean(items):return [o for o in items if o is not None]
def verge(variant,worn):
    terrain=ROOT/'assets/A/terrain'
    base=Image.open(terrain/(f'v{variant}.png' if variant else 'base.png')).convert('RGBA')
    if worn:base.alpha_composite(Image.open(terrain/'worn'/f'{worn}.png').convert('RGBA'))
    return base

def farm(c,pilot):
    tiles=[]
    for j in range(10):
        for i in range(22):
            if i<15 and j<8:t=dict(pilot['tiles'][j*15+i])
            else:t=dict(x=32*i,y=32*j,variant=noise(i,j),worn=0)
            road=bitmask(lambda x,y:worn_vertex(x*32,y*32) if x<=12 else
                         abs(y-(6.1-.6*math.sin((x-12)*.45)))<.69,i,j)
            t['worn']=road
            bed=bitmask(lambda x,y:14<=x<=20 and 7<=y<=9,i,j)
            if bed and 'tilled-soil' in c:
                img=maskcell('tilled-soil',bed)
                if bed!=15 and road:
                    img=f'library/tilled-soil/junctions/{bed}-{road}-{t["variant"]}.png'
                    (ROOT/img).parent.mkdir(parents=True,exist_ok=True)
                    farm_edge(bed,Image.open(ROOT/c['tilled-soil']['image']),verge(t['variant'],road)).save(ROOT/img)
                t=dict(x=i*32,y=j*32,image=img)
            tiles.append(t)
    tour=[[333,212],[353,228],[392,240],[422,237],[400,218],[365,204],[342,202]]
    catpath=[[176,220],[220,220]]
    objects=[dict(kind='tree',x=77,y=151),dict(kind='house',x=292,y=162),
             dict(kind='human',x=tour[0][0],y=tour[0][1]),dict(kind='cat',x=176,y=220)]
    objects+=clean([prop(c,k,x,y) for k,x,y in [('field-well',448,145),('wheelbarrow',379,158),('fruit-crate',345,172),('garden-hurdle',516,152),('garden-hurdle',577,152),('garden-hurdle',638,152)]])
    crop=c.get('saffron-crocus')
    if crop:
        for j in range(2):
            for i in range(8):
                st=(i//2+j*2)%4
                objects.append(prop(c,'saffron-crocus',450+i*24,231+j*31,stage=st,key=f'bed-{i}-{j}',growth=True,image=crop['variants'][st]))
    return dict(size=[704,320],tileSize=32,tiles=tiles,objects=objects,details=pilot['details'],tour=tour,catRoute=catpath,cameraOffset=[0,-76],
                exits=[exit_to(271,163,39,20,'workshop',[242,207]),exit_to(655,141,48,74,'forest',[55,217]),exit_to(0,205,32,82,'village',[540,242])])

def workshop(c):
    tiles=[];details=[]
    for j in range(8):
        for i in range(15):
            if j<3:
                if i in (0,14):n='return-left' if i==0 else 'return-right'
                elif j==0:n='upper-course'
                elif j==2:n='lower-course'
                elif i in (4,11):n='post-left'
                elif i in (2,8):n='brace-right'
                else:n=''
                p=f'library/plaster-wall/variants/{n}.png' if n else c['plaster-wall']['image']
            else:
                n=['','stagger-b','stagger-c'][(i+2*j)%3]
                if i==7 and j==7:n='threshold'
                p=f'library/timber-floor/variants/{n}.png' if n else c['timber-floor']['image']
            tiles.append(dict(x=i*32,y=j*32,image=p))
    for id,x,y in [('woven-rug',211,151),('herbarium-window',235,19),('drying-rack',92,32)]:
        if id in c:details.append(dict(image=c[id]['image'],x=x,y=y))
    objects=clean([prop(c,k,x,y) for k,x,y in [('apothecary-cabinet',57,110),('brick-hearth',178,109),('potting-bench',310,132),('three-leg-stool',314,163),('linen-bed',424,166)]])
    objects.append(dict(kind='human',x=242,y=207))
    npc=prop(c,'herbalist',224,146,dialogue=dict(name='약초상',nameEn='Herbalist',
        text='크로커스가 활짝 피면 붉은 암술만 따세요. 오늘 아침에는 연못가에도 꽃이 피었더군요.',
        textEn='When the crocus opens, pick only the red threads. I saw flowers by the pond this morning, too.',
        portrait='library/herbalist-portrait/base.png'))
    if npc:
        npc['route']=[[224,146],[199,146]]
        objects.append(npc)
    return dict(size=[480,256],tileSize=32,tiles=tiles,details=details,objects=objects,barriers=[[0,0,480,94]],
                exits=[exit_to(215,224,58,32,'farm',[286,186])])

def forest(c):
    tiles=[];barriers=[]
    water=c['pond-water']
    for j in range(10):
        for i in range(20):
            m=bitmask(lambda u,v:((u-12)/7.4)**2+((v-3.15)/3.6)**2<1.0,i,j)
            path=bitmask(lambda u,v:abs(v-(7.2+.55*math.cos(u*.63)))<.51 and u<12,i,j)
            if m:
                side=water['macroSize'];cell=f'{i%side},{j%side}'
                full=water['macroFrames'][cell]
                frames=full if m==15 else water['macroShoreFrames'][cell+','+str(m)]
                if m!=15 and path:
                    new=[]
                    for f,base in enumerate(full):
                        img=f'library/pond-water/junctions/{i}-{j}/{f}.png'
                        (ROOT/img).parent.mkdir(parents=True,exist_ok=True)
                        shore(m,Image.open(ROOT/base),verge(noise(i,j),path)).save(ROOT/img);new.append(img)
                    frames=new
                tiles.append(dict(x=32*i,y=32*j,image=frames[0],frames=frames,timer=165,phase=0))
                if m==15 and not (9<=i<=10 and j>=5):barriers.append([32*i,32*j,32,32])
            else:
                tiles.append(dict(x=32*i,y=32*j,variant=noise(i,j),worn=path))
    objects=[dict(kind='human',x=55,y=217),dict(kind='tree',x=566,y=159)]
    objects+=clean([prop(c,k,x,y) for k,x,y in [('river-willow',123,164),('hollow-stump',208,206),('fishing-pier',321,227),('pond-lantern',369,226),('reed-creel',280,227)]])
    for o in objects:
        if o.get('id')=='fishing-pier':o['drawLayer']='ground'
    shore_details=[('rush',186,167),('herbs',198,178),('scree',213,186),('rush',234,192),('bank',359,209),
           ('rush',414,193),('chips',460,184),('rush',484,178),('scree',511,163),('drift',26,155),
           ('bloom',58,155),('rush',108,173),('herbs',77,167),('bank',116,269),('scree',172,283),
           ('mat',390,276),('herbs',423,281),('bloom',474,268),('rush',533,249)]
    details=[dict(type=k,x=x,y=y) for k,x,y in shore_details]
    return dict(size=[640,320],tileSize=32,tiles=tiles,objects=objects,details=details,barriers=barriers,
                fishing=[319,216],exits=[exit_to(0,184,37,77,'farm',[646,178])])

def build():
    c=records();p=ROOT/'metadata';pilot=json.loads((p/'scene.json').read_text(encoding='utf8'))
    maps=dict(farm=farm(c,pilot),workshop=workshop(c),forest=forest(c))
    if (p/'village.json').exists():maps['village']=json.loads((p/'village.json').read_text(encoding='utf8'))
    from world_regions import build as add_districts
    add_districts(maps,c)
    from animal_routes import apply as add_animal_paths
    add_animal_paths(maps,c)
    from release_info import rights
    for room in maps.values():
        room['releaseStatus']='released'
    d=dict(**rights(),maps=maps)
    (p/'regions.json').write_text(json.dumps(d,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
    (p/'regions.js').write_text('window.FIELD_REGIONS='+json.dumps(d,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
if __name__=='__main__':build()

