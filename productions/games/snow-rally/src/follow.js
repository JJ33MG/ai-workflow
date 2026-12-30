// The field follows the player, between races only: a clear win makes the four rivals faster in the next race, a place among the last
// two makes them slower. During a race and its qualifying nothing changes: rivals drive their own pace wherever the player is.
// Pure. State per level: { beginner: { step, clear }, ... }: step = how much less time they need (0.05 = 5%), clear = clear wins in a row.
import { LEVELS, LEVEL_KEYS } from "./logic.js";

export const CLEAR = 4; // seconds in front of the second car that count as a clear win
/** [slowest, fastest] step per level. The fastest field of a level is no faster than the normal field of the next one, and
 *  the slowest no slower than the normal field of the one before, so the levels keep their order. */
export const LIMITS = { beginner: [-0.12, 0.22], amateur: [-0.2, 0.055], professional: [-0.08, 0.035] };
const FASTER = 0.015, SLOWER = 0.02, MOST = 0.2, LESS = 0.05; // the smallest and the largest step at once
const round = (x) => Math.round(x * 1e4) / 1e4, clamp = (x, [a, b]) => Math.min(b, Math.max(a, x));

export const newFollow = () => ({});
const of = (f, level) => f?.[level] ?? { step: 0, clear: 0 };
/** What the times of the rivals are multiplied by. */
export const fieldPace = (f, level) => 1 - of(f, level).step;
export const pacedDrivers = (f, level) => { const pace = fieldPace(f, level); return [pace, pace, pace, pace].map((p) => ({ pace: p })); };
/** After two clear wins in a row there is a next level to try, or null. */
export const tooEasy = (f, level) => (of(f, level).clear >= 2 ? LEVEL_KEYS[LEVEL_KEYS.indexOf(level) + 1] ?? null : null);

/** The state after a race. times: the five times in the order of the finish; at: the index of the player in it. A race without usable
 *  times counts as neither. A bigger gap makes a bigger step, so a very strong driver sees a big gap only once. */
export function follow(f, level, { times, at }) {
  if (!LEVELS[level]) return f ?? {};
  const old = of(f, level), mine = times?.[at], next = times?.[1], ok = (x) => Number.isFinite(x) && x > 0; let { step, clear } = old;
  if (at === 0 && ok(mine) && ok(next) && next - mine > CLEAR) { clear++; step += Math.min(MOST, Math.max(FASTER, (0.85 * (next - mine - CLEAR)) / next)); }
  else { clear = 0; if (at >= 3) step -= ok(mine) && ok(times[2]) ? Math.min(LESS, Math.max(SLOWER, (0.5 * (mine - times[2])) / mine)) : SLOWER; }
  return { ...f, [level]: { step: round(clamp(step, LIMITS[level])), clear: Math.min(99, clear) } };
}
/** From a save: whatever is missing or broken becomes the normal field. */
export function cleanFollow(raw) {
  const out = {}; if (!raw || typeof raw !== "object") return out;
  for (const k of LEVEL_KEYS) { const o = raw[k]; if (o && Number.isFinite(o.step)) out[k] = { step: round(clamp(o.step, LIMITS[k])), clear: Number.isInteger(o.clear) && o.clear > 0 ? Math.min(99, o.clear) : 0 }; }
  return out;
}
