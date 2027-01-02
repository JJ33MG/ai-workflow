// Points from 0 to 100 (section 17), a different yardstick per kind of investment, each part with its reason. Code counts, never a
// model. What is not known gives no points and lowers the certainty; too little known gives no score. A critical risk is shown
// whatever the score, and caps the verdict.
import type { Listed } from "./wealthUniverse.js";
import { type Company, type Valuation, dcf } from "./wealthStocks.js";

export interface Part { id: string; name: string; weight: number; points: number | null; why: string }
export type Sure = "High" | "Medium" | "Low" | "Insufficient";
export interface Scored { score: number | null; known: number; parts: Part[]; critical: string[]; confidence: Sure }
const nl = (x: number, d = 1) => x.toFixed(d).replace(".", ",").replace(/,0+$/, "");
/** 0 at `bad`, 1 at `good`, straight in between (works both ways round). */
export const ramp = (x: number, bad: number, good: number) => Math.max(0, Math.min(1, (x - bad) / (good - bad)));
const part = (id: string, name: string, weight: number, each: ([number, string] | null)[], none: string): Part => { const k = each.filter((e): e is [number, string] => e != null); return { id, name, weight, points: k.length ? (weight * k.reduce((n, e) => n + e[0], 0)) / k.length : null, why: k.length ? k.map((e) => e[1]).join(" · ") : none }; };
/** Under 70% known: no score. What is missing is counted as nothing known, never as average. */
export function total(parts: Part[], critical: string[], cap?: Sure): Scored {
  const known = parts.filter((p) => p.points != null).reduce((n, p) => n + p.weight, 0), order: Sure[] = ["Insufficient", "Low", "Medium", "High"];
  const sure: Sure = known < 70 ? "Insufficient" : known < 85 ? "Low" : known < 95 ? "Medium" : "High";
  return { score: known < 70 ? null : (parts.reduce((n, p) => n + (p.points ?? 0), 0) / known) * 100, known, parts, critical, confidence: cap && order.indexOf(cap) < order.indexOf(sure) ? cap : sure };
}

// ---------- companies ----------
export const VERDICTS = ["Strong long-term candidate", "Attractive at current valuation", "Attractive only below a specified price", "Fairly valued", "Overvalued", "Speculative", "Avoid"] as const;
export type Verdict = (typeof VERDICTS)[number];
export type Action = "Consider a position" | "Wait for better valuation" | "Research further" | "Avoid";
export interface StockScore extends Scored { verdict: Verdict; action: Action; implied: { bear: number | null; base: number | null; bull: number | null } }

/** The yearly return that today's price promises if the cash grows as assumed: the discount rate at which the sum equals the price. */
export function impliedReturn(x: Company, v: Valuation, growthPct: number, cut: number, k = 1): number | null {
  if (x.fcf == null || x.fcf <= 0) return null;
  const target = (v.price * k * x.shares + (x.netDebt ?? 0)); if (target <= 0) return null;
  let lo = 3, hi = 40; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (dcf(x.fcf, { growthPct, ratePct: m, endPct: 2.5, cut }) > target) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

export function scoreStock(u: Listed, x: Company, v: Valuation, o: { perReport?: number; worldWeightPct?: number | null; now?: Date } = {}): StockScore {
  const now = o.now ?? new Date(), ageDays = (now.getTime() - Date.parse(x.asOf)) / 86_400_000, off = v.base != null ? (v.price / v.base - 1) * 100 : null;
  const parts = [
    part("quality", "Kwaliteit van het bedrijf", 15, [x.roic != null ? [ramp(x.roic, 5, 25), `rendement op kapitaal ${nl(x.roic)}%`] : x.roe != null ? [ramp(x.roe, 5, 22), `rendement op eigen vermogen ${nl(x.roe)}%`] : null, u.financial ? [ramp(x.netMargin, 5, 30), `nettomarge ${nl(x.netMargin)}%`] : x.operatingMargin != null ? [ramp(x.operatingMargin, 3, 30), `bedrijfsmarge ${nl(x.operatingMargin)}%`] : null], "marges en rendement niet gevonden"),
    part("valuation", "Prijs", 15, [off != null ? [ramp(off, 40, -25), off > 0 ? `${nl(off, 0)}% boven onze middelste schatting` : `${nl(-off, 0)}% onder onze middelste schatting`] : null, v.pe != null && v.medianPe != null ? [ramp(v.pe / v.medianPe, 1.4, 0.7), `koers-winst ${nl(v.pe)}, gewoon ${nl(v.medianPe)}`] : null], "waarde niet te schatten"),
    part("growth", "Groei op lange termijn", 15, [x.growth5 != null ? [ramp(x.growth5, 0, 15), `omzet ${nl(x.growth5)}% per jaar over 5 jaar`] : null, x.earningsGrowth5 != null ? [ramp(x.earningsGrowth5, 0, 15), `winst ${nl(x.earningsGrowth5)}% per jaar over 5 jaar`] : null], "nog geen vijf jaar vergelijkbare cijfers"),
    part("risk", "Risico", 15, [[ramp(x.lossYears, 4, 0), x.lossYears ? `${x.lossYears} verliesjaren van de laatste 10` : "geen verliesjaar"], x.marginSpread != null ? [ramp(x.marginSpread, 35, 5), `marge schommelde ${nl(x.marginSpread, 0)} punten`] : null, v.spreadPct != null ? [ramp(v.spreadPct, 80, 15), `twee rekenmanieren liggen ${nl(v.spreadPct, 0)}% uit elkaar`] : null], "niet te meten"),
    part("strength", "Schulden", 10, [x.debtToEbitda != null ? [ramp(x.debtToEbitda, 4.5, 0), x.debtToEbitda <= 0 ? "meer geld dan schuld" : `schuld is ${nl(x.debtToEbitda)} keer het bedrijfsresultaat`] : null, x.interestCover != null ? [ramp(x.interestCover, 1.5, 15), `verdient de rente ${nl(Math.min(x.interestCover, 999), 0)} keer terug`] : null, u.financial && x.equity != null ? [ramp((x.equity / x.revenue) * 100, 40, 200), "eigen vermogen tegenover omzet"] : null], "schuld niet gevonden"),
    part("moat", "Voorsprong op concurrenten", 10, [x.roe != null ? [ramp(x.roe, 8, 25), `vijf jaar gemiddeld ${nl(x.roe)}% op eigen vermogen`] : null, x.marginSpread != null && x.operatingMargin != null ? [ramp(x.operatingMargin - x.marginSpread / 2, 0, 25), "blijft de marge overeind?"] : null], "niet te meten"),
    part("outlook", "Recente vaart", 5, [x.growth3 != null && x.growth5 != null ? [ramp(x.growth3 - x.growth5, -8, 4), `laatste 3 jaar ${nl(x.growth3)}% tegenover ${nl(x.growth5)}%`] : null], "onbekend"),
    part("fit", "Spreiding naast een wereld-ETF", 5, [o.worldWeightPct != null ? [ramp(o.worldWeightPct, 3, 0), o.worldWeightPct > 0 ? `weegt al ${nl(o.worldWeightPct)}% in de wereld-ETF` : "niet bij de tien grootste van de wereld-ETF"] : null], "gewicht onbekend"),
    part("liquid", "Makkelijk te kopen en te verkopen", 5, [[ramp(Math.log10(v.marketCap), 9, 11), `beurswaarde ${nl(v.marketCap / 1e9, 0)} miljard`]], ""),
    part("cost", "Belasting en kosten", 5, [[ramp(v.dividendYieldPct, 5, 0), v.dividendYieldPct > 0.05 ? `${nl(v.dividendYieldPct)}% dividend, elk jaar belast` : "geen dividend, dus geen jaarlijkse belasting"]], ""),
  ];
  const critical: string[] = [], invests = x.netIncome > 0;
  if (ageDays > 460) critical.push(`De cijfers zijn van ${x.asOf}: te oud om op te beslissen.`);
  if (x.lossYears >= 3) critical.push(`${x.lossYears} van de laatste tien jaar met verlies.`);
  if (x.boom) critical.push("Topjaar: de winst staat ver boven wat dit bedrijf gewoon verdient en kan hard terugvallen.");
  if (x.netIncome < 0) critical.push("Maakt nu verlies.");
  if (x.fcf != null && x.fcf < 0) critical.push(invests ? "Investeert nu meer dan er binnenkomt. Of dat geld later iets oplevert, is onzeker." : "Er gaat meer geld uit dan er binnenkomt, na investeringen en betalingen in aandelen.");
  if (x.debtToEbitda != null && x.debtToEbitda > 4.5) critical.push(`Zware schuld: ${nl(x.debtToEbitda)} keer het jaarlijkse bedrijfsresultaat.`);
  if (x.interestCover != null && x.interestCover < 2) critical.push("Verdient de rente op de schuld nauwelijks terug.");
  if (x.growth3 != null && x.growth3 < -3) critical.push(`De omzet krimpt: ${nl(x.growth3)}% per jaar over drie jaar.`);
  const s = total(parts, critical, ageDays > 460 || v.spreadPct == null && !u.financial || (v.spreadPct ?? 0) > 50 ? "Low" : ageDays > 200 || u.financial ? "Medium" : undefined);
  const good = ["quality", "strength", "moat"].reduce((n, id) => n + (parts.find((p) => p.id === id)!.points ?? 0), 0) / 35;
  const g = Math.max(0, Math.min(x.growth5 ?? 0, x.growth3 ?? 0, 12)), k = o.perReport ?? 1;
  const implied = u.financial ? { bear: null, base: null, bull: null } : { bear: impliedReturn(x, v, g / 2, 0.15, k), base: impliedReturn(x, v, g, 0, k), bull: impliedReturn(x, v, Math.min(15, g * 1.25), 0, k) };
  // A profitable company that builds more than it earns has a risk, not a reason to call it bad; what cannot be valued is unknown, not bad.
  const hard = critical.length - (invests && x.fcf != null && x.fcf < 0 ? 1 : 0);
  const verdict: Verdict = s.score == null ? "Speculative" : hard >= 2 || s.score < 40 ? "Avoid" : critical.length || v.base == null ? "Speculative"
    : v.price <= v.entry! && s.score >= 65 && good >= 0.6 ? (s.confidence === "Low" ? "Attractive at current valuation" : "Strong long-term candidate") : v.price <= v.entry! ? "Attractive at current valuation" : v.price >= v.expensive! ? "Overvalued" : good >= 0.6 && v.price > v.base ? "Attractive only below a specified price" : "Fairly valued";
  const action: Action = verdict === "Avoid" ? "Avoid" : verdict === "Speculative" ? "Research further" : verdict === "Strong long-term candidate" || verdict === "Attractive at current valuation" ? (s.confidence === "Low" ? "Research further" : "Consider a position") : "Wait for better valuation";
  return { ...s, verdict, action, implied };
}

// ---------- funds ----------
export interface Fund { isin: string; name: string; ticker: string; provider: string; index: string; category: string; domicile: string; replication: string; distribution: "acc" | "dist"; currency: string; hedged: boolean; inception: string | null; facts: Record<string, { value: any; period: string; url: string; opened: boolean } | undefined> }
const val = (f: Fund, k: string): number | null => { const v = f.facts[k]?.value; return typeof v === "number" ? v : null; };
/** Bonds and the money market (17): what they pay, how hard a rate rise hits, who owes the money, in which money, at what cost. `yieldPct`: of
 * the fund itself, or of the twin that pays out the same bonds. */
export function scoreBond(f: Fund, o: { yieldPct: number | null; cashPct: number | null }): Scored {
  const ter = val(f, "ter_pct"), aum = val(f, "aum_eur_m"), cash = /^Money/.test(f.category), pull = cash ? 0 : val(f, "rate_sensitivity"), y = o.yieldPct, euro = f.hedged || f.currency === "EUR", corp = /Corporate/.test(f.category), mixed = /Aggregate/.test(f.category);
  return total([
    part("yield", "Rente", 30, [y != null ? [ramp(y, 1, 5), `betaalt nu ${nl(y, 2)}% per jaar`] : null, y != null && o.cashPct != null && !cash ? [ramp(y - o.cashPct, -0.5, 2), `${nl(Math.abs(y - o.cashPct), 2)} punt ${y >= o.cashPct ? "meer" : "minder"} dan de geldmarkt`] : null], "rente niet gevonden"),
    part("rate", "Gevoelig voor rente", 25, [pull != null ? [ramp(pull, 12, 0), cash ? "beweegt bijna niet als de rente verandert" : `stijgt de rente 1 punt, dan daalt dit ongeveer ${nl(pull)}%`] : null], "niet duidelijk te meten"),
    part("credit", "Wie moet terugbetalen", 20, [[corp ? 0.7 : mixed ? 0.85 : 0.9, corp ? "bedrijven met een goede kredietnaam; in een crisis daalt dit mee" : mixed ? "vooral staten, ook bedrijven" : cash ? "de bank die het ruilcontract levert, met onderpand" : "eurolanden"]], ""),
    part("currency", "Munt", 10, [[euro ? 1 : 0.3, euro ? "in euro of afgedekt naar euro" : "in een andere munt: die schommelt meer dan de rente opbrengt"]], ""),
    part("cost", "Kosten", 10, [ter != null ? [ramp(ter, 0.4, 0.05), `${nl(ter, 2)}% per jaar`] : null], "kosten onbekend"),
    part("size", "Grootte", 5, [aum != null ? [ramp(Math.log10(Math.max(1, aum)), 1.7, 3.5), `${nl(aum / 1000, 1)} miljard euro`] : null], "grootte onbekend"),
  ], aum != null && aum < 100 ? ["Klein fonds: kans dat het wordt opgeheven."] : []);
}
export function scoreFund(f: Fund, now = new Date()): Scored {
  const ter = val(f, "ter_pct"), aum = val(f, "aum_eur_m"), n = val(f, "holdings"), top = val(f, "top10_weight_pct"), vol = val(f, "volatility_5y_pct") ?? val(f, "volatility_1y_pct"), dd = val(f, "max_drawdown_5y_pct"), age = f.inception ? (now.getTime() - Date.parse(f.inception)) / (365.25 * 86_400_000) : null;
  const parts = [
    part("spread", "Spreiding", 30, [n != null ? [ramp(Math.log10(Math.max(1, n)), 1.3, 3.4), `${n.toLocaleString("nl-BE")} posities`] : null, top != null ? [ramp(top, 60, 10), `tien grootste samen ${nl(top, 0)}%`] : null], "aantal posities onbekend"),
    part("cost", "Kosten", 25, [ter != null ? [ramp(ter, 0.6, 0.07), `${nl(ter, 2)}% per jaar`] : null], "kosten onbekend"),
    part("risk", "Schommeling", 15, [vol != null ? [ramp(vol, 30, 5), `schommelt ${nl(vol, 0)}% per jaar`] : null, dd != null ? [ramp(Math.abs(dd), 50, 5), `grootste daling in 5 jaar ${nl(Math.abs(dd), 0)}%`] : null], "onbekend"),
    part("size", "Grootte en verhandelbaarheid", 10, [aum != null ? [ramp(Math.log10(Math.max(1, aum)), 1.7, 3.7), `${nl(aum / 1000, 1)} miljard euro`] : null], "grootte onbekend"),
    part("tax", "Belasting", 10, [[f.domicile === "Ireland" ? 1 : f.domicile === "Luxembourg" ? 0.6 : 0.5, f.domicile === "Ireland" ? "Ierland: 15% in plaats van 30% op Amerikaanse dividenden" : `gevestigd in ${f.domicile}`], [f.distribution === "acc" ? 1 : 0.4, f.distribution === "acc" ? "herbelegt zelf" : "keert uit: elk jaar belast"]], ""),
    part("solid", "Bewezen", 10, [age != null ? [ramp(age, 1, 8), `bestaat ${Math.floor(age)} jaar`] : null, [/swap|synthetic/i.test(f.replication) ? 0.5 : 1, /swap|synthetic/i.test(f.replication) ? "werkt met een ruilcontract" : "bezit de stukken zelf"]], ""),
  ];
  const critical: string[] = [];
  if (aum != null && aum < 100) critical.push("Klein fonds: kans dat het wordt opgeheven.");
  return total(parts, critical);
}

// ---------- bitcoin, ether, gold ----------
export interface History { years: number; cagrPct: number; volPct: number; maxDrawdownPct: number; corrWorld: number }
export function scoreCoin(id: "btc" | "eth", h: History, offTopPct: number, capUsdBn: number | null = null): Scored {
  const parts = [
    part("adoption", "Ingeburgerd", 25, [capUsdBn != null ? [ramp(Math.log10(Math.max(1, capUsdBn)), 1, 3.3), `alle munten samen zijn ${nl(capUsdBn, 0)} miljard dollar waard`] : null], "waarde van alle munten niet gelezen"),
    part("supply", "Aanbod", 15, [[id === "btc" ? 1 : 0.5, id === "btc" ? "nooit meer dan 21 miljoen" : "geen vast maximum"]], ""),
    part("risk", "Risico", 30, [[ramp(h.volPct, 90, 15), `schommelt ${nl(h.volPct, 0)}% per jaar`], [ramp(h.maxDrawdownPct, 90, 30), `daalde al eens ${nl(h.maxDrawdownPct, 0)}%`]], ""),
    part("fit", "Spreiding", 15, [[ramp(h.corrWorld, 0.8, 0), `beweegt ${h.corrWorld > 0.5 ? "sterk" : h.corrWorld > 0.25 ? "deels" : "weinig"} mee met aandelen (${nl(h.corrWorld, 2)})`]], ""),
    part("price", "Prijs", 15, [[ramp(-Math.abs(offTopPct), 0, -70), `${nl(Math.abs(offTopPct), 0)}% onder zijn hoogste maandslot`]], ""),
  ];
  return total(parts, ["Kan jarenlang 70 tot 85% lager staan, en brengt niets op zolang je het hebt."], "Low");
}
/** Gold, and the other metals by the same yardstick. */
export function scoreGold(h: History, offTopPct: number): Scored {
  const parts = [
    part("fit", "Spreiding", 40, [[ramp(h.corrWorld, 0.6, -0.1), `beweegt ${h.corrWorld > 0.3 ? "deels" : "nauwelijks"} mee met aandelen (${nl(h.corrWorld, 2)})`]], ""),
    part("risk", "Risico", 25, [[ramp(h.volPct, 30, 8), `schommelt ${nl(h.volPct, 0)}% per jaar`], [ramp(h.maxDrawdownPct, 60, 15), `daalde al eens ${nl(h.maxDrawdownPct, 0)}%`]], ""),
    part("price", "Prijs", 20, [[ramp(-Math.abs(offTopPct), 0, -30), `${nl(Math.abs(offTopPct), 0)}% onder zijn hoogste maandslot`]], ""),
    part("income", "Inkomen", 15, [[0, "geeft geen rente of dividend"]], ""),
  ];
  return total(parts, [], "Medium");
}
// ---------- whole portfolios ----------
export function scoreMix(o: { maxDrawdownPct: number; rewardPerRisk: number; costPct: number; lines: number; biggestPct: number; worst40Pct: number }): Scored {
  return total([
    part("reward", "Rendement voor het risico", 30, [[ramp(o.rewardPerRisk, 0, 0.4), `${nl(o.rewardPerRisk, 2)} punt verwacht rendement boven de geldmarkt per punt schommeling`]], ""),
    part("fall", "Diepste val", 25, [[ramp(o.maxDrawdownPct, 60, 10), `viel ${nl(o.maxDrawdownPct, 0)}% in de vergeleken jaren`], [ramp(-o.worst40Pct, 55, 10), `bij een beursval van 40%: ${nl(o.worst40Pct, 0)}%`]], ""),
    part("spread", "Spreiding", 20, [[ramp(o.biggestPct, 12, 2), `grootste bedrijf weegt ${nl(o.biggestPct)}%`]], ""),
    part("cost", "Kosten", 15, [[ramp(o.costPct, 0.6, 0.1), `${nl(o.costPct, 2)}% per jaar`]], ""),
    part("simple", "Eenvoud", 10, [[ramp(o.lines, 7, 1), `${o.lines} ${o.lines === 1 ? "lijn" : "lijnen"} om bij te houden`]], ""),
  ], []);
}
