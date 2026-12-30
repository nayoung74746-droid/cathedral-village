"""Shows the finished things with their names.      python3 _kit/tools/library.py OUT.png [ZOOM] [name,name,...]

LIB=own python3 _kit/tools/library.py OUT.png      the painted things of a scene (a folder with painted.json) instead of the library
"""
import json, os, sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
if len(sys.argv) < 2:
    sys.exit(__doc__)
lib = os.environ.get('LIB') or os.path.join(HERE, '..', 'library')
J = json.load(open(next(p for p in (os.path.join(lib, 'library.json'), os.path.join(lib, 'painted.json')) if os.path.exists(p)), encoding='utf8'))
Z = int(sys.argv[2]) if len(sys.argv) > 2 else 2
names = sys.argv[3].split(',') if len(sys.argv) > 3 else sorted(J)
im = {n: Image.open(os.path.join(lib, J[n]['file'])).convert('RGBA') for n in names}
names.sort(key=lambda n: -im[n].height)
W, x, y, row, at = max(480, max(i.width for i in im.values()) + 20), 8, 8, 0, []
for n in names:                                                         # tall ones first; a cell is wide enough for the name below it
    w = max(im[n].width, len(n) * 6 // Z + 2)
    if x + w > W - 8:
        x, y, row = 8, y + row + 22 // Z + 8, 0
    at.append((n, x + (w - im[n].width) // 2, y, x))
    x, row = x + w + 10, max(row, im[n].height)
o = Image.new('RGBA', (W, y + row + 22 // Z + 8), (150, 168, 140, 255))
base = {}
for n, a, b, _ in at:
    base[b] = max(base.get(b, 0), im[n].height)
for n, a, b, _ in at:                                                   # all of a row stand on one line
    o.alpha_composite(im[n], (a, b + base[b] - im[n].height))
o = o.resize((o.width * Z, o.height * Z), Image.NEAREST).convert('RGB')
d = ImageDraw.Draw(o)
for n, a, b, l in at:
    d.text((l * Z, (b + base[b]) * Z + 4), n, fill=(40, 34, 48))
o.save(sys.argv[1], optimize=True)
print(sys.argv[1], '%d things, %d x %d' % (len(names), *o.size))
