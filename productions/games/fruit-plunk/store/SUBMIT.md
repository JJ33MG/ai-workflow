# Fruit Plunk: CrazyGames submission

Upload `../fruit-plunk.zip` (one `index.html` plus `CREDITS.txt`; everything inline, no network requests, about 95 KB).
This build has `CG = true`: it saves nothing and every level is open from the start (Basic Launch, no SDK).

## Game

- **Title:** Fruit Plunk
- **Game type / technology:** HTML5 (plain JavaScript and canvas, no engine)
- **Zip file:** `fruit-plunk.zip` (index.html at the root of the zip)
- **Orientation:** both (landscape and portrait; the camera fits the screen and follows the arrow on narrow screens)
- **Mobile support:** yes, phones and tablets, touch, portrait and landscape
- **Desktop:** yes, mouse
- **Multiplayer:** no, single player
- **Languages:** English
- **Saves progress:** no (CrazyGames build); levels are all open
- **In-game purchases:** none. **Ads:** none. **SDK:** not used (Basic Launch)
- **Ages / audience:** everyone, family friendly. No blood or violence: the arrows have suction cups; a bonk makes the buddy faint for a moment with stars around the head, and the text says he or she is fine.
- **Assets:** all drawings, characters and sounds are made in code for this game. Fonts Baloo 2 and Nunito (SIL Open Font License 1.1), listed in CREDITS.txt.

## Short description

Drag back, let go, plunk! Shoot the fruit off your buddy's head with a suction-cup arrow, and please don't bonk the buddy.

## Long description

Fruit Plunk is a cartoon archery game about a brave buddy, a piece of fruit and a suction-cup arrow. Drag back to pull the bow, set the angle and the power, and let go. The arrow flies on a real arc, drifts in the wind and sticks wherever it lands.

Hit the fruit and your buddy cheers in a shower of confetti. Miss by a hair and they yelp. Hit the buddy instead and the suction cup sticks to their forehead: BONK, they faint on the spot, and you try again.

Play 22 levels in four places with four buddies: Pip in the Orchard, Grandpa Gus on Windy Hill, Lulu on Sunny Beach and Big Bert at the Sunset Fair. Each level adds a twist:
- farther shots and wind, shown by the windsock and the wind meter
- buddies rolling on skateboards or bouncing on a trampoline
- the apple gets smaller: pear, then a tiny cherry
- fruit balanced on a top hat or a stack of books
- fences, hedges, balloons and birds that fly off with your arrow

Every level gives you a few arrows. Plunk the fruit with your first arrow for 3 stars.

## Controls

- **Mouse:** press anywhere, drag back to aim and set power, release to shoot.
- **Touch:** touch anywhere, drag back, lift your finger to shoot.
- The dotted line shows the start of the arc. The numbers next to the archer show the angle and power, so you can adjust your next shot. Press the speaker button to mute.

## Category and tags

- **Category:** Casual (or Shooting, if you want it listed with the archery games)
- **Tags:** archery, bow, arrow, shooting, physics, skill, aim, fruit, apple, cartoon, funny, 2d, family friendly, kids, mouse, touch, mobile, one button / easy controls

## Store art (in this folder)

- Covers: `cover_landscape_1920x1080.png` (16:9), `cover_portrait_800x1200.png` (2:3), `cover_square_800x800.png` (1:1). The title is kept clear of the top-left corner.
- Preview videos, 18 s each, H.264, no sound, real gameplay with three hits and one bonk: `preview_landscape_1920x1080.mp4`, `preview_portrait_1080x1620.mp4`.
- To redraw the covers: `node tests/covers.cjs` (uses `cover_template.html`, which shows the game's `#cover` mode). To record the previews again: `node tests/rec.cjs 1280 720 <dir>` and `node tests/rec.cjs 720 1080 <dir>`, then scale them with ffmpeg as above.
