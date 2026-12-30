"""pvsea - packs what moves on a water surface for page/water.js: pictures of marks (from pvwater) as level runs, and where and when they appear.

  S = Sea(tone, {look: shade}, {look: T})       tone: H x W, 0..7, -1 is dry land and is never touched; T: pvwater.tones(look)
  k = S.kinds([F, F, ...])                      a set of little pictures, each F a run of mark pictures
  S.sites(k, [(x, y, kind, offset, period), ...], every=1, go=(0, 0))
                                                each of them plays at its place: one run, then calm until its period is over; go: whole pixels it travels a picture
  S.loop(F, x0, y0, every=1, fast=0)            a run of large pictures that closes; fast: it plays so many times faster than the rest (falls)
  S.lamp(F, x0, y0, every=1)                    the same for light that lamps throw on the water: only a surface of lamps shows it, in the colours of S.lit = [(mark, '#rrggbb'), ...]
  S.swim(k, [(cx, cy, rx, ry, turn, phase, first), ...])      each goes round on an ellipse, turn in radians a second; its pictures: first + direction * tail + picture
  S.bits(), S.map()                             two pictures (PNG) that hold everything

The clock ticks FPS times a second; `every` holds a picture for so many ticks. Later things lie over earlier ones.
"""
import json, struct, zlib
import numpy as np
from scipy import ndimage as ndi
import pvwater as W

FPS = 6


def png(a):
    """bytes H x W x 3 as a PNG without filters: every browser unpacks it, nothing changes on the way"""
    h, w = a.shape[:2]
    raw = np.concatenate([np.zeros((h, 1), np.uint8), a.reshape(h, w * 3)], 1).tobytes()
    c = lambda t, d: struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    return b'\x89PNG\r\n\x1a\n' + c(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + c(b'IDAT', zlib.compress(raw, 9)) + c(b'IEND', b'')


class Sea:
    def __init__(s, tone, shade, T):
        s.tone, s.shade, s.looks, s.T = tone, shade, list(shade), T
        ys, xs = np.where(tone >= 0)
        s.x0, s.y0, s.x1, s.y1 = int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1
        s.run, s.n, s.sets, s.draw, s.at, s.lit = [], [], [], [], [], []

    def frame(s, a):
        """one picture of marks -> its number"""
        q = np.zeros((a.shape[0], a.shape[1] + 2), np.int16)
        q[:, 1:-1] = a
        ys, xs = np.where(q[:, 1:] != q[:, :-1])
        n, last = 0, 0
        for i in range(len(ys) - 1):
            y, x, v = int(ys[i]), int(xs[i]), int(q[ys[i], xs[i] + 1])
            if not v:
                continue
            e = int(xs[i + 1]) if ys[i + 1] == y else a.shape[1]
            while y - last > 255:
                s.run.append((255, 0, 0, 0))
                last += 255
                n += 1
            while x < e:
                l = min(255, e - x)
                s.run.append((y - last, x, l, v))
                x, last = x + l, y
                n += 1
        s.n.append(n)
        return len(s.n) - 1

    def kinds(s, K):
        s.sets.append([s._kind(F) for F in K])
        return len(s.sets) - 1

    def _kind(s, F):
        k = [s.frame(a) for a in F]
        return [k[0], len(F), F[0].shape[1] // 2, F[0].shape[0] // 2]

    def sites(s, k, P, every=1, go=(0, 0), back=0, change=1):
        """back: how far it may stand beside its place the next time; change: it comes back as another picture of its set"""
        P = sorted(P, key=lambda p: p[1])
        tall = max(q[3] for q in s.sets[k]) * 2 + 2
        s.draw.append(dict(k=k, a=len(s.at), n=len(P), every=every, go=go, back=back, change=change, tall=tall))
        s.at += [(p[0] - s.x0, p[1] - s.y0, p[2], p[3], p[4]) for p in P]

    def loop(s, F, x0=0, y0=0, every=1, fast=0):
        k = s._kind(F)
        w = np.maximum.reduce([a > 0 for a in F])
        ys, xs = np.where(w)
        s.draw.append(dict(f=k[0], n=k[1], x=x0 - s.x0, y=y0 - s.y0, every=every, fast=fast, b=[int(xs.min()) + x0 - s.x0, int(ys.min()) + y0 - s.y0, int(xs.max()) + 1 + x0 - s.x0, int(ys.max()) + 1 + y0 - s.y0]))

    def lamp(s, F, x0=0, y0=0, every=1):
        s.loop(F, x0, y0, every)
        s.draw[-1]['lit'] = 1

    def swim(s, k, P, every=1, dirs=16, tail=4):
        r = max(max(q[2], q[3]) for q in s.sets[k]) + 1
        s.draw.append(dict(k=k, swim=[[p[0] - s.x0, p[1] - s.y0] + [round(float(v), 4) for v in p[2:]] for p in P], every=every, dirs=dirs, tail=tail, r=r))

    def head(s):
        tab = {}
        for l in s.looks:
            t = np.zeros((17, 32, 3), np.uint8)
            t[1:, :s.T[l].shape[2]] = s.T[l].reshape(16, -1, 3)
            tab[l] = t[1:, :s.T[l].shape[2]].tobytes().hex()
        return dict(x=s.x0, y=s.y0, w=s.x1 - s.x0, h=s.y1 - s.y0, fps=FPS, looks=s.looks, marks=int(next(iter(s.T.values())).shape[2]), tab=tab, lit=[[m, c.lstrip('#')] for m, c in s.lit], sets=s.sets, draw=s.draw, runs=len(s.run), frames=len(s.n), at=len(s.at))

    def raw(s):
        j = json.dumps(s.head(), separators=(',', ':')).encode()
        r = np.array(s.run, np.int32).reshape(-1, 4)
        n, at = np.array(s.n, np.uint16), np.array(s.at, np.int16).reshape(-1, 5)
        two = lambda v: (v.astype(np.uint16) & 255).astype(np.uint8).tobytes() + (v.astype(np.uint16) >> 8).astype(np.uint8).tobytes()
        return struct.pack('<I', len(j)) + j + r[:, 0].astype(np.uint8).tobytes() + two(r[:, 1]) + r[:, 2].astype(np.uint8).tobytes() + r[:, 3].astype(np.uint8).tobytes() + two(n) + b''.join(two(at[:, i]) for i in range(5))

    def bits(s):
        b = s.raw()
        w = 768
        h = -(-len(b) // (w * 3))
        return png(np.frombuffer(b + b'\0' * (w * h * 3 - len(b)), np.uint8).reshape(h, w, 3))

    def bed(s):
        """H x W x 3: tone + 1 (0 is dry), one bit for the shade of every look, nothing"""
        q = np.s_[s.y0:s.y1, s.x0:s.x1]
        o = np.zeros((s.y1 - s.y0, s.x1 - s.x0, 3), np.uint8)
        o[..., 0] = np.maximum(s.tone[q] + 1, 0)
        for i, l in enumerate(s.looks):
            o[..., 1] |= (s.shade[l][q] & (s.tone[q] >= 0)).astype(np.uint8) << i
        return o

    def map(s):
        return png(s.bed())


class Surface:
    """what every place does with its water, whoever draws it. Needs s.sea (a Sea) and s.shore (distance to the land on the ground)"""

    def ripples(s, m, seed=5, G=6, go=(-.3, .25), **k):
        """the quiet pattern over the whole surface"""
        rng = np.random.RandomState(seed)
        L = [(x, y, c * G + rng.randint(G), rng.randint(0, 64), rng.randint(9, 14) * 4) for x, y, c in W.sprinkle(m, seed, **k)]
        s.sea.sites(s.sea.kinds([W.ripple(100 * c + i, c) for c in range(3) for i in range(G)]), L, every=4, go=go, back=3, change=G)
        return len(L)

    def crests(s, m, seed=7, G=6, go=(-.7, .5), quiet=3, **k):
        """the waves: broken lines that rise one after the other and travel towards the shore. One in `quiet` has no white in it: so the white ones count"""
        rng = np.random.RandomState(seed)
        L = [(x, y, c * G + rng.randint(G), o, p) for x, y, c, o, p in W.rows(m, s.shore, seed, **k)]
        s.sea.sites(s.sea.kinds([W.lone(200 + 10 * c + i, c, quiet=i % quiet == quiet - 1) for c in range(3) for i in range(G)]), L, go=go, back=4, change=G)
        return len(L)

    def wash(s, m, land, N=24, swell=(-.9, 1.8, 230.), **k):
        """foam lace along the land; the swell reaches one place after the other"""
        a, b, l = swell
        m = m & (s.sea.tone >= 0)
        ys, xs = np.where(m & ndi.binary_dilation(land, np.ones((3, 3))))
        g = int(max(k.get('r', (0, 12))[1], k.get('reach', 11)) * 1.5 + 16)
        y0, x0 = max(0, ys.min() - g), max(0, xs.min() - g)
        q = np.s_[y0:ys.max() + g, x0:xs.max() + g]
        s.sea.loop(W.lace(m[q], land[q], N=N, phase=lambda x, y: (((x + x0) * a + (y + y0) * b) / l) % 1, **k), int(x0), int(y0))

    def glints(s, m, n=120, seed=12, weight=None, period=(30, 90)):
        """small sparkles on water in the sun"""
        rng = np.random.RandomState(seed)
        ys, xs = np.where(ndi.binary_erosion(m, np.ones((5, 23))))
        w = np.ones(len(ys)) if weight is None else weight[ys, xs]
        used, L = np.zeros(m.shape, bool), []
        for i in rng.choice(len(ys), min(n, len(ys) // 40), replace=False, p=w / w.sum()):
            y, x = int(ys[i]), int(xs[i])
            if not used[max(0, y - 2):y + 3, max(0, x - 8):x + 9].any():
                used[y, x] = True
                L.append((x, y, int(rng.choice(4, p=[.30, .30, .22, .18])), int(rng.randint(0, 200)), int(rng.randint(*period))))
        s.sea.sites(s.sea.kinds(W.glints()), L, back=2)
        return len(L)
