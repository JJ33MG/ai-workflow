// Crash Explainer, Verbeterlijst crash:no-replies (22 Dec: 53 mails in 14 days, 0 replies, 0 orders; fix named there:
// "het aanbod met een gratis voorbeeld vooraan zetten", A/B inside the existing checks). A measured A/B of the first
// e-mail to injury firms, run by the drafting itself (lib/crashExplainer.ts draftEmails) and recorded as an experiment
// on the crash agent's learning loop (Experiment without asking, Jarne 22 Dec). Pure: no database, no model.
//   A = the current mail (v2, 21 Dec: their moment at the adjuster, the matching demo, $390 in 72 hours).
//   B = v3: leads with the free preview that already exists on crashexplainer.com ("Send me a free preview first",
//       first order only: a still from their own crash within 24 hours, pay only to go ahead). Not a free video: the
//       studio offers no free animation, so B never promises one (honesty; draftStyleIssues "v3").
// Why B (evidence, searched 17-21 Dec, sources in lib/crashMail.ts): an interest question beats a meeting ask; risk
// reversal that really exists lowers the cost of a yes; first touches without links reply better (B still has none:
// the order form link follows a yes).
// The rule is fixed before the first mail: arms stable per lead (armOf on experiment + lead), each arm needs 60 first
// mails sent 3+ days ago; B wins with 2+ replies and 1.5x A's replies per 100 mails, A the same way; otherwise the
// test runs on to 120 per arm, then positive replies, replies and orders decide in that order, and a full tie keeps A.
import { draftVariant, type DraftVariant } from "./crashMail.js";
import { armOf } from "./experiments.js";

export const SAMPLE_AB = {
  agentId: "crash-explainer",
  lessonKey: "taste-crash-sample-first",
  title: "Mailtest: gratis preview vooraan (B) tegen de huidige mail (A)",
  /** Each arm needs this many first mails sent at least `matureDays` ago before the rule may decide. */
  minPerArm: 60,
  /** Without a clear winner at minPerArm the test runs on to this many per arm, then the tie-breaks decide. */
  extendTo: 120,
  matureDays: 3,
  /** A winner needs at least this many replies and this multiple of the other arm's replies per 100 mails. */
  minReplies: 2,
  minLift: 1.5,
  variants: { A: "v2", B: "v3" } as const,
};
export type AbArm = "A" | "B";

/** The experiment as it is stored once (LearnExperiment), with its hypothesis, metric, end condition and decision rule. */
export function sampleAbExperiment(now: Date) {
  return {
    agentId: SAMPLE_AB.agentId,
    title: SAMPLE_AB.title,
    hypothesis: "Letselschadekantoren antwoorden vaker als de mail begint met een gratis preview uit hun eigen zaak (een still binnen 24 uur, eerste zaak, betalen alleen als ze verder willen) dan met de huidige mail (hun moment bij de adjuster + demo).",
    action: "De helft van de nieuwe letselschadeleads (vast per lead) krijgt variant B (v3, gratis preview vooraan), de andere helft A (v2, huidige mail); elke bestaande controle blijft (adrescontrole, stijl, compliance, opt-out).",
    metric: "reply_pct_14d",
    better: "up",
    minLiftPct: Math.round((SAMPLE_AB.minLift - 1) * 100),
    durationDays: 14,
    lever: "mail_copy",
    variants: ["B (v3): gratis preview-still uit hun eigen zaak binnen 24 uur vooraan; vraag: 'Want the link to send one case?'"],
    autonomous: true,
    execution: "auto",
    decidedBy: "zelf (binnen de regels)",
    status: "running",
    approvedAt: now,
    startedAt: now,
    measureAfter: null,
    lessonKey: SAMPLE_AB.lessonKey,
    lessonRule: "Bij letselschadekantoren de gratis preview uit hun eigen zaak vooraan zetten: dat geeft meer antwoorden dan de demo.",
    evidenceUrls: ["https://www.gong.io/blog/avoid-this-tempting-cold-email-mistake-at-all-costs", "https://instantly.ai/cold-email-benchmark-report-2026", "https://crashexplainer.com/"],
    conditions: [
      `Einde: elke variant ${SAMPLE_AB.minPerArm} eerste mails verstuurd die minstens ${SAMPLE_AB.matureDays} dagen oud zijn`,
      `Meetgetal: antwoorden per 100 mails per variant (ook op de opvolgmail), plus positieve antwoorden en bestellingen`,
      `Beslisregel: B wint met minstens ${SAMPLE_AB.minReplies} antwoorden en ${String(SAMPLE_AB.minLift).replace(".", ",")}x de antwoorden per 100 van A (A net zo); anders door tot ${SAMPLE_AB.extendTo} per variant, dan beslissen positieve antwoorden, dan antwoorden, dan bestellingen; gelijk = A blijft`,
    ],
  };
}

/** Which mail a lead gets: the old v1/v2 split before the test, its arm while it runs, the winner after it. */
export function sampleChoice(leadId: string, exp: { id: string; status: string } | null): { variant: DraftVariant; experimentArm: string | null } {
  if (!exp) return { variant: draftVariant(leadId), experimentArm: null };
  if (exp.status === "running") {
    const arm = armOf(exp.id, leadId);
    return { variant: arm === "test" ? SAMPLE_AB.variants.B : SAMPLE_AB.variants.A, experimentArm: `${exp.id}:${arm}` };
  }
  return { variant: exp.status === "kept" ? SAMPLE_AB.variants.B : SAMPLE_AB.variants.A, experimentArm: null };
}
export const armOfExperimentArm = (experimentArm: string | null | undefined): AbArm | null =>
  experimentArm?.endsWith(":test") ? "B" : experimentArm?.endsWith(":control") ? "A" : null;

// ------------------------------------------------------------------ positive replies
export type ReplyTone = "positive" | "negative" | "neutral";
/** The reply's own words: the lines before the quoted original (">", "On ... wrote:", "Original Message", "From:"). */
export function ownWords(text: string): string {
  const out: string[] = [];
  for (const l of text.replace(/\r/g, "").split("\n")) {
    if (/^\s*>/.test(l) || /^\s*On\b.*\bwrote:?\s*$/i.test(l) || /-{2,}\s*Original Message/i.test(l) || /^\s*From:\s/i.test(l)) break;
    out.push(l);
  }
  return out.join(" ").replace(/\s+/g, " ").trim().slice(0, 800);
}
const NEGATIVE = /\b(not interested|no,? thank(s| you)|please remove|remove (us|me)|take (us|me) off|unsubscribe|do not (e-?mail|contact)|don'?t (e-?mail|contact)|stop (e-?mailing|contacting)|not a (good )?fit|(we'?re|we are) (all )?set|no need|we (do not|don'?t) (need|use))\b/i;
const POSITIVE = /\b(yes|yeah|sure|interested|please send|send (it|the link|me|us|over)|sounds (good|great|interesting)|tell me more|more info(rmation)?|how much|pricing|what('?s| is| are) (the|your) (cost|price|rate)s?|happy to|go ahead|let'?s (talk|do|try))\b/i;
/** A reply read by rule (no model): negative wins over positive, so "no thanks, not interested" never counts as a yes. */
export function replyTone(text: string): ReplyTone {
  const t = ownWords(text);
  if (NEGATIVE.test(t)) return "negative";
  return POSITIVE.test(t) ? "positive" : "neutral";
}
export const TONE_PREFIX = "tone:";

// ------------------------------------------------------------------ the numbers per arm
export interface AbRow { arm: AbArm; sentAt: Date; replied: boolean; positive: boolean; ordered: boolean }
export interface ArmStats { sent: number; matured: number; replies: number; positive: number; orders: number; per100: number | null; positivePer100: number | null }
const per100 = (n: number, d: number) => (d ? Math.round((n / d) * 1000) / 10 : null);

/** Per arm: first mails sent, those old enough for an answer (matureDays), and replies/positive/orders among those. */
export function abStats(rows: AbRow[], now: Date): Record<AbArm, ArmStats> {
  const one = (arm: AbArm): ArmStats => {
    const all = rows.filter((r) => r.arm === arm);
    const m = all.filter((r) => now.getTime() - r.sentAt.getTime() >= SAMPLE_AB.matureDays * 86_400_000);
    const replies = m.filter((r) => r.replied).length, positive = m.filter((r) => r.positive).length;
    return { sent: all.length, matured: m.length, replies, positive, orders: m.filter((r) => r.ordered).length, per100: per100(replies, m.length), positivePer100: per100(positive, m.length) };
  };
  return { A: one("A"), B: one("B") };
}

export interface AbDecision { done: boolean; winner: AbArm | null; extended?: boolean; why: string }
const rate = (s: ArmStats) => (s.matured ? s.replies / s.matured : 0);
const beats = (x: ArmStats, y: ArmStats) => x.replies >= SAMPLE_AB.minReplies && rate(x) >= SAMPLE_AB.minLift * rate(y) && rate(x) > rate(y);
const line = (s: Record<AbArm, ArmStats>) => `A ${s.A.replies}/${s.A.matured} (${s.A.per100 ?? 0} per 100), B ${s.B.replies}/${s.B.matured} (${s.B.per100 ?? 0} per 100)`;

/** The decision rule (see the header): never earlier than minPerArm mature mails per arm. */
export function abDecision(s: Record<AbArm, ArmStats>): AbDecision {
  const { minPerArm, extendTo } = SAMPLE_AB;
  if (s.A.matured < minPerArm || s.B.matured < minPerArm) return { done: false, winner: null, why: `wacht op ${minPerArm} per variant: A ${Math.min(s.A.matured, minPerArm)}/${minPerArm}, B ${Math.min(s.B.matured, minPerArm)}/${minPerArm} verstuurd (≥${SAMPLE_AB.matureDays} dagen oud)` };
  if (beats(s.B, s.A)) return { done: true, winner: "B", why: `B wint: ${line(s)}` };
  if (beats(s.A, s.B)) return { done: true, winner: "A", why: `A wint: ${line(s)}` };
  if (s.A.matured < extendTo || s.B.matured < extendTo) return { done: false, extended: true, winner: null, why: `geen duidelijk verschil (${line(s)}): loopt door tot ${extendTo} per variant` };
  for (const [k, label] of [["positive", "positieve antwoorden"], ["replies", "antwoorden"], ["orders", "bestellingen"]] as const) {
    if (s.A[k] !== s.B[k]) { const w: AbArm = s.B[k] > s.A[k] ? "B" : "A"; return { done: true, winner: w, why: `${w} wint op ${label} (A ${s.A[k]}, B ${s.B[k]}) na ${extendTo} per variant; ${line(s)}` }; }
  }
  return { done: true, winner: "A", why: `gelijk na ${extendTo} per variant (${line(s)}): de huidige mail (A) blijft` };
}
