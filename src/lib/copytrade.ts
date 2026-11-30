// Copy-trade paper test: pure rules (who to follow, costs, when to close, results). No money moves.
// Design: docs/superpowers/2026-11-28-copytrade-design.md

/** Slippage plus fees, charged on the way in and on the way out. */
export const COST = 0.03;
export const STAKE_EUR = 10;
export const TEST_DAYS = 21;

export type StrategyId = "top10" | "top50" | "steady" | "steady_safe" | "smart";

export interface Strategy {
  id: StrategyId;
  label: string;
  minLiquidityUsd: number;
  /** Close after this many minutes even when the trader has not sold. */
  maxHoldMin: number | null;
}

export const STRATEGIES: Strategy[] = [
  { id: "top10", label: "Top 10 van de maand", minLiquidityUsd: 0, maxHoldMin: null },
  { id: "top50", label: "Top 50 van de maand", minLiquidityUsd: 0, maxHoldMin: null },
  { id: "steady", label: "Stabiele winnaars", minLiquidityUsd: 0, maxHoldMin: null },
  { id: "steady_safe", label: "Stabiel + grote coins, max 4 uur", minLiquidityUsd: 250_000, maxHoldMin: 4 * 60 },
  { id: "smart", label: "Slimme formule: 2+ goede traders, veilige coin", minLiquidityUsd: 100_000, maxHoldMin: 48 * 60 },
];

const MAX_DAYS = 7;

export interface BoardRow {
  window: "30d" | "7d";
  rank: number;
  userId: string;
  handle: string;
  pnlUsd: number;
  trades: number;
}

/** Which traders each strategy follows, from one day's leaderboards. */
export function followedBy(board: BoardRow[]): Record<StrategyId, string[]> {
  const month = board.filter((r) => r.window === "30d").sort((a, b) => a.rank - b.rank);
  const weekWinners = new Set(board.filter((r) => r.window === "7d" && r.pnlUsd > 0).map((r) => r.userId));
  const steady = month
    .filter((r) => r.pnlUsd > 0 && weekWinners.has(r.userId))
    .sort((a, b) => b.pnlUsd - a.pnlUsd)
    .slice(0, 40)
    .map((r) => r.userId);
  // Good traders for the smart formula: profit on both boards and enough trades to not be one lucky shot.
  const smart = month.filter((r) => r.pnlUsd > 0 && r.trades >= 20 && weekWinners.has(r.userId)).map((r) => r.userId);
  return { top10: month.slice(0, 10).map((r) => r.userId), top50: month.slice(0, 50).map((r) => r.userId), steady, steady_safe: steady, smart };
}

export const buyPrice = (price: number) => price * (1 + COST);
export const sellPrice = (price: number) => price * (1 - COST);

/** Profit in EUR of a position closed (or marked) at `exit` (already after costs). */
export const pnlEur = (p: { stakeEur: number; entryPrice: number }, exit: number) => p.stakeEur * (exit / p.entryPrice - 1);

/** Why a position must close now even though the trader has not sold, or null. */
export function timeExit(strategy: StrategyId, openedAt: Date, now: Date): string | null {
  const ageMin = (now.getTime() - openedAt.getTime()) / 60_000;
  const max = STRATEGIES.find((s) => s.id === strategy)?.maxHoldMin;
  if (max && ageMin >= max) return `na ${max / 60} uur`;
  if (ageMin >= MAX_DAYS * 24 * 60) return `max ${MAX_DAYS} dagen`;
  return null;
}

const DEX: Record<string, string> = { solana: "solana", eth: "ethereum", ethereum: "ethereum", base: "base", bsc: "bsc", monad: "monad" };
/** DexScreener's chain id for a FOMO chain name, or null when it cannot be priced. */
export const dexChain = (chain: string) => DEX[chain.toLowerCase()] ?? null;

export interface PaperPosition {
  strategy: string;
  handle: string;
  token: string;
  stakeEur: number;
  entryPrice: number;
  openedAt: Date;
  lastPrice: number | null;
  exitPrice: number | null;
  closedAt: Date | null;
  exitReason: string | null;
}

export interface StrategySummary {
  openedToday: number;
  closedToday: number;
  open: number;
  todayEur: number;
  realizedEur: number;
  unrealizedEur: number;
  winRate: number | null;
  best: (PaperPosition & { eur: number }) | null;
  worst: (PaperPosition & { eur: number }) | null;
}

const sameDay = (a: Date, b: Date) => a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10);

export function summarize(all: PaperPosition[], strategy: string, now: Date): StrategySummary {
  const mine = all.filter((p) => p.strategy === strategy);
  const closed = mine.filter((p) => p.closedAt && p.exitPrice != null).map((p) => ({ ...p, eur: pnlEur(p, p.exitPrice!) }));
  const open = mine.filter((p) => !p.closedAt);
  const sorted = [...closed].sort((a, b) => b.eur - a.eur);
  return {
    openedToday: mine.filter((p) => sameDay(p.openedAt, now)).length,
    closedToday: closed.filter((p) => sameDay(p.closedAt!, now)).length,
    open: open.length,
    todayEur: closed.filter((p) => sameDay(p.closedAt!, now)).reduce((s, p) => s + p.eur, 0),
    realizedEur: closed.reduce((s, p) => s + p.eur, 0),
    unrealizedEur: open.reduce((s, p) => s + (p.lastPrice != null ? pnlEur(p, sellPrice(p.lastPrice)) : 0), 0),
    winRate: closed.length ? closed.filter((p) => p.eur > 0).length / closed.length : null,
    best: sorted[0] ?? null,
    worst: sorted.length > 1 ? sorted[sorted.length - 1] : null,
  };
}

export interface FeedAlert {
  userId: string;
  handle: string;
  side: string;
  token: string;
  tokenAddress: string;
  chain: string;
  priceUsd: number | null;
  receivedAt: Date;
}
export interface WhatIfTrade { handle: string; token: string; tokenAddress: string; chain: string; entryPrice: number; openedAt: Date; eur?: number }

/**
 * "What if we had copied every trade in the feed": €10 per first buy of a coin by a trader, sold at that trader's
 * next sell of the coin, with the same costs as the paper strategies. Buys without a price are skipped.
 */
export function whatIfAll(alerts: FeedAlert[]) {
  const open = new Map<string, WhatIfTrade>();
  const closed: (WhatIfTrade & { eur: number; closedAt: Date })[] = [];
  let opened = 0;
  for (const a of [...alerts].sort((x, y) => x.receivedAt.getTime() - y.receivedAt.getTime())) {
    if (a.priceUsd == null || !(a.priceUsd > 0)) continue;
    const key = `${a.userId}|${a.tokenAddress.toLowerCase()}`;
    if (a.side === "buy" && !open.has(key)) {
      open.set(key, { handle: a.handle, token: a.token, tokenAddress: a.tokenAddress, chain: a.chain, entryPrice: buyPrice(a.priceUsd), openedAt: a.receivedAt });
      opened++;
    } else if (a.side === "sell" && open.has(key)) {
      const p = open.get(key)!;
      open.delete(key);
      closed.push({ ...p, closedAt: a.receivedAt, eur: pnlEur({ stakeEur: STAKE_EUR, entryPrice: p.entryPrice }, sellPrice(a.priceUsd)) });
    }
  }
  return {
    opened,
    closed,
    open: [...open.values()],
    realizedEur: closed.reduce((s, c) => s + c.eur, 0),
    winRate: closed.length ? closed.filter((c) => c.eur > 0).length / closed.length : null,
  };
}

export const SMART = { windowHours: 6, minTraders: 2, minAgeHours: 24, minLiquidityUsd: 100_000, maxRunUp: 0.3, takeProfit: 0.4, stopLoss: -0.2 };

/** The smart formula's buy decision for one coin, from the recent buys of that coin in the feed. */
export function smartSignal(o: {
  good: string[];
  buys: { userId: string; priceUsd: number | null; receivedAt: Date }[];
  now: Date;
  priceUsd: number;
  liquidityUsd: number;
  ageHours: number | null;
}): { ok: boolean; confluence: number; reason: string } {
  const good = new Set(o.good);
  const recent = o.buys.filter((b) => good.has(b.userId) && o.now.getTime() - b.receivedAt.getTime() <= SMART.windowHours * 3600_000);
  const traders = new Set(recent.map((b) => b.userId)).size;
  const no = (reason: string) => ({ ok: false, confluence: traders, reason });
  if (traders < SMART.minTraders) return no(`${traders} goede trader(s) binnen ${SMART.windowHours} uur`);
  if (o.ageHours != null && o.ageHours < SMART.minAgeHours) return no("coin is jonger dan een dag");
  if (o.liquidityUsd < SMART.minLiquidityUsd) return no("te weinig liquiditeit");
  const first = recent.filter((b) => b.priceUsd != null).sort((a, b) => a.receivedAt.getTime() - b.receivedAt.getTime())[0];
  if (first?.priceUsd && o.priceUsd / first.priceUsd - 1 > SMART.maxRunUp) {
    return no(`al +${Math.round((o.priceUsd / first.priceUsd - 1) * 100)}% gestegen sinds de eerste goede koper`);
  }
  return { ok: true, confluence: traders, reason: `${traders} goede traders binnen ${SMART.windowHours} uur` };
}

/** Take-profit or stop-loss for strategies that use them, on the market price against the price paid before costs. */
export function priceExit(strategy: string, entryPrice: number, price: number): string | null {
  if (strategy !== "smart") return null;
  const change = price / (entryPrice / (1 + COST)) - 1;
  if (change >= SMART.takeProfit - 1e-9) return `winst genomen (+${SMART.takeProfit * 100}%)`;
  if (change <= SMART.stopLoss + 1e-9) return `stop-loss (${SMART.stopLoss * 100}%)`;
  return null;
}

/**
 * The go-live rule, fixed in advance (29 Nov) so day 21 is not decided on luck: at least 100 closed trades,
 * still a profit when costs are 5% each way instead of 3%, and a better return than holding SOL.
 */
export const DECISION = { minClosed: 100, stressCost: 0.05 };
export function decide(closed: { stakeEur: number; entryPrice: number; exitPrice: number | null }[], solPct: number | null) {
  const done = closed.filter((p) => p.exitPrice != null);
  const raw = done.map((p) => ({ stake: p.stakeEur, buy: p.entryPrice / (1 + COST), sell: p.exitPrice! / (1 - COST) }));
  const pnl5 = raw.reduce((s, r) => s + r.stake * ((r.sell * (1 - DECISION.stressCost)) / (r.buy * (1 + DECISION.stressCost)) - 1), 0);
  const pnl3 = done.reduce((s, p) => s + pnlEur(p, p.exitPrice!), 0);
  const pct = done.length ? pnl3 / done.reduce((s, p) => s + p.stakeEur, 0) : 0;
  const reasons: string[] = [];
  if (solPct != null && pct <= solPct) reasons.push(`niet beter dan SOL vasthouden (${(pct * 100).toFixed(1)}% tegen ${(solPct * 100).toFixed(1)}%)`);
  if (done.length < DECISION.minClosed) reasons.push(`pas ${done.length} van ${DECISION.minClosed} trades gesloten`);
  if (pnl5 <= 0) reasons.push("verlies als de kosten 5% zijn");
  return { pass: reasons.length === 0, closed: done.length, pnl5, pct, reasons };
}

/**
 * Live trading with real money (Jarne, 29 Nov: "€10 for a day, to see how it works"). Hard limits that the code
 * always checks before a buy: small stakes, few open trades, a daily loss stop and a floor under the wallet.
 */
export const LIVE = { stakeEur: 2, maxOpen: 4, dayLossEur: 4, floorEur: 5, slippageBps: 300, stakeShare: 0.2, dayLossShare: 0.35, maxStakeEur: 50 };

const cents = (n: number) => Math.round(n * 100) / 100;
/** Stake grows with the wallet (Jarne, 29 Nov: "if it works I put €100 on it"): 20% of it, at least €2, at most €50. */
export const liveStake = (walletEur: number) => cents(Math.min(LIVE.maxStakeEur, Math.max(LIVE.stakeEur, walletEur * LIVE.stakeShare)));
/** Stop for the day after losing 35% of what the wallet held, never less than the original €4. */
export const dayLossLimit = (walletEur: number) => cents(Math.max(LIVE.dayLossEur, walletEur * LIVE.dayLossShare));

/** Why a live buy may not happen now, or null when it may. */
export function liveGate(s: { on: boolean; chain: string; open: number; dayLossEur: number; equityEur: number; dayLimitEur?: number; stakeEur?: number }): string | null {
  const limit = s.dayLimitEur ?? LIVE.dayLossEur;
  const stake = s.stakeEur ?? LIVE.stakeEur;
  if (!s.on) return "live staat uit";
  if (s.chain !== "solana") return "alleen Solana";
  if (s.open >= LIVE.maxOpen) return `al ${LIVE.maxOpen} open trades`;
  if (s.dayLossEur >= limit) return `daglimiet van €${limit} verlies bereikt`;
  if (s.equityEur < LIVE.floorEur + stake) return `wallet onder €${cents(LIVE.floorEur + stake)} (minimum €${LIVE.floorEur} plus deze trade)`;
  return null;
}
