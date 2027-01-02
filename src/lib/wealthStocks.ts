// Companies (sections 3.2, 7 and 25.5-25.7): figures as the companies filed them with the SEC, turned into quality, strength and a
// value range with its assumptions. Every outcome can be recomputed from the filed numbers; what is not filed stays unknown.
import type { Chart } from "../integrations/markets.js";

interface Raw { start?: string; end: string; val: number; form: string; filed: string }
type Facts = { entityName?: string; facts?: Record<string, Record<string, { units: Record<string, Raw[]> }>> };
const DAY = 86_400_000, days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
const REPORT = /^(10-K|10-Q|20-F|40-F|6-K|8-K)/;

export const TAGS = {
  revenue: ["RevenueFromContractWithCustomerExcludingAssessedTax", "Revenues", "RevenuesNetOfInterestExpense", "RevenueFromContractWithCustomerIncludingAssessedTax", "SalesRevenueNet", "Revenue", "RevenueFromContractsWithCustomers", "RevenueFromSaleOfGoods"],
  netIncome: ["NetIncomeLoss", "NetIncomeLossAvailableToCommonStockholdersBasic", "ProfitLoss", "ProfitLossAttributableToOwnersOfParent"],
  operating: ["OperatingIncomeLoss", "ProfitLossFromOperatingActivities"],
  grossProfit: ["GrossProfit"],
  cfo: ["NetCashProvidedByUsedInOperatingActivities", "NetCashProvidedByUsedInOperatingActivitiesContinuingOperations", "CashFlowsFromUsedInOperatingActivities"],
  capex: ["PaymentsToAcquirePropertyPlantAndEquipment", "PaymentsToAcquireProductiveAssets", "PurchaseOfPropertyPlantAndEquipmentClassifiedAsInvestingActivities"],
  sbc: ["ShareBasedCompensation", "AdjustmentsForSharebasedPayments", "ExpenseFromSharebasedPaymentTransactionsWithEmployees"],
  depreciation: ["DepreciationDepletionAndAmortization", "DepreciationAmortizationAndAccretionNet", "DepreciationAndAmortization", "Depreciation", "DepreciationAndAmortisationExpense", "AdjustmentsForDepreciationAndAmortisationExpense"],
  interest: ["InterestExpense", "InterestExpenseNonoperating", "InterestExpenseDebt", "InterestPaidNet"],
  dividends: ["PaymentsOfDividends", "PaymentsOfDividendsCommonStock", "DividendsPaidClassifiedAsFinancingActivities"],
  buybacks: ["PaymentsForRepurchaseOfCommonStock", "PaymentsToAcquireOrRedeemEntitysShares"],
  shares: ["WeightedAverageNumberOfDilutedSharesOutstanding", "WeightedAverageNumberOfShareOutstandingBasicAndDiluted", "AdjustedWeightedAverageShares", "WeightedAverageShares"],
  cash: ["CashAndCashEquivalentsAtCarryingValue", "CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents", "CashAndCashEquivalents"],
  invested: ["MarketableSecuritiesCurrent", "ShortTermInvestments", "AvailableForSaleSecuritiesDebtSecuritiesCurrent", "DebtSecuritiesAvailableForSaleExcludingAccruedInterestCurrent"],
  investedLong: ["MarketableSecuritiesNoncurrent", "LongTermInvestments", "AvailableForSaleSecuritiesDebtSecuritiesNoncurrent"],
  debtLong: ["LongTermDebtNoncurrent", "LongTermDebtAndCapitalLeaseObligations", "LongTermDebt", "NoncurrentPortionOfNoncurrentBorrowings", "LongtermBorrowings"],
  debtShort: ["LongTermDebtCurrent", "DebtCurrent", "LongTermDebtAndCapitalLeaseObligationsCurrent", "CurrentBorrowingsAndCurrentPortionOfNoncurrentBorrowings", "ShorttermBorrowings"],
  paper: ["CommercialPaper", "ShortTermBorrowings"],
  equity: ["StockholdersEquity", "StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest", "EquityAttributableToOwnersOfParent", "Equity"],
} as const;
export type Line = keyof typeof TAGS;
const SHARES: Line[] = ["shares"], INSTANT: Line[] = ["cash", "invested", "investedLong", "debtLong", "debtShort", "paper", "equity"];

/** The currency the company reports in: the one its newest revenue is in. */
export function reportCurrency(f: Facts): string {
  let best = { end: "", unit: "USD" };
  for (const ns of Object.values(f.facts ?? {})) for (const t of [...TAGS.revenue, ...TAGS.netIncome]) for (const [unit, rows] of Object.entries(ns[t]?.units ?? {})) { const end = rows.reduce((a, r) => (r.end > a ? r.end : a), ""); if (/^[A-Z]{3}$/.test(unit) && (end > best.end || (end === best.end && unit !== "USD"))) best = { end, unit }; }
  return best.unit;
}
function rowsOf(f: Facts, tag: string, unit: string): Raw[] { for (const ns of ["us-gaap", "ifrs-full"]) { const r = f.facts?.[ns]?.[tag]?.units?.[unit]; if (r) return r.filter((x) => REPORT.test(x.form)); } return []; }

export interface Point { end: string; value: number; filed: string }
const newest = (rows: Raw[]) => { const by = new Map<string, Raw>(); for (const r of rows) { const o = by.get(r.end); if (!o || r.filed > o.filed) by.set(r.end, r); } return [...by.values()].sort((a, b) => a.end.localeCompare(b.end)); };
const point = (r: Raw): Point => ({ end: r.end, value: r.val, filed: r.filed });

const WIDEST: Line[] = ["revenue"];
/** Whole years, oldest first, in the version filed last. For each year the first tag that has it counts; for sales the largest, because some tags hold only a part of them. */
export function yearly(f: Facts, line: Line, unit: string): Point[] {
  const out: Point[] = [];
  for (const tag of TAGS[line]) for (const r of newest(rowsOf(f, tag, unit).filter((x) => (INSTANT.includes(line) ? !x.start && /^(10-K|20-F|40-F)/.test(x.form) : isYear(x))))) {
    // The same year under two tags can end a day apart.
    const i = out.findIndex((p) => Math.abs(days(p.end, r.end)) < 20);
    if (i < 0) out.push(point(r)); else if (WIDEST.includes(line) && r.val > out[i].value) out[i] = point(r);
  }
  return out.sort((a, b) => a.end.localeCompare(b.end));
}
const isYear = (x: Raw) => Boolean(x.start) && days(x.start!, x.end) > 349 && days(x.start!, x.end) < 381;
/** The last twelve months: the last year, plus this year so far, minus the same stretch of last year, all three from the same tag. The newest wins. */
export function trailing(f: Facts, line: Line, unit: string): (Point & { ttm: boolean }) | null {
  const found: (Point & { ttm: boolean })[] = [];
  for (const tag of TAGS[line]) {
    const all = rowsOf(f, tag, unit), year = newest(all.filter(isYear)).at(-1); if (!year) continue;
    found.push({ ...point(year), ttm: false });
    const part = all.filter((r) => r.start && !isYear(r) && days(r.start, r.end) < 349);
    for (const now of newest(part.filter((r) => Math.abs(days(year.end, r.start!)) < 8 && r.end > year.end))) {
      const before = newest(part.filter((r) => Math.abs(days(r.start!, now.start!) - 365) < 9 && Math.abs(days(r.end, now.end) - 365) < 9)).at(-1);
      if (before) found.push({ end: now.end, filed: now.filed, value: year.val + now.val - before.val, ttm: true });
    }
  }
  const end = found.reduce((a, p) => (p.end > a ? p.end : a), ""), same = found.filter((p) => Math.abs(days(p.end, end)) < 20);
  return same.length ? (WIDEST.includes(line) ? same.reduce((a, p) => (p.value > a.value ? p : a)) : same[0]) : null;
}
export function latest(f: Facts, line: Line, unit: string): Point | null {
  let best: Raw | null = null;
  for (const tag of TAGS[line]) { const r = newest(rowsOf(f, tag, unit).filter((x) => !x.start)).at(-1); if (r && (!best || r.end > best.end)) best = r; }
  return best ? point(best) : null;
}
/** Share counts filed before a split are counted as if the split had already happened, like the prices. */
export function splitAdjusted(p: Point, splits: Chart["splits"]): number { return splits.filter((s) => s.t * 1000 > Date.parse(p.filed)).reduce((n, s) => n * s.ratio, p.value); }

export interface Company {
  name: string; currency: string; asOf: string; filed: string; years: { end: string; revenue: number; netIncome: number | null; fcf: number | null; margin: number | null }[];
  revenue: number; netIncome: number; operating: number | null; fcf: number | null; ebitda: number | null; equity: number | null; netDebt: number | null; shares: number; /** paid per traded share in the last twelve months, in the share's own currency */ dividends: number;
  growth5: number | null; growth3: number | null; earningsGrowth5: number | null; operatingMargin: number | null; netMargin: number; fcfMargin: number | null; roe: number | null; roic: number | null; debtToEbitda: number | null; interestCover: number | null; dilution5: number | null; marginSpread: number | null; lossYears: number; /** this year's profit stands far above what the company usually earns */ boom: boolean; usualMargin: number | null; /** what it paid to buy back its own shares and as dividend in twelve months, in its own currency */ buybacks?: number | null; dividendsPaid?: number | null;
  peYears: number[];
}
const pct = (a: number, b: number) => (a / b) * 100, grow = (a: number, b: number, n: number) => (a > 0 && b > 0 ? ((b / a) ** (1 / n) - 1) * 100 : null);
const near = (list: Point[], end: string, tol = 20) => list.find((p) => Math.abs(days(p.end, end)) < tol) ?? null;
const back = (list: Point[], n: number) => { const last = list.at(-1); return last ? near(list, new Date(Date.parse(last.end) - n * 365.25 * DAY).toISOString().slice(0, 10), 30) : null; };

/** `perReport`: how many units of the reporting currency one unit of the share's currency buys; `ratio`: ordinary shares in one traded share. */
export function company(f: Facts, c: Chart, o: { perReport?: number; ratio?: number; financial?: boolean } = {}): Company {
  const unit = reportCurrency(f), y = (l: Line) => yearly(f, l, SHARES.includes(l) ? "shares" : unit), now = (l: Line) => latest(f, l, unit);
  const rev = y("revenue"), ni = y("netIncome"), last = trailing(f, "revenue", unit), net = trailing(f, "netIncome", unit);
  // A line that was last filed years ago says nothing about this year.
  const t = (l: Line) => { const p = trailing(f, l, unit); return p && last && Math.abs(days(p.end, last.end)) < 20 ? p.value : null; };
  if (!last || !net || !(last.value > 0)) throw new Error("geen omzet of winst gevonden in de jaarverslagen");
  if (Math.abs(days(last.end, net.end)) > 20) throw new Error("omzet en winst horen niet bij dezelfde periode");
  const shareRows = TAGS.shares.flatMap((tag) => rowsOf(f, tag, "shares")).filter((r) => r.start), lastShares = newest(shareRows).at(-1);
  if (!lastShares) throw new Error("geen aantal aandelen gevonden");
  // Some companies file their share count in millions; the count on the front page of the report tells them apart.
  const front = newest((f.facts?.dei?.EntityCommonStockSharesOutstanding?.units?.shares ?? []).filter((r) => REPORT.test(r.form))).at(-1);
  const fix = (r: { value: number }) => (r.value < 1e6 && (front?.val ?? 1e9) > 1e7 ? r.value * (r.value * 1e6 > (front?.val ?? 0) * 3 ? 1e3 : 1e6) : r.value), sized = (q: Point) => ({ ...q, value: fix(q) });
  const filed = splitAdjusted(sized(point(lastShares)), c.splits);
  if (front && days(front.end, lastShares.end) < 200 && (filed / splitAdjusted(point(front), c.splits) > 3 || filed / splitAdjusted(point(front), c.splits) < 0.33)) throw new Error("het aantal aandelen klopt niet met het voorblad");
  const shares = filed / (o.ratio ?? 1), cfo = y("cfo"), capex = y("capex"), sbc = y("sbc");
  // Pay in shares is a real cost to the owners: it is taken off the free cash.
  const free = (end: string) => { const a = near(cfo, end), b = near(capex, end); return a && b ? a.value - b.value - (near(sbc, end)?.value ?? 0) : null; };
  const ttmFree = o.financial ? null : t("cfo") != null && t("capex") != null ? t("cfo")! - t("capex")! - (t("sbc") ?? 0) : null;
  const op = t("operating"), dep = t("depreciation"), ebitda = op != null && dep != null ? op + dep : null, equity = now("equity")?.value ?? null;
  const cash = now("cash"), at = (l: Line) => { const p = now(l); return p && cash && Math.abs(days(p.end, cash.end)) < 20 ? p.value : 0; };
  const debt = at("debtLong") + at("debtShort") + at("paper"), netDebt = o.financial || !cash ? null : debt - cash.value - at("invested") - at("investedLong");
  const sh = y("shares").map(sized), sh5 = back(sh, 5), interest = t("interest"), eq = y("equity");
  const margins = rev.slice(-8).flatMap((r) => { const p = near(y("operating"), r.end); return p ? [pct(p.value, r.value)] : []; });
  const roes = ni.slice(-5).flatMap((p) => { const e = near(eq, p.end); return e && e.value > 0 ? [pct(p.value, e.value)] : []; });
  const capital = equity != null && netDebt != null ? equity + debt - (cash?.value ?? 0) : null;
  const pastMargins = ni.slice(-8).flatMap((p) => { const r = near(rev, p.end); return r ? [pct(p.value, r.value)] : []; }), usualMargin = pastMargins.length >= 5 ? median(pastMargins) : null;
  const before3 = back(rev, 3), pace = before3 ? grow(before3.value, last.value, Math.max(1, days(before3.end, last.end) / 365.25)) : null;
  const boom = (usualMargin != null && pct(net.value, last.value) > Math.max(10, 1.6 * usualMargin)) || (pace != null && pace > 50);
  const years = rev.slice(-10).map((r) => { const n = near(ni, r.end); return { end: r.end, revenue: r.value, netIncome: n?.value ?? null, fcf: free(r.end), margin: n ? pct(n.value, r.value) : null }; });
  // What the market paid for a year's profit at each year end, in the share's own currency.
  const peYears = ni.slice(-9).flatMap((p) => {
    const s = near(sh, p.end), px = c.days.filter((d) => d.t * 1000 <= Date.parse(p.end) + 2 * DAY).at(-1);
    if (!s || !px || p.value <= 0 || Date.parse(p.end) - px.t * 1000 > 40 * DAY) return [];
    const pe = (px.close * (o.perReport ?? 1)) / (p.value / (splitAdjusted(s, c.splits) / (o.ratio ?? 1))); return pe > 0 && pe < 200 ? [pe] : [];
  });
  return { name: f.entityName ?? c.name, currency: unit, asOf: last.end, filed: last.filed, years, revenue: last.value, netIncome: net.value, operating: op, fcf: ttmFree, ebitda, equity, netDebt, shares, dividends: c.dividends.filter((d) => d.t * 1000 > Date.parse(c.price.at) - 360 * DAY).reduce((n, d) => n + d.amount, 0),
    growth5: back(rev, 5) ? grow(back(rev, 5)!.value, rev.at(-1)!.value, 5) : null, growth3: back(rev, 3) ? grow(back(rev, 3)!.value, rev.at(-1)!.value, 3) : null, earningsGrowth5: back(ni, 5) ? grow(back(ni, 5)!.value, ni.at(-1)!.value, 5) : null,
    operatingMargin: op != null ? pct(op, last.value) : null, netMargin: pct(net.value, last.value), fcfMargin: ttmFree != null ? pct(ttmFree, last.value) : null,
    roe: roes.length >= 3 ? roes.reduce((a, b) => a + b, 0) / roes.length : null, roic: !o.financial && op != null && capital && capital > 0 ? pct(op * 0.79, capital) : null,
    debtToEbitda: netDebt != null && ebitda && ebitda > 0 ? netDebt / ebitda : null, interestCover: !o.financial && op != null && interest && interest > 0 ? op / interest : null,
    dilution5: sh5 ? grow(splitAdjusted(sh5, c.splits), splitAdjusted(sh.at(-1)!, c.splits), 5) : null, marginSpread: margins.length >= 5 ? Math.max(...margins) - Math.min(...margins) : null, lossYears: ni.slice(-10).filter((p) => p.value < 0).length, boom, usualMargin, buybacks: t("buybacks"), dividendsPaid: t("dividends"), peYears };
}

// ---------- what it could be worth ----------
export interface Valuation { price: number; currency: string; marketCap: number; pe: number | null; ps: number; evEbitda: number | null; fcfYieldPct: number | null; dividendYieldPct: number; medianPe: number | null; bear: number | null; base: number | null; bull: number | null; entry: number | null; expensive: number | null; spreadPct: number | null; assumptions: string[]; methods: { name: string; perShare: number }[];
  /** other ways to look at the price, beside the range and never in it */ checks?: Check[]; payoutPct?: number | null; buybackPct?: number | null; /** dividend and buybacks together against the free cash */ paidOutOfCashPct?: number | null }
export interface Check { name: string; perShare: number; why: string }
export interface Scenario { growthPct: number; ratePct: number; endPct: number; cut: number }
/** Ten years of free cash, growing at `growthPct` and sliding to `endPct`, brought back at `ratePct`, plus what the years after are worth. */
export function dcf(cash: number, s: Scenario): number {
  let v = 0, c = cash * (1 - s.cut); const r = s.ratePct / 100;
  for (let i = 1; i <= 10; i++) { c *= 1 + (i <= 5 ? s.growthPct : s.growthPct + ((s.endPct - s.growthPct) * (i - 5)) / 5) / 100; v += c / (1 + r) ** i; }
  return v + (c * (1 + s.endPct / 100)) / (r - s.endPct / 100) / (1 + r) ** 10;
}
export function median(a: number[]) { const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; }
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

export function value(x: Company, price: { value: number; currency: string }, o: { perReport?: number; financial?: boolean } = {}): Valuation {
  const k = o.perReport ?? 1, per = (v: number) => v / x.shares / k, eps = per(x.netIncome), usual = x.boom && x.usualMargin != null ? Math.max(0, (x.usualMargin / 100) * x.revenue) : null, steadyEps = usual != null ? per((usual + x.netIncome) / 2) : eps, marketCap = price.value * x.shares * k;
  const medianPe = x.peYears.length >= 5 ? median(x.peYears) : null;
  // Growth that was, never more than 12%, and the lower of sales and a cautious look at profits.
  const g = x.growth5 == null ? null : clamp(Math.min(x.growth5, x.growth3 ?? x.growth5, 12), 0, 12);
  const margins = x.years.slice(-3).flatMap((y) => (y.fcf != null ? [y.fcf / y.revenue] : []));
  const raw = !o.financial && x.fcf != null && margins.length ? x.revenue * Math.min(x.fcf / x.revenue, (margins.reduce((a, b) => a + b, 0) / margins.length + x.fcf / x.revenue) / 2) : null;
  // A peak year is not what the company earns for ever: profit counts halfway back to its usual margin, cash in the same measure.
  const cash = raw != null && usual != null && x.netIncome > 0 ? raw * Math.min(1, steadyEps / eps) : raw;
  const methods: Valuation["methods"] = []; let bear: number | null = null, base: number | null = null, bull: number | null = null; const assumptions: string[] = [];
  const net = x.netDebt ?? 0, own = (s: Scenario) => per(dcf(cash!, s) - net);
  if (cash && cash > 0 && g != null) {
    const d = { bear: own({ growthPct: g / 2, ratePct: 9.5, endPct: 2, cut: 0.15 }), base: own({ growthPct: g, ratePct: 8, endPct: 2.5, cut: 0 }), bull: own({ growthPct: Math.min(15, g * 1.25), ratePct: 7.5, endPct: 2.5, cut: 0 }) };
    methods.push({ name: "Vrije kasstroom", perShare: d.base }); [bear, base, bull] = [d.bear, d.base, d.bull];
    assumptions.push(`Vrije kasstroom groeit ${g.toFixed(1).replace(".", ",")}% per jaar (voorzichtig: ${(g / 2).toFixed(1).replace(".", ",")}%, gunstig: ${Math.min(15, g * 1.25).toFixed(1).replace(".", ",")}%), zakt daarna naar 2,5%; gevraagd rendement 8%. Betalingen in aandelen tellen als kost.`);
  }
  if (medianPe && steadyEps > 0) {
    // No company keeps a price of 35 times its profit for ever.
    const m = Math.min(medianPe, 30), v = { bear: steadyEps * 0.85 * m * 0.75, base: steadyEps * m, bull: steadyEps * 1.1 * m * 1.15 };
    methods.push({ name: "Eigen gewone koers-winst", perShare: v.base });
    const mix = (a: number | null, b: number) => (a == null ? b : (a + b) / 2); [bear, base, bull] = [mix(bear, v.bear), mix(base, v.base), mix(bull, v.bull)];
    assumptions.push(`Gewone koers-winst van de laatste ${x.peYears.length} jaar: ${medianPe.toFixed(1).replace(".", ",")}${medianPe > 30 ? " (geteld als 30)" : ""}.`);
  }
  if (x.boom && assumptions.length) assumptions.push("De winst staat nu ver boven wat dit bedrijf gewoon verdient; we rekenen met een lager, gewoner niveau.");
  if (base != null && base <= 0) { bear = base = bull = null; }
  const checks: Check[] = [], c1 = (n: number, d = 1) => n.toFixed(d).replace(".", ","), payoutPct = eps > 0 && x.dividends > 0 ? pct(x.dividends, eps) : null, paid = (x.dividendsPaid ?? 0) + (x.buybacks ?? 0);
  if (payoutPct != null && payoutPct < 80 && pct(x.dividends, price.value) >= 1.5 && x.growth5 != null) { const up = clamp(Math.min(x.growth5, x.earningsGrowth5 ?? x.growth5), 0, 6); checks.push({ name: "Alleen het dividend", perShare: dcf(x.dividends, { growthPct: up, ratePct: 8, endPct: 2.5, cut: 0 }), why: `dividend groeit ${c1(up)}% per jaar, daarna 2,5%; gevraagd rendement 8%. Wat het bedrijf zelf houdt, telt niet mee, dus dit valt vaak laag uit` }); }
  if (o.financial && x.equity && x.equity > 0 && x.roe != null) { const fair = clamp((x.roe - 2.5) / 6.5, 0.3, 3); checks.push({ name: "Eigen vermogen", perShare: per(x.equity) * fair, why: `${c1(x.roe)}% rendement op eigen vermogen is ${c1(fair)} keer dat vermogen waard, bij 9% gevraagd rendement` }); }
  const apart = methods.length === 2 ? Math.abs(methods[0].perShare - methods[1].perShare) / Math.max(methods[0].perShare, methods[1].perShare) * 100 : null;
  return { price: price.value, currency: price.currency, marketCap: marketCap / k, pe: eps > 0 ? price.value / eps : null, ps: marketCap / x.revenue, evEbitda: !o.financial && x.ebitda && x.ebitda > 0 && x.netDebt != null ? (marketCap + x.netDebt) / x.ebitda : null,
    fcfYieldPct: x.fcf != null ? pct(x.fcf, marketCap) : null, dividendYieldPct: pct(x.dividends, price.value), medianPe, bear, base, bull, entry: base != null ? base * 0.85 : null, expensive: base != null ? base * 1.25 : null, spreadPct: apart, assumptions, methods, checks, payoutPct, buybackPct: x.buybacks != null ? pct(x.buybacks, marketCap) : null, paidOutOfCashPct: x.fcf != null && x.fcf > 0 && paid > 0 ? pct(paid, x.fcf) : null };
}
/** What it would cost at the price of the companies most like it: the middle one of at least three others, without peak years and losses. */
export function addPeers(rows: { symbol: string; sector: string; figures: { boom: boolean }; valuation: Valuation }[]): void {
  for (const r of rows) { const l = rows.filter((x) => x.sector === r.sector && x.symbol !== r.symbol && x.valuation.pe != null && !x.figures.boom).map((x) => x.valuation.pe!), v = r.valuation; v.checks = (v.checks ?? []).filter((c) => c.name !== PEERS); if (l.length < 3 || v.pe == null) continue; const m = Math.min(median(l), 30); v.checks.push({ name: PEERS, perShare: (v.price / v.pe) * m, why: `${l.length} bedrijven uit dezelfde sector kosten in het midden ${median(l).toFixed(1).replace(".", ",")} keer de winst${median(l) > 30 ? " (geteld als 30)" : ""}` }); }
}
const PEERS = "Vergelijkbare bedrijven";
