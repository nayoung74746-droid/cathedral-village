"""pxsky - skies painted directly at native pixels: calm flat bands, puffy clouds in four tones, stepped halos."""
import numpy as np

LUM = np.array([.299, .587, .114])


def hexc(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], float)


def ramp(t, stops):
    t = np.asarray(t, float)
    out = np.zeros(t.shape + (3,))
    xs = [s[0] for s in stops]
    for c in range(3):
        out[..., c] = np.interp(t, xs, [hexc(s[1])[c] for s in stops])
    return out


def bands(W, h, stops, n=30, ease=1.0):
    """a gradient of n flat bands, narrower towards the horizon"""
    y = np.arange(h) / h
    k = np.floor(y ** ease * n) / (n - 1)
    return np.repeat(ramp(np.clip(k, 0, 1), stops)[:, None], W, 1)


def _bank(W, H, cx, base, w, r, q, k=1.0):
    """silhouette of one cloud bank: overlapping puffs on a level base"""
    y, x = np.mgrid[0:H, 0:W]
    m = np.zeros((H, W), bool)
    n = max(6, int(w / r * 1.9))
    for t in np.linspace(-1, 1, n) + q.uniform(-.06, .06, n):
        env = max(0.0, 1 - abs(t) ** 2.3) ** .8
        R = max(1.6, r * env * q.uniform(.50, 1.0) * k)
        px, py = cx + t * w / 2, base - R * q.uniform(.25, .75)
        m |= (x - px) ** 2 + ((y - py) * 1.12) ** 2 < R * R
    m |= (np.abs(x - cx) < w * .52) & (np.abs(y - base) < max(1, r * .10))
    m &= y <= base + 1
    for yy in range(H):                                       # no stray blocks at the ends of the base line
        on = np.flatnonzero(m[yy])
        if len(on):
            cut = np.split(on, np.flatnonzero(np.diff(on) > 1) + 1)
            for c in cut:
                if len(c) < 5:
                    m[yy, c] = False
            on = np.flatnonzero(m[yy])                         # and no narrow slits between two puffs
            for i in np.flatnonzero((np.diff(on) > 1) & (np.diff(on) < max(7, r * .42))):
                m[yy, on[i]:on[i + 1]] = True
    return m


def _calm(t, m, n):
    """no drips or crumbs: a run of one tone shorter than n pixels takes the tone beside it"""
    H, W = t.shape
    for y in range(H):
        for _ in range(3):
            cut = np.flatnonzero(np.diff(np.where(m[y], t[y], -1))) + 1
            e = np.concatenate([[0], cut, [W]])
            done = True
            for a, b in zip(e[:-1], e[1:]):
                if b - a >= n or not m[y, a] or t[y, a] == 3:
                    continue
                le = t[y, a - 1] if a > 0 and m[y, a - 1] else None
                ri = t[y, b] if b < W and m[y, b] else None
                k = le if ri is None else ri if le is None else max(le, ri)
                k = None if k is None else min(k, 2)
                if k is not None and k != t[y, a]:
                    t[y, a:b] = k
                    done = False
            if done:
                break
    return t


def cloud(img, cx, base, w, r, seed, pal, light=(.35, 1.0), wisps=1.0, layers=2):
    """a bank of cloud in four tones. pal: shade -> lit. light: where the light comes from (x right, y down)"""
    H0, W0, _ = img.shape
    q = np.random.default_rng(seed)
    x0, y0 = int(cx - w * .8), int(base - r * 2.6)
    W, H = int(w * 1.6), int(r * 2.6) + 8
    cols = np.stack([hexc(c) for c in pal])
    for l in range(layers):
        lw = w * (1 if l == 0 else .62)
        lx = w * .8 + (0 if l == 0 else q.uniform(-.14, .14) * w)
        m = _bank(W, H, lx, base - y0 + (0 if l == 0 else 1), lw, r * (1 if l == 0 else .66), q)
        t = np.zeros(m.shape, int)
        for lev, d in ((1, max(5, r * .62)), (2, max(3, r * .34)), (3, max(1.0, r * .10))):
            dx, dy = int(round(light[0] * d)), int(round(light[1] * d))
            far = np.zeros_like(m)
            ys, xs = slice(max(0, -dy), H - max(0, dy)), slice(max(0, -dx), W - max(0, dx))
            far[ys, xs] = m[slice(max(0, dy), H + min(0, dy)), slice(max(0, dx), W + min(0, dx))]
            t = np.where(m & ~far, lev, t)
        low = np.arange(H)[:, None] >= base - y0 - max(1, r * .12)
        t = np.where((t == 3) & ~low, 2 if l else 1, t)          # the brightest light only runs along the base
        if l == 0:
            t = np.where(t < 3, np.maximum(t - 1, 0), t)
        t = _calm(t, m, max(5, int(r * .5)))
        e = t == 3
        t = np.where(e & ~np.roll(e, 1, 1) & ~np.roll(e, -1, 1), 2, t)      # no upright ticks at the ends of the light line
        for yy in range(H):
            Y = y0 + yy
            if not 0 <= Y < H0:
                continue
            a, b = max(0, -x0), min(W, W0 - x0)
            if a >= b:
                continue
            seg = m[yy, a:b]
            img[Y, x0 + a:x0 + b][seg] = cols[t[yy, a:b]][seg]
    for _ in range(int(w / 30 * wisps)):                    # loose wisps carry the base line on
        wx, wl = cx + q.uniform(-.80, .80) * w, q.uniform(.05, .20) * w
        wy = int(base + q.integers(-2, 5))
        for d, sh in ((0, 1.0), (1, .6)):
            a, b = max(0, int(wx - wl / 2 * sh)), min(W0, int(wx + wl / 2 * sh))
            if 0 <= wy + d < H0 and a < b:
                img[wy + d, a:b] = cols[2 if d == 0 else 3]
    return img


def halo(img, cx, cy, rings, col):
    """stepped glow: rings = [(radius, strength)...] from the outside in"""
    H, W, _ = img.shape
    y, x = np.mgrid[0:H, 0:W]
    d = np.hypot(x - cx, y - cy)
    c = hexc(col)
    for r, k in rings:
        w = d < r
        img[w] = img[w] * (1 - k) + c * k
    return img


def _h(a, b, s):
    x = (np.asarray(a, np.int64) * 73856093) ^ (np.asarray(b, np.int64) * 19349663) ^ (int(s) * 83492791)
    x = (x ^ (x >> 13)) * 1274126177
    return ((x ^ (x >> 16)) & 0xffffff) / float(0x1000000)


def glow(img, cx, cy, R, k, col, steps=3, seed=1, w=11., soft=.62, power=1.35, flat=1.0):
    """light in the air without rings: a few weak steps whose edges break up into level dashes"""
    H, W, _ = img.shape
    y, x = np.mgrid[0:H, 0:W]
    f = np.clip(1 - np.hypot(x - cx, (y - cy) * flat) / R, 0, 1) ** power * steps
    r = y // 2
    wr = w * (.5 + _h(r, 7, seed))
    n = _h(r, np.floor(x / wr + 50 * _h(r, 3, seed)), seed + 1)
    lev = np.floor(f + (n - .5) * soft + .5 * (1 - soft))
    a = np.clip(lev / steps, 0, 1)[..., None] * k
    img[:] = img * (1 - a) + hexc(col) * a
    return img


def stars(img, n, y1, seed, col='#fff0dc', big=.14):
    H, W, _ = img.shape
    q = np.random.default_rng(seed)
    for _ in range(n):
        x, y = int(q.integers(1, W - 1)), int(q.random() ** 1.6 * y1) + 1
        k = (.35 + .6 * q.random()) * (1 - y / (y1 * 1.3))
        img[y, x] = img[y, x] * (1 - k) + hexc(col) * k
        if q.random() < big:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                img[y + dy, x + dx] = img[y + dy, x + dx] * (1 - k * .42) + hexc(col) * k * .42
    return img


def moon(img, cx, cy, r, bite=(10, -7), col='#fff2d0'):
    y, x = np.mgrid[0:img.shape[0], 0:img.shape[1]]
    m = (np.hypot(x - cx, y - cy) < r) & (np.hypot(x - cx - bite[0], y - cy - bite[1]) > r * .96)
    img[m] = hexc(col)
    return img


def fbm1(n, base, seed, octv=5):
    r = np.random.default_rng(seed)
    o, amp, tot = np.zeros(n), 1.0, 0.0
    for i in range(octv):
        g = r.random(max(3, int(n / base * 2 ** i)) + 4)
        o += amp * np.interp(np.linspace(0, len(g) - 2, n), np.arange(len(g)), g)
        tot += amp
        amp *= .5
    return o / tot
