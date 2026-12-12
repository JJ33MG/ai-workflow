// The raft is a grid of tiles around the starting plank at 0,0; each tile can carry one object.
export const key = (x, y) => `${x},${y}`;
export const parse = (k) => k.split(",").map(Number);
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export function newRaft() { return { tiles: { "0,0": { hp: 100 } }, objects: {} }; }
export const hasTile = (raft, x, y) => key(x, y) in raft.tiles;
export const tileCount = (raft) => Object.keys(raft.tiles).length;

export function canPlaceTile(raft, x, y) {
  return !hasTile(raft, x, y) && N4.some(([dx, dy]) => hasTile(raft, x + dx, y + dy));
}
export const canPlaceObject = (raft, x, y) => hasTile(raft, x, y) && !(key(x, y) in raft.objects);

export function placeTile(raft, x, y) {
  if (!canPlaceTile(raft, x, y)) return false;
  raft.tiles[key(x, y)] = { hp: 100 };
  return true;
}
export function placeObject(raft, x, y, type) {
  if (!canPlaceObject(raft, x, y)) return false;
  raft.objects[key(x, y)] = type === "chest" ? { type, items: {} } : type === "catcher" ? { type, water: 1 } : type === "grill" ? { type, cook: null } : { type };
  return true;
}
export const objectsOf = (raft, type) => Object.entries(raft.objects).filter(([, o]) => o.type === type);

// Tiles the shark may bite: never the starting plank, never one with an object, only on the outside of the raft.
export function edgeTiles(raft) {
  return Object.keys(raft.tiles).filter((k) => {
    if (k === "0,0" || k in raft.objects) return false;
    const [x, y] = parse(k);
    return N4.some(([dx, dy]) => !hasTile(raft, x + dx, y + dy));
  });
}

// Removing a tile must not cut the raft in two: keep only tiles still connected to 0,0.
export function removeTile(raft, k) {
  delete raft.tiles[k];
  const seen = new Set(["0,0"]), todo = ["0,0"];
  while (todo.length) {
    const [x, y] = parse(todo.pop());
    for (const [dx, dy] of N4) { const n = key(x + dx, y + dy); if (n in raft.tiles && !seen.has(n)) { seen.add(n); todo.push(n); } }
  }
  const lost = Object.keys(raft.tiles).filter((t) => !seen.has(t));
  for (const t of lost) { delete raft.tiles[t]; }
  return lost;
}
