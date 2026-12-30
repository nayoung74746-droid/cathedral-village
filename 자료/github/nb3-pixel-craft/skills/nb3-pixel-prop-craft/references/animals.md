# Animals and other small things that move

Contents: 1 Choose the way · 2 Several poses, drawn · 3 One drawing, bent · 4 Rhythm and small stories · 5 Big animals: a body with a backbone · 6 Into the scene · 7 Common mistakes

---

## 1. Choose the way

| Animal | Way | Why |
| --- | --- | --- |
| birds, cats, crabs, penguins, small walkers | draw several poses at once (section 2) | legs and wings have another shape at every step |
| fish, jellyfish, turtles, small whales, everything that swims | one good drawing, bent by code into a whole loop (section 3) | every frame is the same animal, no colour jumps |
| the star of a scene, larger than a door: whale, dragon | a 3D body with a backbone, posed in the browser (section 5) | a flat picture cannot turn, roll or open its mouth |
| **a pet close to the player**: walks, sits down, lies down, sleeps, eats, is stroked | `references/pets.md` | painted freely it is lovable; over a grey model it stays stiff |
| cats and dogs that only walk and run in 8 directions, quickly | the skill `nb3-pixel-character-craft` | it has a skeleton for four legs and finished breeds |

Under 100 px, or seen from one side only: draw it. In between (dolphin, horse, big dog): draw 6 to 8 pictures first, look at them, and build a body only if that is not enough.

Sizes that look right and may be taken as they are: cat sitting 22 x 32, gull with open wings 34 x 35, crab 34 x 22, penguin 30 x 34, small fish 20 to 25 long, turtle 80, small whale 170 to 360 long. A person is 57 high.

---

## 2. Several poses, drawn

```bash
# 1 the text. --picture is your own drawing or 3D picture of this animal, rough is fine; leave it out if there is none
$PY $SKILL/scripts/starter_animal.py order crab.txt --animal "little red crab" --stand --view "seen from the front and slightly above" --poses "standing, claws low / legs stepping, left legs up / legs stepping, right legs up / both claws raised high in the air, happy" --look "Round shell with pale speckles, two stalked eyes" --picture my_crab.png

# 2 order it. Ask first. Two versions, keep the better one
$PY $SKILL/scripts/toapis_nb3.py --out crab_a.png --prompt-file crab.txt --refs crab.png my_best_art.png --size 16:9 --resolution 2K --env-file /outside/the/project/keys.env

# 3 cut it into a loop and check it
$PY $SKILL/scripts/starter_animal.py cells crab_a.png crab crab --row 0 --width 130 --order 0,1,0,2 --stand --fps 6
```

You get `crab_0.png …` (all of one size), `crab_strip.png`, `crab.gif` (4x, for the eye) and `crab.json`. `samples/duck_sheet.png` is such a sheet to practise with.

- `--width`: how many pixels wide the whole sheet becomes. **It decides how large the animal is.** Run it once, read the printed frame size, change it.
- `--stand`: the feet stay on one row. For everything that walks or sits.
- `--pin e8962e`: needed for birds. Wings hide too much of the body, so the frames are laid over one point that never changes its shape; here it is the colour of the beak.
- `--order`: the order they are played in. A walk of four pictures from three drawings is 0,1,0,2. If the sheet has two rows, `--row 1` takes the second.
- Magenta or green backdrop: it looks by itself.

**How to write the poses** (all of these have worked):

- A bird, one beat of its wings in 6: `wings high up / wings half up / wings level / wings half down / wings low / wings coming up again, folded at the wrist`, 10 pictures a second.
- A penguin that waddles in 4: `left foot forward, body leaning / passing, feet together / right foot forward, body leaning the other way / passing, feet together`, 6 a second.
- A cat that sits: `sitting upright / the same with the tail tip raised and the eyes closed`; asleep: `curled up asleep / the same, the back a little higher as it breathes in`.
- A gull that stands: `standing / looking down and preening`.

An animal with two pictures only lives by its rhythm (section 4).

**Four drawings of the same animal in four orders hardly ever match.** So order the whole row at once.

---

## 3. One drawing, bent

```bash
$PY $SKILL/scripts/starter_animal.py order calf.txt --animal "baby humpback whale" --view "exactly from the side, head at the left, tail at the right" --poses "swimming straight and level" --look "Short round body, big head, kind eye, light blue skin, cream throat pleats, one short flipper"
#   when it is painted:
$PY $SKILL/scripts/prop_tool.py sheet calf_a.png calf --names calf --width 200          # one clean picture, 171 x 56
$PY $SKILL/scripts/starter_animal.py bend calf/calf.png calf swim --head left --frames 16 --amp 7 --fps 10
```

- Columns of the body move by whole pixels, more and more towards the tail; the head hardly moves. Nothing is blurred, no new colour comes in.
- `--amp`: how many pixels the tail swings. 4 % of the length is calm swimming, 10 % is strong; above 12 % the outline breaks into dots. `--wave 1.0`: exactly one wave on the body.
- Order the animal **stretched out, level, exactly from the side** (or from above, for a fish in a pond). If it was drawn bent, bending it again looks wrong.

Other bodies follow the same idea with a few lines of your own (one picture, a formula says which pixel to read, always the nearest one):

| Animal | How it moves | Pictures and speed |
| --- | --- | --- |
| small fish | the tail half gets shorter: 80 %, 58 %, 80 %; it looks like swinging left and right | 4 |
| jellyfish | width of the bell x (1 − .11·c), height x (1 + .13·c); quick to close, slow to open: c = sin(t + .8·sin t); the arms follow later | 20, one beat in 2.2 to 3.5 s |
| manta ray | the further from the middle line, the higher it lifts; the wing tips come a little later | 20, one beat in 2.1 to 2.7 s |
| turtle | body and front flippers apart: order "exactly the same picture, only without the front flippers", take the difference of both, turn the flippers around the shoulder. Down quick, up slow | 24, one beat in 2.3 to 3.4 s |

The larger the animal, the slower it moves. The same jellyfish: small 2.4 s, large 3.5 s.

---

## 4. Rhythm and small stories

An animal that never stops looks like a machine. **Most of the time it is quiet, now and then it does one thing.**

- Write the order as a list. A cat that sits: `[0]*9 + [1]*5 + [0]*13 + [1]` at 2 pictures a second: in about 14 seconds it closes its eyes and wags once, and blinks once more.
- A crab: a few steps, stop, claws up, back again. A gull: two beats, two rounds of gliding.
- Several animals of one kind start at different moments, never together.
- Every loop has to close: from the last picture to the first no larger step than usual. `check_sprite.py --loop` counts it.

---

## 5. Big animals: a body with a backbone

A whale 1240 px long was first one painted picture, bent. It did not look alive: the tail swung 48 px, a real one swings about a fifth of its length, 200 px; and a flat picture cannot turn. This is what works:

1. **Build a 3D body at rest.** A backbone of 65 joints; around it a skin of 81 rings with 48 points each; the fins are parts of their own.
2. **Paint it once.** Render it from the side and have it painted like any prop (`image-model.md`). Then order once more: "exactly the same picture with one single change: the fins are gone". Now fins and body are apart. A closed eye and an open mouth are one more order each, with only that changed.
3. **Lay the painting on the skin.** Every point remembers its pixel at rest. The side one cannot see mirrors the side one can. The outline is taken out: it is drawn anew for every pose.
4. **Pose it in the browser** with WebGL, no library needed: bend the backbone, turn the fins, draw to a canvas at 1:1 with the nearest pixel, no smoothing. A second pass finds the edge and draws the outline of 1 px and the light rim. The canvas goes into the scene like any other frame.
5. **The beat** starts at the chest and grows to the tail: `amp · 33 · q^1.45 · sin(phase − 2.3·q)` pixels, q from 0 at the chest to 1 at the tail; the head answers a little the other way. .15 beats a second at rest, .40 when it swims off.
6. **A part in a play, not a wallpaper.** Its round takes 100 seconds and it is there for 66: first the signs (fish turn away, the light dims), then it comes in, stops where the picture has left room for it, looks, sings, rolls, leaves. All there is to write is a table: time, place, size, turn, bend, strength of the beat, fins.

There is no code for this in the skill. The finished animal is one file of about 800 KB with 5000 to 7000 points, and about ten times the work of a small one. Worth it only for the star of a scene.

---

## 6. Into the scene

- Places are whole pixels. Never scale: for animals near and far away make one set of each size.
- An animal on the ground is sorted by its feet, like a person. What flies or swims has a nearness of its own.
- Shadow: a small dark ellipse under an animal that stands, in a dark tone of the ground, not black. High flyers have none, or one of their own on the ground.
- Sunset and night: animal and scene are in the same light. Gulls do not fly at night, cats mostly sleep.
- In a scene of `nb3-pixel-scene-craft` the frames go into a track (`B.track(...)`), see the movement guide there.

---

## 7. Common mistakes

| You see | Why | Do |
| --- | --- | --- |
| It shivers on the spot | the frames are not laid over each other | birds `--pin COLOUR_OF_THE_BEAK`, walkers `--stand` |
| Colours flicker from frame to frame | every frame has its own tones | cut the whole row in one go, then all share one set |
| The wrong number of pieces | two are joined, or one is in parts | `--gap 1` cuts more, `--gap 4` joins more |
| Warning `body size` | one frame is larger or smaller | normal for birds (wings hide the body); for others order that one again |
| The loop does not close | first and last picture differ too much | another `--order`, for example 0,1,2,1 |
| It still looks false | it never stops | add quiet time (section 4) |
| A big animal is not alive | a flat picture was bent | section 5 |
| The outline of a swimmer breaks into dots | `--amp` too large | at most 12 % of the length |
| The painted animal has no pixel grid | the model drew finer | normal, `cells` brings it down. Give the right `--width` |
