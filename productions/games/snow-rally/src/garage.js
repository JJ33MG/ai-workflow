// The garage: six cars, what makes each one different, when it opens, its tuning, paint and number. Pure data and logic (no
// browser, no three.js). The numbers are multipliers on today's car, the ones physics.js reads from makeCar(T, s, d, spec).

/** Worlds as in courses.js. A car or a tyre can hold better in one of them: `on` multiplies grip and pull there. */
export const WORLD_KEYS = ["snow", "desert", "autumn", "volcano"];
export const ONES = { vmax: 1, accel: 1, brake: 1, grip: 1, ice: 1, rough: 1, hand: 1, turn: 1, mass: 1 };
// what physics.js can take without changing how the game feels
export const SAFE = { vmax: [0.95, 1.08], accel: [0.88, 1.15], brake: [0.85, 1.2], grip: [0.92, 1.1], ice: [0.8, 1.3], rough: [0.8, 1.3], hand: [0.85, 1.2], turn: [0.9, 1.12], mass: [0.85, 1.2] };

/** `medals`: how many medals open it (every course and level has one). The first one is today's car: all 1, never to change. */
export const CARS = [
  { key: "pikko", name: "Pikko", kind: "Hatch", line: "No weak spot. At home everywhere.", medals: 0, spec: {}, on: {}, paint: "teal", num: 27 },
  { key: "brakka", name: "Brakka", kind: "Saloon", line: "Bites into snow, stops early.", medals: 2, spec: { vmax: 0.985, accel: 1.0, brake: 1.15, ice: 1.2, turn: 0.96, mass: 1.1 }, on: { snow: 1.055, desert: 0.985, volcano: 0.985 }, paint: "red", num: 8 },
  { key: "skarv", name: "Skarv", kind: "Buggy", line: "Jumps off the line. Loves sand.", medals: 5, spec: { vmax: 0.96, accel: 1.08, brake: 0.95, hand: 1.12, turn: 1.04, rough: 1.15, mass: 0.85 }, on: { desert: 1.03, snow: 0.97, autumn: 0.96, volcano: 0.985 }, paint: "yellow", num: 41 },
  { key: "langfar", name: "Langfar", kind: "Wagon", line: "Long and calm. Made for mud.", medals: 9, spec: { accel: 0.985, turn: 0.95, ice: 1.15, hand: 0.92, mass: 1.1 }, on: { autumn: 1.06, desert: 0.99 }, paint: "green", num: 12 },
  { key: "bjarg", name: "Bjarg", kind: "Pickup", line: "Heavy. Cuts corners over ash and rock.", medals: 14, spec: { vmax: 0.98, brake: 0.95, rough: 1.3, turn: 0.95, mass: 1.2 }, on: { volcano: 1.07, snow: 0.985 }, paint: "orange", num: 63 },
  { key: "vindra", name: "Vindra", kind: "Coupe", line: "Fastest on a long straight. Hates the rough.", medals: 20, spec: { vmax: 1.08, accel: 0.99, brake: 0.97, rough: 0.8, turn: 1.0, mass: 0.92 }, on: { autumn: 0.98, volcano: 0.98 }, paint: "violet", num: 5 },
];
export const carOf = (key) => CARS.find((c) => c.key === key) ?? CARS[0];

/** Four settings; `base` is today's car. Every choice wins something and gives something back. */
export const TUNES = [
  { key: "gear", name: "Gearing", base: "even", options: [
    { key: "short", name: "Short", line: "Quicker away, lower top speed.", spec: { accel: 1.04, vmax: 0.98 } },
    { key: "even", name: "Even", line: "A bit of both.", spec: {} },
    { key: "long", name: "Long", line: "Higher top speed, slower away.", spec: { accel: 0.97, vmax: 1.025 } }] },
  { key: "tyre", name: "Tyres", base: "all", options: [
    { key: "all", name: "All", line: "No favourite world.", spec: {} },
    { key: "snow", name: "Snow", line: "More grip on snow and ice, less elsewhere.", spec: { ice: 1.08 }, on: { snow: 1.02, desert: 0.985, autumn: 0.99, volcano: 0.985 } },
    { key: "gravel", name: "Gravel", line: "More grip on sand and ash, less elsewhere.", spec: {}, on: { desert: 1.02, volcano: 1.02, snow: 0.985, autumn: 0.985 } },
    { key: "mud", name: "Mud", line: "More grip in autumn mud, less elsewhere.", spec: { rough: 1.05 }, on: { autumn: 1.02, snow: 0.985, desert: 0.985, volcano: 0.99 } }] },
  { key: "susp", name: "Suspension", base: "even", options: [
    { key: "soft", name: "Soft", line: "Better beside the road, slower to turn.", spec: { rough: 1.12, turn: 0.97 } },
    { key: "even", name: "Even", line: "A bit of both.", spec: {} },
    { key: "stiff", name: "Stiff", line: "Turns in faster, worse beside the road.", spec: { rough: 0.9, turn: 1.03 } }] },
  { key: "brake", name: "Brakes", base: "even", options: [
    { key: "front", name: "Front", line: "Stops sooner, slides less.", spec: { brake: 1.06, hand: 0.92 } },
    { key: "even", name: "Even", line: "A bit of both.", spec: {} },
    { key: "rear", name: "Rear", line: "Easier slides, stops later.", spec: { brake: 0.95, hand: 1.08 } }] },
];
const optionOf = (tune, key) => tune.options.find((o) => o.key === key) ?? tune.options.find((o) => o.key === tune.base);

/** Paint: body, roof and small parts, stripe, rims. `second: null` = the body colour. */
export const PAINTS = [
  { key: "teal", name: "Teal", paint: "#00979b", second: null, stripe: "#f4502f", rim: "#f8efdc", trim: "#0c3f49" },
  { key: "red", name: "Red", paint: "#c9302c", second: "#f1ece0", stripe: "#f1ece0", rim: "#f1ece0" },
  { key: "orange", name: "Orange", paint: "#e8702a", second: "#1b2a38", stripe: "#1b2a38", rim: "#f8efdc" },
  { key: "yellow", name: "Yellow", paint: "#f0b323", second: "#14181e", stripe: "#14181e", rim: "#e9e6de" },
  { key: "green", name: "Green", paint: "#3f8f43", second: "#f2efe2", stripe: "#f2efe2", rim: "#1c1f22" },
  { key: "blue", name: "Blue", paint: "#2c62b8", second: null, stripe: "#ffc94d", rim: "#f8efdc" },
  { key: "violet", name: "Violet", paint: "#6b2d8c", second: null, stripe: "#ff8f3f", rim: "#efe7f4" },
  { key: "pink", name: "Pink", paint: "#d9578f", second: "#2b2140", stripe: "#2b2140", rim: "#f8efdc" },
  { key: "white", name: "White", paint: "#e8e4da", second: "#20242b", stripe: "#d62f3a", rim: "#c9a24b" },
  { key: "black", name: "Black", paint: "#23272e", second: null, stripe: "#ffc94d", rim: "#ffc94d" },
];
const paintOf = (key, car) => PAINTS.find((p) => p.key === key) ?? PAINTS.find((p) => p.key === car.paint);

// ---------------------------------------------------------------- the garage of one player (kept inside the career save as save.garage)
const fresh = (c) => ({ paint: c.paint, num: c.num, tune: Object.fromEntries(TUNES.map((t) => [t.key, t.base])) });
export const newGarage = () => ({ car: CARS[0].key, open: [CARS[0].key], seen: [CARS[0].key], cars: {} });
/** Whatever was stored becomes a garage that works: unknown cars, colours, numbers and settings fall back, nothing throws. */
export function cleanGarage(raw) {
  const g = newGarage(), has = (l, k) => k === CARS[0].key || (Array.isArray(l) && l.includes(k));
  if (!raw || typeof raw !== "object") return g;
  g.open = CARS.map((c) => c.key).filter((k) => has(raw.open, k)); g.seen = g.open.filter((k) => has(raw.seen, k));
  if (g.open.includes(raw.car)) g.car = raw.car;
  for (const c of CARS) { const m = raw.cars?.[c.key]; if (!m || typeof m !== "object") continue; const f = fresh(c); if (PAINTS.some((p) => p.key === m.paint)) f.paint = m.paint; if (Number.isInteger(m.num) && m.num >= 1 && m.num <= 99) f.num = m.num; for (const t of TUNES) f.tune[t.key] = optionOf(t, m.tune?.[t.key]).key; g.cars[c.key] = f; }
  return g;
}
/** Paint, number and settings of one car (its own first ones until the player changes something). */
export const setupOf = (g, key = g.car) => g.cars[key] ?? fresh(carOf(key));
/** A new garage with one thing changed; the old one stays as it was. what: { paint } | { num } | { gear } | { tyre } | { susp } | { brake } */
export function change(g, what, key = g.car) {
  const s = setupOf(g, key), n = { ...s, tune: { ...s.tune } };
  for (const [k, v] of Object.entries(what)) if (k === "paint" || k === "num") n[k] = v; else n.tune[k] = v;
  return cleanGarage({ ...g, cars: { ...g.cars, [key]: n } });
}
export const choose = (g, key) => (g.open.includes(key) ? { ...g, car: key } : g);
export const isStock = (g, key = g.car) => TUNES.every((t) => setupOf(g, key).tune[t.key] === t.base);

// ---------------------------------------------------------------- opening cars: only by driving
/** progress: { medals } = on how many course and level pairs the player holds a medal, whatever its colour. */
export const isOpen = (g, key) => g.open.includes(key);
export const missing = (key, progress) => Math.max(0, carOf(key).medals - (progress?.medals ?? 0));
export const goalText = (n) => (n === 1 ? "1 more medal" : `${n} more medals`);
/** The next car to go for: { key, name, missing, text }, or null when all are open. */
export function nextGoal(g, progress) {
  const c = CARS.find((x) => !isOpen(g, x.key)); if (!c) return null;
  const n = Math.max(1, missing(c.key, progress)); return { key: c.key, name: c.name, missing: n, text: goalText(n) };
}
/** Call after every race: opens what was earned. An open car never closes again. Returns { garage, unlocked: [keys] }. */
export function award(g, progress) {
  const unlocked = CARS.filter((c) => !isOpen(g, c.key) && missing(c.key, progress) === 0).map((c) => c.key);
  return { garage: unlocked.length ? { ...g, open: CARS.map((c) => c.key).filter((k) => isOpen(g, k) || unlocked.includes(k)) } : g, unlocked };
}
export const markSeen = (g) => (g.open.every((k) => g.seen.includes(k)) ? g : { ...g, seen: [...g.open] });
export const hasNew = (g) => g.open.some((k) => !g.seen.includes(k));
/** Counts medals with the store of main.js: load("medal.<course>-2.<level>"). The daily stage does not count, its medal is gone tomorrow. */
export function countMedals(load, courses, levels) { let medals = 0; for (const c of courses) for (const l of levels) if (load(`medal.${c}-2.${l}`, null)) medals++; return { medals }; }

// ---------------------------------------------------------------- what physics and the picture need
const clamp = (v, [a, b]) => Math.max(a, Math.min(b, v)), round = (v) => Math.round(v * 1e4) / 1e4;
/** The numbers for makeCar(T, s, d, spec). `world` (stage.world) decides what the tyres do; without it they are neutral. */
export function specOf(g, world = null, key = g.car) {
  const c = carOf(key), parts = [c, ...TUNES.map((t) => optionOf(t, setupOf(g, key).tune[t.key]))], out = { ...ONES };
  for (const p of parts) { for (const [k, v] of Object.entries(p.spec)) out[k] *= v; const on = p.on?.[world] ?? 1; out.grip *= on; out.accel *= on; }
  for (const k of Object.keys(out)) out[k] = round(clamp(out[k], SAFE[k]));
  return out;
}
/** Colours, number and name for makeCarModel and dress(); `car` in it says which body. */
export function liveryOf(g, key = g.car) { const c = carOf(key), s = setupOf(g, key), { key: _k, name: _n, second, ...p } = paintOf(s.paint, c); return { ...p, second: second ?? p.paint, num: String(s.num), name: "NORDLIGHT", car: c.key }; }
/** The four bars (0..1) and the grip per world (0..1) as the garage draws them. Today's car stands just above the middle. */
export function barsOf(g, key = g.car) {
  const s = specOf(g, null, key), at = (v, span) => Math.max(0.08, Math.min(1, 0.55 + (v - 1) / span * 0.45));
  return { bars: [["Top speed", s.vmax, 0.08], ["Acceleration", s.accel, 0.12], ["Brakes", s.brake, 0.2], ["Beside the road", s.rough, 0.3]].map(([name, v, span]) => ({ name, v: at(v, span) })),
    worlds: Object.fromEntries(WORLD_KEYS.map((w) => [w, at(specOf(g, w, key).grip, 0.07)])) };
}
