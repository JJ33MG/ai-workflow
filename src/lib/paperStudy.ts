// Paper studies on our own numbers (Every agent learns, Jarne 15 Dec): split our own rows (videos, e-mails) in two groups
// by one feature (question title, short subject, evening upload...), compare a metric, and only call a winner with enough
// rows on both sides and a clear gap. A verdict becomes lesson signals (the winner supported, the loser contradicted),
// so a lesson is kept only after it held in two separate weeks. Pure: no database, no model, no network.
import type { Signal } from "./ideaLab.js";

export const PAPER_PREFIX = "taste-paper-";

export interface SplitDef<R> {
  /** Short slug; the lessons become taste-paper-<key>-a / -b. */
  key: string;
  /** The question in Dutch, for the dashboard. */
  question: string;
  a: string;
  b: string;
  /** Which side a row is on; null leaves the row out of this split. */
  side: (r: R) => "a" | "b" | null;
  /** The lesson if A (or B) wins, in Dutch. */
  ruleA: string;
  ruleB: string;
}

export interface StudyOpts { agg: "median" | "mean"; minN: number; minLiftPct: number; /** For 0/1 rates: events the winner needs at least. */ minEvents?: number }

export interface Finding {
  key: string; question: string; a: string; b: string; ruleA: string; ruleB: string;
  nA: number; nB: number; valueA: number | null; valueB: number | null; liftPct: number | null;
  verdict: "a" | "b" | "unclear"; why: string;
}

export interface GroupTable { title: string; columns: string[]; rows: string[][] }
export interface PaperStudy { at: string; sample: string; metric: string; findings: Finding[]; groups: GroupTable[] }

export function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const r3 = (x: number | null) => (x == null ? null : Math.round(x * 1000) / 1000);

export function compareSplit<R>(rows: R[], s: SplitDef<R>, value: (r: R) => number, o: StudyOpts): Finding {
  const A: number[] = [], B: number[] = [];
  for (const r of rows) {
    const side = s.side(r);
    if (side === "a") A.push(value(r));
    else if (side === "b") B.push(value(r));
  }
  const agg = o.agg === "median" ? median : mean;
  const valueA = r3(agg(A)), valueB = r3(agg(B));
  const base = { key: s.key, question: s.question, a: s.a, b: s.b, ruleA: s.ruleA, ruleB: s.ruleB, nA: A.length, nB: B.length, valueA, valueB };
  const liftPct = valueA != null && valueB != null && valueB !== 0 ? Math.round(((valueA - valueB) / Math.abs(valueB)) * 1000) / 10 : null;
  if (A.length < o.minN || B.length < o.minN) return { ...base, liftPct, verdict: "unclear", why: `te weinig data (${A.length} tegen ${B.length}, minstens ${o.minN} per kant)` };
  const events = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  const beats = (x: number, y: number, xs: number[]) => x > 0 && x >= y * (1 + o.minLiftPct / 100) && (o.minEvents == null || events(xs) >= o.minEvents);
  if (beats(valueA!, valueB!, A)) return { ...base, liftPct, verdict: "a", why: `${s.a} wint (${valueA} tegen ${valueB})` };
  if (beats(valueB!, valueA!, B)) return { ...base, liftPct, verdict: "b", why: `${s.b} wint (${valueB} tegen ${valueA})` };
  return { ...base, liftPct, verdict: "unclear", why: `geen duidelijk verschil (${valueA} tegen ${valueB}, drempel ${o.minLiftPct}%)` };
}

export const runSplits = <R>(rows: R[], splits: SplitDef<R>[], value: (r: R) => number, o: StudyOpts) => splits.map((s) => compareSplit(rows, s, value, o));

/** Lesson signals from the verdicts: the winning side supported (a new lesson with its rule), the other contradicted. */
export function findingSignals(findings: Finding[], why: string): Signal[] {
  const out: Signal[] = [];
  for (const f of findings) {
    if (f.verdict === "unclear") continue;
    const win = f.verdict, lose = win === "a" ? "b" : "a";
    const reason = `papierstudie ${why}: ${f.why}`.slice(0, 200);
    out.push({ key: `${PAPER_PREFIX}${f.key}-${win}`, dir: "support", rule: win === "a" ? f.ruleA : f.ruleB, polarity: "prefer", why: reason });
    out.push({ key: `${PAPER_PREFIX}${f.key}-${lose}`, dir: "against", why: reason });
  }
  return out;
}

/** JSON with sorted keys (a stored doc comes back from jsonb with its keys reordered). */
const canonical = (v: unknown): string =>
  Array.isArray(v) ? `[${v.map(canonical).join(",")}]`
  : v && typeof v === "object" ? `{${Object.keys(v).sort().filter((k) => (v as Record<string, unknown>)[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`).join(",")}}`
  : JSON.stringify(v ?? null);

/** Same content apart from the time it was made (no new doc version needed). */
export function sameStudy(a: PaperStudy | null | undefined, b: PaperStudy | null | undefined): boolean {
  if (!a || !b) return false;
  return canonical({ ...a, at: null }) === canonical({ ...b, at: null });
}
