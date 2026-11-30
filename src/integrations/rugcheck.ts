// RugCheck (free, no account): a safety check of a Solana coin before the smart formulas buy it.
import { parseRugReport, type RugVerdict } from "../lib/copytradeSources.js";

const cache = new Map<string, { at: number; v: RugVerdict }>();
const HOURS_6 = 6 * 3600_000;

/** Verdict for a mint; on a network problem it says "unknown" (ok: true) rather than blocking every buy. */
export async function rugcheck(mint: string, fetchImpl: typeof fetch = fetch): Promise<RugVerdict> {
  const hit = cache.get(mint);
  if (hit && Date.now() - hit.at < HOURS_6) return hit.v;
  let v: RugVerdict;
  try {
    const res = await fetchImpl(`https://api.rugcheck.xyz/v1/tokens/${mint}/report/summary`, { signal: AbortSignal.timeout(15_000) });
    v = res.ok ? parseRugReport(await res.json().catch(() => null)) : { ok: true, reasons: [], score: null, unknown: true };
  } catch {
    v = { ok: true, reasons: [], score: null, unknown: true };
  }
  cache.set(mint, { at: Date.now(), v });
  return v;
}
