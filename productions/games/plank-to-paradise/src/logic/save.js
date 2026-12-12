// Save format v1. Anything that does not look like a v1 save loads as "no save" (new game), never as an error.
import { newRaft } from "./raft.js";
import { newStats } from "./survival.js";

export const SAVE_KEY = "ptp.save.v1";

export function newState(character = "woman") {
  return {
    v: 1, t: 0, character, player: { x: 0, y: 0 }, stats: newStats(), inv: {}, hookLevel: 1,
    raft: newRaft(), goal: 0, crafted: {}, flags: {}, bundle: null,
    storm: { phase: "none", left: 0 }, shark: { calm: 0 }, deaths: 0, introSeen: false,
  };
}

export const serialize = (s) => JSON.stringify(s);

export function deserialize(json) {
  try {
    const s = JSON.parse(json);
    if (!s || s.v !== 1 || !s.raft?.tiles?.["0,0"] || typeof s.stats?.health !== "number" || typeof s.inv !== "object") return null;
    return { ...newState(s.character), ...s };
  } catch { return null; }
}
