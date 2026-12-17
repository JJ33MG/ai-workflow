// GeckoTerminal (free, no key, about 30 calls a minute): hourly candles of an on-chain coin, for testing ways of
// selling on the learning trader's journal (Jarne, 12 Dec). Read-only public data.
import type { Candle } from "../lib/marketContext.js";
import { offline } from "./tokenSafety.js";

const BASE = "https://api.geckoterminal.com/api/v2";
const NET: Record<string, string> = { solana: "solana", eth: "eth", ethereum: "eth", base: "base", bsc: "bsc" };
export const geckoNetwork = (chain: string) => NET[chain.toLowerCase()] ?? null;

/** { data: [{ attributes: { address } }] }: the coin's top pool. */
export function parsePools(raw: unknown): string | null {
  const d = (raw as { data?: { attributes?: { address?: unknown } }[] } | null)?.data;
  const a = Array.isArray(d) ? d[0]?.attributes?.address : null;
  return typeof a === "string" && a ? a : null;
}

/** { data: { attributes: { ohlcv_list: [[ts (s), o, h, l, c, v], …] } } }, newest first → candles oldest first. */
export function parseOhlcv(raw: unknown): Candle[] {
  const list = (raw as { data?: { attributes?: { ohlcv_list?: unknown } } } | null)?.data?.attributes?.ohlcv_list;
  if (!Array.isArray(list)) return [];
  return list.flatMap((x) => {
    if (!Array.isArray(x)) return [];
    const [t, o, h, l, c] = x.map(Number);
    return [t, o, h, l, c].every(Number.isFinite) && c > 0 ? [{ t: t * 1000, o, h, l, c }] : [];
  }).sort((a, b) => a.t - b.t);
}

/** Hourly candles of a coin between start and end (up to about 41 days before end), or [] when unknown. */
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** On a 429 it waits (Retry-After, else 20 s, at most 60 s) and tries again, twice (13 Dec); never past `deadline`
 * (epoch ms, 17 Dec: the exit study timed out after 15 min on these waits), then it gives up with the 429 error. */
const RETRIES = 2;

export async function tokenCandles(chain: string, address: string, start: Date, end: Date, fetchImpl?: typeof fetch, wait: (ms: number) => Promise<void> = sleep, deadline = Infinity): Promise<Candle[]> {
  const net = geckoNetwork(chain);
  if (!net || offline(fetchImpl)) return [];
  const f = fetchImpl ?? fetch;
  const get = async (url: string) => {
    for (let attempt = 0; ; attempt++) {
      const res = await f(url, { signal: AbortSignal.timeout(15_000), headers: { accept: "application/json" } });
      if (res.status === 429) {
        const after = Number(res.headers.get("retry-after"));
        const ms = Math.min(60_000, Number.isFinite(after) && after > 0 ? after * 1000 : 20_000);
        if (attempt >= RETRIES || Date.now() + ms > deadline) throw new Error("GeckoTerminal: te veel vragen (429)");
        await wait(ms);
        continue;
      }
      return res.ok ? res.json().catch(() => null) : null;
    }
  };
  const pool = parsePools(await get(`${BASE}/networks/${net}/tokens/${address}/pools?page=1`));
  if (!pool) return [];
  const before = Math.floor(end.getTime() / 1000);
  const candles = parseOhlcv(await get(`${BASE}/networks/${net}/pools/${pool}/ohlcv/hour?aggregate=1&limit=1000&currency=usd&token=${address}&before_timestamp=${before}`));
  return candles.filter((c) => c.t >= start.getTime() - 3600_000 && c.t <= end.getTime());
}
