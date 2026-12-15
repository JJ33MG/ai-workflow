// Network: polite HTTP with retries, Overpass queries, OSRM routing and Nominatim geocoding.
// Every function takes `fetchFn` so tests run on recorded fixtures without network.
import { selector } from "./categories.js";

export const USER_AGENT = "route-corridor-places/0.1 (Apify Actor; OpenStreetMap data, ODbL)";

export const OVERPASS_ENDPOINTS = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter"];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * fetch with a timeout and retries on network errors, 429 and 5xx (exponential backoff, honours Retry-After).
 * Returns the parsed JSON. Throws an Error with a readable message after the last attempt.
 */
export async function fetchJson(fetchFn, url, { method = "GET", body, headers = {}, timeoutMs = 120_000, retries = 3, wait = sleep } = {}) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetchFn(url, {
        method,
        body,
        headers: { "User-Agent": USER_AGENT, Accept: "application/json", ...headers },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.ok) return await res.json();
      const retryable = res.status === 429 || res.status >= 500;
      lastErr = new Error(`${new URL(url).host} answered HTTP ${res.status}`);
      if (!retryable) throw Object.assign(lastErr, { fatal: true });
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

/** Overpass QL for all wanted categories within `bufferM` of the line through `points` ([[lat, lon]]). */
export function buildOverpassQuery(points, bufferM, categories, timeoutS = 90) {
  const line = points.map(([lat, lon]) => `${lat.toFixed(6)},${lon.toFixed(6)}`).join(",");
  const parts = [];
  for (const c of categories) for (const f of c.filters) parts.push(`  nwr${selector(f)}(around:${Math.round(bufferM)},${line});`);
  return `[out:json][timeout:${timeoutS}];\n(\n${parts.join("\n")}\n);\nout center tags;`;
}

/** Runs one Overpass query, trying each endpoint in turn. Returns the `elements` array. */
export async function overpass(fetchFn, query, { endpoints = OVERPASS_ENDPOINTS, wait } = {}) {
  let lastErr;
  for (const endpoint of endpoints) {
    try {
      const data = await fetchJson(fetchFn, endpoint, {
        method: "POST",
        body: new URLSearchParams({ data: query }).toString(),
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        retries: 2,
        wait,
      });
      if (data?.remark && /runtime error|timed out|out of memory/i.test(data.remark)) throw new Error(`Overpass: ${data.remark}`);
      return data?.elements ?? [];
    } catch (err) {
      lastErr = err;
    }
  }
  throw new Error(`OpenStreetMap (Overpass) query failed on every server: ${lastErr?.message ?? "unknown error"}`);
}

/** Driving route through the waypoints via an OSRM server. Returns [[lat, lon]] and the distance in metres. */
export async function osrmRoute(fetchFn, waypoints, { baseUrl, profile = "driving", wait } = {}) {
  const coords = waypoints.map(([lat, lon]) => `${lon.toFixed(6)},${lat.toFixed(6)}`).join(";");
  const url = `${baseUrl.replace(/\/+$/, "")}/route/v1/${profile}/${coords}?overview=full&geometries=geojson&steps=false`;
  const data = await fetchJson(fetchFn, url, { retries: 2, timeoutMs: 60_000, wait });
  if (data?.code !== "Ok" || !data.routes?.length) throw new Error(`Routing failed: ${data?.message ?? data?.code ?? "no route found"}`);
  const r = data.routes[0];
  return { points: r.geometry.coordinates.map(([lon, lat]) => [lat, lon]), distanceM: r.distance };
}

/** Place name -> [lat, lon] with Nominatim (max 1 request per second, per its usage policy). */
export async function geocode(fetchFn, name, { baseUrl = "https://nominatim.openstreetmap.org", wait } = {}) {
  const url = `${baseUrl.replace(/\/+$/, "")}/search?format=jsonv2&limit=1&q=${encodeURIComponent(name)}`;
  const data = await fetchJson(fetchFn, url, { retries: 2, timeoutMs: 30_000, wait });
  const hit = Array.isArray(data) ? data[0] : null;
  if (!hit) throw new Error(`Place "${name}" was not found. Use "lat,lon" or a more precise name.`);
  return { point: [Number(hit.lat), Number(hit.lon)], label: hit.display_name };
}
