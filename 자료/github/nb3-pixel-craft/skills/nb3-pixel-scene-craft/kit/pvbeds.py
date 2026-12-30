"""Flower beds, meadow flowers and hedges for the scenes, built from the stamps of pvstamps.

Everything returns items (image, anchor point in metres, group); place.py turns them into pictures and shadow casters.
A bed has a low stone kerb (modelled in 3D), a mass of leaves, and blossoms in drifts: no rows, no two alike.
"""
import numpy as np
from pvstamps import rose, daisy, spike, hydrangea, tuft, strand

MIX = {'rose': (['red', 'crimson', 'pink', 'coral', 'blush', 'cream'], [.25, .12, .22, .15, .14, .12]),
       'warm': (['coral', 'orange', 'yellow', 'cream', 'red'], [.30, .22, .18, .16, .14]),
       'cool': (['pink', 'violet', 'blush', 'white'], [.36, .24, .24, .16]),
       'white': (['white', 'cream', 'blush'], [.55, .25, .20])}
_pool = {}


def pool(key, n, f, seed):
    """a store of ready stamps; each is used often but never twice side by side"""
    if key not in _pool:
        rs = np.random.RandomState(seed)
        _pool[key] = [f(rs) for _ in range(n)]
    return _pool[key]


def line_pts(ln):
    ln = np.asarray(ln, float)[:, :2]
    d = np.hypot(*(ln[1:] - ln[:-1]).T)
    s = np.concatenate([[0], np.cumsum(d)])
    return ln, s


def at(ln, s, t):
    k = min(len(ln) - 2, max(0, int(np.searchsorted(s, t, 'right') - 1)))
    f = (t - s[k]) / max(1e-9, s[k + 1] - s[k])
    d = ln[k + 1] - ln[k]
    d = d / max(1e-9, np.hypot(*d))
    return ln[k] + (ln[k + 1] - ln[k]) * f, d


def bed(ln, w, z, plan, seed, tall=1.0, grp=0):
    """plan = [(kind, length share)]; kinds: lav, rose, warm, cool, white, hyd. Returns [(img, (x, y, z), group)]"""
    rs = np.random.RandomState(seed)
    ln, s = line_pts(ln)
    L = s[-1]
    tot = sum(p[1] for p in plan)
    edges = np.cumsum([0] + [p[1] / tot * L for p in plan])
    kindat = lambda t: plan[min(len(plan) - 1, int(np.searchsorted(edges, t, 'right') - 1))][0]
    out = []
    tr = pool('tr', 60, lambda r: tuft(r.randint(9, 14), r.randint(8, 12), r), 11)
    tl = pool('tl', 60, lambda r: tuft(r.randint(9, 14), r.randint(8, 12), r, 'lav'), 12)
    lv = pool('lv', 90, lambda r: spike(r.randint(9, 14), r.randint(5, 8), r), 13)
    hd = pool('hd', 40, lambda r: hydrangea(r.choice([6, 7, 8]), r), 14)

    def put(img, t, v, h):
        p, d = at(ln, s, min(L - 1e-6, max(0, t)))
        nrm = np.array([d[1], -d[0]])
        q = p + nrm * v
        out.append((img, (q[0], q[1], z + h), grp + int(t / 1.15)))
    n = int(L / .185)
    m = max(3, int(round(w / .20)))
    for i in range(n):                                       # leaves
        for j in range(m):
            t, v = (i + rs.uniform(.1, .9)) * L / n, ((j + rs.uniform(.15, .85)) / m - .5) * w
            k = kindat(t + rs.uniform(-.35, .35))
            P_ = tl if k == 'lav' else tr
            put(P_[rs.randint(len(P_))], t, v, .0)
    pts = []
    for _ in range(int(L * w * 120)):                        # blossoms: tossed, but kept apart
        t, v = rs.uniform(.08, L - .08), rs.uniform(-.5, .5) * (w - .16)
        k = kindat(t + rs.uniform(-.45, .45))
        r0 = .165 if k == 'lav' else .27
        if any((t - a) ** 2 + (v - b) ** 2 < r0 * r0 for a, b in pts[-160:]):
            continue
        pts.append((t, v))
        back = (.5 - v / w)                                   # the back of the bed stands taller
        if k == 'lav':
            put(lv[rs.randint(len(lv))], t, v, (.16 + .22 * back + rs.uniform(0, .08)) * tall)
        elif k == 'hyd':
            put(hd[rs.randint(len(hd))], t, v, (.16 + .20 * back + rs.uniform(0, .07)) * tall)
        else:
            names, pr = MIX[k]
            c = names[rs.choice(len(names), p=pr)]
            sz = [5, 6, 7, 8, 9][rs.choice(5, p=[.10, .20, .36, .24, .10])]
            P_ = pool('r_%s_%d' % (c, sz), 7, lambda r: rose(c, sz, r), 100 + sz)
            put(P_[rs.randint(7)], t, v, (.18 + .22 * back + rs.uniform(0, .10)) * tall)
    return out


def blades(r):
    """a few blades of grass, light tips, in the greens of the lawn"""
    w, h = r.randint(5, 8), r.randint(4, 7)
    a = np.zeros((h, w, 4), np.uint8)
    for k in range(r.randint(3, 6)):
        x, t, l = r.randint(0, w), r.choice([-1, 0, 0, 1]), r.randint(2, h + 1)
        for i in range(l):
            X = int(np.clip(x + (t if i > l * .55 else 0), 0, w - 1))
            a[h - 1 - i, X] = (*((88, 134, 62) if i < l * .34 else (124, 166, 70) if i < l * .8 else (164, 196, 92)), 255)
    return a


def meadow(free, box, z, n, seed, grp=0):
    """loose drifts of daisies, small roses and grass tufts"""
    from pixelize_noise import vnoise
    rs = np.random.RandomState(seed)
    out = []
    da = pool('da', 12, lambda r: daisy(r.randint(3)), 21)
    dy = pool('dy', 8, lambda r: daisy(r.randint(3), '#f7d977', '#d9a83e', '#a8642c'), 22)
    dp = pool('dp', 8, lambda r: daisy(r.randint(3), '#f2b6c6', '#cf7f9c', '#f6d774'), 23)
    dv = pool('dv', 8, lambda r: daisy(r.randint(3), '#c3b2ea', '#8c78c4', '#f6d774'), 24)
    tf = pool('tf', 40, lambda r: blades(r), 25)
    tries = 0
    while len(out) < n and tries < n * 60:
        tries += 1
        x, y = rs.uniform(box[0], box[2]), rs.uniform(box[1], box[3])
        d = float(vnoise(np.array([x / 1.9 + 40]), np.array([y / 1.9 + 40]), 60 + seed)[0])
        if d < .56 or rs.rand() > (d - .5) * 3.2 or not free(x, y):
            continue
        k = float(vnoise(np.array([x / 4.1 + 9]), np.array([y / 4.1 + 9]), 61 + seed)[0])
        P_ = da if k < .48 else dy if k < .60 else dp if k < .74 else dv
        g = grp + int((x - box[0]) / 2.4) * 97 + int((y - box[1]) / 2.4)
        if rs.rand() < .34:
            out.append((tf[rs.randint(len(tf))], (x, y, z), g))
        else:
            out.append((P_[rs.randint(len(P_))], (x, y, z + rs.uniform(0, .05)), g))
    return out


def clump(x, y, z, r, seed, bloom=None, grp=0):
    """a round shrub: tufts stacked over a dome, blossoms on the light side"""
    rs = np.random.RandomState(seed)
    out = []
    tr = pool('tr', 60, lambda q: tuft(q.randint(9, 14), q.randint(8, 12), q), 11)
    n = int(70 * r * r / .36)
    for i in range(n):
        a, u = rs.rand() * 2 * np.pi, np.sqrt(rs.rand())
        dx, dy = r * u * np.cos(a), r * u * np.sin(a)
        h = r * 1.15 * np.sqrt(max(0, 1 - u * u)) * rs.uniform(.25, 1)
        out.append((tr[rs.randint(len(tr))], (x + dx, y + dy, z + h * .92), grp))
    if bloom:
        for i in range(int(16 * r * r / .36)):
            a, u = rs.rand() * 2 * np.pi, np.sqrt(rs.rand()) * .92
            dx, dy = r * u * np.cos(a), r * u * np.sin(a)
            h = r * 1.15 * np.sqrt(max(0, 1 - u * u))
            if bloom == 'hyd':
                im = pool('hd', 40, lambda q: hydrangea(q.choice([6, 7, 8]), q), 14)[rs.randint(40)]
            else:
                names, pr = MIX[bloom] if bloom in MIX else ([bloom], [1.0])
                c, sz = names[rs.choice(len(names), p=pr)], [5, 6, 7][rs.randint(3)]
                im = pool('r_%s_%d' % (c, sz), 7, lambda q: rose(c, sz, q), 100 + sz)[rs.randint(7)]
            out.append((im, (x + dx + .12, y + dy - .12, z + h + .05), grp))
    return out
