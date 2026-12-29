// The brain map as a pixel island at dusk: the town hall in the middle is the brain, every business is a
// building on a path from it, the agents that work walk the paths as little people. Window light shows the
// live state (warm = live, blue = test, amber = waiting, red = problem, dark = not started). Drawn on a
// 448×300 canvas once per data refresh; each frame only redraws the moving bits (people, lights, water,
// signs) over the cached picture, and repaints a building over a person who walks behind it.

const W = 448, H = 300, N = 22, OX = 224, OY = 58;
const OL = "#191526";
const GLASS = { warm: "#ffcf5a", blue: "#8cc8f2", amber: "#ffb45a", red: "#ff6b5a", off: "#3a3550" };
const GLOW = { warm: "255,205,110", blue: "120,190,255", amber: "255,170,90", red: "255,90,80" };

// Footprints on the 22×22 grid: [gx, gy, width, depth].
export const FOOTPRINT = {
  hall: [9, 9, 3, 3],
  jij: [4, 1, 2, 2],
  whatif: [1, 6, 2, 2],
  roamgem: [1, 11, 4, 2],
  books: [2, 16, 2, 2],
  sticks: [7, 15, 2, 2],
  games: [10, 17, 2, 2],
  clips: [13, 15, 3, 2],
  blackbox: [18, 16, 2, 3],
  copy: [17, 11, 2, 2],
  bank: [16, 6, 2, 2],
  depot: [18, 1, 3, 2],
  ebay: [14, 2, 2, 2],
  etsy: [10, 2, 2, 3],
};
// Free plots for buildings without a hand-drawn one (a business added later, the idea lab): first come, first served.
// Each keeps a tile of grass around it so the paths can reach it.
export const PLOTS = [[14, 8, 2, 2], [5, 13, 2, 2], [6, 4, 2, 2], [14, 12, 2, 2], [20, 5, 2, 2], [5, 8, 2, 2], [2, 3, 2, 2], [1, 1, 2, 2], [2, 19, 2, 2], [20, 9, 2, 2]];
/** Footprints of what the model shows: hand-drawn buildings that exist, plus a free plot for each extra one. */
export function footprints(model) {
  return layoutIsland(model).fp;
}

// Name tags: an estimate of their size on the canvas (canvas pixels), so no two tags overlap. A tag is the name, plus
// "GESLOTEN" / "GEPARKEERD" / "GEPAUZEERD" for a closed business.
const TAG_TEXT = { hall: "Stadhuis", jij: "Jij", whatif: "What If", roamgem: "RoamGem", books: "Kleurboeken", sticks: "The Sticks", games: "Games", clips: "Clipping", blackbox: "Bad Endings", copy: "Copy-trade", bank: "Beleggen", depot: "Dropshipping", ebay: "eBay", etsy: "Etsy-winkel" };
const CH = 5, TAG_PAD = 16, TAG_H = 13;
export function tagBox([x, y], text, closed, up) {
  const w = text.length * CH + TAG_PAD + (closed ? closed.length * 4.6 + 8 : 0);
  return [x - w / 2, up ? y - TAG_H : y, x + w / 2, up ? y : y + TAG_H];
}
const overlaps = (a, b) => a[0] < b[2] + 2 && b[0] < a[2] + 2 && a[1] < b[3] + 1 && b[1] < a[3] + 1;
const cornerOf = ([gx, gy, w, d], dy = 3) => { const p = iso(gx + w, gy + d); return [p[0], p[1] + dy]; };
const topOf = ([gx, gy, w, d], z = 30) => iso(gx + w / 2, gy + d / 2, z);

/**
 * Where everything goes: footprints, and for each building where its name tag sits and whether it hangs above that
 * point. Hand-drawn buildings keep their place; each extra one (a business added later, the idea lab) gets the first
 * free plot where its tag overlaps no other tag. Pure, so the guard test checks it for every business.
 */
export function layoutIsland(model) {
  const B = model.buildings, fp = {}, anchors = {}, above = new Set(), boxes = [];
  for (const [k, v] of Object.entries(FOOTPRINT)) if (B[k] || k === "hall" || k === "jij") fp[k] = v;
  const HAND = {
    hall: [[iso(10.5, 10.5, 74), true]], jij: [[iso(5, 2, 33), true]], whatif: [[iso(2, 7, 44), true]],
    etsy: [[iso(11, 3.5, 40), true], [cornerOf(FOOTPRINT.etsy), false]], ebay: [[iso(15, 3, 28), true], [cornerOf(FOOTPRINT.ebay), false]],
    depot: [[iso(19.5, 2, 30), true], [iso(21, 1.5, 30), true], [cornerOf(FOOTPRINT.depot), false]],
    roamgem: [[cornerOf(FOOTPRINT.roamgem), false]], books: [[cornerOf(FOOTPRINT.books), false]], sticks: [[cornerOf(FOOTPRINT.sticks), false]],
    games: [[[cornerOf(FOOTPRINT.games)[0] - 4, cornerOf(FOOTPRINT.games)[1]], false]],
    // Clipping (stopped 29 Dec) has the longer tag of a closed business: then a little right, clear of Games.
    clips: [[cornerOf(FOOTPRINT.clips), false], [[cornerOf(FOOTPRINT.clips)[0] + 24, cornerOf(FOOTPRINT.clips)[1]], false]], blackbox: [[cornerOf(FOOTPRINT.blackbox, 2), false]], // Games a little left, clear of Clipping
    // Copy-trade a little right; parked (22 Dec) its tag is longer: then above its roof, or further right.
    copy: [[[cornerOf(FOOTPRINT.copy)[0] + 7, cornerOf(FOOTPRINT.copy)[1]], false], [[cornerOf(FOOTPRINT.copy)[0] + 7, cornerOf(FOOTPRINT.copy)[1] - 10], false], [topOf(FOOTPRINT.copy, 26), true], [[cornerOf(FOOTPRINT.copy)[0] + 36, cornerOf(FOOTPRINT.copy)[1]], false]],
    bank: [[cornerOf(FOOTPRINT.bank), false], [topOf(FOOTPRINT.bank, 26), true]],
  };
  const place = (k, text, cands) => {
    const closed = B[k]?.closed ?? null;
    const fits = (c) => { const bx = tagBox(c[0], text, closed, c[1]); return bx[0] >= 0 && bx[2] <= W && bx[1] >= 0 && !boxes.some((o) => overlaps(o, bx)); };
    const c = cands.find(fits);
    if (!c) return false;
    anchors[k] = c[0];
    if (c[1]) above.add(k);
    boxes.push(tagBox(c[0], text, closed, c[1]));
    return true;
  };
  // Tags with one possible place go first; those with alternatives take what is left.
  const order = Object.entries(HAND).sort(([, a], [, b]) => (a.length > 1) - (b.length > 1));
  for (const [k, cands] of order) {
    if (!fp[k] || place(k, TAG_TEXT[k], cands)) continue;
    anchors[k] = cands[0][0]; // nothing free: its usual place
    if (cands[0][1]) above.add(k);
    boxes.push(tagBox(cands[0][0], TAG_TEXT[k], B[k]?.closed, cands[0][1]));
  }
  const used = new Set();
  for (const e of model.extra ?? []) {
    const text = e.tag ?? e.name ?? e.key;
    let done = false;
    for (const [i, p] of PLOTS.entries()) {
      if (used.has(i)) continue;
      // 24 Dec (PlotFlight, the 9th extra): more spots per plot before giving up on a clear tag.
      const c = cornerOf(p), t = topOf(p);
      const spots = [[c, false], [t, true], [topOf(p, 46), true], [[c[0] - 22, c[1]], false], [[c[0] + 22, c[1]], false], [cornerOf(p, 14), false], [[t[0] - 24, t[1]], true], [[t[0] + 24, t[1]], true]];
      if (place(e.key, text, spots)) { fp[e.key] = p; used.add(i); done = true; break; }
    }
    if (!done) { // no plot with a free spot for the tag: take the first free plot anyway
      const i = PLOTS.findIndex((_, j) => !used.has(j));
      if (i >= 0) { fp[e.key] = PLOTS[i]; used.add(i); anchors[e.key] = cornerOf(PLOTS[i]); boxes.push(tagBox(anchors[e.key], text, B[e.key]?.closed, false)); }
    }
  }
  return { fp, anchors, above, boxes };
}
const RUNWAY = [];
for (let gx = 12; gx <= 20; gx++) for (const gy of [19, 20]) RUNWAY.push([gx, gy]);
const POND = [];
for (let gx = 5; gx <= 7; gx++) for (let gy = 18; gy <= 21; gy++) if (!(gx === 7 && gy === 18)) POND.push([gx, gy]);

// The little people: outfit, hair and the prop each one carries.
const PEOPLE = {
  jarne: { hair: "#5a3a26", style: "short", shirt: "#8f7cf0", shade: "#6a58c8", acc: "#f4ecd8", pattern: "hood", pants: "#34508a", shoes: "#f1ece0" },
  jij: { hair: "#2a2028", style: "short", shirt: "#2e2b3c", shade: "#1f1c2a", acc: "#d8483a", pattern: "tie", pants: "#23202e", shoes: "#111", prop: "clipboard" },
  roamgem: { hair: "#c98a3a", style: "cap", hat: "#2f9c95", shirt: "#3fb3a8", shade: "#2a857c", acc: "#b5562a", pattern: "pack", pants: "#c9b48a", shoes: "#5b3a22", prop: "map" },
  etsy: { hair: "#7a3a1e", style: "long", shirt: "#f4ecd8", shade: "#cfc4ae", acc: "#e2683a", pattern: "apron", pants: "#3a3550", shoes: "#2b2433", prop: "box" },
  ebay: { hair: "#2a1c14", style: "short", shirt: "#f2b84a", shade: "#c88f2a", acc: "#3b6fb0", pattern: "", pants: "#3b6fb0", shoes: "#f1ece0", prop: "bag" },
  copy: { hair: "#e0c070", style: "short", shirt: "#6d7a90", shade: "#4f5a6e", acc: "#7fc0ff", pattern: "tie", pants: "#3b4252", shoes: "#111", prop: "case" },
  clips: { hair: "#1b1526", style: "backcap", hat: "#e0483a", shirt: "#2b2738", shade: "#1c1926", acc: "#e0483a", pattern: "", pants: "#4a4560", shoes: "#f1ece0", prop: "camera" },
  bank: { hair: "#9a9aa8", style: "short", shirt: "#26386a", shade: "#1a284e", acc: "#f2c84a", pattern: "tie", pants: "#1a284e", shoes: "#111", prop: "coin" },
  books: { hair: "#c8502a", style: "long", shirt: "#4f9a5f", shade: "#387545", acc: "#f4ecd8", pattern: "", pants: "#5a4a3a", shoes: "#2b2433", prop: "book" },
  sticks: { hair: "#2a2028", style: "beret", hat: "#d8483a", shirt: "#f4ecd8", shade: "#cfc4ae", acc: "#2f5aa8", pattern: "stripes", pants: "#2b2433", shoes: "#111", prop: "pencil" },
  blackbox: { hair: "#3a2a22", style: "pilot", hat: "#f4f1ea", shirt: "#23305a", shade: "#172146", acc: "#f2c84a", pattern: "tie", pants: "#172146", shoes: "#111" },
  whatif: { hair: "#d8d8e0", style: "messy", shirt: "#f4f4f0", shade: "#c8c8d0", acc: "#5a8fd8", pattern: "coat", pants: "#3a3550", shoes: "#2b2433", prop: "clipboard" },
  lab: { hair: "#e8e0d0", style: "messy", shirt: "#f4f4f0", shade: "#c8c8d0", acc: "#ffd75e", pattern: "coat", pants: "#2f5aa8", shoes: "#2b2433", prop: "clipboard" },
  games: { hair: "#3a2a22", style: "phones", hat: "#1b1526", shirt: "#7a4fd0", shade: "#5a36a8", acc: "#5af0ff", pattern: "hood", pants: "#2b2738", shoes: "#e0483a" },
};
const SKIN = ["#f0c8a0", "#d9a77c", "#b97f56", "#f2d2b6", "#8d5a3a"];
const SKIN_OF = { lab: 4, jarne: 0, jij: 3, roamgem: 1, etsy: 0, ebay: 4, copy: 3, clips: 2, bank: 0, books: 3, sticks: 1, blackbox: 2, whatif: 0, games: 1 };

const hash = (x, y) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const iso = (gx, gy, z = 0) => [Math.round(OX + (gx - gy) * 8), Math.round(OY + (gx + gy) * 4 - z)];
const up = (p, k) => [p[0], p[1] - k];
const lerp = (a, b, t) => [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t)];

// ---------------------------------------------------------------------------------------------------
// People sprites: 7×12 pixels inside a 1-pixel outline, 4 walk frames + 2 wave frames, front and back,
// both facings. Pre-drawn once per person into small canvases.
const SW = 15, SH = 16, SX = 4, SY = 2; // sprite canvas size and where the 7×12 body starts in it
function personSprites(spec, skin) {
  const col = { H: spec.hair, h: shade(spec.hair), S: skin, s: shade(skin), E: "#1b1526", C: spec.shirt, a: spec.shade, k: skin, P: spec.pants, p: shade(spec.pants), B: spec.shoes, T: spec.acc, X: spec.hat ?? spec.hair, Y: "#1b1526", W: "#f1ece0" };
  const out = { front: [], back: [] };
  for (const view of ["front", "back"])
    for (let f = 0; f < 6; f++) {
      const G = Array.from({ length: SH }, () => new Array(SW).fill(null));
      const set = (x, y, c) => { const X = x + SX, Y = y + SY; if (X >= 0 && Y >= 0 && X < SW && Y < SH && c) G[Y][X] = col[c] ?? c; };
      const rows = view === "front"
        ? ["..HHH..", ".HHHHH.", ".HSSSS.", ".HSESE.", "..SSSs.", ".CCCCC.", "aCCCCCa", "aCCCCCa", "kCCCCCk", ".PPPPP.", ".PP.PP.", ".BB.BB."]
        : ["..HHH..", ".HHHHH.", ".HHHHH.", ".hHHHh.", "..sss..", ".CCCCC.", "aCCCCCa", "aCCCCCa", "kCCCCCk", ".PPPPP.", ".PP.PP.", ".BB.BB."];
      const g = rows.map((r) => r.split(""));
      const put = (x, y, c) => { if (y >= 0 && y < 12 && x >= 0 && x < 7) g[y][x] = c; };
      // walk cycle: 0 stride, 1 pass, 2 other stride, 3 pass; 4/5 wave
      if (f === 0) { g[10] = ".PP.PP.".split(""); g[11] = "BB..BB.".split(""); put(0, 8, "."); put(0, 7, "k"); }
      if (f === 2) { g[10] = ".PP.PP.".split(""); g[11] = ".BB..BB".split(""); put(6, 8, "."); put(6, 7, "k"); }
      if (f === 1 || f === 3) { g[10] = "..PPp..".split(""); g[11] = "..BBB..".split(""); }
      if (f >= 4) { put(6, 8, "."); put(6, 7, "."); put(6, 6, "."); put(6, 5, "a"); put(6, 4, "a"); put(f === 4 ? 6 : 7, 3, "k"); if (f === 5) put(7, 4, "a"); }
      // hair styles and hats
      const st = spec.style;
      if (st === "long") { put(1, 4, "H"); put(1, 5, "H"); if (view === "back") { g[4] = ".HHHHH.".split(""); g[5] = ".HHHHH.".split(""); } }
      if (st === "cap") { g[0] = "..XXX..".split(""); g[1] = ".XXXXXX".split(""); if (view === "back") g[1][6] = "."; }
      if (st === "backcap") { g[0] = "..XXX..".split(""); g[1] = "XXXXXX.".split(""); if (view === "back") g[1][0] = "."; }
      if (st === "pilot") { g[0] = ".XXXXX.".split(""); g[1] = ".XXTXXY".split(""); if (view === "back") { g[1] = ".XXXXX.".split(""); } }
      if (st === "beret") { g[0] = ".XXXX..".split(""); g[1] = "XXXXXH.".split(""); }
      if (st === "messy") { g[0] = "H.HHH.H".split(""); }
      if (st === "phones") { g[0] = ".YYYYY.".split(""); put(1, 2, "Y"); put(1, 3, "T"); if (view === "back") { put(5, 2, "Y"); put(5, 3, "T"); } }
      // outfit patterns
      const pt = spec.pattern;
      if (pt === "tie" && view === "front") { put(3, 5, "W"); put(4, 5, "W"); put(4, 6, "T"); put(4, 7, "T"); }
      if (pt === "apron" && view === "front") { for (let x = 2; x <= 5; x++) { put(x, 7, "T"); put(x, 8, "T"); } put(2, 6, "T"); put(5, 6, "T"); put(2, 9, "T"); put(3, 9, "T"); put(4, 9, "T"); put(5, 9, "T"); }
      if (pt === "stripes") for (const y of [6, 8]) for (let x = 1; x <= 5; x++) if (g[y][x] === "C") put(x, y, "T");
      if (pt === "coat") { if (view === "front") { put(4, 5, "T"); put(4, 6, "T"); put(4, 7, "T"); put(4, 8, "T"); } put(1, 9, "C"); put(5, 9, "C"); }
      if (pt === "hood") { if (view === "back") { for (let x = 1; x <= 5; x++) put(x, 5, "a"); put(2, 4, "a"); put(3, 4, "a"); put(4, 4, "a"); } else { put(3, 6, "T"); put(5, 6, "T"); } }
      if (pt === "pack") { if (view === "back") { for (let y = 5; y <= 8; y++) for (let x = 1; x <= 5; x++) put(x, y, y === 5 ? "p" : "T"); } else { put(2, 5, "T"); put(2, 6, "T"); } }
      for (let y = 0; y < 12; y++) for (let x = 0; x < 7; x++) if (g[y][x] !== ".") set(x, y, g[y][x]);
      // props, held in the leading hand (front view) or carried in front (box, map)
      const pr = spec.prop, walk = f < 4;
      if (walk && view === "front") {
        if (pr === "camera") { for (const [x, y] of [[6, 5], [7, 5], [8, 5], [6, 6], [8, 6]]) set(x, y, "#2b2738"); set(7, 6, "#9cc8e0"); set(9, 6, "#4a4560"); set(7, 4, "#e0483a"); }
        if (pr === "case") { set(7, 8, "#3a2a22"); for (let x = 6; x <= 8; x++) { set(x, 9, "#7a4a2a"); set(x, 10, "#5f3920"); } set(7, 9, "#f2c84a"); }
        if (pr === "map") { for (let x = 2; x <= 6; x++) for (let y = 6; y <= 7; y++) set(x, y, "#efe0b4"); set(3, 6, "#e0483a"); set(4, 7, "#e0483a"); set(5, 6, "#2f9c95"); set(4, 6, "#d8c58f"); }
        if (pr === "box") { for (let x = 1; x <= 6; x++) for (let y = 5; y <= 7; y++) set(x, y, y === 5 ? "#e0b07a" : "#c8955a"); set(3, 6, "#f4dcae"); set(4, 6, "#f4dcae"); set(0, 7, skin); set(7, 7, skin); }
        if (pr === "bag") { set(7, 8, "#a35a16"); for (let x = 6; x <= 8; x++) { set(x, 9, "#f2b84a"); set(x, 10, "#e09a2a"); } }
        if (pr === "book") { for (let y = 6; y <= 8; y++) { set(6, y, "#f4ecd8"); set(7, y, "#e0483a"); } set(7, 7, "#ffd75e"); }
        if (pr === "clipboard") { for (let y = 6; y <= 8; y++) { set(6, y, "#8a5a30"); set(7, y, "#f4f4f0"); } set(7, 7, "#5a8fd8"); }
        if (pr === "pencil") { set(7, 5, "#ffd75e"); set(7, 6, "#ffd75e"); set(7, 7, "#3a2a22"); set(7, 4, "#f1a0b0"); }
        if (pr === "coin") { set(7, 7, "#f2c84a"); set(8, 7, "#d8a42a"); set(7, 8, "#d8a42a"); set(8, 8, "#b8862a"); }
      }
      if (walk && view === "back") {
        if (pr === "box") { for (let x = 0; x <= 6; x++) set(x, 5, "#c8955a"); }
        if (pr === "case" || pr === "bag") { set(-1, 9, pr === "case" ? "#7a4a2a" : "#f2b84a"); set(-1, 10, pr === "case" ? "#5f3920" : "#e09a2a"); set(-2, 9, pr === "case" ? "#7a4a2a" : "#f2b84a"); }
      }
      // outline
      const O = G.map((r) => r.slice());
      for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) if (!G[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => G[y + b]?.[x + a])) O[y][x] = OL;
      const draw = (mirror) => {
        const cv = document.createElement("canvas");
        cv.width = SW; cv.height = SH;
        const cx = cv.getContext("2d");
        for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) if (O[y][x]) { cx.fillStyle = O[y][x]; cx.fillRect(mirror ? SW - 1 - x : x, y, 1, 1); }
        return cv;
      };
      out[view].push([draw(false), draw(true)]);
    }
  return out;
}
function shade(hex) {
  const n = parseInt(hex.slice(1), 16), f = 0.72;
  const r = Math.round(((n >> 16) & 255) * f), g = Math.round(((n >> 8) & 255) * f), b = Math.round((n & 255) * f);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

/** Draws the island for one island model; returns the canvas, label anchors and a per-frame painter. */
export function buildIsland(model) {
  const B = model.buildings;
  const LAYOUT = layoutIsland(model), FP = LAYOUT.fp;
  const EXTRA = (model.extra ?? []).filter((e) => FP[e.key]);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d");
  const bg = document.createElement("canvas");
  bg.width = W;
  bg.height = H;
  const bgc = bg.getContext("2d");
  const scratch = document.createElement("canvas");
  scratch.width = W;
  scratch.height = H;
  const sc = scratch.getContext("2d");
  let c = bgc;
  // bounding box of what an object draws, so it can be repainted over a person standing behind it
  let bb = null;
  const track = (x, y, w, h) => { if (bb) { bb[0] = Math.min(bb[0], x); bb[1] = Math.min(bb[1], y); bb[2] = Math.max(bb[2], x + w); bb[3] = Math.max(bb[3], y + h); } };
  const R = (x, y, w, h, col) => { c.fillStyle = col; x = Math.round(x); y = Math.round(y); c.fillRect(x, y, w, h); track(x, y, w, h); };
  const P = (x, y, col) => R(x, y, 1, 1, col);
  const ell = (cx, cy, rx, ry, col) => { for (let dy = -ry; dy <= ry; dy++) { const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry)))); R(cx - hw, cy + dy, hw * 2 + 1, 1, col); } };
  const poly = (pts, col) => {
    c.fillStyle = col;
    const ys = pts.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y < Math.ceil(Math.max(...ys)); y++) {
      const yc = y + 0.5;
      let lo = 1e9, hi = -1e9;
      for (let i = 0; i < pts.length; i++) {
        const [xa, ya] = pts[i], [xb, yb] = pts[(i + 1) % pts.length];
        if ((ya <= yc && yb > yc) || (yb <= yc && ya > yc)) { const x = xa + ((yc - ya) * (xb - xa)) / (yb - ya); lo = Math.min(lo, x); hi = Math.max(hi, x); }
      }
      if (hi > lo) { const a = Math.round(lo), b = Math.round(hi); if (b > a) { c.fillRect(a, y, b - a, 1); track(a, y, b - a, 1); } }
    }
  };
  const ln = (a, b, col) => {
    let [x0, y0] = a;
    const [x1, y1] = b;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) { P(x0, y0, col); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  };
  const lights = [], twinkle = [], falls = [], alarms = [], smoke = [], anim = [];

  // ---- sky ----
  const gr = c.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, "#0e1230"); gr.addColorStop(0.45, "#2a2654"); gr.addColorStop(0.78, "#5c3f6c"); gr.addColorStop(1, "#8a566c");
  c.fillStyle = gr; c.fillRect(0, 0, W, H);
  { const hz = c.createRadialGradient(W * 0.2, H, 10, W * 0.2, H, 260); hz.addColorStop(0, "rgba(255,150,110,.28)"); hz.addColorStop(1, "rgba(255,150,110,0)"); c.fillStyle = hz; c.fillRect(0, 0, W, H); }
  for (let y = 0; y < H * 0.7; y += 2) for (let x = (y / 2) % 2; x < W; x += 3) if (hash(x, y) > 0.994) twinkle.push([x, y, hash(y, x)]);
  for (const [cx, cy, w] of [[22, 34, 46], [330, 62, 56], [6, 160, 36], [392, 204, 44], [60, 270, 52], [310, 284, 60]]) { R(cx, cy, w, 3, "rgba(130,95,150,.32)"); R(cx + 8, cy - 2, w - 18, 2, "rgba(155,120,170,.28)"); R(cx + 4, cy + 3, w - 10, 1, "rgba(60,40,80,.32)"); }
  ell(404, 28, 11, 11, "#f3ead0"); ell(407, 25, 9, 9, "#fbf5e2"); ell(400, 31, 2, 2, "#ddd2b4"); ell(409, 34, 1, 1, "#ddd2b4"); ell(398, 23, 1, 1, "#e6dcc0");
  lights.push({ x: 404, y: 28, r: 56, c: "245,235,200", a: 0.16, f: 0 });

  // ---- island body ----
  const Tc = iso(0, 0), Lc = iso(0, N), Bc = iso(N, N), Rc = iso(N, 0), DZ = 20, lo = (p) => [p[0], p[1] + DZ];
  poly([lo(Lc), lo(Bc), lo(Rc), [OX + 128, OY + 186], [OX + 74, OY + 210], [OX + 20, OY + 232], [OX - 10, OY + 228], [OX - 60, OY + 212], [OX - 120, OY + 182]], "#2c2033");
  poly([lo(Bc), lo(Rc), [OX + 128, OY + 186], [OX + 74, OY + 210], [OX + 20, OY + 232], [OX + 2, OY + 214]], "#221829");
  for (let i = 0; i < 260; i++) P(OX - 110 + hash(i, 41) * 220, OY + 200 + hash(i, 42) * 30, hash(i, 43) > 0.5 ? "#3a2b40" : "#1b1322");
  poly([Lc, Bc, lo(Bc), lo(Lc)], "#6a4a35");
  poly([Bc, Rc, lo(Rc), lo(Bc)], "#4a3326");
  for (const k of [8, 14]) { ln([Lc[0], Lc[1] + k], [Bc[0], Bc[1] + k], "#7d5a40"); ln([Bc[0], Bc[1] + k], [Rc[0], Rc[1] + k], "#5a3e2e"); }
  for (let i = 0; i < 300; i++) {
    const t = hash(i, 51), k = 3 + hash(i, 52) * (DZ - 4), left = i % 2 === 0, p = left ? lerp(Lc, Bc, t) : lerp(Bc, Rc, t);
    P(p[0], p[1] + k, left ? (hash(i, 53) > 0.5 ? "#8a6448" : "#563c2b") : hash(i, 53) > 0.5 ? "#5e4232" : "#3a281e");
  }
  ln(Lc, Bc, "#2b4a33"); ln([Lc[0], Lc[1] + 1], [Bc[0], Bc[1] + 1], "#3b6a44"); ln([Lc[0], Lc[1] + 2], [Bc[0], Bc[1] + 2], "#2f5638");
  ln(Bc, Rc, "#22392a"); ln([Bc[0], Bc[1] + 1], [Rc[0], Rc[1] + 1], "#2e5236"); ln([Bc[0], Bc[1] + 2], [Rc[0], Rc[1] + 2], "#26432d");
  for (let i = 0; i < 26; i++) { const left = i % 2 === 0, p = left ? lerp(Lc, Bc, hash(i, 61)) : lerp(Bc, Rc, hash(i, 61)); R(p[0], p[1] + 3, 1, 3 + Math.floor(hash(i, 62) * 8), left ? "#3b6a44" : "#2e5236"); }

  // ---- layout: buildings, pond, runway, paths (the web from the town hall to every building) ----
  const grid = Array.from({ length: N }, () => new Array(N).fill(0)); // 0 grass, 1 path, 2 building, 3 water, 4 runway
  for (const k in FP) { const [gx, gy, w, d] = FP[k]; for (let x = gx; x < gx + w; x++) for (let y = gy; y < gy + d; y++) grid[x][y] = 2; }
  for (const [x, y] of POND) grid[x][y] = 3;
  for (const [x, y] of RUNWAY) grid[x][y] = 4;
  for (let i = 8; i <= 12; i++) for (const [x, y] of [[i, 8], [i, 12], [8, i], [12, i]]) if (!grid[x][y]) grid[x][y] = 1;
  const ring = (x, y) => x >= 8 && x <= 12 && y >= 8 && y <= 12 && (x === 8 || x === 12 || y === 8 || y === 12);
  const PATHS = {}, DOOR = {};
  const keys = Object.keys(FP).filter((k) => k !== "hall");
  const dist = (k) => { const [gx, gy, w, d] = FP[k]; return Math.hypot(gx + w / 2 - 10.5, gy + d / 2 - 10.5); };
  for (const k of keys.sort((a, b) => dist(a) - dist(b))) {
    const [gx, gy, w, d] = FP[k];
    // the door: the free tile next to the building closest to the town hall, preferring the front faces
    let door = null, best = 1e9;
    const cand = [];
    for (let x = gx; x < gx + w; x++) cand.push([x, gy + d, 0], [x, gy - 1, 6]);
    for (let y = gy; y < gy + d; y++) cand.push([gx + w, y, 0], [gx - 1, y, 6]);
    for (const [x, y, pen] of cand) {
      if (x < 0 || y < 0 || x >= N || y >= N || grid[x][y] > 1) continue;
      const s = Math.hypot(x + 0.5 - 10.5, y + 0.5 - 10.5) + pen;
      if (s < best) { best = s; door = [x, y]; }
    }
    if (!door) continue;
    // cheapest way to the ring around the town hall: existing paths are cheap, turns cost a little
    const cost = new Map(), prev = new Map(), q = [[0, door[0], door[1], -1]];
    const key = (x, y, dr) => `${x},${y},${dr}`;
    cost.set(key(door[0], door[1], -1), 0);
    let end = null;
    while (q.length) {
      q.sort((a, b) => a[0] - b[0]);
      const [cs, x, y, dr] = q.shift();
      if (cs > (cost.get(key(x, y, dr)) ?? 1e9)) continue;
      if (ring(x, y)) { end = key(x, y, dr); break; }
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b], nd) => {
        const X = x + a, Y = y + b;
        if (X < 0 || Y < 0 || X >= N || Y >= N || grid[X][Y] > 1) return;
        const nc = cs + (grid[X][Y] === 1 ? 0.45 : 1) + (dr >= 0 && dr !== nd ? 0.6 : 0), kk = key(X, Y, nd);
        if (nc < (cost.get(kk) ?? 1e9)) { cost.set(kk, nc); prev.set(kk, key(x, y, dr)); q.push([nc, X, Y, nd]); }
      });
    }
    if (!end) continue;
    const list = [];
    for (let kk = end; kk; kk = prev.get(kk)) { const [x, y] = kk.split(",").map(Number); list.push([x, y]); }
    for (const [x, y] of list) if (grid[x][y] === 0) grid[x][y] = 1;
    PATHS[k] = list; // from the ring to the door
    DOOR[k] = door;
  }

  // walkers start at the town hall's front door and follow the ring to their own path
  const HALLDOOR = [10, 12];
  const ringRoute = (to) => {
    const prevR = new Map([[`${HALLDOOR}`, null]]), q = [HALLDOOR];
    while (q.length) {
      const [x, y] = q.shift();
      if (x === to[0] && y === to[1]) break;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (ring(X, Y) && !prevR.has(`${X},${Y}`)) { prevR.set(`${X},${Y}`, [x, y]); q.push([X, Y]); } }
    }
    const out = [];
    for (let p = to; p; p = prevR.get(`${p}`)) out.unshift(p);
    return out;
  };
  for (const k in PATHS) PATHS[k] = [...ringRoute(PATHS[k][0]).slice(0, -1), ...PATHS[k]];

  // ---- tiles ----
  const tile = (gx, gy) => [iso(gx, gy), iso(gx + 1, gy), iso(gx + 1, gy + 1), iso(gx, gy + 1)];
  poly([Tc, Rc, Bc, Lc], "#3f6b48");
  for (let gx = 0; gx < N; gx++)
    for (let gy = 0; gy < N; gy++) {
      const k = grid[gx][gy], m = iso(gx + 0.5, gy + 0.5);
      if (k === 0) {
        const v = hash(gx * 5, gy * 3);
        poly(tile(gx, gy), v > 0.66 ? "#44744d" : v > 0.33 ? "#3f6c48" : "#3b6644");
        if (hash(gx, gy) > 0.5) { P(m[0] - 3, m[1], "#567f52"); P(m[0] - 2, m[1] - 1, "#62905c"); P(m[0] + 3, m[1] + 1, "#567f52"); P(m[0] + 4, m[1], "#62905c"); }
        if (hash(gy, gx) > 0.86) { const fc = ["#f1c2d8", "#f4e3a0", "#d8d0ff", "#ffffff"][(gx * 3 + gy) % 4]; P(m[0] + 1, m[1] - 1, fc); P(m[0] - 4, m[1] + 1, fc); }
      } else if (k === 1) {
        poly(tile(gx, gy), "#8a7a60");
        for (let j = 0; j < 7; j++) { const sx = m[0] + Math.round((hash(gx * 7 + j, gy) - 0.5) * 11), sy = m[1] + Math.round((hash(gx, gy * 7 + j) - 0.5) * 5); R(sx, sy, 2, 1, j % 2 ? "#a8987c" : "#6f6350"); P(sx, sy + 1, "#5f5444"); }
      } else if (k === 2) poly(tile(gx, gy), "#5f574d");
      else if (k === 4) poly(tile(gx, gy), (gx + gy) % 2 ? "#3a3846" : "#36343f");
      else poly(tile(gx, gy), "#2b5a86");
    }
  // path edges: a darker rim where a path meets grass
  for (let gx = 0; gx < N; gx++) for (let gy = 0; gy < N; gy++) if (grid[gx][gy] === 1) {
    if (gy + 1 < N && grid[gx][gy + 1] === 0) ln(iso(gx, gy + 1), iso(gx + 1, gy + 1), "#5d5242");
    if (gx + 1 < N && grid[gx + 1][gy] === 0) ln(iso(gx + 1, gy), iso(gx + 1, gy + 1), "#4f4638");
  }
  // runway: centre dashes and edge lights
  { const a = iso(12, 20), b = iso(21, 20); for (let i = 0; i < 9; i++) { const p = lerp(a, b, (i + 0.3) / 9), q = lerp(a, b, (i + 0.6) / 9); ln(p, q, "#e8e4d8"); }
    ln(iso(12, 19), iso(21, 19), "#4a4858"); ln(iso(12, 21), iso(21, 21), "#2a2834");
    for (let i = 0; i <= 9; i++) for (const gy of [19, 21]) anim.push({ kind: "runway", p: iso(12 + i, gy), i }); }
  // pond: ripples, lily pads, and the waterfall over the edge
  for (const [gx, gy] of POND) { const m = iso(gx + 0.5, gy + 0.5); R(m[0] - 4, m[1], 3, 1, "#4f86b8"); if (hash(gx, gy + 9) > 0.6) { R(m[0] + 1, m[1] - 1, 3, 2, "#3f8a4a"); P(m[0] + 2, m[1] - 1, "#f1c2d8"); } }
  ln(iso(5, 18), iso(7, 18), "#1d3f61"); ln(iso(7, 18), iso(7, 19), "#1d3f61"); ln(iso(7, 19), iso(8, 19), "#1d3f61"); ln(iso(5, 18), iso(5, 22), "#1d3f61");
  { const a = iso(5.4, 22), b = iso(7.8, 22); for (let x = a[0]; x <= b[0] - 1; x++) { const y = Math.round(a[1] + (x - a[0]) * 0.5); R(x, y, 1, DZ + 34, x % 3 ? "#3f77a8" : "#5a92c4"); falls.push([x, y]); } }
  // warm pools of light on the ground in front of lit doors (lanterns add theirs below)
  const pool = (x, y, r, col, a) => { c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = a; c.drawImage(glowSprite(col, r), x - r, y - r / 2, r * 2, r); c.restore(); };
  for (const k in DOOR) { const L = B[k]?.light; if (GLOW[L]) { const m = iso(DOOR[k][0] + 0.5, DOOR[k][1] + 0.5); pool(m[0], m[1], 16, GLOW[L], 0.22); } }

  // ---- iso building parts ----
  function box(gx, gy, w, d, h, z, L, Rr, T) {
    const A = iso(gx, gy, z), Bp = iso(gx + w, gy, z), C = iso(gx + w, gy + d, z), D = iso(gx, gy + d, z);
    poly([D, C, up(C, h), up(D, h)], L); poly([C, Bp, up(Bp, h), up(C, h)], Rr);
    if (T) poly([up(A, h), up(Bp, h), up(C, h), up(D, h)], T);
    ln(D, C, OL); ln(C, Bp, OL); ln(D, up(D, h), OL); ln(Bp, up(Bp, h), OL); ln(C, up(C, h), "rgba(25,21,38,.55)");
    if (T) { ln(up(A, h), up(Bp, h), OL); ln(up(A, h), up(D, h), OL); ln(up(D, h), up(C, h), OL); ln(up(C, h), up(Bp, h), OL); }
  }
  function gable(gx, gy, w, d, z, rh, front, back, gab, line) {
    const A = iso(gx, gy, z), Bp = iso(gx + w, gy, z), C = iso(gx + w, gy + d, z), D = iso(gx, gy + d, z), M1 = iso(gx, gy + d / 2, z + rh), M2 = iso(gx + w, gy + d / 2, z + rh);
    poly([A, Bp, M2, M1], back); poly([C, Bp, M2], gab); poly([D, C, M2, M1], front);
    for (let k = 1; k < 5; k++) ln(lerp(D, M1, k / 5), lerp(C, M2, k / 5), line);
    ln(M1, M2, OL); ln(D, C, OL); ln(C, M2, OL); ln(D, M1, OL); ln(Bp, M2, OL); ln(A, M1, OL); ln(A, Bp, OL); ln(Bp, C, OL);
    ln([D[0], D[1] + 1], [C[0], C[1] + 1], "rgba(25,21,38,.35)");
    return M1;
  }
  function pyramid(gx, gy, w, d, z, rh, L, Rr, back) {
    const A = iso(gx, gy, z), Bp = iso(gx + w, gy, z), C = iso(gx + w, gy + d, z), D = iso(gx, gy + d, z), T = iso(gx + w / 2, gy + d / 2, z + rh);
    poly([A, Bp, T], back); poly([A, D, T], back); poly([D, C, T], L); poly([C, Bp, T], Rr);
    ln(D, C, OL); ln(C, Bp, OL); ln(D, T, OL); ln(Bp, T, OL); ln(C, T, "rgba(25,21,38,.6)"); ln(A, D, OL); ln(A, Bp, OL);
    return T;
  }
  // Window or door on a face. Side L runs D→C (+x, +y/2), side R runs C→B (+x, −y/2). `light` lights it up.
  function opening(side, gx, gy, w, d, z0, u, zb, pw, ph, light, glow = 0.3) {
    const p = side === "L" ? iso(gx + u, gy + d, z0 + zb) : iso(gx + w, gy + d - u, z0 + zb), s = side === "L" ? 1 : -1;
    const col = typeof light === "string" && light.startsWith("#") ? light : GLASS[light];
    for (let i = -1; i <= pw; i++) R(p[0] + i, p[1] + Math.floor((s * i) / 2) - ph - 1, 1, ph + 2, OL);
    for (let i = 0; i < pw; i++) {
      const yb = p[1] + Math.floor((s * i) / 2);
      R(p[0] + i, yb - ph, 1, ph, col);
      if (GLOW[light]) { if (i === 0) R(p[0], yb - ph, 1, 2, "#fff4c8"); if (ph >= 6 && pw >= 3 && i === Math.floor(pw / 2)) R(p[0] + i, yb - ph, 1, ph, "rgba(25,21,38,.45)"); }
    }
    if (ph >= 5 && pw >= 3) for (let i = 0; i < pw; i++) P(p[0] + i, p[1] + Math.floor((s * i) / 2) - Math.floor(ph / 2), GLOW[light] ? "rgba(25,21,38,.35)" : "rgba(0,0,0,0)");
    if (GLOW[light]) lights.push({ x: p[0] + pw / 2, y: p[1] - ph / 2, r: 9 + pw, c: GLOW[light], a: glow, f: hash(p[0], p[1]) * 6 });
    return p;
  }
  function facelines(side, gx, gy, w, d, z0, h, step, col) {
    for (let k = step; k < h; k += step) ln(side === "L" ? iso(gx, gy + d, z0 + k) : iso(gx + w, gy + d, z0 + k), side === "L" ? iso(gx + w, gy + d, z0 + k) : iso(gx + w, gy, z0 + k), col);
  }
  function vbeams(side, gx, gy, w, d, z0, h, n, col) {
    const len = side === "L" ? w : d;
    for (let k = 1; k < n; k++) { const u = (len * k) / n, a = side === "L" ? iso(gx + u, gy + d, z0) : iso(gx + w, gy + d - u, z0); ln(a, up(a, h), col); }
  }
  function chimney(gx, gy, z, h) { box(gx, gy, 0.35, 0.35, h, z, "#8a5a48", "#6a4236", "#a06a55"); const t = iso(gx + 0.17, gy + 0.17, z + h + 2); smoke.push([t[0], t[1], hash(gx * 9, gy * 7)]); }
  function tree(gx, gy) {
    const m = iso(gx + 0.5, gy + 0.5), kind = hash(gx, gy * 3);
    ell(m[0] + 2, m[1] + 1, 6, 2, "rgba(10,10,20,.35)");
    if (kind > 0.82) { // bush
      for (let dy = -4; dy <= 4; dy++) for (let dx = -6; dx <= 6; dx++) { const q = (dx * dx) / 36 + (dy * dy) / 16; if (q > 1) continue; const l = (-dx * 0.6 - dy) / 5 + (hash(m[0] + dx, m[1] + dy) - 0.5) * 0.5; P(m[0] + dx, m[1] - 3 + dy, q > 0.75 ? OL : l > 0.5 ? "#6aa45f" : l > -0.2 ? "#48804c" : "#2f5a3a"); }
      if (hash(gx + 3, gy) > 0.5) { P(m[0] - 2, m[1] - 5, "#f1c2d8"); P(m[0] + 2, m[1] - 3, "#f1c2d8"); }
      return;
    }
    R(m[0] - 1, m[1] - 7, 2, 7, "#5a3a26"); R(m[0], m[1] - 7, 1, 7, "#3a2519");
    if (kind > 0.45) { // pine
      for (let r = 0; r < 3; r++) { const cy = m[1] - 10 - r * 5, hw = 7 - r * 2; for (let y = 0; y < 7; y++) { const ww = Math.round(hw * (y / 6)); R(m[0] - ww, cy - 6 + y, ww, 1, "#2f6040"); R(m[0], cy - 6 + y, ww + 1, 1, "#1f4230"); P(m[0] - ww - 1, cy - 6 + y, OL); P(m[0] + ww + 1, cy - 6 + y, OL); if (y === 6) R(m[0] - ww, cy, ww * 2 + 1, 1, "#1a3a2a"); } }
      P(m[0], m[1] - 27, OL);
    } else { // round tree
      for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) { const q = dx * dx + dy * dy; if (q > 50) continue; const l = (-dx * 0.8 - dy) / 7 + (hash(m[0] + dx, m[1] + dy) - 0.5) * 0.45; P(m[0] + dx, m[1] - 13 + dy, q > 37 ? OL : l > 0.55 ? "#6faa62" : l > 0 ? "#478050" : l > -0.6 ? "#33613d" : "#264a30"); }
      if (hash(gx * 2, gy) > 0.6) for (const [a, b] of [[-3, -15], [2, -11], [-1, -9]]) P(m[0] + a, m[1] + b, "#e0483a");
    }
  }
  function lantern(gx, gy) {
    const m = iso(gx + 0.15, gy + 0.5);
    R(m[0], m[1] - 12, 1, 12, "#2b2433"); R(m[0] - 1, m[1] - 15, 3, 3, "#ffd36b"); R(m[0] - 2, m[1] - 16, 5, 1, OL); P(m[0], m[1] - 14, "#fff4c8"); R(m[0] - 1, m[1], 3, 1, "#2b2433");
    lights.push({ x: m[0], y: m[1] - 14, r: 18, c: GLOW.warm, a: 0.45, f: hash(gx, gy) * 6 });
  }
  const alarmAt = (k, top) => { if (B[k]?.state === "error") alarms.push(top); };
  const LT = (k) => B[k]?.light ?? "off";
  const sign = (x, y, w, h, bgc2, border = OL) => { R(x - 1, y - 1, w + 2, h + 2, border); R(x, y, w, h, bgc2); };

  // ---- the buildings ----
  let flag = null, beacon = null;
  function hall() {
    const [gx, gy, w, d] = FP.hall, L = LT("hall");
    box(gx, gy, w, d, 6, 0, "#8e877a", "#6b655b"); facelines("L", gx, gy, w, d, 0, 6, 3, "#7a7468"); facelines("R", gx, gy, w, d, 0, 6, 3, "#5a554c");
    box(gx, gy, w, d, 17, 6, "#ddd2b8", "#aa9f8a");
    for (const u of [0.3, 0.8, 2.0, 2.5]) opening("L", gx, gy, w, d, 6, u, 4, 3, 8, L, 0.2);
    for (const u of [0.4, 1.2, 2.0]) opening("R", gx, gy, w, d, 6, u, 4, 4, 8, L, 0.2);
    opening("L", gx, gy, w, d, 0, 1.2, 0, 7, 13, "#5a3418");
    { const p = iso(gx + 1.2, gy + d, 0); for (let i = 0; i < 9; i++) R(p[0] - 1 + i, p[1] + Math.floor(i / 2) + 1, 1, 2, "#a59c88"); }
    gable(gx, gy, w, d, 23, 13, "#5e4fbe", "#8072d8", "#aa9f8a", "#4b3e99");
    // the brain emblem on the gable
    { const p = iso(gx + w, gy + d / 2, 29); ell(p[0] - 5, p[1], 4, 3, OL); ell(p[0] - 5, p[1], 3, 2, "#f28ac8"); P(p[0] - 5, p[1] - 1, "#c45a9a"); P(p[0] - 6, p[1] + 1, "#c45a9a"); P(p[0] - 4, p[1], "#ffd0ec"); lights.push({ x: p[0] - 5, y: p[1], r: 16, c: "242,138,200", a: 0.35, f: 2 }); }
    box(gx + 1.05, gy + 1.05, 0.9, 0.9, 24, 23, "#e6dcc4", "#b4aa95");
    { const p = iso(gx + 1.5, gy + 1.95, 38); ell(p[0] - 1, p[1], 3, 3, OL); ell(p[0] - 1, p[1], 2, 2, "#fffaf0"); P(p[0] - 1, p[1] - 1, OL); P(p[0], p[1], OL); }
    opening("R", gx + 1.05, gy + 1.05, 0.9, 0.9, 23, 0.3, 4, 3, 5, L);
    const T = pyramid(gx + 1.05, gy + 1.05, 0.9, 0.9, 47, 12, "#6a5bc8", "#4b3e99", "#8072d8");
    R(T[0], T[1] - 9, 1, 9, OL); flag = [T[0] + 1, T[1] - 9];
    alarmAt("hall", [T[0], T[1] - 16]);
  }
  function cottage() {
    const [gx, gy, w, d] = FP.jij, L = LT("jij");
    box(gx, gy, w, d, 13, 0, "#eadfc3", "#b8ac90");
    vbeams("L", gx, gy, w, d, 0, 13, 2, "#cfc2a2");
    opening("L", gx, gy, w, d, 0, 0.25, 4, 4, 6, L); opening("L", gx, gy, w, d, 0, 1.15, 0, 5, 10, "#7a4a2a"); opening("R", gx, gy, w, d, 0, 0.6, 4, 4, 6, L);
    const top = gable(gx, gy, w, d, 13, 12, "#d9a23a", "#f0c160", "#b8ac90", "#a8771c");
    chimney(gx + 1.4, gy + 0.3, 16, 8);
    const m = iso(gx + 2.5, gy + 2.3);
    R(m[0], m[1] - 9, 1, 9, "#5b3a22"); sign(m[0] - 3, m[1] - 13, 7, 4, "#3b8fd0"); P(m[0], m[1] - 12, "#f4ecd8");
    if (B.jij?.state === "warn") { R(m[0] + 4, m[1] - 15, 1, 7, "#5b3a22"); R(m[0] + 5, m[1] - 15, 3, 2, "#e0483a"); } // flag up: something waits for you
    // a bench with flowers
    { const p = iso(gx + 0.3, gy + d + 0.5); R(p[0] - 5, p[1] - 3, 7, 1, "#8a5a30"); R(p[0] - 5, p[1] - 2, 1, 2, "#5b3a22"); R(p[0] + 1, p[1] - 2, 1, 2, "#5b3a22"); }
    alarmAt("jij", [top[0], top[1] - 10]);
  }
  function inn() {
    const [gx, gy, , d] = FP.roamgem, w = 3, L = LT("roamgem");
    box(gx, gy, w, d, 17, 0, "#e3d1a6", "#b29f78");
    vbeams("L", gx, gy, w, d, 0, 17, 4, "#6a4423"); vbeams("R", gx, gy, w, d, 0, 17, 2, "#4f321a"); facelines("L", gx, gy, w, d, 0, 17, 8, "#6a4423"); facelines("R", gx, gy, w, d, 0, 17, 8, "#4f321a");
    for (const u of [0.3, 0.95, 2.05, 2.5]) opening("L", gx, gy, w, d, 0, u, 6, 3, 6, L);
    for (const u of [0.4, 1.25]) opening("R", gx, gy, w, d, 0, u, 6, 4, 6, L);
    opening("L", gx, gy, w, d, 0, 1.5, 0, 5, 10, "#6b4226");
    const top = gable(gx, gy, w, d, 17, 13, "#2f8f88", "#4aaba3", "#b29f78", "#1f6b65");
    chimney(gx + 2.3, gy + 0.3, 21, 8);
    // hanging sign with a gem
    { const p = iso(gx, gy + d, 13); R(p[0] - 9, p[1], 7, 1, OL); sign(p[0] - 9, p[1] + 2, 6, 6, "#efdcae"); P(p[0] - 6, p[1] + 3, "#2f9c95"); R(p[0] - 7, p[1] + 4, 3, 1, "#2f9c95"); R(p[0] - 8, p[1] + 5, 5, 1, "#46c2b8"); P(p[0] - 6, p[1] + 6, "#2f9c95"); }
    // the camper van parked beside it
    { const vx = gx + 3.15, vy = gy + 0.2;
      box(vx, vy, 0.75, 1.55, 9, 1, "#f4efe2", "#cfc6b2", "#fbf8f0");
      { const a = iso(vx, vy + 1.55, 4), b = iso(vx + 0.75, vy + 1.55, 4); ln(a, b, "#2f9c95"); ln(up(a, 1), up(b, 1), "#2f9c95"); }
      { const a = iso(vx + 0.75, vy + 1.55, 4), b = iso(vx + 0.75, vy, 4); ln(a, b, "#2f9c95"); ln(up(a, 1), up(b, 1), "#2f9c95"); }
      opening("R", vx, vy, 0.75, 1.55, 1, 0.2, 5, 4, 3, "#9cc8e0"); opening("R", vx, vy, 0.75, 1.55, 1, 0.9, 5, 3, 3, "#9cc8e0"); opening("L", vx, vy, 0.75, 1.55, 1, 0.15, 5, 4, 3, "#9cc8e0");
      for (const [x, y] of [[vx + 0.75, vy + 0.3], [vx + 0.75, vy + 1.25]]) { const p = iso(x, y); R(p[0] - 2, p[1] - 3, 3, 3, OL); P(p[0] - 1, p[1] - 2, "#8a8a9a"); }
      const r = iso(vx + 0.2, vy + 0.4, 11); R(r[0] - 3, r[1] - 2, 7, 2, "#c98a3a"); R(r[0] - 3, r[1] - 2, 7, 1, "#e0b06e"); }
    alarmAt("roamgem", [top[0] + 14, top[1] - 8]);
  }
  function shop() {
    const [gx, gy, w, d] = FP.etsy, L = LT("etsy");
    box(gx, gy, w, d, 19, 0, "#b8664a", "#8a4a36"); facelines("L", gx, gy, w, d, 0, 19, 3, "#9a523a"); facelines("R", gx, gy, w, d, 0, 19, 3, "#6f3a2a");
    opening("L", gx, gy, w, d, 0, 0.2, 3, 7, 8, L, 0.4); opening("L", gx, gy, w, d, 0, 1.25, 0, 5, 11, "#7a4a2a");
    { const p = iso(gx + 0.2, gy + d, 4); for (const [i, cc] of [[1, "#f4f1e6"], [3, "#e2683a"], [5, "#3b6fb0"]]) { R(p[0] + i, p[1] + Math.floor(i / 2) - 3, 2, 2, cc); } }
    for (const u of [0.35, 1.35, 2.3]) opening("R", gx, gy, w, d, 0, u, 8, 4, 6, L);
    { const a = iso(gx + 0.1, gy + d, 14); for (let i = 0; i < 26; i++) R(a[0] + i, a[1] + Math.floor(i / 2), 1, 4 + (i % 2), Math.floor(i / 3) % 2 ? "#fff2dc" : "#e2683a"); ln([a[0], a[1] - 1], [a[0] + 25, a[1] + 11], OL); for (let i = 0; i < 26; i += 3) P(a[0] + i, a[1] + Math.floor(i / 2) + 5, OL); }
    const top = gable(gx, gy, w, d, 19, 12, "#d4703a", "#ec8f55", "#8a4a36", "#a8521f");
    chimney(gx + 0.3, gy + 0.4, 22, 9);
    // a mug sign on the corner
    { const p = iso(gx + w, gy + d, 15); sign(p[0] + 2, p[1] - 6, 7, 6, "#fff2dc"); R(p[0] + 4, p[1] - 5, 3, 4, "#e2683a"); P(p[0] + 7, p[1] - 4, "#e2683a"); }
    alarmAt("etsy", [top[0] + 8, top[1] - 10]);
  }
  function stall() {
    const [gx, gy] = FP.ebay, L = LT("ebay");
    const post = (x, y) => { const p = iso(x, y); R(p[0], p[1] - 9, 1, 9, "#7a5230"); P(p[0], p[1] - 10, "#a7774a"); };
    for (let t = 0; t <= 2; t += 0.5) { post(gx - 0.3, gy - 0.3 + t * 1.2); post(gx - 0.3 + t * 1.15, gy - 0.3); }
    for (const z of [7, 3]) { ln(iso(gx - 0.3, gy - 0.3, z), iso(gx - 0.3, gy + 2.1, z), "#9b6a3c"); ln(iso(gx - 0.3, gy - 0.3, z), iso(gx + 2, gy - 0.3, z), "#9b6a3c"); }
    if (B.ebay?.gateClosed) { const a = iso(gx - 0.3, gy + 0.6), b = iso(gx - 0.3, gy + 1.4); poly([up(a, 1), up(b, 1), up(b, 9), up(a, 9)], "#6d4528"); ln(up(a, 1), up(b, 9), "#9b6a3c"); ln(up(a, 9), up(b, 9), OL); }
    for (const [x, y] of [[gx + 0.2, gy + 1.8], [gx + 1.8, gy + 1.8], [gx + 1.8, gy + 0.2]]) { const p = iso(x, y); R(p[0], p[1] - 20, 1, 20, "#5b3a22"); }
    box(gx + 0.2, gy + 1.2, 1.6, 0.6, 8, 0, "#8a5a30", "#6b4527", "#b07a45");
    for (let i = 0; i < 5; i++) { const p = iso(gx + 0.4 + i * 0.3, gy + 1.5, 8); R(p[0] - 1, p[1] - 4, 3, 4, ["#3b6fb0", "#f4f1e6", "#e0483a", "#2f9c95", "#ffd75e"][i]); P(p[0] - 1, p[1] - 4, "rgba(255,255,255,.5)"); }
    box(gx + 1.3, gy + 0.3, 0.5, 0.5, 4, 0, "#c8955a", "#a6763e", "#e0b07a"); box(gx + 1.35, gy + 0.35, 0.4, 0.4, 4, 4, "#c8955a", "#a6763e", "#e0b07a");
    const A = iso(gx + 0.1, gy + 0.1, 20), Bp = iso(gx + 1.9, gy + 0.1, 20), C = iso(gx + 1.9, gy + 1.9, 16), D = iso(gx + 0.1, gy + 1.9, 16);
    poly([A, Bp, C, D], "#f2b84a");
    for (let k = 1; k < 6; k += 2) poly([lerp(D, A, k / 6), lerp(C, Bp, k / 6), lerp(C, Bp, (k + 1) / 6), lerp(D, A, (k + 1) / 6)], "#fff2d0");
    for (let i = 0; i <= 16; i++) { const p = lerp(D, C, i / 16); R(p[0], p[1], 1, 2 + (i % 2), i % 4 < 2 ? "#fff2d0" : "#f2b84a"); }
    ln(D, C, OL); ln(C, Bp, OL); ln(A, D, OL); ln(A, Bp, OL);
    if (GLOW[L]) { const p = lerp(D, C, 0.5); R(p[0] - 1, p[1] + 4, 3, 3, GLASS[L]); lights.push({ x: p[0], y: p[1] + 5, r: 16, c: GLOW[L], a: 0.32, f: 1 }); }
    if (B.ebay?.gateClosed) { const s = iso(gx - 0.3, gy + 1.0, 10); sign(s[0] - 2, s[1] - 7, 5, 7, "#f4e3b5"); R(s[0] - 1, s[1] - 6, 3, 1, "#a35a16"); P(s[0], s[1] - 5, "#a35a16"); R(s[0] - 1, s[1] - 3, 3, 1, "#a35a16"); }
    alarmAt("ebay", [A[0], A[1] - 8]);
  }
  function tower() {
    const [gx, gy, w, d] = FP.copy, L = LT("copy");
    box(gx + 0.2, gy + 0.2, w - 0.4, d - 0.4, 44, 0, "#a3abb8", "#747c8b");
    facelines("L", gx + 0.2, gy + 0.2, w - 0.4, d - 0.4, 0, 44, 6, "#8c94a2"); facelines("R", gx + 0.2, gy + 0.2, w - 0.4, d - 0.4, 0, 44, 6, "#626a78");
    for (const z of [9, 21, 33]) for (const u of [0.15, 0.85]) { opening("L", gx + 0.2, gy + 0.2, w - 0.4, d - 0.4, 0, u, z, 4, 7, L, 0.15); opening("R", gx + 0.2, gy + 0.2, w - 0.4, d - 0.4, 0, u, z, 4, 7, L, 0.15); }
    opening("L", gx + 0.2, gy + 0.2, w - 0.4, d - 0.4, 0, 0.5, 0, 6, 8, "#4a3326");
    box(gx, gy, w, d, 4, 44, "#b9c0cc", "#8a92a0", "#cfd5df");
    const T = pyramid(gx, gy, w, d, 48, 18, "#4f7fd8", "#2f5aa8", "#6d97e6");
    R(T[0], T[1] - 8, 1, 8, OL); beacon = [T[0] - 1, T[1] - 10];
    // the chart board out front
    const m = iso(gx - 0.3, gy + 2.7);
    R(m[0] - 1, m[1] - 7, 1, 7, "#4a3326"); R(m[0] - 9, m[1] - 18, 16, 12, OL); R(m[0] - 8, m[1] - 17, 14, 10, "#141c28");
    for (const [px, py] of [[1, 7], [2, 6], [3, 7], [4, 5], [5, 6], [6, 4], [7, 5], [8, 3], [9, 4], [10, 2], [11, 1], [12, 1]]) P(m[0] - 8 + px, m[1] - 17 + py, "#5ee08a");
    lights.push({ x: m[0] - 1, y: m[1] - 12, r: 12, c: "94,224,138", a: 0.25, f: 0 });
    alarmAt("copy", [T[0] + 8, T[1] - 4]);
  }
  function site() {
    const [gx, gy, w, d] = FP.sticks, L = LT("sticks");
    const building = ["planned", "building"].includes(B.sticks?.live); // still being built: scaffolding
    if (building) {
      for (let x = gx; x < gx + w; x++) for (let y = gy; y < gy + d; y++) poly(tile(x, y), (x + y) % 2 ? "#7a6146" : "#846a4c");
      box(gx, gy, 0.35, d, 14, 0, "#a65d45", "#7d4434", "#c27058"); box(gx + 0.35, gy + d - 0.35, w - 0.35, 0.35, 8, 0, "#b8664a", "#8a4a36", "#c97a5e");
      const poles = [[gx, gy], [gx + w, gy], [gx + w, gy + d], [gx, gy + d]].map(([x, y]) => iso(x, y));
      for (const p of poles) ln(p, up(p, 30), "#c99a5f");
      for (const z of [13, 26]) { const q = poles.map((p) => up(p, z)); ln(q[3], q[2], "#e0b06e"); ln(q[2], q[1], "#e0b06e"); ln(q[0], q[3], "#b98a52"); ln(q[0], q[1], "#b98a52"); }
    } else { // the cartoon studio: a bright little house with a TV antenna
      box(gx, gy, w, d, 15, 0, "#f2d36a", "#c9a840");
      opening("L", gx, gy, w, d, 0, 0.2, 5, 5, 6, L); opening("L", gx, gy, w, d, 0, 1.2, 0, 5, 10, "#3b6fb0"); opening("R", gx, gy, w, d, 0, 0.5, 5, 6, 6, L);
      // round porthole window with a stick figure
      const top = gable(gx, gy, w, d, 15, 11, "#d8483a", "#ec6a5a", "#c9a840", "#a8321f");
      const t = iso(gx + 1, gy + 0.6, 24); R(t[0], t[1] - 10, 1, 10, "#2b2433"); ln([t[0] - 5, t[1] - 10], [t[0] + 5, t[1] - 6], "#8a8a9a"); ln([t[0] - 3, t[1] - 6], [t[0] + 4, t[1] - 3], "#8a8a9a");
      alarmAt("sticks", [top[0] + 8, top[1] - 12]);
    }
    // the stick-figure billboard
    const e = iso(gx - 0.5, gy + d + 0.3);
    R(e[0] - 7, e[1] - 18, 13, 15, OL); R(e[0] - 6, e[1] - 17, 11, 13, "#fbfaf3");
    P(e[0] - 1, e[1] - 15, "#111"); P(e[0] - 2, e[1] - 15, "#111"); R(e[0] - 1, e[1] - 13, 1, 5, "#111"); P(e[0] - 2, e[1] - 12, "#111"); P(e[0] - 3, e[1] - 11, "#111"); P(e[0], e[1] - 12, "#111"); P(e[0] + 1, e[1] - 13, "#111"); P(e[0] - 2, e[1] - 7, "#111"); P(e[0], e[1] - 7, "#111"); P(e[0] - 3, e[1] - 6, "#111"); P(e[0] + 1, e[1] - 6, "#111");
    R(e[0] + 2, e[1] - 16, 2, 2, "#ffd75e");
    R(e[0] - 5, e[1] - 3, 1, 4, "#5b3a22"); R(e[0] + 3, e[1] - 3, 1, 4, "#5b3a22");
    if (building) alarmAt("sticks", [e[0], e[1] - 26]);
  }
  function observatory() {
    const [gx, gy, w, d] = FP.whatif, L = LT("whatif");
    box(gx, gy, w, d, 14, 0, "#d8d2c4", "#a8a090", "#c8c0b0");
    facelines("L", gx, gy, w, d, 0, 14, 4, "#c4bcac"); facelines("R", gx, gy, w, d, 0, 14, 4, "#948c7c");
    opening("L", gx, gy, w, d, 0, 0.2, 5, 4, 6, L); opening("L", gx, gy, w, d, 0, 1.1, 0, 5, 10, "#4a3a5a"); opening("R", gx, gy, w, d, 0, 0.6, 5, 5, 6, L);
    // the dome
    const cc = iso(gx + w / 2, gy + d / 2, 14), r = 13;
    for (let dy = -r; dy <= 0; dy++) { const hw = Math.round(Math.sqrt(r * r - dy * dy)); for (let dx = -hw; dx <= hw; dx++) { const l = (-dx * 0.7 - dy * 0.5) / r; P(cc[0] + dx, cc[1] + dy, Math.abs(dx) === hw || dy === -r ? OL : l > 0.45 ? "#e4eaf6" : l > 0 ? "#bcc6dc" : l > -0.4 ? "#94a0bc" : "#76809e"); } }
    R(cc[0] - r, cc[1], r * 2 + 1, 1, OL);
    // the slit, lit from inside
    const sl = GLOW[L] ? GLASS[L] : "#2a2540";
    for (let y = -r + 2; y <= -1; y++) R(cc[0] + 1, cc[1] + y, 3, 1, sl);
    ln([cc[0], cc[1] - r + 1], [cc[0], cc[1] - 1], OL); ln([cc[0] + 4, cc[1] - r + 1], [cc[0] + 4, cc[1] - 1], OL);
    if (GLOW[L]) lights.push({ x: cc[0] + 2, y: cc[1] - 6, r: 16, c: GLOW[L], a: 0.35, f: 3 });
    // the telescope sticking out
    for (let i = 0; i < 9; i++) { const x = cc[0] + 3 + i, y = cc[1] - 7 - Math.round(i * 0.6); R(x, y, 1, 3, i > 6 ? "#5a6480" : "#8a94b0"); P(x, y - 1, OL); P(x, y + 3, OL); }
    anim.push({ kind: "star", p: [cc[0] + 16, cc[1] - 18] });
    // a question-mark sign
    const m = iso(gx + w + 0.3, gy + d + 0.2);
    R(m[0], m[1] - 8, 1, 8, "#5b3a22"); sign(m[0] - 3, m[1] - 15, 7, 7, "#f4ecd8"); R(m[0] - 1, m[1] - 14, 3, 1, "#5a8fd8"); P(m[0] + 1, m[1] - 13, "#5a8fd8"); P(m[0], m[1] - 12, "#5a8fd8"); P(m[0], m[1] - 10, "#5a8fd8");
    alarmAt("whatif", [cc[0], cc[1] - r - 8]);
  }
  function studio() {
    const [gx, gy, w, d] = FP.clips, L = LT("clips");
    box(gx, gy, w, d, 18, 0, "#4b4566", "#36314c", "#5a5478");
    facelines("L", gx, gy, w, d, 0, 18, 6, "#423d5a"); facelines("R", gx, gy, w, d, 0, 18, 6, "#2e2a42");
    // big studio door and windows
    { const p = iso(gx + 1.4, gy + d, 0); for (let i = 0; i < 12; i++) R(p[0] + i, p[1] + Math.floor(i / 2) - 12, 1, 12, i === 0 || i === 11 ? OL : "#2a2638"); for (let k = 3; k < 12; k += 3) ln([p[0] + 1, p[1] - 12 + k], [p[0] + 10, p[1] - 12 + k + 5], "#3a3550"); }
    opening("L", gx, gy, w, d, 0, 2.5, 7, 4, 6, L);
    for (const u of [0.4, 1.2]) opening("R", gx, gy, w, d, 0, u, 7, 5, 6, L);
    // clapperboard on the wall
    { const p = iso(gx + w, gy + d - 1.6, 15); sign(p[0] - 8, p[1] - 1, 7, 5, "#1b1526", "#f4ecd8"); for (let i = 0; i < 7; i += 2) P(p[0] - 8 + i, p[1] - 2, "#f4ecd8"); }
    // the screen on the front wall (its picture is animated) and a red light on the roof
    const s0 = iso(gx + 0.2, gy + d, 16), s1 = iso(gx + 1.25, gy + d, 16);
    const scr = { kind: "screen", x: s0[0], y: s0[1] - 0, w: s1[0] - s0[0], h: 9, sl: 0.5, lit: L !== "off" };
    for (let x = -1; x <= scr.w; x++) R(scr.x + x, scr.y + Math.floor(x * 0.5) - 1, 1, scr.h + 2, OL);
    anim.push(scr);
    if (L !== "off") lights.push({ x: scr.x + scr.w / 2, y: scr.y + 7, r: 18, c: "200,120,255", a: 0.22, f: 4 });
    { const r = iso(gx + 2.4, gy + 0.6, 18); R(r[0], r[1] - 5, 1, 5, "#2b2433"); anim.push({ kind: "rec", p: [r[0], r[1] - 6] }); R(r[0] - 1, r[1] - 7, 3, 1, OL); }
    const s1top = iso(gx + w, gy, 18);
    // camera on a tripod out front
    { const p = iso(gx + w + 0.35, gy + d + 0.1); ln(p, [p[0] - 3, p[1] - 8], "#2b2433"); ln([p[0] - 6, p[1]], [p[0] - 3, p[1] - 8], "#2b2433"); ln([p[0] - 3, p[1] + 1], [p[0] - 3, p[1] - 8], "#2b2433"); R(p[0] - 6, p[1] - 12, 6, 4, "#2b2738"); R(p[0] - 7, p[1] - 13, 8, 1, OL); R(p[0], p[1] - 11, 2, 2, "#5a6480"); P(p[0] - 5, p[1] - 11, "#e0483a"); anim.push({ kind: "rec", p: [p[0] - 5, p[1] - 11] }); }
    alarmAt("clips", [s1top[0], s1top[1] - 12]);
  }
  function arcade() {
    const [gx, gy, w, d] = FP.games, L = LT("games");
    box(gx, gy, w, d, 17, 0, "#3a2a5e", "#2a1f48", "#4a3a72");
    const neon = L === "off" ? "#5a4a7a" : "#ff5ad6", neon2 = L === "off" ? "#4a5a7a" : "#5af0ff";
    { const D = iso(gx, gy + d, 0), C = iso(gx + w, gy + d, 0), Bp = iso(gx + w, gy, 0); ln(up(D, 17), up(C, 17), neon); ln(up(C, 17), up(Bp, 17), neon2); ln(up(D, 1), up(C, 1), neon); ln(D, up(D, 17), neon); ln(up(C, 1), up(Bp, 1), neon2); }
    opening("L", gx, gy, w, d, 0, 0.25, 0, 10, 11, L, 0.4);
    // arcade machines inside the glass
    { const p = iso(gx + 0.25, gy + d, 0); for (const i of [1, 4, 7]) { R(p[0] + i, p[1] + Math.floor(i / 2) - 7, 2, 7, "#2a1f48"); P(p[0] + i, p[1] + Math.floor(i / 2) - 6, L === "off" ? "#3a3550" : "#5af0ff"); } }
    opening("R", gx, gy, w, d, 0, 0.5, 6, 5, 6, L);
    // a pixel invader on the side
    { const p = iso(gx + w, gy + 1.8, 9); for (const [x, y] of [[0, 0], [4, 0], [1, 1], [2, 1], [3, 1], [0, 2], [1, 2], [3, 2], [4, 2], [0, 3], [4, 3]]) P(p[0] + x - 8, p[1] + y - Math.floor(x / 2) - 4 + 0, neon2); }
    // the joystick sign on the roof, with bulbs
    const s = iso(gx + 1, gy + 1, 17);
    R(s[0] - 1, s[1] - 4, 2, 4, "#2b2433");
    R(s[0] - 11, s[1] - 16, 22, 12, OL); R(s[0] - 10, s[1] - 15, 20, 10, "#1b1526");
    R(s[0] - 4, s[1] - 8, 8, 2, "#5a5478"); R(s[0] - 4, s[1] - 7, 8, 1, "#3a3550"); R(s[0], s[1] - 12, 1, 4, "#8a8a9a"); ell(s[0], s[1] - 13, 2, 2, "#e0483a"); P(s[0] - 1, s[1] - 14, "#ff9a8a");
    R(s[0] + 5, s[1] - 9, 2, 2, "#5af0ff"); R(s[0] - 7, s[1] - 9, 2, 2, "#ffd75e");
    anim.push({ kind: "bulbs", x: s[0] - 10, y: s[1] - 15, w: 20, h: 10, on: L !== "off" });
    if (L !== "off") lights.push({ x: s[0], y: s[1] - 10, r: 22, c: "255,90,214", a: 0.3, f: 5 });
    alarmAt("games", [s[0], s[1] - 24]);
  }
  function bookshop() {
    const [gx, gy, w, d] = FP.books, L = LT("books");
    box(gx, gy, w, d, 16, 0, "#c47a5a", "#94583f");
    for (let z = 2; z < 16; z += 3) { facelines("L", gx, gy, w, d, 0, 16, 3, "#b06a4c"); facelines("R", gx, gy, w, d, 0, 16, 3, "#7f4a34"); }
    // the shop window with colourful spines
    const p = opening("L", gx, gy, w, d, 0, 0.15, 3, 9, 8, L, 0.38);
    for (let i = 0; i < 9; i++) if (i % 3 !== 2) R(p[0] + i, p[1] + Math.floor(i / 2) - 4, 1, 4, ["#e0483a", "#3b6fb0", "#ffd75e", "#2f9c95", "#f1a0b0", "#7a4fd0"][i % 6]);
    opening("L", gx, gy, w, d, 0, 1.35, 0, 5, 10, "#4a6a3a");
    opening("R", gx, gy, w, d, 0, 0.5, 6, 4, 6, L); opening("R", gx, gy, w, d, 0, 1.4, 6, 3, 6, L);
    const top = gable(gx, gy, w, d, 16, 12, "#3f7a52", "#5a9a6a", "#94583f", "#2c5a3c");
    chimney(gx + 1.5, gy + 0.3, 20, 8);
    // an open-book sign hanging off the corner
    { const q = iso(gx + w, gy + d, 13); R(q[0], q[1], 6, 1, OL); R(q[0] + 5, q[1], 1, 2, OL); sign(q[0] + 2, q[1] + 2, 8, 5, "#f4ecd8"); R(q[0] + 5, q[1] + 2, 1, 5, "#c8b896"); R(q[0] + 3, q[1] + 3, 2, 1, "#8a8a9a"); R(q[0] + 7, q[1] + 3, 2, 1, "#8a8a9a"); }
    // paper stacks
    { const q = iso(gx - 0.2, gy + 0.6); for (let k = 0; k < 3; k++) R(q[0] - 3, q[1] - 2 - k * 2, 6, 2, k % 2 ? "#e8e0cc" : "#f8f4ea"); R(q[0] - 4, q[1] - 7, 8, 1, OL); }
    alarmAt("books", [top[0] + 8, top[1] - 10]);
  }
  function bank() {
    const [gx, gy, w, d] = FP.bank, L = LT("bank");
    box(gx - 0.1, gy - 0.1, w + 0.2, d + 0.2, 3, 0, "#b8b0a0", "#8e8678", "#cfc7b6");
    box(gx, gy, w, d, 16, 3, "#ebe4d4", "#c4bca8");
    // columns on the front (right face), in front of a shaded porch
    { const C = iso(gx + w, gy + d - 0.05, 3), Bp = iso(gx + w, gy + 0.05, 3); poly([C, Bp, up(Bp, 16), up(C, 16)], "#7a7262"); }
    for (const u of [0.12, 0.6, 1.4, 1.88]) { const a = iso(gx + w, gy + d - u, 3); R(a[0] - 1, a[1] - 16, 1, 16, "#fbf8f0"); R(a[0], a[1] - 16, 1, 16, "#d8d0c0"); R(a[0] - 2, a[1] - 17, 4, 2, "#b8b0a0"); R(a[0] - 2, a[1] - 1, 4, 1, "#b8b0a0"); }
    opening("R", gx, gy, w, d, 3, 0.85, 0, 5, 11, "#6a4a1a");
    opening("L", gx, gy, w, d, 3, 0.3, 5, 3, 7, L); opening("L", gx, gy, w, d, 3, 1.3, 5, 3, 7, L);
    const top = gable(gx, gy, w, d, 19, 9, "#5a6a8a", "#7a8aaa", "#ddd6c4", "#46546e");
    // gold coin on the pediment
    { const q = iso(gx + w, gy + d / 2, 22); ell(q[0] - 3, q[1], 3, 3, OL); ell(q[0] - 3, q[1], 2, 2, "#f2c84a"); P(q[0] - 4, q[1] - 1, "#fff0a8"); P(q[0] - 3, q[1], "#b8862a"); lights.push({ x: q[0] - 3, y: q[1], r: 12, c: "255,210,90", a: 0.3, f: 1.5 }); }
    // an up-arrow chart on a post
    const m = iso(gx - 0.4, gy + d + 0.2);
    R(m[0], m[1] - 8, 1, 8, "#5b3a22"); sign(m[0] - 5, m[1] - 16, 10, 8, "#141c28");
    for (const [x, y] of [[1, 6], [2, 5], [3, 5], [4, 4], [5, 3], [6, 2], [7, 1]]) P(m[0] - 5 + x, m[1] - 16 + y, "#5ee08a"); P(m[0] + 1, m[1] - 15, "#5ee08a"); P(m[0] + 2, m[1] - 14, "#5ee08a");
    alarmAt("bank", [top[0] + 8, top[1] - 8]);
  }
  function warehouse() {
    const [gx, gy, w, d] = FP.depot, L = LT("depot");
    box(gx, gy, w, d, 16, 0, "#7a8494", "#5a6272");
    vbeams("L", gx, gy, w, d, 0, 16, 14, "#6a7484"); vbeams("R", gx, gy, w, d, 0, 16, 9, "#4c5464");
    for (const u of [0.35, 1.75]) { const p = iso(gx + u, gy + d, 0); for (let i = 0; i < 10; i++) { R(p[0] + i, p[1] + Math.floor(i / 2) - 11, 1, 11, i === 0 || i === 9 ? OL : "#4a5262"); } for (let k = 2; k < 11; k += 2) ln([p[0] + 1, p[1] - 11 + k], [p[0] + 8, p[1] - 11 + k + 4], "#3a4252"); }
    for (const u of [0.3, 1.0, 1.7]) opening("R", gx, gy, w, d, 0, u, 9, 4, 4, L);
    gable(gx, gy, w, d, 16, 6, "#6a6f7c", "#868b98", "#5a6272", "#585d6a");
    // crates, a cone and tape: not started yet
    for (const [x, y] of [[gx + w + 0.15, gy + d - 0.6], [gx + w + 0.15, gy + d - 1.2]]) box(x, y, 0.5, 0.5, 5, 0, "#b98a52", "#8a6438", "#d0a066");
    { const p = iso(gx + 1.2, gy + d + 0.6); R(p[0], p[1] - 5, 1, 1, "#ff8a3a"); R(p[0] - 1, p[1] - 4, 3, 2, "#ff8a3a"); R(p[0] - 1, p[1] - 3, 3, 1, "#f4ecd8"); R(p[0] - 2, p[1] - 2, 5, 2, "#ff8a3a"); }
    if (L === "off") { const a = iso(gx + 0.2, gy + d + 0.5, 5), b = iso(gx + 2.6, gy + d + 0.5, 5); for (let i = 0; i <= 1; i += 1 / 16) { const q = lerp(a, b, i); P(q[0], q[1], Math.floor(i * 16) % 2 ? "#ffd75e" : "#1b1526"); } }
    alarmAt("depot", [iso(gx + 1.5, gy, 30)[0], iso(gx + 1.5, gy, 30)[1]]);
  }
  function airfield() {
    const [gx, gy, w, d] = FP.blackbox, L = LT("blackbox");
    // the hangar with a round roof
    const hx = gx, hy = gy + 0.9, hw = 2, hd = 2.1;
    box(hx, hy, hw, hd, 9, 0, "#8a8e98", "#6a6e78");
    { const p = iso(hx + 0.35, hy + hd, 0); for (let i = 0; i < 18; i++) R(p[0] + i, p[1] + Math.floor(i / 2) - 9, 1, 9, i === 0 || i === 17 ? OL : GLOW[L] ? "#2a2a38" : "#22222c"); if (GLOW[L]) for (let i = 1; i < 17; i++) R(p[0] + i, p[1] + Math.floor(i / 2) - 2, 1, 2, "rgba(255,205,110,.55)"); }
    for (let k = 0; k <= 8; k++) { const a = Math.PI * (k / 8), z = 9 + Math.round(Math.sin(a) * 8), v = hd * (1 - (1 - Math.cos(a)) / 2); const p0 = iso(hx, hy + v, z), p1 = iso(hx + hw, hy + v, z); if (k < 8) { const v2 = hd * (1 - (1 - Math.cos(Math.PI * ((k + 1) / 8))) / 2), z2 = 9 + Math.round(Math.sin(Math.PI * ((k + 1) / 8)) * 8); poly([p0, p1, iso(hx + hw, hy + v2, z2), iso(hx, hy + v2, z2)], k < 4 ? "#a8acb8" : "#8a8e9a"); } ln(p0, p1, "#6a6e78"); }
    { const r = []; for (let k = 0; k <= 8; k++) { const a = Math.PI * (k / 8); r.push(iso(hx + hw, hy + hd * (1 - (1 - Math.cos(a)) / 2), 9 + Math.round(Math.sin(a) * 8))); } poly([iso(hx + hw, hy + hd, 9), ...r, iso(hx + hw, hy, 9)], "#7a7e88"); for (let i = 0; i < r.length - 1; i++) ln(r[i], r[i + 1], OL); }
    // the control tower
    const tx = gx + 0.15, ty = gy, tw = 0.7;
    box(tx, ty, tw, tw, 26, 0, "#d8d2c4", "#a8a090");
    opening("L", tx, ty, tw, tw, 0, 0.25, 8, 3, 5, L); opening("R", tx, ty, tw, tw, 0, 0.25, 16, 3, 5, L);
    box(tx - 0.2, ty - 0.2, tw + 0.4, tw + 0.4, 7, 26, "#3a4a5e", "#2a3a4e", "#5a6a7e");
    opening("L", tx - 0.2, ty - 0.2, tw + 0.4, tw + 0.4, 26, 0.1, 1, 15, 5, GLOW[L] ? L : "blue", 0.2); opening("R", tx - 0.2, ty - 0.2, tw + 0.4, tw + 0.4, 26, 0.1, 1, 9, 5, GLOW[L] ? L : "blue", 0.2);
    box(tx - 0.3, ty - 0.3, tw + 0.6, tw + 0.6, 2, 33, "#6a7a8e", "#4a5a6e", "#8a9aae");
    const top = iso(tx + tw / 2, ty + tw / 2, 35); R(top[0], top[1] - 6, 1, 6, OL); anim.push({ kind: "beacon", p: [top[0] - 1, top[1] - 8] });
    // windsock
    { const p = iso(gx + w + 0.3, gy + 0.2); R(p[0], p[1] - 14, 1, 14, "#8a8a9a"); for (let i = 0; i < 6; i++) R(p[0] + 1 + i, p[1] - 14 + Math.floor(i / 3), 1, 3 - Math.floor(i / 3), i % 2 ? "#f4ecd8" : "#ff8a3a"); }
    alarmAt("blackbox", [top[0], top[1] - 14]);
  }
  function plane() {
    // the parked plane on the runway (with an orange black box sign: The Black Box Files)
    const c0 = iso(15.2, 19.9);
    const body = [[-12, 0], [-10, -2], [8, -2], [11, -1], [12, 0], [11, 1], [-10, 1]];
    poly(body.map(([x, y]) => [c0[0] + x, c0[1] + y - 4]), "#f4f1ea");
    ln([c0[0] - 10, c0[1] - 6], [c0[0] + 8, c0[1] - 6], OL); ln([c0[0] - 10, c0[1] - 3], [c0[0] + 11, c0[1] - 3], OL); P(c0[0] + 11, c0[1] - 5, OL); P(c0[0] + 12, c0[1] - 4, OL); P(c0[0] - 11, c0[1] - 5, OL); P(c0[0] - 12, c0[1] - 4, OL);
    R(c0[0] - 8, c0[1] - 5, 17, 1, "#d8483a");
    for (let i = 0; i < 5; i++) P(c0[0] - 4 + i * 3, c0[1] - 6 + 1, "#5a8fd8");
    R(c0[0] + 8, c0[1] - 6, 2, 1, "#2a3a5e");
    poly([[c0[0] - 9, c0[1] - 6], [c0[0] - 12, c0[1] - 13], [c0[0] - 10, c0[1] - 13], [c0[0] - 5, c0[1] - 6]], "#d8483a"); ln([c0[0] - 12, c0[1] - 13], [c0[0] - 9, c0[1] - 6], OL); ln([c0[0] - 10, c0[1] - 13], [c0[0] - 5, c0[1] - 6], OL);
    poly([[c0[0] - 3, c0[1] - 3], [c0[0] + 3, c0[1] - 3], [c0[0] - 4, c0[1] + 3], [c0[0] - 8, c0[1] + 3]], "#c8c4bc"); ln([c0[0] - 8, c0[1] + 3], [c0[0] - 4, c0[1] + 3], OL); ln([c0[0] + 3, c0[1] - 3], [c0[0] - 4, c0[1] + 3], OL);
    R(c0[0] - 1, c0[1], 2, 2, OL); R(c0[0] + 8, c0[1] - 1, 1, 2, OL);
    ell(c0[0], c0[1] + 2, 12, 1, "rgba(10,10,20,.25)");
    // the black box itself on a crate beside it
    const b = iso(17.6, 19.4); sign(b[0] - 3, b[1] - 6, 6, 5, "#ff8a3a"); R(b[0] - 2, b[1] - 5, 4, 1, "#1b1526"); R(b[0] - 2, b[1] - 3, 4, 1, "#1b1526");
  }

  // A building for any business without a hand-drawn one (and the idea lab): walls, windows lit by its state, a gable
  // roof in its own colour, and a sign post. Colours come from its key, so it keeps its look between refreshes.
  const PALETTE = [
    { wall: "#d9c7a6", side: "#a8957a", roof: "#3f7ac0", roofL: "#5a94d8", line: "#2f5a90", sign: "#3f7ac0" },
    { wall: "#e0d0c0", side: "#b09a88", roof: "#b04a5a", roofL: "#cc6676", line: "#863442", sign: "#e0483a" },
    { wall: "#cfd8c4", side: "#9ea893", roof: "#3f8a5a", roofL: "#58a674", line: "#2c6642", sign: "#2f9c95" },
    { wall: "#e4d9b8", side: "#b3a684", roof: "#8a5ac8", roofL: "#a276e0", line: "#64409a", sign: "#7a4fd0" },
  ];
  function generic(k) {
    const [gx0, gy0, w0, d0] = FP[k], gx = gx0 + 0.15, gy = gy0 + 0.15, w = w0 - 0.3, d = d0 - 0.3, L = LT(k);
    let hsh = 0; for (const ch of k) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0;
    const pal = PALETTE[hsh % PALETTE.length];
    box(gx, gy, w, d, 15, 0, pal.wall, pal.side);
    facelines("L", gx, gy, w, d, 0, 15, 5, pal.side); facelines("R", gx, gy, w, d, 0, 15, 5, "rgba(25,21,38,.25)");
    opening("L", gx, gy, w, d, 0, 0.15, 5, 4, 6, L); opening("L", gx, gy, w, d, 0, 0.75, 0, 4, 9, "#5a3a26"); opening("L", gx, gy, w, d, 0, 1.25, 5, 3, 6, L);
    opening("R", gx, gy, w, d, 0, 0.3, 5, 4, 6, L); opening("R", gx, gy, w, d, 0, 1.05, 5, 4, 6, L);
    const top = gable(gx, gy, w, d, 15, 10, pal.roof, pal.roofL, pal.side, pal.line);
    if (k === "lab") { // the idea lab: a light bulb on the roof
      const t = iso(gx + w / 2, gy + d / 2, 26); R(t[0], t[1] - 4, 1, 4, OL);
      const lit = GLOW[L]; ell(t[0], t[1] - 7, 3, 3, OL); ell(t[0], t[1] - 7, 2, 2, lit ? "#ffe98a" : "#6a6480"); R(t[0] - 1, t[1] - 4, 3, 1, "#8a8a9a");
      if (lit) lights.push({ x: t[0], y: t[1] - 7, r: 14, c: "255,225,120", a: 0.45, f: 2 });
    }
    const m = iso(gx + w + 0.35, gy + d + 0.15);
    R(m[0], m[1] - 8, 1, 8, "#5b3a22"); sign(m[0] - 3, m[1] - 13, 7, 5, "#f4ecd8"); R(m[0] - 1, m[1] - 12, 3, 3, pal.sign);
    alarmAt(k, [top[0], top[1] - 10]);
  }
  // A closed business (stopped, parked or paused; Jarne 15 Dec): planks across the door, warning tape and a sign.
  // The tag above it says which ("Gesloten", "Geparkeerd", "Gepauzeerd").
  function closure(k) {
    const st = B[k]?.closed;
    if (!st || !FP[k]) return;
    const [gx, gy, w, d] = FP[k];
    const a = iso(gx + w * 0.25, gy + d + 0.05), b2 = iso(gx + w * 0.75, gy + d + 0.05);
    ln(up(a, 1), up(b2, 9), "#8a5a30"); ln(up(a, 2), up(b2, 10), "#6b4527"); ln(up(a, 9), up(b2, 1), "#8a5a30"); ln(up(a, 10), up(b2, 2), "#6b4527");
    const t0 = iso(gx - 0.1, gy + d + 0.45), t1 = iso(gx + w + 0.1, gy + d + 0.45);
    for (let i = 0; i <= 1; i += 1 / 20) { const q = lerp(t0, t1, i); P(q[0], q[1] - 3, Math.floor(i * 20) % 2 ? "#ffd75e" : "#1b1526"); }
    const s0 = iso(gx + w * 0.5, gy + d + 0.6);
    R(s0[0], s0[1] - 7, 1, 7, "#4a3326");
    sign(s0[0] - 5, s0[1] - 14, 11, 7, st === "Gesloten" ? "#3a2a2a" : "#3a3326");
    if (st === "Gesloten") { ln([s0[0] - 3, s0[1] - 13], [s0[0] + 3, s0[1] - 9], "#ff5a4a"); ln([s0[0] + 3, s0[1] - 13], [s0[0] - 3, s0[1] - 9], "#ff5a4a"); }
    else { R(s0[0] - 2, s0[1] - 13, 2, 5, "#ffb45a"); R(s0[0] + 1, s0[1] - 13, 2, 5, "#ffb45a"); }
  }

  // ---- everything back to front, each object on its own layer so it can cover a person behind it ----
  const objs = [];
  const add = (fp, f, depth) => objs.push({ fp, f, depth: depth ?? fp[0] + fp[2] + fp[1] + fp[3] });
  const DRAW = { hall, jij: cottage, roamgem: inn, etsy: shop, ebay: stall, copy: tower, sticks: site, whatif: observatory, clips: studio, games: arcade, books: bookshop, bank, depot: warehouse, blackbox: airfield };
  for (const k in DRAW) if (FP[k]) add(FP[k], () => { DRAW[k](); closure(k); });
  for (const e of EXTRA) add(FP[e.key], () => { generic(e.key); closure(e.key); });
  add([13, 19, 5, 1], plane);
  const nearBuilt = (x, y) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < N && Y < N && grid[X][Y] !== 0 && grid[X][Y] !== 3) return true; } return false; };
  for (let gx = 0; gx < N; gx++) for (let gy = 0; gy < N; gy++) if (grid[gx][gy] === 0 && !nearBuilt(gx, gy) && hash(gx * 3 + 1, gy * 5 + 2) > 0.5) add([gx, gy, 1, 1], () => tree(gx, gy));
  const lamps = new Set();
  for (const k in PATHS) { const t = PATHS[k][Math.min(PATHS[k].length - 1, 2)]; if (t && PATHS[k].length > 3) lamps.add(`${t[0]},${t[1]}`); }
  for (const [x, y] of [[8, 8], [12, 12], [8, 12], [12, 8]]) lamps.add(`${x},${y}`);
  for (const s of lamps) { const [x, y] = s.split(",").map(Number); add([x, y, 0.3, 1], () => lantern(x, y), x + y + 0.6); const m = iso(x + 0.15, y + 0.5); pool(m[0], m[1], 22, GLOW.warm, 0.3); }
  const layers = [];
  for (const o of objs.sort((a, b) => a.depth - b.depth)) {
    c = sc; bb = [1e9, 1e9, -1e9, -1e9];
    o.f();
    bb = [Math.max(0, bb[0]), Math.max(0, bb[1]), Math.min(W, bb[2]), Math.min(H, bb[3])];
    if (bb[2] > bb[0] && bb[3] > bb[1]) {
      const [x0, y0, x1, y1] = bb, layer = document.createElement("canvas");
      layer.width = x1 - x0; layer.height = y1 - y0;
      layer.getContext("2d").drawImage(scratch, x0, y0, x1 - x0, y1 - y0, 0, 0, x1 - x0, y1 - y0);
      bgc.drawImage(layer, x0, y0);
      sc.clearRect(x0, y0, x1 - x0, y1 - y0);
      layers.push({ fp: o.fp, x: x0, y: y0, w: x1 - x0, h: y1 - y0, layer });
    }
    bb = null;
  }
  c = bgc;
  // dusk: a soft vignette over everything
  { const v = c.createRadialGradient(W / 2, H * 0.55, 120, W / 2, H * 0.55, 300); v.addColorStop(0, "rgba(14,10,36,0)"); v.addColorStop(1, "rgba(14,10,36,.45)"); c.fillStyle = v; c.fillRect(0, 0, W, H); }

  // ---- the little people ----
  const sprites = {};
  const spriteOf = (who) => (sprites[who] ??= personSprites(PEOPLE[who], SKIN[SKIN_OF[who] ?? 0]));
  const walkers = model.walkers.filter((k) => PATHS[k]?.length > 1 && PEOPLE[k]).map((k, i) => ({ k, sp: 0.8 + (i % 3) * 0.12, ph: i * 0.37 + hash(i, 7) * 2 }));
  const spot = (k) => {
    const [gx, gy, w, d] = FP[k], dr = DOOR[k];
    if (dr && (dr[1] >= gy + d || dr[0] >= gx + w)) return [dr[0] + 0.5, dr[1] + 0.5];
    for (const [x, y] of [[gx + Math.floor(w / 2), gy + d], [gx + w, gy + Math.floor(d / 2)]]) if (x < N && y < N && grid[x][y] <= 1) return [x + 0.5, y + 0.4];
    return dr ? [dr[0] + 0.5, dr[1] + 0.5] : [gx + w / 2, gy + d + 0.3];
  };
  const idlers = (model.idlers ?? []).filter((k) => FP[k] && PEOPLE[k]).map((k, i) => ({ k, at: spot(k), ph: i * 1.7 }));
  idlers.push({ k: "jarne", at: [FP.jij[0] + 1.6, FP.jij[1] + FP.jij[3] + 0.45], ph: 0, wave: true });
  const shadow = document.createElement("canvas");
  shadow.width = 9; shadow.height = 3;
  { const s = shadow.getContext("2d"); s.fillStyle = "rgba(8,6,20,.4)"; s.fillRect(1, 0, 7, 3); s.fillRect(0, 1, 9, 1); }

  const glowFor = (Lt) => glowSprite(Lt.c, Lt.r);
  function walkerAt(w, t) {
    const L = PATHS[w.k], n = L.length - 1, pause = 1.6, len = n / w.sp, cyc = 2 * len + 2 * pause;
    let s = ((t / 1000 + w.ph * 7) % cyc + cyc) % cyc, u, dir = 1, still = false;
    if (s < len) u = s * w.sp;
    else if (s < len + pause) { u = n; still = true; }
    else if (s < 2 * len + pause) { u = n - (s - len - pause) * w.sp; dir = -1; }
    else { u = 0; still = true; dir = -1; }
    const i = Math.min(n - 1, Math.floor(u)), f = u - i, a = L[i], b = L[i + 1];
    const gx = a[0] + 0.5 + (b[0] - a[0]) * f, gy = a[1] + 0.5 + (b[1] - a[1]) * f;
    let mx = (b[0] - a[0]) * dir, my = (b[1] - a[1]) * dir;
    const view = mx > 0 || my > 0 ? "front" : "back", mirror = view === "front" ? my > 0 : mx < 0;
    const fr = still ? 1 : Math.floor(u * 4 + (dir < 0 ? 2 : 0)) % 4;
    return { gx, gy, view, mirror, fr, who: w.k, still };
  }
  function idlerAt(p, t) {
    const s = t / 1000 + p.ph * 3;
    if (p.wave) { const waving = s % 7 < 2.2; return { gx: p.at[0], gy: p.at[1], view: "front", mirror: false, fr: waving ? (Math.floor(s * 4) % 2 ? 4 : 5) : 1, who: p.k }; }
    return { gx: p.at[0], gy: p.at[1], view: "front", mirror: Math.floor(s / 3.3) % 2 === 1, fr: 1, who: p.k };
  }

  function frame(t) {
    c = g;
    g.drawImage(bg, 0, 0);
    for (const [x, y, ph] of twinkle) { g.fillStyle = `rgba(255,250,230,${(0.3 + 0.6 * Math.abs(Math.sin(t / 900 + ph * 20))).toFixed(2)})`; g.fillRect(x, y, 1, 1); }
    for (const [x, y] of falls) for (let k = 0; k < 3; k++) { const p = (t / 700 + k / 3 + (x % 5) * 0.07) % 1; R(x, y + 2 + p * (DZ + 30), 1, 3, `rgba(220,240,255,${(0.8 * (1 - p)).toFixed(2)})`); }
    for (const [x, y] of falls) if ((x + Math.floor(t / 200)) % 4 === 0) P(x, y + DZ + 33, "rgba(230,245,255,.7)");
    // a little plane crossing the sky now and then
    { const T = (t / 1000) % 26; if (T < 9) { const px = Math.round(-20 + T * 54), py = Math.round(42 - T * 2.2); R(px, py, 7, 2, "#e8e4f0"); R(px + 1, py - 2, 2, 2, "#e8e4f0"); R(px + 3, py + 2, 3, 1, "#c8c4d0"); P(px + 7, py, Math.floor(t / 300) % 2 ? "#ff5a4a" : "#e8e4f0"); for (let k = 1; k < 8; k++) P(px - k * 3, py + 1, `rgba(255,255,255,${(0.35 - k * 0.04).toFixed(2)})`); } }
    for (const [x, y, ph] of smoke) for (let k = 0; k < 3; k++) { const p = (t / 2400 + k / 3 + ph) % 1; R(x + Math.round(Math.sin(p * 5 + ph * 9) * 2 + p * 4), y - p * 16, 2 + Math.round(p * 2), 2, `rgba(200,190,215,${(0.45 * (1 - p)).toFixed(2)})`); }
    if (flag) for (let i = 0; i < 7; i++) R(flag[0] + i, flag[1] + (Math.sin(t / 180 - i * 0.8) > 0 ? 0 : 1), 1, 3, "#ffd75e");
    if (beacon) R(beacon[0], beacon[1], 3, 2, Math.floor(t / 700) % 2 ? GLASS[LT("copy") === "off" ? "blue" : LT("copy")] : "#2c54a0");
    // people, nearest last; a building in front of someone is painted again over them
    const people = [...walkers.map((w) => walkerAt(w, t)), ...idlers.map((p) => idlerAt(p, t))].sort((a, b) => a.gx + a.gy - (b.gx + b.gy));
    for (const p of people) {
      const [x, y] = iso(p.gx, p.gy), spr = spriteOf(p.who)[p.view][p.fr][p.mirror ? 1 : 0], bob = p.fr === 1 || p.fr === 3 ? (p.still ? 0 : -1) : 0;
      const sx = x - (p.mirror ? SW - 1 - (SX + 3) : SX + 3), sy = y - (SY + 12) + bob;
      g.drawImage(shadow, x - 4, y - 1);
      g.drawImage(spr, sx, sy);
      for (const Ly of layers) {
        const [fx, fy, fw, fd] = Ly.fp;
        if (!(p.gx < fx + fw && p.gy < fy + fd)) continue;
        if (Ly.x >= sx + SW || Ly.x + Ly.w <= sx || Ly.y >= sy + SH || Ly.y + Ly.h <= y - 1) continue;
        g.drawImage(Ly.layer, Ly.x, Ly.y);
      }
    }
    // animated signs and screens (drawn after people: they sit up high)
    for (const a of anim) {
      if (a.kind === "screen") {
        for (let x = 0; x < a.w; x++) {
          const yy = a.y + Math.floor(x * a.sl);
          if (!a.lit) { R(a.x + x, yy, 1, a.h, "#1e1a2c"); continue; }
          const hue = (x * 6 + t / 30) % 360;
          g.fillStyle = `hsl(${hue},70%,${45 + 10 * Math.sin(x / 3 + t / 400)}%)`; g.fillRect(a.x + x, yy, 1, a.h);
          if (x > 1 && x < a.w - 2) { const prog = ((t / 6000) % 1) * (a.w - 4); P(a.x + x, yy + a.h - 2, x - 2 < prog ? "#ffffff" : "rgba(255,255,255,.35)"); }
        }
        if (a.lit) { const mx = a.x + Math.floor(a.w / 2) - 1, my = a.y + Math.floor((a.w / 2) * a.sl) + 1; for (let k = 0; k < 5; k++) R(mx, my + k, k < 3 ? k + 1 : 5 - k, 1, "#ffffff"); }
      } else if (a.kind === "rec") { if (Math.floor(t / 600) % 2) P(a.p[0], a.p[1], "#ff8a7a"); else P(a.p[0], a.p[1], "#5a2020"); }
      else if (a.kind === "bulbs") { if (a.on) for (let i = 0; i < a.w; i += 3) { const on = (i / 3 + Math.floor(t / 250)) % 3 === 0; P(a.x + i, a.y - 1, on ? "#fff4c8" : "#8a6a3a"); P(a.x + i, a.y + a.h, on ? "#fff4c8" : "#8a6a3a"); } }
      else if (a.kind === "beacon") R(a.p[0], a.p[1], 3, 2, Math.floor(t / 900) % 2 ? "#ff5a4a" : "#6a2020");
      else if (a.kind === "runway") { const on = Math.floor(t / 160) % 14 === a.i; P(a.p[0], a.p[1], on ? "#fff4c8" : "#8ab0ff"); }
      else if (a.kind === "star") { const k = Math.abs(Math.sin(t / 700)); P(a.p[0], a.p[1], "#fff4c8"); if (k > 0.5) { P(a.p[0] - 1, a.p[1], "#ffe9a0"); P(a.p[0] + 1, a.p[1], "#ffe9a0"); P(a.p[0], a.p[1] - 1, "#ffe9a0"); P(a.p[0], a.p[1] + 1, "#ffe9a0"); } if (k > 0.9) { P(a.p[0] - 2, a.p[1], "rgba(255,233,160,.6)"); P(a.p[0] + 2, a.p[1], "rgba(255,233,160,.6)"); } }
    }
    if (Math.floor(t / 500) % 2 === 0) for (const [x, y] of alarms) { R(x - 3, y - 9, 7, 10, OL); R(x - 2, y - 8, 5, 8, "#ff5a4a"); R(x, y - 7, 1, 4, "#fff"); P(x, y - 2, "#fff"); }
    g.globalCompositeOperation = "screen";
    for (const Lt of lights) {
      const fl = Lt.f ? 0.85 + 0.15 * Math.sin(t / 260 + Lt.f) : 1;
      g.globalAlpha = Lt.a * fl;
      g.drawImage(glowFor(Lt), Math.round(Lt.x - Lt.r), Math.round(Lt.y - Lt.r));
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
  }

  // where the name tags go (canvas pixels), and which ones sit above their building
  return { canvas, frame, anchors: LAYOUT.anchors, W, H, above: LAYOUT.above };
}

// Soft round glow sprites, made once per colour and size.
const GLOW_CACHE = new Map();
function glowSprite(col, r) {
  const k = `${col}/${r}`;
  let s = GLOW_CACHE.get(k);
  if (s) return s;
  s = document.createElement("canvas");
  s.width = s.height = r * 2;
  const x = s.getContext("2d"), gd = x.createRadialGradient(r, r, 0, r, r, r);
  gd.addColorStop(0, `rgba(${col},1)`); gd.addColorStop(0.45, `rgba(${col},.45)`); gd.addColorStop(1, `rgba(${col},0)`);
  x.fillStyle = gd; x.fillRect(0, 0, r * 2, r * 2);
  GLOW_CACHE.set(k, s);
  return s;
}
