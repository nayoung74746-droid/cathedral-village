"""Painted sheets -> single props on our pixel grid.

  python3 props_flow.py SHEET.jpg LAYOUT.json OUTDIR [--shapes DIR] [--plants]

Every prop of the layout is cut out, freed from the magenta, reduced to clean tones and laid exactly over its 3D shape
(best whole-pixel shift). NAME.png + NAME.npz (normal and place of every pixel, taken from the 3D shape) + painted.json
"""
import argparse, json, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from flowback import native, matte, tones, lab, unlab


def depink(a, rows=(0, 9999), chroma=.030, lo=-78, hi=16, cols=None, dark=1.0):
    """pixels that lean to magenta take the tone next in lightness from the honest colours around them"""
    L = lab(a[..., :3].astype(float))
    m = a[..., 3] > 0
    ang = np.degrees(np.arctan2(L[..., 2], L[..., 1]))
    pk = m & (np.hypot(L[..., 1], L[..., 2]) > chroma) & (ang > lo) & (ang < hi)
    yy, xx = np.mgrid[0:m.shape[0], 0:m.shape[1]]
    pk &= (yy >= rows[0]) & (yy < rows[1])
    if cols:
        pk &= (xx >= cols[0]) & (xx < cols[1])
    ok = m & ~pk
    o = a.copy()
    for y, x in zip(*np.where(pk)):
        for r in (3, 6, 12, 40):
            s = np.s_[max(0, y - r):y + r + 1, max(0, x - r):x + r + 1]
            if ok[s].sum() > 5:
                break
        c = L[s][ok[s]]
        k = np.argmin(np.abs(c[:, 0] - L[y, x, 0] * dark))
        o[y, x, :3] = a[s][ok[s]][k, :3]
    return o, int(pk.sum())


def drop_specks(a, n=5):
    m = a[..., 3] > 0
    lb, k = ndi.label(m, np.ones((3, 3)))
    sz = ndi.sum(m, lb, range(k + 1))
    a = a.copy()
    a[m & (sz[lb] < n)] = 0
    return a


def degreen(q):
    """thin stalks caught some backdrop: pinkish line pixels of a plant become the green next to them"""
    L = lab(q[..., :3])
    m = q[..., 3] > 0
    pink = m & (L[..., 1] > .012) & (L[..., 0] < .74) & (L[..., 2] < .035)
    good = m & (L[..., 1] < -.01)
    if not good.any():
        return q
    i = ndi.distance_transform_edt(~good, return_distances=False, return_indices=True)
    big = ndi.binary_opening(pink | (m & (L[..., 1] > .05)), np.ones((3, 3)))          # real blossoms are more than a line
    big = ndi.binary_dilation(big, np.ones((3, 3)), iterations=2)
    w = pink & ~big
    o = q.copy()
    o[w, :3] = q[i[0][w], i[1][w], :3]
    return o


def settle(q):
    """single pixels that match none of their neighbours take the colour of the nearest neighbour in tone"""
    L = lab(q[..., :3])
    m = q[..., 3] > 0
    H, W = m.shape
    P = np.pad(L, ((1, 1), (1, 1), (0, 0)), mode='edge')
    M = np.pad(m, 1)
    best, arg = np.full((H, W), 9.0), np.zeros((H, W, 3))
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            if dy or dx:
                n, k = P[1 + dy:H + 1 + dy, 1 + dx:W + 1 + dx], M[1 + dy:H + 1 + dy, 1 + dx:W + 1 + dx]
                d = np.where(k, np.sqrt(((n - L) ** 2).sum(-1)), 9)
                w = d < best
                best, arg = np.where(w, d, best), np.where(w[..., None], n, arg)
    odd = m & (best > .16) & (best < 9)
    o = q.astype(float).copy()
    o[odd, :3] = unlab(arg[odd] * .7 + L[odd] * .3)
    return np.clip(np.rint(o), 0, 255).astype(np.uint8)


def cut(sheet, layout, out, shapes=None, plants=(), n=26, keep=()):
    os.makedirs(out, exist_ok=True)
    W, H = (344, 192) if Image.open(sheet).size[0] < 1500 else (512, 288)          # the two painters answer in two sizes
    a = native(sheet, W, H, info=True)
    q = matte(a)
    lay = json.load(open(layout))
    idx = os.path.join(out, 'painted.json')
    J = json.load(open(idx)) if os.path.exists(idx) else {}
    m = q[..., 3] > 0
    lb, k = ndi.label(ndi.binary_dilation(m, np.ones((3, 3)), iterations=1), np.ones((3, 3)))
    ob = ndi.find_objects(lb)
    owner = {}
    for i, s in enumerate(ob):                                      # every piece goes to the prop whose frame it lies in
        cy, cx = (s[0].start + s[0].stop) / 2, (s[1].start + s[1].stop) / 2
        d = [max(p['at'][0] - cx, cx - p['at'][0] - p['w'], 0) + max(p['at'][1] - cy, cy - p['at'][1] - p['h'], 0) for p in lay]
        j = int(np.argmin(d))
        if d[j] < 12:
            owner.setdefault(j, []).append(i + 1)
    for j, p in enumerate(lay):
        if j not in owner:
            print('  missing', p['name'])
            continue
        w = np.isin(lb, owner[j]) & m
        ys, xs = np.where(w)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        c = np.where(w[..., None], q, 0)[y0:y1, x0:x1]
        if p['name'] in plants or plants == 'all':
            c = degreen(c)
        c, nt = tones(settle(c).astype(float), n)
        e = dict(file=p['name'] + '.png', w=int(x1 - x0), h=int(y1 - y0), sheet=os.path.basename(sheet), tones=nt)
        f = os.path.join(shapes, p['name'] + '.npz') if shapes else ''
        if f and os.path.exists(f):
            z = np.load(f)
            M = np.zeros((H + 40, W + 40), bool)
            M[p['at'][1] + 20:p['at'][1] + 20 + p['h'], p['at'][0] + 20:p['at'][0] + 20 + p['w']] = z['m']
            best = (-1, 0, 0)
            for dy in range(-6, 7):
                for dx in range(-6, 7):
                    A = M[20 + y0 + dy:20 + y1 + dy, 20 + x0 + dx:20 + x1 + dx]
                    v = (A & (c[..., 3] > 0)).sum() - .001 * (abs(dx) + abs(dy))
                    if v > best[0]:
                        best = (v, dx, dy)
            v, dx, dy = best
            iou = v / max(1, (z['m'].sum() + (c[..., 3] > 0).sum() - v))
            ox, oy = x0 + dx - p['at'][0], y0 + dy - p['at'][1]           # place of the cut-out inside the shape's frame
            nr, ps = np.zeros((y1 - y0, x1 - x0, 3), np.float32), np.zeros((y1 - y0, x1 - x0, 3), np.float32)
            i = ndi.distance_transform_edt(~z['m'], return_distances=False, return_indices=True)
            yy, xx = np.mgrid[0:y1 - y0, 0:x1 - x0]
            sy, sx = np.clip(yy + oy, 0, p['h'] - 1), np.clip(xx + ox, 0, p['w'] - 1)
            iy, ix = i[0][sy, sx], i[1][sy, sx]
            nr, ps = z['nrm'][iy, ix], z['pos'][iy, ix]
            np.savez_compressed(os.path.join(out, p['name'] + '.npz'), nrm=nr.astype(np.float16), pos=ps.astype(np.float32))
            e.update(at=[int(z['src'][0] + ox - 80), int(z['src'][1] + oy - 80)], shift=[int(dx), int(dy)], fit=round(float(iou), 2))
        elif 'ledge' in p:
            e.update(anchor=[p['ledge'][0] + p['at'][0] - int(x0), p['ledge'][1] + p['at'][1] - int(y0)], face=p['face'])
        else:
            e.update(anchor=[(x1 - x0) / 2, int(y1 - y0) - 2])
        Image.fromarray(c, 'RGBA').save(os.path.join(out, p['name'] + '.png'))
        J[p['name']] = e
        print('  %-16s %3d x %3d  tones %d  %s' % (p['name'], e['w'], e['h'], nt, ('shift %s fit %.2f' % (e.get('shift'), e['fit'])) if 'fit' in e else ''))
    json.dump(J, open(idx, 'w'), indent=1)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('sheet'); ap.add_argument('layout'); ap.add_argument('out')
    ap.add_argument('--shapes'); ap.add_argument('--plants', action='store_true'); ap.add_argument('--n', type=int, default=26)
    A = ap.parse_args()
    cut(A.sheet, A.layout, A.out, A.shapes, 'all' if A.plants else (), A.n)
