"""pixelize - turns the native Blender passes into pixel art, one deliberate pixel at a time.

python3.13 pixelize.py passes.npz out.png [--sky sky.png] [--look day|dusk|...]

1. plain colour and light are separated; each is reduced to a few clean steps, per part
2. light steps shift in hue: shade leans violet-blue, light leans warm
3. one-pixel coloured outlines follow objects (front side), lighter where the light falls
4. single stray pixels are cleaned away
5. small marks (grass tufts, stone chips, water strokes) are placed on the pixel grid
"""
import sys, json, argparse, os
import numpy as np
from PIL import Image
from numba import njit, prange
from scipy import ndimage as ndi

VIEW = np.array([np.cos(np.pi / 6) * np.sin(np.pi / 4), -np.cos(np.pi / 6) * np.cos(np.pi / 4), np.sin(np.pi / 6)])


# ------------------------------------------------------------------ colour
def lin2srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= .0031308, 12.92 * x, 1.055 * x ** (1 / 2.4) - .055)


def srgb2lin(x):
    return np.where(x <= .04045, x / 12.92, ((x + .055) / 1.055) ** 2.4)


M1 = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]])
M2 = np.array([[.2104542553, .7936177850, -.0040720468], [1.9779984951, -2.4285922050, .4505937099], [.0259040371, .7827717662, -.8086757660]])
M1i, M2i = np.linalg.inv(M1), np.linalg.inv(M2)


def oklab(lin):
    return np.cbrt(np.maximum(lin, 0) @ M1.T) @ M2.T


def oklin(lab):
    return np.maximum((lab @ M2i.T) ** 3 @ M1i.T, 0)


def hex3(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])


def lum_scene(lin):
    return lin @ np.array([.2126, .7152, .0722])


# ------------------------------------------------------------------ region filters
@njit(parallel=True, cache=True)
def smooth_in(img, lab, nrm, r, tau, iters):
    """mean of neighbours that share the part and face the same way and are close in value"""
    H, W, K = img.shape
    a = img.copy()
    for _ in range(iters):
        b = a.copy()
        for y in prange(H):
            for x in range(W):
                s = np.zeros(K)
                w = 0.0
                for dy in range(-r, r + 1):
                    yy = y + dy
                    if yy < 0 or yy >= H:
                        continue
                    for dx in range(-r, r + 1):
                        xx = x + dx
                        if xx < 0 or xx >= W or lab[yy, xx] != lab[y, x]:
                            continue
                        if nrm[yy, xx, 0] * nrm[y, x, 0] + nrm[yy, xx, 1] * nrm[y, x, 1] + nrm[yy, xx, 2] * nrm[y, x, 2] < .90:
                            continue
                        d = abs(a[yy, xx, 0] - a[y, x, 0])
                        if d > tau:
                            continue
                        k = 1.0 - d / tau * .6
                        w += k
                        for c in range(K):
                            s[c] += k * a[yy, xx, c]
                for c in range(K):
                    b[y, x, c] = s[c] / w
        a = b
    return a


@njit(parallel=True, cache=True)
def majority(lev, lab, need, iters):
    """a pixel that disagrees with most neighbours of its own part joins them"""
    H, W = lev.shape
    a = lev.copy()
    for _ in range(iters):
        b = a.copy()
        for y in prange(1, H - 1):
            for x in range(1, W - 1):
                same = 0
                best, bc = a[y, x], 0
                for dy in range(-1, 2):
                    for dx in range(-1, 2):
                        if (dy or dx) and lab[y + dy, x + dx] == lab[y, x]:
                            v = a[y + dy, x + dx]
                            if v == a[y, x]:
                                same += 1
                            c = 0
                            for ey in range(-1, 2):
                                for ex in range(-1, 2):
                                    if (ey or ex) and lab[y + ey, x + ex] == lab[y, x] and a[y + ey, x + ex] == v:
                                        c += 1
                            if c > bc:
                                bc, best = c, v
                if same <= need and bc >= 4:
                    b[y, x] = best
        a = b
    return a


@njit(parallel=True, cache=True)
def edges(part, mat, obj, dep, nrm, P):
    """per pixel: silhouette gap (this pixel is in front), contact, crease (+1 convex, -1 concave), which sides"""
    H, W = part.shape
    gap = np.zeros((H, W), np.float32)
    side = np.zeros((H, W), np.uint8)
    contact = np.zeros((H, W), np.uint8)
    crease = np.zeros((H, W), np.float32)
    behind = np.zeros((H, W), np.int32)
    for y in prange(H):
        for x in range(W):
            for k in range(4):
                yy = y + (k == 1) - (k == 0)
                xx = x + (k == 3) - (k == 2)
                if yy < 0 or yy >= H or xx < 0 or xx >= W:
                    continue
                d = dep[yy, xx] - dep[y, x]
                # depth step expected if both pixels lie on this pixel's plane
                n = nrm[y, x]
                ex = 0.0
                vz = n[0] * 0.6123724 - n[1] * 0.6123724 + n[2] * .5
                if vz > .12:
                    dx3 = P[yy, xx] - P[y, x]
                    ex = abs(n[0] * dx3[0] + n[1] * dx3[1] + n[2] * dx3[2]) / vz
                else:
                    ex = abs(d)
                if part[yy, xx] != part[y, x] or obj[yy, xx] != obj[y, x]:
                    if d > .10 and ex > .10:
                        if d > gap[y, x]:
                            gap[y, x] = d
                            behind[y, x] = yy * W + xx
                        side[y, x] |= 1 << k
                    elif abs(d) <= .10 or ex <= .10:
                        contact[y, x] |= 1 << k
                elif d > .22 and ex > .22:
                    if d > gap[y, x]:
                        gap[y, x] = d
                        behind[y, x] = yy * W + xx
                    side[y, x] |= 1 << k
                m = nrm[yy, xx]
                dt = n[0] * m[0] + n[1] * m[1] + n[2] * m[2]
                if dt < .86 and abs(ex) < .14:
                    dx3 = P[yy, xx] - P[y, x]
                    c = (m[0] - n[0]) * dx3[0] + (m[1] - n[1]) * dx3[1] + (m[2] - n[2]) * dx3[2]
                    crease[y, x] = max(crease[y, x], 1.0) if c > 0 else min(crease[y, x], -1.0)
    return gap, side, contact, crease, behind


# ------------------------------------------------------------------ steps
def kmeans(x, k, seed=1, it=24):
    """small, deterministic k-means (k-means++ start)"""
    rng = np.random.RandomState(seed)
    if len(x) > 6000:
        x = x[rng.choice(len(x), 6000, replace=False)]
    c = [x[rng.randint(len(x))]]
    for _ in range(k - 1):
        d = np.min(((x[:, None] - np.array(c)[None]) ** 2).sum(-1), 1)
        s = d.sum()
        if s < 1e-9:
            break
        c.append(x[np.searchsorted(np.cumsum(d) / s, rng.rand())])
    c = np.array(c)
    for _ in range(it):
        a = ((x[:, None] - c[None]) ** 2).sum(-1).argmin(1)
        n = np.array([x[a == i].mean(0) if (a == i).any() else c[i] for i in range(len(c))])
        if np.abs(n - c).max() < 1e-4:
            break
        c = n
    return c


def tones(lab, key, mats, kfun, spread=.012, tag='A'):
    """per material: a handful of tones. returns the tone number and the toned picture"""
    lev = np.zeros(key.shape, np.int32)
    out = lab.copy()
    for m in mats:
        w = key == m
        x = lab[w]
        if not len(x):
            continue
        k_ = '%s|%s' % (tag, MNAME.get(int(m), m))
        if k_ in PRE:                                 # frames of a movement share the tones of the first one
            c = PRE[k_]
        else:
            s = x.std(0)
            k = kfun(m, float(np.sqrt((s ** 2).sum())))
            c = kmeans(x, k)
            c = c[np.argsort(c[:, 0])]
            keep = [0]                                    # merge tones that the eye cannot tell apart
            for i in range(1, len(c)):
                if np.linalg.norm(c[i] - c[keep[-1]]) > spread:
                    keep.append(i)
            c = c[keep]
            PRE[k_] = c
        a = ((x[:, None] - c[None]) ** 2).sum(-1).argmin(1) if len(x) < 400000 else np.concatenate([((q[:, None] - c[None]) ** 2).sum(-1).argmin(1) for q in np.array_split(x, 8)])
        lev[w] = a
        out[w] = c[a]
        PALS[m] = c
    return lev, out


# ------------------------------------------------------------------ patterns drawn on the pixel grid
def hsh(a, b, s):
    x = (a.astype(np.int64) * 73856093) ^ (b.astype(np.int64) * 19349663) ^ (int(s) * 83492791)
    x = (x ^ (x >> 13)) * 1274126177
    return ((x ^ (x >> 16)) & 0xffffff) / float(0x1000000)


def step_line(idx, coord, reg, nrm):
    """a line of exactly one pixel wherever the cell number changes: downwards for flat lines, sideways for steep ones"""
    sd = np.zeros(idx.shape, bool)
    sr = sd.copy()
    sd[:-1] = (reg[:-1] == reg[1:]) & ((nrm[:-1] * nrm[1:]).sum(-1) > .9)
    sr[:, :-1] = (reg[:, :-1] == reg[:, 1:]) & ((nrm[:, :-1] * nrm[:, 1:]).sum(-1) > .9)
    gy, gx = np.zeros(idx.shape), np.zeros(idx.shape)
    gy[:-1] = np.abs(coord[1:] - coord[:-1])
    gx[:, :-1] = np.abs(coord[:, 1:] - coord[:, :-1])
    dn, rt = np.zeros(idx.shape, bool), np.zeros(idx.shape, bool)
    dn[:-1] = (idx[:-1] != idx[1:]) & sd[:-1]
    rt[:, :-1] = (idx[:, :-1] != idx[:, 1:]) & sr[:, :-1]
    return np.where(gy >= gx * .99, dn, rt)


def dash(X, Y, w, seed):
    """rows of random level dashes, one random value per dash"""
    r = np.floor(Y).astype(np.int64)
    wr = w * (.55 + .9 * hsh(r, r * 0 + 7, seed))
    c = np.floor(X / wr + 40 * hsh(r, r * 0 + 3, seed)).astype(np.int64)
    return hsh(r, c, seed + 1)


MOSS = ('#6d8a4a', '#54784a', '#8c8f56')


def moss(c, w, X, Y, seed, dens=.085, lim=.815):
    """a few tiny dots of moss, in loose groups"""
    gx, gy = np.floor(X / 2).astype(np.int64), np.floor(Y).astype(np.int64)
    on = w & (vnoise(X / 31., Y / 17., seed) > lim) & (hsh(gy, gx, seed + 1) < dens)
    k = (hsh(gy, gx, seed + 2) * 3).astype(int)
    pal = np.stack([oklab(srgb2lin(hex3(h))) for h in MOSS])
    c[on] = c[on] * .45 + pal[k[on]] * .55


def draw_patterns(colA, mat, reg, nrm, U, V, nm, info, direct, pos, cell, joint):
    hx = lambda h: oklab(srgb2lin(hex3(h)))
    dL = np.array([1.0, 0, 0])
    done = set()
    YY, XX = np.mgrid[0:mat.shape[0], 0:mat.shape[1]].astype(np.float64)
    for i, n in nm.items():
        q = info.get(n)
        w = (mat == i)
        if not q or q['k'] in ('grass', 'rock') or not w.any():
            continue
        ys, xs = np.where(w)
        y0, y1, x0, x1 = max(0, ys.min() - 1), ys.max() + 2, max(0, xs.min() - 1), xs.max() + 2
        S = np.s_[y0:y1, x0:x1]
        w, u, v, rg, nn = w[S], U[S], V[S], reg[S], nrm[S]
        X, Y, ps = XX[S], YY[S], pos[S]
        if q['k'] in ('plaster', 'metal'):
            c = colA[S].copy()
            if w.sum() < 260:
                continue
            hz = np.hypot(nn[..., 0], nn[..., 1]) + 1e-9
            tx, ty = -nn[..., 1] / hz, nn[..., 0] / hz                 # along the wall / along the ridge
            a_ = ps[..., 0] * tx + ps[..., 1] * ty
            if q['k'] == 'plaster':                                  # old brick showing through here and there
                b_ = ps[..., 2]
                wall = w & (hz > .8)
                ci, cj = np.floor(a_ / 2.1).astype(np.int64), np.floor(b_ / 1.55 + .3 * (np.floor(a_ / 2.1) % 2)).astype(np.int64)
                sd_ = i * 7
                ca = (ci + .28 + .44 * hsh(ci, cj, sd_ + 1)) * 2.1
                cb = (cj + .28 + .44 * hsh(ci, cj, sd_ + 2) - .3 * (ci % 2)) * 1.55
                ra, rb = .30 + .42 * hsh(ci, cj, sd_ + 3), .17 + .20 * hsh(ci, cj, sd_ + 4)
                e_ = ((a_ - ca) / ra) ** 2 + ((b_ - cb) / rb) ** 2 + 1.1 * (vnoise(a_ * 6, b_ * 7, sd_ + 5) - .5)
                old = wall & (hsh(ci, cj, sd_) < .46) & (e_ < 1)
                row = np.floor(b_ / .155).astype(np.int64)
                fu = a_ / .36 + .5 * (row & 1)
                col = np.floor(fu).astype(np.int64)
                lr = step_line(row, b_, rg, nn)
                lc = step_line(col, fu * .36, rg, nn) & ~lr
                keep_ = hsh(row, np.floor(a_ / .17).astype(np.int64), sd_ + 6) < .74
                c[old & (hsh(row, col, sd_ + 8) < .22)] += np.array([-.016, .004, .002])
                c[old & (lr | lc) & keep_] += np.array([-.050, .010, .005])
                patch_ = wall & ~old & (vnoise(a_ * 1.5 + 9, b_ * 2.6, sd_ + 9) > .80)      # newer plaster
                c[patch_] += np.array([.014, 0, 0])
            else:                                                    # sheet roof with standing seams
                sl = w & (nn[..., 2] > .25) & (nn[..., 2] < .985)
                sx_ = np.stack([-nn[..., 2] * nn[..., 0] / hz, -nn[..., 2] * nn[..., 1] / hz, hz], -1)
                b_ = (ps * sx_).sum(-1)
                idx = np.floor(a_ / q['w']).astype(np.int64)
                ln = step_line(idx, a_, rg, nn) & sl
                sh_ = np.zeros_like(ln)
                sh_[:, 1:] = ln[:, :-1]
                sh_ &= sl & ~ln
                lap = np.floor(b_ / 1.55 + .5 * (idx & 1)).astype(np.int64)
                c[sl & (hsh(idx, lap, i) < .22)] += np.array([-.014, 0, 0])
                c[sl & (hsh(idx, lap, i) > .82)] += np.array([.016, 0, 0])
                c[sl & (vnoise(a_ * 2.1, b_ * 1.3 + 4, i + 3) > .77)] += np.array([.026, -.004, .004])    # pale bloom
                c[step_line(lap, b_, rg, nn) & sl] += np.array([-.040, 0, 0])
                c[sh_] += np.array([-.045, 0, 0])
                c[ln] += np.array([.060, -.004, .006])
                rust = (ln | sh_) & (vnoise(X / 23., Y / 13., i + 4) > .66) & (hsh(Y.astype(np.int64), X.astype(np.int64) // 2, i + 5) < .24)
                c[rust] = c[rust] * .35 + hx('#b0702f') * .65
            k = w & ~direct[S]
            colA[S][k] = c[k]
            done.add(i)
            continue
        if q['k'] in ('brick', 'slate'):
            row = np.floor(v / q['h'] + 1e-4).astype(np.int64)
            fu = u / q['w'] + .5 * (row & 1)
            col = np.floor(fu + 1e-4).astype(np.int64)
            t = hsh(row, col, i)
            a, b, m = hx(q['a']), hx(q['b']), hx(q['m'])
            c = np.broadcast_to(a, w.shape + (3,)).copy()
            lr = step_line(row, v, rg, nn)
            lc = step_line(col, fu * q['w'], rg, nn) & ~lr
            cell[S][w] = ((row * 100003 + col) * 512 + i)[w]
            joint[S][w] = (lr | lc)[w]
            if q['k'] == 'brick':
                big = q['h'] >= .28
                c[t < .24] = b
                c[t > .90] = a + dL * .032
                c[(t > .83) & (t <= .90)] = b - dL * .028
                up = np.zeros_like(lr)
                up[1:] = lr[:-1]
                if big:
                    c[up & ~lr & ~lc] += dL * .022
                m = np.minimum(m, np.array([a[0] - .085, 9, 9]))
                if not big:                                      # a few bricks fired darker or paler, some joints washed out
                    f_ = vnoise(u * .9, v * 1.4, i + 31)
                    c[(f_ > .74) & (t > .3) & (t < .75)] += np.array([.022, 0, .004])
                    c[(f_ < .20) & (t > .4)] += np.array([-.024, 0, 0])
                c[lr] = m
                c[lc] = m + dL * (.0 if big else .02)
                if not big:
                    gone_ = (lr | lc) & (hsh(row, col, i + 32) < .10)
                    c[gone_] = c[gone_] * .35 + a * .65
                if big and q.get('wet', 0) == 0 or not big:
                    moss(c, w & (vnoise(u * .5, v * .5, i + 33) > .5), X, Y, i + 34, .07, .80)
            else:
                f_ = vnoise(u * .55, v * .9, i + 31)
                c[t < .18] = a - dL * .030
                c[(t > .18) & (t < .30)] = b
                c[t > .80] = a + dL * .030
                c[(t > .955)] = a + np.array([.058, -.002, .006])   # odd new slate
                c[f_ > .76] += np.array([.018, 0, 0])
                m = np.minimum(m, np.array([a[0] - .075, 9, 9]))
                hj = hsh(row, np.floor(fu * 2).astype(np.int64), i + 35)
                c[lr] = m
                c[lr & (hj < .14)] = (m + a) / 2                    # joints fade in places
                c[lc & (t > .16)] = (m + a) / 2
                slip = (t > .39) & (t < .402)                       # a slipped slate throws a deeper line
                c[slip] += np.array([.030, 0, 0])
                c[lr & slip] -= np.array([.06, 0, 0])
                moss(c, w & (nn[..., 2] > .3), X, Y, i + 34)
        elif q['k'] == 'tile':
            p_, r_ = max(q['p'], .27), max(q['r'], .36)
            fu = u / p_
            cu = np.floor(fu).astype(np.int64)
            fr = fu - cu
            vv = v + .05 * np.sin(np.pi * fr)
            rw = np.floor(vv / r_).astype(np.int64)
            lo, mid, hi = hx(q['lo']), hx(q['mid']), hx(q['hi'])
            c = np.where((fr < .36)[..., None], hi * .72 + mid * .28, np.where((fr < .76)[..., None], mid, (lo + mid) / 2))
            t = hsh(rw, cu, i)
            c = c + dL * (np.where(t < .13, -.032, 0) + np.where(t > .90, .026, 0))[..., None]
            f_ = vnoise(u * .5, v * .7, i + 31)
            c[(f_ > .72) & (t > .3)] += np.array([.016, .002, .010])      # sun-bleached and rain-dark fields
            c[(f_ < .22) & (t > .3)] += np.array([-.022, .002, -.004])
            c[step_line(rw, vv, rg, nn)] = lo - dL * .035
            moss(c, w & (nn[..., 2] > .3), X, Y, i + 34)
        elif q['k'] == 'marble':                                  # polished slabs in two tones, a small stone set into every corner
            r0, w_ = q['rot'], q['w']
            uu, vv = (u * np.cos(r0) - v * np.sin(r0)) / w_, (u * np.sin(r0) + v * np.cos(r0)) / w_
            iu, iv = np.floor(uu + 1e-4).astype(np.int64), np.floor(vv + 1e-4).astype(np.int64)
            a, b, m, d_ = hx(q['a']), hx(q['b']), hx(q['m']), hx(q['d'])
            t = hsh(iu, iv, i)
            c = np.where(((iu + iv) & 1)[..., None] == 0, a, b).copy()
            c += dL * (np.where(t < .20, -.014, 0) + np.where(t > .82, .012, 0))[..., None]
            ve_ = vnoise(uu * 2.1 + .8 * vnoise(vv * 2, uu, i + 3) + 9 * t, vv * 5.2 + 7 * t, i + 2)       # veins, one direction per slab
            c[(np.abs(ve_ - .5) < .022)] += np.array([-.018, .002, -.002])
            lu = step_line(iu, uu * w_, rg, nn)
            lv_ = step_line(iv, vv * w_, rg, nn) & ~lu
            c[lu | lv_] = m
            cu, cv = np.abs(uu - np.rint(uu)) * w_, np.abs(vv - np.rint(vv)) * w_
            dot = (cu < .155) & (cv < .155)
            c[dot] = d_
            c[dot & ((cu > .115) | (cv > .115))] = d_ - dL * .06
            cell[S][w] = ((iu * 100003 + iv) * 512 + i)[w]
            joint[S][w] = (lu | lv_)[w]
        elif q['k'] == 'scale':                                    # fish-scale mosaic: rounded tiles in rows that wind outwards
            fu, fv = u / q['w'], v / q['h']
            j = np.floor(fv + 1e-4).astype(np.int64)
            c0 = np.rint(fu - .5 * (j & 1)).astype(np.int64)
            du, dv = fu - .5 * (j & 1) - c0, fv - j
            rho = np.sqrt((du / .5) ** 2 + dv ** 2)
            ins = rho < 1
            c1 = np.rint(fu - .5 * ((j + 1) & 1)).astype(np.int64)
            ro_, co_ = np.where(ins, j, j + 1), np.where(ins, c0, c1)
            pal_ = np.stack([hx(h) for h in q['cols']])
            t = hsh(ro_, co_ % q.get('n', 1 << 20), i)
            if 'polar' in q:                                       # rows that wind outwards: the colour follows the distance from the middle
                K_, kv, b_, r0_, r1_ = q['polar']
                rt_ = np.exp(ro_ * kv / K_ + b_ * (co_ + .5 * (ro_ & 1)) / K_)
                g_ = np.clip((rt_ - r0_) / (r1_ - r0_) + (t - .5) * q.get('mix', .2), 0, .9999) * len(pal_)
            else:
                g_ = np.clip((ro_ + (t - .5) * q.get('mix', 2.6) - q['v0']) / (q['v1'] - q['v0']), 0, .9999) * len(pal_)
            c = pal_[g_.astype(int)].copy()
            c += dL * (np.where(hsh(co_, ro_, i + 3) < .25, -.014, 0) + np.where(hsh(co_, ro_, i + 3) > .8, .014, 0))[..., None]
            if q.get('acc'):
                c[hsh(ro_, co_ % q.get('n', 1 << 20), i + 9) < q.get('pa', .03)] = hx(q['acc'])
            c[ins & (rho > .80)] += dL * .026                       # the rim catches light
            c[~ins & (np.hypot((fu - .5 * (j & 1) - c0) / .5, dv) < 1.10)] -= dL * .022
            id_ = ro_ * 100003 + co_
            ln = np.zeros(w.shape, bool)
            ln[:-1] |= (id_[:-1] != id_[1:]) & (rg[:-1] == rg[1:])
            ln[:, :-1] |= (id_[:, :-1] != id_[:, 1:]) & (rg[:, :-1] == rg[:, 1:])
            c[ln] = c[ln] * .25 + hx(q['m']) * .75
            cell[S][w] = (id_ * 512 + i)[w]
            joint[S][w] = ln[w]
        elif q['k'] == 'sand':                                     # ripples run across the light, broken and wavy
            c = colA[S].copy()
            d_ = ps[..., 0] * .50 + ps[..., 1] * .86
            d_ = d_ + 1.3 * vnoise(ps[..., 0] * .32 + 5, ps[..., 1] * .32, i + 1) + .30 * vnoise(ps[..., 0] * 1.1, ps[..., 1] * 1.1 + 9, i + 2)
            row = np.floor(d_ / q.get('w', .60)).astype(np.int64)
            ln = step_line(row, d_, rg, nn)
            ln &= vnoise(ps[..., 0] * .42 + row * .31, ps[..., 1] * .42 + 3, i + 3) > .44
            up = np.zeros_like(ln)
            up[:-1] = ln[1:]
            c[ln] += np.array([-.046, .002, .004])
            c[up & ~ln] += np.array([.036, 0, .004])
            big_ = vnoise(ps[..., 0] * .20 + 2, ps[..., 1] * .20 + 8, i + 5)
            c[big_ > .66] += np.array([.020, 0, .006])
            c[big_ < .30] += np.array([-.024, 0, -.004])
        elif q['k'] == 'plank':
            r0 = q['rot']
            uu, vv = u * np.cos(r0) - v * np.sin(r0), u * np.sin(r0) + v * np.cos(r0)
            row = np.floor(vv / q['w'] + 1e-4).astype(np.int64)
            fu = uu / q['L'] + .37 * (row & 1)
            col = np.floor(fu).astype(np.int64)
            a, b, m = hx(q['a']), hx(q['b']), hx(q['m'])
            t = hsh(row, col, i)
            c = np.where((t < .32)[..., None], b, np.where((t > .82)[..., None], a + dL * .028, a))
            g = hsh(row, np.floor(uu / .30).astype(np.int64), i + 5)
            fv = vv / q['w'] - row
            c = c - dL * np.where((g < .20) & (fv > .30) & (fv < .62), .030, 0)[..., None]
            lr = step_line(row, vv, rg, nn)
            lc = step_line(col, fu * q['L'], rg, nn) & ~lr
            m = np.minimum(m, np.array([a[0] - .08, 9, 9]))
            c[lr] = m
            c[lc] = m
        else:
            continue
        k = w & ~direct[S]
        colA[S][k] = c[k]
        done.add(i)
    return done


# ------------------------------------------------------------------ painters: rock, falling water, open water
@njit(cache=True)
def _h3(a, b, c, s):
    x = (a * 73856093) ^ (b * 19349663) ^ (c * 83492791) ^ (s * 2654435761)
    x = (x ^ (x >> 13)) * 1274126177
    x = x ^ (x >> 16)
    return x & 0x3fffffff


@njit(parallel=True, cache=True)
def blocks(Q, mask, seed):
    """irregular blocks (nearest seed point) for every masked pixel: number of the block, and which way its border runs on screen"""
    H, W, _ = Q.shape
    idd = np.zeros((H, W), np.int64)
    dirv = np.zeros((H, W), np.uint8)
    for y in prange(H):
        for x in range(W):
            if not mask[y, x]:
                continue
            a, b, c = Q[y, x]
            ia, ib, ic = int(np.floor(a)), int(np.floor(b)), int(np.floor(c))
            d1, d2 = 1e9, 1e9
            h1 = 0
            s1 = (0., 0., 0.)
            s2 = (0., 0., 0.)
            for i in range(ia - 1, ia + 2):
                for j in range(ib - 1, ib + 2):
                    for k in range(ic - 1, ic + 2):
                        h = _h3(i, j, k, seed)
                        px = i + .12 + .76 * ((h & 1023) / 1023.)
                        py = j + .12 + .76 * (((h >> 10) & 1023) / 1023.)
                        pz = k + .15 + .70 * (((h >> 20) & 1023) / 1023.)
                        d = (px - a) ** 2 + (py - b) ** 2 + (pz - c) ** 2
                        if d < d1:
                            d2, s2 = d1, s1
                            d1, s1, h1 = d, (px, py, pz), h + 1
                        elif d < d2:
                            d2, s2 = d, (px, py, pz)
            idd[y, x] = h1
            dx, dy, dz = s2[0] - s1[0], s2[1] - s1[1], s2[2] - s1[2]
            sx, sy = (dx + dy) * 22.6, (dx - dy) * 11.3 - dz * 27.7
            dirv[y, x] = 1 if abs(sy) >= abs(sx) * .8 else 0
    return idd, dirv


def vnoise(x, y, seed):
    """smooth value noise, 0..1"""
    xi, yi = np.floor(x).astype(np.int64), np.floor(y).astype(np.int64)
    fx, fy = x - xi, y - yi
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    h = lambda a, b: hsh(a, b, seed)
    return (h(yi, xi) * (1 - fx) + h(yi, xi + 1) * fx) * (1 - fy) + (h(yi + 1, xi) * (1 - fx) + h(yi + 1, xi + 1) * fx) * fy


@njit(cache=True)
def comps(key):
    """connected areas (4 neighbours) of equal key: area number and size"""
    H, W = key.shape
    lab = np.full((H, W), -1, np.int32)
    size = []
    st = np.empty((H * W, 2), np.int32)
    n = 0
    for y in range(H):
        for x in range(W):
            if lab[y, x] >= 0:
                continue
            k = key[y, x]
            lab[y, x] = n
            st[0, 0], st[0, 1] = y, x
            t, c = 1, 0
            while t:
                t -= 1
                a, b = st[t, 0], st[t, 1]
                c += 1
                for d in range(4):
                    yy, xx = a + (d == 1) - (d == 0), b + (d == 3) - (d == 2)
                    if 0 <= yy < H and 0 <= xx < W and lab[yy, xx] < 0 and key[yy, xx] == k:
                        lab[yy, xx] = n
                        st[t, 0], st[t, 1] = yy, xx
                        t += 1
            size.append(c)
            n += 1
    return lab, np.array(size)


def absorb(lev, reg, lab, size, small):
    """crumbs smaller than 'small' pixels take the level of what surrounds them"""
    sm = size[lab] < small
    L_, V_ = [], []
    H, W = lev.shape
    for dy, dx in ((0, 1), (1, 0)):
        a, b = np.s_[:H - dy, :W - dx], np.s_[dy:, dx:]
        ok = (reg[a] == reg[b]) & (lab[a] != lab[b])
        for p, q in ((a, b), (b, a)):
            w = ok & sm[p]
            L_.append(lab[p][w])
            V_.append(lev[q][w])
    L_, V_ = np.concatenate(L_).astype(np.int64), np.concatenate(V_).astype(np.int64)
    if not len(L_):
        return lev
    v0 = V_.min()
    u, n = np.unique(L_ * 4096 + (V_ - v0), return_counts=True)
    l, v = u // 4096, u % 4096 + v0
    o = np.lexsort((-n, l))
    l, v = l[o], v[o]
    first = np.concatenate([[True], l[1:] != l[:-1]])
    best = np.full(len(size), np.iinfo(np.int64).min)
    best[l[first]] = v[first]
    t = best[lab]
    return np.where(sm & (t != np.iinfo(np.int64).min), t, lev)


def crumbs(lev, reg, small, times=2):
    for _ in range(times):
        lab, size = comps(reg.astype(np.int64) * 64 + (lev - lev.min()).astype(np.int64))
        lev = absorb(lev.astype(np.int64), reg.astype(np.int64), lab, size, small)
    return lev


def region_mean(val, idx, w):
    """mean of val over each group number (only where w)"""
    u, inv = np.unique(idx[w], return_inverse=True)
    n = np.bincount(inv).astype(np.float64)
    if val.ndim == 2:
        return (np.bincount(inv, val[w]) / n)[inv]
    return np.stack([(np.bincount(inv, val[w][:, c]) / n)[inv] for c in range(val.shape[-1])], -1)


# ------------------------------------------------------------------ small marks
def glyph(*rows):
    """D darker, d a little darker, L lighter, l a little lighter"""
    v = {'D': -.060, 'd': -.034, 'L': .055, 'l': .030}
    return [(y, x, v[c]) for y, r in enumerate(rows) for x, c in enumerate(r) if c in v]


TUFTS = [glyph('l..l.', 'dl.dl', '.d.d.'), glyph('.l...', 'ld.l.', '.d.dl'), glyph('L.L', 'dLd', '.d.'), glyph('..l', 'l.d', 'dd.'), glyph('l.l.l', 'd.d.d'), glyph('D.D', '.D.'), glyph('.D..D', 'D..D.'), glyph('d.d', 'dd.'), glyph('l..', '.l.', '.d.')]
CHIPS = [glyph('lll.', 'dddd'), glyph('.ll', 'ddd'), glyph('ddd', '..d'), glyph('dd..', '.ddd'), glyph('l', 'd', 'd'), glyph('llll', '.ddd', '...d'), glyph('d..', 'dd.', '.dd'), glyph('ll', 'dd')]


HAIR = [glyph('d....', '.dd..', '...d.'), glyph('....d', '..dd.', '.d...'), glyph('.d', '.d', 'd.', 'd.'), glyph('llll..', '..llll'), glyph('dd...', '..ddd'), glyph('d.', 'd.', '.d', '.d', '.d'), glyph('.lll', 'llll'), glyph('d', 'd', 'd')]


def stamp(L, mask, marks, sx, sy, seed, prob=.85, scale=1.0):
    rng = np.random.RandomState(seed)
    H, W = mask.shape
    ys, xs = np.where(mask)
    if not len(ys):
        return
    for gy in range(ys.min(), ys.max() + 1, sy):
        for gx in range(xs.min(), xs.max() + 1, sx):
            if rng.rand() > prob:
                continue
            y, x = gy + rng.randint(0, sy), gx + rng.randint(0, sx)
            g = marks[rng.randint(len(marks))]
            if y + 4 >= H or x + 6 >= W or not all(mask[y + a, x + b] for a, b, _ in g):
                continue
            for a, b, v in g:
                L[y + a, x + b] += v * scale


PALS = {}
PRE, MNAME = {}, {}                 # tones kept between frames (--pal), names of the materials
LOOK = {
    'day': dict(foamt=('#ffffff', '#dcf2f6', '#a8d6e4'), rock=((.018, .008, -.026), (.020, .004, .014)), fall=('#4e9dba', '#79bed2', '#a9dbe4', '#d9f1f3', '#fbffff'), foam='#dff5f0', q=.44, off=.12, oL=(.17, .17), warm='#4a2a35', cool='#173a45', green='#1f3d33', mix=.42, shade=(.965, .985, 1.05), kick=.03),
    'hall': dict(foamt=('#ffffff', '#ece6f2', '#c3bdd8'), rock=((.018, .008, -.026), (.020, .004, .014)), fall=('#4e9dba', '#79bed2', '#a9dbe4', '#d9f1f3', '#fbffff'), foam='#f2fbf0', q=.42, off=.10, oL=(.17, .17), warm='#55303a', cool='#1c4149', green='#1f3d33', mix=.44, shade=(.985, .968, 1.035), kick=.03, beam=1.0, beamq=.25, beams=.45, beamc='#ffd58a', beamlit=(.060, 1.70), glint=.16),
    # low sun over the sea: light gold and coral, shade violet
    'sunset': dict(sea=((.34, '#3f4a88'), (.42, '#5a64a6'), (.49, '#837dba'), (.56, '#ad8fbc'), (.63, '#cf9fb6'), (.71, '#e6b2b4'), (.82, '#f6cfc0'), (.95, '#ffeede')), foamt=('#fff4e4', '#f8d3bd', '#c8a0bd'), rock=((.014, .014, -.030), (.012, .010, .016)), fall=('#6a74ac', '#9a94c4', '#cfaebe', '#f4d0b6', '#fff2da'), foam='#ffe3cd', q=.44, off=.12, oL=(.14, .18), warm='#4a2030', cool='#28274e', green='#2b3338', mix=.44, shade=(.985, .955, 1.055), kick=.03),
    # moon from the left, lamps: blue, never black, warm where a lamp stands
    'night': dict(halo=(.8, ((5, .9), (12, .8)), (.15, .40), (.040, .100)), cold=True, foamt=('#c6d4f3', '#8b9fd6', '#566aac'), rock=((.0, .002, -.014), (.004, .004, .004)), fall=('#25407a', '#385694', '#5d7bba', '#8ea9dc', '#c9d8f5'), foam='#8199d8', strokes=False, q=.46, off=.05, oL=(.105, .20), warm='#2c1f3e', cool='#121f46', green='#122a40', mix=.46, shade=(.975, .985, 1.03), kick=.03, floor='#1a1f3c'),
    'dusk': dict(halo=(.8, ((5, .9), (12, .8)), (.15, .40), (.042, .105)), mirror=2.6, cold=True, foamt=('#e9e2f7', '#b9bde8', '#8089c6'), rock=((.0, .005, -.012), (.010, .008, .006)), fall=('#2b4a7a', '#4766a0', '#7a8fc8', '#b0b6e4', '#e6dcf6'), foam='#8f9ad6', q=.50, off=.05, oL=(.10, .20), warm='#2e1b35', cool='#141d40', green='#12303a', mix=.45, shade=(.98, .98, 1.04), kick=.03),
}
DIRECT = ('water', 'sea', 'stream', 'rill', 'pool', 'fall', 'foam', 'wf_', 'glass', 'harbour', 'lampglass', 'bulb', 'beam', 'mirror')
LEAFY = ('leaf', 'core', 'cherry', 'blade', 'petal')


class Passes:
    """render passes; lone pixels that look through a hairline crack are closed with their neighbour"""

    def __init__(self, z):
        self.z, self.fix = z, None
        d, o, m = z['Depth_Z'], np.rint(z['ObjectIndex_X']), np.rint(z['MaterialIndex_X'])
        r = lambda a, y, x: np.roll(np.roll(a, y, 0), x, 1)
        n = ((1, 0), (-1, 0), (0, 1), (0, -1))
        hole = np.ones(d.shape, bool)
        for y, x in n:
            hole &= (r(o, y, x) == r(o, 1, 0)) & (r(m, y, x) == r(m, 1, 0)) & (d > r(d, y, x) + .3)
        hole &= o != r(o, 1, 0)
        hole[0] = hole[-1] = hole[:, 0] = hole[:, -1] = False
        y, x = np.where(hole)
        if len(y):
            self.fix = (y, x)
            print('closed', len(y), 'pinholes')

    def __contains__(self, k):
        return k in self.z

    def __getitem__(self, k):
        a = self.z[k]
        if self.fix is not None and a.ndim == 2:
            a = a.copy()
            a[self.fix] = a[self.fix[0] - 1, self.fix[1]]
        return a


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('npz')
    ap.add_argument('out')
    ap.add_argument('--sky')
    ap.add_argument('--look', default='day')
    ap.add_argument('--debug')
    ap.add_argument('--alpha', action='store_true', help='nothing behind the things: a picture with a clear background')
    ap.add_argument('--calm', action='store_true', help='open water without strokes and foam (they are moving things of their own)')
    ap.add_argument('--pal', default='', help='tones of this file are used; if it does not exist yet, it is written')
    A = ap.parse_args()
    K = LOOK[A.look]
    if A.pal and os.path.exists(A.pal):
        PRE.update({k: v for k, v in np.load(A.pal).items()})
    z = Passes(np.load(A.npz))
    sky = np.asarray(Image.open(A.sky).convert('RGB').resize(z['Combined_A'].shape[::-1], Image.NEAREST)) if A.sky else None
    g3 = lambda n: np.stack([z[n + '_' + c] for c in 'RGB'], -1).astype(np.float64)
    ex = 2 ** float(z['exposure'])
    C, Alb, Em = (np.nan_to_num(q, nan=0, posinf=4, neginf=0) for q in (g3('Combined') * ex, g3('DiffuseColor'), g3('Emission') * ex))
    alpha = z['Combined_A'].astype(np.float64)
    mir = None
    if 'GlossyDirect_R' in z:                                   # wet paving: the mirror light is drawn later, as strokes
        nm_ = {int(k): v for k, v in json.loads(str(z['names']))['mat'].items()}
        inf_ = json.loads(str(z['info']))
        m_ = np.rint(z['MaterialIndex_X']).astype(np.int32)
        wet_ = np.isin(m_, [i for i, n in nm_.items() if inf_.get(n, {}).get('wet', 0) > 0])
        if wet_.any():
            G = np.nan_to_num((g3('GlossyDirect') + g3('GlossyIndirect')) * g3('GlossyColor') * ex, nan=0, posinf=4, neginf=0)
            mir = np.where(wet_[..., None], np.minimum(G, C), 0)
            if 'DiffuseDirect_R' in z:                          # the matte light alone, free of mirrored shapes
                Lm = np.nan_to_num((g3('DiffuseDirect') + g3('DiffuseIndirect')) * ex, nan=0, posinf=4, neginf=0)
                C = np.where(wet_[..., None], Lm * Alb, C)
            else:
                C = np.maximum(C - mir, C * .08)
    pk = C.max(-1, keepdims=True)                          # very bright light keeps its colour instead of turning white
    C = np.where(pk > 1, C / np.maximum(pk, 1e-6) ** .82, C)
    raw = C.copy()
    pk = C.max(-1, keepdims=True)
    q = C / np.maximum(pk, 1e-6)
    C = np.where(pk > 1, q + (1 - q) * np.clip((pk - 1) * .55, 0, .55), C)
    nrm = np.stack([z['Normal_' + c] for c in 'XYZ'], -1).astype(np.float64)
    pos = np.stack([z['Position_' + c] for c in 'XYZ'], -1).astype(np.float64)
    dep = z['Depth_Z'].astype(np.float64)
    mat, obj, part = (np.rint(z[k]).astype(np.int32) for k in ('MaterialIndex_X', 'ObjectIndex_X', 'part_X'))
    nm = {int(k): v for k, v in json.loads(str(z['names']))['mat'].items()}
    MNAME.update(nm)
    H, W = mat.shape
    has = lambda keys: np.isin(mat, [i for i, n in nm.items() if any(k in n.lower() for k in keys)])
    lumA = Alb @ [.2126, .7152, .0722]
    info = json.loads(str(z['info'])) if 'info' in z else {}
    direct = has(DIRECT) | (Em.max(-1) > .02) | (lumA < .004)
    leafy = has(LEAFY) & ~direct
    bg = alpha < .02
    dep = np.where(bg, 1e4, dep)
    reg = part.astype(np.int64) * 4096 + mat
    # leaf clumps: their cards count as one surface
    nn = np.where(leafy[..., None], np.array([0, 0, 1.0]), nrm)
    nn = np.nan_to_num(nn)
    ln = np.sqrt((nn ** 2).sum(-1))[..., None]
    nn = np.where(ln < .2, np.array([0, 0, 1.0]), nn / np.maximum(ln, 1e-6))

    # ---------------- plain colour in a few tones per material
    labA = oklab(np.clip(Alb, 0, 1))
    labA = smooth_in(labA, reg, nn, 1, .045, 1)
    mats = np.unique(mat[~direct])
    lvA, colA = tones(labA, np.where(direct, -1, mat), mats, lambda m, s: info.get(nm.get(m), {}).get('tones') or (1 if s < .012 else 3 if s < .03 else 4 if s < .06 else 5))
    lvA = majority(lvA, reg, 1, 1)
    for m in mats:
        w = (mat == m) & ~direct
        colA[w] = PALS[m][np.minimum(lvA[w], len(PALS[m]) - 1)]
    info = json.loads(str(z['info'])) if 'info' in z else {}
    U, V = np.nan_to_num(z['UV_U'].astype(np.float64)), np.nan_to_num(z['UV_V'].astype(np.float64))
    cell, joint = np.full((H, W), -1, np.int64), np.zeros((H, W), bool)
    draw_patterns(colA, mat, reg, nn, U, V, nm, info, direct, pos, cell, joint)
    linA = oklin(colA)

    # ---------------- light in clean steps
    L3 = C / np.maximum(Alb, .02)
    lum = np.maximum(L3 @ [.2126, .7152, .0722], 1e-4)
    f = np.concatenate([np.log2(lum)[..., None], L3 / lum[..., None]], -1)
    f = np.nan_to_num(f)
    f = smooth_in(f, np.where(leafy, part.astype(np.int64), reg), nn, 2, .60, 2)
    q, off = K['q'], K['off']
    # paving and squared stone take the light slab by slab, so pools of light end on the joints
    slab = np.isin(mat, [i for i, n in nm.items() if info.get(n, {}).get('k') == 'brick' and info[n]['h'] >= .28 or info.get(n, {}).get('k') == 'scale']) & (cell >= 0) & ~direct
    if slab.any():
        f = np.where(slab[..., None], smooth_in(f, np.where(slab, reg, -1), nn, 4, .42, 3), f)
        g_ = cell * 4096 + part
        u_, inv = np.unique(g_[slab], return_inverse=True)
        n_ = np.bincount(inv).astype(float)
        v_ = f[..., 0][slab]
        mean_ = np.bincount(inv, v_) / n_
        lo_, hi_ = np.full(len(u_), 1e9), np.full(len(u_), -1e9)
        np.minimum.at(lo_, inv, v_)
        np.maximum.at(hi_, inv, v_)
        whole = (hi_ - lo_ < 2.1 * q)[inv]
        jit = (hsh(u_ >> 12, u_ & 4095, 77) - .5) * .42 * q
        fs = f[slab]
        for c_ in range(1, 4):
            fs[:, c_] = np.where(whole, (np.bincount(inv, fs[:, c_]) / n_)[inv], fs[:, c_])
        fs[:, 0] = np.where(whole, (mean_ + jit)[inv], v_)
        f[slab] = fs
    kind = lambda k: np.isin(mat, [i for i, n in nm.items() if info.get(n, {}).get('k') == k])
    # rock: chiselled blocks, each block one flat tone (split only where a cast shadow crosses it)
    rk = kind('rock') & ~direct
    rside = rk & (nn[..., 2] < .72)
    if rk.any():
        wob = np.stack([vnoise(pos[..., 2] * .9 + 7, pos[..., 0] * .5 + pos[..., 1] * .5, 11), vnoise(pos[..., 2] * .9 + 31, pos[..., 0] * .5 - pos[..., 1] * .5, 12)], -1) - .5
        big = np.stack([(pos[..., 0] + wob[..., 0] * .9) / 1.75, (pos[..., 1] + wob[..., 1] * .9) / 1.75, (pos[..., 2] + .35 * wob[..., 0]) / 1.05], -1)
        sml = np.stack([(pos[..., 0] + wob[..., 0] * .5) / .85, (pos[..., 1] + wob[..., 1] * .5) / .85, pos[..., 2] / .50], -1)
        b1, d1 = blocks(big, rk, 5)
        b2, d2 = blocks(sml, rk, 9)
        hug = np.stack([(pos[..., 0] + wob[..., 0] * 1.2) / 3.1, (pos[..., 1] + wob[..., 1] * 1.2) / 3.1, (pos[..., 2] + .5 * wob[..., 0]) / 1.75], -1)
        b3, d3 = blocks(hug, rk, 3)
        ds_ = np.where(np.abs(nn[..., 0]) > np.abs(nn[..., 1]), pos[..., 1], pos[..., 0])
        zone = vnoise(ds_ / 3.4 + 11, pos[..., 2] / 2.6 + 5, 14)     # crevices full of small stones, calm broad faces between them
        fine, huge = zone < .36, zone > .60
        bid = np.where(fine, b2 * 3 + 1, np.where(huge, b3 * 3 + 2, b1 * 3))
        bdir = np.where(fine, d2, np.where(huge, d3, d1))
        lt_ = f[..., 0] > off - .85
        lt_ = crumbs(lt_.astype(np.int64), np.where(rk, obj.astype(np.int64) + 1, 0), 170, 3) > 0
        grp = bid * 2 + lt_
        f[rk] = np.concatenate([region_mean(f[..., 0], grp, rk)[:, None], region_mean(f[..., 1:], grp, rk)], -1)
        lb_ = oklab(linA)
        lb_[rk] = region_mean(lb_, bid, rk)
        t_ = hsh(bid, bid >> 7, 3)
        lb_[..., 0] += np.where(rk, np.select([t_ < .16, t_ < .34, t_ > .88, t_ > .70], [-.050, -.024, .040, .018], 0), 0)
        nb_ = nn.copy()                                            # the form in the shade: faces turned to the open sky are paler, faces turned away sink back
        nb_[rk] = region_mean(nn, bid, rk)
        form = nb_ @ (np.array([.30, -.62, .72]) / np.linalg.norm([.30, -.62, .72]))
        tilt = (hsh(bid, bid >> 5, 8) - .5) * .30
        lb_[..., 0] += np.where(rside, np.round((form - .38 + tilt) / .22) * .030, 0)
        w_ = rk & (np.abs(dep) < 1e3)                              # carved relief: what stands out catches light, what lies back goes deep and cool
        for sg_, am_, no_ in ((44, 1.25, .42), (22, 1.1, .24), (8, .9, .10)):
            bl_ = ndi.gaussian_filter(np.where(w_, dep, 0), sg_) / np.maximum(ndi.gaussian_filter(w_.astype(float), sg_), .04)
            cv_ = np.zeros((H, W))
            cv_[rk] = region_mean(np.clip((dep - bl_) / no_, -1.6, 1.6), bid, rk)
            k_ = np.round(np.where(rside, cv_, 0) / .5) * .5 * am_
            lb_[..., 0] -= .034 * np.where(lt_ & (k_ < 0), k_ * .35, k_)          # sunlit faces are bright enough already
            lb_[..., 2] -= .006 * np.maximum(k_, 0)
            lb_[..., 1] += .004 * np.maximum(k_, 0)
        sb = np.zeros((H, W), bool)
        sr = sb.copy()
        ok = rk & (np.abs(dep) < 1e3)
        sb[:-1] = (bid[:-1] != bid[1:]) & ok[:-1] & ok[1:] & (np.abs(dep[:-1] - dep[1:]) < .35)
        sr[:, :-1] = (bid[:, :-1] != bid[:, 1:]) & ok[:, :-1] & ok[:, 1:] & (np.abs(dep[:, :-1] - dep[:, 1:]) < .35)
        crack = np.where(bdir > 0, sb, sr) & rside
        gone = vnoise(np.arange(W)[None] / 9. + 3, np.arange(H)[:, None] / 7. + 5, 21) > .66      # cracks fade out here and there
        crack &= ~gone
        lip_ = np.zeros((H, W), bool)
        lip_[1:] = (crack & (bdir > 0))[:-1] & rside[1:]
        lip_ &= ~crack
        rockL = np.where(crack, -.105, 0) + np.where(lip_, .050, 0)
        linA = np.where(rk[..., None], oklin(lb_), linA)
    # crag: the blocks are real geometry. Every plane gets one flat tone, then broken strata, a few cracks and chips
    cg = kind('crag') & ~direct
    cragL = np.zeros((H, W))
    if cg.any():
        fd = np.select([nn[..., 2] > .80, (nn[..., 2] > .35) & (nn[..., 0] > -nn[..., 1]), nn[..., 2] > .35, nn[..., 0] > .86, -nn[..., 1] > .86], [0, 1, 2, 3, 4], 5)
        gid = np.where(cg, part.astype(np.int64) * 8 + fd + 1, 0)
        ltc = crumbs((f[..., 0] > off - .85).astype(np.int64), gid, 60, 3) > 0
        grp = gid * 2 + ltc
        f[cg] = np.concatenate([region_mean(f[..., 0], grp, cg)[:, None], region_mean(f[..., 1:], grp, cg)], -1)
        t_ = hsh(gid, gid >> 6, 3)
        lb_ = oklab(linA)
        lb_[..., 0] += np.where(cg, np.select([t_ < .18, t_ < .36, t_ > .86, t_ > .66], [-.034, -.016, .030, .014], 0), 0)
        lb_[..., 0] += np.where(cg, np.select([fd == 3, fd == 5, fd == 4], [-.060, -.018, .012], 0), 0)      # east faces lie in the shade, south faces in the sun
        for i_, n_ in nm.items():
            sea_ = info.get(n_, {}).get('sea')
            if sea_ is not None and info[n_].get('k') == 'crag':       # dark wet foot with a rim of weed
                hz_ = pos[..., 2] - sea_ - .42 * vnoise((pos[..., 0] - pos[..., 1]) * 1.3, pos[..., 2] * 0 + 2, 17)
                w1, w2 = cg & (mat == i_) & (hz_ < .20), cg & (mat == i_) & (hz_ >= .20) & (hz_ < .36)
                lb_[w1] += np.array([-.115, -.012, -.030])
                lb_[w2] += np.array([-.070, -.030, .012])
        linA = np.where(cg[..., None], oklin(lb_), linA)
        wall = cg & (nn[..., 2] < .35)
        hh = np.where(np.abs(nn[..., 0]) > np.abs(nn[..., 1]), pos[..., 1], pos[..., 0])
        pp_ = part.astype(np.int64)
        zc = (pos[..., 2] + .16 * (vnoise(hh * 1.5 + 9, pp_ * 1.37, 13) - .5)) / (.36 + .34 * hsh(pp_, pp_ >> 5, 5)) + 9 * hsh(pp_, pp_ >> 4, 6)
        zi = np.floor(zc).astype(np.int64)
        ln = step_line(zi, zc, gid, nn) & wall & (hsh(zi, pp_, 9) < .62) & (vnoise(hh * 2.1 + zi * 3.7, zi * 1.9 + pp_ % 89, 7) > .47)
        vc = (hh + .20 * (vnoise(pos[..., 2] * 2.0 + 5, pp_ * .77, 15) - .5)) / 1.05 + 9 * hsh(pp_, pp_ >> 3, 8)
        vi = np.floor(vc).astype(np.int64)
        lv_ = step_line(vi, vc, gid, nn) & wall & (hsh(vi, pp_, 10) < .42) & (vnoise(pos[..., 2] * 1.7 + vi * 2.3, vi * 1.3 + pp_ % 71, 8) > .50)
        dn_ = np.zeros((H, W), bool)
        dn_[1:] = ln[:-1] & wall[1:] & (gid[1:] == gid[:-1])
        cragL = np.where(ln | lv_, -.085, np.where(dn_, .034, 0))
    lv = np.rint((f[..., 0] - off) / q).astype(np.int32)
    lv = np.where(rk, np.rint((f[..., 0] - off) / .34) * .34 / q, lv).astype(np.float64) if rk.any() else lv
    lvf = lv
    lv = np.rint(lv).astype(np.int32)
    lv = majority(lv, np.where(leafy, part.astype(np.int64), reg), 2, 2)
    lv = np.where(leafy, lv, crumbs(lv, reg, 7)).astype(np.int32)
    lvu = np.where(rk, lvf, lv)
    tint = f[..., 1:]
    tint = smooth_in(np.concatenate([f[..., :1], tint], -1), np.where(leafy, part.astype(np.int64), reg), nn, 3, .9, 2)[..., 1:]
    tint = np.round(tint / .05) * .05
    key = K['kick']
    st = np.minimum(lv, 0)
    sh = np.stack([np.power(K['shade'][c], -st) for c in range(3)], -1)
    lit = linA * tint * (2.0 ** (lvu * q + off))[..., None] * sh

    # ---------------- things that glow, shine or flow keep their own tones
    labC = oklab(np.clip(C, 0, 1.4))
    labC = smooth_in(labC, reg, nn, 1, .05, 1)
    dm = np.unique(mat[direct & ~bg])
    lvD, colD = tones(labC, np.where(direct & ~bg, mat, -1), dm, lambda m, s: 1 if s < .008 else 4 if s < .03 else 6 if s < .08 else 9, .010, 'D')
    lvD = majority(lvD, reg, 0, 1)
    lin = np.where(direct[..., None], oklin(colD), lit)
    lab = oklab(np.clip(lin, 0, 1))
    if rk.any():
        lab[..., 0] += rockL * np.clip(lab[..., 0] / .6, .45, 1.1)
        lab[rk & ~lt_] += np.array(K['rock'][0])
        lab[rk & lt_] += np.array(K['rock'][1])
    if cg.any():
        lab[..., 0] += cragL * np.clip(lab[..., 0] / .6, .45, 1.1)
        dark_ = cg & (lv < 0)
        lab[dark_] += np.array(K['rock'][0])
        lab[cg & ~dark_] += np.array(K['rock'][1])
    X, Y = np.meshgrid(np.arange(W, dtype=np.float64), np.arange(H, dtype=np.float64))

    # ---------------- balloon silk: sewn seams with stitches, folds, pleated gold
    for bn_, bq_ in (info.get('_balloons') or {}).items():
        oi_ = [int(i) for i, n in json.loads(str(z['names']))['obj'].items() if n == bn_]
        w_ = np.isin(obj, oi_) & np.isin(mat, [i for i, n in nm.items() if n.startswith('silk_')])
        if not w_.any():
            continue
        ys_, xs_ = np.where(w_)
        S_ = np.s_[max(0, ys_.min() - 1):ys_.max() + 2, max(0, xs_.min() - 1):xs_.max() + 2]
        w_, p_, rg_, nn_, mt_ = w_[S_], pos[S_], reg[S_], nn[S_], mat[S_]
        zz_ = p_[..., 2] - bq_['z']
        am_ = info.get('_sway', 0.0) if bn_ == info.get('_swayer') else 0.0
        f0_, f1_ = info.get('_swayz', (0., 1.))
        sh_ = am_ * .7071 * np.clip((p_[..., 2] - f0_) / (f1_ - f0_), 0, 1) ** 1.25
        px_, py_ = p_[..., 0] - bq_['x'] - sh_, p_[..., 1] - bq_['y'] - sh_
        pr_ = np.array(bq_['prof'])
        al_ = np.concatenate([[0], np.cumsum(np.hypot(*(pr_[1:] - pr_[:-1]).T))])
        s_ = np.interp(zz_, pr_[:, 1], al_)
        g_ = (np.arctan2(py_, px_) - bq_['rot']) / (2 * np.pi) * bq_['gores']
        gi_ = np.floor(g_).astype(np.int64)
        gf_ = g_ - gi_
        big_ = bq_['R'] > 5
        gold_ = np.isin(mt_, [i for i, n in nm.items() if n.startswith('silk_gold')])
        d_ = np.zeros(w_.shape)
        sp_ = 1.42 if big_ else .30 * bq_['R'] + .25
        kk_ = s_ / sp_ + (.5 * (gi_ % 2) if big_ else 0)
        ki_ = np.floor(kk_).astype(np.int64)
        ln_ = step_line(ki_, kk_ * sp_, rg_, nn_) & w_ & ~gold_
        up_ = np.zeros_like(ln_)
        up_[:-1] = ln_[1:]
        up_ &= w_ & ~ln_
        xx_ = X[S_].astype(np.int64)
        d_[ln_] -= .046
        d_[up_ & (xx_ % 4 < 2)] += .038
        if big_:                                                # soft folds that run down the cloth, light edge first
            n1_ = vnoise(gf_ * 6.5 + gi_ * 13.7, s_ * .85 + gi_ * 3.1, 71)
            fo_ = (np.abs(n1_ - .5) < .045) & (vnoise(gf_ * 2.2 + gi_ * 5.3, s_ * .8, 72) > .54) & w_ & ~gold_ & ~ln_
            d_[fo_] -= .030
            le_ = np.zeros_like(fo_)
            le_[:, :-1] = fo_[:, 1:]
            d_[le_ & ~fo_ & w_ & ~gold_] += .026
        e_ = .085 if big_ else .12
        d_[(gf_ < e_) & w_ & ~gold_] -= .030
        d_[(gf_ > 1 - e_) & w_ & ~gold_] += .030
        pl_ = step_line(np.floor(g_ * (11 if big_ else 5)).astype(np.int64), g_ * (11 if big_ else 5), rg_, nn_) & w_ & gold_ & (zz_ < pr_[-1, 1] * .97)
        d_[pl_] -= .050
        lab[S_][..., 0][w_] += (d_ * np.clip(lab[S_][..., 0] / .6, .45, 1.1))[w_]

    # ---------------- falling water: upright strokes in five tones
    fl = kind('fall')
    if fl.any():
        e = np.concatenate([oklab(np.clip(C, 0, 1.4)), np.ones((H, W, 1))], -1)
        e = smooth_in(e, reg, nn, 3, .5, 3)[..., 0]
        wv = 2.2 * vnoise(X / 26, Y / 40, 4)
        s_ = .52 * vnoise((X + wv) / 3.2, Y / 30, 5) + .30 * vnoise((X + wv) / 1.35, Y / 15, 6) + .18 * vnoise(X / 9, Y / 60, 7)
        lo_, hi_ = np.percentile(e[fl], 8), np.percentile(e[fl], 92)
        k_ = np.clip((e - lo_) / (hi_ - lo_ + 1e-6), 0, 1)
        t_ = np.digitize(s_ * .78 + k_ * .42, [.33, .46, .60, .76])
        ton = np.stack([oklab(srgb2lin(hex3(h))) for h in K['fall']])
        lab[fl] = ton[t_[fl]]

    # ---------------- foam: three tones, bright on top, no hard outline
    fm = kind('foam')
    if fm.any():
        ton = np.stack([oklab(srgb2lin(hex3(h))) for h in K['foamt']])
        h_ = nrm[..., 2] - .25 * nrm[..., 0] - .10 * nrm[..., 1]
        t_ = np.digitize(-h_, [-.52, -.02])
        dn_ = np.zeros((H, W), bool)
        dn_[:-1] = fm[:-1] & (part[:-1] != part[1:]) & (dep[1:] - dep[:-1] > .10)
        t_ = np.where(dn_, 2, t_)
        lab[fm] = ton[t_[fm]]

    # ---------------- open water: calm tones, level strokes, pale line where it meets the land
    wt = kind('water')
    if wt.any():
        r_ = np.where(wt, 7, 0)
        ww = np.concatenate([labC, np.zeros((H, W, 1))], -1)[..., :3]
        ww = smooth_in(ww, r_, np.broadcast_to(np.array([0, 0, 1.0]), ww.shape).copy(), 4, .075, 4)
        ww[..., 0] += .030 * (vnoise(X / 46, Y / 13, 31) - .5) + .022 * (vnoise(X / 17, Y / 5, 32) - .5)
        lq = np.rint(ww[..., 0] / .042).astype(np.int32)
        lq = crumbs(np.where(wt, lq, 0), r_, 14, 3)
        ab = np.round(ww[..., 1:] / .012) * .012
        g_ = np.where(wt, lq, -1)
        lab[wt] = np.concatenate([(lq[wt] * .042)[:, None], region_mean(ab, comps(g_)[0], wt)], -1)
        if K.get('sea'):                                       # the sky lies on the water: its colours from deep to shallow
            rp = np.array([[t, *oklab(srgb2lin(hex3(h)))] for t, h in K['sea']])
            sw_ = wt & np.isin(mat, [i for i, n in nm.items() if info.get(n, {}).get('sea')])
            v_ = lab[..., 0]
            lab[sw_] = np.stack([np.interp(v_[sw_], rp[:, 0], rp[:, c]) for c in (1, 2, 3)], -1)
        if K.get('cold'):                                      # dark water stays blue-green, even under a warm vault
            m_ = wt & (lab[..., 0] < .46) & (lab[..., 2] > -.004)
            lab[m_, 2] = -.022
            lab[m_, 1] = np.minimum(lab[m_, 1], -.018)
        # mirrored lights: broken level strokes over calm water instead of soft patches
        if K.get('strokes', True):
            Lw = lab[..., 0]
            er = ndi.minimum_filter(np.where(wt, Lw, 9.), (7, 71))
            base_ = ndi.maximum_filter(np.where(wt, er, -9.), (7, 71))
            s_ = np.where(wt, Lw - base_, 0)
            hot_ = wt & (s_ > .05)
            cold = (wt & ~ndi.binary_dilation(hot_, iterations=1)).astype(float)
            nw = ndi.gaussian_filter(cold, (5, 16))
            fill = np.stack([ndi.gaussian_filter(np.where(cold > 0, lab[..., c], 0), (5, 16)) for c in range(3)], -1) / np.maximum(nw, 1e-3)[..., None]
            fill = np.where((nw > .02)[..., None], fill, np.dstack([base_, lab[..., 1], lab[..., 2]]))
            fill[..., 0] = np.round(fill[..., 0] / .042) * .042
            yi, xi = Y.astype(int), X.astype(int)
            sway = np.rint(1.6 * np.sin(Y * .85 + X / 47.)).astype(int)
            xs_ = np.clip(xi + sway, 0, W - 1)
            ok_ = hot_ & wt[yi, xs_]
            src_, ss_ = np.where(ok_[..., None], lab[yi, xs_], lab), np.where(ok_, s_[yi, xs_], s_)
            th = .045 + np.array([.0, .10, .24])[yi % 3] + .13 * dash(X, Y, 11., 71)
            on = hot_ & (ss_ > th) & ~((yi % 4 == 2) & (dash(X, Y, 8., 73) < .55))
            lab[hot_] = np.where(on[..., None], src_, fill)[hot_]
        ad = np.zeros((H, W))
        rng = np.random.RandomState(17)
        ys, xs = np.where(wt)
        for gy in range(ys.min(), 0 if A.calm else ys.max() + 1, 6):
            for gx in range(xs.min(), xs.max() + 1, 22):
                y, x = gy + rng.randint(0, 6), gx + rng.randint(0, 22)
                n_ = rng.randint(4, 15)
                if y + 2 >= H or x + n_ + 4 >= W or not wt[y, x:x + n_ + 3].all():
                    continue
                den = float(vnoise(np.array([x / 90.]), np.array([y / 34.]), 40)[0])
                if rng.rand() > .16 + 1.15 * max(0, den - .36):
                    continue
                v_ = .062 if rng.rand() < .70 else -.040
                ad[y, x:x + n_] += v_
                if rng.rand() < .5 and wt[y + 1, x + 2:x + n_ + 3].all():
                    ad[y + 1, x + n_ // 2:x + n_ + rng.randint(0, 4)] += v_ * .62
        lab[..., 0] += ad * np.clip(lab[..., 0] / .62, .5, 1.15)
        land_ = ~wt & ~bg
        sh_ = np.zeros((H, W), bool)
        for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (2, 0)):
            sh_ |= np.roll(np.roll(land_, dy, 0), dx, 1) & (np.abs(np.roll(np.roll(dep, dy, 0), dx, 1) - dep) < .45)
        sh_ &= wt & (vnoise(X / 5, Y / 4, 44) > .34) & (not A.calm)
        lab[sh_] = lab[sh_] * .35 + oklab(srgb2lin(hex3(K['foam']))) * .65

    # ---------------- small marks
    gr = kind('grass') & ~direct
    flat_ = np.zeros((H, W), bool)
    flat_[:-1, :-1] = (reg[:-1, :-1] == reg[1:, :-1]) & (reg[:-1, :-1] == reg[:-1, 1:])
    shade_ = np.clip((lab[..., 0] - .25) / .35, .35, 1)
    add = np.zeros((H, W))
    stamp(add, gr & (nn[..., 2] > .6), TUFTS, 10, 7, 3)
    stamp(add, rk, CHIPS, 15, 11, 5, .8)
    stamp(add, cg & (nn[..., 2] < .35), CHIPS, 21, 14, 6, .75)
    pl = kind('plaster') & ~direct & (np.hypot(nn[..., 0], nn[..., 1]) > .8)
    stamp(add, pl, HAIR, 38, 27, 6, .55)
    lab[..., 0] += add * shade_
    # grass grows a little over its edges
    rng = np.random.RandomState(9)
    r1 = rng.rand(H, W)
    ground = (nn[..., 2] > .9) & ~leafy
    for k in (1, 2):
        up = np.zeros((H, W), bool)
        up[k:] = gr[:-k]
        src = np.zeros_like(lab)
        src[k:] = lab[:-k]
        w = up & ~gr & ground & (r1 < (.62 if k == 1 else .24)) & ~direct
        lab[w] = src[w] - np.array([.045, 0, 0])

    # ---------------- outlines, creases, contact shade
    gap, side, contact, crease, behind = edges(part, mat, obj, dep, nn, pos)
    same = ndi.maximum_filter(part, 3) == ndi.minimum_filter(part, 3)
    thick = ndi.distance_transform_cdt(same, 'chessboard').astype(np.float32)
    mx = ndi.maximum(thick, part, np.arange(part.max() + 1))
    thin = np.asarray(mx)[part] < 1
    L = lab[..., 0]
    tl = lambda h: oklab(srgb2lin(hex3(h)))
    warm, cool, green = tl(K['warm']), tl(K['cool']), tl(K['green'])
    hue = np.where(leafy[..., None], green, np.where((lab[..., 2] < .005)[..., None], cool, warm))
    ink = lab.copy()
    ink[..., 0] = K['oL'][0] + K['oL'][1] * L
    ink[..., 1:] = lab[..., 1:] * (1 - K['mix']) + hue[..., 1:] * K['mix']
    lb = lab.reshape(-1, 3)[behind]
    selfsame = leafy & (np.asarray(leafy).reshape(-1)[behind])
    stg = np.clip((gap - .10) / .35, 0, 1) * .95
    stg = np.where(selfsame, np.clip((gap - .25) / .6, 0, 1) * .55, stg)
    stg = np.where(thin, stg * .30, stg)
    stg = np.where(direct & (Em.max(-1) > .5), stg * .35, stg)
    stg = np.where(fm, 0, stg)
    if wt.any():
        stg = np.where(wt & ndi.binary_dilation(bg, iterations=1), 0, stg)      # the far sea melts into the sky without a line
    on = (stg > .35).astype(np.uint8)
    lone = (on > 0) & (ndi.convolve(on, np.ones((3, 3), np.uint8), mode='constant') <= 1)
    stg = np.where(lone, 0, stg)
    out = lab * (1 - stg[..., None]) + ink * stg[..., None]
    # contact shade: the surface behind a raised detail gets a soft line
    dn = np.zeros((H, W))
    for dy, dx in ((0, 1), (1, 0), (0, -1), (-1, 0)):
        d2 = np.roll(np.roll(dep, dy, 0), dx, 1) - dep
        p2 = np.roll(np.roll(part, dy, 0), dx, 1) != part
        rr_ = rk & np.roll(np.roll(rk, dy, 0), dx, 1)
        dn = np.maximum(dn, np.where(p2 & (d2 < np.where(rr_, -.20, -.012)) & (d2 > -.45), 1.0, 0))
    out[..., 0] -= np.where((dn > 0) & (stg < .1) & ~direct, .055 + .03 * (A.look == 'day'), 0)
    top = nn[..., 2] > .75
    out[..., 0] += np.where((crease > 0) & top & (stg < .1) & ~direct & ~leafy & (lv >= -1), K['kick'], 0)
    out[..., 0] -= np.where((crease < 0) & (stg < .1) & ~direct & ~leafy, .035, 0)
    glassy = np.zeros((H, W), bool)                        # empty sky that glass or light passes in front of
    if 'panen_X' in z:                                     # glass: a clean tint and a few slanted glints
        pa = np.clip(np.nan_to_num(z['panen_X'].astype(np.float64)), 0, .85)
        pg = pa > .01
        if pg.any():
            tint_ = np.stack([np.nan_to_num(z['pane_' + c].astype(np.float64)) for c in 'RGB'], -1)
            ol = oklin(out)
            if sky is not None:                                    # the sky seen through the glass
                ol = np.where(bg[..., None], srgb2lin(sky / 255.), ol)
            ol = ol * (1 - pa[..., None]) + tint_ * (.35 + .65 * np.clip(lum_scene(ol), 0, 1))[..., None]
            yy_, xx_ = np.mgrid[0:H, 0:W]
            k_ = (xx_ + 2 * yy_).astype(np.float64)
            gp_ = K.get('glintp', (97, .55, 5, 9, .0))                 # spacing, how rare, width, spread, thinnest pane that shines
            cg_ = np.floor(k_ / gp_[0]).astype(np.int64)
            ph = k_ - cg_ * gp_[0]
            w1 = gp_[2] + (hsh(cg_, cg_ * 0, 5) * gp_[3])
            seg = vnoise(yy_ / 23. + cg_ * 3.7, cg_ * 1.0, 8) > gp_[1]
            gl = pg & (pa > gp_[4]) & seg & ((ph < w1) | ((ph > w1 + 4) & (ph < w1 + 6)))
            ol = np.where(gl[..., None], ol + (np.array([1, 1, .96]) - ol) * K.get('glint', .13), ol)
            glassy |= pg
            out = oklab(np.clip(ol, 0, 1.2))
    if 'beam_X' in z:                                      # sunbeams: flat, soft-edged sheets of light in a few steps
        bv = np.nan_to_num(z['beam_X'].astype(np.float64))
        if (bv > .01).any():
            if K.get('beamm'):                             # render noise must not decide on which side of a step a pixel falls
                bv = ndi.median_filter(bv, K['beamm'])
            e_ = ndi.gaussian_filter(bv, K.get('beams', 1.0))
            k_ = np.floor(e_ / K.get('beamq', .16) + K.get('beamd', .34) * (dash(X, Y, 9., 91) - .5) + K.get('beamo', .5)) * K.get('beamq', .16)
            k_ = np.clip(k_, 0, 1.2) * K.get('beam', .30)
            ol = oklin(out)
            if sky is not None:
                ol = np.where((bg & ~glassy)[..., None], srgb2lin(sky / 255.), ol)
            bc_ = srgb2lin(hex3(K.get('beamc', '#ffe6b0')))
            if K.get('beamlit'):                               # the things in the beam are lit up: colours stay rich, lines stay dark
                a_, m_ = K['beamlit']
                ol = ol * (1 + (m_ - 1) * (k_ * (1 - .55 * np.clip(lum_scene(ol), 0, 1)))[..., None]) + bc_ * (a_ * k_)[..., None]
            else:
                ol = ol + (bc_ - ol * .55) * (k_ * (1 - .35 * np.clip(lum_scene(ol), 0, 1)))[..., None]
            glassy |= k_ > 0
            out = oklab(np.clip(ol, 0, 1.2))
    if mir is not None:                                    # reflections: broken level strokes, cut by the joints, slab by slab
        wt_ = (mir.max(-1) > 0) & ~direct
        ms = np.stack([ndi.gaussian_filter(mir[..., c], (4.5, 1.2)) for c in range(3)], -1)
        nw = ndi.gaussian_filter(wt_.astype(float), (4.5, 1.2))[..., None]
        ms = ms / np.maximum(nw, .25)
        gl_ = ms.max(-1)
        slab_ = hsh(cell, cell >> 9, 21)
        s_ = np.minimum(gl_ * K.get('mirror', 1.0) * (.45 + 1.0 * slab_), .70)
        gate = np.array([.05, .42, .80])[(Y.astype(int)) % 3]
        th = .16 + .46 * gate + .30 * dash(X, Y, 8., 51)
        on1, on2 = wt_ & ~joint & (s_ > th), wt_ & ~joint & (s_ > th * 1.9 + .10)
        on1 &= stg < .3
        on2 &= stg < .3
        hue_ = oklab(ms / np.maximum(gl_[..., None], 1e-4) * .92)
        out = np.where(on1[..., None], out * .66 + hue_ * .34, out)
        out = np.where(on2[..., None], out * .55 + hue_ * .45, out)
    if K.get('halo'):                                      # lamps: two soft steps with broken edges
        hot = np.where(Em.max(-1, keepdims=True) > K['halo'][0], np.clip(Em, 0, 3.0), 0)
        g_ = sum(np.stack([ndi.gaussian_filter(hot[..., c], sg_) for c in range(3)], -1) * a_ for sg_, a_ in K['halo'][1])
        v_ = g_.max(-1)
        st_ = np.digitize(v_ * (.62 + .76 * dash(X, Y, 5., 61)), K['halo'][2])
        hc = g_ / np.maximum(v_[..., None], 1e-5)
        add = np.take(np.array((0,) + tuple(K['halo'][3])), st_)
        lit_ = Em.max(-1) > .35
        ol = oklin(out)
        ol = ol + hc * (add * np.where(lit_, 0, 1))[..., None] * (1 - np.clip(ol, 0, 1)) * (.35 + 1.6 * np.clip(ol, 0, .4))
        out = oklab(np.clip(ol, 0, 1.2))
    rgb = lin2srgb(oklin(out))
    floor_ = hex3(K.get('floor', '#1c1626'))                   # the darkest tone is a deep plum, never black
    dk = np.clip(1 - rgb.max(-1, keepdims=True) / .16, 0, 1)
    rgb = np.maximum(rgb, floor_ * (.55 + .45 * dk))
    if sky is None:
        rgb = np.where(bg[..., None], 0, rgb)
    im = (np.clip(rgb, 0, 1) * 255 + .5).astype(np.uint8)
    if sky is not None:
        s = sky
        alpha = np.where(bg & glassy, 1.0, alpha)
        a = alpha[..., None]
        lo = np.where(a > .98, im, 0)
        mixd = (lin2srgb(np.clip(C, 0, 1)) * 255 + s * (1 - a)).clip(0, 255).astype(np.uint8)
        im = np.where(a > .98, im, np.where(a < .02, s, mixd)).astype(np.uint8)
        if K.get('crisp'):                                 # no half pixels along the open water: a pixel belongs to the thing or to the sea
            im = np.where(((obj > 0) | (bg & glassy))[..., None], (np.clip(rgb, 0, 1) * 255 + .5).astype(np.uint8), s).astype(np.uint8)
    im[0], im[-1] = im[1].copy(), im[-2].copy()                 # no ink or foam along the edge of the picture
    im[:, 0], im[:, -1] = im[:, 1].copy(), im[:, -2].copy()
    if A.alpha:
        im = np.dstack([im, np.where(bg, 0, 255).astype(np.uint8)])
        im[bg] = 0
    Image.fromarray(im).save(A.out)
    if A.pal and not os.path.exists(A.pal):
        np.savez(A.pal, **PRE)
    print('tones', len(np.unique(im.reshape(-1, im.shape[-1]), axis=0)), 'outline share', round(float((stg > .5).mean()), 3))
    if A.debug:
        Image.fromarray(((lv - lv.min()) * 255 / (lv.max() - lv.min())).astype(np.uint8)).save(A.debug)


if __name__ == '__main__':
    main()
