// Prices for the robo-investor, always from two places (Jarne, 21 Dec: "alles altijd dubbel checken"): Yahoo's public
// chart for the Xetra line, and a second source for the check: Stooq's free quote CSV, or Yahoo's chart of the same ETF
// on another euro exchange when Stooq has no quote. Read-only, keyless. In demo mode the broker's own price is a third.
// Yahoo's terms are not meant for production trading: before real money the broker becomes the main source.
import { yahooChart } from "./marketData.js";
import { parseChart } from "../lib/radar.js";
import { checkGoldPrice, checkPrice, DEFAULT_RULES, UNIVERSE, type Asset, type Quote } from "../lib/robo.js";

const UA = "Mozilla/5.0 (compatible; AgencyBrain/1.0)";

/** Last close of a Yahoo daily series as a quote. */
export async function yahooQuote(symbol: string, fetchImpl: typeof fetch = fetch): Promise<Quote | null> {
  const s = await yahooChart(symbol, "5d", fetchImpl).catch(() => null);
  if (!s || !s.close.length) return null;
  return { price: s.close[s.close.length - 1], at: new Date(s.t[s.t.length - 1]).toISOString(), source: `Yahoo ${symbol}` };
}

/** Stooq's quote CSV: Symbol,Date,Time,Open,High,Low,Close,Volume. "N/D" when it has no quote. */
export function parseStooq(csv: string, symbol: string): Quote | null {
  const lines = csv.trim().split(/\r?\n/);
  if (lines.length < 2) return null;
  const head = lines[0].split(",").map((s) => s.trim().toLowerCase());
  const row = lines[1].split(",").map((s) => s.trim());
  const get = (k: string) => row[head.indexOf(k)];
  const close = Number(get("close"));
  const date = get("date");
  if (!Number.isFinite(close) || close <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? "")) return null;
  const time = /^\d{2}:\d{2}:\d{2}$/.test(get("time") ?? "") ? get("time") : "17:30:00";
  return { price: close, at: new Date(`${date}T${time}Z`).toISOString(), source: `Stooq ${symbol}` };
}

export async function stooqQuote(symbol: string, fetchImpl: typeof fetch = fetch): Promise<Quote | null> {
  try {
    const res = await fetchImpl(`https://stooq.com/q/l/?s=${encodeURIComponent(symbol.toLowerCase())}&f=sd2t2ohlcv&h&e=csv`, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) return null;
    return parseStooq(await res.text(), symbol);
  } catch {
    return null;
  }
}

const fresh = (q: Quote | null, maxAgeDays: number, now: number): q is Quote => !!q && (now - Date.parse(q.at)) / 86_400_000 <= maxAgeDays;

/**
 * The check price, always from another place than the main price: Stooq for the same Xetra line, else Yahoo for the
 * other listings of the SAME ISIN (UNIVERSE.checkSymbols), in order, skipping a dead or stale listing. The first fresh
 * one is used as is: no shopping among listings for one that happens to agree.
 */
export async function checkQuote(symbol: string, otherListings: string[], fetchImpl: typeof fetch = fetch, maxAgeDays = 5): Promise<Quote | null> {
  const now = Date.now();
  let stale: Quote | null = null;
  const st = await stooqQuote(symbol, fetchImpl);
  if (fresh(st, maxAgeDays, now)) return st;
  stale ??= st;
  for (const o of otherListings) {
    const q = await yahooQuote(o, fetchImpl);
    if (fresh(q, maxAgeDays, now)) return q;
    stale ??= q;
  }
  return stale;
}

/** Month-end closes (oldest first) of the months that are over, from daily closes; the running month is left out. */
export function monthEndCloses(t: number[], close: number[], now: Date): number[] {
  const thisMonth = now.toISOString().slice(0, 7);
  const byMonth = new Map<string, number>();
  for (let i = 0; i < t.length; i++) {
    const m = new Date(t[i]).toISOString().slice(0, 7);
    if (m < thisMonth) byMonth.set(m, close[i]);
  }
  return [...byMonth.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, c]) => c);
}

export async function monthlyCloses(symbol: string, now: Date, fetchImpl: typeof fetch = fetch): Promise<number[]> {
  const s = await yahooChart(symbol, "2y", fetchImpl);
  return s ? monthEndCloses(s.t, s.close, now) : [];
}

/**
 * Spot price of fine gold or silver in euro per gram, from two places (Jarne, 22 Dec: his physical metal is valued
 * daily): Yahoo (the COMEX future GC=F / SI=F and EURUSD=X) and Stooq's spot quote (xauusd / xagusd and eurusd).
 * Keyless and read-only; the robo never trades on these, it only values what Jarne holds himself.
 */
export async function metalQuotes(metal: "gold" | "silver", fetchImpl: typeof fetch = fetch): Promise<[Quote | null, Quote | null]> {
  const OZ = 31.1034768;
  const [fut, fx, spot, fx2] = await Promise.all([
    yahooQuote(metal === "gold" ? "GC=F" : "SI=F", fetchImpl),
    yahooQuote("EURUSD=X", fetchImpl),
    stooqQuote(metal === "gold" ? "xauusd" : "xagusd", fetchImpl),
    stooqQuote("eurusd", fetchImpl),
  ]);
  const toEur = (usdOz: Quote | null, usdPerEur: Quote | null, source: string): Quote | null =>
    usdOz && usdPerEur && usdPerEur.price > 0 ? { price: usdOz.price / usdPerEur.price / OZ, at: usdOz.at < usdPerEur.at ? usdOz.at : usdPerEur.at, source } : null;
  return [toEur(fut, fx, `Yahoo ${metal === "gold" ? "GC=F" : "SI=F"}`), toEur(spot, fx2, `Stooq ${metal === "gold" ? "XAUUSD" : "XAGUSD"}`)];
}

// ---------- diagnostic (read-only) ----------

/** What one source answered: its price and time, or why not (HTTP status, empty, N/D, network error). */
export interface Probe { symbol: string; source: "Yahoo" | "Stooq"; price?: number; at?: string; ageDays?: number; error?: string }
export interface InstrumentProbe {
  asset: Asset; isin: string; symbol: string;
  main: Probe[]; stooq: Probe; listings: Probe[];
  /** Gold claim only: the parts of the gram price and the two gram quotes (Yahoo future, Stooq spot) in EUR/g. */
  gram?: { parts: Probe[]; quotes: [Quote | null, Quote | null] };
  /** The real check as the robo runs it (same functions): ok with its price and second source, or why not. */
  verdict: { ok: true; price: number; via: string } | { ok: false; why: string };
}

const ageOf = (at: string) => Math.round(((Date.now() - Date.parse(at)) / 86_400_000) * 10) / 10;

async function probeYahoo(symbol: string, fetchImpl: typeof fetch): Promise<Probe> {
  try {
    const res = await fetchImpl(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?range=5d&interval=1d`, { headers: { "user-agent": UA, accept: "application/json" }, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) return { symbol, source: "Yahoo", error: `HTTP ${res.status}` };
    const c = parseChart(await res.json());
    const q = c && c.close.length ? { price: c.close[c.close.length - 1], at: new Date(c.t[c.t.length - 1]).toISOString() } : null;
    return q ? { symbol, source: "Yahoo", price: q.price, at: q.at, ageDays: ageOf(q.at) } : { symbol, source: "Yahoo", error: "leeg antwoord (geen koers in de reeks)" };
  } catch (e) {
    return { symbol, source: "Yahoo", error: (e as Error).message.slice(0, 160) };
  }
}

async function probeStooq(symbol: string, fetchImpl: typeof fetch): Promise<Probe> {
  try {
    const res = await fetchImpl(`https://stooq.com/q/l/?s=${encodeURIComponent(symbol.toLowerCase())}&f=sd2t2ohlcv&h&e=csv`, { headers: { "user-agent": UA }, signal: AbortSignal.timeout(20_000) });
    if (!res.ok) return { symbol, source: "Stooq", error: `HTTP ${res.status}` };
    const text = await res.text();
    const q = parseStooq(text, symbol);
    return q ? { symbol, source: "Stooq", price: q.price, at: q.at, ageDays: ageOf(q.at) } : { symbol, source: "Stooq", error: `geen koers (${text.trim().split(/\r?\n/)[1]?.slice(0, 80) ?? "leeg"})` };
  } catch (e) {
    return { symbol, source: "Stooq", error: (e as Error).message.slice(0, 160) };
  }
}

/**
 * GET /api/robo/quotes-check: for every universe instrument what each source answered (main line + aliases, Stooq,
 * every check listing; for gold also the gram price parts) and the verdict of the same check the daily run uses.
 * Read-only: no state, no orders, no journal (23 Dec: from Railway no gold check source answered, and this sandbox
 * cannot reach Yahoo or Stooq, so production has to say which sources work).
 */
export async function quotesDiagnostic(fetchImpl: typeof fetch = fetch): Promise<{ at: string; instruments: InstrumentProbe[] }> {
  const now = new Date();
  const rules = DEFAULT_RULES.price;
  const instruments: InstrumentProbe[] = [];
  for (const ins of Object.values(UNIVERSE)) {
    const [main, stooq, listings] = await Promise.all([
      Promise.all([ins.symbol, ...ins.aliases].map((s) => probeYahoo(s, fetchImpl))),
      probeStooq(ins.symbol, fetchImpl),
      Promise.all(ins.checkSymbols.map((s) => probeYahoo(s, fetchImpl))),
    ]);
    const mainQ = main.find((p) => p.price != null && (p.ageDays ?? 99) <= rules.maxAgeDays) ?? main.find((p) => p.price != null);
    const qa: Quote | null = mainQ ? { price: mainQ.price!, at: mainQ.at!, source: `Yahoo ${mainQ.symbol}` } : null;
    const qb = await checkQuote(ins.symbol, ins.checkSymbols, fetchImpl, rules.maxAgeDays);
    const out: InstrumentProbe = { asset: ins.asset, isin: ins.isin, symbol: ins.symbol, main, stooq, listings, verdict: { ok: false, why: "" } };
    if (ins.gramsPerUnit) {
      const [parts, quotes] = await Promise.all([
        Promise.all([probeYahoo("GC=F", fetchImpl), probeYahoo("EURUSD=X", fetchImpl), probeStooq("xauusd", fetchImpl), probeStooq("eurusd", fetchImpl)]),
        metalQuotes("gold", fetchImpl),
      ]);
      out.gram = { parts, quotes };
      out.verdict = checkGoldPrice(ins.symbol, qa, qb, quotes, ins.gramsPerUnit, now, rules);
    } else {
      const c = checkPrice(ins.symbol, qa, qb, now, rules);
      out.verdict = c.ok ? { ...c, via: qb!.source } : c;
    }
    instruments.push(out);
  }
  return { at: now.toISOString(), instruments };
}
