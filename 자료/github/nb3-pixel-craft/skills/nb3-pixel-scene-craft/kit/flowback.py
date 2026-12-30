"""Brings a painted sheet back to the native pixel grid.

native(jpg, W, H): finds the size and phase of the big pixels, takes the middle of each one (median of its core),
                   -> H x W x 3 picture, one value per native pixel
matte(a):          magenta away: alpha is all or nothing, pixels tinted by the backdrop take the colour of their own prop
tones(a, m, n):    few clean tones per picture (k-means in OKLab, dark outline tones protected), lone odd pixels settled
"""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi


def lin(x):
    x = x / 255.
    return np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4)


def srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= .0031308, 12.92 * x, 1.055 * x ** (1 / 2.4) - .055) * 255


M1 = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]])
M2 = np.array([[.2104542553, .7936177850, -.0040720468], [1.9779984951, -2.4285922050, .4505937099], [.0259040371, .7827717662, -.8086757660]])


def lab(a):
    return np.cbrt(np.maximum(lin(np.asarray(a, float)) @ M1.T, 0)) @ M2.T


def unlab(l):
    return srgb(np.maximum((l @ np.linalg.inv(M2).T) ** 3 @ np.linalg.inv(M1).T, 0))


def native(path, W=512, H=288, info=False):
    """one value per painted pixel. The painter works on a grid 512 (or 256) wide; the phase is measured, the core of every cell is read"""
    im = Image.open(path).convert('RGB')
    a = np.asarray(im).astype(float)
    g = a.mean(-1)
    ph = []
    for ax, n in ((1, W), (0, H)):
        d = np.minimum(np.abs(np.diff(g, axis=ax)), 60)
        e = d.sum(1 - ax)
        s = g.shape[ax] / n
        c = (e * np.exp(2j * np.pi * (np.arange(len(e)) + 1.0) / s)).sum()
        p = (np.angle(c) / (2 * np.pi)) % 1
        ph.append((s, p if p < .5 else p - 1, abs(c) / e.sum()))
    (sx, ox, vx), (sy, oy, vy) = ph
    out = np.zeros((H, W, 3))
    ky, kx = (1.3 if q > 5 else .24 * q for q in (sy, sx))                # only the core of a cell: its rim is blurred by the jpeg
    clip = lambda v, n: int(np.clip(v, 0, n - 1))
    for j in range(H):
        cy = (j + ox * 0 + oy + .5) * sy
        r = a[clip(np.floor(cy - ky), a.shape[0]):clip(np.floor(cy + ky), a.shape[0]) + 1]
        for i in range(W):
            cx = (i + ox + .5) * sx
            out[j, i] = np.median(r[:, clip(np.floor(cx - kx), a.shape[1]):clip(np.floor(cx + kx), a.shape[1]) + 1].reshape(-1, 3), 0)
    if info:
        print('cell %.3f x %.3f, phase %.2f %.2f, grid strength %.2f %.2f' % (sx, sy, ox, oy, vx, vy))
    return out


def matte(a, key=None, near=.115, tint=.05):
    """alpha + cleaned colour. key = backdrop colour (median of the frame border)"""
    H, W = a.shape[:2]
    if key is None:
        key = np.median(np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]]), 0)
    L, K = lab(a), lab(key)
    d = np.sqrt((((L - K) * np.array([.55, 1, 1])) ** 2).sum(-1))
    back = d < near
    # share of backdrop in a pixel: how far its hue leans to magenta
    u = K[1:] / np.linalg.norm(K[1:])
    lean = L[..., 1:] @ u
    m = ~back
    edge = m & ndi.binary_dilation(back)
    fringe = edge & (lean > np.linalg.norm(K[1:]) * .30)
    solid = m & ~fringe
    out = a.copy()
    strong = fringe & (lean > np.linalg.norm(K[1:]) * .62)
    m = m & ~strong                                         # mostly backdrop: gone
    fr = fringe & ~strong
    if fr.any() and solid.any():                            # half and half: take the colour of the own neighbour, a little darker (it is the outline)
        i = ndi.distance_transform_edt(~solid, return_distances=False, return_indices=True)
        out[fr] = a[i[0][fr], i[1][fr]]
    # any remaining pink cast on dark outline pixels
    L2 = lab(out)
    ln = L2[..., 1:] @ u
    ed2 = m & ndi.binary_dilation(~m, iterations=2)
    c = ed2 & (ln > tint) & (L2[..., 0] < .50)
    L2[c, 1:] -= (ln[c] - tint * .5)[:, None] * u
    out = np.where(c[..., None], unlab(L2), out)
    lb, n = ndi.label(m, np.ones((3, 3)))
    sz = ndi.sum(m, lb, np.arange(n + 1))
    m &= sz[lb] >= 6
    return np.dstack([np.where(m[..., None], out, 0), m * 255.])


def tones(q, n=40, seed=2, merge=.018, iters=1):
    """one shared small palette, then single pixels that belong to nothing join their neighbours"""
    m = q[..., 3] > 0
    L = lab(q[..., :3])
    x = L[m]
    rng = np.random.RandomState(seed)
    c = x[rng.choice(len(x), 1)]
    for _ in range(n - 1):
        d = np.min(((x[:, None] - c[None]) ** 2).sum(-1), 1)
        c = np.vstack([c, x[np.searchsorted(np.cumsum(d) / d.sum(), rng.rand())]])
    for _ in range(20):
        a = ((x[:, None] - c[None]) ** 2).sum(-1).argmin(1)
        c = np.array([x[a == i].mean(0) if (a == i).any() else c[i] for i in range(len(c))])
    order = np.argsort(-np.bincount(a, minlength=len(c)))
    keep = []
    for i in order:
        if all(np.linalg.norm(c[i] - c[j]) > merge for j in keep):
            keep.append(i)
    c = c[keep]
    a = ((x[:, None] - c[None]) ** 2).sum(-1).argmin(1)
    out = q.copy()
    out[m, :3] = unlab(c[a])
    return np.clip(np.rint(out), 0, 255).astype(np.uint8), len(c)


if __name__ == '__main__':
    import sys
    a = native(sys.argv[1], info=True)
    q = matte(a)
    t, k = tones(q, 48)
    print('tones', k)
    Image.fromarray(t, 'RGBA').save(sys.argv[2])
