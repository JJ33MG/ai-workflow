# Small map: how it hangs in the game

`src/minimap.js` (drawing and `CSS`), test `test/snow-rally-minimap.test.ts`. The next 300 m of road, driving direction up. Cream = straight, gold = bend under 105 m radius, coral = under 62 m. Light blue chevron = jump, chequered bar = where the drive ends, dots = rivals on this stretch.

| Moment | Call |
|---|---|
| once | add `CSS` to the page like `GARAGE_CSS`; `mini = makeMinimap({ root: $("hud") })`. Inside `#hud` it shows and hides with the race on its own |
| `reset()` | `mini.set(T, end)`; `end` = `T.finish` or the line of the qualifying lap |
| `dressAll()` | `mini.colors(liveries of the rivals, in order, .map((l) => l.paint))`. Without it all dots are light blue; a rival's own `color` goes first |
| `hud(dt)` | `if (state === "race" \|\| state === "count") mini.draw(me, rivals)`, before the `hudT` return. It limits itself to 30 drawings a second |
| no map wanted | `mini.show(false)` |

`me` needs `s, x, z, h`; a rival needs `s, x, z` (qualifying: an empty array).

Place: bottom left corner. With `body.touch` it stands to the right of the left steering arrow (left edge + arrow + 16 px, 116 x 124). It never takes a touch. Not drawn: shortcuts and obstacles, the pace notes at the top announce those.
