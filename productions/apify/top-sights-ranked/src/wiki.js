// Wikimedia APIs: Wikipedia (geosearch, page details with 60-day pageviews, intro extracts) and the Wikidata Query
// Service for "instance of" / heritage status. Every function takes `fetchFn` so tests run on recorded fixtures.

export const USER_AGENT = "top-sights-ranked/0.2 (https://apify.com/waypoint-data/top-sights-ranked; Apify Actor; low request rate)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** fetch JSON with a timeout and retries on network errors, 429 and 5xx (honours Retry-After). */
export async function fetchJson(fetchFn, url, { timeoutMs = 30_000, retries = 3, wait = sleep, headers = {}, method, body } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetchFn(url, { method, body, headers: { "User-Agent": USER_AGENT, "Api-User-Agent": USER_AGENT, Accept: "application/json", ...headers }, signal: AbortSignal.timeout(timeoutMs) });
      if (res.ok) return await res.json();
      lastErr = new Error(`${new URL(url).host} answered HTTP ${res.status}`);
      if (res.status !== 429 && res.status < 500) throw Object.assign(lastErr, { fatal: true });
      const ra = Number(res.headers?.get?.("retry-after"));
      if (attempt < retries) await wait(Number.isFinite(ra) && ra > 0 ? Math.min(ra, 60) * 1000 : 2000 * 2 ** attempt);
    } catch (err) {
      if (err.fatal) throw err;
      lastErr = err;
      if (attempt < retries) await wait(2000 * 2 ** attempt);
    }
  }
  throw lastErr;
}

export const apiBase = (lang) => `https://${lang}.wikipedia.org/w/api.php`;

function apiUrl(lang, params) {
  const p = new URLSearchParams({ format: "json", formatversion: "2", ...params });
  return `${apiBase(lang)}?${p}`;
}

/**
 * Calls the action API and follows `continue` (props like pageviews come in pieces), merging page fields by pageid.
 * Returns the list of pages.
 */
export async function queryPages(fetchFn, lang, params, { wait, maxRounds = 6 } = {}) {
  const pages = new Map();
  let cont = {};
  for (let round = 0; round < maxRounds; round++) {
    const data = await fetchJson(fetchFn, apiUrl(lang, { action: "query", ...params, ...cont }), { wait });
    if (data.error) throw new Error(`Wikipedia API error: ${data.error.info ?? data.error.code}`);
    for (const p of data.query?.pages ?? []) {
      const prev = pages.get(p.pageid ?? p.title) ?? {};
      const merged = { ...prev, ...p };
      if (prev.pageviews && p.pageviews) merged.pageviews = { ...prev.pageviews, ...p.pageviews };
      pages.set(p.pageid ?? p.title, merged);
    }
    if (!data.continue) break;
    cont = data.continue;
  }
  return [...pages.values()];
}

/** A place name -> coordinates of its Wikipedia article (following redirects, falling back to the best search hit). */
export async function resolvePlace(fetchFn, lang, name, { wait } = {}) {
  const direct = await queryPages(fetchFn, lang, { titles: name, prop: "coordinates", redirects: "1" }, { wait });
  let page = direct.find((p) => p.coordinates?.length);
  if (!page) {
    const found = await fetchJson(fetchFn, apiUrl(lang, { action: "query", list: "search", srsearch: name, srlimit: "5", srnamespace: "0" }), { wait });
    const titles = (found.query?.search ?? []).map((s) => s.title);
    if (titles.length) {
      const hits = await queryPages(fetchFn, lang, { titles: titles.join("|"), prop: "coordinates" }, { wait });
      page = titles.map((t) => hits.find((h) => h.title === t)).find((p) => p?.coordinates?.length);
    }
  }
  if (!page) throw new Error(`No Wikipedia article with coordinates was found for "${name}" (${lang}). Use "lat,lon" instead.`);
  const c = page.coordinates[0];
  return { lat: c.lat, lon: c.lon, title: page.title };
}

/** Articles near a point: [{ pageid, title, lat, lon, dist }] (max 500, radius max 10 km per call). */
export async function geosearch(fetchFn, lang, { lat, lon }, radiusM, { wait } = {}) {
  const data = await fetchJson(fetchFn, apiUrl(lang, { action: "query", list: "geosearch", gscoord: `${lat}|${lon}`, gsradius: String(Math.min(10_000, Math.round(radiusM))), gslimit: "500", gsnamespace: "0", gsprimary: "primary" }), { wait });
  if (data.error) throw new Error(`Wikipedia geosearch error: ${data.error.info ?? data.error.code}`);
  return data.query?.geosearch ?? [];
}

/**
 * Details for up to 50 page ids: pageviews (last 60 days), short description, Wikidata id, image, URL.
 * No prop=coordinates: geosearch already gives them, and its default limit of 10 per answer cost 5 round trips a batch.
 */
export async function pageDetails(fetchFn, lang, pageids, { wait } = {}) {
  return queryPages(fetchFn, lang, {
    pageids: pageids.join("|"),
    prop: "pageviews|description|pageprops|pageimages|info",
    pvipdays: "60",
    ppprop: "wikibase_item",
    piprop: "thumbnail|name",
    pithumbsize: "640",
    pilimit: "50",
    inprop: "url",
  }, { wait });
}

/** Plain-text intro (max 3 sentences) for up to 20 page ids: Map pageid -> text. */
export async function introExtracts(fetchFn, lang, pageids, { wait } = {}) {
  const pages = await queryPages(fetchFn, lang, { pageids: pageids.join("|"), prop: "extracts", exintro: "1", explaintext: "1", exsentences: "3", exlimit: "20" }, { wait });
  return new Map(pages.filter((p) => p.extract).map((p) => [p.pageid, p.extract.trim()]));
}

const WDQS = "https://query.wikidata.org/sparql";
const entity = (uri) => uri.split("/").pop();

async function sparql(fetchFn, query, opts) {
  return fetchJson(fetchFn, WDQS, {
    ...opts,
    method: "POST",
    body: new URLSearchParams({ query, format: "json" }).toString(),
    headers: { Accept: "application/sparql-results+json", "Content-Type": "application/x-www-form-urlencoded" },
  });
}

/**
 * Wikidata types for up to 50 items: Map Qid -> { instanceOf, heritage, classes }.
 * instanceOf = direct P31, heritage = P1435, classes = the `classes` ids each item reaches through P31/P279*.
 * With `classes` empty (or `hierarchy: false`) only the direct values are asked (the fallback when the hierarchy
 * query times out).
 */
export async function wikidataTypes(fetchFn, qids, { wait, classes = [], hierarchy = classes.length > 0, timeoutMs = 25_000, retries = 1 } = {}) {
  const valid = qids.filter((q) => /^Q\d+$/.test(q));
  const out = new Map(valid.map((q) => [q, { instanceOf: [], heritage: [], classes: [], demolished: false }]));
  if (!valid.length) return out;
  const items = valid.map((q) => `wd:${q}`).join(" ");
  const direct = `{ VALUES ?item { ${items} } VALUES ?p { wdt:P31 wdt:P1435 wdt:P576 } ?item ?p ?v . }`;
  // gearing "forward": walk up from each item, never down from the (huge) classes
  const tree = `{ VALUES ?item { ${items} } ?item wdt:P31/wdt:P279* ?v . hint:Prior hint:gearing "forward" . FILTER(?v IN (${classes.map((q) => `wd:${q}`).join(", ")})) BIND("class" AS ?p) }`;
  const query = hierarchy ? `SELECT DISTINCT ?item ?p ?v WHERE { ${direct} UNION ${tree} }` : `SELECT ?item ?p ?v WHERE ${direct}`;
  const data = await sparql(fetchFn, query, { wait, timeoutMs, retries });
  for (const b of data.results?.bindings ?? []) {
    const slot = out.get(entity(b.item.value));
    if (!slot) continue;
    // P576: dissolved, abolished or demolished date (a palace lost in 1755, an old stadium, a former state)
    if (b.p.value.endsWith("P576")) { slot.demolished = true; continue; }
    const v = entity(b.v.value);
    const list = b.p.value === "class" ? slot.classes : b.p.value.endsWith("P31") ? slot.instanceOf : slot.heritage;
    if (!list.includes(v)) list.push(v);
  }
  return out;
}
