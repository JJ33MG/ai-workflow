// The time machine study's line for the learning agents (src/agents/timeMachine.ts), kept apart so the post-mortem, the
// swing retro and the pattern explanation can read it without importing the trading modules. Evidence only.
import { getSetting } from "../db.js";

export const STUDY_KEY = "timemachine.study";

/** The study's line for one group (or all), dated, for the post-mortem, the swing retro and the pattern explanation. Null before the first study. */
export async function timeMachineEvidence(group = "alle"): Promise<string | null> {
  const s = await getSetting<{ at: string; line: string; lines?: Record<string, string> }>(STUDY_KEY).catch(() => null);
  if (!s) return null;
  const line = s.lines?.[group] ?? (group === "alle" ? s.line : null);
  return line ? `${line} (studie van ${s.at.slice(0, 10)}; bewijs, geen regel)` : null;
}
