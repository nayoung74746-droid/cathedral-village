"""gif.py - single pictures become one film with one palette, or one picture is cut and enlarged. Every square stays a square.

  python3 gif.py FRAMES_DIR film.gif [--fps 12] [--zoom 2] [--box x,y,w,h] [--colours 256]      also film.webp (no loss, all colours)
  python3 gif.py photo.png photo.png --zoom 3 --box 100,40,320,180
"""
import argparse, glob, os
from PIL import Image

ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
ap.add_argument('src'); ap.add_argument('out'); ap.add_argument('--fps', type=float, default=12); ap.add_argument('--zoom', type=int, default=1)
ap.add_argument('--box', default='', help='x,y,w,h'); ap.add_argument('--colours', type=int, default=256)
A = ap.parse_args()
F = [Image.open(f).convert('RGB') for f in (sorted(glob.glob(os.path.join(A.src, '*.png'))) if os.path.isdir(A.src) else [A.src])]
if A.box:
    x, y, w, h = map(int, A.box.split(','))
    F = [f.crop((x, y, x + w, y + h)) for f in F]
big = lambda f: f.resize((f.width * A.zoom, f.height * A.zoom), Image.NEAREST) if A.zoom > 1 else f
if len(F) == 1:
    big(F[0]).save(A.out)
elif A.out.endswith('.webp'):
    big(F[0]).save(A.out, save_all=True, append_images=[big(f) for f in F[1:]], duration=round(1000 / A.fps), loop=0, lossless=True, quality=60, method=4)
else:
    step = max(1, len(F) // 8)                                  # one palette for the whole film, taken from up to nine of its pictures: nothing flickers
    look = Image.new('RGB', (F[0].width, F[0].height * len(F[::step])))
    for i, f in enumerate(F[::step]):
        look.paste(f, (0, i * f.height))
    pal = look.quantize(A.colours, Image.Quantize.MEDIANCUT, dither=0)
    P = [big(f).quantize(palette=pal, dither=0) for f in F]
    P[0].save(A.out, save_all=True, append_images=P[1:], duration=round(1000 / A.fps), loop=0, optimize=False)
print(A.out, len(F), 'pictures', '%d x %d' % big(F[0]).size, round(os.path.getsize(A.out) / 1024), 'KB')
