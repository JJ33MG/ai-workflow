// One save for everything that goes on: the career and the garage (best times, ghosts and settings keep their own keys, as before).
// The store is main.js' { load(key, default), save(key, value) }: CrazyGames' data module when it works, else localStorage.
// Every write first keeps the last good save as a backup; nothing here throws.
import { follow, cleanFollow, pacedDrivers, tooEasy } from "./follow.js";
import { cleanCareer, newCareer, nextRace, finishRace, proceed, nextSeason, setGrid } from "./career.js";

export const VERSION = 1, KEY = "career", BACKUP = "career.bak";
const safe = (fn, d = null) => { try { return fn() ?? d; } catch { return d; } };
const isObj = (x) => !!x && typeof x === "object" && !Array.isArray(x), int = (x) => (Number.isFinite(x) && x > 0 ? Math.floor(x) : 0);

/** STEPS[n] turns a save of version n into n + 1. Never change an old step: players come back after months.
 *  0 = a bare career without the envelope (the first test builds). */
export const STEPS = { 0: (o) => (isObj(o.career) || !Array.isArray(o.results) ? { ...o, v: 1 } : { v: 1, career: o }) };
export function migrate(raw, steps = STEPS, to = VERSION) {
  if (!isObj(raw)) return null;
  let o = raw, v = Number.isInteger(raw.v) && raw.v >= 0 ? raw.v : 0;
  while (v < to) { if (!steps[v]) return null; o = { ...steps[v](o), v: ++v }; }
  return o;
}
/** A save we can use, or null. Parts we do not know (from a newer version) stay in it untouched. */
export function clean(raw, steps, to) {
  const o = safe(() => migrate(raw, steps, to)); if (!isObj(o)) return null;
  const career = o.career == null ? null : safe(() => cleanCareer(o.career)); if (o.career != null && !career) return null;
  const s = isObj(o.stats) ? o.stats : {};
  return { ...o, id: String(o.id ?? "0"), rev: int(o.rev), career, garage: isObj(o.garage) ? o.garage : null, follow: cleanFollow(o.follow), stats: { ...s, races: int(s.races), wins: int(s.wins), titles: int(s.titles) } };
}
/** The best of several copies: the first that is good, or a later copy of the same player that is further along. */
export function pick(list) {
  let best = null; for (const raw of list) { const o = clean(raw); if (o && (!best || (o.id === best.id && o.rev > best.rev))) best = o; }
  return best;
}

/**
 * Opens the save and keeps it. `local` (optional) reads the browser's own storage directly: when the portal's storage was
 * away for a while, the copy that is further along wins. `seed` makes a new career's calendar.
 */
export function openSave(store, { local = null, seed = () => (Date.now() ^ (Math.random() * 2 ** 31)) >>> 0, onFail = () => {} } = {}) {
  const read = (from, k) => { const v = safe(() => from(k)); return typeof v === "string" ? safe(() => JSON.parse(v)) : v; };
  const load = (k) => read((x) => store.load(x, null), k), main = load(KEY);
  let data = pick([main, load(BACKUP), ...(local ? [read(local, KEY), read(local, BACKUP)] : [])]) ?? { v: VERSION, id: seed().toString(36), rev: 0, career: null, garage: null, follow: {}, stats: { races: 0, wins: 0, titles: 0 } };
  /** Write: the last good save becomes the backup, then the new one is written and read back. */
  function commit(part) {
    data = { ...data, ...part, rev: data.rev + 1 };
    const old = load(KEY); if (old && clean(old)) safe(() => store.save(BACKUP, old));
    safe(() => store.save(KEY, data)); const ok = load(KEY)?.rev === data.rev; if (!ok) safe(onFail);
    return ok;
  }
  // How fast the field is on a level: single races and the season each keep their own; whichever starts first on a level is the start of the other.
  const singles = () => ({ ...cleanFollow(data.career?.follow), ...data.follow }), career = () => ({ ...data.follow, ...cleanFollow(data.career?.follow) });
  const move = (fn) => { const c = data.career && fn(data.career); if (c && c !== data.career) commit({ career: c }); return data.career; };
  return {
    get data() { return data; }, get career() { return data.career; }, get stats() { return data.stats; }, get garage() { return data.garage; },
    /** The garage's own state (a plain object), in the same save and backup. */
    setGarage: (garage) => commit({ garage }),
    start(level) { commit({ career: newCareer(seed(), level, career()) }); return data.career; },
    nextRace: () => (data.career ? nextRace(proceed(data.career)) : null),
    /** Call when the player really goes to the next round: a result that was looked at stays behind. */
    proceed: () => move(proceed),
    /** At the line of the qualifying: the start order of this round. Closing the game after this goes on with the race. */
    setGrid: (grid) => move((c) => setGrid(c, grid)),
    /** Once per race, at the finish line, before any screen. Saved when this returns. */
    finishRace(result) {
      if (!data.career) return { money: 0, unlocked: [], counted: false, goal: null };
      const r = finishRace(data.career, result); if (r.counted) { const s = data.stats, won = r.career.results.at(-1).order[0] === "player"; commit({ career: r.career, stats: { ...s, races: s.races + 1, wins: s.wins + (won ? 1 : 0) } }); }
      return { money: r.money, unlocked: [], counted: r.counted, goal: r.goal ?? null };
    },
    /** The four rivals of a single race on this level, for makeRivals. */
    field: (level) => pacedDrivers(singles(), level),
    /** Once per single race, at the finish line, before any screen: the next race on this level follows this result. */
    finishSingle: (level, result) => commit({ follow: { ...data.follow, [level]: follow(singles(), level, result)[level] } }),
    /** The next level when the last two races here were clear wins, else null. season: asks about the running season. */
    tooEasy: (level, season = false) => tooEasy(season ? data.career?.follow : data.follow, level),
    nextSeason() { const c = data.career; if (c?.phase !== "end") return c; const n = nextSeason({ ...c, follow: career() }); commit({ career: n, stats: { ...data.stats, titles: data.stats.titles + (n.history.at(-1).place === 1 ? 1 : 0) } }); return n; },
  };
}
