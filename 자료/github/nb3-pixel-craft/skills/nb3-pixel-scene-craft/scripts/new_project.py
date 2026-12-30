#!/usr/bin/env python3
"""Lays out a project folder for living scenes, or adds one more scene to it. Nothing is ever written into the skill itself.

  python3 new_project.py DIR                                              first scene: the finished starter "Heron Mill", ready to run
  python3 new_project.py DIR --scene 2_tea_garden --name "Tea Garden"     one more scene, again a copy of the starter to change

  DIR/_kit/             tools, 3D parts, finished things (a copy of kit/ of this skill)
  DIR/2_tea_garden/     plan.py build_scene.py place.py live.py walk.py make.sh       <- you work here
  DIR/live/             the page that shows the scenes; make.sh puts the finished scene into live/2_tea_garden/
"""
import argparse, json, os, re, shutil, sys

SKILL = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
PAGE = ('page/index.html', 'page/main.js', 'page/scene.js', 'page/water.js', 'page/walk.js', 'page/paths.js', 'page/figure_walk.png', 'page/figure_sit.png')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('dir'); ap.add_argument('--scene', default='1_heron_mill', help='name of the folder: letters, digits, _ and -'); ap.add_argument('--name', default='', help='the name people read')
    A = ap.parse_args()
    root, scene = os.path.abspath(A.dir), os.path.join(os.path.abspath(A.dir), A.scene)
    if not re.fullmatch(r'[A-Za-z0-9_-]+', A.scene) or A.scene in ('_kit', 'live'):
        sys.exit('a scene folder has only letters, digits, _ and -, and is not called _kit or live: ' + A.scene)
    if os.path.commonpath([root, SKILL]) == SKILL:
        sys.exit('not inside the skill: choose a folder of your own project')
    if os.path.exists(scene):
        sys.exit(scene + ' exists already, nothing was changed')
    name = A.name or re.sub(r'^\d+[_-]*', '', A.scene).replace('_', ' ').title()
    if "'" in name or '\\' in name:
        sys.exit('no quotation marks in the name')

    leave = shutil.ignore_patterns('__pycache__', '*.pyc', '.DS_Store', 'work')
    if not os.path.exists(os.path.join(root, '_kit')):
        shutil.copytree(os.path.join(SKILL, 'kit'), os.path.join(root, '_kit'), ignore=leave)
    shutil.copytree(os.path.join(SKILL, 'starter_scene'), scene, ignore=leave)
    for f in os.listdir(scene):
        if f.endswith('.py'):
            p = os.path.join(scene, f)
            t = open(p, encoding='utf8').read()
            open(p, 'w', encoding='utf8').write(t.replace('Heron Mill', name))
    os.chmod(os.path.join(scene, 'make.sh'), 0o755)

    live = os.path.join(root, 'live')                                   # the page with everything it needs: live/ can be put on a web server as it is
    os.makedirs(live, exist_ok=True)
    for f in PAGE:
        if not os.path.exists(os.path.join(live, os.path.basename(f))):
            shutil.copyfile(os.path.join(root, '_kit', f), os.path.join(live, os.path.basename(f)))
    p = os.path.join(live, 'scenes.json')                               # the list the page offers
    names = json.load(open(p, encoding='utf8')) if os.path.exists(p) else {}
    names[A.scene] = name
    json.dump(names, open(p, 'w', encoding='utf8'), ensure_ascii=False, indent=1)
    print('scene ', scene)
    print('make   cd %s && BLENDER=/path/to/blender PY=python3 ./make.sh' % scene)
    print('look   python3 -m http.server 8123 -d %s     then http://127.0.0.1:8123/?scene=%s   (&walk=1 to walk about)' % (live, A.scene))


if __name__ == '__main__':
    main()
