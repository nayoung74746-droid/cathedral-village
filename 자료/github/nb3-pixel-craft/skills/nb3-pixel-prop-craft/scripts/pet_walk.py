#!/usr/bin/env python3
"""A painted pet learns to walk. The painted legs are cut off its standing drawing, small legs are set anew for eight steps; the body stays the same drawing. Costs no picture.

  python3 pet_walk.py legs corgi.txt --out corgi_legs.txt [--two]
        looks for the legs in stand_s, stand_se, stand_e, stand_ne, stand_n and writes where they are. --two: the animal goes on two legs (duckling, penguin)
  python3 pet_walk.py walk corgi.txt corgi_legs.txt --out corgi_all.txt --plan corgi_walk_plan.txt [--look corgi_look]
        corgi_all.txt = corgi.txt and the 40 drawings walk_s_0 ... walk_n_7. The plan puts them into fields 0-39 for "pet_sheet.py pack"
        corgi_look.png shows columns, rows, what is cut and the legs; corgi_look.gif walks over moving ground

corgi.txt       from "pet_sheet.py letters". The left directions are not needed: a game mirrors ne, e and se
corgi_legs.txt  a first guess: LOOK at the picture, mend the numbers, walk again. Columns and rows count from 0 at the upper left of the drawing
  step 1.8          a foot goes so many pixels further in each drawing
  foot 1            rows at the bottom in the colour of the foot (0 = none)
  knee 0            for long legs: so many pixels forward while the foot is in the air
  waddle no         yes: it rocks from side to side in every direction
  near c m          letters of leg and foot on our side
  far d n           the same, on the far side: one tone darker
  view se stand_se
  cut 0-22 22-25    columns, rows of the painted legs. More than one line is allowed. Leave the tail alone
  leg near_hind 2 wide=2 from=20 to=24        first column, width WITHOUT the outline, row inside the body, last row (the outline under the foot)
        four legs: near_hind near_front far_hind far_front   two legs from the side: near far   from the front and the back: left right
"""
import argparse, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
sys.path.insert(0, str(Path(__file__).resolve().parent))
from pet_sheet import read, lab

VIEWS = ['s', 'se', 'e', 'ne', 'n']
SWING = [1.5, .5, -.5, -1.5, -1.2, -.2, .9, 1.6]          # four drawings on the ground, going back evenly; four in the air, coming forward
LIFT = [0, 0, 0, 0, 1, 2, 2, 1]
BODY = [0, 1, 1, 0, 0, 1, 1, 0]
SIDE, ROCK = [0, 0, 1, 1, 0, 0, -1, -1], [0, 1, 1, 0, 0, -1, -1, 0]
WAY = dict(s=(0, .3), se=(.75, .24), e=(1, 0), ne=(.75, -.24), n=(0, -.3))
WHEN = dict(near_hind=0, near_front=2, far_hind=4, far_front=6, near=0, far=4, left=0, right=4)
AIR = 4                                                    # empty columns on both sides, for feet that reach out
r_ = lambda z: int(np.floor(z + .5))


# ---------------------------------------------------------------- where the legs are

def feet(t):
    """the feet in the lower edge of a drawing: [(first column, last column, lowest row)], and the row of the belly"""
    on = t != '.'; h, w = t.shape
    low = np.array([np.nonzero(on[:, x])[0].max() if on[:, x].any() else -1 for x in range(w)])
    down = np.nonzero(low >= h - 3)[0]
    belly = int(low[down.min():down.max() + 1].min())
    F, x = [], 0
    while x < w:                                           # a flat piece of the edge, with no lower piece beside it or at least three wide
        e = x
        while e + 1 < w and low[e + 1] == low[x]:
            e += 1
        beside = [low[i] for i in (x - 1, e + 1) if 0 <= i < w]
        if low[x] > belly and low[x] >= h - 5 and (all(b < low[x] for b in beside) or e - x >= 2):
            a, b = x, e                                    # a rounded foot: its corners are one row higher
            if e - x < 3 and a and belly < low[a - 1] == low[x] - 1:
                a -= 1
            if e - x < 3 and b + 1 < w and belly < low[b + 1] == low[x] - 1:
                b += 1
            F.append((a, b, int(low[x])))
        x = e + 1
    return F, belly, (int(down.min()), int(down.max()))


def find(t, view, two):
    """cut and legs of one view, a guess: {name: [column, width, from, to]}"""
    F, belly, (x0, x1) = feet(t); h, w = t.shape; mid = (x0 + x1) / 2
    size = lambda f: 3 if f[1] - f[0] >= 4 else 2
    box = lambda f, up=0: [r_((f[0] + f[1] + 1 - size(f)) / 2), size(f), belly - (1 if view in 'sn' else 2), f[2]]
    L, sure = {}, True
    left = [f for f in F if f[0] + f[1] < 2 * mid]; right = [f for f in F if f[0] + f[1] >= 2 * mid]
    if view in 'sn' or two:
        a = max(left, key=lambda f: (f[2], f[1] - f[0]), default=None); b = max(right, key=lambda f: (f[2], f[1] - f[0]), default=None)
        sure = bool(a and b)
        a = a or (x0, x0 + 3, h - 1); b = b or (x1 - 3, x1, h - 1)
        names = ('left', 'right') if view in 'sn' else ('far', 'near') if view == 'ne' else ('near', 'far')
        L = {names[0]: box(a), names[1]: box(b)}
        if view not in 'sn':
            L['far'][3] = min(L['far'][3], h - 2)
    else:
        for part, half in (('hind', left), ('front', right)):
            half = sorted(half)
            if not half:
                half = [(x0, x0 + 3, h - 1) if part == 'hind' else (x1 - 3, x1, h - 1)]; sure = False
            deep = [f for f in half if f[2] >= max(g[2] for g in half) - 1]
            near = deep[-1 if view == 'ne' else 0]         # our leg of a pair stands on the left; seen from behind, on the right
            rest = [f for f in half if f is not near and abs(f[0] - near[0]) >= 3]
            n = box(near); before = view == 'ne'
            side = [f for f in rest if (f[0] < near[0]) == before]
            if side:
                f = max(side, key=lambda f: (f[1] - f[0], f[2])); g = box(f)
            else:
                g = [n[0] + (-n[1] - 2 if before else n[1] + 2), 2, n[2], n[3]]; sure = False
            g[1], g[3] = 2, min(g[3], n[3] - 1)
            L['near_' + part], L['far_' + part] = n, g
    for l in L.values():
        l[0] = min(max(l[0], 1), w - l[1] - 1); l[2] = max(0, min(l[2], l[3] - 1))
    lo = min([f[0] for f in F] + [l[0] - 1 for l in L.values()]); hi = max([f[1] for f in F] + [l[0] + l[1] for l in L.values()])
    low = [np.nonzero(q != '.')[0].max() if (q != '.').any() else -1 for q in t.T]
    while lo > 0 and low[lo - 1] >= belly:                 # the outer corners of the feet go too
        lo -= 1
    while hi < w - 1 and low[hi + 1] >= belly:
        hi += 1
    body = (t != '.') & (np.arange(h)[:, None] < belly)     # what stays: every leg has to begin inside it
    for l in L.values():
        for x in sorted(range(1, w - l[1]), key=lambda x: (abs(x - l[0]), abs(x - mid))):
            y = next((y for y in range(l[2], max(0, belly - 5), -1) if body[y, x:x + l[1]].all()), None)
            if y is not None:
                l[0], l[2] = x, y
                break
    return (max(0, lo), min(w - 1, hi), belly, h - 1), L, sure


def colours(D, V, tone):
    """the letters of leg and foot, near and far"""
    skin, foot = [], []
    for t, (_, L, _) in V:
        for k, (x, w, y0, y1) in L.items():
            if not k.startswith('far'):
                skin += [c for c in t[y0 + 2:y1 - 1, x:x + w].ravel() if c not in '.#']; foot += [c for c in t[y1 - 1:y1, x:x + w].ravel() if c not in '.#']
    most = lambda q, other: max(sorted(set(q)), key=q.count) if q else other
    fur = [c for c in tone if c != '#']
    f = most(foot, fur[0]); s = most(skin, f)

    def dark(c):
        me = lab(tone[c]); want = me - [.08, 0, 0]; darker = [k for k in fur if lab(tone[k])[0] < me[0] - .03 and lab(tone[k])[0] > lab(tone['#'])[0] + .05]
        return min(darker, key=lambda k: ((lab(tone[k]) - want) ** 2).sum()) if darker else c
    return s, f, dark(s), dark(f)


def legs(a):
    tone, D = read(a.letters)
    if '#' not in tone:
        sys.exit('%s has no outline "#": make it with "pet_sheet.py letters"' % a.letters)
    there = [v for v in VIEWS if 'stand_' + v in D]
    if not there:
        sys.exit('no drawing stand_s, stand_se, stand_e, stand_ne or stand_n in %s: name the standing ones so' % a.letters)
    V = [(D['stand_' + v], find(D['stand_' + v], v, a.two)) for v in there]
    s, f, ds, df = colours(D, V, tone)
    long = float(np.median([l[3] - c[2] for _, (c, L, _) in V for l in L.values()]))
    lines = ['step %.1f' % (1.4 if a.two else min(2.3, 1.1 + .2 * long)), 'foot %d' % (0 if f == s and df == ds else 1), 'knee %s' % (.8 if long >= 5 and not a.two else 0), 'waddle ' + ('yes' if a.two else 'no'), 'near %s %s' % (s, f), 'far %s %s' % (ds, df)]
    for v, (t, (c, L, sure)) in zip(there, V):
        lines += ['', 'view %s stand_%s%s' % (v, v, '' if sure else '      // not every leg was found here: look closely'), 'cut %d-%d %d-%d' % c]
        lines += ['leg %s %d wide=%d from=%d to=%d' % (k, *l) for k, l in L.items()]
    Path(a.out).write_text('\n'.join(lines) + '\n', encoding='utf8')
    print('%s: %s. A guess: walk with --look, look at the picture and mend the numbers' % (a.out, ', '.join(v + ('' if x[2] else ' (NOT every leg found)') for v, (_, x) in zip(there, V))))
    if len(there) < 5:
        print('missing: ' + ', '.join('stand_' + v for v in VIEWS if v not in there))


def read_legs(path, tone, D):
    K, V, v = dict(step=1.8, foot=1, knee=0., waddle=False), {}, None
    for n, line in enumerate(Path(path).read_text(encoding='utf8').splitlines(), 1):
        w = line.split('//')[0].split()
        if not w:
            continue
        try:
            if w[0] in ('step', 'knee'):
                K[w[0]] = float(w[1])
            elif w[0] == 'foot':
                K['foot'] = int(w[1])
            elif w[0] == 'waddle':
                K['waddle'] = {'yes': True, 'no': False}[w[1]]
            elif w[0] in ('near', 'far'):
                K[w[0]] = (w[1], w[2])
                if not {w[1], w[2]} <= set(tone):
                    raise ValueError('there is no tone with this letter')
            elif w[0] == 'view':
                if w[1] not in VIEWS or w[2] not in D:
                    raise ValueError('views are s se e ne n, and the drawing has to exist')
                v = w[1]; V[v] = dict(name=w[2], cut=[], legs={})
            elif w[0] == 'cut':
                V[v]['cut'].append([int(z) for q in w[1:3] for z in q.split('-')])
            elif w[0] == 'leg':
                o = dict(q.split('=') for q in w[3:])
                if w[1] not in WHEN:
                    raise ValueError('legs are ' + ' '.join(WHEN))
                l = [int(w[2]), int(o['wide']), int(o['from']), int(o['to'])]; h, b = D[V[v]['name']].shape
                if l[0] < 0 or l[1] < 1 or l[0] + l[1] > b or not 0 <= l[2] < l[3] < h:
                    raise ValueError('this leg does not lie in the drawing, which is %d wide and %d high' % (b, h))
                V[v]['legs'][w[1]] = l
            else:
                raise ValueError('step foot knee waddle near far view cut leg')
        except (ValueError, KeyError, IndexError) as e:
            sys.exit('%s, line %d: "%s" cannot be read: %s' % (path, n, line.strip(), e))
    if 'near' not in K or 'far' not in K or not V:
        sys.exit('%s needs "near", "far" and at least one "view"' % path)
    return K, V


# ---------------------------------------------------------------- the steps

def one(t, P, K, view, step):
    """one of the eight drawings: the canvas is 4 columns wider on both sides and one row lower"""
    h, w = t.shape; t = t.copy()
    for x0, x1, y0, y1 in P['cut']:
        t[y0:y1 + 1, x0:x1 + 1] = '.'
    H, W = h + 1, w + 2 * AIR
    dx = (ROCK if K['waddle'] else SIDE if view in 'sn' else [0] * 8)[step]; dy = BODY[step]
    b = np.full((H + 1, W), '.'); b[dy:dy + h, AIR + dx:AIR + dx + w] = t; b = b[:H]
    m = np.pad(b != '.', 1); b[(b != '.') & ~(m[2:, 1:-1] & m[:-2, 1:-1] & m[1:-1, 2:] & m[1:-1, :-2])] = '#'          # the belly is closed where the legs were
    o = np.full((H, W), '.')
    for far in (True, False):
        for k, l in P['legs'].items():
            if k.startswith('far') == far:
                p = (step + WHEN[k]) % 8; leg(o, l, SWING[p] * K['step'], LIFT[p], dy, K, view, far)
        if far:
            o[b != '.'] = b[b != '.']                      # the far legs are behind the body
    return o


def leg(o, l, ahead, lift, dy, K, view, far):
    x, w, top, ground = l; x += AIR; top += dy; skin, foot = K['far' if far else 'near']
    end = min(max(ground + r_(ahead * WAY[view][1]) - lift, ground - (1 if view in 'sn' else 2)), ground + 1)            # also a lifted foot is seen
    knee = K['knee'] if lift and view not in 'sn' else 0; n = max(1, end - top)
    for y in range(max(0, top), min(end + 1, len(o))):
        q = (y - top) / n; xx = x + r_(ahead * WAY[view][0] * q + knee * np.sin(np.pi * min(1, q * 1.15)))
        for i in range(-1, w + 1):
            c = xx + i; rim = i in (-1, w)
            if not 0 <= c < o.shape[1]:
                continue
            if rim:
                if y <= top + (0 if far else 1) and o[y, c] != '.':
                    continue                               # where it leaves the body there is no line
                if y < end or w == 1 or o[y, c] == '.':
                    o[y, c] = '#'
            else:
                o[y, c] = '#' if y == end else foot if y >= end - K['foot'] else skin


def walk(a):
    tone, D = read(a.letters); K, V = read_legs(a.legs, tone, D); new, plan, note = {}, [], []
    for v in (v for v in VIEWS if v in V):
        P = V[v]; t = D[P['name']]; cut = t.copy()
        for x0, x1, y0, y1 in P['cut']:
            cut[y0:y1 + 1, x0:x1 + 1] = '.'
        if not P['legs']:
            sys.exit('view %s has no legs' % v)
        for k, (x, w, top, _) in P['legs'].items():
            if (cut[top, x:x + w] == '.').any():
                note.append('%s, %s: row %d is not inside the body any more, the leg hangs in the air. A smaller "from", or cut less' % (v, k, top))
        crumbs = ndi.label(cut != '.', np.ones((3, 3)))[1] - 1
        if crumbs > 0:
            note.append('%s: %d loose piece(s) stay where the legs were cut off, cut them too' % (v, crumbs))
        eyes = [c for c in range(len(t)) if (t[c] != '.').any() and (cut[c] == '.').all()]
        if eyes and min(eyes) < len(t) * .6:
            note.append('%s: more than the legs is cut away' % v)
        for s in range(8):
            new['walk_%s_%d' % (v, s)] = one(t, P, K, v, s); plan.append('%d walk_%s_%d up=-1' % (VIEWS.index(v) * 8 + s, v, s))
    old = Path(a.letters).read_text(encoding='utf8').splitlines(); keep, skip = [], False
    for line in old:                                       # an earlier walk is replaced
        if line.startswith('@'):
            skip = line[1:].strip() in new
        if not skip:
            keep.append(line)
    for k, t in new.items():
        keep += ['@' + k, *(''.join(r) for r in t)]
    Path(a.out).write_text('\n'.join(keep) + '\n', encoding='utf8')
    if a.plan:
        Path(a.plan).write_text('// walking, eight steps each: south, south-east, east, north-east, north. up=-1: a front foot may stand one row lower\n' + '\n'.join(plan) + '\n', encoding='utf8')
    if a.look:
        look(a.look, D, V, K, new, tone)
    for n in note:
        print('LOOK ' + n)
    print('%s: %d drawings for walking. In the game: %.1f px to the side for each drawing (%.1f for all eight), or the feet slide' % (a.out, len(new), K['step'], 8 * K['step']))
    sys.exit(1 if note else 0)


# ---------------------------------------------------------------- to look at

def paint(t, tone, n, ground=(150, 176, 120)):
    c = np.zeros((*t.shape, 3), 'u1'); c[:] = ground
    for k, rgb in tone.items():
        c[t == k] = rgb
    return Image.fromarray(c).resize((t.shape[1] * n, t.shape[0] * n), 0)


def look(name, D, V, K, new, tone):
    vs = [v for v in VIEWS if v in V]; Z, N = 12, 4; wide = max(D[V[v]['name']].shape[1] for v in vs); high = max(D[V[v]['name']].shape[0] for v in vs)
    left, W, H = 30 + wide * Z + 20, wide + 2 * AIR, high + 1; row = max(high * Z + 34, H * N + 20)
    S = Image.new('RGB', (left + 8 * (W * N + 8), row * len(vs)), (238, 232, 222)); d = ImageDraw.Draw(S)
    colour = dict(near=(230, 40, 40), left=(230, 40, 40), far=(30, 90, 230), right=(30, 90, 230))
    for r, v in enumerate(vs):
        P = V[v]; t = D[P['name']]; X, Y = 30, r * row + 20; S.paste(paint(t, tone, Z), (X, Y))
        for x in range(0, t.shape[1], 2):
            d.text((X + x * Z, Y - 12), str(x), fill=(60, 40, 60))
        for y in range(0, t.shape[0], 2):
            d.text((X - 16, Y + y * Z), str(y), fill=(60, 40, 60))
        d.text((2, Y - 12), v, fill=(200, 0, 0))
        for x0, x1, y0, y1 in P['cut']:
            d.rectangle((X + x0 * Z, Y + y0 * Z, X + (x1 + 1) * Z - 1, Y + (y1 + 1) * Z - 1), outline=(255, 255, 0), width=2)
        for k, (x, w, y0, y1) in P['legs'].items():
            d.rectangle((X + x * Z, Y + y0 * Z, X + (x + w) * Z - 1, Y + (y1 + 1) * Z - 1), outline=colour[k.split('_')[0]], width=2)
        for s in range(8):
            S.paste(paint(new['walk_%s_%d' % (v, s)], tone, N), (left + s * (W * N + 8), Y))
    S.save(name + '.png')
    F = []; n = 4; w, h = W + 4, H + 10; way = dict(s=(0, .5), se=(.71, .35), e=(1, 0), ne=(.71, -.35), n=(0, -.5)); period = 8 * K['step']
    for s in range(8):                                     # the ground repeats after eight steps, so the film has no seam
        f = Image.new('RGB', (w * n * len(vs), h * n), (150, 176, 120)); p = f.load()
        for i, v in enumerate(vs):
            g = np.full((h, w), '.'); t = new['walk_%s_%d' % (v, s)]; gy, gx = way[v][1], way[v][0]; at = s * K['step']
            for a_ in range(-6, 7):
                for b_ in range(-6, 7):                    # tufts on a lattice that the walk of eight steps maps onto itself
                    ax = a_ * period * (gx or .5) - at * gx + (b_ % 2) * 5; ay = b_ * 7 + a_ * period * gy - at * gy
                    x, y = r_(w / 2 + ax), r_(h / 2 + ay)
                    if 0 <= x < w and 0 <= y < h:
                        g[y, x] = '~'
            k = t != '.'; g[6:6 + t.shape[0], 2:2 + t.shape[1]][k] = t[k]
            f.paste(paint(g, {**tone, '~': (112, 142, 92)}, n), (i * w * n, 0))
        F.append(f)
    both = Image.new('RGB', (F[0].width, F[0].height * len(F)))
    for i, f in enumerate(F):
        both.paste(f, (0, i * f.height))
    pal = both.quantize(64, dither=0); F = [f.quantize(palette=pal, dither=0) for f in F]
    F[0].save(name + '.gif', save_all=True, append_images=F[1:], duration=110, loop=0, disposal=1)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); s = p.add_subparsers(dest='do', required=True)
    q = s.add_parser('legs'); q.add_argument('letters'); q.add_argument('--out', required=True); q.add_argument('--two', action='store_true')
    q = s.add_parser('walk'); q.add_argument('letters'); q.add_argument('legs'); q.add_argument('--out', required=True); q.add_argument('--plan'); q.add_argument('--look')
    a = p.parse_args(); (legs if a.do == 'legs' else walk)(a)
