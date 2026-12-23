// Slimme punten (Jarne, 22 Dec: "dat mijn rustige belegger echt een super slimme belegger wordt; die kleine dingen die
// mogen, zoals goud kopen in Europa is btw-vrijgesteld, implementeren om zo groot mogelijke marge te krijgen; dat hij mij
// meer informatie geeft en zichzelf constant slimmer maakt").
//
// A sourced list of LEGAL levers (tax, costs, fund domicile, account types, VAT, holding periods). Each lever says what
// it is, for which tax residence it holds (Jarne is Belgian and lives in Prague; his tax residence is not confirmed, so
// every lever names "cz", "be" or "beide"), the condition, its sources with the date they were checked, a euro effect per
// year computed by a FORMULA from the portfolio (never a guess; every assumption is a named input), a status and whether
// the robo applies it by itself. Never advice: every tax point says "laten nakijken door een adviseur".
//
// Pure: no database, no network. The weekly lever research (agents/roboLearning.ts) proposes changes only when two
// independent sources (different sites) say the same; it never trades and never changes a money setting.
import { exemptFrom, type Lot, UNIVERSE } from "./robo.js";

export type Residence = "cz" | "be";
export type ForWhom = Residence | "beide";
export type LeverStatus = "toegepast" | "voorstel" | "niet van toepassing" | "laten nakijken";
export const LEVER_STATUSES: LeverStatus[] = ["toegepast", "voorstel", "laten nakijken", "niet van toepassing"];
export const FOR_LABEL: Record<ForWhom, string> = { cz: "Tsjechisch fiscaal inwoner", be: "Belgisch fiscaal inwoner", beide: "beide" };

export interface LeverSource { url: string; title: string; checked: string }

/** Inputs of the effect formulas. Every assumption has a name, a value and where it comes from (shown on the dashboard). */
export interface LeverCtx {
  /** What the robo manages (both pots), euro. */
  portfolioEur: number;
  /** Euro per block over both pots (from the latest snapshot, or the profile's mix at the start). */
  blockEur: { equity: number; bonds: number; gold: number; cash: number };
  /** Jarne's own physical metal in euro (the RoboMetal table). */
  physicalEur: number;
  /** Euro sold per year (the robo's own sells over the last 365 days, or 15% of the portfolio while there is no history). */
  sellEurPerYear: number;
  /** Euro bought per year (orders), for TOB and broker costs. */
  buyEurPerYear: number;
  /** Orders per year. */
  ordersPerYear: number;
  /** Euro converted between CZK and EUR per year (deposits from a CZK account). */
  fxEurPerYear: number;
  /** Physical gold/silver Jarne plans to buy per year, euro. */
  metalBuyPerYearEur: number;
  /** Money kept on a savings account as a buffer (for the money-market lever), euro. */
  savingsBufferEur: number;
  /** Yearly DIP contribution in CZK (the deduction cap is 48,000). */
  dipContribCzk: number;
  czkPerEur: number;
  a: Assumptions;
}

export interface Assumptions {
  /** Expected long-run return per year (the backtest's Gebalanceerd since 2007 was 9.4%; we take less on purpose). */
  expectedReturn: number;
  /** Share of a sale that is gain. */
  gainShareOfSales: number;
  /** Dividend yield of world equity (FTSE All-World). */
  equityDividendYield: number;
  /** US share of world equity and US dividend yield. */
  usShareOfEquity: number;
  usDividendYield: number;
  /** Yield of euro government bonds and of the money market / savings. */
  bondYield: number;
  cashYield: number;
  /** Share of the Basis that drifts past its target per year (what cash-flow rebalancing does not have to sell). */
  driftSharePerYear: number;
}

export const ASSUMPTIONS: Assumptions = {
  expectedReturn: 0.06,
  gainShareOfSales: 0.2,
  equityDividendYield: 0.018,
  usShareOfEquity: 0.62,
  usDividendYield: 0.013,
  bondYield: 0.028,
  cashYield: 0.02,
  driftSharePerYear: 0.05,
};
export const ASSUMPTION_LABEL: Record<keyof Assumptions, string> = {
  expectedReturn: "verwacht rendement per jaar (bewust lager dan de 9,4% van de test sinds 2007)",
  gainShareOfSales: "deel van een verkoop dat winst is",
  equityDividendYield: "dividendrendement wereldaandelen",
  usShareOfEquity: "aandeel VS in wereldaandelen",
  usDividendYield: "dividendrendement VS-aandelen",
  bondYield: "rente euro-staatsobligaties",
  cashYield: "rente geldmarkt/spaarrekening",
  driftSharePerYear: "deel van de Basis dat per jaar uit zijn doel loopt",
};

// ---------- facts (each with its source in the lever list) ----------

export const FACTS = {
  czTaxRate: 0.15,
  czSmallSaleExemptCzk: 100_000,
  czTimeTestYears: 3,
  dipCapCzk: 48_000,
  silverVat: 0.21,
  usWhtDefault: 0.3,
  usWhtIrishFund: 0.15,
  t212FxFee: 0.0015,
  ibkrPct: 0.0005,
  ibkrMinEur: 1.25,
  beTobLow: 0.0012,
  beTobHigh: 0.0132,
  beTobNonEea: 0.0035,
  beCgtRate: 0.1,
  beCgtExemptEur: 10_000,
  beDividendTax: 0.3,
  beReyndersRate: 0.3,
} as const;

/** Cheaper or equivalent lines per block (TER in %, as the sources gave them on the checked date). */
export interface Equivalent { block: "equity" | "bonds" | "gold" | "cash"; symbol: string; isin: string; name: string; terPct: number; domicile: "IE" | "LU" | "DE"; accumulating: boolean; source: string }
export const EQUIVALENTS: Equivalent[] = [
  { block: "equity", symbol: "VWCE.DE", isin: "IE00BK5BQT80", name: "Vanguard FTSE All-World UCITS ETF (USD) Accumulating", terPct: 0.14, domicile: "IE", accumulating: true, source: "https://www.nl.vanguard/professional/insights/were-lowering-fees-on-one-of-our-most-popular-etfs" },
  { block: "equity", symbol: "FWRA.DE", isin: "IE000716YHJ7", name: "Invesco FTSE All-World UCITS ETF Acc", terPct: 0.15, domicile: "IE", accumulating: true, source: "https://quantroutine.com/learn/vwce-vs-fwra/" },
  { block: "bonds", symbol: "XGLE.DE", isin: "LU0290355717", name: "Xtrackers II Eurozone Government Bond UCITS ETF 1C", terPct: 0.15, domicile: "LU", accumulating: true, source: "aanname van de backtest (justETF en TradingView geven 0,07%); nakijken op het factsheet" },
  { block: "bonds", symbol: "VGEA.DE", isin: "IE00BH04GL39", name: "Vanguard EUR Eurozone Government Bond UCITS ETF Accumulating", terPct: 0.07, domicile: "IE", accumulating: true, source: "https://www.justetf.com/en-at/etf-profile.html?isin=IE00BH04GL39" },
  { block: "gold", symbol: "4GLD.DE", isin: "DE000A0S9GB0", name: "Xetra-Gold", terPct: 0, domicile: "DE", accumulating: true, source: "https://www.justetf.com/en/asset-comparisons/etf-comparisons/IE00B4ND3602-ishares-physical-gold-vs-DE000A0S9GB0-xetra-gold" },
  { block: "gold", symbol: "SGLD.DE", isin: "IE00B579F325", name: "Invesco Physical Gold ETC", terPct: 0.12, domicile: "IE", accumulating: true, source: "https://www.justetf.com/uk/asset-comparisons/etf-comparisons/DE000A0S9GB0-xetra-gold-vs-IE00B579F325-invesco-physical-gold" },
];

/** The cheapest line per block among accumulating ones (equity must be Irish: the 15% US withholding at fund level). */
export function cheapestEquivalent(block: Equivalent["block"], list: Equivalent[] = EQUIVALENTS): Equivalent | null {
  const ok = list.filter((e) => e.block === block && e.accumulating && (block !== "equity" || e.domicile === "IE"));
  return ok.sort((x, y) => x.terPct - y.terPct || x.symbol.localeCompare(y.symbol))[0] ?? null;
}

/** The yearly TER difference between what the robo holds and the cheapest equivalent, per block, in euro. */
export function terSavings(ctx: Pick<LeverCtx, "blockEur">, list: Equivalent[] = EQUIVALENTS): { block: Equivalent["block"]; held: string; best: string; eur: number }[] {
  const out: { block: Equivalent["block"]; held: string; best: string; eur: number }[] = [];
  for (const block of ["equity", "bonds", "gold", "cash"] as const) {
    const held = list.find((e) => e.symbol === UNIVERSE[block].symbol);
    const best = cheapestEquivalent(block, list);
    if (!held || !best || best.symbol === held.symbol) continue;
    const eur = (ctx.blockEur[block] * Math.max(0, held.terPct - best.terPct)) / 100;
    out.push({ block, held: held.symbol, best: best.symbol, eur: round2(eur) });
  }
  return out;
}

/** The universe rule the robo keeps: equity is an Irish, accumulating UCITS line (ISIN starts with IE); all in euro on Xetra. */
export function universeIssues(u = UNIVERSE): string[] {
  const issues: string[] = [];
  if (!u.equity.isin.startsWith("IE")) issues.push(`aandelen-ETF ${u.equity.symbol} is niet Iers (${u.equity.isin}): 30% in plaats van 15% Amerikaanse bronbelasting op dividend in het fonds`);
  if (!/accumulat|\bacc\b|\b1c\b/i.test(u.equity.name)) issues.push(`aandelen-ETF ${u.equity.symbol} keert uit in plaats van te herbeleggen`);
  for (const b of ["equity", "bonds", "gold", "cash"] as const) if (!u[b].symbol.endsWith(".DE")) issues.push(`${u[b].symbol} is geen euro-notering op Xetra (wisselkosten)`);
  return issues;
}

// ---------- effect formulas ----------

const round2 = (x: number) => Math.round(x * 100) / 100;
const e = (x: number) => `€${Math.round(x).toLocaleString("nl-NL")}`;
const p = (x: number, d = 1) => `${(x * 100).toFixed(d).replace(".", ",").replace(/,0+$/, "")}%`;

export type EffectKey =
  | "goldVat" | "irishWht" | "accumulating" | "czTimeTest" | "czSmallSales" | "dip" | "lowestTer" | "fx" | "cashFlowRebalance" | "broker"
  | "beTob" | "beCgtExempt" | "beReynders" | "czGoldTimeTest" | "czMoneyMarket" | "none";

/** One formula per lever: euro per year for the given residence, and the formula in words. */
export function leverEffect(key: EffectKey, ctx: LeverCtx, res: Residence): { eur: number; formula: string } {
  const a = ctx.a;
  const f = (eur: number, formula: string) => ({ eur: round2(Math.max(0, eur)), formula });
  const czk = ctx.czkPerEur;
  switch (key) {
    case "goldVat":
      return f(ctx.metalBuyPerYearEur * FACTS.silverVat, `fysiek metaal per jaar ${e(ctx.metalBuyPerYearEur)} × ${p(FACTS.silverVat)} btw die je bij zilver wel betaalt`);
    case "irishWht":
      return f(ctx.blockEur.equity * a.usShareOfEquity * a.usDividendYield * (FACTS.usWhtDefault - FACTS.usWhtIrishFund),
        `aandelen ${e(ctx.blockEur.equity)} × ${p(a.usShareOfEquity)} VS × ${p(a.usDividendYield)} dividend × (${p(FACTS.usWhtDefault)} − ${p(FACTS.usWhtIrishFund)}) bronbelasting`);
    case "accumulating": {
      const rate = res === "cz" ? FACTS.czTaxRate : FACTS.beDividendTax;
      return f(ctx.blockEur.equity * a.equityDividendYield * rate, `aandelen ${e(ctx.blockEur.equity)} × ${p(a.equityDividendYield)} dividend × ${p(rate)} belasting die een uitkerende ETF elk jaar zou kosten`);
    }
    case "czTimeTest":
      return res !== "cz" ? f(0, "alleen Tsjechisch inwoner") : f(ctx.portfolioEur * a.expectedReturn * FACTS.czTaxRate, `${e(ctx.portfolioEur)} × ${p(a.expectedReturn)} verwachte winst × ${p(FACTS.czTaxRate)}: winst op lots ouder dan 3 jaar is vrij`);
    case "czSmallSales": {
      if (res !== "cz") return f(0, "alleen Tsjechisch inwoner");
      const room = FACTS.czSmallSaleExemptCzk / czk;
      const sold = Math.min(ctx.sellEurPerYear, room);
      return f(sold * a.gainShareOfSales * FACTS.czTaxRate, `min(verkopen ${e(ctx.sellEurPerYear)}, CZK 100.000 = ${e(room)}) × ${p(a.gainShareOfSales)} winst × ${p(FACTS.czTaxRate)}`);
    }
    case "dip":
      return res !== "cz" ? f(0, "alleen Tsjechisch inwoner") : f((Math.min(ctx.dipContribCzk, FACTS.dipCapCzk) * FACTS.czTaxRate) / czk, `min(inleg CZK ${ctx.dipContribCzk.toLocaleString("nl-NL")}, 48.000) × ${p(FACTS.czTaxRate)} ÷ ${czk} CZK per euro`);
    case "lowestTer": {
      const s = terSavings(ctx);
      return f(s.reduce((x, y) => x + y.eur, 0), s.length ? s.map((x) => `${x.held} → ${x.best}: ${e(x.eur)}`).join("; ") : "de robo houdt al de goedkoopste lijn per blok");
    }
    case "fx":
      return f(ctx.fxEurPerYear * FACTS.t212FxFee, `omgezet per jaar ${e(ctx.fxEurPerYear)} × ${p(FACTS.t212FxFee, 2)} wisselkost bij een CZK-rekening`);
    case "cashFlowRebalance": {
      const avoided = (ctx.blockEur.equity + ctx.blockEur.bonds + ctx.blockEur.gold) * a.driftSharePerYear;
      const tax = res === "cz" ? FACTS.czTaxRate : FACTS.beCgtRate;
      const cost = UNIVERSE.equity.tradeCostPct / 100;
      return f(avoided * (cost + a.gainShareOfSales * tax), `niet verkochte drift ${e(avoided)} × (${p(cost)} handelskost + ${p(a.gainShareOfSales)} winst × ${p(tax)} belasting)`);
    }
    case "broker": {
      const avg = ctx.ordersPerYear > 0 ? (ctx.buyEurPerYear + ctx.sellEurPerYear) / ctx.ordersPerYear : 0;
      const per = Math.max(FACTS.ibkrMinEur, avg * FACTS.ibkrPct);
      return f(ctx.ordersPerYear * per, `${ctx.ordersPerYear} orders × max(€${FACTS.ibkrMinEur}, ${p(FACTS.ibkrPct, 2)} van ${e(avg)}) commissie bij IBKR, €0 bij Trading 212`);
    }
    case "beTob":
      return res !== "be" ? f(0, "alleen Belgisch inwoner") : f((ctx.buyEurPerYear + ctx.sellEurPerYear) * (FACTS.beTobHigh - FACTS.beTobLow), `(koop + verkoop ${e(ctx.buyEurPerYear + ctx.sellEurPerYear)}) × (${p(FACTS.beTobHigh, 2)} − ${p(FACTS.beTobLow, 2)}) TOB`);
    case "beCgtExempt":
      return res !== "be" ? f(0, "alleen Belgisch inwoner") : f(Math.min(ctx.portfolioEur * a.expectedReturn, FACTS.beCgtExemptEur) * FACTS.beCgtRate, `min(${e(ctx.portfolioEur)} × ${p(a.expectedReturn)} winst, €10.000 vrijstelling) × ${p(FACTS.beCgtRate)}`);
    case "beReynders":
      return res !== "be" ? f(0, "alleen Belgisch inwoner") : f((ctx.blockEur.bonds * a.bondYield + ctx.blockEur.cash * a.cashYield) * FACTS.beReyndersRate, `(obligaties ${e(ctx.blockEur.bonds)} × ${p(a.bondYield)} + geldmarkt ${e(ctx.blockEur.cash)} × ${p(a.cashYield)}) × ${p(FACTS.beReyndersRate)} Reynderstaks`);
    case "czGoldTimeTest":
      return res !== "cz" ? f(0, "alleen Tsjechisch inwoner") : f(ctx.physicalEur * a.expectedReturn * FACTS.czTaxRate, `fysiek metaal ${e(ctx.physicalEur)} × ${p(a.expectedReturn)} × ${p(FACTS.czTaxRate)}`);
    case "czMoneyMarket":
      return res !== "cz" ? f(0, "alleen Tsjechisch inwoner") : f(ctx.savingsBufferEur * a.cashYield * FACTS.czTaxRate, `spaarbuffer ${e(ctx.savingsBufferEur)} × ${p(a.cashYield)} rente × ${p(FACTS.czTaxRate)} belasting op spaarrente`);
    default:
      return f(0, "geen bedrag: een plicht of een voorwaarde, geen winst");
  }
}

// ---------- the levers ----------

export interface Lever {
  id: string;
  title: string;
  what: string;
  forWhom: ForWhom;
  condition: string;
  sources: LeverSource[];
  status: LeverStatus;
  /** Does the robo do this by itself (in code)? Then `how` says where. */
  auto: boolean;
  how?: string;
  effect: EffectKey;
  /** Tax point: always "laten nakijken door een adviseur" on the dashboard. */
  tax: boolean;
  note?: string;
  /** Set by the weekly research: a possible change seen in two independent sources, to be checked. */
  change?: { at: string; claim: string; urls: string[] } | null;
  origin?: "seed" | "onderzoek";
}

const C = "2026-12-22";
const src = (url: string, title: string, checked = C): LeverSource => ({ url, title, checked });

export const LEVER_SEED: Lever[] = [
  {
    id: "goud-btw", title: "Fysiek goud is btw-vrij, zilver niet", tax: true, origin: "seed",
    what: "Beleggingsgoud (baren ≥ 995‰, erkende munten) is in de hele EU vrijgesteld van btw; zilver valt daar niet onder en kost in Tsjechië en België 21% btw bovenop. Wie fysiek metaal wil, koopt dus goud, geen zilver.",
    forWhom: "beide", condition: "Baren of munten die aan de EU-definitie van beleggingsgoud voldoen (richtlijn 2006/112, art. 344), gekocht bij een handelaar in de EU.",
    sources: [src("https://www.legislation.gov.uk/eudr/2006/112/article/346/data.html", "Btw-richtlijn 2006/112, art. 346 (vrijstelling beleggingsgoud)"), src("https://ceskamincovna.cz/en/vat-law-amendment-1582", "Česká mincovna: §92 ZDPH, bijzondere regeling beleggingsgoud"), src("https://portal.pohoda.cz/dane-ucetnictvi-mzdy/dph/zvlastni-rezim-pro-investicni-zlato", "Pohoda: zvláštní režim pro investiční zlato")],
    status: "toegepast", auto: true, how: "Zilver zit niet in de Basis (goudaandeel 0-15% is alleen goud); voor fysiek metaal geeft de robo alleen een bijkoop-hint in goud (coreTargetWithPhysical).", effect: "goldVat",
  },
  {
    id: "ierse-etf", title: "Ierse aandelen-ETF: 15% in plaats van 30% Amerikaanse bronbelasting", tax: false, origin: "seed",
    what: "Een Iers UCITS-fonds krijgt op Amerikaanse dividenden 15% bronbelasting (verdrag VS-Ierland); een Luxemburgs fonds meestal 30%. Dat verschil zit in het fonds en je kunt het nergens terugvragen.",
    forWhom: "beide", condition: "Aandelen-ETF met domicilie Ierland (ISIN begint met IE).",
    sources: [src("https://www.etfstream.com/en/education/regulation/ireland-vs-luxembourg-domiciling-etfs-in-europe", "ETF Stream: Ireland vs Luxembourg"), src("https://morningstar.co.uk/uk/news/171111/how-tax-can-impact-etf-returns.aspx", "Morningstar: how tax can impact ETF returns")],
    status: "toegepast", auto: true, how: "universeIssues() laat de test falen als de aandelen-ETF niet Iers en herbeleggend is (VWCE, IE00BK5BQT80).", effect: "irishWht",
  },
  {
    id: "herbeleggend", title: "Herbeleggende (accumulerende) ETF's: geen jaarlijkse dividendbelasting", tax: true, origin: "seed",
    what: "Een herbeleggende ETF keert geen dividend uit, dus er is elk jaar niets te belasten; in Tsjechië wordt de winst pas bij verkoop bekeken (en is ze vrij na 3 jaar), in België vermijdt het de 30% roerende voorheffing op uitkeringen.",
    forWhom: "beide", condition: "Herbeleggende aandelen-ETF; voor een Belgisch inwoner ook de TOB-tarieven nakijken (zie TOB).",
    sources: [src("https://arws.cz/en/news-at-arrows/czech-taxation-of-shares-and-etfs-in-2026", "Arrows: Czech taxation of shares and ETFs in 2026"), src("https://www.keytradebank.be/en/our-blog/what-to-tell-tax-man-about-money-and-investments", "Keytrade: 30% dividendbelasting, herbeleggende ETF's")],
    status: "toegepast", auto: true, how: "Alle vier de ETF's van de robo zijn herbeleggend (1C / Acc).", effect: "accumulating",
  },
  {
    id: "cz-3-jaar", title: "Tsjechië: winst vrij na 3 jaar bezit (per aankoop)", tax: true, origin: "seed",
    what: "Winst op effecten (ook ETF's) is vrij van inkomstenbelasting als je elke aankoop minstens 3 jaar hield (časový test, §4 lid 1 u ZDP). Sinds 2026 geldt er voor effecten geen plafond van CZK 40 miljoen meer.",
    forWhom: "cz", condition: "Tsjechisch fiscaal inwoner, privébezit (geen bedrijfsvermogen). Vrijgestelde inkomsten boven CZK 5 miljoen per jaar moet je melden.",
    sources: [src("https://arws.cz/en/news-at-arrows/czech-full-tax-2026-exemption-on-share-sales-after-czk-40m-cap-ends", "Arrows: volledige vrijstelling na einde CZK 40m-plafond (2026)"), src("https://taxsummaries.pwc.com/czech-republic/individual/income-determination", "PwC Tax Summaries: Czech Republic, income determination")],
    status: "toegepast", auto: true, how: "Elke aankoop is een lot met datum; een verkoop neemt eerst lots ouder dan 3 jaar (pickLots); de Basis verkoopt hoogstens één keer per jaar (januari) en alleen buiten een brede band.", effect: "czTimeTest",
  },
  {
    id: "cz-100k", title: "Tsjechië: tot CZK 100.000 verkoopopbrengst per jaar is vrij", tax: true, origin: "seed",
    what: "Als je totale BRUTO verkoopopbrengst van effecten in een kalenderjaar niet boven CZK 100.000 gaat, is die vrij, ook binnen 3 jaar. Verkopen van jonge lots spreiden over kalenderjaren houdt ze onder die grens.",
    forWhom: "cz", condition: "Tsjechisch fiscaal inwoner; het gaat om de opbrengst (niet de winst) van ALLE effectenverkopen dat jaar samen, ook buiten de robo.",
    sources: [src("https://arws.cz/en/news-at-arrows/czech-taxation-of-shares-and-etfs-in-2026", "Arrows: Czech taxation of shares and ETFs in 2026"), src("https://taxsummaries.pwc.com/czech-republic/individual/income-determination", "PwC Tax Summaries: Czech Republic")],
    status: "toegepast", auto: true, how: "De robo telt per kalenderjaar de opbrengst van zijn verkopen (belastingboekje in de staat) en zet bij elke verkoop in de reden hoeveel vrij is (ouder dan 3 jaar, of binnen CZK 100.000) en hoeveel misschien belast.", effect: "czSmallSales",
  },
  {
    id: "cz-dip", title: "Tsjechië: DIP-rekening, tot CZK 48.000 per jaar aftrekbaar", tax: true, origin: "seed",
    what: "Inleg op een dlouhodobý investiční produkt (DIP) mag tot CZK 48.000 per jaar van je belastbaar inkomen af (samen met pensioensparen); bij 15% is dat tot CZK 7.200 belasting minder per jaar. Een werkgever mag er apart tot CZK 50.000 op storten.",
    forWhom: "cz", condition: "Tsjechisch belastbaar inkomen (werknemer of OSVČ); het geld blijft minstens 10 jaar (120 maanden) staan EN tot je 60 bent, anders moet je de aftrek terugbetalen. Alleen bij een aanbieder op de lijst van de ČNB (o.a. Patria, Portu, Fio, Raiffeisenbank; Trading 212 hoort daar niet bij).",
    sources: [src("https://www.mfcr.cz/assets/attachments/2024-01-31_DIP.pdf", "Ministerie van Financiën CZ: DIP (jan 2024)"), src("https://www.seznamzpravy.cz/clanek/ekonomika-finance-osobni-nejlepsi-dip-investice-poplatky-297845", "Seznam Zprávy: beste DIP, kosten per aanbieder"), src("https://www.businessinfo.cz/clanky/dlouhodoby-investicni-produkt-osvc-mohou-investovat-na-stari-a-kazdy-rok-usetrit-na-danich/", "BusinessInfo.cz: DIP voor OSVČ")],
    status: "laten nakijken", auto: false, effect: "dip",
    note: "Groot effect per euro, maar het geld zit vast tot je 60 bent: alleen voor een deel dat echt voor later is. De robo kan geen DIP openen; dat is een stap voor Jarne na het advies.",
  },
  {
    id: "laagste-ter", title: "Laagste kosten per blok (TER)", tax: false, origin: "seed",
    what: "Per blok de goedkoopste gelijkwaardige herbeleggende ETF. VWCE kost sinds de verlaging 0,14% (de backtest rekende nog 0,22%: voorzichtig). Voor euro-staatsobligaties kost VGEA (Vanguard, Iers) 0,07% tegen 0,15% voor XGLE in de backtest (justETF geeft ook voor XGLE 0,07%: nakijken op het factsheet).",
    forWhom: "beide", condition: "Wisselen kost een verkoop (handelskost en mogelijk belasting): alleen voor NIEUW geld, of bij de start met echt geld.",
    sources: [src("https://www.nl.vanguard/professional/insights/were-lowering-fees-on-one-of-our-most-popular-etfs", "Vanguard: lagere kosten FTSE All-World (0,19% → 0,14%)"), src("https://quantroutine.com/learn/vwce-vs-fwra/", "VWCE vs FWRA"), src("https://www.justetf.com/en-at/etf-profile.html?isin=IE00BH04GL39", "justETF: Vanguard EUR Eurozone Government Bond (VGEA), 0,07%")],
    status: "voorstel", auto: false, effect: "lowestTer",
    note: "De papieren robo houdt XGLE zodat zijn journaal en de backtest gelijk blijven; voor het echte portefeuilleplan (16 feb) staat VGEA als voorstel. TER's op het factsheet van de uitgever nakijken.",
  },
  {
    id: "wisselkosten", title: "Beleggen in euro: geen wisselkosten", tax: false, origin: "seed",
    what: "De robo koopt alleen euro-noteringen op Xetra. Een Trading 212-rekening in euro betaalt dan geen wisselkost; een rekening in CZK betaalt ~0,15% bij elke omzetting. Zet CZK één keer goedkoop om (bank of Wise) en stort in euro.",
    forWhom: "beide", condition: "Rekening bij de broker in EUR; stortingen in EUR.",
    sources: [src("https://quantroutine.com/studies/true-cost-currency-conversion-eu/", "The true cost of currency conversion for EU investors"), src("https://financialexpertclass.com/?p=7278", "Broker currency-conversion costs compared (2026)")],
    status: "voorstel", auto: true, how: "Alle orders gaan in euro-noteringen (.DE); universeIssues() faalt als dat ooit verandert. De rekeningvaluta kiest Jarne zelf.", effect: "fx",
  },
  {
    id: "nieuw-geld", title: "Herbalanceren met nieuw geld in plaats van verkopen", tax: true, origin: "seed",
    what: "Een storting koopt eerst wat onder zijn doel zit; zo hoeft de robo bijna nooit te verkopen: geen handelskost en geen belastbare winst.",
    forWhom: "beide", condition: "Regelmatig storten; werkt beter naarmate de stortingen groter zijn dan de drift.",
    sources: [src("https://www.bogleheads.org/wiki/Rebalancing", "Bogleheads: rebalancing"), src("https://investor.vanguard.com/investor-resources-education/portfolio-management/rebalancing-your-portfolio", "Vanguard: rebalancing your portfolio")],
    status: "toegepast", auto: true, how: "cashFlowTrades() in src/lib/robo.ts; de Basis verkoopt alleen buiten een band van 10 procentpunt.", effect: "cashFlowRebalance",
  },
  {
    id: "broker", title: "Trading 212: €0 commissie op ETF's (IBKR ~0,05%, min. €1,25)", tax: false, origin: "seed",
    what: "Bij Trading 212 kosten ETF-orders in euro geen commissie; bij Interactive Brokers (tiered) ongeveer 0,05% met een minimum per order. Voor kleine maandelijkse orders scheelt dat het meest.",
    forWhom: "beide", condition: "Trading 212 Invest-rekening; nakijken of een grens voor grote volumes geldt.",
    sources: [src("https://quantroutine.com/studies/cost-to-invest-10k-europe/", "How much does it cost to invest €10k in Europe?"), src("https://financialexpertclass.com/?p=13370", "Interactive Brokers vs Trading 212 for ETF investors")],
    status: "toegepast", auto: true, how: "De robo is gebouwd op de Trading 212-API (nu de demo); orders onder €25 worden niet geplaatst.", effect: "broker",
  },
  {
    id: "cz-goud-3-jaar", title: "Tsjechië: winst op fysiek beleggingsgoud vrij na 3 jaar", tax: true, origin: "seed",
    what: "Volgens een Tsjechische bron is de verkoop van beleggingsgoud door een particulier vrij van inkomstenbelasting na 3 jaar bezit (§4 lid 1 w ZDP); eerder belast als overige inkomsten (§10).",
    forWhom: "cz", condition: "Tsjechisch fiscaal inwoner; aankoopbewijs met datum bewaren.",
    sources: [src("https://rulecalc.com/cs/dan/investicni-zlato-dan", "Rulecalc: investiční zlato daň")],
    status: "laten nakijken", auto: false, effect: "czGoldTimeTest",
    note: "Maar één bron gevonden: precies daarom 'laten nakijken'. De onderzoekslus zoekt een tweede.",
  },
  {
    id: "cz-geldmarkt", title: "Tsjechië: buffer in een geldmarkt-ETF in plaats van op de spaarrekening", tax: true, origin: "seed",
    what: "Spaarrente wordt in Tsjechië meteen met 15% belast; de winst van een herbeleggende geldmarkt-ETF (zoals XEON) valt onder de effectenregels (vrij na 3 jaar of binnen CZK 100.000 per jaar).",
    forWhom: "cz", condition: "Tsjechisch fiscaal inwoner; alleen voor geld dat niet morgen nodig is (verkopen duurt 1-2 dagen en de koers schommelt licht).",
    sources: [src("https://arws.cz/en/news-at-arrows/taxation-of-investment-income-2026", "Arrows: taxation of investment income 2026"), src("https://money.cz/novinky-a-tipy/dane/jak-na-daneni-investic-v-roce-2023-co-s-dividendami-a-prodanymi-akciemi/", "Money.cz: danění investic 2026")],
    status: "laten nakijken", auto: false, effect: "czMoneyMarket",
  },
  {
    id: "be-tob", title: "België: beurstaks (TOB) 0,12% / 0,35% / 1,32% per order", tax: true, origin: "seed",
    what: "Als Belgisch inwoner betaal je TOB op elke aankoop en verkoop: 0,12% voor een uitkerende of niet in België geregistreerde EER-ETF, 1,32% voor een herbeleggende ETF die in België geregistreerd is, 0,35% buiten de EER.",
    forWhom: "be", condition: "Belgisch fiscaal inwoner; registratie per fonds nakijken op de FSMA-lijst (één geregistreerde klasse telt voor het hele compartiment).",
    sources: [src("https://www.test-aankoop.be/invest/beleggen/fiscaliteit-and-rechten/dossiers/beurstaks-tob/beurstaks-etf-tob-belgie", "Test-Aankoop: beurstaks op ETF's"), src("https://curvo.eu/nl/artikel/hoe-je-de-beurstaks-van-een-etf-berekent", "Curvo: hoe je de beurstaks van een ETF berekent")],
    status: "laten nakijken", auto: false, effect: "beTob",
  },
  {
    id: "be-meerwaarde", title: "België: 10% meerwaardebelasting sinds 2026, eerste €10.000 per jaar vrij", tax: true, origin: "seed",
    what: "Sinds 1 januari 2026 is gerealiseerde winst op financiële activa belast aan 10%, met een jaarlijkse (geïndexeerde) vrijstelling van €10.000 per persoon. Winst die je elk jaar binnen die vrijstelling realiseert, is vrij.",
    forWhom: "be", condition: "Belgisch fiscaal inwoner. Wet aangenomen op 3 april 2026 (BS 21 april 2026). Het overdragen van niet-gebruikte vrijstelling verschilt per bron: nakijken.",
    sources: [src("https://kpmg.com/be/en/insights/my-tax-compass/corporate-tax-insights/belgian-capital-gains-tax-approved-by-parliament.html", "KPMG: Belgian capital gains tax approved by parliament"), src("https://www.bnpparibasfortis.be/en/public/article/capital-gains-tax-on-securities-ten-key-questions", "BNP Paribas Fortis: 10 key questions")],
    status: "laten nakijken", auto: false, effect: "beCgtExempt",
  },
  {
    id: "be-reynders", title: "België: Reynderstaks 30% op obligatie- en geldmarktfondsen", tax: true, origin: "seed",
    what: "Bij verkoop van een obligatiefonds (of gemengd fonds met ≥ 10% obligaties) en van geldmarktfondsen betaalt een Belgisch inwoner 30% op het rentedeel van de winst. Losse staatsobligaties of een termijnrekening vallen daar niet onder.",
    forWhom: "be", condition: "Belgisch fiscaal inwoner; de belastbare basis is het TIS-bedrag van het fonds, anders winst × obligatiedeel.",
    sources: [src("https://curvo.eu/article/reynders-tax", "Curvo: Reynders tax"), src("https://www.test-aankoop.be/invest/fiscaliteit-en-wetgeving/belastingheffing/news/2019/02/obligatiefondsen-complex-distributie-kapitalisatie-meerwaarde-wet-reynders-beurstaks-uitkering", "Test-Aankoop: obligatiefondsen en de wet-Reynders")],
    status: "laten nakijken", auto: false, effect: "beReynders",
  },
  {
    id: "be-buitenlandse-rekening", title: "België: buitenlandse rekening melden (NBB en aangifte)", tax: true, origin: "seed",
    what: "Een Belgisch inwoner met een rekening bij een buitenlandse broker (Trading 212, IBKR) meldt die één keer bij het Centraal Aanspreekpunt van de Nationale Bank en vermeldt ze elk jaar in de aangifte.",
    forWhom: "be", condition: "Belgisch fiscaal inwoner met een buitenlandse rekening.",
    sources: [src("https://www.nbb.be/en/central-credit-registers/central-point-contact-accounts-and-financial-contracts-cpc/submission-0", "NBB: declaring foreign accounts (CPC)"), src("https://fin.belgium.be/en/private-individuals/international/foreign-income-accounts/accounts", "FOD Financiën: foreign bank accounts")],
    status: "laten nakijken", auto: false, effect: "none",
    note: "Geen winst, wel een boete vermijden.",
  },
];

// ---------- status per residence and totals ----------

/** The status shown for a residence: a lever for the other country is "niet van toepassing". Unknown = as stored. */
export function statusFor(l: Pick<Lever, "forWhom" | "status">, res: Residence | null): LeverStatus {
  if (res && l.forWhom !== "beide" && l.forWhom !== res) return "niet van toepassing";
  return l.status;
}

export interface LeverRow extends Lever { shownStatus: LeverStatus; effectCz: { eur: number; formula: string }; effectBe: { eur: number; formula: string } }

export function leverRows(levers: Lever[], ctx: LeverCtx, res: Residence | null): LeverRow[] {
  return levers.map((l) => ({ ...l, shownStatus: statusFor(l, res), effectCz: leverEffect(l.effect, ctx, "cz"), effectBe: leverEffect(l.effect, ctx, "be") }));
}

/** Totals per residence: what the robo already applies, and what is still open (proposal or to be checked). */
export function leverTotals(rows: LeverRow[]): Record<Residence, { applied: number; open: number }> {
  const out: Record<Residence, { applied: number; open: number }> = { cz: { applied: 0, open: 0 }, be: { applied: 0, open: 0 } };
  for (const r of rows) {
    for (const res of ["cz", "be"] as const) {
      const st = statusFor(r, res);
      if (st === "niet van toepassing") continue;
      const v = res === "cz" ? r.effectCz.eur : r.effectBe.eur;
      if (st === "toegepast") out[res].applied += v;
      else out[res].open += v;
    }
  }
  for (const res of ["cz", "be"] as const) { out[res].applied = round2(out[res].applied); out[res].open = round2(out[res].open); }
  return out;
}

/** The context from what the robo holds and did (the agent fills it from the database), with named fallbacks. */
export function leverCtx(o: {
  portfolioEur: number; blockEur?: Partial<LeverCtx["blockEur"]> | null; physicalEur?: number; sellEurPerYear?: number | null; buyEurPerYear?: number | null; ordersPerYear?: number | null;
  fxEurPerYear?: number | null; metalBuyPerYearEur?: number; savingsBufferEur?: number; dipContribCzk?: number; czkPerEur?: number | null; mix?: { equity: number; bonds: number; gold: number; cash: number };
}): LeverCtx {
  // Fallback: Gebalanceerd Basis (85%) + a Speelpot of half equity, a quarter gold, a quarter money market.
  const mix = o.mix ?? { equity: 0.6 * 0.85 + 0.15 * 0.5, bonds: 0.35 * 0.85, gold: 0.05 * 0.85 + 0.15 * 0.25, cash: 0.15 * 0.25 };
  const given = o.blockEur && Object.values(o.blockEur).some((x) => (x ?? 0) > 0);
  const b = given
    ? { equity: o.blockEur!.equity ?? 0, bonds: o.blockEur!.bonds ?? 0, gold: o.blockEur!.gold ?? 0, cash: o.blockEur!.cash ?? 0 }
    : { equity: o.portfolioEur * mix.equity, bonds: o.portfolioEur * mix.bonds, gold: o.portfolioEur * mix.gold, cash: o.portfolioEur * mix.cash };
  // Without a year of history: the Speelpot (15%) turns over about once a year and the Basis barely moves.
  const sell = o.sellEurPerYear ?? o.portfolioEur * 0.15;
  return {
    portfolioEur: o.portfolioEur,
    blockEur: b,
    physicalEur: o.physicalEur ?? 0,
    sellEurPerYear: sell,
    buyEurPerYear: o.buyEurPerYear ?? sell,
    ordersPerYear: o.ordersPerYear ?? 12,
    fxEurPerYear: o.fxEurPerYear ?? o.portfolioEur,
    metalBuyPerYearEur: o.metalBuyPerYearEur ?? 0,
    savingsBufferEur: o.savingsBufferEur ?? 0,
    dipContribCzk: o.dipContribCzk ?? FACTS.dipCapCzk,
    czkPerEur: o.czkPerEur && o.czkPerEur > 15 && o.czkPerEur < 40 ? o.czkPerEur : 25,
    a: ASSUMPTIONS,
  };
}

// ---------- the Czech sale ledger (applied by the robo on every sale) ----------

export interface TaxLedger { year: string; youngProceedsEur: number; oldProceedsEur: number }

/**
 * One sale's split for a Czech resident: proceeds from lots older than 3 years (exempt by the time test), proceeds from
 * younger lots that still fit in the CZK 100,000 of this calendar year (that test counts ALL proceeds of the year, old
 * lots too), and the rest (maybe taxable, laten nakijken). Returns the new ledger and a plain Dutch line for the reason.
 */
export function ledgerSale(ledger: TaxLedger | null | undefined, picks: { qty: number; exempt: boolean }[], price: number, now: Date, czkPerEur: number): { ledger: TaxLedger; oldEur: number; inRoomEur: number; taxableEur: number; line: string } {
  const year = String(now.getUTCFullYear());
  const l: TaxLedger = ledger && ledger.year === year ? { ...ledger } : { year, youngProceedsEur: 0, oldProceedsEur: 0 };
  const oldEur = round2(picks.filter((x) => x.exempt).reduce((s, x) => s + x.qty * price, 0));
  const youngEur = round2(picks.filter((x) => !x.exempt).reduce((s, x) => s + x.qty * price, 0));
  const limit = FACTS.czSmallSaleExemptCzk / czkPerEur;
  const before = l.youngProceedsEur + l.oldProceedsEur;
  // Under the limit only while the year's total proceeds stay under it; once over, the whole year's small-sale test fails.
  const totalAfter = before + oldEur + youngEur;
  const inRoomEur = totalAfter <= limit ? youngEur : 0;
  // Crossing the limit with this sale also loses the exemption of this year's earlier young sales.
  const crossed = before <= limit && totalAfter > limit ? l.youngProceedsEur : 0;
  const taxableEur = round2(youngEur - inRoomEur + crossed);
  l.youngProceedsEur = round2(l.youngProceedsEur + youngEur);
  l.oldProceedsEur = round2(l.oldProceedsEur + oldEur);
  const parts = [
    oldEur > 0 ? `€${Math.round(oldEur)} uit aankopen ouder dan 3 jaar (vrij)` : null,
    inRoomEur > 0 ? `€${Math.round(inRoomEur)} binnen de CZK 100.000 verkoopopbrengst van ${year} (vrij)` : null,
    taxableEur > 0 ? `€${Math.round(taxableEur)} uit aankopen jonger dan 3 jaar${crossed > 0 ? " (ook eerdere verkopen van dit jaar)" : ""}, want ${year} komt boven CZK 100.000 opbrengst (winst misschien belast, laten nakijken)` : null,
  ].filter(Boolean);
  return { ledger: l, oldEur, inRoomEur, taxableEur, line: parts.length ? `Belasting als Tsjechisch inwoner: ${parts.join(", ")}.` : "" };
}

/** How much of `lots` turns exempt (3 years) within the next `days`. */
export function soonExempt(lots: Pick<Lot, "qty" | "boughtAt">[], now: Date, days = 60): { qty: number; firstDay: string | null } {
  let qty = 0;
  let first: string | null = null;
  for (const l of lots) {
    const t = exemptFrom(l.boughtAt).getTime();
    if (t > now.getTime() && t <= now.getTime() + days * 86_400_000) {
      qty += l.qty;
      const d = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Prague" }).format(new Date(t));
      if (!first || d < first) first = d;
    }
  }
  return { qty, firstDay: first };
}

// ---------- the weekly research: two independent sources before any change ----------

export interface Finding { leverId: string | null; kind: "bevestigd" | "wijziging" | "nieuw" | "verlopen"; claim: string; url: string; title?: string; forWhom?: ForWhom }
export interface PendingFinding extends Finding { at: string }

/** "www.curvo.eu/x" and "curvo.eu/y" are one source; two pages of one site never count as two. */
export function siteOf(url: string): string {
  try {
    const host = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    const parts = host.split(".");
    // keep "co.uk"-style second-level domains together
    return parts.length > 2 && parts.at(-2)!.length <= 3 && parts.at(-1)!.length === 2 ? parts.slice(-3).join(".") : parts.slice(-2).join(".");
  } catch {
    return "";
  }
}

const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

/**
 * Applies the week's findings to the lever list. Only URLs the search really returned count. A change, an expiry or a new
 * lever needs two different sites (this week, or pending from earlier weeks, at most 90 days old); until then it waits
 * as pending. A confirmation with one real source refreshes a lever's checked date. Nothing here changes a money setting:
 * a change only marks the lever "laten nakijken" with the claim and its sources; a new lever starts as "laten nakijken"
 * with no automatic effect and no euro amount until a work block gives it a formula.
 */
export function applyFindings(levers: Lever[], findings: Finding[], found: Set<string>, pending: PendingFinding[], now: Date): { levers: Lever[]; pending: PendingFinding[]; changed: string[]; confirmed: string[]; added: string[] } {
  const day = now.toISOString().slice(0, 10);
  const fresh = pending.filter((x) => now.getTime() - new Date(x.at).getTime() <= 90 * 86_400_000);
  const real = findings.filter((f) => f.url && found.has(f.url) && f.claim?.trim() && siteOf(f.url));
  const out = levers.map((l) => ({ ...l, sources: [...l.sources] }));
  const changed: string[] = [], confirmed: string[] = [], added: string[] = [];
  const known = new Set(out.map((l) => l.id));
  for (const f of real) {
    if (f.kind !== "bevestigd" || !f.leverId) continue;
    const l = out.find((x) => x.id === f.leverId);
    if (!l) continue;
    const s = l.sources.find((x) => x.url === f.url);
    if (s) s.checked = day;
    else if (l.sources.length < 6) l.sources.push({ url: f.url, title: f.title?.slice(0, 120) || siteOf(f.url), checked: day });
    if (!confirmed.includes(l.id)) confirmed.push(l.id);
  }
  const all: PendingFinding[] = [...fresh, ...real.filter((f) => f.kind !== "bevestigd" && (f.leverId == null || known.has(f.leverId))).map((f) => ({ ...f, at: now.toISOString() }))];
  const groupKey = (f: Finding) => `${f.kind}|${f.leverId ?? `nieuw:${slug(f.title || f.claim)}`}`;
  const groups = new Map<string, PendingFinding[]>();
  for (const f of all) groups.set(groupKey(f), [...(groups.get(groupKey(f)) ?? []), f]);
  const keep: PendingFinding[] = [];
  for (const [, g] of groups) {
    const sites = new Set(g.map((x) => siteOf(x.url)).filter(Boolean));
    if (sites.size < 2) { keep.push(...g); continue; }
    const head = g[0];
    const urls = [...new Map(g.map((x) => [siteOf(x.url), x.url])).values()].slice(0, 4);
    if (!head.leverId) {
      const id = `nieuw-${slug(head.title || head.claim)}`.slice(0, 48);
      if (known.has(id)) continue;
      known.add(id);
      out.push({
        id, title: (head.title || head.claim).slice(0, 100), what: head.claim.slice(0, 600), forWhom: head.forWhom ?? "beide",
        condition: "Gevonden door het wekelijkse onderzoek (twee bronnen); voorwaarden nog na te kijken.", sources: urls.map((u) => ({ url: u, title: siteOf(u), checked: day })),
        status: "laten nakijken", auto: false, effect: "none", tax: true, origin: "onderzoek", change: null,
      });
      added.push(id);
    } else {
      const l = out.find((x) => x.id === head.leverId);
      if (!l) continue;
      l.change = { at: day, claim: `${head.kind === "verlopen" ? "Mogelijk verlopen: " : "Mogelijke wijziging: "}${head.claim}`.slice(0, 600), urls };
      l.status = "laten nakijken";
      changed.push(l.id);
    }
  }
  return { levers: out, pending: keep.slice(-60), changed, confirmed, added };
}

/** Merges the stored lever list with the seed: new seed levers are added; stored ones keep their research change and sources. */
export function mergeWithSeed(stored: Lever[] | null | undefined, seed: Lever[] = LEVER_SEED): Lever[] {
  if (!stored?.length) return seed.map((l) => ({ ...l, sources: [...l.sources] }));
  const byId = new Map(stored.map((l) => [l.id, l]));
  const out: Lever[] = seed.map((s) => {
    const l = byId.get(s.id);
    if (!l) return { ...s, sources: [...s.sources] };
    // what the code applies is a fact of the code: `auto`, `how`, `effect` and the base status come from the seed
    return { ...s, status: l.change ? "laten nakijken" : s.status, sources: mergeSources(s.sources, l.sources), change: l.change ?? null };
  });
  for (const l of stored) if (!seed.some((s) => s.id === l.id)) out.push(l);
  return out;
}
function mergeSources(a: LeverSource[], b: LeverSource[]): LeverSource[] {
  const m = new Map<string, LeverSource>();
  for (const s of [...a, ...b]) { const x = m.get(s.url); if (!x || s.checked > x.checked) m.set(s.url, s); }
  return [...m.values()];
}

/** Days since a lever's newest source check. */
export function staleDays(l: Pick<Lever, "sources">, now: Date): number {
  const last = l.sources.map((s) => s.checked).sort().at(-1);
  return last ? Math.floor((now.getTime() - new Date(`${last}T00:00:00Z`).getTime()) / 86_400_000) : 9999;
}

// ---------- the weekly report ----------

export interface PotWeek { label: string; startEur: number | null; endEur: number | null; changePct: number | null; why: string }
export interface WeeklyReport {
  week: string; from: string; to: string;
  residence: Residence | null;
  pots: PotWeek[];
  decisions: { day: string; pot: string; action: string; reason: string }[];
  applied: { id: string; title: string; eur: number }[];
  appliedTotal: Record<Residence, number>;
  openTotal: Record<Residence, number>;
  found: { id: string; title: string }[];
  changes: { id: string; title: string; claim: string }[];
  review: { id: string; title: string; forWhom: ForWhom }[];
  line: string;
}

const ACT: Record<string, string> = { none: "niets", start: "start", rebalance: "herbalanceerd", deposit: "storting belegd", hold: "geen order", halt: "stil", stop: "stop", transfer: "winst naar Basis", warn: "melding", resume: "weer aan" };

/** The plain Dutch weekly report (no model: numbers and reasons come from the robo's own journal and the lever list). */
export function buildWeeklyReport(o: {
  week: string; from: string; to: string;
  series: { day: string; basis: number | null; speelpot: number | null }[];
  decisions: { day: string; sleeve: string; action: string; reason: string }[];
  rows: LeverRow[]; residence: Residence | null; added: string[]; changed: string[];
}): WeeklyReport {
  const inWeek = o.series.filter((s) => s.day >= o.from && s.day <= o.to);
  const before = o.series.filter((s) => s.day < o.from).at(-1) ?? inWeek[0] ?? null;
  const end = inWeek.at(-1) ?? null;
  const acts = o.decisions.filter((d) => d.day >= o.from && d.day <= o.to).sort((a, b) => a.day.localeCompare(b.day));
  const pot = (key: "basis" | "speelpot", label: string): PotWeek => {
    const s = before?.[key] ?? null, e2 = end?.[key] ?? null;
    const ch = s && e2 != null ? e2 / s - 1 : null;
    const mine = acts.filter((d) => d.sleeve === key || d.sleeve === "beide");
    const did = mine.filter((d) => !["none", "hold"].includes(d.action));
    const why = did.length
      ? did.map((d) => `${d.day}: ${ACT[d.action] ?? d.action} — ${d.reason.slice(0, 220)}`).join(" ")
      : mine.length ? `Niets gedaan: ${mine.at(-1)!.reason.slice(0, 220)}` : "Geen ronde deze week.";
    return { label, startEur: s, endEur: e2, changePct: ch == null ? null : Math.round(ch * 10000) / 10000, why };
  };
  const pots = [pot("basis", "Basis"), pot("speelpot", "Speelpot")];
  const res = o.residence ?? "cz";
  const applied = o.rows.filter((r) => statusFor(r, o.residence) === "toegepast").map((r) => ({ id: r.id, title: r.title, eur: res === "cz" ? r.effectCz.eur : r.effectBe.eur })).filter((x) => x.eur > 0);
  const totals = leverTotals(o.rows);
  const review = o.rows.filter((r) => statusFor(r, o.residence) === "laten nakijken").map((r) => ({ id: r.id, title: r.title, forWhom: r.forWhom }));
  const found = o.rows.filter((r) => o.added.includes(r.id)).map((r) => ({ id: r.id, title: r.title }));
  const changes = o.rows.filter((r) => o.changed.includes(r.id) && r.change).map((r) => ({ id: r.id, title: r.title, claim: r.change!.claim }));
  const fmt = (x: number | null) => (x == null ? "–" : `${x >= 0 ? "+" : "−"}${Math.abs(x * 100).toFixed(1).replace(".", ",")}%`);
  const line = `Rustige belegger, week ${o.week}: Basis ${fmt(pots[0].changePct)}, Speelpot ${fmt(pots[1].changePct)}; slimme punten toegepast ≈ €${Math.round(totals[res].applied)}/jaar${o.residence ? "" : " (als CZ-inwoner)"}${found.length ? `, ${found.length} nieuw` : ""}${changes.length ? `, ${changes.length} mogelijk gewijzigd` : ""}; ${review.length} punt(en) laten nakijken. Zie Beleggen → Slimme punten.`;
  return {
    week: o.week, from: o.from, to: o.to, residence: o.residence, pots,
    decisions: acts.filter((d) => !["none", "hold"].includes(d.action)).map((d) => ({ day: d.day, pot: d.sleeve, action: ACT[d.action] ?? d.action, reason: d.reason })),
    applied, appliedTotal: { cz: totals.cz.applied, be: totals.be.applied }, openTotal: { cz: totals.cz.open, be: totals.be.open },
    found, changes, review, line,
  };
}

/** The research questions: one per week, rotating (the loop's evidence bank), plus "anything new". */
export const LEVER_LENSES = [
  "Czech Republic 2027 changes to personal income tax on securities: time test (3 years), CZK 100,000 exemption, ETF taxation",
  "Czech DIP (dlouhodobý investiční produkt) 2027: deduction cap, conditions, providers offering ETFs",
  "EU and Czech VAT on investment gold and silver 2027: any change to the investment gold exemption or the silver VAT rate",
  "Belgium 2027: capital gains tax on financial assets (10%, €10,000 exemption, carry-forward), TOB rates for ETFs, Reynders tax changes",
  "Cheapest UCITS ETFs for world equity, euro government bonds and physical gold: TER changes and new launches (Irish domicile, accumulating)",
  "Trading 212 and Interactive Brokers fee changes for EU investors (FX fee, commissions, interest on cash)",
  "New legal tax or cost levers for a private ETF investor resident in the Czech Republic or Belgium (official or big-four sources)",
];
