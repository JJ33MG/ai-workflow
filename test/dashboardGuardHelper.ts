// Shared by dashboard-guard.test.ts and dashboard-guard-db.test.ts: every business shows up everywhere with its derived status.
import { expect } from "vitest";
import { BUSINESSES } from "../src/businesses.js";
import type { deriveLive } from "../src/lib/liveStatus.js";
// @ts-expect-error plain JS module without types
import { islandModel, buildingOf } from "../src/dashboard/js/islandModel.js";
// @ts-expect-error plain JS module without types
import { footprints, layoutIsland } from "../src/dashboard/js/island.js";
// @ts-expect-error plain JS module without types
import { villageModel, LOOK } from "../src/dashboard/js/villageModel.js";

// @ts-expect-error plain JS module without types
import { archived } from "../src/dashboard/js/archive.js";

const LIGHT: Record<string, string> = { live: "warm", test: "blue", warn: "amber", error: "red", off: "off", planned: "off", parked: "off" };

export type Live = ReturnType<typeof deriveLive>[string];
export type D = { businesses: { id: string; name: string; live: Live | null }[]; brain: { nodes: { id: string; status: { state: string; label: string } }[] }; agents: { id: string; name: string; health: string; businessId?: string | null }[] };

/** Every business is on the island, in the brain map's list and in the businesses list, with the derived status. */
export function expectEverywhere(d: D) {
  const model = islandModel(d);
  const fp = footprints(model);
  for (const b of BUSINESSES) {
    const row = d.businesses.find((x) => x.id === b.id);
    expect(row, `${b.id} in the businesses list (Overzicht, Alle bedrijven)`).toBeDefined();
    const live = row!.live!;
    expect(live, `${b.id} has a derived status`).toBeTruthy();
    const node = d.brain.nodes.find((n) => n.id === `biz:${b.id}`);
    expect(node, `${b.id} in the brain map's list`).toBeDefined();
    expect(node!.status, `${b.id} brain node`).toMatchObject({ state: live.tone, label: live.label });
    const k = buildingOf(b.id);
    if (archived(row)) { expect(model.buildings[k], `${b.id} is archived: off the island`).toBeUndefined(); continue; }
    expect(model.buildings[k], `${b.id} has a building on the island`).toMatchObject({ label: live.label, light: LIGHT[live.tone], closed: live.closed });
    expect(fp[k], `${b.id} has a plot on the island`).toBeDefined();
    expect(layoutIsland(model).anchors[k], `${b.id} has a name tag on the island`).toBeDefined();
  }
  // the village on the front page (Mijn dashboard): every business that runs a building with the derived status and a place
  const village = villageModel(d);
  expect(village.buildings.map((v: { key: string }) => v.key).sort()).toEqual(d.businesses.filter((b) => !archived(b)).map((b) => b.id).sort());
  for (const b of d.businesses) {
    if (!b.live || archived(b)) continue;
    const v = village.buildings.find((x: { key: string }) => x.key === b.id);
    expect(v, `${b.id} has a building in the village`).toMatchObject({ label: b.live.label, closed: b.live.closed, look: LOOK[b.live.state], district: b.live.closed ? "edge" : "town" });
    expect(Number.isFinite(v.x) && Number.isFinite(v.z) && v.road.length >= 2, `${b.id} has a place and a road in the village`).toBe(true);
  }
  const gone = new Set(d.businesses.filter(archived).map((b) => b.id));
  for (const a of d.agents) {
    if (gone.has(a.businessId ?? "")) continue; // left with its business
    const home = [...village.buildings.flatMap((v: { agents: { id: string }[] }) => v.agents), ...village.hq.crew];
    expect(home.filter((x: { id: string }) => x.id === a.id).length, `agent ${a.id} lives in exactly one place in the village`).toBe(1);
  }
  // no two name tags on the island overlap
  const boxes: number[][] = layoutIsland(model).boxes;
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const [p, q] = [boxes[i], boxes[j]];
    expect(p[0] < q[2] && q[0] < p[2] && p[1] < q[3] && q[1] < p[3], `tags ${i} and ${j} overlap`).toBe(false);
  }
  for (const a of d.agents) expect(d.brain.nodes.some((n) => n.id === `agent:${a.id}`), `agent ${a.id} in the brain map's list`).toBe(true);
}
