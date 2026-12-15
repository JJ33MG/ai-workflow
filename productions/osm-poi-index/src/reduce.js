// osmium export (GeoJSON text sequence) -> compact rows, one JSON object per line:
//   {"type":"node","id":123,"lat":50.1234567,"lon":4.1234567,"tags":{...all OSM tags...}}
// Only objects that match at least one category are kept. osmium writes a closed way twice (as a LineString with id
// "w<id>" and, when it forms a valid area, as a MultiPolygon with id "a<2*id>"); the area wins because its centroid is
// the better point. Areas built from multipolygon relations have id "a<2*id+1>".
import { createInterface } from "node:readline";
import { categoriesOf } from "./categories.js";
import { isClosed, representativePoint } from "./geometry.js";

const TYPES = { n: "node", w: "way", r: "relation" };

/** osmium --add-unique-id=type_id ids: "n1" -> node 1, "w5" -> way 5, "a10" -> way 5, "a11" -> relation 5. */
export function decodeId(id) {
  const m = /^([nwra])(\d+)$/.exec(String(id));
  if (!m) return null;
  const n = Number(m[2]);
  if (m[1] !== "a") return { type: TYPES[m[1]], id: n, area: false };
  return n % 2 === 0 ? { type: "way", id: n / 2, area: true } : { type: "relation", id: (n - 1) / 2, area: true };
}

const r7 = (x) => Math.round(x * 1e7) / 1e7;

/** One feature -> row or null (no category, no id, no geometry). */
export function featureToRow(feature, cfg) {
  const ref = decodeId(feature.id);
  if (!ref) return null;
  const tags = feature.properties ?? {};
  if (!categoriesOf(tags, cfg).length) return null;
  const p = representativePoint(feature.geometry);
  if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null;
  return { type: ref.type, id: ref.id, lat: r7(p[1]), lon: r7(p[0]), tags };
}

/**
 * Reads GeoJSON-seq lines (with or without the RS record separator) from `input` and calls `emit(row)` per kept
 * object (awaited, so it can apply backpressure). Returns { features, rows, bbox: [w, s, e, n] | null }.
 */
export async function reduceStream(input, cfg, emit) {
  const pendingClosed = new Map(); // way id -> row from its closed LineString, replaced by its area if one follows
  const stats = { features: 0, rows: 0, bbox: null };
  const out = async (row) => {
    stats.rows++;
    const b = stats.bbox ?? [row.lon, row.lat, row.lon, row.lat];
    stats.bbox = [Math.min(b[0], row.lon), Math.min(b[1], row.lat), Math.max(b[2], row.lon), Math.max(b[3], row.lat)];
    await emit(row);
  };
  const rl = createInterface({ input, crlfDelay: Infinity });
  for await (const raw of rl) {
    const line = raw.replace(/^\x1e/, "").trim();
    if (!line) continue;
    let feature;
    try {
      feature = JSON.parse(line);
    } catch (err) {
      throw new Error(`Bad GeoJSON-seq line ${stats.features + 1}: ${err.message}`);
    }
    stats.features++;
    const row = featureToRow(feature, cfg);
    if (!row) continue;
    const ref = decodeId(feature.id);
    if (ref.type === "way" && !ref.area && feature.geometry?.type === "LineString" && isClosed(feature.geometry.coordinates)) {
      pendingClosed.set(row.id, row);
      continue;
    }
    if (ref.type === "way" && ref.area) pendingClosed.delete(row.id);
    await out(row);
  }
  for (const row of pendingClosed.values()) await out(row);
  return stats;
}
