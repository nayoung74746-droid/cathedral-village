"""pvstamps - blossoms and leaves of a few pixels, drawn by code. pvbeds makes flower beds, meadows and shrubs of them.

  rose(colour, size, rs)   round blossom, 5 to 9 pixels      daisy(v, petal, shade, eye)   small star of petals, v = 0 to 2
  spike(h, w, rs)          lavender and other tall ears      hydrangea(size, rs)           ball of many small florets
  tuft(w, h, rs, kind)     leaves, kind 'rose' or 'lav'      strand(L, rs, w)              hanging twig with leaves and blossoms

rs is a numpy RandomState: another number gives another blossom of the same kind. Every function returns RGBA, light from the upper left.
"""
import numpy as np

# dark, half, own colour, light, brightest
TONES = dict(red=('#6f1a2c', '#a62638', '#d23c46', '#ec6a62', '#fba287'), crimson=('#5a1430', '#8c1c40', '#b92c52', '#dc5470', '#f48e98'),
             pink=('#8a3358', '#c15680', '#e582a2', '#f7aebf', '#ffd6da'), coral=('#8f3632', '#cc5a46', '#ee8262', '#fca985', '#ffd2b0'),
             blush=('#9a5a66', '#cf8a90', '#edb3ae', '#fad3c8', '#fff0e4'), cream=('#94714e', '#ceab7c', '#efd6a4', '#fbecc6', '#fffaea'),
             orange=('#8c4418', '#c86a20', '#ee9334', '#fcb95a', '#ffdf94'), yellow=('#8f6416', '#cc9624', '#f0c03c', '#fbdc6c', '#fff2ac'),
             violet=('#41306e', '#64499c', '#8a6bc6', '#b096e4', '#d8c6f8'), white=('#7d8296', '#b4bac8', '#e0e4ea', '#f6f7f6', '#ffffff'))
LEAF = ('#1c3a34', '#2b5640', '#3f7446', '#5f9449', '#8db658')
SAGE = ('#2c4648', '#456560', '#638672', '#86a686', '#aec79c')


def _hex(h):
    return [int(h[i:i + 2], 16) for i in (1, 3, 5)]


def _paint(level, tones):
    """whole numbers 1 to 5 become the five tones, 0 stays empty"""
    pal = np.array([[0, 0, 0, 0]] + [_hex(t) + [255] for t in tones], np.uint8)
    return pal[np.clip(level, 0, len(tones))]


def rose(colour, size, rs):
    """petals in two rings round a dark heart; the outline of the blossom is a little uneven"""
    n, R = int(size), size / 2
    y, x = np.mgrid[0:n, 0:n] + .5 - R
    r, a = np.hypot(x, y) / R, np.arctan2(y, x)
    turn, lobes = rs.uniform(0, 6.28), 4 if n < 7 else 5
    edge = 1.02 + .08 * np.cos(lobes * a + turn)
    light = -(x + 1.25 * y) / (R * 1.6)                                          # 1 on the upper left, -1 on the lower right
    outer, inner = np.cos(lobes * a + turn), np.cos(3 * a - turn * 1.7 + 4 * r)
    v = 3 + 1.25 * light + np.where(r > .62, .55 * outer, .75 * inner)
    v = np.where((r > .50) & (r < .66), v - .8, v)                               # the gap between the two rings
    v = np.where(r < .30, np.where(light > .1, 3.2, 1.2), v)
    return _paint(np.where(r <= edge, np.clip(np.rint(v), 1, 5), 0).astype(int), TONES[colour])


DAISY = (('.pp.', 'pees', 'pees', '.ss.'), ('.p.p.', 'ppeps', '.pes.', 'p.s.s'), ('p.p', '.e.', 's.s'))


def daisy(v, petal='#fbf6e4', shade='#d8d6c0', eye='#f0c04a'):
    """p petal, s petal in the shade, e the eye"""
    pal = dict(p=petal, s=shade, e=eye)
    rows = DAISY[v % 3]
    a = np.zeros((len(rows), max(map(len, rows)), 4), np.uint8)
    for j, r in enumerate(rows):
        for i, c in enumerate(r):
            if c in pal:
                a[j, i] = _hex(pal[c]) + [255]
    return a


def spike(h, w, rs):
    """an ear of small florets in pairs, thicker below its middle, on a thin stalk"""
    a = np.zeros((h, w, 4), np.uint8)
    pal, stalk = [_hex(t) for t in TONES['violet']], _hex(SAGE[1])
    bend, foot = rs.choice([-1, 0, 0, 1]), max(3, h // 3)
    for y in range(h):
        t = y / (h - 1)
        cx = w / 2 - .5 + bend * (1 - t) ** 2 * 1.3
        if y >= h - foot:
            a[y, int(round(cx))] = stalk + [255]
            continue
        half = (.35 + 1.5 * np.sin(np.pi * min(1, .12 + y / (h - foot)))) * (w / 6.5)
        if y % 3 == 2:                                                           # the florets sit in whorls: a narrow row between them
            half *= .6
        for x in range(w):
            if abs(x - cx) <= half:
                k = 2 + (1 if x < cx else 0) + (1 if y % 3 == 0 and x <= cx else 0) - (1 if y % 3 == 2 else 0) + rs.choice([0, 0, 0, 1])
                a[y, x] = pal[int(np.clip(k, 0, 4))] + [255]
    return a


def hydrangea(size, rs):
    """a ball of florets, each two or three pixels, blue on one side and rose on the other"""
    n, R = int(size), size / 2
    y, x = np.mgrid[0:n, 0:n] + .5 - R
    r = np.hypot(x, y) / R
    cool, warm = ('#3a4a8c', '#5a74bc', '#83a0dc', '#b0c8f2', '#dcebfb'), ('#5c4590', '#8465b4', '#ac90d6', '#d2bcee', '#f0e4fb')
    k = rs.uniform(-.6, 1.6)
    v = 3 - 1.1 * (x + 1.3 * y) / (R * 1.7) + rs.uniform(-.8, .8, (n // 2 + 1, n // 2 + 1)).repeat(2, 0).repeat(2, 1)[:n, :n]
    v = np.where(r <= 1.04, np.clip(np.rint(v), 1, 5), 0).astype(int)
    return np.where(((x + y) / R > k)[..., None], _paint(v, warm), _paint(v, cool))


def tuft(w, h, rs, kind='rose'):
    """rose: a low heap of pointed leaves; lav: thin upright blades"""
    v = np.zeros((h, w), int)
    if kind == 'lav':
        for _ in range(int(w * .9)):
            x, top, lean_, tone = rs.randint(0, w), rs.randint(0, max(1, h // 2)), rs.choice([-1, 0, 0, 1]), rs.choice([2, 3, 3, 4])
            for y in range(top, h):
                q = int(np.clip(x + (lean_ if y < (top + h) / 2 else 0), 0, w - 1))
                v[y, q] = max(v[y, q], min(tone, 1 + int((h - y) / h * 5)))
        return _paint(v, SAGE)
    for _ in range(int(w * h * .16)):                                            # leaves from the ground to the top, the upper ones lighter
        y = rs.randint(1, h)
        half = w / 2 * np.sqrt(max(.12, 1 - ((h - 1 - y) / h) ** 2))
        x = int(np.clip(rs.normal(w / 2, half * .55), w / 2 - half, w / 2 + half - 1))
        t = int(np.clip(1 + (1 - y / h) * 3.4 + rs.uniform(-.7, .9) - (x > w * .62), 1, 5))
        for dy, dx, k in ((0, 0, 0), (0, 1, -1), (-1, 0, 1), (0, -1, 0), (1, 0, -1))[:rs.randint(3, 6)]:
            if 0 <= y + dy < h and 0 <= x + dx < w:
                v[y + dy, x + dx] = int(np.clip(t + k, 1, 5))
    return _paint(v, LEAF)


def strand(L, rs, w=5):
    """hangs from its upper end: leaves on both sides of a thin twig, now and then a blossom"""
    a, x = np.zeros((L, w, 4), np.uint8), w / 2 - .5
    flower = [_hex(t) for t in TONES[rs.choice(['pink', 'coral', 'cream', 'violet'])]]
    leaf = [_hex(t) for t in LEAF]
    for y in range(L):
        x = np.clip(x + rs.choice([-.5, 0, 0, .5]), 1, w - 2)
        q = int(round(x))
        a[y, q] = leaf[1] + [255]
        side = 1 if y % 4 < 2 else -1
        if y < L - 1 and rs.rand() < .8 and 0 <= q + side < w:
            a[y, q + side] = leaf[int(rs.choice([2, 3, 3, 4]))] + [255]
        if y > 2 and rs.rand() < .16:
            for dy, dx, k in ((0, 0, 3), (0, 1, 2), (1, 0, 2), (1, 1, 1)):
                if y + dy < L and 0 <= q + dx < w:
                    a[y + dy, q + dx] = flower[k] + [255]
    return a
