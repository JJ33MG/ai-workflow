// What the learning trader is doing (Jarne, 12 Dec): "nu bezig met …", the last run of each job, and every finished
// step in the log (agentLogger), so the dashboard shows it working day and night.
import { getSetting, setSetting } from "../db.js";
import { agentLogger } from "../lib/logger.js";

export const LEARNER_ID = "learner";
const KEY = "learner.activity";

export interface Activity {
  now: string;
  since: string;
  busy: boolean;
  /** Last finished run per job: when and what came out of it. */
  last: Record<string, { at: string; summary: string }>;
}

export async function loadActivity(): Promise<Activity> {
  return (await getSetting<Activity>(KEY)) ?? { now: "wacht op het eerste werk", since: new Date(0).toISOString(), busy: false, last: {} };
}

/** Marks the start of a job ("nu bezig met …"). */
export async function busy(what: string, now = new Date()) {
  const a = await loadActivity();
  await setSetting(KEY, { ...a, now: what, since: now.toISOString(), busy: true } satisfies Activity);
}

/** Marks the end of a job: logged for the briefing and the feed, and remembered as its last run. */
export async function done(job: string, summary: string, data?: unknown, taskId?: string, now = new Date()) {
  const a = await loadActivity();
  await setSetting(KEY, { now: "wacht op nieuwe signalen en het volgende werk", since: now.toISOString(), busy: false, last: { ...a.last, [job]: { at: now.toISOString(), summary } } } satisfies Activity);
  await agentLogger(LEARNER_ID).info(summary, data, taskId);
}

/** A job that failed: no longer "busy", and the failure in the feed (the Debug Agent retries the task). */
export async function failed(job: string, message: string, taskId?: string, now = new Date()) {
  const a = await loadActivity();
  await setSetting(KEY, { ...a, now: `${job} mislukte: ${message.slice(0, 160)} (wordt opnieuw geprobeerd)`, since: now.toISOString(), busy: false } satisfies Activity);
  await agentLogger(LEARNER_ID).warn(`Lerende trader: ${job} mislukte: ${message.slice(0, 300)}`, undefined, taskId);
}

/** A frequent job's last run (every 20 minutes or every hour): remembered for the dashboard, not logged each time. */
export async function recordRun(job: string, summary: string, now = new Date()) {
  const a = await loadActivity();
  await setSetting(KEY, { ...a, last: { ...a.last, [job]: { at: now.toISOString(), summary } } } satisfies Activity);
}
