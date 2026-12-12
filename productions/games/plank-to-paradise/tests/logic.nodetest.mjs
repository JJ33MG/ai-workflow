// Unit tests for the game rules (node --test tests/logic.nodetest.mjs; named so the repo-wide vitest run skips it).
import { test } from "node:test";
import assert from "node:assert/strict";
import { RECIPES, rollDebris, DEBRIS } from "../src/logic/items.js";
import { craft, add, move } from "../src/logic/inventory.js";
import { canPlaceTile, placeTile, placeObject, edgeTiles, removeTile, canPlaceObject } from "../src/logic/raft.js";
import { tick } from "../src/logic/survival.js";
import { die, tickBundle, recover, BUNDLE_SECONDS } from "../src/logic/death.js";
import { newState, serialize, deserialize } from "../src/logic/save.js";
import { GOALS, advance } from "../src/logic/goals.js";
import { darkness, clockText, untilMorning, DAY_SECONDS } from "../src/logic/clock.js";

const R = (id) => RECIPES.find((r) => r.id === id);

test("crafting uses exactly the recipe and refuses when short", () => {
  const s = newState();
  s.inv = { leaf: 3 };
  assert.equal(craft(s, R("rope")), true);
  assert.deepEqual(s.inv, { leaf: 1, rope: 1 });
  assert.equal(craft(s, R("rope")), false);
  assert.deepEqual(s.inv, { leaf: 1, rope: 1 });
});

test("hook upgrades raise the level in order and cannot repeat", () => {
  const s = newState();
  s.inv = { scrap: 10, rope: 10, plank: 10 };
  assert.equal(craft(s, R("hook3")), false);
  assert.equal(craft(s, R("hook2")), true);
  assert.equal(s.hookLevel, 2);
  assert.equal(craft(s, R("hook2")), false);
  assert.equal(craft(s, R("hook3")), true);
  assert.equal(s.hookLevel, 3);
});

test("tiles go next to the raft only; objects on empty tiles only", () => {
  const s = newState();
  assert.equal(canPlaceTile(s.raft, 2, 0), false);
  assert.equal(placeTile(s.raft, 1, 0), true);
  assert.equal(placeTile(s.raft, 1, 0), false);
  assert.equal(placeTile(s.raft, 1, 1), true);
  assert.equal(canPlaceObject(s.raft, 3, 3), false);
  assert.equal(placeObject(s.raft, 1, 0, "grill"), true);
  assert.equal(placeObject(s.raft, 1, 0, "chest"), false);
});

test("the shark never bites the centre plank or a tile with an object", () => {
  const s = newState();
  assert.deepEqual(edgeTiles(s.raft), []);
  placeTile(s.raft, 1, 0); placeTile(s.raft, -1, 0);
  placeObject(s.raft, 1, 0, "bed");
  assert.deepEqual(edgeTiles(s.raft), ["-1,0"]);
  placeTile(s.raft, -2, 0);
  assert.deepEqual(edgeTiles(s.raft), ["-2,0"], "biting -1,0 would cut -2,0 off");
});

test("removing a tile drops tiles that are no longer connected", () => {
  const s = newState();
  placeTile(s.raft, 1, 0); placeTile(s.raft, 2, 0);
  assert.deepEqual(removeTile(s.raft, "1,0"), ["2,0"]);
  assert.deepEqual(Object.keys(s.raft.tiles), ["0,0"]);
});

test("empty hunger or thirst drains health; full stats regenerate", () => {
  const st = { health: 50, hunger: 0, thirst: 80 };
  tick(st, 10);
  assert.ok(st.health < 50);
  const ok = { health: 50, hunger: 90, thirst: 90 };
  tick(ok, 10);
  assert.ok(ok.health > 50);
  const gone = { health: 0, hunger: 90, thirst: 90 };
  tick(gone, 1);
  assert.equal(gone.health, 0, "no regeneration once health hits 0 (the player passes out)");
});

test("death drops only the backpack as a bundle; chest and raft stay", () => {
  const s = newState();
  s.inv = { plank: 3, spear: 1 };
  placeTile(s.raft, 1, 0); placeObject(s.raft, 1, 0, "chest");
  s.raft.objects["1,0"].items = { scrap: 2 };
  s.hookLevel = 2; s.player = { x: 1, y: 0 };
  die(s, { x: 2, y: 0 });
  assert.deepEqual(s.inv, {});
  assert.deepEqual(s.bundle, { items: { plank: 3, spear: 1 }, x: 2, y: 0, left: BUNDLE_SECONDS });
  assert.deepEqual(s.raft.objects["1,0"].items, { scrap: 2 });
  assert.equal(s.hookLevel, 2);
  assert.deepEqual(s.player, { x: 0, y: 0 });
});

test("a second death merges into one bundle with a fresh timer; empty hands make no bundle", () => {
  const s = newState();
  die(s, { x: 1, y: 1 });
  assert.equal(s.bundle, null);
  s.inv = { plank: 1 }; die(s, { x: 1, y: 1 });
  tickBundle(s, 100);
  s.inv = { plank: 2, leaf: 1 }; die(s, { x: 3, y: 3 });
  assert.deepEqual(s.bundle, { items: { plank: 3, leaf: 1 }, x: 3, y: 3, left: BUNDLE_SECONDS });
});

test("the bundle sinks after its time and can be recovered before", () => {
  const s = newState();
  s.inv = { rope: 2 }; die(s, { x: 1, y: 0 });
  assert.equal(tickBundle(s, BUNDLE_SECONDS - 1), null);
  assert.deepEqual(recover(s), { rope: 2 });
  assert.deepEqual(s.inv, { rope: 2 });
  s.inv = { rope: 2 }; die(s, { x: 1, y: 0 });
  assert.equal(tickBundle(s, BUNDLE_SECONDS), "sank");
  assert.equal(s.bundle, null);
});

test("chest moves keep counts", () => {
  const a = { plank: 3 }, b = {};
  assert.equal(move(a, b, "plank", 5), 3);
  assert.deepEqual(a, {}); assert.deepEqual(b, { plank: 3 });
});

test("save round-trips; bad or old saves load as a new game", () => {
  const s = newState("man");
  add(s.inv, "plank", 4); placeTile(s.raft, 0, 1);
  assert.deepEqual(deserialize(serialize(s)), s);
  assert.equal(deserialize("{oops"), null);
  assert.equal(deserialize(JSON.stringify({ v: 0 })), null);
  assert.equal(deserialize("null"), null);
});

test("goals finish in order and end with the sail", () => {
  assert.equal(GOALS.at(-1).id, "sail");
  const s = newState();
  s.flags.hookedCrate = true; s.inv = { plank: 4, leaf: 4 };
  assert.deepEqual(advance(s), ["hook", "gather"]);
  assert.equal(GOALS[s.goal].id, "rope");
});

test("day and night", () => {
  assert.equal(clockText(0), "07:00");
  assert.equal(darkness(0), 0);
  const midnight = DAY_SECONDS * (17 / 24);
  assert.ok(darkness(midnight) > 0.45);
  assert.ok(Math.abs(clockText(midnight + untilMorning(midnight)) .localeCompare("06:00")) === 0);
});

test("debris rolls are valid and give items", () => {
  let i = 0; const rng = () => ((i = (i * 9301 + 49297) % 233280) / 233280);
  for (let k = 0; k < 200; k++) { const d = rollDebris(rng); assert.ok(d in DEBRIS); assert.ok(Object.keys(DEBRIS[d].give(rng)).length > 0); }
});
