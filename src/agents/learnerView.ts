// What the dashboard shows of the learning trader (Jarne, 12 Dec): what it is doing now, the activity feed, the
// scoreboard and readiness, the lessons that hold, today's post-mortems and the latest scored signals.
import { db } from "../db.js";
import { dayOf } from "../lib/calendar.js";
import { DECISION_LABEL, type Decision } from "../lib/learnerModel.js";
import type { StoredPostmortem } from "../lib/postmortem.js";
import { pragueMidnight } from "../lib/scoreboard.js";
import { nextRunOf } from "../scheduler.js";
import { valueLabel } from "../lib/copytradePatterns.js";
import { MIN_WEEK_TRADES } from "../lib/scoreboard.js";
import { LEARNER_ID, loadActivity } from "./learnerActivity.js";
import { loadModel } from "./learnerBrain.js";
import { adviceOverview } from "./learnerInvest.js";
import { loadPortfolioReview, loadPostmortems } from "./learnerPostmortem.js";
import { LEVER, leverText } from "../lib/levers.js";
import { loadRetro } from "./learnerRetro.js";
import { sourcesView } from "./learnerSources.js";
import { researchView } from "./learnerResearch.js";
import { methodsView } from "./learnerMethods.js";
import { computeScoreboard, loadScoreboard } from "./learnerScoreboard.js";
import { currentLevers, leversView, loadLeverState } from "./learnerLevers.js";

const JOBS = ["retrain", "postmortem", "postmortem_light", "scoreboard", "advice_review", "sources_fast", "sources_news", "sources_social", "sources_x", "sources_research", "research_web", "methods", "retro", "levers"] as const;

/** "Nu bezig met …", the last run of each job, today's counts and the latest log lines. */
export async function activityView(now = new Date()) {
  const a = await loadActivity();
  const today = pragueMidnight(dayOf(now));
  const scored = await db.journalEntry.groupBy({ by: ["decision"], where: { domain: "trade", scoredAt: { gte: today } }, _count: true });
  const lastSignal = await db.journalEntry.findFirst({ where: { domain: "trade", kind: "signal" }, orderBy: { at: "desc" }, select: { at: true } });
  const feed = await db.log.findMany({ where: { agentId: LEARNER_ID, createdAt: { gte: new Date(now.getTime() - 7 * 86_400_000) } }, orderBy: { createdAt: "desc" }, take: 25, select: { createdAt: true, level: true, message: true } });
  const count = (d: Decision) => scored.find((s) => s.decision === d)?._count ?? 0;
  return {
    now: a.now, since: a.since, busy: a.busy,
    lastSignalAt: lastSignal?.at ?? null,
    last: a.last,
    lastRetrain: a.last.retrain ?? null,
    today: {
      signalsScored: scored.reduce((s, x) => s + x._count, 0),
      decisions: Object.fromEntries((["enter", "skip", "doubt"] as Decision[]).map((d) => [DECISION_LABEL[d], count(d)])),
      lessonsAdded: await db.lesson.count({ where: { keptAt: { gte: today } } }),
      lessonsDropped: await db.lesson.count({ where: { droppedAt: { gte: today }, status: "dropped" } }),
      candidates: await db.lesson.count({ where: { createdAt: { gte: today } } }),
    },
    next: Object.fromEntries(JOBS.map((j) => [j, nextRunOf(LEARNER_ID, j)?.toISOString() ?? null])),
    feed: feed.map((l) => ({ at: l.createdAt, level: l.level, message: l.message })),
  };
}

const top = (w: Record<string, number>, sign: 1 | -1, n = 5) =>
  Object.entries(w).filter(([, v]) => v * sign > 0.05).sort((a, b) => (b[1] - a[1]) * sign).slice(0, n).map(([k, v]) => ({ key: k, label: valueLabel(k), weight: Math.round(v * 100) / 100 }));

/** The latest worst-moment analysis and missed-winners list (Jarne, 12 Dec), with the candidate lessons they gave. */
function insightsOf(pms: StoredPostmortem[]) {
  const w = pms.find((p) => p.worst);
  const m = pms.find((p) => p.missed);
  return {
    worst: w?.worst ? { at: w.at, ...w.worst, lessons: w.lessons.filter((l) => l.group === "slechtste moment") } : null,
    missed: m?.missed ? { at: m.at, ...m.missed, lessons: m.lessons.filter((l) => l.group === "gemiste winnaars") } : null,
  };
}

/**
 * "Fouten van de portefeuille" (16 Dec): the latest review of the paper portfolio's own decisions, each finding with
 * why it was wrong, what prevents it, the lesson it became (and how its test stands) and the paper levers it touches.
 */
export async function portfolioReviewView() {
  const r = await loadPortfolioReview();
  if (!r) return null;
  const keys = r.findings.filter((f) => f.lesson && f.lessonStored).map((f) => ({ domain: f.lesson!.domain, key: f.lesson!.key }));
  const lessons = keys.length ? await db.lesson.findMany({ where: { OR: keys } }) : [];
  const values = await currentLevers();
  const last = (await loadLeverState()).last;
  return {
    at: r.at, days: r.days, explanation: r.explanation ?? null, tested: r.tested ?? null,
    findings: r.findings.map((f) => {
      const l = f.lesson && f.lessonStored ? lessons.find((x) => x.domain === f.lesson!.domain && x.key === f.lesson!.key) : null;
      return {
        id: f.id, kind: f.kind, at: f.at, title: f.title, facts: f.facts, why: f.why, prevent: f.prevent, cause: f.cause, system: f.system,
        lesson: f.lesson ? { label: f.lesson.label, why: f.lesson.why, stored: f.lessonStored, status: l?.status ?? null, verdict: l?.verdict ?? null } : null,
        levers: f.levers.filter((k) => LEVER[k]).map((k) => ({ label: LEVER[k].label, current: leverText(k, values[k]), verdict: last?.levers.find((x) => x.key === k)?.verdict ?? null })),
      };
    }),
  };
}

/** Everything the dashboard shows of the learning trader, in one call. */
export async function learnerReport(now = new Date()) {
  const today = pragueMidnight(dayOf(now));
  const model = await loadModel();
  const lessons = await db.lesson.findMany({ where: { OR: [{ status: "kept" }, { droppedAt: { gte: new Date(now.getTime() - 7 * 86_400_000) } }] }, orderBy: [{ status: "desc" }, { n: "desc" }] });
  const counts = await db.lesson.groupBy({ by: ["domain", "status"], _count: true });
  const pms = await loadPostmortems();
  const signals = await db.journalEntry.findMany({ where: { domain: "trade", kind: "signal", scoredAt: { not: null } }, orderBy: { at: "desc" }, take: 25 });
  const board = await computeScoreboard(now);
  const stored = await loadScoreboard();
  const journal = await db.journalEntry.groupBy({ by: ["domain", "kind"], _count: true });
  return {
    activity: await activityView(now),
    scoreboard: { weeks: board.weeks.slice(-8), readiness: { ...board.readiness, weeks: undefined }, notifiedAt: stored?.notifiedAt ?? null, minTrades: MIN_WEEK_TRADES },
    model: model ? { at: model.at, n: model.n, ready: model.ready, test: model.test, from: model.from, to: model.to, plus: top(model.w, 1), min: top(model.w, -1) } : null,
    lessons: lessons.map((l) => ({ domain: l.domain, label: l.label, origin: l.origin, status: l.status, direction: l.direction, why: l.why, n: l.n, winRate: l.winRate, median: l.median,
      mean: l.mean, baseWinRate: l.baseWinRate, baseMean: l.baseMean, trainN: l.trainN, testFrom: l.testFrom, periodTo: l.periodTo, keptAt: l.keptAt, droppedAt: l.droppedAt, verdict: l.verdict, runs: l.runs, heldRuns: l.heldRuns })),
    lessonCounts: counts.map((c) => ({ domain: c.domain, status: c.status, n: c._count })),
    postmortems: pms.filter((p) => Date.parse(p.at) >= today.getTime() - 86_400_000).slice(0, 3),
    insights: insightsOf(pms),
    signals: signals.map((e) => ({ at: e.at, label: e.label ?? e.symbol, market: e.market, side: e.side, source: e.source, score: e.score, decision: e.decision, reason: e.reason, ret: e.ret, closedAt: e.closedAt })),
    journal: journal.map((j) => ({ domain: j.domain, kind: j.kind, n: j._count })),
    advice: await adviceOverview(),
    sources: await sourcesView(now),
    research: await researchView(now).catch(() => null),
    methods: await methodsView().catch(() => null),
    retro: await loadRetro(),
    levers: await leversView().catch(() => null),
    portfolio: await portfolioReviewView().catch(() => null),
  };
}
