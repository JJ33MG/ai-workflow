// The swing test's levers (Jarne, 15 Dec: "op dezelfde manier gedacht, om die proef beter en optimaler te maken"): the
// same self-improvement as the learning trader (src/lib/leverReplay.ts searchLevers: one lever at a time against the
// current values plus a small random search, the older two thirds choose, the newest third that the choice never saw
// must confirm after costs, no deeper fall, enough trades, the luck check with Bonferroni over the levers tested), with
// swing horizons: the window is 18 months of daily candles, at least 8 trades in the newest six months, and the newest
// third split in three folds of which the candidate must be ahead in at least two. A few hand-picked values per lever,
// no fitted numbers. Pure: no database, no network; paper only.
import { type JudgeRules, type Pair, RULES, type SearchResult, searchLevers } from "./leverReplay.js";
import type { LeverValue } from "./levers.js";
import { DEFAULT_PARAMS, type Market, type SwingMetrics, type SwingParams, type TrailRule, addDays, runSwing } from "./swing.js";

export const SWING_KEYS = ["maFast", "maSlow", "lookback", "stopAtr", "trail", "tpR", "timeDays", "riskPct", "maxPos", "rotate", "setups", "rs", "regime"] as const;
export type SwingKey = (typeof SWING_KEYS)[number];
export type SwingValues = Record<SwingKey, LeverValue>;

export interface SwingLeverDef { key: SwingKey; label: string; values: LeverValue[]; text: (v: LeverValue) => string }

const pct = (v: LeverValue) => `${(Number(v) * 100).toLocaleString("nl-BE", { maximumFractionDigits: 1 })}%`;
const TRAIL: Record<TrailRule, string> = { atr3: "3× ATR onder de hoogste slotkoers", atr4: "4× ATR onder de hoogste slotkoers", atr5: "5× ATR onder de hoogste slotkoers", ma_snel: "slot onder het snelle gemiddelde" };
const SETUPS: Record<string, string> = { beide: "uitbraak én terugval", uitbraak: "alleen uitbraken", terugval: "alleen terugval naar het gemiddelde" };

export const SWING_LEVERS: SwingLeverDef[] = [
  { key: "maFast", label: "Snel gemiddelde", values: [20, 30, 50], text: (v) => `${v} dagen` },
  { key: "maSlow", label: "Traag gemiddelde (trend)", values: [100, 150, 200], text: (v) => `${v} dagen` },
  { key: "lookback", label: "Uitbraak boven het hoogste slot van", values: [20, 30, 55], text: (v) => `${v} dagen` },
  { key: "stopAtr", label: "Eerste stop-loss", values: [2, 3, 4], text: (v) => `${v}× ATR onder de instap` },
  { key: "trail", label: "Meeschuivende stop", values: ["atr3", "atr4", "atr5", "ma_snel"], text: (v) => TRAIL[v as TrailRule] ?? String(v) },
  { key: "tpR", label: "Helft verkopen op", values: [0, 2, 3, 5], text: (v) => (Number(v) ? `+${v}R (${v}× het risico)` : "geen gedeeltelijke winstname") },
  { key: "timeDays", label: "Tijdstop", values: [60, 120, 240, 365], text: (v) => `na ${v} dagen` },
  { key: "riskPct", label: "Risico per trade", values: [0.005, 0.01, 0.02], text: (v) => `${pct(v)} van de portefeuille bij de stop` },
  { key: "maxPos", label: "Posities tegelijk", values: [3, 5, 8], text: (v) => `hoogstens ${v}` },
  { key: "rotate", label: "Winst naar BTC", values: [0, 0.25, 0.5, 1], text: (v) => (Number(v) ? `${pct(v)} van elke gerealiseerde winst` : "niets") },
  { key: "setups", label: "Instappen", values: ["beide", "uitbraak", "terugval"], text: (v) => SETUPS[String(v)] ?? String(v) },
  { key: "rs", label: "Alleen sterker dan BTC", values: ["aan", "uit"], text: (v) => (v === "aan" ? "ja (60 dagen)" : "nee") },
  { key: "regime", label: "Marktfilter", values: ["aan", "uit"], text: (v) => (v === "aan" ? "alleen als BTC boven zijn 200-daags gemiddelde staat" : "geen") },
];
export const SWING_LEVER = Object.fromEntries(SWING_LEVERS.map((d) => [d.key, d])) as Record<SwingKey, SwingLeverDef>;
export const SWING_DEFAULTS = Object.fromEntries(SWING_LEVERS.map((d) => [d.key, DEFAULT_PARAMS[d.key]])) as SwingValues;

/** Stored values checked against the registry (an unknown value falls back to the default). */
export function swingWithDefaults(stored: Partial<Record<string, unknown>> | null | undefined): SwingValues {
  const out = { ...SWING_DEFAULTS };
  for (const d of SWING_LEVERS) {
    const v = stored?.[d.key];
    if ((typeof v === "number" || typeof v === "string") && d.values.includes(v)) out[d.key] = v;
  }
  return out;
}

export const paramsOf = (v: SwingValues): SwingParams => ({
  maFast: Number(v.maFast), maSlow: Number(v.maSlow), lookback: Number(v.lookback), stopAtr: Number(v.stopAtr), trail: v.trail as TrailRule, tpR: Number(v.tpR),
  timeDays: Number(v.timeDays), riskPct: Number(v.riskPct), maxPos: Number(v.maxPos), rotate: Number(v.rotate), setups: v.setups as SwingParams["setups"], rs: v.rs as SwingParams["rs"], regime: v.regime as SwingParams["regime"],
});
export const swingLeverText = (key: SwingKey, v: LeverValue) => SWING_LEVER[key].text(v);

export const SWING_RULES = {
  /** Replay window: the older two thirds choose, the newest third (about six months) confirms */
  days: 540,
  judge: { minTrades: 8, ddShare: RULES.ddShare, ddEur: RULES.ddEur } satisfies JudgeRules,
  /** Folds of the newest third; the candidate must be ahead in at least `foldsNeeded` */
  folds: 3,
  foldsNeeded: 2,
  /** One change a week, one per lever per this many days; reviewed after the same period */
  lockDays: 28,
  perRun: 1,
  combos: 16,
} as const;

/** Folds of the newest third: the day-by-day difference summed per consecutive fold; ahead in enough of them, or why not. */
export function foldCheck(cur: Pair, cand: Pair, days: string[], folds: number = SWING_RULES.folds, need: number = SWING_RULES.foldsNeeded): string | null {
  if (!days.length) return "geen dagen om te vergelijken";
  const size = Math.ceil(days.length / folds);
  let ahead = 0;
  for (let f = 0; f < folds; f++) {
    const part = days.slice(f * size, (f + 1) * size);
    const diff = part.reduce((a, d) => a + (cand.conf.byDay[d] ?? 0) - (cur.conf.byDay[d] ?? 0), 0);
    if (diff > 0) ahead++;
  }
  return ahead >= need ? null : `beter over het geheel, maar maar in ${ahead} van de ${folds} delen van de nieuwste periode voor (minstens ${need} nodig)`;
}

export interface SwingExperiment extends SearchResult<SwingKey> { at: string; days: number; from: string; split: string; to: string }

/**
 * One run on the daily candles: the window ends at `to` (exclusive, the first day not known yet), the older two thirds
 * choose and the newest third confirms. Every replay starts flat with €100; nothing from `to` on is read.
 */
export function runSwingExperiment(m: Market, values: SwingValues, o: { to: string; days?: number; lastChange?: Partial<Record<SwingKey, string>>; seed?: number; combos?: number; now?: Date }): SwingExperiment {
  const days = o.days ?? SWING_RULES.days;
  const from = addDays(o.to, -days);
  const split = addDays(from, Math.round((days * 2) / 3));
  const memo = new Map<string, Pair>();
  const pair = (v: SwingValues): Pair => {
    const k = JSON.stringify(SWING_KEYS.map((x) => v[x]));
    let p = memo.get(k);
    if (!p) {
      const sel = runSwing(m, paramsOf(v), { from, to: split }).metrics as SwingMetrics;
      const conf = runSwing(m, paramsOf(v), { from: split, to: o.to }).metrics as SwingMetrics;
      p = { sel, conf };
      memo.set(k, p);
    }
    return p;
  };
  const confDays = m.days.filter((d) => d >= split && d < o.to);
  const x = searchLevers<SwingKey>(SWING_LEVERS, values, (v) => pair(v), {
    to: Date.parse(`${o.to}T00:00:00Z`), confDays, lastChange: o.lastChange, seed: o.seed ?? 1, combos: o.combos ?? SWING_RULES.combos, lockDays: SWING_RULES.lockDays,
    rules: SWING_RULES.judge, extra: (cur, cand) => foldCheck(cur, cand, confDays),
  });
  return { ...x, at: (o.now ?? new Date()).toISOString(), days, from, split, to: o.to };
}
