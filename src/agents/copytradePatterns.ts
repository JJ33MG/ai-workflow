// The copy-trade agent's pattern study (Jarne, 30 Nov): every closed trade it knows (the backtest of the good wallets
// and Hyperliquid traders, and the copy-everything feed), wins and losses alike, searched for what winners and
// losers have in common. Confirmed patterns become the rules of the "patterns" strategy; real money follows only that.
import { db, getSetting, setSetting } from "../db.js";
import { config } from "../config.js";
import { askText } from "../lib/claude.js";
import { COST, pnlEur } from "../lib/copytrade.js";
import {
  type PatternReport, type RuleHistory, type Rules, type Sample, feedSamples, patternLabel, trackRules, traderFeatures, findPatterns, hlFeatures, matchRules, sampleDay, sampleHour, withCommonFeatures,
} from "../lib/copytradePatterns.js";
import type { BacktestTrade } from "./copytradeSources.js";
import { contextFeatures } from "../lib/marketContext.js";
import { loadContext } from "./copytradeContext.js"; // type only: no import cycle at runtime
import { timeMachineEvidence } from "./timeMachineEvidence.js";

const KEY = "copytrade.patterns";
const BACKTEST_KEY = "copytrade.backtest";
const HISTORY_KEY = "copytrade.ruleHistory";

export interface StoredPatterns {
  at: string;
  summary: string;
  report: Omit<PatternReport, "patterns"> & { patterns: PatternReport["patterns"] };
  /** Each trader's record over all their closed trades, for new trades: plus | min | nieuw. */
  traders: Record<string, string>;
  sources: { backtest: number; feed: number };
  /** Every rule ever found, re-checked each run (Jarne, 1 Dec). */
  history?: RuleHistory;
  /** What changed in this run: new rules, rules that stopped holding, rules that came back. */
  changes?: { new: string[]; dropped: string[]; back: string[] };
}

/** Per rule: the returns of the patterns strategy's closed paper trades that were taken under it. */
async function paperByRule(): Promise<Record<string, number[]>> {
  const closed = await db.copyPosition.findMany({ where: { strategy: "patterns", closedAt: { not: null }, exitPrice: { not: null } } });
  const out: Record<string, number[]> = {};
  for (const p of closed) {
    const matched = ((p.features as { matched?: string[] } | null)?.matched ?? []);
    const ret = pnlEur(p, p.exitPrice!) / p.stakeEur;
    for (const key of matched) (out[key] ??= []).push(ret);
  }
  return out;
}

/** All closed trades as samples: the backtest (wallets and Hyperliquid) and the FOMO feed (copy everything). */
export async function buildSamples(): Promise<{ samples: Sample[]; backtest: number; feed: number }> {
  const bt = (await getSetting<{ trades: BacktestTrade[] }>(BACKTEST_KEY))?.trades ?? [];
  // 1 Dec: the market around each trade and the trader's own conviction and form, from data before that moment only.
  const ctx = (await loadContext()) ?? { btc: [] };
  const byTrader = new Map<string, { ret: number; usd?: number; closedAt: Date }[]>();
  for (const t of bt) (byTrader.get(t.trader) ?? byTrader.set(t.trader, []).get(t.trader)!).push({ ret: t.ret, usd: t.usd, closedAt: new Date(t.closedAt) });
  // Wallet and Hyperliquid trades are in the backtest already; the feed adds what FOMO's traders did.
  const alerts = await db.copyAlert.findMany({
    where: { source: "fomo" },
    select: { userId: true, side: true, tokenAddress: true, token: true, chain: true, priceUsd: true, liquidityUsd: true, ageHours: true, receivedAt: true },
  });
  // The coin's name (12 Dec, for the journal): a wallet trade knows only its mint; FOMO's feed often knows its name.
  const names = new Map(alerts.filter((a) => a.token && !a.token.endsWith("…")).map((a) => [a.tokenAddress.toLowerCase(), a.token]));
  const fromBacktest: Sample[] = bt.map((t) => {
    const openedAt = new Date(t.openedAt);
    const hl = t.source === "hyperliquid" && t.coin && t.side;
    const label = t.coin ? (t.source === "hyperliquid" ? t.coin : names.get(t.coin.toLowerCase())) : undefined;
    return {
      ret: t.ret, openedAt, closedAt: new Date(t.closedAt), trader: t.trader,
      ...(t.coin ? { symbol: t.coin } : {}), ...(label ? { label } : {}),
      f: {
        ...(hl ? hlFeatures(t.coin!, t.side!) : { market: t.source === "hyperliquid" ? "hyperliquid" : "solana" }),
        ...contextFeatures(ctx, openedAt, hl ? { coin: t.coin, side: t.side } : undefined),
        ...traderFeatures(byTrader.get(t.trader) ?? [], t.usd, openedAt),
      },
    };
  });
  const fromFeed = feedSamples(alerts, COST).map((x) => ({ ...x, f: { ...x.f, ...contextFeatures(ctx, x.openedAt) } }));
  return { samples: withCommonFeatures([...fromBacktest, ...fromFeed]), backtest: fromBacktest.length, feed: fromFeed.length };
}

const pctTxt = (x: number) => `${Math.round(x * 100)}%`;
const eurTxt = (x: number) => `${x >= 0 ? "+" : "−"}€${Math.abs(x).toFixed(2)}`;

/** The plain facts the explanation rests on; also the fallback when the AI is not available. */
export function factsOf(r: PatternReport): string[] {
  const lines = [
    `${r.total} gesloten trades bekeken. Gemiddeld: ${pctTxt(r.baseline.winRate)} met winst, ${eurTxt(r.baseline.mean * 10)} per €10.`,
  ];
  if (!r.enough) lines.push(`Nog te weinig trades (minder dan 100) om regels te maken.`);
  const win = r.patterns.filter((p) => p.verdict === "win" && p.rule).slice(0, 5);
  const lose = r.patterns.filter((p) => p.verdict === "lose" && p.rule).slice(0, 5);
  for (const p of win) lines.push(`WINSTREGEL: ${p.explain}`);
  for (const p of lose) lines.push(`VERLIESREGEL: ${p.explain}`);
  for (const p of r.patterns.filter((x) => x.confirmed && !x.rule).slice(0, 3)) lines.push(`AANWIJZING (geen regel): ${p.explain}`);
  if (!win.length) lines.push("Nog geen bevestigd winstpatroon: er gaat dus niets live.");
  const hold = r.perDim.find((d) => d.dim === "hold");
  if (hold) lines.push(`Per houdtijd: ${hold.rows.map((x) => `${x.label} ${x.n}× gem. ${eurTxt(x.mean * 10)}`).join("; ")}.`);
  return lines;
}

/** What the re-check of all earlier rules found, for the report and the explanation. */
export function historyFacts(t: ReturnType<typeof trackRules>): string[] {
  const all = Object.entries(t.history);
  const lines = [`Geheugen: ${all.length} regel(s) ooit gevonden, ${all.filter(([, h]) => h.active).length} houden nu nog stand.`];
  if (t.changes.new.length) lines.push(`NIEUW deze keer: ${t.changes.new.map(patternLabel).join("; ")}.`);
  if (t.changes.back.length) lines.push(`TERUG (hield weer stand): ${t.changes.back.map(patternLabel).join("; ")}.`);
  if (t.changes.dropped.length) lines.push(`VERVALLEN (houdt niet meer stand): ${t.changes.dropped.map((k) => `${patternLabel(k)} (${t.history[k].lastStatus})`).join("; ")}.`);
  for (const [k, h] of all) if (h.paper?.n) lines.push(`Papieren trades onder ${patternLabel(k)}: ${h.paper.wins} van ${h.paper.n} met winst, ${h.paper.eur >= 0 ? "+" : "−"}€${Math.abs(h.paper.eur).toFixed(2)}.`);
  return lines;
}

const defaultExplain = (facts: string) =>
  askText({
    agentId: "copytrade",
    purpose: "copy-trade patronen uitleggen",
    model: config.models.cheap,
    effort: "low",
    // The model's thinking counts too: 2,000 was cut off on 21 Dec (the answer itself is about 120 words).
    maxTokens: 4000,
    system:
      "Je legt Jarne in het Nederlands uit welke patronen de copy-trade-agent vond in zijn gesloten papieren trades. Hoogstens 5 korte, nuchtere zinnen (samen onder 120 woorden): " +
      "wat nieuw is, wat niet meer standhoudt, " +
      "wat werkt, wat niet, en waarom dat logisch kan zijn (bv. kleine nieuwe coins = rugpulls, grote coins = minder kosten). Gebruik alleen de cijfers " +
      "die je krijgt, verzin niets, noem altijd hoeveel trades het zijn, en zeg het als er nog te weinig is. Geen beleggingsadvies.",
    prompt: facts,
  });

export async function runPatterns(deps: { explain?: (facts: string) => Promise<string>; samples?: Awaited<ReturnType<typeof buildSamples>> } = {}) {
  const s = deps.samples ?? (await buildSamples());
  const r = findPatterns(s.samples);
  // Every run: search all combinations anew (findPatterns) AND re-check every rule ever found on all data.
  const at = new Date().toISOString();
  const tracked = trackRules((await getSetting<RuleHistory>(HISTORY_KEY)) ?? {}, r.enough ? r.patterns : [], at, await paperByRule());
  // 16 Dec: the time machine's weekly study on the patterns strategy's own paper trades, as evidence for the explanation.
  const tm = await timeMachineEvidence("patterns").catch(() => null);
  const facts = [...factsOf(r), ...historyFacts(tracked), ...(tm ? [tm] : [])];
  let aiError: string | undefined;
  const ai = await (deps.explain ?? defaultExplain)(facts.join("\n")).catch((err: Error) => { aiError = err.message.slice(0, 160); return ""; });
  // Without the AI the plain facts are the explanation: nothing invented either way.
  const summary = ai.trim() || facts.slice(0, 3).join(" ");
  const traders: Record<string, string> = {};
  const byTrader = new Map<string, number[]>();
  for (const x of s.samples) byTrader.set(x.trader, [...(byTrader.get(x.trader) ?? []), x.ret]);
  for (const [t, rets] of byTrader) traders[t] = rets.length < 5 ? "nieuw" : rets.reduce((a, b) => a + b, 0) > 0 ? "plus" : "min";
  // The dashboard needs the strongest patterns and every rule, not all thousand pairs.
  const keep = new Set([...r.rules.take, ...r.rules.avoid]);
  const patterns = r.patterns.filter((p, i) => keep.has(p.key) || (p.verdict !== "unclear" && i < 60)).slice(0, 80);
  const stored: StoredPatterns = {
    at, summary, report: { ...r, patterns }, traders, sources: { backtest: s.backtest, feed: s.feed }, history: tracked.history, changes: tracked.changes,
  };
  await setSetting(KEY, stored);
  await setSetting(HISTORY_KEY, tracked.history);
  return { total: r.total, take: r.rules.take.length, avoid: r.rules.avoid.length, enough: r.enough, summary, aiError, changes: tracked.changes };
}

export async function storedPatterns(): Promise<StoredPatterns | null> {
  return getSetting<StoredPatterns>(KEY);
}

/** The features of a trade that opens now, as the pattern rules know them. */
export function tradeFeatures(base: Record<string, string>, trader: string, now: Date, traders: Record<string, string>) {
  return { ...base, hour: sampleHour(now), day: sampleDay(now), trader: traders[trader] ?? "nieuw" };
}

/**
 * Whether a new trade falls in a confirmed winning pattern (and in no losing one), with the features it was judged on:
 * its own, the market right now (1 Dec) and, when known, the trader's conviction and form.
 */
export async function patternVerdict(base: Record<string, string>, trader: string, now: Date, stored?: StoredPatterns | null,
  extra: { coin?: string; side?: string; prior?: { ret: number; usd?: number; closedAt: Date }[]; usd?: number } = {}) {
  const p = stored === undefined ? await storedPatterns() : stored;
  const rules: Rules = p?.report.rules ?? { take: [], avoid: [] };
  const ctx = await loadContext().catch(() => null);
  const f = {
    ...tradeFeatures(base, trader, now, p?.traders ?? {}),
    ...(ctx ? contextFeatures(ctx, now, extra.coin && extra.side ? { coin: extra.coin, side: extra.side } : undefined) : {}),
    ...(extra.prior ? traderFeatures(extra.prior, extra.usd, now) : {}),
  };
  return { ...matchRules(f, rules), f };
}
