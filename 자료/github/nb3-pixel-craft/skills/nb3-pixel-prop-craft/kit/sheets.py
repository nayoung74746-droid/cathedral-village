"""sheets - a painted sheet that has no card, or was painted finer than our grid.

  ungreen(a)                       alpha from a green backdrop
  shrink(path, W, H, key, lim)     brings a picture of any size down to W x H cells and takes the backdrop away (key: green or magenta)
  blobs(q, gap)                    the single drawings on it: rows from top to bottom, each from left to right
"""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from flowback import lab, unlab


def ungreen(a):
    """alpha from the green screen; rim pixels that caught green are left out or take the tone of their nearest clean neighbour"""
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    ex = g - np.maximum(r, b)
    m = ex < 60
    bad = m & (ex > 6)
    ok = m & ~bad
    i = ndi.distance_transform_edt(~ok, return_distances=False, return_indices=True)
    o = a.copy()
    o[bad] = a[i[0][bad], i[1][bad]]
    return np.dstack([o, m * 255.])


def shrink(path, W, H, dark=.35, key='green', lim=40, cov=.45):
    """a sheet drawn finer than our grid: every cell takes the mean of its opaque part; the darkest line in it keeps some weight, so outlines and eyes survive"""
    a = np.asarray(Image.open(path).convert('RGB')).astype(float)
    ex = a[..., 1] - np.maximum(a[..., 0], a[..., 2]) if key == 'green' else np.minimum(a[..., 0], a[..., 2]) - a[..., 1]
    m = ndi.binary_erosion(ex < lim, iterations=1)
    gy, gx = (np.arange(a.shape[0]) * H // a.shape[0]), (np.arange(a.shape[1]) * W // a.shape[1])
    k = (gy[:, None] * W + gx[None]).ravel()
    w = m.ravel().astype(float)
    n, t = np.bincount(k, w, W * H), np.bincount(k, minlength=W * H)
    L = lab(a).reshape(-1, 3)
    mean = np.stack([np.bincount(k, w * L[:, c], W * H) for c in range(3)], -1) / np.maximum(n, 1)[:, None]
    d = w * (L[:, 0] < mean[k, 0] - .06)
    nd = np.bincount(k, d, W * H)
    dk = np.stack([np.bincount(k, d * L[:, c], W * H) for c in range(3)], -1) / np.maximum(nd, 1)[:, None]
    u = np.where(nd > .15 * t, dark, 0)[:, None]
    o = unlab(mean * (1 - u) + dk * u)
    return np.dstack([o.reshape(H, W, 3), ((n > cov * t) * 255.).reshape(H, W)])


def blobs(q, gap=2):
    """groups of pixels, by rows from top to bottom, then left to right"""
    m = q[..., 3] > 0
    lb, n = ndi.label(ndi.binary_dilation(m, np.ones((3, 3)), iterations=gap), np.ones((3, 3)))
    B = [(i + 1, o[0].start, o[0].stop, o[1].start, o[1].stop) for i, o in enumerate(ndi.find_objects(lb)) if (m & (lb == i + 1)).sum() > 25]
    B.sort(key=lambda b: b[1] + b[2])
    rows = []
    for b in B:
        c = (b[1] + b[2]) / 2
        if rows and rows[-1][0][1] < c < rows[-1][0][2]:
            rows[-1].append(b)
        else:
            rows.append([b])
    return m, lb, [sorted(r, key=lambda b: b[3]) for r in rows]
