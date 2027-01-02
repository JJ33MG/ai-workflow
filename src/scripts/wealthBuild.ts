// The first research of the investment agent (2 Jan 2027): puts the researchers' files, the second check and the Dutch texts into
// one file (src/data/wealth/research.json) that the agent reads once into its memory. Nothing is filled in; what has no source or
// was marked as wrong stays out. Usage: npx tsx src/scripts/wealthBuild.ts <dir with raw/, check/ and nl/>
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { WFact } from "../lib/wealthFacts.js";

const dir = process.argv[2], read = (p: string) => (existsSync(join(dir, p)) ? JSON.parse(readFileSync(join(dir, p), "utf8")) : null);
interface RawFact { key: string; value: unknown; unit?: string | null; period?: string | null; url: string; publisher?: string; published?: string | null; accessed?: string; opened?: boolean; kind?: string; url2?: string | null; publisher2?: string | null; value2?: unknown; confirmed_by_two_sources?: boolean; suspect?: boolean; second_source_strength?: string | null }
const nl: Record<string, string> = existsSync(join(dir, "nl")) ? Object.assign({}, ...readdirSync(join(dir, "nl")).filter((f) => /^out.*\.json$/.test(f)).map((f) => JSON.parse(readFileSync(join(dir, "nl", f), "utf8")))) : {};
const checked: Record<string, { value: unknown; url: string; publisher?: string }> = Object.fromEntries(((read("check/verdicts.json") ?? []) as { id: string; value: unknown; url: string; publisher?: string }[]).map((a) => [a.id, a]));
const missing = new Set<string>(), site = (u?: string | null) => { try { return new URL(u ?? "").hostname.replace(/^www\./, ""); } catch { return ""; } };

/** MSCI rows name themselves (region and measure); the page puts them in a table. */
const r0 = (key: string) => key.startsWith("msci_") && key !== "msci_world.trailing_pe_20y_avg";
function fact(asset: string, f: RawFact, second = false): WFact | null {
  if (f.suspect || !site(f.url) || f.value == null) return null;
  const id = `${asset}|${f.key}`, c = checked[id], two = c && site(c.url) !== site(f.url) ? c : f.confirmed_by_two_sources && f.url2 && site(f.url2) !== site(f.url) ? { value: f.value2 ?? f.value, url: f.url2, publisher: f.publisher2 ?? undefined } : null;
  // A second source for the same thing is already named in the text of the first.
  const text = second ? null : nl[id] ?? null; if (!text && /^(tax|broker|market):/.test(asset) && !second && !r0(f.key)) missing.add(id);
  return { value: f.value as WFact["value"], unit: f.unit ?? "", period: f.period ?? "", publisher: f.publisher ?? site(f.url), url: f.url, accessed: f.accessed ?? "2027-01-02", published: f.published ?? null, opened: f.opened === true, kind: /estimate/.test(f.kind ?? "") ? "estimate" : /forecast/.test(f.kind ?? "") ? "forecast" : "reported", url2: two?.url ?? null, value2: two ? (two.value as WFact["value"]) : null, text };
}
const facts: Record<string, Record<string, WFact>> = {}, put = (asset: string, list: RawFact[]) => { for (const r of list) { const t = (facts[asset] ??= {}), again = r.key in t, f = fact(asset, r, again); if (f) t[again ? `${r.key}_2` : r.key] = f; } };

const etf = read("raw/etf.json"), funds = etf.funds.map((f: Record<string, any>) => { // Xetra-Gold calls itself free: its custody (about 0.3% a year) is charged by the broker.
  put(`etf:${f.isin}`, f.isin === "DE000A0S9GB0" ? f.facts.filter((x: RawFact) => x.key !== "ter_pct") : f.facts); return { isin: f.isin, name: f.name, ticker: f.ticker_xetra, provider: f.provider, index: f.index, category: f.category, domicile: f.domicile, replication: f.replication, distribution: f.distribution, currency: f.currency, hedged: !!f.hedged, inception: f.inception ?? null, structure: f.legal_structure, page: f.profile_url }; });
const tax = read("raw/tax.json"); put("tax:CZ", tax.czech); put("tax:BE", tax.belgium); put("tax:INT", tax.international);
const brokers = read("raw/brokers.json"), slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const platforms = brokers.platforms.map((p: { name: string; accepts_czech_residents: string; facts: RawFact[] }) => { put(`broker:${slug(p.name)}`, p.facts); return { id: slug(p.name), name: p.name, czech: p.accepts_czech_residents }; });
const market = read("raw/markets.json"); if (market) put("market:now", market.facts ?? Object.values(market).filter(Array.isArray).flat().filter((x: RawFact) => x?.key));
const themes = read("raw/themes.json");
writeFileSync(new URL("../data/wealth/research.json", import.meta.url), JSON.stringify({ made: "2027-01-02", funds, platforms, themes: themes?.themes ?? [], themeStudy: themes?.study ?? null, facts }, null, 1));
writeFileSync(join(dir, "missing-nl.json"), JSON.stringify([...missing], null, 1));
console.log(`${funds.length} fondsen, ${platforms.length} platformen, ${themes?.themes?.length ?? 0} thema's, ${Object.values(facts).reduce((n, f) => n + Object.keys(f).length, 0)} cijfers; zonder Nederlandse tekst: ${missing.size}`);
