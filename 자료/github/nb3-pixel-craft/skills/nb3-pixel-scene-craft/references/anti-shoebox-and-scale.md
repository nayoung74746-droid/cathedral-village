# Plan a place: sizes, five rules against the box, light, intake (V6.2)

For both roads. Read it before the first wall stands: a flat box stays a flat box, however well it is painted.

Contents: 1 Sizes · 2 Five rules against the box · 3 Light · 4 Taking over somebody else's model

---

## 1. Sizes

The figure has one size in the whole game. The place grows, not the furniture. Rooms are larger inside than their house is outside; that is normal in such games.

| Size | Scene | Canvas | Figure | Split of the picture | Free way |
|---|---|---|---|---|---|
| S | one screen of street | 640 x 360 | 32 to 35 px | houses 55 %, street and plants 45 % | pavement 55 px or more |
| M | one shop inside | 640 x 360 | 33 to 36 px | floor 80 to 85 %, strip of street 15 % below | main way 55 px, side ways 36 px |
| L | large shop, hub | 960 x 540 or 1280 x 720 | 56 to 59 px | inside 85 to 90 %, several areas, two levels | main way 70 px |
| XL | street in blocks | 1280 x 720 or 1024 x 640 each | 56 to 59 px | houses, squares, bridges | pavement 60 px |

A full living scene (Road 1) is 1920 x 1080 at 32 px per metre with a figure of 57 px, that is 60 x 38 m of ground. The starter is 640 x 360 with the same figure, so it shows 20 x 13 m.

Heights that fit a 57 px figure (about 2.05 m with hair): door 1.1 to 1.25 times the figure, counter at the waist, seat at the knee (.45 m), step at most .36 m high.

---

## 2. Five rules against the box

1. **No plain rectangle.** At least one part comes forward (bay window with eight sides, porch on pillars, glass annex) and one goes back (recessed door, small court, L-shaped wing).
2. **At least three wall heights.** Inside: high back wall with a chimney breast, a half-high divider or arch in the middle, low stepped walls in front, higher at the corners and lower at the windows, never cut at one height. Outside: stepped roofs, dormers, chimneys, balconies in the middle, low garden walls and railings. No large bare roof in a corner.
3. **Two to three levels of ground.** Inside a raised part (3 to 4 wide steps, 14 to 18 px) or a sunken sitting pit. Outside a basement court with railing and entrance steps, a stepped street corner, a bridge.
4. **Depth in the wall.** Windows set back, pillars and chimney breasts that stand out, shelves let into the wall, cornices that throw a shadow.
5. **One thing at 45 degrees, or round.** Bay with eight sides, cut corner of a counter, arched window, curved planter, round bridge. One is enough to lose the look of a drawing board.

For Road 1 the kit has parts for most of this: `house`, `gable`, `hip`, `mansard` and `dormer` for stepped roofs, `openwall` for arches one sees through, `stairs` and `balustrade` for levels, `blockcliff` and `land` for terrain (`kit-parts.md`).

---

## 3. Light

- Sun from the upper left, 30 to 38 degrees high. A high sun makes short shadows and a flat picture.
- Sunlit sides warm cream; shade and shadows on the ground cool lavender to indigo, one and a half to two steps darker. No grey, no black dirt in corners.
- Weight at the bottom: bright mouldings need dark partners (deep teal, walnut, indigo slate, brick red). Then lamps really glow.

Exact lights that work stand in `living-scene.md`, section 5.

---

## 4. Taking over somebody else's model

1. Uprights are upright, the slopes are 2:1. Cut or pad to 16:9, never stretch.
2. If a room belongs to a street scene: door on the same side, same number of steps, same windows and colours, a strip of the same street below.
3. No wall, pillar or arch in front hides the main thing or narrows a way below 36 px.
4. Plain grey or dull colours: Template 1 of `mode-greybox-prompts.md` first. Good colours and shadows: go on.
5. Write down three places to look at (`checkpoints.json`, `[[x, y, w, h], …]`) before you start: an entrance, the main thing, a lamp at the edge. Look at the same three after every step (`patch_1to1.py zoom`). Whoever picks the places afterwards picks the good ones.
