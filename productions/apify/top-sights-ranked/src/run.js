// Core of the Actor, free of the Apify SDK so it can be tested with recorded responses:
// place -> Wikipedia articles around it -> 60-day pageviews + Wikidata type -> sights ranked by real interest.
import { HIERARCHY_CLASSES, classify, isSight } from "./classify.js";
import { geosearch, introExtracts, pageDetails, resolvePlace, wikidataTypes } from "./wiki.js";

export const LIMITS = { maxPlaces: 50, maxRadiusKm: 30, maxPerPlace: 500, maxCandidates: 1500, maxGeoCalls: 60 };
/** Requests in flight at once: a small number, as Wikimedia's API etiquette asks (the Query Service allows 5 per IP). */
export const CONCURRENCY = { wikipedia: 4, wikidata: 2 };
const WIKIDATA_BATCH = 50;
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
    includeUnclassified: raw.includeUnclassified ?? false,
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

/** Runs `fn` over `items` with at most `limit` calls at once; results keep the input order. */
export async function mapLimit(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

/**
 * Candidate articles within the radius; a full answer (500) is split into 4 smaller circles, up to 2 levels deep.
 * The circles of one level are searched in parallel.
 */
async function candidates(fetchFn, lang, center, radiusKm, wait) {
  const found = new Map();
  let calls = 0;
  let level = coverCircles(center, radiusKm).map((c) => ({ c: c.center, rKm: c.radiusKm, depth: 0 }));
  while (level.length) {
    const todo = level.slice(0, Math.max(0, LIMITS.maxGeoCalls - calls));
    calls += todo.length;
    const answers = await mapLimit(todo, CONCURRENCY.wikipedia, (s) => geosearch(fetchFn, lang, s.c, s.rKm * 1000, { wait }));
    level = [];
    todo.forEach((s, i) => {
      const hits = answers[i];
      for (const h of hits) if (!found.has(h.pageid)) found.set(h.pageid, h);
      if (hits.length >= 500 && s.depth < 2 && s.rKm > 1) {
        for (const [dx, dy] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) level.push({ c: offset(s.c, (dx * s.rKm) / 2, (dy * s.rKm) / 2), rKm: s.rKm * 0.75, depth: s.depth + 1 });
      }
    });
  }
  return [...found.values()]
    .map((h) => ({ ...h, distanceKm: distanceKm(center, { lat: h.lat, lon: h.lon }) }))
    .filter((h) => h.distanceKm <= radiusKm + 0.01)
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, LIMITS.maxCandidates);
}

const sumViews = (pv) => Object.values(pv ?? {}).reduce((s, v) => s + (Number(v) || 0), 0);
const chunks = (arr, n) => Array.from({ length: Math.ceil(arr.length / n) }, (_, i) => arr.slice(i * n, i * n + n));

const NO_TYPES = { instanceOf: [], heritage: [], classes: [], demolished: false };

/**
 * Wikidata types for a batch: the class hierarchy first; if that fails (timeout, overload), the direct P31 values.
 * After two failed hierarchy queries in a run the rest of the run asks direct values only, and after two failed direct
 * queries it stops asking, so a slow or unreachable Query Service cannot stall the run. Returns null without types.
 */
async function typesFor(fetchFn, qids, { wait, log, ctx }) {
  if (ctx.directFailures >= 2) return null;
  if (ctx.hierarchyFailures < 2) {
    try {
      return await wikidataTypes(fetchFn, qids, { wait, classes: HIERARCHY_CLASSES });
    } catch (err) {
      ctx.hierarchyFailures++;
      log.warning(`Wikidata class hierarchy unavailable for ${qids.length} items (${err.message}); using their direct types.`);
    }
  }
  try {
    return await wikidataTypes(fetchFn, qids, { wait, hierarchy: false, timeoutMs: 30_000, retries: 2 });
  } catch (err) {
    ctx.directFailures++;
    log.warning(`Wikidata types unavailable for ${qids.length} items (${err.message}); they are left unclassified ("other").`);
    return null;
  }
}

/** All ranked sights for one place (already cut to maxPerPlace). */
export async function sightsForPlace(input, place, { fetchFn, log, wait = sleep, ctx = { hierarchyFailures: 0, directFailures: 0 } }) {
  const lang = input.language;
  const center = parseLatLon(place) ?? (await resolvePlace(fetchFn, lang, place, { wait }));
  log.info(`${place}: centre ${center.lat.toFixed(5)},${center.lon.toFixed(5)}${center.title ? ` (${center.title})` : ""}`);
  const cands = await candidates(fetchFn, lang, center, input.radiusKm, wait);
  // the place's own article (the city itself) is never a sight of itself
  const pool = cands.filter((c) => c.title !== center.title);

  const details = new Map();
  const answers = await mapLimit(chunks(pool.map((c) => c.pageid), 50), CONCURRENCY.wikipedia, (batch) => pageDetails(fetchFn, lang, batch, { wait }));
  for (const pages of answers) for (const p of pages) details.set(p.pageid, p);

  // rank by pageviews first, then type only as many articles (most viewed first) as the top N needs
  const ranked = pool
    .map((c) => {
      const d = details.get(c.pageid) ?? {};
      return { c, d, qid: d.pageprops?.wikibase_item ?? null, views: sumViews(d.pageviews) };
    })
    .filter((r) => r.views >= input.minPageviews)
    .sort((a, b) => b.views - a.views || a.c.distanceKm - b.c.distanceKm);
  const types = new Map();
  const failed = new Set();
  const typeOf = (r) => (r.qid && types.get(r.qid)) || NO_TYPES;
  const decided = (r) => !r.qid || types.has(r.qid) || failed.has(r.qid);
  const keep = (r) => {
    const category = classify(typeOf(r).instanceOf, typeOf(r).classes);
    if (input.onlySights && typeOf(r).demolished) return false; // gone: a demolished building, a dissolved state
    return !input.onlySights || isSight(category) || (input.includeUnclassified && category === "other");
  };
  for (;;) {
    let kept = 0;
    let firstOpen = ranked.length;
    for (const [i, r] of ranked.entries()) {
      if (!decided(r)) {
        firstOpen = i;
        break;
      }
      if (keep(r)) kept++;
    }
    if (kept >= input.maxPerPlace || firstOpen >= ranked.length) break;
    const want = [...new Set(ranked.slice(firstOpen).filter((r) => !decided(r)).map((r) => r.qid))].slice(0, WIKIDATA_BATCH * CONCURRENCY.wikidata);
    await mapLimit(chunks(want, WIKIDATA_BATCH), CONCURRENCY.wikidata, async (batch) => {
      const got = await typesFor(fetchFn, batch, { wait, log, ctx });
      for (const q of batch) {
        if (got?.has(q)) types.set(q, got.get(q));
        else failed.add(q);
      }
    });
  }

  let rows = [];
  for (const r of ranked) {
    if (rows.length >= input.maxPerPlace) break;
    if (!decided(r) || !keep(r)) continue;
    const { c, d, qid, views } = r;
    const t = typeOf(r);
    const category = classify(t.instanceOf, t.classes);
    rows.push({
      title: c.title,
      pageid: c.pageid,
      description: d.description ?? null,
      category,
      isSight: isSight(category),
      demolished: !!t.demolished,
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
    });
  }

  if (input.includeSummary && rows.length) {
    const extracts = await mapLimit(chunks(rows.map((r) => r.pageid), 20), CONCURRENCY.wikipedia, (batch) => introExtracts(fetchFn, lang, batch, { wait }));
    for (const ex of extracts) for (const r of rows) if (ex.has(r.pageid)) r.summary = ex.get(r.pageid);
  }
  return {
    center,
    considered: pool.length,
    typed: types.size,
    items: rows.map((r, i) => ({ rank: i + 1, place, ...r, summary: r.summary ?? null, language: lang, license: LICENSE })),
  };
}

/** Runs all places. `push(item)` stores one result and returns false once the user's budget is spent. */
export async function runSights(input, { fetchFn = fetch, push, log = console, wait = sleep, status = async () => {} }) {
  const perPlace = [];
  let saved = 0;
  let stoppedByBudget = false;
  const ctx = { hierarchyFailures: 0, directFailures: 0 };
  for (const [i, place] of input.places.entries()) {
    await status(`Ranking sights for ${place} (${i + 1} of ${input.places.length})`);
    let res;
    try {
      res = await sightsForPlace(input, place, { fetchFn, log, wait, ctx });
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
    perPlace.push({ place, centre: [res.center.lat, res.center.lon], articlesConsidered: res.considered, articlesTyped: res.typed, saved: n });
    if (stoppedByBudget) break;
  }
  return { saved, stoppedByBudget, places: perPlace, license: LICENSE };
}
