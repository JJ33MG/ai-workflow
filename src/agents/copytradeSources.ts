// Copy-trade, more and better sources (Jarne, 30 Nov: "FOMO alone is too small"). Every day: read the history of
// Solana wallets (50 from Kolscan plus the FOMO traders' own wallets) and of Hyperliquid's consistent winners, judge
// each by what copying them would have given after our costs (the backtest), and keep the good ones. Every few
// minutes: follow the good ones and feed their trades into the same paper strategies. All free sources.
import { db, getSetting, setSetting } from "../db.js";
import { KOLSCAN_WALLETS } from "../data/kolscanWallets.js";
import { fetchHlFills, fetchHlFillsAll, fetchHlLeaderboard, fetchHlMids } from "../integrations/hyperliquid.js";
import { readWallet, walletSwaps, type ReadWallet } from "../integrations/solana.js";
import { COST, STAKE_EUR, decide, entryAt, exitAt, pnlEur } from "../lib/copytrade.js";
import { type HlExec, hlExecFromEnv } from "../integrations/hyperliquidTrade.js";
import { hlLiveClose, hlLiveOpen, hlRetryCloses } from "./copytradeHl.js";
import { hlFeatures } from "../lib/copytradePatterns.js";
import { type StoredPatterns, patternVerdict, storedPatterns } from "./copytradePatterns.js";
import { exitPlan } from "./copytradeExits.js";
import { closeSignals, hlSignalFeatures } from "./learnerJournal.js";
import { learnSignal } from "./learnerBrain.js";
import { politely } from "./copytradeContext.js";
import { type ExitId, planExit } from "../lib/exitSim.js";
import {
  HL_COST, copyReturn, isClose, isGoodTrader, isOpen, pairHlFills, pairSwaps, pickHlTraders, quality, sideOf,
  type ClosedTrade, type HlFill, type HlRow, type Quality,
} from "../lib/copytradeSources.js";

const WALLETS_KEY = "copytrade.wallets";
const HL_KEY = "copytrade.hl";
const BACKTEST_KEY = "copytrade.backtest";
const CURSOR_KEY = "copytrade.walletCursor";
const HL_CURSOR_KEY = "copytrade.hlCursor";
const CREDITS_KEY = "copytrade.heliusCredits";

/** Helius free plan: 1M credits a month. The copy-trader stays well under it (the live wallet needs some too). */
export const HELIUS_BUDGET = 600_000;
const HISTORY_SIGS = 120; // per wallet per check; wallets are checked in turns, oldest check first
const POLL_SIGS = 15;
const HL_HISTORY_DAYS = 90; // 1 Dec: longer history, every page of fills
const HL_TRADERS = 50;

export interface TraderRecord { id: string; address: string; handle: string; source: "kolscan" | "fomo" | "hyperliquid"; quality: Quality; good: boolean; veryGood: boolean; checkedAt: string; backtest?: BacktestTrade[] }
export interface BacktestTrade { ret: number; openedAt: string; closedAt: string; trader: string; source: "wallet" | "hyperliquid"; coin?: string; side?: string;
  /** Hyperliquid (1 Dec): entry and exit price and the size in dollars, for the exit test and the trader's conviction. */
  entry?: number; exit?: number; usd?: number }

const veryGood = (q: Quality) => isGoodTrader(q) && q.winRate >= 0.55 && q.mean >= 0.05;
const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;
const month = (d = new Date()) => d.toISOString().slice(0, 7);

// ---------- Helius credit budget ----------

export async function creditsUsed(now = new Date()): Promise<number> {
  const c = await getSetting<{ month: string; used: number }>(CREDITS_KEY);
  return c?.month === month(now) ? c.used : 0;
}
async function spend(n: number, now = new Date()) {
  await setSetting(CREDITS_KEY, { month: month(now), used: (await creditsUsed(now)) + n });
}

// ---------- the followed sets, for the strategies ----------

/** Who the wallet, Hyperliquid and smart strategies follow, from the last daily check. */
export async function sourceSets(): Promise<{ wallets: string[]; veryGood: string[]; hl: string[]; byId: Map<string, TraderRecord> }> {
  const w = (await getSetting<TraderRecord[]>(WALLETS_KEY)) ?? [];
  const h = (await getSetting<TraderRecord[]>(HL_KEY)) ?? [];
  return {
    wallets: w.filter((r) => r.good).map((r) => r.id),
    veryGood: w.filter((r) => r.veryGood).map((r) => r.id),
    hl: h.filter((r) => r.good).map((r) => r.id),
    byId: new Map([...w, ...h].map((r) => [r.id, r])),
  };
}

// ---------- daily: history, quality and backtest ----------

export const REFRESH_MINUTES = 15;

export async function refreshSources(deps: { wallet?: ReadWallet; fetchImpl?: typeof fetch; now?: Date; log?: (m: string) => Promise<void>; deadline?: Date } = {}) {
  const now = deps.now ?? new Date();
  // Never longer than 15 minutes (30 Nov: a slow RPC must not hold up the rest of the Brain).
  const deadline = deps.deadline ?? new Date(Date.now() + REFRESH_MINUTES * 60_000);
  const late = () => Date.now() > deadline.getTime();
  const log = deps.log ?? (async () => {});
  const result: { wallets?: number; goodWallets?: number; checked?: number; swaps?: number; closed?: number; hl?: number; goodHl?: number; credits?: number; errors: string[] } = { errors: [] };
  // Coin and side too (30 Nov): the pattern study looks at what kind of trade won or lost.
  const toBacktest = (trades: (ClosedTrade & { coin?: string; mint?: string; side?: string; entry?: number; exit?: number; usd?: number })[], cost: number, trader: string, source: BacktestTrade["source"]): BacktestTrade[] =>
    trades.map((t) => ({ ret: copyReturn(t.ret, cost), openedAt: t.openedAt.toISOString(), closedAt: t.closedAt.toISOString(), trader, source, coin: t.coin ?? t.mint, side: t.side,
      ...(t.entry ? { entry: t.entry, exit: t.exit, usd: Math.round(t.usd ?? 0) } : {}) }));

  // Hyperliquid first (fast): consistent winners on the full leaderboard, judged by their own fills of the last 60 days.
  try {
    const rows: HlRow[] = pickHlTraders(await fetchHlLeaderboard(deps.fetchImpl), HL_TRADERS);
    const records: TraderRecord[] = [];
    const since = new Date(now.getTime() - HL_HISTORY_DAYS * 86_400_000);
    for (const r of rows) {
      if (late()) { result.errors.push("tijd op: niet alle Hyperliquid-traders gecontroleerd"); break; }
      try {
        const trades = pairHlFills(await politely(() => fetchHlFillsAll(r.address, since, deps.fetchImpl)));
        const q = quality(trades, HL_COST);
        const handle = r.name ?? `hl ${short(r.address)}`;
        records.push({ id: `hl:${r.address}`, address: r.address, handle, source: "hyperliquid", quality: q, good: isGoodTrader(q), veryGood: veryGood(q), checkedAt: now.toISOString(),
          backtest: isGoodTrader(q) ? toBacktest(trades, HL_COST, handle, "hyperliquid") : [] });
      } catch (err) {
        result.errors.push(`hyperliquid ${short(r.address)}: ${(err as Error).message.slice(0, 120)}`);
      }
    }
    if (records.length) await setSetting(HL_KEY, records);
    Object.assign(result, { hl: records.length, goodHl: records.filter((r) => r.good).length });
  } catch (err) {
    result.errors.push(`hyperliquid: ${(err as Error).message}`);
  }

  // Solana wallets, in turns: Kolscan plus the FOMO traders who win this week and this month; the ones checked
  // longest ago first, and earlier results kept, so a run that runs out of time loses nothing.
  try {
    const latest = await db.copyTrader.findFirst({ orderBy: { day: "desc" }, select: { day: true } });
    const rows = latest ? await db.copyTrader.findMany({ where: { day: latest.day } }) : [];
    const weekWin = new Set(rows.filter((r) => r.window === "7d" && r.pnlUsd > 0).map((r) => r.userId));
    const fomo = rows.filter((r) => r.window === "30d" && r.pnlUsd > 0 && weekWin.has(r.userId) && r.solWallet);
    const list = new Map<string, { handle: string; source: "kolscan" | "fomo" }>();
    for (const a of KOLSCAN_WALLETS) list.set(a, { handle: `kolscan ${short(a)}`, source: "kolscan" });
    for (const f of fomo) if (!list.has(f.solWallet!)) list.set(f.solWallet!, { handle: f.handle, source: "fomo" });
    const known = new Map(((await getSetting<TraderRecord[]>(WALLETS_KEY)) ?? []).map((r) => [r.address, r]));
    const order = [...list.keys()].sort((a, b) => (known.get(a)?.checkedAt ?? "").localeCompare(known.get(b)?.checkedAt ?? ""));
    const w = deps.wallet ?? readWallet();
    let credits = 0;
    let checked = 0;
    let swaps = 0;
    let closed = 0;
    for (const address of order) {
      if (late()) { result.errors.push(`tijd op: ${order.length - checked} wallets volgende ronde`); break; }
      if ((await creditsUsed(now)) + credits + HISTORY_SIGS + 1 > HELIUS_BUDGET) { result.errors.push("Helius-maandbudget bereikt: niet alle wallets gecontroleerd"); break; }
      const meta = list.get(address)!;
      try {
        const r = await walletSwaps(w, address, { limit: HISTORY_SIGS });
        credits += r.credits;
        const trades = pairSwaps(r.swaps);
        swaps += r.swaps.length;
        closed += trades.length;
        const q = quality(trades);
        known.set(address, { id: `sol:${address}`, address, handle: meta.handle, source: meta.source, quality: q, good: isGoodTrader(q), veryGood: veryGood(q), checkedAt: now.toISOString(),
          backtest: isGoodTrader(q) ? toBacktest(trades, COST, meta.handle, "wallet") : [] });
        checked++;
      } catch (err) {
        result.errors.push(`wallet ${short(address)}: ${(err as Error).message.slice(0, 120)}`);
      }
    }
    // Wallets no longer on the lists drop out.
    const records = [...known.values()].filter((r) => list.has(r.address));
    await spend(credits, now);
    await setSetting(WALLETS_KEY, records);
    Object.assign(result, { wallets: records.length, goodWallets: records.filter((r) => r.good).length, checked, swaps, closed, credits });
  } catch (err) {
    result.errors.push(`wallets: ${(err as Error).message}`);
  }

  const all = [...((await getSetting<TraderRecord[]>(WALLETS_KEY)) ?? []), ...((await getSetting<TraderRecord[]>(HL_KEY)) ?? [])];
  const backtest = all.flatMap((r) => r.backtest ?? []);
  await setSetting(BACKTEST_KEY, { at: now.toISOString(), trades: backtest });
  await log(`Bronnen vernieuwd: ${result.goodWallets ?? 0}/${result.wallets ?? 0} goede wallets (${result.checked ?? 0} nu gecontroleerd: ${result.swaps ?? 0} swaps, ${result.closed ?? 0} gesloten trades), ` +
    `${result.goodHl ?? 0}/${result.hl ?? 0} goede Hyperliquid-traders, backtest ${backtest.length} trades, ${result.credits ?? 0} Helius-credits` +
    `${result.errors.length ? `; problemen: ${result.errors.slice(0, 5).join(" · ")}` : ""}`);
  return { ...result, backtest: backtest.length };
}

/** The backtest per strategy: what €10 per trade of the good traders would have given, honestly with its size. */
export async function backtestSummary() {
  const b = await getSetting<{ at: string; trades: BacktestTrade[] }>(BACKTEST_KEY);
  const sum = (source: BacktestTrade["source"]) => {
    const t = (b?.trades ?? []).filter((x) => x.source === source);
    if (!t.length) return { trades: 0, days: 0, totalEur: 0, winRate: null as number | null, median: null as number | null, traders: 0 };
    const rets = t.map((x) => x.ret).sort((a, c) => a - c);
    const first = Math.min(...t.map((x) => Date.parse(x.openedAt)));
    const last = Math.max(...t.map((x) => Date.parse(x.closedAt)));
    return {
      trades: t.length,
      days: Math.max(1, Math.ceil((last - first) / 86_400_000)),
      totalEur: t.reduce((s, x) => s + STAKE_EUR * x.ret, 0),
      winRate: t.filter((x) => x.ret > 0).length / t.length,
      median: rets[Math.floor(rets.length / 2)],
      traders: new Set(t.map((x) => x.trader)).size,
    };
  };
  return { at: b?.at ?? null, wallets: sum("wallet"), hl: sum("hyperliquid"), trades: b?.trades ?? [] };
}

/** The traders on the dashboard: good ones first, best average first. */
export async function traderTable() {
  const all = [...((await getSetting<TraderRecord[]>(WALLETS_KEY)) ?? []), ...((await getSetting<TraderRecord[]>(HL_KEY)) ?? [])];
  return all.map(({ backtest: _b, ...r }) => r).sort((a, b) => Number(b.good) - Number(a.good) || b.quality.mean - a.quality.mean);
}

// ---------- every few minutes: follow the good ones ----------

/** New swaps of the good Solana wallets go into the paper strategies (as source "wallet"). */
export async function pollWallets(deps: { wallet?: ReadWallet; now?: Date; onTrade?: (t: import("../integrations/fomo.js").FeedTrade, o: { source: string }) => Promise<string> } = {}) {
  const now = deps.now ?? new Date();
  const records = ((await getSetting<TraderRecord[]>(WALLETS_KEY)) ?? []).filter((r) => r.good);
  if (!records.length) return { wallets: 0, swaps: 0 };
  const cursors = (await getSetting<Record<string, string>>(CURSOR_KEY)) ?? {};
  const w = deps.wallet ?? readWallet();
  const onTrade = deps.onTrade ?? (async (t, o) => (await import("./copytrade.js")).onTrade(t, { source: o.source }));
  let credits = 0;
  let seen = 0;
  for (const r of records) {
    if ((await creditsUsed(now)) + credits + POLL_SIGS + 1 > HELIUS_BUDGET) break;
    const first = !cursors[r.address];
    const res = await walletSwaps(w, r.address, { limit: POLL_SIGS, until: cursors[r.address] });
    credits += res.credits;
    if (res.newest) cursors[r.address] = res.newest;
    if (first) continue; // the first look only sets where we start; history is the backtest's job
    for (const s of res.swaps) {
      seen++;
      await onTrade({ eventId: `sol:${s.sig}`, userId: r.id, handle: r.handle, side: s.side, token: `${s.mint.slice(0, 4)}…`, tokenAddress: s.mint, chain: "solana", ts: s.time }, { source: "wallet" });
    }
  }
  await spend(credits, now);
  await setSetting(CURSOR_KEY, cursors);
  return { wallets: records.length, swaps: seen, credits };
}

/** New fills of the good Hyperliquid traders open and close paper positions of the "hl" strategy, without leverage. */
export async function pollHl(deps: { fetchImpl?: typeof fetch; now?: Date; hl?: HlExec | null } = {}) {
  const now = deps.now ?? new Date();
  // Real money (30 Nov): only with keys in Railway, live switched on, and the pattern strategy proven on paper.
  const hl = deps.hl !== undefined ? deps.hl : hlExecFromEnv();
  const toClose: string[] = [];
  const liveNotes: string[] = [];
  const records = ((await getSetting<TraderRecord[]>(HL_KEY)) ?? []).filter((r) => r.good);
  const cursors = (await getSetting<Record<string, number>>(HL_CURSOR_KEY)) ?? {};
  let opened = 0;
  let closed = 0;
  let stored: StoredPatterns | null | undefined;
  const plan: ExitId = (await exitPlan().catch(() => null))?.plan ?? "follow";
  for (const r of records) {
    const since = new Date(cursors[r.address] ?? now.getTime());
    let fills: HlFill[];
    try {
      fills = await fetchHlFills(r.address, since, deps.fetchImpl);
    } catch {
      continue; // try again next round
    }
    if (!cursors[r.address]) { cursors[r.address] = now.getTime(); continue; } // start following from now
    for (const f of fills.sort((a, b) => a.time.getTime() - b.time.getTime())) {
      cursors[r.address] = Math.max(cursors[r.address], f.time.getTime() + 1);
      const eventId = `hl:${f.tid}`;
      if (await db.copyAlert.findUnique({ where: { eventId } })) continue;
      const side = sideOf(f.dir);
      const kind = isOpen(f.dir) ? "buy" : isClose(f.dir) ? "sell" : null;
      await db.copyAlert.create({ data: { eventId, userId: r.id, handle: r.handle, side: kind ?? "other", token: f.coin, tokenAddress: f.coin, chain: "hyperliquid", ts: f.time, receivedAt: now, priceUsd: f.px, source: "hyperliquid", note: f.dir } });
      if (kind === "buy") {
        // The hl strategy copies every good trader; the pattern strategy only the trades in a confirmed winning pattern (30 Nov).
        stored ??= await storedPatterns();
        const prior = (r.backtest ?? []).map((b) => ({ ret: b.ret, usd: b.usd, closedAt: new Date(b.closedAt) }));
        // The learning trader's journal (12 Dec): every open of a good Hyperliquid trader, with what was known then.
        // 22 Dec (audit): one order fills in pieces (20 MORPHO fills in one second), so only the first open of this trader
        // in this coin and side is a signal; the other fills and later adds while his signal is still open are not new
        // decisions (they repeated the paper entry check 20 times and counted one trade 20 times in the lessons).
        const openSignal = await db.journalEntry.findFirst({ where: { domain: "trade", kind: "signal", trader: r.id, symbol: f.coin, side, closedAt: null }, select: { id: true } });
        if (!openSignal) await hlSignalFeatures({ coin: f.coin, side, traderKey: r.handle, at: now, usd: f.px * f.sz, prior, traderWinRate: r.quality.winRate })
          .then((x) => learnSignal({ eventId, chain: "hyperliquid", side, symbol: f.coin, label: f.coin, trader: r.id, traderKey: r.handle, source: "hyperliquid", priceUsd: f.px, at: now, ...x }))
          .catch(() => null);
        const v = await patternVerdict(hlFeatures(f.coin, side), r.handle, now, stored, { coin: f.coin, side, prior, usd: f.px * f.sz });
        for (const strategy of v.take ? ["hl", "patterns"] : ["hl"]) {
          const open = await db.copyPosition.findFirst({ where: { strategy, userId: r.id, tokenAddress: f.coin, side, closedAt: null } });
          if (open) continue; // adding to a position: we copied the first open only
          const created = await db.copyPosition.create({
            data: { strategy, userId: r.id, handle: r.handle, token: f.coin, tokenAddress: f.coin, chain: "hyperliquid", side, source: "hyperliquid",
              stakeEur: STAKE_EUR, entryPrice: entryAt({ chain: "hyperliquid", side }, f.px), openedAt: now, lastPrice: f.px, lastPriceAt: now,
              features: strategy === "patterns" ? { ...v.f, matched: v.matched, source: "hyperliquid" } : { source: "hyperliquid", traderWinRate: r.quality.winRate } },
          });
          opened++;
          if (strategy === "patterns" && hl) {
            const proof = decide(await db.copyPosition.findMany({ where: { strategy: "patterns", closedAt: { not: null } } }), null);
            liveNotes.push(proof.pass ? await hlLiveOpen(created, hl) : `wacht op bewijs: ${proof.reasons[0]}`);
          }
        }
      } else if (kind === "sell") {
        await closeSignals({ trader: r.id, symbol: f.coin, side, priceUsd: f.px, at: now, reason: "trader sloot" }).catch(() => 0);
        const open = await db.copyPosition.findMany({ where: { strategy: { in: ["hl", "patterns", "brain"] }, userId: r.id, tokenAddress: f.coin, side, closedAt: null } });
        for (const p of open) {
          // The patterns strategy sells the way the exit study chose (1 Dec); the hl strategy always follows the trader.
          const feats = (p.features ?? {}) as Record<string, unknown>;
          const verdict = p.strategy === "patterns" ? planExit(plan, { side, entry: p.entryPrice, openedAt: p.openedAt }, f.px, now, { traderClosed: true, best: feats.best as number | undefined }) : { close: true, reason: "trader sloot" };
          if (!verdict.close) {
            await db.copyPosition.update({ where: { id: p.id }, data: { features: { ...feats, traderClosedAt: now.toISOString() }, lastPrice: f.px, lastPriceAt: now } });
            continue;
          }
          await db.copyPosition.update({ where: { id: p.id }, data: { exitPrice: exitAt({ chain: "hyperliquid", side }, f.px), closedAt: now, exitReason: verdict.reason, lastPrice: f.px, lastPriceAt: now } });
          if (p.strategy === "patterns") toClose.push(p.id);
          closed++;
        }
      }
    }
  }
  await setSetting(HL_CURSOR_KEY, cursors);
  // Value what is still open at Hyperliquid's mid price; the patterns strategy's positions also close here when the
  // chosen way of selling says so (profit target, stop, trailing stop, time). Before the live closes below.
  const open = await db.copyPosition.findMany({ where: { chain: "hyperliquid", closedAt: null } });
  if (open.length) {
    const mids = await fetchHlMids(deps.fetchImpl).catch(() => new Map<string, number>());
    for (const p of open) {
      const px = mids.get(p.tokenAddress);
      if (!px) continue;
      const feats = (p.features ?? {}) as Record<string, unknown>;
      if (p.strategy === "patterns" && plan !== "follow") {
        const v = planExit(plan, { side: p.side, entry: p.entryPrice, openedAt: p.openedAt }, px, now, { traderClosed: Boolean(feats.traderClosedAt), best: feats.best as number | undefined });
        if (v.close) {
          await db.copyPosition.update({ where: { id: p.id }, data: { exitPrice: exitAt(p, px), closedAt: now, exitReason: v.reason, lastPrice: px, lastPriceAt: now } });
          toClose.push(p.id);
          closed++;
          continue;
        }
        if (v.best !== feats.best) await db.copyPosition.update({ where: { id: p.id }, data: { features: { ...feats, best: v.best } } });
      }
      await db.copyPosition.update({ where: { id: p.id }, data: { lastPrice: px, lastPriceAt: now } });
    }
  }
  let liveClosed = 0;
  if (hl) {
    liveClosed = await hlLiveClose(toClose, hl).catch(() => 0);
    liveClosed += await hlRetryCloses(hl).catch(() => 0);
  }
  return { traders: records.length, opened, closed, liveClosed, live: liveNotes, open: open.length, unrealizedEur: open.reduce((s, p) => s + (p.lastPrice ? pnlEur(p, exitAt(p, p.lastPrice)) : 0), 0) };
}

export type { ClosedTrade };

const RUNNING_KEY = "copytrade.sourcesRunning";
/**
 * The daily check runs beside the task queue, not in it (one task at a time there): the handler starts it and
 * returns. A lock keeps two checks from running at once; a lock older than 30 minutes is a crashed run.
 */
export async function startRefresh(log: (m: string) => Promise<void>): Promise<{ started: boolean; reason?: string }> {
  const lock = await getSetting<{ since: string }>(RUNNING_KEY);
  if (lock && Date.now() - Date.parse(lock.since) < 30 * 60_000) return { started: false, reason: `loopt al sinds ${lock.since}` };
  await setSetting(RUNNING_KEY, { since: new Date().toISOString() });
  void refreshSources({ log })
    .catch((err) => log(`Bronnen vernieuwen mislukt: ${(err as Error).message}`))
    .finally(() => db.setting.deleteMany({ where: { key: RUNNING_KEY } }).catch(() => undefined));
  return { started: true };
}
