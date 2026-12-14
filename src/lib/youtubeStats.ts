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

// ---------- Traffic sources per video (Jarne, 14 Dec): feed or search? ----------
export const TRAFFIC_KEY = "youtube.stats.traffic";
export interface TrafficEntry { at: string; views: number; sources: { source: string; views: number; share: number }[] }
export type TrafficCache = Record<string, TrafficEntry>; // video id → its sources when last asked
/** One Analytics query per video, so per channel per run at most this many. */
export const TRAFFIC_MAX_PER_RUN = 40;
const TRAFFIC_MIN_AGE_MS = 20 * 3600_000; // Analytics updates once a day: asking more often gives the same answer

/** The videos to ask again: with views, never asked, or asked over 20 hours ago and gained views since; most new views first. */
export function trafficToAsk(vids: { id: string; views: number }[], cache: TrafficCache, now: Date, max = TRAFFIC_MAX_PER_RUN): string[] {
  return vids
    .filter((v) => v.views > 0)
    .filter((v) => { const c = cache[v.id]; return !c || (now.getTime() - Date.parse(c.at) >= TRAFFIC_MIN_AGE_MS && c.views !== v.views); })
    .map((v) => ({ id: v.id, gained: v.views - (cache[v.id]?.views ?? 0) }))
    .sort((a, b) => b.gained - a.gained)
    .slice(0, max)
    .map((v) => v.id);
}
