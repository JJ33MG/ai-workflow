// Level generator for Dewlines. Builds each level from a known watered layout (so it is solvable by construction),
// scrambles the turnable tiles, then runs the solver to find the fewest taps (the 3-star par) and to prove it solvable.
// Usage: node tools/gen.cjs   -> rewrites the LEVELS block in index.html (deterministic: fixed seeds).
const fs = require("fs"), path = require("path");
const { DX, DY, BIT, rotm, BASE, turns, taps, parseLevel, flow, solve, levelCost } = require("./load.cjs");

function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pop = (m) => (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1) + ((m >> 3) & 1);

// Lay a pipe run from cell `from` leaving in direction d. `len` = cells entered, the last one is the end (flower or cap).
function tryPath(net, n, from, d, len, cross, rnd) {
  const add = new Map(), get = (i) => (add.has(i) ? add.get(i) : net[i]);
  const inside = (x, y) => x >= 0 && y >= 0 && x < n && y < n;
  const crossable = (c, dir) => c && c.m && !c.b && !c.S && !c.end && c.m === (dir % 2 === 0 ? 10 : 5);
  let cur = from, steps = 0;
  for (let guard = 0; guard < 200; guard++) {
    const x = (cur % n) + DX[d], y = ((cur / n) | 0) + DY[d];
    if (!inside(x, y)) return null;
    const j = y * n + x, c = get(j), back = (d + 2) & 3;
    if (c == null) {
      steps++;
      if (steps >= len) { add.set(j, { end: true, m: BIT[back] }); return { add, end: j }; }
      const opts = [];
      for (let k = 0; k < 4; k++) {
        if (k === back) continue;
        const ax = x + DX[k], ay = y + DY[k];
        if (!inside(ax, ay)) continue;
        const a = get(ay * n + ax);
        if (a == null) opts.push([k, k === d ? 1.4 : 1]);
        else if (cross && crossable(a, k)) opts.push([k, 6]);
      }
      if (!opts.length) return null;
      let tot = opts.reduce((s, o) => s + o[1], 0), r = rnd() * tot, nd = opts[0][0];
      for (const [k, w] of opts) { if ((r -= w) <= 0) { nd = k; break; } }
      add.set(j, { m: BIT[back] | BIT[nd] }); cur = j; d = nd;
    } else if (cross && crossable(c, d)) { add.set(j, { ...c, b: true }); cur = j; }
    else return null;
  }
  return null;
}
const commit = (net, res) => { for (const [i, c] of res.add) net[i] = c; };

function build(spec, rnd) {
  const n = spec.n, N = n * n, net = Array(N).fill(null);
  // spring: on the border most of the time, opening inwards
  for (let attempt = 0; attempt < 400; attempt++) {
    net.fill(null);
    const sx = Math.floor(rnd() * n), sy = Math.floor(rnd() * n), s = sy * n + sx;
    const dirs = [0, 1, 2, 3].filter((k) => { const x = sx + DX[k], y = sy + DY[k]; return x >= 0 && y >= 0 && x < n && y < n; });
    const d0 = dirs[Math.floor(rnd() * dirs.length)];
    net[s] = { S: true, m: BIT[d0] };
    const [lo, hi] = spec.len, len = lo + Math.floor(rnd() * (hi - lo + 1));
    const main = tryPath(net, n, s, d0, len, spec.bridges > 0, rnd);
    if (!main) continue;
    commit(net, main); net[main.end].F = true;
    let ok = true;
    const branch = (blen, kind) => {
      for (let t = 0; t < 60; t++) {
        const cand = net.map((c, i) => (c && !c.S && !c.end && !c.b && pop(c.m) === 2 ? i : -1)).filter((i) => i >= 0);
        if (!cand.length) return false;
        const i = cand[Math.floor(rnd() * cand.length)], free = [0, 1, 2, 3].filter((k) => !(net[i].m & BIT[k]));
        const k = free[Math.floor(rnd() * free.length)];
        const res = tryPath(net, n, i, k, blen, spec.bridges > 0, rnd);
        if (!res) continue;
        commit(net, res); net[i] = { ...net[i], m: net[i].m | BIT[k] };
        if (kind === "F") net[res.end].F = true; else net[res.end].cap = true;
        return true;
      }
      return false;
    };
    for (let f = 1; f < spec.flowers && ok; f++) ok = branch(spec.len2[0] + Math.floor(rnd() * (spec.len2[1] - spec.len2[0] + 1)), "F");
    for (let k = 0; k < (spec.spurs || 0) && ok; k++) ok = branch(1 + Math.floor(rnd() * 2), "E");
    if (!ok) continue;
    const bridges = net.filter((c) => c && c.b).length;
    if (bridges < (spec.bridges || 0) || bridges > (spec.bridges || 0) + 1) continue;
    return net;
  }
  return null;
}

function toLevel(spec, net, rnd) {
  const n = spec.n, cells = [], sol = [];
  const TYPES = ["L", "L", "L", "L", "I", "I", "I", "T", "T", "E"];
  for (const c of net) {
    if (!c) {
      if (rnd() < spec.decoy) { cells.push({ t: TYPES[Math.floor(rnd() * TYPES.length)], fx: false, net: false }); sol.push(Math.floor(rnd() * 4)); }
      else { cells.push({ t: ".", fx: false }); sol.push(0); }
      continue;
    }
    if (c.S || c.end) { const d = BIT.indexOf(c.m); cells.push({ t: c.S ? "S" : c.F ? "F" : "E", fx: false, net: true }); sol.push(d); continue; }
    if (c.b) { cells.push({ t: "B", fx: false, net: true }); sol.push(0); continue; }
    const p = pop(c.m), t = p === 1 ? "E" : p === 2 ? (c.m === 5 || c.m === 10 ? "I" : "L") : p === 3 ? "T" : "X";
    let r = 0; while (rotm(BASE[t][0], r) !== c.m) r++;
    cells.push({ t, fx: false, net: true }); sol.push(r);
  }
  // stone (fixed) tiles: on the watered route, never the spring or a flower
  const fixable = cells.map((c, i) => (c.net && turns(c) ? i : -1)).filter((i) => i >= 0);
  for (let k = 0; k < (spec.fixed || 0) && fixable.length; k++) cells[fixable.splice(Math.floor(rnd() * fixable.length), 1)[0]].fx = true;
  const rot = sol.map((r, i) => {
    const c = cells[i]; if (!turns(c)) return r;
    if (c.net && rnd() < (spec.wrong ?? 0.9)) { let q; do q = Math.floor(rnd() * 4); while (taps(c, r, q) === 0); return q; }
    return Math.floor(rnd() * 4);
  });
  return { n, cells, rot, ns: !!spec.ns, genSol: sol };
}
const tok = (c, r) => (c.t === "." ? "." : c.t + r + (c.fx ? "*" : ""));
const encode = (L, R) => Array.from({ length: L.n }, (_, y) => Array.from({ length: L.n }, (_, x) => tok(L.cells[y * L.n + x], R[y * L.n + x])).join(" ")).join("/");

// k = 0..7 inside a garden; ramp(a, b) goes from a at the garden's first level to b at its last.
const G = (f) => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => f(k, (a, b) => Math.round(a + ((b - a) * k) / 7)));
// minPar/maxPar: the proven fewest-taps count must land in this window, so each garden ends clearly harder.
// spurs: dead-end side branches off the watered route; wrong: share of route tiles that start turned the wrong way.
const GARDENS = [
  { name: "Sprout Patch", specs: [
    null, // level 1 is hand-made (tutorial)
    { n: 3, len: [4, 5], decoy: 0 }, { n: 4, len: [6, 7], decoy: 0.3, minPar: 7 }, { n: 4, len: [7, 8], decoy: 0.5, minPar: 9 },
    { n: 4, len: [8, 10], decoy: 0.8, minPar: 11 }, { n: 5, len: [9, 11], decoy: 0.8, minPar: 12 }, { n: 5, len: [10, 12], decoy: 1, minPar: 14, spurs: 1 },
    { n: 5, len: [12, 14], decoy: 1, minPar: 17, maxPar: 20, spurs: 1, wrong: 0.95 } ] },
  { name: "Clover Meadow", specs: G((k, r) => ({ n: k < 4 ? 5 : 6, len: [r(9, 20), r(11, 23)], decoy: 1, spurs: k < 2 ? 0 : 1 + (k >> 2), wrong: k < 4 ? 0.9 : 0.95, minPar: r(10, 32), maxPar: k ? 99 : 16 })) },
  { name: "Stone Path", specs: G((k, r) => ({ n: k < 2 ? 5 : k < 6 ? 6 : 7, len: [r(10, 24), r(12, 27)], decoy: 1, fixed: r(3, 7), spurs: k < 2 ? 0 : 1 + (k >> 2), wrong: 0.95, minPar: r(11, 38), maxPar: k ? 99 : 18 })) },
  { name: "Twin Blooms", specs: G((k, r) => ({ n: k < 1 ? 5 : k < 5 ? 6 : 7, flowers: 2, len: [r(7, 18), r(9, 21)], len2: [r(3, 8), r(5, 11)], decoy: 1, fixed: k > 3 ? 2 + (k > 5) : 0, spurs: k > 2 ? 1 : 0, wrong: 0.95, minPar: r(12, 44), maxPar: k ? 99 : 18 })) },
  { name: "Little Bridges", specs: G((k, r) => ({ n: k < 4 ? 6 : 7, flowers: k < 4 ? 1 : 2, bridges: k < 3 ? 1 : 2, len: [r(12, 22), r(15, 25)], len2: [4, r(6, 9)], decoy: 1, fixed: k > 4 ? 2 : 0, spurs: k > 3 ? 1 : 0, wrong: 0.95, minPar: r(12, 50), maxPar: k ? 99 : 16 })) },
  { name: "Not a Drop", specs: G((k, r) => ({ n: k < 2 ? 6 : 7, ns: true, flowers: k < 2 ? 1 : 2, spurs: 1 + (k % 3), bridges: k > 4 ? 1 : 0, len: [r(10, 20), r(13, 23)], len2: [4, r(7, 10)], decoy: 1, fixed: 2 + (k >> 2), wrong: 0.95, minPar: r(12, 55), maxPar: k ? 99 : 20 })) },
  { name: "Midnight Pond", specs: G((k, r) => ({ n: k < 1 ? 6 : k < 5 ? 7 : 8, ns: k % 2 === 1, flowers: k < 1 ? 1 : 2, bridges: k < 1 ? 1 : 1 + (k > 3), spurs: 1 + (k % 2), len: [r(12, 26), r(15, 30)], len2: [4, r(7, 12)], decoy: k === 6 ? 0.7 : 1, fixed: r(2, 5), wrong: k > 4 ? 1 : 0.95, minPar: k ? r(22, 62) : 18, maxPar: k ? 99 : 24 })) },
];
const LEVEL1 = { g: "S1 L1 ./. I1 ./. L3 F3", s: "121000003".replace(/./g, (c) => c), ns: false };

function main() {
  const out = [];
  // level 1: tutorial, checked like the others
  {
    const L = parseLevel({ g: LEVEL1.g }), r = solve(L, L.rot);
    if (!r || !r.exact) throw new Error("level 1 unsolved");
    out.push({ g: LEVEL1.g, s: r.R.join(""), p: r.cost });
  }
  const ONLY = process.env.ONLY ? +process.env.ONLY : -1;
  GARDENS.forEach((gd, gi) => {
    if (ONLY >= 0 && gi !== ONLY) return;
    const lv = [];
    gd.specs.forEach((spec, si) => {
      if (!spec) return;
      const T0 = Date.now();
      spec = { flowers: 1, bridges: 0, len2: [3, 5], ...spec };
      for (let seed = 1; seed < 20000; seed++) {
        const rnd = mulberry(gi * 100000 + si * 1000 + seed * 7919);
        const net = build(spec, rnd); if (!net) continue;
        const L = toLevel(spec, net, rnd);
        if (flow(L, L.rot).win) continue;
        const genCost = levelCost(L, L.rot, L.genSol);
        if (!flow(L, L.genSol).win) throw new Error("generator made an unwatered layout");
        const r = solve(L, L.rot, genCost, 3e6);
        if (!r || !r.R || !r.exact) continue;           // keep only levels whose fewest-taps count is proven
        if (r.cost < Math.max(spec.n * 1.3, spec.minPar || 0) || r.cost > (spec.maxPar || 999)) continue; // outside its difficulty window
        lv.push({ g: encode(L, L.rot), s: r.R.join(""), p: r.cost, ns: spec.ns || undefined, n: spec.n, nodes: r.nodes });
        break;
      }
      console.error(`  g${gi} spec ${si}: ${lv.length && lv[lv.length - 1].p} after ${Date.now() - T0} ms`);
      if (lv.length !== si + (gi === 0 ? 0 : 1)) throw new Error(`no level for garden ${gi} spec ${si}`);
    });
    // smooth curve inside a garden: by size, then by taps needed
    lv.sort((a, b) => a.n - b.n || a.p - b.p);
    for (const l of lv) { delete l.n; console.error(`L${out.length + 1} ${gd.name} n=${parseLevel(l).n} par=${l.p} nodes=${l.nodes}${l.ns ? " no-spill" : ""}`); delete l.nodes; out.push(l); }
  });
  const block = "const GARDENS = " + JSON.stringify(GARDENS.map((g) => g.name)) + ";\nconst LEVELS = [\n" + out.map((l) => "  " + JSON.stringify(l)).join(",\n") + "\n];\n";
  const file = path.join(__dirname, "..", "index.html");
  if (ONLY >= 0) return;
  if (fs.existsSync(file)) {
    const src = fs.readFileSync(file, "utf8");
    const a = src.indexOf("// LEVELS-BEGIN\n"), b = src.indexOf("// LEVELS-END");
    if (a < 0 || b < 0) throw new Error("LEVELS markers missing");
    fs.writeFileSync(file, src.slice(0, a + 16) + block + src.slice(b));
    console.error(`wrote ${out.length} levels into index.html`);
  } else process.stdout.write(block);
}
main();
