#!/usr/bin/env python3
"""What is here and what is missing? Looks only: installs nothing, renders nothing.

  python3 preflight.py                 Python parts, Blender, the files of the kit
  python3 preflight.py --require-bpy   also starts Blender once and asks for its bpy (or imports bpy if this Python has it)

Blender is looked for in $BLENDER, in PATH, in /opt/blender/blender and in the Applications folder of a Mac.
Exit code 0 = everything needed is here. Without Blender the painted ways still work: cards, sheets, animals, checks.
"""
import argparse, importlib, json, os, platform, shutil, subprocess, sys

KIT = os.path.abspath(os.environ.get('PVKIT') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'kit'))
FILES = 'flowback nbprompt pixelize pixelize_noise props_flow pvkit pvparts pvpix sheets'.split()
NEED = {'numpy': 'numpy', 'PIL': 'Pillow', 'scipy': 'scipy', 'numba': 'numba'}


def blender():
    for p in (os.environ.get('BLENDER'), shutil.which('blender'), '/opt/blender/blender', '/Applications/Blender.app/Contents/MacOS/Blender'):
        if p and os.path.exists(p):
            return p


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--require-bpy', action='store_true')
    a = ap.parse_args()
    r = dict(python=sys.version.split()[0], executable=sys.executable, platform=platform.platform(), modules={}, actual_render_calls=0)
    for m, pip in NEED.items():
        try:
            r['modules'][m] = dict(available=True, version=importlib.import_module(m).__version__)
        except Exception as e:
            r['modules'][m] = dict(available=False, error='%s: %s' % (type(e).__name__, e), install='python3 -m pip install ' + pip)
    b = blender()
    r['blender_cli'] = dict(path=b, version_command_passed=False)
    if b:
        q = subprocess.run([b, '--version'], capture_output=True, text=True, timeout=60)
        r['blender_cli'].update(version_command_passed=q.returncode == 0, first_line=(q.stdout or q.stderr).splitlines()[:1])
    if a.require_bpy:
        try:
            r['modules']['bpy'] = dict(available=True, version=importlib.import_module('bpy').app.version_string, where='this Python')
        except Exception as e:
            r['modules']['bpy'] = dict(available=False, error=str(e))
            if b:
                q = subprocess.run([b, '-b', '--factory-startup', '--python-exit-code', '1', '--python-expr', 'import bpy, numpy; print("BPY", bpy.app.version_string)'], capture_output=True, text=True, timeout=120)
                v = [l[4:] for l in q.stdout.splitlines() if l.startswith('BPY ')]
                if v and q.returncode == 0:
                    r['modules']['bpy'] = dict(available=True, version=v[0], where='inside Blender')
    lack = [f + '.py' for f in FILES if not os.path.exists(os.path.join(KIT, f + '.py'))]
    r['kit'] = dict(folder=KIT, complete=not lack, missing=lack)
    ok = all(m['available'] for m in r['modules'].values())
    r['passed_required_modules'] = ok
    r['passed'] = ok and r['blender_cli']['version_command_passed'] and not lack
    print(json.dumps(r, ensure_ascii=False, indent=2))
    return 0 if r['passed'] else 1


if __name__ == '__main__':
    raise SystemExit(main())
