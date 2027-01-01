// European Real Estate Intelligence, how it keeps getting better (Jarne, 1 Jan: "constant moet aan het lopen zijn. Constant
// zichzelf slimmer maakt, zijn eigen data ook bijhoudt … dat kan binnen 6 maanden zijn … binnen 3 jaar … dat ik wel gewoon
// echt al een goede beslissing kan maken"): it looks up the weakest thing it knows, believes a number only when two searches
// that do not know each other agree, keeps every old answer, and checks afterwards which signs really came before rising prices.
import { type Category, type Country, type Fact, WEIGHTS, factProblem } from "./vastgoed.js";
import { type Table, cagr } from "./vastgoedOfficial.js";

const DAY = 86_400_000;
/** What it looks up itself (the rest comes from the official tables), with how much it weighs and the days it stays fresh. */
export const LOOKUPS: Record<string, { weight: number; days: number; unit: string; what: string }> = {
  gross_yield_pct: { weight: 10, days: 180, unit: "%", what: "average gross rental yield of existing apartments, national, long-term letting" },
  buyer_costs_pct: { weight: 8, days: 300, unit: "%", what: "all costs for a non-resident private investor buying an existing apartment of about EUR 150,000, as % of the price: transfer tax at the investor or second-home rate, notary, registration and the buyer's usual agent fee, added up" },
  nonresident_ltv_pct: { weight: 7, days: 270, unit: "%", what: "highest share of the price a local bank normally lends to an EU citizen who does not live in the country, for a home to let; 0 when practically impossible" },
  rental_tax_pct: { weight: 6, days: 300, unit: "%", what: "tax rate for a non-resident individual on long-term rental income of about EUR 7,000 a year" },
  cgt_pct: { weight: 4, days: 300, unit: "%", what: "tax rate on the gain for a non-resident individual who sells a let apartment after 6 years" },
  price_capital_eur_m2: { weight: 4, days: 180, unit: "euro/m2", what: "average price per square metre of existing apartments in the capital, in euro, transaction prices when they exist" },
  rent_capital_eur_m2_month: { weight: 4, days: 180, unit: "euro/m2 per month", what: "average monthly rent per square metre of apartments in the capital, in euro" },
  price_eur_m2: { weight: 3, days: 180, unit: "euro/m2", what: "average price per square metre of existing apartments, national, in euro" },
  sales_per_1000: { weight: 3, days: 365, unit: "per 1,000 inhabitants", what: "number of homes sold in the last full year per 1,000 inhabitants" },
  seller_costs_pct: { weight: 2, days: 365, unit: "%", what: "usual costs of selling an apartment as % of the price (agent and legal), without tax on the gain" },
  property_tax_pct: { weight: 2, days: 365, unit: "%", what: "yearly ownership tax on an apartment as % of its market value" },
  renovation_eur_m2: { weight: 2, days: 270, unit: "euro/m2", what: "typical cost of fully renovating an old apartment, per square metre, in euro" },
};
export interface Attempt { iso: string; field: string; at: string }
export interface Gap { iso: string; field: string; why: "missing" | "contradiction" | "one source" | "old" }

const site = (u?: string | null) => { try { return new URL(u ?? "").hostname.replace(/^www\./, ""); } catch { return ""; } };
/** An official count, or two sites that say about the same; else it rests on one site, or two sites contradict each other. */
export function standing(f: Fact): "sure" | "one source" | "contradiction" {
  if (/Eurostat|ECB|Wereldbank|OESO/.test(f.publisher)) return "sure";
  if (!site(f.url2) || site(f.url2) === site(f.url)) return "one source";
  return agree({ value: f.value, url: f.url }, { value: f.value2 ?? f.value, url: f.url2! }, f.unit) === "contradiction" ? "contradiction" : "sure";
}
/** Nobody asks the same again within this time: the web does not change in a week. */
export const REST_DAYS = 45;

/** The thing it knows worst that matters most, `order` = the countries from best to worst; null when it may rest. */
export function nextGap(countries: Country[], order: string[], past: Attempt[], now: Date): Gap | null {
  let best: (Gap & { points: number }) | null = null;
  for (const c of countries) {
    if (c.flags.some((x) => x.kind === "stop")) continue;
    const place = order.indexOf(c.iso), country = place < 0 ? 1.5 : place < 10 ? 3 : place < 20 ? 2 : 1;
    for (const [field, l] of Object.entries(LOOKUPS)) {
      if (past.some((p) => p.iso === c.iso && p.field === field && now.getTime() - Date.parse(p.at) < REST_DAYS * DAY)) continue;
      const f = c.facts[field], bad = !f || factProblem(field, f);
      const st = bad ? null : standing(f);
      const why: Gap["why"] | null = bad ? "missing" : st !== "sure" ? st : now.getTime() - Date.parse(f.accessed) > l.days * DAY ? "old" : null;
      if (!why) continue;
      const points = l.weight * country * (why === "missing" ? 3 : why === "old" ? 1 : why === "contradiction" ? 2.5 : 2);
      if (!best || points > best.points) best = { iso: c.iso, field, why, points };
    }
  }
  return best && { iso: best.iso, field: best.field, why: best.why };
}

export interface Answer { value: number; url: string }
/** Do two separate searches say the same? Percentages may differ 1 point or a tenth, prices 15%. */
export function agree(a: Answer | null, b: Answer | null, unit: string): "confirmed" | "one source" | "contradiction" | "nothing" {
  if (!a && !b) return "nothing";
  if (!a || !b) return "one source";
  const d = Math.abs(a.value - b.value), m = Math.max(Math.abs(a.value), Math.abs(b.value));
  const near = unit.startsWith("%") ? d <= Math.max(1, m * 0.1) : d <= m * 0.15;
  return !near ? "contradiction" : site(a.url) !== site(b.url) ? "confirmed" : "one source";
}

/** How ready he could decide: of the numbers that decide a purchase in these countries, which share stands on two sites or an official count, and is fresh. */
export function readiness(countries: Country[], isos: string[], now: Date): { pct: number; sure: number; of: number; open: string[] } {
  const open: string[] = []; let all = 0, ok = 0, of = 0, sure = 0;
  for (const iso of isos) {
    const c = countries.find((x) => x.iso === iso);
    if (!c) continue;
    for (const [field, l] of Object.entries(LOOKUPS)) {
      const f = c.facts[field], good = !!f && !factProblem(field, f) && standing(f) === "sure" && now.getTime() - Date.parse(f.accessed) <= l.days * DAY;
      all += l.weight; of++;
      if (good) { ok += l.weight; sure++; } else open.push(`${iso}:${field}`);
    }
  }
  return { pct: all ? Math.round((ok / all) * 100) : 0, sure, of, open };
}

// ---------- history ----------
export interface Mark { iso: string; score: number; parts: Partial<Record<Category, number>> }
/** Who moved up or down, and through which categories (a point or more). */
export function explainMoves(was: Mark[], is: Mark[]) {
  return is.flatMap((n, i) => {
    const at = was.findIndex((w) => w.iso === n.iso), w = was[at];
    if (!w || (at === i && Math.abs(w.score - n.score) < 1)) return [];
    const because = (Object.keys(WEIGHTS) as Category[]).map((k) => ({ category: k, change: Math.round(((n.parts[k] ?? 0) - (w.parts[k] ?? 0)) * 10) / 10 })).filter((x) => Math.abs(x.change) >= 1).sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
    return [{ iso: n.iso, from: at + 1, to: i + 1, scoreFrom: w.score, scoreTo: n.score, because }];
  });
}

// ---------- which signs came true ----------
const ranks = (x: number[]) => { const s = [...x].sort((a, b) => a - b); return x.map((v) => (s.indexOf(v) + s.lastIndexOf(v)) / 2); };
/** Rank correlation: 1 = always the same order, 0 = nothing, -1 = always the opposite. */
export function spearman(a: number[], b: number[]): number {
  const x = ranks(a), y = ranks(b), mx = x.reduce((s, v) => s + v, 0) / x.length, my = y.reduce((s, v) => s + v, 0) / y.length;
  const sxy = x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0), sx = x.reduce((s, v) => s + (v - mx) ** 2, 0), sy = y.reduce((s, v) => s + (v - my) ** 2, 0);
  return sx && sy ? sxy / Math.sqrt(sx * sy) : 0;
}
export interface SignResult { sign: string; label: string; correlation: number; countries: number; periods: string[]; each: number[] }
/** For each sign we score on: how well did it, measured at the start, order the countries by real price growth in the 5 years after? */
export function backtest(t: Record<string, Table>, isos: string[], starts = [2010, 2015, 2020]): SignResult[] {
  const at = (k: string, c: string, y: number) => t[k]?.[c]?.[String(y)];
  const grow = (k: string, c: string, a: number, b: number) => { const x = at(k, c, a), y = at(k, c, b); return x && y ? cagr(x, y, b - a) : null; };
  const real = (c: string, a: number, b: number) => { const p = grow("hpi", c, a, b), i = grow("cpi", c, a, b); return p == null || i == null ? null : p - i; };
  const signs: [string, string, (c: string, y: number) => number | null][] = [
    ["income_growth", "Inkomen groeide snel in de 5 jaar ervoor", (c, y) => grow("incomeEur", c, y - 5, y) ?? grow("income", c, y - 5, y)],
    ["population_growth", "Bevolking groeide in de 5 jaar ervoor", (c, y) => grow("pop", c, y - 5, y)],
    ["past_prices", "Prijzen stegen al in de 5 jaar ervoor", (c, y) => real(c, y - 5, y)],
    ["cheap_vs_income", "Woningen waren goedkoop tegenover het inkomen", (c, y) => {
      const r: number[] = []; for (let i = y - 9; i <= y; i++) { const p = at("hpi", c, i), n = at("income", c, i); if (p && n) r.push(p / n); }
      const now = at("hpi", c, y), inc = at("income", c, y);
      return now && inc && r.length >= 5 ? -(now / inc) / (r.reduce((a, b) => a + b, 0) / r.length) : null;
    }],
  ];
  return signs.flatMap(([sign, label, f]) => {
    const each: number[] = [], periods: string[] = []; let countries = 0;
    for (const y of starts) {
      const rows = isos.flatMap((c) => { const s = f(c, y), o = real(c, y, y + 5); return s == null || o == null ? [] : [[s, o]]; });
      // Fewer than ten countries prove nothing.
      if (rows.length < 10) continue;
      each.push(Math.round(spearman(rows.map((r) => r[0]), rows.map((r) => r[1])) * 100) / 100); periods.push(`${y}-${y + 5}`); countries = Math.max(countries, rows.length);
    }
    return each.length ? [{ sign, label, correlation: Math.round((each.reduce((a, b) => a + b, 0) / each.length) * 100) / 100, countries, periods, each }] : [];
  });
}
export type { Fact };
