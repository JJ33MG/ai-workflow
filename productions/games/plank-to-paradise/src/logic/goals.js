// The goal list (top-left). Goals finish in order; each `done` reads the game state.
import { tileCount, objectsOf } from "./raft.js";

const tilesPlaced = (s) => tileCount(s.raft) - 1;
export const GOALS = [
  { id: "hook", text: "Hook the crate", done: (s) => s.flags.hookedCrate },
  { id: "gather", text: "Gather planks and leaves", progress: (s) => `${Math.min(4, s.inv.plank ?? 0)}/4 · ${Math.min(4, s.inv.leaf ?? 0)}/4`, done: (s) => (s.inv.plank ?? 0) >= 4 && (s.inv.leaf ?? 0) >= 4 },
  { id: "rope", text: "Craft rope", done: (s) => !!s.crafted.rope },
  { id: "tiles", text: "Grow your raft", progress: (s) => `${Math.min(3, tilesPlaced(s))}/3`, done: (s) => tilesPlaced(s) >= 3 },
  { id: "catcher", text: "Build a rain catcher", done: (s) => objectsOf(s.raft, "catcher").length > 0 },
  { id: "fish", text: "Catch a fish", done: (s) => s.flags.caughtFish },
  { id: "cook", text: "Grill the fish", done: (s) => s.flags.cookedFish },
  { id: "spear", text: "Craft a spear", done: (s) => !!s.crafted.spear },
  { id: "shark", text: "Drive off the shark", done: (s) => s.flags.sharkDriven },
  { id: "chest", text: "Storm coming! Store valuables in a chest", done: (s) => objectsOf(s.raft, "chest").some(([, c]) => Object.keys(c.items).length > 0) },
  { id: "storm", text: "Survive the storm", done: (s) => s.flags.stormSurvived },
  { id: "bed", text: "Build a bed", done: (s) => objectsOf(s.raft, "bed").length > 0 },
  { id: "sail", text: "Build a sail", done: (s) => objectsOf(s.raft, "sail").length > 0 },
];

export const current = (s) => GOALS[s.goal] ?? null;

// Marks every finished goal in order; returns the ids finished now.
export function advance(s) {
  const out = [];
  while (s.goal < GOALS.length && GOALS[s.goal].done(s)) out.push(GOALS[s.goal++].id);
  return out;
}
