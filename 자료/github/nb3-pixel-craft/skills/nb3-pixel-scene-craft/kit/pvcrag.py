"""pvcrag - sea cliffs built from stacked, chiselled blocks: a sunny side, a cool side, bright tops and firm steps between them.
The pixel stage (pixelize.py, pattern 'crag') gives every plane one flat tone and adds a few strata lines, notches and lit edges."""
import math, random
from mathutils import Vector
import bpy
from pvkit import *
from pvkit import INFO, memo
from pvparts import *
from pvnature import *


@memo
def cragmat(name, c, vary=.03, sea=None):
    """sea: height of the water; the rock is dark and green just above it"""
    m = flat(name, c, .9, .1, vary=vary)
    INFO[name] = dict(k='crag') if sea is None else dict(k='crag', sea=sea)
    return m


def block(b, x0, x1, y0, y1, z0, z1, m, cut=(.22, .12), bevel=.10, lean=.05, yaw=0.0, top=None):
    """one block, seen from the south-east. x1 is its front; the corner towards the camera is cut off"""
    h = z1 - z0
    c1, c2 = min(cut[0], (y1 - y0) * .4, (x1 - x0) * .4), min(cut[1], (y1 - y0) * .3)

    def ring_(z, grow, inset):
        f0, f1 = x1 + grow - inset + yaw, x1 + grow - inset - yaw
        ys, yn = y0 - grow * .5 + inset, y1 - inset * .25
        return [Vector(p) for p in ((x0, ys, z), (f0 - c1, ys, z), (f0, ys + c1 * .9, z), (f1, yn - c2, z), (f1 - c2, yn, z), (x0, yn, z))]
    R = [ring_(z0, lean * h, 0), ring_(z1 - bevel, 0, 0), ring_(z1, 0, bevel * .8)]
    b.begin()
    for k in range(2):
        for i in range(5):
            b.face([R[k][i], R[k][i + 1], R[k + 1][i + 1], R[k + 1][i]], m)
    b.face(R[2], top or m)
    b.end()


def turfcap(b, g, x0, x1, y0, y1, z, turf, cards, q, over=.10, th=.13):
    """grass on a ledge: a soft-edged mat with blades hanging over its front and its south side"""
    n = max(2, int((y1 - y0) / .22))
    front = [Vector((x1 + over + q.uniform(-.09, .06), y0 - over * .6 + (y1 - y0 + over * .8) * i / n, z)) for i in range(n + 1)]
    m = max(2, int((x1 - x0) / .22))
    south = [Vector((x0 + (x1 + over - .06 - x0) * i / m, y0 - over * .7 + q.uniform(-.06, .05), z)) for i in range(m)]
    south[0].z -= th * .7                                       # its back edge sinks into the ground behind
    poly = south + front + [Vector((x0, y1 + .05, z - th * .7))]
    b.begin()
    c0 = Vector((x0, (y0 + y1) / 2, z - th * .2))
    for a, c in zip(poly, poly[1:] + poly[:1]):
        b.face([a + UP * th * .5, c + UP * th * .5, c0 + UP * th * .5], turf)
    e = south[1:] + front
    for a, c in zip(e, e[1:]):
        b.face([a - UP * (th * .6), c - UP * (th * .6), c + UP * th * .5, a + UP * th * .5], turf)
    b.end()
    for a, c in zip(e, e[1:]):
        for _ in range(3):
            p = a.lerp(c, q.random())
            card(g, (p.x + q.uniform(-.03, .05), p.y - q.uniform(-.02, .05), p.z + th * .4 - q.random() ** 1.6 * .34), q.uniform(.05, .11), q.choice(cards), nrm=(.5 + q.gauss(0, .25), -.5 + q.gauss(0, .25), .6))
    return front


def blockcliff(name, P, cols, zbot, rocks, turf, cards, seed=1, group='Cliffs', deep=2.6, bush_=.5, split=.5, hmin=1.05, hmax=2.3):
    """cols, from south to north: (y0, y1, x of the land's edge, [(top z, front x), ...]). Lower tiers stand further out.
    Returns points along its foot (for the surf)"""
    q = random.Random(seed)
    b, t, g = MB(name, group), MB(name + '_turf', group), MB(name + '_plants', group)
    foot = []
    pf = None
    for y0, y1, xb, tiers in cols:
        for k, (zt, xf) in enumerate(tiers):
            ze = tiers[k + 1][0] if k + 1 < len(tiers) else zbot - .8
            z, first = zt, True
            while z > ze + .02:
                h = q.uniform(hmin, hmax) if q.random() < .7 else q.uniform(hmax, hmax * 1.45)
                if z - h < ze + .7:
                    h = z - ze
                parts = [(y0, y1)]
                if y1 - y0 > 1.25 and q.random() < split:
                    ym = y0 + (y1 - y0) * q.uniform(.36, .64)
                    parts = [(y0, ym), (ym, y1)]
                for ya, yc in parts:
                    f = xf + (0 if first else q.uniform(-.24, .22)) + .05 * (zt - z)
                    c1 = q.uniform(.10, .26) if q.random() < .55 else q.uniform(.34, .62)         # some corners are broken off
                    block(b, xb - deep, f, ya, yc + .03, z - h, z - (0 if first else q.uniform(0, .06)), q.choice(rocks), (c1, q.uniform(.05, .24)), q.uniform(.07, .16), q.uniform(.01, .10), q.uniform(-.15, .13))
                first = False
                z -= h
            xin = (tiers[k - 1][1] - .15) if k else xb - .5
            if xf - xin > .42 or k == 0:
                turfcap(t, g, xin, xf, y0, y1, zt, turf, cards, q)
                if k and xf - xin > .7 and q.random() < bush_:
                    bush(g, P, xf - q.uniform(.30, .55), q.uniform(y0 + .3, y1 - .3), zt + .02, q.uniform(.26, .48), 60, fl=q.choice(['fl_pink', 'fl_white', 'fl_yel', None]))
        xl = tiers[-1][1] + .05 * (tiers[-1][0] - zbot) + .06
        for i in range(int((y1 - y0) / .3) + 1):
            foot.append((xl, y0 + .3 * i))
        if pf is not None:
            for i in range(int(abs(xl - pf) / .3) + 1):
                foot.append((min(pf, xl) + .3 * i, y0))
        pf = xl
    b.done(); t.done(); g.done()
    return foot


def link_light(light, objs, only=True):
    """only=True: the light reaches nothing but these objects. only=False: it reaches everything except them"""
    c = bpy.data.collections.new(light.name + ('_only' if only else '_not'))
    for o in objs:
        c.objects.link(o)
    light.light_linking.receiver_collection = c
    if not only:
        for m in c.collection_objects:
            m.light_linking.link_state = 'EXCLUDE'
