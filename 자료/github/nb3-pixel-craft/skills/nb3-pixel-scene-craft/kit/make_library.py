"""make_library - renders the finished things of library/ out of the kit's own 3D parts. Run it again after you changed or added one.

  blender -b --factory-startup --python-exit-code 1 --python make_library.py -- --out work --spp 64        every thing alone in plain light -> work/lib.npz
  python3 make_library.py work library                                                                      cut out, pixelized, measured  -> library/NAME.png, NAME_faces.png, NAME_lit.png, library.json

library.json: file, faces (which way every pixel looks: 40 south, 80 east, 120 top, 160 round, 200 upright), lit (pixels that glow at night), anchor (the pixel on the
ground point), plane (V stands, S and E hang on a wall that looks south or east), foot (metres of ground it takes, x and y), seats [dx, dy, look, height, kind], lights [x, y, colour, strength].
A thing of your own: one line in THINGS. (u, v) is its ground point on the canvas; keep 50 pixels of room to its right for every metre of its height, that is where its shadow falls.
"""
import json, math, os, sys
W, H = 1180, 860
PALE = 'lamp_pale'                                              # the glass of a lamp by day; these pixels glow at night

# name: (u, v, how it is built, plane, foot in metres, more)
THINGS = dict(
    street_lamp=(60, 200, 'lamp', 'V', (.5, .5), {}),
    signpost=(60, 330, 'signpost', 'V', (.4, .4), {}),
    parasol_table=(70, 450, 'parasol', 'V', (1.9, 1.9), dict(seats=[(-.72, 0, 0, .45, 'chair'), (.72, 0, 180, .45, 'chair')])),
    stall=(90, 610, 'stall', 'V', (2.4, 1.2), {}),
    cart=(90, 760, 'cart', 'V', (1.9, 1.0), {}),
    bench_s=(330, 60, 'bench', 'V', (1.7, .6), dict(seats=[(-.42, -.1, -90, .47, 'bench'), (.42, -.1, -90, .47, 'bench')])),
    bench_e=(330, 130, 'bench', 'V', (.6, 1.7), dict(seats=[(.1, -.42, 0, .47, 'bench'), (.1, .42, 0, .47, 'bench')])),
    bench_n=(330, 200, 'bench', 'V', (1.7, .6), dict(seats=[(-.42, .1, 90, .47, 'bench'), (.42, .1, 90, .47, 'bench')])),
    bench_w=(330, 270, 'bench', 'V', (.6, 1.7), dict(seats=[(-.1, -.42, 180, .47, 'bench'), (-.1, .42, 180, .47, 'bench')])),
    crates=(330, 345, 'crates', 'V', (1.3, .8), {}),
    crate_apples=(330, 410, 'apples', 'V', (.7, .7), {}),
    barrel=(330, 480, 'barrel', 'V', (.7, .7), {}),
    sacks=(330, 545, 'sacks', 'V', (1.1, .7), {}),
    bollard=(330, 610, 'bollard', 'V', (.35, .35), {}),
    pot_green=(330, 680, 'pot', 'V', (.6, .6), dict(sway='plant')),
    pot_flowers=(330, 750, 'potfl', 'V', (.6, .6), dict(sway='plant')),
    millstone=(330, 815, 'millstone', 'V', (1.0, .5), {}),
    wall_lantern_s=(500, 60, 'lantern', 'S', (0, 0), {}),
    wall_lantern_e=(500, 120, 'lantern', 'E', (0, 0), {}),
    flowerbox_s=(500, 190, 'box', 'S', (0, 0), dict(sway='plant')),
    flowerbox_e=(500, 260, 'box', 'E', (0, 0), dict(sway='plant')),
    bush=(500, 340, 'bush', 'V', (1.0, 1.0), dict(sway='plant')),
    bush_pink=(500, 420, 'bushp', 'V', (1.0, 1.0), dict(sway='plant')),
    bush_blue=(500, 500, 'bushb', 'V', (1.0, 1.0), dict(sway='plant')),
    rock_a=(500, 590, 'rock', 'V', (1.3, 1.1), {}),
    rock_b=(500, 670, 'rock', 'V', (.8, .7), {}),
    sapling=(500, 810, 'tree', 'V', (.5, .5), dict(sway='tree', h=3.4, r=1.0, seed=5)),
    tree_round=(720, 270, 'tree', 'V', (.8, .8), dict(sway='tree', h=6.4, r=2.5, seed=11)),
    tree_pink=(720, 540, 'tree', 'V', (.8, .8), dict(sway='tree', h=5.2, r=2.1, seed=23, ms='blossom')),
    tree_tall=(720, 830, 'tree', 'V', (.7, .7), dict(sway='tree', h=7.6, r=1.35, seed=31, tall=True)),
)


def in_blender():
    import argparse
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import bpy, pvkit, pvparts as pp
    from pvkit import MB, View, new_scene, flat, leaves, setup_cycles, face_S, face_E
    from pvsolo import card_light
    from pvpix import render_px
    ap = argparse.ArgumentParser(); ap.add_argument('--out', required=True); ap.add_argument('--spp', type=int, default=64); ap.add_argument('--only', default='')
    A = ap.parse_args(sys.argv[sys.argv.index('--') + 1:])
    os.makedirs(A.out, exist_ok=True)
    pvkit.PIXEL[0] = True
    V = View(W, H, 0, 0, 0)
    V.make(new_scene())
    P = pp.pal()
    P['pale'] = flat(PALE, '#dfe7d2', vary=0)
    P['blossom'], P['blossom_lt'], P['blossom_dk'] = leaves('cherry', '#a8567a', '#dc88a4', '#f6b8c6'), leaves('cherry_lt', '#d889a6', '#f3b4c4', '#ffe0e2'), leaves('cherry_dk', '#7c3c64', '#b4648c', '#d98aa8')
    P['leaf_in'], P['blossom_in'] = flat('leaf_heart', '#2f5b3c', vary=0), flat('cherry_heart', '#a4587f', vary=0)
    P['linen'] = flat('linen_sack', '#d9c7a0', vary=.03)
    P['millst'] = flat('millstone', '#b9b0a6', vary=.05)
    P['boulder'] = flat('boulder', '#a39a93', vary=.05)
    dark = dict(P, glass_dk=P['pale'], lampglass=P['pale'])
    spots = {}
    pick = [n for n in A.only.split(',') if n] or list(THINGS)
    for n in pick:
        u, v, kind, plane, foot, k = THINGS[n]
        a, d = (u - W / 2) / 22.627417, (v - H / 2) / 11.3137085
        x, y, z = (a + d) / 2, (a - d) / 2, 0.
        pp.reseed(k.get('seed', 7))
        name, bulb = 'Lib_%s.' % n, []
        if kind == 'lamp':
            bulb = [(x, y, pp.lamp(name, dark, x, y, z, lit=False), '#ffb861', 1.0)]
        elif kind == 'tree':
            ms = ('blossom', 'blossom', 'blossom_lt', 'blossom_dk', 'blossom_in') if k.get('ms') else ('leaf', 'leaf', 'leaf_lt', 'leaf_dk', 'leaf_in')      # the last one is the heart behind the leaves
            if k.get('tall'):                                   # a poplar: clumps one above the other, narrow at the top
                b = MB(name, 'Trees')
                b.tube([(x, y, -.1), (x, y, k['h'] * .8)], .16, P['wood_dk'], n=7, taper=.5)
                for i in range(6):
                    f = i / 5
                    R = k['r'] * (1.0 - .62 * f ** 1.4) * (.72 if i == 0 else 1)
                    pp.foliage(b, P, (x, y, 1.5 + f * (k['h'] - 2.3)), R, int(760 * R * R), .19, ms, squash=1.15)
                b.done()
            else:
                pp.tree(name, P, x, y, z, k['h'], k['r'], ms, dens=int(270 * k['r'] ** 2))      # as many leaves for every square metre, whatever the size
        else:
            b = MB(name, 'Props')
            fr = (face_S if plane == 'S' else face_E)(x, y, 0) if plane != 'V' else None
            if kind == 'signpost':
                b.box(x - .06, y - .06, 0, x + .06, y + .06, 2.35, P['wood_dk'])
                b.box(x - .10, y - .10, 0, x + .10, y + .10, .22, P['stone'])
                b.box(x + .06, y - .62, 1.86, x + .12, y + .46, 2.14, P['wood_lt'])
                b.box(x - .46, y - .12, 1.42, x + .62, y - .06, 1.70, P['wood'])
                b.box(x - .09, y - .09, 2.35, x + .09, y + .09, 2.44, P['brass'])
            elif kind == 'parasol':
                pp.bistro(b, P, x, y, z, 0, cups=2, chairs=0, r=.46)
                pp.chair(b, P, x - .72, y, z, 0)
                pp.chair(b, P, x + .72, y, z, math.pi)
                pp.parasol(b, P, x, y, z, ('red', 'cream'), 1.3, 2.55)
            elif kind == 'stall':
                pp.stall(b, P, x - .2, y - .4, z, 'S', 2.2, 1.0, 2.3, ('teal', 'cream'), goods='fruit')
            elif kind == 'cart':
                b.box(x - .80, y - .42, .50, x + .70, y + .42, .58, P['wood'])
                for q in (-.42, .37):
                    b.box(x - .80, y + q, .58, x + .70, y + q + .05, .86, P['wood_lt'])
                for q in (-.80, .65):
                    b.box(x + q, y - .37, .58, x + q + .05, y + .37, .86, P['wood_lt'])
                    b.tube([(x + .70, y + (-.30 if q < 0 else .30), .60), (x + 1.45, y + (-.30 if q < 0 else .30), .72)], .035, P['wood_dk'], n=5)
                for s in (-1, 1):                               # two wheels with six spokes
                    c = (x - .10, y + s * .52, .40)
                    ring = [(c[0] + .40 * math.cos(t * math.pi / 9), c[1], c[2] + .40 * math.sin(t * math.pi / 9)) for t in range(19)]
                    b.tube(ring, .040, P['iron'], n=5)
                    for t in range(6):
                        b.tube([c, (c[0] + .38 * math.cos(t * math.pi / 3), c[1], c[2] + .38 * math.sin(t * math.pi / 3))], .026, P['wood_lt'], n=4)
                    b.ball(c, .08, P['iron'], n=6)
                for q in range(9):                              # hay
                    pp.foliage(b, dict(P, leaf=P['linen'], leaf_lt=P['linen'], leaf_dk=P['linen'], core=P['linen']), (x - .55 + .13 * q, y + .12 * math.sin(q * 2.1), .84 + .06 * math.cos(q)), .22, 26, .10)
            elif kind == 'bench':
                pp.bench(b, P, x, y, z, n[-1].upper(), 1.7)
            elif kind == 'crates':
                pp.crate(b, P, x - .32, y, 0, .62, .44); pp.crate(b, P, x + .36, y + .04, 0, .60, .42, rot=.12); pp.crate(b, P, x - .02, y + .02, .44, .56, .40, rot=-.2, m='wood')
            elif kind == 'apples':
                pp.crate(b, P, x, y, 0, .64, .36, fill='fruit')
            elif kind == 'barrel':
                pp.barrel(b, P, x, y, 0, .33, .88)
            elif kind == 'sacks':
                pp.sack(b, dict(P, cream=P['linen']), x - .24, y, 0, .32); pp.sack(b, dict(P, cream=P['linen']), x + .30, y - .10, 0, .29)
            elif kind == 'bollard':
                pp.bollard(b, P, x, y, 0, .15, .85)
            elif kind in ('pot', 'potfl'):
                pp.pot(b, P, x, y, 0, .26, .38, fl='fl_pink' if kind == 'potfl' else None, ph=.62)
            elif kind == 'millstone':                            # an old stone leans on its edge
                f = pp.Fr((x, y, 0), (1, 0, 0), (0, -1, 0))
                n_ = 22
                for r0, r1, m in ((.12, .56, 'millst'),):
                    pts = lambda r, d: [f.p(r * math.cos(2 * math.pi * i / n_), d, .56 + r * math.sin(2 * math.pi * i / n_)) for i in range(n_)]
                    A0, A1, B0, B1 = pts(r1, .10), pts(r0, .10), pts(r1, -.10), pts(r0, -.10)
                    for i in range(n_):
                        j = (i + 1) % n_
                        b.face([A0[i], A0[j], A1[j], A1[i]], P[m]); b.face([B0[i], B0[j], A0[j], A0[i]], P['stone_lt']); b.face([A1[i], A1[j], B1[j], B1[i]], P['stone_dk'])
            elif kind == 'lantern':
                pp.wall_lantern(b, dark, fr, 0, 0, 0)
                q = fr.p(0, .3, 0)
                bulb = [(q.x, q.y, q.z, '#ffb861', .55)]
            elif kind == 'box':
                pp.flowerbox(b, P, fr, 0, 0, 0, 1.15, 'red' if plane == 'S' else 'pink')
            elif kind[:4] == 'bush':
                pp.bush(b, P, x, y, 0, .62, 150, ms=('leaf', 'leaf', 'leaf_lt', 'leaf_dk', 'leaf_in'), fl={'p': 'fl_pink', 'b': 'fl_blue'}.get(kind[4:]), nf=22)
            elif kind == 'rock':
                for r, dx, dy, s in ((.62, 0, 0, 4), (.40, .52, -.30, 8)) if n == 'rock_a' else ((.40, 0, 0, 6),):
                    pp.rock(b, P['boulder'], (x + dx, y + dy, r * .42), r, seed=s, n=7, rough=.13, sq=(1.1, 1, .78))
            b.done()
        spots[n] = dict(p=[x, y, z], bulb=bulb)
    card_light()
    setup_cycles(W, H, A.spp, transparent=True, exposure=-.05)
    render_px(os.path.join(A.out, 'lib.npz'), W, H, A.spp)
    json.dump(dict(spots=spots, px={n: list(V.px(*s['p'])) for n, s in spots.items()}, bulbs={n: [[*V.px(*q[:3]), q[3], q[4]] for q in s['bulb']] for n, s in spots.items()}), open(os.path.join(A.out, 'lib.json'), 'w'))
    print('LIBRARY', len(spots), 'things rendered')


def cut(work, lib):
    import subprocess
    import numpy as np
    from PIL import Image
    from scipy import ndimage as ndi
    here = os.path.dirname(os.path.abspath(__file__))
    f = os.path.join(work, 'lib')
    subprocess.run([sys.executable, '-W', 'ignore', os.path.join(here, 'pixelize.py'), f + '.npz', f + '.png', '--look', 'day', '--alpha'], check=True, stdout=subprocess.DEVNULL)
    a, z, J = np.asarray(Image.open(f + '.png').convert('RGBA')), np.load(f + '.npz'), json.load(open(f + '.json'))
    names = json.loads(str(z['names']))
    obj, mat, nrm = np.rint(z['ObjectIndex_X']).astype(int), np.rint(z['MaterialIndex_X']).astype(int), np.nan_to_num(np.stack([z['Normal_' + c] for c in 'XYZ'], -1))
    far, i = ndi.distance_transform_edt(obj == 0, return_indices=True)              # the painted outline lies just outside the shape
    obj, mat, nrm = np.where(far < 3, obj[i[0], i[1]], 0), mat[i[0], i[1]], nrm[i[0], i[1]]
    code = np.full(obj.shape, 4, np.uint8)
    for c, v in ((1, (0, -1, 0)), (2, (1, 0, 0)), (3, (0, 0, 1))):
        code[nrm @ np.array(v, float) > .88] = c
    glow = np.isin(mat, [int(k) for k, v in names['mat'].items() if v == PALE])
    os.makedirs(lib, exist_ok=True)
    p = os.path.join(lib, 'library.json')
    L = json.load(open(p)) if os.path.exists(p) else {}
    for n, (gx, gy) in J['px'].items():
        plane, foot, k = THINGS[n][3:]
        m = np.isin(obj, [int(q) for q, v in names['obj'].items() if v.startswith('Lib_%s.' % n)]) & (a[..., 3] > 0)
        ys, xs = np.where(m)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        s = np.s_[y0:y1, x0:x1]
        q = np.where(m[s][..., None], a[s], 0).astype(np.uint8)
        Image.fromarray(q).save(os.path.join(lib, n + '.png'), optimize=True)
        Image.fromarray(np.where(m[s], code[s] * 40, 0).astype(np.uint8)).save(os.path.join(lib, n + '_faces.png'), optimize=True)
        e = dict(file=n + '.png', faces=n + '_faces.png', plane=plane, anchor=[round(float(gx - x0), 2), round(float(gy - y0), 2)], h=int(y1 - y0), foot=list(foot), lights=[[int(u - x0), int(v - y0), c, w] for u, v, c, w in J['bulbs'][n]])
        e.update({w: k[w] for w in ('sway', 'seats') if w in k})
        if (glow & m)[s].any():
            g = (glow & m)[s]
            d = ndi.distance_transform_cdt(np.pad(g, 1), 'taxicab')[1:-1, 1:-1]
            o = np.zeros(g.shape + (4,), np.uint8)
            for lim, c in ((1, '#ffbf6a'), (2, '#ffdf96'), (3, '#fff6d4')):
                o[d >= lim] = [int(c[t:t + 2], 16) for t in (1, 3, 5)] + [255]
            Image.fromarray(o).save(os.path.join(lib, n + '_lit.png'), optimize=True)
            e['lit'] = n + '_lit.png'
        L[n] = e
        print('  %-16s %3d x %3d  anchor %s%s' % (n, x1 - x0, y1 - y0, e['anchor'], '  glows' if 'lit' in e else ''))
    json.dump(dict(sorted(L.items())), open(p, 'w'), indent=1)


if __name__ == '__main__':
    try:
        import bpy
    except ImportError:
        if len(sys.argv) != 3:
            sys.exit(__doc__)
        cut(*sys.argv[1:])
    else:
        in_blender()
