"""One prop from 3D to the raw data of the pixel stage. Copy this file, change build(), keep the rest.

  blender -b --factory-startup --python-exit-code 1 --python starter_prop.py -- --out DIR --name book_box
        [--mood morning|sunset|night] [--spp 64] [--size 144 168] [--turn 0|90|180|270] [--save]

Writes DIR/NAME.npz (one sample per game pixel). Then, with normal Python (KIT = the folder kit/ of this skill; a copy of this file finds it by PVKIT=KIT):

  python3 KIT/pixelize.py DIR/NAME.npz DIR/NAME.png --look day --alpha        (look sunset / night for the other moods)

Sizes are metres, 32 px = 1 m across the screen. +X runs right and down, +Y right and up, +Z up.
The camera sees the faces S (normal -Y, on the left) and E (normal +X, on the right).
The prop stands with the middle of its foot on (0, 0, 0); that point is printed as ANCHOR.
"""
import argparse, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))


def find_kit():
    """PVKIT, or the kit of the skill this file lies in, or a project's _kit beside or above a copy of this file"""
    for p in (os.environ.get('PVKIT'), os.path.join(HERE, '..', 'kit'), os.path.join(HERE, '_kit'), os.path.join(HERE, '..', '_kit')):
        if p and os.path.exists(os.path.join(p, 'pvkit.py')):
            return os.path.abspath(p)
    sys.exit('kit not found: set PVKIT=/path/to/nb3-pixel-prop-craft/kit')


KIT = find_kit()
sys.dont_write_bytecode = True        # Blender does not listen to PYTHONDONTWRITEBYTECODE: nothing may be written into the skill
sys.path.insert(0, KIT)
import bpy
import pvkit
from pvkit import *
import pvparts as pp

ap = argparse.ArgumentParser()
ap.add_argument('--out', required=True)
ap.add_argument('--name', default='book_box')
ap.add_argument('--mood', default='morning', choices=('morning', 'sunset', 'night'))
ap.add_argument('--spp', type=int, default=64)
ap.add_argument('--size', type=int, nargs=2, default=(144, 168), help='picture in pixels, a little larger than the prop')
ap.add_argument('--turn', type=int, default=0, choices=(0, 90, 180, 270))
ap.add_argument('--save', action='store_true', help='also write NAME.blend')
A = ap.parse_args(sys.argv[sys.argv.index('--') + 1:])
os.makedirs(A.out, exist_ok=True)

pvkit.PIXEL[0] = True                       # surfaces stay plain in 3D, pixelize.py draws brick, planks and tiles on the pixel grid
W, H = A.size
V = View(W, H, 0, 0, .95)                   # world point in the middle of the picture: about half the height of the prop
sc = new_scene()
V.make(sc)
P = pp.pal()                                # the colours that all parts of the kit share
NIGHT = A.mood == 'night'


def build(P):
    """a street book box: take one, leave one. 0.96 m wide, 1.99 m high, about as tall as a person.
    Leaf clumps thinner than about 0.4 m turn into noise at this size: have such a plant painted instead (references/image-model.md)."""
    b = MB('Book_box', 'Prop')              # one MB = one object. Every box(), cyl(), tube() ... is one part and gets its own outline
    pp.reseed(3)
    # foot and post
    b.box(-.27, -.27, 0, .27, .27, .10, P['stone'], top=P['stone_lt'])
    b.box(-.08, -.08, .10, .08, .08, .78, P['wood_dk'])
    b.tube([(0, -.06, .50), (0, -.24, .78)], .035, P['wood_dk'])
    b.tube([(.06, 0, .50), (.34, 0, .78)], .035, P['wood_dk'])
    # box: a warm inside with two shelves of books. The S side is the open front
    x0, x1, y0, y1, z0, z1 = -.44, .44, -.25, .25, .78, 1.62
    t = .07
    m = P['teal']
    b.box(x0, y0, z0, x1, y1, z0 + t, m)                                   # floor
    b.box(x0, y1 - t, z0 + t, x1, y1, z1, P['wood_lt'])                    # back
    b.box(x0, y0, z0 + t, x0 + t, y1 - t, z1, m)                           # left side
    b.box(x1 - t, y0, z0 + t, x1, y1 - t, z1, m)                           # right side
    b.box(x0 + t, y0, z1 - t, x1 - t, y1 - t, z1, m)                       # head
    zm = z0 + .40
    b.box(x0 + t, y0 + .03, zm - .03, x1 - t, y1 - t, zm + .03, P['wood_lt'])
    cols = [P[k] for k in ('red', 'cream', 'navy', 'st_ochre', 'green', 'white', 'terra', 'st_blue')]
    for lv, z in enumerate((z0 + t, zm + .03)):
        x, i = x0 + t + .02, 0
        while x < x1 - t - .09:
            w = (.10, .09, .13, .09)[(i + lv) % 4]                         # along a wall 1 m is 22.6 px: 0.09 m = 2 px, anything thinner melts away
            h = (.25, .21, .27, .23, .18)[(i * 2 + lv) % 5]
            b.box(x, y0 + .06, z, x + w - .008, y0 + .20, z + h, cols[(i * 3 + lv * 2) % 8])
            x += w
            i += 1
    # a small gable roof, ridge along X. Mind: parts of pvparts take the NAME of a colour, MB methods take the material P[name].
    # We look down on it: an overhang of 0.10 m already hides 0.06 m of the wall below
    pp.gable(b, P, x0, y0, x1, y1, z1, .30, 'x', 'tile_red', 'teal', over=.09, th=.07, ridge=False)
    # brass knob and a small lantern on the right side
    b.ball((x1 - .035, y0 - .02, zm), .035, P['brass'])
    b.tube([(x1, .0, 1.44), (x1 + .17, .0, 1.46)], .02, P['iron'])
    b.box(x1 + .09, -.07, 1.22, x1 + .23, .07, 1.41, P['lampglass'] if NIGHT else P['white'])
    b.box(x1 + .07, -.09, 1.41, x1 + .25, .09, 1.45, P['iron'])
    b.box(x1 + .08, -.08, 1.19, x1 + .24, .08, 1.22, P['iron'])
    b.done()                                                               # without done() nothing appears
    g = MB('Step', 'Prop')                                                 # a little step for small readers, with two books left on it
    g.box(-.50, -.86, .20, .10, -.52, .25, P['wood_lt'])
    for x in (-.46, .00):
        g.box(x, -.82, 0, x + .06, -.56, .20, P['wood'])
    g.box(-.40, -.80, .25, -.16, -.62, .31, P['navy'])
    g.box(-.37, -.78, .31, -.15, -.61, .36, P['red'])
    g.done()
    if NIGHT:
        point('Lantern', (x1 + .30, -.26, 1.32), '#ffb861', 10, r=.06)          # .30 m off the wall: closer makes one hard bright spot
        point('Inside', (0, y0 - .10, 1.50), '#ffb861', 16, r=.05)


def light(mood):
    """the same three lights as in the scenes of nb3-pixel-scene-craft. The second argument points from the thing towards the sun"""
    if mood == 'morning':
        world_gradient('#7fb2f4', '#d6dcff', .62)
        sun('Sun', (-.70, -.92, 1.02), '#ffe6b4', 5.0, 1)
        sun('Bounce', (.9, -.5, .5), '#bfe3f2', .40, 60)
    elif mood == 'sunset':
        world_gradient('#a3a0e6', '#ffd0b0', .80)
        sun('Sun', (.90, -.42, .44), '#ffb565', 4.5, 1.6)
        sun('Bounce', (-.8, -.6, .5), '#b9b2f2', .62, 60)
    else:
        world_gradient('#4260b8', '#31458c', .42)
        sun('Moon', (-.55, -.80, 1.25), '#a9c0ff', .95, 1.5)
        sun('Bounce', (.9, -.5, .5), '#5a6cc0', .16, 60)


build(P)
if A.turn:                                                                 # the same prop seen from another side, for pieces that players can turn
    import math
    from mathutils import Matrix
    R = Matrix.Rotation(math.radians(A.turn), 4, 'Z')
    for o in bpy.data.objects:
        if o.type in ('MESH', 'LIGHT'):
            o.matrix_world = R @ o.matrix_world
light(A.mood)
setup_cycles(W, H, A.spp, transparent=True, exposure=-.05)
from pvpix import render_px
render_px(os.path.join(A.out, A.name + '.npz'), W, H, A.spp)
if A.save:
    save_blend(os.path.abspath(os.path.join(A.out, A.name + '.blend')))
ax, ay = V.px(0, 0, 0)
json.dump(dict(name=A.name, w=W, h=H, anchor=[round(ax, 2), round(ay, 2)], px_per_m=32, mood=A.mood, turn=A.turn), open(os.path.join(A.out, A.name + '.json'), 'w'))
print('ANCHOR', round(ax, 2), round(ay, 2), 'KIT', KIT)
