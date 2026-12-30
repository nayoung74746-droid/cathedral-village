#!/usr/bin/env python3
"""Is a whole sheet of a pet fit for the game? Counts what the eye misses in 170 small drawings. It does not judge beauty: look at the sheet at 4x yourself.

  python3 check_pet_sheet.py cat.png dog.png --cell 40 --loops 0-7,8-15,16-23,24-31,32-39 [--hops 24-31]

--cell   width and height of one field; the fields lie in rows, as many as the sheet is wide, numbered from 0
--loops  fields that are played one after the other on the ground (walks). Without it only the single drawings are checked
--hops   loops in which the animal leaves the ground: here the lowest row MUST change

FAIL  half-clear pixels; a drawing cut off by the edge of its field (a pixel there that is not the outline); loose crumbs
WARN  the head never moves in a walk; the feet leave the ground; three equal drawings in a row; a hop that slides over the ground; the animal grows and shrinks;
      sheets given together that do not have the same outline colour
Exit code 0 = no FAIL. The colour that is most often on the rim counts as the outline.
"""
import argparse, sys
from collections import Counter
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROUND = np.ones((3, 3))


def spans(text):
    """'0-7,8-15' -> [[0..7], [8..15]]"""
    out = []
    for part in filter(None, (text or '').split(',')):
        a, _, b = part.partition('-')
        out.append(list(range(int(a), int(b or a) + 1)))
    return out


def fields(a, cell):
    h, w = a.shape[0] // cell, a.shape[1] // cell
    return {r * w + c: a[r * cell:(r + 1) * cell, c * cell:(c + 1) * cell] for r in range(h) for c in range(w)
            if a[r * cell:(r + 1) * cell, c * cell:(c + 1) * cell, 3].any()}


def look(path, cell, loops, hops):
    a = np.asarray(Image.open(path).convert('RGBA'))
    if a.shape[0] % cell or a.shape[1] % cell:
        return None, [('FAIL', 'the sheet is %d x %d, that is no multiple of %d' % (a.shape[1], a.shape[0], cell))]
    F, on, out = fields(a, cell), a[..., 3] > 0, []
    say = lambda good, bad, text: out.append(('ok  ' if good else bad, text))
    if not F:
        return None, [('FAIL', 'empty sheet')]
    half = int((on & (a[..., 3] < 255)).sum())
    say(not half, 'FAIL', '%d half-clear pixels' % half)
    say(True, '', '%d drawings, %d tones' % (len(F), len(np.unique(a[on][:, :3], axis=0))))
    rim = Counter()
    for f in F.values():
        m = f[..., 3] > 0
        rim.update(map(tuple, f[m & ~ndi.binary_erosion(m)][:, :3].tolist()))
    line, n = rim.most_common(1)[0]
    say(n > .85 * sum(rim.values()), 'WARN', 'outline %s on %.0f %% of the rim' % (line, 100 * n / sum(rim.values())))
    cut, crumbs = [], []
    for i, f in F.items():
        edge = np.concatenate([f[0], f[-1], f[:, 0], f[:, -1]])
        if any(p[3] and tuple(p[:3].tolist()) != line for p in edge):
            cut.append(i)
        label, k = ndi.label(f[..., 3] > 0, ROUND)
        if k > 1 and (ndi.sum(label > 0, label, range(1, k + 1)) < 4).any():
            crumbs.append(i)
    say(not cut, 'FAIL', 'cut off by the edge of the field: %s' % (cut or 'none'))
    say(not crumbs, 'FAIL', 'loose crumbs: %s' % (crumbs or 'none'))
    rows = lambda i: np.where((F[i][..., 3] > 0).any(1))[0]
    for loop in loops:
        gone = [i for i in loop if i not in F]
        name = '%d-%d' % (loop[0], loop[-1])
        if gone:
            say(False, 'FAIL', '%s: no drawing in %s' % (name, gone)); continue
        top, low = [int(rows(i)[0]) for i in loop], [int(rows(i)[-1]) for i in loop]
        area = [int((F[i][..., 3] > 0).sum()) for i in loop]
        same = most = 0
        for p, q in zip(loop, loop[1:]):
            same = same + 1 if np.array_equal(F[p], F[q]) else 0
            most = max(most, same)
        say(most < 2, 'WARN', '%s: at most %d equal drawings in a row' % (name, most + 1))
        if loop in hops:
            say(max(low) - min(low) >= 2, 'WARN', '%s: hop, lowest row %s' % (name, low))
        else:
            say(max(low) - min(low) <= 2, 'WARN', '%s: lowest row %s' % (name, low))
            say(max(top) > min(top), 'WARN', '%s: highest row %s%s' % (name, top, '' if max(top) > min(top) else ', the head is nailed down'))
            say(max(area) - min(area) <= .12 * np.mean(area), 'WARN', '%s: size changes by %.0f %%' % (name, 100 * (max(area) - min(area)) / np.mean(area)))
    return line, out


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('sheets', nargs='+'); p.add_argument('--cell', type=int, required=True); p.add_argument('--loops', default=''); p.add_argument('--hops', default='')
    a = p.parse_args()
    loops, hops, lines, failed = spans(a.loops), spans(a.hops), {}, False
    loops += [h for h in hops if h not in loops]
    for s in a.sheets:
        line, out = look(s, a.cell, loops, hops)
        lines[s] = line; failed |= any(k == 'FAIL' for k, _ in out)
        print(s); print('\n'.join('  %s %s' % o for o in out))
    if len(set(filter(None, lines.values()))) > 1:
        print('WARN the outlines differ: ' + ', '.join('%s %s' % (k, v) for k, v in lines.items()))
    sys.exit(1 if failed else 0)
