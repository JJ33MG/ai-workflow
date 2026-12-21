// Crypto, every day (Jarne, 9 Dec): "update me daily about crypto, so after days and weeks we can compare which coins did
// well". Public Coinbase candles go into the database (about 4 years back on the first run, then a few days each time),
// every coin gets transparent signals and a score, the day's snapshot is kept, and one short Dutch message goes to
// Telegram. Every Sunday the rules are tested on the history (cryptoBacktest). It NEVER trades: only public market data
// and the View-only portfolio read (coinbasePortfolio) are used, and no order endpoint exists anywhere in this code.
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import { coinbasePortfolio } from "../integrations/coinbase.js";
import { type Candle, type MarketDeps, STABLECOINS, dayOfUtc, fetchDailyCandles, fetchProducts, pickUniverse } from "../integrations/coinbaseMarket.js";
import { dayOf } from "../lib/calendar.js";
import { type BacktestReport, BTC, type Series, backtest } from "../lib/cryptoBacktest.js";
import { type Snapshot, backtestLine, digestLine, formatBacktest, formatDaily, watchlist } from "../lib/cryptoReport.js";
import { computeSignals, rank } from "../lib/cryptoSignals.js";
import { toDigest } from "../lib/notify.js";
import { logCryptoAdvice } from "./learnerInvest.js";
import type { TaskContext } from "./types.js";

const UNIVERSE_KEY = "invest.crypto.universe";
const BACKTEST_KEY = "invest.crypto.backtest";
const DAY_MS = 86_400_000;
export const HISTORY_YEARS = 4;

export const loadBacktest = () => getSetting<BacktestReport>(BACKTEST_KEY);

/** Stores candles (insert or overwrite the day: the newest day can still be refined by Coinbase). */
export async function saveCandles(product: string, candles: Candle[]): Promise<number> {
  for (let i = 0; i < candles.length; i += 500) {
    const chunk = candles.slice(i, i + 500);
    await db.$transaction(chunk.map((c) => db.cryptoCandle.upsert({
      where: { product_day: { product, day: c.day } },
      create: { product, ...c },
      update: { open: c.open, high: c.high, low: c.low, close: c.close, volume: c.volume },
    })));
  }
  return candles.length;
}

/** Daily closes per product, oldest first. */
export async function loadSeries(products: string[], sinceDay = "2000-01-01"): Promise<Series> {
  const rows = await db.cryptoCandle.findMany({ where: { product: { in: products }, day: { gte: sinceDay } }, select: { product: true, day: true, close: true }, orderBy: [{ product: "asc" }, { day: "asc" }] });
  const out: Series = new Map(products.map((p) => [p, []]));
  for (const r of rows) out.get(r.product)?.push({ day: r.day, close: r.close });
  for (const [p, rows2] of out) if (!rows2.length) out.delete(p);
  return out;
}

/**
 * Brings every followed coin up to the last closed UTC day. A coin without candles gets ~4 years at once; otherwise the
 * last 3 stored days are fetched again (late corrections) plus the new ones.
 */
export async function updateCandles(products: string[], deps: MarketDeps = {}, now = new Date()): Promise<{ added: number; errors: string[] }> {
  const yesterday = dayOfUtc(now.getTime() - DAY_MS);
  const errors: string[] = [];
  let added = 0;
  for (const p of products) {
    try {
      const last = await db.cryptoCandle.findFirst({ where: { product: p }, orderBy: { day: "desc" }, select: { day: true } });
      const from = last ? dayOfUtc(Date.parse(`${last.day}T00:00:00Z`) - 2 * DAY_MS) : dayOfUtc(now.getTime() - HISTORY_YEARS * 365 * DAY_MS);
      if (from > yesterday) continue;
      added += await saveCandles(p, await fetchDailyCandles(p, from, yesterday, deps));
    } catch (e) {
      errors.push(`${p}: ${(e as Error).message.slice(0, 100)}`);
    }
  }
  return { added, errors };
}

/** The day's signals for every followed coin, best score first (stablecoins left out). */
export function signalsFor(series: Series, baseOf: (p: string) => string = (p) => p.split("-")[0]) {
  const btc = (series.get(BTC) ?? []).map((r) => r.close);
  const btcDay = series.get(BTC)?.at(-1)?.day;
  const list = [...series]
    .filter(([p, rows]) => rows.length && !STABLECOINS.has(baseOf(p)) && (!btcDay || rows[rows.length - 1].day >= dayOfUtc(Date.parse(`${btcDay}T00:00:00Z`) - 7 * DAY_MS)))
    .map(([p, rows]) => computeSignals(p, rows.map((r) => r.close), btc));
  return rank(list).map(({ days: _d, ...s }) => ({ ...s, base: baseOf(s.product) }));
}

export async function loadSnapshots(days = 60): Promise<Snapshot[]> {
  const rows = await db.cryptoSnapshot.findMany({ orderBy: { day: "desc" }, take: days });
  return rows.reverse().map((r) => r.data as unknown as Snapshot);
}

export interface DailyDeps { market?: MarketDeps; portfolio?: () => Promise<{ holdings: { asset: string; amount: number; valueEur: number; costEur: number | null }[]; totalEur: number } | null>; send?: (text: string) => Promise<void>; now?: Date }

const defaultPortfolio = async () => {
  const { keyName, privateKey } = config.coinbase;
  return keyName && privateKey ? coinbasePortfolio(keyName, privateKey) : null;
};

/**
 * The daily job: candles, signals, snapshot, one digest line. With `quiet` (crypto_refresh at 13:18 and 19:18, Jarne
 * 21 Dec: "minstens 2-3 keer per dag"): the same refresh of today's snapshot, without the digest line.
 */
export async function cryptoDaily(_p: Record<string, unknown>, { log, taskId }: TaskContext, deps: DailyDeps = {}) {
  const now = deps.now ?? new Date();
  const errors: string[] = [];
  // 1. Jarne's holdings (read-only key), so his coins are always followed.
  let portfolio: Snapshot["portfolio"] = null;
  let portfolioError: string | undefined;
  try {
    const p = await (deps.portfolio ?? defaultPortfolio)();
    if (p) portfolio = { totalEur: p.totalEur, holdings: p.holdings.map(({ asset, amount, valueEur, costEur }) => ({ asset, amount, valueEur, costEur })) };
  } catch (e) {
    portfolioError = (e as Error).message;
  }
  // 2. Which coins: today's top by euro volume; if the list cannot be read, yesterday's list.
  let universe = (await getSetting<string[]>(UNIVERSE_KEY)) ?? [];
  try {
    const products = await fetchProducts(deps.market);
    const fresh = pickUniverse(products, portfolio?.holdings.map((h) => h.asset) ?? []);
    if (fresh.length) {
      universe = fresh;
      await setSetting(UNIVERSE_KEY, universe);
    }
  } catch (e) {
    errors.push(`productlijst: ${(e as Error).message.slice(0, 100)}`);
  }
  if (!universe.length) universe = ["BTC-EUR", "ETH-EUR"];
  // 3. Candles up to yesterday (UTC), then the signals.
  const up = await updateCandles(universe, deps.market, now);
  errors.push(...up.errors);
  const series = await loadSeries(universe, dayOfUtc(now.getTime() - 400 * DAY_MS));
  const coins = signalsFor(series);
  if (!coins.length) throw new Error(`Geen koersen beschikbaar${errors.length ? `: ${errors.slice(0, 3).join(" · ")}` : ""}`);
  // 4. The snapshot of today (one per Prague day; a second run the same day replaces it).
  const day = dayOf(now);
  const snap: Snapshot = {
    day, candleDay: series.get(BTC)?.at(-1)?.day ?? day, at: now.toISOString(), coins,
    top5: coins.filter((c) => c.score != null).slice(0, 5).map((c) => c.product),
    portfolio, ...(portfolioError ? { portfolioError: portfolioError.slice(0, 200) } : {}),
  };
  await db.cryptoSnapshot.upsert({ where: { day }, create: { day, data: snap as object }, update: { data: snap as object } });
  // The learning trader (12 Dec): every coin's call of the day goes into the journal, to be reviewed after 1 and 4 weeks.
  await logCryptoAdvice(snap, now).catch((e: Error) => errors.push(`dagboek: ${e.message.slice(0, 80)}`));
  const history = await loadSnapshots(60);
  const prev = history.filter((s) => s.day < day).at(-1) ?? null;
  const watch = watchlist(history.filter((s) => s.day <= day));
  // 12 Dec: one line in the morning digest; the full report (formatDaily) is on the dashboard (Beleggen).
  const line = digestLine(snap, prev);
  if (!_p.quiet) await (deps.send ?? ((t: string) => toDigest("beleggen", t, { kind: "crypto_daily", key: "crypto-daily" })))(line).catch((e: Error) => errors.push(`telegram: ${e.message.slice(0, 80)}`));
  await log.info(`Crypto: ${coins.length} munten, ${up.added} dagkoersen bijgewerkt; top 5 ${snap.top5.map((p) => p.split("-")[0]).join(", ") || "–"}; volglijst ${watch.length}${errors.length ? `; problemen: ${errors.slice(0, 3).join(" · ")}` : ""}`, { report: formatDaily(snap, prev, watch) }, taskId);
  return { coins: coins.length, candles: up.added, top5: snap.top5, watch: watch.length, errors: errors.length };
}

/** Every Sunday: the rules tested on all stored history, saved for the dashboard and sent as one message. */
export async function cryptoBacktest(_p: Record<string, unknown>, { log, taskId }: TaskContext, deps: { send?: (text: string) => Promise<void>; now?: Date } = {}) {
  const universe = (await getSetting<string[]>(UNIVERSE_KEY)) ?? ["BTC-EUR", "ETH-EUR"];
  const series = await loadSeries(universe.filter((p) => !STABLECOINS.has(p.split("-")[0])));
  const report = backtest(series, deps.now ?? new Date());
  if (!report) {
    await log.warn("Crypto-backtest: te weinig geschiedenis (minstens 260 dagen BTC nodig); draai eerst crypto_daily.", undefined, taskId);
    return { skipped: "te weinig geschiedenis" };
  }
  await setSetting(BACKTEST_KEY, report);
  await (deps.send ?? ((t: string) => toDigest("beleggen", t, { kind: "crypto_backtest", key: "crypto-backtest" })))(backtestLine(report)).catch(() => undefined);
  const btc = report.full.find((m) => m.strategy === "btc_hold");
  await log.info(`Crypto-backtest: ${report.coins.length} munten, ${report.full[0].startDay} – ${report.full[0].endDay}; BTC houden ${btc?.cagr != null ? `${Math.round(btc.cagr * 100)}%/jaar` : "–"}`, { report: formatBacktest(report) }, taskId);
  return { coins: report.coins.length, strategies: report.full.length };
}
