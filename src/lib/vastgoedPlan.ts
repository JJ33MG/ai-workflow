// Phases 4 to 14 (Jarne, 2 Jan: "Bouw het maar gewoon gans"): what a purchase in a city would really do. Timing, loans, budgets,
// renovation, the twelve strategies, the sale, one real home, and the committee. Pure; what is not known is said, never filled in.
import { createHash } from "node:crypto";
import { ASSUMPTIONS, type Country, type Deal, type Fact, type Verdict, dealModel, factProblem, stressTests } from "./vastgoed.js";
import { type City, cityNum, cityYield } from "./vastgoedCity.js";

const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const nl = (x: number, d = 1) => x.toLocaleString("nl-BE", { maximumFractionDigits: d });
const worst = (c: { facts: Record<string, Fact | null> }, k: string, side: "min" | "max"): number | null => {
  const f = c.facts[k];
  return !f || factProblem(k, f) ? null : Math[side](f.value, f.value2 ?? f.value);
};

// ---------- the market ----------
/** Everything in euro, per m² where it is per m²; always the more careful of two sources. */
export interface Market {
  id: string; iso: string; name: string; price: number; rent: number; buyPct: number; sellPct: number; rentTaxPct: number; cgtPct: number; homeTaxPct: number;
  /** most a bank was found to lend to someone who does not live there, % of the price; null = not found */
  ltv: number | null; ratePct: number | null; renoM2: number | null; income: number | null; days: number | null;
  /** letting a plain home per night is allowed, as far as was found */ holiday: boolean;
}
/** He lives in Czechia, where most treaties top a lower foreign tax up to the Czech 15%. */
const CZECH_TAX = 15;
/** Below this a renovation price comes from adverts that leave things out (ours, not a source). */
export const RENO_FLOOR = 500;
export function marketOf(c: City, land: Country): Market | null {
  const price = cityNum(c, "price_m2"), y = cityYield(c), buyPct = worst(land, "buyer_costs_pct", "max");
  if (price == null || !y || buyPct == null) return null;
  return { id: c.id, iso: c.iso, name: c.name, price, rent: Math.min((price * y.gross) / 1200, cityNum(c, "rent_m2_month") ?? Infinity), buyPct, sellPct: worst(land, "seller_costs_pct", "max") ?? 5, rentTaxPct: Math.max(CZECH_TAX, worst(land, "rental_tax_pct", "max") ?? 25), cgtPct: worst(land, "cgt_pct", "max") ?? 20,
    homeTaxPct: worst(land, "property_tax_pct", "max") ?? ASSUMPTIONS.propertyTaxPct, // A percentage in a guide is no loan: without one bank found that lends to someone living abroad there is none.
    ltv: land.facts.loan_found?.value === 0 ? null : worst(land, "nonresident_ltv_pct", "min"), ratePct: worst(land, "mortgage_rate_pct", "max"), renoM2: ((x) => (x == null ? null : Math.max(RENO_FLOOR, x)))(worst(land, "renovation_eur_m2", "max")), holiday: land.facts.holiday_allowed?.value !== 0,
    income: cityNum(c, "income_growth_5y_pa") ?? land.facts.income_growth_pa?.value ?? null, days: cityNum(c, "days_on_market") };
}

export interface Growth { price: number; rent: number; why: string }
export const SCENARIO_NL = { bad: "Tegenvaller", base: "Gewoon", good: "Meevaller" } as const;
/** Three assumptions, no forecast: a home can only follow what people earn. Costs rise 2% a year in all three. */
export function scenarios(m: Market): Record<"bad" | "base" | "good", Growth> {
  const g = m.income ?? 0;
  return {
    bad: { price: -1, rent: 0, why: "prijzen zakken 1% per jaar en de huur blijft staan" },
    base: { price: clamp(g * 0.4, 0.5, 3), rent: clamp(g * 0.4, 0.5, 2.5), why: `prijs en huur volgen minder dan de helft van de inkomensgroei (${m.income == null ? "niet gevonden" : `${nl(g)}% per jaar`})` },
    good: { price: clamp(g * 0.8, 1, 5), rent: clamp(g * 0.7, 1, 4), why: "prijs en huur volgen het grootste deel van de inkomensgroei" },
  };
}
export const COST_GROWTH = 2;
/** A plain purchase to let in this market, all costs in. */
export function dealIn(m: Market, price: number, o: { rent?: number; years?: number; growth?: Growth; ltvPct?: number; ratePct?: number } = {}): Deal {
  const g = o.growth ?? scenarios(m).base;
  return { price, buyerCostsPct: m.buyPct, monthlyRent: o.rent ?? (price / m.price) * m.rent, years: o.years ?? 10, monthsUntilLet: 2, sellerCostsPct: m.sellPct, rentalTaxPct: m.rentTaxPct, cgtPct: m.cgtPct, growthPct: g.price, rentGrowthPct: g.rent, costGrowthPct: COST_GROWTH,
    monthsToSell: sellMonths(m), ltvPct: o.ltvPct ?? 0, ratePct: o.ratePct ?? m.ratePct ?? 0, opex: { ...ASSUMPTIONS, propertyTaxPct: m.homeTaxPct } };
}
/** Three months at least for the notary and the papers; six when nobody publishes it. */
export const sellMonths = (m: Market) => (m.days == null ? 6 : Math.max(3, Math.ceil(m.days / 30) + 2));

// ---------- loans ----------
export const EQUITY = [100, 70, 50, 30, 20];
export function leverage(m: Market, price: number) {
  return EQUITY.map((equityPct) => {
    const ltvPct = 100 - equityPct, d = dealIn(m, price, { ltvPct }), r = dealModel(d), high = dealModel({ ...d, ratePct: (d.ratePct ?? 0) + 2 });
    const available = ltvPct === 0 || (m.ltv != null && m.ratePct != null && ltvPct <= m.ltv);
    return { equityPct, available, equity: r.equity, cashYear: r.annualCashFlow, cashOnCashPct: r.cashOnCashPct, dscr: r.dscr, irrPct: r.irrPct, cashYearHighRate: high.annualCashFlow, known: ltvPct === 0 || m.ratePct != null };
  });
}

// ---------- budgets ----------
export const BUDGETS = [50_000, 100_000, 150_000, 200_000, 250_000, 350_000, 500_000];
export const MIN_M2 = 25, NORMAL_M2 = 45;
export interface Plan { price: number; costs: number; reserve: number; loan: number; sizeM2: number; homes: number; rentMonth: number; cashYear: number; irrPct: number | null; irrBadPct: number | null; fits: boolean }
/** The dearest purchase this much own money carries, with the costs paid and the emergency money left untouched. */
function spend(m: Market, own: number, ltvPct: number): Plan {
  let lo = 0, hi = own * 5;
  const need = (price: number) => { const d = dealIn(m, price, { ltvPct }), r = dealModel(d); return { d, r, reserve: stressTests(d).reserveEur, total: r.equity + stressTests(d).reserveEur }; };
  for (let i = 0; i < 26; i++) { const mid = (lo + hi) / 2; if (need(mid).total > own) hi = mid; else lo = mid; }
  const { d, r, reserve } = need(lo), sizeM2 = lo / m.price, bad = dealModel({ ...d, growthPct: scenarios(m).bad.price, rentGrowthPct: 0 });
  return { price: lo, costs: r.totalInvestment - lo, reserve, loan: r.loan, sizeM2, homes: Math.max(1, Math.floor(sizeM2 / NORMAL_M2)), rentMonth: d.monthlyRent, cashYear: r.annualCashFlow, irrPct: r.irrPct, irrBadPct: bad.irrPct, fits: sizeM2 >= MIN_M2 };
}
export function budgetPlan(m: Market, own: number) {
  const ltv = m.ltv == null || m.ratePct == null ? 0 : m.ltv >= 50 ? 50 : m.ltv >= 30 ? 30 : 0;
  return { own, cash: spend(m, own, 0), loan: ltv ? spend(m, own, ltv) : null, ltvPct: ltv };
}

export interface Shape { id: "one" | "several" | "building" | "renovate" | "mix"; name: string; irrPct: number | null; cashYear: number | null; lostWithOneTenantPct: number | null; why: string }
/** One home, several, a building, a renovation or a mix, with the same money. */
export function shapes(m: Market, own: number, extra: Record<string, Fact | null> = {}): Shape[] {
  const one = spend(m, own, 0), n = Math.min(3, Math.max(1, Math.floor(one.sizeM2 / 32))), d = dealIn(m, one.price);
  // Every extra home has its own bookkeeping and its own notary visit.
  const many = dealModel({ ...d, buyerCostsPct: d.buyerCostsPct + 0.5, opex: { ...d.opex!, adminEur: d.opex!.adminEur + (n - 1) * 250 } });
  const r = renovation(m), whole = usable(extra.multi_unit_price_m2, "price"), units = whole ? Math.floor(one.sizeM2 * (m.price / whole) / NORMAL_M2) : 0;
  const block = whole && units >= 2 ? dealModel(dealIn(m, one.price, { rent: (one.price / whole) * m.rent * 0.95 })) : null;
  return [
    { id: "one", name: "Eén grotere woning", irrPct: one.irrPct, cashYear: one.cashYear, lostWithOneTenantPct: 100, why: `ongeveer ${Math.round(one.sizeM2)} m²; als de huurder weggaat, valt alle huur weg` },
    { id: "several", name: "Twee of drie kleine woningen", irrPct: n > 1 ? many.irrPct : null, cashYear: n > 1 ? many.annualCashFlow : null, lostWithOneTenantPct: n > 1 ? Math.round(100 / n) : null, why: n > 1 ? `${n} woningen van ongeveer ${Math.round(one.sizeM2 / n)} m²; veiliger als er één leegstaat, wel meer werk` : "met dit bedrag past er maar één woning" },
    { id: "building", name: "Klein gebouw met meerdere woningen", irrPct: block?.irrPct ?? null, cashYear: block?.annualCashFlow ?? null, lostWithOneTenantPct: block ? Math.round(100 / units) : null, why: block ? `gerekend met €${Math.round(whole!).toLocaleString("nl-BE")} per m² voor een heel gebouw` : whole ? "met dit bedrag past er geen gebouw met twee woningen" : "geen prijs voor hele gebouwen gevonden" },
    { id: "renovate", name: "Opknappen en verhuren", irrPct: null, cashYear: null, lostWithOneTenantPct: 100, why: r ? `loont pas als je minstens ${nl(r.rentDiscountPct, 0)}% onder de gewone prijs koopt` : "geen prijs voor renoveren gevonden" },
    { id: "mix", name: "Eén verhuurklare en één op te knappen", irrPct: null, cashYear: n > 1 ? one.cashYear / 2 : null, lostWithOneTenantPct: n > 1 ? 50 : null, why: n > 1 ? "de eerste betaalt de vaste kosten terwijl de tweede leegstaat voor de werken" : "past niet in dit bedrag" },
  ];
}
/** Where two sources differ: less income, more cost. */
const COSTS = /price|fee/;
const usable = (f?: Fact | null, k = "") => (f && Number.isFinite(f.value) && f.value > 0 ? Math[COSTS.test(k) ? "max" : "min"](f.value, f.value2 ?? f.value) : null);

// ---------- renovating ----------
export const RENO_NL = { cosmetic_m2: "Opfrissen", medium_m2: "Gewone renovatie", full_m2: "Volledige renovatie", structural_m2: "Ook muren en dak", energy_m2: "Isoleren en verwarmen" } as const;
/** Kept apart for surprises: more where more is opened up. */
export const CONTINGENCY: Record<string, number> = { cosmetic_m2: 10, medium_m2: 15, full_m2: 20, structural_m2: 25, energy_m2: 15 };
/**
 * Nobody publishes what homes in bad shape cost, so the question is turned round: at which price does it pay?
 * Selling: 12% left after every cost and tax. Letting: as much return as an ordinary home.
 */
export function renovation(m: Market, o: { costM2?: number; contingencyPct?: number; targetPct?: number; months?: number } = {}) {
  const costM2 = o.costM2 ?? m.renoM2;
  if (!costM2) return null;
  const contingencyPct = o.contingencyPct ?? 15, targetPct = o.targetPct ?? 12, months = o.months ?? 9, works = costM2 * (1 + contingencyPct / 100);
  const holdingM2 = ((m.price * (ASSUMPTIONS.insurancePct + ASSUMPTIONS.ownerChargesPct + m.homeTaxPct)) / 100) * (months / 12), sale = m.price * (1 - m.sellPct / 100), keep = 1 - m.cgtPct / 100;
  // (sale - total) * keep = target * total
  const total = (sale * keep) / (targetPct / 100 + keep), maxBuyM2 = Math.max(0, (total - works - holdingM2) / (1 + m.buyPct / 100));
  const rentBuyM2 = Math.max(0, m.price - (works + holdingM2) / (1 + m.buyPct / 100));
  const off = (x: number) => (1 - x / m.price) * 100;
  return { costM2, contingencyPct, targetPct, months, holdingM2, maxBuyM2, needsDiscountPct: off(maxBuyM2), rentBuyM2, rentDiscountPct: off(rentBuyM2) };
}

// ---------- the twelve strategies ----------
export interface StrategyResult { id: string; name: string; irrPct: number | null; netPct: number | null; needsDiscountPct: number | null; grossYear: number | null; why: string; missing: string[] }
/** `x` holds what was found for the city and the land on top of price and rent: rooms, nights, buildings. */
export function strategies(m: Market, x: Record<string, Fact | null> = {}): StrategyResult[] {
  const has = (k: string) => usable(x[k], k), size = NORMAL_M2, price = m.price * size;
  const out = (id: string, name: string, o: Partial<StrategyResult>): StrategyResult => ({ id, name, irrPct: null, netPct: null, needsDiscountPct: null, grossYear: null, why: "", missing: [], ...o });
  const let_ = (rent: number, more: Partial<Deal> = {}, p = price) => { const r = dealModel({ ...dealIn(m, p, { rent }), ...more }); return { irrPct: r.irrPct, netPct: r.netYieldPct, grossYear: rent * 12 }; };
  const r = renovation(m), flip = renovation(m, { targetPct: 15 }), base = dealIn(m, price).opex!;
  const studio = has("rent_student_studio"), room = has("rent_student_room"), live = has("coliving_room_month") ?? room, night = has("short_term_night_eur"), occ = has("short_term_occupancy_pct"), fee = has("management_fee_short_term_pct") ?? 25, whole = has("multi_unit_price_m2"), small = has("rent_1room"), big = has("rent_3room");
  const furnish = 120 * size;
  return [
    out("hold", "Kopen en verhuren", { ...let_(m.rent * size), why: "een gewone woning van 45 m², tien jaar houden" }),
    out("renovate_rent", "Opknappen en verhuren", r ? { needsDiscountPct: r.rentDiscountPct, why: `brengt evenveel op als een gewone woning als je ${nl(r.rentDiscountPct, 0)}% onder de gewone prijs koopt` } : { missing: ["prijs van renoveren"] }),
    out("flip", "Opknappen en verkopen", flip ? { needsDiscountPct: flip.needsDiscountPct, why: `15% winst na alle kosten vraagt een aankoop ${nl(flip.needsDiscountPct, 0)}% onder de gewone prijs` } : { missing: ["prijs van renoveren"] }),
    out("building", "Een heel gebouw", whole ? { ...let_(m.rent * size * 0.95, {}, whole * size), why: "per woning van 45 m², met de prijs van hele gebouwen" } : { missing: ["prijs van hele gebouwen"] }),
    out("split", "Een grote woning opdelen", small && big && r ? { ...let_(small * 2 * 0.95, { renovation: 75 * r.costM2, contingencyPct: 20, monthsUntilLet: 10 }, m.price * 75), why: "75 m² opgedeeld in twee kleine, als de gemeente het toestaat" } : { missing: ["huur van een kleine en een grote woning", ...(r ? [] : ["prijs van renoveren"])] }),
    out("distressed", "Verwaarloosd of via een veiling", r ? { needsDiscountPct: renovation(m, { costM2: r.costM2 * 1.5, contingencyPct: 25 })!.needsDiscountPct, why: "gerekend met anderhalve keer de gewone renovatie en 25% voor verrassingen" } : { missing: ["prijs van renoveren"] }),
    out("student", "Verhuren aan studenten", studio || room ? { ...(studio ? let_(studio * (10.5 / 12), { furnishing: 120 * 25 }, m.price * 25) : let_(room! * 3 * (10.5 / 12), { furnishing: 120 * 65 }, m.price * 65)), why: `${studio ? "een studio van 25 m²" : "drie kamers in 65 m²"}, tien en een halve maand per jaar bezet, met meubels` } : { missing: ["huur van een studentenkamer"] }),
    out("holiday", "Verhuren aan toeristen", !m.holiday ? { missing: ["mag nu niet in een gewone woning"] } : night && occ ? { ...let_((night * 365 * (occ / 100)) / 12, { furnishing: furnish, opex: { ...base, vacancyPct: 0, nonPaymentPct: 0, managementPct: Math.min(60, fee + 15), ownerChargesPct: base.ownerChargesPct + 0.7 } }), why: `€${nl(night, 0)} per nacht, ${nl(occ, 0)}% bezet, ${nl(fee, 0)}% voor de beheerder en 15% voor schoonmaak en de boekingssite` } : { missing: ["prijs per nacht en bezetting"] }),
    out("coliving", "Kamers in één woning", live ? { ...let_(live * 4 * 0.9, { furnishing: 120 * 90, opex: { ...base, managementPct: 15, ownerChargesPct: base.ownerChargesPct + 0.6 } }, m.price * 90), why: "vier kamers in 90 m², 10% leeg, met meubels en meer beheer" } : { missing: ["huur van een kamer"] }),
    out("conversion", "Kantoor of winkel ombouwen", { missing: ["prijs van lege kantoren", "een vergunning per gebouw"] }),
    out("offmarket", "Kopen buiten de woningsites", { missing: ["geen cijfers: hangt af van wie je kent ter plaatse"] }),
    out("develop", "Uitbreiden of bijbouwen", { missing: ["een vergunning en een bouwprijs per project"] }),
  ];
}

// ---------- selling again ----------
export function exits(m: Market, price: number) {
  const at = (years: number) => dealModel(dealIn(m, price, { years })), months = sellMonths(m);
  const rows = ([["y3", "Verkopen na 3 jaar", 3], ["y5", "Verkopen na 5 jaar", 5], ["y10", "Verkopen na 10 jaar", 10], ["y15", "Lang houden, 15 jaar", 15]] as const).map(([id, name, y]) => { const r = at(y); return { id: id as string, name: name as string, years: y as number, irrPct: r.irrPct, value: r.exit.value, netProceeds: r.exit.netProceeds, costs: r.exit.costs, tax: r.exit.tax, multiple: r.equityMultiple, months, cashOut: 0 }; });
  const value5 = price * (1 + scenarios(m).base.price / 100) ** 5, cashOut = m.ltv && m.ratePct ? (value5 * Math.min(50, m.ltv)) / 100 : 0;
  return [...rows, { id: "refinance", name: "Na 5 jaar een lening nemen op de woning", years: 5, irrPct: null, value: value5, netProceeds: cashOut, costs: 0, tax: 0, multiple: null as number | null, months: 3, cashOut }];
}

// ---------- timing ----------
export const TIMING_NL = { undervalued: "Eerder goedkoop", fair: "Gewoon geprijsd", overvalued: "Eerder duur", correction: "Prijzen dalen", rapid: "Prijzen stijgen heel snel", stagnation: "Prijzen staan stil", unknown: "Te weinig bekend" } as const;
/** What the numbers of today say; a falling price is never called the lowest point. */
export function timing(c: City, land: Country, extra: Record<string, Fact | null> = {}) {
  const y1 = cityNum(c, "price_change_1y_pct"), y5 = cityNum(c, "price_change_5y_pct"), pti = land.facts.price_to_income_vs_avg?.value ?? null, rent1 = cityNum(c, "rent_change_1y_pct"), rate = land.facts.mortgage_rate_pct?.value ?? null, gross = cityYield(c)?.gross ?? null, sales = extra.sales_change_1y_pct?.value ?? null, gap = extra.asking_to_sold_gap_pct?.value ?? null;
  const kind: keyof typeof TIMING_NL = y1 == null ? "unknown" : y1 <= -2 ? "correction" : y1 >= 10 ? "rapid" : y1 < 2 && y5 != null && y5 < 10 ? "stagnation" : pti == null ? "unknown" : pti < 92 ? "undervalued" : pti > 108 ? "overvalued" : "fair";
  const signals = [
    pti == null ? null : `prijs tegenover inkomen in dit land: ${nl(pti, 0)} (100 is gewoon voor de laatste 10 jaar)`,
    y1 == null ? null : `woningprijs in een jaar: ${y1 > 0 ? "+" : ""}${nl(y1)}%`,
    rent1 == null || y1 == null ? null : rent1 < y1 ? `de huur stijgt trager dan de prijs (${nl(rent1)}%), dus kopen brengt elk jaar minder op` : `de huur stijgt minstens zo snel als de prijs (${nl(rent1)}%)`,
    gross == null || rate == null ? null : gross > rate + 1.5 ? `de huur (${nl(gross)}% bruto) ligt duidelijk boven de rente (${nl(rate)}%)` : `de huur (${nl(gross)}% bruto) dekt een lening aan ${nl(rate)}% niet ruim`,
    sales == null ? null : `aantal verkopen in een jaar: ${sales > 0 ? "+" : ""}${nl(sales)}%`,
    gap == null ? null : `verkocht wordt er ongeveer ${nl(Math.abs(gap))}% onder de vraagprijs`,
  ].filter((s): s is string => s != null);
  const buyer = [y1 != null && y1 < 2, sales != null && sales < -5, gap != null && Math.abs(gap) >= 5].filter(Boolean).length;
  return { kind, name: TIMING_NL[kind], signals, room: buyer >= 2 ? "Er is ruimte om af te dingen." : y1 != null && y1 >= 10 ? "De verkoper staat nu sterk: weinig ruimte om af te dingen." : null };
}

// ---------- the committee ----------
/** Under this much left per year after costs and tax, savings without any work do about as well (our line, not a source). */
export const WORTH_NET = 3;
export const QUESTIONS_NL = { market: "Is de stad sterk genoeg?", value: "Is de prijs redelijk?", rent: "Draagt de huur de woning?", loan: "Kun je er lenen?", tax: "Is de belasting duidelijk?", renovation: "Zijn de werken te doen?", legal: "Mag je er kopen en verhuren?", risk: "Overleef je een tegenvaller?", exit: "Raak je er weer van af?", scale: "Kun je er meer van kopen?" } as const;
export type Question = keyof typeof QUESTIONS_NL;
export interface Answer { ok: "yes" | "no" | "unknown"; why: string }
/** Ten questions. What the law or the money forbids is rejected, and nothing is strong before someone saw the home and the papers. */
export function committee(a: Record<Question, Answer>, o: { seen: boolean }): { verdict: Verdict; answers: { id: Question; name: string; ok: Answer["ok"]; why: string }[] } {
  const answers = (Object.keys(QUESTIONS_NL) as Question[]).map((id) => ({ id, name: QUESTIONS_NL[id], ...a[id] })), no = answers.filter((x) => x.ok === "no"), open = answers.filter((x) => x.ok === "unknown");
  const verdict: Verdict = no.some((x) => x.id === "legal" || x.id === "rent") || no.length >= 3 ? "Reject" : open.length >= 3 ? "Requires further research" : no.some((x) => x.id === "risk") ? "Speculative opportunity" : no.length >= 2 ? "Requires further research" : no.length || open.length || !o.seen ? "Potential investment candidate" : "Strong investment candidate";
  return { verdict, answers };
}

/** The ten questions for buying an ordinary home in a city; the home itself still has to be seen. */
export function judgeCity(m: Market, score: number | null, land: Country, when: ReturnType<typeof timing>) {
  const d = dealIn(m, NORMAL_M2 * m.price), r = dealModel(d), bad = dealModel({ ...d, growthPct: scenarios(m).bad.price, rentGrowthPct: 0 }), net = r.netYieldPct * (1 - m.rentTaxPct / 100), stop = land.flags.find((f) => f.kind === "stop");
  const c = committee({
    market: score == null ? { ok: "unknown", why: "te weinig zekere cijfers" } : { ok: score >= 58 ? "yes" : "no", why: `${Math.round(score)} op 100` },
    value: when.kind === "unknown" ? { ok: "unknown", why: "te weinig bekend over de prijzen" } : { ok: when.kind === "rapid" || when.kind === "overvalued" ? "no" : "yes", why: when.name.toLowerCase() },
    rent: { ok: net >= 1.5 ? "yes" : "no", why: `naar schatting ${nl(net)}% na kosten en belasting` },
    loan: m.ltv == null ? { ok: "no", why: "geen bank bevestigd die leent aan wie er niet woont" } : { ok: m.ltv >= 50 ? "yes" : "no", why: `volgens bronnen hoogstens ${nl(m.ltv, 0)}%; vraag het eerst aan de bank` },
    tax: { ok: "unknown", why: "laat een fiscalist in beide landen nakijken" },
    renovation: m.renoM2 == null ? { ok: "unknown", why: "geen prijs gevonden" } : { ok: "yes", why: `reken op €${Math.round(m.renoM2).toLocaleString("nl-BE")} per m²` },
    legal: stop ? { ok: "no", why: stop.text } : { ok: "yes", why: "EU-burgers mogen er kopen en verhuren, voor zover gevonden" },
    risk: { ok: (bad.irrPct ?? -100) > -3 ? "yes" : "no", why: `${nl(bad.irrPct ?? -100)}% per jaar als de prijzen dalen` },
    exit: { ok: sellMonths(m) <= 9 ? "yes" : "no", why: m.days == null ? "verkooptijd niet gevonden; gerekend met 6 maanden" : `reken op ${sellMonths(m)} maanden` },
    scale: { ok: r.totalInvestment <= 150_000 ? "yes" : "no", why: `een woning van ${NORMAL_M2} m² kost samen €${Math.round(r.totalInvestment).toLocaleString("nl-BE")}` },
  }, { seen: false });
  return { ...c, verdict: c.verdict === "Potential investment candidate" && net < WORTH_NET ? ("Requires further research" as Verdict) : c.verdict, net, irrPct: r.irrPct, irrBadPct: bad.irrPct };
}
/** What he can spare by his own answers on the page Beleggen; null while an answer is missing. */
export function personal(p: { savings?: number; buffer?: number; fixedCosts?: number; netIncome?: number; monthly?: number }) {
  const { savings, buffer, fixedCosts, netIncome } = p;
  return {
    spare: savings == null || fixedCosts == null ? null : Math.max(0, savings - Math.max(buffer ?? 0, fixedCosts * 6)),
    loanMonth: netIncome == null || fixedCosts == null ? null : Math.max(0, Math.min(netIncome * 0.4, netIncome - fixedCosts - (p.monthly ?? 0))),
  };
}

// ---------- one real home ----------
export interface Listing { url: string; portal: string; title: string; area: string; priceEur: number; sizeM2: number | null; rooms?: number | null; condition: "new" | "good" | "dated" | "needs_renovation" | "shell" | "unknown"; units: number; year?: number | null; chargesMonthEur?: number | null; availability: "confirmed" | "not_confirmed"; researched: string; note?: string | null; leaseYears?: number | null }
export const listingId = (url: string) => createHash("sha1").update(url).digest("hex").slice(0, 10);
const WORKS: Record<Listing["condition"], number> = { new: 0, good: 0, dated: 0.5, unknown: 0.5, needs_renovation: 1, shell: 1.6 };
export const TARGET_NET = 4;
/** `cityScore` is the city's own score out of 100; `area` the price and rent of the district when those are known. */
export function judgeListing(l: Listing, m: Market, cityScore: number | null, area: { price?: number | null; rent?: number | null } = {}) {
  const warnings: string[] = [], local = { ...m, price: area.price ?? m.price, rent: Math.min(area.rent ?? m.rent, m.rent * 1.15) };
  if (l.availability !== "confirmed") warnings.push("Niet bevestigd dat deze woning nog te koop is.");
  if (l.leaseYears != null && l.leaseYears < 90) warnings.push(`De grond wordt nog maar ${l.leaseYears} jaar gehuurd: dat drukt de prijs en de lening.`);
  const empty = { ...l, priceM2: null, marketM2: local.price, versusMarketPct: null, renovation: null, rentMonth: null, netPct: null, netAfterTaxPct: null, cashYear: null, irrPct: null, irrBadPct: null, valueAfter: null, maxPrice: null, targetPct: TARGET_NET, total: null, reserve: null, score: null, parts: [] as { name: string; weight: number; points: number; why: string }[], strategy: null as string | null, warnings };
  if (!l.sizeM2 || l.sizeM2 < 12) return { ...empty, verdict: "Requires further research" as Verdict, answers: [] as ReturnType<typeof committee>["answers"] };
  const size = l.sizeM2, priceM2 = l.priceEur / size, versus = (priceM2 / local.price - 1) * 100, costM2 = (m.renoM2 ?? 800) * WORKS[l.condition];
  // Big homes earn less per m² than the average one, and a portal never says what rent was really paid.
  const rentMonth = local.rent * size * (size > 75 ? 0.9 : 1), charges = l.chargesMonthEur ? Math.max(0, l.chargesMonthEur * 12 * 0.4) : 0;
  const make = (price: number, bad = false): Deal => ({ ...dealIn(local, price, { rent: rentMonth, ...(bad ? { growth: scenarios(m).bad } : {}) }), renovation: size * costM2, contingencyPct: costM2 ? 15 : 0, monthsUntilLet: costM2 ? 6 : 2, valueAfterRenovation: Math.max(price, costM2 ? Math.min(local.price * size, price + size * costM2) : price), opex: { ...ASSUMPTIONS, propertyTaxPct: m.homeTaxPct, adminEur: ASSUMPTIONS.adminEur + charges } });
  const after = (price: number) => { const r = dealModel(make(price)); return r.netYieldPct * (1 - m.rentTaxPct / 100); };
  const d = make(l.priceEur), r = dealModel(d), bad = dealModel(make(l.priceEur, true)), st = stressTests(d), netAfterTaxPct = after(l.priceEur);
  let lo = 0, hi = l.priceEur * 5;
  for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (after(mid) > TARGET_NET) lo = mid; else hi = mid; }
  if (versus < -35) warnings.push("Veel goedkoper dan gewoon voor de stad: zoek eerst uit waarom (staat, schulden, mede-eigenaars, huurder erin).");
  if (l.condition === "unknown") warnings.push("De staat is niet bekend; gerekend met een halve renovatie.");
  if (l.year && l.year < 1945) warnings.push("Oud gebouw: laat dak, leidingen en muren nakijken.");
  const city = clamp((cityScore ?? 50) / 100), part = (name: string, weight: number, got: number, why: string) => ({ name, weight, points: clamp(got) * weight, why });
  const parts = [
    part("Huur die overblijft", 30, (netAfterTaxPct - 1) / 4, `naar schatting ${nl(netAfterTaxPct)}% na kosten en belasting`),
    part("Prijs tegenover de buurt", 25, (15 - versus - (costM2 / local.price) * 100) / 45, `€${Math.round(priceM2).toLocaleString("nl-BE")} per m² tegen €${Math.round(local.price).toLocaleString("nl-BE")}${costM2 ? `, plus €${Math.round(costM2).toLocaleString("nl-BE")} werken` : ""}`),
    part("De stad", 25, (city - 0.35) / 0.4, cityScore == null ? "stad zonder score" : `score van de stad: ${Math.round(cityScore)}`),
    part("Als het tegenzit", 20, ((bad.irrPct ?? -10) + 3) / 6, `${nl(bad.irrPct ?? -100)}% per jaar als de prijzen dalen`),
  ];
  const a: Record<Question, Answer> = {
    market: cityScore == null ? { ok: "unknown", why: "de stad heeft nog geen score" } : { ok: cityScore >= 55 ? "yes" : "no", why: `${Math.round(cityScore)} op 100` },
    value: { ok: versus + (costM2 / local.price) * 100 <= 5 ? "yes" : "no", why: `${versus > 0 ? "+" : ""}${nl(versus, 0)}% tegenover de gewone prijs${costM2 ? ", voor de werken" : ""}` },
    rent: { ok: netAfterTaxPct >= 1.5 ? "yes" : "no", why: `${nl(netAfterTaxPct)}% blijft over` },
    loan: m.ltv == null ? { ok: "unknown", why: "geen bank bevestigd die leent aan wie er niet woont" } : { ok: m.ltv >= 50 ? "yes" : "no", why: `volgens bronnen hoogstens ${nl(m.ltv, 0)}%; vraag het eerst aan de bank` },
    tax: { ok: "unknown", why: "laat een fiscalist in beide landen nakijken" },
    renovation: l.condition === "unknown" ? { ok: "unknown", why: "staat niet bekend" } : { ok: l.condition === "shell" ? "no" : "yes", why: costM2 ? `€${Math.round(size * costM2 * 1.15).toLocaleString("nl-BE")} met reserve, niet ter plaatse bekeken` : "geen grote werken vermeld" },
    legal: { ok: "yes", why: "EU-burgers mogen er kopen en verhuren; eigendomsbewijs nog na te kijken" },
    risk: { ok: (bad.irrPct ?? -100) > -3 ? "yes" : "no", why: `houd ${Math.round(st.reserveEur).toLocaleString("nl-BE")} euro apart` },
    exit: { ok: size >= MIN_M2 && size <= 90 ? "yes" : "no", why: `${nl(size, 0)} m²; reken op ${sellMonths(m)} maanden om te verkopen` },
    scale: { ok: r.totalInvestment <= 150_000 ? "yes" : "no", why: `samen €${Math.round(r.totalInvestment).toLocaleString("nl-BE")}` },
  };
  const c = committee(a, { seen: false }), sum = parts.reduce((s, p) => s + p.points, 0);
  return { ...empty, priceM2, versusMarketPct: versus, renovation: size * costM2 * (costM2 ? 1.15 : 1), rentMonth, netPct: r.netYieldPct, netAfterTaxPct, cashYear: r.annualCashFlow, irrPct: r.irrPct, irrBadPct: bad.irrPct, valueAfter: d.valueAfterRenovation!, maxPrice: lo, total: r.totalInvestment, reserve: st.reserveEur, score: sum, parts, strategy: costM2 >= (m.renoM2 ?? 800) ? "Opknappen en verhuren" : l.units > 1 ? "Een heel gebouw" : "Kopen en verhuren",
    verdict: l.availability !== "confirmed" && c.verdict !== "Reject" ? ("Requires further research" as Verdict) : c.verdict, answers: c.answers };
}
