#!/usr/bin/env python3
"""A small animal or a small moving thing as frames that close their loop.

  python3 starter_animal.py order OUT.txt --animal "little red crab" --poses "standing, claws low / left legs up / right legs up / both claws raised high" [--stand]
              [--look "round shell with pale speckles, two stalked eyes"] [--view "seen from the front and slightly above"] [--picture MY_CRAB.png] [--key green]
        the text for the image model, one row of poses. --picture: your own drawing or 3D picture of the animal, saved large as OUT.png = first picture
  python3 starter_animal.py cells SHEET.png OUTDIR NAME --row 0 --width 212 [--order 0,1,2,3,4,5] [--fps 11] [--stand] [--pin e8962e]
        every pose is drawn on the sheet: cut out, laid over each other, one shared set of tones
  python3 starter_animal.py bend PICTURE.png OUTDIR NAME --head left [--frames 16] [--amp 4] [--wave 1.0] [--fps 12]
        one clean picture of a swimmer (clear background): the body bends by whole pixels, more and more towards the tail

--width = width of the whole sheet in your pixels: it sets the size of the animal. --stand: feet stay on one row (cat, penguin, crab).
--pin = colour of a part that never changes its shape (beak, nose, eye): the frames are laid over each other there. Needed for birds: wings hide too much of the body.
Writes NAME_0.png ... (all the same size), NAME_strip.png, NAME.gif (4x, only for looking) and NAME.json (frames, order, fps, anchor).
Good for animals up to about 100 px. A big animal needs a body with a backbone: see references/animals.md.
"""
import argparse, json, os, sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import prop_tool as T                                                      # finds the kit
from flowback import lab, tones
from props_flow import settle
import check_sprite


def order(a):
    """wording that has worked for crab, penguin, manta, turtle and gull"""
    P = [p.strip() for p in a.poses.split('/') if p.strip()]
    if not a.animal or not P:
        sys.exit('needs --animal "..." and --poses "first / second / ..."')
    b = os.path.splitext(a.sheet)[0]
    n, first = 2 if a.picture else 1, 'this' if a.picture else 'a'
    if a.picture:
        im = Image.open(a.picture).convert('RGBA'); im = im.crop(im.getbbox())
        z = max(1, min(1300 // im.width, 760 // im.height)); im = im.resize((im.width * z, im.height * z), Image.NEAREST)
        o = Image.new('RGBA', (1600, 900), (60, 140, 150, 255)); o.alpha_composite(im, ((1600 - im.width) // 2, (900 - im.height) // 2)); o.convert('RGB').save(b + '.png')
    t = ('Image 1 shows a %s of the same game world. ' % a.animal if a.picture else '') + (
        'Image %d shows finished art of the same world, only for the finish: every surface there is carefully drawn by hand with a lit side, a middle and a shade side. Masterpiece of hand-drawn pixel art, '
        'clean crisp square pixels of one size, thin deep-plum or deep-navy outline (never pure black), light from the upper left. ' % n)
    if len(P) > 1:
        t += 'Draw %s %s %d times in one row, all the same animal, same size, same direction%s, %s: ' % (first, a.animal, len(P), ', feet on one line' if a.stand else '', a.view) + '; '.join('%d) %s' % (i + 1, p) for i, p in enumerate(P)) + '.'
    else:
        t += 'Draw %s %s once, alone, large in the picture, %s: %s.' % (first, a.animal, a.view, P[0])
    c = ('green (#00FF00)', 'No green in the animal.') if a.key == 'green' else ('magenta (#FF00FF)', '')
    t += (' ' + a.look.strip().rstrip('.') + '.' if a.look else '') + ' The background is one flat pure %s, nothing else: no water, no shadow, no glow, no text, no frame, no grid lines, wide empty space between the drawings, nothing touches the edge. %s' % c
    open(b + '.txt', 'w').write(t.strip())
    print('text: %s.txt. Pictures in this order: %s. Order it 16:9, 2K, two versions' % (b, (b + '.png, ' if a.picture else '') + 'a piece of your own finished art'))


def box(c):
    ys, xs = np.where(c[..., 3] > 0)
    return c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def shift_to(a, b, r=9):
    """how far b must move so that most pixels keep the colour they have in a: the body lies still, wings and legs may differ"""
    La, Lb, best = lab(a[..., :3]), lab(b[..., :3]), (-1, 0, 0)
    ma, mb = a[..., 3] > 0, b[..., 3] > 0
    H, W = ma.shape
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            s = np.s_[max(0, dy):H + min(0, dy), max(0, dx):W + min(0, dx)]
            q = np.s_[max(0, -dy):H - max(0, dy), max(0, -dx):W - max(0, dx)]
            v = (ma[s] & mb[q] & (np.abs(La[s] - Lb[q]).sum(-1) < .06)).sum() - .01 * (abs(dx) + abs(dy))
            best = max(best, (v, dy, dx))
    return best[1:]


def pin(c, colour):
    """middle of the largest spot of this colour"""
    k = lab(np.array([[int(colour.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)]], float))[0]
    m = (c[..., 3] > 0) & (np.sqrt(((lab(c[..., :3]) - k) ** 2).sum(-1)) < .10)
    lb, n = T.ndi.label(m, np.ones((3, 3)))
    if not n:
        sys.exit('colour %s is not on every frame' % colour)
    ys, xs = np.where(lb == 1 + np.argmax(T.ndi.sum(m, lb, range(1, n + 1))))
    return int(np.rint(np.median(ys))), int(np.rint(np.median(xs)))


def cells(a):
    a.key = T.backdrop(a.sheet, a.key)
    G, v = T.measure(a.sheet)
    print('painted grid %d wide, strength %.2f, sheet brought to %d wide' % (G, v, a.width))
    sw, sh = Image.open(a.sheet).size
    q = T.shrink(a.sheet, a.width, round(a.width * sh / sw), key=a.key, lim=a.lim)
    m, lb, R = T.blobs(q, a.gap)
    print('pieces in the rows:', [len(r) for r in R], 'on', a.key)
    if a.row >= len(R) or len(R[a.row]) < 2:
        sys.exit('row %d has not two drawings or more: --gap 1 cuts more pieces, --gap 4 fewer, --row counts from 0' % a.row)
    F = [box(np.where((m & (lb == b[0]))[..., None], q, 0)) for b in R[a.row]]
    h, w = max(f.shape[0] for f in F) + 24, max(f.shape[1] for f in F) + 24
    P = []
    if a.pin:
        k = [pin(f, a.pin) for f in F]
        up, left = max(y for y, x in k) + 2, max(x for y, x in k) + 2
        h, w = up + max(f.shape[0] - y for f, (y, x) in zip(F, k)) + 2, left + max(f.shape[1] - x for f, (y, x) in zip(F, k)) + 2
        for f, (y, x) in zip(F, k):
            c = np.zeros((h, w, 4))
            c[up - y:up - y + f.shape[0], left - x:left - x + f.shape[1]] = f
            P.append(c)
        return P
    for f in F:                                                           # first guess: middle over middle, or feet on one row
        c = np.zeros((h, w, 4))
        y, x = (h - 2 - f.shape[0] if a.stand else (h - f.shape[0]) // 2), (w - f.shape[1]) // 2
        c[y:y + f.shape[0], x:x + f.shape[1]] = f
        P.append(c)
    for i in range(1, len(P)):
        dy, dx = shift_to(P[0], P[i])
        P[i] = np.roll(P[i], (0 if a.stand else dy, dx), (0, 1))
    return P


def bend(a):
    c = box(np.asarray(Image.open(a.sheet).convert('RGBA')).astype(float))
    if a.head == 'right':
        c = c[:, ::-1]
    h, w = c.shape[:2]
    top = int(np.ceil(a.amp)) + 2
    x = np.arange(w) / (w - 1)
    A = a.amp * np.clip((x - .22) / .78, 0, 1) ** 1.6 + .12 * a.amp * (1 - x)        # the head hardly moves, the tail swings most
    P = []
    for k in range(a.frames):
        d = np.rint(A * np.sin(2 * np.pi * (k / a.frames - x / a.wave))).astype(int)  # whole pixels, column by column: nothing is blurred
        f = np.zeros((h + 2 * top, w + 4, 4))
        for i in range(w):
            f[top + d[i]:top + d[i] + h, i + 2] = c[:, i]
        P.append(f[:, ::-1] if a.head == 'right' else f)
    return P


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('how', choices=('order', 'cells', 'bend')); ap.add_argument('sheet'); ap.add_argument('out', nargs='?'); ap.add_argument('name', nargs='?')
    for k, v in (('animal', ''), ('poses', ''), ('look', ''), ('view', 'seen from the side and slightly from above'), ('picture', '')):
        ap.add_argument('--' + k, default=v)
    ap.add_argument('--row', type=int, default=0); ap.add_argument('--width', type=int, default=320); ap.add_argument('--key', default='auto', choices=['auto', *T.KEY])
    ap.add_argument('--gap', type=int, default=1); ap.add_argument('--lim', type=float, default=40); ap.add_argument('--stand', action='store_true'); ap.add_argument('--pin', default='')
    ap.add_argument('--head', default='left', choices=('left', 'right')); ap.add_argument('--frames', type=int, default=16)
    ap.add_argument('--amp', type=float, default=4); ap.add_argument('--wave', type=float, default=1.0)
    ap.add_argument('--order', default=''); ap.add_argument('--fps', type=float, default=11); ap.add_argument('--tones', type=int, default=30)
    a = ap.parse_args()
    if a.how == 'order':
        order(a); sys.exit()
    if not a.name:
        sys.exit('needs SHEET OUTDIR NAME')
    os.makedirs(a.out, exist_ok=True)
    P = cells(a) if a.how == 'cells' else bend(a)
    un = np.maximum.reduce([p[..., 3] for p in P]) > 0
    ys, xs = np.where(un)
    y0, y1, x0, x1 = max(0, ys.min() - 1), ys.max() + (1 if a.stand else 2), max(0, xs.min() - 1), xs.max() + 2
    P = [p[y0:y1, x0:x1] for p in P]
    h, w = P[0].shape[:2]
    big, n = tones(np.concatenate([settle(p).astype(float) if a.how == 'cells' else p for p in P], 1), a.tones)   # all frames share their tones, else the surface flickers
    big[big[..., 3] == 0] = 0
    F = [big[:, i * w:(i + 1) * w] for i in range(len(P))]
    order = [int(i) for i in a.order.split(',')] if a.order else list(range(len(F)))
    files = []
    for i, f in enumerate(F):
        files.append(os.path.join(a.out, '%s_%d.png' % (a.name, i)))
        Image.fromarray(f, 'RGBA').save(files[-1])
    Image.fromarray(big, 'RGBA').save(os.path.join(a.out, a.name + '_strip.png'))
    g = []
    for i in order:
        c = Image.new('RGBA', (w, h), (104, 148, 176, 255))
        c.alpha_composite(Image.fromarray(F[i], 'RGBA'))
        g.append(c.convert('RGB').resize((w * 4, h * 4), Image.NEAREST))
    g[0].save(os.path.join(a.out, a.name + '.gif'), save_all=True, append_images=g[1:], duration=round(1000 / a.fps), loop=0)
    json.dump(dict(name=a.name, w=w, h=h, frames=len(F), order=order, fps=a.fps, anchor=[w // 2, h - 1 if a.stand else h // 2]), open(os.path.join(a.out, a.name + '.json'), 'w'))
    print('%d frames of %d x %d, %d tones, order %s, %.1f pictures a second' % (len(F), w, h, n, order, a.fps))
    bad = 0
    for k, t in check_sprite.loop([files[i] for i in order], a.stand):
        print('  %s  %s' % (k, t))
        bad += k == 'FAIL'
    sys.exit(1 if bad else 0)
