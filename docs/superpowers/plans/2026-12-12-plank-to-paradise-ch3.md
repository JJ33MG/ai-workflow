# Plank to Paradise 3D — Chapter 3 ("Het eiland" / "The island") plan

**Goal:** chapter 3 as Jarne approved it on 12 Dec: you land with your pet, the island becomes a place to live. Walk
the beach, the lagoon and the hill; gather wood, leaves, stones, sand and clay; craft tools at a workbench; build a
camp from blocks; sleep in a bed (respawn point, skip the night); farm; deal with crabs and boars; and build an antenna
on the hill so the radio reveals the other survivors on the map. Ends with "Hoofdstuk 3 voltooid" + stats + the
chapter 4 teaser.

**Where:** `productions/games/plank-to-paradise-3d/` (three.js 0.170, esbuild, headless Playwright checks).
**Story:** `docs/superpowers/specs/2026-12-12-plank-to-paradise-design.md`, section "Verhaal".

## Constraints (unchanged)
- Original game, own names; code-drawn textures/models, synthesized sounds; only outside file stays the Mixkit track.
- Keyboard-only comfortable: F use, R remove (hold), C craft, Q/E (AZERTY A/E) or 1–9 pick, M map. No Esc bindings.
- Dutch and English for every new string.
- Saves keep working: format version 3; v1 and v2 saves migrate on load.
- All chapter 1 and 2 checks keep passing.

## Frame of reference
Chapter 2 drew the world through the raft's frame. Chapter 3 sets that frame to the island's own pose, so scene
coordinates are island coordinates (block grid = metres). The island group is moved from `worldRoot` to the scene at the
origin. The raft lies beached in the shallows at `LANDING` as decoration; its sail and rudder stay on it.
The water shader, waves and the seabed map keep working unchanged.

## The island (`src/terrain.js` pure data, `src/island.js` meshing)
- Bigger island (21 × 15.5 radii), a hill to ~6.5 m and a shallow **lagoon** cove on the east side.
- **Smooth slope:** column tops move in half blocks (half-height top blocks) and neighbours differ by at most half a
  block, so the hill is a walkable voxel slope instead of terraces. Player-built blocks are full blocks; building onto
  a half block fills it up.
- **Fresh water:** a pool in a basin on the hill's flank under a rocky ledge with a waterfall (scrolling water texture,
  foam). Look at it and press F to drink, or fill the cup there.
- Palms, bushes, rocks, loose stones, wild potato and wild banana plants, the wreck, and the survivors' burnt-out fire.
- **Voxel world:** a `Map` of blocks (type + height + placed flag). Meshed per 32×32 chunk and texture with baked corner
  shading (≈30 draw calls); only the changed chunk is rebuilt. Props are merged into one mesh per texture and rebuilt
  when one is chopped. The save stores only the changes against the natural island.

## Gathering
- Palms: hit with the stone axe (4 hits) or knife (7) → planks, palm leaves, coconut (and a sprouting coconut). Bushes:
  2 hits (hands work too) → leaves, sometimes a banana shoot. Rocks: pickaxe → stones. Loose stones: F picks them up.
  Wild potato / banana plants: F → seeds and food. Stumps and bushes grow back after a while (no soft-lock).
- **Dig:** hold R on a block: sand → sand, grass/dirt/clay → clay (grass sometimes gives a seed potato), rock and
  cobble need the pickaxe → stones. Your own blocks come back as the block item.

## Crafting (C; some recipes need a workbench within 4 m — a simple tier step)
rope, knife, spear, stone axe, workbench, thatch (2 leaves), campfire, torch, sleeping mat (bed), chest, cup,
rain catcher; at the workbench: pickaxe, planter box, bow, arrows (×4), antenna. The craft list scrolls; 1–9 craft
directly.

## Building a camp
Pick a block item (planks = wood, stones = cobble, sand, thatch). A ghost block with a "+" shows where it goes on the face
you look at (same look-and-place ease as the raft); F places, R (hold) removes. Objects (campfire, chest, bed, planter,
workbench, torch, catcher, antenna) sit on top faces. Walking up one block happens by itself (auto-jump).

## Bed, death, chest
- Placing the bed sets your respawn point; F on it at night sleeps to the morning (stats drop a little, crops grow),
  by day it only sets the respawn point.
- Shelter goal: a placed block under the bed, a placed roof block 2–4 above it, walls (any block) in at least 3 of the
  4 directions within 4 blocks.
- Dying on land: everything you carry (not the hook) goes into a bag with a red flag where you died (on the nearest
  beach if you drowned); you wake at the bed (or by the raft). The bag stays; F takes everything back. The chest keeps
  its contents as before.

## Farming
Seeds: sprouting coconut (palms), banana shoot (bushes, wild banana), seed potato (wild potato, digging grass, the pet).
Plant in a planter (F with the seed), water it with the cup of water (F); rain waters it too. It grows only while wet,
in four visible stages: potato 1 day, banana 1.5 days, coconut 2 days. Harvest with F: food plus a seed back.

## Wildlife
- Crabs (5) on the beach: scuttle sideways, pinch when you stand next to them (small damage). One spear/knife hit:
  raw meat. Come back after a while.
- Boars (3) in the bushes: wander; one is brave and charges, the others flee; hit ones charge or flee. Three arrow hits
  (a full draw counts double) or spear hits → raw meat ×2. Come back after a day.
- Seabirds: gulls circling over the beach, some standing on the sand that fly off when you come close.
- The shark circles the island in deep water. The lagoon and the shallow ring are safe; it only hunts you in deep water.
- Raw meat and potatoes cook on the campfire like fish.

## Bow
Hold F to draw (the bow bends, an arrow nocks), release to shoot. Arrows fly with gravity, stick in the ground (walk
over them or F to pick them up) and hit crabs, boars and gulls.

## Pet on land
Follows you over the terrain (hops up blocks, catches up if far behind), digs up a random item now and then (stone,
seed, clay, rope, scrap), sleeps by the bed at night (Zz), growls and faces boars that come close. Feed it fish or meat.

## The radio and the map
The antenna (scrap, rope, planks at the workbench) must stand on the hilltop (within a block of the highest ground).
Then the radio gets clear: three survivors on islets, shown as marks on the map (M) with distances; their signal
smoke rises on the horizon. Chapter-3 map: the island drawn from the live blocks (sand, grass, rock, your buildings),
pool, lagoon, bed, antenna, bags, you; the survivors' islets on a compressed outer ring.

## Goals and end
1 build a shelter, 2 find fresh water, 3 craft a bow, 4 harvest your first crop, 5 build the antenna on the hill.
All done → radio line, then "Hoofdstuk 3 voltooid" (days, blocks placed, crops harvested, boars hunted, deaths, crew)
and the chapter 4 teaser (rescue the survivors, build a village, and the final choice: stay in Paradise or light the
signal fire). Chapter 2's card button becomes "On to chapter 3".

## Lights and performance
Terrain/props merged per chunk/texture; animals are a few boxes each. Torches use a pool of 3 point lights created at
start (no shader recompiles), given to the torches nearest to you; the campfire light goes to the nearest fire.

## Save (version 3)
`ch3`: block edits, gone props with their regrow times, land objects (with chest/planter data), bags, respawn point,
pet position, revealed flag, counts. v2 (and v1) saves migrate to v3 unchanged in meaning.

## Debug and tests
`?chapter=3` starts a prepared chapter 3 (day 4 morning, a dog, the knife, spear, hook, some planks and rope).
`tools/test.mjs` adds: walking on the island and up the hill, gathering, crafting the axe, bow, bed and workbench
(with the bench requirement), placing and removing blocks on land, bed respawn and the dropped bag, fresh water,
planting/growing/harvesting, crab and boar behaviour and a bow hit, the pet following, the antenna revealing the
survivors on the map, chapter completion, save/load in chapter 3 and v2 migration, no console errors.

## Media
`tools/shots.mjs`: add `screenshot_11_camp.png`, `screenshot_12_farm.png`, `screenshot_13_bow.png`,
`screenshot_14_antenna.png`, `screenshot_15_map.png`. `tools/record.mjs ch3` → `store/preview_ch3_1280x720.mp4` (30 s).
