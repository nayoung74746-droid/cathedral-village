"""pvcomp - puts a living scene together, pixel by pixel.

  C = Comp(place.npz, passes_dir, name, mood, look)
  rgb, depth, own = C.paint(state)          state 0: still, 1: leaning in the wind, 2: swinging back

base picture (pixelized 3D without its small things)  +  every finished sprite 1:1, in the light that really arrives there.
Light on a sprite = its painted colour x (light now / light it was painted in), in a few clean steps, never blurred.
What stands in front is decided by the distance of every single pixel, so nothing floats or cuts through.
"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from flowback import lin, srgb
from pvplace import KX, KY, KZ, R2, SCR

LUM = np.array([.2126, .7152, .0722])
STEP = .36                                   # one step of light, in stops


def quiet(lv, m, times=2):
    """no lone pixels: a step that disagrees with most of its neighbours joins them"""
    for _ in range(times):
        vals = np.unique(lv[m])
        if len(vals) < 2:
            break
        n = np.stack([ndi.uniform_filter(((lv == v) & m).astype(np.float32), 3) for v in vals])
        own = np.take_along_axis(n, np.searchsorted(vals, np.where(m, lv, vals[0]))[None], 0)[0]
        lv = np.where(m & (own < .34), vals[n.argmax(0)], lv)
    return lv


class Comp:
    def __init__(s, place, d, name, mood, look, ref=None, base=None):
        z = np.load(place)
        s.rgba, s.lit = z['rgba'], z['lit']
        s.items, s.lights, s.slabs = (json.loads(str(z[k])) for k in ('items', 'lights', 'slabs'))
        s.dm = {k: z[k] for k in z.files if k[0] == 'd' and k[1:].isdigit()}
        s.mood, s.look = mood, look
        s.night = mood in ('night', 'twilight')
        f = lambda n: os.path.join(d, '%s_%s.npz' % (name, n))
        b = np.load(f('base_' + mood))
        g3 = lambda q, n, c: np.stack([q[n + '_' + k] for k in c], -1).astype(np.float32)
        s.pos, s.nrm = g3(b, 'Position', 'XYZ'), g3(b, 'Normal', 'XYZ')
        s.hit = b['Combined_A'] > .02
        s.H, s.W = s.hit.shape
        s.d0 = np.where(s.hit, (s.pos[..., 0] - s.pos[..., 1]) * R2, -1e4).astype(np.float32)
        s.mat = np.rint(b['MaterialIndex_X']).astype(np.int32)
        s.names = json.loads(str(b['names']))
        s.obj = np.rint(b['ObjectIndex_X']).astype(np.int32)
        ex = 2 ** float(b['exposure'])
        s.gl = np.nan_to_num(g3(b, 'Combined', 'RGB') * ex / np.maximum(g3(b, 'DiffuseColor', 'RGB'), .02)).clip(1e-4, 40)       # light on the ground
        s.base = np.asarray(Image.open(base or os.path.join(d, '%s_base_%s.png' % (name, mood))).convert('RGB'))
        s.L, s.R = {}, {}
        for c in ('small', 'big', 'shape'):
            for t, n in ((s.L, c + '_' + mood), (s.R, (ref or 'ref') + '_' + c)):
                q = np.load(f(n))
                t[c] = (np.nan_to_num(q['L']).clip(1e-4, 40), q['sid'], q['hit'] if 'hit' in q.files else q['sid'] != 0)
        # the light an open lawn has in the morning
        m = np.load(f('base_morning')) if mood != 'morning' else b
        al, up = g3(m, 'DiffuseColor', 'RGB'), m['Normal_Z'] > .95
        fl = (g3(m, 'Combined', 'RGB') * ex / np.maximum(al, .02))[up & (al @ LUM > .05)]
        k = fl @ LUM
        s.flat = np.median(fl[(k > np.percentile(k, 60)) & (k < np.percentile(k, 95))], 0)
        s.cache, s.F = {}, {}

    # ---------------- light
    def ratio(s, Lm, Lr, m):
        """few clean steps of brightness, and the change of hue"""
        a, b = np.log2(np.maximum(Lm @ LUM, 1e-5)), np.log2(np.maximum(Lr @ LUM, 1e-5))
        f = a - b
        w = m.astype(np.float32)
        sm = lambda q, r: ndi.gaussian_filter(np.where(m, q, 0), r) / np.maximum(ndi.gaussian_filter(w, r), 1e-3)
        f = np.where(m, .35 * f + .65 * sm(f, .9), 0)
        lv = np.rint(f / STEP)
        lv = quiet(lv, m)
        k = lv * STEP
        k = np.where(k > 0, .85 * np.log2(1 + (2 ** k - 1) * .75), k)                       # the painting is lit already: more light, but not chalk
        hu = lambda L: L / np.maximum(L @ LUM, 1e-4)[..., None]
        t = np.stack([sm((hu(Lm) / hu(Lr))[..., c], 1.6) for c in range(3)], -1)
        t = np.round(t / .06) * .06
        return (2.0 ** k)[..., None] * t

    def shade(s, a, F):
        """painted colour (0..255) under factor F"""
        q = lin(a.astype(np.float32)) * F
        p = q.max(-1, keepdims=True)
        q = np.where(p > 1, q / np.maximum(p, 1e-6) + (1 - q / np.maximum(p, 1e-6)) * np.clip((p - 1) * .5, 0, .5), q)
        r = srgb(q)
        fl = np.array([26, 31, 60.]) if s.night else np.array([28, 22, 38.])
        dk = np.clip(1 - r.max(-1, keepdims=True) / 44., 0, 1)
        return np.maximum(r, fl * (.55 + .45 * dk))

    def picture(s, i):
        """item i in its light: RGBA"""
        if i in s.cache:
            return s.cache[i]
        it = s.items[i]
        x, y, w, h = it['rect']
        a = s.rgba[y:y + h, x:x + w]
        m = a[..., 3] > 0
        if it['cls'] == 'stamp':
            sx = int(np.clip(it['X0'] + it['ax'], 1, s.W - 2))
            if it.get('slab'):
                b = s.slabs[it['slab'] - 1]
                sy = int(round(it['Y0'] + it['ay'] + (it['z'] - b['z']) * KZ))
                Lq, sid, _ = s.L['small']
                r = np.s_[max(0, sy - 4):sy + 5, max(0, sx - 4):sx + 5]
                ok = sid[r] == -it['slab']
                if ok.any():
                    Lm, Lr = np.median(Lq[r][ok], 0), np.median(s.R['small'][0][r][s.R['small'][1][r] == -it['slab']], 0) if (s.R['small'][1][r] == -it['slab']).any() else s.flat
                else:
                    Lm = Lr = None
            else:
                sy = int(np.clip(it['Y0'] + it['ay'], 1, s.H - 2))
                Lm, Lr = s.gl[sy, sx], s.flat
            if Lm is None:
                F = getattr(s, 'lastF', np.ones(3))
            else:
                k = np.log2(Lm @ LUM) - np.log2(Lr @ LUM)
                k = np.clip(np.rint(k / STEP) * STEP, -6, .7)
                t = np.round((Lm / (Lm @ LUM)) / (Lr / (Lr @ LUM)) / .06) * .06
                F = 2 ** k * t
                s.lastF = F
            o = s.shade(a[..., :3], F)
        else:
            Y0, X0 = it['Y0'], it['X0']
            ys, xs = np.mgrid[Y0:Y0 + h, X0:X0 + w]
            inn = (ys >= 0) & (ys < s.H) & (xs >= 0) & (xs < s.W)
            yc, xc = ys.clip(0, s.H - 1), xs.clip(0, s.W - 1)
            Lq, sid, hit = s.L[it['cls']]
            Rq, rid, rhit = s.R[it['cls']]
            if it['cls'] == 'shape':
                ok, rk = inn & hit[yc, xc] & m, inn & rhit[yc, xc] & m
            else:
                ok, rk = inn & (sid[yc, xc] == i + 1), inn & (rid[yc, xc] == i + 1)
            both = ok & rk
            if both.sum() < 3:
                F = np.ones((h, w, 3)) * (getattr(s, 'meanF', {}).get(it['cls'], np.ones(3)))
            else:
                j = ndi.distance_transform_edt(~both, return_distances=False, return_indices=True)
                Lm, Lr = Lq[yc, xc][j[0], j[1]], Rq[yc, xc][j[0], j[1]]
                lo = .26 * np.median((Lm @ LUM)[both])                                      # a rim that touches rock or ground gets no light of its own: never black
                Lm = Lm * np.maximum(1, lo / np.maximum(Lm @ LUM, 1e-6))[..., None]
                lr = .50 * np.median((Lr @ LUM)[both])                                       # the same for the light it was painted in: else that rim turns white
                Lr = Lr * np.maximum(1, lr / np.maximum(Lr @ LUM, 1e-6))[..., None]
                F = s.ratio(Lm, Lr, m)
                if not hasattr(s, 'meanF'):
                    s.meanF = {}
                s.meanF[it['cls']] = np.median(F[m], 0)
                s.F[i] = np.median(F[m], 0)
            o = s.shade(a[..., :3], F)
        o = np.dstack([np.clip(np.rint(o), 0, 255), m * 255]).astype(np.uint8)
        o[~m] = 0
        s.cache[i] = o
        return o

    def tint(s, x, y, n=4, cls=('small', 'big')):
        """the light that finished sprites have around this place of the picture, for things drawn by hand"""
        k = [i for i in s.F if s.items[i]['cls'] in cls]
        c = np.array([(s.items[i]['X0'] + s.items[i]['ax'], s.items[i]['Y0'] + s.items[i]['ay']) for i in k])
        o = np.argsort(np.hypot(*(c - (x, y)).T))[:n]
        return np.median([s.F[k[j]] for j in o], 0)

    def drawn(s, a, F):
        """a hand-drawn picture (RGBA) in light F"""
        o = a.copy()
        o[..., :3] = np.clip(np.rint(s.shade(a[..., :3], np.broadcast_to(F, a.shape[:2] + (3,)))), 0, 255)
        o[a[..., 3] == 0] = 0
        return o

    def dist(s, i):
        """distance of every pixel of item i (larger = nearer to us)"""
        it = s.items[i]
        w, h = it['rect'][2:]
        g = (it['x'] - it['y']) * R2
        dx = (np.arange(w) + .5 - it['ax'])[None]
        dy = (np.arange(h) + .5 - it['ay'])[:, None]
        if 'dm' in it:
            q = s.dm['d%d' % it['dm']]
            return q
        if it['plane'] == 'S':
            return np.broadcast_to(g + dx / KX * R2 + 0 * dy, (h, w))
        if it['plane'] == 'E':
            return np.broadcast_to(g - dx / KX * R2 + 0 * dy, (h, w))
        if it['plane'] == 'G':
            return np.broadcast_to(g + dy / 16 + 0 * dx, (h, w))
        return np.broadcast_to(g + np.maximum(dy, 0) / 16 + 0 * dx, (h, w))

    # ---------------- wind
    def lean(s, i, a, st):
        """state 1 and 2 of a plant: whole pixels only"""
        it = s.items[i]
        sw = it.get('sway')
        if not sw or st == 0:
            return a
        h, w = a.shape[:2]
        o = np.zeros_like(a)
        yy, xx = np.mgrid[0:h, 0:w]
        X, Y = xx + it['X0'], yy + it['Y0']
        rnd = lambda q, r, k: (np.sin(q * 127.1 + r * 311.7 + k * 74.7) * 43758.5453) % 1
        if sw in ('bed', 'lawn'):                                   # a flower: its upper part leans
            u = rnd(it['X0'], it['Y0'], 1)
            if st == 2 and u < .55 or st == 1 and u < .15:
                return a
            d = np.where(yy < h * (.62 if h > 6 else 2), 1 if st == 1 else -1, 0)
            dy = 0 * d
        elif sw == 'tree':                                          # clouds of leaves, each its own way
            v = .55 * s.cells(X, Y, 15., 3) + .45 * s.cells(X, Y, 7., 4)
            top = np.clip(1.25 - yy / h * 1.15, 0, 1)
            k = v * .75 + top * .40
            d = np.where(k > (.62 if st == 1 else .70), 1 if st == 1 else -1, 0)
            v2 = s.cells(X + 40, Y, 9., 6)
            dy = np.where((v2 > .74) & (k > .5), 1 if st == 1 else -1, 0)
            wood = s.wood(a)
            d, dy = np.where(wood, 0, d), np.where(wood, 0, dy)
        else:                                                       # hanging plants swing at their ends, standing ones at their tops
            hang = it['plane'] in 'SE'
            t = yy / max(1, h - 1) if hang else 1 - yy / max(1, h - 1)
            c = s.cells(X, Y * .3, 8., 5)
            t = t + .30 * (c - .5)
            d = np.where(t > .82, 2 if hang and h > 60 else 1, np.where(t > .45, 1, 0)) * (1 if st == 1 else -1)
            dy = 0 * d
            if not hang and it.get('name', '').startswith(('pot', 'ball', 'tub', 'flower', 'tulip', 'sun', 'milk')):
                d = np.where(yy > h * .62, 0, d)
        sy, sx = yy - dy, xx - d
        ok = (sy >= 0) & (sy < h) & (sx >= 0) & (sx < w)
        o[ok] = a[sy[ok], sx[ok]]
        lost = (o[..., 3] == 0) & (a[..., 3] > 0)                       # no holes where two clouds part
        inner = lost & ndi.binary_erosion(a[..., 3] > 0, iterations=1)
        o[inner] = a[inner]
        return o

    def cells(s, X, Y, r, k):
        xi, yi = np.floor(X / r), np.floor(Y / r)
        h = lambda a, b: (np.sin(a * 12.9898 + b * 78.233 + k * 37.7) * 43758.5453) % 1
        fx, fy = X / r - xi, Y / r - yi
        return (h(xi, yi) * (1 - fx) + h(xi + 1, yi) * fx) * (1 - fy) + (h(xi, yi + 1) * (1 - fx) + h(xi + 1, yi + 1) * fx) * fy

    def wood(s, a):
        """bark does not move"""
        r, g, b = (a[..., c].astype(int) for c in range(3))
        return (a[..., 3] > 0) & (r > g + 6) & (g > b - 4) & (r < 170) & (r - b < 95) & ~((g > r - 14) & (g > b + 20))

    # ---------------- picture
    def order(s, only=None):
        k = [i for i in range(len(s.items)) if (only is None or only(s.items[i]))]
        return sorted(k, key=lambda i: ((s.items[i]['x'] - s.items[i]['y']) * R2 + .02 * s.items[i]['order'], s.items[i]['order'], i))

    def contact(s, rgb):
        """a small soft-edged shade where a thing stands on the ground"""
        q = rgb.astype(np.float32)
        for it in s.items:
            if it['plane'] != 'V' or not it['foot'] or it['cls'] not in ('small', 'big'):
                continue
            cx, cy = it['X0'] + it['ax'], it['Y0'] + it['ay']
            rx = max(5, it['foot'] * 17)
            ry = rx * .5
            y0, y1, x0, x1 = int(max(0, cy - ry - 2)), int(min(s.H, cy + ry + 3)), int(max(0, cx - rx - 2)), int(min(s.W, cx + rx + 3))
            if y0 >= y1 or x0 >= x1:
                continue
            yy, xx = np.mgrid[y0:y1, x0:x1]
            r = np.hypot((xx + .5 - cx) / rx, (yy + .5 - cy) / ry)
            g = (s.nrm[y0:y1, x0:x1, 2] > .8) & (np.abs(s.pos[y0:y1, x0:x1, 2] - it['z']) < .2)
            for lim, k in ((1.0, .86), (.70, .84)):
                q[y0:y1, x0:x1][g & (r < lim)] *= np.array([k * .98, k, min(1, k * 1.05)])
        return np.clip(np.rint(q), 0, 255).astype(np.uint8)

    def paint(s, st=0, skip=lambda it: 'mv' in it):
        rgb = s.contact(s.base).copy()
        dep = s.d0.copy()
        own = np.full(dep.shape, -1, np.int32)
        for i in s.order():
            it = s.items[i]
            if skip(it):
                continue
            a = s.picture(i)
            d = s.dist(i)
            if st:
                a = s.lean(i, a, st)
            h, w = a.shape[:2]
            X0, Y0 = it['X0'], it['Y0']
            x0, y0, x1, y1 = max(0, X0), max(0, Y0), min(s.W, X0 + w), min(s.H, Y0 + h)
            if x0 >= x1 or y0 >= y1:
                continue
            c, r = np.s_[y0:y1, x0:x1], np.s_[y0 - Y0:y1 - Y0, x0 - X0:x1 - X0]
            bias = (.05 if it['cls'] == 'stamp' else .30 if it['cls'] == 'shape' else .14) + it.get('bias', 0)
            m = (a[r][..., 3] > 0) & (d[r] + bias > dep[c])
            rgb[c][m] = a[r][m][:, :3]
            dep[c][m] = np.maximum(d[r][m], dep[c][m])
            own[c][m] = i
        return rgb, dep, own


if __name__ == '__main__':
    import argparse
    ap = argparse.ArgumentParser()
    ap.add_argument('place')
    ap.add_argument('dir')
    ap.add_argument('name')
    ap.add_argument('mood')
    ap.add_argument('out')
    A = ap.parse_args()
    C = Comp(A.place, A.dir, A.name, A.mood, None)
    rgb, dep, own = C.paint(0, skip=lambda it: False)
    Image.fromarray(rgb).save(A.out)
    print('painted', len(C.items), 'items', rgb.shape)
