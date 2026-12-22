// Jarne's votes on Scout's ideas (Telegram buttons, commands and the dashboard).
import { db } from "../db.js";
import { type FeedbackSource, type FeedbackVote, SEED_FEEDBACK } from "./ideaFeedback.js";
import { enqueueOnce } from "./tasks.js";

export type Vote = "build" | "later" | "no";

const REPLY: Record<Vote, string> = {
  build: "👍 Genoteerd om te bouwen. Zeg in je volgende sessie met Claude: \"bouw de goedgekeurde ideeën\".",
  later: "🕐 Bewaard voor later.",
  no: "👎 Afgewezen. Scout onthoudt het. Wil je zeggen waarom? Stuur /waarom <reden>.",
};

export async function decideIdea(id: string | undefined, vote: Vote): Promise<string> {
  if (!id) return "Geen idee opgegeven.";
  const idea = await db.idea.findUnique({ where: { id } });
  if (!idea) return "Dat idee bestaat niet (meer).";
  await db.idea.update({ where: { id }, data: { status: vote, decidedAt: new Date() } });
  return `${REPLY[vote]}\n(${idea.title})`;
}

/** A reason for the latest vote, so Scout learns why (also stored as feedback that steers the lab, 22 Dec). */
export async function ideaFeedback(reason: string): Promise<string> {
  const text = reason.trim().slice(0, 300);
  if (!text) return "Gebruik: /waarom <reden>";
  const last = await db.idea.findFirst({ where: { decidedAt: { not: null } }, orderBy: { decidedAt: "desc" } });
  if (!last) return "Er is nog geen idee waarop je gestemd hebt.";
  await recordFeedback({ ideaId: last.id, text, vote: ["build", "later", "no"].includes(last.status) ? (last.status as FeedbackVote) : null, source: "telegram", applyVote: false });
  return `Bedankt, Scout onthoudt het bij "${last.title}".`;
}

export const VOTES = ["build", "later", "no", "done", "new"] as const;

/**
 * The one vote path (dashboard buttons, the feedback box, POST /api/ideas/:id/:vote): status, decidedAt and, with a
 * reason, the idea's feedback (what learnFromVotes reads). Returns null when the idea does not exist.
 */
export async function applyVote(id: string, vote: (typeof VOTES)[number], feedback?: string | null, now = new Date()) {
  const idea = await db.idea.findUnique({ where: { id } });
  if (!idea) return null;
  const reason = (feedback ?? "").trim().slice(0, 300);
  return db.idea.update({ where: { id }, data: { status: vote, decidedAt: vote === "new" ? null : now, ...(reason ? { feedback: reason } : {}) } });
}

/** The task that turns new feedback into the lab's steering (agents/ideaLab.ts rebuildSteer). */
export const STEER_TASK = "idea_feedback_learn";

/**
 * Jarne's feedback (Jarne, 22 Dec): stored per idea (or general without ideaId); a vote with it goes through applyVote;
 * then the lab's "Jarne wil / wil niet" list is rebuilt in the background (a task, so a failure is retried).
 */
export async function recordFeedback(f: { ideaId?: string | null; text: string; vote?: FeedbackVote | null; source: FeedbackSource; applyVote?: boolean; now?: Date }) {
  const now = f.now ?? new Date();
  const ideaId = f.ideaId ?? null;
  if (ideaId) {
    const idea = await db.idea.findUnique({ where: { id: ideaId }, select: { id: true } });
    if (!idea) throw new Error("Idee niet gevonden");
    if (f.vote && f.applyVote !== false) await applyVote(ideaId, f.vote, f.text, now);
    else if (f.text) await db.idea.update({ where: { id: ideaId }, data: { feedback: f.text.slice(0, 300) } });
  }
  const row = await db.ideaFeedback.create({ data: { ideaId, text: f.text, vote: f.vote ?? null, source: f.source, createdAt: now } });
  await enqueueOnce("scout", STEER_TASK, {}, { maxAttempts: 2 });
  return row;
}

/** What Jarne said before this feature existed, stored once (by a fixed id: safe to run at every start). */
export async function seedFeedback(): Promise<number> {
  let added = 0;
  for (const s of SEED_FEEDBACK) {
    const old = await db.ideaFeedback.findUnique({ where: { id: s.id } });
    if (old) continue;
    await db.ideaFeedback.create({ data: { id: s.id, ideaId: null, text: s.text, vote: null, source: "seed", createdAt: new Date(s.createdAt) } });
    added++;
  }
  return added;
}
