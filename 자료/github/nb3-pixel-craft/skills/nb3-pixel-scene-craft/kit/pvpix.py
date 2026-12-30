"""pvpix (Blender side) - renders the raw material for the native pixel pass.

One sample position per pixel centre (no smoothing between pixels) and separate passes:
light+colour, plain colour, glow, normals, position, depth, object / material / part numbers.
Everything goes into one .npz that pixelize.py reads.
"""
import bpy, os, math
import numpy as np


def _aov(name):
    """write the part number of every face into its own pass"""
    from pvkit import INFO, col4
    vl = bpy.context.view_layer
    have = [a.name for a in vl.aovs]
    for n_, k_ in ((name, 'VALUE'), ('pane', 'COLOR'), ('panen', 'VALUE'), ('beam', 'VALUE')):
        if n_ not in have:
            a = vl.aovs.add()
            a.name, a.type = n_, k_
    for m in bpy.data.materials:
        if not m.node_tree or m.get('pv_aov') or m.name.startswith('pv_'):          # several renders in one session: once is enough
            continue
        m['pv_aov'] = 1
        t = m.node_tree
        q = INFO.get(m.name, {})
        if q.get('k') == 'beam':                     # lit air: only its strength counts
            o = t.nodes.new('ShaderNodeOutputAOV')
            o.aov_name = 'beam'
            o.inputs['Value'].default_value = q['v']
            continue
        if q.get('k') == 'pane':                     # glass: note tint and number of layers, leave the ids to what stands behind
            for n_, v_ in (('pane', [c * q['a'] for c in col4(q['c'])[:3]]), ('panen', q['a'])):
                o = t.nodes.new('ShaderNodeOutputAOV')
                o.aov_name = n_
                if n_ == 'pane':
                    o.inputs['Color'].default_value = (*v_, 1)
                else:
                    o.inputs['Value'].default_value = v_
            continue
        at = t.nodes.new('ShaderNodeAttribute')
        at.attribute_type, at.attribute_name = 'GEOMETRY', 'part'
        o = t.nodes.new('ShaderNodeOutputAOV')
        o.aov_name = name
        t.links.new(at.outputs['Fac'], o.inputs['Value'])


def render_px(path, W, H, spp=160):
    import OpenImageIO as oiio
    sc = bpy.context.scene
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sc.cycles.samples = spp
    sc.cycles.pixel_filter_type = 'GAUSSIAN'
    sc.cycles.filter_width = 0.01
    vl = bpy.context.view_layer
    for k in ('uv', 'diffuse_color', 'diffuse_direct', 'diffuse_indirect', 'glossy_color', 'glossy_direct', 'glossy_indirect', 'emit', 'normal', 'position', 'z', 'object_index', 'material_index'):
        setattr(vl, 'use_pass_' + k, True)
    names = {'mat': {}, 'obj': {}}
    for i, m in enumerate(bpy.data.materials):
        m.pass_index = i + 1
        names['mat'][i + 1] = m.name
    for i, o in enumerate(bpy.data.objects):
        o.pass_index = i + 1
        names['obj'][i + 1] = o.name
    _aov('part')
    ims = sc.render.image_settings
    try:
        ims.media_type = 'MULTI_LAYER_IMAGE'
    except Exception:
        pass
    ims.file_format = 'OPEN_EXR_MULTILAYER'
    ims.color_depth = '32'
    tmp = path[:-4] + '.exr'
    sc.render.filepath = tmp
    bpy.ops.render.render(write_still=True)
    out, k = {}, 0
    im = oiio.ImageInput.open(tmp)
    while im.seek_subimage(k, 0):               # every pass is its own part of the file
        sp = im.spec()
        px = im.read_image(k, 0, 0, sp.nchannels, 'float')
        nm = (sp.getattribute('name') or '')
        for i, c in enumerate(sp.channelnames):
            key = c if '.' in c else (nm + '.' + c)
            out[key.replace('ViewLayer.', '')] = px[..., i]
        k += 1
    im.close()
    import json
    from pvkit import INFO
    keep = {k.replace('.', '_').replace(' ', ''): v for k, v in out.items()}
    np.savez_compressed(path, names=json.dumps(names), info=json.dumps(INFO), exposure=sc.view_settings.exposure, **keep)
    os.remove(tmp)
    print('PX', sorted(keep), px.shape, 'exposure', sc.view_settings.exposure)
