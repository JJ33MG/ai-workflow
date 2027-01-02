// Phase 2 (Jarne, 2 Jan: "begin maar aan fase 2"): cities. The same nine parts as the countries; what no city number can
// say (a loan for a non-resident, the law, the tax) comes from the country. Pure: no model scores or calculates.
import { ASSUMPTIONS, CATEGORY_NL, type Category, type Confidence, type Country, type Fact, MIN_KNOWN, REFERENCE_PRICE, type TextFact, UNREAD, type Verdict, WEIGHTS, dealModel, factProblem, scoreCountry } from "./vastgoed.js";

export interface City { id: string; iso: string; name: string; facts: Record<string, Fact | null>; texts: Record<string, TextFact>; gaps: string[] }
/** Where two sources differ, the one that is worse for him counts. */
const LOW = new Set(["rent_m2_month", "gross_yield_pct", "rent_change_1y_pct", "sales_per_1000"]), HIGH = new Set(["price_m2", "vacancy_pct", "days_on_market", "unemployment_pct"]);
export function cityNum(c: City, k: string): number | null {
  const f = c.facts[k];
  if (!f || factProblem(k, f)) return null;
  const two = f.value2 == null || factProblem(k, { ...f, value: f.value2 }) ? f.value : f.value2;
  return LOW.has(k) ? Math.min(f.value, two) : HIGH.has(k) ? Math.max(f.value, two) : f.value;
}
/** The lowest of what sources report and of rent against price (the first figure of each: sold with registered, asking with asking); `own` when only our own sum exists. */
export function cityYield(c: City): { gross: number; own: boolean } | null {
  const said = cityNum(c, "gross_yield_pct"), first = (k: string) => { const f = c.facts[k]; return f && !factProblem(k, f) ? f.value : null; }, price = first("price_m2"), signed = c.facts.rent_m2_month?.basis === "transaction" && c.facts.price_m2?.basis === "asking", rent = (signed ? c.facts.rent_m2_month!.value2 : null) ?? first("rent_m2_month"), sum = price && rent ? (rent * 1200) / price : null;
  if (said == null && sum == null) return null;
  return { gross: Math.min(said ?? Infinity, sum ?? Infinity), own: said == null };
}
export function cityNet(c: City, land: Country): { gross: number; beforeTax: number; afterTax: number } | null {
  const y = cityYield(c), at = (k: string) => { const f = land.facts[k]; return f && !factProblem(k, f) ? Math.max(f.value, f.value2 ?? f.value) : null; }, buy = at("buyer_costs_pct");
  if (!y || buy == null) return null;
  const m = dealModel({ price: REFERENCE_PRICE, buyerCostsPct: buy, monthlyRent: (REFERENCE_PRICE * y.gross) / 1200, years: 1, opex: { ...ASSUMPTIONS, propertyTaxPct: at("property_tax_pct") ?? ASSUMPTIONS.propertyTaxPct } });
  return { gross: y.gross, beforeTax: m.netYieldPct, afterTax: m.netYieldPct * (1 - (at("rental_tax_pct") ?? 25) / 100) };
}

/** [fact, share of the part, value that earns 0, value that earns everything, what it says]. */
type Rule = [string, number, number, number, string];
const RULES: Record<"appreciation" | "value" | "demand" | "economy" | "exit", Rule[]> = {
  appreciation: [
    ["income_growth_5y_pa", 0.4, 0, 8, "inkomen per inwoner in euro, groei per jaar over 5 jaar"],
    ["population_5y_pa", 0.35, -1, 1.5, "bevolking, groei per jaar over 5 jaar"],
    ["price_change_5y_pct", 0.25, 0, 60, "woningprijs over 5 jaar, % samen (telt maar voor een deel: verleden is geen belofte)"],
  ],
  value: [
    ["price_years", 0.6, 18, 6, "prijs van 60 m² in jaren inkomen van één inwoner van de streek (lager is goedkoper)"],
    ["yield", 0.4, 3, 8, "huur tegenover prijs, %"],
  ],
  demand: [
    ["rent_change_1y_pct", 0.35, -2, 8, "huurprijzen, verandering in een jaar, %"],
    ["population_5y_pa", 0.25, -1, 1.5, "bevolking, groei per jaar"],
    ["students_per_1000", 0.2, 0, 120, "studenten per 1.000 inwoners van de streek"],
    ["vacancy_pct", 0.2, 15, 2, "leegstand, %"],
  ],
  economy: [
    ["employment_growth_3y_pa", 0.35, -1, 2.5, "banen, groei per jaar over 3 jaar"],
    ["unemployment_pct", 0.3, 12, 3, "werkloosheid, %"],
    ["gdp_vs_country", 0.35, 60, 150, "economie per inwoner tegenover het land (100 = gelijk)"],
  ],
  exit: [
    ["sales_per_1000", 0.5, 2, 14, "verkochte woningen per 1.000 inwoners per jaar"],
    ["days_on_market", 0.2, 180, 30, "dagen om te verkopen"],
    ["buyer_costs_pct", 0.3, 14, 2, "kosten die de volgende koper betaalt, %"],
  ],
};
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const nl = (x: number) => String(Math.round(x * 100) / 100).replace(".", ",");
const host = (u?: string | null) => { try { return new URL(u ?? "").hostname.replace(/^www\./, ""); } catch { return ""; } };
const twice = (f?: Fact | null) => !!f?.url2 && f.value2 != null && host(f.url2) !== "" && host(f.url2) !== host(f.url);

export function scoreCity(c: City, land: Country) {
  const net = cityNet(c, land), from = scoreCountry(land), y = cityYield(c);
  const value = (k: string): number | null => {
    if (k === "yield") return y?.gross ?? null;
    if (k === "buyer_costs_pct") return land.facts[k]?.value ?? null;
    if (k === "price_years") { const p = cityNum(c, "price_m2"), g = cityNum(c, "income_per_head"); return p && g ? (p * 60) / g : null; }
    if (k === "students_per_1000") { const s = cityNum(c, "students"), n = cityNum(c, "population"); return s != null && n ? (s / n) * 1000 : null; }
    return cityNum(c, k);
  };
  const categories = (Object.keys(WEIGHTS) as Category[]).map((id) => {
    const weight: number = WEIGHTS[id];
    if (id === "financing" || id === "risk" || id === "tax") { const x = from.categories.find((k) => k.id === id)!; return { id, name: CATEGORY_NL[id], weight, known: x.known, points: x.points, parts: [{ fact: id, share: 1, got: x.points == null ? null : x.points / weight, why: `van het land: ${land.name}` }] }; }
    const parts = id === "rent" ? [{ fact: "net", share: 1, got: net ? clamp((net.afterTax - 0.5) / 4) : null, why: net ? `bruto ${nl(net.gross)}%, naar schatting ${nl(net.beforeTax)}% netto en ${nl(net.afterTax)}% na belasting` : "huur of prijs niet gevonden" }]
      : RULES[id].map(([fact, share, zero, all, what]) => { let v = value(fact), of = "";
        // Few cities publish sales; then the country's own figure stands in, and says so.
        if (v == null && fact === "sales_per_1000" && land.facts[fact]) { v = land.facts[fact]!.value; of = " (cijfer van het hele land)"; }
        return { fact, share, got: v == null ? null : clamp((v - zero) / (all - zero)), why: `${what}: ${v == null ? "niet gevonden" : nl(v)}${of}` }; });
    const known = parts.reduce((s, p) => s + (p.got == null ? 0 : p.share), 0), points = known < 0.5 ? null : (parts.reduce((s, p) => s + (p.got ?? 0) * p.share, 0) / known) * weight;
    return { id, name: CATEGORY_NL[id], weight, known, points, parts };
  });
  const got = categories.filter((x) => x.points != null), knownPct = got.reduce((s, x) => s + x.weight * x.known, 0), enough = knownPct >= MIN_KNOWN && net != null;
  const score = enough ? (got.reduce((s, x) => s + x.points!, 0) / got.reduce((s, x) => s + x.weight, 0)) * 100 : null;
  // A number only seen in a list of search results was never read on the page itself.
  // One site saying what homes earn is not enough: a second site, or rent against price, has to agree.
  const has = (k: string) => cityNum(c, k) != null, rentTwice = twice(c.facts.gross_yield_pct) || (has("price_m2") && has("rent_m2_month") && (has("gross_yield_pct") || (twice(c.facts.price_m2) && twice(c.facts.rent_m2_month))));
  const sure = ["price_m2", "rent_m2_month"].every((k) => twice(c.facts[k]) && !c.facts[k]!.note?.includes(UNREAD));
  const confidence: Confidence = !enough ? "Insufficient" : knownPct >= 90 && sure && from.confidence !== "Low" ? "High" : knownPct >= 80 && rentTwice ? "Medium" : "Low";
  const at = (id: Category) => { const x = categories.find((k) => k.id === id)!; return (x.points ?? 0) / x.weight; }, weak = got.filter((x) => x.points! / x.weight < 0.25).length;
  const verdict: Verdict = land.flags.some((x) => x.kind === "stop") ? "Reject" : score == null ? "Requires further research"
    : score >= 65 && weak === 0 && confidence === "High" && (["rent", "financing", "risk", "exit"] as const).every((k) => at(k) >= 0.4) ? "Strong investment candidate"
    : confidence === "Low" ? "Requires further research"
    : score >= 58 && weak <= 1 && at("rent") >= 0.25 && at("risk") >= 0.4 ? "Potential investment candidate"
    : score >= 55 && at("risk") < 0.4 ? "Speculative opportunity" : score >= 48 ? "Requires further research" : "Reject";
  return { id: c.id, iso: c.iso, name: c.name, score, knownPct, confidence, verdict, categories, net };
}
export type ScoredCity = ReturnType<typeof scoreCity>;
export function rankCities(list: City[], lands: Country[]) {
  const by = new Map(lands.map((l) => [l.iso, l])), all = list.filter((c) => by.has(c.iso)).map((c) => scoreCity(c, by.get(c.iso)!));
  const best = (l: ScoredCity[]) => l.sort((a, b) => (b.score ?? -1) - (a.score ?? -1)), sure = (x: ScoredCity) => x.score != null && x.confidence !== "Low";
  // A high score on thin numbers never leads the list.
  return { ranked: best(all.filter(sure)), unknown: best(all.filter((x) => !sure(x))) };
}
