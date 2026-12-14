// Price paths after the entry of journal trades (Jarne, 14 Dec): the exit study fetches hourly candles every morning
// (GeckoTerminal, Hyperliquid; free, no key) and keeps them here per trade, so the nightly lever experiment can replay
// other ways of selling, stop-losses and holding limits without asking again, and the next study only asks for coins
// it does not have yet (fewer "too many requests"). Bounded: the newest 400 trades of the last 60 days.
import { getSetting, setSetting } from "../db.js";
import type { TradePath } from "../lib/leverReplay.js";

const KEY = "learner.exitPaths";
const DAY = 86_400_000;
export const PATH_DAYS = 60;
export const MAX_PATHS = 400;

export type StoredPath = TradePath & { at: number };

export async function loadPaths(): Promise<Record<string, StoredPath>> {
  return (await getSetting<Record<string, StoredPath>>(KEY).catch(() => null)) ?? {};
}

const r6 = (x: number) => Number(x.toPrecision(6));

/** A stored path is complete when it reaches the trader's sale or the 7 days after the entry (whichever comes first). */
export function pathComplete(p: StoredPath | undefined, now: number): boolean {
  if (!p?.candles.length) return false;
  const until = Math.min(p.traderAt, p.at + 7 * DAY, now);
  return p.candles[p.candles.length - 1].t >= until - 2 * 3600_000;
}

/** New paths merged in (a newer path of the same trade replaces the older), the oldest pruned. */
export async function storePaths(add: Record<string, StoredPath>, now = new Date()): Promise<number> {
  if (!Object.keys(add).length) return 0;
  const all = { ...(await loadPaths()), ...add };
  const keep = Object.entries(all)
    .filter(([, p]) => p.at >= now.getTime() - PATH_DAYS * DAY)
    .sort((a, b) => b[1].at - a[1].at)
    .slice(0, MAX_PATHS)
    .map(([id, p]) => [id, { ...p, entry: r6(p.entry), traderPx: r6(p.traderPx),
      candles: p.candles.filter((c) => c.t >= p.at - 3600_000 && c.t < p.at + 7 * DAY).map((c) => ({ t: c.t, o: r6(c.o), h: r6(c.h), l: r6(c.l), c: r6(c.c) })) }]);
  await setSetting(KEY, Object.fromEntries(keep));
  return keep.length;
}
