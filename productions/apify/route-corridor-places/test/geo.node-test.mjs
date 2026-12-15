import assert from "node:assert/strict";
import { test } from "node:test";
import { chunkRoute, cumulative, decodePolyline, densify, encodePolyline, fromGeoJson, fromGpx, haversine, parseLatLon, projectOnRoute, simplify } from "../src/geo.js";

test("decodes Google's documented example polyline", () => {
  const pts = decodePolyline("_p~iF~ps|U_ulLnnqC_mqNvxq`@");
  assert.deepEqual(pts, [[38.5, -120.2], [40.7, -120.95], [43.252, -126.453]]);
  assert.equal(encodePolyline(pts), "_p~iF~ps|U_ulLnnqC_mqNvxq`@");
});

test("polyline6 and broken polylines", () => {
  const pts = [[50.846612, 4.399912], [50.879811, 4.700523]];
  assert.deepEqual(decodePolyline(encodePolyline(pts, 6), 6), pts);
  assert.throws(() => decodePolyline("_p~iF~ps|U_"), /cut off|invalid/);
});

test("haversine: Brussels to Paris is about 264 km", () => {
  const d = haversine([50.8467, 4.3525], [48.8566, 2.3522]);
  assert.ok(d > 262_000 && d < 266_000, String(d));
});

test("projection gives distance from the route and km along it", () => {
  const route = [[50, 4], [50, 5]]; // about 71.5 km west to east
  const cum = cumulative(route);
  const p = projectOnRoute([50.009, 4.5], route, cum); // ~1 km north of the middle
  assert.ok(Math.abs(p.distance - 1000) < 15, String(p.distance));
  assert.ok(Math.abs(p.along - cum[1] / 2) < 100, String(p.along));
  const beyond = projectOnRoute([50, 5.1], route, cum);
  assert.ok(Math.abs(beyond.along - cum[1]) < 1);
});

test("parses lat,lon text and rejects names", () => {
  assert.deepEqual(parseLatLon("45.764, 4.8357"), [45.764, 4.8357]);
  assert.deepEqual(parseLatLon("-33.9;18.4"), [-33.9, 18.4]);
  assert.equal(parseLatLon("Lyon, France"), null);
  assert.equal(parseLatLon("95,10"), null);
});

test("GeoJSON and GPX routes", () => {
  assert.deepEqual(fromGeoJson({ type: "Feature", geometry: { type: "LineString", coordinates: [[4, 50], [5, 51]] } }), [[50, 4], [51, 5]]);
  assert.throws(() => fromGeoJson({ type: "Point", coordinates: [4, 50] }), /LineString/);
  const gpx = `<gpx><trk><trkseg><trkpt lat="50.1" lon="4.1"><ele>1</ele></trkpt><trkpt lon='4.2' lat='50.2'/></trkseg></trk></gpx>`;
  assert.deepEqual(fromGpx(gpx), [[50.1, 4.1], [50.2, 4.2]]);
  assert.deepEqual(fromGpx(`<rte><rtept lat="1" lon="2"/><rtept lat="3" lon="4"/></rte>`), [[1, 2], [3, 4]]);
  assert.throws(() => fromGpx("<gpx/>"), /no track/);
});

test("simplify keeps the shape, chunking keeps every piece short and connected", () => {
  const line = densify([[50, 4], [50, 6], [51, 6]], 500);
  assert.ok(line.length > 300);
  const s = simplify(line, 50);
  assert.ok(s.length <= 5, String(s.length));
  assert.deepEqual(s[0], [50, 4]);
  assert.deepEqual(s.at(-1), [51, 6]);
  const chunks = chunkRoute(line, 40_000, 100);
  for (const c of chunks) assert.ok(cumulative(c).at(-1) <= 40_600 && c.length <= 100);
  for (let i = 1; i < chunks.length; i++) assert.deepEqual(chunks[i][0], chunks[i - 1].at(-1));
});
