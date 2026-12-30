#!/usr/bin/env python3
"""From the cut-out drawings of one pet to its sheet. In between every drawing is a block of letters, one letter = one pixel, so it can be mended by hand.

  python3 pet_sheet.py letters FOLDER [MORE FOLDERS] --out corgi.txt [--outline 421e2c] [--tones 12]
        all drawings (*.png) get the same few tones and one closed outline. Give all folders of one animal together, or it changes colour from sheet to sheet
  python3 pet_sheet.py pack corgi.txt PLAN.txt corgi.png [--cell 40] [--columns 10] [--ground 29]
        every field gets a drawing. Prints what does not fit into its field

corgi.txt   first the tones ("tone # 421e2c"), then "@name" and the drawing. "." is empty, "#" is the outline. Change any letter and pack again
PLAN.txt    one field a line:  50 stand_se      51 stand_se low=1      108 leap up=3      60 stand_e dx=1      62 stand_e flip
            up = higher above the ground, low = sunk by so many rows (breathing), dx = to the right, flip = mirrored
--ground    the row on which the lowest pixel of a drawing without "up" lies
"""
import argparse, os, sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from scipy.cluster.vq import kmeans2

LETTERS = 'abcdefghijklmnopqrstuvwxyz'
CROSS = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]])


def lab(rgb):
    """OKLab: how far two tones are apart for the eye"""
    c = np.asarray(rgb, float) / 255
    c = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    m = np.cbrt(c @ np.array([[.4122214708, .2119034982, .0883024619], [.5363325363, .6806995451, .2817188376], [.0514459929, .1073969566, .6299787005]]))
    return m @ np.array([[.2104542553, 1.9779984951, .0259040371], [.7936177850, -2.4285922050, .7827717662], [-.0040720468, .4505937099, -.8086757660]])


def hexa(text):
    text = text.lstrip('#')
    return tuple(int(text[i:i + 2], 16) for i in (0, 2, 4))


def rim(on):
    return on & ~ndi.binary_erosion(on, CROSS)


def letters(a):
    files = [p for f in a.folders for p in sorted(Path(f).glob('*.png'))]
    if not files:
        sys.exit('no pictures in ' + ', '.join(a.folders))
    names = [p.stem for p in files]
    if len(set(names)) < len(names):
        sys.exit('two drawings have the same name: ' + ', '.join(sorted({n for n in names if names.count(n) > 1})))
    D = [np.asarray(Image.open(p).convert('RGBA')) for p in files]
    inside = np.concatenate([d[(d[..., 3] > 127) & ~rim(d[..., 3] > 127)][:, :3] for d in D])
    colours = np.unique(inside, axis=0)
    k = min(a.tones - 1, len(colours))
    mid, own = kmeans2(lab(inside), k, minit='++', seed=4)
    used = [i for i in range(k) if (own == i).any()]
    used.sort(key=lambda i: mid[i][0])                                   # a = the darkest
    rgb = np.array([np.median(inside[own == i], axis=0) for i in used]).astype(int)
    lines = ['tone # %02x%02x%02x' % hexa(a.outline)] + ['tone %s %02x%02x%02x' % (LETTERS[i], *c) for i, c in enumerate(rgb)]
    near = lab(rgb)
    for name, d in zip(names, D):
        on = d[..., 3] > 127
        ys, xs = np.where(on)
        d, on = d[ys.min():ys.max() + 1, xs.min():xs.max() + 1], on[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        i = ((lab(d[..., :3])[:, :, None] - near[None, None]) ** 2).sum(-1).argmin(-1)
        t = np.array(list(LETTERS))[i]
        t[~on] = '.'; t[rim(np.pad(on, 1))[1:-1, 1:-1]] = '#'
        lines += ['@' + name, *(''.join(r) for r in t)]
    Path(a.out).write_text('\n'.join(lines) + '\n', encoding='utf8')
    print('%s: %d drawings, %d tones with the outline' % (a.out, len(D), len(rgb) + 1))


def read(path):
    tone, D, now = {}, {}, None
    for n, line in enumerate(Path(path).read_text(encoding='utf8').splitlines(), 1):
        if line.startswith('tone '):
            _, letter, colour = line.split(); tone[letter] = hexa(colour)
        elif line.startswith('@'):
            now = line[1:].strip(); D[now] = []
        elif line:
            D[now].append(line)
            if set(line) - set(tone) - {'.'}:
                sys.exit('%s, line %d: a letter without a tone: %s' % (path, n, ''.join(sorted(set(line) - set(tone) - {'.'}))))
    for name, rows in D.items():
        if len({len(r) for r in rows}) != 1:
            sys.exit('%s: the rows of @%s are not all of the same length' % (path, name))
    return tone, {k: np.array([list(r) for r in v]) for k, v in D.items()}


def sink(t):
    """one row less, where it is seen least: in the lower half, never the feet"""
    h = len(t); rows = range(h // 2, h - 3)
    if not len(rows):
        return t
    return np.delete(t, min(rows, key=lambda y: (t[y] != t[y + 1]).sum() + (t[y - 1] != t[y + 1]).sum()), 0)


def pack(a):
    tone, D = read(a.letters)
    F, bad = {}, []
    for n, line in enumerate(Path(a.plan).read_text(encoding='utf8').splitlines(), 1):
        w = line.split('//')[0].split()
        if not w:
            continue
        if len(w) < 2 or w[1] not in D:
            sys.exit('%s, line %d: there is no drawing "%s"' % (a.plan, n, ' '.join(w[1:2])))
        opt = dict((o.split('=') + ['1'])[:2] for o in w[2:]); field, t = int(w[0]), D[w[1]]
        if set(opt) - {'up', 'low', 'dx', 'flip'}:
            sys.exit('%s, line %d: only up, low, dx and flip' % (a.plan, n))
        for _ in range(int(opt.get('low', 0))):
            t = sink(t)
        if 'flip' in opt:
            t = t[:, ::-1]
        h, b = t.shape; y = a.ground + 1 - int(opt.get('up', 0)) - h; x = a.cell // 2 - b // 2 + int(opt.get('dx', 0))
        if y < 0 or x < 0 or y + h > a.cell or x + b > a.cell:
            bad.append('field %d, %s: %d x %d does not fit, it needs %d more above, %d left, %d right, %d below' % (field, w[1], b, h, max(0, -y), max(0, -x), max(0, x + b - a.cell), max(0, y + h - a.cell)))
            continue
        c = np.zeros((a.cell, a.cell, 4), 'u1')
        for letter, rgb in tone.items():
            c[y:y + h, x:x + b][t == letter] = (*rgb, 255)
        F[field] = c
    if bad:
        print('\n'.join(bad)); sys.exit('nothing written: a larger --cell, or a lower "up"')
    if not F:
        sys.exit('the plan is empty')
    S = np.zeros(((max(F) // a.columns + 1) * a.cell, a.columns * a.cell, 4), 'u1')
    for i, c in F.items():
        y, x = i // a.columns * a.cell, i % a.columns * a.cell; S[y:y + a.cell, x:x + a.cell] = c
    Image.fromarray(S).save(a.sheet)
    print('%s: %d x %d, %d fields, %d of %d drawings in use' % (a.sheet, S.shape[1], S.shape[0], len(F), len({l.split()[1] for l in Path(a.plan).read_text(encoding='utf8').splitlines() if len(l.split('//')[0].split()) > 1}), len(D)))


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); s = p.add_subparsers(dest='do', required=True)
    q = s.add_parser('letters'); q.add_argument('folders', nargs='+'); q.add_argument('--out', required=True); q.add_argument('--outline', default='421e2c'); q.add_argument('--tones', type=int, default=12)
    q = s.add_parser('pack'); q.add_argument('letters'); q.add_argument('plan'); q.add_argument('sheet'); q.add_argument('--cell', type=int, default=40); q.add_argument('--columns', type=int, default=10); q.add_argument('--ground', type=int, default=29)
    a = p.parse_args()
    if a.do == 'letters' and not 3 <= a.tones <= 27:
        sys.exit('--tones 3 to 27')
    (letters if a.do == 'letters' else pack)(a)
