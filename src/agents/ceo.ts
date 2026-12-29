import { isActiveBusiness } from "../businesses.js";
import { daysWithoutRevenue } from "../lib/revenueDays.js";
import { config } from "../config.js";
import { db, getSetting } from "../db.js";
import { askText, isClaudeConfigured } from "../lib/claude.js";
import { weeklyEconomicsTask } from "../lib/economics.js";
import { type BingSnapshot, type BingSummary, bingKeyOf } from "../lib/bingWebmaster.js";
import { hostOf, siteBusinesses } from "../lib/siteMarketing.js";
import { formatEur, startOfDay, startOfMonth, toEurCents } from "../lib/money.js";
import { telegramTick, toDigest } from "../lib/notify.js";
import { overlegOverview, registerOverlegExecutor, runOverleg, runOverlegTick } from "../lib/overleg.js";
import { routifyLine, type RoutifyStats } from "../integrations/routify.js";
import type { AgentDefinition, TaskContext } from "./types.js";
import { RETIRED_AGENTS } from "./retired.js";
import { runCeoLearnDaily, runCeoLearnPropose, runCeoLearnRetro } from "./opsLearning.js";

const ID = "ceo";
export const MONTHLY_GOAL_CENTS = 10_000_00;

export interface BriefingData {
  date: string;
  revenue: { yesterday: number; monthToDate: number };
  costs: { yesterday: number; monthToDate: number };
  agents: { id: string; name: string; status: string; done: number; failed: number; highlights: string[] }[];
  incidents: { task: string; error: string; fixed: boolean }[];
  opportunities: string[];
  approvals: { id: string; title: string; amount?: string }[];
  /** The latest numbers the Routify agent read from the app; null until it has run once. */
  routify: RoutifyStats | null;
  /** Revenue watchdog (29 Nov review): days since the last sale (or since the first cost), and what they cost. */
  /** The shared scoreboard (29 Dec): closer to the first euro or not, per business; on top of the briefing. */
  firstEuro?: { headline: string; lines: string[] };
  daysWithoutRevenue?: number;
  costSinceRevenueCents?: number;
  /** Real search data (22 Dec): Bing Webmaster Tools per website, when its key is set (lib/bingWebmaster.ts). */
  search?: { host: string; at: string; ok: boolean; error: string | null; summary: BingSummary | null; topQueries: string[] }[];
  /** Overleg (16 Dec): the CEO agent's decisions of the last day and the escalations still waiting on Jarne. */
  overleg?: { decisions: { id: string; topic: string; summary: string; link: string }[]; escalations: { id: string; topic: string; summary: string; link: string }[] };
}

const sumEur = (rows: { amountCents: number; currency: string }[]) =>
  rows.reduce((s, r) => s + toEurCents(r.amountCents, r.currency), 0);

export async function collectBriefingData(now = new Date()): Promise<BriefingData> {
  const tz = config.timezone;
  const today = startOfDay(now, tz);
  const yesterday = startOfDay(new Date(today.getTime() - 12 * 3600 * 1000), tz);
  const month = startOfMonth(now, tz);
  const range = (from: Date, to: Date) => ({ gte: from, lt: to });

  const [salesY, salesM, costsY, costsM] = await Promise.all([
    db.sale.findMany({ where: { occurredAt: range(yesterday, today) } }),
    db.sale.findMany({ where: { occurredAt: { gte: month, lte: now } } }),
    db.cost.findMany({ where: { occurredAt: range(yesterday, today) } }),
    db.cost.findMany({ where: { occurredAt: { gte: month, lte: now } } }),
  ]);

  const since = new Date(now.getTime() - 24 * 3600 * 1000);
  // Agents of a business Jarne stopped or parked (15 Dec) are left out: nothing to report, nothing to nag about.
  const { agents: registry } = await import("./index.js");
  const agents = (await db.agent.findMany({ orderBy: [{ phase: "asc" }, { id: "asc" }] })).filter(
    (a) => !RETIRED_AGENTS.has(a.id) && isActiveBusiness(registry.get(a.id)?.businessId),
  );
  const agentRows = await Promise.all(
    agents.map(async (a) => {
      const [done, failed, logs] = await Promise.all([
        db.task.count({ where: { agentId: a.id, status: "done", finishedAt: { gte: since } } }),
        db.task.count({ where: { agentId: a.id, status: { in: ["failed", "escalated"] }, updatedAt: { gte: since } } }),
        db.log.findMany({
          where: { agentId: a.id, level: "info", createdAt: { gte: since } },
          orderBy: { createdAt: "desc" },
          take: 5,
        }),
      ]);
      return { id: a.id, name: a.name, status: a.status, done, failed, highlights: logs.map((l) => l.message) };
    }),
  );

  // A task that failed at least once but ended "done" was fixed by a retry.
  const troubled = await db.task.findMany({
    where: { updatedAt: { gte: since }, OR: [{ status: "escalated" }, { status: "done", attempts: { gt: 1 } }] },
  });
  const incidents = troubled.map((t) => ({
    task: `${t.agentId}:${t.type}`,
    error: t.error ?? "failed before succeeding on retry",
    fixed: t.status === "done",
  }));

  const opportunities = (
    await db.knowledge.findMany({ where: { kind: "opportunity", createdAt: { gte: since } }, take: 5 })
  ).map((k) => `${k.title}: ${k.body}`);

  const approvals = (await db.approval.findMany({ where: { status: "pending" }, orderBy: { createdAt: "asc" } })).map(
    (a) => ({
      id: a.id,
      title: a.title,
      amount: a.amountCents != null && a.currency ? formatEur(toEurCents(a.amountCents, a.currency)) : undefined,
    }),
  );

  return {
    date: new Intl.DateTimeFormat("nl-NL", { timeZone: tz, dateStyle: "full" }).format(now),
    revenue: { yesterday: sumEur(salesY), monthToDate: sumEur(salesM) },
    costs: { yesterday: sumEur(costsY), monthToDate: sumEur(costsM) },
    agents: agentRows,
    incidents,
    opportunities,
    approvals,
    routify: await getSetting<RoutifyStats>("routify.stats"),
    overleg: await overlegOverview(now),
    search: await searchNumbers(),
    firstEuro: await (await import("../moneyChain.js")).moneyChain(now).then((m) => ({ headline: m.headline, lines: m.chains.filter((c) => !c.noEuro).map((c) => c.line) })).catch(() => undefined),
    ...(await revenueWatch(now)),
  };
}

/** Every website's last Bing numbers (stored by the SEO strategists' check, 3 times a day); empty without a key. */
async function searchNumbers(): Promise<NonNullable<BriefingData["search"]>> {
  const out: NonNullable<BriefingData["search"]> = [];
  for (const s of siteBusinesses().filter((x) => x.site.kind === "website" && x.active)) {
    const snap = await getSetting<BingSnapshot>(bingKeyOf(hostOf(s.site)));
    if (snap) out.push({ host: snap.host, at: snap.at, ok: snap.ok, error: snap.error, summary: snap.summary, topQueries: snap.topQueries.slice(0, 5).map((q) => q.query) });
  }
  return out;
}

/** What Claude reads for the focus bullets: money as written euros, because raw cents were read as euros (28 Nov: "€8.136"). */
export function focusInput(d: BriefingData): string {
  const money = (m: { yesterday: number; monthToDate: number }) => ({ yesterday: formatEur(m.yesterday), monthToDate: formatEur(m.monthToDate) });
  return JSON.stringify({ ...d, revenue: money(d.revenue), costs: money(d.costs) });
}

async function revenueWatch(now: Date) {
  const lastSale = await db.sale.findFirst({ orderBy: { occurredAt: "desc" }, select: { occurredAt: true } });
  const since = lastSale?.occurredAt ?? (await db.cost.findFirst({ orderBy: { occurredAt: "asc" }, select: { occurredAt: true } }))?.occurredAt;
  if (!since) return {};
  const costs = await db.cost.findMany({ where: { occurredAt: { gte: since } }, select: { amountCents: true, currency: true } });
  // 22 Dec (audit): one shared count (Prague calendar days), so the digest and the status always say the same number.
  return { daysWithoutRevenue: daysWithoutRevenue(since, now), costSinceRevenueCents: sumEur(costs) };
}

export function formatBriefing(d: BriefingData, focus?: string): string {
  const net = d.revenue.monthToDate - d.costs.monthToDate;
  const pct = Math.max(0, Math.round((net / MONTHLY_GOAL_CENTS) * 100));
  const lines = [
    `☀️ Ochtendbriefing — ${d.date}`,
    "",
    ...(d.firstEuro ? ["🎯 Dichter bij de eerste euro?", d.firstEuro.headline, ...d.firstEuro.lines.map((l) => `• ${l}`), ""] : []),
    "💰 Geld",
    `Omzet: ${formatEur(d.revenue.yesterday)} gisteren · ${formatEur(d.revenue.monthToDate)} deze maand`,
    `Kosten: ${formatEur(d.costs.yesterday)} gisteren · ${formatEur(d.costs.monthToDate)} deze maand`,
    `Netto deze maand: ${formatEur(net)} — ${pct}% van €10.000`,
    ...(d.daysWithoutRevenue ? [`⏱️ ${d.daysWithoutRevenue} dagen zonder omzet; die kostten ${formatEur(d.costSinceRevenueCents ?? d.costs.monthToDate)}.`] : []),
    ...(d.routify ? ["", "🚗 RoamGem", routifyLine(d.routify)] : []),
    ...(d.search?.length ? ["", "🔎 Zoeken (Bing)", ...d.search.map((x) => (x.ok && x.summary
      ? `• ${x.host}: ${x.summary.clicks7d} klikken, ${x.summary.impressions7d} vertoningen (7 d), positie ${x.summary.avgPosition ?? "?"}${x.topQueries.length ? `; top: ${x.topQueries.slice(0, 3).join(", ")}` : ""}`
      : `• ${x.host}: geen cijfers (${x.error ?? "?"})`))] : []),
    "",
    "🤖 Agents (laatste 24 uur)",
    ...d.agents.map(
      (a) =>
        `• ${a.name}: ${a.done} gelukt, ${a.failed} mislukt${a.status === "error" ? " ⚠️" : ""}` +
        (a.highlights.length ? `\n  ${a.highlights.slice(0, 3).join("\n  ")}` : ""),
    ),
    "",
    "🛠 Wat er misging",
    ...(d.incidents.length
      ? d.incidents.map((i) => `• ${i.task}: ${i.error} — ${i.fixed ? "opgelost ✅" : "NIET opgelost ❌"}`)
      : ["Niets."]),
    "",
    "🔭 Nieuwe kansen",
    ...(d.opportunities.length ? d.opportunities.map((o) => `• ${o}`) : ["Nog geen (de Scout Agent komt later)."]),
    "",
    "✋ Beslissingen nodig",
    ...(d.approvals.length
      ? d.approvals.map((a) => `• ${a.title}${a.amount ? ` (${a.amount})` : ""} → /approve ${a.id} of /reject ${a.id}`)
      : ["Geen."]),
  ];
  if (d.overleg && (d.overleg.decisions.length || d.overleg.escalations.length)) {
    lines.push("", "🤝 Overleg tussen de agents",
      ...d.overleg.decisions.map((x) => `• Besloten: ${x.topic}${x.summary ? ` — ${x.summary}` : ""}`),
      ...d.overleg.escalations.map((x) => `• Wacht op jou: ${x.topic}${x.summary ? ` — ${x.summary}` : ""} (${x.link})`));
  }
  if (focus) lines.push("", "🎯 Focus voor vandaag", focus);
  return lines.join("\n");
}

/**
 * 07:00: the briefing data (for /api/briefing/preview and the dashboard) and one focus line for the morning digest
 * (Jarne, 12 Dec: no long briefing on Telegram any more; the digest at 08:45 carries the numbers and this focus).
 */
async function briefing(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  const data = await collectBriefingData();
  let focus: string | undefined;
  if (isClaudeConfigured()) {
    try {
      focus = await askText({
        agentId: ID,
        purpose: "briefing_focus", // not "ceo_…": that prefix is the learning loop's own cost (ownCostsOnly)
        effort: "medium",
        maxTokens: 4000,
        system:
          "You are the CEO agent of a small set of AI-run online businesses aiming for €10,000/month net profit. " +
          "Principles: cash first; one business earning before the next starts; human approval for money and risk. " +
          "Given yesterday's data, write ONE short Dutch sentence (at most 15 words, plain text, no bullet) on the single thing Jarne should focus on today. Be specific and honest; no filler.",
        prompt: focusInput(data),
      });
    } catch (err) {
      await log.warn(`CEO focus skipped: ${(err as Error).message}`, undefined, taskId);
    }
  }
  if (data.firstEuro) await toDigest("focus", data.firstEuro.headline, { kind: "first_euro", key: "first-euro" });
  const line = focus?.replace(/^[•\-\s]+/, "").split("\n")[0].trim();
  if (line) await toDigest("focus", line, { kind: "ceo_focus", key: "ceo-focus" });
  if (data.daysWithoutRevenue && data.daysWithoutRevenue >= 7) {
    await toDigest("focus", `${data.daysWithoutRevenue} dagen zonder omzet (kostte ${formatEur(data.costSinceRevenueCents ?? 0)})`, { kind: "revenue_watch", key: "revenue-watch" });
  }
  const text = formatBriefing(data, focus);
  await log.info("Briefing klaar: focus in het ochtendoverzicht", { focus: line ?? null }, taskId);
  return { length: text.length, focus: line ?? null };
}

/** Every 5 minutes: waiting approvals and ideas out (outside the quiet hours, within the cap), and the digest when due. */
async function telegramTickTask() {
  return telegramTick();
}

/**
 * Monday 08:40 (backlog, 12 Dec): costs vs. revenue per business over the last 4 complete weeks; one line per stop
 * candidate in the 08:45 morning digest. It never stops or pauses anything: Jarne decides.
 */
async function economicsWeekly(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  const r = await weeklyEconomicsTask();
  await log.info(
    r.stopCandidates.length ? `Kosten vs. opbrengst (${r.week}): stopkandidaat ${r.stopCandidates.join(", ")}` : `Kosten vs. opbrengst (${r.week}): geen stopkandidaten`,
    r,
    taskId,
  );
  return r;
}

/**
 * Nightly at 05:29 (Overleg, Jarne 16 Dec): the agents discuss the topics with the most cross-agent relevance, the CEO
 * agent decides within the rules or sends it to Jarne (one approval per topic). Capped per day (overleg.settings).
 */
async function overleg(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  return runOverleg({ log, taskId });
}

/**
 * Every 20 minutes, day and night since 29 Dec (Overleg, Jarne 16 Dec: "iedereen moet constant met elkaar aan het praten zijn"):
 * open questions and pitches one step each, and one new question between the agents when there is room. Capped.
 */
async function overlegTick(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  return runOverlegTick({ log, taskId });
}

/** Brain always current (Jarne, 15 Dec): does what the dashboard shows still match reality? One digest line per mismatch. */
async function liveCheck(_payload: Record<string, unknown>, { log, taskId }: TaskContext) {
  const { liveCheckTask } = await import("../lib/liveStatus.js");
  const r = await liveCheckTask();
  await log.info(r.mismatches.length ? `Brein-controle: ${r.mismatches.length} verschil(len) met de werkelijkheid` : "Brein-controle: alles klopt", r, taskId);
  return r;
}

registerOverlegExecutor();

export const ceoAgent: AgentDefinition = {
  id: ID,
  name: "CEO Agent",
  phase: 1,
  businessId: null,
  chatTasks: ["briefing"],
  description: "Leest alle logboeken, verkopen en kosten; zet de focus voor vandaag in het ochtendoverzicht, leidt elke nacht het overleg tussen de agents en houdt Jarnes Telegram rustig (twee overzichten per dag, goedkeuringen gebundeld).",
  dependsOn: ["database", "claude", "telegram"],
  handlers: {
    briefing, telegram_tick: telegramTickTask, economics_weekly: economicsWeekly, live_check: liveCheck, overleg, overleg_tick: overlegTick,
    // Every agent learns (Jarne, 15 Dec): the shared learning loop (agents/opsLearning.ts). Proposes internal tests only.
    learn_daily: (_p, ctx) => runCeoLearnDaily({ log: ctx.log, taskId: ctx.taskId }),
    learn_propose: (_p, ctx) => runCeoLearnPropose({ log: ctx.log, taskId: ctx.taskId }),
    learn_retro: (_p, ctx) => runCeoLearnRetro({ log: ctx.log, taskId: ctx.taskId }),
  },
  maxAttempts: { learn_daily: 1, learn_propose: 1, learn_retro: 2 },
  taskInfo: {
    briefing: "Omzet, kosten, wat elke agent deed, problemen en beslissingen verzamelen; één focuszin in het ochtendoverzicht",
    economics_weekly: "Elke maandag om 08:40: kosten vs. opbrengst per bedrijf over de laatste 4 weken; elke stopkandidaat als één regel in het ochtendoverzicht (stopt zelf niets, Jarne beslist)",
    live_check: "Elke ochtend om 08:31: klopt wat het dashboard toont nog met de werkelijkheid (kanaal live maar 7 dagen geen video, agent aan voor een gestopt bedrijf, 14 dagen geen activiteit)? Eén regel per verschil in het ochtendoverzicht",
    overleg: "Elke nacht om 05:29: de agents bespreken de belangrijkste gedeelde onderwerpen (hoogstens 3, 2 rondes, een criticus), de CEO-agent beslist binnen de regels of legt het aan Jarne voor; max €0,50 per dag (samen met overdag), post, betaalt en verandert zelf niets",
    overleg_tick: "Elke 20 minuten, dag en nacht: om de 6 uur legt één bedrijf zijn kapotte stap naar de eerste euro voor aan het team, ook aan agents van andere bedrijven; de agents beantwoorden elkaars vragen en pitches (een stap per gesprek, hoogstens 4 per keer, hoogstens 4 berichten per agent per uur) en één agent stelt een nieuwe vraag aan collega's; binnen dezelfde daglimiet",
    learn_daily: "Elke nacht om 03:38: KPI's uit het Telegram-logboek en de goedkeuringen (berichten per dag tegen de limiet, beantwoord, uren tot antwoord), tests bijwerken, post-mortem met één lesvoorstel per herhaald patroon; woensdag één onderzoeksvraag met bronnen.",
    learn_propose: "Maandag en donderdag om 03:44: hoogstens één interne test (volgorde van het overzicht, bundelen, drempels; criticus eerst), max 2 per week, naar jou ter goedkeuring. Verandert zelf niets en stuurt niets extra.",
    learn_retro: "Elke zondag om 03:48: retro, richtlijnen bijwerken, één regel in het overzicht.",
    telegram_tick: "Elke 5 minuten: wachtende goedkeuringen en ideeën naar Telegram (niet tussen 23:00 en 08:00, hoogstens 8 losse berichten per dag) en het ochtend- of avondoverzicht wanneer het tijd is",
  },
};
