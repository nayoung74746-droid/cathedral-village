# Another body

`--body DIR` before the command takes the files of another folder: `python3 paper_doll.py --body my_body dress ...`

- `body.png`: 512 x 448, the same rows and columns, transparent, hard edges. It wears underwear in turquoise (each pixel: blue more than 60 over red, green more than 40 over red, blue over 85) and is bald and without a face.
- `body.json`: `stand` (walking picture with the feet together), `split` and `lift` (what comes up in which picture), and for each pose `row`, `col`, `root` (the pixel that stays in place: hip or feet), `hand` (where a thing is held), `behind` (seen from the back), `seated`.

**Every garment belongs to exactly one body.** Settle the body before the first garment is painted.

## Other proportions, by code

Lengths and radii are the numbers in `A` and `body()` of `kit/figure.py`. Change them, then make body and wardrobe again: all samples follow.

## A painted body

The one in `kit/body` is made of round shapes: neutral, exact, a little plain. A painted one looks richer. Plan four to six pictures of 2K (US$0.025 each), say so first and wait for a yes.

1. The card: `python3 $S/scripts/paper_doll.py sheet card.png --kind set --clothes nothing` lays the 56 cells out. Send it in 3:4 and 2K with this text instead of its `.txt`:

   > IMAGE 1 is a pixel-art sheet on flat #FF00FF magenta: 7 rows x 8 columns of one blank doll. Repaint the same doll in all 56 cells: soft warm skin in four tones, small hands with a thumb, bare feet, a very dark plum closed 1-pixel outline. Every head, body, arm and leg keeps its exact place, size, direction and pose. Bald, no face, no clothes except the same turquoise underwear in every cell. Exact same coarse pixel grid: 360 x 480 big square pixels, each one flat colour, no blur, no anti-aliasing. Background 100% flat #FF00FF. No shadow, no text, no grid lines.

2. Back to the grid, each head exactly on the head of the old body:

   ```python
   # python3 grid.py answer.png      -> my_body/body.png, my_body/body.json
   import os, shutil, sys; S = '/path/to/nb3-pixel-paperdoll-craft'; sys.path.insert(0, S + '/scripts')
   import numpy as np, paper_doll as P
   from PIL import Image, ImageFilter
   old, med = P.body(), np.asarray(Image.open(sys.argv[1]).convert('RGB').filter(ImageFilter.MedianFilter(3)))
   new = np.zeros_like(old)
   for r in range(7):
       for c in range(8): P.cell(new, r, c)[:] = P.fetch(med, P.cell(old, r, c), r, c)
   os.makedirs('my_body', exist_ok=True); Image.fromarray(new).save('my_body/body.png'); shutil.copy(S + '/kit/body/body.json', 'my_body')
   ```

3. Look at it row by row at 3x and repair by hand or with a second picture: feet on rows 57 to 59, head and chest alike in all 8 pictures of a walking row, no hole in the underwear, no pose turned round.
4. Measure `root` and `hand` anew where the painter moved a hand, then try it: `python3 $S/scripts/paper_doll.py --body my_body dress look me $S/samples/wardrobe/top_sweater.png`.
