# Plank to Paradise — Milestone 1 (ocean slice) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A playable, polished ocean slice of Plank to Paradise (crash intro → first 10–15 minutes on the raft → "Build a sail" → "An island on the horizon…"), served at `/games/plank-to-paradise/build/index.html` and listed on the dashboard's Games page with status "testing".

**Architecture:** Phaser 3 draws the world (water, raft, debris, player, shark, weather, light) from textures that are drawn at boot with canvas code following one style sheet; the HUD, menus and onboarding overlay are plain DOM over the canvas, using icons cut from the same textures. All rules (items, recipes, inventory, survival, raft grid, goals, death/backpack, save format, clock) live in pure modules under `src/logic/` that run in Node for unit tests; scenes only wire input, drawing and sound to them. esbuild bundles everything (Phaser included) into `build/game.js`; no network at runtime.

**Tech Stack:** Phaser 3.90.0 (pinned, bundled), esbuild 0.25.10, @fontsource/fredoka 5.3.1 (OFL), Node `node:test` for game logic, Playwright (preinstalled Chromium) for the playthrough, vitest for the server/dashboard change.

**Spec:** `docs/superpowers/specs/2026-12-12-plank-to-paradise-design.md`

## Global Constraints

- Free assets only: no purchases, no sign-ups. kenney.nl and opengameart.org are not reachable from this network, so all art is drawn by us in code from one style sheet (`src/style.js`); credits list every outside file.
- Music: Mixkit tracks through the Brain's `/api/stock/music` (Mixkit Stock Music Free License); effects synthesized by us (`tools/sfx.py`), soft envelopes, low-passed, no pure tones; music clearly under effects.
- Controls: WASD + arrows + ZQSD (AZERTY), mouse; touch joystick + buttons. No Esc / Ctrl+W bindings.
- English UI text, short; icons wherever possible; onboarding is played with a gesture overlay, never text pages.
- Death: lose only what you carry → floating backpack bundle recoverable for 3:00 of play time; chest contents and everything built stay; the hook level is kept; respawn on the raft centre.
- Save: autosave to localStorage key `ptp.save.v1`; `src/platform.js` stubs the CrazyGames SDK v3 (gameplayStart/Stop, loadingStart/Stop, data module) so it can be wired in milestone 3. No ads in this slice.
- Download well under 25 MB; target 60 fps desktop.
- Dashboard frontend: plain ES modules, `h()` text nodes only, no `innerHTML`.
- Commits end with the session's Co-Authored-By / Claude-Session lines; no push.

## Review Focus

- Death while the backpack is empty or while an earlier bundle is still floating → no empty bundle; a second death merges into one bundle with the newest timer.
- Shark targeting when every edge tile carries an object, or the raft is a single plank → it never destroys the centre tile or a tile with an object; it circles instead.
- Placing a tile not adjacent to the raft, or an object on an occupied/absent tile → refused with a soft "no" sound, nothing consumed.
- Loading an old or corrupt save → falls back to a new game without a console error.
- Touch-only device (no keyboard) can finish every goal: joystick, Use, Craft, Bag buttons, tap-hold to throw.

---

### Task 1: Game logic modules (pure, unit tested)

**Files:**
- Create: `productions/games/plank-to-paradise/src/logic/{items.js,inventory.js,raft.js,survival.js,clock.js,goals.js,death.js,save.js}`
- Test: `productions/games/plank-to-paradise/tests/logic.nodetest.mjs` (`node --test`; not named *.test.* so the repo vitest run skips it)

**Interfaces (produces):**
- `ITEMS: Record<id, {name, kind: 'material'|'food'|'tool'|'place', food?, drink?}>`, `RECIPES: {id, out, n, needs: Record<id,number>}[]` — rope, hook upgrade, spear, fishing rod, raft tile, grill, rain catcher, chest, bed, sail.
- `inventory.js`: `add(inv,id,n)`, `remove(inv,id,n): boolean`, `has(inv,needs)`, `craft(inv,recipe,state): boolean`, `count(inv)`.
- `raft.js`: `key(x,y)`, `canPlaceTile(raft,x,y)` (empty and 4-adjacent), `canPlaceObject(raft,x,y)` (tile, no object), `edgeTiles(raft)` (biteable: not centre, no object, has an empty neighbour).
- `survival.js`: `tick(stats, dt, {sleeping})` drains hunger/thirst, drains health at 0, regenerates health when both > 50; `eat(stats,item)`.
- `clock.js`: `DAY_SECONDS = 360`; `timeOfDay(t)` → 0..1; `darkness(t)` → 0..0.5.
- `goals.js`: ordered `GOALS` with `done(state)` predicates; `current(state)`, `advance(state)`.
- `death.js`: `die(state)` → moves backpack into `state.bundle {items, x, y, left: 180}` (merging with an existing bundle), keeps chests/raft/hook level, respawn stats; `tickBundle(state,dt)`; `recover(state)`.
- `save.js`: `serialize(state)`, `deserialize(json)` (returns null on bad/old data), `SAVE_KEY = 'ptp.save.v1'`.

- [x] Write tests: crafting consumes exactly the recipe; tile adjacency; edgeTiles excludes centre and object tiles; hunger 0 drains health; death moves only backpack, merges bundles, keeps chest; bundle expires at 180 s; recover restores items; save round-trip and corrupt save → null; goal order ends with "Build a sail".
- [x] Run `node --test tests/` → FAIL, implement, → PASS. Commit.

### Task 2: Style sheet, textures and sounds

**Files:** `src/style.js` (palette, outline 3 px at 1x, highlight top-left, shadow bottom-right, water drop-shadow), `src/art/draw.js`, `src/art/textures.js` (`makeTextures(scene)` + `iconURL(id)` for the DOM), `tools/sfx.py` (renders `assets/sfx/*.mp3`), `assets/music/{ocean,storm}.mp3` (Mixkit 443 and 871, re-encoded mono 96 kbps, loudness-normalized so music sits ~10 dB under effects).
- [x] Render a contact sheet of every texture (Playwright, DPR 2) and look at it; fix anything off-style.
- [x] Check every effect: peak ≤ −3 dBFS, no tone held ≥ 0.6 s. Commit.

### Task 3: Scenes, world and HUD

**Files:** `src/main.js`, `src/platform.js`, `src/audio.js`, `src/scenes/{IntroScene,GameScene}.js`, `src/world/{water,debris,hook,player,shark,weather,fishing}.js`, `src/ui/{hud,panels,touch,onboarding}.js`, `src/debug.js`, `index.html`, `build.mjs`, `package.json`.
- Crash intro (≈12 s, skip button + any key/tap), title (Continue / New game, man or woman).
- Hook: press-hold on water charges distance (max 1.1 s), release throws; hold again to reel; catch radius grows with hook level.
- Build mode: selecting a placeable shows a snapped ghost (green/red); click/tap places.
- Use (E / button): grill, rain catcher, chest, bed. Craft (C), Bag (B / Tab).
- Fishing: rod + water click → bite after 2–5 s → timing bar.
- Shark after raft ≥ 5 tiles and the spear goal; bites empty edge tiles; 3 spear hits → flees 90 s; lunges at a player on the adjacent edge.
- Storm: 60 s warning banner, 70 s storm (rain, lightning, waves that wash 1–2 loose stacks out of the backpack as hookable debris).
- Night darkness via multiply overlay; bed skips the night.
- `window.__ptp` debug hook (state, give, setTime, teleport debris, kill) only for tests.
- [x] `node build.mjs` → `build/index.html`, `build/game.js`, audio, fonts, `CREDITS.txt`, zip. Commit.

### Task 4: Playthrough, screenshots, clip

**Files:** `tests/e2e.mjs`, `tests/shots.mjs`, `tests/record.mjs`, `store/screenshot_*.png`, `store/preview_gameplay_1280x720.mp4` (git-ignored like the other preview videos).
- [x] e2e from crash to sail with real pointer/keyboard input plus debug time-skips: asserts no console errors, save/reload keeps raft + inventory, death → bundle → hook it back, chest items survive death, final banner "An island on the horizon…".
- [x] Screenshots at DPR 2: crash, onboarding, grown raft by day, night/storm, shark, crafting menu. Look at each; fix and re-shoot. Commit.

### Task 5: Dashboard

**Files:** `src/lib/games.ts` (pass `note`, list `screenshots` = store PNGs that are not covers), `src/dashboard/js/games.js` (status `testing` = "🧪 Proefversie — speel en geef feedback", show note and screenshots), `test/games.test.ts`, `productions/games/games.json` (entry slug `plank-to-paradise`, status `testing`, note `Proefversie: oceaan`).
- [x] Extend the vitest test for `note` and `screenshots` → FAIL → implement → PASS; `npm run typecheck`. Commit.
