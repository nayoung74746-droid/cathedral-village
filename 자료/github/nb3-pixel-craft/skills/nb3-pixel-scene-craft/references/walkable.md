# Walkable ground: where one can go, stand behind, sit, and how light falls on people

For Road 1. The 3D model knows everything a game needs, so the maps are computed, not painted. Places of 600 to 1000 m², some with a second floor, have been made walkable this way; the starter with its 127 m² too.

![Somebody walks from the jetty to a bench, is lit by the lamp and sits down](../samples/heron_mill_walk.gif)

What comes out: ground with heights, a depth for every pixel of the picture (so a figure disappears behind a wall pixel by pixel), clear glass in front of people, seats, named places, a light map for people.

Contents: 1 Run it · 2 What only you know: `walk.py` · 3 What counts as ground · 4 Try it · 5 The files · 6 People in the picture · 7 Into a game · 8 Mistakes and the way out

---

## 1. Run it

```bash
./make.sh walk            # after "live": it needs depth.png and the still pictures
```

It prints, and this is how to read it (these lines are the starter's):
```
NAV not reached  south path                                a named place nobody gets to: a gap, a step above .36 m, or something in the way. The starter has none
1_heron_mill: 12746 of 14885 cells stay (1 floors, 127 m2, 1 hidden ways kept), 5 seats, no way to sit at [(6.9, 4.7, 0.0, 'bench hidden')], ...
300 ways, 4366 m, 5 seats, 12746 cells, slowest answer 66 ms, 0 problems         300 random walks, every step looked at: the last number has to be 0
```
`work/run/walk.png` shows the result over the picture: green to violet is ground by height, pink dots are seats with the way they look, yellow rings are the named places, red crosses are seats that were dropped, the white ring is where one arrives.

By hand, for a scene without `make.sh`:
```bash
NAV=1 $BLENDER -b --factory-startup --python-exit-code 1 --python build_scene.py -- --out work/run --name t --walk --live work/place.npz      # t_nav.npz
$PY ../_kit/walkmap.py 1_heron_mill work/run/t_nav.npz work/run/walk.png work/run/t_base_morning.npz                                           # live/1_heron_mill/walk/
node ../_kit/page/trips.mjs ../live/1_heron_mill/walk/walk_meta.json 300
```
The last file, the passes of the base render, gives the light on people. Without it the light is guessed from the morning picture.

In `build_scene.py` the check itself is one call. Name every place somebody shall get to:
```python
walkcheck(V, [(-1.6, -8.0, YARD)],                                   # where the walk starts
          {'door': (-.75, -4.7, YARD), 'terrace': (-7.4, -6.0, TER)},      # places to reach: x, y, height of the ground
          (-16, -14, 14, 16),                                        # part of the world to look at: x0, y0, x1, y1
          os.path.join(A.out, A.name + '_walk.json'), wet=('Water',), items=A.live or None)      # wet: names of water objects;  skip=('Ferry',): neither stops nor hides;  nofloor=('Roof',): nobody stands there
```

---

## 2. What only you know: `walk.py`

| Name | Meaning |
| --- | --- |
| `NAME` | title of the place |
| `SPAWN = (x, y, z)`, `FACE` | where one arrives; 0 looks towards us, 2 right, 4 away, 6 left |
| `NAMES = dict(bench='Bench', chair='Tea table')` | what a kind of seat is called |
| `SEATS = [(x, y, floor, look, height, kind)]` | more seats. `look` in degrees: 0 = +X, 90 = +Y, 180 = −X. Benches and chairs of the 3D and of the library are found by themselves |
| `CLOSE = [(x0, y0, x1, y1, low, high)]` | nobody goes here (for example behind a counter) |
| `AREAS = [(x, y, z)]` | a second piece of ground that is not connected with the first inside the picture |
| `LINKS = [dict(id='round_the_corner', a=(x, y, z), b=(x, y, z), r=.9)]` | a way that leaves the picture and comes back elsewhere, a ladder, a door |
| `INTERACTS = [dict(id, label, action, x, y, z, floor, approach_x, approach_y)]` | things one can use; they are handed on to your game |
| `HIDE = .8` | how far behind something one may go (metres) |
| `TINT`, `LUM`, `HUE` | light on people by hand, per mood; leave it out first |

---

## 3. What counts as ground

- A body is .24 m round and 1.8 m tall. It needs ground under both feet, takes steps up to **.36 m**, does not stand in water, on soil, on the tiles of a roof or on beds. Leaves, flowers and cloth stop it only below the shoulder: one ducks under a parasol.
- The grid has cells of .1 m. Floors may lie above each other, such as a bridge over a path; keep it to two.
- Things from `place.py` stand in the way with their foot. `foot=.8` makes a tree 80 cm wide at the ground; `foot=.3` a cat.
- A 3D shape that is no longer seen and only throws the shadow (`CAST`) stops nobody; the painting over it does, with its foot. For long thin things, such as a drawn railing, name the shape in `walkcheck(…, solid=('Rail',))`.
- Ground where one would see less than 15 % of a person is closed, except a short way behind something that is the only way to a place one can see. Seats where less than 45 % of the sitter shows are dropped. That is on purpose: a player who cannot see himself is lost.
- Stairs: the kit makes steps of about .17 m. Good stairs are 1.6 m to 5.5 m wide. Leave about 1 m of free ground in front of every door.

---

## 4. Try it

```bash
$PY -m http.server 8123 -d ../live
#  http://127.0.0.1:8123/?scene=1_heron_mill&walk=1       click the ground to go, a bench to sit down, or use the arrow keys
#  http://127.0.0.1:8123/?scene=1_heron_mill&walk=all     somebody on every seat, at every named place and at 24 points spread over the ground
node ../_kit/tools/film.mjs ../live people.png       --scene 1_heron_mill --crowd --zoom 3                          # the same as a picture
node ../_kit/tools/film.mjs ../live people_night.png --scene 1_heron_mill --crowd --zoom 3 --mood night
node ../_kit/tools/film.mjs ../live walk.gif         --scene 1_heron_mill --from jetty --walk bench_2 --seconds 5       # somebody walks from the jetty to a bench and sits down
```
It works from a web address only; a page opened as a file may not read the maps.

Look at the picture with everybody in it and ask:
1. Do all feet stand on the floor, not above it and not inside a step?
2. Is everybody who stands behind something cut by it, and nobody who stands in front?
3. Do sitting people sit on the seat, and look away from its back?
4. At night: is a person under a lamp warmer and lighter than one in the dark?
5. Is any important place empty? Then it is closed or not reached.

---

## 5. The files

`live/SCENE/walk/`, all numbers little endian, all `.bin` packed with zlib:

| File | Content |
| --- | --- |
| `walk_meta.json` | sizes, camera, arrival, seats, places, links, things to use, and how to read the other files |
| `nav.bin` | uint16, floor after floor, row after row. 0 = nobody can stand here; else height = value / 100 − 40 metres. Cell (i, j) lies at x = xMin + i · .1, y = yMin + j · .1 |
| `depth.bin` | uint16 per pixel, nearness = value / 100 − 64, 0 = nothing there; after it one byte per pixel for the kind |
| `glass.bin` | the same for clear panes in front of the picture; only when there is glass. The small page of the kit does not use it: draw people behind it a little paler |
| `light.bin` | per mood a grid of 16 px cells with 3 bytes: how light falls on a person there, 128 = as drawn |

The one formula that has to be the same everywhere (azimuth 45, elevation 30):
```
nearness of a point         d = (x - y) * 0.6123724 + z * 0.5              larger = nearer to us
a person at (x, y, z)       pixel r rows above the foot has   d_foot + r * 0.5 / 27.713
hidden there                when the depth of the picture is larger than that by more than .14
```
A seat has `cushion_u, cushion_v` (pixel of the cushion), `dirIdx` (row of the sheet: S SE E NE N NW W SW), `approach_x, approach_y` (where one stands before sitting down) and sometimes `near`: somebody who faces us on a bench has to be drawn before it.

---

## 6. People in the picture

`page/walk.js` (about 150 lines) is a complete small example, `page/paths.js` the way finder it uses:

```js
import { Scene } from './scene.js';
import { Walker } from './walk.js';
const s = await Scene.load('1_heron_mill/');  await s.light('night');
const w = await Walker.load('1_heron_mill/walk/', { walk: 'figure_walk.png', sit: 'figure_sit.png' });
w.go(w.under(u, v));                                                              // u, v: a pixel of the scene. w.go(w.seatAt(u, v)) walks to a bench and sits down
w.step(dt);                                                                        // every picture; w.step(dt, [right, up]) for keys
s.draw(ctx, T, 'night', { between: [[w.near, (g) => w.paint(g, 'night')]] });      // drawn between the moving things, at its own depth
```

- **Somebody else walks there:** replace the two sheets in `live/`, `figure_walk.png` and `figure_sit.png`. The one who comes with the kit was dressed with the skill `nb3-pixel-paperdoll-craft`: `paper_doll.py dress look mia LAYERS --scene my_town/live` writes both.
- **Any figure of the character skill `nb3-pixel-character-craft` fits as well** (`studio_64`, 8 directions). Cells of 64 x 64, 8 pictures of a step in a row, rows S SE E NE N NW W SW, foot on row 58, hip of a sitting figure on row 45, middle on column 32. Its seated actions (`uni_…`) have the hip on row 45 too.
- The figure is 57 px tall, 10.5 pictures of a step a second at 96 px a second. People who stroll look better at .72 of that.
- Hidden pixels are left out one by one. In a game keep a light outline of the player's own figure, or every second pixel, so that nobody loses himself behind a house.
- Lamps and fires in `live.py` carry `s` = `(x − y) · .70711` of the lamp. Whoever stands nearer than that is drawn over its glow. Without `s` a lamp shines through people.

---

## 7. Into a game

Any engine can read the maps: they are plain numbers, section 5 has all of the format. A game needs four things:

1. **Ways.** `paths.js`: `new Ground(meta.nav, new Uint16Array(await unpack(bytes)), meta.links)`, then `path([x, y, z], [x, y, z])`, `step(position, dx, dy)` slides along walls, `cell(point)`, `pos(cell)`. It runs in the browser and in Node, so a server can use the same file.
2. **The picture.** `scene.js` + the scene folder, fetched when somebody goes there, not at the start (a full scene has up to 10 MB). In another engine: `scene.json` lists the sheets, frames and tracks, the kinds are described in `movement.md`.
3. **One clock for everybody**, for example the seconds of the server's day: then all players see the same bird at the same moment. Every movement is a function of that one number.
4. **The hour of the game** → two moods and how far the change has come. A change takes 3.2 seconds. Load the pictures of the next light first, drop the others some seconds later: three lights of a full scene together take much memory.

A picture made on Road 2 gets its maps from `scripts/maps_from_passes.py` instead (walk map with distance, 16 bit depth, water). They hold one floor and one light.

---

## 8. Mistakes and the way out

| What you see | Why | Way out |
| --- | --- | --- |
| `nobody can stand at the arrival point` | `SPAWN` is inside something or at the wrong height | give the height of the ground there; look at `walk.png` |
| `NAV not reached X` | step above .36 m, way narrower than .5 m, or a pot in it | `NAVLINE='x,y,z;x,y,z'` in front of the Blender command tells cell by cell why |
| `PROBLEM no way` | two pieces of ground without a connection | a step too high, or `AREAS` without a link |
| People walk through a thing | it has no foot, or it is `mv` (moves) | give `foot=`, or `CLOSE` |
| Somebody stands in front of a wall although he is behind it | the thing was painted larger than its 3D shape, or `depth.png` is older than the picture | `./make.sh live walk` |
| A seat is missing | hidden for more than half, or nowhere to stand within 1.1 m of it | red cross in `walk.png`; move the bench or free the ground |
| Feet hang above the floor | a rug or paving that is thicker in 3D than in the picture | make it flat (.02 m) |
| People glow at night like by day | no `light.bin`, or the passes were not given | fourth argument of `walkmap.py` |
| `make.sh walk` stops at `depth.png` | `live` has not run yet | `./make.sh live walk` |
