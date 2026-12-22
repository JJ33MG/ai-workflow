// Copy-trade paper test: pure rules (who to follow, costs, when to close, results). No money moves.
// Design: docs/superpowers/2026-11-28-copytrade-design.md

/** Slippage plus fees, charged on the way in and on the way out. */
export const COST = 0.03;
export const STAKE_EUR = 10;
export const TEST_DAYS = 21;

export type StrategyId = "top10" | "top50" | "steady" | "steady_safe" | "smart" | "smart_solo" | "wallets" | "hl" | "patterns" | "brain";

export interface Strategy {
  id: StrategyId;
  label: string;
  minLiquidityUsd: number;
  /** Close after this many minutes even when the trader has not sold. */
  maxHoldMin: number | null;
}

/**
 * Jarne, 12 Dec: after two weeks the memecoin copy strategies lost after costs (18% winners). They open no new paper
 * trades; open ones still close with the trader and their history stays visible. The list is the setting
 * `copytrade.stopped` when it exists (so one can be resumed without a deploy), else this default.
 */
export const DEFAULT_STOPPED: StrategyId[] = ["top10", "top50", "steady", "steady_safe", "smart", "smart_solo", "wallets"];
export const STOP_REASON = "gestopt op 12 dec: memecoins blind kopiëren verloor op papier na kosten (18% winnaars); opent niets nieuws, de geschiedenis blijft zichtbaar";

export const STRATEGIES: Strategy[] = [
  { id: "top10", label: "Top 10 van de maand", minLiquidityUsd: 0, maxHoldMin: null },
  { id: "top50", label: "Top 50 van de maand", minLiquidityUsd: 0, maxHoldMin: null },
  { id: "steady", label: "Stabiele winnaars", minLiquidityUsd: 0, maxHoldMin: null },
  { id: "steady_safe", label: "Stabiel + grote coins, max 4 uur", minLiquidityUsd: 250_000, maxHoldMin: 4 * 60 },
  { id: "smart", label: "Slimme formule: 2+ goede traders, veilige coin", minLiquidityUsd: 100_000, maxHoldMin: 48 * 60 },
  // 30 Nov: more and better sources.
  { id: "smart_solo", label: "Eén zeer goede trader, veilige coin", minLiquidityUsd: 100_000, maxHoldMin: 48 * 60 },
  { id: "wallets", label: "Goede wallets op de blockchain (Kolscan en FOMO)", minLiquidityUsd: 0, maxHoldMin: null },
  { id: "hl", label: "Hyperliquid: consistente winnaars, zonder hefboom", minLiquidityUsd: 0, maxHoldMin: null },
  // 30 Nov: only trades in a pattern that won in the past and also on the newest trades. Real money follows only this.
  { id: "patterns", label: "Alleen bevestigde winstpatronen", minLiquidityUsd: 0, maxHoldMin: null },
  // 12 Dec: the learning trader's own decisions only (score 60+ from its model and the lessons that hold).
  { id: "brain", label: "Eigen oordeel van de lerende trader", minLiquidityUsd: 0, maxHoldMin: null },
];

const MAX_DAYS = 7;

export interface BoardRow {
  window: "30d" | "7d";
  rank: number;
  userId: string;
  handle: string;
  pnlUsd: number;
  trades: number;
  /** The trader's own wallets, as FOMO shows them (30 Nov). */
  solWallet?: string | null;
  evmWallet?: string | null;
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
  // The other strategies follow wallets and Hyperliquid traders chosen by their own record (filled in by the agent).
  return { top10: month.slice(0, 10).map((r) => r.userId), top50: month.slice(0, 50).map((r) => r.userId), steady, steady_safe: steady, smart, smart_solo: [], wallets: [], hl: [], patterns: [], brain: [] };
}

export const buyPrice = (price: number) => price * (1 + COST);
export const sellPrice = (price: number) => price * (1 - COST);

/** Profit in EUR of a position closed (or marked) at `exit` (already after costs). */
export const pnlEur = (p: { stakeEur: number; entryPrice: number; side?: string | null }, exit: number) =>
  p.side === "short" ? p.stakeEur * (1 - exit / p.entryPrice) : p.stakeEur * (exit / p.entryPrice - 1);

/** Hyperliquid costs us little: about 0.05% fee and spread each way. */
export const HL_COST = 0.001;
/** Entry and exit prices after costs: Hyperliquid has its own small costs and can short; on-chain coins pay COST. */
export const entryAt = (p: { chain?: string; side?: string | null }, price: number) =>
  p.chain === "hyperliquid" ? (p.side === "short" ? price * (1 - HL_COST) : price * (1 + HL_COST)) : buyPrice(price);
export const exitAt = (p: { chain?: string; side?: string | null }, price: number) =>
  p.chain === "hyperliquid" ? (p.side === "short" ? price * (1 + HL_COST) : price * (1 - HL_COST)) : sellPrice(price);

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
  chain?: string;
  side?: string | null;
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
    unrealizedEur: open.reduce((s, p) => s + (p.lastPrice != null ? pnlEur(p, exitAt(p, p.lastPrice)) : 0), 0),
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
/** (22 Dec) A what-if trade that returns more than this multiple is a mispriced memecoin, not a result: left out and named. */
export const MAX_WHATIF_X = 100;

/** One what-if trade's result at a market price, with the venue's own costs (Hyperliquid ~0.1%, on-chain COST); null above MAX_WHATIF_X. */
export function whatIfValue(p: { chain?: string; entryPrice: number; side?: string | null }, price: number): number | null {
  const exit = exitAt(p, price);
  if (!(p.entryPrice > 0) || exit / p.entryPrice > MAX_WHATIF_X) return null;
  return pnlEur({ stakeEur: STAKE_EUR, entryPrice: p.entryPrice, side: p.side }, exit);
}

export function whatIfAll(alerts: FeedAlert[]) {
  const open = new Map<string, WhatIfTrade>();
  const closed: (WhatIfTrade & { eur: number; closedAt: Date })[] = [];
  const outliers: (WhatIfTrade & { exitPrice: number })[] = [];
  let opened = 0;
  for (const a of [...alerts].sort((x, y) => x.receivedAt.getTime() - y.receivedAt.getTime())) {
    if (a.priceUsd == null || !(a.priceUsd > 0)) continue;
    const key = `${a.userId}|${a.tokenAddress.toLowerCase()}`;
    if (a.side === "buy" && !open.has(key)) {
      open.set(key, { handle: a.handle, token: a.token, tokenAddress: a.tokenAddress, chain: a.chain, entryPrice: entryAt(a, a.priceUsd), openedAt: a.receivedAt });
      opened++;
    } else if (a.side === "sell" && open.has(key)) {
      const p = open.get(key)!;
      open.delete(key);
      const eur = whatIfValue(p, a.priceUsd);
      if (eur == null) outliers.push({ ...p, exitPrice: a.priceUsd });
      else closed.push({ ...p, closedAt: a.receivedAt, eur });
    }
  }
  return {
    opened,
    closed,
    open: [...open.values()],
    outliers,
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
  if (strategy !== "smart" && strategy !== "smart_solo") return null;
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
export function decide(closed: { stakeEur: number; entryPrice: number; exitPrice: number | null; side?: string | null }[], solPct: number | null) {
  const done = closed.filter((p) => p.exitPrice != null);
  // Stress test: 2% more cost each way than paid (3% → 5% on-chain), also for shorts and Hyperliquid.
  const extra = DECISION.stressCost - COST;
  const pnl5 = done.reduce((s, p) => s + p.stakeEur * ((1 + pnlEur(p, p.exitPrice!) / p.stakeEur) * (1 - extra) / (1 + extra) - 1), 0);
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
export const LIVE = { stakeEur: 2, maxOpen: 4, dayLossEur: 4, floorEur: 5, slippageBps: 300, stakeShare: 0.2, dayLossShare: 0.18, maxStakeEur: 50 };

const cents = (n: number) => Math.round(n * 100) / 100;
/**
 * Stake grows with the wallet (Jarne, 29 Nov: "if it works I put €100 on it"; 30 Nov: smaller share above €50):
 * 20% of the first €50 and 10% of the rest, at least €2, at most €50.
 */
export const LIVE_STEP = { upToEur: 50, shareAbove: 0.1 };
export const liveStake = (walletEur: number) =>
  cents(Math.min(LIVE.maxStakeEur, Math.max(LIVE.stakeEur, Math.min(walletEur, LIVE_STEP.upToEur) * LIVE.stakeShare + Math.max(0, walletEur - LIVE_STEP.upToEur) * LIVE_STEP.shareAbove)));
/** Stop for the day after losing 18% of what the wallet held at the day's start (Jarne, 30 Nov), never less than €4. */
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
