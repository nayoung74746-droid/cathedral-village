# Clothes: ordering, cutting, checking

## The sheet

512 x 448 pixels, 8 columns and 7 rows of 64 x 64. Every garment has exactly this size, so layers need no offsets.

| Row (counted from 0) | Content | Columns |
| --- | --- | --- |
| 0 to 4 | walking: S (towards us), SE, E, NE, N (away) | 8 pictures; the one with the feet together is column 2 |
| 5 | poses, seen from the front, looking lower right | 0 `sit` 1 `sip` 2 `read` 3 `nap` 4 `lounge` 5 `reach` 6 `wave` 7 `crouch` |
| 6 | poses, seen from the back, looking upper right | 0 `work_back` 1 `high_back` 2 `bend_back` 3 `type_back` 4 `sit_back` 5 `crouch_back` 6 `think_back` 7 `carry_back` |

SW, W and NW are the mirrored SE, E and NE. The body is about 55 pixels tall, feet on row 58, hip of a seated figure on row 45, middle on column 32.

## What to write into `--clothes`

- Cut, material, colour, two or three details: "a mustard cable-knit sweater, cream collar and cuffs". Colours of pastel lilac or pink get a number (`#C9B8F0`), else they run into the magenta of the card.
- No turquoise. Shoes never in the colour of the skin: they would vanish when they are cut.
- Your own design. No costumes of known characters.
- A cell is only 45 pixels wide on the card. Think about the width of capes and wide skirts first.

## What `cut` prints

| Printed | Meaning | Limit |
| --- | --- | --- |
| `body moved` | pixels of the body that the painter changed | 55 |
| `smallest / usual cell` | is a piece missing in one cell? | the smallest has at least .6 of the usual one (.3 in the rows of poses) |
| `head` | does the head look another way? | 30 (60 in the rows of poses) |
| `colour` | how far this row is from the colours of the others | 26 |
| `LOOK ...` | cells 5 to 8 of a front row look different on the chest | look: do they show the BACK of the garment? |

The two most frequent mistakes, both for your eyes:

1. **Front rows whose last cells show the back.** With the first hundred garments that went through this tool it happened to about one in five. The tool points at most of them.
2. **Long sleeves that end at the elbow when the figure sits.** About one in thirteen. Look at the two rows of poses.

Only one row is wrong: add a sentence to `s.txt`, such as "Row 2: all 8 cells show the FRONT of the garment, never the back", order the whole sheet once more and take just that row (1 to 7: S, SE, E, NE, N, poses front, poses back):

```bash
python3 paper_doll.py cut sheet2.png top_apron.png --kind top --rows 2
```

Then look at the new garment together with two or three old ones.

## Hair, hats, faces, bags

`cut` knows clothes only. Hair, hats and faces sit on the head, and the head keeps its shape in all 56 cells: draw them once for each of the five directions and lay them on the head of every cell (its top is the first filled row of the cell in `body.png`). A one-sided thing such as a bag or a hairpin cannot be mirrored: it needs all eight directions. The samples `hair_bob`, `hair_short` and `face_calm` were made by `kit/figure.py` and show the format. Leave row 0 of the cell free: the body goes up one pixel while walking. What touches the edge keeps its line but looks one pixel flatter. A tall hat needs a cell higher than 64 and a layer of its own.

`dress` puts layers on in the order of their names: `face_`, `shoes_`, `bottom_`, `top_` or `set_`, `hair_`, `hat_`.

## Mistakes and repairs

| You see | Reason | Do |
| --- | --- | --- |
| holes, the body shows through | turquoise in the garment | another colour, order again |
| a pink rim | lilac or pink mixed with the magenta | give the colour as a number, order again |
| the top grows and shrinks while walking | a piece is missing in some cells | order that row again |
| another garment, another pose | the painter changed the body | `body moved` is over its limit: order again |
| a gap between old and new pieces | waistlines of different height | tops end at the hips, trousers and skirts begin at the natural waist; the texts say so, leave that in |
