"""Stands finished sprites into a 3D scene: one list of items, read by Blender (light and shadow) and by the compositor (pixels).

  P = Place(W, H, cx, cy)                      the scene's camera: the world point (cx, cy, 0) sits in the middle of the canvas
  P.prop('street_lamp', x, y, z)               a thing of the library (library/library.json) on its ground point
  P.sprite(rgba, x, y, z, code='round')        any other picture
  P.stamps([(img, (x, y, z), group)], ...)     leaves and blossoms of beds and lawns
  P.save(path)

Pixels stay 1:1. The ground point of a sprite is moved by less than a pixel so that its pixels fall on the pixels of the canvas.
Planes: V stands upright facing us, S and E lie on walls that face south and east, G lies flat.
"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
KX, KY, KZ = 22.627416998, 11.313708499, 27.712812921     # pixels per metre: (x + y) to the right, (x - y) down, z up
R2 = .70710678


# ------------------------------------------------------------------ lines
def catmull(pts, n=6, closed=False):
    P_ = [np.array((*p, 0) if len(p) == 2 else p, float) for p in pts]
    m, out = len(P_), []
    for i in (range(m) if closed else range(m - 1)):
        p0 = P_[(i - 1) % m] if closed or i > 0 else P_[0]
        p1, p2 = P_[i], P_[(i + 1) % m]
        p3 = P_[(i + 2) % m] if closed or i + 2 < m else P_[-1]
        for k in range(n):
            t = k / n
            out.append(.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    if not closed:
        out.append(P_[-1])
    return out


def inside(x, y, poly):
    c, j = False, len(poly) - 1
    for i in range(len(poly)):
        (xi, yi), (xj, yj) = poly[i][:2], poly[j][:2]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            c = not c
        j = i
    return c


# ------------------------------------------------------------------ which way a pixel faces
SCR = np.array([[R2, R2, 0], [-.35355339, .35355339, .8660254], [.61237244, -.61237244, .5]])      # screen right, screen up, towards us


def normals(code, a):
    """world normal of every sprite pixel. 1 south, 2 east, 3 top, 4 round, 5 upright"""
    m = a[..., 3] > 0
    n = np.zeros(m.shape + (3,), np.float32)
    n[code == 1] = (0, -1, 0)
    n[code == 2] = (1, 0, 0)
    n[code == 3] = (0, 0, 1)
    n[(code == 5) | (code == 0)] = np.array([.50, -.50, .707])
    rd = code == 4
    if rd.any():
        s = max(1.5, .16 * min(m.shape))
        pad = int(3 * s) + 2
        g = ndi.gaussian_filter(np.pad(m.astype(float), pad), s) + .5 * ndi.gaussian_filter(np.pad(m.astype(float), pad), s * .4)
        gy, gx = np.gradient(g)
        gx, gy = gx[pad:-pad, pad:-pad], gy[pad:-pad, pad:-pad]
        q = np.hypot(gx, gy)
        k = np.percentile(q[m], 92) + 1e-6
        sx, sy = -gx / k * .80, gy / k * .80                      # outwards on the picture
        r = np.maximum(1, np.hypot(sx, sy) / .92)
        sx, sy = sx / r, sy / r
        sz = np.sqrt(np.maximum(.10, 1 - sx * sx - sy * sy))
        v = np.stack([sx, sy, sz], -1) @ SCR + np.array([0, 0, .22])          # leaves look up a little
        v /= np.linalg.norm(v, axis=-1, keepdims=True)
        n[rd] = v[rd]
    return n


class Place:
    def __init__(s, W, H, cx, cy, cz=0.0, props=None):
        s.W, s.H, s.c = W, H, (cx, cy, cz)
        s.dir = props or os.path.join(HERE, 'library')
        s.lib = json.load(open(os.path.join(s.dir, 'library.json')))
        s.imgs, s.key, s.items, s.lights, s.cast, s.slabs = [], {}, [], [], [], []

    # ---------------- geometry
    def scr(s, x, y, z=0.0):
        X, Y, Z = x - s.c[0], y - s.c[1], z - s.c[2]
        return s.W / 2 + KX * (X + Y), s.H / 2 + KY * (X - Y) - KZ * Z

    def snap(s, x, y, z, ax, ay, plane):
        """top left pixel of the sprite, and the ground point that belongs exactly to it"""
        sx, sy = s.scr(x, y, z)
        X0, Y0 = int(np.floor(sx - ax + .5)), int(np.floor(sy - ay + .5))
        dx, dy = X0 + ax - sx, Y0 + ay - sy
        if plane == 'S':
            d = dx / KX
            return X0, Y0, x + d, y, z + (KY * d - dy) / KZ
        if plane == 'E':
            d = dx / KX
            return X0, Y0, x, y + d, z + (-KY * d - dy) / KZ
        u, v = dx / KX, dy / KY
        return X0, Y0, x + (u + v) / 2, y + (u - v) / 2, z

    # ---------------- pictures
    def image(s, rgba, code='round', nrm=None, lit=None, key=None):
        k = key or id(rgba)
        if k in s.key:
            return s.key[k]
        a = np.asarray(rgba).astype(np.uint8)
        a = np.where(a[..., 3:] > 0, a, 0).astype(np.uint8)
        a[..., 3] = np.where(a[..., 3] > 0, 255, 0)
        if nrm is None:
            if isinstance(code, str):
                code = np.full(a.shape[:2], {'round': 4, 'V': 5, 'S': 1, 'E': 2, 'G': 3}[code], np.uint8)
            nrm = normals(code, a)
        s.key[k] = len(s.imgs)
        s.imgs.append(dict(a=a, n=np.asarray(nrm, np.float32), lit=lit, keep=rgba))
        return len(s.imgs) - 1

    def sprite(s, rgba, x, y, z, anchor=None, plane='V', cls='small', code='round', nrm=None, lit=None, key=None, order=0, grp=-1, sway='', cast=True, name='', at=None, dmap=None, foot=None, bias=0.0):
        """at = (X0, Y0): fixed place on the canvas (props painted over their own 3D shape); dmap: distance of every pixel, also from there"""
        i = s.image(rgba, code, nrm, lit, key)
        h, w = s.imgs[i]['a'].shape[:2]
        ax, ay = anchor or (w / 2, h - 2)
        if at is None:
            X0, Y0, x, y, z = s.snap(x, y, z, ax, ay, plane)
        else:
            X0, Y0 = at
            sx, sy = s.scr(x, y, z)
            ax, ay = sx - X0, sy - Y0
        it = dict(i=i, X0=X0, Y0=Y0, ax=float(ax), ay=float(ay), x=float(x), y=float(y), z=float(z), plane=plane, cls=cls, order=order, grp=int(grp), sway=sway, cast=bool(cast), name=name, foot=foot or 0)
        if bias:                                       # stands this much in front of its plane (round walls)
            it['bias'] = float(bias)
        if dmap is not None:
            it['dmap'] = np.asarray(dmap, np.float32)
        s.items.append(it)
        return it

    def prop(s, name, x, y, z, **kw):
        L = s.lib[name]
        rd = lambda f: np.asarray(Image.open(os.path.join(s.dir, f)))
        k = ('prop', name)
        if k in s.key:
            a, code, lit = s.imgs[s.key[k]]['keep'], None, None
        else:
            a, code = rd(L['file']), rd(L['faces']) // 40
            lit = rd(L['lit']) if L.get('lit') else None
        kw.setdefault('plane', L['plane'])
        kw.setdefault('anchor', tuple(L['anchor']))
        kw.setdefault('cls', 'big' if L['h'] > 88 else 'small')
        kw.setdefault('sway', L.get('sway', ''))
        kw.setdefault('foot', max(L['foot']))
        it = s.sprite(a, x, y, z, code=code, lit=lit, key=k, name=name, **kw)
        it['base'], it['seats'] = L['foot'], L.get('seats', [])               # for the walk map: how much ground it takes, where one sits on it
        for lx, ly, col, e in L['lights']:
            s.light(it, lx, ly, col, e)
        return it

    def painted(s, name, sub='painted', **kw):
        """a prop painted exactly over its own 3D shape: place, normals and distance of every pixel come from the shape"""
        d = os.path.join(s.dir, sub)                                         # sub may be a folder of the scene itself
        L = json.load(open(os.path.join(d, 'painted.json')))[name]
        a = np.asarray(Image.open(os.path.join(d, L['file'])).convert('RGBA'))
        z = np.load(os.path.join(d, name + '.npz'))
        ps = z['pos'].astype(float)
        m = a[..., 3] > 0
        ys, xs = np.where(m)
        k = ys > ys.max() - max(3, .12 * a.shape[0])                         # it stands where its lowest pixels are
        p = np.median(ps[ys[k], xs[k]], 0)
        it = s.sprite(a, *p, plane='V', cls='shape', nrm=z['nrm'], key=('painted', name), name=name, at=tuple(L['at']), dmap=(ps[..., 0] - ps[..., 1]) * R2, cast=False, **kw)
        for lx, ly, col, e in L.get('lights', []):
            s.light(it, lx, ly, col, e, .06, 'small')
        return it

    def plant(s, name, x, y, z, sub='painted', **kw):
        """a painted plant or thing without a 3D shape of its own: NAME.png and its line in painted.json, both in the folder sub (props_flow.py writes them)"""
        d = os.path.join(s.dir, sub)
        L = json.load(open(os.path.join(d, 'painted.json')))[name]
        a = np.asarray(Image.open(os.path.join(d, L['file'])).convert('RGBA'))
        k = ('painted', name)
        if k in s.key:
            a = s.imgs[s.key[k]]['keep']
        kw.setdefault('plane', L.get('face') or 'V')
        kw.setdefault('sway', 'plant')
        kw.setdefault('code', 'round')
        return s.sprite(a, x, y, z, anchor=tuple(L.get('anchor') or (L['w'] / 2, L['h'] - 2)), key=k, name=name, **kw)      # a thing that stands still in the wind: sway=''

    def light(s, it, lx, ly, col, e, r=.12, tag='lamp'):
        """a light source inside a sprite: its place in the world, a little in front of the picture"""
        dx, dy = lx + .5 - it['ax'], ly + .5 - it['ay']
        if it['plane'] == 'S':
            p = (it['x'] + dx / KX, it['y'], it['z'] + (KY * dx / KX - dy) / KZ)
            f = (0, -1, 0)
        elif it['plane'] == 'E':
            p = (it['x'], it['y'] + dx / KX, it['z'] + (-KY * dx / KX - dy) / KZ)
            f = (1, 0, 0)
        else:
            p = (it['x'] + dx / 32 * R2, it['y'] + dx / 32 * R2, it['z'] - dy / KZ)
            f = (R2, -R2, 0)
        s.lights.append(dict(p=[float(q) for q in p], out=[float(q) for q in f], col=col, e=float(e), r=r, tag=tag, px=[it['X0'] + lx, it['Y0'] + ly], item=len(s.items) - 1))

    def stamps(s, lst, order=0, sway='bed', slab=0, anchor=lambda w, h: (w / 2, h - 1)):
        for img, (x, y, z), g in lst:
            a = np.asarray(img)
            it = s.sprite(img, x, y, z, anchor=anchor(a.shape[1], a.shape[0]), cls='stamp', code='V', order=order, grp=g, sway=sway, cast=False)
            it['slab'] = slab

    # ---------------- helpers for light only: receivers under the stamps, simple shapes that throw the shadow of beds and shrubs
    def slab(s, pts, w=None, z=0.0, up=.0, nrm=(-.12, -.42, .90)):
        """w given: a ribbon along pts; without: a filled outline. Returns the number stamps refer to"""
        s.slabs.append(dict(pts=[[float(q) for q in p[:2]] for p in pts], w=w, z=float(z + up), up=float(up), n=[float(q) for q in nrm]))
        return len(s.slabs)

    def strip(s, pts, w, z0, z1):
        s.cast.append(dict(k='strip', pts=[[float(q) for q in p[:2]] for p in pts], w=float(w), z0=float(z0), z1=float(z1)))

    def ball(s, x, y, z, rx, ry, rz):
        s.cast.append(dict(k='ball', p=[float(x), float(y), float(z)], r=[float(rx), float(ry), float(rz)]))

    # ---------------- to disk
    def save(s, path, extra=None):
        """every picture once, packed into one sheet; items as a table"""
        o = sorted(range(len(s.imgs)), key=lambda i: -s.imgs[i]['a'].shape[0])
        AW, x, y, rh, rect = 2048, 1, 1, 0, {}
        for i in o:
            h, w = s.imgs[i]['a'].shape[:2]
            if x + w + 1 > AW:
                x, y, rh = 1, y + rh + 1, 0
            rect[i] = (x, y, w, h)
            x, rh = x + w + 1, max(rh, h)
        AH = int(np.ceil((y + rh + 1) / 64) * 64)
        rgba, nr, lit = np.zeros((AH, AW, 4), np.uint8), np.zeros((AH, AW, 3), np.float32), np.zeros((AH, AW, 4), np.uint8)
        nr[...] = (0, 0, 1)
        for i, (x, y, w, h) in rect.items():
            q = s.imgs[i]
            rgba[y:y + h, x:x + w], nr[y:y + h, x:x + w] = q['a'], q['n']
            if q['lit'] is not None:
                lit[y:y + h, x:x + w] = q['lit']
        its, dm = [], {}
        for k, it in enumerate(s.items):
            it = dict(it, rect=rect[it['i']])
            if 'dmap' in it:
                dm['d%d' % k] = it.pop('dmap')
                it['dm'] = k
            its.append(it)
        np.savez_compressed(path, rgba=rgba, nrm=nr.astype(np.float16), lit=lit, items=json.dumps(its), lights=json.dumps(s.lights), cast=json.dumps(s.cast), slabs=json.dumps(s.slabs), extra=json.dumps(extra or {}), **dm)
        n = {c: sum(i['cls'] == c for i in its) for c in ('stamp', 'small', 'big')}
        print('place:', len(s.imgs), 'pictures on', AW, 'x', AH, '|', n, '|', len(s.lights), 'lights')
