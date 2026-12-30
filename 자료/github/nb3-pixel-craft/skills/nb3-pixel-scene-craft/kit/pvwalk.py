"""pvwalk - can a player actually walk there?

Casts rays straight down on a grid, keeps every flat surface with standing room, then walks
from a start point with a fixed step height. Used on each finished scene.

    from pvwalk import walkcheck
    walkcheck(V, starts=[(0,3,0)], points={'bridge': (1,2,3)}, bounds=(x0,y0,x1,y1), out='walk.json', overlay='walk.png')
"""
import bpy, math, json, os
from mathutils import Vector
import pvparts as pp

SKIP = ('Lights', 'lights', 'Laundry', 'Bunting', 'Silks', 'Balloon', 'Gulls', 'Petals', 'glass')
WET = ('Water', 'Sea', 'Stream', 'Waterfall', 'Spring', 'Pool')


def walkcheck(V, starts, points, bounds, out, overlay=None, g=0.25, step=0.36, head=1.85, zmax=60, doors=None, skip=(), wet=(), **nav):
    if os.environ.get('NAV'):                                  # the walk map of a finished scene
        from pvnav import navcells
        return navcells(V, starts, points, bounds, out.replace('_walk.json', '_nav.npz'), skip, wet, **nav)
    sc = bpy.context.scene
    dg = bpy.context.evaluated_depsgraph_get()
    x0, y0, x1, y1 = bounds
    nx, ny = int((x1 - x0) / g), int((y1 - y0) / g)
    D = Vector((0, 0, -1))
    sk, wt = SKIP + tuple(skip), WET + tuple(wet)
    nodes = {}
    for i in range(nx):
        for j in range(ny):
            x, y = x0 + (i + .5) * g + .013, y0 + (j + .5) * g + .011
            L = []
            for ox, oy in ((0, 0), (.07, .06)):        # two probes, so a gap between planks is not a hole
                z, ceil_ = zmax, 1e9
                for _ in range(26):
                    ok, loc, nrm, idx, ob, mt = sc.ray_cast(dg, Vector((x + ox, y + oy, z)), D, distance=zmax + 40)
                    if not ok:
                        break
                    z = loc.z - .012
                    if any(k in ob.name for k in sk):
                        continue
                    w = any(k in ob.name for k in wt)
                    if abs(nrm.z) > .72 and ceil_ - loc.z > head and not w and all(abs(loc.z - t) > .12 for t in L):
                        L.append(loc.z)
                    if ceil_ - loc.z > .05 or w:
                        ceil_ = loc.z
            if L:
                nodes[(i, j)] = L

    def near(i, j, z, tol=step):
        best = None
        for h in nodes.get((i, j), ()):
            if abs(h - z) <= tol and (best is None or abs(h - z) < abs(best - z)):
                best = h
        return best
    free = {}
    for (i, j), L in nodes.items():                # body width: all four neighbours must be standable too
        free[(i, j)] = [z for z in L if all(near(i + a, j + b, z) is not None for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
    seen, q = set(), []
    for s in starts:
        i, j = int((s[0] - x0) / g), int((s[1] - y0) / g)
        for a in range(-3, 4):
            for b in range(-3, 4):
                for z in free.get((i + a, j + b), ()):
                    if abs(z - s[2]) < .5 and (i + a, j + b, z) not in seen:
                        seen.add((i + a, j + b, z))
                        q.append((i + a, j + b, z))
    memo_ = {}

    def wall(i, j, z, a, b, h):
        """anything solid between two neighbouring cells at knee or chest height?"""
        k = (i, j, round(z, 1), a, b)
        if k in memo_:
            return memo_[k]
        p = Vector((x0 + (i + .5) * g, y0 + (j + .5) * g, 0))
        d = Vector((a, b, 0))
        hit = False
        for up in (.55, 1.25):
            o, left = p + Vector((0, 0, max(z, h) + up)), g
            for _ in range(4):
                ok, loc, nrm, idx_, ob, mt = sc.ray_cast(dg, o, d, distance=left)
                if not ok:
                    break
                if any(t in ob.name for t in sk) or any(t in ob.name for t in wt):
                    left -= (loc - o).length + .004
                    o = loc + d * .004
                    if left <= 0:
                        break
                    continue
                hit = True
                break
            if hit:
                break
        memo_[k] = hit
        return hit
    while q:
        i, j, z = q.pop()
        for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            for h in free.get((i + a, j + b), ()):
                if abs(h - z) <= step and (i + a, j + b, h) not in seen and not wall(i, j, z, a, b, h):
                    seen.add((i + a, j + b, h))
                    q.append((i + a, j + b, h))
    idx = {}
    for i, j, z in seen:
        idx.setdefault((i, j), []).append(z)
    if os.environ.get('WALKDBG'):                 # small map of one spot: x0,y0,x1,y1,z   (. nothing  n floor  f wide enough  # reached)
        X0, Y0, X1, Y1, Z = map(float, os.environ['WALKDBG'].split(','))
        for j in range(int((Y1 - y0) / g), int((Y0 - y0) / g) - 1, -1):
            row = ''
            for i in range(int((X0 - x0) / g), int((X1 - x0) / g) + 1):
                nr = lambda L: any(abs(z - Z) < .75 for z in L)
                row += '#' if nr(idx.get((i, j), ())) else 'f' if nr(free.get((i, j), ())) else 'n' if nr(nodes.get((i, j), ())) else '.'
            print('WALK map y=%6.2f ' % (y0 + (j + .5) * g), row)

    def reach(p, r=.95, dz=.75):
        i, j = int((p[0] - x0) / g), int((p[1] - y0) / g)
        k = int(r / g) + 1
        best = 1e9
        for a in range(-k, k + 1):
            for b in range(-k, k + 1):
                for z in idx.get((i + a, j + b), ()):
                    if abs(z - p[2]) < dz:
                        best = min(best, math.hypot(a * g, b * g))
        return best <= r, round(best, 2) if best < 1e8 else None
    rep = {'cells': len(seen), 'area_m2': round(len(seen) * g * g), 'points': {}, 'doors': []}
    for k, p in points.items():
        rep['points'][k] = reach(p)
    for d in (pp.DOORS if doors is None else doors):
        o, n = Vector(d['p']), Vector(d['n'])
        c = o + n * .9
        u, v = V.px(*c)
        rep['doors'].append(dict(kind=d['kind'], at=[round(t, 1) for t in o], px=[round(u), round(v)], ok=reach(c)[0], in_view=0 <= u < V.w and 0 <= v < V.h, inside=x0 < c.x < x1 and y0 < c.y < y1))
    json.dump(rep, open(out, 'w'), indent=1)
    pts = [[*V.px(x0 + (i + .5) * g, y0 + (j + .5) * g, z), z] for i, j, z in seen]
    json.dump(pts, open(out.replace('.json', '_pts.json'), 'w'))
    print('WALK area', rep['area_m2'], 'm2')
    for k, r in rep['points'].items():
        print('WALK point', k, 'OK' if r[0] else 'NOT REACHED', r[1])
    for d in rep['doors']:
        if d['inside'] and not d['ok']:
            print('WALK door NOT REACHED', d)
    n = [d for d in rep['doors'] if d['inside']]
    print('WALK doors ok', sum(d['ok'] for d in n), 'of', len(n))
    return rep
