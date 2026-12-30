"""Pack native textures, palettes, editable cels and portable engine metadata."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from collections import Counter
import json
from PIL import Image
from catalog import build as catalog, ROOT
from release_info import PACKAGE_DOCUMENTS, rights

def save_json(path,data):
    path.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n',encoding='utf8')

def relative(paths):
    return [p.relative_to(ROOT).as_posix() for p in paths if p.is_file()]

def bundle(path,files,meta=None):
    def entry(name):
        info=ZipInfo(name,(2000,1,1,0,0,0))
        info.compress_type=ZIP_DEFLATED
        return info
    with ZipFile(path,'w',ZIP_DEFLATED,compresslevel=6) as archive:
        for item in sorted(set(files).union(PACKAGE_DOCUMENTS)):
            archive.writestr(entry(item),(ROOT/item).read_bytes())
        if meta is not None:
            selection = {**meta, **rights()}
            archive.writestr(entry('metadata/selection.json'),json.dumps(selection,ensure_ascii=False,indent=2).encode('utf8'))

def build():
    catalog()
    manifest=json.loads((ROOT/'metadata/manifest.json').read_text(encoding='utf8'))
    entries=manifest['assets']
    palette_dir=ROOT/'source'/'palettes';palette_dir.mkdir(parents=True,exist_ok=True)
    atlas_dir=ROOT/'atlases';atlas_dir.mkdir(exist_ok=True)
    atlas=Image.new('RGBA',(512,512)); layout={}
    for j,style in enumerate('ABC'):
        colors=Counter()
        x=2;y=j*166+2
        for asset in (a for a in entries if a['style']==style):
            im=Image.open(ROOT/asset['image']).convert('RGBA')
            atlas.paste(im,(x,y))
            layout[asset['id']]={'x':x,'y':y,'w':im.width,'h':im.height,'pivot':asset['pivot']}
            colors.update(rgba[:3] for rgba in im.getdata() if rgba[3])
            x+=im.width+3
        values=[c for c,n in colors.most_common()]
        palette=Image.new('RGBA',(16,(len(values)+15)//16))
        for i,c in enumerate(values):palette.putpixel((i%16,i//16),(*c,255))
        palette.save(palette_dir/(style+'.png'))
        save_json(palette_dir/(style+'.json'),['#%02x%02x%02x'%rgb for rgb in values])
    atlas.save(atlas_dir/'pilot.png')
    save_json(atlas_dir/'pilot.json',{'image':'pilot.png','size':[512,512],'frames':layout})
    dest=ROOT/'downloads';dest.mkdir(exist_ok=True)
    reusable=set()
    for a in entries:
        files=relative((ROOT/'assets'/a['style']/a['kind']).rglob('*'))
        files+=relative((ROOT/'source/editable'/a['style']/a['kind']).rglob('*'))
        files+=relative((palette_dir).glob(a['style']+'.*'))
        files+=[a['draft']]
        # Include the actual editable layers and the helper that rebuilds each animated cel.
        if a['animations']:files+=['tools/animate.py']
        if a['kind']=='tree' and any(c['name']=='wind' for c in a['animations']):
            files+=['tools/foliage.py']
        if a['kind']=='cat':
            files.append('tools/cat_walk.py')
        reusable.update(files)
        subset={k:v for k,v in a.items() if k not in ('package','master')}
        bundle(dest/(a['style']+'-'+a['kind']+'.zip'),files,subset)
    reusable.update(relative((ROOT/'atlases').glob('*')))
    reusable.update(relative((ROOT/'assets').rglob('*')))
    reusable.update(relative((ROOT/'source').rglob('*')))
    reusable.update(relative((ROOT/'tools').glob('*.py')))
    reusable.update(relative((ROOT/'metadata').glob('*.json')))
    reusable.update(relative((ROOT/'review').rglob('*.png')))
    bundle(dest/'assets.zip',reusable)

if __name__=='__main__':build()

