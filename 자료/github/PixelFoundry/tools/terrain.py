"""Build the three 32 px meadows and their native terrain dressing cels."""
from pathlib import Path
from PIL import Image, ImageColor

ROOT = Path(__file__).resolve().parents[1]
# The quiet soil values sit behind the foreground material ramps.
# q/r/t terrain, z/s/g/l/h vegetation, d/m/f/w stone and k/p/u flowers.
COLORS = {
    'A': dict(q='899956',r='849452',t='8e9d59',z='506939',s='687f43',g='809447',l='9ba955',h='bac368',d='6b6b48',m='84825d',f='a39d6f',w='c7bc87',k='b67b54',p='e9ab75',u='f3df9d'),
    'B': dict(q='667c64',r='61775f',t='6a8066',z='384e43',s='4e6750',g='687e56',l='809363',h='a5b37d',d='465355',m='616e6b',f='8b9690',w='b3beb0',k='975e43',p='bf8755',u='dfbf82'),
    'C': dict(q='4f827b',r='4a7e77',t='54877e',z='204d51',s='386962',g='4f8475',l='6c9b83',h='9ac0a6',d='505e70',m='6d7c8c',f='91a0a7',w='bec6cb',k='887395',p='bc96c3',u='eccee5'),
}
PALETTES = {s: list(v.values()) for s,v in COLORS.items()}

# Broken swaths of turf. The direction of each note changes across the tile.
GRASS = {
 'A': [
   ['......h..','...l.hl..','..ll.gl..','.lgllg.l.','..ggllgl.','....ssg..'],
   ['.l....','..l..l','..glgl','...gss'],
   ['..h...','.ll.g.','..gllh','..sggs'],
   ['..l..l.','.ll.gl.','..gglg.','...ssg.'],
   ['.hh...','.ll..l','..gll.','..ssg.']],
 'B': [
   ['....h...','...hl...','.llgl.l.','..lgglg.','...ssgg.'],
   ['..ll....','.llggll.','..sgggll','....ssg.'],
   ['..h.l.','.lgl..','.sgg..','..s...'],
   ['..hhl.','.llggl','..ssgg'],
   ['...l..','..ggl.','.lggg.','..ss..']],
 'C': [
   ['....h..','...hl..','.l.gl.l','..lgll.','...sgg.'],
   ['..hl...','.ll..l.','..glll.','...ggs.'],
   ['..l....','...llhl','..lgll.','..sgg..'],
   ['...hl...','..hll.l.','.lgllgl.','..ggss..'],
   ['.l..l.','..llgl','...gg.']],
}
# Broad, broken low-contrast ground planes, combined with small
# adjacent blade silhouettes. No per-pixel noise or repeated dot sprinkling.
TURF_A = [
 '..........t........','........ttt..tt....','....tttttt..ttttt..',
 '..ttttttttttttt....','...tttttttttt......','......ttttt........',
 '.........tt........']
TURF_B = [
 '......rrr........','...rrrrrrrr..r...','..rrrrrrrrrrrrr..',
 '...rrrrrrrrrrrrr.','.....rrrrrrr.....','.......rrr.......']
VARIANTS = [
 [(2,3,2),(5,6,1),(12,8,3),(22,20,4),(17,19,1)],
 [(17,4,4),(19,8,2),(8,20,0),(13,22,1)],
 [(5,15,1),(10,16,4),(21,3,2),(23,5,3)],
 [(8,5,3),(12,9,1),(17,20,0),(20,23,4),(3,24,1)]]

# One native cel for each natural form. Silhouette and inner strokes are
# intentionally different between the three biomes.
PLANTS = {
 'A': {
  'sprig':['..........h...','.......h.hl...','...h...l.hl..h','..hl...l.gl.hl','..hl.lhl.gl.l.','...l.hlg.glgl.','.llgl.gglgll..','..gglggllll...','....ssglgg....','......sss.....'],
  'bloom':['.......uu........','......upuu.......','...uu..pk...u....','..upuu..g..upu...','...pk...g...k....','...gg..lg...g..h.','.l..gl.gg..lg.hl.','..ll.glgg..gggl..','...ggggggglllg...','.....zssggss.....'],
  'reed':['...........u...','.........upu...','........ukh....','.......plg.....','......h.g......','......g.g..h...','...h..g.g.hl...','..hl..g.g.l....','...lg.l.gll..l.','....gllggl..hl.','.l...gglll.gl..','..llgllgllgg...','...ggllgllg....','.....zssgg.....']},
 'B': {
  'sprig':['........hh....','......hhl.....','....l.hl.l....','...lggh.lh....','...lgglgl...l.','....ssgl..hlg.','..ll.glglgl...','...lgllgl.....','....gggsg.....','......sss.....'],
  'bloom':['........pkp.....','.....p.kpp......','....kkkpp.p.....','..p.kpp.kp....p.','...kppgkp...kkp.','...kkkkp..pkp...','.....ggg.kpp....','..l..lgggl...ll.','...lglgglglgll..','....ggssglgg....','......zsss......'],
  'reed':['...........hh..','........h.hl...','......hl.hll...','.....hlgllg.h..','....llgllg.lh..','....lgllgllh...','....ssggll..hh.','...lh.lgl.hhl..','..llgllgllg....','...lgllgl..l...','....gglggglh...','.....sssgg.....']},
 'C': {
  'sprig':['...h..........','...hl.....l...','..hhlg...hl...','...lllg.hlgh..','....lglgggg...','..hl.glgl.l..h','...lglggll..hl','....gglggglgl.','.....ssssgg...'],
  'bloom':['......hh........','....hhlggh......','...hg....gl.....','..gg..g...lg....','..pp..gg...g....','.uppp.p...hl....','.pukpupu..lg....','..kk.ppp..g.....','.....pk..lg..h..','....h..gggl.hl..','..hlglgglggl....','...gglglllg.....','.....zsssg......'],
  'reed':['..........hh...','........hhl....','.......hll.....','.....h..ll.....','.....hl.gl..h..','....hll.gl.hlh.','.....lglgl.hl..','..hl..ggggll...','...lgl.gllg..h.','....lggglglgl..','.....sggglgg...','......zsssg....']},
}
STONES = {
 'A':['.......fffff.....','.....fwwfffff....','...fffffmmmfff...','..ffmmmmlffmffm..','.fmmmmmlhhglmmm..','..mmddgllgmmmmmd.','...ddddggmmddddd.','....ssddddddss...'],
 'B':['..........www....','.....ffffwwwfff..','...fffffmmmfffff.','..fffmmmdddmfffm.','.mwwfddfffmmmmd..','..mmmfffffffmdd..','...ddmffmmmmmddd.','....dddddlllggd..','......sssllgss...'],
 'C':['.......wwff......','.....wffpmfff....','...wffmmmppfff...','..fffmmddmmpffm..','.ffmmddmmmmpmmm..','..mdfffmmddmmdd..','...mmmdddddddd...','.....ssddddss....'],
}
PEBBLES = [
 ['...ff..','..wfff.','.fmmmm.','..dddd.'],
 ['..ff.','.wwff','..mmd','...d.'],
 ['.fff.','ffmmm','.mdd.']]

MOSS_MAT=[
 '................tttt........','...........tttttllltt..t....','.......tttttttlltgglttt.....',
 '....ttttllttttgttgttttt.....','..ttttllgttttggtttttttttt...',
 '...ttgglggttttttttttttltttt.','....ttgggggttttttttttllgtttt',
 '......ggsglggttttllgggggtt..','....ggssggggggtttgggggg.....',
 '......ssg..ssggg...gg.......']
STRATA=[
 '..........wwwwww.....','.....fffwwfffffff....','...ffffffffffmmfff...',
 '.ffffmmmfffffmmmmfm..','..mmmmmmmmmddddmmmdd.','...ddddddddd...dddd..',
 '.....sss............']

def color_map(style):
    return {key:(*ImageColor.getrgb('#'+hex_value),255) for key,hex_value in COLORS[style].items()}

def paint(canvas, pattern, ox, oy, palette, wrap=False):
    pixels=canvas.load()
    for j,row in enumerate(pattern):
        for i,key in enumerate(row):
            if key == '.':
                continue
            x,y=ox+i,oy+j
            if wrap:
                x,y=x%canvas.width,y%canvas.height
            if 0<=x<canvas.width and 0<=y<canvas.height:
                pixels[x,y]=palette[key]

def grass_tiles(style, dest, edit, palette):
    for variant, notes in enumerate(VARIANTS):
        soil=Image.new('RGBA',(32,32),palette['q'])
        top=Image.new('RGBA',soil.size)
        # Wrap at shared tile joins. Place the larger planes and stronger
        # relief inside each variant to avoid high-contrast seams.
        bx,by=[(3,2),(14,9),(4,11),(13,14)][variant]
        paint(soil,TURF_A,bx,by,palette,True)
        ox,oy=[(12,15),(2,18),(15,2),(1,2)][variant]
        paint(soil,TURF_B,ox,oy,palette,True)
        for x,y,k in notes:
            paint(top,GRASS[style][k],x,y,palette,True)
        # A shared edge clump divides naturally across the seam of adjacent tiles.
        # Shared border notes remain low contrast to avoid chains of bright
        # pixels when one base cell appears repeatedly in an open clearing.
        subtle={**palette,'h':palette['t'],'l':palette['t'],'g':palette['q'],'s':palette['r']}
        paint(top,GRASS[style][1],30,12,subtle,True)
        soil.save(edit/f'v{variant}-soil.png')
        top.save(edit/f'v{variant}-growth.png')
        Image.alpha_composite(soil,top).save(dest/('base.png' if variant==0 else f'v{variant}.png'))

def ground_details(style, dest, edit, palette):
    details = dest/'detail'
    details.mkdir(parents=True,exist_ok=True)
    forms={**PLANTS[style], 'rock':STONES[style]}
    forms.update({f'chip{i}':pattern for i,pattern in enumerate(PEBBLES)})
    forms.update({f'grass{i}':pattern for i,pattern in enumerate(GRASS[style])})
    # Ground groups are composed as root-to-crown; bracken, seedheads and
    # broad-leaf plants use independent native drawings for each environment.
    compositions = {
      'herbs': ((46,23),[('grass1',1,11),('reed',6,1),('sprig',1,8),('bloom',15,5),('sprig',24,8),('grass2',35,14),('grass1',40,17)]),
      'bloom': ((31,17),[('grass2',1,7),('bloom',3,1),('sprig',13,4),('grass4',22,10)]),
      'scree': ((39,16),[('grass1',0,3),('chip2',3,6),('rock',9,1),('sprig',19,2),('chip0',24,8),('chip1',33,10),('grass3',3,9)]),
      'rush': ((26,18),[('grass4',0,9),('reed',3,0),('sprig',11,5),('grass2',19,10)]),
      'chips': ((24,9),[('chip1',1,2),('grass4',5,2),('chip0',10,0),('chip2',18,4)]),
    }
    for name,(size,positions) in compositions.items():
        cel=Image.new('RGBA',size)
        for key,x,y in positions:
            paint(cel,forms[key],x,y,palette)
        cel.save(details/f'{name}.png')
    turf={k:tuple(round(a*.64+b*.36) for a,b in zip(palette['q'],v)) for k,v in palette.items()}
    turf['t']=tuple(round(a*.56+b*.44) for a,b in zip(palette['q'],palette['s']))
    for name, positions in {
        'drift': [(0,14),(12,9),(32,5),(20,15),(40,10),(54,3),(63,5)],
        'mat': [(0,1),(13,5),(21,1),(31,9),(43,6),(51,12)]}.items():
        cel=Image.new('RGBA',(92,28))
        for x,y in positions:
            paint(cel,MOSS_MAT,x,y,turf)
        for idx,(x,y) in enumerate(positions[::2]):
            paint(cel,GRASS[style][idx],x+13,y+5,turf)
        cel.save(details/f'{name}.png')
    paving=Image.new('RGBA',(47,15))
    paint(paving,STRATA,0,3,palette)
    paint(paving,STONES[style],17,6,palette)
    paint(paving,STRATA,25,1,palette)
    paving.save(details/'doorstep.png')
    with Image.open(edit/'bank-undergrowth.png') as shade, Image.open(edit/'bank-leaves.png') as leaves:
        Image.alpha_composite(shade,leaves).save(details/'bank.png')

def make(style):
    dest=ROOT/'assets'/style/'terrain'
    edit=ROOT/'source'/'editable'/style/'terrain'
    dest.mkdir(parents=True,exist_ok=True)
    edit.mkdir(parents=True,exist_ok=True)
    palette=color_map(style)
    grass_tiles(style,dest,edit,palette)
    ground_details(style,dest,edit,palette)

if __name__=='__main__':
    for name in COLORS: make(name)
