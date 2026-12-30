# Living Motion Guide (V3.1): How a Clean Sheet Becomes Somebody Who Is Alive

The sheet is only half of a character. This guide holds what was learnt afterwards, from a whole cast that walks, waits, sits and works in a running game: **how fast, how the body moves as one, when nothing moves, where a sitting person is anchored, and which mistakes no number finds.**

Contents: 1 Walk · 2 Standing still · 3 Sitting · 4 Actions from few poses · 5 Small creatures without a rig · 6 What the eye has to check · 7 Troubleshooting

All numbers are for `studio_64` (`57px` tall) unless it says otherwise.

---

## 1. Walk

### One block, `1–2px` up while the feet pass
**Head, chest and arms are ONE block and move together.** The block is lowest on `f1` and `f5` (the weight comes down) and highest on `f3` and `f7` (counted from `0`): `1px` apart in `S / SE`, `2px` in `E / NE / N`. The bundled `studio_64` rig has this in every `ref2` card, so there is nothing to add. But:
- Never "repair" the bob on the head alone: a line opens between head and collar. Shift the whole block or nothing.
- **ZERO separate head movement** while walking or standing: no neck stretching, no small turns. It was built, looked at and taken out again.
- **Standing picture = `f2`**, the frame with both feet together, in every direction. No extra NB3 call.

### How fast? Exact feet and what players like are two numbers
How far the planted foot travels, measured on the bundled mannequins (`E` row):

| Archetype | Walk, per frame | Feet exact at `9 FPS` | Run, per frame | Feet exact at `12 FPS` |
|---|---|---|---|---|
| `chibi_32` | `1.4px` | `13 px/s` | `2.0px` | `24 px/s` |
| `cozy_48` | `2.1px` | `19 px/s` | `2.9px` | `35 px/s` |
| `studio_64` | `3.7px` | `33 px/s` | `4.7px` | `56 px/s` |
| `heroic_128` | `5.5px` | `50 px/s` | `7.8px` | `94 px/s` |

- **Exact speed** for a slow scene: somebody carries a tray, a cutscene, a procession.
- **For play it feels like wading.** What was chosen by eye in a running game with this `57px` figure: the player walks **`96 px/s` at `10.5 FPS`**, people who stroll `70 px/s` at `7.8 FPS`. That is about 2.5 times the exact speed; at this size nobody looks at the feet, but everybody feels a slow player. Faster than that looks like skating: take the run sheet.
- **Change speed and FPS together,** never one alone.
- **`iso8`: multiply the vertical part of the speed by `0.72`.** Up and down on a 2:1 floor is a longer way than it looks.

---

## 2. Standing still

Most of the time a character does nothing. That is where life is lost or won:

| What | How | Rhythm |
|---|---|---|
| **Breathing, standing** | the block (head + chest + arms) goes up `1px`, the legs stay | one breath in `3.4s` |
| **Breathing, sitting** | the head sinks `1px` | one breath in `3.4s` |
| **Blinking** | lids for `0.13s` | every `4.3s` |

Give every NPC a start time of its own. A room full of people who breathe and blink together looks like a machine.

---

## 3. Sitting

1. **Anchor = the seat row, not the feet.** The seat row is the lowest row of the bottom, behind the knees. Lay it on the cushion:

   **Row `45` of the `64×64` cell, column `32`**, for the bundled `uni_toast_tea`, `uni_eat_bowl`, `uni_nap_desk` and for the body of [`nb3-pixel-paperdoll-craft`](../skills/nb3-pixel-paperdoll-craft/SKILL.md), in all directions (mirrored: column `31`). The seat has to be `13px` above the floor. Somebody who lies (`uni_sleep_bed`): column `43`, row `57` on the mattress.

   *Made a seated sheet before this version? Its cards were smaller: the seat row is `44` there, and the figure `54px` tall.*
2. **Seen from behind** (`NE / N / NW`), draw the back of the chair **after** the person. Split such a chair into two layers.
3. **Sit down from a free point in front of the chair**, and get up to exactly the same point. Walk there first, then change to the seated picture. Nobody slides into furniture. All about chairs, sofas, tables, counters and doors, with a tool that checks it: [figures-and-objects.md](../skills/nb3-pixel-paperdoll-craft/references/figures-and-objects.md).
4. **Never mix seat-anchored and foot-anchored frames in one loop.** Sitting down and getting up is a change of state in the engine, not a frame.

---

## 4. Actions from few poses

**An action = a few poses × a rhythm × a thing in the hand.** The rhythm does more than the number of drawings. **Mostly still, now and then one movement:**

| Action | Poses and seconds | Why it works |
|---|---|---|
| Drinking tea | `sit 2.4 → sip 1.2 → sit 3.2` | `1.2s` of drinking in almost `7s` |
| Working at a shelf | `work 1.6 → reach up 1.2 → work 0.6` | the reach is the only event |
| Greeting | `stand 1 → wave 0.5 → stand 0.3 → wave 0.5 → stand 1.1` | two waves, then a rest |
| Reading | `read 6` + breathing | nothing else is needed |

- With the 14 bundled 4-frame loops: hold the quiet frame for `2–4s` and play the others at `4–6 FPS` in between, instead of looping all four without a break.
- **The thing in the hand as its own small sprite** (about `10px`: cup, book, watering can), laid on the hand of each pose: one cup then serves every character. The bundled `handheld` templates draw it into the sheet instead, which is fine for one single character.
- Before you order a **new** pose: can it be told with the poses there are? If clothes are layers, every new pose has to be drawn for every garment.
- **Start from the furniture:** what does one do with it, facing which way, standing or sitting how far from it, holding what? All tables of one kind share one answer.

---

## 5. Small creatures without a rig

`quad_iso8` is for four legs in 8 directions. **Birds, crabs, penguins and fish need no rig**, only a row of poses or one drawing that bends:

| Creature | How | Rhythm |
|---|---|---|
| Bird in flight | 6 poses of one wing beat, in **ONE** order | `10 FPS`; two beats, then two rounds of gliding |
| Penguin, crab | 3–4 poses in one row, feet on one line | `6 FPS`; a few steps, stop, look |
| Sitting cat | 2 poses: upright / tail tip up and eyes closed | `[0]*9 + [1]*5 + [0]*13 + [1]` at `2 FPS` |
| Fish, whale calf | one side view, columns shifted by whole pixels, more towards the tail | swing `4%` of its length calm, `10%` strong, **never above `12%`** (the outline breaks) |

1. **Draw all poses of one animal in one order.** Four orders give four animals.
2. **Lay the frames over a point that never changes its shape:** beak or nose for birds, the lowest row for walkers. Otherwise it trembles.
3. **All frames share one set of tones**, or the fur flickers.
4. Sizes beside a `57px` person: cat `22×32`, open-winged gull `34×35`, crab `34×22`, penguin `30×34`, small fish `20–25px` long.
5. Larger than a door (whale, dragon): a bent picture is never alive. It needs a body with a backbone.

The tools for this (`order`, `cells`, `bend`, `check_sprite.py --loop`) and the whole method are in [`skills/nb3-pixel-prop-craft`](../skills/nb3-pixel-prop-craft/SKILL.md).

---

## 6. What the eye has to check

`assemble_sheet.py` measures leaks, clips and feet. It cannot see these. **Look at every row at 3x:**

- [ ] **Did a front row turn its back?** The most frequent mistake of all: in the last frames of `S`, `SE` or `E` the model paints the back of the coat or of the hair. It happened in about **one sheet out of five**.
- [ ] **Do sleeves keep their length?** Long sleeves become short as soon as somebody sits (about one in thirteen).
- [ ] **Do bag, badge, parting and scarf stay on the same side?** Mirrored rows swap them. One-sided things need all 8 directions, or have to be left out.
- [ ] **Does the loop close?** The step from the last to the first picture may be at most `1.6×` a usual one. `python3 skills/nb3-pixel-prop-craft/scripts/check_sprite.py --loop f0.png f1.png … --foot 4 --tones 200` counts it.
- [ ] **Is somebody standing in front of a door and sitting on a chair of your own scene?** Size mistakes show there, never on a grey background.

Only one row is bad? Order the sheet again with one sentence more ("Row 2: all 8 frames show the FRONT, never the back") and take only that row.

---

## 7. Troubleshooting

| What you see | Why | Fix |
|---|---|---|
| Feet slide over the floor | speed and FPS were chosen apart | section 1: the table of exact speeds, at most 2.5 times that |
| A gap opens between head and collar | the head was moved alone | move the block |
| Sitting people float above the chair | they were anchored by the feet | section 3: the seat row on the cushion |
| Someone sits *in* the back of the chair | the chair is one layer | draw its back after the person |
| The whole street breathes in step | all start at `0` | a start time for each |
| An NPC looks like a machine | the loop never rests | hold the quiet pose for `2–4s` |
| A bird shivers in the air | frames aligned by their middle | align by the beak |
