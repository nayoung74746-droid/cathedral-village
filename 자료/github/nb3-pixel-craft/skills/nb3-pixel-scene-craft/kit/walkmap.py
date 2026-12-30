"""walkmap - turns what pvnav found (NAME_nav.npz) into the maps a game reads: see references/walkable.md for the format.

    python3 _kit/walkmap.py 2_my_place DIR/t_nav.npz [PICTURE.png] [PASSES.npz]     -> live/2_my_place/walk/: walk_meta.json, nav.bin, depth.bin, glass.bin, light.bin
PICTURE shows the result over the still. PASSES (the passes the still was made from) give the light on people: warm under a lamp, dim in the shade.

Places where a person would be hidden from the viewer (behind a house) are closed, a step or two behind something is fine.
2_my_place/walk.py holds what only a person can know about that scene: where one arrives, what is closed, more seats, passages.
"""
import heapq, json, math, os, sys, zlib
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__)); R2, S34, S38 = math.sqrt(.5), math.sqrt(.75), math.sqrt(3 / 8)
FOOT, HIP = 58, 45                                                                                # rows of a 64 x 64 figure (studio_64 of the character skill): the one that touches the ground, and the one that lies on a seat
PXM, STEP, ZOFF, DOFF, DSC, BIAS = 32., .36, 40., 64., 100., .14                                  # heights from -40 m up
DIRS = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW']


def flood(Z, starts):
    """cells one can walk to; the same step rule as the feet of the player"""
    L, H, W = Z.shape; seen = np.zeros(Z.shape, bool); todo = []
    for l, j, i in starts: seen[l, j, i] = True; todo.append((l, j, i))
    while todo:
        n = []
        for l, j, i in todo:
            z = Z[l, j, i]
            for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                y, x = j + a, i + b
                if not (0 <= y < H and 0 <= x < W): continue
                d = [(abs(Z[k, y, x] - z) + (0 if k == l else .015), k) for k in range(L) if np.isfinite(Z[k, y, x])]
                if d and min(d)[0] <= STEP + .015:
                    k = min(d)[1]
                    if not seen[k, y, x]: seen[k, y, x] = True; n.append((k, y, x))
        todo = n
    return seen


def cheapest(full, open_, got, lab, want, most=9.0):
    """shortest way from where one can walk to one of the cut-off places, over hidden ground too (which counts six times)"""
    L, H, W = full.shape; best, came, heap = {}, {}, []
    edge = got & ndi.binary_dilation(np.isfinite(full) & ~got, np.ones((3, 3, 3)))
    for q in np.argwhere(edge): q = tuple(int(v) for v in q); best[q] = 0; heapq.heappush(heap, (0, q))
    while heap:
        c, q = heapq.heappop(heap)
        if c > best[q]: continue
        if lab[q] in want:
            w = [q]
            while w[-1] in came: w.append(came[w[-1]])
            return w
        l, j, i = q; z = full[q]
        if c > most * 60: return None
        for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            y, x = j + a, i + b
            if not (0 <= y < H and 0 <= x < W): continue
            for k in range(L):
                if np.isfinite(full[k, y, x]) and abs(full[k, y, x] - z) <= STEP:
                    n = (k, y, x); d = c + (1 if open_[n] else 6)
                    if d < best.get(n, 1e9): best[n] = d; came[n] = q; heapq.heappush(heap, (d, n))


def shine(live, moods, W, H, floor, passes, C, cell=16):
    """how light falls on somebody who stands at a place: the picture there against its own plain colours (the morning picture where there are no passes); a grid of cell px, 128 = as drawn"""
    pic = {m: np.asarray(Image.open(os.path.join(live, 'still_%s.webp' % m)).convert('RGB').resize((W, H))).astype(float) + 3 for m in moods}; g = lambda a, s: ndi.gaussian_filter(a, s)
    if passes and os.path.exists(passes):
        d = np.load(passes); a = np.stack([d['DiffuseColor_' + c] for c in 'RGB'], 2).clip(0, 1); plain = np.where(a <= .0031308, 12.92 * a, 1.055 * np.maximum(a, 1e-6) ** (1 / 2.4) - .055) * 255 + 3; ok = floor & (plain.sum(2) > 60)
    else: plain, ok = pic[moods[0]], floor
    out = {}; w8 = ok.astype(float)
    for m in moods:
        num, den = [np.stack([g(q[..., c] * w8, 9) + .02 * g(q[..., c] * w8, 40) for c in range(3)], 2) for q in (pic[m], plain)]; out[m] = num / np.maximum(den, 1e-3)
    here = g(w8, 40) > .02; base = np.median(out[moods[0]][ok], 0); want = np.array(C.get('TINT', {}).get(moods[0], (1, 1, 1.)))           # an ordinary place in the first mood shows people in their own colours
    grid = lambda a: np.stack([a[cell // 2::cell, cell // 2::cell, c] for c in range(3)], 2)
    res = []
    for m in moods:
        r = out[m] / base * want; mid = np.median(r[ok], 0); r[~here] = mid; q = r / mid; lum = q.mean(2); warm = np.clip((q[..., 0] - q[..., 2]) / lum, -.5, .7) * C.get('HUE', .5)      # only two things vary from place to place: how bright, how warm; pink cloth and blue flowers are no light
        lo, hi = C.get('LUM', {}).get(m, (.66, 1.18) if m == moods[0] else (.7, 1.4)); r = mid * np.clip(lum, lo, hi)[..., None] * (1 + warm[..., None] * np.array([.5, .08, -.5])); r = np.stack([g(r[..., c], 5) for c in range(3)], 2)
        res.append(np.clip(np.round(grid(r) * 128), 0, 255).astype('u1'))
        print('   light', m, 'usual place', np.round(np.median(r[ok], 0), 2), 'darkest', np.round(np.percentile(r.mean(2)[ok], 2), 2), 'brightest', np.round(np.percentile(r.mean(2)[ok], 98), 2))
    return dict(file='light.bin', compression='zlib', cell=cell, w=res[0].shape[1], h=res[0].shape[0], moods=moods), np.stack(res).tobytes()


def main(scene, npz, pic=None, passes=None):
    sc = os.path.join(HERE, '..', scene); C = {}
    if os.path.exists(os.path.join(sc, 'walk.py')): exec(open(os.path.join(sc, 'walk.py'), encoding='utf8').read(), C)
    d = np.load(npz); Z = d['z'].astype(float); cx, cy, cz, W, H = d['view']; W, H = int(W), int(H); g, x0, y0 = float(d['cell']), float(d['xmin']), float(d['ymin']); E = json.loads(str(d['extra']))
    px = lambda x, y, z: (W / 2 + PXM * R2 * ((x - cx) + (y - cy)), H / 2 + PXM * (R2 * .5 * ((x - cx) - (y - cy)) - (z - cz) * S34))
    s = d['s'].astype(float); card = np.zeros((H, W), bool)
    dp = os.path.join(sc, '..', 'live', scene, 'depth.png')
    if os.path.exists(dp):                                      # painted things stand in the living picture: its own map knows them
        q = np.asarray(Image.open(dp)).astype(float); t = (q[..., 0] * 256 + q[..., 1]) / 50 - 60; hit = q[..., 2] < 128
        card = hit & (np.isnan(s) | (np.abs(t - s) > .1)); s[hit] = t[hit]
    v_, u_ = np.mgrid[0:H, 0:W] + .5; near = lambda s: (s * S34 + (cz + (.5 * (s - (cx - cy) * R2) - (v_ - H / 2) / PXM) / S34) * .5, cz + (.5 * (s - (cx - cy) * R2) - (v_ - H / 2) / PXM) / S34)
    D, zp = near(s); G = near(np.where(d['glass'] > s + .02, d['glass'], np.nan))[0] if 'glass' in d.files else None             # nearness and height of what every pixel shows; the clear pane before it
    fig = np.asarray(Image.open(os.path.join(HERE, 'library', 'figure_walk.png')).convert('RGBA'))[:64, :64, 3] > 127; fv, fu = np.nonzero(fig); fv, fu = fv - FOOT, fu - 32

    def seen_part(x, y, z):
        """how much of a person standing here does one see?"""
        u, v = px(x, y, z); u, v = round(u), round(v); a, b = v + fv, u + fu; ok = (a >= 0) & (a < H) & (b >= 0) & (b < W); t = D[a[ok], b[ok]]
        return ((np.isnan(t) | (t <= (x - y) * S38 + z * .5 - fv[ok] * .5 / (PXM * S34) + BIAS)).sum()) / len(fv)

    pos = lambda j, i: (x0 + i * g, y0 + j * g)
    part = np.full(Z.shape, np.nan)
    for l, j, i in np.argwhere(np.isfinite(Z)): part[l, j, i] = seen_part(*pos(j, i), Z[l, j, i])
    shut = np.zeros(Z.shape, bool)
    for l in range(len(Z)):
        far = ndi.distance_transform_edt(~(part[l] > .15)) * g; shut[l] = (part[l] <= .15) & (far > C.get('HIDE', .8))
    Y, X = np.mgrid[0:Z.shape[1], 0:Z.shape[2]]; X, Y = x0 + X * g, y0 + Y * g
    for r in C.get('CLOSE', []):                                # (x0, y0, x1, y1, lowest, highest)
        lo, hi = (r[4], r[5]) if len(r) > 4 else (-99, 99); shut |= (X >= r[0]) & (X <= r[2]) & (Y >= r[1]) & (Y <= r[3]) & (Z >= lo) & (Z <= hi)
    n0 = np.isfinite(Z).sum(); full = Z.copy(); hard = np.zeros(Z.shape, bool)
    for r in C.get('CLOSE', []): hard |= (X >= r[0]) & (X <= r[2]) & (Y >= r[1]) & (Y <= r[3]) & (Z >= (r[4] if len(r) > 4 else -99)) & (Z <= (r[5] if len(r) > 4 else 99))
    full[hard] = np.nan; Z[shut] = np.nan

    def cell(p, reach=12):
        """the walkable cell next to a point"""
        i, j = (p[0] - x0) / g, (p[1] - y0) / g; b = None
        for l in range(len(Z)):
            for y in range(max(0, int(j) - reach), min(Z.shape[1], int(j) + reach + 2)):
                for x in range(max(0, int(i) - reach), min(Z.shape[2], int(i) + reach + 2)):
                    if np.isfinite(Z[l, y, x]) and abs(Z[l, y, x] - p[2]) < .75:
                        q = math.hypot(x - i, y - j)
                        if b is None or q < b[0]: b = (q, (l, y, x))
        return (b[0] * g, b[1]) if b else (99, None)

    spawn = C.get('SPAWN') or list(E['places'].values())[0]; starts = [cell(p)[1] for p in [spawn] + C.get('AREAS', [])]; assert starts[0], 'nobody can stand at the arrival point'
    # a short way behind something stays open where it is the only way to a place one can see
    ways = 0
    for _ in range(30):
        got = flood(Z, [q for q in starts if q]); lab, k = ndi.label(np.isfinite(Z) & ~got, np.ones((3, 3, 3))); size = np.bincount(lab.ravel())[1:] * g * g
        want = [i + 1 for i in range(k) if size[i] > 2]
        if not want: break
        way = cheapest(full, np.isfinite(Z), got, lab, set(want))
        if way is None: break
        ways += 1
        for l, j, i in way:
            z = full[l, j, i]
            for k in range(len(Z)):
                a, b, c, e = max(0, j - 4), j + 5, max(0, i - 4), i + 5; m = np.isfinite(full[k, a:b, c:e]) & (np.abs(full[k, a:b, c:e] - z) < .8); Z[k, a:b, c:e][m] = full[k, a:b, c:e][m]
    got = flood(Z, [q for q in starts if q]); Z[~got] = np.nan
    while len(Z) > 1 and not np.isfinite(Z[-1]).any(): Z = Z[:-1]
    for l in range(len(Z) - 1, 0, -1):                          # as few floors as possible
        for k in range(l):
            m = np.isfinite(Z[l])
            if not (m & np.isfinite(Z[k])).any() and False: Z[k][m] = Z[l][m]; Z[l][m] = np.nan
    ys, xs = np.nonzero(np.isfinite(Z).any(0)); j0, j1, i0, i1 = max(0, ys.min() - 3), ys.max() + 4, max(0, xs.min() - 3), xs.max() + 4; Z = Z[:, j0:j1, i0:i1]; x0, y0 = round(x0 + i0 * g, 3), round(y0 + j0 * g, 3)

    row = lambda a: round((math.degrees(math.atan2((math.cos(math.radians(a)) + math.sin(math.radians(a))) * R2, (math.cos(math.radians(a)) - math.sin(math.radians(a))) * R2)) % 360) / 45) % 8       # which way is that on the picture: 0 towards us, 2 right, 4 away, 6 left

    def spot(p, look, **k):
        u, v = px(*p); i = row(look)
        return dict(k, x=round(p[0], 2), y=round(p[1], 2), z=round(p[2], 2), u=round(u, 2), v=round(v, 2), dir=i)

    seats, lost, num = [], [], {}
    sit = np.asarray(Image.open(os.path.join(HERE, 'library', 'figure_sit.png')).convert('RGBA'))[..., 3] > 127

    def sitter(x, y, z, u, v, r):
        """(how much of somebody sitting here one sees, how near they have to be drawn): a painted bench is one flat card, somebody who looks at us sits before it"""
        own = (x - y) * R2; near = None; fv, fu = np.nonzero(sit[r * 64:r * 64 + 64, :64]); a, b = round(v) - HIP + fv, round(u) - 32 + fu; ok = (a >= 0) & (a < H) & (b >= 0) & (b < W); a, b = a[ok], b[ok]
        if r in (0, 1, 7):
            top = s[a, b][card[a, b]]; top = top[top < own + 1.2]
            if len(top) and own < top.max() + .03: near = round(float(top.max()) + .03, 2)
        d0 = own * S34 + z * .5 if near is None else near * S34 + (px(near / R2, 0, 0)[1] - round(v)) / 27.7128 * .5; t = D[a, b]
        return float((np.isnan(t) | (t <= d0 + (HIP - fv[ok]) * .5 / (PXM * S34) + BIAS + .08)).sum()) / len(fv), near
    for x, y, z, look, h, k in [tuple(q) for q in E['seats']] + C.get('SEATS', []):
        a = math.radians(look); best = None
        for t in (0, .5, -.5, 1, -1, 1.57, -1.57, 2.3, -2.3, 3.14):                                 # get up to the front first, then to the sides
            for r in (.45, .6, .75, .9, 1.1):
                p = (x + math.cos(a + t) * r, y + math.sin(a + t) * r, z); i, j = round((p[0] - x0) / g), round((p[1] - y0) / g)
                if 0 <= i < Z.shape[2] and 0 <= j < Z.shape[1]:
                    for l in range(len(Z)):
                        if np.isfinite(Z[l, j, i]) and abs(Z[l, j, i] - z) < .45 and (best is None or abs(t) * .5 + r < best[0]): best = (abs(t) * .5 + r, (x0 + i * g, y0 + j * g, Z[l, j, i]), l)
        u, v = px(x, y, z)
        if best is None or not (30 < u < W - 30 and 60 < v < H - 8): lost.append((round(x, 1), round(y, 1), round(z, 1), k)); continue
        cu, cv = px(x, y, z + h); seen, near_ = sitter(x, y, z + h, cu, cv, row(look))
        if os.environ.get('SHOW'): print('   %s_%d %.2f seen, near %s' % (k, num.get(k, 0) + 1, seen, near_))
        if seen < .45: lost.append((round(x, 1), round(y, 1), round(z, 1), k + ' hidden')); continue
        num[k] = num.get(k, 0) + 1; p = best[1]; q = px(*p)
        seats.append(dict(**(dict(near=near_) if near_ else {}), id='%s_%d' % (k, num[k]), label=C.get('NAMES', {}).get(k, k.replace('_', ' ').capitalize()), kind=k, x=round(x, 2), y=round(y, 2), z=round(z, 2), seat_z=round(z + h, 2), u=round(u, 2), v=round(v, 2), cushion_u=round(cu, 2), cushion_v=round(cv, 2),
                          floor=best[2], look=round(look) % 360, dirIdx=row(look), approach_x=round(p[0], 2), approach_y=round(p[1], 2), approach_u=round(q[0], 2), approach_v=round(q[1], 2)))
    out = os.path.join(sc, '..', 'live', scene, 'walk'); os.makedirs(out, exist_ok=True)
    raw = np.where(np.isfinite(Z), np.clip(np.round((np.nan_to_num(Z) + ZOFF) * 100), 1, 65535), 0).astype('<u2'); open(os.path.join(out, 'nav.bin'), 'wb').write(zlib.compress(raw.tobytes(), 9))
    Q = np.where(np.isnan(D), 0, np.clip(np.round((np.nan_to_num(D) + DOFF) * DSC), 1, 65535)).astype('<u2'); open(os.path.join(out, 'depth.bin'), 'wb').write(zlib.compress(Q.tobytes() + (Q > 0).astype('u1').tobytes(), 9))
    more, live = {}, os.path.join(sc, '..', 'live', scene)
    if G is not None and np.isfinite(G).sum() > 500: open(os.path.join(out, 'glass.bin'), 'wb').write(zlib.compress(np.where(np.isnan(G), 0, np.clip(np.round((np.nan_to_num(G) + DOFF) * DSC), 1, 65535)).astype('<u2').tobytes(), 9)); more['glass'] = dict(file='glass.bin', compression='zlib')
    moods = [m for m in ('morning', 'sunset', 'twilight', 'night') if os.path.exists(os.path.join(live, 'still_%s.webp' % m))]
    if moods:
        fl = np.zeros((H, W), bool)                                 # where the picture shows a floor somebody can stand on
        for l in range(len(Z)):
            j, i = np.nonzero(np.isfinite(Z[l])); q = Z[l, j, i]; u, v = px(x0 + i * g, y0 + j * g, q); u, v = np.round(u).astype(int), np.round(v).astype(int); k = (u > 1) & (u < W - 2) & (v > 1) & (v < H - 2); u, v, q = u[k], v[k], q[k]; k = np.abs(zp[v, u] - q) < .12
            for a in (-1, 0, 1):
                for b in (-1, 0, 1): fl[v[k] + a, u[k] + b] = True
        more['light'], raw_ = shine(live, moods, W, H, fl, passes, C); open(os.path.join(out, 'light.bin'), 'wb').write(zlib.compress(raw_, 9))
    unit = 1 / PXM; back = np.array([cx, cy, cz]) + np.array([S38, -S38, .5]) * 55
    sp = cell_ = None
    l, j, i = starts[0]; p = (x0 + (i - i0) * g, y0 + (j - j0) * g, float(Z[l, j - j0, i - i0])); u, v = px(*p)
    still = 'still_morning.webp' if os.path.exists(os.path.join(sc, '..', 'live', scene, 'still_morning.webp')) else None
    meta = dict(version='1.0', id=scene, name=C.get('NAME', scene), width=W, height=H, orthoPxPerM=PXM, master='../' + still if still else '../../../%s/master.png' % scene,
        spawn=dict(x=round(p[0], 2), y=round(p[1], 2), z=round(p[2], 2), u=round(u, 2), v=round(v, 2), floor=int(l), dirIdx=C.get('FACE', 0)),
        camera=dict(type='ORTHO_2_1_ISOMETRIC', unit_m_per_px=unit, ortho_px_per_m=PXM, target=[cx, cy, cz], cam_pos=[round(float(q), 4) for q in back], sx=[R2, R2, 0.], up=[-.5 * R2, .5 * R2, S34], actorDBias=BIAS),
        nav=dict(file='nav.bin', compression='zlib', dtype='uint16_le', layout='planar_layers_y_x', gw=Z.shape[2], gh=Z.shape[1], layers=len(Z), cellM=g, xMin=x0, yMin=y0, blockedValue=0, zOffsetM=ZOFF, zScale=100., maxStepDeltaM=STEP),
        depth=dict(file='depth.bin', compression='zlib', width=W, height=H, layout='planar_uint16le_depth_then_uint8_type', depthByteOffset=0, typeByteOffset=W * H * 2, depthOffset=DOFF, depthScale=DSC),
        sitAnchors=seats, interacts=C.get('INTERACTS', []), places={k: v for k, v in E['places'].items()}, links=C.get('LINKS', []), **more)
    json.dump(meta, open(os.path.join(out, 'walk_meta.json'), 'w', encoding='utf8'), indent=1, ensure_ascii=False)
    print('%s: %d of %d cells stay (%d floors, %.0f m2, %d hidden ways kept), %d seats, no way to sit at %s, files %s KB' % (scene, np.isfinite(Z).sum(), n0, len(Z), np.isfinite(Z).sum() * g * g, ways, len(seats), lost, [os.path.getsize(os.path.join(out, f)) // 1024 for f in ('nav.bin', 'depth.bin')]))
    if pic:
        im = np.asarray(Image.open(os.path.join(out, meta['master'])).convert('RGB').resize((W, H))).astype(float) * .6; lo, hi = np.nanmin(Z), np.nanmax(Z)
        for l in range(len(Z)):
            j, i = np.nonzero(np.isfinite(Z[l])); q = Z[l, j, i]; u, v = px(x0 + i * g, y0 + j * g, q); u, v = np.round(u).astype(int), np.round(v).astype(int); hide = D[v.clip(0, H - 1), u.clip(0, W - 1)] > (x0 + i * g - y0 - j * g) * S38 + q * .5 + BIAS
            t = (q - lo) / (hi - lo + .01); c = np.stack([60 + 180 * t, 230 - 90 * t, 120 + 130 * t], 1) if l == 0 else np.stack([255 - 0 * t, 190 - 60 * t, 60 + 60 * t], 1); a = np.where(hide, .16, .5)[:, None]
            for e in (0, 1):
                for f in (0, 1): y, x = (v + e).clip(0, H - 1), (u + f).clip(0, W - 1); im[y, x] = im[y, x] * (1 - a) + c * a
        I = Image.fromarray(im.clip(0, 255).astype('u1')); dr = ImageDraw.Draw(I)
        for q in seats:
            u, v = q['cushion_u'], q['cushion_v']; a = math.radians(q['look']); u2, v2 = px(q['x'] + math.cos(a) * .7, q['y'] + math.sin(a) * .7, q['seat_z']); dr.ellipse((u - 4, v - 4, u + 4, v + 4), fill=(255, 0, 255)); dr.line((u, v, u2, v2), fill=(255, 255, 255)); dr.line((u, v, q['approach_u'], q['approach_v']), fill=(255, 0, 255))
        for x, y, z, k in lost: u, v = px(x, y, z); dr.line((u - 6, v - 6, u + 6, v + 6), fill=(255, 0, 0), width=2); dr.line((u - 6, v + 6, u + 6, v - 6), fill=(255, 0, 0), width=2)
        for k, q in E['places'].items(): u, v = px(*q); ok = cell(q, 9)[1] if False else True; dr.ellipse((u - 6, v - 6, u + 6, v + 6), outline=(255, 255, 0), width=1); dr.text((u + 8, v - 5), k, fill=(255, 255, 255))
        u, v = meta['spawn']['u'], meta['spawn']['v']; dr.ellipse((u - 9, v - 9, u + 9, v + 9), outline=(255, 255, 255), width=3); I.save(pic)


if __name__ == '__main__': main(*sys.argv[1:])
