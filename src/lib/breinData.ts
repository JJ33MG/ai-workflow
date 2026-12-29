// The second brain's data (Jarne, 29 Dec): everything worth finding again, each linked to its business: his rules and
// decisions (jarneSaid.ts), his thoughts (BreinNote), and what the agents learned or decided: lessons kept or dropped,
// finished tests, how each Overleg ended (also "niet doen"). Reads only; no model call. Rules and shaping: lib/brein.ts.
// `breinText` is what the prompts use: it never fails a job (an error gives the empty text).
import { db } from "../db.js";
import { type Answer, type Brein, type BreinDoc, ask, breinFor, businessesIn, ruleItems, ruleSearchDocs, type RuleItem } from "./brein.js";
import { type BreinNote as Note, readNotes } from "./breinNotes.js";
import { costBusinessId } from "./costBusiness.js";
import { jarneCorpus } from "./jarneSaid.js";
import { dayKey, loopAgent } from "./learningLoop.js";
import { councilMember } from "./overleg.js";
import { cut } from "./selfImprove.js";

const TTL = 10 * 60_000;
export interface BreinState { at: number; notes: Note[]; items: RuleItem[]; docs: BreinDoc[] }
let cache: BreinState | null = null;
let loading: Promise<BreinState> | null = null;
/** Forget what was read (a new thought, tests). */
export const resetBrein = () => { cache = null; loading = null; };

const agentBusiness = (id: string) => loopAgent(id)?.businessId ?? councilMember(id)?.businessId ?? null;
const one = (b: string | null | undefined) => { const id = costBusinessId(b); return id ? [id] : []; };
const KIND = { werklijst: "taak", approval: "besluit", idea: "besluit", overleg: "gedachte", calendar: "kalender" } as const;
const LINK = { werklijst: "#docs", approval: "#decisions", idea: "#ideas", calendar: "#calendar" } as const;

async function load(now: Date): Promise<BreinState> {
  const notes = readNotes();
  const since = new Date(now.getTime() - 180 * 86_400_000);
  const [said, lessons, tests, threads, thoughts] = await Promise.all([
    jarneCorpus(now),
    db.learnLesson.findMany({ where: { status: { in: ["kept", "dropped"] }, kind: { not: "hard" }, updatedAt: { gte: since } }, orderBy: { updatedAt: "desc" }, take: 400 }),
    db.learnExperiment.findMany({ where: { measuredAt: { not: null, gte: since } }, orderBy: { measuredAt: "desc" }, take: 300 }),
    db.councilThread.findMany({ where: { decidedAt: { gte: since } }, orderBy: { decidedAt: "desc" }, take: 300, select: { id: true, topic: true, decision: true, decidedAt: true, businessIds: true } }),
    db.breinNote.findMany({ where: { status: { not: "weg" } }, orderBy: { createdAt: "desc" }, take: 500 }),
  ]);
  const docs: BreinDoc[] = [
    ...ruleSearchDocs(notes, now),
    // His other words. Rules, lessons and Overleg endings come from their own source here, with their business.
    ...said.flatMap((d, i): BreinDoc[] => {
      if (d.source === "claude.md" || d.source === "lesson" || d.source === "test" || d.source === "gedachte") return [];
      if (d.source === "overleg" && !d.quote.startsWith("Jarne: ")) return [];
      const cal = d.source === "calendar" ? one(d.quote.split(":")[0]) : [];
      return [{ ...d, id: `${d.source}:${d.ref ?? i}:${i}`, kind: KIND[d.source], business: cal.length ? cal : businessesIn(d.quote), said: d.source !== "calendar" && /Jarne/.test(d.quote),
        link: d.source === "overleg" ? `#overleg?thread=${encodeURIComponent(d.ref ?? "")}` : LINK[d.source] }];
    }),
    ...lessons.map((l): BreinDoc => ({ id: `les:${l.id}`, source: "lesson", kind: "les", said: false, agentId: l.agentId, ref: l.agentId, business: one(agentBusiness(l.agentId)), link: "#experiments",
      date: dayKey((l.status === "kept" ? l.keptAt : l.droppedAt) ?? l.updatedAt), status: l.status === "kept" ? "bewezen" : "werkt niet", quote: cut(`${l.rule}${l.why ? ` (${l.why})` : ""}`, 400) })),
    ...tests.map((t): BreinDoc => ({ id: `test:${t.id}`, source: "test", kind: "test", said: false, agentId: t.agentId, ref: t.agentId, business: one(agentBusiness(t.agentId)), link: "#experiments",
      date: dayKey(t.measuredAt!), status: t.status === "kept" ? "gelukt" : t.status === "dropped" ? "niet gelukt" : "gemeten", quote: cut(`${t.title}: ${t.verdict ?? (t.liftPct != null ? `${Math.round(t.liftPct)}%` : "gemeten")}`, 400) })),
    ...threads.flatMap((t): BreinDoc[] => {
      const d = (t.decision ?? {}) as { summary?: string; guidance?: string; reason?: string; category?: string; jarne?: string; outcome?: { type?: string; reason?: string; verdict?: string } };
      if (!d.summary && !d.guidance) return [];
      const no = d.outcome?.type === "niet-doen" || d.category === "none";
      return [{ id: `overleg:${t.id}`, source: "overleg", kind: "besluit", said: Boolean(d.jarne), ref: t.id, date: dayKey(t.decidedAt!), business: t.businessIds.flatMap(one),
        link: `#overleg?thread=${encodeURIComponent(t.id)}`, status: no ? "niet doen" : d.outcome?.type === "experiment" ? "test loopt of klaar" : null,
        quote: cut(`${d.jarne === "approved" ? "Jarne keurde goed: " : d.jarne === "rejected" ? "Jarne wees af: " : ""}${t.topic}. ${d.summary ?? ""}${no && d.reason ? ` Reden: ${d.reason}` : ""}${d.guidance ? ` ${d.guidance}` : ""}${d.outcome?.verdict ? ` Uitslag: ${d.outcome.verdict}` : ""}`, 400) }];
    }),
    ...thoughts.map((n): BreinDoc => ({ id: `gedachte:${n.id}`, source: "gedachte", kind: "gedachte", said: true, ref: n.id, date: dayKey(n.createdAt), business: one(n.businessId), link: "#brein", quote: cut(n.text, 600) })),
  ];
  return { at: now.getTime(), notes, items: ruleItems(notes, now), docs };
}

/** Everything, read at most once per 10 minutes. */
export async function breinState(now = new Date()): Promise<BreinState> {
  if (cache && Math.abs(now.getTime() - cache.at) < TTL) return cache;
  loading ??= load(now).then((s) => (cache = s)).finally(() => { loading = null; });
  return loading;
}

/** What an agent reads about its business. `question`: a chat message or a topic. Empty when anything goes wrong. */
export async function breinText(o: { agentId: string | null; businessId?: string | null; question?: string; now?: Date; maxChars?: number; own?: boolean }): Promise<Brein> {
  try {
    const now = o.now ?? new Date();
    const s = await breinState(now);
    const businessId = costBusinessId(o.businessId ?? (o.agentId ? agentBusiness(o.agentId) : null));
    return breinFor({ ...o, businessId, now, items: s.items, docs: s.docs });
  } catch {
    return { stable: "", moment: "", text: "" };
  }
}

/** "Vraag het": the best matching rules, decisions and lessons. */
export async function breinAsk(question: string, o: { k?: number; businessId?: string | null; now?: Date } = {}): Promise<Answer[]> {
  const now = o.now ?? new Date();
  return ask(question, (await breinState(now)).docs, { k: o.k ?? 5, businessId: o.businessId, now });
}
