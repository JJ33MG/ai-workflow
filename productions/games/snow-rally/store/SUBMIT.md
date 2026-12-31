# Nordlight Rally: CrazyGames submission

Upload `snow-rally.zip` (in this folder; @ZIP@ KB zipped, @RAW@ KB unpacked, @N@ files). HTML5 / WebGL 2 (three.js, bundled). The zip's
`index.html` loads the CrazyGames SDK v3 (`https://sdk.crazygames.com/crazygames-sdk-v3.js`); that is its only outside request. Our own
site's build has no SDK. Rebuild with `node build.mjs --zip`.

Covers: `cover_landscape_1920x1080.png`, `cover_portrait_800x1200.png`, `cover_square_800x800.png`: a real moment of a race (round 1,
Aurora Pass: the own car sideways in a snow bend, a rival right behind), drawn by the game at each size from a camera beside the road,
with only the title added (`tools/cover_shots.mjs`, `tools/cover_plan.json`, `tools/render_covers.mjs`).
Preview videos: `preview_landscape_1920x1080.mp4`, `preview_portrait_1080x1620.mp4` (@LEN@ s, 30 fps, H.264, no sound, first frame = the
cover, then the start, a jump, a slide past a rival, the jump over the train, the jump over the lava and the finish; the normal picture of
the game at real speed, played by an automatic driver, without the pause buttons; `tools/make_previews.mjs`). Not in git (mp4s are ignored): they go
on the video server, the links are in `games.json` and on the Games page.

## Form answers (in the order of the portal's screens as we saw them on 15 Dec)

### Screen 0: "Before you submit" checklist
- Loads and plays in desktop Chrome within 20 seconds, no errors: tick (first load @FIRST@ KB; tested in Chromium in a sandboxed iframe on another site).
- Tested and works on mobile, or it's marked desktop only: tick (Jarne played it on a phone on 30 Dec; steering and the brake pedals are good).
- Default language is English: tick (English only).
- The first minute makes it clear what to do: tick (three steps on the front page, the controls under them, one button to drive).
- Someone other than you has tested and played the game start to finish: **not true yet on 31 Dec.** Only Jarne and automatic tests have played it.
  Tick it only after one other person (a friend, family) has driven a season; 20 to 30 minutes is enough. Never tick it because of the automatic tests.
- Not an asset-based template or a 1:1 clone; I own or have the rights to all code, art and sound: tick (own code, models, textures and sounds, all made in code; one open font, see CREDITS.txt).

### Screen 1: Upload
- Game name: `Nordlight Rally`
- Game engine: `HTML5`
- Upload files: unzip `snow-rally.zip` first, then **Select folder** and pick the unzipped folder (it holds `index.html`, `game.js`, the `part-….js` files, `CREDITS.txt` and the folder `fonts`). Select folder keeps the `fonts` folder.
- Does your game save progress?: **Yes, using the Data Module from the CrazyGames SDK**
- The game supports mobile devices: **tick**
- The game is an online multiplayer game: **leave empty** (the rivals are computer drivers)
- The game supports CrazyGames muting audio through SDK: **tick**

### Screen 2: QA
- Initial download size <50MB: Yes (automatic)
- Complies to Gameplay requirements: **Yes**
- Runs on all CrazyGames domains: **Yes** (only relative paths; the only outside request is the CrazyGames SDK)
- Browser checks: open **Preview**, press Season and drive a minute in Chrome and in Edge. Works: **Yes** for the ones you tried. Safari: we have no Safari here; if nobody tried it on a Mac or iPhone, say so.
- Device checks: open the Preview on your phone, drive a minute upright and on its side. Works: **Yes**
- No external ads: **Yes**
- Does not offer external login options: **Yes**
- In-game mention of Terms & Conditions and/or Privacy Policy: **N/A** (no account, no data collected)

### Screen 3: Details
- Category: **Driving** (if not offered: Racing, else Sports)
- Tags (max 5, pick from the list): **Racing, Car, Drifting, 3D, Championship**. If one is missing, use Rally, Snow, Jumping or Mobile.
- Short description (if there is a field for one):

```
Slide through snow, sand, mud and lava in short 3D rally races. Qualify, race four rivals and win the season.
```

- Description (copy):

```
Throw your rally car sideways through the snow, fly over a passing train and jump a river of lava. Nordlight Rally is a 3D rally game with short races of about a minute and a half, on snow, desert sand, autumn mud and volcano ash.

Drive a season: set a time in qualifying, start the race from that place and fight four rivals for points. Every rival drives the way the name says: Rhonda Bend lives for corners, and Cliff Hanger never saw a jump that was too big. Finish the season in the top three and you move up from Beginner to Amateur to Professional. Or pick a single race on any course, and a new stage every day.

- 12 courses in 4 worlds, with big jumps, shortcuts, tunnels, a waterfall and an avalanche
- Qualifying, race, points and a championship table that is always saved
- 3 levels, with rivals that keep the race close
- 6 cars: win medals to open them, then tune the gearing, tyres, suspension and brakes and pick your colours
- Race your own best time as a ghost
- Plays on computer, tablet and phone
```

- Controls (copy):

```
Computer
Drive and steer: arrow keys or W A S D (Z Q S D on a French keyboard)
Slide (handbrake): Space
Restart: R. Sound on or off: M

Phone and tablet
The car drives by itself.
Hold the left or right side of the screen to steer, hold both sides to slide.
Hold a pedal in a bottom corner to brake.
```

- Which tools did you use?: pick what the list offers: **an AI option / Claude** (the game was made with Claude; be honest), **JavaScript / HTML5**, and **three.js** if listed.

### Screen 4: Last step
- Google Play Store, iOS App Store, Steam: **leave empty**
- Marketing creatives URL: **leave empty**
- Cover images (title in the middle, clear of the label zone top-left):
  Landscape 16:9 `cover_landscape_1920x1080.png`, Portrait 2:3 `cover_portrait_800x1200.png`, Square 1:1 `cover_square_800x800.png`
- Preview videos (@LEN@ s, MP4, no sound): Landscape `preview_landscape_1920x1080.mp4`, Portrait `preview_portrait_1080x1620.mp4`
- Mobile orientation: **both** (portrait and landscape). If only one can be picked: **Landscape**.
- Submit.

Reference facts (if a field asks): plays in portrait and landscape; computer, tablet and phone; HTML5/WebGL 2 (three.js 0.170 bundled); no in-game purchases; no rewarded ads; a midgame ad is asked for only after a finished race, never after the first two and at most once every 4 minutes; PEGI 3 to 7 in tone (cars bump and roll, nobody is hurt).

## Requirements checklist

The gate with the proof per box is `docs/crazygames-eisen-dec-2026.md`. Open boxes and why are listed there and in the hand-over.

## Steps for Jarne

Nothing has been submitted. One game at a time can be under review at CrazyGames. Do these yourself:

1. Let one other person play a season: https://ai-workflow-production-4c95.up.railway.app/games/snow-rally/build/index.html
2. Download the kit (also on the dashboard, page Games, card "Nordlight Rally"):
   - Zip: https://ai-workflow-production-4c95.up.railway.app/games/snow-rally/store/snow-rally.zip
   - Covers: https://ai-workflow-production-4c95.up.railway.app/games/snow-rally/store/cover_landscape_1920x1080.png ,
     https://ai-workflow-production-4c95.up.railway.app/games/snow-rally/store/cover_portrait_800x1200.png ,
     https://ai-workflow-production-4c95.up.railway.app/games/snow-rally/store/cover_square_800x800.png
   - Videos: on the Games page once they are on the video server (landscape and portrait).
3. Open https://developer.crazygames.com/ (same account as Gravity Toss), My Games, add a new game.
4. Read the pages below once more on that day (they could not be opened from the build machine), fill in every screen with the answers above, then Submit.
5. Tell Claude the Game ID, so the Games page shows "submitted".

CrazyGames docs: https://docs.crazygames.com/requirements/technical/ , https://docs.crazygames.com/requirements/gameplay/ , https://docs.crazygames.com/requirements/quality/ ,
https://docs.crazygames.com/requirements/game-covers/ , https://docs.crazygames.com/requirements/ads/ , https://docs.crazygames.com/sdk/game/ ,
https://docs.crazygames.com/sdk/data/ , https://docs.crazygames.com/sdk/video-ads/
