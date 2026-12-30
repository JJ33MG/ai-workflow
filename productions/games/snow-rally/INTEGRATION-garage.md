# Garage: how it hangs in the game

Files: `src/garage.js` (cars, tuning, unlocks, no DOM), `src/bodies.js` (car bodies), `src/garage-ui.js` (screen + `CSS`), `tools/garage.mjs` (compares the cars), `test/snow-rally-garage.test.ts`.

## Calls in main.js

| Moment | Call |
|---|---|
| start | `garage = cleanGarage(app.garage)`, then `award(garage, medals()).garage` for players who already have medals; add `GARAGE_CSS` to the page |
| build a car | `carModel(livery)` from bodies.js instead of `makeCarModel` (same options; it also places the stickers and the bigger wheels) |
| player's car | `dress(0, liveryOf(garage))` |
| start of a race | `makeCar(T, T.start, 2.1, specOf(garage, stage.world))` |
| after the medal is stored | `const won = award(garage, medals())`; `won.unlocked` holds the keys of cars that just opened; save `won.garage` with `app.setGarage` |
| `medals()` | `countMedals(load, ORDER, LEVEL_KEYS)`; the daily course does not count |
| menu | `hasNew(garage)` for a badge, `nextGoal(garage, medals())?.text` for "2 more medals" |
| screen | `makeGarageUI({ get, set, progress: medals, onChange: (l) => dress(0, l), onExit: toTitle })`, `.show()`, `.open` |
| every frame, after the camera | `if (garageUI.open) garageUI.look(camera, P, clock)`, with the rivals hidden |

`onChange` gets the livery to show. That can be a closed car the player only looks at, so use the argument and not `liveryOf(garage)`. `hide()` puts the player's own car back and clears the camera offset.

## State (career save, `save.garage`)

`{ car, open: [], seen: [], cars: { key: { paint, num, tune: { gear, tyre, susp, brake } } } }`. Only cars with an own setup are stored. `cleanGarage` repairs anything.

## Fairness

- Best time, ghost and medal belong to the course and level, not to the car, as today.
- Medal times and the rivals come from the reference run of the first car. Another car does not move them.
- A ghost is a line of positions, so any car can chase it. It is drawn in its own ghost colour and does not touch.
- The outline for collisions is the same for all cars, and so are the bodies' width and length.

## Compare the cars

`node tools/garage.mjs [courses] [runs] [beginner|average|expert] [--tune]`. Run it again after a change in physics.js.
