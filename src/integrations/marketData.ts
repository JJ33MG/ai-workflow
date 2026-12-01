// Free market data for the investment radar (Jarne, 1 Dec): SEC EDGAR (official US company numbers and insider
// filings; SEC asks for a contact in the User-Agent) and Yahoo's public chart and fundamentals endpoints (prices
// worldwide, European company numbers). Read-only, no account, no key.
import { parseChart, parseFrame, parseTickers, type FramePoint, type PriceSeries, type Ticker } from "../lib/radar.js";

const SEC_UA = "AgencyBrain research hello@roamgem.com";
const WEB_UA = "Mozilla/5.0 (compatible; AgencyBrain/1.0)";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function get(url: string, ua: string, fetchImpl: typeof fetch, tries = 3): Promise<Response> {
  for (let i = 1; ; i++) {
    const res = await fetchImpl(url, { headers: { "user-agent": ua, accept: "application/json, text/xml, */*" }, signal: AbortSignal.timeout(60_000) });
    if ((res.status === 429 || res.status >= 500) && i < tries) { await sleep(1500 * i); continue; }
    return res;
  }
}

export async function secTickers(fetchImpl: typeof fetch = fetch): Promise<Ticker[]> {
  const res = await get("https://www.sec.gov/files/company_tickers_exchange.json", SEC_UA, fetchImpl);
  if (!res.ok) throw new Error(`SEC-tickerlijst: HTTP ${res.status}`);
  return parseTickers(await res.json());
}

/** One XBRL frame: e.g. ("us-gaap", "Revenues", "USD", "CY2025Q3"). A missing frame (404) is an empty map. */
export async function secFrame(taxonomy: string, tag: string, unit: string, period: string, fetchImpl: typeof fetch = fetch): Promise<Map<number, FramePoint>> {
  const res = await get(`https://data.sec.gov/api/xbrl/frames/${taxonomy}/${tag}/${unit}/${period}.json`, SEC_UA, fetchImpl);
  if (res.status === 404) return new Map();
  if (!res.ok) throw new Error(`SEC-frame ${tag} ${period}: HTTP ${res.status}`);
  return parseFrame(await res.json());
}

/** A company's recent filings: form, accession number, date and main document. */
export async function secFilings(cik: number, fetchImpl: typeof fetch = fetch): Promise<{ form: string; accession: string; date: string; doc: string }[]> {
  const res = await get(`https://data.sec.gov/submissions/CIK${String(cik).padStart(10, "0")}.json`, SEC_UA, fetchImpl);
  if (!res.ok) throw new Error(`SEC-filings ${cik}: HTTP ${res.status}`);
  const r = ((await res.json()) as { filings?: { recent?: Record<string, string[]> } }).filings?.recent ?? {};
  return (r.form ?? []).map((form, i) => ({ form, accession: r.accessionNumber?.[i] ?? "", date: r.filingDate?.[i] ?? "", doc: r.primaryDocument?.[i] ?? "" }));
}

/** The raw XML of a filing's document (Form 4: the rendered "xslF345X05/" path is stripped to get the XML). */
export async function secDocument(cik: number, accession: string, doc: string, fetchImpl: typeof fetch = fetch): Promise<string> {
  const raw = doc.replace(/^xsl[^/]+\//, "");
  const res = await get(`https://www.sec.gov/Archives/edgar/data/${cik}/${accession.replace(/-/g, "")}/${raw}`, SEC_UA, fetchImpl);
  if (!res.ok) throw new Error(`SEC-document: HTTP ${res.status}`);
  return res.text();
}

/** Daily closes over `range` (e.g. "2y") for any Yahoo symbol (AAPL, RHM.DE, SAAB-B.ST …). */
export async function yahooChart(symbol: string, range = "2y", fetchImpl: typeof fetch = fetch): Promise<PriceSeries | null> {
  const res = await get(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=1d`, WEB_UA, fetchImpl);
  if (!res.ok) throw new Error(`Yahoo-koers ${symbol}: HTTP ${res.status}`);
  return parseChart(await res.json());
}

/** Yahoo's fundamentals time series (annual): revenue, net income, shares. { type: [{ date, value }] }. */
export async function yahooFundamentals(symbol: string, types: string[], fetchImpl: typeof fetch = fetch): Promise<Record<string, { date: string; value: number }[]>> {
  const now = Math.floor(Date.now() / 1000);
  const url = `https://query2.finance.yahoo.com/ws/fundamentals-timeseries/v1/finance/timeseries/${encodeURIComponent(symbol)}?type=${types.join(",")}&period1=${now - 6 * 365 * 86400}&period2=${now}`;
  const res = await get(url, WEB_UA, fetchImpl);
  if (!res.ok) throw new Error(`Yahoo-cijfers ${symbol}: HTTP ${res.status}`);
  return parseYahooSeries(await res.json());
}

export function parseYahooSeries(raw: unknown): Record<string, { date: string; value: number }[]> {
  const out: Record<string, { date: string; value: number }[]> = {};
  const results = (raw as { timeseries?: { result?: Record<string, unknown>[] } } | null)?.timeseries?.result ?? [];
  for (const r of results) {
    const type = ((r.meta as { type?: string[] } | undefined)?.type ?? [])[0];
    const rows = type ? (r[type] as { asOfDate?: string; reportedValue?: { raw?: number } }[] | undefined) : undefined;
    if (!type || !Array.isArray(rows)) continue;
    out[type] = rows.flatMap((x) => (x && typeof x.reportedValue?.raw === "number" && x.asOfDate ? [{ date: x.asOfDate, value: x.reportedValue.raw }] : []))
      .sort((a, b) => a.date.localeCompare(b.date));
  }
  return out;
}

/** Form 4 XML: the dollar value of open-market purchases (transaction code P) in it. */
export function form4Buys(xml: string): number {
  let usd = 0;
  for (const block of xml.split(/<nonDerivativeTransaction>/).slice(1)) {
    const code = /<transactionCode>\s*([A-Z])\s*<\/transactionCode>/.exec(block)?.[1];
    if (code !== "P") continue;
    const shares = Number(/<transactionShares>\s*<value>\s*([\d.]+)/.exec(block)?.[1] ?? NaN);
    const price = Number(/<transactionPricePerShare>\s*<value>\s*([\d.]+)/.exec(block)?.[1] ?? NaN);
    if (Number.isFinite(shares) && Number.isFinite(price)) usd += shares * price;
  }
  return usd;
}

/** One tag of one company, all periods (SEC companyconcept). A missing tag (404) is null. */
export async function secConcept(cik: number, tag: string, fetchImpl: typeof fetch = fetch): Promise<unknown | null> {
  const res = await get(`https://data.sec.gov/api/xbrl/companyconcept/CIK${String(cik).padStart(10, "0")}/us-gaap/${tag}.json`, SEC_UA, fetchImpl);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`SEC-concept ${tag}: HTTP ${res.status}`);
  return res.json();
}
