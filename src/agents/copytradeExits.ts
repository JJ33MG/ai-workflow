// Jarne, 1 Dec: when to sell. Every morning the agent replays the Hyperliquid backtest trades under each way of
// selling (on hourly candles, free from Hyperliquid's public API), overall and for the trades that fall in its
// winning patterns, and stores the way the patterns strategy uses. Following the trader stays the default until
// another way beats it in the older and the newest trades.
import { getSetting, setSetting } from "../db.js";
import { fetchHlCandles } from "../integrations/hyperliquid.js";
import { HL_COST } from "../lib/copytrade.js";
import { matchRules } from "../lib/copytradePatterns.js";
import { copyReturn } from "../lib/copytradeSources.js";
import { EXIT_IDS, type ExitId, type ExitRow, type ExitStat, chooseExit, simulateExit } from "../lib/exitSim.js";
import type { Candle } from "../lib/marketContext.js";
import type { BacktestTrade } from "./copytradeSources.js";
import { buildSamples, storedPatterns } from "./copytradePatterns.js";
import { mainCoin, politely } from "./copytradeContext.js";

const KEY = "copytrade.exits";
const MAX_COINS = 30;

export interface ExitStudy {
  at: string;
  /** The way the patterns strategy sells now. */
  plan: ExitId;
  basis: "patronen" | "alle";
  overall: { plan: ExitId; stats: Record<ExitId, ExitStat> };
  rules: { plan: ExitId; stats: Record<ExitId, ExitStat> } | null;
}

export async function exitPlan(): Promise<ExitStudy | null> {
  return getSetting<ExitStudy>(KEY);
}

export async function runExitStudy(deps: { fetchImpl?: typeof fetch; now?: Date; samples?: Awaited<ReturnType<typeof buildSamples>>; pauseMs?: number } = {}) {
  const now = deps.now ?? new Date();
  const bt = ((await getSetting<{ trades: BacktestTrade[] }>("copytrade.backtest"))?.trades ?? [])
    .filter((t) => t.source === "hyperliquid" && t.coin && t.side && t.entry && t.exit);
  const count = new Map<string, number>();
  for (const t of bt) count.set(t.coin!, (count.get(t.coin!) ?? 0) + 1);
  const coins = [...count.entries()].filter(([c]) => mainCoin(c)).sort((a, b) => b[1] - a[1]).slice(0, MAX_COINS).map(([c]) => c);
  const candles = new Map<string, Candle[]>();
  const errors: string[] = [];
  for (const coin of coins) {
    const mine = bt.filter((t) => t.coin === coin);
    const start = new Date(Math.min(...mine.map((t) => Date.parse(t.openedAt))) - 3600_000);
    const end = new Date(Math.min(now.getTime(), Math.max(...mine.map((t) => Date.parse(t.closedAt))) + 96 * 3600_000));
    try {
      candles.set(coin, await politely(() => fetchHlCandles(coin, start, end, "1h", deps.fetchImpl)));
      if (deps.pauseMs) await new Promise((r) => setTimeout(r, deps.pauseMs));
    } catch (e) {
      errors.push(`${coin}: ${(e as Error).message.slice(0, 80)}`);
    }
  }
  const rowOf = (t: BacktestTrade): ExitRow | null => {
    const c = candles.get(t.coin!);
    if (!c) return null;
    const past = { side: t.side!, entry: t.entry!, exit: t.exit!, openedAt: new Date(t.openedAt), closedAt: new Date(t.closedAt) };
    return Object.fromEntries(EXIT_IDS.map((id) => {
      const raw = simulateExit(id, past, c);
      return [id, raw == null ? null : copyReturn(raw, HL_COST)];
    })) as ExitRow;
  };
  const used = bt.filter((t) => candles.has(t.coin!)).sort((a, b) => a.openedAt.localeCompare(b.openedAt));
  const rows = used.map(rowOf).filter((r): r is ExitRow => r != null);
  const overall = chooseExit(rows);
  // The trades in the current winning patterns: the ones the patterns strategy would actually have bought.
  const rules = (await storedPatterns())?.report.rules;
  let ruleStudy: ExitStudy["rules"] = null;
  if (rules?.take.length) {
    const s = deps.samples ?? (await buildSamples());
    const key = (trader: string, at: number) => `${trader}|${at}`;
    const taken = new Set(s.samples.filter((x) => matchRules(x.f, rules).take).map((x) => key(x.trader, x.openedAt.getTime())));
    const sub = used.filter((t) => taken.has(key(t.trader, Date.parse(t.openedAt)))).map(rowOf).filter((r): r is ExitRow => r != null);
    if (sub.length) ruleStudy = chooseExit(sub);
  }
  const useRules = ruleStudy != null && ruleStudy.stats.follow.n >= 40;
  const study: ExitStudy = { at: now.toISOString(), plan: useRules ? ruleStudy!.plan : overall.plan, basis: useRules ? "patronen" : "alle", overall, rules: ruleStudy };
  await setSetting(KEY, study);
  return { trades: rows.length, coins: candles.size, plan: study.plan, basis: study.basis, errors };
}
