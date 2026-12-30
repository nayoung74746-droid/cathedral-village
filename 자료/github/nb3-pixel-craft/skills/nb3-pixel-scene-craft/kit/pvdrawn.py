"""pvdrawn - small living things and water plants drawn by code. All of them return RGBA pictures for P.sprite(...) or for a track of live.py.

  reeds(w, h, rs)          blades and brown ears, foot in the middle of the lower edge
  lily(r, rs, bloom)       a leaf that lies on the water, seen at 2:1, now and then with a blossom: P.sprite(..., plane='G', code='G')
  heron()                  three pictures: it looks ahead, turns its head, bends down; the ground point is HERON
  bird(dirs, wings)        dirs directions (0 = to the right, clockwise) times three wing beats, for a track of the kind bird; body in the middle
  dragonfly(colour)        four pictures: three with beating wings, the last one at rest, for a track of the kind flutter
  lawn(w, h, seed)         a lawn that fills the whole frame: library/lawn.png, from which "wallcard.py lawn" sews the lawn of a scene.
                           Other greens or another seed: change them here, then  python3 pvdrawn.py library/lawn.png
"""
import numpy as np
from scipy import ndimage as ndi
from pvtiny import art, hx


def reeds(w, h, rs):
    a = np.zeros((h, w, 4), np.uint8)
    tone = [hx(c) for c in ('#24483f', '#3b6a48', '#5b8c4c', '#8fb35c')]
    for k in range(int(w * 1.1)):
        x, top, bend = rs.uniform(1, w - 2), int(h * rs.choice([.12, .2, .32, .45, .6])), rs.uniform(-3, 3)
        c = tone[int(rs.choice([0, 1, 1, 2, 2, 3]))]
        ear = top < h * .3 and rs.rand() < .5
        for y in range(top, h):
            t = 1 - (y - top) / max(1, h - top)
            q = int(np.clip(round(x + bend * t * t), 0, w - 1))
            a[y, q] = (*(hx('#7a4a2e') if ear and top + 2 <= y < top + 7 else c), 255)
            if ear and top + 2 <= y < top + 7 and q + 1 < w:
                a[y, q + 1] = (*hx('#5a3226'), 255)
    return a


def lily(r, rs, bloom=False):
    n = int(r)
    y, x = np.mgrid[-n:n + 1, -2 * n:2 * n + 1]
    q, ang = np.hypot(x / 2, y) / (n + .4), np.arctan2(y, x / 2)
    cut = rs.uniform(-3, 3)
    leaf = (q <= 1) & (np.abs(np.angle(np.exp(1j * (ang - cut)))) > .30 * (q > .25))
    a = np.zeros(q.shape + (4,), np.uint8)
    a[leaf] = (*hx('#5d9a52'), 255)
    a[leaf & (x / 2 + y < -.25 * n)] = (*hx('#86bb62'), 255)
    a[leaf & (q > .74) & (x / 2 + y > .1 * n)] = (*hx('#34704e'), 255)
    if bloom:
        b = art(['..p..', '.pwp.', 'pwywp', '.sps.'], {'p': '#f7b7cb', 'w': '#fff0ee', 'y': '#f6cf62', 's': '#c9789a'})
        c = np.s_[n - 3:n + 1, 2 * n - 3:2 * n + 2]
        if a[c].shape == b.shape:
            a[c] = np.where(b[..., 3:] > 0, b, a[c])
    return a


INKS = {'k': '#2b3048', 'b': '#8197b1', 'l': '#aebfd0', 'w': '#f3f1e8', 's': '#cfd3d6', 'd': '#4d5f7d', 'y': '#eeb552', 'o': '#b8742f', 'g': '#8b7a58', 'n': '#5f5340'}
HEAD = ['...kkkk.....', '..kwwwwkk...', 'kkkwwkwyyyyk', '.kkwwwwoooo.', '...kwwkk....']
NECK = ['...kwwk.....', '..kwwk......', '.kwwk.......', '.kwsk.......', '.kwwk.......', '..kwwk......', '...kwwk.....', '...kwswk....']
BODY = ['......kkkkkkkkwswk....', '....kkbbbbbbllwwwk....', '..kkbbdbbbbbblllwk....', '.kbbdddbbbbbbbllwk....', 'kbddddddbbbbblllk.....', 'kdkkddddddbbbllk......', 'kk..kkddddddbbk.......', '......kkkddddk........', '.........kkkk.........']
LEGS = ['.........n..g.........'] * 4 + ['.........nn.gg........'] + ['.........n..g.........'] * 5 + ['........nnn.ggg.......']
HERON = (11, 32)


def heron():
    pad = lambda rows, x, w=24: [('.' * x + r).ljust(w, '.') for r in rows]
    top = pad(HEAD, 10) + pad(NECK, 10)
    stand = top + pad(BODY, 0) + pad(LEGS, 0)
    back = pad([r[::-1] for r in HEAD], 8) + pad(NECK, 10) + pad(BODY, 0) + pad(LEGS, 0)
    low = pad(['', '', '', '', '', '', '', '', ''], 0) + pad(['...........kkk'], 5) + pad(['.........kkwwwkk'], 5) + pad(['........kwwwwwwwk'], 5) + pad(['.......kwwskkkwwwk'], 5)
    b, l = pad(BODY, 0), pad(LEGS, 0)
    over = lambda r, s, x: r[:x] + s + r[x + len(s):]
    b = [over(b[0], 'kwwwk', 18), over(b[1], 'kwkwwk', 17), over(b[2], 'kwwwyk', 17), over(b[3], 'kwwyyk', 17), over(b[4], '.kkyok', 17), over(b[5], 'kyok', 19), over(b[6], 'kok', 20), over(b[7], 'k', 21), b[8]]
    return [art(q, INKS) for q in (stand, back, low + b + l)]


def bird(dirs=16, wings=3, light='#fbf8f0', shade='#c3c9d8', tip='#59627e'):
    out, n = [], 15
    for d in range(dirs):
        a = 2 * np.pi * d / dirs
        f, s = np.array([np.cos(a), np.sin(a)]), np.array([-np.sin(a), np.cos(a) * .5])      # its way on the screen; the wing across it, flat on the 2:1 ground
        s = s / max(.35, np.hypot(*s))
        for w in range(wings):
            o = np.zeros((n, n, 4), np.uint8)
            up = (-3.2, -.6, 2.2)[w % 3]
            for side in (-1, 1):
                for t in np.linspace(0, 1, 14):
                    p = side * s * 5.6 * t - f * 1.5 * t * t + np.array([0, up * t ** 1.3])
                    x, y = int(round(n // 2 + p[0])), int(round(n // 2 + p[1]))
                    if 0 <= x < n and 0 <= y < n:
                        o[y, x] = (*hx(tip if t > .84 else light if (side * s[0] < 0) != (up > 0) else shade), 255)
            for t in np.linspace(-2.2, 2.2, 10):
                x, y = int(round(n // 2 + f[0] * t)), int(round(n // 2 + f[1] * t))
                o[y, x] = (*hx('#e9a24a' if t > 2 else light), 255)
                if t < 1.5 and y + 1 < n and not o[y + 1, x, 3]:
                    o[y + 1, x] = (*hx(shade), 255)
            out.append(o)
    return out


def dragonfly(colour='#3f9bb0'):
    P = {'b': colour, 'k': '#26304a', 'w': ('#eaf6f4', 200), 'v': ('#bcd9dc', 150)}
    return [art(r, P) for r in (['w...w..', '.w.w...', 'bbbbbbk', '.......'], ['.......', 'ww.ww..', 'bbbbbbk', '.......'], ['.......', '.......', 'bbbbbbk', '.v.v...'], ['.......', 'vv.vv..', 'bbbbbbk', '.......'])]


GRASS = [hx(c) for c in ('#4f8046', '#70a04e', '#7da954', '#90b958', '#b7d46c')]      # deep blade, shade, base, light, tip


def lawn(w=512, h=288, seed=5):
    """broad quiet patches with grassy edges, a few tufts, hardly a flower: a floor for people, not a carpet that asks to be looked at"""
    rs = np.random.RandomState(seed)
    y, x = np.mgrid[0:h, 0:w]
    soft = lambda s, k: ndi.gaussian_filter(np.random.RandomState(seed + k).randn(h, w), (s * .5, s), mode='wrap') * s * 2.4      # twice as wide as high: the ground lies at 2:1
    f = soft(26, 1) + .45 * soft(9, 2)
    L = np.full((h, w), 2)
    L[f > .62], L[f < -.62] = 3, 1
    edge = ndi.binary_dilation(L != ndi.minimum_filter(L, 3), iterations=1)
    for v, u in zip(*np.where(edge & (rs.rand(h, w) < .16))):                     # blades across every border: no line stays
        n, t = rs.randint(2, 5), L[v, u]
        L[max(0, v - n):v + 1, u] = t
    for _ in range(w * h // 230):                                                 # single blades
        u, v, t = rs.randint(2, w - 2), rs.randint(6, h - 2), 0
        t = min(4, L[v, u] + 1) if rs.rand() < .62 else max(0, L[v, u] - 1)
        n = rs.randint(2, 4)
        L[v - n + 1:v + 1, u] = t
        if n > 2 and rs.rand() < .5:
            L[v - n, u + rs.choice([-1, 1])] = t
    for _ in range(w * h // 2300):                                                # tufts: five blades out of one foot
        u, v = rs.randint(5, w - 5), rs.randint(8, h - 3)
        for d, n in ((-3, 3), (-1, 5), (0, 4), (2, 5), (3, 3)):
            n = max(2, n - rs.randint(0, 2))
            for q in range(n):
                L[v - q, u + int(round(d * (.4 + .6 * q / n)))] = 4 if q == n - 1 else 1 if q else 0
    a = np.zeros((h, w, 4), np.uint8)
    a[..., 3] = 255
    for k, c in enumerate(GRASS):
        a[L == k, :3] = c
    return a


if __name__ == '__main__':
    import sys
    from PIL import Image
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    Image.fromarray(lawn()[..., :3]).save(sys.argv[1], optimize=True)
    print('saved', sys.argv[1])
