"""Regenerate portable runtime metadata and offline catalog from native cels."""
from pathlib import Path
import json
from PIL import Image
from release_info import rights
ROOT=Path(__file__).resolve().parents[1]
TITLES={
    'A': [('꿀빛 참나무','Honey Oak'),('살구빛 약초집','Apricot Herb Cottage'),('들꽃 채집가','Meadow Botanist'),('생강빛 고양이','Ginger Cat'),('햇살 초지','Sunlit Meadow')],
    'B': [('바람결 참나무','Windworn Oak'),('녹청 표본 공방','Verdigris Herbarium'),('표본 기록관','Herbarium Keeper'),('은회색 고양이','Silver Tabby'),('이끼 초지','Moss Meadow')],
    'C': [('월광 참나무','Moonleaf Oak'),('월광 유리 온실','Moonlit Glasshouse'),('달꽃 식물학자','Moonbloom Botanist'),('자줏빛 고양이','Amethyst Cat'),('비취 초지','Jade Meadow')]
}
def build():
    items=[]
    for style,names in TITLES.items():
        for kind,code,title,box in zip(['tree','house','human','cat','terrain'],['019','039','059','067','001'],names,[[-11,-9,22,9],[-58,-29,116,28],[-4,-4,8,4],[-7,-5,14,5],None]):
            dest=ROOT/'assets'/style/kind
            w,h=Image.open(dest/'base.png').size
            p=dest.relative_to(ROOT).as_posix()
            edit=ROOT/'source/editable'/style/kind
            clips=[]
            for timing in sorted(dest.glob('*/timing.json')):
                timing_data=json.loads(timing.read_text(encoding='utf-8-sig'))
                frame_files=sorted(timing.parent.glob('*.png'),key=lambda d:int(d.stem))
                frames=[f.relative_to(ROOT).as_posix() for f in frame_files]
                clips.append(dict(name=timing_data['name'],frames=frames,durationsMs=timing_data['durationsMs'],loop=timing_data['loop']))
            a=dict(id=f'PF-{style}-{code}',style=style,kind=kind,nameKo=title[0],nameEn=title[1],
              width=w,height=h,tileSize=32,image=p+'/base.png',pivot=[w//2,h-3] if box else [0,0],
              animations=clips,draft=f'review/drafts/{style}/{kind}.png',
              editable=[q.relative_to(ROOT).as_posix() for q in sorted(edit.glob('*.png'))],
              package=f'downloads/{style}-{kind}.zip',sheet=(p+'/sheet.png') if (dest/'sheet.png').exists() else (p+'/wind-sheet.png') if (dest/'wind-sheet.png').exists() else None,
              **rights())
            if kind in ('human','cat'):
                directions=['s','se','e','ne','n','nw','w','sw'] if kind=='human' else ['w','e']
                a.update(walkSheet=p+'/walk-sheet.png',walkDirections=directions,
                         facing={d:p+'/facing/'+d+'.png' for d in directions},
                         walkFrameCount=next(len(c['frames']) for c in clips if c['name']=='walk-'+directions[0]),stridePixels=28 if kind=='human' else 22)
                a['editable'] += [q.relative_to(ROOT).as_posix() for q in sorted(edit.rglob('*.png')) if q.parent!=edit]
                if (edit/'locomotion/gait.json').exists():
                    a['editable'].append((edit/'locomotion/gait.json').relative_to(ROOT).as_posix())
                if (edit/'locomotion/grips.json').exists():
                    a['handGrips']=json.loads((edit/'locomotion/grips.json').read_text(encoding='utf8'))
            if box:
                a.update(collisionRectRelativeToPivot=box,shadow=p+'/shadow.png',
                     master=f'source/masters/{style}/{kind}.png',method='ImageGen pixel-art master, cell reconstruction and native cleanup')
            else:
                a.update(variants=[p+'/base.png']+[f'{p}/v{n}.png' for n in (1,2,3)],
                    wornEdgeBits=['NW','NE','SW','SE'],method='Native pixel clusters, periodic ground and edge-matched variants')
            items.append(a)
    data=dict(**rights(),assets=items)
    path=ROOT/'metadata';path.mkdir(exist_ok=True)
    (path/'manifest.json').write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n',encoding='utf8')
    (path/'catalog.js').write_text('window.PF='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
if __name__=='__main__': build()

