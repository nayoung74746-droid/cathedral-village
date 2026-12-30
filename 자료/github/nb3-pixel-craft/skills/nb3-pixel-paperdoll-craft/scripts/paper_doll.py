"""Clothes as layers on one blank body, so that one drawing works with every other piece, in every walking picture and every pose.

  python3 paper_doll.py design OUT.png --kind top --clothes "..." [--shoes "..."]       1  the body from 8 sides + OUT.txt; the painter dresses it once, a person looks at it
  python3 paper_doll.py sides  PAINTED_DESIGN.png OUT.png                               2  its five sides, the reference picture for step 3
  python3 paper_doll.py sheet  OUT.png --kind top --clothes "..." [--shoes "..."]       3  all 56 cells + OUT.txt; the painter dresses every cell
  python3 paper_doll.py cut    PAINTED_SHEET.png OUT.png --kind top                     4  takes the clothes off the body, checks every row (exit code 1 = order it again)
              [--rows 2,6]                                                                only these rows come from this sheet, the rest of OUT.png stays: a second order for one bad row
  python3 paper_doll.py dress  OUTDIR NAME LAYER.png [LAYER.png ...]                    5  puts layers on the body: NAME.png, NAME_walk.gif, NAME_SE_0.png ... _7.png
              [--scene DIR]                                                               also DIR/figure_walk.png and figure_sit.png: with these the figure walks about in a place of nb3-pixel-scene-craft (its folder live/)
  python3 paper_doll.py act    OUTDIR NAME "sit:2.4 sip:1.2 sit:3" [LAYER.png ...]      an action as a loop: poses with their seconds, breathing included. NAME_0.png ..., NAME.gif, NAME.json
              [--prop cup.png] [--grip 3 4] [--left]                                      the thing in the hand; the pixel of it that lies in the hand (default: its middle); looking left
  python3 paper_doll.py practise OUT.png LAYER.png [LAYER.png ...]                      no order needed: a sheet as a painter would send it back, to try "cut"

kinds: top (painted together with its shoes, comes apart into OUT.png and OUT_shoes.png), bottom, set (one complete outfit)
layers are put on in the order of their names: face_, shoes_, bottom_, top_ or set_, hair_, hat_
poses   from the front: sit sip read nap lounge (on a seat), reach wave crouch stand (on the feet); from the back: type_back sit_back, work_back high_back bend_back crouch_back think_back carry_back
A sheet has 8 columns and 7 rows of 64 x 64: walking S SE E NE N, eight poses from the front, eight poses from the back. Left-looking directions are mirrored.
--body DIR (before the command) takes another body: body.png in the same layout and body.json with its poses, hands and lift.
Turquoise underwear is the key colour of the body: no garment may use it (say "royal blue" or "sage" to the painter, never "turquoise").
"""
import argparse, json, os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
ROWS = ('S', 'SE', 'E', 'NE', 'N', 'poses front', 'poses back')
INK, MG = (46, 24, 36), (255, 0, 255)
BODY = os.path.join(HERE, '..', 'kit', 'body')
CW, CH, CX, UP, Z = 45, 68, 12, 4, 6                               # a cell on the card: 45 x 68, shows columns 12 to 56 of the body, which hangs 4 lower
CROSS = ndi.generate_binary_structure(2, 1)
FULL = np.ones((3, 3), bool)

body = lambda: np.array(Image.open(os.path.join(BODY, 'body.png')).convert('RGBA'))
plan_of = lambda: json.load(open(os.path.join(BODY, 'body.json'), encoding='utf8'))      # poses: row, column, root (the point that stays: hip on a seat, or feet), hand; stand: walking picture with the feet together; lift, split: see walking()
cell = lambda a, r, c: a[r * 64:r * 64 + 64, c * 64:c * 64 + 64]
lum = lambda a: a[..., :3] @ np.array([.299, .587, .114])


def rgb(a):
    return (a[..., i].astype(int) for i in range(3))


def teal(a):
    r, g, b = rgb(a)
    return (a[..., 3] > 0) & (b > r + 60) & (g > r + 40) & (b > 85)


def words(kind, clothes, shoes):
    if kind == 'top':
        return ('BOTH the top (%s) AND the shoes (%s)' % (clothes, shoes or 'simple white sneakers'), 'the turquoise shorts, the bare legs between shorts and shoes, the hands, neck and bald head', 'The top ends at the hips and never covers the legs.')
    if kind == 'bottom':
        return clothes, 'the turquoise vest, arms, hands, neck, bald head and bare feet', 'It starts at the natural waist. Arms and hands stay in front of it. NO shoes.'
    return 'one complete outfit: ' + clothes, 'the hands, neck, bald head and bare feet', 'No turquoise underwear is visible. NO shoes, NO hat.'


END = 'NO hair, NO face, NO bag, NO scarf. Very dark plum-brown closed 1-pixel outlines, 4 to 7 tones per material, calm clean clusters.\nExact same coarse pixel grid: %s big square pixels, each one flat colour, no blur, no anti-aliasing. Background 100%% flat #FF00FF. No shadow, no text, no grid lines.\n'


def design(A):
    b, o, stand = body(), Image.new('RGB', (256, 144), MG), plan_of()['stand']
    for i, d in enumerate(('S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW')):
        m = {'NW': 'NE', 'W': 'E', 'SW': 'SE'}.get(d, d)
        f = cell(b, ROWS.index(m), stand)
        f = Image.fromarray(f if m == d else f[:, ::-1])
        o.paste(f, (i % 4 * 64, i // 4 * 72 + 4), f)
    o.resize((2560, 1440), 0).save(A.out)
    t, keep, x = words(A.kind, A.clothes, A.shoes)
    open(os.path.splitext(A.out)[0] + '.txt', 'w').write('IMAGE 1 is a pixel-art sheet on flat #FF00FF magenta: 2 rows x 4 columns, a blank doll mannequin standing in 8 directions.\nEdit IMAGE 1: put ONLY these new clothes on the doll in all 8 cells: %s. The design is identical in every cell and correct for each direction: front details only where the front is visible, back details only where the back is visible. It hugs the slim doll with about 1 pixel of volume. %s Everything else stays visible and pixel-for-pixel identical to IMAGE 1: %s. ' % (t, x, keep) + END % '256 x 144')
    print('send', A.out, 'and its .txt, format 16:9, 2K')


def sides(A):
    im = Image.open(A.painted).convert('RGB')
    g = Image.fromarray(np.asarray(im.filter(ImageFilter.MedianFilter(3)))).resize((256, 144), 0) if im.width >= 1300 else im.resize((256, 144), 0)
    o = Image.new('RGB', (256, 144), MG)
    for (c, r), (x, y) in zip(((0, 0), (1, 0), (2, 0), (3, 0), (0, 1)), ((0, 0), (64, 0), (128, 0), (0, 72), (64, 72))):      # S SE E above, NE N below
        o.paste(g.crop((c * 64, r * 72, c * 64 + 64, r * 72 + 72)), (x + 32, y))
    o.resize((2560, 1440), 0).save(A.out)
    print('saved', A.out)


def sheet(A):
    b, o = body(), Image.new('RGB', (360, 480), MG)
    for r in range(7):
        for c in range(8):
            f = Image.fromarray(cell(b, r, c)[:, CX:CX + CW])
            o.paste(f, (c * CW, r * CH + UP), f)
    o.resize((360 * Z, 480 * Z), 0).save(A.out)
    t, keep, x = words(A.kind, A.clothes, A.shoes)
    look = ('8 walking frames from the front (first doll in the top row of IMAGE 2)', '8 walking frames, three-quarter front view facing lower-right (middle doll in the top row of IMAGE 2)', '8 walking frames, exact side view facing right (last doll in the top row of IMAGE 2)',
            '8 walking frames, three-quarter BACK view facing upper-right (first doll in the bottom row of IMAGE 2)', '8 walking frames exactly from behind (second doll in the bottom row of IMAGE 2)',
            '8 everyday poses, three-quarter front view: sitting, lounging, standing, crouching', '8 everyday poses, three-quarter BACK view: working, reaching, bending, sitting, crouching, carrying')
    open(os.path.splitext(A.out)[0] + '.txt', 'w').write('IMAGE 1 is a pixel-art sheet on flat #FF00FF magenta: 7 rows x 8 columns of one blank doll mannequin: ' + '; '.join('row %d = %s' % (i + 1, l) for i, l in enumerate(look))
        + '. IMAGE 2 is only a clothing reference: the same doll wearing the clothes, seen from 5 sides. Never copy the layout or the standing poses of IMAGE 2. In all 56 cells of your picture the doll keeps the direction, head, pose and place of IMAGE 1.\nEdit IMAGE 1: put ONLY the clothes of IMAGE 2 on the doll in all 56 cells: %s. Copy design, colours, size, outline and tiny pixel details exactly; they follow the arms, body and legs of each cell of IMAGE 1, complete and without gaps. %s Every doll pixel that is not covered stays pixel-for-pixel identical to IMAGE 1: %s. Sleeves keep the same length in every cell. Hands and arms that are in front stay in front. Anything one-sided (bag, tail tip, pocket, logo, bow end) stays on the SAME side of the body in all cells, never flipped. ' % (t, x, keep) + END % '360 x 480')
    print('send', A.out, 'and the five sides with its .txt, format 3:4, 2K')


def fetch(med, b, r, c):
    """one cell of the painted sheet, moved so that the head lies exactly on the head of the body"""
    h, w = med.shape[:2]
    px, py, v = w / 360, h / 480, b[..., 3] > 0
    Y, X = np.nonzero(v | ndi.binary_dilation(v, CROSS))
    k = Y < np.flatnonzero(v.any(1))[0] + 19
    Y, X = Y[k], X[k]
    want = np.where(v[Y, X][:, None], b[Y, X, :3], MG).astype(int)
    cy, cx, n, best = r * CH + UP, c * CW - CX, int(2.4 * px), None
    for dy in range(-n, n + 1):
        for dx in range(-n, n + 1):
            q = med[((cy + Y + .5) * py + dy).astype(int).clip(0, h - 1), ((cx + X + .5) * px + dx).astype(int).clip(0, w - 1)]
            e = np.abs(q - want).max(1).clip(0, 120).mean() + .15 * (abs(dx) + abs(dy))
            if best is None or e < best[0]:
                best = (e, dy, dx)
    ys = ((cy + np.arange(64) + .5) * py + best[1]).astype(int).clip(0, h - 1)
    xs = ((cx + np.arange(64) + .5) * px + best[2]).astype(int).clip(0, w - 1)
    g = med[np.ix_(ys, xs)].astype(int).copy()
    g[:, :CX] = g[:, CX + CW:] = MG
    R, G, B = g[..., 0], g[..., 1], g[..., 2]
    bg = (np.minimum(R, B) - G > 55) & (R > 120) & (B > 105)
    rim = ~bg & ndi.binary_dilation(bg, CROSS) & (np.minimum(R, B) - G > 45) & (B > G + 45) & (B > R * .62)
    g[rim] = (96, 44, 48)                                          # magenta that ran into the outline
    a = np.dstack([g, np.where(bg, 0, 255)]).astype('u1')
    a[bg] = 0
    return a


def parts(m, least=1, s=FULL):
    l, n = ndi.label(m, s)
    return [l == i for i in range(1, n + 1) if (l == i).sum() >= least]


def finish(a, m, b, span):
    """closes small holes, hides a turquoise rim behind the outline, evens the outline out"""
    for p in parts((a[..., 3] > 0) & ~m, s=CROSS):
        if p.sum() <= 14 and not teal(a)[p].any() and np.flatnonzero(p.any(1))[0] >= 21:
            m = m | p
    m = np.any([np.zeros_like(m)] + parts(m, 5), 0)
    c = np.where(m[..., None], a, 0).astype('u1')
    t = teal(b) & ~m
    t[:span[0]] = t[span[1]:] = False
    near = lambda q: ndi.convolve(q.astype(int), CROSS.astype(int), mode='constant') - q
    for _ in range(2):
        k = t & (near(m) >= 2)
        c[k] = (*INK, 255); m = m | k; t &= ~k
    k = ndi.binary_propagation(t & ndi.binary_dilation(m, CROSS), CROSS, mask=t)
    if k.sum() < 12:
        c[k] = (*INK, 255); m = m | k
    e = m & (near(m) < 4) & (lum(c) < 105)
    c[e, :3] = (c[e, :3] * .5 + np.array(INK) * .5).astype('u1')
    return c


def few(a, k):
    """at most k tones, chosen in one go for the whole sheet"""
    m = a[..., 3] > 0
    if not m.any():
        return a
    p = Image.fromarray(a[m][None, :, :3]).quantize(k, Image.Quantize.MEDIANCUT, dither=0)
    a[m, :3] = np.array(p.convert('RGB'))[0]
    return a


def cut(A):
    b, med = body(), np.asarray(Image.open(A.painted).convert('RGB').filter(ImageFilter.MedianFilter(3)))
    if abs(med.shape[1] / med.shape[0] - .75) > .02:
        sys.exit('the painted sheet is %d x %d, not 3:4: is it the answer to "sheet"?' % (med.shape[1], med.shape[0]))
    out, foot, bad, info, look = np.zeros((448, 512, 4), 'u1'), np.zeros((448, 512, 4), 'u1'), [], [], []
    rows, files = [int(x) - 1 for x in A.rows.split(',')] if A.rows else list(range(7)), [A.out, os.path.splitext(A.out)[0] + '_shoes.png'][:2 if A.kind == 'top' else 1]
    if A.rows and not (set(rows) <= set(range(7)) and all(os.path.exists(f) for f in files)):
        sys.exit('--rows takes numbers from 1 (S) to 7 (poses back) and lays them into a layer that is there already: %s' % ' '.join(files))
    old = [np.asarray(Image.open(f).convert('RGBA')).copy() if A.rows else None for f in files]
    head0 = np.flatnonzero(cell(b, 1, 2)[..., 3].any(1))[0]
    for r in rows:
        moved, area, head, tone, chest = [], [], [], [], []
        for c in range(8):
            B = cell(b, r, c); a = fetch(med, B, r, c); v = B[..., 3] > 0
            top = np.flatnonzero(v.any(1))[0]; low = np.flatnonzero(v.any(1))[-1] - 5
            d = np.abs(a[..., :3].astype(int) - B[..., :3]).max(-1)
            chest.append(a[top + 20:top + 38, 26:39, :3].astype(float))
            m = (a[..., 3] > 0) & ((d > 30) | ~v) & ~teal(a)
            m[:max(0, dict(top=18, bottom=30, set=18)[A.kind] + (top - head0 if r > 4 else 0))] = False
            m = np.any([np.zeros_like(m)] + parts(m, 12, CROSS), 0)
            s = np.zeros_like(m)
            if A.kind == 'top':                                    # what lies at the feet are the shoes
                for p in parts(m):
                    y = np.flatnonzero(p.any(1))
                    if y[0] >= low - 9:
                        s |= p
                    elif y[-1] >= low + 2:
                        q = p.copy(); q[:low - 2] = False; s |= q
                m = m & ~s
            f = finish(a, m, B, (0, 64) if r > 4 else dict(top=(20, 38), bottom=(38, 56), set=(20, 56))[A.kind])
            cell(out, r, c)[:] = f
            g = np.where(np.any([np.zeros_like(s)] + parts(s, 4), 0)[..., None], a, 0).astype('u1')
            cell(foot, r, c)[:] = g
            w = (f[..., 3] > 0) | (g[..., 3] > 0); free = v & ~ndi.binary_dilation(w, CROSS, 2)
            moved.append(int((free & ~((a[..., 3] > 0) & (d < 48))).sum())); area.append(int((f[..., 3] > 0).sum()))
            h = slice(top, top + 19); head.append(int((((a[..., 3] > 0) != v)[h] | ((d > 60) & v)[h]).sum()))
            k = (f[..., 3] > 0) & (lum(f) > 60); tone.append(f[k][:, :3].mean(0) if k.any() else np.zeros(3))
        info.append((r, moved, area, head, np.mean(tone, 0)))
        two = np.abs(np.mean(chest[:4], 0) - np.mean(chest[4:], 0)).mean()
        if r < 2 and two > 14:
            look.append('%s: cells 5 to 8 look different on the chest than cells 1 to 4 (%.0f). Do they show the BACK of the garment? This was the most frequent mistake' % (ROWS[r], two))
    tones = [i[4] for i in info]
    if A.rows:                                                     # measured against the rows that stay
        q = [old[0][r * 64:r * 64 + 64] for r in range(7) if r not in rows] or [out]
        tones = [x[(x[..., 3] > 0) & (lum(x) > 60)][:, :3].mean(0) for x in q]
    typical = np.median(tones, 0)
    for r, moved, area, head, tone in info:
        why = [w for w, no in (('the body itself was changed', max(moved) > 55), ('a piece is missing in one cell', min(area) < (.3 if r > 4 else .6) * np.median(area)), ('head drawn in another direction', max(head) > (60 if r > 4 else 30)), ('other colours than the other rows', np.abs(tone - typical).max() > 26)) if no]
        bad += [ROWS[r]] if why else []
        print('%-12s body moved %3d  smallest / usual cell %4d / %4d  head %3d  colour %3d  %s' % (ROWS[r], max(moved), min(area), np.median(area), max(head), np.abs(tone - typical).max(), 'ORDER AGAIN: ' + ', '.join(why) if why else 'ok'))
    for l in look:
        print('LOOK', l)
    for new, was, f, k in zip((out, foot), old, files, (56, 32)):
        if was is not None:
            for r in rows:
                was[r * 64:r * 64 + 64] = new[r * 64:r * 64 + 64]
            new = was
        Image.fromarray(few(new, k)).save(f, optimize=True)
    print('saved', A.out, '- a number does not see everything: run dress and look')
    sys.exit(bool(bad))


ORDER = dict(face=0, shoes=1, bottom=2, top=3, set=3, hair=4, hat=5)


def dressed(layers):
    def rank(p):
        n = os.path.splitext(os.path.basename(p))[0]
        if n.endswith('_shoes'):                                    # what "cut --kind top" writes beside the top
            return 1
        if n.split('_')[0] in ORDER:
            return ORDER[n.split('_')[0]]
        return 2 if (Image.open(p).convert('RGBA').getbbox() or (0, 0))[1] > 26 else 3      # another name: what begins below the chest are trousers or a skirt
    o = Image.fromarray(body())
    for p in sorted(layers, key=rank):
        im = Image.open(p).convert('RGBA')
        if im.size != o.size:
            sys.exit('%s has %d x %d pixels, the body %d x %d' % (p, *im.size, *o.size))
        o.alpha_composite(im)
    return o


def lifted(f, split):
    """everything above the row split one pixel higher. Hair that already touches the upper edge of the cell keeps its dark line"""
    o, edge = f.copy(), f[0, :, 3] > 0
    o[:split] = f[1:split + 1]
    o[0][edge] = f[0][edge]
    return o


def walking(a, d, c, plan):
    """one walking picture. Head, chest and arms come up one pixel together when a leg passes: a whole pixel for all layers at once, never a new drawing"""
    f, up = cell(a, ROWS.index(d), c).copy(), plan['lift'].get(d) or plan['lift']['all']
    if up[c]:
        f = lifted(f, plan['split'])
    return f


def act(A):
    """one picture per pose and breath, all laid over each other at the hip or the feet"""
    try:
        plan = [(n, float(s)) for n, s in (q.split(':') for q in A.plan.split())]
    except ValueError:
        sys.exit('write the action like this: "sit:2.4 sip:1.2 sit:3"')
    J = plan_of()
    POSES, split = J['poses'], J['split']
    odd = [n for n, _ in plan if n not in POSES]
    if odd:
        sys.exit('no such pose: %s. There are: %s' % (', '.join(odd), ' '.join(POSES)))
    seat = {POSES[n]['seated'] for n, _ in plan}
    if len(seat) > 1:
        sys.exit('poses on a seat and poses on the feet do not mix in one action: a game moves the figure to the seat in between. Make two actions')
    os.makedirs(A.outdir, exist_ok=True)
    seat, a, total = seat.pop(), np.array(dressed(A.layers)), sum(s for _, s in plan)
    root = (32, 45) if seat else (32, 58)
    breath = total / max(1, round(total / 3.4)) / 2                         # about 1.7 s up, 1.7 s down, and whole breaths in every round
    prop = Image.open(A.prop).convert('RGBA') if A.prop else None
    F, order, ms = {}, [], []

    def frame(n, b):
        q = POSES[n]
        r, c, (hx, hy), hold = q['row'], q['col'], q['root'], q['hand']
        f = cell(a, r, c).copy()
        if b and seat:                                                      # sitting: the head sinks one pixel; standing: head, chest and arms come up one
            top = np.flatnonzero(f[..., 3].any(1))[0]; u = f[top:top + 19].copy(); f[top:top + 19] = 0; k = u[..., 3] > 0; f[top + 1:top + 20][k] = u[k]
        elif b and 'crouch' not in n and 'bend' not in n:
            f = lifted(f, split)
        o = Image.new('RGBA', (64, 64)); im = Image.fromarray(f)
        if prop and hold:
            g = A.grip or (prop.width // 2, prop.height // 2)
            at = (max(0, hold[0] - g[0]), max(0, hold[1] - g[1]))
            if q['behind']:                                                 # seen from the back: the thing is held before the body, so the body hides it
                under = Image.new('RGBA', (64, 64)); under.alpha_composite(prop, at); under.alpha_composite(im); im = under
            else:
                im.alpha_composite(prop, at)
        o.alpha_composite(im, (max(0, root[0] - hx), max(0, root[1] - hy)), (max(0, hx - root[0]), max(0, hy - root[1])))
        return np.array(o)[:, ::-1] if A.left else np.array(o)

    t, cuts = 0., sorted({round(sum(s for _, s in plan[:i]), 4) for i in range(len(plan))} | {round(i * breath, 4) for i in range(int(round(total / breath)))})
    for i, t in enumerate(cuts):
        end = cuts[i + 1] if i + 1 < len(cuts) else total
        n, u = next(n for j, (n, _) in enumerate(plan) if t < sum(s for _, s in plan[:j + 1]) - 1e-6), int((t + 1e-6) / breath) % 2
        if end - t < .02:
            continue
        k = (n, u)
        if k not in F:
            F[k] = (len(F), frame(n, u))
        order.append(F[k][0]); ms.append(int(round((end - t) * 1000)))
    P = [f for _, f in sorted(F.values(), key=lambda q: q[0])]
    film = []
    for i, f in enumerate(P):
        Image.fromarray(f).save(os.path.join(A.outdir, '%s_%d.png' % (A.name, i)))
    for i in order:
        g = Image.new('RGB', (64, 64), (150, 168, 140)); s = Image.fromarray(P[i]); g.paste(s, (0, 0), s); film.append(g.resize((256, 256), 0))
    film[0].save(os.path.join(A.outdir, A.name + '.gif'), save_all=True, append_images=film[1:], duration=ms, loop=0)
    x = 63 - root[0] if A.left else root[0]
    json.dump(dict(name=A.name, w=64, h=64, frames=len(P), order=order, ms=ms, root='hip on the seat' if seat else 'feet on the floor', anchor=[x, root[1]]), open(os.path.join(A.outdir, A.name + '.json'), 'w'))
    print('%d pictures, %d steps, %.1f s a round, anchor %s (%s)' % (len(P), len(order), total, [x, root[1]], 'hip on the seat' if seat else 'feet on the floor'))


def eight(a, plan, out):
    """the figure as a place wants it: one sheet that walks (rows S SE E NE N NW W SW, eight pictures of a step), one that sits, from the front or from behind"""
    side = (('S', 0), ('SE', 0), ('E', 0), ('NE', 0), ('N', 0), ('NE', 1), ('E', 1), ('SE', 1))
    turn = lambda f, mirrored: f[:, ::-1] if mirrored else f
    pose = lambda n: cell(a, plan['poses'][n]['row'], plan['poses'][n]['col'])
    walk = [np.concatenate([turn(walking(a, d, c, plan), m) for c in range(8)], 1) for d, m in side]
    sit = [turn(pose('sit_back' if 'N' in d else 'sit'), m) for d, m in side]
    os.makedirs(out, exist_ok=True)
    for n, q in (('walk', walk), ('sit', sit)):
        Image.fromarray(np.concatenate(q)).save(os.path.join(out, 'figure_%s.png' % n), optimize=True)
    print('saved', os.path.join(out, 'figure_walk.png'), 'and figure_sit.png')


def dress(A):
    os.makedirs(A.outdir, exist_ok=True)
    o = dressed(A.layers)
    o.save(os.path.join(A.outdir, A.name + '.png'), optimize=True)
    a, film, plan = np.array(o), [], plan_of()
    for c in range(8):
        line = []
        for d in ('S', 'SE', 'E', 'NE', 'N'):
            f = walking(a, d, c, plan)
            line.append(f)
            if d == 'SE':
                Image.fromarray(f).save(os.path.join(A.outdir, '%s_SE_%d.png' % (A.name, c)))
        g = Image.new('RGB', (320, 64), (150, 168, 140)); s = Image.fromarray(np.concatenate(line, 1)); g.paste(s, (0, 0), s)
        film.append(g.resize((1280, 256), 0))
    film[0].save(os.path.join(A.outdir, A.name + '_walk.gif'), save_all=True, append_images=film[1:], duration=95, loop=0)
    print('saved', os.path.join(A.outdir, A.name + '.png'), 'and', A.name + '_walk.gif (10.5 pictures a second)')
    if A.scene:
        eight(a, plan, A.scene)


def practise(A):
    """the dressed body on the card of "sheet", a little soft and noisy like a picture that comes back from a painter"""
    b, o, rs = np.array(dressed(A.layers)), Image.new('RGB', (360, 480), MG), np.random.RandomState(1)
    for r in range(7):
        for c in range(8):
            f = Image.fromarray(cell(b, r, c)[:, CX:CX + CW])
            o.paste(f, (c * CW, r * CH + UP), f)
    q = np.asarray(o.resize((360 * Z, 480 * Z), 0).filter(ImageFilter.GaussianBlur(.8))).astype(float)
    Image.fromarray((q + rs.randn(*q.shape) * 3).clip(0, 255).astype('u1')).save(A.out)
    print('saved', A.out, '- now try: cut', A.out, 'OUT.png --kind ...')


def main():
    global BODY
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--body', default=BODY, help='folder with body.png and body.json')
    sub = ap.add_subparsers(dest='cmd', required=True)
    for n, f in (('design', design), ('sheet', sheet)):
        p = sub.add_parser(n); p.add_argument('out'); p.add_argument('--kind', required=True, choices=('top', 'bottom', 'set')); p.add_argument('--clothes', required=True); p.add_argument('--shoes', default=''); p.set_defaults(f=f)
    p = sub.add_parser('sides'); p.add_argument('painted'); p.add_argument('out'); p.set_defaults(f=sides)
    p = sub.add_parser('cut'); p.add_argument('painted'); p.add_argument('out'); p.add_argument('--kind', required=True, choices=('top', 'bottom', 'set')); p.add_argument('--rows', default='', help='1 to 7, separated by commas'); p.set_defaults(f=cut)
    p = sub.add_parser('dress'); p.add_argument('outdir'); p.add_argument('name'); p.add_argument('layers', nargs='+'); p.add_argument('--scene', default=''); p.set_defaults(f=dress)
    p = sub.add_parser('act'); p.add_argument('outdir'); p.add_argument('name'); p.add_argument('plan'); p.add_argument('layers', nargs='*'); p.add_argument('--prop'); p.add_argument('--grip', type=int, nargs=2); p.add_argument('--left', action='store_true'); p.set_defaults(f=act)
    p = sub.add_parser('practise'); p.add_argument('out'); p.add_argument('layers', nargs='+'); p.set_defaults(f=practise)
    A = ap.parse_args()
    BODY = A.body
    A.f(A)


if __name__ == '__main__':
    main()
