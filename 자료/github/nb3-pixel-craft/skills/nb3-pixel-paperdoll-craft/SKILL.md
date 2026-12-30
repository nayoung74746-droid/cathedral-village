---
name: nb3-pixel-paperdoll-craft
description: >-
  Paper doll for 2D pixel-art games: one blank 64x64 body in 56 cells (walking in 8 directions, sitting, sipping, reading,
  crouching, reaching, carrying) and clothes as separate layers that fit every other garment, every step and every pose.
  Use it whenever somebody wants dress-up, a wardrobe, a character creator, a new garment, hair or hat for an existing
  figure, NPCs that share one skeleton, or an everyday action (drink tea, read, type, water plants) for all characters at
  once. Writes the cards and texts for Nano Banana 3 (NB3), cuts the clothes off the painted sheet, checks every row, puts
  layers together and plays them. Works without any image model too: body and eight sample layers are made by code.
  Also how people fit furniture: seat heights, sitting on chairs and sofas, what is drawn in front, a check for floating.
  纸娃娃、换装、衣服图层、捏人、衣柜、发型、帽子、NPC 换衣服、坐下、喝茶、看书、人物动作、人和家具适配。
  Not for one complete character with its own drawing: use nb3-pixel-character-craft.
license: MIT for code and text, CC0 1.0 for kit/body and samples (see LICENSE)
compatibility: Python 3.9+ with Pillow, numpy and scipy. Painted clothes need a ToAPIs key (about US$0.05 a garment).
---

# Paper doll: one body, clothes as layers

**A garment is what differs from the blank body.** The body wears turquoise underwear and nothing else. A painter (an image model or you) dresses all 56 cells of its sheet; the tool subtracts the body and keeps the clothes. So one drawing of a sweater works with every pair of trousers, in every walking picture and every pose.

![sixteen cells of four dressed dolls](samples/dolls.png)

The same method in a real game, with painted clothes (a screenshot to look at: its art is not part of this skill and not free to use):

![a wardrobe in a game: every tap changes one layer](samples/in_a_game.gif)

## Start here (no key, no cost)

```bash
S=/path/to/nb3-pixel-paperdoll-craft; W=$S/samples/wardrobe          # needs: pip install pillow numpy scipy
python3 $S/scripts/paper_doll.py dress look mia $W/face_calm.png $W/shoes_leather.png $W/bottom_trousers.png $W/top_sweater.png $W/hair_bob.png
python3 $S/scripts/paper_doll.py act look tea "sit:2.4 sip:1.2 sit:3.2" $W/face_calm.png $W/shoes_leather.png $W/bottom_trousers.png $W/top_sweater.png $W/hair_bob.png --prop $S/samples/things/cup.png --grip 3 4
```

`look/mia.png` is the dressed sheet, `look/mia_walk.gif` the walk in five directions, `look/tea.gif` the action, `look/tea.json` its order, times and anchor.

Try the cutting as well: `practise` makes a sheet as a painter would send it back, `cut` takes the garment off again.

```bash
python3 $S/scripts/paper_doll.py practise look/sheet.png $W/top_tee.png $W/shoes_leather.png
python3 $S/scripts/paper_doll.py cut look/sheet.png look/top_mine.png --kind top      # -> top_mine.png and top_mine_shoes.png
```

## Which way?

| Somebody wants | Do this |
| --- | --- |
| a figure out of finished layers | `dress` (above) |
| an action for everybody: tea, reading, typing, shelves | `act`; poses and recipes in [references/actions.md](references/actions.md) |
| a new garment | two pictures from the image model, about US$0.05: next section, details in [references/clothes.md](references/clothes.md) |
| a simple garment, hair or hat without an image model | a few lines in `kit/figure.py` (see `WARDROBE`), then `python3 kit/figure.py wardrobe OUTDIR` |
| another skin tone | `python3 kit/figure.py body OUTDIR --skin tan` (fair, tan, brown, dark), then `--body OUTDIR` |
| another body: other proportions, your own painting | [references/own-body.md](references/own-body.md) |
| people on chairs, sofas, beds, at counters and doors: heights, front and back layer, a check | [references/figures-and-objects.md](references/figures-and-objects.md), `scripts/fit.py` |
| the doll in a place made with `nb3-pixel-scene-craft` | `dress look mia LAYERS --scene my_town/live`: she walks about there and sits down on its benches |
| the doll in a game of your own | [references/actions.md](references/actions.md), last section |

## A new garment in five steps

Say the price first and wait for a yes: 2 pictures of 2K, US$0.025 each.

```bash
D="python3 $S/scripts/paper_doll.py"; N="python3 $S/scripts/toapis_nb3.py --resolution 2K --env-file ~/keys.env"      # the file holds TOAPIS_API_KEY=...
C="a cream linen shirt with rolled sleeves under a sage-green apron, brass buttons"; B="brown leather ankle boots"

$D design d.png --kind top --clothes "$C" --shoes "$B"                         # 1  the body from 8 sides, and d.txt for the painter
$N --out design.png --prompt-file d.txt --refs d.png --size 16:9
#     look at it: is it the right garment, and the same one from all sides? Repeat here, it is cheap
$D sides design.png sides.png                                                  # 2  its five sides: the reference for the big sheet
$D sheet s.png --kind top --clothes "$C" --shoes "$B"                          # 3  all 56 cells, and s.txt
$N --out sheet.png --prompt-file s.txt --refs s.png sides.png --size 3:4
$D cut sheet.png top_apron.png --kind top                                      # 4  the clothes come off: top_apron.png, top_apron_shoes.png
$D dress look me top_apron.png top_apron_shoes.png my_trousers.png             # 5  put it on and look at the walk
```

- `--kind top`: a top together with its shoes, they come apart into two layers. `bottom`: trousers or skirt. `set`: one complete outfit (dress, coat, uniform), without shoes.
- `cut` prints one line for each row and ends with exit code 1 when a row has to be ordered again. `--rows 2` later takes only that row from a second sheet.
- Any other image model works too: send the PNG with the text of the `.txt` file and hand the answer to `cut`.

## Rules that keep all layers together

1. **Never change the body** once clothes exist for it. A new pose means a new cell for every garment: build actions from the 16 poses that are there.
2. **Turquoise belongs to the body.** A garment in turquoise gets holes. Say `royal blue` or `sage`.
3. **Head, chest and arms move as one block**, one whole pixel, for all layers at once (`lift` in `kit/body/body.json`). Never move the head alone.
4. **Seated figures stand on their hip, not on their feet:** row 45 lies on the seat, row 58 on the ground.
5. **Look yourself.** Two mistakes pass every number: front rows painted as the back, and long sleeves that become short when sitting.

## What is in here

| Path | What |
| --- | --- |
| `scripts/paper_doll.py` | design, sides, sheet, cut, dress, act, practise; `-h` shows everything |
| `scripts/toapis_nb3.py` | sends a picture and a text to NB3, keeps a list of the costs, stops at `--cap` |
| `kit/body/body.png`, `body.json` | the body: 8 columns x 7 rows of 64 x 64; its poses, hands and lift |
| `kit/figure.py` | makes body, sample clothes and things for the hand by code: change a number, run it again |
| `samples/wardrobe/`, `samples/things/` | ten small examples: face, two hairstyles, sweater, tee, trousers, skirt, shoes; cup, book |
| `scripts/fit.py`, `kit/furniture.py` | people and furniture: sizes, demo, own, check, draw, hands; seven pieces of furniture by code |
| `tests/` | `python3 -m unittest discover -s $S/tests` |

The walk is that of the `studio_64` mannequin of `nb3-pixel-character-craft`: figures of both skills have the same height, the same feet (row 58) and the same rhythm, and can live in one game.
