"""pvjobs (Blender side) - every render of a living scene in one session, so that nothing moves between two moods.

  build_scene.py --live place.npz --out DIR --name NAME --jobs base:morning,small:morning,big:morning,ref,...

  base:MOOD      the scene without its movers and without the painted things; these still throw their shadows
  small:MOOD     light that falls on the small sprites and on the soil of the beds (shadows of trees, lamps and buildings included)
  big:MOOD       light that falls on trees, lamps and other tall sprites
  shape:MOOD     light on the 3D shapes under the painted props
  ref            the light the sprites were painted in: the morning sun, nothing in its way (for all three)
  NAME:MOOD      one of the solo things alone; NAME:MOOD:k:n in pose k of n, with poses={NAME: spin(...) or lean(...)}
"""
import bpy, math, os, random
import numpy as np
from mathutils import Vector
import pvkit, pvlive
from pvsprites import Sprites, light_pass
from pvpix import render_px


def rest(o):
    """the points of a mesh as it was built"""
    me = o.data
    v = np.empty(len(me.vertices) * 3, np.float32)
    if 'rest' not in me.attributes:
        me.vertices.foreach_get('co', v)
        me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', v)
    me.attributes['rest'].data.foreach_get('vector', v)
    return v.reshape(-1, 3).copy()


def spin(p, axis, step):
    """pose for wheels and sails: k steps of so many degrees round the axis ('x' or 'y') that runs through the point p"""
    def f(obs, k, n):
        a, (i, j) = math.radians(k * step), (1, 2) if axis == 'x' else (2, 0)
        for o in obs:
            v = rest(o)
            q, r = v[:, i] - p[i], v[:, j] - p[j]
            v[:, i], v[:, j] = p[i] + q * math.cos(a) - r * math.sin(a), p[j] + q * math.sin(a) + r * math.cos(a)
            o.data.vertices.foreach_set('co', v.ravel())
            o.data.update()
    return f


def lean(foot, top, amp):
    """pose for what sways on ropes or in the wind: k from -n to n, still at the height foot, amp metres to the side at the height top"""
    def f(obs, k, n):
        for o in obs:
            v = rest(o)
            t = np.clip((v[:, 2] - foot) / (top - foot), 0, 1) ** 1.25 * amp * k / n * .7071
            pvkit.INFO.update(_sway=amp * k / n, _swayer=o.name, _swayz=(foot, top))
            v[:, 0] += t
            v[:, 1] += t
            o.data.vertices.foreach_set('co', v.ravel())
            o.data.update()
    return f


def run(A, G, C):
    P, W, H, light = G['P'], G['W'], G['H'], G['light']
    sc = bpy.context.scene
    sc.cycles.transparent_max_bounces = 160
    S = Sprites(A.live)
    pvlive.stage(C['gone'], C['cast'])
    mesh = [o for o in bpy.data.objects if o.type == 'MESH' and not o.hide_render]
    solo = {k: [o for o in mesh if o.name in v] for k, v in C['solo'].items()}
    movers = [o for v in solo.values() for o in v]
    shapes = [o for o in mesh if o.name.startswith(tuple(C['cast']))]
    afloat = [o for o in mesh if C.get('afloat') and o.name.startswith(tuple(C['afloat']))]          # boats move: their shadow and mirror image belong to the player
    for o in afloat:
        o.visible_shadow = False
        o.visible_diffuse = o.visible_glossy = o.visible_transmission = False
    recv = {c: S.receivers(c) for c in ('small', 'big')}
    solids = S.solids()
    for o in solids + sum(recv.values(), []):
        o.hide_render = True
    # window panes: which ones are lit at night
    rnd = random.Random(7)
    pn = pvlive.panes(C.get('houses', ()))
    warm = [pvkit.litglass('window_glass_%d' % i, *c, 1.0, 1.1, cam=.95) for i, c in enumerate((('#c8742a', '#f2a848', '#ffe39a'), ('#b9652c', '#e89a4a', '#ffd48a'), ('#a8683c', '#d99a5a', '#f6cf96')))]
    grp, key = [], []
    for o, i, c, n in pn:                                   # several polygons can make one window
        k = next((j for j, q in enumerate(key) if (q - c).length < .7), None)
        if k is None:
            key.append(c.copy())
            k = len(key) - 1
            grp.append(None if rnd.random() < C.get('dark', .2) else rnd.choice(warm))
        grp_k = grp[k]
        pn[pn.index((o, i, c, n))] = (o, i, c, n, grp_k, o.data.polygons[i].material_index)
    print('panes', len(pn), 'windows', len(key))
    state = {'mood': None, 'cards': []}

    def mood(m):
        if state['mood'] == m:
            return
        light(m)
        if m == 'night':
            pvlive.lamplight(S.lights)
        pvlive.light_panes([q[:4] for q in pn], [q[4] if m == 'night' else None for q in pn])
        if m != 'night':
            for o, i, c, n, w, k0 in pn:
                o.data.polygons[i].material_index = k0
        obs = [(bpy.data.objects[n], z0, R) for n, z0, R, _ in C.get('glow', ())]
        if obs:
            pvlive.glow(obs, 'silk_', {'night': 1.15}.get(m, 0.0))
        for o in state['cards']:
            bpy.data.objects.remove(o, do_unlink=True)
        main = max((o for o in bpy.data.objects if o.type == 'LIGHT' and o.data.type == 'SUN' and o.data.angle < .1), key=lambda o: o.data.energy)
        bpy.context.view_layer.update()
        d = (main.matrix_world.to_3x3() @ Vector((0, 0, 1))).normalized()
        nolamp = {l['item'] for l in S.lights if S.items[l['item']]['plane'] == 'V'} if m == 'night' else set()      # a lamp does not stand in its own light
        state['small'] = S.casters(d, ('small',), nolamp)
        state['big'] = S.casters(d, ('big',), nolamp)
        state['cards'] = state['small'] + state['big']
        state['mood'] = m
        print('MOOD', m, 'sun from', [round(q, 2) for q in d])

    vis = {o: o.visible_camera for o in mesh}

    def show(st, mv, rc, cards):
        """what the camera sees; everything else keeps its shadow"""
        for o in mesh:
            o.visible_camera = vis[o] and ((st and o not in movers) or o in mv)
        for c, obs in recv.items():
            for o in obs:
                o.hide_render = c != rc
        for c in ('small', 'big'):
            for o in state[c]:
                o.hide_render = c not in cards
        for o in solids:                                     # they stand inside the plants: for the ground only
            o.hide_render = 'small' not in cards

    def white(on):
        """the shapes under the painted props in plain white, seen by the camera"""
        w = next(m for m in bpy.data.materials if m.name == 'pv_receiver_ground')
        for o in shapes:
            if on:
                o['pv_keep'] = [m.name for m in o.data.materials]
                for i in range(len(o.data.materials)):
                    o.data.materials[i] = w
            else:
                for i, n in enumerate(o['pv_keep']):
                    o.data.materials[i] = bpy.data.materials[n]
            o.visible_camera = on

    for job in [j for j in A.jobs.split(',') if j]:
        k, *a = job.split(':')
        out = os.path.join(A.out, '%s_%s.npz' % (A.name, job.replace(':', '_')))
        print('JOB', job)
        if k == 'ref':
            mood('morning')
            show(False, (), None, ())
            for o in mesh:
                o.hide_render = True
            for c in ('small', 'big'):
                for o in recv['small'] + recv['big']:
                    o.hide_render = o not in recv[c]
                light_pass(out[:-4] + '_' + c + '.npz', W, H, A.spp)
            for o in recv['small'] + recv['big']:
                o.hide_render = True
            for o in shapes:
                o.hide_render = False
            white(True)
            light_pass(out[:-4] + '_shape.npz', W, H, A.spp)
            white(False)
            for o in mesh:
                o.hide_render = False
            continue
        mood(a[0])
        if k == 'base':
            show(True, (), None, ('small', 'big'))
            render_px(out, W, H, A.spp)
        elif k in ('small', 'big'):
            show(False, (), k, ('big',) if k == 'small' else ())
            light_pass(out, W, H, A.spp)
        elif k == 'shape':
            show(False, (), None, ('big',))
            white(True)
            light_pass(out, W, H, A.spp)
            white(False)
        elif k in solo:
            if len(a) > 1:
                C['poses'][k](solo[k], int(a[1]), int(a[2]))
            show(False, solo[k], None, ())
            render_px(out, W, H, A.spp)
    print('JOBS DONE')
