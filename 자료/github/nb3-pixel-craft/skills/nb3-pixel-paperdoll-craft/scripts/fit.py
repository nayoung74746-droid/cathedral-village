"""People and furniture: how high a seat has to be, where hip, feet and hands go, what is drawn before and what after, and a check for all of it.

  python3 fit.py sizes                                       seat, table, bed, counter and door for every body size, in pixels on the screen
  python3 fit.py demo OUTDIR                                 a small room: somebody comes in, sits down with a cup, gets up, goes to the counter.
                                                             room_grey.gif (the grey guide figure), room_dressed.gif (the same places, dressed), facings.png, room.json
  python3 fit.py own  PICTURE.png OUTDIR --seat 31 40 --ground 31 53 --dir SE [--front X Y W H ...] [--clothes LAYER.png ...]
                                                             your own chair: is it the right height? cuts it into back and front, puts somebody on it: NAME_back.png, NAME_front.png, NAME.json, NAME_try.png
  python3 fit.py check room.json                             floating, sinking, beside the seat, wrong direction, two on one seat, standing inside a thing, wrong order (exit code 1)
  python3 fit.py draw  room.json OUT.png [--clothes ...]     the room as a picture, every layer in its right place; without --clothes the grey figure
  python3 fit.py hands OUT.json                              left and right hand in all 56 cells, and whether the hand is before or behind the body

--seat: the pixel of the cushion where the middle of the bottom goes. --ground: the floor straight below it. --dir: where one looks when sitting there.
--front: rectangles of the picture that belong BEFORE the person (near arm rest, back of a chair seen from behind).
"""
import argparse, json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = os.path.join(HERE, '..', 'kit')
sys.path[:0] = [KIT, HERE]
import figure as F
import furniture as U
import paper_doll as P

DIRS, SLANT = U.DIRS, ('SE', 'NE', 'NW', 'SW')
LEFT = {'SW': 'SE', 'W': 'E', 'NW': 'NE'}                                  # these are mirrored
WARDROBE = os.path.join(HERE, '..', 'samples', 'wardrobe')
THINGS = os.path.join(HERE, '..', 'samples', 'things')
OUTFIT = lambda *n: [os.path.join(WARDROBE, q + '.png') for q in n]
BACKS = dict(sit='sit_back', sip='sit_back', read='sit_back', reach='work_back', crouch='crouch_back')
SEAT_PX = lambda size='studio_64': int(round(U.sizes(size)['seat'] * U.COS))
GRASS, FLOOR = (150, 168, 140), ((222, 190, 150), (211, 177, 136))


# ------------------------------------------------------------------ the person
class Doll:
    """a dressed sheet. cell(pose, dir, step) -> picture, and the pixel of it that stays in place: the hip when seated, else the feet"""
    def __init__(s, layers):
        s.a, s.plan, s.hands = np.array(P.dressed(layers)), P.plan_of(), hands()['cells']

    def raw(s, pose, d, step, breath):
        """picture, point that stays, how many rows it was lifted, hands. Drawn for the right-looking side"""
        side = LEFT.get(d, d)
        if pose == 'walk':
            r, c = P.ROWS.index(side), step % 8
            return P.walking(s.a, side, c, s.plan), (32, 58), (s.plan['lift'].get(side) or s.plan['lift']['all'])[c], s.hands[r][c]
        if pose == 'stand':
            r, c = P.ROWS.index(side), s.plan['stand']
            return lifted(P.cell(s.a, r, c), breath, s.plan), (32, 58), breath, s.hands[r][c]
        if d not in SLANT:
            raise ValueError('%s looks to %s: poses are drawn for SE, SW, NE and NW only' % (pose, d))
        q = s.plan['poses'][BACKS.get(pose, pose) if 'N' in d else pose]
        if q['behind'] != ('N' in d):
            raise ValueError('%s is drawn from the other side, not for %s' % (pose, d))
        return P.cell(s.a, q['row'], q['col']).copy(), tuple(q['root']), 0, s.hands[q['row']][q['col']]

    def cell(s, pose, d, step=0, prop=None, breath=0):
        f, root, up, hold = s.raw(pose, d, step, breath)
        im = Image.fromarray(f)
        if prop:                                                           # (picture, its pixel that lies in the hand, which hand)
            pic, grip, which = prop
            x, y, before = hold[which]
            o = Image.new('RGBA', (64, 64)); at = (max(0, x - grip[0]), max(0, y - up - grip[1]))
            for k, xy in ((im, (0, 0)), (pic, at)) if before else ((pic, at), (im, (0, 0))):
                o.alpha_composite(k, xy)
            im = o
        if d in LEFT:
            im, root = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT), (63 - root[0], root[1])
        return im, root


class Grey(Doll):
    """the grey guide figure in the same poses, drawn by code: no clothes needed, and it can sit in all 8 directions"""
    def __init__(s):
        s.plan, s.known = P.plan_of(), {}

    def raw(s, pose, d, step, breath):
        pose = BACKS.get(pose, pose) if 'N' in d else pose                 # as the dressed one
        side = LEFT.get(d, d); k = (pose, side, step % 8 if pose == 'walk' else 0)
        if k not in s.known:
            yaw = U.YAW[side]
            J = F.step(k[2] if pose == 'walk' else s.plan['stand'], side in 'SN') if pose in ('walk', 'stand') else F.joints(**F.POSES[pose])
            R = F.Raster(); F.body(R, J, yaw, grey=True)
            o = R.draw(True)[0]
            eyes = F.face(o, J, yaw); dark = (eyes[..., 3] > 0) & (eyes[..., :3].sum(-1) < 200)
            o[dark] = eyes[dark]
            s.known[k] = o, hand_of(J, yaw, R)
        o, hold = s.known[k]
        up = (s.plan['lift'].get(side) or s.plan['lift']['all'])[step % 8] if pose == 'walk' else breath if pose == 'stand' else 0
        return lifted(o, up, s.plan), (32, 45) if pose in F.SEATED else (32, 58), up, hold


def lifted(f, up, plan):
    return P.lifted(f, plan['split']) if up else f.copy()


def hand_of(J, yaw, R):
    """each hand: its pixel, and whether we see it (then a thing in it is drawn after the body, else before)"""
    q = {}
    for i, n in enumerate(('left', 'right')):
        x, y = F.spot(J['arm'][i][2], yaw)
        q[n] = [x, y, bool(R.part[y, x] == F.ARM + i)]
    return q


def hands():
    """cells[row][column] = {left: [x, y, before the body?], right: ...}. Mirrored cells: x -> 63 - x, and left is right"""
    out = [[None] * 8 for _ in range(7)]
    for r, c, J, yaw, straight in F.cells():
        R = F.Raster(); F.body(R, J, yaw)
        out[r][c] = hand_of(J, yaw, R)
    return dict(note='pixels of the 64 x 64 cell; one row higher in the walking pictures that are lifted (lift in body.json)', cells=out)


# ------------------------------------------------------------------ the floor: from the screen to the axes of a piece
def local(p, at, yaw):
    """where the point p of the floor lies, seen from a piece that stands at `at`: (to the left of its sitter, before its sitter)"""
    q, w = math.sin(math.radians(yaw)), math.cos(math.radians(yaw))
    x, z = p[0] - at[0], (p[1] - at[1]) / U.SIN
    return x * w - z * q, x * q + z * w


def nearer(p, at, area, yaw):
    """is somebody who stands at p drawn after the piece? True, False, or None when p lies inside of it"""
    q, w = math.sin(math.radians(yaw)), math.cos(math.radians(yaw))
    x, z = local(p, at, yaw)
    side = [(x - area[1], -q), (area[0] - x, q), (z - area[3], w), (area[2] - z, -w)]      # how far beyond this side of the ground it covers; does the side look at us?
    ways = [v for far, v in side if far >= 0 and abs(v) > .01]
    return max(ways) > 0 if ways else (None if all(far < 0 for far, _ in side) else False)


def corners(i, at):
    a, yaw = i['area'], math.radians(U.YAW[i['dir']])
    return [(at[0] + z * math.sin(yaw) + x * math.cos(yaw), at[1] + (z * math.cos(yaw) - x * math.sin(yaw)) * U.SIN) for x in a[:2] for z in a[2:]]


def order(room, facts):
    """groups from back to front: a piece with everybody who uses it, or one person. No single "sort by y" is right for long things: this compares them side by side"""
    G = [dict(piece=k, users=[]) for k in range(len(room['pieces']))]
    for n, p in enumerate(room['people']):
        host = p.get('on', [None])[0]
        G[host]['users'].append(n) if host is not None else G.append(dict(person=n))
    def after(a, b):                                                       # must a be drawn after b?
        if 'person' in a and 'person' in b:
            return room['people'][a['person']]['at'][1] > room['people'][b['person']]['at'][1]
        if 'person' in a:
            q = room['pieces'][b['piece']]; i = facts[q['piece']]
            return nearer(room['people'][a['person']]['at'], q['at'], i['area'], U.YAW[i['dir']]) is not False
        if 'person' in b:
            return not after(b, a)
        qa, qb = (room['pieces'][k['piece']] for k in (a, b))
        ia, ib = facts[qa['piece']], facts[qb['piece']]
        for me, mine, it, its, yes in ((qa, ia, qb, ib, True), (qb, ib, qa, ia, False)):          # all of one lies beyond one side of the other
            q, w = math.sin(math.radians(U.YAW[its['dir']])), math.cos(math.radians(U.YAW[its['dir']]))
            L = [local(c, it['at'], U.YAW[its['dir']]) for c in corners(mine, me['at'])]
            r = its['area']
            for far, v in ((min(x for x, _ in L) - r[1], -q), (r[0] - max(x for x, _ in L), q), (min(z for _, z in L) - r[3], w), (r[2] - max(z for _, z in L), -w)):
                if far >= -1.5 and abs(v) > .01:
                    return yes if v > 0 else not yes
        return qa['at'][1] > qb['at'][1]
    out, rest = [], sorted(G, key=lambda g: (room['pieces'][g['piece']] if 'piece' in g else room['people'][g['person']])['at'][1])
    while rest:
        k = next((g for g in rest if not any(after(g, o) for o in rest if o is not g)), rest[0])
        out.append(k); rest.remove(k)
    return out


def steps(room, facts):
    """the drawing list: ('back', piece), ('person', n), ('front', piece)"""
    out = []
    for g in order(room, facts):
        if 'person' in g:
            out.append(['person', g['person']]); continue
        out.append(['back', g['piece']])
        out += [['person', n] for n in sorted(g['users'], key=lambda n: room['people'][n]['at'][1])]
        out.append(['front', g['piece']])
    return out


# ------------------------------------------------------------------ checks
def check(room, facts):
    """everything that looks wrong, in words. room: pieces (piece, at = the pixel of the ground under its hip point) and people (pose, dir, at = hip when seated, else feet; on = [piece, seat])"""
    bad, taken, POSES = [], {}, P.plan_of()['poses']
    want = SEAT_PX(room.get('size', 'studio_64'))
    for n, p in enumerate(room['people']):
        who = p.get('name', 'person %d' % n)
        x, y = p['at']
        if p['pose'] not in ('walk', 'stand') and p['pose'] not in POSES:
            bad.append('%s: there is no pose %s' % (who, p['pose'])); continue
        seated = p['pose'] in POSES and POSES[p['pose']]['seated']
        if room.get('figure') != 'grey' and p['pose'] not in ('walk', 'stand') and p['dir'] not in SLANT:
            bad.append('%s: %s has no picture that looks to %s. Turn the seat to SE, SW, NE or NW' % (who, p['pose'], p['dir']))
        if seated:
            near = []
            for k, q in enumerate(room['pieces']):
                i = facts[q['piece']]
                for m, s in enumerate(i['seats']):
                    hip = [q['at'][j] - i['foot'][j] + s['hip'][j] for j in (0, 1)]
                    near.append((abs(x - hip[0]) + abs(y - hip[1]), k, m, hip, s, q))
            if p.get('on'):
                near = [v for v in near if [v[1], v[2]] == list(p['on'])]
            if not near or min(near, key=lambda v: v[0])[0] > 24:
                bad.append('%s: sits, but there is no seat here' % who); continue
            _, k, m, hip, s, q = min(near, key=lambda v: v[0])
            if y < hip[1] - 1:
                bad.append('%s: floats %d px above the %s' % (who, hip[1] - y, q['piece']))
            if y > hip[1] + 1:
                bad.append('%s: sinks %d px into the %s' % (who, y - hip[1], q['piece']))
            if abs(x - hip[0]) > 2:
                bad.append('%s: sits %d px beside the seat of the %s' % (who, abs(x - hip[0]), q['piece']))
            if p['dir'] != s['dir']:
                bad.append('%s: looks to %s, the %s to %s' % (who, p['dir'], q['piece'], s['dir']))
            high = s['ground'][1] - s['hip'][1]
            if abs(high - want) > 2:
                bad.append('%s: the seat of the %s is %d px high, the legs need %d: the feet %s' % (who, q['piece'], high, want, 'hang in the air' if high > want else 'go into the floor'))
            if (k, m) in taken:
                bad.append('%s: %s sits there already' % (who, taken[k, m]))
            taken[k, m] = who
        else:
            for q in room['pieces']:
                i = facts[q['piece']]
                if not i.get('way') and nearer((x, y), q['at'], i['area'], U.YAW[i['dir']]) is None:
                    bad.append('%s: stands inside the %s' % (who, q['piece']))
    if room.get('order'):                                                  # the list a game really draws: is it right?
        L = [tuple(q) for q in room['order']]
        for n, p in enumerate(room['people']):
            who = p.get('name', 'person %d' % n)
            if p.get('on') and not (('back', p['on'][0]) in L and ('front', p['on'][0]) in L and L.index(('back', p['on'][0])) < L.index(('person', n)) < L.index(('front', p['on'][0]))):
                bad.append('%s: has to be drawn after the back layer and before the front layer of the %s' % (who, room['pieces'][p['on'][0]]['piece']))
            for k, q in enumerate(room['pieces']):
                i = facts[q['piece']]
                if p.get('on') or i.get('way') or nearer(p['at'], q['at'], i['area'], U.YAW[i['dir']]) is None:
                    continue
                late = L.index(('person', n)) > L.index(('front', k)) if nearer(p['at'], q['at'], i['area'], U.YAW[i['dir']]) else L.index(('person', n)) < L.index(('back', k))
                if not late:
                    bad.append('%s: wrong order with the %s' % (who, q['piece']))
    return bad


# ------------------------------------------------------------------ drawing
class Kit:
    """the pictures and facts of all pieces: made by code when first asked for, or read from a folder with NAME.json"""
    def __init__(s, more=None):
        s.facts, s.pic, s.more = {}, {}, more or {}

    def __getitem__(s, n):
        if n not in s.facts:
            if n in s.more:
                f = s.more[n]; i = json.load(open(f, encoding='utf8')); d = os.path.dirname(f)
                s.pic[n] = tuple(Image.open(os.path.join(d, i[k])).convert('RGBA') for k in ('back', 'front'))
            else:
                b, f, i = U.build(*n.rsplit('_', 1)); s.pic[n] = (b, f)
                if n.startswith('door'):
                    i['way'] = True
            s.facts[n] = i
        return s.facts[n]


def shadow(o, x, y, rx=9, ry=4):
    m = Image.new('L', o.size); ImageDraw.Draw(m).ellipse((x - rx, y - ry, x + rx, y + ry), fill=70)
    o.paste(Image.new('RGB', o.size, (60, 34, 48)), (0, 0), m)


def floor(size, box=None):
    """2:1 boards; box: the floor covers only this diamond (x, y, how many tiles along SE, along SW)"""
    X, Y = np.meshgrid(np.arange(size[0]) + .5, np.arange(size[1]) + .5)
    u, v = (X - box[0]) / 2 + (Y - box[1]), (Y - box[1]) - (X - box[0]) / 2
    k = ((u // 16 + v // 16) % 2).astype(int)
    o = np.array(FLOOR, np.uint8)[k]
    o[~((u >= 0) & (u < box[2] * 16) & (v >= 0) & (v < box[3] * 16))] = GRASS
    return Image.fromarray(o)


def render(room, kit, dolls, base):
    o = base.copy()
    for p in room['people']:
        if not p.get('on') or kit[room['pieces'][p['on'][0]]['piece']].get('way'):
            shadow(o, *p['at'])
    for what, n in steps(room, kit):
        if what == 'person':
            p = room['people'][n]
            im, root = dolls[p.get('doll', 0)].cell(p['pose'], p['dir'], p.get('step', 0), p.get('prop'), p.get('breath', 0))
            o.paste(im, (p['at'][0] - root[0], p['at'][1] - root[1]), im)
        else:
            q = room['pieces'][n]; i = kit[q['piece']]
            im = kit.pic[q['piece']][what == 'front']
            o.paste(im, (q['at'][0] - i['foot'][0], q['at'][1] - i['foot'][1]), im)
        for t in room.get('things', []):
            if what == 'front' and t['on'] == n:
                o.paste(t['pic'], tuple(t['at']), t['pic'])
    return o


def hip(room, facts, k, m=0, what='hip'):
    q = room['pieces'][k]; i = facts[q['piece']]
    return [q['at'][j] - i['foot'][j] + i['seats'][m][what][j] for j in (0, 1)]


def way(a, b):
    """the direction that fits a step from a to b"""
    return DIRS[int(round(math.degrees(math.atan2(b[0] - a[0], (b[1] - a[1]) / U.SIN)) / 45)) % 8]


# ------------------------------------------------------------------ the example
def facings(out):
    """the grey figure on every seat from all 8 sides"""
    who, names = Grey(), ('stool', 'chair', 'sofa', 'bed')
    o = Image.new('RGB', (8 * 100, len(names) * 96), GRASS)
    for r, n in enumerate(names):
        for c, d in enumerate(DIRS):
            b, f, i = U.build(n, d); x, y = c * 100 + 50 - i['foot'][0], r * 96 + 74 - i['foot'][1]
            t = Image.new('RGBA', b.size); t.alpha_composite(b)
            for s in sorted(i['seats'], key=lambda s: s['hip'][1]):
                im, root = who.cell('sit', d); t.alpha_composite(im, (s['hip'][0] - root[0], s['hip'][1] - root[1]))
            t.alpha_composite(f); o.paste(t, (x, y), t)
    o.resize((o.width * 2, o.height * 2), 0).save(out)


def demo(A):
    os.makedirs(A.outdir, exist_ok=True)
    kit = Kit()
    grey = Grey()
    casts = dict(grey=[grey] * 3, dressed=[Doll(OUTFIT('face_calm', *n)) for n in (('shoes_leather', 'bottom_trousers', 'top_sweater', 'hair_bob'), ('shoes_leather', 'bottom_skirt', 'top_tee', 'hair_short'), ('shoes_leather', 'bottom_trousers', 'top_tee', 'hair_bob'))])
    cup, book = (Image.open(os.path.join(THINGS, n + '.png')).convert('RGBA') for n in ('cup', 'book'))
    CUP, BOOK = (cup, (3, 4), 'right'), (book, (6, 4), 'right')
    room = dict(size='studio_64', pieces=[dict(piece='door_SE', at=[100, 84]), dict(piece='chair_SE', at=[128, 132]), dict(piece='sofa_SW', at=[222, 92]), dict(piece='table_SE', at=[196, 178]), dict(piece='chair_NW', at=[222, 191]), dict(piece='counter_SW', at=[290, 128])], people=[])
    H = lambda k, m=0, what='hip': hip(room, kit, k, m, what)
    others = [dict(name='reader', doll=1, pose='read', dir='SW', on=[2, 0], at=H(2, 0), prop=BOOK), dict(name='neighbour', doll=2, pose='sit', dir='SW', on=[2, 1], at=H(2, 1)),
              dict(name='guest', doll=2, pose='sit', dir='NW', on=[4, 0], at=H(4)), dict(name='keeper', doll=1, pose='stand', dir='SW', at=[312, 117])]
    # she walks along straight lines, 9 pixels in each picture (up and down .5 as much on a 2:1 floor): 10.5 pictures a second
    spot = H(1, 0, 'stand')
    film, base = [], floor((360, 230), (180, 32, 11, 11))
    def shoot(me, ms, i):
        room['people'] = [dict(q, breath=(i // 18) % 2) for q in others] + [me]
        film.append(({n: render(room, kit, c, base) for n, c in casts.items()}, ms, dict(room, people=[dict(q) for q in room['people']]), check(room, kit)))
    def walk(points):
        a, s = list(points[0]), 0
        for b in points[1:]:
            d = way(a, b); L = math.hypot(b[0] - a[0], (b[1] - a[1]) / U.SIN); n = max(1, round(L / 9))
            for j in range(n):
                p = [int(round(a[t] + (b[t] - a[t]) * (j + 1) / n)) for t in (0, 1)]
                door = nearer(p, room['pieces'][0]['at'], kit['door_SE']['area'], U.YAW['SE']) is None
                shoot(dict(name='she', pose='walk', dir=d, step=s, at=p, prop=CUP, **(dict(on=[0]) if door else {})), 95, len(film)); s += 1
            a = list(b)
    seat = dict(name='she', dir='SE', on=[1, 0], at=H(1), prop=CUP)
    walk([[64, 66], [118, 93], [158, 113], [170, 131], spot])
    shoot(dict(name='she', pose='stand', dir='SE', at=spot, prop=CUP), 220, len(film))     # turned round, her back to the chair
    for pose, sec in (('sit', 1.7), ('sip', 1.1), ('sit', 1.7)):
        for _ in range(int(sec / .19)):
            shoot(dict(seat, pose=pose), 190, len(film))
    room_now = film[-1][2]
    shoot(dict(name='she', pose='stand', dir='SE', at=spot, prop=CUP), 260, len(film))     # up again, on the same spot
    walk([spot, [186, 131], [222, 131], [266, 140]])
    for _ in range(6):
        shoot(dict(name='she', pose='stand', dir='NE', at=[266, 140], prop=CUP), 190, len(film))
    walk([[266, 140], [222, 131], [170, 131], [158, 113], [118, 93], [64, 66]])
    faults = sorted({f for q in film for f in q[3]})
    for n in casts:                                                        # the same places twice: the grey figure, and the same people dressed
        pics = [q[0][n].resize((q[0][n].width * 2, q[0][n].height * 2), 0) for q in film]
        pal = pics[len(pics) // 3].quantize(128, dither=0)
        pics = [q.quantize(palette=pal, dither=0) for q in pics]
        pics[0].save(os.path.join(A.outdir, 'room_%s.gif' % n), save_all=True, append_images=pics[1:], duration=[q[1] for q in film], loop=0)
        render(room_now, kit, casts[n], base).resize((1080, 690), 0).save(os.path.join(A.outdir, 'room_%s.png' % n))
    facings(os.path.join(A.outdir, 'facings.png'))
    plain = dict(size=room['size'], pieces=room['pieces'], people=[{k: v for k, v in p.items() if k not in ('prop', 'breath', 'doll')} for p in room_now['people']])
    json.dump(dict(plain, order=steps(plain, kit)), open(os.path.join(A.outdir, 'room.json'), 'w'), indent=1)
    print('\n'.join(faults) or 'all good: %d pictures, everybody checked in each' % len(film))
    print('look at', ', '.join(os.path.join(A.outdir, n) for n in ('room_grey.gif', 'room_dressed.gif', 'facings.png')))
    return bool(faults)


# ------------------------------------------------------------------ a piece of your own
def own(A):
    im = Image.open(A.picture).convert('RGBA'); n = os.path.splitext(os.path.basename(A.picture))[0]
    os.makedirs(A.outdir, exist_ok=True)
    a = np.array(im); f = np.zeros(a.shape[:2], bool)
    for x, y, w, h in A.front or []:
        f[y:y + h, x:x + w] = True
    for k, m in (('back', ~f), ('front', f)):
        b = a.copy(); b[~m] = 0; Image.fromarray(b).save(os.path.join(A.outdir, '%s_%s.png' % (n, k)))
    q, yaw = U.sizes(A.size), math.radians(U.YAW[A.dir])
    dz = [int(round(q['spot'] * math.sin(yaw))), int(round(q['spot'] * math.cos(yaw) * U.SIN))]
    half, deep = q['one'] * .4, q['deep'] / 2
    i = dict(back=n + '_back.png', front=n + '_front.png', foot=A.ground, dir=A.dir, area=[-half, half, -deep, deep], seats=[dict(hip=A.seat, ground=A.ground, stand=[A.ground[0] + dz[0], A.ground[1] + dz[1]], dir=A.dir)])
    to = os.path.join(A.outdir, n + '.json'); json.dump(i, open(to, 'w'), indent=1)
    high, want, bad = A.ground[1] - A.seat[1], SEAT_PX(A.size), []
    if abs(high - want) > 2:
        bad.append('the seat is %d px high, this body needs %d: %s' % (high, want, 'the feet will hang. Draw the piece %d %% as large, or shorten its legs' % round(100 * want / high) if high > want else 'the feet will go into the floor. Draw the piece %d %% as large, or make its legs longer' % round(100 * want / max(1, high))))
    if abs(A.seat[0] - A.ground[0]) > 1:
        bad.append('--ground has to lie straight below --seat (the same x)')
    if not a[min(a.shape[0] - 1, max(0, A.seat[1])), min(a.shape[1] - 1, max(0, A.seat[0])), 3]:
        bad.append('--seat %d %d is an empty pixel of the picture' % tuple(A.seat))
    if A.dir not in SLANT:
        print('note: only the grey figure can sit looking to %s. Painted clothes have seated pictures for SE, SW, NE and NW' % A.dir)
    if 'N' in A.dir and not f.any():
        bad.append('seen from behind the back rest has to be drawn over the person: name it with --front X Y W H')
    if A.size == 'studio_64':
        kit, doll = Kit({n: to}), Doll(A.clothes) if A.clothes else Grey()
        W, Hh = im.width + 90, im.height + 90; at = [A.ground[0] + 45, A.ground[1] + 60]
        o = Image.new('RGB', (W * 3, Hh), GRASS)
        for k, pose in enumerate((None, 'sit', 'stand')):
            room = dict(pieces=[dict(piece=n, at=at)], people=[])
            if pose:
                room['people'] = [dict(pose=pose, dir=A.dir, at=hip(room, kit, 0, 0, 'hip' if pose == 'sit' else 'stand'), **(dict(on=[0, 0]) if pose == 'sit' else {}))]
            o.paste(render(room, kit, [doll], Image.new('RGB', (W, Hh), GRASS)), (k * W, 0))
        o.resize((o.width * 4, o.height * 4), 0).save(os.path.join(A.outdir, n + '_try.png'))
        print('look at', os.path.join(A.outdir, n + '_try.png'), '(empty, sitting, standing before it)')
    print('\n'.join(bad) or 'fits: seat %d px high, %s' % (high, to))
    return bool(bad)


def load(path):
    room = json.load(open(path, encoding='utf8')); d = os.path.dirname(os.path.abspath(path))
    return room, Kit({n: os.path.join(d, f) for n, f in room.get('own', {}).items()})


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = ap.add_subparsers(dest='cmd', required=True)
    s.add_parser('sizes')
    p = s.add_parser('demo'); p.add_argument('outdir')
    p = s.add_parser('hands'); p.add_argument('out')
    p = s.add_parser('check'); p.add_argument('room')
    p = s.add_parser('draw'); p.add_argument('room'); p.add_argument('out'); p.add_argument('--clothes', nargs='+')
    p = s.add_parser('own'); p.add_argument('picture'); p.add_argument('outdir'); p.add_argument('--seat', type=int, nargs=2, required=True); p.add_argument('--ground', type=int, nargs=2, required=True)
    p.add_argument('--dir', choices=DIRS, required=True); p.add_argument('--front', type=int, nargs=4, action='append'); p.add_argument('--size', choices=list(U.BODIES), default='studio_64'); p.add_argument('--clothes', nargs='+')
    A = ap.parse_args()
    if A.cmd == 'sizes':
        print('pixels on the screen     ' + ''.join('%12s' % n for n in U.BODIES))
        Q = [U.sizes(n) for n in U.BODIES]
        for k, t in (('seat', 'seat, above the floor'), ('table', 'table top'), ('counter', 'counter top'), ('bed', 'bed, hard frame'), ('door', 'door opening')):
            print('%-25s' % t + ''.join('%12d' % round(q[k] * U.COS) for q in Q))
        for k, t in (('one', 'room for one sitter'), ('deep', 'depth of a seat'), ('spot', 'hip to standing spot'), ('bed_long', 'length of a bed')):
            print('%-25s' % t + ''.join('%12s' % ('%d x %d' % (round(q[k] * .7071), round(q[k] * .3536))) for q in Q))
        print('heights: straight up. Lengths: along a slanting edge of the floor, so many pixels to the side x up or down')
    elif A.cmd == 'hands':
        json.dump(hands(), open(A.out, 'w')); print('saved', A.out)
    elif A.cmd == 'demo':
        sys.exit(demo(A))
    elif A.cmd == 'own':
        sys.exit(own(A))
    else:
        room, kit = load(A.room)
        if A.cmd == 'check':
            bad = check(room, kit); print('\n'.join(bad) or 'all good'); sys.exit(bool(bad))
        doll = Doll(A.clothes) if A.clothes else Grey()
        xs, ys = zip(*[q['at'] for q in room['pieces'] + room['people']])
        o = render(dict(room, people=[dict(p, doll=0) for p in room['people']]), kit, [doll], Image.new('RGB', (max(xs) + 80, max(ys) + 40), GRASS)); o.resize((o.width * 3, o.height * 3), 0).save(A.out); print('saved', A.out)


if __name__ == '__main__':
    main()
