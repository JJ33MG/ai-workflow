// The market around each copy trade (Jarne, 1 Dec): BTC's hourly candles, the Fear & Greed history and funding per
// coin, all free and public (Hyperliquid's info API, alternative.me). Refreshed every hour; funding is fetched only
// from where it stopped. The pattern study and every new trade read the same stored context.
import { getSetting, setSetting } from "../db.js";
import { fetchFearGreed } from "../integrations/fearGreed.js";
import { fetchHlCandles, fetchHlFunding } from "../integrations/hyperliquid.js";
import type { FundingPoint, MarketContext } from "../lib/marketContext.js";

const KEY = "copytrade.context";
export const CONTEXT_DAYS = 100;
const FUNDING_DAYS = 90;
const FUNDING_PAGES = 6; // 500 hours per call
export const CONTEXT_COINS = 30;

export interface StoredContext extends MarketContext { at: string }

let cache: { at: number; ctx: StoredContext | null } | null = null;
/** The stored context, cached for a minute (pollHl asks per fill). */
export async function loadContext(): Promise<StoredContext | null> {
  if (cache && Date.now() - cache.at < 60_000) return cache.ctx;
  const ctx = await getSetting<StoredContext>(KEY);
  cache = { at: Date.now(), ctx };
  return ctx;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function refreshContext(deps: { fetchImpl?: typeof fetch; now?: Date; coins: string[]; pauseMs?: number }) {
  const now = deps.now ?? new Date();
  const prev = await getSetting<StoredContext>(KEY);
  const errors: string[] = [];
  const btc = await fetchHlCandles("BTC", new Date(now.getTime() - CONTEXT_DAYS * 86_400_000), now, "1h", deps.fetchImpl).catch((e: Error) => {
    errors.push(`BTC: ${e.message}`);
    return prev?.btc ?? [];
  });
  const fng = await fetchFearGreed(deps.fetchImpl).catch((e: Error) => {
    errors.push(`Fear & Greed: ${e.message}`);
    return prev?.fng ?? [];
  });
  const oldest = now.getTime() - FUNDING_DAYS * 86_400_000;
  const funding: Record<string, FundingPoint[]> = { ...(prev?.funding ?? {}) };
  for (const coin of deps.coins.slice(0, CONTEXT_COINS)) {
    const have = funding[coin] ?? [];
    let from = Math.max(oldest, (have.at(-1)?.t ?? 0) + 1);
    try {
      for (let i = 0; i < FUNDING_PAGES && from < now.getTime(); i++) {
        const page = await fetchHlFunding(coin, new Date(from), deps.fetchImpl);
        have.push(...page.filter((p) => p.t >= from));
        if (page.length < 500) break;
        from = page.at(-1)!.t + 1;
        if (deps.pauseMs) await sleep(deps.pauseMs);
      }
    } catch (e) {
      errors.push(`funding ${coin}: ${(e as Error).message}`);
    }
    funding[coin] = have.filter((p) => p.t >= oldest);
    if (deps.pauseMs) await sleep(deps.pauseMs);
  }
  // Coins no longer followed keep their history until it ages out.
  for (const [coin, pts] of Object.entries(funding)) {
    funding[coin] = pts.filter((p) => p.t >= oldest);
    if (!funding[coin].length) delete funding[coin];
  }
  const ctx: StoredContext = { at: now.toISOString(), btc, fng, funding };
  await setSetting(KEY, ctx);
  cache = { at: Date.now(), ctx };
  return { btc: btc.length, fng: fng.length, coins: Object.keys(funding).length, errors };
}
