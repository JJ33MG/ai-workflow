// "Wat als je had ingezet?" (Jarne, 12 Dec) from the database: every closed journal trade (the older ones also train the
// walk-forward model) and the stored daily BTC-EUR closes of the crypto module. Read-only, paper only. Also the worst
// moment of its own picks and the big winners it skipped, for the post-mortem (same trades, same judgments).
import { db } from "../db.js";
import { cleanFeatures } from "../lib/journal.js";
import { type MissedWinners, type SimResult, type SimTrade, type WorstMoment, coinLabel, missedWinners, simulate, worstMoment } from "../lib/learnerSim.js";

/** Every closed journal trade up to `now`, as the sim sees it. */
export async function loadSimTrades(now: Date): Promise<SimTrade[]> {
  const rows = await db.journalEntry.findMany({
    where: { domain: "trade", closedAt: { not: null, lte: now }, ret: { not: null } },
    select: { id: true, at: true, closedAt: true, ret: true, label: true, symbol: true, source: true, market: true, side: true, trader: true, features: true, score: true, decision: true, reason: true, scoredAt: true },
  });
  return rows.filter((r) => Number.isFinite(r.ret)).map((r) => ({
    id: r.id, at: r.at, closedAt: r.closedAt!, ret: r.ret!, label: coinLabel(r), source: r.source, market: r.market, side: r.side, trader: r.trader ?? r.symbol,
    f: cleanFeatures((r.features ?? {}) as Record<string, unknown>),
    live: r.scoredAt && r.decision ? { decision: r.decision, score: r.score, reason: r.reason, scoredAt: r.scoredAt } : null,
  }));
}

export async function learnerSim(o: { stake: number; days: number; now?: Date }): Promise<SimResult> {
  const now = o.now ?? new Date();
  const trades = await loadSimTrades(now);
  const since = new Date(now.getTime() - (o.days + 10) * 86_400_000).toISOString().slice(0, 10);
  const btc = await db.cryptoCandle.findMany({ where: { product: "BTC-EUR", day: { gte: since } }, orderBy: { day: "asc" }, select: { day: true, close: true } });
  return simulate({ trades, btc, stake: o.stake, days: o.days, now });
}

export interface Insights { worst7: WorstMoment | null; worst30: WorstMoment | null; missed: MissedWinners | null }

/** The worst moment of its own picks (7 and 30 days, €10 per trade) and the big winners it skipped (30 days). */
export async function learnerInsights(now = new Date()): Promise<Insights> {
  const trades = await loadSimTrades(now);
  return {
    worst7: worstMoment({ trades, stake: 10, days: 7, now }),
    worst30: worstMoment({ trades, stake: 10, days: 30, now }),
    missed: missedWinners({ trades, days: 30, now }),
  };
}
