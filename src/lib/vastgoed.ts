// European Real Estate Intelligence, the pure part (Jarne, 1 Jan; the full assignment: docs/vastgoed/). Every number the
// agent shows is a stored fact with its source, or is worked out here from such facts. No model ever scores or calculates.

export type FactKind = "verified" | "estimated" | "forecast" | "judgement";
export interface Fact {
  value: number; unit: string; period: string; publisher: string; url: string; accessed: string; kind: FactKind;
  url2?: string | null; value2?: number | null; basis?: string | null; scope?: string | null; note?: string | null;
}
export interface TextFact { text: string; url: string | null; url2?: string | null; publisher?: string | null; asOf?: string | null }
export interface Flag { kind: "stop" | "warn"; text: string; url: string }
export interface Country { iso: string; name: string; facts: Record<string, Fact | null>; texts: Record<string, TextFact>; gaps: string[]; flags: Flag[] }

// ---------- facts ----------

/** What a sane value looks like; outside it the number is a reading error until someone looks. */
const SANE: Record<string, [number, number]> = {
  gross_yield_pct: [1, 16], gross_yield_capital_pct: [1, 16], buyer_costs_pct: [0, 25], seller_costs_pct: [0, 15], property_tax_pct: [0, 3], rental_tax_pct: [0, 60], cgt_pct: [0, 60],
  nonresident_ltv_pct: [0, 100], mortgage_rate_pct: [0, 60], price_eur_m2: [200, 20_000], price_capital_eur_m2: [300, 25_000], rent_capital_eur_m2_month: [2, 60], renovation_eur_m2: [100, 5000], vacancy_pct: [0, 60],
};
/** Said by the build about a number whose page nobody opened. */
export const UNREAD = "Gezien in zoekresultaten, pagina niet geopend.";
const host = (u?: string | null) => { try { const x = new URL(u ?? ""); return /^https?:$/.test(x.protocol) && !/\s/.test(u!) ? x.hostname.replace(/^www\./, "") : ""; } catch { return ""; } };

/** Why this number may not be used, or null. */
export function factProblem(field: string, f: Fact): string | null {
  if (!Number.isFinite(f.value)) return "geen getal";
  if (!host(f.url)) return "geen geldige bron";
  if (!f.period?.trim()) return "geen periode";
  const s = SANE[field];
  return s && (f.value < s[0] || f.value > s[1]) ? `buiten ${s[0]} tot ${s[1]}: eerst nakijken` : null;
}
/** Where two sources differ, the one that is worse for him counts: a lower rent, a smaller loan, higher costs and taxes. */
const CAUTIOUS: Record<string, "min" | "max"> = { gross_yield_pct: "min", nonresident_ltv_pct: "min", sales_per_1000: "min", buyer_costs_pct: "max", seller_costs_pct: "max", property_tax_pct: "max", rental_tax_pct: "max", cgt_pct: "max" };
const num = (c: Country, k: string): number | null => {
  const f = c.facts[k];
  if (!f || factProblem(k, f)) return null;
  const second = f.value2 != null && !factProblem(k, { ...f, value: f.value2 }) ? f.value2 : f.value;
  return CAUTIOUS[k] ? Math[CAUTIOUS[k]](f.value, second) : f.value;
};

// ---------- money ----------

/** Cautious running costs, the same everywhere so countries compare. An estimate of ours, shown as such. */
export const ASSUMPTIONS = {
  /** % of the yearly rent */ vacancyPct: 7, nonPaymentPct: 2, managementPct: 10,
  /** % of the home's price a year */ maintenancePct: 0.8, insurancePct: 0.15, ownerChargesPct: 0.3, propertyTaxPct: 0.1,
  /** accountant, returns, bank: a fixed amount a year */ adminEur: 400,
};
/** The home the country comparison uses. */
export const REFERENCE_PRICE = 150_000;

export function mortgagePayment(loan: number, ratePct: number, years: number): number {
  const r = ratePct / 1200, n = years * 12;
  return r === 0 ? loan / n : (loan * r) / (1 - (1 + r) ** -n);
}
const npvAt = (flows: number[], r: number) => flows.reduce((s, x, t) => s + x / (1 + r) ** t, 0);
/** Yearly internal rate of return, or null when the money never comes back at all. */
export function irr(flows: number[]): number | null {
  if (!flows.some((x) => x > 0) || !flows.some((x) => x < 0)) return null;
  let lo = -0.9999, hi = 10;
  if (npvAt(flows, lo) * npvAt(flows, hi) > 0) return null;
  for (let i = 0; i < 200; i++) { const mid = (lo + hi) / 2; if (npvAt(flows, mid) * npvAt(flows, lo) > 0) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

export interface Deal {
  price: number; buyerCostsPct: number; monthlyRent: number; years: number;
  renovation?: number; contingencyPct?: number; furnishing?: number; monthsUntilLet?: number; valueAfterRenovation?: number;
  ltvPct?: number; ratePct?: number; loanYears?: number;
  rentGrowthPct?: number; growthPct?: number; costGrowthPct?: number; sellerCostsPct?: number; cgtPct?: number; rentalTaxPct?: number; discountPct?: number;
  opex?: typeof ASSUMPTIONS;
  /** One-off bad luck in year 1, and a longer wait for the sale (extra costs at the end). */
  shockYear1?: number; monthsToSell?: number; exitHaircutPct?: number;
}

/** One investment over its life. Growth is 0 unless given: a rise in price is never assumed silently. */
export function dealModel(d: Deal) {
  const o = d.opex ?? ASSUMPTIONS;
  const reno = (d.renovation ?? 0) * (1 + (d.contingencyPct ?? (d.renovation ? 15 : 0)) / 100);
  const totalInvestment = d.price * (1 + d.buyerCostsPct / 100) + reno + (d.furnishing ?? 0);
  const loan = (d.price * (d.ltvPct ?? 0)) / 100;
  const equity = totalInvestment - loan;
  const gross = d.monthlyRent * 12;
  const fixed = (d.price * (o.maintenancePct + o.insurancePct + o.ownerChargesPct + o.propertyTaxPct)) / 100 + o.adminEur;
  const keep = 1 - (o.vacancyPct + o.nonPaymentPct + o.managementPct) / 100;
  const noi = gross * keep - fixed;
  const loanYears = d.loanYears ?? 25, rate = d.ratePct ?? 0;
  const debtService = loan ? mortgagePayment(loan, rate, loanYears) * 12 : 0;
  const taxOf = (n: number, interest: number) => Math.max(0, n - interest) * ((d.rentalTaxPct ?? 0) / 100);

  const flows = [-equity];
  let open = loan, cash1 = 0, worst = Infinity, paid = 0;
  for (let y = 1; y <= d.years; y++) {
    const g = (1 + (d.rentGrowthPct ?? 0) / 100) ** (y - 1), c = (1 + (d.costGrowthPct ?? 0) / 100) ** (y - 1);
    const letShare = y === 1 ? 1 - Math.min(12, d.monthsUntilLet ?? 0) / 12 : 1;
    const n = gross * g * keep * letShare - fixed * c;
    let interest = 0;
    if (y <= loanYears) for (let m = 0; m < 12 && open > 0.005; m++) { const i = (open * rate) / 1200; interest += i; open -= debtService / 12 - i; }
    const cf = n - (y <= loanYears ? debtService : 0) - taxOf(n, interest) - (y === 1 ? d.shockYear1 ?? 0 : 0);
    if (y === 1) cash1 = cf;
    worst = Math.min(worst, cf); paid += cf; flows.push(cf);
  }
  open = Math.max(0, open);
  const value = (d.valueAfterRenovation ?? d.price) * (1 + (d.growthPct ?? 0) / 100) ** d.years * (1 - (d.exitHaircutPct ?? 0) / 100);
  const costs = (value * (d.sellerCostsPct ?? 0)) / 100 + ((d.monthsToSell ?? 0) / 12) * (fixed + debtService);
  const tax = Math.max(0, value - costs - totalInvestment) * ((d.cgtPct ?? 0) / 100);
  const netProceeds = value - costs - tax - open;
  flows[d.years] += netProceeds;
  const r = irr(flows);
  return {
    totalInvestment, loan, equity, noi, debtService, flows,
    ltvPct: (loan / d.price) * 100, grossYieldPct: (gross / totalInvestment) * 100, netYieldPct: (noi / totalInvestment) * 100,
    annualCashFlow: cash1, cashOnCashPct: ((noi - debtService) / equity) * 100, dscr: debtService ? noi / debtService : null,
    breakEvenOccupancyPct: gross ? Math.min(999, ((fixed + debtService) / (gross * (1 - (o.nonPaymentPct + o.managementPct) / 100))) * 100) : null,
    exit: { value, costs, tax, openLoan: open, netProceeds },
    irrPct: r == null ? null : r * 100, npv: npvAt(flows, (d.discountPct ?? 6) / 100), equityMultiple: (paid + netProceeds) / equity, worstYearCash: worst,
  };
}

/** Every stress case of the assignment (section 15), and the cash needed to get through the worst year of any of them. */
export function stressTests(d: Deal) {
  const o = d.opex ?? ASSUMPTIONS, reno = d.renovation ?? 0;
  const list: [string, string, Deal][] = [
    ...[10, 15, 25].map((p): [string, string, Deal] => [`price-${p}`, `Prijs ${p}% lager bij verkoop`, { ...d, exitHaircutPct: p }]),
    ...[10, 20].map((p): [string, string, Deal] => [`rent-${p}`, `Huur ${p}% lager`, { ...d, monthlyRent: d.monthlyRent * (1 - p / 100) }]),
    ["rate+2", "Rente 2 punten hoger", { ...d, ratePct: (d.ratePct ?? 0) + 2 }],
    ...[20, 30].map((p): [string, string, Deal] => [`reno+${p}`, `Renovatie ${p}% duurder`, { ...d, renovation: reno * (1 + p / 100) }]),
    ["vacancy", "Elk jaar drie maanden leeg", { ...d, opex: { ...o, vacancyPct: Math.max(25, o.vacancyPct) } }],
    ["repair", "Onverwachte herstelling van 5% van de prijs", { ...d, shockYear1: d.price * 0.05 }],
    ["currency-15", "Munt 15% zwakker (buiten de euro)", { ...d, exitHaircutPct: 15, monthlyRent: d.monthlyRent * 0.85 }],
    ["slow-sale", "Verkoop duurt een jaar langer", { ...d, monthsToSell: (d.monthsToSell ?? 0) + 12 }],
    ["combined", "Prijs -15%, huur -10%, rente +2", { ...d, exitHaircutPct: 15, monthlyRent: d.monthlyRent * 0.9, ratePct: (d.ratePct ?? 0) + 2 }],
  ];
  const cases = list.map(([id, label, x]) => { const m = dealModel(x); return { id, label, irrPct: m.irrPct, cashYear1: m.annualCashFlow, worstYearCash: m.worstYearCash, netProceeds: m.exit.netProceeds }; });
  // At least half a year of fixed costs and loan, even when no case goes under zero.
  const m = dealModel(d), floor = (m.debtService + d.price * 0.0135 + o.adminEur) / 2;
  return { cases, reserveEur: Math.round(Math.max(floor, ...cases.map((c) => -c.worstYearCash))) };
}

// ---------- the country comparison ----------

/** Net yield of the reference home from this country's own facts and our running costs. An estimate, never a promise. */
export function netYield(c: Country): { beforeTax: number; afterTax: number } | null {
  const gross = num(c, "gross_yield_pct"), buy = num(c, "buyer_costs_pct");
  if (gross == null || buy == null) return null;
  const m = dealModel({ price: REFERENCE_PRICE, buyerCostsPct: buy, monthlyRent: (REFERENCE_PRICE * gross) / 1200, years: 1, opex: { ...ASSUMPTIONS, propertyTaxPct: num(c, "property_tax_pct") ?? ASSUMPTIONS.propertyTaxPct } });
  return { beforeTax: m.netYieldPct, afterTax: m.netYieldPct * (1 - (num(c, "rental_tax_pct") ?? 25) / 100) };
}

export const WEIGHTS = { rent: 20, appreciation: 15, value: 15, demand: 10, economy: 10, financing: 10, risk: 10, tax: 5, exit: 5 } as const;
export type Category = keyof typeof WEIGHTS;
export const CATEGORY_NL: Record<Category, string> = { rent: "Netto huurrendement", appreciation: "Kans op waardestijging", value: "Aankoopwaarde", demand: "Huurvraag", economy: "Economie en bevolking", financing: "Financiering", risk: "Risico en stabiliteit", tax: "Belasting en regels", exit: "Verkoopbaarheid" };

/** [fact, share of the category, value that earns 0, value that earns everything, what it says]. */
type Rule = [string, number, number, number, string];
const RULES: Record<Exclude<Category, "rent">, Rule[]> = {
  appreciation: [
    ["income_growth_pa", 0.4, 0, 8, "inkomen per hoofd in euro, groei per jaar sinds 2019"],
    ["population_5y_pa", 0.3, -1, 1, "bevolking, groei per jaar over 5 jaar"],
    ["real_hpi_10y_pa", 0.3, -1, 4, "woningprijs boven inflatie per jaar over 10 jaar (telt maar voor een deel: verleden is geen belofte)"],
  ],
  value: [
    ["price_to_income_vs_avg", 0.6, 130, 80, "prijs tegenover inkomen, 100 = eigen gemiddelde van 10 jaar (lager is goedkoper)"],
    ["gross_yield_pct", 0.4, 3, 8, "huur tegenover prijs"],
  ],
  demand: [
    ["rent_growth_3y_pa", 0.4, 0, 8, "huurprijzen, groei per jaar over 3 jaar"],
    ["net_migration_per_1000", 0.35, -3, 8, "mensen die erbij komen door verhuizing, per 1.000 inwoners"],
    ["rent_overburden_pct", 0.25, 40, 10, "huurders die meer dan 40% van hun inkomen aan wonen kwijt zijn (veel = de huur kan niet hoger)"],
  ],
  economy: [
    ["gdp_growth_3y_pa", 0.45, 0, 4, "economische groei per jaar over 3 jaar"],
    ["unemployment_pct", 0.25, 14, 3, "werkloosheid"],
    ["population_5y_pa", 0.3, -1, 1, "bevolkingsgroei per jaar"],
  ],
  financing: [
    ["nonresident_ltv_pct", 0.6, 0, 70, "hoeveel een bank leent aan wie er niet woont, % van de prijs"],
    ["mortgage_rate_pct", 0.4, 9, 3, "gemiddelde rente op een nieuwe woonlening"],
  ],
  risk: [
    ["rule_of_law", 0.35, -0.6, 1.5, "rechtszekerheid volgens de Wereldbank"],
    ["bond_yield_pct", 0.25, 8, 2.5, "rente die de staat zelf betaalt"],
    ["worst_price_fall_pct", 0.2, 40, 0, "grootste prijsdaling in de reeks"],
    ["currency_fall_10y_pct", 0.2, 30, 0, "grootste waardeverlies van de munt tegenover de euro sinds 2013"],
  ],
  tax: [
    ["rental_tax_pct", 0.4, 35, 5, "belasting op de nettohuur"],
    ["rent_regulation", 0.4, 3, 0, "huurregels: 0 vrij, 3 streng begrensd (ons oordeel op de regels)"],
    ["cgt_pct", 0.2, 30, 0, "belasting op de winst na 6 jaar"],
  ],
  exit: [
    ["sales_per_1000", 0.5, 2, 14, "verkochte woningen per 1.000 inwoners per jaar"],
    ["buyer_costs_pct", 0.3, 14, 2, "kosten die de volgende koper betaalt"],
    ["seller_costs_pct", 0.2, 8, 1, "kosten om te verkopen"],
  ],
};
/** Part of the 100 points that must rest on known facts before a country gets a score at all. */
export const MIN_KNOWN = 75;
export type Confidence = "High" | "Medium" | "Low" | "Insufficient";
export type Verdict = "Strong investment candidate" | "Potential investment candidate" | "Requires further research" | "Speculative opportunity" | "Reject";

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const nl = (x: number) => String(Math.round(x * 100) / 100).replace(".", ",");

export function scoreCountry(c: Country) {
  const ny = netYield(c);
  const categories = (Object.keys(WEIGHTS) as Category[]).map((id) => {
    const weight: number = WEIGHTS[id];
    const parts = id === "rent"
      ? [{ fact: "net_yield_after_tax", share: 1, value: ny?.afterTax ?? null, got: ny ? clamp((ny.afterTax - 0.5) / 4) : null, why: ny ? `naar schatting ${nl(ny.beforeTax)}% netto, ${nl(ny.afterTax)}% na belasting` : "huur of aankoopkosten niet gevonden" }]
      : RULES[id].map(([fact, share, zero, all, what]) => { const v = num(c, fact); return { fact, share, value: v, got: v == null ? null : clamp((v - zero) / (all - zero)), why: v == null ? `${what}: niet gevonden` : `${what}: ${nl(v)}` }; });
    const known = parts.reduce((s, p) => s + (p.got == null ? 0 : p.share), 0);
    // A category that is mostly unknown is unknown.
    const points = known < 0.5 ? null : (parts.reduce((s, p) => s + (p.got ?? 0) * p.share, 0) / known) * weight;
    return { id, name: CATEGORY_NL[id], weight, known, points, parts };
  });
  const scored = categories.filter((x) => x.points != null);
  const knownPct = categories.reduce((s, x) => s + (x.points == null ? 0 : x.weight * x.known), 0);
  const stop = c.flags.some((x) => x.kind === "stop");
  const enough = knownPct >= MIN_KNOWN && ny != null;
  const score = enough ? (scored.reduce((s, x) => s + x.points!, 0) / scored.reduce((s, x) => s + x.weight, 0)) * 100 : null;
  const y = c.facts.gross_yield_pct;
  const twice = !!y?.url2 && host(y.url2) !== "" && host(y.url2) !== host(y.url);
  // A number only seen in a list of search results was never read on the page itself.
  const unread = ["gross_yield_pct", "buyer_costs_pct", "nonresident_ltv_pct"].some((k) => c.facts[k]?.note?.includes(UNREAD));
  const estimated = Object.values(c.facts).filter((f) => f?.kind === "estimated").length;
  const confidence: Confidence = !enough ? "Insufficient" : knownPct >= 95 && twice && !unread && estimated <= 3 ? "High" : knownPct >= 85 ? "Medium" : "Low";
  const weak = categories.filter((x) => x.points != null && x.points / x.weight < 0.25).length;
  // A high yield alone is never enough: money, safety, a loan and a way out must each be at least fair.
  const sound = weak === 0 && categories.every((x) => !["rent", "financing", "risk", "exit"].includes(x.id) || (x.points != null && x.points / x.weight >= 0.4));
  const at = (id: Category) => { const x = categories.find((c) => c.id === id)!; return (x.points ?? 0) / x.weight; };
  const verdict: Verdict = stop ? "Reject" : score == null ? "Requires further research"
    : score >= 65 && sound && confidence === "High" ? "Strong investment candidate"
    // Letting must carry itself, at most one thing may be poor, and a country that is only unsafe or unfinanceable is a gamble.
    : score >= 58 && weak <= 1 && at("rent") >= 0.25 && at("risk") >= 0.4 ? "Potential investment candidate"
    : score >= 55 && at("risk") < 0.4 ? "Speculative opportunity"
    : score >= 48 ? "Requires further research" : "Reject";
  return { iso: c.iso, name: c.name, score, knownPct, confidence, verdict, categories, net: ny, flags: c.flags };
}
export type Scored = ReturnType<typeof scoreCountry>;

/** Best first; a country with a stop flag or too little data stands apart with the reason, never at an invented place. */
export function rankCountries(list: Country[]) {
  const all = list.map(scoreCountry);
  const stopped = all.filter((s) => s.flags.some((x) => x.kind === "stop"));
  const unknown = all.filter((s) => !stopped.includes(s) && s.score == null);
  return { ranked: all.filter((s) => !stopped.includes(s) && s.score != null).sort((a, b) => b.score! - a.score!), stopped, unknown };
}
