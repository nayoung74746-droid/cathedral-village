"""pvnature - land, cliffs, sea, waterfall, flowers and hot-air balloons."""
import math, random
from mathutils import Vector, kdtree, noise as mnoise
from pvkit import *
from pvparts import *
import pvparts as pp


def nz(x, y, s=1.0, seed=0):
    return mnoise.noise(Vector((x * s + seed * 13.17, y * s + seed * 7.71, seed * 3.37)))


# ------------------------------------------------------------------ curves
def catmull(pts, n=6, closed=False):
    P_ = [Vector((*p, 0)) if len(p) == 2 else Vector(p) for p in pts]
    m = len(P_)
    out = []
    rng = range(m) if closed else range(m - 1)
    for i in rng:
        p0 = P_[(i - 1) % m] if closed or i > 0 else P_[0]
        p1, p2 = P_[i], P_[(i + 1) % m]
        p3 = P_[(i + 2) % m] if closed or i + 2 < m else P_[-1]
        for k in range(n):
            t = k / n
            out.append(0.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3))
    if not closed:
        out.append(P_[-1])
    return out


def resample(pts, d):
    out = [Vector(pts[0])]
    acc = 0.0
    for a, b in zip(pts, pts[1:]):
        a, b = Vector(a), Vector(b)
        L = (b - a).length
        while acc + L >= d:
            t = (d - acc) / L
            a = a.lerp(b, t)
            out.append(a.copy())
            L = (b - a).length
            acc = 0.0
        acc += L
    return out


# ------------------------------------------------------------------ materials
@memo
def grass(name, lo='#4c8a3c', mid='#6fae48', hi='#a4cf5e', s=0.28):
    INFO[name] = dict(k='grass', lo=lo, mid=mid, hi=hi)
    t = NT(name)
    a = t.noise(t.obj(), s, 3)
    b = t.noise(t.obj(), 7.0, 1)
    f = t.math('ADD', t.math('MULTIPLY', a, 0.8), t.math('MULTIPLY', b, 0.22))
    c = t.ramp(f, [(0.36, lo), (0.50, mid), (0.66, hi)])
    t.bsdf(c, 0.95, 0.05)
    return t.m


@memo
def rockmat(name, lo='#7d6f68', mid='#a3927f', hi='#cbb998', s=0.55, crack='#5d4d5c', strata=True):
    """stepped rock colour with level strata and a few thin cracks (about one game pixel wide)"""
    INFO[name] = dict(k='rock', lo=lo, mid=mid, hi=hi, m=crack)
    strata = strata and not PIXEL[0]
    t = NT(name)
    a = t.noise(t.obj((1, 1, 0.45)), s, 4, 0.6)
    c = t.ramp(a, [(0.30, lo), (0.47, mid), (0.66, hi)])
    if strata:
        wob = t.noise(t.obj((.5, .5, .5)), 1.0, 2)
        z = t.n('ShaderNodeSeparateXYZ')
        t.l(t.obj(), z.inputs[0])
        lay = t.math('FRACT', t.math('ADD', t.math('MULTIPLY', z.outputs[2], .62), t.math('MULTIPLY', wob, 1.15)))
        line = t.math('LESS_THAN', lay, .045)
        gate = t.math('GREATER_THAN', t.noise(t.obj((.7, .7, .7)), 1.0, 1), .56)
        c = t.mixc(t.math('MULTIPLY', t.math('MULTIPLY', line, gate), .42), c, crack)
        lite = t.math('MULTIPLY', t.math('GREATER_THAN', lay, .93), gate)
        c = t.mixc(t.math('MULTIPLY', lite, .55), c, hi)
        v = t.n('ShaderNodeTexVoronoi')
        v.feature = 'DISTANCE_TO_EDGE'
        v.inputs['Scale'].default_value = .62
        t.l(t.obj((1, 1, .38)), v.inputs['Vector'])
        ck = t.math('MULTIPLY', t.math('LESS_THAN', v.outputs['Distance'], .017), t.math('GREATER_THAN', t.noise(t.obj((1, 1, .6)), .8, 1), .60))
        c = t.mixc(t.math('MULTIPLY', ck, .42), c, crack)
    t.bsdf(c, 0.9, 0.1)
    return t.m


@memo
def seamat(name, glossy=0.10, rough=0.12):
    INFO[name] = dict(k='water', sea=1)
    t = NT(name)
    at = t.n('ShaderNodeVertexColor')
    at.layer_name = 'Col'
    df = t.n('ShaderNodeBsdfDiffuse')
    t.l(at.outputs[0], df.inputs[0])
    gl = t.n('ShaderNodeBsdfGlossy')
    gl.inputs['Roughness'].default_value = rough
    w = t.noise(t.obj((1.0, 1.0, 1)), 1.3, 2)
    bp = t.n('ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.35
    bp.inputs['Distance'].default_value = 0.08
    t.l(w, bp.inputs['Height'])
    t.l(bp.outputs[0], gl.inputs['Normal'])
    mx = t.n('ShaderNodeMixShader')
    mx.inputs[0].default_value = glossy
    t.l(df.outputs[0], mx.inputs[1])
    t.l(gl.outputs[0], mx.inputs[2])
    t.l(mx.outputs[0], t.out.inputs[0])
    return t.m


# ------------------------------------------------------------------ land and cliffs
def land(name, outline, z0, z1, top, side, group='Ground'):
    b = MB(name, group)
    poly = [(p[0], p[1]) for p in outline]
    ar = sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))
    if ar < 0:
        poly = poly[::-1]
    b.prism(poly, z0, z1, side, top, bottom=False)
    b.done()
    return poly


def crag(b, ms, x, y, z0, z1, r, seed, lean=(0, 0), cap=None):
    """one chiselled column of rock"""
    q = random.Random(seed)
    n = q.randrange(5, 8)
    a0 = q.random() * 6.28
    an = [a0 + 2 * math.pi * (i + q.uniform(-0.28, 0.28)) / n for i in range(n)]
    H = z1 - z0
    lv = [(0.0, 1.22), (0.34 + q.uniform(-.1, .1), 1.08), (0.72 + q.uniform(-.1, .1), 0.96), (0.93, 0.86), (1.0, 0.66)]
    rings = []
    tilt = (q.uniform(-.25, .25), q.uniform(-.25, .25))
    for k, (t, s) in enumerate(lv):
        ring_ = []
        for i, a in enumerate(an):
            rr = r * s * q.uniform(0.86, 1.12)
            px, py = math.cos(a) * rr, math.sin(a) * rr
            zz = z0 + H * t + ((px * tilt[0] + py * tilt[1]) if k >= 3 else q.uniform(-.12, .12) * H * .12)
            ring_.append(Vector((x + px + lean[0] * (1 - t) * H, y + py + lean[1] * (1 - t) * H, zz)))
        rings.append(ring_)
    m = q.choice(ms)
    for k in range(len(rings) - 1):
        for i in range(n):
            j = (i + 1) % n
            A, B, C, D = rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]
            if q.random() < 0.5:
                b.face([A, B, C], m)
                b.face([A, C, D], m)
            else:
                b.face([A, B, D], m)
                b.face([B, C, D], m)
    b.face(rings[-1], m)
    if cap:
        c = sum(rings[-1], Vector()) / n
        gr, cards = cap
        b.ball((c.x, c.y, c.z - .02), 0, gr, n=9, sz=(r * .78, r * .78, .16))
        for i in range(int(16 * r)):
            a = q.random() * 6.28
            card(b, (c.x + math.cos(a) * r * .75, c.y + math.sin(a) * r * .75, c.z + .02 - q.random() * .16), q.uniform(.10, .2), q.choice(cards))


def cliff(name, line, ztop, zbot, ms, gr, cards, step=1.15, seed=1, group='Cliffs', out=0.35, back=True, face_only=True, rr=(0.85, 1.35), avoid=()):
    """rock columns along an open line. The sea is on the right-hand side when walking along the line.
    avoid: [(x, y, dx, dy, half width, max height)] keeps a lane free, e.g. for a waterfall"""

    def crag(b, ms, x, y, z0, z1, r, seed, cap=None, _c=globals()['crag']):
        for ax, ay, dx, dy, hw, hm in avoid:
            fw, sd = (x - ax) * dx + (y - ay) * dy, abs((x - ax) * dy - (y - ay) * dx)
            if fw > -1.2 and sd < hw + r * .8:
                if hm is None:
                    return
                z1 = min(z1, zbot + hm)
        _c(b, ms, x, y, z0, z1, r, seed, cap=cap)
    b = MB(name, group)
    q = random.Random(seed)
    pts = resample(line, step)
    foot = []
    H = ztop - zbot
    for i, p in enumerate(pts):
        d = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]
        d.z = 0
        d.normalize()
        n = Vector((d.y, -d.x, 0))
        view = n.dot(Vector((R2, -R2, 0)))
        if face_only and view < -0.35:
            continue
        r = q.uniform(*rr)
        c = p + n * out * q.uniform(.3, 1.2)
        crag(b, ms, c.x, c.y, zbot - .5, ztop - q.choice([.1, .2, .45, .9]), r, q.random(), cap=(gr, cards) if q.random() < .8 else None)
        if q.random() < .85:
            c = p + n * (out + r * q.uniform(.75, 1.15)) + d * q.uniform(-.5, .5)
            crag(b, ms, c.x, c.y, zbot - .5, zbot + H * q.uniform(.42, .78), r * q.uniform(.8, 1.05), q.random(), cap=(gr, cards) if q.random() < .55 else None)
        if q.random() < .8:
            c = p + n * (out + r * q.uniform(1.6, 2.3)) + d * q.uniform(-.6, .6)
            crag(b, ms, c.x, c.y, zbot - .5, zbot + H * q.uniform(.12, .36), r * q.uniform(.65, .95), q.random(), cap=(gr, cards) if q.random() < .2 else None)
            foot.append((c.x, c.y))
        foot.append((p + n * (out + r)).to_tuple()[:2])
        if q.random() < .3:
            c = p + n * (out + r * 2.9) + d * q.uniform(-1, 1)
            crag(b, ms, c.x, c.y, zbot - .5, zbot + q.uniform(.3, .9), q.uniform(.4, .75), q.random())
            foot.append((c.x, c.y))
    b.done()
    return foot


def lip(b, line, z, ms, dens=9, w=.28, seed=3, hang=.35):
    """grass blades hanging over an edge"""
    q = random.Random(seed)
    for p in resample(line, 1 / dens):
        c = (p.x + q.uniform(-w, w), p.y + q.uniform(-w, w), z + q.uniform(-hang, .10))
        card(b, c, q.uniform(.08, .19), q.choice(ms))


# ------------------------------------------------------------------ sea
def _mix(a, b, t):
    t = max(0, min(1, t))
    return tuple(a[i] + (b[i] - a[i]) * t for i in range(3))


def sea(name, V, z, coast, step=0.14, pad=2.0, sand=None, seed=4, cols=None, group='Water', foam=0.42, top=None, mist=None, mlen=9.0):
    """screen-aligned grid; colour by distance from the coast points"""
    import bpy
    C = cols or dict(foam='#f4fffb', pale='#a5ead9', shallow='#56d3c4', mid='#25aebb', deep='#1a86b0', far='#1f6ea6')
    C = {k: tuple(srgb(v)) for k, v in C.items()}
    kd = kdtree.KDTree(len(coast))
    for i, p in enumerate(coast):
        kd.insert((p[0], p[1], 0), i)
    kd.balance()
    # visible ground rectangle at height z in (s right, t down) coordinates
    cx, cy = V.c.x, V.c.y
    s0, s1 = -V.w / 2 / PXM - pad, V.w / 2 / PXM + pad
    dv = (z - V.c.z) * math.sqrt(0.75)
    t0, t1 = 2 * (-V.h / 2 / PXM + dv) - pad, 2 * (V.h / 2 / PXM + dv) + pad
    if top is not None:                                    # the open sea ends in mist at this row of the picture
        t0 = 2 * ((top - V.h / 2) / PXM + dv)
    mc = tuple(srgb(mist)) if mist else None
    nx, ny = int((s1 - s0) / step), int((t1 - t0) / (step * 1.6))
    vs, col = [], []
    for j in range(ny + 1):
        t = t0 + (t1 - t0) * j / ny
        for i in range(nx + 1):
            s = s0 + (s1 - s0) * i / nx
            x, y = cx + R2 * (s + t), cy + R2 * (s - t)
            vs.append((x, y, z))
            d = kd.find((x, y, 0))[2]
            if mc:                                          # towards the horizon the pattern gets flatter and finer
                tau = t - t0
                tf = t0 + tau + 13 * (1 - math.exp(-tau / 4.5))
                xf, yf = cx + R2 * (s + tf), cy + R2 * (s - tf)
            else:
                tf, xf, yf = t, x, y
            n1 = nz(xf, yf, .22, seed)
            n2 = nz(xf, yf, 1.1, seed + 1)
            n3 = nz(s * .42, tf * 1.7, 1.0, seed + 2)          # wave crests run across the screen
            gust = nz(xf, yf, .07, seed + 9)                    # wind patches: crests come in groups
            dd = d * (1 + .35 * n1) + 1.4 * n1 + .35 * n2
            if dd < 1.6:
                c = _mix(C['pale'], C['shallow'], (dd - .5) / 1.1)
            elif dd < 5:
                c = _mix(C['shallow'], C['mid'], (dd - 1.6) / 3.4)
            elif dd < 13:
                c = _mix(C['mid'], C['deep'], (dd - 5) / 8)
            else:
                c = _mix(C['deep'], C['far'], (dd - 13) / 16)
            w = nz(x, y, .5, seed + 5)
            if 1.8 < dd < 11 and w > .20:                     # weed and rock under water
                c = tuple(a * b for a, b in zip(c, (.62, .84, .90)))
            lim = .47 - .22 * max(-.6, min(.6, gust))
            if n3 > lim + .10:
                c = _mix(c, C['foam'], .50)
            elif n3 > lim:
                c = _mix(c, C['pale'], .34)
            elif n3 < -.46:
                c = tuple(a * .86 for a in c)
            f = d + .30 * n2 + .14 * nz(x, y, 3.1, seed + 6)
            if f < foam or (foam + .55 < f < foam + .72 and n2 > -.05) or (foam + 1.35 < f < foam + 1.45 and n2 > .12):
                c = C['foam']
            if mc:
                k = max(0.0, 1 - (t - t0) / mlen)
                c = _mix(c, mc, min(1.0, k ** 1.5 * (.92 + .10 * n1)))
            col.append((*c, 1.0))
    fs = []
    w = nx + 1
    for j in range(ny):
        for i in range(nx):
            a = j * w + i
            fs.append((a, a + w, a + w + 1, a + 1))
    me = bpy.data.meshes.new(name)
    me.from_pydata(vs, [], fs)
    at = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='POINT')
    at.data.foreach_set('color', [v for c in col for v in c])
    me.materials.append(seamat('sea'))
    me.update()
    if me.polygons[0].normal.z < 0:
        me.flip_normals()
    ob = bpy.data.objects.new(name, me)
    coll(group).objects.link(ob)
    return ob


def waterfall(name, a, bb, ztop, zbot, out, n=26, seed=5, group='Water', veils=3, foam=170):
    """falling water between lip points a and bb, thrown outwards along 'out'"""
    b = MB(name, group)
    q = random.Random(seed)
    a, bb, out = Vector((*a, 0)), Vector((*bb, 0)), Vector((*out, 0)).normalized()
    ms = [emit('wf_white', '#fbffff', 1.05, cam=1.0), emit('wf_pale', '#dcf6f4', .98, cam=1.0), emit('wf_aqua', '#a9e4e8', .92, cam=1.0), emit('wf_blue', '#79c6dc', .88, cam=1.0)]
    H = ztop - zbot
    for v in range(veils):
        for i in range(n):
            if v and q.random() < .45:
                continue
            t0, t1 = i / n, (i + 1.02) / n
            m = ms[q.choice([1, 2, 2, 3, 3] if v == 0 else [0, 0, 1])]
            th = q.uniform(.25, .6) + .22 * math.sin(i * 1.3) + v * .22
            prev, K = None, 14
            stop = 1.0 if v == 0 else q.uniform(.45, 1.0)
            start = 0.0 if v == 0 else q.uniform(.0, .35)
            for k in range(K + 1):
                u = k / K
                if u < start or u > stop:
                    prev = None
                    continue
                d = -.7 + 1.5 * min(1, u * 6) + th * .5 * math.sqrt(u)
                z = ztop + .06 + .004 * v - H * max(0, (u - .10) / .90) ** 1.2
                fan = 1 + .16 * u + .03 * math.sin(u * 9 + v * 2)
                e0, e1 = .5 + (t0 - .5) * fan, .5 + (t1 - .5) * fan
                if (e0 < .02 or e1 > .98) and q.random() < .30 * u:
                    prev = None
                    continue
                p0 = a.lerp(bb, e0) + out * (d + .10 * math.sin(i * .9 + u * 5)) + UP * z
                p1 = a.lerp(bb, e1) + out * (d + .10 * math.sin((i + 1) * .9 + u * 5)) + UP * z
                if prev:
                    b.face([prev[0], prev[1], p1, p0], m)
                prev = (p0, p1)
                if q.random() < .28:
                    m = ms[q.choice([1, 2, 3, 3] if v == 0 else [0, 0, 1])]
    for i in range(foam):                    # foam at the foot
        t = q.uniform(-.3, 1.3)
        r = q.uniform(.12, .52) * (1 - abs(t - .5) * .5)
        c = a.lerp(bb, t) + out * (.9 + q.random() ** 1.5 * 3.4) + UP * (zbot + q.uniform(-.1, .5) * (1 - .3 * q.random()))
        b.ball(c, r, ms[0 if q.random() < .7 else 1], n=7)
    b.done()


def hang(b, P, line, z, seed=5, n=26, L=(1.0, 3.6), ms=('leaf', 'leaf_lt', 'leaf_dk'), fl=('fl_pink', 'fl_white'), pf=.35, out=.35, normal=None):
    """creepers that spill over an edge"""
    q = random.Random(seed)
    pts = resample(line, .25)
    for i in range(n):
        k = q.randrange(1, len(pts) - 1)
        p = pts[k]
        d = (pts[min(k + 1, len(pts) - 1)] - pts[k - 1])
        d.z = 0
        d.normalize()
        nn = Vector((d.y, -d.x, 0))
        ln = q.uniform(*L)
        f = q.choice(fl) if fl and q.random() < .75 else None
        w = q.uniform(.12, .32)
        o = p + nn * out
        s_ = 0
        while s_ < ln:
            t = s_ / ln
            c = o + nn * (.30 * math.sin(t * 2.2)) + d * q.uniform(-w, w) * (1 - .6 * t) + UP * (z - s_)
            if f and q.random() < pf:
                b.ball(c + nn * .08, q.uniform(.05, .085), P[f], n=5)
            else:
                card(b, c, q.uniform(.09, .17) * (1 - .35 * t), P[q.choice(ms)], nrm=tuple(nn + Vector((q.gauss(0, .4), q.gauss(0, .4), .5))))
            s_ += .055


# ------------------------------------------------------------------ flowers
def tulip(b, P, x, y, z, m, h=.42):
    h *= pp.rnd.uniform(.85, 1.15)
    b.tube([(x, y, z), (x, y, z + h * .72)], .014, P['leaf_lt'], n=3)
    for s in (-1, 1):
        a = pp.rnd.random() * 6.28
        d = Vector((math.cos(a), math.sin(a), 0))
        b.face([Vector((x, y, z)) - d * .02, Vector((x, y, z)) + d * .10 + UP * h * .34, Vector((x, y, z)) + d * .13 + UP * h * .58, Vector((x, y, z)) + d * .02 + UP * h * .28], P['leaf'])
    b.ball((x, y, z + h * .86), 0, m, n=6, sz=(.068, .068, .095))


def lavender(b, P, x, y, z, r=.24):
    for i in range(7):
        a, q = pp.rnd.random() * 6.28, pp.rnd.random() * r
        dx, dy = math.cos(a) * q, math.sin(a) * q
        h = pp.rnd.uniform(.32, .52)
        b.tube([(x + dx * .4, y + dy * .4, z), (x + dx, y + dy, z + h * .6)], .011, P['lav_leaf'], n=3)
        b.ball((x + dx * 1.15, y + dy * 1.15, z + h * .82), 0, P['lav_' + str(i % 3)], n=5, sz=(.045, .045, .15))


def flower_mats(P):
    P['tu_red'] = flat('tulip_red', '#e23b45', .7, vary=0)
    P['tu_cor'] = flat('tulip_coral', '#ff7f66', .7, vary=0)
    P['tu_yel'] = flat('tulip_yellow', '#ffd040', .7, vary=0)
    P['tu_pink'] = flat('tulip_pink', '#ff9fbb', .7, vary=0)
    P['tu_white'] = flat('tulip_white', '#fff6e8', .7, vary=0)
    P['tu_vio'] = flat('tulip_violet', '#9a5fc8', .7, vary=0)
    P['lav_0'] = flat('lavender_0', '#8f6fd6', .8, vary=0)
    P['lav_1'] = flat('lavender_1', '#a98ae6', .8, vary=0)
    P['lav_2'] = flat('lavender_2', '#7458bd', .8, vary=0)
    P['lav_leaf'] = flat('lavender_leaf', '#7f9f78', .9, vary=0)


def bed(b, P, line, w, z, bands, sp=.21, soil=True):
    """flower strip along a line, planted in colour bands: [(kind, metres), ...]"""
    pts = resample(line, sp)
    if soil:
        path_ribbon(b, [(p.x, p.y, z) for p in pts], w, z, P['soil'], .15)
    L = 0
    tot = sum(m for _, m in bands)
    for i, p in enumerate(pts):
        d = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]
        d.z = 0
        d.normalize()
        n = Vector((-d.y, d.x, 0))
        s = (i * sp) % tot
        kind = None
        for k, m in bands:
            if s < m:
                kind = k
                break
            s -= m
        rows = int(w / sp)
        for r in range(rows):
            q = p + n * (-w / 2 + (r + .5) * w / rows) + Vector((pp.rnd.uniform(-.06, .06), pp.rnd.uniform(-.06, .06), 0))
            if kind == 'lav':
                if (i + r) % 2 == 0:
                    lavender(b, P, q.x, q.y, z)
            elif kind:
                tulip(b, P, q.x, q.y, z, P[kind])


def meadow(b, P, inside, x0, y0, x1, y1, z, n, seed=8, flowers=('fl_white', 'fl_yel', 'fl_pink', 'fl_vio'), pf=.45):
    """grass tufts and small wild flowers where inside(x, y) is true"""
    q = random.Random(seed)
    for i in range(n):
        x, y = q.uniform(x0, x1), q.uniform(y0, y1)
        if not inside(x, y) or nz(x, y, .35, 9) < -.15:
            continue
        if q.random() < pf:
            for k in range(q.randrange(2, 6)):
                fx, fy = x + q.uniform(-.28, .28), y + q.uniform(-.28, .28)
                b.ball((fx, fy, z + q.uniform(.08, .2)), .045, P[flowers[i % len(flowers)]], n=5)
                card(b, (fx, fy, z + .05), .06, P['leaf'])
        else:
            for k in range(4):
                a = q.random() * 6.28
                d = Vector((math.cos(a) * .05, math.sin(a) * .05, 0))
                c = Vector((x + q.uniform(-.12, .12), y + q.uniform(-.12, .12), z))
                b.face([c - d, c + d, c + UP * q.uniform(.14, .26) + Vector((q.uniform(-.06, .06), q.uniform(-.06, .06), 0))], P['blade'])


# ------------------------------------------------------------------ balloons
def env_profile(R, rows=34, rm=.15, low=1.42, top=.96):
    out = []
    for i in range(rows + 1):
        t = i / rows
        zz = t * (low + top) * R
        if zz <= low * R:
            r = R * rm + (R - R * rm) * math.sin(math.pi / 2 * (zz / (low * R)) ** .88)
        else:
            k = (zz - low * R) / (top * R)
            r = R * math.sqrt(max(0, 1 - k * k))
        out.append((r, zz))
    # more rows near the crown
    return out


def balloon(name, P, x, y, z, R, gores=24, pattern=None, bulge=.035, swags=(), group='Balloons', basket=1.0, zb=None, rot=0.0, rope='rope', tassels=True, flame=True, moor=None, band=None, trims=(), split=False):
    """z = height of the envelope mouth. pattern(g, v) returns a material key. zb = basket floor height.
    split: basket, burner and mooring ropes become an object of their own, NAME_basket"""
    b = MB(name, group)
    prof = env_profile(R)
    INFO.setdefault('_balloons', {})[name] = dict(x=x, y=y, z=z, R=R, gores=gores, rot=rot, prof=[[round(float(q), 4) for q in p_] for p_ in prof])
    sub = 4
    n = gores * sub
    Ht = prof[-1][1]
    rings = []
    for r, zz in prof:
        rg = []
        for k in range(n):
            a = 2 * math.pi * k / n + rot
            u = (k % sub) / sub
            rr = r * (1 + bulge * math.sin(math.pi * u) * (1 if zz > R * .2 else .3))
            rg.append(Vector((x + rr * math.cos(a), y + rr * math.sin(a), z + zz)))
        rings.append(rg)
    for i in range(len(prof) - 1):
        v = (prof[i][1] + prof[i + 1][1]) / 2 / Ht
        for k in range(n):
            j = (k + 1) % n
            q = [rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k]]
            if prof[i + 1][0] < 1e-4:
                q = q[:3]
            b.face(q, P[pattern(k // sub, v)], True)

    def on(a, zz, k=1.012):
        for (r0, z0), (r1, z1) in zip(prof, prof[1:]):
            if z0 <= zz <= z1:
                r = r0 + (r1 - r0) * (zz - z0) / (z1 - z0)
                return Vector((x + r * k * math.cos(a), y + r * k * math.sin(a), z + zz))
        return Vector((x, y, z + Ht))
    for k in range(gores):                       # load tapes
        a = 2 * math.pi * k / gores + rot
        b.tube([on(a, zz, 1.004) + UP * (.05 * max(0.0, (zz / Ht - .78) / .22)) for _, zz in [p_ for i_, p_ in enumerate(prof) if i_ % 2 == 0 or p_[1] > .72 * Ht]], .022 * R / 4, P[rope], n=4)
    for vh, sag, m, wd in swags:                 # gold swags: rope, cloth scallop, tassel
        zz = vh * Ht
        for k in range(gores):
            a0, a1 = 2 * math.pi * k / gores + rot, 2 * math.pi * (k + 1) / gores + rot
            K = 7
            up, lo = [], []
            for i in range(K + 1):
                t = i / K
                a = a0 + (a1 - a0) * t
                dz = sag * 4 * t * (1 - t)
                up.append(on(a, zz - dz * .45, 1.016 + .035 * math.sin(math.pi * t)))
                lo.append(on(a, zz - dz - wd * (.35 + .65 * math.sin(math.pi * t)), 1.018 + .035 * math.sin(math.pi * t)))
            for i in range(K):
                b.face([lo[i], lo[i + 1], up[i + 1], up[i]], P[m], True)
            b.tube(up, .035 * R / 6 + .012, P['gold_dk'], n=5)
            b.tube(lo, .022 * R / 6 + .008, P['gold_lt'], n=4)
            c = on(a0, zz, 1.03)
            if tassels:
                b.ball(c, .075 * R / 6 + .02, P['gold_lt'], n=7)
                b.lathe(c.x, c.y, [(.03 * R / 6, c.z - .06), (.075 * R / 6 + .01, c.z - .42 * R / 6), (.05 * R / 6, c.z - .46 * R / 6)], P['gold'], n=6)
    for vh, sag, rr_, m in trims:                 # corded seam between two cloths
        zz = vh * Ht
        for k in range(gores):
            a0, a1 = 2 * math.pi * k / gores + rot, 2 * math.pi * (k + 1) / gores + rot
            b.tube([on(a0 + (a1 - a0) * i / 6, zz + sag * math.sin(math.pi * i / 6), 1.012 + .03 * math.sin(math.pi * i / 6)) for i in range(7)], rr_, P[m], n=5)
    if band:                                     # painted emblems on the widest part
        band(b, on, gores, rot, Ht)
    rc = R * .185                                 # crown valve: a pieced disc with a rim and a knob
    b.lathe(x, y, [(rc * .92, z + Ht * .985), (rc, z + Ht * .990), (rc, z + Ht * .990 + .05), (rc * .9, z + Ht * .990 + .07)], P['gold_dk'], n=gores)
    b.begin()
    for k in range(gores):
        a0, a1 = 2 * math.pi * k / gores + rot, 2 * math.pi * (k + 1) / gores + rot
        zc_ = z + Ht * .990 + .06
        for r0_, r1_, h0_, h1_ in ((rc * .93, rc * .40, 0, .05), (rc * .40, 0, .05, .07)):
            q = [Vector((x + r0_ * math.cos(a0), y + r0_ * math.sin(a0), zc_ + h0_)), Vector((x + r0_ * math.cos(a1), y + r0_ * math.sin(a1), zc_ + h0_))]
            q += [Vector((x, y, zc_ + h1_))] if r1_ == 0 else [Vector((x + r1_ * math.cos(a1), y + r1_ * math.sin(a1), zc_ + h1_)), Vector((x + r1_ * math.cos(a0), y + r1_ * math.sin(a0), zc_ + h1_))]
            b.face(q, P['gold' if (k + (r1_ == 0)) % 2 else 'gold_lt'])
    b.end()
    b.ball((x, y, z + Ht * .990 + .15), .045 * R + .02, P['gold_dk'], n=9)
    rm = prof[0][0]
    b.lathe(x, y, [(rm * 1.0, z - .02), (rm * 1.10, z - .02), (rm * 1.10, z + .10), (rm * 1.0, z + .10)], P['gold'], n=24)
    # skirt
    zb = z - 2.8 * basket if zb is None else zb
    bs = .78 * basket
    for k in range(gores):
        a0, a1 = 2 * math.pi * k / gores + rot, 2 * math.pi * (k + 1) / gores + rot
        r0, r1 = rm * 1.02, rm * .86
        q = [(x + r1 * math.cos(a0), y + r1 * math.sin(a0), z - .55 * basket), (x + r1 * math.cos(a1), y + r1 * math.sin(a1), z - .55 * basket), (x + r0 * math.cos(a1), y + r0 * math.sin(a1), z), (x + r0 * math.cos(a0), y + r0 * math.sin(a0), z)]
        b.face(q, P[pattern(k, 0.0)])
    ztopb = zb + 1.05 * basket
    zr = ztopb + .95 * basket
    env_ = b
    if split:
        b = MB(name + '_basket', group)
    b.lathe(x, y, [(bs * .72, zr), (bs * .78, zr + .05), (bs * .72, zr + .10)], P['iron'], n=16)
    b.lathe(x, y, [(.12 * basket, zr + .02), (.16 * basket, zr + .28 * basket), (.10 * basket, zr + .36 * basket)], P['brass'], n=10)
    if flame:
        b.lathe(x, y, [(.0, zr + .34 * basket), (.13 * basket, zr + .55 * basket), (.09 * basket, zr + .85 * basket), (0, zr + 1.25 * basket)], P['flame'], n=9)
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.tube([(x + sx * bs * .92, y + sy * bs * .92, ztopb), (x + sx * bs * .5, y + sy * bs * .5, zr + .05)], .03 * basket, P['wood_dk'], n=5)
    for k in range(gores if gores <= 16 else gores // 2):
        a = 2 * math.pi * k / (gores if gores <= 16 else gores // 2) + rot
        env_.tube([(x + bs * .74 * math.cos(a), y + bs * .74 * math.sin(a), zr + .05), (x + rm * 1.05 * math.cos(a), y + rm * 1.05 * math.sin(a), z)], .016 * basket + .004, P[rope], n=4)
    # basket
    c = Fr((x, y, zb), (1, 0, 0), (0, -1, 0))
    b.fbox(c, -bs, bs, -bs, bs, 0, .10 * basket, P['wood_dk'])
    for s0, s1, d0, d1 in ((-bs, bs, bs - .08, bs), (-bs, bs, -bs, -bs + .08), (-bs + .004, -bs + .08, -bs + .08, bs - .08), (bs - .08, bs - .004, -bs + .08, bs - .08)):
        b.fbox(c, s0, s1, d0, d1, .08 * basket, 1.05 * basket, P['wicker'])
    for zz, m, rr in ((1.05, 'leather', .085), (.55, 'wicker_dk', .04), (.12, 'wicker_dk', .05)):
        q = [(-bs, -bs), (bs, -bs), (bs, bs), (-bs, bs), (-bs, -bs)]
        b.tube([(x + u, y + w, zb + zz * basket) for u, w in q], rr * basket, P[m], n=6)
    for i in range(4):
        for f, h in ((Fr((x, y - bs, zb), (1, 0, 0), (0, -1, 0)), -bs * .7 + i * bs * .47), (Fr((x + bs, y, zb), (0, 1, 0), (1, 0, 0)), -bs * .7 + i * bs * .47)):
            if i in (0, 2, 3):
                p = f.p(h, .13 * basket, .62 * basket)
                b.ball(p, 0, P['sack'], n=7, sz=(.12 * basket, .12 * basket, .17 * basket))
                b.tube([p + UP * .15 * basket, p + UP * .42 * basket], .012, P[rope], n=4)
    for m_ in (moor or []):
        m_ = Vector(m_)
        s = (m_ - Vector((x, y, zb))).normalized()
        a = Vector((x + s.x * bs * .8, y + s.y * bs * .8, zr + .05))
        pts = [a.lerp(m_, t / 8) - UP * .5 * 4 * (t / 8) * (1 - t / 8) * .5 for t in range(9)]
        env_.tube(pts, .03, P[rope], n=5)
    b.done()
    if split:
        env_.done()
    return on, Ht


def balloon_mats(P):
    P['rope'] = flat('rope', '#d9bd86', vary=.04)
    P['rope_dk'] = flat('rope_dark', '#a88452', vary=.04)
    P['wicker'] = bricks('wicker', '#b77b3e', '#9c6432', '#6f4426', .16, .085, .012, big=2)
    P['wicker_dk'] = flat('wicker_dark', '#7e4e2a', vary=.05)
    P['leather'] = flat('leather', '#a8483a', .5, .4, vary=.03)
    P['sack'] = flat('sandbag', '#d3b988', vary=.05)
    P['flame'] = emit('flame', '#ffd06a', 6, cam=1.2)
    P['gold'] = flat('silk_gold', '#e9b040', .45, .5, .15, vary=0)
    P['gold_lt'] = flat('silk_gold_lt', '#ffd873', .45, .5, .1, vary=0)
    P['gold_dk'] = flat('silk_gold_dk', '#b87c2c', .5, .4, .1, vary=0)
    for k, c in dict(si_coral='#f0705a', si_cream='#fff1d2', si_teal='#2fa7a0', si_navy='#2b4a80', si_red='#d8404a', si_vio='#8a62c4', si_yel='#f9cf4e', si_blue='#4f9bd6', si_white='#fbf6ea', si_green='#6fb35a', si_pink='#f59ab0', si_or='#f39a3e').items():
        P[k] = flat('silk_' + k[3:], c, .62, .3, vary=0)
