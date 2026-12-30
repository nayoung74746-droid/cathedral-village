"""python3 -m unittest discover -s tests      no key, no network: body, dressing, acting, and cutting a garment off a practice sheet"""
import json, os, subprocess, sys, tempfile, unittest
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
WARDROBE = os.path.join(ROOT, 'samples', 'wardrobe')
layer = lambda *n: [os.path.join(WARDROBE, q + '.png') for q in n]
read = lambda p: np.asarray(Image.open(p).convert('RGBA')).astype(int)


def run(script, *a):
    r = subprocess.run([sys.executable, os.path.join(ROOT, script), *map(str, a)], capture_output=True, text=True)
    return r.returncode, r.stdout + r.stderr


class PaperDoll(unittest.TestCase):
    def setUp(self):
        self.t = tempfile.TemporaryDirectory()
        self.d = self.t.name

    def tearDown(self):
        self.t.cleanup()

    def test_body_has_key_colour_and_place(self):
        b, J = read(os.path.join(ROOT, 'kit', 'body', 'body.png')), json.loads(Path(ROOT, 'kit', 'body', 'body.json').read_text())
        self.assertEqual(b.shape, (448, 512, 4))
        r, g, u = b[..., 0], b[..., 1], b[..., 2]
        teal = (b[..., 3] > 0) & (u > r + 60) & (g > r + 40) & (u > 85)
        for row in range(7):
            for c in range(8):
                q = np.s_[row * 64:row * 64 + 64, c * 64:c * 64 + 64]
                self.assertGreater(teal[q].sum(), 60, (row, c))
                y, x = np.nonzero(b[q][..., 3])
                self.assertTrue(12 <= x.min() and x.max() <= 56, (row, c))
                if row < 5:
                    self.assertIn(y.max(), (57, 58, 59, 60, 61))
        for n, p in J['poses'].items():
            self.assertEqual(p['root'][1], 45 if p['seated'] else 58, n)

    def test_code_makes_the_files_that_are_there(self):
        self.assertEqual(run('kit/figure.py', 'body', self.d)[0], 0)
        self.assertTrue((read(os.path.join(self.d, 'body.png')) == read(os.path.join(ROOT, 'kit', 'body', 'body.png'))).all())

    def test_cut_gives_the_garment_back(self):
        for kind, names in (('top', ('top_sweater', 'shoes_leather')), ('bottom', ('bottom_trousers',)), ('set', ('top_sweater', 'bottom_skirt'))):
            s, o = os.path.join(self.d, 's.png'), os.path.join(self.d, kind + '.png')
            self.assertEqual(run('scripts/paper_doll.py', 'practise', s, *layer(*names))[0], 0)
            code, text = run('scripts/paper_doll.py', 'cut', s, o, '--kind', kind)
            self.assertEqual(code, 0, text)
            a, b = read(o)[..., 3] > 0, np.any([read(q)[..., 3] > 0 for q in layer(*names)[:2 if kind == 'set' else 1]], 0)
            self.assertGreater((a & b).sum() / (a | b).sum(), .86, kind)
        self.assertTrue(os.path.exists(os.path.join(self.d, 'top_shoes.png')))

    def test_a_changed_body_is_refused(self):
        s = os.path.join(self.d, 's.png')
        run('scripts/paper_doll.py', 'practise', s, *layer('bottom_trousers'))
        a = np.asarray(Image.open(s)).copy()
        a[:, :1080] = a[:, 1080:]                                      # the wrong cells
        Image.fromarray(a[:, ::-1]).save(s)
        code, text = run('scripts/paper_doll.py', 'cut', s, os.path.join(self.d, 'x.png'), '--kind', 'bottom')
        self.assertEqual(code, 1, text)
        self.assertIn('ORDER AGAIN', text)

    def test_dress_and_act(self):
        w = layer('face_calm', 'shoes_leather', 'bottom_skirt', 'top_tee', 'hair_short')
        self.assertEqual(run('scripts/paper_doll.py', 'dress', self.d, 'mia', *w)[0], 0)
        self.assertEqual(run('scripts/paper_doll.py', 'act', self.d, 'tea', 'sit:2.4 sip:1.2 sit:3.2', *w, '--prop', os.path.join(ROOT, 'samples', 'things', 'cup.png'))[0], 0)
        J = json.loads(Path(self.d, 'tea.json').read_text())
        self.assertEqual((J['anchor'], sum(J['ms'])), ([32, 45], 6800))
        self.assertNotEqual(run('scripts/paper_doll.py', 'act', self.d, 'no', 'sit:1 wave:1', *w)[0], 0)

    def test_figure_for_a_place(self):
        w = layer('face_calm', 'shoes_leather', 'bottom_trousers', 'top_sweater', 'hair_bob')
        self.assertEqual(run('scripts/paper_doll.py', 'dress', self.d, 'mia', *w, '--scene', self.d)[0], 0)
        walk, sit = read(os.path.join(self.d, 'figure_walk.png')), read(os.path.join(self.d, 'figure_sit.png'))
        self.assertEqual((walk.shape, sit.shape), ((512, 512, 4), (512, 64, 4)))
        self.assertTrue((walk[64:128, 128:192] == read(os.path.join(self.d, 'mia_SE_2.png'))).all())       # SE, feet together
        for right, left in ((1, 7), (2, 6), (3, 5)):                                                         # NW W SW are the mirrored NE E SE
            for s, n in ((walk, 8), (sit, 1)):
                for c in range(n):
                    q = lambda r: s[r * 64:r * 64 + 64, c * 64:c * 64 + 64]
                    self.assertTrue((q(right) == q(left)[:, ::-1]).all(), (right, c))

    def test_nothing_is_cut_off_when_lifted(self):
        """row 0 stays free in the samples; and a taller piece of somebody else keeps its dark upper edge"""
        for p in Path(WARDROBE).glob('*.png'):
            a = read(p)
            self.assertFalse(a[::64, :, 3].any(), p.name)
        sys.path.insert(0, os.path.join(ROOT, 'scripts'))
        import paper_doll as P
        f = np.zeros((64, 64, 4), 'u1'); f[0, 20:40] = (30, 20, 30, 255); f[1:50, 20:40] = (200, 150, 90, 255); f[1:50, (19, 40)] = (30, 20, 30, 255)
        up = P.lifted(f, 46)
        self.assertTrue((up[0, 19:41, 0] == 30).all() and up[0, 19:41, 3].all())

    def test_cards_for_the_painter(self):
        for cmd, size in (('design', (2560, 1440)), ('sheet', (2160, 2880))):
            p = os.path.join(self.d, cmd + '.png')
            self.assertEqual(run('scripts/paper_doll.py', cmd, p, '--kind', 'set', '--clothes', 'a plum coat')[0], 0)
            self.assertEqual(Image.open(p).size, size)
            self.assertIn('a plum coat', Path(p[:-4] + '.txt').read_text())


if __name__ == '__main__':
    unittest.main()
