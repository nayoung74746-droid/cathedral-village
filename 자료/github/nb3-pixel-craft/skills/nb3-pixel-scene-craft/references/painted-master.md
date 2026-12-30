# Road 2: a painted master (Modes A, B and C of V6.2)

One flat picture, painted by the image model in overlapping tiles (the Domino Reforge). This is the way of V6.2, kept complete.

![a finished master of 1280 x 720, painted in 42 tiles](../samples/painted_master.png)

**When it is the right road**
- One place in one light, looked at rather than lived in: a room, a shop front, a small square, a key picture.
- There is only a flat picture and no 3D model (Mode B).
- One thing in a finished flat picture has to be exchanged or repaired (Mode C).

**When it is not:** the place needs three times of day, moving parts, or things people walk behind. A painted tile has one light baked in and every repaint moves something. Take Road 1 (`living-scene.md`).

Contents: 1 Rules · 2 Mode A, from a grey model · 3 Mode B, from a flat picture · 4 Mode C, change one thing · 5 What comes after · 6 What is new since V6.2

`SKILL` below is the folder of this skill. Work in a folder of your own project, for example `pixel_scenes/<scene>/`. Never write into the skill.

---

## 1. Rules for all three modes

1. **Start small.** 640 x 360 first (nine tiles). It shows style, outline, ground colour and figure size for little money. Go to 960 x 540 (24 tiles) or 1280 x 720 (42 tiles) only when the small one passes the audit and is sharp at 300 %. The ladder is in `v62-studio-production-gates.md`.
2. **Take one mode and stay in it.** The modes have different tile orders and different guides.
3. **Pilot first (the pilot gate).** Paint the middle tile `C0`, look at it at 300 % together with the person who decides, and go on only after a yes.
4. **Every tile is painted 5.25 times enlarged** (256 x 144 → 1344 x 756). A whole 640 x 360 picture painted at once comes back 2.1 times enlarged and turns into blur.
5. **Outline:** one pixel, dark plum (`#241d22`, `#2a1b24`), leaves `#19321f`, never pure black. Paving gets faint joints and no hard outline.
6. **Ground stays neutral grey**, about RGB 178 175 170 in the sun, cool slate in the shade, R − B at most 18. Words like "warm honey", "golden", "amber" make every tile a little warmer than the last one; after four tiles there is an orange step.
7. **No trees in the grey model.** Empty round pits with soil. Trees are set in later as sprites, pixel for pixel.
8. **Camera:** azimuth 45, elevation 30.0 (true 2:1). Not 35.264.
9. **No people, no interface, no readable text** in the base picture.
10. **Image calls:** one at a time per tool (two to four when the tiles do not touch), one retry after 15 seconds on error 503, none on 429. An agent with an image tool of its own that answers in 1344 x 756 needs no key (Antigravity does). Otherwise `scripts/toapis_nb3.py`, or carry guide and answer by hand through a web page. Answers that come as JPEG: add `--extract median` to `commit`.
11. **After every full build and every repainted tile: restitch and audit** (step 4 below), before anybody sees it.

---

## 2. Mode A: from a grey 3D model

### Step 0. Model and maps
Any 3D program will do as long as the camera is right. Read `anti-shoebox-and-scale.md` and `blender-greybox-handoff.md` before you model.

The easiest model is one built with the kit of this skill, because the maps come out of it by themselves:

```bash
python3 SKILL/scripts/new_project.py . --scene 1_my_place
cd 1_my_place                                            # change plan.py and build_scene.py, take pave instead of pave_warm for the ground
blender -b --factory-startup --python-exit-code 1 --python build_scene.py -- --out work/run --name t --px --mood morning --spp 24
python3 ../_kit/pixelize.py work/run/t_morning.npz work/run/t_morning.png --look day --calm
python3 SKILL/scripts/maps_from_passes.py work/run/t_morning.npz maps --picture work/run/t_morning.png
```

`maps/` then holds `01_color`, `02_hard_mask`, `05_walk_nav`, `05_depth16`, `06_water_map` and `06_scene_meta.json`. `scripts/threejs_7pass_template.html` is the way without Blender; it shows the passes on screen but saves only the camera data, so the maps have to be stored by hand.

![the passes of a grey model: empty shell, with furniture, one colour per thing, what stands in front, depth and ground, figures for scale](../samples/greybox_passes.png)

**Look at the model before you paint.** The image model copies every mistake of the geometry. Make six crops at 200 % and check: air conditioners in windows, signs through lamps, balconies that touch, eaves inside a wall, half windows in alleys, faceted bushes, boats cut by the edge, upright walls marked as walkable. The list is in `v62-studio-production-gates.md`, section 3.

If several zones share one model, keep the order of the random calls and check that the maps of the finished zone did not change by a single pixel.

### Step 1. Colour, only for a grey model
Template 1 of `mode-greybox-prompts.md`. Then lay both pictures over each other: `patch_1to1.py overlay --a grey.png --b colour.png --out both.png`. A double edge means something moved: order again.

### Step 2. The pilot tile
```bash
python3 SKILL/scripts/domino_v52.py init --guide maps/01_color.png --out work_domino --double-key --hard-mask maps/02_hard_mask.png --erode-margin 12
python3 SKILL/scripts/atomic_domino.py guide  --work work_domino --tile C0          # -> work_domino/C0/guide_1344x756.png
#   Template 2, picture 1 = the guide, 16:9  -> raw/C0.png
python3 SKILL/scripts/atomic_domino.py commit --work work_domino --tile C0 --raw raw/C0.png --max-shift 3
```
Judge it at 300 %. Then cut a piece of its grey ground (R − B at most 12), enlarge it to 1344 x 756 and keep it as the road example (the cool-grey craft twin) for all street tiles; `C0` itself is the example for buildings.

### Step 3. The other tiles
640 x 360: `T1` to `T8`, one after the other, always `guide` → Template 3 → `commit --max-shift 3`. Every answer must say shift 0,0, no pure black, MAD below 1.5, overlap error below 12.

1280 x 720 (42 tiles) goes faster in two waves (even rows, then odd rows): first the even rows, four workers side by side, then the odd rows, three workers. `atomic_domino.py` keeps them from writing at the same time. Table in `v62-studio-production-gates.md`, section 6.

A larger `--max-shift` is a trap: the tile then snaps to the next row of bricks.

### Step 4. Restitch and audit
```bash
python3 SKILL/scripts/domino_v52.py restitch --work work_domino --out Master_DP.png --margin 12
python3 SKILL/scripts/audit_map_completeness.py --master Master_DP.png --maps-dir maps --out-dir audit --against-model --max-rb 8 --max-delta-rb 8
```
The audit finds long seams, ground that turned warm, things that are in the model and missing in the picture, and leftovers of things that were taken out. Repair and run it again until it says `overall_pass: true`:
- a seam or a missing thing (seam-bridge): `domino_v52.py bridge-guide --master M --base-guide work_domino/base_guide.png --ox X --oy Y --patch-roi x0,y0,x1,y1 --out-dir bridge` → Template 8 → `bridge-apply --master M --bridge-dir bridge --raw ANSWER --out M2`. The roi counts from the corner of the tile, not of the picture.
- one small spot: `patch_1to1.py` (Mode C).

![a straight seam at a tile border, before and after the seam-bridge, 400 %](../samples/seam_bridge.png)

`--against-model` counts how much warmer the painted ground is than the model. A model from this kit needs it: its morning sun is warm, even grey paving has an R − B of up to 30 there. For a model in neutral light leave it out and take V6.2's fixed limits, `--max-rb 18 --max-delta-rb 15`.

### Step 5. Lock it, set in the trees, test with a figure
```bash
python3 SKILL/scripts/domino_v52.py lock-master --master Master.png --out-json Master.lock.json --chmod-readonly
```
Then the picture under the water (`water_25d_utils.py`, function `build_water_underbed`; nothing dry may change), the trees as sprites at their pits, and a real figure of your game in front of a door and a counter, seen at 200 to 320 %.
`qa_scene_audit.py --master M --sha-json Master.lock.json [--underbed … --water-map … --sprites-dir … --tiles-dir …]` checks lock, water and sprites in one go.

---

## 3. Mode B: from a flat picture, no 3D

For turning an own or licensed 640 x 360 layout into another world.

1. **Empty shell.** Templates 1 and 2 of `mode-pure2d-prompts.md`. Say by name what of the old world has to go: buildings, signs, people, weather, interface. Indoors order an empty room first and keep its painted light on the floor; furniture is painted later, straight at 5.25. Then `domino_tile_tools.py grid --src SHELL.png --out-640 S640.png --out-grid GRID.png` and name the places with the grid.
2. **Nine tiles, right → middle → left.** Right `T1 384,0` · `T2 384,108` · `T3 384,216`; middle `T4 184,144` · `T5 184,0` · `T6 184,216`; left `T7 0,0` · `T8 0,108` · `T9 0,216`. For each: `hybrid-guide` (finished strips as hard squares, the rest smooth) → Template 3 → `verify-composite` (says the shift and the error, sets the tile in).
3. **Seams.** `domino_tile_tools.py seam-audit --master S640.png --out-1080p M1080.png --out-audit SEAMS.png` shows the four crossings at 300 %; then `audit_map_completeness.py --master S640.png --out-dir audit` (without maps: seams and black pixels only).

---

## 4. Mode C: change one thing, nothing else

The master is read-only. It is never sent through the image model as a whole again: every pass makes it softer and moves something.

![the empty shell, and the same room with every piece of furniture as a layer of its own](../samples/shell_and_furniture.png)

- **A small spot** (sign, lamp head, half window, pots on a ledge):
  ```bash
  python3 SKILL/scripts/patch_1to1.py guide --master M.png --cx 304 --cy 215 --out p1         # 200 x 200 around the spot, 5 times enlarged
  #   Template 7, format 1:1, picture 1 = p1/guide.png   -> p1/answer.png
  python3 SKILL/scripts/patch_1to1.py apply --dir p1 --raw p1/answer.png --master M.png --out M2.png
  python3 SKILL/scripts/patch_1to1.py zoom --image M2.png --out look.png
  ```
  `apply` refuses when anything outside the changed area moved or differs by 2.0 or more.
- **A piece of furniture:** paint it in its surroundings, then take it out as a layer with hard edges. The whole way, the three passes (shape, shadow, what stands in front) and the six checks are in `lossless-525x-reforge-and-extract.md`.
- **A sheet of single sprites** (trees, props): `asset_extractor_v2.py extract-sheet --raw SHEET --grid 320x180 --cols 4 --rows 2 --names a,b,… --key magenta --out-dir sprites`, then `audit-dir --dir sprites`. Ground tiles: `verify-tiles --dir tiles`; it compares opposite edges, so a joint that lies exactly on the edge looks like a step. Shift the tile by a few pixels first (`np.roll`).

---

## 5. What comes after

A master of Road 2 has no movement and no light of its own. Its companion for that is the skill `pixel-water-and-25d-layers` (a repository of its own by the same author): water, day and night from the engine, and depth for walking behind things. If it is installed, hand it the maps of step 0; if not, `scripts/water_25d_utils.py` has the functions for the walk map with distance, the see-through pattern and the picture under the water. If you own a 3D model anyway and want all that, build it as a living scene instead.

---

## 6. What is new since V6.2

Where both say something, the right column goes first: it was proven on finished scenes.

| V6.2 says | This version | Why |
| --- | --- | --- |
| The engine colours sunset and night | Road 1 lights the 3D scene again for every time of day | shadows turn, windows light up, lamps throw real light; a colour filter cannot do that |
| The whole scene goes through the image model | Only single objects do | five tries to paint over a finished render moved things or went soft |
| Never paint a prop alone on magenta | Alone on magenta is right in Road 1 | light, shadow and place come back from the 3D; the rule stays true for flat pictures |
| Depth `R * 256 + B` = row of the foot | Road 1: `(R * 256 + G) / 50 − 60` metres | two floors above each other need real distance |
| Ground: R − B at most 18 | the same for neutral models; for a model in warm light the audit counts the difference to the model | a warm sun made the sound model itself fail |
| Figure 33 to 36 px at 640 x 360 | always 32 px per metre, figure 57 px | the figures of the character skill exist in one size, and every scene fits every other |
| An outside pixel picture as the first style example | only own or licensed pictures | rights, and it drags foreign shapes along |
