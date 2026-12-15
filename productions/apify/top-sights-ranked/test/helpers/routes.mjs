// Fixture routes for the Wikimedia APIs, shared by the unit and end-to-end tests.
import { fixture } from "./fake-fetch.mjs";

const q = (url) => new URL(url).searchParams;
export function wikiAnswer(url) {
  const u = new URL(url);
  const p = q(url);
  if (u.host === "query.wikidata.org") return fixture("wikidata-types.json");
  if (u.host !== "en.wikipedia.org") return null;
  if (p.get("list") === "geosearch") return fixture("geosearch-lisbon.json");
  if (p.get("list") === "search") return fixture("search-nowhere.json");
  if (p.get("prop") === "coordinates") return fixture(/Lisbon/.test(p.get("titles")) ? "resolve-lisbon.json" : "resolve-nowhere.json");
  if (p.get("prop")?.startsWith("pageviews")) return fixture(p.get("pvipcontinue") ? "details-round2.json" : "details-round1.json");
  if (p.get("prop") === "extracts") return fixture("extracts.json");
  return null;
}
export const wikiRoute = { match: (url) => wikiAnswer(url) !== null, body: (url) => wikiAnswer(url) };
