// The learning trader's lessons (Jarne, 12 Dec): a lesson is a condition on features known at entry
// ("market=hyperliquid&vorm=goed") with its effect (better or worse than the average trade of its market). It is kept
// only while it holds on later trades it was not found on (walk-forward), on enough of them, and surely enough that
// luck over all the lessons tested is ruled out (Wilson interval widened Bonferroni-style, as the pattern study does).
// Pure: no database, no network.
import { EXPLAIN_ONLY, type Sample, findPatterns, patternLabel, stat, wilson } from "./copytradePatterns.js";

/** A lesson needs this many unseen trades before it can be kept, and this many in total. */
export const MIN_TEST = 20;
export const MIN_TOTAL = 30;
/** Fewer closed trades than this: no lessons are searched at all. */
export const MIN_SEARCH = 100;
/** A condition that covers nearly every trade of its market is no choice, so no lesson. */
const MAX_SHARE = 0.85;

export type Direction = "win" | "lose";
export interface Cond { dim: string; value: string }

export const condKey = (conds: Cond[]) => [...conds].sort((a, b) => a.dim.localeCompare(b.dim) || a.value.localeCompare(b.value)).map((c) => `${c.dim}=${c.value}`).join("&");
export const parseKey = (key: string): Cond[] => key.split("&").filter(Boolean).map((kv) => { const i = kv.indexOf("="); return { dim: kv.slice(0, i), value: kv.slice(i + 1) }; });
export const fits = (f: Record<string, string | undefined>, key: string) => parseKey(key).every((c) => f[c.dim] === c.value);

// Labels for the features the journal adds to the pattern study's (source) and those of the investment advice.
const EXTRA: Record<string, string> = {
  "src=fomo": "FOMO-trader", "src=wallet": "goede wallet", "src=hyperliquid": "Hyperliquid-trader", "src=historie": "oudere trade",
  "score=hoog": "score 60+", "score=midden": "score 40–59", "score=laag": "score onder 40",
  "trend=boven": "boven het 200-daags gemiddelde", "trend=onder": "onder het 200-daags gemiddelde",
  "mom=sterk": "90 dagen sterk gestegen", "mom=vlak": "90 dagen ongeveer vlak", "mom=zwak": "90 dagen gedaald",
  "rs=sterker": "sterker dan BTC (30 d)", "rs=gelijk": "ongeveer als BTC (30 d)", "rs=zwakker": "zwakker dan BTC (30 d)",
  "top=dichtbij": "dicht bij de jaartop", "top=midden": "10–40% onder de jaartop", "top=ver": "meer dan 40% onder de jaartop",
  "schommel=rustig": "rustige koers", "schommel=normaal": "gewone schommeling", "schommel=wild": "wilde koers",
  "advies=kopen": "advies geleidelijk kopen", "advies=wachten": "advies wachten", "advies=niet": "advies niet kopen",
  "regio=VS": "Amerikaans bedrijf", "regio=Europa": "Europees bedrijf", "risico=geen": "geen kanttekeningen", "risico=ja": "met kanttekeningen",
  "groei=snel": "omzet groeit snel", "groei=gewoon": "omzet groeit gewoon", "groei=geen": "omzet groeit niet",
};
export const lessonLabel = (key: string) => key.split("&").map((kv) => EXTRA[kv] ?? patternLabel(kv)).join(" + ");

export interface LessonTest {
  /** Enough unseen trades to judge at all */
  enough: boolean;
  holds: boolean;
  n: number; winRate: number; mean: number; median: number;
  baseN: number; baseWinRate: number; baseMean: number; baseMedian: number;
  trainN: number; trainMean: number | null;
  low: number; high: number;
  /** The deepest fall of the running total (stake 1 per trade, in time order): the lesson's trades alone, and all trades of the market */
  drawdown: number; baseDrawdown: number;
  periodTo: Date | null;
  verdict: string;
}

/** The deepest fall of the running total of these returns (in order), in stakes. */
function deepestFall(rets: number[]): number {
  let run = 0, top = 0, dd = 0;
  for (const r of rets) { run += r; top = Math.max(top, run); dd = Math.max(dd, top - run); }
  return dd;
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const pct = (x: number) => `${Math.round(x * 100)}%`;
const times = (x: number) => x.toFixed(1).replace(".", ",");
const sgn = (x: number) => `${x >= 0 ? "+" : "−"}${Math.abs(x * 100).toFixed(1).replace(".", ",")}%`;

/**
 * Walk-forward test of one lesson: only trades opened at or after `testFrom` count (the lesson was found before them),
 * compared with all trades of the same market in that period. `z` is the one-sided z, already widened for the number of
 * lessons tested in this run.
 */
export function testLesson(samples: Sample[], key: string, direction: Direction, testFrom: Date, z: number): LessonTest {
  const market = parseKey(key).find((c) => c.dim === "market");
  const scope = market && key !== `market=${market.value}` ? samples.filter((s) => s.f.market === market.value) : samples;
  const t0 = testFrom.getTime();
  const test = scope.filter((s) => s.openedAt.getTime() >= t0);
  const train = scope.filter((s) => s.openedAt.getTime() < t0);
  const g = test.filter((s) => fits(s.f, key)).sort((a, b) => a.openedAt.getTime() - b.openedAt.getTime());
  const gTrain = train.filter((s) => fits(s.f, key));
  const st = stat(g.map((s) => s.ret));
  const base = stat(test.map((s) => s.ret));
  const [low, high] = wilson(st.winRate, st.n, z);
  const out = {
    n: st.n, winRate: st.winRate, mean: st.mean, median: st.median, baseN: base.n, baseWinRate: base.winRate, baseMean: base.mean, baseMedian: base.median,
    trainN: gTrain.length, trainMean: gTrain.length ? mean(gTrain.map((s) => s.ret)) : null, low, high,
    drawdown: deepestFall(g.map((s) => s.ret)), baseDrawdown: deepestFall([...test].sort((a, b) => a.openedAt.getTime() - b.openedAt.getTime()).map((s) => s.ret)), periodTo: test.length ? test[test.length - 1].openedAt : null,
  };
  if (st.n < MIN_TEST || st.n + gTrain.length < MIN_TOTAL) {
    return { ...out, enough: false, holds: false, verdict: `wacht op nieuwe trades: ${st.n} van de ${MIN_TEST} die nodig zijn om het eerlijk te testen` };
  }
  const better = direction === "win";
  const edgeOk = better ? st.mean > base.mean && st.median >= base.median : st.mean < base.mean && st.median <= base.median;
  // Against luck: the win rate's range (or, for a losing lesson, the average's range) clears the market's average.
  const sd = Math.sqrt(g.reduce((a, s) => a + (s.ret - st.mean) ** 2, 0) / Math.max(1, g.length - 1));
  const sure = better ? low > base.winRate : high < base.winRate || st.mean + (z * sd) / Math.sqrt(st.n) < base.mean;
  // Both halves of the unseen period agree: not one lucky streak.
  const half = Math.floor(g.length / 2);
  const halves = [g.slice(0, half), g.slice(half)];
  const steady = halves.every((h) => (better ? mean(h.map((s) => s.ret)) > base.mean : mean(h.map((s) => s.ret)) < base.mean));
  const broad = base.n > 0 && st.n > MAX_SHARE * base.n;
  // Safety (Jarne, 12 Dec): a winning lesson adds entries, so its trades must also make money after costs on their own,
  // and taken alone must not fall deeper than all the market's trades together did. A losing lesson only takes entries away.
  const losesMoney = better && st.mean <= 0;
  const deeper = better && out.drawdown > out.baseDrawdown;
  const holds = edgeOk && sure && steady && !broad && !losesMoney && !deeper;
  const nums = `${st.n} nieuwe trades, ${pct(st.winRate)} met winst, mediaan ${sgn(st.median)} (gemiddelde trade: ${pct(base.winRate)}, ${sgn(base.median)})`;
  const verdict = holds ? `houdt stand: ${nums}`
    : broad ? `geen keuze: het zijn bijna alle trades (${nums})`
    : !edgeOk ? `houdt niet stand op de nieuwe trades: ${nums}`
    : losesMoney ? `beter dan gemiddeld maar verliest na kosten nog geld (gemiddeld ${sgn(st.mean)}): meer instappen zou niets opleveren (${nums})`
    : deeper ? `zou meer instappen, maar met een diepere daling dan alle trades samen (${times(out.drawdown)} tegen ${times(out.baseDrawdown)} keer de inzet per trade): ${nums}`
    : !sure ? `kan toeval zijn: winstkans tussen ${pct(low)} en ${pct(high)} (${nums})`
    : `niet in beide helften van de nieuwe periode: ${nums}`;
  return { ...out, enough: true, holds, verdict };
}

export interface Candidate { key: string; direction: Direction; testFrom: Date; why?: string }

/**
 * Candidates from the pattern study, found on the older two thirds of the trades only (so the newest third is unseen
 * for them): every pattern it judges a winner or a loser there.
 */
export function patternCandidates(samples: Sample[], max = 30): Candidate[] {
  if (samples.length < MIN_SEARCH) return [];
  const sorted = [...samples].sort((a, b) => a.openedAt.getTime() - b.openedAt.getTime());
  const cut = sorted[Math.floor((sorted.length * 2) / 3)].openedAt;
  const older = sorted.filter((s) => s.openedAt.getTime() < cut.getTime());
  const r = findPatterns(older);
  return r.patterns
    .filter((p) => p.verdict !== "unclear" && p.confirmed && p.dims.every((d) => !EXPLAIN_ONLY.has(d.dim)))
    .slice(0, max)
    .map((p) => ({ key: p.key, direction: p.verdict as Direction, testFrom: cut }));
}

/** A condition proposed by a post-mortem is usable only on known features and values, at most 3, none known only afterwards. */
export function validConditions(conds: Cond[], known: Map<string, Set<string>>): Cond[] | null {
  const seen = new Set<string>();
  const ok = conds.filter((c) => {
    if (EXPLAIN_ONLY.has(c.dim) || seen.has(c.dim) || !known.get(c.dim)?.has(c.value)) return false;
    seen.add(c.dim);
    return true;
  });
  return ok.length && ok.length === conds.length && ok.length <= 3 ? ok : null;
}

/** Every feature and the values it took in these samples (for checking proposed conditions). */
export function knownValues(samples: Sample[]): Map<string, Set<string>> {
  const m = new Map<string, Set<string>>();
  for (const s of samples) for (const [k, v] of Object.entries(s.f)) (m.get(k) ?? m.set(k, new Set()).get(k)!).add(v);
  return m;
}
