// The nightly post-mortem of the learning trader (Jarne, 12 Dec): at 03:31 the biggest winners, losers and a random
// sample of the last day, at 15:31 a lighter one of the last 12 hours. One small call to the cheap model per run, within
// the daily budget (src/lib/claude.ts). Proposed lessons are only candidates: the walk-forward test decides.
import { z } from "zod";
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import { fetchHlCandles } from "../integrations/hyperliquid.js";
import { askJson } from "../lib/claude.js";
import { condKey, knownValues, parseKey, validConditions } from "../lib/lessons.js";
import { limitsOf } from "../lib/levers.js";
import { type Finding, type RvTrade, findingsSummary, reviewPortfolio } from "../lib/portfolioReview.js";
import { LIGHT, NIGHT, POSTMORTEM_SYSTEM, type PmAnswer, type PmEntry, type PmGroup, type StoredPostmortem, factSheet, featureMenu, labelOf, lessonGroup, missedSummary, pickForPostmortem, pricePath, worstSummary } from "../lib/postmortem.js";
import type { Candle } from "../lib/marketContext.js";
import { agentLogger } from "../lib/logger.js";
import { LEARNER_ID, busy, done } from "./learnerActivity.js";
import { domainSamples, proposeLessons, testRiskLessons } from "./learnerLessons.js";
import { currentLevers } from "./learnerLevers.js";
import { paperValue } from "./paperPortfolio.js";
import { loadRetro } from "./learnerRetro.js";
import { type Insights, learnerInsights } from "./learnerSim.js";
import { timeMachineEvidence } from "./timeMachineEvidence.js";

const KEY = "learner.postmortems";
const KEEP = 20;

const Answer = z.object({
  trades: z.array(z.object({ id: z.string(), why: z.string(), feature: z.string() })),
  lessons: z.array(z.object({ conditions: z.array(z.object({ dim: z.string(), value: z.string() })), direction: z.enum(["win", "lose"]), why: z.string(), group: z.string().optional() })),
  worst: z.string().optional(),
  missed: z.string().optional(),
  portfolio: z.string().optional(),
});

/** At most this many trades of the worst moment and of the missed winners go into the prompt (kept small). */
const WORST_IN_PROMPT = 4;
const MISSED_IN_PROMPT = 3;
const MAX_LESSONS = 5;
const eur = (x: number) => `€${x.toFixed(2).replace(".", ",")}`;

const REVIEW_KEY = "learner.portfolioReview";
/** The portfolio review as stored: every finding with the lesson it became (null when none, or not on known features). */
export interface StoredReview {
  at: string;
  days: number;
  findings: (Finding & { lessonStored: boolean })[];
  /** The post-mortem's own explanation of the portfolio's mistakes, when it ran */
  explanation?: string;
  tested?: { tested: number; kept: string[]; dropped: string[] };
}
export const loadPortfolioReview = async () => (await getSetting<StoredReview>(REVIEW_KEY)) ?? null;

/**
 * The paper portfolio's own decisions of the last days reviewed (Jarne, 16 Dec): concentration, limit breaches, the
 * day-loss stop and its causes, clusters, chased run-ups and too-small bets on strong signals. Each finding's lesson goes
 * into the lesson store (origin "post-mortem") and is tested like the others; a system fault only teaches the guard,
 * never a market lesson. Then the portfolio's risk lessons are tested on the paper trades since. No Claude call, no money.
 */
export async function runPortfolioReview(opts: { now?: Date; days?: number; taskId?: string } = {}): Promise<StoredReview> {
  const now = opts.now ?? new Date();
  const days = opts.days ?? 7;
  const v = await paperValue();
  const equity = await db.paperEquity.findMany({ where: { at: { gte: new Date(now.getTime() - (days + 2) * 86_400_000), lte: now } }, select: { at: true, equityEur: true } });
  const trades: RvTrade[] = v.rows.filter((r) => r.openedAt.getTime() <= now.getTime()).map((r) => ({
    id: r.id, journalId: r.journalId, label: r.label, symbol: r.symbol, side: r.side, source: r.source, stakeEur: r.stakeEur, entryPx: r.entryPx, cost: r.cost,
    soldShare: r.soldShare, realizedEur: r.realizedEur, lastPx: r.lastPx, closedAt: r.closedAt, pnlEur: r.pnlEur, openedAt: r.openedAt, score: r.score, features: r.features,
    exitReason: r.exitReason, xWarnings: r.xWarnings,
  }));
  const findings = reviewPortfolio({ trades, equity, limits: limitsOf(await currentLevers()), startEur: v.start?.startEur ?? 100, now, equityNow: v.equityEur, days });
  const known = findings.some((f) => f.lesson?.domain === "trade") ? knownValues(await domainSamples("trade")) : new Map<string, Set<string>>();
  const stored: StoredReview["findings"] = [];
  for (const f of findings) {
    let ok = false;
    if (f.lesson?.domain === "portfolio") {
      await proposeLessons("portfolio", [{ key: f.lesson.key, label: f.lesson.label, direction: f.lesson.direction, testFrom: now, why: f.lesson.why }], "post-mortem");
      ok = true;
    } else if (f.lesson?.domain === "trade" && !f.system) {
      // A market lesson only from the trader's own judgment, and only on features the journal knows.
      const conds = validConditions(parseKey(f.lesson.key), known);
      if (conds) { await proposeLessons("trade", [{ key: condKey(conds), direction: f.lesson.direction, testFrom: now, why: f.lesson.why }], "post-mortem"); ok = true; }
    }
    stored.push({ ...f, lessonStored: ok });
  }
  const tested = await testRiskLessons(trades, now);
  const prev = await loadPortfolioReview();
  const before = new Set(prev?.findings.map((f) => f.id) ?? []);
  const log = agentLogger(LEARNER_ID);
  for (const f of stored.filter((x) => !before.has(x.id))) {
    await log.info(`Fout van de papieren portefeuille [${f.cause}]: ${f.title}. Waarom fout: ${f.why} Wat het voorkomt: ${f.prevent}${f.lesson && f.lessonStored ? ` Les in de test: ${f.lesson.label}.` : ""}`, { finding: f.id, numbers: f.numbers }, opts.taskId);
  }
  const review: StoredReview = { at: now.toISOString(), days, findings: stored, tested };
  await setSetting(REVIEW_KEY, review);
  return review;
}

export const loadPostmortems = async () => (await getSetting<StoredPostmortem[]>(KEY)) ?? [];

export const defaultPostmortemAsk = (prompt: string): Promise<PmAnswer> =>
  askJson({ agentId: LEARNER_ID, purpose: "post-mortem lerende trader", model: config.models.cheap, effort: "low", maxTokens: 8000, system: POSTMORTEM_SYSTEM, prompt, schema: Answer });

type CandleFn = (coin: string, from: Date, to: Date) => Promise<Candle[]>;

export async function runPostmortem(opts: { light?: boolean; now?: Date; ask?: (prompt: string) => Promise<PmAnswer>; candles?: CandleFn; rand?: () => number; taskId?: string; insights?: Insights | null } = {}) {
  const now = opts.now ?? new Date();
  const kind: StoredPostmortem["kind"] = opts.light ? "middag" : "nacht";
  const hours = opts.light ? 12 : 24;
  await busy(`post-mortem (${kind}): de winnaars en verliezers van de laatste ${hours} uur bekijken`, now);
  // The portfolio's own decisions first (16 Dec): runs even when too few journal trades closed. Never stops the rest.
  let review: StoredReview | null = null;
  try {
    review = await runPortfolioReview({ now, taskId: opts.taskId });
  } catch (err) {
    await agentLogger(LEARNER_ID).warn(`Post-mortem (${kind}): portefeuille niet nagekeken: ${(err as Error).message.slice(0, 200)}`, undefined, opts.taskId);
  }
  const recent = await db.journalEntry.findMany({ where: { domain: "trade", closedAt: { gte: new Date(now.getTime() - hours * 3600_000), lte: now }, ret: { not: null } } });
  const pick = pickForPostmortem(recent, opts.light ? LIGHT : NIGHT, opts.rand);
  const chosen: { e: (typeof recent)[number]; group: PmGroup }[] = [...pick.winners.map((e) => ({ e, group: "winnaar" as const })), ...pick.losers.map((e) => ({ e, group: "verliezer" as const })), ...pick.random.map((e) => ({ e, group: "steekproef" as const }))];
  // The worst moment of its own picks and the big winners it skipped (Jarne, 12 Dec): the same out-of-sample judgments as
  // the sim. A failure here never stops the ordinary post-mortem.
  let insights: Insights | null = null;
  try {
    insights = opts.insights !== undefined ? opts.insights : await learnerInsights(now);
  } catch (err) {
    await agentLogger(LEARNER_ID).warn(`Post-mortem (${kind}): slechtste moment en gemiste winnaars niet berekend: ${(err as Error).message.slice(0, 200)}`, undefined, opts.taskId);
  }
  const worst = insights?.worst30 ?? insights?.worst7 ?? null;
  const missed = insights?.missed ?? null;
  const extraIds = [...(worst?.trades.slice(0, WORST_IN_PROMPT).map((t) => ({ id: t.id, group: "slechtste moment" as const })) ?? []),
    ...(missed?.top.slice(0, MISSED_IN_PROMPT).map((t) => ({ id: t.id, group: "gemiste winnaar" as const })) ?? [])].filter((x) => !chosen.some((c) => c.e.id === x.id));
  if (extraIds.length) {
    const rows = new Map((await db.journalEntry.findMany({ where: { id: { in: extraIds.map((x) => x.id) } } })).map((e) => [e.id, e]));
    for (const x of extraIds) if (rows.has(x.id)) chosen.push({ e: rows.get(x.id)!, group: x.group });
  }
  const missedReason = new Map(missed?.top.map((t) => [t.id, t.reason]) ?? []);
  if (chosen.length < 3) {
    await done("postmortem", `Post-mortem (${kind}): te weinig afgesloten trades in de laatste ${hours} uur (${recent.length}); niets gevraagd`, undefined, opts.taskId, now);
    return { trades: recent.length, asked: false, proposed: 0 };
  }
  // The price path during the trade, where it is free and public (Hyperliquid's hourly candles).
  const candles: CandleFn = opts.candles ?? ((coin, from, to) => fetchHlCandles(coin, from, to, "1h"));
  const sheets: string[] = [];
  for (const { e } of chosen) {
    let path: string | null = null;
    if (e.market === "hyperliquid" && e.closedAt && e.kind === "signal") {
      const px = (e.info as { priceUsd?: number } | null)?.priceUsd;
      path = px ? pricePath(await candles(e.symbol, e.at, e.closedAt).catch(() => []), px, e.side) : null;
    }
    const why = missedReason.get(e.id);
    sheets.push(factSheet(e as PmEntry, path) + (why ? ` | reden model: ${why}` : ""));
  }
  const samples = await domainSamples("trade");
  const known = knownValues(samples);
  const retro = await loadRetro().catch(() => null);
  const timeMachine = await timeMachineEvidence().catch(() => null);
  const context = [
    worst ? worstSummary(worst) : null,
    insights?.worst7 && insights.worst30 && insights.worst7.from !== insights.worst30.from ? `Laatste 7 dagen: −${eur(insights.worst7.drop)} over ${insights.worst7.n} trades.` : null,
    missed?.winners ? missedSummary(missed) : null,
    // The retro study's outside information (news, CoinGecko, DexScreener): what was known then, cross-referenced.
    review?.findings.length ? `Fouten van de papieren portefeuille (eigen beslissingen, laatste ${review.days} dagen; [systeemfout] = fout in het systeem, geen marktles):\n${findingsSummary(review.findings)}` : null,
    retro?.enough ? `Retro-studie met buiteninformatie (${retro.days} dagen, alleen wat bij instap bekend was telt): ${retro.conclusion.slice(0, 500)}` : null,
    // 16 Dec: did high simulated take-profit odds (the time machine) really do better? Evidence for a hypothesis only.
    timeMachine,
  ].filter(Boolean);
  const prompt = `Toegestane kenmerken en waarden:\n${featureMenu(known)}\n\n${context.length ? `${context.join("\n")}\n\n` : ""}` +
    `Trades (${chosen.map((c) => `${c.e.id}: ${c.group}`).join(", ")}):\n${sheets.join("\n")}`;
  let answer: PmAnswer | null = null;
  let error: string | undefined;
  try {
    answer = await (opts.ask ?? defaultPostmortemAsk)(prompt);
  } catch (err) {
    error = (err as Error).message.slice(0, 200);
  }
  const why = new Map((answer?.trades ?? []).map((t) => [t.id, t]));
  const lessons: StoredPostmortem["lessons"] = [];
  const cands: { key: string; direction: "win" | "lose"; testFrom: Date; why: string }[] = [];
  for (const l of (answer?.lessons ?? []).slice(0, MAX_LESSONS)) {
    const ok = validConditions(l.conditions, known);
    const key = ok ? condKey(ok) : l.conditions.map((c) => `${c.dim}=${c.value}`).join("&");
    if (ok) cands.push({ key, direction: l.direction, testFrom: now, why: l.why });
    lessons.push({ key, label: ok ? labelOf(key) : key, direction: l.direction, why: l.why.slice(0, 300), accepted: Boolean(ok), group: lessonGroup(l.group), ...(ok ? {} : { note: "niet op bestaande kenmerken: weggelaten" }) });
  }
  // Nothing is kept on Claude's word: a candidate's test starts now, on trades nobody has seen yet.
  const proposed = await proposeLessons("trade", cands, "post-mortem");
  const stored: StoredPostmortem = {
    at: now.toISOString(), kind,
    trades: chosen.map(({ e, group }) => ({ id: e.id, label: e.label ?? e.symbol, ret: e.ret, group, why: why.get(e.id)?.why.slice(0, 300) ?? "", feature: why.get(e.id)?.feature.slice(0, 40) ?? "" })),
    lessons, ...(error ? { error } : {}),
    ...(insights?.worst7 || insights?.worst30 ? { worst: { d7: insights.worst7, d30: insights.worst30, why: answer?.worst?.slice(0, 400) ?? "" } } : {}),
    ...(missed ? { missed: { ...missed, top: missed.top.map((t) => ({ ...t, why: why.get(t.id)?.why.slice(0, 300) ?? "" })), why: answer?.missed?.slice(0, 400) ?? "" } } : {}),
  };
  await setSetting(KEY, [stored, ...(await loadPostmortems())].slice(0, KEEP));
  if (review?.findings.length && answer?.portfolio) await setSetting(REVIEW_KEY, { ...review, explanation: answer.portfolio.slice(0, 600) } satisfies StoredReview);
  const log = agentLogger(LEARNER_ID);
  const fromGroup = (g: string) => lessons.filter((l) => l.group === g && l.accepted).length;
  if (worst) {
    const common = worst.common.slice(0, 3).map((c) => `${c.label} (${c.count} van ${worst.n})`).join(", ") || "niets opvallends";
    await log.info(`Slechtste moment (${worst.days} dagen): −${eur(worst.drop)} bij €10 per trade, ${worst.n} trades (${worst.losers} verlies); gemeen: ${common}` +
      `${stored.worst?.why ? `. Oorzaak: ${stored.worst.why}` : ""}; ${fromGroup("slechtste moment")} kandidaat-les(sen) in de test`, { worst: { ...worst, trades: worst.trades.map((t) => t.id) } }, opts.taskId);
  }
  if (missed) {
    const top = missed.top.map((t) => `${t.label} ${t.ret >= 0 ? "+" : "−"}${Math.abs(Math.round(t.ret * 100))}%`).join(", ");
    await log.info(`Gemiste winnaars (${missed.days} dagen): ${missed.winners} overgeslagen trades sloten boven +50% na kosten (tegen ${missed.losers} overgeslagen verliezers)` +
      `${top ? `: ${top}` : ""}${stored.missed?.why ? `. Waarom: ${stored.missed.why}` : ""}; ${fromGroup("gemiste winnaars")} kandidaat-les(sen) in de test`, { missed: missed.top.map((t) => t.id) }, opts.taskId);
  }
  await done("postmortem", `Post-mortem (${kind}): ${chosen.length} trades bekeken (${pick.winners.length} winnaars, ${pick.losers.length} verliezers, ${pick.random.length} willekeurig${extraIds.length ? `, ${chosen.filter((c) => c.group === "slechtste moment").length} uit het slechtste moment, ${chosen.filter((c) => c.group === "gemiste winnaar").length} gemiste winnaars` : ""}); ${cands.length} kandidaat-les(sen), ${proposed} nieuw, die nu op latere trades getest worden${error ? `; uitleg lukte niet: ${error}` : ""}`, { proposed, error }, opts.taskId, now);
  return { trades: recent.length, asked: true, proposed, error };
}
