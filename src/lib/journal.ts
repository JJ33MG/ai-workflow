// The learning trader's journal (Jarne, 12 Dec): pure helpers. A signal is one priced buy (or Hyperliquid open) by a
// trader, journaled whether anyone followed it or not; its outcome is "copy it and sell when the trader sells" after
// our realistic costs (3% each way on-chain, 0.1% on Hyperliquid). No database, no network.
// Design: docs/superpowers/specs/2026-12-12-learning-trader-design.md
import { entryAt, exitAt } from "./copytrade.js";
import { EXPLAIN_ONLY, type Sample } from "./copytradePatterns.js";

/** A signal nobody sold within this many days is closed at the price of that moment (like the paper strategies). */
export const MAX_OPEN_DAYS = 7;

export type Chain = string;

/** The entry price after costs for a signal at market price `price`. */
export const signalEntry = (chain: Chain, side: string, price: number) => entryAt({ chain, side }, price);

/** The return of a signal closed at market price `exitPx`, after costs both ways (0.1 = +10%). */
export function signalReturn(o: { chain: Chain; side: string; entryPrice: number }, exitPx: number): number {
  const exit = exitAt({ chain: o.chain, side: o.side }, exitPx);
  return o.side === "short" ? 1 - exit / o.entryPrice : exit / o.entryPrice - 1;
}

/** The market as the pattern study names it: hyperliquid, solana or evm. */
export const marketOf = (chain: Chain) => (chain === "hyperliquid" ? "hyperliquid" : chain === "solana" ? "solana" : "evm");

/** The key of a backfilled trade: the same trade imported twice stays one entry. */
export const historyKey = (s: Pick<Sample, "trader" | "openedAt" | "f">) =>
  `hist:${s.trader}|${s.openedAt.toISOString()}|${s.f.market ?? ""}|${s.f.coin ?? ""}|${s.f.side ?? "long"}`;

/** Only string feature values are kept: the journal stores what the pattern study and the model can use. */
export function cleanFeatures(f: Record<string, unknown>): Record<string, string> {
  return Object.fromEntries(Object.entries(f).filter(([, v]) => typeof v === "string" && v !== "")) as Record<string, string>;
}

export interface JournalRow {
  at: Date;
  closedAt: Date | null;
  ret: number | null;
  trader: string | null;
  symbol: string;
  features: unknown;
}

/** Closed journal entries with a result, as samples for the pattern search and the walk-forward tests (oldest first). */
export function toSamples(rows: JournalRow[]): Sample[] {
  return rows
    .filter((r) => r.closedAt && r.ret != null && Number.isFinite(r.ret))
    .map((r) => ({ ret: r.ret!, openedAt: r.at, closedAt: r.closedAt!, trader: r.trader ?? r.symbol, f: cleanFeatures((r.features ?? {}) as Record<string, unknown>) }))
    .sort((a, b) => a.openedAt.getTime() - b.openedAt.getTime());
}

/** The features a rule or the model may use: everything known at entry (the hold time is only known afterwards). */
export const entryFeatures = (f: Record<string, string>) => Object.fromEntries(Object.entries(f).filter(([k]) => !EXPLAIN_ONLY.has(k)));
