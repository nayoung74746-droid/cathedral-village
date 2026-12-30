"""python3 -m unittest discover -s tests      no key, no network, no Blender: loops, the pixel grid, a card there and back, the checks"""
import json, os, subprocess, sys, tempfile, unittest
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SAMPLE = lambda n: os.path.join(ROOT, 'samples', n)
read = lambda p: np.asarray(Image.open(p).convert('RGBA')).astype(int)


def run(script, *a):
    r = subprocess.run([sys.executable, os.path.join(ROOT, 'scripts', script), *map(str, a)], capture_output=True, text=True, env={**os.environ, 'PVKIT': os.path.join(ROOT, 'kit')})
    return r.returncode, r.stdout + r.stderr


class Props(unittest.TestCase):
    def setUp(self):
        self.t = tempfile.TemporaryDirectory(); self.d = self.t.name
        self.at = lambda *n: os.path.join(self.d, *n)

    def tearDown(self):
        self.t.cleanup()

    def hard(self, a):
        self.assertTrue(set(np.unique(a[..., 3])) <= {0, 255}, 'half-clear pixels')
        self.assertFalse(a[a[..., 3] == 0].any(), 'clear pixels have a colour')

    def test_painted_poses_become_a_loop(self):
        code, out = run('starter_animal.py', 'cells', SAMPLE('duck_sheet.png'), self.at('f'), 'duck', '--row', 0, '--width', 200, '--stand', '--fps', 6)
        self.assertEqual(code, 0, out)
        F = [read(self.at('f', 'duck_%d.png' % i)) for i in range(4)]
        self.assertEqual(len({f.shape for f in F}), 1)
        for f in F:
            self.hard(f)
            self.assertTrue(26 <= f.shape[0] <= 34 and 28 <= f.shape[1] <= 38, f.shape)
        self.assertEqual(len({np.nonzero(f[..., 3])[0].max() for f in F}), 1, 'the feet leave their row')
        self.assertLessEqual(len({tuple(p) for f in F for p in f[f[..., 3] > 0][:, :3]}), 48, 'the frames do not share their tones')
        code, out = run('check_sprite.py', '--loop', *[self.at('f', 'duck_%d.png' % i) for i in range(4)], '--foot')
        self.assertEqual(code, 0, out)

    def test_one_drawing_swims_without_new_colours(self):
        code, out = run('starter_animal.py', 'bend', SAMPLE('koi.png'), self.at('f'), 'koi', '--head', 'left', '--frames', 16, '--amp', 3, '--fps', 12)
        self.assertEqual(code, 0, out)
        k = read(SAMPLE('koi.png')); tones = {tuple(p) for p in k[k[..., 3] > 0][:, :3]}
        seen = set()
        for i in range(16):
            f = read(self.at('f', 'koi_%d.png' % i)); self.hard(f)
            self.assertTrue({tuple(p) for p in f[f[..., 3] > 0][:, :3]} <= tones, 'a new colour')
            seen.add(f.tobytes())
        self.assertGreater(len(seen), 6)

    def test_grid_of_the_painter_is_found(self):
        code, out = run('prop_tool.py', 'grid', SAMPLE('duck_sheet.png'))
        self.assertEqual(code, 0, out)

    def test_a_card_is_the_answer_to_itself(self):
        for i, n in enumerate(('upright', 'level')):                      # two small things, 1:1
            a = read(SAMPLE('koi.png')).astype('u1')
            Image.fromarray(a if i else np.rot90(a).copy()).save(self.at(n + '.png'))
        code, out = run('prop_tool.py', 'card', self.at('card.png'), self.at('upright.png'), self.at('level.png'), '--things', 'a koi seen from above, head down; the same koi, head to the left')
        self.assertEqual(code, 0, out)
        self.assertIn('magenta', Path(self.at('card.txt')).read_text(encoding='utf8').lower())
        code, out = run('prop_tool.py', 'sheet', self.at('card.png'), self.at('back'), '--layout', self.at('card.json'))
        self.assertEqual(code, 0, out)
        for n in ('upright', 'level'):
            a, b = read(self.at(n + '.png')), read(self.at('back', n + '.png'))
            v = np.nonzero(a[..., 3]); w = np.nonzero(b[..., 3])
            size = lambda q: (q[0].max() - q[0].min(), q[1].max() - q[1].min())
            self.assertEqual(size(v), size(w), n)
            self.assertEqual(len(v[0]), len(w[0]), n + ' lost or won pixels')

    def test_a_stretched_answer_keeps_its_places(self):
        """some tools give 2752 x 1536 for 16:9, a little wider than the card. Things at the lower edge must not move"""
        r = np.random.RandomState(3); names = []
        for i in range(16):                                               # small chequered boxes, four rows down to the lower edge
            a = np.zeros((50, 90, 4), 'u1'); a[..., 3] = 255
            a[..., :3] = np.kron(r.randint(60, 200, (10, 18, 3)), np.ones((5, 5, 1)))
            a[..., 1] = np.maximum(a[..., 1], 90)
            names.append('box_%d' % i); Image.fromarray(a).save(self.at(names[-1] + '.png'))
        code, out = run('prop_tool.py', 'card', self.at('card.png'), *[self.at(n + '.png') for n in names])
        self.assertEqual(code, 0, out)
        Image.open(self.at('card.png')).resize((2752, 1536), Image.BICUBIC).save(self.at('answer.jpg'), quality=92)
        code, out = run('prop_tool.py', 'sheet', self.at('answer.jpg'), self.at('back'), '--layout', self.at('card.json'))
        self.assertEqual(code, 0, out)
        P = json.loads(Path(self.at('back', 'props.json')).read_text(encoding='utf8'))
        for n in names:
            self.assertEqual((P[n]['moved'], P[n]['w'], P[n]['h']), ([0, 0], 90, 50), n + '\n' + out)

    def test_drawings_become_letters_and_a_sheet(self):
        """the frames of the duck: one set of tones, one outline, every field on the ground; what does not fit is said"""
        code, out = run('starter_animal.py', 'cells', SAMPLE('duck_sheet.png'), self.at('f'), 'duck', '--row', 0, '--width', 200, '--stand')
        self.assertEqual(code, 0, out)
        os.remove(self.at('f', 'duck_strip.png'))
        code, out = run('pet_sheet.py', 'letters', self.at('f'), '--out', self.at('duck.txt'), '--tones', 10)
        self.assertEqual(code, 0, out)
        Path(self.at('plan.txt')).write_text('0 duck_0\n1 duck_1 low=1\n2 duck_2 up=2 // a hop\n12 duck_0 flip\n')
        code, out = run('pet_sheet.py', 'pack', self.at('duck.txt'), self.at('plan.txt'), self.at('duck.png'), '--cell', 48, '--ground', 40)
        self.assertEqual(code, 0, out)
        S = read(self.at('duck.png')); self.hard(S)
        self.assertEqual(S.shape, (96, 480, 4))
        low = lambda i: np.nonzero(S[i // 10 * 48:i // 10 * 48 + 48, i % 10 * 48:i % 10 * 48 + 48, 3])[0].max()
        self.assertEqual([low(i) for i in (0, 1, 2, 12)], [40, 40, 38, 40])
        self.assertLessEqual(len(np.unique(S[S[..., 3] > 0], axis=0)), 10)
        self.assertEqual((S[:48, :48, 3] > 0).sum(), (S[48:, 96:144, 3] > 0).sum())
        self.assertEqual(run('check_pet_sheet.py', self.at('duck.png'), '--cell', 48)[0], 0)
        Path(self.at('plan.txt')).write_text('0 duck_0 up=30\n')
        code, out = run('pet_sheet.py', 'pack', self.at('duck.txt'), self.at('plan.txt'), self.at('no.png'), '--cell', 48, '--ground', 40)
        self.assertNotEqual(code, 0); self.assertIn('does not fit', out); self.assertFalse(os.path.exists(self.at('no.png')))

    def test_the_practice_pup_learns_to_walk(self):
        """legs are found, eight steps for five directions, the body never changes, and the sheet passes its own check"""
        code, out = run('pet_walk.py', 'legs', SAMPLE('pup.txt'), '--out', self.at('legs.txt'))
        self.assertEqual(code, 0, out); self.assertNotIn('NOT every leg', out)
        code, out = run('pet_walk.py', 'walk', SAMPLE('pup.txt'), self.at('legs.txt'), '--out', self.at('all.txt'), '--plan', self.at('plan.txt'), '--look', self.at('look'))
        self.assertEqual(code, 0, out); self.assertNotIn('LOOK', out); self.assertTrue(os.path.exists(self.at('look.png')))
        with Image.open(self.at('look.gif')) as g:
            self.assertEqual(g.n_frames, 8)
        code, out = run('pet_sheet.py', 'pack', self.at('all.txt'), self.at('plan.txt'), self.at('pup.png'))
        self.assertEqual(code, 0, out)
        S = read(self.at('pup.png')); self.hard(S); self.assertEqual(S.shape, (160, 400, 4))
        side = [S[40 + 40 * ((16 + s) // 10 - 1):, (16 + s) % 10 * 40:][:40, :40] for s in range(8)]
        for s, d in zip(side, (0, 1, 1, 0, 0, 1, 1, 0)):                    # head and back: the same drawing, a row lower at the most
            self.assertTrue((s[5 + d:20 + d] == side[0][5:20]).all())
        self.assertEqual(len({s.tobytes() for s in side}), 8)
        code, out = run('check_pet_sheet.py', self.at('pup.png'), '--cell', 40, '--loops', '0-7,8-15,16-23,24-31,32-39')
        self.assertEqual(code, 0, out); self.assertNotIn('WARN', out)
        # walking again replaces the first walk; a leg that hangs in the air, and a file nobody can read, are said
        code, out = run('pet_walk.py', 'walk', self.at('all.txt'), self.at('legs.txt'), '--out', self.at('again.txt'))
        self.assertEqual(Path(self.at('again.txt')).read_bytes(), Path(self.at('all.txt')).read_bytes())
        text = Path(self.at('legs.txt')).read_text()
        Path(self.at('bad.txt')).write_text(text.replace('from=19 to=24', 'from=23 to=24', 1))
        code, out = run('pet_walk.py', 'walk', SAMPLE('pup.txt'), self.at('bad.txt'), '--out', self.at('no.txt'))
        self.assertEqual(code, 1); self.assertIn('hangs in the air', out)
        Path(self.at('bad.txt')).write_text(text.replace('wide=2', 'wide=two', 1))
        code, out = run('pet_walk.py', 'walk', SAMPLE('pup.txt'), self.at('bad.txt'), '--out', self.at('no.txt'))
        self.assertNotEqual(code, 0); self.assertIn('cannot be read', out); self.assertNotIn('Traceback', out)

    def test_a_pet_sheet_is_checked(self):
        """a loop of four small bodies: good, then with each fault the check is made for"""
        line, coat = (66, 30, 44, 255), (212, 146, 88, 255)

        def sheet(name, places, spoil=None):                              # one body for every place (x, y of its upper left corner), fields of 20
            a = np.zeros((20, 20 * len(places), 4), 'u1')
            for i, (x, y) in enumerate(places):
                a[y:y + 10, 20 * i + x:20 * i + x + 12] = line; a[y + 1:y + 9, 20 * i + x + 1:20 * i + x + 11] = coat
            if spoil:
                spoil(a)
            Image.fromarray(a).save(self.at(name)); return self.at(name)

        def soft(a): a[8, 6, 3] = 120
        def crumb(a): a[1, 1] = coat
        def cut(a): a[8:12, 0:4] = coat
        def check(path, *more): return run('check_pet_sheet.py', path, '--cell', 20, *more)

        code, out = check(sheet('good.png', [(4, 8), (4, 9), (3, 9), (4, 8)]), '--loops', '0-3')
        self.assertEqual(code, 0, out); self.assertNotIn('WARN', out)
        for name, spoil in (('soft.png', soft), ('crumb.png', crumb), ('cut.png', cut)):
            code, out = check(sheet(name, [(4, 8), (4, 9)], spoil))
            self.assertEqual(code, 1, name + out)
        code, out = check(sheet('stiff.png', [(4, 8)] * 4), '--loops', '0-3')
        self.assertIn('nailed down', out); self.assertIn('4 equal drawings', out)
        code, out = check(sheet('slides.png', [(4, 8), (5, 8), (4, 8), (3, 8)]), '--hops', '0-3')
        self.assertIn('WARN 0-3: hop', out)

    def test_the_check_finds_a_bad_sprite(self):
        a = read(SAMPLE('koi.png')).astype('u1'); a[a[..., 3] > 0, 3] = 255
        Image.fromarray(a).resize((90, 40), Image.BILINEAR).save(self.at('soft.png'))
        code, out = run('check_sprite.py', self.at('soft.png'))
        self.assertNotEqual(code, 0, out)


if __name__ == '__main__':
    unittest.main()
