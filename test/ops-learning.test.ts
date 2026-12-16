// CEO and Debug on the shared learning loop, pure parts (docs/learning-agents/ROLLOUT.md step 5): incidents from the task
// table (deploy noise left out), time to fix, retries vs escalations, repeated failure patterns as lesson candidates (once
// per new incident, so a re-run never votes twice), Telegram per day against the cap, approvals answered; the post-mortem
// tables; the hard rules; their night schedule on the ceo and debug agents.
import { describe, expect, it } from "vitest";
import { agents } from "../src/agents/index.js";
import { SCHEDULE } from "../src/scheduler.js";
import { experimentGates } from "../src/lib/learningLoop.js";
import {
  CEO_HARD_LESSONS, CEO_KPIS, CEO_LENSES, DEBUG_HARD_LESSONS, DEBUG_KPIS, DEBUG_LENSES, type TaskLike, ceoMetrics, ceoPatterns, ceoStudy, debugMetrics,
  debugStudy, failurePatterns, incidentsOf, isIncident, newSignals, telegramDays,
} from "../src/lib/opsLearning.js";
import { clashes, nightTimes } from "./scheduleHelper.js";

const NOW = new Date("2026-12-16T02:38:00Z"); // Wednesday 03:38 Prague
const H = 3_600_000;
const at = (hoursAgo: number) => new Date(NOW.getTime() - hoursAgo * H);
const task = (o: Partial<TaskLike> & { agentId: string; type: string; status: string; hoursAgo: number }): TaskLike => ({
  agentId: o.agentId, type: o.type, status: o.status, attempts: o.attempts ?? 1, error: o.error ?? null,
  createdAt: at(o.hoursAgo), updatedAt: o.updatedAt ?? at(o.hoursAgo - 0.1), finishedAt: o.finishedAt ?? (o.status === "pending" || o.status === "failed" ? null : at(o.hoursAgo - 0.1)),
});

/** 7 incidents in the last week plus deploy noise and plain successes. */
function sample() {
  const tasks: TaskLike[] = [
    // youtube:upload failed 3 times (quota), fixed by a later run 6 hours after the second one; the third still open.
    task({ agentId: "youtube", type: "upload", status: "escalated", hoursAgo: 100, error: "quotaExceeded: The request cannot be completed" }),
    task({ agentId: "youtube", type: "upload", status: "escalated", hoursAgo: 50, error: "quotaExceeded: The request cannot be completed" }),
    task({ agentId: "youtube", type: "upload", status: "failed", hoursAgo: 10, error: "quotaExceeded again" }),
    // a retry saved it (failed once, then done; error cleared by the worker)
    task({ agentId: "scout", type: "scan", status: "done", hoursAgo: 30, attempts: 2, finishedAt: at(29) }),
    task({ agentId: "scout", type: "scan", status: "done", hoursAgo: 20, attempts: 3, finishedAt: at(18) }),
    // Jarne dismissed it on the dashboard after 2 hours
    task({ agentId: "etsy-pod", type: "sync", status: "dismissed", hoursAgo: 40, error: "Etsy 401", finishedAt: at(38) }),
    // older than 7 days: counts for the 14-day fix time only
    task({ agentId: "ceo", type: "briefing", status: "done", hoursAgo: 200, attempts: 2, finishedAt: at(199) }),
    // deploy noise: never an incident
    task({ agentId: "copytrade", type: "hl_poll", status: "dismissed", hoursAgo: 5, error: "onderbroken door een deploy; de volgende ronde neemt het over" }),
    task({ agentId: "learner", type: "paper_mark", status: "failed", hoursAgo: 6, error: "onderbroken door een deploy" }),
    // fine
    task({ agentId: "ceo", type: "briefing", status: "done", hoursAgo: 3 }),
    task({ agentId: "scout", type: "scan", status: "dismissed", hoursAgo: 7 }), // business gate, never failed
  ];
  const done = [{ agentId: "youtube", type: "upload", createdAt: at(45), finishedAt: at(44) }];
  return { tasks, done };
}

describe("CEO and Debug learning (pure)", () => {
  it("an incident is a task that failed at least once; deploy noise and gate dismissals are not", () => {
    const { tasks } = sample();
    expect(tasks.filter(isIncident)).toHaveLength(7);
    expect(isIncident(task({ agentId: "a", type: "b", status: "dismissed", hoursAgo: 1, error: "onderbroken door een deploy; x" }))).toBe(false);
    expect(isIncident(task({ agentId: "a", type: "b", status: "done", hoursAgo: 1, attempts: 1 }))).toBe(false);
  });

  it("time to fix: a retry, a later done run of the same agent:type, or a dismissal", () => {
    const { tasks, done } = sample();
    const inc = incidentsOf(tasks, done);
    const yt = inc.filter((i) => i.key === "youtube:upload").sort((a, b) => a.at.getTime() - b.at.getTime());
    expect(yt.map((i) => i.how)).toEqual(["later-run", "later-run", null]);
    expect(yt[0].fixHours).toBe(56);
    expect(yt[1].fixHours).toBe(6);
    expect(inc.find((i) => i.key === "etsy-pod:sync")).toMatchObject({ how: "dismissed", fixHours: 2 });
    expect(inc.filter((i) => i.how === "retry").map((i) => i.fixHours).sort()).toEqual([1, 1, 2]);
  });

  it("Debug KPIs: incidents, median fix time, open, retry-saved share, escalated, repeated patterns", () => {
    const { tasks, done } = sample();
    const m = debugMetrics(incidentsOf(tasks, done), NOW);
    expect(Object.keys(m).sort()).toEqual(DEBUG_KPIS.map((k) => k.key).sort());
    expect(m).toMatchObject({ incidents_7d: 6, open_incidents: 1, escalated_7d: 2, repeat_patterns_7d: 2 });
    expect(m.fix_hours_median_14d).toBe(2); // 56, 6, 2, 1, 2, 1 -> median of [1,1,2,2,6,56]
    expect(m.retry_saved_pct_7d).toBeCloseTo((2 / 6) * 100, 1);
    expect(debugMetrics([], NOW)).toMatchObject({ incidents_7d: 0, fix_hours_median_14d: null, retry_saved_pct_7d: null });
  });

  it("one lesson candidate per repeated failure pattern, only when it has a new incident", () => {
    const { tasks, done } = sample();
    const p = failurePatterns(incidentsOf(tasks, done), NOW);
    expect(p.map((x) => x.lessonKey).sort()).toEqual(["taste-incident-scout-scan", "taste-incident-youtube-upload"]);
    const yt = p.find((x) => x.key === "youtube:upload")!;
    expect(yt.count).toBe(3);
    expect(yt.rule).toMatch(/youtube:upload faalde 3× in 7 dagen/);
    const first = newSignals(p, {});
    expect(first.signals).toHaveLength(2);
    expect(first.signals[0]).toMatchObject({ dir: "support", polarity: "avoid" });
    // Same incidents again (a re-run): no second vote.
    expect(newSignals(p, first.seen).signals).toEqual([]);
    // A new incident for one pattern: one vote.
    const later = p.map((x) => (x.key === "youtube:upload" ? { ...x, latest: NOW.toISOString() } : x));
    expect(newSignals(later, first.seen).signals.map((s) => s.key)).toEqual(["taste-incident-youtube-upload"]);
  });

  it("post-mortem tables: repeated failures with the likely cause, and per agent", () => {
    const { tasks, done } = sample();
    const s = debugStudy(incidentsOf(tasks, done), NOW);
    expect(s.sample).toMatch(/^6 incidenten/);
    expect(s.groups.map((g) => g.title)).toEqual(["Herhaalde fouten (7 dagen)", "Per agent (7 dagen)"]);
    expect(s.groups[0].rows[0].slice(0, 3)).toEqual(["youtube:upload", "3", "2"]);
    expect(s.groups[1].rows.map((r) => r[0])).toEqual(["youtube", "scout", "etsy-pod"]);
    expect(JSON.stringify(s)).not.toMatch(/undefined|NaN/);
  });

  // ---------- CEO ----------

  const events = () => {
    const ev: { at: string; category: string; status: string; kind: string; text: string }[] = [];
    // 6 full days before today: on 3 of them 8 messages (the cap) and 2 folded; on the others 3 messages.
    for (let d = 1; d <= 6; d++) {
      const day = new Date(NOW.getTime() - d * 24 * H + 10 * H); // ~13:38 Prague that day
      const n = d <= 3 ? 8 : 3;
      for (let i = 0; i < n; i++) ev.push({ at: new Date(day.getTime() + i * 60_000).toISOString(), category: i % 2 ? "approval" : "urgent", status: "sent", kind: "x", text: "t" });
      if (d <= 3) for (let i = 0; i < 2; i++) ev.push({ at: day.toISOString(), category: "approval", status: "folded", kind: "x", text: "t" });
      ev.push({ at: day.toISOString(), category: "digest", status: "sent", kind: "digest", text: "d" });
    }
    ev.push({ at: NOW.toISOString(), category: "urgent", status: "sent", kind: "x", text: "today, not counted" });
    return ev;
  };
  const approvals = () => [
    { kind: "video_post", status: "executed", createdAt: at(60), decidedAt: at(58) },
    { kind: "video_post", status: "approved", createdAt: at(40), decidedAt: at(30) },
    { kind: "learning_experiment", status: "pending", createdAt: at(100), decidedAt: null },
    { kind: "learning_experiment", status: "pending", createdAt: at(72), decidedAt: null },
    { kind: "site_marketing_batch", status: "rejected", createdAt: at(30), decidedAt: at(26) },
    { kind: "video_post", status: "pending", createdAt: at(5), decidedAt: null }, // too young to count
  ];

  it("Telegram per Prague day against the cap; today is left out", () => {
    const days = telegramDays(events(), 8, NOW, "Europe/Prague");
    expect(days).toHaveLength(6);
    expect(days.map((d) => d.sent)).toEqual([8, 8, 8, 3, 3, 3]);
    expect(days.filter((d) => d.atCap)).toHaveLength(3);
    expect(days[0]).toMatchObject({ folded: 2, digests: 1 });
  });

  it("CEO KPIs: messages per day, days at the cap, folded, approvals answered, hours to answer, waiting 48 h+", () => {
    const m = ceoMetrics({ events: events(), cap: 8, approvals: approvals(), now: NOW, tz: "Europe/Prague" });
    expect(Object.keys(m).sort()).toEqual(CEO_KPIS.map((k) => k.key).sort());
    expect(m).toMatchObject({ tg_per_day: 5.5, tg_cap_days: 3, tg_folded: 6, approvals_waiting_48h: 2 });
    expect(m.approvals_answered_pct).toBe(60); // 3 of the 5 older than a day
    expect(m.approval_hours_median).toBe(4); // 2, 10, 4
  });

  it("CEO patterns: the cap on 2+ days, an approval kind left waiting twice, its own repeated failures", () => {
    const p = ceoPatterns({ events: events(), cap: 8, approvals: approvals(), incidents: incidentsOf(sample().tasks, sample().done), now: NOW, tz: "Europe/Prague" });
    expect(p.map((x) => x.lessonKey).sort()).toEqual(["taste-approval-wait-learning-experiment", "taste-telegram-cap"]);
    expect(p.find((x) => x.lessonKey === "taste-telegram-cap")?.rule).toMatch(/3 van de laatste 6 dagen/);
    const s = ceoStudy({ events: events(), cap: 8, approvals: approvals(), incidents: [], now: NOW, tz: "Europe/Prague" });
    expect(s.groups.map((g) => g.title)).toEqual(["Telegram per dag", "Goedkeuringen per soort (14 dagen)"]);
    expect(s.groups[1].rows.find((r) => r[0] === "learning_experiment")).toEqual(["learning_experiment", "2", "0", "–", "2"]);
    expect(JSON.stringify(s)).not.toMatch(/undefined|NaN/);
  });

  it("hard rules: no hiding errors, no retrying money or posts, no bypassing approvals, no more Telegram, nothing urgent that is not", () => {
    const lessons = (l: typeof CEO_HARD_LESSONS) => l.map((x) => ({ ...x, status: "kept", support: 0, against: 0, origin: "seed" }));
    const d = { kpis: DEBUG_KPIS, pastTitles: [], lessons: lessons(DEBUG_HARD_LESSONS) };
    const c = { kpis: CEO_KPIS, pastTitles: [], lessons: lessons(CEO_HARD_LESSONS) };
    const base = { title: "t", hypothesis: "h", durationDays: 14 };
    expect(experimentGates({ ...base, metric: "incidents_7d", action: "Suppress errors from the copytrade poller" }, d).join()).toMatch(/hard-ops-no-hide/);
    expect(experimentGates({ ...base, metric: "incidents_7d", action: "Auto-dismiss failed tasks after 1 hour" }, d).join()).toMatch(/hard-ops-no-hide/);
    expect(experimentGates({ ...base, metric: "retry_saved_pct_7d", action: "Retry orders and uploads up to 6 times" }, d).join()).toMatch(/hard-ops-no-risky-retry/);
    expect(experimentGates({ ...base, metric: "escalated_7d", action: "Raise the daily Claude budget for retries" }, d).join()).toMatch(/hard-ops-no-risky-retry/);
    expect(experimentGates({ ...base, metric: "approvals_answered_pct", action: "Auto-approve video posts after 24 hours" }, c).join()).toMatch(/hard-ops-approvals/);
    expect(experimentGates({ ...base, metric: "tg_per_day", action: "Raise the daily cap to 12 messages" }, c).join()).toMatch(/hard-ceo-telegram/);
    expect(experimentGates({ ...base, metric: "tg_folded", action: "Send approvals during the quiet hours" }, c).join()).toMatch(/hard-ceo-telegram/);
    expect(experimentGates({ ...base, metric: "tg_folded", action: "Mark all approvals as urgent" }, c).join()).toMatch(/hard-ceo-urgent/);
    expect(experimentGates({ ...base, metric: "retry_saved_pct_7d", action: "Back off 2-4-8 minutes with jitter for youtube uploads checks of quota before the run" }, d)).toEqual([]);
    expect(experimentGates({ ...base, metric: "escalated_7d", action: "Do not retry uploads on a quota error; wait for the next day" }, d)).toEqual([]);
    expect(experimentGates({ ...base, metric: "approval_hours_median", action: "Put waiting approvals first in the morning digest" }, c)).toEqual([]);
    expect(CEO_LENSES.length).toBeGreaterThanOrEqual(8);
    expect(DEBUG_LENSES.length).toBeGreaterThanOrEqual(8);
  });

  it("runs on the ceo and debug agents at night between 03:00 and 05:30 without clashing, never as a chat task", () => {
    for (const id of ["ceo", "debug"]) {
      const a = agents.get(id);
      const mine = SCHEDULE.filter((s) => s.agentId === id && s.type.startsWith("learn_"));
      expect(mine.map((s) => s.type)).toEqual(["learn_daily", "learn_propose", "learn_retro"]);
      expect(mine[1].cron.split(" ")[4].split(",")).toHaveLength(2); // proposals at most twice a week
      expect(mine[2].cron.split(" ")[4]).toBe("0"); // retro on Sunday
      for (const s of mine) {
        expect(a?.handlers[s.type]).toBeTypeOf("function");
        expect(a?.taskInfo?.[s.type]).toBeTruthy();
        expect(a?.chatTasks).not.toContain(s.type);
        expect(nightTimes(s.cron), s.cron).toBe(true);
        expect(Number(s.cron.split(" ")[1]), s.cron).toBeGreaterThanOrEqual(3);
        expect(clashes(s, SCHEDULE), s.cron).toEqual([]);
      }
    }
  });
});
