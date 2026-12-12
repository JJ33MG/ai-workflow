# Plank to Paradise 3D — Chapter 4 ("Paradijs" / "Paradise") plan — the final chapter

**Goal:** the story Jarne approved on 12 Dec: after the antenna the radio reaches three survivors on islets on the
horizon (Lena, Omar, Captain Vos). Sail the raft to each islet, solve a small problem there, bring them home. Each one
brings a skill and a job in a small village you build together. At the end a ship's smoke shows up: stay in Paradise,
or light the signal fire. Both endings show stats, "The end — thanks for playing" and a button to keep playing freely.

**Where:** `productions/games/plank-to-paradise-3d/` (three.js 0.170, esbuild, headless Playwright checks).
**Story:** `docs/superpowers/specs/2026-12-12-plank-to-paradise-design.md`, section "Verhaal".

## Constraints (unchanged)
- Original game, own names; code-drawn models and textures, synthesized sounds; only outside file stays the Mixkit track.
- Keyboard-only comfortable; no Esc bindings. Dutch and English for every new string.
- Saves: format version 4; v1, v2 and v3 saves still load (v3 = chapter 3 without a `ch4` block).
- All chapter 1–3 checks keep passing (only the save-version number in those checks moves from 3 to 4).

## Frame of reference
Chapter 4 keeps chapter 3's island frame (scene = island coordinates). The raft becomes a vehicle in that frame: its
group moves and turns over the sea, you can walk on its blocks, and at the rudder (F) A/D steer and W/S raise or lower
the sail (the chapter-2 sail model, wind arrow and compass come back while you steer). It runs aground on sand, rock or
the dock and stops; turning in place always works. Rescued survivors ride on free raft blocks.

## The islets (`src/islets.js`, pure data)
Three islets at the positions the chapter-3 map already shows (Lena NE, Omar W, Vos SE, about 190 m out). Lena's and
Omar's are walkable sand islets (column heights in quarter blocks, a shallow rim to beach the raft on); Vos's is a steep
rock in deep water. Their signal smoke is much bigger now (visible from the island).

## Rescues
- **Lena** is pinned under a piece of the plane's fuselage. Craft a **crowbar** at the workbench, F on the panel: it lifts, she is free.
- **Omar** is sick under a lean-to: bring him **cooked food** (fish, meat or a baked potato) and **fresh water** (cup or bottle).
- **Captain Vos** stands on a rock with the shark circling it. **Drive the shark off** (spear from the raft edge, or an
  arrow), then lay a **gangway** (crafted at the bench) from the raft to the rock while it is gone.
- Freed survivors walk onto the raft and sit down; when the raft is back at the island they step ashore and go home.
  The wreck on the beach can be salvaged again (the tide uncovered more scrap).

## Skills (once home)
- **Omar — fisherman:** catches fish by the dock; they go into the shared village chest (or he hands them to you).
- **Lena — gardener:** your planters grow 1.6× faster, stay watered, and every harvest gives one extra.
- **Captain Vos — builder:** village buildings go up 3.5× faster; he walks to the site and hammers.

## The village (V: the village plan)
Six buildings on fixed plots around the survivors' old fire: a hut for each survivor (voxel huts: floor, walls, door,
thatch roof; only built once they are home), a shared chest, a dock (planks on posts into the shallows) and the village
fire (a big fire with four log benches). You pay the materials; the building then rises block by block over time.
Building never removes your own blocks.

## Evenings
Villagers walk to work in the day and sit around the village fire at night. F on a villager: a line of dialogue (day
and night lines). The first night with all three home at the fire is a small conversation.

## Goals and the end
1 Lena home, 2 Omar home, 3 Captain Vos home, 4 the village (n/6), 5 a night at the village fire. Then: radio, a
ship's smoke on the horizon, and the final choice card: **Stay in Paradise** (a sunset look over the village, card: the
village thrives) or **Light the signal fire** (a bonfire on the beach, the view from the ship's deck back at the island,
card: rescued). Both cards: stats, "The end — thanks for playing", **Keep playing (sandbox)** and New game.
The chapter-3 card button becomes "On to chapter 4"; a finished chapter-3 save offers it again on load.
`?chapter=4` starts a prepared chapter 4 (day 6 morning, the camp, the antenna, tools and materials).

## Chapter 3 fixes
1. **Hotbar:** stays one row. Up to 10 items: one flat row as before. More: three category tabs (tools / build /
   food & items) and only the current category's slots; Q/E still walk through everything (switching tabs), 1–9 pick
   in the current category, Tab switches category.
2. **Map compass:** the chapter-3/4 map's compass rose points to true north (the island is turned in the world).
3. **Visibility:** the antenna gets a thicker mast and a big blinking beacon with a glow that keeps its size at a
   distance; the survivors' smoke columns are much larger and darker.

## Save (version 4)
`ch4`: survivor states (with Omar's food/water), building states and their sites and remaining block list, the
raft's sail, the wind, Omar's catch count, the fire night, the ship timer and the ending. The raft pose stays in
`ch3.raft`. v3 saves migrate unchanged (no `ch4`).

## Tests (`tools/test.mjs`, `ONLY4=1` runs just chapter 4)
Prepared chapter 4; hotbar categories; the map compass; steering the raft and running aground; Lena (crowbar), Omar
(food + water), Vos (shark + gangway); passengers coming home; villager skills (fish into the chest, faster crops,
faster building); the village panel and building a hut block by block; the night at the fire; both endings with the
sandbox button; save/load in chapter 4; a v3 chapter-3 save loading; no console errors.

## Media
`tools/shots.mjs`: `screenshot_16_rescue.png`, `screenshot_17_village.png`, `screenshot_18_fire_night.png`,
`screenshot_19_choice.png`, `screenshot_20_ending.png`. `tools/record.mjs ch4` → `store/preview_ch4_1280x720.mp4` (30 s, music).
