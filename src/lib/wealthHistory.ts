// The price history grows by a month every month: the first research stays as it is, new months are linked on behind it. A series
// whose last half year does not match what we already had is refused, never mended.
import type { Chart } from "../integrations/markets.js";
import { type Series, correlation, returnsOf } from "./wealthMath.js";
import type { History } from "./wealthMixes.js";

/** Which fund continues which series; `eur`: already in euro. */
export const SOURCE: Record<string, { symbol: string; eur?: boolean }> = {
  world: { symbol: "ACWI" }, em: { symbol: "EEM" }, small: { symbol: "SCZ" }, nasdaq: { symbol: "QQQ" }, sp500: { symbol: "SPY" }, dividend: { symbol: "VYM" }, reit: { symbol: "VNQ" }, health: { symbol: "XLV" }, gold: { symbol: "GLD" }, btc: { symbol: "BTC-USD" }, eth: { symbol: "ETH-USD" },
  govt: { symbol: "XGLE.DE", eur: true }, corp: { symbol: "IBCS.DE", eur: true }, linkers: { symbol: "IBCI.DE", eur: true }, cash: { symbol: "XEON.DE", eur: true },
};
/** Followed since the first refresh, for comparing only: no model is built from them. */
export const EXTRA_SOURCE: Record<string, { symbol: string; name: string }> = {
  silver: { symbol: "SI=F", name: "Zilver" }, platinum: { symbol: "PL=F", name: "Platina" }, palladium: { symbol: "PA=F", name: "Palladium" }, miners: { symbol: "GDX", name: "Goudmijnen (fonds)" }, royalty: { symbol: "FNV", name: "Goud via royalty's (Franco-Nevada)" }, oil: { symbol: "CL=F", name: "Olie" }, gas: { symbol: "NG=F", name: "Aardgas" }, copper: { symbol: "HG=F", name: "Koper" }, wheat: { symbol: "ZW=F", name: "Tarwe" },
};
const before = (m: string, n: number) => { const d = new Date(`${m}-15T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() - n); return d.toISOString().slice(0, 7); };
export const lastFullMonth = (now: Date) => before(now.toISOString().slice(0, 7), 1);

export function extend(old: Series, fresh: Series): Series {
  const last = Object.keys(old).sort().at(-1)!; for (let i = 0; i < 6; i++) { const m = before(last, i), p = before(last, i + 1); if (!(old[m] > 0 && old[p] > 0 && fresh[m] > 0 && fresh[p] > 0)) throw new Error(`geen zelfde maanden om op aan te sluiten (${m})`); if (Math.abs(old[m] / old[p] - fresh[m] / fresh[p]) > 0.02) throw new Error(`${m} klopt niet met wat we hadden`); }
  const out = { ...old }, k = old[last] / fresh[last]; for (const [m, v] of Object.entries(fresh)) if (m > last) out[m] = v * k; return out;
}
export function extendHistory(h: History, fresh: Record<string, Series>, now: Date): { history: History; added: string[]; refused: string[] } {
  const series = { ...h.series }, added: string[] = [], refused: string[] = [];
  for (const [k, s] of Object.entries(fresh)) { if (!h.series[k] || EXTRA_SOURCE[k]) { series[k] = s; added.push(k); continue; } try { series[k] = extend(h.series[k], s); added.push(k); } catch (e) { refused.push(`${k}: ${(e as Error).message}`); } }
  return { history: { ...h, made: now.toISOString().slice(0, 10), series }, added, refused };
}

/** What a fund did on the exchange, in its own currency, dividends put back; only periods it really has. */
export function measure(c: Chart): Record<string, number> {
  const d = c.days, last = d.at(-1), out: Record<string, number> = {}; if (!last) return out;
  const back = (y: number) => { const t = last.t - y * 365.25 * 86_400, i = d.findIndex((x) => x.t >= t); return i > 0 || (i === 0 && d[0].t - t < 7 * 86_400) ? i : -1; }, vol = (from: number) => { const r = d.slice(from + 1).map((x, i) => x.adj / d[from + i].adj - 1), m = r.reduce((a, b) => a + b, 0) / r.length; return Math.sqrt(r.reduce((a, b) => a + (b - m) ** 2, 0) / (r.length - 1)) * Math.sqrt(252) * 100; };
  for (const [y, k] of [[1, "xetra_return_1y_pct"], [3, "xetra_return_3y_cum_pct"], [5, "xetra_return_5y_cum_pct"]] as const) { const i = back(y); if (i >= 0) out[k] = (last.adj / d[i].adj - 1) * 100; }
  const one = back(1), five = back(5); if (one >= 0) out.xetra_volatility_1y_pct = vol(one);
  if (five >= 0) { out.volatility_5y_pct = vol(five); let top = 0, worst = 0; for (const x of d.slice(five)) { top = Math.max(top, x.adj); worst = Math.min(worst, x.adj / top - 1); } out.max_drawdown_5y_pct = worst * 100; }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Math.round(v * 100) / 100]));
}
/** Paid out in the last twelve months against today's price, and how fast that grew; a year that cannot be compared says nothing. */
export function payout(c: Chart): { yieldPct: number; growth5Pct: number | null; years: number } | null {
  const now = Date.parse(c.price.at) / 1000, sum = (a: number, b: number) => c.dividends.filter((d) => d.t > now - a * 365.25 * 86_400 && d.t <= now - b * 365.25 * 86_400).reduce((n, d) => n + d.amount, 0), y = sum(1, 0); if (!(y > 0)) return null;
  const first = Math.min(...c.dividends.map((d) => d.t)), five = sum(6, 5); return { yieldPct: (y / c.price.value) * 100, growth5Pct: five > 0 && first < now - 6.1 * 365.25 * 86_400 ? ((y / five) ** (1 / 5) - 1) * 100 : null, years: Math.floor((now - first) / (365.25 * 86_400)) };
}
/** How many percent a bond fund fell for each point the rate rose, measured over the last five years of months; null without a clear link. */
export function rateSensitivity(fund: Series, rate: Series, to: string): { points: number; months: number } | null {
  const ms = Object.keys(fund).filter((m) => m <= to && fund[before(m, 1)] > 0 && rate[m] != null && rate[before(m, 1)] != null).sort().slice(-60); if (ms.length < 36) return null;
  const r = ms.map((m) => fund[m] / fund[before(m, 1)] - 1), d = ms.map((m) => rate[m] - rate[before(m, 1)]), mr = r.reduce((a, b) => a + b, 0) / r.length, md = d.reduce((a, b) => a + b, 0) / d.length, slope = d.reduce((n, x, i) => n + (x - md) * (r[i] - mr), 0) / d.reduce((n, x) => n + (x - md) ** 2, 0);
  return Math.abs(correlation(r, d)) < 0.5 ? null : { points: Math.max(0, -slope * 100), months: ms.length };
}
/** How the kinds moved together, over the months they all share. */
export const MATRIX = [["world", "Wereldaandelen"], ["em", "Opkomende markten"], ["small", "Kleine bedrijven"], ["nasdaq", "Technologie"], ["reit", "Vastgoedaandelen"], ["govt", "Staatsobligaties"], ["corp", "Bedrijfsobligaties"], ["gold", "Goud"], ["btc", "Bitcoin"]] as const;
export function matrix(h: History, from: string, to: string) { const r = MATRIX.map(([k]) => returnsOf(h.series[k], from, to)); return { from, to, names: MATRIX.map(([, n]) => n), rows: r.map((a) => r.map((b) => Math.round(correlation(a, b) * 100) / 100)) }; }
