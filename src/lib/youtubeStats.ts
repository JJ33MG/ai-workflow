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
// Analytics updates about once a day, but its day can land at any hour; Jarne, 21 Dec ("alle cijfers minstens 2-3 keer per
// dag"): a video that gained views is asked again after 8 hours, so traffic sources are never more than ~8 h behind.
// Quota: one Analytics query per video, at most TRAFFIC_MAX_PER_RUN per channel per run.
export const TRAFFIC_MIN_AGE_MS = 8 * 3600_000;

/** The videos to ask again: with views, never asked, or asked over 8 hours ago and gained views since; most new views first. */
export function trafficToAsk(vids: { id: string; views: number }[], cache: TrafficCache, now: Date, max = TRAFFIC_MAX_PER_RUN): string[] {
  return vids
    .filter((v) => v.views > 0)
    .filter((v) => { const c = cache[v.id]; return !c || (now.getTime() - Date.parse(c.at) >= TRAFFIC_MIN_AGE_MS && c.views !== v.views); })
    .map((v) => ({ id: v.id, gained: v.views - (cache[v.id]?.views ?? 0) }))
    .sort((a, b) => b.gained - a.gained)
    .slice(0, max)
    .map((v) => v.id);
}

// ---------- Growth from timed snapshots (Jarne, 21 Dec: "the last-7-days views are wrong") ----------
// The daily snapshots above only say "the last value of that UTC day", so "24 u" compared now with yesterday's last run
// (6 to 30 hours ago) and a video published within the week had no old value at all and added 0 to "7 dagen" (What If
// showed +243 while its new Shorts had ~10,000 views). Now every run keeps a timed snapshot (hourly for a day, one per
// 3 hours for 8 days), the gain is measured against the snapshot closest to exactly 24 hours / 7 days ago, and a video
// published inside the window counts all its views (it had none before).
export const SNAPS_KEY = "youtube.stats.snapshots";
export interface Snapshot { at: string; views: Record<string, number> }
const HOUR = 3600_000;
const KEEP_ALL_MS = 26 * HOUR;
const KEEP_MS = 8 * 24 * HOUR + 12 * HOUR;
const THIN_MS = 3 * HOUR;
/** The time a daily snapshot stands for: the day's last scheduled run (00:41 Prague = 23:41 UTC). */
const dailyTime = (date: string) => Date.parse(`${date}T23:41:00Z`);

/** Adds the snapshot of `at` (a later one of the same minute replaces it) and thins the old ones. */
export function rememberSnapshot(snaps: Snapshot[], at: string, views: Record<string, number>): Snapshot[] {
  const now = Date.parse(at);
  const all = [...snaps.filter((s) => s.at !== at && Date.parse(s.at) < now), { at, views }].sort((a, b) => a.at.localeCompare(b.at));
  const out: Snapshot[] = [];
  let lastBucket = -1;
  for (const s of all) {
    const age = now - Date.parse(s.at);
    if (age > KEEP_MS) continue;
    if (age <= KEEP_ALL_MS) { out.push(s); continue; }
    const bucket = Math.floor(Date.parse(s.at) / THIN_MS);
    if (bucket !== lastBucket) { out.push(s); lastBucket = bucket; }
  }
  return out;
}

/** How far a base snapshot may lie from exactly `hours` ago (the daily ones are only roughly timed). */
const toleranceMs = (hours: number) => (hours <= 24 ? 12 * HOUR : 24 * HOUR);

/**
 * Views a video gained in the `hours` before `at`: against the snapshot (timed, else daily) closest to `at - hours`;
 * a video published after that moment gained all its views. Null when nothing close enough is known.
 */
export function gainOver(input: { snaps: Snapshot[]; daily: History; at: string; hours: number; id: string; views: number; publishedAt?: string | null }): number | null {
  const at = Date.parse(input.at);
  const target = at - input.hours * HOUR;
  if (input.publishedAt && Date.parse(input.publishedAt) >= target) return input.views;
  const today = input.at.slice(0, 10);
  const candidates: { t: number; v: number }[] = [];
  for (const s of input.snaps) { const t = Date.parse(s.at); const v = s.views[input.id]; if (v != null && t < at) candidates.push({ t, v }); }
  for (const [d, m] of Object.entries(input.daily)) { const v = m[input.id]; if (v != null && d < today) candidates.push({ t: Math.min(dailyTime(d), at - 1), v }); }
  let best: { t: number; v: number } | null = null;
  for (const c of candidates) if (Math.abs(c.t - target) <= toleranceMs(input.hours) && (!best || Math.abs(c.t - target) < Math.abs(best.t - target) || (Math.abs(c.t - target) === Math.abs(best.t - target) && c.t > best.t))) best = c;
  return best ? Math.max(0, input.views - best.v) : null;
}

type StatVideo = { id: string; views: number; publishedAt?: string | null; day?: number | null; week?: number | null };
type StatChannel = { list?: StatVideo[] };
/** The stats with every video's "24 u" and "7 dagen" measured again from the snapshots, as of the stats' own time. */
export function withGrowth<T extends { at?: string | null; channels?: StatChannel[] }>(stats: T, snaps: Snapshot[], daily: History): T {
  if (!stats.at) return stats;
  const at = stats.at;
  const one = (v: StatVideo, hours: number) => gainOver({ snaps, daily, at, hours, id: v.id, views: v.views, publishedAt: v.publishedAt });
  return { ...stats, channels: (stats.channels ?? []).map((c) => (c.list ? { ...c, list: c.list.map((v) => ({ ...v, day: one(v, 24), week: one(v, 24 * 7) })) } : c)) };
}

/** Every video's views in one map, for a snapshot. */
export const viewsOf = (stats: { channels?: StatChannel[] }): Record<string, number> =>
  Object.fromEntries((stats.channels ?? []).flatMap((c) => (c.list ?? []).map((v) => [v.id, v.views])));
