# Mode C in full: exchange furniture in a finished flat picture without touching the rest (V6.2)

For a flat master that is accepted. The base file never changes; every new thing becomes a layer with hard edges. This is the way for **flat pictures**. In a living scene (Road 1) a new object is painted alone and stood into the 3D instead, see `living-scene.md`, section 7.

Contents: 1 Size of the canvas · 2 Why the guide must have hard pixels · 3 The four steps · 4 Six checks · 5 What does not work

---

## 1. Size of the canvas

32 px per metre; a person of 1.8 m is about 58 px tall in a 64 x 64 cell. Do not carry half a picture of empty sea along: it costs tiles. Take the smallest canvas that holds the place and let the engine draw the sea around it.

| Scene | Canvas | Tiles | In the game |
| :--- | :--- | :---: | :--- |
| one small screen | 640 x 360 | 9 | 1 x, figures 32 to 36 px |
| shop or room, 58 px figures | 960 x 540 | 12 to 16 | camera 1 to 1.5 x; best value for money |
| large meeting place | 1280 x 720 to 1440 x 900 | 18 to 28 | building and a narrow strip of pavement |
| street | blocks of 1280 x 720 or 1024 x 640 | 16 to 24 each | joined blocks, all at 32 px per metre |

---

## 2. Why the guide must have hard pixels

A smooth guide and words like marble veins, wire or grating tempt the model to draw lines of half a pixel. Shrunk to our grid they turn into milky fog (spread inside a 5 x 5 block above 22).

1. **Shrink first, then enlarge.** Put the 3D view of the new thing into the 256 x 144 crop, then enlarge the whole crop with hard pixels to 1344 x 756. Add a finished piece of the same scale and material as second picture.
2. **Outline things, not floors.** Paving, boards and rugs stay soft and without a line. Every thing in front of them has a closed one-pixel outline (`#2b171b`, `#2a1b24`) and three to four flat tones.
3. **Clear glass.** One-pixel edges, no white haze. Few, bold things in a display case (4 to 6 px each), not many dots.
4. **Wide boards instead of thin slats.** One-pixel slats melt into brown when shrunk.

---

## 3. The four steps

Do not crop a prop to a blank magenta background and repaint it alone **when the result goes back into a flat picture**: light, angle and shadow no longer fit, it moves by 2 to 5 px and looks like a sticker. Paint it where it stands, then take it out.

### A. Prepare
- New scene: paint the empty room (floors, rugs, walls, railings, paving, lawn) and the furniture separately from the start, also trees and bushes. Then nothing ever has to be wiped away, and no tile edge cuts a crown.
- Large smooth ground outdoors: soften the brightness over 8 to 16 px at a tile edge, or lay the seam along the cheapest path. Keep tufts, flowers and houses sharp.
- Existing map: freeze it, write down its SHA-256, and compare it after every run. Work on a copy (`working_master.png`).

### B. Paint in place
1. Cut 256 x 144 around one or two pieces of furniture, with floor, wall and finished neighbours in sight.
2. Set in the 3D view of the new piece at 32 px per metre, enlarge with hard pixels, order (Template 3 or 5), bring back to 256 x 144. `domino_v52.py commit` and `patch_1to1.py apply` do the shrinking.
3. Check shift 0,0 on the untouched part, correct a small difference of brightness (the remaining error is usually 1.3 to 5.2), no pixel darker than 14.

### C. Take it out in three passes
1. **Shape.** Give every piece of furniture to one tile, with 6 to 8 px of air around its 3D shape, so that no chair back is cut by a tile edge. Take only what lies inside the closed dark outline, no floor.
2. **Shadow.** Never paste a grey patch of floor. Take the shadow as a factor of brightness and multiply it onto the untouched floor of the master. Where the old, wider piece looks out behind the new one, rebuild those few pixels from the repeating pattern next to them.
3. **What stands in front.** Paint the piece completely behind a railing or a branch, then lay the railing on top as a layer of its own.

### D. Write back only its own pixels
- Write with the mask of the piece (`[rep_m]`), never the whole 256 x 144 rectangle: it reaches into finished neighbours.
- Export every zone as a tight RGBA picture, alpha only 0 or 255, listed in `manifest.json`:
  ```json
  [ { "id": "layer_bar", "file": "layers/layer_bar.png", "x": 918, "y": 630, "w": 253, "h": 168 } ]
  ```
- Test: all layers over the untouched master must give `working_master.png` exactly, error 0.000000, and the SHA-256 of the master is still the same.

---

## 4. Six checks before you say it is done

1. Shift 0,0, small brightness error, nothing darker than 14.
2. Sharp at 500 %: spread inside a 5 x 5 block below 18, `p92_edge` at least 82 (good work has 94 to 119).
3. No bleached floor, no grey patch on a rug, no chair cut in half, no wedge along a railing.
4. Master unchanged, layers add up exactly, no half-clear pixel.
5. Seen in the running game at the zoom people play with, no errors in the console.
6. A real figure stands next to it and sits on it: cushion height, size and outline fit.

---

## 5. What does not work

1. Crops of 512 x 288 and stretching a chair with a smoothing filter: coarse and smeared. Correct the size in 3D, paint at 256 x 144.
2. Wiping furniture off a painted floor with a script and pasting stickers on it: the floor is destroyed.
3. Sending the whole master through the model again and again: every pass is softer and moves something.
4. Resetting a whole tile to repair one thing: overwrites the neighbour.
