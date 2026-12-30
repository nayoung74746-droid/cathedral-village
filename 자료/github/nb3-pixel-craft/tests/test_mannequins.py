"""the grey figures: sheets, cards and the cutter have to agree. Needs pillow and numpy; without them these tests are skipped"""
import contextlib, io, json, os, sys, tempfile, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'tools'))
try:
    import numpy as np
    from PIL import Image
except ImportError:
    raise unittest.SkipTest('pillow and numpy are not installed')
import build_action_mannequins as act
import build_mannequin_library as lib
import extract_nb3_strip as cutter

MAN = ROOT / 'mannequins'
ROW = dict(S=0, SE=1, E=2, NE=3, N=4)
solid = lambda im: np.asarray(im.convert('RGBA'))[..., 3] > 0


class Mannequins(unittest.TestCase):
    def cut(self, card, archetype, how):
        with tempfile.TemporaryDirectory() as t:
            raw, out = os.path.join(t, 'raw.jpg'), os.path.join(t, 'out.png')
            with Image.open(card) as im:
                im.convert('RGB').save(raw, quality=92)                       # as a painter sends it back
            with contextlib.redirect_stdout(io.StringIO()):
                how(raw, archetype, None, out)
            with Image.open(out) as im:
                return solid(im)

    def test_the_cutter_gives_back_the_figure(self):
        """nobody jumps to the side from frame to frame: every pixel comes back to its place"""
        for a, cell in (('studio_64', 64), ('heroic_128', 128)):
            for kind in ('walk', 'run'):
                sheet = solid(Image.open(MAN / a / 'iso8' / (kind + '.png')))
                for d in ('SE', 'E', 'N'):
                    row = sheet[ROW[d] * cell:(ROW[d] + 1) * cell]
                    if a == 'studio_64':
                        got = self.cut(MAN / a / 'iso8' / 'cards' / ('ref2_%s_%s_2x4.png' % (kind, d)), a, cutter.extract_8_frames_2x4)
                    else:
                        got = np.concatenate([self.cut(MAN / a / 'iso8' / 'cards' / ('ref2_%s_%s_%s.png' % (kind, d, h)), a, cutter.extract_4_frames) for h in ('h0', 'h1')], 1)
                    self.assertEqual(int((got != row).sum()), 0, (a, kind, d))

    def test_actions(self):
        cat = json.loads((MAN / 'actions' / 'ACTIONS_CATALOG.json').read_text(encoding='utf8'))['actions']
        self.assertEqual({a['id'] for a in cat}, set(act.ACTIONS))
        for a in cat:
            sheet = solid(Image.open(ROOT / a['skeleton']))
            for key, top in (('ref2CardSE', 0), ('ref2CardNE', 128)):
                if key in a:
                    self.assertEqual(int((self.cut(ROOT / a[key], 'studio_64', cutter.extract_4_frames) != sheet[top:top + 64]).sum()), 0, a['id'])
            if a['heightMode'] == 'stand':
                rows = np.flatnonzero(sheet[:64, :64].any(1))
                self.assertGreaterEqual(rows[-1] - rows[0] + 1, 55, a['id'] + ': smaller than the walk')

    def test_the_near_arm_is_seen(self):
        """a dark line parts the bright arm from the bright chest in the directions that are generated"""
        im = np.asarray(Image.open(MAN / 'studio_64' / 'iso8' / 'walk.png').convert('RGBA')).astype(int)
        for r in (1, 3):
            for f in range(8):
                chest = im[r * 64 + 26:r * 64 + 36, f * 64:f * 64 + 64]
                dark = (chest[..., 3] > 0) & (chest[..., :3].max(-1) < 40)
                self.assertGreaterEqual(np.median(dark.sum(1)), 3, (r, f))

    def test_the_piglet_has_an_eye(self):
        for kind in ('walk', 'run', 'idle'):
            im = np.asarray(Image.open(MAN / 'quad_pet_64' / 'teacup_piggy' / 'iso8' / (kind + '.png')).convert('RGBA')).astype(int)[128:192]
            for f in range(8):
                c = im[:, f * 64:f * 64 + 64]; k = (c[..., 3] > 0) & (c[..., :3].max(-1) < 40)
                block = k[:-1, :-1] & k[1:, :-1] & k[:-1, 1:] & k[1:, 1:]
                top = np.flatnonzero((c[..., 3] > 0).any(1))[0]; right = np.nonzero(c[..., 3])[1].max()
                self.assertTrue(block[top + 5:top + 18, right - 9:right - 1].any(), (kind, f))


if __name__ == '__main__':
    unittest.main()
