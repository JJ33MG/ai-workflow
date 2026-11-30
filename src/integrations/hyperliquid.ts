// Hyperliquid's public data (free, no account, no key): the full leaderboard, a trader's fills and the mid prices.
// Read-only: nothing here can trade. Paper only; the live wallet stays on Solana.
import { parseHlFills, parseHlLeaderboard, type HlFill, type HlRow } from "../lib/copytradeSources.js";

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
