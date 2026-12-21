// Jarne, 21 Dec ("the last-7-days views are wrong"): after every YouTube stats run, keep a timed snapshot of every
// video's views and measure each video's "24 u" and "7 dagen" again from those (lib/youtubeStats.ts gainOver), so the
// dashboard, Vandaag and the coaches read right numbers. Reads and writes our own settings only; no YouTube calls.
import { getSetting, setSetting } from "../db.js";
import { HISTORY_KEY, rememberSnapshot, SNAPS_KEY, STATS_KEY, viewsOf, withGrowth, type History, type Snapshot } from "./youtubeStats.js";

type Stats = { at?: string | null; channels?: { list?: { id: string; views: number; publishedAt?: string | null }[] }[] };

export async function refreshYoutubeGrowth(): Promise<{ videos: number } | { skipped: string }> {
  const stats = await getSetting<Stats>(STATS_KEY);
  if (!stats?.at) return { skipped: "nog geen YouTube-cijfers" };
  const snaps = (await getSetting<Snapshot[]>(SNAPS_KEY)) ?? [];
  const daily = (await getSetting<History>(HISTORY_KEY)) ?? {};
  // measure against the snapshots from before this run, then add this run's
  const fixed = withGrowth(stats, snaps, daily);
  const views = viewsOf(stats);
  await setSetting(SNAPS_KEY, rememberSnapshot(snaps, stats.at, views));
  await setSetting(STATS_KEY, fixed);
  return { videos: Object.keys(views).length };
}
