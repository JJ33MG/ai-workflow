// Fresh on every refresh (Jarne, 23 Dec: "het is heel belangrijk dat ik zo goed als elke refresh altijd nieuwe gegevens
// zie; die moeten constant geüpdate worden; ik wil daar niet constant naar vragen; en ook geen fouten maken"). Pure.
//
// Every number source that a job fetches from outside has a max age while Jarne looks. Reading a page whose source is
// older starts its refresh job in the background ONCE (lib/freshRefresh.ts): never while one is waiting or running, never
// more often than the max age (also after a failure), and within the source's API limits. The scheduled jobs keep the
// numbers fresh without a view. A failed fetch keeps the last good numbers and the block says so ("laatste poging mislukt
// om HH:MM"). Only read-only jobs that cost no Claude money and send no message are on this list.

export interface FreshSource {
  id: string;
  label: string;
  agentId: string;
  type: string;
  /** Older than this while a page with these numbers is open: refresh in the background. */
  maxAgeMin: number;
  /** Where the numbers come from and what one refresh costs (shown on the dashboard and in the docs). */
  cost: string;
}

export const FRESH_SOURCES: FreshSource[] = [
  { id: "roamgem-stats", label: "RoamGem-cijfers", agentId: "routify", type: "sync_stats", maxAgeMin: 5,
    cost: "eigen API van RoamGem (/api/stats): 1 verzoek, gratis" },
  { id: "roamgem-ads", label: "RoamGem-reclame (Meta)", agentId: "routify", type: "ads_read", maxAgeMin: 15,
    cost: "Meta Marketing API, alleen lezen: 3 verzoeken (insights per advertentie en per dag, lijst advertenties); ruim binnen de limiet" },
  { id: "youtube", label: "YouTube-cijfers", agentId: "marketing", type: "youtube_stats", maxAgeMin: 30,
    cost: "YouTube Data API: hoogstens 10 eenheden per kanaal per keer, begrensd op 2.000 van de 10.000 per dag per Google-project" },
  { id: "social", label: "Instagram en Facebook", agentId: "marketing", type: "social_stats", maxAgeMin: 60,
    cost: "Meta Graph API, alleen lezen: een paar verzoeken per pagina; ruim binnen de limiet" },
  { id: "wealth-prices", label: "Koersen (ETF's, bedrijven, goud, crypto)", agentId: "belegger", type: "prices", maxAgeMin: 360,
    cost: "openbare koersen: ongeveer 110 verzoeken, gratis, geen bericht" },
  { id: "apify-visibility", label: "Datawinkel: zichtbaarheid in de Apify Store", agentId: "datawinkel", type: "store_visibility", maxAgeMin: 60,
    cost: "publieke zoekfunctie van de Apify Store: een paar verzoeken, gratis" },
];

export const sourceById = (id: string) => FRESH_SOURCES.find((s) => s.id === id);

/** What the task table says about a source's job. */
export interface SourceState {
  /** Last run that finished well. */
  okAt: string | null;
  /** Last failed run, with its error. */
  failedAt: string | null;
  error: string | null;
  /** Last time a run was queued (by the schedule, a view or a button). */
  triedAt: string | null;
  /** A run is waiting or running now. */
  inFlight: boolean;
  /** Runs queued in the last 24 hours (for the quota cap). */
  runs24h: number;
}

const ms = (iso: string | null) => (iso ? Date.parse(iso) : NaN);

export function dueForRefresh(src: FreshSource, s: SourceState, now: Date, o: { runCap?: number } = {}): { due: boolean; why: string } {
  if (s.inFlight) return { due: false, why: "bezig" };
  const limit = src.maxAgeMin * 60_000;
  const tried = ms(s.triedAt);
  // Never more often than the policy, also not after a failure (no loop of failing calls while a page is open).
  if (Number.isFinite(tried) && now.getTime() - tried < limit) return { due: false, why: "net geprobeerd" };
  const ok = ms(s.okAt);
  if (Number.isFinite(ok) && now.getTime() - ok < limit) return { due: false, why: "vers" };
  if (o.runCap !== undefined && s.runs24h >= o.runCap) return { due: false, why: "quotum" };
  return { due: true, why: Number.isFinite(ok) ? "te oud" : "nog nooit opgehaald" };
}

export interface FreshInfo {
  id: string;
  label: string;
  maxAgeMin: number;
  okAt: string | null;
  /** Only when the last try failed AFTER the last good fetch: the block shows "laatste poging mislukt om HH:MM". */
  failedAt: string | null;
  error: string | null;
  refreshing: boolean;
}

export function freshInfo(src: FreshSource, s: SourceState): FreshInfo {
  const failedLater = s.failedAt !== null && !(ms(s.okAt) >= ms(s.failedAt));
  return {
    id: src.id, label: src.label, maxAgeMin: src.maxAgeMin, okAt: s.okAt,
    failedAt: failedLater ? s.failedAt : null, error: failedLater ? s.error : null, refreshing: s.inFlight,
  };
}

// ---------- YouTube quota (Data API v3, 10,000 units a day per Google project) ----------
// One statistics run per channel: channels.list (statistics) 1 + channels.list (contentDetails) 1 + playlistItems up to
// 4 pages + videos.list up to 4 batches of 50 = at most 10 units. Analytics and traffic sources use the separate YouTube
// Analytics API. An upload costs 1,600 units, so statistics get at most a fifth of a project's day.
export const YT_STATS_UNITS_PER_CHANNEL = 10;
export const YT_STATS_DAILY_UNITS = 2_000;

/** Statistics runs per 24 h that fit in the share, for the busiest project (channels per Google project). */
export function youtubeRunCap(channelsPerProject: number[]): number {
  const busiest = Math.max(0, ...channelsPerProject);
  return busiest ? Math.floor(YT_STATS_DAILY_UNITS / (busiest * YT_STATS_UNITS_PER_CHANNEL)) : 0;
}

/**
 * A fetch failed: keep the last good numbers, marked with the error and its time; null when there is nothing good to
 * keep (then the caller stores the error itself, never an empty list dressed up as numbers).
 */
export function keepLastGood<T extends object>(prev: T | null | undefined, error: string, at: string): (T & { fetchError: string; fetchErrorAt: string }) | null {
  if (!prev || (prev as { error?: unknown }).error) return null;
  return { ...prev, fetchError: error, fetchErrorAt: at };
}
