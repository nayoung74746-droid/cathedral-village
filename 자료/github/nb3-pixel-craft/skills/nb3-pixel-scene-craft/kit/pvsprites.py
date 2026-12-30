"""pvsprites (Blender side) - stands the sprites of place.npz into the 3D scene, for light and shadow only.

  S = Sprites(path)
  S.casters(sun)          every sprite throws its own outline as a shadow (a card turned to the light, never seen by the camera)
  S.receivers()           white copies of the sprites and of the soil under the flowers: what light arrives on them
  S.light_pass(path,...)  renders the receivers alone: light per pixel and the number of the item

The pixels themselves never pass through Blender; the compositor (pvcomp.py) takes them 1:1 from the sheet.
"""
import bpy, json, math, os
import numpy as np
from mathutils import Vector

KX, KY, KZ = 22.627416998, 11.313708499, 27.712812921
R2 = .70710678
FRONT = Vector((.50, -.50, .707)).normalized()


def _image(name, a, data=False):
    h, w = a.shape[:2]
    im = bpy.data.images.new(name, w, h, alpha=True, float_buffer=data)
    im.colorspace_settings.name = 'Non-Color'
    if a.shape[2] == 3:
        a = np.dstack([a, np.ones((h, w))])
    im.pixels.foreach_set(a[::-1].astype(np.float32).ravel())
    im.update()
    im.pack()
    return im


def _mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.node_tree.nodes.clear()
    return m, m.node_tree


def _mesh(name, v, f, uv, mat, sid=None, nrm=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(q) for q in v], [], f)
    if uv is not None:
        l = me.uv_layers.new(name='uv')
        l.data.foreach_set('uv', np.asarray(uv, np.float32).ravel())
    if sid is not None:
        a = me.attributes.new('sid', 'FLOAT', 'FACE')
        a.data.foreach_set('value', np.asarray(sid, np.float32))
    me.materials.append(mat)
    me.update()
    if nrm is not None:
        me.normals_split_custom_set([tuple(q) for q in nrm])
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def _rays(ob, camera, shadow, bounce=False):
    ob.visible_camera, ob.visible_shadow = camera, shadow
    ob.visible_diffuse = ob.visible_glossy = ob.visible_transmission = ob.visible_volume_scatter = bounce


class Sprites:
    def __init__(s, path):
        z = np.load(path)
        s.rgba, s.nrm = z['rgba'], z['nrm'].astype(np.float32)
        s.H, s.W = s.rgba.shape[:2]
        s.items, s.lights, s.cast, s.slabs = (json.loads(str(z[k])) for k in ('items', 'lights', 'cast', 'slabs'))
        a = s.rgba.astype(np.float32) / 255
        s.tex = _image('pv_sheet', np.dstack([a[..., 3]] * 3 + [np.ones(a.shape[:2])]), True)
        s.ntex = _image('pv_normals', s.nrm * .5 + .5, True)
        s.mw, s.mc, s.mslab = s._white(), s._card(), s._plain()
        s.obs = {}

    # ---------------- materials
    def _tex(s, t, im):
        n = t.nodes.new('ShaderNodeTexImage')
        n.image, n.interpolation, n.extension = im, 'Closest', 'CLIP'
        return n

    def _aov(s, t, val):
        o = t.nodes.new('ShaderNodeOutputAOV')
        o.aov_name = 'sid'
        t.links.new(val, o.inputs['Value'])

    def _white(s):
        """white cloth cut to the outline of the sprite; its shading follows the painted form"""
        m, t = _mat('pv_receiver')
        a, n = s._tex(t, s.tex), s._tex(t, s.ntex)
        d = t.nodes.new('ShaderNodeBsdfDiffuse')
        d.inputs['Color'].default_value = (.8, .8, .8, 1)
        v = t.nodes.new('ShaderNodeVectorMath')
        v.operation = 'MULTIPLY_ADD'
        v.inputs[1].default_value, v.inputs[2].default_value = (2, 2, 2), (-1, -1, -1)
        t.links.new(n.outputs['Color'], v.inputs[0])
        t.links.new(v.outputs[0], d.inputs['Normal'])
        tr, mx, o = t.nodes.new('ShaderNodeBsdfTransparent'), t.nodes.new('ShaderNodeMixShader'), t.nodes.new('ShaderNodeOutputMaterial')
        t.links.new(a.outputs['Color'], mx.inputs[0])
        t.links.new(tr.outputs[0], mx.inputs[1])
        t.links.new(d.outputs[0], mx.inputs[2])
        t.links.new(mx.outputs[0], o.inputs['Surface'])
        at = t.nodes.new('ShaderNodeAttribute')
        at.attribute_name = 'sid'
        mu = t.nodes.new('ShaderNodeMath')
        mu.operation = 'MULTIPLY'
        t.links.new(at.outputs['Fac'], mu.inputs[0])
        t.links.new(a.outputs['Color'], mu.inputs[1])
        s._aov(t, mu.outputs[0])
        return m

    def _plain(s):
        m, t = _mat('pv_receiver_ground')
        d, o, at = t.nodes.new('ShaderNodeBsdfDiffuse'), t.nodes.new('ShaderNodeOutputMaterial'), t.nodes.new('ShaderNodeAttribute')
        d.inputs['Color'].default_value = (.8, .8, .8, 1)
        t.links.new(d.outputs[0], o.inputs['Surface'])
        at.attribute_name = 'sid'
        s._aov(t, at.outputs['Fac'])
        return m

    def _card(s):
        m, t = _mat('pv_shadow_card')
        a, tr, d, mx, o = s._tex(t, s.tex), t.nodes.new('ShaderNodeBsdfTransparent'), t.nodes.new('ShaderNodeBsdfDiffuse'), t.nodes.new('ShaderNodeMixShader'), t.nodes.new('ShaderNodeOutputMaterial')
        t.links.new(a.outputs['Color'], mx.inputs[0])
        t.links.new(tr.outputs[0], mx.inputs[1])
        t.links.new(d.outputs[0], mx.inputs[2])
        t.links.new(mx.outputs[0], o.inputs['Surface'])
        return m

    # ---------------- shapes
    def _uv(s, it, c0, c1, r0, r1):
        x, y, w, h = it['rect']
        u = lambda c: (x + c) / s.W
        v = lambda r: 1 - (y + r) / s.H
        return [(u(c0), v(r1)), (u(c1), v(r1)), (u(c1), v(r0)), (u(c0), v(r0))]          # bottom left, bottom right, top right, top left

    def _pos(s, it, c, r):
        """world place of a corner of the sprite on its plane"""
        dx, dy = c - it['ax'], r - it['ay']
        P = Vector((it['x'], it['y'], it['z']))
        if it['plane'] == 'S':
            return P + Vector((dx / KX, 0, (KY * dx / KX - dy) / KZ))
        if it['plane'] == 'E':
            return P + Vector((0, dx / KX, (-KY * dx / KX - dy) / KZ))
        if it['plane'] == 'G' or dy > 0:
            return P + Vector((R2, R2, 0)) * (dx / 32) + Vector((R2, -R2, 0)) * (dy / 16)
        return P + Vector((R2, R2, 0)) * (dx / 32) + Vector((0, 0, -dy / KZ))

    def receivers(s, cls):
        """white copies of all sprites of one size class; for the small ones also the ground under leaves and blossoms"""
        v, f, uv, sid, nr = [], [], [], [], []

        def quad(q, u, i, n):
            f.append(tuple(range(len(v), len(v) + 4)))
            v.extend(q)
            uv.extend(u)
            sid.append(i + 1)
            nr.extend([n] * 4)
        for i, it in enumerate(s.items):
            if it['cls'] != cls:
                continue
            w, h = it['rect'][2:]
            n = {'S': Vector((0, -1, 0)), 'E': Vector((1, 0, 0)), 'G': Vector((0, 0, 1))}.get(it['plane'], FRONT)
            if it['plane'] == 'V' and it['ay'] < h:                   # what reaches below the ground point lies on the ground
                m = max(0.0, it['ay'])
                parts = ([(0, m)] if m > 0 else []) + [(m, h)]
            else:
                parts = [(0, h)]
            of = Vector((.61237, -.61237, .5)) * (.16 + it.get('bias', 0))          # a step towards us: same place on the picture, free of the wall or ground it touches
            for r0, r1 in parts:
                quad([s._pos(it, c, r) + of for c, r in ((0, r1), (w, r1), (w, r0), (0, r0))], s._uv(it, 0, w, r0, r1), i, n)
        obs = []
        if v:
            o = _mesh('PV_recv_' + cls, v, f, uv, s.mw, sid, nr)
            _rays(o, True, False)
            obs.append(o)
        if cls == 'small':
            v, f, sid, nr = [], [], [], []
            for k, b in enumerate(s.slabs):
                n = Vector(b['n']).normalized()
                P = [Vector((*p, b['z'])) for p in b['pts']]
                if b['w'] is None:
                    f.append(tuple(range(len(v), len(v) + len(P))))
                    v.extend(P)
                    nr.extend([n] * len(P))
                    sid.append(-(k + 1))
                    continue
                for a, c in zip(P, P[1:]):
                    d = (c - a).normalized()
                    q = Vector((d.y, -d.x, 0)) * (b['w'] / 2)
                    f.append(tuple(range(len(v), len(v) + 4)))
                    v.extend([a + q, c + q, c - q, a - q])
                    nr.extend([n] * 4)
                    sid.append(-(k + 1))
            if v:
                o = _mesh('PV_recv_ground', v, f, None, s.mslab, sid, nr)
                _rays(o, True, False)
                obs.append(o)
        return obs

    def casters(s, sun, cls=('small', 'big'), skip=()):
        """cards that throw the outline of every sprite. sun = where the light comes from (x, y, z)"""
        L = Vector(sun)
        g = Vector((L.x, L.y, 0)).normalized()
        ax = Vector((-g.y, g.x, 0))
        if ax.dot(Vector((R2, R2, 0))) < 0:
            ax = -ax
        v, f, uv = [], [], []
        for i, it in enumerate(s.items):
            if not it['cast'] or it['cls'] not in cls or i in skip:
                continue
            w, h = it['rect'][2:]
            if it['plane'] in 'SE':
                o = Vector((0, -.10, 0)) if it['plane'] == 'S' else Vector((.10, 0, 0))
                q = [s._pos(it, c, r) + o for c, r in ((0, h), (w, h), (w, 0), (0, 0))]
                r1 = h
            elif it['plane'] == 'G':
                continue
            else:
                P = Vector((it['x'], it['y'], it['z']))
                r1 = min(h, max(1, it['ay']))
                q = [P + ax * ((c - it['ax']) / 32) + Vector((0, 0, (it['ay'] - r) / KZ)) for c, r in ((0, r1), (w, r1), (w, 0), (0, 0))]
            f.append(tuple(range(len(v), len(v) + 4)))
            v.extend(q)
            uv.extend(s._uv(it, 0, w, 0, r1))
        obs = []
        if v:
            o = _mesh('PV_cards', v, f, uv, s.mc)
            _rays(o, False, True)
            obs.append(o)
        return obs

    def solids(s):
        """beds and shrubs throw a simple soft-edged shadow"""
        v, f = [], []

        def add(P, F):
            n = len(v)
            v.extend(P)
            f.extend([tuple(n + i for i in q) for q in F])
        for b in s.cast:
            if b['k'] == 'strip':
                P = [Vector((*p, 0)) for p in b['pts']]
                for a, c in zip(P, P[1:]):
                    d = (c - a).normalized()
                    q = Vector((d.y, -d.x, 0)) * (b['w'] / 2)
                    lo, hi = Vector((0, 0, b['z0'])), Vector((0, 0, b['z1']))
                    k = .82
                    add([a + q + lo, c + q + lo, c - q + lo, a - q + lo, a + q * k + hi, c + q * k + hi, c - q * k + hi, a - q * k + hi], [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])
            else:
                c, r = Vector(b['p']), b['r']
                N, M = 12, 6
                P = [c + Vector((r[0] * math.sin(math.pi * j / M) * math.cos(2 * math.pi * i / N), r[1] * math.sin(math.pi * j / M) * math.sin(2 * math.pi * i / N), r[2] * math.cos(math.pi * j / M))) for j in range(M + 1) for i in range(N)]
                add(P, [(j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i) for j in range(M) for i in range(N)])
        if not v:
            return []
        o = _mesh('PV_solids', v, f, None, s.mslab, [0] * len(f))
        _rays(o, False, True)
        return [o]


def light_pass(path, W, H, spp):
    """light that arrives on the receivers, without their colour"""
    import OpenImageIO as oiio
    sc, vl = bpy.context.scene, bpy.context.view_layer
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sc.cycles.samples = spp
    sc.cycles.pixel_filter_type, sc.cycles.filter_width = 'GAUSSIAN', .01
    if 'sid' not in [a.name for a in vl.aovs]:
        a = vl.aovs.add()
        a.name, a.type = 'sid', 'VALUE'
    ims = sc.render.image_settings
    try:
        ims.media_type = 'MULTI_LAYER_IMAGE'
    except Exception:
        pass
    ims.file_format, ims.color_depth = 'OPEN_EXR_MULTILAYER', '32'
    tmp = path[:-4] + '.exr'
    sc.render.filepath = tmp
    bpy.ops.render.render(write_still=True)
    im, k, out = oiio.ImageInput.open(tmp), 0, {}
    while im.seek_subimage(k, 0):
        sp = im.spec()
        nm = sp.getattribute('name') or ''
        if 'Combined' in nm or 'sid' in nm or any('Combined' in c or 'sid' in c for c in sp.channelnames):
            px = im.read_image(k, 0, 0, sp.nchannels, 'float')
            for i, c in enumerate(sp.channelnames):
                out[(c if '.' in c else nm + '.' + c).replace('ViewLayer.', '')] = px[..., i]
        k += 1
    im.close()
    os.remove(tmp)
    L = np.stack([next(v for n, v in out.items() if 'Combined' in n and n.endswith('.' + c)) for c in 'RGB'], -1) / .8
    A = next(v for n, v in out.items() if 'Combined' in n and n.endswith('.A'))
    sid = next(v for n, v in out.items() if n.startswith('sid'))
    np.savez_compressed(path, L=(L * 2 ** sc.view_settings.exposure).astype(np.float32), hit=A > .5, sid=np.rint(sid).astype(np.int32))
    print('LIGHT', path, L.shape, 'items', len(np.unique(np.rint(sid))))
