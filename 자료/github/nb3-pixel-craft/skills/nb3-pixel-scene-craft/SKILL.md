---
name: nb3-pixel-scene-craft
description: >-
  Makes whole 2:1 isometric pixel-art places for a game. Road 1, living scene: a 3D model built in
  code becomes a finished place with morning, sunset and night really relit, moving water, smoke,
  birds and lamps, plants in the wind, ground to walk on, things to walk behind, seats. Road 2, painted
  master: Nano Banana 3 paints one flat picture in overlapping tiles over a greybox (Blender, Three.js,
  SketchUp) or a flat layout, and repairs or exchanges single things in a finished map. Use it whenever
  somebody wants a new scene, map, street, room, harbour or level background, wants an existing one to
  come alive, get other times of day, become walkable or lose seams and blur, or has a grey model that
  shall become pixel art, even if they only say "make me a new place".
  新场景、像素场景、地图、灰模转像素、早中晚灯光、让场景动起来、可行走地面、修接缝。
  Not for a single prop, plant or animal, nor for a character.
license: Pictures CC0-1.0, code and text MIT. See LICENSE.
compatibility: Road 1 needs Blender 5.2 and Python 3.12 with numpy, scipy, numba and Pillow; Node 22 and Chrome for tests and films. Road 2 needs Python and an image model that takes pictures (Nano Banana 3).
---

# Pixel scenes (`nb3-pixel-scene-craft`, V7.0)

![Heron Mill, the scene this skill starts you with, in all three lights](samples/heron_mill_day.gif)

This is **Heron Mill**, the starter: built, lit, moved and made walkable by the code in this folder, without one picture from an image model. You run it once, then you change it into your own place.

`SKILL` in all commands is the folder this file lies in. **Never write into it.** Every project gets a folder of its own.

## Which road

| | **Road 1: living scene** (new) | **Road 2: painted master** (V6.2, complete) |
| --- | --- | --- |
| Result | three times of day, movement, walkable, depth for every pixel | one flat picture in one light |
| Made by | 3D in code, rendered with one sample per game pixel; finished sprites stood into it | the image model, tile by tile (Domino Reforge), over a grey model or a flat layout |
| Take it for | every place people play in | one room or key picture; there is no 3D; one thing in a finished picture has to change |
| Cost | computer time. Paid pictures only for objects of your own, if you want any (2 to 3 US cents each) | 9 pictures for 640 x 360, 42 for 1280 x 720, plus repairs |
| Read | `references/living-scene.md` | `references/painted-master.md` |

When nobody said which: Road 1. Do not mix them in one picture. A painted tile has one light baked in, and every repaint moves something.

**Another skill is the right one** for
- a single prop, plant or small animal: `nb3-pixel-prop-craft`
- characters and pets that walk in 8 directions: `nb3-pixel-character-craft`
- one body with clothes that can be changed: `nb3-pixel-paperdoll-craft`
- water, light and depth drawn by a game engine over a flat map: `pixel-water-and-25d-layers`

If one of them is not installed, say so and go on with what is described here.

## Rules for both roads

1. **The 3D decides place, size and light.** The image model copies every mistake of the model. Look at the bare 3D at 200 % before you paint or render large.
2. **Break the box.** No plain rectangle, three wall heights, two or three levels of ground, one round or 45 degree thing. A flat box stays flat, however well it is painted. → `references/anti-shoebox-and-scale.md`
3. **Camera:** orthographic, azimuth 45, elevation 30.0 (not 35.264), 32 px per metre. A figure is 57 px tall.
4. **One art pixel = one picture pixel.** No smooth scaling, no turning, no half steps, no second pixel size in one picture.
5. **Outlines** are one pixel and dark plum, brown or dark green, never pure black. Three to four flat tones per material.
6. **Only own or licensed pictures go to the image model**, never one of another game, not even "only for the style". Its shapes creep in, and it is not yours.
7. **Pictures cost money.** Say how many and what they cost, and wait for a yes. One order at a time, one retry after 15 seconds on error 503, none on 429. The key stays in a file outside of the project and is never printed.
8. **No people, no interface, no readable text** in the picture of a place.
9. **Compare at 3x with a finished piece** of the same game before you show anything, and say yourself what is weak.

## Road 1 in short

```bash
export SKILL=/path/to/nb3-pixel-scene-craft BLENDER=/path/to/blender PY=python3      # Blender 5.2; Python 3.12 with numpy scipy numba Pillow
#   macOS: BLENDER=/Applications/Blender.app/Contents/MacOS/Blender
$PY $SKILL/scripts/new_project.py my_town                                             # my_town/_kit, my_town/1_heron_mill, my_town/live
cd my_town/1_heron_mill && ./make.sh                                                  # about ten minutes on two busy cores: three renders, pixels, movement, walk map
$PY $SKILL/scripts/check_scene.py ../live/1_heron_mill --runs work/run                # ends with "all good"
$PY -m http.server 8123 -d ../live                                                    # http://127.0.0.1:8123/?scene=1_heron_mill&walk=1
```

1. **Run the starter unchanged.** Then `new_project.py my_town --scene 2_tea_garden --name "Tea Garden"` gives a second copy: replace one part after the other.
2. **Plan:** one main thing, a story that has just happened or is about to, three to five heights, ways for people, a light edge at the water. → `living-scene.md` 4
3. **Build** in `build_scene.py` with the parts of the kit. → `kit-parts.md`
4. **Place** finished things in `place.py`: 30 come with the kit (lamps, benches, crates, trees, a stall). They take the light of every mood from the 3D.
5. **Objects of your own**, if you want them painted: `./make.sh solo:stall=Stall`, then `_kit/pvown.py card`, one order to the image model, `_kit/pvown.py back`. They come back to the same pixels. Cliffs, masonry and house fronts the same way in pieces: `_kit/wallcard.py`. → `living-scene.md` 7
6. **Light:** morning, sunset and night are three real renders. Between them only the light changes. → `living-scene.md` 5
7. **Movement** in `live.py`: one clock, closed loops, whole pixels, depth order. → `movement.md`
8. **Ground:** `walk.py` and `./make.sh walk`. Look at `?walk=all`: somebody on every seat, at every place. → `walkable.md`
9. **Final** with `SPP=160`, then the checks below.

A full scene is 1920 x 1080: about 1000 lines of 3D, 200 placed things, 400 moving parts and up to 10 MB. Do one light completely and have it looked at before you do the others.

## Road 2 in short

Start with 640 x 360 (nine tiles), paint one pilot tile, show it at 300 %, go on after a yes. One of three modes, never mixed:

- **A, from a grey model:** maps with `maps_from_passes.py` (or `threejs_7pass_template.html` without Blender), then `domino_v52.py init`, `atomic_domino.py guide` and `commit --max-shift 3` for every tile, `domino_v52.py restitch --margin 12`, `audit_map_completeness.py` until `overall_pass: true`, repair with `bridge-guide` and `patch_1to1.py`, `lock-master`.
- **B, from a flat layout:** nine tiles from right to left with `domino_tile_tools.py`.
- **C, change one thing in a finished picture:** the master stays as it is; furniture becomes layers (`asset_extractor_v2.py`), a small fault is one 200 x 200 patch (`patch_1to1.py`).

Ground stays neutral grey (R − B at most 18), trees are left out of the model and set in as sprites, every tile is painted 5.25 times enlarged (256 x 144 → 1344 x 756). The why, all commands and the prompts are in `painted-master.md` and the files it names.

**Ordering pictures**, both roads: an image tool of your own agent that takes pictures (Antigravity's answers in 1344 x 756 by itself), or `scripts/toapis_nb3.py` with a ToAPIs key, or by hand through a web page. Files that come back as JPEG: `--extract median` with `atomic_domino.py commit`.

## Checks before you show it

| Road 1 | Road 2 |
| --- | --- |
| `check_scene.py`: same thing at every pixel in every light, no black, sheets, weight, walk map | `audit_map_completeness.py`: seams, colour of the ground, missing or left-over things |
| `_kit/tools/film.mjs`: a photo of every light, one with `--crowd` | crossings of the tiles at 300 %, three places chosen beforehand |
| last to first picture of every loop, one whole round of what travels | shift 0,0 for every tile, a real figure at a door and on a seat |

Then look yourself, region by region, at 3x.

## Files

| Read | When |
| --- | --- |
| `references/living-scene.md` | Road 1 from start to end: files, steps, plan, light, own objects, checks, mistakes |
| `references/kit-parts.md` | while building and placing: parts, colours, the 30 finished things |
| `references/movement.md` | before anything moves: water, wind, smoke, lamps, animals, film |
| `references/walkable.md` | walking, sitting, standing behind things, light on people, use in a game |
| `references/painted-master.md` | Road 2: rules, modes A, B, C with commands, what is new since V6.2 |
| `references/v62-studio-production-gates.md` | Road 2: ladder of sizes, tools, audit, several zones; section 3 for both roads |
| `references/mode-greybox-prompts.md`, `mode-pure2d-prompts.md` | the prompts of Road 2, word for word |
| `references/lossless-525x-reforge-and-extract.md` | Mode C: exchange furniture without touching the rest |
| `references/anti-shoebox-and-scale.md`, `blender-greybox-handoff.md` | before modelling, both roads |

| Folder | Holds |
| --- | --- |
| `kit/` | the scene kit, copied into every project as `_kit`: parts, pixel stage, water, library of 30 things, the page |
| `starter_scene/` | Heron Mill, the small finished scene |
| `scripts/` | `new_project check_scene` (Road 1) · `maps_from_passes domino_v52 atomic_domino domino_tile_tools audit_map_completeness patch_1to1 asset_extractor_v2 qa_scene_audit water_25d_utils threejs_7pass_template` (Road 2) · `toapis_nb3` (orders pictures, both) |
| `tests/` | `python3 -m unittest discover -s SKILL/tests` for the tile tools |
| `samples/` | pictures made with this skill |

## Known limits

- Three lights are proven outdoors. For an indoor scene at sunset and night plan time for trying.
- At most two walkable floors above each other.
- Big animals (whale, dragon) are described as a method (`movement.md` 9). There is no generator for one.
