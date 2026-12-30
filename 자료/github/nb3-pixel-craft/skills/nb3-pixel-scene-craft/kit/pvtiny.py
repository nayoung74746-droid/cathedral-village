"""pvtiny - small moving things drawn by hand, pixel by pixel: flames, smoke, flags, ropes, bunting, butterflies, halos.

Every function returns frames as RGBA arrays (alpha may have a few steps for smoke and light) and, where it matters, the anchor point.
"""
import numpy as np


def hx(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def art(rows, pal, flip=False):
    """rows of characters -> RGBA. pal: char -> '#rrggbb' or ('#rrggbb', alpha)"""
    h, w = len(rows), max(len(r) for r in rows)
    a = np.zeros((h, w, 4), np.uint8)
    for y, r in enumerate(rows):
        for x, c in enumerate(r):
            if c in pal:
                q = pal[c]
                col, al = (q, 255) if isinstance(q, str) else q
                a[y, x] = (*hx(col), al)
    return a[:, ::-1].copy() if flip else a


# ------------------------------------------------------------------ fire
FL = {'r': '#d9482b', 'o': '#f58a32', 'y': '#ffc94d', 'w': '#fff3bf'}


def campfire():
    F = ["""
....r....
...ro....
..rooor..
..royor..
.rooyyor.
.roywyor.
.rooywor.
..rooor..""", """
.....r...
....or...
...roor..
.r.royr..
.rooyyor.
.roywwyr.
.rooywor.
..rooor..""", """
...r.....
...oor...
..rooor..
.rooyor.r
.royyyoor
.roywyor.
.rooywor.
..rooor..""", """
.....r...
...r.r...
...oor...
.rrooyr..
.royyyor.
.rowwyor.
.rooywor.
..rooor.."""]
    return [art(f.strip('\n').split('\n'), FL) for f in F], (4.5, 7)


def burner():
    """long blue-footed gas flame, anchor at its foot"""
    P = dict(FL, b='#6fb7ff')
    F = ["""
....y....
...yy....
...yyy...
...ywy...
..oywyo..
..oywyo..
..yywyy..
..oywyo..
...ywy...
...bwb...
...bbb...""", """
....o....
....y....
...yyo...
..oyyy...
..oywyo..
..yywyo..
..oywwy..
..oywyo..
...ywy...
...bwb...
...bbb...""", """
.....y...
....yy...
...oyy...
...yyyo..
..oyywo..
..oywwo..
..yywyo..
..oywyy..
...ywy...
...bwb...
...bbb..."""]
    return [art(f.strip('\n').split('\n'), P) for f in F], (4.5, 10)


# ------------------------------------------------------------------ smoke
def smoke(light='#f3eee6', dark='#cfc6c4', a=(230, 200)):
    """a puff in six ages: small and dense, large and thin"""
    out = []
    for r, k in ((2.2, 1.0), (3.2, 1.0), (4.4, .85), (5.6, .62), (6.4, .40), (6.8, .20)):
        n = int(np.ceil(r * 2 + 3))
        n += (n + 1) % 2
        c = n // 2
        y, x = np.mgrid[0:n, 0:n]
        q = np.zeros((n, n), bool)
        for dx, dy, f in ((0, 0, .74), (-.42, .10, .56), (.44, .06, .54), (.05, -.42, .52), (-.12, .38, .46)):
            q |= (x - c - dx * r) ** 2 + (y - c - dy * r) ** 2 <= (f * r) ** 2 + .3
        im = np.zeros((n, n, 4), np.uint8)
        sh = q & (((x - c) * .5 + (y - c)) > r * .22)
        im[q] = (*hx(light), int(a[0] * k))
        im[sh] = (*hx(dark), int(a[1] * k))
        out.append(im)
    return out


# ------------------------------------------------------------------ bunting
CLOTH = {'coral': ('#f58a72', '#e2604f', '#b5443f'), 'cream': ('#fff4d8', '#eed9ae', '#c4a67c'), 'teal': ('#58c3b4', '#2f9a92', '#22716f'), 'gold': ('#ffdf7c', '#f0b843', '#bd8330'), 'navy': ('#5d7fc0', '#3a5796', '#2a3f72'),
         'pink': ('#ffc4d0', '#f08fa8', '#c0607e'), 'white': ('#ffffff', '#dfe6ee', '#a9b4c8'), 'red': ('#f0685c', '#d23f45', '#982e3c'), 'blue': ('#8cc8ee', '#4f9bd6', '#3a72a8')}


def flag(col, st, w=7, h=8):
    """a pennant on a string in one of four wave states; anchor: middle of its top edge"""
    L, M, D = (hx(c) for c in CLOTH[col])
    a = np.zeros((h, w + 2, 4), np.uint8)
    tip = (0, 1, 0, -1)[st]
    hh = h - (1 if st in (1, 3) else 0)
    for y in range(hh):
        k = y / (hh - 1)
        half = (w / 2) * (1 - k)
        c = w / 2 + 1 + tip * k * 1.6
        x0, x1 = int(round(c - half - .01)), int(round(c + half + .01))
        if x1 <= x0:
            x1 = x0 + 1
        fold = (0, 2, 3, 1)[st]
        for x in range(max(0, x0), min(w + 2, x1)):
            u = (x - x0) / max(1, x1 - x0 - 1) if x1 - x0 > 1 else .5
            t = L if u < .34 else M if u < .75 else D
            if (x + fold + y // 3) % 4 == 0 and .2 < u < .8:
                t = L if t is M else M
            if y == 0:
                t = D
            a[y, x] = (*t, 255)
    return a


def catenary(p, q, sag, n):
    """points on the screen from p to q, hanging by sag pixels"""
    t = np.linspace(0, 1, n)
    return np.stack([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + 4 * sag * t * (1 - t)], -1)


def rope(a, pts, col, x0, y0):
    """one-pixel line through points onto an RGBA picture whose corner is x0, y0"""
    for (xa, ya), (xb, yb) in zip(pts, pts[1:]):
        n = int(max(abs(xb - xa), abs(yb - ya), 1)) + 1
        for t in np.linspace(0, 1, n):
            x, y = int(np.floor(xa + (xb - xa) * t)) - x0, int(np.floor(ya + (yb - ya) * t)) - y0
            if 0 <= y < a.shape[0] and 0 <= x < a.shape[1]:
                a[y, x] = (*hx(col), 255)


def bunting(p, q, sag, step=9.5, cols=('coral', 'cream', 'teal', 'gold', 'navy', 'cream'), shift=0, breath=1):
    """a line of flags, four frames: a wave runs along it and the string itself breathes by a pixel. Returns frames, x0, y0"""
    L = np.hypot(q[0] - p[0], q[1] - p[1])
    n = max(3, int(L / step))
    x0, y0 = int(min(p[0], q[0])) - 8, int(min(p[1], q[1])) - 4
    W, H = int(abs(p[0] - q[0])) + 18, int(abs(p[1] - q[1]) + sag) + 22
    out = []
    for t in range(4):
        a = np.zeros((H, W, 4), np.uint8)
        c = catenary(p, q, sag + (0, breath, 0, -breath)[t], 40)
        rope(a, c, '#6d4a3c', x0, y0)
        c = catenary(p, q, sag + (0, breath, 0, -breath)[t], n + 1)
        for i in range(n):
            mx, my = (c[i] + c[i + 1]) / 2
            f = flag(cols[(i + shift) % len(cols)], (t + i * 2 + i // 3) % 4)
            h, w = f.shape[:2]
            X, Y = int(np.floor(mx - w / 2)) - x0, int(np.floor(my)) + 1 - y0
            m = f[..., 3] > 0
            s = np.s_[Y:Y + h, X:X + w]
            if Y >= 0 and X >= 0 and Y + h <= H and X + w <= W:
                a[s][m] = f[m]
        out.append(a)
    return out, x0, y0


# ------------------------------------------------------------------ insects
def butterfly(c1, c2, c3='#4a2a3a'):
    P = {'a': c1, 'b': c2, 'k': c3}
    F = ["""
aa.aa
abkba
.bkb.
..k..""", """
.a.a.
.bkb.
.bkb.
..k..""", """
..a..
..kb.
..kb.
..k.."""]
    return [art(f.strip('\n').split('\n'), P) for f in F]


# ------------------------------------------------------------------ light
def halo(r, col, steps=((1.0, 26), (.66, 34), (.36, 52))):
    """soft light in three flat rings, edge broken by single pixels"""
    n = int(r * 2 + 1)
    y, x = np.mgrid[0:n, 0:n]
    d = np.hypot(x - r, y - r) / r
    j = ((x * 7 + y * 13) % 5 - 2) * .012
    a = np.zeros((n, n), float)
    for k, v in steps:
        a = np.where(d + j <= k, a + v, a)
    o = np.zeros((n, n, 4), np.uint8)
    o[..., :3], o[..., 3] = hx(col), a.astype(np.uint8)
    o[a == 0] = 0
    return o
