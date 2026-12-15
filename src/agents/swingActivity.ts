// What the swing test is doing (15 Dec): "nu bezig met …" and the last run of each job, like the learning trader's feed,
// and every finished step in the log (agentLogger) so the briefing and the dashboard see it.
import { getSetting, setSetting } from "../db.js";
import { agentLogger } from "../lib/logger.js";

export const SWING_ID = "swing";
const KEY = "swing.activity";

export interface SwingActivity { now: string; since: string; busy: boolean; last: Record<string, { at: string; summary: string }> }

export async function loadSwingActivity(): Promise<SwingActivity> {
  return (await getSetting<SwingActivity>(KEY)) ?? { now: "wacht op de eerste dagrun (03:21)", since: new Date(0).toISOString(), busy: false, last: {} };
}

export async function swingBusy(what: string, now = new Date()) {
  const a = await loadSwingActivity();
  await setSetting(KEY, { ...a, now: what, since: now.toISOString(), busy: true } satisfies SwingActivity);
}

export async function swingDone(job: string, summary: string, taskId?: string, now = new Date()) {
  const a = await loadSwingActivity();
  await setSetting(KEY, { now: "wacht op de volgende dagelijkse slotkoers", since: now.toISOString(), busy: false, last: { ...a.last, [job]: { at: now.toISOString(), summary } } } satisfies SwingActivity);
  await agentLogger(SWING_ID).info(summary.slice(0, 900), undefined, taskId);
}

/** A failed job leaves its error in the feed instead of "busy" forever. */
export async function swingFailed(job: string, message: string, taskId?: string) {
  await swingDone(job, `Mislukt: ${message.slice(0, 300)}`, taskId);
}
