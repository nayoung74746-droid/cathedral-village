# People and furniture: how they fit together

![the grey guide figure comes in, sits down with a cup, gets up and goes to the counter](../samples/room_grey.gif)
![the same places, the same steps, dressed](../samples/room_dressed.gif)

Both films use the same places. **Get it right with the grey figure first, then put clothes on it.** Everything here is drawn by code: no key, no cost.

```bash
F="python3 $S/scripts/fit.py"          # S = the folder of this skill; needs pillow numpy scipy
$F demo my_room                        # both films, all chairs from 8 sides, and room.json
$F check my_room/room.json             # says "all good", or what is wrong
```

Contents: 1 How high · 2 Where the body touches · 3 Front and back layer · 4 Who is drawn first · 5 Sitting down, getting up · 6 Two on a sofa, tables, beds · 7 Things in the hand · 8 Doors and counters · 9 Feet and shadow · 10 Your own chair · 11 The check · 12 In a game

## 1. How high

`$F sizes` prints this. Heights in pixels on the screen, straight up from the floor:

| | `chibi_32` | `cozy_48` | `studio_64` and the paper doll | `heroic_128` |
| --- | --- | --- | --- | --- |
| **seat** | 4 | 7 | **13** | 24 |
| table top | 7 | 11 | 21 | 36 |
| counter top | 9 | 13 | 25 | 42 |
| door opening | 24 | 34 | 58 | 88 |
| bed frame, without the mattress | 4 | 6 | 11 | 21 |

- **A seat is as high as the knee.** Two pixels too high and the feet hang, two too low and they go through the floor.
- The top of a mattress is a seat too: 13 for the paper doll.
- The numbers come from the legs and arms of the grey figures. The paper doll was tried on all pieces. For the other three sizes the numbers are calculated and there is no seated figure yet: try one chair first.
- A big hat or tall hair needs a higher door.

## 2. Where the body touches

| Point | Pixel in the 64 x 64 cell | Lies on |
| --- | --- | --- |
| hip, seated | column 32, **row 45** | the middle of the cushion |
| the ground, standing | column 32, **row 58** | the point where somebody stands |
| hands | `$F hands hands.json`, all 56 cells | the cup, the table, the tool |

Mirrored pictures (SW, W, NW): column 31 instead of 32. **Never place a seated figure by its feet, never place anybody by the lowest pixel:** a foot that steps towards us lies lower than the ground point.

## 3. Front and back layer

![the grey figure on stool, chair, sofa and bed from all eight sides](../samples/facings.png)

Every seat is **two pictures**: `back` is drawn before the person, `front` after.

| One looks to | In the front layer |
| --- | --- |
| S, SE, SW (we see the face) | only the near arm rest |
| E, W | the near arm rest |
| NE, N, NW (we see the back) | the back rest, the near arm rest, the near legs, and the part of a bed that lies on our side of the sitter |

The seat itself is in the back layer. `python3 $S/kit/furniture.py my_furniture` writes stool, chair, sofa, table, bed, counter and door from 8 sides, already cut, with all points in `furniture.json`.

**Painted clothes can sit in four directions: SE, SW, NE, NW.** Turn your chairs that way. The grey figure can sit in all eight.

## 4. Who is drawn first

"The one whose feet are lower comes later" is right for people and small things. **It is wrong for long things** such as a sofa or a counter. Ask instead: does the person stand on a side of it that looks towards us? Then the person comes later. On a side that looks away? Then earlier. Somebody who sits always comes between the two layers of the seat. `steps(room, kit)` in `fit.py` gives the whole list.

## 5. Sitting down, getting up

1. Walk to the free spot **before** the seat: `stand` in the JSON, 14 pixels to the side and 7 up or down for the paper doll.
2. Turn round, the back to the chair, and stand still for about 0.2 seconds.
3. Change to the seated picture with the hip on the seat. No sliding.
4. Up again: the standing picture on **exactly the same spot**, 0.25 seconds, then walk.

A chair at a table has no room in front: use one of the two points in `side`.

## 6. Two on a sofa, tables, beds

- **Room for one sitter: 18 pixels to the side and 9 up or down.** Less, and shoulders cut into each other. Draw the one with the higher hip first.
- Two people who breathe in step look like machines. Give each a start of their own.
- **Table:** the middle of the table lies about 26 pixels to the side and 13 up or down from the hip. From behind (NE, NW) the table comes before the person, from the front (SE, SW) after.
- **Bed:** sitting on its long side works like a sofa. **There is no lying picture in the paper doll.** For one single sleeper use the action `uni_sleep_bed` of `nb3-pixel-character-craft`. For everybody: only the head on the pillow, and a blanket in the front layer. This second way is an idea, not a tried recipe.

## 7. Things in the hand

A cup is a small picture of its own. Name the pixel of it that lies in the hand (`grip`), and lay it on the hand of the cell.

- `hands.json` says for each hand `[x, y, seen]`. `seen: true`: draw the thing **after** the body. `false`: the body hides the hand, draw it **before**.
- In lifted walking pictures (2, 3, 6, 7) the hand is one row higher.
- In mirrored pictures x becomes 63 − x, and the left hand looks like the right one.
- A book is held with both hands: lay its middle between them.

## 8. Doors and counters

- **Door:** the post nearer to us and the beam above belong to the front layer. Whoever goes through is drawn between the layers, before the wall as a whole, behind it as a whole.
- **Counter:** one piece. The keeper stands on the far side and is drawn before it, the guest on the near side after it. Keep the ground points at least 14 pixels to the side and 7 up or down from its middle line.

## 9. Feet and shadow

- The shadow is a flat ellipse, 18 wide and 8 high, **with its middle on the ground point**, drawn after the floor and before everybody.
- Somebody who sits needs none, the chair stands there already.
- Whole pixels only. The shadow stays where it is when the body is lifted.

## 10. Your own chair

Painted by you or an image model, already cut out, one picture for one direction:

```bash
$F own my_chair.png fitted --seat 31 40 --ground 31 53 --dir NE --front 15 25 30 20
```

`--seat`: the pixel where the bottom goes. `--ground`: the floor straight below it. `--front X Y W H`: what belongs before the person; name it several times if you need to. You get both layers, `my_chair.json`, and `my_chair_try.png`: empty, with the grey figure sitting, with the figure standing before it. Is it too high, it says how large to draw it. Add `--clothes LAYER.png ...` to see it dressed.

## 11. The check

`$F check room.json` finds: floating, sinking, beside the seat, looking the wrong way, a seat of the wrong height, two on one seat, somebody standing inside a thing, and, if your file has an `order`, a wrong drawing order. Exit code 1 when there is something.

```json
{"pieces": [{"piece": "chair_SE", "at": [128, 132]}],
 "people": [{"name": "she", "pose": "sit", "dir": "SE", "on": [0, 0], "at": [128, 119]}]}
```

`at` of a piece: its ground point below the hip. `at` of a person: the hip when seated, else the ground point. `on`: which piece, which of its seats. Your own pieces: `"own": {"my_chair": "fitted/my_chair.json"}` and then `"piece": "my_chair"`. Only the grey figure is used? Add `"figure": "grey"`, then all 8 directions are allowed.

**It checks places, not taste.** It cannot see a sleeve that cuts through an arm rest. Look at it at 3x yourself.

## 12. In a game

```js
// i = facts of the piece (JSON), at = where its ground point is on the screen, m = which seat
const put = (g, img, i, at) => g.drawImage(img, at[0] - i.foot[0], at[1] - i.foot[1]);
function seated(g, i, at, m, back, front, cell, mirrored) {
  const [hx, hy] = i.seats[m].hip;
  put(g, back, i, at);
  g.drawImage(cell, at[0] - i.foot[0] + hx - (mirrored ? 31 : 32), at[1] - i.foot[1] + hy - 45);    // cell: 64 x 64, already mirrored
  put(g, front, i, at);
}
```
