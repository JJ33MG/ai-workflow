# Career: how it hooks into main.js

Files: `src/career.js` (rules, pure), `src/drivers.js` (drivers, teams, crews), `src/save.js` (the one save), `src/career-ui.js` (screens and `CSS`).
No change in physics.js is needed: all styles use numbers that `makeRivals(..., drivers)` already has. Tests: `test/snow-rally-career.test.ts`.

## Calls
| When | Call |
|---|---|
| after `platform.init()` | `app = openSave({ load, save }, { local: (k) => localStorage.getItem("rally." + k) })` |
| once | add `CSS` as a style; `ui = makeCareerUI({ app, courses: COURSES, onRace, onExit: toTitle })` |
| title button | `careerEntry(app.career)` gives `{ title, sub, running }`; click: `ui.show()` |
| `onRace(race)` or own button | `race = app.nextRace()` = `{ course, level, seed, round, rounds, goal: { kind, text }, drivers[4] }`; own button calls `app.proceed()` first |
| field in `reset()` | `makeRivals(T, stage.ref, race.seed, race.level, 4, race.drivers)`; car i + 1 wears `race.drivers[i].livery` |
| `finish()`, before any screen | `app.finishRace({ course, medal, playerTime, playerPlace, cars: [{ who, place, time, crashes }] })`; saved when it returns; gives `{ money, unlocked: [], counted, goal: { text, done } }` |
| instead of `showOver()` | `ui.show({ medal, isBest, unlocked: ["car name"] })` |
| garage | `app.garage`, `app.setGarage(object)` (same save and backup) |

**`medal` ("gold", "silver", "bronze" or null) must be in the result of `finishRace`**, and the player's `crashes` too: two of the three goals are read from them. Without them those goals always count as missed.

## Good to know
- Nothing is saved at the start of a race. Leaving or restarting (R) mid-race: the round is still to be driven. After the finish it counts, once; a second call changes nothing.
- While `body.career` is on, career-ui stops every key except M before it reaches window. On the result, R, Space and Enter are the main button. A key still held from the race, or pressed in the first 0.4 s, does nothing.
- The level of the career is `race.level`; do not write it to the key `level` (that one is for single races).
- Keys used: `career` and `career.bak`. Best times, ghosts, medals and settings keep their own keys.
- Old saves: raise `VERSION` in save.js and add one step to `STEPS`; never change an old step. Removed courses or drivers are replaced when a save is opened.

## Rules
- Same four rivals for a whole season, all start every round, so the board needs no made-up results. 10-7-5-3-1 points. No bonus for the fastest time: in one race that is nearly always the winner.
- Three teams: two with two cars, one with one car whose points count twice.
- Top three move up a level. The first professional season has rivals 3.5% slower than a single professional race; after a title they get the normal pace, then 0.6% faster per title, twice.
- `pace` of each driver evens out what the style costs or gains (within 1.5%, tested). Change a style: run `STYLES=1 npx vitest run test/snow-rally-career.test.ts --reporter=verbose` and set `pace` again.
