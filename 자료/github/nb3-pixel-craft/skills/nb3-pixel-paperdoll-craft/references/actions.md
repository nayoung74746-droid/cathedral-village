# Actions, and the doll in a game

## An action = poses x rhythm x a thing in the hand

```bash
D="python3 $S/scripts/paper_doll.py"
$D act look tea    "sit:2.4 sip:1.2 sit:3.2"                     LAYERS... --prop cup.png --grip 3 4
$D act look shelf  "work_back:1.6 high_back:1.2 work_back:.6"    LAYERS...
$D act look hello  "stand:1 wave:.5 stand:.3 wave:.5 stand:1.1"  LAYERS... --left
```

`pose:seconds`, one after the other, as a loop; breathing is added. You get `tea_0.png ...`, `tea.gif` and `tea.json` (order, milliseconds of every step, anchor).

- **Mostly still, now and then something happens.** In seven seconds of tea there is one sip of 1.2 seconds. Rhythm matters more than the number of pictures.
- The thing in the hand is a small picture of its own, about 10 pixels wide. `--grip x y` names its pixel that lies in the hand. Seen from the back it is drawn behind the body.
- Poses on a seat and poses on the feet do not mix in one action: they have different anchors. The game moves the figure to the seat in between.
- Recipes: reading `read:6.8` with a book; typing `type_back:3.4`; watering `reach:2.2 stand:1.2` with a can you draw; repairing `crouch:4`; serving `carry_back:3`; thinking `think_back:3 work_back:1`; a nap `nap:10`.
- For a piece of furniture write down first what a person does with it. Then choose pose, direction, the point where the person stands or sits, and the thing in the hand. Alike pieces share one action.

A really new pose costs one new cell of the body and one of every garment. For a single NPC draw a complete figure with `nb3-pixel-character-craft` instead.

## Walking and breathing

| What | Number |
| --- | --- |
| walk | 8 pictures, 10.5 a second at 96 pixels a second; strollers 7.8 a second. Up and down the screen the way is .72 times as long |
| lift | when a leg passes, everything above row 46 comes up one pixel: `lift.all` in `body.json` (pictures 2, 3, 6, 7) |
| breathing, standing | the same block up one pixel, 3.4 seconds a round |
| breathing, seated | the head sinks one pixel |
| blinking | .13 seconds every 4.3 seconds: draw a line of skin over the eyes |

While somebody stands, head and body never move apart. A line of background between head and collar means that the head was moved alone.

## In the game

```js
// one figure = its layers, drawn onto one canvas once; then a cell of it is one drawImage
const ROW = {S: 0, SE: 1, E: 2, NE: 3, N: 4, SW: 1, W: 2, NW: 3}, mirror = {SW: 1, W: 1, NW: 1};
function person(g, sheet, dir, step, x, y) {                    // (x, y) = the point on the ground
  const lift = [0, 0, 1, 1, 0, 0, 1, 1][step], u = step * 64, v = ROW[dir] * 64;
  g.save(); g.translate(Math.round(x), Math.round(y)); if (mirror[dir]) g.scale(-1, 1);
  g.drawImage(sheet, u, v + 46, 64, 18, -32, -12, 64, 18);      // legs
  g.drawImage(sheet, u, v, 64, 46 + lift, -32, -58 - lift, 64, 46 + lift);    // everything above, one row more when it is lifted: no gap at the waist
  g.restore();
}
```

- Sort figures by the point where they stand. Whole pixels only, never scale.
- Sitting down: walk to the free spot before the seat, then show the pose with the hip (`anchor` in the JSON, row 45) on the seat. Get up to the same spot.
- A chair seen from behind: the figure in `sit_back`, and the backrest drawn over it. All of this for every kind of furniture: [figures-and-objects.md](figures-and-objects.md).
- Mirroring: `--left` in `act`, or `scale(-1, 1)` as above.
