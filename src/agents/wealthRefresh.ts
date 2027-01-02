// The free weekly refresh of the investment agent: rates from the central banks, regions from MSCI's fact sheets, funds from their
// own page, and a new month of price history. Code only, no model, nothing about the investor. One dead source never stops the rest,
// and a figure that could not be read keeps its old value with its old date.
import { db, setSetting } from "../db.js";
import { chart, ecbUrl, fredUrl, fundPage, inEuro, monthEnds, monthly, msci, parseSeries, series } from "../integrations/markets.js";
import type { WFact } from "../lib/wealthFacts.js";
import { EXTRA_SOURCE, SOURCE, extendHistory, lastFullMonth, measure, payout, rateSensitivity } from "../lib/wealthHistory.js";
import type { Series } from "../lib/wealthMath.js";
import { HISTORY_KEY, historyNow, research, wealthFacts } from "./wealth.js";
import type { TaskContext } from "./types.js";

const DAY = 86_400_000, pause = (ms: number) => new Promise((r) => setTimeout(r, ms)), iso = (d: Date) => d.toISOString().slice(0, 10), ECB = "Europese Centrale Bank", FRED = "Federal Reserve Bank of St. Louis (FRED)";
/** The field, where it is read, its unit. */
const RATES: [string, string, string][] = [
  ["ecb.deposit_facility_rate", "FM/D.U2.EUR.4F.KR.DFR.LEV", "%"], ["ecb.main_refinancing_rate", "FM/D.U2.EUR.4F.KR.MRR_FR.LEV", "%"], ["money.estr", "EST/B.EU000A2X2A25.WT", "%"], ["yield10y.euro_area_aaa", "YC/B.U2.EUR.4F.G_N_A.SV_C_YM.SR_10Y", "%"], ["yield7y.euro_area", "YC/B.U2.EUR.4F.G_N_C.SV_C_YM.SR_7Y", "%"],
  ["inflation.euro_area", "HICP/M.U2.N.000000.4D0.ANR", "%"], ["inflation.czech.hicp", "HICP/M.CZ.N.000000.4D0.ANR", "%"], ["inflation.belgium.hicp", "HICP/M.BE.N.000000.4D0.ANR", "%"], ["inflation.germany.hicp", "HICP/M.DE.N.000000.4D0.ANR", "%"], ["fx.eurusd", "EXR/D.USD.EUR.SP00.A", "USD per EUR"], ["fx.eurczk", "EXR/D.CZK.EUR.SP00.A", "CZK per EUR"],
];
const FREDS: [string, string][] = [["yield10y.us", "DGS10"], ["yield3m.us", "DGS3MO"], ["yield10y_real.us", "DFII10"], ["unemployment.us", "UNRATE"]];
const SHEETS: Record<string, string> = { msci_acwi: "msci-acwi-net", msci_usa: "msci-usa-index-net", msci_europe: "msci-europe-index-net", msci_japan: "msci-japan-index-net", msci_china: "msci-china-index-usd-net", msci_india: "msci-india-index-net", msci_uk: "msci-united-kingdom-index-net", msci_korea: "msci-korea-index-net", msci_taiwan: "msci-taiwan-index-net", msci_australia: "msci-australia-index-net", msci_canada: "msci-canada-index-net", msci_switzerland: "msci-switzerland-index-net", msci_world_small_cap: "msci-world-small-cap-index-net",
  msci_emu: "msci-emu-index-net", msci_asean: "msci-ac-asean-index-usd-net", msci_latam: "msci-emerging-markets-latin-america-index-net", msci_gulf: "msci-gcc-countries-index-usd-net", msci_frontier: "msci-frontier-markets-index-net", msci_brazil: "msci-brazil-index-net" };
const ALSO: Record<string, string> = { "MSCI World": "msci_world", "MSCI Emerging Markets": "msci_em" };
export interface Sources { chart: typeof chart; series: typeof series; csv: (url: string) => Promise<string>; msci: typeof msci; fundPage: typeof fundPage }
const real: Sources = { chart, series, msci, fundPage, csv: async (u) => { const r = await fetch(u, { signal: AbortSignal.timeout(45_000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); } };
const made = (now: Date, o: Partial<WFact> & Pick<WFact, "value" | "period" | "url" | "publisher">): WFact => ({ unit: "%", accessed: iso(now), published: null, opened: true, kind: "reported", url2: null, value2: null, text: null, ...o });
const age = (f: WFact | undefined, now: Date) => (f ? (now.getTime() - Date.parse(f.accessed)) / DAY : Infinity);

export async function refreshData(ctx: Partial<TaskContext> = {}, src: Sources = real, now = new Date(), waitMs = 1500) {
  const facts = await wealthFacts(), failed: string[] = []; let changed = 0, tried = 0;
  const attempt = async (name: string, f: () => Promise<unknown>) => { tried++; try { await f(); } catch (e) { failed.push(`${name}: ${(e as Error).message.slice(0, 120)}`); } await pause(waitMs); };
  const put = async (asset: string, field: string, f: WFact) => { const old = facts[asset]?.[field]; if (old && old.direct === f.direct && old.period === f.period && JSON.stringify(old.value) === JSON.stringify(f.value) && age(old, now) < 25) return; await db.wealthFact.create({ data: { asset, field, data: f as object, by: "agent" } }); changed++; };
  const mk = "market:now", read = (field: string, url: string, unit: string, publisher: string) => attempt(field, async () => { const o = await src.series(url); await put(mk, field, made(now, { value: Math.round(o.value * 10_000) / 10_000, unit, period: o.period, url, publisher, direct: true })); });
  for (const [field, key, unit] of RATES) await read(field, ecbUrl(key), unit, ECB);
  const from = iso(new Date(now.getTime() - 100 * DAY)); for (const [field, id] of FREDS) await read(field, fredUrl(id, from), "%", FRED);
  await attempt("fed.policy_rate", async () => { const lo = await src.series(fredUrl("DFEDTARL", from)), hi = await src.series(fredUrl("DFEDTARU", from)); if (lo.period !== hi.period) throw new Error("onder- en bovengrens zijn niet van dezelfde dag"); await put(mk, "fed.policy_rate", made(now, { value: `${lo.value.toFixed(2)}-${hi.value.toFixed(2)}`, period: hi.period, url: fredUrl("DFEDTARU", from), publisher: FRED, direct: true })); });

  // A fact sheet is about the end of a month and comes out some days later.
  const sheetDue = (id: string) => { const p = facts[mk]?.[`${id}.trailing_pe`]?.period ?? ""; return !(Date.parse(p.replace(/\(.*/, "")) > now.getTime() - 38 * DAY); };
  for (const [id, file] of Object.entries(SHEETS)) if (sheetDue(id)) await attempt(id, async () => {
    const url = `https://www.msci.com/documents/10199/255599/${file}.pdf`, rows = await src.msci(url), keep = async (key: string, r: (typeof rows)[number]) => { for (const [k, v] of Object.entries(r.figures)) await put(mk, `${key}.${k}`, made(now, { value: v, unit: /pe$|book$/.test(k) ? "x" : "%", period: r.asOf, url, publisher: "MSCI", direct: true })); };
    await keep(id, rows[0]); if (id === "msci_acwi") for (const r of rows.slice(1)) if (ALSO[r.name]) await keep(ALSO[r.name], r);
  });

  for (const f of research().r.funds) {
    const asset = `etf:${f.isin}`, have = facts[asset] ?? {};
    if (age(have.aum_eur_m, now) > 25) await attempt(f.ticker, async () => {
      const url = `https://www.justetf.com/en/etf-profile.html?isin=${f.isin}`, p = await src.fundPage(f.isin); if (!Object.keys(p.figures).length) throw new Error("de fondspagina is leeg");
      for (const [k, v] of Object.entries(p.figures)) {
        const old = have[k], fact = made(now, { value: v as WFact["value"], unit: k === "aum_eur_m" ? "EUR million" : k === "holdings" ? "count" : "%", period: k === "ter_pct" || k === "aum_eur_m" ? iso(now) : p.asOf, url, publisher: "justETF" });
        // The cost decides, so it only changes when two sites say so: a difference is left standing for the next look-up.
        if (k === "ter_pct" && old && f.isin !== "DE000A0S9GB0") { if (old.value === v) await put(asset, k, { ...old, accessed: iso(now) }); else await put(asset, k, { ...old, value2: v as number, url2: url, accessed: iso(now) }); continue; }
        if (k === "ter_pct") continue;
        // The page shows only the largest countries; our longer list stays as long as those still agree.
        if (Array.isArray(v) && Array.isArray(old?.value) && old.value.length > v.length) { const was = old.value as { name: string; weight_pct: number }[]; if (v.every((x) => x.name === "Other" || Math.abs((was.find((y) => y.name === x.name)?.weight_pct ?? -9) - x.weight_pct) <= 2)) { await put(asset, k, { ...old, accessed: iso(now) }); continue; } }
        await put(asset, k, fact);
      }
    });
    if (age(have.xetra_return_1y_pct, now) > 25 || (f.distribution === "dist" && !have.dividend_yield_pct)) await attempt(`${f.ticker}.DE`, async () => {
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${f.ticker}.DE`, c = await src.chart(`${f.ticker}.DE`, { interval: "1d", range: "10y" }), last = c.days.at(-1); if (!last) throw new Error("geen koersen");
      const own = (value: number) => made(now, { value, period: new Date(last.t * 1000).toISOString().slice(0, 10), url, publisher: "Yahoo Finance, zelf berekend" });
      for (const [k, v] of Object.entries(measure(c))) await put(asset, k, own(v));
      const d = f.distribution === "dist" ? payout(c) : null; if (d) { await put(asset, "dividend_yield_pct", own(Math.round(d.yieldPct * 100) / 100)); if (d.growth5Pct != null) await put(asset, "dividend_growth5_pct", own(Math.round(d.growth5Pct * 10) / 10)); }
    });
  }

  let h = await historyNow(); const full = lastFullMonth(now);
  if (!(h.series.world[full] > 0) || !h.series.silver) await attempt("geschiedenis", async () => {
    const perEur = monthly(await src.chart("EURUSD=X", { interval: "1mo" }), now), fresh: Record<string, Series> = {}; if (!(perEur[full] > 0)) throw new Error(`nog geen wisselkoers voor ${full}`);
    for (const [k, s] of [...Object.entries(SOURCE), ...Object.entries(EXTRA_SOURCE)] as [string, { symbol: string; eur?: boolean }][]) await attempt(`reeks ${k}`, async () => { const m = s.symbol.endsWith("=F") ? monthEnds(await src.chart(s.symbol), now) : monthly(await src.chart(s.symbol, { interval: "1mo" }), now); fresh[k] = s.eur ? m : inEuro(m, perEur); });
    const r = extendHistory(h, fresh, now); failed.push(...r.refused); if (!r.added.includes("world")) throw new Error("de wereldreeks sloot niet aan"); h = r.history; await setSetting(HISTORY_KEY, h); changed++;
  });
  await attempt("rentegevoeligheid", async () => {
    const url = `https://data-api.ecb.europa.eu/service/data/YC/B.U2.EUR.4F.G_N_C.SV_C_YM.SR_7Y?startPeriod=${now.getUTCFullYear() - 6}-01-01&format=csvdata&detail=dataonly`, rate: Series = {}; for (const o of parseSeries(await src.csv(url))) rate[o.period.slice(0, 7)] = o.value;
    for (const f of research().r.funds.filter((x) => /^(Bonds|Money)/.test(x.category))) if (age(facts[`etf:${f.isin}`]?.rate_sensitivity, now) > 25) await attempt(`${f.ticker} en de rente`, async () => { const s = rateSensitivity(monthly(await src.chart(`${f.ticker}.DE`, { interval: "1mo" }), now), rate, full); if (s) await put(`etf:${f.isin}`, "rate_sensitivity", made(now, { value: Math.round(s.points * 10) / 10, unit: "% per procentpunt", period: full, url, publisher: `Europese Centrale Bank en Yahoo Finance, zelf berekend over ${s.months} maanden` })); });
  });
  for (const t of research().r.themes as { id: string; etf_check?: { ticker?: string } }[]) if (t.etf_check?.ticker && age(facts[`theme:${t.id}`]?.returns, now) > 25) await attempt(`thema ${t.id}`, async () => { const c = await src.chart(t.etf_check!.ticker!, { interval: "1d", range: "10y" }), m = measure(c); if (m.xetra_return_1y_pct == null) throw new Error("te kort op de beurs"); await put(`theme:${t.id}`, "returns", made(now, { value: { r1: m.xetra_return_1y_pct, r3: m.xetra_return_3y_cum_pct ?? null, r5: m.xetra_return_5y_cum_pct ?? null }, period: new Date(c.days.at(-1)!.t * 1000).toISOString().slice(0, 10), url: `https://query1.finance.yahoo.com/v8/finance/chart/${t.etf_check!.ticker}`, publisher: "Yahoo Finance, zelf berekend" })); });

  if (failed.length > tried / 2) throw new Error(`cijfers verversen mislukte (${failed.slice(0, 3).join("; ")})`);
  if (failed.length) await ctx.log?.warn(`${failed.length} bronnen niet gelezen: ${failed.slice(0, 5).join("; ")}`, undefined, ctx.taskId);
  await ctx.log?.info(`Cijfers ververst: ${changed} nieuw`, undefined, ctx.taskId);
  await setSetting(REFRESH_KEY, { at: now.toISOString(), changed, failed });
  return { changed, failed: failed.length };
}
export const REFRESH_KEY = "wealth.refresh";
