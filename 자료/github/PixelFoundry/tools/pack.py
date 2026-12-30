"""Build independent unit, category, editable and complete field library archives."""
from pathlib import Path
import json
from PIL import Image
from catalog import ROOT
from export import build as export_pilot, bundle, relative, save_json
from library import build as make_catalog
from regions import build as make_maps
from build_portable import build as make_portable
from release_info import rights

def paths_for(a):
    p=Path(a['image'])
    if p.parts[0]=='library':
        files=relative((ROOT/p.parent).rglob('*'))
    else:
        files=relative((ROOT/p.parent).rglob('*'))
        files+=relative((ROOT/'source/editable/A'/a['kind']).rglob('*'))
        files+=['source/palettes/A.png','source/palettes/A.json',a['draft']]
    package_files={p for p in files if Path(p).suffix in {'.png','.gif','.json','.gdshader','.frag'}}
    if a['id'] in ('oak','river-willow'):
        package_files.add('tools/foliage.py')
    elif any(c.get('rig','').endswith('/source/wind-rig.json') for c in a['animations']):
        package_files.add('tools/branch_wind.py')
    if a['id']=='village-cat':
        package_files.update(('tools/cat_walk.py','tools/animate.py'))
    if a.get('motionSource','').endswith('/source/aquatic-motion.json'):
        package_files.add('tools/aquatic_motion.py')
    return package_files

def main_atlas(entries):
    path=ROOT/'atlases'
    sheets=[];placements={};size=1024
    sheet=Image.new('RGBA',(size,size));x=y=2;row=0
    # Tallest cels first so a new row rarely leaves a tall blank band.
    for a in sorted(entries,key=lambda a:(-a['height'],-a['width'],a['id'])):
        im=Image.open(ROOT/a['image']).convert('RGBA');w,h=im.size
        if x+w+2>size:x=2;y+=row+4;row=0
        if y+h+2>size:
            sheets.append(sheet);sheet=Image.new('RGBA',(size,size));x=y=2;row=0
        sheet.paste(im,(x,y))
        placements[a['id']]=dict(page=len(sheets),x=x,y=y,w=w,h=h,pivot=a['pivot'])
        x+=w+4;row=max(row,h)
    sheets.append(sheet)
    names=[]
    for i,im in enumerate(sheets):
        name=f'field-{i}.png';im.save(path/name);names.append(name)
    save_json(path/'field.json',dict(pages=names,size=[size,size],frames=placements))

def build():
    make_maps();export_pilot();data=make_catalog();items=data['assets'];main_atlas(items)
    make_portable(ROOT)
    downloads=ROOT/'downloads';combined=set();sources=set();grouped={}
    packs={}
    for a in items:
        files=paths_for(a)
        meta={k:v for k,v in a.items() if k not in ('package','sourcePackage','master')}
        packs[a['id']]=files
        bundle(ROOT/a['package'],files,meta)
        combined|=files
        grouped.setdefault(a['category'],[]).append(a)
        sources.update(f for f in files if '/source/' in f or f.startswith('source/'))
    for category,members in grouped.items():
        files=set().union(*(packs[a['id']] for a in members))
        bundle(ROOT/data['categoryPackages'][category],files,dict(category=category,assets=members))
    helpers=set(relative((ROOT/'tools').glob('*.py')))
    # Include native cels that act as both base images and editable sources.
    full_sources=sources|helpers|set(relative((ROOT/'source'/'palettes').glob('*')))
    for a in items:
        full_sources.update(a.get('editable',[]))
        full_sources.add(a['image'])
        if a['image'].startswith('library/') and any(c['name']=='wind' and (a['id']=='river-willow' or c.get('rig')) for c in a['animations']):
            full_sources.add((Path(a['image']).parent/'asset.json').as_posix())
    bundle(downloads/'editable.zip',full_sources,{'assets':[{'id':a['id'],'image':a['image'],'editable':a['editable']} for a in items]})
    gallery_fields={'master','package','sourcePackage','draft'}
    runtime_assets=[{k:v for k,v in item.items() if k not in gallery_fields} for item in items]
    save_json(ROOT/'metadata/game-assets.json',dict(**rights(),assets=runtime_assets))
    common={'metadata/game-assets.json','metadata/regions.json','atlases/field.json',
            'tools/recompose.py','tools/foliage.py','tools/branch_wind.py',
            'tools/cat_walk.py','tools/animate.py','tools/aquatic_motion.py'}
    common.update(relative((ROOT/'atlases').glob('field-*.png')))
    for dirname in ('assets','library','world','portable','source/editable','source/palettes',
                    'examples/web','examples/tiled','examples/unity','examples/gamemaker'):
        common.update(p for p in relative((ROOT/dirname).rglob('*'))
                      if Path(p).suffix in {'.png','.gif','.json','.tmj','.tsj','.cs','.gml','.html','.js','.gdshader','.frag'})
    bundle(downloads/'assets.zip',common)
if __name__=='__main__':build()

