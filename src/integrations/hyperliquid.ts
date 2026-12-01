// Hyperliquid's public data (free, no account, no key): the full leaderboard, a trader's fills and the mid prices.
// Read-only: nothing here can trade. Paper only; the live wallet stays on Solana.
import { parseHlFills, parseHlLeaderboard, type HlFill, type HlRow } from "../lib/copytradeSources.js";
import { type Candle, type FundingPoint, parseCandles, parseFunding } from "../lib/marketContext.js";

const STATS = "https://stats-data.hyperliquid.xyz/Mainnet/leaderboard";
const INFO = "https://api.hyperliquid.xyz/info";

export async function fetchHlLeaderboard(fetchImpl: typeof fetch = fetch): Promise<HlRow[]> {
  const res = await fetchImpl(STATS, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`Hyperliquid-ranglijst ophalen mislukt (HTTP ${res.status}).`);
  const rows = parseHlLeaderboard(await res.json().catch(() => null));
  if (!rows.length) throw new Error("Hyperliquid gaf een onverwachte ranglijst (geen leaderboardRows).");
  return rows;
}

async function info<T>(body: Record<string, unknown>, fetchImpl: typeof fetch): Promise<T> {
  const res = await fetchImpl(INFO, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(30_000) });
  if (res.status === 429) throw new Error("Hyperliquid: te veel aanvragen, later opnieuw.");
  if (!res.ok) throw new Error(`Hyperliquid info ${String(body.type)} mislukt (HTTP ${res.status}).`);
  return (await res.json()) as T;
}

/** A trader's fills since `since` (Hyperliquid returns at most 2000 per call, oldest first). */
export async function fetchHlFills(address: string, since: Date, fetchImpl: typeof fetch = fetch): Promise<HlFill[]> {
  return parseHlFills(await info<unknown>({ type: "userFillsByTime", user: address, startTime: since.getTime(), aggregateByTime: true }, fetchImpl));
}

/** Mid price per coin, for valuing open paper positions. */
export async function fetchHlMids(fetchImpl: typeof fetch = fetch): Promise<Map<string, number>> {
  const raw = await info<Record<string, string>>({ type: "allMids" }, fetchImpl);
  return new Map(Object.entries(raw ?? {}).map(([k, v]) => [k, Number(v)]).filter(([, v]) => Number.isFinite(v as number) && (v as number) > 0) as [string, number][]);
}

/** Hourly (or other) candles of one coin between two moments; Hyperliquid gives at most 5000 per call. */
export async function fetchHlCandles(coin: string, start: Date, end: Date, interval = "1h", fetchImpl: typeof fetch = fetch): Promise<Candle[]> {
  return parseCandles(await info<unknown>({ type: "candleSnapshot", req: { coin, interval, startTime: start.getTime(), endTime: end.getTime() } }, fetchImpl));
}

/** Hourly funding rates of one coin since `since` (at most 500 per call). */
export async function fetchHlFunding(coin: string, since: Date, fetchImpl: typeof fetch = fetch): Promise<FundingPoint[]> {
  return parseFunding(await info<unknown>({ type: "fundingHistory", coin, startTime: since.getTime() }, fetchImpl));
}

/** Every fill since `since`, page by page (2000 per call), up to `maxPages`. */
export async function fetchHlFillsAll(address: string, since: Date, fetchImpl: typeof fetch = fetch, maxPages = 5): Promise<HlFill[]> {
  const out: HlFill[] = [];
  let from = since.getTime();
  for (let i = 0; i < maxPages; i++) {
    const page = await fetchHlFills(address, new Date(from), fetchImpl);
    out.push(...page);
    if (page.length < 2000) break;
    await new Promise((r) => setTimeout(r, 500)); // Hyperliquid limits requests per minute
    from = Math.max(...page.map((f) => f.time.getTime())) + 1;
  }
  const seen = new Set<string>();
  return out.filter((f) => (seen.has(f.tid) ? false : (seen.add(f.tid), true)));
}
