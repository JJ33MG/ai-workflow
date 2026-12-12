// Jarne's death rule: you lose only what you carry. It floats as a bundle for BUNDLE_SECONDS, then sinks.
// Chests, raft and everything built stay; the hook level stays (it is a skill, not an item).
import { addAll } from "./inventory.js";

export const BUNDLE_SECONDS = 180;

export function die(state, at) {
  const carried = Object.keys(state.inv).length > 0;
  if (carried) {
    if (state.bundle) { addAll(state.bundle.items, state.inv); Object.assign(state.bundle, { x: at.x, y: at.y, left: BUNDLE_SECONDS }); }
    else state.bundle = { items: { ...state.inv }, x: at.x, y: at.y, left: BUNDLE_SECONDS };
  }
  state.inv = {};
  state.stats = { health: 70, hunger: Math.max(state.stats.hunger, 50), thirst: Math.max(state.stats.thirst, 50) };
  state.player = { x: 0, y: 0 };
  state.deaths = (state.deaths ?? 0) + 1;
  return state.bundle;
}

// Returns "sank" when the timer runs out.
export function tickBundle(state, dt) {
  if (!state.bundle) return null;
  state.bundle.left -= dt;
  if (state.bundle.left > 0) return null;
  state.bundle = null;
  return "sank";
}

export function recover(state) {
  if (!state.bundle) return null;
  const items = state.bundle.items;
  addAll(state.inv, items);
  state.bundle = null;
  return items;
}
