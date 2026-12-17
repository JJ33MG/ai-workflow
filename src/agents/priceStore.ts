// The database side of the price series per coin (src/lib/priceSeries.ts, 17 Dec): load, save and prune the hourly
// candles of the coins in the journal, and cut a journal trade's price path from them. Used by the morning exit study
// (src/agents/paperExitStudy.ts) and the nightly lever experiment (src/agents/learnerLevers.ts). Paper only.
import type { Prisma } from "@prisma/client";
import { db } from "../db.js";
import { COST, HL_COST } from "../lib/copytrade.js";
import type { Candle } from "../lib/marketContext.js";
import { type Series, type StoredPath, sourceOf, tradePath } from "../lib/priceSeries.js";

const DAY = 86_400_000;
const INTERVAL = "1h";
/** Kept: the study's 45 days, the 7 days a path runs after an entry, and a day of margin. */
export const KEEP_DAYS = 45 + 8;

/** "chain|symbol", the key of a coin in the study and the store. */
export const coinKey = (chain: string, symbol: string) => `${chain}|${symbol}`;
const split = (key: string) => [key.slice(0, key.indexOf("|")), key.slice(key.indexOf("|") + 1)] as const;

const PLACEHOLDER = new Set(["solana", "evm", "hyperliquid", "groot", "ander", "?", ""]);
/** The chain of a journal trade ("hyperliquid", "solana", "base", ...) or null when unknown. */
export const chainOf = (e: { market: string | null; info?: unknown }) =>
  e.market === "hyperliquid" ? "hyperliquid" : e.market === "solana" ? "solana" : ((e.info ?? {}) as { chain?: string }).chain ?? null;
/** A journal trade on a real coin of a known chain (not a placeholder symbol). */
export const realCoin = (e: { symbol: string; market: string | null; info?: unknown }) => !PLACEHOLDER.has(e.symbol) && !!chainOf(e);

type Row = { chain: string; symbol: string; fromAt: Date; toAt: Date; candles: Prisma.JsonValue };
const toSeries = (r: Row): Series => ({
  from: r.fromAt.getTime(), to: r.toAt.getTime(),
  candles: (r.candles as number[][]).map(([t, o, h, l, c]) => ({ t, o, h, l, c })),
});

/** The stored series of these coins ("chain|symbol"), or of all coins. */
export async function loadSeries(keys?: string[]): Promise<Map<string, Series>> {
  const select = { chain: true, symbol: true, fromAt: true, toAt: true, candles: true } as const;
  const rows: Row[] = [];
  if (!keys) rows.push(...(await db.priceSeries.findMany({ where: { interval: INTERVAL }, select })));
  // In pieces: a morning can have hundreds of coins.
  else for (let i = 0; i < keys.length; i += 200) {
    const OR = keys.slice(i, i + 200).map((k) => { const [chain, symbol] = split(k); return { source: sourceOf(chain), chain, symbol, interval: INTERVAL }; });
    rows.push(...(await db.priceSeries.findMany({ where: { OR }, select })));
  }
  return new Map(rows.map((r) => [coinKey(r.chain, r.symbol), toSeries(r)]));
}

export async function saveSeries(key: string, s: Series): Promise<void> {
  const [chain, symbol] = split(key);
  const data = { fromAt: new Date(s.from), toAt: new Date(s.to), count: s.candles.length, candles: s.candles.map((c: Candle) => [c.t, c.o, c.h, c.l, c.c]) };
  await db.priceSeries.upsert({
    where: { source_chain_symbol_interval: { source: sourceOf(chain), chain, symbol, interval: INTERVAL } },
    create: { source: sourceOf(chain), chain, symbol, interval: INTERVAL, ...data },
    update: data,
  });
}

/**
 * Drops candles older than KEEP_DAYS and coins with nothing left. Rows are rewritten only when they had old candles
 * (their `fromAt` is before the cut-off), so a normal morning touches a few rows.
 */
export async function pruneStore(now: Date): Promise<{ coins: number; dropped: number }> {
  const cutoff = new Date(now.getTime() - KEEP_DAYS * DAY);
  const { count: dropped } = await db.priceSeries.deleteMany({ where: { toAt: { lt: cutoff } } });
  const old = await db.priceSeries.findMany({ where: { fromAt: { lt: cutoff } }, select: { chain: true, symbol: true, fromAt: true, toAt: true, candles: true } });
  for (const r of old) {
    const s = toSeries(r);
    await saveSeries(coinKey(r.chain, r.symbol), { from: cutoff.getTime(), to: s.to, candles: s.candles.filter((c) => c.t >= cutoff.getTime()) });
  }
  return { coins: await db.priceSeries.count(), dropped };
}

/** Size of the store: coins, candles and bytes on disk (table, its TOAST and index). */
export async function storeStats(): Promise<{ coins: number; candles: number; bytes: number }> {
  const a = await db.priceSeries.aggregate({ _count: { _all: true }, _sum: { count: true } });
  const b = await db.$queryRaw<{ n: bigint }[]>`select pg_total_relation_size('"PriceSeries"') as n`.catch(() => [{ n: 0n }]);
  return { coins: a._count._all, candles: a._sum.count ?? 0, bytes: Number(b[0]?.n ?? 0) };
}

export interface JournalRow {
  at: Date; closedAt: Date | null; ret: number | null; symbol: string; market: string | null; info?: unknown; side: string; entryPrice: number | null; exitPrice: number | null;
}

/** A closed journal trade's price path from its coin's series, or null (no series, not covered, placeholder coin). */
export function journalPath(e: JournalRow, series: Map<string, Series>, now: Date): StoredPath | null {
  const chain = chainOf(e);
  if (!chain || !realCoin(e) || !e.closedAt || e.ret == null || !Number.isFinite(e.ret)) return null;
  return tradePath(series.get(coinKey(chain, e.symbol)), {
    at: e.at.getTime(), traderAt: e.closedAt.getTime(), side: e.side, ret: e.ret, entryPrice: e.entryPrice, exitPrice: e.exitPrice, cost: chain === "hyperliquid" ? HL_COST : COST,
  }, now.getTime());
}
