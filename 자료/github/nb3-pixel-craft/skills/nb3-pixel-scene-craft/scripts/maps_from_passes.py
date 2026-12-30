"""Makes the maps folder of the tile way (Mode A) out of one render of the 3D scene, so that Blender can serve as the grey model.

  python3 maps_from_passes.py PASS.npz OUTDIR [--picture PIXELS.png] [--soft leaf,flower] [--ground pave,cobble]

PASS.npz  = what build_scene.py --px writes (one sample per pixel: colour, position, normal, object, material)
PICTURE   = the pixel picture of the same render, if there is one; it becomes 01_color.png. Without it the plain render is used

  01_color.png        the guide for domino_v52.py init --guide
  02_hard_mask.png    white = architecture and things (stay sharp), black = leaves, water, open ground
  05_walk_nav.png     R 128 + 2 x distance to the nearest wall in pixels (below 128 = blocked), G height above the lowest floor x 4, B what the ground is:
                      40 wood, 80 sand, 120 stairs, 160 soil and grass, 200 stone, 240 wash of the waves, 0 = no floor
  05_depth16.png      where something stands: D = R * 256 + B = picture row of its foot; a person whose foot is higher up on the picture (smaller row) is hidden.
                      G 0 = solid, 128 = leaves overhead (shown see-through). Clear where one sees only ground
  06_water_map.png    R 255 = water
  06_scene_meta.json  size, scale, camera

This is what one sees from above, good for painting, for the audit and for a first walk. The exact map for the game comes from make.sh walk.
"""
import argparse, json, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

KY, KZ = 11.313708499, 27.712812921                              # pixels per metre: (x - y) down, z up, at 32 px per metre
WATER = ('water', 'harbour', 'sea', 'stream', 'pool', 'canal', 'fall', 'foam')
LEAFY = ('leaf', 'core', 'cherry', 'blade', 'petal', 'flower', 'lavender', 'moss', 'fern', 'bloom', 'grass')
KIND = ((120, ('step', 'stair')), (160, ('grass', 'lawn', 'dirt')), (80, ('sand',)), (40, ('wood', 'plank', 'deck', 'parquet')),
        (200, ('pav', 'cobble', 'rampart', 'stone_l', 'flag', 'ashlar', 'marble', 'brick', 'floor')))        # soil is missing on purpose: nobody walks on flower beds and tree pits


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('npz'); ap.add_argument('out'); ap.add_argument('--picture', default='')
    ap.add_argument('--soft', default='', help='more material words for leaves'); ap.add_argument('--ground', default='', help='more material words for stone ground')
    A = ap.parse_args()
    z = np.load(A.npz, allow_pickle=True)
    names = json.loads(str(z['names']))
    X, Y, Z = (z['Position_' + k].astype(float) for k in 'XYZ')
    N, mat, hit = z['Normal_Z'], z['MaterialIndex_X'].astype(int), z['Combined_A'] > .5
    H, W = Z.shape
    word = np.array([''] + [names['mat'].get(str(i), '').lower() for i in range(1, max(mat.max() + 1, 2))], dtype=object)
    has = lambda keys: np.array([any(k and k in w for k in keys) for w in word])[mat] & hit
    water, leafy = has(WATER), has(LEAFY + tuple(A.soft.split(',')))

    surf = np.zeros((H, W), int)
    for v, keys in KIND:
        surf[(surf == 0) & has(keys + (tuple(A.ground.split(',')) if v == 200 else ()))] = v
    flat = hit & (N > .9) & ~water & (surf > 0)
    # floors: heights that carry a large flat area (a table top or a window sill does not); heights less than .15 m apart are one floor, stairs are floor at any height
    v, n = np.unique(np.round(Z[flat & (surf != 120)] / .05).astype(int), return_counts=True)
    v, n, levels = v[n > max(400, W * H * .004)], n[n > max(400, W * H * .004)], []
    for a in np.split(np.arange(len(v)), np.where(np.diff(v) > 3)[0] + 1):
        if len(a):
            levels.append(round(float(v[a[np.argmax(n[a])]] * .05), 2))
    if not levels:
        raise SystemExit('no floor found: name the ground materials with --ground')
    floor = flat & ((np.min([np.abs(Z - l) for l in levels], 0) < .13) | (surf == 120))

    # height of the ground under every pixel = the highest floor that is not above it; what rises over it stands there
    ground = np.full((H, W), levels[0])
    for l in levels:
        ground = np.where(Z >= l - .06, l, ground)
    up = hit & ~water & ~floor & (Z - ground > .10)
    row = (np.mgrid[0:H, 0:W][0] + .5) + KZ * (Z - ground)                       # where the point would sit if it lay on its floor
    D = np.where(up, np.clip(np.floor(row), 1, 65535), 0).astype(int)
    over = up & leafy & (Z - ground > 1.9)

    d_in, d_out = ndi.distance_transform_edt(floor), ndi.distance_transform_edt(~floor)
    nav = np.stack([np.clip(np.round(128 + 2 * np.where(floor, d_in, -d_out)), 0, 255),
                    np.where(floor, np.clip(np.round((Z - Z[floor].min()) * KZ * 4), 0, 255), 0), np.where(floor, surf, 0)], -1).astype('u1')
    dep = np.stack([D >> 8, np.where(over, 128, 0), D & 255, np.where(D > 0, 255, 0)], -1).astype('u1')
    if A.picture:
        col = np.asarray(Image.open(A.picture).convert('RGB'))
        if col.shape[:2] != (H, W):
            raise SystemExit('the picture is %d x %d, the render %d x %d' % (col.shape[1], col.shape[0], W, H))
    else:
        c = np.clip(np.stack([z['Combined_' + k] for k in 'RGB'], -1), 0, 1)
        col = (np.where(c <= .0031308, 12.92 * c, 1.055 * c ** (1 / 2.4) - .055) * 255).round().astype('u1')

    os.makedirs(A.out, exist_ok=True)
    save = lambda n, a: Image.fromarray(a).save(os.path.join(A.out, n), optimize=True)
    save('01_color.png', col)
    save('02_hard_mask.png', np.where(up & ~leafy, 255, 0).astype('u1'))
    save('05_walk_nav.png', nav)
    save('05_depth16.png', dep)
    save('06_water_map.png', np.dstack([np.where(water, 255, 0)] * 3).astype('u1') * np.array([1, 0, 0], 'u1'))
    json.dump(dict(logical_width=W, logical_height=H, ortho_px_per_m=32.0, camera=dict(type='ortho_2to1_dimetric', azimuth_deg=45, elevation_deg=30.0), floors_m=levels),
              open(os.path.join(A.out, '06_scene_meta.json'), 'w'), indent=1)
    kinds = {v: int((nav[..., 2] == v).sum()) for v in (40, 80, 120, 160, 200, 240) if (nav[..., 2] == v).any()}
    print('floors at', levels, 'm | ground pixels by kind', kinds, '| standing things %d px, overhead %d, water %d' % (up.sum(), over.sum(), water.sum()))


if __name__ == '__main__':
    main()
