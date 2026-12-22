// The village in 3D (Jarne, 16 Dec): a floating low-poly island, HQ in the middle, a building per business. Everything
// it shows comes from villageModel.js; this file only draws. Built for a phone: the whole static world is ONE merged
// mesh with vertex colours (plus three thin see-through ones: shade on the grass, light pools, window glow), every
// moving thing is an InstancedMesh, there is no shadow map (shade is painted on the ground when the world is built), and
// the loop stops while the page or the village is out of sight. About fifteen draw calls a frame.
// three.js comes from ../vendor/three.min.js (a tree-shaken build: no Raycaster, so picking is done by projecting the
// buildings to the screen).

import { placeBubbles } from "./villageModel.js";

const WALLS = ["#f6ecd9", "#efe1ca", "#f8f2e8", "#eadcc6", "#f3e4d3"];
const ROOFS = ["#d1495b", "#e07a3f", "#2e86ab", "#4f9d7c", "#8e5ba8", "#3d6b99", "#c2577a", "#d98f2b"];
const SHIRTS = ["#3a86ff", "#ff7f51", "#2ec4b6", "#9b5de5", "#f15bb5", "#00a878", "#fca311", "#577590"];
const GLOW = { warm: "#ffd27a", blue: "#8ccdf7", amber: "#ffb14d", red: "#ff5a4d" };
const TIER = [0.8, 0.8, 0.92, 1.05];
const HQ_S = 0.82;
const MAX_PEOPLE = 96, MAX_PUFFS = 96, MAX_CARTS = 40, MAX_FLAGS = 32, MAX_RINGS = 48, CLOUDS = 9;

const hash = (s) => { let n = 2166136261; for (let i = 0; i < s.length; i++) n = Math.imul(n ^ s.charCodeAt(i), 16777619); return (n >>> 0) / 4294967296; };
const rng = (seed) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);

/** Whether this browser can draw it. */
export function canWebGL() {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Collects boxes, cones and fans into one geometry with a colour per vertex (alpha too for the glow meshes). */
function mesher(T, alpha = false) {
  const pos = [], col = [];
  const P = new T.Object3D(), C = new T.Object3D(), c = new T.Color(), v = new T.Vector3();
  P.add(C);
  return {
    /** The parent transform for what follows: a building's place, facing and size. */
    at(x = 0, z = 0, ry = 0, s = 1, y = 0) { P.position.set(x, y, z); P.rotation.set(0, ry, 0); P.scale.setScalar(s); },
    add(geo, color, x, y, z, sx = 1, sy = 1, sz = 1, ry = 0, rz = 0, a = 1, rx = 0) {
      C.position.set(x, y, z); C.scale.set(sx, sy, sz); C.rotation.set(rx, ry, rz);
      P.updateMatrixWorld(true);
      c.set(color);
      const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(C.matrixWorld);
        pos.push(v.x, v.y, v.z);
        if (alpha) col.push(c.r, c.g, c.b, a); else col.push(c.r, c.g, c.b);
      }
    },
    /** One triangle in world space: three [x, y, z, colour, alpha?]. */
    tri(...pts) {
      for (const [x, y, z, color, a = 1] of pts) {
        c.set(color);
        pos.push(x, y, z);
        if (alpha) col.push(c.r, c.g, c.b, a); else col.push(c.r, c.g, c.b);
      }
    },
    get size() { return pos.length / 9; },
    build() {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      g.setAttribute("color", new T.Float32BufferAttribute(col, alpha ? 4 : 3));
      g.computeVertexNormals();
      g.computeBoundingSphere();
      return g;
    },
  };
}

export function createVillage(T, host, { onPick = () => {}, onSale = () => {} } = {}) {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.className = "vil-canvas";
  canvas.setAttribute("role", "img");
  host.prepend(canvas);

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(26, 1, 0.5, 120);
  const hemi = new T.HemisphereLight(0xffffff, 0x8a7f66, 1.2);
  const sun = new T.DirectionalLight(0xfff2d6, 2.2);
  scene.add(hemi, sun, sun.target);

  // Unit shapes, reused for everything.
  const BOX = new T.BoxGeometry(1, 1, 1).toNonIndexed();
  const PYR = new T.CylinderGeometry(0, Math.SQRT1_2, 1, 4, 1).toNonIndexed().rotateY(Math.PI / 4); // square base 1×1
  const CYL = new T.CylinderGeometry(0.5, 0.5, 1, 8).toNonIndexed();
  const CONE = new T.CylinderGeometry(0, 0.5, 1, 6).toNonIndexed();

  const matWorld = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0 });
  const matGlow = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false });
  const matPool = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, blending: 2 /* additive */ });
  const world = new T.Mesh(new T.BufferGeometry(), matWorld);
  world.matrixAutoUpdate = false;
  const matShade = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false });
  const shades = new T.Mesh(new T.BufferGeometry(), matShade);
  shades.matrixAutoUpdate = false;
  shades.renderOrder = 0.5;
  scene.add(shades);
  const glow = new T.Mesh(new T.BufferGeometry(), matGlow);
  const pools = new T.Mesh(new T.BufferGeometry(), matPool);
  glow.matrixAutoUpdate = pools.matrixAutoUpdate = false;
  glow.renderOrder = 2; pools.renderOrder = 1;
  scene.add(world, pools, glow);

  // ---- The moving things: one InstancedMesh each ----
  const inst = (geo, mat, n, order = 0) => {
    const m = new T.InstancedMesh(geo, mat, n);
    m.count = 0;
    m.frustumCulled = false;
    m.renderOrder = order;
    scene.add(m);
    return m;
  };
  const lit = (o = {}) => new T.MeshStandardMaterial({ flatShading: true, roughness: 0.9, ...o });
  const bodies = inst(new T.BoxGeometry(0.1, 0.13, 0.075).translate(0, 0.065, 0), lit(), MAX_PEOPLE);
  const heads = inst(new T.BoxGeometry(0.085, 0.085, 0.085).translate(0, 0.18, 0), lit({ color: 0xf2c9a0 }), MAX_PEOPLE);
  const puffMat = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78, depthWrite: false });
  const puffs = inst(new T.BoxGeometry(1, 1, 1), puffMat, MAX_PUFFS, 3);
  const cartGeo = (() => {
    const m = mesher(T);
    m.add(BOX, "#8a5a33", 0, 0.07, 0, 0.2, 0.07, 0.13);
    m.add(BOX, "#6e4526", 0, 0.115, 0.06, 0.2, 0.03, 0.012); m.add(BOX, "#6e4526", 0, 0.115, -0.06, 0.2, 0.03, 0.012);
    for (const [x, z] of [[-0.07, 0.07], [0.07, 0.07], [-0.07, -0.07], [0.07, -0.07]]) m.add(CYL, "#2f2a2a", x, 0.035, z, 0.07, 0.02, 0.07, 0, 0, 1, Math.PI / 2);
    m.add(CYL, "#f6c445", -0.04, 0.135, 0, 0.09, 0.05, 0.09); m.add(CYL, "#ffd966", 0.045, 0.125, 0.01, 0.08, 0.04, 0.08); m.add(CYL, "#f6c445", 0, 0.17, -0.01, 0.07, 0.035, 0.07);
    return m.build();
  })();
  const carts = inst(cartGeo, lit({ vertexColors: true }), MAX_CARTS);
  const flagGeo = (() => {
    const m = mesher(T);
    m.add(BOX, "#4a3b33", 0, 0.3, 0, 0.022, 0.6, 0.022);
    m.tri([0.011, 0.6, 0, "#ffb020"], [0.011, 0.42, 0, "#ff8a00"], [0.3, 0.51, 0, "#ffc94d"]);
    m.tri([0.011, 0.6, 0, "#ffb020"], [0.3, 0.51, 0, "#ffc94d"], [0.011, 0.42, 0, "#ff8a00"]);
    return m.build();
  })();
  const flags = inst(flagGeo, lit({ vertexColors: true, emissive: 0xff9a1f, emissiveIntensity: 0.35 }), MAX_FLAGS);
  const beamMat = new T.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.14, depthWrite: false, blending: 2 });
  const beams = inst(new T.CylinderGeometry(0.02, 0.07, 1, 8, 1, true).translate(0, 0.5, 0), beamMat, MAX_FLAGS, 4);
  const ringMat = new T.MeshBasicMaterial({ transparent: true, opacity: 0.6, depthWrite: false, side: T.DoubleSide });
  const rings = inst(new T.RingGeometry(0.84, 1, 28).rotateX(-Math.PI / 2), ringMat, MAX_RINGS, 1);
  const markGeo = (() => { const m = mesher(T); m.add(BOX, "#ffffff", 0, 0.1, 0, 0.045, 0.13, 0.045); m.add(BOX, "#ffffff", 0, 0, 0, 0.045, 0.045, 0.045); return m.build(); })();
  const marks = inst(markGeo, new T.MeshBasicMaterial({ color: 0xff3b30 }), MAX_PEOPLE);
  const cloudMat = new T.MeshStandardMaterial({ flatShading: true, roughness: 1, transparent: true, opacity: 0.92 });
  const clouds = inst(new T.BoxGeometry(1, 1, 1), cloudMat, CLOUDS * 3);
  const boardGeo = (() => {
    const m = mesher(T);
    m.add(BOX, "#6b5642", -0.11, 0.17, 0, 0.02, 0.34, 0.02, 0, 0.12); m.add(BOX, "#6b5642", 0.11, 0.17, 0, 0.02, 0.34, 0.02, 0, -0.12); m.add(BOX, "#6b5642", 0, 0.15, -0.08, 0.02, 0.3, 0.02, 0, 0, 1, -0.4);
    m.add(BOX, "#fdfbf3", 0, 0.3, 0.012, 0.3, 0.2, 0.02); m.add(BOX, "#6250d6", -0.05, 0.33, 0.026, 0.14, 0.02, 0.005); m.add(BOX, "#f2c14e", 0.02, 0.28, 0.026, 0.2, 0.02, 0.005);
    return m.build();
  })();
  const boards = inst(boardGeo, lit({ vertexColors: true }), 4);


  // ---- State ----
  let model = null, signature = "", portrait = null;
  let kx = 1, kz = 1, RX = 3, RZ = 3;
  let places = {}; // key → { x, z, top, ry, s }
  let actors = [], smokers = [], cartRuns = [], bursts = [], flagAt = [], pulseAt = [];
  let tags = {}, bubbles = {}, moreEl = null; // key → element, threadId → element, the "+N" chip at HQ
  let talkAt = {}, talkOf = new Map(), needRebuild = false; // threadId → { x, z }, agent id → its place in a talk
  let selected = null;
  let az = 0, azTarget = 0, dragging = false, dragX = 0, dragAz = 0, moved = 0, lastTouch = 0;
  let dist = 20, el = 0.7;
  let sky = { light: 1, hour: 12, rise: 7, set: 17 };
  let cur = { light: -1 };
  const focus = new T.Vector3(), focusT = new T.Vector3();
  let zoom = 1, zoomT = 1;
  let W = 0, H = 0, running = false, visible = true, lastT = 0, time = 0, calls = 0;
  const prevRevenue = new Map();
  const dummy = new T.Object3D(), color = new T.Color(), v3 = new T.Vector3();
  const C = (hex) => new T.Color(hex);
  // night tones lean teal (22 Dec, the command-deck look): a cool city night that lets the warm windows glow
  const SKY = { hemiN: C("#3a6299"), hemiD: C("#ffffff"), gndN: C("#0a1628"), gndD: C("#8a7f66"), sunN: C("#86ccff"), sunD: C("#fff0d2"), sunW: C("#ffab6b"), cloudN: C("#2b3f60"), cloudD: C("#ffffff"), puffN: C("#86a0c0"), puffD: C("#ffffff") };

  const S = (x, z) => [x * kx, z * kz];

  // ---- Building the static world ----
  function terrain(m, rnd) {
    const N = 30;
    const wob = (a) => 1 + 0.045 * Math.sin(3 * a + 1) + 0.03 * Math.sin(5 * a + 2.3) + 0.02 * Math.sin(8 * a + 0.4);
    const ring = (f, y, jitter = 0) => Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2, r = wob(a) * f * (1 + (rnd() - 0.5) * jitter); return [Math.cos(a) * RX * r, y + (rnd() - 0.5) * jitter * 1.2, Math.sin(a) * RZ * r]; });
    const top = ring(1, 0), inner = ring(0.62, 0);
    const G0 = "#9bd070", G1 = "#86c25f", G2 = "#6aa84c";
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      m.tri([0, 0, 0, G0], [...inner[j], G1], [...inner[i], G1]);
      m.tri([...inner[i], G1], [...inner[j], G1], [...top[j], G2]);
      m.tri([...inner[i], G1], [...top[j], G2], [...top[i], G2]);
    }
    const layers = [[top, "#7fb85a"], [ring(1.01, -0.14), "#8b6b47"], [ring(0.93, -0.42, 0.06), "#7a5d40"], [ring(0.7, -1.05, 0.16), "#6a6372"], [ring(0.42, -1.75, 0.22), "#565064"], [ring(0.16, -2.5, 0.3), "#474255"]];
    for (let l = 0; l < layers.length - 1; l++) {
      const [a, ca] = layers[l], [b, cb] = layers[l + 1];
      for (let i = 0; i < N; i++) {
        const j = (i + 1) % N;
        m.tri([...a[i], ca], [...a[j], ca], [...b[j], cb]);
        m.tri([...a[i], ca], [...b[j], cb], [...b[i], cb]);
      }
    }
    const last = layers.at(-1)[0];
    for (let i = 0; i < N; i++) m.tri([0, -3.1, 0, "#3b3748"], [...last[i], "#474255"], [...last[(i + 1) % N], "#474255"]);
  }

  /** A flat strip along a polyline (roads). */
  function strip(m, pts, width, y, colour) {
    for (let i = 1; i < pts.length; i++) {
      const [x0, z0] = pts[i - 1], [x1, z1] = pts[i];
      const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
      if (len < 1e-4) continue;
      m.add(BOX, colour, (x0 + x1) / 2, y, (z0 + z1) / 2, len + width * 0.6, 0.02, width, -Math.atan2(dz, dx));
    }
  }

  function windowQuad(m, g, x, y, z, w, hgt, ry, light) {
    m.add(BOX, "#2b3350", x, y, z, ry ? 0.02 : w + 0.03, hgt + 0.03, ry ? w + 0.03 : 0.02);
    m.add(BOX, "#39456b", x + (ry ? Math.sign(x) * 0.006 : 0), y, z + (ry ? 0 : Math.sign(z) * 0.006), ry ? 0.02 : w, hgt, ry ? w : 0.02);
    if (light !== "off") g.add(BOX, GLOW[light], x + (ry ? Math.sign(x) * 0.012 : 0), y, z + (ry ? 0 : Math.sign(z) * 0.012), ry ? 0.02 : w, hgt, ry ? w : 0.02, 0, 0, 0.95);
  }

  /** Soft shade on the grass under something, leaning away from the sun. */
  function shade(sh, x, z, r, tall = 1, strength = 0.34) {
    const N = 12, ox = -0.16 * tall, oz = -0.1 * tall;
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
      const e = (a) => [x + ox + Math.cos(a) * r * (1 + 0.35 * tall), 0.026, z + oz + Math.sin(a) * r * (1 + 0.15 * tall), "#16223a", 0];
      sh.tri([x + ox * 0.5, 0.026, z + oz * 0.5, "#16223a", strength], e(a1), e(a0));
    }
  }

  /** A warm circle of light on the ground (night only): bright in the middle, nothing at the rim. */
  function pool(p, x, z, r, colour, strength = 0.5) {
    const N = 14;
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2, a1 = ((i + 1) / N) * Math.PI * 2;
      p.tri([x, 0.03, z, colour, strength], [x + Math.cos(a1) * r, 0.03, z + Math.sin(a1) * r, colour, 0], [x + Math.cos(a0) * r, 0.03, z + Math.sin(a0) * r, colour, 0]);
    }
  }

  function house(m, g, b, rnd, o = {}) {
    const wall = o.wall ?? WALLS[Math.floor(hash(b.key + "w") * WALLS.length)], roof = o.roof ?? ROOFS[(b.n ?? 0) % ROOFS.length];
    const w = o.w ?? 0.62, d = o.d ?? 0.54, hgt = o.h ?? 0.46;
    m.add(BOX, "#b9b0a2", 0, 0.03, 0, w + 0.08, 0.06, d + 0.08);
    m.add(BOX, wall, 0, 0.06 + hgt / 2, 0, w, hgt, d);
    m.add(PYR, roof, 0, 0.06 + hgt + 0.17, 0, w + 0.12, 0.34, d + 0.12);
    m.add(BOX, "#7a4a2c", 0, 0.17, d / 2 + 0.005, 0.13, 0.22, 0.02);
    windowQuad(m, g, -0.19, 0.31, d / 2, 0.12, 0.13, 0, b.light);
    windowQuad(m, g, 0.19, 0.31, d / 2, 0.12, 0.13, 0, b.light);
    windowQuad(m, g, w / 2, 0.31, 0, 0.16, 0.13, 1, b.light);
    windowQuad(m, g, -w / 2, 0.31, 0, 0.16, 0.13, 1, b.light);
    if (!o.noAwning) m.add(BOX, roof, 0, 0.3, d / 2 + 0.06, 0.24, 0.02, 0.12, 0, 0, 1, 0.35);
    m.add(BOX, "#8d6e63", 0.17, 0.06 + hgt + 0.22, -0.08, 0.08, 0.22, 0.08);
    return { chimney: [0.17, 0.06 + hgt + 0.36, -0.08], top: 0.06 + hgt + 0.36 };
  }

  const BUILD = {
    open: (m, g, b, rnd) => house(m, g, b, rnd),
    quiet: (m, g, b, rnd) => house(m, g, b, rnd),
    problem: (m, g, b, rnd) => {
      const r = house(m, g, b, rnd);
      m.add(BOX, "#e53935", -0.2, r.top - 0.1, 0.1, 0.07, 0.07, 0.07); // the alarm light on the roof
      g.add(BOX, "#ff5a4d", -0.2, r.top - 0.1, 0.1, 0.1, 0.1, 0.1, 0, 0, 0.9);
      return r;
    },
    earning: (m, g, b, rnd) => {
      const r = house(m, g, b, rnd, { h: 0.74, w: 0.66, d: 0.58 });
      windowQuad(m, g, -0.19, 0.62, 0.29, 0.12, 0.12, 0, b.light);
      windowQuad(m, g, 0.19, 0.62, 0.29, 0.12, 0.12, 0, b.light);
      windowQuad(m, g, 0, 0.62, 0.29, 0.1, 0.12, 0, b.light);
      // the side stall and the coin sign: this one earns
      m.add(BOX, "#f6ecd9", 0.47, 0.19, 0.06, 0.28, 0.26, 0.4);
      m.add(BOX, "#f2c14e", 0.47, 0.34, 0.06, 0.34, 0.04, 0.46);
      m.add(BOX, "#4a3b33", -0.48, 0.3, 0.22, 0.03, 0.6, 0.03);
      m.add(CYL, "#f6c445", -0.48, 0.66, 0.22, 0.2, 0.04, 0.2, 0, 0, 1, Math.PI / 2);
      g.add(CYL, "#ffe08a", -0.48, 0.66, 0.245, 0.12, 0.012, 0.12, 0, 0, 0.9, Math.PI / 2);
      return r;
    },
    scaffold: (m, g, b, rnd) => {
      const wall = WALLS[Math.floor(hash(b.key + "w") * WALLS.length)];
      m.add(BOX, "#b9b0a2", 0, 0.03, 0, 0.7, 0.06, 0.62);
      m.add(BOX, wall, 0, 0.2, 0, 0.62, 0.28, 0.54);
      m.add(BOX, wall, -0.2, 0.42, -0.14, 0.22, 0.16, 0.26);
      m.add(BOX, "#c9753d", 0.12, 0.38, 0.05, 0.3, 0.08, 0.2); // a row of bricks waiting
      for (const [x, z] of [[-0.38, 0.34], [0.38, 0.34], [-0.38, -0.34], [0.38, -0.34]]) m.add(BOX, "#c8a15a", x, 0.4, z, 0.03, 0.8, 0.03);
      for (const y of [0.36, 0.68]) { m.add(BOX, "#d9b56d", 0, y, 0.34, 0.8, 0.025, 0.1); m.add(BOX, "#d9b56d", 0.38, y, 0, 0.1, 0.025, 0.7); }
      m.add(BOX, "#2f80c9", -0.38, 0.52, 0, 0.02, 0.3, 0.6); // the blue tarp
      windowQuad(m, g, 0.16, 0.22, 0.27, 0.13, 0.12, 0, b.light);
      // the crane
      m.add(BOX, "#f2b632", 0.5, 0.55, -0.42, 0.045, 1.1, 0.045);
      m.add(BOX, "#f2b632", 0.24, 1.08, -0.42, 0.72, 0.04, 0.04);
      m.add(BOX, "#4a3b33", -0.06, 0.93, -0.42, 0.01, 0.28, 0.01);
      m.add(BOX, "#c9753d", -0.06, 0.76, -0.42, 0.1, 0.07, 0.1);
      return { chimney: null, top: 1.1 };
    },
    plot: (m, g, b, rnd) => {
      m.add(BOX, "#b7a37a", 0, 0.012, 0, 0.66, 0.02, 0.58);
      for (const [x, z] of [[-0.33, 0.29], [0.33, 0.29], [-0.33, -0.29], [0.33, -0.29]]) m.add(BOX, "#8d6e63", x, 0.09, z, 0.03, 0.18, 0.03);
      m.add(BOX, "#e9dfc8", 0, 0.14, 0.29, 0.66, 0.012, 0.012); m.add(BOX, "#e9dfc8", 0, 0.14, -0.29, 0.66, 0.012, 0.012);
      m.add(BOX, "#e9dfc8", 0.33, 0.14, 0, 0.012, 0.012, 0.58); m.add(BOX, "#e9dfc8", -0.33, 0.14, 0, 0.012, 0.012, 0.58);
      m.add(BOX, "#8d6e63", 0, 0.14, 0.05, 0.025, 0.28, 0.025); m.add(BOX, "#f6ecd9", 0, 0.3, 0.06, 0.26, 0.15, 0.02);
      return { chimney: null, top: 0.42 };
    },
    closed: (m, g, b, rnd) => {
      const r = house(m, g, { ...b, light: "off" }, rnd, { wall: "#c3bcb1", roof: "#77747d", noAwning: true });
      // boarded up: planks across the door and the windows, a barrier in front
      for (const x of [-0.19, 0.19]) { m.add(BOX, "#8a6a48", x, 0.31, 0.29, 0.2, 0.025, 0.02, 0, 0.5); m.add(BOX, "#8a6a48", x, 0.31, 0.292, 0.2, 0.025, 0.02, 0, -0.5); }
      m.add(BOX, "#8a6a48", 0, 0.2, 0.29, 0.22, 0.03, 0.02, 0, 0.3); m.add(BOX, "#8a6a48", 0, 0.14, 0.292, 0.22, 0.03, 0.02, 0, -0.25);
      m.add(BOX, "#d9d2c5", 0, 0.12, 0.5, 0.5, 0.05, 0.03); m.add(BOX, "#c0392b", -0.12, 0.12, 0.502, 0.1, 0.05, 0.03); m.add(BOX, "#c0392b", 0.12, 0.12, 0.502, 0.1, 0.05, 0.03);
      for (const x of [-0.25, 0.25]) m.add(BOX, "#6b6259", x, 0.07, 0.5, 0.03, 0.14, 0.03);
      return { ...r, chimney: null };
    },
    ruin: (m, g, b, rnd) => {
      const stone = "#a39d93", dark = "#8b857c";
      m.add(BOX, "#8f8a80", 0, 0.02, 0, 0.72, 0.04, 0.62);
      m.add(BOX, stone, -0.28, 0.24, 0, 0.07, 0.42, 0.54); m.add(BOX, dark, -0.28, 0.5, -0.14, 0.07, 0.14, 0.2);
      m.add(BOX, stone, 0, 0.17, -0.25, 0.56, 0.28, 0.07); m.add(BOX, dark, 0.14, 0.36, -0.25, 0.22, 0.14, 0.07);
      m.add(BOX, stone, 0.28, 0.12, 0.08, 0.07, 0.2, 0.3);
      m.add(BOX, stone, -0.12, 0.11, 0.25, 0.22, 0.18, 0.07);
      for (let i = 0; i < 6; i++) m.add(BOX, i % 2 ? stone : dark, (rnd() - 0.5) * 0.7, 0.05, (rnd() - 0.3) * 0.6, 0.08 + rnd() * 0.08, 0.06 + rnd() * 0.06, 0.08 + rnd() * 0.08, rnd() * 3, rnd() * 0.4);
      for (let i = 0; i < 4; i++) m.add(BOX, "#6f9a55", (rnd() - 0.5) * 0.6, 0.07, (rnd() - 0.5) * 0.5, 0.12, 0.08, 0.12, rnd() * 3); // moss
      m.add(BOX, "#6b5642", 0.4, 0.2, -0.3, 0.035, 0.4, 0.035, 0, 0.12); m.add(BOX, "#6b5642", 0.46, 0.36, -0.3, 0.14, 0.025, 0.025, 0, 0.6); // a dead tree
      return { chimney: null, top: 0.6 };
    },
  };

  function hq(m, g, p, light, rnd) {
    const stone = "#e4deee", trim = "#f2c14e", roof = "#6250d6";
    m.add(CYL, "#cfc8bb", 0, 0.025, 0, 2.5, 0.05, 2.5); // the square
    m.add(CYL, "#ded7c8", 0, 0.03, 0, 1.9, 0.06, 1.9);
    m.add(BOX, "#c9c1d6", 0, 0.1, 0, 1.2, 0.14, 1.2);
    m.add(BOX, stone, 0, 0.47, 0, 1.06, 0.6, 1.06);
    m.add(BOX, trim, 0, 0.79, 0, 1.14, 0.05, 1.14);
    m.add(BOX, stone, 0, 1.2, 0, 0.66, 0.8, 0.66);
    m.add(BOX, trim, 0, 1.62, 0, 0.74, 0.05, 0.74);
    m.add(BOX, stone, 0, 1.82, 0, 0.44, 0.36, 0.44);
    m.add(PYR, roof, 0, 2.3, 0, 0.6, 0.62, 0.6);
    for (const [x, z] of [[-0.45, 0.45], [0.45, 0.45], [-0.45, -0.45], [0.45, -0.45]]) { m.add(BOX, stone, x, 0.94, z, 0.2, 0.3, 0.2); m.add(PYR, roof, x, 1.2, z, 0.26, 0.24, 0.26); }
    m.add(BOX, "#4a3b33", 0, 2.84, 0, 0.025, 0.5, 0.025);
    m.add(BOX, roof, 0.13, 2.98, 0, 0.24, 0.15, 0.015);
    m.add(BOX, "#5a3d2b", 0, 0.34, 0.535, 0.26, 0.36, 0.02); m.add(BOX, trim, 0, 0.54, 0.54, 0.32, 0.04, 0.03);
    for (const s of [0.6, 0.68, 0.76]) m.add(BOX, "#cfc8bb", 0, 0.2 - (s - 0.6) * 0.5, s, 0.5, 0.045, 0.1);
    const L = light === "off" ? "warm" : light;
    for (const x of [-0.33, 0.33]) windowQuad(m, g, x, 0.5, 0.53, 0.14, 0.2, 0, L);
    for (const zz of [-0.25, 0.25]) { windowQuad(m, g, 0.53, 0.5, zz, 0.14, 0.2, 1, L); windowQuad(m, g, -0.53, 0.5, zz, 0.14, 0.2, 1, L); }
    for (const y of [1.02, 1.36]) { windowQuad(m, g, 0, y, 0.33, 0.16, 0.18, 0, L); windowQuad(m, g, 0.33, y, 0, 0.16, 0.18, 1, L); windowQuad(m, g, -0.33, y, 0, 0.16, 0.18, 1, L); }
    windowQuad(m, g, 0, 1.84, 0.22, 0.14, 0.16, 0, L); windowQuad(m, g, 0.22, 1.84, 0, 0.14, 0.16, 1, L); windowQuad(m, g, -0.22, 1.84, 0, 0.14, 0.16, 1, L);
    pool(p, 0, 0, 1.9, GLOW[L], 0.5);
  }

  function tree(m, sh, x, z, s, rnd, dead = false) {
    shade(sh, x, z, 0.15 * s, 0.6, dead ? 0.18 : 0.3);
    m.at(x, z, rnd() * 3, s * 0.8);
    m.add(BOX, "#7a5a3c", 0, 0.09, 0, 0.05, 0.18, 0.05);
    if (dead) return;
    const greens = ["#4e9a4a", "#3f8a45", "#5aa652", "#2f7d4a"];
    const c = greens[Math.floor(rnd() * greens.length)];
    if (rnd() < 0.6) { m.add(CONE, c, 0, 0.3, 0, 0.3, 0.3, 0.3); m.add(CONE, c, 0, 0.46, 0, 0.22, 0.26, 0.22); }
    else m.add(BOX, c, 0, 0.3, 0, 0.26, 0.24, 0.26, rnd());
  }

  function rebuild() {
    const m = mesher(T), g = mesher(T, true), p = mesher(T, true), sh = mesher(T, true);
    const rnd = rng(7);
    RX = model.radius * kx; RZ = model.radius * kz;
    terrain(m, rnd);
    places = { hq: { x: 0, z: 0, top: 3.05 * HQ_S, ry: 0, s: HQ_S } };
    smokers = []; flagAt = []; pulseAt = [];
    const taken = [[0, 0, 1.12]];
    const roads = [];
    let nth = 0;
    for (const b0 of model.buildings) {
      const b = { ...b0, n: nth++ }; // its roof colour: by its place in the data, so neighbours differ
      const [x, z] = S(b.x, b.z), s = TIER[b.tier] ?? 0.8;
      const road = b.road.map(([rx, rz]) => S(rx, rz));
      // stop the road at the door, and at the edge of HQ's square
      roads.push({ b, pts: road });
      taken.push([x, z, 0.62]);
      const ry = Math.atan2(-x, -z);
      m.at(x, z, ry, s); g.at(x, z, ry, s);
      const r = (BUILD[b.look] ?? BUILD.open)(m, g, b, rng(Math.floor(hash(b.key) * 1e9)));
      places[b.key] = { x, z, top: r.top * s, ry, s, door: [x + Math.sin(ry) * 0.5 * s, z + Math.cos(ry) * 0.5 * s] };
      if (b.light !== "off") pool(p, x, z, 0.95, GLOW[b.light], 0.42);
      if (b.look !== "plot") shade(sh, x, z, 0.42 * s, b.look === "ruin" ? 0.5 : 1.1);
      if (b.smoke && r.chimney) {
        const [cx, cy, cz] = r.chimney;
        smokers.push([x + (cx * Math.cos(ry) + cz * Math.sin(ry)) * s, cy * s, z + (-cx * Math.sin(ry) + cz * Math.cos(ry)) * s]);
      } else if (b.smoke) smokers.push([x, r.top * s * 0.8, z]); // dust above a building site
      if (b.flag > 0) flagAt.push([x - 0.36 * s * Math.cos(ry), z + 0.36 * s * Math.sin(ry), r.top * s * 0.5]);
      if (b.pulse) pulseAt.push([x, z, "#ff3b30"]);
    }
    m.at(); g.at();
    for (const { b, pts } of roads) {
      strip(m, pts, b.district === "edge" ? 0.1 : 0.16, 0.012, b.district === "edge" ? "#bfae86" : "#ead9a8");
      for (const [x, z] of pts) taken.push([x, z, 0.2]);
    }
    m.at(0, 0, 0, HQ_S); g.at(0, 0, 0, HQ_S);
    hq(m, g, p, model.hq.light, rnd);
    m.at(); g.at();
    shade(sh, 0, 0, 0.75, 2.2, 0.36);
    if (model.hq.flag > 0) flagAt.push([0.56, 0.56, 0.25]);
    // lamps along the roads into town
    for (const { b, pts } of roads) {
      if (b.district === "edge" || pts.length < 2) continue;
      const [x0, z0] = pts[0], [x1, z1] = pts[1];
      const d = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / d, nz = (x1 - x0) / d;
      const lx = mix(x0, x1, 0.62) + nx * 0.17, lz = mix(z0, z1, 0.62) + nz * 0.17;
      m.add(BOX, "#3d3a44", lx, 0.17, lz, 0.022, 0.34, 0.022);
      m.add(BOX, "#3d3a44", lx, 0.345, lz, 0.06, 0.015, 0.06);
      g.add(BOX, "#ffe2a0", lx, 0.315, lz, 0.045, 0.045, 0.045, 0, 0, 1);
      pool(p, lx, lz, 0.42, "#ffd27a", 0.45);
      taken.push([lx, lz, 0.12]);
    }
    // trees, bushes and rocks on the free grass; more dead wood near the ruins
    let tries = 0, planted = 0;
    const want = Math.round(RX * RZ * 3.2);
    while (planted < want && tries++ < 900) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.93;
      const x = Math.cos(a) * RX * r, z = Math.sin(a) * RZ * r;
      if (taken.some(([tx, tz, tr]) => Math.hypot(x - tx, z - tz) < tr + 0.14)) continue;
      const nearRuin = model.buildings.some((b) => b.look === "ruin" && Math.hypot(places[b.key].x - x, places[b.key].z - z) < 0.9);
      const kind = rnd();
      if (kind < 0.72) tree(m, sh, x, z, 0.8 + rnd() * 0.7, rnd, nearRuin && rnd() < 0.6);
      else if (kind < 0.88) { m.at(x, z, rnd() * 3); m.add(BOX, "#7d7888", 0, 0.04, 0, 0.1 + rnd() * 0.1, 0.08 + rnd() * 0.06, 0.1 + rnd() * 0.08, 0, rnd() * 0.3); }
      else { m.at(x, z, rnd() * 3); const c = ["#ff8fab", "#ffd166", "#f4f1de", "#c77dff"][Math.floor(rnd() * 4)]; for (let i = 0; i < 3; i++) m.add(BOX, c, (rnd() - 0.5) * 0.14, 0.03, (rnd() - 0.5) * 0.14, 0.035, 0.035, 0.035); m.add(BOX, "#4e9a4a", 0, 0.012, 0, 0.16, 0.02, 0.16); }
      taken.push([x, z, 0.1]);
      planted++;
    }
    m.at();
    for (const [mesh, src] of [[world, m], [glow, g], [pools, p], [shades, sh]]) { mesh.geometry.dispose(); mesh.geometry = src.build(); }
    needRebuild = false;
    fit();
  }

  // ---- Who walks where ----
  function cast() {
    const was = new Map(actors.map((a) => [a.id, a]));
    actors = [];
    const addCrew = (list, key) => {
      const pl = places[key];
      if (!pl) return;
      list.slice(0, 8).forEach((a, i) => {
        const b = key === "hq" ? null : model.buildings.find((x) => x.key === key);
        const road = b ? b.road.map(([x, z]) => S(x, z)) : null;
        actors.push({ id: a.id, mood: a.mood, key, i, n: Math.min(8, list.length), seed: hash(a.id), shirt: SHIRTS[Math.floor(hash(a.id + "s") * SHIRTS.length)], pl, road, shut: b ? b.district === "edge" : false });
      });
    };
    addCrew(model.hq.crew, "hq");
    for (const b of model.buildings) addCrew(b.agents, b.key);
    actors = actors.slice(0, MAX_PEOPLE);
    for (const a of actors) { const o = was.get(a.id); if (o && o.key === a.key) { a.cx = o.cx; a.cz = o.cz; } }
    cartRuns = [];
    for (const b of model.buildings) {
      const road = b.road.map(([x, z]) => S(x, z));
      for (let i = 0; i < b.carts; i++) cartRuns.push({ road: measure(road), offset: (i / b.carts + hash(b.key)) % 1, speed: 0.32 });
      // a sale since the last refresh: an extra cart sets off right now
      const before = prevRevenue.get(b.key);
      if (before != null && b.revenueToday > before && b.carts > 0) {
        bursts.push({ road: measure(road), t0: time, speed: 0.55 });
        onSale(b, b.revenueToday - before);
      }
      prevRevenue.set(b.key, b.revenueToday);
    }
    cartRuns = cartRuns.slice(0, MAX_CARTS - 6);
    stage();
  }

  // ---- Overleg: who stands with whom ----
  // Spots on HQ's square (angle from the front, clockwise seen from above): the CEO's decision right at the steps,
  // a pitch to the left, other talks around.
  const HQ_SPOTS = { decision: [Math.PI / 2], pitch: [Math.PI * 0.97], other: [Math.PI * 0.03, Math.PI * 1.3, -Math.PI * 0.3, Math.PI * 0.5] };
  function stage() {
    talkAt = {}; talkOf = new Map();
    const used = { decision: 0, pitch: 0, other: 0 }, perSpot = {};
    let nb = 0;
    for (const t of model.talks ?? []) {
      let cx, cz, face = 0;
      const pl = t.spot !== "hq" && places[t.spot];
      if (pl) {
        const k = (perSpot[t.spot] = (perSpot[t.spot] ?? 0) + 1), side = (k % 2 ? 1 : -1) * 0.36 * Math.ceil(k / 2);
        cx = pl.door[0] + Math.sin(pl.ry) * 0.2 + Math.cos(pl.ry) * side; cz = pl.door[1] + Math.cos(pl.ry) * 0.2 - Math.sin(pl.ry) * side;
      } else {
        const slot = t.kind === "decision" || t.kind === "pitch" ? t.kind : "other";
        const a = HQ_SPOTS[slot][used[slot]++ % HQ_SPOTS[slot].length] + (slot === "other" && t.kind === "decision" ? 0 : 0);
        const r = t.kind === "decision" ? 0.86 : 0.95;
        cx = Math.cos(a) * r; cz = Math.sin(a) * r; face = Math.atan2(-cx, -cz);
      }
      talkAt[t.threadId] = { x: cx, z: cz, n: t.members.length, hq: !pl };
      const others = t.members.filter((id) => id !== t.speaker), n = others.length;
      if (t.kind === "pitch") {
        // the presenter by the board, the team in an arc in front of it
        const bx = cx - Math.sin(face) * -0.0, bz = cz;
        if (nb < 4) put(boards, nb++, bx + Math.sin(face) * 0.2, 0.02, bz + Math.cos(face) * 0.2, face + Math.PI, 1.15);
        talkOf.set(t.speaker, { x: cx + Math.sin(face) * 0.08 + Math.cos(face) * 0.2, z: cz + Math.cos(face) * 0.08 - Math.sin(face) * 0.2, cx: cx - Math.sin(face) * 0.3, cz: cz - Math.cos(face) * 0.3, speaker: true });
        others.forEach((id, i) => {
          const a = face + Math.PI + (i - (n - 1) / 2) * Math.min(0.5, 1.6 / Math.max(1, n));
          talkOf.set(id, { x: cx + Math.sin(a) * 0.34, z: cz + Math.cos(a) * 0.34, cx, cz });
        });
      } else {
        const all = [t.speaker, ...others], r = 0.13 + all.length * 0.022;
        all.forEach((id, i) => { const a = (i / all.length) * Math.PI * 2 + hash(t.threadId) * 6; talkOf.set(id, { x: cx + Math.cos(a) * r, z: cz + Math.sin(a) * r, cx, cz, speaker: i === 0 }); });
      }
    }
    boards.count = nb; boards.instanceMatrix.needsUpdate = true;
  }
  function measure(pts) {
    const len = [0];
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, len, total: len.at(-1) || 1 };
  }
  /** The point at distance d along a measured road: [x, z, heading]. */
  function along(road, d) {
    const { pts, len } = road;
    d = Math.min(Math.max(d, 0), road.total);
    let i = 1;
    while (i < pts.length - 1 && len[i] < d) i++;
    const t = (d - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1]);
    const [x0, z0] = pts[i - 1], [x1, z1] = pts[i];
    return [mix(x0, x1, t), mix(z0, z1, t), Math.atan2(x1 - x0, z1 - z0)];
  }

  // ---- Camera ----
  function fit() {
    if (!W || !H) return;
    // room for the title above and the three numbers below
    const topPad = portrait ? 96 : 84, botPad = portrait ? 132 : 40;
    const usable = Math.max(120, H - topPad - botPad);
    camera.aspect = W / H;
    camera.clearViewOffset();
    camera.fov = 26;
    el = portrait ? 0.8 : 0.68;
    const pts = [];
    // the picture is fitted to the village (HQ and every building, with room for its sign); on a narrow screen the
    // grass at the island's sides may run off the picture
    const rim = portrait ? 0.6 : 1.0;
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; pts.push([Math.cos(a) * RX * rim, 0, Math.sin(a) * RZ * (portrait ? 0.84 : 1)]); }
    pts.push([0, places.hq.top + 0.1, 0], [0, -0.9, RZ * 0.8]);
    for (const k in places) if (k !== "hq") pts.push([places[k].x, places[k].top + 0.2, places[k].z], [places[k].x + (portrait ? 0.45 : 0.7) * Math.sign(places[k].x), 0, places[k].z]);
    const keep = [focus.x, focus.y, focus.z, zoom];
    focus.set(0, 0, 0); zoom = 1;
    const fits = (d) => {
      place(d, 0);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld(true);
      let lo = 1, hi = -1;
      for (const [x, y, z] of pts) {
        v3.set(x, y, z).project(camera);
        if (Math.abs(v3.x) > 0.97) return null;
        lo = Math.min(lo, v3.y); hi = Math.max(hi, v3.y);
      }
      return hi - lo <= (2 * usable) / H ? (hi + lo) / 2 : null;
    };
    let a = 6, b = 90, mid = 0;
    for (let i = 0; i < 22; i++) { const d = (a + b) / 2, c = fits(d); if (c == null) a = d; else { b = d; mid = c; } }
    dist = b;
    focus.set(keep[0], keep[1], keep[2]); zoom = keep[3];
    // shift the picture so the island sits in the room between title and numbers
    const shift = (mid * H) / 2 + (botPad - topPad) / 2;
    camera.setViewOffset(W, H, 0, -shift, W, H);
    camera.updateProjectionMatrix();
  }
  function place(d, yaw) {
    const r = d * zoom;
    camera.position.set(focus.x + Math.sin(yaw) * Math.cos(el) * r, focus.y + Math.sin(el) * r, focus.z + Math.cos(yaw) * Math.cos(el) * r);
    camera.lookAt(focus.x, focus.y, focus.z);
  }

  function resize() {
    const w = host.clientWidth, hgt = host.clientHeight;
    if (!w || !hgt || (w === W && hgt === H)) return;
    W = w; H = hgt;
    const wasPortrait = portrait;
    portrait = W < H * 0.95;
    // a tall screen gets a deep island, a wide screen a wide one: the same village, stretched to fill the picture
    [kx, kz] = portrait ? [0.92, 1.42] : [1.5, 1.0];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(W, H, false);
    if (wasPortrait !== portrait) needRebuild = true; else fit();
  }

  // ---- Light by the hour ----
  function lightTo(L, hour) {
    const w = 4 * L * (1 - L); // the warm band at sunrise and sunset
    hemi.color.copy(SKY.hemiN).lerp(SKY.hemiD, L);
    hemi.groundColor.copy(SKY.gndN).lerp(SKY.gndD, L);
    hemi.intensity = mix(1.2, 1.25, L);
    sun.color.copy(SKY.sunN).lerp(SKY.sunD, L).lerp(SKY.sunW, w * 0.7);
    sun.intensity = mix(0.75, 2.3, L);
    const dayT = Math.min(1, Math.max(0, (hour - sky.rise) / Math.max(1, sky.set - sky.rise)));
    if (L > 0.02) sun.position.set(3.5 + Math.cos(Math.PI * dayT) * 7, 2.5 + Math.sin(Math.PI * dayT) * 4.5, 3.5);
    else sun.position.set(-5, 7, 3);
    sun.target.position.set(0, 0, 0);
    matGlow.opacity = mix(1, 0.42, L);
    matPool.opacity = mix(0.95, 0, Math.min(1, L * 1.6));
    cloudMat.color.copy(SKY.cloudN).lerp(SKY.cloudD, L);
    cloudMat.opacity = mix(0.5, 0.92, L);
    puffMat.color.copy(SKY.puffN).lerp(SKY.puffD, L);
    beamMat.opacity = mix(0.42, 0.14, L);
    matShade.opacity = mix(0.45, 1, L);
  }

  // ---- A frame ----
  const put = (mesh, i, x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rz = 0, rx = 0) => {
    dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.set(sx, sy, sz); dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  };

  function draw(dt) {
    if (!model || !W) return;
    time += dt;
    // the sky eases to the hour
    if (Math.abs(cur.light - sky.light) > 0.002 || cur.hour !== sky.hour) {
      cur.light = cur.light < 0 ? sky.light : mix(cur.light, sky.light, Math.min(1, dt * 1.5));
      if (Math.abs(cur.light - sky.light) <= 0.002) cur.light = sky.light;
      cur.hour = sky.hour;
      lightTo(cur.light, sky.hour);
    }
    // camera: a slow sway, the drag, and a lean towards the selected building
    if (!dragging) azTarget += (0 - azTarget) * Math.min(1, dt * 0.25) * (selected ? 0 : 1) * (time - lastTouch > 6 ? 1 : 0);
    az += (azTarget - az) * Math.min(1, dt * 8);
    const sel = selected && places[selected];
    // the selected building comes forward, and moves clear of its card (below it on a phone, beside it on a wide screen)
    if (sel) focusT.set(sel.x * 0.7 + (portrait ? 0 : dist * 0.05), 0.2, sel.z * 0.7 + (portrait ? dist * 0.12 : 0)); else focusT.set(0, 0, 0);
    zoomT = sel ? (portrait ? 0.92 : 0.86) : 1;
    focus.lerp(focusT, Math.min(1, dt * 4));
    zoom += (zoomT - zoom) * Math.min(1, dt * 4);
    place(dist, az + Math.sin(time * 0.17) * 0.07);

    // people: each has a place to be (at work, on the road, asleep, or with the others in a talk) and walks there
    let n = 0, nm = 0, np = 0;
    for (const a of actors) {
      const { pl } = a, ph = a.seed * 20;
      let x, y = 0.02, z, ry = 0, rz = 0, sc = 1, walking = false;
      const side = (a.i - (a.n - 1) / 2) * 0.17;
      const talk = a.mood !== "asleep" ? talkOf.get(a.id) : null;
      if (talk) { x = talk.x; z = talk.z; ry = Math.atan2(talk.cx - x, talk.cz - z); }
      else if (a.key === "hq") {
        // the company's own agents on the square around HQ
        const base = (a.i / a.n) * Math.PI * 2 + 0.6;
        if (a.mood === "busy") { const ang = base + time * 0.22 * (a.i % 2 ? 1 : -1); x = Math.cos(ang) * 0.84; z = Math.sin(ang) * 0.84; ry = -ang + (a.i % 2 ? 0 : Math.PI); walking = true; }
        else { x = Math.cos(base) * 0.72; z = Math.sin(base) * 0.72; ry = Math.atan2(x, z); }
      } else if (a.mood === "busy" && a.road) {
        // to and fro between the door and a stretch of the road
        a.walk ??= measure([pl.door, ...a.road.slice(1)]);
        const span = Math.min(a.walk.total, 0.9 + a.seed * 0.5), cyc = (time * 0.22 + ph) % 2, t = cyc < 1 ? cyc : 2 - cyc;
        const [wx, wz, hd] = along(a.walk, 0.08 + ease(t) * span);
        x = wx + Math.cos(hd) * side * 0.5; z = wz - Math.sin(hd) * side * 0.5; ry = cyc < 1 ? hd : hd + Math.PI;
        walking = true;
      } else {
        const fx = Math.sin(pl.ry), fz = Math.cos(pl.ry), sx = Math.cos(pl.ry), sz = -Math.sin(pl.ry);
        const beside = a.shut || a.mood === "asleep";
        const out = beside ? 0.16 : 0.52, off = beside ? 0.5 * pl.s + side * 0.6 : side;
        x = pl.x + fx * out * pl.s + sx * off; z = pl.z + fz * out * pl.s + sz * off; ry = pl.ry;
      }
      // walk there instead of jumping: this is what makes agents visibly go to each other
      if (a.cx == null || dt === 0) { a.cx = x; a.cz = z; }
      const dx = x - a.cx, dz = z - a.cz, gap = Math.hypot(dx, dz);
      if (gap > 0.03) {
        const step = Math.min(gap, dt * 0.75);
        a.cx += (dx / gap) * step; a.cz += (dz / gap) * step;
        if (gap > 0.06) { ry = Math.atan2(dx, dz); walking = true; }
      } else { a.cx = x; a.cz = z; }
      const there = gap <= 0.06;
      x = a.cx; z = a.cz;
      if (walking) y += Math.abs(Math.sin(time * 8 + ph)) * 0.028;
      if (talk && there) {
        if (talk.speaker) {
          y += Math.abs(Math.sin(time * 5 + ph)) * 0.03;
          // three dots above who speaks
          for (let k = 0; k < 3 && np < MAX_PUFFS; k++) put(puffs, np++, x + (k - 1) * 0.055, 0.36 + Math.max(0, Math.sin(time * 5 - k * 0.9)) * 0.035, z, az, 0.032);
        } else sc = 1 + Math.sin(time * 2.2 + ph) * 0.035;
      } else if (a.mood === "asleep") { rz = Math.PI / 2; y = 0.07; ry += Math.PI / 2; }
      else if (a.mood === "alert" && there) { y += Math.abs(Math.sin(time * 6 + ph)) * 0.08; put(marks, nm++, x, y + 0.3 + Math.sin(time * 6 + ph) * 0.015, z, time * 2, 1.1); }
      else if (a.mood === "idle" && there && !talk) { sc = 1 + Math.sin(time * 1.6 + ph) * 0.02; ry += Math.sin(time * 0.4 + ph) * 0.5; }
      put(bodies, n, x, y, z, ry, 1, sc, 1, rz);
      put(heads, n, x, y, z, ry, 1, sc, 1, rz);
      bodies.setColorAt(n, color.set(a.mood === "alert" ? "#e53935" : a.mood === "asleep" ? "#8d93a6" : a.shirt));
      n++;
    }
    bodies.count = heads.count = n; marks.count = nm;
    bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = marks.instanceMatrix.needsUpdate = true;
    if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;

    // smoke from where work is done, and the z's of sleepers
    for (let s = 0; s < smokers.length && np < MAX_PUFFS - 4; s++) {
      const [sx, sy, sz] = smokers[s];
      for (let k = 0; k < 4; k++) {
        const t = (time * 0.3 + k / 4 + s * 0.37) % 1;
        put(puffs, np++, sx + Math.sin(t * 5 + s) * 0.06 + t * 0.16, sy + t * 0.75, sz + Math.cos(t * 4 + s) * 0.04, t * 3, (0.07 + t * 0.14) * Math.sin(Math.min(1, t * 6) * Math.PI / 2) * (1 - t * t), undefined, undefined, t * 2);
      }
    }
    puffs.count = np; puffs.instanceMatrix.needsUpdate = true;

    // carts with money on the road to HQ
    let nc = 0;
    const cart = (road, t) => {
      const [x, z, hd] = along(road, 0.45 + t * (road.total - 0.5));
      const s = Math.min(1, t * 8, (1 - t) * 8);
      put(carts, nc++, x, 0.02 + Math.abs(Math.sin(t * road.total * 9)) * 0.012, z, hd + Math.PI / 2, Math.max(0.001, s));
    };
    for (const c of cartRuns) cart(c.road, (time * c.speed / c.road.total + c.offset) % 1);
    bursts = bursts.filter((b) => (time - b.t0) * b.speed / b.road.total < 1);
    for (const b of bursts.slice(0, 6)) cart(b.road, (time - b.t0) * b.speed / b.road.total);
    carts.count = nc; carts.instanceMatrix.needsUpdate = true;

    // flags and beams over what needs Jarne
    let nf = 0;
    for (const [x, z, y] of flagAt.slice(0, MAX_FLAGS)) {
      put(flags, nf, x, y + 0.02, z, az + Math.sin(time * 2.4 + nf) * 0.35, 1.25);
      put(beams, nf, x, 0.1, z, 0, 1, 2.6 + Math.sin(time * 2 + nf) * 0.35, 1);
      nf++;
    }
    flags.count = beams.count = nf; flags.instanceMatrix.needsUpdate = beams.instanceMatrix.needsUpdate = true;

    // rings: red where something failed, white around the selected building
    let nr = 0;
    for (const [x, z, c] of pulseAt) for (let k = 0; k < 2 && nr < MAX_RINGS - 1; k++) {
      const t = (time * 0.55 + k * 0.5) % 1;
      put(rings, nr, x, 0.045, z, 0, 0.3 + t * 0.55, 1, 0.3 + t * 0.55);
      rings.setColorAt(nr++, color.set(c).multiplyScalar(1 - t * 0.35));
    }
    if (sel) { const r = (selected === "hq" ? 1.1 : 0.62 * sel.s) + Math.sin(time * 3) * 0.02; put(rings, nr, sel.x, 0.05, sel.z, time * 0.4, r, 1, r); rings.setColorAt(nr++, color.set("#ffffff")); }
    rings.count = nr; rings.instanceMatrix.needsUpdate = true;
    if (rings.instanceColor) rings.instanceColor.needsUpdate = true;

    // clouds drifting past, below and behind the island
    let ncl = 0;
    for (let i = 0; i < CLOUDS; i++) {
      const h1 = hash("c" + i), h2 = hash("d" + i), span = RX * 2 + 16;
      const x = ((h1 * span + time * (0.04 + h2 * 0.05)) % span) - span / 2;
      const z = -RZ - 2.5 - h2 * 6, y = -1.2 + h1 * 3.4;
      const s = 0.8 + h2 * 0.8;
      put(clouds, ncl++, x, y, z, 0, 1.7 * s, 0.26 * s, 0.9 * s);
      put(clouds, ncl++, x + 0.35 * s, y + 0.2 * s, z, 0, 0.9 * s, 0.24 * s, 0.7 * s);
      put(clouds, ncl++, x - 0.45 * s, y + 0.13 * s, z, 0, 0.7 * s, 0.2 * s, 0.6 * s);
    }
    clouds.count = ncl; clouds.instanceMatrix.needsUpdate = true;

    renderer.render(scene, camera);
    calls = renderer.info.render.calls;
    layoutTags();
  }

  // ---- Name tags: DOM buttons that follow their building ----
  let tagTick = 0;
  const headRoom = 88;
  function layoutTags() {
    const shown = [];
    const declutter = tagTick++ % 6 === 0;
    const list = Object.keys(tags).map((k) => {
      const pl = places[k], el2 = tags[k];
      if (!pl) { el2.hidden = true; return null; }
      v3.set(pl.x, pl.top + 0.12, pl.z).project(camera);
      const x = (v3.x * 0.5 + 0.5) * W, y = (-v3.y * 0.5 + 0.5) * H;
      // not across the title: a sign that would sit in the top strip waits until its building is in view again
      el2.hidden = y < headRoom && x < Math.min(W * 0.8, 340) && k !== selected;
      el2.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,-100%)`;
      el2.style.zIndex = String(1000 + Math.round(v3.z * -1000) + (k === selected ? 500 : 0));
      return { k, el: el2, x, y, w: el2._w ?? (el2._w = el2.offsetWidth), pr: Number(el2.dataset.pr ?? 0) + (k === selected ? 100 : 0) };
    }).filter((t) => t && !t.el.hidden);
    // Bubbles (16 Dec polish): HQ's fan out beside the tower instead of covering it, never on top of each other; on a
    // phone at most 2 at HQ and a chip "+N" for the rest (villageModel.placeBubbles).
    const bl = [];
    for (const id in bubbles) {
      const at = talkAt[id], el2 = bubbles[id];
      if (!at) { el2.hidden = true; continue; }
      v3.set(at.x, 0.52, at.z).project(camera);
      const x = (v3.x * 0.5 + 0.5) * W, y = (-v3.y * 0.5 + 0.5) * H;
      el2.hidden = false;
      bl.push({ id, el: el2, x, y, hq: Boolean(at.hq), w: el2._w ?? (el2._w = el2.offsetWidth), h: el2._h ?? (el2._h = el2.offsetHeight) });
    }
    let tower = null;
    if (places.hq && bl.some((b) => b.hq)) {
      v3.set(0, 0, 0).project(camera);
      const bx = (v3.x * 0.5 + 0.5) * W, by = (-v3.y * 0.5 + 0.5) * H;
      v3.set(0, places.hq.top + 0.12, 0).project(camera);
      const ty = (-v3.y * 0.5 + 0.5) * H;
      const half = Math.max(30, (by - ty) * 0.3), tagH = tags.hq?.offsetHeight ?? 22, tagW = tags.hq?.offsetWidth ?? 80;
      tower = { x0: bx - Math.max(half, tagW / 2), y0: ty - tagH - 4, x1: bx + Math.max(half, tagW / 2), y1: by };
    }
    const phone = W < 640;
    // what needs Jarne (a flag or a problem) keeps its name tag visible
    const avoid = list.filter((t) => t.k !== "hq" && Number(t.el.dataset.pr ?? 0) >= 25).map((t) => [t.x - t.w / 2, t.y - 24, t.x + t.w / 2, t.y]);
    const lay = placeBubbles(bl, { W, H, top: headRoom + 24, tower, phone, avoid });
    lay.placed.forEach((p, i) => {
      const b = bl[i];
      b.el.hidden = p.hidden;
      if (p.hidden) return;
      b.el.style.transform = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0) translate(-50%,-100%)`;
      b.el.style.zIndex = "3000";
      // the tail points at the talk when the bubble was moved aside
      b.el.classList.toggle("is-aside", Math.abs(p.x - b.x) > b.w / 2);
    });
    if (moreEl) {
      moreEl.hidden = !lay.more;
      if (lay.more) {
        moreEl.querySelector("b").textContent = `+${lay.more.count}`;
        moreEl.querySelector("span").textContent = lay.more.count === 1 ? "gesprek" : "gesprekken";
        moreEl.setAttribute("aria-label", `Nog ${lay.more.count} gesprek${lay.more.count === 1 ? "" : "ken"} bij het hoofdkwartier`);
        moreEl.style.transform = `translate3d(${lay.more.x.toFixed(1)}px,${lay.more.y.toFixed(1)}px,0) translate(-50%,-50%)`;
      }
    }
    // on a narrow screen one bubble at a time is written out, the others show their kind only; they take turns
    const nb2 = lay.placed.filter((p) => !p.hidden).length;
    let bi = 0;
    for (const b of bl) { if (b.el.hidden) continue; const el2 = b.el, small = phone && nb2 > 1 && bi++ !== Math.floor(time / 4.5) % nb2; if (el2.classList.contains("is-small") !== small) { el2.classList.toggle("is-small", small); el2._w = el2._h = null; } }
    if (!declutter) return;
    list.sort((p, q) => q.pr - p.pr);
    for (const t of list) {
      const box = [t.x - t.w / 2, t.y - 24, t.x + t.w / 2, t.y];
      const hit = shown.some((o) => box[0] < o[2] + 2 && o[0] < box[2] + 2 && box[1] < o[3] + 2 && o[1] < box[3] + 2);
      t.el.classList.toggle("is-small", hit);
      if (!hit) shown.push(box);
    }
  }

  // ---- Loop: only while in sight ----
  function loop(t) {
    const dt = Math.min(0.1, (t - lastT) / 1000 || 0);
    lastT = t;
    draw(dt);
  }
  function setRunning(on) {
    if (on === running) return;
    running = on;
    lastT = performance.now();
    renderer.setAnimationLoop(on ? loop : null);
  }
  const sight = () => setRunning(visible && !document.hidden && canvas.isConnected && host.offsetParent !== null);
  const io = "IntersectionObserver" in window ? new IntersectionObserver((e) => { visible = e.at(-1).isIntersecting; sight(); }, { threshold: 0.02 }) : null;
  io?.observe(host);
  const ro = "ResizeObserver" in window ? new ResizeObserver(() => { resize(); if (needRebuild && model) { rebuild(); cast(); } sight(); if (!running) draw(0); }) : null;
  ro?.observe(host);
  const onVis = () => sight();
  document.addEventListener("visibilitychange", onVis);
  window.addEventListener("section", onVis);

  // ---- Touch: drag sideways to turn, tap to open a building ----
  canvas.addEventListener("pointerdown", (e) => { dragging = true; moved = 0; dragX = e.clientX; dragAz = azTarget; });
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    moved = Math.max(moved, Math.abs(e.clientX - dragX));
    if (moved > 6) { azTarget = dragAz - ((e.clientX - dragX) / Math.max(200, W)) * 2.4; lastTouch = time; }
  });
  const up = (e) => {
    if (!dragging) return;
    dragging = false;
    if (moved > 6 || e.type === "pointercancel" || e.target !== canvas) return;
    const r = canvas.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    let best = null, bd = 54;
    for (const k in places) {
      const pl = places[k];
      v3.set(pl.x, pl.top * 0.45, pl.z).project(camera);
      const d = Math.hypot((v3.x * 0.5 + 0.5) * W - px, (-v3.y * 0.5 + 0.5) * H - py) / (k === "hq" ? 1.6 : 1);
      if (d < bd) { bd = d; best = k; }
    }
    onPick(best);
  };
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); setRunning(false); });
  canvas.addEventListener("webglcontextrestored", () => sight());

  return {
    canvas,
    /** New data: rebuild the static world only when what it shows changed. */
    update(next, tagEls, bubbleEls, more) {
      model = next;
      moreEl = more ?? moreEl;
      sky = next.sky;
      tags = tagEls ?? tags;
      bubbles = bubbleEls ?? bubbles;
      resize();
      if (!W) return;
      if (next.signature !== signature || needRebuild) { signature = next.signature; rebuild(); }
      cast();
      sight();
      if (!running) draw(0);
    },
    select(key) { selected = key; lastTouch = time; if (!running) draw(0); },
    stats: () => ({ calls, triangles: renderer.info.render.triangles, running }),
    dispose() {
      setRunning(false);
      io?.disconnect(); ro?.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("section", onVis);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
      renderer.dispose();
      canvas.remove();
    },
  };
}
