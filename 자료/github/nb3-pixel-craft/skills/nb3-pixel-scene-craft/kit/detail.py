"""Hand-drawn surface for what comes straight out of the 3D model: chiselled layers, cracks, lit ledges and moss on rock, tufts on the lawns.

  python3 detail.py PASS.npz PICTURE.png [MORE.npz MORE.png ...]        writes the pictures again; the marks sit at the same pixel in every mood

Rock layers follow the real height and the real face (Position, Normal), so they run round the corners of a block.
Outline pixels stay as they are. All marks are whole pixels in a few fixed steps of light.
"""
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from flowback import lab, unlab

KZ = 27.712812921


def h(a, b, k=0):
    return (np.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453) % 1


def vn(x, y, k):
    xi, yi = np.floor(x), np.floor(y)
    u, v = x - xi, y - yi
    u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    return (h(xi, yi, k) * (1 - u) + h(xi + 1, yi, k) * u) * (1 - v) + (h(xi, yi + 1, k) * (1 - u) + h(xi + 1, yi + 1, k) * u) * v


# tufts: l lit tip, m blade, d dark foot
TUFT = [['l..l', 'm.lm', 'dmmd'], ['.l..', 'lm.l', 'dmmd'], ['l.', 'ml', 'dd'], ['.l.l.', 'lm.ml', '.dmd.'], ['..l', 'l.m', 'mdd'], ['l', 'd'], ['.l', 'ld'], ['l.l', 'dmd']]
VAL = dict(l=.082, m=.030, d=-.078)


def rock(L, m, nn, pos):
    """L: H x W x 3 OKLab, changed in place"""
    side = m & (np.abs(nn[..., 2]) < .62)
    calm = L[..., 0] > ndi.median_filter(L[..., 0], 5) - .07                          # not the drawn outlines
    q = np.hypot(nn[..., 0], nn[..., 1]) + 1e-6
    a = (-nn[..., 1] * pos[..., 0] + nn[..., 0] * pos[..., 1]) / q * 32
    z = pos[..., 2] * KZ
    f = np.rint(nn[..., 0] * 3) * 7 + np.rint(nn[..., 1] * 3)                        # which way the face looks
    # layers of uneven thickness that wander a little
    z2 = z + 5 * (vn(a / 38., z / 60., 1) - .5) + 2.2 * (vn(a / 9., z / 30., 2) - .5)
    T = 17.
    n = np.floor(z2 / T)
    th = T * (.30 + .5 * h(n, f, 3))                                                 # a second joint inside some layers
    u = z2 - n * T
    lay = n * 2 + (u > th) * (h(n, f, 4) > .45)
    # upright joints: every layer has its own
    wd = 24 + 40 * h(lay, f, 5)
    c = np.floor((a + 40 * h(lay, f, 6)) / wd)
    blk = lay * 131 + c * 17 + f * 3
    t = h(blk, lay, 7)
    add = np.where(t < .24, -.030, np.where(t > .78, .024, 0.))
    tone = np.where(h(blk, c, 8) > .62, 1, 0)
    w = side & calm
    lb, cnt = ndi.label(m)
    big = (np.bincount(lb.ravel()) > 5000)[lb] & m                                     # a lone boulder has no layers, only chips
    w0, w = w, w & big
    L[..., 0][w] += (add * np.clip(L[..., 0] / .6, .4, 1.1))[w]
    L[..., 2][w] += (np.where(tone > 0, .008, -.004))[w]
    up = np.roll(blk, 1, 0)
    lf = np.roll(blk, 1, 1)
    ok = side & np.roll(side, 1, 0) & (np.abs(z - np.roll(z, 1, 0)) < 3)
    j = ok & (np.roll(lay, 1, 0) != lay) & (vn(a / 7., lay * 3.1, 9) > .30)          # the joint itself, broken
    v = side & np.roll(side, 1, 1) & (np.abs(a - np.roll(a, 1, 1)) < 4) & (lay == np.roll(lay, 1, 1)) & (lf != blk) & (vn(z / 5., c * 2.7, 10) > .47)
    k = np.clip(L[..., 0] / .6, .4, 1.1)
    dark, lite = (j | v) & w, np.zeros_like(j)
    lite |= np.roll(j, 1, 0) & ~j & w & (vn(a / 6., lay, 11) > .42)                    # the edge below catches the light
    lite |= np.roll(v, 1, 1) & ~v & w & (vn(z / 6., c, 12) > .55)
    L[..., 0][dark] -= (.092 * k)[dark]
    L[..., 0][lite & ~dark] += (.050 * k)[lite & ~dark]
    # small chips: a dark nick with a light rim, in loose groups
    H, W = m.shape
    for gy in range(0, H, 9):
        for gx in range(0, W, 11):
            y, x = int(gy + 8 * h(gx, gy, 20)), int(gx + 10 * h(gx, gy, 21))
            if y + 3 >= H or x + 5 >= W or not w0[y:y + 3, x:x + 4].all() or vn(np.float64(x / 40.), np.float64(y / 30.), 22) < .46:
                continue
            r = int(h(gx, gy, 23) * 4)
            g = [((0, 0, 1), (0, 1, 1), (1, 1, -1)), ((0, 0, 1), (1, 0, 1), (1, 1, -1), (2, 0, -1)), ((0, 0, 1), (0, 1, 1), (0, 2, 1), (1, 0, -1), (1, 1, -1)), ((0, 1, 1), (1, 0, 1), (1, 1, -1))][r]
            for dy, dx, s in g:
                L[y + dy, x + dx, 0] += (-.062 if s > 0 else .040) * k[y, x]
    return side


def moss(L, side, grass):
    """green runs down from every grassy ledge, thinner and thinner"""
    H, W = side.shape
    X = np.arange(W)
    X2 = np.broadcast_to(X, side.shape)
    ln = 1 + 11 * np.maximum(0, vn(X / 6.5, X * 0., 31) - .34) + 3 * h(X, 0 * X, 32)
    d = np.full(side.shape, 99.)
    src = np.zeros(side.shape + (3,))
    cur, col = np.full(W, 99.), np.zeros((W, 3))
    for y in range(H):
        g = grass[y]
        cur = np.where(g, 0, cur + 1)
        col = np.where(g[:, None], L[y], col)
        cur = np.where(side[y] | g, cur, 99)
        d[y], src[y] = cur, col
    y = np.mgrid[0:H, 0:W][0]
    m = side & (d <= ln) & ((d <= 2) | (h(X2, y, 33) > .20 + d * .035))
    t = np.where(d <= 1, -.075, np.where(h(X2, y, 34) > .55, -.005, -.055))
    L[m] = src[m] + np.stack([t, 0 * t, 0 * t - .004], -1)[m]


def lawn(L, m, nn):
    w = m & (nn[..., 2] > .8)
    # the soft blotches become two clean tones
    s = ndi.gaussian_filter(np.where(w, L[..., 0], 0), 5) / np.maximum(ndi.gaussian_filter(w.astype(float), 5), 1e-3)
    flat = w & (np.abs(L[..., 0] - s) < .045)
    L[..., 0][flat] = (s + (L[..., 0] - s) * .35)[flat]
    H, W = m.shape
    k = np.clip(L[..., 0] / .6, .4, 1.1)
    for i, gy in enumerate(range(0, H - 5, 5)):
        for gx in range(0, W - 6, 7):
            y, x = int(gy + 4 * h(gx, gy, 41)), int(gx + (i % 2) * 3 + 5 * h(gx, gy, 42))
            v = vn(np.float64(x / 26.), np.float64(y / 15.), 43) * .7 + .3 * vn(np.float64(x / 9.), np.float64(y / 6.), 44)
            if v < .37 or x + 6 >= W:
                continue
            t = TUFT[int(h(gx, gy, 45) * 8) if v > .50 else 4 + int(h(gx, gy, 45) * 4)]
            if not w[y:y + len(t), x:x + len(t[0])].all():
                continue
            for dy, r in enumerate(t):
                for dx, c in enumerate(r):
                    if c != '.':
                        L[y + dy, x + dx, 0] += VAL[c] * k[y + dy, x + dx]
                        if c == 'l':
                            L[y + dy, x + dx, 2] += .008


def run(npz, png):
    z = np.load(npz)
    nm = {int(k): v for k, v in json.loads(str(z['names']))['mat'].items()}
    mat = np.rint(z['MaterialIndex_X']).astype(int)
    pick = lambda *p: np.isin(mat, [k for k, v in nm.items() if v.startswith(p)])
    nn, pos = (np.stack([z[n + '_' + c] for c in 'XYZ'], -1).astype(float) for n in ('Normal', 'Position'))
    a = np.asarray(Image.open(png).convert('RGB')).astype(float)
    L = lab(a)
    rk, gr = pick('crag_', 'rock_'), pick('grass')
    side = rock(L, rk, nn, pos)
    moss(L, side, gr)
    lawn(L, gr, nn)
    m = rk | gr
    o = a.copy()
    o[m] = np.clip(np.rint(unlab(L[m])), 0, 255)
    Image.fromarray(o.astype(np.uint8)).save(png)
    print('detail', png, int(rk.sum()), int(gr.sum()))


if __name__ == '__main__':
    for i in range(1, len(sys.argv) - 1, 2):
        run(sys.argv[i], sys.argv[i + 1])
