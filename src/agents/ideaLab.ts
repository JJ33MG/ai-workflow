// The idea lab (Jarne, 15 Dec: "dezelfde denkwijze als de handelsagent"): Scout's daily loop.
//   04:17  idea_research  the web (Claude web search, cheap model) and X (Grok, cheap model, 1 question) for concrete proof
//                         of unusual things that made money -> IdeaEvidence (dedupe by URL)
//   06:37  idea_lab       learn from Jarne's votes, generate ~20 raw candidates (cheap model) from the evidence and our
//                         unfair advantages, hard gates, critic + Jarne-taste judge (cheap), debate of the top few
//                         (mid model: proposer rebuttal + verdict), at most 2 pitches a day through createPitch/queueIdea
//   Sun    idea_retro     votes, reasons and outcomes -> lessons; scoreboard; new coach notes (versioned, reversible)
// The whole lab stays under a daily cap (setting ideas.lab, default €0.40 of Claude) and skips what does not fit.
import { z } from "zod";
import { BUSINESSES } from "../businesses.js";
import { config } from "../config.js";
import { db, getSetting, setSetting, updateSetting } from "../db.js";
import { askJson, askResearch } from "../lib/claude.js";
import { askGrok, isGrokConfigured } from "../lib/grok.js";
import {
  type Concept, type EvidenceLine, type Guidance, type LessonLike, type Scores, type StartCost, CRITIC_RUBRIC, MAX_MONTHLY_START_EUR, evidenceText, CRITIC_TASK, LAB_ABOUT, SCORE_DIMS, SEED_LESSONS, UNFAIR_ADVANTAGES,
  applySignals, buildGuidance, criticCandidateList, criticGates, criticSystem,
  dedupeEvidence, feedbackSignals, guardRetroLesson, labSettings, normalizeUrl, parseAmountUsd, pickWinners, preGates, ranked, scoreboard, totalScore, voteSignals,
  CHANNEL_KINDS, MAILBOX_ONLY_MAX_TIME_TO_SALE, MAILBOX_PER_DAY, channelScores, firstChannelOf,
  type LabSettings, type Scoreboard, type Signal,
  LAB_PAUSED_MSG, gateNl, labPause, labSpend, pausedLine,
} from "../lib/ideaLab.js";
import { CALIBRATION_SET, type CalRow, type CalSummary, calibrationAnchors, calibrationSummary, judgeCalibration, legacyCriticSystem } from "../lib/ideaCalibration.js";
import { tasteDigest } from "../lib/ideas.js";
import {
  type UntilRound, type UntilState, MARKETS, avoidBlock, diversityGates, gapMarkets, gapsForPlan, marketOf, marketPlan, planText, untilLine, untilRoundLine, untilSettings,
  generatorPlan, JUDGE_ONLY_CENTS, isUnjudged, manualRun, roundEstimate, roundStop,
} from "../lib/ideaDiversity.js";
import {
  type AcceptedProof, MAX_PROOF_LOOKUPS, type ProofItem, acceptProof, gateCounts, genericServiceGate, hardGates, proofQuestion, proofTargets, relevanceGate,
} from "../lib/ideaProof.js";
import {
  type AcceptedPaidPain, MAX_PAYMENTS_SHOWN, MIN_PAYMENTS_FOR_EVIDENCE_FIRST, PAID_PAIN_REPEAT_MS, PAID_PAIN_SEARCHES, type PaidPainItem,
  acceptPaidPain, basicShapesBlock, evidenceFirstPrompt, paidPainQuestion, paidPainThemes, paymentLine, themeKey,
} from "../lib/ideaPaidPain.js";
import { BudgetExceededError, apiSpendTodayCents } from "../lib/budget.js";
import {
  type FeedbackRow, type JarneSteer, STEER_SYSTEM, cleanSteer, fallbackSteer, feedbackCalibrationItems, feedbackLine, feedbackLink, steerBlock, steerStale,
} from "../lib/ideaFeedback.js";
import { seedFeedback } from "../lib/ideaVotes.js";
import { isNoiseGap } from "../lib/demandGaps.js";
import { isNoiseTrend } from "../lib/trendScout.js";
import { type DemandGap, type DemandSource, type IdeaDemand, DEMAND_SOURCES, channelSection, demandSection, ideaDemand, marketDemandTargets, pickGaps, startCostText, toEvidence } from "../lib/demandGaps.js";
import { type SourceStatus, collectDemand, objectCache } from "../integrations/demandSources.js";
import { bingKey } from "../lib/bingWebmaster.js";
import { SKIPPED_TREND_SOURCES, TREND_SOURCES, type TrendItem, type TrendSource, pickTrends, toTrendEvidence, trendLine } from "../lib/trendScout.js";
import { type TrendStatus, collectTrends, trendCache } from "../integrations/trendSources.js";
import type { YtAuth } from "../integrations/youtube.js";
import { inboxView } from "./ideaInbox.js";
import { startOfDay } from "../lib/money.js";
import { enqueueOnce } from "../lib/tasks.js";
import { pragueClock, queueIdea, toDigest } from "../lib/notify.js";
import { type PitchInput, createPitch } from "../lib/pitches.js";
import type { TaskContext } from "./types.js";
import { loadOverlegSettings, openPitch, registerCouncilMember, registerPitchFinisher } from "../lib/overleg.js";

// Overleg (16 Dec): the idea lab hears the growth and marketing agents (role "growth") and speaks from its own lessons.
registerCouncilMember({
  id: "scout", name: "Ideeënlab", businessId: null, roles: ["ideas", "growth"],
  // Jarne, 25 Dec: the lab stands still; then nobody asks it why its runs do not succeed.
  paused: async () => (await loadLabPause()).paused,
  about: "the idea lab: finds and tests new broad, international online business ideas and pitches at most 2 to Jarne",
  brief: async () => {
    const kept = await db.ideaLesson.findMany({ where: { status: "kept" }, orderBy: { support: "desc" }, take: 8 });
    return `Own kept lessons:\n${kept.map((l) => `- ${l.key}: ${l.rule}`).join("\n") || "- none yet"}`;
  },
});

/** A whole pitch has the lab's Dutch headings (22 Dec: the reviser sometimes returned only its English note). */
export const looksLikePitch = (t: string) => /(^|\n)\s*Het idee\b/.test(t) && /Wat we verkopen/.test(t);
/** The revised plan when it is a whole pitch, else the original pitch text. */
export const pitchBody = (revised: string, original: string) => (revised.trim() && looksLikePitch(revised) ? revised : original);

/**
 * Repairs pitches stored before 22 Dec whose text was the reviser's note: the original pitch from the team thread, plus the
 * team's conclusion. Safe to re-run (only touches bodies that are not a pitch).
 */
export async function repairPitchBodies(): Promise<number> {
  const ideas = await db.idea.findMany({ where: { origin: "pitch" }, select: { id: true, title: true, body: true } });
  const bad = ideas.filter((i) => !looksLikePitch(i.body ?? ""));
  if (!bad.length) return 0;
  const threads = await db.councilThread.findMany({ where: { finisher: "idea_lab" }, select: { id: true, payload: true, decision: true } });
  let fixed = 0;
  for (const i of bad) {
    const t = threads.find((x) => ((x.payload ?? {}) as { pitch?: PitchInput }).pitch?.title === i.title);
    const original = ((t?.payload ?? {}) as { pitch?: PitchInput }).pitch?.body ?? "";
    if (!looksLikePitch(original)) continue;
    const summary = ((t?.decision ?? {}) as { summary?: string }).summary;
    await db.idea.update({ where: { id: i.id }, data: { body: `${original}${summary ? `\n\nHet team: ${summary}` : ""}`.slice(0, 3800) } });
    fixed++;
  }
  return fixed;
}

// Pitch to the team first (Jarne, 16 Dec: "naar het team komt om het te pitchen ... en dan pas komt hij met een plan naar
// mij"): the revised plan becomes the pitch for Jarne, with the team's changes and the link to the conversation.
registerPitchFinisher("idea_lab", async (t, revised) => {
  const p = (t.payload ?? {}) as { pitch?: PitchInput; runId?: string; title?: string };
  if (!p.pitch) return "Geen pitch meer gevonden";
  const team = revised.fromTeam ? `\n\nHet team: ${revised.changes}` : revised.summary && revised.summary !== t.topic ? `\n\n${revised.summary}` : "\n\nHet team antwoordde niet binnen 24 uur.";
  const body = `${(revised.fromTeam ? pitchBody(revised.plan, p.pitch.body ?? "") : p.pitch.body ?? "").slice(0, 3400)}${team}\nGesprek: ${t.link}`.slice(0, 3800);
  const idea = await createPitch({ ...p.pitch, body });
  if (p.runId && p.title) await db.ideaCandidate.updateMany({ where: { runId: p.runId, title: p.title, ideaId: null }, data: { ideaId: idea.id } });
  return "Herziene pitch naar Jarne (Ideeën)";
});

export const LAB_AGENT = "scout";
export const LAB_KEY = "ideas.lab";
export const GUIDANCE_KEY = "ideas.guidance";
export const LEARNED_KEY = "ideas.learned";
export const OUTCOMES_KEY = "ideas.outcomes";
export const SCOREBOARD_KEY = "ideas.scoreboard";
export const LAST_RUN_KEY = "ideas.lastRun";

/** The model calls, swappable in tests (never the real API there). */
export interface Ai {
  json: typeof askJson;
  research: typeof askResearch;
  grok: typeof askGrok;
  grokOn: () => boolean;
  /** The free demand-gap sources (22 Dec); absent in tests, so no test ever reaches the network. */
  fetch?: typeof fetch;
  /** The pause between two calls to one host (tests pass one that does not wait). */
  sleep?: (ms: number) => Promise<void>;
  /** The public trend sources (22 Dec, trend scouting); absent in tests unless a test fakes them. */
  trendFetch?: typeof fetch;
  /** Read access to the YouTube Data API (key or a linked channel's token), for the trending chart. */
  ytAuth?: () => Promise<YtAuth | null>;
}
export const realAi: Ai = {
  json: askJson, research: askResearch, grok: askGrok, grokOn: isGrokConfigured, fetch: (...a: Parameters<typeof fetch>) => fetch(...a),
  trendFetch: (...a: Parameters<typeof fetch>) => fetch(...a),
  ytAuth: async () => (await (await import("./youtubeUpload.js")).readAccess())?.auth ?? null,
};

const today = (now: Date) => pragueClock(now).day;
const eur = (c: number) => `€${(c / 100).toFixed(2).replace(".", ",")}`;

export const loadLabSettings = async (): Promise<LabSettings> => labSettings(await getSetting(LAB_KEY));
/** Paused (Jarne, 25 Dec: "we moeten echt stoppen met geld te versmijten bij het ideeënlab"): nothing scheduled spends. */
export const loadLabPause = async () => labPause(await getSetting<Record<string, unknown>>(LAB_KEY));
/** When the lab started (15 Dec): its cost and pitches are counted from this Prague day. */
export const LAB_SINCE = "2026-12-15";

/** Scout's spend today in EUR cents (fractional, not rounded per row): Claude and Grok apart. */
export async function labSpentToday(now = new Date()): Promise<{ claude: number; grok: number }> {
  const rows = await db.cost.findMany({ where: { agentId: LAB_AGENT, occurredAt: { gte: startOfDay(now, config.timezone) }, category: { in: ["claude_api", "grok_api"] } }, select: { amountCents: true, currency: true, category: true } });
  const out = { claude: 0, grok: 0 };
  for (const r of rows) out[r.category === "grok_api" ? "grok" : "claude"] += r.amountCents * (r.currency.toUpperCase() === "USD" ? config.budget.usdToEur : 1);
  return out;
}

class CapReached extends Error {}
async function assertCap(s: LabSettings, now: Date, step: string) {
  const spent = (await labSpentToday(now)).claude;
  if (spent >= s.capCents) throw new CapReached(`daglimiet van het ideeënlab bereikt (${eur(spent)} van ${eur(s.capCents)}) vóór ${step}`);
}

// ---------- lessons ----------

/** Seeds every hard lesson and the explicit taste ones as kept; hard rules follow the code (rule and pattern). */
export async function seedLessons(): Promise<void> {
  for (const l of SEED_LESSONS) {
    await db.ideaLesson.upsert({
      where: { key: l.key },
      create: { key: l.key, rule: l.rule, kind: l.kind, polarity: l.polarity, pattern: l.pattern, why: l.why, status: "kept", origin: "seed", keptAt: new Date() },
      // Taste seeds keep their learned status, but their wording follows Jarne's latest words (22 Dec: the widened idea bar).
      update: l.kind === "hard" ? { rule: l.rule, pattern: l.pattern, kind: "hard", polarity: l.polarity, status: "kept", droppedAt: null } : { rule: l.rule, why: l.why },
    });
  }
}

const allLessons = async (): Promise<LessonLike[]> => db.ideaLesson.findMany({ orderBy: { createdAt: "asc" } });

/** Applies signals and stores every lesson they touched. Returns the status changes. */
async function learn(signals: Signal[], origin: string, now: Date) {
  if (!signals.length) return [];
  const r = applySignals(await allLessons(), signals, origin, now);
  const touched = new Set(signals.map((s) => s.key));
  for (const l of r.lessons.filter((x) => touched.has(x.key))) {
    const data = { rule: l.rule, kind: l.kind, polarity: l.polarity, pattern: l.pattern, status: l.status, support: l.support, against: l.against, why: l.why, keptAt: l.keptAt ?? null, droppedAt: l.droppedAt ?? null };
    await db.ideaLesson.upsert({ where: { key: l.key }, create: { key: l.key, origin: l.origin, ...data }, update: data });
  }
  return r.changes;
}

/**
 * Every vote and reason Jarne gave that was not learned yet (or changed since): his reasons map to lessons, and a vote
 * on a lab pitch counts for or against its advantage and sector. Safe to re-run: each idea is learned once per state.
 */
export async function learnFromVotes(now = new Date()) {
  const learned = (await getSetting<Record<string, string>>(LEARNED_KEY)) ?? {};
  const ideas = await db.idea.findMany({ where: { status: { in: ["build", "done", "no", "later"] } }, select: { id: true, status: true, feedback: true } });
  const fresh = ideas.filter((i) => learned[i.id] !== `${i.status}|${i.feedback ?? ""}`);
  if (!fresh.length) return { ideas: 0, changes: [] as { key: string; from: string | null; to: string }[] };
  const cands = await db.ideaCandidate.findMany({ where: { ideaId: { in: fresh.map((i) => i.id) } }, select: { ideaId: true, concept: true } });
  const conceptOf = new Map(cands.map((c) => [c.ideaId, c.concept as unknown as Concept]));
  const signals: Signal[] = [];
  for (const i of fresh) {
    if (i.status === "no" || i.status === "later") signals.push(...feedbackSignals(i.feedback));
    signals.push(...voteSignals(i.status, conceptOf.get(i.id) ?? null));
    learned[i.id] = `${i.status}|${i.feedback ?? ""}`;
  }
  const changes = await learn(signals, "votes", now);
  await setSetting(LEARNED_KEY, learned);
  return { ideas: fresh.length, changes };
}

// ---------- guidance (versioned, reversible) ----------

export interface StoredGuidance { current: Guidance & { notes: { generator?: string; critic?: string } }; history: (Guidance & { notes: { generator?: string; critic?: string } })[] }

export async function currentGuidance(): Promise<{ generator: string; critic: string; version: number; jarne: string }> {
  const g = await getSetting<StoredGuidance>(GUIDANCE_KEY);
  // Rebuilt from the lessons on every use: the hard rules always come from the database, never from stored text.
  const base = buildGuidance(await allLessons(), g?.current.notes ?? {});
  // Jarne's own feedback (22 Dec) right after the hard rules, in the generator's AND the critic's prompt.
  const jarne = await jarneSteerText();
  const add = (x: string) => (jarne ? `${x}\n\n${jarne}` : x);
  return { generator: add(base.generator), critic: add(base.critic), version: g?.current.version ?? 0, jarne };
}

// ---------- Jarne's feedback (22 Dec): "de agent moet zich daarop aanpassen" ----------

export const STEER_KEY = "ideas.jarneSteer";

/** Every feedback row (newest first) with the title of the idea it is about. */
export async function loadFeedback(take = 80): Promise<(FeedbackRow & { ideaTitle: string | null })[]> {
  const rows = await db.ideaFeedback.findMany({ orderBy: { createdAt: "desc" }, take });
  const ids = [...new Set(rows.map((r) => r.ideaId).filter((x): x is string => !!x))];
  const titles = new Map((await db.idea.findMany({ where: { id: { in: ids } }, select: { id: true, title: true } })).map((i) => [i.id, i.title]));
  return rows.map((r) => ({ ...r, ideaTitle: r.ideaId ? (titles.get(r.ideaId) ?? null) : null }));
}

/** The steering text for the prompts: the distilled list plus his newest words verbatim. */
export async function jarneSteerText(): Promise<string> {
  const [steer, rows] = await Promise.all([getSetting<JarneSteer>(STEER_KEY), loadFeedback(8)]);
  return steerBlock(steer, rows.filter((r) => r.text.trim()).map((r) => feedbackLine(r, r.ideaTitle)));
}

const SteerSchema = z.object({ wants: z.array(z.string()), wantsNot: z.array(z.string()) });

/**
 * Rebuilds "Jarne wil / Jarne wil niet" from all his feedback with the cheap model (within the lab's daily cap); without
 * a model (cap, error) his words are used as they are, so his feedback always steers the next run. Safe to re-run.
 */
export async function rebuildSteer(o: { now?: Date; ai?: Ai; force?: boolean; log?: TaskContext["log"]; taskId?: string } = {}): Promise<JarneSteer | null> {
  const now = o.now ?? new Date();
  const ai = o.ai ?? realAi;
  await seedFeedback();
  const rows = await loadFeedback();
  const old = await getSetting<JarneSteer>(STEER_KEY);
  if (!rows.length) return old;
  if (!o.force && !steerStale(old, rows)) return old;
  let steer: JarneSteer;
  try {
    await assertCap(await loadLabSettings(), now, "het leren van jouw feedback");
    const r = await ai.json({ agentId: LAB_AGENT, purpose: "idea_lab_feedback", model: config.models.cheap, effort: "low", schema: SteerSchema, maxTokens: 2500,
      system: STEER_SYSTEM, prompt: `Jarne's feedback, newest first:\n${rows.map((f) => `- ${feedbackLine(f, f.ideaTitle)}`).join("\n")}\n\nwants and wantsNot (Dutch lines).` });
    steer = cleanSteer(r, rows, now);
    if (!steer.wants.length && !steer.wantsNot.length) steer = fallbackSteer(rows, now);
  } catch (err) {
    if (!(err instanceof CapReached)) await o.log?.warn(`Ideeënlab: feedback niet samengevat (${(err as Error).message.slice(0, 160)}); jouw woorden gelden letterlijk`, undefined, o.taskId);
    steer = fallbackSteer(rows, now);
  }
  await setSetting(STEER_KEY, steer);
  await o.log?.info(`Ideeënlab leerde van ${rows.length} feedback: ${steer.wants.length} "wil", ${steer.wantsNot.length} "wil niet" (${steer.by === "model" ? "samengevat" : "letterlijk"})`, { wants: steer.wants, wantsNot: steer.wantsNot }, o.taskId);
  return steer;
}

/** His "nee" with a reason as held-out "must fail" items of the critic's calibration (with the concept the lab pitched). */
export async function feedbackCalibration(max = 6) {
  const rows = (await loadFeedback(200)).filter((f) => f.vote === "no" && f.text.trim() && f.ideaId);
  if (!rows.length) return [];
  const ids = [...new Set(rows.map((r) => r.ideaId!))];
  const [ideas, cands] = await Promise.all([
    db.idea.findMany({ where: { id: { in: ids } }, select: { id: true, title: true, summary: true, money: true } }),
    db.ideaCandidate.findMany({ where: { ideaId: { in: ids } }, select: { ideaId: true, concept: true } }),
  ]);
  const idea = new Map(ideas.map((i) => [i.id, i]));
  const concept = new Map(cands.map((c) => [c.ideaId, c.concept as unknown as Concept]));
  const urls = [...new Set([...concept.values()].flatMap((c) => (c.evidenceUrls ?? []).map((u) => normalizeUrl(u)).filter((u): u is string => !!u)))];
  const bank = new Map((await db.ideaEvidence.findMany({ where: { url: { in: urls } }, select: { url: true, what: true, payer: true, amount: true } })).map((e) => [e.url, e as EvidenceLine]));
  return feedbackCalibrationItems(rows.filter((r) => idea.has(r.ideaId!)).map((r) => {
    const c = concept.get(r.ideaId!) ?? null;
    const i = idea.get(r.ideaId!)!;
    return { feedback: r, title: i.title, concept: c, summary: i.summary, money: i.money,
      evidence: (c?.evidenceUrls ?? []).map((u) => bank.get(normalizeUrl(u) ?? "")).filter((e): e is EvidenceLine => !!e) };
  }), max);
}

/**
 * Sends every open pitch again (Jarne, 22 Dec: "stuur mij de pitches nog eens door"): each goes back into Telegram's
 * idea queue (queueIdea, as a new pitch does), so the tick sends them outside the quiet hours within the daily cap,
 * each with Ja / Nee / Later and the link to give spoken feedback; what does not fit becomes a digest line.
 */
export async function resendOpenPitches(now = new Date()) {
  const open = await db.idea.findMany({ where: { status: "new", origin: "pitch" }, orderBy: { createdAt: "asc" }, select: { id: true, title: true } });
  // 22 Dec (Jarne): pitches live on the dashboard only; nothing is sent again, this just lists what waits there.
  void now;
  return { count: open.length, titles: open.map((i) => i.title), link: feedbackLink(config.publicUrl) };
}

export async function saveGuidance(notes: { generator?: string; critic?: string }, reason: string, now = new Date()) {
  const g = await getSetting<StoredGuidance>(GUIDANCE_KEY);
  const built = buildGuidance(await allLessons(), notes);
  const next = { version: (g?.current.version ?? 0) + 1, at: now.toISOString(), reason: reason.slice(0, 300), ...built, notes };
  await setSetting(GUIDANCE_KEY, { current: next, history: [...(g ? [g.current] : []), ...(g?.history ?? [])].slice(0, 20) });
  return next.version;
}

/** Back to an earlier version's coach notes (as a new version, so this too can be undone). */
export async function revertGuidance(version: number, now = new Date()) {
  const g = await getSetting<StoredGuidance>(GUIDANCE_KEY);
  const old = g?.history.find((h) => h.version === version) ?? (g?.current.version === version ? g.current : null);
  if (!old) throw new Error(`Versie ${version} bestaat niet`);
  return saveGuidance(old.notes, `teruggezet naar versie ${version}`, now);
}

// ---------- demand gaps (Jarne, 22 Dec: ideas from search demand) ----------

export const DEMAND_RUN_KEY = "ideas.demandRun";
export const DEMAND_CACHE_KEY = "ideas.demandCache";
export const DEMAND_CURSOR_KEY = "ideas.demandCursor";
/** { off: [...] }: sources switched off; without the setting the unofficial autocomplete endpoints are off. */
export const DEFAULT_OFF: DemandSource[] = ["google-suggest", "bing-suggest"];
export const DEMAND_SOURCES_KEY = "ideas.demandSources";
/** A run within this time of the last one does nothing (the sources ask for politeness; the lab needs one fresh run a day). */
export const DEMAND_EVERY_MS = 20 * 3600_000;

export interface DemandRun { at: string; added: number; found: number; cursor: number; status: Partial<Record<DemandSource, SourceStatus>> }

/**
 * Collects demand gaps from the free sources (no Claude, no money) and puts the best new ones into the evidence bank as
 * kind "demand-gap". Runs before every generation and in the nightly research; at most once per 20 hours unless forced.
 */
export async function runDemandResearch(o: { now?: Date; ai?: Ai; force?: boolean; log?: TaskContext["log"]; taskId?: string } = {}) {
  const now = o.now ?? new Date();
  const ai = o.ai ?? realAi;
  if (!ai.fetch) return { skipped: "geen netwerk (test)" };
  const last = await getSetting<DemandRun>(DEMAND_RUN_KEY);
  if (!o.force && last && now.getTime() - new Date(last.at).getTime() < DEMAND_EVERY_MS) return { skipped: "vandaag al gezocht", last };
  const cursor = await updateSetting<number>(DEMAND_CURSOR_KEY, (c) => (typeof c === "number" ? c + 1 : 0));
  const store = (await getSetting<Record<string, { at: number; gaps: DemandGap[] }>>(DEMAND_CACHE_KEY)) ?? {};
  // Unofficial autocomplete endpoints are off unless the setting says otherwise (CLAUDE.md: never against a platform's terms).
  const offRaw = (await getSetting<{ off?: unknown }>(DEMAND_SOURCES_KEY))?.off ?? DEFAULT_OFF;
  const off = (Array.isArray(offRaw) ? offRaw : []).filter((x): x is DemandSource => (DEMAND_SOURCES as readonly string[]).includes(String(x)));
  const { gaps, status } = await collectDemand({ fetch: ai.fetch, now, cursor, cache: objectCache(store, now), bingKey: bingKey()?.key ?? null, off, sleep: ai.sleep });
  await setSetting(DEMAND_CACHE_KEY, store);
  const known = new Set((await db.ideaEvidence.findMany({ where: { kind: "demand-gap" }, select: { url: true } })).map((e) => e.url));
  let added = 0;
  for (const g of pickGaps(gaps, { known })) {
    const e = toEvidence(g);
    if (!e) continue;
    // Safe to re-run: the URL is unique; an existing row (also a money row with the same URL) is left alone.
    if (await db.ideaEvidence.findUnique({ where: { url: e.url }, select: { id: true } })) continue;
    await db.ideaEvidence.create({ data: { url: e.url, what: e.what, payer: e.payer, amount: e.amount, amountUsd: null, dated: e.dated, sector: e.sector, source: e.source,
      kind: e.kind, demand: e.demand, answers: e.answers, demandScore: e.demandScore } });
    added++;
  }
  const run: DemandRun = { at: now.toISOString(), added, found: gaps.length, cursor, status };
  await setSetting(DEMAND_RUN_KEY, run);
  const bad = Object.entries(status).filter(([, v]) => v && !v.ok).map(([k, v]) => `${k} (${v!.error ?? "fout"})`);
  await o.log?.info(`Ideeënlab zoekvraag: ${gaps.length} vragen gevonden, ${added} nieuwe vraaggaten in de bank` +
    `${bad.length ? `; niet bereikbaar: ${bad.join(", ")}` : ""}`, { added, found: gaps.length, status }, o.taskId);
  return run;
}

/**
 * The demand gaps the generator gets, per market of this round's plan (23 Dec): up to `perMarket` gaps of each planned
 * market, least used and strongest first. A gap of no planned market (legal included: it is never planned) is not shown,
 * so the generator cannot cite an unrelated question.
 */
async function demandEvidence(now: Date, plan: string[], perMarket = 2) {
  const rows = await db.ideaEvidence.findMany({
    where: { kind: "demand-gap", createdAt: { gte: new Date(now.getTime() - 45 * 86_400_000) } },
    orderBy: [{ usedCount: "asc" }, { demandScore: "desc" }, { createdAt: "desc" }], take: 800,
  });
  return gapsForPlan(rows.filter((r) => !isNoiseGap(r)), plan, perMarket);
}

export const MARKET_DEMAND_CACHE_KEY = "ideas.marketDemandCache";

/**
 * Targeted demand research for one round (23 Dec): the Stack Exchange sites, subreddits and (when on) search stems where
 * the planned markets' buyers ask, the markets with the fewest gaps in the bank first. Free sources, at most 10 Stack
 * Exchange and 10 Reddit calls a round, each cached a day. New gaps go into the bank as kind "demand-gap".
 */
export async function runMarketDemand(o: { plan: string[]; round: number; now?: Date; ai?: Ai; log?: TaskContext["log"]; taskId?: string }) {
  const now = o.now ?? new Date();
  const ai = o.ai ?? realAi;
  if (!ai.fetch) return { skipped: "geen netwerk (test)" };
  const recent = await db.ideaEvidence.findMany({ where: { kind: "demand-gap", createdAt: { gte: new Date(now.getTime() - 14 * 86_400_000) } }, select: { what: true, sector: true } });
  const inBank = new Map<string, number>();
  for (const r of recent) for (const m of gapMarkets(r)) inBank.set(m, (inBank.get(m) ?? 0) + 1);
  const t = marketDemandTargets(o.plan, o.round, inBank);
  const offRaw = (await getSetting<{ off?: unknown }>(DEMAND_SOURCES_KEY))?.off ?? DEFAULT_OFF;
  const off = (Array.isArray(offRaw) ? offRaw : []).filter((x): x is DemandSource => (DEMAND_SOURCES as readonly string[]).includes(String(x)));
  const store = (await getSetting<Record<string, { at: number; gaps: DemandGap[] }>>(MARKET_DEMAND_CACHE_KEY)) ?? {};
  const { gaps, status } = await collectDemand({ fetch: ai.fetch, now, cursor: 0, cache: objectCache(store, now, 60), bingKey: null, off, sleep: ai.sleep, targets: t });
  await setSetting(MARKET_DEMAND_CACHE_KEY, store);
  const known = new Set((await db.ideaEvidence.findMany({ where: { kind: "demand-gap" }, select: { url: true } })).map((e) => e.url));
  let added = 0;
  for (const g of pickGaps(gaps, { known, max: 40, perSource: 20 })) {
    const e = toEvidence(g);
    if (!e || (await db.ideaEvidence.findUnique({ where: { url: e.url }, select: { id: true } }))) continue;
    await db.ideaEvidence.create({ data: { url: e.url, what: e.what, payer: e.payer, amount: e.amount, amountUsd: null, dated: e.dated, sector: e.sector, source: e.source,
      kind: e.kind, demand: e.demand, answers: e.answers, demandScore: e.demandScore } });
    added++;
  }
  const bad = Object.entries(status).filter(([, v]) => v && !v.ok).map(([k, v]) => `${k} (${v!.error ?? "fout"})`);
  await o.log?.info(`Ideeënlab zoekvraag per markt (${t.markets.length} markten, ${t.seSites.length} SE-sites, ${t.subreddits.length} subreddits): ${gaps.length} vragen, ${added} nieuw` +
    `${bad.length ? `; niet bereikbaar: ${bad.join(", ")}` : ""}`, { added, found: gaps.length, targets: t, status }, o.taskId);
  return { added, found: gaps.length, targets: t };
}

// ---------- trend scouting (Jarne, 22 Dec: "dat jij ook scrollt om ideeën te krijgen") ----------

export const TREND_RUN_KEY = "ideas.trendRun";
export const TREND_CACHE_KEY = "ideas.trendCache";
/** { off: [...] }: trend sources switched off (none by default; every source here is allowed by its terms). */
export const TREND_SOURCES_KEY = "ideas.trendSources";
/** Evidence kinds that are not proof of payment: kept out of the "made money" list. */
export const TREND_KINDS = ["trend", "inbox"];

export interface TrendRun { at: string; added: number; found: number; status: Partial<Record<TrendSource, TrendStatus>> }

/**
 * Scans the public trend sources (no Claude, no money) and puts the strongest new trends into the evidence bank as kind
 * "trend". Runs in the nightly research and before every generation; at most once per 20 hours unless forced.
 */
export async function runTrendScout(o: { now?: Date; ai?: Ai; force?: boolean; log?: TaskContext["log"]; taskId?: string } = {}) {
  const now = o.now ?? new Date();
  const ai = o.ai ?? realAi;
  if (!ai.trendFetch) return { skipped: "geen netwerk (test)" };
  const last = await getSetting<TrendRun>(TREND_RUN_KEY);
  if (!o.force && last && now.getTime() - new Date(last.at).getTime() < DEMAND_EVERY_MS) return { skipped: "vandaag al gekeken", last };
  const store = (await getSetting<Record<string, { at: number; items: TrendItem[] }>>(TREND_CACHE_KEY)) ?? {};
  const offRaw = (await getSetting<{ off?: unknown }>(TREND_SOURCES_KEY))?.off ?? [];
  const off = (Array.isArray(offRaw) ? offRaw : []).filter((x): x is TrendSource => (TREND_SOURCES as readonly string[]).includes(String(x)));
  let youtube: YtAuth | null = null;
  if (!off.includes("youtube-trending")) { try { youtube = (await ai.ytAuth?.()) ?? null; } catch { youtube = null; } }
  const { items, status } = await collectTrends({ fetch: ai.trendFetch, now, cache: trendCache(store, now), off, youtube, sleep: ai.sleep });
  await setSetting(TREND_CACHE_KEY, store);
  const known = new Set((await db.ideaEvidence.findMany({ where: { kind: "trend" }, select: { url: true } })).map((e) => e.url));
  let added = 0;
  for (const t of pickTrends(items, { known })) {
    const e = toTrendEvidence(t);
    if (!e) continue;
    if (await db.ideaEvidence.findUnique({ where: { url: e.url }, select: { id: true } })) continue;
    await db.ideaEvidence.create({ data: { url: e.url, what: e.what, payer: e.payer, amount: e.amount, amountUsd: null, dated: e.dated, sector: e.sector, source: e.source,
      kind: e.kind, demand: e.demand, answers: e.answers, demandScore: e.demandScore } });
    added++;
  }
  const run: TrendRun = { at: now.toISOString(), added, found: items.length, status };
  await setSetting(TREND_RUN_KEY, run);
  const bad = Object.entries(status).filter(([, v]) => v && !v.ok).map(([k, v]) => `${k} (${v!.error ?? "fout"})`);
  await o.log?.info(`Ideeënlab trends: ${items.length} gezien, ${added} nieuwe trends in de bank${bad.length ? `; niet bereikbaar: ${bad.join(", ")}` : ""}`, { added, found: items.length, status }, o.taskId);
  return run;
}

/** The trends the generator gets: the strongest of the last 10 days, plus what Jarne sent that the lab judged build/adapt. */
async function trendEvidence(now: Date, take = 15) {
  const since = new Date(now.getTime() - 10 * 86_400_000);
  const [trends, inbox] = await Promise.all([
    db.ideaEvidence.findMany({ where: { kind: "trend", createdAt: { gte: since } }, orderBy: [{ usedCount: "asc" }, { demandScore: "desc" }, { createdAt: "desc" }], take: take * 6 })
      // Entertainment on YouTube's chart is no business trend (25 Dec).
      .then((rows) => rows.filter((r) => !isNoiseTrend(r)).slice(0, take)),
    db.ideaEvidence.findMany({ where: { kind: "inbox", createdAt: { gte: new Date(now.getTime() - 30 * 86_400_000) }, amount: { in: ["oordeel: build", "oordeel: adapt"] } }, orderBy: { createdAt: "desc" }, take: 5 }),
  ]);
  return [...inbox.map((e) => ({ ...e, demand: `Jarne stuurde dit; lab: ${e.amount.replace("oordeel: ", "")} (${e.demand ?? ""})`.slice(0, 300) })), ...trends];
}

// ---------- research: the evidence bank ----------

/** Rotating lenses, so the bank fills from many corners of the internet, not one. */
export const LENSES = [
  "solo founders or tiny teams who publicly disclosed revenue for an unusual product (IndieHackers, Starter Story, X build-in-public)",
  "small online businesses sold on Acquire.com, Flippa or Empire Flippers in the last 6 months with stated revenue, in odd niches",
  "weird or unexpected digital products, data sets, APIs or reports that sell for $50+ to businesses",
  "Telegram, Discord or WhatsApp bots and mini apps that charge users, with numbers",
  "browser games, puzzle sites or interactive tools that earn through payments or licensing, with numbers",
  "AI-generated media (video, images, audio) businesses that make money without the founder on camera, with revenue",
  "programmatic SEO or directory sites with disclosed monthly revenue in unexpected niches",
  "B2B micro-tools in app marketplaces (Shopify, Chrome Web Store, Figma, Slack, Zapier) with disclosed MRR in odd niches",
  "personalised or 'made for you' digital products (not print) that sell at scale, with revenue",
  "licensing or selling content to other businesses (stock video, game assets, data, training sets), with numbers",
  "small studios or solo operators selling done-for-you media or data work to businesses (contractors, clinics, real estate, restaurants, coaches, schools) at $300-2,000 per job, with disclosed revenue or order counts",
  "consumer apps or communities with a surprising hook (hobbies, family moments, fitness, pets, learning) that charge users, with disclosed revenue",
  "creator tools and services that YouTubers, podcasters or streamers pay for, with disclosed MRR or order counts",
  "niche marketplaces or data products in unexpected industries (agriculture, logistics, events, hospitality, sports clubs) with stated revenue",
];

const LENS_CURSOR = "ideas.lensCursor";

const EvidenceSchema = z.object({
  items: z.array(z.object({ url: z.string(), what: z.string(), payer: z.string(), amount: z.string(), dated: z.string(), sector: z.string() })),
});

/** One research run: Claude's web search and, when configured, one Grok question on X; new evidence into the bank. */
export async function runResearch(o: { now?: Date; ai?: Ai; focus?: string; manual?: boolean; log?: TaskContext["log"]; taskId?: string } = {}) {
  const now = o.now ?? new Date();
  const ai = o.ai ?? realAi;
  // Paused (25 Dec): the nightly research does nothing at all and ends as a normal, quiet task.
  if (!o.manual && (await loadLabPause()).paused) return { skipped: LAB_PAUSED_MSG };
  // Demand gaps first (free, no Claude): the lab's main source since 22 Dec.
  try { await runDemandResearch({ now, ai, log: o.log, taskId: o.taskId }); }
  catch (err) { await o.log?.warn(`Ideeënlab: zoekvraag niet gelukt: ${(err as Error).message.slice(0, 200)}`, undefined, o.taskId); }
  // Then what is taking off (free, no Claude; 22 Dec trend scouting).
  try { await runTrendScout({ now, ai, log: o.log, taskId: o.taskId }); }
  catch (err) { await o.log?.warn(`Ideeënlab: trends niet gelukt: ${(err as Error).message.slice(0, 200)}`, undefined, o.taskId); }
  const s = await loadLabSettings();
  // The day's cap already spent (e.g. by a keep-going run) is a normal end, not a failed task that gets retried (25 Dec:
  // "Task idea_research failed: daglimiet van het ideeënlab bereikt" twice a night on 24 and 25 Dec).
  try { await assertCap(s, now, "het onderzoek"); }
  catch (err) { if (err instanceof CapReached) return { skipped: err.message }; throw err; }
  // Each run without a focus takes the next lens (the first ever starts at the day's lens), so extra runs on one day
  // search new corners instead of repeating the same one.
  const dayNo = Math.floor(now.getTime() / 86_400_000);
  const lens = o.focus ?? LENSES[(await updateSetting<number>(LENS_CURSOR, (c) => (typeof c === "number" ? c + 1 : dayNo))) % LENSES.length];
  const ask = `Find 6-10 concrete, recent (last 12 months) examples of: ${lens}. Prefer surprising ones; skip print-on-demand, Etsy, templates, ` +
    "courses, newsletters and dropshipping. International, English-speaking markets. For each: what exactly is sold, who pays, the money " +
    "figure as stated (e.g. $12k MRR), when, and the exact source URL.";
  const notes: { text: string; urls: Set<string>; source: string }[] = [];
  try {
    const r = await ai.research({ agentId: LAB_AGENT, purpose: "idea_research_web", model: config.models.cheap, effort: "low", maxSearches: 4,
      system: "You are a research assistant collecting hard evidence (money figures with sources) of unusual online businesses. Facts only.", prompt: ask });
    notes.push({ text: r.text, urls: new Set(r.sources.map((x) => normalizeUrl(x.url)).filter((u): u is string => !!u)), source: "claude-web" });
  } catch (err) {
    await o.log?.warn(`Ideeënlab: webonderzoek niet gelukt: ${(err as Error).message.slice(0, 200)}`, undefined, o.taskId);
  }
  if (ai.grokOn()) {
    try {
      const g = await ai.grok({ agentId: LAB_AGENT, purpose: "idea_research_x", model: config.grok.sourcesModel, xDays: 14, web: true,
        system: "You scan X for proof of money made. Report concrete posts with numbers, dates and the post URL. Be brief.", prompt: ask });
      notes.push({ text: g.text, urls: new Set(g.sources.map((u) => normalizeUrl(u)).filter((u): u is string => !!u)), source: "grok-x" });
    } catch (err) {
      await o.log?.warn(`Ideeënlab: Grok niet gelukt: ${(err as Error).message.slice(0, 200)}`, undefined, o.taskId);
    }
  }
  let added = 0;
  for (const n of notes.filter((x) => x.text.trim())) {
    try { await assertCap(s, now, "het uittrekken van bewijs"); }
    catch (err) { if (err instanceof CapReached) break; throw err; }
    const { items } = await ai.json({ agentId: LAB_AGENT, purpose: "idea_research_extract", model: config.models.cheap, effort: "low", schema: EvidenceSchema, maxTokens: 4000,
      system: "Extract evidence items from research notes. Only items with a money figure and a source URL that appears in the list of found URLs. Never invent.",
      prompt: `Notes:\n${n.text.slice(0, 12000)}\n\nFound URLs:\n${[...n.urls].slice(0, 40).join("\n")}` });
    // Only URLs the search really returned (the model cannot add one).
    const known = new Set((await db.ideaEvidence.findMany({ select: { url: true } })).map((e) => e.url));
    const fresh = dedupeEvidence(items.filter((i) => { const u = normalizeUrl(i.url); return u != null && n.urls.has(u); }), known);
    for (const e of fresh) {
      await db.ideaEvidence.create({ data: { url: e.url, what: e.what.slice(0, 400), payer: e.payer.slice(0, 200), amount: e.amount.slice(0, 120), amountUsd: e.amountUsd, dated: e.dated?.slice(0, 40) || null, sector: e.sector?.slice(0, 60) || null, source: n.source } });
      added++;
    }
  }
  const total = await db.ideaEvidence.count();
  await o.log?.info(`Ideeënlab onderzoek (${lens.slice(0, 60)}…): ${added} nieuw bewijs, ${total} in de bank`, { added, total }, o.taskId);
  return { added, total, lens };
}

// ---------- paid pain first (23 Dec: evidence-first generation for the keep-going mode) ----------

/** { [theme key]: ISO time } of the paid-pain themes researched lately (rotation; never the same theme within 20 h). */
export const PAID_PAIN_THEMES_KEY = "ideas.paidPainThemes";
/** The last round's paid-pain result { key: "<untilId>-r<round>", urls }: a retried round reuses it without new lookups. */
export const PAID_PAIN_ROUND_KEY = "ideas.paidPainRound";

export interface PaidPainRun { lookups: number; found: number; added: number; urls: string[]; reused?: boolean }

/**
 * Before an until round generates (see src/lib/ideaPaidPain.ts): at most 3 cheap-model web lookups (2 searches each) for
 * concrete proof that professional buyers already pay $300+/job or $100+/month for a result that is slow, expensive or bad
 * today, in this round's markets (least proof in the bank first, angles rotating). One cheap extraction keeps only items
 * with a URL the search returned, a price above the bar and what is bad today; they go into the bank as kind "payment".
 * Every call is checked against the lab's daily cap first (CapReached stops the round) and its cost is recorded by
 * askResearch/askJson. Safe to re-run: the same round reuses its result; URLs are unique.
 */
export async function runPaidPain(o: { plan: string[]; round: number; untilId?: string; s: LabSettings; now?: Date; ai?: Ai; log?: TaskContext["log"]; taskId?: string }): Promise<PaidPainRun> {
  const now = o.now ?? new Date();
  const ai = o.ai ?? realAi;
  const roundKey = o.untilId ? `${o.untilId}-r${o.round}` : null;
  const last = await getSetting<{ key: string; urls: string[] }>(PAID_PAIN_ROUND_KEY);
  if (roundKey && last?.key === roundKey) return { lookups: 0, found: last.urls.length, added: 0, urls: last.urls, reused: true };
  const seen = (await getSetting<Record<string, string>>(PAID_PAIN_THEMES_KEY)) ?? {};
  const fresh = Object.fromEntries(Object.entries(seen).filter(([, at]) => now.getTime() - new Date(at).getTime() < PAID_PAIN_REPEAT_MS));
  const inBank = new Map<string, number>();
  for (const r of await db.ideaEvidence.findMany({ where: { kind: "payment", createdAt: { gte: new Date(now.getTime() - 14 * 86_400_000) } }, select: { sector: true } })) {
    if (r.sector) inBank.set(r.sector, (inBank.get(r.sector) ?? 0) + 1);
  }
  const themes = paidPainThemes(o.plan, o.round, inBank, new Set(Object.keys(fresh)));
  const notes: { theme: number; text: string; urls: Set<string> }[] = [];
  let lookups = 0;
  for (const [i, t] of themes.entries()) {
    await assertCap(o.s, now, "het zoeken naar betaalde pijn");
    try {
      const r = await ai.research({ agentId: LAB_AGENT, purpose: "idea_lab_paid_pain", model: config.models.cheap, effort: "low", maxSearches: PAID_PAIN_SEARCHES, maxTokens: 6000,
        system: "You are a research assistant finding where professional buyers already pay a lot for a deliverable that is slow, expensive or bad today. Hard facts only (prices, sales, reviews, complaints) with the exact source URL of each. Never invent.",
        prompt: paidPainQuestion(t) });
      notes.push({ theme: i, text: r.text, urls: new Set(r.sources.map((x) => normalizeUrl(x.url)).filter((u): u is string => !!u)) });
    } catch (err) {
      if (err instanceof CapReached || err instanceof BudgetExceededError) throw err;
      await o.log?.warn(`Ideeënlab: betaalde pijn (${t.market}) niet gezocht: ${(err as Error).message.slice(0, 160)}`, undefined, o.taskId);
    } finally {
      lookups++;
      fresh[themeKey(t)] = now.toISOString();
      await setSetting(PAID_PAIN_THEMES_KEY, fresh);
    }
  }
  const usable = notes.filter((n) => n.text.trim() && n.urls.size);
  let accepted: AcceptedPaidPain[] = [];
  if (usable.length) {
    await assertCap(o.s, now, "het uittrekken van betaalde pijn");
    try {
      const { items } = await ai.json({ agentId: LAB_AGENT, purpose: "idea_lab_paid_pain_extract", model: config.models.cheap, effort: "low", schema: PaidPainSchema, maxTokens: 4000,
        system: "Extract paid-pain items from research notes, per theme (index). Only URLs from THAT theme's list of found URLs. An item = professional buyers already paying for a deliverable: " +
          "what is sold, who pays, amount = the price as stated (per job or per month), volume = orders, reviews, users or postings as stated (else an empty string), badNow = what is slow, expensive or bad " +
          "about the current offer (from reviews, complaints, turnaround or price). Skip items without a price or without what is bad today. Never invent.",
        prompt: usable.map((n) => `#${n.theme} Theme: ${paidPainQuestion(themes[n.theme]).split("\n").slice(0, 2).join(" ")}\nNotes:\n${n.text.slice(0, 6000)}\nFound URLs:\n${[...n.urls].slice(0, 25).join("\n")}`).join("\n\n") });
      accepted = acceptPaidPain(items as PaidPainItem[], new Map(usable.map((n) => [n.theme, n.urls])), themes);
    } catch (err) {
      if (err instanceof CapReached || err instanceof BudgetExceededError) throw err;
      await o.log?.warn(`Ideeënlab: betaalde pijn niet uitgetrokken: ${(err as Error).message.slice(0, 160)}`, undefined, o.taskId);
    }
  }
  let added = 0;
  const urls: string[] = [];
  for (const p of accepted) {
    // Safe to re-run: the URL is unique; an existing row keeps its kind (it is offered only when it is payment proof too).
    const e = await db.ideaEvidence.findUnique({ where: { url: p.url }, select: { kind: true } });
    if (!e) {
      await db.ideaEvidence.create({ data: { url: p.url, what: p.what, payer: p.payer, amount: p.amount, amountUsd: parseAmountUsd(p.amount), dated: null, sector: p.market,
        source: "paid-pain", kind: "payment", demand: p.volume || null, answers: p.badNow, demandScore: null } });
      added++;
      urls.push(p.url);
    } else if (e.kind === "payment") urls.push(p.url);
  }
  if (roundKey) await setSetting(PAID_PAIN_ROUND_KEY, { key: roundKey, urls });
  await o.log?.info(`Ideeënlab betaalde pijn (${themes.map((t) => t.market).join(", ") || "geen thema"}): ${lookups} gezocht, ${accepted.length} gevonden, ${added} nieuw in de bank`,
    { themes, found: accepted.length, added }, o.taskId);
  return { lookups, found: accepted.length, added, urls };
}

/** The payment items the evidence-first generator gets: this round's first, then the freshest of the last 14 days. */
async function paymentEvidence(now: Date, first: string[]) {
  const rows = await db.ideaEvidence.findMany({ where: { kind: "payment", createdAt: { gte: new Date(now.getTime() - 14 * 86_400_000) } },
    orderBy: [{ usedCount: "asc" }, { createdAt: "desc" }], take: 60 });
  const pos = (u: string) => { const i = first.indexOf(u); return i < 0 ? Number.MAX_SAFE_INTEGER : i; };
  return [...rows].sort((a, b) => pos(a.url) - pos(b.url)).slice(0, MAX_PAYMENTS_SHOWN);
}

// ---------- the daily lab ----------

const ConceptSchema = z.object({
  title: z.string(), oneLiner: z.string(), sells: z.string(), buyer: z.string(), price: z.string(), firstBuyers: z.string(),
  advantage: z.string(), whyNotObvious: z.string(), sector: z.string(), evidenceUrls: z.array(z.string()),
  demandUrls: z.array(z.string()), startCost: z.object({ oneOffEur: z.number(), monthlyEur: z.number(), note: z.string() }),
  firstChannel: z.object({ kind: z.enum(CHANNEL_KINDS), usesMailbox: z.boolean(), note: z.string() }),
  /** The market slot it fills (23 Dec: ideas broad, not lawyers). */
  market: z.string(),
  /** What makes it more than a generic service (23 Dec: 18 of 20 "te basic" in one round). */
  mechanism: z.string(),
  /** Only when a cited gap is from another market: why it still fits this buyer; else "". */
  gapFit: z.string(),
});
const GenSchema = z.object({ candidates: z.array(ConceptSchema) });
const ScoreSchema = z.object({ novelty: z.number(), evidence: z.number(), timeToSale: z.number(), cost: z.number(), risk: z.number(), fit: z.number() });
const CriticSchema = z.object({
  reviews: z.array(z.object({ index: z.number(), scores: ScoreSchema, basic: z.boolean(), local: z.boolean(), unproven: z.boolean(), needsAudience: z.boolean(), banRisk: z.boolean(), attack: z.string() })),
});
const TasteSchema = z.object({ judgements: z.array(z.object({ index: z.number(), taste: z.number(), reason: z.string() })) });
const DebateSchema = z.object({
  rounds: z.array(z.object({ index: z.number(), rebuttal: z.string(), verdict: z.enum(["pass", "fail"]), scores: ScoreSchema, summary: z.string() })),
});
const ProofSchema = z.object({
  items: z.array(z.object({ index: z.number(), url: z.string(), kind: z.enum(["payment", "demand"]), what: z.string(), payer: z.string(), amount: z.string(), answersNow: z.string(), why: z.string() })),
});
const PaidPainSchema = z.object({
  items: z.array(z.object({ theme: z.number(), url: z.string(), what: z.string(), payer: z.string(), amount: z.string(), volume: z.string(), badNow: z.string() })),
});
const PitchSchema = z.object({
  summary: z.string(), whyNow: z.string(), money: z.string(), cost: z.string(), effort: z.string(), firstStep: z.string(), risks: z.string(), body: z.string(),
});

const ABOUT = LAB_ABOUT;
const ADVANTAGES = UNFAIR_ADVANTAGES.map((a) => `- ${a}`).join("\n");

interface Row { id: string; concept: Concept; scores: Scores; gates: string[]; total: number; critic?: string; taste?: string; rebuttal?: string; debate?: string; verdict: string; ideaId?: string }

/**
 * One lab run. `origin` "daily" runs once a day (a re-run the same day does nothing); "topic" is Jarne's own question
 * (/idee or chat). Pitches: at most `pitchesPerDay` a day over both. Stops cleanly when the daily cap is reached.
 */
export interface LabRunOptions {
  origin?: "daily" | "topic" | "until"; topic?: string; now?: Date; ai?: Ai; team?: boolean; log?: TaskContext["log"]; taskId?: string;
  /** Keep-going mode (scout:idea_until): which run and round, how many pitches this round may make, extra cap, last rounds' failures. */
  untilId?: string; round?: number; pitchLimit?: number; extraCapCents?: number; avoid?: string;
  /** Jarne started this run himself (25 Dec): it may run while the lab is paused, within `capTotalCents`. */
  manual?: boolean;
  /** The run's absolute cap on the lab's Claude spend today (EUR cents); replaces the daily cap plus `extraCapCents`. */
  capTotalCents?: number;
}

/**
 * Candidates that were generated but never judged (the budget stopped the run before the critic, or before the debate
 * or the pitch): kept, and judged first by the next run instead of paying for new ones. Oldest first, last 7 days.
 */
export async function unjudgedCandidates(now: Date, take = 8) {
  const rows = await db.ideaCandidate.findMany({
    where: { createdAt: { gte: new Date(now.getTime() - 7 * 86_400_000) }, OR: [{ verdict: "unjudged" }, { verdict: "rejected", critic: null, total: 0 }] },
    orderBy: { createdAt: "asc" }, take: 400,
  });
  return rows.filter((r) => isUnjudged({ verdict: r.verdict, gates: r.gates, critic: r.critic, total: r.total })).slice(0, take);
}

export async function runLab(o: LabRunOptions = {}) {
  const now = o.now ?? new Date();
  const ai = o.ai ?? realAi;
  const origin = o.origin ?? "daily";
  const day = today(now);
  const base = await loadLabSettings();
  // Paused (25 Dec): only a run Jarne starts himself goes on; everything scheduled or from chat ends here, quietly.
  if (!o.manual && (await loadLabPause()).paused) return { skipped: LAB_PAUSED_MSG };
  // The keep-going mode gets its own extra lab budget on top of the daily cap; the Brain's API budget stays the hard stop.
  const s: LabSettings = { ...base, capCents: o.capTotalCents ?? base.capCents + Math.max(0, o.extraCapCents ?? 0) };
  await seedLessons();
  if (origin === "daily" && (await db.ideaCandidate.count({ where: { day, origin: "daily" } }))) return { skipped: "vandaag al gedraaid" };
  const learned = await learnFromVotes(now);
  // Jarne's feedback first (22 Dec): a remark that came in since the last rebuild steers this run.
  try { await rebuildSteer({ now, ai, log: o.log, taskId: o.taskId }); } catch (err) { await o.log?.warn(`Ideeënlab: feedback niet bijgewerkt: ${(err as Error).message.slice(0, 160)}`, undefined, o.taskId); }

  try {
    await assertCap(s, now, "het bedenken");
  } catch (err) {
    if (err instanceof CapReached) { await o.log?.warn(`Ideeënlab overgeslagen: ${err.message}`, undefined, o.taskId); return { skipped: err.message }; }
    throw err;
  }
  // Never calibrated yet (first run after the 18 Dec fix): check the critic right away, old against new.
  if (!(await getSetting(CALIBRATION_KEY))) await enqueueOnce(LAB_AGENT, "idea_calibrate", { legacy: true, reason: "eerste ijking" });
  // Demand gaps before generation (22 Dec): free, at most once per 20 hours.
  try { await runDemandResearch({ now, ai, log: o.log, taskId: o.taskId }); }
  catch (err) { await o.log?.warn(`Ideeënlab: zoekvraag vooraf mislukt: ${(err as Error).message.slice(0, 200)}`, undefined, o.taskId); }
  try { await runTrendScout({ now, ai, log: o.log, taskId: o.taskId }); }
  catch (err) { await o.log?.warn(`Ideeënlab: trends vooraf mislukt: ${(err as Error).message.slice(0, 200)}`, undefined, o.taskId); }
  // A first day (or Jarne's own topic): fill the bank first.
  if ((await db.ideaEvidence.count()) < 5 || (origin === "topic" && o.topic)) {
    try { await runResearch({ now, ai, manual: o.manual, focus: origin === "topic" ? `${o.topic} (and adjacent, unusual angles of it)` : undefined, log: o.log, taskId: o.taskId }); }
    catch (err) { if (!(err instanceof CapReached)) await o.log?.warn(`Ideeënlab: onderzoek vooraf mislukt: ${(err as Error).message.slice(0, 200)}`, undefined, o.taskId); }
  }

  const genPlan = generatorPlan(origin, origin === "topic" ? Math.min(10, s.candidates) : s.candidates);
  const count = genPlan.count;
  // Ideas broad, not lawyers (Jarne, 23 Dec): each slot of this round gets its own market, rotating per round.
  const plan = marketPlan(count, o.round ?? Math.floor(now.getTime() / 86_400_000));
  // Demand research targeted at this round's markets (23 Dec): free, cached a day per site and subreddit.
  try { await runMarketDemand({ plan, round: o.round ?? Math.floor(now.getTime() / 86_400_000), now, ai, log: o.log, taskId: o.taskId }); }
  catch (err) { await o.log?.warn(`Ideeënlab: zoekvraag per markt mislukt: ${(err as Error).message.slice(0, 200)}`, undefined, o.taskId); }
  // Paid pain first (23 Dec, keep-going mode only): proof that professional buyers already pay a lot for a bad result,
  // found before generating, so candidates are built on that proof instead of a market slot and random questions.
  // Kept candidates first (25 Dec): what an earlier run generated but could not judge is judged now, before any new
  // research or generation is paid for.
  const waiting = await unjudgedCandidates(now, count);
  const waitingIds = waiting.map((w) => w.id);
  let paidPain: PaidPainRun | null = null;
  if (origin === "until" && !waiting.length) {
    try { paidPain = await runPaidPain({ plan, round: o.round ?? 1, untilId: o.untilId, s, now, ai, log: o.log, taskId: o.taskId }); }
    catch (err) {
      if (err instanceof CapReached) { await o.log?.warn(`Ideeënlab overgeslagen: ${err.message}`, undefined, o.taskId); return { skipped: err.message }; }
      if (err instanceof BudgetExceededError) throw err;
      await o.log?.warn(`Ideeënlab: betaalde pijn mislukt: ${(err as Error).message.slice(0, 200)}`, undefined, o.taskId);
    }
  }
  const payments = origin === "until" ? await paymentEvidence(now, paidPain?.urls ?? []) : [];
  const evidenceFirst = payments.length >= MIN_PAYMENTS_FOR_EVIDENCE_FIRST;
  const demandGroups = await demandEvidence(now, plan);
  const demand = demandGroups.flatMap((g) => g.gaps);
  const trends = await trendEvidence(now);
  const evidence = [...demand, ...(await db.ideaEvidence.findMany({ where: { kind: { notIn: ["demand-gap", ...TREND_KINDS] } }, orderBy: [{ usedCount: "asc" }, { createdAt: "desc" }], take: 30 }))];
  for (const p of payments) if (!evidence.some((e) => e.url === p.url)) evidence.push(p);
  const bankRows = await db.ideaEvidence.findMany({ select: { url: true, what: true, payer: true, amount: true, kind: true, demand: true, answers: true, demandScore: true, sector: true } });
  const bank = new Map(bankRows.map((e) => [e.url, e as EvidenceLine]));
  /** The sector (site, subreddit, stem or market) each bank item was found under: a gap's market (23 Dec). */
  const sectorOf = new Map(bankRows.map((e) => [e.url, e.sector]));
  const bankUrls = new Set(bank.keys());
  /** The demand gaps offered to this run: a candidate must cite one of them (when there are at least 3). */
  const demandUrls = new Set(demand.map((e) => e.url));
  // Evidence first (23 Dec): a candidate's starting point is a paid-pain item (buyers paying a lot for a result that is
  // bad today), so citing one counts as its start; a demand gap is cited only when it fits the same buyer and problem.
  if (evidenceFirst) for (const p of payments) demandUrls.add(p.url);
  /** What a candidate's cited URLs say in the bank, so the critic judges the proof itself (18 Dec). */
  const citedEvidence = (c: Concept) => [...new Set([...(c.demandUrls ?? []), ...c.evidenceUrls].map((u) => normalizeUrl(u) ?? ""))]
    .map((u) => bank.get(u)).filter((e): e is EvidenceLine => !!e);
  const lessons = await allLessons();
  const guide = await currentGuidance();
  const recentCands = await db.ideaCandidate.findMany({ where: { createdAt: { gte: new Date(now.getTime() - 30 * 86_400_000) }, id: { notIn: waitingIds } }, orderBy: { createdAt: "desc" }, take: 400, select: { title: true, concept: true } });
  const past = [
    ...recentCands.map((c) => c.title),
    ...(await db.idea.findMany({ orderBy: { createdAt: "desc" }, take: 80, select: { title: true } })).map((i) => i.title),
  ];
  /** Earlier proposals with their one-liner, for the near-duplicate gate (23 Dec). */
  const pastConcepts = recentCands.map((c) => ({ title: c.title, oneLiner: String((c.concept as { oneLiner?: unknown } | null)?.oneLiner ?? "") }));
  const decided = await db.idea.findMany({ where: { status: { in: ["build", "later", "no", "done"] } }, orderBy: { decidedAt: "desc" }, take: 30, select: { title: true, status: true, feedback: true } });
  const runId = origin === "until" && o.untilId ? `until-${o.untilId}-r${o.round ?? 1}-${now.getTime().toString(36)}` : `${day}-${origin}-${now.getTime().toString(36)}`;
  const store = async (rows: Row[]) => {
    for (const r of rows) {
      await db.ideaCandidate.create({ data: { day, runId, origin, title: r.concept.title.slice(0, 160), concept: r.concept as object, scores: r.scores as object, total: r.total, gates: r.gates, critic: r.critic ?? null, taste: r.taste ?? null, rebuttal: r.rebuttal ?? null, debate: r.debate ?? null, verdict: r.verdict, ideaId: r.ideaId ?? null } });
    }
  };

  // 1. Divergent: many raw candidates, cheap model.
  // Per market (23 Dec): the generator sees which questions belong to which buyers, and where there are none.
  const demList = demand.length ? demandGroups.map((g) => `${MARKETS.find((m) => m.key === g.market)?.en ?? g.market} [${g.market}]:\n` +
    (g.gaps.map((e) => `- ${evidenceText(e)}`).join("\n") || "- (no question of this market's buyers yet: leave demandUrls empty; the lab searches targeted proof)")).join("\n") : "";
  const trendList = trends.map((e) => trendLine(e)).join("\n");
  const evList = evidence.filter((e) => e.kind !== "demand-gap").map((e) => `- ${e.what} | payer: ${e.payer} | ${e.amount}${e.dated ? ` (${e.dated})` : ""} | ${e.url}`).join("\n");
  // A kept candidate's own citations count as offered to it (its round's list is gone).
  for (const w of waiting) {
    const c = w.concept as unknown as Concept;
    for (const u of [...(c.demandUrls ?? []), ...(c.evidenceUrls ?? [])]) {
      const n = normalizeUrl(u);
      const e = n ? bank.get(n) : null;
      if (n && e && (e.kind === "demand-gap" || e.kind === "payment")) demandUrls.add(n);
    }
  }
  const gen: z.infer<typeof GenSchema> = waiting.length ? { candidates: waiting.map((w) => w.concept as unknown as z.infer<typeof ConceptSchema>) } : await ai.json({ agentId: LAB_AGENT, purpose: `idea_lab_generate_${origin}`, model: config.models[genPlan.tier], effort: genPlan.effort, schema: GenSchema, maxTokens: 20000, // answer + thinking averaged 13,257 tokens: 12,000 was cut off almost every run (21 Dec)
    system: `You are the proposer in an idea lab. ${ABOUT}\n\n${guide.generator}`,
    prompt: evidenceFirst ? evidenceFirstPrompt({ payments, demandGroups, trends: trendList, advantages: ADVANTAGES, plan, count, avoid: o.avoid, past, topic: o.topic }) :
      `DEMAND GAPS PER MARKET (what many people search or ask, with few or bad answers; Jarne, 22 Dec: ideas must come from these):\n${demList || "- (none collected today)"}\n\n` +
      `Evidence bank (things that really made money):\n${evList || "- (empty)"}\n\n` +
      (trendList ? `TRENDS (what is taking off right now on public sources, and videos/links Jarne sent that passed; inspiration for format, buyer or angle, never proof that anyone pays):\n${trendList}\n\n` : "") +
      `Our unfair advantages:\n${ADVANTAGES}\n\n` +
      (o.topic ? `Jarne's question: "${o.topic}"\n\n` : "") +
      `Write ${count} raw business candidates. ` +
      (demList ? "Each one STARTS FROM A DEMAND GAP of ITS OWN MARKET above: cite its URL in demandUrls (exactly as listed) and turn the unanswered need into a product our own production makes " +
        "(animation, video, data set or API, a document or report, a small tool), sold to a buyer who pays (best: a professional business buyer with a recurring, costly problem). " +
        "Cite a gap ONLY when it is asked by the same buyers about the same problem; a gap from another market only with gapFit = one line why it still fits this buyer (else gapFit = \"\"). " +
        "When no listed gap is about this buyer's problem, leave demandUrls EMPTY: the lab then searches targeted proof for that candidate. Never cite an unrelated question to fill the field (the critic rejects it as unproven). " : "") +
      "Back the price with a proven money-maker from the evidence bank (cite its URL in evidenceUrls, exactly as listed) ONLY when it shows the same kind of buyer paying for a similar result; " +
      "otherwise leave evidenceUrls empty rather than citing something unrelated (an AI phone service does not prove that landlords buy reports). " +
      `Keep the start cheap: startCost = what it costs before the first sale (oneOffEur, monthlyEur fixed per month, note); above €${MAX_MONTHLY_START_EUR}/month or with paid data, licences, hardware, stock or ads before the first sale it fails. ` +
      "Find a new angle that one of our advantages makes cheap or unique. Go far out of the box: combine unrelated things, serve buyers nobody serves, " +
      "sell to businesses as well as people. Original and creative, never everyday: if anyone would think of it in 5 minutes, drop it. Everything English-first and international. " +
      `MARKETS (Jarne, 23 Dec: "ik heb nooit gevraagd om iets met advocaten te doen; het mag zo breed mogelijk zijn"): spread the ${count} candidates over these markets, one market per slot, ` +
      `and set market to its key (${plan.filter((k, i) => plan.indexOf(k) === i).join(", ")}):\n${planText(plan)}\n` +
      "At most ONE candidate in the whole round may be about lawyers, law firms, courts or legal documents (more are thrown away unread); the bar is earning power, originality, a low start cost and an own channel, not lawyers. " +
      "Pick demand gaps and evidence that fit each slot's market; if none fits, cite none. " +
      "NOT BASIC (most candidates of the last rounds were called basic): never the generic content-service shape (\"X reels/clips/videos/reports/briefs for Y businesses\", \"podcast clips for coaches\", " +
      "\"explainer videos for clinics\", \"a chatbot/bot for Z\", \"a done-for-you research service\"): anyone thinks of that in 5 minutes and Fiverr sells it. That shape is allowed only with a specific, " +
      "non-obvious mechanism, data asset or channel nobody else has. mechanism = exactly that, concretely (which data, which automation, which distribution trick; 8-25 words); " +
      "if you cannot name one, drop the candidate and think of a different one. " +
      `${basicShapesBlock()} ` +
      "Each must SELL something concrete (buyer, price with a number) and say how the first 10 buyers find it without Jarne doing sales himself (search, marketplaces, or outreach the Brain sends on its own). " +
      "Professional buyers paying $300-1,500 per job stay the preferred shape, but a consumer app or a product with its own community is welcome too when it is new, proven and safe (Jarne, 22 Dec). " +
      `firstChannel = how the first customers are reached: kind one of ${CHANNEL_KINDS.join(", ")}; usesMailbox = whether it needs cold e-mail from our one mailbox ` +
      `(about ${MAILBOX_PER_DAY} a day, already shared by Crash Explainer and Failure Exhibits, so an idea that only works through it gets timeToSale at most ${MAILBOX_ONLY_MAX_TIME_TO_SALE}); ` +
      "note = where exactly (which search, store, community or partner). Prefer ideas with their own channel. " +
      "whyNotObvious: why Jarne would not have thought of it himself. Keep fields short (max 25 words each).\n\n" +
      (o.avoid ? `${o.avoid}\n\n` : "") +
      `Already proposed (never repeat or rephrase):\n${past.slice(0, 160).map((t) => `- ${t}`).join("\n") || "- none"}`,
  });
  /** The gates before the critic: the hard pre-gates, a cited gap of another market (23 Dec), the generic content-service shape without a mechanism. */
  const entryGates = (c: Concept) => {
    const g = preGates(c, { lessons, bankUrls, pastTitles: past, demandUrls });
    const gaps = (c.demandUrls ?? []).map((u) => bank.get(normalizeUrl(u) ?? "")).filter((e): e is EvidenceLine & { sector?: string | null } => !!e && e.kind === "demand-gap");
    const rel = relevanceGate(c, gaps.map((e) => ({ what: e.what, sector: sectorOf.get(e.url) ?? null })));
    const gen = genericServiceGate(c);
    return [...g, ...(rel ? [rel] : []), ...(gen ? [gen] : [])];
  };
  const rows: Row[] = gen.candidates.slice(0, count).map((c, i) => {
    const concept: Concept = { ...c, evidenceUrls: (c.evidenceUrls ?? []).slice(0, 5), demandUrls: (c.demandUrls ?? []).slice(0, 5),
      ...(c.startCost ? { startCost: { oneOffEur: Number(c.startCost.oneOffEur) || 0, monthlyEur: Number(c.startCost.monthlyEur) || 0, note: String(c.startCost.note ?? "").slice(0, 160) } } : {}) };
    concept.firstChannel = firstChannelOf(concept);
    return { id: String(i), concept, scores: { novelty: 0, evidence: 0, timeToSale: 0, cost: 0, risk: 0, fit: 0 }, total: 0, verdict: "rejected", gates: entryGates(concept) };
  });
  // Ideas broad, not lawyers (23 Dec): at most 1 legal and 3 per market a round, no near-duplicates (in the round or of earlier proposals).
  // Only a hard gate takes a candidate out of the market count: one that only lacks proof can still earn it this round.
  const diverse = diversityGates(rows.map((r) => ({ ...r.concept, market: r.concept.market ?? null })), pastConcepts, rows.map((r) => hardGates(r.gates).length > 0));
  rows.forEach((r, i) => r.gates.push(...diverse[i]));
  /** The critic judges every candidate without a hard gate; one that only lacks proof keeps its evidence gate until proof is found. */
  const alive = () => rows.filter((r) => !hardGates(r.gates).length);
  let capStop: string | null = null;
  const proof = { searched: 0, found: 0, rescued: 0 };

  /** Searches payment proof for `targets`, stores what is real, and lets the critic judge them again (see src/lib/ideaProof.ts). */
  const proveCandidates = async (targets: Row[]) => {
    const notes: { row: Row; text: string; urls: Set<string> }[] = [];
    for (const r of targets) {
      await assertCap(s, now, "het gerichte bewijs");
      try {
        const res = await ai.research({ agentId: LAB_AGENT, purpose: "idea_lab_proof_search", model: config.models.cheap, effort: "low", maxSearches: 2, maxTokens: 6000,
          system: "You are a research assistant checking whether buyers already pay for something. Hard evidence only (prices, sales, revenue, search volume) with the exact source URL of each fact. Never invent.",
          prompt: proofQuestion(r.concept) });
        proof.searched++;
        notes.push({ row: r, text: res.text, urls: new Set(res.sources.map((x) => normalizeUrl(x.url)).filter((u): u is string => !!u)) });
      } catch (err) {
        if (err instanceof CapReached || err instanceof BudgetExceededError) throw err;
        await o.log?.warn(`Ideeënlab: gericht bewijs voor "${r.concept.title}" niet gelukt: ${(err as Error).message.slice(0, 160)}`, undefined, o.taskId);
      }
    }
    const usable = notes.filter((n) => n.text.trim() && n.urls.size);
    let found = new Map<number, AcceptedProof[]>();
    if (usable.length) {
      await assertCap(s, now, "het uittrekken van het gerichte bewijs");
      try {
        const { items } = await ai.json({ agentId: LAB_AGENT, purpose: "idea_lab_proof_extract", model: config.models.cheap, effort: "low", schema: ProofSchema, maxTokens: 4000,
          system: "Extract proof items from research notes, per idea (index). Only URLs from THAT idea's list of found URLs. kind payment = someone already pays for a similar result " +
            "(a price, sales, reviews of a paid listing, revenue); kind demand = how many search or ask the exact problem (a number). amount = the number as stated. answersNow = what " +
            "answers or products exist now (demand only, else \"\"). why = one line why it is the SAME buyer and result as the idea; skip anything about another buyer or product. Never invent.",
          prompt: usable.map((n, i) => `#${i} Idea: ${n.row.concept.title}: ${n.row.concept.oneLiner}. Sells ${n.row.concept.sells} to ${n.row.concept.buyer} at ${n.row.concept.price}.\n` +
            `Notes:\n${n.text.slice(0, 5000)}\nFound URLs:\n${[...n.urls].slice(0, 25).join("\n")}`).join("\n\n") });
        found = acceptProof(items as ProofItem[], new Map(usable.map((n, i) => [i, n.urls])));
      } catch (err) {
        if (err instanceof CapReached || err instanceof BudgetExceededError) throw err;
        await o.log?.warn(`Ideeënlab: gericht bewijs niet uitgetrokken: ${(err as Error).message.slice(0, 160)}`, undefined, o.taskId);
      }
    }
    const again: Row[] = [];
    for (const [i, n] of usable.entries()) {
      const items = found.get(i) ?? [];
      if (!items.length) continue;
      const c = n.row.concept;
      const market = marketOf({ ...c, market: c.market ?? null });
      for (const p of items) {
        // Safe to re-run: the URL is unique; an existing row keeps its kind and is only linked.
        let e = await db.ideaEvidence.findUnique({ where: { url: p.url } });
        if (!e) {
          e = await db.ideaEvidence.create({ data: { url: p.url, what: p.what, payer: p.payer || c.buyer.slice(0, 200), amount: p.amount, amountUsd: p.kind === "payment" ? parseAmountUsd(p.amount) : null,
            dated: null, sector: market, source: "proof-search", kind: p.kind === "demand" ? "demand-gap" : "money",
            ...(p.kind === "demand" ? { demand: p.amount, answers: p.answersNow || "onbekend", demandScore: null } : {}) } });
        }
        bank.set(e.url, e as EvidenceLine);
        sectorOf.set(e.url, e.sector);
        bankUrls.add(e.url);
        if (!evidence.some((x) => x.url === e!.url)) evidence.push(e);
        if (e.kind === "demand-gap") { demandUrls.add(e.url); c.demandUrls = [...new Set([...(c.demandUrls ?? []), e.url])]; }
        else if (!TREND_KINDS.includes(e.kind)) c.evidenceUrls = [...new Set([...c.evidenceUrls, e.url])];
      }
      proof.found++;
      // The entry gates again with the new citations; the critic's evidence gates are dropped and judged anew below.
      n.row.gates = entryGates(c);
      if (!hardGates(n.row.gates).length) again.push(n.row);
    }
    const proved = new Set(usable.filter((_, i) => found.get(i)?.length).map((n) => n.row));
    for (const r of targets) if (!proved.has(r)) r.gates.push("geen betalingsbewijs gevonden bij gericht zoeken");
    if (!again.length) return;
    await assertCap(s, now, "de criticus na het gerichte bewijs");
    const crit = await ai.json({ agentId: LAB_AGENT, purpose: "idea_lab_critic_proof", model: config.models.cheap, effort: "medium", schema: CriticSchema, maxTokens: 6000,
      system: criticSystem(guide.critic, calibrationAnchors()),
      prompt: `Candidates:\n${criticCandidateList(again.map((r) => ({ id: r.id, concept: r.concept, evidence: citedEvidence(r.concept) })))}\n\n${CRITIC_TASK}` });
    for (const r of again) {
      const c = crit.reviews.find((x) => String(x.index) === r.id);
      if (!c) { r.gates.push("niet beoordeeld door de criticus"); continue; }
      r.scores = channelScores({ ...c.scores, ...(r.scores.taste != null ? { taste: r.scores.taste } : {}) }, r.concept.firstChannel);
      r.total = totalScore(r.scores);
      r.critic = `${c.attack.slice(0, 380)} (na gericht bewijs)`;
      r.gates.push(...criticGates(r.scores, c));
      if (!r.gates.length) proof.rescued++;
    }
  };

  // 2. Adversarial: the critic and Jarne's taste, both cheap, on the survivors of the hard gates.
  try {
    if (alive().length) {
      await assertCap(s, now, "de criticus");
      const list = alive().map((r) => `#${r.id} ${JSON.stringify(r.concept)}`).join("\n");
      // The same critic the weekly calibration checks (rubric + anchors + the cited evidence), see src/lib/ideaCalibration.ts.
      const crit = await ai.json({ agentId: LAB_AGENT, purpose: "idea_lab_critic", model: config.models.cheap, effort: "medium", schema: CriticSchema, maxTokens: 12000, // averaged 7,312 of 8,000
        system: criticSystem(guide.critic, calibrationAnchors()),
        prompt: `Candidates:\n${criticCandidateList(alive().map((r) => ({ id: r.id, concept: r.concept, evidence: citedEvidence(r.concept) })))}\n\n${CRITIC_TASK}` });
      const tasteLessons = lessons.filter((l) => l.kind === "taste" && l.status === "kept").map((l) => `- ${l.polarity === "prefer" ? "LIKES" : "DISLIKES"}: ${l.rule}`).join("\n");
      await assertCap(s, now, "de smaakrechter");
      const taste = await ai.json({ agentId: LAB_AGENT, purpose: "idea_lab_taste", model: config.models.cheap, effort: "low", schema: TasteSchema, maxTokens: 4000,
        system: "You judge business ideas exactly as Jarne would, from his votes and his learned taste. 10 = he would say 'build it now', 0 = 'super basic, I thought of that'.",
        prompt: `Jarne's votes (newest first):\n${tasteDigest(decided)}\n\nHis taste:\n${tasteLessons || "- not learned yet"}\n\n${guide.jarne ? `${guide.jarne}\n\n` : ""}Candidates:\n${list}\n\nFor each index: taste 0-10 and reason in one Dutch sentence.` });
      for (const r of alive()) {
        const c = crit.reviews.find((x) => String(x.index) === r.id);
        const t = taste.judgements.find((x) => String(x.index) === r.id);
        if (!c) { r.gates.push("niet beoordeeld door de criticus"); continue; }
        r.scores = channelScores({ ...c.scores, ...(t ? { taste: t.taste } : {}) }, r.concept.firstChannel);
        r.total = totalScore(r.scores);
        r.critic = c.attack.slice(0, 400);
        r.taste = t?.reason.slice(0, 300);
        r.gates.push(...criticGates(r.scores, c));
      }
    }

    // 2b. Targeted proof (23 Dec): the best candidates that fail ONLY on evidence get one payment-proof search each, then
    // the same critic judges them again with what was found. Never a lower bar: same gates, only real URLs.
    const targets = proofTargets(rows, origin === "until" ? MAX_PROOF_LOOKUPS : 3);
    if (targets.length) await proveCandidates(targets);

    // 3. Convergent: the best few debated with the stronger model (proposer rebuttal, then a verdict).
    const finalists = ranked(rows).slice(0, s.finalists);
    if (finalists.length) {
      await assertCap(s, now, "het debat");
      const list = finalists.map((r) => `#${r.id} ${JSON.stringify(r.concept)}\nCritic: ${r.critic}\nTaste judge: ${r.taste ?? "-"}\nScores: ${JSON.stringify(r.scores)}`).join("\n\n");
      const deb = await ai.json({ agentId: LAB_AGENT, purpose: "idea_lab_debate", model: config.models.mid, effort: "medium", schema: DebateSchema, maxTokens: 8000,
        system: `You run the final debate of an idea lab. ${ABOUT}\n\n${CRITIC_RUBRIC}\n\n${guide.critic}`,
        prompt: `${list}\n\nFor each finalist: rebuttal = the proposer's best answer to the critic (Dutch, max 2 sentences); then judge honestly whether the idea still stands ` +
          "(verdict pass/fail: fail when it is basic, local, unproven, risky, or the first buyers are wishful, as the rubric defines them; needing our own audience alone is no reason to fail), final scores 0-10, and summary = " +
          "the debate in 2 Dutch sentences. Pass at most 3." });
      for (const r of finalists) {
        const d = deb.rounds.find((x) => String(x.index) === r.id);
        if (!d) continue;
        r.rebuttal = d.rebuttal.slice(0, 400);
        r.debate = d.summary.slice(0, 500);
        r.scores = channelScores({ ...d.scores, ...(r.scores.taste != null ? { taste: r.scores.taste } : {}) }, r.concept.firstChannel);
        r.total = totalScore(r.scores);
        r.gates.push(...criticGates(r.scores, { basic: false, local: false, unproven: false, needsAudience: false, banRisk: false }));
        if (d.verdict === "fail") r.gates.push("verloor het debat");
        r.verdict = r.gates.length ? "rejected" : "shortlist";
      }
    }
  } catch (err) {
    if (!(err instanceof CapReached)) throw err;
    capStop = err.message;
    await o.log?.warn(`Ideeënlab gestopt: ${err.message}`, undefined, o.taskId);
  }

  // 4. Pitches: at most the daily number over every run today, only ones that survived the debate.
  const todayStart = startOfDay(now, config.timezone);
  const pitchedToday = await db.ideaCandidate.count({ where: { verdict: "pitched", createdAt: { gte: todayStart } } });
  // The keep-going mode pitches every idea that passes, up to what its target still needs (Jarne, 23 Dec: "minstens 5").
  const room = origin === "until" ? Math.max(0, o.pitchLimit ?? 0) : s.pitchesPerDay - pitchedToday;
  const winners = pickWinners(rows.filter((r) => r.verdict === "shortlist"), room);
  const pitched: string[] = [];
  // With the real model the team hears a pitch first (Overleg setting pitchToTeam); a test's fake model pitches straight away.
  const team = o.team ?? (ai === realAi && (await loadOverlegSettings()).pitchToTeam);
  for (const w of winners) {
    try { await assertCap(s, now, "het schrijven van de pitch"); } catch (err) { if (err instanceof CapReached) { capStop = err.message; break; } throw err; }
    const citedUrls = new Set([...(w.concept.demandUrls ?? []), ...w.concept.evidenceUrls].map((u) => normalizeUrl(u)));
    const ev = evidence.filter((e) => citedUrls.has(e.url));
    const gapsEv = ev.filter((e) => e.kind === "demand-gap");
    const moneyEv = ev.filter((e) => e.kind !== "demand-gap");
    const demandInfo: IdeaDemand = ideaDemand(gapsEv, w.concept.startCost ?? null, w.concept.firstChannel ?? null);
    const p = await ai.json({ agentId: LAB_AGENT, purpose: "idea_lab_pitch", model: config.models.mid, effort: "medium", schema: PitchSchema, maxTokens: 6000,
      system: `You write a pitch for Jarne in Dutch, on his phone (Telegram). ${ABOUT} Honest about money, never promise income.`,
      prompt: `Idea: ${JSON.stringify(w.concept)}\nDemand (what people search or ask):\n${gapsEv.map((e) => `- ${evidenceText(e)}`).join("\n") || "- (none cited)"}\n` +
        `Evidence of payment:\n${moneyEv.map((e) => (e.kind === "payment" ? `- ${paymentLine(e)}` : `- ${e.what} (${e.payer}, ${e.amount}) ${e.url}`)).join("\n")}\nStart cost: ${startCostText(w.concept.startCost)}\nDebate: ${w.debate}\nCritic: ${w.critic}\n\n` +
        "body: the full pitch, max 3000 characters, short sentences, with these headed sections: 💡 title line; Het idee; " +
        "🔎 Zoekvraag (what people search or ask, how often, what answers exist now, with the source domain); Wat we verkopen en aan wie (prijs); " +
        "Waarom je hier zelf niet op kwam; Bewijs (with the $ figure and the source domain); 📣 Eerste klanten (the firstChannel: how the first 10 buyers are reached and whether it needs our one mailbox of 20 a day); Waarom wij (our advantage); " +
        "💶 Startkosten (one-off and per month before the first sale) en tijd tot de eerste euro; Wat de criticus zei (and the answer); Eerste stap. " +
        "The other fields: short versions (summary max 20 words, money with a monthly range, cost = the start cost)." });
    // The demand evidence is always in the pitch, also when the model left the section out.
    const withDemand = /Zoekvraag/i.test(p.body) || !demandInfo.gaps.length ? p.body : `${p.body.trim()}\n\n${demandSection(demandInfo)}`;
    // ... and how the first customers are reached (Idea bar widened, 22 Dec).
    const body = /Eerste klanten/i.test(withDemand) ? withDemand : `${withDemand.trim()}\n\n${channelSection(demandInfo.firstChannel)}`;
    const input: PitchInput = { kind: "new_business", origin: "pitch", title: w.concept.title.slice(0, 120), summary: p.summary.slice(0, 2000), whyNow: p.whyNow.slice(0, 2000),
      money: p.money.slice(0, 2000), cost: p.cost.slice(0, 1000), effort: p.effort.slice(0, 100), firstStep: p.firstStep.slice(0, 2000), risks: p.risks.slice(0, 2000), outsideBox: true,
      sources: [...gapsEv, ...moneyEv].map((e) => ({ url: e.url, title: `${e.kind === "demand-gap" ? "Zoekvraag: " : ""}${e.what}`.slice(0, 200) })).slice(0, 6), body: body.slice(0, 3800),
      demand: demandInfo };
    w.verdict = "pitched";
    if (team) {
      // The team hears it first; the day tick collects their opinions, the lab revises, then it reaches Jarne.
      await openPitch({ from: LAB_AGENT, topic: input.title, plan: input.body ?? input.summary, finisher: "idea_lab", byRelevance: true, payload: { pitch: input, runId, title: w.concept.title.slice(0, 160) }, dedupeKey: `pitch:idea:${runId}:${w.concept.title.slice(0, 80)}`, now });
    } else {
      const idea = await createPitch(input, now);
      w.ideaId = idea.id;
    }
    pitched.push(w.concept.title);
    for (const e of ev) await db.ideaEvidence.update({ where: { id: e.id }, data: { usedCount: { increment: 1 } } });
  }
  // Stopped by the budget before a verdict: kept as "unjudged" for the next run (never thrown away, 25 Dec).
  if (capStop) for (const r of rows) if (!r.gates.length && r.verdict !== "pitched") r.verdict = "unjudged";
  const unjudged = rows.filter((r) => r.verdict === "unjudged").length;
  if (waitingIds.length) await db.ideaCandidate.deleteMany({ where: { id: { in: waitingIds } } });
  await store(rows);
  const spent = await labSpentToday(now);
  const summary = { origin, candidates: rows.length, unjudged, carried: waiting.length, passedGates: ranked(rows).filter((r) => r.verdict !== "unjudged").length, finalists: rows.filter((r) => r.debate).length, pitched, learnedFrom: learned.ideas, spentCents: Math.round(spent.claude * 100) / 100,
    ...(o.round ? { round: o.round } : {}), capStop,
    /** How many candidates fell on each gate, and the targeted proof of the round (23 Dec). */
    gateCounts: gateCounts(rows.filter((r) => r.gates.length)), proof,
    /** Paid pain first (23 Dec): lookups, items found, items shown to the generator, and whether it built from them. */
    paidPain: { lookups: paidPain?.lookups ?? 0, found: paidPain?.found ?? 0, offered: payments.length, evidenceFirst },
    /** Why each candidate fell, for the next round of the keep-going mode. */
    fails: rows.filter((r) => r.gates.length).map((r) => ({ title: r.concept.title, gates: r.gates, critic: r.critic ?? null })) };
  const { fails: _fails, ...stored } = summary;
  await setSetting(LAST_RUN_KEY, { at: now.toISOString(), ...stored });
  const why = Object.entries(summary.gateCounts).slice(0, 4).map(([k, n]) => `${gateNl(k)} ${n}×`).join(", ");
  await o.log?.info(`Ideeënlab (${origin}): ${rows.length} kandidaten${waiting.length ? ` (bewaard uit de vorige run, geen nieuwe bedacht)` : ""}, ${unjudged ? `${unjudged} nog niet beoordeeld en bewaard, ` : ""}${summary.passedGates} door de poorten, ${summary.finalists} in het debat, ${pitched.length} gepitcht` +
    `${pitched.length ? `: ${pitched.join(" · ")}` : ""}${why ? ` (faalden op: ${why})` : ""}` +
    `${paidPain ? `; betaalde pijn: ${paidPain.lookups} gezocht, ${paidPain.found} gevonden, ${payments.length} aangeboden${evidenceFirst ? " (bewijs eerst)" : ""}` : ""}` +
    `${proof.searched ? `; gericht bewijs: ${proof.searched} gezocht, ${proof.found} gevonden, ${proof.rescued} gered` : ""}. Kost vandaag ${eur(spent.claude)} Claude${spent.grok ? ` + ${eur(spent.grok)} Grok` : ""}.`, summary, o.taskId);
  if (!pitched.length && origin === "daily") await toDigest("ideeen", `Ideeënlab: ${rows.length} kandidaten, geen enkele overleefde het debat (zie Ideeën)`, { kind: "idea_lab", now });
  return summary;
}

// ---------- keep going until N pass (Jarne, 23 Dec: "blijf nadenken totdat ze mij op zijn minst 5 ideeën geven die erdoor geraken") ----------

export const UNTIL_KEY = "ideas.until";
/** Optional { capCents } for the keep-going mode's extra lab budget (default €2, max €3, see untilSettings). */
export const UNTIL_SETTINGS_KEY = "ideas.untilSettings";
/** The keep-going mode stops before a round once the Brain's whole API spend today reaches this share of its daily cap, so other agents keep room. */
export const UNTIL_GLOBAL_SHARE = 0.8;

/** Ideas of one keep-going run that passed every gate and the debate and were pitched (from the database, so a retry counts right). */
const untilPassed = async (id: string) => db.ideaCandidate.findMany({ where: { runId: { startsWith: `until-${id}-` }, verdict: "pitched" }, select: { title: true }, orderBy: { createdAt: "asc" } });

/**
 * Lab rounds back to back until `target` ideas passed (pitched) or a hard stop: `maxRounds`, the mode's extra lab budget,
 * the Brain's day budget (80% before a round; BudgetExceededError of src/lib/claude.ts during one). Every round gets its
 * own market plan and the previous rounds' failures as "avoid". Safe to re-run: an unfinished run of today continues
 * (same id, next round, passes counted from the database); a finished one starts a new run only when asked again.
 * Never lowers a gate: it only tries more, different candidates.
 */
export async function runUntil(o: { target?: unknown; maxRounds?: unknown; now?: Date; ai?: Ai; team?: boolean; log?: TaskContext["log"]; taskId?: string;
  /** Jarne's own run from the Ideeën page (25 Dec): allowed while paused, with its own budget (EUR cents, at most €3). */
  manual?: boolean; budgetCents?: unknown } = {}): Promise<UntilState | (UntilState & { skipped: string })> {
  const clock = () => o.now ?? new Date();
  const ai = o.ai ?? realAi;
  const prev = await getSetting<UntilState>(UNTIL_KEY);
  // Paused (25 Dec): no keep-going run from the schedule, the chat or an agent; the last run's state stays as it is.
  if (!o.manual && (await loadLabPause()).paused) {
    return { ...(prev ?? { id: "", status: "gestopt" as const, target: 0, maxRounds: 0, round: 0, passed: 0 }), skipped: LAB_PAUSED_MSG };
  }
  const stored = (await getSetting<{ capCents?: unknown }>(UNTIL_SETTINGS_KEY)) ?? {};
  const man = o.manual ? manualRun({ target: o.target, maxRounds: o.maxRounds, budgetCents: o.budgetCents }) : null;
  const set = man ? { target: man.target, maxRounds: man.maxRounds, capCents: man.budgetCents } : untilSettings({ target: o.target, maxRounds: o.maxRounds, capCents: stored.capCents });
  const startNow = clock();
  const resume = prev?.status === "bezig" && prev.target === set.target && !!prev.manual === !!o.manual && prev.startedAt && today(new Date(prev.startedAt)) === today(startNow);
  /** The lab's spend when the run started: a round's cost is measured from here, and a manual run's budget counts from here. */
  const spentAtStart = resume && prev!.spentAtStart != null ? prev!.spentAtStart : Math.round((await labSpentToday(startNow)).claude * 100) / 100;
  /** The run's absolute cap on the lab's spend today. */
  const capTotal = man ? spentAtStart + man.budgetCents : (await loadLabSettings()).capCents + set.capCents;
  const id = resume ? prev!.id : startNow.getTime().toString(36);
  let round = resume ? prev!.round : 0;
  let titles = (await untilPassed(id)).map((r) => r.title);
  /** Per round: candidates, passes and how many fell on each gate (23 Dec: the dashboard shows why). */
  const rounds: UntilRound[] = resume ? [...(prev!.rounds ?? [])] : [];
  const state = (status: UntilState["status"], reason: string | null = null): UntilState => ({
    id, status, target: set.target, maxRounds: set.maxRounds, round, passed: titles.length, titles, reason,
    startedAt: resume ? prev!.startedAt : startNow.toISOString(), updatedAt: clock().toISOString(), rounds: rounds.slice(-set.maxRounds),
    spentAtStart, ...(man ? { manual: true, budgetCents: man.budgetCents } : {}),
  });
  // Why earlier rounds failed, so the next one learns from it: this run's (a resumed run reads them back) or, for a new
  // run, every candidate the lab rejected in the last 24 hours (a restart must not repeat tonight's titles and mistakes).
  const fails: { title: string; gates: string[]; critic: string | null }[] =
    (await db.ideaCandidate.findMany({
      where: resume ? { runId: { startsWith: `until-${id}-` }, verdict: "rejected" } : { verdict: "rejected", createdAt: { gte: new Date(startNow.getTime() - 24 * 3600_000) } },
      orderBy: { createdAt: "desc" }, take: 30, select: { title: true, gates: true, critic: true },
    })).map((r) => ({ title: r.title, gates: r.gates as string[], critic: r.critic }));
  let stop: string | null = null;
  await setSetting(UNTIL_KEY, state("bezig"));
  while (titles.length < set.target && round < set.maxRounds) {
    const spent = await apiSpendTodayCents(clock());
    if (spent >= config.budget.dailyApiCapCents * UNTIL_GLOBAL_SHARE) { stop = `dagbudget van de Brain bijna op (${eur(spent)} van ${eur(config.budget.dailyApiCapCents)})`; break; }
    // A round only starts when its whole cost fits (25 Dec: on 24 and 25 Dec a round paid its research and 8 candidates
    // and stopped before the critic). Kept candidates only need the judging.
    const kept = (await unjudgedCandidates(clock(), 1)).length > 0;
    const short = roundStop({ spentCents: (await labSpentToday(clock())).claude, capCents: capTotal, estimateCents: kept ? JUDGE_ONLY_CENTS : roundEstimate(rounds, spentAtStart) });
    if (short) { stop = short; break; }
    round++;
    await setSetting(UNTIL_KEY, state("bezig"));
    let r: Awaited<ReturnType<typeof runLab>>;
    try {
      r = await runLab({ origin: "until", untilId: id, round, pitchLimit: set.target - titles.length, capTotalCents: capTotal, manual: o.manual, avoid: avoidBlock(fails),
        now: clock(), ai, team: o.team, log: o.log, taskId: o.taskId });
    } catch (err) {
      if (err instanceof BudgetExceededError) { stop = "dagbudget van de Brain op"; break; }
      throw err; // the task is retried and continues this run
    }
    titles = (await untilPassed(id)).map((x) => x.title);
    if ("skipped" in r) { stop = String(r.skipped); break; }
    fails.unshift(...r.fails);
    fails.splice(30);
    const info: UntilRound = { round, candidates: r.candidates, pitched: r.pitched.length, gates: r.gateCounts, proof: r.proof, paidPain: r.paidPain, spentCents: r.spentCents,
      ...(r.unjudged ? { unjudged: r.unjudged } : {}), ...(r.carried ? { carried: r.carried } : {}) };
    rounds.push(info);
    await setSetting(UNTIL_KEY, state("bezig"));
    await o.log?.info(`Ideeënlab tot ${set.target}: ${untilRoundLine(info)} (totaal ${titles.length})`, { round, pitched: r.pitched, gates: r.gateCounts, proof: r.proof, paidPain: r.paidPain }, o.taskId);
    if (r.capStop) { stop = r.capStop; break; }
  }
  const done = titles.length >= set.target;
  const final = state(done ? "klaar" : "gestopt", done ? null : stop ?? `maximum van ${set.maxRounds} rondes bereikt`);
  await setSetting(UNTIL_KEY, final);
  const line = `Ideeënlab: ${untilLine(final)}${titles.length ? `: ${titles.join(" · ")}` : ""} (zie Ideeën)`;
  await toDigest("ideeen", line.slice(0, 400), { kind: "idea_until", now: clock() });
  await (done ? o.log?.info(line, final, o.taskId) : o.log?.warn(line, final, o.taskId));
  return final;
}

// ---------- the weekly retro ----------

const RetroSchema = z.object({
  lessons: z.array(z.object({ key: z.string(), rule: z.string(), polarity: z.enum(["avoid", "prefer"]), why: z.string() })),
  generatorNotes: z.string(), criticNotes: z.string(), summary: z.string(),
});

export async function loadScoreboard(now = new Date()): Promise<Scoreboard> {
  const ideas = await db.idea.findMany({ where: { createdAt: { gte: new Date(now.getTime() - 120 * 86_400_000) } }, select: { id: true, createdAt: true, decidedAt: true, status: true, feedback: true, businessId: true, title: true } });
  const labIds = new Set((await db.ideaCandidate.findMany({ where: { ideaId: { not: null } }, select: { ideaId: true } })).map((c) => c.ideaId));
  const bizIds = [...new Set(ideas.map((i) => i.businessId).filter((b): b is string => !!b))];
  const sales = new Map<string, number>();
  for (const b of bizIds) {
    const rows = await db.sale.findMany({ where: { agentId: { in: await agentIdsOf(b) } }, select: { amountCents: true } });
    sales.set(b, rows.reduce((a, r) => a + r.amountCents, 0));
  }
  return scoreboard(ideas.map((i) => ({ ...i, lab: labIds.has(i.id) })), sales, now);
}

/** The agents whose sales count for a business (from the agent definitions). */
async function agentIdsOf(businessId: string): Promise<string[]> {
  const { agents } = await import("./index.js");
  return [...agents.values()].filter((a) => a.businessId === businessId).map((a) => a.id);
}

export async function runRetro(o: { now?: Date; ai?: Ai; log?: TaskContext["log"]; taskId?: string } = {}) {
  const now = o.now ?? new Date();
  const ai = o.ai ?? realAi;
  await seedLessons();
  const votes = await learnFromVotes(now);
  // Paused (25 Dec): his votes are still learned (free), but no model call, no new coach notes and no digest line.
  if ((await loadLabPause()).paused) return { skipped: LAB_PAUSED_MSG, votes: votes.ideas };

  // Outcomes: a built idea whose business sold something counts once for its advantage.
  const done = (await getSetting<string[]>(OUTCOMES_KEY)) ?? [];
  const board = await loadScoreboard(now);
  const built = await db.idea.findMany({ where: { status: "done", businessId: { not: null }, id: { notIn: done } }, select: { id: true, businessId: true } });
  const outcomeSignals: Signal[] = [];
  for (const b of built) {
    const sold = (await db.sale.count({ where: { agentId: { in: await agentIdsOf(b.businessId!) } } })) > 0;
    if (!sold) continue;
    const c = await db.ideaCandidate.findFirst({ where: { ideaId: b.id }, select: { concept: true } });
    if (c) outcomeSignals.push(...voteSignals("build", c.concept as unknown as Concept).map((x) => ({ ...x, why: "bracht geld op" })));
    done.push(b.id);
  }
  const outcomeChanges = await learn(outcomeSignals, "outcome", now);
  await setSetting(OUTCOMES_KEY, done);
  await setSetting(SCOREBOARD_KEY, { at: now.toISOString(), ...board });

  // The model compares what was pitched with what Jarne chose and proposes taste lessons and coach notes.
  const s = await loadLabSettings();
  let retro: z.infer<typeof RetroSchema> | null = null;
  const since = new Date(now.getTime() - 14 * 86_400_000);
  const cands = await db.ideaCandidate.findMany({ where: { createdAt: { gte: since } }, select: { title: true, verdict: true, gates: true, total: true, ideaId: true } });
  const pitchedIdeas = await db.idea.findMany({ where: { id: { in: cands.map((c) => c.ideaId).filter((x): x is string => !!x) } }, select: { id: true, title: true, status: true, feedback: true } });
  const gateCount = new Map<string, number>();
  for (const c of cands) for (const g of c.gates as string[]) { const k = g.split(":")[0]; gateCount.set(k, (gateCount.get(k) ?? 0) + 1); }
  const lessons = await allLessons();
  try {
    await assertCap(s, now, "de retro");
    retro = await ai.json({ agentId: LAB_AGENT, purpose: "idea_lab_retro", model: config.models.cheap, effort: "medium", schema: RetroSchema, maxTokens: 4000,
      system: `You run the weekly retro of an idea lab, like a trader's post-mortem. ${ABOUT} Learn what Jarne wants from his choices. You may only add taste lessons (key starts with "taste-"); never touch or loosen the hard rules.`,
      prompt: `Pitched in the last 2 weeks and Jarne's vote:\n${pitchedIdeas.map((i) => `- ${i.title}: ${i.status}${i.feedback ? ` ("${i.feedback}")` : ""}`).join("\n") || "- none"}\n\n` +
        `Candidates: ${cands.length}; why they fell: ${[...gateCount].map(([k, v]) => `${k} ${v}x`).join(", ") || "-"}\n\nCurrent lessons:\n${lessons.map((l) => `- [${l.kind}/${l.status}] ${l.key}: ${l.rule}`).join("\n")}\n\n` +
        "Give up to 3 new taste lessons (only what the votes really show), coach notes for the generator and for the critic (max 80 words each, English), and a summary in one Dutch sentence." });
  } catch (err) {
    if (!(err instanceof CapReached)) throw err;
    await o.log?.warn(`Ideeënlab-retro zonder model: ${err.message}`, undefined, o.taskId);
  }
  const accepted: string[] = [];
  const refused: string[] = [];
  if (retro) {
    const sig: Signal[] = [];
    for (const l of retro.lessons.slice(0, 3)) {
      const key = l.key.startsWith("taste-") ? l.key.slice(0, 60) : `taste-${l.key}`.slice(0, 60);
      const why = guardRetroLesson({ key, rule: l.rule, polarity: l.polarity }, lessons);
      if (why) { refused.push(`${key} (${why})`); continue; }
      sig.push({ key, dir: "support", rule: l.rule.slice(0, 300), polarity: l.polarity, why: `retro: ${l.why.slice(0, 200)}` });
      accepted.push(key);
    }
    await learn(sig, "retro", now);
    await saveGuidance({ generator: retro.generatorNotes, critic: retro.criticNotes }, `retro ${today(now)}: ${retro.summary}`, now);
    // New coach notes change the critic: check it against the calibration set right away (it reverts notes that break it).
    await enqueueOnce(LAB_AGENT, "idea_calibrate", { reason: "retro" });
  }
  const w = board.weeks[0];
  const line = `Ideeënlab-week: ${w ? `${w.pitched} gepitcht, ${w.build} gekozen, ${w.no} nee${w.basicComplaints ? `, ${w.basicComplaints}× "te basic"` : ""}` : "nog geen pitches"}` +
    `; ${board.built} gebouwd${board.firstEuro ? `, eerste euro: ${board.firstEuro.title}` : ""}; ${accepted.length} nieuwe kandidaat-les(sen)${retro ? `. ${retro.summary.slice(0, 120)}` : ""}`;
  await toDigest("ideeen", line, { kind: "idea_retro", now });
  await o.log?.info(line, { votes: votes.ideas, outcomeChanges, accepted, refused }, o.taskId);
  return { votes: votes.ideas, changes: [...votes.changes, ...outcomeChanges], accepted, refused, scoreboard: board };
}

// ---------- calibration of the critic (18 Dec) ----------

export const CALIBRATION_KEY = "ideas.calibration";

export interface CalRun extends CalSummary { variant: "current" | "legacy"; rows: CalRow[] }
export interface StoredCalibration {
  at: string; model: string; guidanceVersion: number; reason: string;
  current: CalRun; legacy?: CalRun; reverted?: { from: number; to: number } | null;
  history: { at: string; ok: boolean; guidanceVersion: number; positives: CalSummary["positives"]; negatives: CalSummary["negatives"]; misses: string[] }[];
}

/**
 * Runs the real critic (same prompt, same cheap model, same gates as the daily lab) on the calibration set: Jarne's
 * approved ideas must pass, his rejected ones must fail. Weekly and after every retro. On a miss: a digest line, and
 * when the retro's new coach notes broke a calibration that passed before, those notes are reverted (the lab's own,
 * reversible guidance; the rubric in code is Claude's to fix through the Verbeterlijst). `legacy` also scores the
 * 15-17 Dec critic for a before/after comparison. Costs 1-2 cheap calls within the lab's daily cap.
 */
export async function runCalibration(o: { now?: Date; ai?: Ai; legacy?: boolean; reason?: string; log?: TaskContext["log"]; taskId?: string } = {}) {
  const now = o.now ?? new Date();
  const ai = o.ai ?? realAi;
  const s = await loadLabSettings();
  await seedLessons();
  // Paused (25 Dec): no weekly check of a critic that judges nothing; quiet.
  if ((await loadLabPause()).paused) return { skipped: LAB_PAUSED_MSG };
  try { await assertCap(s, now, "de ijking"); } catch (err) {
    if (err instanceof CapReached) { await o.log?.warn(`Ideeënlab-ijking overgeslagen: ${err.message}`, undefined, o.taskId); return { skipped: err.message }; }
    throw err;
  }
  const guide = await currentGuidance();
  // Jarne's "nee" with a reason joins the held-out items (22 Dec): the critic must reject those kinds of ideas too.
  const SET = [...CALIBRATION_SET, ...(await feedbackCalibration())];
  const run = async (variant: "current" | "legacy"): Promise<CalRun> => {
    const list = variant === "current"
      ? criticCandidateList(SET.map((it, i) => ({ id: String(i), concept: it.concept, evidence: it.evidence })))
      : SET.map((it, i) => `#${i} ${JSON.stringify(it.concept)}`).join("\n");
    const crit = await ai.json({ agentId: LAB_AGENT, purpose: `idea_lab_calibrate_${variant}`, model: config.models.cheap, effort: "medium", schema: CriticSchema, maxTokens: 8000,
      system: variant === "current" ? criticSystem(guide.critic, calibrationAnchors()) : legacyCriticSystem(guide.critic),
      prompt: `Candidates:\n${list}\n\n${CRITIC_TASK}` });
    const rows = judgeCalibration(SET, crit.reviews);
    return { variant, rows, ...calibrationSummary(rows) };
  };
  const current = await run("current");
  let legacy: CalRun | undefined;
  if (o.legacy) {
    try { await assertCap(s, now, "de oude criticus"); legacy = await run("legacy"); }
    catch (err) { if (!(err instanceof CapReached)) throw err; }
  }

  const prev = await getSetting<StoredCalibration>(CALIBRATION_KEY);
  const history = prev?.history ?? [];
  let reverted: StoredCalibration["reverted"] = null;
  if (!current.ok && guide.version > 0) {
    // The last version of the coach notes that passed, older than the current one: go back to it.
    const good = history.find((h) => h.ok && h.guidanceVersion < guide.version && h.guidanceVersion > 0);
    if (good) { await revertGuidance(good.guidanceVersion, now); reverted = { from: guide.version, to: good.guidanceVersion }; }
  }
  const stored: StoredCalibration = {
    at: now.toISOString(), model: config.models.cheap, guidanceVersion: guide.version, reason: o.reason ?? "wekelijks",
    current, ...(legacy ? { legacy } : {}), reverted,
    history: [{ at: now.toISOString(), ok: current.ok, guidanceVersion: guide.version, positives: current.positives, negatives: current.negatives, misses: current.misses }, ...history].slice(0, 12),
  };
  await setSetting(CALIBRATION_KEY, stored);
  const extra = reverted ? ` Richtlijnen van versie ${reverted.from} teruggezet naar ${reverted.to}.` : "";
  if (!current.ok) {
    await toDigest("ideeen", `${current.line}${extra}`, { kind: "idea_calibration", now });
    await o.log?.warn(`${current.line}${extra}`, { misses: current.misses, legacy: legacy ? { ok: legacy.ok, misses: legacy.misses } : undefined }, o.taskId);
  } else {
    await o.log?.info(`${current.line}${legacy ? ` (oude criticus: ${legacy.positives.passed}/${legacy.positives.of} door, ${legacy.negatives.failed}/${legacy.negatives.of} tegengehouden)` : ""}`, { legacy: legacy?.misses }, o.taskId);
  }
  return { ok: current.ok, misses: current.misses, positives: current.positives, negatives: current.negatives, reverted, legacy: legacy ? { ok: legacy.ok, misses: legacy.misses } : undefined };
}

// ---------- the dashboard ----------

export async function labView(now = new Date()) {
  await seedLessons();
  const calibration = await getSetting<StoredCalibration>(CALIBRATION_KEY);
  const until = await getSetting<UntilState>(UNTIL_KEY);
  const [settings, spent, evidenceCount, evidence, lastRun, guidance, lessons, board] = await Promise.all([
    loadLabSettings(), labSpentToday(now), db.ideaEvidence.count(), db.ideaEvidence.findMany({ where: { kind: { notIn: ["demand-gap", ...TREND_KINDS] } }, orderBy: { createdAt: "desc" }, take: 8 }),
    getSetting<Record<string, unknown>>(LAST_RUN_KEY), getSetting<StoredGuidance>(GUIDANCE_KEY), db.ideaLesson.findMany({ orderBy: [{ kind: "asc" }, { support: "desc" }] }), loadScoreboard(now),
  ]);
  const [demandCount, demandTop, demandRun] = await Promise.all([
    db.ideaEvidence.count({ where: { kind: "demand-gap" } }),
    // Puzzle and game Q&A is no business demand (25 Dec): rows already in the bank are left out here.
    db.ideaEvidence.findMany({ where: { kind: "demand-gap", createdAt: { gte: new Date(now.getTime() - 14 * 86_400_000) } }, orderBy: [{ demandScore: "desc" }, { createdAt: "desc" }], take: 120,
      select: { url: true, what: true, demand: true, answers: true, demandScore: true, source: true, sector: true, usedCount: true, createdAt: true } }).then((rows) => rows.filter((r) => !isNoiseGap(r)).slice(0, 12)),
    getSetting<DemandRun>(DEMAND_RUN_KEY),
  ]);
  const [trendCount, trendTop, trendRun, trendOff, inbox] = await Promise.all([
    db.ideaEvidence.count({ where: { kind: "trend" } }),
    db.ideaEvidence.findMany({ where: { kind: "trend", createdAt: { gte: new Date(now.getTime() - 7 * 86_400_000) } }, orderBy: [{ demandScore: "desc" }, { createdAt: "desc" }], take: 120,
      select: { url: true, what: true, demand: true, answers: true, demandScore: true, source: true, sector: true, usedCount: true, createdAt: true } }).then((rows) => rows.filter((r) => !isNoiseTrend(r)).slice(0, 12)),
    getSetting<TrendRun>(TREND_RUN_KEY), getSetting<{ off?: string[] }>(TREND_SOURCES_KEY), inboxView(20),
  ]);
  const latest = await db.ideaCandidate.findFirst({ orderBy: { createdAt: "desc" }, select: { runId: true } });
  const candidates = (latest ? await db.ideaCandidate.findMany({ where: { runId: latest.runId }, orderBy: { total: "desc" } }) : [])
    .map((c) => ({ ...c, verdict: isUnjudged({ verdict: c.verdict, gates: c.gates, critic: c.critic, total: c.total }) ? "unjudged" : c.verdict, gates: (Array.isArray(c.gates) ? (c.gates as string[]) : []).map(gateNl) }));
  // Paused, what waits for Jarne, and what the lab really cost (25 Dec).
  const pause = await loadLabPause();
  const labCands = await db.ideaCandidate.findMany({ where: { ideaId: { not: null } }, select: { ideaId: true } });
  const labIdeas = await db.idea.findMany({ where: { id: { in: labCands.map((c) => c.ideaId!).filter(Boolean) } }, orderBy: { createdAt: "desc" }, select: { id: true, title: true, status: true, createdAt: true } });
  const openPitches = labIdeas.filter((i) => i.status === "new").map((i) => ({ id: i.id, title: i.title, createdAt: i.createdAt }));
  const costRows = await db.cost.findMany({ where: { agentId: LAB_AGENT, category: { in: ["claude_api", "grok_api"] }, occurredAt: { gte: new Date(`${LAB_SINCE}T00:00:00Z`).getTime() < now.getTime() - 15 * 86_400_000 ? new Date(`${LAB_SINCE}T00:00:00Z`) : new Date(now.getTime() - 15 * 86_400_000) } },
    select: { amountCents: true, currency: true, category: true, occurredAt: true } });
  const spend = labSpend(
    costRows.map((r) => ({ day: pragueClock(r.occurredAt).day, cents: r.amountCents * (r.currency.toUpperCase() === "USD" ? config.budget.usdToEur : 1), grok: r.category === "grok_api" })),
    labIdeas.map((i) => ({ day: pragueClock(i.createdAt).day, status: i.status })), { today: today(now), since: LAB_SINCE });
  const waiting = (await unjudgedCandidates(now, 50)).length;
  const built = await db.idea.findMany({ where: { status: { in: ["build", "done"] } }, orderBy: { decidedAt: "desc" }, take: 20, select: { id: true, title: true, status: true, businessId: true } });
  await seedFeedback();
  await repairPitchBodies().catch(() => 0);
  const [feedbackRows, steer, fromJarne] = await Promise.all([loadFeedback(200), getSetting<JarneSteer>(STEER_KEY), feedbackCalibration()]);
  const byIdea: Record<string, { id: string; text: string; vote: string | null; source: string; at: Date }[]> = {};
  for (const f of feedbackRows) if (f.ideaId) (byIdea[f.ideaId] ??= []).push({ id: f.id, text: f.text, vote: f.vote, source: f.source, at: f.createdAt });
  return {
    feedback: {
      general: feedbackRows.filter((f) => !f.ideaId).slice(0, 20).map((f) => ({ id: f.id, text: f.text, source: f.source, at: f.createdAt })),
      byIdea, steer, stale: steerStale(steer, feedbackRows), count: feedbackRows.length,
    },
    pause: { ...pause, line: pausedLine(pause, openPitches.length), inboxNote: "Een video of link die je zelf stuurt wordt nog wel bekeken: één modeloproep, ongeveer €0,05 per stuk (schatting; nog nooit gebruikt)." },
    openPitches, spend, waiting,
    settings, spentToday: { claudeCents: Math.round(spent.claude * 100) / 100, grokCents: Math.round(spent.grok * 100) / 100 },
    evidence: { count: evidenceCount, latest: evidence },
    demand: { count: demandCount, top: demandTop, lastRun: demandRun ?? null },
    trends: { count: trendCount, top: trendTop, lastRun: trendRun ?? null, sources: [...TREND_SOURCES], off: trendOff?.off ?? [], skipped: SKIPPED_TREND_SOURCES },
    inbox,
    lastRun, candidates, scoreDims: SCORE_DIMS,
    lessons: { kept: lessons.filter((l) => l.status === "kept"), candidate: lessons.filter((l) => l.status === "candidate"), dropped: lessons.filter((l) => l.status === "dropped") },
    scoreboard: board,
    guidance: guidance ? { version: guidance.current.version, at: guidance.current.at, reason: guidance.current.reason, notes: guidance.current.notes, history: guidance.history.map((h) => ({ version: h.version, at: h.at, reason: h.reason })) } : null,
    built, businesses: BUSINESSES.map((b) => ({ id: b.id, name: b.name })),
    calibration: calibration ? { at: calibration.at, reason: calibration.reason, model: calibration.model, guidanceVersion: calibration.guidanceVersion, reverted: calibration.reverted ?? null,
      current: calibration.current, legacy: calibration.legacy ?? null, history: calibration.history } : null,
    until: until ? { ...until, line: untilLine(until), rounds: (until.rounds ?? []).map((r) => ({ ...r, line: untilRoundLine(r) })) } : null,
    calibrationSet: [...CALIBRATION_SET, ...fromJarne].map((i) => ({ key: i.key, title: i.concept.title, expect: i.expect, anchor: i.anchor, source: i.source })),
  };
}
