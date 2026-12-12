// 16x16 pixel icons for the HUD, drawn in code from the same palette as the textures.
import { CANVAS, PAL } from "./textures.js";

function icon(fn) {
  const c = document.createElement("canvas"); c.width = c.height = 16;
  const g = c.getContext("2d");
  const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  fn(px, rect);
  return c;
}
const line = (px, x0, y0, x1, y1, col, w = 1) => {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= n; i++) { const x = Math.round(x0 + ((x1 - x0) * i) / n), y = Math.round(y0 + ((y1 - y0) * i) / n); px(x, y, col); if (w > 1) px(x + 1, y, col); }
};
function fish(px, rect, C) {
  rect(4, 6, 8, 5, C[1]); rect(5, 5, 6, 1, C[1]); rect(5, 11, 6, 1, C[0]); rect(4, 9, 8, 2, C[0]);
  rect(12, 6, 2, 4, C[1]); px(14, 7, C[1]); px(14, 8, C[1]);
  rect(1, 5, 2, 2, C[2]); rect(2, 7, 2, 3, C[2]); rect(1, 10, 2, 2, C[2]); // tail
  rect(6, 4, 4, 1, C[2]); px(12, 7, "#10181c"); line(px, 8, 6, 9, 10, C[3]);
}
const M = PAL.metal, W = PAL.wood, R = PAL.rope;

export const ICONS = {
  hook: icon((px) => {
    for (const [x, y] of [[9, 1], [9, 2], [9, 3], [9, 4], [9, 5], [9, 6], [9, 7], [9, 8], [9, 9], [9, 10], [8, 11], [7, 12], [6, 12], [5, 12], [4, 11], [3, 10], [3, 9], [4, 8], [8, 1], [10, 1]]) { px(x, y, M[1]); px(x + 1, y, M[3]); }
    for (let y = 0; y < 3; y++) px(9, y, R[1]);
  }),
  spear: icon((px, rect) => { line(px, 2, 14, 11, 5, W[3], 2); line(px, 3, 14, 11, 6, W[4]); rect(6, 9, 2, 2, R[1]); line(px, 11, 4, 14, 1, M[1], 2); px(12, 5, M[3]); px(13, 3, M[0]); }),
  knife: icon((px, rect) => { line(px, 2, 14, 6, 10, R[2], 2); line(px, 7, 9, 13, 3, M[1], 2); line(px, 8, 9, 14, 3, M[3]); rect(6, 9, 2, 2, M[3]); }),
  plank: CANVAS.planks,
  leaf: CANVAS.frond,
  rope: icon((px) => {
    for (let a = 0; a < 64; a++) { const r = 5 + (a % 3 === 0 ? 1 : 0); px(Math.round(8 + Math.cos(a / 10) * r), Math.round(8 + Math.sin(a / 10) * r), a % 4 < 2 ? R[1] : R[2]); }
    for (let a = 0; a < 40; a++) px(Math.round(8 + Math.cos(a / 6.4) * 3), Math.round(8 + Math.sin(a / 6.4) * 3), R[3]);
  }),
  scrap: icon((px, rect) => { rect(1, 4, 14, 9, M[1]); rect(1, 9, 14, 2, "#25a69e"); rect(1, 12, 14, 1, M[3]); rect(14, 4, 1, 9, M[3]); for (const x of [3, 7, 11]) px(x, 6, M[3]); px(2, 3, M[0]); rect(9, 2, 4, 2, M[2]); }),
  barrel: CANVAS.barrel,
  campfire: icon((px, rect) => {
    rect(1, 13, 14, 2, PAL.stone[1]); for (const x of [2, 6, 10, 13]) rect(x, 12, 2, 1, PAL.stone[0]);
    line(px, 2, 12, 13, 9, PAL.log[1], 2); line(px, 2, 9, 13, 12, PAL.log[2], 2);
    rect(6, 5, 4, 5, "#ff9a3a"); rect(7, 2, 2, 4, "#ffd35a"); rect(5, 7, 1, 3, "#ff6a2a"); rect(10, 6, 1, 4, "#ff6a2a"); rect(7, 7, 2, 2, "#ffe9a0");
  }),
  catcher: icon((px, rect) => {
    rect(3, 9, 10, 6, W[2]); rect(3, 9, 10, 1, W[1]); rect(4, 10, 8, 3, "#58c2e6"); rect(3, 14, 10, 1, W[4]);
    line(px, 1, 2, 7, 8, PAL.palm[1], 2); line(px, 14, 2, 8, 8, PAL.palm[2], 2); rect(1, 2, 1, 12, W[3]); rect(14, 2, 1, 12, W[3]);
  }),
  chest: CANVAS.chest,
  fish: icon((px, rect) => fish(px, rect, PAL.fish)),
  cooked: icon((px, rect) => fish(px, rect, PAL.cooked)),
  cup: icon((px, rect) => { rect(4, 5, 8, 9, M[1]); rect(4, 5, 8, 1, M[3]); rect(11, 5, 1, 9, M[2]); rect(12, 7, 2, 1, M[2]); rect(13, 7, 1, 4, M[2]); rect(12, 10, 2, 1, M[2]); rect(4, 13, 8, 1, M[3]); }),
  cupWater: icon((px, rect) => { rect(4, 5, 8, 9, M[1]); rect(5, 5, 6, 2, "#58c2e6"); rect(11, 5, 1, 9, M[2]); rect(12, 7, 2, 1, M[2]); rect(13, 7, 1, 4, M[2]); rect(12, 10, 2, 1, M[2]); rect(4, 13, 8, 1, M[3]); px(7, 3, "#b8e6f6"); px(9, 2, "#b8e6f6"); }),
  bottle: icon((px, rect) => { rect(5, 5, 6, 10, "#9fd8ee"); rect(6, 2, 4, 3, "#9fd8ee"); rect(6, 1, 4, 1, "#2e7fd0"); rect(5, 8, 6, 3, "#f2f2ea"); rect(6, 9, 4, 1, "#2e7fd0"); rect(10, 5, 1, 10, "#7cc0dc"); }),
  heart: icon((px, rect) => { rect(2, 4, 5, 5, "#e8484f"); rect(9, 4, 5, 5, "#e8484f"); rect(3, 3, 3, 1, "#e8484f"); rect(10, 3, 3, 1, "#e8484f"); rect(3, 9, 10, 2, "#e8484f"); rect(5, 11, 6, 2, "#d23a42"); rect(7, 13, 2, 1, "#b8323a"); rect(4, 5, 2, 2, "#ff9da2"); }),
  food: icon((px, rect) => fish(px, rect, PAL.cooked)),
  drop: icon((px, rect) => { rect(7, 2, 2, 2, "#58c2e6"); rect(6, 4, 4, 2, "#58c2e6"); rect(5, 6, 6, 3, "#58c2e6"); rect(4, 9, 8, 3, "#3aa0d0"); rect(5, 12, 6, 2, "#2e86b8"); px(6, 7, "#d8f2fb"); px(6, 8, "#d8f2fb"); }),
  radio: icon((px, rect) => { rect(2, 6, 12, 8, "#3b4247"); rect(3, 7, 6, 6, "#555e64"); for (let y = 8; y < 13; y += 2) rect(3, y, 6, 1, "#2a2f33"); rect(10, 8, 3, 3, "#ffd37a"); rect(10, 12, 3, 1, "#a9b2b7"); line(px, 11, 5, 14, 1, "#a9b2b7"); }),
  diary: icon((px, rect) => { rect(3, 2, 10, 13, "#8a5a32"); rect(4, 3, 8, 11, "#f4ecd6"); rect(3, 2, 2, 13, "#6f4526"); for (let y = 5; y < 13; y += 2) rect(6, y, 5, 1, "#cbbd98"); rect(10, 1, 2, 5, "#e8484f"); }),
  sun: icon((px, rect) => { rect(5, 5, 6, 6, "#ffd35a"); rect(6, 6, 4, 4, "#ffe9a0"); for (const [x, y] of [[7, 1], [7, 13], [1, 7], [13, 7], [3, 3], [11, 3], [3, 11], [11, 11]]) rect(x, y, 2, 2, "#ffb43a"); }),
  moon: icon((px, rect) => { rect(4, 3, 8, 10, "#e8ecff"); rect(3, 5, 1, 6, "#e8ecff"); rect(12, 5, 1, 6, "#e8ecff"); rect(6, 5, 2, 2, "#c4cbe6"); rect(9, 9, 2, 2, "#c4cbe6"); }),
  shark: icon((px, rect) => { rect(1, 11, 14, 2, "#3aa0d0"); for (let i = 0; i < 6; i++) rect(5 + i, 10 - i * 1.4 | 0, 6 - i, 1, PAL.shark[2]); rect(4, 10, 8, 1, PAL.shark[3]); rect(0, 13, 16, 1, "#2e86b8"); }),
  sail: icon((px, rect) => { rect(7, 1, 2, 14, PAL.log[1]); rect(2, 3, 12, 1, PAL.log[2]); rect(3, 4, 10, 8, PAL.cloth[0]); rect(3, 10, 10, 2, PAL.cloth[2]); rect(12, 4, 1, 8, PAL.cloth[1]); rect(9, 0, 4, 2, "#e8484f"); rect(4, 14, 8, 2, W[2]); }),
  rudder: icon((px, rect) => { rect(7, 1, 2, 10, PAL.log[1]); rect(2, 2, 6, 2, PAL.log[2]); rect(1, 2, 2, 2, R[1]); rect(8, 8, 6, 7, W[2]); rect(8, 8, 6, 1, W[1]); rect(13, 8, 1, 7, W[4]); rect(0, 12, 8, 1, "#3aa0d0"); rect(0, 13, 16, 3, "#2e86b8"); }),
  nails: icon((px, rect) => { for (const [x, y] of [[3, 3], [7, 2], [11, 4]]) { rect(x - 1, y, 4, 1, M[0]); rect(x, y + 1, 2, 9, M[1]); px(x + 1, y + 1, M[3]); px(x, y + 10, M[2]); } rect(1, 14, 14, 1, M[3]); }),
  coconut: icon((px, rect) => { rect(4, 4, 8, 8, PAL.coconut[1]); rect(5, 3, 6, 10, PAL.coconut[1]); rect(3, 5, 10, 6, PAL.coconut[1]); rect(5, 4, 3, 2, PAL.coconut[0]); rect(6, 7, 1, 1, "#2a1a10"); rect(9, 7, 1, 1, "#2a1a10"); rect(7, 9, 2, 1, "#2a1a10"); rect(10, 11, 2, 1, PAL.coconut[2]); }),
  cloth: icon((px, rect) => { rect(2, 4, 12, 8, PAL.cloth[0]); rect(2, 9, 12, 3, PAL.cloth[1]); rect(2, 11, 12, 1, PAL.cloth[2]); rect(4, 3, 2, 10, R[1]); rect(10, 3, 2, 10, R[1]); }),
  map: icon((px, rect) => { rect(1, 2, 14, 12, "#ecd9b2"); rect(1, 2, 14, 1, "#cbb68a"); rect(1, 13, 14, 1, "#b9a074"); rect(8, 5, 5, 4, "#7ccb45"); rect(7, 6, 7, 2, "#f3d99a"); line(px, 2, 11, 6, 7, "#9a6838"); px(10, 6, "#e8484f"); px(11, 7, "#e8484f"); px(11, 6, "#e8484f"); px(10, 7, "#e8484f"); }),
  dog: icon((px, rect) => { rect(3, 4, 10, 9, "#d89c4e"); rect(1, 4, 3, 7, "#a86d2e"); rect(12, 4, 3, 7, "#a86d2e"); rect(5, 9, 6, 4, "#fbf2de"); rect(7, 9, 2, 2, "#2a1c18"); rect(5, 6, 2, 2, "#111418"); rect(9, 6, 2, 2, "#111418"); px(5, 6, "#fff"); px(9, 6, "#fff"); rect(7, 12, 2, 2, "#d8606a"); }),
  cat: icon((px, rect) => { rect(3, 5, 10, 8, "#f0a050"); rect(3, 2, 3, 3, "#f0a050"); rect(10, 2, 3, 3, "#f0a050"); px(4, 3, "#f0a0a8"); px(11, 3, "#f0a0a8"); rect(3, 7, 10, 1, "#c8702a"); rect(6, 10, 4, 3, "#fbf2de"); rect(5, 7, 2, 2, "#111418"); rect(9, 7, 2, 2, "#111418"); px(5, 7, "#fff"); px(9, 7, "#fff"); rect(7, 10, 2, 1, "#d8606a"); }),
  rod: icon((px, rect) => { line(px, 2, 14, 13, 2, PAL.log[1], 2); rect(3, 11, 3, 3, M[2]); px(4, 12, M[0]); line(px, 14, 2, 14, 12, "#f4ecd6"); rect(13, 12, 2, 2, M[1]); }),
  compass: icon((px, rect) => { rect(3, 2, 10, 12, "#b9834a"); rect(2, 3, 12, 10, "#b9834a"); rect(4, 4, 8, 8, "#f4ecd6"); rect(7, 4, 2, 4, "#e8484f"); rect(7, 8, 2, 4, "#555e64"); }),
  // chapter 3
  axe: icon((px, rect) => { line(px, 3, 14, 10, 4, W[3], 2); rect(8, 2, 5, 5, PAL.stone[1]); rect(12, 3, 2, 3, PAL.stone[0]); rect(8, 6, 4, 1, PAL.stone[2]); rect(6, 8, 3, 2, R[1]); }),
  pickaxe: icon((px, rect) => { line(px, 3, 14, 10, 5, W[3], 2); line(px, 3, 5, 8, 2, PAL.stone[1], 2); line(px, 8, 2, 14, 6, PAL.stone[1], 2); px(2, 6, PAL.stone[2]); px(14, 7, PAL.stone[2]); rect(8, 4, 2, 2, R[1]); }),
  bow: icon((px) => { for (let y = 1; y < 15; y++) { const x = Math.round(4 + Math.sin(((y - 1) / 13) * Math.PI) * 6); px(x, y, PAL.log[1]); px(x + 1, y, PAL.log[3]); } for (let y = 2; y < 14; y++) px(4, y, "#f4f4ee"); px(9, 7, R[1]); px(9, 8, R[1]); }),
  arrow: icon((px, rect) => { line(px, 2, 14, 12, 4, W[3]); rect(11, 2, 3, 3, PAL.stone[1]); px(14, 2, PAL.stone[2]); rect(2, 11, 2, 1, "#fff"); rect(4, 13, 1, 2, "#fff"); px(1, 12, "#fff"); }),
  torch: icon((px, rect) => { line(px, 5, 15, 9, 6, W[3], 2); rect(8, 5, 3, 3, R[1]); rect(8, 1, 4, 4, "#ff9a3a"); rect(9, 0, 2, 3, "#ffd35a"); rect(9, 2, 1, 1, "#fff2c0"); }),
  stone: icon((px, rect) => { const S = PAL.stone; rect(3, 6, 10, 7, S[1]); rect(4, 5, 7, 1, S[0]); rect(5, 4, 4, 1, S[0]); rect(3, 12, 10, 1, S[2]); rect(12, 7, 1, 5, S[2]); px(6, 7, S[0]); px(9, 9, S[2]); }),
  sand: CANVAS.sand, thatch: CANVAS.thatch, clay: CANVAS.clay,
  workbench: icon((px, rect) => { rect(1, 5, 14, 3, W[1]); rect(1, 5, 14, 1, W[0]); rect(2, 8, 2, 7, PAL.log[2]); rect(12, 8, 2, 7, PAL.log[2]); rect(4, 11, 8, 1, W[2]); rect(3, 3, 4, 2, PAL.stone[1]); rect(10, 2, 3, 3, R[1]); }),
  bed: icon((px, rect) => { rect(1, 9, 14, 4, "#d4b95e"); rect(1, 12, 14, 1, "#8f7533"); rect(5, 7, 10, 3, "#4f8fc8"); rect(5, 7, 10, 1, "#7fb4e0"); rect(1, 7, 4, 3, PAL.cloth[0]); }),
  planter: icon((px, rect) => { rect(1, 9, 14, 6, W[2]); rect(1, 9, 14, 1, W[1]); rect(2, 10, 12, 2, "#4d331f"); line(px, 8, 9, 8, 3, PAL.leaf[2]); rect(5, 3, 3, 2, PAL.leaf[1]); rect(9, 2, 3, 2, PAL.leaf[1]); rect(9, 5, 3, 2, PAL.leaf[2]); }),
  antenna: icon((px, rect) => { rect(7, 1, 2, 14, PAL.log[1]); rect(3, 3, 10, 1, M[1]); rect(4, 6, 8, 1, M[1]); rect(5, 9, 6, 1, M[1]); rect(7, 0, 2, 1, "#ff3a3a"); line(px, 2, 14, 7, 5, R[2]); line(px, 13, 14, 9, 5, R[2]); }),
  seedCoco: icon((px, rect) => { rect(4, 7, 8, 7, PAL.coconut[1]); rect(5, 6, 6, 9, PAL.coconut[1]); rect(5, 7, 3, 2, PAL.coconut[0]); rect(7, 2, 2, 5, PAL.leaf[2]); rect(9, 2, 4, 2, PAL.leaf[1]); }),
  seedBanana: icon((px, rect) => { rect(6, 10, 4, 5, "#5e3f27"); rect(7, 3, 2, 8, PAL.leaf[2]); rect(2, 4, 5, 2, PAL.leaf[1]); rect(9, 2, 5, 2, PAL.leaf[1]); rect(9, 6, 4, 2, PAL.leaf[0]); }),
  seedPotato: icon((px, rect) => { rect(3, 7, 10, 7, "#b98a55"); rect(4, 6, 8, 1, "#c99a65"); px(6, 9, "#7a5a35"); px(10, 11, "#7a5a35"); rect(7, 2, 1, 5, PAL.leaf[2]); rect(8, 3, 3, 1, PAL.leaf[1]); }),
  banana: icon((px, rect) => { for (let i = 0; i < 3; i++) line(px, 3 + i * 3, 13, 10 + i * 2, 3, ["#f5cf3c", "#ffe066", "#d9b02a"][i], 2); rect(9, 1, 5, 2, "#8a6a1c"); }),
  potato: icon((px, rect) => { rect(3, 5, 10, 8, "#b98a55"); rect(4, 4, 7, 1, "#c99a65"); rect(4, 12, 8, 1, "#8f6a3f"); px(6, 7, "#7a5a35"); px(10, 9, "#7a5a35"); px(7, 10, "#7a5a35"); }),
  bakedPotato: icon((px, rect) => { rect(3, 5, 10, 8, "#d9a45e"); rect(4, 4, 7, 1, "#e8b46e"); rect(4, 12, 8, 1, "#8f5a2a"); rect(6, 6, 4, 3, "#fff0b0"); px(7, 6, "#fff"); }),
  meat: icon((px, rect) => { rect(3, 5, 9, 7, "#d8646c"); rect(4, 4, 7, 1, "#e88a8a"); rect(3, 11, 9, 1, "#a8404a"); rect(11, 7, 4, 2, "#f4ecd6"); rect(14, 6, 1, 4, "#f4ecd6"); px(6, 7, "#f4d6c8"); }),
  cookedMeat: icon((px, rect) => { rect(3, 5, 9, 7, "#955a2e"); rect(4, 4, 7, 1, "#b8763e"); rect(3, 11, 9, 1, "#5e351a"); rect(11, 7, 4, 2, "#f4ecd6"); rect(14, 6, 1, 4, "#f4ecd6"); line(px, 4, 9, 10, 6, "#4a2814"); }),
  bag: icon((px, rect) => { rect(3, 6, 10, 9, PAL.cloth[1]); rect(5, 4, 6, 2, PAL.cloth[0]); rect(6, 3, 4, 1, R[1]); rect(12, 1, 1, 9, W[3]); rect(13, 1, 3, 3, "#e8484f"); }),
  // chapter 4
  crowbar: icon((px, rect) => { line(px, 3, 14, 11, 4, M[2], 2); line(px, 11, 4, 13, 3, M[2], 2); px(14, 4, M[3]); px(14, 5, M[3]); rect(2, 13, 3, 2, "#d9534f"); px(9, 6, M[0]); }),
  gangway: icon((px, rect) => { for (let i = 0; i < 5; i++) rect(2 + i * 2, 3 + i * 2, 8, 2, i % 2 ? W[2] : W[1]); line(px, 1, 4, 10, 13, PAL.log[2]); line(px, 6, 2, 15, 11, PAL.log[2]); }),
  lena: icon((px, rect) => { rect(4, 2, 8, 3, "#8a4a2a"); rect(4, 5, 8, 6, "#f2c39b"); rect(3, 4, 2, 6, "#8a4a2a"); rect(11, 4, 2, 7, "#8a4a2a"); rect(12, 9, 2, 3, "#8a4a2a"); px(6, 7, "#1a1410"); px(9, 7, "#1a1410"); rect(7, 9, 2, 1, "#b5654f"); rect(3, 12, 10, 4, "#d9534f"); }),
  omar: icon((px, rect) => { rect(4, 2, 8, 3, "#231c18"); rect(4, 5, 8, 6, "#c98d68"); px(6, 7, "#1a1410"); px(9, 7, "#1a1410"); rect(4, 9, 8, 3, "#231c18"); rect(7, 10, 2, 1, "#8a4a3a"); rect(3, 12, 10, 4, "#3f9a6a"); }),
  vos: icon((px, rect) => { rect(3, 1, 10, 3, "#ffffff"); rect(3, 4, 10, 1, "#1a1a1e"); rect(7, 2, 2, 1, "#f2c94c"); rect(4, 5, 8, 6, "#e2a982"); px(6, 7, "#1a1410"); px(9, 7, "#1a1410"); rect(4, 9, 8, 3, "#d6d6d0"); rect(3, 12, 10, 4, "#2b3f66"); px(8, 13, "#f2c94c"); px(8, 15, "#f2c94c"); }),
  hut: icon((px, rect) => { for (let i = 0; i < 6; i++) rect(2 + i, 7 - i, 12 - i * 2, 1, i % 2 ? "#d8bf62" : "#c4a64e"); rect(3, 8, 10, 7, W[2]); rect(3, 8, 10, 1, W[1]); rect(7, 10, 3, 5, "#4a3020"); rect(4, 10, 2, 2, "#ffe9a0"); }),
  dock: icon((px, rect) => { rect(0, 11, 16, 5, "#3aa0d0"); rect(0, 12, 16, 1, "#58c2e6"); rect(1, 7, 14, 3, W[1]); rect(1, 7, 14, 1, W[0]); for (const x of [2, 7, 12]) rect(x, 10, 2, 5, PAL.log[2]); }),
  villageFire: icon((px, rect) => { rect(0, 13, 4, 2, PAL.log[1]); rect(12, 13, 4, 2, PAL.log[1]); rect(4, 13, 8, 2, PAL.stone[1]); rect(6, 6, 4, 7, "#ff9a3a"); rect(7, 2, 2, 5, "#ffd35a"); rect(5, 9, 1, 3, "#ff6a2a"); rect(10, 8, 1, 4, "#ff6a2a"); }),
  ship: icon((px, rect) => { rect(0, 12, 16, 4, "#3aa0d0"); rect(2, 9, 13, 3, "#8a2a24"); rect(2, 9, 13, 1, "#22262a"); rect(9, 5, 4, 4, "#e9ecee"); rect(5, 4, 2, 5, "#f2c94c"); rect(4, 0, 3, 3, "#8a8f94"); rect(3, 6, 2, 3, "#2e6fa8"); }),
  stay: icon((px, rect) => { rect(0, 13, 16, 3, "#f3d99a"); line(px, 4, 13, 6, 3, PAL.log[1], 2); rect(2, 2, 8, 2, PAL.palm[1]); rect(1, 4, 3, 1, PAL.palm[2]); rect(8, 4, 3, 1, PAL.palm[2]); rect(9, 8, 6, 5, W[2]); for (let i = 0; i < 3; i++) rect(9 + i, 7 - i, 6 - i * 2, 1, "#d8bf62"); rect(11, 10, 2, 3, "#4a3020"); }),
  survivor: icon((px, rect) => { rect(6, 2, 4, 4, "#f2c39b"); rect(5, 6, 6, 6, "#e8484f"); rect(6, 12, 2, 3, "#3a4a59"); rect(9, 12, 2, 3, "#3a4a59"); rect(3, 6, 2, 4, "#e8484f"); rect(11, 3, 2, 4, "#e8484f"); }),
};
export const iconURL = (k) => ICONS[k].toDataURL();
