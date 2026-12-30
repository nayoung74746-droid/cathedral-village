from pathlib import Path
from zipfile import ZipFile
import json,re,hashlib,sys
from collections import Counter
import numpy as np
from PIL import Image
R=Path(__file__).resolve().parents[1]
P=R
D=json.loads((P/'metadata/library.json').read_text(encoding='utf8'))
maps=json.loads((P/'metadata/regions.json').read_text(encoding='utf8'))['maps']
failed=[];ck=Counter()
def check(ok,key,detail=''):
    ck[key]+=1
    if not ok:failed.append((key,detail))
def pathval(text):
    return isinstance(text,str) and text.startswith(('assets/','library/','metadata/','source/','review/','downloads/','atlases/','tools/','gallery-media/','world/')) and '.' in text.split('/')[-1]
def visit(v):
    if isinstance(v,dict):
        for x in v.values():yield from visit(x)
    elif isinstance(v,list):
        for x in v:yield from visit(x)
    elif pathval(v):yield v
def im(p):return np.array(Image.open(P/p).convert('RGBA'))
def main():
    unique=set();seen=set()
    for d in [D,maps,json.loads((P/'metadata/manifest.json').read_text(encoding='utf8'))]:
        for ref in visit(d):
            if ref in seen:continue
            seen.add(ref)
            if '{' in ref:
                pattern=re.sub(r'\{(?:x|y|mask)\}','*',ref)
                check(any(P.glob(pattern)),'layout path pattern',ref)
            else:check((P/ref).is_file(),'references',ref)
    for p in P.rglob('*.png'):
        try:
            with Image.open(p) as src:src.verify()
            check(True,'png')
        except Exception:check(False,'png',p.relative_to(P).as_posix())
    atlas=json.loads((P/'atlases/field.json').read_text(encoding='utf8'));pages=[im('atlases/'+p) for p in atlas['pages']]
    occupied=[np.zeros(a.shape[:2],bool) for a in pages]
    actual_frames=0
    for a in D['assets']:
        key=a['id'];check(key not in unique,'unique',key);unique.add(key)
        base=im(a['image']);h,w=base.shape[:2]
        check([w,h]==[a['width'],a['height']] and base[:,:,3].any(),'native dimensions',key)
        al=atlas['frames'][key];q=al['page'];x,y=al['x'],al['y'];rect=(slice(y,y+h),slice(x,x+w))
        check(not occupied[q][rect].any() and np.array_equal(pages[q][rect],base),'atlas',key)
        occupied[q][rect]=True
        for clip in a['animations']:
            nn=len(clip['frames']);actual_frames+=nn
            check(nn>1 and len(clip['durationsMs'])==nn and min(clip['durationsMs'])>0,'timing',key+'/'+clip['name'])
            fr=[im(p) for p in clip['frames']]
            check(all(f.shape==base.shape for f in fr),'frame dimensions',key+'/'+clip['name'])
            check(len({f.tobytes() for f in fr})>=min(4,nn),'distinct poses',key+'/'+clip['name'])
            if clip['name'].startswith('walk-') and a.get('walkSheet'):
                sh=im(a['walkSheet']);row=a['walkDirections'].index(clip['name'][5:])
                for i,arr in enumerate(fr):check(np.array_equal(arr,sh[row*h:(row+1)*h,i*w:(i+1)*w]),'gait sheet pixels',key)
        layers=P/a['image'];sub=layers.parent/'source'
        orders = [['deep','material','light'],['structure','surface','sunlight'],
                  ['frame','ticking','quilt'],['rear-top','front-elevation','fittings']]
        for names in orders:
            layerpaths=[sub/(n+'.png') for n in names]
            if all(v.exists() for v in layerpaths):
                combined=Image.new('RGBA',(w,h))
                for v in layerpaths:combined.alpha_composite(Image.open(v).convert('RGBA'))
                chk=np.array(combined)
                check(np.array_equal(chk[:,:,3],base[:,:,3]) and np.array_equal(chk[base[:,:,3]>0],base[base[:,:,3]>0]),'editable materials',key)
    for n,m in maps.items():
        for e in m.get('exits',[]):check(e['to'] in maps and any(q['to']==n for q in maps[e['to']].get('exits',[])),'return exits',n)
        check(len({(t['x'],t['y']) for t in m['tiles']})==len(m['tiles']),'tile positions',n)
        check(len(m['tiles'])==m['size'][0]//32*(m['size'][1]//32),'map coverage',n)
    check(D['stats']['frames']==actual_frames and D['stats']['produced']==len(unique),'counts')
    allzip=list((P/'downloads').glob('*.zip'))
    for p in allzip:
        with ZipFile(p) as z:check(z.testzip() is None,'archives',p.name)
    result=dict(stats=D['stats'],checks=dict(ck),failures=failed,png=sum(1 for p in P.rglob('*.png')),zip=len(allzip))
    print(json.dumps(result,ensure_ascii=True)[:3800])
    if failed:raise SystemExit(1)
if __name__=='__main__':main()

