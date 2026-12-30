"""Cliffs, stone walls and house fronts painted by hand: the cards for the painter and the way back. pvwall.py lays the result over the 3D shape.

  first    ./make.sh wall:cliffs=Cliff+Rock              the walls alone, in the morning light of the scene                  -> work/run/t_cliffs.npz
  python3 ../_kit/wallcard.py sketch work/run/t_cliffs work/wall [--colours x,y,w,h]      soft colour sketch of them           -> work/wall/sketch.png (look at it, pick the pieces)
           --colours: a box on the sunny side; its few tones serve for all of the wall, so that every piece comes out in one palette
           masonry and houses:  --faces stone_,stucco_,tile_,slate      every flat face of these materials keeps its light and shade in a few steps and loses its bricks and tiles;
           windows, doors and all that is not named stay as they are.   --without Rail:iron,Rail:brass      (object:material) a railing in front of the wall is taken out
  python3 ../_kit/wallcard.py card work/wall south 256,800,512,288 --what "the upper part of a sea cliff below a garden"     -> south.png (picture 1), south.txt, south.json
           --kind rock | masonry | house | place      [--more "..."] [--roof tile|slate] [--grass] [--rock "..."] [--style OUR.png] [--edges "left and lower"]
           several boxes = several small rocks on one card, --size 512x288 (16:9), 400x300 (4:3), 336x448 or 300x400 (3:4), 288x512 (9:16)
  python3 ../_kit/wallcard.py put work/wall south ANSWER.png [--side left|right|top|bottom]      side = where the finished neighbour lies   -> canvas.png
  python3 ../_kit/wallcard.py lay work/run/t_cliffs work/wall work/walls cliffs rock Cliff_south,Cliff_north [--also Meadow]       -> work/walls/walls.json
           kinds: rock (cliff with ledges), boulder (stones along a brook), stone (masonry, houses);   --but grass,iron,brass      materials of these objects that are not painted;   --no-lawn      leaves the lawns out that lay on the cards
  something that lies in ground which is finished already (path, jetty, slabs, a last bare spot): the painter sees everything that is done and one flat sketch in it
  python3 ../_kit/wallcard.py world work/run/t_base_morning work/walls work/path --missing Paths:#e2cba0 [--flat Water,Quay]      -> work/path/world.png; a flat colour, or HOME/sketch.png from "sketch" if there is one
           then  card work/path p1 x,y,512,288 --kind place --more "the garden path: ..."   put work/path p1 ANSWER.png --rim 9 --tones 44   (only the missing thing and a rim are taken)
           and   lay as above, or for a path in the lawn:  lay work/run/t_base_morning work/path work/walls path path Paths --mats garden_path
  a thing that moves (boat, balloon, cart): painted with pvown.py like any object, then
  python3 ../_kit/wallcard.py mover work/run/t_boat own/boat work/movers boat Boat [--but rope]      -> work/movers/: ./make.sh pixels live lays it over the boat's own pass in every light
  python3 ../_kit/wallcard.py lawn work/run/t_base_morning work/walls Lawn grass [--sheet ANSWER.png]      one drawn lawn for all level grass, no new picture needed
  then     ./make.sh pixels live                         every light gets the painted walls

Boxes are x,y,width,height in pixels of the sketch. A neighbour shares 80 pixels and more with what is painted already: its card then holds the finished part, and the text says so.
"""
import argparse, json, os, re, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
Z, MAG, SQ = 3, (255, 0, 255), np.ones((3, 3))
FORMAT = {'16:9': 16 / 9, '4:3': 4 / 3, '1:1': 1, '3:4': 3 / 4, '9:16': 9 / 16}          # what one can order; a card takes the nearest
ROCK = 'real weathered sandstone, honey and cream where the sketch is light, warm rose-brown in the half light, cool mauve-brown in the shade'
FRAME = '''Pixel art game scenery for one cosy game world: %(what)s. Image 1 is the piece to finish. %(state)s Image 2 %(style)s
Paint the finished rock over the whole sketch, same place, same size, same outline, on a plain flat #FF00FF background.%(edges)s
The rock: %(rock)s. It is built from many single rocks one can count: tall rounded pillars and stout buttresses that grow out of each other, big blocks stacked and wedged between them, stepped shoulders, deep narrow gaps in between. Every rock has its own form and size, rounded shoulders, broken corners, a lighter 1-pixel rim on its sunny upper left edge, two or three broad flat tones, dark plum lines in the gaps, soft layers running across it, one or two branching cracks, a few chips. A little moss in the joints.
%(grass)sClean clusters of pixels, clear shapes, no blur, no gradients, no soft halos, no camouflage patches, no noise, no dithering, no straight machine-cut edges, no bricks, no pattern that repeats.
One consistent square pixel grid, %(w)d squares wide and %(h)d squares high over the whole picture, large crisp square pixels, exactly the pixel size of both images. No pink, no text, no people, no water, no sky.'''
SOFT = 'It is only a rough colour sketch: it fixes the outline%s and where light and shade fall. Its soft colour patches are light and shade, not stones.'
HALF = 'A part of it is finished already: keep that part exactly as it is, pixel for pixel, and let the same rocks go on without any visible border. For the rest there is only a rough colour sketch: it fixes the outline%s and where light and shade fall. Its soft colour patches are light and shade, not stones.'
STATE = dict(masonry=('Its faces are still blank. ', 'A part of it is finished already (the part with drawn stones): keep that part exactly as it is, stone for stone, and let the same masonry go on from it without any visible border. The other faces are still blank. '),
             house=('Its roofs and walls are still blank. ', 'A part of it is finished already: keep that part exactly as it is and let the same work go on from it without any visible border. The other roofs and walls are still blank. '))
MASONRY = '''Pixel art game scenery for one cosy game world: %(what)s, seen from above in the 2:1 isometric view. Image 1 is the piece to finish: a plain colour sketch that fixes the outline, every edge, every step and where light and shade fall. %(state)sImage 2 shows finished stonework of the same world by the same artist: match how its stones, joints, outlines, wear and moss are drawn (only the stonework of image 2, nothing else in it).
Paint the finished stonework over the whole sketch: same place, same size, same outline, same edges, same light and shade, on a plain flat #FF00FF background.%(edges)s
The walls are real masonry laid by hand from pale limestone blocks. The courses run exactly parallel to the edges of each wall (two pixels across, one pixel down), low and high courses mixed (8 to 14 squares high), long and short blocks mixed (10 to 32 squares), joints never above each other. Every block is a stone of its own: its own tone out of three or four neighbouring tones, a light 1-pixel rim on its upper left, a darker lower edge, softly worn corners. Here and there a chipped corner, a short crack, a stone that stands out a little, a small repair with narrow stones, a faint damp streak below a ledge, a tuft of moss or a tiny fern in a joint, more moss and darker stones near the foot.
%(more)sBig squared corner stones at the outer corners. Copings, rims and pillar caps are separate thick stones with a light top face and a rounded front edge. Every step is a slab of its own with a light front edge and a shaded riser.
Colours of the sketch: lit faces warm cream and honey, faces in half light grey-beige, shade mauve-grey. Dark plum 1-pixel outlines, thin quiet joints a little darker than the stone, no black.
Clean clusters of pixels, clear shapes. No rows of equal bricks, no machine pattern, no blur, no gradients, no noise, no dithering, no railings, no text, no people, no water, no sky.
One consistent square pixel grid, %(w)d squares wide and %(h)d squares high over the whole picture, large crisp square pixels, the pixel size of both images. No pink.'''
HOUSE = '''Pixel art game scenery for one cosy game world: %(what)s, seen from above in the 2:1 isometric view. Image 1 is the piece to finish: a plain colour sketch that fixes the outline, every edge, every window, shutter, door and arch, and where light and shade fall. %(state)sImage 2 shows finished houses of the same world by the same artist: match how their roof tiles, slates, plaster, corner stones, frames, panes and outlines are drawn (nothing else of image 2).
Paint the finished house over the whole sketch: same place, same size, same outline, same windows and doors at the same places, same light and shade, on a plain flat #FF00FF background.%(edges)s
%(more)s
Walls: old lime plaster in two or three soft tones, a little darker under the eaves and near the ground, here and there a patch where the plaster has come off and small bricks or stones look out, a hair crack, a faint rain streak below a sill. Corner stones, sills, frames, arches and string courses are cut stone: every stone single, its own tone, a light upper left edge, a darker lower edge, quiet joints. Panes: deep blue-green glass with a light diagonal glint and a hint of a curtain, fine cream bars, a shaded reveal at the top. Shutters with thin slats, a lit edge and small iron hinges. Doors with panels, a brass knob and a worn stone step. A narrow gutter under the eaves and one downpipe at a corner.
Dark plum 1-pixel outlines outside, thin quiet inner lines, no black. Clean clusters of pixels, clear shapes. No blur, no gradients, no noise, no dithering, no machine pattern, no plants, no flower boxes, no lamps, no signs, no text, no people, no ground around the house, nothing new that sticks out of the outline.
One consistent square pixel grid, %(w)d squares wide and %(h)d squares high over the whole picture, large crisp square pixels, the pixel size of both images. No pink background.'''
PLACE = '''Pixel art game scenery for one cosy game world, seen from above in the 2:1 isometric view: %(what)s in even morning light. Image 1 is a finished picture in which one thing is still missing: where it belongs there is only a plain sketch%(state)s. Image 2 shows finished art of the same world and the craft. Everything else in image 1 is finished: keep all of it exactly as it is, pixel for pixel, at the same place.%(edges)s
Finish the missing thing at exactly its place, size and outline: %(more)s
No shadows of things that are not there, no people, no animals, no text. Nothing else is added. Whatever is #FF00FF in image 1 stays plain flat #FF00FF, water stays one flat plain colour.
Clean dark coloured outlines on things (never pure black), light 1-pixel edges on the upper left, three to four flat tones per material, clean clusters of pixels, no blur, no gradients, no noise, no dithering.
One consistent square pixel grid, %(w)d squares wide and %(h)d squares high over the whole picture, large crisp square pixels, the pixel size of image 1.'''
ROOF = dict(tile='Roof: hand-laid clay tiles in rows that follow the slope exactly, each tile a small rounded scale, in five warm tones from apricot to deep terracotta, mixed at random, some darker, a few slipped or chipped, a lighter row where the sun catches the edge; a proud row of ridge tiles; small patches of moss near the eaves. Dormers have the same tiles, white frames and a lead apron. ',
            slate='Roof: slates in rows that follow the slope exactly, each slate a small flat piece, in five cool tones from blue-grey to violet-grey, mixed at random, some with a light edge, a few slipped, a hint of moss near the eaves; ridges and hips of dull green copper with small seams. Dormers have the same slates, cream frames and a lead apron. ')
LAWN = '''Pixel art ground for one cosy game world. Image 1 shows finished art of the same world by the same artist. Paint only a LAWN, in exactly the manner of the lawns in image 1: the same greens, the same way the grass is drawn.
The lawn fills the whole frame from edge to edge, seen from above in the 2:1 isometric view, evenly lit by soft morning sun from the upper left. Nothing but grass: no path, no stones, no wall, no water, no tree, no shadow, no frame, no border.
How it is drawn: a calm base of one middle green (about #7DA954), broad quiet patches of a slightly lighter green (#97BE5A) and a slightly deeper green (#6A9A4C) that flow into each other with ragged grassy edges; on them, loosely scattered, small tufts of three to seven upright blades in the lighter and the darker green, some alone, some in little groups; very few tiny plants: a clover, two or three cream daisies, a yellow buttercup, each only a few pixels big. Two thirds of the lawn stay quiet. The same amount of detail everywhere, no large shapes, no rows, no pattern that repeats, so that the lawn could go on in every direction.
Clean clusters of pixels, flat tones, no blur, no gradients, no noise, no single speckled pixels, no dithering, no olive or yellow cast.
One consistent square pixel grid, 512 squares wide and 288 squares high over the whole picture, large crisp square pixels, the pixel size of image 1. No text, no people.'''
GRASS = 'The grass: every green place of the sketch is a grassy ledge, thick soft turf in three greens that hangs over the rock in uneven tufts with a light top rim and a dark underside, here and there a fern or a few tiny cream flowers.\n'
FIRST = 'shows finished stone, rocks and moss: match their craft exactly, as if the same artist painted this too, but in the colours described here.'
NEXT = 'shows a finished part of the same rocks from the same artist: match it exactly in the kind of rock, the size of the single rocks, the colours and the outlines.'


def alone(t):
    """the text of a first card for which there is no picture of the craft yet: what is said about image 2 goes"""
    t = re.sub(r' ?Image 2 .*?(described here\.|nothing else in it\)\.|nothing else of image 2\)\.|and the craft\.|the outlines\.)', '', t)
    t = t.replace('the pixel size of both images', 'the pixel size of image 1')
    if 'mage 2' in t or 'both images' in t:
        sys.exit('the text still speaks of a second picture: look at alone() in wallcard.py')
    return t


def green(a):
    c = a[..., :3].astype(float)
    return (a[..., 3] > 0) & (c[..., 1] > c[..., 0] + 10) & (c[..., 1] > c[..., 2] + 18)


def layer(run, tops):
    """the wall as the painter gets it: without flat bare tops, something else lies on them"""
    if not os.path.exists(run + '.png') or os.path.getmtime(run + '.png') < os.path.getmtime(run + '.npz'):
        subprocess.run([sys.executable, '-W', 'ignore', os.path.join(HERE, 'pixelize.py'), run + '.npz', run + '.png', '--look', 'day', '--alpha'], check=True)
    a = np.asarray(Image.open(run + '.png').convert('RGBA')).copy()
    if not tops:
        t = (np.load(run + '.npz')['Normal_Z'] > .85) & (a[..., 3] > 0) & ~green(a)
        t = ndi.binary_dilation(ndi.binary_opening(t, np.ones((3, 3))), np.ones((3, 3))) & ~green(a)
        lb, n = ndi.label(t)
        a[np.isin(lb, 1 + np.where(ndi.sum(t, lb, range(1, n + 1)) >= 500)[0])] = 0                 # a small bare ledge stays, only the lid goes
    m = a[..., 3] > 127
    lb, n = ndi.label(m, np.ones((3, 3)))
    m &= ~np.isin(lb, 1 + np.where(ndi.sum(m, lb, range(1, n + 1)) < 60)[0])
    return np.where(m[..., None], np.dstack([a[..., :3], np.full(m.shape, 255, np.uint8)]), 0).astype(np.uint8)


def faces(A, steps=(.16, .3, .5, .75, 1.05)):
    """masonry and houses: every flat face keeps its light and shade in a few steps, the blocks and tiles of the 3D texture are gone"""
    from flowback import lab, unlab
    im, z = layer(A.run, True), np.load(A.run + '.npz')
    names, g = {int(k): v for k, v in json.loads(str(z['names']))['mat'].items()}, lambda k, c: np.stack([z[k + '_' + q] for q in c], -1).astype(np.float32)
    named = lambda s: [i for i, v in names.items() if v.startswith(tuple(q for q in s.split(',') if q))] if s else []
    m, o, mat, n = im[..., 3] > 0, np.rint(z['ObjectIndex_X']).astype(int), np.rint(z['MaterialIndex_X']).astype(int), g('Normal', 'XYZ')
    L = (g('DiffuseDirect', 'RGB') + g('DiffuseIndirect', 'RGB')) @ np.array([.2126, .7152, .0722], np.float32)
    obs, off = {int(k): v for k, v in json.loads(str(z['names']))['obj'].items()}, np.zeros(m.shape, bool)
    for q in filter(None, A.without.split(',')):
        ob, _, ma = q.rpartition(':')
        off |= m & np.isin(mat, named(ma)) & (np.isin(o, [i for i, v in obs.items() if v.startswith(ob)]) if ob else True)
    if off.any():                                                        # what lies behind a railing is guessed from beside it
        off = ndi.binary_dilation(off, SQ) & m
        d, i = ndi.distance_transform_edt(~(m & ~off), return_indices=True)
        for q in (o, mat, L, n, im):
            q[off] = q[i[0], i[1]][off]
        m &= ~off | (d < 6)
    k = np.rint((n + 1) * 3).astype(int)
    face, num = o * 100000 + mat * 400 + k[..., 0] * 49 + k[..., 1] * 7 + k[..., 2], np.zeros(m.shape, np.float32)
    ys, xs = np.where(m)
    order = np.argsort(face[m], kind='stable')
    for q in np.split(order, np.flatnonzero(np.diff(face[m][order])) + 1):                         # the light, smoothed inside each face only
        y, x = ys[q], xs[q]
        b = np.s_[max(y.min() - 8, 0):y.max() + 9, max(x.min() - 8, 0):x.max() + 9]
        w = (face[b] == face[y[0], x[0]]) & m[b]
        t = ndi.gaussian_filter(np.where(w, np.maximum(L[b], 1e-3), 0), 2.2) / (ndi.gaussian_filter(w.astype(np.float32), 2.2) + 1e-6)
        if len(q) > 900:
            t = ndi.median_filter(np.where(w, t, np.median(t[w])), 9)
        num[b] = np.where(w, t, num[b])
    lev, out, blank = np.digitize(num, steps), im.copy(), named(A.faces)
    for M in blank:
        for l in range(len(steps) + 1):
            for top in (False, True):
                w = m & (mat == M) & (lev == l) & ((n[..., 2] > .7) == top)
                if w.sum() >= 12:
                    inner = w & ndi.binary_erosion(m, SQ)
                    c = np.percentile(lab(im[..., :3][inner if inner.sum() > 30 else w].astype(float)), 58, axis=0)
                    out[..., :3][w] = np.clip(unlab(c[None])[0], 0, 255)
    kept = sorted(((int((m & (mat == i)).sum()), v) for i, v in names.items() if i not in blank), reverse=True)
    print('blank now: %s' % ', '.join(names[i] for i in blank if (m & (mat == i)).any()))
    print('drawn as before: %s' % ', '.join('%s %d' % (v, c) for c, v in kept if c > 40))
    return np.where(m[..., None], out, 0).astype(np.uint8)


def sketch(A):
    """only the outline, the ledges and broad soft masses of light: a model painted over stays a pile of boxes"""
    from flowback import lab, unlab
    from scipy.cluster.vq import kmeans2
    if A.faces:
        return keep(A, faces(A))
    a = layer(A.run, A.tops)
    m, g, sq = a[..., 3] > 0, green(a), np.ones((3, 3))
    g = ndi.binary_opening(ndi.binary_closing(g, sq, iterations=2), sq)
    core = ndi.binary_erosion(m, sq, iterations=3) & ~g
    M = ndi.gaussian_filter(m.astype(float), 2.2) > .5
    G = (ndi.gaussian_filter(g.astype(float), 3.) > .47) & M

    def soft(k, s):
        w = ndi.gaussian_filter(k.astype(float), s) + 1e-6
        return np.stack([ndi.gaussian_filter(a[..., c] * k.astype(float), s) / w for c in range(3)], -1)
    o, near = np.zeros(a.shape, np.uint8), np.ones(m.shape, bool)
    if A.colours:                                                        # one set of colours for everything, taken where the light is best
        x, y, w, h = map(int, A.colours.split(','))
        near[:] = False
        near[y:y + h, x:x + w] = True
    for reg, src, k, s, n in ((M & ~G, core, m & ~g, 9, 7), (G, g, g, 3.6, 3)):
        if reg.sum() < 200 or src.sum() < 200:
            continue
        v = lab(soft(src, s))
        x = v[k & src & near] if (k & src & near).sum() > 2000 else v[k & src]
        c = kmeans2(x[np.random.default_rng(3).permutation(len(x))[:20000]], n, seed=3, minit='++')[0]
        o[reg, :3] = np.clip(unlab(c)[((v[reg][:, None] - c[None]) ** 2).sum(-1).argmin(1)], 0, 255)
    o[M, 3] = 255
    keep(A, o)


def keep(A, o):
    os.makedirs(A.home, exist_ok=True)
    z = np.load(A.run + '.npz')
    n = json.loads(str(z['names']))['obj']
    json.dump(dict(objects=[n[str(i)] for i in np.unique(np.rint(z['ObjectIndex_X'][z['Combined_A'] > .02]).astype(int)) if str(i) in n]), open(os.path.join(A.home, 'sketch.json'), 'w'))
    Image.fromarray(o, 'RGBA').save(os.path.join(A.home, 'sketch.png'))
    if A.new or not os.path.exists(os.path.join(A.home, 'canvas.npy')):
        np.save(os.path.join(A.home, 'canvas.npy'), np.zeros(o.shape, np.uint8))
    ys, xs = np.where(o[..., 3] > 0)
    print('sketch.png: %d x %d, the wall from x %d to %d, y %d to %d' % (o.shape[1], o.shape[0], xs.min(), xs.max(), ys.min(), ys.max()))


def world(A):
    """everything that is painted already, in even light, and in it a flat sketch of what is still missing"""
    import pvwall as W
    z, M = np.load(A.run + '.npz'), W.M
    T, o, shot = W.owners(z), np.rint(z['ObjectIndex_X']).astype(int), np.asarray(Image.open(A.run + '.png').convert('RGB'))
    a, full = np.zeros(o.shape + (4,), np.uint8), lambda q: np.pad(q, ((M, M), (M, M)) + ((0, 0),) * (q.ndim - 2))
    pic = lambda n: np.asarray(Image.open(os.path.join(A.walls, n + '.png')).convert('RGBA'))

    def tone(q):
        n, _, c = q.partition(':')
        k = W.is_mine(o, T, [n])
        if not k.any():
            sys.exit('no object in the picture begins with ' + n)
        if c:
            return k, [int(c[i:i + 2], 16) for i in (1, 3, 5)]
        p = shot[k].astype(float)                                        # the sunny part of it, not the shadows that lie on it
        l = p @ (.3, .59, .11)
        return k, np.median(p[l >= np.percentile(l, 65)], 0)
    for q in filter(None, A.flat.split(',')):                             # water and other neighbours nobody paints: one flat colour
        k, c = tone(q)
        a[k] = (*c, 255)
    f, under, near, lawn = os.path.join(A.walls, 'walls.json'), np.zeros_like(a), np.full(o.shape, -1e4), None
    for n, q in sorted(json.load(open(f)).items() if os.path.exists(f) else (), key=lambda t: W.ORDER.index(t[1]['kind'])):
        k, p, P = W.is_mine(o, T, q['names']), pic(n), q.get('path')
        k &= W.of_mat(z, q['mats']) if q['kind'] == 'lawn' else ~W.of_mat(z, q.get('but') or ())
        for p_, m in [(p, k)] + ([(pic(P['file']), k | W.is_mine(o, T, P['names']))] if P else []):
            m = m & (p_[..., 3] > 0)
            a[m] = p_[m]
            a[m, 3] = 255
        if q['kind'] == 'lawn':
            lawn = p, ndi.binary_closing(np.pad(k, 20), SQ, iterations=9)[20:-20, 20:-20]
        else:                                                            # what lies behind a railing or a mast is painted too: the nearest layer shows
            d = np.where(p[..., 3] > 0, np.load(os.path.join(A.walls, n + '.npz'))['dist'], -1e4)
            under[d > near], near = p[d > near], np.maximum(d, near)
    sure = a[..., 3] > 0
    k = ~sure & (under[..., 3] > 0)
    a[k] = under[k]
    if lawn:
        k = (a[..., 3] == 0) & lawn[1]
        a[k] = lawn[0][k]
    a, miss = full(a), np.zeros(tuple(np.add(o.shape, 2 * M)), bool)
    f = os.path.join(A.home, 'sketch.png')
    if A.missing:
        for q in A.missing.split(','):
            k, c = tone(q)
            k = full(k)
            k |= ndi.binary_closing(k, SQ, iterations=3) & ~full(sure)    # under a mast it goes on
            a[k] = (*c, 255)
            miss |= k
    elif os.path.exists(f):
        K, s = np.asarray(Image.open(f)), json.load(open(os.path.join(A.home, 'sketch.json')))
        miss = full(W.is_mine(o, T, [n + '$' for n in s['objects']])) & (K[..., 3] > 0)
        a[miss] = K[miss]
    if not miss.any():
        sys.exit('nothing is missing: name the objects with --missing NAME:#colour, or make a sketch of them first')
    hole = a[..., 3] == 0                                                 # specks between two finished things
    lb, n = ndi.label(hole)
    hole = np.isin(lb, 1 + np.where(ndi.sum(hole, lb, range(1, n + 1)) < 200)[0])
    i = ndi.distance_transform_edt(a[..., 3] == 0, return_distances=False, return_indices=True)
    a[hole] = a[i[0], i[1]][hole]
    os.makedirs(A.home, exist_ok=True)
    Image.fromarray(a, 'RGBA').save(os.path.join(A.home, 'world.png'))
    Image.fromarray((miss * 255).astype(np.uint8)).convert('1').save(os.path.join(A.home, 'missing.png'))
    if A.new or not os.path.exists(os.path.join(A.home, 'canvas.npy')):
        np.save(os.path.join(A.home, 'canvas.npy'), np.zeros(a.shape, np.uint8))
    ys, xs = np.where(miss)
    print('world.png: %d x %d, %d pixels are missing, x %d to %d, y %d to %d' % (a.shape[1], a.shape[0], miss.sum(), xs.min(), xs.max(), ys.min(), ys.max()))


def into(A, q, x, y):
    """of an answer in finished surroundings only the missing thing and its rim are taken; the finished part says whether the picture has moved"""
    from flowback import lab
    h, w = q.shape[:2]
    a, miss = (np.asarray(Image.open(os.path.join(A.home, n))) for n in ('world.png', 'missing.png'))
    a, m = a[y:y + h, x:x + w], miss[y:y + h, x:x + w] > 0
    q = q[:a.shape[0], :a.shape[1]].copy()
    L = lambda t: ndi.gaussian_filter(lab(t[..., :3].astype(float))[..., 0], .6)
    done, A0, B0 = (a[..., 3] > 0) & ~ndi.binary_dilation(m, iterations=3), L(a), L(q)
    move = min((np.abs(A0 - np.roll(B0, (dy, dx), (0, 1)))[4:-4, 4:-4][done[4:-4, 4:-4]].mean(), abs(dy) + abs(dx), dy, dx) for dy in range(-3, 4) for dx in range(-3, 4))
    print('  the finished part came back with shift %d,%d, difference %.3f' % (move[3], move[2], move[0]))
    q = np.roll(q, move[2:], (0, 1))
    d = np.sqrt(((lab(q[..., :3].astype(float)) - lab(a[..., :3].astype(float))) ** 2).sum(-1))
    rim = (ndi.distance_transform_edt(~m) <= A.rim) & ndi.binary_opening((d > .04) | m, np.ones((2, 2)))
    k = (m | rim) & (a[..., 3] > 0)
    lb, n = ndi.label(k, SQ)
    k &= np.isin(lb, 1 + np.where(ndi.sum(k, lb, range(1, n + 1)) > 60)[0])
    q[~k] = 0
    return q


def card(A):
    W, H = map(int, A.size.split('x'))
    K, C = np.asarray(Image.open(os.path.join(A.home, 'world.png' if A.kind == 'place' else 'sketch.png'))), np.load(os.path.join(A.home, 'canvas.npy'))
    B = [tuple(map(int, b.split(','))) for b in A.box]
    if min(min(b) for b in B) < 0 or (A.kind == 'place' and len(B) > 1):
        sys.exit('a box is x,y,w,h on the sketch and starts at 0 or later; a card of the kind place shows one box')
    P, x, y, rh = [], 0 if len(B) == 1 else 10, 0 if len(B) == 1 else 10, 0
    for b in sorted(B, key=lambda b: -b[3]) if len(B) > 1 else B:
        if x and x + b[2] > W:
            x, y, rh = 10, y + rh + 10, 0
        if x + b[2] > W or y + b[3] > H:
            sys.exit('box %s does not fit on a card of %d x %d any more' % (b, W, H))
        P.append([*b, x, y])
        x, rh = x + b[2] + 10, max(rh, b[3])
    o, done = np.full((H, W, 3), MAG, np.uint8), 0
    for bx, by, w, h, dx, dy in P:
        for src in (K, C):
            q = src[by:by + h, bx:bx + w]
            k = q[..., 3] > 0
            o[dy:dy + q.shape[0], dx:dx + q.shape[1]][k] = q[..., :3][k]
        done += (C[by:by + h, bx:bx + w, 3] > 0).sum()
    f = os.path.join(A.home, A.name)
    big = lambda a: Image.fromarray(a).resize((W * Z, H * Z), Image.NEAREST)
    big(o).save(f + '.png')
    json.dump(dict(W=W, H=H, parts=P, place=A.kind == 'place'), open(f + '.json', 'w'))
    style, own = A.style, (C[..., 3] > 0).sum() > 20000 and not A.style and A.kind != 'place'
    if own:                                                              # from the second piece on our own first piece is the best model
        m = ndi.uniform_filter((C[..., 3] > 0).astype(float), (H, W), mode='constant')
        cy, cx = np.unravel_index(m.argmax(), m.shape)
        q = C[max(0, cy - H // 2):, max(0, cx - W // 2):][:H, :W]
        s = np.full((H, W, 3), MAG, np.uint8)
        k = q[..., 3] > 0
        s[:q.shape[0], :q.shape[1]][k] = q[..., :3][k]
    elif style:
        s = np.asarray(Image.open(style).convert('RGB'))
    if own or (style and s.shape[1] < 1000):                                         # both pictures have the same size of pixel
        style = os.path.join(A.home, 'style.png')
        Image.fromarray(s).resize((s.shape[1] * Z, s.shape[0] * Z), Image.NEAREST).save(style)
    ledge = ', the place of every grassy ledge' if A.grass else ''
    q = dict(what=A.what, w=W, h=H, edges=' %s beyond the %s edge of the picture: paint it right up to there.' % ('The rock goes on' if A.kind == 'rock' else 'It goes on', A.edges) if A.edges else '')
    if A.kind == 'rock':
        t = FRAME % dict(q, state=(HALF if done > 400 else SOFT) % ledge, style=NEXT if own else FIRST, rock=A.rock, grass=(A.more + ' ' if A.more else '') + (GRASS if A.grass else ''))
    elif A.kind == 'place':
        t = PLACE % dict(q, more=A.more or A.what, state=' (a part of it is finished already: carry it on in exactly the same way)' if done > 400 else '')
    else:
        t = dict(masonry=MASONRY, house=HOUSE)[A.kind] % dict(q, state=STATE[A.kind][int(done > 400)], more=ROOF.get(A.roof, '') + (A.more + ' ' if A.more else ''))
    open(f + '.txt', 'w').write(t if style else alone(t))
    print('send %s.png%s with the text %s.txt, format %s, 2K. %d pixels of it are finished already' % (f, ' and ' + style if style else ' (no second picture yet: --style OWN.png gives one)', f, min(FORMAT, key=lambda k: abs(np.log(FORMAT[k] * H / W))), done))


def put(A):
    import pvwall
    J = json.load(open(os.path.join(A.home, A.name + '.json')))
    c = pvwall.Canvas()
    c.a = np.load(os.path.join(A.home, 'canvas.npy'))
    before = (c.a[..., 3] > 0).sum()
    q = pvwall.take(A.answer, J['W'], J['H'], n=A.tones)
    if J.get('place'):
        c.put(into(A, q, *J['parts'][0][:2]), *J['parts'][0][:2], side=A.side, match=bool(A.side))
    elif len(J['parts']) == 1 and not A.only:
        c.put(q, *J['parts'][0][:2], side=A.side)
    else:
        c.put_parts(q, os.path.join(A.home, A.name + '.json'), only=[int(i) for i in A.only.split(',')] if A.only else None)
    np.save(os.path.join(A.home, 'canvas.npy'), c.a)
    c.image().save(os.path.join(A.home, 'canvas.png'))
    K = np.asarray(Image.open(os.path.join(A.home, 'missing.png'))) > 0 if J.get('place') else np.asarray(Image.open(os.path.join(A.home, 'sketch.png')))[..., 3] > 0
    p = c.a[..., 3] > 0
    print('%d new pixels, %.0f %% of the sketch is painted, %d pixels outside of it' % (p.sum() - before, 100 * (p & K).sum() / K.sum(), (p & ~ndi.binary_dilation(K, iterations=8)).sum()))


def lay(A):
    import pvwall
    c = pvwall.Canvas()
    c.a = np.load(os.path.join(A.home, 'canvas.npy'))
    if A.no_lawn:                                                        # a tuft of moss is small, the flat grass of the sketch is not: the ground has its own layer
        lb, n = ndi.label(green(c.a))
        c.a[np.isin(lb, 1 + np.where(ndi.sum(lb > 0, lb, range(1, n + 1)) > 700)[0])] = 0
    H, W = c.a.shape[0] - 2 * pvwall.M, c.a.shape[1] - 2 * pvwall.M
    if A.kind == 'path':                                                 # lies in the lawn and shares its light; RUN is the morning render of the scene here
        plain = morning(A.run, A.out)
        pvwall.export_path(c.a, A.run + '.npz', plain, A.out, A.name, A.objects.split(','), A.mats.split(','), W=W, H=H)
        return os.remove(plain)
    but = tuple(x for x in A.but.split(',') if x)
    but = sorted(v for v in json.loads(str(np.load(A.run + '.npz')['names']))['mat'].values() if but and v.startswith(but))
    if but:
        print('  not painted:', ', '.join(but))
    c.export(A.run + '.npz', A.out, A.name, A.objects.split(','), A.kind, also=[x for x in A.also.split(',') if x], but=but, W=W, H=H)


def mover(A):
    """a painted thing that moves: its picture takes the place of the rendered one, in every light"""
    import pvwall as W
    q, e = np.asarray(Image.open(A.picture + '.png').convert('RGBA')), json.load(open(os.path.join(os.path.dirname(A.picture), 'painted.json')))[os.path.basename(A.picture)]
    z, but = np.load(A.run + '.npz'), tuple(x for x in A.but.split(',') if x)
    H, Wd = z['Combined_A'].shape
    c, x, y = np.zeros((H, Wd, 4), np.uint8), e['at'][0] + W.M, e['at'][1] + W.M
    c[y:y + q.shape[0], x:x + q.shape[1]] = q
    W.export_solo(c, A.run + '.npz', A.out, A.name, A.objects.split(','), but=[v for v in json.loads(str(z['names']))['mat'].values() if but and v.startswith(but)], W=Wd - 2 * W.M, H=H - 2 * W.M)


def quilt(t, Wd, H, rh=132, ov=44, seed=4, tries=16):
    """one drawn lawn over any size without a visible border: random pieces of the sheet, each the best of some that fit their neighbour, joined along the cheapest cut"""
    import contextlib, io
    import pvwall
    grey = lambda a: a[..., :3].astype(float) @ np.array([.3, .6, .1])
    h, w = t.shape[:2]
    rs, c, lum = np.random.RandomState(seed), pvwall.Canvas(Wd, H), grey(t)
    with contextlib.redirect_stdout(io.StringIO()):
        for r, y in enumerate(range(0, H, rh - ov)):
            row, x = pvwall.Canvas(Wd + 400, rh), 0
            above = grey(c.a[y:y + ov]) if r else None
            while x < Wd:
                bw, best = rs.randint(170, 250), None
                for _ in range(tries):
                    sx, sy, e = rs.randint(0, w - bw + 1), rs.randint(0, h - rh + 1), 0.
                    if x:
                        e += np.abs(grey(row.a[:, x:x + ov]) - lum[sy:sy + rh, sx:sx + ov]).mean()
                    if r:
                        k = min(bw, Wd - x)
                        e += np.abs(above[:, x:x + k] - lum[sy:sy + above.shape[0], sx:sx + k]).mean()
                    if best is None or e < best[0]:
                        best = (e, sx, sy)
                row.put(t[best[2]:best[2] + rh, best[1]:best[1] + bw], x, 0, 'left' if x else None, match=False)
                x += bw - ov
            c.put(row.a[:, :Wd], 0, y, 'top' if r else None, match=False)
    return c


def morning(run, out):
    """the morning render without anything painted: what the plain colours are"""
    os.makedirs(out, exist_ok=True)
    f = os.path.join(out, 'plain_morning.png')
    subprocess.run([sys.executable, '-W', 'ignore', os.path.join(HERE, 'pixelize.py'), run + '.npz', f, '--look', 'day', '--calm'], check=True, stdout=subprocess.DEVNULL)
    return f


def lawn(A):
    import pvwall
    from flowback import native, tones
    if A.order:
        open(A.order, 'w').write(LAWN)
        return print('send a piece of finished art with lawn in it (three times enlarged) with the text %s, format 16:9, 2K' % A.order)
    if A.sheet:
        a = native(A.sheet, 512, 288, info=True)[14:]
        t = tones(np.dstack([a, np.full(a.shape[:2], 255.)]), 26, merge=.0105)[0]
    else:
        t = np.asarray(Image.open(os.path.join(HERE, 'library', 'lawn.png')).convert('RGBA'))
    H, W = np.load(A.run + '.npz')['Normal_Z'].shape
    plain = morning(A.run, A.out)
    quilt(t, W + 2 * pvwall.M, H + 2 * pvwall.M).export_lawn(A.run + '.npz', plain, A.out, A.name, A.objects.split(','), A.materials.split(','), W=W, H=H)
    os.remove(plain)
    print('%s/%s.png: %d x %d; ./make.sh pixels live lays it on in every light' % (A.out, A.name, W, H))


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    p = sub.add_parser('sketch'); p.add_argument('run', help='the solo render without its ending'); p.add_argument('home'); p.add_argument('--tops', action='store_true', help='keep flat bare tops too'); p.add_argument('--new', action='store_true', help='forget what is painted'); p.add_argument('--colours', default='', help='box x,y,w,h: take the few colours from here')
    p.add_argument('--faces', default='', help='masonry and houses: beginnings of the materials that become blank faces'); p.add_argument('--without', default='', help='what stands in front and is taken out, OBJECT:MATERIAL,... or only MATERIAL,...'); p.set_defaults(f=sketch)
    p = sub.add_parser('card'); p.add_argument('home'); p.add_argument('name'); p.add_argument('box', nargs='+'); p.add_argument('--what', required=True, help='in English: which rock or wall this is'); p.add_argument('--size', default='512x288')
    p.add_argument('--rock', default=ROCK, help='in English: material and its colours in light, half light and shade'); p.add_argument('--grass', action='store_true'); p.add_argument('--edges', default='', help='in English: "left and lower"'); p.add_argument('--style', default='', help='a piece of your own finished work; without it the first card goes alone, every later one takes what is painted already')
    p.add_argument('--kind', default='rock', choices=['rock', 'masonry', 'house', 'place']); p.add_argument('--more', default='', help='in English: what is special about this piece'); p.add_argument('--roof', default='', choices=['', 'tile', 'slate']); p.set_defaults(f=card)
    p = sub.add_parser('world'); p.add_argument('run', help='the morning render of the scene without its ending'); p.add_argument('walls', help='work/walls'); p.add_argument('home'); p.add_argument('--missing', default='', help='objects as a flat colour: Paths:#e2cba0'); p.add_argument('--flat', default='', help='neighbours nobody paints, each as one flat colour, its own sunny one or the one you name: Water,Quay:#c8bca6'); p.add_argument('--new', action='store_true', help='forget what is painted'); p.set_defaults(f=world)
    p = sub.add_parser('put'); p.add_argument('home'); p.add_argument('name'); p.add_argument('answer'); p.add_argument('--side', choices=['left', 'right', 'top', 'bottom']); p.add_argument('--only', default='', help='numbers of the parts, 0 first'); p.add_argument('--tones', type=int, default=30, help='masonry 34, houses 46, wood and small things 64'); p.add_argument('--rim', type=int, default=2, help='card of the kind place: so many pixels around the thing are taken where the painter changed something; path in a lawn 9'); p.set_defaults(f=put)
    p = sub.add_parser('lay'); p.add_argument('run'); p.add_argument('home'); p.add_argument('out'); p.add_argument('name'); p.add_argument('kind', choices=['rock', 'boulder', 'stone', 'path']); p.add_argument('objects', help='names of the 3D objects, separated by commas (beginning is enough)'); p.add_argument('--also', default=''); p.add_argument('--but', default='', help='beginnings of the materials that are not painted'); p.add_argument('--mats', default='', help='kind path: its materials'); p.add_argument('--no-lawn', action='store_true', help='leave out green areas of more than 700 pixels'); p.set_defaults(f=lay)
    p = sub.add_parser('mover'); p.add_argument('run', help='the render of the thing alone that its card was made from'); p.add_argument('picture', help='own/boat: what pvown.py back wrote, without its ending'); p.add_argument('out'); p.add_argument('name'); p.add_argument('objects'); p.add_argument('--but', default='', help='beginnings of the materials that keep their own picture: rope'); p.set_defaults(f=mover)
    p = sub.add_parser('lawn'); p.add_argument('run', nargs='?', help='the morning render of the scene without its ending'); p.add_argument('out', nargs='?'); p.add_argument('objects', nargs='?', help='objects with level grass'); p.add_argument('materials', nargs='?', help='their materials: grass'); p.add_argument('--name', default='lawn')
    p.add_argument('--sheet', default='', help='a painted lawn of your own, 16:9'); p.add_argument('--order', default='', help='only write the text for such a lawn'); p.set_defaults(f=lawn)
    A = ap.parse_args()
    A.f(A)
