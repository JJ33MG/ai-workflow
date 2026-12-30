# Front page and starting grid: how to connect them

`src/front.js` exports `makeFrontUI(options)`, `CSS`, and the pure helpers `frontText`, `gridRows`, `gridText`, `STEPS`. It only draws and calls back; it saves nothing.

## Start up (after `app`, `garage`, `careerUI` and `garageUI` exist)

```js
import { makeFrontUI, CSS as FRONT_CSS } from "./front.js"; // add FRONT_CSS to the style element
front = makeFrontUI({
  onSeason: playTour, onSingle: (kind) => play(kind), onCalendar: () => careerUI.show(), onGarage: () => garageUI.show(),
  level: () => level, setLevel, qualify: () => !!load("qualify", false), setQualify: (v) => save("qualify", v),
  best: (kind) => ..., medal: (kind) => ...,          // for the level of now; kind may be "daily"; seconds or { time }, or null
  career: () => app.career, nextRace: () => app.nextRace(), // with grid: null or { order, times }
  garage: () => garage, touch: () => touchSeen, letters: () => letters, // optional: car name and "New car", the line with the controls
});
```

## In main.js

- `toTitle()`: keep `state = "title"`, call `front.show()` instead of `drawTitle()`. `front.show("single")` opens the course picker, for example after a single race. The very first title after loading needs the same call.
- `show()` takes the classes title, race, over, career and garage off the body and sets `front` (the grid sets `grid`). The old `#title` stays hidden, so `#title`, `drawTitle`, `seg`, the world tabs and `menu` can go. Anything that tests the body class `title` must use `state === "title"` or `front.open`.
- Before **every** callback that leaves the page (season, single, calendar, garage, grid start) the page hides itself. The callback must therefore open the next thing: a race, `careerUI.show()`, `garageUI.show()` or `toTitle()`. An early `return` leaves the player with only the scenery.
- `setLevel` must not call `drawTitle`; the page draws itself again after `setLevel` and `setQualify`.
- Call `front.refresh()` where `drawTitle()` was called for a late change (keyboard letters, first touch). It does nothing when the page is closed.
- `start()` from the canvas or the title keys is no longer needed: the page covers the canvas and handles the keys. While the page or the grid is open only M reaches the game.

## Keys

Space or Enter: the coral button (Season, or Start the race). Arrows or Tab: walk over the buttons. On the grid, a held key and the first 0.4 seconds do nothing, so a key still down from qualifying does not skip it.

## The grid after qualifying

```js
front.showGrid({ grid: app.nextRace().grid, title: `Round 3 of 8, ${eventOf(course).name}`, cars: {}, onStart: () => begin() });
```

`grid.order[0]` starts first; `times[i]` belongs to `order[i]`; null shows "No time". `cars` can change a name, colour or number by id. Set `state` to something that does not drive while it is open.

## Texts that depend on the rules

- A season counts as started with a finished round, a season above 1, or a grid. Before that the page shows the text for new players, also when a career without results exists.
- "The top 3 move up" and "Up to 10 points" come from `PROMOTED` and `POINTS`.
