// The daily crypto report (Jarne, 9 Dec): the day's snapshot, how long coins stay in the top 5 and what they did since,
// and the Telegram text. Pure functions (the agent in src/agents/investCrypto.ts reads and stores). Numbers, not hype:
// nothing is ever bought, and every message says so.
import type { BacktestReport, Metrics } from "./cryptoBacktest.js";
import type { CoinSignals } from "./cryptoSignals.js";

export type SnapshotCoin = Omit<CoinSignals, "days"> & { base: string };
export interface SnapshotHolding { asset: string; amount: number; valueEur: number; costEur: number | null }
export interface Snapshot {
  day: string; // Prague date of the report
  candleDay: string; // newest closed UTC day in the numbers
  at: string;
  coins: SnapshotCoin[]; // ranked, best first
  top5: string[];
  portfolio: { totalEur: number; holdings: SnapshotHolding[] } | null;
  portfolioError?: string;
}

export interface Streak { product: string; base: string; days: number; sinceDay: string; closeAtEntry: number; close: number; changeSince: number; score: number | null }

/**
 * For each coin in the newest snapshot's top 5: how many snapshots in a row (ending with the newest) it was in the top 5,
 * the day it entered, and its move since the close on that day. history: oldest first.
 */
export function streaks(history: Snapshot[]): Streak[] {
  if (!history.length) return [];
  const today = history[history.length - 1];
  const out: Streak[] = [];
  for (const product of today.top5) {
    let k = history.length - 1;
    while (k > 0 && history[k - 1].top5.includes(product)) k--;
    const entry = history[k].coins.find((c) => c.product === product);
    const now = today.coins.find((c) => c.product === product);
    if (!entry || !now) continue;
    out.push({
      product, base: now.base, days: history.length - k, sinceDay: history[k].day, closeAtEntry: entry.close, close: now.close,
      changeSince: now.close / entry.close - 1, score: now.score,
    });
  }
  return out;
}

/** The watchlist: coins that held a top-5 score for at least minDays reports in a row, longest first. */
export const watchlist = (history: Snapshot[], minDays = 3) => streaks(history).filter((s) => s.days >= minDays).sort((a, b) => b.days - a.days);

export interface SignalCheck { day: string; laterDay: string; top5: string[]; top5Ret: number; btcRet: number; beat: boolean }

const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/**
 * Which signals were right (10 Dec): each report's top 5 (equal parts) against holding bitcoin, from that report's closes
 * to the first report at least `horizon` days later. history: oldest first. Never advice; a scorecard of past picks.
 */
export function signalCheck(history: Snapshot[], horizon = 7) {
  const checks: SignalCheck[] = [];
  for (const s of history) {
    const later = history.find((x) => x.day >= addDays(s.day, horizon));
    if (!later) continue;
    const move = (p: string) => {
      const a = s.coins.find((c) => c.product === p)?.close;
      const b = later.coins.find((c) => c.product === p)?.close;
      return a && b ? b / a - 1 : null;
    };
    const rets = s.top5.map(move).filter((r): r is number => r != null);
    const btc = move("BTC-EUR");
    if (!rets.length || btc == null) continue;
    const top5Ret = rets.reduce((a, b) => a + b, 0) / rets.length;
    checks.push({ day: s.day, laterDay: later.day, top5: s.top5, top5Ret, btcRet: btc, beat: top5Ret > btc });
  }
  const hits = checks.filter((c) => c.beat).length;
  const avgEdge = checks.length ? checks.reduce((a, c) => a + c.top5Ret - c.btcRet, 0) / checks.length : null;
  return { horizon, checks, hits, total: checks.length, avgEdge, firstResultDay: history.length ? addDays(history[0].day, horizon) : null };
}

// --- Formatting (Dutch, short lines for a phone) ---------------------------------------------------------------------

const nf = (n: number, d = 0) => n.toLocaleString("nl-BE", { minimumFractionDigits: d, maximumFractionDigits: d });
export const eur = (n: number) => `€${nf(n, Math.abs(n) < 10 ? 2 : 0)}`;
export const pct = (x: number | null | undefined, d = 1) => (x == null ? "–" : `${x >= 0 ? "+" : "−"}${nf(Math.abs(x) * 100, Math.abs(x) >= 0.1 ? 0 : d)}%`);
const signedEur = (n: number) => `${n >= 0 ? "+" : "−"}${eur(Math.abs(n))}`;
const shortDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("nl-BE", { day: "numeric", month: "short", timeZone: "UTC" });
const price = (n: number) => (n >= 100 ? eur(n) : n >= 1 ? `€${nf(n, 2)}` : `€${n.toPrecision(3).replace(".", ",")}`);
const trend = (c: SnapshotCoin) => (c.aboveMa200 == null ? "te kort genoteerd voor 200d" : c.aboveMa200 ? "boven 200d-gem." : "onder 200d-gem.");

/** One line per coin in the top 5: the numbers behind its score. */
export function coinLine(c: SnapshotCoin, i: number): string {
  const parts = [
    `30d ${pct(c.r30)}${c.rsBtc30 != null && c.product !== "BTC-EUR" ? ` (${c.rsBtc30 >= 0 ? "beter" : "slechter"} dan BTC: ${pct(c.rsBtc30)})` : ""}`,
    `90d ${pct(c.r90)}`,
    c.fromHigh1y != null ? (c.fromHigh1y > -0.02 ? "op jaartop" : `${nf(Math.abs(c.fromHigh1y) * 100)}% onder jaartop`) : null,
    c.vol30 != null ? `schommelt ${nf(c.vol30 * 100)}%/jaar` : null,
    trend(c),
  ].filter(Boolean);
  return `${i + 1}. ${c.base} · score ${c.score ?? "–"} · ${price(c.close)}\n   ${parts.join(" · ")}`;
}

export function portfolioLines(today: Snapshot, prev: Snapshot | null): string[] {
  if (today.portfolioError) return [`💼 Coinbase lezen lukte niet: ${today.portfolioError.slice(0, 120)}`];
  const p = today.portfolio;
  if (!p) return ["💼 Coinbase nog niet gekoppeld (alleen marktcijfers)."];
  const head = [`💼 Jouw Coinbase: ${eur(p.totalEur)}`];
  const before = prev?.portfolio?.totalEur;
  if (before) head.push(`sinds gisteren ${signedEur(p.totalEur - before)} (${pct(p.totalEur / before - 1)})`);
  const withCost = p.holdings.filter((h) => h.costEur != null && h.costEur > 0);
  if (withCost.length) {
    const cost = withCost.reduce((a, h) => a + h.costEur!, 0);
    const val = withCost.reduce((a, h) => a + h.valueEur, 0);
    head.push(`t.o.v. aankoop ${signedEur(val - cost)} (${pct(val / cost - 1)})${withCost.length < p.holdings.length ? " (munten met aankoopprijs)" : ""}`);
  }
  const lines = [head.join(" · ")];
  const coins = p.holdings.slice(0, 4).map((h) => {
    const c = today.coins.find((x) => x.base === h.asset);
    return `${h.asset} ${eur(h.valueEur)}${c ? ` (1d ${pct(c.r1)}${c.score != null ? `, score ${c.score}` : ""})` : ""}`;
  });
  if (coins.length) lines.push(`   ${coins.join(" · ")}`);
  return lines;
}

export function formatDaily(today: Snapshot, prev: Snapshot | null, watch: Streak[]): string {
  const find = (p: string) => today.coins.find((c) => c.product === p);
  const market = ["BTC-EUR", "ETH-EUR"].map(find).filter((c): c is SnapshotCoin => !!c)
    .map((c) => `${c.base} ${price(c.close)} · 1d ${pct(c.r1)} · 7d ${pct(c.r7)} · 30d ${pct(c.r30)} · ${trend(c)}`);
  const moved = today.coins.filter((c) => c.r1 != null).sort((a, b) => b.r1! - a.r1!);
  const up = moved.slice(0, 3).filter((c) => c.r1! > 0).map((c) => `${c.base} ${pct(c.r1)}`);
  const down = moved.slice(-3).reverse().filter((c) => c.r1! < 0).map((c) => `${c.base} ${pct(c.r1)}`);
  const top = today.coins.filter((c) => c.score != null).slice(0, 5);
  const streakOf = new Map(streaks(prev ? [prev, today] : [today]).map((s) => [s.product, s]));
  const newIn = top.filter((c) => prev && !prev.top5.includes(c.product) && streakOf.has(c.product)).map((c) => c.base);
  return [
    `🪙 Crypto ${shortDay(today.day)} (slotkoersen ${shortDay(today.candleDay)})`,
    ...portfolioLines(today, prev),
    "",
    "📊 Markt",
    ...market,
    up.length || down.length ? `Stijgers 1d: ${up.join(" · ") || "geen"}\nDalers 1d: ${down.join(" · ") || "geen"}` : "",
    "",
    `🏆 Top 5 op score (van ${today.coins.length} munten)${newIn.length ? ` · nieuw: ${newIn.join(", ")}` : ""}`,
    ...(top.length ? top.map(coinLine) : ["Nog geen scores (te weinig geschiedenis)."]),
    "",
    "👀 Volglijst (minstens 3 dagen op rij top 5)",
    ...(watch.length
      ? watch.map((s) => `• ${s.base}: ${s.days} dagen, sinds ${shortDay(s.sinceDay)}: ${pct(s.changeSince)}`)
      : ["Nog geen munt 3 dagen op rij in de top 5; dit groeit met elke dag."]),
    "",
    "ℹ️ Er wordt niets automatisch gekocht of verkocht. Crypto kan in weken 30-50% dalen; dit zijn cijfers, geen advies. Score: trend 40 + momentum 30 + rust 30.",
  ].filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n");
}

/** The day in one line for the morning digest (12 Dec): your Coinbase, BTC, the top of the score. Details: Beleggen. */
export function digestLine(today: Snapshot, prev: Snapshot | null): string {
  const p = today.portfolio;
  const before = prev?.portfolio?.totalEur;
  const parts = [
    p ? `Coinbase ${eur(p.totalEur)}${before ? ` (sinds gisteren ${signedEur(p.totalEur - before)})` : ""}` : null,
    ...["BTC-EUR"].map((x) => today.coins.find((c) => c.product === x)).filter((c): c is SnapshotCoin => !!c).map((c) => `BTC ${price(c.close)} (1d ${pct(c.r1)})`),
    today.top5.length ? `top ${today.top5.slice(0, 3).map((x) => x.split("-")[0]).join(", ")}` : null,
  ].filter(Boolean);
  return `Crypto: ${parts.join(" · ")} → Beleggen`;
}

/** The weekly backtest in one line: the best rule against simply holding BTC. */
export function backtestLine(r: BacktestReport): string {
  const btc = r.last12m.find((m) => m.strategy === "btc_hold");
  const best = [...r.last12m].sort((a, b) => (b.cagr ?? -9) - (a.cagr ?? -9))[0];
  if (!best || !btc) return "Crypto-backtest bijgewerkt → Beleggen";
  return best.strategy === "btc_hold"
    ? `Crypto-backtest (12 mnd): BTC houden blijft het best (${pct(btc.cagr)}/jaar) → Beleggen`
    : `Crypto-backtest (12 mnd): ${best.name} ${pct(best.cagr)}/jaar tegen BTC ${pct(btc.cagr)} → Beleggen`;
}

const metricLine = (m: Metrics) =>
  `• ${m.name}: ${m.cagr == null ? "–" : `${pct(m.cagr)}/jaar`} · ergste daling ${pct(m.maxDrawdown)} · ${m.trades} ${m.trades === 1 ? "trade" : "trades"}${m.monthsBeatBtc != null ? ` · ${nf(m.monthsBeatBtc * 100)}% maanden beter dan BTC` : ""}`;

export function formatBacktest(r: BacktestReport): string {
  const best = (ms: Metrics[]) => [...ms].sort((a, b) => (b.cagr ?? -9) - (a.cagr ?? -9))[0];
  const btcFull = r.full.find((m) => m.strategy === "btc_hold");
  const btc12 = r.last12m.find((m) => m.strategy === "btc_hold");
  const verdict = (ms: Metrics[], btc?: Metrics) => {
    const b = best(ms);
    if (!btc || !b) return "";
    return b.strategy === "btc_hold" ? "Gewoon BTC houden deed het hier het best." : `Het best: ${b.name} (${pct(b.cagr)}/jaar tegen ${pct(btc.cagr)} voor BTC houden).`;
  };
  const f = r.full[0];
  return [
    `🧪 Crypto-backtest van de week (${r.coins.length} munten, ${shortDay(f.startDay)} ${f.startDay.slice(0, 4)} – ${shortDay(f.endDay)} ${f.endDay.slice(0, 4)})`,
    "",
    "Hele periode",
    ...r.full.map(metricLine),
    verdict(r.full, btcFull),
    "",
    "Laatste 12 maanden apart",
    ...r.last12m.map(metricLine),
    verdict(r.last12m, btc12),
    "",
    ...r.notes.map((n) => `ℹ️ ${n}`),
    "Er wordt niets automatisch gekocht.",
  ].join("\n");
}
