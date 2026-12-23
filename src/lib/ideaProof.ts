// Targeted proof per candidate (23 Dec). The keep-going mode ran 80+ candidates in one night and none passed: 19 of 20
// fell on "onbewezen vraag" because every candidate had to cite an unanswered question from one generic bank (a
// landscaper idea citing a gas-line question, a pet-sitter idea citing an HN hiring thread) and money proof that was
// about something else. The critic was right. This module holds the pure parts of the fix, which never lowers a gate:
//   - which gates are about evidence only (the candidate may still earn its proof) and which are hard;
//   - a cited demand gap must be of the candidate's own market, or the generator says in one line why it fits;
//   - the generic content-service shape needs a named mechanism, data asset or channel;
//   - the most promising candidates that fail ONLY on evidence get one targeted payment-proof search each (who already
//     pays for a similar result: competitor prices, marketplace listings with sales, priced gigs or job posts, search
//     demand for the exact problem); only URLs the search really returned are kept, and the same critic judges again.
// Pure: no database, no network.
import { type Concept, MIN, SCORE_DIMS, type Scores, WEIGHTS, normalizeUrl } from "./ideaLab.js";
import { GENERIC_SERVICE_RE, LEGAL_MARKET, MARKETS, gapMarkets, marketOf } from "./ideaDiversity.js";

/** Gates a candidate can still fix with proof; every other gate is final for the round. */
export const EVIDENCE_GATES = [
  "onbewezen vraag", "geen bewijs uit de bank", "geen zoekvraag geciteerd", "zoekvraag past niet bij de markt", "geen betalingsbewijs gevonden bij gericht zoeken",
] as const;

/** The gate's name without its details ("herhaling van "x"" -> "herhaling van"). */
export const gateKey = (g: string) => g.split(/[:("]/)[0].trim();
export const isEvidenceGate = (g: string) => (EVIDENCE_GATES as readonly string[]).includes(gateKey(g));
export const hardGates = (gates: string[]) => gates.filter((g) => !isEvidenceGate(g));
/** Failed, and only for lack of proof. */
export const onlyEvidence = (gates: string[]) => gates.length > 0 && hardGates(gates).length === 0;

/** How many candidates fell on each gate (by name), most first. */
export function gateCounts(rows: { gates: string[] }[]): Record<string, number> {
  const m = new Map<string, number>();
  for (const r of rows) for (const k of new Set(r.gates.map(gateKey))) m.set(k, (m.get(k) ?? 0) + 1);
  return Object.fromEntries([...m].sort((a, b) => b[1] - a[1]));
}

const clamp = (x: number) => Math.max(0, Math.min(10, Number.isFinite(x) ? x : 0));

/** The weighted total without the evidence dimension (0-10), with Jarne's taste as in totalScore: how good it is if proof exists. */
export function scoreWithoutEvidence(s: Scores): number {
  const dims = SCORE_DIMS.filter((d) => d !== "evidence");
  const w = dims.reduce((a, d) => a + WEIGHTS[d], 0);
  const base = dims.reduce((a, d) => a + WEIGHTS[d] * clamp(s[d]), 0) / w;
  const t = s.taste == null ? base : 0.8 * base + 0.2 * clamp(s.taste);
  return Math.round(t * 100) / 100;
}

/** At most this many targeted proof searches a round (each is one cheap web-search call, ~2 searches). */
export const MAX_PROOF_LOOKUPS = 5;

/**
 * The candidates worth a targeted proof search: judged by the critic, failing ONLY on evidence (not basic, local, risky,
 * too dear, legal-capped or a repeat), the other minimums met; best first by their score without evidence.
 */
export function proofTargets<T extends { gates: string[]; scores: Scores; critic?: string | null }>(rows: T[], max = MAX_PROOF_LOOKUPS): T[] {
  return rows
    .filter((r) => r.critic != null && onlyEvidence(r.gates))
    .filter((r) => r.scores.novelty >= MIN.novelty && r.scores.risk >= MIN.risk && r.scores.cost >= MIN.cost)
    .sort((a, b) => scoreWithoutEvidence(b.scores) - scoreWithoutEvidence(a.scores))
    .slice(0, Math.max(0, max));
}

/** The research question for one candidate: who already pays for a similar result, and how many search the exact problem. */
export function proofQuestion(c: Pick<Concept, "title" | "oneLiner" | "sells" | "buyer" | "price">): string {
  return `Product idea: "${c.title}": ${c.oneLiner}. It sells ${c.sells} to ${c.buyer} at ${c.price}.\n` +
    "Find hard, recent evidence that these buyers (or very similar ones) ALREADY PAY for a similar result, in the English-speaking world: " +
    "competitor or agency pricing pages, marketplace listings with sales or review counts (Etsy, Fiverr, Upwork, app stores, Shopify/Chrome stores), " +
    "freelance gigs or job posts with a price, disclosed revenue of a similar product, and search demand for the exact problem (search volume, " +
    "many forum questions). For each: the exact source URL, what is sold, who pays, the number as stated. Facts only; say so when you find nothing.";
}

export interface ProofItem { index: number; url: string; kind: "payment" | "demand"; what: string; payer: string; amount: string; answersNow?: string; why: string }
export interface AcceptedProof { url: string; kind: "payment" | "demand"; what: string; payer: string; amount: string; answersNow: string; why: string }

/**
 * The proof items kept per candidate index: the URL must be one the search for THAT candidate really returned (never an
 * invented one), the item needs a number as stated and a one-line reason why it is the same buyer and result; at most
 * `maxPer` per candidate, each URL once.
 */
export function acceptProof(items: ProofItem[], sources: Map<number, Set<string>>, maxPer = 3): Map<number, AcceptedProof[]> {
  const out = new Map<number, AcceptedProof[]>();
  for (const it of items) {
    const idx = Number(it.index);
    const url = normalizeUrl(String(it.url ?? ""));
    const mine = sources.get(idx);
    if (!url || !mine?.has(url)) continue;
    if (!String(it.what ?? "").trim() || !String(it.why ?? "").trim() || !/\d/.test(String(it.amount ?? ""))) continue;
    const list = out.get(idx) ?? [];
    if (list.length >= maxPer || list.some((x) => x.url === url)) continue;
    list.push({ url, kind: it.kind === "demand" ? "demand" : "payment", what: String(it.what).slice(0, 400), payer: String(it.payer ?? "").slice(0, 200),
      amount: String(it.amount).slice(0, 120), answersNow: String(it.answersNow ?? "").slice(0, 200), why: String(it.why).slice(0, 200) });
    out.set(idx, list);
  }
  return out;
}

const words = (s: string | null | undefined) => (s ?? "").trim().split(/\s+/).filter(Boolean).length;

/**
 * A cited demand gap must be about the candidate's own market (23 Dec). Fails only when every cited gap's market is
 * known and none is the candidate's, and the generator gave no `gapFit` line (5+ words) on why it still fits.
 */
export function relevanceGate(c: Concept & { gapFit?: string }, cited: { what: string; sector?: string | null }[]): string | null {
  if (!cited.length) return null;
  const m = marketOf({ ...c, market: c.market ?? null });
  if (m === "other") return null;
  const markets = cited.map(gapMarkets);
  if (markets.some((x) => !x.length || x.includes(m))) return null;
  if (words(c.gapFit) >= 5) return null;
  const nl = (k: string) => (k === LEGAL_MARKET ? "juridisch" : MARKETS.find((x) => x.key === k)?.nl ?? k);
  return `zoekvraag past niet bij de markt (idee: ${nl(m)}; vraag: ${[...new Set(markets.flat())].slice(0, 3).map(nl).join(", ")})`;
}

/** The generic content-service shape without a named mechanism, data asset or channel (5+ words) fails before the critic. */
export function genericServiceGate(c: Pick<Concept, "title" | "oneLiner" | "sells"> & { mechanism?: string }): string | null {
  if (!GENERIC_SERVICE_RE.test(`${c.title} · ${c.oneLiner} · ${c.sells}`)) return null;
  if (c.mechanism == null) return null; // concepts from before 23 Dec have no mechanism field
  return words(c.mechanism) >= 5 ? null : "generieke contentdienst zonder eigen mechanisme";
}
