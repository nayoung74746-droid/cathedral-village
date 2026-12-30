# Gates of the painted master (V6.2): sizes, tools, ground colour, audit, several zones

Belongs to Road 2 (`painted-master.md`). Section 3 (look at the model before you go on) is worth reading for Road 1 as well.

Contents: 0 Ladder of sizes · 1 Tools · 2 No trees in the model · 3 Check of the 3D model · 4 Neutral grey ground · 5 Audit after every build · 6 Several zones, two waves, camera, depth

---

## 0. Ladder of sizes

| Step | Size | Tiles of 256 x 144 | For | Time at the image model |
| :--- | :---: | :---: | :--- | :---: |
| **1, start here** | 640 x 360 | 9 (3 x 3) | a new style, one shop corner, one room, a courtyard | 3 to 5 min |
| 2, block | 960 x 540 | 24 (4 x 6) | a piece of street, a hub with several rooms | 8 to 12 min |
| 3, street | 1280 x 720 | 42 (6 x 7) | several shops, vehicles, squares, waterfront; two waves | 6 to 8 min with four workers |
| 4, several zones | N x 1280 x 720, 192 px overlap | 42 each | connected streets; the first 192 columns of a zone are the last 192 of the one before, pixel for pixel | 6 to 8 min each |

Camera, outline, ground colour, empty tree pits and figure size can all be proven in nine tiles. Go up only when the small one passes `audit_map_completeness.py` and is sharp at 300 %.

---

## 1. Tools

All in `scripts/`, Python with Pillow, NumPy and SciPy. ImageMagick and Node are needed only for the last one.

| Script | Does | Commands and promises |
| :--- | :--- | :--- |
| `domino_v52.py` | the tile engine | `init`, `guide`, `commit --max-shift 3`, `restitch --margin 12` (cheapest seam), `scan-seams`, `bridge-guide`, `bridge-apply`, `lock-master --chmod-readonly` |
| `atomic_domino.py` | the same `guide` and `commit` behind a lock | two to four workers can commit at the same time |
| `audit_map_completeness.py` | the check after every build | pure black 0, long horizontal seams, colour of the sunlit stone (R − B ≤ 18, difference between regions ≤ 15), missing things and leftovers against the 3D maps. Better than in V6.2: it sees things painted away on jointed paving, and it no longer takes dark shadows for leftovers |
| `qa_scene_audit.py` | last check before release | lock file, water underbed, sprites, ground tiles |
| `water_25d_utils.py` | functions for the engine | walk map with distance, depth with see-through pattern, picture under the water (`dry_diff == 0`) |
| `maps_from_passes.py` | a Blender render of this kit → the five maps | see `painted-master.md`, step 0 |
| `patch_1to1.py` | repair of one spot, overlay, 300 % strip | replaces the hand work of V6.2 and the tool of V4.0 |
| `domino_tile_tools.py` | Mode B | `grid`, `hybrid-guide`, `verify-composite`, `seam-audit` |
| `threejs_7pass_template.html` | a grey model without Blender | shows colour and maps on screen; saves only the camera data. Loads three.js from the internet |
| `domino_pixel_pipeline.mjs` | the older Node.js pipeline (V4 to V5) | only for projects that were started with it; needs ImageMagick |

Three rules for `commit` and `bridge-apply`:
- `--max-shift 3`, never 12: a loose limit snaps to the next row of bricks.
- `patch_roi` in `bridge_meta.json` counts from the corner of the **tile**.
- Every commit has to say shift 0,0, pure black 0, `intra_cell_MAD` below 1.5, overlap error below 12.

---

## 2. No trees in the model

Smooth balls of leaves, or faceted shrubs on a roof, make the model paint soft storybook leaves. They do not fit the hard outline of the houses, and every tile gets another tree.

1. **Leave the crowns out** (`canopy_px == 0`): only the round stone rim with brown soil, and a cylinder for the trunk at the anchor of each tree (`06_scene_meta.json → trees[]`). On roofs low clay pots, no big bushes.
2. **Say it in every prompt:** "Keep circular stone tree pits 100% EMPTY (clean brown soil inside carved limestone rim — ZERO trees, ZERO bushes, ZERO trunks painted on the pit!)."
3. **Set real tree sprites on top**, one tree pixel = one picture pixel, outline `#19321f`, four flat greens, sorted by the row of their foot. Somebody who walks behind a crown shows through in a 2 x 2 pattern.

Road 1 does the same with `place.py`, and there the trees also take light and throw shadow.

---

## 3. Check of the 3D model before anything is painted or rendered large

The image model is faithful to the geometry: a sign that cuts a lamp will be there in 42 tiles. In Road 1 nobody corrects it either.

1. Six crops at 200 %, hard pixels, together covering the whole picture. Mark the overlap line of a finished neighbour zone in red.
2. Look at every corner of a building and every group of things:
   - air conditioners in windows, shutters or arches
   - signs that touch lamps, machines or awnings
   - balconies and flower boxes that touch at a corner
   - eaves that stick into a taller wall
   - windows and doors cut in half by a narrow corner
   - bicycle racks, benches, stalls that cut into a wall
   - ropes that end in the air, antennas, gaps at dormers, skylights that do not follow the slope, boats and cars cut by the lower edge
3. Look at the walk map: no upright retaining wall and no canal bank marked as stone (B = 200). Stair landings must stay walkable, every door and every place has to be reached.
4. Several zones from one script: never take out a random generator in the middle (`planter()`, `brickwork()`, `vine()`); all later numbers would change. Filter the meshes afterwards. The five maps of the finished zone must show 0 changed pixels.

---

## 4. Neutral grey ground

Do not bake sunset into paving. Stone at RGB 178 175 170 in the sun (R − B 5 to 12) and 128 132 141 in the shade lets shop fronts, cars and figures stand out, and an engine can tint it to morning, noon, sunset, twilight and rain.

- **Words that do harm** in chained prompts: "warm honey", "golden", "amber", "warm sunlit beige", "ochre stone". Ten points too warm on the first tile become 90 after three or four neighbours.
- **Words that work:** "crisp cool-neutral grey architectural limestone pavers matching the locked border (RGB ~178,175,170, cool-slate cast shadows, ZERO warm yellow/amber/orange drift!)".
- **Example picture for streets:** a piece of ground that is already right (R − B ≤ 12).
- **Measure:** `max_region_rb ≤ 18`, `delta_rb ≤ 15` in `audit_map_completeness.py`. When an early wave turned warm, correct only stone pixels (`nav B == 200`, no thing on them, little colour in the 3D picture) and keep their fine pattern; leave houses and things alone.

---

## 5. Audit after every build and every repaint

```bash
python3 SKILL/scripts/audit_map_completeness.py --master Master.png --maps-dir maps --out-dir audit --max-rb 18 --max-delta-rb 15          # model in warm light: --against-model --max-rb 8 --max-delta-rb 8
```

1. **Seams:** `global_horizontal_seams` must be empty. What is left after `restitch --margin 12` goes to `bridge-guide` and `bridge-apply`.
2. **Against the model:** two mistakes come from repainting only some tiles: a new thing that reaches into a locked neighbour is swallowed there, and half of a removed thing stays in the neighbour.
3. **One small spot:** cut 200 x 200 around it, five times enlarged, Template 7 in the format 1:1, back with the median, shift 0,0 and outer difference below 2.0, set in only inside the inner rectangle (`patch_1to1.py`).
4. **Lock** what is accepted: `domino_v52.py lock-master --master M.png --out-json M.lock.json --chmod-readonly`.

---

## 6. Several zones, two waves, camera, depth

1. **Camera:** azimuth 45, elevation 30.0, orthographic. `iso_2to1_ratio == 2.0`, `ortho_error_px == 0.0`. Not 35.264.
2. **`05_depth16.png`:** depth D = R * 256 + B, up to 65535, so tall towers are not cut off (the old `R * 2 + parity` was). G = 128 means leaves or overhang: a figure behind it shows through in a 2 x 2 pattern. G = 0 hides.
3. **Corridor between zones:** render all zones from one model, for example 2368 x 720 for two zones of 1280 x 720 with 192 px in common (zone 1 x 1088 to 1279 = zone 2 x 0 to 191). When zone 1 is finished, copy these columns into `working_canvas.png` of zone 2 and set `locked_mask.png` to 255 there. The first column of tiles then grows out of finished pixels.
4. **Two waves on 6 x 7 tiles** (rows at y 0, 96, 192, 288, 384, 480, 576):
   - wave 1, four workers: the even rows y 0, 192, 384, 576, each from left to right, 24 tiles. 48 px of air between them, nothing overlaps.
   - wave 2, three workers: the odd rows y 96, 288, 480, 18 tiles, with finished pixels above and below. The fourth worker repairs seams.
   - `guide` and `commit` through `atomic_domino.py`, always.
