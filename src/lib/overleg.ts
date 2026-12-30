// Overleg (Jarne, 16 Dec: "dat ze constant met elkaar communiceren, discussiëren ... alsof dat ze echt een bedrijf hebben").
// The agents work together like a company, cheap and bounded:
//   members     every learning agent (lib/learningLoop.ts registers it) and a few others (the trader, the idea lab), each
//               with its business and role tags; who hears whom is derived from those (same business, or a shared role
//               such as "marketing", "youtube", "markets"), never from a hand list
//   shares      a lesson kept or dropped, strong evidence, a proposal: one short "share" thread, received by the relevant
//               colleagues in their next proposal and retro step as "van collega X" (a hypothesis to test in their own
//               data, never their own proven lesson)
//   debate      nightly (CEO agent, `overleg`): up to N topics with the most cross-agent relevance (Jarne's own questions,
//               a lesson that may transfer, two proposals for the same business, a theme several agents hit), each agent's
//               view (cheap model, from its own lessons and evidence), one critic, at most 2 rounds, then the CEO agent
//               (mid model) decides: guidance within the existing rules (fed back to the agents), Jarne (money, a new
//               platform, a visible change, risk, or a disagreement it cannot settle: one approval via requestApproval with
//               a link to the thread), or no decision yet (stays open)
//   cost        a hard daily cap for the whole Overleg (setting overleg.settings, default €0.30), checked before every call
// It never posts, spends or changes a live setting by itself: guidance is advice in the agents' prompts, the rest is Jarne's.
import { z } from "zod";
import { BUSINESSES, isActiveBusiness } from "../businesses.js";
import { type Outcome, datesPassed, isWaiting, localDay, outcomeOf } from "./experiments.js";
import { config } from "../config.js";
import { db, getSetting, setSetting, updateSetting } from "../db.js";
import type { TaskContext } from "../agents/types.js";
import { registerApprovalExecutor, requestApproval } from "./approvals.js";
import { askJson, isClaudeConfigured } from "./claude.js";
import { similarity } from "./ideaLab.js";
import { type Chain, chainCall } from "./moneyChain.js";
import { startOfDay } from "./money.js";
import { toDigest } from "./notify.js";

// ---------- members ----------

export interface CouncilMember {
  id: string;
  name: string;
  businessId: string | null;
  /** Role tags (e.g. "marketing", "seo", "youtube", "markets"): agents sharing one hear each other. */
  roles: string[];
  /** What the agent works on (English), for its view in a debate. */
  about?: string;
  /** Its own evidence and lessons as text, when they do not live in the learning loop's tables. */
  brief?: () => Promise<string>;
  /** Its live numbers (scoreboard, running tests): it speaks from what it measures today, never from memory. */
  numbers?: () => Promise<string>;
  /** True while its work stands still (e.g. the idea lab): nobody asks it anything and it asks nothing. */
  paused?: () => Promise<boolean>;
}

const members = new Map<string, CouncilMember>();
export function registerCouncilMember(m: CouncilMember): CouncilMember {
  members.set(m.id, { ...m, roles: [...new Set(m.roles.map((r) => r.toLowerCase()))] });
  return m;
}
export const councilMember = (id: string) => members.get(id) ?? null;
export const councilMembers = () => [...members.values()];
export const memberName = (id: string) => members.get(id)?.name ?? (id === "ceo" ? "CEO-agent" : id === "critic" ? "Criticus" : id === "jarne" ? "Jarne" : id === "system" ? "Systeem" : id);

/** Two agents hear each other when they work for the same business or share a role tag. */
export function related(a: Pick<CouncilMember, "id" | "businessId" | "roles">, b: Pick<CouncilMember, "id" | "businessId" | "roles">): boolean {
  if (a.id === b.id) return false;
  if (a.businessId && a.businessId === b.businessId) return true;
  return a.roles.some((r) => b.roles.includes(r));
}

/** A member of a business Jarne stopped or parked takes no part (lib/businessGate.ts). */
export const activeMember = (m: CouncilMember) => !m.businessId || isActiveBusiness(m.businessId);

/** The members that take part today: business active and not standing still themselves. */
export async function awakeMembers(): Promise<CouncilMember[]> {
  const all = councilMembers().filter(activeMember);
  const still = await Promise.all(all.map((m) => (m.paused ? m.paused().catch(() => false) : false)));
  return all.filter((_, i) => !still[i]);
}
const isAuthorActive = (id: string | undefined) => { const m = id ? members.get(id) : undefined; return !m || activeMember(m); };

/** Who receives what this agent shares. */
export function audienceOf(agentId: string, all: CouncilMember[] = councilMembers()): string[] {
  const me = all.find((m) => m.id === agentId);
  return me ? all.filter((m) => activeMember(m) && related(me, m)).map((m) => m.id) : [];
}

// The CEO agent sits in every pitch and summarises every debate; it has no role tags, so shares do not flood it.
registerCouncilMember({ id: "ceo", name: "CEO-agent", businessId: null, roles: [],
  about: "the CEO agent: keeps the overview of all businesses (cash first, one business earning before the next), decides within the rules, sends money, platforms, visible changes and risk to Jarne" });

// ---------- settings and the daily cap ----------

export interface OverlegSettings {
  /** Daily cap of the whole Overleg (night debate and day ticks together), EUR cents. */
  capCents: number;
  /** Night: topics and rounds. */
  maxThreads: number; maxRounds: number;
  /** Day: steps per tick (one reply, conclusion or revision each), messages per agent per hour, new questions per day. */
  tickSteps: number; perAgentHour: number; questionsPerDay: number;
  /** The idea lab pitches to the team first; only the revised plan goes to Jarne. */
  pitchToTeam: boolean;
}
export const DEFAULT_OVERLEG: OverlegSettings = { capCents: 50, maxThreads: 3, maxRounds: 2, tickSteps: 4, perAgentHour: 4, questionsPerDay: 8, pitchToTeam: true };
export const OVERLEG_KEY = "overleg.settings";

/** Within bounds: at most €1 a day, 6 topics a night, 2 rounds, 10 steps a tick, 12 messages per agent per hour. */
export function overlegSettings(raw: Partial<Record<keyof OverlegSettings, unknown>> | null | undefined): OverlegSettings {
  const n = (v: unknown, d: number, lo: number, hi: number) => { const x = Number(v); return v != null && v !== "" && typeof v !== "boolean" && Number.isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x))) : d; };
  const r = raw ?? {};
  const D = DEFAULT_OVERLEG;
  return {
    capCents: n(r.capCents, D.capCents, 0, 100), maxThreads: n(r.maxThreads, D.maxThreads, 0, 6), maxRounds: n(r.maxRounds, D.maxRounds, 1, 2),
    tickSteps: n(r.tickSteps, D.tickSteps, 0, 10), perAgentHour: n(r.perAgentHour, D.perAgentHour, 1, 12), questionsPerDay: n(r.questionsPerDay, D.questionsPerDay, 0, 30),
    pitchToTeam: typeof r.pitchToTeam === "boolean" ? r.pitchToTeam : D.pitchToTeam,
  };
}
export const loadOverlegSettings = async () => overlegSettings(await getSetting(OVERLEG_KEY));
export async function saveOverlegSettings(patch: Record<string, unknown>) {
  const next = overlegSettings({ ...((await getSetting<Record<string, unknown>>(OVERLEG_KEY)) ?? {}), ...patch });
  await setSetting(OVERLEG_KEY, next);
  return next;
}

/** All Overleg calls run under the CEO agent with purpose "overleg_…"; this is their spend today (EUR cents). */
export const OVERLEG_AGENT = "ceo";
export async function overlegSpentToday(now = new Date()): Promise<number> {
  const rows = await db.cost.findMany({ where: { agentId: OVERLEG_AGENT, category: "claude_api", note: { startsWith: "overleg_" }, occurredAt: { gte: startOfDay(now, config.timezone) } }, select: { amountCents: true, currency: true } });
  return rows.reduce((s, r) => s + r.amountCents * (r.currency.toUpperCase() === "USD" ? config.budget.usdToEur : 1), 0);
}

export class OverlegCapReached extends Error {}
const eur = (c: number) => `€${(c / 100).toFixed(2).replace(".", ",")}`;

// ---------- the store ----------

export type ThreadKind = "share" | "question" | "pitch" | "debate" | "decision";
export interface ThreadLink { type: "lesson" | "evidence" | "proposal" | "experiment" | "thread"; event?: string; agentId?: string; ref: string; url?: string | null; label?: string }
export interface Decision {
  category: "guidance" | "jarne" | "none";
  summary: string; guidance: string; reason: string; needs: string[];
  forAgents: string[]; changed: string; by: string; at: string;
  jarne?: "approved" | "rejected";
  /** How it ended (29 Dec): an experiment with its KPI and end date, or "niet doen" with the reason. */
  outcome?: Outcome;
}

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/**
 * One share: a short thread from one agent, received by its colleagues (derived). Safe to re-run (dedupeKey) and never
 * fails the caller: sharing is a side effect of learning, learning goes on without it.
 */
export async function shareToCouncil(s: { agentId: string; topic: string; text: string; links?: ThreadLink[]; importance?: number; dedupeKey: string; now?: Date }) {
  try {
    if (await db.councilThread.findUnique({ where: { dedupeKey: s.dedupeKey }, select: { id: true } })) return null;
    const me = members.get(s.agentId);
    const audience = audienceOf(s.agentId);
    const businessIds = [...new Set([me?.businessId, ...audience.map((a) => members.get(a)?.businessId)].filter((b): b is string => !!b))];
    const at = s.now ?? new Date();
    return await db.councilThread.create({ data: {
      topic: clip(s.topic.trim(), 200), kind: "share", participants: [s.agentId], audience, businessIds, importance: Math.max(1, Math.min(5, s.importance ?? 1)),
      links: (s.links ?? []) as object[], dedupeKey: s.dedupeKey.slice(0, 300), createdAt: at,
      messages: { create: [{ author: s.agentId, role: "share", text: clip(s.text.trim(), 800), cites: (s.links ?? []) as object[], createdAt: at }] },
    } });
  } catch {
    return null;
  }
}

/** A lesson kept or dropped (hard lessons from code are not news). */
export async function shareLessonChange(agentId: string, c: { key: string; to: string; rule: string; why?: string | null }, now = new Date()) {
  if (c.key.startsWith("hard-") || !["kept", "dropped"].includes(c.to)) return null;
  const day = now.toISOString().slice(0, 10);
  const kept = c.to === "kept";
  return shareToCouncil({ agentId, now, importance: kept ? 3 : 2, dedupeKey: `lesson:${agentId}:${c.key}:${c.to}:${day}`,
    topic: `${kept ? "Les behouden" : "Les losgelaten"}: ${c.rule}`,
    text: `${kept ? "Deze les houdt in mijn eigen cijfers" : "Deze les hield niet meer in mijn eigen cijfers"}: ${c.rule}${c.why ? ` (${c.why})` : ""}`,
    links: [{ type: "lesson", event: c.to, agentId, ref: c.key, label: c.rule.slice(0, 120) }] });
}

/**
 * A proposal or a step the agent takes itself: colleagues hear what is being tried. `auto` (22 Dec, Autonomy widened and
 * Experiment without asking): it goes ahead without Jarne, so the text does not say it waits for him.
 */
export async function shareProposal(agentId: string, p: { ref: string; title: string; why?: string | null; urls?: string[]; auto?: boolean }, now = new Date()) {
  return shareToCouncil({ agentId, now, importance: 2, dedupeKey: `proposal:${agentId}:${p.ref}`, topic: `Voorstel: ${p.title}`,
    text: `${p.auto ? "Ik voer dit uit, zonder Jarne, na controle" : "Ik stel Jarne voor"}: ${p.title}${p.why ? `. Waarom: ${p.why}` : ""}`,
    links: [{ type: "proposal", event: "proposed", agentId, ref: p.ref, label: p.title.slice(0, 120) }, ...(p.urls ?? []).slice(0, 2).map((u) => ({ type: "evidence" as const, agentId, ref: u, url: u }))] });
}

/** Strong evidence: findings with numbers and a real source URL (at most 3 per share). */
export async function shareEvidence(agentId: string, items: { url: string; claim: string; numbers?: string | null }[], now = new Date()) {
  const strong = items.filter((i) => i.numbers?.trim() && i.url).slice(0, 3);
  if (!strong.length) return null;
  return shareToCouncil({ agentId, now, importance: 1, dedupeKey: `evidence:${agentId}:${strong[0].url}`, topic: `Nieuw bewijs: ${strong[0].claim}`,
    text: strong.map((i) => `${i.claim} [${i.numbers}]`).join(" · "),
    links: strong.map((i) => ({ type: "evidence" as const, agentId, ref: i.url, url: i.url, label: i.claim.slice(0, 120) })) });
}

/** Jarne (dashboard) asks the company something: the next day tick lets the chosen agents answer, the CEO concludes. */
export async function openQuestion(q: { topic: string; agentIds?: string[]; businessId?: string | null; now?: Date }) {
  const topic = q.topic.trim();
  if (topic.length < 5) throw new Error("Schrijf de vraag uit (minstens 5 tekens)");
  const all = councilMembers().filter((m) => m.id !== "ceo" && activeMember(m));
  const chosen = q.agentIds?.length ? all.filter((m) => q.agentIds!.includes(m.id)) : q.businessId ? all.filter((m) => m.businessId === q.businessId) : [];
  if (chosen.length < 1) throw new Error("Kies minstens één agent of een bedrijf");
  const participants = chosen.slice(0, 4).map((m) => m.id);
  const at = q.now ?? new Date();
  return db.councilThread.create({ data: {
    topic: clip(topic, 200), kind: "question", participants, pendingFor: participants, audience: [], importance: 4, createdAt: at,
    businessIds: [...new Set(chosen.map((m) => m.businessId).filter((b): b is string => !!b))],
    messages: { create: [{ author: "jarne", role: "jarne", text: clip(topic, 800), createdAt: at }] },
  } });
}

// ---------- what an agent receives ----------

export interface ColleagueNote { threadId: string; from: string; fromName: string; kind: "share" | "decision"; text: string; at: Date }

/**
 * What colleagues shared with this agent (14 days) and what the CEO decided for it (30 days, including Jarne's verdict).
 * Newest and most important first, at most `limit`.
 */
export async function colleagueFeed(agentId: string, now = new Date(), limit = 8): Promise<ColleagueNote[]> {
  const shares = await db.councilThread.findMany({
    where: { kind: "share", audience: { has: agentId }, createdAt: { gte: new Date(now.getTime() - 14 * 86_400_000), lte: now } },
    orderBy: [{ importance: "desc" }, { createdAt: "desc" }], take: limit, include: { messages: { take: 1, orderBy: { createdAt: "asc" } } },
  });
  const decided = await db.councilThread.findMany({
    where: { status: "decided", OR: [{ participants: { has: agentId } }, { audience: { has: agentId } }], decidedAt: { gte: new Date(now.getTime() - 30 * 86_400_000), lte: now } },
    orderBy: { decidedAt: "desc" }, take: 12,
  });
  const out: ColleagueNote[] = [];
  for (const d of decided) {
    const dec = d.decision as unknown as Decision | null;
    if (!dec) continue;
    if (dec.forAgents?.length && !dec.forAgents.includes(agentId) && !d.participants.includes(agentId)) continue;
    const text = dec.category === "jarne" ? (dec.jarne === "approved" ? `Jarne keurde goed: ${dec.guidance || dec.summary}` : dec.jarne === "rejected" ? `Jarne wees af (niet doen): ${dec.summary}` : null) : dec.category === "guidance" ? dec.guidance || dec.summary : null;
    // A plan whose dates have all passed guides nobody any more; a lesson of a parked colleague neither.
    if (text && datesPassed(text, now, config.timezone)) continue;
    if (dec.category === "guidance" && d.participants.some((p) => !isAuthorActive(p))) continue;
    if (out.length >= 4) break;
    if (text) out.push({ threadId: d.id, from: "ceo", fromName: memberName("ceo"), kind: "decision", text: clip(text, 400), at: d.decidedAt ?? d.updatedAt });
  }
  for (const s of shares) {
    const author = s.participants[0];
    if (!author || author === agentId || !isAuthorActive(author)) continue;
    out.push({ threadId: s.id, from: author, fromName: memberName(author), kind: "share", text: clip(s.messages[0]?.text ?? s.topic, 300), at: s.createdAt });
  }
  return out.slice(0, limit);
}

/** The block for an agent's proposal and retro prompts; empty when nobody shared anything. */
export async function colleagueNotes(agentId: string, now = new Date()): Promise<string> {
  const feed = await colleagueFeed(agentId, now);
  if (!feed.length) return "";
  return "From colleagues (Overleg). These are hypotheses from OTHER agents, NOT your own proven lessons: use them only as ideas to test in your own data, " +
    "never as a lesson by themselves, and cite them as \"van collega <name>\". CEO decisions are guidance within the existing rules.\n" +
    feed.map((n) => (n.kind === "decision" ? `- besluit van de CEO-agent (Overleg): ${n.text}` : `- van collega ${n.fromName}: ${n.text}`)).join("\n");
}

// ---------- the nightly debate ----------

export interface OverlegDeps { json: typeof askJson; /** The visitor-to-euro chains; without them no business calls the team. */ chains?: (now: Date) => Promise<Chain[]> }
export const realOverlegDeps: OverlegDeps = { json: askJson, chains: async (now) => (await import("../moneyChain.js")).readChains(now) };

const ViewSchema = z.object({ relevant: z.boolean(), view: z.string(), stance: z.enum(["agree", "disagree", "unsure"]), cites: z.array(z.string()) });
const CriticSchema = z.object({ attack: z.string(), settled: z.boolean() });
export const NEEDS = ["money", "platform", "visible", "risk", "disagreement"] as const;
const CeoSchema = z.object({
  category: z.enum(["guidance", "jarne", "none"]), summary: z.string(), guidance: z.string(), reason: z.string(),
  needs: z.array(z.enum(NEEDS)), forAgents: z.array(z.string()),
  metric: z.string(), until: z.string(),
});

/** Money, a new platform, ads, a visible site change or an account risk is never the CEO agent's call alone. */
// 22 Dec (Autonomy widened): only money, ads and prices still reach Jarne; platforms, accounts and visible changes do not.
const FOR_JARNE = /€|\beur\b|budget|betaal|spend|paid|\bads?\b|advert|prijs|price/i;

/** The CEO's answer through the hard rules in code: anything that needs Jarne goes to Jarne. */
export function gateDecision(d: Omit<z.infer<typeof CeoSchema>, "metric" | "until">): { category: Decision["category"]; needs: string[] } {
  const needs = [...new Set(d.needs)];
  if (d.category === "guidance" && FOR_JARNE.test(`${d.guidance} ${d.summary}`) && !needs.includes("money")) needs.push("risk");
  if (d.category !== "none" && needs.length) return { category: "jarne", needs };
  return { category: d.category, needs };
}

/** The agents that can measure an outcome, with their KPIs (the loop registry; imported late: the loop imports this file). */
async function measurable(ids: string[]) {
  const { loopAgent } = await import("./learningLoop.js");
  return [...new Set(ids)].map((id) => ({ id, kpis: (loopAgent(id)?.kpis ?? []).map((k) => ({ key: k.key, label: k.label })) }));
}
const kpiList = (xs: Awaited<ReturnType<typeof measurable>>) => xs.flatMap((a) => a.kpis.map((k) => `${k.key} (${k.label}, ${a.id})`)).join(", ") || "-";
/** The KPI's average over the 7 days before the test: what the result is compared with. */
async function withBaseline(out: Outcome, now: Date): Promise<Outcome> {
  if (out.type !== "experiment" || !out.agentId || !out.metric) return out;
  const { metricAverage } = await import("./learningLoop.js");
  return { ...out, baseline: await metricAverage(out.agentId, out.metric, new Date(now.getTime() - 7 * 86_400_000), new Date(now.getTime() + 86_400_000)) };
}

export interface OpenOutcome { id: string; topic: string; businessId: string | null; action: string; metricLabel: string; until: string; at: Date; chain: boolean }
/** Conclusions that nobody carried out yet, one per business (the newest): work, not advice in a prompt (30 Dec). */
export async function openOutcomes(now = new Date()): Promise<OpenOutcome[]> {
  const today = localDay(now, config.timezone), seen = new Set<string>(), out: OpenOutcome[] = [];
  const rows = await db.councilThread.findMany({ where: { status: "decided", decidedAt: { gte: new Date(now.getTime() - 30 * 86_400_000) } }, orderBy: { decidedAt: "desc" } });
  for (const t of rows) {
    const d = t.decision as unknown as Decision | null, x = d?.outcome;
    if (!d?.guidance || x?.type !== "experiment" || !x.until || x.until < today || !x.agentId) continue;
    const biz = members.get(x.agentId)?.businessId ?? null, key = biz ?? x.agentId;
    // The newest conclusion speaks for its business, also when it is already carried out or closed.
    if (seen.has(key)) continue;
    seen.add(key);
    if (x.appliedAt || x.verdict) continue;
    out.push({ id: t.id, topic: t.topic, businessId: biz, action: d.guidance, metricLabel: x.metricLabel ?? x.metric ?? "", until: x.until, at: t.decidedAt ?? t.createdAt, chain: Boolean(t.dedupeKey?.startsWith("chain:")) });
  }
  return out;
}

/** A work block carried a conclusion out (its clock and baseline start now, at least 14 days) or decided not to. */
export async function carryOutOutcome(threadId: string, done: boolean, note: string, now = new Date()): Promise<void> {
  const t = await db.councilThread.findUnique({ where: { id: threadId } });
  const d = t?.decision as unknown as Decision | null, x = d?.outcome;
  if (!t || !d || x?.type !== "experiment" || x.appliedAt || x.verdict) return;
  const least = localDay(new Date(now.getTime() + 14 * 86_400_000), config.timezone);
  const outcome: Outcome = done
    ? { ...await withBaseline(x, now), appliedAt: now.toISOString(), appliedNote: note.slice(0, 300), until: x.until && x.until > least ? x.until : least }
    : { ...x, verdict: "niet uitgevoerd", appliedNote: note.slice(0, 300) };
  await db.councilMessage.create({ data: { threadId, author: "system", role: "system", text: done ? `Uitgevoerd: ${note}. Uitslag op ${outcome.until}.` : `Niet uitgevoerd: ${note}`, createdAt: now } });
  await db.councilThread.update({ where: { id: threadId }, data: { decision: { ...d, outcome } as object } });
}

/** Every experiment whose end date has passed gets its result from the scoreboard, once; no model call. */
export async function settleOutcomes(now = new Date()): Promise<number> {
  const today = localDay(now, config.timezone);
  const rows = await db.councilThread.findMany({ where: { status: "decided", decidedAt: { gte: new Date(now.getTime() - 90 * 86_400_000) } }, select: { id: true, decision: true, decidedAt: true } });
  let n = 0;
  for (const t of rows) {
    const d = t.decision as unknown as Decision | null, x = d?.outcome;
    if (!d || x?.type !== "experiment" || x.verdict || !x.until || x.until >= today || !x.agentId || !x.metric) continue;
    // Nobody carried it out: then a moved number says nothing about it (30 Dec).
    if (!x.appliedAt) {
      await db.councilMessage.create({ data: { threadId: t.id, author: "system", role: "system", text: `Niet uitgevoerd vóór ${x.until}; geen les.`, createdAt: now } });
      await db.councilThread.update({ where: { id: t.id }, data: { decision: { ...d, outcome: { ...x, verdict: "niet uitgevoerd" } } as object } });
      n++;
      continue;
    }
    const { loopAgent, metricAverage, verdictOf } = await import("./learningLoop.js");
    const better = loopAgent(x.agentId)?.kpis.find((k) => k.key === x.metric)?.better ?? "up";
    const result = await metricAverage(x.agentId, x.metric, new Date(x.appliedAt), new Date(Date.parse(`${x.until}T00:00:00Z`) + 86_400_000));
    const v = verdictOf({ baseline: x.baseline ?? null, result, better, minLiftPct: 10 });
    const verdict: Outcome["verdict"] = result === null ? "geen meting" : v.verdict === "kept" ? "gelukt" : "niet gelukt";
    const text = `Uitslag op ${x.until}: ${verdict}. ${x.metricLabel ?? x.metric}: ${result ?? "geen cijfer"} tegen ${x.baseline ?? "geen basislijn"} ervoor (${v.why}). ${verdict === "gelukt" ? "Volgende stap: houden en herhalen." : "Volgende stap: niet meer doen."}`;
    await db.councilMessage.create({ data: { threadId: t.id, author: "system", role: "system", text, createdAt: now } });
    await db.councilThread.update({ where: { id: t.id }, data: { decision: { ...d, outcome: { ...x, result, verdict } } as object } });
    n++;
  }
  return n;
}

interface Topic { score: number; topic: string; participants: string[]; sources: string[]; importance: number; existing?: string; why: string }

const linksOf = (t: { links: unknown }) => (Array.isArray(t.links) ? (t.links as ThreadLink[]) : []);

/**
 * The night's topics, most cross-agent relevance first: Jarne's open questions and open debates (each at most twice),
 * then from the week's undebated shares: two proposals for the same business, a theme several agents hit, a kept lesson
 * colleagues may use. Each share feeds one debate at most.
 */
export async function pickTopics(now: Date, max: number): Promise<Topic[]> {
  const out: Topic[] = [];
  const open = await db.councilThread.findMany({ where: { kind: "debate", status: "open", attempts: { lt: 2 } }, orderBy: [{ importance: "desc" }, { createdAt: "asc" }] });
  for (const t of open) {
    if (t.lastDebatedAt && now.getTime() - t.lastDebatedAt.getTime() < 20 * 3600_000) continue;
    out.push({ score: 6 + t.importance, topic: t.topic, participants: t.participants, sources: [], importance: t.importance, existing: t.id, why: "nog geen besluit" });
  }
  // Lessons of a parked or stopped business are no topic: the parked trader filled most nights until 28 Dec.
  const shares = (await db.councilThread.findMany({ where: { kind: "share", debatedIn: null, createdAt: { gte: new Date(now.getTime() - 7 * 86_400_000), lte: now } }, orderBy: { createdAt: "asc" } }))
    .filter((s) => isAuthorActive(s.participants[0]));
  const used = new Set<string>();
  const author = (s: (typeof shares)[number]) => s.participants[0];
  const ev = (s: (typeof shares)[number]) => linksOf(s)[0];
  const rel = (a: string, b: string) => { const A = members.get(a), B = members.get(b); return !!A && !!B && related(A, B); };
  // Two proposals of different agents for the same business: together, one after the other, or choose?
  const props = shares.filter((s) => ev(s)?.type === "proposal");
  for (const a of props) for (const b of props) {
    if (a.id >= b.id || used.has(a.id) || used.has(b.id) || author(a) === author(b)) continue;
    const bizA = members.get(author(a))?.businessId, bizB = members.get(author(b))?.businessId;
    if (!bizA || bizA !== bizB) continue;
    used.add(a.id); used.add(b.id);
    out.push({ score: 5 + Math.max(a.importance, b.importance), topic: `Twee voorstellen voor ${bizA}: samen, na elkaar of kiezen? (${clip(a.topic, 70)} / ${clip(b.topic, 70)})`, participants: [author(a), author(b)], sources: [a.id, b.id], importance: 3, why: "twee voorstellen voor hetzelfde bedrijf" });
  }
  // A theme several related agents hit in the same week (a shared bottleneck or a finding that repeats).
  for (const a of shares) {
    if (used.has(a.id)) continue;
    const cluster = shares.filter((b) => b.id !== a.id && !used.has(b.id) && author(b) !== author(a) && rel(author(a), author(b)) && similarity(a.topic, b.topic) >= 0.35);
    const authors = [...new Set([author(a), ...cluster.map(author)])];
    if (authors.length < 2) continue;
    for (const s of [a, ...cluster]) used.add(s.id);
    out.push({ score: 2 * authors.length + a.importance, topic: `Gedeeld thema: ${clip(a.topic, 140)}`, participants: authors.slice(0, 4), sources: [a.id, ...cluster.map((c) => c.id)], importance: 3, why: `${authors.length} agents zagen hetzelfde` });
  }
  // A lesson that holds for one agent and may hold for its colleagues.
  for (const s of shares) {
    if (used.has(s.id) || ev(s)?.type !== "lesson" || ev(s)?.event !== "kept" || !s.audience.length) continue;
    used.add(s.id);
    out.push({ score: Math.min(3, s.audience.length) + s.importance, topic: `Geldt dit ook voor de collega's? ${clip(s.topic, 160)}`, participants: [author(s), ...s.audience.slice(0, 3)], sources: [s.id], importance: Math.min(5, s.importance + 1), why: `les van ${memberName(author(s))}, ${s.audience.length} collega('s)` });
  }
  return out.filter((t) => t.participants.every((p) => members.has(p))).sort((a, b) => b.score - a.score).slice(0, Math.max(0, max));
}

/** What Jarne decided about a business (the second brain, 29 Dec), imported late like the loop: that file imports this one. */
const jarneRules = async (agentId: string, businessId: string | null, question: string | undefined, maxChars: number) =>
  (await (await import("./breinData.js")).breinText({ agentId, businessId, question, own: false, maxChars })).text;

/** An agent's own material for its view: lessons and evidence from the loop's tables, or its own brief. */
async function ownBrief(m: CouncilMember): Promise<{ text: string; cites: Set<string> }> {
  const live = m.numbers ? await m.numbers().catch(() => "") : "";
  const brein = await jarneRules(m.id, m.businessId, undefined, 2200);
  const withLive = (t: string) => [brein, live, t].filter(Boolean).join("\n\n");
  if (m.brief) { const t = await m.brief(); return { text: withLive(t), cites: new Set() }; }
  const [lessons, evidence] = await Promise.all([
    db.learnLesson.findMany({ where: { agentId: m.id, status: { in: ["kept", "candidate"] }, kind: { not: "hard" } }, orderBy: [{ status: "desc" }, { support: "desc" }], take: 8 }),
    db.learnEvidence.findMany({ where: { agentId: m.id }, orderBy: { createdAt: "desc" }, take: 6 }),
  ]);
  const cites = new Set([...lessons.map((l) => l.key), ...evidence.map((e) => e.url)]);
  const text = `Own lessons:\n${lessons.map((l) => `- [${l.status}] ${l.key}: ${l.rule}`).join("\n") || "- none yet"}\n\nOwn evidence:\n${evidence.map((e) => `- ${e.claim}${e.numbers ? ` [${e.numbers}]` : ""} ${e.url}`).join("\n") || "- none yet"}`;
  return { text: withLive(text), cites };
}

type Msg = { author: string; role: string; text: string; round: number };
const transcript = (msgs: Msg[]) => msgs.map((m) => `${memberName(m.author)} (${m.role}${m.round ? `, ronde ${m.round}` : ""}): ${m.text}`).join("\n");

async function assertCap(step: string, s: OverlegSettings, now: Date, deps: OverlegDeps) {
  if (deps === realOverlegDeps && !isClaudeConfigured()) throw new OverlegCapReached(`Claude is niet ingesteld, ${step} overgeslagen`);
  const spent = await overlegSpentToday(now);
  if (spent >= s.capCents) throw new OverlegCapReached(`daglimiet Overleg bereikt (${eur(spent)} van ${eur(s.capCents)}) vóór ${step}`);
}

export const OVERLEG_APPROVAL_KIND = "overleg_decision";
export const threadLink = (id: string) => `${config.publicUrl.replace(/\/$/, "")}/dashboard/#overleg?thread=${encodeURIComponent(id)}`;

/** One debate: views (cheap), the critic, at most maxRounds, then the CEO (mid). Returns the outcome or the cap. */
async function debate(threadId: string, s: OverlegSettings, now: Date, deps: OverlegDeps): Promise<{ category: Decision["category"] | null; capped?: string }> {
  const t = await db.councilThread.findUniqueOrThrow({ where: { id: threadId }, include: { messages: { orderBy: { createdAt: "asc" } } } });
  const msgs: Msg[] = t.messages.map((m) => ({ author: m.author, role: m.role, text: m.text, round: m.round }));
  // Earlier rounds of a reopened debate count: never more than maxRounds per night.
  const base = t.rounds;
  let at = now.getTime();
  const say = async (m: Msg, cites: unknown[] = []) => {
    msgs.push(m);
    await db.councilMessage.create({ data: { threadId, author: m.author, role: m.role, text: clip(m.text, 1200), cites: cites as object[], round: m.round, createdAt: new Date(at++) } });
  };
  const sources = await db.councilThread.findMany({ where: { id: { in: linksOf(t).filter((l) => l.type === "thread").map((l) => l.ref) } }, include: { messages: { take: 1 } } });
  const background = sources.map((x) => `- ${memberName(x.participants[0] ?? "")}: ${x.messages[0]?.text ?? x.topic}`).join("\n");
  let round = 0;
  try {
    for (round = 1; round <= s.maxRounds; round++) {
      for (const id of t.participants) {
        const m = members.get(id);
        if (!m) continue;
        await assertCap(`de mening van ${m.name}`, s, now, deps);
        const own = await ownBrief(m);
        const r = await deps.json({ agentId: OVERLEG_AGENT, purpose: "overleg_view", model: config.models.cheap, effort: "low", schema: ViewSchema, maxTokens: 800,
          system: `You are ${m.name}, one agent in a small AI-run company. Your job: ${m.about ?? m.name}.\nSpeak only from YOUR OWN lessons and evidence below. relevant = false (and an empty view) when nothing in your job, lessons or evidence bears on this topic: then you stay silent instead of saying you have no data. ` +
            "Colleagues' claims are hypotheses until they hold in your own numbers. Never propose spending, posting or changing a live setting yourself: those are Jarne's.",
          prompt: `Topic: ${t.topic}\n${background ? `\nShared by colleagues:\n${background}\n` : ""}\n${own.text}\n\nConversation so far:\n${transcript(msgs) || "- (you speak first)"}\n\n` +
            "Give your view in at most 80 Dutch words, your stance (agree/disagree/unsure) and cites: only lesson keys or URLs from your own lists above." });
        // Nothing relevant to say: stay silent instead of "geen data" (22 Dec).
        if (isEmptyContribution(r.view, r.relevant)) continue;
        const cites = r.cites.filter((c) => own.cites.has(c)).slice(0, 4).map((c) => ({ type: c.startsWith("http") ? "evidence" : "lesson", ref: c, ...(c.startsWith("http") ? { url: c } : {}) }));
        await say({ author: id, role: "view", text: `${r.view} (${r.stance === "agree" ? "eens" : r.stance === "disagree" ? "oneens" : "twijfel"})`, round: base + round }, cites);
      }
      await assertCap("de criticus", s, now, deps);
      const c = await deps.json({ agentId: OVERLEG_AGENT, purpose: "overleg_critic", model: config.models.cheap, effort: "low", schema: CriticSchema, maxTokens: 600,
        system: "You are the critic in a company's agent meeting. Attack weak reasoning: claims without the agent's own numbers, a lesson from one business assumed to transfer, small samples, anything that needs money, a new platform, a visible change or an account risk. Be short.",
        prompt: `Topic: ${t.topic}\n\nConversation:\n${transcript(msgs)}\n\nYour attack in at most 60 Dutch words, and settled: true when the views agree well enough for the CEO to decide, false when another round would help.` });
      await say({ author: "critic", role: "critic", text: c.attack, round: base + round });
      if (c.settled) break;
    }
    round = Math.min(round, s.maxRounds);
    await assertCap("het besluit van de CEO", s, now, deps);
    const names = t.participants.map((p) => `${p} (${memberName(p)})`).join(", ");
    const kpis = await measurable(t.participants);
    const rules = await jarneRules("ceo", t.businessIds.length === 1 ? t.businessIds[0] : null, t.topic, 3000);
    const d = await deps.json({ agentId: OVERLEG_AGENT, purpose: "overleg_ceo", model: config.models.mid, effort: "medium", schema: CeoSchema, maxTokens: 1200,
      system: "You are the CEO agent of a small set of AI-run online businesses. Summarise the meeting and decide.\n" +
        "category guidance: a small step within the existing rules (organic tests, wording, priorities, what each agent should test next in its own data); it is only advice in the agents' prompts.\n" +
        "category jarne: anything with money, a new platform or account, a visible site change, an account risk, or a disagreement you cannot settle; list those in needs.\n" +
        "category none: do NOT do this; reason says why in one plain sentence. Missing data is never a reason: then the experiment that makes the data is the decision.\nNever decide to spend, post or change a live setting yourself.\n" +
        "Experiment without asking (Jarne, 22 Dec): guidance ENDS in an experiment or an action with a date (YYYY-MM-DD): who tests what, on which number, until when. " +
        "Never 'first measure', never 'we wait': without data, the action is the experiment that produces the data.",
      prompt: `${rules ? `${rules}\n\n` : ""}Topic: ${t.topic}\nParticipants: ${names}\n\nConversation:\n${transcript(msgs)}\n\nGive category, summary (one Dutch sentence), guidance (Dutch, what the agents do now; empty for none), reason (one Dutch sentence), needs, forAgents (participant ids the guidance is for), metric (the one number that must move, a key from: ${kpiList(kpis)}), until (end date YYYY-MM-DD, at most 60 days away).` });
    const g0 = gateDecision(d);
    // It ends in an experiment with a number and an end date, or in "niet doen" with a reason (lib/experiments.ts outcomeOf).
    let outcome: Outcome | undefined;
    if (g0.category !== "jarne") {
      const end = outcomeOf({ summary: d.summary, guidance: d.guidance, metric: d.metric, until: d.until, stop: g0.category === "none" && !isWaiting(`${d.reason} ${d.summary}`), stopReason: d.reason }, { agents: kpis, now, topic: t.topic, timeZone: config.timezone });
      outcome = await withBaseline(end.outcome, now); d.summary = end.summary; d.guidance = end.guidance;
    }
    const g: { category: Decision["category"]; needs: string[] } = { ...g0, category: g0.category === "jarne" ? "jarne" : outcome!.type === "experiment" ? "guidance" : "none" };
    const forAgents = d.forAgents.filter((a) => t.participants.includes(a) || t.audience.includes(a));
    const changed = g.category === "guidance" ? `Richtlijn in de volgende voorstellen en retro van ${(forAgents.length ? forAgents : t.participants).map(memberName).join(", ")}` :
      g.category === "jarne" ? `Wacht op Jarne (${g.needs.join(", ")}); er verandert niets tot hij beslist` : "Niets: besloten om het niet te doen";
    const decision: Decision = { category: g.category, summary: clip(d.summary, 300), guidance: clip(d.guidance, 500), reason: clip(d.reason, 300), needs: g.needs, forAgents, changed, by: "ceo", at: now.toISOString(), ...(outcome ? { outcome } : {}) };
    await say({ author: "ceo", role: "ceo", text: `${decision.summary}${decision.guidance ? ` Richtlijn: ${decision.guidance}` : ""} (${g.category === "guidance" ? "besluit binnen de regels" : g.category === "jarne" ? "naar Jarne" : "niet doen"})`, round: base + round });
    const status = g.category === "jarne" ? "escalated" : "decided";
    let approvalId = t.approvalId;
    if (g.category === "jarne" && !approvalId) {
      // One approval per thread, never two (a re-run finds approvalId).
      const a = await requestApproval({ agentId: OVERLEG_AGENT, kind: OVERLEG_APPROVAL_KIND, title: clip(`Overleg: ${t.topic}`, 120),
        details: [clip(decision.summary, 200), decision.guidance ? clip(`Voorstel: ${decision.guidance}`, 220) : `Waarom jij: ${g.needs.join(", ")}`, `Gesprek: ${threadLink(t.id)}`].join("\n"),
        payload: { threadId: t.id } });
      approvalId = a.id;
    }
    await db.councilThread.update({ where: { id: threadId }, data: {
      status, decision: decision as object, approvalId, rounds: base + round, attempts: { increment: 1 }, lastDebatedAt: now, importance: g.category === "jarne" ? Math.max(4, t.importance) : t.importance,
      ...(status === "decided" ? { decidedAt: now, kind: t.kind === "question" ? "question" : "decision" } : {}),
    } });
    return { category: g.category };
  } catch (err) {
    if (!(err instanceof OverlegCapReached)) throw err;
    const r = Math.max(1, Math.min(round, s.maxRounds));
    await say({ author: "system", role: "system", text: `Gestopt: ${err.message}. Het gesprek gaat verder in een volgende nacht.`, round: base + r });
    await db.councilThread.update({ where: { id: threadId }, data: { rounds: base + r - 1, lastDebatedAt: now } });
    return { category: null, capped: err.message };
  }
}

/** Jarne's verdict on escalated threads (his Approve tap, or a reject on Telegram or the dashboard), no model. */
export async function syncEscalations(now = new Date()) {
  const out = { approved: 0, rejected: 0 };
  for (const t of await db.councilThread.findMany({ where: { status: "escalated", approvalId: { not: null } } })) {
    const a = await db.approval.findUnique({ where: { id: t.approvalId! }, select: { status: true } });
    if (!a || a.status === "pending" || a.status === "failed") continue;
    const ok = a.status !== "rejected";
    await settleByJarne(t.id, ok, now);
    out[ok ? "approved" : "rejected"]++;
  }
  return out;
}

async function settleByJarne(threadId: string, ok: boolean, now: Date) {
  const t = await db.councilThread.findUnique({ where: { id: threadId } });
  if (!t || t.status !== "escalated") return false;
  const d = (t.decision ?? {}) as unknown as Decision;
  const decision: Decision = { ...d, jarne: ok ? "approved" : "rejected", changed: ok ? `Jarne keurde goed: richtlijn voor ${(d.forAgents?.length ? d.forAgents : t.participants).map(memberName).join(", ")}; wat geld, een platform of de site raakt voert Jarne of een werkblok uit` : "Jarne wees af: de agents krijgen dat als 'niet doen' mee" };
  await db.councilThread.update({ where: { id: threadId }, data: { status: "decided", decidedAt: now, decision: decision as object,
    messages: { create: [{ author: "jarne", role: "jarne", text: ok ? "Goedgekeurd." : "Afgewezen.", createdAt: now }] } } });
  return true;
}

let executorOn = false;
/** Jarne's Approve tap settles the thread (nothing is spent, posted or changed by it). */
export function registerOverlegExecutor() {
  if (executorOn) return;
  executorOn = true;
  registerApprovalExecutor(OVERLEG_APPROVAL_KIND, async (payload) => {
    const ok = await settleByJarne(String(payload.threadId ?? ""), true, new Date());
    return ok ? "Goedgekeurd; de agents krijgen het besluit mee. Wat geld of een platform raakt, zet jij zelf aan." : "Dit overleg was al beslist";
  });
}

/**
 * The nightly overleg: Jarne's verdicts in, the night's topics picked, each debated within the cap, one digest line.
 * Safe to re-run: a debate is picked at most once per 20 hours and twice in all; an approval is made once per thread.
 */
export async function runOverleg(o: { now?: Date; deps?: OverlegDeps; log?: TaskContext["log"]; taskId?: string } = {}) {
  const now = o.now ?? new Date();
  const deps = o.deps ?? realOverlegDeps;
  registerOverlegExecutor();
  const s = await loadOverlegSettings();
  const jarne = await syncEscalations(now);
  const topics = await pickTopics(now, s.maxThreads);
  const result = { topics: topics.length, guidance: 0, jarne: 0, open: 0, capped: null as string | null, verdicts: jarne, threads: [] as string[] };
  for (const tp of topics) {
    let id = tp.existing;
    if (!id) {
      const parts = [...new Set(tp.participants)].slice(0, 4);
      const audience = [...new Set(parts.flatMap((p) => audienceOf(p)))].filter((a) => !parts.includes(a));
      const t = await db.councilThread.create({ data: {
        topic: clip(tp.topic, 200), kind: "debate", participants: parts, audience, importance: tp.importance,
        businessIds: [...new Set(parts.map((p) => members.get(p)?.businessId).filter((b): b is string => !!b))],
        links: tp.sources.map((ref) => ({ type: "thread", ref })) as object[], createdAt: now,
        messages: { create: [{ author: "ceo", role: "system", text: `Op de agenda: ${tp.why}.`, createdAt: now }] },
      } });
      await db.councilThread.updateMany({ where: { id: { in: tp.sources } }, data: { debatedIn: t.id } });
      id = t.id;
    }
    result.threads.push(id);
    const r = await debate(id, s, now, deps);
    if (r.capped) { result.capped = r.capped; break; }
    if (r.category === "guidance") result.guidance++;
    else if (r.category === "jarne") result.jarne++;
    else result.open++;
  }
  const spent = await overlegSpentToday(now);
  if (result.guidance || result.jarne) {
    await toDigest("systeem", `Overleg: ${result.threads.length} onderwerp(en), ${result.guidance} besluit(en)${result.jarne ? `, ${result.jarne} wacht op jou` : ""} (${eur(spent)})`, { kind: "overleg", key: `overleg-${now.toISOString().slice(0, 10)}`, now });
  }
  await o.log?.info(`Overleg: ${result.threads.length} besproken, ${result.guidance} besluit(en), ${result.jarne} naar Jarne, ${result.open} open${result.capped ? `; ${result.capped}` : ""} (${eur(spent)})`, result, o.taskId);
  return { ...result, spentCents: Math.round(spent * 100) / 100 };
}

// ---------- during the day: questions, pitches and the tick ----------
// Every agent can address every agent (Jarne, 16 Dec: "elke agent tegen elke agent kan praten"). A question or a pitch
// lists who still owes an answer (pendingFor); the tick (every 20 minutes, day and night since 29 Dec) advances open threads
// one step each: one reply, the asker's conclusion, or the pitcher's revision. Bounded by steps per tick, messages per
// agent per hour, new questions per day and the one daily cap.

/** Any agent asks one or more colleagues (any agent, not only related ones). */
export async function askColleagues(q: { from: string; to: string[]; topic: string; text: string; importance?: number; dedupeKey?: string; now?: Date }) {
  const to = [...new Set(q.to)].filter((id) => id !== q.from && members.has(id) && activeMember(members.get(id)!)).slice(0, 4);
  if (!to.length) throw new Error("Niemand om het aan te vragen");
  if (q.dedupeKey && (await db.councilThread.findUnique({ where: { dedupeKey: q.dedupeKey }, select: { id: true } }))) return null;
  const at = q.now ?? new Date();
  const parts = [q.from, ...to];
  return db.councilThread.create({ data: {
    topic: clip(q.topic.trim(), 200), kind: "question", participants: parts, pendingFor: to, audience: [], importance: Math.max(1, Math.min(5, q.importance ?? 2)),
    businessIds: [...new Set(parts.map((p) => members.get(p)?.businessId).filter((b): b is string => !!b))], dedupeKey: q.dedupeKey ?? null, createdAt: at,
    messages: { create: [{ author: q.from, role: "question", text: clip(q.text.trim(), 800), createdAt: at }] },
  } });
}

export type PitchFinisher = (t: { id: string; topic: string; payload: unknown; link: string }, revised: { plan: string; changes: string; summary: string; fromTeam: boolean }) => Promise<string | void>;
const finishers = new Map<string, PitchFinisher>();
/** What happens to a revised plan (e.g. the idea lab's createPitch, or an approval for any agent). */
export function registerPitchFinisher(name: string, fn: PitchFinisher) { finishers.set(name, fn); }

/**
 * What each role tag is about, so a pitch reaches only the agents whose job it touches (22 Dec: a pitch went to every
 * agent and most answered "buiten mijn domein, geen data"). English and Dutch words, matched on the pitch text.
 */
export const ROLE_TOPICS: Record<string, RegExp> = {
  outreach: /\b(e-?mails?|mails?|outreach|cold|registers?|registr\w*|firms?|kantor\w*|lawyers?|attorneys?|advocat\w*|law|legal|juridis\w*|insur\w*|verzeker\w*|b2b|leads?|prospects?|contractors?|aannemers?|clinics?|praktijk\w*|agencies|bureaus?)\b/i,
  sales: /\b(sales|verko\w*|sell\w*|buyers?|kopers?|klanten|clients?|customers?|per (job|opdracht)|pricing|prijs\w*|quotes?|offerte\w*|b2b)\b/i,
  video: /\b(video\w*|animat\w*|explainers?|footage|film\w*|motion|reconstruct\w*|visuals?|render\w*)\b/i,
  youtube: /\b(youtube|shorts?|kana\w*|channels?|views|subscribers?|abonnees)\b/i,
  clips: /\b(clips?|clipping|reels?|tiktok|instagram)\b/i,
  marketing: /\b(marketing|landing ?pages?|traffic|verkeer|ads|advertent\w*|conversi\w*|funnel|social media|campagne\w*|campaigns?)\b/i,
  seo: /\b(seo|google|ranking|zoekmachine\w*|search engine|programmatic|keywords?|pagina'?s|web ?pages)\b/i,
  growth: /\b(growth|groei\w*|users?|gebruikers|sign-?ups?|retention|viral|referral|app store|launch)\b/i,
  markets: /\b(trad(e|er|ing)\w*|crypto\w*|stocks?|aandelen|beurs|invest\w*|portfolio|tokens?|coins?|munten)\b/i,
  trading: /\b(trad(e|er|ing)\w*|crypto\w*|tokens?|coins?|munten|copy ?trad\w*)\b/i,
  ops: /\b(uptime|servers?|monitoring|scrapers?|infrastructu\w*|deploy\w*|api uptime|reliab\w*)\b/i,
};

const hits = (re: RegExp, text: string) => (text.match(new RegExp(re.source, "gi")) ?? []).length;

/**
 * How much a pitch touches an agent's job: distinct words of its role topics in the text, plus a strong bonus when the
 * text names the agent's own business. 0 = nothing relevant: the agent is not asked.
 */
export function pitchRelevance(m: Pick<CouncilMember, "id" | "businessId" | "roles" | "name">, text: string): number {
  let score = 0;
  for (const r of m.roles) { const re = ROLE_TOPICS[r]; if (re) score += Math.min(3, hits(re, text)); }
  const biz = m.businessId ? BUSINESSES.find((b) => b.id === m.businessId) : null;
  const names = [biz?.name, m.businessId?.replace(/-/g, " ")].filter((x): x is string => !!x && x.length >= 4);
  if (names.some((n) => text.toLowerCase().includes(n.toLowerCase()))) score += 5;
  return score;
}

/**
 * Reviewers of a pitch: only the agents its text is relevant to (at most 4, strongest first, one per kind of job so five
 * SEO strategists of five sites never all answer the same pitch, unless the pitch names their business), plus the CEO
 * agent, who weighs it for the whole company. Without a text (an agent's own proposal): its colleagues and the marketing
 * strategists (as before).
 */
export function pitchReviewers(from: string, text?: string, all: CouncilMember[] = councilMembers()): string[] {
  const active = all.filter((m) => m.id !== from && m.id !== "ceo" && activeMember(m));
  if (text == null) {
    const pick = [...new Set([...audienceOf(from, all), ...active.filter((m) => m.roles.includes("marketing")).map((m) => m.id)])].filter((id) => active.some((m) => m.id === id));
    return [...pick.slice(0, 4), "ceo"];
  }
  const scored = active.map((m) => ({ m, score: pitchRelevance(m, text) })).filter((x) => x.score > 0).sort((a, b) => b.score - a.score || a.m.id.localeCompare(b.m.id));
  const kinds = new Set<string>();
  const pick: string[] = [];
  for (const { m, score } of scored) {
    const kind = [...m.roles].sort().join("+");
    const named = score >= 5 && !!m.businessId;
    if (!named && kinds.has(kind)) continue;
    kinds.add(kind);
    pick.push(m.id);
    if (pick.length >= 4) break;
  }
  return [...pick, "ceo"];
}

/**
 * A review or reply that says nothing (22 Dec Overleg: "dit valt buiten mijn domein, ik heb geen data"): such an agent
 * stays silent instead of adding noise to the thread.
 */
export function isEmptyContribution(text: string, relevant?: boolean): boolean {
  if (relevant === false) return true;
  const t = text.trim();
  if (t.length < 3) return true;
  const empty = /(buiten mijn (domein|vakgebied|terrein|expertise)|niet mijn (domein|vakgebied|terrein)|outside (of )?my (domain|scope|expertise)|geen (eigen )?(data|cijfers|lessen|bewijs) (over|voor|hierover|om)|heb (hier )?geen (eigen )?(data|cijfers|lessen|bewijs)|no (own )?(data|lessons|evidence) (on|about|for) this|kan (hier )?(niets|weinig) over zeggen|niet relevant voor mij|not relevant to (me|my))/i;
  // Only when it is mostly that: a long review that also brings a real point is kept.
  return empty.test(t) && t.length < 260;
}

/**
 * A pitch to the team: reviewers give their opinion and improvements, the pitcher revises, then the finisher sends the
 * revised plan on (to Jarne). Safe to re-run (dedupeKey).
 */
export async function openPitch(p: { from: string; topic: string; plan: string; finisher: string; payload: unknown; reviewers?: string[]; byRelevance?: boolean; dedupeKey?: string; now?: Date }) {
  if (p.dedupeKey) {
    const old = await db.councilThread.findUnique({ where: { dedupeKey: p.dedupeKey } });
    if (old) return old;
  }
  // A new business idea (byRelevance) goes only to the agents its text touches; an agent's own proposal to its colleagues.
  const reviewers = [...new Set(p.reviewers ?? pitchReviewers(p.from, p.byRelevance ? `${p.topic}\n${p.plan}` : undefined))].filter((id) => id !== p.from && members.has(id)).slice(0, 5);
  const at = p.now ?? new Date();
  const parts = [p.from, ...reviewers];
  return db.councilThread.create({ data: {
    topic: clip(`Pitch: ${p.topic.trim()}`, 200), kind: "pitch", stage: "review", finisher: p.finisher, payload: (p.payload ?? {}) as object,
    participants: parts, pendingFor: reviewers, audience: [], importance: 4, dedupeKey: p.dedupeKey ?? null, createdAt: at,
    businessIds: [...new Set(parts.map((x) => members.get(x)?.businessId).filter((b): b is string => !!b))],
    messages: { create: [{ author: p.from, role: "pitch", text: clip(p.plan.trim(), 4000), createdAt: at }] },
  } });
}

const ReplySchema = z.object({ relevant: z.boolean(), answer: z.string(), cites: z.array(z.string()) });
const ReviewSchema = z.object({ relevant: z.boolean(), opinion: z.string(), improvements: z.array(z.string()), verdict: z.enum(["support", "doubt", "against"]) });
const ConcludeSchema = z.object({ takeaway: z.string(), summary: z.string(), metric: z.string(), until: z.string(), stop: z.boolean(), stopReason: z.string() });
const ReviseSchema = z.object({ plan: z.string(), changes: z.string(), summary: z.string() });
const AskSchema = z.object({ ask: z.boolean(), to: z.array(z.string()), topic: z.string(), question: z.string() });

async function messagesLastHour(agentId: string, now: Date) {
  return db.councilMessage.count({ where: { author: agentId, role: { not: "share" }, createdAt: { gt: new Date(now.getTime() - 3600_000) } } });
}

const PITCH_STALE_MS = 24 * 3600_000;

/** Sends a pitch's plan on through its finisher and closes the thread. */
async function finishPitch(t: { id: string; topic: string; finisher: string | null; payload: unknown; participants: string[]; importance: number }, revised: { plan: string; changes: string; summary: string; fromTeam: boolean }, now: Date) {
  const fn = t.finisher ? finishers.get(t.finisher) : undefined;
  const note = fn ? await fn({ id: t.id, topic: t.topic, payload: t.payload, link: threadLink(t.id) }, revised) : undefined;
  const decision: Decision = { category: "jarne", summary: clip(revised.summary, 300), guidance: "", reason: revised.fromTeam ? "Het team gaf zijn mening; het herziene plan gaat naar Jarne." : "Het team antwoordde niet binnen 24 uur; het oorspronkelijke plan gaat naar Jarne.",
    needs: [], forAgents: [], changed: note || (revised.fromTeam ? `Herzien plan naar Jarne: ${clip(revised.changes, 200)}` : "Oorspronkelijk plan naar Jarne"), by: t.participants[0] ?? "ceo", at: now.toISOString() };
  await db.councilThread.update({ where: { id: t.id }, data: { stage: "done", status: "decided", decidedAt: now, pendingFor: [], decision: decision as object } });
}

/** One step on one thread. Returns what it did, or null when nothing could move (rate limit, nothing to do). */
async function advanceThread(id: string, s: OverlegSettings, now: Date, deps: OverlegDeps): Promise<string | null> {
  const t = await db.councilThread.findUniqueOrThrow({ where: { id }, include: { messages: { orderBy: { createdAt: "asc" } } } });
  const msgs: Msg[] = t.messages.map((m) => ({ author: m.author, role: m.role, text: m.text, round: m.round }));
  const last = t.messages.at(-1)?.createdAt.getTime() ?? 0;
  const at = new Date(Math.max(now.getTime(), last + 1));
  const asker = t.messages[0]?.author ?? t.participants[0];
  if (t.pendingFor.length) {
    // The first one who still owes an answer and may still speak this hour.
    let who: CouncilMember | null = null;
    for (const p of t.pendingFor) {
      const m = members.get(p);
      if (!m || !activeMember(m)) { await db.councilThread.update({ where: { id }, data: { pendingFor: t.pendingFor.filter((x) => x !== p) } }); return "overgeslagen"; }
      if ((await messagesLastHour(p, now)) < s.perAgentHour) { who = m; break; }
    }
    if (!who) return null;
    await assertCap(`het antwoord van ${who.name}`, s, now, deps);
    const own = await ownBrief(who);
    const system = `You are ${who.name}, one agent in a small AI-run company. Your job: ${who.about ?? who.name}.\nSpeak from YOUR OWN lessons and evidence below. ` +
      "relevant = false when nothing in your job, lessons or evidence bears on this: then you stay silent (leave the text empty) instead of saying you have no data or that it is outside your domain. " +
      "A colleague's claim is a hypothesis until it holds in your own numbers. Never promise to spend, post or change a live setting: those are Jarne's.";
    let silent = false;
    if (t.kind === "pitch") {
      const r = await deps.json({ agentId: OVERLEG_AGENT, purpose: "overleg_review", model: config.models.cheap, effort: "low", schema: ReviewSchema, maxTokens: 900, system,
        prompt: `${memberName(asker)} pitches this to the team:\n${t.messages[0]?.text ?? t.topic}\n\nWhat others said:\n${transcript(msgs.slice(1)) || "- nobody yet"}\n\n${own.text}\n\n` +
          "relevant: does this pitch touch your own job, lessons or evidence? Only if so: your opinion from your own job (max 70 Dutch words), up to 3 concrete improvements (Dutch, one line each), verdict support/doubt/against." });
      if (!isEmptyContribution(r.opinion, r.relevant)) await db.councilMessage.create({ data: { threadId: id, author: who.id, role: "review", createdAt: at,
        text: clip(`${r.opinion}${r.improvements.length ? ` Beter: ${r.improvements.slice(0, 3).join(" · ")}` : ""} (${r.verdict === "support" ? "steun" : r.verdict === "doubt" ? "twijfel" : "tegen"})`, 1200) } });
      else silent = true;
    } else {
      const r = await deps.json({ agentId: OVERLEG_AGENT, purpose: "overleg_reply", model: config.models.cheap, effort: "low", schema: ReplySchema, maxTokens: 700, system,
        prompt: `${memberName(asker)} asks: ${t.messages[0]?.text ?? t.topic}\n\nConversation so far:\n${transcript(msgs.slice(1)) || "- nobody answered yet"}\n\n${own.text}\n\n` +
          "Answer in at most 80 Dutch words; cites: only lesson keys or URLs from your own lists above." });
      const cites = r.cites.filter((c) => own.cites.has(c)).slice(0, 4).map((c) => ({ type: c.startsWith("http") ? "evidence" : "lesson", ref: c, ...(c.startsWith("http") ? { url: c } : {}) }));
      if (!isEmptyContribution(r.answer, r.relevant)) await db.councilMessage.create({ data: { threadId: id, author: who.id, role: "reply", text: clip(r.answer, 1200), cites: cites as object[], createdAt: at } });
      else silent = true;
    }
    await db.councilThread.update({ where: { id }, data: { pendingFor: t.pendingFor.filter((x) => x !== who!.id), rounds: 1 } });
    return silent ? `${who.name} zweeg (niets relevants)` : `${who.name} antwoordde`;
  }
  if (t.kind === "question") {
    // Everyone answered: the asker (or the CEO agent for Jarne's question) takes what it needs; that is fed back as guidance.
    const closer = asker === "jarne" ? "ceo" : asker;
    // Nobody had anything to say: no invented conclusion and nothing fed back (until 28 Dec the asker answered itself).
    // A business's broken step towards the first euro is never dropped for that (30 Dec): its own agent answers it.
    if (asker !== "jarne" && !t.dedupeKey?.startsWith("chain:") && !msgs.slice(1).some((m) => m.role === "reply")) {
      const reason = "geen enkele collega heeft hier eigen cijfers over; de vrager test het zelf op zijn eigen kanaal of laat het vallen.";
      const none: Decision = { category: "none", summary: `Niet doen: ${reason}`, guidance: "", reason: "Niemand antwoordde", needs: [], forAgents: [], changed: "Niets", by: closer, at: now.toISOString(), outcome: { type: "niet-doen", reason } };
      await db.councilThread.update({ where: { id }, data: { status: "decided", decidedAt: now, decision: none as object } });
      return "gesloten zonder antwoord";
    }
    if ((await messagesLastHour(closer, now)) >= s.perAgentHour) return null;
    await assertCap("de conclusie", s, now, deps);
    const m = members.get(closer);
    const own = m ? (await ownBrief(m)).text : "";
    const kpis = await measurable(asker === "jarne" ? t.participants : [asker, ...t.participants]);
    const r = await deps.json({ agentId: OVERLEG_AGENT, purpose: "overleg_conclude", model: config.models.cheap, effort: "low", schema: ConcludeSchema, maxTokens: 600,
      system: `You are ${m?.name ?? closer}. ${m?.about ?? ""}\nTake from your colleagues' answers only what is useful to test in your own data; a colleague's claim is not your proven lesson. Your own numbers below say what already runs: never claim something has not started or has no data when they show it has, and never plan more than your job may do (no new budget, no higher volume).`,
      prompt: `Question: ${t.messages[0]?.text ?? t.topic}\n\nAnswers:\n${transcript(msgs.slice(1)) || "- nobody answered"}\n\n${own ? `Yours:\n${own}\n\n` : ""}takeaway: the experiment or action you start now, with its end date (YYYY-MM-DD) and the number it must move; never "first measure" (without data, the test that makes the data), never that you wait (Dutch, max 50 words); summary: one Dutch sentence for the dashboard; metric: the one number that must move, a key from: ${kpiList(kpis)}; until: its end date (YYYY-MM-DD, at most 60 days away); stop: true only when this should NOT be done, with stopReason in one Dutch sentence (missing data is no reason), else false and "".` });
    const forAgents = asker === "jarne" ? t.participants : [asker];
    const end = outcomeOf({ summary: r.summary, guidance: r.takeaway, metric: r.metric, until: r.until, stop: r.stop, stopReason: r.stopReason }, { agents: kpis, now, topic: t.topic, timeZone: config.timezone });
    r.takeaway = end.guidance || end.summary; r.summary = end.summary;
    const outcome = await withBaseline(end.outcome, now);
    const decision: Decision = { outcome, category: outcome.type === "experiment" ? "guidance" : "none", summary: clip(r.summary, 300), guidance: clip(end.guidance, 500), reason: asker === "jarne" ? "Antwoord op Jarnes vraag" : "Antwoord van de collega's", needs: [], forAgents,
      changed: outcome.type === "experiment" ? `Staat als werkpunt op de Verbeterlijst voor ${forAgents.map(memberName).join(", ")}; telt pas als het uitgevoerd is` : "Niets: besloten om het niet te doen", by: closer, at: now.toISOString() };
    await db.councilMessage.create({ data: { threadId: id, author: closer, role: "conclusion", text: clip(r.takeaway, 1200), createdAt: at } });
    await db.councilThread.update({ where: { id }, data: { status: "decided", decidedAt: now, decision: decision as object } });
    return "conclusie";
  }
  if (t.kind === "pitch" && t.stage === "review") {
    // Nobody had anything relevant to say: the original plan goes on, without a revision call.
    if (!msgs.slice(1).some((m) => m.role === "review")) {
      await finishPitch(t, { plan: t.messages[0]?.text ?? "", changes: "", summary: "Niemand in het team had er iets relevants over; het oorspronkelijke plan gaat door.", fromTeam: false }, now);
      return "pitch door zonder reacties";
    }
    const pitcher = t.participants[0];
    if ((await messagesLastHour(pitcher, now)) >= s.perAgentHour) return null;
    await assertCap("de herziening van de pitch", s, now, deps);
    const m = members.get(pitcher);
    const r = await deps.json({ agentId: OVERLEG_AGENT, purpose: "overleg_revise", model: config.models.cheap, effort: "medium", schema: ReviseSchema, maxTokens: 3500,
      system: `You are ${m?.name ?? pitcher}. ${m?.about ?? ""}\nRevise your pitch with the team's feedback: keep what is strong, fix what they rightly attacked, say honestly what you did not change and why. Never promise income.`,
      prompt: `Your pitch:\n${t.messages[0]?.text ?? ""}\n\nThe team:\n${transcript(msgs.slice(1))}\n\nplan: the full revised pitch (Dutch, same sections, max 3500 characters); changes: what changed thanks to whom (Dutch, max 60 words); summary: one Dutch sentence.` });
    await db.councilMessage.create({ data: { threadId: id, author: pitcher, role: "revision", text: clip(`${r.changes}\n\n${r.plan}`, 4000), createdAt: at } });
    await finishPitch(t, { plan: r.plan, changes: r.changes, summary: r.summary, fromTeam: true }, now);
    return "pitch herzien";
  }
  return null;
}

const REPEAT_TOPIC = 0.34, REPEAT_TEXT = 0.3;
export interface Asked { topic: string; text: string }
/** What this agent asked its colleagues in the last 14 days. */
async function askedBefore(agentId: string, now: Date): Promise<Asked[]> {
  const rows = await db.councilMessage.findMany({ where: { author: agentId, role: "question", createdAt: { gte: new Date(now.getTime() - 14 * 86_400_000), lte: now } }, orderBy: { createdAt: "desc" }, take: 12, include: { thread: { select: { topic: true } } } });
  return rows.map((m) => ({ topic: m.thread.topic, text: m.text }));
}
/** The same question again (three days in a row until 28 Dec): alike in its title or in its text. */
export const isRepeat = (q: Asked, before: Asked[]) => before.some((b) => similarity(q.topic, b.topic) >= REPEAT_TOPIC || similarity(q.text, b.text) >= REPEAT_TEXT);

/** When each agent last had its turn to ask (also when it asked nothing or repeated itself): the turn goes round. */
const TURNS_KEY = "overleg.turns";

/** The asker of the day: the active agent whose turn was longest ago, then the one that asked least in 24 hours (never the CEO agent; it decides). */
async function nextAsker(now: Date): Promise<CouncilMember | null> {
  const cands = (await awakeMembers()).filter((m) => m.id !== "ceo");
  if (cands.length < 2) return null;
  const since = new Date(now.getTime() - 24 * 3600_000);
  const asked = await db.councilMessage.groupBy({ by: ["author"], where: { role: "question", createdAt: { gte: since } }, _count: { _all: true } });
  const n = (id: string) => asked.find((a) => a.author === id)?._count._all ?? 0;
  const turns = (await getSetting<Record<string, string>>(TURNS_KEY)) ?? {};
  const turn = (id: string) => Date.parse(turns[id] ?? "") || 0;
  return [...cands].sort((a, b) => turn(a.id) - turn(b.id) || n(a.id) - n(b.id) || a.id.localeCompare(b.id))[0] ?? null;
}

/**
 * The tick (every 20 minutes, day and night since 29 Dec): open questions and pitches one step each (most important and
 * longest waiting first), stale pitches sent on without the team, then one new question when there is room. Never more
 * than tickSteps model calls; stops at the daily cap.
 */
export async function runOverlegTick(o: { now?: Date; deps?: OverlegDeps; log?: TaskContext["log"]; taskId?: string } = {}) {
  const now = o.now ?? new Date();
  const deps = o.deps ?? realOverlegDeps;
  registerOverlegExecutor();
  const s = await loadOverlegSettings();
  const out = { steps: 0, done: [] as string[], stale: 0, asked: null as string | null, capped: null as string | null };
  // A pitch nobody finished in 24 hours still reaches Jarne (with the original plan): the team never blocks the lab.
  for (const t of await db.councilThread.findMany({ where: { kind: "pitch", stage: "review", createdAt: { lt: new Date(now.getTime() - PITCH_STALE_MS) } }, include: { messages: { take: 1, orderBy: { createdAt: "asc" } } } })) {
    await finishPitch(t, { plan: t.messages[0]?.text ?? "", changes: "", summary: t.topic, fromTeam: false }, now);
    out.stale++;
  }
  const settled = await settleOutcomes(now);
  // Every 6 hours one business puts its broken step to the team, also to agents of other businesses (29 Dec).
  let called: string | null = null;
  try {
    const call = deps.chains ? chainCall(await deps.chains(now), await awakeMembers(), now) : null;
    if (call && (await askColleagues({ ...call, importance: 4, dedupeKey: call.key, now }))) called = call.topic;
  } catch (err) { await o.log?.warn(`Overleg: de oproep van een bedrijf lukte niet (${(err as Error).message.slice(0, 160)})`, undefined, o.taskId); }
  const open = await db.councilThread.findMany({ where: { kind: { in: ["question", "pitch"] }, status: "open" }, orderBy: [{ importance: "desc" }, { updatedAt: "asc" }], take: 30, select: { id: true } });
  try {
    for (const t of open) {
      if (out.steps >= s.tickSteps) break;
      const r = await advanceThread(t.id, s, now, deps);
      if (r) { out.steps++; out.done.push(r); }
    }
    // Constant talk: one new question when there is room, within the day's number.
    const since = startOfDay(now, config.timezone);
    const askedToday = await db.councilMessage.count({ where: { role: "question", author: { not: "jarne" }, createdAt: { gte: since } } });
    if (out.steps < s.tickSteps && askedToday < s.questionsPerDay) {
      const asker = await nextAsker(now);
      if (asker && (await messagesLastHour(asker.id, now)) < s.perAgentHour) {
        await assertCap("een nieuwe vraag", s, now, deps);
        await updateSetting<Record<string, string>>(TURNS_KEY, (cur) => ({ ...(cur ?? {}), [asker.id]: now.toISOString() }));
        const others = (await awakeMembers()).filter((m) => m.id !== asker.id && m.id !== "ceo");
        const before = await askedBefore(asker.id, now);
        const own = await ownBrief(asker);
        const feed = await colleagueNotes(asker.id, now);
        const r = await deps.json({ agentId: OVERLEG_AGENT, purpose: "overleg_ask", model: config.models.cheap, effort: "low", schema: AskSchema, maxTokens: 500,
          system: `You are ${asker.name}. ${asker.about ?? ""}\nYou may ask any colleague one question that would help YOUR job measurably (their data, what worked for them, an opinion on your next test). Ask only when it is worth it.`,
          prompt: `${own.text}\n\n${feed || "No colleague notes yet."}\n\nColleagues:\n${others.map((m) => `- ${m.id}: ${m.name} (${m.businessId ?? "company-wide"}; ${clip(m.about ?? "", 140)})`).join("\n")}\n\n` +
            (before.length ? `You already asked in the last 14 days (never ask one of these again, also not in other words):\n${before.map((q) => `- ${q.topic}: ${clip(q.text, 160)}`).join("\n")}\n\n` : "") +
            "ask: false when nothing is worth asking. to: 1-3 colleague ids from the list. topic: short Dutch title. question: the question in Dutch, max 60 words." });
        out.steps++;
        const to = r.to.filter((id) => others.some((m) => m.id === id));
        if (r.ask && to.length && r.question.trim() && !isRepeat({ topic: r.topic, text: r.question }, before)) {
          const t = await askColleagues({ from: asker.id, to, topic: r.topic || r.question, text: r.question, now });
          out.asked = t?.id ?? null;
        }
      }
    }
  } catch (err) {
    if (!(err instanceof OverlegCapReached)) throw err;
    out.capped = err.message;
  }
  if (out.steps || out.stale || settled || called) await o.log?.info(`Overleg overdag: ${out.steps} stap(pen)${settled ? `, ${settled} test(s) afgerekend` : ""}${out.done.length ? ` (${out.done.join(", ")})` : ""}${called ? `, oproep aan het team: ${called}` : ""}${out.asked ? ", een nieuwe vraag" : ""}${out.stale ? `, ${out.stale} pitch(es) zonder team door` : ""}${out.capped ? `; ${out.capped}` : ""}`, out, o.taskId);
  return out;
}

// A generic finisher for any agent's big proposal: the revised plan becomes one approval for Jarne, with the thread link.
// The payload: { agentId, kind, title, details (the original text, sent as is when the team did not answer in 24 hours),
// facts (lines that must reach Jarne exactly, e.g. the budget), amountCents, currency, payload (the approval's payload) }.
// A hook per approval kind (onPitchApproval) ties the approval to the agent's own record (an experiment, a batch) and can
// say the proposal was already decided on the dashboard meanwhile: then nothing is sent.
export interface PitchApprovalHook {
  /** False when the proposal no longer waits (Jarne decided it on the dashboard while the team talked). */
  stillOpen?: (payload: Record<string, unknown>) => Promise<boolean>;
  /** Stores the approval id on the agent's own record (its daily step reads Jarne's tap from there). */
  attach?: (approvalId: string, payload: Record<string, unknown>) => Promise<void>;
}
const approvalHooks = new Map<string, PitchApprovalHook>();
export function onPitchApproval(kind: string, hook: PitchApprovalHook) { approvalHooks.set(kind, hook); }

export interface ApprovalPitchPayload {
  agentId?: string; kind?: string; title?: string; details?: string; facts?: string[]; amountCents?: number; currency?: string; payload?: Record<string, unknown>;
}

/** The approval's text: the revised plan with what the team changed, or the original when the team did not answer. */
export function approvalPitchDetails(p: ApprovalPitchPayload, revised: { plan: string; changes: string; summary: string; fromTeam: boolean }, link: string): string {
  const facts = (p.facts ?? []).map((f) => clip(f, 1000));
  const body = revised.fromTeam
    ? [clip(revised.summary, 200), revised.changes ? clip(`Na het team: ${revised.changes}`, 260) : "", revised.plan.trim() ? clip(`Plan: ${revised.plan.trim()}`, 520) : "", ...facts]
    : [clip(p.details?.trim() || revised.plan.trim() || revised.summary, 700), "Het team antwoordde niet binnen 24 uur: dit is het oorspronkelijke voorstel.", ...(p.details ? [] : facts)];
  return [...body.filter(Boolean), `Gesprek: ${link}`].join("\n");
}

registerPitchFinisher("approval", async (t, revised) => {
  const p = (t.payload ?? {}) as ApprovalPitchPayload;
  const kind = p.kind ?? OVERLEG_APPROVAL_KIND;
  const inner = { ...(p.payload ?? {}), threadId: t.id };
  const hook = approvalHooks.get(kind);
  if (hook?.stillOpen && !(await hook.stillOpen(inner))) return "Jarne besliste al op het dashboard; geen goedkeuring meer nodig";
  const a = await requestApproval({ agentId: p.agentId ?? OVERLEG_AGENT, kind, title: clip(p.title ?? t.topic, 120),
    details: approvalPitchDetails(p, revised, t.link),
    ...(p.amountCents ? { amountCents: p.amountCents, currency: p.currency ?? "EUR" } : {}), payload: inner });
  await db.councilThread.update({ where: { id: t.id }, data: { approvalId: a.id } });
  await hook?.attach?.(a.id, inner);
  return revised.fromTeam ? "Herzien plan als goedkeuring naar Jarne" : "Oorspronkelijk plan als goedkeuring naar Jarne (team niet op tijd)";
});

/** Whether big proposals go through the team first (Overleg setting pitchToTeam; Jarne, 16 Dec). */
export const pitchesToTeam = async () => (await loadOverlegSettings()).pitchToTeam;

/**
 * For the village (the dashboard's island): conversations with a message in the last `minutes`. Shape:
 * { generatedAt, minutes, conversations: [{ threadId, topic, kind, status, participants: agentId[], pendingFor: agentId[],
 *   speaker: agentId, lastMessage: { author, role, text (max 140), at }, messages }] }, newest first, at most 20.
 */
export async function liveConversations(now = new Date(), minutes = 30) {
  const m = Math.max(1, Math.min(24 * 60, Math.round(minutes)));
  const since = new Date(now.getTime() - m * 60_000);
  const recent = await db.councilMessage.findMany({ where: { createdAt: { gte: since, lte: now } }, orderBy: { createdAt: "desc" }, take: 200, select: { threadId: true } });
  const ids = [...new Set(recent.map((r) => r.threadId))].slice(0, 20);
  const threads = await db.councilThread.findMany({ where: { id: { in: ids } }, include: { messages: { orderBy: { createdAt: "desc" }, take: 1 }, _count: { select: { messages: true } } } });
  const byId = new Map(threads.map((t) => [t.id, t]));
  return {
    generatedAt: now.toISOString(), minutes: m,
    conversations: ids.map((id) => byId.get(id)).filter((t): t is NonNullable<typeof t> => !!t).map((t) => {
      const last = t.messages[0];
      return { threadId: t.id, topic: t.topic, kind: t.kind, status: t.status, participants: t.participants, pendingFor: t.pendingFor, speaker: last?.author ?? null,
        lastMessage: last ? { author: last.author, role: last.role, text: clip(last.text, 140), at: last.createdAt.toISOString() } : null, messages: t._count.messages };
    }),
  };
}

// ---------- the CEO's overview and the dashboard ----------

/** For the CEO's briefing: the decisions of the last day and every escalation still waiting on Jarne. */
export async function overlegOverview(now = new Date()) {
  const [decided, waiting] = await Promise.all([
    db.councilThread.findMany({ where: { status: "decided", decidedAt: { gte: new Date(now.getTime() - 24 * 3600_000), lte: now } }, orderBy: { decidedAt: "desc" }, take: 5 }),
    db.councilThread.findMany({ where: { status: "escalated" }, orderBy: [{ importance: "desc" }, { updatedAt: "desc" }], take: 10 }),
  ]);
  const line = (t: (typeof decided)[number]) => ({ id: t.id, topic: t.topic, summary: ((t.decision ?? {}) as unknown as Decision).summary ?? "", link: threadLink(t.id) });
  return { decisions: decided.map(line), escalations: waiting.map(line) };
}

export interface ThreadFilter { agent?: string; business?: string; status?: string; kind?: string; limit?: number }

export async function listThreads(f: ThreadFilter = {}) {
  const where: Record<string, unknown> = {};
  if (f.status) where.status = f.status;
  if (f.kind) where.kind = f.kind;
  if (f.business) where.businessIds = { has: f.business };
  if (f.agent) where.OR = [{ participants: { has: f.agent } }, { audience: { has: f.agent } }];
  const rows = await db.councilThread.findMany({ where, orderBy: [{ updatedAt: "desc" }], take: Math.max(1, Math.min(200, f.limit ?? 100)), include: { _count: { select: { messages: true } } } });
  return rows.map((t) => ({
    id: t.id, topic: t.topic, kind: t.kind, status: t.status, importance: t.importance, businessIds: t.businessIds,
    participants: t.participants.map((id) => ({ id, name: memberName(id) })), audience: t.audience.map((id) => ({ id, name: memberName(id) })),
    pendingFor: t.pendingFor.map((id) => ({ id, name: memberName(id) })), messages: t._count.messages, rounds: t.rounds, decision: t.decision as unknown as Decision | null, approvalId: t.approvalId, createdAt: t.createdAt, updatedAt: t.updatedAt,
  }));
}

export async function threadView(id: string) {
  const t = await db.councilThread.findUnique({ where: { id }, include: { messages: { orderBy: { createdAt: "asc" } } } });
  if (!t) return null;
  return {
    id: t.id, topic: t.topic, kind: t.kind, status: t.status, importance: t.importance, businessIds: t.businessIds, rounds: t.rounds,
    participants: t.participants.map((p) => ({ id: p, name: memberName(p) })), audience: t.audience.map((p) => ({ id: p, name: memberName(p) })),
    pendingFor: t.pendingFor.map((p) => ({ id: p, name: memberName(p) })), stage: t.stage,
    links: linksOf(t), decision: t.decision as unknown as Decision | null, approvalId: t.approvalId, createdAt: t.createdAt, decidedAt: t.decidedAt,
    messages: t.messages.map((m) => ({ id: m.id, author: m.author, authorName: memberName(m.author), role: m.role, text: m.text, cites: m.cites, round: m.round, at: m.createdAt })),
  };
}

export async function overlegSummary(now = new Date()) {
  const [settings, spent, waitingOnJarne, open, decided, shares] = await Promise.all([
    loadOverlegSettings(), overlegSpentToday(now),
    db.councilThread.count({ where: { status: "escalated" } }),
    db.councilThread.count({ where: { status: "open", kind: { not: "share" } } }),
    db.councilThread.count({ where: { status: "decided" } }),
    db.councilThread.count({ where: { kind: "share", createdAt: { gte: new Date(now.getTime() - 7 * 86_400_000) } } }),
  ]);
  return {
    settings, spentTodayCents: Math.round(spent * 100) / 100, waitingOnJarne, open, decided, sharesThisWeek: shares,
    members: councilMembers().map((m) => ({ id: m.id, name: m.name, businessId: m.businessId, roles: m.roles, hears: audienceOf(m.id).map((a) => ({ id: a, name: memberName(a) })) })),
  };
}
