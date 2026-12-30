"""pvplus - larger pieces: walls with true openings, rock faces with ledges, a waterfall with folds."""
import math, random
from mathutils import Vector, noise as mnoise
from pvkit import *
from pvkit import _strength
from pvparts import arch_prof, rect_prof, ring, grow, card, rock, bush
import pvparts as pp
from pvnature import resample


# ---------------------------------------------------------------- walls with openings you can see through
def openwall(b, P, fr, W, H, ops, th=0.4, m='st_cream', trim='stone', z0=0.0, seg=12, cap=None, inner=None, proud=.08, tw=.2):
    """ops: dicts h (centre), w, H (top), z (sill), arch, rise, trim"""
    M, I = P[m], P[inner or m]
    x = 0.0
    p = fr.p
    for o in sorted(ops, key=lambda q: q['h']):
        w, z, top = o['w'], o.get('z', z0), o['H']
        rise = o.get('rise', w / 2) if o.get('arch', True) else 0.0
        l, r = o['h'] - w / 2, o['h'] + w / 2
        b.fbox(fr, x, l, -th, 0, z0, H, M)
        if z > z0 + 1e-3:
            b.fbox(fr, l, r, -th, 0, z0, z, M)
        sp = top - rise
        n = seg if rise else 1
        pts = [(o['h'] - w / 2 * math.cos(math.pi * i / n), sp + rise * math.sin(math.pi * i / n)) for i in range(n + 1)] if rise else [(l, top), (r, top)]
        for (ha, za), (hb, zb) in zip(pts, pts[1:]):
            b.face([p(ha, 0, za), p(hb, 0, zb), p(hb, 0, H), p(ha, 0, H)], M)
            b.face([p(hb, -th, zb), p(ha, -th, za), p(ha, -th, H), p(hb, -th, H)], I)
            b.face([p(hb, 0, zb), p(ha, 0, za), p(ha, -th, za), p(hb, -th, zb)], P[trim])
            b.face([p(ha, 0, H), p(hb, 0, H), p(hb, -th, H), p(ha, -th, H)], P[cap] if cap else M)
        for s, e in ((l, .012), (r, -.012)):
            q = [p(s + e, 0, z), p(s + e, -th, z), p(s + e, -th, sp), p(s + e, 0, sp)]
            b.face(q if e > 0 else q[::-1], P[trim])
        if o.get('trim', True):
            pr = arch_prof(w, top - z, rise) if rise else rect_prof(w, top - z)
            ring(b, fr.sub(o['h'], 0, z), pr, grow(pr, tw), .0, proud, P[trim])
            if rise:                                   # key stone
                b.fprism(fr.sub(o['h'], 0, top), [(-.11, -.05), (.11, -.05), (.17, tw + .14), (-.17, tw + .14)], 0, proud + .06, P['stone_lt'])
        x = r
    b.fbox(fr, x, W, -th, 0, z0, H, M)


# ---------------------------------------------------------------- rock faces
def _hash(i, j, s):
    return random.Random(i * 7349 + j * 9151 + s * 131).random


def rockface(name, P, line, ztop, zbot, rocks, turf, cards, seed=1, step=.2, group='Cliffs', avoid=None, caves=(), amp=1.0, plants=True, masses=None, cell=(1.35, 1.75)):
    """a sea cliff: big buttresses, ledges with turf, chiselled facets, clefts. The sea is on the right of the line.
    avoid: f(s) -> 0..1, pulls the rock back (waterfall lane). caves: (s, half width, height, depth). Returns foot points"""
    q = random.Random(seed)
    pts = resample(line, step)
    n = len(pts)
    S = [0.0]
    for a, c in zip(pts, pts[1:]):
        S.append(S[-1] + (c - a).length)
    L = S[-1]
    nr = []
    for i in range(n):
        d = pts[min(n - 1, i + 6)] - pts[max(0, i - 6)]
        nr.append(Vector((d.y, -d.x, 0)).normalized())
    if masses is None:
        masses, s = [], q.uniform(-.5, .8)
        while s < L + 1:
            w = q.choice([1.1, 1.5, 2.0, 2.7])
            top = q.choice([0, 0, 0, -1.4, -2.6, -4.2, -5.8, -7.4])
            masses.append((s, w, q.uniform(.45, 1.0) * (1.75 if top < 0 else 1.15) * amp, ztop + top + (q.uniform(-.4, .4) if top else 0)))
            s += w * q.uniform(1.05, 1.65)
    nz_ = int((ztop - zbot + 1.2) / step) + 1
    Z = [ztop - i * step for i in range(nz_)]
    cs, cz = cell

    def facet(s, z):
        s2 = s + .35 * mnoise.noise(Vector((s * .8, z * .8, seed)))
        z2 = z + .35 * mnoise.noise(Vector((s * .8, z * .8, seed + 9)))
        gi, gj = math.floor(s2 / cs), math.floor(z2 / cz)
        best = None
        for i in range(gi - 1, gi + 2):
            for j in range(gj - 1, gj + 2):
                h = _hash(i, j, seed)
                sx, sz = (i + .15 + .7 * h()) * cs, (j + .15 + .7 * h()) * cz
                dd = ((s2 - sx) / cs) ** 2 + ((z2 - sz) / cz) ** 2
                if best is None or dd < best[0]:
                    best = (dd, h() - .5, h() - .5, h() - .5, sx, sz, int(h() * 97))
        _, o, ts, tz, sx, sz, idn = best
        return .30 * o + .62 * ts * (s2 - sx) + .34 * tz * (z2 - sz), idn
    pos, ids = [], []
    for i in range(n):
        s = S[i]
        av = avoid(s) if avoid else 0
        col, idc = [], []
        for z in Z:
            dz = ztop - z
            d = .10 + .085 * dz + .30 * mnoise.noise(Vector((s * .22, dz * .12, seed + 3)))
            m_ = 0
            for c, w, am, tp in masses:
                if z < tp + 1e-4:
                    m_ = max(m_, am * min(1, max(0, (1 - abs(s - c) / w) * 2.6)) ** .75)
            f, idn = facet(s, z)
            d += m_ + f * min(1, .25 + dz * .5)
            for c, w, h, dp in caves:
                if ((s - c) / w) ** 2 + ((z - zbot) / h) ** 2 < 1:
                    d = min(d, -dp)
                    idn = -1
            if av:
                d = d * (1 - av) + av * (-.45 + .05 * dz + .5 * f)
            col.append(pts[i] + nr[i] * d + UP * z)
            idc.append(idn)
        pos.append(col)
        ids.append(idc)
    b = MB(name, group)
    ledge = []
    flat_ = {}
    for i in range(n - 1):                     # only real ledges carry turf: wide runs, never single slivers
        for j in range(nz_ - 1):
            a, c, e = pos[i][j], pos[i][j + 1], pos[i + 1][j]
            k = (c - a).cross(e - a)
            flat_[i, j] = k.length > 1e-9 and abs(k.normalized().z) > .70 and Z[j] > zbot + 1.0 and ids[i][j] >= 0 and k.length > step * step * 1.3

    def run(i, j):
        r = 0
        for sg in (-1, 1):
            t = i
            while 0 <= t < n - 1 and any(flat_.get((t, jj)) for jj in (j - 1, j, j + 1)):
                t += sg
                r += 1
        return r
    turfed = {k for k, v in flat_.items() if v and run(*k) >= 6}
    for i in range(n - 1):
        b.face([pts[i] + UP * (ztop - .01), pos[i][0], pos[i + 1][0], pts[i + 1] + UP * (ztop - .01)], turf)
        for j in range(nz_ - 1):
            a, c, d, e = pos[i][j], pos[i][j + 1], pos[i + 1][j + 1], pos[i + 1][j]
            nn = (c - a).cross(e - a) + (d - e).cross(d - c) * 0
            k = nn.normalized() if nn.length > 1e-9 else Vector((0, 0, 0))
            idn = ids[i][j]
            if (i, j) in turfed:
                b.face([a, c, d, e], turf)
                ledge.append((a + d) / 2)
            else:
                b.face([a, c, d, e], rocks[(idn * 7) % len(rocks)] if idn >= 0 else rocks[-1])
    b.done()
    if plants and ledge:
        b = MB(name + '_plants', group)
        for k, c in enumerate(ledge):
            if q.random() < .75:
                for _ in range(3):
                    t = c + Vector((q.uniform(-.14, .14), q.uniform(-.14, .14), q.uniform(-.04, .10)))
                    card(b, t, q.uniform(.07, .14), q.choice(cards), nrm=(q.gauss(.3, .5), q.gauss(-.3, .5), .7))
            if q.random() < .035:
                bush(b, P, c.x, c.y, c.z - .1, q.uniform(.25, .5), 60, fl=q.choice(['fl_pink', 'fl_white', 'fl_yel', None, None]))
        b.done()
    jf = min(range(nz_), key=lambda j: abs(Z[j] - zbot - .2))
    return [(pos[i][jf].x, pos[i][jf].y) for i in range(0, n, 2)]


# ---------------------------------------------------------------- waterfall
@memo
def fallmat(name, ax, shelves, zbot, ztop):
    """streaks of falling water in five clean tones, whiter where it breaks"""
    INFO[name] = dict(k='fall')
    t = NT(name)
    g = t.n('ShaderNodeNewGeometry')
    sp = t.n('ShaderNodeSeparateXYZ')
    t.l(g.outputs['Position'], sp.inputs[0])
    a = t.math('ADD', t.math('MULTIPLY', sp.outputs[0], ax[0]), t.math('MULTIPLY', sp.outputs[1], ax[1]))
    z = sp.outputs[2]
    wob = t.noise(t.obj((.9, .9, .9)), 1.0, 1)
    cb = t.n('ShaderNodeCombineXYZ')
    t.l(t.math('ADD', t.math('MULTIPLY', a, 4.2), t.math('MULTIPLY', wob, 1.8)), cb.inputs[0])
    t.l(t.math('MULTIPLY', z, .55), cb.inputs[1])
    n1 = t.noise(cb.outputs[0], 1.0, 2.5, .55)
    c2 = t.n('ShaderNodeCombineXYZ')
    t.l(t.math('ADD', t.math('MULTIPLY', a, 11.0), t.math('MULTIPLY', wob, 4.0)), c2.inputs[0])
    t.l(t.math('MULTIPLY', z, 1.1), c2.inputs[1])
    n2 = t.noise(c2.outputs[0], 1.0, 1)
    f = t.math('ADD', t.math('MULTIPLY', n1, .66), t.math('MULTIPLY', n2, .34))
    for zs, r in [(s_[2], .75) for s_ in shelves] + [(zbot + .4, 1.5), (ztop, .35)]:
        d = t.math('DIVIDE', t.math('ABSOLUTE', t.math('SUBTRACT', z, zs - .2)), r)
        f = t.math('ADD', f, t.math('MULTIPLY', t.math('MAXIMUM', t.math('SUBTRACT', 1.0, d), 0.0), .16))
    c = t.ramp(f, [(0, '#4fa3bb'), (.405, '#7fc6d3'), (.465, '#b4e2e8'), (.525, '#e2f6f6'), (.60, '#ffffff')], constant=True)
    e = t.n('ShaderNodeEmission')
    t.l(c, e.inputs[0])
    e.inputs[1].default_value = .80
    df = t.n('ShaderNodeBsdfDiffuse')
    t.l(c, df.inputs[0])
    mx = t.n('ShaderNodeMixShader')
    mx.inputs[0].default_value = .30
    t.l(e.outputs[0], mx.inputs[1])
    t.l(df.outputs[0], mx.inputs[2])
    t.l(mx.outputs[0], t.out.inputs[0])
    return t.m


def foldfall(name, P, a, bb, ztop, zbot, out, shelves=(), seed=3, group='Water', rocks=None, spread=.24, NU=56, NV=96):
    """shelves: (u -1..1, half width in u, z, jump). Water folds, breaks on the shelves and lands in soft foam"""
    q = random.Random(seed)
    a, bb = Vector((*a, 0)), Vector((*bb, 0))
    h = (bb - a).normalized()
    W0 = (bb - a).length
    c0 = (a + bb) / 2
    o = Vector((*out, 0)).normalized()
    M = fallmat(name + '_mat', (h.x, h.y), tuple(shelves), zbot, ztop)

    def P3(u, v):
        z = ztop - (ztop - zbot) * v
        d = .42 * (1 - math.exp(-v * 16)) + .62 * v
        d += (.12 * math.sin(u * 5.2 + 1.8 * math.sin(v * 5 + seed)) + .06 * math.sin(u * 12.5 + 7 * v)) * min(1, v * 9)
        for uc, uw, zs, jump in shelves:
            if z < zs:
                k = math.exp(-((u - uc) / uw) ** 2)
                d += jump * k * math.exp(-(zs - z) / 3.4) * (1 - math.exp(-(zs - z) * 5))
        hw = W0 / 2 * (1 + spread * v + .035 * math.sin(v * 17 + (2 if u > 0 else 0)))
        return c0 + h * u * hw + o * (d - .45 * math.exp(-v * 40)) + UP * (z + .06 * math.exp(-v * 40))
    b = MB(name, group)
    for j in range(NV):
        v0, v1 = (j / NV) ** 1.15, ((j + 1) / NV) ** 1.15
        vc_ = (v0 + v1) / 2

        def torn(i):                                        # ragged edges
            uc_ = -1 + 2 * (i + .5) / NU
            edge = max(0, abs(uc_) - .72) / .28
            return vc_ > .06 and edge > .25 and mnoise.noise(Vector((uc_ * 4.2, vc_ * 3.2, seed))) + edge * .55 > .50
        i0, i1 = 0, NU - 1
        while torn(i0):                                     # torn from the outside only: no holes inside the water
            i0 += 1
        while torn(i1):
            i1 -= 1
        for i in range(i0, i1 + 1):
            u0, u1 = -1 + 2 * i / NU, -1 + 2 * (i + 1) / NU
            b.face([P3(u0, v1), P3(u1, v1), P3(u1, v0), P3(u0, v0)], M, True)
    b.done()
    f = MB(name + '_foam', group)
    W_, L_ = P['foam_a'], P['foam_b']
    for uc, uw, zs, jump in shelves:
        v = (ztop - zs) / (ztop - zbot)
        for k in range(int(46 * uw + 10)):
            u = uc + q.gauss(0, uw * .55)
            if abs(u) > 1.05:
                continue
            c = P3(max(-1, min(1, u)), min(.98, v + q.uniform(-.004, .022))) + o * q.uniform(.0, .32) + UP * q.uniform(-.08, .16)
            r = q.uniform(.07, .19)
            f.ball(c, 0, W_ if q.random() < .7 else L_, n=7, sz=(r * 1.15, r * 1.15, r * .85))
        if rocks:
            for du, r in ((0, .80), (uw * .95, .55)):          # wet boulders the water breaks on
                c = P3(max(-1, min(1, uc + du)), v) + o * .10 - UP * (.52 if r > .6 else .36)
                rock(f, rocks[0], c, r, seed=int(du * 50) + seed, n=9, sq=(1, 1, .72))
    for k in range(520):                                     # the foot: broad, low, soft, breaking up as it spreads
        r_ = abs(q.gauss(0, 1))
        u = q.gauss(0, .60)
        c = P3(max(-1.0, min(1.0, u)), 1.0) + h * (u * (.25 + .30 * r_)) + o * (q.uniform(-.25, .45) + r_ * .92)
        s = max(.05, q.choice([.09, .13, .18, .26]) * q.uniform(.8, 1.2) * (1 - .24 * r_))
        c.z = zbot + s * .22 + max(0, .62 - r_ * .62) * q.random() ** 1.6
        f.ball(c, 0, W_ if r_ < .9 else L_, n=8, sz=(s * 1.35, s * 1.35, s * .66))
    f.done()
    return c0 + o * 1.0 + UP * zbot


@memo
def foam_mat(name, c, shade, e=.95):
    """water broken to white: bright on top, cool below, never a flat blank"""
    INFO[name] = dict(k='foam')
    t = NT(name)
    g = t.n('ShaderNodeNewGeometry')
    sp = t.n('ShaderNodeSeparateXYZ')
    t.l(g.outputs['Normal'], sp.inputs[0])
    k = t.ramp(t.math('ADD', t.math('MULTIPLY', sp.outputs[2], .5), .5), [(.30, shade), (.62, c)])
    em = t.n('ShaderNodeEmission')
    t.l(k, em.inputs[0])
    em.inputs[1].default_value = e
    df = t.n('ShaderNodeBsdfDiffuse')
    t.l(k, df.inputs[0])
    ad = t.n('ShaderNodeMixShader')
    ad.inputs[0].default_value = .3
    t.l(em.outputs[0], ad.inputs[1])
    t.l(df.outputs[0], ad.inputs[2])
    t.l(ad.outputs[0], t.out.inputs[0])
    return t.m


def seastack(name, P, x, y, r, h, zs, rocks, turf, cards, seed=1, ell=(1.0, 1.0), step=.2, amp=.7):
    """a free rock in the sea with the same chiselled faces and a turf cap"""
    q = random.Random(seed)
    n = 26
    a0 = math.radians(135)
    line = []
    for i in range(n + 1):
        a = a0 + 2 * math.pi * i / n
        k = r * .72 * (1 + .22 * mnoise.noise(Vector((math.cos(a) * 1.3, math.sin(a) * 1.3, seed * 3.1))))
        line.append(Vector((x + k * ell[0] * math.cos(a), y + k * ell[1] * math.sin(a), 0)))
    line[-1] = line[0].copy()
    foot = rockface(name, P, line, zs + h, zs, rocks, turf, cards, seed=seed, step=step, amp=amp, cell=(1.1, 1.5))
    b = MB(name + '_top', 'Cliffs')
    b.face([p + UP * (zs + h - .012) for p in line[:-1]], turf)
    for k in range(int(9 * r)):
        a, d = q.random() * 6.28, q.random() ** .5 * r * .75
        for _ in range(3):
            card(b, (x + d * math.cos(a) + q.uniform(-.15, .15), y + d * math.sin(a) + q.uniform(-.15, .15), zs + h + .06), q.uniform(.07, .13), q.choice(cards), nrm=(q.gauss(0, .5), q.gauss(-.3, .5), .7))
    for k in range(int(r * 1.5)):
        a, d = q.random() * 6.28, q.random() * r * .6
        bush(b, P, x + d * math.cos(a), y + d * math.sin(a), zs + h - .08, q.uniform(.28, .55), 70, fl=q.choice(['fl_pink', 'fl_white', None, 'fl_yel']))
    b.done()
    return foot


# ------------------------------------------------------------------ shop interiors, picture signs (no letters anywhere)
def _col(name, c):
    return flat('it_' + name, c, vary=0)


WARES = {
    'books': ['#b23a3a', '#2f6f8f', '#d9a441', '#3f7a55', '#6a4a8f', '#e8dcc0', '#d46a4a', '#27566a'],
    'yarn': ['#d8606a', '#5a9aa0', '#e8b050', '#8a70b0', '#f0e0c8', '#6a9a5a', '#e88aa0'],
    'fruit': ['#e0503a', '#f0a030', '#8fb040', '#f2d050', '#a03a5a'],
    'wine': ['#4f8a5a', '#7a3a50', '#3a6a7a', '#a34a48'],
    'pots': ['#3f78a8', '#e9dcc0', '#c8643c', '#5a9aa0', '#d9a441'],
    'bags': ['#d2554a', '#2b8a86', '#e0a53f', '#33557f', '#8a5a3c', '#c98aa0', '#6a8f5a'],
}


def shelf_unit(b, P, f, L, kind, H=2.45, dep=.36, lv=4, seed=0, wood='wood', back='wood_dk', mid=True):
    """open shelves full of real wares. f: h runs along the shelf, n points into the room"""
    q = random.Random(seed)
    b.fbox(f, 0, L, 0, .03, .05, H, P[back])
    for h in ((0, L / 2, L) if mid else (0, L)):
        b.fbox(f, max(0, h - .035), min(L, h + .035), .03, dep, 0, H, P[wood])
    dz = (H - .14) / lv
    for k in range(lv + 1):
        z = .10 + k * dz
        b.fbox(f, 0, L, .03, dep + .02, z - .045, z, P[wood])
        if k == lv:
            break
        x = .08
        while x < L - .12:
            if mid and abs(x - L / 2) < .10:
                x = L / 2 + .07
            lim = (L / 2 if mid and x < L / 2 else L) - .05
            x += _ware(b, P, f, x, z, kind, q, dz - .08, lim - x, dep, k)


def _ware(b, P, f, x, z, kind, q, top, room_, dep, lv):
    C = WARES.get(kind, WARES['pots'])
    c = q.choice(C)
    if kind == 'books':
        w, h = q.uniform(.045, .085), min(top, q.uniform(.24, .38))
        if q.random() < .08:
            return .12
        if w < room_:
            b.fbox(f, x, x + w, .05, .05 + q.uniform(.18, .25), z, z + h, _col('bk' + c[1:], c))
        return w + .006
    if kind == 'bags':                                      # suitcases waiting on the shelves
        w, h = q.uniform(.40, .62), min(top, q.uniform(.26, .42))
        if w < room_:
            b.fbox(f, x, x + w, .05, dep - .02, z, z + h, _col('bg' + c[1:], c))
            for u in (.22, .78):
                b.fbox(f, x + w * u - .02, x + w * u + .02, .045, dep - .008, z - .002, z + h + .006, _col('strap', '#7a4a2c'))
            b.fbox(f, x + w / 2 - .06, x + w / 2 + .06, dep - .02, dep + .01, z + h * .62, z + h * .74, P['brass'])
        return w + .06
    if kind == 'bread':
        if q.random() < .35 and room_ > .34:                 # basket of rolls
            o = f.p(x + .16, .20, z)
            b.lathe(o.x, o.y, [(.13, o.z), (.17, o.z + .13), (.14, o.z + .13)], P['wicker'] if 'wicker' in P else P['wood_lt'], n=9)
            for a in range(4):
                b.ball(o + Vector((.07 * math.cos(a * 1.6), .07 * math.sin(a * 1.6), .15)), .062, _col('roll', '#e2a659'), n=6)
            return .36
        w = q.choice([.15, .19])
        if w * 2 < room_:
            b.ball(f.p(x + w, .19, z + .085), 0, _col(*q.choice([('loaf1', '#d2924a'), ('loaf2', '#b9743a'), ('loaf3', '#ecc37c')])), n=8, sz=(w * .92 if abs(f.h.x) > .5 else .11, w * .92 if abs(f.h.y) > .5 else .11, .09))
        return w * 2 + .02
    if kind == 'wine':
        if .19 < room_:                                      # a few clear bottles, not a full row
            if q.random() < .86:
                o = f.p(x + .09, .20, z)
                h = q.choice([.34, .38, .30])
                b.begin()
                b.lathe(o.x, o.y, [(.074, o.z), (.074, o.z + h * .60), (.026, o.z + h * .78), (.026, o.z + h)], _col('wn' + c[1:], c), n=8)
                b.end()
                b.cyl(o.x, o.y, o.z + h - .01, o.z + h + .035, .03, _col('foil', '#e8bd66'), n=6)
                b.fbox(Fr(o + f.n * .068, f.h, f.n), -.05, .05, 0, .014, h * .16, h * .46, _col('label', '#f0e2c0'))
        return .20
    if kind == 'yarn':
        if q.random() < .4 and room_ > .36:                  # folded cloth
            zz = z
            for _ in range(q.randrange(3, 5)):
                cc = q.choice(C)
                if zz + .07 < z + top:
                    b.fbox(f, x, x + .30, .06, .30, zz, zz + .06, _col('yn' + cc[1:], cc))
                zz += .065
            return .34
        if .22 < room_:
            b.ball(f.p(x + .11, .18, z + .105), .105, _col('yn' + c[1:], c), n=8)
        return .225
    if kind == 'fruit':
        if room_ > .42:
            b.fbox(f, x, x + .40, .06, .32, z, z + .14, P['wood_lt'])
            for i in range(5):
                for j in range(3):
                    b.ball(f.p(x + .05 + i * .075, .10 + j * .085, z + .165), .046, _col('fr' + c[1:], c), n=6)
        return .44
    if kind == 'fish':
        if room_ > .46:
            b.fbox(f, x, x + .44, .06, .33, z, z + .10, _col('ice', '#dcecf0'))
            for i in range(4):
                o = f.p(x + .07 + i * .10, .20, z + .125)
                b.ball(o, 0, _col(*q.choice([('fs1', '#7fa9bb'), ('fs2', '#e08a6c'), ('fs3', '#5f86a0')])), n=7, sz=(.042 if abs(f.h.x) > .5 else .12, .042 if abs(f.h.y) > .5 else .12, .035))
        return .48
    if kind == 'lamps':
        if room_ > .26:
            o = f.p(x + .12, .18, z)
            m = q.choice([('#ffd27a',), ('#ff9f6a',), ('#8fe0cc',), ('#c3a6ff',), ('#ffe6a8',)])[0]
            b.ball(o + UP * .12, 0, emit('sl' + m[1:], m, 3.0, cam=1.0), n=8, sz=(.095, .095, .115))
            b.lathe(o.x, o.y, [(.05, o.z + .22), (.03, o.z + .26), (0, o.z + .27)], P['wood_dk'], n=8)
        return .27
    if kind == 'flowers':
        if room_ > .28:
            o = f.p(x + .13, .19, z)
            b.lathe(o.x, o.y, [(.07, o.z), (.10, o.z + .14), (.08, o.z + .14)], P['terra'], n=8)
            for _ in range(9):
                b.ball(o + Vector((q.uniform(-.1, .1), q.uniform(-.1, .1), .18 + q.uniform(0, .12))), .038, _col(*q.choice([('pf1', '#f08aa8'), ('pf2', '#f6e8f0'), ('pf3', '#f2c14a'), ('pf4', '#8a6fd0'), ('pf5', '#5f9a4c'), ('pf6', '#5f9a4c')])), n=5)
        return .29
    w = q.uniform(.08, .12)                                  # pottery
    if w * 2 < room_:
        o = f.p(x + w, .19, z)
        h = min(top, q.uniform(.18, .36))
        b.lathe(o.x, o.y, [(w * .6, o.z), (w, o.z + h * .4), (w * .45, o.z + h * .8), (w * .62, o.z + h)], _col('pt' + c[1:], c), n=9)
    return w * 2 + .04


def hang_lamp(b, P, x, y, z, drop=.6, r=.20, shade='teal_dk', bulb='bulb'):
    """enamel shade on a cable"""
    b.tube([(x, y, z), (x, y, z - drop)], .012, P['iron'], n=4)
    b.lathe(x, y, [(.03, z - drop + .10), (.06, z - drop + .06), (r, z - drop - .08), (r - .02, z - drop - .08)], P[shade], n=12)
    b.ball((x, y, z - drop - .08), .075, P[bulb], n=8)


def _disc(r, n=14, cx=0, cz=0, sx=1, sz=1):
    return [(cx + r * sx * math.cos(2 * math.pi * i / n), cz + r * sz * math.sin(2 * math.pi * i / n)) for i in range(n)]


def picto(b, P, f, kind, r=.30, d=.0, both=False, board=True, rim='wood_dk', ground='#f3e4c2'):
    """round board with a painted picture. f: origin = middle of the board, n = the side that shows"""
    if board:
        b.fprism(f, _disc(r, 18), d - .05, d, P[rim])
        b.fprism(f, _disc(r * .86, 18), d - .001, d + .012, _col('sg' + ground[1:], ground))
    u = r / .30
    k = [d + .014]

    def pc(pts, c, up=0.0):
        k[0] += .006
        b.fprism(f, [(a * u, z * u) for a, z in pts], k[0] - .004, k[0] + .004 + up, _col('pc' + c[1:], c))
    if kind == 'bread':
        pc(_disc(.17, 14, 0, -.02, 1.05, .68), '#c9813c')
        for x in (-.09, 0, .09):
            pc([(x - .035, -.06), (x - .005, -.06), (x + .035, .06), (x + .005, .06)], '#f0cf8e')
    elif kind == 'fish':
        pc(_disc(.13, 14, -.03, 0, 1.15, .72), '#3f86a4')
        pc([(.09, 0), (.21, -.10), (.21, .10)], '#3f86a4')
        pc(_disc(.022, 6, -.10, .025), '#f3e4c2')
    elif kind == 'fruit':
        pc(_disc(.13, 14, 0, -.03), '#d8463c')
        pc([(0, .10), (.10, .20), (.14, .12), (.05, .08)], '#5a9a4c')
    elif kind == 'wine':
        for i, (x, z) in enumerate(((-.10, .06), (0, .06), (.10, .06), (-.05, -.03), (.05, -.03), (0, -.12))):
            pc(_disc(.055, 8, x, z), '#7a4a9a' if i % 2 else '#9466b4')
        pc([(-.02, .11), (.10, .19), (.04, .10)], '#5a9a4c')
    elif kind == 'books':
        pc([(-.18, -.10), (-.01, -.13), (-.01, .09), (-.18, .12)], '#2f6f8f')
        pc([(.01, -.13), (.18, -.10), (.18, .12), (.01, .09)], '#c8503f')
    elif kind == 'yarn':
        pc([(-.20, .17), (-.17, .20), (.18, -.15), (.15, -.18)], '#8a5a34')
        pc(_disc(.125, 14, 0, -.02), '#d8606a')
        for x in (-.05, .03):
            pc([(x - .012, -.11), (x + .012, -.11), (x + .05, .07), (x + .026, .07)], '#f0b0b0')
    elif kind == 'boat':
        pc([(-.17, -.05), (.17, -.05), (.11, -.14), (-.11, -.14)], '#c8503f')
        pc([(-.01, -.03), (-.01, .18), (-.14, -.03)], '#3f86a4')
        pc([(.02, -.03), (.02, .15), (.12, -.03)], '#2b8a86')
    elif kind == 'train':
        pc([(-.18, -.10), (.18, -.10), (.18, .02), (-.02, .02), (-.02, .14), (-.18, .14)], '#2b8a86')
        pc([(.08, .02), (.13, .02), (.15, .13), (.06, .13)], '#d9a441')
        for x in (-.10, .02, .12):
            pc(_disc(.045, 8, x, -.12), '#3b3040')
    elif kind == 'hotair':
        env = lambda w: [(w * math.sin(t) * .165, .075 + .155 * math.cos(t)) for t in [math.pi * (i / 8 - .70) for i in range(12)]]
        for w, c in ((1.0, '#d9563f'), (.62, '#fbf3dc'), (.26, '#d9563f')):       # envelope in five stripes, drawn in to a neck
            pc([(-.052 * w, -.125), (.052 * w, -.125)] + env(w)[::-1], c)
        pc([(-.055, -.225), (.055, -.225), (.055, -.150), (-.055, -.150)], '#7a4a2c')
    elif kind == 'balloon':
        pc(_disc(.125, 14, 0, .05), '#e2604f')
        pc([(-.04, -.07), (.04, -.07), (.04, .175), (-.04, .175)], '#f6e2a8')
        pc([(-.045, -.16), (.045, -.16), (.045, -.10), (-.045, -.10)], '#8a5a34')
    elif kind == 'cup':
        pc([(-.12, .06), (-.08, -.12), (.06, -.12), (.10, .06)], '#2b8a86')
        pc([(.09, .03), (.17, .01), (.15, -.07), (.07, -.06), (.08, -.03), (.12, -.03), (.13, 0), (.09, .0)], '#2b8a86')
        pc([(-.05, .09), (-.02, .09), (.01, .18), (-.02, .18)], '#d9a441')
    elif kind == 'flower':
        for i in range(5):
            t = 2 * math.pi * i / 5 + .3
            pc(_disc(.062, 8, .085 * math.cos(t), .085 * math.sin(t)), '#e0708a')
        pc(_disc(.05, 8), '#f2c14a')
    elif kind == 'bag':
        pc([(-.15, -.12), (.15, -.12), (.15, .06), (-.15, .06)], '#c8703a')
        pc([(-.06, .06), (.06, .06), (.06, .13), (.03, .13), (.03, .09), (-.03, .09), (-.03, .13), (-.06, .13)], '#8a4a28')
        pc([(-.02, -.12), (.02, -.12), (.02, .06), (-.02, .06)], '#f3e4c2')
    elif kind == 'key':
        pc(_disc(.075, 10, -.08, .05), '#d9a441')
        pc([(-.03, .02), (.17, -.12), (.15, -.15), (-.05, -.01)], '#d9a441')
    elif kind == 'house':
        pc([(-.13, -.14), (.13, -.14), (.13, .04), (-.13, .04)], '#e8b06a')
        pc([(-.19, .03), (.19, .03), (0, .19)], '#c8503f')
        pc([(-.035, -.14), (.045, -.14), (.045, -.02), (-.035, -.02)], '#2b6f7a')
    elif kind == 'star':
        pc([(.17 * (1 if i % 2 == 0 else .45) * math.sin(math.pi * i / 5), .17 * (1 if i % 2 == 0 else .45) * math.cos(math.pi * i / 5)) for i in range(10)], '#e0a53f')


def hang_sign(b, P, fr, h, z, kind, out=.62, r=.30):
    """picture sign hanging out over the street from an iron bracket"""
    b.tube([fr.p(h, 0, z + .42), fr.p(h, out + .30, z + .42)], .024, P['iron'], n=5)
    b.tube([fr.p(h, 0, z + .16), fr.p(h, out * .6, z + .42)], .016, P['iron'], n=4)
    for s in (-.16, .16):
        b.tube([fr.p(h, out + s, z + .42), fr.p(h, out + s, z + .24)], .012, P['iron'], n=4)
    o = fr.p(h, out, z)
    n = fr.h if fr.h.x > .5 or fr.h.y < -.5 else fr.h
    f = Fr(o, -fr.n if abs(fr.n.y) > .5 else fr.n, fr.h)
    if f.n.x < -.1 or f.n.y > .1:
        f = Fr(o, -f.h, -f.n)
    picto(b, P, f, kind, r)


def vault_shop(b, P, l, r, y0, kind, sign=None, seed=0, wood='wood', H=2.45, goods=None):
    """fills the side of a vaulted shop that this camera sees (its left wall) plus the ceiling lamp. l,r = jambs"""
    f = Fr((l - .27, y0 + .72, 0), (0, 1, 0), (1, 0, 0))
    shelf_unit(b, P, f, 2.55, goods or kind, H=H, seed=seed, wood=wood)
    hang_lamp(b, P, (l + r) / 2 - .35, y0 + 1.15, 3.35, .75)
    q = random.Random(seed + 5)
    for k in range(3):                                  # something stands on the floor in front of the shelf
        o = f.p(.35 + .78 * k, .62 + q.uniform(-.04, .08), 0)
        if kind in ('wine',):
            pp.barrel(b, P, o.x, o.y, 0, r=.25, h=.62)
        elif kind in ('fruit', 'fish', 'bread'):
            if k != 1:
                pp.crate(b, P, o.x, o.y, 0, .46, .30, fill=kind)
        elif kind == 'yarn' and k != 1:
            b.lathe(o.x, o.y, [(.16, 0), (.22, .26), (.19, .26)], P['wicker'] if 'wicker' in P else P['wood_lt'], n=10)
            for a in range(5):
                c = q.choice(WARES['yarn'])
                b.ball(o + Vector((.09 * math.cos(a * 1.3), .09 * math.sin(a * 1.3), .29)), .085, _col('yn' + c[1:], c), n=7)
        elif kind == 'books' and k != 1:
            zz = 0
            for _ in range(5):
                c = q.choice(WARES['books'])
                b.fbox(Fr(o, (math.cos(zz * 9), math.sin(zz * 9), 0), (-math.sin(zz * 9), math.cos(zz * 9), 0)), -.15, .15, -.11, .11, zz, zz + .065, _col('bk' + c[1:], c))
                zz += .068
