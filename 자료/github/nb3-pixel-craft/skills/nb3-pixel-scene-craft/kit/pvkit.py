"""pvkit - the base of the building kit for 2:1 isometric pixel scenes (Blender, headless).

Fixed numbers: orthographic camera, azimuth 45, elevation 30 (true 2:1),
32 px per metre across the screen, a figure about 57 px (2.05 m) tall.

World axes on screen:  +X = right and down,  +Y = right and up,  +Z = up.
Visible wall faces:    S (normal -Y, seen on the left)  and  E (normal +X, seen on the right).
All sizes are metres.
"""
import bpy, math, random
from mathutils import Vector, Matrix, noise as mnoise

PXM = 32.0
R2 = math.sqrt(0.5)
UP = Vector((0, 0, 1))


# ---------------------------------------------------------------- scene / camera
class View:
    """Orthographic game camera. (cx, cy, cz) is the world point at the canvas centre."""

    def __init__(self, w, h, cx, cy, cz):
        self.w, self.h, self.c = w, h, Vector((cx, cy, cz))

    def px(self, x, y, z):
        d = Vector((x, y, z)) - self.c
        return (self.w / 2 + PXM * R2 * (d.x + d.y),
                self.h / 2 + PXM * (R2 * 0.5 * (d.x - d.y) - d.z * math.sqrt(0.75)))

    def make(self, scene):
        cam = bpy.data.cameras.new('GameCamera')
        cam.type = 'ORTHO'
        cam.ortho_scale = max(self.w, self.h) / PXM
        cam.clip_start, cam.clip_end = 0.1, 600
        ob = bpy.data.objects.new('GameCamera', cam)
        e, a = math.radians(30), math.radians(45)
        d = Vector((math.cos(e) * math.sin(a), -math.cos(e) * math.cos(a), math.sin(e)))
        ob.location = self.c + d * 200
        ob.rotation_euler = (math.radians(60), 0, a)
        scene.collection.objects.link(ob)
        scene.camera = ob
        return ob


def new_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.unit_settings.system = 'METRIC'
    return sc


_colls = {}


def coll(name):
    if name in _colls:
        try:
            _colls[name].name
            return _colls[name]
        except ReferenceError:
            pass
    c = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(c)
    _colls[name] = c
    return c


# ---------------------------------------------------------------- materials
def srgb(h):
    if isinstance(h, str):
        h = h.lstrip('#')
        c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    else:
        c = list(h)
    return [(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4) for x in c]


def col4(h):
    return (*srgb(h), 1.0)


_mats = {}
PIXEL = [False]          # native pixel stage: surfaces stay plain in 3D, pixelize.py draws their pattern on the pixel grid
INFO = {}                # what each patterned material is, handed on to pixelize.py


class NT:
    """Tiny helper to wire shader nodes."""

    def __init__(self, name):
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        self.m, self.t = m, m.node_tree
        self.t.nodes.clear()
        self.out = self.n('ShaderNodeOutputMaterial')

    def n(self, kind, **kw):
        nd = self.t.nodes.new(kind)
        for k, v in kw.items():
            setattr(nd, k, v)
        return nd

    def l(self, a, b):
        self.t.links.new(a, b)

    def ramp(self, fac, stops, constant=False):
        r = self.n('ShaderNodeValToRGB')
        cr = r.color_ramp
        if constant:
            cr.interpolation = 'CONSTANT'
        while len(cr.elements) > 1:
            cr.elements.remove(cr.elements[-1])
        cr.elements[0].position, cr.elements[0].color = stops[0][0], col4(stops[0][1])
        for p, c in stops[1:]:
            e = cr.elements.new(p)
            e.color = col4(c)
        self.l(fac, r.inputs[0])
        return r.outputs[0]

    def mixc(self, fac, a, b, mode='MIX'):
        x = self.n('ShaderNodeMix', data_type='RGBA', blend_type=mode)
        for i, v in ((0, fac), (6, a), (7, b)):
            if hasattr(v, 'is_output'):
                self.l(v, x.inputs[i])
            elif i == 0:
                x.inputs[0].default_value = v
            else:
                x.inputs[i].default_value = col4(v) if isinstance(v, str) else v
        return x.outputs[2]

    def math(self, op, a, b=None, c=None):
        x = self.n('ShaderNodeMath', operation=op)
        for i, v in enumerate((a, b, c)):
            if v is None:
                continue
            if hasattr(v, 'is_output'):
                self.l(v, x.inputs[i])
            else:
                x.inputs[i].default_value = v
        return x.outputs[0]

    def uv(self, scale=(1, 1, 1), rot=0.0, loc=(0, 0, 0)):
        t = self.n('ShaderNodeUVMap')
        mp = self.n('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = scale
        mp.inputs['Rotation'].default_value = (0, 0, rot)
        mp.inputs['Location'].default_value = loc
        self.l(t.outputs[0], mp.inputs[0])
        return mp.outputs[0]

    def obj(self, scale=(1, 1, 1)):
        g = self.n('ShaderNodeNewGeometry')
        mp = self.n('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = scale
        self.l(g.outputs['Position'], mp.inputs[0])
        return mp.outputs[0]

    def noise(self, vec, scale, detail=2.0, rough=0.5):
        x = self.n('ShaderNodeTexNoise')
        x.inputs['Scale'].default_value = scale
        x.inputs['Detail'].default_value = detail
        x.inputs['Roughness'].default_value = rough
        self.l(vec, x.inputs['Vector'])
        return x.outputs[0]

    def bsdf(self, color, rough=0.85, spec=0.2, metal=0.0, emit=None, es=0.0, alpha=None, bump=None, bs=0.3):
        b = self.n('ShaderNodeBsdfPrincipled')
        if hasattr(color, 'is_output'):
            self.l(color, b.inputs['Base Color'])
        else:
            b.inputs['Base Color'].default_value = col4(color)
        if hasattr(rough, 'is_output'):
            self.l(rough, b.inputs['Roughness'])
        else:
            b.inputs['Roughness'].default_value = rough
        b.inputs['Specular IOR Level'].default_value = spec
        b.inputs['Metallic'].default_value = metal
        if emit is not None:
            if hasattr(emit, 'is_output'):
                self.l(emit, b.inputs['Emission Color'])
            else:
                b.inputs['Emission Color'].default_value = col4(emit)
            b.inputs['Emission Strength'].default_value = es
        if alpha is not None:
            b.inputs['Alpha'].default_value = alpha
        if bump is not None:
            bp = self.n('ShaderNodeBump')
            bp.inputs['Strength'].default_value = bs
            bp.inputs['Distance'].default_value = 0.03
            self.l(bump, bp.inputs['Height'])
            self.l(bp.outputs[0], b.inputs['Normal'])
        self.l(b.outputs[0], self.out.inputs[0])
        return b


def memo(fn):
    def w(name, *a, **k):
        if name in _mats:
            try:
                _mats[name].name
                return _mats[name]
            except ReferenceError:
                pass
        m = fn(name, *a, **k)
        _mats[name] = m
        return m
    return w


@memo
def flat(name, c, rough=0.85, spec=0.2, metal=0.0, vary=0.06, vs=0.7):
    if name.startswith(('stucco', 'lit_plaster')):
        INFO[name] = dict(k='plaster')
    elif name.startswith(('copper_green', 'roof_metal')):
        INFO[name] = dict(k='metal', w=.56)
    t = NT(name)
    if vary:
        n = t.noise(t.obj(), vs, 3)
        c2 = t.mixc(t.math('MULTIPLY', t.math('SUBTRACT', n, 0.5), 1.0), c, '#ffffff')
        lo = [max(0, x * (1 - vary * 2.2)) for x in srgb(c)]
        hi = [min(1, x * (1 + vary * 2.2)) for x in srgb(c)]
        r = t.n('ShaderNodeValToRGB')
        r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = 0.35, 0.65
        r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (*lo, 1), (*hi, 1)
        t.l(n, r.inputs[0])
        t.bsdf(r.outputs[0], rough, spec, metal)
    else:
        t.bsdf(c, rough, spec, metal)
    return t.m


@memo
def bricks(name, a, b, mortar, w=0.46, h=0.17, gap=0.018, mix=0.55, big=0.5, accent=None, wet=0.0, wscale=0.35):
    """brick / block / paving pattern in metric UVs"""
    INFO[name] = dict(k='brick', a=a, b=b, m=mortar, w=w, h=h, wet=wet)
    t = NT(name)
    uv = t.uv()
    br = t.n('ShaderNodeTexBrick')
    br.offset = 0.5
    br.inputs['Scale'].default_value = 1.0
    br.inputs['Brick Width'].default_value = w
    br.inputs['Row Height'].default_value = h
    br.inputs['Mortar Size'].default_value = gap
    br.inputs['Mortar Smooth'].default_value = 0.0
    br.inputs['Bias'].default_value = 0.0
    br.inputs['Color1'].default_value = col4(a)
    br.inputs['Color2'].default_value = col4(b)
    br.inputs['Mortar'].default_value = col4(mortar)
    t.l(uv, br.inputs['Vector'])
    n = t.noise(t.obj(), big, 3)
    base = t.mixc(mix, br.outputs[0], a)
    shade = t.ramp(n, [(0.3, '#c9c0c8'), (0.7, '#ffffff')])
    c = t.mixc(0.5, base, shade, 'MULTIPLY')
    if PIXEL[0]:
        c = a
        if not wet:
            t.bsdf(c, 0.88, 0.15)
            return t.m
    if not wet:
        t.bsdf(c, 0.88, 0.15, bump=br.outputs[1], bs=-0.25)
        return t.m
    # after the rain: damp stone everywhere, still puddles where the noise is high
    pn = t.noise(t.obj((1, 1, 1)), wscale, 2.5)
    pud = t.n('ShaderNodeMapRange')
    pud.inputs[1].default_value, pud.inputs[2].default_value = 0.60 - 0.12 * wet, 0.64 - 0.12 * wet
    t.l(pn, pud.inputs[0])
    p = pud.outputs[0]
    c2 = t.mixc(t.math('MULTIPLY', p, 0.45), c, '#4b4a63')
    ro = t.math('SUBTRACT', 0.46, t.math('MULTIPLY', p, 0.40))
    b = t.bsdf(c2, ro, 0.5)
    b.inputs['Coat Weight'].default_value = 0.35 * wet
    b.inputs['Coat Roughness'].default_value = 0.16
    return t.m


@memo
def rooftile(name, lo, mid, hi, pitch=0.26, row=0.34):
    """pantiles: rounded columns running down the slope, stepped rows"""
    INFO[name] = dict(k='tile', lo=lo, mid=mid, hi=hi, p=pitch, r=row)
    t = NT(name)
    if PIXEL[0]:
        t.bsdf(mid, .8, .2)
        return t.m
    uv = t.uv()
    sx = t.n('ShaderNodeSeparateXYZ')
    t.l(uv, sx.inputs[0])
    col = t.math('PINGPONG', sx.outputs[0], pitch / 2)
    col = t.math('MULTIPLY', col, 2 / pitch)
    rw = t.math('FRACT', t.math('DIVIDE', sx.outputs[1], row))
    n = t.noise(t.uv((1 / pitch * 0.5, 1 / row * 0.5, 1)), 1.6, 1)
    f = t.math('ADD', t.math('MULTIPLY', col, 0.42), t.math('MULTIPLY', n, 0.62))
    f = t.math('SUBTRACT', f, t.math('MULTIPLY', t.math('LESS_THAN', rw, 0.16), 0.30))
    c = t.ramp(f, [(0.12, lo), (0.42, mid), (0.80, hi)])
    t.bsdf(c, 0.8, 0.2, bump=col, bs=0.5)
    return t.m


@memo
def slates(name, a, b, line, w=0.42, h=0.26):
    INFO[name] = dict(k='slate', a=a, b=b, m=line, w=w, h=h)
    t = NT(name)
    if PIXEL[0]:
        t.bsdf(a, .62, .35)
        return t.m
    br = t.n('ShaderNodeTexBrick')
    br.offset = 0.5
    for k, v in (('Scale', 1.0), ('Brick Width', w), ('Row Height', h), ('Mortar Size', 0.016), ('Mortar Smooth', 0.0)):
        br.inputs[k].default_value = v
    br.inputs['Color1'].default_value = col4(a)
    br.inputs['Color2'].default_value = col4(b)
    br.inputs['Mortar'].default_value = col4(line)
    t.l(t.uv(), br.inputs['Vector'])
    t.bsdf(br.outputs[0], 0.62, 0.35)
    return t.m


@memo
def planks(name, a, b, line, w=0.2, L=2.4, rot=0.0):
    INFO[name] = dict(k='plank', a=a, b=b, m=line, w=w, L=L, rot=rot)
    t = NT(name)
    if PIXEL[0]:
        t.bsdf(a, .7, .25)
        return t.m
    br = t.n('ShaderNodeTexBrick')
    br.offset = 0.37
    for k, v in (('Scale', 1.0), ('Brick Width', L), ('Row Height', w), ('Mortar Size', 0.012), ('Mortar Smooth', 0.0)):
        br.inputs[k].default_value = v
    br.inputs['Color1'].default_value = col4(a)
    br.inputs['Color2'].default_value = col4(b)
    br.inputs['Mortar'].default_value = col4(line)
    t.l(t.uv(rot=rot), br.inputs['Vector'])
    t.bsdf(br.outputs[0], 0.7, 0.25)
    return t.m


@memo
def marble(name, a, b, joint, dot, w=1.25, rot=0.0):
    """polished floor: square slabs in two tones, a small stone set into every corner"""
    INFO[name] = dict(k='marble', a=a, b=b, m=joint, d=dot, w=w, rot=rot)
    t = NT(name)
    t.bsdf(a, .6, .2)
    return t.m


@memo
def mosaic(name, colours, line, w=0.5, h=0.31, rows=(0, 12), mix=2.6, accent=None):
    """rounded tiles like the scales of a fish, w metres wide. The colours follow each other over these rows, `mix` rows blend into each other"""
    INFO[name] = dict(k='scale', cols=list(colours), m=line, w=w, h=h, v0=rows[0], v1=rows[1], mix=mix, acc=accent)
    t = NT(name)
    t.bsdf(colours[len(colours) // 2], .7, .2)
    return t.m


@memo
def sand(name, c, w=0.60):
    """a beach: one colour with broken ripples, w metres from one to the next"""
    INFO[name] = dict(k='sand', w=w)
    t = NT(name)
    t.bsdf(c, .95, .05)
    return t.m


@memo
def stripes(name, a, b, w=0.3, axis=0, rough=0.9, es=0.0):
    t = NT(name)
    s = t.n('ShaderNodeSeparateXYZ')
    t.l(t.uv(), s.inputs[0])
    f = t.math('LESS_THAN', t.math('FRACT', t.math('DIVIDE', s.outputs[axis], w * 2)), 0.5)
    c = t.mixc(f, a, b)
    t.bsdf(c, rough, 0.1, emit=c if es else None, es=es)
    return t.m


def _strength(t, s, cam, gloss=None):
    """camera sees 'cam', everything else gets 's' (light) and mirrors get 'gloss' (so a bulb is no dot on wet stone)"""
    if cam is None:
        return s
    lp = t.n('ShaderNodeLightPath')
    k = t.math('ADD', t.math('MULTIPLY', lp.outputs['Is Camera Ray'], cam - s), s)
    if gloss is not None:
        k = t.math('ADD', k, t.math('MULTIPLY', lp.outputs['Is Glossy Ray'], gloss - s))
    return k


@memo
def emit(name, c, s=5.0, cam=None, gloss=None):
    t = NT(name)
    e = t.n('ShaderNodeEmission')
    e.inputs[0].default_value = col4(c)
    k = _strength(t, s, cam, gloss)
    if hasattr(k, 'is_output'):
        t.l(k, e.inputs[1])
    else:
        e.inputs[1].default_value = k
    t.l(e.outputs[0], t.out.inputs[0])
    return t.m


@memo
def litglass(name, deep='#c8742a', mid='#f2a848', hot='#ffe39a', s=2.2, scale=1.4, cam=None, zgrad=None):
    """a warm lit room behind glass: soft shapes, brighter toward the middle"""
    t = NT(name)
    n = t.noise(t.obj(), scale, 1.5)
    if zgrad:      # (z of the hottest level, falloff in metres)
        g = t.n('ShaderNodeNewGeometry')
        sp = t.n('ShaderNodeSeparateXYZ')
        t.l(g.outputs['Position'], sp.inputs[0])
        d = t.math('DIVIDE', t.math('ABSOLUTE', t.math('SUBTRACT', sp.outputs[2], zgrad[0])), zgrad[1])
        n = t.math('ADD', t.math('MULTIPLY', n, 0.35), t.math('SUBTRACT', 0.62, t.math('MULTIPLY', d, 0.42)))
    c = t.ramp(n, [(0.32, deep), (0.48, mid), (0.66, hot)])
    e = t.n('ShaderNodeEmission')
    t.l(c, e.inputs[0])
    k = _strength(t, s, cam)
    if hasattr(k, 'is_output'):
        t.l(k, e.inputs[1])
    else:
        e.inputs[1].default_value = k
    t.l(e.outputs[0], t.out.inputs[0])
    return t.m


@memo
def paperglow(name, cols=('#ffca6a', '#ffb350', '#ffdc92', '#ff9f5c'), s=9, cam=1.05):
    """lantern paper: every lantern has its own even, warm tone"""
    t = NT(name)
    at = t.n('ShaderNodeAttribute')
    at.attribute_type, at.attribute_name = 'GEOMETRY', 'part'
    wn = t.n('ShaderNodeTexWhiteNoise')
    wn.noise_dimensions = '1D'
    t.l(at.outputs['Fac'], wn.inputs['W'])
    c = t.ramp(wn.outputs[0], [(i / len(cols), k) for i, k in enumerate(cols)], constant=True)
    e = t.n('ShaderNodeEmission')
    t.l(c, e.inputs[0])
    k = _strength(t, s, cam)
    if hasattr(k, 'is_output'):
        t.l(k, e.inputs[1])
    else:
        e.inputs[1].default_value = k
    t.l(e.outputs[0], t.out.inputs[0])
    return t.m


@memo
def darkglass(name, c='#1f3f55', hi='#6d9bb0'):
    t = NT(name)
    n = t.noise(t.obj((1, 1, 0.55)), 1.1, 0.5)
    k = t.ramp(n, [(0.46, c), (0.62, hi)])
    t.bsdf(k, 0.12, 0.6)
    return t.m


def pane(t, name, shader, c, a, glint=1.0, sun=None):
    """clear glass. In the pixel stage the camera looks straight through it and pixelize.py paints tint and glints.
    sun: colour that sunlight keeps when it falls through the pane (None: what the glass itself lets pass)"""
    if sun:
        l_ = t.n('ShaderNodeLightPath')
        ts = t.n('ShaderNodeBsdfTransparent')
        ts.inputs[0].default_value = col4(sun)
        ms = t.n('ShaderNodeMixShader')
        t.l(l_.outputs['Is Shadow Ray'], ms.inputs[0])
        t.l(shader, ms.inputs[1])
        t.l(ts.outputs[0], ms.inputs[2])
        shader = ms.outputs[0]
    if PIXEL[0]:
        INFO[name] = dict(k='pane', c=c, a=a, g=glint)
        lp = t.n('ShaderNodeLightPath')
        tr = t.n('ShaderNodeBsdfTransparent')
        mx = t.n('ShaderNodeMixShader')
        t.l(lp.outputs['Is Camera Ray'], mx.inputs[0])
        t.l(shader, mx.inputs[1])
        t.l(tr.outputs[0], mx.inputs[2])
        shader = mx.outputs[0]
    t.l(shader, t.out.inputs[0])
    return t.m


@memo
def clearglass(name, c='#a9e0e6', a=0.18, sun=None):
    t = NT(name)
    tr = t.n('ShaderNodeBsdfTransparent')
    gl = t.n('ShaderNodeBsdfGlossy')
    gl.inputs['Roughness'].default_value = 0.06
    df = t.n('ShaderNodeBsdfDiffuse')
    df.inputs[0].default_value = col4(c)
    m1 = t.n('ShaderNodeMixShader')
    m1.inputs[0].default_value = 0.35
    t.l(df.outputs[0], m1.inputs[1])
    t.l(gl.outputs[0], m1.inputs[2])
    m2 = t.n('ShaderNodeMixShader')
    m2.inputs[0].default_value = a
    t.l(tr.outputs[0], m2.inputs[1])
    t.l(m1.outputs[0], m2.inputs[2])
    return pane(t, name, m2.outputs[0], c, a, sun=sun)


@memo
def water(name, deep='#0e4a5c', mid='#167084', hi='#2f9aa6', rough=0.07, wave=1.0, glossy=0.45, stretch=(0.5, 0.5, 1)):
    INFO[name] = dict(k='water', lo=deep, mid=mid, hi=hi)
    t = NT(name)
    n = t.noise(t.obj((0.16, 0.16, 1)), 1.0, 2)
    c = t.ramp(n, [(0.3, deep), (0.52, mid), (0.75, hi)])
    df = t.n('ShaderNodeBsdfDiffuse')
    t.l(c, df.inputs[0])
    gl = t.n('ShaderNodeBsdfGlossy')
    gl.inputs['Roughness'].default_value = rough
    w = t.noise(t.obj((1.6 * stretch[0], 1.6 * stretch[1], 1)), 1.0, 2)
    bp = t.n('ShaderNodeBump')
    bp.inputs['Strength'].default_value = 0.25 * wave
    bp.inputs['Distance'].default_value = 0.10
    t.l(w, bp.inputs['Height'])
    t.l(bp.outputs[0], gl.inputs['Normal'])
    mx = t.n('ShaderNodeMixShader')
    mx.inputs[0].default_value = glossy
    t.l(df.outputs[0], mx.inputs[1])
    t.l(gl.outputs[0], mx.inputs[2])
    t.l(mx.outputs[0], t.out.inputs[0])
    return t.m


@memo
def leaves(name, lo, mid, hi, scale=2.2, trans=0.0, glow=None, gs=0.0):
    """trans: share of light that passes through a leaf (warm rims at dusk). glow/gs: coloured floor so shade never turns black"""
    t = NT(name)
    n = t.noise(t.obj(), scale, 2)
    g = t.n('ShaderNodeNewGeometry')
    s = t.n('ShaderNodeSeparateXYZ')
    t.l(g.outputs['Normal'], s.inputs[0])
    f = t.math('ADD', t.math('MULTIPLY', n, 0.75), t.math('MULTIPLY', s.outputs[2], 0.18))
    c = t.ramp(f, [(0.28, lo), (0.45, mid), (0.62, hi)])
    if not trans and not glow:
        t.bsdf(c, 0.9, 0.05)
        return t.m
    d = t.n('ShaderNodeBsdfDiffuse')
    t.l(c, d.inputs[0])
    out = d.outputs[0]
    if trans:
        tr = t.n('ShaderNodeBsdfTranslucent')
        t.l(c, tr.inputs[0])
        mx = t.n('ShaderNodeMixShader')
        mx.inputs[0].default_value = trans
        t.l(out, mx.inputs[1])
        t.l(tr.outputs[0], mx.inputs[2])
        out = mx.outputs[0]
    if glow:
        e = t.n('ShaderNodeEmission')
        e.inputs[0].default_value = col4(glow)
        e.inputs[1].default_value = gs
        ad = t.n('ShaderNodeAddShader')
        t.l(out, ad.inputs[0])
        t.l(e.outputs[0], ad.inputs[1])
        out = ad.outputs[0]
    t.l(out, t.out.inputs[0])
    return t.m


# ---------------------------------------------------------------- mesh builder
class Fr:
    """local frame on a wall: h along the wall, d outwards, z up"""

    def __init__(self, o, h, n):
        self.o, self.h, self.n = Vector(o), Vector(h).normalized(), Vector(n).normalized()

    def p(self, h, d, z):
        return self.o + self.h * h + self.n * d + UP * z

    def sub(self, h, d, z):
        return Fr(self.p(h, d, z), self.h, self.n)


def face_S(x0, y, z):
    return Fr((x0, y, z), (1, 0, 0), (0, -1, 0))


def face_E(x, y0, z):
    return Fr((x, y0, z), (0, 1, 0), (1, 0, 0))


def face_rot(cx, cy, z, r, ang):
    """tangent frame on a round tower. ang in degrees: -90 faces S, 0 faces E, -45 faces the camera"""
    a = math.radians(ang)
    n = Vector((math.cos(a), math.sin(a), 0))
    h = Vector((-math.sin(a), math.cos(a), 0))
    return Fr(Vector((cx, cy, z)) + n * r, h, n)


_part = [0]


def _new_part():
    _part[0] += 1
    return _part[0]


def _solid(fn):
    """every box, tube, ball ... is one part, so the pixel pass can outline parts instead of polygons"""
    def w(self, *a, **k):
        if self.hold:
            return fn(self, *a, **k)
        self.hold, self.cur = True, _new_part()
        try:
            return fn(self, *a, **k)
        finally:
            self.hold, self.cur = False, self.raw
    return w


class MB:
    """collects faces and becomes one editable object"""

    def __init__(self, name, group='Scene'):
        self.name, self.group = name, group
        self.v, self.f, self.mi, self.mats, self.mx, self.sm = [], [], [], [], {}, []
        self.pt, self.hold, self.raw = [], False, _new_part()
        self.xuv = []                      # pattern coordinates given by hand (round walls), else None
        self.cur = self.raw

    def _eps(self):
        """a different fraction of a millimetre for every part: two parts never share exactly the same plane"""
        return .0002 + .0011 * ((self.cur * .6180339887) % 1.0)

    def nosh(self):
        """a companion mesh for hair-thin bars: in the pixel stage they cast no shadow (it would only be scribble)"""
        if not PIXEL[0]:
            return self
        if getattr(self, 'thin', None) is None:
            self.thin = MB(self.name + '_bars', self.group)
        return self.thin

    def begin(self):
        """everything until end() counts as one part (a leaf clump, a sail)"""
        self.hold, self.cur = True, _new_part()

    def end(self):
        self.hold, self.cur = False, self.raw

    def _m(self, m):
        k = m.name
        if k not in self.mx:
            self.mx[k] = len(self.mats)
            self.mats.append(m)
        return self.mx[k]

    def face(self, pts, m, smooth=False, uv=None):
        n = len(self.v)
        self.v += [tuple(p) for p in pts]
        self.f.append(tuple(range(n, n + len(pts))))
        self.mi.append(self._m(m))
        self.sm.append(smooth)
        self.pt.append(self.cur)
        self.xuv.append(uv)

    @_solid
    def box(self, x0, y0, z0, x1, y1, z1, m, top=None):
        f = Fr((x0, y0, z0), (1, 0, 0), (0, -1, 0))
        self.fbox(f, 0, x1 - x0, -(y1 - y0), 0, 0, z1 - z0, m, top)

    @_solid
    def fbox(self, fr, h0, h1, d0, d1, z0, z1, m, top=None):
        p = fr.p
        e_ = self._eps()
        h0, h1, d0, d1, z0, z1 = h0 - e_, h1 + e_, d0 - e_, d1 + e_, z0 - e_, z1 + e_
        a, b, c, d = p(h0, d1, z0), p(h1, d1, z0), p(h1, d1, z1), p(h0, d1, z1)
        e, f, g, h = p(h0, d0, z0), p(h1, d0, z0), p(h1, d0, z1), p(h0, d0, z1)
        for q in ((a, b, c, d), (f, e, h, g), (e, a, d, h), (b, f, g, c), (e, f, b, a)):
            self.face(q, m)
        self.face((d, c, g, h), top or m)

    @_solid
    def prism(self, poly, z0, z1, m, top=None, bottom=True):
        """poly: list of (x,y) counter-clockwise"""
        n = len(poly)
        z0, z1 = z0 - self._eps(), z1 + self._eps()
        for i in range(n):
            a, b = poly[i], poly[(i + 1) % n]
            self.face([(a[0], a[1], z0), (b[0], b[1], z0), (b[0], b[1], z1), (a[0], a[1], z1)], m)
        self.face([(p[0], p[1], z1) for p in poly], top or m)
        if bottom:
            self.face([(p[0], p[1], z0) for p in reversed(poly)], m)

    @_solid
    def fprism(self, fr, prof, d0, d1, m, side=None):
        """profile (h,z) list extruded along the outward normal"""
        n = len(prof)
        self.face([fr.p(h, d1, z) for h, z in prof], m)
        self.face([fr.p(h, d0, z) for h, z in reversed(prof)], m)
        for i in range(n):
            a, b = prof[i], prof[(i + 1) % n]
            self.face([fr.p(a[0], d0, a[1]), fr.p(b[0], d0, b[1]), fr.p(b[0], d1, b[1]), fr.p(a[0], d1, a[1])], side or m)

    # -- round things
    @_solid
    def cyl(self, cx, cy, z0, z1, r0, m, r1=None, n=20, cap=True, top=None, smooth=True, a0=0, a1=360):
        r1 = r0 if r1 is None else r1
        full = abs(a1 - a0) >= 360
        k = n if full else n + 1
        an = [math.radians(a0 + (a1 - a0) * i / n) for i in range(k)]
        lo = [(cx + r0 * math.cos(a), cy + r0 * math.sin(a), z0) for a in an]
        hi = [(cx + r1 * math.cos(a), cy + r1 * math.sin(a), z1) for a in an]
        rm, sl = max(r0, r1), math.hypot(r1 - r0, z1 - z0)
        for i in range(n):
            j = (i + 1) % k
            u0, u1 = math.radians(a0 + (a1 - a0) * i / n) * rm, math.radians(a0 + (a1 - a0) * (i + 1) / n) * rm
            self.face([lo[i], lo[j], hi[j], hi[i]], m, smooth, uv=[(u0, z0), (u1, z0), (u1, z0 + sl), (u0, z0 + sl)])
        if cap and r1 > 1e-4:
            self.face(hi, top or m)
        if cap and r0 > 1e-4:
            self.face(list(reversed(lo)), m)

    @_solid
    def lathe(self, cx, cy, prof, m, n=24, smooth=True, a0=0, a1=360, mats=None):
        """prof: list of (r,z); mats: optional material per band"""
        full = abs(a1 - a0) >= 360
        k = n if full else n + 1
        an = [math.radians(a0 + (a1 - a0) * i / n) for i in range(k)]
        rings = [[(cx + r * math.cos(a), cy + r * math.sin(a), z) for a in an] for r, z in prof]
        rm = max(r for r, z in prof)
        v0 = prof[0][1]
        for b in range(len(prof) - 1):
            mm = mats[b] if mats else m
            v1 = v0 + math.hypot(prof[b + 1][0] - prof[b][0], prof[b + 1][1] - prof[b][1]) * (1 if prof[b + 1][1] >= prof[b][1] else -1)
            flat_ = abs(prof[b + 1][1] - prof[b][1]) < .32 * abs(prof[b + 1][0] - prof[b][0])
            for i in range(n):
                j = (i + 1) % k
                u0, u1 = math.radians(a0 + (a1 - a0) * i / n) * rm, math.radians(a0 + (a1 - a0) * (i + 1) / n) * rm
                q = [rings[b][i], rings[b][j], rings[b + 1][j], rings[b + 1][i]]
                w = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
                if prof[b][0] < 1e-4:
                    q, w = [q[0], q[2], q[3]], [w[0], w[2], w[3]]
                elif prof[b + 1][0] < 1e-4:
                    q, w = q[:3], w[:3]
                self.face(q, mm, smooth, uv=None if flat_ else w)
            v0 = v1

    @_solid
    def tube(self, pts, r, m, n=6, smooth=True, taper=1.0):
        """round tube through 3D points"""
        pts = [Vector(p) for p in pts]
        if PIXEL[0]:
            r = max(r, .0172)
        r += self._eps()
        rings = []
        for i, p in enumerate(pts):
            d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)])
            d = d.normalized() if d.length > 1e-6 else Vector((0, 0, 1))
            a = d.cross(UP)
            a = a.normalized() if a.length > 1e-3 else Vector((1, 0, 0))
            b = d.cross(a).normalized()
            rr = r * (1 + (taper - 1) * i / max(1, len(pts) - 1))
            rings.append([p + a * rr * math.cos(2 * math.pi * k / n) + b * rr * math.sin(2 * math.pi * k / n) for k in range(n)])
        for i in range(len(rings) - 1):
            for k in range(n):
                j = (k + 1) % n
                self.face([rings[i][k], rings[i + 1][k], rings[i + 1][j], rings[i][j]], m, smooth)
        self.face(list(reversed(rings[-1])), m)
        self.face(rings[0], m)

    @_solid
    def ball(self, c, r, m, n=10, sz=None, smooth=True):
        rx, ry, rz = sz or (r, r, r)
        h = max(4, n // 2 + 1)
        rows = []
        for i in range(h + 1):
            th = math.pi * i / h
            rows.append([(c[0] + rx * math.sin(th) * math.cos(2 * math.pi * k / n),
                          c[1] + ry * math.sin(th) * math.sin(2 * math.pi * k / n),
                          c[2] - rz * math.cos(th)) for k in range(n)])
        for i in range(h):
            for k in range(n):
                j = (k + 1) % n
                q = [rows[i][k], rows[i][j], rows[i + 1][j], rows[i + 1][k]]
                if i == 0:
                    q = [q[0], q[2], q[3]]
                if i == h - 1:
                    q = q[:3]
                self.face(q, m, smooth)

    def done(self, coll_name=None):
        if getattr(self, 'thin', None) is not None:
            t_ = self.thin.done(coll_name)
            if t_:
                t_.visible_shadow = False
        if not self.f:
            return None
        if any(self.sm):                     # weld smooth faces so tubes, domes and balloons shade round
            key, vv, ff = {}, [], []
            for f, sm in zip(self.f, self.sm):
                if not sm:
                    ff.append(tuple(range(len(vv), len(vv) + len(f))))
                    vv += [self.v[i] for i in f]
                    continue
                q = []
                for i in f:
                    k = tuple(round(c, 5) for c in self.v[i])
                    if k not in key:
                        key[k] = len(vv)
                        vv.append(self.v[i])
                    q.append(key[k])
                ff.append(tuple(q))
            good = [i for i, f in enumerate(ff) if len(set(f)) == len(f)]
            self.f = [ff[i] for i in good]
            self.mi = [self.mi[i] for i in good]
            self.sm = [self.sm[i] for i in good]
            self.pt = [self.pt[i] for i in good]
            self.xuv = [self.xuv[i] for i in good]
            self.v = vv
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.v, [], self.f)
        for m in self.mats:
            me.materials.append(m)
        me.polygons.foreach_set('material_index', self.mi)
        me.polygons.foreach_set('use_smooth', self.sm)
        if any(self.sm):
            me.set_sharp_from_angle(angle=math.radians(42))
        at = me.attributes.new('part', 'INT', 'FACE')
        at.data.foreach_set('value', self.pt)
        uv = me.uv_layers.new(name='metric')
        co = [Vector(v) for v in self.v]
        data = [0.0] * (2 * len(me.loops))
        loc, walls, edge = {}, [], {}
        for p, xu in zip(me.polygons, self.xuv):
            n = p.normal
            li = list(p.loop_indices)
            if xu is not None and len(xu) == len(li):
                for k, l_ in enumerate(li):
                    data[2 * l_], data[2 * l_ + 1] = xu[k]
                continue
            if abs(n.z) > 0.95:
                u, w = Vector((1, 0, 0)), Vector((0, 1, 0))
            else:
                u = UP.cross(n)
                u.normalize()
                w = n.cross(u)
            q = [co[me.loops[l_].vertex_index] for l_ in li]
            loc[p.index] = [li, [(c.dot(u), c.dot(w)) for c in q], 0.0]
            if abs(n.z) < .25 and not p.use_smooth:
                walls.append(p.index)
                key = [tuple(round(x, 3) for x in c) for c in q]
                for k in range(len(q)):
                    a_, b_ = key[k], key[(k + 1) % len(q)]
                    if a_[:2] == b_[:2] and abs(a_[2] - b_[2]) > .05:       # upright edge: the wall may carry on round the bend
                        edge.setdefault((a_[:2], p.material_index), []).append((p.index, loc[p.index][1][k][0], n.copy()))
        nb = {}
        for ed in edge.values():
            if len(ed) == 2 and .5 < ed[0][2].dot(ed[1][2]) < .99999:     # a bend, not a corner
                (f0, u0, _), (f1, u1, _) = ed
                nb.setdefault(f0, []).append((f1, u0 - u1))
                nb.setdefault(f1, []).append((f0, u1 - u0))
        seen = set()
        for f0 in walls:
            if f0 in seen or f0 not in nb:
                continue
            seen.add(f0)
            st = [f0]
            while st:
                f = st.pop()
                for g, d in nb.get(f, []):
                    if g not in seen:
                        seen.add(g)
                        loc[g][2] = loc[f][2] + d
                        st.append(g)
        for li, q, off in loc.values():
            for l_, (u_, w_) in zip(li, q):
                data[2 * l_], data[2 * l_ + 1] = u_ + off, w_
        uv.data.foreach_set('uv', data)
        me.validate(clean_customdata=False)
        me.update()
        ob = bpy.data.objects.new(self.name, me)
        coll(coll_name or self.group).objects.link(ob)
        return ob


# ---------------------------------------------------------------- lights
def point(name, p, color, watt, r=0.12, group='Lights', cam=False):
    l = bpy.data.lights.new(name, 'POINT')
    l.color, l.energy, l.shadow_soft_size = srgb(color), watt, r
    o = bpy.data.objects.new(name, l)
    o.location = p
    coll(group).objects.link(o)
    o.visible_camera = cam
    o.visible_glossy = False      # only real lamps and windows show in puddles
    return o


def area(name, p, look, color, watt, w, h=None, group='Lights', spread=180):
    l = bpy.data.lights.new(name, 'AREA')
    l.shape = 'RECTANGLE'
    l.size, l.size_y = w, h or w
    l.color, l.energy = srgb(color), watt
    l.spread = math.radians(spread)
    o = bpy.data.objects.new(name, l)
    o.location = p
    d = Vector(look) - Vector(p)
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    coll(group).objects.link(o)
    o.visible_camera = False
    return o


def sun(name, frm, color, strength, angle=1.5, group='Lights'):
    """frm: vector pointing from the scene towards the sun"""
    l = bpy.data.lights.new(name, 'SUN')
    l.color, l.energy, l.angle = srgb(color), strength, math.radians(angle)
    o = bpy.data.objects.new(name, l)
    o.rotation_euler = (-Vector(frm)).to_track_quat('-Z', 'Y').to_euler()
    coll(group).objects.link(o)
    return o


def world(color, strength):
    w = bpy.data.worlds.new('Ambient')
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get('Background') or w.node_tree.nodes.new('ShaderNodeBackground')
    bg.inputs[0].default_value = col4(color)
    bg.inputs[1].default_value = strength
    return w


def world_gradient(top, side, strength):
    """sky dome: colour from above differs from colour at the horizon"""
    w = bpy.data.worlds.new('AmbientGrad')
    bpy.context.scene.world = w
    w.use_nodes = True
    t = w.node_tree
    t.nodes.clear()
    out = t.nodes.new('ShaderNodeOutputWorld')
    bg = t.nodes.new('ShaderNodeBackground')
    tc = t.nodes.new('ShaderNodeTexCoord')
    sp = t.nodes.new('ShaderNodeSeparateXYZ')
    r = t.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = 0.0, 0.8
    r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = col4(side), col4(top)
    t.links.new(tc.outputs['Generated'], sp.inputs[0])
    t.links.new(sp.outputs[2], r.inputs[0])
    t.links.new(r.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = strength
    t.links.new(bg.outputs[0], out.inputs[0])
    return w


# ---------------------------------------------------------------- render
def setup_cycles(w, h, spp=96, transparent=True, exposure=0.0, look='None', view='Standard', gpu=True):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    if gpu:
        pr = bpy.context.preferences.addons['cycles'].preferences
        try:
            pr.compute_device_type = 'METAL'
            pr.get_devices()
            for d in pr.devices:
                d.use = d.type == 'METAL'
            sc.cycles.device = 'GPU'
        except Exception as e:
            print('GPU unavailable', e)
    sc.cycles.samples = spp
    sc.cycles.use_adaptive_sampling = True
    sc.cycles.adaptive_threshold = 0.02
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 6
    sc.cycles.diffuse_bounces = 3
    sc.cycles.glossy_bounces = 3
    sc.cycles.transparent_max_bounces = 12
    sc.cycles.sample_clamp_indirect = 4
    sc.cycles.caustics_reflective = False
    sc.cycles.caustics_refractive = False
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = transparent
    sc.view_settings.view_transform = view
    try:
        sc.view_settings.look = look
    except Exception:
        pass
    sc.view_settings.exposure = exposure
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.image_settings.color_depth = '8'


def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def save_blend(path):
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=True)
