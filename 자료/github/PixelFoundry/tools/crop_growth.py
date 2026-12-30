"""Compose four field crops at five phenological stages on an editable 32-pixel grid."""
from pathlib import Path
import json
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
PAL=dict(s='483f36',u='79523d',t='ab7751',b='b38a4b',g='4c6544',f='6c894e',l='a4b55e',m='d8d18b',o='d88542',h='f2b35d',r='a54c39',w='e5d9aa',v='956788',p='e4ba69',k='887044')
MOTIFS={
'earth':['...tt.....u.','..tuttu..uttt','.utusssuuuttu','..uussuuusuu.'],
'cotyledons':['......ff','gg...flg','.ff..fg.','..lgfg..','...ff...','...g....'],
'wheatleaf':['f......','fl.....','.fl....','..fl...','...fg..','....fg.','.....fg'],
'wheatear':['....b..','...bm..','.b.bb.p','..pbmmp','...pbp.','.bpmmpb','..mpmb.','..bpmp.','...bb..','...k...'],
'rootleaf':['...l....','..llf.f.','.fllfff.','fflfllff','.fflfff.','..gfgf..','..ggg...','...g....'],
'turnip':['...ff...','..vffv..','.vvwvvv.','.wwwwvv.','..wwww..','...ww...','....w...'],
'vineleaf':['....l....','..l.lf...','.llflff..','glllfff.g','.fflffgfg','..fffggg.','...fg....','...g.....'],
'squash':['....gg....','....fg....','..rroorr..','.ohohhoor.','rohohhooor','rohhohooor','.ororooro.','..rrorrr..'],
'pealeaf':['..ll...','.lff..l','..gg.ll','....fg.','...gg..'],
'peapod':['....fllf','..flmffg','.flmffg.','flmlfg..','flffg...','.gg.....'],
'blossom':['..h..','hmwmh','.wwm.','..m..'],
'peabloom':['.vww.','vwmww','..mw.','..f..'],
'seedgroove':['..b.','bptb','.tb.'],'stubble':['g..t...','f..b..t','.g.k.k.','..gkk..'],
}
P={k:(*bytes.fromhex(c),255) for k,c in PAL.items()}
def stamp(im,name,x,y,mirror=False):
    rows=MOTIFS[name]
    for j,row in enumerate(rows):
        for i,ch in enumerate(row):
            if ch in P:
                pos=(x+(len(row)-1-i if mirror else i),y+j)
                if 0<=pos[0]<im.width and 0<=pos[1]<im.height:im.putpixel(pos,P[ch])
def stalk(im,points,sh,light):
    for x,y in points:
        if 0<x<31 and 0<y<38:
            im.putpixel((x,y),P[sh]);im.putpixel((x-1,y),P[light])
def linepath(x,y,deltas):return [(x+dx,y-i) for i,dx in enumerate(deltas)]
def build():
    for unit,seed in [('ripe-wheat','wheat-seed'),('white-turnip','turnip-seed'),('field-pumpkin','pumpkin-seed'),('garden-peas','pea-seed')]:
        d=ROOT/'library'/unit
        if not (d/'asset.json').exists():continue
        pref='library/'+unit+'/';stages=[]
        for stage in range(5):
            layers={k:Image.new('RGBA',(32,40)) for k in ['root','foliage','fruit']}
            root,green,fruit=layers.values();stamp(root,'earth',9,34)
            if stage==0:stamp(root,'seedgroove',13,32)
            elif stage==1:stamp(green,'cotyledons',11,28)
            elif stage==4:
                stamp(green,'stubble',11,30)
                if unit=='field-pumpkin':stamp(green,'vineleaf',19,28)
                if unit=='white-turnip':stamp(root,'seedgroove',15,33,True)
            elif unit=='ripe-wheat':
                for n,(xx,shift) in enumerate([(10,4),(16,0),(22,3)]):
                    length=(13 if stage==2 else 23)-shift
                    dlt=[round((i/length)**2*(n-1)*2) for i in range(length)]
                    stalk(green,linepath(xx,34,dlt),'g' if stage==2 else 'k','f' if stage==2 else 'b')
                    stamp(green,'wheatleaf',xx-5,25-shift,n==2)
                    if stage==3:stamp(fruit,'wheatear',xx+dlt[-1]-3,35-length-8)
            elif unit=='white-turnip':
                for a,b,flip in [(7,23,False),(15,21,True),(11,18,False)]:
                    stamp(green,'rootleaf',a,b+(4 if stage==2 else 0),flip)
                if stage==3:stamp(fruit,'turnip',12,29)
            elif unit=='field-pumpkin':
                path=[(5,34),(6,34),(7,33),(8,33),(9,33),(10,32),(11,32),(12,32),(13,32),(14,31),(15,31),(16,31),(17,31),(18,31),(19,30),(20,30),(21,29),(22,29),(23,29),(24,28)]
                stalk(green,path,'g','f')
                for a,b,flip in [(3,26,False),(12,22,True),(21,22,False)]:stamp(green,'vineleaf',a,b,flip)
                stamp(fruit,'blossom' if stage==2 else 'squash',9,27)
            else:
                n=18 if stage==2 else 26
                stalk(root,linepath(14,35,[int(i*.13) for i in range(n)]),'k','b')
                curves=[round(i*.13+(1 if i%8<4 else -1)) for i in range(n)]
                stalk(green,linepath(14,34,curves),'g','f')
                for i in range(3 if stage==3 else 2):stamp(green,'pealeaf',11+(i%2)*5,27-i*7,bool(i%2))
                stamp(fruit,'peabloom' if stage==2 else 'peapod',17,17)
                if stage==3:stamp(fruit,'peapod',8,23)
            base=Image.new('RGBA',(32,40))
            for name,layer in layers.items():
                edir=d/'source'/'growth'/str(stage);edir.mkdir(parents=True,exist_ok=True);layer.save(edir/(name+'.png'));base.alpha_composite(layer)
            (d/'growth').mkdir(exist_ok=True);base.save(d/'growth'/(str(stage)+'.png'));stages.append(pref+'growth/'+str(stage)+'.png')
        p=d/'asset.json';meta=json.loads(p.read_text(encoding='utf8'))
        meta['fieldCrop']={'seed':seed,'harvest':unit,'stages':stages,'labels':['sown','sprout','growing','ripe','harvested'],'size':[32,40],'pivot':[16,37]}
        p.write_text(json.dumps(meta,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
if __name__=='__main__':build()

