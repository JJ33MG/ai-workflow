// What the dashboard shows of the learning trader (Jarne, 12 Dec): what it is doing now, the activity feed, the
// scoreboard and readiness, the lessons that hold, today's post-mortems and the latest scored signals.
import { db } from "../db.js";
import { dayOf } from "../lib/calendar.js";
import { DECISION_LABEL, type Decision } from "../lib/learnerModel.js";
import { pragueMidnight } from "../lib/scoreboard.js";
import { nextRunOf } from "../scheduler.js";
import { LEARNER_ID, loadActivity } from "./learnerActivity.js";

const JOBS = ["retrain", "postmortem", "postmortem_light", "scoreboard", "advice_review"] as const;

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
