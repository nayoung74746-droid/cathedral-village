"""Catalog independently usable assets; directional cels and trial styles share an ID."""
from pathlib import Path
import json
from catalog import ROOT,build as pilot
from release_info import rights
DIRS=['s','se','e','ne','n','nw','w','sw']
BASE={'tree':('oak','nature',['farm','forest']),'house':('herb-cottage','buildings',['farm']),
      'human':('field-botanist','characters',['farm','village','workshop','forest']),
      'cat':('village-cat','animals',['farm','village']),'terrain':('meadow','terrain',['farm','forest','village'])}
def dump(path,data):
    path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
def build():
    pilot()
    metadata=ROOT/'metadata'
    assets=[]
    for old in json.loads((metadata/'manifest.json').read_text(encoding='utf8'))['assets']:
        if old['style']!='A':continue
        id,category,regions=BASE[old['kind']]
        a=dict(old,id=id,category=category,regions=regions)
        if id=='meadow':a['transitions']=[f'assets/A/terrain/worn/{i}.png' for i in range(1,16)]
        assets.append(a)
    for p in sorted((ROOT/'library').glob('*/asset.json')):
        a=json.loads(p.read_text(encoding='utf-8-sig'))
        a['style']='A'
        a['editable']=sorted(set(a.get('editable',[])+[q.relative_to(ROOT).as_posix() for q in (p.parent/'source').rglob('*') if q.is_file() and q.suffix in ['.png','.json']]))
        if a['id']=='herbalist':
            rel='library/herbalist/'
            a.update(walkSheet=rel+'walk-sheet.png',walkDirections=DIRS,walkFrameCount=8,stridePixels=28,facing={d:rel+'facing/'+d+'.png' for d in DIRS},sheet=rel+'sheet.png')
        assets.append(a)
    for a in assets:
        a.update(approval='authorized-for-release',release='released',**rights(),
                 package='downloads/unit-'+a['id']+'.zip',sourcePackage='downloads/editable.zip')
    bycategory=sorted({a['category'] for a in assets})
    scope=json.loads((metadata/'scope.json').read_text(encoding='utf8')) if (metadata/'scope.json').exists() else {}
    planned=sum(scope.get('categories',{}).values())
    clips=[c for a in assets for c in a.get('animations',[])]
    # One canonical image can also be listed as a stage/variant. Count unique paths.
    variants={v for a in assets for v in a.get('variants',[]) if isinstance(v,str) and v!=a['image']}
    ready_maps=json.loads((metadata/'regions.json').read_text(encoding='utf8'))['maps']
    stats=dict(planned=planned,produced=len(assets),approved=sum(a['approval']=='authorized-for-release' for a in assets),
               animations=len(clips),frames=sum(len(c['frames']) for c in clips),
               transitions=sum(len(a.get('transitions',[])) for a in assets),variants=len(variants),
               completedRegions=sum(m.get('releaseStatus')=='released' for m in ready_maps.values()),playableRegions=len(ready_maps),
               unmade=max(0,planned-len(assets)))
    d=dict(**rights(),assets=assets,stats=stats,
           categoryPackages={k:'downloads/category-'+k+'.zip' for k in bycategory})
    dump(metadata/'library.json',d)
    (metadata/'library.js').write_text('window.FIELD_CATALOG='+json.dumps(d,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
    web = ROOT/'examples'/'web'
    web.mkdir(parents=True,exist_ok=True)
    units = [{k:a[k] for k in ('id','nameKo','nameEn','width','height','image','animations','version','licenseStatus','codeLicense','rightsHolder')} for a in assets]
    (web/'units.js').write_text('window.PixelFoundryUnits='+json.dumps(units,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
    return d
if __name__=='__main__':print(build()['stats'])

