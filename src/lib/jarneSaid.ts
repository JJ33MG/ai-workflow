// "Wat zei Jarne al?" (Jarne, 17 Dec: "als ze niet weten wat mijn mening is, alles van vroeger teruglezen en opzoeken"):
// everything Jarne decided or said that the Brain stores, as dated quotes, searched with BM25 (lib/selfImprove.ts; no paid
// API): his dated rules (CLAUDE.md and the notes in docs/brein, lib/breinNotes.ts), docs/werklijst.md, his decisions on approvals (not the ones auto-approved after the
// check), ideas with his status or feedback, lessons that cite him, Overleg decisions and his own Overleg words, the calendar, his feedback on the idea lab (22 Dec).
import { readFile } from "node:fs/promises";
import path from "node:path";
import { db, getSetting } from "../db.js";
import { readNotes, ruleDocs } from "./breinNotes.js";
import type { CalendarEntry } from "./calendar.js";
import { dayKey } from "./learningLoop.js";
import { type JarneDoc, type Precedent, cut, parseWerklijst, precedentLine, searchPrecedents, tokens } from "./selfImprove.js";

const DAY = 86_400_000;
let corpusCache: { at: number; docs: JarneDoc[] } | null = null;
const ROOT = path.resolve(".");

/** Everything Jarne decided or said that the Brain stores, as dated quotes. Cached 10 minutes. */
export async function jarneCorpus(now = new Date(), o: { root?: string; fresh?: boolean } = {}): Promise<JarneDoc[]> {
  if (!o.fresh && !o.root && corpusCache && now.getTime() - corpusCache.at < 10 * 60_000) return corpusCache.docs;
  const root = o.root ?? ROOT;
  const read = (f: string) => readFile(path.join(root, f), "utf8").catch(() => "");
  const since = new Date(now.getTime() - 120 * DAY);
  const [werk, approvals, ideas, lessons, ideaLessons, threads, msgs, calendar, feedback] = await Promise.all([
    read("docs/werklijst.md"),
    db.approval.findMany({ where: { status: { in: ["approved", "executed", "rejected", "failed"] }, decidedAt: { gte: since } }, orderBy: { decidedAt: "desc" }, take: 400, select: { id: true, title: true, details: true, status: true, decidedAt: true, payload: true } }),
    db.idea.findMany({ where: { OR: [{ feedback: { not: null } }, { status: { in: ["build", "later", "no", "done"] } }] }, orderBy: { createdAt: "desc" }, take: 300, select: { id: true, title: true, status: true, feedback: true, decidedAt: true, createdAt: true } }),
    db.learnLesson.findMany({ where: { why: { contains: "Jarne", mode: "insensitive" }, status: { not: "dropped" }, kind: { not: "hard" } }, take: 300, select: { agentId: true, rule: true, why: true, createdAt: true } }),
    db.ideaLesson.findMany({ where: { why: { contains: "Jarne", mode: "insensitive" }, status: { not: "dropped" }, kind: { not: "hard" } }, take: 200, select: { key: true, rule: true, why: true, createdAt: true } }),
    db.councilThread.findMany({ where: { decidedAt: { not: null } }, orderBy: { decidedAt: "desc" }, take: 200, select: { id: true, topic: true, decision: true, decidedAt: true } }),
    db.councilMessage.findMany({ where: { author: "jarne" }, orderBy: { createdAt: "desc" }, take: 200, select: { threadId: true, text: true, createdAt: true } }),
    getSetting<CalendarEntry[]>("calendar.entries"),
    // His own words on the idea lab (22 Dec), typed, dictated or /waarom.
    db.ideaFeedback.findMany({ where: { text: { not: "" } }, orderBy: { createdAt: "desc" }, take: 300, select: { id: true, ideaId: true, text: true, vote: true, createdAt: true } }),
  ]);
  const fbTitles = new Map((await db.idea.findMany({ where: { id: { in: [...new Set(feedback.map((f) => f.ideaId).filter((x): x is string => !!x))] } }, select: { id: true, title: true } })).map((i) => [i.id, i.title]));
  const day = (d: Date | null | undefined) => (d ? dayKey(d) : null);
  const NL: Record<string, string> = { approved: "keurde goed", executed: "keurde goed", failed: "keurde goed (mislukt)", rejected: "wees af" };
  const docs: JarneDoc[] = [
    ...ruleDocs(now, readNotes(root)),
    ...parseWerklijst(werk, now),
    // Auto-approved after the check is the Brain's own decision, not Jarne's.
    ...approvals.filter((a) => !(a.payload as Record<string, unknown> | null)?.autoCheck).map((a) => ({ source: "approval" as const, date: day(a.decidedAt), quote: cut(`Jarne ${NL[a.status] ?? a.status}: ${a.title}. ${a.details}`, 400), ref: a.id })),
    ...ideas.map((i) => ({ source: "idea" as const, date: day(i.decidedAt ?? i.createdAt), quote: cut(`Idee "${i.title}": ${i.status}${i.feedback ? `. Jarne: ${i.feedback}` : ""}`, 400), ref: i.id })),
    ...lessons.map((l) => ({ source: "lesson" as const, date: day(l.createdAt), quote: cut(`${l.rule} (${l.why})`, 400), ref: l.agentId })),
    ...ideaLessons.map((l) => ({ source: "lesson" as const, date: day(l.createdAt), quote: cut(`${l.rule} (${l.why})`, 400), ref: l.key })),
    ...threads.map((t) => {
      const d = (t.decision ?? {}) as { summary?: string; jarne?: string; guidance?: string; category?: string };
      return { t, d };
    }).filter(({ d }) => d.jarne || d.category === "guidance").map(({ t, d }) => ({
      source: "overleg" as const, date: day(t.decidedAt),
      quote: cut(`${d.jarne === "approved" ? "Jarne keurde goed" : d.jarne === "rejected" ? "Jarne wees af" : "Besluit"}: ${t.topic}. ${d.summary ?? ""}${d.guidance ? ` Richtlijn: ${d.guidance}` : ""}`, 400), ref: t.id,
    })),
    ...msgs.filter((m) => m.text.length > 15).map((m) => ({ source: "overleg" as const, date: day(m.createdAt), quote: cut(`Jarne: ${m.text}`, 400), ref: m.threadId })),
    ...feedback.map((f) => ({ source: "idea" as const, date: day(f.createdAt), ref: f.ideaId ?? f.id,
      quote: cut(f.ideaId ? `Jarne over idee "${fbTitles.get(f.ideaId) ?? "?"}"${f.vote ? ` (${f.vote})` : ""}: ${f.text}` : `Jarne over het Ideeënlab: ${f.text}`, 400) })),
    ...(calendar ?? []).map((e) => ({ source: "calendar" as const, date: e.date, quote: cut(`${e.business}: ${e.text}`, 300), ref: e.id })),
  ];
  if (!o.root) corpusCache = { at: now.getTime(), docs };
  return docs;
}

/** The top matches for a question or an item, with date and quote. */
export async function whatJarneSaid(query: string, o: { now?: Date; k?: number; root?: string; fresh?: boolean } = {}): Promise<Precedent[]> {
  const docs = await jarneCorpus(o.now ?? new Date(), { root: o.root, fresh: o.fresh });
  return searchPrecedents(query, docs, { k: o.k ?? 3, minTerms: 2 });
}

/**
 * For requestApproval: at most one strong line ("Jarne zei eerder (…): …"), never an error. Strong = at least 3 different
 * words of the question and at least 40% of them in one of his quotes.
 */
export async function precedentFor(title: string, details: string, now = new Date()): Promise<(Precedent & { line: string })[]> {
  try {
    const q = `${title} ${details.slice(0, 400)}`;
    const words = new Set(tokens(q));
    const docs = await jarneCorpus(now);
    return searchPrecedents(q, docs, { k: 1, minTerms: Math.max(3, Math.ceil(words.size * 0.4)), minScore: 6 }).map((p) => ({ ...p, line: precedentLine(p, 200) }));
  } catch {
    return [];
  }
}

/** Forget the cached corpus (tests, or after a rule changed). */
export const resetJarneCorpus = () => { corpusCache = null; };
