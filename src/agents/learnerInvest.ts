// Investing the learning way (Jarne, 12 Dec): the daily crypto snapshot and the daily stock radar each leave their calls
// in the journal (geleidelijk kopen / wachten / niet, with the features of that day); every morning the calls of 1 and
// 4 weeks ago are reviewed against BTC (coins) or a world ETF (stocks), and the lessons per domain are searched and
// tested walk-forward like the trader's. Nothing is ever bought: Jarne decides and buys himself.
import { db } from "../db.js";
import { yahooChart } from "../integrations/marketData.js";
import { type Advice, ADVICE_LABEL, adviceScorecard, benchFor, closeAtOrAfter, coinFeatures, cryptoAdvice, stockAdvice, stockFeatures, type StockIn } from "../lib/advice.js";
import { dayOf } from "../lib/calendar.js";
import type { Snapshot } from "../lib/cryptoReport.js";
import { contextFeatures } from "../lib/marketContext.js";
import type { PriceSeries } from "../lib/radar.js";
import { loadContext } from "./copytradeContext.js";
import { busy, done } from "./learnerActivity.js";
import { learnLessons } from "./learnerLessons.js";

const DAY = 86_400_000;
type Chart = (symbol: string, range: string) => Promise<PriceSeries | null>;

/** Every coin's call of the day into the journal (BTC itself is the benchmark, so it is left out). */
export async function logCryptoAdvice(snap: Snapshot, now = new Date()) {
  const btc = snap.coins.find((c) => c.product === "BTC-EUR")?.close ?? null;
  const ctx = await loadContext().catch(() => null);
  const market = ctx ? contextFeatures(ctx, now) : {};
  const day = dayOf(now);
  const data = snap.coins.flatMap((c) => {
    const advice = cryptoAdvice(c);
    if (!advice || c.product === "BTC-EUR" || btc == null) return [];
    return [{
      key: `adv:crypto:${day}:${c.product}`, domain: "crypto", kind: "advice", source: "crypto_daily", market: "crypto", symbol: c.product, label: c.base, at: now,
      features: coinFeatures(c, advice, market), info: { candleDay: snap.candleDay, close: c.close, benchEntry: btc, bench: "BTC-EUR", score: c.score },
      entryPrice: c.close, score: c.score, decision: advice, reason: `${ADVICE_LABEL[advice]} (score ${c.score})`, scoredAt: now,
    }];
  });
  const r = await db.journalEntry.createMany({ data, skipDuplicates: true });
  return { logged: r.count };
}

/** Every company on the day's radar into the journal, with the world ETF's price of that day as its benchmark. */
export async function logStockAdvice(picks: StockIn[], now = new Date(), chart: Chart = yahooChart) {
  const day = dayOf(now);
  const bench = new Map<string, number | null>();
  for (const sym of [...new Set(picks.map((p) => benchFor(p.region)))]) {
    const s = await chart(sym, "5d").catch(() => null);
    bench.set(sym, s?.close.at(-1) ?? null);
  }
  const data = picks.flatMap((p) => {
    const price = p.m?.price;
    const b = bench.get(benchFor(p.region));
    if (!price || b == null) return [];
    const advice = stockAdvice(p);
    return [{
      key: `adv:stock:${day}:${p.symbol}`, domain: "stock", kind: "advice", source: "radar", market: p.region, symbol: p.symbol, label: p.name.slice(0, 60), at: now,
      features: stockFeatures(p, advice), info: { close: price, benchEntry: b, bench: benchFor(p.region), score: p.score },
      entryPrice: price, score: p.score, decision: advice, reason: `${ADVICE_LABEL[advice]} (score ${p.score})`, scoredAt: now,
    }];
  });
  const r = await db.journalEntry.createMany({ data, skipDuplicates: true });
  return { logged: r.count };
}

const addDay = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);

/** The first stored daily close of a coin on or up to 5 days after `day`. */
async function candleOnOrAfter(product: string, day: string): Promise<number | null> {
  const c = await db.cryptoCandle.findFirst({ where: { product, day: { gte: day, lte: addDay(day, 5) } }, orderBy: { day: "asc" }, select: { close: true } });
  return c?.close ?? null;
}

/**
 * Every morning: the calls of 1 and 4 weeks ago against their benchmark. After a week the entry closes with its return
 * above the benchmark (what the lessons learn from); after 4 weeks the longer result is added.
 */
export async function reviewAdvice(deps: { now?: Date; chart?: Chart; taskId?: string; maxSymbols?: number } = {}) {
  const now = deps.now ?? new Date();
  const chart = deps.chart ?? yahooChart;
  await busy("de beleggingsadviezen van 1 en 4 weken geleden nakijken tegen BTC en de wereld-ETF", now);
  const due = await db.journalEntry.findMany({ where: { kind: "advice", at: { lte: new Date(now.getTime() - 7 * DAY) } } });
  const charts = new Map<string, PriceSeries | null>();
  const series = async (sym: string) => {
    if (!charts.has(sym)) {
      if (charts.size >= (deps.maxSymbols ?? 80)) return null;
      charts.set(sym, await chart(sym, "3mo").catch(() => null));
    }
    return charts.get(sym) ?? null;
  };
  let week = 0, month = 0;
  for (const e of due) {
    const o = { ...((e.outcome ?? {}) as Record<string, number>) };
    const info = (e.info ?? {}) as { candleDay?: string; close?: number; benchEntry?: number; bench?: string };
    if (!info.close || !info.benchEntry || !info.bench) continue;
    for (const [h, days] of [["1w", 7], ["4w", 28]] as const) {
      if (o[`ret${h}`] != null || e.at.getTime() + days * DAY > now.getTime()) continue;
      let px: number | null, bx: number | null;
      if (e.domain === "crypto" && info.candleDay) {
        px = await candleOnOrAfter(e.symbol, addDay(info.candleDay, days));
        bx = await candleOnOrAfter(info.bench, addDay(info.candleDay, days));
      } else {
        const at = e.at.getTime() + days * DAY;
        const a = await series(e.symbol), b = await series(info.bench);
        px = a ? closeAtOrAfter(a, at) : null;
        bx = b ? closeAtOrAfter(b, at) : null;
      }
      if (px == null || bx == null) continue;
      o[`ret${h}`] = px / info.close - 1;
      o[`bench${h}`] = bx / info.benchEntry - 1;
      if (h === "1w") week++; else month++;
    }
    if (o.ret1w == null) continue;
    await db.journalEntry.update({
      where: { id: e.id },
      data: {
        outcome: o, ...(e.closedAt ? {} : { closedAt: new Date(e.at.getTime() + 7 * DAY), ret: o.ret1w - o.bench1w, durationMin: 7 * 24 * 60, exitReason: "na 1 week" }),
      },
    });
  }
  const crypto = await learnLessons("crypto", { now });
  const stock = await learnLessons("stock", { now });
  const card = adviceScorecard(await db.journalEntry.findMany({ where: { kind: "advice", closedAt: { not: null } }, select: { decision: true, outcome: true } }));
  const buy = card.find((c) => c.advice === "kopen" && c.horizon === "1w");
  await done("advice", `Adviezen nagekeken: ${week} na 1 week, ${month} na 4 weken. "Geleidelijk kopen" was na een week ${buy?.right == null ? "nog niet te beoordelen" : `in ${Math.round(buy.right * 100)}% van ${buy.n} gevallen beter dan de maatstaf`}. ` +
    `Lessen: crypto ${crypto.holding}, aandelen ${stock.holding} die standhouden.`, { week, month }, deps.taskId, now);
  return { reviewed1w: week, reviewed4w: month, crypto: crypto.holding, stock: stock.holding };
}

/** For the dashboard: per domain, how often each call was right after 1 and 4 weeks. */
export async function adviceOverview() {
  const rows = await db.journalEntry.findMany({ where: { kind: "advice" }, select: { domain: true, decision: true, outcome: true, at: true } });
  const today = dayOf(new Date());
  return (["crypto", "stock"] as const).map((domain) => {
    const mine = rows.filter((r) => r.domain === domain);
    return { domain, logged: mine.length, today: mine.filter((r) => dayOf(r.at) === today).length, card: adviceScorecard(mine) };
  });
}

export type { Advice };
