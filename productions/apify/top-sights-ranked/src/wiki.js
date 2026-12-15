// Wikimedia APIs: Wikipedia (geosearch, page details with 60-day pageviews, intro extracts) and the Wikidata Query
// Service for "instance of" / heritage status. Every function takes `fetchFn` so tests run on recorded fixtures.

export const USER_AGENT = "top-sights-ranked/0.1 (Apify Actor; Wikimedia APIs; low request rate)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** fetch JSON with a timeout and retries on network errors, 429 and 5xx (honours Retry-After). */
export async function fetchJson(fetchFn, url, { timeoutMs = 60_000, retries = 3, wait = sleep, headers = {} } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetchFn(url, { headers: { "User-Agent": USER_AGENT, "Api-User-Agent": USER_AGENT, Accept: "application/json", ...headers }, signal: AbortSignal.timeout(timeoutMs) });
      if (res.ok) return await res.json();
      lastErr = new Error(`${new URL(url).host} answered HTTP ${res.status}`);
      if (res.status !== 429 && res.status < 500) throw Object.assign(lastErr, { fatal: true });
      const ra = Number(res.headers?.get?.("retry-after"));
      await wait(Number.isFinite(ra) && ra > 0 ? Math.min(ra, 60) * 1000 : 2000 * 2 ** attempt);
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

/** Details for up to 50 page ids: pageviews (last 60 days), short description, Wikidata id, image, URL, coordinates. */
export async function pageDetails(fetchFn, lang, pageids, { wait } = {}) {
  return queryPages(fetchFn, lang, {
    pageids: pageids.join("|"),
    prop: "pageviews|description|pageprops|pageimages|info|coordinates",
    pvipdays: "60",
    ppprop: "wikibase_item",
    piprop: "thumbnail|name",
    pithumbsize: "640",
    inprop: "url",
  }, { wait });
}

/** Plain-text intro (max 3 sentences) for up to 20 page ids: Map pageid -> text. */
export async function introExtracts(fetchFn, lang, pageids, { wait } = {}) {
  const pages = await queryPages(fetchFn, lang, { pageids: pageids.join("|"), prop: "extracts", exintro: "1", explaintext: "1", exsentences: "3", exlimit: "20" }, { wait });
  return new Map(pages.filter((p) => p.extract).map((p) => [p.pageid, p.extract.trim()]));
}

/** Wikidata "instance of" (P31) and heritage designation (P1435) for up to 200 items. Map Qid -> { instanceOf, heritage }. */
export async function wikidataTypes(fetchFn, qids, { wait } = {}) {
  const valid = qids.filter((q) => /^Q\d+$/.test(q));
  const out = new Map(valid.map((q) => [q, { instanceOf: [], heritage: [] }]));
  if (!valid.length) return out;
  const sparql = `SELECT ?item ?p ?v WHERE { VALUES ?item { ${valid.map((q) => `wd:${q}`).join(" ")} } VALUES ?p { wdt:P31 wdt:P1435 } ?item ?p ?v . }`;
  const url = `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`;
  const data = await fetchJson(fetchFn, url, { wait, headers: { Accept: "application/sparql-results+json" } });
  for (const b of data.results?.bindings ?? []) {
    const q = b.item.value.split("/").pop();
    const v = b.v.value.split("/").pop();
    const slot = out.get(q);
    if (!slot) continue;
    if (b.p.value.endsWith("P31")) slot.instanceOf.push(v);
    else slot.heritage.push(v);
  }
  return out;
}
