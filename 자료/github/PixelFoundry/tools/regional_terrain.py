"""Native, 32 px modular terrain for the Apricot Garden regional library.

Indexed material ramps and script-defined stamps are applied at their exported pitch.
Run with Python 3 and Pillow from any directory.
"""
from pathlib import Path
import json
import math
from PIL import Image, ImageColor

ROOT=Path(__file__).resolve().parents[1]
TILE=32
BITS=['NW','NE','SW','SE']
def ramp(**colors):
    return {k:(*ImageColor.getrgb('#'+hex_color),255) for k,hex_color in colors.items()}

SOIL=ramp(d='69482f',n='7d5232',m='98643a',e='ab7444',t='bb8651',
          h='cf9a64',k='e0b581',r='977b58',s='668044',g='829847',l='afba61',o='937f4f')
WATER=ramp(d='3d7174',n='487f80',m='50878a',e='609397',t='78a4a1',
           h='96bcb1',k='b9cdb9',r='739c90',s='426f68',g='678a73',
           l='a2b57c',o='668a81')
SHORE=ramp(d='615f42',n='767146',m='998457',e='b89a64',h='d3b982',
           s='5f7847',g='819652',l='a4ad62',t='87a18a',w='acc1a8')
FLOOR=ramp(d='674a35',n='825a3d',m='a1734c',e='b18155',t='bd9062',h='cfa477',
           k='e0bb8b',s='8e6848',g='9e7853',f='9e7956',p='736450')
WALL=ramp(d='624633',n='79563c',m='946d4b',e='ad8259',t='bd9668',h='d3ad7b',
          a='d4bd93',b='dcc69e',c='e3cfa9',f='ead9b3',g='c2aa83',
          j='ae9473',k='867360',p='f0dfb9')

def new(color=None):
    return Image.new('RGBA',(TILE,TILE),color)

def stamp(img,picture,origin,colors,wrap=False):
    pixels=img.load()
    for iy,row in enumerate(picture):
        for ix,key in enumerate(row):
            if key=='.':continue
            x,y=origin[0]+ix,origin[1]+iy
            if wrap:x,y=x%img.width,y%img.height
            if 0<=x<img.width and 0<=y<img.height:pixels[x,y]=colors[key]

def layer(*images):
    out=images[0].copy()
    for image in images[1:]:out.alpha_composite(image)
    return out

def directory(identifier):
    dest=ROOT/'library'/identifier
    for folder in ['', 'source','variants']:
        (dest/folder).mkdir(parents=True,exist_ok=True)
    return dest

def ref(dest, name):
    return (dest/name).relative_to(ROOT).as_posix()

def save_layers(dest,layers):
    for name,im in layers.items():im.save(dest/'source'/f'{name}.png')

def install_variants(dest,entries):
    result={}
    for name,im in entries.items():
        location=f'variants/{name}.png'
        im.save(dest/location)
        result[name]=ref(dest,location)
    return result

def metadata(dest,ko,en,regions,variant_roles,**options):
    data=dict(id=dest.name,nameKo=ko,nameEn=en,category='terrain',regions=regions,image=ref(dest,'base.png'),
              width=32,height=32,pivot=[0,0],animations=[],variants=list(variant_roles.values()),
              variantRoles=variant_roles,transitions=[],editable=[p.relative_to(ROOT).as_posix() for p in sorted((dest/'source').glob('*.png'))])
    data.update(options)
    (dest/'asset.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8')

# One furrow crest oscillates gently along x. Its highlights are broken by exposed
# loam and slivers of sod instead of extending in uninterrupted metallic stripes.
CURVES=[
 [0,0,0,0,0,0,0,-1,-1,-1,-1,-1,-1,0,0,0,0,1,1,1,1,1,1,1,0,0,0,0,0,0,0,0],
 [0,0,0,1,1,1,1,1,0,0,0,0,0,-1,-1,-1,-1,0,0,0,0,0,0,1,1,1,1,0,0,0,0,0],
 [0,0,0,0,-1,-1,-1,-1,-1,-1,0,0,0,0,1,1,1,1,1,0,0,0,0,0,-1,-1,-1,0,0,0,0,0]]
CLODS=[
 ['..ht...','.teet..','..mnn..','...n...'],
 ['...hh..','.tteee.','..mmnn.'],
 ['..tt.','.eem.','..nn.'],
 ['.tt..','eemm.','.n...']]
SPROUT=['..l....','..lg.ll','...ggl.','....s..']
def soil_layers(variant):
    body=new(SOIL['m'])
    ridge=new()
    crumb=new()
    for row in range(3):
        cy=[3,14,25][row]
        for x in range(32):
            offset=CURVES[row][x]
            y=cy+offset
            # Upper shoulder and three broken descending values model turned earth.
            topbreak=(x+row*7+variant*5)%23
            depths=[('m',-3),('e',-2),('t' if 2<topbreak<18 else 'e',-1),('t',0),
                    ('e',1),('e' if topbreak<10 else 'm',2),('m',3),('n',4),
                    ('d' if 7<topbreak<21 else 'n',5),('n',6)]
            for key,dy in depths:
                ridge.putpixel((x,(y+dy)%32),SOIL[key])
    for i,(x,y,k) in enumerate([(0,1,3),(10,4,1),(24,0,0),(5,13,0),(20,12,2),(29,18,3),
                                   (2,24,1),(16,25,0),(25,27,2),(12,18,3)]):
        # Keep join-crossing clods fixed so adjacent alternate tiles still fit.
        delta=0 if x<4 or x>26 else (variant*(i%3-1))
        stamp(crumb,CLODS[k],(x+delta,y),SOIL,True)
    return dict(earth=body,ridges=ridge,clods=crumb)

def corner_field(mask,x,y):
    u,v=(x+.5)/32,(y+.5)/32
    a,b,c,d=[(mask>>i)&1 for i in range(4)]
    if mask in (0,15):return float(a)
    value=(a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v
    # The same perturbation on all four joins preserves corner-mask connectivity.
    return value+.023*math.sin(math.tau*(u+v))+.011*math.sin(math.tau*(2*u-3*v))

def minturf():
    return Image.open(ROOT/'assets/A/terrain/base.png').convert('RGBA')

def farm_edge(mask,soil,grass):
    if mask==0:return grass.copy()
    if mask==15:return soil.copy()
    cell=grass.copy()
    for y in range(32):
        for x in range(32):
            d=corner_field(mask,x,y)
            if d>.51:cell.putpixel((x,y),soil.getpixel((x,y)))
            elif d>.48:cell.putpixel((x,y),SOIL['n'])
            elif d>.445:cell.putpixel((x,y),SOIL['o'])
            elif d>.415:cell.putpixel((x,y),SHORE['g'])
    return cell

def make_farm():
    dest=directory('tilled-soil')
    parts=soil_layers(0)
    save_layers(dest,parts)
    base=layer(*parts.values())
    base.save(dest/'base.png')
    rough=layer(*soil_layers(1).values())
    seeded=rough.copy()
    for x,y in [(3,7),(18,17),(7,28)]:stamp(seeded,SPROUT,(x,y),SOIL)
    root=layer(*soil_layers(2).values())
    stamp(root,['......rth..','...rrtr....','..rr.......'],(7,8),SOIL)
    roles=install_variants(dest,{'raked':rough,'seedlings':seeded,'root-fragment':root})
    folder=dest/'transitions'
    folder.mkdir(exist_ok=True)
    grass=minturf()
    for mask in range(16):farm_edge(mask,base,grass).save(folder/f'{mask}.png')
    metadata(dest,'고랑이 난 밭흙','Cultivated Loam',['farm'],roles,
             transitions=[ref(dest,f'transitions/{mask}.png') for mask in range(16)],cornerBits=BITS)

# Directional broken wind lines. Phase changes their length, not just position,
# so each ripple forms, spreads and diminishes without a discontinuity at the loop.
RIPPLE_STAGES=[
 ['....t...','...ett..'],
 ['...ttt...','..et..t..'],
 ['..thtt....','.e....tt..'],
 ['..hhhtt....','.......tt..'],
 ['.thh..tt....','........t...'],
 ['.tt....tt...','............'],
 ['..t.....t...','............'],
 ['.........t..','............']]
def pond_layers():
    water=new(WATER['m'])
    shade=new()
    for shape,origin in [
        (['........nnnnnn......','.....nnnnnnnnnnn....','...nnnnnddnnnnnn....','.nnnndddnnnnn.......','...nnnnnn...........'],(2,6)),
        (['...eeeee.....','..eeeeeee....','eeeeee...ee..','....ee.......'],(18,19)),
        (['...nnnnnnnn...','nnnnnnddnnnn..','..nnnnnnn.....'],(21,28))]:
        stamp(shade,shape,origin,WATER,True)
    return water,shade

def ripple(phase):
    wave=new()
    for ox,oy,delay in [(3,4,0),(18,18,4),(25,28,1)]:
        stage=(phase+delay)%8
        stamp(wave,RIPPLE_STAGES[stage],(ox+(stage//3),oy),WATER,True)
    return wave

def shore(mask,water,grass):
    if mask==0:return grass.copy()
    if mask==15:return water.copy()
    cell=grass.copy()
    for y in range(32):
        for x in range(32):
            level=corner_field(mask,x,y)
            if level<.38:continue
            if level<.414:color=SHORE['g']
            elif level<.452:color=SHORE['m']
            elif level<.48:color=SHORE['d']
            elif level<.515:color=SHORE['e']
            elif level<.55:color=SHORE['t']
            elif level<.614:color=WATER['r']
            elif level<.692:color=WATER['e']
            else:color=water.getpixel((x,y))
            cell.putpixel((x,y),color)
    # A few reeds and a grassy lip grow from the bank; they stay anchored as
    # open-water crests animate below them.
    for i,(x,y) in enumerate([(3,4),(11,5),(23,4),(5,13),(17,14),(24,22),(11,23),(3,25)]):
        level=corner_field(mask,x+2,y+3)
        if .36<level<.47:
            stamp(cell,[['.l.l.','..lgl','..gsg'],['..h..','..m..','.gmg.','..sgg']][i%2],(x,y),SHORE)
        elif .52<level<.65:
            # Gravel can be seen through the shallows. Small stones sit below
            # the bank while broken reflections trace occasional stretches.
            motif=[['..tt..','.rrr..','..oo..'],['...e..','..ttee','....ee']][i%2]
            stamp(cell,motif,(x,y),WATER)
    return cell

POOL=ramp(a='528384',b='538485',c='548587',d='558688',e='578889',
          l='689699',p='77a3a4',h='87aeac',i='91b4b1',s='4c7d7f',z='47797b')
LEE=[
 '............ccc...............','.........cccccccc.............','.....ccccbbbbbbbcccc.......cc.',
 '..ccccbbbbbbbbbbbbcc.....cc...','....bbbbssssssbbbbbbbbbccc....','.......ssssszzzsssssbbbb......',
 '...ssssszzzzzzssssss..........','.....sssss......sss...........']
BROKEN_REFLECTION=[
 '...................eeeeeed......','............eeeeeeelllleee......','........eeellllllee.....de.....',
 '....eeeelllleeeee..............','..eeeee..........ee............']
LONG_CRE=[
   ['......ee.........','....eee..........'],
   ['......eleee........','...eeelllle........'],
   ['......llpllllee......','..eeelll.....eee.....'],
   ['.....lpphpllllee......','..leell.......eee.....'],
   ['....lpphh..plllle......','..lle........lleee.....'],
   ['...lppp....lllllle......','............lleee.......'],
   ['..lll........lllee......','...............ee.......'],
   ['..e.............ee......','.........................']
 ]
SHORT_CRE=[
 ['..e....','.......'],['..ll...','.ee....'],['..pll..','.el....'],['.phpll.','....el.'],
 ['.ppl.ll','.....e.'],['.ll...l','.....e.'],['.e....e','.......'],['.......','.......']]
def pond_macro_surface():
    bed=Image.new('RGBA',(128,128))
    # Whole-pool value zones. The field is periodic in both axes before it is
    # cut into sixteen native cells. Islands of reflection extend over seams.
    for y in range(128):
        for x in range(128):
            u,v=math.tau*x/128,math.tau*y/128
            contour=math.sin(2*v+.20*math.sin(u))*.67+math.cos(3*v+.38*math.sin(u)+.2)*.41+math.sin(u+v)*.22
            key='a' if contour<-.85 else 'b' if contour<-.28 else 'c' if contour<.25 else 'd' if contour<.98 else 'e'
            bed.putpixel((x,y),POOL[key])
    for x,y in [(7,37),(23,40),(75,9),(82,14),(108,91),(59,73),(0,96)]:
        stamp(bed,LEE,(x,y),POOL,True)
    for x,y in [(11,72),(36,71),(80,44),(106,45),(83,114),(120,8)]:
        stamp(bed,BROKEN_REFLECTION,(x,y),POOL,True)
    return bed

def make_pond_macro(dest,grass):
    bed=pond_macro_surface()
    bed.save(dest/'source/pool-bed-128.png')
    phases=[]
    # Two larger wind lanes, a small crossing wake, and broad calm pockets.
    for i in range(8):
        im=bed.copy()
        for x,y,seed,wide in [(4,23,5,True),(27,22,2,False),(44,27,1,True),(63,29,0,False),
            (87,58,3,True),(109,59,1,False),(101,66,5,False),(7,92,2,True),
            (26,96,4,False),(51,109,6,False),(69,9,2,False)]:
            phase=(i+seed)%8
            picture=(LONG_CRE if wide else SHORT_CRE)[phase]
            stamp(im,picture,(x+phase//4,y),POOL,True)
        phases.append(im)
    macro={}
    for j in range(4):
        for i in range(4):
            name=f'{i},{j}'
            folder=dest/'macro'/f'{i}-{j}'
            folder.mkdir(parents=True,exist_ok=True)
            paths=[]
            for k,im in enumerate(phases):
                p=folder/f'{k}.png'
                im.crop((32*i,32*j,32*i+32,32*j+32)).save(p)
                paths.append(p.relative_to(ROOT).as_posix())
            macro[name]=paths
    # The shore is a reusable alpha template. The bundled woodland map also
    # receives precomposed edge frames for engines that draw one image per cell.
    overlays=[]
    area=dest/'shore-overlays';area.mkdir(exist_ok=True)
    transparent=new()
    for mask in range(16):
        p=area/f'{mask}.png';shore(mask,transparent,grass).save(p);overlays.append(p.relative_to(ROOT).as_posix())
    def wet(i,j):return ((i-12)/7.4)**2+((j-3.15)/3.6)**2<1
    encountered=set()
    for j in range(10):
        for i in range(20):
            mask=sum(int(wet(i+dx,j+dy))<<k for k,(dx,dy) in enumerate([(0,0),(1,0),(0,1),(1,1)]))
            if 0<mask<15:encountered.add((i%4,j%4,mask))
    shore_frames={}
    for i,j,mask in sorted(encountered):
        folder=dest/'macro-shores'/f'{i}-{j}-{mask}'
        folder.mkdir(parents=True,exist_ok=True)
        overlay=Image.open(ROOT/overlays[mask]).convert('RGBA')
        paths=[]
        for k,img in enumerate(phases):
            tile=img.crop((32*i,32*j,32*i+32,32*j+32))
            tile.alpha_composite(overlay)
            p=folder/f'{k}.png';tile.save(p);paths.append(p.relative_to(ROOT).as_posix())
        shore_frames[f'{i},{j},{mask}']=paths
    return dict(macroSize=4,macroFrames=macro,macroShoreFrames=shore_frames,shoreOverlays=overlays,
                macroSource=ref(dest,'source/pool-bed-128.png'))

def make_pond():
    dest=directory('pond-water')
    body,shade=pond_layers()
    save_layers(dest,{'water':body,'subsurface':shade,'ripples':ripple(0)})
    frames=[layer(body,shade,ripple(i)) for i in range(8)]
    frames[0].save(dest/'base.png')
    for name in ['frames','transitions','transition-frames']:(dest/name).mkdir(exist_ok=True)
    for i,frame in enumerate(frames):frame.save(dest/'frames'/f'{i}.png')
    lentils=frames[2].copy()
    for origin in [(5,18),(8,16),(20,24)]:
        stamp(lentils,['..l.','.lgg','..ss'],origin,WATER)
    shallows=frames[4].copy()
    for origin in [(8,11),(13,13),(24,6)]:
        stamp(shallows,['.rrr.','rggr.','.sss.'],origin,WATER)
    roles=install_variants(dest,{'duckweed':lentils,'submerged-stones':shallows})
    grass=minturf()
    edges={}
    for mask in range(16):
        directory_name=f'transition-frames/{mask}'
        (dest/directory_name).mkdir(exist_ok=True)
        for i,frame in enumerate(frames):
            cell=shore(mask,frame,grass)
            cell.save(dest/directory_name/f'{i}.png')
            if i==0:cell.save(dest/'transitions'/f'{mask}.png')
        edges[str(mask)]=[ref(dest,f'{directory_name}/{i}.png') for i in range(8)]
    macro=make_pond_macro(dest,grass)
    metadata(dest,'잔물결 숲 연못','Woodland Pool',['forest'],roles,
             editable=[ref(dest,'source/'+name+'.png') for name in ('water','subsurface','ripples')],
             animations=[dict(name='ripples',frames=[ref(dest,f'frames/{i}.png') for i in range(8)],
                              durationsMs=[170,150,140,160,170,180,210,220],loop=True)],
             transitions=[ref(dest,f'transitions/{i}.png') for i in range(16)],cornerBits=BITS,transitionFrames=edges,**macro)

WOOD_KNOT=[
 '......tttttt.....','...teettt..ttt...','..tteesssmm..tt..',
 '.teessnnssmmm....','...eemmssmmmee...','......eeeett.....']
OAK_GRAIN=[
 '........eeeee.....','....eeettttttee...','..eeett.......eee.',
 'eee...............']
def floor_layers(version):
    timber=new(FLOOR['e'])
    grain=new()
    join=new()
    seams=[[4,21,13],[19,9,27],[11,25,4]][version%3]
    # Plank beds run horizontally. Stagger the butt joints between neighboring
    # cells, while board widths and bevels meet at the same row on every variant.
    for i,(top,bottom) in enumerate([(0,9),(10,20),(21,31)]):
        seam=seams[i]
        for y in range(top,bottom+1):
            for x in range(32):
                base='e' if i!=1 else 't'
                if y==top:base='d'
                elif y==top+1:base='h' if (x+i*8)%27>3 else 't'
                elif y==bottom:base='m'
                elif y==bottom-1:base='m' if (x+i*4)%26<12 else 'e'
                timber.putpixel((x,y),FLOOR[base])
                if top<y<bottom:
                    if x==seam:join.putpixel((x,y),FLOOR['n' if y>top+2 else 's'])
                    if x==seam+1 and y in range(top+3,bottom-1):join.putpixel((x,y),FLOOR['t'])
        # Pair of understated iron pegs with a single warm catchlight.
        for py in [top+3,bottom-2]:
            join.putpixel(((seam-2)%32,py),FLOOR['p'])
            if i==1 and py==top+3:join.putpixel(((seam-2)%32,py-1),FLOOR['h'])
    stamp(grain,WOOD_KNOT,[(11,3),(2,13),(8,23)][version%3],FLOOR,True)
    for j,(x,y) in enumerate([(25,4),(6,14),(20,23)]):
        stamp(grain,OAK_GRAIN,(x+(version*4 if j==1 else 0),y),FLOOR,True)
    return dict(boards=timber,grain=grain,joints=join)

def make_floor():
    dest=directory('timber-floor')
    entries=floor_layers(0)
    save_layers(dest,entries)
    base=layer(*entries.values())
    base.save(dest/'base.png')
    medallion=layer(*floor_layers(2).values())
    stamp(medallion,['..h.......h..','.htthhhhhtth.','..tsnnnnnst..','..sssssssss..'],(10,9),FLOOR)
    roles=install_variants(dest,{'stagger-b':layer(*floor_layers(1).values()),
        'stagger-c':layer(*floor_layers(2).values()),'threshold':medallion})
    metadata(dest,'꿀빛 나무 마루','Honey Oak Floor',['workshop'],roles)

SCRAPE=['.......ff........','....fffffff..ff..','..ffffccfffffff..','...ccccc..ffff...','......ccccc......']
HAIRLINE=['.g....','..g...','..ag..','...a..','..a...','...aa.']
def plaster_layers():
    lime=new(WALL['c'])
    hair=new()
    beam=new()
    for shape,origin in [(SCRAPE,(8,8)),(SCRAPE,(25,15)),(HAIRLINE,(4,7)),(HAIRLINE,(21,17))]:
        stamp(hair,shape,origin,WALL,True)
    # The lintel and floor-side timber carry different lighting and grain.
    for x in range(32):
        for yy,key in enumerate('tenmndg'):
            beam.putpixel((x,yy),WALL[key])
        for yy,key in enumerate('agtenmnd'):
            beam.putpixel((x,24+yy),WALL[key])
    stamp(beam,['....ttttt....','..eeennnneee.','....mmmm.....'],(11,1),WALL)
    stamp(beam,['..ttthhhtt..','....eemmmm..'],(1,26),WALL)
    return dict(limewash=lime,plaster=hair,timbers=beam)

def upright(img,x):
    surface=img.copy()
    for y in range(2,31):
        keys='dnemendg'
        for dx,k in enumerate(keys):
            if 0<=x+dx<32:surface.putpixel((x+dx,y),WALL[k])
    stamp(surface,['..t...', '.et...', '..mn..','..nn..','..mn..','...m..'],(x+1,10),WALL)
    for y in (4,27):
        if 0<=x+4<32:surface.putpixel((x+4,y),WALL['k'])
    return surface

def brace(img,direction):
    surface=img.copy()
    for y in range(6,25):
        u=6+round((y-6)*1.15)
        x=u if direction=='right' else 31-u
        for dx,key in enumerate('tmmdg'):
            if 0<=x+dx<32:surface.putpixel((x+dx,y),WALL[key])
    return surface

def side_return(side):
    result=layer(*floor_layers(0).values())
    colors='dmetnnga' if side=='left' else 'agdnmetd'
    for y in range(32):
        for i,k in enumerate(colors):
            x=i if side=='left' else 24+i
            result.putpixel((x,y),WALL[k])
    return result

def make_wall():
    dest=directory('plaster-wall')
    parts=plaster_layers()
    save_layers(dest,parts)
    base=layer(*parts.values())
    base.save(dest/'base.png')
    upper=layer(parts['limewash'],parts['plaster'])
    upper.alpha_composite(parts['timbers'].crop((0,0,32,7)),(0,0))
    lower=layer(parts['limewash'],parts['plaster'])
    lower.alpha_composite(parts['timbers'].crop((0,24,32,32)),(0,24))
    roles=install_variants(dest,{'post-left':upright(base,1),'post-right':upright(base,23),
        'brace-left':brace(base,'left'),'brace-right':brace(base,'right'),
        'upper-course':upper,'lower-course':lower,'return-left':side_return('left'),'return-right':side_return('right')})
    metadata(dest,'회벽과 참나무 들보','Limewash and Oak Beams',['workshop'],roles)

if __name__=='__main__':
    for author in (make_farm,make_pond,make_floor,make_wall):author()
