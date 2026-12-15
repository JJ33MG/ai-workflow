// Core of the Actor, free of the Apify SDK so it can be tested with recorded responses:
// input -> route -> weekly index tiles (when configured) and/or Overpass per route chunk -> places in route order with
// their distance from the route.
import { categorize, resolveCategories } from "./categories.js";
import { chunkRoute, corridorBoxes, cumulative, decodePolyline, densify, fromGeoJson, fromGpx, haversine, parseLatLon, projectOnRoute, simplify, splitLine } from "./geo.js";
import { OVERPASS_ENDPOINTS, buildOverpassQuery, geocode, osrmRoute, overpass } from "./net.js";
import { INDEX_SOURCE, LIVE_SOURCE, cellId, cellsOfBox, coveredCells, loadManifest, readTiles, servedCategories } from "./tileIndex.js";

export const LIMITS = { maxWaypoints: 25, maxRouteKm: 3000, minBufferM: 25, maxBufferM: 5000, maxResults: 20_000 };
export const ATTRIBUTION = "© OpenStreetMap contributors, ODbL 1.0 (https://www.openstreetmap.org/copyright)";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export class InputError extends Error {}

/**
 * Normalises and validates the Actor input. Throws InputError with a message meant for the user. `env` supplies
 * INDEX_BASE_URL (set on the Actor by its owner, not by users): the public base URL of the weekly index.
 */
export function normaliseInput(raw = {}, env = {}) {
  // A route you pass yourself wins over waypoints (the waypoints field is prefilled in the Console form).
  const sources = ["encodedPolyline", "geoJson", "gpx", "waypoints"].filter((k) => {
    const v = raw[k];
    if (Array.isArray(v)) return v.length > 0;
    if (v && typeof v === "object") return Object.keys(v).length > 0;
    return typeof v === "string" ? v.trim().length > 0 : Boolean(v);
  });
  if (sources.length === 0) throw new InputError("Give the route: waypoints (place names or \"lat,lon\"), an encoded polyline, a GeoJSON LineString or GPX.");
  const explicit = sources.filter((s) => s !== "waypoints");
  if (explicit.length > 1) throw new InputError(`Give the route in one way only; you filled in: ${explicit.join(", ")}.`);
  const bufferM = Number(raw.maxDistanceFromRouteM ?? 1000);
  if (!Number.isFinite(bufferM) || bufferM < LIMITS.minBufferM || bufferM > LIMITS.maxBufferM) {
    throw new InputError(`maxDistanceFromRouteM must be between ${LIMITS.minBufferM} and ${LIMITS.maxBufferM} metres.`);
  }
  const maxResults = Math.floor(Number(raw.maxResults ?? 1000));
  if (!Number.isFinite(maxResults) || maxResults < 1 || maxResults > LIMITS.maxResults) throw new InputError(`maxResults must be between 1 and ${LIMITS.maxResults}.`);
  let categories;
  try {
    categories = resolveCategories(raw.categories ?? ["fuel", "ev_charging", "rest_area", "toilets"], raw.customTags ?? []);
  } catch (err) {
    throw new InputError(err.message);
  }
  if (sources[0] === "waypoints" && (!Array.isArray(raw.waypoints) || raw.waypoints.length < 2 || raw.waypoints.length > LIMITS.maxWaypoints)) {
    throw new InputError(`Give between 2 and ${LIMITS.maxWaypoints} waypoints.`);
  }
  const routing = raw.routing ?? "driving";
  if (!["driving", "straight"].includes(routing)) throw new InputError('routing must be "driving" or "straight".');
  return {
    source: sources[0],
    waypoints: raw.waypoints,
    encodedPolyline: raw.encodedPolyline,
    polylinePrecision: Number(raw.polylinePrecision ?? 5) === 6 ? 6 : 5,
    geoJson: raw.geoJson,
    gpx: raw.gpx,
    routing,
    osrmUrl: raw.osrmUrl || "https://router.project-osrm.org",
    overpassUrl: raw.overpassUrl || null,
    bufferM,
    maxResults,
    categories,
    includeAllTags: Boolean(raw.includeAllTags),
    liveData: Boolean(raw.liveData),
    indexBaseUrl: /^https?:\/\/\S+$/.test(String(env.INDEX_BASE_URL ?? "").trim()) ? String(env.INDEX_BASE_URL).trim().replace(/\/+$/, "") : null,
  };
}

/** Builds the route as [[lat, lon]] from the input; geocodes and routes waypoints when needed. */
export async function buildRoute(input, { fetchFn, log, wait = sleep }) {
  if (input.source === "encodedPolyline") return { points: decodePolyline(String(input.encodedPolyline).trim(), input.polylinePrecision), how: "encoded polyline" };
  if (input.source === "geoJson") return { points: fromGeoJson(input.geoJson), how: "GeoJSON" };
  if (input.source === "gpx") return { points: fromGpx(input.gpx), how: "GPX" };
  const stops = [];
  let geocoded = 0;
  for (const w of input.waypoints) {
    const ll = parseLatLon(w);
    if (ll) {
      stops.push(ll);
      continue;
    }
    if (geocoded++) await wait(1100); // Nominatim: at most 1 request per second
    const g = await geocode(fetchFn, String(w), { wait });
    log.info(`Waypoint "${w}" -> ${g.point.join(",")} (${g.label})`);
    stops.push(g.point);
  }
  if (input.routing === "straight") return { points: densify(stops, 2000), how: "straight lines between waypoints" };
  const r = await osrmRoute(fetchFn, stops, { baseUrl: input.osrmUrl, wait });
  return { points: r.points, how: `driving route via ${new URL(input.osrmUrl).host}` };
}

const pick = (tags, keys) => {
  for (const k of keys) if (tags[k]) return tags[k];
  return null;
};

/** One dataset item from an Overpass element or an index row. `meta`: { source, dataAsOf }. */
export function toItem(el, category, proj, includeAllTags, meta = { source: LIVE_SOURCE, dataAsOf: null }) {
  const tags = el.tags ?? {};
  const lat = el.lat ?? el.center?.lat;
  const lon = el.lon ?? el.center?.lon;
  const address = {
    street: tags["addr:street"] ?? null,
    houseNumber: tags["addr:housenumber"] ?? null,
    postcode: tags["addr:postcode"] ?? null,
    city: tags["addr:city"] ?? null,
    country: tags["addr:country"] ?? null,
  };
  return {
    name: pick(tags, ["name", "name:en", "brand", "operator"]),
    category,
    kmFromStart: Math.round(proj.along / 100) / 10,
    distanceFromRouteM: Math.round(proj.distance),
    latitude: lat,
    longitude: lon,
    brand: tags.brand ?? null,
    operator: tags.operator ?? null,
    openingHours: tags.opening_hours ?? null,
    website: pick(tags, ["website", "contact:website"]),
    phone: pick(tags, ["phone", "contact:phone"]),
    address: Object.values(address).some(Boolean) ? address : null,
    // the most asked-for details per category, when mapped
    fuelTypes: Object.keys(tags).filter((k) => k.startsWith("fuel:") && tags[k] === "yes").map((k) => k.slice(5)),
    chargingSockets: Object.keys(tags).filter((k) => /^socket:[^:]+$/.test(k)).map((k) => ({ type: k.slice(7), count: Number(tags[k]) || null, output: tags[`${k}:output`] ?? null })),
    hgv: tags.hgv ?? null,
    fee: tags.fee ?? null,
    wheelchair: tags.wheelchair ?? null,
    osmType: el.type,
    osmId: el.id,
    osmUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
    ...(includeAllTags ? { tags } : {}),
    source: meta.source,
    dataAsOf: meta.dataAsOf ?? null,
    attribution: ATTRIBUTION,
  };
}

/**
 * How the route is cut up for Overpass, from the corridor width: simplification tolerance, the padding of each box,
 * the length of route per box and per query ("part"). Each query stays small (a few boxes of a few km).
 */
export function queryPlan(bufferM) {
  const toleranceM = Math.min(500, Math.max(20, bufferM / 2));
  return {
    toleranceM,
    padM: bufferM + toleranceM + 25,
    boxM: Math.max(4000, bufferM * 3),
    partM: bufferM <= 1000 ? 30_000 : bufferM <= 2500 ? 20_000 : 12_000,
  };
}

export const MAX_SPLIT_DEPTH = 3;

const km = (m) => Math.round(m / 100) / 10;

/**
 * Runs the whole search. `push(item)` stores one result and returns false when the user's budget is spent.
 * With a weekly index (input.indexBaseUrl, not input.liveData) the built-in categories come from its tiles for every
 * part of the route the index covers; Overpass is asked only for what the index cannot serve (custom tags, parts
 * outside the index, tiles that failed). Without an index everything comes from Overpass, as before.
 * Overpass parts that keep failing are skipped and reported in the summary (`failedParts`); the run only fails when
 * nothing could be searched at all. Returns a summary for the key-value store.
 */
export async function runSearch(input, { fetchFn = fetch, push, log = console, wait = sleep, status = async () => {}, concurrency = 2, pauseMs = 500, deadlineMs = 25 * 60_000, now = Date.now, tileConcurrency = 4 } = {}) {
  const started = now();
  const route = await buildRoute(input, { fetchFn, log, wait });
  const routeKm = cumulative(route.points).at(-1) / 1000;
  if (routeKm > LIMITS.maxRouteKm) throw new InputError(`The route is ${Math.round(routeKm)} km; the limit is ${LIMITS.maxRouteKm} km per run. Split it into legs.`);
  log.info(`Route: ${route.points.length} points, ${routeKm.toFixed(1)} km (${route.how}).`);

  // Full-resolution geometry for distances; a simplified copy for the queries. Boxes are padded by the corridor width
  // plus the simplification tolerance, so they cover everything within the corridor of the full route.
  const cum = cumulative(route.points);
  const plan = queryPlan(input.bufferM);
  const simple = simplify(route.points, plan.toleranceM);
  const parts = chunkRoute(densify(simple, plan.boxM), plan.partM, 1000);
  const range = (points) => [km(projectOnRoute(points[0], route.points, cum).along), km(projectOnRoute(points.at(-1), route.points, cum).along)];

  const seen = new Map();
  const take = (elements, meta) => {
    for (const el of elements) {
      const lat = el.lat ?? el.center?.lat;
      const lon = el.lon ?? el.center?.lon;
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
      const key = `${el.type}/${el.id}`;
      if (seen.has(key)) continue;
      const category = categorize(el.tags, input.categories);
      if (!category) continue;
      const proj = projectOnRoute([lat, lon], route.points, cum);
      if (proj.distance > input.bufferM + 1) continue; // boxes and way centres reach outside the corridor
      seen.set(key, toItem(el, category, proj, input.includeAllTags, meta));
    }
  };

  // Which categories each part still needs from Overpass: all of them, unless the index serves them there.
  const need = parts.map(() => new Set(input.categories.map((c) => c.id)));
  const index = { used: false, tiles: 0, dataAsOf: null };
  if (input.indexBaseUrl && !input.liveData) {
    try {
      const manifest = await loadManifest(fetchFn, input.indexBaseUrl, { wait });
      const served = servedCategories(manifest, input.categories);
      if (!served.size) index.note = "none of the chosen categories is in the index";
      else {
        const covered = coveredCells(manifest);
        const cellBoxes = new Map(); // cell -> corridor boxes touching it (a cheap test before the exact distance)
        const partCells = parts.map((p) => {
          const cells = new Set();
          for (const box of corridorBoxes(p, plan.boxM, plan.padM)) {
            for (const c of cellsOfBox(box)) {
              cells.add(c);
              if (!cellBoxes.has(c)) cellBoxes.set(c, []);
              cellBoxes.get(c).push(box);
            }
          }
          return cells;
        });
        const toRead = new Set();
        parts.forEach((_, i) => {
          if (![...partCells[i]].every((c) => covered.has(c))) return; // (partly) outside the index: Overpass
          for (const id of served.keys()) need[i].delete(id);
          partCells[i].forEach((c) => toRead.add(c));
        });
        const groups = [...new Set(served.values())].sort();
        const wanted = [];
        for (const cell of [...toRead].sort()) for (const group of groups) if (manifest.tiles[group]?.[cell]) wanted.push({ group, cell });
        const meta = { source: INDEX_SOURCE, dataAsOf: manifest.dataAsOf };
        const inBox = (lat, lon) => (cellBoxes.get(cellId(lat, lon)) ?? []).some(([s, w, n, e]) => lat >= s && lat <= n && lon >= w && lon <= e);
        log.info(`Reading the weekly OpenStreetMap index (data as of ${manifest.dataAsOf}): ${wanted.length} tiles for ${toRead.size} map cells.`);
        await status(`Reading the weekly OpenStreetMap index: 0 of ${wanted.length} tiles`);
        const r = await readTiles(fetchFn, input.indexBaseUrl, manifest, wanted, {
          wait,
          concurrency: tileConcurrency,
          onElements: (els) => take(els.filter((el) => inBox(el.lat, el.lon)), meta),
          progress: (n) => status(`Reading the weekly OpenStreetMap index: ${n} of ${wanted.length} tiles, ${seen.size} places so far`),
        });
        if (r.failed.length) {
          log.warning?.(`${r.failed.length} index tiles could not be read; asking Overpass for those stretches. ${r.failed.map((f) => f.reason).slice(0, 3).join(" | ")}`);
          const bad = new Set(r.failed.map((f) => f.cell));
          parts.forEach((_, i) => {
            if ([...partCells[i]].some((c) => bad.has(c))) for (const id of served.keys()) need[i].add(id);
          });
        }
        Object.assign(index, { used: true, tiles: r.read, dataAsOf: manifest.dataAsOf, bytes: r.bytes, failedTiles: r.failed.length, categories: [...served.keys()] });
      }
    } catch (err) {
      index.note = `index not available, used live Overpass: ${err.message}`;
      log.warning?.(`Weekly OpenStreetMap index not available (${err.message}); using live Overpass instead.`);
    }
  } else index.note = input.liveData ? "liveData: live Overpass on request" : "no index configured";

  const jobs = parts.map((points, i) => ({ points, categories: input.categories.filter((c) => need[i].has(c.id)) })).filter((j) => j.categories.length);
  if (jobs.length) log.info(`Searching OpenStreetMap (live Overpass) in ${jobs.length} parts (route simplified to ${simple.length} points).`);
  const endpoints = [...new Set([...(input.overpassUrl ? [input.overpassUrl] : []), ...OVERPASS_ENDPOINTS])];

  let queries = 0;
  const countingFetch = (...args) => {
    queries++;
    return fetchFn(...args);
  };
  const state = { limit: Math.max(1, concurrency), next: 0, done: 0 };
  const onBusy = () => {
    if (state.limit > 1) {
      state.limit = 1;
      log.warning?.("Overpass is rate limiting us: continuing one query at a time.");
    }
  };

  // Returns { elements, osmBase, ok: answered queries, failed: [{ fromKm, toKm, reason }] } for one part; splits it when too heavy.
  async function searchPart(points, categories, depth) {
    const query = buildOverpassQuery(corridorBoxes(points, plan.boxM, plan.padM), categories);
    const only = categories.length < input.categories.length ? { categories: categories.map((c) => c.id) } : {};
    try {
      const elements = await overpass(countingFetch, query, { endpoints, wait, onBusy });
      return { elements, osmBase: elements.osmBase ?? null, ok: 1, failed: [] };
    } catch (err) {
      if (err.kind === "split" && depth < MAX_SPLIT_DEPTH) {
        log.info(`Overpass part too heavy (${err.message}); splitting it in two.`);
        const out = { elements: [], osmBase: null, ok: 0, failed: [] };
        for (const half of splitLine(points)) {
          const r = await searchPart(half, categories, depth + 1);
          out.elements.push(...r.elements);
          out.osmBase ??= r.osmBase;
          out.ok += r.ok;
          out.failed.push(...r.failed);
        }
        return out;
      }
      const [fromKm, toKm] = range(points);
      return { elements: [], osmBase: null, ok: 0, failed: [{ fromKm, toKm, reason: err.message, ...only }] };
    }
  }

  const failedParts = [];
  let answered = 0;
  async function worker(id) {
    while (state.next < jobs.length && id < state.limit) {
      const i = state.next++;
      if (now() - started > deadlineMs) {
        const [fromKm, toKm] = range(jobs[i].points);
        failedParts.push({ fromKm, toKm, reason: "not searched: the run's time limit for OpenStreetMap queries was reached" });
      } else {
        const r = await searchPart(jobs[i].points, jobs[i].categories, 0);
        take(r.elements, { source: LIVE_SOURCE, dataAsOf: r.osmBase });
        failedParts.push(...r.failed);
        answered += r.ok;
      }
      state.done++;
      await status(`Searching OpenStreetMap: ${state.done} of ${jobs.length} parts done, ${seen.size} places so far`);
      if (state.next < jobs.length) await wait(pauseMs); // be gentle with the public Overpass servers
    }
  }
  if (jobs.length) {
    await status(`Searching OpenStreetMap: 0 of ${jobs.length} parts done`);
    await Promise.all(Array.from({ length: Math.max(1, concurrency) }, (_, id) => worker(id)));
  }

  failedParts.sort((a, b) => a.fromKm - b.fromKm);
  if (failedParts.length && answered === 0 && !index.used) {
    const reasons = [...new Set(failedParts.map((f) => f.reason))].slice(0, 3).join(" | ");
    throw new Error(`OpenStreetMap (Overpass) did not answer for any part of the route, so nothing was saved or charged. Try again in a few minutes, or set your own Overpass endpoint (overpassUrl). Details: ${reasons}`);
  }
  let warning = null;
  if (failedParts.length) {
    const merged = [];
    for (const f of failedParts) {
      const last = merged.at(-1);
      if (last && f.fromKm <= last.toKm + 0.1) last.toKm = Math.max(last.toKm, f.toKm);
      else merged.push({ fromKm: f.fromKm, toKm: f.toKm });
    }
    const ranges = merged.map((f) => `km ${f.fromKm}-${f.toKm}`).join(", ");
    const partial = failedParts.every((f) => f.categories);
    const which = partial ? ` (only for ${[...new Set(failedParts.flatMap((f) => f.categories))].join(", ")}; the other categories came from the weekly index)` : "";
    warning = `Incomplete: OpenStreetMap (Overpass) did not answer for ${ranges}${which}; places there are missing. Run again for those stretches.`;
    log.warning?.(`${warning} Reasons: ${[...new Set(failedParts.map((f) => f.reason))].join(" | ")}`);
  }

  const items = [...seen.values()].sort((a, b) => a.kmFromStart - b.kmFromStart || a.distanceFromRouteM - b.distanceFromRouteM);
  let pushed = 0;
  let stoppedByBudget = false;
  for (const item of items.slice(0, input.maxResults)) {
    if (!(await push(item))) {
      stoppedByBudget = true;
      break;
    }
    pushed++;
  }
  const byCategory = {};
  for (const it of items.slice(0, pushed)) byCategory[it.category] = (byCategory[it.category] ?? 0) + 1;
  return {
    routeKm: Math.round(routeKm * 10) / 10,
    routeFrom: route.how,
    routeStart: route.points[0],
    routeEnd: route.points.at(-1),
    straightLineKm: Math.round(haversine(route.points[0], route.points.at(-1)) / 100) / 10,
    found: items.length,
    saved: pushed,
    stoppedByBudget,
    stoppedByMaxResults: items.length > input.maxResults && !stoppedByBudget,
    byCategory,
    complete: failedParts.length === 0,
    failedParts,
    warning,
    index,
    parts: jobs.length,
    queries,
    seconds: Math.round((now() - started) / 100) / 10,
    attribution: ATTRIBUTION,
  };
}
