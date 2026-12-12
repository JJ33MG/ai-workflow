// Realistic execution (Jarne, 12 Dec, idea 10): for a Solana coin the paper portfolio asks Jupiter's free quote API
// (no key, no swap, nothing signed) what a small buy and the sell right after would really return: the price impact and
// the route. Paper only: this file never builds or sends a transaction.
import { offline } from "./tokenSafety.js";

export const USDC_MINT = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
const QUOTE = "https://lite-api.jup.ag/swap/v1/quote";

export interface Quote { inAmount: number; outAmount: number; impact: number; route: string[] }

/** Jupiter's quote: { inAmount, outAmount (strings, smallest units), priceImpactPct ("0.012" = 1.2%), routePlan[].swapInfo.label }. */
export function parseQuote(raw: unknown): Quote | null {
  const o = raw as { inAmount?: unknown; outAmount?: unknown; priceImpactPct?: unknown; routePlan?: { swapInfo?: { label?: unknown } }[] } | null;
  const inAmount = Number(o?.inAmount), outAmount = Number(o?.outAmount);
  if (!o || !(inAmount > 0) || !(outAmount > 0)) return null;
  const impact = Math.abs(Number(o.priceImpactPct));
  return { inAmount, outAmount, impact: Number.isFinite(impact) ? impact : 0, route: (o.routePlan ?? []).map((r) => String(r.swapInfo?.label ?? "?")).slice(0, 4) };
}

export interface RoundTrip {
  /** What the buy and the sell cost together, as a share of the money put in (0.02 = 2%): impact, pool fees and route. */
  roundTrip: number;
  buyImpact: number;
  sellImpact: number;
  route: string[];
  usd: number;
}

/** What `usd` dollars of USDC into the coin and straight back would return, or null when Jupiter cannot quote it. */
export async function quoteRoundTrip(mint: string, usd: number, fetchImpl?: typeof fetch): Promise<RoundTrip | null> {
  if (offline(fetchImpl)) return null;
  const f = fetchImpl ?? fetch;
  const ask = async (input: string, output: string, amount: number) => {
    const res = await f(`${QUOTE}?inputMint=${input}&outputMint=${output}&amount=${Math.round(amount)}&slippageBps=300`, { signal: AbortSignal.timeout(10_000) });
    return res.ok ? parseQuote(await res.json().catch(() => null)) : null;
  };
  try {
    const buy = await ask(USDC_MINT, mint, usd * 1e6);
    if (!buy) return null;
    const sell = await ask(mint, USDC_MINT, buy.outAmount);
    if (!sell) return null;
    return { roundTrip: Math.max(0, 1 - sell.outAmount / buy.inAmount), buyImpact: buy.impact, sellImpact: sell.impact, route: buy.route, usd };
  } catch {
    return null;
  }
}
