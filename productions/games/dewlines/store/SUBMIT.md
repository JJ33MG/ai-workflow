# Dewlines: CrazyGames submission

Upload `dewlines.zip` (one self-contained `index.html` + `CREDITS.txt`, 85 KB; no network requests, no SDK, Basic Launch).
The CrazyGames build (`const CG = true`) saves nothing and opens all 56 levels.

## Form answers

**Title**
Dewlines

**Short description**
Turn the clay pipes so water runs from the spring to the thirsty flowers, and watch them bloom. 56 calm puzzles.

**Description (long)**
Dewlines is a calm pipe-turning puzzle for a quiet break. Each level is a little wooden garden bed of clay pipes. Tap a tile to turn it, lead the water from the stone spring to the sleepy flower, and watch it bloom with a shower of petals.

56 handcrafted levels in seven gardens, from tiny 3x3 beds to 8x8 brain teasers:
- Sprout Patch: learn the basics.
- Clover Meadow: bigger beds, and not every pipe is needed.
- Stone Path: stone tiles are set in place and cannot turn.
- Twin Blooms: split the water so two flowers drink at once.
- Little Bridges: streams cross over each other without mixing.
- Not a Drop: nothing may spill, so every open pipe end must be closed.
- Midnight Pond: everything at once (stones, bridges, twin flowers, no-spill ponds) on the biggest beds.

Each garden starts gently with its new twist and ends with a real brain teaser. Every level is checked by a solver, so every one can be solved. Finish in the fewest moves for three stars. Stuck? Undo a move or ask for a hint, which turns one tile the right way. Soft sounds, gentle animations, no timers and no pressure.

**Controls**
- Mouse: click a tile to turn its pipe a quarter turn clockwise.
- Touch: tap a tile to turn it.
- Undo button (or Ctrl+Z / Cmd+Z): take back the last move.
- Hint button: turns one tile into place (a level finished with a hint gets at most two stars).
- Restart button: start the level again.
- Level button (top left): pick any level. Speaker button: sound on or off.

**Category**
Puzzle

**Tags** (pick the ones the form offers)
Puzzle, Logic, Brain, Relaxing, Casual, Pipe, Connect, Water, Flower, Mouse, Touch, 1 Player

**Orientation**
Both. The layout adapts: portrait puts the buttons under the board, landscape (including phones on their side) puts the buttons beside it.

**Mobile support**
Yes: phones and tablets, touch controls, portrait and landscape. Tested at 390x844 (phone portrait), 844x390 (phone landscape) and 1366x768 (desktop). All tap targets are at least 44 px; the largest (8x8) boards keep tiles about 42 px wide on a 390 px screen and on a phone held sideways.

**Technology**
HTML5 (canvas + WebAudio), plain JavaScript, no libraries, no external requests. Sounds are synthesised in code. Fonts (Fredoka, Nunito; SIL OFL 1.1) are embedded.

**Saving / progress**
CrazyGames build: no saving (all levels open). Other builds save stars and level in localStorage.

**Ads / in-game purchases**
None.

## Media
- Covers: `cover_landscape_1920x1080.png`, `cover_portrait_800x1200.png`, `cover_square_800x800.png` (title kept clear of the top-left label area).
- Previews: `preview_landscape_1920x1080.mp4`, `preview_portrait_1080x1620.mp4` (18 s, 30 fps, H.264, no audio): real play of level 10 and level 26 being solved, water running through, flowers blooming, the star card.
