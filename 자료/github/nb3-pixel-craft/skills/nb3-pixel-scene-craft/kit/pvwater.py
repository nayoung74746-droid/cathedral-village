"""pvwater - water, drawn as shapes: tone bands, wave strokes, foam lace, rings, glints, reflections, waterfalls.

Every function gives pictures of tone numbers, no colours; whoever paints them owns a tone table per mood or per place:
  bed   0 shallow .. 7 deep
  marks 1 SOFT 2 LIGHT 3 MID 4 BRIGHT, each lighter than the one before, 5 DARK: always measured from the bed below them; 6 AQUA 7 PALE 8 WHITE: foam;
        9 DIM 10 WARM: what stands at the water, seen in it; 11 HIGH 12 LOW: half a tone lighter and darker than the bed, for the quiet ripples
        13 .. 16 KOI: fish below the surface; 17 .. 22 FALLS: the six tones of a fall, where a fall is played together with its lake
  fall: 0 stone behind .. 1 gap 2 deep 3 body 4 light 5 pale 6 white

All marks are whole pixels, ellipses lie on the 2:1 ground, everything that moves is a short run of held pictures, a pure function of the picture number.
pvlivekit bakes these pictures into a scene, page/water.js plays them.
"""
import numpy as np
from scipy import ndimage as ndi

SOFT, LIGHT, MID, BRIGHT, DARK, AQUA, PALE, WHITE, DIM, WARM, HIGH, LOW, KOI = range(1, 14)
FALLS = 17


def h2(a, b, s):
    return (np.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453) % 1


def noise(x, y, s):
    """soft hills, only for where things lie, never for what they look like"""
    xi, yi = np.floor(x), np.floor(y)
    fx, fy = x - xi, y - yi
    fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
    g = lambda a, b: h2(xi + a, yi + b, s)
    return (g(0, 0) * (1 - fx) + g(1, 0) * fx) * (1 - fy) + (g(0, 1) * (1 - fx) + g(1, 1) * fx) * fy


def hexs(t):
    return np.array([[int(h.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)] for h in t], np.uint8)


# ------------------------------------------------------------------ colours
# bed: 0 shallow .. 7 deep, then the dark foot of a wave on the deepest water; marks: MID BRIGHT AQUA PALE WHITE; first in the sun, then in the shade
TONES = dict(
    day=dict(lit=('#a9edd3 #84e0c7 #64d2c0 #4dc2bb #3cb0b8 #339db6 #2e8ab2 #2b79ab #22669a', '#7ad6d3 #cdf5ec #a4e6da #d5f5ea #fbfffa'),
             shade=('#6cb4af #56a4a7 #4494a1 #37849a #2e7493 #28668b #245982 #204d79 #1a416c', '#5796b0 #8cc3cf #79b6bd #a6d1d6 #cce5ea'),
             fall='#2b7793 #4a9fb6 #7cc4d1 #b0e0e4 #dcf4f3 #ffffff', wet=(.70, .76, .84), dim=('#27375f', .30), warm=('#fff0b4', .44)),
    sunset=dict(lit=('#f3cdbd #e9b7b5 #d8a5b6 #c196ba #a78abc #8f7fba #7d77b6 #6d6eb0 #5f62a6', '#efc0b8 #ffe3c4 #ecc6c6 #ffe6d6 #fff8ea'),
                shade=('#b79acb #a48cc6 #9280bf #8076b8 #706cb0 #6263a8 #565aa0 #4c5298 #434a8e', '#ab94cc #d9bcdc #b6a0d0 #dfc7de #f2e1ea'),
                fall='#5c5f9c #8781b4 #b79cbc #dcb8bf #f6d9cb #fff5e2', wet=(.74, .66, .74), dim=('#3a2f6b', .34), warm=('#ffb066', .46)),
    night=dict(lit=('#4f8ea8 #3b7c9e #2b6b94 #205d8a #195081 #144578 #113b70 #0e3269 #0b2859', '#4f86b8 #9ac4ea #6d9dc0 #a5c8e8 #d8e9fd'),
               shade=('#346784 #29587b #204b72 #1a4069 #163761 #122f59 #0f2852 #0d214a #0a1a40', '#3d6798 #80a3cd #4c769f #7fa0c8 #acc5e6'),
               fall='#1a3163 #2c4c81 #466ba1 #6b90c1 #9fbbe2 #d6e4fc', wet=(.82, .86, .96), dim=('#060d2c', .38), warm=('#8fa6d8', .28)))


def table(ramp, marks, dim, warm, koi=(), fall='', quiet=(.74, .84)):
    """[bed tone 0..7][mark] -> colour; mark 0 is the bed itself. koi: up to four (colour, how clearly it is seen); fall: six tones;
    quiet: how far the light and the dark ripple stand off, 1 is a whole tone"""
    r, (mid, bright, aqua, pale, white) = hexs(ramp.split()), hexs(marks.split())
    T = np.zeros((8, 23 if fall else 17 if koi else 13, 3), np.uint8)
    mix = lambda c, k: np.rint(c * (1 - k[1]) + hexs([k[0]])[0] * k[1]).astype(np.uint8)
    half = lambda c, d, k: np.clip(np.rint(c * (1 - k) + d.astype(float) * k), 0, 255).astype(np.uint8)
    for b in range(8):
        T[b, :13] = r[b], r[b - 1] if b else aqua, r[b - 2] if b > 1 else pale, mid if b > 2 else pale, bright, r[min(8, b + 2)], aqua, pale, white, mix(r[b], dim), mix(r[b], warm), half(r[b], r[b - 1] if b else aqua, quiet[0]), half(r[b], r[b + 1], quiet[1])
        for i, k in enumerate(koi):
            T[b, KOI + i] = mix(r[b], k)
        if fall:
            T[b, FALLS:FALLS + 6] = hexs(fall.split())
    return T


def tones(look):
    """[0 sun, 1 shade][bed tone][mark] -> colour"""
    k = TONES[look]
    return np.stack([table(*k['lit'], k['dim'], k['warm']), table(*k['shade'], k['dim'], (k['warm'][0], k['warm'][1] * .5))])


# ------------------------------------------------------------------ the bed: clear tones from the shore to the deep
def merge(t, m, mn):
    """pieces smaller than mn pixels take the tone around them"""
    out = t.copy()
    for v in np.unique(t[m]):
        lb, n = ndi.label((out == v) & m)
        sz = np.bincount(lb.ravel())
        small = (sz < mn)[lb] & (lb > 0)
        if small.any():
            j = ndi.distance_transform_edt(small | ~m, return_distances=False, return_indices=True)
            out[small] = out[j[0][small], j[1][small]]
    return out


def ground(land):
    """distance to the land along the ground: a row counts twice"""
    return ndi.distance_transform_edt(np.repeat(~land, 2, 0))[::2].astype(np.float32)


def strokes(H, W, seed, size=(.7, 1.25)):
    """level strokes, thick in the middle and thin at the ends, over everything: a random value 0..1 for each of them.
    size: how large at the top of the picture (far away) and at the bottom (near)"""
    rng = np.random.RandomState(seed)
    a = np.full((H, W), .5, np.float32)
    y = -3.
    while y < H + 3:
        k = size[0] + (size[1] - size[0]) * min(1, max(0, y / H))
        x = -rng.uniform(0, 30)
        while x < W:
            L = rng.uniform(16, 38) * k if rng.rand() < .55 else rng.uniform(40, 78) * k
            n = 2 if L < 22 else 3 if L < 48 else 4
            v, y0, up = rng.rand(), int(y + rng.uniform(-1.5, 1.5)), rng.uniform(-.5, .5)
            for j in range(n):
                w = L * (1 - abs((j + .5) / n - .5 + .12 * up) * 1.3)
                q = int(x + L / 2 + (j - n / 2.) * 2 * up - w / 2)
                if 0 <= y0 + j < H and q < W:
                    a[y0 + j, max(0, q):max(0, int(q + w))] = v
            x += L * rng.uniform(.72, 1.)
        y += 3.3 * k
    return a


def teeth(w, m, v, reach=24., mn=10):
    """the border of w (a part of m), taken by the strokes v: tongues that reach over it on both sides, some of them cut off"""
    if not (w & m).any() or not (m & ~w).any():
        return w & m
    s = (2, 1)
    d = np.where(w, ndi.distance_transform_edt(w | ~m, sampling=s), -ndi.distance_transform_edt(~w | ~m, sampling=s))
    return merge((d + reach * 2 * (v - .5) > 0).astype(int), m, mn).astype(bool) & m


def bed(m, land, seed=3, far=105., vary=.55, steep=60., edges=(.10, .22, .36, .52, .68, .84, .985), wander=(.16, .05), size=(.7, 1.25), reach=24., calm=2600, add=None):
    """0 shallow .. 7 deep, few and quiet fields whose borders are made of wave strokes; the shelf before the land is broad here and narrow there.
    add: lighter (-) or deeper (+) by hand. Returns the tones, the distance to the land and the strokes (for the borders of shadows)"""
    H, W = m.shape
    Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
    d = ground(land)
    k = 1 + vary * 2 * (noise(X / 150, Y / 70, seed + 11) - .5)
    f = 1 - np.exp(-(d + steep * np.clip(noise(X / 120, Y / 56, seed + 12) * 1.7 - .55, 0, 1)) / (far * k))
    f += wander[0] * (noise(X / 330, Y / 120, seed + 2) - .5) + wander[1] * (noise(X / 150, Y / 44, seed + 3) - .5)
    if add is not None:
        f += add
    t, v = merge(np.digitize(f, edges), m, calm), strokes(H, W, seed, size)
    o = np.zeros((H, W), int)
    for e in range(1, len(edges) + 1):
        o += teeth(t >= e, m, v, reach)
    return o, d, v


def seen(img, m, T, seed=3, size=(1., 1.), reach=12., calm=150, soft=(5, 11), mode=9, run=(2.5, 5.), dark=None, hand=()):
    """the bed of a picture that is already painted: its own fields of colour, without the small strokes and the foam, put into the tones of T = [sun, shade][tone][mark];
    run: how broad the steps from one tone to the next are, dark: where shade may be, hand: [(where, tone, shade)] set by hand.
    The borders are made of wave strokes. Returns the tones, the shade and the strokes"""
    j = ndi.distance_transform_edt(~m, return_distances=False, return_indices=True)
    a = np.stack([ndi.median_filter(img[..., c][j[0], j[1]], soft) for c in range(3)], -1).astype(np.float32)
    C = T[:, :, 0].reshape(-1, 3).astype(np.float32)
    k = (((a[:, :, None] - C) ** 2) * (.30, .55, .15)).sum(-1)
    if dark is not None:
        k[..., 8:][~dark] = 1e9
    k = np.stack([ndi.uniform_filter(k[..., i], mode) for i in range(len(C))], -1).argmin(-1)      # a field, not single pixels
    for w, a, b in hand:
        k[w] = a + 8 * b
    t, s = merge(k % 8, m, calm), merge(k // 8, m, calm).astype(bool)
    e = ndi.distance_transform_edt(~m, return_distances=False, return_indices=True)
    t = ndi.gaussian_filter(t[e[0], e[1]].astype(np.float32), run)
    v = strokes(*m.shape, seed, size)
    o = np.zeros(m.shape, int)
    for e in range(1, 8):
        o += teeth((t >= e - .5) & m, m, v, reach)
    return o, teeth(s & m, m, v, reach), v


# ------------------------------------------------------------------ wave strokes
def curve(kind, L, h):
    x = np.arange(L)
    c = 2 * x / max(1, L - 1) - 1
    return np.rint(dict(smile=h - h * c ** 2, frown=h * c ** 2, down=h * x / max(1, L - 1), up=h - h * x / max(1, L - 1), flat=0 * c)[kind]).astype(int)


def crest(a, k, x, y, L, kind='flat', h=1, t0=0, life=9, cap=0, seed=0):
    """one crest line in picture k: comes up short, widens, stands with a bright core and a dark foot, breaks, sinks by a pixel and is gone"""
    u = (k - t0 + .5) / life
    if u <= 0 or u >= 1:
        return
    rng = np.random.RandomState(seed * 7919 + L * 31 + x)
    H, W = a.shape
    cy, X = curve(kind, L, h), np.arange(L)
    mid = int(L * (.36 + .28 * rng.rand()))
    n = max(1, int(round(L / 11.)))
    cut = np.sort(rng.randint(2, max(3, L - 2), n))
    w0, s0 = .20 + .18 * rng.rand(), rng.randint(0, 4)
    g = 1 - (1 - min(1, u / .36)) ** 1.7
    on = (X >= mid - g * mid - .5) & (X <= mid + g * (L - 1 - mid) + .5)
    if u > .56:
        b = (u - .56) / .44
        for i, c in enumerate(cut):
            on &= np.abs(X - c) > b * L / n * .42 * (1 + .35 * (i * 7 % 3 - 1))
        on &= (X > b * 3) & (X < L - 1 - b * 3)
    dn = 1 if u > .62 else 0

    def put(i, r, v, over=True):
        yy, xx = y + cy[i] + dn + r, x + i
        if 0 <= yy < H and 0 <= xx < W and (over or a[yy, xx] <= SOFT):
            a[yy, xx] = v
    q = .40 * min(1, u / .3) if u < .6 else .26 * (1 - (u - .6) / .3)
    for i in X:
        if .10 < u < .84 and abs(i - mid - s0 / 2) <= q * L and L > 7:
            put(i, 1, DARK, False)
            if L > 26 and abs(i - mid - s0) <= q * L * .5:
                put(i, 2, DARK, False)
    for i in X[on]:
        put(i, 0, LIGHT)
    if .16 < u < .74 and L > 6:
        w = w0 * L * (1.7 if u < .52 else 1.1)
        for i in X[on]:
            if abs(i - mid) <= w:
                put(i, 0, MID)
    if .24 < u < .64 and L > 9:
        w = w0 * L * (1 if u < .5 else .5)
        for i in X[on]:
            if abs(i - mid) <= w:
                put(i, 0, BRIGHT)
    if cap and .26 < u < .80:
        for j in range(cap):
            c, w = mid + int((j - (cap - 1) / 2.) * L * .20) + rng.randint(-1, 2), rng.randint(2, 5)
            for i in range(c - w, c + w + 1):
                if 0 <= i < L:
                    if u < .56:
                        put(i, 0, WHITE)
                        if abs(i - c) < w - 1:
                            put(i, -1, WHITE)
                    elif u < .68:
                        if (i + j) % 3:
                            put(i, 0, PALE)
                    elif (i + j) % 4 == 1:
                        put(i, 0, PALE)


CAPS = [['....88.888....', '..8888888888.7', '.78.8888.88.7.', '....7..87.....'], ['...888.88..', '.88888888.7', '7.8.887.8..'], ['..88.888...88..', '78888888.88888.', '..7.88.7.8.88.7', '......7....7...'], ['.888..', '88888.7', '.7.8..']]
WAKE = [['..7..77.7.....', '7.77..7..77.7.', '...7.7..7..7..'], ['..77..7....', '7..7.77..7.', '...7...7...'], ['.7..77...7..7..', '..77..7.77..7.7', '7...7..7...7...'], ['.7..7.', '7.77..', '..7..7']]


def stamp(a, rows, x, y, only=None):
    for j, r in enumerate(rows):
        for i, c in enumerate(r):
            if c != '.' and 0 <= y + j < a.shape[0] and 0 <= x + i < a.shape[1]:
                a[y + j, x + i] = only or int(c)


def wave(a, k, x, y, L, kind, h, N, cap=-1, seed=0):
    """one wave of the open water coming towards us: its light back, the bright crest, the dark front under it, sometimes foam that breaks and trails off"""
    u = (k + .5) / N
    rng = np.random.RandomState(seed * 7919 + 5)
    H, W = a.shape
    cy, X = curve(kind, L, h), np.arange(L)
    mid = int(L * (.40 + .20 * rng.rand()))
    jag = [rng.randint(-4, 5) for _ in range(24)]
    c = np.abs(X - mid) / np.where(X < mid, max(1, mid), max(1, L - 1 - mid))                 # 0 in the middle .. 1 at the ends
    g = np.sin(np.pi / 2 * min(1, u / .34))
    br = max(0, (u - .58) / .42)                                                          # breaking up
    dn = int(u > .40) + int(u > .72)
    hole = lambda r, w: h2(np.floor((X + jag[r % 24] + r * 3) / w), r, seed) < br * 1.10

    def row(r, reach, v, w=7., over=True):
        on = (c * L / 2 + jag[(r + 9) % 24] * .5 < reach * L / 2 * g) & ~hole(r + 9, w)
        for i in X[on]:
            yy, xx = y + cy[i] + dn + r, x + i
            if 0 <= yy < H and 0 <= xx < W and (over or a[yy, xx] == 0):
                a[yy, xx] = v
    for r, f in ((-4, .34), (-3, .62), (-2, .84), (-1, .98)):                              # the back of the swell
        row(r, f, SOFT, 9.)
    if L > 30:
        row(-2, .36, LIGHT, 6.)
        row(-1, .60, LIGHT, 6.)
    if u > .08:                                                                           # the front, in shade
        for r, f in ((1, .80), (2, .58), (3, .30))[:3 if L > 40 else 2]:
            row(r, f * min(1, u / .3), DARK, 8.)
        if L > 34:
            row(4, .40, SOFT, 6., False)
    if u > .12:
        row(0, .97, LIGHT)
        row(0, .74, MID, 6.)
    if .22 < u < .74:
        row(0, .56 if u < .56 else .30, BRIGHT, 6.)
        if L > 50:
            row(-1, .34 if u < .56 else .16, MID, 5.)
    if cap >= 0 and .30 < u < .92:
        C, i = (CAPS if u < .58 else WAKE)[cap], max(0, mid - len(CAPS[cap][0]) // 2 - (1 if u > .72 else 0))
        yy = y + cy[min(L - 1, mid)] + dn - (2 if u < .58 else 1)
        stamp(a, C, x + i, yy, None if .38 < u < .74 else (PALE if u < .5 else MID))


def ripple(seed, size=1, N=8):
    """one quiet ripple in N held pictures: a light stroke over a dark one; it comes up short, widens, opens in the middle and sinks. size 0 far .. 2 near"""
    rng = np.random.RandomState(seed)
    L, h = rng.randint(*((8, 15), (13, 25), (22, 40))[size]), rng.randint(*((0, 2), (1, 2), (1, 3))[size])
    cy, X = curve(rng.choice(['smile', 'smile', 'smile', 'down', 'up', 'flat']), L, h), np.arange(L)
    mid = L * rng.uniform(.36, .64)
    c = np.abs(X - mid) / np.maximum(1, np.where(X < mid, mid, L - 1 - mid))
    F = []
    for k in range(N):
        u = (k + .5) / N
        a, dn = np.zeros((h + 6, L + 3), np.uint8), 1 + (u > .5)
        g, br = min(1, .30 + u * 2.1), max(0, (u - .58) / .42)

        def row(on, r, v, dx=0):
            for i in X[on]:
                if a[cy[i] + dn + r, i + dx] == 0:
                    a[cy[i] + dn + r, i + dx] = v
        row((c < g) & (c >= br * .9), 0, HIGH)
        if size and u < .72:
            row((c < .42 * g) & (c >= br * 1.4), -1, HIGH)
        row(c < (.66 * min(1, u * 3.2) if u < .82 else .34), 1, LOW, 2)
        if size == 2 and .15 < u < .75:
            row(c < .34, 2, LOW, 3)
        F.append(a)
    return F


def lone(seed, size=1, N=16, quiet=False):
    """one crest by itself: 0 small, 1 middle, 2 long. quiet: only a lighter tone of the water, no white in it"""
    rng = np.random.RandomState(seed)
    L = rng.randint(*((16, 29), (30, 48), (54, 92))[size])
    a = [np.zeros((16, L + 4), np.uint8) for _ in range(N)]
    k = dict(x=2, y=7, L=L, kind=rng.choice(['smile', 'smile', 'smile', 'down', 'up', 'frown']), seed=seed)
    for i in range(N):
        if size:
            wave(a[i], i, N=N, h=rng.randint(2, 4) if size > 1 else 1 + seed % 2, cap=(seed // 3) % 3 if size > 1 and seed % 5 < 3 else 3 if size == 1 and seed % 4 == 0 else -1, **k)
        else:
            crest(a[i], i, h=1, life=N, **k)
    if quiet:
        q = np.arange(13, dtype=np.uint8)
        q[[MID, AQUA]], q[[BRIGHT, PALE, WHITE]] = SOFT, LIGHT
        a = [q[i] for i in a]
    return a


def sprinkle(m, seed, size=(.62, 1.2), keep=.94, pitch=(29., 7.6)):
    """places for ripples: loose staggered rows over all of m -> [(x, y, size class)]"""
    rng = np.random.RandomState(seed)
    H, W = m.shape
    P, y, r = [], 2., 0
    while y < H:
        k = size[0] + (size[1] - size[0]) * y / H
        x = (r % 2) * pitch[0] * k / 2 + rng.uniform(-4, 4)
        while x < W:
            q, v = int(x + rng.uniform(-.28, .28) * pitch[0] * k), int(y + rng.uniform(-.34, .34) * pitch[1] * k)
            if 0 <= q < W and 0 <= v < H and m[v, q] and rng.rand() < keep:
                s = k + rng.uniform(-.24, .24)
                P.append((q, v, 0 if s < .72 else 1 if s < 1.04 else 2))
            x += pitch[0] * k * rng.uniform(.86, 1.14)
        y += pitch[1] * k
        r += 1
    return P


def rows(m, shore, seed, near=6, pitch=17., slope=.30, calm=.22, size=(.62, 1.2), gap=(25, 85), period=(30, 42)):
    """places for crests: broken swell lines that lie across their way. Two to five crests side by side rise together, one a little after the other, then the
    water is calm there until the next line comes -> [(x, y, size class, offset, period)]"""
    rng = np.random.RandomState(seed)
    H, W = m.shape
    P = []
    y0 = -slope * W
    while y0 < H:
        x, wob = -rng.uniform(0, 160), rng.uniform(0, 6)
        while x < W:
            q, v = min(W - 1, max(0, int(x + 60))), min(H - 1, max(0, int(y0 + slope * (x + 60))))
            k = size[0] + (size[1] - size[0]) * v / H
            if noise(q / 210., v / 84., seed + 1) < calm:
                x += 60 * k
                continue
            p = rng.randint(*period)
            o, run = rng.randint(0, 400), rng.choice([-2, -1, 1, 2])
            for i in range(rng.randint(2, 6)):
                c = rng.rand()
                s = 2 if c < .46 * k else 1 if c < .46 * k + .34 else 0
                L = (22, 38, 70)[s] * (.8 + .2 * k)
                xx, yy = int(x + L / 2), int(y0 + slope * (x + L / 2) + 5 * np.sin(x / 90. + wob) + rng.uniform(-3, 3))
                if 0 <= xx < W and 0 <= yy < H and m[yy, xx] and shore[yy, xx] > near + L * .22:
                    P.append((xx, yy, s, int(o + i * run), int(p)))
                x += L + rng.uniform(5, 15) * k
            x += rng.uniform(*gap) * k
        y0 += pitch * rng.uniform(.8, 1.2)
    return P


GLINT = [['.343.'], ['.34443..'], ['....34443', '.34843...'], ['.3443....', '....34443'], ['34.443.3.'], ['..34843..', '343...343']]
STEPS = [(0, 1, 2, 1, 4, 0), (0, 1, 3, 1, 4, 0), (1, 2, 1, 4, 0, 0), (0, 5, 5, 4, 0, 0)]


def glints():
    """small lights on the water, all lying flat: four kinds, six held pictures each, all 9 x 3"""
    P = []
    for g in GLINT:
        a = np.zeros((3, 9), np.uint8)
        w = max(map(len, g))
        for y, r in enumerate(g):
            for x, c in enumerate(r):
                if c != '.':
                    a[y + (3 - len(g) + 1) // 2, x + (9 - w) // 2] = int(c)
        P.append(a)
    return [[P[i] for i in s] for s in STEPS]


# ------------------------------------------------------------------ foam along the land
def pick(ys, xs, dist, rng, k=2.):
    """points at least dist apart on the ground, in a random order"""
    o, P = rng.permutation(len(ys)), []
    g = {}
    c = max(1., dist)
    for i in o:
        x, y = float(xs[i]), float(ys[i]) * k
        a, b = int(x // c), int(y // c)
        if all((x - p) ** 2 + (y - q) ** 2 >= dist * dist for u in (a - 1, a, a + 1) for v in (b - 1, b, b + 1) for p, q in g.get((u, v), ())):
            g.setdefault((a, b), []).append((x, y))
            P.append((int(xs[i]), int(ys[i])))
    return P


def lace(m, land, N=20, seed=21, r=(6., 12.), dist=8., reach=11., phase=None, power=None, calm=.26, spread=150., loose=.05, level=False, top=WHITE):
    """foam that comes in, bursts into a white sheet against the land, opens into lace (cells whose holes grow) and breaks up.
    m water, land what it washes against, phase(x, y) when it arrives there (0..1), power(x, y) how strong; spread: pixels it runs out in one round;
    level: the line of the next crest is drawn only where it lies flat (small, quiet waters), top: the whitest mark"""
    H, W = m.shape
    rng = np.random.RandomState(seed)
    g = ground(land)
    con = m & ndi.binary_dilation(land, np.ones((3, 3)))
    ys, xs = np.where(con)
    P = pick(ys, xs, dist, rng)
    yy, xx = np.where(m & (g > dist * .7) & (g < reach) & ndi.binary_dilation(con, iterations=int(reach)))
    P += [p for p in pick(yy, xx, dist * .8, rng) if rng.rand() < .8]
    j = ndi.distance_transform_edt(~con, return_distances=False, return_indices=True, sampling=(2, 1))
    L = []
    for x, y in P:
        p = 1. if power is None else float(power(x, y))
        if p <= .05:
            continue
        cy, cx = int(j[0][y, x]), int(j[1][y, x])
        dx, dy = x - cx, 2. * (y - cy)
        n = max(1., np.hypot(dx, dy))
        L.append((x, y, dx / n, dy / n / 2, (r[0] + (r[1] - r[0]) * rng.rand() ** 1.7) * p ** .5, (0 if phase is None else phase(cx, cy)) + loose * rng.rand() + g[y, x] / spread, p))
    out = np.zeros((N, H, W), np.uint8)
    Y, X = np.mgrid[0:H, 0:W]
    BX, BY = X + 5. * (noise(X / 7., Y / 4., seed + 1) - .5), Y + 2.6 * (noise(X / 8., Y / 4., seed + 2) - .5)      # no cell is a perfect egg
    some = h2(np.floor(X / 6.), np.floor(Y / 3.), seed + 4)
    R = int(r[1] * 1.4 + 9)
    cut = h2(np.floor((X + (Y % 4 // 2) * 2) / 4.), np.floor(Y / 2.), seed)
    for t in range(N):
        A, B, V = (np.full((H, W), -99., np.float32) for _ in range(3))
        T, K = np.zeros((H, W), np.float32), np.zeros((H, W), np.float32)
        for x, y, nx, ny, q, ph, p in L:
            u = (t / N - ph) % 1
            y0, x0 = max(0, y - R), max(0, x - R)
            s = np.s_[y0:y + R + 1, x0:x + R + 1]
            if u < calm:                                                                      # quiet; the next crest is on its way in
                v = (u / calm - .35) / .65
                if v > 0 and g[y, x] < 3:
                    e = q * 1.05 + 9 * (1 - v) - np.hypot(BX[s] - x, 2. * (BY[s] - y))
                    V[s] = np.maximum(V[s], e)
                continue
            w = (u - calm) / (1 - calm)
            sc = .55 + .45 * w / .12 if w < .12 else 1 + .10 * w
            th = 20. if w < .10 else 4.2 if w < .18 else 3.1 if w < .28 else 2.4 if w < .42 else 1.7 if w < .62 else 1.15
            mv = 3.5 * max(0, w - .25)
            e = q * sc - np.hypot(BX[s] - x - mv * nx, 2. * (BY[s] - y - mv * ny))
            k = e > A[s]
            B[s] = np.where(k, A[s], np.maximum(B[s], e))
            A[s] = np.where(k, e, A[s])
            T[s] = np.where(k, th, T[s])
            K[s] = np.where(k, max(0, (w - .34) / .5), K[s])
        ins = (A > 0) & m
        rim, net = A, (A - B) * .55
        f = ins & (np.minimum(rim, net) < T * np.where(rim < net, .85 + .4 * some, np.where(some > .38 + .5 * K, .62, np.where(T > 3, .5, 0))))
        a = out[t]
        a[ins & ~f & (T > 2.6)] = AQUA
        a[f] = np.where(rim < net, top, np.where(T > 2, top, PALE))[f]
        a[f & (T < 9) & (rim < 1.01) & (T > 2)] = PALE                                         # soft outer line while the foam is thick
        a[f & (cut < K * 1.02)] = 0
        k = f & (a > 0)
        a[k & (K > .22)] = PALE
        a[k & (K > .52)] = MID
        a[k & (K > .80)] = LIGHT
        v = (V > 0) & (V <= 1.05) & m & ~ins & (h2(np.floor(X / 9.), np.floor(Y / 2.), seed + 3) > .22)
        if level:
            v &= ndi.binary_opening(v, np.ones((1, 3)))
        a[v] = PALE
    # the still line where water touches land: loose dashes that change now and then
    f = h2(np.floor(xs / 6.), np.floor(ys / 2.), seed + 9)
    for t in range(N):
        w = (f > .30) & (np.floor(f * 97 + t / (N / 4.)) % 4 < 3)
        z = out[t][ys[w], xs[w]]
        out[t][ys[w], xs[w]] = np.where(z == 0, np.where(f[w] > .66, PALE, LIGHT), z)
    return out


def apron(m, line, N=16, life=3, seed=5, r=(5., 10.), n=30, reach=66., fan=.9, to=90):
    """foam that leaves the foot of a fall: born white and close, it drifts out along the ground, opens into lace and is gone after life rounds.
    to: which way on the ground, 90 is straight towards the viewer"""
    H, W = m.shape
    rng = np.random.RandomState(seed)
    L = np.array(line, float)
    ln = np.r_[0, np.cumsum(np.hypot(*(L[1:] - L[:-1]).T))]
    S = []
    for i in range(n):
        q = (i + rng.uniform(.1, .9)) / n
        e = np.radians(to) - (q - .5) * np.pi * fan + rng.uniform(-.22, .22)
        S.append((np.interp(q * ln[-1], ln, L[:, 0]), np.interp(q * ln[-1], ln, L[:, 1]), np.cos(e), np.sin(e) / 2, rng.uniform(*r), rng.rand(), reach * rng.uniform(.7, 1.1)))
    Y, X = np.mgrid[0:H, 0:W]
    BX, BY = X + 5. * (noise(X / 7., Y / 4., seed + 1) - .5), Y + 2.6 * (noise(X / 8., Y / 4., seed + 2) - .5)
    some = h2(np.floor(X / 6.), np.floor(Y / 3.), seed + 4)
    cut = h2(np.floor((X + (Y % 4 // 2) * 2) / 4.), np.floor(Y / 2.), seed)
    F = []
    for t in range(N):
        A, B = np.full((H, W), -99., np.float32), np.full((H, W), -99., np.float32)
        T, K = np.zeros((H, W), np.float32), np.zeros((H, W), np.float32)
        for x, y, dx, dy, q, p, far in S:
            for i in range(life):
                u = ((t / N + p) % 1 + i) / life
                d = far * (1 - (1 - u) ** 1.5)
                e = q * (.8 + .4 * u) - np.hypot(BX - x - dx * d, 2 * (BY - y - dy * d))
                th = 20. if u < .13 else 5. if u < .24 else 3.6 if u < .36 else 2.6 if u < .50 else 1.9 if u < .66 else 1.4
                k = e > A
                B = np.where(k, A, np.maximum(B, e))
                A = np.where(k, e, A)
                T = np.where(k, th, T)
                K = np.where(k, max(0, (u - .30) / .52), K)
        rim, net = A, (A - B) * .55
        ins = (A > 0) & m
        f = ins & (np.minimum(rim, net) < T * np.where(rim < net, .85 + .4 * some, np.where(some > .30 + .5 * K, .62, np.where(T > 3, .5, 0))))
        a = np.zeros((H, W), np.uint8)
        a[ins & ~f & (T > 2.4)] = AQUA
        a[f] = np.where(T > 2, WHITE, PALE)[f]
        a[f & (cut < K * 1.05)] = 0
        k = f & (a > 0)
        a[k & (K > .34)] = PALE
        a[k & (K > .66)] = MID
        a[k & (K > .88)] = LIGHT
        F.append(a)
    return F


# ------------------------------------------------------------------ rings
def rings(m, cx, cy, r0, r1, N=16, n=3, seed=6, tone=((.30, BRIGHT), (.62, MID), (1.1, LIGHT)), keep=.62, line=None, wave=5., grain=(23., 9.)):
    """n rings going out from (cx, cy) on the 2:1 ground, or from a line (a mask): loose level pieces that get fewer and paler. wave, grain: how far they waver"""
    H, W = m.shape
    Y, X = np.mgrid[0:H, 0:W]
    d = (np.hypot(X - cx, 2. * (Y - cy)) if line is None else ground(line)) + wave * (noise(X / grain[0], Y / grain[1], seed) - .5)
    out = np.zeros((N, H, W), np.uint8)
    for t in range(N):
        for j in range(n):
            u = ((t / N + j) / n) % 1
            w = np.abs(d - r0 - (r1 - r0) * u ** .85) < .8
            on = h2(np.floor((X + Y * 3) / 9.), np.floor(Y / 2.) + j * 40, seed) < keep * (1 - .75 * u ** 1.3) * min(1, u / .12)
            out[t][w & on & m] = next(c for l, c in tone if u <= l)
    return out


def hull(a, h=8, seed=3, N=8, E=14, reach=10., keep=.20, low=10):
    """water around something that swims or stands in it, a: where it is. Its broken dark picture below it, a pale line where it touches, rings that go out from it.
    N pictures, E wider than a on both sides and h + 4 rows taller. low: how far above its lowest edge it still touches the water"""
    H, V = a.shape
    bot = np.where(a.any(0), H - 1 - np.argmax(a[::-1], 0), -1)
    lim = np.percentile(bot[bot >= 0], 30)
    on = np.where(bot >= lim - low)[0]
    body, line, below = (np.zeros((H + h + 4, V + 2 * E), bool) for _ in range(3))
    line[bot[on], on + E] = True
    g = ground(line)
    for x in range(V + 2 * E):
        c = min(max(x - E, on[0]), on[-1])
        below[bot[c] if bot[c] >= 0 else H:, x] = True
    body[:H, E:E + V] = a
    Y, X = np.mgrid[0:body.shape[0], 0:body.shape[1]]
    out = []
    for t in range(N):
        o = np.zeros(body.shape, np.uint8)
        for r in range(1, h):
            sh = int(round(1.5 * np.sin(r * 1.9 + t * 2 * np.pi / N)))
            for x in on:
                y, X_ = bot[x] + r, x + E + sh
                if y < o.shape[0] and 0 <= X_ < o.shape[1] and h2((x + r * 5) // 6, r // 2 + .5 * (r % 2), seed) > .12 + .80 * (r / h) ** 1.2 and r % 3:
                    o[y, X_] = DIM
        for j in range(2):
            u = (t / N + j) / 2.
            k = below & (np.abs(g - 2 - reach * u) < .75) & (h2(X // 5, Y // 2, seed + j) > keep + (.95 - keep) * u)
            o[k] = BRIGHT if u < .35 else MID if u < .7 else LIGHT
        k = below & (g > 0) & (g <= 1.1) & (h2(X // 4, (t // 2 + X // 9) % 4, seed) > .34)
        o[k] = PALE
        o[body] = 0
        out.append(o)
    return out


def rise(seed=0, N=9, r=9., W=23, H=13):
    """a ring where a drop falls or a fish comes up: it opens on the 2:1 ground and breaks"""
    Y, X = np.mgrid[0:H, 0:W]
    d = np.hypot(X - W // 2, 2. * (Y - H // 2))
    out = []
    for t in range(N):
        a = np.zeros((H, W), np.uint8)
        for j in (0, 1):
            u = (t - 2.5 * j) / (N - 1.)
            if 0 <= u <= 1:
                q = 1. + r * u ** .75
                k = (np.abs(d - q) < .8 + .3 * (q < 4)) & (h2(np.floor((X + 3 * Y) / 4.), Y // 2 + 9 * j, seed) > 1.15 * u - .25)
                a[k] = BRIGHT if u < .3 else MID if u < .6 else LIGHT
        out.append(a)
    return out


def koi(seed=0, L=17., marks=(KOI, KOI + 1), D=16, N=4):
    """a fish seen from above through the water: D directions on the 2:1 ground, N pictures of its tail each -> [direction * N + picture]"""
    H, W = 15, 27
    Y, X = np.mgrid[0:H, 0:W]
    gx, gy = X - W // 2, 2. * (Y - H // 2)
    F = []
    for i in range(D):
        c, s = np.cos(2 * np.pi * i / D), np.sin(2 * np.pi * i / D)
        flat = 1 + .35 * abs(s)                                                               # a fish that swims towards us is short on the picture: keep it broad enough to be read
        for n in range(N):
            q = (gx * c + gy * s) / (L * flat) + .5                                           # 0 tail .. 1 nose
            e = (-gx * s + gy * c) / (1.25 - .25 * abs(s)) + 2.8 * np.sin(2 * np.pi * n / N) * np.maximum(0, .60 - q) ** 1.3 * 3
            w = np.where(q > .26, 3.5 * np.sin(np.pi * np.clip((q - .10) / .93, 0, 1)) ** .62, np.where(q > .20, 1.3, 1.3 + (.20 - q) * 17))
            a = np.zeros((H, W), np.uint8)
            k = (q >= 0) & (q <= 1.) & (np.abs(e) <= w)
            fin = (np.abs(q - .66 + .03 * np.abs(e)) < .05) & (np.abs(e) >= 2.6) & (np.abs(e) < 5.2)
            a[k | fin] = marks[0]
            side = 1 if seed % 2 else -1
            a[k & (((np.abs(q - .52) < .10) & (e * side < 1.2)) | ((np.abs(q - .84) < .06) & (e * side > -1.2)))] = marks[1]      # two patches, not on the same side
            b = np.zeros((H + 3, W), np.uint8)
            b[3:][a > 0] = LOW                                                                # its shadow, deeper down
            b[:H][a > 0] = a[a > 0]
            F.append(b)
    return F


# ------------------------------------------------------------------ a waterfall
def edges(m, soft=12.):
    """left and right edge of every row of a fall, without its little corners: the way the strands take"""
    h, w = m.shape
    ys = np.where(m.any(1))[0]
    l = np.array([np.argmax(m[y]) for y in ys], float)
    r = np.array([w - 1 - np.argmax(m[y][::-1]) for y in ys], float)
    s = lambda v: ndi.gaussian_filter1d(ndi.median_filter(v, 15, mode='nearest'), soft, mode='nearest')
    a = np.zeros((h, 2), float)
    k = np.minimum(np.arange(len(ys)), max(0, len(ys) - 1 - 34))                # the ragged last rows at the foot do not pull the strands together
    a[ys, 0], a[ys, 1] = s(l[k]), s(r[k])
    return a, int(ys[0]), int(ys[-1]) + 1


class Fall:
    """a fall drawn from single strands. The columns of the drawing (0..1 across) follow the edges of the water; time runs faster towards the foot,
    so the strands stretch as they fall and still close after N pictures.
    tongue(u0, u1, w0, w1, s0, s1, k): a broad band of white water, from the lip (s in pixels below the top) to s1, k 0..1 how white
    hole(u, w, s0, s1): stone shows; gap(...): dark water;  ledge(u0, u1, s): the water strikes a step and leaps"""

    def __init__(s, m, N=16, v=(5., 13.), seed=5):
        s.m, s.N, s.rng = m, N, np.random.RandomState(seed)
        s.e, s.y0, s.y1 = edges(m)
        s.h = s.y1 - s.y0
        s.v0, s.acc = v[0], (v[1] ** 2 - v[0] ** 2) / (2. * s.h)
        s.T, s.H, s.G, s.L, s.D = [], [], [], [], []

    def at(s, tau):
        """how far below the lip water is tau pictures after it left"""
        return s.v0 * tau + .5 * s.acc * tau * tau

    def when(s, y):
        return (np.sqrt(s.v0 ** 2 + 2 * s.acc * np.maximum(y, 0)) - s.v0) / s.acc

    def x(s, u, y):
        a, b = s.e[min(max(y, 0), s.m.shape[0] - 1)]
        return a + u * (b - a)

    def tongue(s, u0, u1, w0, w1, s0=0, s1=None, k=1.):
        s1 = s.h if s1 is None else s1
        s.T.append((u0, u1, w0, w1, s0, s1, k))
        n = max(1, int(round((w0 + w1) / 2. / 4.2)))
        for i in range(n):                                                    # the strands of this tongue
            q = (i + .5) / n - .5 + s.rng.uniform(-.25, .25) / n
            edge = abs(q) * 2
            a = s.rng.rand() * s.N
            for j in range(2 if s.rng.rand() < .9 * k else 1):
                w = max(1, int(round((1 - .5 * edge ** 2) * s.rng.choice([1.5, 2.6, 3.6, 5., 7., 8.5]) * (.5 + .5 * k))))
                s.D.append(dict(u0=u0, u1=u1, o0=q * w0 + s.rng.uniform(-1, 1), o1=q * w1 + s.rng.uniform(-1, 1), w=w, a=a + j * s.N * s.rng.uniform(.4, .6), l=s.rng.uniform(4., 9.), s0=s0, s1=s1, tone=6 if s.rng.rand() < .45 + .5 * k - .9 * max(0, q) else 5, back=False))
        for i in range(max(1, n // 2)):                                       # dark slits between them
            q = s.rng.uniform(-.42, .42)
            s.D.append(dict(u0=u0, u1=u1, o0=q * w0, o1=q * w1, w=1 + (s.rng.rand() < .35), a=s.rng.rand() * s.N, l=s.rng.uniform(3., 6.5), s0=s0 + 8, s1=s1, tone=3 if k > .6 else 2, back=False))
        return s

    def thin(s, u0, u1, n, s0=0, s1=None, tone=4, w=2, l=(3., 6.)):
        """n loose strands somewhere between u0 and u1"""
        for i in range(n):
            u = u0 + (u1 - u0) * (i + s.rng.uniform(.2, .8)) / n
            s.D.append(dict(u0=u, u1=u, o0=0, o1=0, w=max(1, s.rng.randint(1, w + 1)), a=s.rng.rand() * s.N, l=s.rng.uniform(*l), s0=s0, s1=s.h if s1 is None else s1, tone=tone, back=True))
        return s

    def hole(s, u, w, s0, s1, du=0.):
        s.H.append((u, w, s0, s1, du, s.rng.randint(1000)))
        return s

    def gap(s, u, w, s0, s1, du=0., tone=1):
        s.G.append((u, w, s0, s1, du, s.rng.randint(1000), tone))
        return s

    def lip(s, x0, x1, y, bow=3.):
        """where the stream bends over the edge: y at its ends, bow lower in the middle"""
        s.lp = (x0, x1, y, bow)
        return s

    def curtain(s, tones=(2, 3, 3, 4, 3, 2, 3, 4), w=(1, 5)):
        """no stone shows: a thin sheet of water over the whole width, in upright stripes"""
        s.col, x = np.zeros(s.m.shape[1], np.int8), 0
        while x < len(s.col):
            n = s.rng.randint(*w)
            s.col[x:x + n] = s.rng.choice(tones)
            x += n
        return s

    lp = col = None

    def _lip(s, a, t):
        x0, x1, y, bow = s.lp
        if s.col is not None:                                                                  # a straight edge: a thick white roll, torn below, drops hang from it
            for x in range(x0, x1 + 1):
                c, d = h2((x + t // 2) // 3, t // 4 % 4, 11), h2(x // 2, t // 3 % 5, 12)
                n = 2 + (c > .35) + (c > .8) + 2 * (d > .88)
                for r in range(-y, n + 2):
                    a[y + r, x] = 4 if r < 0 else 6 if r < n - (d < .3) else 5 if r < n + (c < .6) else a[y + r, x]
            return
        for x in range(x0, x1 + 1):
            q = (x - x0) / float(x1 - x0) * 2 - 1
            e = int(round(y + bow * (1 - q * q) + .8 * (h2(x // 9, 1, 2) - .5)))
            g = h2(x // 5, (t // 4 + x // 11) % 4, 11)
            for r in range(-3, 10):
                yy = e + r
                if not (0 <= yy < a.shape[0] and s.m[yy, x]):
                    continue
                if r < 0:
                    v = 3 if r < -1 or g < .4 else 4
                elif r == 0:
                    v = 6 if g > .16 else 5
                elif r == 1:
                    v = 5 if g > .45 else 4
                elif r == 2:
                    v = 4 if h2(x // 3, 5, 4) > .35 else 3
                else:
                    c = h2(x // 2, 3, 8)
                    if a[yy, x] > 3 and r > 3 + 5 * c:
                        continue
                    v = 2 if c < .30 else 4 if c > .82 else 3
                a[yy, x] = v

    def ledge(s, u0, u1, y, r=(3, 6), n=None, lean=0.):
        s.L.append((u0, u1, y, r, n or 0, s.rng.randint(1000), lean))
        return s

    def _span(s, a, y, x0, x1, v):
        h, w = a.shape
        if 0 <= y < h and x1 > x0:
            r = a[y, max(0, x0):min(w, x1)]
            r[:] = v

    def _lens(s, a, u, w, s0, s1, du, sd, v, t):
        for y in range(s0, s1):
            q = (y - s0 + .5) / (s1 - s0)
            b = w * np.sin(np.pi * q ** .8) ** .7 + 1.1 * (h2(y // 5, sd, 3) - .5) + .8 * np.sin(2 * np.pi * (t / s.N) + sd + y / 17.)
            if b < .6:
                continue
            c = s.x(u + du * q, y + s.y0)
            s._span(a, y + s.y0, int(round(c - b / 2)), int(round(c + b / 2)), v)

    def dash(s, a, d, t):
        """one strand: a pointed head that runs ahead, a long thin tail; bright on the side of the light"""
        T1 = s.when(d['s1'])
        for k in range(-1, int(T1 / s.N) + 2):
            th = d['a'] + t + k * s.N
            hd, tl = s.at(max(0, th)), s.at(max(0, th - d['l']))
            if th <= 0 or tl > d['s1']:
                continue
            n = max(1., hd - tl)
            for y in range(int(max(tl, d['s0'])), int(min(hd, d['s1']))):
                q = (hd - y) / n
                w = d['w'] * min(1., (hd - y + 1) / 5.) * (1 - .8 * q * q) * min(1., (y - d['s0'] + 3) / 14.)
                if w < .5 and (q > .97 or y - d['s0'] < 2):
                    continue
                f = y / float(s.h)
                c = s.x(d['u0'] + (d['u1'] - d['u0']) * f, y + s.y0) + d['o0'] + (d['o1'] - d['o0']) * f
                x0 = int(np.floor(c - w / 2. + .5))
                w = max(1, int(np.floor(c + w / 2. + .5)) - x0)
                T = d['tone']
                v = T if q < .58 or T < 4 else T - 1 if q < .84 else T - 2
                s._span(a, y + s.y0, x0, x0 + w, v)
                if w >= 3 and T > 3:
                    s._span(a, y + s.y0, x0 + w - 1, x0 + w, max(3, v - 1))
                if w >= 5 and T > 4:
                    s._span(a, y + s.y0, x0 + w - 2, x0 + w - 1, v - 1 if q > .25 else v)

    def frame(s, t):
        a = np.zeros(s.m.shape, np.int8)
        a[s.m] = -1                                                          # stone, and before it the thin water between the bands
        if s.col is not None:
            a[s.m] = np.broadcast_to(s.col, a.shape)[s.m]
        for y in range(s.h):
            b = [(s.x(u0 + (u1 - u0) * y / s.h, y + s.y0), w0 + (w1 - w0) * y / s.h, (1 if s0 < 20 else min(1., (y - s0 + 1) / 18.)) * (1 if s1 >= s.h else min(1., (s1 - y) / 18.) ** .7)) for u0, u1, w0, w1, s0, s1, k in s.T if s0 <= y < s1]
            if b:
                j = 1.5 * (h2(y // 4, 3, 5) - .5) + np.sin(y / 9. + 2 * np.pi * t / s.N)
                s._span(a, y + s.y0, int(round(min(c - w * g / 2 for c, w, g in b) - 1.5 + j)), int(round(max(c + w * g / 2 for c, w, g in b) + 1.5 + j)), 2)
        for d in s.D:
            if d['back']:
                s.dash(a, d, t)
        for u0, u1, w0, w1, s0, s1, k in s.T:                                # the bands of white water
            for y in range(s0, s1):
                f, g = y / float(s.h), min(1., (y - s0 + 2) / 16.)
                w = (w0 + (w1 - w0) * f) * ((.55 + .45 * g) if s0 < 20 else g) * (1 if s1 >= s.h else min(1., (s1 - y) / 18.) ** .7) + 1.6 * np.sin(y / 23. + u0 * 40 + 2 * np.pi * t / s.N) + 1.4 * (h2(y // 7, int(u0 * 99), 7) - .5)
                c = s.x(u0 + (u1 - u0) * f, y + s.y0)
                x0, x1 = int(round(c - w / 2)), int(round(c + w / 2))
                s._span(a, y + s.y0, x0, x1, 3)
                if g > .6:
                    e = max(2, int(w * .20 + 1.5 * np.sin(y / 13. + u0 * 9)))
                    s._span(a, y + s.y0, x0 + 1, x1 - e, 4)
                    if w > 12 and s.h - y < 58:
                        for i in range(x0 + 2, x1 - e):
                            if h2(i // 2, 7, t // 3 % 4) * 44 + 14 > s.h - y:
                                s._span(a, y + s.y0, i, i + 1, 5)
        for g in s.G:
            s._lens(a, *g[:6], g[6], t)
        for d in s.D:
            if not d['back']:
                s.dash(a, d, t)
        for o in s.H:
            s._lens(a, o[0], o[1] + 2, o[2] - 2, o[3] + 2, o[4], o[5], 1, t)
            s._lens(a, *o, -1, t)
        for l in s.L:
            s._ledge(a, l, t)
        if s.lp:
            s._lip(a, t)
        a[~s.m] = -2
        return a

    def _ledge(s, a, l, t):
        """where the water strikes a step: low foam that leaps, slumps and leaps again, one or two broad bumps among small ones. Short tongues of it fall on into
        the water below; between them the hollow under the step shows, cut by falling strands"""
        u0, u1, y, r, n, sd, lean = l
        rng = np.random.RandomState(sd)
        x0, x1 = int(round(s.x(u0, y + s.y0))), int(round(s.x(u1, y + s.y0)))
        w, X = x1 - x0, np.arange(x0, x1)
        q = (X - x0 + .5) / w
        cut = np.cumsum(rng.randint(4, 12, w))                                     # the step itself is a broken line
        base = np.rint(y + s.y0 + lean * (q - .5) + rng.uniform(-2.2, 2.2, w + 1)[np.searchsorted(cut, X - x0, 'right')]).astype(int)
        end = np.clip(np.minimum(X - x0 + 1, x1 - X) / 6., .12, 1)
        jump = lambda u: .45 + .55 * u / .10 if u < .10 else 1. if u < .24 else 1 - (u - .24) / .5 * .72 if u < .74 else .28 + (u - .74) / .26 * .17
        B = []
        big = 2 if w > 34 else 1 if w > 14 else 0
        for i in range(big):
            B.append((x0 + w * ((i + .5) / big + rng.uniform(-.12, .12)), w * rng.uniform(.17, .24), r[1] * rng.uniform(.85, 1.1), rng.rand() * .2 + i * .5))
        for i in range(max(2, w // 7)):
            B.append((x0 + w * rng.rand(), rng.uniform(2.5, 5.5), rng.uniform(.5, 1.) * r[0], rng.rand()))
        T = np.zeros(w)
        for c, hw, hg, p in B:
            j = jump((t / s.N + p) % 1)
            T = np.maximum(T, hg * j * np.sqrt(np.maximum(0, 1 - ((X - c) / (hw * (1.3 - .3 * j))) ** 2)))
        T = np.rint((T + (T > 1) * 1.7 * (h2(X // 3, t // 2, sd) - .45)) * end).astype(int)
        h = a.shape[0]
        # the hollow: only here and there, never one line
        d = np.rint((2 + 6.5 * h2(X // 3, sd, 5)) * end).astype(int)
        d[(h2(X // 4, sd, 7) < .40) | (h2(X // 2, (t // 2 + X // 5) % (s.N // 2), sd + 1) < .22)] = 0
        for i, x in enumerate(X):
            for k in range(d[i]):
                if base[i] + 1 + k < h:
                    a[base[i] + 1 + k, x] = 1 if k < d[i] * .55 else 2
        fall = lambda v: 1.5 * v + .30 * v * v
        n = max(2, int(w / 3.6))
        for i in range(n):                                                         # tongues: hang on the foam first, then tear off
            c, tw, v = x0 + w * (i + rng.uniform(.15, .85)) / n, rng.choice([1, 2, 2, 3, 4]), (t + rng.rand() * s.N) % s.N
            life, hang = rng.uniform(7, 11), rng.uniform(3.5, 6)
            if v > life:
                continue
            e = min(w - 1, max(0, int(c - x0)))
            hd, tl = base[e] + fall(v), base[e] + fall(max(0, v - hang))
            for yy in range(int(tl), int(hd) + 1):
                z = tw - (yy > hd - 1.5) - (yy > hd - 4 and tw > 2) - (v > life * .7 and tw > 1)
                if z > 0 and 0 <= yy < h:
                    s._span(a, yy, int(round(c - z / 2.)), int(round(c - z / 2.)) + z, 6 if v < life * .62 and yy < hd - 2 else 5)
        for i, x in enumerate(X):
            for k in range(-T[i], 1):
                if 0 <= base[i] + k < h:
                    a[base[i] + k, x] = 5 if k == 0 and h2(x // 2, 3, sd) > .4 or k > -2 and T[i] > 3 and h2(x // 3, t // 3, sd + 2) > .66 else 6
        for c, hw, hg, p in B[:big]:                                               # a leap throws some drops
            u = (t / s.N + p) % 1
            for i in range(5):
                v = (u - .08) / .30
                if 0 < v < 1:
                    xx, yy = int(round(c + (i - 2) * hw * .45 * (.5 + v))), int(round(base[min(w - 1, max(0, int(c - x0)))] - hg - 9 * (.6 + .4 * h2(i, sd, 3)) * 4 * v * (1 - v) * .55))
                    if 0 <= yy < h and 0 <= xx < a.shape[1]:
                        a[yy, xx] = 6


def puff(a, cx, cy, r, X, Y, flat=.86, tones=(6, 5, 4), sd=0, wide=1.):
    """a billow of foam: a body with knobs of different size on it, each white in the light with a thin shade below on the right. flat, wide: how far it has sunk"""
    def ball(x, y, q, rim):
        d = lambda o: np.hypot((X - x + o) / wide, (Y - y + o * .8) / flat)
        if rim:
            a[d(0) < q] = tones[2]
        a[d(max(.7, q * .10) if rim else 0) < q - (0 if rim else .2)] = tones[1]
        a[d(max(1., q * .20) if rim else max(1., q * .22)) < q] = tones[0]
    K = []
    if r > 4.5:
        n = 3 if r < 7 else 5 if r < 11 else 7
        for i in range(n):                                                                      # they sit on the upper side, the back ones first
            e = -np.pi * (i + .15 + .7 * h2(i, sd, 1)) / n + .25
            K.append((np.sin(e) * (.50 + .22 * h2(i, sd, 3)), np.cos(e) * .68, .30 + .24 * h2(i, sd, 2)))
        for i in range(n // 2):
            K.append((.05 + .35 * h2(i, sd, 7), (h2(i, sd, 8) - .5) * 1.1, .24 + .22 * h2(i, sd, 9)))
    ball(cx, cy + (.12 * r if K else 0), r * (.80 if K else 1), True)                          # knobs make the outline, not the body
    for ky, kx, kr in sorted(K):
        ball(cx + kx * r * wide, cy + ky * r * flat, r * kr, ky < -.2 and abs(kx) > .45 and kx > 0)


def billow(a, cx, cy, r, X, Y, tones=(WHITE, PALE, AQUA)):
    """one round billow of a small fall, in the light from the upper left"""
    for k, (o, q) in enumerate(((0, 1.), (.16, .97), (.46, .92))):
        a[np.hypot(X - cx + o * r, (Y - cy + o * r) / .92) < r * q - .1] = tones[2 - k]


def patch(a, cx, cy, rx, ry, X, Y, sd=0, open_=0., tones=(WHITE, PALE, AQUA)):
    """foam that has sunk: it lies flat on the water, holes open in it and in the end only pieces of its rim are left. open_ 0..1"""
    d = np.hypot((X - cx) / rx, (Y - cy) / ry) + .22 * (noise(X / 6., Y / 3., sd) - .5)
    k = d < 1
    hole = np.zeros(a.shape, bool)
    for i in range(4):
        e, q = 2 * np.pi * (i + .7 * h2(i, sd, 4)) / 4, .42 * (.6 + .5 * h2(i, sd, 5))
        z = (.16 + .30 * open_) * (.7 + .6 * h2(i, sd, 6))
        hole |= np.hypot((X - cx) / rx - np.cos(e) * q, (Y - cy) / ry - np.sin(e) * q) < z
    k &= ~(hole & (open_ > .08))
    k &= h2(np.floor((X + (Y % 4 // 2) * 2) / 4.), np.floor(Y / 2.), sd) > (open_ - .5) * 1.9
    a[k] = tones[0] if open_ < .45 else tones[1]
    a[k & (d > .78)] = tones[1] if open_ < .75 else tones[2]


def foot(m, line, N=24, seed=4, r=(3., 13.), out=30., drops=26, up=24., mist=True, run=(0, 0), bank=0.):
    """where a fall strikes the water. Foam in three sizes: a few large billows that shoot up, burst into drops and sink flat, middle ones between them, small ones in
    front; what has sunk drifts away and opens. A thin line of mist stands behind.  m: where it may be drawn, line: [(x, y), ...] along the foot, r: smallest and largest, run: which way the sunk foam is carried,
    bank: size of the billows that never leave the line (small falls), 0 for none"""
    h, w = m.shape
    rng = np.random.RandomState(seed)
    L = np.array(line, float)
    ln = np.r_[0, np.cumsum(np.hypot(*(L[1:] - L[:-1]).T))]
    at = lambda q: (np.interp(q * ln[-1], ln, L[:, 0]), np.interp(q * ln[-1], ln, L[:, 1]))
    R, P, S, M = r[1], [], [], []
    for size, step, rr, rise in ((2, R * 2.1, (.80, 1.), (.55, 1.05)), (1, R * .62, (.42, .66), (.15, .60)), (0, max(3., R * .30), (.20, .36), (0, .16))):
        n = max(2, int(round(ln[-1] / step)))
        for i in range(n):
            q = (i + rng.uniform(.08, .92)) / n
            x, y = at(q)
            b = np.sin(np.pi * np.clip(q, .04, .96)) ** .5                                          # lower at both ends
            P.append(dict(x=x, y=y + (2 - size) * rng.uniform(1., 5.), r=max(r[0] * .55, R * rng.uniform(*rr) * (.55 + .45 * b)), up=R * rng.uniform(*rise) * b, p=(i * .5 + rng.uniform(0, .35)) % 1 if size == 2 else rng.rand(),
                          dx=(q - .5) * out * rng.uniform(.7, 1.3) + run[0], dy=rng.uniform(3, 9) * min(1., R / 9.) + 2 * (2 - size) * min(1., R / 9.) + run[1], s=size, sd=len(P) + seed))
    B = []
    if bank:
        n = max(2, int(round(ln[-1] / (bank * 1.3))))
        B = [(*at((i + rng.uniform(.35, .65)) / n), bank * (1.12 if i % 3 == 0 else .92 if i % 3 == 1 else .74) * rng.uniform(.92, 1.08), i * .37 % 1, i) for i in range(n)]
    for d in P:
        if d['s'] == 2:                                                                          # each large one throws its own drops
            for i in range(9):
                e = rng.uniform(-1, 1)
                S.append((d['x'] + e * d['r'] * .6, d['y'] - d['up'] - d['r'] * .7, e * 17 + d['dx'] * .3, rng.uniform(.4, 1.) * up * .8, (d['p'] - .26 - .05 * rng.rand()) % 1, rng.uniform(.26, .42), 2 if rng.rand() < .3 else 1))
    for i in range(drops):
        x, y = at(rng.beta(1.5, 1.5))
        S.append((x, y - 3, rng.uniform(-16, 16), rng.uniform(.25, .8) * up, rng.rand(), rng.uniform(.22, .40), 1))
    if mist:                                                                                     # spray: narrow fingers side by side, each of its own height
        x = L[0, 0] - 5
        while x < L[-1, 0] + 5:
            n = int(rng.choice([1, 2, 2, 3, 3, 4]))
            M.append((int(x), n, np.interp(x, L[:, 0], L[:, 1]), min(1., max(0., min(x - L[0, 0], L[-1, 0] - x) + 6) / 30.) ** .6, rng.uniform(.30, 1.) ** 1.3, rng.rand(), rng.rand()))
            x += n
    V = [(at(rng.uniform(.04, .96)), rng.randint(5, 17), rng.uniform(.9, 1.6), rng.rand(), rng.uniform(-5, 5)) for _ in range(int(ln[-1] / 11) if mist else 0)]
    Y, X = np.mgrid[0:h, 0:w]
    F = []
    for t in range(N):
        a = np.zeros((h, w), np.uint8)
        for x, n, y, end, tall_, p, c in M:                                                       # below they are one pale bank, above the strands of the fall run between them
            u = 2 * np.pi * ((t // 2 * 2) / N + p)
            top, low = y - end * R * (.30 + 1.05 * tall_) * (1 + .20 * np.sin(u)), y - end * R * (.42 + .10 * np.sin(u + x / 9.))
            for i in range(max(0, x), min(w, x + n)):
                e = 0 if n < 3 or 0 < i - x < n - 1 else 1 + int(3 * c)                              # a wide one has a round head
                if top < low or c < .8:
                    a[max(0, int(min(top, low)) + e):min(h, int(y + 3 * end)), i] = PALE
                if c > .86 and top < low:
                    a[max(0, int(top) + e):max(0, int(low)), i] = WHITE
        for (x, y), l, up, p, dx in V:                                                               # wisps that come off it
            u = (t / N + p) % 1
            g, c, yy = np.sin(np.pi * u) ** .6, x + dx * u, int(y - R * up - 6 * u)
            xs = np.arange(max(0, int(c - l * g / 2)), min(w, int(c + l * g / 2)))
            if 0 <= yy < h and len(xs) > 2:
                a[yy, xs[h2(xs // 3, yy, l) > max(0, u - .45) * 1.4]] = PALE
                if g > .8 and l > 10:
                    a[min(h - 1, yy + 1), xs[2:-3]] = PALE
        flat, tall = [], [(y + (i % 2) * 1.5 - .16 * q * np.sin(2 * np.pi * (t // 2 * 2 / N + p)), x, q * (.88 + .14 * np.sin(2 * np.pi * (t // 2 * 2 / N + p))), .9, 1., -1, 1) for x, y, q, p, i in B]
        for d in P:
            u = (t / N + d['p']) % 1
            if d['s'] == 0:
                g = np.sin(np.pi * min(1, u / .9)) ** .5 if u < .9 else 0
                if d['r'] * g > .9:
                    tall.append((d['y'] + d['dy'] * u * .6, d['x'] + d['dx'] * u * .8, d['r'] * g, .8, 1., d['sd'], 0))
                continue
            if u < .16:
                g, z, f, wd = .45 + .55 * (u / .16) ** .7, u / .16 * .8, .95, .92
            elif u < .32:
                g, z, f, wd = 1., .8 + .2 * np.sin((u - .16) / .16 * np.pi / 2), .92, 1.
            elif u < .60:
                k = (u - .32) / .28
                g, z, f, wd = 1 - .16 * k, (1 - k) ** 1.3, .92 - .44 * k, 1 + .38 * k
            else:
                k = (u - .60) / .40
                flat.append((d['x'] + d['dx'] * (.5 + 1.1 * k), d['y'] + d['dy'] * (.4 + 1.3 * k) + 2, d['r'] * (1.15 + .35 * k), d['r'] * (.44 + .10 * k), d['sd'], k))
                continue
            tall.append((d['y'] - d['up'] * z + d['dy'] * .4 * max(0, u - .32) / .28, d['x'] + d['dx'] * .5 * max(0, u - .32) / .28, d['r'] * g, f, wd, d['sd'], d['s']))
        for x, y, rx, ry, sd, k in sorted(flat, key=lambda q: -q[5]):
            patch(a, x, y, rx, ry, X, Y, sd, k)
        for y, x, q, f, wd, sd, sz in sorted(tall, key=lambda q: q[0] + q[2] * .5):
            if sd < 0:
                billow(a, x, y, q, X, Y)
            else:
                puff(a, x, y, q, X, Y, f, (WHITE, PALE, AQUA) if sz else (WHITE, PALE, PALE), sd, wd)
        a[~m] = 0
        for x, y, vx, hgt, p, life, big in S:
            u = ((t / N + p) % 1) / life
            if u < 1:
                xx, yy = int(round(x + vx * u)), int(round(y - 4 * hgt * u * (1 - u) + 10 * u * u))
                for j, i in ((0, 0), (0, 1), (1, 0), (1, 1)) if big == 2 and u < .55 else ((0, 0),) if u > .5 else ((0, 0), (1, 0)):
                    if 0 <= yy + j < h and 0 <= xx + i < w and m[yy + j, xx + i]:
                        a[yy + j, xx + i] = WHITE if u < .75 else PALE
        F.append(a)
    return F


# ------------------------------------------------------------------ running water and still pictures in it
def lean(a, k=2, left=0):
    """a flat picture put on a wall that runs along the ground: every k columns one pixel lower (k < 0: higher). left: where the steps begin"""
    H, W = a.shape
    d = (np.arange(W) + left) // abs(k)
    d = d if k > 0 else d.max() - d
    o = np.zeros((H + int(d.max()), W), a.dtype)
    for x in range(W):
        o[d[x]:d[x] + H, x] = a[:, x]
    return o


def path(line, off, a, b):
    """whole pixels of the way from a to b along a line, off beside it"""
    L = np.array(line, float)
    d = L[1:] - L[:-1]
    n = np.hypot(*d.T)
    ln = np.r_[0, np.cumsum(n)]
    s = np.arange(max(0, a), min(b, ln[-1]), .5)
    if not len(s):
        return []
    i = np.clip(np.searchsorted(ln, s, 'right') - 1, 0, len(d) - 1)
    nx, ny = -d[i, 1] / n[i], d[i, 0] / n[i]
    nx, ny = ndi.uniform_filter1d(nx, 25, mode='nearest'), ndi.uniform_filter1d(ny, 25, mode='nearest')
    x, y = np.interp(s, ln, L[:, 0]) + nx * off, np.interp(s, ln, L[:, 1]) + ny * off
    out, last = [], None
    for q in zip(np.rint(x).astype(int).tolist(), np.rint(y).astype(int).tolist()):
        if q != last:
            if len(out) > 1 and abs(out[-2][0] - q[0]) < 2 and abs(out[-2][1] - q[1]) < 2:            # no doubled corners
                out.pop()
            out.append(q)
            last = q
    return out


def flow(m, line, wide, N=12, step=4, seed=9, every=6.5, l=(12, 38), dark=.28):
    """strokes that run with a stream, thin at both ends and bright in the middle. wide: how far they lie from its middle line"""
    h, w = m.shape
    rng = np.random.RandomState(seed)
    ln = np.hypot(*(np.array(line[1:], float) - np.array(line[:-1], float)).T).sum()
    P = N * step
    S = []
    o = -wide
    while o < wide:
        S.append((o + rng.uniform(-1.2, 1.2), rng.uniform(0, P), min(P - 8, rng.uniform(*l)), rng.rand() < dark, rng.uniform(.10, .34)))
        o += every * rng.uniform(.6, 1.4)
    F = []
    for t in range(N):
        a = np.zeros((h, w), np.uint8)
        for off, s0, L, dk, core in S:
            for k in range(-1, int(ln / P) + 2):
                s = s0 + t * step + k * P
                q = path(line, off, s, s + L)
                n = len(q)
                for i, (x, y) in enumerate(q):
                    if 0 <= y < h and 0 <= x < w and m[y, x]:
                        e = abs((s + (i + .5) / n * L - s) / L - .55)
                        a[y, x] = DARK if dk else BRIGHT if e < core * .5 else MID if e < core * 1.25 else LIGHT
        F.append(a)
    return F


def reflect(m, land, lum, solid, N=4, seed=8, deep=30, dark=.40, light=.62):
    """broken upright pictures of what stands at the water: whole near the land, in level pieces further out.
    land: what touches the water, lum: how light the picture is there (0..1), solid: not water"""
    h, w = m.shape
    A = np.zeros((h, w), np.uint8)
    Z = np.ones((h, w), np.float32)
    for y, x in zip(*np.where(land[:-1] & m[1:])):
        n = 0
        while n < deep * 1.4 and y - n >= 0 and solid[y - n, x]:
            n += 1
        K = int(min(deep, n * .85))
        for k in range(2, K):
            yy = y + 1 + k
            if yy >= h or not m[yy, x]:
                break
            L = lum[y - k, x]
            A[yy, x], Z[yy, x] = (DIM if L < dark else WARM if L > light else 0), k / K
    A = merge(A, m, 14)                                                                      # calm shapes, no spots
    Y, X = np.mgrid[0:h, 0:w]
    F = []
    for t in range(N):
        sh = np.rint(1.6 * np.sin(Y * 1.9 + 2 * np.pi * t / N)).astype(int)
        X2 = np.clip(X - sh, 0, w - 1)
        a, z = A[Y, X2], Z[Y, X2]
        on = h2(np.floor((X2 + (Y // 2 * 5) % 13) / 11.), Y // 2, seed) > 1.25 * z - .15
        row = (Y % 4 != 3) | (z < .12)
        F.append(np.where((a > 0) & on & row & m & ((Y % 2 == 0) | (z < .55)), a, 0).astype(np.uint8))
    return F


def shine(w, h, seed=1, N=8, at=.5, run=6):
    """a light mirrored in the water: a broken upright column of level strokes that bends slowly, widest where the lamp itself would be seen (at: 0 the shore .. 1 its near end).
    WARM the light, DIM its edge, SOFT where it fades. w: how wide; a wide one is a patch of strokes, longer in its middle. run: how far the strokes swing"""
    rng = np.random.RandomState(seed)
    W, wide = w + 2 * run, w > 26
    F = [np.zeros((h, W), np.uint8) for _ in range(N)]
    y = rng.randint(0, 2)
    while y < h:
        u = y / max(1, h - 1)
        near = np.exp(-((u - at) / (.17 if u < at else .27)) ** 2)                               # 1 at the mirrored lamp
        fat = 2 if near > .5 and rng.rand() < (.35 if wide else .62) else 1
        cs = [W / 2.]
        if wide:
            cs, x = [], run + rng.uniform(0, 14)
            while x < W - run:
                cs.append(x)
                x += rng.uniform(11, 21) if near > .4 else rng.uniform(16, 44)
        for c in cs:
            side = max(.12, 1 - (abs(c - W / 2.) / (w / 2.)) ** 2) if wide else 1.
            n = near * (.35 + .65 * side)
            L = 2.4 + n * ((15 if wide else min(w, 23)) - 4) * rng.choice([.45, .75, 1., 1.3 if wide else 1.15])
            p, q, k = rng.uniform(0, 1), rng.uniform(0, 6.3), rng.randint(1, 3)
            off = rng.uniform(-1.6, 1.6)
            for t in range(N):
                a = 2 * np.pi * (t / N + p)
                if np.sin(a * k + q) * .5 + .5 > .30 + .85 * n:
                    continue
                l = max(2, L + 1.8 * np.sin(a))
                m = c + off + (.7 + 1.9 * u) * np.sin(2 * np.pi * t / N + y * .17 + c * .06)
                for j in range(min(fat, h - y)):
                    s = l - j * (2 + 2 * (p > .5))
                    x, e = max(0, int(round(m - s / 2. + j * (q > 3.1)))), int(round(m + s / 2. + j * (q > 3.1)))
                    r = F[t][y + j]
                    r[x:e] = np.maximum(r[x:e], 1 if n < .20 else 2)
                    d = max(1, int((e - x) * (.36 - .24 * n)))
                    if n > .30 and e - x - 2 * d > 0:
                        r[x + d:e - d] = 3
        y += fat + (1 if near > .62 else rng.choice([1, 2, 2, 3]))
    return [np.array([0, SOFT, DIM, WARM], np.uint8)[f] for f in F]
