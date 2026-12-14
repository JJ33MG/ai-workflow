// The learning trader's own judgment (Jarne, 12 Dec): a simple, explainable model. Logistic regression on the features
// known at entry (one weight per feature value, so every score can be explained), trained walk-forward on the journal:
// fitted on the older 80%, measured on the newest 20% it never saw, then refitted on everything. The lessons that hold
// add or subtract a few points. Score 0-100 → enter / skip / doubt, with a one-line reason. Pure: no database.
import { type Sample, valueLabel } from "./copytradePatterns.js";
import { entryFeatures } from "./journal.js";
import { fits, lessonLabel } from "./lessons.js";

/** Fewer closed trades than this: the model does not judge yet (every signal is "doubt"). */
export const MIN_TRAIN = 100;
/** Jarne, 1 Dec: a winning rule must also win often; the model enters only at 60+ (60% chance of a win after costs). */
export const ENTER_AT = 60;
export const SKIP_BELOW = 45;
/** The start of the reason when the model was not trained yet (its "doubt" is then no judgment at all). */
export const NOT_READY_REASON = "nog te weinig gesloten trades om te leren";
/** A feature value must occur this often to get its own weight. */
const MIN_COUNT = 10;
const L2 = 1;
const ITERS = 400;
const LR = 0.5;

export type Decision = "enter" | "skip" | "doubt";
export const DECISION_LABEL: Record<Decision, string> = { enter: "instappen", skip: "overslaan", doubt: "twijfel" };

export interface ModelTest { n: number; baseWinRate: number; baseMean: number; enterN: number; enterWinRate: number | null; enterMean: number | null; skipMean: number | null; auc: number | null }
export interface StoredModel {
  at: string;
  n: number;
  ready: boolean;
  bias: number;
  w: Record<string, number>;
  /** Measured on the newest 20% of the trades, with a model fitted on the older 80% only. */
  test: ModelTest | null;
  from: string | null;
  to: string | null;
}

const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const keysOf = (f: Record<string, string>) => Object.entries(entryFeatures(f)).map(([k, v]) => `${k}=${v}`);

/** Fits the weights (gradient descent with a small L2 penalty, so rare values stay near zero). */
export function trainLogistic(samples: Sample[]): { bias: number; w: Record<string, number> } {
  const count = new Map<string, number>();
  for (const s of samples) for (const k of keysOf(s.f)) count.set(k, (count.get(k) ?? 0) + 1);
  const feats = [...count.entries()].filter(([, c]) => c >= MIN_COUNT).map(([k]) => k);
  const idx = new Map(feats.map((k, i) => [k, i]));
  const X = samples.map((s) => keysOf(s.f).map((k) => idx.get(k)).filter((i): i is number => i != null));
  const y = samples.map((s) => (s.ret > 0 ? 1 : 0));
  const w = new Array(feats.length).fill(0);
  const p0 = Math.min(0.99, Math.max(0.01, mean(y)));
  let b = Math.log(p0 / (1 - p0));
  const n = samples.length || 1;
  for (let it = 0; it < ITERS; it++) {
    const gw = new Array(feats.length).fill(0);
    let gb = 0;
    for (let i = 0; i < X.length; i++) {
      let z = b;
      for (const j of X[i]) z += w[j];
      const err = sigmoid(z) - y[i];
      gb += err;
      for (const j of X[i]) gw[j] += err;
    }
    b -= (LR * gb) / n;
    for (let j = 0; j < w.length; j++) w[j] -= LR * ((gw[j] + L2 * w[j]) / n);
  }
  return { bias: b, w: Object.fromEntries(feats.map((k, i) => [k, w[i]])) };
}

export const predict = (m: { bias: number; w: Record<string, number> }, f: Record<string, string>) => sigmoid(m.bias + keysOf(f).reduce((a, k) => a + (m.w[k] ?? 0), 0));

/** Area under the ROC curve: 0.5 = a coin flip, 1 = perfect ordering of winners above losers. */
export function auc(scores: number[], labels: number[]): number | null {
  const pos = labels.filter((l) => l === 1).length;
  const neg = labels.length - pos;
  if (!pos || !neg) return null;
  const order = scores.map((s, i) => ({ s, l: labels[i] })).sort((a, b) => a.s - b.s);
  let sumPos = 0;
  for (let i = 0; i < order.length; ) {
    let j = i;
    while (j < order.length && order[j].s === order[i].s) j++;
    const avg = (i + 1 + j) / 2;
    for (let k = i; k < j; k++) if (order[k].l === 1) sumPos += avg;
    i = j;
  }
  return (sumPos - (pos * (pos + 1)) / 2) / (pos * neg);
}

/** Walk-forward: fit on the older 80%, measure on the newest 20%; then refit on everything for the decisions of now. */
export function buildModel(input: Sample[], now = new Date()): StoredModel {
  const samples = [...input].sort((a, b) => a.openedAt.getTime() - b.openedAt.getTime());
  const base = { at: now.toISOString(), n: samples.length, from: samples[0]?.openedAt.toISOString() ?? null, to: samples.at(-1)?.openedAt.toISOString() ?? null };
  if (samples.length < MIN_TRAIN) return { ...base, ready: false, bias: 0, w: {}, test: null };
  const cut = Math.floor(samples.length * 0.8);
  const older = trainLogistic(samples.slice(0, cut));
  const newer = samples.slice(cut);
  const ps = newer.map((s) => predict(older, s.f));
  const enter = newer.filter((_, i) => ps[i] * 100 >= ENTER_AT);
  const skip = newer.filter((_, i) => ps[i] * 100 < SKIP_BELOW);
  const test: ModelTest = {
    n: newer.length, baseWinRate: newer.filter((s) => s.ret > 0).length / newer.length, baseMean: mean(newer.map((s) => s.ret)),
    enterN: enter.length, enterWinRate: enter.length ? enter.filter((s) => s.ret > 0).length / enter.length : null, enterMean: enter.length ? mean(enter.map((s) => s.ret)) : null,
    skipMean: skip.length ? mean(skip.map((s) => s.ret)) : null, auc: auc(ps, newer.map((s) => (s.ret > 0 ? 1 : 0))),
  };
  return { ...base, ready: true, ...trainLogistic(samples), test };
}

export interface LessonRef { key: string; label?: string; direction: string; winRate: number | null; baseWinRate: number | null }
export interface Judgment { score: number; decision: Decision; reason: string; p: number | null; lessons: string[] }

const sgn = (n: number) => `${n >= 0 ? "+" : "−"}${Math.abs(n)}`;

/**
 * The score of one new signal: the model's chance of a win after costs, plus a few points per lesson that holds.
 * `enterAt` is the entry score cut-off (a lever of the self-improvement loop, 14 Dec; 60 by default).
 */
export function judge(model: StoredModel | null, lessons: LessonRef[], f: Record<string, string>, enterAt = ENTER_AT): Judgment {
  if (!model?.ready) {
    return { score: 50, decision: "doubt", reason: `${NOT_READY_REASON} (${model?.n ?? 0} van de ${MIN_TRAIN})`, p: null, lessons: [] };
  }
  const p = predict(model, f);
  const parts: { label: string; pts: number }[] = [];
  const z = Math.log(p / (1 - p));
  for (const k of keysOf(f)) {
    const wk = model.w[k];
    if (!wk) continue;
    // Points this value adds: the score with it against the score without it.
    const pts = Math.round(100 * (p - sigmoid(z - wk)));
    if (pts) parts.push({ label: valueLabel(k), pts });
  }
  let adj = 0;
  const used: string[] = [];
  for (const l of lessons.filter((x) => fits(f, x.key))) {
    const edge = Math.abs((l.winRate ?? 0) - (l.baseWinRate ?? 0));
    const pts = Math.max(2, Math.min(10, Math.round((edge * 100) / 2))) * (l.direction === "lose" ? -1 : 1);
    adj += pts;
    used.push(l.key);
    parts.push({ label: `les: ${l.label ?? lessonLabel(l.key)}`, pts });
  }
  const score = Math.max(0, Math.min(100, Math.round(p * 100 + adj)));
  const decision: Decision = score >= enterAt ? "enter" : score < Math.min(SKIP_BELOW, enterAt) ? "skip" : "doubt";
  const top = parts.sort((a, b) => Math.abs(b.pts) - Math.abs(a.pts)).slice(0, 3).map((x) => `${x.label} ${sgn(x.pts)}`);
  const reason = `${DECISION_LABEL[decision]} (${score}): ${top.length ? top.join(", ") : "geen kenmerk weegt zwaar"}`;
  return { score, decision, reason, p, lessons: used };
}
