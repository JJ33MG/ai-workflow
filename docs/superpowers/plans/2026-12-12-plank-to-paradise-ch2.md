# Plank to Paradise 3D — Chapter 2 ("Zeilen" / "Sailing") plan

**Goal:** chapter 2 as Jarne approved it on 12 Dec: from the end of chapter 1 (sail cloth + map fragment, the current
dies down) craft a sail and a rudder, steer the raft across the sea for about 1–2 in-game days, rescue a dog or a cat
from a drifting door, ride out one storm, visit floating wreckage and a sandbank, and end when the raft touches the
island's beach ("Hoofdstuk 2 voltooid" + stats + chapter 3 teaser).

**Where:** `productions/games/plank-to-paradise-3d/` (three.js 0.170, esbuild, headless Playwright checks).
**Story:** `docs/superpowers/specs/2026-12-12-plank-to-paradise-design.md`, section "Verhaal".

## Constraints (unchanged)
- Original game, own names; code-drawn textures/models, synthesized sounds; only outside file stays the Mixkit track.
- Keyboard-only comfortable: F use, R remove, C craft, Q/E (AZERTY A/E) or 1–9 pick, M map. No Esc bindings.
- Dutch and English for every new string.
- Saves keep working: save format version 2, a version-1 (chapter 1) save migrates on load.

## How sailing works (design decisions)
- **The raft stays the frame of reference.** Raft blocks, objects, the player on the raft, the shark and the fish keep
  their chapter-1 raft-local coordinates. A `frame` {x, z, heading} says where the raft is in the world. The world
  (island, sandbank, door, wreck sites, sky, sun, clouds, the wave pattern) is drawn through that frame: world-fixed
  meshes live in a `worldRoot` group with the inverse raft transform; the wave formula and the water shader take the
  frame as a uniform, so waves and foam stream past while you sail. Floating debris, a hooked line in the water and a
  swimmer (or someone standing on the sandbank) are carried through the frame every step, so they fall behind.
  Chapter 1 is the special case frame = 0, so none of its code changes meaning.
- **Raft forward is local −Z.** The rudder can only go on a back-edge block; the sail (mast + yard + cloth + a pennant
  that shows the wind) on any free block.
- **Steering:** look at the rudder, F = take the tiller (F again lets go). A/D or ←/→ turn (turn rate grows with speed,
  angular momentum), W/S or ↑/↓ raise/lower the sail. Speed = sail level × wind factor (downwind 1, beam ½, upwind a
  small minimum) × wind strength, reached slowly (momentum). The sail swings toward the wind and billows; the mast
  sways with the waves. Wake foam behind the raft, spray at the bow.
- **HUD:** compass strip (N/E/S/W + the island marker) and a wind arrow with speed while sailing; M opens the map
  fragment (parchment canvas: the island with "KAMP", your position and heading, your track, places you have seen).
- **Wind** blows mostly toward the island with slow swings; the storm makes it strong and gusty.

## Journey (world units = blocks/metres)
- Island (reused `island.js`, rotated so its beach faces you) ≈ 1150 m away to the west-north-west ("follow the sun").
  Until ~1100 m it is hidden; then it shows as a hazy silhouette (own distance fog on its materials) and sharpens to the
  full voxel island; the lagoon/seabed shader works in world coordinates.
- Points of interest are placed ahead of the raft when the trip progress (or sailing time) reaches a threshold, so
  nobody sails past them: wreck site A (~20 %: scrap, **nails**, **fishing rod upgrade**), the **door with the pet**
  (~32 %; reappears ahead if left behind), the **sandbank with a palm** (~45 %: stand on it, safe from the shark,
  4 coconuts = food + water; it stops the raft), the **storm** (~55 % or after ~4 min of sailing), wreck site B (~75 %).
- A slow trickle of debris continues until the sail and rudder are placed (no soft-lock), then only stragglers.

## Pet
- When the door is first in view a small choice card asks: dog or cat (1/2, arrows + Enter, or a click).
- Sail close, look at it, F: it jumps onto the raft. Blocky and cute (body, head, snout/ears, wagging tail, legs).
- Follows you on raft blocks; sits by the campfire when you steer or at night; waits at the edge and barks when you swim.
- Barks (or hisses/meows) a few seconds **before** the shark comes for the raft — an early warning — and when it hunts you.
- F pets it (hearts, happy sound); F with a fish feeds it. Hunger slowly drops; when hungry it gets sad (head and tail
  down, a whine now and then, a tip). It never dies.

## Storm
- Warning first (sky darkens, radio + diary: "nail your things down, keep valuables in the chest"), then ~80 s of high
  waves (×2.6), heavy rain, darkness, lightning bolts with thunder, strong gusty wind. The shark bites more often.
- Objects not nailed down (campfire, catcher, chest) can slide one block downhill and off the edge into the sea; they
  float as a crate you can hook back (a chest keeps its contents). Nails (from the wrecks): select them, F on an object.
- Survivable if prepared; "survive the storm" is ticked when it passes.

## Balance changes (Jarne)
- First shark bite while swimming does half damage and shows a clear warning; later bites are full.
- Shark a bit more aggressive at night (bites come sooner, hunts faster) and in the storm.

## Chapter-1 weak points
- Campfire: flickering flame colours, rising embers and a soft glow.
- Raw fish readable at sunset (gentle emissive on the raw-fish material).
- Plane tail: long half-sunk fuselage, swept fin and stabilisers instead of a stepped tower.
- Tip line lag: recomputed every frame, DOM touched only when the text changes.

## Flow and goals
- Chapter-1 card button becomes "Op naar hoofdstuk 2" / "On to chapter 2": a short title card, the night passes,
  morning of day 3, the current has died down. Goals: craft a sail, craft a rudder, rescue the pet, survive the storm,
  reach the island. Diary/radio lines tell the story; the tip line always says the next step.
- `?chapter=2` starts a prepared chapter-2 game (for tests, screenshots and quick checks); real players flow from 1.
- End: raft touches the beach (or you step onto the sand) → "Hoofdstuk 2 voltooid" with days, distance sailed, fish,
  pet, deaths and the chapter 3 teaser ("land, build a camp, the radio gets clearer…").

## Save
- Key `ptp3d.save.v2` (debug key unchanged); `v: 2` adds chapter, frame, sail state, wind, storm, pet, POIs, map track.
- Loading: v2 as is; v1 (or the old `ptp3d.save.v1` key) migrates to v2 chapter 1 (a finished chapter 1 offers ch 2).

## Tests (`tools/test.mjs`, all chapter-1 checks kept)
Sail + rudder crafting and placing; steering changes the heading (keyboard at the tiller) and the sail moves the raft;
map opens on M; the storm happens (waves, rain, lightning, an unnailed object can slide, the goal ticks); the pet can be
chosen and rescued, follows the player and barks before the shark comes; sandbank stands and gives coconuts; wreck
gives nails and the rod; the island is reached and chapter 2 completes; save/load in chapter 2; a chapter-1 (v1) save
still loads; no console errors.

## Media
`tools/shots.mjs`: keep the six chapter-1 shots, add `screenshot_7_sailing.png`, `screenshot_8_storm.png`,
`screenshot_9_pet.png`, `screenshot_10_island.png`. `tools/record.mjs ch2` → `store/preview_ch2_1280x720.mp4` (30 s).
