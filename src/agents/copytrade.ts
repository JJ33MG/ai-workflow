// Copy-trade paper test (approved by Jarne, 28 Nov 2026): follow FOMO's best traders for 21 days on paper,
// compare strategies with holding SOL, and report every evening on Telegram. No money moves.
// Design: docs/superpowers/2026-11-28-copytrade-design.md
import { config } from "../config.js";
import { isActiveBusiness } from "../businesses.js";
import { db, getSetting, setSetting } from "../db.js";
import { fetchBoard, fetchPrices, startFeed, streamState, type FeedTrade, type Price } from "../integrations/fomo.js";
import { askText } from "../lib/claude.js";
import {
  STAKE_EUR,
  STRATEGIES,
  TEST_DAYS,
  buyPrice,
  dexChain,
  followedBy,
  sellPrice,
  summarize,
  timeExit,
  whatIfAll,
  whatIfValue,
  exitAt,
  MAX_WHATIF_X,
  pnlEur,
  smartSignal,
  priceExit,
  decide,
  SMART,
  DEFAULT_STOPPED,
  STOP_REASON,
  type BoardRow,
  type StrategyId,
} from "../lib/copytrade.js";
import { agentLogger } from "../lib/logger.js";
import { isLive, liveCatchUp, liveClose, liveOpen, realExec, requestLive, stopLive, walletKeyStatus, type LiveExec } from "./copytradeLive.js";
import { toDigest } from "../lib/notify.js";
import { rugcheck } from "../integrations/rugcheck.js";
import { HELIUS_BUDGET, backtestSummary, creditsUsed, pollHl, pollWallets, sourceSets, startRefresh, traderTable } from "./copytradeSources.js";
import { certaintyGroups } from "../lib/copytradeSources.js";
import { chainFeatures, crowdOf, patternLabel } from "../lib/copytradePatterns.js";
import { patternVerdict, runPatterns, storedPatterns } from "./copytradePatterns.js";
import { refreshContext } from "./copytradeContext.js";
import { exitPlan, runExitStudy } from "./copytradeExits.js";
import { closeSignals, sweepJournal } from "./learnerJournal.js";
import { journalChainBuy } from "./learnerBrain.js";
import type { SafetyFn } from "./learnerEntryChecks.js";
import { EXITS } from "../lib/exitSim.js";
import { hlLiveSummary } from "./copytradeHl.js";
import { timeMachineView } from "./timeMachine.js";
import { hlExecFromEnv } from "../integrations/hyperliquidTrade.js";
import type { RugVerdict } from "../lib/copytradeSources.js";
import type { AgentDefinition } from "./types.js";

const ID = "copytrade";
const START_KEY = "copytrade.start";
const WSOL = "So11111111111111111111111111111111111111112";

type PriceFn = (dexChainId: string, addresses: string[]) => Promise<Map<string, Price>>;
type Start = { day: string; solPrice: number | null };

const dayOf = (d: Date) => d.toISOString().slice(0, 10);
const eur = (n: number) => `${n >= 0 ? "+" : "-"}€${Math.abs(n).toFixed(2).replace(".", ",")}`;
const pct = (n: number) => `${n >= 0 ? "+" : ""}${(n * 100).toFixed(1).replace(".", ",")}%`;

async function solPriceNow(): Promise<number | null> {
  return (await fetchPrices("solana", [WSOL])).get(WSOL.toLowerCase())?.priceUsd ?? null;
}

/** Who each strategy follows: the newest FOMO leaderboard, plus the wallets and Hyperliquid traders that passed their check. */
async function followed(): Promise<Record<StrategyId, string[]>> {
  const latest = await db.copyTrader.findFirst({ orderBy: { day: "desc" }, select: { day: true } });
  const rows = latest ? await db.copyTrader.findMany({ where: { day: latest.day } }) : [];
  const f = followedBy(rows.map((r) => ({ ...r, window: r.window as BoardRow["window"] })));
  const s = await sourceSets().catch(() => ({ wallets: [] as string[], veryGood: [] as string[], hl: [] as string[] }));
  // Good wallets also count as "good traders" for the smart formula's confluence.
  return { ...f, smart: [...new Set([...f.smart, ...s.wallets])], smart_solo: s.veryGood, wallets: s.wallets, hl: s.hl };
}

/** The strategies that open no new paper trades (Jarne, 12 Dec): the setting when it exists, else the memecoin ones. */
export async function stoppedStrategies(): Promise<Set<string>> {
  return new Set((await getSetting<string[]>("copytrade.stopped")) ?? DEFAULT_STOPPED);
}

/** Daily: store today's 30-day and 7-day boards; the first run also starts the 21-day clock. */
export async function refreshBoard(deps: {
  board?: (w: "30d" | "7d") => Promise<BoardRow[]>;
  solPrice?: () => Promise<number | null>;
  now?: Date;
} = {}) {
  const board = deps.board ?? ((w) => fetchBoard(w, config.fomo.apiKey));
  const now = deps.now ?? new Date();
  const day = dayOf(now);
  let stored = 0;
  for (const w of ["30d", "7d"] as const) {
    for (const r of await board(w)) {
      await db.copyTrader.upsert({
        where: { day_window_userId: { day, window: w, userId: r.userId } },
        create: { day, window: w, rank: r.rank, userId: r.userId, handle: r.handle, pnlUsd: r.pnlUsd, trades: r.trades, solWallet: r.solWallet ?? null, evmWallet: r.evmWallet ?? null },
        update: { rank: r.rank, handle: r.handle, pnlUsd: r.pnlUsd, trades: r.trades, solWallet: r.solWallet ?? null, evmWallet: r.evmWallet ?? null },
      });
      stored++;
    }
  }
  if (!(await getSetting<Start>(START_KEY))) {
    const solPrice = await (deps.solPrice ?? solPriceNow)().catch(() => null);
    await setSetting(START_KEY, { day, solPrice } satisfies Start);
  }
  const f = await followed();
  return { stored, top10: f.top10.length, steady: f.steady.length };
}

async function priceOf(prices: PriceFn, chain: string, address: string): Promise<Price | null> {
  const c = dexChain(chain);
  if (!c) return null;
  return (await prices(c, [address])).get(address.toLowerCase()) ?? null;
}

/** One buy or sell from the feed: copy it into every strategy that follows the trader. */
export async function onTrade(
  t: FeedTrade,
  deps: { prices?: PriceFn; now?: Date; live?: LiveExec | null; source?: string; rug?: (mint: string) => Promise<RugVerdict>; safety?: SafetyFn } = {},
): Promise<string> {
  const source = deps.source ?? "fomo";
  const rug = deps.rug ?? rugcheck;
  const liveExec = async () => (deps.live !== undefined ? deps.live : (await isLive()) ? await realExec() : null);
  const prices = deps.prices ?? fetchPrices;
  const now = deps.now ?? new Date();
  const exists = await db.copyAlert.findUnique({ where: { eventId: t.eventId } });
  if (exists) return "al verwerkt";
  const alert = await db.copyAlert.create({
    data: { eventId: t.eventId, userId: t.userId, handle: t.handle, side: t.side, token: t.token, tokenAddress: t.tokenAddress, chain: t.chain, ts: t.ts, receivedAt: now, source },
  });
  const note = async (text: string, price?: Price | null) => {
    await db.copyAlert.update({ where: { id: alert.id }, data: { note: text, priceUsd: price?.priceUsd, liquidityUsd: price?.liquidityUsd, ageHours: price?.ageHours ?? null } });
    return text;
  };

  if (t.side === "buy") {
    const f = await followed();
    // 12 Dec: stopped strategies open nothing new; their open positions still close with the trader.
    const stopped = await stoppedStrategies();
    const strategies = STRATEGIES.filter((s) => !stopped.has(s.id) && f[s.id].includes(t.userId));
    // Every buy gets a price, also from traders we don't follow: the dashboard's "what if we copied everything" needs it.
    if (!dexChain(t.chain)) return note(`overgeslagen: ${t.chain} niet te prijzen`);
    const price = await priceOf(prices, t.chain, t.tokenAddress).catch(() => null);
    // The learning trader's journal (12 Dec): every priced buy, followed or not, with what was known at that moment.
    // It also judges the signal itself and, on "enter", buys it on paper in its own strategy (brain).
    const brain = price ? await journalChainBuy(t, price, now, source, rug, deps.safety).catch(() => null) : null;
    // The pattern strategy looks at every priced buy, followed trader or not (30 Nov).
    const pat = price ? await patternBuy(t, price, now, source, liveExec, rug).catch((err) => `patronen: fout ${(err as Error).message.slice(0, 80)}`) : null;
    if (!strategies.length) return note([pat ? `niet gevolgd; ${pat}` : "niet gevolgd", brain].filter(Boolean).join("; "), price);
    if (!price) return note("overgeslagen: geen prijs gevonden");
    let opened = 0;
    const skipped: string[] = [];
    let buyers = 1;
    let runUp: number | null = null;
    let verdict: RugVerdict | null = null;
    // RugCheck once per buy, only when a smart formula is about to buy a Solana coin.
    const safe = async () => {
      if (t.chain !== "solana") return { ok: true, reasons: [], score: null } as RugVerdict;
      verdict ??= await rug(t.tokenAddress);
      return verdict;
    };
    for (const s of strategies) {
      if (s.id === "smart") {
        const since = new Date(now.getTime() - SMART.windowHours * 3600_000);
        const earlier = await db.copyAlert.findMany({
          where: { tokenAddress: t.tokenAddress, side: "buy", receivedAt: { gte: since }, NOT: { eventId: t.eventId } },
          select: { userId: true, priceUsd: true, receivedAt: true },
        });
        const sig = smartSignal({ good: f.smart, buys: [...earlier, { userId: t.userId, priceUsd: price.priceUsd, receivedAt: now }], now,
          priceUsd: price.priceUsd, liquidityUsd: price.liquidityUsd, ageHours: price.ageHours ?? null });
        buyers = Math.max(buyers, sig.confluence);
        if (!sig.ok) { skipped.push(`smart: ${sig.reason}`); continue; }
        const firstPrice = earlier.filter((e) => e.priceUsd).sort((a, c) => a.receivedAt.getTime() - c.receivedAt.getTime())[0]?.priceUsd;
        if (firstPrice) runUp = price.priceUsd / firstPrice - 1;
        const v = await safe();
        if (!v.ok) { skipped.push(`smart: RugCheck: ${v.reasons.join(", ")}`); continue; }
        const already = await db.copyPosition.findFirst({ where: { strategy: "smart", tokenAddress: t.tokenAddress, closedAt: null } });
        if (already) { skipped.push("smart: zit er al in"); continue; }
      }
      if (s.id === "smart_solo") {
        // One very good trader is enough, but the coin must be safe: old enough, liquid and clean on RugCheck.
        if (price.ageHours != null && price.ageHours < SMART.minAgeHours) { skipped.push("smart_solo: coin jonger dan een dag"); continue; }
        if (price.liquidityUsd < SMART.minLiquidityUsd) { skipped.push("smart_solo: te weinig liquiditeit"); continue; }
        const v = await safe();
        if (!v.ok) { skipped.push(`smart_solo: RugCheck: ${v.reasons.join(", ")}`); continue; }
        const already = await db.copyPosition.findFirst({ where: { strategy: "smart_solo", tokenAddress: t.tokenAddress, closedAt: null } });
        if (already) { skipped.push("smart_solo: zit er al in"); continue; }
      }
      if (price.liquidityUsd < s.minLiquidityUsd) {
        skipped.push(`${s.id}: te weinig liquiditeit`);
        continue;
      }
      const open = await db.copyPosition.findFirst({ where: { strategy: s.id, userId: t.userId, tokenAddress: t.tokenAddress, closedAt: null } });
      if (open) {
        skipped.push(`${s.id}: zit er al in`);
        continue;
      }
      await db.copyPosition.create({
        data: {
          strategy: s.id, userId: t.userId, handle: t.handle, token: t.token, tokenAddress: t.tokenAddress, chain: t.chain, source,
          stakeEur: STAKE_EUR, entryPrice: buyPrice(price.priceUsd), openedAt: now, lastPrice: price.priceUsd, lastPriceAt: now,
          // What this buy rested on, for the certainty filter ("trades like this one").
          features: { buyers, liquidityUsd: price.liquidityUsd, ageHours: price.ageHours ?? null, runUp, rugcheck: verdict ? (verdict as RugVerdict).score : null, source },
        },
      });
      opened++;
    }
    if (pat) skipped.push(pat);
    if (brain) skipped.push(brain);
    return note(`gekocht in ${opened} strategie(ën)${skipped.length ? `; ${skipped.join(", ")}` : ""}`, price);
  }

  const open = await db.copyPosition.findMany({ where: { userId: t.userId, tokenAddress: t.tokenAddress, closedAt: null } });
  const price = await priceOf(prices, t.chain, t.tokenAddress).catch(() => null);
  if (price) await closeSignals({ trader: t.userId, symbol: t.tokenAddress, priceUsd: price.priceUsd, at: now }).catch(() => 0);
  if (!open.length) return note("geen open positie", price);
  const exit = price?.priceUsd ?? open[0].lastPrice;
  if (exit == null) return note("verkoop gezien, maar geen prijs: blijft open tot de volgende prijsronde");
  for (const p of open) {
    await db.copyPosition.update({
      where: { id: p.id },
      data: { exitPrice: sellPrice(exit), closedAt: now, exitReason: price ? "trader verkocht" : "trader verkocht (laatste prijs)", lastPrice: exit, lastPriceAt: now },
    });
  }
  const exec = await liveExec();
  if (exec) await liveClose(open.map((p) => p.id), exec);
  return note(`verkocht in ${open.length} strategie(ën)`, price);
}

/**
 * The pattern strategy (30 Nov): buy on paper only when this buy falls in a confirmed winning pattern and in no
 * losing one, and the coin is clean on RugCheck. Real money follows only these trades, within the hard limits.
 */
async function patternBuy(t: FeedTrade, price: Price, now: Date, source: string, liveExec: () => Promise<LiveExec | null>, rug: (mint: string) => Promise<RugVerdict>): Promise<string | null> {
  const since = new Date(now.getTime() - 6 * 3600_000);
  const earlier = await db.copyAlert.findMany({
    where: { tokenAddress: t.tokenAddress, side: "buy", receivedAt: { gte: since }, NOT: { eventId: t.eventId } },
    select: { userId: true, priceUsd: true, receivedAt: true },
  });
  const crowd = crowdOf(earlier, { userId: t.userId, priceUsd: price.priceUsd, receivedAt: now });
  const base = chainFeatures({ chain: t.chain, liquidityUsd: price.liquidityUsd, ageHours: price.ageHours ?? null, ...crowd });
  const v = await patternVerdict(base, source === "fomo" ? t.userId : t.handle, now);
  if (!v.take) return v.avoided.length ? `patronen: niet, verliespatroon (${v.avoided.map(patternLabel).join("; ")})` : null;
  if (t.chain === "solana") {
    const r = await rug(t.tokenAddress);
    if (!r.ok) return `patronen: RugCheck: ${r.reasons.join(", ")}`;
  }
  if (await db.copyPosition.findFirst({ where: { strategy: "patterns", tokenAddress: t.tokenAddress, closedAt: null } })) return "patronen: zit er al in";
  const created = await db.copyPosition.create({
    data: {
      strategy: "patterns", userId: t.userId, handle: t.handle, token: t.token, tokenAddress: t.tokenAddress, chain: t.chain, source,
      stakeEur: STAKE_EUR, entryPrice: buyPrice(price.priceUsd), openedAt: now, lastPrice: price.priceUsd, lastPriceAt: now,
      features: { ...v.f, matched: v.matched, liquidityUsd: price.liquidityUsd, ageHours: price.ageHours ?? null, buyers: crowd.buyers, source },
    },
  });
  const exec = await liveExec();
  // Jarne, 30 Nov: €100 to start "whenever we find the actual good trades": real money only once this strategy has
  // passed the same test as every strategy on paper (100 closed trades, profit even at 5% costs).
  let live = "";
  if (exec) {
    const proof = decide(await db.copyPosition.findMany({ where: { strategy: "patterns", closedAt: { not: null } } }), null);
    live = proof.pass ? `; live: ${await liveOpen(created, exec)}` : `; live: wacht tot de patronen-strategie zich op papier bewezen heeft (${proof.reasons[0]})`;
  }
  return `patronen: gekocht (${v.matched.map(patternLabel).join("; ")})${live}`;
}

/** Every 30 minutes: price the open positions and close the ones whose time is up. */
export async function markOpen(deps: { prices?: PriceFn; now?: Date; live?: LiveExec | null } = {}) {
  const prices = deps.prices ?? fetchPrices;
  const now = deps.now ?? new Date();
  const open = await db.copyPosition.findMany({ where: { closedAt: null } });
  const byChain = new Map<string, Set<string>>();
  for (const p of open) {
    const c = dexChain(p.chain);
    if (c) byChain.set(c, (byChain.get(c) ?? new Set()).add(p.tokenAddress));
  }
  const known = new Map<string, Price>();
  for (const [c, addrs] of byChain) {
    const list = [...addrs];
    for (let i = 0; i < list.length; i += 30) for (const [k, v] of await prices(c, list.slice(i, i + 30))) known.set(k, v);
  }
  let marked = 0;
  let closed = 0;
  let unpriced = 0;
  for (const p of open) {
    const price = known.get(p.tokenAddress.toLowerCase())?.priceUsd;
    if (price == null) unpriced++;
    else marked++;
    const last = price ?? p.lastPrice;
    const why = timeExit(p.strategy as StrategyId, p.openedAt, now) ?? (price != null ? priceExit(p.strategy, p.entryPrice, price) : null);
    await db.copyPosition.update({
      where: { id: p.id },
      data: {
        ...(price != null ? { lastPrice: price, lastPriceAt: now } : {}),
        ...(why && last != null ? { exitPrice: sellPrice(last), closedAt: now, exitReason: why } : {}),
      },
    });
    if (why && last != null) closed++;
  }
  // Live trades follow their paper trade out (also catching up sells that failed before).
  const exec = deps.live !== undefined ? deps.live : (await db.copyLiveTrade.count({ where: { status: "open" } })) ? await realExec() : null;
  const liveSold = exec ? await liveCatchUp(exec) : 0;
  return { marked, closed, unpriced, ...(liveSold ? { liveSold } : {}) };
}

/** The evening report: today's trades, each strategy, SOL, health, and an honest assessment. */
export async function buildReport(deps: { now?: Date; solPrice?: () => Promise<number | null>; assess?: (facts: string) => Promise<string> } = {}) {
  const now = deps.now ?? new Date();
  const start = (await getSetting<Start>(START_KEY)) ?? { day: dayOf(now), solPrice: null };
  const dayNr = Math.floor((Date.parse(dayOf(now)) - Date.parse(start.day)) / 86_400_000) + 1;
  const since = new Date(now.getTime() - 24 * 3600_000);
  const positions = await db.copyPosition.findMany();
  const solNow = start.solPrice ? await (deps.solPrice ?? solPriceNow)().catch(() => null) : null;
  const solNowPct = solNow && start.solPrice ? solNow / start.solPrice - 1 : null;
  const lines: string[] = [`📈 Copy-trade op papier: dag ${dayNr} van ${TEST_DAYS}`, "Live gaan mag pas bij: 100+ gesloten trades, winst ook met 5% kosten, en beter dan SOL.", ""];

  const stopped = await stoppedStrategies();
  for (const s of STRATEGIES) {
    const r = summarize(positions, s.id, now);
    const n = positions.filter((p) => p.strategy === s.id).length;
    const total = r.realizedEur + r.unrealizedEur;
    lines.push(`• ${s.label}${stopped.has(s.id) ? " (gestopt: opent niets nieuws)" : ""}: vandaag ${r.openedToday} gekocht, ${r.closedToday} verkocht (${eur(r.todayEur)})`);
    lines.push(
      `  totaal ${eur(total)} op ${n} trades van €${STAKE_EUR}${n ? ` (${pct(total / (n * STAKE_EUR))})` : ""}, ${r.open} open` +
        `${r.winRate != null ? `, ${Math.round(r.winRate * 100)}% winnend` : ""}`,
    );
    if (r.best) lines.push(`  beste: ${r.best.token} van ${r.best.handle} ${eur(r.best.eur)}${r.worst ? ` · slechtste: ${r.worst.token} ${eur(r.worst.eur)}` : ""}`);
    const dec = decide(positions.filter((p) => p.strategy === s.id), solNowPct);
    lines.push(`  klaar voor live: ${dec.pass ? "ja ✓" : `nee (${dec.reasons.join("; ")})`}`);
  }

  lines.push("", solNowPct != null ? `SOL vasthouden: ${pct(solNowPct)} sinds de start` : "SOL vasthouden: nog geen vergelijking");

  const today = await db.copyAlert.findMany({ where: { receivedAt: { gte: since }, note: { startsWith: "gekocht" } }, orderBy: { receivedAt: "asc" }, take: 8 });
  const sold = await db.copyPosition.findMany({ where: { closedAt: { gte: since } }, orderBy: { closedAt: "asc" } });
  if (today.length || sold.length) {
    lines.push("", "Trades van vandaag:");
    for (const a of today) lines.push(`🟢 ${a.handle} kocht ${a.token} (${a.chain}) → ${a.note}`);
    const seen = new Set<string>();
    for (const p of sold) {
      const key = `${p.handle}:${p.tokenAddress}:${p.exitReason}`;
      if (seen.has(key) || seen.size >= 8) continue;
      seen.add(key);
      lines.push(`🔴 ${p.token} van ${p.handle} verkocht (${p.exitReason}): ${eur(pnlEur(p, p.exitPrice ?? p.entryPrice))}`);
    }
  }

  // 30 Nov: the new sources, the backtest and the real-money trades.
  const bySource = await db.copyAlert.groupBy({ by: ["source"], where: { receivedAt: { gte: since } }, _count: true }).catch(() => []);
  const sets = await sourceSets().catch(() => null);
  const bt = await backtestSummary().catch(() => null);
  const pats = await storedPatterns();
  if (pats?.report?.rules) {
    lines.push("", `Patronen (op ${pats.report.total} gesloten trades): ${pats.report.rules.take.length} bevestigde winstpatronen, ${pats.report.rules.avoid.length} bevestigde verliespatronen.` +
      (pats.report.rules.take.length ? ` Gevolgd: ${pats.report.rules.take.slice(0, 3).map(patternLabel).join("; ")}.` : " Nog geen winstpatroon: de patronen-strategie koopt nog niets."));
  }
  lines.push("", `Bronnen (24 uur): ${bySource.map((b) => `${b.source} ${b._count}`).join(", ") || "nog niets"}` +
    (sets ? `; gevolgd: ${sets.wallets.length} goede wallets, ${sets.hl.length} Hyperliquid-traders` : "") + `; Helius ${await creditsUsed(now)} van ${HELIUS_BUDGET} credits deze maand.`);
  if (bt && (bt.wallets.trades || bt.hl.trades)) {
    const line = (name: string, b: typeof bt.wallets) => b.trades
      ? `${name}: ${b.trades} trades over ${b.days} dagen van ${b.traders} traders, ${eur(b.totalEur)} op €${STAKE_EUR} per trade, ${Math.round((b.winRate ?? 0) * 100)}% winst, mediaan ${pct(b.median ?? 0)}`
      : `${name}: nog geen trades`;
    lines.push(`Backtest (verleden, na onze kosten): ${line("wallets", bt.wallets)} · ${line("Hyperliquid", bt.hl)}. Het verleden is geen belofte.`);
  }
  const liveTrades = await db.copyLiveTrade.findMany({ where: { OR: [{ openedAt: { gte: since } }, { closedAt: { gte: since } }, { status: "open" }] }, orderBy: { openedAt: "asc" } });
  lines.push(`Echt geld: live ${(await isLive()) ? "AAN" : "uit"}; walletsleutel ${await walletKeyStatus()}.`);
  const hlToday = (await hlLiveSummary()).filter((t) => now.getTime() - new Date(t.openedAt).getTime() < 86_400_000);
  lines.push(`Hyperliquid live: ${hlExecFromEnv() ? "gekoppeld" : "nog niet gekoppeld"}${hlToday.length ? `; vandaag ${hlToday.length} trade(s): ${hlToday.map((t) => `${t.side} ${t.coin} ${t.status === "closed" && t.eur != null ? `${t.eur >= 0 ? "+" : "−"}€${Math.abs(t.eur).toFixed(2)}` : t.status}`).join(", ")}` : ""}.`);
  for (const t of liveTrades) lines.push(`  💸 ${t.token} (na ${t.handle}): ${t.status === "open" ? "open" : t.status === "failed" ? `mislukt: ${t.note ?? ""}` : "verkocht"}${t.note && t.status === "open" ? ` (${t.note})` : ""}`);

  const alerts24 = await db.copyAlert.count({ where: { receivedAt: { gte: since } } });
  const last = await db.copyAlert.findFirst({ orderBy: { receivedAt: "desc" } });
  const unpriceable = await db.copyAlert.count({ where: { receivedAt: { gte: since }, note: { contains: "niet te prijzen" } } });
  const noPrice = await db.copyAlert.count({ where: { receivedAt: { gte: since }, note: { contains: "geen prijs" } } });
  const failed = await db.task.findMany({ where: { agentId: ID, status: { in: ["failed", "escalated"] }, updatedAt: { gte: since } }, select: { type: true, error: true } });
  const problems: string[] = [];
  if (!config.fomo.apiKey) problems.push("FOMO_API_KEY ontbreekt in Railway: zonder sleutel geen ranglijst en geen feed.");
  if (alerts24 === 0) problems.push("Geen enkele trade ontvangen in 24 uur. De verbinding wordt automatisch herstart; blijft dit zo, dan zoek ik het uit.");
  if (streamState.reconnects > 5) problems.push(`De verbinding met FOMO viel ${streamState.reconnects} keer weg (${streamState.lastError ?? "onbekend"}); ze werd telkens hersteld.`);
  for (const f of failed) problems.push(`Taak ${f.type} mislukt: ${(f.error ?? "").slice(0, 120)}. De Debug-agent probeert ze opnieuw.`);

  lines.push(
    "",
    `Gezondheid: ${alerts24} trades ontvangen in 24 uur${last ? `, laatste om ${last.receivedAt.toLocaleTimeString("nl-BE", { hour: "2-digit", minute: "2-digit", timeZone: config.timezone })}` : ""}; ` +
      `niet te prijzen: ${unpriceable}; zonder prijs: ${noPrice}.`,
  );
  lines.push(problems.length ? `⚠️ Problemen:\n${problems.map((p) => `- ${p}`).join("\n")}` : "Geen problemen.");

  const assess = deps.assess ?? defaultAssess;
  const view = await assess(lines.join("\n")).catch(() => "");
  if (view) lines.push("", `Mijn inschatting: ${view}`);
  if (dayNr >= TEST_DAYS) {
    lines.push(
      "",
      "De 3 weken zijn om. Zeg of we stoppen, langer testen, of live gaan met het minimumbedrag en een harde limiet. Live gaan vraag ik je apart, met goedkeuring.",
    );
  }
  return lines.join("\n");
}

const defaultAssess = (facts: string) =>
  askText({
    agentId: ID,
    purpose: "copy-trade dagrapport",
    model: config.models.cheap,
    effort: "low",
    maxTokens: 400,
    system:
      "Je beoordeelt een papieren copy-trade-test voor Jarne. Schrijf in het Nederlands, 2 à 3 nuchtere zinnen: gaat het goed of slecht, " +
      "is het al betekenisvol (te weinig trades = nog niets te zeggen), en wat valt op. Geen hype, geen beleggingsadvies.",
    prompt: facts,
  });

/** The daily paper report in one line: the test day, how many strategies are ready for live, problems. */
export function reportLine(text: string): string {
  const day = /dag (\d+) van (\d+)/.exec(text);
  const ready = (text.match(/klaar voor live: ja/g) ?? []).length;
  const total = (text.match(/klaar voor live:/g) ?? []).length;
  const problems = /⚠️ Problemen/.test(text);
  return `Copy-trade papier${day ? ` dag ${day[1]}/${day[2]}` : ""}: ${ready} van ${total} klaar voor live${problems ? " · ⚠️ problemen" : ""} → Copy-trade`;
}

export async function sendReport(deps: Parameters<typeof buildReport>[0] = {}) {
  const text = await buildReport(deps);
  await db.copyReport.create({ data: { day: dayOf(deps.now ?? new Date()), text } });
  // 12 Dec: one line in the evening digest; the full report stays on the dashboard (Copy-trade, Dagrapporten).
  await toDigest("trader", reportLine(text), { kind: "copytrade_report", key: "copytrade-report" });
  return { sent: true, health: text.split("\n").find((l) => l.startsWith("Gezondheid")) ?? "" };
}

/** The dashboard's view of the new sources (30 Nov): what comes in, who is followed, the backtest and "trades like this". */
async function sourcesView(positions: Awaited<ReturnType<typeof db.copyPosition.findMany>>, now: Date) {
  const since = new Date(now.getTime() - 24 * 3600_000);
  const bySource = await db.copyAlert.groupBy({ by: ["source"], where: { receivedAt: { gte: since } }, _count: true }).catch(() => []);
  const traders = await traderTable().catch(() => []);
  const bt = await backtestSummary().catch(() => null);
  // Sold paper trades with their features, plus the backtest's trades (whose feature is their source).
  const closed = positions.filter((p) => p.exitPrice != null).map((p) => ({ ret: pnlEur(p, p.exitPrice!) / p.stakeEur, features: (p.features ?? { source: p.source }) as Record<string, unknown> }));
  const fromBacktest = (bt?.trades ?? []).map((t) => ({ ret: t.ret, features: { source: t.source } }));
  return {
    sources: {
      last24h: Object.fromEntries(bySource.map((b) => [b.source, b._count])),
      wallets: traders.filter((t) => t.source !== "hyperliquid").length,
      goodWallets: traders.filter((t) => t.source !== "hyperliquid" && t.good).length,
      hl: traders.filter((t) => t.source === "hyperliquid").length,
      goodHl: traders.filter((t) => t.source === "hyperliquid" && t.good).length,
      heliusCredits: await creditsUsed(now),
      heliusBudget: HELIUS_BUDGET,
    },
    traders: traders.slice(0, 40).map((t) => ({ handle: t.handle, address: t.address, source: t.source, good: t.good, veryGood: t.veryGood, ...t.quality })),
    backtest: bt ? { at: bt.at, wallets: bt.wallets, hl: bt.hl } : null,
    certainty: certaintyGroups([...closed, ...fromBacktest] as never),
  };
}

/** The pattern study for the dashboard: the explanation, the strongest patterns each way, and every feature's groups. */
async function patternsView() {
  const s = await storedPatterns();
  if (!s?.report?.patterns) return null;
  const r = s.report;
  const slim = (p: (typeof r.patterns)[number]) => ({ label: p.label, dims: p.dims.length, n: p.n, winRate: p.winRate, eurPer10: p.eurPer10, median: p.median,
    discover: p.discover, check: p.check, confirmed: p.confirmed, rule: p.rule, verdict: p.verdict, explain: p.explain });
  const pick = (v: "win" | "lose") => r.patterns.filter((p) => p.verdict === v).sort((a, b) => Number(b.rule) - Number(a.rule) || Number(b.confirmed) - Number(a.confirmed)).slice(0, 8).map(slim);
  return {
    at: s.at, summary: s.summary, total: r.total, enough: r.enough, baseline: r.baseline, checkFrom: r.checkFrom, sources: s.sources,
    take: r.rules.take.map(patternLabel), avoid: r.rules.avoid.map(patternLabel), win: pick("win"), lose: pick("lose"), perDim: r.perDim,
    history: s.history ?? {}, changes: s.changes ?? { new: [], dropped: [], back: [] },
    exits: await exitPlan().catch(() => null),
    exitLabels: Object.fromEntries(Object.entries(EXITS).map(([k, v]) => [k, v.label])),
  };
}

async function liveSummary() {
  const exec = await realExec().catch(() => null);
  const trades = await db.copyLiveTrade.findMany({ orderBy: { openedAt: "desc" }, take: 30 });
  let walletEur: number | null = null;
  if (exec) walletEur = await exec.walletEur().catch(() => null);
  const eur = (l: string | null) => (exec && l ? exec.solToEur(l) : null);
  return {
    on: await isLive(),
    address: exec?.address ?? null,
    walletEur,
    trades: trades.map((t) => ({ token: t.token, handle: t.handle, status: t.status, openedAt: t.openedAt, closedAt: t.closedAt,
      eur: t.status === "closed" && eur(t.solOut) != null && eur(t.solIn) != null ? eur(t.solOut)! - eur(t.solIn)! : null, txIn: t.txIn, txOut: t.txOut, note: t.note })),
    // Hyperliquid (30 Nov): connected when the API wallet key and account are in Railway.
    hl: { connected: hlExecFromEnv() != null, trades: await hlLiveSummary() },
  };
}

/** The stored evening reports, newest first (text left out: download one by id). */
export async function listReports() {
  return db.copyReport.findMany({ orderBy: { createdAt: "desc" }, select: { id: true, day: true, createdAt: true } });
}

let reportCache: { at: number; data: unknown } | null = null;
const loggedOutliers = new Set<string>();

/** Everything the dashboard shows: each strategy, the latest paper trades, and "what if we had copied every trade". */
export async function copyTradeReport(deps: { prices?: PriceFn; now?: Date } = {}) {
  const now = deps.now ?? new Date();
  if (!deps.now && reportCache && Date.now() - reportCache.at < 5 * 60_000) return reportCache.data;
  const prices = deps.prices ?? fetchPrices;
  const start = (await getSetting<Start>(START_KEY)) ?? { day: dayOf(now), solPrice: null };
  const dayNr = Math.floor((Date.parse(dayOf(now)) - Date.parse(start.day)) / 86_400_000) + 1;
  const positions = await db.copyPosition.findMany({ orderBy: { openedAt: "desc" } });
  const sol = start.solPrice ? await solPriceNow().catch(() => null) : null;
  const solPct = sol && start.solPrice ? sol / start.solPrice - 1 : null;
  const stopped = await stoppedStrategies();
  const strategies = STRATEGIES.map((st) => {
    const r = summarize(positions, st.id, now);
    const n = positions.filter((p) => p.strategy === st.id).length;
    const total = r.realizedEur + r.unrealizedEur;
    return { id: st.id, label: st.label, stopped: stopped.has(st.id) ? STOP_REASON : null, trades: n, open: r.open, totalEur: total, pct: n ? total / (n * STAKE_EUR) : null, winRate: r.winRate,
             best: r.best && { token: r.best.token, handle: r.best.handle, eur: r.best.eur }, worst: r.worst && { token: r.worst.token, handle: r.worst.handle, eur: r.worst.eur },
             decision: decide(positions.filter((p) => p.strategy === st.id), solPct) };
  });
  const recent = positions.slice(0, 40).map((p) => ({
    strategy: p.strategy, handle: p.handle, token: p.token, chain: p.chain, openedAt: p.openedAt, closedAt: p.closedAt, exitReason: p.exitReason,
    eur: p.exitPrice != null ? pnlEur(p, p.exitPrice) : p.lastPrice != null ? pnlEur(p, exitAt(p, p.lastPrice)) : null,
  }));

  const alerts = await db.copyAlert.findMany({ select: { userId: true, handle: true, side: true, token: true, tokenAddress: true, chain: true, priceUsd: true, receivedAt: true } });
  const w = whatIfAll(alerts);
  // Value the still-open what-if trades at today's price.
  const byChain = new Map<string, Set<string>>();
  for (const o of w.open) { const c = dexChain(o.chain); if (c) byChain.set(c, (byChain.get(c) ?? new Set()).add(o.tokenAddress)); }
  const now$ = new Map<string, number>();
  for (const [c, set] of byChain) {
    const list = [...set];
    for (let i = 0; i < list.length; i += 30) {
      try { for (const [k, v] of await prices(c, list.slice(i, i + 30))) now$.set(k, v.priceUsd); } catch { /* unpriced stays out */ }
    }
  }
  // 22 Dec (audit): the venue's own costs (whatIfValue), and a result above 100x (a mispriced memecoin) is left out and logged.
  const outliers = [...w.outliers.map((o) => o.token)];
  const openValued = w.open.map((o) => {
    const pr = now$.get(o.tokenAddress.toLowerCase());
    const eur = pr != null ? whatIfValue(o, pr) : null;
    if (pr != null && eur == null) outliers.push(o.token);
    return { ...o, eur };
  });
  const newOutliers = outliers.filter((t) => !loggedOutliers.has(t));
  if (newOutliers.length) {
    for (const t of newOutliers) loggedOutliers.add(t);
    await agentLogger(ID).warn(`What-if: ${newOutliers.length} resultaat/resultaten boven ${MAX_WHATIF_X}x weggelaten (verkeerde prijs): ${[...new Set(newOutliers)].join(", ")}`).catch(() => undefined);
  }
  const unrealized = openValued.reduce((s2, o) => s2 + (o.eur ?? 0), 0);
  const sorted = [...w.closed].sort((a, b) => b.eur - a.eur);

  const data = {
    day: dayNr, days: TEST_DAYS, startedOn: start.day,
    feed: { total: alerts.length, last24h: alerts.filter((a) => now.getTime() - a.receivedAt.getTime() < 86_400_000).length },
    strategies, recent,
    whatIfAll: {
      trades: w.opened, closed: w.closed.length, open: w.open.length, unpriced: openValued.filter((o) => o.eur == null).length, outliers: [...new Set(outliers)],
      realizedEur: w.realizedEur, unrealizedEur: unrealized, totalEur: w.realizedEur + unrealized,
      stakedEur: w.opened * STAKE_EUR, winRate: w.winRate,
      best: sorted.slice(0, 3).map((c) => ({ token: c.token, handle: c.handle, eur: c.eur })),
      // Every what-if trade on its own line (newest first): coin, trader, open or sold, result in euro and percent of the €10.
      list: [
        ...w.closed.map((c) => ({ token: c.token, handle: c.handle, chain: c.chain, openedAt: c.openedAt, closedAt: c.closedAt, status: "verkocht", eur: c.eur, pct: c.eur / STAKE_EUR })),
        ...openValued.map((o) => ({ token: o.token, handle: o.handle, chain: o.chain, openedAt: o.openedAt, closedAt: null, status: "open", eur: o.eur, pct: o.eur == null ? null : o.eur / STAKE_EUR })),
      ].sort((a, b) => b.openedAt.getTime() - a.openedAt.getTime()).slice(0, 80),
      worst: sorted.slice(-3).reverse().map((c) => ({ token: c.token, handle: c.handle, eur: c.eur })),
    },
    solPct,
    live: { ...(await liveSummary()), keyStatus: await walletKeyStatus() },
    ...(await sourcesView(positions, now)),
    patterns: await patternsView(),
    // 16 Dec: the time machine (observe only): average take-profit odds per strategy and the odds of each trade.
    timeMachine: await timeMachineView(now).catch(() => null),
  };
  if (!deps.now) reportCache = { at: Date.now(), data };
  return data;
}

/**
 * Every 20 seconds while real money is in a trade: price the coins and close at take-profit, stop-loss or time
 * (paper and live together). The half-hourly round is too slow for small coins.
 */
export async function fastLiveCheck(deps: { prices?: PriceFn; now?: Date; live?: LiveExec | null } = {}) {
  const open = await db.copyLiveTrade.findMany({ where: { status: "open" }, select: { paperPositionId: true } });
  if (!open.length) return { checked: 0, closed: 0 };
  const prices = deps.prices ?? fetchPrices;
  const now = deps.now ?? new Date();
  const paper = await db.copyPosition.findMany({ where: { id: { in: open.map((o) => o.paperPositionId) }, closedAt: null } });
  const known = paper.length ? await prices("solana", [...new Set(paper.map((p) => p.tokenAddress))]) : new Map<string, Price>();
  const closedIds: string[] = [];
  for (const p of paper) {
    const price = known.get(p.tokenAddress.toLowerCase())?.priceUsd;
    const why = (price != null ? priceExit(p.strategy, p.entryPrice, price) : null) ?? timeExit(p.strategy as StrategyId, p.openedAt, now);
    const last = price ?? p.lastPrice;
    if (!why || last == null) continue;
    await db.copyPosition.update({ where: { id: p.id }, data: { exitPrice: sellPrice(last), closedAt: now, exitReason: why, lastPrice: last, lastPriceAt: now } });
    closedIds.push(p.id);
  }
  const exec = deps.live !== undefined ? deps.live : await realExec();
  // Also sells live trades whose paper trade already closed elsewhere (a sell that failed before).
  const sold = exec ? await liveCatchUp(exec) : 0;
  return { checked: paper.length, closed: closedIds.length, sold };
}

/** While the business is parked, live trading must be off: switches it off if a stale setting still says on. */
export async function keepLiveOff(): Promise<boolean> {
  if (!(await isLive())) return false;
  await stopLive();
  return true;
}

/** Started by the server: the live feed (only with a key, and only while the copy-trade business is active). */
export function startCopyFeed(): () => void {
  const log = agentLogger(ID);
  let busy = false;
  const fast = setInterval(async () => {
    if (busy) return;
    busy = true;
    try {
      await fastLiveCheck();
    } catch (err) {
      await log.warn(`Copy-trade snelle controle mislukt: ${(err as Error).message}`).catch(() => undefined);
    } finally {
      busy = false;
    }
  }, 20_000);
  // Parked (Jarne, 22 Dec): no FOMO feed, and real money stays off. The 20-second check above keeps running: it only acts
  // when a live trade is still open, and then only sells.
  const parked = !isActiveBusiness("copy-trade");
  if (parked) void keepLiveOff().catch((e: Error) => log.warn(`Copy-trade geparkeerd, live-stand nakijken mislukt: ${e.message}`));
  const stopFeed = config.fomo.apiKey && !parked ? startFeed(config.fomo.apiKey, async (t) => void (await onTrade(t)), (m) => void log.warn(m)) : () => {};
  return () => {
    clearInterval(fast);
    stopFeed();
  };
}

export const copyTradeAgent: AgentDefinition = {
  id: ID,
  name: "Copy-trader (papier)",
  phase: 1,
  businessId: "copy-trade",
  description:
    "Volgt de beste traders (FOMO, goede wallets op de blockchain en Hyperliquid) op papier, vergelijkt de strategieën met gewoon SOL vasthouden en stuurt elke avond een rapport. Live met echt geld alleen na jouw akkoord.",
  dependsOn: ["database", "telegram"],
  handlers: {
    board: async (_p, ctx) => {
      const r = await refreshBoard();
      await ctx.log.info(`Copy-trade: ranglijsten bewaard (${r.stored} rijen), top 10 ${r.top10}, stabiel ${r.steady}`, undefined, ctx.taskId);
      return r;
    },
    // 12 Dec: the learning trader's journal closes signals nobody sold within 7 days in the same round.
    mark: async () => ({ ...(await markOpen()), journal: await sweepJournal().catch((e: Error) => ({ error: e.message.slice(0, 120) })) }),
    // Runs beside the queue (it can take minutes); its result appears in the log as "Bronnen vernieuwd".
    sources_refresh: async (_p, ctx) => startRefresh((m) => ctx.log.info(m)),
    wallet_poll: async () => pollWallets(),
    hl_poll: async () => pollHl(),
    // 1 Dec: which way of selling the patterns strategy uses, tested on the backtest trades every morning.
    exits: async (_p, ctx) => {
      const r = await runExitStudy({ pauseMs: 700 });
      await ctx.log.info(`Verkoopmanieren getest op ${r.trades} backtest-trades (${r.coins} coins): de patronen-strategie gebruikt nu "${EXITS[r.plan].label}" (op basis van ${r.basis === "patronen" ? "de trades in de winstpatronen" : "alle trades"})${r.errors.length ? `; problemen: ${r.errors.slice(0, 3).join(" · ")}` : ""}`, r, ctx.taskId);
      return r;
    },
    // 1 Dec: BTC trend, market mood and funding for the coins the Hyperliquid traders trade most (free public data).
    context: async (_p, ctx) => {
      const bt = (await getSetting<{ trades: { coin?: string; source: string }[] }>("copytrade.backtest"))?.trades ?? [];
      const count = new Map<string, number>();
      for (const t of bt) if (t.source === "hyperliquid" && t.coin) count.set(t.coin, (count.get(t.coin) ?? 0) + 1);
      for (const p of await db.copyPosition.findMany({ where: { chain: "hyperliquid", closedAt: null }, select: { tokenAddress: true } })) count.set(p.tokenAddress, 1e9);
      const coins = [...count.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c);
      const r = await refreshContext({ coins, pauseMs: 700 });
      if (r.errors.length) await ctx.log.warn(`Marktcontext: ${r.errors.slice(0, 4).join(" · ")}`, undefined, ctx.taskId);
      return r;
    },
    patterns: async (_p, ctx) => {
      const r = await runPatterns();
      await ctx.log.info(`Patronen bekeken: ${r.total} gesloten trades, ${r.take} winstregels, ${r.avoid} verliesregels${r.enough ? "" : " (nog te weinig trades voor regels)"}; nieuw: ${r.changes.new.length}, vervallen: ${r.changes.dropped.length}, terug: ${r.changes.back.length}`, r, ctx.taskId);
      if (r.aiError) await ctx.log.warn(`Patronen: AI-uitleg lukte niet (${r.aiError}); de cijfers staan er zonder uitleg`, undefined, ctx.taskId);
      return r;
    },
    live_request: async () => {
      const exec = await realExec(true); // makes the wallet the first time
      if (!exec) return { skipped: "geen wallet" };
      return requestLive(exec);
    },
    live_stop: async () => ({ message: await stopLive() }),
    report: async (_p, ctx) => {
      const r = await sendReport();
      await ctx.log.info(`Copy-trade: rapport verstuurd. ${r.health}`, undefined, ctx.taskId);
      return r;
    },
  },
  taskInfo: {
    board: "Elke ochtend de FOMO-ranglijsten (30 en 7 dagen) ophalen en kiezen wie we volgen",
    mark: "Elk half uur de open papieren trades prijzen en sluiten wanneer hun tijd om is",
    sources_refresh: "Elke ochtend de geschiedenis van de wallets en Hyperliquid-traders lezen, de goede kiezen en de backtest maken",
    wallet_poll: "Elke 5 minuten de nieuwe trades van de goede wallets meenemen",
    patterns: "Twee keer per dag alle gesloten trades (winst én verlies) doorzoeken op patronen; alleen bevestigde winstpatronen worden gevolgd",
    hl_poll: "Elke 5 minuten de nieuwe trades van de goede Hyperliquid-traders meenemen (op papier)",
    exits: "Elke ochtend 5 manieren van verkopen testen op de backtest-trades (mee met de trader, winstdoel/stop-loss, meeschuivende stop, minstens 24 uur, hoogstens 4 uur); de patronen-strategie gebruikt de beste",
    context: "Elk uur de markt rond de trades bijwerken: BTC-trend en onrust, de Fear & Greed-stemming en de funding per coin (gratis openbare data)",
    report: "Elke avond het rapport op Telegram: trades, resultaat per strategie, SOL, problemen en een inschatting",
    live_request: "Jou om akkoord vragen om live te handelen met echt geld (€2 per trade, harde grenzen)",
    live_stop: "Live handelen meteen stoppen (zelfde als /stoptrading)",
  },
  chatTasks: ["board", "report", "sources_refresh", "patterns", "exits", "context", "live_request", "live_stop"],
  maxAttempts: { exits: 2, context: 1, patterns: 2, board: 3, mark: 2, report: 2, sources_refresh: 2, wallet_poll: 1, hl_poll: 1 },
};
