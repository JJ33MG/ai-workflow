// The model portfolios (sections 6, 11 and 21.3): what is in them, which real funds fit, how they did, what sits twice in them.
// The past is measured on long-running funds that follow the same kind of market (src/data/wealth/history.json says which).
import { type Kind, type Series, type Stats, commonWindow, correlation, mixReturns, project, returnsOf, stats, stress } from "./wealthMath.js";
import { type Fund, scoreMix } from "./wealthScore.js";

export interface Sleeve { name: string; kind: Kind; /** the series that stands for its past; null = no honest past */ past: string | null; isin: string | null }
export const SLEEVES: Record<string, Sleeve> = {
  world: { name: "Hele wereld", kind: "world", past: "world", isin: "IE00BK5BQT80" },
  em: { name: "Opkomende markten", kind: "em", past: "em", isin: "IE00BKM4GZ66" },
  small: { name: "Kleine bedrijven", kind: "small", past: "small", isin: "IE00BF4RFH31" },
  nasdaq: { name: "Nasdaq 100", kind: "tech", past: "nasdaq", isin: "IE00B53SZB19" },
  sp500: { name: "S&P 500", kind: "world", past: "sp500", isin: "IE00B5BMR087" },
  dividend: { name: "Dividendaandelen", kind: "defensive", past: "dividend", isin: "IE00BK5BR626" },
  stocks: { name: "Losse bedrijven", kind: "stocks", past: null, isin: null },
  reit: { name: "Beursgenoteerd vastgoed", kind: "reit", past: "reit", isin: "IE00B1FZS350" },
  govt: { name: "Eurostaatsobligaties", kind: "govt", past: "govt", isin: "LU0290355717" },
  linkers: { name: "Obligaties die inflatie volgen", kind: "linkers", past: "linkers", isin: "IE00B0M62X26" },
  corp: { name: "Bedrijfsobligaties", kind: "corp", past: "corp", isin: "IE00BF11F565" },
  cash: { name: "Geldmarkt", kind: "cash", past: "cash", isin: "LU0290358497" },
  gold: { name: "Goud", kind: "gold", past: "gold", isin: "IE00B4ND3602" },
  btc: { name: "Bitcoin", kind: "btc", past: "btc", isin: "XS2940466316" },
};
/** Which fund fits a kind of investment; for this month's buys. */
export const SLEEVE_OF: Partial<Record<Kind, string>> = { world: "world", em: "em", small: "small", tech: "nasdaq", defensive: "dividend", reit: "reit", govt: "govt", linkers: "linkers", corp: "corp", cash: "cash", gold: "gold", btc: "btc" };

export interface Model { id: string; group: "letter" | "risk" | "etf"; name: string; what: string; for: string; weights: Record<string, number> }
export const MODELS: Model[] = [
  { id: "A", group: "letter", name: "A. Eén wereld-ETF", what: "Duizenden bedrijven in één fonds.", for: "Wie het simpel en goedkoop wil houden.", weights: { world: 100 } },
  { id: "B", group: "letter", name: "B. Wereld-ETF en losse bedrijven", what: "Een vijfde zelf gekozen.", for: "Wie tijd heeft om bedrijven te volgen. De meeste mensen halen hiermee minder dan de wereld-ETF.", weights: { world: 80, stocks: 20 } },
  { id: "C", group: "letter", name: "C. Groei", what: "Extra opkomende markten, kleine bedrijven en technologie.", for: "Wie meer wil schommelen voor een kans op meer.", weights: { world: 70, em: 10, small: 10, nasdaq: 10 } },
  { id: "D", group: "letter", name: "D. Dividend", what: "Bedrijven en vastgoed die uitkeren, met wat obligaties.", for: "Wie inkomen wil. Op de groei lever je vaak in, en dividend wordt elk jaar belast.", weights: { dividend: 70, world: 10, corp: 10, reit: 10 } },
  { id: "E", group: "letter", name: "E. Wereld-ETF, goud en bitcoin", what: "Twee dingen ernaast die zich anders gedragen.", for: "Wie spreiding wil buiten aandelen en een val van bitcoin aankan.", weights: { world: 85, gold: 10, btc: 5 } },
  { id: "F", group: "letter", name: "F. Van alles wat", what: "Aandelen, obligaties, goud en geldmarkt.", for: "Wie rustiger wil slapen en daarvoor groei inlevert.", weights: { world: 55, small: 5, em: 5, govt: 10, linkers: 5, corp: 5, gold: 10, cash: 5 } },
  { id: "G", group: "letter", name: "G. Hoog risico", what: "Veel technologie en een tiende bitcoin.", for: "Bijna niemand als enige portefeuille.", weights: { world: 50, nasdaq: 25, em: 10, small: 5, btc: 10 } },
  { id: "voorzichtig", group: "risk", name: "Voorzichtig", what: "Vooral obligaties en geldmarkt.", for: "Geld dat je binnen vijf jaar nodig kunt hebben.", weights: { world: 30, govt: 25, linkers: 10, corp: 10, gold: 5, cash: 20 } },
  { id: "evenwicht", group: "risk", name: "Evenwicht", what: "Zes op de tien euro in aandelen.", for: "Vijf tot tien jaar.", weights: { world: 60, govt: 15, linkers: 5, corp: 5, gold: 10, cash: 5 } },
  { id: "groei", group: "risk", name: "Groei", what: "Acht op de tien euro in aandelen.", for: "Tien jaar of langer.", weights: { world: 80, gold: 10, govt: 7, btc: 3 } },
  { id: "offensief", group: "risk", name: "Offensief", what: "Bijna alles in aandelen.", for: "Vijftien jaar of langer, en niet verkopen in een val.", weights: { world: 90, em: 5, btc: 5 } },
  { id: "etf1", group: "etf", name: "1 ETF", what: "De hele wereld.", for: "Tot ongeveer €250 per maand is dit genoeg.", weights: { world: 100 } },
  { id: "etf2", group: "etf", name: "2 ETF's", what: "De hele wereld en goud.", for: "Eén ding ernaast dat zich anders gedraagt.", weights: { world: 90, gold: 10 } },
  { id: "etf3", group: "etf", name: "3 ETF's", what: "De hele wereld, kleine bedrijven en obligaties.", for: "Vanaf ongeveer €750 per maand.", weights: { world: 75, small: 10, govt: 15 } },
  { id: "etf5", group: "etf", name: "5 ETF's", what: "De hele wereld, kleine bedrijven, obligaties, inflatie-obligaties en goud.", for: "Meer werk, weinig extra spreiding.", weights: { world: 65, small: 10, govt: 10, linkers: 5, gold: 10 } },
  { id: "dubbel", group: "etf", name: "Zo niet: wereld + S&P 500 + Nasdaq", what: "Drie fondsen met grotendeels dezelfde bedrijven.", for: "Een voorbeeld van dubbel kopen zonder meer spreiding.", weights: { world: 50, sp500: 25, nasdaq: 25 } },
];

export interface History { made: string; source: string; notes: Record<string, string>; series: Record<string, Series> }
export interface Past extends Stats { from: string; to: string; corrWorld: number | null; path: number[] }
/** Null when a part has no honest past (own picks: choosing today's winners is hindsight) or is too young for the window. */
export function pastOf(weights: Record<string, number>, h: History, from: string, to: string): Past | null {
  const parts = Object.entries(weights).map(([id, w]) => ({ w, s: SLEEVES[id].past ? h.series[SLEEVES[id].past!] : undefined }));
  if (parts.some((p) => !p.s || !(p.s[from] > 0) || !(p.s[to] > 0))) return null;
  const r = mixReturns(parts.map((p) => ({ weight: p.w / 100, r: returnsOf(p.s!, from, to) }))), world = returnsOf(h.series.world, from, to), path = [100];
  for (const x of r) path.push(path.at(-1)! * (1 + x));
  return { ...stats(r, returnsOf(h.series.cash, from, to)), from, to, corrWorld: correlation(r, world), path: path.map((v) => Math.round(v * 10) / 10) };
}
/** Two windows: as far back as shares, bonds and gold go together (with the crash of 2008), and since bitcoin has a price. */
export function windows(h: History) {
  const long = commonWindow(["world", "em", "small", "nasdaq", "sp500", "dividend", "reit", "govt", "linkers", "corp", "cash", "gold"].map((k) => h.series[k])), short = commonWindow([h.series.world, h.series.cash, h.series.btc]);
  return { long, short };
}

// ---------- looking through the funds ----------
type Weighted = { name: string; weight_pct: number };
const same = (n: string) => n.toLowerCase().replace(/[.,']/g, "").replace(/\b(inc|corp|corporation|co|ltd|plc|sa|nv|ag|se|class|the|platforms|company|holdings?|manufacturing)\b/g, "").replace(/\b[abc]\b/g, "").replace(/\s+/g, " ").trim();
/** What the mix holds underneath: companies (only each fund's ten largest are published), countries and sectors. Gold, cash and bitcoin have none. */
export interface Through { id: string; pct: number; kind: Kind; fund?: Fund; /** one company, held directly */ company?: { name: string; sector: string | null } }
export const lookThrough = (weights: Record<string, number>, funds: Map<string, Fund>) => seeThrough(Object.entries(weights).map(([id, pct]) => ({ id, pct, kind: SLEEVES[id].kind, fund: SLEEVES[id].isin ? funds.get(SLEEVES[id].isin!) : undefined })));
export function seeThrough(list: Through[]) {
  const sum = { companies: new Map<string, { name: string; pct: number; funds: Set<string> }>(), countries: new Map<string, number>(), sectors: new Map<string, number>() };
  let seen = 0, equity = 0;
  for (const { id, pct: w, kind, fund: f, company } of list) {
    const share = ["govt", "linkers", "corp", "bonds", "cash", "gold", "btc", "eth"].includes(kind) ? 0 : w;
    equity += share;
    if (company) { seen += share; const k = same(company.name), c = sum.companies.get(k) ?? { name: company.name, pct: 0, funds: new Set<string>() }; c.pct += w; c.funds.add(id); sum.companies.set(k, c); if (company.sector) sum.sectors.set(company.sector, (sum.sectors.get(company.sector) ?? 0) + w); continue; }
    if (!f || !share) continue;
    seen += share;
    for (const x of (f.facts.top10?.value ?? []) as Weighted[]) { const k = same(x.name), c = sum.companies.get(k) ?? { name: x.name, pct: 0, funds: new Set<string>() }; c.pct += (x.weight_pct * w) / 100; c.funds.add(id); sum.companies.set(k, c); }
    for (const key of ["countries", "sectors"] as const) for (const x of (f.facts[key]?.value ?? []) as Weighted[]) sum[key].set(x.name, (sum[key].get(x.name) ?? 0) + (x.weight_pct * w) / 100);
  }
  const top = (m: Map<string, number>) => [...m].map(([name, pct]) => ({ name, pct })).sort((a, b) => Number(a.name === "Other") - Number(b.name === "Other") || b.pct - a.pct);
  const companies = [...sum.companies.values()].map((c) => ({ name: c.name, pct: c.pct, funds: c.funds.size })).sort((a, b) => b.pct - a.pct);
  return { equityPct: equity, seenPct: seen, companies, countries: top(sum.countries), sectors: top(sum.sectors) };
}
/** Too much in one place, also when it comes from several funds at once (section 11). */
export function concentration(l: ReturnType<typeof lookThrough>, weights: Record<string, number>): string[] {
  const out: string[] = [], p = (x: number) => `${x.toFixed(0)}%`;
  const big = l.companies[0]; if (big?.pct > 6) out.push(`${big.name} alleen al is ${p(big.pct)} van het geheel.`);
  const tech = l.sectors.find((s) => s.name === "Technology"); if (tech && tech.pct > 35) out.push(`Technologie is ${p(tech.pct)} van het geheel.`);
  const us = l.countries.find((c) => c.name === "United States"); if (us && us.pct > 65) out.push(`Amerika is ${p(us.pct)} van het geheel.`);
  if ((weights.btc ?? 0) > 5) out.push(`Bitcoin is ${p(weights.btc)}: bij een daling van 80% kost dat ${p(weights.btc * 0.8)} van je geld.`);
  if ((weights.stocks ?? 0) > 20) out.push("Meer dan een vijfde in losse bedrijven.");
  const twice = l.companies.filter((c) => c.funds >= 3).length; if (twice >= 5) out.push(`${twice} grote bedrijven zitten in drie fondsen tegelijk: je koopt ze dubbel.`);
  return out;
}

/** Cost per year of the mix, from the funds' own fee; null when one is unknown. */
export function costOf(weights: Record<string, number>, funds: Map<string, Fund>): number | null {
  let sum = 0;
  for (const [id, w] of Object.entries(weights)) { const s = SLEEVES[id]; if (!s.isin) continue; const t = funds.get(s.isin)?.facts.ter_pct?.value; if (typeof t !== "number") return null; sum += (t * w) / 100; }
  return sum;
}
export const kindsOf = (weights: Record<string, number>): Partial<Record<Kind, number>> => { const o: Partial<Record<Kind, number>> = {}; for (const [id, w] of Object.entries(weights)) { const k = SLEEVES[id].kind; o[k] = (o[k] ?? 0) + w / 100; } return o; };

/** Expected yearly return before costs, in euro, built from one assumption per part: a scenario to reckon with, never a promise. Our middle is
 * a little under what J.P. Morgan (world shares 7.5%) and Vanguard (US shares 5 to 7%) reckon in dollars at the end of 2026; euro bonds follow their yield now. */
export const EXPECTED: Record<string, { low: number; mid: number; high: number }> = {
  world: { low: 3, mid: 6, high: 8.5 }, em: { low: 2.5, mid: 6.5, high: 9.5 }, small: { low: 3, mid: 6.5, high: 9.5 }, nasdaq: { low: 1, mid: 6, high: 10 }, sp500: { low: 2, mid: 5.5, high: 8.5 }, dividend: { low: 3, mid: 5.5, high: 7.5 },
  stocks: { low: 0, mid: 6, high: 10 }, reit: { low: 2.5, mid: 5.5, high: 8 }, govt: { low: 2.5, mid: 3.5, high: 4.5 }, linkers: { low: 2, mid: 3.5, high: 4.5 }, corp: { low: 2.5, mid: 4, high: 5 }, cash: { low: 1.5, mid: 2.5, high: 3.25 }, gold: { low: 0, mid: 3, high: 5.5 }, btc: { low: -10, mid: 5, high: 15 },
};
export const expectedOf = (weights: Record<string, number>) => (["low", "mid", "high"] as const).reduce((o, k) => ({ ...o, [k]: Object.entries(weights).reduce((n, [id, w]) => n + (EXPECTED[id][k] * w) / 100, 0) }), {} as { low: number; mid: number; high: number });

export function modelView(m: Model, h: History, funds: Map<string, Fund>) {
  const w = windows(h), look = lookThrough(m.weights, funds), cost = costOf(m.weights, funds), long = pastOf(m.weights, h, w.long.from, w.long.to), short = pastOf(m.weights, h, w.short.from, w.short.to),  falls = stress(kindsOf(m.weights)), expected = expectedOf(m.weights);
  return { ...m, past: { long, short }, look: { ...look, companies: look.companies.slice(0, 10), countries: look.countries.slice(0, 8), sectors: look.sectors.slice(0, 8) }, flags: concentration(look, m.weights), costPct: cost, stress: falls, expected,
    example: (["low", "mid", "high"] as const).map((k) => project({ initial: 0, monthly: 500, annualPct: expected[k], years: 20, feePct: cost ?? 0.2, inflationPct: 2 })),
    // Every model over the same months, and with what we reckon with from now on: bitcoin's past gains never earn a mix its points.
    score: short && cost != null ? scoreMix({ maxDrawdownPct: short.maxDrawdownPct, rewardPerRisk: (expected.mid - EXPECTED.cash.mid) / short.volPct, costPct: cost, lines: Object.keys(m.weights).length, biggestPct: look.companies[0]?.pct ?? 0, worst40Pct: falls.find((s) => s.id === "eq40")!.pct }) : null };
}
