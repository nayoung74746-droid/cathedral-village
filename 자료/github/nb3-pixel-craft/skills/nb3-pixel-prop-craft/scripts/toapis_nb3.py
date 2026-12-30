#!/usr/bin/env python3
"""Sends pictures and a text to the image model (Nano Banana 3 through ToAPIs) and saves the answer. Python only.

  one     python3 toapis_nb3.py --out OUT.png --prompt-file P.txt --refs A.png B.png --size 16:9 [--resolution 2K]
  many    python3 toapis_nb3.py --jobs JOBS.json --out-dir DIR [--par 4]
              JOBS.json = [{"out": "tree_a", "refs": ["card.png", "style.png"], "prompt": "..." or "prompt_file": "p.txt", "size": "16:9"}, ...]

Key       TOAPIS_API_KEY from the environment, or --env-file FILE with one line TOAPIS_API_KEY=... The file lives outside every repository. The key is never printed.
Money     every order costs. --cap (US dollars, default 10) is counted over the record DIR/toapi_ledger.json, orders still running included; past it nothing starts.
          An output that exists already is skipped, so the same command can be run again after an interruption. A refused order costs nothing.
Errors    503: one new try after 15 s. 429 (too many) and every other refusal: no new try, read the message.
"""
import argparse, fcntl, hashlib, json, os, sys, threading, time, urllib.error, urllib.request, uuid
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

PRICE = {'1K': .02, '2K': .025, '4K': .04}                        # US dollars a picture, December 2026: look at the price list before a large order
AGENT = {'User-Agent': 'python-client/1.0'}
LK = threading.Lock()


def key(env_file):
    k = os.environ.get('TOAPIS_API_KEY', '').strip()
    for p in ([env_file] if env_file else []) if not k else []:
        for l in open(p):
            if l.strip().startswith('TOAPIS_API_KEY='):
                k = l.split('=', 1)[1].strip().strip('"\'')
    if not k:
        raise SystemExit('no key: set TOAPIS_API_KEY or give --env-file')
    return k


class Desk:
    def __init__(s, a, state):
        s.a, s.key, s.dir = a, key(a.env_file), Path(state)
        s.dir.mkdir(parents=True, exist_ok=True)
        s.ledger, s.urls = s.dir / 'toapi_ledger.json', s.dir / 'toapi_urls.json'

    def __enter__(s):                                              # several processes may share one record
        LK.acquire(); s.f = open(s.dir / 'toapi.lock', 'w'); fcntl.flock(s.f, fcntl.LOCK_EX)

    def __exit__(s, *_):
        s.f.close(); LK.release()

    def load(s, f, d):
        return json.loads(f.read_text()) if f.exists() else d

    def save(s, f, d):
        t = f.with_suffix('.tmp'); t.write_text(json.dumps(d, indent=1)); t.replace(f)

    def call(s, path, body=None, kind='application/json'):
        h = {'Authorization': 'Bearer ' + s.key, **AGENT, **({'Content-Type': kind} if body else {})}
        for again in (True, False):
            try:
                with urllib.request.urlopen(urllib.request.Request(s.a.base + path, data=body, headers=h), timeout=90) as f:
                    return json.loads(f.read())
            except urllib.error.HTTPError as e:
                t = e.read()[:400].decode(errors='replace')
                if e.code != 503 or not again:
                    raise RuntimeError('HTTP %d %s' % (e.code, t))
                time.sleep(s.a.wait)

    def upload(s, p):
        b = Path(p).read_bytes(); h = hashlib.md5(b).hexdigest()   # the server only sees a neutral file name
        with s:
            u = s.load(s.urls, {})
            if h not in u:
                m = uuid.uuid4().hex
                kind = 'png' if b[:4] == b'\x89PNG' else 'jpeg'
                body = ('--%s\r\nContent-Disposition: form-data; name="file"; filename="ref_%s.%s"\r\nContent-Type: image/%s\r\n\r\n' % (m, h[:10], kind, kind)).encode() + b + ('\r\n--%s--\r\n' % m).encode()
                r = s.call('/uploads/images', body, 'multipart/form-data; boundary=' + m)
                u[h] = (r.get('data') or {}).get('url') or r.get('url'); s.save(s.urls, u)
            return u[h]

    def book(s, e):
        with s:
            L = s.load(s.ledger, []); k = next((x for x in L if x['id'] == e['id']), None)
            if k:
                k.update(e)
            elif sum(x['usd'] for x in L) + e['usd'] > s.a.cap + 1e-9:
                return False
            else:
                L.append(e)
            s.save(s.ledger, L)
            return True

    def one(s, j):
        out = Path(j['out'])
        if out.exists() or (not out.suffix and any(out.parent.glob(out.name + '.*'))):
            return True, 'exists, skipped'
        text = j.get('prompt') or Path(j['prompt_file']).read_text().strip()
        usd, i = PRICE[s.a.resolution], uuid.uuid4().hex
        imgs = [s.upload(p) for p in j.get('refs', [])]
        if not s.book(dict(id=i, out=out.name, usd=usd, state='reserved')):
            return False, 'the limit of %.2f dollars would be passed, not started' % s.a.cap
        body = dict(model=s.a.model, prompt=text, size=j.get('size', s.a.size), n=1, response_format='url', output_format='png', metadata=dict(resolution=s.a.resolution, media_resolution='high'))
        if imgs:
            body['image_urls'] = imgs
        try:
            t = s.call('/images/generations', json.dumps(body).encode())
        except Exception as e:                                     # refused: nothing was started
            s.book(dict(id=i, usd=0, state='refused')); return False, str(e)
        task, t0 = t.get('id') or t.get('task_id') or (t.get('data') or {}).get('id'), time.time()
        s.book(dict(id=i, task=task, state='running'))
        while time.time() - t0 < 900:
            time.sleep(s.a.poll)
            try:
                r = s.call('/images/generations/%s' % task)
            except Exception:
                continue
            if r.get('status') in ('failed', 'error', 'cancelled'):
                s.book(dict(id=i, usd=0, state='failed')); return False, 'failed: ' + str(r.get('error'))[:300]
            if r.get('status') in ('completed', 'succeeded', 'success'):
                url = r['result']['data'][0]['url']
                b = urllib.request.urlopen(urllib.request.Request(url, headers=AGENT), timeout=120).read()
                ext = '.png' if b[:4] == b'\x89PNG' else '.jpg'
                f = out if out.suffix == ext else out.with_suffix(ext) if out.suffix else out.with_name(out.name + ext)
                f.parent.mkdir(parents=True, exist_ok=True); f.write_bytes(b)
                s.book(dict(id=i, usd=usd, state='done'))
                return True, 'saved %s after %.0f s' % (f, time.time() - t0)
        return False, 'no answer after 15 minutes, order %s' % task


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--out'); ap.add_argument('--prompt-file'); ap.add_argument('--refs', nargs='*', default=[])
    ap.add_argument('--jobs'); ap.add_argument('--out-dir', default='.'); ap.add_argument('--par', type=int, default=4)
    ap.add_argument('--size', default='16:9', help='aspect ratio: 16:9, 4:3, 1:1, 3:4, 9:16'); ap.add_argument('--resolution', default='2K', choices=list(PRICE))
    ap.add_argument('--model', default='gemini-nano-banana-3'); ap.add_argument('--env-file'); ap.add_argument('--cap', type=float, default=float(os.environ.get('TOAPIS_CAP', 10)))
    ap.add_argument('--record', default='', help='folder of the cost record; default: beside the output'); ap.add_argument('--base', default='https://api.toapis.com/v1')
    ap.add_argument('--poll', type=float, default=5, help=argparse.SUPPRESS); ap.add_argument('--wait', type=float, default=15, help=argparse.SUPPRESS)
    A = ap.parse_args()
    if bool(A.jobs) == bool(A.out) or (A.out and not A.prompt_file):
        ap.error('either --jobs, or --out with --prompt-file')
    if A.jobs:
        J, home = json.load(open(A.jobs)), Path(A.out_dir)
        for j in J:
            j['out'] = str(home / j['out'])
    else:
        J, home = [dict(out=A.out, refs=A.refs, prompt_file=A.prompt_file)], Path(A.out).resolve().parent
    D = Desk(A, A.record or home)

    def go(j):
        try:
            r = D.one(j)
        except Exception as e:
            r = (False, '%s %s' % (type(e).__name__, e))
        print(Path(j['out']).name + ':', r[1], flush=True)
        return r[0]
    with ThreadPoolExecutor(A.par) as ex:
        ok = list(ex.map(go, J))
    print('spent so far %.3f of %.2f dollars' % (sum(e['usd'] for e in D.load(D.ledger, [])), A.cap))
    sys.exit(not all(ok))


if __name__ == '__main__':
    main()
