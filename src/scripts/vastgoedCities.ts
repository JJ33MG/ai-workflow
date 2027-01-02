// Phase 2 (2 Jan 2027): one file per city from the researchers, the blind second look and Eurostat, into phase2.json.
// Usage: npx tsx src/scripts/vastgoedCities.ts <dir with cities.json, euro.json, lands.json (GET /api/estate), raw/, check/>
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { rankCities, type City } from "../lib/vastgoedCity.js";
import { type RawCity, buildCity, regionFacts } from "../lib/vastgoedCityBuild.js";

const dir = process.argv[2], json = (f: string) => JSON.parse(readFileSync(join(dir, f), "utf8")), one = (f: string): RawCity | undefined => (existsSync(join(dir, f)) ? json(f) : undefined);
/** Euro reference rates of the European Central Bank, 31 December 2026: one euro in that currency. */
const RATES = { EUR: 1, GBP: 0.833, PLN: 4.4463, RON: 5.349 }, TODAY = "2027-01-02";
/** UK output per head in 2023, in pounds: birmingham.gov.uk "Economic output in Birmingham 2023", with ONS figures. */
const UK_2023 = 39_845;
type Years = Record<string, number>;
const list: Record<string, Record<string, [string, string | null]>> = json("cities.json"), euro: { data: Record<"pop" | "gdp" | "emp" | "inc", Record<string, Years>>; label: Record<string, string> } = json("euro.json");
const cities: City[] = [], dropped: string[] = [];
for (const [iso, all] of Object.entries(list)) for (const [id, [name, code]] of Object.entries(all)) {
  const raw = one(`raw/${iso}-${id}.json`);
  if (!raw) { dropped.push(`${iso}-${id}: niet onderzocht`); continue; }
  const { city, dropped: d } = buildCity(raw, one(`check/${iso}-${id}.json`), RATES, name);
  dropped.push(...d);
  if (code) for (const [k, f] of Object.entries(regionFacts(euro.label[code] ?? code, code, { pop: euro.data.pop[code] ?? {}, gdp: euro.data.gdp[code] ?? {}, emp: euro.data.emp[code] ?? {}, inc: euro.data.inc[code.slice(0, 4)] ?? {}, incRegion: euro.label[code.slice(0, 4)] }, { gdp: euro.data.gdp[iso] ?? {} }, TODAY))) if (f) city.facts[k] = f;
  if (!code) for (const [from, to] of [["population_change_5y_pct", "population_5y_pa"], ["income_change_5y_pct", "income_growth_5y_pa"]]) { const five = city.facts[from]; if (five) city.facts[to] = { ...five, value: Math.round(((1 + five.value / 100) ** 0.2 - 1) * 1000) / 10, unit: "% per jaar" }; }
  const made = city.facts.gdp_per_head;
  if (!code && made?.period.startsWith("2023")) city.facts.gdp_vs_country = { ...made, value: Math.round((made.value * RATES.GBP * 1000) / UK_2023) / 10, unit: "100 = het land", url2: null, value2: null, kind: "estimated", note: `Zelf berekend tegenover het Britse gemiddelde van 2023 (39.845 pond, gemeente Birmingham met cijfers van het statistiekbureau). ${made.note ?? ""}`.trim() };
  cities.push({ ...city, id: `${iso}:${id}` });
}
writeFileSync(new URL("../data/vastgoed/phase2.json", import.meta.url), JSON.stringify(Object.fromEntries(cities.map((c) => [c.id, c])), null, 1));
const r = rankCities(cities, json("lands.json").countries);
console.log(`${cities.length} steden, ${r.ranked.length} met score, ${r.unknown.length} te weinig bekend; weggelaten ${dropped.length}\n${dropped.join("\n")}`);
for (const [i, c] of r.ranked.entries()) console.log(i + 1, c.id, c.score!.toFixed(1), c.confidence, `bruto ${c.net!.gross.toFixed(1)} netto ${c.net!.beforeTax.toFixed(1)}/${c.net!.afterTax.toFixed(1)}`, c.verdict, c.categories.map((k) => `${k.id.slice(0, 4)}${k.points == null ? "?" : Math.round((k.points / k.weight) * 100)}`).join(" "));
for (const c of r.unknown) console.log("-", c.id, Math.round(c.knownPct), c.categories.filter((k) => k.points == null).map((k) => k.id).join(","));

