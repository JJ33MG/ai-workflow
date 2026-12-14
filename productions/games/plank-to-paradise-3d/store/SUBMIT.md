# Plank to Paradise: CrazyGames submission

Upload `plank-to-paradise-3d.zip` (in this folder; 1.4 MB zipped, 2.2 MB unpacked, 5 files: `index.html`, `game.js`,
`audio/music_ocean.mp3`, `CREDITS.txt`). HTML5 / WebGL (three.js, bundled). The zip's `index.html` loads the CrazyGames
SDK v3 (`https://sdk.crazygames.com/crazygames-sdk-v3.js`); that is its only outside request. Our own site's build has no SDK.
Rebuild with `npm run build -- --zip` (or `node build.mjs --zip`).

Covers: `cover_landscape_1920x1080.png`, `cover_portrait_800x1200.png`, `cover_square_800x800.png` (a real in-game
frame, `frame_*.png`, with only the title; made by `tools/cover_shots.mjs` + `tools/render_covers.mjs` from `cover_template.html`).
Preview videos: `preview_landscape_1920x1080.mp4`, `preview_portrait_1080x1620.mp4` (18 s, 30 fps, H.264, no sound,
opening on the cover; real play from all four chapters; `tools/make_previews.mjs`). Not in git (mp4s are ignored): they
are on the build machine in this folder and must be put on the video server before Jarne can download them.

## Form answers

**Title**
Plank to Paradise

**Short description**
Your plane goes down at sea and you wake up on a single plank. Grow a raft, fend off the shark, sail through a storm to an island and bring the other survivors home.

**Description (long)**
Plank to Paradise is a cozy 3D survival adventure in a blocky world, told in four chapters.

Chapter 1, On the raft: your plane has crashed into the ocean and all you have is one plank and a hook. Fish planks, palm leaves and scrap out of the water, grow your raft block by block, craft a spear and scare off the shark that keeps circling and biting chunks out of your raft. Keep an eye on hunger and thirst: catch fish, cook them on a campfire and boil seawater into something drinkable. A crackling radio tells you that you are not the only survivor.

Chapter 2, Sailing: build a sail and a rudder and steer by the map and the wind. Rescue a dog or a cat drifting on a door, ride out a storm with lightning and towering waves, and follow the smoke on the horizon to an island.

Chapter 3, The island: gather, chop, dig and build. Make a camp with a real hut, find fresh water at the waterfall, plant crops, hunt with a bow and raise an antenna on the hill so the radio can reach the others.

Chapter 4, Paradise: sail out to the three survivors on their islets and bring them home, build a village together and spend an evening around the fire. When a ship finally appears, the last choice is yours: light the signal fire and go home, or stay in Paradise.

Features:
- Four chapters with a story, clear goals and a checklist that always tells you what to do next
- Real stakes: hunger, thirst, the shark, the storm (you can die, and your things float nearby for a while)
- Crafting, building with blocks, cooking, farming, fishing, a bow, a pet that follows you
- Day and night, rain, storms and a calm ocean soundtrack; all models, textures and sounds made for this game
- Saves automatically; continue any time
- English and Dutch

**Controls**
- Move: W A S D or the arrow keys (AZERTY: Z Q S D works, the keys are read by position)
- Look around: mouse (click the game to start; the pointer is locked while playing)
- Use / throw the hook / hit / chop: left mouse button or F (hold to reel in)
- Remove a block, dig, pick up: right mouse button or R (hold)
- Jump / swim up: Space
- Pick an item: Q / E, mouse wheel or 1-9; Tab switches the item group (island)
- Craft menu: C. Map: M. Village menu: V (chapter 4)
- Pause / settings (mouse sensitivity, invert Y, language): P, or Esc to release the mouse

**Category**
Adventure (alternative: Survival / Simulation, whichever the form offers)

**Tags** (pick the ones the form offers)
Survival, Adventure, 3D, Crafting, Building, Ocean, Raft, Shark, Island, Sandbox, Blocky, First Person, Story, Mouse, Keyboard, 1 Player

**Orientation**
Landscape.

**Mobile support**
No: desktop only (mouse and keyboard, first-person view with pointer lock). There are no touch controls.

**Technology**
HTML5, WebGL (three.js 0.170, bundled), JavaScript, Web Audio. One music file (Mixkit, free licence; see CREDITS.txt), all sound effects synthesised in code.

**Progress save**
Yes, using the Data Module from the CrazyGames SDK (the game saves through `SDK.data`; if the module is not enabled it falls back to localStorage). Save size about 1-4 KB.

**Ads / in-game purchases**
No in-game purchases. A midgame ad is requested only at the three chapter breaks (on the "next chapter" button of the chapter card), with the game paused and muted while it plays; in Basic Launch ads are disabled and the game simply continues.

**Age**
PEGI 12 compatible: mild cartoon peril in a blocky style (a shark, a boar you can hunt with a bow); no blood or gore (damage shows as a red screen edge), no bad language.

## Requirements checklist (CrazyGames docs, read 13 Dec 2026)

| Requirement | Status |
|---|---|
| Initial download ≤ 50 MB (≤ 20 MB for the mobile homepage) | OK: 2.2 MB in total |
| Total size ≤ 250 MB, ≤ 1500 files | OK: 5 files |
| Relative paths only | OK |
| SDK v3: `init` before use | OK (src/platform.js, at most 4 s wait so a blocked script never stalls the game) |
| `gameplayStart` when playable / `gameplayStop` on breaks | OK: start when you are in control; stop on the menu/pause (pointer released), chapter cards and the prologue |
| `loadingStart` / `loadingStop` | OK |
| Respect `muteAudio` (and its change listener) | OK: music and effects silenced, wins over the game's own sound |
| Mute and pause during a video ad, block input until `adFinished`/`adError` | OK: muted on `adStarted`, the chapter card stays up until the ad ends or fails; a second click is ignored |
| Game continues when ads are disabled (Basic Launch, adblock, unfilled, cooldown) | OK (tested with a stand-in SDK) |
| Save progress through the Data Module | OK, localStorage fallback when the module is off; well under the 1 MB limit |
| Language from `systemInfo.locale`, English fallback | OK: Dutch for nl-*, English otherwise; the player's own pick in settings wins |
| English localisation | OK |
| No custom fullscreen button | OK: none |
| No external links / cross-promotion / external ads / external login | OK: none in the game (CREDITS.txt only names licences) |
| Consistent physics at any refresh rate | OK: fixed 1/30 s simulation steps |
| `user-select: none` on the page | OK |
| Readable at 821x462 to 1920x1080 | OK, checked at 821x462 and 1280x720; the key-hint line wraps on small frames |
| Works on Chrome/Edge | OK (tested in Chromium) |
| Runs as the portal runs it | OK (14 Dec, `tools/test_iframe.mjs`): the zip unzipped, served from its own origin inside a sandboxed cross-origin iframe, at 1280x720 and 821x462, with a stand-in SDK v3 on the real SDK URL, with the SDK blocked (adblock) and with no SDK: init before any call, loadingStart/Stop, gameplayStart only once in control, gameplayStop on pause and chapter cards, ad mutes on adStarted and resumes on adFinished/adError, saves in the data module only and Continue after a reload, no console errors, no requests besides its own files and sdk.crazygames.com |
| Works on Safari | Not tested (no Safari here). Pointer lock and WebGL work in Safari in principle |
| Smooth on a 4 GB Chromebook | Not verified: it is a real 3D game with shadows; may be slow on weak devices |
| Mouse, keyboard and touch if mobile is supported | Desktop only: we answer "no mobile", so touch is not required. Cannot be offered on phones/tablets |
| Restricted keys (Esc, Ctrl+W) | Esc is not a game key, but the browser uses Esc to release the mouse pointer; in CrazyGames fullscreen that also leaves fullscreen. P pauses without leaving fullscreen |
| Don't use touch detection for mobile controls | OK (no mobile controls) |
| Land in gameplay within 1 click (Full Launch only) | Partly: a "New game" click, then a 7 s skippable prologue (any key skips) |
| PEGI 12 | OK |
| Originality (name, art, story) | OK: own name, story, characters, models, textures and sounds |
| Covers: 1920x1080, 800x1200, 800x800, only the title, no borders/logos | OK |
| Preview: 15-20 s, ≤ 50 MB, landscape 1080p 16:9 and portrait 1080x1620 2:3, no sound, cover as first frame, no black bars | OK: 18 s each |

## Steps for Jarne

Nothing has been submitted. Do these yourself:

1. Play it first: https://ai-workflow-production-4c95.up.railway.app/games/plank-to-paradise-3d/build/index.html
2. Download the kit (dashboard, page Games, card "Plank to Paradise 3D"):
   - Zip: https://ai-workflow-production-4c95.up.railway.app/games/plank-to-paradise-3d/store/plank-to-paradise-3d.zip
   - Covers: https://ai-workflow-production-4c95.up.railway.app/games/plank-to-paradise-3d/store/cover_landscape_1920x1080.png ,
     https://ai-workflow-production-4c95.up.railway.app/games/plank-to-paradise-3d/store/cover_portrait_800x1200.png ,
     https://ai-workflow-production-4c95.up.railway.app/games/plank-to-paradise-3d/store/cover_square_800x800.png
   - The two preview videos (once they are on the video server; they are not in git).
3. Open the CrazyGames Developer Portal: https://developer.crazygames.com/ and log in with the account you used for Gravity Toss.
4. Add a new game and upload `plank-to-paradise-3d.zip` as an HTML5 game (same flow as Gravity Toss).
5. In the portal's preview (their QA tool), play a minute: you should see the SDK events (loading, gameplay start/stop) without errors.
6. Fill in the form with the answers above. Important choices: Orientation landscape; mobile/touch: no (desktop only);
   Progress save: "Yes, using the Data Module from the CrazyGames SDK".
7. Upload the 3 covers and the 2 preview videos, then submit.
8. Tell Claude the Game ID, so the Games page shows "submitted".

CrazyGames docs used: https://docs.crazygames.com/requirements/technical/ , https://docs.crazygames.com/requirements/gameplay/ ,
https://docs.crazygames.com/requirements/game-covers/ , https://docs.crazygames.com/requirements/ads/ , https://docs.crazygames.com/sdk/game/ ,
https://docs.crazygames.com/sdk/data/ , https://docs.crazygames.com/sdk/video-ads/
