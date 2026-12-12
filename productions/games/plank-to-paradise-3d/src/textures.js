// All textures are 16x16 pixel art drawn in code from one palette (no outside images).
import * as THREE from "three";

export const PAL = {
  wood: ["#e3b77c", "#cf9b5c", "#b9834a", "#9a6838", "#7a4f29", "#5a3a1f"],
  rope: ["#ead29a", "#d1b375", "#a98a50", "#7d6437"],
  metal: ["#d8dde0", "#a9b2b7", "#7d878d", "#555e64", "#3b4247"],
  leaf: ["#9bdc5c", "#6fc046", "#4f9e35", "#367a2a", "#25591f"],
  sand: ["#fbe9b7", "#f3d99a", "#e6c682", "#d3ae6a"],
  grass: ["#8fd65a", "#6dbd45", "#529d36"],
  log: ["#a27a4c", "#8a643b", "#6e4d2c", "#523820"],
  skin: ["#f2c39b", "#e2a982", "#c98d68"],
  sleeve: ["#4f9fc9", "#3a84ad", "#2b6a8f"],
  stone: ["#b8b6ad", "#9a988f", "#7b7a73"],
  dirt: ["#b98a5c", "#a0744b", "#865d3b", "#6b482d"],
  drift: ["#c9b9a0", "#ad9c84", "#8f7f69", "#6f6150", "#524739"], // sun-bleached wreck wood
  palm: ["#a6e05e", "#7ccb45", "#5aac36", "#3f8a2b", "#2c6a22"],
  bush: ["#79b944", "#5c9c35", "#46802b", "#336322"],
  coconut: ["#8a5a32", "#6f4526", "#56341c"],
  cloth: ["#f4ecd6", "#e4d8b8", "#cbbd98"],
  shark: ["#8597a6", "#66798a", "#4f6172", "#3a4a59"],
  fish: ["#f2f7f6", "#b9d6dc", "#6fa6bd", "#4a86a3"],
  cooked: ["#f0c27a", "#c98a45", "#93592b", "#5e351a"],
};

// Small deterministic random so the textures look the same on every load.
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function canvas() {
  const c = document.createElement("canvas");
  c.width = c.height = 16;
  return c;
}

function draw(seed, fn) {
  const c = canvas(), g = c.getContext("2d"), r = rng(seed);
  const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  fn(px, r, g);
  return c;
}

const pick = (r, arr) => arr[Math.floor(r() * arr.length)];

export const CANVAS = {
  planks: draw(11, (px, r) => {
    const W = PAL.wood;
    for (let row = 0; row < 4; row++) {
      const base = [1, 2, 1, 2][row], joint = [5, 11, 2, 13][row];
      for (let y = row * 4; y < row * 4 + 4; y++)
        for (let x = 0; x < 16; x++) {
          let c = W[base];
          const n = r();
          if (n < 0.18) c = W[base + 1];
          else if (n > 0.9) c = W[base - 1];
          if (y === row * 4) c = W[0];
          if (y === row * 4 + 3) c = W[4];
          if (x === joint && y !== row * 4 + 3) c = W[4];
          px(x, y, c);
        }
      px((joint + 2) % 16, row * 4 + 1, W[5]);
      px((joint + 14) % 16, row * 4 + 1, W[5]);
    }
  }),
  crate: draw(23, (px, r) => {
    const W = PAL.wood;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      let c = r() < 0.2 ? W[2] : W[1];
      if (y % 5 === 0) c = W[3];
      if (x < 2 || x > 13 || y < 2 || y > 13) c = r() < 0.25 ? W[4] : W[3];
      if ((x === 0 || x === 15 || y === 0 || y === 15)) c = W[5];
      if (Math.abs(x - y) < 1.5 && x > 1 && x < 14) c = r() < 0.3 ? W[4] : W[3];
      px(x, y, c);
    }
    for (const [x, y] of [[1, 1], [14, 1], [1, 14], [14, 14]]) px(x, y, PAL.metal[2]);
  }),
  barrel: draw(37, (px, r) => {
    const W = PAL.wood;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const stave = Math.floor(x / 3);
      let c = W[1 + (stave % 2)];
      if (x % 3 === 2) c = W[4];
      if (r() < 0.12) c = W[3];
      if (y === 2 || y === 3 || y === 12 || y === 13) c = y === 2 || y === 12 ? PAL.metal[3] : PAL.metal[4];
      px(x, y, c);
    }
  }),
  barrelTop: draw(41, (px, r) => {
    const W = PAL.wood;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5);
      let c = d > 7 ? PAL.metal[4] : d > 6 ? PAL.metal[3] : (Math.floor(x / 4) % 2 ? W[1] : W[2]);
      if (d < 6 && r() < 0.12) c = W[3];
      px(x, y, c);
    }
    px(5, 7, PAL.wood[5]);
  }),
  rope: draw(53, (px, r) => {
    const R = PAL.rope;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const t = (x + y) % 4;
      let c = t === 0 ? R[3] : t === 1 ? R[1] : t === 2 ? R[0] : R[2];
      if (r() < 0.08) c = R[2];
      px(x, y, c);
    }
  }),
  leaf: draw(67, (px, r) => {
    const L = PAL.leaf;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const n = r();
      let c = n < 0.15 ? L[3] : n < 0.45 ? L[2] : n < 0.85 ? L[1] : L[0];
      if (n < 0.04) c = L[4];
      px(x, y, c);
    }
  }),
  // Palm frond with a transparent background (for the floating leaf and island fronds).
  frond: draw(71, (px, r) => {
    const L = PAL.leaf;
    for (let y = 1; y < 15; y++) {
      px(7, y, L[3]); px(8, y, L[2]);
      const w = Math.round(Math.sin((y / 15) * Math.PI) * 6);
      for (let k = 1; k <= w; k++) {
        if ((y + k) % 3 === 0 && k > 2) continue;
        px(7 - k, y + (k > 3 ? 1 : 0) > 15 ? 15 : y + (k > 3 ? 1 : 0), k === w ? L[3] : pick(r, [L[1], L[2], L[0]]));
        px(8 + k, y + (k > 3 ? 1 : 0) > 15 ? 15 : y + (k > 3 ? 1 : 0), k === w ? L[3] : pick(r, [L[1], L[2], L[2]]));
      }
    }
  }),
  sand: draw(79, (px, r) => {
    const S = PAL.sand;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const n = r();
      px(x, y, n < 0.1 ? S[3] : n < 0.35 ? S[2] : n < 0.9 ? S[1] : S[0]);
    }
  }),
  grassTop: draw(83, (px, r) => {
    const G = PAL.grass;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const n = r();
      px(x, y, n < 0.2 ? G[2] : n < 0.85 ? G[1] : G[0]);
    }
  }),
  grassSide: draw(89, (px, r) => {
    const G = PAL.grass, D = PAL.dirt;
    for (let x = 0; x < 16; x++) {
      const drip = 6 + Math.floor(r() * 4);
      for (let y = 0; y < 16; y++) {
        const n = r();
        px(x, y, y < drip ? (y === 0 && n < 0.4 ? G[0] : n < 0.3 ? G[2] : G[1]) : y === drip ? G[2] : (n < 0.15 ? D[3] : n < 0.55 ? D[1] : n < 0.9 ? D[0] : D[2]));
      }
    }
  }),
  dirt: draw(91, (px, r) => {
    const D = PAL.dirt;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const n = r();
      px(x, y, n < 0.12 ? D[3] : n < 0.5 ? D[1] : n < 0.9 ? D[0] : D[2]);
    }
    for (let i = 0; i < 5; i++) px(Math.floor(r() * 16), Math.floor(r() * 16), PAL.stone[1]);
  }),
  // grass top with a few tiny flowers and darker tufts
  meadow: draw(93, (px, r) => {
    const G = PAL.grass;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const n = r();
      px(x, y, n < 0.2 ? G[2] : n < 0.86 ? G[1] : G[0]);
    }
    for (const [x, y, c] of [[3, 4, "#fff6d6"], [11, 9, "#ffd25e"], [7, 13, "#fff6d6"], [13, 2, "#ff9db0"]]) { px(x, y, c); px(x, y + 1, G[2]); }
  }),
  // palm frond block: a light midrib along the length, veins going out
  palmLeaf: draw(131, (px, r) => {
    const L = PAL.palm;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const vein = (x + Math.abs(y - 7.5) * 1.2) % 4 < 1;
      const n = r();
      let c = vein ? L[3] : n < 0.3 ? L[2] : n < 0.85 ? L[1] : L[0];
      if (y === 7 || y === 8) c = y === 7 ? L[0] : "#c9ec8a";
      if (y === 0 || y === 15) c = L[4];
      px(x, y, c);
    }
  }),
  bush: draw(137, (px, r) => {
    const B = PAL.bush;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const n = r();
      px(x, y, n < 0.18 ? B[3] : n < 0.5 ? B[2] : n < 0.9 ? B[1] : B[0]);
    }
    for (const [x, y] of [[4, 5], [10, 11], [12, 4]]) { px(x, y, "#e8484f"); px(x + 1, y, "#b8323a"); }
  }),
  coconut: draw(139, (px, r) => {
    const C = PAL.coconut;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const n = r();
      px(x, y, n < 0.25 ? C[2] : n < 0.75 ? C[1] : C[0]);
    }
    px(5, 5, C[2]); px(10, 5, C[2]); px(7, 9, C[2]);
  }),
  driftPlanks: draw(149, (px, r) => {
    const W = PAL.drift;
    for (let row = 0; row < 4; row++) {
      const base = [1, 2, 1, 1][row], gap = [6, 12, 3, 9][row];
      for (let y = row * 4; y < row * 4 + 4; y++)
        for (let x = 0; x < 16; x++) {
          const n = r();
          let c = n < 0.2 ? W[base + 1] : n > 0.92 ? W[base - 1] : W[base];
          if (y === row * 4 + 3) c = W[4];
          if (x === gap && y !== row * 4 + 3) c = W[3];
          if (n < 0.03) c = "#6f8f7a"; // a little algae
          px(x, y, c);
        }
    }
  }),
  cloth: draw(151, (px, r) => {
    const C = PAL.cloth;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const n = r();
      let c = n < 0.2 ? C[1] : C[0];
      if (x % 8 === 0) c = C[2];
      if (x > 9 && x < 14 && y > 3 && y < 8) c = n < 0.5 ? "#d9b48a" : "#cfa57a"; // patch
      px(x, y, c);
    }
  }),
  // sail canvas: warm cream panels with a seam down one edge and stitched bands across
  sailcloth: draw(153, (px, r) => {
    const C = PAL.cloth;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const n = r();
      let c = n < 0.12 ? C[1] : C[0];
      if (x === 0) c = C[2];
      if (y === 5 || y === 11) c = (x % 2) ? C[1] : C[2];
      px(x, y, c);
    }
  }),
  rock: draw(157, (px, r) => {
    const S = PAL.stone;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const n = r();
      let c = n < 0.22 ? S[2] : n < 0.82 ? S[1] : S[0];
      if ((x * 3 + y * 5) % 17 === 0) c = S[2];
      px(x, y, c);
    }
  }),
  log: draw(97, (px, r) => {
    const L = PAL.log;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      let c = y % 4 === 0 ? L[3] : y % 4 === 1 ? L[0] : L[1];
      if (r() < 0.15) c = L[2];
      if ((x === 3 || x === 11) && y % 4 !== 0) c = L[2];
      px(x, y, c);
    }
  }),
  metal: draw(101, (px, r) => {
    const M = PAL.metal;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const n = r();
      let c = n < 0.2 ? M[2] : n < 0.8 ? M[1] : M[0];
      if (x === 0 || y === 15) c = M[3];
      if (x === 15 || y === 0) c = M[0];
      px(x, y, c);
    }
  }),
  stick: draw(103, (px, r) => {
    const W = PAL.wood;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      let c = x % 5 === 0 ? W[4] : W[3];
      if (r() < 0.2) c = W[2];
      if (r() < 0.05) c = W[5];
      px(x, y, c);
    }
  }),
  skin: draw(107, (px, r) => {
    const S = PAL.skin;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, r() < 0.15 ? S[1] : S[0]);
  }),
  sleeve: draw(109, (px, r) => {
    const S = PAL.sleeve;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      let c = r() < 0.2 ? S[1] : S[0];
      if (y > 12) c = S[2];
      if (y === 12) c = "#f3efe2";
      px(x, y, c);
    }
  }),
  stone: draw(113, (px, r) => {
    const S = PAL.stone;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const n = r();
      px(x, y, n < 0.2 ? S[2] : n < 0.8 ? S[1] : S[0]);
    }
  }),
  // shark skin: slate blue-grey with darker speckles and gill slits along one band
  sharkTop: draw(211, (px, r) => {
    const S = PAL.shark;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const n = r();
      let c = n < 0.18 ? S[2] : n < 0.85 ? S[1] : S[0];
      if (y < 3) c = n < 0.5 ? S[2] : S[3];
      px(x, y, c);
    }
  }),
  sharkBelly: draw(213, (px, r) => {
    const S = PAL.shark;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const n = r();
      let c = n < 0.2 ? "#d6dfe3" : "#eef3f4";
      if (y < 3) c = n < 0.5 ? S[0] : "#c8d3d8";
      px(x, y, c);
    }
  }),
  sharkGill: draw(217, (px, r) => {
    const S = PAL.shark;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      let c = r() < 0.2 ? S[2] : S[1];
      if ((x === 3 || x === 7 || x === 11) && y > 3 && y < 13) c = S[3];
      px(x, y, c);
    }
  }),
  fishRaw: draw(223, (px, r) => {
    const F = PAL.fish;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      let c = y < 6 ? F[2] : y < 11 ? F[1] : F[0];
      if ((x + y * 2) % 5 === 0 && y > 3 && y < 12) c = F[3];
      if (r() < 0.08) c = F[0];
      px(x, y, c);
    }
  }),
  fishCooked: draw(227, (px, r) => {
    const F = PAL.cooked;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      let c = y < 6 ? F[2] : y < 11 ? F[1] : F[0];
      if ((x + y) % 6 === 0) c = F[3]; // grill stripes
      if (r() < 0.1) c = F[2];
      px(x, y, c);
    }
  }),
  chest: draw(229, (px, r) => {
    const W = PAL.wood;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      let c = r() < 0.2 ? W[3] : W[2];
      if (y % 4 === 3) c = W[4];
      if (x === 0 || x === 15 || y === 0 || y === 15) c = W[5];
      if (x === 2 || x === 13) c = PAL.metal[3];
      if (y === 6 || y === 7) c = PAL.metal[y === 6 ? 2 : 3];
      px(x, y, c);
    }
    for (const [x, y] of [[7, 8], [8, 8], [7, 9], [8, 9]]) px(x, y, "#e6c35a"); // latch
  }),
  // white painted aircraft skin with one teal stripe and rivets (made up, no airline)
  planePaint: draw(231, (px, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      let c = r() < 0.15 ? "#dfe4e6" : "#f1f3f2";
      if (y >= 9 && y <= 11) c = r() < 0.2 ? "#1f8f8a" : "#25a69e";
      if (y === 12) c = "#f2b544";
      if ((x % 5 === 0) && (y === 2 || y === 14)) c = "#a9b2b7";
      if (r() < 0.04) c = "#c4cacc";
      px(x, y, c);
    }
  }),
  // a painted house door (teal paint, raised panels, worn edges): the pet drifts on it
  door: draw(239, (px, r) => {
    const P = ["#5fb8b0", "#4aa39b", "#3a8780", "#2b6a64"];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      let c = r() < 0.25 ? P[1] : P[0];
      const inPanel = x >= 3 && x <= 12 && ((y >= 2 && y <= 6) || (y >= 9 && y <= 13));
      if (inPanel && (x === 3 || y === 2 || y === 9)) c = P[3];
      else if (inPanel && (x === 12 || y === 6 || y === 13)) c = "#8fd6cf";
      else if (inPanel) c = r() < 0.2 ? P[1] : P[2];
      if (r() < 0.07) c = PAL.wood[2]; // paint worn off
      if (x === 0 || x === 15 || y === 0 || y === 15) c = P[3];
      px(x, y, c);
    }
  }),
  furDog: draw(241, (px, r) => {
    const F = ["#e9b56a", "#d89c4e", "#c4853c", "#a86d2e"];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = r(); px(x, y, n < 0.15 ? F[2] : n < 0.5 ? F[1] : n < 0.95 ? F[0] : F[3]); }
  }),
  furCat: draw(243, (px, r) => {
    const F = ["#f0a050", "#e08a3a", "#c8702a", "#a4561c"];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      let c = r() < 0.3 ? F[1] : F[0];
      if ((y + Math.floor(x / 5)) % 5 === 0) c = r() < 0.5 ? F[2] : F[3]; // tabby stripes
      px(x, y, c);
    }
  }),
  furCream: draw(247, (px, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, r() < 0.2 ? "#efe2c8" : "#fbf2de");
  }),
  // cracks on a bitten raft block (transparent background); three stages share one canvas row each
  crack: draw(233, (px, r, g) => {
    g.clearRect(0, 0, 16, 16);
    const col = "#2b1a0c";
    let x = 8, y = 0;
    for (let i = 0; i < 18; i++) { px(x, y, col); y++; x += Math.floor(r() * 3) - 1; x = Math.max(1, Math.min(14, x)); if (y > 15) break; }
    x = 3; y = 4;
    for (let i = 0; i < 9; i++) { px(x, y, col); x++; y += r() < 0.5 ? 1 : 0; }
    x = 13; y = 10;
    for (let i = 0; i < 7; i++) { px(x, y, col); x--; y += r() < 0.4 ? 1 : 0; }
  }),
  // chapter 3 building blocks: cobblestone, palm-leaf thatch, clay
  cobble: draw(311, (px, r) => {
    const S = PAL.stone;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const n = r();
      // stones of about 5x4 pixels in offset rows, darker mortar lines between them
      const row = Math.floor(y / 4), off = row % 2 ? 3 : 0;
      const mortar = y % 4 === 3 || (x + off) % 6 === 5;
      px(x, y, mortar ? (n < 0.5 ? "#6a6862" : "#5c5a55") : n < 0.2 ? S[2] : n < 0.75 ? S[1] : S[0]);
    }
  }),
  thatch: draw(313, (px, r) => {
    const T = ["#e8d27a", "#d4b95e", "#b99b45", "#8f7533", "#9ab55a"];
    for (let x = 0; x < 16; x++) {
      const shift = Math.floor(r() * 3);
      for (let y = 0; y < 16; y++) {
        const n = r();
        let c = (y + shift) % 5 === 0 ? T[3] : n < 0.3 ? T[2] : n < 0.8 ? T[1] : T[0];
        if (n > 0.95) c = T[4];
        if ((y + shift) % 5 === 4 && n < 0.5) c = T[2];
        px(x, y, c);
      }
    }
  }),
  clay: draw(317, (px, r) => {
    const C = ["#c98a63", "#b5764f", "#9e6242", "#d79c76"];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const n = r();
      px(x, y, n < 0.15 ? C[2] : n < 0.6 ? C[1] : n < 0.92 ? C[0] : C[3]);
    }
    for (let i = 0; i < 4; i++) { const y = Math.floor(r() * 16), x = Math.floor(r() * 12); for (let k = 0; k < 4; k++) px(x + k, y, "#a86a48"); }
  }),
  banana: draw(321, (px, r) => {
    const Y = ["#ffe066", "#f5cf3c", "#d9b02a", "#8a6a1c"];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = r(); px(x, y, y < 2 ? Y[3] : n < 0.2 ? Y[2] : n < 0.8 ? Y[1] : Y[0]); }
  }),
  meat: draw(323, (px, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = r(); px(x, y, (x + y) % 7 === 0 ? "#f4d6c8" : n < 0.3 ? "#c4505a" : n < 0.85 ? "#d8646c" : "#e88a8a"); }
  }),
  cookedMeat: draw(325, (px, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = r(); px(x, y, (x * 3 + y) % 9 === 0 ? "#4a2814" : n < 0.3 ? "#7a4422" : n < 0.85 ? "#955a2e" : "#b8763e"); }
  }),
  boar: draw(327, (px, r) => {
    const B = ["#6e4c35", "#5a3d2a", "#4a3122", "#85603f"];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = r(); px(x, y, (x + y * 2) % 5 === 0 ? B[2] : n < 0.3 ? B[1] : n < 0.88 ? B[0] : B[3]); }
  }),
  crab: draw(329, (px, r) => {
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = r(); px(x, y, n < 0.25 ? "#c8402e" : n < 0.85 ? "#e0553a" : "#f07a52"); }
  }),
  soil: draw(319, (px, r) => {
    const D = ["#5e3f27", "#4d331f", "#6f4b2f", "#3c2817"];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = r(); px(x, y, n < 0.2 ? D[3] : n < 0.6 ? D[1] : n < 0.92 ? D[0] : D[2]); }
  }),
  // Foam mask: white pixel clusters, sampled in world space by the water shader.
  foam: draw(127, (px, r, g) => {
    g.fillStyle = "#000"; g.fillRect(0, 0, 16, 16);
    for (let i = 0; i < 70; i++) {
      const v = Math.floor(80 + r() * 175);
      px(Math.floor(r() * 16), Math.floor(r() * 16), `rgb(${v},${v},${v})`);
    }
  }),
};

const cache = {};
export function tex(name) {
  if (cache[name]) return cache[name];
  const t = new THREE.CanvasTexture(CANVAS[name]);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter; // calm from afar, crisp pixels up close (mag stays nearest)
  t.colorSpace = name === "foam" ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = true;
  return (cache[name] = t);
}

export function mat(name, extra = {}) {
  return new THREE.MeshLambertMaterial({ map: tex(name), ...extra });
}

// Icon for the hotbar: a 16x16 texture scaled up (CSS pixelated).
export function iconURL(name) {
  return CANVAS[name].toDataURL();
}
