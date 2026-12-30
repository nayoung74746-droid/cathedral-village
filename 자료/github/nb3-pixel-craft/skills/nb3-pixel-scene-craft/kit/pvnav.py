"""pvnav - where can one stand and walk in a finished scene, and what stands in front of what? walkmap.py turns the answer into the maps a game reads.

    NAV=1 blender -b --factory-startup --python N_scene/build_scene.py -- --out DIR --name NAME --walk
    -> DIR/NAME_nav.npz   z[floor, y, x]  height in metres (nan = nobody can stand there), xmin ymin cell, view (centre of the picture)
                          s[v, u]         what the picture shows at every pixel: (x - y) / sqrt(2) in metres, larger = nearer to the viewer (nan = sky)
                          kind[v, u]      0 ground, 1 solid, 2 leaves and cloth      obj[v, u], names   which object that is
                          extra           seats, places, doors
    NAVLINE='x,y,z;x,y,z' ... tells cell by cell why one can or cannot walk along that line

A body is .24 m round and 1.8 m tall. It takes steps up to .36 m, has ground under both feet, does not stand in water or on flower beds.
Leaves, flowers and cloth stop it below the shoulder only: one ducks under a parasol and walks under a branch.
"""
import bpy, json, math, os, time
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from pvwalk import SKIP, WET

G, STEP, HEAD, R = .1, .36, 1.8, .24
BODY = (STEP + R + .02, .92, 1.24, 1.55)                       # heights of the balls (radius R) a body is made of; what is lower than a step does not stop it
SOFT = ('leaf', 'flower', 'lavender', 'tulip', 'cherry', 'petal', 'blade', 'bougain', 'wist_', 'bloom', 'core_', 'par_', 'silk_', 'si_', 'linen', 'paper_', 'bulb', 'it_f', 'blossom', 'fern', 'moss')
AIR = ('foam', 'swimmer', 'fish_', 'jelly', 'bubble', 'gull', 'Birds', 'Gulls', 'Paper_', 'Steam', 'Floating_')      # neither stops nor hides anybody: what lives and drifts. More names of your scene: skip=('Ferry',) in walkcheck
NOFLOOR = ('soil', 'rail_', 'sailcloth', 'tile_', 'slate', 'train_', 'hull_', 'net')              # nobody stands on these ...
NOSTAND = ('soil_', 'Railway')                                                                      # ... or on these objects; more: nofloor=(...) in walkcheck


def faces(solid):
    """all triangles of the scene in the world, with the number of their object and material"""
    dg = bpy.context.evaluated_depsgraph_get(); V, F, O, M, n = [], [], [], [], 0; on, mn, mi = [], ['-'], {}
    for o in bpy.data.objects:
        if o.type != 'MESH' or o.hide_viewport or o.hide_render or not (o.visible_camera or o.name.startswith(solid or ('\0',))): continue
        ev = o.evaluated_get(dg); me = ev.to_mesh(); me.calc_loop_triangles(); k = len(me.loop_triangles)
        v, t, m = np.empty(len(me.vertices) * 3, 'f4'), np.empty(k * 3, 'i4'), np.empty(k, 'i4')
        me.vertices.foreach_get('co', v); me.loop_triangles.foreach_get('vertices', t); me.loop_triangles.foreach_get('material_index', m)
        w = np.array(o.matrix_world); V.append(v.reshape(-1, 3) @ w[:3, :3].T + w[:3, 3]); F.append(t.reshape(-1, 3) + n); n += len(V[-1])
        loc = []
        for x in me.materials:
            x = x.name if x else '-'
            if x not in mi: mi[x] = len(mn); mn.append(x)
            loc.append(mi[x])
        M.append(np.array(loc or [0], 'i4')[np.clip(m, 0, max(0, len(loc) - 1))]); O.append(np.full(k, len(on), 'i4')); on.append(o.name); ev.to_mesh_clear()
    return np.concatenate(V), np.concatenate(F), np.concatenate(O), np.concatenate(M), on, mn


def stand(items, cast):
    """finished sprites of the living picture (pvplace) as blocks: as much ground as the library says they take"""
    q = np.load(items); out = []
    for it in json.loads(str(q['items'])):
        if it['cls'] in ('stamp', 'shape') or it.get('mv') or it['plane'] != 'V' or not it['name']: continue      # painted over a 3D shape: that shape stops people, name it in solid=(...)
        a, b = it.get('base') or (.7, .7); out.append((it['name'], it['x'] - a / 2, it['y'] - b / 2, it['x'] + a / 2, it['y'] + b / 2, it['z']))
    for c in json.loads(str(q['cast'])):                         # flower beds and hedges
        if c['k'] == 'strip':
            for (ax, ay, *_), (bx, by, *_) in zip(c['pts'], c['pts'][1:]): out.append(('bed', ax, ay, bx, by, c['z0'], c['w'] / 2))
    return out




def navcells(V, starts, places, bounds, out, skip=(), wet=(), zmax=60, nofloor=(), solid=(), items=None):
    from pvkit import INFO
    import pvparts as pp
    t0 = time.time(); P, F, O, M, on, mn = faces(tuple(solid))
    has = lambda names, keys: np.array([any(k in n for k in keys) for n in names]); begins = lambda names, keys: np.array([n.startswith(tuple(keys)) for n in names])
    unseen = np.array([not bpy.data.objects[n].visible_camera for n in on])[O]
    if items:
        for it in json.loads(str(np.load(items)['items'])):    # besides the seats of the 3D model: those of the finished sprites
            pp.SEATS += [(it['x'] + a, it['y'] + b, it['z'], look, h, kind) for a, b, look, h, kind in it.get('seats', [])]
        for q in stand(items, None):
            if q[0] == 'bed': a, b, r = Vector((q[1], q[2], 0)), Vector((q[3], q[4], 0)), q[6]; n = (b - a).normalized(); n = Vector((-n.y, n.x, 0)) * r; c = [a + n, a - n, b - n, b + n]; hi = .9
            else: c = [Vector(e) for e in ((q[1], q[2], 0), (q[3], q[2], 0), (q[3], q[4], 0), (q[1], q[4], 0))]; hi = 1.1
            v = [(e.x, e.y, q[5] + h) for h in (-.02, hi) for e in c]; k = len(P); f = [(0, 1, 2), (0, 2, 3), (4, 5, 6), (4, 6, 7)] + [t_ for e in range(4) for t_ in ((e, (e + 1) % 4, 4 + (e + 1) % 4), (e, 4 + (e + 1) % 4, 4 + e))]
            P = np.concatenate([P, np.array(v, 'f4')]); F = np.concatenate([F, np.array(f, 'i4') + k]); O = np.concatenate([O, np.full(12, len(on), 'i4')]); M = np.concatenate([M, np.zeros(12, 'i4')]); unseen = np.concatenate([unseen, np.ones(12, bool)]); on.append('soil_' + q[0])
    pane = np.array([INFO.get(n, {}).get('k') in ('pane', 'beam') for n in mn])[M]; air = begins(mn, AIR)[M] | begins(on, AIR)[O]
    gone, water, soft = has(on, SKIP + tuple(skip))[O], has(on, WET + tuple(wet))[O], begins(mn, SOFT)[M] & ~pane
    bad = begins(mn, NOFLOOR)[M] | has(on, tuple(nofloor) + NOSTAND)[O] | soft
    def tree(q): q = np.nonzero(q)[0]; return BVHTree.FromPolygons(P.tolist(), F[q].tolist(), all_triangles=True), q
    hard, hq = tree(~gone & ~air & ~soft); low, _ = tree(~gone & ~air & soft); hw, hb = water[hq], bad[hq]
    x0, y0, x1, y1 = bounds; nx, ny = round((x1 - x0) / G) + 1, round((y1 - y0) / G) + 1; down = Vector((0, 0, -1)); ground, room = {}, {}

    def floors(i, j):
        """heights at which one could stand here, from the top"""
        k = (i, j)
        if k in ground: return ground[k]
        L = []
        for n_, (a, b) in enumerate(((.0013, .0011), (.041, .033), (-.037, .039), (-.039, -.035), (.034, -.041))):      # five rays: one of them may fall between two planks
            z, above = zmax, 1e9
            for _ in range(40):
                p, n, f, _d = hard.ray_cast(Vector((x0 + i * G + a, y0 + j * G + b, z)), down, zmax + 60)
                if p is None: break
                z = p.z - .004; w = hw[f]
                if abs(n.z) > .72 and above - p.z > HEAD and not w and not hb[f] and all(abs(p.z - q) > (STEP if n_ else .1) for q in L): L.append(p.z)
                if above - p.z > .05 or w: above = p.z
                if w: break
        ground[k] = L; return L

    def near(i, j, z):
        b = None
        for h in floors(i, j):
            if abs(h - z) <= STEP and (b is None or abs(h - z) < abs(b - z)): b = h
        return b

    def why(i, j, z):
        """room for a body and ground under both feet? None = yes"""
        u, v = V.px(x0 + i * G, y0 + j * G, z)
        if not (0 <= i < nx and 0 <= j < ny and 10 <= u < V.w - 10 and 54 <= v < V.h - 5): return 'outside the picture'
        if not all(near(i + a, j + b, z) is not None for a, b in ((2, 0), (-2, 0), (0, 2), (0, -2), (1, 1), (1, -1), (-1, 1), (-1, -1))): return 'edge'
        c = Vector((x0 + i * G, y0 + j * G, 0))
        for h in BODY:
            p, n, f, d = hard.find_nearest(c + Vector((0, 0, z + h)), R)
            if p is not None and not hw[f]: return 'body: %s at %.2f' % (on[O[hq[f]]], h)
        for h, r in ((.34, .20), BODY[:1] + (R,), BODY[1:2] + (R,)):
            p, n, f, d = low.find_nearest(c + Vector((0, 0, z + h)), r)
            if p is not None: return 'plants at %.2f' % h

    def free(i, j, z):
        k = (i, j, z)
        if k not in room: room[k] = why(i, j, z) is None
        return room[k]

    if os.environ.get('NAVLINE'):
        a, b = (Vector([float(q) for q in s.split(',')]) for s in os.environ['NAVLINE'].split(';')); k = max(1, round((b - a).length / G)); z = a.z
        for s in range(k + 1):
            p = a.lerp(b, s / k); i, j = round((p.x - x0) / G), round((p.y - y0) / G); h = near(i, j, z)
            if h is not None: z = h
            print('LINE %.1f %.1f' % (p.x, p.y), 'no floor near %.2f' % z if h is None else 'z %.2f %s' % (z, why(i, j, z) or 'ok'), [round(q, 2) for q in floors(i, j)][:6])
        return

    seen = {}                                                    # (i, j) -> {floor number: height}
    for s in starts:                                             # every start that is not reached yet opens an area of its own
        todo = []
        for a, b in sorted(((a, b) for a in range(-6, 7) for b in range(-6, 7)), key=lambda q: q[0] ** 2 + q[1] ** 2):
            i, j = round((s[0] - x0) / G) + a, round((s[1] - y0) / G) + b; z = near(i, j, s[2])
            if z is None or not free(i, j, z): continue
            if any(abs(q - z) < .02 for q in seen.get((i, j), {}).values()): break
            c = seen.setdefault((i, j), {}); m = min(k for k in range(9) if k not in c); c[m] = z; todo.append((i, j, m, z)); break
        else: print('NAV nobody can stand at the start', s)
        while todo:
            nxt = []
            for i, j, l, z in todo:
                for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    h = near(i + a, j + b, z)
                    if h is None or not free(i + a, j + b, h): continue
                    c = seen.setdefault((i + a, j + b), {})
                    if any(abs(q - h) < .02 for q in c.values()): continue
                    m = l if l not in c else min(k for k in range(9) if k not in c)      # a floor keeps its number as far as it reaches
                    c[m] = h; nxt.append((i + a, j + b, m, h))
            todo = nxt
    n = 1 + max(max(c) for c in seen.values()); Z = np.full((n, ny, nx), np.nan, 'f4')
    for (i, j), c in seen.items():
        for l, z in c.items(): Z[l, j, i] = z
    t1 = time.time()

    # ---- what does the picture show at every pixel? One ray per pixel, like the render
    see, sq = tree(~pane & ~air & ~unseen); glass = tree(pane & ~air & ~unseen)[0] if (pane & ~air & ~unseen).any() else None; p_ = np.full(V.w * V.h, np.nan, 'f4'); f_ = np.full(V.w * V.h, -1, 'i4'); q_ = np.full(V.w * V.h, np.nan, 'f4'); r2 = math.sqrt(.5); sc = V.px(1, 0, 0)[0] - V.px(0, 0, 0)[0]
    look = Vector((-math.cos(math.radians(30)) * r2, math.cos(math.radians(30)) * r2, -.5)); right, up = Vector((r2, r2, 0)), Vector((-.5 * r2, .5 * r2, math.sqrt(.75))); m = sc / r2
    e0 = V.c - look * 200 - right * ((V.w / 2 - .5) / m) + up * ((V.h / 2 - .5) / m); ray = see.ray_cast
    for v in range(V.h):
        e = e0 - up * (v / m); k = v * V.w
        for u in range(V.w):
            p, n, f, d = ray(e + right * (u / m), look, 600)
            if p is not None: f_[k + u] = f; q_[k + u] = (p.x - p.y) * r2
            if glass:
                g_ = glass.ray_cast(e + right * (u / m), look, d if p is not None else 600)[0]
                if g_ is not None: p_[k + u] = (g_.x - g_.y) * r2
    f_, q_ = f_.reshape(V.h, V.w), q_.reshape(V.h, V.w); face = np.where(f_ >= 0, sq[f_], 0); kind = np.where(f_ < 0, 0, np.where(soft[face], 2, 1)).astype('u1')
    np.savez_compressed(out, z=Z, xmin=x0, ymin=y0, cell=G, view=np.array([*V.c, V.w, V.h], float), s=q_, kind=kind, glass=p_.reshape(V.h, V.w), obj=np.where(f_ < 0, -1, O[face]).astype('i2'), mat=np.where(f_ < 0, -1, M[face]).astype('i2'), names=json.dumps(on), mats=json.dumps(mn),
        extra=json.dumps(dict(seats=[[round(float(q), 3) for q in s[:5]] + [s[5]] for s in pp.SEATS], places={k: [round(float(q), 2) for q in p] for k, p in places.items()},
                              doors=[dict(kind=d['kind'], p=[round(float(q), 2) for q in d['p']], n=[round(float(q), 3) for q in d['n']]) for d in pp.DOORS])))
    print('NAV floors', [int(np.isfinite(q).sum()) for q in Z], 'm2 %.0f' % (np.isfinite(Z).sum() * G * G), 'seats', len(pp.SEATS), 'ground %.0f s, picture %.0f s' % (t1 - t0, time.time() - t1))
    for k, p in places.items():
        i, j = round((p[0] - x0) / G), round((p[1] - y0) / G); d = [math.hypot(a, b) * G for a in range(-12, 13) for b in range(-12, 13) for z in seen.get((i + a, j + b), {}).values() if abs(z - p[2]) < .75]
        if not d or min(d) > .95: print('NAV not reached', k, [round(q, 1) for q in p], min(d) if d else None)
