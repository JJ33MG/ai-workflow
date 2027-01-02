// The arithmetic of the investment agent (Jarne, 2 Jan; docs/beleggen/opdracht-1-master.md, sections 3.8, 10-12 and 14). Code
// counts, never a model. History is history and a projection is a scenario: the two never share a field name.

// ---------- projections (section 12) ----------
export interface Plan { initial: number; monthly: number; annualPct: number; years: number; feePct?: number; inflationPct?: number; taxPct?: number }
export interface Outcome { contributed: number; final: number; gains: number; real: number; annualisedPct: number }

/** Contributions at the end of every month; the yearly rate is an effective rate, after `feePct` a year. Tax only at the end, on the gain. */
export function project(p: Plan): Outcome {
  const net = (1 + p.annualPct / 100) * (1 - (p.feePct ?? 0) / 100) - 1, m = (1 + net) ** (1 / 12) - 1, n = Math.round(p.years * 12);
  const grown = p.initial * (1 + m) ** n + (Math.abs(m) < 1e-12 ? p.monthly * n : p.monthly * (((1 + m) ** n - 1) / m));
  const contributed = p.initial + p.monthly * n, tax = (Math.max(0, grown - contributed) * (p.taxPct ?? 0)) / 100, final = grown - tax;
  return { contributed, final, gains: final - contributed, real: final / (1 + (p.inflationPct ?? 0) / 100) ** p.years, annualisedPct: p.taxPct ? ratePct(p.initial, p.monthly, n, final) : net * 100 };
}

/** The yearly return that turns these contributions into `final` (bisection; the outcome only rises with the rate). */
export function ratePct(initial: number, monthly: number, months: number, final: number): number {
  const at = (m: number) => initial * (1 + m) ** months + (Math.abs(m) < 1e-12 ? monthly * months : monthly * (((1 + m) ** months - 1) / m));
  let lo = -0.5, hi = 0.5;
  for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (at(mid) < final) lo = mid; else hi = mid; }
  return ((1 + (lo + hi) / 2) ** 12 - 1) * 100;
}

export const SCENARIOS = { initial: [5000, 10_000, 25_000, 50_000, 75_000, 100_000, 150_000, 200_000], monthly: [100, 250, 500, 750, 1000, 1500, 2000], annualPct: [3, 5, 7, 8, 10, 12], years: [5, 10, 15, 20, 25, 30] } as const;

// ---------- history ----------
/** Month -> level (total return, in euro). */
export type Series = Record<string, number>;
export const nextMonth = (m: string) => { const [y, k] = m.split("-").map(Number); return k === 12 ? `${y + 1}-01` : `${y}-${String(k + 1).padStart(2, "0")}`; };
export function months(from: string, to: string): string[] { const out: string[] = []; for (let m = from; m <= to; m = nextMonth(m)) out.push(m); return out; }

/** Monthly returns from `from` to `to`; a missing month is an error, never a guess. */
export function returnsOf(s: Series, from: string, to: string): number[] {
  const ms = months(from, to), gap = ms.find((m) => !(s[m] > 0));
  if (gap) throw new Error(`geen koers voor ${gap}`);
  return ms.slice(1).map((m, i) => s[m] / s[ms[i]] - 1);
}
/** The months a set of series share without a hole, counted back from the newest. */
export function commonWindow(list: Series[]): { from: string; to: string } {
  const to = list.map((s) => Object.keys(s).sort().at(-1)!).sort()[0];
  let from = to;
  for (;;) { const [y, k] = from.split("-").map(Number), prev = k === 1 ? `${y - 1}-12` : `${y}-${String(k - 1).padStart(2, "0")}`; if (!list.every((s) => s[prev] > 0)) break; from = prev; }
  return { from, to };
}

const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const sd = (a: number[]) => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / (a.length - 1)); };
export const cagrPct = (from: number, to: number, years: number) => ((to / from) ** (1 / years) - 1) * 100;

export interface Stats { months: number; cagrPct: number; volPct: number; maxDrawdownPct: number; fellFrom: number; lowAt: number; recoveredAt: number | null; worst12Pct: number; best12Pct: number; sharpe: number | null; sortino: number | null }
/** What really happened. Sharpe and Sortino against the cash returns of the same months; indexes count months from the start. */
export function stats(r: number[], cash?: number[]): Stats {
  if (r.length < 12) throw new Error("minder dan een jaar geschiedenis");
  const path = [1]; for (const x of r) path.push(path.at(-1)! * (1 + x));
  let peak = 0, worst = 0, fellFrom = 0, lowAt = 0;
  path.forEach((v, i) => { if (v > path[peak]) peak = i; const d = 1 - v / path[peak]; if (d > worst) { worst = d; fellFrom = peak; lowAt = i; } });
  const back = path.findIndex((v, i) => i > lowAt && v >= path[fellFrom]);
  const year = path.slice(12).map((v, i) => v / path[i] - 1);
  const over = cash ? r.map((x, i) => x - cash[i]) : null, down = over ? Math.sqrt(mean(over.map((x) => Math.min(0, x) ** 2))) : 0;
  return { months: r.length, cagrPct: cagrPct(1, path.at(-1)!, r.length / 12), volPct: sd(r) * Math.sqrt(12) * 100, maxDrawdownPct: worst * 100, fellFrom, lowAt, recoveredAt: worst === 0 ? 0 : back < 0 ? null : back,
    worst12Pct: Math.min(...year) * 100, best12Pct: Math.max(...year) * 100, sharpe: over && sd(over) > 1e-12 ? (mean(over) * 12) / (sd(over) * Math.sqrt(12)) : null, sortino: over && down > 1e-12 ? (mean(over) * 12) / (down * Math.sqrt(12)) : null };
}
export function correlation(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length < 12) throw new Error("ongelijke of te korte reeksen");
  const ma = mean(a), mb = mean(b);
  return a.reduce((n, x, i) => n + (x - ma) * (b[i] - mb), 0) / (a.length - 1) / (sd(a) * sd(b));
}
export const beta = (a: number[], market: number[]) => (correlation(a, market) * sd(a)) / sd(market);

/** A mix held and brought back to its weights once a year, as somebody who rebalances rarely would. */
export function mixReturns(parts: { weight: number; r: number[] }[]): number[] {
  const sum = parts.reduce((n, p) => n + p.weight, 0);
  if (Math.abs(sum - 1) > 1e-6) throw new Error(`gewichten tellen op tot ${sum}`);
  const n = parts[0].r.length; if (parts.some((p) => p.r.length !== n)) throw new Error("ongelijke reeksen");
  let held = parts.map((p) => p.weight), total = 1; const out: number[] = [];
  for (let i = 0; i < n; i++) {
    held = held.map((v, k) => v * (1 + parts[k].r[i]));
    const now = held.reduce((a, b) => a + b, 0); out.push(now / total - 1); total = now;
    if ((i + 1) % 12 === 0) held = parts.map((p) => p.weight * total);
  }
  return out;
}

// ---------- when to put money in (sections 10 and 25.10) ----------
const quantile = (a: number[], q: number) => { const s = [...a].sort((x, y) => x - y), i = (s.length - 1) * q, lo = Math.floor(i); return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo); };
export interface Spread { overMonths: number; wonPct: number; medianVsNowPct: number; worstNowPct: number; worstSpreadPct: number; midNowPct: number; midSpreadPct: number; starts: number }
/** One sum: everything now against the same sum in equal parts over `over` months (the rest waits in cash), seen after `horizon` months, from every possible start. */
export function lumpVsSpread(r: number[], cash: number[], over: number, horizon = 36): Spread {
  const diff: number[] = [], now: number[] = [], slow: number[] = [];
  for (let s = 0; s + horizon <= r.length; s++) {
    let a = 1, inMarket = 0, wait = 1;
    for (let i = 0; i < horizon; i++) {
      if (i < over) { const part = wait / (over - i); inMarket += part; wait -= part; }
      a *= 1 + r[s + i]; inMarket *= 1 + r[s + i]; wait *= 1 + cash[s + i];
    }
    const b = inMarket + wait; now.push(a); slow.push(b); diff.push(b / a - 1);
  }
  if (!diff.length) throw new Error("te weinig geschiedenis");
  return { overMonths: over, wonPct: (diff.filter((d) => d > 0).length / diff.length) * 100, medianVsNowPct: quantile(diff, 0.5) * 100, worstNowPct: (Math.min(...now) - 1) * 100, worstSpreadPct: (Math.min(...slow) - 1) * 100, midNowPct: (quantile(now, 0.5) - 1) * 100, midSpreadPct: (quantile(slow, 0.5) - 1) * 100, starts: diff.length };
}

export type Habit = "monthly" | "quarterly" | "dip10" | "dip20" | "half";
/** The same saving every month, five ways: buy at once; once a quarter; wait in cash for a fall of 10% or 20% from the top; half now, half at a fall of 10%. */
export function habitFinal(r: number[], cash: number[], start: number, n: number, habit: Habit): number {
  let invested = 0, wait = 0, level = 1, top = 1;
  for (let i = 0; i < n; i++) {
    const fall = 1 - level / top, paid = habit === "half" ? 0.5 : habit === "monthly" ? 1 : 0;
    invested += paid; wait += 1 - paid;
    if ((habit === "quarterly" && i % 3 === 2) || ((habit === "dip10" || habit === "half") && fall >= 0.1) || (habit === "dip20" && fall >= 0.2)) { invested += wait; wait = 0; }
    const x = r[start + i]; invested *= 1 + x; wait *= 1 + cash[start + i]; level *= 1 + x; top = Math.max(top, level);
  }
  return invested + wait;
}
export function compareHabits(r: number[], cash: number[], years = 10) {
  const n = years * 12, starts = Array.from({ length: Math.max(0, r.length - n + 1) }, (_, i) => i);
  if (!starts.length) throw new Error("te weinig geschiedenis");
  const base = starts.map((s) => habitFinal(r, cash, s, n, "monthly"));
  return (["monthly", "quarterly", "dip10", "dip20", "half"] as Habit[]).map((habit) => { const d = starts.map((s, i) => habitFinal(r, cash, s, n, habit) / base[i] - 1); return { habit, medianVsMonthlyPct: quantile(d, 0.5) * 100, betterPct: habit === "monthly" ? 0 : (d.filter((x) => x > 0).length / d.length) * 100, starts: starts.length }; });
}

/** Falls of at least `pct` from a top, on month ends: how many, how deep, how long until the old top was back. */
export function corrections(r: number[], pct: number) {
  const path = [1]; for (const x of r) path.push(path.at(-1)! * (1 + x));
  const found: { from: number; low: number; back: number | null; depthPct: number }[] = [];
  let peak = 0, low = 0;
  const close = (back: number | null) => { const d = (1 - path[low] / path[peak]) * 100; if (d >= pct) found.push({ from: peak, low, back, depthPct: d }); };
  path.forEach((v, i) => { if (v >= path[peak]) { close(i); peak = i; low = i; } else if (v < path[low]) low = i; });
  if (low > peak) close(null);
  return found;
}

// ---------- stress tests (section 14) ----------
/** What a kind of investment does when the scenario happens, in percent of its value. Assumptions, written down so they can be argued with. */
export const KINDS = ["world", "em", "small", "tech", "defensive", "stocks", "reit", "bonds", "govt", "linkers", "corp", "cash", "gold", "btc", "eth"] as const;
export type Kind = (typeof KINDS)[number];
type Shock = Partial<Record<Kind, number>>;
const fall = (x: number, more: Shock = {}): Shock => ({ world: -x, em: -1.1 * x, small: -1.15 * x, tech: -1.3 * x, defensive: -0.75 * x, stocks: -1.1 * x, reit: -1.1 * x, corp: -0.2 * x, btc: Math.max(-85, -1.8 * x), eth: Math.max(-90, -2.1 * x), ...more });
export const STRESS: { id: string; label: string; why: string; shock: Shock }[] = [
  { id: "eq10", label: "Beurzen dalen 10%", why: "Komt geregeld voor.", shock: fall(10) },
  { id: "eq20", label: "Beurzen dalen 20%", why: "Een gewone berenmarkt.", shock: fall(20) },
  { id: "eq30", label: "Beurzen dalen 30%", why: "Zoals begin 2020.", shock: fall(30) },
  { id: "eq40", label: "Beurzen dalen 40%", why: "Zoals 2007-2009; toen stegen goud en staatsobligaties.", shock: fall(40, { gold: 5, govt: 5, bonds: 2 }) },
  { id: "rates", label: "Rente stijgt 2 procentpunt", why: "Obligaties verliezen ongeveer hun looptijdgevoeligheid keer 2.", shock: { world: -10, em: -10, small: -12, tech: -18, defensive: -8, stocks: -11, reit: -18, bonds: -13, govt: -14, linkers: -12, corp: -10, gold: -10, btc: -25, eth: -30 } },
  { id: "inflation", label: "Inflatie blijft hoog", why: "Zoals 2022: aandelen en obligaties daalden samen.", shock: { world: -13, em: -15, small: -16, tech: -28, defensive: -3, stocks: -14, reit: -24, bonds: -14, govt: -18, linkers: -9, corp: -14, btc: -60, eth: -65 } },
  { id: "recession", label: "Economische recessie", why: "Winsten dalen, centrale banken verlagen de rente.", shock: fall(28, { bonds: 4, govt: 7, linkers: 2, corp: -5, gold: 5 }) },
  { id: "techfall", label: "Technologie zakt 40%", why: "Zoals 2000-2002; grote technologiebedrijven wegen zwaar in elke wereld-ETF.", shock: { world: -20, em: -15, small: -12, tech: -40, defensive: -3, stocks: -20, reit: -5, bonds: 3, govt: 4, btc: -45, eth: -50 } },
  { id: "war", label: "Grote geopolitieke crisis", why: "Vlucht naar goud; opkomende markten het hardst geraakt.", shock: { world: -20, em: -35, small: -23, tech: -25, defensive: -14, stocks: -21, reit: -20, bonds: 1, govt: 3, corp: -4, gold: 15, btc: -40, eth: -45 } },
  { id: "btc50", label: "Bitcoin daalt 50%", why: "Gebeurde al meermaals.", shock: { btc: -50, eth: -60 } },
  { id: "gold20", label: "Goud daalt 20%", why: "Zoals 2013.", shock: { gold: -20 } },
  { id: "eurusd", label: "Euro stijgt 15% tegenover de dollar", why: "Ongeveer twee derde van een wereld-ETF staat in dollar; goud en bitcoin ook.", shock: { world: -9, em: -4, small: -8, tech: -12, defensive: -9, stocks: -12, reit: -8, gold: -13, btc: -13, eth: -13 } },
  { id: "both", label: "Alles tegelijk: aandelen -40%, bitcoin -75%, goud -20%", why: "Zodat je weet wat het ergste is, niet omdat we het verwachten.", shock: fall(40, { btc: -75, eth: -85, gold: -20, bonds: -5, govt: -5, corp: -12 }) },
];
export function stress(mix: Partial<Record<Kind, number>>) {
  return STRESS.map((s) => {
    const each = (Object.entries(mix) as [Kind, number][]).map(([k, w]) => ({ kind: k, points: w * (s.shock[k] ?? 0) })).sort((a, b) => a.points - b.points);
    return { id: s.id, label: s.label, why: s.why, pct: each.reduce((n, e) => n + e.points, 0), worst: each[0]?.points < 0 ? each[0].kind : null };
  });
}

/** What a fall of x% needs to be repaired. */
export const neededBackPct = (fallPct: number) => (100 / (100 - fallPct) - 1) * 100;
