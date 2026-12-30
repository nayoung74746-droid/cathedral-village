"""Mode B: rebuild a flat 640 x 360 layout in nine overlapping tiles, without a 3D model. Needs numpy and Pillow only.

  grid              --src SHELL.png --out-640 S640.png --out-grid GRID.png
                        shrinks the first shell to 640 x 360 and draws a red 64 x 36 grid over it (2x), to name places
  hybrid-guide      --canvas S640.png --x0 384 --y0 108 [--point-top 36] [--point-right 72] --out GUIDE.png
                        1344 x 756 guide of one 256 x 144 tile: finished overlap strips as hard squares, the unfinished rest smooth
  verify-composite  --canvas S640.png --tile-raw RAW.png --tile-256 T.png --x0 384 --y0 108 [--anchor-box 8 8 248 136] [--paste-box 0 0 256 144] --out S640.png
                        shrinks the painted tile, measures how far it moved and how well it fits on the anchor box, sets it into the canvas
  seam-audit        --master M.png --out-1080p M1080.png --out-audit SEAMS.png [--ref-640 OLD.png --out-compare SIDE.png]
                        the four places where tiles meet, at 300 %

Taken over from the V6.2 tool of the same name, with the same commands; ImageMagick is no longer needed.
"""
import argparse
import numpy as np
from PIL import Image

W, H, TW, TH, S = 640, 360, 256, 144, 5.25


def mitchell(a, w, h):
    """smooth resize with the Mitchell filter (B = C = 1/3): softer than hard squares, no ringing"""
    def weights(n, m):
        s = m / n
        r = 2 * max(1, 1 / s)
        c = (np.arange(m) + .5) / s - .5
        i = np.floor(c - r).astype(int)[:, None] + np.arange(int(np.ceil(2 * r)) + 2)
        x = np.abs(c[:, None] - i) * min(1, s)
        k = np.where(x < 1, (7 * x ** 3 - 12 * x ** 2 + 16 / 3) / 6, np.where(x < 2, (-7 / 3 * x ** 3 + 12 * x ** 2 - 20 * x + 32 / 3) / 6, 0))
        return np.clip(i, 0, n - 1), k / k.sum(1, keepdims=True)
    a = a.astype(float)
    i, k = weights(a.shape[0], h)
    a = np.einsum('ij,ij...->i...', k, a[i])
    i, k = weights(a.shape[1], w)
    a = np.einsum('ij,hij...->hi...', k, a[:, i])
    return np.clip(a.round(), 0, 255).astype('u1')


rgb = lambda p: np.asarray(Image.open(p).convert('RGB'))
save = lambda a, p: Image.fromarray(a).save(p)
point = lambda a, w, h: np.asarray(Image.fromarray(a).resize((w, h), 0))


def cmd_grid(A):
    a = mitchell(rgb(A.src), W, H)
    save(a, A.out_640)
    g = a.copy()
    g[:, ::64] = g[::36] = (255, 80, 80)
    save(point(g, 1280, 720), A.out_grid)
    print('saved %s and the grid %s' % (A.out_640, A.out_grid))


def cmd_guide(A):
    t = rgb(A.canvas)[A.y0:A.y0 + TH, A.x0:A.x0 + TW]
    if t.shape[:2] != (TH, TW):
        raise SystemExit('the tile leaves the canvas')
    w, h = round(TW * S), round(TH * S)
    out = np.zeros((h, w, 3), 'u1')
    top, left = A.point_top, TW - A.point_right
    for y0, y1, x0, x1, hard in ((0, top, 0, TW, True), (top, TH, 0, left, False), (top, TH, left, TW, True)):
        if y1 > y0 and x1 > x0:
            Y0, Y1, X0, X1 = (round(v * S) for v in (y0, y1, x0, x1))
            out[Y0:Y1, X0:X1] = (point if hard else mitchell)(t[y0:y1, x0:x1], X1 - X0, Y1 - Y0)
    save(out, A.out)
    print('guide %s: %d x %d, hard squares: top %d, right %d' % (A.out, w, h, A.point_top, A.point_right))


def cmd_composite(A):
    t = np.asarray(Image.open(A.tile_raw).convert('RGB').resize((TW, TH), Image.Resampling.BOX))
    save(t, A.tile_256)
    ref = rgb(A.canvas).copy()
    if ref.shape[:2] != (H, W):
        raise SystemExit('the canvas must be 640 x 360')
    ax0, ay0, ax1, ay1 = A.anchor_box
    best = None
    ty, tx = np.mgrid[ay0:ay1:2, ax0:ax1:2]
    for dy in range(-4, 5):
        for dx in range(-4, 5):
            y, x = A.y0 + ty + dy, A.x0 + tx + dx
            k = (y >= 0) & (y < H) & (x >= 0) & (x < W)
            e = np.abs(t[ty[k], tx[k]].astype(int) - ref[y[k], x[k]]).sum(-1).mean()
            if best is None or e < best[0]:
                best = (e, dx, dy)
    e, dx, dy = best
    print('measured shift (%+d, %+d), difference on the anchor box %.2f' % (dx, dy, e))
    px0, py0, px1, py1 = A.paste_box
    ty, tx = np.mgrid[py0:py1, px0:px1]
    y, x = A.y0 + ty + dy, A.x0 + tx + dx
    k = (y >= 0) & (y < H) & (x >= 0) & (x < W)
    ref[y[k], x[k]] = t[ty[k], tx[k]]
    save(ref, A.out)
    print('saved', A.out)


def cmd_seams(A):
    m = rgb(A.master)
    save(point(m, 1920, 1080), A.out_1080p)
    if A.ref_640 and A.out_compare:
        save(np.concatenate([point(rgb(A.ref_640), 1280, 720), np.full((720, 16, 3), (20, 26, 35), 'u1'), point(m, 1280, 720)], 1), A.out_compare)
    o = np.full((550, 730, 3), (20, 26, 35), 'u1')
    for i, (x, y) in enumerate(((140, 88), (335, 88), (136, 196), (340, 196))):
        r, c = divmod(i, 2)
        o[r * 280:r * 280 + 270, c * 370:c * 370 + 360] = point(m[y:y + 90, x:x + 120], 360, 270)
    save(o, A.out_audit)
    print('saved %s and the four meeting places %s' % (A.out_1080p, A.out_audit))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest='cmd', required=True)
    p = sub.add_parser('grid'); [p.add_argument(k, required=True) for k in ('--src', '--out-640', '--out-grid')]; p.set_defaults(f=cmd_grid)
    p = sub.add_parser('hybrid-guide'); [p.add_argument(k, required=True) for k in ('--canvas', '--out')]; [p.add_argument(k, type=int, required=True) for k in ('--x0', '--y0')]
    p.add_argument('--point-top', type=int, default=0); p.add_argument('--point-right', type=int, default=0); p.set_defaults(f=cmd_guide)
    p = sub.add_parser('verify-composite'); [p.add_argument(k, required=True) for k in ('--canvas', '--tile-raw', '--tile-256', '--out')]; [p.add_argument(k, type=int, required=True) for k in ('--x0', '--y0')]
    p.add_argument('--anchor-box', type=int, nargs=4, default=[8, 8, 248, 136]); p.add_argument('--paste-box', type=int, nargs=4, default=[0, 0, 256, 144]); p.set_defaults(f=cmd_composite)
    p = sub.add_parser('seam-audit'); [p.add_argument(k, required=True) for k in ('--master', '--out-1080p', '--out-audit')]; p.add_argument('--ref-640'); p.add_argument('--out-compare'); p.set_defaults(f=cmd_seams)
    A = ap.parse_args()
    A.f(A)


if __name__ == '__main__':
    main()
