"""nbcard - cards for the prop painter from single things of a scene, and the way back.

  card([part, ...], out.png, keepdir)     part = dict(n='piano', src='a3_life', box=(x0, y0, x1, y1), dir=folder of the solo renders)
  back(sheet.png, out.json, outdir, keepdir)

Every part is one thing of a solo render (--solo, pvsolo.py): its pixels stand 1:1 on a magenta card of 512 x 288 squares, enlarged 3x.
Beside the card lies a table (same name, .json) with the place of every part, and in keepdir its normals and its distance, so that the
painted result lies exactly on the 3D shape again.
"""
import json, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

MAG = (255, 0, 255)
_z = {}


def load(d, src):
    k = os.path.join(d, src)
    if k not in _z:
        z = np.load(k + '.npz')
        _z[k] = dict(im=np.asarray(Image.open(k + '.png').convert('RGBA')), pos=np.stack([z['Position_' + c] for c in 'XYZ'], -1), nrm=np.stack([z['Normal_' + c] for c in 'XYZ'], -1))
        _z[k]['lb'] = ndi.label(ndi.binary_dilation(_z[k]['im'][..., 3] > 0, iterations=2))[0]
    return _z[k]


def piece(p):
    q = load(p['dir'], p['src'])
    x0, y0, x1, y1 = p['box']
    s = np.s_[y0:y1, x0:x1]
    m = q['im'][s][..., 3] > 0
    if not p.get('cutbox'):                                    # only things that lie in the box with their greater part
        lb = q['lb'][s]
        for i in np.unique(lb[m]):
            w = (q['lb'] == i) & (q['im'][..., 3] > 0)
            if w.sum() > 2 * ((lb == i) & m).sum():
                m &= lb != i
    ys, xs = np.where(m)
    b = np.s_[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    f = lambda a: a[s][b]
    return dict(p, m=m[b], im=f(q['im'])[..., :3], pos=f(q['pos']).astype(np.float32), nrm=f(q['nrm']).astype(np.float32), at0=(int(x0 + xs.min()), int(y0 + ys.min())))


def shelves(R, W, H, gap):
    """tall things first, row by row"""
    o = sorted(range(len(R)), key=lambda i: -R[i]['m'].shape[0])
    x, y, rh, at = gap, gap, 0, {}
    for i in o:
        h, w = R[i]['m'].shape
        if x + w + gap > W:
            x, y, rh = gap, y + rh + gap, 0
        if y + h + gap > H:
            return None, o[o.index(i):]
        at[i] = (x, y)
        x, rh = x + w + gap, max(rh, h)
    return at, []


def card(parts, out, keepdir, W=512, H=288, Z=3, gap=10, bg=MAG):
    R = [piece(p) for p in parts]
    at, left = shelves(R, W, H, gap)
    if at is None:
        raise SystemExit('does not fit: ' + ', '.join(R[i]['n'] + ' %dx%d' % R[i]['m'].shape[::-1] for i in left))
    can = np.zeros((H, W, 3), np.uint8)
    can[...] = bg
    os.makedirs(keepdir, exist_ok=True)
    lay = []
    for i, (x, y) in sorted(at.items(), key=lambda q: (q[1][1], q[1][0])):
        r = R[i]
        h, w = r['m'].shape
        can[y:y + h, x:x + w][r['m']] = r['im'][r['m']]
        lay.append(dict(name=r['n'], src=list(r['at0']), at=[x, y], w=w, h=h))
        np.savez_compressed(os.path.join(keepdir, r['n'] + '.npz'), m=r['m'], pos=r['pos'], nrm=r['nrm'], rgb=r['im'], src=np.array(r['at0']))
    Image.fromarray(can).resize((W * Z, H * Z), Image.NEAREST).save(out)
    json.dump(dict(W=W, H=H, parts=lay), open(out[:-4] + '.json', 'w'), indent=1)
    print(out.split('/')[-1], len(lay), 'things:', ' | '.join('%s %d,%d %dx%d' % (q['name'], *q['at'], q['w'], q['h']) for q in lay))
    return lay


# ------------------------------------------------------------------ the way back
def back(sheet, layout, out, keepdir, M=160, tones_n=28, plants=(), fix=None, reach=8, only=None):
    """painted sheet -> NAME.png + NAME.npz (normal and place of every pixel, from the 3D shape) + painted.json.  M: margin of the solo renders"""
    from flowback import native, matte, tones, lab
    from props_flow import settle, degreen
    from props_flow import depink, drop_specks
    lay = json.load(open(layout))
    W, H, parts = lay['W'], lay['H'], lay['parts']
    q = matte(native(sheet, W, H, info=True))
    os.makedirs(out, exist_ok=True)
    idx = os.path.join(out, 'painted.json')
    J = json.load(open(idx)) if os.path.exists(idx) else {}
    m = q[..., 3] > 0
    # who owns a pixel: the part whose own shape is nearest, never further than `reach`
    D = np.full((len(parts), H, W), 99.)
    for j, p in enumerate(parts):
        z = np.load(os.path.join(keepdir, p['name'] + '.npz'))
        F = np.zeros((H, W), bool)
        F[p['at'][1]:p['at'][1] + p['h'], p['at'][0]:p['at'][0] + p['w']] = z['m']
        D[j] = ndi.distance_transform_edt(~F)
    own = np.where(m & (D.min(0) <= reach), D.argmin(0), -1)
    for j, p in enumerate(parts):
        n = p['name']
        if only and n not in only:
            continue
        w = own == j
        if w.sum() < 20:
            print('  missing', n)
            continue
        z = np.load(os.path.join(keepdir, n + '.npz'))
        ys, xs = np.where(w)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        c = np.where(w[..., None], q, 0)[y0:y1, x0:x1]
        if n in plants or plants == 'all':
            c = degreen(c)
        f = (fix or {}).get(n)
        if f is not None:
            for k in (f if isinstance(f, list) else [f]):
                c, _ = depink(c, **k)
        c = drop_specks(c, 4)
        c, nt = tones(settle(c).astype(float), tones_n)
        a = c[..., 3] > 0
        # best whole-pixel shift over the shape
        S = np.zeros((H + 40, W + 40), bool)
        S[p['at'][1] + 20:p['at'][1] + 20 + p['h'], p['at'][0] + 20:p['at'][0] + 20 + p['w']] = z['m']
        best = (-1, 0, 0)
        for dy in range(-6, 7):
            for dx in range(-6, 7):
                v = (S[20 + y0 + dy:20 + y1 + dy, 20 + x0 + dx:20 + x1 + dx] & a).sum() - .5 * (abs(dx) + abs(dy))
                if v > best[0]:
                    best = (v, dx, dy)
        v, dx, dy = best
        fit = v / max(1, z['m'].sum() + a.sum() - v)
        ox, oy = x0 + dx - p['at'][0], y0 + dy - p['at'][1]
        i = ndi.distance_transform_edt(~z['m'], return_distances=False, return_indices=True)
        yy, xx = np.mgrid[0:y1 - y0, 0:x1 - x0]
        sy, sx = np.clip(yy + oy, 0, p['h'] - 1), np.clip(xx + ox, 0, p['w'] - 1)
        iy, ix = i[0][sy, sx], i[1][sy, sx]
        np.savez_compressed(os.path.join(out, n + '.npz'), nrm=z['nrm'][iy, ix].astype(np.float16), pos=z['pos'][iy, ix].astype(np.float32))
        Image.fromarray(c, 'RGBA').save(os.path.join(out, n + '.png'))
        J[n] = dict(file=n + '.png', w=int(x1 - x0), h=int(y1 - y0), sheet=os.path.basename(sheet), tones=nt, at=[int(z['src'][0] + ox - M), int(z['src'][1] + oy - M)], shift=[int(dx), int(dy)], fit=round(float(fit), 2), lights=J.get(n, {}).get('lights', []))
        print('  %-16s %3d x %3d  tones %d  shift %s fit %.2f' % (n, x1 - x0, y1 - y0, nt, J[n]['shift'], fit))
    json.dump(J, open(idx, 'w'), indent=1)
    return J
