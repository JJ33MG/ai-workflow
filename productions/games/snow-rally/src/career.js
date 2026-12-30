// Career rules: a championship year over the courses. Pure: no DOM, no clock, no Math.random; the same calls always give the same season.
// Only what happened is stored (the order of every round); points and boards are always counted from it, so they can never disagree.
import { follow, fieldPace, cleanFollow } from "./follow.js";
import { rng, LEVELS, LEVEL_KEYS } from "./logic.js";
import { DRIVERS, CREWS, TEAMS, who } from "./drivers.js";

export const TOUR = "Nordlight World Tour";
/** Every car scores, so every place is worth fighting for. No bonus for the fastest time: in one race that is nearly always the winner. */
export const POINTS = [10, 7, 5, 3, 1];
export const MONEY = [500, 350, 250, 180, 120];
export const ROUNDS = { beginner: 8, amateur: 9, professional: 10 };
/** The first three of a season move up a level. */
export const PROMOTED = 3;
export const MONTHS = ["Gearuary", "Fuelbruary", "Motorch", "Apexil", "Mayhem", "Jumpe", "Skidly", "Dustgust", "Clutchtember", "Rocktober"];
/** The world and the name of the round on every course (course names themselves come from courses.js). */
export const EVENTS = {
  aurora: ["snow", "Frozen Lake Rally"], ring: ["snow", "Ice Tunnel Trophy"], slope: ["snow", "Avalanche Dash"],
  canyon: ["desert", "Canyon Leap Rally"], eight: ["desert", "Figure Eight Cup"], train: ["desert", "Mail Train Rally"],
  falls: ["autumn", "Waterfall Rally"], giant: ["autumn", "Hollow Tree Rally"], barn: ["autumn", "Pumpkin Cup"],
  leap: ["volcano", "Giant Leap Rally"], gorge: ["volcano", "Rope Bridge Rally"], crater: ["volcano", "Lava River Cup"],
};
export const eventOf = (course) => ({ course, world: EVENTS[course]?.[0] ?? "snow", name: EVENTS[course]?.[1] ?? "Lost Rally" });
const ALL = Object.keys(EVENTS), WORLDS = ["snow", "desert", "autumn", "volcano"];

const shuffle = (list, r) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mix = (seed, a, b = 0) => (Math.imul(seed ^ 0x9e3779b9, 31) + Math.imul(a + 1, 0x85ebca6b) + Math.imul(b + 1, 0xc2b2ae35)) >>> 0;

/** The order of a season: every world at least twice, never the same world twice in a row, no course twice. The very first round of a
 *  career is the course a new player already knows. `last` is the previous calendar: the new one opens somewhere else. */
export function makeCalendar(seed, season, level, last = null) {
  const n = ROUNDS[level];
  for (let t = 0; ; t++) {
    const r = rng(mix(seed, season, t)), per = WORLDS.map((w) => shuffle(ALL.filter((k) => EVENTS[k][0] === w), r));
    const extra = shuffle(per.map((l) => l[2]), r).slice(0, n - 8), out = [];
    let pool = shuffle([...per.flatMap((l) => l.slice(0, 2)), ...extra], r);
    if (season === 1) { pool = pool.filter((k) => k !== "aurora"); if (pool.length === n) pool.splice(pool.findIndex((k) => EVENTS[k][0] === "snow"), 1); out.push("aurora"); }
    while (pool.length) { const i = pool.findIndex((k) => !out.length || EVENTS[k][0] !== EVENTS[out[out.length - 1]][0]); if (i < 0) break; out.push(...pool.splice(i, 1)); }
    if (out.length === n && !(last && out[0] === last[0])) return out;
  }
}

/** phase: "race" (the next round is still to be driven), "result" (its result is on the screen), "end" (the season is over). */
/** follow: how fast the field already is for this player (follow.js), from an earlier career or from single races. */
export function newCareer(seed, level = "beginner", follow = {}) {
  const lv = LEVELS[level] ? level : "beginner";
  return { seed: seed >>> 0, season: 1, level: lv, crew: [...CREWS[lv]], calendar: makeCalendar(seed >>> 0, 1, lv), results: [], phase: "race", history: [], follow: cleanFollow(follow) };
}
export const cast = (c) => ["player", ...c.crew];

/** How much slower than in a single race: the favourite of the season and the other three. Measured with tools/title.mjs. */
const FIELD = { beginner: [0.98, 0.995], amateur: [0.988, 1.005], professional: [[0.972, 1], [0.965, 0.995], [0.96, 0.99]] };
/** One rival is the title favourite of the season: in front nearly every round, so the title is a fight until the last rounds. */
export const favourite = (c) => c.crew[mix(c.seed, c.season, 77) % c.crew.length];
/** The four rivals of the next round, fastest first (makeRivals gives place i the pace of LEVELS[level].pace[i]). Who is in form
 *  changes per round: own strength, a world they like, and the day. One rival per level is the strongest, so there is somebody to beat. */
export function nextRace(c) {
  if (c.phase === "end") return null;
  const round = Math.min(c.results.length, c.calendar.length - 1), course = c.calendar[round], seed = mix(c.seed, c.season * 100 + round), r = rng(seed), { world } = eventOf(course);
  const ace = favourite(c), form = c.crew.map((id) => { const f = DRIVERS[id].form; return { id, k: f.base + (f[world] ?? 0) + r() * 0.6 + (id === ace ? 0.5 : 0) }; }).sort((a, b) => b.k - a.k);
  // [the favourite, the others]; every professional title makes them faster, up to a point
  const titles = c.history.filter((h) => h.level === "professional" && h.place === 1).length, [lead, rest] = c.level === "professional" ? FIELD.professional[Math.min(2, titles)] : FIELD[c.level];
  // nobody stays last for ever: every season in a row outside the top three gives the rivals 2.5% less, three times at most
  let ease = 0; for (const h of [...c.history].reverse()) { if (h.level !== c.level || h.place <= PROMOTED || ease >= 3) break; ease++; }
  // how the last races went: a step faster after a clear win, slower after a place among the last two (follow.js)
  const own = fieldPace(c.follow, c.level), goal = goalOf(c, round, form);
  return { course, grid: gridFor(c, c.grid), level: c.level, seed, round, rounds: c.calendar.length, goal: { ...goal, text: goalText(goal) }, drivers: form.map(({ id }) => ({ ...DRIVERS[id], pace: DRIVERS[id].pace * ((id === ace ? lead : rest) + ease * 0.025) * own })) };
}

/** One small goal per round, for the fun of it: no points. It changes kind every round and fits the level. */
const RANK = { gold: 3, silver: 2, bronze: 1 }, GOALS = ["beat", "clean", "medal"];
export const goalText = (g) => (!g ? "" : g.kind === "beat" ? `Finish ahead of ${who(g.who).name}` : g.kind === "medal" ? `Win ${g.medal} or better` : g.max ? `At most ${g.max} crashes` : "No crash");
function goalOf(c, round, form) {
  const kind = GOALS[(round + mix(c.seed, c.season) % 3) % 3];
  return kind === "beat" ? { kind, who: form[c.level === "amateur" ? 0 : 1 + (mix(c.seed, c.season, round) % 2)].id } : kind === "medal" ? { kind, medal: c.level === "amateur" ? "silver" : "bronze" } : c.level === "beginner" ? { kind, max: 2 } : { kind };
}
const reached = (g, order, crashes, medal) => (g.kind === "beat" ? order.indexOf("player") < order.indexOf(g.who) : g.kind === "medal" ? (RANK[medal] ?? 0) >= RANK[g.medal] : crashes <= (g.max ?? 0));
export const goalsDone = (c) => c.results.filter((r) => r.goal?.done).length;

/** Drivers' board after `n` rounds: points, then more wins, then more second places and so on, then the better last round. */
export function standings(c, n = c.results.length) {
  const rows = cast(c).map((id) => ({ id, points: 0, places: POINTS.map(() => 0), last: 9 }));
  for (const res of c.results.slice(0, n)) res.order.forEach((id, i) => { const row = rows.find((x) => x.id === id); if (row) { row.points += POINTS[i]; row.places[i]++; row.last = i; } });
  rows.sort((a, b) => b.points - a.points || b.places.reduce((d, x, i) => d || x - a.places[i], 0) || a.last - b.last);
  return rows.map((row, i) => ({ ...row, wins: row.places[0], place: i + 1 }));
}
/** Teams' board: all points of the team. The team with one car in the season counts it twice, so two cars are no head start. */
export function teamStandings(c, n = c.results.length) {
  const rows = Object.keys(TEAMS).map((id) => ({ id, points: 0, best: 9, cars: 0 }));
  standings(c, n).forEach((d) => { const t = rows.find((x) => x.id === who(d.id).team); t.points += d.points; t.cars++; t.best = Math.min(t.best, d.place); });
  for (const t of rows) if (t.cars === 1) t.points *= 2;
  return rows.filter((t) => t.cars).sort((a, b) => b.points - a.points || a.best - b.best).map((t, i) => ({ ...t, place: i + 1 }));
}
/** A board with how far everyone moved in the last round (+ = up); nobody moves in the first one. */
export function moved(board, c) {
  const now = board(c), n = c.results.length, old = n > 1 ? board(c, n - 1) : now;
  return now.map((row) => { const o = old.find((x) => x.id === row.id); return { ...row, up: o.place - row.place, won: row.points - (n > 1 ? o.points : 0) }; });
}

/** The start order of the round that is to come, if it was driven: { order: five ids, times }. */
const gridFor = (c, g) => (c.phase !== "end" && g && g.round === (c.phase === "result" ? -1 : c.results.length) && Array.isArray(g.order) && g.order.length === 5 && cast(c).every((id) => g.order.includes(id)) ? { order: [...g.order], times: g.order.map((_, i) => (Number.isFinite(g.times?.[i]) ? g.times[i] : null)) } : null);
/** Keeps the result of the qualifying, once per round. */
export function setGrid(c, grid) { if (c.phase !== "race" || gridFor(c, c.grid)) return c; const g = { round: c.results.length, order: grid.order, times: grid.times }; return gridFor(c, g) ? { ...c, grid: g } : c; }
/** The result of the round that was just driven. A second call for the same round, or one for another course, changes nothing.
 *  cars: [{ who, place, time, est, crashes }] and medal (for the goal) as main.js makes them; whatever is missing is filled in, so a round never gets lost. */
export function finishRace(c, result) {
  if (c.phase !== "race" || c.results.length >= c.calendar.length || result?.course !== c.calendar[c.results.length]) return { career: c, money: 0, counted: false };
  const all = cast(c), num = (v) => (Number.isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : null), cars = [];
  for (const x of [...(Array.isArray(result.cars) ? result.cars : [])].filter(Boolean).sort((a, b) => a.place - b.place)) if (all.includes(x.who) && !cars.some((y) => y.who === x.who)) cars.push(x);
  if (!cars.some((x) => x.who === "player")) cars.splice(Math.min(cars.length, Math.max(0, (result.playerPlace ?? 5) - 1)), 0, { who: "player", time: result.playerTime });
  for (const id of all) if (!cars.some((x) => x.who === id)) cars.push({ who: id });
  const res = { course: result.course, order: cars.map((x) => x.who), times: cars.map((x) => num(x.time)), crashes: cars.map((x) => Math.max(0, Math.min(99, Math.round(x.crashes) || 0))) };
  const at = res.order.indexOf("player"), { text, ...goal } = nextRace(c).goal; res.goal = { ...goal, done: reached(goal, res.order, Number.isFinite(cars[at].crashes) ? cars[at].crashes : 99, result.medal) };
  const { grid: _, ...rest } = c; return { career: { ...rest, results: [...c.results, res], phase: "result", follow: follow(c.follow, c.level, { times: res.times, at }) }, money: MONEY[at], counted: true, goal: { ...res.goal, text } };
}
/** Past the result: to the next round, or to the end of the season. */
export function proceed(c) {
  return c.phase !== "result" ? c : { ...c, phase: c.results.length >= c.calendar.length ? "end" : "race" };
}

/** How the season ended and where the player goes next. */
export function seasonEnd(c) {
  const board = standings(c), mine = board.find((x) => x.id === "player"), i = LEVEL_KEYS.indexOf(c.level), up = mine.place <= PROMOTED && i < LEVEL_KEYS.length - 1;
  return { board, teams: teamStandings(c), champion: board[0].id, place: mine.place, points: mine.points, wins: mine.wins, up, next: up ? LEVEL_KEYS[i + 1] : c.level };
}
export function nextSeason(c) {
  if (c.phase !== "end") return c;
  const e = seasonEnd(c), season = c.season + 1;
  return { ...c, season, level: e.next, crew: [...CREWS[e.next]], calendar: makeCalendar(c.seed, season, e.next, c.calendar), results: [], phase: "race",
    history: [...c.history, { season: c.season, level: c.level, place: e.place, points: e.points, wins: e.wins, champion: e.champion }].slice(-40) };
}

/** A career from a save: repaired where that is safe, null when it is no career at all. Drivers or courses that a later version of the
 *  game no longer has are replaced, so an update never costs a season. */
export function cleanCareer(raw) {
  if (!raw || typeof raw !== "object" || !Number.isFinite(raw.seed) || !LEVELS[raw.level] || !Number.isInteger(raw.season) || raw.season < 1 || !Array.isArray(raw.calendar) || !Array.isArray(raw.results)) return null;
  const level = raw.level, n = ROUNDS[level], swap = new Map(), crew = [];
  const old = Array.isArray(raw.crew) ? raw.crew.slice(0, 4) : []; while (old.length < 4) old.push(null);
  for (const id of old) crew.push(DRIVERS[id] && !crew.includes(id) ? id : null);
  crew.forEach((id, i) => { if (!id) { crew[i] = CREWS[level].find((x) => !crew.includes(x) && !old.includes(x)) ?? Object.keys(DRIVERS).find((x) => !crew.includes(x)); if (old[i]) swap.set(old[i], crew[i]); } });
  const all = ["player", ...crew], results = [];
  for (const r of raw.results.slice(0, n)) {
    const order = Array.isArray(r?.order) ? r.order.map((id) => swap.get(id) ?? id) : []; if (order.length !== 5 || !all.every((id) => order.includes(id))) return null; // a broken round: rather the backup
    const nums = (l, d) => all.map((_, i) => (Number.isFinite(l?.[i]) ? l[i] : d)); const g = r.goal, gw = swap.get(g?.who) ?? g?.who, goal = GOALS.includes(g?.kind) && (g.kind !== "beat" || crew.includes(gw)) && (g.kind !== "medal" || RANK[g.medal]) ? { kind: g.kind, ...(g.kind === "beat" ? { who: gw } : g.kind === "medal" ? { medal: g.medal } : g.max > 0 ? { max: Math.round(g.max) } : {}), done: g.done === true } : null;
    results.push({ course: String(r.course), order, times: nums(r.times, null), crashes: nums(r.crashes, 0), ...(goal ? { goal } : {}) });
  }
  const calendar = results.map((r) => r.course), spare = makeCalendar(raw.seed >>> 0, raw.season, level);
  for (let i = results.length; i < n; i++) { const k = raw.calendar[i]; calendar.push(EVENTS[k] && !calendar.includes(k) ? k : null); }
  calendar.forEach((k, i) => { if (!k) calendar[i] = [...spare, ...ALL].find((x) => !calendar.includes(x)); });
  let phase = ["race", "result", "end"].includes(raw.phase) ? raw.phase : "race"; if (!results.length) phase = "race"; else if (results.length >= n && phase === "race") phase = "end"; else if (results.length < n && phase === "end") phase = "race";
  const history = (Array.isArray(raw.history) ? raw.history : []).filter((h) => h && LEVELS[h.level] && Number.isInteger(h.place)).slice(-40);
  const out = { seed: raw.seed >>> 0, season: raw.season, level, crew, calendar, results, phase, history, follow: cleanFollow(raw.follow) }, g = raw.grid, grid = phase === "race" && Array.isArray(g?.order) ? gridFor(out, { ...g, order: g.order.map((id) => swap.get(id) ?? id) }) : null;
  return grid ? { ...out, grid: { round: results.length, ...grid } } : out;
}
