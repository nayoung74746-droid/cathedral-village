"""pvlivekit - the steps every living scene shares: masks, water, foliage in the wind, movers with their front, lamps.

  K = Live(place, run, name, {mood: look}, out, water)       paints the still pictures and opens a Bake; water(K) may paint the bed of the water before
"""
import base64, json, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
import pvwater as W
from pvsea import Sea, Surface
from flowback import lab, unlab
from pvcomp import Comp
from pvbake import Bake
from pixelize import LOOK

R2 = .70710678


def rgba(rgb, m, a=255):
    o = np.zeros(m.shape + (4,), np.uint8)
    o[m, :3] = np.asarray(rgb)[m] if np.ndim(rgb) == 3 else np.asarray(rgb, float).round()
    o[m, 3] = a
    return o


class Live(Surface):
    def __init__(s, place, run, name, looks, out, water=None):
        s.run, s.name, s.moods, s.looks = run, name, list(looks), looks
        s.C = {m: Comp(place, run, name, m, looks[m]) for m in s.moods}
        c = s.C[s.moods[0]]
        s.c, s.items, s.W, s.H = c, c.items, c.W, c.H
        if water:
            water(s)                                                  # the bed of the water goes into the pictures before anything is painted over it
        P = {m: s.C[m].paint(0) for m in s.moods}
        s.still = {m: P[m][0] for m in s.moods}
        s.dep, s.own = P[s.moods[0]][1], P[s.moods[0]][2]
        s.K = {m: LOOK[looks[m]] for m in s.moods}
        s.B = Bake(out, s.W, s.H, s.still)
        z = np.load(os.path.join(run, '%s_base_%s.npz' % (name, s.moods[0])))
        s.lum = np.stack([z['Combined_' + k] for k in 'RGB'], -1) @ [.21, .71, .08]
        s.obj = c.obj

    def mat(s, *names):
        return np.isin(s.c.mat, [int(k) for k, v in s.c.names['mat'].items() if v in names])

    def index(s, name=None, mv=None):
        return [i for i, it in enumerate(s.items) if (name and it['name'] == name) or (mv and it.get('mv') == mv)]

    def each(s, f):
        return {m: f(m) for m in s.moods}

    # ---------------- water. Everything on an open surface goes to s.sea as marks and is played by page/water.js; falls and streams are pictures like all the rest
    def land(s, sea, level, rise=.9, but=()):
        """what the water washes: all that lies less than `rise` metres over its level, and the lower edge of finished pieces that stand in it (a rock, a post)"""
        low = s.c.hit & ~sea & (s.c.pos[..., 2] < level + rise) & ~s.mat(*but)
        for i, it in enumerate(s.items):
            if 'mv' in it or abs(it['z'] - level) > .6:                                             # what travels brings its own ring
                continue
            a = s.C[s.moods[0]].picture(i)[..., 3] > 0
            n = np.cumsum(a[::-1], 0)[::-1]                                                          # the last pixels of every column
            y, x = np.where(a & (n <= 3) & (np.cumprod(~a[::-1], 0)[::-1] == 0))
            y, x = y + it['Y0'], x + it['X0']
            k = (y >= 0) & (y < s.H) & (x >= 0) & (x < s.W)
            low[y[k], x[k]] = True
        return low

    def bed(s, m, land, limit=.62, edge=26., **k):
        """paints the bed of all open water into the pictures the stills are made from: few clear tones; their borders and those of the shadows are made of wave strokes"""
        t, s.shore, v = W.bed(m, land, **k)
        s.bt = np.where(m, t, -1).astype(np.int8)
        s.shade, s.T = {}, {md: W.tones(s.looks[md]) for md in s.moods}
        for md in s.moods:
            z = np.load(os.path.join(s.run, '%s_base_%s.npz' % (s.name, md)))
            d = sum(z['DiffuseDirect_' + c].astype(np.float32) * f for c, f in zip('RGB', (.21, .71, .08)))
            hi = np.percentile(d[m], 80)
            d = ndi.gaussian_filter(np.where(m, d, hi), (2, 4)) / hi
            s.shade[md] = W.teeth(W.merge((d < limit).astype(int), m, 260).astype(bool), m, v, edge)
            b = s.C[md].base = np.array(s.C[md].base)
            b[m] = s.T[md][s.shade[md][m].astype(int), t[m], 0]

    def surface(s, z=-998):
        """opens the surface; what is added first lies lowest"""
        s.sea = Sea(np.where(s.own < 0, s.bt, -1), s.shade, s.T)
        s.sea_z = z
        return s.sea

    def close(s):
        """the surface becomes one track: two small pictures with everything in them"""
        u = lambda b: 'data:image/png;base64,' + base64.b64encode(b).decode()
        a, b = s.sea.bits(), s.sea.map()
        s.B.track('sea', s.sea_z, bits=u(a), bed=u(b), b=[s.sea.x0, s.sea.y0, s.sea.x1, s.sea.y1])
        print('sea', len(s.sea.run), 'runs', round(len(a) / 1e3), '+', round(len(b) / 1e3), 'KB')

    def fall(s, F, x0, y0, z, fps=12, back=None):
        """a pvwater.Fall; back: {mood: H x W x 3} the stone behind it, darker because it is wet"""
        fr = []
        for t in range(F.N):
            a = F.frame(t)

            def paint(md):
                k = W.TONES[s.looks[md]]
                o = rgba(W.hexs(k['fall'].split())[np.maximum(a, 1) - 1], a > 0)
                w = (a > -2) & (a < 1)
                if back is not None:
                    o[w, :3], o[w, 3] = np.rint(back[md][w] * k['wet']), 255
                o[s.own[y0:y0 + a.shape[0], x0:x0 + a.shape[1]] >= 0] = 0
                return o
            fr.append(s.B.frame(s.each(paint), x0, y0))
        return s.B.track('loop', z, f=fr, fps=fps)

    def foot(s, F, x0, y0, z, fps=9):
        """billows and spray are of the same water as the fall and stand in the same light"""
        def paint(md, a):
            c = W.hexs(W.TONES[s.looks[md]]['fall'].split())
            q = np.zeros((13, 3), np.uint8)
            q[[W.AQUA, W.PALE, W.WHITE]] = c[3:6]
            return rgba(q[a], a > 0)
        return s.B.track('loop', z, f=[s.B.frame(s.each(lambda md: paint(md, a)), x0, y0) for a in F], fps=fps)

    def stream(s, m, line, wide, z, fps=9, **k):
        """strokes on running water; its own colour is taken from the picture"""
        ys, xs = np.where(m)
        x0, y0, x1, y1 = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
        q = np.s_[y0:y1, x0:x1]
        F = W.flow(m[q], [(a - x0, b - y0) for a, b in line], wide, **k)

        def paint(md, a):
            T, c = s.T[md], s.still[md][q].astype(int)
            L = np.abs(c[:, :, None] - T[:, :, 0].reshape(1, 1, 16, 3)).sum(-1).argmin(-1)              # the bed tone nearest to the stream here
            return rgba(T[L // 8, np.maximum(L % 8, 2), a], (a > 0) & m[q])
        return s.B.track('loop', z, f=[s.B.frame(s.each(lambda md: paint(md, a)), x0, y0) for a in F], fps=fps)

    # ---------------- things in the wind
    def leaves(s, groups=None, keep=None):
        """two leaning states of every plant, as small patches; the player sends gusts through them"""
        St = {k: {m: s.C[m].paint(k) for m in s.moods} for k in (1, 2)}
        gid = np.array([it['grp'] if it['grp'] >= 0 else 100000 + i for i, it in enumerate(s.items)] + [-1])
        mov = np.zeros((s.H, s.W), bool) if keep is None else keep
        parts, n = {}, 0
        for k in (1, 2):
            dep1, own1 = St[k][s.moods[0]][1:]
            ch = np.zeros((s.H, s.W), bool)
            for m in s.moods:
                ch |= (St[k][m][0] != s.still[m]).any(-1)
            g0, g1 = gid[s.own], gid[own1]
            g = np.where((s.dep > dep1) & (g0 >= 0) | (g1 < 0), g0, g1)
            ch &= g >= 0
            ch &= ~(mov & (g1 != g))                              # in front of something that moves a plant only adds pixels
            ys, xs = np.where(ch)
            for y, x in zip(ys, xs):
                i = int(g[y, x])
                parts.setdefault((i, (y // 56, x // 56) if i >= 100000 else 0), {1: [], 2: []})[k].append((y, x))
            n += len(ys)
        for (i, c), p in parts.items():
            q = p[1] + p[2]
            a = np.array(q)
            y0, x0, y1, x1 = a[:, 0].min(), a[:, 1].min(), a[:, 0].max() + 1, a[:, 1].max() + 1
            f = {}
            for k in (1, 2):
                w = np.zeros((y1 - y0, x1 - x0), bool)
                if p[k]:
                    b = np.array(p[k])
                    w[b[:, 0] - y0, b[:, 1] - x0] = True
                f[k] = s.B.frame(s.each(lambda m: rgba(St[k][m][0][y0:y1, x0:x1], w)), x0, y0, whole=max(y1 - y0, x1 - x0) < 48)
            z = np.median(s.dep[a[:, 0], a[:, 1]])
            s.B.track('leaf', z, x=int((x0 + x1) // 2), y=int((y0 + y1) // 2), a=f[1], c=f[2])
        print('leaves', len(parts), 'groups', n, 'pixels')

    # ---------------- movers
    def piece(s, i):
        """a finished sprite as (pictures, distance, x0, y0)"""
        it = s.items[i]
        return s.each(lambda m: s.C[m].picture(i)), np.array(s.c.dist(i)), it['X0'], it['Y0']

    def solo(s, job, names, pose='', above=None):
        """something rendered by itself: cut out by the name of its objects. above: only what is higher than this (a wheel that dips into the water)"""
        z = np.load(os.path.join(s.run, '%s_%s_%s%s.npz' % (s.name, job, s.moods[0], pose)))
        nm = json.loads(str(z['names']))['obj']
        im = s.each(lambda m: np.asarray(Image.open(os.path.join(s.run, '%s_%s_%s%s.png' % (s.name, job, m, pose))).convert('RGBA')))
        o, pos, up = np.rint(z['ObjectIndex_X']).astype(int), z['Position_X'] - z['Position_Y'], z['Position_Z']
        on = im[s.moods[0]][..., 3] > 0
        if (on & (o == 0)).any():                                    # a painted rim that stands out of the shape belongs to the nearest thing
            i = ndi.distance_transform_edt(o == 0, return_distances=False, return_indices=True)
            o, pos, up = o[i[0], i[1]], pos[i[0], i[1]], up[i[0], i[1]]
        w = np.isin(o, [int(k) for k, v in nm.items() if v in names]) & on & (up > (-1e9 if above is None else above))
        ys, xs = np.where(w)
        r = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
        out = {}
        for m in s.moods:
            a = im[m][r].copy()
            a[~w[r]] = 0
            out[m] = a
        return out, (pos * R2)[r].astype(np.float32), int(xs.min()), int(ys.min())

    def stack(s, parts, bias=(0, 0)):
        """several pieces that move together become one picture"""
        x0, y0 = min(p[2] for p in parts), min(p[3] for p in parts)
        x1, y1 = max(p[2] + p[1].shape[1] for p in parts), max(p[3] + p[1].shape[0] for p in parts)
        out, dep = s.each(lambda m: np.zeros((y1 - y0, x1 - x0, 4), np.uint8)), np.full((y1 - y0, x1 - x0), -1e4, np.float32)
        for (im, d, x, y), b in zip(parts, bias):
            r = np.s_[y - y0:y - y0 + d.shape[0], x - x0:x - x0 + d.shape[1]]
            w = (im[s.moods[0]][..., 3] > 0) & (d + b > dep[r])
            for m in s.moods:
                out[m][r][w] = im[m][w]
            dep[r][w] = d[w]
        return out, dep, x0, y0

    def front(s, im, d, x0, y0, offs, slack=.25, but=None, under=None):
        """what of the still picture stands in front of a mover, over its whole way; but: never this (the sea does not cover a boat);
        under = (picture, x, y): marks on the water that go with it. They lie on nothing but the sea: all else is laid over them again"""
        a = im[s.moods[0]][..., 3] > 0
        j = ndi.distance_transform_edt(~a, return_distances=False, return_indices=True)
        d = d[j[0], j[1]]
        w, own, wet = (np.zeros((s.H, s.W), bool) for _ in range(3))

        def way(b, x, y):
            for dx, dy in offs:
                X, Y = x + dx, y + dy
                r = np.s_[max(0, Y):min(s.H, Y + b.shape[0]), max(0, X):min(s.W, X + b.shape[1])]
                if r[0].stop > r[0].start and r[1].stop > r[1].start:
                    yield r, np.s_[max(0, -Y):max(0, -Y) + (r[0].stop - r[0].start), max(0, -X):max(0, -X) + (r[1].stop - r[1].start)]
        for r, q in way(a, x0, y0):
            w[r] |= a[q] & (s.dep[r] > d[q] + slack)
            own[r] |= a[q]
        if under is not None:
            for r, q in way(*under):
                wet[r] |= under[0][q]
            w |= wet & ~own
        if but is not None:
            w &= ~but
        s.way |= w
        return s.B.frame(s.each(lambda m: rgba(s.still[m], w))) if w.any() else []

    way = False

    def lit(s, a, x, y, F=None, **k):
        """a hand-drawn RGBA picture in the light of every mood"""
        return s.each(lambda m: s.C[m].drawn(a, F[m] if F else s.C[m].tint(x, y, **k)))

    def mirror(s, im, x0, y0, h=8, seed=3, N=8):
        """under a hull: its broken dark picture in the water, a pale line where it touches, rings that go out from it. h rows below the picture, N pictures"""
        a, E = im[s.moods[0]][..., 3] > 0, 14
        lim = np.percentile([y for y in np.where(a.any(0), a.shape[0] - 1 - np.argmax(a[::-1], 0), -1) if y >= 0], 30)
        cy, cx = int(np.clip(y0 + lim, 0, s.H - 1)), int(np.clip(x0 + a.shape[1] // 2, 0, s.W - 1))
        j = ndi.distance_transform_edt(s.bt < 0, return_distances=False, return_indices=True)[:, cy, cx] if s.bt[cy, cx] < 0 else (cy, cx)
        b = int(s.bt[tuple(j)])
        out = [s.each(lambda md: rgba(s.T[md][int(s.shade[md][tuple(j)]), b][o], o > 0)) for o in W.hull(a, h, seed, N, E)]
        return out, E
