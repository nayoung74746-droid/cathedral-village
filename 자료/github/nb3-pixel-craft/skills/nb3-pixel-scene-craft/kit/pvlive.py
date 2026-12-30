"""pvlive (Blender side) - the living version of a scene.

Small modelled things that a finished sprite replaces are still worked out (so every random number, and with it every rock,
stays where it was), but they go into an empty builder: only their place is written down for place.py.
"""
import bpy, json, math
from mathutils import Vector
import pvkit, pvparts as pp
from pvkit import MB, srgb, col4, INFO

SPOTS = []
_n = pvkit._part[0]
GHOST = MB('Ghost')
pvkit._part[0] = _n


def _v(p):
    return [round(float(q), 4) for q in p]


def sink(G, *mods):
    """from now on flower boxes, wall lanterns, shrubs and climbers are only noted. G: names of the scene script"""
    def flowerbox(b, P, f, h, d, z, w, kind='red', dep=0.26, trail=True):
        SPOTS.append(dict(k='box', p=_v(f.p(h, d + dep, z + .24)), n=_v(f.n), w=round(w, 3), kind=kind))
        return o_['flowerbox'](GHOST, P, f, h, d, z, w, kind, dep, trail)

    def wall_lantern(b, P, fr, h, z, watt=30, name='wl', color='#ffb861'):
        SPOTS.append(dict(k='lantern', p=_v(fr.p(h, 0, z)), n=_v(fr.n)))
        return o_['wall_lantern'](GHOST, P, fr, h, z, 0, name, color)

    def bush(b, P, x, y, z, r=0.5, n=70, ms=('leaf', 'leaf', 'leaf_lt', 'leaf_dk'), fl=None, nf=10):
        SPOTS.append(dict(k='bush', p=_v((x, y, z)), r=round(r, 3), fl=fl if isinstance(fl, str) else None, of=b.name))
        return o_['bush'](GHOST, P, x, y, z, r, n, ms, fl, nf)

    def ivy(b, P, fr, h0, h1, z0, z1, dens=26, shape='fall', m=('leaf', 'leaf_dk', 'leaf_lt'), fl=None):
        SPOTS.append(dict(k='ivy', o=_v(fr.o), h=_v(fr.h), n=_v(fr.n), h0=h0, h1=h1, z0=z0, z1=z1, shape=shape, fl=fl))
        return o_['ivy'](GHOST, P, fr, h0, h1, z0, z1, dens, shape, m, fl)
    new = dict(flowerbox=flowerbox, wall_lantern=wall_lantern, bush=bush, ivy=ivy)
    o_ = {k: getattr(pp, k) for k in new}
    for k, f in new.items():
        for m in (pp,) + mods:
            if hasattr(m, k):
                setattr(m, k, f)
        G[k] = f


def stage(gone, cast):
    """gone: replaced by sprites that throw their own shadow. cast: a sprite is painted exactly over this shape, the shape keeps throwing the shadow"""
    for o in bpy.data.objects:
        if o.type != 'MESH':
            continue
        if o.name.startswith(tuple(gone)):
            o.hide_render = True
        elif o.name.startswith(tuple(cast)):
            o.visible_camera = o.visible_glossy = False


# ------------------------------------------------------------------ light
def clear_lights():
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']:
        bpy.data.objects.remove(o, do_unlink=True)


def lamplight(lights, watt=95, skip=(), street=2.1):
    """real lamps where the sprites have theirs"""
    for i, l in enumerate(lights):
        if i in skip:
            continue
        p = Vector(l['p']) + Vector(l['out']) * (.30 if l['tag'] != 'lamp' or abs(l['out'][0]) + abs(l['out'][1]) < 1.3 else .02)
        pvkit.point('Night_%s_%d' % (l['tag'], i), tuple(p), l['col'], watt * l['e'] * (street if l['tag'] == 'lamp' and l['p'][2] - 0 > -8 and not (abs(l['out'][0]) == 1 or abs(l['out'][1]) == 1) else 1), max(.05, l['r']))


def panes(names, mat='glass_dark'):
    """all window panes of these buildings, one entry per window: (object, polygons, middle)"""
    out = []
    for o in bpy.data.objects:
        if o.type != 'MESH' or not o.name.startswith(tuple(names)):
            continue
        k = [i for i, m in enumerate(o.data.materials) if m and m.name == mat]
        for p in o.data.polygons:
            if p.material_index in k and p.area > .25:
                out.append((o, p.index, o.matrix_world @ p.center, tuple(p.normal)))
    return out


def light_panes(P, mats):
    """P: [(object, polygon, middle, normal)], mats: material for each or None"""
    for (o, i, c, n), m in zip(P, mats):
        if m is None:
            continue
        k = o.data.materials.find(m.name)
        if k < 0:
            o.data.materials.append(m)
            k = len(o.data.materials) - 1
        o.data.polygons[i].material_index = k


def glow(obs, mat_prefix, strength, tint=(1.0, .80, .52)):
    """silk lit from inside: every vertex of a balloon has its share of the flame's light"""
    for o, z0, R in obs:
        me = o.data
        a = me.attributes.get('glow') or me.attributes.new('glow', 'FLOAT', 'POINT')
        a.data.foreach_set('value', [max(0.0, 1.05 - .52 * max(0, (v.co.z - z0) / R - .15)) if v.co.z > z0 - .8 else 0.0 for v in me.vertices])
    for m in bpy.data.materials:
        if not m.name.startswith(mat_prefix) or not m.node_tree:
            continue
        t = m.node_tree
        b = next((n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if b is None:
            continue
        s = t.nodes.get('pv_glow')
        if s is None:
            at = t.nodes.new('ShaderNodeAttribute')
            at.attribute_name = 'glow'
            s = t.nodes.new('ShaderNodeMath')
            s.name, s.operation = 'pv_glow', 'MULTIPLY'
            t.links.new(at.outputs['Fac'], s.inputs[0])
            t.links.new(s.outputs[0], b.inputs['Emission Strength'])
            c = b.inputs['Base Color']
            mx = t.nodes.new('ShaderNodeMix')
            mx.data_type, mx.blend_type = 'RGBA', 'MULTIPLY'
            mx.inputs['Factor'].default_value = 1
            cs = [q for q in mx.inputs if q.type == 'RGBA']
            if c.is_linked:
                t.links.new(c.links[0].from_socket, cs[0])
            else:
                cs[0].default_value = c.default_value
            cs[1].default_value = (*tint, 1)
            t.links.new(next(q for q in mx.outputs if q.type == 'RGBA'), b.inputs['Emission Color'])
        s.inputs[1].default_value = strength
