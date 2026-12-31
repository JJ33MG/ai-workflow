import { CURRENT_KNOWLEDGE } from "./lib/knowledge.js";
import { STATS_KEY, type EtsyStats } from "./lib/etsyStats.js";
import { approvalMedia, listingIdsOf } from "./lib/approvalMedia.js";
import { agents as registry } from "./agents/index.js";
import { RETIRED_AGENTS } from "./agents/retired.js";
import { BUSINESSES, businessById, isActiveBusiness, statusLine } from "./businesses.js";
import { MONTHLY_GOAL_CENTS } from "./agents/ceo.js";
import { config } from "./config.js";
import { db, getSetting } from "./db.js";
import type { RoutifyStats } from "./integrations/routify.js";
import { apiSpendTodayCents } from "./lib/budget.js";
import { runHealthChecks, type CheckStatus, type HealthCheck } from "./lib/health.js";
import { deriveLive, loadLiveInputs, retireChecks, type LiveStatus } from "./lib/liveStatus.js";
import { activeCampaigns, getStrategy } from "./lib/marketing.js";
import { startOfDay, startOfMonth, toEurCents } from "./lib/money.js";
import { allGuides, diagnose } from "./lib/troubleshoot.js";
import { jarneTodoGroups } from "./lib/jarneTodo.js";
import { todoLive } from "./lib/todoLive.js";
import { adsFullView } from "./agents/roamgemAdsView.js";
import { approvalBusiness, knowledgeBusiness } from "./lib/today.js";
import { buildBrain, planWithStatus } from "./brain.js";
import { plannerWatchView } from "./agents/plannerWatch.js";
import { LAUNCH_KEY, launchView, type LaunchStatus } from "./routifyLaunch.js";
import { SCHEDULE, nextRunOf, schedulerState } from "./scheduler.js";

export type AgentHealth = "ok" | "running" | "waiting" | "paused" | "retrying" | "stale" | "blocked" | "failing";

const SEVERITY: Record<AgentHealth, CheckStatus> = {
  ok: "ok",
  running: "ok",
  waiting: "off",
  paused: "off",
  retrying: "warn",
  stale: "warn",
  blocked: "error",
  failing: "error",
};

const DAY = 24 * 3600 * 1000;
const dayKey = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: config.timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

export async function buildDashboard(now = new Date()) {
  const since24h = new Date(now.getTime() - DAY);
  const today = startOfDay(now, config.timezone);
  const month = startOfMonth(now, config.timezone);
  // Integrations that only serve a stopped or parked business show as "niet nodig" (Brain always current, 15 Dec).
  const checks: (HealthCheck & { retired?: string })[] = retireChecks(await runHealthChecks(now), BUSINESSES);
  const checkById = new Map(checks.map((c) => [c.id, c]));

  // ---- Money ----
  const [salesToday, salesMonth, costsToday, costsMonth] = await Promise.all([
    db.sale.findMany({ where: { occurredAt: { gte: today, lte: now } } }),
    db.sale.findMany({ where: { occurredAt: { gte: month, lte: now } } }),
    db.cost.findMany({ where: { occurredAt: { gte: today, lte: now } } }),
    db.cost.findMany({ where: { occurredAt: { gte: month, lte: now } } }),
  ]);
  const sum = (rows: { amountCents: number; currency: string }[]) =>
    rows.reduce((s, r) => s + toEurCents(r.amountCents, r.currency), 0);
  const money = {
    revenueToday: sum(salesToday),
    revenueMonth: sum(salesMonth),
    costsToday: sum(costsToday),
    costsMonth: sum(costsMonth),
    netMonth: sum(salesMonth) - sum(costsMonth),
    goalMonth: MONTHLY_GOAL_CENTS,
    apiSpentToday: await apiSpendTodayCents(now),
    apiCapToday: config.budget.dailyApiCapCents,
  };

  // ---- Agents ----
  const rows = (await db.agent.findMany({ orderBy: [{ phase: "asc" }, { id: "asc" }] })).filter((r) => !RETIRED_AGENTS.has(r.id));
  const agents = await Promise.all(
    rows.map(async (row) => {
      const def = registry.get(row.id);
      const [done24h, failed24h, open, escalated, lastFailed] = await Promise.all([
        db.task.count({ where: { agentId: row.id, status: "done", finishedAt: { gte: since24h } } }),
        db.task.count({
          where: { agentId: row.id, status: { in: ["failed", "escalated"] }, updatedAt: { gte: since24h } },
        }),
        db.task.count({ where: { agentId: row.id, status: { in: ["pending", "running"] } } }),
        db.task.findFirst({ where: { agentId: row.id, status: "escalated" }, orderBy: { updatedAt: "desc" } }),
        db.task.findFirst({
          where: { agentId: row.id, error: { not: null }, status: { in: ["failed", "pending"] } },
          orderBy: { updatedAt: "desc" },
        }),
      ]);
      const costRows = costsMonth.filter((c) => c.agentId === row.id);

      const tasks = await Promise.all(
        Object.entries(def?.taskInfo ?? {}).map(async ([type, description]) => {
          const sched = SCHEDULE.find((s) => s.agentId === row.id && s.type === type);
          const lastDone = await db.task.findFirst({
            where: { agentId: row.id, type, status: "done" },
            orderBy: { finishedAt: "desc" },
            select: { finishedAt: true },
          });
          const lastSuccessAt = lastDone?.finishedAt ?? null;
          const upFor = schedulerState.startedAt ? now.getTime() - schedulerState.startedAt.getTime() : 0;
          const staleMs = sched ? sched.staleAfterMin * 60_000 : Infinity;
          const stale =
            Boolean(sched) &&
            row.enabled &&
            (lastSuccessAt ? now.getTime() - lastSuccessAt.getTime() > staleMs : upFor > staleMs);
          return {
            type,
            description,
            schedule: sched?.label ?? "Op verzoek",
            nextRunAt: sched ? nextRunOf(row.id, type) : null,
            lastSuccessAt,
            stale,
          };
        }),
      );

      const blockedBy = (def?.dependsOn ?? [])
        .map((id) => checkById.get(id))
        .filter((c): c is HealthCheck => c?.status === "error");

      let health: AgentHealth;
      let reason: string;
      let error: string | null = null;
      const stoppedBiz = def?.businessId && !isActiveBusiness(def.businessId) ? businessById(def.businessId)! : null;
      if (stoppedBiz) [health, reason] = ["paused", `${stoppedBiz.name}: ${statusLine(stoppedBiz)}`];
      else if (!row.enabled) [health, reason] = ["paused", "Gepauzeerd: geplande taken worden overgeslagen"];
      else if (escalated) {
        [health, reason] = ["failing", `${escalated.type} is ${escalated.attempts}× mislukt en gestopt`];
        error = escalated.error;
      }
      else if (blockedBy.length) [health, reason] = ["blocked", `Heeft ${blockedBy.map((c) => c.label).join(", ")} nodig: ${blockedBy[0].detail}`];
      else if (lastFailed) {
        [health, reason] = ["retrying", `${lastFailed.type} mislukt; wordt automatisch opnieuw geprobeerd`];
        error = lastFailed.error;
      }
      else if (row.status === "running") [health, reason] = ["running", "Is nu met een taak bezig"];
      else if (tasks.some((t) => t.stale)) [health, reason] = ["stale", `${tasks.filter((t) => t.stale).map((t) => t.type).join(", ")} is niet op tijd gelukt`];
      else if (!row.lastRunAt) [health, reason] = ["waiting", "Heeft nog niet gedraaid; wacht op de eerste geplande taak"];
      else [health, reason] = ["ok", "Werkt normaal"];

      return {
        id: row.id,
        name: row.name,
        phase: row.phase,
        businessId: def?.businessId ?? null,
        business: businessById(def?.businessId)?.name ?? "Hele bedrijf",
        description: def?.description ?? "",
        enabled: row.enabled,
        health,
        severity: SEVERITY[health],
        reason,
        lastRunAt: row.lastRunAt,
        error,
        guide: error ? diagnose(error) : null,
        dependsOn: (def?.dependsOn ?? []).map((id) => ({
          id,
          label: checkById.get(id)?.label ?? id,
          status: checkById.get(id)?.status ?? "off",
        })),
        stats: { done24h, failed24h, open, costMonth: sum(costRows) },
        tasks,
      };
    }),
  );

  // ---- Problems: everything that failed and isn't resolved ----
  const problemTasks = await db.task.findMany({
    where: {
      OR: [{ status: { in: ["failed", "escalated"] } }, { status: "pending", error: { not: null } }],
    },
    orderBy: { updatedAt: "desc" },
    take: 50,
  });
  const nameOf = (id: string) => registry.get(id)?.name ?? id;
  const problems = problemTasks.map((t) => ({
    taskId: t.id,
    agentId: t.agentId,
    agentName: nameOf(t.agentId),
    type: t.type,
    state: t.status === "escalated" ? "needs-you" : "retrying",
    attempts: t.attempts,
    maxAttempts: t.maxAttempts,
    error: t.error,
    payload: t.payload,
    firstSeenAt: t.createdAt,
    updatedAt: t.updatedAt,
    nextRetryAt: t.status === "pending" ? t.runAfter : null,
    guide: diagnose(t.error),
  }));

  const recentIssues = (
    await db.log.findMany({
      where: { level: { in: ["error", "warn"] }, createdAt: { gte: new Date(now.getTime() - 2 * DAY) } },
      orderBy: { createdAt: "desc" },
      take: 30,
    })
  ).map((l) => ({
    id: l.id,
    agentId: l.agentId,
    agentName: nameOf(l.agentId),
    level: l.level,
    message: l.message,
    data: l.data,
    taskId: l.taskId,
    createdAt: l.createdAt,
    guide: diagnose(l.message),
  }));

  const activity = (await db.log.findMany({ orderBy: { createdAt: "desc" }, take: 80 })).map((l) => ({
    id: l.id,
    agentId: l.agentId,
    agentName: nameOf(l.agentId),
    level: l.level,
    message: l.message,
    createdAt: l.createdAt,
  }));

  const pending = await db.approval.findMany({ where: { status: "pending" }, orderBy: { createdAt: "asc" } });
  // Jarne, 2 Dec: each decision shows on the dashboard with what it is about (video, photos, before/after).
  const listingIds = [...new Set(pending.flatMap((a) => listingIdsOf(a.payload)))];
  const listingRows = listingIds.length
    ? await db.listing.findMany({ where: { id: { in: listingIds } }, select: { id: true, title: true, priceCents: true, imageUrl: true } })
    : [];
  // Vandaag (16 Dec): each decision and lesson knows its business, so those of a stopped or parked one fold away.
  const agentBusiness = new Map([...registry.values()].map((a) => [a.id, a.businessId ?? null]));
  const approvals = pending.map((a) => ({ ...a, businessId: approvalBusiness(a, agentBusiness), media: approvalMedia(a.payload, listingRows) }));

  // ---- Task runs per day, last 14 days ----
  const from = startOfDay(new Date(now.getTime() - 13 * DAY), config.timezone);
  const runs = await db.task.findMany({
    where: { updatedAt: { gte: from }, status: { in: ["done", "failed", "escalated"] } }, // a dismissed task was put away on purpose, it did not fail
    select: { status: true, updatedAt: true, finishedAt: true },
  });
  const days = new Map<string, { date: string; done: number; failed: number }>();
  for (let i = 13; i >= 0; i--) {
    const key = dayKey(new Date(now.getTime() - i * DAY));
    days.set(key, { date: key, done: 0, failed: 0 });
  }
  for (const r of runs) {
    const bucket = days.get(dayKey(r.finishedAt ?? r.updatedAt));
    if (!bucket) continue;
    if (r.status === "done") bucket.done++;
    else bucket.failed++;
  }

  // ---- Businesses ----
  const since30d = new Date(now.getTime() - 30 * DAY);
  const businesses = await Promise.all(
    BUSINESSES.map(async (b) => {
      const team = agents.filter((a) => a.businessId === b.id);
      const ids = team.map((a) => a.id);
      const inMonth = (rows: { agentId: string; amountCents: number; currency: string }[]) =>
        sum(rows.filter((r) => ids.includes(r.agentId)));
      const recentSales = ids.length
        ? await db.sale.count({ where: { agentId: { in: ids }, occurredAt: { gte: since30d } } })
        : 0;
      const products = b.products && ids.length ? await b.products() : [];
      let productsByStatus: Record<string, number> = {};
      if (b.productCounts && ids.length) productsByStatus = await b.productCounts();
      else for (const p of products) productsByStatus[p.status] = (productsByStatus[p.status] ?? 0) + 1;
      const worst = team.some((a) => a.severity === "error") ? "error" : team.some((a) => a.severity === "warn") ? "warn" : "ok";
      const revenueMonth = inMonth(salesMonth);
      const costsMonthB = inMonth(costsMonth);
      return {
        id: b.id,
        name: b.name,
        kind: b.kind,
        description: b.description,
        plan: b.plan,
        phase: b.phase,
        channels: b.channels,
        // Jarne's status (15 Dec) wins: a stopped or parked business is shown apart, with its history.
        // Filled in below from lib/liveStatus.ts: the derived state (stage) and its facts (live). Never hand-written.
        stage: b.status === "stopped" ? "stopped" : b.status === "parked" ? "parked" : recentSales > 0 ? "earning" : "planned" as string,
        live: null as LiveStatus | null,
        status: b.status ?? "active",
        statusSince: b.statusSince ?? null,
        statusLine: statusLine(b),
        liveSince: b.liveSince,
        links: b.links,
        health: (ids.length === 0 ? "off" : worst) as CheckStatus,
        agents: team.map((a) => ({ id: a.id, name: a.name, health: a.health, severity: a.severity })),
        revenueToday: inMonth(salesToday),
        revenueMonth,
        costsMonth: costsMonthB,
        profitMonth: revenueMonth - costsMonthB,
        salesMonth: salesMonth.filter((s) => ids.includes(s.agentId)).length,
        targetCents: b.targetCents,
        products: { total: Object.values(productsByStatus).reduce((n, v) => n + v, 0), byStatus: productsByStatus },
        openProblems: problems.filter((p) => ids.includes(p.agentId)).length,
      };
    }),
  );
  const live = deriveLive(
    await loadLiveInputs(now, {
      agents: agents.map((a) => ({ id: a.id, name: a.name, businessId: a.businessId, enabled: a.enabled, health: a.health, lastRunAt: a.lastRunAt, reason: a.reason, learningOnly: registry.get(a.id)?.learningOnly })),
      products: Object.fromEntries(businesses.map((b) => [b.id, b.products.byStatus])),
    }),
  );
  for (const b of businesses) {
    b.live = live[b.id];
    b.stage = live[b.id].state;
  }
  const companyIds = agents.filter((a) => a.businessId === null).map((a) => a.id);
  const overheadMonth = sum(costsMonth.filter((c) => companyIds.includes(c.agentId)));

  const knowledge = await db.knowledge.findMany({ where: CURRENT_KNOWLEDGE, orderBy: [{ updatedAt: "desc" }], take: 100 });

  // ---- Overall verdict ----
  const errorChecks = checks.filter((c) => c.status === "error");
  const failingAgents = agents.filter((a) => a.severity === "error");
  const needsYou = problems.filter((p) => p.state === "needs-you").length;
  const warnings = checks.filter((c) => c.status === "warn").length + agents.filter((a) => a.severity === "warn").length;
  const overall: { status: CheckStatus; headline: string; items: string[] } =
    errorChecks.length || failingAgents.length || needsYou
      ? {
          status: "error",
          headline: "Er vraagt iets je aandacht",
          items: [
            ...errorChecks.map((c) => `${c.label}: ${c.detail}`),
            ...failingAgents.map((a) => `${a.name}: ${a.reason}${a.error ? ` (${a.error})` : ""}`),
            ...(needsYou ? [`${needsYou} taak/taken mislukt en gestopt na opnieuw proberen`] : []),
          ],
        }
      : warnings
        ? { status: "warn", headline: "Draait, met waarschuwingen", items: [] }
        : { status: "ok", headline: "Alles werkt", items: [] };

  const plan = await planWithStatus();
  const brain = buildBrain({ checks, agents, businesses, approvals, plan });
  const [routifyStats, launchTicks, todoProof] = await Promise.all([
    getSetting<RoutifyStats>("routify.stats"),
    getSetting<Record<string, LaunchStatus>>(LAUNCH_KEY),
    // Live proof for to-do steps (22 Dec): DNS, legal pages, IndexNow key; refreshed in the background at most hourly.
    todoLive(),
  ]);
  // The ads watcher (22 Dec) proves the ad account for the Meta step; its block sits on the RoamGem page.
  const ads = await adsFullView();
  const adsAccount = ads.status === "ok" || ads.status === "no_campaign";
  const adsStarted = ads.setup.status === "active" || ads.setup.status === "paused";
  // 24 Dec: the planner/credit watch (agents/plannerWatch.ts) for the block "Planner en Anthropic-tegoed".
  const planner = await plannerWatchView().catch(() => null);
  const routify = { stats: routifyStats, ads, planner, ...launchView(routifyStats ? { ...routifyStats, adsAccount, adsStarted } : { adsAccount, adsStarted }, launchTicks ?? {}, todoProof) };
  const ideas = await db.idea.findMany({ orderBy: { createdAt: "desc" }, take: 60 });
  const etsyStats = await getSetting<EtsyStats>(STATS_KEY);
  // "Mijn to-do" beyond RoamGem: every business that exposes jarneTodo() (lib/jarneTodo.ts), derived from its state.
  const jarneTodo = await jarneTodoGroups();

  return {
    generatedAt: now,
    dryRun: config.dryRun,
    brain,
    plan,
    routify,
    jarneTodo,
    ideas,
    etsyStats,
    timezone: config.timezone,
    serverStartedAt: schedulerState.startedAt,
    overall,
    checks,
    money: { ...money, overheadMonth },
    businesses,
    agents,
    problems,
    recentIssues,
    approvals,
    // Overleg (16 Dec): what waits on Jarne from the agents' meetings, for the link on Vandaag.
    overleg: {
      waitingOnJarne: await db.councilThread.count({ where: { status: "escalated" } }),
      escalated: (await db.councilThread.findMany({ where: { status: "escalated" }, orderBy: [{ importance: "desc" }, { updatedAt: "desc" }], take: 5, select: { id: true, topic: true } })),
    },
    activity,
    chart: [...days.values()],
    guides: allGuides(),
    knowledge: knowledge.map((k) => ({
      id: k.id,
      agentId: k.agentId,
      agentName: nameOf(k.agentId),
      businessId: knowledgeBusiness(k, agentBusiness),
      kind: k.kind,
      title: k.title,
      body: k.body,
      tags: k.tags,
      updatedAt: k.updatedAt,
    })),
  };
}

/** Everything about one business: money over time, products, sales, team. */
export async function buildBusinessDetail(id: string, now = new Date()) {
  const def = businessById(id);
  if (!def) return null;
  const team = [...registry.values()].filter((a) => a.businessId === id).map((a) => a.id);
  const from = startOfDay(new Date(now.getTime() - 29 * DAY), config.timezone);
  const [sales, costs, recentSales, costBreakdown] = await Promise.all([
    db.sale.findMany({ where: { agentId: { in: team }, occurredAt: { gte: from } } }),
    db.cost.findMany({ where: { agentId: { in: team }, occurredAt: { gte: from } } }),
    db.sale.findMany({ where: { agentId: { in: team } }, orderBy: { occurredAt: "desc" }, take: 25 }),
    db.cost.findMany({ where: { agentId: { in: team }, occurredAt: { gte: startOfMonth(now, config.timezone) } } }),
  ]);
  const days = new Map<string, { date: string; revenue: number; costs: number }>();
  // Count back in calendar days (not 24-hour steps, which skip a day around midnight when summer time ends).
  const [y, m, d] = dayKey(now).split("-").map(Number);
  for (let i = 29; i >= 0; i--) {
    const key = new Date(Date.UTC(y, m - 1, d - i, 12)).toISOString().slice(0, 10);
    days.set(key, { date: key, revenue: 0, costs: 0 });
  }
  for (const s of sales) {
    const b = days.get(dayKey(s.occurredAt));
    if (b) b.revenue += toEurCents(s.amountCents, s.currency);
  }
  for (const c of costs) {
    const b = days.get(dayKey(c.occurredAt));
    if (b) b.costs += toEurCents(c.amountCents, c.currency);
  }
  const byCategory: Record<string, number> = {};
  for (const c of costBreakdown) byCategory[c.category] = (byCategory[c.category] ?? 0) + toEurCents(c.amountCents, c.currency);

  const [strategy, plays, campaigns] = await Promise.all([
    getStrategy(id),
    db.marketingPlay.findMany({ where: { businessId: id }, orderBy: { createdAt: "desc" }, take: 15 }),
    activeCampaigns(id),
  ]);

  return {
    id,
    routify: id === "roadgem" ? await getSetting<RoutifyStats>("routify.stats") : null,
    marketing: {
      strategy,
      campaigns: campaigns.map((c) => ({ name: c.name, direction: c.direction, until: c.until })),
      plays: plays.map((p) => ({
        id: p.id,
        tactic: p.tactic,
        title: p.title,
        why: p.why,
        instructions: p.instructions,
        status: p.status,
        verdict: p.verdict,
        liftPct: p.liftPct,
        note: p.note,
        copied: Boolean(p.copiedFrom),
        createdAt: p.createdAt,
        startedAt: p.startedAt,
      })),
    },
    series: [...days.values()].map((d) => ({ ...d, revenue: Math.round(d.revenue), costs: Math.round(d.costs) })),
    costsByCategory: byCategory,
    products: def.products && team.length ? await def.products() : [],
    sales: recentSales.map((s) => ({
      id: s.id,
      source: s.source,
      externalId: s.externalId,
      amountCents: s.amountCents,
      currency: s.currency,
      occurredAt: s.occurredAt,
      items: ((s.data as { transactions?: { quantity: number }[] } | null)?.transactions ?? []).reduce((n, t) => n + t.quantity, 0),
    })),
  };
}

export type DashboardData = Awaited<ReturnType<typeof buildDashboard>>;
