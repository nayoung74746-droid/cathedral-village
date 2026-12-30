# Prompts for Mode B: a flat picture becomes another world (V6.2)

The texts are kept word for word; fill in `<...>`. Both input pictures have to be your own or licensed. Turning another game's screen into "your" world is not what this is for.

## 1. Outdoor scene: the new shell
- `Image 1`: the layout, 640 x 360, enlarged to 1344 x 756 with hard pixels.
- `Image 2`: a finished picture of the world it shall become (1920 x 1080 or 1344 x 756).

```text
Transform Image 1 (a 2:1 isometric 640x360 pixel-art scene) into a 100% AUTHENTIC
<TARGET WORLDVIEW & SCENE NAME>, completely removing ALL source-culture cliches
(ZERO <list every source element to purge>, ZERO humans/NPCs/animals, ZERO weather
overlays/UI) and matching the EXACT palette, roofs, stonework, ground foliage,
and 640x360 hand-pixeled studio craft of Image 2.

STRICT SPATIAL LAYOUT (preserve Image 1's exact 2:1 isometric camera angle &
walkable path flow) WITH 100% <TARGET WORLDVIEW> REDESIGN:
1. REMOVE ALL CHARACTERS COMPLETELY.
2. OVERALL GROUND & WATER PALETTE LOCKED TO IMAGE 2.
3. ZONE-BY-ZONE REPLACEMENT:
   - <Main Architecture>: <exact authentic replacement>
   - <Boundaries / Fences / Paving>: <exact authentic replacement>
   - <Hero Props & Flora>: <exact authentic replacement>
   - <Surrounding Woods / Water>: <exact authentic replacement>

STYLE LOCK:
- Authentic 640x360 hand-pixeled 2:1 isometric craft (crisp 1px dark structural
  outlines, clean 3-4 tone flat pixel shading, zero painterly blur, zero UI/text/borders).
- Output at 16:9.
```

## 2. Room: empty first
So that the painted light on the floor stays as it is. Never wipe furniture away with a script: it destroys the floor.
```text
Convert Image 1 into an EMPTY <TARGET WORLDVIEW> cutaway architectural interior shell
matching Image 2's palette, timber walls, wainscoting, and exterior roofs. REMOVE 100%
OF FURNITURE, RUGS, PROPS, AND CHARACTERS from the interior rooms, leaving the bare
sunlit/shaded floorboards (including diagonal sunbeams and wall cast shadows) completely
clean, flat, and intact. Preserve exact 2:1 isometric wall geometry, arches, and
floorboard perspective at (+0, +0).
```

## 3. Every tile
- `Image 1`: the guide of `domino_tile_tools.py hybrid-guide`: finished strips as hard squares, the rest of the shell smooth.
- `Image 2`: a finished piece, 256 x 144 enlarged to 1344 x 756, with the main material of this tile (roofs, stone, water, trees or furniture).

```text
Re-pixelize Image 1 into razor-sharp, hand-pixeled 2:1 isometric pixel art on an EXACT
256x144 logical pixel grid (5.25x nearest-neighbor scale), matching the EXACT pixel block
size, crisp 1px dark structural outlines, and material craft of Image 2.

STRICT DOMINO ANCHOR & ZERO-SHIFT RULES:
1. ZERO SHIFT / ZERO ZOOM / (+0, +0) LOCK: The <describe finished overlap band:
   e.g. "top 25% AND rightmost 28%"> of Image 1 is ALREADY finished 5.25x pixel art —
   PRESERVE its exact pixels, alignment, and ground/stone/water palette seamlessly so
   there is ZERO seam when composited back at (+0, +0).
2. ULTRA-CRISP 5.25x DETAILS TO FORGE:
   - <Bulleted list of every architectural element, prop, texture, and plant>
   - Keep ground/grass/stone/water hues 100% consistent across tile borders (ZERO
     color shift or horizontal seam!).
   - ZERO characters, ZERO text/UI, ZERO painterly blur.
```

## 4. Furnish an empty room
- Keep already finished furniture of the neighbour tile inside the overlap: it holds style and scale.
- Ask for the new furniture straight at 5.25, standing on the floor that is there, with a true 2:1 footprint and one to two pixels of contact shadow. Walls and open floor stay untouched.

## 5. Only the ground differs between two tiles
No new painting needed.
- Never correct a rectangle around a thing: it leaves a square of another colour.
- Fill from a ground pixel you are sure of, in four directions, stop at the dark outline of things (`(r+g+b)//3 < 58`) and at any other hue.
- Count: 0 pixels of things may change. Then look at 300 %.
