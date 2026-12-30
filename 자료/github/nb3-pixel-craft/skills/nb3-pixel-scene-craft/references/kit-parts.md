# The kit: parts for the 3D, colours, finished things

Look here while you write `build_scene.py` and `place.py`. Full signatures: `grep -n "^def " _kit/pv*.py`.

Contents: 1 Basic forms · 2 Colours · 3 Buildings · 4 Street, quay, garden · 5 Land, rock, water · 6 Special pieces · 7 The library of finished things · 8 The other files of the kit · 9 Traps

---

## 1. Basic forms (`pvkit.py`)

```python
P = pal()                                   # the colours, section 2
b = MB('Teahouse_porch', 'Houses')          # a new object: name, collection. The NAME is used later (houses=, CAST, solo:)
b.box(x0, y0, z0, x1, y1, z1, P['wood'], P['wood_lt'])        # material, and another one for the top if you like
b.prism([(x, y), ...], z0, z1, P['pave'])                     # any outline, counter-clockwise, seen from above
b.cyl(cx, cy, z0, z1, radius, P['stone'], r1=None, n=20)      # r1: other radius at the top
b.lathe(cx, cy, [(radius, z), ...], P['terra'])               # turned form: pot, dome, column
b.tube([(x, y, z), ...], radius, P['iron'])                   # rail, rope, branch. Thinner than .0172 is made .0172
b.ball((x, y, z), radius, P['brass'])
b.face([(x, y, z), ...], P['water'])                          # one flat piece
b.done()                                    # without this line nothing appears
```
Walls have their own coordinates: `fr = face_S(x0, y, z)` or `face_E(x, y0, z)`; `h` runs along the wall from left to right, `d` comes out of the wall, `z` goes up. `b.fbox(fr, h0, h1, d0, d1, z0, z1, m)`, `b.fprism(fr, profile, d0, d1, m)`. `face_rot` does the same on a round tower.

Every call is one part with its own outline. Put several boxes between `b.begin()` and `b.end()` to get one outline around all of them.

Lights: `point(name, (x, y, z), '#ffb861', watts, r)`, `area(...)`, `sun(name, direction the light comes from, colour, strength, angle)`, `world_gradient(high, low, strength)`.

Own materials: `flat(name, '#c98079')`, `bricks(name, a, b, mortar, w, h)`, `rooftile`, `slates`, `planks(name, a, b, line, w, L)`, `stripes(name, a, b, w)`, `emit(name, colour, strength)`, `darkglass`, `litglass`, `clearglass`, `water`, `leaves`. For floors: `marble(name, a, b, joint, dot, w)` (slabs in two tones with a small stone in every corner), `mosaic(name, [colours], line, w, h, rows=(0, 12))` (rounded tiles like fish scales, the colours follow each other over these rows), `sand(name, colour)` (a beach with ripples). The pattern itself is drawn by `pixelize.py` on the pixel grid: a brick is 8 to 16 px long, never less.

---

## 2. Colours (`pal()` in `pvparts.py`)

| Group | Names |
| --- | --- |
| stone, ground | `stone stone_lt stone_dk ashlar rampart pave pave_warm cobble step step_side` |
| walls | `st_ochre st_cream st_pink st_rose st_blue brick_red brick_or` |
| roofs | `tile_red tile_brown slate copper copper_lt` |
| wood, metal | `wood wood_dk wood_lt iron teal teal_dk brass navy` |
| paint | `cream red green white terra` |
| glass | `glass_dk` (lights up at night) `glass_lit glass_dim glass_hot` (always lit) |
| plants | `leaf leaf_dk leaf_lt core soil fl_red fl_pink fl_white fl_yel fl_vio fl_blue` |
| light | `bulb lampglass cur_cream cur_rose cur_teal cur_gold room_dk room_md room_plant room_lamp` |

Add your own to `P`: `P['mint'] = flat('paint_mint', '#8fc7b0')`. Words in the **material name** steer the pixel stage: names with `water sea stream rill pool fall foam glass lampglass bulb mirror beam` keep their own tones; `leaf core blade petal` are treated as leaves; `grass…` gets tufts.

---

## 3. Buildings (`pvparts.py`)

```python
b, top, box = house('House_blue', P, x0, y0, x1, y1, z0, [3.0, 2.7], 'st_blue',                  # height of every floor, colour of the wall
                    S=[[(.3, 'door', dict(lit=False))], row(3, 'win')],                          # per floor: (place along the wall 0..1 or metres, kind, options)
                    E=[[(.5, 'shop', dict(w=3.4, m='green', goods='bread', awn=('red', 'cream'), lit='glass_dk'))], row(2, 'win', shut='teal', box='pink')],
                    trim='stone')
gable(b, P, *box, top, 1.7, 'y', 'tile_red', 'st_blue')       # ridge along Y: the gable shows on the left wall. 'x': on the right wall
chimney(b, P, x, y, top, top + 2.2)
b.done()
```
- Kinds: `win`, `door`, `shop`, `balc`, `fn` (your own function `f(b, P, frame, height)`).
- `window(..., w=.95, H=1.6, arch=False, lit=None, frame='navy', trim='stone', shut='teal', box='red')`; `door(..., lit=True, m='teal_dk', arch=True, double=False)`; `shop(..., w=3.6, H=2.85, m='green', door_at=.2, goods=, awn=(a, b), lit='glass_lit')`.
- Goods: `bread cake books lamps fish fruit flowers wine yarn`.
- **Windows that shall light up at night are built dark:** no `lit` on windows, `lit=False` on doors, `lit='glass_dk'` on shops, and the name of the house in `houses=(...)`.
- Roofs: `gable hip mansard stepped_gable`, on them `dormer chimney`. Upper floors that stand out: `jet=[0, .35]`.
- On walls: `awning balcony flowerbox wall_lantern ivy quoins`. Ground: `stairs(b, P, x0, y0, x1, y1, z0, z1, '+x')` (the direction one climbs), `railing(b, P, p, q, .9, 'teal', sp=.22)`, `balustrade`, `arch_wall` (wall with niches), `openwall` in `pvplus.py` (arches one sees through).

Doors and benches write themselves into `DOORS` and `SEATS` for the walk map. When `place.py` has written `work/place.npz`, flower boxes, wall lanterns, shrubs and climbers of these parts are left out of the 3D: the finished sprites take their place.

---

## 4. Street, quay, garden (`pvparts.py`)

`lamp wall_lantern bench bollard crate barrel sack pot bistro chair parasol stall telescope bicycle ladder stepladder string_lights laundry rowboat float_lantern cat gull tree bush foliage rock path_ribbon`

`stall(b, P, x, y, z, face='E', w=2.4, dep=1.1, H=2.35, cols=('red', 'cream'), goods='fruit', lanterns=0, wheels=False)`, `rowboat(name, P, x, y, z, rot, hull='wood', trim='cream')`.

Take these for things far away or as the 3D under an object of your own. Close to the eye the finished library looks better (section 7).

Railings are thin: in 3D they need posts of .10 m and rails of .10 m to read as wood, as in the starter's fence. Name them in `walkcheck(..., solid=(...))` when they are listed in `CAST`, or people walk through them.

---

## 5. Land, rock, water

| Part | File | For |
| --- | --- | --- |
| `land(name, outline, z0, z1, top, side)` | pvnature | a piece of ground with a side one sees |
| `lip(b, line, z, [materials], dens, w, hang=)` | pvnature | blades of grass that hang over an edge |
| `blockcliff(name, P, columns, zbot, rocks, turf, cards)` | **pvcrag** | cliffs of chiselled blocks with grass on the ledges; the best rock of the kit |
| `cragmat`, `block`, `turfcap`, `link_light(light, objects)` | pvcrag | single rocks; a sun only for the cliff |
| `rockface`, `seastack` | pvplus | older rock with buttresses. Do not mix it with pvcrag in one view |
| `foldfall`, `fallmat`, `foam_mat` | pvplus | waterfall that breaks on ledges |
| `sea`, `waterfall`, `hang` | pvnature | open sea with depth, veils of water, creepers over an edge |
| `grass`, `rockmat`, `seamat` | pvnature | materials |
| `balloon`, `balloon_mats` | pvnature | hot-air balloon with ropes and basket |

Still water is one `face` with `water('harbour', deep, middle, light)`. Its material name (`harbour` in the starter) is what `live.py` asks for.

---

## 6. Special pieces (`pvplus.py`)

`openwall` (a wall with true openings of any width, height and arch), `shelf_unit` (open shelves full of wares), `vault_shop` (the side of a vaulted shop that this camera sees), `hang_lamp`, `picto` (a round board with a painted picture), `hang_sign` (such a sign on an iron bracket).

What the kit has not: write it as a function of its own in your scene, from the basic forms of section 1. A water wheel, a kiosk or a piano are 15 to 40 lines each; the starter's wheel is an example, and it shows how a thing is rendered in several poses.

---

## 7. The library of finished things

30 things in `_kit/library/`, rendered from the kit's own parts in plain light, so CC0 like all pictures here. See them with their names: `$PY ../_kit/tools/library.py library.png 2`.

![the 30 things with their names](../samples/library.png)

**`P.prop(name, x, y, z)`**. Light spots, seats, wind and the way every pixel faces come along:

- light: `street_lamp wall_lantern_s wall_lantern_e`
- to sit: `bench_s bench_e bench_n bench_w` (the letter = where the sitter looks: S lower left, E lower right, N upper right, W upper left), `parasol_table`
- trade and yard: `stall cart crates crate_apples barrel sacks bollard signpost millstone`
- pots and walls: `pot_green pot_flowers flowerbox_s flowerbox_e`
- plants: `bush bush_pink bush_blue sapling tree_round tree_pink tree_tall`
- rocks: `rock_a rock_b`

Things that end in `_s` hang on a wall that looks south (−Y), those in `_e` on one that looks east (+X); benches stand free.

Options: `sway` ('' = never moves), `order=1` (before its neighbour), `bias=.14` (hangs over a ledge), `foot=.8` (width on the ground, stops people), `cls='big'` (tall things), `cast=False` (no shadow), `['mv'] = 'cat'` behind the call (moves, drawn by `live.py`).

**One more thing in the library:** one line in `THINGS` and a few lines that build it, both in `_kit/make_library.py`; the file says how it is called. About a minute of Blender for all of them.

**Better ones, painted by hand:** cards of the finished things over their own shape, `pvown.py` (section 7 of `living-scene.md`), or single props with the skill `nb3-pixel-prop-craft`. As long as place and foot stay the same, every scene goes on working.

**Flowers in beds:** `pvbeds.bed(line, width, z, [('lav', 1.6), ('rose', 2.0)], seed, grp=)`, kinds `lav rose warm cool white hyd`; lawn flowers `pvbeds.meadow(free, box, z, n, seed, grp=)`; round shrubs `pvbeds.clump(...)`; all go into `P.stamps(...)`, with `slab=P.slab(...)` for the soil and `P.strip(...)` for the shadow, as in the starter.

**Drawn by code** (`pvdrawn.py`): `reeds lily heron bird dragonfly lawn`. Hand them to `P.sprite(...)`, or to a track of `live.py`.

---

## 8. The other files of the kit

| File | Does |
| --- | --- |
| `pvpix` | render with one sample per game pixel, all passes into one `.npz` |
| `pixelize` | passes become pixels: `PASS.npz OUT.png --look day` (or `sunset night hall dusk`) `[--calm] [--alpha] [--sky PNG] [--pal FILE]` |
| `detail` | layers, cracks and moss on rock, tufts on lawns; the same pixels in every light |
| `pvjobs`, `pvlive`, `pvsprites` | all renders of a living scene in one session; lamps, lit windows, poses; light on sprites |
| `pvsolo`, `pvown`, `nbcard`, `nbprompt`, `props_flow`, `flowback` | an object alone, its card, its text, the way back onto the grid, repairs (`depink`, `drop_specks`) |
| `pvplace`, `pvbeds`, `pvstamps`, `pvdrawn`, `pvcomp` | sprites in the scene |
| `pvwall`, `wallcard` | cliffs, masonry, houses, lawn and path painted by hand: sketch and cards for the painter, seams, the light of every hour |
| `make_library` | renders the library |
| `pvlivekit`, `pvtiny`, `pvbake` | movement and sheets |
| `pvwater`, `pvsea`, `page/water.js` | water as drawn shapes with a colour table for every light (`TONES`); packs them; plays them |
| `pvwalk`, `pvnav`, `walkmap`, `page/paths.js`, `page/trips.mjs` | walkable ground, the way finder, its test |
| `pxsky` | skies: bands, clouds, stars, moon. A picture for `pixelize.py --sky` |
| `page/` | the page: `scene.js` paints a scene, `walk.js` somebody who walks and sits, `main.js` address, keys, camera |
| `tools/` | `library.py` contact sheet, `crop.py` a piece enlarged, `film.mjs` photos and films, `gif.py` pictures to a film |

---

## 9. Traps

- Parts take the **name** of a colour (`'tile_red'`), methods of `MB` take the material (`P['tile_red']`). Mixing them gives a `KeyError` or `AttributeError`.
- `gable(ridge=True)` puts a ridge of .11 m radius on the roof: too thick for a stall or a kennel, use `ridge=False`.
- Leaf balls with a radius below .4 m become dark noise.
- Two boxes that meet on one lawn show a line. One `prism` for one surface.
- The same random numbers are used by all parts (`pp.reseed(7)`): put new things at the end, or everything after them changes a little.
- Material names must be unique for one look: two materials with the same name become one.
- `pave` is cool, `pave_warm` is warm. Warm ground everywhere makes the picture yellow.
