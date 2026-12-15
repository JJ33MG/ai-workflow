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

## Form answers (in the order of the portal's screens, 15 Dec)

### Screen 0: "Before you submit" checklist
- Loads and plays in desktop Chrome within 20 seconds, no errors: tick (2.2 MB, tested in Chromium in a sandboxed iframe).
- Tested and works on mobile, or it's marked desktop only: tick (it is marked desktop only below).
- Default language is English: tick (since 15 Dec always English; Dutch only if the player picks it in Settings).
- The first minute makes it clear what to do: tick (checklist at the top always shows the next goal).
- Someone other than you has tested and played the game start to finish: tick ONLY after Jarne (or a friend) has played all 4 chapters. Claude's automatic tests do not count.
- Not an asset-based template or a 1:1 clone; I own or have the rights to all code, art and sound: tick (own code, models, textures; sound effects made in code; one Mixkit music track with a free licence, see CREDITS.txt).

### Screen 1: Upload
- Game name: `Plank to Paradise`
- Game engine: `HTML5`
- Upload files: unzip `plank-to-paradise-3d.zip` first, then **Select folder** and pick the unzipped folder (it holds `index.html`, `game.js`, `CREDITS.txt` and the folder `audio`). Using Select folder keeps the `audio` folder.
- Does your game save progress?: **Yes, using the Data Module from the CrazyGames SDK**
- The game supports mobile devices: **leave empty** (desktop only: mouse and keyboard, no touch)
- The game is an online multiplayer game: **leave empty**
- The game supports CrazyGames muting audio through SDK: **tick**

### Screen 2: QA
- Initial download size <50MB: Yes (automatic)
- Complies to Gameplay requirements: **Yes**
- Runs on all CrazyGames domains: **Yes** (only relative paths; the only outside request is the CrazyGames SDK)
- Browser checks: open **Preview**, start a new game and play a minute in Chrome. Works: **Yes**
- Device checks: Mobile: this row should not count for a desktop-only game; if it is still shown, choose **No** (the game is not made for phones).
- No external ads: **Yes**
- Does not offer external login options: **Yes**
- In-game mention of Terms & Conditions and/or Privacy Policy: **N/A** (no account, no data collected)

### Screen 3: Details
- Category: **Adventure** (if not offered: Survival, else Action)
- Tags (max 5, pick from the list): **Survival, Crafting, 3D, Building, Island**. If one is missing, use Ocean, Shark, Sandbox or Blocky.
- Description (copy):

```
Your plane goes down at sea and you wake up on a single plank. Grow a raft, fend off the shark, sail through a storm to an island and bring the other survivors home.

Plank to Paradise is a cozy 3D survival adventure in a blocky world, told in four chapters.

Chapter 1, On the raft: all you have is one plank and a hook. Fish planks, palm leaves and scrap out of the water, grow your raft block by block, craft a spear and scare off the shark that keeps biting chunks out of your raft. Catch fish, cook them on a campfire and boil seawater to drink. A crackling radio tells you that you are not the only survivor.

Chapter 2, Sailing: build a sail and a rudder and steer by the map and the wind. Rescue a dog or a cat drifting on a door, ride out a storm with lightning and towering waves, and follow the smoke on the horizon to an island.

Chapter 3, The island: gather, chop, dig and build. Make a camp with a real hut, find fresh water at the waterfall, plant crops, hunt with a bow and raise an antenna on the hill so the radio can reach the others.

Chapter 4, Paradise: sail out to the three survivors on their islets, bring them home, build a village together and spend an evening around the fire. When a ship finally appears, the last choice is yours: light the signal fire and go home, or stay in Paradise.

Features:
- Four chapters with a story and a checklist that always shows your next goal
- Real stakes: hunger, thirst, the shark and the storm
- Crafting, building, cooking, farming, fishing, a bow and a pet that follows you
- Day and night, rain, storms and a calm ocean soundtrack
- Saves automatically, continue any time
```

- Controls (copy):

```
Click the game to start (the mouse pointer is locked while you play).
Move: W A S D or arrow keys
Look around: mouse
Use, throw the hook, hit, chop: left mouse button or F (hold to reel in)
Remove a block, dig, pick up: right mouse button or R (hold)
Jump, swim up: Space
Pick an item: Q / E, mouse wheel or 1-9; Tab switches the item group
Craft: C. Map: M. Village: V (chapter 4)
Pause and settings: P. Esc releases the mouse.
```

- Which tools did you use?: pick what the list offers: **an AI option / Claude** (the game was made with Claude; be honest), **JavaScript / HTML5**, and **three.js** if listed.

### Screen 4: Last step
- Google Play Store, iOS App Store, Steam: **leave empty**
- Marketing creatives URL: **leave empty**
- Cover images (title is centred, clear of the label zone top-left):
  Landscape 16:9 `cover_landscape_1920x1080.png`, Portrait 2:3 `cover_portrait_800x1200.png`, Square 1:1 `cover_square_800x800.png`
- Preview videos (18 s, MP4, no sound): Landscape `preview_landscape_1920x1080.mp4`, Portrait `preview_portrait_1080x1620.mp4`
- Mobile orientation: not shown for a desktop-only game; if it is, choose **Landscape**.
- Submit.

Reference facts (if a field asks): landscape; desktop only; HTML5/WebGL (three.js 0.170 bundled); no in-game purchases; a midgame ad only at the 3 chapter breaks; PEGI 12 (mild cartoon peril, no blood).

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
| Default language English | OK: always English at start (15 Dec); Dutch only when the player picks it in Settings |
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

1. Play it start to finish first (needed for the checklist): https://ai-workflow-production-4c95.up.railway.app/games/plank-to-paradise-3d/build/index.html
2. Download the kit (also on the dashboard, page Games, card "Plank to Paradise 3D"):
   - Zip: https://ai-workflow-production-4c95.up.railway.app/games/plank-to-paradise-3d/store/plank-to-paradise-3d.zip
   - Covers: https://ai-workflow-production-4c95.up.railway.app/games/plank-to-paradise-3d/store/cover_landscape_1920x1080.png ,
     https://ai-workflow-production-4c95.up.railway.app/games/plank-to-paradise-3d/store/cover_portrait_800x1200.png ,
     https://ai-workflow-production-4c95.up.railway.app/games/plank-to-paradise-3d/store/cover_square_800x800.png
   - Videos: https://ai-workflow-production-4c95.up.railway.app/files/videos/ebc7d46bd6088027.mp4 (landscape) ,
     https://ai-workflow-production-4c95.up.railway.app/files/videos/5ed964f05afd8f4e.mp4 (portrait)
3. Open https://developer.crazygames.com/ (same account as Gravity Toss), My Games, add a new game.
4. Fill in every screen with the answers above, then Submit.
5. Tell Claude the Game ID, so the Games page shows "submitted".

CrazyGames docs used: https://docs.crazygames.com/requirements/technical/ , https://docs.crazygames.com/requirements/gameplay/ ,
https://docs.crazygames.com/requirements/game-covers/ , https://docs.crazygames.com/requirements/ads/ , https://docs.crazygames.com/sdk/game/ ,
https://docs.crazygames.com/sdk/data/ , https://docs.crazygames.com/sdk/video-ads/
