// Core of the Actor, free of the Apify SDK so it can be tested with recorded responses:
// place -> Wikipedia articles around it -> 60-day pageviews + Wikidata type -> sights ranked by real interest.
import { classify, isSight } from "./classify.js";
import { geosearch, introExtracts, pageDetails, resolvePlace, wikidataTypes } from "./wiki.js";

export const LIMITS = { maxPlaces: 50, maxRadiusKm: 30, maxPerPlace: 500, maxCandidates: 3000, maxGeoCalls: 60 };
export const LICENSE = "Text: Wikipedia, CC BY-SA 4.0 (attribute and share alike). Types: Wikidata, CC0. Pageviews: Wikimedia, CC0.";
const LANG = /^[a-z]{2,3}(-[a-z]{2,4})?$/;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class InputError extends Error {}

export function normaliseInput(raw = {}) {
  const places = (raw.places ?? []).map((p) => String(p).trim()).filter(Boolean);
  if (!places.length) throw new InputError('Add at least one place: a city or area name ("Lisbon") or "lat,lon".');
  if (places.length > LIMITS.maxPlaces) throw new InputError(`At most ${LIMITS.maxPlaces} places per run.`);
  const radiusKm = Number(raw.radiusKm ?? 5);
  if (!Number.isFinite(radiusKm) || radiusKm < 0.1 || radiusKm > LIMITS.maxRadiusKm) throw new InputError(`radiusKm must be between 0.1 and ${LIMITS.maxRadiusKm}.`);
  const maxPerPlace = Math.floor(Number(raw.maxResultsPerPlace ?? 50));
  if (!Number.isFinite(maxPerPlace) || maxPerPlace < 1 || maxPerPlace > LIMITS.maxPerPlace) throw new InputError(`maxResultsPerPlace must be between 1 and ${LIMITS.maxPerPlace}.`);
  const language = String(raw.language ?? "en").toLowerCase();
  if (!LANG.test(language)) throw new InputError('language must be a Wikipedia language code such as "en", "fr", "de", "ja".');
  return {
    places,
    radiusKm,
    maxPerPlace,
    language,
    onlySights: raw.onlySights ?? true,
    includeSummary: raw.includeSummary ?? true,
    minPageviews: Math.max(0, Number(raw.minPageviews60d ?? 0) || 0),
  };
}

const rad = (d) => (d * Math.PI) / 180;
export function distanceKm(a, b) {
  const s = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * 6371.0088 * Math.asin(Math.min(1, Math.sqrt(s)));
}
const offset = (c, dxKm, dyKm) => ({ lat: c.lat + dyKm / 111.32, lon: c.lon + dxKm / (111.32 * Math.cos(rad(c.lat))) });

/** Circles of at most 10 km that together cover a disc of `radiusKm` (square grid, spacing 10·√2 km). */
export function coverCircles(center, radiusKm) {
  if (radiusKm <= 10) return [{ center, radiusKm }];
  const step = 10 * Math.SQRT2;
  const n = Math.ceil((radiusKm + step / 2) / step);
  const out = [];
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const c = offset(center, i * step, j * step);
    if (distanceKm(center, c) <= radiusKm + step / 2) out.push({ center: c, radiusKm: 10 });
  }
  return out;
}

const parseLatLon = (t) => {
  const m = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(t);
  if (!m) return null;
  const p = { lat: Number(m[1]), lon: Number(m[2]) };
  return Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180 ? p : null;
};

/** Candidate articles within the radius; a full answer (500) is split into 4 smaller circles, up to 2 levels deep. */
async function candidates(fetchFn, lang, center, radiusKm, wait, budget) {
  const found = new Map();
  const search = async (c, rKm, depth) => {
    if (budget.calls >= LIMITS.maxGeoCalls) return;
    budget.calls++;
    const hits = await geosearch(fetchFn, lang, c, rKm * 1000, { wait });
    for (const h of hits) if (!found.has(h.pageid)) found.set(h.pageid, h);
    if (hits.length >= 500 && depth < 2 && rKm > 1) {
      for (const [dx, dy] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) await search(offset(c, (dx * rKm) / 2, (dy * rKm) / 2), rKm * 0.75, depth + 1);
    }
  };
  for (const circle of coverCircles(center, radiusKm)) await search(circle.center, circle.radiusKm, 0);
  return [...found.values()]
    .map((h) => ({ ...h, distanceKm: distanceKm(center, { lat: h.lat, lon: h.lon }) }))
    .filter((h) => h.distanceKm <= radiusKm + 0.01)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, LIMITS.maxCandidates);
}

const sumViews = (pv) => Object.values(pv ?? {}).reduce((s, v) => s + (Number(v) || 0), 0);
const chunks = (arr, n) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));

/** All ranked sights for one place (already cut to maxPerPlace). */
export async function sightsForPlace(input, place, { fetchFn, log, wait = sleep }) {
  const lang = input.language;
  const center = parseLatLon(place) ?? (await resolvePlace(fetchFn, lang, place, { wait }));
  log.info(`${place}: centre ${center.lat.toFixed(5)},${center.lon.toFixed(5)}${center.title ? ` (${center.title})` : ""}`);
  const cands = await candidates(fetchFn, lang, center, input.radiusKm, wait, { calls: 0 });
  // the place's own article (the city itself) is never a sight of itself
  const pool = cands.filter((c) => c.title !== center.title);

  const details = new Map();
  for (const batch of chunks(pool.map((c) => c.pageid), 50)) {
    for (const p of await pageDetails(fetchFn, lang, batch, { wait })) details.set(p.pageid, p);
  }
  const qids = [...new Set([...details.values()].map((p) => p.pageprops?.wikibase_item).filter(Boolean))];
  const types = new Map();
  for (const batch of chunks(qids, 200)) {
    try {
      for (const [q, t] of await wikidataTypes(fetchFn, batch, { wait })) types.set(q, t);
    } catch (err) {
      log.warning(`Wikidata types unavailable for ${batch.length} items (${err.message}); they are marked "other".`);
    }
  }

  let rows = pool.map((c) => {
    const d = details.get(c.pageid) ?? {};
    const qid = d.pageprops?.wikibase_item ?? null;
    const t = (qid && types.get(qid)) ?? { instanceOf: [], heritage: [] };
    const category = classify(t.instanceOf);
    const views = sumViews(d.pageviews);
    return {
      title: c.title,
      pageid: c.pageid,
      description: d.description ?? null,
      category,
      isSight: isSight(category),
      heritage: t.heritage.length > 0,
      heritageDesignations: t.heritage,
      pageviews60d: views,
      avgDailyViews: Math.round((views / Math.max(1, Object.keys(d.pageviews ?? {}).length || 60)) * 10) / 10,
      latitude: c.lat,
      longitude: c.lon,
      distanceKm: Math.round(c.distanceKm * 100) / 100,
      wikipediaUrl: d.fullurl ?? `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(c.title.replace(/ /g, "_"))}`,
      wikidataId: qid,
      wikidataUrl: qid ? `https://www.wikidata.org/wiki/${qid}` : null,
      imageUrl: d.thumbnail?.source ?? null,
      imageFile: d.pageimage ? `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(d.pageimage)}` : null,
      instanceOf: t.instanceOf,
    };
  });
  if (input.onlySights) rows = rows.filter((r) => r.isSight);
  rows = rows.filter((r) => r.pageviews60d >= input.minPageviews);
  rows.sort((a, b) => b.pageviews60d - a.pageviews60d || a.distanceKm - b.distanceKm);
  rows = rows.slice(0, input.maxPerPlace);

  if (input.includeSummary) {
    for (const batch of chunks(rows.map((r) => r.pageid), 20)) {
      const ex = await introExtracts(fetchFn, lang, batch, { wait });
      for (const r of rows) if (ex.has(r.pageid)) r.summary = ex.get(r.pageid);
    }
  }
  return {
    center,
    considered: pool.length,
    items: rows.map((r, i) => ({ rank: i + 1, place, ...r, summary: r.summary ?? null, language: lang, license: LICENSE })),
  };
}

/** Runs all places. `push(item)` stores one result and returns false once the user's budget is spent. */
export async function runSights(input, { fetchFn = fetch, push, log = console, wait = sleep, status = async () => {} }) {
  const perPlace = [];
  let saved = 0;
  let stoppedByBudget = false;
  for (const [i, place] of input.places.entries()) {
    await status(`Ranking sights for ${place} (${i + 1} of ${input.places.length})`);
    let res;
    try {
      res = await sightsForPlace(input, place, { fetchFn, log, wait });
    } catch (err) {
      log.warning(`${place}: ${err.message}`);
      perPlace.push({ place, error: err.message });
      continue;
    }
    let n = 0;
    for (const item of res.items) {
      if (!(await push(item))) {
        stoppedByBudget = true;
        break;
      }
      n++;
    }
    saved += n;
    perPlace.push({ place, centre: [res.center.lat, res.center.lon], articlesConsidered: res.considered, saved: n });
    if (stoppedByBudget) break;
  }
  return { saved, stoppedByBudget, places: perPlace, license: LICENSE };
}
