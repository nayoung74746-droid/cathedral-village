# Technical guide

Everything behind the [front page](../README.md): body sizes, directions, cards, tools, budgets, commands and the history of the versions.  
[首页](../README.zh.md)背后的全部细节：体型、方向、卡片、工具、预算、命令和版本纪录。

Commands are run from the top folder of the repository.

---

> **Part of the [☕ Pixel Barista](https://github.com/cayden970207/pixel-barista) curated pixel-art game craft collection.**  
> **🏠 V3.1 (`v3.1.0`) — One Repository, Four Pixel Skills! Characters & pets · whole living scenes · props, plants & small animals · paper dolls. One `git clone` gives you all of them, or take just one.**  
> **V3.1 全新：四个像素技能搬进同一个家！角色与宠物 · 会动的整张场景 · 道具植物小动物 · 纸娃娃换装。一次 `git clone` 全部带走，也可以只装其中一个。老用户 `git pull` 即可，原来的角色技能一个文件都没有搬动。**  
> **V3 (`v3.0.0`) — Now Supporting Humanoids AND 🆕 Non-Human Parametric 8-Dir Quadruped Pets (`quad_iso8` — Dogs, Cats, Teacup Piggies, Spirit Foxes + Live Agent Anatomy Sliders!) alongside `iso8` · `topdown4` · `side2` (2D Side-Scroller Chibi)!**  
> **Pick a Studio Style Starter → Restyle into Your Character or Pet in Nano Banana 3 → Stamp onto 100% Clean-Room CC0 2-Bone IK Mannequins → Native-Pitch Extract & Auto-Mirror into a Game-Ready Sprite Sheet for Godot 4 / Unity / Phaser 3 / RPG Maker.**  
> **V3 重磅升级：正式迈入「非人类 8 向像素生物」时代！新增参数化四足 4-Leg 2-Bone IK 引擎（内置 `cat_chibi` / `dog_shiba` / `teacup_piggy` / `fox_spirit` 四大物种白模），并支持 Agent 按物种特征实时调参（头身比/身长/胖瘦/腿长/吻部/耳/尾）1 秒现算专属白模，彻底告别“猫套狗骨架、宠物猪变农场猪”！**

---

## 🫀 What's New in **V3.1** (`v3.1.0`)?

1. **🏠 One home**: the scene skill (now **V7.0**), and the new prop and paper-doll skills live in `skills/`. `studio_64` characters, paper dolls, props and scenes share one scale (a person is 57 px tall, 32 px are one metre), one ground row and one camera, so a character, a chair and a street from different folders fit together at once.
2. **🫀 [Living Motion Guide](../references/living-motion-guide.md)** for characters: exact walk and run speeds of every archetype, breathing and blinking, how to sit on a chair without floating, actions as *poses × rhythm × a thing in the hand*, and the mistakes no QC number finds.
3. **🧩 Claude Code plugin marketplace**: add the repository once, then install all four skills or one.

![Heron Mill at night: somebody walks from the jetty to a bench and sits down](../skills/nb3-pixel-scene-craft/samples/heron_mill_walk.gif)

*Heron Mill, the starter place of the scene skill, built, lit and animated by code. The walker wears clothes from the paper-doll skill, warms up under the lamp and sits down on a real seat.*  
*鹭鸶磨坊：场景技能自带的示范地图，搭建、打光、动画全部由代码完成。走路的人穿的是纸娃娃技能的衣服，走到路灯下会被照亮，还会在长椅上坐下。*

---

## 🐾 What's New in **V3** (`v3.0.0`)?

1. **🐾 Non-Human 8-Direction Parametric Quadruped Suite (`quad_iso8` / `quad_pet_64`)**:
   - **True 4-Leg 2-Bone IK Quadruped Gait Engine (`tools/build_quad_mannequins.py`)**: Classic **4-beat lateral walk (`RR → RF → LR → LF`)** with straight weight-bearing front stance, realistic **forward-bent lifting front wrists (`>`)**, smooth digitigrade hind extension, `0.00px` horizontal head/eye wobble, playful bounding gallop (`run`), and wagging-tail breathing (`idle`).
   - **4 Bundled CC0 Species Presets (12 new sheets · 768 frames · `0` clips)**:
     - **`cat_chibi`**: Flat mochi face (zero dog snout!), plump fluffy body, dainty paws, long 4-segment J-curved swaying cat tail.
     - **`dog_shiba`**: Protruding cute dog muzzle, upright pointed ears, sturdy legs, raised curled/wagging tail.
     - **`teacup_piggy`**: Big chibi baby head, compact round potato body, ultra-short `5px` baby trotters, wide button snout, floppy ears, springy curly corkscrew pigtail.
     - **`fox_spirit`**: Sleek pointed snout, tall fox ears, agile legs, extra-long plush sweeping fox tail.
   - **🎛️ Live Agent-Adaptive Anatomy Sliders CLI**: Pass `--head-scale`, `--body-length`, `--body-chub`, `--leg-length`, `--muzzle-scale`, `--ear-scale`, `--tail-scale` to compile a custom-fitted 8-dir CC0 rig for **ANY** 4-legged animal (corgis, lop bunnies, munchkin cats, baby deer!) in 1 second!
   - **Same 37.5% Cost Savings**: Generate **ONLY 5 canonical `4:3 2×4` directions (`S, SE, E, NE, N`)** → auto-mirror `NW, W, SW`!
2. **🔬 V3 Zero-Jitter Fixed-Slot `200×150` Extractor + Pink-Safe Chroma Key**:
   - `extract_nb3_strip.py --archetype quad_pet_64` preserves pastel-pink piggies & rosy cheeks cleanly (`0.00%` magenta leak, `0` clips), clears enclosed belly/between-leg gaps, and uses exact zero-shift native slot mapping so fluffy cheeks & long tails never trigger artificial wobble!
3. **⭐ 3 New Clean-Room Quadruped Style Starters**: Bundled in `starters/quad_pet_64/` (`shiba_inu`, `calico_cat`, `teacup_piggy` — 1:1 transparent PNG + `512×512 #FF00FF` NB3 cards).

---

## 🐾 1. V3 Highlight — Non-Human Parametric Quadrupeds (`quad_iso8` / `quad_pet_64`)

### 1 Procedural CC0 Engine → 4 Distinct Animal Morphs (`cat_chibi` · `dog_shiba` · `teacup_piggy` · `fox_spirit`)
![V3 CC0 Parametric Quadruped Species Mannequins](../samples/gifs/demo_quad_species_mannequins.gif)

### Multi-Species Live NB3 Proof (**`0.00%` Leak** · **`0` Clips** · True 4-Beat Walk · Pink-Safe Chroma Key)
Watch **1 single CC0 quadruped engine** produce a Golden Shiba Inu, a Round Fluffy Calico Cat, and a Squishy Teacup Pet Piggy — each preserving its authentic species anatomy!

![V3 Non-Human Quadruped Trio Live Showcase](../samples/gifs/demo_quad_pets_showcase.gif)

### Why Agent-Adaptive Anatomy Sliders Matter: Farm Piggy vs. Teacup Pet Piggy
When a user asks for a cute teacup pet piggy, the Agent automatically dials `--head-scale 1.14 --body-length 0.72 --leg-length 0.62 --tail curly_loop` to synthesize a compact baby-piggy rig in 1 second before calling NB3:

![V3 Agent-Adaptive Rig Sliders Proof: Farm Pig vs Teacup Pet Piggy](../samples/gifs/demo_quad_piggy_morph_ab.gif)

---

## 🍄 2. V2 Highlight — 2D Side-Scroller Chibi Suite (`side2` / `side_chibi_64`)

### 100% Clean-Room CC0 4-Cycle Mannequins (`Idle · Walk · Run · Jump`)
![V2 CC0 2D Side-Scroller Chibi Mannequins](../samples/gifs/demo_side2_mannequin_cycles.gif)

### Multi-Character Live Proof (Only **2 NB3 Calls/Char** · **`0.00%` Leak** · **`< 1%` Head Boil** · `180ms/f`)
Notice how passing one verified `side2` sprite as the **Art Style Master** locks bright porcelain skin, rosy blush, glossy horizontal hair highlights, tiny neutral closed dot mouths, and **1px pure black (`#000000`) outer outlines** across completely different hairstyles (long wavy hair, side-swept hoodie dev, wild curly halo!):

![V2 side2 3-Character Live In-Place Showcase](../samples/gifs/demo_side2_trio_showcase.gif)

![V2 side2 Multi-Character Frame Breakdown](../samples/side2/showcase_side2_trio.png)

---

## 📦 What's Included in V3? / 你安装后会拿到什么？

Everything below is **100% clean-room original**, bundled right inside this repository (procedural CC0 mannequins, zero 3D-to-pixel blur, ready for commercial indie games):

| Module | What You Get in V3 | License |
|---|---|---|
| **⭐ `starters/`** | **15 Studio-Grade Style Starters** (`12 humanoid: 4 archetypes × 3 styles` + **`3 V3 quadruped pets: Shiba Inu, Calico Cat, Teacup Pet Piggy`** + 2 bonus Xianxia `64×64` starters), each with a 1:1 transparent PNG & ready-to-drop `512×512 #FF00FF` NB3 card | **CC0-1.0** |
| **🦴 `mannequins/`** | **40 Procedural CC0 2-Bone IK Mannequin Sheets (1,952 frames total, `0` clipping!)** covering **Humanoid `iso8` + `topdown4`** (`V5.3` 24 sheets), **2D Side-Scroller `side2`** (`side_chibi_64`, 4 sheets), AND **🆕 V3 Parametric Quadruped `quad_iso8`** (`cat_chibi / dog_shiba / teacup_piggy / fox_spirit`, 12 sheets + 60 `200×150` `2×4` cards!) | **CC0-1.0** |
| **🎭 `mannequins/actions/`** | **14 Universal Everyday NPC Action Skeletons** (`studio_64`, 2-dir & 4-dir, 4-frame loops — sleeping, tea-toasting, eating, chatting, arguing, bowing, clapping, waving, stretching, etc.) with strict `propScope` rules (zero furniture baked in!) | **CC0-1.0** |
| **🛠️ `tools/`** | **7 Zero-Setup Python CLI Scripts** (`uv run --with pillow --with numpy`): V5.3 humanoid generator (`build_mannequin_library.py`), V2 `side2` generator (`build_side2_mannequins.py`), **🆕 V3 Agent-Adaptive Parametric Quadruped CLI (`build_quad_mannequins.py`)**, V3 native-pitch + pink-safe fixed-slot extractor (`extract_nb3_strip.py`), stabilizer & gait QC (`stabilize_strip.py`), and auto-mirroring sheet assembler (`assemble_sheet.py`) | **MIT** |
| **🆕 `skills/`** | **3 complete sister skills**: living scenes with a finished starter place and 30 ready props, single props / plants / small animals, and a paper doll with a body and ten sample pieces. Each with its own `SKILL.md`, `LICENSE` and samples | **MIT** code · **CC0-1.0** art |
| **📖 `SKILL.md` & `references/`** | **Full V3 Agent Runbook** (4-question onboarding, Pilot Gate, Agent-Adaptive Species Morph Protocol, Mode A Auto + Mode B Web Relay), battle-tested NB3 prompt cookbook (`prompt-templates.md`, incl. **Templates S1/S2 & Q1/Q2**), Godot 4 / Unity / Phaser 3 / RPG Maker import cheat sheet (`engine-import-guide.md`), and **🆕 V3.1 living-motion guide** (`living-motion-guide.md`) | **MIT** |
| **🖥️ `viewer/index.html`** | **Interactive Local Browser Viewer** with strict integer pixel scaling, starter prompt copier, 8-dir compass inspector, and playable WASD courtyard sandbox | **MIT** |

---

## 🦴 2. CC0 Original 8-Direction Isometric 2-Bone IK Mannequins (`iso8`)

All 8 isometric directions (`S, SE, E, NE, N, NW, W, SW`) built with an analytic **V5.3 2-Bone IK gait engine** (Richard Williams Contact / Down / Passing / Up curves, heel-strike/toe-off, `0.00px` horizontal head/eye stability with gentle `1–2px` vertical bob, symmetric `1px` `S / N` arm-torso & inner-thigh seams, relaxed curved-elbow arm swing, and 4-tone left/right limb coding so Nano Banana 3 never confuses left vs. right limbs).  
**Only 5 canonical directions (Gold) need NB3 generation — the 3 mirrored directions (Mint) are generated automatically by `assemble_sheet.py`, saving 37.5% generation cost!**

![Isometric 8-Direction CC0 Mannequin Walk and Run Compass](../samples/gifs/demo_iso8_compass_walk.gif)

---

## 📊 3. All 5 Iconic Game Body Archetypes (`32 / 48 / 64 / 128 / Side-64`)

Never blindly upscale or downscale one skeleton! Each resolution tier and perspective has its own anatomically tailored proportions, virtual grid density (`>= 10.6×` real pixels per virtual pixel at NB3 2K), and resolution-aware facial detail budget:

![4 Body Archetypes Live CC0 Mannequin and NB3 Stamped Walk](../samples/gifs/demo_4_archetypes_ik_walk.gif)

| Archetype | Perspective(s) | Cell | Char Height | Proportions | Reference Games | Recommended NB3 Card (2K) |
|---|---|---|---|---|---|---|
| **`chibi_32`** | `iso8`, `topdown4` | `32×32` | `22–28px` | `~1.8` heads | Handheld creature-collecting & adventure RPGs | **`4:3 2×4`** `104×78` (`22.2×`) ⭐ |
| **`cozy_48`** | `iso8`, `topdown4` | `48×48` | `33–39px` | `~2.2` heads | Farm life, small-town stories, shop-keeping adventures | **`4:3 2×4`** `140×105` (`16.5×`) ⭐ |
| **`studio_64`** ⭐ | `iso8`, `topdown4` | `64×64` | `54–59px` | `~2.7` heads | Isometric life sims, modern retro JRPGs | **`4:3 2×4`** `180×135` (`12.8×`) ⭐ |
| **`heroic_128`** | `iso8`, `topdown4` | `128×128` | `85–91px` | `~3.7` heads | Tactics RPGs, HD-2D adventures, gothic action | **`16:9 1×4`** `h0+h1` `256×144` (`10.6×`) ⭐ |
| **`side_chibi_64`** | `side2` | `64×64` | `54–58px` | `~1.8` heads | 2D Side-Scroller Chibi MMO/Platformer | **`16:9 1×4`** `192×108` (`13.3×`) ⭐ |
| **`quad_pet_64`** 🆕 | **`quad_iso8`** | `64×64` | `31–44px` | Parametric Morph | Cats, Dogs/Shibas, Teacup Piggies, Spirit Foxes, Custom 4-Leg Pets | **`4:3 2×4`** `200×150` (`11.5×`) ⭐ |

---

## ⭐ 4. 12 Studio-Grade Style Starters (`4 Archetypes × 3 Art Styles`)

Stop fighting pure text prompts to get clean pixel craft. Pick any bundled starter card (`starters/<arch>/<style>_nb3_card.png`), drop it into Nano Banana 3 to redesign hair/outfit/palette into your own character, and keep 100% identical studio pixel quality:

![4 Archetypes x 3 Style Starters](../starters/showcase_style_starters_4x3.png)

---

## ⚡ 5. End-to-End Proof: Starter → 1-Prompt Cyberpunk Restyle → 8-Frame Live Walk

Watch how our cozy **Tokyo Schoolgirl starter** transforms into a **Cyberpunk Neon Hacker Girl** in a single prompt (`0.10%` leak), then locks onto our **CC0 2-Bone IK mannequin** (`0.04%` leak) for a zero-wobble 8-frame isometric walk:

![Cyberpunk End-to-End Animated Demo](../samples/gifs/demo_restyle_cyberpunk_walk.gif)

![Cyberpunk End-to-End Story Breakdown](../samples/restyle_case_cyberpunk/showcase_cyberpunk_restyle_story.png)

---

## 🎮 6. Complete Playable Top-Down 4-Direction Suite (`topdown4`)

Need a classic 4-direction RPG (`S / E / N / W`) instead of 8-dir isometric? Generate **only 3 canonical directions (`S / E / N` = 3 NB3 calls via `2×4`)** — `W` is auto-mirrored from `E` cleanly (`0.00%–0.26%` leak, `0.0px` horizontal head wobble):

![Top-Down 4-Direction Animated Demo](../samples/gifs/demo_topdown4_playable.gif)

![Top-Down 4-Direction Showcase](../samples/topdown4/showcase_topdown4_poster.png)

---

## 🎭 7. 14 Universal Everyday NPC Action Skeletons (`mannequins/actions/`, CC0)

Make towns, teahouses, taverns, and classrooms feel genuinely alive without drawing bespoke animations per NPC. Every template strictly separates character pixels from scene furniture (`propScope: none` or `handheld`-only) so NPCs slot right behind Y-sorted tables and chairs:

![Universal Everyday NPC Actions Animated Demo](../samples/gifs/demo_universal_actions.gif)

From the card to a painted figure in one order (about US$0.025), cut by `extract_nb3_strip.py`, nothing retouched / 从卡片到成品只生了一张图，切出来没有修过：

![Drinking tea: grey card and painted figure](../samples/gifs/demo_action_tea_painted.gif)

**And with furniture** / **放进家具里**: walk in, sit down, drink, get up. The same places first with the grey figure, then dressed. [How it works / 说明](../skills/nb3-pixel-paperdoll-craft/references/figures-and-objects.md)

![The grey figure uses a chair](../skills/nb3-pixel-paperdoll-craft/samples/room_grey.gif)
![The same room with dressed paper dolls](../skills/nb3-pixel-paperdoll-craft/samples/room_dressed.gif)

**The paper doll in a real game** / **纸娃娃用在真正的游戏里**: tap a piece, one layer changes, the figure keeps walking. 点一件换一件，人物照样在走。

![A wardrobe in a game made with the paper-doll method](../skills/nb3-pixel-paperdoll-craft/samples/in_a_game.gif)

*A screenshot to look at. The clothes, hair and rooms in it belong to that game and are not in this repository; what you get here are ten simple sample pieces and the tools to make your own.*  
*这张只供观看：里面的衣服、发型和场景属于那个游戏，仓库里没有；这里提供的是 10 个简单样品和自己制作的工具。*

| Action ID | Label | Directions | `propScope` | NB3 Calls |
|---|---|---|---|---|
| `uni_sleep_bed` | 🛏️ Sleep in Bed (Breathing) | 2-dir (`SE/SW`) | `none` | 1 |
| `uni_nap_desk` | 💤 Nap on Desk | 4-dir (`SE/SW/NE/NW`) | `none` | 2 |
| `uni_chat` | 💬 Casual Conversation | 4-dir (`SE/SW/NE/NW`) | `none` | 2 |
| `uni_argue` | 💢 Heated Argument | 4-dir (`SE/SW/NE/NW`) | `none` | 2 |
| `uni_happy` | 🎉 Happy Cheer / Jump | 2-dir (`SE/SW`) | `none` | 1 |
| `uni_toast_tea` | 🍵 Seated Tea Toast | 4-dir (`SE/SW/NE/NW`) | `handheld` | 2 |
| `uni_eat_bowl` | 🍚 Seated Eating Bowl | 4-dir (`SE/SW/NE/NW`) | `handheld` | 2 |
| `uni_snack` | 🍡 Standing Snack | 2-dir (`SE/SW`) | `handheld` | 1 |
| `uni_surprised` | ❗ Surprised Startle | 2-dir (`SE/SW`) | `none` | 1 |
| `uni_sad_sigh` | 😔 Sad Sigh | 2-dir (`SE/SW`) | `none` | 1 |
| `uni_bow_greet` | 🙏 Respectful Bow / Salute | 2-dir (`SE/SW`) | `none` | 1 |
| `uni_wave_beckon` | 👋 Wave & Beckon | 2-dir (`SE/SW`) | `none` | 1 |
| `uni_stretch_yawn` | 🥱 Stretch & Yawn | 2-dir (`SE/SW`) | `none` | 1 |
| `uni_clap_cheer` | 👏 Clap & Applaud | 4-dir (`SE/SW/NE/NW`) | `none` | 2 |

![Studio 64 Xianxia Benchmark and Universal Actions](../samples/xianxia_showcase/showcase_xianxia_studio64_display.png)

---

## ⚡ 3-Step Ultra-Simple Workflow & Generation Budget

### 💬 Copy-Paste Agent Prompts (Just Say This After Installing!)
- **🆕 2D 横版萌系角色（仅 2 次生图！）**：*"用 `nb3-pixel-character-craft` 的 `side2`（`side_chibi_64`）横版萌系档，把我的角色照片做成横版萌系的左右双向行走精灵表（纯黑 1px 外描边 + 对称 1px 轻弹），导出一张 `180ms/帧` 原地行走 GIF 给我看！"*
- **试水体验（仅 2 次生图）**：*"用 `nb3-pixel-character-craft`，拿 `studio_64` 的东方仙侠母版改成一个白发红衣女剑客，先试跑 1 个方向的走路动画给我看看。"*
- **俯视 4 向咖啡师（3 次生图，56–59px 顶配档）**：*"Use `nb3-pixel-character-craft` to restyle the `studio_64` `jp_urban` starter (keep full 56–59px height & 2×3 jewel eyes!) into a café barista and generate a complete `topdown4` 4-direction walk spritesheet for Godot 4."*
- **等距 8 向 + 日常动作**：*"用 `nb3-pixel-character-craft`，把我的角色图套上 `studio_64` 的 `iso8` 8向行走，再配一个坐桌喝茶和聊天通用动作。"*
- **🆕 整张会动的场景（不花生图费！）**：*"用 `nb3-pixel-scene-craft`，先把自带的 Heron Mill 跑一遍给我看，再把它改成一个有小桥和茶摊的海边村子，要早、夕、夜三种光。"*
- **🆕 One prop**: *"Use `nb3-pixel-prop-craft` to build a wooden book box for my isometric street, 1 m wide, and show it to me next to a person."*
- **🆕 纸娃娃换装**：*"用 `nb3-pixel-paperdoll-craft`，给我的 NPC 做一件奶油色衬衫配绿围裙，走路和坐着喝茶都要合身。先告诉我要花多少钱。"*

| Target Output | Canonical Dirs Generated | Auto-Mirrored Dirs | Total NB3 Calls (**V2 ⭐**) | Legacy `h0+h1` |
|---|---|---|---|---|
| **🆕 Complete `side2` Walk / Run / Jump / Idle** (L+R × 4f) | `R` (1 dir, `1×4` card) | `L ← R` | **1 call** *(+1 `ref1`)* | — |
| **Pilot Check** (`ref1` restyle + 1 dir 8-frame `iso8`/`topdown4` walk) | `1` dir (`2×4` card) | — | **2 calls** | 3 calls |
| **Complete `topdown4` Walk / Run / Idle** (4 dirs × 8 frames) | `S, E, N` (3 dirs) | `W ← E` | **3 calls** | 6 calls |
| **Complete `iso8` Walk / Run / Idle** (8 dirs × 8 frames) | `S, SE, E, NE, N` (5 dirs) | `NW←NE`, `W←E`, `SW←SE` | **5 calls** | 10 calls |
| **Universal Everyday NPC Action** (`studio_64`, 4 frames) | `SE` (2-dir) / `SE, NE` (4-dir) | `SW←SE`, `NW←NE` | **1–2 calls** | 1–2 calls |

> Works in **both Mode A** (Agent built-in image tool / API) and **Mode B** (Zero-API Web Relay with Gemini / Flow / AI Studio — your agent prepares exact `ref1`/`ref2` paths + prompts, and runs extraction & assembly as soon as you drop the downloaded images into `raw/`).

---

## 🚀 Installation / 安装为 Agent Skill

Works with **Antigravity**, **Claude Code**, **Cursor**, **Codex**, or standalone CLI + Gemini/Flow web!

### All four skills / 四个一起装 ⭐
One clone, updated later with `git pull` / 一次克隆，以后 `git pull` 就能更新：

```bash
# Antigravity (global — one-line install)
git clone https://github.com/cayden970207/nb3-pixel-craft.git ~/.gemini/config/skills/nb3-pixel-character-craft

# 🆕 Claude Code (global — all four skills show up by themselves)
git clone https://github.com/cayden970207/nb3-pixel-craft.git ~/.claude/skills/nb3-pixel-character-craft

# Or project-local (.agents/skills/ — works across Antigravity / Cursor / Codex)
git clone https://github.com/cayden970207/nb3-pixel-craft.git ./.agents/skills/nb3-pixel-character-craft
```

### Only one / 只装一个
```bash
# Any agent, with npx skills (take --skill away for the whole family)
npx skills add cayden970207/nb3-pixel-craft --skill nb3-pixel-scene-craft
npx skills add cayden970207/nb3-pixel-craft --skill nb3-pixel-prop-craft
npx skills add cayden970207/nb3-pixel-craft --skill nb3-pixel-paperdoll-craft
```

```text
# Claude Code, as a plugin: type one of these lines in the chat (Claude Code 2.1.275 or newer)

# only scenes / 只要场景
/plugin install nb3-pixel-scene-craft --marketplace cayden970207/nb3-pixel-craft

# only props, plants, animals / 只要道具、植物、小动物
/plugin install nb3-pixel-prop-craft --marketplace cayden970207/nb3-pixel-craft

# only paper dolls / 只要纸娃娃
/plugin install nb3-pixel-paperdoll-craft --marketplace cayden970207/nb3-pixel-craft

# all four / 四个一起
/plugin install nb3-pixel-character-craft --marketplace cayden970207/nb3-pixel-craft
```

An older Claude Code, or you would rather choose from a list: `/plugin marketplace add cayden970207/nb3-pixel-craft`, then `/plugin` and pick. Updates come through the same panel (**Marketplaces** → `nb3-pixel-craft` → **Update marketplace**). / 旧版 Claude Code，或者想从列表里挑：先 `/plugin marketplace add cayden970207/nb3-pixel-craft`，再打开 `/plugin` 选。更新也在同一个面板里。

Or by hand: copy one folder out of `skills/` into the skills folder of your agent. Each is complete by itself. / 或者直接把 `skills/` 里的一个文件夹复制到你的技能目录，单独也能用。

---

## 🛠️ CLI Quickstart & Interactive Viewer

All Python tools run zero-setup with [`uv`](https://docs.astral.sh/uv/) (requires only `pillow` + `numpy`):

```bash
# 🆕 1A. V2 2D Side-Scroller (side2) — Native-Pitch Extract + Auto-Mirror Left & Right (256x128 @ 180ms/f!)
uv run --with pillow --with numpy python3 tools/extract_nb3_strip.py \
  --input my_char/raw/hero_side2_walk_R_1x4.jpg \
  --archetype side_chibi_64 \
  --output my_char/strips/hero_R.png

uv run --with pillow --with numpy python3 tools/assemble_sheet.py \
  --perspective side2 \
  --archetype side_chibi_64 \
  --input-dir my_char/strips \
  --prefix hero \
  --output my_char/out/hero_walk_side2.png \
  --emit-meta
# (Optional: add --lock-head if NB3 introduced subtle 1px hair highlight shimmer; auto-uses head_ratio=0.50!)

# 1B. Isometric 8-Dir / Top-Down 4-Dir — Single-Shot 4:3 2x4 Extract (--layout auto also supports 16:9 1x4!)
uv run --with pillow --with numpy python3 tools/extract_nb3_strip.py \
  --input my_char/raw/hero_SE_2x4.jpg \
  --archetype studio_64 \
  --output my_char/strips/hero_SE_2x4.png

# 2. One-click assemble + auto-mirror + honest Gait Physics QC (foot planting, bob span, neck shear!)
uv run --with pillow --with numpy python3 tools/assemble_sheet.py \
  --perspective topdown4 \
  --archetype studio_64 \
  --input-dir samples/topdown4 \
  --prefix cn_wuxia_studio_64 \
  --output my_char/out/cn_wuxia_walk_4dir.png \
  --emit-meta

# 3. Launch the Interactive Viewer (Style Starters + 8-Dir Compass + V2 Side-Scroller + WASD Sandbox!)
python3 -m http.server 8899
# Open http://127.0.0.1:8899/viewer/
```

### 🆕 Try the sister skills without spending a cent / 不花一分钱先试试

```bash
# 👗 Paper doll: dress a figure from the sample wardrobe and let it drink tea -> look/mia_walk.gif, look/tea.gif
S=skills/nb3-pixel-paperdoll-craft; W=$S/samples/wardrobe
OUTFIT="$W/face_calm.png $W/shoes_leather.png $W/bottom_trousers.png $W/top_sweater.png $W/hair_bob.png"
uv run --with pillow --with numpy --with scipy python3 $S/scripts/paper_doll.py dress look mia $OUTFIT
uv run --with pillow --with numpy --with scipy python3 $S/scripts/paper_doll.py act look tea "sit:2.4 sip:1.2 sit:3.2" $OUTFIT --prop $S/samples/things/cup.png --grip 3 4

# 🫖 Props & animals: four painted poses become a walking duck, one drawing becomes a swimming koi -> look/duck.gif, look/koi.gif
S=skills/nb3-pixel-prop-craft
uv run --with pillow --with numpy --with scipy python3 $S/scripts/starter_animal.py cells $S/samples/duck_sheet.png look duck --row 0 --width 200 --stand --fps 6
uv run --with pillow --with numpy --with scipy python3 $S/scripts/starter_animal.py bend $S/samples/koi.png look koi --head left --frames 16 --amp 3 --fps 12

# 🏡 Living scene: Heron Mill, from code to a place you can walk in (needs Blender 5.2; about ten minutes)
export BLENDER=/path/to/blender PY=python3        # Python 3.12 with: pip install numpy scipy numba pillow
$PY skills/nb3-pixel-scene-craft/scripts/new_project.py my_town
(cd my_town/1_heron_mill && ./make.sh)
$PY -m http.server 8123 -d my_town/live           # Open http://127.0.0.1:8123/?scene=1_heron_mill&walk=1
```

See [references/engine-import-guide.md](../references/engine-import-guide.md) for Godot 4, Unity, Phaser 3, and RPG Maker `foot_y` pivot & FPS cheat sheets, and [references/living-motion-guide.md](../references/living-motion-guide.md) for speeds on the map, breathing, sitting, and rests.

---

## 📁 Repository Structure (V3.1)

```text
nb3-pixel-craft/
├── SKILL.md                       # The character skill + the signpost to its three sisters
├── README.md                      # Bilingual visual tour & quickstart
├── LICENSE                        # Dual License: CC0-1.0 (art/starters/mannequins) + MIT (code)
├── .claude-plugin/                # Claude Code plugin & marketplace: all four skills, or one
├── skills/                        # 🆕 V3.1 Three complete sister skills, each usable alone
│   ├── nb3-pixel-scene-craft/     # 🏡 Living isometric scenes: kit, starter place, 30 ready props + painted 5.25× road
│   ├── nb3-pixel-prop-craft/      # 🫖 Single props, plants & small animals, sheet cutting, sprite checks
│   └── nb3-pixel-paperdoll-craft/ # 👗 One body in 56 poses, clothes as layers, everyday actions
├── starters/                      # ⭐ 15 Studio-Grade Style Starters (12 humanoid + 3 quadruped pets)
│   ├── STARTER_CATALOG.json       # Machine-readable catalog + copyable restyle prompts
│   ├── showcase_style_starters_4x3.png
│   └── {chibi_32,cozy_48,studio_64,heroic_128,quad_pet_64}/
├── mannequins/                    # 🦴 100% Clean-Room CC0 2-Bone IK Mannequins (1,952 frames total)
│   ├── MANNEQUIN_CATALOG.json
│   ├── {chibi_32,cozy_48,studio_64,heroic_128}/{iso8,topdown4}/
│   ├── side_chibi_64/side2/       # V2 2D Side-Scroller Chibi (idle/walk/run/jump + 1x4 cards + idle guide)
│   ├── quad_pet_64/               # V3 Quadrupeds: cat_chibi, dog_shiba, teacup_piggy, fox_spirit
│   └── actions/                   # 14 CC0 universal everyday NPC action skeletons & cards
├── references/
│   ├── prompt-templates.md        # Restyle, 2x4 / h0-h1, V2 side2 S1/S2, V3 Q1/Q2, action & troubleshooting prompts
│   ├── engine-import-guide.md     # Godot 4 / Unity / Phaser 3 / RPG Maker pivot & FPS guide (incl. side2)
│   └── living-motion-guide.md     # 🆕 V3.1 Speeds, breathing, sitting, rests, small creatures, eye checklist
├── tools/
│   ├── build_mannequin_library.py # Procedural V5.3 2-Bone IK CC0 mannequin generator (iso8/topdown4)
│   ├── build_action_mannequins.py # The 14 everyday actions as grey figures and pose cards
│   ├── build_side2_mannequins.py  # V2 2D Side-Scroller Chibi CC0 generator (idle/walk/run/jump)
│   ├── build_quad_mannequins.py   # V3 Agent-adaptive parametric quadruped generator (quad_iso8)
│   ├── extract_nb3_strip.py       # Lossless virtual-grid + V2 --auto-pitch native-pitch extractor
│   ├── stabilize_strip.py         # Rigid head/hat stabilizer & honest gait physics QC
│   └── assemble_sheet.py          # One-click sheet stitcher, auto-mirror & QC auditor (iso8/topdown4/side2/quad_iso8)
├── tests/                         # python3 -m unittest discover -s tests: names, links, shared files of all four skills
├── samples/                       # Verified showcase posters, 11 animated GIFs & playable strips
└── viewer/
    └── index.html                 # Interactive integer-zoom live previewer + WASD playable sandbox
```

---

## ☕ Complete the Pipeline with Pixel Barista

- 🏛️ **Isometric Pixel Scenes**: now right here in [`skills/nb3-pixel-scene-craft`](../skills/nb3-pixel-scene-craft/SKILL.md). The showcase gallery of the painted road (3D Greybox & Pure-2D → `5.25×` Hand-Pixeled Scenes) stays in the [older scene repository](https://github.com/cayden970207/nb3-pixel-scene-craft)
- 🌊 **Living Water & 2.5D Playable Layers**: [`pixel-water-and-25d-layers`](https://github.com/cayden970207/pixel-water-and-25d-layers) (Godot 4 & Web Canvas2D stepped water shaders + walk/depth maps)
- ☕ **Full Collection Index**: [`pixel-barista`](https://github.com/cayden970207/pixel-barista)

---

## 📜 License

- **All Style Starters, Mannequins, `ref2` Pose Cards, Action Skeletons, and Showcase Samples (`starters/`, `mannequins/`, `samples/`)**: **CC0 1.0 Universal (Public Domain)** — 100% clean-room original; free for commercial and indie games with no attribution required.
- **All Scripts, Viewer, and Documentation (`tools/`, `viewer/`, `*.md`)**: **MIT License**.
- **The sister skills (`skills/*`)** keep the same split, each with its own `LICENSE`: pictures **CC0-1.0**, code and text **MIT**. One exception: `skills/nb3-pixel-paperdoll-craft/samples/in_a_game.gif` is a screenshot of a game, all rights reserved.
