"""pvparts - houses, streets and small things, built from the shapes of pvkit."""
import math, random
from mathutils import Vector
from pvkit import *

rnd = random.Random(7)


def reseed(s):
    rnd.seed(s)


# ------------------------------------------------------------------ palette
def pal(wet=0.0, cam=1.12):
    P = {}
    P['stone'] = flat('stone_trim', '#cdb892', vary=0.05)
    P['stone_lt'] = flat('stone_light', '#e2d3b2', vary=0.05)
    P['stone_dk'] = flat('stone_dark', '#a08a72', vary=0.06)
    P['iron'] = flat('iron_dark', '#2c2b3d', 0.5, 0.4, vary=0)
    P['teal'] = flat('iron_teal', '#1f6f68', 0.45, 0.4, vary=0.03)
    P['teal_dk'] = flat('teal_dark', '#174f50', 0.5, 0.3, vary=0.03)
    P['brass'] = flat('brass', '#d7a044', 0.35, 0.6, 0.4, vary=0)
    P['navy'] = flat('paint_navy', '#2e4a68', 0.6, vary=0.03)
    P['wood'] = flat('wood_mid', '#8a5532', 0.7, vary=0.08)
    P['wood_dk'] = flat('wood_dark', '#5b3528', 0.7, vary=0.08)
    P['wood_lt'] = flat('wood_light', '#b67c48', 0.7, vary=0.08)
    P['cream'] = flat('paint_cream', '#ecdcb8', vary=0.03)
    P['red'] = flat('paint_red', '#a8323c', 0.6, vary=0.03)
    P['green'] = flat('paint_green', '#24604f', 0.6, vary=0.03)
    P['terra'] = flat('terracotta', '#b9583a', vary=0.05)
    P['soil'] = flat('soil', '#5a4034', vary=0.1)
    P['white'] = flat('linen_white', '#efe8da', vary=0.03)
    P['brick_red'] = bricks('brick_red', '#a4503f', '#8b4038', '#753431', 0.5, 0.17)
    P['brick_or'] = bricks('brick_orange', '#bb6a4a', '#a65a43', '#8c4a3c', 0.5, 0.17)
    P['st_ochre'] = flat('stucco_ochre', '#ddb473', vary=0.06, vs=0.5)
    P['st_cream'] = flat('stucco_cream', '#e6cfa2', vary=0.05, vs=0.5)
    P['st_pink'] = flat('stucco_pink', '#d99b86', vary=0.06, vs=0.5)
    P['st_rose'] = flat('stucco_rose', '#c98079', vary=0.06, vs=0.5)
    P['st_blue'] = flat('stucco_blue', '#8fb0b0', vary=0.06, vs=0.5)
    P['ashlar'] = bricks('ashlar', '#c5b08c', '#b39d7e', '#8f7b68', 0.95, 0.42, 0.022)
    P['rampart'] = bricks('rampart', '#a59a90', '#8f867f', '#6f6868', 0.85, 0.38, 0.026)
    P['pave'] = bricks('paving', '#aaa4a6', '#98939a', '#7d7884', 0.95, 0.62, 0.022, big=0.35, wet=wet)
    P['pave_warm'] = bricks('paving_warm', '#bdb0a0', '#aba091', '#8b8078', 0.95, 0.62, 0.022, big=0.35, wet=wet)
    P['cobble'] = bricks('cobble', '#a29a98', '#8f888b', '#746e76', 0.42, 0.28, 0.03, big=0.35, wet=wet)
    P['step'] = flat('step_stone', '#bfb2a2', vary=0.05)
    P['step_side'] = flat('step_riser', '#94898a', vary=0.05)
    P['tile_red'] = rooftile('tile_red', '#a63f2c', '#cf5a36', '#ec7f4d')
    P['tile_brown'] = rooftile('tile_brown', '#7c3a33', '#a34f3c', '#c06b4c')
    P['slate'] = slates('slate', '#48536f', '#3c4662', '#2c3450')
    P['copper'] = flat('copper_green', '#2f8a78', 0.5, 0.3, vary=0.06)
    P['copper_lt'] = flat('copper_light', '#5fae97', 0.5, 0.3, vary=0.03)
    P['glass_dk'] = darkglass('glass_dark')
    P['glass_lit'] = litglass('glass_lit', '#e2983c', '#f2b04c', '#ffcf7c', 2.6, 0.45, cam=cam)
    P['glass_dim'] = litglass('glass_dim', '#7a4230', '#bd7440', '#e2aa5c', 1.1, 1.4, cam=cam)
    P['glass_hot'] = litglass('glass_hot', '#f2b04e', '#ffc85e', '#ffe39a', 5.0, 0.45, cam=cam)
    for k, c in (('cur_cream', '#fff0c8'), ('cur_rose', '#f3b59a'), ('cur_teal', '#a9cfae'), ('cur_gold', '#ffd98c')):
        P[k] = emit(k, c, 1.6, cam=1.0)
    P['room_dk'] = emit('room_dark', '#b4682f', 0.8, cam=1.0)
    P['room_md'] = emit('room_mid', '#cf8438', 0.8, cam=1.0)
    P['room_plant'] = emit('room_plant', '#6d8440', 0.5, cam=1.0)
    P['room_lamp'] = emit('room_lamp', '#fff8dc', 6, cam=1.25)
    P['bulb'] = emit('bulb', '#ffe19a', 14, cam=1.3, gloss=.5)
    P['lampglass'] = emit('lampglass', '#ffe7a8', 9, cam=1.25)
    P['leaf'] = leaves('leaf_green', '#234a36', '#3b7040', '#6f9a48')
    P['leaf_dk'] = leaves('leaf_dark', '#1d3b34', '#2c5a3c', '#4a7c42')
    P['leaf_lt'] = leaves('leaf_light', '#3d7038', '#649a3f', '#a2c456')
    P['core'] = flat('leaf_core', '#1c3830', vary=0)
    P['fl_red'] = flat('flower_red', '#d6384a', vary=0)
    P['fl_pink'] = flat('flower_pink', '#ee8fa6', vary=0)
    P['fl_white'] = flat('flower_white', '#f6efe4', vary=0)
    P['fl_yel'] = flat('flower_yellow', '#f2c14a', vary=0)
    P['fl_vio'] = flat('flower_violet', '#8a6fd0', vary=0)
    P['fl_blue'] = flat('flower_blue', '#5f8fd8', vary=0)
    return P


# ------------------------------------------------------------------ outlines and rings
def arch_prof(w, H, rise=None, seg=10):
    """closed profile (h,z): rectangle with an arched head. H = total height"""
    r = w / 2
    rise = r if rise is None else rise
    sp = H - rise
    pts = [(-r, 0), (r, 0), (r, sp)]
    for i in range(1, seg):
        a = math.pi * i / seg
        pts.append((r * math.cos(a), sp + rise * math.sin(a)))
    pts.append((-r, sp))
    return pts


def rect_prof(w, H):
    return [(-w / 2, 0), (w / 2, 0), (w / 2, H), (-w / 2, H)]


def ring(b, fr, inner, outer, d0, d1, m):
    n = len(inner)
    for i in range(n):
        j = (i + 1) % n
        a, c, e, g = outer[i], outer[j], inner[j], inner[i]
        if max(a[1], c[1], e[1], g[1]) - min(a[1], c[1], e[1], g[1]) < 1e-6:       # open foot of a doorway: no hidden sliver there
            continue
        b.face([fr.p(a[0], d1, a[1]), fr.p(c[0], d1, c[1]), fr.p(e[0], d1, e[1]), fr.p(g[0], d1, g[1])], m)
        b.face([fr.p(a[0], d0, a[1]), fr.p(c[0], d0, c[1]), fr.p(c[0], d1, c[1]), fr.p(a[0], d1, a[1])], m)
        b.face([fr.p(g[0], d1, g[1]), fr.p(e[0], d1, e[1]), fr.p(e[0], d0, e[1]), fr.p(g[0], d0, g[1])], m)


def grow(prof, t, bottom=0.0):
    """offset a door/window profile outwards by t (sides and head)"""
    zs = [z for _, z in prof]
    top = max(zs)
    out = []
    w = max(h for h, _ in prof)
    for h, z in prof:
        if z <= 1e-6:
            out.append((h + (t if h > 0 else -t), -bottom))
        else:
            cx = 0
            k = (w + t) / w
            out.append((h * k, z + t * (0 if z < top * 0.5 else 1) if abs(h) >= w - 1e-6 and len(prof) > 5 else z + t))
    return out


# ------------------------------------------------------------------ windows / doors / shops
def room(b, P, f, w, H, arch=False):
    """what you see behind a lit window: curtains and one or two simple things in the room"""
    k = rnd.randrange(6)
    zt = H - (w * 0.42 if arch else 0.0)

    def q(pts, m, d=0.034):
        b.face([f.p(x, d, z) for x, z in pts], P[m])
    if k in (0, 3):                       # sideboard with a lamp
        q([(-w * .5, 0), (w * .5, 0), (w * .5, H * .20), (-w * .5, H * .20)], 'room_dk')
        c = rnd.choice((-.14, .14)) * w
        q([(c - .02, H * .20), (c + .02, H * .20), (c + .02, H * .34), (c - .02, H * .34)], 'room_dk', .035)
        q([(c - w * .13, H * .34), (c + w * .13, H * .34), (c + w * .08, H * .50), (c - w * .08, H * .50)], 'room_lamp', .035)
    elif k == 1:                          # plant on the sill
        q([(-w * .10, 0), (w * .16, 0), (w * .13, H * .13), (-w * .07, H * .13)], 'room_dk', .035)
        for i in range(7):
            a = math.radians(20 + 23 * i)
            c = (w * .03, H * .13)
            q([(c[0] - .02, c[1]), (c[0] + math.cos(a) * w * .26 + .03, c[1] + math.sin(a) * H * .24), (c[0] + math.cos(a) * w * .20 - .03, c[1] + math.sin(a) * H * .28), (c[0] - .03, c[1] + .02)], 'room_plant', .035)
    elif k == 2:                          # bookcase
        q([(-w * .5, 0), (w * .1, 0), (w * .1, H * .62), (-w * .5, H * .62)], 'room_md')
        for i in range(3):
            q([(-w * .46, H * (.04 + .2 * i)), (w * .06, H * (.04 + .2 * i)), (w * .06, H * (.16 + .2 * i)), (-w * .46, H * (.16 + .2 * i))], 'room_dk', .035)
    elif k == 4:                          # pendant lamp
        q([(-.012, H * .66), (.012, H * .66), (.012, H), (-.012, H)], 'room_dk', .035)
        q([(-w * .16, H * .56), (w * .16, H * .56), (w * .06, H * .68), (-w * .06, H * .68)], 'room_lamp', .035)
        q([(-w * .5, 0), (w * .5, 0), (w * .5, H * .12), (-w * .5, H * .12)], 'room_md')
    m = rnd.choice(['cur_cream', 'cur_cream', 'cur_cream', 'cur_rose', 'cur_gold', 'cur_teal'])
    top = w * .5
    for s in (-1, 1):                     # tied curtains
        pts = [(s * w * .5, 0.0), (s * w * .33, 0.0), (s * w * .36, H * .38), (s * w * .17, H * .70), (s * w * .12, zt), (s * w * .5, zt)]
        if arch:
            pts = pts[:-2] + [(s * w * .10, H * .95), (s * w * .30, H * .90), (s * w * .47, zt)]
        b.face([f.p(x, 0.038, z) for x, z in (pts if s < 0 else pts[::-1])], P[m])
    q([(-w * .5, zt - H * .02), (w * .5, zt - H * .02), (w * .5, zt + .03), (-w * .5, zt + .03)], m, .039) if not arch else None


def window(b, P, fr, h, z, w=0.95, H=1.6, arch=False, lit=None, frame='navy', trim='stone', shut=None, sill=True,
           bars=(1, 2), box=None, t=0.13, curtain=False):
    f = fr.sub(h, 0, z)
    pr = arch_prof(w, H, w * 0.5) if arch else rect_prof(w, H)
    g = P['glass_dk'] if not lit else P[lit if isinstance(lit, str) else 'glass_lit']
    b.face([f.p(x, 0.03, y) for x, y in pr], g)
    if lit:
        room(b, P, f, w, H, arch)
    ring(b, f, pr, grow(pr, t), 0.0, 0.10, P[trim])
    inr = [(x * (1 - 0.12 / w), 0.06 + y * (1 - 0.12 / H)) for x, y in pr]
    ring(b, f, inr, pr, 0.02, 0.07, P[frame])
    fm = P[frame]
    for i in range(bars[0]):
        x = -w / 2 + w * (i + 1) / (bars[0] + 1)
        b.fbox(f, x - 0.025, x + 0.025, 0.03, 0.065, 0, H - (0.02 if not arch else 0.05), fm)
    zz = H - (w * 0.5 if arch else 0)
    for i in range(bars[1]):
        y = zz * (i + 1) / (bars[1] + (0 if arch else 1))
        b.fbox(f, -w / 2, w / 2, 0.03, 0.065, y - 0.025, y + 0.025, fm)
    if arch:
        for a in (45, 90, 135):
            c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
            r = w / 2
            o = 0.02
            b.face([f.p(-s * o, 0.066, zz + c * o), f.p(s * o, 0.066, zz - c * o), f.p(c * r + s * o, 0.066, zz + s * r - c * o), f.p(c * r - s * o, 0.066, zz + s * r + c * o)], fm)
    if curtain:
        for sg in (-1, 1):
            b.face([f.p(sg * w * 0.48, 0.035, 0.05), f.p(sg * w * 0.22, 0.035, 0.05), f.p(sg * w * 0.34, 0.035, H * 0.5), f.p(sg * w * 0.12, 0.035, H * 0.93), f.p(sg * w * 0.48, 0.035, H * 0.93)], P['white'])
    if sill:
        b.fbox(f, -w / 2 - t - 0.06, w / 2 + t + 0.06, 0, 0.2, -0.14, 0.0, P['stone_lt'])
    if shut:
        for sg in (-1, 1):
            hs = sg * (w / 2 + t + 0.24)
            b.fbox(f, hs - 0.22, hs + 0.22, 0.01, 0.08, 0.0, H - (0.1 if arch else 0), P[shut])
            for k in range(7):
                y = 0.12 + (H - 0.3) * k / 6.5
                b.fbox(f, hs - 0.16, hs + 0.16, 0.08, 0.10, y, y + 0.07, P[shut])
    if box:
        flowerbox(b, P, f, 0, 0.12, -0.36, w + 0.35, box if isinstance(box, str) else 'red')


def flowerbox(b, P, f, h, d, z, w, kind='red', dep=0.26, trail=True):
    b.fbox(f, h - w / 2, h + w / 2, d, d + dep, z, z + 0.24, P['terra'])
    n = int(w * 22)
    fl = {'red': ['fl_red', 'fl_red', 'fl_pink'], 'mix': ['fl_red', 'fl_yel', 'fl_vio', 'fl_white'], 'vio': ['fl_vio', 'fl_blue', 'fl_white'],
          'pink': ['fl_pink', 'fl_white', 'fl_red'], 'yel': ['fl_yel', 'fl_yel', 'fl_white']}[kind]
    for i in range(n):
        x = h + (rnd.random() - 0.5) * w
        c = f.p(x, d + dep * rnd.uniform(0.1, 1.0), z + 0.26 + rnd.random() * 0.14)
        card(b, c, rnd.uniform(0.08, 0.13), P[rnd.choice(['leaf', 'leaf', 'leaf_lt'])])
    if trail:
        for i in range(max(2, int(w * 2.2))):
            x = h + (rnd.random() - 0.5) * w * 0.95
            L = rnd.uniform(0.15, 0.6)
            for k in range(int(L / 0.07)):
                card(b, f.p(x + rnd.uniform(-0.05, 0.05), d + dep + 0.04, z + 0.2 - k * 0.07), 0.08, P[rnd.choice(['leaf', 'leaf_dk'])])
    for i in range(int(w * 9)):
        x = h + (rnd.random() - 0.5) * w
        b.ball(f.p(x, d + dep * rnd.uniform(0.3, 1.1), z + 0.36 + rnd.random() * 0.12), rnd.uniform(0.045, 0.07), P[rnd.choice(fl)], n=5)


def card(b, c, s, m, nrm=None):
    n = Vector(nrm) if nrm else Vector((rnd.gauss(0.3, 0.7), rnd.gauss(-0.3, 0.7), rnd.gauss(0.5, 0.6)))
    n = n.normalized() if n.length > 1e-3 else Vector((0, 0, 1))
    u = n.orthogonal().normalized()
    a = rnd.random() * math.pi
    v = n.cross(u)
    u, v = u * math.cos(a) + v * math.sin(a), v * math.cos(a) - u * math.sin(a)
    c = Vector(c)
    b.face([c - u * s, c + v * s * 0.7, c + u * s, c - v * s * 0.7], m)


DOORS = []          # every door made, so pvwalk can test that a player can reach it


def door(b, P, fr, h, z, w=1.05, H=2.35, arch=True, m='teal_dk', lit=True, double=False, step=True, trim='stone'):
    f = fr.sub(h, 0, z)
    DOORS.append(dict(kind='door', p=tuple(f.o), n=tuple(f.n)))
    pr = arch_prof(w, H, w * 0.5) if arch else rect_prof(w, H)
    dh = H - (w * 0.5 if arch else 0.42)
    b.face([f.p(x, 0.02, y) for x, y in pr], P['glass_lit'] if lit else P['glass_dk'])
    ring(b, f, pr, grow(pr, 0.17), 0.0, 0.14, P[trim])
    b.fbox(f, -w / 2, w / 2, 0.02, 0.06, 0, dh - 0.05, P[m])
    b.fbox(f, -w / 2, w / 2, 0.02, 0.09, dh - 0.07, dh + 0.02, P[m])
    k = 2 if double else 1
    for i in range(k):
        c = 0 if k == 1 else (-w / 4 + i * w / 2)
        ww = w / k * 0.62
        b.fbox(f, c - ww / 2, c + ww / 2, 0.06, 0.075, dh * 0.45, dh * 0.88, P['glass_lit'] if lit else P['glass_dk'])
        b.fbox(f, c - ww / 2, c + ww / 2, 0.06, 0.085, dh * 0.1, dh * 0.36, P[m])
    b.ball(f.p(w * 0.36 if k == 1 else 0.07, 0.12, dh * 0.42), 0.045, P['brass'], n=6)
    if arch:
        for a in (36, 72, 108, 144):
            c, s = math.cos(math.radians(a)), math.sin(math.radians(a))
            b.face([f.p(-s * .02, 0.05, dh + c * .02), f.p(s * .02, 0.05, dh - c * .02), f.p(c * w / 2 + s * .02, 0.05, dh + s * w / 2 - c * .02), f.p(c * w / 2 - s * .02, 0.05, dh + s * w / 2 + c * .02)], P[m])
    if step:
        b.fbox(f, -w / 2 - 0.3, w / 2 + 0.3, 0, 0.5, 0.0, 0.14, P['stone_lt'])


GOODS = {
    'bread': (['#e0a050', '#c97a35', '#f0c880', '#a85a2a'], 0.13),
    'cake': (['#f3b8c0', '#fff1dd', '#d84a5a', '#f2d06a'], 0.13),
    'books': (['#b23a3a', '#2f6f8f', '#d9a441', '#3f7a55', '#6a4a8f', '#e8dcc0'], 0.10),
    'lamps': (['#ffe6a0', '#ffc860', '#ff9a4a', '#7fe0c8', '#ff7a6a', '#b49aff'], 0.15),
    'fish': (['#9fc0cc', '#e8967a', '#d8dfe0', '#6f98a8'], 0.12),
    'fruit': (['#e0503a', '#f0a030', '#8fb040', '#f2d050', '#a03a5a'], 0.09),
    'flowers': (['#f08aa8', '#f6e8f0', '#f2c14a', '#8a6fd0', '#e0405a'], 0.10),
    'wine': (['#3f6a4a', '#5a2f3f', '#2f4f5a', '#8a3a3a'], 0.09),
    'yarn': (['#d8606a', '#5a9aa0', '#e8b050', '#8a70b0', '#f0e0c8', '#6a9a5a'], 0.14),
}


def goods_m(kind, i, glow=0.0):
    cols, _ = GOODS[kind]
    c = cols[i % len(cols)]
    if kind == 'lamps':
        return emit(f'g_{kind}_{i % len(cols)}', c, 6, cam=1.15)
    return flat(f'g_{kind}_{i % len(cols)}', c, vary=0)


def shop(b, P, fr, h, z, w=3.6, H=2.85, m='green', door_at=0.2, goods='bread', awn=None, lit='glass_lit', sign=True, dw=0.95, trim='brass', aw_out=1.15):
    """painted timber shopfront with a lit window and goods. door_at: fraction or None"""
    f = fr.sub(h, 0, z)
    M = P[m]
    x0, x1 = -w / 2, w / 2
    b.fbox(f, x0, x1, 0, 0.10, 0, H, M)                       # back panel
    b.fbox(f, x0 - 0.08, x1 + 0.08, 0, 0.30, H - 0.52, H - 0.10, M)  # fascia
    b.fbox(f, x0 - 0.14, x1 + 0.14, 0, 0.38, H - 0.10, H, P['stone_lt'] if trim != 'brass' else M)
    b.fbox(f, x0 - 0.1, x1 + 0.1, 0.30, 0.33, H - 0.17, H - 0.12, P['brass'])
    slots = []
    if door_at is None:
        slots.append((x0 + 0.16, x1 - 0.16))
    else:
        dc = x0 + 0.22 + dw / 2 + (w - 0.44 - dw) * door_at
        DOORS.append(dict(kind='shop', p=tuple(f.p(dc, 0, 0)), n=tuple(f.n)))
        b.fbox(f, dc - dw / 2, dc + dw / 2, 0.10, 0.14, 0.0, H - 0.62, P['wood_dk'])
        b.fbox(f, dc - dw / 2 + 0.14, dc + dw / 2 - 0.14, 0.14, 0.16, 0.95, H - 0.85, P[lit])
        b.fbox(f, dc - dw / 2 + 0.14, dc + dw / 2 - 0.14, 0.14, 0.17, 0.2, 0.8, P['wood'])
        b.ball(f.p(dc + dw * 0.33, 0.2, 1.05), 0.05, P['brass'], n=6)
        b.fbox(f, dc - dw / 2 - 0.12, dc + dw / 2 + 0.12, 0, 0.42, 0, 0.12, P['stone_lt'])
        if dc - dw / 2 - (x0 + 0.16) > 0.6:
            slots.append((x0 + 0.16, dc - dw / 2 - 0.12))
        if (x1 - 0.16) - (dc + dw / 2) > 0.6:
            slots.append((dc + dw / 2 + 0.12, x1 - 0.16))
    zb, zt = 0.62, H - 0.66
    gc, gs = GOODS[goods]
    for a, c in slots:
        b.fbox(f, a, c, 0.10, 0.13, zb, zt, P[lit])
        b.fbox(f, a - 0.06, c + 0.06, 0.10, 0.24, zb - 0.1, zb, M)
        b.fbox(f, a, c, 0.10, 0.17, 0.12, zb - 0.16, M)
        nb = max(1, round((c - a) / 0.95))
        for i in range(nb + 1):
            x = a + (c - a) * i / nb
            b.fbox(f, x - 0.045, x + 0.045, 0.12, 0.22, zb, zt, M)
        b.fbox(f, a, c, 0.13, 0.19, zt - 0.42, zt - 0.36, M)
        # goods on two shelves
        for lv, zz in enumerate((zb + 0.02, zb + (zt - 0.42 - zb) * 0.52)):
            if lv:
                b.fbox(f, a + 0.04, c - 0.04, 0.13, 0.17, zz - 0.04, zz, P['wood_dk'])
            x = a + 0.12
            i = rnd.randrange(9)
            while x < c - 0.1:
                s = gs * rnd.uniform(0.75, 1.25)
                mm = goods_m(goods, i)
                if goods in ('books', 'wine'):
                    b.fbox(f, x - s * 0.4, x + s * 0.4, 0.14, 0.19, zz, zz + s * rnd.uniform(2.2, 3.0), mm)
                    x += s * 0.95
                else:
                    b.ball(f.p(x, 0.18, zz + s * 0.8), s, mm, n=7, sz=(s, s * 0.6, s * 0.8))
                    x += s * 2.1
                i += rnd.randrange(1, 3)
    if awn:
        awning(b, P, f, x0 - 0.1, x1 + 0.1, H - 0.12, aw_out, 0.75, awn)


def awning(b, P, f, h0, h1, z, out=1.15, drop=0.75, cols=('red', 'cream'), scal=0.22):
    m = stripes('awn_%s_%s' % cols, {'red': '#c2384a', 'cream': '#f3e6cc', 'green': '#2f7a5a', 'teal': '#2b8a86', 'orange': '#df7a3a', 'blue': '#3d6fa0', 'pink': '#e88aa0', 'yellow': '#efb84a'}[cols[0]],
                {'cream': '#f3e6cc', 'white': '#f6f0e2'}[cols[1]], 0.26)
    b.face([f.p(h0, 0.05, z), f.p(h1, 0.05, z), f.p(h1, out, z - drop), f.p(h0, out, z - drop)][::-1], m)
    b.face([f.p(h0, 0.05, z - 0.03), f.p(h1, 0.05, z - 0.03), f.p(h1, out, z - drop - 0.03), f.p(h0, out, z - drop - 0.03)], m)
    n = max(2, int(round((h1 - h0) / 0.26)))
    for i in range(n):
        a, c = h0 + (h1 - h0) * i / n, h0 + (h1 - h0) * (i + 1) / n
        md = (a + c) / 2
        b.face([f.p(a, out, z - drop), f.p(c, out, z - drop), f.p(c, out + 0.01, z - drop - scal * 0.7), f.p(md, out + 0.01, z - drop - scal), f.p(a, out + 0.01, z - drop - scal * 0.7)][::-1], m)
    for hh in (h0, h1):
        b.face([f.p(hh, 0.05, z), f.p(hh, out, z - drop), f.p(hh, 0.05, z - drop)], m)


def balcony(b, P, fr, h, z, w=2.4, dep=0.8, box='red', n_box=1, rail='iron', H=0.95, slab='stone_lt'):
    f = fr.sub(h, 0, z)
    b.fbox(f, -w / 2, w / 2, 0, dep, -0.16, 0, P[slab])
    b.fbox(f, -w / 2 + 0.05, w / 2 - 0.05, 0, dep - 0.08, -0.26, -0.16, P['stone'])
    for sg in (-1, 1):
        b.fprism(Fr(f.p(sg * (w / 2 - 0.25) - 0.06, 0, -0.2), f.n, f.h), [(0, 0), (dep * 0.75, 0), (0, -0.5)], 0, 0.12, P['stone'])
    a, c, d, e = f.p(-w / 2 + 0.04, 0, 0), f.p(-w / 2 + 0.04, dep - 0.05, 0), f.p(w / 2 - 0.04, dep - 0.05, 0), f.p(w / 2 - 0.04, 0, 0)
    for p, q in ((a, c), (c, d), (d, e)):
        railing(b, P, p, q, H, rail)
    if box:
        for i in range(n_box):
            hh = -w / 2 + w * (i + 0.5) / n_box
            flowerbox(b, P, f, hh, dep - 0.02, H - 0.42, w / n_box * 0.72, box)


def railing(b, P, p, q, H=0.95, style='iron', posts=None, sp=0.16):
    p, q = Vector(p), Vector(q)
    L = (q - p)
    ln = max(0.05, math.hypot(L.x, L.y))
    m = P[style if style in P else 'iron']
    for z in ((H, 0.035), (0.12, 0.02)):
        b.tube([p + UP * z[0], q + UP * z[0]], z[1], m, n=5)
    n = max(1, int(round(ln / sp)))
    for i in range(n + 1):
        c = p + L * (i / n)
        thick = 0.03 if i % 6 == 0 or i == n else 0.013
        (b if thick > 0.02 else b.nosh()).tube([c + UP * (0 if thick > 0.02 else 0.12), c + UP * (H + (0.06 if thick > 0.02 else 0))], thick, m, n=4)
        if thick > 0.02:
            b.ball(c + UP * (H + 0.09), 0.05, P['brass'] if style != 'iron' else m, n=6)


def balustrade(b, P, p, q, H=0.95, m='stone_lt', post_ends=(True, True), sp=0.30, cap=0.14, lamps=False, every=3.2):
    """stone balusters with square posts, slopes allowed"""
    p, q = Vector(p), Vector(q)
    L = q - p
    ln = math.hypot(L.x, L.y)
    hd = Vector((L.x, L.y, 0)).normalized()
    nd = Vector((hd.y, -hd.x, 0))
    M, D = P[m], P['stone']

    def slab(z0, z1, w):
        a, c = p + UP * z0, q + UP * z0
        up = UP * (z1 - z0)
        v = [a - nd * w, c - nd * w, c + nd * w, a + nd * w]
        t = [x + up for x in v]
        b.face([t[3], t[2], t[1], t[0]], M)
        for i in range(4):
            j = (i + 1) % 4
            b.face([v[i], v[j], t[j], t[i]], M)
        b.face(v, M)
    slab(0.0, 0.16, 0.16)
    slab(H - cap, H, 0.17)
    k = max(1, int(round(ln / every)))
    ps = []
    for i in range(k + 1):
        if (i == 0 and not post_ends[0]) or (i == k and not post_ends[1]):
            continue
        c = p + L * (i / k)
        ps.append(i / k)
        f = Fr(c - hd * 0.2, hd, nd)
        b.fbox(f, 0, 0.4, -0.2, 0.2, -0.05, H + 0.1, M)
        b.fbox(f, -0.05, 0.45, -0.25, 0.25, H + 0.1, H + 0.22, M)
    n = int(ln / sp)
    for i in range(1, n):
        t = i / n
        if any(abs(t - u) * ln < 0.26 for u in ps):
            continue
        c = p + L * t
        b.lathe(c.x, c.y, [(0.05, c.z + 0.16), (0.09, c.z + 0.34), (0.045, c.z + 0.55), (0.06, c.z + H - cap)], D, n=6)


# ------------------------------------------------------------------ walls, roofs, houses
def quoins(b, P, x, y, z0, z1, m='stone', s=0.30, a=0.42, c=0.26):
    """alternating corner blocks at the front corner (max x, min y side)"""
    n = int((z1 - z0) / s)
    s = (z1 - z0) / n
    for i in range(n):
        A, C = (a, c) if i % 2 else (c, a)
        z = z0 + i * s
        b.box(x - A, y - 0.05, z + 0.02, x + 0.05, y + C, z + s - 0.02, P[m])


def quoins_side(b, P, fr, h, z0, z1, m='stone', s=0.30, sgn=1):
    n = int((z1 - z0) / s)
    s = (z1 - z0) / n
    for i in range(n):
        A = 0.42 if i % 2 else 0.26
        z = z0 + i * s
        b.fbox(fr, h if sgn > 0 else h - A, h + A if sgn > 0 else h, -0.02, 0.05, z + 0.02, z + s - 0.02, P[m])


def gable(b, P, x0, y0, x1, y1, z, h, axis, m, wall, over=0.35, th=0.14, ridge=True, step=None):
    """gable roof. axis 'x': ridge runs along X, gable shows on E. axis 'y': ridge along Y, gable shows on S"""
    M, W = P[m], P[wall]
    if axis == 'x':
        ym = (y0 + y1) / 2
        k = h / (ym - y0)
        a, c = x0 - over * 0.6, x1 + over * 0.6
        e = over
        for s in (0, 1):
            ye = y0 - e if s == 0 else y1 + e
            q = [(a, ye, z - e * k), (c, ye, z - e * k), (c, ym, z + h), (a, ym, z + h)]
            if s:
                q = q[::-1]
            b.face([(p[0], p[1], p[2] + th) for p in q], M)
            b.face([(p[0], p[1], p[2] - 0.02) for p in reversed(q)], P['wood_dk'])
            b.face([(a, ye, z - e * k - 0.02), (c, ye, z - e * k - 0.02), (c, ye, z - e * k + th), (a, ye, z - e * k + th)], P['wood_dk'])
        for xx in (a, c):
            b.face([(xx, y0 - e, z - e * k - 0.02), (xx, ym, z + h - 0.02), (xx, ym, z + h + th), (xx, y0 - e, z - e * k + th)], P['stone_lt'])
            b.face([(xx, y1 + e, z - e * k - 0.02), (xx, ym, z + h - 0.02), (xx, ym, z + h + th), (xx, y1 + e, z - e * k + th)], P['stone_lt'])
        for xx in (x0, x1):
            b.face([(xx, y0, z), (xx, y1, z), (xx, ym, z + h)], W)
        if ridge:
            n = int((c - a) / 0.42)
            for i in range(n):
                u = a + (c - a) * i / n
                b.tube([(u, ym, z + h + th), (u + (c - a) / n * 0.93, ym, z + h + th + 0.015)], 0.11, M, n=6)
    else:
        xm = (x0 + x1) / 2
        k = h / (xm - x0)
        a, c = y0 - over * 0.6, y1 + over * 0.6
        e = over
        for s in (0, 1):
            xe = x1 + e if s == 0 else x0 - e
            q = [(xe, a, z - e * k), (xe, c, z - e * k), (xm, c, z + h), (xm, a, z + h)]
            if s:
                q = q[::-1]
            b.face([(p[0], p[1], p[2] + th) for p in q], M)
            b.face([(p[0], p[1], p[2] - 0.02) for p in reversed(q)], P['wood_dk'])
            b.face([(xe, a, z - e * k - 0.02), (xe, c, z - e * k - 0.02), (xe, c, z - e * k + th), (xe, a, z - e * k + th)], P['wood_dk'])
        for yy in (a, c):
            b.face([(x0 - e, yy, z - e * k - 0.02), (xm, yy, z + h - 0.02), (xm, yy, z + h + th), (x0 - e, yy, z - e * k + th)], P['stone_lt'])
            b.face([(x1 + e, yy, z - e * k - 0.02), (xm, yy, z + h - 0.02), (xm, yy, z + h + th), (x1 + e, yy, z - e * k + th)], P['stone_lt'])
        for yy in (y0, y1):
            b.face([(x0, yy, z), (x1, yy, z), (xm, yy, z + h)], W)
        if ridge:
            n = int((c - a) / 0.42)
            for i in range(n):
                u = a + (c - a) * i / n
                b.tube([(xm, u, z + h + th), (xm, u + (c - a) / n * 0.93, z + h + th + 0.015)], 0.11, M, n=6)


def stepped_gable(b, P, fr, w, h, m, n=6, th=0.34, cap='stone_lt', extra=0.35):
    """crow-step parapet standing on a gable wall. fr origin = left end at eaves height"""
    for i in range(n):
        a = (w / 2) * i / n
        z1 = h * (i + 1) / n + extra
        b.fbox(fr, a, w - a, -th, 0.04, 0 if i == 0 else h * i / n + extra, z1, P[m])
        for s in (0, 1):
            x = a if s == 0 else w - a - w / 2 / n
            b.fbox(fr, x - 0.05, x + w / 2 / n + 0.05, -th - 0.05, 0.10, z1, z1 + 0.12, P[cap])


def hip(b, P, x0, y0, x1, y1, z, h, m, over=0.35, th=0.12, top=0.0):
    M = P[m]
    x0, y0, x1, y1 = x0 - over, y0 - over, x1 + over, y1 + over
    w, d = x1 - x0, y1 - y0
    if w >= d:
        r0, r1 = (x0 + d / 2, (y0 + y1) / 2), (x1 - d / 2, (y0 + y1) / 2)
    else:
        r0, r1 = ((x0 + x1) / 2, y0 + w / 2), ((x0 + x1) / 2, y1 - w / 2)
    A, B, C, D = (x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)
    R0, R1 = (*r0, z + h), (*r1, z + h)
    if w >= d:
        qs = [[A, B, R1, R0], [B, C, R1], [C, D, R0, R1], [D, A, R0]]
    else:
        qs = [[A, B, R0], [B, C, R1, R0], [C, D, R1], [D, A, R0, R1]]
    for q in qs:
        b.face([(p[0], p[1], p[2] + th) for p in q], M)
    b.box(x0, y0, z - 0.05, x1, y1, z + th, P['stone_lt'])
    for p, q in ((A, R0), (B, R1 if w >= d else R0), (C, R1), (D, R0 if w >= d else R1), (R0, R1)):
        b.tube([(p[0], p[1], p[2] + th), (q[0], q[1], q[2] + th)], 0.09, M, n=6)


def mansard(b, P, x0, y0, x1, y1, z, h=2.3, inset=0.9, m='slate', over=0.25, flat_m='slate'):
    b.box(x0 - over, y0 - over, z - 0.12, x1 + over, y1 + over, z + 0.12, P['stone_lt'])
    b.box(x0 - over + 0.1, y0 - over + 0.1, z - 0.3, x1 + over - 0.1, y1 + over - 0.1, z - 0.12, P['stone'])
    a = [(x0 - .1, y0 - .1), (x1 + .1, y0 - .1), (x1 + .1, y1 + .1), (x0 - .1, y1 + .1)]
    c = [(x0 + inset, y0 + inset), (x1 - inset, y0 + inset), (x1 - inset, y1 - inset), (x0 + inset, y1 - inset)]
    for i in range(4):
        j = (i + 1) % 4
        b.face([(*a[i], z + .12), (*a[j], z + .12), (*c[j], z + h), (*c[i], z + h)], P[m])
    b.face([(*p, z + h) for p in c], P[flat_m])
    e = 0.12
    for i in range(4):
        j = (i + 1) % 4
        b.tube([(*c[i], z + h), (*c[j], z + h)], e, P['navy'], n=5)
        b.tube([(*a[i], z + .12), (*c[i], z + h)], 0.07, P['navy'], n=5)


def dormer(b, P, x, y, z, face='S', w=0.95, H=1.15, dep=1.4, lit=True, roof='slate', wall='cream'):
    """x,y = middle of the front wall, z = sill height. face 'S' or 'E'"""
    z += .16
    fr = Fr((x, y, z), (1, 0, 0), (0, -1, 0)) if face == 'S' else Fr((x, y, z), (0, 1, 0), (1, 0, 0))
    b.fbox(fr, -w / 2, w / 2, -dep, 0, -0.1, H, P[wall])
    window(b, P, fr, 0, 0.24, w * 0.62, H * 0.70, arch=False, lit=lit, frame='cream', trim='cream', sill=False, t=0.07)
    b.fbox(fr, -w / 2 - .07, w / 2 + .07, -.3, .15, .02, .22, P['stone_lt'])          # sill block sits in the roof
    rh = w * 0.42
    o = 0.16
    for s in (-1, 1):
        q = [fr.p(s * (w / 2 + o), o, H - o * rh / (w / 2)), fr.p(0, o, H + rh), fr.p(0, -dep, H + rh), fr.p(s * (w / 2 + o), -dep, H - o * rh / (w / 2))]
        b.face(q if s > 0 else q[::-1], P[roof])
        b.face([p - UP * 0.08 for p in (q[::-1] if s > 0 else q)], P['wood_dk'])
        b.face([q[0], q[1], q[1] - UP * 0.1, q[0] - UP * 0.1], P['stone_lt'])
    b.face([fr.p(-w / 2, 0.0, H), fr.p(w / 2, 0.0, H), fr.p(0, 0.0, H + rh)], P[wall])


def chimney(b, P, x, y, z0, z1, w=0.8, d=0.6, m='brick_red', pots=2):
    b.box(x - w / 2, y - d / 2, z0, x + w / 2, y + d / 2, z1, P[m])
    b.box(x - w / 2 - 0.08, y - d / 2 - 0.08, z1 - 0.12, x + w / 2 + 0.08, y + d / 2 + 0.08, z1 + 0.06, P['stone'])
    for i in range(pots):
        c = x - w / 2 + w * (i + 0.5) / pots
        b.cyl(c, y, z1 + 0.06, z1 + 0.52, 0.13, P['terra'], 0.10, n=8)


def row(n, kind, **kw):
    return [((i + 0.5) / n, kind, dict(kw)) for i in range(n)]


def facade(b, P, fr, W, floors, H):
    """floors: list (bottom to top) of lists of (fraction or metres, kind, kwargs)"""
    z = 0
    for fl, hh in zip(floors, H):
        for it in (fl or []):
            pos, kind, kw = it
            kw = dict(kw)
            h = pos * W if pos <= 1.0 else pos
            if kind == 'win':
                zz = kw.pop('z', 0.85)
                balc = kw.pop('balc', None)
                window(b, P, fr, h, z + zz, **kw)
                if balc:
                    balcony(b, P, fr, h, z + zz - 0.18, **balc)
            elif kind == 'door':
                door(b, P, fr, h, z, **kw)
            elif kind == 'shop':
                shop(b, P, fr, h, z, **kw)
            elif kind == 'balc':
                balcony(b, P, fr, h, z + kw.pop('z', 0.1), **kw)
            elif kind == 'fn':
                kw['f'](b, P, fr.sub(h, 0, z), hh)
        z += hh


def house(name, P, x0, y0, x1, y1, z0, H, wall, S=None, E=None, trim='stone', jet=None, plinth='stone_dk', q=True, band=True, wall0=None, group='Houses', deep=0.6):
    """boxes per floor + trims + facades. returns (builder, top z, footprint at the top)"""
    b = MB(name, group)
    z = z0
    jet = jet or [0] * len(H)
    X1, Y0 = x1, y0
    for i, hh in enumerate(H):
        j = jet[i]
        b.box(x0, y0 - j, z, x1 + j, y1, z + hh, P[(wall0 or wall) if i == 0 else wall])
        if q:
            quoins(b, P, x1 + j, y0 - j, z + (0.35 if i == 0 else 0.0), z + hh, trim)
            quoins_side(b, P, face_S(x0, y0 - j, 0), 0, z + (0.35 if i == 0 else 0), z + hh, trim)
            quoins_side(b, P, face_E(x1 + j, y0, 0), y1 - y0, z + (0.35 if i == 0 else 0), z + hh, trim, sgn=-1)
        if band and i > 0:
            b.box(x0 - 0.03, y0 - j - 0.08, z - 0.09, x1 + j + 0.08, y1 + 0.03, z + 0.07, P[trim])
        if i > 0 and j > jet[i - 1]:
            pj = jet[i - 1]
            n = int((x1 - x0) / 0.9)
            for k in range(n + 1):
                c = x0 + 0.1 + (x1 + j - x0 - 0.2) * k / n
                b.fprism(Fr((c - 0.07, y0 - pj, z), (0, -1, 0), (1, 0, 0)), [(0, 0), (0, -0.55), (j - pj, -0.05), (j - pj, 0)], 0, 0.14, P['wood_dk'])
            n = int((y1 - y0) / 0.9)
            for k in range(n + 1):
                c = y0 - j + 0.1 + (y1 - y0 + j - 0.2) * k / n
                b.fprism(Fr((x1 + pj, c - 0.07, z), (1, 0, 0), (0, 1, 0)), [(0, 0), (0, -0.55), (j - pj, -0.05), (j - pj, 0)], 0, 0.14, P['wood_dk'])
        z += hh
        X1, Y0 = x1 + j, y0 - j
    if plinth:
        b.box(x0 - 0.02, y0 - 0.07, z0 - deep, x1 + 0.07, y1 + 0.02, z0 + 0.35, P[plinth])
    if S:
        zz = 0
        for i, hh in enumerate(H):
            facade(b, P, face_S(x0, y0 - jet[i], z0 + zz), (x1 + jet[i]) - x0, [S[i]] if i < len(S) else [], [hh])
            zz += hh
    if E:
        zz = 0
        for i, hh in enumerate(H):
            facade(b, P, face_E(x1 + jet[i], y0, z0 + zz), y1 - y0, [E[i]] if i < len(E) else [], [hh])
            zz += hh
    return b, z, (x0, Y0, X1, y1)


def ivy(b, P, fr, h0, h1, z0, z1, dens=26, shape='fall', m=('leaf', 'leaf_dk', 'leaf_lt'), fl=None):
    """climbing leaves on a wall patch; 'fall' hangs from the top, 'climb' grows from the bottom"""
    A = (h1 - h0) * (z1 - z0)
    for i in range(int(A * dens)):
        u, v = rnd.random(), rnd.random() ** 1.6
        c = 0.5 + 0.25 * math.sin(v * 7 + h0 * 3)
        wd = (0.5 - 0.36 * v)
        h = h0 + (h1 - h0) * min(1, max(0, c + (u - 0.5) * 2 * wd))
        z = z1 - v * (z1 - z0) if shape == 'fall' else z0 + v * (z1 - z0)
        card(b, fr.p(h, rnd.uniform(0.04, 0.16), z), rnd.uniform(0.08, 0.15), P[rnd.choice(m)], nrm=tuple(fr.n + Vector((rnd.gauss(0, .5), rnd.gauss(0, .5), rnd.gauss(.3, .4)))))
        if fl and rnd.random() < 0.10:
            b.ball(fr.p(h, 0.18, z), 0.06, P[fl], n=5)


# ------------------------------------------------------------------ foliage
def foliage(b, P, c, r, n=160, s=0.16, ms=('leaf', 'leaf', 'leaf_lt', 'leaf_dk'), core=True, squash=0.8):
    """soft leaf masses: round clumps, light tops, deep gaps, ragged edges. Never loose folded cards"""
    c = Vector(c)
    rx, ry, rz = r if isinstance(r, (tuple, list)) else (r, r, r * squash)
    R = (rx + ry) / 2
    L = Vector(P['sunv']).normalized() if 'sunv' in P else Vector((-0.35, -0.6, 0.72)).normalized()
    heart = P[ms[4] if len(ms) > 4 else 'core']
    k = 4 if R < .42 else 6 if R < .75 else 8 if R < 1.15 else 11
    cl = []
    for i in range(k):
        z = 1 - 1.62 * (i + .5) / k
        a = i * 2.39996 + rnd.uniform(-.35, .35)
        q = math.sqrt(max(0, 1 - z * z))
        d = Vector((q * math.cos(a) * rx, q * math.sin(a) * ry, z * rz))
        cl.append((c + d * .55, R * rnd.uniform(.46, .60)))
    if core:
        b.ball(c, 0, heart, n=10, sz=(rx * .70, ry * .70, rz * .70))
        for q, rad in cl:
            b.ball(q, 0, heart, n=9, sz=(rad * .88, rad * .88, rad * .80))
    per = max(10, int(n * 2.1 / k))
    for j, (q, rad) in enumerate(cl):
        b.begin()
        for _ in range(per):
            z = rnd.uniform(-.62, 1)
            a = rnd.random() * 2 * math.pi
            e = math.sqrt(1 - z * z)
            d = Vector((e * math.cos(a), e * math.sin(a), z))
            pt = q + Vector((d.x, d.y, d.z * .92)) * rad * rnd.uniform(.92, 1.10)
            if any(jj != j and (pt - o).length < rr * .90 for jj, (o, rr) in enumerate(cl)):
                continue
            t = d.dot(L) * .72 + ((pt - c) / R).dot(L) * .36 + rnd.gauss(0, .10)
            m = ms[2] if t > .58 else ms[0] if t > .12 else ms[3]
            card(b, pt, s * rnd.uniform(.46, .80), P[m], nrm=tuple(d + Vector((rnd.gauss(0, .24), rnd.gauss(0, .24), rnd.gauss(0, .24)))))
        b.end()


def tree(name, P, x, y, z, h=4.5, r=1.6, ms=('leaf', 'leaf', 'leaf_lt', 'leaf_dk'), n=5, trunk='wood_dk', dens=150, group='Trees', lean=(0, 0)):
    b = MB(name, group)
    top = Vector((x + lean[0], y + lean[1], z + h - r))
    b.tube([(x, y, z - 0.2), (x + lean[0] * 0.3, y + lean[1] * 0.3, z + (h - r) * 0.5), top], 0.17 * h / 4.5, P[trunk], n=7, taper=0.55)
    for i in range(n):
        a = 2 * math.pi * i / n + rnd.uniform(-0.3, 0.3)
        q = top + Vector((math.cos(a) * r * 0.62, math.sin(a) * r * 0.62, rnd.uniform(-0.1, 0.5) * r))
        b.tube([top - UP * (h - r) * 0.25, q], 0.07, P[trunk], n=5, taper=0.5)
        foliage(b, P, q, r * rnd.uniform(0.5, 0.66), dens, 0.17, ms)
    foliage(b, P, top + UP * r * 0.62, r * 0.68, int(dens * 1.2), 0.17, ms)
    b.done()


def bush(b, P, x, y, z, r=0.5, n=70, ms=('leaf', 'leaf', 'leaf_lt', 'leaf_dk'), fl=None, nf=10):
    foliage(b, P, (x, y, z + r * 0.55), (r, r, r * 0.75), n, 0.12, ms)
    if fl:
        for i in range(nf):
            a = rnd.random() * 6.28
            q = rnd.uniform(0.2, 0.95)
            b.ball((x + math.cos(a) * r * q, y + math.sin(a) * r * q, z + r * (0.55 + 0.78 * math.sqrt(max(0, 1 - q * q)))), 0.06, P[fl if isinstance(fl, str) else rnd.choice(fl)], n=5)


# ------------------------------------------------------------------ street furniture
def lamp(name, P, x, y, z, lit=True, h=4.35, watt=140, color='#ffb861', group='Lamps'):
    """a cast-iron street lamp, 125 px tall"""
    b = MB(name, group)
    T, B_ = P['teal'], P['brass']
    b.lathe(x, y, [(0.27, z), (0.27, z + 0.10), (0.20, z + 0.14), (0.19, z + 0.62), (0.24, z + 0.66), (0.15, z + 0.76), (0.085, z + 0.95), (0.065, z + h - 1.35), (0.13, z + h - 1.28), (0.07, z + h - 1.18), (0.11, z + h - 1.0)], T, n=10)
    b.lathe(x, y, [(0.10, z + h - 1.30), (0.145, z + h - 1.26), (0.10, z + h - 1.22)], B_, n=10)
    z0 = z + h - 1.02
    for i in range(4):
        a = math.radians(45 + 90 * i)
        b.tube([(x + 0.19 * math.cos(a), y + 0.19 * math.sin(a), z0), (x + 0.29 * math.cos(a), y + 0.29 * math.sin(a), z0 + 0.56)], 0.028, T, n=4)
    g = P['lampglass'] if lit else P['glass_dk']
    b.lathe(x, y, [(0.15, z0 + 0.02), (0.245, z0 + 0.55)], g, n=4, smooth=False, a0=45, a1=405)
    b.lathe(x, y, [(0.24, z0 - 0.02), (0.24, z0 + 0.03)], T, n=4, smooth=False, a0=45, a1=405)
    b.lathe(x, y, [(0.42, z0 + 0.54), (0.42, z0 + 0.60), (0.12, z0 + 0.84), (0.0, z0 + 0.90)], T, n=4, smooth=False, a0=45, a1=405)
    b.lathe(x, y, [(0.05, z0 + 0.86), (0.07, z0 + 0.93), (0.03, z0 + 1.0), (0.0, z0 + 1.08)], B_, n=8)
    b.done()
    if lit:
        o = point(name + '_light', (x, y, z0 + 0.28), color, watt, 0.16)
    return z0 + 0.28


def wall_lantern(b, P, fr, h, z, watt=30, name='wl', color='#ffb861'):
    f = fr.sub(h, 0, z)
    b.tube([f.p(0, 0, 0.18), f.p(0, 0.18, 0.28), f.p(0, 0.3, 0.2)], 0.022, P['iron'], n=5)
    c = f.p(0, 0.3, 0.0)
    b.lathe(c.x, c.y, [(0.06, c.z - 0.14), (0.10, c.z + 0.08)], P['lampglass'], n=4, smooth=False, a0=45, a1=405)
    b.lathe(c.x, c.y, [(0.15, c.z + 0.08), (0.0, c.z + 0.22)], P['iron'], n=4, smooth=False, a0=45, a1=405)
    b.lathe(c.x, c.y, [(0.08, c.z - 0.17), (0.07, c.z - 0.13)], P['iron'], n=4, smooth=False, a0=45, a1=405)
    if watt:
        q = f.p(0, 0.55, 0.0)
        point(name, tuple(q), color, watt, 0.1)


SEATS = []          # every place to sit: x y z of the floor, direction one looks (degrees), height of the seat, kind


def bench(b, P, x, y, z, face='S', L=1.7, m='wood', legs='iron'):
    fr = {'S': Fr((x, y, z), (1, 0, 0), (0, -1, 0)), 'E': Fr((x, y, z), (0, 1, 0), (1, 0, 0)), 'N': Fr((x, y, z), (-1, 0, 0), (0, 1, 0)), 'W': Fr((x, y, z), (0, -1, 0), (-1, 0, 0))}[face]
    for h in (-L / 4, L / 4):
        q = fr.p(h, .16, 0)
        SEATS.append((q[0], q[1], q[2], {'S': -90, 'E': 0, 'N': 90, 'W': 180}[face], .47, 'bench'))
    for i in range(3):
        b.fbox(fr, -L / 2, L / 2, -0.05 + i * 0.16, 0.08 + i * 0.16, 0.42, 0.47, P[m])
    for i in range(2):
        b.fbox(fr, -L / 2, L / 2, -0.16, -0.11, 0.58 + i * 0.2, 0.72 + i * 0.2, P[m])
    for s in (-1, 1):
        h = s * (L / 2 - 0.12)
        for d in (-0.12, 0.36):
            b.fbox(fr, h - 0.03, h + 0.03, d, d + 0.05, 0, 0.42 if d > 0 else 0.95, P[legs])
        b.fbox(fr, h - 0.03, h + 0.03, -0.12, 0.42, 0.36, 0.42, P[legs])


def bollard(b, P, x, y, z, r=0.13, h=0.75):
    b.lathe(x, y, [(r * 1.25, z), (r * 1.2, z + 0.08), (r, z + 0.14), (r * 0.92, z + h - 0.2), (r * 1.3, z + h - 0.14), (r * 1.3, z + h - 0.05), (r * 0.5, z + h + 0.03), (0, z + h + 0.05)], P['teal_dk'], n=9)


def crate(b, P, x, y, z, s=0.6, h=0.42, fill=None, rot=0, m='wood_lt'):
    a = math.radians(rot)
    fr = Fr((x, y, z), (math.cos(a), math.sin(a), 0), (math.sin(a), -math.cos(a), 0))
    b.fbox(fr, -s / 2, s / 2, -s * 0.4, s * 0.4, 0, h * (0.75 if fill else 1), P[m])
    for zz in (0, h * 0.34, h * 0.68):
        b.fbox(fr, -s / 2 - 0.02, s / 2 + 0.02, -s * 0.4 - 0.02, s * 0.4 + 0.02, zz + 0.02, zz + h * 0.26, P[m])
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.fbox(fr, sx * s / 2 - 0.04, sx * s / 2 + 0.04, sy * s * 0.4 - 0.04, sy * s * 0.4 + 0.04, 0, h + 0.02, P['wood'])
    if fill:
        cols, gs = GOODS[fill]
        for i in range(12):
            q = fr.p(rnd.uniform(-0.4, 0.4) * s, rnd.uniform(-0.32, 0.32) * s, h * 0.86 + rnd.random() * 0.07)
            b.ball(q, gs * 0.75, goods_m(fill, i), n=6)


def barrel(b, P, x, y, z, r=0.3, h=0.8, open_=None):
    b.lathe(x, y, [(r * 0.8, z), (r, z + h * 0.35), (r, z + h * 0.65), (r * 0.82, z + h)], P['wood'], n=12)
    for k in (0.12, 0.36, 0.64, 0.88):
        rr = r * (0.8 + 0.2 * math.sin(math.pi * min(1, max(0, k))) * 1.02) + 0.015
        b.lathe(x, y, [(rr, z + h * k - 0.03), (rr, z + h * k + 0.03)], P['iron'], n=12)
    b.cyl(x, y, z + h - 0.06, z + h - 0.03, r * 0.78, P[open_ or 'wood_lt'], n=12)


def sack(b, P, x, y, z, r=0.3, m='cream'):
    b.lathe(x, y, [(r * 0.8, z), (r, z + r * 0.5), (r * 0.8, z + r * 1.2), (r * 0.28, z + r * 1.55), (r * 0.42, z + r * 1.85)], P[m], n=9)


def pot(b, P, x, y, z, r=0.24, h=0.36, plant='bush', m='terra', fl=None, ph=0.5):
    b.lathe(x, y, [(r * 0.68, z), (r * 0.95, z + h * 0.85), (r * 1.1, z + h * 0.85), (r * 1.1, z + h), (r * 0.8, z + h)], P[m], n=10)
    b.cyl(x, y, z + h - 0.06, z + h - 0.03, r * 0.9, P['soil'], n=10)
    if plant == 'bush':
        bush(b, P, x, y, z + h - 0.1, ph, 50, fl=fl)
    elif plant == 'topiary':
        b.tube([(x, y, z + h), (x, y, z + h + ph)], 0.035, P['wood_dk'], n=5)
        foliage(b, P, (x, y, z + h + ph + r * 1.3), r * 1.7, 110, 0.10)
    elif plant == 'palm':
        for i in range(9):
            a = 2 * math.pi * i / 9 + rnd.random() * 0.4
            L = ph * rnd.uniform(0.8, 1.2)
            pts = [(x, y, z + h), (x + math.cos(a) * L * 0.45, y + math.sin(a) * L * 0.45, z + h + L * 0.9), (x + math.cos(a) * L, y + math.sin(a) * L, z + h + L * 0.6)]
            for k in range(8):
                t = (k + 1) / 8
                p0 = Vector(pts[0]) * (1 - t) ** 2 + Vector(pts[1]) * 2 * t * (1 - t) + Vector(pts[2]) * t * t
                card(b, p0, 0.17 * (1.1 - t * 0.6), P[rnd.choice(['leaf', 'leaf_lt'])], nrm=(math.cos(a) * 0.3, math.sin(a) * 0.3, 1))


def bistro(b, P, x, y, z, rot=0, m='wood', cloth=None, cups=2, chairs=2, umbrella=None, r=0.42):
    b.cyl(x, y, z + 0.70, z + 0.75, r, P[cloth or m], n=16)
    b.tube([(x, y, z), (x, y, z + 0.7)], 0.04, P['iron'], n=6)
    b.lathe(x, y, [(0.26, z), (0.22, z + 0.04), (0.04, z + 0.10)], P['iron'], n=10)
    for i in range(cups):
        a = math.radians(rot + 180 * i + 20)
        b.cyl(x + math.cos(a) * r * 0.5, y + math.sin(a) * r * 0.5, z + 0.75, z + 0.83, 0.05, P['white'], n=8)
    for i in range(chairs):
        a = math.radians(rot + 360 / chairs * i)
        chair(b, P, x + math.cos(a) * (r + 0.42), y + math.sin(a) * (r + 0.42), z, a + math.pi, m)
    if umbrella:
        parasol(b, P, x, y, z, umbrella)


def chair(b, P, x, y, z, ang, m='wood'):
    """ang: direction the sitter faces (radians)"""
    SEATS.append((x, y, z, math.degrees(ang), .47, 'chair'))
    n = Vector((math.cos(ang), math.sin(ang), 0))
    fr = Fr((x, y, z), (-n.y, n.x, 0), n)
    b.fbox(fr, -0.2, 0.2, -0.2, 0.2, 0.42, 0.47, P[m])
    for sx in (-1, 1):
        for sd in (-1, 1):
            b.fbox(fr, sx * 0.17 - 0.02, sx * 0.17 + 0.02, sd * 0.17 - 0.02, sd * 0.17 + 0.02, 0, 0.42 if sd > 0 else 0.92, P[m])
    b.fbox(fr, -0.2, 0.2, -0.2, -0.16, 0.76, 0.92, P[m])
    b.fbox(fr, -0.06, 0.06, -0.19, -0.17, 0.47, 0.78, P[m])


def parasol(b, P, x, y, z, cols=('green', 'cream'), r=1.25, h=2.5):
    a = {'red': '#c2384a', 'green': '#2f7a5a', 'teal': '#2b8a86', 'orange': '#df7a3a', 'pink': '#e88aa0', 'blue': '#3d6fa0', 'yellow': '#efb84a'}[cols[0]]
    m0, m1 = flat('par_' + cols[0], a, vary=0), flat('par_cream', '#f3e6cc', vary=0)
    b.tube([(x, y, z), (x, y, z + h)], 0.035, P['wood_dk'], n=6)
    n = 12
    for i in range(n):
        a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        p = [(x + r * math.cos(t), y + r * math.sin(t), z + h - 0.62) for t in (a0, a1)]
        q = [(x + r * .55 * math.cos(t), y + r * .55 * math.sin(t), z + h - 0.24) for t in (a0, a1)]
        m = m0 if i % 2 else m1
        b.face([p[0], p[1], q[1], q[0]], m)
        b.face([q[0], q[1], (x, y, z + h)], m)
        b.face([p[0], p[1], (p[1][0], p[1][1], p[1][2] - 0.16), (p[0][0], p[0][1], p[0][2] - 0.16)], m)
    b.ball((x, y, z + h + 0.04), 0.06, P['brass'], n=6)


def rowboat(name, P, x, y, z, rot=0, L=3.4, W=1.25, hull='wood', trim='cream', inside='wood_lt', oars=True, group='Boats', lantern=False):
    b = MB(name, group)
    a = math.radians(rot)
    hd, sd = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0))
    o = Vector((x, y, z))
    n = 14

    def sec(t):
        u = 2 * t - 1
        w = W / 2 * (1 - abs(u) ** 2.6) ** 0.62 if u < 0 else W / 2 * (1 - abs(u) ** 3.4) ** 0.7
        sheer = 0.42 + 0.26 * u * u
        return u * L / 2, w, sheer
    rows = []
    for i in range(n + 1):
        t = i / n
        h, w, s = sec(min(0.997, max(0.003, t)))
        rows.append((o + hd * h, w, s))
    for i in range(n):
        (p0, w0, s0), (p1, w1, s1) = rows[i], rows[i + 1]
        for sg in (-1, 1):
            q = [p0 + sd * sg * w0 * 0.45 - UP * 0.15, p1 + sd * sg * w1 * 0.45 - UP * 0.15, p1 + sd * sg * w1 + UP * s1, p0 + sd * sg * w0 + UP * s0]
            b.face(q if sg < 0 else q[::-1], P[hull])
            k = 0.86
            qi = [p0 + sd * sg * w0 * 0.50 + UP * 0.12, p1 + sd * sg * w1 * 0.50 + UP * 0.12, p1 + sd * sg * w1 * k + UP * s1, p0 + sd * sg * w0 * k + UP * s0]
            b.face(qi[::-1] if sg < 0 else qi, P[inside])
            r = [p0 + sd * sg * w0 * k + UP * (s0 + .03), p1 + sd * sg * w1 * k + UP * (s1 + .03), p1 + sd * sg * (w1 + .05) + UP * (s1 + .03), p0 + sd * sg * (w0 + .05) + UP * (s0 + .03)]
            b.face(r if sg > 0 else r[::-1], P[trim])
            r2 = [p0 + sd * sg * (w0 + .05) + UP * (s0 - .07), p1 + sd * sg * (w1 + .05) + UP * (s1 - .07), p1 + sd * sg * (w1 + .05) + UP * (s1 + .03), p0 + sd * sg * (w0 + .05) + UP * (s0 + .03)]
            b.face(r2 if sg < 0 else r2[::-1], P[trim])
        b.face([p0 - sd * w0 * 0.50 + UP * .12, p1 - sd * w1 * 0.50 + UP * .12, p1 + sd * w1 * 0.50 + UP * .12, p0 + sd * w0 * 0.50 + UP * .12], P[inside])      # floor boards sit above the waterline
    fr = Fr(o, hd, sd)
    for t in (-0.55, 0.0, 0.5):
        _, hw, hs = sec((t + 1) / 2)
        w = hw * (.50 + .36 * min(1, .20 / max(.2, hs - .12))) * .98          # never wider than the hull at that height
        b.fbox(fr, t * L / 2 - 0.13, t * L / 2 + 0.13, -w, w, 0.28, 0.33, P['wood'])
    if oars:
        for sg in (-1, 1):
            b.tube([o + hd * (-L * 0.32) + sd * sg * 0.18 + UP * 0.36, o + hd * (L * 0.34) + sd * sg * 0.26 + UP * 0.40], 0.028, P['wood_lt'], n=5)
            b.fbox(Fr(o + hd * (L * 0.34) + sd * sg * 0.26, hd, sd), 0, 0.42, -0.07, 0.07, 0.39, 0.42, P['wood_lt'])
    b.done()
    return b


def string_lights(name, P, p, q, sag=1.0, sp=0.62, r=0.075, group='StringLights', mats=None, cable='iron', watt=0):
    b = MB(name, group)
    p, q = Vector(p), Vector(q)
    L = (q - p).length
    n = max(3, int(L / sp))
    pts = []
    for i in range(n + 1):
        t = i / n
        pts.append(p.lerp(q, t) - UP * (4 * sag * t * (1 - t)))
    b.tube(pts, 0.014, P[cable], n=4)
    for i in range(1, n):
        c = pts[i]
        b.tube([c, c - UP * 0.09], 0.028, P['iron'], n=5)
        m = P['bulb'] if not mats else P[mats[i % len(mats)]]
        b.ball(c - UP * 0.16, r, m, n=7)
    b.done()
    if watt:
        for t in (0.3, 0.7):
            c = p.lerp(q, t) - UP * (4 * sag * t * (1 - t) + 0.3)
            point(name + '_l', tuple(c), '#ffc070', watt, 0.3)


def laundry(name, P, p, q, items=6, sag=0.35, cols=None, group='Life', size=1.0):
    b = MB(name, group)
    p, q = Vector(p), Vector(q)
    d = q - p
    hd = Vector((d.x, d.y, 0)).normalized()
    cols = cols or ['#efe8da', '#d98a80', '#7fb0b8', '#e8c878', '#efe8da', '#9a88c0']
    n = 18
    pts = [p.lerp(q, i / n) - UP * (4 * sag * (i / n) * (1 - i / n)) for i in range(n + 1)]
    b.tube(pts, 0.012, P['white'], n=4)
    for i in range(items):
        t = (i + 0.6) / (items + 0.2)
        c = p.lerp(q, t) - UP * (4 * sag * t * (1 - t))
        w, h = rnd.uniform(0.35, 0.6) * size, rnd.uniform(0.5, 0.85) * size
        m = flat('cloth_%d' % (i % len(cols)), cols[i % len(cols)], vary=0)
        k = rnd.uniform(-0.05, 0.05)
        b.face([c - hd * w / 2, c + hd * w / 2, c + hd * w / 2 * 0.95 - UP * h + hd * k, c - hd * w / 2 * 0.95 - UP * h + hd * k], m)
    b.done()


def ladder(b, P, p, q, w=0.42, m='wood_lt', rungs=None, side=(1, 0, 0)):
    p, q, s = Vector(p), Vector(q), Vector(side).normalized() * w / 2
    b.tube([p - s, q - s * 0.8], 0.035, P[m], n=5)
    b.tube([p + s, q + s * 0.8], 0.035, P[m], n=5)
    n = rungs or int((q - p).length / 0.32)
    for i in range(1, n):
        c = p.lerp(q, i / n)
        b.tube([c - s, c + s], 0.022, P[m], n=4)


def stepladder(b, P, x, y, z, h=2.7, rot=0, m='wood_lt'):
    """A-frame ladder that stands by itself"""
    a = math.radians(rot)
    d, s = Vector((math.cos(a), math.sin(a), 0)), Vector((-math.sin(a), math.cos(a), 0))
    o = Vector((x, y, z))
    top = o + UP * h
    f, bk = o + d * h * .26, o - d * h * .24
    for sg in (-1, 1):
        b.tube([f + s * sg * .36, top + d * .05 + s * sg * .22], .042, P[m], n=5)
        b.tube([bk + s * sg * .33, top - d * .05 + s * sg * .20], .034, P['wood'], n=5)
        b.tube([f.lerp(top, .42) + s * sg * .30, bk.lerp(top, .42) + s * sg * .275], .016, P['iron'], n=4)
    n = int(h / .34)
    for i in range(1, n):
        t = i / n
        c = f.lerp(top, t)
        w = .36 + (.22 - .36) * t
        fr = Fr(c, s, d)
        b.fbox(fr, -w, w, -.09, .07, -.022, .022, P[m])
    b.fbox(Fr(top, s, d), -.27, .27, -.17, .15, -.01, .05, P[m])


def bicycle(b, P, x, y, z, rot=0, m='red'):
    a = math.radians(rot)
    h = Vector((math.cos(a), math.sin(a), 0))
    s = Vector((-math.sin(a), math.cos(a), 0))
    o = Vector((x, y, z))
    lean = s * 0.12
    for k in (-0.5, 0.5):
        c = o + h * k + UP * 0.33
        pts = [c + h * 0.32 * math.cos(t) + UP * 0.32 * math.sin(t) + lean * (0.5 + 0.5 * math.sin(t)) * 0.5 for t in [2 * math.pi * i / 16 for i in range(17)]]
        b.tube(pts, 0.022, P['iron'], n=4)
        for i in range(4):
            t = math.pi * i / 4
            b.tube([c + h * 0.3 * math.cos(t) + UP * 0.3 * math.sin(t), c - h * 0.3 * math.cos(t) - UP * 0.3 * math.sin(t)], 0.006, P['white'], n=3)
    A, B_, C, D = o - h * 0.5 + UP * 0.33, o - h * 0.12 + UP * 0.82 + lean, o + h * 0.36 + UP * 0.80 + lean, o - h * 0.02 + UP * 0.33
    F = o + h * 0.5 + UP * 0.33
    for p, q in ((A, B_), (B_, C), (D, B_), (D, C), (A, D), (C + UP * 0.12, F)):
        b.tube([p, q], 0.024, P[m], n=5)
    b.fbox(Fr(B_ - h * 0.14, h, s), 0, 0.26, -0.07, 0.07, 0.05, 0.11, P['wood_dk'])
    b.tube([C + UP * 0.12 - s * 0.24, C + UP * 0.18, C + UP * 0.12 + s * 0.24], 0.02, P['iron'], n=5)
    b.fbox(Fr(C + h * 0.12, h, s), 0, 0.30, -0.17, 0.17, -0.06, 0.18, P['wood_lt'])
    for i in range(3):
        b.tube([C + h * (0.2 + 0.06 * i) + UP * 0.1 + s * (0.05 * i - 0.05), C + h * (0.24 + 0.06 * i) + UP * 0.42 + s * (0.08 * i - 0.1)], 0.035, goods_m('bread', i), n=5)


def cat(b, P, x, y, z, ang=0, m='#3a3340', s=1.0, m2='#efe8da'):
    M, W = flat('cat_' + m, m, vary=0), flat('cat_' + m2, m2, vary=0)
    n = Vector((math.cos(ang), math.sin(ang), 0))
    o = Vector((x, y, z))
    b.ball(o + UP * 0.16 * s, 0, M, n=8, sz=(0.12 * s, 0.12 * s, 0.17 * s))
    b.ball(o + n * 0.08 * s + UP * 0.12 * s, 0, W, n=7, sz=(0.07 * s, 0.07 * s, 0.11 * s))
    hd = o + n * 0.07 * s + UP * 0.38 * s
    b.ball(hd, 0.095 * s, M, n=8)
    sd = Vector((-n.y, n.x, 0))
    for sg in (-1, 1):
        c = hd + sd * sg * 0.055 * s + UP * 0.07 * s
        b.face([c - sd * 0.035 * s, c + sd * 0.035 * s, c + UP * 0.08 * s], M)
        b.face([c + sd * 0.035 * s, c - sd * 0.035 * s, c + UP * 0.08 * s], M)
    b.tube([o - n * 0.1 * s + UP * 0.05 * s, o - n * 0.24 * s + UP * 0.05 * s + sd * 0.08 * s, o - n * 0.2 * s + UP * 0.12 * s + sd * 0.2 * s], 0.028 * s, M, n=5)


def gull(b, P, x, y, z, ang=0, fly=False, s=1.0):
    W, G, Y = P['white'], flat('gull_grey', '#8f98a8', vary=0), P['fl_yel']
    n = Vector((math.cos(ang), math.sin(ang), 0))
    sd = Vector((-n.y, n.x, 0))
    o = Vector((x, y, z))
    b.ball(o + UP * 0.2 * s, 0, W, n=8, sz=(0.17 * s, 0.17 * s, 0.10 * s))
    b.ball(o + n * 0.14 * s + UP * 0.33 * s, 0.07 * s, W, n=7)
    b.tube([o + n * 0.2 * s + UP * 0.33 * s, o + n * 0.29 * s + UP * 0.31 * s], 0.018 * s, Y, n=4)
    if fly:
        for sg in (-1, 1):
            a, c, d = o + UP * 0.24 * s, o + sd * sg * 0.45 * s + UP * 0.46 * s - n * 0.05 * s, o + sd * sg * 0.95 * s + UP * 0.34 * s - n * 0.2 * s
            for q in ([a + n * 0.12 * s, c + n * 0.1 * s, c - n * 0.12 * s, a - n * 0.12 * s], [c + n * 0.1 * s, d, c - n * 0.12 * s]):
                b.face(q, W if sg < 0 else W)
                b.face(q[::-1], G)
    else:
        b.ball(o - n * 0.05 * s + UP * 0.23 * s, 0, G, n=7, sz=(0.17 * s, 0.13 * s, 0.075 * s))
        for sg in (-1, 1):
            b.tube([o + sd * sg * 0.05 * s, o + sd * sg * 0.05 * s + UP * 0.12 * s], 0.012 * s, Y, n=4)


# ------------------------------------------------------------------ stairs, bridges
def stairs(b, P, x0, y0, x1, y1, z0, z1, d='+y', n=None, m='step', side='rampart', base=None):
    """solid flight inside the rectangle. d = climbing direction"""
    run = (y1 - y0) if d in ('+y', '-y') else (x1 - x0)
    n = n or max(2, int(round((z1 - z0) / 0.17)))
    base = z0 - 0.4 if base is None else base
    for i in range(n):
        z = z0 + (z1 - z0) * (i + 1) / n
        a = run * i / n
        c = run * (i + 1) / n
        if d == '+y':
            r = (x0, y0 + a, x1, y1)
        elif d == '-y':
            r = (x0, y0, x1, y1 - a)
        elif d == '+x':
            r = (x0 + a, y0, x1, y1)
        else:
            r = (x0, y0, x1 - a, y1)
        zb = z0 + (z1 - z0) * i / n if i else base
        # tread slab with a light nosing
        b.box(r[0], r[1], zb, r[2], r[3], z - 0.05, P['step_side'])
        o = 0.03
        if d == '+y':
            b.box(r[0], r[1] - o, z - 0.05, r[2], r[1] + run / n + 0.02, z, P[m])
        elif d == '-y':
            b.box(r[0], r[3] - run / n - 0.02, z - 0.05, r[2], r[3] + o, z, P[m])
        elif d == '+x':
            b.box(r[0] - o, r[1], z - 0.05, r[0] + run / n + 0.02, r[3], z, P[m])
        else:
            b.box(r[2] - run / n - 0.02, r[1], z - 0.05, r[2] + o, r[3], z, P[m])


def arch_wall(b, P, fr, W, H, bays, th=0.5, m='rampart', vous='stone', depth=2.6, inside='lit_plaster', floor='pave_warm', back=None, z0=0.0, seg=12):
    """wall with arched openings and real rooms behind. bays: (centre, width, spring height, rise, dict)"""
    bays = sorted(bays, key=lambda q: q[0])
    x = 0.0
    M = P[m]
    for c, w, sp, rs, kw in bays:
        l, r = c - w / 2, c + w / 2
        b.fbox(fr, x, l, -th, 0, z0, H, M)
        pts = [(c - w / 2 * math.cos(math.pi * i / seg), sp + rs * math.sin(math.pi * i / seg)) for i in range(seg + 1)]
        for i in range(seg):
            a, e = pts[i], pts[i + 1]
            b.face([fr.p(a[0], 0, a[1]), fr.p(e[0], 0, e[1]), fr.p(e[0], 0, H), fr.p(a[0], 0, H)], M)
            b.face([fr.p(e[0], 0, e[1]), fr.p(a[0], 0, a[1]), fr.p(a[0], -th, a[1]), fr.p(e[0], -th, e[1])], P[vous])
            # voussoirs
            k = 1.0 + 0.32 / (w / 2)
            oa = (c + (a[0] - c) * k, sp + (a[1] - sp) * k + 0.0)
            oe = (c + (e[0] - c) * k, sp + (e[1] - sp) * k)
            g = 0.06 if i % 2 else 0.09
            b.face([fr.p(a[0], g, a[1]), fr.p(e[0], g, e[1]), fr.p(oe[0], g, oe[1]), fr.p(oa[0], g, oa[1])], P[vous])
            b.face([fr.p(oa[0], 0, oa[1]), fr.p(oe[0], 0, oe[1]), fr.p(oe[0], g, oe[1]), fr.p(oa[0], g, oa[1])][::-1], P[vous])
            b.face([fr.p(a[0], g, a[1]), fr.p(a[0], g, a[1]) + (fr.p(a[0], 0, a[1]) - fr.p(a[0], g, a[1])), fr.p(e[0], 0, e[1]), fr.p(e[0], g, e[1])], P[vous])
        for s in (l, r):
            e = s + (0.012 if s == l else -0.012)      # keep clear of the pier's own side face
            b.face([fr.p(e, 0, z0), fr.p(e, -th, z0), fr.p(e, -th, sp), fr.p(e, 0, sp)] if s == l else [fr.p(e, -th, z0), fr.p(e, 0, z0), fr.p(e, 0, sp), fr.p(e, -th, sp)], P[vous])
            sg = -1 if s == l else 1
            n = max(2, int((sp - z0) / 0.36))
            for i in range(n):
                q = 0.34 if i % 2 else 0.24
                za, zc = z0 + (sp - z0) * i / n, z0 + (sp - z0) * (i + 1) / n
                b.fbox(fr, min(s, s + sg * q), max(s, s + sg * q), 0, 0.07, za + 0.01, zc - 0.01, P[vous])
        # room
        dp = kw.get('depth', depth)
        ins = P[kw.get('inside', inside)]
        zt = sp + rs + 0.1
        b.face([fr.p(l - .3, -dp, z0), fr.p(r + .3, -dp, z0), fr.p(r + .3, -dp, zt), fr.p(l - .3, -dp, zt)], P[kw['back']] if kw.get('back') else ins)
        b.face([fr.p(l - .3, -th, z0), fr.p(l - .3, -dp, z0), fr.p(l - .3, -dp, zt), fr.p(l - .3, -th, zt)], ins)
        b.face([fr.p(r + .3, -dp, z0), fr.p(r + .3, -th, z0), fr.p(r + .3, -th, zt), fr.p(r + .3, -dp, zt)], ins)
        b.face([fr.p(l - .3, -th, zt), fr.p(r + .3, -th, zt), fr.p(r + .3, -dp, zt), fr.p(l - .3, -dp, zt)][::-1], ins)
        if kw.get('floor', floor):
            b.face([fr.p(l - .3, 0, z0 + .01), fr.p(r + .3, 0, z0 + .01), fr.p(r + .3, -dp, z0 + .01), fr.p(l - .3, -dp, z0 + .01)], P[kw.get('floor', floor)])
        x = r
    b.fbox(fr, x, W, -th, 0, z0, H, M)


def stall(b, P, x, y, z, face='S', w=2.4, dep=1.1, H=2.35, cols=('red', 'cream'), goods=None, wood='wood', lanterns=0, wheels=False):
    """market stall or cart with a striped canopy. x,y = middle of the front edge"""
    fr = {'S': Fr((x, y, z), (1, 0, 0), (0, -1, 0)), 'E': Fr((x, y, z), (0, 1, 0), (1, 0, 0))}[face]
    b.fbox(fr, -w / 2, w / 2, -dep, 0, 0.35 if wheels else 0.0, 0.92, P[wood])
    b.fbox(fr, -w / 2 - .06, w / 2 + .06, -dep - .05, 0.08, 0.92, 0.99, P['wood_lt'])
    for k in range(4):
        h = -w / 2 + w * (k + .5) / 4
        b.fbox(fr, h - w / 8 + .04, h + w / 8 - .04, 0, 0.025, 0.42 if wheels else 0.12, 0.86, P['cream'] if k % 2 else flat('stall_' + cols[0], {'red': '#b5323f', 'orange': '#d9703a', 'teal': '#2b8a86', 'green': '#2f7a5a', 'blue': '#3d6fa0', 'pink': '#e88aa0', 'yellow': '#efb84a'}[cols[0]], vary=0))
    for sx in (-1, 1):
        for d in (-dep + .05, -.05):
            b.tube([fr.p(sx * (w / 2 - .05), d, .9), fr.p(sx * (w / 2 - .05), d, H)], .035, P['wood_dk'], n=5)
    awning(b, P, Fr(fr.p(0, -dep * .5, 0), fr.h, fr.n), -w / 2 - .15, w / 2 + .15, H + .25, dep * .5 + .45, .5, cols)
    awning(b, P, Fr(fr.p(0, -dep * .5, 0), -fr.h, -fr.n), -w / 2 - .15, w / 2 + .15, H + .25, dep * .5 + .25, .4, cols)
    if goods:
        g = GOODS[goods][1]
        for r_ in range(3):
            n = int(w / (g * 2.3))
            for k in range(n):
                b.ball(fr.p(-w / 2 + .15 + (w - .3) * (k + .5) / n, -.18 - r_ * .3, 1.02 + g * .7 + r_ * .10), g * rnd.uniform(.8, 1.1), goods_m(goods, k + r_), n=7)
    for k in range(lanterns):
        c = fr.p(-w / 2 + w * (k + .5) / lanterns, 0.22, H - .42)
        b.tube([c + UP * .5, c + UP * .16], .01, P['iron'], n=3)
        b.ball(c, 0, goods_m('lamps', k * 2), n=8, sz=(.15, .15, .18))
    if wheels:
        for sx in (-1, 1):
            c = fr.p(sx * w * .33, .06, .36)
            b.tube([c + fr.h * .34 * math.cos(t) + UP * .34 * math.sin(t) for t in [2 * math.pi * i / 14 for i in range(15)]], .035, P['wood_dk'], n=5)
            for i in range(4):
                t = math.pi * i / 4
                b.tube([c + fr.h * .32 * math.cos(t) + UP * .32 * math.sin(t), c - fr.h * .32 * math.cos(t) - UP * .32 * math.sin(t)], .015, P['wood_dk'], n=4)


def telescope(b, P, x, y, z, ang=0.8, tilt=0.35):
    for a in (0.3, 2.4, 4.5):
        b.tube([(x + .32 * math.cos(a), y + .32 * math.sin(a), z), (x, y, z + 1.05)], 0.03, P['wood_dk'], n=5)
    d = Vector((math.cos(ang) * math.cos(tilt), math.sin(ang) * math.cos(tilt), math.sin(tilt)))
    c = Vector((x, y, z + 1.16))
    b.tube([c - d * 0.45, c + d * 0.30], 0.055, P['brass'], n=8)
    b.tube([c + d * 0.28, c + d * 0.75], 0.08, P['brass'], n=8)
    b.tube([c + d * 0.70, c + d * 0.78], 0.10, P['wood_dk'], n=8)


def float_lantern(b, P, x, y, z, s=0.24, rot=0.0, m='paper'):
    """paper lantern on a small wooden raft"""
    a = math.radians(rot)
    fr = Fr((x, y, z), (math.cos(a), math.sin(a), 0), (math.sin(a), -math.cos(a), 0))
    b.fbox(fr, -s * 1.35, s * 1.35, -s * 1.35, s * 1.35, -0.03, 0.06, P['wood'])
    b.fbox(fr, -s, s, -s, s, 0.06, 0.06 + s * 2.1, P[m])
    if m == 'paper' and 'paper_hot' in P:               # the flame shows through the paper
        for f_ in (Fr(fr.p(0, s, 0), fr.h, fr.n), Fr(fr.p(s, 0, 0), -fr.n, fr.h)):
            b.fprism(f_, [(s * .62 * math.cos(t), .05 + s * .92 + s * .72 * math.sin(t)) for t in [2 * math.pi * k / 10 for k in range(10)]], .002, .012, P['paper_hot'])
    for sx in (-1, 1):
        for sy in (-1, 1):
            b.fbox(fr, sx * s - 0.02, sx * s + 0.02, sy * s - 0.02, sy * s + 0.02, 0.05, 0.10 + s * 2.1, P['wood_dk'])


def path_ribbon(b, pts, w, z, m, th=0.12, side=None):
    """flat path following 2D points (x,y) or (x,y,z)"""
    P3 = [Vector((p[0], p[1], p[2] if len(p) > 2 else z)) for p in pts]
    L, R = [], []
    for i, p in enumerate(P3):
        d = P3[min(i + 1, len(P3) - 1)] - P3[max(0, i - 1)]
        d = Vector((d.x, d.y, 0)).normalized()
        s = Vector((-d.y, d.x, 0))
        ww = w[i] if isinstance(w, (list, tuple)) else w
        L.append(p + s * ww / 2)
        R.append(p - s * ww / 2)
    for i in range(len(P3) - 1):
        b.face([R[i], R[i + 1], L[i + 1], L[i]], m)
        dn = UP * th
        b.face([R[i] - dn, R[i + 1] - dn, R[i + 1], R[i]], side or m)
        b.face([L[i + 1] - dn, L[i] - dn, L[i], L[i + 1]], side or m)
    return L, R


def bez(p0, p1, p2, p3, n=16):
    P0, P1, P2, P3 = (Vector(p) for p in (p0, p1, p2, p3))
    o = []
    for i in range(n + 1):
        t = i / n
        o.append(P0 * (1 - t) ** 3 + P1 * 3 * t * (1 - t) ** 2 + P2 * 3 * t * t * (1 - t) + P3 * t ** 3)
    return o


def rock(b, m, c, r, seed=0, n=9, rough=0.28, flat_top=None, smooth=False, sq=(1, 1, 1)):
    """faceted rock from a displaced ball"""
    rr = random.Random(seed)
    off = Vector((rr.random() * 50, rr.random() * 50, rr.random() * 50))
    h = max(4, n // 2 + 1)
    rows = []
    for i in range(h + 1):
        th = math.pi * i / h
        ring_ = []
        for k in range(n):
            a = 2 * math.pi * (k + 0.5 * (i % 2)) / n
            d = Vector((math.sin(th) * math.cos(a), math.sin(th) * math.sin(a), -math.cos(th)))
            q = 1 + rough * mnoise.noise(d * 1.7 + off) * 1.8
            p = Vector((d.x * r * sq[0], d.y * r * sq[1], d.z * r * sq[2])) * q
            if flat_top is not None and p.z > flat_top:
                p.z = flat_top + (p.z - flat_top) * 0.12
            ring_.append(Vector(c) + p)
        rows.append(ring_)
    for i in range(h):
        for k in range(n):
            j = (k + 1) % n
            q = [rows[i][k], rows[i][j], rows[i + 1][j], rows[i + 1][k]]
            if i == 0:
                q = [q[0], q[2], q[3]]
            elif i == h - 1:
                q = q[:3]
            b.face(q, m, smooth)
