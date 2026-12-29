// Praat met de CEO (Jarne, 22 Dec; pure rules in lib/ceoTalk.ts): threads, the streamed answer with its fresh compact
// context, the plan that one tap hands out to the agents ("Verdeel"), the reports back in the thread, corrections offered
// as CLAUDE.md rules, and Claude reading along (its own messages, its inbox, its own plan items). Nothing here spends
// money or posts: a plan item only starts an allowed chatTask, proposes a loop experiment under the normal rules, asks
// the Overleg, adds a calendar decision point or becomes work for Claude; reserved items stay advice.
import type Anthropic from "@anthropic-ai/sdk";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { agents } from "./agents/index.js";
import { config } from "./config.js";
import { buildDashboard } from "./dashboard.js";
import { db, getSetting, updateSetting } from "./db.js";
import { apiSpendTodayCents } from "./lib/budget.js";
import { blockedReason } from "./lib/businessGate.js";
import { addEntry, recentChanges, type CalendarEntry } from "./lib/calendar.js";
import { askText, isClaudeConfigured, streamText } from "./lib/claude.js";
import {
  type AdsFacts, type CeoContext, type ClassifyCtx, type PlanItem, ceoSystemPrompt, classifyPlanItem, effortFor, formatContext, looksLikeCorrection,
  PLAN_MARK, pickModel, planHistory, reportLine, roamgemLines, splitReply, titleFrom, toModelMessages, transcript, visibleText,
} from "./lib/ceoTalk.js";
import { dayKey, loopAgent, loopAgents, proposeExperiment } from "./lib/learningLoop.js";
import { agentLogger } from "./lib/logger.js";
import { toEurCents } from "./lib/money.js";
import { openQuestion } from "./lib/overleg.js";
import { cut, parseWerklijst } from "./lib/selfImprove.js";
import { businessesIn } from "./lib/brein.js";
import { breinText } from "./lib/breinData.js";
import { enqueue } from "./lib/tasks.js";
import { rankTodos } from "./dashboard/js/todoPriority.js";

const CEO = "ceo";
const log = agentLogger(CEO);
export const AUTHORS = ["jarne", "ceo", "claude", "system"] as const;

export class CeoTalkError extends Error {}
/** Asked again while the previous answer in the same thread is still being written. */
export class CeoBusyError extends CeoTalkError {}

export interface CeoDeps {
  stream: typeof streamText;
  summarize: (prompt: string) => Promise<string>;
  context: (threadId: string, question: string, now: Date) => Promise<CeoContext>;
  spentCents: () => Promise<number>;
  now: () => Date;
}
export const realDeps: CeoDeps = {
  stream: streamText,
  summarize: (prompt) => askText({ agentId: CEO, purpose: "ceo_talk_summary", model: config.models.mid, effort: "low", maxTokens: 4000,
    system: "Vat een gesprek tussen Jarne en zijn CEO-agent samen in het Nederlands, hoogstens 12 korte regels: besluiten, cijfers met hun bron, open vragen, afspraken en wie wat doet. Niets verzinnen.", prompt }),
  context: (threadId, question, now) => gatherContext(threadId, question, now),
  spentCents: () => apiSpendTodayCents(),
  now: () => new Date(),
};

// ---------- threads ----------

export async function listThreads() {
  const rows = await db.ceoThread.findMany({ orderBy: { lastMessageAt: "desc" }, take: 60,
    include: { _count: { select: { messages: true } }, tasks: { select: { status: true } } } });
  return rows.map((t) => ({ id: t.id, title: t.title, lastMessageAt: t.lastMessageAt, createdAt: t.createdAt, messages: t._count.messages,
    openTasks: t.tasks.filter((x) => x.status === "voorstel" || x.status === "bezig").length }));
}

export async function createThread(title?: string) {
  return db.ceoThread.create({ data: { title: cut(title?.trim() || "Nieuw gesprek", 80) } });
}

export async function renameThread(id: string, title: string) {
  const t = cut(title, 80);
  if (t.length < 1) throw new CeoTalkError("Geef een titel");
  return db.ceoThread.update({ where: { id }, data: { title: t } });
}

export async function deleteThread(id: string) {
  await db.ceoThread.delete({ where: { id } });
}

export async function threadView(id: string) {
  await followUp(id);
  const t = await db.ceoThread.findUnique({ where: { id }, include: { messages: { orderBy: { createdAt: "asc" } }, tasks: { orderBy: { createdAt: "asc" } } } });
  if (!t) return null;
  const rules = await db.ceoRule.findMany({ where: { threadId: id }, orderBy: { createdAt: "asc" } });
  // `answering`: the CEO is still writing an answer here (the page keeps looking after a lost connection or a reload).
  return { ...t, rules, answering: answering.has(id) };
}

/** Threads whose answer is being written right now (one Brain process; a restart clears it, as it ends the answer). */
const answering = new Set<string>();
export const isAnswering = (threadId: string) => answering.has(threadId);

// ---------- context ----------

const contextCache = new Map<string, { at: number; ctx: CeoContext }>();
const CONTEXT_TTL = 3 * 60_000;
const WERKLIJST = path.resolve("docs/werklijst.md");

function classifyCtx(today: string): ClassifyCtx {
  const startable = new Set<string>();
  for (const a of agents.values()) for (const t of a.chatTasks) if (!blockedReason(a, a.id, t)) startable.add(`${a.id}:${t}`);
  const loopKpis = new Map(loopAgents().map((l) => [l.id, l.kpis.map((k) => k.key)]));
  return { startable, agents: new Set([...agents.keys(), ...loopKpis.keys()]), loopKpis, today };
}

type BaseContext = Omit<CeoContext, "rules" | "earlier" | "openPlan">;
let building: Promise<BaseContext> | null = null;

/** The numbers part, cached 3 minutes; one build at a time (a warm-up and a question share it). */
async function baseContext(now: Date): Promise<BaseContext> {
  const cached = contextCache.get("base");
  if (cached && now.getTime() - cached.at < CONTEXT_TTL) return cached.ctx;
  building ??= buildBase(now).finally(() => { building = null; });
  return building;
}

/**
 * Builds the numbers part ahead when Jarne opens the page (23 Dec, "het blijft haperen": the first word waited on the
 * whole dashboard being built). Fire-and-forget; a failure only means the question builds it itself.
 */
export function warmContext(now = new Date()) {
  const cached = contextCache.get("base");
  if (cached && now.getTime() - cached.at < CONTEXT_TTL - 30_000) return;
  void baseContext(now).catch(() => {});
}

async function buildBase(now: Date): Promise<BaseContext> {
  const d = await buildDashboard();
  const today = dayKey(now);
  const [improve, experiments, lessons, werk, calendar, overleg] = await Promise.all([
    db.improveItem.findMany({ where: { status: { in: ["open", "doing"] } }, orderBy: [{ impact: "asc" }, { lastSeen: "desc" }], take: 30 }),
    db.learnExperiment.findMany({ where: { status: "running" }, orderBy: { startedAt: "desc" }, take: 10 }),
    db.learnLesson.findMany({ where: { status: "kept", kind: { not: "hard" } }, orderBy: { updatedAt: "desc" }, take: 8 }),
    readFile(WERKLIJST, "utf8").catch(() => ""),
    getSetting<CalendarEntry[]>("calendar.entries"),
    db.councilThread.findMany({ where: { decidedAt: { not: null } }, orderBy: { decidedAt: "desc" }, take: 6, select: { topic: true, decision: true, decidedAt: true } }),
  ]);
  const rank = { high: 0, medium: 1, low: 2 } as Record<string, number>;
  const roamgem = d.routify.items.filter((i) => i.owner === "jarne" && i.status !== "done" && !i.stopped).map((i) => ({ title: i.title, priority: i.priority, impact: i.impact, business: "RoamGem" }));
  const todos = rankTodos([...roamgem, ...d.jarneTodo.filter((g) => !g.stopped).flatMap((g) => g.items.map((i) => ({ title: i.title, priority: i.priority, impact: i.impact, business: g.name })))]);
  const loopName = (id: string) => loopAgent(id)?.name ?? agents.get(id)?.name ?? id;
  const base: BaseContext = {
    now: now.toLocaleString("nl-BE", { timeZone: config.timezone, dateStyle: "full", timeStyle: "short" }),
    businesses: d.businesses.filter((b) => b.status === "active").map((b) => ({
      name: b.name, state: b.live?.label ?? b.stage, detail: b.live?.detail ?? b.statusLine ?? "", revenueMonthCents: b.revenueMonth, costsMonthCents: Math.round(b.costsMonth),
      salesMonth: b.salesMonth, openProblems: b.openProblems, facts: (b.live?.facts ?? []).slice(0, 3),
    })),
    money: { revenueMonthCents: d.money.revenueMonth, costsMonthCents: Math.round(d.money.costsMonth), profitMonthCents: Math.round(d.money.netMonth) },
    waitingOnJarne: d.approvals.length,
    firstEuro: await (await import("./moneyChain.js")).moneyChain(now).then((m) => [m.headline, ...m.chains.map((c) => `${c.line}${c.leakLine ? `. ${c.leakLine}` : ""}`)]).catch(() => []),
    // RoamGem's paid test and real visitors per channel (23 Dec: the CEO did not know the Meta test ran).
    roamgem: roamgemLines(d.routify.stats, d.routify.ads as unknown as AdsFacts, d.routify.ads.setup?.status ?? null, now, config.timezone),
    health: {
      headline: d.overall.headline,
      problems: d.problems.slice(0, 4).map((p) => `${p.agentName} ${p.type} (${p.state === "needs-you" ? "wacht op Jarne" : `poging ${p.attempts}/${p.maxAttempts}`}): ${p.error ?? ""}`),
      approvals: d.approvals.slice(0, 5).map((a) => a.title),
    },
    todos: todos.slice(0, 8).map((t) => ({ title: t.title, priority: String(t.priority ?? "later"), business: t.business })),
    improve: improve.sort((a, b) => (rank[a.impact] ?? 3) - (rank[b.impact] ?? 3)).slice(0, 8).map((i) => ({ title: i.title, impact: i.impact, autonomy: i.autonomy })),
    experiments: experiments.map((e) => ({ agent: loopName(e.agentId), title: e.title, metric: e.metric, until: e.measureAfter ? dayKey(e.measureAfter) : null })),
    lessons: lessons.map((l) => ({ agent: loopName(l.agentId), rule: l.rule })),
    werklijst: parseWerklijst(werk, now).filter((w) => w.ref === "open").slice(0, 5).map((w) => w.quote),
    // 24 Dec (Jarne: agents must know what changed every day): the last week of done entries, newest first.
    changes: recentChanges(calendar ?? [], today).done.map((e) => ({ date: e.date, business: e.business, text: e.text })),
    calendar: (calendar ?? []).filter((e) => e.kind === "planned" && e.date >= today).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 8).map((e) => ({ date: e.date, business: e.business, text: e.text })),
    overleg: overleg.map((o) => ({ date: o.decidedAt ? dayKey(o.decidedAt) : "", topic: o.topic, summary: String((o.decision as { summary?: string } | null)?.summary ?? "") })),
    agents: [...agents.values()].filter((a) => !a.businessId || !blockedReason(a, a.id, a.chatTasks[0] ?? "x")).map((a) => ({
      id: a.id, name: a.name, jobs: a.chatTasks.filter((t) => !blockedReason(a, a.id, t)), loopKpis: loopAgent(a.id)?.kpis.map((k) => k.key) ?? [],
    })).concat(loopAgents().filter((l) => !agents.has(l.id)).slice(0, 25).map((l) => ({ id: l.id, name: l.name, jobs: [], loopKpis: l.kpis.map((k) => k.key) }))),
  };
  contextCache.set("base", { at: now.getTime(), ctx: { ...base, rules: "", earlier: [], openPlan: [] } });
  return base;
}

/** Everything the CEO needs, fresh and compact (the numbers part is cached 3 minutes, for a fast first word). */
export async function gatherContext(threadId: string, question: string, now: Date): Promise<CeoContext> {
  const base = await baseContext(now);
  const [rules, earlier, openPlan] = await Promise.all([
    breinText({ agentId: CEO, businessId: businessesIn(question)[0] ?? null, question, now, maxChars: 3800 }),
    db.ceoThread.findMany({ where: { id: { not: threadId } }, orderBy: { lastMessageAt: "desc" }, take: 4,
      include: { messages: { where: { author: "ceo" }, orderBy: { createdAt: "desc" }, take: 1 } } }),
    db.ceoTask.findMany({ where: { status: { in: ["voorstel", "bezig"] } }, orderBy: { createdAt: "desc" }, take: 10 }),
  ]);
  return {
    ...base,
    rules: rules.text,
    earlier: earlier.map((t) => ({ title: t.title, summary: t.summary ?? t.messages[0]?.text ?? "" })).filter((e) => e.summary),
    openPlan: openPlan.map((p) => ({ owner: p.owner, title: p.title, status: p.status })),
  };
}

// ---------- talking ----------

/** Folds older turns into the summary once a thread grows long (one cheap call). */
async function foldHistory(threadId: string, deps: CeoDeps) {
  const t = await db.ceoThread.findUnique({ where: { id: threadId }, include: { messages: { orderBy: { createdAt: "asc" } } } });
  if (!t) throw new CeoTalkError("Gesprek niet gevonden");
  const { fold, recent } = planHistory(t.messages, t.summarizedCount);
  if (!fold.length) return { summary: t.summary, recent };
  try {
    const summary = await deps.summarize(`${t.summary ? `Eerdere samenvatting:\n${t.summary}\n\n` : ""}Nieuw stuk gesprek:\n${transcript(fold)}`);
    await db.ceoThread.update({ where: { id: threadId }, data: { summary: cut(summary, 3000), summarizedCount: t.summarizedCount + fold.length } });
    return { summary, recent };
  } catch {
    // The summary is a saving, not a must: without it the CEO just sees the last turns.
    return { summary: t.summary, recent };
  }
}

export interface StreamEvents {
  onStart?: (m: { id: string; author: string; text: string; createdAt: Date }) => void;
  onDelta?: (text: string) => void;
  /** "plan": the visible answer is complete and the hidden plan block is being written (it can take seconds). */
  onPhase?: (phase: "plan") => void;
}

/** A retry after a lost answer: Jarne's question is already the last message, unanswered and recent (not stored twice). */
export const RETRY_WINDOW_MS = 15 * 60_000;

/** Jarne's message and the CEO's streamed answer. Returns the stored answer with its plan items and rule proposal. */
export async function talk(threadId: string, text: string, ev: StreamEvents = {}, deps: CeoDeps = realDeps) {
  const question = text.trim().slice(0, 6000);
  if (!question) throw new CeoTalkError("Typ of spreek eerst iets in");
  const thread = await db.ceoThread.findUnique({ where: { id: threadId }, include: { _count: { select: { messages: true } } } });
  if (!thread) throw new CeoTalkError("Gesprek niet gevonden");
  if (deps === realDeps && !isClaudeConfigured()) throw new CeoTalkError("De CEO heeft de Claude-sleutel nodig (ANTHROPIC_API_KEY op de server)");
  // One answer at a time per thread (a double tap, or "Opnieuw" while the first answer is still being written).
  if (answering.has(threadId)) throw new CeoBusyError("De CEO is nog met je vorige vraag bezig; het antwoord verschijnt zo");
  answering.add(threadId);
  try {
    return await answer(thread, question, ev, deps);
  } finally {
    answering.delete(threadId);
  }
}

async function answer(thread: { id: string; title: string; _count: { messages: number } }, question: string, ev: StreamEvents, deps: CeoDeps) {
  const threadId = thread.id;
  const now = deps.now();
  const last = await db.ceoMessage.findFirst({ where: { threadId }, orderBy: { createdAt: "desc" } });
  const retry = last?.author === "jarne" && last.text.trim() === question && now.getTime() - last.createdAt.getTime() < RETRY_WINDOW_MS;
  const userMsg = retry ? last : await db.ceoMessage.create({ data: { threadId, author: "jarne", text: question } });
  await db.ceoThread.update({ where: { id: threadId }, data: { lastMessageAt: now, ...(thread._count.messages === 0 && thread.title === "Nieuw gesprek" ? { title: titleFrom(question) } : {}) } });
  ev.onStart?.(userMsg);

  const choice = pickModel({ spentCents: await deps.spentCents(), capCents: config.budget.dailyApiCapCents, top: config.claude.model, mid: config.models.mid });
  if (!choice) {
    const msg = await db.ceoMessage.create({ data: { threadId, author: "system", text: "Het dagbudget voor Claude is bijna op (boven 90%): de CEO antwoordt morgen weer. Het budget blijft voor het werk van de agents." } });
    return { message: msg, tasks: [], rule: null };
  }
  const [{ summary, recent }, ctx] = await Promise.all([foldHistory(threadId, deps), deps.context(threadId, question, now)]);
  const today = dayKey(now);
  const system = ceoSystemPrompt(formatContext(ctx), { correctionHint: looksLikeCorrection(question), today });
  const messages: Anthropic.MessageParam[] = toModelMessages(summary, recent);

  let raw = "";
  let shown = 0;
  let planning = false;
  let result: Awaited<ReturnType<typeof streamText>>;
  try {
    result = await deps.stream({ agentId: CEO, purpose: "ceo_talk", system, messages, model: choice.model, effort: effortFor(question), maxTokens: 8000,
      onText: (delta) => {
        raw += delta;
        const vis = visibleText(raw);
        if (vis.length > shown) { ev.onDelta?.(vis.slice(shown)); shown = vis.length; }
        if (!planning && raw.includes(PLAN_MARK)) { planning = true; ev.onPhase?.("plan"); }
      } });
  } catch (err) {
    const msg = await db.ceoMessage.create({ data: { threadId, author: "system", text: `De CEO kon niet antwoorden: ${(err as Error).message}` } });
    return { message: msg, tasks: [], rule: null };
  }
  const { answer, extra } = splitReply(result.text || raw);
  const costCents = toEurCents(result.costUsdCents, "USD");
  const message = await db.ceoMessage.create({ data: { threadId, author: "ceo", text: answer || "(geen antwoord)", sources: extra.sources, model: result.model, costCents } });
  const cctx = classifyCtx(today);
  const items: PlanItem[] = extra.plan.map((p) => classifyPlanItem(p, cctx));
  const tasks = [];
  // One by one, so the plan keeps the CEO's order.
  for (const p of items) tasks.push(await db.ceoTask.create({ data: { threadId, messageId: message.id, owner: p.owner, kind: p.kind, title: cut(p.title, 200), what: cut(p.what, 1200), due: p.due, metric: p.metric, task: p.task, status: p.status, note: p.note } }));
  const rule = extra.regel ? await db.ceoRule.create({ data: { threadId, messageId: message.id, rule: cut(extra.regel.rule, 800), quote: cut(extra.regel.quote || question, 600), section: extra.regel.section ?? null } }) : null;
  await db.ceoThread.update({ where: { id: threadId }, data: { lastMessageAt: new Date() } });
  await log.info(`Praat met de CEO: antwoord (${choice.tier}, €${(costCents / 100).toFixed(3)}), ${tasks.length} planpunt(en)`, { threadId });
  return { message, tasks, rule };
}

/** Claude (reading along) or a system note writes in the thread: stored only, no model call. */
export async function postMessage(threadId: string, author: string, text: string) {
  if (!(AUTHORS as readonly string[]).includes(author) || author === "ceo") throw new CeoTalkError("Onbekende afzender");
  const body = text.trim().slice(0, 6000);
  if (!body) throw new CeoTalkError("Leeg bericht");
  const t = await db.ceoThread.findUnique({ where: { id: threadId } });
  if (!t) throw new CeoTalkError("Gesprek niet gevonden");
  const m = await db.ceoMessage.create({ data: { threadId, author, text: body } });
  await db.ceoThread.update({ where: { id: threadId }, data: { lastMessageAt: m.createdAt } });
  return m;
}

// ---------- the plan: hand out, follow up, report back ----------

/** Hands out one plan item ("Doe het"). Safe to tap twice: only a "voorstel" moves. */
export async function dispatchTask(id: string, now = new Date()) {
  const t = await db.ceoTask.findUnique({ where: { id } });
  if (!t) throw new CeoTalkError("Planpunt niet gevonden");
  if (t.status !== "voorstel") return t;
  // The rules may have changed since the answer (a business parked): classify again before anything runs.
  const again = classifyPlanItem({ owner: t.owner, kind: t.kind, title: t.title, what: t.what, due: t.due, metric: t.metric, task: t.task }, classifyCtx(dayKey(now)));
  if (again.status === "advies") return db.ceoTask.update({ where: { id }, data: { status: "advies", kind: "advies", note: again.note } });
  const set = (data: { status: string; ref?: string | null; note?: string | null; kind?: string; owner?: string }) => db.ceoTask.update({ where: { id }, data });
  const forClaude = (note: string) => set({ status: "bezig", owner: "claude", kind: "werklijst", note });
  try {
    if (again.kind === "taak") {
      const a = agents.get(again.owner);
      const q = await enqueue(again.owner, again.task!, { instructions: cut(`${t.title}. ${t.what}`, 500) }, { maxAttempts: a?.maxAttempts?.[again.task!] });
      await log.info(`Praat met de CEO: ${again.owner}:${again.task} gestart`, { ceoTask: id, taskId: q.id });
      return set({ status: "bezig", ref: q.id, note: `${again.owner}:${again.task} gestart` });
    }
    if (again.kind === "experiment") {
      const la = loopAgent(again.owner)!;
      const exp = await proposeExperiment(la, { title: t.title, hypothesis: t.what || t.title, action: t.what || t.title, metric: again.metric!,
        durationDays: again.due ? Math.min(42, Math.max(3, Math.round((Date.parse(`${again.due}T12:00:00Z`) - now.getTime()) / 86_400_000))) : 14 }, now);
      return set({ status: "bezig", ref: exp.id, note: exp.status === "running" ? "test loopt" : "test voorgesteld (wacht op de regels van de leerlus)" });
    }
    if (again.kind === "overleg") {
      try {
        const th = await openQuestion({ topic: `${t.title}${t.what ? `: ${t.what}` : ""}`, agentIds: [again.owner], now });
        return set({ status: "bezig", ref: th.id, note: "vraag in het Overleg" });
      } catch (err) {
        return forClaude(`Overleg kon niet (${(err as Error).message}): Claude neemt het op`);
      }
    }
    if (again.kind === "kalender") {
      const entry = { date: again.due!, business: again.owner === "claude" ? "brain" : (agents.get(again.owner)?.businessId ?? "brain"), text: cut(`Beslismoment (CEO-gesprek): ${t.title}${t.metric ? `; meet ${t.metric}` : ""}`, 300), kind: "planned" as const };
      const list = await updateSetting<CalendarEntry[]>("calendar.entries", (cur) => addEntry(cur ?? [], entry));
      return set({ status: "klaar", ref: list[list.length - 1]?.id ?? null, note: `in de kalender op ${again.due}` });
    }
    return forClaude(again.note ?? "voor Claude's werkblok");
  } catch (err) {
    return set({ status: "mislukt", note: cut((err as Error).message, 300) });
  }
}

/** "Verdeel": every open proposal of one answer at once. */
export async function dispatchMessage(messageId: string, now = new Date()) {
  const list = await db.ceoTask.findMany({ where: { messageId, status: "voorstel" }, orderBy: { createdAt: "asc" } });
  const out = [];
  for (const t of list) out.push(await dispatchTask(t.id, now));
  return out;
}

const STATUSES = new Set(["voorstel", "bezig", "klaar", "mislukt", "geschrapt"]);
/** Claude marks its own item done (or Jarne drops one); the CEO reports it in the thread. */
export async function setTaskStatus(id: string, status: string, note?: string) {
  if (!STATUSES.has(status)) throw new CeoTalkError("Onbekende status");
  const t = await db.ceoTask.findUnique({ where: { id } });
  if (!t) throw new CeoTalkError("Planpunt niet gevonden");
  const u = await db.ceoTask.update({ where: { id }, data: { status, note: note ? cut(note, 400) : t.note } });
  if (status === "klaar" || status === "mislukt") await report(u);
  return u;
}

async function report(t: { id: string; threadId: string; owner: string; title: string; status: string; note: string | null }) {
  await db.ceoMessage.create({ data: { threadId: t.threadId, author: "system", text: reportLine(t) } });
  await db.ceoTask.update({ where: { id: t.id }, data: { reportedAt: new Date() } });
  await db.ceoThread.update({ where: { id: t.threadId }, data: { lastMessageAt: new Date() } });
}

/** Checks what the handed-out items became (jobs, tests, Overleg questions) and reports finished or failed ones once. */
export async function followUp(threadId?: string) {
  const open = await db.ceoTask.findMany({ where: { status: "bezig", ref: { not: null }, kind: { in: ["taak", "experiment", "overleg"] }, ...(threadId ? { threadId } : {}) } });
  for (const t of open) {
    let status: string | null = null, note: string | null = null;
    if (t.kind === "taak") {
      const job = await db.task.findUnique({ where: { id: t.ref! } });
      if (job?.status === "done") { status = "klaar"; note = t.note; }
      else if (job && ["failed", "escalated"].includes(job.status)) { status = "mislukt"; note = cut(job.error ?? "taak mislukt", 200); }
    } else if (t.kind === "experiment") {
      const e = await db.learnExperiment.findUnique({ where: { id: t.ref! } });
      if (e && ["measured", "kept", "dropped"].includes(e.status)) { status = "klaar"; note = `test ${e.status === "kept" ? "behouden" : e.status === "dropped" ? "losgelaten" : "gemeten"}${e.liftPct != null ? `, ${e.liftPct.toFixed(0)}%` : ""}`; }
      else if (e?.status === "rejected") { status = "mislukt"; note = "test afgewezen"; }
    } else if (t.kind === "overleg") {
      const th = await db.councilThread.findUnique({ where: { id: t.ref! }, select: { status: true, decision: true } });
      if (th && th.status !== "open") { status = "klaar"; note = String((th.decision as { summary?: string } | null)?.summary ?? "het Overleg besliste"); }
    }
    if (status) await report(await db.ceoTask.update({ where: { id: t.id }, data: { status, note } }));
  }
}

// ---------- rules and Claude's inbox ----------

export async function setRuleStatus(id: string, status: string, note?: string) {
  if (!["voorstel", "bevestigd", "toegevoegd", "geschrapt"].includes(status)) throw new CeoTalkError("Onbekende status");
  return db.ceoRule.update({ where: { id }, data: { status, ...(note ? { note: cut(note, 400) } : {}) } });
}
export const listRules = (status?: string) => db.ceoRule.findMany({ where: status ? { status } : {}, orderBy: { createdAt: "desc" }, take: 100 });

/** For Claude's work blocks: what Jarne and the CEO said since a time, Claude's own plan items and confirmed rules. */
export async function inbox(since: Date) {
  await followUp();
  const [messages, claudeTasks, rules] = await Promise.all([
    db.ceoMessage.findMany({ where: { createdAt: { gt: since }, author: { in: ["jarne", "ceo"] } }, orderBy: { createdAt: "asc" }, take: 200, include: { thread: { select: { title: true } } } }),
    db.ceoTask.findMany({ where: { owner: "claude", status: { in: ["bezig", "voorstel", "mislukt"] } }, orderBy: { createdAt: "asc" } }),
    db.ceoRule.findMany({ where: { status: "bevestigd" }, orderBy: { createdAt: "asc" } }),
  ]);
  const plans = await db.ceoTask.findMany({ where: { createdAt: { gt: since } }, orderBy: { createdAt: "asc" } });
  return {
    since: since.toISOString(),
    messages: messages.map((m) => ({ id: m.id, threadId: m.threadId, thread: m.thread.title, author: m.author, at: m.createdAt, text: cut(m.text, 1500) })),
    plans: plans.map((p) => ({ id: p.id, threadId: p.threadId, owner: p.owner, kind: p.kind, title: p.title, status: p.status, due: p.due })),
    claudeTasks: claudeTasks.map((p) => ({ id: p.id, threadId: p.threadId, title: p.title, what: p.what, due: p.due, metric: p.metric, status: p.status, note: p.note })),
    rulesToAdd: rules.map((r) => ({ id: r.id, rule: r.rule, quote: r.quote, section: r.section, date: dayKey(r.createdAt) })),
  };
}

/** For Vandaag: the latest thread and what is still open. */
export async function ceoSummary() {
  const [last, open, rules] = await Promise.all([
    db.ceoThread.findFirst({ orderBy: { lastMessageAt: "desc" }, select: { id: true, title: true, lastMessageAt: true } }),
    db.ceoTask.count({ where: { status: { in: ["voorstel", "bezig"] } } }),
    db.ceoRule.count({ where: { status: "voorstel" } }),
  ]);
  return { last, openTasks: open, ruleProposals: rules };
}
