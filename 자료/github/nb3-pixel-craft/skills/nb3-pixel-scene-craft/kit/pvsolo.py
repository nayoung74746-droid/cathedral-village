"""pvsolo (Blender side) - single things of a scene, each group alone, in one plain light: the cards for the painter.

  build_scene.py --solo stall=Stall,lamps=Lamp_0+Signpost --out DIR --name NAME --px --spp 24
  writes DIR/NAME_stall.npz ...   the canvas is the scene's own, with a margin of 160 pixels on every side

The light is the one all finished sprites are painted in: the sun from the upper left in front of us, a cool sky, nothing in its way.
"""
import bpy, os
from pvkit import world_gradient, sun, setup_cycles
from pvpix import render_px

M = 160


def card_light():
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']:
        bpy.data.objects.remove(o, do_unlink=True)
    world_gradient('#9fc0f4', '#e6e2ff', .70)
    sun('Card_sun', (-.70, -.92, 1.02), '#fff0d0', 4.6, 1.0)
    sun('Card_bounce', (.9, -.5, .35), '#cfe3f2', .55, 60)


def run_solo(A, V, W, H, light=card_light):
    """light: the light of the scene itself where walls and cliffs are painted, so that its morning is the painted picture. A name that ends in $ is meant exactly"""
    light()
    setup_cycles(W, H, A.spp, transparent=True, exposure=-.05)
    os.makedirs(A.out, exist_ok=True)
    sc = bpy.context.scene
    sc.camera.data.ortho_scale = (max(W, H) + 2 * M) / 32.0
    mesh = [o for o in bpy.data.objects if o.type == 'MESH']
    for g in A.solo.split(','):
        k, v = g.split('=')
        n = tuple(q for q in v.split('+') if q[-1] != '$')
        e = [q[:-1] for q in v.split('+') if q[-1] == '$']
        c = 0
        for o in mesh:
            o.hide_render = not (o.name in e or (n and o.name.startswith(n)))
            c += not o.hide_render
        print('SOLO', k, c, 'objects', flush=True)
        if c:
            render_px(os.path.join(A.out, '%s_%s.npz' % (A.name, k)), W + 2 * M, H + 2 * M, A.spp)
    print('SOLO DONE')
