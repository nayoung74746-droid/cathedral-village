"""Recombine edited material layers of an individual regional prop to a new PNG."""
import argparse
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
def compose(unit,out):
    source=ROOT/'library'/unit/'source'
    options=[['deep.png','material.png','light.png'],['structure.png','surface.png','sunlight.png'],
             ['frame.png','ticking.png','quilt.png'],
             ['rear-top.png','front-elevation.png','fittings.png']]
    names=next((v for v in options if all((source/n).is_file() for n in v)),None)
    if not names:raise ValueError('This unit has its own native tile, pose, or effect exporter.')
    first=Image.open(source/names[0]).convert('RGBA')
    for name in names[1:]: first.alpha_composite(Image.open(source/name).convert('RGBA'))
    first.save(out)
if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('unit',choices=sorted(p.parent.name for p in (ROOT/'library').glob('*/asset.json')))
    parser.add_argument('output',type=Path)
    args=parser.parse_args();compose(args.unit,args.output)

