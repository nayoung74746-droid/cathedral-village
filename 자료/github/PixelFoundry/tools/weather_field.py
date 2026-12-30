"""Compose a spatially staggered rain window from the native particle animation."""
from pathlib import Path
import json,random
from PIL import Image
ROOT=Path(__file__).resolve().parents[1]
def build():
    assets=ROOT/'library/rain-shower'
    data=json.loads((assets/'asset.json').read_text(encoding='utf8'))
    frames=[Image.open(ROOT/path).convert('RGBA') for path in data['animations'][0]['frames']]
    rng=random.Random(71267)
    points=[]
    for _ in range(400):
        x,y=rng.randrange(-20,476),rng.randrange(-24,256)
        if any((x-u)**2+((y-v)*.88)**2<38**2 for u,v,_ in points):continue
        points.append((x,y,rng.randrange(len(frames))))
        if len(points)>=47:break
    out=ROOT/'world/weather';out.mkdir(parents=True,exist_ok=True)
    for i in range(len(frames)):
        window=Image.new('RGBA',(480,256))
        for x,y,phase in points:window.alpha_composite(frames[(i+phase)%len(frames)],(x,y))
        window.save(out/(f'rain-{i}.png'))
if __name__=='__main__':build()

