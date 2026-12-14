// The learning trader's own decisions (Jarne, 12 Dec): every new signal is journaled and scored; only "enter" opens a
// paper position in the "brain" strategy (€10, same costs, sold when the trader sells or after 7 days). Paper only: this
// file never calls a live-trading path. Every few hours the model is trained again on the journal so it keeps learning.
import { db, getSetting, setSetting } from "../db.js";
import { STAKE_EUR } from "../lib/copytrade.js";
import type { RugVerdict } from "../lib/copytradeSources.js";
import { DECISION_LABEL, type Judgment, type StoredModel, buildModel, judge } from "../lib/learnerModel.js";
import { agentLogger } from "../lib/logger.js";
import { LEARNER_ID, busy, done } from "./learnerActivity.js";
import type { Price } from "../integrations/fomo.js";
import { backfillJournal, chainSignalFeatures, journalSignal, type SignalInput } from "./learnerJournal.js";
import { domainSamples, keptLessons, learnLessons } from "./learnerLessons.js";
import { type SafetyFn, coinName, entryChecks } from "./learnerEntryChecks.js";
import { SAFETY_SKIP, paperEnter, type PaperSignal } from "./paperPortfolio.js";
import { type SafetyReport, neverEnter } from "../lib/tokenSafety.js";
import { marketOf } from "../lib/journal.js";
import { DEFAULT_VALUES, type LeverValues, entryBlock } from "../lib/levers.js";
import { currentLevers } from "./learnerLevers.js";

const MODEL_KEY = "learner.model";
export const BRAIN = "brain";

export const loadModel = () => getSetting<StoredModel>(MODEL_KEY);

/** The judgment of a signal's features with the stored model and the lessons that hold now. */
export async function judgeFeatures(f: Record<string, string>, levers: LeverValues = DEFAULT_VALUES): Promise<Judgment> {
  const model = await loadModel();
  const lessons = await keptLessons("trade");
  return judge(model, lessons.map((l) => ({ key: l.key, label: l.label, direction: l.direction, winRate: l.winRate, baseWinRate: l.baseWinRate })), f, Number(levers.enterAt));
}

/**
 * One signal: journaled, scored, and on "enter" bought on paper in the brain strategy (a Solana coin only when RugCheck
 * finds nothing dangerous). Returns a short note for the alert, or null when nothing was bought.
 */
export async function learnSignal(s: SignalInput, opts: { rug?: (mint: string) => Promise<RugVerdict>; paper?: (p: PaperSignal) => Promise<string> } = {}): Promise<string | null> {
  const e = await journalSignal(s);
  if (e.scoredAt) return null; // already judged (the same event twice)
  // The levers the self-improvement loop tunes on paper (14 Dec): the entry score cut-off and the filters below.
  const levers = await currentLevers();
  const j = await judgeFeatures(s.features, levers);
  await db.journalEntry.update({ where: { id: e.id }, data: { score: j.score, decision: j.decision, reason: j.reason.slice(0, 300), scoredAt: s.at } });
  if (j.decision !== "enter") return null;
  // Hard "never enter" rules from the safety check at entry (Jarne, 12 Dec): logged with the reason.
  const red = neverEnter((s.info as { safety?: SafetyReport | null }).safety, s.chain);
  if (red) {
    await db.journalEntry.update({ where: { id: e.id }, data: { decision: "skip", reason: `${SAFETY_SKIP} (${red}); ${j.reason}`.slice(0, 300) } });
    await agentLogger(LEARNER_ID).info(`Eigen oordeel: ${s.label} (${s.chain}) zou instappen (score ${j.score}), maar nooit bij een rode vlag: ${red}.`);
    return `brein: niet, veiligheid (${red})`;
  }
  const lever = entryBlock(levers, { source: s.source, market: marketOf(s.chain), f: s.features });
  if (lever) {
    await db.journalEntry.update({ where: { id: e.id }, data: { decision: "skip", reason: `overslaan: hefboom (${lever}); ${j.reason}`.slice(0, 300) } });
    return `brein: niet, ${lever}`;
  }
  if (s.chain === "solana" && opts.rug) {
    const r = await opts.rug(s.symbol).catch(() => ({ ok: false, reasons: ["RugCheck niet bereikbaar"], score: null }) as RugVerdict);
    if (!r.ok) {
      await db.journalEntry.update({ where: { id: e.id }, data: { decision: "skip", reason: `overslaan: RugCheck (${r.reasons.join(", ")}); ${j.reason}`.slice(0, 300) } });
      return `brein: niet, RugCheck`;
    }
  }
  // The paper portfolio of €100 follows every own "instappen" within its limits (paper only).
  const paper = await (opts.paper ?? paperEnter)({ journalId: e.id, label: s.label, symbol: s.symbol, chain: s.chain, source: s.source, side: s.side, priceUsd: s.priceUsd, at: s.at,
    score: j.score, reason: j.reason, features: s.features, safety: (s.info as { safety?: unknown }).safety ?? undefined }).catch((err: Error) => `papier: fout ${err.message.slice(0, 80)}`);
  if (await db.copyPosition.findFirst({ where: { strategy: BRAIN, tokenAddress: s.symbol, side: s.side, closedAt: null } })) return `brein: zit er al in; ${paper}`;
  await db.copyPosition.create({
    data: {
      strategy: BRAIN, userId: s.trader, handle: s.traderKey, token: s.label, tokenAddress: s.symbol, chain: s.chain, side: s.side, source: s.source,
      stakeEur: STAKE_EUR, entryPrice: e.entryPrice!, openedAt: s.at, lastPrice: s.priceUsd, lastPriceAt: s.at,
      features: { ...s.features, score: j.score, reason: j.reason, journal: e.id, source: s.source },
    },
  });
  // Each own decision to buy is in the activity feed (the many skips are counted, not logged one by one).
  await agentLogger(LEARNER_ID).info(`Eigen oordeel: ${s.label} (${s.chain}${s.side === "short" ? ", short" : ""}) op papier gekocht na ${s.traderKey}. ${j.reason}`);
  return `brein: gekocht (${DECISION_LABEL[j.decision]}, score ${j.score}); ${paper}`;
}

/**
 * Every few hours: older trades backfilled, the lessons searched and tested again, and the model trained walk-forward on
 * every closed signal. Safe to re-run.
 */
export async function retrain(deps: { now?: Date; taskId?: string; backfill?: boolean } = {}) {
  const now = deps.now ?? new Date();
  await busy("model opnieuw trainen en de lessen opnieuw testen op alle gesloten trades", now);
  const filled = deps.backfill === false ? { added: 0 } : await backfillJournal({ now }).catch(() => ({ added: 0 }));
  const samples = await domainSamples("trade");
  const lessons = await learnLessons("trade", { samples, now });
  const model = buildModel(samples, now);
  await setSetting(MODEL_KEY, model);
  const t = model.test;
  const pc = (x: number | null | undefined) => (x == null ? "–" : `${x >= 0 ? "+" : "−"}${Math.abs(x * 100).toFixed(1)}%`);
  const summary = model.ready
    ? `Model opnieuw getraind op ${model.n} gesloten trades${filled.added ? ` (${filled.added} oudere bijgehaald)` : ""}. Op de nieuwste ${t!.n} (niet gezien bij het trainen): ` +
      `instappen ${t!.enterN}× gemiddeld ${pc(t!.enterMean)}, alles samen ${pc(t!.baseMean)}. Lessen: ${lessons.holding} houden stand, ${lessons.kept.length} nieuw of terug, ${lessons.dropped.length} vervallen.`
    : `Nog te weinig gesloten trades om te leren (${model.n} van de 100); lessen: ${lessons.holding} houden stand.`;
  await done("retrain", summary, { n: model.n, test: t, lessons: { kept: lessons.kept, dropped: lessons.dropped, proposed: lessons.proposed } }, deps.taskId, now);
  return { n: model.n, ready: model.ready, test: t, lessons };
}

/** An on-chain buy from the feed (FOMO or a good wallet): journaled and judged, followed by anyone or not. */
export async function journalChainBuy(t: { eventId: string; userId: string; handle: string; token: string; tokenAddress: string; chain: string }, price: Price, at: Date, source: string,
  rug?: (mint: string) => Promise<RugVerdict>, safety?: SafetyFn) {
  const traderKey = source === "fomo" ? t.userId : t.handle;
  const { features, info } = await chainSignalFeatures({ eventId: t.eventId, userId: t.userId, traderKey, chain: t.chain, tokenAddress: t.tokenAddress, label: t.token, price, at, source });
  // 12 Dec: the safety check, the run-up before our entry and the good wallets buying with it (all known at entry).
  const extra = await entryChecks({ eventId: t.eventId, userId: t.userId, chain: t.chain, tokenAddress: t.tokenAddress, price, at }, { safety }).catch(() => ({ features: {}, info: {} }));
  return learnSignal({ eventId: t.eventId, chain: t.chain, side: "long", symbol: t.tokenAddress, label: coinName(t.token, price), trader: t.userId, traderKey, source, priceUsd: price.priceUsd, at,
    features: { ...features, ...extra.features }, info: { ...info, ...extra.info } }, { rug });
}
