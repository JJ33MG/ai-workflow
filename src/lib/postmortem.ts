// The learning trader's post-mortem (Jarne, 12 Dec): every night the biggest winners, the biggest losers and a random
// few of the last day, each as a compact fact sheet from the journal. Claude is asked why each won or lost and which
// feature mattered, and may propose lessons only as conditions on existing features; those go to the walk-forward test.
// Pure: no database, no network.
import type { Candle } from "./marketContext.js";
import { lessonLabel } from "./lessons.js";

export interface PmEntry {
  id: string;
  label: string | null;
  symbol: string;
  market: string | null;
  side: string;
  trader: string | null;
  at: Date;
  closedAt: Date | null;
  ret: number | null;
  durationMin: number | null;
  exitReason: string | null;
  features: unknown;
  info: unknown;
  score: number | null;
  decision: string | null;
}

export interface PickPlan { winners: number; losers: number; random: number }
export const NIGHT: PickPlan = { winners: 3, losers: 3, random: 2 };
export const LIGHT: PickPlan = { winners: 2, losers: 2, random: 1 };

/** The biggest winners, the biggest losers and a random sample of the rest (each trade once). */
export function pickForPostmortem<T extends { ret: number | null }>(entries: T[], plan: PickPlan, rand: () => number = Math.random): { winners: T[]; losers: T[]; random: T[] } {
  const done = entries.filter((e) => e.ret != null && Number.isFinite(e.ret));
  const sorted = [...done].sort((a, b) => b.ret! - a.ret!);
  const winners = sorted.filter((e) => e.ret! > 0).slice(0, plan.winners);
  const losers = sorted.filter((e) => e.ret! < 0).reverse().slice(0, plan.losers);
  const rest = sorted.filter((e) => !winners.includes(e) && !losers.includes(e));
  const random: T[] = [];
  while (random.length < plan.random && rest.length) random.push(rest.splice(Math.floor(rand() * rest.length), 1)[0]);
  return { winners, losers, random };
}

const sgn = (x: number) => `${x >= 0 ? "+" : "−"}${Math.abs(x * 100).toFixed(1)}%`;
const dur = (min: number) => (min < 60 ? `${Math.round(min)} min` : min < 48 * 60 ? `${(min / 60).toFixed(1)} uur` : `${(min / 1440).toFixed(1)} dagen`);

/** How the price went during the trade, from hourly candles: the best and worst moment for this side. */
export function pricePath(candles: Candle[], entryPx: number, side: string): string | null {
  if (!candles.length || !(entryPx > 0)) return null;
  const hi = Math.max(...candles.map((c) => c.h)) / entryPx - 1;
  const lo = Math.min(...candles.map((c) => c.l)) / entryPx - 1;
  const [best, worst] = side === "short" ? [-lo, -hi] : [hi, lo];
  return `tijdens de trade op zijn best ${sgn(best)}, op zijn slechtst ${sgn(worst)} (koers, voor kosten)`;
}

/** One compact line per trade: everything known at entry, the result and how it ended. */
export function factSheet(e: PmEntry, path?: string | null): string {
  const f = Object.entries((e.features ?? {}) as Record<string, string>).filter(([k]) => k !== "hold").map(([k, v]) => `${k}=${v}`).join(", ");
  const info = Object.entries((e.info ?? {}) as Record<string, unknown>).filter(([, v]) => typeof v === "number").map(([k, v]) => `${k}=${Math.round((v as number) * 1000) / 1000}`).join(", ");
  return [
    `[${e.id}] ${e.label ?? e.symbol} (${e.market ?? "?"}, ${e.side}), trader ${e.trader ?? "?"}`,
    `kenmerken bij instap: ${f || "geen"}`,
    info ? `cijfers: ${info}` : null,
    `resultaat na kosten ${e.ret == null ? "?" : sgn(e.ret)}, ${e.durationMin == null ? "" : `na ${dur(e.durationMin)}, `}${e.exitReason ?? ""}`,
    e.decision ? `eigen oordeel vooraf: ${e.decision} (score ${Math.round(e.score ?? 0)})` : null,
    path ?? null,
  ].filter(Boolean).join(" | ");
}

/** The allowed features and their values, for the prompt (conditions may only use these). */
export function featureMenu(known: Map<string, Set<string>>): string {
  return [...known.entries()].filter(([k]) => k !== "hold").sort(([a], [b]) => a.localeCompare(b)).map(([k, vs]) => `${k}: ${[...vs].sort().join(" | ")}`).join("\n");
}

export const POSTMORTEM_SYSTEM =
  "Je bent de lerende trader van Jarne (papier, geen echt geld). Je krijgt feitenfiches van afgesloten papieren trades: wat bekend was bij instap, " +
  "het resultaat na kosten en hoe het eindigde. Zeg per trade in één korte Nederlandse zin waarom hij volgens de cijfers won of verloor, en welk kenmerk het meest telde " +
  "(de naam van één kenmerk uit de lijst). Stel daarna hoogstens 3 kandidaat-lessen voor, elk als 1 tot 3 voorwaarden (kenmerk = waarde) uit de lijst van toegestane " +
  "kenmerken en waarden, met richting win (beter dan gemiddeld) of lose (slechter), en één zin waarom. Gebruik nooit iets buiten die lijst en nooit 'hold' (pas achteraf bekend). " +
  "Een paar trades bewijzen niets: lessen worden pas bewaard als ze op latere trades standhouden. Verzin niets; geen beleggingsadvies.";

export interface PmAnswer { trades: { id: string; why: string; feature: string }[]; lessons: { conditions: { dim: string; value: string }[]; direction: "win" | "lose"; why: string }[] }

/** What the dashboard keeps of one post-mortem. */
export interface StoredPostmortem {
  at: string;
  kind: "nacht" | "middag";
  trades: { id: string; label: string; ret: number | null; group: "winnaar" | "verliezer" | "steekproef"; why: string; feature: string }[];
  lessons: { key: string; label: string; direction: "win" | "lose"; why: string; accepted: boolean; note?: string }[];
  error?: string;
}

export const labelOf = (key: string) => lessonLabel(key);
