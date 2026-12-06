// The investment radar (Jarne, 1 Dec): scans listed companies for several signals pointing the same way at once:
// growth that speeds up, profit, a price that is not already absurd for that growth, a trend that is starting rather
// than three years old, insiders buying. It never buys: it explains why a company stands out, and what the risk is.
// Pure functions only; the agent (src/agents/invest.ts) fetches the data.

export interface Ticker { cik: number; name: string; ticker: string; exchange: string }
export interface FramePoint { val: number; end: string; start?: string }
export interface PriceSeries { t: number[]; close: number[]; currency: string }

const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN);

/** SEC company_tickers_exchange.json: { fields: [cik, name, ticker, exchange], data: [[...], ...] }. */
export function parseTickers(raw: unknown): Ticker[] {
  const o = raw as { fields?: string[]; data?: unknown[][] } | null;
  if (!o?.fields || !Array.isArray(o.data)) return [];
  const idx = (k: string) => o.fields!.indexOf(k);
  const [c, n, t, e] = [idx("cik"), idx("name"), idx("ticker"), idx("exchange")];
  return o.data.flatMap((r) => {
    const cik = num(r[c]);
    return Number.isFinite(cik) && typeof r[t] === "string" ? [{ cik, name: String(r[n] ?? ""), ticker: String(r[t]), exchange: String(r[e] ?? "") }] : [];
  });
}

/** SEC XBRL frames API: one value per company for one period. { data: [{ cik, end, start?, val }] }. */
export function parseFrame(raw: unknown): Map<number, FramePoint> {
  const out = new Map<number, FramePoint>();
  const data = (raw as { data?: unknown[] } | null)?.data;
  if (!Array.isArray(data)) return out;
  for (const d of data) {
    const o = d as Record<string, unknown>;
    const cik = num(o.cik), val = num(o.val);
    if (Number.isFinite(cik) && Number.isFinite(val)) out.set(cik, { val, end: String(o.end ?? ""), ...(o.start ? { start: String(o.start) } : {}) });
  }
  return out;
}

/** The calendar quarters whose numbers are normally filed by `now` (a quarter is filed within about 45 days), newest first. */
export function filedQuarters(now: Date, count = 9): string[] {
  const out: string[] = [];
  let y = now.getUTCFullYear(), q = Math.floor(now.getUTCMonth() / 3) + 1;
  const end = (yy: number, qq: number) => Date.UTC(yy, qq * 3, 0);
  // step back to the newest quarter that ended at least 50 days ago
  for (;;) {
    q -= 1;
    if (q === 0) { q = 4; y -= 1; }
    if (now.getTime() - end(y, q) >= 50 * 86_400_000) break;
  }
  for (let i = 0; i < count; i++) {
    out.push(`CY${y}Q${q}`);
    q -= 1;
    if (q === 0) { q = 4; y -= 1; }
  }
  return out;
}

/** Revenue tags differ per company: the first tag that has a value wins, per quarter. */
export const REVENUE_TAGS = ["RevenueFromContractWithCustomerExcludingAssessedTax", "Revenues", "SalesRevenueNet", "RevenueFromContractWithCustomerIncludingAssessedTax"];

export interface Fundamentals {
  revenueTtm: number;
  growth: number | null; // TTM against the TTM a year earlier
  qGrowth: number | null; // latest quarter against the same quarter a year earlier
  qGrowthYearAgo: number | null; // that same comparison one year earlier: is growth speeding up?
  netMargin: number | null;
  netMarginPrev: number | null;
  quarters: number;
  /** From annual numbers (Europe): the growth comparison is year on year, not quarter on quarter. */
  annual?: boolean;
}

/** From quarterly revenue and net income (newest first, null where missing) to the numbers the score uses. */
export function fundamentals(rev: (number | null)[], ni: (number | null)[]): Fundamentals | null {
  const sum = (xs: (number | null)[]) => (xs.every((x) => x != null) ? (xs as number[]).reduce((a, b) => a + b, 0) : null);
  const ttm = sum(rev.slice(0, 4));
  if (ttm == null || ttm <= 0) return null;
  const prev = sum(rev.slice(4, 8));
  const g = (a: number | null | undefined, b: number | null | undefined) => (a != null && b != null && b > 0 ? a / b - 1 : null);
  const niT = sum(ni.slice(0, 4));
  const niP = sum(ni.slice(4, 8));
  return {
    revenueTtm: ttm,
    growth: g(ttm, prev),
    qGrowth: g(rev[0], rev[4]),
    qGrowthYearAgo: g(rev[4], rev[8]),
    netMargin: niT != null ? niT / ttm : null,
    netMarginPrev: niP != null && prev ? niP / prev : null,
    quarters: rev.filter((x) => x != null).length,
  };
}

/** Yahoo's chart API: { chart: { result: [{ meta: { currency }, timestamp: [...], indicators: { adjclose: [{ adjclose }], quote: [{ close }] } }] } }. */
export function parseChart(raw: unknown): PriceSeries | null {
  const r = (raw as { chart?: { result?: unknown[] } } | null)?.chart?.result?.[0] as
    | { meta?: { currency?: string }; timestamp?: number[]; indicators?: { adjclose?: { adjclose?: (number | null)[] }[]; quote?: { close?: (number | null)[] }[] } }
    | undefined;
  if (!r?.timestamp?.length) return null;
  const closes = r.indicators?.adjclose?.[0]?.adjclose ?? r.indicators?.quote?.[0]?.close ?? [];
  const t: number[] = [], close: number[] = [];
  r.timestamp.forEach((ts, i) => {
    const c = closes[i];
    if (typeof c === "number" && Number.isFinite(c) && c > 0) { t.push(ts * 1000); close.push(c); }
  });
  return close.length ? { t, close, currency: r.meta?.currency ?? "" } : null;
}

export interface Momentum { r3m: number | null; r6m: number | null; r12m: number | null; aboveMa200: boolean | null; fromHigh: number; price: number }
/** Price trend from daily closes (oldest first): returns over 3, 6 and 12 months, above the 200-day average, distance from the high. */
export function momentum(s: PriceSeries): Momentum | null {
  const c = s.close;
  if (c.length < 60) return null;
  const last = c[c.length - 1];
  const back = (days: number) => (c.length > days ? last / c[c.length - 1 - days] - 1 : null);
  const ma = c.length >= 200 ? c.slice(-200).reduce((a, b) => a + b, 0) / 200 : null;
  return { r3m: back(63), r6m: back(126), r12m: back(250), aboveMa200: ma == null ? null : last > ma, fromHigh: last / Math.max(...c.slice(-250)) - 1, price: last };
}

export interface Candidate {
  ticker: string;
  name: string;
  region: "VS" | "Europa";
  f: Fundamentals | null;
  m: Momentum | null;
  marketCap: number | null;
  insiderBuysUsd?: number;
}
export interface Scored extends Candidate { score: number; parts: Record<string, number>; reasons: string[]; risks: string[] }

const pct = (x: number) => `${x >= 0 ? "+" : "−"}${Math.abs(Math.round(x * 100))}%`;
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

/**
 * The score (0-100) and its plain reasons: growth (30), growth speeding up (15), profit (15), price for that growth
 * (15), a starting trend (15), insiders buying (10). Risks are named separately; some cost points.
 */
export function scoreCandidate(c: Candidate): Scored {
  const parts: Record<string, number> = {};
  const reasons: string[] = [];
  const risks: string[] = [];
  const f = c.f, m = c.m;
  if (f?.growth != null) {
    parts.groei = clamp((f.growth / 0.4) * 30, 0, 30);
    if (f.growth >= 0.15) reasons.push(`omzet groeit ${pct(f.growth)} op jaarbasis`);
    if (f.growth < 0) risks.push(`omzet krimpt (${pct(f.growth)})`);
  }
  if (f?.qGrowth != null && f.qGrowthYearAgo != null) {
    const acc = f.qGrowth - f.qGrowthYearAgo;
    parts.versnelling = clamp((acc / 0.15) * 15, 0, 15);
    const [now, then] = f.annual ? ["dit jaar", "vorig jaar"] : ["laatste kwartaal", "een jaar eerder"];
    if (acc > 0.05 && f.qGrowth > 0.1) reasons.push(`groei versnelt: ${now} ${pct(f.qGrowth)} tegen ${pct(f.qGrowthYearAgo)} ${then}`);
    if (acc < -0.1) risks.push(`groei vertraagt: ${now} ${pct(f.qGrowth)} tegen ${pct(f.qGrowthYearAgo)} ${then}`);
  }
  if (f?.netMargin != null) {
    parts.winst = (f.netMargin > 0 ? 10 : 0) + (f.netMarginPrev != null && f.netMargin > f.netMarginPrev ? 5 : 0);
    if (f.netMargin > 0.1) reasons.push(`winstgevend: ${Math.round(f.netMargin * 100)}% nettomarge${f.netMarginPrev != null && f.netMargin > f.netMarginPrev ? ", en die stijgt" : ""}`);
    if (f.netMargin < 0) risks.push("maakt nog verlies");
  }
  if (c.marketCap && f?.revenueTtm && f.growth != null && f.growth > 0.03) {
    const ps = c.marketCap / f.revenueTtm;
    const psg = ps / (f.growth * 100); // price/sales per point of growth: lower is cheaper for its growth
    parts.prijs = clamp(15 - ((psg - 0.1) / 0.6) * 15, 0, 15);
    if (psg <= 0.25) reasons.push(`prijs redelijk voor die groei (koers/omzet ${ps.toFixed(1)}x)`);
    if (ps > 25) risks.push(`erg duur: ${Math.round(ps)}x de jaaromzet`);
  }
  if (m) {
    let pts = 0;
    if (m.aboveMa200) pts += 6;
    if (m.r6m != null && m.r6m > 0) pts += clamp((m.r6m / 0.3) * 6, 0, 6);
    if (m.r3m != null && m.r3m > 0) pts += 3;
    if (m.r12m != null && m.r12m > 2) { pts -= 10; risks.push(`al ${pct(m.r12m)} gestegen in een jaar: veel zit al in de prijs`); }
    parts.trend = clamp(pts, 0, 15);
    if (m.r6m != null && m.r6m > 0.8) { pts -= 5; risks.push(`al ${pct(m.r6m)} in 6 maanden: na zo'n sprint volgt vaak een terugval`); }
    else if (m.aboveMa200 && m.r6m != null && m.r6m > 0.1 && (m.r12m == null || m.r12m < 1)) reasons.push(`koers in een stijgende trend (${pct(m.r6m)} in 6 maanden)`);
    if (m.fromHigh < -0.35) risks.push(`${pct(m.fromHigh)} onder de top van het afgelopen jaar`);
  }
  if (c.insiderBuysUsd != null) {
    parts.insiders = clamp((c.insiderBuysUsd / 1_000_000) * 10, 0, 10);
    if (c.insiderBuysUsd >= 100_000) reasons.push(`bestuurders kochten zelf voor $${Math.round(c.insiderBuysUsd / 1000).toLocaleString("nl-NL")}k aandelen (laatste 90 dagen)`);
  }
  const score = Math.round(Object.values(parts).reduce((a, b) => a + b, 0));
  return { ...c, score, parts, reasons, risks };
}

/** The first, rough pass on fundamentals only: which companies are worth fetching prices for. */
export function prefilter(c: { f: Fundamentals | null }, minRevenue = 500_000_000): boolean {
  return !!c.f && c.f.revenueTtm >= minRevenue && c.f.quarters >= 8 && (c.f.growth ?? 0) > 0.05;
}

// ---------- the portfolio plan and a deposit ----------

export interface Plan { corePct: number; satelliteMaxPct: number; perStockMaxPct: number; coreFund: string }
export const DEFAULT_PLAN: Plan = { corePct: 0.85, satelliteMaxPct: 0.15, perStockMaxPct: 0.04, coreFund: "brede wereld- of S&P 500-ETF (bv. VWCE of CSPX)" };
export interface Holding { ticker: string; name?: string; valueEur: number; core?: boolean }

/**
 * How to split a deposit: first top up the core to its share, then the satellite picks (best score first), never above
 * the per-stock and total satellite limits of the whole portfolio after the deposit. What is left goes to the core.
 */
export function planDeposit(amount: number, plan: Plan, holdings: Holding[], picks: { ticker: string; name: string; score: number }[]) {
  const total = holdings.reduce((a, h) => a + h.valueEur, 0) + amount;
  const core = holdings.filter((h) => h.core).reduce((a, h) => a + h.valueEur, 0);
  const sat = holdings.filter((h) => !h.core).reduce((a, h) => a + h.valueEur, 0);
  let left = amount;
  const out: { ticker: string; name: string; eur: number; why: string }[] = [];
  const coreNeed = Math.max(0, plan.corePct * total - core);
  const toCore = Math.min(left, coreNeed);
  left -= toCore;
  let satRoom = Math.max(0, plan.satelliteMaxPct * total - sat);
  for (const p of picks) {
    if (left < 1 || satRoom < 1) break;
    const have = holdings.find((h) => h.ticker === p.ticker)?.valueEur ?? 0;
    const room = Math.max(0, plan.perStockMaxPct * total - have);
    const eur = Math.floor(Math.min(room, left, satRoom));
    if (eur < 50) continue; // too small to be worth the trading cost
    out.push({ ticker: p.ticker, name: p.name, eur, why: `score ${p.score}, tot ${Math.round(plan.perStockMaxPct * 100)}% van je portefeuille` });
    left -= eur;
    satRoom -= eur;
  }
  const coreTotal = Math.round(toCore + left);
  return { core: { name: plan.coreFund, eur: coreTotal }, picks: out, totalAfter: Math.round(total) };
}

/** European companies (Yahoo annual numbers, oldest first): growth from the last two years, margin from net income. */
export function annualFundamentals(rev: number[], ni: number[]): Fundamentals | null {
  if (rev.length < 2 || !(rev[rev.length - 1] > 0)) return null;
  const [last, prev] = [rev[rev.length - 1], rev[rev.length - 2]];
  const [nl, np] = [ni[ni.length - 1], ni[ni.length - 2]];
  return {
    revenueTtm: last,
    growth: prev > 0 ? last / prev - 1 : null,
    qGrowth: rev.length >= 3 && prev > 0 ? last / prev - 1 : null,
    qGrowthYearAgo: rev.length >= 3 && rev[rev.length - 3] > 0 ? prev / rev[rev.length - 3] - 1 : null,
    netMargin: nl != null ? nl / last : null,
    netMarginPrev: np != null && prev > 0 ? np / prev : null,
    quarters: rev.length * 4,
    annual: true,
  };
}

/**
 * Companies file the fourth quarter only inside the full year (10-K), so the SEC quarter frame for Q4 is mostly empty.
 * Q4 = full year minus Q1-Q3, when all three are known. `row` and `quarters` are newest first ("CY2025Q4" …).
 */
export function fillQ4(row: (number | null)[], quarters: string[], annual: Record<number, number>): (number | null)[] {
  const out = [...row];
  quarters.forEach((q, i) => {
    const m = /^CY(\d{4})Q4$/.exec(q);
    if (!m || out[i] != null) return;
    const y = Number(m[1]);
    const pick = (qq: number) => { const j = quarters.indexOf(`CY${y}Q${qq}`); return j >= 0 ? out[j] : null; };
    const [a, b, c] = [pick(1), pick(2), pick(3)];
    if (annual[y] != null && a != null && b != null && c != null) out[i] = annual[y] - a - b - c;
  });
  return out;
}

/** Funds, trusts and ETFs are not companies; two listings of one business (same revenue) count once. */
export function cleanUniverse<T extends { ticker: string; name: string; f: Fundamentals | null }>(xs: T[]): T[] {
  const seen = new Set<number>();
  return xs.filter((x) => {
    if (/\b(fund|etf|trust|etn)\b/i.test(x.name)) return false;
    const key = Math.round(x.f?.revenueTtm ?? Math.random() * 1e12);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ---------- history for the charts (Jarne, 1 Dec: "meer visueel", 3 to 5 years) ----------

export interface YearRow { year: number; revenue: number | null; netIncome: number | null }
export interface History { prices: [number, number][]; years: YearRow[]; currency: string }

/** Daily closes thinned to about one point a week (oldest first), to keep the stored radar small. */
export function weekly(s: PriceSeries, maxPoints = 270): [number, number][] {
  const step = Math.max(1, Math.ceil(s.close.length / maxPoints));
  const out: [number, number][] = [];
  for (let i = 0; i < s.close.length; i += step) out.push([s.t[i], Math.round(s.close[i] * 100) / 100]);
  const last = s.close.length - 1;
  if (out.at(-1)?.[0] !== s.t[last]) out.push([s.t[last], Math.round(s.close[last] * 100) / 100]);
  return out;
}

/**
 * SEC companyconcept (one tag of one company): { units: { USD: [{ val, frame?, form }] } }. The entries with an
 * annual calendar frame ("CY2023") give one value per year.
 */
export function annualFromConcept(raw: unknown): Record<number, number> {
  const out: Record<number, number> = {};
  const units = (raw as { units?: Record<string, { val?: number; frame?: string }[]> } | null)?.units ?? {};
  for (const rows of Object.values(units)) {
    for (const r of rows) {
      const m = typeof r.frame === "string" ? /^CY(\d{4})$/.exec(r.frame) : null;
      if (m && typeof r.val === "number") out[Number(m[1])] = r.val;
    }
  }
  return out;
}

/** The last `n` years with a revenue, oldest first, with net income where known. */
export function yearRows(rev: Record<number, number>, ni: Record<number, number>, n = 5): YearRow[] {
  return Object.keys(rev).map(Number).sort((a, b) => a - b).slice(-n).map((year) => ({ year, revenue: rev[year] ?? null, netIncome: ni[year] ?? null }));
}

// ---------- caveats (Jarne, 6 Dec: "het moet zeker alle kanttekeningen bevatten") ----------
/** The latest full year of one company; null where the number is not reported. */
export interface QualityInput {
  revenue: number | null; netIncome: number | null; operatingIncome: number | null; operatingCashFlow: number | null;
  /** Cash paid for acquisitions that year (positive). */
  acquisitions: number | null;
  goodwill: number | null; goodwillPrev: number | null; shares: number | null; sharesPrev: number | null;
  /** A holding: gains on its stakes are its business. */
  holding?: boolean;
}
export interface Quality {
  risks: string[]; penalty: number; checked: string[]; unchecked: string[];
  flags: { acquisitions: boolean; oneOff: boolean; cash: boolean; dilution: boolean };
  operatingMargin: number | null;
}

const big = (x: number) => {
  const a = Math.abs(x);
  return a >= 1e9 ? `${(x / 1e9).toFixed(1).replace(".", ",")} mld` : a >= 1e6 ? `${Math.round(x / 1e6)} mln` : `${Math.round(x).toLocaleString("nl-NL")}`;
};

/** Four checks on the latest year: acquisitions, one-off profit, cash behind the profit, new shares. */
export function qualityChecks(q: QualityInput): Quality {
  const risks: string[] = [];
  const checked: string[] = [];
  const unchecked: string[] = [];
  const flags = { acquisitions: false, oneOff: false, cash: false, dilution: false };
  let penalty = 0;
  const rev = q.revenue && q.revenue > 0 ? q.revenue : null;

  // 1. Growth bought: cash paid for companies, or goodwill (the premium paid for them) jumping.
  if (rev && (q.acquisitions != null || (q.goodwill != null && q.goodwillPrev != null))) {
    checked.push("overnames");
    const paid = q.acquisitions != null && q.acquisitions >= 0.1 * rev;
    const gwUp = q.goodwill != null && q.goodwillPrev != null && q.goodwillPrev > 0 && q.goodwill / q.goodwillPrev - 1 >= 0.5 && q.goodwill - q.goodwillPrev >= 0.1 * rev;
    if (paid || gwUp) {
      flags.acquisitions = true; penalty += 10;
      const parts = [paid ? `${big(q.acquisitions!)} betaald voor overnames (${Math.round((q.acquisitions! / rev) * 100)}% van de omzet)` : null,
        gwUp ? `goodwill +${Math.round((q.goodwill! / q.goodwillPrev! - 1) * 100)}%` : null].filter(Boolean);
      risks.push(`groei komt deels van overnames: ${parts.join(", ")}. Dat is gekochte omzet, geen eigen groei; kijk naar de groei zonder overnames`);
    }
  } else unchecked.push("overnames");

  // 2. Profit from outside the business: net profit far above operating profit.
  if (rev && q.netIncome != null && q.operatingIncome != null) {
    checked.push("eenmalige winst");
    if (q.netIncome > 0.05 * rev && (q.operatingIncome <= 0 || q.netIncome > 1.3 * q.operatingIncome)) {
      flags.oneOff = true;
      const nums = `nettowinst ${big(q.netIncome)} tegenover bedrijfswinst ${big(q.operatingIncome)}`;
      if (q.holding) risks.push(`winst komt vooral uit beleggingen en belangen (${nums}); voor een holding is dat normaal, maar die winst schommelt met de beurs`);
      else { penalty += 10; risks.push(`winst komt vooral van buiten de gewone zaak (${nums}): verkoop van belangen, herwaarderingen of andere eenmalige posten. De echte marge is lager`); }
    }
  } else unchecked.push("eenmalige winst");

  // 3. Profit that does not arrive as cash.
  if (q.netIncome != null && q.operatingCashFlow != null) {
    checked.push("kasstroom");
    const profit = q.operatingIncome != null && q.operatingIncome > 0 ? Math.min(q.netIncome, q.operatingIncome) : q.netIncome;
    if (!q.holding && profit > 0 && q.operatingCashFlow < 0.5 * profit) {
      flags.cash = true; penalty += 5;
      risks.push(`winst komt maar deels binnen als geld: kasstroom ${big(q.operatingCashFlow)} tegenover winst ${big(profit)}`);
    }
  } else unchecked.push("kasstroom");

  // 4. Many new shares: dilution, or an acquisition paid in shares.
  if (q.shares != null && q.sharesPrev != null && q.sharesPrev > 0) {
    checked.push("verwatering");
    const up = q.shares / q.sharesPrev - 1;
    if (up >= 0.1) { flags.dilution = true; penalty += 5; risks.push(`aantal aandelen +${Math.round(up * 100)}% in een jaar: verwatering of een overname betaald met aandelen; elk aandeel krijgt een kleiner stuk van de winst`); }
  } else unchecked.push("verwatering");

  const operatingMargin = rev && q.operatingIncome != null ? q.operatingIncome / rev : null;
  return { risks, penalty, checked, unchecked, flags, operatingMargin };
}

/** The caveats applied to a pick: points off, risks added, and the reasons they undermine corrected. */
export function applyQuality<T extends Scored>(p: T, q: Quality): T & { checks: { checked: string[]; unchecked: string[] } } {
  let reasons = p.reasons.map((r) => (q.flags.acquisitions && r.startsWith("omzet groeit") ? `${r} (deels door overnames)` : r));
  if (q.flags.oneOff && q.penalty > 0) {
    reasons = reasons.filter((r) => !r.startsWith("winstgevend"));
    if (q.operatingMargin != null && q.operatingMargin > 0) reasons.push(`bedrijfsmarge ${Math.round(q.operatingMargin * 100)}% (zonder eenmalige posten)`);
  }
  return { ...p, score: Math.max(0, p.score - q.penalty), reasons, risks: [...p.risks, ...q.risks], checks: { checked: q.checked, unchecked: q.unchecked } };
}

/** SEC instant concepts (goodwill, shares at year end): the value at the end of each calendar year ("CY2025Q4I"). */
export function instantByYear(raw: unknown): Record<number, number> {
  const out: Record<number, number> = {};
  const units = (raw as { units?: Record<string, { val?: number; frame?: string }[]> } | null)?.units ?? {};
  for (const rows of Object.values(units)) for (const r of rows) {
    const m = typeof r.frame === "string" ? /^CY(\d{4})Q4I$/.exec(r.frame) : null;
    if (m && typeof r.val === "number") out[Number(m[1])] = r.val;
  }
  return out;
}

/** The newest quarter of a concept (instant "CY2026Q3I" or quarter "CY2026Q3") against the same quarter a year earlier. */
export function latestVsYearAgo(raw: unknown): { now: number; prev: number } | null {
  const units = (raw as { units?: Record<string, { val?: number; frame?: string }[]> } | null)?.units ?? {};
  const byQ = new Map<number, number>(); // year*4 + quarter → value
  for (const rows of Object.values(units)) for (const r of rows) {
    const m = typeof r.frame === "string" ? /^CY(\d{4})Q([1-4])I?$/.exec(r.frame) : null;
    if (m && typeof r.val === "number") byQ.set(Number(m[1]) * 4 + Number(m[2]), r.val);
  }
  if (!byQ.size) return null;
  const last = Math.max(...byQ.keys());
  const prev = byQ.get(last - 4);
  return prev == null ? null : { now: byQ.get(last)!, prev };
}
