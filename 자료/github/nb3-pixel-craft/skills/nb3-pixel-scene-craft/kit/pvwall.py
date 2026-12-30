"""pvwall - cliffs, stone walls and house fronts painted by hand, laid over the 3D shape.

The shape stays where it is: it throws its shadow, takes the shadows of others and says what stands in front. Only its picture is changed.

  c = Canvas(W, H)                      the layer in pixels of the solo render (scene + 160 on every side)
  c.put(take('piece.png', 512, 288), x, y)      a painted piece at its place; where two pieces lie over each other the best seam is found
  c.export(solo.npz, dir, 'cliffs', names, 'rock')      dir/cliffs.png + cliffs.npz: picture and the light it was painted in
  apply(base.npz, base.png, dir)        puts all layers of dir onto the pixels of one mood

Light on a wall = painted colour x (light now / light it was painted in). 'rock': both lights are drawn with the same loose hand as the
colour sketch the painter had (see sketch()), so the straight edges of the model never come back. 'stone': flat faces, pixel by pixel.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from flowback import native, matte, tones, lab, unlab, lin, srgb

M = 160
LUM = np.array([.2126, .7152, .0722])
STEP = .30
ORDER = ('lawn', 'stone', 'boulder', 'rock')


def take(path, W, H, n=30, key=None):
    """painted sheet -> RGBA, one value per painted pixel, few clean tones"""
    from props_flow import settle
    from props_flow import drop_specks
    a = native(path, W, H, info=True)
    if key is None:                                            # the backdrop is what is really magenta, not what lies along the edge
        k = (a[..., 0] > 200) & (a[..., 1] < 70) & (a[..., 2] > 200)
        key = np.median(a[k], 0) if k.sum() > 20 else np.array([255., 0, 255])
    q = matte(a, key=key)
    c = drop_specks(settle(q), 6)
    raw = c.astype(float)
    c, k = tones(raw, n)
    m = c[..., 3] > 0                                          # small bright things (a glazed tile, a berry) keep their own colour
    far = m & (np.sqrt(((lab(raw[..., :3]) - lab(c[..., :3].astype(float))) ** 2).sum(-1)) > .045)
    if far.sum() > 30:
        q2 = raw.copy()
        q2[~far] = 0
        t, k2 = tones(q2, 14)
        c[far] = t[far]
        k += k2
    print('  %s %dx%d, %d tones' % (os.path.basename(path), W, H, k))
    return c


def seam(cost, dead_a, dead_b):
    """cheapest cut from top to bottom: for every row the first column that belongs to the new piece (right of it)"""
    h, w = cost.shape
    c = cost.copy()
    for y in range(1, h):
        p = np.pad(c[y - 1], 1, constant_values=1e9)
        c[y] += np.minimum(np.minimum(p[:-2], p[1:-1]), p[2:])
    x = np.zeros(h, int)
    x[-1] = c[-1].argmin()
    for y in range(h - 2, -1, -1):
        a, b = max(0, x[y + 1] - 1), min(w, x[y + 1] + 2)
        x[y] = a + c[y, a:b].argmin()
    return x


class Canvas:
    def __init__(s, W=2240, H=1400):
        s.a = np.zeros((H, W, 4), np.uint8)

    def put(s, q, x, y, side=None, match=True):
        """side: where the finished neighbour lies ('left', 'right', 'top', 'bottom') or None (nothing there yet)"""
        h, w = q.shape[:2]
        y1, x1 = min(s.a.shape[0], y + h), min(s.a.shape[1], x + w)
        q = q[:y1 - y, :x1 - x].copy()
        h, w = q.shape[:2]
        old = s.a[y:y1, x:x1]
        both = (old[..., 3] > 0) & (q[..., 3] > 0)
        if side is None or both.sum() < 50:
            k = q[..., 3] > 0
            old[k] = q[k]
            return
        A, B = lab(old[..., :3].astype(float)), lab(q[..., :3].astype(float))
        if match:                                              # the new piece takes the tone of the finished one
            d = np.median((A - B)[both], 0)
            if np.abs(d).max() > .004:
                m = q[..., 3] > 0
                q[..., :3][m] = np.clip(np.rint(unlab((B + d)[m])), 0, 255)
                B = lab(q[..., :3].astype(float))
            print('   tone moved by', np.round(d, 3))
        e = np.sqrt(((A - B) ** 2).sum(-1))
        e = np.where(both, e, np.where((old[..., 3] > 0) != (q[..., 3] > 0), .5, .02)) + .004
        e = ndi.uniform_filter(e, 3)
        ov = old[..., 3] > 0
        if side in ('left', 'right'):
            cols = np.where(ov.any(0) & (q[..., 3] > 0).any(0))[0]
            a, b = cols.min(), cols.max() + 1
            t = seam(e[:, a:b], None, None) + a
            xx = np.arange(w)[None]
            new = xx >= t[:, None] if side == 'left' else xx <= t[:, None]
        else:
            rows = np.where(ov.any(1) & (q[..., 3] > 0).any(1))[0]
            a, b = rows.min(), rows.max() + 1
            t = seam(e[a:b].T, None, None) + a
            yy = np.arange(h)[:, None]
            new = yy >= t[None] if side == 'top' else yy <= t[None]
        new = (new | ~ov) & (q[..., 3] > 0)                                       # where nothing was yet the new piece is taken in any case
        old[new] = q[new]
        print('   seam: mean difference %.3f' % e[(np.abs(np.arange(h)[:, None] - t[None]) < 1) if side in ('top', 'bottom') else (np.abs(np.arange(w)[None] - t[:, None]) < 1)].mean())

    def image(s, bg=(120, 150, 190)):
        b = Image.new('RGB', s.a.shape[1::-1], bg)
        i = Image.fromarray(s.a, 'RGBA')
        b.paste(i, (0, 0), i)
        return b

    def put_parts(s, q, card, only=None, reach=9):
        """a card with several single things: every one goes back to its own place. card = json with parts [x, y, w, h, at_x, at_y]"""
        H, W = q.shape[:2]
        P = json.load(open(card))['parts']
        yy, xx = np.mgrid[0:H, 0:W]
        D = np.stack([np.maximum(np.maximum(dx - xx, xx - (dx + w - 1)), np.maximum(dy - yy, yy - (dy + h - 1))).clip(0) for x, y, w, h, dx, dy in P])
        own = np.where((q[..., 3] > 0) & (D.min(0) <= reach), D.argmin(0), -1)
        for i, (x, y, w, h, dx, dy) in enumerate(P):
            if only is not None and i not in only:
                continue
            ys, xs = np.where(own == i)
            Y, X = ys - dy + y, xs - dx + x
            k = (Y >= 0) & (Y < s.a.shape[0]) & (X >= 0) & (X < s.a.shape[1])
            s.a[Y[k], X[k]] = q[ys[k], xs[k]]

    def export(s, solo, d, name, names, kind, also=(), but=(), W=1920, H=1080):
        """painted layer + the light it was painted in, in pixels of the scene. also: things whose steep sides peep through the wall. but: materials that are not painted here"""
        z = np.load(solo)
        hit = z['Combined_A'] > .02
        L = light_of(z)
        dist = (z['Position_X'] - z['Position_Y']) * np.sqrt(.5)
        c = np.s_[M:M + H, M:M + W]
        a, hit, L, dist, up = s.a[c], hit[c], L[c], dist[c], z['Normal_Z'][c]
        os.makedirs(d, exist_ok=True)
        Image.fromarray(np.where(a[..., 3:] > 0, a, 0).astype(np.uint8), 'RGBA').save(os.path.join(d, name + '.png'), optimize=True)
        was = Image.open(solo[:-4] + '.png').convert('RGBA').crop((M, M, M + W, M + H))               # the 3D picture the painter saw: tells what the mood does to a colour
        Image.fromarray(np.where(np.asarray(was)[..., 3:] > 0, np.asarray(was), 0).astype(np.uint8), 'RGBA').convert('RGB').quantize(96, dither=0).save(os.path.join(d, name + '_was.png'), optimize=True)
        lg = np.clip(np.rint(np.log2(np.maximum(L, 1e-4)) * 16), -127, 127).astype(np.int8)
        np.savez_compressed(os.path.join(d, name + '.npz'), light=np.where(hit[..., None], lg, 0).astype(np.int8), hit=np.packbits(hit), dist=np.where(hit, dist, 0).astype(np.float16), up=np.packbits(hit & (up > .75)))
        note(d, name, names=list(names), kind=kind, also=list(also), but=list(but))
        print('  %s: %d painted pixels, %d of the shape' % (name, (a[..., 3] > 0).sum(), hit.sum()))

    def export_lawn(s, base, png, d, name, names, mats, W=1920, H=1080):
        """one drawn lawn for all level grass of the scene. base, png: the morning render and its plain pixel picture: what full sun and the plain colour are"""
        z = np.load(base)
        o, L, p = np.rint(z['ObjectIndex_X']).astype(int), light_of(z), np.asarray(Image.open(png).convert('RGB'))
        g = is_mine(o, owners(z), names) & of_mat(z, mats) & (z['Normal_Z'] > .9)
        l = L @ LUM
        t = np.percentile(l[g], 70)
        k = g & (np.abs(l - t) < .04 * t)
        a = s.a[M:M + H, M:M + W].copy()
        a[..., 3] = 255
        os.makedirs(d, exist_ok=True)
        Image.fromarray(a[..., :3]).quantize(64, dither=0).save(os.path.join(d, name + '.png'), optimize=True)
        note(d, name, names=list(names), kind='lawn', mats=list(mats), sun=[round(float(q), 4) for q in np.median(L[k], 0)], plain=[int(q) for q in np.median(p[k], 0)])


def export_path(a, base, png, d, name, names, mats, lawn='lawn', W=1920, H=1080):
    """a drawn path that lies in the lawn. a: RGBA of the big canvas, its rim (grass over the stones, stones in the grass) included"""
    z = np.load(base)
    o, L, p = np.rint(z['ObjectIndex_X']).astype(int), light_of(z), np.asarray(Image.open(png).convert('RGB'))
    g = is_mine(o, owners(z), names) & of_mat(z, mats) & (z['Normal_Z'] > .9)
    J = json.load(open(os.path.join(d, 'walls.json')))[lawn]
    k = g & (np.abs(L @ LUM / (np.array(J['sun']) @ LUM) - 1) < .05)
    a = a[M:M + H, M:M + W].copy()
    a[a[..., 3] == 0] = 0
    q = Image.fromarray(a[..., :3]).quantize(80, dither=0).convert('RGB')
    Image.fromarray(np.dstack([np.asarray(q), a[..., 3]])).save(os.path.join(d, name + '.png'), optimize=True)
    note(d, lawn, **dict(J, path=dict(file=name, names=list(names), mats=list(mats), plain=[int(t) for t in np.median(p[k], 0)])))
    print('  %s: %d pixels of the path, %d painted, plain %s from %d' % (name, g.sum(), (a[..., 3] > 0).sum(), np.median(p[k], 0), k.sum()))


def note(d, name, **q):
    f = os.path.join(d, 'walls.json')
    J = json.load(open(f)) if os.path.exists(f) else {}
    J[name] = q
    json.dump(J, open(f, 'w'), indent=1)


def of_mat(z, mats):
    n = json.loads(str(z['names']))['mat']
    return np.isin(np.rint(z['MaterialIndex_X']).astype(int), [int(k) for k, v in n.items() if v in mats])


def light_of(z):
    g = lambda n, c: np.stack([z[n + '_' + k] for k in c], -1).astype(np.float32)
    return np.nan_to_num(g('Combined', 'RGB') * 2 ** float(z['exposure']) / np.maximum(g('DiffuseColor', 'RGB'), .02)).clip(1e-4, 40)


def loose(L, m, s):
    """the same broad soft masses the painter saw in the sketch"""
    w = ndi.gaussian_filter(m.astype(np.float32), s) + 1e-6
    return np.stack([ndi.gaussian_filter(np.where(m, np.log2(L[..., c]), 0).astype(np.float32), s) / w for c in range(3)], -1)


def steps(now, ref, m, step=STEP, top=.6, hue=9, low=None):
    """few clean steps of brightness and a quiet change of hue. low: no shadow of a plant is deeper than this below the light around it"""
    from pvcomp import quiet
    if m.any() and m.mean() < .6 and not getattr(steps, 'inside', False):                 # only the part of the picture where the thing is
        ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]
        b = np.s_[max(ys[0] - 40, 0):ys[-1] + 41, max(xs[0] - 40, 0):xs[-1] + 41]
        steps.inside = True
        try:
            r = steps(now[b], ref[b], m[b], step, top, hue, low)
        finally:
            steps.inside = False
        o = np.ones(m.shape + (3,), r.dtype)
        o[b] = r
        return o
    f = (2.0 ** now) @ LUM, (2.0 ** ref) @ LUM
    d = np.log2(np.maximum(f[0], 1e-5)) - np.log2(np.maximum(f[1], 1e-5))
    mid = float(np.median(d[m])) if low is not None and m.any() else 0.
    lv = np.rint((d - mid) / step)
    if low is not None:
        lv = np.maximum(lv, -round(low / step))
    lv = quiet(np.where(m, lv, 0), m)
    k = lv * step + mid
    k = np.where(k > 0, top * np.log2(1 + (2 ** k - 1) * .8), k)
    hu = 2.0 ** now / np.maximum(f[0], 1e-5)[..., None], 2.0 ** ref / np.maximum(f[1], 1e-5)[..., None]
    w = ndi.gaussian_filter(m.astype(np.float32), hue) + 1e-6
    t = np.stack([ndi.gaussian_filter(np.where(m, (hu[0] / hu[1])[..., c], 0).astype(np.float32), hue) / w for c in range(3)], -1)
    return (2.0 ** k)[..., None] * np.round(t / .04) * .04


def shade(a, F, night):
    q = lin(a.astype(np.float32)) * F
    p = q.max(-1, keepdims=True)
    q = np.where(p > 1, q / np.maximum(p, 1e-6) + (1 - q / np.maximum(p, 1e-6)) * np.clip((p - 1) * .5, 0, .5), q)
    r = srgb(q)
    fl = np.array([26, 31, 60.]) if night else np.array([28, 22, 38.])
    return np.maximum(r, fl * (.55 + .45 * np.clip(1 - r.max(-1, keepdims=True) / 44., 0, 1)))


SAT = dict(rock=dict(morning=.90, sunset=.50, night=.58, twilight=.6), stone=dict(morning=1., sunset=.8, night=.8, twilight=.8))
LIFT = dict(rock=dict(night=.35), stone={})
SAT['boulder'], LIFT['boulder'] = SAT['rock'], LIFT['rock']


def quieter(a, k):
    """the painted colour with less of its own hue: evening light brings enough of it"""
    L = lab(a.astype(np.float32))
    L[..., 1:] *= k
    return np.clip(unlab(L), 0, 255)


WARM = np.array([(96, 50, 44), (150, 82, 50), (206, 128, 60), (240, 178, 86), (253, 212, 124), (255, 238, 182)], np.float32)


def lit_panes(out, z, k, a, F):
    """windows with a lamp behind them: what is painted on the glass (curtains, glints, room) shows in warm steps, bars stand dark in front of it"""
    n = json.loads(str(z['names']))['mat']
    E = np.stack([z['Emission_' + c] for c in 'RGB'], -1).astype(np.float32) @ LUM * 2 ** float(z['exposure'])
    g = k & (E > .05) & np.isin(np.rint(z['MaterialIndex_X']).astype(int), [int(i) for i, v in n.items() if v.startswith('window_glass')])
    if not g.any():
        return
    c = a[..., :3].astype(np.float32)
    y = lab(c)[..., 0]
    pale = (c[..., 0] > c[..., 2] + 6) & (y > .62)
    bar = g & pale & ~ndi.binary_dilation(ndi.binary_erosion(pale, np.ones((3, 3))), np.ones((3, 3)))
    i = ndi.distance_transform_edt(g | ~k, return_distances=False, return_indices=True)
    out[bar] = shade(c[bar], F[i[0], i[1]][bar] * .8, True)
    g &= ~bar
    lo, hi = np.percentile(y[g], (4, 93))
    e = (E / np.median(E[g])).clip(.5, 1.6) ** .35
    t = np.rint(((y - lo) / max(hi - lo, .02)).clip(0, 1) * 5 * e.clip(.8, 1.1)).clip(0, 5).astype(int)
    out[g] = WARM[t[g]]


def lay_lawn(out, z, o, table, L, q, a, mood, night):
    """the drawn lawn in the light that lies on the ground; shadows keep their edges. Returns what the grass on the cliff's edge has to share"""
    H, W = o.shape
    flat = z['Normal_Z'] > .55
    lawn = is_mine(o, table, q['names']) & of_mat(z, q['mats']) & flat
    way, P = np.zeros_like(lawn), q.get('path')
    if P:
        way = is_mine(o, table, P['names']) & of_mat(z, P['mats']) & flat
    mine = lawn | way                                                 # one light over lawn and path
    ref = np.broadcast_to(np.log2(np.array(q['sun'], np.float32)), (H, W, 3))
    F = steps(loose(L, mine, .8), ref, mine, step=.38)

    def look(k, plain):
        t = k & (out.min(-1) > 12)
        return np.median(np.log2(np.maximum(lin(out[t]), 1e-4)) - np.log2(lin(np.array(plain, np.float32))) - np.log2(np.maximum(F[t], 1e-4)), 0).clip(-1.2, 1.2)

    C, c = look(lawn, q['plain']), a.astype(np.float32).copy()
    G = F * 2.0 ** C
    if P:
        r = np.asarray(Image.open(os.path.join(q['dir'], P['file'] + '.png')).convert('RGBA')).astype(np.float32)
        on = mine & (r[..., 3] > 0)
        stone = on & ~((r[..., 1] > r[..., 0] + 8) & (r[..., 1] > r[..., 2] + 14))
        c[on] = r[on][:, :3]
        G[stone] = (F * 2.0 ** look(way, P['plain']))[stone]
        lost = way & ~on
        i = ndi.distance_transform_edt(~on, return_distances=False, return_indices=True)
        c[lost], G[lost] = r[i[0], i[1], :3][lost], (F * 2.0 ** look(way, P['plain']))[lost]
    out[mine] = shade(c[mine], G[mine], night)
    print('  %-8s lawn: %d pixels, light %.2f .. %.2f, look %s' % (mood, mine.sum(), *np.percentile((G @ LUM)[mine], (5, 95)), np.round(C, 2)))
    return dict(C=C, mine=mine)


def owners(z):
    n = json.loads(str(z['names']))
    n = n.get('obj') or n.get('ob') or n.get('object')
    return {int(k): v for k, v in n.items()}


def is_mine(o, table, names):
    ex = [q[:-1] for q in names if q[-1] == '$']
    pre = tuple(q for q in names if q[-1] != '$')
    return np.isin(o, [i for i, k in table.items() if k in ex or (pre and k.startswith(pre))])


def apply(base, png, d, mood, only=None):
    """all painted layers of d onto the pixels of one mood; writes png again"""
    f = os.path.join(d, 'walls.json')
    if not os.path.exists(f):
        return
    J = json.load(open(f))
    z = np.load(base)
    out = np.asarray(Image.open(png).convert('RGB')).astype(np.float32).copy()
    H, W = out.shape[:2]
    o, table, L = np.rint(z['ObjectIndex_X']).astype(int), owners(z), light_of(z)
    d0 = np.where(z['Combined_A'] > .02, (z['Position_X'] - z['Position_Y']) * np.sqrt(.5), -1e4)
    night = mood in ('night', 'twilight')
    sod = None                                                       # the grass that hangs over a cliff belongs to the lawn
    for name, q in sorted(J.items(), key=lambda t: ORDER.index(t[1]['kind'])):
        if only and name not in only:
            continue
        if q['kind'] == 'lawn':
            sod = lay_lawn(out, z, o, table, L, dict(q, dir=d), np.asarray(Image.open(os.path.join(d, name + '.png')).convert('RGB')), mood, night)
            continue
        a = np.asarray(Image.open(os.path.join(d, name + '.png')).convert('RGBA'))
        n = np.load(os.path.join(d, name + '.npz'))
        hit, up = (np.unpackbits(n[k])[:H * W].reshape(H, W) > 0 for k in ('hit', 'up'))
        ref, dist = 2.0 ** (n['light'].astype(np.float32) / 16), n['dist'].astype(np.float32)
        mine = is_mine(o, table, q['names']) & hit
        if q.get('but'):
            mine &= ~of_mat(z, q['but'])
        p = a[..., 3] > 0
        if q.get('also'):                                            # steep sides of the ground that peep through the painted wall
            mine |= is_mine(o, table, q['also']) & (z['Normal_Z'] < .5) & hit & p & (np.abs(d0 - dist) < 1.6)
        if not mine.any():
            print('  not in this picture:', name)
            continue
        if q['kind'] in ('rock', 'boulder'):                        # loose masses on the rock, the flat ledges as they are; boulders have no ledges
            led = mine & up & (q['kind'] == 'rock')
            wall, F = mine & ~led, np.ones((H, W, 3), np.float32)
            F[wall] = steps(loose(L, wall, 4.5), loose(ref, wall, 4.5), wall, step=.5, hue=3, low=1.)[wall]
            if led.any():
                F[led] = steps(loose(L, led, 1.4), loose(ref, led, 1.4), led, step=.38)[led]
        else:
            F = steps(loose(L, mine, .8), loose(ref, mine, .8), mine)
        beyond, j = ndi.distance_transform_edt(~mine, return_indices=True)
        was = lin(np.asarray(Image.open(os.path.join(d, name + '_was.png')).convert('RGB')).astype(np.float32))
        t = mine & (was.min(-1) > .004) & (out.min(-1) > 12)               # what the look of this mood does to a colour, on top of its light
        C = np.median(np.log2(np.maximum(lin(out[t]), 1e-4)) - np.log2(was[t]) - np.log2(np.maximum(F[t], 1e-4)), 0).clip(-1.2, 1.2) if t.sum() > 500 else np.zeros(3)
        F = F * 2.0 ** C
        if q.get('hue') is not None:                                # deep shade is blue: only this part of its hue
            l = np.maximum(F @ LUM, 1e-6)[..., None]
            F = l * (F / l) ** q['hue']
        far, i = ndi.distance_transform_edt(~p, return_indices=True)
        fill = mine & ~p & (far <= 7)
        green = (a[..., 1] > a[..., 0].astype(int) + 8) & (a[..., 1] > a[..., 2].astype(int) + 14)
        over = p & ~mine & ~hit & (dist[j[0], j[1]] > d0 + .01) & (beyond <= np.where(green, 12, 2.3))       # tufts hang over, rock does not
        col = np.where(p[..., None], a[..., :3], a[i[0], i[1], :3])
        k = (mine & p) | fill | over
        q_, li = SAT.get(q['kind'], {}).get(mood, 1.), 2 ** (LIFT.get(q['kind'], {}).get(mood, 0.) + (q.get('lift') or {}).get(mood, 0.))         # lift: a bay in deep shade, a little lighter than the sun lets it be
        c = col[k].astype(np.float32)
        rock = ~((c[:, 1] > c[:, 0] + 8) & (c[:, 1] > c[:, 2] + 14))
        c[rock] = quieter(c[rock], q_)
        G = F[j[0], j[1]] * li
        turf = os.path.join(d, name + '_turf.png')
        if sod is not None and os.path.exists(turf):
            t = (np.asarray(Image.open(turf).convert('L')) > 0) & green
            G[t] = (F / 2.0 ** C * 2.0 ** sod['C'])[j[0], j[1]][t]
        out[k] = shade(c, G[k], night)
        if q['kind'] == 'stone':
            lit_panes(out, z, mine & p, a, G)
        print('  %-8s %s: %d pixels, %d beyond the edge, %d filled, light %.2f .. %.2f, look %s' % (mood, name, k.sum(), over.sum(), fill.sum(), *np.percentile((F @ LUM)[mine], (5, 95)), np.round(C, 2)))
    Image.fromarray(np.clip(np.rint(out), 0, 255).astype(np.uint8)).save(png)


def export_solo(a, solo, d, name, names, but=(), W=1920, H=1080):
    """a thing that moves by itself (a balloon). a: RGBA of the big canvas as it was painted; solo: its pass, the light the painter saw"""
    z = np.load(solo)
    c = np.s_[M:M + H, M:M + W]
    os.makedirs(d, exist_ok=True)
    a = a[c].copy()
    a[a[..., 3] == 0] = 0
    Image.fromarray(a, 'RGBA').save(os.path.join(d, name + '.png'), optimize=True)
    hit = (z['Combined_A'] > .02)[c]
    lg = np.clip(np.rint(np.log2(np.maximum(light_of(z)[c], 1e-4)) * 16), -127, 127).astype(np.int8)
    was = np.asarray(Image.open(solo[:-4] + '.png').convert('RGBA'))[c]
    Image.fromarray(np.where(was[..., 3:] > 0, was, 0).astype(np.uint8), 'RGBA').convert('RGB').quantize(96, dither=0).save(os.path.join(d, name + '_was.png'), optimize=True)
    np.savez_compressed(os.path.join(d, name + '.npz'), light=np.where(hit[..., None], lg, 0).astype(np.int8), hit=np.packbits(hit))
    note(d, name, names=list(names), kind='cloth', but=list(but))
    print('  %s: %d painted pixels, %d of the shape' % (name, (a[..., 3] > 0).sum(), hit.sum()))


def apply_solo(base, png, d, mood):
    """the same for a pass with a clear background: the painted outline takes the place of the rendered one, ropes ('but') stay"""
    f = os.path.join(d, 'walls.json')
    if not os.path.exists(f):
        return
    z = np.load(base)
    out = np.asarray(Image.open(png).convert('RGBA')).astype(np.float32).copy()
    H, W = out.shape[:2]
    o, table, L = np.rint(z['ObjectIndex_X']).astype(int), owners(z), light_of(z)
    for name, q in json.load(open(f)).items():
        a, n = np.asarray(Image.open(os.path.join(d, name + '.png')).convert('RGBA')), np.load(os.path.join(d, name + '.npz'))
        hit = np.unpackbits(n['hit'])[:H * W].reshape(H, W) > 0
        ref, p = 2.0 ** (n['light'].astype(np.float32) / 16), a[..., 3] > 0
        thing = is_mine(o, table, q['names']) & (z['Combined_A'] > .02)
        keep = thing & of_mat(z, q['but']) if q.get('but') else thing & False
        mine = thing & hit & ~keep
        if not mine.any():
            continue
        F = steps(loose(L, mine, 1.2), loose(ref, mine, 1.2), mine, step=.34)
        was = lin(np.asarray(Image.open(os.path.join(d, name + '_was.png')).convert('RGB')).astype(np.float32))
        t = mine & (was.min(-1) > .004) & (out[..., 3] > 0) & (out[..., :3].min(-1) > 12)
        C = np.median(np.log2(np.maximum(lin(out[t][:, :3]), 1e-4)) - np.log2(was[t]) - np.log2(np.maximum(F[t], 1e-4)), 0).clip(-1.2, 1.2) if t.sum() > 300 else np.zeros(3)
        away, j = ndi.distance_transform_edt(~mine, return_indices=True)
        k = p & (away <= 4)
        rim = (out[..., 3] > 0) & ~p & (ndi.distance_transform_edt(~p) <= 3) & ~keep & (thing | (away <= 2))
        out[rim] = 0
        c = quieter(a[k][:, :3].astype(np.float32), SAT['stone'].get(mood, 1.))
        out[k, :3] = shade(c, (F * 2.0 ** C)[j[0], j[1]][k], mood in ('night', 'twilight'))
        out[k, 3] = 255
        print('  %-8s %s: %d pixels, light %.2f .. %.2f, look %s' % (mood, name, k.sum(), *np.percentile((F @ LUM)[mine], (5, 95)), np.round(C, 2)))
    Image.fromarray(np.clip(np.rint(out), 0, 255).astype(np.uint8)).save(png)


if __name__ == '__main__':                                                # pvwall.py [--solo] BASE.npz BASE.png WALLDIR MOOD
    (apply_solo if sys.argv[1] == '--solo' else apply)(*[q for q in sys.argv[1:] if q != '--solo'][:4])
