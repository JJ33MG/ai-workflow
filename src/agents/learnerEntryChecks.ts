// What the learning trader adds to an on-chain buy before judging it (Jarne, 12 Dec): the coin's safety check (GoPlus
// or RugCheck), how far the price had already run before our entry (ideas 3), and how many good wallets bought the same
// coin in the last 30 minutes (idea 4). Everything is known at the moment of the signal, so it is stored as features at
// entry (no look-ahead) and the model and the lesson search learn from it like from any other feature.
import { db } from "../db.js";
import type { Price } from "../integrations/fomo.js";
import { checkToken } from "../integrations/tokenSafety.js";
import { CONFIRM_MIN, type SafetyReport, confirmFeature, goodBuyers, runUpFeatures, safetyFeatures } from "../lib/tokenSafety.js";
import { sourceSets } from "./copytradeSources.js";

export type SafetyFn = (chain: string, address: string) => Promise<SafetyReport | null>;

export async function entryChecks(o: { eventId: string; userId: string; chain: string; tokenAddress: string; price: Price; at: Date }, deps: { safety?: SafetyFn } = {}) {
  const safety = await (deps.safety ?? checkToken)(o.chain, o.tokenAddress).catch(() => null);
  const good = new Set((await sourceSets().catch(() => ({ wallets: [] as string[] }))).wallets);
  const since = new Date(o.at.getTime() - CONFIRM_MIN * 60_000);
  const buys = good.size
    ? await db.copyAlert.findMany({ where: { tokenAddress: o.tokenAddress, side: "buy", receivedAt: { gte: since, lte: o.at }, NOT: { eventId: o.eventId } }, select: { userId: true, receivedAt: true } })
    : [];
  const n = goodBuyers(buys, { userId: o.userId, at: o.at }, good);
  return {
    features: { ...safetyFeatures(safety, o.chain), ...runUpFeatures(o.price.change1h, o.price.change6h), ...confirmFeature(n) },
    info: { safety, change1h: o.price.change1h ?? null, change6h: o.price.change6h ?? null, goodBuyers: n },
  };
}

/** A coin's name as people know it: the feed's name, or DexScreener's symbol when the feed only had a short address. */
export function coinName(feedName: string, price: Price): string {
  const placeholder = !feedName || /…$/.test(feedName) || feedName.length > 24;
  return placeholder && price.symbol ? price.symbol : feedName;
}
