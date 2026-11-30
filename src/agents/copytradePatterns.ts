// The copy-trade agent's pattern study (Jarne, 30 Nov): every closed trade it knows (the backtest of the good wallets
// and Hyperliquid traders, and the copy-everything feed), wins and losses alike, searched for what winners and
// losers have in common. Confirmed patterns become the rules of the "patterns" strategy; real money follows only that.
import { db, getSetting, setSetting } from "../db.js";
import { config } from "../config.js";
import { askText } from "../lib/claude.js";
import { COST } from "../lib/copytrade.js";
import {
  type PatternReport, type Rules, type Sample, feedSamples, findPatterns, hlFeatures, matchRules, sampleDay, sampleHour, withCommonFeatures,
} from "../lib/copytradePatterns.js";
import type { BacktestTrade } from "./copytradeSources.js"; // type only: no import cycle at runtime

const KEY = "copytrade.patterns";
const BACKTEST_KEY = "copytrade.backtest";

export interface StoredPatterns {
  at: string;
  summary: string;
  report: Omit<PatternReport, "patterns"> & { patterns: PatternReport["patterns"] };
  /** Each trader's record over all their closed trades, for new trades: plus | min | nieuw. */
  traders: Record<string, string>;
  sources: { backtest: number; feed: number };
}

/** All closed trades as samples: the backtest (wallets and Hyperliquid) and the FOMO feed (copy everything). */
export async function buildSamples(): Promise<{ samples: Sample[]; backtest: number; feed: number }> {
  const bt = (await getSetting<{ trades: BacktestTrade[] }>(BACKTEST_KEY))?.trades ?? [];
  const fromBacktest: Sample[] = bt.map((t) => ({
    ret: t.ret, openedAt: new Date(t.openedAt), closedAt: new Date(t.closedAt), trader: t.trader,
    f: t.source === "hyperliquid" && t.coin && t.side ? hlFeatures(t.coin, t.side) : { market: t.source === "hyperliquid" ? "hyperliquid" : "solana" },
  }));
  // Wallet and Hyperliquid trades are in the backtest already; the feed adds what FOMO's traders did.
  const alerts = await db.copyAlert.findMany({
    where: { source: "fomo" },
    select: { userId: true, side: true, tokenAddress: true, chain: true, priceUsd: true, liquidityUsd: true, ageHours: true, receivedAt: true },
  });
  const fromFeed = feedSamples(alerts, COST);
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

const defaultExplain = (facts: string) =>
  askText({
    agentId: "copytrade",
    purpose: "copy-trade patronen uitleggen",
    model: config.models.cheap,
    effort: "low",
    maxTokens: 1200,
    system:
      "Je legt Jarne in het Nederlands uit welke patronen de copy-trade-agent vond in zijn gesloten papieren trades. 3 à 5 korte, nuchtere zinnen: " +
      "wat werkt, wat niet, en waarom dat logisch kan zijn (bv. kleine nieuwe coins = rugpulls, grote coins = minder kosten). Gebruik alleen de cijfers " +
      "die je krijgt, verzin niets, noem altijd hoeveel trades het zijn, en zeg het als er nog te weinig is. Geen beleggingsadvies.",
    prompt: facts,
  });

export async function runPatterns(deps: { explain?: (facts: string) => Promise<string>; samples?: Awaited<ReturnType<typeof buildSamples>> } = {}) {
  const s = deps.samples ?? (await buildSamples());
  const r = findPatterns(s.samples);
  const facts = factsOf(r);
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
  const stored: StoredPatterns = { at: new Date().toISOString(), summary, report: { ...r, patterns }, traders, sources: { backtest: s.backtest, feed: s.feed } };
  await setSetting(KEY, stored);
  return { total: r.total, take: r.rules.take.length, avoid: r.rules.avoid.length, enough: r.enough, summary, aiError };
}

export async function storedPatterns(): Promise<StoredPatterns | null> {
  return getSetting<StoredPatterns>(KEY);
}

/** The features of a trade that opens now, as the pattern rules know them. */
export function tradeFeatures(base: Record<string, string>, trader: string, now: Date, traders: Record<string, string>) {
  return { ...base, hour: sampleHour(now), day: sampleDay(now), trader: traders[trader] ?? "nieuw" };
}

/** Whether a new trade falls in a confirmed winning pattern (and in no losing one), with the features it was judged on. */
export async function patternVerdict(base: Record<string, string>, trader: string, now: Date, stored?: StoredPatterns | null) {
  const p = stored === undefined ? await storedPatterns() : stored;
  const rules: Rules = p?.report.rules ?? { take: [], avoid: [] };
  const f = tradeFeatures(base, trader, now, p?.traders ?? {});
  return { ...matchRules(f, rules), f };
}
