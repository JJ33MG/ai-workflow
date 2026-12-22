// Real search data for the SEO strategists and the CEO agent (22 Dec): Bing Webmaster Tools' API, read only, one key for
// every verified site. Official docs (Microsoft Learn, IWebmasterApi, JSON over https://ssl.bing.com/webmaster/api.svc/json/):
//   GetUserSites                  the sites the key's account has, with Url and IsVerified
//   GetRankAndTrafficStats        per day: Date, Clicks, Impressions ("updated every day"; all verticals since 24 Mar 2023)
//   GetQueryStats                 top queries: Query, Clicks, Impressions, AvgClickPosition, AvgImpressionPosition ("every week")
//   GetPageStats                  top pages, same shape with Query = the page URL ("every week")
// Every response is { d: [...] } with dates as "/Date(1316156400000-0700)/". The key goes in the `apikey` query
// parameter; it is never logged, stored or returned: every error text has it replaced. Free; no key -> nothing runs and
// Jarne's to-do stays (lib/siteMarketing.ts jarneTodo). Google Search Console needs OAuth or a service account: not built.

/** The names Jarne may have used on Railway, in the order they are tried. */
export const BING_ENV = ["BING_WEBMASTER_API_KEY", "BING_API_KEY", "BING_WEBMASTER_KEY"] as const;
export const BING_BASE = "https://ssl.bing.com/webmaster/api.svc/json";

/** The key and the name it was found under; null when none is set. The key itself never leaves this module's callers' memory. */
export function bingKey(env: Record<string, string | undefined> = process.env): { key: string; name: (typeof BING_ENV)[number] } | null {
  for (const name of BING_ENV) {
    const v = (env[name] ?? "").trim();
    if (v) return { key: v, name };
  }
  return null;
}

/** "/Date(1316156400000-0700)/" -> Date (the milliseconds are UTC; the offset is only the display zone). */
export function parseBingDate(s: unknown): Date | null {
  const m = /\/Date\((-?\d+)([+-]\d{4})?\)\//.exec(String(s ?? ""));
  if (m) return new Date(Number(m[1]));
  const d = new Date(String(s ?? ""));
  return Number.isNaN(d.getTime()) ? null : d;
}

export interface BingQuery { query: string; clicks: number; impressions: number; avgClickPosition: number | null; avgImpressionPosition: number | null; date: string | null }
export interface BingDay { day: string; clicks: number; impressions: number }
export interface BingSiteData { siteUrl: string; verified: boolean | null; traffic: BingDay[]; queries: BingQuery[]; pages: BingQuery[] }

const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const pos = (v: unknown) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : null);

export function parseQueryStats(body: unknown): BingQuery[] {
  const d = (body as { d?: unknown })?.d;
  if (!Array.isArray(d)) return [];
  return d.map((r: Record<string, unknown>) => ({
    query: String(r.Query ?? ""), clicks: num(r.Clicks), impressions: num(r.Impressions),
    avgClickPosition: pos(r.AvgClickPosition), avgImpressionPosition: pos(r.AvgImpressionPosition), date: parseBingDate(r.Date)?.toISOString().slice(0, 10) ?? null,
  })).filter((q) => q.query);
}

export function parseTraffic(body: unknown): BingDay[] {
  const d = (body as { d?: unknown })?.d;
  if (!Array.isArray(d)) return [];
  const by = new Map<string, BingDay>();
  for (const r of d as Record<string, unknown>[]) {
    const day = parseBingDate(r.Date)?.toISOString().slice(0, 10);
    if (!day) continue;
    const x = by.get(day) ?? { day, clicks: 0, impressions: 0 };
    x.clicks += num(r.Clicks);
    x.impressions += num(r.Impressions);
    by.set(day, x);
  }
  return [...by.values()].sort((a, b) => a.day.localeCompare(b.day));
}

/** Rows for the same query on several dates (weekly buckets) summed; positions weighted by impressions. */
export function mergeQueries(rows: BingQuery[]): BingQuery[] {
  const by = new Map<string, { q: BingQuery; wImp: number; wClk: number; pi: number; pc: number }>();
  for (const r of rows) {
    const k = r.query.toLowerCase();
    const x = by.get(k) ?? { q: { ...r, clicks: 0, impressions: 0, avgClickPosition: null, avgImpressionPosition: null, date: r.date }, wImp: 0, wClk: 0, pi: 0, pc: 0 };
    x.q.clicks += r.clicks;
    x.q.impressions += r.impressions;
    if (r.avgImpressionPosition != null && r.impressions > 0) { x.pi += r.avgImpressionPosition * r.impressions; x.wImp += r.impressions; }
    if (r.avgClickPosition != null && r.clicks > 0) { x.pc += r.avgClickPosition * r.clicks; x.wClk += r.clicks; }
    if (r.date && (!x.q.date || r.date > x.q.date)) x.q.date = r.date;
    by.set(k, x);
  }
  return [...by.values()].map((x) => ({ ...x.q, avgImpressionPosition: x.wImp ? Math.round((x.pi / x.wImp) * 10) / 10 : null, avgClickPosition: x.wClk ? Math.round((x.pc / x.wClk) * 10) / 10 : null }))
    .sort((a, b) => b.impressions - a.impressions || b.clicks - a.clicks);
}

export interface BingSummary {
  clicks7d: number; impressions7d: number; clicks28d: number; impressions28d: number; ctr28dPct: number | null;
  /** Impression-weighted average position over the top queries (lower is better); null without impressions. */
  avgPosition: number | null; queries: number; lastDay: string | null;
}

export function summarizeBing(d: Pick<BingSiteData, "traffic" | "queries">, now: Date): BingSummary {
  const day = (n: number) => new Date(now.getTime() - n * 86_400_000).toISOString().slice(0, 10);
  const within = (n: number) => d.traffic.filter((t) => t.day > day(n));
  const sum = (xs: BingDay[], k: "clicks" | "impressions") => xs.reduce((a, x) => a + x[k], 0);
  const w = d.queries.filter((q) => q.avgImpressionPosition != null && q.impressions > 0);
  const imp = w.reduce((a, q) => a + q.impressions, 0);
  const c28 = sum(within(28), "clicks"), i28 = sum(within(28), "impressions");
  return {
    clicks7d: sum(within(7), "clicks"), impressions7d: sum(within(7), "impressions"), clicks28d: c28, impressions28d: i28,
    ctr28dPct: i28 ? Math.round((c28 / i28) * 1000) / 10 : null,
    avgPosition: imp ? Math.round((w.reduce((a, q) => a + q.avgImpressionPosition! * q.impressions, 0) / imp) * 10) / 10 : null,
    queries: d.queries.length, lastDay: d.traffic.at(-1)?.day ?? null,
  };
}

/** The KPIs the strategists' scoreboards get (lib/siteMarketing.ts BING_KPIS). */
export const bingMetrics = (s: BingSummary): Record<string, number | null> => ({
  bing_clicks_7d: s.clicks7d, bing_impressions_7d: s.impressions7d, bing_ctr_28d_pct: s.ctr28dPct, bing_avg_position: s.avgPosition,
});

export class BingError extends Error {}
const redact = (s: string, key: string) => (key ? s.split(key).join("***").split(encodeURIComponent(key)).join("***") : s);

async function call(method: string, params: Record<string, string>, key: string, fetchFn: typeof fetch): Promise<unknown> {
  const url = `${BING_BASE}/${method}?${new URLSearchParams({ ...params, apikey: key }).toString()}`;
  let res: Response;
  try {
    res = await fetchFn(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(20_000) });
  } catch (err) {
    throw new BingError(redact(`${method}: ${(err as Error).message}`, key));
  }
  const text = await res.text();
  if (!res.ok) throw new BingError(redact(`${method}: HTTP ${res.status} ${text.slice(0, 160)}`, key));
  try { return JSON.parse(text); } catch { throw new BingError(redact(`${method}: geen JSON (${text.slice(0, 80)})`, key)); }
}

const hostOfUrl = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };

/**
 * One site's numbers: the site as it is registered in Bing (GetUserSites, matched by host, www or not), then traffic,
 * top queries and top pages. Throws BingError (key redacted) when the site is not in the account or a call fails.
 */
export async function fetchBingSite(host: string, key: string, fetchFn: typeof fetch = fetch): Promise<BingSiteData> {
  const sites = ((await call("GetUserSites", {}, key, fetchFn)) as { d?: { Url?: string; IsVerified?: boolean }[] })?.d ?? [];
  const want = host.replace(/^www\./, "");
  const site = sites.find((x) => hostOfUrl(String(x.Url ?? "")) === want);
  if (!site?.Url) throw new BingError(`${host} staat niet in Bing Webmaster Tools van deze sleutel (${sites.length} site(s) gevonden)`);
  const siteUrl = String(site.Url);
  const [traffic, queries, pages] = await Promise.all([
    call("GetRankAndTrafficStats", { siteUrl }, key, fetchFn), call("GetQueryStats", { siteUrl }, key, fetchFn), call("GetPageStats", { siteUrl }, key, fetchFn),
  ]);
  return { siteUrl, verified: site.IsVerified ?? null, traffic: parseTraffic(traffic), queries: mergeQueries(parseQueryStats(queries)), pages: mergeQueries(parseQueryStats(pages)) };
}

/** What is stored per site (setting seo.bing.<host>) and shown: never the key. */
export interface BingSnapshot {
  at: string; host: string; siteUrl: string | null; keyName: string; ok: boolean; error: string | null;
  summary: BingSummary | null; topQueries: BingQuery[]; topPages: BingQuery[]; traffic: BingDay[];
}
export const bingKeyOf = (host: string) => `seo.bing.${host.replace(/^www\./, "")}`;

export function snapshotOf(host: string, keyName: string, now: Date, r: { data: BingSiteData } | { error: string }): BingSnapshot {
  if ("error" in r) return { at: now.toISOString(), host, siteUrl: null, keyName, ok: false, error: r.error.slice(0, 300), summary: null, topQueries: [], topPages: [], traffic: [] };
  return { at: now.toISOString(), host, siteUrl: r.data.siteUrl, keyName, ok: true, error: null, summary: summarizeBing(r.data, now),
    topQueries: r.data.queries.slice(0, 30), topPages: r.data.pages.slice(0, 20), traffic: r.data.traffic.slice(-35) };
}

/** A few lines for prompts and the CEO's view. */
export function bingLines(s: BingSnapshot | null): string {
  if (!s) return "";
  if (!s.ok || !s.summary) return `Bing (${s.host}): geen cijfers: ${s.error ?? "?"}`;
  const m = s.summary;
  return [`Bing search (${s.host}, ${s.at.slice(0, 16).replace("T", " ")} UTC): ${m.clicks7d} clicks / ${m.impressions7d} impressions in 7 days; 28 days ${m.clicks28d} / ${m.impressions28d}` +
    `${m.ctr28dPct != null ? ` (CTR ${m.ctr28dPct}%)` : ""}; average position ${m.avgPosition ?? "?"}.`,
    s.topQueries.length ? `Top queries: ${s.topQueries.slice(0, 8).map((q) => `"${q.query}" ${q.impressions} impr, ${q.clicks} clicks, pos ${q.avgImpressionPosition ?? "?"}`).join("; ")}` : "No queries yet."].join("\n");
}
