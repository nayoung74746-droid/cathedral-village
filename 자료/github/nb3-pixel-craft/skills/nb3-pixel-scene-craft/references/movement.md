# What moves: one clock, closed loops, drawn in depth order

For Road 1. Everything that moves in a scene is written into `live.py` as a **track**; the page plays the tracks. Read this before you add water, plants, smoke, animals, lamps or something that travels.

Contents: 1 The rules · 2 `live.py`, step by step · 3 Kinds of tracks · 4 Water · 5 Plants, cloth, flags · 6 Things that travel or turn · 7 Lamps and fire · 8 Small animals · 9 Big animals · 10 The page, photos and film · 11 Mistakes and the way out

---

## 1. The rules

1. **One clock.** A track is a function of one number T (seconds). Nothing is counted up, nothing is random at run time. So everybody sees the same moment, a film can be made picture by picture, and a server can start an event for all.
2. **Loops close.** The step from the last picture to the first is as small as every other step.
3. **Whole pixels.** Nothing slides by half a pixel, nothing is scaled, turned or warped smoothly. A slow thing moves one pixel now and then. That looks right; half pixels look like dirt.
4. **Few, well chosen pictures.** 2 for a leaf, 6 for a wheel or a wing beat, 12 for a waterfall. Hold a picture where the movement rests.
5. **Depth order.** A track has a `z`, the nearness `(x − y) · .70711` of the place where the thing stands. Larger is drawn later.
6. **Not everything at once.** Wind comes in gusts every 8.5 seconds that travel through the place. Different loops have different lengths. In between it is calm.
7. **Everything a mover passes stays free of loops** (`K.way`), or two of them fight over the same pixels.

Speeds that look right, in pictures a second: ripples 1.5, crests and foam on open water 6, stream 9, waterfall 12, foam at its foot 9, water wheel 7, bunting 4.2, a gull's wing 10, a cat's tail 2, walking people 10.5.

---

## 2. `live.py`, step by step

Start from the starter's file; it has one example of almost everything below. The order matters:

1. **What travels** (boat, cart, cable car): its way has to be known first.
2. **Water**: `K.surface()` … `K.close()`, `K.fall`, `K.stream` (section 4). Its ground is painted before all this, by the function handed to `Live`.
3. **Small loops**: flags, smoke, animals, signs.
4. **Lamps, fires, petals.**
5. **Leaves in the wind, last**: `K.leaves(keep=K.way)`.
6. `depth.png`, then `B.save(...)`.

```python
K = Live('work/place.npz', RUN, 't', dict(morning='day', sunset='sunset', night='night'), OUT, bed)  # paints the stills; mood -> look of pixelize.py; bed(K) paints the ground of the water first
B = K.B                                                       # the sheets.   B.frame({mood: picture}, x0, y0, whole=False) -> a frame;   B.track(kind, z, ...) -> a track
K.way = np.zeros((H, W), bool)
K.mat('harbour')                                              # where a material shows (True/False per pixel)
K.index(name='tree_pink')   K.index(mv='heron')               # numbers of the sprites in place.py
K.piece(i)                                                    # a sprite as pictures, distance, x0, y0
K.solo('boat', ('Boat',))                                     # a 3D thing that was rendered alone (job boat:MOOD), the same way
K.solo('wheel', ('Wheel',), '_0_6', above=LOW + .04)          # pose 0 of 6 (job wheel:MOOD:0:6), only what is higher than the water
K.front(im, d, x0, y0, [(dx, dy), ...])                       # what of the still stands before a mover on its whole way
K.lit(picture, x, y)                                          # a hand-drawn picture in the light of every mood at this spot
```
A frame is cut to what differs from the still picture (`whole=True` keeps all of it: for things that travel). Sheets are at most 2048 x 2048, lossless, with the same places in every mood. A finished scene should stay below 10 MB.

---

## 3. Kinds of tracks

`B.track(kind, z, ...)` writes them, `_kit/page/scene.js` plays them.

| Kind | For | Fields |
| --- | --- | --- |
| `loop` | anything with a fixed place | `f` frames, `fps`, `q` order of the frames (rests!), `ph` seconds ahead |
| `leaf` | a plant with two leaning states; made by `K.leaves()` | `x y a c` |
| `move` | swings by whole pixels: boat, sign, hanging lamp | `f`, `fps`, `p=dict(ax, tx, px, ay, ty, py, vx, vy, vt, vp)`: `a.` a quick small swing, `v.` a slow wide one; width in px, `t.` time in s, `p.` start 0..1; `under` mirror image, `front` what stands before it |
| `sea` | the whole surface of a sea, pond or canal; made by `K.close()`, played by `water.js` | `bits bed` |
| `smoke` | chimney, kettle | `f x y dx dy life every` |
| `bird` | a bird on an oval way | `f` = `dirs` directions times `wings` pictures; `cx cy rx ry per ph dir glide` |
| `flutter` | butterflies, dragonflies: from place to place, then a rest | `f at stay fly rest` (`fly`, `rest` = which pictures belong to which) |
| `petals` | leaves or petals fall from a crown | `f x y w h n` |
| `lamp` | lights up in the evening | `f halo o s`: `o` 0..1 = when in the order, `s` = nearness of the lamp |
| `fire` | open fire, its light trembles | `f halo fps` |
| `firefly` | small lights that come and go, at night | `f` (two pictures), `at` |
| `drift` | crosses the picture on a straight line and comes again: a leaf on a brook, a toy boat, a cloud | `f x0 y0 x1 y1 per ph fps` |

`m=['morning', 'sunset']` limits a track to moods. `b=[x0, y0, x1, y1]` is needed for everything that travels: outside of it the page does not draw.
`z` that is not a distance: open water −998, smoke 8, dragonflies 940, petals 950, birds 955, lamps 1000.

A new kind is a function in `KIND` of `_kit/page/scene.js` (and of the copy in `live/`): `name(s, track, T) { … }`, drawing with `s.put(frame, dx, dy)`. It gets T and nothing else, so it stays the same for everybody.

---

## 4. Water

Water is **drawn shapes, not noise**: ripples, crests, foam, rings, glints, mirror images, each a short run of small pictures. The pictures hold numbers, no colours. A table for each light (`TONES` in `_kit/pvwater.py`) turns the number and the tone of the ground below it into a colour. So one set of shapes serves every light, and water of another colour needs only another table.

```python
import pvwater as water

def bed(K):                                                       # runs before anything is painted over the water
    K.low = K.land(K.mat('harbour'), LOW)                          # what the water washes: all that lies less than .9 m above its level, and the feet of what stands in it
    K.bed(K.mat('harbour'), K.low)                                 # its ground: a few clear tones from shallow to deep, their borders and those of the shadows made of wave strokes

K = Live(..., OUT, bed)
wet = K.mat('harbour') & (K.own < 0)                               # open water that no sprite covers

S = K.surface()                                                    # after everything that travels. What is added first lies lowest
S.loop(water.reflect(wet, K.low, brightness, K.c.hit & ~wet), every=2)      # banks and houses, seen broken in it. brightness: the morning still, 0..1
K.ripples(wet)                                                     # the quiet pattern over all of it
K.crests(wet)                                                      # broken wave lines, two to five side by side, then calm; every third without white
K.wash(wet, K.low)                                                 # foam along the land: comes in, opens into lace, breaks up
K.glints(sunny, n=90)                                              # small lights, only on water in the sun, 14 px and more from the land
S.loop(water.rings(wet, x, y, 20, 90))                             # rings on the ground around a point: a post, a jumping fish
K.close()                                                          # all of it becomes one track: two small pictures inside scene.json, about 80 KB in the starter
```

A boat brings its own water: `under, e = K.mirror(im, x0, y0, h=7)` gives its broken dark picture and the rings around it; hand them to `K.front(..., but=wet, under=...)` as the starter does, or the rings run over the quay in front of it.

**Waterfall**, built from single strands. All numbers across are 0 to 1, all heights in pixels below the lip:
```python
F = water.Fall(mask[y0:y1, x0:x1], N=16, v=(6., 13.), seed=5)      # 16 pictures; speed at the lip and at the foot, in px a picture
F.tongue(.3, .3, 30, 38, 0, None, 1.).tongue(.7, .7, 24, 30, 4, None, 1.)      # broad white bands: place at the top and at the foot, width there, from, to, how white
F.thin(0, 1, 14).gap(.5, 5, 26, 140).hole(.02, 9, 30, 96).ledge(0, .4, 110, (3, 7))      # loose strands; dark water; stone shows; the water strikes a step
K.fall(F, x0, y0, z)
K.foot(water.foot(wet[box], [(x, y), ...], N=24, r=(3., 14.)), bx, by, z + 1)  # billows where it strikes, along this line
S.loop(water.apron(wet[box], [(x, y), ...]), bx, by)               # and the foam that drifts away from there, on the surface
```
**Brook:** `K.stream(mask, [(x, y), (x, y), ...], 34, z, fps=9)`: strokes that run along this line, up to 34 px beside it; its colour is taken from the picture. In the starter it comes from under the bridge and turns the wheel.

What was learnt:
- The first water shifted patches and scattered dots. It looked like a net or like the skin of a giraffe. A wave needs a light back, a dark front and foam that breaks up, and it has a direction.
- Leave calm fields between the wave lines. Water that moves everywhere looks nervous.
- Water needs its own colours at sunset. An orange light laid over teal water gives swamp green.
- One surface for the whole scene, drawn before boats and people. Not one track for every wave.

If the water shall be drawn by a game engine over a flat picture, `scripts/water_25d_utils.py` makes the maps for it.

---

## 5. Plants, cloth, flags

- Every plant placed with `sway='plant'|'tree'|'hang'|'lawn'|'bed'` leans to two sides by whole pixels; the library's plants do it by themselves. `K.leaves()` cuts that into small patches; the page sends the gusts. Nothing else to do.
- Cloth on a line: draw 6 pictures, or bend one by whole pixels, more at the free end. Hang the wind on the same gust: a sheet that moves while the trees stand still looks wrong.
- `pvtiny.py` has small hand-drawn things ready: `bunting(p, q, sag)`, `smoke()`, `burner()`, `campfire()`, `flag()`, `butterfly()`, `halo(size, colour)`, `rope()`, `art(rows, {letter: colour})` for your own.

---

## 6. Things that travel or turn

1. In `build_scene.py`: an object of its own, listed in `solo` (and in `afloat` when it floats: its shadow and mirror image are left out). `make.sh` adds the job `boat:MOOD` for every name in `SOLO`.
2. In `live.py`: `K.solo(...)`, then `K.front(...)` with all offsets of its way, then `B.track('move', z, ...)`.
3. **A thing that turns** (wheel, windmill, globe): `poses=dict(wheel=spin((x, y, z), 'x', degrees))` in `build_scene.py`, its name in `POSED` and the number of poses in `POSES` of `make.sh`. The angle is one step of a repeating part divided by the number of poses: the starter's wheel has 12 paddles and 6 poses, so 360 / 12 / 6 = 5 degrees, and the loop closes. `lean(foot, top, amp)` does the same for something that sways on its foot.
4. For a longer way write your own kind: position as a function of T, `Math.round` on both axes, and the end of the way outside of the picture or behind something.
5. **Painted by hand** (boat, balloon, cart): make a card of it as of any object (`living-scene.md` section 7), then hand the result to its own pass. It is drawn in every light and still travels, floats and casts its mirror image:
   ```bash
   ./make.sh solo:boat=Boat
   $PY ../_kit/pvown.py card work/run boat --out own/boat_card.png --world "a small mill pond" --things "a small rowing boat with a teal and cream hull, two seats and two oars"
   $PY ../_kit/pvown.py back ANSWER.png own/boat_card.json                                   # own/boat.png
   $PY ../_kit/wallcard.py mover work/run/t_boat own/boat work/movers boat Boat --but rope     # thin ropes keep their own picture
   ./make.sh pixels live
   ```
   Do not list it in `CAST` or place it in `place.py`: there it would stand still.
6. Poses share their tones: `pixelize.py … --pal tones.npz`. Without this file every pose can get slightly other colours and a large plain thing flickers. Delete the file when the light changes.

---

## 7. Lamps and fire

- Level of the lamps: morning 0, sunset .45, twilight .95, night 1 (`LAMPS` in `scene.js`). They go on one after the other in the order `o`. That moment is one of the best in the scene; do not switch all at once.
- The lit picture of a lamp comes from the library (`lit`). The halo is a flat round picture added on top: radius 27 px for a street lamp, 17 px for a lantern, 34 px for a fire. More makes fog.
- Always give `s`, the nearness of the lamp: then somebody who stands before it is drawn over its light.

---

## 8. Small animals: a few drawn pictures

For everything smaller than a person or about as large (cat 22 x 32 px, gull 33 x 25, crab 34 x 22, penguin about 40 high). Three ways, all cheap:

**Drawn by code**, like the starter's heron: three pictures and a rhythm with long rests.

**Drawn in cells.** One order to the image model for a whole row: "Draw this gull 6 times in one row, all the same animal, same size, same direction: 1) wings high up, 2) half up, 3) level, 4) half down, 5) low, 6) coming up again, folded at the wrist." Then cut and pin at a fixed point (the beak of a bird, the feet of a walker), or it trembles.

**One drawing, bent.** The same animal in every picture, because it is one drawing: shift columns or rows by whole pixels along a wave that grows towards the tail (fish 4 pictures, jelly 20, manta 20, turtle 24). Good for everything that swims.

Tool for the last two: `starter_animal.py` in the skill `nb3-pixel-prop-craft` (`cells`, `bend`), and `check_sprite.py --loop` to test the closing step.

Give each animal a small story with rests: a cat looks, blinks, wags once; a crab walks, stops, walks back. `q=[0]*9 + [1]*5 + [0]*13 + [1]` is such a rhythm.

---

## 9. Big animals: a body with a backbone, posed in the browser

A guest larger than a door (whale, dragon, a big kite) cannot be one painted sheet that is bent: it was tried with a whale 32 m long and did not look alive. The tail swung 48 px; a real one swings about a fifth of its length, 200 px. A flat drawing cannot turn, roll or open its mouth. What works:

1. **Model** the animal in 3D at rest: a line of joints (about 65), a skin around it (81 rings x 48 points), fins as pieces of their own.
2. **Paint** it once, from the side, over the 3D render, like any other object of your own (`living-scene.md`, section 7). Take the outlines out: they are drawn new for every pose.
3. **Lay the painting on the skin.** Each point keeps the pixel it had at rest. What the picture does not show (far side, belly) mirrors what it shows. The result is one file with 5000 to 7000 points and the picture, about 800 KB.
4. **Pose it in the browser** with WebGL: bend the backbone, turn the fins, draw the skin with nearest pixels, no smoothing, onto a canvas at 1:1. A second pass finds the edge and draws the one-pixel outline and the light edge. The canvas is then drawn into the scene at whole pixels like any other frame (`between` of `Scene.draw`).
5. **The beat** starts at the chest and grows to the tail: `amp · 33 · q^1.45 · sin(phase − 2.3 q)` pixels, q = 0 at the chest, 1 at the tail; the head answers a little the other way. .15 beats a second while it rests, .40 when it swims off.
6. **A part in a play, not a wallpaper.** Its round has 100 seconds, the visit 66: signs before it comes (fish turn away, light dims), it comes, stops where the picture was composed for it, looks, sings, rolls and leaves. A table with one line per moment (time, place, size, turn, bend, strength of the beat, fins) is all there is to write.

There is no code for this in the kit; plan about ten times the work of a small animal. Under 100 px, or seen from one side only: drawn pictures. In between (dolphin, horse, big dog) start with 6 to 8 drawn pictures and look at them before you build more. For cats, dogs and other animals that live among people take `nb3-pixel-character-craft`: it makes four-legged animals in 8 directions.

---

## 10. The page, photos and film

`live/index.html` plays the scenes named in `live/scenes.json`. Address: `?scene=ID&mood=night&zoom=2&x=600&y=200&auto=1&walk=1`. 30 pictures a second, zoom in whole steps, camera in whole pixels, change of light in 3.2 seconds. Keys: 1 2 3 the lights, w walking, arrows. It needs a web server (`python3 -m http.server 8123 -d live`), a file opened from the disk may not load its data. `live/` can be put on any web space as it is.

For tests in the console: `await PAGE.ready`, `PAGE.frame(T, 'night')` draws one moment and stops, `PAGE.light('night')`, `PAGE.walk(true)`, `PAGE.open(id)`, `PAGE.png()`.

```bash
node ../_kit/tools/film.mjs ../live photo.png --scene 1_heron_mill --mood night --t 12                       # one picture; --zoom 2, --box x,y,w,h for a part
node ../_kit/tools/film.mjs ../live film.gif  --scene 1_heron_mill --seconds 6 --fps 12                       # .gif or .webp
node ../_kit/tools/film.mjs ../live day.gif   --scene 1_heron_mill --day --seconds 2 --fps 10                 # all lights one after the other
```
Look at the film before you show it: once the best moment lay between two shots.

---

## 11. Mistakes and the way out

| What you see | Why | Way out |
| --- | --- | --- |
| A bright ghost where a boat was | it is in the still and in the track | list it in `solo` and `afloat`, render again |
| Leaves flicker where something passes | loops cut there | make the mover first, `K.leaves(keep=K.way)` |
| A mover is drawn over a wall in front of it | no `front`, or offsets missing | give all places it can take |
| The thing trembles while it moves | half pixels, or the pictures are not pinned at one point | round; `--pin` in `starter_animal.py` |
| Colours of a thing jump between poses | every pose got its own tones | `--pal` |
| Night: a lamp shines through a person | no `s` | section 7 |
| Too heavy | whole pictures in long loops | fewer pictures, `whole=False`, look at the list of sizes that `live.py` prints |
| Nothing moves in the page | `b` is missing for something that travels, or `scene.json` is old | give `b`; `./make.sh live` |
| All plants nod together | they share a group | `grp=` of its own for each plant |
