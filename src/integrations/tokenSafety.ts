// Safety check per coin (Jarne, 12 Dec): GoPlus for EVM chains and RugCheck's full report for Solana, both free and
// without a key. On a network problem the answer is null ("unknown"): a check that cannot be done never blocks a buy,
// and never becomes a feature. Tests set FREE_DATA_OFFLINE so nothing here goes out unless a fetch is passed in.
import { type SafetyReport, parseGoPlus, parseRugFull } from "../lib/tokenSafety.js";

const GOPLUS_CHAIN: Record<string, string> = { eth: "1", ethereum: "1", bsc: "56", base: "8453", arbitrum: "42161", polygon: "137", avalanche: "43114" };
const cache = new Map<string, { at: number; v: SafetyReport | null }>();
const TTL = 6 * 3600_000;

export const offline = (fetchImpl?: typeof fetch) => !fetchImpl && process.env.FREE_DATA_OFFLINE === "1";

async function getJson(url: string, fetchImpl: typeof fetch): Promise<unknown | null> {
  const res = await fetchImpl(url, { signal: AbortSignal.timeout(10_000), headers: { accept: "application/json" } });
  return res.ok ? res.json().catch(() => null) : null;
}

/** The safety report of one coin, or null when the chain has no free check or the source cannot be reached. */
export async function checkToken(chain: string, address: string, fetchImpl?: typeof fetch): Promise<SafetyReport | null> {
  if (offline(fetchImpl)) return null;
  const c = chain.toLowerCase();
  const key = `${c}|${address.toLowerCase()}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.v;
  const f = fetchImpl ?? fetch;
  let v: SafetyReport | null = null;
  try {
    if (c === "solana") v = parseRugFull(await getJson(`https://api.rugcheck.xyz/v1/tokens/${address}/report`, f));
    else if (GOPLUS_CHAIN[c]) v = parseGoPlus(await getJson(`https://api.gopluslabs.io/api/v1/token_security/${GOPLUS_CHAIN[c]}?contract_addresses=${address}`, f), address);
  } catch {
    v = null;
  }
  // Only answers are kept: an unreachable source is asked again next time.
  if (v) cache.set(key, { at: Date.now(), v });
  return v;
}

export const clearSafetyCache = () => cache.clear();
