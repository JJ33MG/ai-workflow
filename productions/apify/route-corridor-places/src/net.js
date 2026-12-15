// Network: polite HTTP with retries, Overpass queries, OSRM routing and Nominatim geocoding.
// Every function takes `fetchFn` so tests run on recorded fixtures without network.
import { selector } from "./categories.js";

export const USER_AGENT = "route-corridor-places/0.2 (https://apify.com/waypoint-data/route-corridor-places; Apify Actor; OpenStreetMap data, ODbL)";

// Public Overpass instances, tried in this order (OSM wiki "Overpass API" public instances list). A user endpoint goes first.
export const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Reads a response body as text (fixtures and odd servers may only offer json()). */
async function bodyText(res) {
  if (typeof res.text === "function") return res.text();
  return JSON.stringify(await res.json());
}

/** First line of an HTML/XML error page, without tags, for messages. */
const snippet = (text) => String(text).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160);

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
      if (res.ok) {
        const text = await bodyText(res);
        try {
          return JSON.parse(text);
        } catch {
          throw Object.assign(new Error(`${new URL(url).host} did not answer with JSON: ${snippet(text) || "empty answer"}`), { fatal: true });
        }
      }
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

const SAFE_VALUE = /^[A-Za-z0-9_:.-]+$/;

/**
 * Tag selectors for the wanted categories. Exact key=value filters on the same key are merged into one regex
 * (["amenity"~"^(fuel|toilets)$"]) so every box costs as few statements as possible; results are re-categorised locally.
 */
export function overpassSelectors(categories) {
  const merged = new Map();
  const out = [];
  for (const c of categories) {
    for (const f of c.filters) {
      const [key, value, extra] = f;
      if (typeof value === "string" && !value.startsWith("^") && !extra && SAFE_VALUE.test(value) && !value.includes(".")) {
        if (!merged.has(key)) merged.set(key, new Set());
        merged.get(key).add(value);
      } else {
        const sel = selector(f);
        if (!out.includes(sel)) out.push(sel);
      }
    }
  }
  const sels = [];
  for (const [key, values] of merged) {
    const v = [...values];
    sels.push(v.length === 1 ? selector([key, v[0]]) : selector([key, `^(${v.join("|")})$`]));
  }
  return [...sels, ...out];
}

/** Default memory cap per query (64 MiB): small queries get a slot sooner on busy servers. */
export const OVERPASS_MAXSIZE = 64 * 1024 * 1024;

/**
 * Overpass QL for all wanted categories inside the given boxes ([south, west, north, east] in degrees).
 * Plain bbox filters only: `around:` on a long line is very expensive server-side. Distances are checked locally.
 */
export function buildOverpassQuery(boxes, categories, { timeoutS = 25, maxsize = OVERPASS_MAXSIZE } = {}) {
  const sels = overpassSelectors(categories);
  const f = (x) => x.toFixed(5);
  const lines = [];
  for (const [s, w, n, e] of boxes) {
    const bb = `(${f(s)},${f(w)},${f(n)},${f(e)})`;
    for (const sel of sels) lines.push(`  nwr${sel}${bb};`);
  }
  return `[out:json][timeout:${timeoutS}][maxsize:${maxsize}];\n(\n${lines.join("\n")}\n);\nout center tags qt;`;
}

/** An Overpass failure with a kind: "split" (query too big: timeout/memory), "busy" (rate limited/overloaded), "network", "bad" (bad request). */
export class OverpassError extends Error {
  constructor(kind, message) {
    super(message);
    this.kind = kind;
  }
}

/** The error text in an Overpass XML/HTML error document: <remark> (XML) or the <p>…Error</strong>: … </p> lines (HTML). */
export function overpassErrorText(text) {
  const t = String(text);
  const remark = /<remark>\s*([\s\S]*?)\s*<\/remark>/i.exec(t);
  if (remark) return snippet(remark[1]);
  const errs = [...t.matchAll(/<p>\s*<strong[^>]*>\s*Error\s*<\/strong>\s*:?\s*([\s\S]*?)<\/p>/gi)].map((m) => snippet(m[1]));
  if (errs.length) return errs.join(" ");
  return snippet(t) || "empty answer";
}

/** Sorts an Overpass error message (and HTTP status) into what to do about it. */
export function classifyOverpass(message, status = 200) {
  const m = String(message);
  if (status === 429 || status === 503 || status === 504 || /rate_limited|too many requests|dispatcher|too busy/i.test(m)) return "busy";
  if (/timed out|out of memory|maxsize/i.test(m)) return "split";
  if (status === 400) return "bad";
  return "busy";
}

/**
 * One Overpass query on one server. Returns the `elements` array (with `osmBase`, the server's data timestamp) or
 * throws an OverpassError.
 * The body is read as text: on errors Overpass answers XML/HTML (also with HTTP 200), never JSON.
 */
export async function overpassOnce(fetchFn, endpoint, query, { timeoutMs = 40_000 } = {}) {
  const host = (() => {
    try {
      return new URL(endpoint).host;
    } catch {
      return endpoint;
    }
  })();
  let res;
  let text;
  try {
    res = await fetchFn(endpoint, {
      method: "POST",
      body: new URLSearchParams({ data: query }).toString(),
      headers: { "User-Agent": USER_AGENT, Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    text = await bodyText(res);
  } catch (err) {
    const timedOut = err?.name === "TimeoutError" || err?.name === "AbortError";
    throw new OverpassError("network", `${host}: ${timedOut ? "no answer in time" : err?.message ?? "network error"}`);
  }
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {}
  if (!res.ok || !data) {
    const msg = data?.remark ?? overpassErrorText(text);
    const kind = classifyOverpass(msg, res.ok ? 200 : res.status);
    const err = new OverpassError(kind, `${host}${res.ok ? "" : ` HTTP ${res.status}`}: ${msg}`);
    const ra = Number(res.headers?.get?.("retry-after"));
    if (Number.isFinite(ra) && ra > 0) err.retryAfterS = ra;
    throw err;
  }
  // JSON with a runtime error remark: the element list is incomplete, so it cannot be used.
  if (data.remark && /runtime error|timed out|out of memory|error/i.test(data.remark)) {
    throw new OverpassError(classifyOverpass(data.remark), `${host}: ${snippet(data.remark)}`);
  }
  const elements = data.elements ?? [];
  elements.osmBase = data.osm3s?.timestamp_osm_base ?? null; // how fresh the server's copy of OpenStreetMap is
  return elements;
}

/**
 * Runs one Overpass query, trying the servers in order. A busy/rate-limited or unreachable server is skipped (with a
 * short backoff and jitter); after `rounds` passes over all servers it gives up. A "split" or "bad" error is thrown at
 * once (the caller splits the query). `onBusy` is told about rate limiting so the caller can lower its concurrency.
 */
export async function overpass(fetchFn, query, { endpoints = OVERPASS_ENDPOINTS, wait = sleep, rounds = 2, timeoutMs, onBusy = () => {}, random = Math.random } = {}) {
  let lastErr;
  for (let round = 0; round < rounds; round++) {
    for (const [i, endpoint] of endpoints.entries()) {
      try {
        return await overpassOnce(fetchFn, endpoint, query, { timeoutMs });
      } catch (err) {
        if (!(err instanceof OverpassError)) throw err;
        if (err.kind === "split" || err.kind === "bad") throw err;
        lastErr = err;
        if (err.kind === "busy") onBusy(err);
        const last = round === rounds - 1 && i === endpoints.length - 1;
        if (!last) {
          const base = err.retryAfterS ? Math.min(err.retryAfterS, 30) * 1000 : 1000 * 2 ** round;
          await wait(base * (0.5 + random()));
        }
      }
    }
  }
  throw new OverpassError(lastErr?.kind ?? "busy", `every OpenStreetMap (Overpass) server failed; last: ${lastErr?.message ?? "unknown error"}`);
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
