<p align="center"><img src="./docs/home/game/hero.webp" width="100%" alt="A whale swims past the great window of an aquarium hall under the sea, all in pixel art"></p>

<h1 align="center">Make a pixel-art game, even if you can't draw.</h1>

<p align="center">Tell your AI agent what you imagine. It makes the people, pets, places and clothes, ready to put into your game.</p>

<p align="center"><a href="#start-in-three-steps"><b>Start in three steps</b></a> &nbsp;·&nbsp; <a href="#everything-it-can-do">Everything it can do</a> &nbsp;·&nbsp; <a href="#what-it-costs">What it costs</a> &nbsp;·&nbsp; <a href="#for-ai-agents">For AI agents</a> &nbsp;·&nbsp; <a href="./README.zh.md">中文</a></p>

---

<p align="center"><img src="./docs/home/game/street.webp" width="100%" alt="People stroll along a street of small shops, past a golden statue on the corner"></p>

<p align="center"><b>Build a whole street, and let people live in it.</b><br>They walk, sit down and wave. This street is from the author's own game.</p>

## You say it, you get it

<table>
<tr><td width="50%"><img src="./docs/home/say_tea.webp" width="100%" alt="A girl in a red scarf drinks tea"></td><td><b>“Let this girl sit down and drink a cup of tea.”</b><br><br>One picture, about US$0.03.</td></tr>
<tr><td width="50%"><img src="./docs/home/say_restyle.webp" width="100%" alt="A schoolgirl becomes a neon hacker who walks"></td><td><b>“Turn her into a neon hacker, and let her walk.”</b><br><br>New clothes, new hair, same clean pixels.</td></tr>
<tr><td width="50%"><img src="./docs/home/say_bookbox.webp" width="100%" alt="A small book box in the morning, at sunset and at night"></td><td><b>“A little book box for my street: morning, sunset, night.”</b><br><br>Made by code, free.</td></tr>
</table>

## Everything it can do

<table>
<tr>
<td width="50%"><img src="./docs/home/characters.webp" width="100%" alt="Three characters walking"><br><a href="#1-characters"><b>1. Characters</b></a><br>Walk, run, wait, jump, and 14 everyday actions.</td>
<td width="50%"><img src="./docs/home/pets.webp" width="100%" alt="A dog, a cat and a piglet walking"><br><a href="#2-pets"><b>2. Pets</b></a><br>Dogs, cats, piglets, foxes, or your own.</td>
</tr>
<tr>
<td width="50%"><img src="./docs/home/game/park.webp" width="100%" alt="A waterfall in a park in the morning, at sunset and at night"><br><a href="#3-places"><b>3. Places</b></a><br>Morning, sunset and night, with moving water.</td>
<td width="50%"><img src="./docs/home/game/corner.webp" width="100%" alt="A bus, a food truck, an ice-cream stall and an apple tree on a street corner"><br><a href="#4-things-plants-and-small-animals"><b>4. Things</b></a><br>Furniture, stalls, vehicles, plants, small animals.</td>
</tr>
<tr>
<td width="50%"><img src="./docs/home/game/outfits.webp" width="100%" alt="One girl in ten different outfits"><br><a href="#5-paper-doll-clothes-that-change"><b>5. Paper doll</b></a><br>One body, clothes that change.</td>
<td width="50%"><img src="./docs/home/game/cafe.webp" width="100%" alt="A full café: people sit on chairs, bar stools and a sunken sofa"><br><a href="#6-people-and-furniture"><b>6. People and furniture</b></a><br>They sit on the chair, not in the air.</td>
</tr>
</table>

*Which pictures come with the kit? The characters, the pets and the water mill below. The street, park, café, library, home and outfits are screenshots of the author's own game: they show how far the same way of working can go. Their art is not in this repository.*

## Start in three steps

**1. Install it** in the AI agent you use (Claude Code, Cursor, Codex, Antigravity and others):

```bash
npx skills add cayden970207/nb3-pixel-craft
```

You only want a part of it? [Other ways to install](./docs/TECHNICAL.md#-installation--安装为-agent-skill)

**2. Say what you want**, in your own words. Copy one of these to begin:

> Use nb3-pixel-character-craft. Make a café barista with a green apron who walks in 8 directions. Tell me the price first.

> Use nb3-pixel-scene-craft. Show me the water mill, then turn it into a fishing village with a bridge.

> Use nb3-pixel-paperdoll-craft. Dress a figure from the samples and let it drink tea.

**3. Look, correct, continue.** The agent makes one small test first. You look at it and say what is wrong. Only then does it make the rest.

You need no drawing skill and no knowledge of 3D. You need an AI agent that can run programs on your computer. For painted pictures it also needs a way to Nano Banana 3: its own image tool, a key, or a web page where you save the pictures by hand.

---

## 1. Characters

<p align="center"><img src="./docs/home/characters.webp" width="70%" alt="Three characters walking"></p>

Give a photo, a drawing or one sentence. You get one figure that looks the same in every picture and moves cleanly.

**What a character can do**

| | |
|---|---|
| **Move** | walk, run, stand and breathe. Seen from the side also: jump |
| **Directions** | 8 (slanted view), 4 (from above), or left and right (from the side). The everyday actions: 2 or 4 |
| **14 everyday actions** | sleep in bed · nap on a desk · chat · argue · cheer and jump · drink tea · eat from a bowl · snack while standing · startle · sigh · bow · wave · stretch and yawn · clap |
| **Hold something** | a cup, a bowl or a snack in the actions that need it |
| **Look alive** | breathing, blinking and pauses, with exact numbers |
| **Change style** | the same body as schoolgirl, swordsman, knight, hacker, barista… |

**Five sizes**

| Name | One picture | The figure | Good for |
|---|---|---|---|
| `chibi_32` | 32 × 32 | 22–28 px tall | small, cute adventure games |
| `cozy_48` | 48 × 48 | 33–39 px | farm and village games |
| `studio_64` ⭐ | 64 × 64 | 54–59 px | life games. **Start here:** the actions, places, clothes and furniture are made for this size |
| `heroic_128` | 128 × 128 | 85–91 px | fighting and tactics, much detail |
| `side_chibi_64` | 64 × 64 | 54–58 px | games seen from the side |

**Ready to start from:** 12 finished figures, in modern city, eastern fantasy and western fantasy, each in the first four sizes. You change one of them instead of starting from nothing.

**Step by step**

1. You say who it is, from where one looks at it, and how large it is.
2. The agent makes **one picture** of the figure. You say yes, or what to change.
3. It makes **one direction** walking. You look at it again.
4. It makes the other directions. Left is the mirror of right, so you pay for 5 directions and get 8.
5. It cuts the pictures onto a clean pixel grid, joins them to one sheet and checks feet and edges.
6. Then the actions, one after the other.

**You get:** one PNG sheet with a clear background, and a small text file that tells your game the size, the rows and where the feet are.

**Cost:** first test US$0.05, a full walk in 8 directions US$0.15, one action US$0.03 to 0.05.

**Say for example:** *“Use nb3-pixel-character-craft. Here is a photo of my friend. Make her a studio_64 figure who walks in 8 directions and drinks tea. Test one direction first.”*

→ All rules and commands: [character skill](./SKILL.md) · [making somebody live](./references/living-motion-guide.md)

## 2. Pets

<p align="center"><img src="./docs/home/pets.webp" width="70%" alt="A dog, a cat and a piglet walking"></p>

| | |
|---|---|
| **Ready to use** | skeletons for cat, shiba dog, teacup piglet and fox. Three painted ones to start from: shiba, calico cat, piglet |
| **Your own animal** | seven sliders: head, length and roundness of the body, legs, muzzle, ears, tail. A corgi, a lop rabbit or a small deer takes about a second |
| **Move** | walk on four legs in the right order, run in bounds, wait with a wagging tail |
| **Directions** | 8 |
| **Size** | 64 × 64, the animal 31–44 px tall: right beside a `studio_64` person |

**Step by step:** choose the nearest animal → move the sliders → one picture to look at → one direction → the rest.

**Cost:** about US$0.15 for one pet that walks in 8 directions.

**Say for example:** *“Use nb3-pixel-character-craft. Make my corgi: short legs, big ears, white chest. It shall walk and run in 8 directions.”*

**Shall it do more than walk?** Sit down, lie down, sleep, eat, be stroked, each animal in its own manner: then let Nano Banana 3 design it freely first, without a skeleton. That way pets come out rounder and livelier. Three to four pictures, about US$0.10 for one pet; the walking legs are set by a tool of the skill, without another picture. → [Lovable pets, step by step](./skills/nb3-pixel-prop-craft/references/pets.md)

Birds, fish and crabs belong to [part 4](#4-things-plants-and-small-animals), whales too.

## 3. Places

<p align="center"><img src="./docs/home/game/park.webp" width="100%" alt="A waterfall in a park in the morning, at sunset and at night"></p>

A place is more than a picture. It has light, movement and ground that people can walk on.

**What a place can do**

| | |
|---|---|
| **Three times of day** | morning, sunset and night, each with real light and shadow. Windows and lamps light up in the evening |
| **Water** | ponds, canals, the sea, waterfalls, foam at the shore |
| **Wind and air** | leaves, flowers and flags move, smoke rises, petals fall |
| **Small life** | birds, butterflies, fireflies, a heron, boats that pass |
| **Ground to walk on** | the kit finds out where one can walk, steps and bridges included, and the way from here to there |
| **In front and behind** | people disappear behind houses, trees and lamps, pixel by pixel |
| **Seats** | everybody can sit down on a bench, at the right height, looking the right way |
| **Light on people** | they become darker at night and warmer beside a lamp |

**What you can build with**

- **Houses:** windows, doors, shop windows, balconies, awnings, flower boxes, chimneys, ivy, four kinds of roof. The shops can show bread, cake, books, lamps, fish, fruit, flowers, wine or yarn.
- **Street and garden:** lamps, benches, stairs, railings, stalls, bicycles, boats, laundry, strings of lights.
- **Nature:** cliffs, grass edges, waterfalls, open sea, flower beds, trees, reeds, water lilies.
- **30 finished things** that can be set down anywhere: lamps, benches, crates, barrels, a cart, a stall, pots, bushes, trees, rocks.

**One finished place comes with it: Heron Mill**

<p align="center"><img src="./docs/home/places.webp" width="70%" alt="A water mill from morning to night"></p>

It is made by code alone, without one paid picture. You run it once, you walk about in it, and then you change it piece by piece into your own.

**Step by step**

1. The agent starts Heron Mill, unchanged. You see that everything works.
2. You describe your place: what is the main thing in it, what has just happened there, who lives there.
3. It builds the shapes in grey. You look at sizes and ways.
4. It sets in finished things, and your own if you want some.
5. It makes one light completely. You look at it. Then the other two.
6. It adds movement, then the ground to walk on, and tests every seat and every way.
7. You open it in the browser and walk about.

**Another way:** you already have a grey 3D model or a flat plan? Then Nano Banana 3 can paint over it, tile by tile. You get one picture in one light. This way also exchanges one single thing in a finished picture.

**You need:** Blender 5.2 (free). Heron Mill takes about ten minutes of computer time. A large place of your own is real work, for the agent as well.

**Cost:** the first way free, painted things of your own about US$0.03 each. The second way about US$0.23 for a small picture (640 × 360), US$1.05 for a large one (1280 × 720), plus repairs.

**Say for example:** *“Use nb3-pixel-scene-craft. Run Heron Mill and show it to me. Then make it a seaside village with a small bridge and a tea stall, in morning, sunset and night.”*

→ [Scene skill](./skills/nb3-pixel-scene-craft/SKILL.md) · [all parts](./skills/nb3-pixel-scene-craft/references/kit-parts.md) · [movement](./skills/nb3-pixel-scene-craft/references/movement.md) · [ground to walk on](./skills/nb3-pixel-scene-craft/references/walkable.md)

## 4. Things, plants and small animals

<table><tr>
<td width="50%"><img src="./docs/home/game/corner.webp" width="100%" alt="A bus, a food truck, an ice-cream stall and an apple tree on a street corner"></td>
<td width="50%"><img src="./docs/home/game/home.webp" width="100%" alt="A home with a fireplace, a bathtub, rugs, a deck chair and a jukebox"></td>
</tr></table>

| You want | How it is made |
|---|---|
| **Furniture, stalls, vehicles, food, tools** | built as a shape by code, or painted, or both: the shape by code and the surface painted |
| **Plants and trees** | painted, because leaves made by code look like noise when they are small |
| **Birds, cats, crabs, penguins** | several poses drawn in one row become a loop |
| **Fish, jellyfish, turtles, rays** | one single drawing is bent by code until it swims |
| **Whales and dragons** | the way is described, but there is no ready tool for it |
| **A sheet of painted things** | cut into single clean pictures |
| **A sick picture** | blurred, pink edges, trembling, wrong size: repaired |

**Everything fits together:** one camera, one size (32 pixels are one metre, a person is 57 tall), one pixel grid, thin dark outlines, light from the upper left.

**Step by step**

1. You say what it is and how large it is in metres.
2. The agent builds the shape and shows it beside a person.
3. If you like, Nano Banana 3 paints the surface. The outline stays the same.
4. It comes back onto the pixel grid and is checked: clean edges, few colours, right size.
5. You see it at real size, enlarged, and in your place.

**Try it without a cent:** four painted poses of a duck become a walking duck, and one drawing of a koi swims. Both come with the kit.

**Cost:** by code free, painted about US$0.03 a picture. One picture can hold several things.

**Say for example:** *“Use nb3-pixel-prop-craft. Build a wooden book box for my street, 1 metre wide, and show it to me beside a person.”*

→ [Prop skill](./skills/nb3-pixel-prop-craft/SKILL.md) · [things](./skills/nb3-pixel-prop-craft/references/props.md) · [animals](./skills/nb3-pixel-prop-craft/references/animals.md)

## 5. Paper doll: clothes that change

<p align="center"><img src="./skills/nb3-pixel-paperdoll-craft/samples/in_a_game.gif" width="600" alt="A wardrobe in a game: every tap changes one piece of clothing"></p>

One body, and every piece of clothing is a layer of its own. Draw a sweater once, and it fits every pair of trousers, every step and every pose.

**What the paper doll can do**

| | |
|---|---|
| **Layers** | face, hair, top, trousers or skirt, shoes, hat, or one complete outfit |
| **Walk** | 8 directions, 8 pictures a step |
| **Poses from the front** | sit · drink · read · nap · lounge · reach · wave · crouch |
| **Poses from the back** | sit · work · reach high · bend · type · crouch · think · carry |
| **Build an action** | poses and seconds in a row: “sit 2.4, drink 1.2, sit 3.2” is a tea break. Everybody in your game can do it at once, whatever they wear |
| **Things in the hand** | a cup or a book, or your own. They follow the hand |
| **Skin** | fair, tan, brown, dark |
| **Your own body** | other proportions, or a figure you painted yourself |

**In the box:** the body with all 56 pictures and ten samples: a face, two hairstyles, a sweater, a T-shirt, trousers, a skirt, shoes, a cup and a book. They are plain on purpose. They show how it works, and you make your own wardrobe.

**A new piece of clothing, step by step**

1. You describe it: “a cream linen shirt with rolled sleeves under a sage-green apron”.
2. The agent orders **one picture** of it from all sides. You look at it.
3. It orders **one large picture** with the clothes in all 56 positions.
4. It takes the body away. What is left is the garment as a layer.
5. It checks every row and names the ones that have to be made again.
6. It puts the garment on the doll, with your other clothes, and lets it walk.

**Cost:** the samples free, a new piece US$0.05 (a top brings its shoes along).

**Say for example:** *“Use nb3-pixel-paperdoll-craft. Make a cream shirt with a green apron for my NPCs. It has to fit when they walk and when they drink tea. Tell me the price first.”*

→ [Paper doll skill](./skills/nb3-pixel-paperdoll-craft/SKILL.md) · [clothes](./skills/nb3-pixel-paperdoll-craft/references/clothes.md) · [actions](./skills/nb3-pixel-paperdoll-craft/references/actions.md) · [your own body](./skills/nb3-pixel-paperdoll-craft/references/own-body.md)

## 6. People and furniture

<table><tr>
<td width="50%"><img src="./docs/home/game/cafe.webp" width="100%" alt="A full café: people sit on chairs, bar stools and a sunken sofa"></td>
<td width="50%"><img src="./docs/home/game/library.webp" width="100%" alt="People read on wide wooden steps and at round tables in a library"></td>
</tr></table>

The hardest part of a cosy game: somebody sits down, and it looks right. The kit has the measures, the drawing order and a check.

**What fits together**

| | |
|---|---|
| **Seven pieces by code** | stool, chair, sofa, table, bed, counter, door, each from 8 sides |
| **Right height** | tables of measures for seat, table, counter, bed and door in four figure sizes. For the 64 size: seat 13 px, table 21, counter 25, door 58 |
| **In front and behind** | every seat has a back layer and a front layer. The arm rest covers the leg, the back rest covers the back |
| **Sit down and get up** | where to walk, how to turn, how long to wait, without sliding |
| **Two on a sofa** | how much room each one needs, and who is drawn first |
| **Cup, book, tool** | lie in the hand, and disappear behind the body when seen from the back |
| **Counters and doors** | the keeper behind, the guest before it, and people who really go through the door |
| **Your own chair** | one picture and two points: where one sits, where it touches the floor. You see at once a figure sitting on it |
| **A check** | finds who floats, sinks, sits beside the seat, looks the wrong way, or stands inside a table |

**Step by step**

1. Place the furniture, with the plain grey figure first.
2. Run the check until it says “all good”.
3. Put clothes on the figure. Nothing moves.
4. Look at it three times enlarged. The check knows places, not beauty.

**Cost:** free, everything here is made by code.

**Say for example:** *“Use nb3-pixel-paperdoll-craft. Here is a picture of my armchair. Fit it to my figure, let two people sit in the room, and check that nobody floats.”*

→ [People and furniture, the whole guide](./skills/nb3-pixel-paperdoll-craft/references/figures-and-objects.md)

---

## Put it into your game

| | |
|---|---|
| **Figures, pets, clothes, things** | PNG with a clear background. Exact settings for [Godot, Unity, Phaser and RPG Maker](./references/engine-import-guide.md) |
| **Places** | run in the browser at once. For other engines the pictures, depth and ground are plain files with a [described format](./skills/nb3-pixel-scene-craft/references/walkable.md#7-into-a-game) |
| **All together** | `studio_64` figures, paper dolls, places, things and furniture have the same size and the same view, so they go into one game without any change |

## What it costs

The kit is free. You pay only for pictures that Nano Banana 3 paints, at your own account, about US$0.025 each.

| | Pictures | About |
|---|---|---|
| First test of a character: design and one direction | 2 | US$0.05 |
| Character, walks in 8 directions | 6 | US$0.15 |
| Character, walks, runs and waits in 8 directions | 16 | US$0.40 |
| Character seen from above, walks in 4 directions | 4 | US$0.10 |
| Character seen from the side, one movement | 2 | US$0.05 |
| Pet, walks in 8 directions | 6 | US$0.15 |
| Pet, designed freely, with sitting, lying and sleeping | 3–4 | US$0.08–0.10 |
| One everyday action | 1–2 | US$0.03–0.05 |
| New piece of clothing | 2 | US$0.05 |
| Painted thing | 1 | US$0.03 |
| Place made by code, sample clothes, furniture | 0 | free |

The large size `heroic_128` needs twice as many pictures for each direction. Sometimes a picture fails and has to be made again. Your agent has to tell you the price before it orders anything.

## What it cannot do yet

- It makes pictures and movement. It does not write the rules of your game.
- Painted clothes can sit in the four slanting directions only.
- The paper doll has no lying pose. A single character has one, in the action “sleep in bed”.
- The guide figures of the 14 actions were redrawn not long ago. Since then only the tea has been painted over for real. Test one direction first with the others.
- Seated figures were tried in the 64 size. For the other sizes the measures are calculated.
- Three lights are proven for places outdoors. Rooms at night need more tries.
- An image model makes mistakes. That is why there is a test first, and why you should look yourself.

## For AI agents

You are the agent that reads this for somebody? Do it like this.

**1. Choose the skill, and read its `SKILL.md` completely before you start.**

| The user wants | Read |
|---|---|
| a person, a four-legged pet, walking, running, an everyday action | [`nb3-pixel-character-craft`](./SKILL.md) |
| a whole place, light, water, ground to walk on | [`nb3-pixel-scene-craft`](./skills/nb3-pixel-scene-craft/SKILL.md) |
| one thing, a plant, a bird, a fish, a picture to repair | [`nb3-pixel-prop-craft`](./skills/nb3-pixel-prop-craft/SKILL.md) |
| clothes that change, an action for everybody | [`nb3-pixel-paperdoll-craft`](./skills/nb3-pixel-paperdoll-craft/SKILL.md) |
| people on chairs, at counters, in doors | [`figures-and-objects.md`](./skills/nb3-pixel-paperdoll-craft/references/figures-and-objects.md) |

**2. Rules for all of them**

- Say how many pictures you want to order and what they cost. Wait for a yes.
- One small test first, then the rest.
- Never write into the folder of the skill. Work in a folder of the user's project.
- Send only pictures to the image model that the user owns or may use. Never those of another game.
- A key stays in a file outside the project. Never print it, never commit it.
- Never enlarge, turn or smooth a finished pixel picture. Whole pixels only.
- Run the checks, then look at the result yourself, three times enlarged. Say what you did not check.

**3. The usual order for a new game**

1. One character in `studio_64`, one direction, until the user likes it.
2. The starter place, then the user's own place.
3. The character walks about in that place.
4. Furniture and things, then sitting down.
5. Clothes, pets and actions for everybody.

**4. Try it without a key:** the starter place, the paper doll with its samples, the duck and the koi, the furniture and all tests. The commands are in the [technical guide](./docs/TECHNICAL.md).

## License

Pictures are [CC0](./LICENSE): use them in your game, free, no credit needed. Code and text are MIT.

Not free, only to look at, all rights reserved: the screenshots of the author's game, which are all pictures in `docs/home/game/` and `skills/nb3-pixel-paperdoll-craft/samples/in_a_game.gif`.

*This repository used to be called `nb3-pixel-character-craft`. Old links still work, and nothing you installed has to change.*
