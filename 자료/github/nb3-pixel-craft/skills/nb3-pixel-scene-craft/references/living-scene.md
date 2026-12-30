# Road 1: a living scene, from the empty folder to the finished place

The scene is real 3D, built in code. Blender renders it so that one sample is one game pixel, `pixelize.py` turns the passes into pixel art, finished sprites are stood into the 3D and take its light and shadow, `live.py` cuts everything that moves into sheets, a small page plays it. Three lights come out of three real renders.

A whole scene never goes through the image model. That was tried five times on a finished render: things moved, edges went soft, the three lights no longer matched. The image model paints **single objects and walls** (section 7), and only if you want it: the starter was made without a single painted picture.

Contents: 1 Set up · 2 Files and steps · 3 Numbers of the camera · 4 Plan the place · 5 Light · 6 Build, place, look · 7 An object of your own, cliffs, masonry, houses, lawn · 8 From the starter to a full scene · 9 Check before you show it · 10 Mistakes and the way out

---

## 1. Set up

Needed: Blender 5.2 LTS (Cycles on the processor is enough), Python 3.12 or newer with `numpy scipy numba Pillow`, bash. Useful: Node 22 or newer (walk test, photos, film) and Chrome or Chromium (photos, film).

```bash
export SKILL=/path/to/nb3-pixel-scene-craft BLENDER=/path/to/blender PY=python3 PYTHONDONTWRITEBYTECODE=1      # export, or make.sh does not see them
#   macOS: BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
$PY $SKILL/scripts/new_project.py my_town                                        # my_town/_kit, my_town/1_heron_mill, my_town/live
cd my_town/1_heron_mill
./make.sh                                                                        # everything: about ten minutes on two busy cores, less on a free machine
$PY $SKILL/scripts/check_scene.py ../live/1_heron_mill --runs work/run
$PY -m http.server 8123 -d ../live
#   http://127.0.0.1:8123/?scene=1_heron_mill            &mood=night &zoom=2 &auto=1 &walk=1 can be added
```

You now have a finished small scene (640 x 360): a mill with a turning wheel, a pond, a jetty and a garden terrace in morning, sunset and night, with water, a boat, smoke, birds, a heron, lamps, plants in the wind, and somebody who can walk about and sit down. **Make it run once before you change anything.** Then start your own with `new_project.py my_town --scene 2_tea_garden --name "Tea Garden"`: again a copy of the starter, and you replace one part after the other. That is quicker and safer than an empty file.

Never write into the skill folder. `my_town/_kit` is a copy of `kit/` and may be changed.

---

## 2. Files and steps

| File in the scene folder | What it holds |
| --- | --- |
| `plan.py` | numbers that several files need: name, size, middle of the picture, heights, lamps, beds |
| `build_scene.py` | the 3D. Your part lies between the two lines of `####`; below it the three lights, what is lit at night, the walk places |
| `place.py` | every finished sprite and the ground point it stands on |
| `live.py` | what moves |
| `walk.py` | where one arrives, seats, names, closed areas |
| `make.sh` | the steps below, in this order. `./make.sh sunset pixels live` runs only some |

| Step | Does | Run it again after a change of |
| --- | --- | --- |
| `place` | `work/place.npz` | place.py, plan.py |
| `ref` | the light the sprites were made in | place.py, build_scene.py |
| `morning` `sunset` `night` | one Blender session each; jobs `base` (the scene without what moves), `small` and `big` (light on small and tall sprites), `shape` (light on painted objects over their own 3D), `boat` and `wheel` (things that move, alone; the wheel in six poses) | place.py, build_scene.py: always **all three**, or the lights no longer fit each other |
| `lawn` | the drawn lawn of the kit, laid out over all level grass (`work/walls/lawn.png`). The names of your objects and materials stand in this line of `make.sh` | the ground, the light of the morning |
| `pixels` | passes become pixels, then the lawn, walls and houses of `work/walls/` in the light of this hour | renders, colour settings |
| `live` | `../live/SCENE/`: a still per light, sheets, `scene.json`, `depth.png` | any of the above, live.py |
| `walk` | `../live/SCENE/walk/` | 3D, place.py, walk.py |
| `look` | only when asked for: the bare 3D in morning light, in about a minute: `work/run/look_morning.png` | |
| `solo:…` `wall:…` | only when asked for: single things or walls alone, for a painter (section 7) | |

`SPP=24` is the default for looking, `SPP=160` for the final. `THREADS=2` keeps a shared machine usable. `RUN=/other/disk/run ./make.sh` puts the large files (about 70 MB for the starter) somewhere else.

---

## 3. Numbers of the camera

Orthographic, azimuth 45, elevation 30, 32 px per metre, one art pixel = one picture pixel. A figure is 57 px tall. 1920 x 1080 shows about 60 x 38 m of flat ground, 640 x 360 a ninth of that.

```
x on the picture = W/2 + 22.627 * ((x - CX) + (y - CY))
y on the picture = H/2 + 11.314 * ((x - CX) - (y - CY)) - 27.713 * z
+X runs right and down, +Y right and up, +Z up.   nearer to us = larger (x - y)
```

- One sees walls that face −Y (on the left, called S) and +X (on the right, called E). Doors and signs go there, never on the other two.
- Along a wall one metre is only 22.6 px. A line of 2 px on a wall has to be .09 m wide.
- What stands .4 m in front of an E wall at `y` appears on the wall at `y + .4`. Move pots and signs by that much when they shall frame a door.
- Sprites are never scaled and never turned.

---

## 4. Plan the place

First a sentence, then the 3D. Write down:

1. **One main thing** that says where we are, near the middle, taller or rounder than the rest: a mill with a turning wheel, a lighthouse, a clock tower, a glass house. A place without one is a row of houses.
2. **A story that has just happened or is about to:** the sacks are half unloaded and the miller has gone for tea; a kite hangs in the tree and a ladder already leans on it; a bread basket stands open and the cat has seen it.
3. **Three to five heights.** Water −.9, yard 0, terrace 1.0, upper lane 2.5 and so on, joined by stairs with steps up to .36 m.
4. **Ways for a figure of 57 px.** Main ways 2.5 m wide, side ways 1.2 m. Every door, bench and view has to be reached: the walk map will say so.
5. **A light edge** where ground meets water, and dark weight at the bottom of houses.
6. **Indoors** leave out the front half of the walls, so that one looks in. Cut the walls at different heights.

How much is in a finished scene, so that you can judge your own:

| | Starter, 640 x 360 | A full scene, 1920 x 1080 (measured on finished ones) |
| --- | --- | --- |
| lines of 3D | 130 | 1000 to 1300 |
| things placed by name | 35 | about 200, of 100 and more kinds |
| blossoms and leaves in beds and lawns | 330 | 4000 |
| lights inside things | 3 | 25 |
| moving parts | 89 | 400 |
| ground to walk on | 127 m² | 600 to 1000 m², on one or two floors |
| weight for the browser | .9 MB | 8 to 10 MB |

Read `anti-shoebox-and-scale.md` for the five rules against the flat box, and section 3 of `v62-studio-production-gates.md` for what to look for in the bare 3D.

---

## 5. Light

Only the light changes between moods. Never move, hide or add a thing in one mood: outlines would jump when the page fades from one to the other. `check_scene.py --runs work/run` finds such a thing.

These lights work (function `light(mood)`; the direction says where the light comes from):

| | Sky low, high, strength | Main light | Fill |
| --- | --- | --- | --- |
| morning | `#7fb2f4` `#d6dcff` .62 | sun (−.70, −.92, 1.02) `#ffe6b4` 5.0 | (.9, −.5, .35) `#bfe3f2` .40; from the water (.75, −.62, −.42) `#a9dcf0` .75 |
| sunset | `#a3a0e6` `#ffd0b0` .80 | sun (.90, −.42, .44) `#ffb565` 4.5 | (−.6, −.75, .55) `#b9b2f2` .62; from the water `#ffb48e` .45 |
| night | `#4260b8` `#31458c` .42 | moon (−.55, −.80, 1.25) `#a9c0ff` .95 | (.8, −.6, .35) `#5a6cc0` .16; lamps and windows |
| dusk (one light only) | `#5b66c4` `#b07ab4` .62 | glow (−.62, −.95, .42) `#ff9c94` .85, angle 24 | `#7f8fe6` .35, angle 70; exposure +.28 |

Exposure −.05. The main light has to be a sun with an angle of 1 to 1.6 degrees (below .1 rad), or the jobs do not find it.

- **Lamps** come from `place.py`: every prop with a light in the library brings it along; `P.light(item, lx, ly, '#ffbe62', .35)` adds one to your own picture (`lx, ly` = pixel in the picture, last number = strength).
- **Windows** glow at night when their glass is dark in the 3D: `window(...)` without `lit`, `shop(..., lit='glass_dk')`, `door(..., lit=False)`. Panes larger than .25 m² on objects named in `houses=(...)` are lit; `dark=.2` leaves every fifth one dark.
- **Light that falls out of a house** is a warm `point(...)` in the night part of `light()`.
- A cliff or tower in the shade gets a sun of its own with `link_light` (`pvcrag`).
- `pixelize.py --look` has `day`, `sunset`, `night` for these moods, and `hall`, `dusk` for scenes with one light. Colours are not limited to a palette. The darkest tone is a deep plum, never black. Night has to stay readable: people must see where they walk.

Three lights are proven outdoors. For an indoor scene at sunset and night plan time for trying.

---

## 6. Build, place, look

**Build** with the parts of the kit, not with raw boxes: `house`, `gable`, `window`, `shop`, `stairs`, `railing`, `rowboat` and some 100 more, all in `kit-parts.md`. Surfaces stay plain in 3D (`pvkit.PIXEL[0] = True`); `pixelize.py` draws bricks, tiles and planks on the pixel grid.

**Place** in `place.py`:
```python
P.prop('street_lamp', x, y, z)                 # a thing of the library: lamps, benches, crates, trees, stalls. Shadow, light, seat and wind come along
P.painted('stall', sub=os.path.join(HERE, 'own'))      # an object of your own that was painted over its 3D shape, see section 7
P.plant('fern', x, y, z, sub=os.path.join(HERE, 'own'))      # a painted plant or thing without a 3D shape: own/fern.png and its line in own/painted.json
P.sprite(rgba, x, y, z, plane='V', code='round')       # any other picture, for example one drawn by code (pvdrawn.py)
```
See the library with its names: `$PY ../_kit/tools/library.py library.png 2`.

Choose things in this order: a finished piece of the library; a painted object over your own 3D (section 7); plain 3D for what is far away or mostly hidden.

**Plants** make the difference between a model and a place. Beds with a plan (`pvbeds.bed`), lawn flowers (`pvbeds.meadow`), boxes on walls and ledges, one or two trees, petals under them, reeds where the water is shallow. No equal rows. A plant that hangs over a ledge needs `bias=.14` or it disappears in the wall.

**Look** often, always at the real size and at 3x: `$PY ../_kit/tools/crop.py IN.png OUT.png X Y WIDTH HEIGHT 3`. Hold it next to a finished piece of your game. Good things have a clean dark coloured outline, rounded corners with a light edge, three to four tones, and small parts one can read: handles, vents, labels, seams, glass with something behind it.

---

## 7. An object of your own

A thing that is close to the eye and not in the library: build it roughly in 3D, let the image model give it its surface, put it back on the same pixels. The 3D keeps throwing the shadow and carries the light of all three moods. More than fifty things of one large room, from a suitcase to a carriage, were once made this way from six cards: every one came back with shift 0,0, two thirds of them covered their 3D shape to 99 % or more.

```bash
# 1  build it in build_scene.py as an object of its own, for example  b = MB('Stall', 'Props'); stall(b, P, -.9, 9.3, YARD, face='E', ...); b.done()
./make.sh solo:stall=Stall,cart=Cart+Wheels                      # each thing alone, in the plain light all sprites are made in -> work/run/t_stall.npz
# 2  the card: the things on magenta at 1:1, three times enlarged, and the text that goes with it
$PY ../_kit/pvown.py card work/run stall cart --out own/card.png --world "a small riverside market" \
    --things "a wooden market stall with an orange and cream striped canopy, tin buckets full of tulips and roses on two steps, a slate with a price; a hand cart with two iron-rimmed wheels, worn blue planks, brass handles"
# 3  order it (about 2 to 3 cents a picture, ask first): format 16:9, 2K, two versions, keep the better one
$PY $SKILL/scripts/toapis_nb3.py --out own/answer_a.png --prompt-file own/card.txt --refs own/card.png --size 16:9 --resolution 2K --env-file /path/outside/the/project/keys.env
# 4  back onto the grid
$PY ../_kit/pvown.py back own/answer_a.png own/card.json         # own/stall.png, own/stall.npz, own/painted.json
```
5. In `place.py`: `P.painted('stall', sub=os.path.join(HERE, 'own'))`. In `build_scene.py`: `CAST = ('Stall',)`, so that the 3D object is no longer seen but still throws its shadow. Then `./make.sh` from the start.

No key? Give `own/card.png` and `own/card.txt` to any image tool that takes a picture and a text, save the answer, go on with step 4.

**The text decides the quality.** `--things` names every thing in the order that `card` prints (row by row, tall ones first), each with its material and its small parts. Compare "a flower stand" with a text that gives a finished one: "a round flower stand, mint and cream striped canvas roof with a scalloped rim and a brass knob, turned brass posts, a honey-coloured round wooden counter with zinc buckets of tulips, brown wrapping paper, a ball of string and a small chalk board, sage wooden panels with cream frames below". The rest of the text (view, grid, outline, light, background) is written by `card`.

**A second picture for the finish** helps a lot: a crop of your own best art, never of another game. `--style "finished art of this game: a bakery stall, two benches, a fountain"` puts it into the text; give the file as second name after `--refs`.

- `back` prints shift and fit. Shift 0,0 is needed. Fit is .9 to 1 for solid things and .65 to .9 for chairs, rods and other thin things. Less: the painter changed the form; order again, or change the 3D.
- Up to 20 things fit on one card of 512 x 288 pixels. Between them stay 10 px of air.
- `--plants stall` brings lime greens down to quieter ones. `--pink cart` removes magenta that leaked into thin ropes and rings; not for pink things.
- Pink, red and violet things: `card … --key green` puts them on pure green and changes the text. `back` finds the colour of the backdrop by itself.
- One change to a picture you already have: "Give back exactly the same picture, pixel for pixel in the same place, same size, same colours, same outline, same flat pure magenta (#FF00FF) background, with one single change: …" keeps everything else in place.
- Never give a crude sketch as an example: a sketch of a cherry tree came back as broccoli, a finished tree as an example gave good ones.
- Lamps inside your object: write them into `own/painted.json`, `"lights": [[x, y, "#ffbe62", 0.35]]`.

The same way of ordering, cutting and checking for single props without a scene is the skill `nb3-pixel-prop-craft`.

### Cliffs, masonry, house fronts

`pixelize.py` alone gives walls that are correct but look machine-made: equal bricks, equal tiles, boxy rock. For the hand-painted finish the 3D shape stays (shadow, depth, what stands in front), its picture is painted piece by piece over a **colour sketch**, and the light of every hour is laid over it afterwards. One painting serves all lights.

```bash
WALL="$PY ../_kit/wallcard.py"
./make.sh wall:mill=Mill                                          # these walls alone, in the morning light of this scene -> work/run/t_mill.npz.  + joins objects, a comma starts the next thing
$WALL sketch work/run/t_mill work/wall --faces stucco_,tile_,ashlar,stone_,brick_          # -> work/wall/sketch.png. It prints which materials are blank now, which stay, and where the wall lies
$WALL card work/wall mill 240,145,400,300 --size 400x300 --kind house --roof tile --what "a small water mill with cream plaster, green shutters and a red tiled roof"        # box x,y,w,h on the sketch
#   order mill.png with the text mill.txt, format as printed, 2K. Two versions, keep the better one. Then the next house
$WALL put work/wall mill ANSWER.png --tones 46                    # look at work/wall/canvas.png
$WALL lay work/run/t_mill work/wall work/walls mill stone Mill
./make.sh pixels live                                             # every light gets the painted house
```

| | Cliff, rock | Masonry: walls, stairs, bridges | House |
| --- | --- | --- | --- |
| `sketch` | `--colours x,y,w,h`: a sunny part; its few tones serve everywhere. Soft patches of light and shade, no stones | `--faces stone_,rampart,kerb,step_ --without Rail:iron`: every flat face keeps its light in a few steps, its bricks are gone, the railing in front (object:material) is taken out | `--faces stucco_,tile_,slate,stone_,brick_`: plaster and roofs blank; windows, doors, shutters stay as they are |
| `card` | `--kind rock --grass --edges "left and lower"` | `--kind masonry --edges …` | `--kind house --roof tile` or `slate`, `--more "The chimney is red brick with two clay pots."` |
| One card | 512x288, or several small rocks as several boxes | 512x288, 300x400, 288x512 | one house, a tower on 300x400 |
| `put --tones` | 30 | 34 | 46 |
| `lay` | `rock` (cliff with ledges), `boulder` (stones along a brook) | `stone … --but grass,iron,brass --no-lawn` | `stone` |

- **Paint over the sketch, not over the model.** The straight blocks of the model came back as straight blocks; the soft sketch gave rocks one can count, the blank faces gave laid stones.
- **Pieces share 80 pixels and more.** `card` puts the finished neighbour on the next card and says so in the text; `put … --side top` (left, right, bottom: where the finished part lies) finds the best seam and takes over its tone. Without `--side` the new piece simply covers the old one.
- **Second picture:** the first card can take a finished piece of your own art with `--style MINE.png`; every later one takes your first painted piece. Without `--style` the text of the first card leaves the second picture out.
- **Compare the sketch with the plain 3D picture before you order**, name by name (`sketch` prints what stays). A door or an iron ring that is missing in the sketch is painted over with wall, and its light stays behind in the picture as a ghost.
- Paint only what one sees. Of a large cliff that was two thirds, eight pictures used of twenty ordered.
- `put … --only 0,2` takes single things from the better version of a card with several boxes.
- Build a wall as an object of its own (`MB('Cliff', 'Ground')`). Coping, paving and lawn on top of rock belong into another one: what is part of the object but not painted is filled with the colour beside it. With masonry, `--but` names the materials that stay as they are.
- Windows light up at night in warm steps, with the painted bars and curtains dark in front, when their glass is dark in the 3D (`glass_dk`).
- After a change of the 3D wall: `wall:` and `lay` again. The painting stays as long as the outline does.

### Lawn, path and the last bare spots

**Lawn.** `pixelize.py` draws a flat green with tufts. `./make.sh lawn` takes one drawn lawn (`_kit/library/lawn.png`), lays it out over the whole picture in pieces that are joined along the cheapest cut, so that no border shows, and gives it the light of every hour. Level grass on several terraces is one lawn: name the objects with commas, then the grass materials (`Lawn,Terrace_up$,Terrace_low$ grass,grass_upper`; `$` at the end: exactly this name). Another lawn: change the greens in `_kit/pvdrawn.py` and run `$PY ../_kit/pvdrawn.py ../_kit/library/lawn.png`; or have one painted, `$WALL lawn --order work/lawn.txt` writes the text, `$WALL lawn work/run/t_base_morning work/walls Lawn grass --sheet ANSWER.png` uses the answer.

**Everything that lies in finished ground**, a path, a jetty, steps, a bare spot, is painted inside the finished rest of the scene. The painter sees everything that is done, in even light, and one plain sketch in it. This keeps style and colours together better than any description, and the finished part shows whether the answer has moved.

```bash
$WALL world work/run/t_base_morning work/walls work/path --missing Path:#e2cba0 --flat Water          # -> work/path/world.png. The path is a flat band; water is one flat colour. It prints where the missing thing lies: X,Y below
$WALL card work/path p1 X,Y,512,288 --kind place --what "a mill garden by a pond" --more "the footpath inside the sand-coloured band: hand-laid sandstone flags, uneven slabs with soft corners in three sizes, 12 to 26 squares wide, no rows; joints one square wide, dusty brown, some with moss; the lawn grows over the rim in small uneven tongues"
#   order p1.png with p1.txt
$WALL put work/path p1 ANSWER.png --rim 9 --tones 44                                                 # "came back with shift 0,0". Takes only the band and what the painter changed 9 pixels around it
$WALL lay work/run/t_base_morning work/path work/walls path path Path --mats paving_warm              # a path belongs to the lawn and shares its light
./make.sh pixels live
```
- A thing with a form of its own (jetty, slipway, stone slabs): `wall:jetty=Jetty`, `$WALL sketch work/run/t_jetty work/jetty --faces -` (its 3D picture as it is), then `world … work/jetty` without `--missing`, `card … --kind place`, `put … --tones 64`, `lay work/run/t_jetty work/jetty work/walls jetty stone Jetty`.
- `world` needs the finished layers in `work/walls/`; do it last, after lawn, walls and houses. What is not painted yet stays magenta on the card. Ground that nobody will paint goes behind `--flat`: `--flat Water,Quay,Terrace` gives each its own sunny colour, `Quay:#c8bca6` the one you name.
- In deep shade a painted layer may come out dull and blue. Write into its entry in `work/walls/walls.json`: `"lift": {"morning": 1.3, "sunset": 0.35, "night": 0.45}, "hue": 0.4` (lighter in steps of doubling; only this part of the colour of the light).

---

## 8. From the starter to a full scene

1. `plan.py`: `W, H = 1920, 1080`, `CX, CY` = the ground point that shall be in the middle, your heights.
2. Bare 3D first: ground, water, stairs, houses as whole blocks. `SPP=8 ./make.sh look`. Change the plan until the main thing sits right, then go on.
3. Walk map early: `NAV=1 $BLENDER -b --factory-startup --python-exit-code 1 --python build_scene.py -- --out work/run --name t --walk` (see `walkable.md`). A stair in the wrong place is cheap now.
4. Houses in detail, then small 3D, then `place.py`, then objects of your own.
5. One mood completely (`./make.sh place ref morning`, then look at `pixels` for it), every region at 3x, correct. Only then sunset and night. In between set `MOODS="morning"` in `make.sh`.
6. Movement (`movement.md`), then the walk map again, then `SPP=160`.

Time for a full scene on a machine with 10 cores: about 1.5 minutes per mood at 24 samples, 2 minutes for `live`, 6 minutes for everything. With fewer cores the renders take longer in proportion.

Names matter: `houses=('Mill', 'House_')`, `solo=dict(boat=('Boat',))`, `GONE`, `CAST` and `--solo` all work with the **names of the 3D objects** (`MB('Stall', 'Props')`). Give every object a name of its own.

- `GONE`: 3D stand-ins that a finished sprite replaces completely.
- `CAST`: 3D shapes a picture was painted over; they stay as shadow and light.
- `solo` and `afloat`: things that move; rendered alone, their shadow and mirror image belong to `live.py`.
- `poses=dict(wheel=spin((x, y, z), 'x', degrees))`: a thing rendered in several poses; `lean((x, y, z), top, amp)` for one that sways on its foot, such as a balloon on its ropes. Its name goes into `POSED` in `make.sh`, the number of poses into `POSES`.

---

## 9. Check before you show it

```bash
$PY $SKILL/scripts/check_scene.py ../live/1_heron_mill --runs work/run                            # same thing at every pixel in all lights, sizes, weight, black pixels, tracks, walk map
node ../_kit/tools/film.mjs ../live day.png   --scene 1_heron_mill --mood morning --t 12            # photos, pixel for pixel; also --zoom 3 --box x,y,w,h
node ../_kit/tools/film.mjs ../live night.png --scene 1_heron_mill --mood night --t 12
node ../_kit/tools/film.mjs ../live walk.gif  --scene 1_heron_mill --walk 7,4.3,0 --seconds 8       # somebody walks to that point
```

With your own eyes:
1. Every mood at 3x, region by region, next to a piece of finished art of the game.
2. The step from the last to the first picture of every loop, and one whole round of what travels.
3. A figure in front of a door, on the stairs, behind a tree, on every seat.
4. A telephone size and the desktop, no errors in the browser's console.
5. Say what is weak before somebody else finds it.

---

## 10. Mistakes and the way out

| What you see | Why | Way out |
| --- | --- | --- |
| `KeyError` with a colour object | parts take the **name** of a colour (`'tile_red'`), methods of `MB` take the material (`P['tile_red']`) | look it up in `kit-parts.md` |
| A thing you built is not there | `b.done()` is missing | add it |
| Sprites have no light, or light of another place | `ref` or one mood is older than `place.npz` | `./make.sh ref morning sunset night pixels live` |
| Something jumps when the light changes | a thing was moved, hidden or added in one mood | `check_scene.py` names the lights; put it into all of them |
| A line across a lawn or a square | two boxes meet; every box gets its own outline | one `prism` for the whole surface |
| Bush or hedge in 3D is dark noise | leaf balls smaller than .4 m | take one of the library or a painted plant |
| Windows stay dark at night | glass was built lit, or the house is not in `houses` | section 5 |
| Lines on a wall vanish or flicker in width | thinner than one pixel | .09 m and more on walls, .045 m for uprights |
| A plant is cut by the wall it hangs on | it lies in the wall | `bias=.14` (.55 below a thick ledge) |
| White rims at night | the picture was painted with a pale edge | `pvown.py back --tones 26` again, or repaint the rim dark |
| `make.sh` says a module is missing | `PY` was set but not exported | `export PY=…` |
| Night is mud | too little moon, or lamps too far apart | a lamp every 5 to 8 m along the ways; `check_scene.py` prints the middle brightness, night should keep about half of the morning |
| Houses are cut by the top edge | the middle of the picture was chosen by the ground | move `CX, CY`, look at the outline of the roofs |
| Rock in two styles | two makers of rock in one view | take `pvcrag` everywhere |
