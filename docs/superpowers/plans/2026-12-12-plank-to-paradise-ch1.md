# Plank to Paradise 3D — Chapter 1 ("Op het vlot") plan

**Goal:** turn the 3D look spike into a playable chapter 1 (≈ 10 minutes) with the story Jarne approved on 12 Dec:
prologue crash, one plank, the radio, a circling shark, hunger/thirst/health, fishing and cooking, rain water, crafting
on C, death with a floating barrel, a goal list, and the chapter-complete card at the end of day 2.

**Where:** `productions/games/plank-to-paradise-3d/` (three.js 0.170, esbuild, headless Playwright checks).
**Spec:** `docs/superpowers/specs/2026-12-12-plank-to-paradise-design.md`, section "Verhaal".

## Constraints
- Original: own names, own code-drawn 16×16 textures, own synthesized sounds; the only outside file stays the Mixkit
  track (credited). No spending.
- Keyboard-only comfortable: Q/E (AZERTY A/E) and 1–9 pick slots, F = use (same as left click), R = hold to remove
  (same as right hold), C = craft menu (keys or mouse), nothing needs the mouse wheel. No Esc bindings of our own.
- Balanced: easy controls (aim assist, + markers, clear one-line hints), real danger (shark, thirst, swimming).
- No island in chapter 1: `island.js` is kept but not added to the scene; the lagoon is moved out of the ocean shader.

## Tasks
1. **Story section** in the design doc ("Verhaal").
2. **World:** full day cycle (dawn, day, sunset, night with moon and blocky stars), rain showers (instanced streaks,
   darker sky, rain sound). Day = 6 minutes, the game starts mid-morning of day 1.
3. **New modules:** `i18n.js` (NL/EN strings, browser language, toggle), `props.js` (campfire with flames, grill and
   light; water catcher with rising water; chest; fish; spear; knife; cup; bottle; scrap; plane tail), `shark.js`
   (blocky shark with dorsal fin, jaw with teeth, eyes, wake; circle / approach / bite / hunt / flee states).
4. **Gameplay in `main.js`:** inventory with a dynamic hotbar plus a materials strip; debris (plank, palm leaf, scrap,
   loot barrel); hook fishing bites in open water; fish swimming around the raft (spear catch); placeable objects on
   raft cells; campfire cooking (fish, boiling a cup of seawater); catcher drinking; eating/drinking; craft menu;
   chest panel; survival stats; death → respawn + floating barrel for 3 minutes; goals + tip line; radio/diary lines;
   final crate → "Chapter 1 complete" card with teaser; save/load (`ptp3d.save.v1`) with New game / Continue; prologue
   intro (skippable).
5. **HUD (`index.html`):** bars (health, food, water), day/time badge, goal list + tip, radio box, craft menu, chest
   panel, death fade, chapter card, start menu with Continue/New game, language toggle in settings.
6. **Audio:** shark warning pulse, bite crunch, crack, hurt, eat, drink, craft, stab, fire crackle, rain loop, radio
   crackle, crash rumble, chapter jingle (all synthesized, soft envelopes, filtered).
7. **Tests (`tools/test.mjs`):** keep the existing control checks (adapted), add: shark exists and bites a block;
   swimming hurts; hunger/thirst go down; a fish is cooked and eaten; crafting works (keys); save and load work (real
   reload + Continue); no island visible; chapter completes; no console errors.
8. **Store media:** `tools/shots.mjs` → shark fin near the raft, crafting menu, campfire with fish, chapter card;
   `tools/record.mjs` → `store/preview_ch1_1280x720.mp4` (~30 s).
9. Rebuild `build/`, commit on `claude/artifact-session-ookvec` (no push).
