#!/usr/bin/env python3
"""Props on their way to the image model and back to your pixel grid.

  python3 prop_tool.py card OUT.png A.png [B.png ...] [--key magenta|green]            your own pixel pictures on a flat backdrop, 512 x 288 cells, 3x, and OUT.txt: the text that goes with it
              [--world "a cosy riverside village"] [--things "a book box with ...; a crate of ..."] [--style "finished art of the same world (a mill, a bench)"]
  python3 prop_tool.py grid SHEET.png                                                  which pixel grid did the painter really use?
  python3 prop_tool.py sheet SHEET.png OUTDIR --layout CARD.json                       cut the painted answer into props of the size on the card (magenta or green backdrop: it looks by itself)
  python3 prop_tool.py sheet SHEET.png OUTDIR --names "a b c / d e" [--width N]        a sheet drawn without a card: names by row, N = width of the sheet in your pixels
  python3 prop_tool.py over NEW.png OLD.png OUT.png                                    a repainted prop with exactly the outline and frame of the old one
  python3 prop_tool.py trim PICTURE.png OUT.png [--tones 32]                           crop, few clean tones, anchor for the game (reads PICTURE.json)

Needs numpy, Pillow, scipy. The work is done by the kit: flowback.py, props_flow.py, sheets.py.
"""
import argparse, json, os, sys, warnings
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.abspath(os.environ.get('PVKIT') or os.path.join(HERE, '..', 'kit')))
from flowback import native, matte, tones
from props_flow import settle
from sheets import shrink, ungreen, blobs

CW, CH, Z = 512, 288, 3                       # sheets drawn after a card of this size came back on the same grid (13 of 13)
warnings.filterwarnings('ignore', category=RuntimeWarning)
KEY = dict(magenta=(255, 0, 255), green=(0, 255, 0))


def edges(path):
    """how much the brightness jumps from column to column and from row to row"""
    g = np.asarray(Image.open(path).convert('L')).astype(float)
    return [(np.minimum(np.abs(np.diff(g, axis=a)), 60).sum(1 - a), g.shape[a]) for a in (1, 0)]


def strength(E, W, H):
    """0 to 1: how well these edges lie on a grid of W x H cells"""
    return min(abs((e * np.exp(2j * np.pi * (np.arange(len(e)) + 1) * n / s)).sum()) / e.sum() for (e, s), n in zip(E, (W, H)))


def measure(path):
    """(width in cells, strength). Strength above .25: a real grid. Near 0: finer drawing without one grid"""
    E = edges(path)
    best = (0, 0)
    for W in range(160, 681):
        H = W * E[1][1] / E[0][1]
        if abs(H - round(H)) > .02 * H:
            continue
        v = strength(E, W, round(H))
        if v > best[1]:
            best = (W, v)
    return best


def backdrop(path, key='auto'):
    """magenta or green: what lies along the border of the picture"""
    if key != 'auto':
        return key
    a = np.asarray(Image.open(path).convert('RGB')).astype(float)
    b = np.median(np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]), 0)
    d = {k: np.abs(b - v).max() for k, v in KEY.items()}
    k = min(d, key=d.get)
    if d[k] > 90:
        sys.exit('%s: the backdrop is neither magenta nor green but %s. Order it again with a flat backdrop' % (os.path.basename(path), [int(v) for v in b]))
    return k


def words(a, things):
    """the text that has worked (kit/nbprompt.py), with or without a second picture, for a magenta or a green backdrop"""
    from nbprompt import text
    t = text(a.world or 'the things of a cosy place', things, CW, a.style)
    for x, y in [('#FF00FF', '#00FF00'), ('No pink or magenta except where named', 'No bright green except where named')] if a.key == 'green' else []:
        if x not in t:
            sys.exit('kit/nbprompt.py has changed, look at words() in prop_tool.py: ' + x)
        t = t.replace(x, y)
    return t


def card(a):
    im = Image.new('RGBA', (CW, CH), KEY[a.key] + (255,))
    lay, x, y, row = [], 16, 16, 0
    for f in a.pictures:
        p = Image.open(f).convert('RGBA')
        p = p.crop(p.getbbox())
        if x + p.width + 16 > CW:
            x, y, row = 16, y + row + 16, 0
        if y + p.height + 16 > CH:
            sys.exit('too many pictures for one card')
        im.alpha_composite(p, (x, y))
        lay.append(dict(name=os.path.splitext(os.path.basename(f))[0], at=[x, y], w=p.width, h=p.height))
        x, row = x + p.width + 32, max(row, p.height)
    im.convert('RGB').resize((CW * Z, CH * Z), Image.NEAREST).save(a.out)
    json.dump(lay, open(os.path.splitext(a.out)[0] + '.json', 'w'), indent=1)
    print(a.out, '%d x %d' % (CW * Z, CH * Z), [(p['name'], p['at'], p['w'], p['h']) for p in lay])
    rows = {}
    for p in lay:
        rows.setdefault(p['at'][1], []).append(p['name'].replace('_', ' '))
    order = '; '.join('row %d: %s' % (i + 1, ', '.join(r)) for i, r in enumerate(rows.values()))
    b = os.path.splitext(a.out)[0] + '.txt'
    open(b, 'w').write(words(a, a.things or order))
    print('order on the card:', order)
    print('text: %s%s. Order it 16:9, 2K' % (b, '' if a.things else '  (--things is missing: name every thing with its materials and small parts, that decides the quality)'))


def put(c, name, out, n, extra):
    ys, xs = np.where(c[..., 3] > 0)
    c = c[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    c, k = tones(settle(c).astype(float), n)
    c[c[..., 3] == 0] = 0
    h, w = c.shape[:2]
    foot = np.where(c[-3:, :, 3].any(0))[0]
    e = dict(file=name + '.png', w=w, h=h, ax=int(round(foot.mean())), ay=h - 2, tones=k, **extra)
    Image.fromarray(c, 'RGBA').save(os.path.join(out, name + '.png'))
    print('  %-18s %3d x %3d  tones %d  %s' % (name, w, h, k, extra or ''))
    return e


def sheet(a):
    os.makedirs(a.out, exist_ok=True)
    a.key = backdrop(a.sheet, a.key)
    sw, sh = Image.open(a.sheet).size
    if a.layout and not a.width and abs(CW * sh / sw - CH) < 7:           # the answer to a card. Some tools give 2752 x 1536 for 16:9, a little wider than the card: width and height get their own scale
        G, W, H = CW, CW, CH
        v = strength(edges(a.sheet), W, H)
        print('grid of the card %d x %d, strength %.2f' % (W, H, v))
    else:
        G, v = measure(a.sheet)
        print('painted grid %d x %d, strength %.2f' % (G, round(G * sh / sw), v))
        W = a.width or (CW if a.layout else G if v > .25 else 320)
        H = round(W * sh / sw)
    if v > .25 and W == G and a.lim == 40:                                # the painter's pixels are the pixels of the card: read the middle of every cell, nothing is mixed
        q = native(a.sheet, W, H)
        q = matte(q) if a.key == 'magenta' else ungreen(q)
        how = 'read 1:1'
    else:                                                                 # finer or different: every cell takes the mean of its opaque part, dark lines keep some weight
        q = shrink(a.sheet, W, H, key=a.key, lim=a.lim)
        how = 'brought down'
    print('%s to %d x %d' % (how, W, H))
    J = {}
    if a.layout:
        m = q[..., 3] > 0
        lb, k = ndi.label(ndi.binary_dilation(m, np.ones((3, 3))), np.ones((3, 3)))
        lay = json.load(open(a.layout))
        own = {}
        for i, s in enumerate(ndi.find_objects(lb)):                      # every piece goes to the prop whose frame it lies in
            y, x = (s[0].start + s[0].stop) / 2, (s[1].start + s[1].stop) / 2
            d = [max(p['at'][0] - x, x - p['at'][0] - p['w'], 0) + max(p['at'][1] - y, y - p['at'][1] - p['h'], 0) for p in lay]
            if min(d) < 12:
                own.setdefault(int(np.argmin(d)), []).append(i + 1)
        for j, p in enumerate(lay):
            if j not in own:
                print('  MISSING', p['name'])
                continue
            w = np.isin(lb, own[j]) & m
            ys, xs = np.where(w)
            J[p['name']] = put(np.where(w[..., None], q, 0), p['name'], a.out, a.tones, dict(moved=[int(xs.min() - p['at'][0]), int(ys.min() - p['at'][1])], card=[p['w'], p['h']]))
    else:
        m, lb, R = blobs(q, a.gap)
        N = [r.split() for r in a.names.split('/')]
        print('found', [len(r) for r in R], 'wanted', [len(r) for r in N])
        if [len(r) for r in R] != [len(r) for r in N]:
            sys.exit('rows do not match: change --gap (small gap = more pieces) or the names')
        for r, ns in zip(R, N):
            for b, n in zip(r, ns):
                J[n] = put(np.where((m & (lb == b[0]))[..., None], q, 0), n, a.out, a.tones, {})
    json.dump(J, open(os.path.join(a.out, 'props.json'), 'w'), indent=1)


def over(a):
    old, new = (np.asarray(Image.open(f).convert('RGBA')).astype(float) for f in (a.old, a.new))
    m = old[..., 3] > 0
    h, w = m.shape
    big = np.zeros((h + 2 * new.shape[0], w + 2 * new.shape[1], 4))
    ys, xs = np.where(m)
    n = new[..., 3] > 0
    ny, nx = np.where(n)
    best = (-1, 0, 0)
    for dy in range(-6, 7):
        for dx in range(-6, 7):
            oy, ox = ys.min() - ny.min() + dy, xs.min() - nx.min() + dx
            y, x = ny + oy, nx + ox
            k = (y >= 0) & (y < h) & (x >= 0) & (x < w)
            best = max(best, (m[y[k], x[k]].sum(), oy, ox))
    v, oy, ox = best
    fit = v / (m.sum() + n.sum() - v)
    c, g = np.zeros((h, w, 3)), np.zeros((h, w), bool)
    y, x = ny + oy, nx + ox
    k = (y >= 0) & (y < h) & (x >= 0) & (x < w)
    c[y[k], x[k]], g[y[k], x[k]] = new[ny[k], nx[k], :3], True
    i = ndi.distance_transform_edt(~g, return_distances=False, return_indices=True)
    c, t = tones(np.dstack([c[i[0], i[1]], m * 255.]), 40)
    c[c[..., 3] == 0] = 0
    Image.fromarray(c, 'RGBA').save(a.out)
    print('fit %.2f (0.90 or more is good, below 0.80 the painter changed the shape), tones %d' % (fit, t))


def trim(a):
    im = np.asarray(Image.open(a.picture).convert('RGBA')).astype(float)
    f = os.path.splitext(a.picture)[0] + '.json'
    an = json.load(open(f))['anchor'] if os.path.exists(f) else None
    ys, xs = np.where(im[..., 3] > 0)
    x0, y0 = int(xs.min()), int(ys.min())
    c, n = tones(settle(im).astype(float), a.tones)
    c[c[..., 3] == 0] = 0
    c = c[y0:ys.max() + 1, x0:xs.max() + 1]
    h, w = c.shape[:2]
    Image.fromarray(c, 'RGBA').save(a.out)
    ax, ay = (round(an[0]) - x0, round(an[1]) - y0) if an else (w // 2, h - 2)
    e = dict(file=os.path.basename(a.out), w=w, h=h, ax=ax, ay=ay)
    json.dump(e, open(os.path.splitext(a.out)[0] + '.json', 'w'))
    print(json.dumps(e), 'tones', n)


if __name__ == '__main__':
    P = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    S = P.add_subparsers(dest='do', required=True)
    p = S.add_parser('card'); p.add_argument('out'); p.add_argument('pictures', nargs='+'); p.add_argument('--key', default='magenta', choices=KEY)
    p.add_argument('--world', default='', help='in English: where these things belong'); p.add_argument('--things', default='', help='in English: every thing with its materials and small parts, row by row')
    p.add_argument('--style', default='', help='in English: what the second picture shows, a piece of your own finished art')
    p = S.add_parser('grid'); p.add_argument('sheet')
    p = S.add_parser('sheet'); p.add_argument('sheet'); p.add_argument('out'); p.add_argument('--layout'); p.add_argument('--names', default=''); p.add_argument('--width', type=int)
    p.add_argument('--key', default='auto', choices=['auto', *KEY]); p.add_argument('--tones', type=int, default=26); p.add_argument('--gap', type=int, default=2)
    p.add_argument('--lim', type=float, default=40, help='125: a prop with real green on green (or pink on magenta) keeps it')
    p = S.add_parser('over'); p.add_argument('new'); p.add_argument('old'); p.add_argument('out')
    p = S.add_parser('trim'); p.add_argument('picture'); p.add_argument('out'); p.add_argument('--tones', type=int, default=32)
    a = P.parse_args()
    if a.do == 'grid':
        print('%s: %d cells wide, strength %.2f' % ((os.path.basename(a.sheet),) + measure(a.sheet)))
    else:
        dict(card=card, sheet=sheet, over=over, trim=trim)[a.do](a)
