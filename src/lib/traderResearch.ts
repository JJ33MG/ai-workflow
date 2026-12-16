// The learning trader's own web research and its mini-brain for new methods (Jarne, 16 Dec: "hij moet op het internet
// blijven zoeken, altijd naar nieuwe bronnen ... altijd alles crosschecken met elkaar"). Pure: settings, the question of
// the hour, the cross-check of a finding against the URLs the search really returned, and the shadow score of a method.
// No database, no network. Paper only: nothing here trades, posts or spends.
import { z } from "zod";
import { fits } from "./lessons.js";

// ---------- settings and the daily cap ----------

export interface ResearchSettings {
  /** The trader's own research cap per day (EUR cents), within the Brain's overall Claude budget. Jarne: €1. */
  capCents: number;
  /** Prague hours the hourly question may run (inclusive). */
  fromHour: number; toHour: number;
  /** Web searches per question. */
  maxSearches: number;
  /** The model that searches (cheap by default: about €0.04 a question, so every hour fits in €1). */
  model: string;
  enabled: boolean;
}
export const RESEARCH_KEY = "learner.research";
export const DEFAULT_RESEARCH: ResearchSettings = { capCents: 100, fromHour: 7, toHour: 23, maxSearches: 4, model: "claude-haiku-5-5", enabled: true };
/** The stored findings (MarketSignal kinds): only confirmed ones become features, lessons or methods. */
export const RESEARCH_CONFIRMED = "research_confirmed";
export const RESEARCH_UNCONFIRMED = "research_unconfirmed";
/** The cost note of every research call ("learner_research: …"): today's spend is the sum of these. */
export const RESEARCH_PURPOSE = "learner_research";
/** Before the first call (no history yet) a question is assumed to cost this much (EUR cents): 4 searches plus tokens. */
export const DEFAULT_RESERVE_CENTS = 8;

/** Within bounds: the cap never above Jarne's €1 a day, hours 0-23, 1-6 searches. */
export function researchSettings(raw: Partial<Record<keyof ResearchSettings, unknown>> | null | undefined): ResearchSettings {
  const r = raw ?? {};
  const D = DEFAULT_RESEARCH;
  const n = (v: unknown, d: number, lo: number, hi: number) => { const x = Number(v); return v != null && v !== "" && typeof v !== "boolean" && Number.isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x))) : d; };
  const fromHour = n(r.fromHour, D.fromHour, 0, 23);
  return {
    capCents: n(r.capCents, D.capCents, 0, 100), fromHour, toHour: Math.max(fromHour, n(r.toHour, D.toHour, 0, 23)),
    maxSearches: n(r.maxSearches, D.maxSearches, 1, 6),
    model: typeof r.model === "string" && /^claude-[a-z0-9.-]{3,60}$/.test(r.model) ? r.model : D.model,
    enabled: typeof r.enabled === "boolean" ? r.enabled : D.enabled,
  };
}

/**
 * The reserve one question needs: the most expensive of the recent calls (at least the default). A question only runs
 * when today's spend plus this reserve stays within the cap, so the cap holds even for an unusually long answer.
 */
export function reserveCents(recentCallCents: number[]): number {
  return Math.max(DEFAULT_RESERVE_CENTS, ...recentCallCents.filter((c) => Number.isFinite(c)));
}
export const canAfford = (spentCents: number, reserve: number, capCents: number) => spentCents + reserve <= capCents;

// ---------- the question of the hour ----------

export interface Uncertainty {
  /** Open paper positions (symbol, label, chain). */
  positions: { symbol: string; label: string | null; chain: string | null }[];
  /** The strongest new signals the trader judged "instappen" or "twijfel" (newest first, with their score). */
  signals: { symbol: string; label: string | null; market: string | null; score: number | null; decision: string | null }[];
  /** Candidate lessons that are close to being kept or dropped (key, label, n, win rate). */
  lessons: { key: string; label: string; n: number; winRate: number | null }[];
}
export type Focus = "positie" | "signaal" | "les" | "bronnen";
export interface Question { focus: Focus; subject: string; coins: string[]; prompt: string }

const nameOf = (c: { symbol: string; label: string | null }) => (c.label && c.label !== c.symbol ? `${c.label} (${c.symbol})` : c.symbol);
const coinKey = (c: { symbol: string; label: string | null; chain?: string | null; market?: string | null }) => {
  const hl = (c.chain ?? c.market) === "hyperliquid";
  if (!hl && /^[0-9A-Za-z]{20,64}$/.test(c.symbol)) return c.symbol.toLowerCase();
  return (hl ? c.symbol : c.label ?? c.symbol).replace(/^\$/, "").toUpperCase();
};

/**
 * What the trader is most unsure about right now, in turn by the hour: its open positions (is there news that changes
 * the thesis?), the strongest new signals (is this coin safe and why does it move?), a lesson near the threshold (does
 * outside evidence support or contradict it?), and new free sources and methods (always possible).
 */
export function pickQuestion(u: Uncertainty, hourIndex: number): Question {
  const options: Question[] = [];
  if (u.positions.length) {
    const p = u.positions.slice(0, 3);
    options.push({ focus: "positie", subject: p.map(nameOf).join(", "), coins: p.map(coinKey),
      prompt: `My open paper positions are ${p.map((x) => `${nameOf(x)}${x.chain ? ` on ${x.chain}` : ""}`).join("; ")}. Search for news, warnings (rug pull, exploit, unlock, delisting, team selling) or strong catalysts from the last 48 hours that would change whether to keep holding each one.` });
  }
  const strong = u.signals.filter((s) => s.decision === "enter" || s.decision === "doubt").slice(0, 3);
  if (strong.length) {
    options.push({ focus: "signaal", subject: strong.map(nameOf).join(", "), coins: strong.map(coinKey),
      prompt: `New trade signals I am judging: ${strong.map((s) => `${nameOf(s)}${s.market ? ` (${s.market})` : ""}, score ${s.score ?? "?"}`).join("; ")}. Search why each is moving now and whether there are red flags (scam reports, honeypot, concentrated holders, team dumping) or real catalysts.` });
  }
  if (u.lessons.length) {
    const l = u.lessons[0];
    options.push({ focus: "les", subject: l.label, coins: [],
      prompt: `A rule I am testing on paper for small-cap crypto trades: "${l.label}" (so far ${l.n} unseen trades${l.winRate != null ? `, win rate ${Math.round(l.winRate * 100)}%` : ""}). Search for studies, data or experienced traders' evidence that supports or contradicts this rule.` });
  }
  options.push({ focus: "bronnen", subject: "nieuwe gratis bronnen en methodes", coins: [],
    prompt: "Search for free public data sources (no API key, automated use allowed) or simple, testable methods that help predict short-term pumps, rug pulls or dumps of new crypto tokens (memecoins, DEX pairs, perpetuals). Prefer things published in the last few months." });
  return options[((hourIndex % options.length) + options.length) % options.length];
}

export const RESEARCH_SYSTEM =
  "You research for a paper-only crypto trader that never trades real money. Use web search. Report only facts you found on the pages you searched, " +
  "each with the exact URLs of every page that states it. A finding counts only when two independent websites (different owners) say the same; still report " +
  "single-source findings, with their one URL. Never invent a URL. Finish with one JSON object in a ```json block: " +
  '{"findings":[{"claim":"one sentence","coin":"TICKER or contract or null","type":"warning|positive|context|method|source","urls":["https://..."],"testableAs":"feature=value or null"}]} ' +
  "with at most 5 findings. testableAs only when the finding maps exactly to one of the feature values listed in the question, else null.";

// ---------- findings and the cross-check ----------

export const FindingSchema = z.object({
  claim: z.string().min(5).max(600),
  coin: z.string().max(80).nullable().optional(),
  type: z.enum(["warning", "positive", "context", "method", "source"]).catch("context"),
  urls: z.array(z.string()).max(10).default([]),
  testableAs: z.string().max(120).nullable().optional(),
});
export type Finding = z.infer<typeof FindingSchema>;

/** The findings from the research answer (the last ```json block, or the last {...}); anything malformed is dropped. */
export function parseFindings(text: string): Finding[] {
  const blocks = [...text.matchAll(/```(?:json)?\s*([\s\S]*?)```/g)].map((m) => m[1]);
  const tail = text.lastIndexOf('{"findings"');
  const candidates = [...blocks.reverse(), ...(tail >= 0 ? [text.slice(tail)] : [])];
  for (const c of candidates) {
    try {
      const raw = JSON.parse(c.trim()) as { findings?: unknown[] };
      if (!Array.isArray(raw?.findings)) continue;
      return raw.findings.flatMap((f) => { const p = FindingSchema.safeParse(f); return p.success ? [p.data] : []; }).slice(0, 5);
    } catch { /* next */ }
  }
  return [];
}

const SECOND_LEVEL = new Set(["co", "com", "org", "net", "gov", "ac", "edu"]);
/** The site that owns a URL (its registrable domain, roughly): news.example.co.uk and www.example.co.uk are one site. */
export function siteOf(url: string): string | null {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) return null;
    const parts = u.hostname.toLowerCase().replace(/^www\./, "").split(".").filter(Boolean);
    if (parts.length < 2) return null;
    const n = parts.length >= 3 && parts[parts.length - 1].length === 2 && SECOND_LEVEL.has(parts[parts.length - 2]) ? 3 : 2;
    return parts.slice(-n).join(".");
  } catch {
    return null;
  }
}
const norm = (url: string) => { try { const u = new URL(url); u.hash = ""; return `${u.origin}${u.pathname.replace(/\/+$/, "")}${u.search}`.toLowerCase(); } catch { return url.toLowerCase(); } };

export interface CheckedFinding extends Finding { confirmed: boolean; sources: string[]; sites: string[] }

/**
 * A finding is confirmed only when at least two independent sites state it, counting only URLs that the web search
 * really returned (an invented URL never counts). Sources: one URL per site, at most 4; the first two are shown.
 */
export function crossCheck(f: Finding, searched: string[]): CheckedFinding {
  const seen = new Set(searched.map(norm));
  const bySite = new Map<string, string>();
  for (const u of f.urls) {
    const site = siteOf(u);
    if (!site || !seen.has(norm(u)) || bySite.has(site)) continue;
    bySite.set(site, u);
  }
  const sources = [...bySite.values()].slice(0, 4);
  return { ...f, confirmed: bySite.size >= 2, sources, sites: [...bySite.keys()].slice(0, 4) };
}

// ---------- methods: the mini-brain's shadow test ----------

/**
 * A method is a rule tried next to the current setup, on paper, on trades after it was proposed (unseen data):
 * skip_when = do not enter when the rule fits; add_when = also enter a skipped or doubtful signal when it fits.
 * Methods only choose which signals; they never change the size of a bet, so a large high-conviction paper bet stays
 * possible (Jarne, 16 Dec: calculated risk, never less risk on principle).
 */
export type MethodMode = "skip_when" | "add_when";
export const METHOD_MODES: readonly MethodMode[] = ["skip_when", "add_when"];
export type MethodOrigin = "onderzoek" | "collega" | "eigen gat";
export type MethodStatus = "running" | "kept" | "dropped";
export interface MethodTrial {
  id: string; key: string; mode: MethodMode; label: string; origin: MethodOrigin; why: string;
  startedAt: string; endsAt: string; status: MethodStatus; extended?: boolean;
  result?: ShadowResult; verdict?: string; decidedAt?: string;
}
export const TRIAL_DAYS = 7;
/** At least this many closed signals in the trial and this many that the method would have changed. */
export const MIN_TRIAL_N = 10;
export const MIN_CHANGED = 3;

export interface ShadowSample { features: Record<string, string>; decision: string | null; ret: number }
export interface ShadowResult { n: number; changed: number; baseN: number; methodN: number; baseSum: number; methodSum: number; diff: number }

/** Baseline: the trader's own "instappen". The method: the same with the rule applied. Returns are after costs. */
export function shadowScore(samples: ShadowSample[], key: string, mode: MethodMode): ShadowResult {
  let baseN = 0, methodN = 0, baseSum = 0, methodSum = 0, changed = 0;
  for (const s of samples) {
    const base = s.decision === "enter";
    const hit = fits(s.features, key);
    const method = mode === "skip_when" ? base && !hit : base || hit;
    if (base) { baseN++; baseSum += s.ret; }
    if (method) { methodN++; methodSum += s.ret; }
    if (base !== method) changed++;
  }
  const r = (x: number) => Math.round(x * 10_000) / 10_000;
  return { n: samples.length, changed, baseN, methodN, baseSum: r(baseSum), methodSum: r(methodSum), diff: r(methodSum - baseSum) };
}

/** Keep only when it beats the baseline after costs on enough unseen trades; too little data: one more week, then drop. */
export function judgeTrial(r: ShadowResult, extended: boolean): { status: MethodStatus | "extend"; verdict: string } {
  const pc = (x: number) => `${x >= 0 ? "+" : "−"}${Math.abs(x * 100).toFixed(1)}%`;
  if (r.n < MIN_TRIAL_N || r.changed < MIN_CHANGED) {
    return extended
      ? { status: "dropped", verdict: `te weinig data na 2 weken (${r.n} trades, ${r.changed} anders)` }
      : { status: "extend", verdict: `te weinig data (${r.n} trades, ${r.changed} anders): nog een week` };
  }
  return r.diff > 0
    ? { status: "kept", verdict: `beter dan nu: ${pc(r.methodSum)} tegen ${pc(r.baseSum)} na kosten op ${r.n} nieuwe trades (${r.changed} anders)` }
    : { status: "dropped", verdict: `niet beter: ${pc(r.methodSum)} tegen ${pc(r.baseSum)} na kosten op ${r.n} nieuwe trades` };
}

export interface MethodIdea { key: string; mode: MethodMode; origin: MethodOrigin; why: string }

/**
 * The one method to try next: research first (confirmed findings that map to a feature), then colleagues in Overleg
 * (a note naming a feature value), then its own gaps (candidate lessons near the threshold). Never a rule tried in the
 * last 30 days, never one already running.
 */
export function chooseMethod(ideas: MethodIdea[], trials: MethodTrial[], now: Date, isKnown: (key: string) => boolean): MethodIdea | null {
  const recent = new Set(trials.filter((t) => t.status === "running" || now.getTime() - Date.parse(t.startedAt) < 30 * 86_400_000).map((t) => `${t.mode}:${t.key}`));
  const order: MethodOrigin[] = ["onderzoek", "collega", "eigen gat"];
  return [...ideas].sort((a, b) => order.indexOf(a.origin) - order.indexOf(b.origin))
    .find((i) => METHOD_MODES.includes(i.mode) && i.key.split("&").every(isKnown) && !recent.has(`${i.mode}:${i.key}`)) ?? null;
}

/** "dim=value" keys named in a colleague's note, with a direction guessed from its words. */
export function ideasFromNote(text: string, isKnown: (key: string) => boolean): { key: string; mode: MethodMode }[] {
  const keys = [...new Set([...text.matchAll(/\b([a-z0-9]{1,20}=[^\s,;)"'.]{1,20})/gi)].map((m) => m[1]))].filter(isKnown);
  const negative = /\b(vermijd|vermijden|slecht|verlies|verliest|niet instappen|avoid|lose|loses|losing|worse|rug|scam)\b/i.test(text);
  return keys.map((key) => ({ key, mode: negative ? "skip_when" as const : "add_when" as const }));
}
