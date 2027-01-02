// Phase 2: from the researchers' files, the blind second look and Eurostat to facts per city. Nothing is filled in.
import { type Fact, type TextFact, UNREAD, factProblem } from "./vastgoed.js";
import type { City } from "./vastgoedCity.js";

export interface RawFact { value: number | null; value2?: number | null; unit?: string; currency?: string | null; period?: string; basis?: string | null; scope?: string | null; publisher?: string; url?: string; url2?: string | null; seen?: string; note?: string | null; nl?: string | null }
export interface RawText { text: string | null; nl?: string | null; url?: string | null; url2?: string | null; publisher?: string | null; asOf?: string | null }
export interface RawCity { id: string; name: string; iso: string; researched: string; facts: Record<string, RawFact | null>; texts?: Record<string, RawText | null>; gaps: string[] }
const MONEY = new Set(["price_m2", "price_median_sold", "rent_m2_month", "price_cheap_area_m2", "price_dear_area_m2", "gdp_per_head", "income_per_head"]);
/** Worse for him: a lower rent or yield, a higher price or vacancy. */
const LOW = new Set(["rent_m2_month", "gross_yield_pct", "rent_change_1y_pct", "price_change_1y_pct", "sales_per_1000"]);
const site = (u?: string | null) => { try { return new URL(u ?? "").hostname.replace(/^www\./, ""); } catch { return ""; } };
const round = (x: number) => (Math.abs(x) >= 100 ? Math.round(x) : Math.round(x * 100) / 100);
const UNIT: Record<string, string> = { price_m2: "euro per m²", price_cheap_area_m2: "euro per m²", price_dear_area_m2: "euro per m²", rent_m2_month: "euro per m² per maand", gdp_per_head: "euro per inwoner", income_per_head: "euro per inwoner" };

const WORDS: [RegExp, string][] = [[/\ba year before\b/gi, "een jaar eerder"], [/\blast year\b/gi, "vorig jaar"], [/\blast 12 months\b/gi, "laatste 12 maanden"], [/\b(edition|list|listing snapshot)\b|\(\s*(listing snapshot|edition)\s*\)/gi, ""], [/\(provisional\)/gi, "(voorlopig)"], [/\bbulletin of\b|\bstats of\b/gi, "cijfers van"], [/\bon\b/gi, "tegenover"], [/\bvs\.?(?=\s)/gi, "tegenover"], [/\bto\b/gi, "tot"], [/\band\b/gi, "en"], [/\bcensus\b/gi, "volkstelling"], [/\bundated\b/gi, "zonder datum"], [/\bunknown\b/gi, "onbekend"], [/\bsummer\b/gi, "zomer"], [/\bspring\b/gi, "voorjaar"], [/\bautumn\b/gi, "najaar"], [/\byear\b/gi, "jaar"], [/\bstart of\b/gi, "begin"], [/\bend\b/gi, "eind"], [/\bof\b/gi, "van"]];
/** A date the source does not give is said as such, with the year when one stands there. */
const dutch = (s: string) => (/not (clear|shown|certain)|unclear|undated/i.test(s) ? `${s.match(/20\d\d(-\d\d(?!\d)|-Q\d)?/)?.[0] ?? ""} (datum niet zeker)`.trim() : WORDS.reduce((a, [r, w]) => a.replace(r, w), s).replace(/\(\s*\)/g, "").trim());
const UNITS: [RegExp, string][] = [[/\b(PLN|GBP|RON|EUR|USD)\b/g, "euro"], [/ ?\/ ?month/, " per maand"], [/ ?\/ ?night/, " per nacht"], [/ ?\/ ?m2/, " per m²"], [/ ?\/ ?hour/, " per uur"], [/per (home|flat)( of 50 m2)?/, "per woning"], [/per bathroom/, "per badkamer"], [/per window, fitted/, "per raam, geplaatst"], [/, with VAT/, ", met btw"], [/, at most/, ", hoogstens"],
  [/% of gross rent/, "% van de huur"], [/% of (the )?rent/, "% van de huur"], [/% of gross (wage|income)/, "% van het brutoloon"], [/% of (bookings?|income)$/, "% van de ontvangsten"], [/% of (the )?(price|market value|value|property value)/, "% van de prijs"], [/% of tax(able)? value/, "% van de belastbare waarde"], [/% of (the )?gain/, "% van de winst"], [/% of amount repaid/, "% van wat je vroeger aflost"], [/per year/, "per jaar"], [/\bweeks?\b/, "weken"], [/\byears? after the end of the year of purchase/, "jaar na het jaar van aankoop"], [/\byears?\b/, "jaar"], [/\bdays?\b/, "dagen"], [/% top rate, group I/, "%, hoogste tarief voor familie"]];
export const dutchUnit = (u: string) => UNITS.reduce((s, [r, w]) => s.replace(r, w), u);
export function toFact(field: string, r: RawFact | null | undefined, accessed: string, rates: Record<string, number>): { fact?: Fact; why?: string } {
  if (!r || r.value == null) return {};
  // Anything in a currency is money, whatever it is called.
  const money = MONEY.has(field) || !!(r.currency && r.currency !== "EUR" && !/%/.test(r.unit ?? "")), cur = money ? r.currency || "EUR" : "EUR", rate = rates[cur];
  if (!rate) return { why: `onbekende munt ${cur}` };
  const conv = (x: number) => round(x / rate), note = [r.nl || null, cur !== "EUR" ? `In eigen munt: ${r.value.toLocaleString("nl-BE")} ${cur}.` : null, r.basis === "asking" ? "Vraagprijs, geen verkoopprijs." : null, r.seen === "snippet" ? UNREAD : null].filter(Boolean).join(" ");
  const unit = field === "price_median_sold" ? (/home/i.test(r.unit ?? "") ? "euro per woning" : "euro per m²") : UNIT[field] ?? dutchUnit(r.unit ?? "");
  const two = r.value2 != null && site(r.url2) && site(r.url2) !== site(r.url);
  const fact: Fact = { value: conv(r.value), unit, period: dutch(String(r.period ?? "")), publisher: r.publisher ?? site(r.url), url: r.url ?? "", accessed, kind: "verified", url2: two ? r.url2 : null, value2: two ? conv(r.value2!) : null, basis: r.basis ?? null, scope: r.scope ?? null, note: note || null };
  const bad = factProblem(field, fact);
  return bad ? { why: bad } : { fact };
}

export function buildCity(raw: RawCity, check: RawCity | undefined, rates: Record<string, number>, name: string): { city: City; dropped: string[] } {
  const facts: Record<string, Fact> = {}, texts: Record<string, TextFact> = {}, dropped: string[] = [];
  for (const field of new Set([...Object.keys(raw.facts), ...Object.keys(check?.facts ?? {})])) {
    const a = toFact(field, raw.facts[field], raw.researched, rates), b = toFact(field, check?.facts[field], check?.researched ?? "", rates);
    for (const x of [a, b]) if (x.why) dropped.push(`${raw.id}.${field}: ${x.why}`);
    // Two years of income are not two sources for one number: the newest counts.
    if (field === "income_per_head" && a.fact && b.fact && a.fact.period.slice(0, 4) !== b.fact.period.slice(0, 4)) { if (b.fact.period > a.fact.period) a.fact = b.fact; b.fact = undefined; }
    const one = a.fact ?? b.fact;
    if (!one) continue;
    const f = { ...one };
    if (a.fact && b.fact && site(a.fact.url) !== site(b.fact.url)) {
      const worst = LOW.has(field) ? Math.min : Math.max;
      // Three numbers can be on the table: the one worst for him stays in sight as the second.
      if (f.value2 == null || worst(f.value2, b.fact.value) === b.fact.value) { f.value2 = b.fact.value; f.url2 = b.fact.url; }
    }
    // A census counts holiday homes and ruins too: that says nothing about finding a tenant.
    const empty = field === "vacancy_pct" && [raw, check].some((x) => /census|not rental vacancy|unoccupied|empty (homes|dwellings|of)/i.test(`${x?.facts[field]?.note} ${x?.facts[field]?.period}`));
    facts[empty ? "empty_homes_pct" : field] = f;
  }
  for (const [k, t] of Object.entries(raw.texts ?? {})) if (t?.text) texts[k] = { text: t.nl || t.text, url: t.url || null, url2: t.url2 ?? null, publisher: t.publisher ?? null, asOf: t.asOf ?? null };
  return { city: { id: raw.id, iso: raw.iso, name, facts, texts, gaps: [...raw.gaps, ...(check?.gaps ?? [])] }, dropped };
}

type Years = Record<string, number>;
const TABLES = { pop: "demo_r_gind3", gdp: "nama_10r_3gdp", emp: "nama_10r_3empers", inc: "nama_10r_2hhinc" };
/** Growth per year between the last year and `years` before it; only when both are there. */
function growth(s: Years, years: number) {
  const to = Object.keys(s).sort().at(-1), from = to && String(+to - years);
  return to && from && s[from] > 0 && s[to] > 0 ? { pa: Math.round(((s[to] / s[from]) ** (1 / years) - 1) * 1000) / 10, period: `${from}-${to}` } : null;
}
/** Irish output per head is inflated by the books of multinationals, so it says nothing about the people there. */
const GDP_MISLEADS = /^IE/;
/** What Eurostat says about the region around the city (NUTS 3), and the income of the wider region (NUTS 2). */
export function regionFacts(region: string, code: string, s: { pop: Years; gdp: Years; emp: Years; inc?: Years; incRegion?: string }, land: { gdp: Years }, accessed: string): Record<string, Fact | undefined> {
  if (GDP_MISLEADS.test(code)) s = { ...s, gdp: {} };
  const make = (table: keyof typeof TABLES, value: number | undefined, unit: string, period: string, where = `${region} (${code})`): Fact | undefined => value == null || !Number.isFinite(value) ? undefined
    : { value, unit, period, publisher: "Eurostat", url: `https://ec.europa.eu/eurostat/databrowser/view/${TABLES[table]}/default/table`, accessed, kind: "verified", scope: where, note: `Cijfer van de streek ${where.replace(/ \([^)]*\d[^)]*\)$/, "")}, niet alleen de stad.` };
  const pop = growth(s.pop, 5), gdp = growth(s.gdp, 5), emp = growth(s.emp, 3), inc = growth(s.inc ?? {}, 5), lastI = Object.keys(s.inc ?? {}).sort().at(-1), wide = `${s.incRegion ?? region} (${code.slice(0, 4)})`, lastP = Object.keys(s.pop).sort().at(-1), lastG = Object.keys(s.gdp).sort().at(-1);
  return {
    population: lastP ? make("pop", s.pop[lastP], "inwoners", `1 januari ${lastP}`) : undefined, population_5y_pa: pop ? make("pop", pop.pa, "% per jaar", pop.period) : undefined,
    gdp_per_head: lastG ? make("gdp", s.gdp[lastG], "euro per inwoner", lastG) : undefined, income_per_head: lastI ? make("inc", s.inc![lastI], "euro per inwoner", lastI, wide) : undefined, income_growth_5y_pa: inc ? make("inc", inc.pa, "% per jaar", inc.period, wide) : undefined, gdp_growth_5y_pa: gdp ? make("gdp", gdp.pa, "% per jaar", gdp.period) : undefined,
    gdp_vs_country: lastG && land.gdp[lastG] ? make("gdp", Math.round((s.gdp[lastG] / land.gdp[lastG]) * 1000) / 10, "100 = het land", lastG) : undefined, employment_growth_3y_pa: emp ? make("emp", emp.pa, "% per jaar", emp.period) : undefined,
  };
}
