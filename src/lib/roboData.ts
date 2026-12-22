// Robo-investor history (Jarne, 22 Dec: "zorg dat hij echt wel geoptimaliseerd wordt"): turns free, public-domain
// monthly series into the monthly euro returns the backtest runs on. Pure: the build script
// (src/scripts/roboBuildHistory.ts) reads the CSVs and writes src/data/roboHistory.json; every proxy is described in
// SOURCES and in docs/robo-belegger-backtest-dec-2026.md.
//
// All four inputs are monthly AVERAGES (Shiller averages daily closes, the World Bank and the Fed publish monthly
// averages). Returns between averages are smoother than month-end returns (lower volatility, shallower drawdowns, some
// autocorrelation). The backtest therefore lags every signal one extra month (roboBacktest.ts SIGNAL_LAG), so a rule
// never sees part of the return it trades on.

export interface HistoryRow {
  /** YYYY-MM */
  month: string;
  /** World-equity proxy: S&P 500 total return, in euro (unhedged), as a level (index). */
  equity: number;
  /** Bond proxy: synthetic 10-year government bond, total return in local currency (as if currency-hedged), level. */
  bonds: number;
  /** The same bond in euro without the currency hedge (sensitivity only). */
  bondsUnhedged: number;
  /** Physical gold in euro, level. */
  gold: number;
  /** Silver in euro per troy ounce (World Bank Pink Sheet, monthly average); for the precious-metals study only. */
  silver: number;
  /** Money market (XEON proxy): 1-month Euribor minus 0.10 pp, level; null before Euribor exists (1999). */
  cash: number | null;
  /** Annual rates in percent, for the record. */
  euribor1m: number | null;
  yield10y: number;
  /** Euro per US dollar. */
  eurPerUsd: number;
  /** Euro-area consumer prices as a level (World Bank yearly inflation, spread evenly over the months). */
  cpi: number;
}

export const SOURCES = [
  { series: "Aandelen (wereld-proxy)", what: "S&P 500 maandgemiddelde koers + dividend (Robert Shiller, shillerdata.com), via datahub core/s-and-p-500 (ODC-PDDL)", proxyFor: "VWCE / IWDA+EIMI", caveat: "alleen VS-aandelen (~65-70% van de wereldindex nu, minder in de jaren 2000); de dividenden van okt-nov 2026 ontbreken en zijn met de laatste bekende doorgetrokken" },
  { series: "Obligaties", what: "Synthetische 10-jaarsobligatie uit de VS-10-jaarsrente (Fed H.15 via Shiller, ODC-PDDL), totaal rendement in lokale munt", proxyFor: "euro-staatsobligaties (Core € Govt Bond, looptijd ~7-8 jaar)", caveat: "VS-rente in plaats van de euro-rente: in deze omgeving was geen gratis euro-reeks van 10-jaarsrentes bereikbaar (FRED, ECB en Bundesbank geblokkeerd). Lokale munt = alsof valuta-afgedekt, zonder het renteverschil van de afdekking (dat was meestal -1 tot -2 pp per jaar voor een euro-belegger); de 60/40 met 40% obligaties profiteert daar meer van dan de robo met 30%, dus de vergelijking is eerder streng voor de robo" },
  { series: "Goud", what: "Goudprijs in dollar per ounce, maandgemiddelde (World Bank Pink Sheet via datahub core/gold-prices, ODC-PDDL), omgerekend naar euro", proxyFor: "fysiek goud-ETC in euro", caveat: "maandgemiddelde, geen slotkoers" },
  { series: "Zilver", what: "Zilverprijs in dollar per troy ounce, maandgemiddelde (World Bank Pink Sheet via datahub core/silver-prices, CC-BY 4.0), omgerekend naar euro", proxyFor: "fysiek zilver of een zilver-ETC in euro", caveat: "maandgemiddelde; fysiek zilver kost in de EU 21% btw bovenop de prijs, die zit hier niet in (zie de kosten in het rapport)" },
  { series: "Geldmarkt", what: "1-maands Euribor (EMMI via datahub core/euribor, ODC-PDDL) min 0,10 pp", proxyFor: "XEON (€STR-swap)", caveat: "€STR ligt iets onder Euribor; vóór 1999 bestaat er geen euro-geldmarkt in de data, dus de test start in februari 1999" },
  { series: "Inflatie", what: "Consumentenprijzen eurozone, jaarlijkse inflatie (World Bank via datahub core/inflation, CC-BY 4.0), gelijk verdeeld over de maanden", proxyFor: "HICP eurozone", caveat: "jaarcijfer per maand verdeeld; 2026 ontbreekt nog en gebruikt het cijfer van 2025" },
  { series: "Wisselkoers", what: "Euro per dollar, maandgemiddelde (Federal Reserve H.10 via datahub core/exchange-rates, PDDL); vóór 1999 D-mark / 1,95583", proxyFor: "ECB-referentiekoers", caveat: "maandgemiddelde" },
] as const;

/** Parses a simple CSV with a header row; quoted fields are not needed for these sources. */
export function parseCsv(text: string): Record<string, string>[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
  const head = lines.shift()?.split(",").map((s) => s.trim()) ?? [];
  return lines.map((l) => {
    const cells = l.split(",");
    return Object.fromEntries(head.map((k, i) => [k, (cells[i] ?? "").trim()]));
  });
}

export const monthOf = (date: string) => date.slice(0, 7);

/**
 * Monthly total-return factors from Shiller's monthly average price and annual dividend: (P_t + D_t/12) / P_{t-1}.
 * A missing dividend carries the last known dividend yield forward. Returns month -> factor (from the second month on).
 */
export function shillerTotalReturn(rows: { month: string; price: number; dividend: number | null }[]): Map<string, number> {
  const out = new Map<string, number>();
  let lastYield: number | null = null;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    let d = r.dividend;
    if (d != null && Number.isFinite(d) && d > 0) lastYield = d / r.price;
    else d = lastYield != null ? lastYield * r.price : 0;
    if (i === 0) continue;
    out.set(r.month, (r.price + d / 12) / rows[i - 1].price);
  }
  return out;
}

/** Price of a bond with annual coupon rate c (decimal, paid monthly) and n months left, at annual yield y (decimal). */
export function bondPrice(c: number, y: number, months: number): number {
  const m = y / 12;
  const coupon = c / 12;
  if (Math.abs(m) < 1e-12) return 1 + coupon * months;
  const disc = Math.pow(1 + m, -months);
  return coupon * ((1 - disc) / m) + disc;
}

/**
 * Total return of a constant-maturity bond over one month: buy a par bond at last month's yield (coupon = yield),
 * hold it a month (one coupon, one month shorter), sell it at this month's yield. Standard way to build a long bond
 * index from yields. Yields in percent.
 */
export function syntheticBondFactor(prevYieldPct: number, yieldPct: number, maturityMonths = 120): number {
  const c = prevYieldPct / 100;
  const price = bondPrice(c, yieldPct / 100, maturityMonths - 1);
  return price + c / 12;
}

/** Monthly factor of a money-market fund from an annual rate in percent (minus a spread in percentage points). */
export const cashFactor = (ratePct: number, spreadPp = 0.1) => 1 + (ratePct - spreadPp) / 100 / 12;
