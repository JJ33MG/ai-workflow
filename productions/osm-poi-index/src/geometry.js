// One representative point per GeoJSON geometry (osmium export output): the point itself, the area centroid of a
// polygon (holes subtracted, all parts of a multipolygon weighted by area), the middle along the length of a line.

const rad = (d) => (d * Math.PI) / 180;

function bboxCenter(coords) {
  let [w, s, e, n] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of coords) {
    w = Math.min(w, x);
    e = Math.max(e, x);
    s = Math.min(s, y);
    n = Math.max(n, y);
  }
  return [(w + e) / 2, (s + n) / 2];
}

// Signed area and first moments of a ring in a local projection (x scaled by cos(lat0)), so the result is a true
// centroid on the ground at the scale of a POI; converted back to degrees afterwards.
function ringMoments(ring, lat0) {
  const k = Math.cos(rad(lat0));
  let a = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const x0 = ring[i][0] * k;
    const y0 = ring[i][1];
    const x1 = ring[i + 1][0] * k;
    const y1 = ring[i + 1][1];
    const cross = x0 * y1 - x1 * y0;
    a += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  return { a: a / 2, cx: cx / 6, cy: cy / 6, k };
}

/** Centroid of a list of polygons (each [outer, ...holes]); null when the total area is ~0. */
function polygonsCentroid(polys) {
  const lat0 = bboxCenter(polys.flat(2))[1];
  let A = 0;
  let X = 0;
  let Y = 0;
  let k = 1;
  for (const rings of polys) {
    rings.forEach((ring, i) => {
      const m = ringMoments(ring, lat0);
      k = m.k;
      // outer rings count positive, holes negative, whatever their winding
      const sign = (i === 0 ? 1 : -1) * Math.sign(m.a || 1);
      A += sign * m.a;
      X += sign * m.cx;
      Y += sign * m.cy;
    });
  }
  if (!(Math.abs(A) > 1e-14)) return null;
  return [X / A / k, Y / A];
}

function lineMiddle(coords) {
  if (coords.length === 1) return coords[0];
  const seg = [];
  let total = 0;
  for (let i = 1; i < coords.length; i++) {
    const k = Math.cos(rad((coords[i][1] + coords[i - 1][1]) / 2));
    const d = Math.hypot((coords[i][0] - coords[i - 1][0]) * k, coords[i][1] - coords[i - 1][1]);
    seg.push(d);
    total += d;
  }
  if (total === 0) return coords[0];
  let half = total / 2;
  for (let i = 0; i < seg.length; i++) {
    if (half <= seg[i] || i === seg.length - 1) {
      const t = seg[i] === 0 ? 0 : Math.min(1, half / seg[i]);
      return [coords[i][0] + t * (coords[i + 1][0] - coords[i][0]), coords[i][1] + t * (coords[i + 1][1] - coords[i][1])];
    }
    half -= seg[i];
  }
  return coords.at(-1);
}

export const isClosed = (coords) => coords.length >= 4 && coords[0][0] === coords.at(-1)[0] && coords[0][1] === coords.at(-1)[1];

/** [lon, lat] of a representative point, or null for an empty/unknown geometry. */
export function representativePoint(geometry) {
  if (!geometry) return null;
  const c = geometry.coordinates;
  switch (geometry.type) {
    case "Point":
      return c;
    case "LineString":
      if (isClosed(c)) return polygonsCentroid([[c]]) ?? bboxCenter(c);
      return lineMiddle(c);
    case "MultiLineString":
      return c.length ? lineMiddle(c.flat()) : null;
    case "Polygon":
      return polygonsCentroid([c]) ?? bboxCenter(c.flat());
    case "MultiPolygon":
      return polygonsCentroid(c) ?? bboxCenter(c.flat(2));
    case "MultiPoint":
      return c.length ? bboxCenter(c) : null;
    default:
      return null;
  }
}
