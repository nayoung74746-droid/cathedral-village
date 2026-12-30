"""Small repairs on a finished flat master, and the pictures to judge it with. Needs numpy and Pillow only.

  guide   --master M.png --cx 304 --cy 215 --out DIR [--size 200] [--roi 70,70,130,130]
              cuts a square around the spot, 5 times enlarged (200 -> 1000): DIR/guide.png goes to the image model as the only picture (Template 7, format 1:1).
              roi = what may change, counted from the corner of the square; without it 30 pixels to every side of the spot
  apply   --dir DIR --raw ANSWER.png --master M.png --out NEW.png
              brings the answer back to the grid, checks that nothing moved (shift 0,0) and that the surroundings stayed (outer difference below 2.0),
              and sets only what lies inside the inner rectangle (roi). Refuses otherwise; --force sets it all the same
  overlay --a GUIDE.png --b MASTER.png --out O.png [--pct 50]          both pictures over each other: a double edge = something moved
  zoom    --image M.png --out STRIP.png [--boxes checkpoints.json]     the same three places at 300 %, side by side, after every change
              checkpoints.json: [[x, y, w, h], ...] in pixels of the master; without it the middle and two corners are taken
"""
import argparse, json, os, sys
import numpy as np
from PIL import Image

rgb = lambda p: np.asarray(Image.open(p).convert('RGB'))


def to_grid(raw, n):
    """the answer at n x n pixels: the middle of every big pixel, median of 3 x 3 samples, at the phase that fits best"""
    H, W = raw.shape[:2]
    best = None
    for oy in np.linspace(.3, .7, 9):
        for ox in np.linspace(.3, .7, 9):
            ys = np.clip(((np.arange(n) + oy) * H / n).astype(int), 1, H - 2)
            xs = np.clip(((np.arange(n) + ox) * W / n).astype(int), 1, W - 2)
            c = raw[np.ix_(ys, xs)].astype(int)
            e = sum(np.abs(raw[np.ix_(ys + a, xs + b)] - c).mean() for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            if best is None or e < best[0]:
                best = (e, ys, xs)
    _, ys, xs = best
    s = np.stack([raw[np.ix_(ys + a, xs + b)] for a in (-1, 0, 1) for b in (-1, 0, 1)])
    return np.median(s, 0).astype('u1')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    p = sub.add_parser('guide'); [p.add_argument(k, required=True) for k in ('--master', '--out')]; [p.add_argument(k, type=int, required=True) for k in ('--cx', '--cy')]
    p.add_argument('--size', type=int, default=200); p.add_argument('--roi', default='')
    p = sub.add_parser('apply'); [p.add_argument(k, required=True) for k in ('--dir', '--raw', '--master', '--out')]; p.add_argument('--force', action='store_true')
    p = sub.add_parser('overlay'); [p.add_argument(k, required=True) for k in ('--a', '--b', '--out')]; p.add_argument('--pct', type=float, default=50)
    p = sub.add_parser('zoom'); [p.add_argument(k, required=True) for k in ('--image', '--out')]; p.add_argument('--boxes', default='')
    A = ap.parse_args()

    if A.cmd == 'guide':
        m, n = rgb(A.master), A.size
        x0, y0 = int(np.clip(A.cx - n // 2, 0, m.shape[1] - n)), int(np.clip(A.cy - n // 2, 0, m.shape[0] - n))
        r, u, v = n * 15 // 100, A.cx - x0, A.cy - y0                  # the spot itself, also when the square had to stop at the edge of the picture
        roi = [int(q) for q in A.roi.split(',')] if A.roi else [max(0, u - r), max(0, v - r), min(n, u + r), min(n, v + r)]
        os.makedirs(A.out, exist_ok=True)
        Image.fromarray(m[y0:y0 + n, x0:x0 + n]).resize((n * 5, n * 5), 0).save(os.path.join(A.out, 'guide.png'))
        json.dump(dict(x0=x0, y0=y0, size=n, roi=roi), open(os.path.join(A.out, 'patch.json'), 'w'))
        print('guide %s: %d x %d from %d,%d; only %s inside it may change (= %d,%d to %d,%d of the master)' % (os.path.join(A.out, 'guide.png'), n * 5, n * 5, x0, y0, roi, x0 + roi[0], y0 + roi[1], x0 + roi[2], y0 + roi[3]))
    elif A.cmd == 'apply':
        J, m = json.load(open(os.path.join(A.dir, 'patch.json'))), rgb(A.master).copy()
        n, x0, y0, (a, b, c, d) = J['size'], J['x0'], J['y0'], J['roi']
        old, new = m[y0:y0 + n, x0:x0 + n].astype(int), to_grid(rgb(A.raw), n).astype(int)
        out = np.ones((n, n), bool)
        out[max(0, b - 4):d + 4, max(0, a - 4):c + 4] = False
        best = None
        for dy in range(-3, 4):
            for dx in range(-3, 4):
                q = np.roll(new, (dy, dx), (0, 1))
                k = out.copy(); k[:3] = k[-3:] = False; k[:, :3] = k[:, -3:] = False
                e = np.abs(q - old).mean(-1)[k].mean()
                if best is None or e < best[0]:
                    best = (e, dx, dy)
        ok = best[1:] == (0, 0) and best[0] < 2.0
        print('shift (%+d, %+d), outer difference %.2f: %s' % (best[1], best[2], best[0], 'fits' if ok else 'does NOT fit, order it again'))
        if not ok and not A.force:
            sys.exit(1)
        m[y0 + b:y0 + d, x0 + a:x0 + c] = np.maximum(new[b:d, a:c], 1)
        Image.fromarray(m).save(A.out, optimize=True)
        print('saved', A.out, '- run audit_map_completeness.py again')
    elif A.cmd == 'overlay':
        a, b = Image.open(A.a).convert('RGB'), Image.open(A.b).convert('RGB')
        s = (max(a.width, b.width), max(a.height, b.height))
        Image.blend(a.resize(s, 0), b.resize(s, 0), A.pct / 100).save(A.out)
        print('saved', A.out)
    else:
        m = Image.open(A.image).convert('RGB')
        w, h = 120, 90
        B = json.load(open(A.boxes)) if A.boxes else [[(m.width - w) // 2, (m.height - h) // 2, w, h], [m.width // 12, m.height // 10, w, h], [m.width - w - m.width // 12, m.height - h - m.height // 10, w, h]]
        o = Image.new('RGB', (sum(q[2] * 3 + 8 for q in B) - 8, max(q[3] for q in B) * 3), (20, 26, 35))
        x = 0
        for u, v, q, r in B:
            o.paste(m.crop((u, v, u + q, v + r)).resize((q * 3, r * 3), 0), (x, 0)); x += q * 3 + 8
        o.save(A.out)
        print('saved', A.out, 'places', B)


if __name__ == '__main__':
    main()
