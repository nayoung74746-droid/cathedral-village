# Prompts for Mode A: grey model → painted tiles (V6.2)

The texts below are kept word for word, because this wording was tested on the image model. Fill in what stands in `<...>`. For single objects and walls of a living scene `pvown.py` and `wallcard.py` write the text themselves (`living-scene.md`, section 7).

Two things belong into every text:
- **Grey ground:** `"crisp cool-neutral grey architectural limestone pavers (RGB ~178,175,170, cool-slate cast shadows, ZERO warm yellow/amber/orange drift!)"`. Never "warm honey", "golden" or "amber" for stone.
- **Empty tree pits:** brown soil in a stone rim, no tree, no bush. Trees are set in later as sprites.

Contents: 1 Colour for a grey model · 2 Pilot tile C0 · 3 All other tiles · 4 Signs of life · 5 Repair in a 16:9 window · 6 Small plants, no copies · 7 Repair of one spot 1:1 · 8 Bridge over a seam

---

## Template 1: colour for a grey model
Only when the model is plain grey or its colours are dull.
- `Image 1`: the grey model, 1344 x 756, elevation 30, azimuth 45.
- `Image 2`, from the second scene on: your own finished example tile, for the colours.

```text
Paint over Image 1 in place as a clean, vibrant storybook 2:1 isometric color blockout
(NOT pixel art yet, NOT photorealistic 3D, ZERO muddy AI grey/brown diorama colors).
Strictly preserve 100% of Image 1's orthographic camera, crop, wall heights, archways,
recesses, stairs, windows, doorways, furniture footprints, and wide walking routes at (+0, +0).

COLOR & LIGHTING DIRECTION (Grounded Morning Albedo Palette):
- Crisp neutral morning daylight casting clean, cool-slate diagonal cast shadows
  (ZERO dirty black shadows, ZERO heavy 3D ambient occlusion, ZERO baked sunset orange tint).
- Grounded dark anchors so buildings and props pop: <e.g., deep heritage teal-jade
  timber/wainscoting, warm terracotta-sienna brick, deep walnut wood, deep charcoal-slate
  cast iron, buttercream limestone moldings/pilasters, crisp brass accents>.
- Walkable sidewalks, plazas, and stone bridges: clean COOL-NEUTRAL GREY architectural
  limestone pavers (ZERO warm yellow/honey/amber tint — leave sunset light to the engine!).
- Keep circular stone street-tree pits 100% EMPTY brown soil (ZERO painted trees).
- Do NOT add extra clutter or small storytelling props yet.
- ZERO people, ZERO cars (unless in greybox), ZERO UI, ZERO readable text or lettering anywhere.
Output aspect ratio 16:9.
```

---

## Template 2: the pilot tile C0
- `Image 1`: `work_domino/C0/guide_1344x756.png`, a part of the picture with five or more materials.
- `Image 2`, the example of the finish:
  - first scene of a world: a piece of your **own or licensed** hand-drawn pixel art, 256 x 144 enlarged 5.25 times with hard pixels. Never a picture from another game: that is somebody else's work, and its shapes creep in. Without one, leave `Image 2` out and cut the sentences that name it.
  - later scenes and rooms: your own finished tile, for buildings and roofs, or your own piece of grey ground, for streets, squares and bridges.

```text
Transform Image 1 into an ultra-crisp, hand-pixeled 2:1 isometric 32-bit RPG pixel-art master
style swatch on an EXACT 256x144 logical pixel grid (chunky 5x5 square nearest-neighbor
pixel blocks across 1344x756), STRICTLY matching the exact pixel block size, unified
1-pixel dark charcoal-plum structural outlines (#241d22 / #2a1b24), flat 3-4 shade color
clusters, and material brushwork of Image 2 — while keeping 100% of Image 1's original
architecture, layout, and colors at (+0, +0).

STRICT ANTI-AI & HAND-PIXELED STUDIO CRAFT RULES:
1. ZERO SHIFT ON HARD SURFACES & EMPTY TREE PITS:
   - Lock (+0, +0) geometry on all walls, arches, stairs, counters, doors, windows, and pots:
     <List exact architectural landmarks, furniture, doors, windows, and exterior continuity cues>
   - Keep circular stone tree pits 100% EMPTY (clean brown soil inside carved stone ring —
     do NOT paint any tree, trunk, or bush inside empty tree pits!).
   - Keep small window boxes, hanging vines, and rooftop planters airy and delicate with crisp
     #19321f dark-forest pixel outlines and 3-4 flat emerald leaf clusters.
2. TRUE HAND-PIXELED 32-BIT STUDIO CRAFT (MATCHING IMAGE 2):
   - Unified 1px Dark Structural Ink (#241d22): give EVERY architectural edge, roof tile course,
     brick arch, pillar, counter rim, hanging lamp, vehicle, bench, stall, and pot a crisp,
     consistent 1px dark structural outline so the scene harmonizes seamlessly with 1:1 outlined
     RPG character sprites!
   - COOL-NEUTRAL GREY ARCHITECTURAL LIMESTONE GROUND: render walkable sidewalks, plazas, and
     stone steps in crisp cool-neutral grey limestone pavers (RGB ~178,175,170 in sunlight,
     cool-slate shadows, subtle low-contrast mortar seams with NO harsh black borders on flat
     pavers — STRICTLY ZERO warm honey, golden, yellow, or amber tint!).
   - Hard 3-4 Tone Pixel Clusters (ZERO smooth 24-bit gradients or painterly airbrush!):
     shade brass lamps, wood, brick, and stone in 3-4 crisp stepped color clusters; use crisp
     1px diagonal pale-cream glass highlights instead of foggy haze.
   - ONE STRICT 256x144 LOGICAL GRID: bold square 5x5 pixel blocks, zero anti-aliasing,
     zero blur, zero pure #000000 black, zero AI plastic sheen.
- ZERO people, ZERO readable text or UI. Output aspect ratio 16:9.
```

---

## Template 3: all other tiles (T1 and up)
- `Image 1`: `work_domino/<TILE>/guide_1344x756.png`: finished pixels where tiles overlap, the model everywhere else.
- `Image 2`: your finished tile (rows with buildings) or your piece of grey ground (street, square, bridge, water).
- `Image 3`, if wanted: a sheet with one important thing, such as a car, a boat or a stall.

```text
Re-pixelize Image 1 (Hybrid Domino Guide) into razor-sharp, hand-pixeled 2:1 isometric
32-bit RPG pixel art on an EXACT 256x144 logical pixel grid (chunky 5x5 square nearest-neighbor
pixel blocks across 1344x756), matching the EXACT pixel block size, unified 1px dark
charcoal-plum structural outlines (#241d22), flat 3-4 shade pixel clusters, and lighting craft
of Image 2.

STRICT DOMINO ANCHOR, ZERO-SHIFT & ANTI-DRIFT RULES:
1. ZERO SHIFT / ZERO ZOOM / (+0, +0) LOCK: The <describe exact anchor band: e.g.
   "left 192px border" or "top 48px AND left 51px L-anchor"> of Image 1 is ALREADY finished
   5.25x pixel art — PRESERVE its exact pixels, alignment, and cool-grey ground/wall palette
   seamlessly so there is ZERO seam when composited back at (+0, +0).
2. ANTI-CHROMATIC-DRIFT GROUND LOCK: Match the EXACT cool-neutral grey architectural limestone
   paver tone of the locked border (RGB ~178,175,170 sunlit, cool-slate cast shadows, R-B <= 15).
   STRICTLY ZERO warm honey, golden, yellow, or amber drift across tiles!
3. ULTRA-CRISP 5.25x HAND-PIXELED DETAILS TO FORGE in the unfinished zone:
   - <Bulleted list of every architectural surface, shopfront, vehicle, stall, bridge arch,
     water ripple, and cast shadow in the unfinished region>
   - Keep circular stone street-tree pits 100% EMPTY brown soil (ZERO painted trees!).
   - Keep rooftop planters low-profile with delicate herbs/flowers (ZERO tall low-poly blobs!).
   - ZERO people, ZERO readable text/UI, ZERO blur, ZERO pure #000000 black.
Output aspect ratio 16:9.
```

---

## Template 4: signs that somebody was just here
- `Image 1` only: 256 x 144 cut from the finished master, enlarged to 1344 x 756 with hard pixels.

```text
Keep the existing hand-pixeled 2:1 isometric scene 100% intact at (+0, +0) on the exact
same 256x144 logical pixel grid (chunky 5x5 square pixel blocks). Add ONLY a few subtle,
connected signs of an activity that just took place here, chosen naturally from the
location's purpose: <e.g., steaming ceramic latte cup and croissant on a saucer, folded
notebook, canvas tote leaning on a chair leg, 2-3 fallen flower petals>. Use existing
surfaces and leave all walking routes clear. Preserve 100% of the architecture, furniture,
camera, pixel scale, 1px structural outlines, cool-grey ground albedo, and palette unchanged.
Strictly ZERO people, ZERO new signs, ZERO readable text or logos. Output aspect ratio 16:9.
```

---

## Template 5: repair in a 16:9 window
- `Image 1`: 256 x 144 around the fault, enlarged to 1344 x 756, with some fixed edges in sight.
- `Image 2`: your example tile, or the same kind of thing cut from another place of the same picture.

```text
Edit ONLY <exact target element, e.g., "the glass lantern head of the right-edge
cast-iron streetlamp"> in Image 1 so that it matches the exact <desired fix / sibling
asset craft in Image 2> on the same strict 256x144 logical pixel grid. STRICT (+0, +0)
ZERO-SHIFT LOCK: keep 100% of the rest of Image 1 (surrounding walls, cool-grey paving,
shadows, camera, pixel grid, and palette) completely identical and untouched. ZERO people,
ZERO text, ZERO blur. Output aspect ratio 16:9.
```

---

## Template 6: small plants and tables that look copied
- `Image 1` only: 256 x 144 cut from the finished master, enlarged to 1344 x 756.

```text
Perform a surgical pixel-art upgrade on Image 1 on the EXACT same 256x144 logical pixel grid
(chunky 5x5 square pixel blocks, unified 1px dark structural outlines #241d22, hard 3-4
tone pixel clusters — ZERO smooth 3D gradients, ZERO blur). Keep ALL walls, chairs, table
rims, iron pedestals, pots/planter bases, and cool-grey paving locked pixel-for-pixel at (+0, +0).

1. REFINE SMALL ORGANIC FOLIAGE: Keep pot/planter rims locked at (+0, +0), and refine stiff
   window boxes, rooftop herb pots, or climbing vines into airy, asymmetric hand-pixeled leaf
   clusters with #19321f outlines. (Leave empty street-tree pits 100% EMPTY!).
2. BREAK CLONED TABLETOPS / PROPS: Eliminate repetitive identical tabletops by varying each
   surface naturally (e.g., linen cloth + open book & pastry; espresso cup + small flower bud).

STRICT (+0, +0) LOCK on all surrounding architecture and untouched props. ZERO people, ZERO
readable text or UI. Output aspect ratio 16:9.
```

---

## Template 7: repair of one spot, format 1:1
For a clumsy sign, a doorway, half windows in an alley, pots that float on a wall. No tile is opened, the master is not sent again.
- `Image 1` only: `guide.png` of `patch_1to1.py guide` (200 x 200, five times enlarged).
- Order the format **1:1**. `patch_1to1.py apply` brings it back, checks shift 0,0 and outer difference below 2.0, and sets in only the inner rectangle.

```text
Perform a 1:1 surgical pixel-art edit on the provided reference image (aspect ratio 1:1,
crisp 32-bit hand-pixeled 2:1 isometric pixel art, exact 5x5 pixel block alignment,
ZERO blur, ZERO drift).

STRICT LOCK RULE (DO NOT MODIFY!):
Keep ALL outer framing elements 100% PIXEL-FOR-PIXEL IDENTICAL in position, scale,
outline, and color: <list every surrounding building edge, foreground streetlamp,
roof ridge, balcony, and cool-grey stone ground border>.

EXACT SURGICAL FIX (ONLY inside the central target region):
- <Describe exact removal/replacement, e.g., "Remove the awkward floating terracotta pots
  perched on the thin cream wall molding and replace them with natural climbing emerald-green
  ivy and dusty-pink rose vines trailing gracefully across the terracotta wall and over the
  clean stone ledge — ZERO flowerpots.">

STYLE & QUALITY LOCK:
- Match the exact 32-bit pixel-art aesthetic of Image 1: crisp 1px dark outlines (#241d22
  on architecture, #19321f on foliage), tight 3-4 shade flat color clusters, ZERO painterly
  airbrush, ZERO blur, ZERO pure #000000, exact 5x5 nearest-neighbor pixel block fidelity.
Output aspect ratio 1:1.
```

---

## Template 8: bridge over a seam
For a seam, the edge of a repaired tile, or a new thing that stands where four tiles meet.
- `Image 1`: `bridge/guide_1344x756.png` of `domino_v52.py bridge-guide`: the outer ring is the master, the middle is the model.
- `Image 2`: your piece of grey ground, or your example tile.

```text
Seamlessly bridge ONLY the central greybox patch region of Image 1 into crisp 2:1 isometric
32-bit pixel art on the EXACT 256x144 logical pixel grid (5x5 pixel blocks across 1344x756),
matching Image 2 and the locked surrounding pixel-art border of Image 1 with ZERO visible seam.

STRICT ANCHOR & SEAM-BRIDGE RULES:
1. OUTER FRAME LOCK (+0, +0): Every pixel outside the central patch rectangle is ALREADY
   final pixel art — keep it 100% IDENTICAL (shift=(+0,+0), anchor_MAE < 2.5).
2. SEAMLESS INTERIOR FORGE: Turn ONLY the central 3D patch into matching crisp cool-neutral
   grey limestone pavers / asphalt / curb / <exact new prop, e.g., standalone dark-iron bus
   stop signpost with circular teal medallion and cream timetable plaque>, matching the exact
   1px #241d22 outlines, brick mortar pitch, cast-shadow color, and cool-grey tone of the
   surrounding border (ZERO warm/amber drift, ZERO old prop remnants!).
- ZERO people, ZERO blur, ZERO pure #000000. Output aspect ratio 16:9.
```
