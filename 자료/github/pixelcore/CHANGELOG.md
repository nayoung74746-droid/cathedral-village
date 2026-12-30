# Changelog

What changed for someone who uses the skill, newest version first. Versions are the `metadata.version` of
`skills/pixelcore/SKILL.md`.

## 0.3.0

What long builds on 0.2.0 had to work round is now in the skill: a scene whose light and palette change over time,
shadows from a play plane split over several layers, a sun shaft with a shape, a small dog, legs that read on a
dark ground, and a recording that says on which frame too much changed. The limits 0.2.0 listed as known were
looked at again: most are fixed, the rest are listed below with what was measured. Everything new is opt-in: a
project made with 0.2.0 draws the same bytes on this engine, except for the fixes named under "Upgrading from
0.2.0". This was tried: the starter, the five first pages and eleven scene pages of the test fixtures, all made with
0.2.0, were shot on both engines.

### Light that changes over time

- **An ordered spread between two environments.** A light that moved a little every frame re-toned every px near
  a tone boundary on one frame, and a palette swap re-coloured up to a third of the frame at once: a pulse.
  `renderer.setEnvironmentSpread(prev, level, { cell, phase, window })` shows each px under the environment
  `prev` until its own fixed threshold is under `level`, then under the current one. A px crosses once and stays
  crossed; every colour on screen is a finished colour of one of the two, never a blend; the order lies in each
  layer's own px, so it scrolls with the art; level 0 and level 1 are the two plain frames to the byte. Off, it
  costs nothing, and a level of `null`, like no level, is off. `spreadThreshold` (`gfx/passes/lut.js`, for tests
  and tools) gives a px's threshold on the CPU; its `cell` defaults to 2, the renderer's default (pass 1 for the
  1 px pattern).
- **Stops from time alone.** `spreadStops({ count, frames, swap, fps, every, loop, light, palette })` lays whole
  stops on the frame clock and answers for any time which stop is on, which it crosses from and how far. A light
  step and a palette swap never land on one stop; `swap` gives a palette-swap stop its own length in frames.
  `count`, `frames`, `swap` and `every` are whole numbers of 1 or more and anything else throws (2.7 is refused,
  not cut to 2); `light` and `palette` are a list or a function (a string such as `'day'` throws: write
  `['day']`); a table over 1,000,000 stops or 2,147,483,647 frames throws. `start` and `prev` on the returned table
  are copies: writing to them does not change what `at()` answers. `at()` gives one step per frame for a frame
  time that is exact, rounded to six decimals or held in a float32 (checked over 3,600 s at 24, 30, 50, 60 and
  120 fps); a time that is no finite number is time 0 on a loop.
- **Palettes for the two ends, made together.** `transitionPalettes(states, { keep, twin, maxTwin, max, names })`:
  a colour both ends list is one entry of both, near-twins across the ends become one value, an end over 256 is
  thinned nearest pair first and every merge is reported; an end that cannot fit throws and says what to cut.
  Options of `null` are the defaults; a `max`, `twin` or `maxTwin` that is not a number, a `keep` that is not a
  list and a state that is neither a colour list nor a spec object throw with a message that names the value.
- **A light without shafts no longer rebuilds the frozen background light when the sun moves** (a stall on every
  sun step in 0.2.0, for a texture that stays black).

### Shadows and shafts

- **Shadows from every layer of the play plane.** The key's shadow mask was made of one layer, so a tree or a
  building on another parallax-1 layer threw at most 24 px of shadow, and only while on screen.
  `setLayers(layers, { casters: 'all' })` (or a list of layer names, or one name) makes the mask from them all:
  they cast as the same art on one layer does, on the ground and on each other, on screen or off.
  `r.casterLayers` names what is in the mask and what was left out.
- **No dark wedge beside a lit pane.** A window, a hatch or a panel painted on a casting wall is part of that wall
  whatever its size, while the wall encloses it. After a rect edit of a casting layer (`updateLayerRect`, or an
  object solid of `setCasterRects` that moves) the shadow mask is the one the same scene gives when set afresh.
- **A sun shaft with a shape.** `env.shafts.bars` draws a few slanted bars of light in whole levels, in each
  layer's own px; the play plane cuts them along the light. Plain `env.shafts` stays the haze it was.
  `airRamps` gives the bars' tones for the palette.
- **A layer painted after the bake is kept.** `bakeScene` leaves an empty layer out of its result; `keep: true` on
  the layer (or `keepEmpty: true` on the bake) keeps it, and `stats.dropped` names what was left out.
  `updateLayerRect` on a layer that is not in the set now says so once on the console.
- **The composite program links on Windows** (ANGLE Direct3D 11, the default backend of Chrome and Edge there):
  every page failed at start. Reported by SeanAiGo, fixed by graviton711.

### Figures

- **A dog that reads at 16 to 30 px**: `createDog`, with twelve actions as pure functions of time (`act`: stand,
  walk, trot, sit, lie, sleep, bow, bark, sniff, scratch, shake, pant; another name throws and lists them), feet
  that keep their world px while on the ground, and a head that stays outside the body in every pose. A missing
  `coat`, or a size that is NaN, negative, infinite or not a number, throws a message that names the option.
- **Legs that read on any ground.** `ground: <tone>` on `createBiped` and `createDog` (`legsOn: <tone>` on
  `createHero`, whose `ground` is the function under its feet) gives the legs, the shoes or paws and every extra
  part marked `apart: true` a pale line where the ink would vanish, or a darker one where the ground is too pale
  for a pale line to show (`lineAgainst`, `groundLine`, `setGround`). A `groundLine`, or the `line` argument of
  `setGround`, that is not a finite number is ignored (the line of `lineAgainst` is used); `setGround` with a tone
  that is not a number changes nothing.
- **A standing figure that is seen to breathe**: `idle(t)` on a biped (a 3 px breath, a weight shift, blinks).
  The default breath stays 1 px.

### Scripts and checks

- **The lone-px item measures noise, not the renderer's own dither.** It counted every px with no equal
  4-neighbour against 1 %, which six of the nine gallery renders failed. It now judges two things: specks (a single
  px on a flat field) under 0.15 % of the frame, and the dither field (centres of a 3×3 checker: a stippled area)
  under 0.25 %. All nine gallery renders and both made-with-engine stills pass; a frame with stray px on 0.5 % of
  it fails, and so does a stippled wall. `look.mjs` has the same two rows, and `--maps` colours each kind.
- **`record.mjs --motion` reports the change per frame**: mean, median, 95th percentile and max of the px that
  change at a frame step, the five largest steps with their frames, the whole series in the facts file, and one
  line on its rhythm: `comb` (a part in held steps), `PULSE` (beats that each re-tone 8 % of the frame or more)
  or `LARGE STEP` (one frame that changes 8 % of the frame or more and 6 × the median step; a beat of a comb
  only when it is also 6 × the comb's median beat). With `--from`, the times in these lines are scene time
  (`from` + frame / fps). `--strip [frame]` writes six consecutive frames round a frame or round the largest
  step; a value that is not a frame number of the clip (digits only) is refused, and the message gives the value
  it got.
- **A seam verdict only from a compared frame.** A recording without `--check` ranked the seam among the steps
  of the clip, so an exact loop with a part in held steps could read `SEAM CHECK` or `SEAM FAIL`. In time mode
  `--motion` now renders the frame at the loop length once more and compares it with the first.
- **Cadence says what it did**: `CADENCE nothing to judge` when no part moves in held steps, `CADENCE not checked`
  under a moving camera, and `CADENCE in the GIF` when a GIF's rate gives uneven delays (30 fps).
- **A round's first line and STATUS line end at a word**, with "…" when cut. `look.mjs` on a round's frame names
  the planes as the round did (`mid`, `far`), from the bands the round now stores in `round.json`.
- **Every script runs when the skill folder is a symlink** (how a shared skill is usually installed): each printed
  nothing and exited 0. Reported by iicdii, fixed by bluzername.
- **`record.mjs` leaves no temp folder behind**: not after a normal end, a usage error, a failed run or
  `--dry-estimate`, and not after a `PX_TIMEOUT` exit or Ctrl-C, SIGTERM or SIGHUP (exit 130, 143, 129). Only a
  SIGKILL, or a crash of Node itself, can leave one.

### Guidance

- New sections where a builder looks: `references/light.md` §17 (stops, the spread, palettes for the two ends), §6
  (which layers cast; a lit pane), §7 (shaft bars); `references/characters.md` §0.9 (the dog, `ground`, `idle`);
  `references/motion.md` §13 (a scene that changes over a long loop: one set of objects that change, every
  change a pure function of loop time, a few px at a time, measuring the px changed per frame, what a comb
  means); `references/checks.md` §7 (the change report) and §1.1 (what is still not seen).
- `SKILL.md` stays under its 24,500 bytes (24,497). `SKILL.md` and the references together grew from 904,136 to
  925,347 bytes: the new material did not fit the shared budget of 904,167 bytes, which was the size of the 0.1.0
  release, so that budget is now 925,358 (21,191 more). No rule or limit was cut to make room.
- A round is said to take 2 s (measured 1.3 to 3.2 s), where the text said 1 s.

### Upgrading from 0.2.0

Install the skill again the way you installed it, or replace the installed `pixelcore` folder by hand. A project
made with 0.2.0 keeps its own engine until you replace its `engine/` folder with `assets/engine/` of this
version. This lists the changes of defaults and printed lines that are known.

- `createHero`'s `ground` is the function it always was (where the contact shadow lands). The new option of
  `createBiped` with the same name (the tone the legs are seen on) is `legsOn` on a hero; `createBiped` and
  `createDog` read `ground` only when it is a number. A hero made the 0.2.0 way draws the bytes it drew. Two
  0.2.0 calls behave differently:
  - `createBiped` now reads `ground` when it is a number, so a 0.2.0 spec object that carried a numeric `ground`
    into `createBiped` (0.2.0 ignored it) now gets the leg line. Rename that field.
  - `createHero` given a number as `ground` now throws when the hero is made, and the message names `legsOn`.
    0.2.0 threw `ground is not a function` at the first tick in the air, or never if the hero stayed on the ground
    or the number was 0 or NaN.
- `record.mjs` gives the page the exact time of each frame (`from + i / fps`). It used to round it to six
  decimals, which is a hair under the frame on one frame of three at 60 fps: a page that counts frames with a
  plain `Math.floor(t * 60)` then held one frame and jumped the next. The exact time does not make a plain floor
  safe: `i / 60 * 60` is not always `i` in floating point, so it still falls a frame short on 47 of the first
  3,600 frames at 60 fps (the first is frame 123), and more often with `--from`. Count frames with
  `Math.round(t * 60)` or `Math.floor(t * 60 + 0.5)`, as the skill's own pages do; neither was a frame off with
  the rounded time or with the exact one. What can differ from a 0.2.0 recording: a clip of a page whose motion
  is continuous in time, by a rounding in single px; and a clip of a page that reads held steps from the time
  with a plain floor, by one frame in where a step falls.
  The engine's own held steps (the sun cookie, shaft drift, a live field's `hz`) are read the same way, so a
  recording of an untouched scene that uses them can also differ from a 0.2.0 recording by one frame at a step.
- `look.mjs`: the `light by plane` header carries a suffix, the `ditherField` row has a line under it, and
  the JSON has `bandsFrom`.
- The browser tests that compare with an older engine (`PX_BASELINE_ENGINE=<engine folder>`) are counted as
  skipped, not passed, when no such engine is given.

Engine: what draws differently, or is said where it was silent:

- **A mark with `occ: 0` larger than 24 px (as at 360) that one casting body encloses at its own depth is now part
  of that body.** 0.2.0 drew the mark in shade and a stair-stepped wedge of shade on the body beside it; both are
  gone, so such a scene draws other bytes there. A ring whose opening is PAINTED at the ring's own depth becomes
  solid to the key. The way back: let the mark reach the body's edge (an opening is left as it was), or paint it
  at another depth.
- **`updateLayerRect` on a layer name that is not in the set warns once per name** (it returned false in
  silence). A capture with `--strict` of a page that did this now fails: give the layer `keep: true` in the bake.
- An environment without shafts no longer re-freezes the background light when `sun.dir` changes: the same
  picture, and `stats.lightFreezes` counts fewer freezes.
- `r.scrollClasses` reports the right `cls` for parallax layers (it reported the world class for most).
- New and off by default: `setEnvironmentSpread`, `setLayers`' `casters`, `env.shafts.bars`, a layer's `keep`,
  `ground` on a body. New fields: `r.stats.spread` (the null renderer of Node runs has it too, always off, so a
  page that reads `r.stats.spread.on` runs there), `r.stats.castBuilds`, `r.stats.castRects`, `r.casterLayers`,
  `stats.dropped` of a bake, one more row in `LIGHT_ENV_FIELDS`. `airRamps` returns other tones only for an
  environment that sets `shafts.bars`.

Scripts: changed measures and printed lines:

- **`lone-px`** is measured as above. Its line reads `specks 0.04 % (limit 0.15 %), dither field 0.01 % (limit
  0.25 %); all px with no equal 4-neighbour 0.9 %, not judged`. A frame that failed at 1 % can pass now, and a
  stippled frame that passed can fail. There is no way back to the old limit; the old count is still printed.
- **`look.mjs`**: the row `isolated` (2.5 % at most) is replaced by `specks` and `ditherField`, so it judges 10
  banded metrics, not 9; a script that reads look's rows by the id `isolated` finds none (`lookStats()` still
  returns `isolated`). `--maps`: specks red, stipple orange, other lone px dim blue (all were red). On a round's
  `final.png` the planes carry the round's names; a bare PNG keeps `bg1`, `bg2`.
- **The seam of `record.mjs`**: `SEAM CHECK` is no longer printed. A time-mode `--motion` clip of a page that
  states a loop, a whole number of loops long and not exact, now gets `SEAM FAIL` in its facts where the rank may
  have said OK, and a round opens the seam item (the exit code stays 0 without `--check`). Where no end frame
  was compared (step mode, or a clip that is no stated whole loop) the line gives the numbers and no verdict,
  `motion.seam.verdict` is `NONE` and a round opens nothing; `--check` in step mode no longer exits 1 on the
  seam. `--check --seconds <T>` in time mode gives a verdict as before. `--check LOOP LENGTH` is as it was.
- **`record.mjs --motion`, `--check` and `--game` print more lines** (the change per frame, `comb` / `PULSE` /
  `LARGE STEP`, the cadence lines above), and `--motion` in time mode renders one more frame. The facts file
  gains `motion.change`, `motion.seam.compared`, `motion.cadence.gif` and `outputs.strip`.
- **`round.mjs`**: the first open item on the first line, in the NEXT header and on the STATUS line ends at a
  word with "…" (90 characters at most, as before), and so do the 64-character short forms of the open list.
  `round.json` gains `bands`.
- Scripts run through a symlinked skill folder where they printed nothing.

### Known limits

What each measure passes without having looked is listed in `references/checks.md` §1.1. The limits most likely to
be met, and the ones found while this release was made:

- **Spread**: its default `cell` is 2 (`cell: 1` is a 1 px checker on every frame inside a stop and fails the
  `lone-px` look item there). Lamps, emitters and fx are not part of a spread. `spreadStops` counts frames on
  its `fps` (60): a clip captured at another rate samples it unevenly unless `fps` is the capture's.
- **Shaft bars and a repainted play plane**: the bars' cut is taken from the play plane when the frozen light is
  built. A layer repainted by rect afterwards does not move it, so a frame can depend on when the light was last
  built (measured: 19 px between a fresh page and a played one). A new `intensity` or colour rebuilds the frozen
  light: fade a shaft by walking `bars.length` down to 1, then switch the bars off. Length 0 means no end (the
  whole bar at its full level), so a fade that walks to 0 shows the bar on the frame it should be gone.
- **Casting layers that are repainted**: `casters` costs nothing per frame only while no member layer is
  repainted. A member repainted every frame costs about 2 ms a frame at 640 × 360 (measured in the one scene
  tried, which repaints its casting layers by rect every frame: up to 2.5 ms on its held frames, 4 to 6 ms inside
  a change of light). A rect edit of a casting layer walks every region of non-solid px that casting bodies
  enclose and that reaches within 24 px of the edit: about 0.02 ms for a pane, up to about 3.4 ms at 640 × 360
  for one as large as the layer (the CPU part, in Node).
- **The sky light of a split play plane** is still made from the first parallax-1 layer of the list alone, and a
  layer painted after the bake (`keep: true`) is not lit quite as the same art painted in the bake (measured:
  4.6 % of the px of one scene differ). Paint what matters to the light in the bake.
- **A cast shadow reaches 192 px at most** along the light, whatever `caster` and `length` say. That is as at a
  360 px short side (24 steps of a stride that follows the frame: 96 px at 320 × 180). `sun.cast.dist` sets it
  lower: `keyLight` writes 160 × cot(elevation) there, 92 px under a key at 60°. A form caster throws `caster` px
  at most (48 by default, less under a high key).
- **`transitionPalettes` knows no areas**: a merge can take the tone of a large flat area. Put such ramps in
  `keep`.
- **Kit figures** are not casters by an option; `keyLight({ actor })` is their only lever.

- **Lone px.** Deliberate motes, stars and sparks count as specks: a starfield can hold the item open, and a
  measured item cannot be ticked (`--early "why"`). The margin is thin: the cleanest shipped renders read up to
  0.12 % specks against the limit of 0.15 %, and stray px on 0.25 % of a frame were caught on 5 of 11 frames. The
  noisy side of the measure was made with seeded stray px and one stipple pattern, not with real light speckle.
- **The spread.** Two stops whose `shafts`, `well` or `sky.glow` shape differ rebuild the frozen background
  light on every run (the console says so once): a moving sun with shafts on needs a fixed `shafts.dir`. The
  second GI and bloom pass stay allocated until `dispose()` (9 MB at 320×176, 30 MB at 640×360). While it runs
  the frame costs 2.0 to 2.6 times a plain one on a still frame at 320×176; in the one 640×360 scene measured, a
  change of light averaged 19 to 21 ms a frame against 5.5 to 8.5 ms on its held frames (on a busy machine).
  `darkFar` does not ease during a spread. A figure that walks during a stop takes the pattern of the ground it
  passes. With an environment patch in force (`?env=`) the spread is expected not to work (read from the code,
  not run). Not checked: a context loss during a spread, a vertical camera move, the `low` tier. A palette swap
  costs the full second run.
- **Casting layers.** The option is not a default (a 0.2.0 scene with two parallax-1 layers would draw other
  bytes), and no check or console line says that a layer was left out: read `r.casterLayers.left`. Only
  parallax-1 layers can cast this way. The mask is one silhouette: a form caster in front of another shades it
  only by the depth-offset shadow. One `caster` cap serves every form caster of a frame. A pane that touches the
  edge of its wall still shows the wedge.
- **Shadows.** A mass taller than the cast cap throws only the cap (`keyLight({ caster })` raises it). A thin
  upright's shadow line is a half-tone band a few px wide (`sun.cast.spread: 0` gives a clean line). A figure of
  the figure kit is drawn with `occ: 0` and casts nothing; an actor made a caster also blocks every lamp.
- **Shaft bars.** They do not sway or drift. The cut follows `shafts.dir` or `sun.dir`, not `bars.dir`. In a
  scrolling scene a bar that crosses two planes breaks by the difference of their scrolls. A bar has no landing:
  the pool where it lands is a separate `env.areas` entry. Under a spread, in the one scene tried, the bars are
  stippled on the frames inside a stop and the page prints one console warning where the shaft comes on and
  goes off. Not rendered: `vary` and `z` in a page, `widen` beyond 0.07, a scene with no far layer.
- **Palettes for a transition** were tried on one real scene's colour lists (eight states of 258 to 762 colours):
  every state fitted 256, the farthest merge at Oklab 0.030, and without `keep` a large sky tone was merged into a
  cloud tone, as said above. Other scenes were not tried.
- **Lamp pools.** A pool cut into a few wide bands of its surface's own hue is not named by any check. Only a plan
  lamp placed on a pane or an opening is softened by the first pages; `createLamp` and `addLight` stay plain point
  lights unless given `soft: true`. `addLight` has no cone.
- **Figures.** A strip of face under a cap or hair with a dark brow band still passes as a face that reads; the
  face check reads value, not hue. The dog: `sleep` reads as a mound with a small head, `lie` is flat under 24 px,
  `scratch` is weak at every size; front and back views are not built; there are no transitions between
  stances; `act` and `idle` are not periodic, so a loop sets the pose fields itself. The dog is posed with
  `act()` and has no plan: `quadrupedPlan` refuses a `createDog` by name, and `createHero` drives one only with a
  plan of your own whose `apply()` calls `act()`. `ground` compares unlit tones. `createBiped`'s `add` callback
  sees the joints of the build before in its `'back'` layer.
- **Motion.** One px that travels 2 px passes its whole box. A hand-built mover with no box is measured by nothing
  (`movers UNVERIFIED`). With a moving camera no mover is measured. A turned edge is still a stair of whole px.
  The change report counts px for the whole frame, not per region, and `PULSE` reads a still camera only.
- **Seam.** Step mode cannot return to the start, so it gives the seam's numbers and no verdict: check a loop in
  time mode. `--check LOOP LENGTH` is printed only for a page that states its loop length.
- **Loops.** With `env.loop` set, the lamps' breath steps on a clock that is not wrapped at the loop: at 30 fps
  the second lap of a 20 s loop differed from the first on about a sixth of its frames. `layerStack`'s `apply()`
  hands every environment the same `fog.layers` object: writing one environment's haze changes all.
- **Repetition.** Only px-for-px copies are found, not scaled or mirrored ones.
- **Method.** No check reads the light of the whole frame, and nothing checks that the test strip was made. A
  `DECISIONS.md` left as the template reads as a still. The grey starter cannot pass the `sky-built` look item (it
  has no sky layer), and once its lantern is lit (`--step 130`) it fails `lamp-ramps`: its palette lacks the
  tones of the lantern's spill on the plane behind.
- **GIF.** A GIF at 30 fps still holds its frames 3 and 4 hundredths of a second in turn; `record` now judges the
  cadence for the GIF too and says which holds are uneven. 20, 25 and 50 fps are even.
- **Windows.** On Direct3D 11 the first load with an empty shader cache takes roughly 20 to 90 s (the GI programs
  compile slowly there), so `shot.mjs` can time out at its default: `--timeout`, or the `low` quality tier. Not
  fixed, and not testable on the machine this release was made on.
- **Replacing the `engine/` folder of a 0.2.0 project** was tried on the skill's own pages (the starter, the first
  pages and eleven scene pages of the test fixtures: 166 shots, 649 pictures, all the same bytes as on the 0.2.0
  engine) and on one real project, a 20 s loop at 640×360 that had changed its own copy of the engine to move its
  light: with this engine and the spread in place of that change, its held frames are the bytes it delivered, and
  the frames inside a change of light differ in which px have crossed. No other real project was tried. That an
  option left off draws 0.2.0's bytes was also checked on the test scenes, frame against frame with the 0.2.0
  engine.
- **Tested on** one machine: macOS 27 on Apple silicon, Node.js 26.13, headless Chrome 159, ffmpeg 9.1. On
  Node.js 24 the scripts' tests pass and five allocation tests of the motion kit fail (a number is boxed per tick
  on that V8). Node.js 22, the oldest version the README names, was not tried.

## 0.2.0

A release of fixes. 0.1.0 was used cold for a still, a loop, a small game and a character sheet, and what went
wrong in those builds was fixed: in the engine, in the scripts and in what the guidance tells a builder to do. No
script flag of 0.1.0 was removed or renamed; what changed is defaults, what the tools print, and how the engine
draws by default. "Upgrading from 0.1.0" below lists the changes of that kind that are known; a default or a printed
line not named there may have moved too.

### Light and shadow

- **Shadows follow the height of what casts them.** Every casting form used to throw the same length, so a tall
  mass and a 2 px bar threw one shadow, and a high key threw long ones. `keyLight()` now sets the throw from the
  key's elevation (a high key throws short) and each form throws as far as its own body runs along the light. New
  controls: `keyLight({ caster, throw })`, `sun.cast.casterThrow`.
- **A thin roof can shade what is under it.** A material with `cast: 'cover'` (`OCC_COVER`) shades everything within
  the cast length however thin the roof is.
- **A door or window painted on a casting body no longer leaves a lit hole in its shadow.**
- **One thin thing above a large form no longer puts the whole form in shade.** The cast length is counted from
  the surface that receives the shadow.
- **Short shadows have clean edges**: all umbra near the caster, soft only where the soft band is a whole px wide.
  `sun.cast.spread: 0` makes every edge crisp.
- **Lamp pools keep their colour.** The first frame's palette now holds what the key, each lamp and both together
  make of every material (`blockoutScene` returns it as `B.colors`), so a pool no longer breaks into rings of
  another hue. The palette recipe of `references/light.md` §14 was rewritten to match.
- **Lamps are lamps, not white discs.** A lamp's own glow now defaults to the 90 to 130 the guidance always asked
  for: a lit hanger's glass 110 (was 200), a bulb string 120 (was 170), a plan shape of role `light` 110 (was 220),
  the starter's lamp 110 with no bloom halo (was 230).
- **A lit window on a wall gets a soft pool.** The first pages make a plan lamp that sits on a pane or an opening a
  soft light, where a plain point light drew hard bands.
- **A sky is painted, not one fill**: a sky box of a plan is seven banded tones on its own layer.
- **No bright strip at the end of a level.** The rim light no longer treats the world's end as an open edge.
- **Reflections in a thin strip of water.** A reflection's swell no longer grows with its `stretch`, which tore
  banded reflections apart; `createReflection`'s `stretch` is documented.
- **A brief's `fill` means what it says.** `fill.near 0.2` used to become a near-black ambient without a word. The
  mapping is written where the brief is filled in, the default fill is 0.4 / 0.5 (was 0.2 / 0.3), and a plan with a
  near-black fill gets a `PLAN:` line.
- **Said out loud on the console, once:** a dither wide enough to stipple every lamp pool, and relief bumps too
  gentle to turn any normal (a face that will stay flat).

### Figures and motion

- **Small marks on a figure stop shimmering.** Body-plan figures now ride in whole px, so a buckle or a badge keeps
  one shape through a walk and a breath (the old ride: `smooth: true` on a biped or a quadruped,
  `gait: { smooth: true }` on a plan).
- **Front and back views are drawn, not squeezed.** Feet have a width across, a snout goes behind the head from
  behind and under the eye line from the front, eyes stay inside the head.
- **Crossing legs stay two legs**: the far limb of a thin pair is two tone steps down by default.
- **The contact shadow stays on the floor** instead of climbing the wall behind a figure.
- **More control over a body plan**: per-leg targets, a staggered stance, a bowed or S-shaped neck, one `scale`
  for the whole plan, a documented draw order for added parts.
- **A model sheet is checked view by view.** One rig drawn in four cells now reports a box per cell, and the figure
  check reads three more rules: the front shows both eyes and both legs and the back no face (`view-drawn`), thin
  limb pairs are told apart (`limb-split`), the body rides in whole px (`whole-px`).
- **A face lost under a cap is reported** instead of passing.
- **A resting four-legged body is seen to breathe**: a held 2 px lift of its back, where 1 px was invisible at 1×.
- **Smoke is a column, clouds are clouds.** Smoke and steam are one connected, tapering mass at every frame size;
  a `wisp` cloud is a tapered shape of staggered rows, where it was ruled bars.
- **Turning parts turn evenly and keep their edges.** `loopAngles()` gives a step count with an even cadence, and
  `turnArt` redraws the outline of each turned step. A steady turn with uneven holds says so once on the console.
- **`createWarp` fails loudly** on an axis and a pin that cannot work together, where it did the wrong thing in
  silence.
- **The game hero is not stuck, not cut and not jittering.** A level made from a plan turns a one-tile step into
  a slope, the body keeps 4 px from a closed world end (`END_MARGIN`, or `createTilemap({ inset })`), a body held
  against a wall stands idle, and the camera lands exactly on its clamp.

### Starting a project

- **A first page per deliverable.** 0.1.0 had one starter for everything: a game demo to take apart.
  `new-project.mjs --kind <still | loop | film | game | character | ui>` now copies a small page that runs at once
  on a template plan: the plan as a first lit frame, a loop with the plan's movers, a level with collision from
  the same plan and a hero that walks it, a model sheet under an even light, a UI over a backdrop. Without
  `--kind` you get the grey starter as before.
- **Reading fits the time for it.** `scripts/ref.mjs --route <kind>` prints what one deliverable reads, step by
  step, with sizes (9 to 66 KB a route), and `ref.mjs <file> <§>` prints one section. The Start table of
  `SKILL.md` names sections where 0.1.0 mostly named whole reference files, and says for each deliverable what it
  skips.
- **`DECISIONS.md` is read by its first words**: the Deliverable line starts with the kind, the Anchor line with
  `none` or a name.
- **The plan warns before the frame does.** `refkit.mjs plan` and `plan-check` print `PLAN:` lines for what a valid
  plan will still get wrong (planes that are slivers, a near-black fill, a figure under its size floor, what the
  first view of a scrolling scene holds). `plan --template --kind game` gives a level brief.
- **The grey starter passes every look item a round measures on it**, `shot.mjs --strict` and `rigid.mjs`: a dimmer
  lamp with more warm steps, a three-tone bank along the foot of the frame, coursed ground. It is still a grey
  blockout: `look.mjs` fails it on its flat bands, and it has no sky for the `sky-built` item.

### The look round and the hand-over (`round.mjs`)

- **Handing over is tied to the verdict.** `round.mjs --handover` is the one way to hand over. Before the capture
  mark it answers `HAND OVER REFUSED` with what is open (`--early "why"` goes through and records the reason); from
  the mark on it prints `HAND OVER: OK` and the first line of the notes. While a clock runs, a capture says first
  whether it is a `SAFETY COPY` or the `FINAL CAPTURE`: `record` (not with `--check` or `--dry-estimate`),
  `build-single`, and `shot` when `--out` lies under `out/`, `deliver/` or `dist/`.
- **The round knows what is being made.** `--kind`, or the first word of the Deliverable line, picks the look list
  and what is not judged: a still is not asked for motion, a game not for a seam, a character sheet gets no scene
  warnings.
- **No anchor is picked behind your back.** With none named there is none (0.1.0 chose a gallery picture and filled
  the numbers with comparisons against it). `--anchor auto` asks for the old pick; a gallery mood key (`--key`) is
  shown and never judged.
- **The verdict follows the frame.** A look list per deliverable stays open until each item is measured ok or
  ticked (`--look`, `--tick`); `NOT DONE` names what is open; once the build phase is over (`--complete`) the `DO`
  line is the first open item, whole.
- **New measured warnings**: a large mass in one light value, a lit side flat at the clamp, planes that are
  slivers, lamp pools the palette breaks, a named thing mostly in its own shadow, movers too faint to see, lone px
  over 1 %; for a game, what the first view holds and whether the hero walks the level with one direction held.
- **The clock is honest**: it never adopts another project's clock, a failed run uses no round number, and
  `--complete` ends the build phase at once (`--complete --undo` takes it back).
- **A region in intended shade is no longer "off"**: regions are compared with the lit tone the plan predicts.

### Capture and checks

- **`shot.mjs --strict`** is the one command for "no console or GL errors": exit 3 on a console error, an
  exception, a failed request or a GL error. Every run prints the four counts.
- **A game is shot while it plays**: in a game project `shot` and `round` step 60 ticks first (`--step 0` for the
  load frame); a UI project keeps its UI in the shot.
- **One figure verdict.** `shot --at` asks the page for the exact-mask figure check, where it used to cut the box
  in thirds and could contradict the round.
- **The MP4 keeps its colours.** The automatic upscale is even wherever an even factor fits (480×270 goes ×4, not
  ×3; a frame over 960 px on its longer side stays at ×1), an odd factor prints a warning, and
  `record.mjs --pix-fmt yuv444p` keeps full colour per px.
- **Motion is measured.** `record.mjs --check` and `--motion` report the cadence of held steps, movers too faint
  to see and small marks that change shape in place, and say `movers UNVERIFIED` for what no box names.
- **The seam check names a wrong length.** `record.mjs --check` on a clip that is not a whole number of the loops
  the page states (`loop` in the scene's `inspect()`) prints a `--check LOOP LENGTH` line. The guidance writes the
  check with the loop page's own length (`--seconds 8`), and a round reads the newest seam verdict wherever the
  guidance has it written: `out/`, `shots/`, `clips/`, `deliver/` or `dist/`.
- **`look.mjs` stops failing a subject for being itself.** How dark a scene is and how many hue families it has
  are notes, not failures; the last line names every metric outside its band.
- **The repeated-object check** was reworked for one-tone silhouettes, uneven frame sizes and paved ground, where
  it fired on flat ground and banded skies and missed rows of look-alike heaps.
- **`rigid.mjs`** on a page with no plane behind the play plane says `NO BACKGROUND` instead of `FAIL`.
- **`harness.mjs --strict`** also fails on GL errors. **`node-run.mjs --hold right --trace <n>`** walks a game
  with one direction held and shows where the hero stops.
- **`references/checks.md` §1.1 "Not seen"** lists, measure by measure, what each check passes without having
  looked.

### Upgrading from 0.1.0

Install the skill again the way you installed it, or replace the installed `pixelcore` folder by hand. The scripts
run from the skill, so they change at once. A project made with 0.1.0 holds its own copy of the engine and keeps
drawing as it did until you replace its `engine/` folder with `assets/engine/` of this version; with the old
engine in a project the new scripts still work, but a round cannot read the page's light and leaves parts of its
lamp check unread.

Scripts, changed defaults:

| what | 0.1.0 | 0.2.0 | to get the old behaviour |
|---|---|---|---|
| `round.mjs`, no anchor named | picked the closest gallery render | no anchor | `--anchor auto` |
| `round.mjs --key <gallery name>` | judged against it | shown, never judged | none |
| `round.mjs`, `shot.mjs` in a game project | tick 0 | 60 ticks first | `--step 0` |
| `round.mjs`, `shot.mjs` in a UI project | UI left out | UI kept | `--no-hud` |
| `round.mjs`, a round soon after the last | any note let it run | a note of three words or more; a fourth round in a row under a minute apart is refused (exit 2) | `--force` |
| `round.mjs --clock`, no clock in reach | read the last clock started on the machine | exit 2 | start a clock in the folder |
| `round.mjs --complete` | only marked the log | ends the build phase; exit 2 before any round | `--complete --undo` |
| `record.mjs` automatic MP4 upscale | 480×270: ×3 | even where one fits: ×4 | `--upscale 3` |
| `look.mjs` generic bands | hue floor 2.1 bits; dark share, true black, hue and saturated-hot px could fail | hue floor 1.5 bits; the four are notes and do not change the exit code | none |
| `rigid.mjs`, nothing behind the play plane | `FAIL`, exit 1 | `NO BACKGROUND`, exit 0 | none |
| `harness.mjs --strict` | console errors, failed requests | also GL errors | none |
| `refkit.mjs plan-check`, two motion rows for one shape and op | passed | exit 1: keep one row | none |
| `refkit.mjs plan --blockout` or `--sheet`, a scene wider than the frame | the centre of the scene | the plan's first view | `--cam <x>` |
| `rigid.mjs --json`, nothing behind the play plane | `pass: false` | `pass: null` | none |
| `round.mjs`, where a seam verdict is read | `out/`, `shots/` | also `clips/`, `deliver/`, `dist/` | none |
| a brief with no `fill` | 0.2 / 0.3 | 0.4 / 0.5 | write the fill |
| a brief shape of role `light` with no `emis` | 220 | 110 | write `emis` |

Scripts, output you may parse:

- `round.mjs`: the first line is `round N — kind: <kind> (<source>) — <clock> — <verdict>`; warnings that hold
  nothing back end in `[advice]`; the NEXT block gains READ and LIST lines and loses its `OPEN: n warning(s)`
  clause; `round.json` gains `open`, `look`, `advice`, `kindFrom`, `shares` and `planNotes`; `shots/LOG.md` gains
  lines that start `TICK`, `UNTICK`, `HANDOVER`, `HANDOVER EARLY` and `COMPLETE UNDONE`; each round writes more
  views (`prelut`, `material`, `normal`, `sun`, `shadow`); a fresh project shows several open look items and
  warnings that 0.1.0 never printed.
- `round.mjs` on a 0.1.0 project: a `DECISIONS.md` whose Deliverable line does not open with the kind is read by
  its wording, as a guess, and an untouched one reads as a still with no anchor. Put the kind first on the
  Deliverable line, or pass `--kind`.
- `look.mjs`: the last line still starts `look: PASS` or `look: FAIL`; the rest of it is worded differently.
- `shot.mjs`: every run prints its error counts; `--at` with `--box` writes one more file per box.
- `record.mjs`: new `CADENCE`, `movers`, `WARNING: reads-at-1x` and `--check LOOP LENGTH` lines, and a note on GIF
  delays at 30 fps. None changes the exit code. No `STILL MASS` line on a character sheet or a cropped clip. The
  facts file gains `look` and `unverified`.
- `rigid.mjs --json`: `pass` is `null` on `NO BACKGROUND`.
- Every script that opens a page passes Chrome's own `WebGL: …` warning lines on to stderr.
- `new-project.mjs` prints another list of next steps. The grey starter has a new fore layer and sets no
  `env.frame`.
- `refkit.mjs plan` and `plan-check`: extra `PLAN:` lines.

Engine, changed defaults (they apply once a project takes the new engine):

- **Cast shadows of forms are shorter and follow height.** `keyLight()` now also writes `sun.cast.casterDist` and
  `casterThrow`, so merging its patch replaces a `casterDist` you set before the merge: pass `keyLight({ caster })`
  or set it after. A thin roof that must shade what is under it needs `cast: 'cover'`. A thin upright that is not
  in line with the light can throw less than it did; an environment that sets `casterDist` itself and no
  `casterThrow` keeps the 0.1.0 sweep.
- **Lamps are dimmer**: a lit hanger's glass 110 (was 200), a bulb string 120 (was 170). Pass `emissive` to keep
  the old glow.
- **Figures**: body plans ride in whole px and breathe in held steps (for the old ride: `smooth: true` on
  `createBiped` or `createQuadruped`, `gait: { smooth: true }` on `createPlan`, where a top-level `smooth` is not
  read); the far limb of a thin pair is two steps down; the contact shadow is the lower half only
  (`shadow: 'full'`). The feet of a pair stand staggered at rest (`gait.stagger: 0` puts them side by side), feet
  are wider from the front and the back, and a plan with a snout has one more part, `snoutB`. `faceMask` cells are
  1 for skin and 2 for a line (they were all 1).
  `figureCheck` can fail where it passed, with lines that start `view-drawn:`, `limb-split:` or `whole-px:`.
- **Platformer**: the body stops 4 px inside a closed world end (`END_MARGIN: 0` for the old stop) and reports
  `idle` while held against a wall.
- **`createWarp` throws** on an unknown axis or pin and on a pin across the axis.
- **`turnArt`** draws different px at every angle that is not a quarter turn (`{ clean: false }` for the old px).
- **Smoke, steam and `wisp` clouds** have new shapes. `createJet` with the smoke or the steam preset draws stepped
  puffs (`puff: false` for the soft points of 0.1.0); `createPuffs` raises a `rate` too low to keep the column
  connected (`apart: true` keeps separate puffs). `wisp` has no way back.
- **Rim light**: a mass at the world's end loses the bright rim it had there.
- **`blockoutScene`**: a sky box is seven banded tones; build the palette from `B.colors` (a page that still builds
  it from `plan.palette.colors` alone sees the sky snap to fewer tones). Shapes marked `figure: true` never cast.
- **New console warnings**, each printed once: `[renderer] dither: …`, `[formRelief] bumps …`,
  `[painted] createPart …`, `[painted] createWarp.stretchTo …`. A check that fails on any console warning will
  see them.

### Known limits

What each measure passes without having looked is listed in `references/checks.md` §1.1. The limits most likely to
be met, and the ones found while this release was checked:

- **Lone px.** The round's `lone-px` item is open above 1 % of the frame. Six of the nine engine renders in the
  skill's own gallery read 1.4 to 2.0 % isolated px in `look.mjs` (the other three 0.8 to 1.0 %), so a frame can
  fail the item while looking like the gallery. A measured item cannot be ticked: before the capture mark the
  hand-over then needs `--early "why"`.
- **Lamp pools.** A pool cut into a few wide bands of its surface's own hue is not named by any check. Only a plan
  lamp placed on a pane or an opening is softened by the first pages; `createLamp` and `addLight` stay plain point
  lights unless given `soft: true`. On a first page, a lit pane on a casting wall can show a small stair-stepped
  dark wedge on the lit wall beside it; no check names it and its cause was not traced.
- **Shadows.** A mass taller than the cast cap throws only the cap (`keyLight({ caster })` raises it). A thin
  upright's shadow line is a half-tone band a few px wide (`sun.cast.spread: 0` gives a clean line).
- **Figures.** A strip of face under a cap or hair with a dark brow band still passes as a face that reads. The
  face check reads value, not hue.
- **Motion.** One px that travels 2 px passes its whole box. A hand-built mover with no box is measured by nothing
  (`movers UNVERIFIED`). With a moving camera no mover is measured. A turned edge is still a stair of whole px.
- **Seam.** A recording made without `--check` judges the seam by the size of its steps, so an exact loop with a
  part that turns in held steps can read `SEAM CHECK`, and a round then holds a seam item open. Run
  `record.mjs … --check` after it: the newest verdict is the one a round reads. `--check LOOP LENGTH` is printed
  only for a page that states its loop length.
- **Repetition.** Only px-for-px copies are found, not scaled or mirrored ones.
- **Method.** No check reads the light of the whole frame, and nothing checks that the test strip was made. A
  `DECISIONS.md` left as the template reads as a still. The grey starter cannot pass the `sky-built` look item (it
  has no sky layer). The round's first line and its STATUS line cut the first open item at a fixed length, in the
  middle of a word; the `DO` line and `--look` carry it whole. `look.mjs` names planes `bg1`, `bg2` where the
  round and the plan say `mid`, `far`.
- **From the fix records, not checked again for this release:** the untouched grey starter fails `lamp-ramps` at
  `--step 130`; a standing person's default breath is 1 px (the four-legged body's is 2); a GIF at 30 fps holds its
  frames 3 and 4 hundredths of a second in turn, which `record` says while `CADENCE` can still say OK.
- **Not tried:** replacing the `engine/` folder of a real 0.1.0 project with this engine (the 0.1.0 starter page
  alone was run on it: it loads and steps with no error).
- **Tested on** one machine: macOS, Node.js 26, headless Chrome 158, ffmpeg 9. Node.js 22, the oldest version the
  README names, was not tried.

## 0.1.0

The first public version: the skill as one folder with `SKILL.md` and 16 reference files, an engine of 146 plain
ES modules (WebGL2 and Web Audio, no dependencies), one grey starter project, Node scripts to plan from a picture
or a brief, serve, capture, record, run look rounds and check the result, and a labelled gallery.
