// De Onderzoeker, the pure rules (Jarne, 31 Dec, on a video about a research bot: "kunnen we een … research bot maken").
// Whatever the models say, code decides what is called confirmed: two different sites, both really found by the search.
// Its only goal (Jarne, 31 Dec: "constant ons agency-brein en de bedrijven erin … optimaliseren … hoe we dingen beter,
// professioneler, meer tractie, meer geld … Dat is zijn enige doel"): it picks its own subject several times a day, and what
// it finds becomes work on the Verbeterlijst; what came of it goes into the next question.
import { personalAccountWhy } from "./personalAccounts.js";
import type { Finding } from "./selfImprove.js";

export type Verdict = "klopt" | "klopt niet" | "onduidelijk";
export type PointState = "bevestigd" | "onbevestigd" | "tegengesproken";
export interface Point { claim: string; state: PointState; url: string | null; url2: string | null; note: string }

const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };

export function markPoints(points: { claim: string; url: string }[], verdicts: { n: number; verdict: Verdict; urls: string[]; note: string }[], first: Set<string>, second: Set<string>): Point[] {
  return points.map((p, i) => {
    const v = verdicts.find((x) => x.n === i + 1);
    const url = first.has(p.url) ? p.url : null;
    const found = (v?.urls ?? []).filter((u) => second.has(u));
    // The check often lands on the same site too: the page of another site is the one that counts.
    const url2 = found.find((u) => host(u) !== host(p.url)) ?? found[0] ?? null;
    const state: PointState = v?.verdict === "klopt niet" && url2 ? "tegengesproken" : v?.verdict === "klopt" && url && url2 && host(url) !== host(url2) ? "bevestigd" : "onbevestigd";
    return { claim: p.claim, state, url, url2, note: v?.note ?? "" };
  });
}

/** 1.200, 1,200 and 1200 are the same number; 4.99 and 4,99 too. */
const numbers = (t: string) => (t.match(/\d+(?:[.,]\d+)*/g) ?? []).map((n) => n.replace(/[.,](?=\d{3}(?:\D|$))/g, "").replace(",", "."));

/** Numbers in the answer that no point carries: shown to him as not confirmed. */
export function looseNumbers(answer: string, claims: string[]): string[] {
  const known = new Set(claims.flatMap(numbers));
  return [...new Set(numbers(answer))].filter((n) => !known.has(n));
}

// ---------- its own subjects ----------

export const ANGLES = {
  money: "meer geld: van bezoeker naar betaling, prijs, aanbod, vertrouwen",
  traction: "meer tractie: meer van de juiste mensen, via kanalen die we al hebben",
  quality: "professioneler: wat de besten in dit vak doen en wij nog niet",
  better: "beter en slimmer werken: wat onze agents hier missen, verkeerd doen of dubbel doen",
} as const;
export type Angle = keyof typeof ANGLES;
/** Jarne, 30 Dec: "de enige waar we echt geld mee kunnen verdienen". */
export const FOCUS = ["roadgem", "plotflight", "crash-explainer"];
const PATTERN = [...FOCUS, "brain", ...FOCUS, "other", "brain"];

/** The next subject: the focus businesses two turns out of three, the Brain itself (its holes) twice in nine, then the other one that waited longest. */
export function nextTopic(past: { businessId: string | null; angle?: string; at: string }[], active: string[]): { businessId: string | null; angle: Angle } {
  const last = (b: string | null) => past.filter((p) => p.businessId === b).reduce((m, p) => (p.at > m ? p.at : m), "");
  const turn = PATTERN[past.length % PATTERN.length];
  const others = active.filter((b) => !FOCUS.includes(b)).sort((a, b) => last(a).localeCompare(last(b)));
  const businessId = turn === "brain" ? null : turn === "other" ? others[0] ?? null : active.includes(turn) ? turn : null;
  const angles = Object.keys(ANGLES) as Angle[];
  return { businessId, angle: angles[past.filter((p) => p.businessId === businessId).length % angles.length] };
}

export interface Improvement { title: string; how: string; metric: string; impact: "high" | "medium" | "low"; effort: number; costEur: number }

/** Why this improvement does not become work, or null. Code decides, not the model. */
export function improvementProblem(i: Improvement | null | undefined, points: Pick<Point, "state">[]): string | null {
  if (!i || !i.title.trim() || !i.how.trim()) return "geen concrete verbetering gevonden";
  if (!points.some((p) => p.state === "bevestigd")) return "steunt op geen enkel bevestigd feit";
  if (i.costEur > 20) return "kost meer dan €20: dat beslist Jarne";
  return personalAccountWhy(`${i.title}. ${i.how}`);
}

export interface ResearchedItem { id: string; q: string; at: string; businessId?: string | null; improvement?: Improvement; points?: Point[]; outcome?: { status: "done" | "dropped"; note: string; at: string } }

const WEIGHT = { high: 3, medium: 2, low: 1 };
/** On the list at once: the strongest, oldest first. The rest waits its turn; the research itself never waits for it. */
export const MAX_ON_LIST = 8;

export function researchFindings(items: ResearchedItem[]): Finding[] {
  const open = items.filter((r) => r.improvement && !r.outcome).sort((a, b) => WEIGHT[b.improvement!.impact] - WEIGHT[a.improvement!.impact] || a.at.localeCompare(b.at)).slice(0, MAX_ON_LIST);
  return open.flatMap((r) => (r.improvement ? [{
    key: `research:${r.id}`, source: "research" as const, businessId: r.businessId ?? null,
    title: `Uit onderzoek: ${r.improvement.title}`,
    problem: `Vraag: ${r.q} Bevestigd: ${(r.points ?? []).filter((p) => p.state === "bevestigd").map((p) => p.claim).join(" ")}`,
    fix: `${r.improvement.how} Meet: ${r.improvement.metric}. Past het niet bij de regels of de cijfers, zet het dan op dropped met de reden.`,
    autonomy: "zelf" as const, rule: "Onderzoeker (Jarne, 31 Dec): zijn enige doel is het Brain en de bedrijven beter maken; uitvoeren mag zonder vraag, binnen de bestaande regels",
    impact: r.improvement.impact, impactWhy: `meet ${r.improvement.metric}`, effort: Math.min(3, Math.max(1, Math.round(r.improvement.effort))) as 1 | 2 | 3,
    link: null, data: { researchId: r.id },
  }] : []));
}
