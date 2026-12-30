"""python3 -m unittest discover -s tests      the house rules of this repository (no key, no network, only the standard library)

One folder in skills/ = one complete skill. A new skill is one more folder, one line in .claude-plugin/marketplace.json,
one line in the table of the root SKILL.md and one in the README. These tests tell you what was forgotten."""
import hashlib, json, re, unittest
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parent.parent
HOME = 'nb3-pixel-character-craft'                                       # the skill in the root keeps this name for ever: people have it installed
SISTERS = sorted(p.parent for p in (ROOT / 'skills').glob('*/SKILL.md'))
TEXTS = sorted(p for p in ROOT.rglob('*.md') if '.git' not in p.parts)


def front(path):
    """the fields between the two --- lines (plain values and folded blocks are all we use)"""
    head = re.match(r'---\n(.*?)\n---\n', path.read_text(encoding='utf8'), re.S).group(1)
    out, key = {}, None
    for line in head.split('\n'):
        m = re.match(r'([a-z][\w-]*):\s*(.*)$', line)
        if m:
            key = m.group(1); out[key] = '' if m.group(2) in ('>-', '>', '|') else m.group(2)
        else:
            out[key] = (out[key] + ' ' + line.strip()).strip()
    return out


def anchors(text):
    """what GitHub makes of the headings"""
    text = re.sub(r'```.*?```', '', text, flags=re.S)
    return {re.sub(r'[^\w\- ]', '', h.lower()).replace(' ', '-') for h in re.findall(r'^#+ (.+)$', text, re.M)}


class Skills(unittest.TestCase):
    def test_name_and_description(self):
        for d in [ROOT, *SISTERS]:
            f = front(d / 'SKILL.md')
            self.assertEqual(f['name'], HOME if d == ROOT else d.name)
            self.assertRegex(f['name'], r'^[a-z0-9]+(-[a-z0-9]+)*$')
            self.assertLessEqual(len(f['name']), 64)
            self.assertTrue(80 < len(f['description']) <= 1024, (d.name, len(f['description'])))
            self.assertLessEqual(len(f.get('compatibility', '')), 500)
            self.assertLess(len((d / 'SKILL.md').read_text(encoding='utf8').split('\n')), 500)
            self.assertTrue((d / 'LICENSE').is_file(), d)

    def test_every_skill_can_be_found(self):
        for text in ('SKILL.md', 'README.md'):
            t = (ROOT / text).read_text(encoding='utf8')
            for d in SISTERS:
                self.assertIn('skills/%s/SKILL.md' % d.name, t, text)
        market = json.loads((ROOT / '.claude-plugin' / 'marketplace.json').read_text(encoding='utf8'))
        listed = {p['name']: p['source'] for p in market['plugins']}
        self.assertEqual(listed, {HOME: './', **{d.name: './skills/' + d.name for d in SISTERS}})
        plugin = json.loads((ROOT / '.claude-plugin' / 'plugin.json').read_text(encoding='utf8'))
        self.assertEqual((plugin['name'], plugin['skills']), (HOME, ['./']), 'without "skills": ["./"] the root skill gets lost beside the folder skills/')

    def test_links_and_pictures(self):
        bad = []
        for f in TEXTS:
            t = re.sub(r'```.*?```', '', f.read_text(encoding='utf8'), flags=re.S)
            for link in re.findall(r'\]\(([^)\s]+)\)', t) + re.findall(r'(?:src|href)="([^"]+)"', t):
                if re.match(r'(https?:|mailto:)', link):
                    continue
                path, _, mark = unquote(link).partition('#')
                to = (f.parent / path).resolve() if path else f
                if not to.exists() or ROOT not in [to, *to.parents]:
                    bad.append('%s -> %s' % (f.relative_to(ROOT), link))
                elif mark and to.suffix == '.md' and mark not in anchors(to.read_text(encoding='utf8')):
                    bad.append('%s -> %s (no such heading)' % (f.relative_to(ROOT), link))
        self.assertEqual(bad, [])

    def test_a_folder_works_alone(self):
        """paths named in a sister skill lie in that skill; links that leave the folder would be dead in a copy"""
        bad = []
        for d in SISTERS:
            for f in [d / 'SKILL.md', *sorted((d / 'references').glob('*.md'))]:
                t = f.read_text(encoding='utf8')
                bad += ['%s: %s' % (f.relative_to(ROOT), p) for p in re.findall(r'\]\(((?:\.\./){2,}[^)]*)\)', t)]
                for p in re.findall(r'(?:\$S|\$SKILL|SKILL|`)/?((?:references|scripts|kit|samples|tests|starter_scene)/[\w./-]*[\w/])', t):
                    if not (d / p).exists():
                        bad.append('%s: %s' % (f.relative_to(ROOT), p))
        self.assertEqual(bad, [])

    def test_shared_files_are_the_same(self):
        """every skill carries its own copy, because each has to work alone. Change one, change all"""
        seen = {}
        for d in SISTERS:
            for f in [*d.glob('kit/*.py'), *d.glob('scripts/*.py')]:
                seen.setdefault(f.name, {})[str(f.relative_to(ROOT))] = hashlib.md5(f.read_bytes()).hexdigest()
        self.assertEqual({n: v for n, v in seen.items() if len(set(v.values())) > 1}, {})


if __name__ == '__main__':
    unittest.main()
