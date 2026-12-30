"""pvbake - packs a living scene for the player: one still per mood, small changed pieces in sheets, one json.

  B = Bake(out, W, H, stills)                 stills: {mood: H x W x 3}
  f = B.frame({mood: H x W x 4}, x0, y0)      one frame of something that changes: cut into tight little boxes, equal boxes are stored once
  B.track('loop', z, frames=[f...], fps=..)   anything the player understands (see page/scene.js)
  B.save(name, ...)

Every box has the same place in the sheet of every mood, so moods can cross-fade without anything jumping.
"""
import json, os
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

TILE = 32


class Bake:
    def __init__(s, out, W, H, stills):
        s.out, s.W, s.H, s.stills = out, W, H, stills
        s.moods = list(stills)
        s.boxes, s.key, s.tracks = [], {}, []
        os.makedirs(out, exist_ok=True)

    def box(s, im):
        """im: {mood: h x w x 4}; returns its number"""
        k = b''.join(im[m].tobytes() for m in s.moods) + bytes(str(im[s.moods[0]].shape), 'ascii')
        k = hash(k)
        if k not in s.key:
            s.key[k] = len(s.boxes)
            s.boxes.append({m: im[m].copy() for m in s.moods})
        return s.key[k]

    def frame(s, im, x0=0, y0=0, tile=TILE, whole=False):
        """flat list [box, x, y, box, x, y, ...]"""
        a = np.maximum.reduce([im[m][..., 3] for m in s.moods]) > 0
        if not a.any():
            return []
        out = []
        if whole:
            regs = [tuple(ndi.find_objects(a.astype(int))[0])]
        else:
            lb, n = ndi.label(ndi.binary_dilation(a, np.ones((3, 3)), iterations=2))
            regs = []
            for r in ndi.find_objects(lb):
                h, w = r[0].stop - r[0].start, r[1].stop - r[1].start
                if h <= tile * 1.6 and w <= tile * 1.6:
                    regs.append((r, lb[r][a[r]].max() if a[r].any() else 0))
                    continue
                k = lb[r][a[r]]
                k = np.bincount(k).argmax()
                for y in range(r[0].start, r[0].stop, tile):
                    for x in range(r[1].start, r[1].stop, tile):
                        regs.append(((slice(y, min(y + tile, r[0].stop)), slice(x, min(x + tile, r[1].stop))), k))
            q = []
            for r, k in regs:
                m = a[r] & (lb[r] == k)
                if not m.any():
                    continue
                ys, xs = np.where(m)
                q.append(((slice(r[0].start + ys.min(), r[0].start + ys.max() + 1), slice(r[1].start + xs.min(), r[1].start + xs.max() + 1)), k))
            for r, k in q:
                m = lb[r] == k
                b = {}
                for md in s.moods:
                    v = im[md][r].copy()
                    v[~m | (v[..., 3] == 0)] = 0
                    b[md] = v
                out += [s.box(b), int(r[1].start + x0), int(r[0].start + y0)]
            return out
        for r in regs:
            b = {}
            for md in s.moods:
                v = im[md][r].copy()
                v[v[..., 3] == 0] = 0
                b[md] = v
            out += [s.box(b), int(r[1].start + x0), int(r[0].start + y0)]
        return out

    def diff(s, new, x0=0, y0=0, mask=None, **k):
        """new: {mood: h x w x 3}: only what differs from the still picture"""
        o = {}
        h, w = next(iter(new.values())).shape[:2]
        for m in s.moods:
            c = (new[m] != s.stills[m][y0:y0 + h, x0:x0 + w]).any(-1)
            if mask is not None:
                c &= mask
            o[m] = np.dstack([new[m], c * np.uint8(255)]).astype(np.uint8)
            o[m][~c] = 0
        un = np.maximum.reduce([o[m][..., 3] for m in s.moods]) > 0          # a pixel that changes in one mood is stored in all of them
        for m in s.moods:
            o[m][un] = np.dstack([new[m], np.full((h, w), 255, np.uint8)])[un]
        return s.frame(o, x0, y0, **k)

    def track(s, kind, z, /, **k):
        t = dict(t=kind, z=round(float(z), 3), **k)
        s.tracks.append(t)
        return t

    # ---------------- to disk
    def pack(s, AW=2048, AH=2048):
        o = sorted(range(len(s.boxes)), key=lambda i: (-s.boxes[i][s.moods[0]].shape[0], -s.boxes[i][s.moods[0]].shape[1]))
        pages, rect = [], [None] * len(s.boxes)
        for i in o:
            h, w = s.boxes[i][s.moods[0]].shape[:2]
            for p, sh in enumerate(pages + [None]):
                if sh is None:
                    pages.append([])
                    sh = pages[-1]
                for q in sh:                                                # shelves: y, height, filled to
                    if q[1] >= h and q[1] <= h * 1.35 + 3 and q[2] + w <= AW:
                        rect[i] = [p, q[2], q[0], w, h]
                        q[2] += w
                        break
                else:
                    y = sh[-1][0] + sh[-1][1] if sh else 0
                    if y + h > AH:
                        continue
                    sh.append([y, h, w])
                    rect[i] = [p, 0, y, w, h]
                break
        s.pages = [q[-1][0] + q[-1][1] for q in pages]
        return rect

    def save(s, meta, q=None):
        rect = s.pack()
        jobs = []
        for m in s.moods:
            jobs.append((Image.fromarray(s.stills[m]), 'still_' + m, {}))
            for p, h in enumerate(s.pages):
                a = np.zeros((h, 2048, 4), np.uint8)
                for i, r in enumerate(rect):
                    if r[0] == p:
                        a[r[2]:r[2] + r[4], r[1]:r[1] + r[3]] = s.boxes[i][m]
                jobs.append((Image.fromarray(a, 'RGBA'), 'move_%s_%d' % (m, p), dict(exact=False)))

        def put(j):
            f = os.path.join(s.out, j[1] + '.webp')
            j[0].save(f, lossless=True, quality=0 if os.environ.get('FAST') else 100, method=0 if os.environ.get('FAST') else 6, **j[2])      # FAST=1: for a quick look
            return j[1], os.path.getsize(f)
        with ThreadPoolExecutor(os.cpu_count()) as ex:                               # the encoder lets go of the interpreter: one core per picture
            size = dict(ex.map(put, jobs))
        J = dict(meta, w=s.W, h=s.H, moods=s.moods, sheets=len(s.pages), rects=[v for r in rect for v in r], tracks=sorted(s.tracks, key=lambda t: t['z']))
        t = json.dumps(J, separators=(',', ':'))
        open(os.path.join(s.out, 'scene.json'), 'w').write(t)
        size['scene.json'] = len(t)
        print('boxes', len(s.boxes), 'sheets', s.pages, 'tracks', len(s.tracks), 'MB', round(sum(size.values()) / 1e6, 2))
        print({k: round(v / 1e3) for k, v in size.items()})
        return size
