"""Rebuild native Apricot Garden crop, ingredient, nine-slice skins and effects."""
from pathlib import Path
import json
from PIL import Image, ImageColor

ROOT=Path(__file__).resolve().parents[1]
REGIONS=['farm','forest','workshop']
def colors(values):
    return {c:(*ImageColor.getrgb('#'+value[:6]),int(value[6:],16) if len(value)==8 else 255)
            for c,value in values.items()}
def cel(size=(32,32)):return Image.new('RGBA',size)
def ink(im,rows,origin,pal):
    for j,row in enumerate(rows):
        for i,key in enumerate(row):
            x,y=origin[0]+i,origin[1]+j
            if key!='.' and 0<=x<im.width and 0<=y<im.height:im.putpixel((x,y),pal[key])
def name_path(dest,name):return (dest/name).relative_to(ROOT).as_posix()
def asset(identifier):
    path=ROOT/'library'/identifier
    path.mkdir(parents=True,exist_ok=True)
    return path
def put(dest,path,image):
    (dest/path).parent.mkdir(exist_ok=True,parents=True)
    image.save(dest/path)
    return name_path(dest,path)
def meta(dest,ko,en,kind,regions,size,pivot,**extras):
    data=dict(id=dest.name,nameKo=ko,nameEn=en,category=kind,regions=regions,
              image=name_path(dest,'base.png'),width=size[0],height=size[1],pivot=pivot,
              animations=[],variants=[],transitions=[],editable=[])
    data.update(extras)
    (dest/'asset.json').write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n',encoding='utf8')

CROCUS=colors(dict(z='4a4e35',d='405a37',g='637e40',l='8b9a4a',h='b2b66b',v='d0c98b',
     m='705335',b='97673f',t='bd8d59',c='e4c08c',x='513d59',p='795782',a='a47aa8',
     e='c4a1c3',f='e5cbd7',r='b45731',o='e6833c',y='f4be65'))
GROWTH={
  'soil-bulb': [(7,18,['......c.......','.....cc.......','.....ctb......','....cctbb.....','...ctbctmb....','..tctbmbmb....','..bbbctmmbb...','...mbmmmbmm...','..bmmbmmmbbb..','mbbbm..mmbbmmm'])],
  'sprout': [(8,15,['......h.......','.....hh.......','.....hl..l....','.....hl.hl....','.....gl.hl....','...l.gllg.....','...hlgglg.....','....lglg..l...','.....ggg.lg...','.....dgggg....','...bbdggmb....','..mmmbmmmbb...','....mm..mmm...'])],
  'bud':[(6,7,['.........a..........','........eaa.........','........fap.........','.......eapp.........','.......eapp...l.....','........app..hl.....','...l....xpp..hl.....','...hl....gl..gl.....','...hll...gg..gl.....','....hll..gg.gl......','....hgl..gg.gl..l...','.....hgl.gl.gl.hl...','.....hllgllggl.hl...','......hlgglgg.gl....','......glgllgl.gl....','...l...ggllgggl.....','...hl...gllggg......','....lg..gglgg.......','.....gg.ggggg.......','.......ddggd........','.......zzddz........'])],
  'post-harvest':[(6,13,['...........l.......','...h......hl.......','...hl.....hl..t....','....hl....gl.tt....','....hll...gl.g.....','.....hl.b.gl.g..h..','.....hllb.gl.glhl..','......hlb.gl.gll...','....l.hll.glggg....','....hl.hlgllgg.....','.....lg.glggl......','......lgllggg..l...','.......gglggg.gl...','........dgggggg....','.........dggg......','........zzddz......'])]
}
def make_crop():
    dest=asset('saffron-crocus')
    source=dest/'source/full-bloom.png'
    if not source.is_file():return
    stages=[]
    for index,name in enumerate(['soil-bulb','sprout','bud','full-bloom','post-harvest']):
        if name=='full-bloom':im=Image.open(source).convert('RGBA')
        else:
            im=cel()
            for x,y,rows in GROWTH[name]:ink(im,rows,(x,y),CROCUS)
        stages.append(put(dest,f'stages/{index}.png',im))
        if name=='full-bloom':put(dest,'base.png',im)
    meta(dest,'사프란 크로커스','Saffron Crocus','nature',['farm'],(32,32),[16,30],
         variants=stages,stageNames=['bulb','sprout','bud','full-bloom','post-harvest'],
         editable=[name_path(dest,'source/full-bloom.png')],harvestItem='saffron-threads')
def make_threads():
    dest=asset('saffron-threads')
    source=dest/'source/ingredient.png'
    if not source.is_file():return
    im=Image.open(source).convert('RGBA')
    put(dest,'base.png',im)
    meta(dest,'사프란 암술','Saffron Threads','items',['farm','workshop'],(32,32),[16,16],
         editable=[name_path(dest,'source/ingredient.png')])

SLOT={
 'normal':dict(z='382f27',d='513d30',n='75533d',c='956846',e='b28254',h='d2ac77',k='e1c596',a='aa8762',f='b59670',g='b99b75',r='8b6b4a'),
 'selected':dict(z='3e3728',d='76552f',n='b97e37',c='d49b4c',e='e9b66a',h='ffe2a0',k='fff3cc',a='bd9962',f='cbab73',g='ceb17b',r='a8824f'),
 'disabled':dict(z='49493d',d='555347',n='6b6958',c='7b7966',e='8b8974',h='9e9d86',k='b6b29b',a='898875',f='92917d',g='969582',r='767461')}
PANEL=dict(z='3e312b',d='583f32',n='7d563c',c='a16d46',e='bb8755',
           h='dab47c',k='f3d09a',a='c7af86',f='ddc9a2',g='e0cda7',r='a99371')
SLOT_CORNER=[
 '...zzzzz','..zchhhh','.zchkeee','zchhdnnn','zhedzca.',
 'zhendaf.','zenncf..','zenna...']
PANEL_CORNER=[
 '....zzzzzzzz','...zcehhhhhh','..zchkhhheee','.zchdnccccnn',
 'zchhdzehhenn','zhedznhkcnza','zhecchkenzaf','zhechhcnzaf.',
 'zenchcnzaf..','zennennza...','zennnzzaf...','zennnaaf....']
def nine_slice(size,border,palette,corner):
    w,h=size
    framing=cel(size)
    fabric=cel(size)
    # Linen has broken warp threads at very close values, so longer text
    # and opaque inventory items can sit comfortably on the stretched centre.
    for y in range(5,h-5):
        for x in range(5,w-5):
            key='g' if y%6==1 and (x+y//6)%8<3 else 'f'
            fabric.putpixel((x,y),palette[key])
    for x in range(border,w-border):
        for i,key in enumerate('zhendaf'):
            framing.putpixel((x,i),palette[key])
        for i,key in enumerate('zanndez'):
            framing.putpixel((x,h-7+i),palette[key])
    for y in range(border,h-border):
        for x,key in enumerate('zhendaf'):framing.putpixel((x,y),palette[key])
        for x,key in enumerate('fanndez'):framing.putpixel((w-7+x,y),palette[key])
    # Place the same carved fitting at each corner with separate reflected-light
    # ramps; the upper left lead remains the brightest.
    maps=[{}, {'k':'h','h':'e'}, {'k':'h','h':'e','e':'c'}, {'k':'e','h':'c','e':'n'}]
    for ci,(mx,my) in enumerate([(False,False),(True,False),(False,True),(True,True)]):
        for y,row in enumerate(corner):
            for x,key in enumerate(row):
                if key=='.':continue
                xx=w-1-x if mx else x
                yy=h-1-y if my else y
                framing.putpixel((xx,yy),palette[maps[ci].get(key,key)])
    return fabric,framing

def make_ui():
    slot=asset('inventory-slot')
    role={}
    for state,values in SLOT.items():
        body,rim=nine_slice((32,32),8,colors(values),SLOT_CORNER)
        im=Image.alpha_composite(body,rim)
        source=[put(slot,f'source/{state}-linen.png',body),put(slot,f'source/{state}-rim.png',rim)]
        if state=='normal':role[state]=put(slot,'base.png',im)
        else:role[state]=put(slot,f'variants/{state}.png',im)
    meta(slot,'구리 장식 보관 칸','Copperbound Inventory Slot','ui',REGIONS,(32,32),[0,0],
         variants=list(role.values()),variantRoles=role,nineSlice=dict(left=8,top=8,right=8,bottom=8),
         contentPadding=[8,8,8,8],editable=[p.relative_to(ROOT).as_posix() for p in sorted((slot/'source').glob('*.png'))])
    panel=asset('dialogue-panel')
    body,rim=nine_slice((64,48),12,colors(PANEL),PANEL_CORNER)
    source=[put(panel,'source/linen.png',body),put(panel,'source/copper-binding.png',rim)]
    put(panel,'base.png',Image.alpha_composite(body,rim))
    meta(panel,'아마포 대화창','Linen Dialogue Panel','ui',REGIONS,(64,48),[0,0],
         nineSlice=dict(left=12,top=12,right=12,bottom=12),contentPadding=[14,10,14,10],editable=source)

RAIN=colors(dict(d='a1bcc958',m='afcbd591',h='d9e2dac8',s='aac8cd7e',e='cddedcd0'))
def rainfall(phase):
    im=cel()
    # Drops enter the top at different instants; the position of a streak's
    # tail follows its tip, including the two edges of the repeating rain cell.
    for anchor,initial,pace,length in [(2,7,4,5),(15,25,8,6),(28,12,4,4)]:
        y=(initial+pace*phase)%32
        x=(anchor+(31-y)//4)%32
        for i in range(length):
            px,py=(x+i//3)%32,(y-i)%32
            k='d' if i==length-1 else 'h' if i==0 else 'm'
            im.putpixel((px,py),RAIN[k])
    return im

SPLASH=[
 (12,4,['.....d.','....d..','....m..','...m...','...h...']),
 (12,11,['....d..','...m...','...m...','..h....']),
 (12,17,['...h..','..eh..','.meem.','..ss..']),
 (9,15,['..m......h...','...h...m.....','....e.e...m..','....sehe.m...','..mssssssm...']),
 (8,14,['..h...d...h....','.....m......m..','...s...........','.....m...m.....','..mm..see..m...','....sssssss....']),
 (7,16,['.m...........h...','.....s..s........','....me...ss......','..ss.......sme...','...sssssssss.....']),
 (6,18,['...ssee.......ss...','..s............ss..','...ss.......ss.....','......sssss........']),
 (5,18,['....ss.............','..s............s....','...............s....','......ss............'])]

def create_clip(dest,name,frames,durations,loop):
    paths=[put(dest,f'frames/{name}/{i}.png',im) for i,im in enumerate(frames)]
    width,height=frames[0].size
    strip=cel((width*len(frames),height))
    for i,im in enumerate(frames):strip.alpha_composite(im,(i*width,0))
    atlas=put(dest,f'sheets/{name}.png',strip)
    return dict(name=name,frames=paths,durationsMs=durations,loop=loop,sheet=atlas)

def make_rain():
    dest=asset('rain-shower')
    front=[rainfall(i) for i in range(8)]
    impacts=[]
    for x,y,rows in SPLASH:
        im=cel()
        ink(im,rows,(x,y),RAIN)
        impacts.append(im)
    put(dest,'base.png',front[0])
    front_clip=create_clip(dest,'front',front,[75]*8,True)
    impact_clip=create_clip(dest,'splash',impacts,[45,45,55,60,70,80,90,110],False)
    meta(dest,'봄비와 물방울','Spring Shower','effects',['farm','forest'],(32,32),[16,20],
         animations=[front_clip,impact_clip],tileableClip='front',editable=front_clip['frames']+impact_clip['frames'])

FLY=colors(dict(o='dba04b22',a='edb8524e',g='f2c36388',h='ffe38cb8',k='fff3baf8',
                b='775a3bbe',w='b5bf9190'))
GLOW=[
 '.....ooo......','...ooaaooo....','..oaagggaao...',
 '.oaaghhhggao..','oaagghkkhggao.','oaagghkkhhgao.',
 '.oaagghhhggao.','..oaaagggaao..','...ooaaaaoo...',
 '......ooo.....']
def firefly(phase):
    im=cel((24,24))
    dx,dy=[(0,1),(1,0),(1,0),(2,-1),(2,-1),(1,0),(0,0),(0,1)][phase]
    intensity=[.23,.43,.67,.91,1,.81,.55,.32][phase]
    pal={k:(*v[:3],round(v[3]*intensity)) for k,v in FLY.items()}
    ink(im,GLOW,(5+dx,8+dy),pal)
    # The abdomen carries the light. Two small offset wing silhouettes keep
    # the insect identifiable at the dimmest point in the cycle.
    wing=['.w...','..wb.','...bh'] if phase%2==0 else ['...w.','..wb.','...bh']
    ink(im,wing,(8+dx,9+dy),{**pal,'w':FLY['w'],'b':FLY['b']})
    return im
def make_firefly():
    dest=asset('firefly-glow')
    frames=[firefly(i) for i in range(8)]
    put(dest,'base.png',frames[4])
    clip=create_clip(dest,'pulse',frames,[210,160,130,110,190,160,180,240],True)
    meta(dest,'반딧불 반짝임','Firefly Glimmer','effects',['forest','farm'],(24,24),[12,13],
         animations=[clip],editable=clip['frames'])

if __name__=='__main__':
    make_crop()
    make_threads()
    make_ui()
    make_rain()
    make_firefly()
