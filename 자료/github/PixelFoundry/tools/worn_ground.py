"""Render all fifteen edge-compatible worn meadow masks at native resolution."""
import math
from PIL import Image, ImageColor
from terrain import ROOT, paint

# Roadbed, cool recesses, upper rims, selective mineral highlights, moss edge.
TINTS={
 'A': dict(b='b6a16c',a='b09a66',s='a99463',d='917f56',m='b2a173',f='c3b384',h='d7c69a',g='81934d',l='a1aa60'),
 'B': dict(b='8a8976',a='83836f',s='797c69',d='67705f',m='929584',f='a2a492',h='bbb9a1',g='647957',l='839266'),
 'C': dict(b='84919c',a='7d8995',s='73818d',d='636e80',m='959da7',f='abb1b5',h='c9c8ca',g='4b8179',l='73a396'),
}
TEXTURE={
 'A':[
  ['.......ffffff...','...ffhhhhfffff..','..fffffmmmmffff.','.fffmmmmmfffmmm.','..mmdddddddddd..','....sssssssss...'],
  ['....fff...','..fhfffm..','.fffmmmm..','..mmddds..','...sss....'],
  ['..ff....','.hfff...','..mmdd..','...ss...']],
 'B':[
  ['.......ffffff....','...ffffhhfffff...','..fhhffffmmffff..','.ffffmmmmfffffmm.','.mmmffmmmmmmmmm..','..dmdddddddddd...','....ssssss.......'],
  ['....fffhhh..','..fffmmfffm.','.fmmmmmmffm.','..mdddddddd.','...sssss....'],
  ['..hhffff.','.fffmmfm.','.mmdddd..','..ssss...']],
 'C':[
  ['........ffff....','.....ffffhfff...','...fhfffmmfffm..','..fffmmmffffmm..','.fmfffhffmmmmm..','..mmmdddddddd...','....sssssss.....'],
  ['.....fhff...','...fhffffm..','.fffmmmmmm..','..mmdddddd..','....sssss...'],
  ['...hhff.','.fffmfm.','..mddds.','...sss..']],
}
MUD_SCAN=[
 '.........a....','.....aaaaaa...','..aaaaaaaaaa..','...aaaaa..aaa.',
 '.....aaa......']
GROOVE=['.....sssssaa','..ssssaaaa..','.saaaa......']
FLECK=['..h.','.fm.','..d.']
EDGE=[
 ['.l...','..lg.','..ggg'],
 ['..ll..','...gg.','....g.'],
 ['.l...l.','..gggl.','...ggs.']]
def coverage(mask,x,y):
    nw,ne,sw,se=[(mask>>i)&1 for i in range(4)]
    u,v=(x+.5)/32,(y+.5)/32
    surface=(nw*(1-u)+ne*u)*(1-v)+(sw*(1-u)+se*u)*v
    # Periodic along shared borders. Break diagonals with short irregular steps.
    angle=math.tau
    dogleg=.056*math.sin(angle*(u+v))+.033*math.sin(angle*(2*u-3*v))+.018*math.sin(angle*(5*u+2*v))
    return surface+dogleg

def write(style):
    dest=ROOT/'assets'/style/'terrain'/'worn'
    dest.mkdir(parents=True,exist_ok=True)
    pal={k:(*ImageColor.getrgb('#'+v),255) for k,v in TINTS[style].items()}
    for mask in range(1,16):
        draft=Image.new('RGBA',(32,32),pal['b'])
        paint(draft,MUD_SCAN,2,1,pal,True)
        paint(draft,MUD_SCAN,19,22,pal,True)
        paint(draft,GROOVE,10,11,pal,True)
        paint(draft,GROOVE,3,24,pal,True)
        # Settle the slabs on the road surface, leaving irregular earth-filled joints.
        if style=='A':
            stamps=[(2,6,5),(1,23,12),(2,14,24)]
        elif style=='B':
            stamps=[(0,1,3),(1,20,9),(2,12,24)]
        else:
            stamps=[(1,1,6),(0,12,13),(2,6,26)]
        dx,dy=(mask*5+1)%7-3,(mask*13+2)%5-2
        for form,x,y in stamps:
            paint(draft,TEXTURE[style][form],x+dx,y+dy,pal)
        for x,y in [(8+dx,15),(20,25+dy),(14,2)]:
            paint(draft,FLECK,x,y,pal)
        road=Image.new('RGBA',(32,32))
        for y in range(32):
            for x in range(32):
                level=coverage(mask,x,y)
                if level<.405:
                    continue
                if level<.432:
                    value=pal['g']
                elif level<.47:
                    value=pal['s']
                elif level<.50:
                    value=pal['a']
                else:
                    value=draft.getpixel((x,y))
                road.putpixel((x,y),value)
        # Grass reaches into compacted soil in fingers, with earth showing between.
        for i,(x,y) in enumerate([(2,2),(8,5),(17,2),(24,6),(4,11),(13,14),
                                  (22,13),(2,20),(10,21),(18,23),(25,20),(7,27),(22,27)]):
            if .34<coverage(mask,x+2,y+2)<.52:
                paint(road,EDGE[(i+mask)%3],x,y,pal)
        road.save(dest/f'{mask}.png')

if __name__=='__main__':
    for style in TINTS: write(style)
