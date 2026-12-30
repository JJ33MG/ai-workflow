// Every agent learns (Jarne, 15 Dec: "al mijn agents moeten op dezelfde manier als de handelsagent werken, om zichzelf
// constant te proberen verbeteren"). The shared machinery the learning trader, the idea lab and the Datawinkel agent each
// built for themselves, for any agent:
//   evidence bank   daily web research (cheap model); only URLs the search really returned are kept, with the claim and numbers
//   experiments     Experiment without asking (Jarne, 22 Dec): a test inside the boundary (lib/experiments.ts needsJarne)
//                   starts at once (running, with hypothesis, variant(s), end date, metric and baseline); only what Jarne
//                   keeps (spend above the limit, paid ads, stopping a business or channel, real trading) goes
//                   proposed -> approved (only by Jarne) -> running; what a platform's terms forbid is never stored.
//                   Then measured -> kept | dropped, with the numbers. keepExperimenting() keeps one test running per
//                   agent at all times; a lever the code cannot carry out is "manual" (a work block applies it; the
//                   Verbeterlijst shows it) and is never measured as if it ran
//   lessons         candidate -> kept after 2 supports -> dropped when contradicted; hard lessons restored from code at
//                   every step; the retro can only add taste, never loosen a hard rule (same rules as the idea lab)
//   docs            versioned documents (coach guidance, a living strategy) with undo as a new version
//   scoreboard      agent-defined KPIs, one value per day
//   cost cap        per agent per day (setting learn.<agent>.settings, default €0.15, max €0.50), checked before each step
// Learning never spends money or posts by itself: it proposes, Jarne approves.
import { z } from "zod";
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import type { TaskContext } from "../agents/types.js";
import { registerApprovalExecutor, requestApproval } from "./approvals.js";
import { askJson, askResearch, isClaudeConfigured } from "./claude.js";
import { LEVERS, type LeverKey, isLever, isResearchOnly, kpiStuck, leverIssues, leversFor, needsJarne, variantIssues } from "./experiments.js";
import { type LessonLike, type Signal, applySignals, buildGuidance, guardRetroLesson, normalizeUrl, similarity } from "./ideaLab.js";
import { startOfDay } from "./money.js";
import { breinText } from "./breinData.js";
import { colleagueFeed, colleagueNotes, onPitchApproval, openPitch, pitchesToTeam, registerCouncilMember, shareEvidence, shareLessonChange, shareProposal } from "./overleg.js";

// ---------- the agent's definition ----------

export interface KpiDef { key: string; label: string; unit?: string; better: "up" | "down"; /** Ceiling (e.g. 100 for a percentage of pages): a test cannot lift it further. */ max?: number }
export type SeedLesson = Omit<LessonLike, "status" | "support" | "against" | "origin">;

export interface LoopAgent {
  id: string;
  businessId: string | null;
  name: string;
  /** Context for every prompt: what the agent works on (English). */
  about: string;
  kpis: KpiDef[];
  /** Rotating research questions, one per day. */
  lenses: string[];
  /** The agent's own hard rules (the loop adds its own, LOOP_HARD_LESSONS). */
  hardLessons: SeedLesson[];
  /**
   * For an agent that also spends on its normal work under the same id (e.g. crash-explainer drafting e-mails): the daily
   * cap counts only the loop's own calls (purpose "<id>_…"), so drafting never blocks learning and learning never hides it.
   */
  ownCostsOnly?: boolean;
  /**
   * Role tags for the Overleg (lib/overleg.ts): agents of the same business or with a shared tag (e.g. "marketing",
   * "youtube", "markets") receive each other's lessons, evidence and proposals as colleague notes.
   */
  roles?: string[];
}

/** Every learning agent gets these: learning proposes, Jarne approves. */
export const LOOP_HARD_LESSONS: SeedLesson[] = [
  { key: "hard-loop-no-spend", kind: "hard", polarity: "avoid", pattern: null, why: "CLAUDE.md, Every agent learns (Jarne, 15 Dec).",
    rule: "Nooit zelf geld uitgeven of een betaalde test starten: een betaalde test is een voorstel met exact budget, Jarne zet hem zelf aan." },
  { key: "hard-loop-no-post", kind: "hard", polarity: "avoid", pattern: null, why: "CLAUDE.md, Social posts en Autonomy.",
    rule: "Leren post nooit zelf: posts lopen via de bestaande goedkeuring en de autopost-controle." },
  { key: "hard-loop-sources", kind: "hard", polarity: "prefer", pattern: null, why: "Zoals de handelsagent: niets op een uitleg alleen.",
    rule: "Elke bewering met een bron die het zoeken echt teruggaf, en eigen cijfers boven benchmarks." },
];

const registry = new Map<string, LoopAgent>();
export function registerLoopAgent(a: LoopAgent): LoopAgent {
  registry.set(a.id, a);
  registerCouncilMember({ id: a.id, name: a.name, businessId: a.businessId, roles: a.roles ?? [], about: a.about, numbers: () => liveNumbers(a) });
  return a;
}

/** What the agent measures today and which tests it runs: its own facts in every Overleg conversation (28 Dec). */
export async function liveNumbers(a: Pick<LoopAgent, "id" | "kpis">, now = new Date()): Promise<string> {
  const [board, tests] = await Promise.all([
    scoreboardOf(a, now),
    db.learnExperiment.findMany({ where: { agentId: a.id, status: "running" }, orderBy: { startedAt: "asc" }, take: 5 }),
  ]);
  const n = (v: number | null | undefined) => (v == null ? "no data" : String(Math.round(v * 100) / 100));
  return `Own live numbers (measured, newest value; average of the last 7 days vs the 7 before):\n${board.map((k) => `- ${k.label}: ${n(k.latest)} (${n(k.last7)} vs ${n(k.prev7)})`).join("\n") || "- none yet"}\n` +
    `Own tests running now (do not start the same one again):\n${tests.map((t) => `- ${t.title} (until ${t.measureAfter?.toISOString().slice(0, 10) ?? "enough data"})`).join("\n") || "- none"}`;
}
export const loopAgent = (id: string) => registry.get(id) ?? null;
export const loopAgents = () => [...registry.values()];

// ---------- settings and the daily cap ----------

export interface LoopSettings { capCents: number; proposalsPerWeek: number }
export const DEFAULT_LOOP: LoopSettings = { capCents: 15, proposalsPerWeek: 2 };
export const MAX_CAP_CENTS = 50;

/** Within bounds: never more than €0.50 a day, never more than 2 proposals a week. */
export function loopSettings(raw: Partial<Record<keyof LoopSettings, unknown>> | null | undefined): LoopSettings {
  const n = (v: unknown, d: number, lo: number, hi: number) => { const x = Number(v); return v != null && v !== "" && Number.isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x))) : d; };
  const r = raw ?? {};
  return { capCents: n(r.capCents, DEFAULT_LOOP.capCents, 0, MAX_CAP_CENTS), proposalsPerWeek: n(r.proposalsPerWeek, DEFAULT_LOOP.proposalsPerWeek, 0, 2) };
}
export const settingsKey = (agentId: string) => `learn.${agentId}.settings`;
export const loadLoopSettings = async (agentId: string) => loopSettings(await getSetting(settingsKey(agentId)));
export async function saveLoopSettings(agentId: string, patch: Record<string, unknown>) {
  const next = loopSettings({ ...((await getSetting<Record<string, unknown>>(settingsKey(agentId))) ?? {}), ...patch });
  await setSetting(settingsKey(agentId), next);
  return next;
}

/** The agent's Claude spend today (EUR cents, fractional). */
export async function spentToday(agentId: string, now = new Date()): Promise<number> {
  const own = registry.get(agentId)?.ownCostsOnly ? { note: { startsWith: `${agentId}_` } } : {};
  const rows = await db.cost.findMany({ where: { agentId, occurredAt: { gte: startOfDay(now, config.timezone) }, category: "claude_api", ...own }, select: { amountCents: true, currency: true } });
  return rows.reduce((s, r) => s + r.amountCents * (r.currency.toUpperCase() === "USD" ? config.budget.usdToEur : 1), 0);
}

export class LoopCapReached extends Error {}
const eur = (c: number) => `€${(c / 100).toFixed(2).replace(".", ",")}`;

/** Throws LoopCapReached when today's spend has reached the agent's cap; call before every model step. */
export async function assertLoopCap(agentId: string, step: string, now = new Date(), deps?: LoopDeps) {
  // Without a Claude key the real model cannot run: skip the step like at the cap (the agent stays healthy, metrics still count).
  if (deps === realLoopDeps && !isClaudeConfigured()) throw new LoopCapReached(`Claude is niet ingesteld, ${step} overgeslagen`);
  const s = await loadLoopSettings(agentId);
  const spent = await spentToday(agentId, now);
  if (spent >= s.capCents) throw new LoopCapReached(`daglimiet bereikt (${eur(spent)} van ${eur(s.capCents)}) vóór ${step}`);
}

/** The local day (YYYY-MM-DD) in the Brain's time zone. */
export const dayKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: config.timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

// ---------- the scoreboard ----------

export async function recordMetrics(agentId: string, values: Record<string, number | null | undefined>, o: { now?: Date; source?: string } = {}) {
  const day = dayKey(o.now ?? new Date());
  let n = 0;
  for (const [kpi, value] of Object.entries(values)) {
    if (value == null || !Number.isFinite(value)) continue;
    await db.learnMetric.upsert({ where: { agentId_kpi_day: { agentId, kpi, day } }, create: { agentId, kpi, day, value, source: o.source ?? null }, update: { value, source: o.source ?? null } });
    n++;
  }
  return n;
}

export interface Point { day: string; value: number }
export interface KpiTrend { latest: number | null; last7: number | null; prev7: number | null; changePct: number | null; good: boolean | null }

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const shiftDay = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** Last 7 days against the 7 before, from daily points (missing days are skipped, not zero). */
export function kpiTrend(points: Point[], better: KpiDef["better"], today: string): KpiTrend {
  const sorted = [...points].sort((a, b) => a.day.localeCompare(b.day));
  const inRange = (lo: number, hi: number) => sorted.filter((p) => p.day > shiftDay(today, -hi) && p.day <= shiftDay(today, -lo)).map((p) => p.value);
  const last7 = avg(inRange(0, 7));
  const prev7 = avg(inRange(7, 14));
  const changePct = last7 != null && prev7 != null && prev7 !== 0 ? Math.round(((last7 - prev7) / Math.abs(prev7)) * 1000) / 10 : null;
  const good = changePct == null || changePct === 0 ? null : better === "up" ? changePct > 0 : changePct < 0;
  return { latest: sorted.at(-1)?.value ?? null, last7, prev7, changePct, good };
}

export async function scoreboardOf(agent: Pick<LoopAgent, "id" | "kpis">, now = new Date(), days = 28) {
  const today = dayKey(now);
  const rows = await db.learnMetric.findMany({ where: { agentId: agent.id, day: { gt: shiftDay(today, -days) } }, orderBy: { day: "asc" } });
  return agent.kpis.map((k) => {
    const points = rows.filter((r) => r.kpi === k.key).map((r) => ({ day: r.day, value: r.value }));
    return { ...k, points, ...kpiTrend(points, k.better, today) };
  });
}

/** A KPI that already looks back over a number of days ("trips_7d", "reply_pct_14d", "visit_trip_pct_7d"). */
export const isWindowKpi = (kpi: string) => /_\d+d(_|$)/.test(kpi);

/**
 * A KPI over [from, to) by day key; null without data. A daily number is averaged; one that already covers a window is
 * read at its last day (30 Dec: seven rolling weeks averaged gave "4.4 trips per 100 visitors" while it stood at 0.4).
 */
export async function metricAverage(agentId: string, kpi: string, from: Date, to: Date): Promise<number | null> {
  const rows = await db.learnMetric.findMany({ where: { agentId, kpi, day: { gte: dayKey(from), lt: dayKey(to) } }, orderBy: { day: "asc" }, select: { value: true } });
  if (isWindowKpi(kpi)) return rows.at(-1)?.value ?? null;
  return avg(rows.map((r) => r.value));
}

// ---------- lessons ----------

export async function seedLoopLessons(agent: Pick<LoopAgent, "id" | "hardLessons">) {
  // An agent's own seed with a loop key rewords it for that agent (e.g. mkt-roadgem's hard-loop-no-spend beside the ads test).
  const own = new Set(agent.hardLessons.map((l) => l.key));
  for (const l of [...LOOP_HARD_LESSONS.filter((x) => !own.has(x.key)), ...agent.hardLessons]) {
    const hard = l.kind === "hard";
    await db.learnLesson.upsert({
      where: { agentId_key: { agentId: agent.id, key: l.key } },
      create: { agentId: agent.id, key: l.key, rule: l.rule, kind: l.kind, polarity: l.polarity, pattern: l.pattern, why: l.why, status: hard ? "kept" : "candidate", support: hard ? 0 : 1, origin: "seed", keptAt: hard ? new Date() : null },
      // Hard lessons always follow the code: a changed or dropped hard lesson is restored.
      update: hard ? { rule: l.rule, pattern: l.pattern, kind: "hard", polarity: l.polarity, status: "kept", droppedAt: null } : {},
    });
  }
}

export const loopLessons = async (agentId: string): Promise<LessonLike[]> => db.learnLesson.findMany({ where: { agentId }, orderBy: { createdAt: "asc" } });

/** Signals into the agent's lessons (the idea lab's rules: kept after 2 supports, dropped when contradicted). */
export async function learnSignals(agentId: string, signals: Signal[], origin: string, now = new Date()) {
  if (!signals.length) return [];
  const r = applySignals(await loopLessons(agentId), signals, origin, now);
  const touched = new Set(signals.map((s) => s.key));
  for (const l of r.lessons.filter((x) => touched.has(x.key))) {
    const data = { rule: l.rule, kind: l.kind, polarity: l.polarity, pattern: l.pattern, status: l.status, support: l.support, against: l.against, why: l.why, keptAt: l.keptAt ?? null, droppedAt: l.droppedAt ?? null };
    await db.learnLesson.upsert({ where: { agentId_key: { agentId, key: l.key } }, create: { agentId, key: l.key, origin: l.origin, ...data }, update: data });
  }
  // Overleg: a lesson kept or dropped is news for the colleagues (never theirs until it holds in their own data).
  for (const c of r.changes) {
    const l = r.lessons.find((x) => x.key === c.key);
    if (l) await shareLessonChange(agentId, { key: c.key, to: c.to, rule: l.rule, why: l.why }, now);
  }
  return r.changes;
}

// ---------- versioned documents (guidance, strategy) ----------

export async function currentDoc<T = unknown>(agentId: string, kind: string): Promise<{ version: number; at: Date; reason: string; body: T } | null> {
  const d = await db.learnDoc.findFirst({ where: { agentId, kind }, orderBy: { version: "desc" } });
  return d ? { version: d.version, at: d.createdAt, reason: d.reason, body: d.body as T } : null;
}

export async function saveDoc(agentId: string, kind: string, body: unknown, reason: string): Promise<number> {
  const last = await db.learnDoc.findFirst({ where: { agentId, kind }, orderBy: { version: "desc" }, select: { version: true } });
  const version = (last?.version ?? 0) + 1;
  await db.learnDoc.create({ data: { agentId, kind, version, body: body as object, reason: reason.slice(0, 300) } });
  return version;
}

export async function docHistory(agentId: string, kind: string, take = 20) {
  return db.learnDoc.findMany({ where: { agentId, kind }, orderBy: { version: "desc" }, take, select: { version: true, createdAt: true, reason: true } });
}

/** Back to an earlier version, as a new version (so this too can be undone). */
export async function revertDoc(agentId: string, kind: string, version: number) {
  const old = await db.learnDoc.findUnique({ where: { agentId_kind_version: { agentId, kind, version } } });
  if (!old) throw new Error(`Versie ${version} bestaat niet`);
  return saveDoc(agentId, kind, old.body, `teruggezet naar versie ${version}`);
}

/** The rules every prompt gets: hard lessons (from code), kept taste, the retro's coach notes. */
export async function loopGuidance(agentId: string) {
  const g = await currentDoc<{ generator?: string; critic?: string }>(agentId, "guidance");
  const base = { ...buildGuidance(await loopLessons(agentId), g?.body ?? {}), version: g?.version ?? 0 };
  // A running "prompt" experiment: its variant is an extra coach note while it runs (lib/experiments.ts).
  const t = await activeExperiment(agentId, ["prompt"]);
  const v = t ? String((t.variants as string[])[0] ?? "").trim() : "";
  // The second brain (Jarne, 29 Dec): his rules for this business and what its other agents learned; the critic gets the short one.
  const [gb, cb] = await Promise.all([breinText({ agentId, own: false }), breinText({ agentId, own: false, maxChars: 2600 })]);
  if (gb.text) { base.generator = `${gb.text}\n\n${base.generator}`; base.critic = `${cb.text}\nFail a candidate that goes against one of these rules.\n\n${base.critic}`; }
  return v ? { ...base, generator: `${base.generator}\n\nExperiment "${t!.title}" (until ${t!.measureAfter?.toISOString().slice(0, 10) ?? "?"}): ${v}`, critic: `${base.critic}\n\nExperiment running: ${v}` } : base;
}

// ---------- the evidence bank ----------

export interface EvidenceItem { url: string; claim: string; numbers?: string | null; dated?: string | null; topic?: string | null }

/**
 * New evidence only: the URL must be one the search really returned (normalised), not yet in this agent's bank, with a
 * claim. Returns how many were stored.
 */
export async function addEvidence(agentId: string, items: EvidenceItem[], found: Set<string>, source: string): Promise<number> {
  const known = new Set((await db.learnEvidence.findMany({ where: { agentId }, select: { url: true } })).map((e) => e.url));
  const stored: { url: string; claim: string; numbers: string | null }[] = [];
  for (const it of items) {
    const url = normalizeUrl(it.url ?? "");
    if (!url || !found.has(url) || known.has(url) || !it.claim?.trim()) continue;
    known.add(url);
    const row = await db.learnEvidence.create({ data: { agentId, url, claim: it.claim.trim().slice(0, 500), numbers: it.numbers?.trim().slice(0, 200) || null, dated: it.dated?.trim().slice(0, 40) || null, topic: it.topic?.trim().slice(0, 60) || null, source } });
    stored.push(row);
  }
  // Overleg: findings with numbers and a real source are shared with the colleagues (at most 3, one share).
  if (stored.length) await shareEvidence(agentId, stored);
  return stored.length;
}

/** The model and the network, swappable in tests (never the real API there). */
/** (22 Dec, audit: mkt_daily, mkt_propose and growth_daily failed on cut-off JSON) Room for each structured answer of
 *  the loops; the cheap model's thinking counts too, so the old 2,500-5,000 cut answers off and doubled the cost. */
export const JSON_ROOM = { extract: 8000, strategy: 12000, propose: 12000, critic: 6000, small: 6000 } as const;

export interface LoopDeps { json: typeof askJson; research: typeof askResearch }
export const realLoopDeps: LoopDeps = { json: askJson, research: askResearch };

const EvidenceSchema = z.object({ items: z.array(z.object({ url: z.string(), claim: z.string(), numbers: z.string(), dated: z.string(), topic: z.string() })) });

/** Today's lens: rotates by day so the bank fills from many corners. */
export const lensFor = (lenses: string[], now: Date) => lenses[Math.floor(now.getTime() / 86_400_000) % Math.max(1, lenses.length)] ?? "";

/** The daily research step: one web search turn (cheap model, max 4 searches) and one extraction; new evidence in the bank. */
export async function runLoopResearch(agent: LoopAgent, o: { now?: Date; deps?: LoopDeps; focus?: string; log?: TaskContext["log"]; taskId?: string } = {}) {
  const now = o.now ?? new Date();
  const deps = o.deps ?? realLoopDeps;
  // A running "sources" experiment: every other day its variant is the research question (lib/experiments.ts).
  const srcTest = o.focus ? null : await activeExperiment(agent.id, ["sources"]);
  const variantDay = Math.floor(now.getTime() / 86_400_000) % 2 === 0;
  const lens = o.focus ?? (srcTest && variantDay ? String((srcTest.variants as string[])[0] ?? "") || lensFor(agent.lenses, now) : lensFor(agent.lenses, now));
  try {
    await assertLoopCap(agent.id, "het onderzoek", now, deps);
    const r = await deps.research({ agentId: agent.id, ...(agent.businessId ? { businessId: agent.businessId } : {}), purpose: `${agent.id}_research`, model: config.models.cheap, effort: "low", maxSearches: 4,
      system: `You are a research assistant for: ${agent.about}\nFacts only, recent sources (2025-2026) first, numbers as stated with their source URL.`,
      prompt: `Research: ${lens}\n\nGive 5-10 concrete findings, each with the number(s) as stated, the market or country, the date, and the exact source URL.` });
    const found = new Set(r.sources.map((x) => normalizeUrl(x.url)).filter((u): u is string => !!u));
    if (!r.text.trim() || !found.size) { await o.log?.info(`${agent.name}: onderzoek gaf niets terug (${lens.slice(0, 60)}…)`, undefined, o.taskId); return { lens, added: 0 }; }
    await assertLoopCap(agent.id, "het uittrekken van bewijs", now, deps);
    const { items } = await deps.json({ agentId: agent.id, ...(agent.businessId ? { businessId: agent.businessId } : {}), purpose: `${agent.id}_extract`, model: config.models.cheap, effort: "low", schema: EvidenceSchema, maxTokens: JSON_ROOM.extract,
      system: "Extract findings from research notes. Only findings whose source URL is in the list of found URLs. Never invent a URL or a number.",
      prompt: `Notes:\n${r.text.slice(0, 12000)}\n\nFound URLs:\n${[...found].slice(0, 40).join("\n")}\n\nEach item: url, claim (one English sentence), numbers (as stated, with unit and market), dated, topic (one or two words).` });
    const added = await addEvidence(agent.id, items, found, "claude-web");
    const total = await db.learnEvidence.count({ where: { agentId: agent.id } });
    await o.log?.info(`${agent.name} onderzoek (${lens.slice(0, 60)}…): ${added} nieuw bewijs, ${total} in de bank`, { added, total }, o.taskId);
    return { lens, added };
  } catch (err) {
    if (!(err instanceof LoopCapReached)) throw err;
    await o.log?.warn(`${agent.name}: onderzoek overgeslagen, ${err.message}`, undefined, o.taskId);
    return { lens, added: 0, skipped: err.message };
  }
}

// ---------- experiments ----------

export type ExperimentStatus = "proposed" | "approved" | "running" | "measured" | "kept" | "dropped" | "rejected";
const FLOW: Record<string, ExperimentStatus[]> = {
  proposed: ["approved", "rejected"],
  approved: ["running", "rejected"],
  running: ["measured"],
  measured: ["kept", "dropped"],
};
export const canMove = (from: string, to: string) => (FLOW[from] ?? []).includes(to as ExperimentStatus);

/** Largest paid test the loop will even propose (the rest of the spending rules still apply on top). */
export const MAX_PAID_TEST_CENTS = 30_000;

export interface ExperimentIn {
  title: string; hypothesis: string; action: string; metric: string; minLiftPct?: number; durationDays?: number;
  paid?: boolean; dailyBudgetCents?: number | null; evidenceUrls?: string[]; lessonKey?: string | null; lessonRule?: string | null; critic?: string | null;
  /** What the test changes (lib/experiments.ts LEVERS) and the variant(s) against the current way (the control). */
  lever?: LeverKey | null; variants?: string[];
}

/** Jarne's boundary for one test (lib/experiments.ts needsJarne, with SPEND_APPROVAL_LIMIT_EUR from the config). */
export function boundaryOf(agent: Pick<LoopAgent, "id"> & { businessId?: string | null }, e: ExperimentIn) {
  return needsJarne({ agentId: agent.id, businessId: agent.businessId ?? null, lever: e.lever ?? null, title: e.title, hypothesis: e.hypothesis, action: e.action,
    variants: e.variants ?? [], paid: e.paid, dailyBudgetCents: e.dailyBudgetCents ?? null, durationDays: e.durationDays ?? 14 }, { approvalLimitCents: config.budget.approvalLimitCents });
}

/** How a test is carried out: by code ("auto") or by a work block ("manual"); a free-form test or a spend is manual. */
export const executionOf = (e: Pick<ExperimentIn, "lever" | "paid" | "dailyBudgetCents">): "auto" | "manual" =>
  e.paid || (e.dailyBudgetCents ?? 0) > 0 || !e.lever || !isLever(e.lever) ? "manual" : LEVERS[e.lever].execution;

/** Hard gates in code, before any experiment is stored: a known KPI, a sane length, an exact budget for a paid test. */
export function experimentGates(e: ExperimentIn, o: { kpis: KpiDef[]; pastTitles: string[]; lessons: LessonLike[] }): string[] {
  const g: string[] = [];
  if (!o.kpis.some((k) => k.key === e.metric)) g.push(`onbekende KPI "${e.metric}"`);
  const days = e.durationDays ?? 14;
  if (!Number.isInteger(days) || days < 3 || days > 42) g.push("duur moet 3 tot 42 dagen zijn");
  if (e.paid) {
    const d = e.dailyBudgetCents ?? 0;
    if (!Number.isInteger(d) || d <= 0) g.push("betaalde test zonder exact dagbudget");
    else if (d * days > MAX_PAID_TEST_CENTS) g.push(`budget boven €${MAX_PAID_TEST_CENTS / 100}`);
  } else if ((e.dailyBudgetCents ?? 0) > 0) g.push("budget op een organische test");
  // Never, whoever asks (Jarne, 22 Dec): what a platform's own terms forbid.
  const f = needsJarne({ agentId: "", businessId: null, title: e.title, hypothesis: e.hypothesis, action: e.action, variants: e.variants ?? [] }, { approvalLimitCents: Infinity }).forbidden;
  if (f.length) g.push(f[0]);
  if (o.pastTitles.some((t) => similarity(t, e.title) >= 0.6)) g.push("lijkt op een eerdere test");
  for (const l of o.lessons) {
    if (l.kind !== "hard" || l.polarity !== "avoid" || !l.pattern || l.status !== "kept") continue;
    let re: RegExp | null = null;
    try { re = new RegExp(l.pattern, "i"); } catch { re = null; }
    if (re?.test(`${e.title} ${e.action}`)) g.push(`botst met ${l.key}`);
  }
  return g;
}

const eurC = (c: number) => `€${(c / 100).toFixed(2).replace(".", ",")}`;

/**
 * Stores a proposal and asks Jarne: through requestApproval (a picture card on Telegram, batched). Approve -> approved;
 * a paid one then still waits until Jarne marks it started. Nothing is spent or posted here.
 * With the team (Overleg setting pitchToTeam, Jarne 16 Dec: "naar het team komt om het te pitchen ... en dan pas komt hij
 * met een plan naar mij"): first a pitch to the related agents and the CEO agent; their opinions revise it and only then
 * ONE approval goes to Jarne with the revised plan and the link to the conversation (24 hours without the team: the
 * original). The stored test (KPI, length, budget) stays as proposed; the budget line reaches Jarne exactly.
 */
export async function proposeExperiment(agent: Pick<LoopAgent, "id" | "name" | "kpis"> & { businessId?: string | null }, e: ExperimentIn, now = new Date(), o: { team?: boolean; deps?: LoopDeps } = {}) {
  const days = e.durationDays ?? 14;
  const budget = e.paid ? (e.dailyBudgetCents ?? 0) * days : null;
  const boundary = boundaryOf(agent, e);
  if (boundary.forbidden.length) throw new Error(`Verboden: ${boundary.forbidden[0]}`);
  // Experiment without asking (Jarne, 22 Dec): inside the boundary it starts now, no approval, no pitch.
  if (!boundary.needs) return { ...(await startOwnExperiment(agent, e, boundary.conditions, now)), approvalId: null as string | null, threadId: null as string | null };
  const exp = await db.learnExperiment.create({ data: {
    agentId: agent.id, title: e.title.slice(0, 160), hypothesis: e.hypothesis.slice(0, 800), action: e.action.slice(0, 1200), metric: e.metric,
    better: agent.kpis.find((k) => k.key === e.metric)?.better ?? "up", minLiftPct: e.minLiftPct ?? 10, durationDays: days, paid: Boolean(e.paid),
    dailyBudgetCents: e.paid ? e.dailyBudgetCents ?? null : null, budgetCents: budget, evidenceUrls: (e.evidenceUrls ?? []).slice(0, 8),
    lessonKey: e.lessonKey ?? null, lessonRule: e.lessonRule ?? null, critic: e.critic?.slice(0, 600) ?? null, proposedAt: now,
    lever: e.lever ?? null, variants: (e.variants ?? []).slice(0, 4), execution: executionOf(e), conditions: boundary.reasons,
  } });
  const kpi = agent.kpis.find((k) => k.key === e.metric)?.label ?? e.metric;
  const measure = `Meet: ${kpi}, ${days} dagen, behouden bij ≥${e.minLiftPct ?? 10}% beter dan de 7 dagen ervoor.`;
  const money = e.paid ? `Betaald: ${eurC(e.dailyBudgetCents ?? 0)}/dag × ${days} = ${eurC(budget ?? 0)}. Jij zet het zelf aan; de agent geeft niets uit.` : "Organisch: €0.";
  const details = [
    `Test: ${e.action}`.slice(0, 600), measure, money, `Waarom jij: ${boundary.reasons.join("; ")}`.slice(0, 300),
    e.critic ? `Criticus: ${e.critic}`.slice(0, 300) : "",
    (e.evidenceUrls ?? []).length ? `Bronnen: ${(e.evidenceUrls ?? []).slice(0, 3).join(" ")}` : "",
  ].filter(Boolean).join("\n");
  const title = `${agent.name}: ${e.title}`.slice(0, 120);
  const team = o.team ?? ((!o.deps || o.deps === realLoopDeps) && (await pitchesToTeam()));
  if (team) {
    const plan = [`Voorstel: ${e.title}`, `Waarom: ${e.hypothesis}`, details].join("\n").slice(0, 3800);
    const t = await openPitch({ from: agent.id, topic: e.title, plan, finisher: "approval", dedupeKey: `pitch:exp:${exp.id}`, now,
      payload: { agentId: agent.id, kind: LOOP_APPROVAL_KIND, title, details, facts: [measure, money], ...(budget ? { amountCents: budget, currency: "EUR" } : {}), payload: { experimentId: exp.id } } });
    return { ...exp, approvalId: null as string | null, threadId: t.id as string | null };
  }
  const a = await requestApproval({ agentId: agent.id, kind: LOOP_APPROVAL_KIND, title, details,
    ...(budget ? { amountCents: budget, currency: "EUR" } : {}), payload: { experimentId: exp.id } });
  await db.learnExperiment.update({ where: { id: exp.id }, data: { approvalId: a.id } });
  await shareProposal(agent.id, { ref: exp.id, title: e.title, why: e.hypothesis, urls: e.evidenceUrls ?? [] }, now);
  return { ...exp, approvalId: a.id as string | null, threadId: null as string | null };
}

/**
 * A test inside the boundary, started by the agent itself: running at once, baseline = the KPI's average of the 7 days
 * before, measured after its days. A manual lever (a work block must apply it) starts its clock only when applied.
 */
export async function startOwnExperiment(agent: Pick<LoopAgent, "id" | "name" | "kpis">, e: ExperimentIn, conditions: string[], now = new Date()) {
  const days = e.durationDays ?? 14;
  const baseline = await metricAverage(agent.id, e.metric, new Date(now.getTime() - 7 * 86_400_000), now);
  const exp = await db.learnExperiment.create({ data: {
    agentId: agent.id, title: e.title.slice(0, 160), hypothesis: e.hypothesis.slice(0, 800), action: e.action.slice(0, 1200), metric: e.metric,
    better: agent.kpis.find((k) => k.key === e.metric)?.better ?? "up", minLiftPct: e.minLiftPct ?? 10, durationDays: days, paid: Boolean(e.paid),
    dailyBudgetCents: e.paid ? e.dailyBudgetCents ?? null : null, budgetCents: e.paid ? (e.dailyBudgetCents ?? 0) * days : null, evidenceUrls: (e.evidenceUrls ?? []).slice(0, 8),
    lessonKey: e.lessonKey ?? null, lessonRule: e.lessonRule ?? null, critic: e.critic?.slice(0, 600) ?? null, proposedAt: now,
    status: "running", autonomous: true, decidedBy: "zelf (binnen de regels)", approvedAt: now, startedAt: now, baseline, measureAfter: new Date(now.getTime() + days * 86_400_000),
    lever: e.lever ?? null, variants: (e.variants ?? []).slice(0, 4), execution: executionOf(e), conditions: conditions.slice(0, 6),
  } });
  await shareProposal(agent.id, { ref: exp.id, title: `Test gestart: ${e.title}`, why: e.hypothesis, urls: e.evidenceUrls ?? [], auto: true }, now);
  return exp;
}

/** A work block decided a manual test will not be carried out: closed with the reason, no lesson either way. */
export async function closeUnapplied(id: string, note: string, now = new Date()) {
  const e = await db.learnExperiment.findUnique({ where: { id } });
  if (!e || e.status !== "running" || e.appliedAt) return null;
  await move(id, "measured", { measuredAt: now });
  return move(id, "dropped", { verdict: `niet uitgevoerd: ${note}`.slice(0, 300) });
}

/** A work block applied a manual lever: the test's clock (baseline, end date) starts now. */
export async function markApplied(id: string, note: string, now = new Date()) {
  const e = await db.learnExperiment.findUnique({ where: { id } });
  if (!e) throw new Error("Test niet gevonden");
  if (e.status !== "running") throw new Error(`Test staat op "${e.status}"`);
  if (e.appliedAt) return e;
  const baseline = await metricAverage(e.agentId, e.metric, new Date(now.getTime() - 7 * 86_400_000), now);
  return db.learnExperiment.update({ where: { id }, data: { appliedAt: now, appliedNote: note.slice(0, 400) || "uitgevoerd", startedAt: now, baseline, measureAfter: new Date(now.getTime() + e.durationDays * 86_400_000) } });
}

/** The running test of an agent on one of these levers (the newest), for the code that carries it out. */
export async function activeExperiment(agentId: string, levers: LeverKey[]) {
  return db.learnExperiment.findFirst({ where: { agentId, status: "running", lever: { in: levers } }, orderBy: { startedAt: "desc" } });
}

/** A manual lever nobody applied within this many days is closed as "not carried out" (no lesson either way). */
export const MANUAL_GRACE_DAYS = 7;

// The team's revised plan becomes the approval: tie it to the test, unless Jarne already decided it on the dashboard.
onPitchApproval("learning_experiment", {
  stillOpen: async (p) => (await db.learnExperiment.findUnique({ where: { id: String(p.experimentId ?? "") }, select: { status: true } }))?.status === "proposed",
  attach: async (approvalId, p) => { await db.learnExperiment.updateMany({ where: { id: String(p.experimentId ?? ""), approvalId: null }, data: { approvalId } }); },
});

async function move(id: string, to: ExperimentStatus, data: Record<string, unknown> = {}) {
  const e = await db.learnExperiment.findUnique({ where: { id } });
  if (!e) throw new Error("Test niet gevonden");
  if (!canMove(e.status, to)) throw new Error(`Test staat op "${e.status}", kan niet naar "${to}"`);
  return db.learnExperiment.update({ where: { id }, data: { status: to, ...data } });
}

/** Only Jarne approves (the dashboard or his Approve tap on Telegram). */
export const approveExperiment = (id: string, by: string, now = new Date()) => move(id, "approved", { approvedAt: now, decidedBy: by.slice(0, 40) });

/** Rejected by Jarne: also a signal against the lesson the test would have supported. */
export async function rejectExperiment(id: string, by: string, now = new Date()) {
  const e = await move(id, "rejected", { decidedBy: by.slice(0, 40), measuredAt: now });
  if (e.lessonKey) await learnSignals(e.agentId, [{ key: e.lessonKey, dir: "against", why: `Jarne wees de test "${e.title.slice(0, 60)}" af` }], "votes", now);
  return e;
}

/** Starts an approved test: baseline = the KPI's average of the 7 days before. A paid one only when Jarne says so (byJarne). */
export async function startExperiment(id: string, o: { now?: Date; byJarne?: boolean; costCents?: number } = {}) {
  const now = o.now ?? new Date();
  const e = await db.learnExperiment.findUnique({ where: { id } });
  if (!e) throw new Error("Test niet gevonden");
  if (e.paid && !o.byJarne) throw new Error("Een betaalde test start alleen Jarne zelf");
  const baseline = await metricAverage(e.agentId, e.metric, new Date(now.getTime() - 7 * 86_400_000), now);
  return move(id, "running", { startedAt: now, baseline, measureAfter: new Date(now.getTime() + e.durationDays * 86_400_000), ...(o.costCents != null ? { costCents: o.costCents } : {}) });
}

/** Kept when the result beats the baseline by at least minLiftPct in the KPI's good direction. */
export function verdictOf(e: { baseline: number | null; result: number | null; better: string; minLiftPct: number }): { verdict: "kept" | "dropped"; liftPct: number | null; why: string } {
  if (e.result == null) return { verdict: "dropped", liftPct: null, why: "geen meetdata" };
  if (e.baseline == null || e.baseline === 0) {
    const ok = e.better === "up" ? e.result > 0 : false;
    return { verdict: ok ? "kept" : "dropped", liftPct: null, why: ok ? "van niets naar iets" : "geen basislijn" };
  }
  const lift = Math.round(((e.result - e.baseline) / Math.abs(e.baseline)) * 1000) / 10;
  const good = e.better === "up" ? lift >= e.minLiftPct : -lift >= e.minLiftPct;
  return { verdict: good ? "kept" : "dropped", liftPct: lift, why: `${lift > 0 ? "+" : ""}${lift}% tegen de basislijn (drempel ${e.minLiftPct}%)` };
}

/** Measures a running test from the scoreboard (the KPI's average over the test window), then keeps or drops it and learns. */
export async function measureExperiment(id: string, now = new Date()) {
  const e = await db.learnExperiment.findUnique({ where: { id } });
  if (!e || e.status !== "running" || !e.startedAt) throw new Error("Test loopt niet");
  const result = await metricAverage(e.agentId, e.metric, e.startedAt, new Date(now.getTime() + 86_400_000));
  const v = verdictOf({ baseline: e.baseline, result, better: e.better, minLiftPct: e.minLiftPct });
  // A mail A/B: the replies per arm next to the KPI (the arms are the cleaner comparison; the KPI decides the verdict).
  let ab = "";
  if (e.lever === "mail_subject" || e.lever === "mail_copy") {
    const mails = await db.crashEmail.findMany({ where: { experimentArm: { startsWith: `${e.id}:` }, sentAt: { not: null } }, select: { experimentArm: true, lead: { select: { status: true } } } });
    const arm = (a: string) => { const xs = mails.filter((m) => m.experimentArm === `${e.id}:${a}`); return `${xs.filter((m) => m.lead.status === "replied").length}/${xs.length}`; };
    ab = `; antwoorden variant ${arm("test")}, controle ${arm("control")}`;
  }
  await move(id, "measured", { result, liftPct: v.liftPct, measuredAt: now });
  const done = await move(id, v.verdict, { verdict: `${v.why}${ab}`.slice(0, 300) });
  if (e.lessonKey) {
    await learnSignals(e.agentId, [{ key: e.lessonKey, dir: v.verdict === "kept" ? "support" : "against", ...(e.lessonRule ? { rule: e.lessonRule, polarity: "prefer" as const } : {}), why: `test "${e.title.slice(0, 60)}": ${v.why}` }], "outcome", now);
  }
  return done;
}

/**
 * The daily bookkeeping, no model: Jarne's decisions on Telegram, approved organic tests started, due tests measured.
 * A paid test is never started here.
 */
export async function advanceExperiments(agentId: string, now = new Date()) {
  const out = { approved: 0, rejected: 0, started: 0, measured: 0, notApplied: 0, research: 0 };
  for (const e of await db.learnExperiment.findMany({ where: { agentId, status: "proposed", approvalId: { not: null } } })) {
    const a = await db.approval.findUnique({ where: { id: e.approvalId! }, select: { status: true } });
    if (a?.status === "rejected") { await rejectExperiment(e.id, "telegram", now); out.rejected++; }
    else if (a && ["approved", "executed"].includes(a.status)) { await approveExperiment(e.id, "telegram", now); out.approved++; }
  }
  for (const e of await db.learnExperiment.findMany({ where: { agentId, status: "approved", paid: false } })) { await startExperiment(e.id, { now }); out.started++; }
  // Research dressed up as a test (its own prompt or sources, 30 Dec) frees the slot for a test people can see; no lesson.
  for (const e of await db.learnExperiment.findMany({ where: { agentId, status: "running", autonomous: true, lever: { in: ["prompt", "sources"] } } })) {
    if (!isResearchOnly(agentId, e.lever)) continue;
    await move(e.id, "measured", { measuredAt: now });
    await move(e.id, "dropped", { verdict: "geen test maar onderzoek: bezoekers of kopers zien hier niets van; geen les" });
    out.research++;
  }
  // A manual lever is measured only once a work block applied it; nobody did within MANUAL_GRACE_DAYS: closed, no lesson.
  for (const e of await db.learnExperiment.findMany({ where: { agentId, status: "running", execution: "manual", appliedAt: null, autonomous: true, startedAt: { lte: new Date(now.getTime() - MANUAL_GRACE_DAYS * 86_400_000) } } })) {
    await move(e.id, "measured", { measuredAt: now });
    await move(e.id, "dropped", { verdict: `niet uitgevoerd: handmatige hefboom (${e.lever ?? "vrije test"}) binnen ${MANUAL_GRACE_DAYS} dagen niet toegepast; geen les` });
    out.notApplied++;
  }
  const due = await db.learnExperiment.findMany({ where: { agentId, status: "running", measureAfter: { lte: now } } });
  for (const e of due.filter((x) => !(x.autonomous && x.execution === "manual" && !x.appliedAt))) { await measureExperiment(e.id, now); out.measured++; }
  return out;
}

export const LOOP_APPROVAL_KIND = "learning_experiment";
let executorOn = false;
/** Jarne's Approve tap marks the test approved (nothing is spent or posted by it). */
export function registerLoopExecutor() {
  if (executorOn) return;
  executorOn = true;
  registerApprovalExecutor(LOOP_APPROVAL_KIND, async (payload) => {
    const id = String(payload.experimentId ?? "");
    const e = await db.learnExperiment.findUnique({ where: { id } });
    if (!e) return "Test niet meer gevonden";
    if (e.status === "proposed") await approveExperiment(id, "telegram");
    return e.paid ? "Goedgekeurd. Zet de advertentie zelf aan en klik op het dashboard op Gestart; de agent meet." : "Goedgekeurd; de test start bij de volgende dagelijkse ronde en wordt gemeten.";
  });
}

/** Proposals stored in the last 7 days (the weekly limit counts these). */
export const proposalsThisWeek = (agentId: string, now = new Date()) =>
  db.learnExperiment.count({ where: { agentId, autonomous: false, proposedAt: { gte: new Date(now.getTime() - 7 * 86_400_000) } } });

// ---------- the critic and the proposal step ----------

const GenSchema = z.object({ experiments: z.array(z.object({
  title: z.string(), hypothesis: z.string(), action: z.string(), metric: z.string(), minLiftPct: z.number(), durationDays: z.number(),
  paid: z.boolean(), dailyBudgetCents: z.number(), evidenceUrls: z.array(z.string()), lessonKey: z.string(), lessonRule: z.string(),
})) });
const CriticSchema = z.object({ reviews: z.array(z.object({ index: z.number(), attack: z.string(), score: z.number(), verdict: z.enum(["pass", "fail"]) })) });
export const CRITIC_MIN = 6;

/**
 * Generator -> hard gates -> critic -> at most the weekly number of proposals (max 1 per run), each to Jarne.
 * Organic tests come first: a paid test only when no organic one passes.
 */
export async function runLoopProposals(agent: LoopAgent, o: { now?: Date; deps?: LoopDeps; context: string; log?: TaskContext["log"]; taskId?: string; team?: boolean }) {
  const now = o.now ?? new Date();
  const deps = o.deps ?? realLoopDeps;
  await seedLoopLessons(agent);
  const s = await loadLoopSettings(agent.id);
  const left = s.proposalsPerWeek - (await proposalsThisWeek(agent.id, now));
  if (left <= 0) return { proposed: [] as string[], skipped: "weeklimiet voorstellen bereikt" };
  try {
    await assertLoopCap(agent.id, "het bedenken van tests", now, deps);
    const lessons = await loopLessons(agent.id);
    const guide = await loopGuidance(agent.id);
    const bank = await db.learnEvidence.findMany({ where: { agentId: agent.id }, orderBy: { createdAt: "desc" }, take: 30 });
    const bankUrls = new Set(bank.map((b) => b.url));
    const past = (await db.learnExperiment.findMany({ where: { agentId: agent.id }, select: { title: true } })).map((x) => x.title);
    const board = await scoreboardOf(agent, now);
    const colleagues = await colleagueNotes(agent.id, now);
    const gen = await deps.json({ agentId: agent.id, ...(agent.businessId ? { businessId: agent.businessId } : {}), purpose: `${agent.id}_propose`, model: config.models.cheap, effort: "medium", schema: GenSchema, maxTokens: JSON_ROOM.propose,
      system: `You design small, measurable experiments for: ${agent.about}\nOrganic first (€0). A paid test only with an exact daily budget in euro cents; it is a proposal, never started by an agent.\n\n${guide.generator}`,
      prompt: `${o.context}\n\nScoreboard (last 7 days vs the 7 before):\n${board.map((k) => `- ${k.key} (${k.label}): ${k.last7 ?? "?"} vs ${k.prev7 ?? "?"}`).join("\n")}\n\n` +
        `Evidence bank:\n${bank.map((b) => `- ${b.claim}${b.numbers ? ` [${b.numbers}]` : ""} ${b.url}`).join("\n") || "- empty"}\n\n${colleagues ? `${colleagues}\n\n` : ""}Past tests (never repeat):\n${past.map((t) => `- ${t}`).join("\n") || "- none"}\n\n` +
        `Propose 4 experiments. metric must be one of: ${agent.kpis.map((k) => k.key).join(", ")}. evidenceUrls only from the evidence bank. lessonKey "taste-<short-slug>" and lessonRule (Dutch) = what we learn if it works. minLiftPct 10-50, durationDays 7-21; dailyBudgetCents 0 unless paid.` });
    const cands = gen.experiments.slice(0, 6).map((x, i) => ({ i, e: { ...x, evidenceUrls: x.evidenceUrls.map((u) => normalizeUrl(u)).filter((u): u is string => !!u && bankUrls.has(u)), lessonKey: x.lessonKey.startsWith("taste-") ? x.lessonKey.slice(0, 60) : `taste-${x.lessonKey}`.slice(0, 60) } as ExperimentIn, gates: [] as string[], score: 0, attack: "" }));
    for (const c of cands) c.gates = experimentGates(c.e, { kpis: agent.kpis, pastTitles: [...past, ...cands.filter((x) => x.i < c.i).map((x) => x.e.title)], lessons });
    const alive = cands.filter((c) => !c.gates.length);
    if (alive.length) {
      await assertLoopCap(agent.id, "de criticus", now, deps);
      const crit = await deps.json({ agentId: agent.id, ...(agent.businessId ? { businessId: agent.businessId } : {}), purpose: `${agent.id}_critic`, model: config.models.cheap, effort: "medium", schema: CriticSchema, maxTokens: JSON_ROOM.critic,
        system: `You are the harsh critic of growth experiments. Most tests measure noise. Attack: is the metric moved by this action, is the sample big enough in the time, is there a cheaper test, does it break a rule?\n\n${guide.critic}`,
        prompt: `${o.context.slice(0, 3000)}\n\nCandidates:\n${alive.map((c) => `#${c.i} ${JSON.stringify(c.e)}`).join("\n")}\n\nFor each index: attack (one Dutch sentence), score 0-10, verdict pass/fail.` });
      for (const c of alive) {
        const r = crit.reviews.find((x) => x.index === c.i);
        if (!r) { c.gates.push("niet beoordeeld"); continue; }
        c.score = r.score; c.attack = r.attack.slice(0, 400);
        if (r.verdict === "fail" || r.score < CRITIC_MIN) c.gates.push("verloor van de criticus");
      }
    }
    const pass = cands.filter((c) => !c.gates.length).sort((a, b) => Number(Boolean(a.e.paid)) - Number(Boolean(b.e.paid)) || b.score - a.score);
    const chosen = pass.slice(0, Math.min(1, left));
    for (const c of chosen) await proposeExperiment(agent, { ...c.e, critic: c.attack }, now, { deps, ...(o.team != null ? { team: o.team } : {}) });
    await o.log?.info(`${agent.name}: ${cands.length} testideeën, ${pass.length} door poorten en criticus, ${chosen.length} voorgesteld`, { gates: cands.map((c) => ({ title: c.e.title, gates: c.gates })) }, o.taskId);
    return { proposed: chosen.map((c) => c.e.title), candidates: cands.length };
  } catch (err) {
    if (!(err instanceof LoopCapReached)) throw err;
    await o.log?.warn(`${agent.name}: voorstellen overgeslagen, ${err.message}`, undefined, o.taskId);
    return { proposed: [] as string[], skipped: err.message };
  }
}

// ---------- always one experiment running (Jarne, 22 Dec) ----------

const DesignSchema = z.object({ experiments: z.array(z.object({
  lever: z.string(), title: z.string(), hypothesis: z.string(), action: z.string(), variants: z.array(z.string()), metric: z.string(),
  minLiftPct: z.number(), durationDays: z.number(), lessonKey: z.string(), lessonRule: z.string(),
  // 22 Dec: a page-text test names its page and the text there now, so the work block gets an exact proposal.
  page: z.string(), current: z.string(),
})) });

export interface KeepResult {
  running: number; started: string | null; execution?: "auto" | "manual"; lever?: string | null; skipped?: string; refused?: { title: string; why: string[] }[];
  /** Every test started in this run (with `keep` > 1 more than one). */
  startedAll?: { id: string; title: string; lever: string | null; metric: string; execution: "auto" | "manual" }[];
}
/** What the design may carry besides the test itself: the page a page-text test changes and its text now. */
export interface DesignExtra { page?: string; current?: string }
type StartedExperiment = Awaited<ReturnType<typeof startOwnExperiment>>;

/**
 * Experiment without asking (Jarne, 22 Dec: "eigenlijk wil ik dat die agents constant zelf aan het experimenteren
 * zijn"): when fewer than `keep` tests run for this agent (default 1), it designs new ones from its own scoreboard,
 * lessons, evidence and colleagues' notes (cheap model, within its daily cap) and starts them: lever, variant(s),
 * hypothesis, end date, metric, baseline. Without data the test is the one that makes the data. With one slot, levers the
 * code carries out come first; with more slots the design's own order counts. Two tests never share a metric (they would
 * blur each other), and a metric already at its ceiling (100% of pages, 0 broken links) is refused: nothing to move.
 * A manual one (a work block applies it) is marked so and shows on the Verbeterlijst; `onStart` lets the agent hand it to
 * its own work queue (the marketers: a proposal with the exact text). A test that needs Jarne or that the rules forbid
 * is never started here. Safe to re-run: with `keep` tests running it does nothing.
 */
export async function keepExperimenting(agent: LoopAgent, o: {
  now?: Date; deps?: LoopDeps; context?: string; log?: TaskContext["log"]; taskId?: string; levers?: LeverKey[]; keep?: number;
  onStart?: (exp: StartedExperiment, e: ExperimentIn, extra: DesignExtra) => Promise<void>;
} = {}): Promise<KeepResult> {
  const now = o.now ?? new Date();
  const deps = o.deps ?? realLoopDeps;
  const keep = Math.max(1, Math.min(5, Math.round(o.keep ?? 1)));
  const runningRows = await db.learnExperiment.findMany({ where: { agentId: agent.id, status: "running" }, select: { metric: true, execution: true, appliedAt: true } });
  const running = runningRows.length;
  // One test at a time waits for a work block (30 Dec): more only lapsed after 7 days without a lesson.
  let handRoom = runningRows.some((x) => x.execution === "manual" && !x.appliedAt) ? 0 : 1;
  if (running >= keep) return { running, started: null };
  const need = keep - running;
  const levers = o.levers ?? leversFor(agent.id);
  // Nothing it could start: no paid design that would be thrown away.
  if (!handRoom && levers.every((l) => LEVERS[l].execution === "manual")) return { running, started: null };
  try {
    await assertLoopCap(agent.id, "het ontwerpen van een test", now, deps);
    const lessons = await loopLessons(agent.id);
    const board = await scoreboardOf(agent, now);
    const bank = await db.learnEvidence.findMany({ where: { agentId: agent.id }, orderBy: { createdAt: "desc" }, take: 15 });
    const pastRows = await db.learnExperiment.findMany({ where: { agentId: agent.id }, orderBy: { proposedAt: "desc" }, take: 30, select: { title: true, status: true, verdict: true, lever: true } });
    const colleagues = await colleagueNotes(agent.id, now);
    const stuck = new Set(board.filter((k) => kpiStuck(k, k.latest)).map((k) => k.key));
    const busy = new Set(runningRows.map((r) => r.metric));
    const metricsOk = agent.kpis.filter((k) => !stuck.has(k.key) && !busy.has(k.key)).map((k) => k.key);
    const ask = Math.max(3, need + 1);
    const brein = await breinText({ agentId: agent.id, businessId: agent.businessId, own: false, now, maxChars: 3600 });
    const r = await deps.json({ agentId: agent.id, ...(agent.businessId ? { businessId: agent.businessId } : {}), purpose: `${agent.id}_design`, model: config.models.cheap, effort: "low", schema: DesignSchema, maxTokens: JSON_ROOM.small,
      system: `You design the next small, measured experiment for: ${agent.about}\nOne variable at a time, organic (€0), started today by the agent itself. ` +
        "If there is no data yet, the experiment IS the step that produces the data (never 'measure first'). Only these levers, carried out " +
        "by code (auto) or by a work block (manual); prefer auto:\n" + levers.map((l) => `- ${l} (${LEVERS[l].execution}): ${LEVERS[l].how}`).join("\n") +
        "\nNever: spending, paid ads, stopping a business or channel, real-money trading, or anything a platform's terms forbid (bought followers/reviews/lists, spam, repeat posting)." + (brein.text ? `\n\n${brein.text}` : ""),
      prompt: `${o.context ? `${o.context.slice(0, 5000)}\n\n` : ""}Scoreboard (last 7 days vs the 7 before):\n${board.map((k) => `- ${k.key} (${k.label}): ${k.last7 ?? "no data"} vs ${k.prev7 ?? "no data"}${stuck.has(k.key) ? " [at its limit: cannot move]" : ""}${busy.has(k.key) ? " [already in a running test]" : ""}`).join("\n")}\n\n` +
        `Lessons:\n${lessons.filter((l) => l.status !== "dropped").map((l) => `- [${l.kind}] ${l.rule}`).join("\n") || "- none"}\n\n` +
        `Evidence:\n${bank.map((b) => `- ${b.claim}${b.numbers ? ` [${b.numbers}]` : ""}`).join("\n") || "- empty"}\n\n${colleagues ? `${colleagues}\n\n` : ""}` +
        `Past tests (never repeat):\n${pastRows.map((t) => `- [${t.status}${t.lever ? `/${t.lever}` : ""}] ${t.title}${t.verdict ? `: ${t.verdict}` : ""}`).join("\n") || "- none"}\n\n` +
        `Give ${ask} experiments, best first${need > 1 ? `, each on a DIFFERENT metric (${need} will start together)` : ""}. lever: one of ${levers.join(", ")}. variants: 1-2 concrete variants (exact text; for upload_hour one time HH:MM Prague). ` +
        `metric: one of ${(metricsOk.length ? metricsOk : agent.kpis.map((k) => k.key)).join(", ")}. minLiftPct 10-50, durationDays 7-14. lessonKey "taste-<slug>", lessonRule (Dutch) = what we learn if it wins. title and action in Dutch. ` +
        "page: for page_text the full URL of the page it changes, else \"\"; current: the text there now if known, else \"\"." });
    const past = pastRows.map((x) => x.title);
    const refused: { title: string; why: string[] }[] = [];
    const ok: { e: ExperimentIn; extra: DesignExtra }[] = [];
    for (const x of r.experiments.slice(0, Math.max(5, ask))) {
      const lever = (isLever(x.lever) ? x.lever : null) as LeverKey | null;
      const e: ExperimentIn = { title: x.title, hypothesis: x.hypothesis, action: x.action, metric: x.metric, minLiftPct: Math.max(10, Math.min(50, Math.round(x.minLiftPct))),
        durationDays: Math.max(7, Math.min(14, Math.round(x.durationDays))), lever, variants: x.variants.map((v) => v.trim()).filter(Boolean).slice(0, 2),
        lessonKey: (x.lessonKey.startsWith("taste-") ? x.lessonKey : `taste-${x.lessonKey}`).replace(/[^a-z0-9-]/gi, "-").toLowerCase().slice(0, 60), lessonRule: x.lessonRule.slice(0, 300) };
      const why = [
        ...leverIssues(agent.id, x.lever),
        ...(lever && !levers.includes(lever) ? ["hefboom niet toegestaan"] : []),
        ...(lever ? variantIssues(lever, e.variants ?? []) : []),
        ...experimentGates(e, { kpis: agent.kpis, pastTitles: [...past, ...ok.map((y) => y.e.title)], lessons }),
        ...(stuck.has(e.metric) ? ["meetgetal staat al op zijn grens: een test kan het niet bewegen"] : []),
        ...(busy.has(e.metric) || ok.some((y) => y.e.metric === e.metric) ? ["meetgetal zit al in een lopende test"] : []),
      ];
      const b = boundaryOf(agent, e);
      if (b.needs) why.push(`voor Jarne: ${b.reasons.join("; ")}`);
      if (why.length) { refused.push({ title: e.title, why }); continue; }
      ok.push({ e, extra: { page: String(x.page ?? "").trim() || undefined, current: String(x.current ?? "").trim() || undefined } });
    }
    const room = (y: (typeof ok)[number]) => executionOf(y.e) === "auto" || handRoom-- > 0;
    const picks = need === 1 ? [ok.find((y) => executionOf(y.e) === "auto") ?? ok[0]].filter(Boolean).filter(room) : ok.filter(room).slice(0, need);
    if (!picks.length) {
      await o.log?.warn(`${agent.name}: geen test gestart (${refused.map((x) => `${x.title}: ${x.why.join(", ")}`).join(" | ").slice(0, 400)})`, { refused }, o.taskId);
      return { running, started: null, skipped: "geen ontwerp door de poorten", refused };
    }
    const startedAll: NonNullable<KeepResult["startedAll"]> = [];
    for (const { e, extra } of picks) {
      const exp = await startOwnExperiment(agent, e, boundaryOf(agent, e).conditions, now);
      const execution = executionOf(e);
      if (o.onStart) {
        try { await o.onStart(exp, e, extra); } catch (err) { await o.log?.warn(`${agent.name}: test "${e.title}" gestart, doorgeven mislukt: ${(err as Error).message}`, { id: exp.id }, o.taskId); }
      }
      startedAll.push({ id: exp.id, title: e.title, lever: e.lever ?? null, metric: e.metric, execution });
      await o.log?.info(`${agent.name}: test zelf gestart: ${e.title} (${e.lever}, ${execution === "auto" ? "voert de code zelf uit" : "handmatige hefboom nodig: werkblok"}), meet ${e.metric} tot ${exp.measureAfter?.toISOString().slice(0, 10)}`, { id: exp.id, refused }, o.taskId);
    }
    const first = startedAll[0];
    return { running: running + startedAll.length, started: first.title, execution: first.execution, lever: first.lever, refused, ...(keep > 1 ? { startedAll } : {}) };
  } catch (err) {
    // Never lets the daily step fail: KPIs, research and the study go on; the next run tries again.
    const msg = (err as Error).message ?? String(err);
    await o.log?.warn(`${agent.name}: geen nieuwe test, ${msg}`, undefined, o.taskId);
    return { running, started: null, skipped: msg };
  }
}

/** The weekly "Experimenten" overview: per learning agent what runs, what finished this week and what it taught. */
export async function experimentsOverview(now = new Date()) {
  const weekAgo = new Date(now.getTime() - 7 * 86_400_000);
  const agents = loopAgents();
  const rows = await db.learnExperiment.findMany({ where: { agentId: { in: agents.map((a) => a.id) }, OR: [{ status: { in: ["running", "proposed", "approved"] } }, { measuredAt: { gte: weekAgo } }] }, orderBy: { startedAt: "desc" } });
  const pick = (e: (typeof rows)[number]) => ({
    id: e.id, title: e.title, hypothesis: e.hypothesis, lever: e.lever, leverLabel: e.lever && isLever(e.lever) ? LEVERS[e.lever].label : null, variants: e.variants as string[],
    metric: e.metric, baseline: e.baseline, result: e.result, liftPct: e.liftPct, minLiftPct: e.minLiftPct, status: e.status, verdict: e.verdict,
    autonomous: e.autonomous, execution: e.execution, applied: e.appliedAt != null, conditions: e.conditions as string[],
    startedAt: e.startedAt, endsAt: e.measureAfter, measuredAt: e.measuredAt, lessonKey: e.lessonKey,
  });
  const list = await Promise.all(agents.map(async (a) => {
    const mine = rows.filter((e) => e.agentId === a.id);
    const kpi = (key: string) => a.kpis.find((k) => k.key === key)?.label ?? key;
    const finished = mine.filter((e) => e.measuredAt && e.measuredAt >= weekAgo && ["kept", "dropped"].includes(e.status));
    const lessons = finished.length ? await db.learnLesson.findMany({ where: { agentId: a.id, key: { in: finished.map((e) => e.lessonKey ?? "").filter(Boolean) } }, select: { key: true, status: true, rule: true } }) : [];
    return {
      agent: { id: a.id, name: a.name, businessId: a.businessId },
      running: mine.filter((e) => e.status === "running").map((e) => ({ ...pick(e), metricLabel: kpi(e.metric) })),
      waitingForJarne: mine.filter((e) => ["proposed", "approved"].includes(e.status)).map((e) => ({ ...pick(e), metricLabel: kpi(e.metric) })),
      finished: finished.map((e) => ({ ...pick(e), metricLabel: kpi(e.metric), lesson: lessons.find((l) => l.key === e.lessonKey) ?? null })),
    };
  }));
  const all = list.flatMap((x) => x.running);
  return {
    at: now.toISOString(),
    counts: { agents: list.length, withRunning: list.filter((x) => x.running.length).length, running: all.length, manual: all.filter((e) => e.execution === "manual" && !e.applied).length,
      finished: list.reduce((n, x) => n + x.finished.length, 0), kept: list.reduce((n, x) => n + x.finished.filter((e) => e.status === "kept").length, 0) },
    agents: list,
  };
}

// ---------- the weekly retro ----------

const RetroSchema = z.object({
  lessons: z.array(z.object({ key: z.string(), rule: z.string(), polarity: z.enum(["avoid", "prefer"]), why: z.string() })),
  generatorNotes: z.string(), criticNotes: z.string(), summary: z.string(),
});

/** Weekly: measured tests and the scoreboard become at most 2 taste lessons (guarded) and new coach notes (a doc version). */
export async function runLoopRetro(agent: LoopAgent, o: { now?: Date; deps?: LoopDeps; context?: string; log?: TaskContext["log"]; taskId?: string } = {}) {
  const now = o.now ?? new Date();
  const deps = o.deps ?? realLoopDeps;
  await seedLoopLessons(agent);
  const lessons = await loopLessons(agent.id);
  const since = new Date(now.getTime() - 28 * 86_400_000);
  const tests = await db.learnExperiment.findMany({ where: { agentId: agent.id, updatedAt: { gte: since } }, orderBy: { updatedAt: "desc" } });
  const board = await scoreboardOf(agent, now);
  const accepted: string[] = [];
  const refused: string[] = [];
  let summary: string | null = null;
  try {
    await assertLoopCap(agent.id, "de retro", now, deps);
    const colleagues = await colleagueNotes(agent.id, now);
    const r = await deps.json({ agentId: agent.id, ...(agent.businessId ? { businessId: agent.businessId } : {}), purpose: `${agent.id}_retro`, model: config.models.cheap, effort: "low", schema: RetroSchema, maxTokens: JSON_ROOM.small,
      system: `You run the weekly retro of a learning agent for: ${agent.about}\nLearn only from the real numbers. You may only add taste lessons (key starts with "taste-"); never touch or loosen a hard rule.`,
      prompt: `${o.context ? `${o.context.slice(0, 4000)}\n\n` : ""}Tests (4 weeks):\n${tests.map((t) => `- [${t.status}] ${t.title}: ${t.metric} baseline ${t.baseline ?? "?"} -> ${t.result ?? "?"}${t.verdict ? ` (${t.verdict})` : ""}`).join("\n") || "- none"}\n\n` +
        `Scoreboard:\n${board.map((k) => `- ${k.label}: ${k.last7 ?? "?"} vs ${k.prev7 ?? "?"} (${k.changePct ?? "?"}%)`).join("\n")}\n\n` +
        `${colleagues ? `${colleagues}\nA colleague's note is never a lesson by itself: only what our own tests or numbers show.\n\n` : ""}Lessons now:\n${lessons.map((l) => `- [${l.kind}/${l.status}] ${l.key}: ${l.rule}`).join("\n")}\n\n` +
        "Up to 2 new taste lessons (Dutch rule, only what the data shows), coach notes for the generator and the critic (max 60 words each, English), summary in one Dutch sentence." });
    const sig: Signal[] = [];
    for (const l of r.lessons.slice(0, 2)) {
      const key = (l.key.startsWith("taste-") ? l.key : `taste-${l.key}`).slice(0, 60);
      const why = guardRetroLesson({ key, rule: l.rule, polarity: l.polarity }, lessons);
      if (why) { refused.push(`${key} (${why})`); continue; }
      sig.push({ key, dir: "support", rule: l.rule.slice(0, 300), polarity: l.polarity, why: `retro: ${l.why.slice(0, 200)}` });
      accepted.push(key);
    }
    await learnSignals(agent.id, sig, "retro", now);
    summary = r.summary.slice(0, 300);
    await saveDoc(agent.id, "guidance", { generator: r.generatorNotes.slice(0, 800), critic: r.criticNotes.slice(0, 800) }, `retro: ${summary}`);
  } catch (err) {
    if (!(err instanceof LoopCapReached)) throw err;
    await o.log?.warn(`${agent.name}: retro zonder model, ${err.message}`, undefined, o.taskId);
  }
  return { accepted, refused, summary, tests: tests.length };
}

// ---------- the dashboard ----------

export async function loopView(agent: LoopAgent, now = new Date()) {
  await seedLoopLessons(agent);
  const [settings, spent, board, exps, lessons, evidence, evidenceCount, guidance, guidanceHistory, study, colleagues] = await Promise.all([
    loadLoopSettings(agent.id), spentToday(agent.id, now), scoreboardOf(agent, now),
    db.learnExperiment.findMany({ where: { agentId: agent.id }, orderBy: { proposedAt: "desc" }, take: 30 }),
    db.learnLesson.findMany({ where: { agentId: agent.id }, orderBy: [{ kind: "asc" }, { support: "desc" }] }),
    db.learnEvidence.findMany({ where: { agentId: agent.id }, orderBy: { createdAt: "desc" }, take: 15 }),
    db.learnEvidence.count({ where: { agentId: agent.id } }),
    currentDoc<{ generator?: string; critic?: string }>(agent.id, "guidance"), docHistory(agent.id, "guidance"),
    // A paper study on the agent's own numbers (lib/paperStudy.ts), when it keeps one.
    currentDoc(agent.id, "study"),
    // Overleg: what colleagues shared with it and what the CEO agent decided for it.
    colleagueFeed(agent.id, now),
  ]);
  return {
    agent: { id: agent.id, name: agent.name, businessId: agent.businessId },
    settings, spentTodayCents: Math.round(spent * 100) / 100,
    scoreboard: board,
    experiments: {
      proposed: exps.filter((e) => e.status === "proposed"),
      approved: exps.filter((e) => e.status === "approved"),
      running: exps.filter((e) => e.status === "running"),
      done: exps.filter((e) => ["kept", "dropped", "rejected", "measured"].includes(e.status)).slice(0, 10),
    },
    lessons: { kept: lessons.filter((l) => l.status === "kept"), candidate: lessons.filter((l) => l.status === "candidate"), dropped: lessons.filter((l) => l.status === "dropped") },
    evidence: { count: evidenceCount, latest: evidence },
    guidance: guidance ? { version: guidance.version, at: guidance.at, reason: guidance.reason, notes: guidance.body, history: guidanceHistory } : null,
    study: study ? { version: study.version, at: study.at, body: study.body } : null,
    colleagues,
  };
}
