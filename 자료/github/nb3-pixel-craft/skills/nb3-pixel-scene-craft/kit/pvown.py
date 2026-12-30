"""An object of your own scene gets the finish of a hand-painted one and goes back to exactly the same pixels.

  first   ./make.sh solo:stall=Stall,cart=Cart+Wheel       every thing alone, in the plain light all sprites are painted in -> work/run/t_stall.npz
  python3 ../_kit/pvown.py card work/run stall cart --out own/card.png --world "a small harbour market" \\
          --things "a wooden market stall with an orange and cream striped canopy, full of flowers; a hand cart with two iron-rimmed wheels" [--style "finished art of this game: a bakery stall, two benches, a fountain"] [--key green]
          writes own/card.png (picture 1 for the painter), own/card.txt (the text), own/card.json and own/shapes/ (place and form of every pixel)
  python3 ../_kit/pvown.py back ANSWER.png own/card.json [--plants stall,cart | --plants all] [--pink stall] [--only stall]
          brings the answer to our grid and lays it over the 3D shape: own/stall.png, own/stall.npz, own/painted.json
  then    place.py        P.painted('stall', sub=os.path.join(HERE, 'own'))
          build_scene.py  CAST = ('Stall',)      the 3D object still throws the shadow and carries the light; the painted one is what one sees

The card has 512 x 288 pixels, three times enlarged. Order 16:9, 2K. The text names the things row by row in the order that "card" prints.
The work is done by nbcard.py (cards and the way back) and nbprompt.py (the text); this file is only their command line.
"""
import argparse, json, os, subprocess, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
M = 160                                                          # pvsolo renders that much more on every side


def card(A):
    import nbcard
    home, parts = os.path.dirname(os.path.abspath(A.out)), []
    os.makedirs(home, exist_ok=True)
    for n in A.names:
        f = os.path.join(A.run, '%s_%s' % (A.scene, n))
        if not os.path.exists(f + '.npz'):
            sys.exit('%s.npz is missing: ./make.sh solo:%s=BeginningOfTheObjectName' % (f, n))
        if not os.path.exists(f + '.png') or os.path.getmtime(f + '.png') < os.path.getmtime(f + '.npz'):
            subprocess.run([sys.executable, '-W', 'ignore', os.path.join(HERE, 'pixelize.py'), f + '.npz', f + '.png', '--look', 'day', '--alpha'], check=True)
        m = np.asarray(Image.open(f + '.png').convert('RGBA'))[..., 3] > 0
        if not m.any():
            sys.exit(n + ': nothing to see. Does the name after = really begin like the name of the 3D object?')
        if m[0].any() or m[-1].any() or m[:, 0].any() or m[:, -1].any():
            print('  careful:', n, 'reaches far out of the picture and is cut; the painter will invent the rest')
        parts.append(dict(n=n, src='%s_%s' % (A.scene, n), dir=os.path.abspath(A.run), box=(0, 0, m.shape[1], m.shape[0]), cutbox=True))
    lay = nbcard.card(parts, A.out, os.path.join(home, 'shapes'), bg=(0, 255, 0) if A.key == 'green' else nbcard.MAG)
    rows, y = {}, None
    for q in lay:
        rows.setdefault(q['at'][1], []).append(q['name'])
    order = '; '.join('row %d: %s' % (i + 1, ', '.join(r)) for i, r in enumerate(rows.values()))
    finish(A, os.path.splitext(A.out)[0], order)


def finish(A, b, order):
    from nbprompt import text
    t = text(A.world or 'the things of a cosy place', A.things or order.replace('_', ' '), 512, A.style)
    if A.key == 'green':                                         # the way back finds the colour of the backdrop by itself
        for x, y in (('#FF00FF', '#00FF00'), ('No pink or magenta except where named', 'No bright green except where named')):
            if x not in t:
                sys.exit('nbprompt.py has changed, look at finish() in pvown.py: ' + x)
            t = t.replace(x, y)
    open(b + '.txt', 'w').write(t)
    print('order of the things on the card:', order)
    print('send %s%s with the text %s.txt, format 16:9, 2K' % (A.out, ' and that finished art as second picture' if A.style else '', b))


def back(A):
    import nbcard
    home, lay = os.path.dirname(os.path.abspath(A.card)), os.path.splitext(A.card)[0] + '.json'
    names = [p['name'] for p in json.load(open(lay))['parts']]
    pick = lambda s: [x for x in s.split(',') if x]
    J = nbcard.back(A.answer, lay, home, os.path.join(home, 'shapes'), M=M, tones_n=A.tones, plants='all' if A.plants == 'all' else pick(A.plants), fix={n: {} for n in (names if A.pink == 'all' else pick(A.pink))}, only=pick(A.only))
    bad = 0
    for n in names:
        if A.only and n not in pick(A.only):
            continue
        e = J.get(n)
        if not e or e['fit'] < .6 or e['shift'] != [0, 0]:
            bad += 1
            print('  %s: %s. Order again, or change the 3D object' % (n, 'fit %.2f, shift %s: the painter changed form or place' % (e['fit'], e['shift']) if e else 'is not in the answer'))
        elif e['fit'] < .85:
            print('  %s: fit %.2f, fine for thin things, else look at it at 3x next to the 3D' % (n, e['fit']))
    print("in place.py: P.painted('%s', sub=os.path.join(HERE, '%s'))" % (names[0], os.path.basename(home)) + (' and so on for ' + ', '.join(names[1:]) if names[1:] else ''))
    sys.exit(bool(bad))


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    p = sub.add_parser('card'); p.add_argument('run'); p.add_argument('names', nargs='+'); p.add_argument('--scene', default='t'); p.set_defaults(f=card)
    p.add_argument('--out', required=True)
    p.add_argument('--world', default='', help='in English: which place these things belong to'); p.add_argument('--things', default='', help='in English: every thing with its materials and small parts, row by row')
    p.add_argument('--style', default='', help='in English: what the second picture shows, a piece of finished art whose craft the painter shall match')
    p.add_argument('--key', choices=['magenta', 'green'], default='magenta', help='colour of the backdrop: green for pink, red and violet things')
    p = sub.add_parser('back'); p.add_argument('answer'); p.add_argument('card'); p.add_argument('--tones', type=int, default=28); p.add_argument('--only', default='')
    p.add_argument('--plants', default='', help='names (or all): lime greens come down to quieter greens'); p.add_argument('--pink', default='', help='names (or all): takes out magenta that leaked into thin parts; not for pink things'); p.set_defaults(f=back)
    A = ap.parse_args()
    A.f(A)
