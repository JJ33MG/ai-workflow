// YouTube statistics for the dashboard (Jarne, 6 Dec). One snapshot of every video's views per day (kept five weeks) gives
// how many views a video gained in the last day and the last week.
export type History = Record<string, Record<string, number>>; // date (YYYY-MM-DD, UTC) → video id → views
export const STATS_KEY = "youtube.stats";
export const HISTORY_KEY = "youtube.stats.history";
const KEEP_DAYS = 35;

const dayBefore = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) - n * 86400_000).toISOString().slice(0, 10);

/** Views gained since the snapshot of `n` days ago (or the closest older one up to a day further back); null if none. */
function gainedSince(history: History, today: string, n: number, id: string, views: number): number | null {
  for (const back of [n, n + 1]) {
    const old = history[dayBefore(today, back)]?.[id];
    if (old != null) return Math.max(0, views - old);
  }
  return null;
}

export function growth(history: History, today: string, now: Record<string, number>): Record<string, { day: number | null; week: number | null }> {
  return Object.fromEntries(Object.entries(now).map(([id, views]) => [id, { day: gainedSince(history, today, 1, id, views), week: gainedSince(history, today, 7, id, views) }]));
}

/** Stores today's snapshot and drops the ones older than five weeks. */
export function remember(history: History, today: string, now: Record<string, number>): History {
  const next: History = { ...history, [today]: { ...(history[today] ?? {}), ...now } };
  const keep = Object.keys(next).sort().slice(-KEEP_DAYS);
  return Object.fromEntries(keep.map((d) => [d, next[d]]));
}
