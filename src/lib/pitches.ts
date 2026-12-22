// Pitches (Jarne, 14 Dec): richer ideas than Scout's short card, written in full (by Claude in a session) and posted
// through POST /api/ideas. They are ideas with origin "pitch": same Ja / Nee / Later, same Ideeën page, and they reach
// Telegram through queueIdea, so the quiet hours and the daily cap still apply.
import type { Prisma } from "@prisma/client";
import { db } from "../db.js";
import type { IdeaDemand } from "./demandGaps.js";
import { IDEA_KINDS, PITCH_MAX } from "./ideas.js";
import { queueIdea } from "./notify.js";

export interface PitchInput {
  kind: string;
  origin: "pitch";
  title: string;
  summary: string;
  whyNow: string;
  money: string;
  cost: string;
  effort: string;
  firstStep: string;
  risks: string;
  outsideBox: boolean;
  sources: { url: string; title?: string }[];
  body: string | null;
  /** Idea lab (22 Dec): the demand gaps it starts from and its start cost, shown on the Ideeën card. */
  demand?: IdeaDemand | null;
}

const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

/** Validates a POST /api/ideas body. Throws a Dutch message on a wrong value. */
export function parsePitch(raw: unknown): PitchInput {
  const b = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const title = str(b.title, 120);
  if (!title) throw new Error("Geef een titel");
  const body = typeof b.body === "string" && b.body.trim() ? b.body.trim() : null;
  if (body && body.length > PITCH_MAX) throw new Error(`body is te lang voor Telegram (max ${PITCH_MAX} tekens)`);
  const summary = str(b.summary, 2000) || (body ? body.slice(0, 300) : "");
  if (!summary) throw new Error("Geef een summary of een body");
  const kind = b.kind == null ? "new_business" : String(b.kind);
  if (!(IDEA_KINDS as readonly string[]).includes(kind)) throw new Error(`kind moet een van ${IDEA_KINDS.join(", ")} zijn`);
  const sources = (Array.isArray(b.sources) ? b.sources : [])
    .filter((s): s is { url: string; title?: unknown } => !!s && typeof s === "object" && typeof (s as { url?: unknown }).url === "string" && /^https?:\/\//.test((s as { url: string }).url))
    .slice(0, 10)
    .map((s) => ({ url: s.url.slice(0, 500), ...(typeof s.title === "string" && s.title ? { title: s.title.slice(0, 200) } : {}) }));
  return {
    kind,
    origin: "pitch",
    title,
    summary,
    whyNow: str(b.whyNow, 2000),
    money: str(b.money, 2000),
    cost: str(b.cost, 1000),
    effort: str(b.effort, 100),
    firstStep: str(b.firstStep, 2000),
    risks: str(b.risks, 2000),
    outsideBox: b.outsideBox === true,
    sources,
    body,
  };
}

/** Stores the pitch as a new idea and queues it for Telegram (sent by the tick outside the quiet hours, within the cap). */
export async function createPitch(p: PitchInput, now = new Date()) {
  const { demand, ...rest } = p;
  const idea = await db.idea.create({ data: { ...rest, ...(demand ? { demand: demand as unknown as Prisma.InputJsonValue } : {}) } });
  await queueIdea(idea.id, now);
  return idea;
}
