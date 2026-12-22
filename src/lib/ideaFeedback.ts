// Jarne's own words on the idea lab (Jarne, 22 Dec: "bij het Ideeënlab een plek om een antwoord te geven of in te spreken:
// kort uitleggen waarom ik een idee goed of niet goed vind; de agent moet zich daarop aanpassen"). Typed or dictated on the
// dashboard (per idea or general), or /waarom on Telegram. This file is pure (no database, no network): validation, the
// "Jarne wil / Jarne wil niet" list (distilled by the cheap model, with a fallback without one), the text both the
// generator and the critic get, and the held-out calibration items made from his "nee" with a reason.
import type { CalItem } from "./ideaCalibration.js";
import type { Concept, EvidenceLine } from "./ideaLab.js";

export const FEEDBACK_VOTES = ["build", "later", "no"] as const;
export type FeedbackVote = (typeof FEEDBACK_VOTES)[number];
export const FEEDBACK_SOURCES = ["dashboard", "voice", "telegram", "seed"] as const;
export type FeedbackSource = (typeof FEEDBACK_SOURCES)[number];
export const FEEDBACK_MAX = 1500;

export interface FeedbackRow { id: string; ideaId: string | null; text: string; vote: string | null; source: string; createdAt: Date }

/** A POST body ({ text, vote?, source? }) as a clean value; throws a Dutch message when it is wrong. */
export function parseFeedback(raw: unknown): { text: string; vote: FeedbackVote | null; source: FeedbackSource } {
  const b = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const text = typeof b.text === "string" ? b.text.replace(/\s+/g, " ").trim().slice(0, FEEDBACK_MAX) : "";
  const vote = b.vote == null || b.vote === "" ? null : String(b.vote);
  if (vote && !(FEEDBACK_VOTES as readonly string[]).includes(vote)) throw new Error("stem moet build, later of no zijn");
  if (!text && !vote) throw new Error("Schrijf of spreek kort in wat je ervan vindt");
  const source = (FEEDBACK_SOURCES as readonly string[]).includes(String(b.source)) && b.source !== "seed" ? (b.source as FeedbackSource) : "dashboard";
  return { text, vote: vote as FeedbackVote | null, source };
}

/**
 * What Jarne already said elsewhere, stored as general feedback (idempotent by id). 22 Dec, on the Amazon research:
 * no selling on Amazon and no Amazon brand content; 22 Dec, on the open pitches: ideas from search demand, cheap to start.
 */
export const SEED_FEEDBACK: { id: string; text: string; createdAt: string }[] = [
  { id: "seed-2026-12-22-amazon", text: "Geen Amazon-verkoop of Amazon-merkcontent", createdAt: "2026-12-22T12:00:00Z" },
  // 22 Dec, rejecting the open pitches (CLAUDE.md "Ideas from search demand").
  { id: "seed-2026-12-22-demand", text: "Niet zoveel goede ideeën; de interessante waren te duur om te starten. Ideeën moeten uit zoekvraag komen: veel zoekopdrachten of vragen, weinig goede antwoorden.", createdAt: "2026-12-22T16:00:00Z" },
];

/** The distilled steering: what Jarne wants and does not want, in his terms. */
export interface JarneSteer {
  at: string;
  wants: string[];
  wantsNot: string[];
  /** How many feedback rows it was built from, and the newest one's time (rebuilt when newer feedback exists). */
  basedOn: number;
  lastFeedbackAt: string | null;
  /** "model" (the cheap model distilled it) or "rules" (fallback without a model: his words as they are). */
  by: "model" | "rules";
}

const NEG = /\b(geen|niet|nooit|minder|stop|weg met|no|not|never|less|avoid|vermijd)\b/i;
const cut = (s: string, n: number) => { const t = s.replace(/\s+/g, " ").trim(); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };

/** One feedback row as a line for a prompt: which idea, his vote, his words. */
export function feedbackLine(f: Pick<FeedbackRow, "text" | "vote" | "createdAt">, ideaTitle?: string | null): string {
  const v = f.vote === "build" ? "BOUWEN" : f.vote === "no" ? "NEE" : f.vote === "later" ? "LATER" : null;
  const on = ideaTitle ? `over "${cut(ideaTitle, 80)}"` : "algemeen";
  return `${f.createdAt.toISOString().slice(0, 10)} ${on}${v ? ` (${v})` : ""}: ${cut(f.text || "(geen uitleg)", 300)}`;
}

/**
 * Without a model (daily cap reached, an error): his words as they are. A "nee" or a general sentence with a negation
 * goes to "wil niet", a "bouwen" or any other general sentence to "wil". A "later" alone teaches nothing.
 */
export function fallbackSteer(rows: (FeedbackRow & { ideaTitle?: string | null })[], now = new Date()): JarneSteer {
  const wants: string[] = [];
  const wantsNot: string[] = [];
  for (const f of [...rows].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())) {
    if (!f.text.trim()) continue;
    const about = f.ideaTitle ? ` (over "${cut(f.ideaTitle, 60)}")` : "";
    const line = `${cut(f.text, 200)}${about}`;
    if (f.vote === "no" || (!f.ideaId && f.vote == null && NEG.test(f.text))) wantsNot.push(line);
    else if (f.vote === "build" || !f.ideaId) wants.push(line);
    else if (f.vote == null) (NEG.test(f.text) ? wantsNot : wants).push(line);
  }
  const newest = rows.reduce<Date | null>((a, r) => (!a || r.createdAt > a ? r.createdAt : a), null);
  return { at: now.toISOString(), wants: wants.slice(0, 12), wantsNot: wantsNot.slice(0, 12), basedOn: rows.length, lastFeedbackAt: newest?.toISOString() ?? null, by: "rules" };
}

/** Cleans what the model returned: short, unique lines, at most 12 a side. */
export function cleanSteer(r: { wants: string[]; wantsNot: string[] }, rows: FeedbackRow[], now = new Date()): JarneSteer {
  const uniq = (xs: string[]) => [...new Set(xs.map((x) => cut(String(x), 220)).filter((x) => x.length > 3))].slice(0, 12);
  const newest = rows.reduce<Date | null>((a, x) => (!a || x.createdAt > a ? x.createdAt : a), null);
  return { at: now.toISOString(), wants: uniq(r.wants), wantsNot: uniq(r.wantsNot), basedOn: rows.length, lastFeedbackAt: newest?.toISOString() ?? null, by: "model" };
}

/** Whether the stored steering misses feedback that came in after it was built. */
export function steerStale(steer: JarneSteer | null, rows: Pick<FeedbackRow, "createdAt">[]): boolean {
  if (!rows.length) return false;
  if (!steer) return true;
  const newest = rows.reduce((a, r) => Math.max(a, r.createdAt.getTime()), 0);
  return steer.basedOn !== rows.length || !steer.lastFeedbackAt || newest > new Date(steer.lastFeedbackAt).getTime();
}

export const STEER_SYSTEM =
  "You distil what Jarne (the founder) said about business ideas into two short lists in Dutch: what he wants (\"Jarne wil\") and what he does not want " +
  "(\"Jarne wil niet\"). Use only what he said; generalise one level (from one idea to the kind of idea) but never beyond his words. Newer words beat older ones " +
  "when they conflict. Each line max 25 words, concrete (buyer, product kind, channel, price level), no duplicates, at most 10 per list.";

/**
 * The block every generator and critic prompt gets, highest weight after the hard rules: the distilled lists plus his
 * newest words verbatim (so a fresh remark steers the next run even before the list is rebuilt).
 */
export function steerBlock(steer: JarneSteer | null, recent: string[] = []): string {
  if (!steer && !recent.length) return "";
  const list = (xs: string[]) => xs.map((x) => `- ${x}`).join("\n");
  const parts = ["Jarne's own feedback on earlier ideas (HIGHEST WEIGHT after the hard rules: it overrides learned taste and coach notes; " +
    "an idea that goes against \"Jarne wil niet\" must be dropped or scored basic, one that matches \"Jarne wil\" deserves the benefit of the doubt):"];
  if (steer?.wants.length) parts.push(`Jarne wil:\n${list(steer.wants)}`);
  if (steer?.wantsNot.length) parts.push(`Jarne wil niet:\n${list(steer.wantsNot)}`);
  if (recent.length) parts.push(`His newest words (verbatim):\n${list(recent.slice(0, 8))}`);
  return parts.join("\n");
}

/**
 * His "nee" with a reason on a pitched idea becomes a held-out "must fail" item of the critic's calibration set, so the
 * weekly check shows whether the critic now rejects that kind of idea too. Newest first, at most `max`.
 */
export function feedbackCalibrationItems(
  rows: { feedback: FeedbackRow; title: string; concept: Concept | null; summary?: string | null; money?: string | null; evidence: EvidenceLine[] }[],
  max = 6,
): CalItem[] {
  const seen = new Set<string>();
  const out: CalItem[] = [];
  for (const r of [...rows].sort((a, b) => b.feedback.createdAt.getTime() - a.feedback.createdAt.getTime())) {
    const f = r.feedback;
    if (f.vote !== "no" || !f.text.trim() || !f.ideaId || seen.has(f.ideaId)) continue;
    seen.add(f.ideaId);
    const concept: Concept = r.concept ?? {
      title: r.title, oneLiner: cut(r.summary ?? r.title, 200), sells: cut(r.summary ?? r.title, 200), buyer: "-", price: cut(r.money ?? "-", 80),
      firstBuyers: "-", advantage: "-", whyNotObvious: "-", sector: "-", evidenceUrls: [],
    };
    out.push({
      key: `jarne-no-${f.ideaId}`, expect: "fail", anchor: false,
      source: `Jarne zei nee op ${f.createdAt.toISOString().slice(0, 10)}: "${cut(f.text, 160)}"`,
      concept: { ...concept, evidenceUrls: concept.evidenceUrls ?? [] }, evidence: r.evidence,
    });
    if (out.length >= max) break;
  }
  return out;
}

/** The dashboard link for spoken or typed feedback (the Ideeën page; "?idea=" opens that idea's box). */
export const feedbackLink = (publicUrl: string, ideaId?: string) =>
  `${publicUrl.replace(/\/$/, "")}/dashboard/#ideas${ideaId ? `?idea=${encodeURIComponent(ideaId)}` : ""}`;
