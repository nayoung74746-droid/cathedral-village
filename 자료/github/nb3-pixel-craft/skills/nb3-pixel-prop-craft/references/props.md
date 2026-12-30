# A new prop: from 3D to a pixel picture in the game

Contents: 1 Choose where it comes from · 2 Do it once as it is · 3 Sizes · 4 Building in 3D · 5 Light · 6 What a good prop looks like · 7 Plants · 8 Turned, switched, moving · 9 Changing an old prop · 10 Into the game · 11 Common mistakes

---

## 1. Choose where it comes from

In this order. If an earlier one will do, leave the later ones:

1. **A finished piece the game already has**, 1:1.
2. **A piece cut out of your own painted art**, 1:1.
3. **Shape in 3D, surface painted by the image model** (`image-model.md`). Everything close to the eye goes this way. The 3D decides form, size and place, the image model gives the material.
4. **3D only.** Things far away, mostly hidden, or simply built.
5. **Pixel by pixel by hand.** Only very small things, under 20 px.

Pictures straight from the 3D are clean and exact, but a little flat. The richness of a good hand-painted prop does not come out of 3D alone; that was tried.

---

## 2. Do it once as it is

Run it unchanged, then change it. Set the variables as in SKILL.md, "Set up".

```bash
cp $SKILL/scripts/starter_prop.py book_box.py
$BLENDER -b --factory-startup --python-exit-code 1 --python book_box.py -- --out out --name book_box
#   prints ANCHOR 72.0 110.33 = the point of the picture where the middle of its foot stands
$PY $SKILL/kit/pixelize.py out/book_box.npz out/book_box.png --look day --alpha
$PY $SKILL/scripts/prop_tool.py trim out/book_box.png out/book_box_final.png
$PY $SKILL/scripts/check_sprite.py out/book_box_final.png --metres 0.96 1.1 1.99
```

You get `book_box_final.png` (50 x 70, about 32 tones) and `book_box_final.json` (width, height, anchor `ax ay`).

For a prop of your own change three places only:

1. `build(P)`: the form. The origin `(0, 0, 0)` is the middle of its foot.
2. `.95` in `View(W, H, 0, 0, .95)`: the height in the middle of the picture. Write half the height of the prop.
3. `--size WIDTH HEIGHT`: the size of the picture. Width = `(WX+WY) x 23 + 20`, height = `(WX+WY) x 11.5 + H x 28 + 20`. If the prop touches the edge, it is too small.

For sunset and night run it again: `--mood sunset` with `--look sunset`, `--mood night` with `--look night`.

---

## 3. Sizes

A person is 2.05 m (57 px). Usual sizes in metres:

| Thing | Size | Thing | Size |
| --- | --- | --- | --- |
| door | 1.05 wide, 2.35 high | table | .75 high, a small round one with radius .42 |
| window | .95 x 1.6, sill .85 above the floor | chair seat | .47 high, .4 x .4, back up to .92 |
| bench | 1.7 long, seat .47 high | street lamp | 4.35 high |
| stall | 2.4 x 1.1, 2.35 high | crate | .6 x .6, .42 high |
| railing | .95 high | barrel | radius .3, .8 high |

On the picture 1 metre upwards is 27.7 px; 1 metre along a wall is 22.6 px sideways and 11.3 px up or down.

- Upright rods at least .045 m (1 px), lines along a wall at least .09 m (2 px). Anything thinner vanishes or flickers.
- The same goes for book spines, gaps between drawers and grids: .09 to .13 m wide if they shall be read.

---

## 4. Building in 3D

One sees the left faces (normal −Y, called S) and the right faces (normal +X, called E). Doors, signs and openings go there. The back needs nothing.

```python
b = MB('Book_box', 'Prop')                                  # one prop, one name
b.box(x0, y0, z0, x1, y1, z1, P['wood'], top=P['wood_lt'])  # box
b.cyl(cx, cy, z0, z1, r, P['stone'], n=20)                  # cylinder
b.lathe(cx, cy, [(r, z), (r, z)], P['terra'])               # pots, jars
b.tube([(x, y, z), (x, y, z)], .035, P['iron'])             # rods, handles
b.ball((x, y, z), .035, P['brass'])                         # knobs
pp.gable(b, P, x0, y0, x1, y1, z, .30, 'x', 'tile_red', 'teal', over=.09, ridge=False)   # a small roof
b.done()                                                    # without this line nothing appears
```

- **Every call is one part with its own outline.** Put several boxes between `b.begin()` and `b.end()` to give them one outline together.
- Parts from `pvparts.py` (`gable window shop awning stall bench` …) take the **name** of a colour, `'tile_red'`; methods of `MB` take the **material**, `P['tile_red']`. The other way round gives a `KeyError`.
- Names of colours: `stone stone_lt stone_dk wood wood_dk wood_lt iron brass teal teal_dk navy cream red green white terra copper slate tile_red tile_brown st_ochre st_cream st_pink st_rose st_blue brick_red glass_dk glass_lit lampglass bulb leaf leaf_dk leaf_lt soil`. Your own: `P['mint'] = flat('paint_mint', '#8fc7b0')`.
- Bricks, tiles, planks and paving are not modelled. `pixelize.py` draws them on the pixel grid when the material is `brick_red`, `tile_red`, `slate`, `pave`; planks: `planks('board', '#a8713f', '#8a5532', '#5d3a28', w=.2, L=2.4)`.
- We look down: eaves that stand out .10 m hide .06 m of the wall below.
- The ridge of `gable(ridge=True)` is .11 m thick: always `ridge=False` for small things.
- Before anything random write `pp.reseed(3)`, so that every run gives the same.
- About 50 ready parts: `grep -n "^def " $SKILL/kit/pvparts.py` shows what they take; most say in the next line what they do.

---

## 5. Light

The three lights are the ones of `nb3-pixel-scene-craft` (`light()` in `starter_prop.py`), so a prop does not look foreign in a scene.

| Light | Where it comes from | Colour |
| --- | --- | --- |
| morning | upper left, sun 5.0 | `#ffe6b4`, shadows lean to blue and violet |
| sunset | low, from the front right, sun 4.5 | `#ffb565`, violet shadows |
| night | upper left, moon .95 | `#a9c0ff`, and warm lamps |

- At night the glass of a lamp is `P['lampglass']`, with a `point(name, place, '#ffb861', watts)` beside it. 9 watts for a small lamp, 16 inside a box; more turns white.
- If your game lights its props itself, **hand over the daylight picture only** and write the place of the lamp down as data. If it does not, hand over all three.
- What the image model paints is daylight. In a scene the colour is painted colour x (light now ÷ light it was painted in); the scene skill does that by itself.

---

## 6. What a good prop looks like

Put it at 3x next to the best finished piece of the game.

- A clean dark line around it, one pixel. Corners a little cut off, one pixel of light on bright edges.
- Three to four tones per material; one can tell the lit side, the middle and the shade. Tones lie in patches, no loose dots.
- **Small parts one can name:** buttons, a coin slot, stickers, vents, door handles, chrome strips, folds of cloth, seams, worn edges, a slanted glint on glass and something behind it.
- A story: somebody has just used it or is about to. Two books lie on the step, the cup still steams.
- The silhouette alone, without colour, says what it is.
- Not every place is full. One quiet surface makes the small parts stand out.

---

## 7. Plants

Not in 3D: have them painted, or take those of the scene skill's library. How good ones are made:

- Rose: a circle of 5 to 9 px, a small swirl in the middle, a darker ring at the lower right, light at the upper left.
- Lavender: one ear is 5 to 8 px wide and 9 to 12 px high.
- Leaves in beds `#2c4d38 #33573a #3c6741`, tufts `#5b8148`, lights `#7d9f50`. Outline dark green or brown, not black.
- No row of equal ones. Vary height, size and distance.
- As an example for the image model take **the best finished tree you have**, not a quick sketch: a sketch came back as broccoli, a finished tree gave good ones.

---

## 8. Turned, switched, moving

- **Turned:** `--turn 90|180|270` shows the same prop from another side. Furniture that players can turn needs at least front and back; left and right can be mirrored when nothing on it is one-sided.
- **On and off:** run the same file twice and change only the material of the lamp. Same size and same anchor, or it jumps when it is switched.
- **Small movements:** 2 to 6 pictures will do. One run per picture, only the moving part moves. Give `pixelize.py` the same `--pal tones.npz` for every picture so that the colours stay the same: the first run writes the file; delete it when the light changes. Then `check_sprite.py --loop`.
- Steam, flames and flags: ready ones are in the scene skill (`pvtiny.py` in its kit).

---

## 9. Changing an old prop

1. Keep a copy of the old one, never overwrite it.
2. Write down what shall change and what must not: usually the point it stands on, the ground it takes, the side it faces.
3. Change the source and run it again. Do not paint on the finished PNG, unless it is one or two pixels.
4. New surface, same shape: `prop_tool.py over NEW.png OLD.png OUT.png`. The result has exactly the frame and outline of the old one, so no number in the game changes. The fit should be .90 or more.
5. Look at both side by side at 3x, then swap it in.

---

## 10. Into the game

Hand over: `NAME.png`, width and height, the anchor (the pixel where the middle of its foot stands), the ground it takes (metres or cells), whether one can walk through it, where one sits and which way one looks, place and colour of its lamps.

- **The anchor is the middle of the foot**, not the middle of the lower edge. `trim` takes it from the 3D and writes it into the json.
- The frame of the picture is not the shape one bumps into. Write the ground it takes from the 3D.
- Into a scene of `nb3-pixel-scene-craft`: `P.sprite(...)` or `P.painted(...)` in its `place.py`.

---

## 11. Common mistakes

| You see | Why | Do |
| --- | --- | --- |
| `KeyError` followed by a colour object | the part wants the name, it got the material | `'tile_red'`, not `P['tile_red']` |
| What you built is not there | `b.done()` is missing | add it |
| `kit not found` | the copied file does not find the kit | `export PVKIT=$SKILL/kit` |
| One side of the prop is cut off | the picture is too small | larger `--size`, check the height in `View` |
| Books or grids melt together | thinner than 2 px | .09 m and more each |
| The roof looks like a squashed hat | eaves too wide, they hide the wall | `over=.09`, make the wall a little higher |
| At night all white around the lamp | too many watts | 9 for a small lamp |
| `check_sprite` complains about the size | height or width is wrong, or lamp and flower box were not counted | `--metres` is the size of the whole outline |
| More than 48 tones | the soft shades of the 3D were not settled | `trim --tones 32` |
| Every pixel is right and it still looks flat | only the colours of the 3D | have it painted: `image-model.md` |
