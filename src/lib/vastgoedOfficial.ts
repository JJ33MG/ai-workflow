// European Real Estate Intelligence: the official, free numbers (Eurostat, ECB, World Bank, OECD). Jarne, 1 Jan: "Prefer
// primary sources", "state the publication date and data period", "never fabricate missing figures": a series that is too
// short leaves a hole. Read by the agent each week and by src/scripts/vastgoedBuild.ts.
import type { Fact } from "./vastgoed.js";

/** country → period → value */
export type Table = Record<string, Record<string, number>>;
export const COUNTRIES: Record<string, string> = {
  BE: "België", NL: "Nederland", DE: "Duitsland", FR: "Frankrijk", LU: "Luxemburg", IE: "Ierland", GB: "Verenigd Koninkrijk", CZ: "Tsjechië", AT: "Oostenrijk", PL: "Polen", SK: "Slowakije", HU: "Hongarije", CH: "Zwitserland",
  ES: "Spanje", PT: "Portugal", IT: "Italië", GR: "Griekenland", MT: "Malta", CY: "Cyprus", DK: "Denemarken", SE: "Zweden", NO: "Noorwegen", FI: "Finland", IS: "IJsland", RO: "Roemenië", BG: "Bulgarije", EE: "Estland", LV: "Letland", LT: "Litouwen", UA: "Oekraïne",
  SI: "Slovenië", HR: "Kroatië", RS: "Servië", ME: "Montenegro", AL: "Albanië", BA: "Bosnië en Herzegovina", MK: "Noord-Macedonië", XK: "Kosovo", TR: "Turkije", MD: "Moldavië",
};
const EURO = new Set("BE NL DE FR LU IE AT SK ES PT IT GR MT CY FI BG EE LV LT SI HR ME XK".split(" "));
const CURRENCY: Record<string, string> = { GB: "GBP", CZ: "CZK", PL: "PLN", HU: "HUF", CH: "CHF", DK: "DKK", SE: "SEK", NO: "NOK", IS: "ISK", RO: "RON", UA: "UAH", RS: "RSD", AL: "ALL", BA: "BAM", MK: "MKD", TR: "TRY", MD: "MDL" };
const GEO: Record<string, string> = { EL: "GR", UK: "GB" };

interface Stat { id: string[]; size: number[]; value: Record<string, number>; dimension: Record<string, { category: { index: Record<string, number> } }> }
/** Eurostat's JSON-stat with only country (or currency) and time free; anything else free is an error, never a guess. */
export function readStat(d: Stat, by = "geo"): Table {
  d.id.forEach((k, i) => { if (k !== by && k !== "time" && d.size[i] > 1) throw new Error(`Eurostat: "${k}" heeft ${d.size[i]} waarden, kies er één`); });
  const step = (k: string) => d.size.slice(d.id.indexOf(k) + 1).reduce((a, b) => a * b, 1);
  const g = step(by), t = step("time"), out: Table = {};
  for (const [geo, i] of Object.entries(d.dimension[by].category.index)) for (const [time, j] of Object.entries(d.dimension.time.category.index)) {
    const v = d.value[String(i * g + j * t)];
    if (typeof v === "number") (out[GEO[geo] ?? geo] ??= {})[time] = v;
  }
  return out;
}

export const cagr = (a: number, b: number, years: number) => ((b / a) ** (1 / years) - 1) * 100;
export function worstFall(s: Record<string, number>): { pct: number; from: string; to: string } {
  let peak = -Infinity, at = "", w = { pct: 0, from: "", to: "" };
  for (const y of Object.keys(s).sort()) { if (s[y] >= peak) { peak = s[y]; at = y; } const p = (1 - s[y] / peak) * 100; if (p > w.pct + 1e-9) w = { pct: Math.round(p * 1e6) / 1e6, from: at, to: y }; }
  return w;
}

// ---------- where each series comes from ----------
const ES = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/";
const page = (code: string) => `https://ec.europa.eu/eurostat/databrowser/view/${code}/default/table?lang=en`;
interface Source { publisher: string; page: string; urls: string[]; parse: (bodies: string[]) => Table }
const stat = (q: string, by = "geo"): Source => ({ publisher: "Eurostat", page: page(q.split("?")[0]), urls: [`${ES}${q}&format=JSON&lang=EN`], parse: ([b]) => readStat(JSON.parse(b), by) });
const ISO3: Record<string, string> = { BEL: "BE", NLD: "NL", DEU: "DE", FRA: "FR", LUX: "LU", IRL: "IE", GBR: "GB", CZE: "CZ", AUT: "AT", POL: "PL", SVK: "SK", HUN: "HU", CHE: "CH", ESP: "ES", PRT: "PT", ITA: "IT", GRC: "GR", MLT: "MT", CYP: "CY", DNK: "DK", SWE: "SE", NOR: "NO", FIN: "FI", ISL: "IS", ROU: "RO", BGR: "BG", EST: "EE", LVA: "LV", LTU: "LT", UKR: "UA", SVN: "SI", HRV: "HR", SRB: "RS", MNE: "ME", ALB: "AL", BIH: "BA", MKD: "MK", XKX: "XK", TUR: "TR", MDA: "MD" };
const bank = (id: string, extra = ""): Source => ({
  publisher: "Wereldbank", page: extra ? "https://www.worldbank.org/en/publication/worldwide-governance-indicators" : `https://data.worldbank.org/indicator/${id}`, urls: [`https://api.worldbank.org/v2/country/all/indicator/${id}?format=json&per_page=20000&date=2005:2026${extra}`],
  parse: ([b]) => { const out: Table = {}; for (const r of (JSON.parse(b.replace(/^\uFEFF/, ""))[1] ?? []) as { country: { id: string }; countryiso3code: string; date: string; value: number | null }[]) { const c = ISO3[r.countryiso3code] ?? r.country.id; if (c in COUNTRIES && r.value != null) (out[c] ??= {})[r.date] = r.value; } return out; },
});
const csv = (text: string) => { if (!text.trim()) return []; const [head, ...rows] = text.trim().split(/\r?\n/); const h = head.split(","); return rows.map((r) => { const x = r.split(","); return Object.fromEntries(h.map((k, i) => [k, x[i]])); }); };
const OECD = "https://sdmx.oecd.org/public/rest/data/OECD.ECO.MPD,DSD_AN_HOUSE_PRICES@DF_HOUSE_PRICES,1.0/";
/** Asked in small groups: the OECD answers a long list of countries with an error. */
const GROUPS = ["GRC+CHE+GBR+TUR", "BEL+NLD+DEU+FRA+LUX+IRL+AUT", "CZE+POL+SVK+HUN+SVN+EST+LVA+LTU", "ESP+PRT+ITA+DNK+SWE+NOR+FIN+ISL", "BGR+HRV+ROU"];
const oecd = (measure: string): Source => ({ publisher: "OESO", page: "https://data-explorer.oecd.org/", urls: GROUPS.map((g) => `${OECD}${g}.A.${measure}.?startPeriod=2000&format=csvfile`), parse: (bodies) => { const out: Table = {}; for (const r of bodies.flatMap(csv)) { const c = ISO3[r.REF_AREA]; if (c && r.OBS_VALUE) (out[c] ??= {})[r.TIME_PERIOD] = Number(r.OBS_VALUE); } return out; } });

export const SOURCES: Record<string, Source> = {
  hpi: stat("prc_hpi_a?unit=I15_A_AVG&purchase=TOTAL"), hpiQ: stat("prc_hpi_q?unit=I15_Q&purchase=TOTAL&lastTimePeriod=6"), cpi: stat("prc_hicp_aind?unit=INX_A_AVG&coicop=CP00&sinceTimePeriod=2000"),
  rent: stat("prc_hicp_minr?unit=I15&coicop18=CP041&sinceTimePeriod=2022-01"), income: stat("nama_10_pc?unit=CP_NAC_HAB&na_item=B1GQ&sinceTimePeriod=2005"), homeIncome: stat("ilc_di03?unit=NAC&statinfo=MED_EI&age=TOTAL&sex=T&sinceTimePeriod=2005"), homeIncomeEur: stat("ilc_di03?unit=EUR&statinfo=MED_EI&age=TOTAL&sex=T&sinceTimePeriod=2005"), incomeEur: stat("nama_10_pc?unit=CP_EUR_HAB&na_item=B1GQ&sinceTimePeriod=2005"),
  gdp: stat("nama_10_gdp?unit=CLV_PCH_PRE&na_item=B1GQ&sinceTimePeriod=2018"), pop: stat("demo_gind?indic_de=JAN&sinceTimePeriod=2005"), migration: stat("demo_gind?indic_de=CNMIGRATRT&sinceTimePeriod=2020"),
  unemployment: stat("une_rt_m?s_adj=SA&age=TOTAL&unit=PC_ACT&sex=T&lastTimePeriod=4"), overburden: stat("ilc_lvho07c?tenure=RENT_MKT&sinceTimePeriod=2021"), tenants: stat("ilc_lvho02?tenure=RENT&rskpovth=TOTAL&hhcomp=TOTAL&sinceTimePeriod=2021"),
  bond: stat("irt_lt_mcby_m?int_rt=MCBY&lastTimePeriod=4"), sales: stat("prc_hpi_hsna?unit=NR&purchase=TOTAL&sinceTimePeriod=2021"), permits: stat("sts_cobp_a?indic_bt=BPRM_DW&cpa2_1=CPA_F41001_X_410014&unit=THS&s_adj=NSA&sinceTimePeriod=2021"),
  fx: stat("ert_bil_eur_a?statinfo=AVG&unit=NAC&sinceTimePeriod=2013", "currency"),
  mortgage: { publisher: "ECB", page: "https://data.ecb.europa.eu/data/datasets/MIR", urls: ["https://data-api.ecb.europa.eu/service/data/MIR/M..B.A2C.A.R.A.2250..N?lastNObservations=1&format=csvdata"],
    parse: ([b]) => { const out: Table = {}; for (const r of csv(b)) { const c = GEO[r.REF_AREA] ?? r.REF_AREA; if (r.CURRENCY_TRANS === (EURO.has(c) ? "EUR" : CURRENCY[c]) && r.OBS_VALUE) out[c] = { [r.TIME_PERIOD]: Number(r.OBS_VALUE) }; } return out; } },
  law: bank("GOV_WGI_RL.EST", "&source=3"), stability: bank("GOV_WGI_PV.EST", "&source=3"),
  wbPop: bank("SP.POP.TOTL"), wbGdp: bank("NY.GDP.MKTP.KD.ZG"), wbUnemployment: bank("SL.UEM.TOTL.ZS"), wbMigration: bank("SM.POP.NETM"), wbIncome: bank("NY.GDP.PCAP.CN"), wbCpi: bank("FP.CPI.TOTL"),
  oecdHpi: oecd("HPI"),
};
export type SeriesKey = keyof typeof SOURCES;

// The OECD answers "500 Internal server error" to Node's own "accept-language: *" (measured 2 Jan, each time; with "en" it works).
async function calm(u: string, get: typeof fetch, mayBeEmpty: boolean, pauseMs: number): Promise<string> {
  for (let n = 1; ; n++) {
    const problem = await get(u, { headers: { "accept-language": "en" }, signal: AbortSignal.timeout(60_000) }).then(async (r) => (r.ok ? { text: await r.text() } : r.status === 404 && mayBeEmpty ? { text: "" } : { error: `HTTP ${r.status}` }), (e: Error) => ({ error: e.message }));
    if ("text" in problem) return problem.text!;
    if (n === 5) throw new Error(problem.error);
    await new Promise((ok) => setTimeout(ok, n * pauseMs));
  }
}

/** Every source, a few at a time; one that fails is named and leaves its holes, it never stops the rest. */
export async function fetchOfficial(get: typeof fetch = fetch, pauseMs = 3000): Promise<{ tables: Record<string, Table>; failed: string[] }> {
  const tables: Record<string, Table> = {}, failed: string[] = [], todo = Object.entries(SOURCES);
  await Promise.all(Array.from({ length: 5 }, async () => {
    for (let x = todo.shift(); x; x = todo.shift()) {
      const [k, s] = x;
      try {
        // One after the other, with up to five tries: the OECD answers a burst with errors.
        // A part that keeps failing costs only its own countries (2 Jan: one refused group took Great Britain off the list).
        const bodies: string[] = [], lost: string[] = [];
        for (const u of s.urls) await calm(u, get, s.urls.length > 1, pauseMs).then((b) => bodies.push(b), (e: Error) => lost.push(e.message));
        if (!bodies.length) throw new Error(lost[0]);
        const t = s.parse(bodies);
        if (!Object.keys(t).length) throw new Error("leeg");
        if (lost.length) failed.push(`${k} (${s.publisher}): ${lost.length} van de ${s.urls.length} delen, ${lost[0]}`);
        tables[k] = t;
      } catch (e) { failed.push(`${k} (${s.publisher}): ${e instanceof Error ? e.message : String(e)}`); }
    }
  }));
  return { tables, failed: failed.sort() };
}

// ---------- from series to facts ----------
const last = (s?: Record<string, number>) => { const k = Object.keys(s ?? {}).sort().at(-1); return k ? { at: k, v: s![k] } : null; };

/** Rent growth per year over the last three years. One month of +35% (Croatia, August 2025) or +33% (Romania, April 2026) is a
 *  new way of measuring or a one-off, not what a landlord gets: that month is left out and named. */
export function rentGrowth(s: Record<string, number>): { pct: number; from: string; skipped: { at: string; pct: number }[] } | null {
  const end = Object.keys(s).sort().at(-1); if (!end) return null;
  const from = `${Number(end.slice(0, 4)) - 3}${end.slice(4)}`; if (!s[from]) return null;
  const ks = Object.keys(s).filter((k) => k >= from).sort(), steps = ks.slice(1).map((at, i) => ({ at, pct: (s[at] / s[ks[i]] - 1) * 100 }));
  const usual = [...steps].map((x) => x.pct).sort((a, b) => a - b)[Math.floor(steps.length / 2)];
  const skipped = steps.filter((x) => x.pct > 8 && x.pct > 4 * usual);
  return { pct: cagr(s[from], s[end] / skipped.reduce((p, x) => p * (1 + x.pct / 100), 1), 3), from, skipped };
}

export function officialFacts(t: Record<string, Table>, accessed: string): Record<string, Record<string, Fact>> {
  const out: Record<string, Record<string, Fact>> = {};
  for (const iso of Object.keys(COUNTRIES)) {
    const f: Record<string, Fact> = {};
    // A series that stopped years ago is no news: the UK's house prices at Eurostat end in 2019 and read as "last year" (2 Jan).
    const S = (k: string) => { const s = t[k]?.[iso], l = last(s); return l && Number(l.at.slice(0, 4)) >= Number(accessed.slice(0, 4)) - 3 ? s : undefined; };
    /** The freshest of these series that is long enough; the first one named when they end alike. */
    const pick = (min: number, ...keys: string[]) => {
      const ok = keys.filter((x) => Object.keys(S(x) ?? {}).length >= min), newest = ok.map((x) => last(S(x))!.at).sort().at(-1);
      const k = ok.find((x) => last(S(x))!.at === newest);
      return k ? { k, s: S(k)! } : null;
    };
    const put = (field: string, key: string, value: number, unit: string, period: string, note?: string, kind: Fact["kind"] = "verified") => {
      if (Number.isFinite(value)) f[field] = { value: Math.round(value * 1000) / 1000, unit, period, publisher: SOURCES[key].publisher, url: SOURCES[key].page, accessed, kind, ...(note ? { note } : {}) };
    };
    const hpi = pick(2, "hpi", "oecdHpi");
    if (hpi) {
      const { s, k } = hpi, l = last(s)!, y = Number(l.at);
      for (const n of [1, 3, 5, 10, 20]) if (s[y - n]) put(`hpi_${n}y_pct`, k, (l.v / s[y - n] - 1) * 100, "% totaal", `${y - n}-${y}`);
      const cpi = pick(8, "cpi", "wbCpi")?.s;
      for (const n of [5, 10]) if (s[y - n] && cpi?.[y] && cpi[y - n]) put(`real_hpi_${n}y_pa`, k, cagr(s[y - n] / cpi[y - n], l.v / cpi[y], n), "% per jaar boven inflatie", `${y - n}-${y}`);
      if (Object.keys(s).length >= 10) { const w = worstFall(s); put("worst_price_fall_pct", k, w.pct, "%", w.from ? `${w.from}-${w.to}` : `${Object.keys(s).sort()[0]}-${y}`, `in de reeks vanaf ${Object.keys(s).sort()[0]}`); }
      // A euro country's own-currency series jumps in the year of the euro (Croatia: 66,000 kuna, then 9,873 euro).
      const inc = pick(8, EURO.has(iso) ? "homeIncomeEur" : "homeIncome") ?? pick(8, "income", "wbIncome");
      if (inc) {
        const ys = Object.keys(s).filter((q) => inc.s[q] && Number(q) > y - 10).sort(), r = ys.map((q) => s[q] / inc.s[q]);
        if (ys.length >= 8) put("price_to_income_vs_avg", k, (r.at(-1)! / (r.reduce((a, b) => a + b) / r.length)) * 100, "100 = eigen gemiddelde", `${ys[0]}-${ys.at(-1)}`, `woningprijsindex gedeeld door ${inc.k.startsWith("homeIncome") ? "het middelste gezinsinkomen" : "bbp per hoofd (geen gezinsinkomen gevonden)"}; onze berekening`, "estimated");
      }
    }
    const q = last(S("hpiQ"));
    if (q) { const before = S("hpiQ")![`${Number(q.at.slice(0, 4)) - 1}${q.at.slice(4)}`]; if (before) put("hpi_latest_yoy_pct", "hpiQ", (q.v / before - 1) * 100, "% tegenover een jaar eerder", q.at); }

    const inc = S("incomeEur"), li = last(inc);
    if (li) put("gdp_per_head_eur", "incomeEur", li.v, "euro", li.at);
    // From 2019, so the lockdown year is not the starting point.
    // What households really have: output per head is blown up by multinationals in Ireland and Luxembourg (2 Jan).
    const home = S("homeIncomeEur"), lh = last(home);
    if (lh && home!["2019"] && Number(lh.at) >= 2024) {
      const own = cagr(home!["2019"], lh.v, Number(lh.at) - 2019), leap = Object.keys(home!).filter((y) => Number(y) > 2019 && home![String(Number(y) - 1)] && home![y] / home![String(Number(y) - 1)] > 1.2);
      // +25% in one year (Croatia 2024, Slovakia 2025) may be another way of asking: then the slower of income and output counts.
      const slow = leap.length && li && inc!["2019"] ? cagr(inc!["2019"], li.v, Number(li.at) - 2019) : null;
      put("income_growth_pa", "homeIncomeEur", slow == null ? own : Math.min(own, slow), "% per jaar, in euro", `2019-${lh.at}`, `middelste inkomen van een gezin${leap.length ? `; sprong van meer dan 20% in ${leap.join(" en ")}${slow != null && slow < own ? ", daarom telt de tragere groei van het bbp per hoofd" : ""}` : ""}`);
    }
    else if (li && inc!["2019"] && Number(li.at) >= 2024) put("income_growth_pa", "incomeEur", cagr(inc!["2019"], li.v, Number(li.at) - 2019), "% per jaar, in euro", `2019-${li.at}`, "bbp per hoofd");
    else {
      const w = S("wbIncome"), l = last(w), fx = EURO.has(iso) ? null : t.fx?.[CURRENCY[iso]];
      if (l && w!["2019"] && (EURO.has(iso) || (fx?.[l.at] && fx["2019"]))) put("income_growth_pa", "wbIncome", cagr(w!["2019"] / (fx?.["2019"] ?? 1), l.v / (fx?.[l.at] ?? 1), Number(l.at) - 2019), "% per jaar, in euro", `2019-${l.at}`, "bbp per hoofd");
    }
    const gdp = pick(3, "gdp", "wbGdp");
    if (gdp) { const ys = Object.keys(gdp.s).sort().slice(-3); put("gdp_growth_3y_pa", gdp.k, (ys.reduce((p, y) => p * (1 + gdp.s[y] / 100), 1) ** (1 / ys.length) - 1) * 100, "% per jaar", `${ys[0]}-${ys.at(-1)}`); }
    // Eurostat counts each year as it was told then: Albania "lost" 370,000 people in the year of its census. The World Bank
    // corrects the years before, so it is used where a census broke the series.
    const popKey = S("pop") && !["AL", "MK"].includes(iso) ? "pop" : "wbPop", pop = S(popKey), lp = last(pop);
    if (lp) { const from = Number(lp.at) - 5; put("population", popKey, lp.v, "inwoners", lp.at); if (pop![from]) put("population_5y_pa", popKey, cagr(pop![from], lp.v, 5), "% per jaar", `${from}-${lp.at}`, ["CZ", "PL", "SK", "RO", "BG", "EE", "LV", "LT", "MD", "DE"].includes(iso) ? "hierin zitten mensen die in 2022 uit Oekraïne kwamen" : undefined); }
    const mig = S("migration"), my = Object.keys(mig ?? {}).sort().slice(-2);
    if (my.length === 2 && Number(my[1]) >= 2024) put("net_migration_per_1000", "migration", (mig![my[0]] + mig![my[1]]) / 2, "per 1.000 inwoners per jaar", `${my[0]}-${my[1]}`);
    // The UN's number for Ukraine assumes people going home: a forecast, not a count.
    else if (iso !== "UA") { const w = S("wbMigration"), l = last(w), p = S("wbPop"); if (l && p?.[l.at]) put("net_migration_per_1000", "wbMigration", (l.v / p[l.at]) * 1000, "per 1.000 inwoners per jaar", l.at, "schatting van de VN", "estimated"); }
    const un = last(S("unemployment")) ? "unemployment" : "wbUnemployment", lu = last(S(un));
    if (lu) put("unemployment_pct", un, lu.v, "%", lu.at);
    const rent = S("rent"), lr = last(rent);
    if (lr) { const g = rentGrowth(rent!); if (g) put("rent_growth_3y_pa", "rent", g.pct, "% per jaar", `${g.from} tot ${lr.at}`, `alle huurders, ook lopende contracten${g.skipped.length ? `; zonder de sprong van ${g.skipped.map((x) => `+${Math.round(x.pct)}% in ${x.at}`).join(" en ")}: zo veel in één maand is geen gewone huurstijging` : ""}`); }
    for (const [field, key, unit] of [["rent_overburden_pct", "overburden", "% van de huurders op de vrije markt"], ["tenants_pct", "tenants", "% van de mensen"], ["bond_yield_pct", "bond", "%"], ["mortgage_rate_pct", "mortgage", "%"], ["rule_of_law", "law", "-2,5 tot 2,5"], ["political_stability", "stability", "-2,5 tot 2,5"]] as const) { const l = last(S(key)); if (l) put(field, key, l.v, unit, l.at); }
    for (const [field, key, unit, times] of [["sales_per_1000", "sales", "per 1.000 inwoners per jaar", 1000], ["permits_per_1000", "permits", "nieuwe woningen vergund per 1.000 inwoners", 1_000_000]] as const) { const l = last(S(key)); if (l && lp) put(field, key, (l.v * times) / lp.v, unit, l.at); }
    if (EURO.has(iso)) put("currency_fall_10y_pct", "fx", 0, "%", "nu", "betaalt met de euro");
    else { const s = t.fx?.[CURRENCY[iso]]; if (Object.keys(s ?? {}).length >= 8) { const w = worstFall(Object.fromEntries(Object.entries(s!).map(([y, v]) => [y, 1 / v]))); put("currency_fall_10y_pct", "fx", w.pct, "% minder waard tegenover de euro", w.from ? `${w.from}-${w.to}` : "2013-2025"); } }
    out[iso] = f;
  }
  return out;
}
