// Geometry helpers: route parsing (polyline, GeoJSON, GPX, "lat,lon"), distances, projection onto a route,
// simplification and splitting a route into chunks for Overpass queries. No network, no dependencies.

const R = 6371008.8; // mean Earth radius in metres
const rad = (d) => (d * Math.PI) / 180;

/** Great-circle distance in metres between [lat, lon] points. */
export function haversine(a, b) {
  const dLat = rad(b[0] - a[0]);
  const dLon = rad(b[1] - a[1]);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(s)));
}

export function isLatLon(p) {
  return Array.isArray(p) && p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180;
}

/** "50.85,4.35" or "50.85, 4.35" -> [50.85, 4.35]; anything else -> null (treated as a place name). */
export function parseLatLon(text) {
  const m = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/.exec(String(text));
  if (!m) return null;
  const p = [Number(m[1]), Number(m[2])];
  return isLatLon(p) ? p : null;
}

/** Google encoded polyline (precision 5, or 6 for OSRM/Valhalla polyline6) -> [[lat, lon], ...]. */
export function decodePolyline(str, precision = 5) {
  const factor = 10 ** precision;
  const out = [];
  let index = 0;
  let lat = 0;
  let lon = 0;
  while (index < str.length) {
    for (const which of [0, 1]) {
      let result = 0;
      let shift = 0;
      let byte;
      do {
        if (index >= str.length) throw new Error("Encoded polyline is cut off or invalid.");
        byte = str.charCodeAt(index++) - 63;
        result |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20);
      const delta = result & 1 ? ~(result >> 1) : result >> 1;
      if (which === 0) lat += delta;
      else lon += delta;
    }
    out.push([lat / factor, lon / factor]);
  }
  if (!out.every(isLatLon)) throw new Error("Encoded polyline decodes to invalid coordinates (wrong precision?).");
  return out;
}

/** Encode [[lat, lon]] as a precision-5 polyline (used in tests and for the run summary). */
export function encodePolyline(points, precision = 5) {
  const factor = 10 ** precision;
  let out = "";
  let pLat = 0;
  let pLon = 0;
  const enc = (v) => {
    let n = v < 0 ? ~(v << 1) : v << 1;
    let s = "";
    while (n >= 0x20) {
      s += String.fromCharCode((0x20 | (n & 0x1f)) + 63);
      n >>= 5;
    }
    return s + String.fromCharCode(n + 63);
  };
  for (const [lat, lon] of points) {
    const a = Math.round(lat * factor);
    const b = Math.round(lon * factor);
    out += enc(a - pLat) + enc(b - pLon);
    pLat = a;
    pLon = b;
  }
  return out;
}

/** GeoJSON LineString / MultiLineString / Feature / FeatureCollection ([lon, lat] order) -> [[lat, lon], ...]. */
export function fromGeoJson(input) {
  const g = typeof input === "string" ? JSON.parse(input) : input;
  const lines = [];
  const walk = (o) => {
    if (!o || typeof o !== "object") return;
    if (o.type === "FeatureCollection") o.features?.forEach(walk);
    else if (o.type === "Feature") walk(o.geometry);
    else if (o.type === "LineString") lines.push(o.coordinates);
    else if (o.type === "MultiLineString") lines.push(...o.coordinates);
  };
  walk(g);
  const pts = lines.flat().map((c) => [Number(c[1]), Number(c[0])]);
  if (pts.length < 2 || !pts.every(isLatLon)) throw new Error("GeoJSON must hold a LineString with at least 2 valid [lon, lat] points.");
  return pts;
}

/** GPX text -> track points (trkpt), else route points (rtept). */
export function fromGpx(text) {
  const grab = (tag) => [...String(text).matchAll(new RegExp(`<${tag}\\b([^>]*)>`, "g"))].map((m) => {
    const lat = /\blat\s*=\s*["']([^"']+)["']/.exec(m[1]);
    const lon = /\blon\s*=\s*["']([^"']+)["']/.exec(m[1]);
    return lat && lon ? [Number(lat[1]), Number(lon[1])] : null;
  }).filter(isLatLon);
  const pts = grab("trkpt").length >= 2 ? grab("trkpt") : grab("rtept");
  if (pts.length < 2) throw new Error("GPX holds no track (trkpt) or route (rtept) with at least 2 points.");
  return pts;
}

/** Cumulative distance in metres at every vertex. */
export function cumulative(points) {
  const cum = [0];
  for (let i = 1; i < points.length; i++) cum.push(cum[i - 1] + haversine(points[i - 1], points[i]));
  return cum;
}

// Local equirectangular projection around a reference latitude: good to well under 1% over a few km.
function toXY(p, lat0) {
  return [rad(p[1]) * R * Math.cos(rad(lat0)), rad(p[0]) * R];
}

/**
 * Closest point of the route to `p`: distance from the route (m) and distance along the route from its start (m).
 * `cum` is cumulative(points). Linear scan; fine for routes up to tens of thousands of points.
 */
export function projectOnRoute(p, points, cum) {
  let best = { distance: Infinity, along: 0 };
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    // cheap reject: the segment cannot be closer than the best so far
    const lat0 = (a[0] + b[0]) / 2;
    const [ax, ay] = toXY(a, lat0);
    const [bx, by] = toXY(b, lat0);
    const [px, py] = toXY(p, lat0);
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
    const cx = ax + t * dx;
    const cy = ay + t * dy;
    const d = Math.hypot(px - cx, py - cy);
    if (d < best.distance) best = { distance: d, along: cum[i - 1] + t * (cum[i] - cum[i - 1]) };
  }
  return best;
}

/** Douglas-Peucker simplification with a tolerance in metres; keeps first and last point. */
export function simplify(points, toleranceM) {
  if (points.length <= 2) return points.slice();
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [s, e] = stack.pop();
    let maxD = -1;
    let idx = -1;
    const seg = [points[s], points[e]];
    const segCum = [0, haversine(points[s], points[e])];
    for (let i = s + 1; i < e; i++) {
      const d = projectOnRoute(points[i], seg, segCum).distance;
      if (d > maxD) {
        maxD = d;
        idx = i;
      }
    }
    if (maxD > toleranceM && idx > 0) {
      keep[idx] = 1;
      stack.push([s, idx], [idx, e]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

/** Splits a route into consecutive chunks of at most `maxLengthM` metres and `maxPoints` points (chunks share ends). */
export function chunkRoute(points, maxLengthM, maxPoints = 120) {
  const chunks = [];
  let cur = [points[0]];
  let len = 0;
  for (let i = 1; i < points.length; i++) {
    const step = haversine(points[i - 1], points[i]);
    if (cur.length > 1 && (len + step > maxLengthM || cur.length >= maxPoints)) {
      chunks.push(cur);
      cur = [points[i - 1]];
      len = 0;
    }
    cur.push(points[i]);
    len += step;
  }
  if (cur.length > 1) chunks.push(cur);
  return chunks;
}

/** Inserts points so that no segment is longer than `maxStepM` (straight-line routes between far waypoints). */
export function densify(points, maxStepM) {
  const out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const n = Math.ceil(haversine(a, b) / maxStepM);
    for (let k = 1; k < n; k++) out.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
    out.push(b);
  }
  return out;
}

/**
 * Small boxes ([south, west, north, east] in degrees) that together cover every point within `padM` metres of the
 * line: one box per stretch of about `stretchM` metres. Many small boxes are far cheaper for Overpass than one big box
 * or an `around:` filter on the whole line.
 */
export function corridorBoxes(points, stretchM, padM) {
  const line = densify(points, stretchM);
  const boxes = [];
  let cur = [line[0]];
  let len = 0;
  const flush = () => {
    let [s, w, n, e] = [90, 180, -90, -180];
    for (const [lat, lon] of cur) {
      s = Math.min(s, lat);
      n = Math.max(n, lat);
      w = Math.min(w, lon);
      e = Math.max(e, lon);
    }
    const dLat = padM / 111_320;
    const maxAbsLat = Math.min(89, Math.max(Math.abs(s), Math.abs(n)) + dLat);
    const dLon = padM / (111_320 * Math.cos(rad(maxAbsLat)));
    boxes.push([Math.max(-90, s - dLat), Math.max(-180, w - dLon), Math.min(90, n + dLat), Math.min(180, e + dLon)]);
  };
  for (let i = 1; i < line.length; i++) {
    const step = haversine(line[i - 1], line[i]);
    if (cur.length > 1 && len + step > stretchM) {
      flush();
      cur = [line[i - 1]];
      len = 0;
    }
    cur.push(line[i]);
    len += step;
  }
  if (cur.length > 1 || boxes.length === 0) flush();
  return boxes;
}

/** Splits a line into two halves of about equal length (they share the middle point). */
export function splitLine(points) {
  const total = cumulative(points).at(-1);
  const pts = total > 0 ? densify(points, total / 8) : [points[0], points[0], points.at(-1)];
  const cum = cumulative(pts);
  const half = cum.at(-1) / 2;
  let k = cum.findIndex((c) => c >= half);
  k = Math.min(Math.max(k, 1), pts.length - 2);
  return [pts.slice(0, k + 1), pts.slice(k)];
}
