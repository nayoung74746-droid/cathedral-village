"""people on furniture: right places pass, wrong ones are named, and the two layers agree with the real depth"""
import json, os, subprocess, sys, tempfile, unittest
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
sys.path[:0] = [os.path.join(ROOT, 'scripts'), os.path.join(ROOT, 'kit')]
import fit as T
U = T.U


class Fit(unittest.TestCase):
    def setUp(self):
        self.kit = T.Kit()
        self.room = dict(pieces=[dict(piece='chair_SE', at=[100, 100]), dict(piece='sofa_SW', at=[220, 100])], people=[])

    def sit(self, k=0, m=0, dx=0, dy=0, **more):
        x, y = T.hip(self.room, self.kit, k, m)
        return dict(dict(pose='sit', dir=self.room['pieces'][k]['piece'][-2:], on=[k, m], at=[x + dx, y + dy]), **more)

    def faults(self, *people, **more):
        return ' / '.join(T.check(dict(self.room, people=list(people), **more), self.kit))

    def test_right_places_pass(self):
        spot = T.hip(self.room, self.kit, 0, 0, 'stand')
        self.assertEqual(self.faults(self.sit(), self.sit(1, 0), self.sit(1, 1), dict(pose='stand', dir='SE', at=[spot[0] + 20, spot[1] + 10])), '')

    def test_wrong_places_are_named(self):
        self.assertIn('floats 5', self.faults(self.sit(dy=-5)))
        self.assertIn('sinks 4', self.faults(self.sit(dy=4)))
        self.assertIn('beside', self.faults(self.sit(dx=6)))
        self.assertIn('looks to SW', self.faults(self.sit(dir='SW')))
        self.assertIn('sits there already', self.faults(self.sit(), self.sit()))
        self.assertIn('stands inside', self.faults(dict(pose='stand', dir='S', at=[100, 100])))
        self.assertIn('no seat here', self.faults(dict(pose='sit', dir='SE', at=[20, 20])))
        self.room['pieces'][0]['piece'] = 'chair_S'
        him = dict(self.sit(), dir='S')
        self.assertIn('no picture that looks to S', self.faults(him))
        self.assertEqual(self.faults(him, figure='grey'), '')

    def test_order(self):
        self.room['people'] = [self.sit(), dict(pose='stand', dir='S', at=[120, 112]), dict(pose='stand', dir='S', at=[84, 90])]
        L = T.steps(self.room, self.kit); at = lambda *q: L.index(list(q))
        self.assertTrue(at('person', 2) < at('back', 0) < at('person', 0) < at('front', 0) < at('person', 1))
        self.assertEqual(T.check(dict(self.room, order=L), self.kit), [])
        self.assertIn('wrong order', ' '.join(T.check(dict(self.room, order=L[::-1]), self.kit)))
        # a long counter: the keeper stands lower on the screen than its middle and is still behind it
        room = dict(pieces=[dict(piece='counter_SW', at=[100, 100])], people=[dict(pose='stand', dir='SW', at=[130, 101])])
        self.assertEqual(T.steps(room, self.kit)[0], ['person', 0])

    def test_layers_agree_with_depth(self):
        for n in ('stool', 'chair', 'sofa', 'bed'):
            for d in U.DIRS:
                q, yaw = U.sizes(), U.YAW[d]
                P = U.piece(n, q); P['high'] = q['seat']; size, foot = (260, 260), (130, 170)
                img, near, face, ring = U.paint(P['boxes'], yaw, size, foot)
                fore = U.split(n, P, yaw, img, near, face, ring, foot)[1][..., 3] > 0
                z = U.sitters(P['seats'], yaw, foot, size); both = (z > -1e8) & (face >= 0)
                both[157:162] &= face[157:162] % 6 != 1                    # the bottom sinks up to 4 rows into the cushion: wanted
                self.assertLess(((near > z) != fore)[both].mean(), .06, (n, d))

    def test_a_piece_is_whole(self):
        for n in U.PIECES:
            b, f, i = U.build(n, 'NE'); o = b.copy(); o.alpha_composite(f)
            P = U.piece(n, U.sizes()); whole = U.paint(P['boxes'], 135, b.size, i['foot'], seam=P.get('seam', ()))[0]
            self.assertTrue((np.asarray(o) == whole).all(), n)

    def test_seat_fits_the_body(self):
        J = T.P.plan_of()['poses']['sit']
        self.assertEqual(T.SEAT_PX(), 58 - J['root'][1])
        for s in U.BODIES:
            q = U.sizes(s); self.assertTrue(q['seat'] < q['table'] < q['counter'] < q['door'], s)

    def test_grey_and_dressed_have_the_same_places(self):
        a, b = T.Grey(), T.Doll(T.OUTFIT('face_calm'))
        for pose, d in (('sit', 'SE'), ('sip', 'NW'), ('stand', 'E'), ('walk', 'SW')):
            (p, r), (q, t) = a.cell(pose, d, 3), b.cell(pose, d, 3)
            self.assertEqual(r, t)
            p, q = (np.asarray(k)[..., 3] > 0 for k in (p, q))
            self.assertGreater((p & q).sum() / (p | q).sum(), .93, (pose, d))

    def test_commands(self):
        run = lambda *a: subprocess.run([sys.executable, os.path.join(ROOT, 'scripts', 'fit.py'), *map(str, a)], capture_output=True, text=True)
        with tempfile.TemporaryDirectory() as t:
            r = run('demo', t); self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
            self.assertEqual(run('check', os.path.join(t, 'room.json')).returncode, 0)
            b, f, i = U.build('chair', 'NE'); b.alpha_composite(f); p = os.path.join(t, 'mine.png'); b.save(p)
            s = i['seats'][0]; more = ('--seat', *s['hip'], '--ground', *s['ground'], '--dir', 'NE', '--front', 60, 75, 30, 20)
            r = run('own', p, t, *more); self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
            room = dict(own=dict(mine='mine.json'), pieces=[dict(piece='mine', at=[90, 90])], people=[dict(pose='sit', dir='NE', on=[0, 0], at=[90, 77])])
            q = os.path.join(t, 'r.json')
            with open(q, 'w') as h: json.dump(room, h)
            self.assertEqual(run('check', q).returncode, 0); self.assertEqual(run('draw', q, os.path.join(t, 'r.png')).returncode, 0)
            b.resize((b.width * 2, b.height * 2), 0).save(p)
            r = run('own', p, t, '--seat', 2 * s['hip'][0], 2 * s['hip'][1], '--ground', 2 * s['ground'][0], 2 * s['ground'][1], '--dir', 'NE')
            self.assertEqual(r.returncode, 1); self.assertIn('hang', r.stdout)


if __name__ == '__main__':
    unittest.main()
