"""furniture.py - a stool, chair, sofa, table, bed, counter and door made of boxes by code, from all 8 sides, each in two layers.

  python3 furniture.py OUTDIR [--size studio_64|chibi_32|cozy_48|heroic_128]      NAME_DIR_back.png, NAME_DIR_front.png and furniture.json

back = drawn before the person, front = drawn after the person. furniture.json holds the seats, the free spots before them and the ground they cover.
The pieces fit the body in kit/body (size studio_64) by construction: every measure comes from BODIES. Change a number in piece(), run it again.
Units are pixels as in figure.py: x to the left of whoever sits there, y up, z forward (where one looks). (0, 0, 0) is the ground under the hip.
"""
import argparse, functools, json, math, os, sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import figure as F

SIN, COS = .5, .8660254                                                   # a 2:1 floor, the camera of nb3-pixel-scene-craft
DIRS = ('S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW')
YAW = {d: i * 45 for i, d in enumerate(DIRS)}
# hip, shoulder (height, half width), top of the head, radius of an arm, length of the upper arm: the mannequins of nb3-pixel-character-craft
BODIES = dict(chibi_32=(7.2, 12.8, 3.9, 23.9, 1.55, 2.8), cozy_48=(10.7, 19.2, 5.2, 34.0, 2.15, 4.0), studio_64=(20.8, 36.4, 7.7, 59.05, 3.35, 7.45), heroic_128=(38.5, 61.5, 9.0, 89.5, 3.05, 12.6))


def sizes(name='studio_64'):
    """how high, wide and deep things have to be for a body, in units; on the screen a height is .866 times as long"""
    hip, sh, half, top, arm, upper = BODIES[name]
    seat = hip * F.SEAT / F.A['hip_y']                                     # as high as the knee
    elbow = seat + (F.H - F.SEAT) * hip / F.A['hip_y'] + sh - hip - upper      # of somebody who sits
    q = dict(seat=seat, table=elbow - 1.2 * arm / 3.35, counter=max(hip * 1.25, sh - upper), bed=seat * .9, door=top * 1.14, one=2 * (half + arm) + 4 * arm / 3.35, deep=seat * 1.12, bed_long=top * 1.12)
    q['spot'] = q['deep'] * .5 + seat * .75                                # from the hip of the sitter to where one stands before sitting down
    return {k: round(v, 1) for k, v in q.items()}


# ------------------------------------------------------------------ pieces: boxes (x0, x1, y0, y1, z0, z1, material)
def piece(name, q):
    s, t, w, d = q['seat'], q['seat'] / 14.7, q['one'], q['deep']
    b, f = -d * .55, d * .5                                                # back and front edge of a seat
    leg = 2 * t
    def legs(x0, x1, y, z0, z1, m='wood'):
        return [(x, x + leg, 0, y, z, z + leg, m) for x in (x0, x1 - leg) for z in (z0, z1 - leg)]
    if name == 'stool':
        r = d * .5
        return dict(boxes=legs(-r, r, s - 2 * t, -r, r) + [(-r, r, s - 2.5 * t, s, -r, r, 'wood')], seats=[0])
    if name == 'chair':
        r = w * .40
        return dict(boxes=legs(-r, r, s - 2 * t, b, f) + [(-r, r, s - 2.5 * t, s, b, f, 'red')] + [(-r, r, s, s + 16 * t, b - 2 * t, b, 'wood')], seats=[0])
    if name == 'sofa':
        r = w
        return dict(boxes=[(-r, r, 2 * t, s, b, f, 'green'), (-r, r, 0, s + 13 * t, b - 5 * t, b, 'green'), (-r - 5 * t, -r, 0, s + 6 * t, b - 5 * t, f, 'green'), (r, r + 5 * t, 0, s + 6 * t, b - 5 * t, f, 'green')], seats=[-w / 2, w / 2], seam=[0])
    if name == 'table':
        r, h = w * .62, q['table']
        return dict(boxes=legs(-r + t, r - t, h - 2 * t, -r * .8, r * .8) + [(-r, r, h - 2.5 * t, h, -r * .8 - t, r * .8 + t, 'wood')], seats=[], top=h)
    if name == 'counter':
        r, h = w * 1.3, q['counter']
        return dict(boxes=[(-r, r, 0, h - 3 * t, -6 * t, 6 * t, 'blue'), (-r - t, r + t, h - 3 * t, h, -7.5 * t, 7.5 * t, 'wood')], seats=[], top=h)
    if name == 'bed':                                                      # one sits on its long side
        l, h, a, e = q['bed_long'] / 2, q['bed'], b - w * .9, f
        return dict(boxes=[(-l, l, 0, h * .55, a, e, 'wood'), (-l + t, l - t, h * .55, q['seat'], a + t, e - .2, 'white'), (l, l + 2 * t, 0, h + 13 * t, a, e, 'wood'), (-l - 2 * t, -l, 0, h + 3 * t, a, e, 'wood')], seats=[0])
    if name == 'door':                                                     # an open doorway in a piece of wall; one walks along z
        r, h, k = q['one'] * .62, q['door'], q['one'] * .75
        return dict(boxes=[(-r - k, -r, 0, h, -2.5 * t, 2.5 * t, 'wall'), (r, r + k, 0, h, -2.5 * t, 2.5 * t, 'wall'), (-r - k, r + k, h, h + 7 * t, -2.5 * t, 2.5 * t, 'wall')], seats=[], way=True)
    raise SystemExit('no such piece: ' + name)


PIECES = ('stool', 'chair', 'sofa', 'table', 'bed', 'counter', 'door')
hx = F.hx
MAT = {k: [hx(c) for c in v.split()] for k, v in dict(                      # top, right side, left side, line between them
    wood='#d9a066 #8a5638 #b0744a #5c3530', red='#d5654f #7b2f35 #ab4540 #5a2230', green='#86a873 #44604f #638562 #2f443f', blue='#7f9cb8 #405574 #5a7698 #2c3a55', white='#fff3df #b9a9a0 #dccdb9 #8d7a78', wall='#f0dcb4 #b08e76 #d9bd94 #7a5a50').items()}


def paint(boxes, yaw, size, foot, cam=(SIN, COS), seam=()):
    """rays against boxes: colour, nearness and number of the face (6 for each box) of every pixel"""
    W, H = size
    q, w = math.sin(math.radians(yaw)), math.cos(math.radians(yaw))
    s, c = cam
    near, face = np.full((H, W), -1e9), np.full((H, W), -1)
    X, Y = np.meshgrid(np.arange(W) + .5 - foot[0], np.arange(H) + .5 - foot[1])
    o = np.stack([X * w - Y * s * q, -Y * c, X * q + Y * s * w], -1)         # the point of the screen plane, in the axes of the piece
    v = np.array([-c * q, s, c * w])                                       # towards the viewer
    for i, b in enumerate(boxes):
        lo, hi = np.array(b[0:6:2], float), np.array(b[1:6:2], float)
        with np.errstate(divide='ignore', invalid='ignore'):
            t = np.where(np.abs(v) > 1e-6, np.where(v > 0, hi, lo) - o, 1e9) / np.where(np.abs(v) > 1e-6, v, 1)      # where the ray leaves the box, nearest to us
        k = t.argmin(-1); u = t.min(-1)
        p = o + u[..., None] * v
        hit = ((p > lo - 1e-6) & (p < hi + 1e-6)).all(-1) & (u > near)
        near[hit], face[hit] = u[hit], (i * 6 + k)[hit]
    out = np.zeros((H, W, 4), np.uint8)
    for n in np.unique(face[face >= 0]):
        b, k = boxes[n // 6], n % 6
        nx = (w if k == 0 else q) * (1 if v[k] > 0 else -1) if k != 1 else 0
        out[face == n] = (*MAT[b[6]][0 if k == 1 else 1 if nx > .1 else 2], 255)
    on = face >= 0
    ring = np.logical_or.reduce([F.roll(on, d) for d in F.NEAR4]) & ~on
    for d in ((0, 1), (1, 0)):                                             # the edge between two faces
        m = on & F.roll(on, d) & (F.roll(face + 1, d) != face + 1)
        far = m & (near < F.roll(np.where(on, near, 0), d) - 2.5)
        for n in range(len(boxes)):
            out[m & (face // 6 == n), :3] = MAT[boxes[n][6]][3]
        out[far, :3] = F.INK
    for x in seam:                                                         # the line between two cushions
        p = o + near[..., None] * v
        out[on & (np.abs(p[..., 0] - x) < .75) & (face // 6 == 0), :3] = MAT[boxes[0][6]][3]
    out[ring] = (*F.INK, 255)
    return out, near, face, ring


@functools.lru_cache(None)
def person(yaw):
    """how near somebody who sits comes to us, pixel by pixel, in thick clothes and three poses (ground under the hip: 100, 100)"""
    old, z = (F.SIN, F.COS, F.FOOT), np.full((200, 200), -1e9)
    F.SIN, F.COS, F.FOOT = SIN, COS, 100.
    try:
        for n in ('sit', 'read', 'sip'):
            R, J, y = F.Raster(200), F.joints(**F.POSES[n]), math.radians(yaw)
            F.body(R, J, yaw); F.sweater(R, J, y); F.trousers(R, J, y); F.shoes(R, J, y)
            z = np.maximum(z, R.z)
    finally:
        F.SIN, F.COS, F.FOOT = old
    return z


def sitters(seats, yaw, foot, size):
    z, y = np.full(size[::-1], -1e9), math.radians(yaw)
    ys, xs = np.nonzero(person(yaw) > -1e8)
    for x in seats:                                                        # the same person further along the sofa
        v, u = ys + int(round(foot[1] - x * math.sin(y) * SIN - 100)), xs + int(round(foot[0] + x * math.cos(y) - 100))
        k = (v >= 0) & (v < size[1]) & (u >= 0) & (u < size[0])
        np.maximum.at(z, (v[k], u[k]), person(yaw)[ys[k], xs[k]] - x * math.sin(y) * COS)
    return z


@functools.lru_cache(None)
def fronts(name, yaw):
    """the faces that lie nearer to us than whoever uses the piece: measured on the real body, face by face, the same for every body size"""
    P, q, w = piece(name, sizes()), math.sin(math.radians(yaw)), math.cos(math.radians(yaw))
    if P.get('way'):                                                       # a doorway: the post on our side, and what is overhead
        return {i * 6 + k for i, b in enumerate(P['boxes']) for k in range(6) if -(b[0] + b[1]) / 2 * q > 1 or b[2] > 0}
    if not P['seats']:
        return set()
    size, foot, out = (260, 260), (130, 170), set()
    _, near, face, _ = paint(P['boxes'], yaw, size, foot)
    z = sitters(P['seats'], yaw, foot, size)
    for n in np.unique(face[face >= 0]):
        b, m = P['boxes'][n // 6], face == n
        if n % 6 == 1 and b[3] <= sizes()['seat'] + .1:                     # the top of a seat lies under the person: see split()
            continue
        both, mid = m & (z > -1e8), [(b[i] + b[i + 1]) / 2 for i in (0, 2, 4)]
        if (near > z)[both].mean() > .5 if both.any() else mid[2] * w - mid[0] * q > 2:
            out.add(int(n))
    return out


def split(name, P, yaw, img, near, face, ring, foot, k=1.):
    """(back, front). A whole face goes to one side; only the top of a seat is cut: the part on our side of the bottom hides the shins"""
    q, w = math.sin(math.radians(yaw)), math.cos(math.radians(yaw))
    front = np.isin(face, list(fronts(name, yaw)))
    if P['seats'] and w < .1:                                              # seen from behind or from the side
        X, Y = np.meshgrid(np.arange(img.shape[1]) + .5 - foot[0], np.arange(img.shape[0]) + .5 - foot[1])
        x, z = X * w - Y * SIN * q - near * COS * q, X * q + Y * SIN * w + near * COS * w      # this point of the seat, in the axes of the piece
        tops = [i * 6 + 1 for i, b in enumerate(P['boxes']) if b[3] <= P['high'] + .1]
        front |= np.isin(face, tops) & np.all([(z * w - (x - m) * q) * SIN > 4 * k for m in P['seats']], 0)      # more than 4 rows below the hip there is no bottom any more, only shins behind the seat
    edge = ring & np.logical_or.reduce([F.roll(front, d) for d in F.NEAR4])
    back, fore = img.copy(), img.copy()
    back[front] = 0; fore[~(front | edge)] = 0
    return back, fore


def spot(x, y, z, yaw, foot):
    q, w = math.sin(math.radians(yaw)), math.cos(math.radians(yaw))
    return [int(math.floor(foot[0] + z * q + x * w)), int(math.floor(foot[1] - y * COS + (z * w - x * q) * SIN))]


def build(name, d, size='studio_64'):
    """one piece from one side: (picture behind the person, picture before the person, facts for furniture.json)"""
    q, yaw = sizes(size), YAW[d]
    P, k = piece(name, q), q['seat'] / 14.7
    n = int(BODIES[size][3] * 2.6) // 2 * 2
    wh, foot = (n, n), (n // 2, int(n * .68))
    img, near, face, ring = paint(P['boxes'], yaw, wh, foot, seam=P.get('seam', ()))
    P['high'] = q['seat']
    back, fore = split(name, P, yaw, img, near, face, ring, foot, k)
    B = np.array([b[:6] for b in P['boxes']], float)
    info = dict(back='%s_%s_back.png' % (name, d), front='%s_%s_front.png' % (name, d), foot=list(foot), dir=d, area=[round(float(v), 1) for v in (B[:, 0].min(), B[:, 1].max(), B[:, 4].min(), B[:, 5].max())],
                seats=[dict(hip=spot(x, q['seat'], 0, yaw, foot), ground=spot(x, 0, 0, yaw, foot), stand=spot(x, 0, q['spot'], yaw, foot), dir=d) for x in P['seats']])
    if name in ('stool', 'chair'):                                         # at a table nobody can stand before the seat: come from the side
        info['seats'][0]['side'] = [spot(s * q['one'] * .8, 0, 0, yaw, foot) for s in (1, -1)]
    if 'top' in P:
        info['top'] = spot(0, P['top'], 0, yaw, foot)
    return Image.fromarray(back), Image.fromarray(fore), info


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('out'); ap.add_argument('--size', choices=list(BODIES), default='studio_64')
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    J = dict(size=a.size, measures=sizes(a.size), pieces={})
    for n in PIECES:
        for d in DIRS:
            b, f, J['pieces']['%s_%s' % (n, d)] = build(n, d, a.size)
            b.save(os.path.join(a.out, '%s_%s_back.png' % (n, d)), optimize=True); f.save(os.path.join(a.out, '%s_%s_front.png' % (n, d)), optimize=True)
    json.dump(J, open(os.path.join(a.out, 'furniture.json'), 'w'), indent=1)
    print('%d pieces, 8 sides each, back and front layer: %s' % (len(PIECES), a.out))


if __name__ == '__main__':
    main()
