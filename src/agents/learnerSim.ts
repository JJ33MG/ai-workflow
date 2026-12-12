// "Wat als je had ingezet?" (Jarne, 12 Dec) from the database: every closed journal trade (the older ones also train the
// walk-forward model) and the stored daily BTC-EUR closes of the crypto module. Read-only, paper only.
import { db } from "../db.js";
import { cleanFeatures } from "../lib/journal.js";
import { type SimResult, type SimTrade, coinLabel, simulate } from "../lib/learnerSim.js";

export async function learnerSim(o: { stake: number; days: number; now?: Date }): Promise<SimResult> {
  const now = o.now ?? new Date();
  const rows = await db.journalEntry.findMany({
    where: { domain: "trade", closedAt: { not: null, lte: now }, ret: { not: null } },
    select: { id: true, at: true, closedAt: true, ret: true, label: true, symbol: true, source: true, market: true, side: true, trader: true, features: true, score: true, decision: true, reason: true, scoredAt: true },
  });
  const trades: SimTrade[] = rows.filter((r) => Number.isFinite(r.ret)).map((r) => ({
    id: r.id, at: r.at, closedAt: r.closedAt!, ret: r.ret!, label: coinLabel(r), source: r.source, market: r.market, side: r.side, trader: r.trader ?? r.symbol,
    f: cleanFeatures((r.features ?? {}) as Record<string, unknown>),
    live: r.scoredAt && r.decision ? { decision: r.decision, score: r.score, reason: r.reason, scoredAt: r.scoredAt } : null,
  }));
  const since = new Date(now.getTime() - (o.days + 10) * 86_400_000).toISOString().slice(0, 10);
  const btc = await db.cryptoCandle.findMany({ where: { product: "BTC-EUR", day: { gte: since } }, orderBy: { day: "asc" }, select: { day: true, close: true } });
  return simulate({ trades, btc, stake: o.stake, days: o.days, now });
}
