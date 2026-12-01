// The crypto Fear & Greed index (alternative.me): free, public, no key. The whole daily history in one call.
import { type Point, parseFng } from "../lib/marketContext.js";

export async function fetchFearGreed(fetchImpl: typeof fetch = fetch): Promise<Point[]> {
  const res = await fetchImpl("https://api.alternative.me/fng/?limit=0&format=json", { signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`Fear & Greed ophalen mislukt (HTTP ${res.status}).`);
  return parseFng(await res.json().catch(() => null));
}
