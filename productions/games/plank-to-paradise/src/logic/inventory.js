// The backpack (and chests) are plain { itemId: count } maps.
export function add(inv, id, n = 1) { inv[id] = (inv[id] ?? 0) + n; return inv; }
export function addAll(inv, items) { for (const [id, n] of Object.entries(items)) add(inv, id, n); return inv; }

export function remove(inv, id, n = 1) {
  if ((inv[id] ?? 0) < n) return false;
  inv[id] -= n;
  if (inv[id] === 0) delete inv[id];
  return true;
}

export const has = (inv, needs) => Object.entries(needs).every(([id, n]) => (inv[id] ?? 0) >= n);
export const count = (inv) => Object.values(inv).reduce((s, n) => s + n, 0);

export function canCraft(state, recipe) {
  if (recipe.out === "hook" && state.hookLevel !== recipe.minHook) return false;
  return has(state.inv, recipe.needs);
}

// Uses the ingredients and gives the result; false (nothing changed) when it cannot be made.
export function craft(state, recipe) {
  if (!canCraft(state, recipe)) return false;
  for (const [id, n] of Object.entries(recipe.needs)) remove(state.inv, id, n);
  if (recipe.out === "hook") state.hookLevel = recipe.n;
  else add(state.inv, recipe.out, recipe.n);
  state.crafted[recipe.id] = (state.crafted[recipe.id] ?? 0) + 1;
  return true;
}

// Moves up to n of an item between two maps (bag <-> chest).
export function move(from, to, id, n) {
  const k = Math.min(n, from[id] ?? 0);
  if (k <= 0) return 0;
  remove(from, id, k); add(to, id, k);
  return k;
}
