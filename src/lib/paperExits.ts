// Better exits for the paper portfolio (Jarne, 12 Dec, idea 5): ways of selling tested on the learning trader's own
// journal, on hourly candles from after each entry only, after costs: selling with the trader, a take-profit ladder
// (half at +100%, the rest with the trader), the ladder with a trailing stop, a trailing stop alone and a time stop.
// Per source the way that did best on the older two thirds is used, but only when it also beat selling with the trader
// on the newest third it was not chosen on (out-of-sample); otherwise selling with the trader stays. Pure: no network.
import type { Candle } from "./marketContext.js";

export type PaperRuleId = "follow" | "ladder" | "ladder_trail" | "trail" | "time24";
export const PAPER_RULES: PaperRuleId[] = ["follow", "ladder", "ladder_trail", "trail", "time24"];

export interface RuleParams {
  tp: number; trail: number; hours: number;
  /** Stop-loss below the entry (0.3 = sell everything at −30%); 0 or missing = none (levers, 14 Dec) */
  sl?: number;
  /** Longest hold in hours (default 7 days) */
  maxHoldH?: number;
}
/** Memecoins move in tens of percent, Hyperliquid coins in single digits: each gets its own scale. */
export const RULE_PARAMS: Record<"chain" | "hl", RuleParams> = {
  chain: { tp: 1.0, trail: 0.3, hours: 24 },
  hl: { tp: 0.1, trail: 0.03, hours: 24 },
};
export const paramsFor = (chain: string) => RULE_PARAMS[chain === "hyperliquid" ? "hl" : "chain"];
export const MAX_HOLD_H = 7 * 24;

const pctLabel = (x: number) => `${Math.round(x * 100)}%`;
export function ruleLabel(id: PaperRuleId, p: RuleParams = RULE_PARAMS.chain): string {
  return {
    follow: "verkopen wanneer de trader verkoopt",
    ladder: `de helft verkopen op +${pctLabel(p.tp)}, de rest met de trader`,
    ladder_trail: `de helft op +${pctLabel(p.tp)}, alles met een meeschuivende stop ${pctLabel(p.trail)} onder de top`,
    trail: `meeschuivende stop ${pctLabel(p.trail)} onder de hoogste koers`,
    time24: `na ${p.hours} uur verkopen (eerder als de trader verkoopt)`,
  }[id];
}

const H = 3600_000;
const move = (side: string, entry: number, px: number) => (side === "short" ? 1 - px / entry : px / entry - 1);
/** The return after costs of one part bought at `entry` and sold at `px`, with `cost` paid each way. */
export function netReturn(side: string, entry: number, px: number, cost: number) {
  return side === "short" ? 1 - (px * (1 + cost)) / (entry * (1 - cost)) : (px * (1 - cost)) / (entry * (1 + cost)) - 1;
}

export interface PaperExitState { side: string; entry: number; openedAt: Date; best?: number | null; soldShare?: number }
export type ExitStep = { action: "none" | "half" | "close"; reason: string; best: number };

/**
 * The chosen way of selling, applied to an open paper position at market price `px` now. "half" sells half of the
 * original stake (once), "close" sells what is left. The trader's sell is the fallback of every way that uses it.
 */
export function planPaperExit(rule: PaperRuleId, p: RuleParams, s: PaperExitState, px: number, now: Date, traderClosed: boolean): ExitStep {
  const long = s.side !== "short";
  const prev = s.best ?? s.entry;
  const best = long ? Math.max(prev, px) : Math.min(prev, px);
  const age = (now.getTime() - s.openedAt.getTime()) / H;
  const r = move(s.side, s.entry, px);
  const sold = (s.soldShare ?? 0) > 0;
  const out = (action: ExitStep["action"], reason: string): ExitStep => ({ action, reason, best });
  const maxHold = p.maxHoldH ?? MAX_HOLD_H;
  if (age >= maxHold) return out("close", maxHold === MAX_HOLD_H ? "max 7 dagen" : `max ${maxHold % 24 ? `${maxHold} uur` : `${maxHold / 24} dag${maxHold === 24 ? "" : "en"}`}`);
  if (p.sl && r <= -p.sl) return out("close", `stop-loss (−${pctLabel(p.sl)})`);
  const trailHit = () => (long ? px <= prev * (1 - p.trail) : px >= prev * (1 + p.trail));
  if ((rule === "trail" || rule === "ladder_trail") && trailHit()) return out("close", `meeschuivende stop (${pctLabel(p.trail)} onder de top)`);
  if ((rule === "ladder" || rule === "ladder_trail") && !sold && r >= p.tp) return out("half", `de helft verkocht op +${pctLabel(p.tp)}`);
  if ((rule === "follow" || rule === "ladder" || rule === "time24") && traderClosed) return out("close", "trader verkocht");
  if (rule === "time24" && age >= p.hours) return out("close", `${p.hours} uur verstreken`);
  return out("none", "");
}

export interface StudyTrade {
  side: string;
  /** The market price at entry (before costs) */
  entry: number;
  openedAt: Date;
  /** When the trader sold (or the journal closed it) and at what market price */
  traderAt: Date;
  traderPx: number;
}

/**
 * One past trade under one way of selling: the return after costs (paying `cost` each way), on hourly candles from the
 * entry on. Within an hour the order of high and low is unknown, so a stop counts before a take-profit. Null without
 * candles after the entry.
 */
export function simulatePaperExit(rule: PaperRuleId, p: RuleParams, t: StudyTrade, candles: Candle[], cost: number): number | null {
  return simulatePaperExitAt(rule, p, t, candles, cost)?.ret ?? null;
}

/** The same, with the moment the last part was sold (ms): the trader's sell time, or the end of the candle of the stop. */
export function simulatePaperExitAt(rule: PaperRuleId, p: RuleParams, t: StudyTrade, candles: Candle[], cost: number): { ret: number; at: number } | null {
  const open = t.openedAt.getTime();
  const end = open + (p.maxHoldH ?? MAX_HOLD_H) * H;
  const after = candles.filter((c) => c.t >= open && c.t < end).sort((a, b) => a.t - b.t);
  if (!after.length) return null;
  const long = t.side !== "short";
  const net = (px: number) => netReturn(t.side, t.entry, px, cost);
  const usesTrader = rule === "follow" || rule === "ladder" || rule === "time24";
  let best = t.entry;
  let half: number | null = null;
  const done = (px: number, at: number) => ({ ret: half == null ? net(px) : 0.5 * half + 0.5 * net(px), at });
  for (const c of after) {
    if (usesTrader && t.traderAt.getTime() <= c.t) return done(t.traderPx, t.traderAt.getTime());
    if (rule === "time24" && c.t >= open + p.hours * H) return done(c.o, c.t);
    if (p.sl) {
      const stop = long ? t.entry * (1 - p.sl) : t.entry * (1 + p.sl);
      if (long ? c.l <= stop : c.h >= stop) return done(long ? Math.min(stop, c.o) : Math.max(stop, c.o), c.t + H);
    }
    if (rule === "trail" || rule === "ladder_trail") {
      const stop = long ? best * (1 - p.trail) : best * (1 + p.trail);
      if (long ? c.l <= stop : c.h >= stop) return done(long ? Math.min(stop, c.o) : Math.max(stop, c.o), c.t + H);
    }
    if ((rule === "ladder" || rule === "ladder_trail") && half == null) {
      const target = long ? t.entry * (1 + p.tp) : t.entry * (1 - p.tp);
      if (long ? c.h >= target : c.l <= target) half = net(target);
    }
    best = long ? Math.max(best, c.h) : Math.min(best, c.l);
  }
  // Past the last candle: the trader's sell if it came before the time limit, else the last price.
  if (usesTrader && t.traderAt.getTime() <= end) return done(t.traderPx, t.traderAt.getTime());
  const last = after.at(-1)!;
  return done(last.c, Math.min(end, last.t + H));
}

export type RuleRow = { at: Date } & Record<PaperRuleId, number | null>;
export interface RuleStat { n: number; mean: number; winRate: number; older: number | null; newest: number | null; newestFollow: number | null; drawdown: number }
export interface RuleChoice { plan: PaperRuleId; picked: PaperRuleId; confirmed: boolean; n: number; note: string; stats: Record<PaperRuleId, RuleStat> }

export const MIN_RULE_TRADES = 30;
export const MIN_RULE_NEWEST = 10;
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
function fall(rets: number[]) {
  let run = 0, top = 0, dd = 0;
  for (const r of rets) { run += r; top = Math.max(top, run); dd = Math.max(dd, top - run); }
  return dd;
}

/** Picks a way of selling on the older two thirds and keeps it only when it beats the trader's sell on the newest third. */
export function chooseRule(input: RuleRow[], p: RuleParams = RULE_PARAMS.chain): RuleChoice {
  const rows = [...input].sort((a, b) => a.at.getTime() - b.at.getTime());
  const cut = Math.floor((rows.length * 2) / 3);
  const older = rows.slice(0, cut), newest = rows.slice(cut);
  const vals = (part: RuleRow[], id: PaperRuleId) => part.filter((x) => x[id] != null).map((x) => x[id]!);
  const stats = {} as Record<PaperRuleId, RuleStat>;
  for (const id of PAPER_RULES) {
    const all = vals(rows, id);
    const both = newest.filter((x) => x[id] != null && x.follow != null);
    stats[id] = {
      n: all.length, mean: mean(all), winRate: all.length ? all.filter((v) => v > 0).length / all.length : 0,
      older: vals(older, id).length ? mean(vals(older, id)) : null, newest: both.length ? mean(both.map((x) => x[id]!)) : null,
      newestFollow: both.length ? mean(both.map((x) => x.follow!)) : null, drawdown: fall(all),
    };
  }
  const usable = PAPER_RULES.filter((id) => stats[id].n >= MIN_RULE_TRADES && vals(older, id).length >= MIN_RULE_NEWEST && (stats[id].newest != null) && newest.filter((x) => x[id] != null && x.follow != null).length >= MIN_RULE_NEWEST);
  if (!usable.length) {
    return { plan: "follow", picked: "follow", confirmed: false, n: rows.length, stats, note: `te weinig trades met koersdata (${rows.length}; minstens ${MIN_RULE_TRADES}, waarvan ${MIN_RULE_NEWEST} in het nieuwste derde): verkopen met de trader` };
  }
  const picked = usable.reduce((a, b) => ((stats[b].older ?? -Infinity) > (stats[a].older ?? -Infinity) ? b : a));
  if (picked === "follow") return { plan: "follow", picked, confirmed: true, n: rows.length, stats, note: "met de trader verkopen deed het best op de oudere trades" };
  const s = stats[picked];
  const confirmed = s.newest! > s.newestFollow!;
  return {
    plan: confirmed ? picked : "follow", picked, confirmed, n: rows.length, stats,
    note: confirmed
      ? `"${ruleLabel(picked, p)}" was het best op de oudere trades en ook beter dan met de trader verkopen op de nieuwste trades`
      : `"${ruleLabel(picked, p)}" was het best op de oudere trades, maar niet beter op de nieuwste: verkopen met de trader blijft`,
  };
}
