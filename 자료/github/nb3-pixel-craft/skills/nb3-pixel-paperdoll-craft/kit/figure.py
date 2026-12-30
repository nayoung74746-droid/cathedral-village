"""figure.py - the blank doll and a few clothes, made of round shapes by code. No image model, no 3D program.

  python3 figure.py body OUTDIR [--skin fair|tan|brown|dark]      body.png (8 x 7 cells of 64 x 64) and body.json (poses, hands, lift): the body that paper_doll.py dresses
  python3 figure.py wardrobe OUTDIR                               sample layers that fit it: face, hair, sweater, tee, trousers, skirt, shoes
  python3 figure.py things OUTDIR                                 a cup and a book for the hand
  python3 figure.py seated OUT.png                                the grey mannequin of the character skill, sitting, one row for each of the 8 directions

Proportions, walk and drawing method are those of the studio_64 mannequin of nb3-pixel-character-craft (tools/build_mannequin_library.py, MIT).
Units are pixels: x to the left of the body, y up, z forward. The ground is row 58, a seat of .46 m is row 45, the middle of the body is column 32.
"""
import argparse, json, math, os
import numpy as np
from PIL import Image

SIN, COS, FOOT, SEAT = .4472, .8944, 57.9, 14.7
INK = (46, 24, 36)
hx = lambda s: tuple(int(s[i:i + 2], 16) for i in (1, 3, 5))
NEAR4 = ((0, 1), (1, 0), (0, -1), (-1, 0))


def roll(q, d):
    """the picture moved by d = (rows, columns); what comes in from outside is empty"""
    o = np.zeros_like(q)
    h, w = q.shape
    (a, b), (c, e) = ((max(0, k), n + min(0, k)) for k, n in zip(d, (h, w)))
    o[a:b, c:e] = q[a - d[0]:b - d[0], c - d[1]:e - d[1]]
    return o


# four tones from shade to light, and the line where one part covers another
MAT = {k: [hx(c) for c in v.split()] for k, v in dict(
    skin='#a5624e #d08d6a #f0b991 #ffdcb8 #84463f', teal='#0f5a66 #14808a #22a7a6 #5fd6cb #0b4a58',
    mustard='#8d5b20 #c48a30 #ecbd55 #ffe08e #6b3f1c', cream='#a79285 #d3c3ac #f3e7d0 #fffaf0 #7d6660', brick='#7b2f35 #ab4540 #d5654f #f3967a #5a2230',
    denim='#27335d #3b4e84 #5876b0 #8aa7d6 #1d2447', plum='#4d2850 #743d6c #a05c8c #cf8fb2 #371b3e',
    leather='#4a2a28 #6f4032 #985c3f #c58a5b #351c22', auburn='#5a2a2a #84402f #b1613c #d98c55 #40202a', dark='#22222f #34364a #4d5470 #7580a0 #191826',
    left='#5e626b #5e626b #5e626b #5e626b #12121a', mid='#9ca0a6 #9ca0a6 #9ca0a6 #9ca0a6 #12121a', right='#d8dce3 #d8dce3 #d8dce3 #d8dce3 #12121a', ink='#2e1824 #2e1824 #2e1824 #2e1824 #2e1824', rose='#ec9a86 #ec9a86 #ec9a86 #ec9a86 #ec9a86').items()}
SKINS = dict(fair=MAT['skin'], tan=[hx(c) for c in '#8c5238 #b97a4e #dba36f #f4cb98 #6d3a30'.split()], brown=[hx(c) for c in '#5b3027 #804a35 #a86a48 #cf9468 #42211f'.split()], dark=[hx(c) for c in '#3a2023 #573229 #7a4a38 #a16b4e #2a161c'.split()])
NAMES = list(MAT)

A = dict(hip_y=20.8, hip_x=4.05, waist_y=26.1, chest_y=33.8, sh_y=36.4, sh_x=7.7, head_y=50.1, upper=7.45, fore=6.9, thigh=9.47, shin=8.76, ankle=3.1, toe=3.1)
WALK = dict(fwd=(.96, .44, -.08, -.66, -.96, -.54, .08, .66), lift=(0, 0, 0, .04, .14, .64, .88, .34), pitch=(12, 0, 0, -18, -26, -16, -6, 6))      # contact, down, passing, up, and the same with the other leg
ROWS = (('S', 0), ('SE', 45), ('E', 90), ('NE', 135), ('N', 180))


# ------------------------------------------------------------------ round shapes to pixels
class Raster:
    def __init__(s, n=64):
        s.n, s.z = n, np.full((n, n), -1e9)
        s.part, s.mat, s.tone = np.zeros((n, n), int), np.zeros((n, n), int), np.zeros((n, n))

    def ell(s, c, r, yaw, part, mat, bias=0., keep=None, dark=0.):
        """an ellipsoid. keep(x, y, z in units of its radii) -> which of its points exist; dark: shade added to its tone"""
        q, w = math.sin(yaw), math.cos(yaw)
        wx, wy, wz = c[2] * q + c[0] * w, c[1], c[2] * w - c[0] * q
        X, Y, D = s.n / 2 + wx, FOOT - wy * COS + wz * SIN, wz * COS + wy * SIN
        m = max(r) + 2
        x0, x1, y0, y1 = max(0, int(X - m)), min(s.n, int(X + m) + 1), max(0, int(Y - m)), min(s.n, int(Y + m) + 1)
        if x0 >= x1 or y0 >= y1:
            return
        v = np.array([-COS * q, SIN, COS * w])                                 # towards the viewer, in the axes of the body
        R = np.array(r, float)
        dx, dy = np.meshgrid(np.arange(x0, x1) + .5 - X, np.arange(y0, y1) + .5 - Y)
        ax, ay, az = dx, -dy * COS, dy * SIN
        o = np.stack([ax * w - az * q, ay, ax * q + az * w], -1)
        a, b, e = ((v / R) ** 2).sum(), 2 * (o * v / R ** 2).sum(-1), ((o / R) ** 2).sum(-1) - 1
        d = b * b - 4 * a * e
        t = (-b + np.sqrt(np.maximum(d, 0))) / (2 * a)
        p = (o + t[..., None] * v) / R
        hit = d >= 0
        if keep is not None:
            hit &= keep(p[..., 0], p[..., 1], p[..., 2])
        g = np.s_[y0:y1, x0:x1]
        z = D + t + bias
        hit &= z > s.z[g]
        n = p / R
        n /= np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9
        nx, nz = n[..., 2] * q + n[..., 0] * w, n[..., 2] * w - n[..., 0] * q
        light = -.52 * nx + .62 * (n[..., 1] * COS - nz * SIN) + .58 * (nz * COS + n[..., 1] * SIN) - dark      # from the upper left, a little from the front
        s.z[g][hit], s.part[g][hit], s.tone[g][hit] = z[hit], part, light[hit]
        s.mat[g][hit] = NAMES.index(mat) if isinstance(mat, str) else np.where(mat[1](p[..., 0], p[..., 1], p[..., 2]), NAMES.index(mat[2]), NAMES.index(mat[0]))[hit]

    def cap(s, a, b, ra, rb, yaw, part, mat, bias=0., n=14, **k):
        for i in range(n + 1):
            u = i / n
            s.ell([a[j] + (b[j] - a[j]) * u for j in range(3)], [ra + (rb - ra) * u] * 3, yaw, part, mat, bias, **k)

    def draw(s, seams=False, pal=MAT):
        on = s.part > 0
        lone = on & (sum(roll(on, d).astype(int) for d in NEAR4) <= 1)
        on = on & ~lone
        part = np.where(on, s.part, 0)
        ring = np.logical_or.reduce([roll(on, d) for d in NEAR4]) & ~on
        line = np.zeros_like(on)
        soft = lambda p: np.isin(p, (CHEST, WAIST, NECK))
        for d in NEAR4:
            q, z = roll(part, d), roll(s.z, d)
            other = on & (q > 0) & (q != part) & ~(soft(q) & soft(part))
            line |= other & (z > s.z + np.where((q == HEAD) & (d == (1, 0)), 1., 2.5))                    # a part that lies further back gets a dark edge
        if seams:                                                                                      # straight from the front and from behind arms and legs lie as near as the body
            arm, trunk = np.isin(part, (ARM, ARM + 1, ARM + 100, ARM + 101)), np.isin(part, (CHEST, WAIST, CHEST + 100))
            top = np.flatnonzero(trunk.any(1))[0] + 3 if trunk.any() else 0
            for d in ((0, 1), (0, -1)):
                line |= trunk & roll(arm, d) & ~line & ~roll(line, d) & (np.arange(s.n)[:, None] >= top)
                line |= np.isin(part, (LEG, LEG + 100)) & roll(np.isin(part, (LEG + 1, LEG + 101)), d) & ~line & ~roll(line, d)
        lv = np.digitize(s.tone, (-.12, .34, .84))
        for _ in range(2):                                                                             # no lone pixel of another tone
            c = np.stack([sum((roll(np.where(on & ~line, lv + 1, 0), (i, j)) == k + 1) & (roll(part, (i, j)) == part) for i in (-1, 0, 1) for j in (-1, 0, 1)) for k in range(4)])
            lv = np.where(c[lv, np.arange(s.n)[:, None], np.arange(s.n)] < 3, c.argmax(0), lv)
        C = np.array([pal[k] for k in NAMES], np.uint8)
        o = np.zeros((s.n, s.n, 4), np.uint8)
        o[on, :3] = C[s.mat[on], lv[on]]
        o[line, :3] = C[s.mat[line], 4]
        o[ring, :3] = INK
        o[on | ring, 3] = 255
        return o, part, ring


HEAD, NECK, CHEST, WAIST, ARM, LEG = 1, 2, 3, 4, 5, 7                   # + 100: the same part of a garment


# ------------------------------------------------------------------ joints
def turn(p, c, deg):
    """leans forward by deg round the point c"""
    r = math.radians(deg)
    y, z = p[1] - c[1], p[2] - c[2]
    return (p[0], c[1] + y * math.cos(r) - z * math.sin(r), c[2] + y * math.sin(r) + z * math.cos(r))


def bend(a, b, l1, l2, pole):
    """the joint between a and b for two bones; it goes out towards pole"""
    a, b, pole = (np.array(q, float) for q in (a, b, pole))
    d = b - a
    n = np.linalg.norm(d) + 1e-9
    k = min(1., (l1 + l2) * .996 / n)
    b, n, u = a + d * k, n * k, d / n
    c = np.clip((l1 * l1 + n * n - l2 * l2) / (2 * l1 * n), -1, 1)
    e = pole - u * (pole @ u)
    e /= np.linalg.norm(e) + 1e-9
    return tuple(a + l1 * (u * c + e * math.sqrt(1 - c * c))), tuple(b)


def joints(hip=(0, A['hip_y'], 0), lean=0., nod=.45, feet=None, pitch=(0, 0), hands=None, swing=None, shin=A['shin'], wide=1.0, elbow=(.7, -.6, -.5)):
    """all points of a pose. feet and hands: (left, right), swing instead of hands: (angle of the upper arm, bend of the elbow) for each side"""
    dy = hip[1] - A['hip_y']
    up = lambda x, y, k=1.: turn((x + hip[0], y + dy, hip[2]), hip, lean * k)
    J = dict(hip=hip, waist=up(0, A['waist_y']), chest=up(0, A['chest_y']), neck=up(0, 41.2, .8), head=up(0, A['head_y'], nod if abs(lean) < 20 else .8), lean=lean, leg=[], arm=[])
    for i, s in enumerate((1, -1)):
        h = (hip[0] + s * A['hip_x'], hip[1], hip[2])
        f = feet[i] if feet else (s * (A['hip_x'] + .4), A['ankle'], 0)
        k, f = bend(h, f, A['thigh'], shin, (s * .12 * wide, .2, 1.))
        t = math.radians(pitch[i])
        J['leg'].append((h, k, f, (f[0], max(A['ankle'] - .35, f[1] - .35 + A['toe'] * math.sin(t)), f[2] + A['toe'] * math.cos(t))))
        sh = up(s * A['sh_x'], A['sh_y'])
        if hands:
            e, w = bend(sh, hands[i], A['upper'], A['fore'], (s * elbow[0], elbow[1], elbow[2]))
        else:
            a, b = (math.radians(q) for q in (swing or ((-5, 16), (5, 16)))[i])
            e = (sh[0] + s * .75, sh[1] - A['upper'] * math.cos(a), sh[2] + A['upper'] * math.sin(a))
            w = (e[0] + s * .15, e[1] - A['fore'] * math.cos(a + b), e[2] + A['fore'] * math.sin(a + b))
        J['arm'].append((sh, e, w))
    return J


def step(f, straight):
    """one of eight walking pictures. Head and chest stay where they are in all of them: clothes fit, and the lift of body.json moves them as one piece"""
    a = 2 * math.pi * f / 8
    k, l = (.62, .66) if straight else (1, 1)
    feet, pitch, swing = [], [], []
    for s, p in ((1, (f + 4) % 8), (-1, f % 8)):
        feet.append((s * A['hip_x'] * .74, A['ankle'] + 3.8 * l * WALK['lift'][p], 8.4 * k * WALK['fwd'][p]))
        pitch.append(WALK['pitch'][p])
        r = -math.cos(a + (math.pi if s > 0 else 0))
        swing.append((14.5 * (r if r >= 0 else r * .72) + 1, 16 + 22 * (.5 - .5 * math.cos(a + (math.pi if s > 0 else 0) - .35))))
    return joints(lean=3.2, feet=feet, pitch=pitch, swing=swing)


H = 17.4                                                                      # the hip of somebody who sits: a little above the seat
_sit = dict(hip=(0, H, 0), lean=-2, feet=((3.6, 4.9, 9.4), (-3.6, 4.9, 9.4)), shin=12.2)
lap = ((4.6, 20.6, 7.0), (-4.6, 20.6, 7.0))
POSES = dict(
    sit=dict(_sit, hands=lap), sip=dict(_sit, hands=((4.6, 20.6, 7.0), (-1.6, 40.6, 11.5))), read=dict(_sit, hands=((3.4, 28.5, 10.8), (-3.4, 28.5, 10.8))),
    nap=dict(_sit, lean=-12, nod=-.6, hands=((2.0, 21.5, 5.0), (-2.0, 21.5, 5.6)), feet=((3.6, 4.0, 12.6), (-3.6, 4.0, 12.6)), pitch=(24, 24)),
    lounge=dict(hip=(0, H - 1, 1.5), lean=-36, feet=((3.0, 17.4, 20.0), (-3.0, 17.4, 20.0)), pitch=(62, 62), hands=((7.6, 19, 5.0), (-7.6, 19, 5.0))),
    reach=dict(lean=7, hands=((9.5, 33.0, 13.8), (-8.6, 22.5, 1.5))), wave=dict(lean=0, hands=((13.5, 52.0, 2.5), (-8.8, 22, 1.5)), elbow=(1.2, -.4, -.2)),
    crouch=dict(hip=(0, 10.4, -3.5), lean=24, feet=((4.6, 3.1, 1.6), (-4.6, 3.1, 1.6)), wide=3, hands=((4.0, 13.5, 11.0), (-3.0, 12.0, 13.0))),
    work_back=dict(lean=6, hands=((4.4, 29, 13), (-4.4, 29, 13))), high_back=dict(lean=2, hands=((8.6, 22.5, 1.5), (-5.5, 55.5, 8.0)), elbow=(1., -.2, .3)),
    bend_back=dict(hip=(0, 20.2, -3.5), lean=42, hands=((4.4, 21, 19), (-4.4, 21, 19))), type_back=dict(_sit, hands=((4.2, 27, 13), (-4.2, 27, 13))), sit_back=dict(_sit, hands=lap),
    crouch_back=dict(hip=(0, 10.4, -3.5), lean=24, feet=((4.6, 3.1, 1.6), (-4.6, 3.1, 1.6)), wide=3, hands=((4.0, 13.5, 11.0), (-3.0, 12.0, 13.0))),
    think_back=dict(lean=2, hands=((2.0, 29.5, 8.5), (-2.4, 40.5, 11.0))), carry_back=dict(lean=-3, hands=((5.6, 27.5, 11.5), (-5.6, 27.5, 11.5))))
SEATED = ('sit', 'sip', 'read', 'nap', 'lounge', 'type_back', 'sit_back')
HAND = dict(wave=0, reach=0)                                                           # which hand holds a thing: the right one (1) unless named here


def cells():
    """row, column, joints, yaw, straight from the front or behind"""
    for r, (d, yaw) in enumerate(ROWS):
        for f in range(8):
            yield r, f, step(f, d in 'SN'), yaw, d in 'SN'
    for i, (n, p) in enumerate(POSES.items()):
        yield 5 + i // 8, i % 8, joints(**p), 45 if i < 8 else 135, False


# ------------------------------------------------------------------ the body and what one can put on it
def body(R, J, yaw, grey=False):
    y = math.radians(yaw)
    skin, top, side = ('mid', 'right', ('left', 'right')) if grey else ('skin', 'teal', ('skin', 'skin'))
    R.ell(J['chest'], (7.45, 6.7, 6.15), y, CHEST, top)
    R.ell(J['waist'], (7.1, 4.4, 5.95), y, WAIST, 'mid' if grey else top, .06)
    if not grey:
        R.ell(J['neck'], (3.0, 3.2, 3.0), y, NECK, skin, .02, dark=.25)
    R.ell(J['head'], (9.25, 8.95, 8.85), y, HEAD, skin, .45)
    for i, ((h, k, f, t), (sh, e, w)) in enumerate(zip(J['leg'], J['arm'])):
        mid = [h[j] + (k[j] - h[j]) * .62 for j in range(3)]
        R.cap(h, k, 3.9, 3.3, y, LEG + i, side[i])
        if not grey:
            R.cap(h, mid, 4.25, 3.9, y, LEG + i, 'teal', .1)
        R.cap(k, f, 3.3, 2.7, y, LEG + i, side[i])
        R.cap(f, t, 3.05, 2.7, y, LEG + i, side[i])
        R.cap(sh, e, 3.35, 2.75, y, ARM + i, side[i], .18)
        R.cap(e, w, 2.75, 2.9, y, ARM + i, side[i], .22)


part_of = lambda a, b, u: [a[j] + (b[j] - a[j]) * u for j in range(3)]


def sweater(R, J, y, m='mustard', rim='cream', sleeve=.80):
    band = (m, lambda a, b, c: b < -.52, rim) if rim else m
    R.ell(J['chest'], (8.2, 7.3, 6.9), y, CHEST + 100, m, .1)
    R.ell(J['waist'], (8.0, 5.4, 6.8), y, CHEST + 100, band, .16)
    R.ell(J['neck'], (4.2, 2.1, 4.2), y, CHEST + 100, rim or m, .2)
    for i, (sh, e, w) in enumerate(J['arm']):
        R.cap(sh, e, 4.0, 3.5, y, ARM + 100 + i, m, .3)
        if sleeve > 0:
            R.cap(e, part_of(e, w, sleeve), 3.5, 3.3, y, ARM + 100 + i, m, .34)
            R.ell(part_of(e, w, sleeve), (3.5, 3.5, 3.5), y, ARM + 100 + i, rim or m, .3, keep=lambda a, b, c: b < .1)


def tee(R, J, y):
    line = ('cream', lambda a, b, c: np.floor(b * 3.2 + 9) % 2 == 0, 'brick')
    R.ell(J['chest'], (8.1, 7.2, 6.8), y, CHEST + 100, line, .1)
    R.ell(J['waist'], (7.9, 5.2, 6.7), y, CHEST + 100, line, .16)
    for i, (sh, e, w) in enumerate(J['arm']):
        R.cap(sh, part_of(sh, e, .78), 4.1, 3.8, y, ARM + 100 + i, 'brick', .3)


def shoes(R, J, y, m='leather', high=.12):
    for i, (h, k, f, t) in enumerate(J['leg']):
        R.cap(part_of(f, k, high), f, 3.5, 3.4, y, LEG + 100 + i, m, .2)
        R.cap(f, t, 3.6, 3.3, y, LEG + 100 + i, m, .2)


def trousers(R, J, y, m='denim'):
    R.ell(part_of(J['hip'], J['waist'], .35), (7.9, 4.6, 6.7), y, WAIST + 100, m, .12)
    for i, (h, k, f, t) in enumerate(J['leg']):
        R.cap(h, k, 4.7, 4.1, y, LEG + 100 + i, m, .16)
        R.cap(k, part_of(k, f, .86), 4.1, 3.7, y, LEG + 100 + i, m, .16)


def skirt(R, J, y, m='plum', length=.92):
    a, b = J['hip'], part_of(J['leg'][0][1], J['leg'][1][1], .5)
    R.ell(part_of(J['hip'], J['waist'], .5), (7.6, 4.2, 6.5), y, WAIST + 100, m, .16)
    for i in range(9):
        u = i / 8
        R.ell(part_of(a, b, u * length), (7.6 + 2.6 * u, 4.4, 6.6 + 1.6 * u), y, WAIST + 100, m, .16)
    for h, k, *_ in J['leg']:
        R.cap(h, part_of(h, k, length), 4.6, 5.0, y, WAIST + 100, m, .1)


def hair_bob(R, J, y, m='auburn'):
    face = lambda a, b, c: ~((c > .30) & (b < .42 - .25 * np.abs(a)) & (np.abs(a) < .86))
    h = J['head']
    R.ell((h[0], h[1] + .7, h[2] - .5), (10.6, 10.0, 10.0), y, HEAD + 100, m, .6, keep=face)
    for s in (-1, 1):
        R.ell((h[0] + s * 8.6, h[1] - 4.2, h[2] - .8), (2.9, 5.6, 4.6), y, HEAD + 100, m, .7)
    R.ell((h[0], h[1] - 4.6, h[2] - 5.0), (8.8, 5.4, 5.2), y, HEAD + 100, m, .5)


def hair_short(R, J, y, m='dark'):
    h = J['head']
    R.ell((h[0], h[1] + .7, h[2] - .8), (10.1, 9.6, 9.6), y, HEAD + 100, m, .6, keep=lambda a, b, c: (b > .30 + .55 * np.maximum(c, 0) - .10 * np.sin(a * 9)) | ((c < -.05) & (b > -.55)))
    R.ell((h[0] + 2.4, h[1] + 6.0, h[2] + 3.2), (5.4, 2.9, 4.4), y, HEAD + 100, m, .7)


WARDROBE = dict(hair_bob=hair_bob, hair_short=hair_short, top_sweater=sweater, top_tee=tee, shoes_leather=shoes, bottom_trousers=trousers, bottom_skirt=skirt)
EYES = {0: ((-4, 1), (3, 1)), 45: ((1, 1), (6, 1)), 90: ((6, 1),)}      # from the middle of the head: two by three dark pixels each


def face(o, J, yaw):
    a = np.zeros_like(o)
    q, w = math.sin(math.radians(yaw)), math.cos(math.radians(yaw))
    h = J['head']
    X, Y = int(round(32 + h[2] * q + h[0] * w - .5)), int(round(FOOT - h[1] * COS + (h[2] * w - h[0] * q) * SIN - .5))
    for i, (dx, dy) in enumerate(EYES.get(yaw, ())):
        a[Y + dy:Y + dy + 3, X + dx:X + dx + 2] = (*INK, 255)
        a[Y + dy, X + dx + 1] = (255, 250, 240, 255)
        c = X + dx + (-2 if i == 0 and yaw != 90 else 2 if yaw == 0 else 1)
        a[Y + dy + 4, c:c + 2] = (*MAT['rose'][2], 255)
    a[o[..., 3] == 0] = 0
    return a


def sheet(f):
    o = np.zeros((448, 512, 4), np.uint8)
    for r, c, J, yaw, straight in cells():
        o[r * 64:r * 64 + 64, c * 64:c * 64 + 64] = f(J, yaw, straight)
    return o


def plain(J, yaw, straight):
    R = Raster()
    body(R, J, yaw)
    return R.draw(straight)[0]


def layer(put):
    """what one sees of a garment on the body, with its own dark edge; hands and arms before it stay free"""
    def f(J, yaw, straight):
        R = Raster()
        body(R, J, yaw)
        put(R, J, math.radians(yaw))
        o, part, ring = R.draw(straight)
        mine = part > 100
        edge = ring & np.logical_or.reduce([roll(mine, d) for d in NEAR4])
        o[~(mine | edge)] = 0
        return o
    return f


def spot(p, yaw):
    q, w = math.sin(math.radians(yaw)), math.cos(math.radians(yaw))
    return [int(math.floor(32 + p[2] * q + p[0] * w)), int(math.floor(FOOT - p[1] * COS + (p[2] * w - p[0] * q) * SIN))]


THINGS = dict(
    cup=(['.kkkkk..', 'kccccck.', 'kwwwwwkk', 'kwwwwwkk', 'kwwwwsk.', '.kwwsk..', '..kkk...'], dict(c='#6b3f2c', w='#fff3df', s='#d8c2a8')),
    book=(['.kkkkkkkkkkk.', 'kwwwwwkwwwwwk', 'kwllwwkwwllwk', 'kwwwwwkwwwwwk', 'kwllwwkwwllwk', 'kwwwwwkwwwwwk', 'krrrrrkrrrrrk', '.kkkkkkkkkkk.'], dict(w='#fff3df', l='#b9a68e', r='#ab4540')))


def write(a, path):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    Image.fromarray(a).save(path, optimize=True)
    print(path, '%d x %d' % (a.shape[1], a.shape[0]))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('what', choices=('body', 'wardrobe', 'things', 'seated')); ap.add_argument('out'); ap.add_argument('--skin', choices=list(SKINS), default='fair')
    a = ap.parse_args()
    if a.what == 'seated':
        o = np.zeros((512, 64, 4), np.uint8)
        for i in range(8):
            R = Raster()
            J = joints(**POSES['sit'])
            body(R, J, i * 45, grey=True)
            o[i * 64:i * 64 + 64] = R.draw(True)[0]
        return write(o, a.out)
    if a.what == 'things':
        for n, (rows, c) in THINGS.items():
            write(np.array([[(*INK, 255) if q == 'k' else (*hx(c[q]), 255) if q in c else (0, 0, 0, 0) for q in r] for r in rows], np.uint8), os.path.join(a.out, n + '.png'))
        return
    if a.what == 'wardrobe':
        for n, put in WARDROBE.items():
            write(sheet(layer(put)), os.path.join(a.out, n + '.png'))
        return write(sheet(lambda J, yaw, st: face(plain(J, yaw, st), J, yaw)), os.path.join(a.out, 'face_calm.png'))
    MAT['skin'] = SKINS[a.skin]
    write(sheet(plain), os.path.join(a.out, 'body.png'))
    poses = {}
    for i, (n, p) in enumerate(POSES.items()):
        J, yaw = joints(**p), 45 if i < 8 else 135
        poses[n] = dict(row=5 + i // 8, col=i % 8, root=[32, 45] if n in SEATED else [32, 58], hand=spot(J['arm'][HAND.get(n, 1)][2], yaw), behind=i > 7, seated=n in SEATED)
    poses['stand'] = dict(row=1, col=2, root=[32, 58], hand=None, behind=False, seated=False)
    json.dump(dict(cell=64, walk=[r for r, _ in ROWS], stand=2, split=46, lift=dict(all=[0, 0, 1, 1, 0, 0, 1, 1]), poses=poses), open(os.path.join(a.out, 'body.json'), 'w'), indent=1)


if __name__ == '__main__':
    main()
