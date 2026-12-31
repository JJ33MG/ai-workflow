// A small faked web for the PlotFlight finder: pages shaped like the firms Claude checked by hand on 29 Dec (invented
// firms, .test domains). Every request is recorded; `active` proves one request at a time per site.
export const LISTING = (o: { acres?: string; title?: string; extra?: string; status?: string; map?: string; related?: string; agent?: string } = {}) => `<!doctype html><html><head><title>Listing | Pinebrook Land</title></head><body>
<nav><a href="/">Home</a><a href="/listings/">Listings</a><a href="/sold/">Sold</a><a href="https://www.youtube.com/@pinebrookland">YouTube</a></nav>
<span class="badge">${o.status ?? "New Listing"}</span>
<h1>${o.title ?? "34.62 Acres on Wakelon Road"}</h1>
<p>Offered at $189,000. This tract offers ${o.acres ?? "34.62"} acres on Wakelon Road in Whites Crossroads, Bertie County, GA 31724.</p>
<p>It includes 835 feet of frontage on a paved, state-maintained road, along with an interior road.</p>
<p>There are 33.6 acres of loblolly pine planted in 2019. Owner: Jordan Perry.</p>
<table><tr><td>Tax ID</td><td>6838-60-8632</td></tr></table>${o.map ?? '<a href="/files/c193.kml">Download KML</a>'}
${o.agent ?? '<div>Listing agent: Carwin Owens <a href="mailto:carwin@SITE">Email</a></div>'}${o.extra ?? ""}
<h3>Similar Listings</h3><div>${o.related ?? '<a href="/property/other-tract-88-acres/">88 acres <b>SOLD</b></a>'}</div>
<footer>Pinebrook Land</footer></body></html>`;
export const HOME = `<html><head><title>Pinebrook Land</title></head><body><nav><a href="/">Home</a><a href="/listings/">Land for sale</a><a href="/contact/">Contact</a></nav>
<h1>Farms, timber land and hunting land</h1><p>We sell land. Our brokers know timber, farm land, hunting tracts and rural acreage across the Carolinas.</p><video src="/bg.mp4" autoplay muted></video></body></html>`;
export const INDEX = `<html><body><nav><a href="/">Home</a></nav><h1>Land for sale</h1>
<a href="/property/sold-tract-20-acres/">20 acres Hill Tract SOLD</a>
<a href="/property/wakelon-road-34-acres/">34.62 acres, Wakelon Road</a></body></html>`;
export const CONTACT = `<html><body><h1>Contact</h1><p>Pinebrook Land, 205 Butler Street</p><p><a href="mailto:info@SITE">info@SITE</a></p></body></html>`;

export type Site = Record<string, string | number>;
export const GOOD: Site = { "/": HOME, "/contact/": CONTACT, "/listings/": INDEX, "/property/wakelon-road-34-acres/": LISTING() };
export const siteWith = (listing: string, more: Site = {}): Site => ({ ...GOOD, "/property/wakelon-road-34-acres/": listing, ...more });

export interface Osm { name: string; website: string; city?: string }
export function fakeWeb(sites: Record<string, Site>, osm: Record<string, Osm[]> | "down") {
  const requests: string[] = [], queries: string[] = [];
  const active = new Map<string, number>();
  const seen = { maxPerSite: 0, maxSites: 0 };
  const fetchText = async (url: string, init?: { method?: string; body?: string }) => {
    if (init?.method === "POST") {
      const q = decodeURIComponent((init.body ?? "").slice(5)); queries.push(q);
      if (osm === "down") return { ok: false, status: 504, text: "" };
      const st = /US-([A-Z]{2})/.exec(q)?.[1] ?? "";
      return { ok: true, status: 200, text: JSON.stringify({ elements: (osm[st] ?? []).map((e) => ({ tags: { name: e.name, website: e.website, office: "estate_agent", ...(e.city ? { "addr:city": e.city } : {}) } })) }) };
    }
    const u = new URL(url); requests.push(url);
    active.set(u.host, (active.get(u.host) ?? 0) + 1);
    seen.maxPerSite = Math.max(seen.maxPerSite, active.get(u.host)!);
    seen.maxSites = Math.max(seen.maxSites, [...active.values()].filter((n) => n > 0).length);
    await new Promise((r) => setTimeout(r, 1));
    active.set(u.host, active.get(u.host)! - 1);
    const site = sites[u.host.replace(/^www\./, "")];
    if (!site) throw new Error("ENOTFOUND");
    // A real server answers /contact with a redirect to /contact/.
    const p = site[u.pathname] ?? site[`${u.pathname}/`];
    if (typeof p === "number") return { ok: false, status: p, text: "" };
    return p === undefined ? { ok: false, status: 404, text: "" } : { ok: true, status: 200, text: p.replaceAll("SITE", u.host.replace(/^www\./, "")) };
  };
  return { fetchText, requests, queries, seen };
}
export const GOOD_ANSWER = {
  paragraph: "Your listing for 34.62 acres on Wakelon Road in Bertie County mentions 835 feet of frontage on a paved road, an interior road and loblolly pine planted in 2019. From photos alone, a buyer cannot easily see how those fit together.",
  subject: "34.62 acres on Wakelon Road, Bertie County", noun: "tract" as const,
  quotes: ["34.62 acres on Wakelon Road in Whites Crossroads, Bertie County", "835 feet of frontage on a paved, state-maintained road, along with an interior road", "33.6 acres of loblolly pine planted in 2019"],
};

/** A Flemish listing of an invented office. */
export const PAGE_BE = (o: { h1?: string; body?: string; head?: string; extra?: string } = {}) => `<!doctype html><html><head><title>${o.head ?? "Bouwgrond te koop in Zwalm | Immo Voorbeeld"}</title></head><body><nav><a href="/">Home</a><a href="/te-koop">Te koop</a><a href="/verkocht">Verkocht</a></nav>
<h1>${o.h1 ?? "Bouwgrond te koop in Zwalm"}</h1><p>Kerkstraat 12, 9630 Zwalm</p><p>Vraagprijs: € 189.000</p>
${o.body ?? "<ul><li>Grondoppervlakte: 812 m²</li><li>Straatbreedte: 18 m</li></ul><p>Rustig gelegen perceel voor een open bebouwing.</p>"}${o.extra ?? ""}
<h3>Gelijkaardige panden</h3><a href="/te-koop/bouwgrond-brakel-500">Bouwgrond 500 m² Verkocht</a><footer>Immo Voorbeeld BV, BE 0123.456.789, Stationsstraat 1, 9000 Gent</footer></body></html>`;
