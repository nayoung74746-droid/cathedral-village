# Let the image model paint a prop, then bring it back to your pixel grid

Contents: 1 When · 2 Do it once · 3 The words decide the quality · 4 Pink and green things · 5 One single change · 6 A sheet without a card · 7 Measuring the grid · 8 Money · 9 What failed · 10 Repairs

The model used here is Nano Banana 3. Any other that takes pictures and a text will do; the steps are the same, the numbers of section 7 have to be measured again.

---

## 1. When

- **Yes:** a single prop that needs a hand-painted material; plants, cloth, animals; a group of small things in one style.
- **No:** a whole scene. Tried five times: things moved, edges went soft, the three lights no longer matched. The 3D makes the scene, the image model paints single things.
- Form, size and place are fixed by the 3D or the old picture; the model paints only the surface. So the answer lies on the same pixels.

Proven: 52 things of one large room, from a suitcase to a carriage, on six cards. Every one came back with shift 0, and 33 of them covered their own shape to 99 % or more.

---

## 2. Do it once

```bash
# 1 the card: your pixel pictures 1:1 on magenta, three times enlarged (512 x 288 cells → 1536 x 864). It writes card.txt and card.json as well
$PY $SKILL/scripts/prop_tool.py card card.png out/book_box_final.png out/crate_final.png --world "a cosy riverside village" --style "finished art of the same world (a mill, a stall, cafe tables)" --things "a teal wooden book box on a post with two shelves of worn coloured books, a small red-tiled roof, a brass knob and an iron lantern; a honey-coloured wooden crate with rope handles, full of oranges, one slat broken"

# 2 order it. Ask first. 16:9, 2K, two versions, keep the better one
$PY $SKILL/scripts/toapis_nb3.py --out a.png --prompt-file card.txt --refs card.png my_best_art.png --size 16:9 --resolution 2K --env-file /outside/the/project/keys.env
$PY $SKILL/scripts/toapis_nb3.py --out b.png --prompt-file card.txt --refs card.png my_best_art.png --size 16:9 --resolution 2K --env-file /outside/the/project/keys.env

# 3 back on the grid: every thing is cut out where it lay on the card
$PY $SKILL/scripts/prop_tool.py sheet a.png painted --layout card.json
#   prints for each: size, tones, moved = how many pixels away from its place on the card, card = its size there

# 4 exactly the old frame and outline, so that no number in the game changes
$PY $SKILL/scripts/prop_tool.py over painted/book_box_final.png out/book_box_final.png book_box_new.png
$PY $SKILL/scripts/check_sprite.py book_box_new.png --metres 0.96 1.1 1.99
```

- **Try the way back before you spend money:** the card is a perfect answer to itself. `prop_tool.py sheet card.png test --layout card.json` has to print `moved: [0, 0]` for everything.
- No key: give `card.png` and `card.txt` to any image tool that takes a picture, save the answer as PNG or JPEG, go on with step 3.
- No second picture: leave out `--style` and the second file; the text changes by itself.
- For a thing that shall stand in a 3D scene and take its light and shadow there, use `_kit/pvown.py` of `nb3-pixel-scene-craft`: the same way, but it also remembers where in 3D every pixel lies.

---

## 3. The words decide the quality

View, grid, outline, light and backdrop are in `card.txt` already (from `kit/nbprompt.py`; leave them). You write only `--things`: **in the order the card prints, every thing with its materials and its small parts, in English.**

| Too little | This is what gives a finished one |
| --- | --- |
| a flower stand | a round flower stand, mint and cream striped canvas roof with a scalloped rim and a brass knob, turned brass posts, a honey-coloured round wooden counter with zinc buckets of tulips, brown wrapping paper, a ball of string and a small chalk board, sage wooden panels with cream frames below |
| a stove | a cast-iron kitchen stove with cream enamelled doors, a brass rail with a checked towel, a copper kettle on the plate, split logs in the open drawer and a soot-dark pipe |

- Three to six small parts one can name are enough. A dozen turn into a mess.
- Names of colours, not "beautiful colours": honey, teal, coral, sage.
- No names of games or artists.
- **As second picture take the best piece of art you have made yourself.** The material gets clearly better. For a tree show a tree, for cloth show cloth.

One card holds up to about 20 things with 16 px of air between them. Painting small things together keeps their style together and costs less.

---

## 4. Pink and green things

- Pink, red, violet: `card … --key green`. The text changes to a green backdrop by itself, and `sheet` finds the colour of the backdrop by itself.
- Green plants: magenta backdrop.
- A thing with real green in it on green, or with magenta on magenta: `sheet … --lim 125` takes away only what is very close to the colour of the backdrop.
- A pink rim: first ask whether it should have been on green. In thin ropes and rings that are already painted, `pvown.py back --pink NAME` of the scene skill takes it out.

---

## 5. One single change

To change one thing in a picture you like, begin with this sentence; the other pixels hardly move:

> Give back exactly the same picture, pixel for pixel in the same place, same size, same colours, same outline, same flat pure magenta (#FF00FF) background, with one single change: the lantern is lit and glows warm yellow.

Lamp on and off, empty and full, shut and open: settle the first picture, then change one thing. At the end lay the new one onto the outline of the old one with `over`.

---

## 6. A sheet without a card

You have a large painted sheet (many small things, a row of animals):

```bash
$PY $SKILL/scripts/prop_tool.py grid sheet.png                                                   # the grid the model used
$PY $SKILL/scripts/prop_tool.py sheet sheet.png out --names "crate barrel sack / lamp bench" --width 320
```
- `--names`: from left to right, rows separated by `/`. If the number does not fit it stops and says how many it found.
- `--width`: how many pixels wide the whole sheet shall become. **It decides how large the things are**: think how wide one shall be in the game, then work out the sheet.
- Too many pieces found (one thing in parts): `--gap 4`. Too few (two joined): `--gap 1`.

---

## 7. Measuring the grid

The model does not always draw on 512 cells. `prop_tool.py grid` tells how many cells wide, and how strong:

- **Strength .25 and more:** a real grid. The middle of every cell is read, no colour is mixed, the cleanest result. Wide pictures ordered with a card nearly always come back on 512 cells with a strength of .35 to .6.
- **Strength near 0:** it was drawn finer than a grid (large animals often are, .01). `sheet` then brings it down by itself: every cell takes the mean, dark lines keep a little more weight. Always give `--width` here.
- Seen so far: 512, 480, 400, 344, 320, 256, 229, 200 and 178 cells. Sheets without a card (animals, poses) often have larger ones. Do not guess, measure each.

Answers in 2K are 2720 x 1530 (wide) or 1752 x 2336 (3:4, upright) with the script of this skill; other tools give 2752 x 1536 for wide ones, a little wider than the card. `sheet --layout` allows for that: width and height each get their own scale, so nothing moves.

---

## 8. Money

- One picture costs about .02 US dollars in 1K, .025 in 2K, .04 in 4K. 2K is enough. 60 to 75 things with repeats came to between 1.5 and 2.3 dollars.
- First the list: how many pictures, what they cost. Then wait for a yes.
- `toapis_nb3.py` keeps a record (`toapi_ledger.json`) and starts nothing past `--cap` (10 dollars unless you say otherwise). A picture that is there already is not ordered again, so the same command can be run after an interruption.
- Many at once: `--jobs jobs.json --out-dir raw --par 4`.
- Error 503: one new try after 15 seconds. 429 (too many): no new try. A message about unusual activity: stop at once and tell the person the account belongs to.
- The key lies in a file outside the project, one line `TOAPIS_API_KEY=…`. Never print it, never write it into a log, never commit it.

---

## 9. What failed

| Tried | What came | Now |
| --- | --- | --- |
| a quick sketch as example | a cherry tree like broccoli | a finished tree as example |
| no second picture | a flat cat, flat cloth | add a piece of your own finished art |
| drawing fills the picture | the crown was cut off | 16 px of air on every side |
| green patchwork on green | the cloth was cut out as backdrop | `--lim 125`, or magenta |
| a whole scene in one go | things moved, edges went soft | single things only |
| rock, masonry and houses painted over the 3D as it is | still boxes, all bricks and tiles equal | over a plain colour sketch without bricks: `wallcard.py` of the scene skill |
| water painted by the model, or made from noise | a net, the skin of a giraffe | drawn stroke by stroke by code: `pvwater.py` of the scene skill |
| the older model | half a pixel off, 1K only | Nano Banana 3 |

---

## 10. Repairs

- Too many colours, speckled: `--tones 26` (finished painted props have 18 to 30).
- A white rim at night: it was painted too light. Lay it onto the old outline with `over`, or take the other version.
- Only one or two are bad: order only those again, with the sentence of section 5.
- Shape under .80: that cannot be repaired. Order again, or change the 3D first.
- Thin things (chair legs, poles, a telescope) between .65 and .9 are normal: use your eyes.
