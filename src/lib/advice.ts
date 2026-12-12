// Investing the learning way (Jarne, 12 Dec): every daily crypto and stock call becomes an advice in the journal
// (geleidelijk kopen / wachten / niet) with what was known that day, and is reviewed after 1 and 4 weeks against the
// benchmark (BTC for coins, a world ETF for stocks). Lessons come from the same walk-forward store, per domain.
// Never advice to act on blindly and never a purchase: Jarne decides and buys himself. Pure: no database, no network.

export type Advice = "kopen" | "wachten" | "niet";
export const ADVICE_LABEL: Record<Advice, string> = { kopen: "geleidelijk kopen", wachten: "wachten", niet: "niet kopen" };

const bucket = (x: number | null | undefined, hi: number, lo: number, names: [string, string, string]) =>
  x == null ? undefined : x >= hi ? names[0] : x <= lo ? names[2] : names[1];
const scoreBucket = (s: number) => (s >= 60 ? "hoog" : s >= 40 ? "midden" : "laag");
const compact = (f: Record<string, string | undefined>) => Object.fromEntries(Object.entries(f).filter(([, v]) => v != null)) as Record<string, string>;

export interface CoinIn { product: string; base: string; close: number; score: number | null; aboveMa200: boolean | null; r90: number | null; rsBtc30: number | null; fromHigh1y: number | null; vol30: number | null }

/** The day's call for one coin: buy gradually only when strong and above its 200-day trend; not when weak or below it. */
export function cryptoAdvice(c: CoinIn): Advice | null {
  if (c.score == null) return null;
  if (c.score >= 60 && c.aboveMa200) return "kopen";
  if (c.score < 40 || c.aboveMa200 === false) return "niet";
  return "wachten";
}

export function coinFeatures(c: CoinIn, advice: Advice, market: Record<string, string> = {}): Record<string, string> {
  return compact({
    market: "crypto", advies: advice, score: c.score == null ? undefined : scoreBucket(c.score),
    trend: c.aboveMa200 == null ? undefined : c.aboveMa200 ? "boven" : "onder",
    mom: bucket(c.r90, 0.2, -0.1, ["sterk", "vlak", "zwak"]),
    rs: bucket(c.rsBtc30, 0.05, -0.05, ["sterker", "gelijk", "zwakker"]),
    top: c.fromHigh1y == null ? undefined : c.fromHigh1y > -0.1 ? "dichtbij" : c.fromHigh1y > -0.4 ? "midden" : "ver",
    schommel: c.vol30 == null ? undefined : c.vol30 < 0.5 ? "rustig" : c.vol30 < 1 ? "normaal" : "wild",
    stemming: market.stemming, btc: market.btc,
  });
}

export interface StockIn { symbol: string; name: string; region: "VS" | "Europa"; score: number; risks: string[]; f: { growth: number | null } | null; m: { aboveMa200: boolean | null; r3m: number | null; price: number } | null }

/** The radar's call for one company: buy gradually from a score of 55, not below 35, else wait. */
export const stockAdvice = (p: StockIn): Advice => (p.score >= 55 ? "kopen" : p.score < 35 ? "niet" : "wachten");

export function stockFeatures(p: StockIn, advice: Advice): Record<string, string> {
  return compact({
    market: p.region, regio: p.region, advies: advice, score: scoreBucket(p.score),
    trend: p.m?.aboveMa200 == null ? undefined : p.m.aboveMa200 ? "boven" : "onder",
    mom: bucket(p.m?.r3m, 0.1, -0.05, ["sterk", "vlak", "zwak"]),
    risico: p.risks.length ? "ja" : "geen",
    groei: p.f?.growth == null ? undefined : p.f.growth > 0.2 ? "snel" : p.f.growth > 0 ? "gewoon" : "geen",
  });
}

/** The benchmark a stock is measured against: a world ETF in its own currency area. */
export const benchFor = (region: "VS" | "Europa") => (region === "VS" ? "URTH" : "VWCE.DE");

/** The first close at or after `at` in a daily series (t in ms, oldest first), or null. */
export function closeAtOrAfter(s: { t: number[]; close: number[] }, at: number, maxLagDays = 5): number | null {
  for (let i = 0; i < s.t.length; i++) if (s.t[i] >= at) return s.t[i] - at <= maxLagDays * 86_400_000 ? s.close[i] : null;
  return null;
}

/** Was the call right? Buy: it did better than the benchmark. Not: it did worse. Wait: no verdict. */
export const adviceRight = (a: string, excess: number): boolean | null => (a === "kopen" ? excess > 0 : a === "niet" ? excess < 0 : null);

export interface Reviewed { decision: string | null; outcome: unknown }
export interface AdviceStat { advice: Advice; horizon: "1w" | "4w"; n: number; right: number | null; meanExcess: number | null }

/** Per advice and horizon: how often it was right and how far it was from the benchmark on average. */
export function adviceScorecard(rows: Reviewed[]): AdviceStat[] {
  const out: AdviceStat[] = [];
  for (const advice of ["kopen", "wachten", "niet"] as Advice[]) {
    for (const horizon of ["1w", "4w"] as const) {
      const ex = rows.filter((r) => r.decision === advice).flatMap((r) => {
        const o = (r.outcome ?? {}) as Record<string, number | undefined>;
        const a = o[`ret${horizon}`], b = o[`bench${horizon}`];
        return a != null && b != null ? [a - b] : [];
      });
      const judged = ex.map((x) => adviceRight(advice, x)).filter((x): x is boolean => x != null);
      out.push({ advice, horizon, n: ex.length, right: judged.length ? judged.filter(Boolean).length / judged.length : null, meanExcess: ex.length ? ex.reduce((a, b) => a + b, 0) / ex.length : null });
    }
  }
  return out;
}
