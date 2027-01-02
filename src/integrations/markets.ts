// Prices and company figures for the investment agent: Yahoo's chart (prices, dividends, splits) and the SEC's companyfacts (what
// companies filed themselves). Read-only, no account, no key. Nothing about the investor is ever sent.
const UA = "Mozilla/5.0 (compatible; InvestmentResearch/1.0)";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function json(url: string, get: typeof fetch, pauseMs = 1500): Promise<unknown> {
  for (let n = 1; ; n++) {
    const r = await get(url, { headers: { "user-agent": UA, accept: "application/json", "accept-language": "en" }, signal: AbortSignal.timeout(45_000) }).catch((e: Error) => e);
    if (!(r instanceof Error) && r.ok) return r.json();
    const why = r instanceof Error ? r.message : `HTTP ${r.status}`;
    if (n === 3 || (!(r instanceof Error) && (r.status === 404 || r.status === 403))) throw new Error(why);
    await sleep(n * pauseMs);
  }
}

export interface Price { value: number; currency: string; at: string }
export interface Chart { symbol: string; name: string; price: Price; prevClose: number | null; days: { t: number; close: number; adj: number }[]; splits: { t: number; ratio: number }[]; dividends: { t: number; amount: number }[]; high52: number | null; low52: number | null }
export function parseChart(raw: unknown): Chart {
  const x = (raw as { chart?: { result?: Record<string, any>[]; error?: { description?: string } } }).chart, r = x?.result?.[0];
  if (!r?.meta || !(r.meta.regularMarketPrice > 0)) throw new Error(x?.error?.description ?? "geen koers");
  const close: (number | null)[] = r.indicators?.quote?.[0]?.close ?? [], adj: (number | null)[] = r.indicators?.adjclose?.[0]?.adjclose ?? close;
  // London quotes in pence ("GBp"): a price that is a hundred times too high is the kind of mistake nobody sees.
  const k = r.meta.currency === "GBp" ? 0.01 : 1;
  return { symbol: r.meta.symbol, name: r.meta.longName ?? r.meta.shortName ?? r.meta.symbol, price: { value: r.meta.regularMarketPrice * k, currency: k === 1 ? r.meta.currency : "GBP", at: new Date(r.meta.regularMarketTime * 1000).toISOString() },
    prevClose: null, high52: r.meta.fiftyTwoWeekHigh ? r.meta.fiftyTwoWeekHigh * k : null, low52: r.meta.fiftyTwoWeekLow ? r.meta.fiftyTwoWeekLow * k : null,
    days: ((r.timestamp ?? []) as number[]).flatMap((t, i) => (close[i]! > 0 && adj[i]! > 0 ? [{ t, close: close[i]! * k, adj: adj[i]! * k }] : [])),
    splits: Object.values((r.events?.splits ?? {}) as Record<string, { date: number; numerator: number; denominator: number }>).map((s) => ({ t: s.date, ratio: s.numerator / s.denominator })),
    dividends: Object.values((r.events?.dividends ?? {}) as Record<string, { date: number; amount: number }>).map((d) => ({ t: d.date, amount: d.amount * k })) };
}
export async function chart(symbol: string, o: { interval?: "1d" | "1mo"; range?: string } = {}, get: typeof fetch = fetch, pauseMs?: number): Promise<Chart> {
  const span = o.range ? `range=${o.range}` : `period1=0&period2=${Math.floor(Date.now() / 1000)}`;
  return parseChart(await json(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?${span}&interval=${o.interval ?? "1d"}&events=div%2Csplit`, get, pauseMs));
}
/** Month -> last close with dividends put back. Yahoo stamps a month at its first midnight in the exchange's own summer or winter time, so two days are added before reading the month. */
export function monthly(c: Chart, now = new Date()): Record<string, number> {
  const out: Record<string, number> = {}, running = now.toISOString().slice(0, 7);
  for (const d of c.days) { const m = new Date((d.t + 2 * 86_400) * 1000).toISOString().slice(0, 7); if (m < running) out[m] = d.adj; }
  return out;
}
/** The same series in euro; `perEur` is how much of the currency one euro buys. */
export const inEuro = (s: Record<string, number>, perEur: Record<string, number>) => Object.fromEntries(Object.entries(s).flatMap(([m, v]) => (perEur[m] > 0 ? [[m, v / perEur[m]]] : [])));

export const companyFacts = (cik: number, get: typeof fetch = fetch, pauseMs?: number) => json(`https://data.sec.gov/api/xbrl/companyfacts/CIK${String(cik).padStart(10, "0")}.json`, get, pauseMs);
