// The Verbeteraar (Jarne, 17 Dec: "het agency brain moet constant zichzelf verbeteren; fouten die we zien niet aan mij
// vragen maar zelf oplossen; als ze niet weten wat mijn mening is, alles van vroeger teruglezen"). The DB side of the
// Verbeterlijst (pure parts in lib/selfImprove.ts):
//   improve_scan  05:43, 12:43 (improve_midday: no questions to Jarne) and 20:43 Prague: every finding from the stores that already hold them becomes an item (or refreshes
//                 it); items whose finding is gone close by themselves; "zelf" items the Brain can fix with machinery it
//                 has start right away (a failed job whose error passes by itself is re-run once, the live check re-run);
//                 code and text changes wait for Claude's work blocks (GET /api/self-improve, read first); items a rule
//                 reserves for Jarne go to him ONCE as an approval with "Jarne zei eerder: …". The evening run puts one
//                 line in the 21:05 digest. Scoreboard on the shared loop: found, fixed within 48 h, open > 7 days.
//   whatJarneSaid "Wat zei Jarne al?": his dated CLAUDE.md rules, the werklijst, his decisions on approvals, ideas and
//                 Overleg threads, lessons that cite him and the calendar, scored with BM25 (no paid API).
// It never spends, never posts, never touches a stopped business, a paused agent or a paused platform.
import { bingKey } from "../lib/bingWebmaster.js";
import { isActiveBusiness } from "../businesses.js";
import { db, getSetting } from "../db.js";
import { registerApprovalExecutor, requestApproval } from "../lib/approvals.js";
import { blockedReason } from "../lib/businessGate.js";
import type { HealthCheck } from "../lib/health.js";
import { type LoopAgent, type LoopDeps, advanceExperiments, dayKey, keepExperimenting, loopAgents, recordMetrics, registerLoopAgent, scoreboardOf, seedLoopLessons } from "../lib/learningLoop.js";
import { whatJarneSaid } from "../lib/jarneSaid.js";
import { labPause } from "../lib/ideaLab.js";
import { toDigest } from "../lib/notify.js";
import { type DoneRun, type TaskLike, incidentsOf } from "../lib/opsLearning.js";
import {
  type CheckInput, type CrashInput, type Finding, IMPROVER_KPIS, type Item, type ItemStatus, ITEM_STATUSES, type JarneDoc, type Precedent, checkFindings, crashFindings, cut,
  calibrationFindings, digestLine, experimentFindings, failureFindings, ideaLabFindings, improverMetrics, kpiFindings, liveFindings, parseClaudeRules, parseWerklijst, planAutoStart,
  manualLeverFindings, precedentLine, outcomeFindings, proposalFindings, rankItems, reconcile, searchPrecedents, seoFindings, topicFindings,
  checkFailureFindings, crashPipelineFindings, plotflightMailFindings, cutOffJsonFindings, fromLiveAgents, quietChannelFindings, traderIdleFindings, uploadWarningFindings, vanishedUploadFindings,
} from "../lib/selfImprove.js";
import { enqueueOnce } from "../lib/tasks.js";
import { SITES, type Audit, loadProposals } from "./siteMarketing.js";
import type { AgentDefinition, TaskContext } from "./types.js";

export const IMPROVER = "self-improve";
export const IMPROVE_APPROVAL_KIND = "self_improve_jarne";
const DAY = 86_400_000;
const ASKED = "aan Jarne gevraagd (één keer)";

export const IMPROVER_LOOP: LoopAgent = registerLoopAgent({
  id: IMPROVER, businessId: null, name: "Verbeteraar (Verbeterlijst)",
  about: "the self-improver of a small AI-run company (the Brain). Every night and evening it turns every finding the Brain makes about itself " +
    "(SEO issues, failed jobs, approved-but-unexecuted proposals, broken numbers, falling KPIs, weak conversion) into a ranked work item by expected revenue, " +
    "starts what it can fix with existing jobs, leaves code changes to the work blocks and asks the owner only what the rules reserve for him, with his earlier words.",
  kpis: IMPROVER_KPIS, roles: ["ops"],
  lenses: [
    "Continuous improvement loops in small software companies 2026: which metrics (time to fix, backlog age) predict revenue growth, with sources",
    "Prioritising technical SEO fixes by revenue impact: studies with numbers (h1, structured data, server-rendered content, internal links)",
    "Self-healing job queues: which failures are safe to retry automatically and which need a code change, with sources",
  ],
  hardLessons: [
    { key: "hard-improve-rules", kind: "hard", polarity: "avoid", pattern: null, why: "CLAUDE.md, Improve yourself (Jarne, 17 Dec), Autonomy (12 Dec) en Autonomy widened (22 Dec).",
      rule: "Zelf nooit geld uitgeven boven de limiet, iets stoppen of een gestopt bedrijf, gepauzeerde agent of gepauzeerd platform aanraken (dat blijft bij Jarne); het herstarten van taken nooit voor een taak die post, mailt, uploadt of per poging geld kost." },
    { key: "hard-improve-ask-once", kind: "hard", polarity: "prefer", pattern: null, why: "Jarne, 12 Dec: veel minder berichten; 17 Dec: eerst opzoeken wat hij al zei.",
      rule: "Een punt voor Jarne gaat één keer naar hem, met wat hij eerder zei; zelf op te lossen punten nooit naar Telegram, alleen één regel in het avondoverzicht." },
  ],
});

// ---------- gathering ----------

export interface GatherDeps {
  checks?: (now: Date) => Promise<HealthCheck[]>;
  crash?: () => Promise<Pick<CrashInput, "gateOk" | "reasons"> | null>;
}

async function agentDefs() {
  return (await import("./index.js")).agents;
}

/** Every finding the Brain already holds, without a single paid call. Findings of a stopped or parked business are left out. */
export async function gatherFindings(now = new Date(), deps: GatherDeps = {}): Promise<{ findings: Finding[]; errors: string[] }> {
  const errors: string[] = [];
  const safe = async <T>(label: string, fn: () => Promise<T>, fallback: T): Promise<T> => {
    try { return await fn(); } catch (err) { errors.push(`${label}: ${(err as Error).message}`.slice(0, 200)); return fallback; }
  };
  const defs = await agentDefs();
  const sites = SITES.filter((s) => s.active && isActiveBusiness(s.businessId));

  const seo = await safe("seo", async () => seoFindings(await Promise.all(sites.map(async (s) => {
    const audit = await db.learnDoc.findFirst({ where: { agentId: s.agentId, kind: "seo" }, orderBy: { version: "desc" } });
    const body = (audit?.body ?? null) as Audit | null;
    const props = await loadProposals(s.agentId);
    const queued = props.filter((p) => p.status === "approved" && !p.doneAt).length;
    const jarneApproved = props.filter((p) => ["approved", "done", "kept"].includes(p.status) && p.approvedBy && !p.approvedBy.startsWith("autonomie")).map((p) => ({ kind: p.kind, at: p.approvedAt }));
    return { agentId: s.agentId, businessId: s.businessId, name: s.name, kind: s.site.kind as "website" | "store-listing", url: s.site.url, summary: body?.summary ?? null, auditAt: body?.at ?? null, queued, jarneApproved };
  }))), []);

  const proposals = await safe("voorstellen", async () => proposalFindings((await Promise.all(sites.map(async (s) => (await loadProposals(s.agentId)).map((p) => ({
    id: p.id, agentId: p.agentId, businessId: p.businessId, business: s.name, kind: p.kind, page: p.page, proposed: p.proposed, status: p.status, autonomy: p.autonomy,
    approvedAt: p.approvedAt, approvedBy: p.approvedBy, createdAt: p.createdAt, doneAt: p.doneAt,
  }))))).flat(), now, { bingKey: Boolean(bingKey()) }), []);

  const experiments = await safe("tests", async () => {
    const rows = await db.learnExperiment.findMany({ where: { status: "approved", paid: true } });
    const loops = new Map(loopAgents().map((a) => [a.id, a]));
    return experimentFindings(rows.map((e) => ({ id: e.id, agentId: e.agentId, businessId: loops.get(e.agentId)?.businessId ?? null, title: e.title, status: e.status, paid: e.paid, budgetCents: e.budgetCents, approvedAt: e.approvedAt })), now);
  }, []);

  const levers = await safe("hefbomen", async () => {
    const { LEVERS, isLever } = await import("../lib/experiments.js");
    const rows = await db.learnExperiment.findMany({ where: { status: "running", execution: "manual", appliedAt: null, autonomous: true } });
    const loops = new Map(loopAgents().map((a) => [a.id, a]));
    return manualLeverFindings(rows.map((e) => ({ id: e.id, agentId: e.agentId, agentName: loops.get(e.agentId)?.name ?? e.agentId, businessId: loops.get(e.agentId)?.businessId ?? null,
      title: e.title, lever: e.lever, leverLabel: e.lever && isLever(e.lever) ? LEVERS[e.lever].label : null, how: e.lever && isLever(e.lever) ? LEVERS[e.lever].how : null,
      variants: (e.variants as string[] | null) ?? [], metric: e.metric, conditions: (e.conditions as string[] | null) ?? [], startedAt: e.startedAt })), now);
  }, []);

  const failures = await safe("taken", async () => {
    const since = new Date(now.getTime() - 14 * DAY);
    const tasks = await db.task.findMany({ where: { createdAt: { gte: since } }, select: { agentId: true, type: true, status: true, attempts: true, error: true, createdAt: true, updatedAt: true, finishedAt: true } });
    const done: DoneRun[] = tasks.filter((t) => t.status === "done").map((t) => ({ agentId: t.agentId, type: t.type, createdAt: t.createdAt, finishedAt: t.finishedAt }));
    const clean = tasks.filter((t) => t.status === "done" && t.attempts <= 1).map((t) => ({ key: `${t.agentId}:${t.type}`, at: t.createdAt }));
    const agentRows = await db.agent.findMany({ select: { id: true, enabled: true } });
    const enabled = new Map(agentRows.map((a) => [a.id, a.enabled]));
    const agents = Object.fromEntries([...defs.values()].map((a) => [a.id, { businessId: a.businessId, name: a.name, learningOnly: a.learningOnly, active: isActiveBusiness(a.businessId) && enabled.get(a.id) !== false }]));
    return failureFindings({ incidents: incidentsOf(tasks as TaskLike[], done), clean, agents }, now);
  }, []);

  const checks = await safe("controles", async () => checkFindings((await (deps.checks ?? (async (n: Date) => (await import("../lib/health.js")).runHealthChecks(n)))(now)).map((c): CheckInput => ({ id: c.id, name: c.label, status: c.status, detail: c.detail }))), []);
  const live = await safe("brein-controle", async () => liveFindings(await getSetting<{ at: string; mismatches: string[] }>("live.check"), now), []);

  const kpis = await safe("kpi", async () => {
    const out = [];
    for (const a of loopAgents().filter((x) => x.id !== IMPROVER && (!x.businessId || isActiveBusiness(x.businessId)))) {
      for (const k of await scoreboardOf(a, now)) out.push({ agentId: a.id, agentName: a.name, businessId: a.businessId, key: k.key, label: k.label, better: k.better, last7: k.last7, prev7: k.prev7, changePct: k.changePct, good: k.good });
    }
    return kpiFindings(out);
  }, []);

  // The idea lab stands still (Jarne, 25 Dec): its empty days and its critic's calibration are no work items meanwhile.
  const labPaused = labPause(await getSetting<Record<string, unknown>>("ideas.lab")).paused;
  const ideas = await safe("ideeënlab", async () => {
    if (labPaused) return [];
    const rows = await db.ideaCandidate.findMany({ where: { day: { gt: dayKey(new Date(now.getTime() - 7 * DAY)) } }, select: { day: true, gates: true } });
    const by = new Map<string, { day: string; candidates: number; passed: number }>();
    for (const r of rows) {
      const d = by.get(r.day) ?? { day: r.day, candidates: 0, passed: 0 };
      d.candidates++;
      if (!Array.isArray(r.gates) || r.gates.length === 0) d.passed++;
      by.set(r.day, d);
    }
    return ideaLabFindings([...by.values()]);
  }, []);
  const calibration = await safe("ijking", async () => {
    if (labPaused) return [];
    const c = await getSetting<{ at: string; current: { ok: boolean; misses: string[]; positives: { passed: number; of: number }; negatives: { failed: number; of: number } } }>("ideas.calibration");
    return calibrationFindings(c ? { at: c.at, ...c.current } : null);
  }, []);

  const crash = await safe("crash", async () => {
    if (!isActiveBusiness("crash-explainer")) return [];
    const gate = deps.crash ? await deps.crash() : await (async () => { const { sendGate } = await import("../lib/crashSending.js"); const g = await sendGate(); return { gateOk: g.ok, reasons: g.reasons }; })();
    if (!gate) return [];
    const since = new Date(now.getTime() - 14 * DAY);
    const [sent14, replies, orders14] = await Promise.all([
      db.crashEmail.count({ where: { sentAt: { gte: since } } }), db.crashLead.count({ where: { status: "replied" } }), db.crashOrder.count({ where: { createdAt: { gte: since } } }),
    ]);
    return crashFindings({ ...gate, paused: [], globalPause: null, sent14, replies, orders14 });
  }, []);

  // 22 Dec (audit): what the list missed: quiet channels, repeated check failures, upload warnings, cut-off JSON, an idle
  // paper trader and Crash Explainer's lead stock and held drafts.
  const ops = await safe("plaatsen", () => opsFindings(now), []);

  // 29 Dec: a topic that works on YouTube without a cost page, or the other way round.
  const topics = await safe("onderwerpen", async () => topicFindings(await (await import("../moneyChain.js")).readTopics(now)), []);

  // 30 Dec: what the agents agreed on in the Overleg becomes work, so it is carried out and only then measured.
  const talks = await safe("overleg", async () => outcomeFindings(await (await import("../lib/overleg.js")).openOutcomes(now), now), []);

  // 31 Dec: what the Onderzoeker found becomes work too.
  const studied = await safe("onderzoek", async () => (await import("../lib/researcher.js")).researchFindings((await (await import("./researcher.js")).researchView(now)).items), []);

  // 31 Dec: what stops a stranger from paying (the Drempelzoeker).
  const barriers = await safe("drempels", async () => { const s = await (await import("./barrier.js")).barrierState(); return (await import("../lib/barrier.js")).barrierFindings(s.items, s.pages); }, []);

  // 31 Dec: the holes in the Brain itself (looked for afresh at every read, lib/gaps.ts).
  const gaps = await safe("gaten", async () => (await import("../lib/gaps.js")).gapFindings(await (await import("./gaps.js")).readGaps(now)), []);

  const findings = [...barriers, ...gaps, ...topics, ...talks, ...studied, ...seo, ...proposals, ...experiments, ...levers, ...failures, ...checks, ...live, ...kpis, ...ideas, ...calibration, ...crash, ...ops].filter((f) => !f.businessId || isActiveBusiness(f.businessId));
  return { findings, errors };
}

/** The finders added after the 22 Dec audit, each from data the Brain already holds (no paid call). */
async function opsFindings(now: Date): Promise<Finding[]> {
  const out: Finding[] = [];
  const week = new Date(now.getTime() - 7 * DAY);
  const { AUTONOMY_ROWS, autonomy, isAuto, normBusiness } = await import("../lib/autonomy.js");
  const { platformPauses } = await import("../lib/socialVideo.js");
  const { videoLibrary, APPROVED_KEY } = await import("../lib/videoPosts.js");
  const { autopostLog } = await import("../lib/autopost.js");
  const auto = await autonomy();
  const pauses = await platformPauses();
  const lib = await videoLibrary();
  const approved = (await getSetting<{ business: string; postedAt?: Record<string, string> }[]>(APPROVED_KEY)) ?? [];
  const clips = (await getSetting<{ platform?: string; liveAt?: string }[]>("clipping.posted")) ?? [];
  const latest = (xs: (string | undefined | null)[]) => xs.filter(Boolean).sort().pop() ?? null;
  const channels = [];
  for (const r of AUTONOMY_ROWS) {
    for (const platform of r.platforms) {
      const lastPostAt = platform === "youtube"
        ? latest(lib.filter((v) => normBusiness(v.business) === r.business && v.postedUrl).map((v) => v.postedAt))
        : r.business === "clipping"
          ? latest(clips.filter((c) => c.platform === platform).map((c) => c.liveAt))
          : latest(approved.filter((a) => normBusiness(a.business) === r.business).map((a) => a.postedAt?.[platform]));
      channels.push({ business: r.business, label: r.label, platform, auto: await isAuto(r.business, platform, auto), paused: Boolean(pauses[`${r.business}:${platform}`] || (r.business === "routify" && pauses[`roadgem:${platform}`])), lastPostAt });
    }
  }
  out.push(...quietChannelFindings(channels, now));
  const yt = (await getSetting<{ channels: { business: string; list?: { id: string }[]; fetchError?: string }[] }>("youtube.stats"))?.channels ?? [];
  out.push(...vanishedUploadFindings(lib.map((v) => ({ ...v, business: normBusiness(v.business) })), yt.filter((c) => !c.fetchError).map((c) => ({ business: normBusiness(c.business), ids: (c.list ?? []).map((v) => v.id) })), now));
  out.push(...checkFailureFindings((await autopostLog()).map((e) => ({ title: e.title, reasons: e.reasons, at: e.at, outcome: e.outcome })), now));
  // 22 Dec: nothing from a paused agent or a stopped/parked business (copy-trade's "AI-uitleg lukte niet", its idle trader).
  const defs = await agentDefs();
  const enabled = new Map((await db.agent.findMany({ select: { id: true, enabled: true } })).map((a) => [a.id, a.enabled]));
  const agentState = Object.fromEntries([...defs.values()].map((a) => [a.id, { businessId: a.businessId ?? null, enabled: enabled.get(a.id) !== false }]));
  for (const [id, on] of enabled) if (!agentState[id]) agentState[id] = { businessId: null, enabled: on };
  const live = <T extends { agentId: string }>(rows: T[]) => fromLiveAgents(rows, agentState, isActiveBusiness);
  const logs = await db.log.findMany({ where: { createdAt: { gte: week }, message: { contains: "lukte niet" } }, select: { agentId: true, message: true, createdAt: true }, take: 500 });
  out.push(...uploadWarningFindings(live(logs).map((l) => ({ message: l.message, at: l.createdAt.toISOString() })), now));
  const failed = await db.task.findMany({ where: { createdAt: { gte: week }, status: { in: ["failed", "escalated"] }, error: { not: null } }, select: { agentId: true, type: true, error: true, createdAt: true }, take: 500 });
  out.push(...cutOffJsonFindings(live(failed).map((t) => ({ agentId: t.agentId, type: t.type, error: t.error, at: t.createdAt.toISOString() })), now));
  if (live([{ agentId: "learner" }]).length && await db.paperTrade.count()) {
    const last = await db.paperTrade.findFirst({ orderBy: { openedAt: "desc" }, select: { openedAt: true } });
    out.push(...traderIdleFindings({ lastEntryAt: last?.openedAt.toISOString() ?? null, openPositions: await db.paperTrade.count({ where: { closedAt: null } }) }, now));
  }
  if (isActiveBusiness("crash-explainer")) {
    const { budgetToday, sendGate } = await import("../lib/crashSending.js");
    const gate = await sendGate();
    const budget = gate.ok ? await budgetToday(now, { pfOpen: false }) : { total: 0 };
    const [approvedWaiting, newLeads, heldDrafts] = await Promise.all([
      db.crashEmail.count({ where: { status: "approved", sentAt: null } }),
      db.crashLead.count({ where: { status: { in: ["new", "pf_new"] } } }),
      db.crashEmail.count({ where: { status: { in: ["draft", "pf_draft"] } } }),
    ]);
    out.push(...crashPipelineFindings({ dailyBudget: budget.total, approvedWaiting, newLeads, heldDrafts }));
  }
  if (isActiveBusiness("plotflight")) {
    const { loadOutreach, sendingStock } = await import("../lib/plotSending.js");
    out.push(...plotflightMailFindings({ enabled: (await loadOutreach()).enabled, ...await sendingStock(now) }));
  }
  return out;
}

// ---------- the store ----------

type Row = Awaited<ReturnType<typeof db.improveItem.findMany>>[number];
const toItem = (r: Row): Item & { approvalId: string | null; autoStartedAt: Date | null; updatedAt: Date } => ({
  ...r, source: r.source as Item["source"], autonomy: r.autonomy as Item["autonomy"], impact: r.impact as Item["impact"], effort: (Math.min(3, Math.max(1, r.effort)) as 1 | 2 | 3),
  status: r.status as ItemStatus, data: (r.data ?? {}) as Record<string, unknown>, precedent: (r.precedent ?? []) as unknown as Precedent[],
});

export interface ScanResult { found: number; created: number; reopened: number; closed: number; started: string[]; askedJarne: number; workblock: number; errors: string[] }

/** One scan: gather, reconcile, auto-start, ask Jarne once, scoreboard. Safe to re-run. */
export async function runSelfImprove(o: { now?: Date; deps?: GatherDeps; loopDeps?: LoopDeps; log?: TaskContext["log"]; taskId?: string; digest?: boolean; askJarne?: boolean } = {}): Promise<ScanResult> {
  const now = o.now ?? new Date();
  await seedLoopLessons(IMPROVER_LOOP);
  const { findings, errors } = await gatherFindings(now, o.deps);
  const existing = await db.improveItem.findMany();
  const r = reconcile(existing.map((e) => ({ key: e.key, status: e.status as ItemStatus, doneAt: e.doneAt, closedBy: e.closedBy })), findings, now);
  for (const u of r.upserts) {
    const f = u.finding;
    const data = { key: f.key, source: f.source, businessId: f.businessId, title: f.title.slice(0, 300), problem: f.problem.slice(0, 600), fix: f.fix.slice(0, 800), autonomy: f.autonomy, rule: f.rule.slice(0, 400),
      impact: f.impact, impactWhy: f.impactWhy.slice(0, 300), effort: f.effort, link: f.link ?? null, data: (f.data ?? {}) as object, lastSeen: now };
    if (u.isNew) await db.improveItem.create({ data: { ...data, status: "open", firstSeen: now } });
    else await db.improveItem.update({ where: { key: f.key }, data: { ...data, ...(u.reopened ? { status: "open", statusNote: "kwam terug bij de controle", doneAt: null, closedBy: null, autoStartedAt: null } : {}) } });
  }
  if (r.closed.length) await db.improveItem.updateMany({ where: { key: { in: r.closed } }, data: { status: "done", closedBy: "auto", doneAt: now, statusNote: "opgelost: niet meer gevonden bij de controle" } });

  // Jarne's answers on the items he got: approved -> doing (a work block or he himself does it), rejected -> dropped.
  // Only while the question is still out: a reopened item keeps his earlier answer as history, it is not re-applied.
  for (const it of await db.improveItem.findMany({ where: { approvalId: { not: null }, status: "open", statusNote: ASKED } })) {
    const a = await db.approval.findUnique({ where: { id: it.approvalId! }, select: { status: true } });
    if (a?.status === "rejected") await db.improveItem.update({ where: { id: it.id }, data: { status: "dropped", closedBy: "jarne", statusNote: "Jarne wees af" } });
    else if (a && ["approved", "executed"].includes(a.status)) await db.improveItem.update({ where: { id: it.id }, data: { status: "doing", statusNote: "Jarne keurde goed; volgend werkblok voert uit" } });
  }

  // Auto-start (Jarne, 17 Dec): what can start now, starts now.
  const defs = await agentDefs();
  const agentRows = new Map((await db.agent.findMany({ select: { id: true, enabled: true } })).map((a) => [a.id, a.enabled]));
  const waiting = new Set((await db.task.findMany({ where: { status: { in: ["pending", "running"] } }, select: { agentId: true, type: true } })).map((t) => `${t.agentId}:${t.type}`));
  const out: ScanResult = { found: findings.length, created: r.upserts.filter((u) => u.isNew).length, reopened: r.upserts.filter((u) => u.reopened).length, closed: r.closed.length, started: [], askedJarne: 0, workblock: 0, errors };
  const open = rankItems((await db.improveItem.findMany({ where: { status: "open" } })).map(toItem));
  for (const it of open) {
    const plan = planAutoStart(it, {
      askedJarne: Boolean(it.approvalId), autoStarted: Boolean(it.autoStartedAt),
      blocked: (agentId, type) => {
        const def = defs.get(agentId);
        if (!def || !def.handlers[type]) return "onbekende taak";
        return blockedReason(def, agentId, type) ?? (agentRows.get(agentId) === false ? "agent staat uit (gepauzeerd)" : null);
      },
      maxAttempts: (agentId, type) => defs.get(agentId)?.maxAttempts?.[type],
      running: (agentId, type) => waiting.has(`${agentId}:${type}`),
    });
    if (plan.kind === "rerun") {
      await enqueueOnce(plan.agentId, plan.type, {}, { maxAttempts: defs.get(plan.agentId)?.maxAttempts?.[plan.type] });
      waiting.add(`${plan.agentId}:${plan.type}`);
      await db.improveItem.update({ where: { id: it.id }, data: { status: "doing", autoStartedAt: now, statusNote: `vanzelf opnieuw gestart: ${plan.agentId}:${plan.type} (fout ging vanzelf over); sluit na twee goede runs` } });
      out.started.push(`${plan.agentId}:${plan.type}`);
      await o.log?.info(`Verbeterlijst: ${plan.agentId}:${plan.type} vanzelf opnieuw gestart voor "${it.title}"`, { itemId: it.id }, o.taskId);
    } else if (plan.kind === "jarne" && o.askJarne !== false) {
      const precedent = (await whatJarneSaid(`${it.title} ${it.problem} ${it.fix}`, { now, k: 3 })).filter((p) => p.score >= 4);
      const details = [`Wat: ${it.problem}`, `Voorstel: ${it.fix}`, `Waarom bij jou: ${it.rule}`, `Omzet: ${it.impact} (${it.impactWhy})`,
        ...(precedent.length ? precedent.map((p) => precedentLine(p)) : ["Niets gevonden dat je hier al over zei."])].join("\n");
      const a = await requestApproval({ agentId: IMPROVER, kind: IMPROVE_APPROVAL_KIND, title: `Verbeterlijst: ${cut(it.title, 90)}`, details, payload: { itemId: it.id, key: it.key, precedent } });
      await db.improveItem.update({ where: { id: it.id }, data: { approvalId: a.id, precedent: precedent as unknown as object, statusNote: ASKED } });
      out.askedJarne++;
    } else if (plan.kind === "workblock") {
      out.workblock++;
      if (it.statusNote !== `werkblok: ${plan.why}`) await db.improveItem.update({ where: { id: it.id }, data: { statusNote: `werkblok: ${plan.why}` } });
    }
  }

  const all = (await db.improveItem.findMany()).map(toItem);
  await recordMetrics(IMPROVER, improverMetrics(all, now), { now, source: "verbeterlijst" });
  // Experiment without asking (Jarne, 22 Dec): the improver too keeps one test running on its own scoreboard.
  await advanceExperiments(IMPROVER, now);
  await keepExperimenting(IMPROVER_LOOP, { now, deps: o.loopDeps, log: o.log, taskId: o.taskId,
    context: `Open items: ${all.filter((i) => i.status === "open").length} (${all.filter((i) => i.status === "open" && i.autonomy === "zelf").length} zelf). Top: ${rankItems(all.filter((i) => i.status === "open")).slice(0, 5).map((i) => i.title).join("; ")}` });
  const line = await eveningLine(now);
  if (o.digest) await toDigest("systeem", line, { kind: "self_improve", key: `self-improve-${dayKey(now)}`, now });
  await o.log?.info(`Verbeterlijst: ${out.found} bevindingen, ${out.created} nieuw, ${out.closed} vanzelf opgelost, ${out.started.length} vanzelf gestart, ${out.askedJarne} aan Jarne, ${out.workblock} voor de werkblokken${errors.length ? `; problemen: ${errors.join("; ")}` : ""}`, out, o.taskId);
  return out;
}

/** "Brain verbeterde zichzelf: N opgelost, M nieuw" over the last 24 hours. */
export async function eveningLine(now = new Date()): Promise<string> {
  const since = new Date(now.getTime() - DAY);
  const [solved, created, started, open] = await Promise.all([
    db.improveItem.count({ where: { status: "done", doneAt: { gte: since } } }), db.improveItem.count({ where: { firstSeen: { gte: since } } }),
    db.improveItem.count({ where: { autoStartedAt: { gte: since } } }), db.improveItem.findMany({ where: { status: { in: ["open", "doing"] } } }),
  ]);
  const ranked = rankItems(open.map(toItem));
  return digestLine({ solved, created, started, open: open.length, openZelf: open.filter((i) => i.autonomy === "zelf").length, top: ranked[0]?.title ?? null });
}

/** Claude's work blocks (or Jarne) move an item; done/dropped need a note. */
export async function setItemStatus(id: string, status: string, note: string, by = "claude", now = new Date()) {
  if (!ITEM_STATUSES.includes(status as ItemStatus)) throw new Error(`status moet een van ${ITEM_STATUSES.join(", ")} zijn`);
  const text = String(note ?? "").trim().slice(0, 400);
  if ((status === "done" || status === "dropped") && !text) throw new Error("Een notitie is verplicht (wat er gedaan is, of waarom niet)");
  const it = await db.improveItem.findUnique({ where: { id } });
  if (!it) throw new Error("Werkpunt niet gevonden");
  // Done or dropped also reaches the test behind the item: until 30 Dec such a test stayed "not carried out" and lapsed.
  if (status === "done" || status === "dropped") {
    const ref = it.key.slice(it.key.indexOf(":") + 1);
    if (it.key.startsWith("overleg:")) await (await import("../lib/overleg.js")).carryOutOutcome(ref, status === "done", text, now);
    if (it.key.startsWith("research:")) await (await import("./researcher.js")).closeResearch(ref, status === "done", text, now);
    if (it.key.startsWith("barrier:")) await (await import("./barrier.js")).closeBarrier(ref, status === "done", text, now);
    if (it.key.startsWith("lever:")) {
      const loop = await import("../lib/learningLoop.js"), e = await db.learnExperiment.findUnique({ where: { id: ref }, select: { status: true } });
      if (e?.status === "running") await (status === "done" ? loop.markApplied(ref, text, now) : loop.closeUnapplied(ref, text, now));
    }
  }
  return db.improveItem.update({ where: { id }, data: { status, statusNote: text || it.statusNote, closedBy: status === "done" || status === "dropped" ? by.slice(0, 20) : null, doneAt: status === "done" ? now : null } });
}

/** The page and the work blocks: open items ranked, recently closed, counts, scoreboard, precedent per item. */
export async function selfImproveView(now = new Date()) {
  const week = new Date(now.getTime() - 7 * DAY);
  const rows = (await db.improveItem.findMany()).map(toItem);
  const open = rankItems(rows.filter((i) => i.status === "open" || i.status === "doing"));
  const closed = rows.filter((i) => (i.status === "done" || i.status === "dropped") && i.updatedAt >= week).sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime()).slice(0, 30);
  // Precedent for Jarne's items is stored when he is asked; for the rest it is looked up here (the work block decides).
  const withPrecedent = await Promise.all(open.map(async (i, n) => ({
    ...i, rank: n + 1,
    precedent: i.precedent?.length ? i.precedent : n < 25 ? await whatJarneSaid(`${i.title} ${i.fix}`, { now, k: 2 }).catch(() => []) : [],
  })));
  return {
    howTo: "Werkblokken: lees deze lijst eerst. 'zelf'-punten oplossen zonder Jarne te vragen (binnen CLAUDE.md), daarna POST /api/self-improve/:id/status { status: 'done', note }. 'jarne'-punten kreeg hij al één keer; zegt zijn eerdere mening (precedent) genoeg, voer die uit en citeer ze.",
    counts: {
      open: open.length, openZelf: open.filter((i) => i.autonomy === "zelf").length, openJarne: open.filter((i) => i.autonomy === "jarne").length, doing: open.filter((i) => i.status === "doing").length,
      doneThisWeek: rows.filter((i) => i.status === "done" && i.doneAt && i.doneAt >= week).length, newThisWeek: rows.filter((i) => i.firstSeen >= week).length,
    },
    open: withPrecedent,
    closed,
    scoreboard: await scoreboardOf(IMPROVER_LOOP, now),
    lastScan: (await db.task.findFirst({ where: { agentId: IMPROVER, type: { in: ["improve_scan", "improve_midday", "improve_evening"] }, status: "done" }, orderBy: { finishedAt: "desc" }, select: { finishedAt: true } }))?.finishedAt ?? null,
  };
}

// ---------- Jarne's tap ----------

let executorOn = false;
export function registerImproveExecutor() {
  if (executorOn) return;
  executorOn = true;
  registerApprovalExecutor(IMPROVE_APPROVAL_KIND, async (payload) => {
    const id = String(payload.itemId ?? "");
    const n = await db.improveItem.updateMany({ where: { id, status: "open", statusNote: ASKED }, data: { status: "doing", statusNote: "Jarne keurde goed; volgend werkblok voert uit" } });
    return n.count ? "Op de Verbeterlijst gezet; een werkblok voert het uit." : "Stond al niet meer open.";
  });
}
registerImproveExecutor();

// ---------- the agent ----------

export const selfImproveAgent: AgentDefinition = {
  id: IMPROVER,
  name: "Verbeteraar",
  phase: 5,
  businessId: null,
  description:
    "Maakt van elke fout of zwakke plek die de Brain vindt (SEO-problemen, mislukte taken, goedgekeurde maar niet uitgevoerde voorstellen, kapotte cijfers, dalende KPI's, mails zonder antwoord) " +
    "een werkpunt op de Verbeterlijst, gerangschikt op verwachte omzet. Wat met bestaande taken kan, start hij meteen zelf; codewerk gaat naar de werkblokken; alleen wat de regels voor Jarne bewaren gaat één keer naar hem, " +
    "met wat hij er eerder over zei. Geeft niets uit, post niets.",
  dependsOn: ["database"],
  handlers: {
    improve_scan: (_p, ctx) => runSelfImprove({ log: ctx.log, taskId: ctx.taskId }),
    // Fresh numbers (Jarne, 21 Dec): the midday pass refreshes the list only; Jarne's questions wait for 20:43.
    improve_midday: (_p, ctx) => runSelfImprove({ log: ctx.log, taskId: ctx.taskId, askJarne: false }),
    improve_evening: (_p, ctx) => runSelfImprove({ log: ctx.log, taskId: ctx.taskId, digest: true }),
  },
  taskInfo: {
    improve_scan: "Elke ochtend om 05:43: alle bevindingen verzamelen, opgeloste punten sluiten, wat kan meteen vanzelf starten, punten voor Jarne één keer vragen (met wat hij eerder zei)",
    improve_midday: "Elke dag om 12:43: de lijst bijwerken (bevindingen, vanzelf opgelost, vanzelf gestart), zonder vragen aan Jarne en zonder regel in het overzicht",
    improve_evening: "Elke avond om 20:43: hetzelfde opnieuw, plus één regel in het avondoverzicht (opgelost, nieuw, vanzelf gestart)",
  },
  chatTasks: ["improve_scan"],
  maxAttempts: { improve_scan: 2, improve_midday: 2, improve_evening: 2 },
  learningOnly: true,
};

