// The twelve rankings (25.3), the labels (25.6) and the alerts (25.14) of the investment agent. All counted from the same figures.
import type { Fund, StockScore } from "./wealthScore.js";
import { scoreFund } from "./wealthScore.js";
import type { Kind } from "./wealthMath.js";
import type { Company, Valuation } from "./wealthStocks.js";

export interface Quote { value: number; currency: string; at: string; offTopPct: number; monthPct: number | null; yearPct: number | null }
export interface Quotes { at: string; list: Record<string, Quote>; failed?: string[] }
export interface StockRow { symbol: string; name: string; sector: string; themes: string[]; at: string; priceAt: string; figures: Omit<Company, "peYears">; valuation: Valuation; score: StockScore; source: string }

export type Label = "consider" | "weakness" | "hold" | "research" | "avoid";
/** What a company he does not own gets: never stronger than the calculation, and weaker when the committee found it weaker. */
export function stockLabel(r: StockRow, stance?: "stronger" | "same" | "weaker"): Label {
  if (r.score.action === "Avoid") return "avoid";
  if (r.score.action === "Research further") return "research";
  if (r.score.action === "Wait for better valuation") return r.score.verdict === "Overvalued" && (r.score.score ?? 0) < 55 ? "avoid" : "weakness";
  // Nothing counts as a candidate before somebody argued against it.
  return !stance ? "research" : stance === "weaker" ? "weakness" : "consider";
}

export interface Pick { id: string; name: string; score: number; verdict: string; why: string }
const sec = (r: StockRow, ...s: string[]) => s.includes(r.sector), pt = (r: StockRow, id: string) => { const p = r.score.parts.find((x) => x.id === id); return p?.points == null ? 0 : p.points / p.weight; };
const pick = (r: StockRow, why: string): Pick => ({ id: r.symbol, name: r.name, score: r.score.score!, verdict: r.score.verdict, why });
const d = (x: number | null | undefined, n = 0) => (x == null ? "onbekend" : x.toFixed(n).replace(".", ","));
/** Only companies with a score; one with a critical risk is never in a list of best. */
export function rankings(rows: StockRow[], funds: Fund[], _q: Quotes | null) {
  const ok = rows.filter((r) => r.score.score != null && !r.score.critical.length && r.score.verdict !== "Avoid"), by = (f: (r: StockRow) => number, l = ok) => [...l].sort((a, b) => f(b) - f(a));
  const total = (r: StockRow) => r.score.score!, off = (r: StockRow) => (r.valuation.base ? (1 - r.valuation.price / r.valuation.base) * 100 : -Infinity), cheap = (r: StockRow) => `${d(Math.abs(off(r)))}% ${off(r) >= 0 ? "onder" : "boven"} onze middelste schatting`;
  const etf = (l: Fund[]): Pick[] => l.map((f) => ({ f, s: scoreFund(f) })).filter((x) => x.s.score != null).sort((a, b) => b.s.score! - a.s.score!).map(({ f, s }) => ({ id: f.isin, name: f.name, score: s.score!, verdict: "", why: s.parts.filter((p) => p.points != null).sort((a, b) => b.points! / b.weight - a.points! / a.weight)[0].why }));
  const covered = (r: StockRow) => r.figures.fcf != null && r.valuation.dividendYieldPct > 0 && (r.valuation.fcfYieldPct ?? 0) > r.valuation.dividendYieldPct * 1.2;
  return {
    etfs: etf(funds.filter((f) => /^Equity, World$/.test(f.category))),
    stocks: by(total).slice(0, 10).map((r) => pick(r, cheap(r))),
    dividend: by((r) => total(r) + r.valuation.dividendYieldPct * 5, ok.filter((r) => r.valuation.dividendYieldPct >= 2 && covered(r))).slice(0, 10).map((r) => pick(r, `${d(r.valuation.dividendYieldPct, 1)}% dividend, ruim gedekt door de kasstroom`)),
    growth: by((r) => total(r) + pt(r, "growth") * 30, ok.filter((r) => (r.figures.growth5 ?? 0) >= 8)).slice(0, 10).map((r) => pick(r, `omzet groeide ${d(r.figures.growth5)}% per jaar`)),
    undervalued: by(off, ok.filter((r) => off(r) > 0 && r.score.score! >= 55)).slice(0, 10).map((r) => pick(r, cheap(r))),
    technology: by(total, ok.filter((r) => sec(r, "tech", "internet", "cyber"))).slice(0, 10).map((r) => pick(r, cheap(r))),
    ai: by(total, ok.filter((r) => r.themes.includes("ai"))).slice(0, 10).map((r) => pick(r, cheap(r))),
    semis: by(total, ok.filter((r) => sec(r, "semis"))).slice(0, 10).map((r) => pick(r, cheap(r))),
    emerging: etf(funds.filter((f) => /Emerging/.test(f.category))),
    defensive: by((r) => total(r) + pt(r, "risk") * 20, ok.filter((r) => sec(r, "consumer", "health", "telecom", "utilities"))).slice(0, 10).map((r) => pick(r, r.score.parts.find((p) => p.id === "risk")!.why)),
  };
}

export interface Alert { key: string; asset: string; title: string; what: string; line: string }
const LIMIT: Partial<Record<Kind, string>> = { world: "aandelen", btc: "bitcoin", eth: "andere munten", gold: "goud", cash: "geldmarkt", govt: "staatsobligaties", stocks: "losse bedrijven", em: "opkomende markten", small: "kleine bedrijven", tech: "technologie" };
/** Only what would make him look at the plan again. No euro amounts: the line goes to Telegram. */
export function alertsFor(q: Quotes, rows: StockRow[], wandered: { kind: Kind; nowPct: number; targetPct: number }[]): Alert[] {
  const out: Alert[] = [], add = (key: string, asset: string, title: string, what: string) => out.push({ key, asset, title, what, line: `${title}. ${what}` });
  const step = (x: number | undefined, steps: number[]) => (x == null ? null : [...steps].sort((a, b) => b - a).find((s) => -x >= s) ?? null);
  const w = step(q.list.ACWI?.offTopPct, [10, 15, 20, 30, 40, 50]), b = step(q.list["BTC-USD"]?.offTopPct, [30, 50, 70]), g = step(q.list["GC=F"]?.offTopPct, [20, 30]);
  if (w) add(`world${w}`, "world", `Wereldaandelen staan ${w}% of meer onder hun top van het jaar`, w >= 20 ? "Het plan verandert niet: blijf elke maand kopen. Kijk op Beleggen wat je bij deze daling kunt doen." : "Dit komt geregeld voor. Gewoon doorgaan met je maandbedrag.");
  if (b) add(`btc${b}`, "btc", `Bitcoin staat ${b}% of meer onder zijn top van het jaar`, "Koop niet meer dan je vaste deel; dit kan nog jaren dalen.");
  if (g) add(`gold${g}`, "gold", `Goud staat ${g}% of meer onder zijn top van het jaar`, "Goud blijft spreiding, geen koopje op zich.");
  for (const r of rows) {
    const now = q.list[r.symbol]?.value, v = r.valuation;
    if (now && v.entry && now <= v.entry && v.price > v.entry && !r.score.critical.length && (r.score.score ?? 0) >= 60 && r.score.confidence !== "Low") add(`entry:${r.symbol}`, `stock:${r.symbol}`, `${r.name} is onder onze instapprijs gezakt`, "Kijk eerst waarom: een lagere prijs kan ook een slechter bedrijf betekenen.");
  }
  const far = wandered.find((x) => x.nowPct > x.targetPct + 10); if (far) add(`drift:${far.kind}`, "portfolio", `Je hebt te veel ${LIMIT[far.kind] ?? far.kind} tegenover je plan`, "Koop de volgende maanden de andere delen bij; verkopen hoeft meestal niet.");
  return out;
}
