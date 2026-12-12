// Every item and recipe in the ocean slice. Kinds: material (only in the bag), food (eat/drink from the hotbar),
// tool (hotbar, kept in the backpack so lost on death), place (put on the raft in build mode).
export const ITEMS = {
  plank: { name: "Plank", kind: "material" },
  plastic: { name: "Plastic", kind: "material" },
  leaf: { name: "Palm leaf", kind: "material" },
  scrap: { name: "Scrap metal", kind: "material" },
  rope: { name: "Rope", kind: "material" },
  coconut: { name: "Coconut", kind: "food", food: 22, drink: 12 },
  bottle: { name: "Water bottle", kind: "food", drink: 40 },
  fish: { name: "Raw fish", kind: "food", food: 8, drink: -4 },
  cookedfish: { name: "Grilled fish", kind: "food", food: 40, drink: 0 },
  spear: { name: "Spear", kind: "tool" },
  rod: { name: "Fishing rod", kind: "tool" },
  tile: { name: "Raft tile", kind: "place" },
  grill: { name: "Grill", kind: "place" },
  catcher: { name: "Rain catcher", kind: "place" },
  chest: { name: "Chest", kind: "place" },
  bed: { name: "Bed", kind: "place" },
  sail: { name: "Sail", kind: "place" },
};

// `out: "hook"` raises the hook level instead of adding an item; `minHook` is the level it upgrades from.
export const RECIPES = [
  { id: "rope", out: "rope", n: 1, needs: { leaf: 2 } },
  { id: "tile", out: "tile", n: 1, needs: { plank: 2, plastic: 1 } },
  { id: "hook2", out: "hook", n: 2, minHook: 1, name: "Sturdy hook", needs: { scrap: 2, rope: 1 } },
  { id: "rod", out: "rod", n: 1, needs: { plank: 2, rope: 2 } },
  { id: "catcher", out: "catcher", n: 1, needs: { plank: 2, plastic: 3, rope: 1 } },
  { id: "grill", out: "grill", n: 1, needs: { scrap: 2, plank: 2 } },
  { id: "spear", out: "spear", n: 1, needs: { plank: 2, scrap: 1, rope: 1 } },
  { id: "chest", out: "chest", n: 1, needs: { plank: 5, rope: 1 } },
  { id: "bed", out: "bed", n: 1, needs: { plank: 4, leaf: 4, rope: 1 } },
  { id: "hook3", out: "hook", n: 3, minHook: 2, name: "Barbed hook", needs: { scrap: 4, rope: 2, plank: 2 } },
  { id: "sail", out: "sail", n: 1, needs: { plank: 6, leaf: 6, rope: 4, scrap: 2 } },
];

export const recipeName = (r) => r.name ?? ITEMS[r.out].name;

// What a piece of debris gives when reeled in. `rng` returns 0..1 so tests can pin it.
export const DEBRIS = {
  plank: { weight: 30, give: () => ({ plank: 1 }) },
  plastic: { weight: 20, give: () => ({ plastic: 1 }) },
  leaf: { weight: 22, give: () => ({ leaf: 1 }) },
  scrap: { weight: 9, give: () => ({ scrap: 1 }) },
  coconut: { weight: 7, give: () => ({ coconut: 1 }) },
  bottle: { weight: 6, give: () => ({ bottle: 1 }) },
  barrel: { weight: 6, give: (rng) => pick(rng, 3, { plank: 2, plastic: 2, scrap: 1, bottle: 1, rope: 1 }) },
  crate: { weight: 4, give: (rng) => pick(rng, 4, { plank: 3, leaf: 2, scrap: 2, coconut: 1, rope: 1, plastic: 1 }) },
};

function pick(rng, n, pool) {
  const ids = Object.entries(pool).flatMap(([id, w]) => Array(w).fill(id));
  const out = {};
  for (let i = 0; i < n; i++) { const id = ids[Math.floor(rng() * ids.length)]; out[id] = (out[id] ?? 0) + 1; }
  return out;
}

export function rollDebris(rng) {
  const total = Object.values(DEBRIS).reduce((s, d) => s + d.weight, 0);
  let r = rng() * total;
  for (const [id, d] of Object.entries(DEBRIS)) { r -= d.weight; if (r < 0) return id; }
  return "plank";
}
