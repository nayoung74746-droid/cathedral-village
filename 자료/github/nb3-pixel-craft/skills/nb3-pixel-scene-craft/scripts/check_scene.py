#!/usr/bin/env python3
"""Measures a finished living scene before anybody calls it finished.

  python3 check_scene.py DIR/live/1_heron_mill [--runs DIR/1_heron_mill/work/run]      exit code 1 when something is wrong

Without --runs: pictures, sheets, tracks, weight, walk map. With --runs also: did anything move between two lights?
"""
import argparse, glob, json, os, sys, zlib
import numpy as np
from PIL import Image

LUM = np.array([.299, .587, .114])
DRAWN = {'loop', 'sea', 'leaf', 'move', 'smoke', 'bird', 'petals', 'lamp', 'flutter', 'firefly', 'fire', 'drift'}      # what page/scene.js can play


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('scene'); ap.add_argument('--runs', default='', help='the folder with the Blender passes'); ap.add_argument('--name', default='t')
    A = ap.parse_args()
    bad = []

    def say(ok, text):
        print(' ok  ' if ok else ' BAD ', text)
        if not ok:
            bad.append(text)

    S = json.load(open(os.path.join(A.scene, 'scene.json')))
    W, H, R = S['w'], S['h'], np.array(S['rects']).reshape(-1, 5)
    print('%s: %d x %d, lights %s' % (S['name'], W, H, ' '.join(S['moods'])))
    size, light = {}, {}
    for m in S['moods']:
        a = np.asarray(Image.open(os.path.join(A.scene, 'still_%s.webp' % m)).convert('RGB'))
        light[m] = a @ LUM
        size[m] = os.path.getsize(os.path.join(A.scene, 'still_%s.webp' % m)) + sum(os.path.getsize(f) for f in glob.glob(os.path.join(A.scene, 'move_%s_*.webp' % m)))
        say(a.shape[:2] == (H, W), '%s: still picture %d x %d' % (m, a.shape[1], a.shape[0]))
        say((light[m] < 6).mean() < .25, '%s: %.0f %% nearly black, middle brightness %.0f' % (m, 100 * (light[m] < 6).mean(), np.median(light[m])))
        for i in range(S['sheets']):
            with Image.open(os.path.join(A.scene, 'move_%s_%d.webp' % (m, i))) as im:
                q = R[R[:, 0] == i]
                fits = not len(q) or (q[:, 1] + q[:, 3]).max() <= im.width and (q[:, 2] + q[:, 4]).max() <= im.height
                say(max(im.size) <= 2048 and fits, '%s: sheet %d is %d x %d' % (m, i, *im.size))
    if len(light) > 1:
        q = list(light.values())
        d = max(np.abs(a - b).mean() for i, a in enumerate(q) for b in q[i + 1:])
        say(d > 12, 'the lights differ by %.0f steps of brightness (a colour filter would not do)' % d)
    whole = sum(size.values()) + os.path.getsize(os.path.join(A.scene, 'scene.json'))
    say(whole < 10e6, 'weight %.1f MB in all lights, %.1f MB for the first picture' % (whole / 1e6, size[S['moods'][0]] / 1e6))

    kinds, n = {}, len(R)
    for t in S['tracks']:
        kinds[t['t']] = kinds.get(t['t'], 0) + 1
        for k in ('f', 'a', 'c', 'under', 'front', 'halo'):
            v = t.get(k) or []
            for f in v if v and isinstance(v[0], list) else [v]:
                if len(f) % 3 or any(not 0 <= f[i] < n for i in range(0, len(f), 3)):
                    say(False, 'a track of kind %s points to a box that is not there' % t['t'])
    say(set(kinds) <= DRAWN, 'tracks: ' + ', '.join('%d %s' % (v, k) for k, v in sorted(kinds.items())))
    z = [t['z'] for t in S['tracks']]
    say(z == sorted(z), 'tracks lie in the order of their depth')
    say(os.path.exists(os.path.join(A.scene, 'depth.png')), 'depth.png is there')

    p = os.path.join(A.scene, 'walk', 'walk_meta.json')
    if os.path.exists(p):
        M = json.load(open(p))
        g = M['nav']
        c = np.frombuffer(zlib.decompress(open(os.path.join(A.scene, 'walk', g['file']), 'rb').read()), '<u2')
        say(len(c) == g['gw'] * g['gh'] * g['layers'], 'walk map %d x %d cells on %d floor(s), %.0f m2 to walk on, %d seats' % (g['gw'], g['gh'], g['layers'], (c > 0).sum() * g['cellM'] ** 2, len(M['sitAnchors'])))
        say((M['width'], M['height']) == (W, H), 'the walk map belongs to this picture')
    else:
        print('  -   no walk map (make.sh walk)')

    if A.runs:
        first = None
        for m in S['moods']:
            q = np.load(os.path.join(A.runs, '%s_base_%s.npz' % (A.name, m)))
            table = {int(i): n for i, n in json.loads(str(q['names']))['obj'].items()}      # every session numbers its objects anew: compare the names
            i, k = np.unique(np.rint(q['ObjectIndex_X']).astype(int), return_inverse=True)
            o = np.array([table.get(int(n), '') for n in i])[k.reshape(-1)]
            if first is None:
                first, m0 = o, m
            else:
                d = (o != first).mean()
                say(d < .002, 'same model in %s and %s: %.3f %% of the pixels show another object' % (m0, m, 100 * d))
    print('all good' if not bad else '%d thing(s) to repair' % len(bad))
    sys.exit(bool(bad))


if __name__ == '__main__':
    main()
