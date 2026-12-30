---
name: nb3-pixel-prop-craft
description: >-
  Makes single pieces of 2:1 isometric pixel art for a game: a prop, a piece of furniture, a stall, a
  vehicle or a plant (built in Blender, or painted by Nano Banana 3 and brought back to the pixel grid),
  a small animal, a pet with all its poses or another loop as clean frames, and the checks for all of them. Use it whenever
  somebody wants a new object, furniture, plant, animal or sprite animation in the look of an existing
  pixel game, wants a painted sheet cut into clean sprites, wants an old prop repainted without changing
  its outline, or asks why a sprite is blurred, has pink rims, trembles or has the wrong size, even if
  they only say "draw me a chair for the game".
  新物件、家具、摆件、道具、植物、小动物、可爱的宠物、循环动画、抠图、去粉边、对齐像素格、精致一点。
  Not for a whole place or map, not for people and their clothes.
license: Pictures CC0-1.0, code and text MIT. See LICENSE.
compatibility: Python 3.12 with numpy, scipy, Pillow (and numba for the 3D way). Blender 5.2 for props built in 3D; an image model that takes pictures (Nano Banana 3) for painted ones. Cutting, bending and checking need neither.
---

# Props, plants and small animals (`nb3-pixel-prop-craft`)

![things of the kit, a book box in three lights, a walking duck and a swimming koi](samples/props.gif)

What comes out can go straight into a game: PNG with a clear background, the right size, one pixel grid, no half-clear edges, an anchor where it stands on the ground. Everything in the picture above was made by code, without an image model: with this folder and its sister `nb3-pixel-scene-craft`, which use the same kit.

`SKILL` in all commands is the folder this file lies in. **Never write into it**; work in a folder of your own.

## Which way?

| You want | Way | Read first |
| --- | --- | --- |
| a new prop, furniture, a stall | build the shape in 3D → pixels; if it stands close to the eye, let the image model paint its surface afterwards | `references/props.md` |
| a prop with a hand-painted finish; a painted sheet cut into sprites | card on magenta → image model → back to the pixel grid | `references/image-model.md` |
| a small animal, a fish, a bird, any loop of a few pictures | draw the poses in one row, or bend one drawing by whole pixels | `references/animals.md` |
| a lovable pet with a whole life: sits down, lies down, sleeps, eats, is stroked | a free design first, then the poses at true size, then letters one can mend by hand | `references/pets.md` |
| a big animal (whale, dragon) | a body with a backbone, posed while the game runs | `references/animals.md`, section 5 |

**Another skill is the right one** for a whole place with light, water and ground to walk on (`nb3-pixel-scene-craft`), for characters, and for pets that only walk and run in 8 directions (`nb3-pixel-character-craft`), and for clothes on one body (`nb3-pixel-paperdoll-craft`). If one of them is not installed, say so.

## Rules

1. **One art pixel = one picture pixel.** The finished sprite is never enlarged, shrunk, turned or smoothed.
2. **The camera is fixed:** orthographic, azimuth 45, elevation 30, 32 px = 1 metre. A person is 57 px tall. A box of `WX, WY, H` metres is `(WX+WY) x 22.6` px wide and `(WX+WY) x 11.3 + H x 27.7` px high.
3. **Outline one pixel,** dark plum, brown or dark green, never pure black. Three to four tones per material, light from the upper left.
4. **Clear or opaque, nothing between.** The colour of clear pixels is zero.
5. **Take what is there first.** A good picture the game already has, 1:1, is quicker than a new one and keeps the style together.
6. **Only your own or licensed pictures go to the image model.** Never one of another game, not even "only for the style": its shapes creep in, and it is not yours.
7. **Pictures cost money.** Say how many and what they cost (about 2.5 US cents each in 2K), and wait for a yes. The key lies in a file outside the project, is never printed and never committed.
8. **Hold it next to the best finished piece of the game at 3x** before you show it, and say yourself what is not good enough yet.
9. Checks that pass say that nothing is technically wrong. **They do not say that it looks good.**

## Set up

```bash
export SKILL=/path/to/nb3-pixel-prop-craft BLENDER=/path/to/blender PY=python3
#   macOS: BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
export PVKIT=$SKILL/kit PYTHONDONTWRITEBYTECODE=1
$PY $SKILL/scripts/preflight.py --require-bpy            # names what is missing. "passed": true means everything is here. Without Blender the painted ways still work
mkdir my_props && cd my_props
```

## Try it now: no Blender, no image model, no key

`samples/duck_sheet.png` stands in for the answer of a painter: four poses on magenta.

```bash
$PY $SKILL/scripts/prop_tool.py grid $SKILL/samples/duck_sheet.png                                                      # how many cells wide did the painter draw?
$PY $SKILL/scripts/starter_animal.py cells $SKILL/samples/duck_sheet.png frames duck --row 0 --width 200 --stand --fps 6     # four frames that close their loop: look at frames/duck.gif
$PY $SKILL/scripts/starter_animal.py bend $SKILL/samples/koi.png frames koi --head left --frames 16 --amp 3 --fps 12          # one drawing swims: frames/koi.gif
$PY $SKILL/scripts/check_sprite.py --loop frames/duck_0.png frames/duck_1.png frames/duck_2.png frames/duck_3.png --foot
```

## The shortest way for each

**A prop in 3D** (this runs as it is, about a minute; then change `build()`):
```bash
cp $SKILL/scripts/starter_prop.py book_box.py
$BLENDER -b --factory-startup --python-exit-code 1 --python book_box.py -- --out out --name book_box
$PY $SKILL/kit/pixelize.py out/book_box.npz out/book_box.png --look day --alpha
$PY $SKILL/scripts/prop_tool.py trim out/book_box.png out/book_box_final.png          # crops it, settles the colours, writes the anchor
$PY $SKILL/scripts/check_sprite.py out/book_box_final.png --metres 0.96 1.1 1.99
```

**Painted over its own shape** (ask before you spend money):
```bash
$PY $SKILL/scripts/prop_tool.py card card.png out/book_box_final.png --world "a cosy riverside village" --things "a teal wooden book box on a post, two shelves of worn coloured books, a small red-tiled roof, a brass knob, an iron lantern"
$PY $SKILL/scripts/toapis_nb3.py --out answer.png --prompt-file card.txt --refs card.png --size 16:9 --resolution 2K --env-file /outside/the/project/keys.env
$PY $SKILL/scripts/prop_tool.py sheet answer.png painted --layout card.json           # back on your pixel grid: painted/book_box_final.png
```
No key? Give `card.png` and `card.txt` to any image tool that takes a picture and a text, save the answer, go on with `sheet`.

**An animal** (one row of poses → a loop):
```bash
$PY $SKILL/scripts/starter_animal.py order gull.txt --animal "herring gull" --poses "wings high up / half up / level / half down / low / coming up again, folded at the wrist"      # the text to order it with
$PY $SKILL/scripts/starter_animal.py cells gull_sheet.png frames gull --row 0 --width 212 --pin e8962e      # --pin: the colour of the beak, where all frames are laid over each other
```

## Checks

| What | Command | Passes when |
| --- | --- | --- |
| a prop | `check_sprite.py X.png --metres WX WY H` | 0 half-clear pixels; darkest tone 24 or more; lone pixels 2 % or less; under 1 % backdrop colour on the rim; at most 48 tones (freshly painted ones have 18 to 30) |
| a loop | `check_sprite.py --loop F_0.png F_1.png … [--foot]` | the step from the last to the first picture is at most 1.6 times a usual one; the feet stay on one row |
| the sheet of a pet | `check_pet_sheet.py SHEET.png --cell 40 --loops 0-7,8-15` | no FAIL: nothing cut off, no crumbs; look at every WARN: stiff head, sliding hop, equal drawings, another outline |
| a repainted prop | `prop_tool.py sheet` or `over` print it | nothing moved; shape 0.90 or more the same (thin things such as chairs: 0.65 is fine) |

Then look yourself: once at real size, once at 3x, once in the scene. When you hand it over, say what you made, what you looked at and what you did not check.

## What goes wrong most often

| You see | Do |
| --- | --- |
| Blurred, pixels of different sizes | the image model did not draw on your grid. `prop_tool.py grid PICTURE.png` shows the strength: from 0.25 on it is a real grid, below that let `sheet` bring it down |
| A pink or green rim | the backdrop leaked in. Pink and red things go on green: `card … --key green` |
| It trembles when it moves | the frames are not laid over the same point. `--pin` takes a colour that never changes its shape (beak, nose) |
| Leaves in 3D look like noise | leaf balls smaller than .4 m do. Have plants painted |
| Thin rods or book spines vanish | along a wall one metre is only 22.6 px: 2 px need .09 m |
| It came back with another shape | write "each at the same size and in exactly the same place"; under 0.80 order again |

## Files

| Path | Holds |
| --- | --- |
| `references/` | the four guides of the table above; read the one you need |
| `scripts/` | `preflight starter_prop prop_tool check_sprite starter_animal pet_sheet pet_walk check_pet_sheet toapis_nb3` |
| `kit/` | the parts for the 3D, the pixel stage, the cutting. The same files as in `nb3-pixel-scene-craft`, so a prop made here fits into its scenes |
| `samples/` | what the commands above need, and pictures made with this skill |
| `tests/` | `python3 -m unittest discover -s SKILL/tests` |
