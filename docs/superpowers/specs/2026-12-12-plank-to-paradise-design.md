# Plank to Paradise — game design (Jarne, 12 Dec 2026)

> **Change, 12 Dec evening (Jarne played the 2D slice):** "visually not at all what I imagined". New direction:
> **first-person (POV) 3D in a blocky voxel style, like Minecraft** — not realistic, not super polished: you drift on
> a raft, hook sticks and planks, build the raft block by block, sail to an uninhabited island, continue there and
> later build a community. Everything below about story, death rule, progression, sandbox, milestones still applies;
> "Look", "Technical/Controls" are replaced by the voxel section. Own textures, palette and characters (no Minecraft
> textures, mobs, UI or names). The 2D slice stays as an archive; the next step is a short look spike in 3D voxel.

## Why
Gravity Toss was rejected by CrazyGames: "the overall quality of the game does not yet meet the expectations of our
platform" (their quality guidelines: high-quality consistent graphics and audio, in-gameplay onboarding, clear goals,
responsive feel, progression, no boring repetition). Jarne wants one bigger, polished top game instead of small ones,
built on a game he loved: start with nothing in the middle of the ocean and grow it into a home and a community.
Success = accepted on CrazyGames, players stay long and return (that is what earns ad revenue there).

## The game in one line
Your plane crashes into the sea. You start on one plank. Fish debris out of the water, grow a raft, survive, reach an
island, build a home, and welcome other castaways until the island becomes a small community.

## Originality
Same genre and similar mechanics as other ocean-survival games are fine; nothing copied: own name ("Plank to
Paradise", no existing game with this title found on 12 Dec), own top-down 2D look, own story (plane crash), own second
half (island life, castaways, partner, community), own characters. No names, art, sounds or UI from other games.

## Feel: cozy survival with real stakes (Jarne's rule)
- Dying is genuinely possible and happens now and then (hunger, thirst, shark, storm, night dangers on the island).
- On death you lose only what you carry: your backpack floats/lies where you died and can be recovered for a limited
  time (e.g. 3 in-game minutes), then it sinks/disappears.
- Items in a chest are always safe (Minecraft-style). The game teaches this early ("Storm coming — store your valuables").
- Everything built (raft tiles, house, farm) stays. You respawn on the raft centre, later in your bed on the island.

## Version 1 content (≈ 60–90 minutes)
1. Crash intro (10–15 s, skippable): plane over the ocean, splash, you on a plank. Onboarding is played, not read:
   "Drag the hook to grab the crate" with a hand/mouse gesture overlay.
2. Ocean phase:
   - Debris drifts past (planks, plastic, barrels, crates, palm leaves, plane parts, rare finds like a fishing rod,
     a rain catcher, a small sail). Throw the hook (aim + hold for distance), reel in.
   - Hunger and thirst bars; fishing (simple timing mini-game) and cooking on a small grill; rain catcher / still for water.
   - Crafting with a small, readable recipe list (hook upgrades, spear, grill, rain catcher, chest, sail, paddles, bed).
   - Build: place raft tiles around you to grow; build objects on tiles.
   - Danger: a shark circles and bites raft tiles; fend off with the spear. Storms (warning first) that wash loose
     items away. Day–night cycle.
   - Goal markers: "Build a sail" → the raft can steer; an island appears on the horizon.
3. Island phase:
   - Walk the island: trees (wood), rocks (stone), berries, coconuts, fresh water source, crabs, a wreck to explore.
   - Build a shelter, then a real house in steps (walls, roof, door), a garden (plant, water, harvest vegetables),
     a fishing pier, a campfire. Nights are darker with a mild night danger (e.g. crabs/wild boar) near unlit areas.
   - First castaway: after the house stands, another survivor washes ashore (one person, friendly). Helping them
     (food, a bed) makes them stay; they add a small passive bonus (e.g. gathers wood). Story beat: they can become
     your partner later (kept simple and age-appropriate: friendship → "partner" status with a small celebration).
   - End of version 1: "Your island has a name" moment and a teaser: "More castaways are coming…" (sets up updates).
4. Progression and goals: a clear goal list at all times (top-left), unlocks that feel good (new tools, bigger raft,
   new areas), small rewards and sounds for every milestone.

Later updates (not version 1): more castaways and the community (village, jobs, trading), more islands, boats,
seasons, events.

## Voxel direction (12 Dec evening)
- First person, mouse look + WASD/ZQSD, pointer lock on click (with a clear "click to play"); touch: look-drag +
  joystick on phones (secondary).
- Blocky world: the raft is a grid of blocks you place/remove; the ocean is an animated block/low-poly water surface;
  sky, sun, clouds, day–night; the island is a voxel island.
- Our own 16x16 pixel textures generated in code from one palette (wood planks, rope, barrel, crate, sand, grass,
  stone, palm leaves, water); a simple blocky character/hands with the hook visible in first person.
- Engine: three.js from npm (pinned), bundled locally; performance target 60 fps desktop.

## Jarne's additions after the 3D spike (12 Dec evening)
- Balanced, not "easy": simple controls (aim assist, + markers to build), but real danger.
- Weapons and tools found or crafted over time: knife, spear, bow and arrows — because animals (sharks, later
  others) attack the raft and the player.
- Drift ends: debris keeps coming only for about the first 2 in-game days (with a few late stragglers), so the player
  has to build a sail and leave for the island; the sail stays craftable from what was collected.
- A rescued animal: at some point a dog or a cat drifts by on a plank or crate; the player can rescue it and it becomes
  a companion that follows you (on the raft and later on the island), with small helpful behaviour (warns for sharks,
  finds things on the island).

## Verhaal (story, approved by Jarne on 12 Dec, after playing the 3D spike)
Jarne's verdict on the spike: style and walking feel are good, but there was no shark, nothing useful to catch, you
could simply swim to the island (so why build a raft?) and there was no story or goal. Keyboard-only play must be
comfortable (Q/E, AZERTY A/E, switch hotbar slots; nothing needs a mouse wheel).

- **Prologue:** your plane crashes into the ocean. You wake on one plank among the wreckage. A floating crate holds an
  emergency radio: "…survivors… island… follow the sun…". Goal of the whole game: find the other survivors and build
  a home together.
- **Chapter 1 — surviving on the raft (day 1–2).** No island is visible: you drift.
  - A shark circles the raft from the start (a fin above the water, a menacing head and teeth when it comes close).
    Every so often it bites a raft block, which shakes, cracks and breaks if you don't react. In the water it attacks
    you, so swimming is deadly. Hit it with a spear or knife and it flees for a while.
  - Hunger, thirst and health bars. Catch fish with the hook (a cast into open water sometimes hooks a fish) or with
    the spear from the raft edge; cook fish on a campfire block. Collect rainwater in a water catcher during rain
    showers, or boil seawater in a cup over the fire.
  - Crafting on one key (C) with a small menu: rope, knife, spear, campfire, water catcher, cup, storage chest.
  - Debris to hook: planks, palm leaves, scrap metal, barrels with loot.
  - Death: you respawn on the raft. Items in your chest are kept; what you carried floats in a barrel nearby (hook it
    back before it sinks). Cozy, but with real danger.
  - Goal list on screen: survive 2 days, a raft of 3×3, make a spear, scare off the shark once, cook a fish. Short
    diary and radio lines tell the story.
  - At the end of day 2 a floating crate with sail cloth and a map fragment arrives, then "Chapter 1 complete" with a
    teaser for chapter 2 (sailing, and a dog or a cat on a floating door).
- **Chapter 2 — Sailing (approved by Jarne on 12 Dec, built the same day; plan:
  `docs/superpowers/plans/2026-12-12-plank-to-paradise-ch2.md`):** the current dies down; craft a sail (sail cloth,
  rope, planks) and a rudder and place them; steer at the tiller (F, A/D, W/S sail) with a wind arrow, a compass and
  the map fragment (M). On the 1–2 day trip: floating wreckage (nails, a fishing rod), a sandbank with a palm and
  coconuts (safe from the shark), a dog or a cat (the player picks) on a drifting door that becomes a companion (follows,
  sits by the fire, barks before the shark comes, can be petted and fed, never dies), and one storm (high waves, rain,
  lightning, loose things slide off unless nailed down). The island shows first as the camp's smoke and a silhouette;
  the chapter ends when the raft touches its beach. The first shark bite while swimming is now a half-damage warning.
- **Chapter 3 — The island (approved by Jarne on 12 Dec, built the same day; plan:
  `docs/superpowers/plans/2026-12-12-plank-to-paradise-ch3.md`):** land with the pet; the whole island is walkable (beach,
  lagoon, a smooth voxel slope up the hill, a waterfall with a fresh-water pool). Chop palms and bushes, collect stones,
  dig sand and clay; craft a stone axe, pickaxe, bow and arrows, torches, a sleeping mat, a chest, planter boxes and a
  workbench (some recipes need it). Build a camp from wood, cobble, sand and thatch blocks with the same look-and-place
  "+". The mat sets the respawn point and sleeps through the night; dying on land drops a bag where you fell. Farm
  coconut, banana and potato in planters (water them; they grow in visible stages over 1–2 days). Crabs pinch on the
  beach, boars flee or charge (hunt them with the bow), seagulls circle; the shark keeps to deep water. The pet follows,
  digs things up, sleeps by the mat and growls at boars. An antenna on the hilltop makes the radio clear and puts the
  three survivors' islets on the map. Goals: shelter, fresh water, a bow, a first crop, the antenna; then "Hoofdstuk 3
  voltooid" and the chapter 4 teaser (rescue the survivors, a village, stay in Paradise or light the signal fire).
- **Chapter 4 — Paradise (the final chapter; approved by Jarne on 12 Dec, built the same day; plan:
  `docs/superpowers/plans/2026-12-12-plank-to-paradise-ch4.md`):** the radio reaches Lena, Omar and Captain Vos on three
  islets. Sail the raft out (rudder, sail, wind and compass again) and rescue each: Lena is pinned under fuselage (craft
  a crowbar), Omar is sick (bring cooked food and fresh water), Captain Vos stands on a rock with the shark circling
  (drive it off, lay a gangway). Back home they help: Omar fishes into the village chest, Lena makes crops grow faster,
  the captain builds 3.5x faster. Build the village (three huts, a shared chest, a dock, the village fire with benches);
  at night everyone sits at the fire and talks. Then a ship's smoke: stay in Paradise or light the signal fire. Both
  endings: stats, "The end — thanks for playing" and keep playing as a sandbox. The hotbar became one row with
  category tabs (Tab), the island map's compass points to true north, the antenna and the signal smoke are easier to see.
- Save in localStorage with "New game" / "Continue". Dutch and English, picked from the browser language, with a
  toggle in the settings panel (CrazyGames is mostly English).

## After the version 1 ending (Claude's call)
The save keeps going as an open sandbox: debris and fish keep coming, trees/rocks/berries regrow, the garden keeps
producing, and a small daily goal list ("Today: catch 5 fish, upgrade the pier") gives a reason to return. Updates add
the community later on top of the same save.

## Player and partner (Claude's call, Jarne can change)
At the start the player picks a man or a woman (two character sets). The first castaway is the other one and can
become the partner (friendship → partner, a small celebration; age-appropriate, no explicit content). So two
character sets plus simple animations (walk, fish, chop, build, idle).

## Look and sound
- Top-down 2D, one consistent cartoon style. Jarne, 12 Dec: free only, no paid packs. Use free CC0 asset packs
  (e.g. Kenney) as the base; where a pack lacks something (shark, plane debris, staged house, crops, characters),
  make it ourselves in exactly the same style (same palette, outline, lighting, scale) — vector/canvas-drawn or
  generated and then hand-matched — so nothing looks mixed. Pick the base pack first and derive a style sheet
  (palette, outline width, shading) that all own art follows.
- Animated water, gentle waves, day–night lighting, weather (rain, storm), small juicy feedback (splashes, pop-ups,
  screen shake on bites).
- Audio: CC0/royalty-free music (calm ocean theme, island theme, tense storm layer) and effects (hook throw, splash,
  chop, build, eat, shark). Consistent levels: music clearly under effects, no harsh tones (lesson from What If).

## Technical
- HTML5, runs in any modern browser, desktop first, also mobile (touch controls). Target 60 fps on a mid-range laptop,
  stable 30+ on phones. Small download (keep total under ~25 MB; lazy-load the island phase if needed).
- Engine: a proven 2D web framework (e.g. Phaser 3) — builder's choice if a better fit, but plain, maintainable code.
- Controls: WASD/arrows + mouse (AZERTY-friendly: also ZQSD), click-drag to aim the hook; touch joystick + buttons on
  mobile. Avoid Esc/Ctrl+W bindings (CrazyGames restricted keys).
- Save: autosave to the CrazyGames SDK data module when available, localStorage fallback.
- CrazyGames SDK v3: gameplayStart/stop, loading events, midgame ads only at natural breaks (after sleeping, after
  reaching the island), never mid-action; rewarded ad optional (e.g. recover backpack after its timer) — no ads in the
  first minutes.
- English UI text, short and clear; icons wherever possible.

## Quality bar (checked before Jarne sees it)
- Played through in a real browser (Playwright) from crash to the first castaway; no console errors; save/load works;
  death → backpack recovery → chest safety all verified.
- Screenshots and a 30–60 s gameplay trailer; covers in CrazyGames sizes (1920x1080, 800x1200, 800x800).
- Measured: first 20 seconds = player is hooking debris; time to island ≈ 15–25 min; no dead time > 30 s without a goal.

## Non-goals / anti-goals
- No 3D, no multiplayer in version 1.
- No copying another game's look, names, sounds or exact UI.
- No pay-to-win or aggressive ads; no text walls.
- Failure even if it "works": a muddy mixed art style, harsh audio, onboarding by text pages, or a boring first minute.

## Milestones (Claude's call)
1. Ocean slice (crash + first 10–15 minutes on the raft) → Jarne plays it and approves the feel and the art style
   before the island phase is built.
2. Island phase up to the first castaway.
3. Polish, sandbox loop, CrazyGames SDK, covers and trailer → Jarne decides on submission.
This game replaces "3 small games per week" in the werklijst.

## Delivery
Playable link on the Brain (/games/plank-to-paradise/), zip for CrazyGames, covers, trailer, on the dashboard's Games
page. Jarne plays it and decides on submission.
