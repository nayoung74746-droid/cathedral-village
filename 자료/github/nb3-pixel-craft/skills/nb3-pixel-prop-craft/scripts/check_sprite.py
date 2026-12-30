#!/usr/bin/env python3
"""Is this picture fit for a game? Counts what the eye misses. It does not judge beauty: look at the picture at 1x and at 4x yourself.

  python3 check_sprite.py PROP.png [MORE.png ...] [--metres WX WY H] [--tones 48]
  python3 check_sprite.py --loop FRAME_0.png FRAME_1.png ... [--foot [ROWS]]        frames of one animation, in playing order

--foot: it stands, so the lowest row is the same in every frame. A person who walks: --foot 4 --tones 200. A step towards us lies up to 4 rows lower
on the screen, and a dressed figure has the tones of all its layers (one with skin, hair and three garments: 150).

WX, WY = width along X and Y, H = height, in metres: a box is (WX+WY)*22.63 px wide and (WX+WY)*11.31 + H*27.71 px high on the screen.
The limits come from finished props that looked right (18 to 30 tones, no half pixels, darkest tone 27 or more of 255, lone pixels below 1 %).
Exit code 0 = no FAIL. WARN means: look again, it may be intended.
"""
import argparse, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi


def lab(a):
    x = a.astype(float) / 255
    x = np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4)
    m1 = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]])
    m2 = np.array([[.2104542553, .7936177850, -.0040720468], [1.9779984951, -2.4285922050, .4505937099], [.0259040371, .7827717662, -.8086757660]])
    return np.cbrt(np.maximum(x @ m1.T, 0)) @ m2.T


def lone(L, on):
    """share of pixels that match none of their eight neighbours"""
    H, W = on.shape
    P, M, best = np.pad(L, ((1, 1), (1, 1), (0, 0)), mode='edge'), np.pad(on, 1), np.full(on.shape, 9.)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            if dy or dx:
                s = np.s_[1 + dy:H + 1 + dy, 1 + dx:W + 1 + dx]
                best = np.minimum(best, np.where(M[s], np.sqrt(((P[s] - L) ** 2).sum(-1)), 9))
    return ((best > .16) & (best < 9) & on).sum() / max(1, on.sum())


def look(path, metres, limit):
    a = np.asarray(Image.open(path).convert('RGBA'))
    on, c, out = a[..., 3] > 0, a[..., :3].astype(int), []
    say = lambda bad, good, text: out.append(('ok  ' if good else bad, text))
    if not on.any():
        return a, [('FAIL', 'empty picture')]
    ys, xs = np.where(on)
    w, h = int(xs.max() - xs.min() + 1), int(ys.max() - ys.min() + 1)
    half = int((on & (a[..., 3] < 255)).sum())
    say('FAIL', half == 0, '%d half-clear pixels' % half)
    say('WARN', not (c[~on] > 0).any(), 'colour hidden under clear pixels' if (c[~on] > 0).any() else 'clear pixels are empty')
    n = len(np.unique(a[on][:, :3], axis=0))
    say('WARN', n <= limit, '%d tones (new props: 18 to 30, at most %d)' % (n, limit))
    d = int(c[on].max(-1).min())
    say('FAIL' if d < 16 else 'WARN', d >= 24, 'darkest tone %d (never black)' % d)
    q = lone(lab(a[..., :3]), on)
    say('WARN', q <= .02, '%.1f %% lone pixels' % (q * 100))
    lb, k = ndi.label(on, np.ones((3, 3)))
    sp = int((ndi.sum(on, lb, range(1, k + 1)) < 4).sum())
    say('WARN', sp <= 2, '%d loose crumbs, %d piece(s)' % (sp, k - sp))
    rim = on & ndi.binary_dilation(np.pad(~on, 1, constant_values=True), np.ones((3, 3)))[1:-1, 1:-1]
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    for name, m in (('magenta', (np.minimum(r, b) - g > 60) & (abs(r - b) < 70)), ('green', (g - np.maximum(r, b) > 60) & (g > 130))):
        v = (m & rim).sum() / max(1, rim.sum())
        say('WARN', v < .01, '%.1f %% of the rim leans to the %s backdrop' % (v * 100, name))
    t = 'on the screen %d x %d px' % (w, h)
    if metres:
        wx, wy, hh = metres
        W, H = (wx + wy) * 22.627, (wx + wy) * 11.314 + hh * 27.713
        k = max(abs(np.log(w / W)), abs(np.log(h / H)))                    # a box fills this frame, a roof or a tree a little less
        say('FAIL' if k > .35 else 'WARN', k <= .16, t + ', a box of this size would have %.0f x %.0f' % (W, H))
    else:
        out.append(('    ', t))
    return a, out


def loop(files, foot):
    F = [np.asarray(Image.open(f).convert('RGBA')).astype(int) for f in files]
    out = []
    if len({f.shape for f in F}) > 1:
        return [('FAIL', 'frames have different sizes: ' + str(sorted({f.shape[1::-1] for f in F})))]
    st = [int((F[i] != F[(i + 1) % len(F)]).any(-1).sum()) for i in range(len(F))]
    out.append(('    ', 'changed pixels from frame to frame: ' + ' '.join(map(str, st)) + '  (last = back to the first)'))
    m = np.median(st[:-1]) if len(st) > 1 else 0
    out.append(('ok  ' if st[-1] <= 1.6 * max(m, 1) else 'FAIL', 'the loop closes' if st[-1] <= 1.6 * max(m, 1) else 'jump from the last frame to the first'))
    out.append(('ok  ' if max(st) <= 2.5 * max(m, 1) else 'WARN', 'steps are even' if max(st) <= 2.5 * max(m, 1) else 'one step is much larger than the others'))
    n = [int((f[..., 3] > 0).sum()) for f in F]
    out.append(('ok  ' if max(n) <= 1.35 * min(n) else 'WARN', 'body size %d to %d pixels' % (min(n), max(n))))
    if foot is not None:
        b = [int(np.where(f[..., 3] > 0)[0].max()) for f in F]
        out.append(('ok  ' if max(b) - min(b) <= foot else 'FAIL', 'lowest row %s' % sorted(set(b))))
    e = [k for k, f in enumerate(F) if (f[0, :, 3] > 0).any() or (f[-1, :, 3] > 0).any() and foot is None or (f[:, 0, 3] > 0).any() or (f[:, -1, 3] > 0).any()]
    out.append(('ok  ' if not e else 'WARN', 'nothing touches the edge' if not e else 'frames %s touch the edge: is something cut off?' % e))
    return out


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('files', nargs='+')
    ap.add_argument('--metres', nargs=3, type=float, metavar=('WX', 'WY', 'H'))
    ap.add_argument('--tones', type=int, default=48)
    ap.add_argument('--loop', action='store_true')
    ap.add_argument('--foot', nargs='?', type=int, const=0, metavar='ROWS')
    A = ap.parse_args()
    bad = 0
    jobs = [('loop of %d frames' % len(A.files), loop(A.files, A.foot))] if A.loop else []
    jobs += [(f, look(f, None if A.loop else A.metres, A.tones)[1]) for f in (A.files[:1] if A.loop else A.files)]
    for name, rows in jobs:
        print(name)
        for k, t in rows:
            print('  %s  %s' % (k, t))
            bad += k == 'FAIL'
    print('RESULT', 'FAIL %d' % bad if bad else 'no FAIL')
    sys.exit(1 if bad else 0)
