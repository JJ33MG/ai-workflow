// Phases 3 to 14 (2 Jan 2027): districts, rents, outlook, rules per land and homes for sale, from the researchers' files and the
// blind second look, into phase3.json. Usage: npx tsx src/scripts/vastgoedPhase3.ts <dir with city/, land/, deals/, check/>
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { Fact, TextFact } from "../lib/vastgoed.js";
import { RATES, type RawCheck3, type RawCity3, buildPhase3, factsOf } from "../lib/vastgoedAreas.js";
import { type Listing, listingId } from "../lib/vastgoedPlan.js";

const dir = process.argv[2], all = <T>(sub: string): T[] => readdirSync(join(dir, sub)).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(dir, sub, f), "utf8")) as T);
const TODAY = "2027-01-02";
const raw = all<RawCity3>("city");
// This publisher works every district's yield out with one rent for the whole city: that says nothing about the district.
for (const c of raw) for (const a of c.areas) for (const k of ["gross_yield_pct"]) if (/finwire/i.test(a.facts?.[k]?.publisher ?? "")) a.facts![k] = null;
// A figure the second look worked out itself from a whole rent is no second source.
const checks = all<RawCheck3>("check");
for (const c of checks) for (const x of Object.values(c.areas ?? {})) for (const k of Object.keys(x)) if (/calculated|own sum|derived/i.test(x[k]?.note ?? "")) x[k] = null;
// Catania by the airport: the same source has this rent 31% lower than a year before. Too few adverts to mean anything.
for (const c of checks) for (const x of Object.values(c.areas ?? {})) if (/-30[.,]8|down 30/i.test(x.rent_m2_month?.note ?? "")) x.rent_m2_month = null;
const WORDS: [RegExp, string][] = [[/ ?\(advert gives both\)/, ""], [/right bank/, "rechteroever"], [/towards the airport/, "bij de luchthaven"], [/incl\. tourist strip/, "met de toeristenstrook"], [/luxury seafront/, "luxe aan zee"], [/business district/, "zakenwijk"], [/waterfront/, "aan het water"], [/Georgian Quarter/, "Georgian-wijk"], [/ edge\b/, ""], [/City centre/i, "Centrum"], [/^Centre$/, "Centrum"], [/Province( - )?/, "Provincie$1"], [/ and /, " en "]];
const dutch = (s: string) => WORDS.reduce((x, [r, w]) => x.replace(r, w), s);
const p = buildPhase3(raw, checks, RATES);

interface RawLand { iso: string; researched: string; gaps: string[]; [part: string]: unknown }
/** Read by Claude in the files below: does a bank lend to an EU citizen living and earning abroad, and may a plain home be let per night? */
const JUDGED: Record<string, { loan: 0 | 1; holiday: 0 | 1 }> = { LT: { loan: 0, holiday: 0 }, PL: { loan: 0, holiday: 1 }, IT: { loan: 0, holiday: 1 }, GB: { loan: 0, holiday: 1 }, CY: { loan: 1, holiday: 1 } };
const lands: Record<string, { facts: Record<string, Fact>; texts: Record<string, TextFact> }> = {};
for (const l of all<RawLand>("land")) {
  const facts: Record<string, Fact> = {}, texts: Record<string, TextFact> = {};
  for (const part of ["renovation", "finance", "tax", "rules", "strategies"]) {
    const x = l[part] as { facts?: object; texts?: object } | undefined, flat = { ...(x?.facts ?? {}), ...(x?.texts ?? {}), ...Object.fromEntries(Object.entries(x ?? {}).filter(([k]) => k !== "facts" && k !== "texts")) };
    const f = factsOf(flat as never, undefined, l.researched, RATES, l.iso, p.dropped);
    // Their own names, so that a rough second look never replaces a checked number of phase 1.
    for (const [k, v] of Object.entries(f.facts)) facts[`${part}:${k}`] = v;
    for (const [k, v] of Object.entries(f.texts)) texts[`${part}:${k}`] = v;
  }
  const j = JUDGED[l.iso], say = (k: string, value: number, t: TextFact | undefined) => { if (t?.url) facts[k] = { value, unit: "0 = nee, 1 = ja", period: TODAY.slice(0, 4), publisher: t.publisher ?? "", url: t.url, accessed: TODAY, kind: "judgement", note: t.text }; };
  if (j) { say("loan_found", j.loan, texts["finance:who_lends"]); say("holiday_allowed", j.holiday, texts["rules:short_term_permits"] ?? texts["strategies:holiday"]); }
  lands[l.iso] = { facts, texts };
}

interface RawDeal { url: string; portal: string; title: string; area: string; price: number; currency: string; size_m2: number | null; rooms?: number | null; condition: Listing["condition"]; year?: number | null; units?: number; lease_or_freehold?: string | null; extra_costs_month?: number | null; listed?: string | null; availability: Listing["availability"]; nl?: string }
const listings: Record<string, (Listing & { id: string; listed: string | null })[]> = {};
for (const d of all<{ id: string; researched: string; listings: RawDeal[] }>("deals")) listings[d.id.replace("-", ":")] = d.listings.map((x) => ({
  id: listingId(x.url), url: x.url, portal: x.portal, title: x.title, area: dutch(x.area), priceEur: Math.round(x.price / RATES[x.currency]), sizeM2: x.size_m2, rooms: x.rooms ?? null, condition: x.condition, units: x.units ?? 1, year: x.year ?? null,
  chargesMonthEur: x.extra_costs_month ? Math.round(x.extra_costs_month / RATES[x.currency]) : null, leaseYears: Number(/(\d+) years left/.exec(x.lease_or_freehold ?? "")?.[1]) || null, availability: x.availability, researched: d.researched, listed: x.listed ?? null, note: x.nl ?? null }));

for (const a of p.areas) a.name = dutch(a.name);
// Counted twice from the sales files of HM Land Registry, to November 2026.
if (p.cities["GB:liverpool"]) p.cities["GB:liverpool"].texts.checked = { text: "Verloren appartementen in het centrum een derde? Voor bestaande appartementen niet: de middelste prijs in L1 tot L3 steeg in vijf jaar van £146.000 naar £155.000, 6% en dus minder dan de inflatie. Wie er tussen 2016 en 2018 nieuw kocht, verloor wel: 19 doorverkopen sinds juli 2025 brachten 26% minder op (het midden). Koop hier dus geen nieuwbouw.", url: "https://www.gov.uk/government/statistical-data-sets/price-paid-data-downloads", publisher: "HM Land Registry", asOf: "2026-11" };
writeFileSync(new URL("../data/vastgoed/phase3.json", import.meta.url), JSON.stringify({ areas: p.areas, cities: p.cities, lands, listings }, null, 1));
console.log(`${p.areas.length} wijken in ${Object.keys(p.cities).length} steden, ${Object.keys(lands).length} landen, ${Object.values(listings).flat().length} woningen; weggelaten ${p.dropped.length}\n${p.dropped.join("\n")}`);
